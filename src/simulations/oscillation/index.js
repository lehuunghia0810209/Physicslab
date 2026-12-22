import '../../styles/mechanics.css';
import './oscillation.css';
import { OSCILLATION_DEFAULTS, createOscillation } from '../../core/oscillation.js';
import { format } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { setMarkupParts } from '../../engines/svg.js';
import { GraphRenderer } from '../../engines/graph.js';
import { apparatusMarkup } from '../../engines/apparatus.js';
import { normalizePointerX, quantizeParameter } from '../../core/direct-manipulation.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import {
  oscillatorMassSize,
  createOscillatorTrack,
  computeOscillatorEnergyBars
} from './scene-layout.js';

const sym = (letter, sub = '') =>
  `<tspan class="osc-sym">${letter}</tspan>${sub ? `<tspan class="osc-sub" dy="3">${sub}</tspan><tspan dy="-3"></tspan>` : ''}`;

const fmtE = value => {
  const clean = Math.abs(value) < 1e-6 ? 0 : value;
  const digits = Math.abs(clean) >= 100 ? 0 : Math.abs(clean) >= 10 ? 1 : 2;
  return format(clean, digits);
};

const config = {
  id: 'spring-oscillation',
  title: 'Lò xo và dao động điều hòa',
  subtitle: 'Khảo sát li độ, vận tốc và trao đổi động năng – thế năng trong dao động lò xo.',
  grade: 11,
  kind: 'oscillation',
  sceneLabel: 'Dao động của vật gắn lò xo và giếng thế năng',
  defaults: OSCILLATION_DEFAULTS,
  create: createOscillation,
  parameters: [
    { key: 'mass', label: 'Khối lượng vật', min: 0.2, max: 20, step: 0.2, unit: 'kg' },
    { key: 'stiffness', label: 'Độ cứng lò xo', min: 1, max: 200, step: 1, unit: 'N/m' },
    { key: 'amplitude', label: 'Biên độ', min: 0.05, max: 2, step: 0.05, unit: 'm' },
    { key: 'phase', label: 'Pha ban đầu', min: -180, max: 180, step: 5, unit: '°' }
  ],
  readouts: [
    { key: 'position', label: 'Li độ', unit: 'm' },
    { key: 'velocity', label: 'Vận tốc', unit: 'm/s' },
    { key: 'acceleration', label: 'Gia tốc', unit: 'm/s²' },
    { key: 'kineticEnergy', label: 'Động năng', unit: 'J' },
    { key: 'potentialEnergy', label: 'Thế năng đàn hồi', unit: 'J' },
    { key: 'totalEnergy', label: 'Cơ năng', unit: 'J' }
  ],
  graphs: [
    { key: 'position', label: 'Li độ · x–t', unit: 'm', role: 'teal' },
    { key: 'velocity', label: 'Vận tốc · v–t', unit: 'm/s', role: 'blue' }
  ],
  graphHeading: 'Đồ thị dao động điều hòa',
  explain: model => `ω = √(k/m) = ${Number(model.angularFrequency.toFixed(2)).toLocaleString('vi-VN')} rad/s; chu kỳ T = ${Number(model.period.toFixed(2)).toLocaleString('vi-VN')} s. Cơ năng không đổi khi bỏ qua ma sát.`,
  assumptions: [
    'Lò xo tuân theo định luật Hooke trong miền đàn hồi.',
    'Dao động không tắt dần; bỏ qua ma sát và lực cản.',
    'Li độ đo từ vị trí cân bằng, pha tính theo radian trong mô hình.'
  ]
};

export function mount(main, context) {
  const { progress } = context;
  let params = { ...config.defaults };
  let savedTime = 0;
  const saved = progress.get().sessions[config.id];
  if (saved?.parameters) {
    try {
      params = config.create(saved.parameters).parameters;
      savedTime = Number.isFinite(saved.time) ? saved.time : 0;
    } catch {
      params = { ...config.defaults };
    }
  }
  let model = config.create(params);
  progress.visit(config.id, config.title);

  main.innerHTML = `
    <div class="page-heading"><div><p class="eyebrow">Cơ học · Lớp ${config.grade}</p><h1>${config.title}</h1><p>${config.subtitle}</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
    <div class="mechanics-layout physics-first-layout">
      <section class="mechanics-workbench">
        <div class="mechanics-viewport physics-first-panel">
          <div class="mechanics-viewport-top"><strong id="mechanics-time">t = 0 s</strong></div>
          <div class="mechanics-scene mechanics-scene--oscillation physics-stage" tabindex="0" role="group" aria-label="${config.sceneLabel}. Chạm vùng trống để tua thời gian, dùng phím trái phải hoặc thước thời gian bên dưới.">
            <div class="mechanics-stage-hud" aria-hidden="true"><span id="stage-left-status">Chu kỳ T = 1,57 s</span><span id="stage-right-status">x = 0,50 m</span></div>
            <svg class="scene-env-svg" id="oscillation-env-svg" aria-hidden="true">
              <defs>
                <linearGradient id="osc-rod-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#767f82"/>
                  <stop offset="30%" stop-color="#f4f7f8"/>
                  <stop offset="62%" stop-color="#9aa3a6"/>
                  <stop offset="100%" stop-color="#4d5558"/>
                </linearGradient>
                <radialGradient id="osc-mass-shadow">
                  <stop offset="0%" stop-color="rgba(12, 16, 16, 0.28)"/>
                  <stop offset="70%" stop-color="rgba(12, 16, 16, 0.1)"/>
                  <stop offset="100%" stop-color="rgba(12, 16, 16, 0)"/>
                </radialGradient>
                <linearGradient id="osc-well-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--pve-force)" stop-opacity="0.18"/>
                  <stop offset="100%" stop-color="var(--pve-force)" stop-opacity="0.04"/>
                </linearGradient>
              </defs>
              <g id="osc-env-back"></g>
              <g id="osc-wall-g">${apparatusMarkup('wall-block', 0, 0)}</g>
              <g id="osc-spring-g">
                <g id="osc-spring-soft">${apparatusMarkup('spring-soft', 0, 0)}</g>
                <g id="osc-spring-stiff" display="none">${apparatusMarkup('spring-stiff', 0, 0)}</g>
              </g>
              <g id="osc-mass-g">
                <ellipse cx="0" cy="40" rx="46" ry="5" fill="url(#osc-mass-shadow)"/>
                ${apparatusMarkup('oscillator-mass', 0, 0)}
                <text class="osc-mass-plate" id="osc-mass-plate" x="0" y="5" text-anchor="middle">1 kg</text>
              </g>
            </svg>
            <div class="oscillator-track">
              <span class="oscillator-force" id="oscillator-force" aria-hidden="true"><b>F<sub>đh</sub></b></span>
              <span class="oscillator-mass scene-grabbable" id="oscillator-mass" tabindex="0" role="slider" aria-label="Kéo quả nặng sang trái hoặc phải rồi thả để dao động"><span class="osc-mass-val">1,00 kg</span><span class="osc-vel-val">v = 0 m/s</span></span>
            </div>
            <svg class="oscillation-svg" id="oscillation-svg" aria-hidden="true" data-pve-layer="vectors">
              <g id="osc-dyn-layer"></g>
              <g id="osc-ball-g">${apparatusMarkup('steel-ball', 0, 0)}</g>
            </svg>
            <p id="scene-caption" role="status"></p>
          </div>
          <div class="mechanics-quick physics-first-quick" role="group" aria-label="Tình huống thử nhanh">
            <button type="button" class="button secondary" data-mech-example="left">Kéo trái</button>
            <button type="button" class="button secondary" data-mech-example="right">Kéo phải</button>
            <button type="button" class="button secondary" data-mech-example="soft">Lò xo mềm</button>
          </div>
          <p class="scene-gesture-hint" id="mechanics-gesture-hint">Kéo quả nặng sang trái hoặc phải rồi thả để dao động. Đường cong bên dưới là giếng thế năng Wt = ½kx²; viên bi luôn nằm ngay dưới quả nặng. Dùng phím ← → khi chọn vật; chạm nền để tua thời gian.</p>
          <div class="mechanics-controls">
            <div class="mechanics-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
            <label class="timeline-label" for="scrubber">Thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Thời điểm trong mô phỏng">
          </div>
          <div class="mechanics-energy-bars" id="mechanics-energy-bars" hidden><div class="energy-item"><span id="energy-label-one">Động năng</span><progress id="energy-one" value="0" max="100"></progress></div><div class="energy-item"><span id="energy-label-two">Thế năng</span><progress id="energy-two" value="0" max="100"></progress></div></div>
          <div class="mechanics-measurements physics-first-meters">${config.readouts.map(readout => `<div><span>${readout.label}</span><strong data-readout="${readout.key}">0</strong><small>${readout.unit}</small></div>`).join('')}</div>
        </div>
      </section>
      <aside class="mechanics-panel physics-first-controls">
        <div class="control-heading"><h2>Thiết lập</h2></div>
        <div class="mechanics-parameters">${config.parameters.map(parameter => `<div class="mechanics-parameter"><label for="param-${parameter.key}">${parameter.label}</label><input id="param-${parameter.key}" type="range" min="${parameter.min}" max="${parameter.max}" step="${parameter.step}" value="${params[parameter.key]}" aria-label="${parameter.label}"><span data-param-value="${parameter.key}"></span></div>`).join('')}</div>
        <p id="model-note" class="mechanics-note"></p>
        <details class="assumptions"><summary>Giả định vật lý</summary><ul>${config.assumptions.map(text => `<li>${text}</li>`).join('')}</ul></details>
      </aside>
    </div>
    <section class="mechanics-graphs"><div class="section-heading"><div><h2>${config.graphHeading}</h2><p>Đồ thị được đồng bộ với thời gian trên mô phỏng.</p></div></div><div class="graphs-grid">${config.graphs.map(graph => `<article class="graph-card" id="graph-${graph.key}"></article>`).join('')}</div></section>
    <section id="simulation-measurements"></section>`;

  const $ = selector => main.querySelector(selector);
  const stage = $('.mechanics-scene');
  const envSvg = $('#oscillation-env-svg');
  const envBack = $('#osc-env-back');
  const wallG = $('#osc-wall-g');
  const springG = $('#osc-spring-g');
  const springSoftG = $('#osc-spring-soft');
  const springStiffG = $('#osc-spring-stiff');
  const massG = $('#osc-mass-g');
  const massPlate = $('#osc-mass-plate');
  const svg = $('#oscillation-svg');
  const dynLayer = $('#osc-dyn-layer');
  const ballG = $('#osc-ball-g');
  const massEl = $('#oscillator-mass');
  const forceMirror = $('#oscillator-force');
  const play = $('#play');
  const scrubber = $('#scrubber');
  const valueElements = [...main.querySelectorAll('[data-readout]')];
  const graphs = config.graphs.map(graph => new GraphRenderer($(`#graph-${graph.key}`), graph));
  const abort = new AbortController();
  const bind = (selector, event, listener) => $(selector).addEventListener(event, listener, { signal: abort.signal });

  const timeline = new Timeline(model.duration, frame, () => {
    progress.complete(config.id);
    persist();
  });

  mountMeasurementPanel($('#simulation-measurements'), {
    columns: [
      { key: 't', label: 'Thời gian', unit: 's', csv: 't_s' },
      ...config.readouts.map(item => ({
        ...item,
        csv: `${item.key}_${item.unit || 'ratio'}`.replaceAll('²', '2').replaceAll('·', '_').replaceAll('/', '_')
      }))
    ],
    state: () => ({ ...model.at(timeline.state.get().time), t: timeline.state.get().time }),
    filename: `physicslab-${config.id}-measurements.csv`,
    signal: abort.signal,
    experiment: {
      id: config.id,
      title: config.title,
      parameters: () => ({ ...params }),
      assumptions: config.assumptions.join(' '),
      reset: () => { timeline.reset(model.duration); persist(); },
      seek: time => { timeline.seek(time); persist(); },
      subscribe: fn => timeline.state.subscribe(fn)
    }
  });

  let stageW = 720;
  let stageH = 480;
  let lastState = model.at(0);
  const measureStage = () => {
    if (stage.clientWidth > 0 && stage.clientHeight > 0) {
      stageW = stage.clientWidth;
      stageH = stage.clientHeight;
    }
    const vb = `0 0 ${stageW.toFixed(1)} ${stageH.toFixed(1)}`;
    envSvg.setAttribute('viewBox', vb);
    svg.setAttribute('viewBox', vb);
  };
  const resizeObserver = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => { measureStage(); renderScene(lastState); })
    : null;
  resizeObserver?.observe(stage);
  measureStage();

  function persist() {
    progress.session(config.id, { parameters: { ...params }, time: timeline.state.get().time });
  }

  function renderScene(state) {
    lastState = state;
    const compact = stageW < 500;
    const massScale = Math.max(0.76, Math.min(1.18, stageW / 600));
    const mw = Math.round(94 * massScale);
    const mh = Math.round(74 * massScale);
    const layoutMass = oscillatorMassSize(params.mass, stageW);
    const track = createOscillatorTrack(params.amplitude, stageW, Math.max(layoutMass.width, mw));
    const massCenterX = track.toPx(state.position);
    const wallX = track.wallRight;
    const rightEndX = stageW - (compact ? 14 : 24);
    const leftAmp = track.leftAmplitudeX;
    const rightAmp = track.rightAmplitudeX;

    // Upper oscillator geometry (~upper 42% of stage)
    const axisY = Math.round(stageH * 0.24);
    const wallScale = massScale * 0.92;
    const rodH = compact ? 7 : 8.5;

    // Position persistent Blender instruments (no image reload flicker)
    wallG.setAttribute('transform', `translate(${wallX.toFixed(1)} ${axisY.toFixed(1)}) scale(${wallScale.toFixed(3)})`);
    const springSpan = Math.max(20, (massCenterX - 48 * massScale) - wallX);
    const stretchX = springSpan / 252;
    const isSoft = params.stiffness < 35;
    springSoftG.setAttribute('display', isSoft ? 'inline' : 'none');
    springStiffG.setAttribute('display', isSoft ? 'none' : 'inline');
    springG.setAttribute('transform', `translate(${(wallX + 6 * stretchX).toFixed(1)} ${axisY.toFixed(1)}) scale(${stretchX.toFixed(4)} ${massScale.toFixed(3)})`);

    massG.setAttribute('transform', `translate(${massCenterX.toFixed(1)} ${axisY.toFixed(1)}) scale(${massScale.toFixed(3)})`);
    massPlate.textContent = `${format(params.mass, params.mass % 1 ? 1 : 0)} kg`;

    // Align transparent hit target 1:1 over oscillator-mass
    massEl.style.setProperty('--ox', `${massCenterX.toFixed(1)}px`);
    massEl.style.setProperty('--oy', `${axisY.toFixed(1)}px`);
    massEl.style.setProperty('--ow', `${Math.max(54, mw)}px`);
    massEl.style.setProperty('--oh', `${Math.max(52, mh)}px`);
    massEl.querySelector('.osc-mass-val').textContent = `${format(params.mass)} kg`;
    massEl.querySelector('.osc-vel-val').textContent = `v = ${format(state.velocity)} m/s`;

    const restoring = -params.stiffness * state.position;
    forceMirror.dataset.direction = restoring >= 0 ? 'right' : 'left';
    forceMirror.dataset.value = format(Math.abs(restoring));
    forceMirror.title = `F = −kx = ${format(restoring)} N`;

    // Lower energy well geometry (shared x scale via track.toPx)
    const wellTop = Math.round(stageH * 0.47);
    const wellBottom = stageH - 30;
    const wellH = Math.max(120, wellBottom - wellTop);
    const yOfW = wellTop + Math.round(wellH * 0.22);
    const totalE = Math.max(1e-9, model.totalEnergy);
    const pxPerJ = (wellBottom - yOfW) / totalE;
    const yOfE = energy => wellBottom - energy * pxPerJ;

    // Parabola curve domain: rises above W line up to wellTop while staying inside [wallX+8 .. rightEndX-4]
    const amp = params.amplitude;
    const xMaxForTop = amp * Math.sqrt((wellBottom - wellTop) / Math.max(1, wellBottom - yOfW));
    const xCurveLim = Math.min(track.halfSpan, xMaxForTop);
    const samples = 64;
    const curvePts = [];
    for (let i = 0; i <= samples; i++) {
      const xm = -xCurveLim + (2 * xCurveLim * i) / samples;
      const e = 0.5 * params.stiffness * xm * xm;
      const px = track.toPx(xm);
      const py = Math.max(wellTop, yOfE(e));
      curvePts.push([px, py]);
    }
    const curvePath = curvePts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const areaPath = `${curvePath} L${curvePts[curvePts.length - 1][0].toFixed(1)},${wellBottom} L${curvePts[0][0].toFixed(1)},${wellBottom} Z`;

    const envParts = [];
    const parts = [];

    // 1. Background guides & polished steel guide rod (behind wall, spring and mass)
    envParts.push(`<rect x="${wallX.toFixed(1)}" y="${(axisY - rodH / 2).toFixed(1)}" width="${Math.max(40, rightEndX - wallX).toFixed(1)}" height="${rodH}" rx="2" fill="url(#osc-rod-grad)"/>`);
    envParts.push(`<rect class="osc-end-cap" x="${(rightEndX - 4).toFixed(1)}" y="${(axisY - 18).toFixed(1)}" width="8" height="36" rx="2"/>`);

    // Vertical equilibrium line x = 0 & dashed turning-point guides from well up to the mass
    const guideTop = Math.max(24, axisY - mh / 2 - 10);
    envParts.push(`<line class="osc-eq-line" x1="${track.eqX.toFixed(1)}" x2="${track.eqX.toFixed(1)}" y1="${guideTop}" y2="${wellBottom}"/>`);
    envParts.push(`<line class="osc-amp-guide" x1="${leftAmp.toFixed(1)}" x2="${leftAmp.toFixed(1)}" y1="${guideTop}" y2="${wellBottom}"/>`);
    envParts.push(`<line class="osc-amp-guide" x1="${rightAmp.toFixed(1)}" x2="${rightAmp.toFixed(1)}" y1="${guideTop}" y2="${wellBottom}"/>`);

    // Softly filled potential energy well parabola Wt = kx²/2
    envParts.push(`<path d="${areaPath}" fill="url(#osc-well-fill)"/>`);
    envParts.push(`<path class="osc-well-curve" d="${curvePath}"/>`);
    setMarkupParts(envBack, envParts);

    // 2. Vertical alignment guide connecting mass straight down to the steel ball in the well
    const ballX = massCenterX;
    const ballY = yOfE(state.potentialEnergy);
    parts.push(`<line class="osc-mass-drop" x1="${ballX.toFixed(1)}" x2="${ballX.toFixed(1)}" y1="${(axisY + mh / 2 + 2).toFixed(1)}" y2="${yOfW.toFixed(1)}"/>`);

    // 3. Horizontal total energy line W & turning-point intersections at (-A, W) and (+A, W)
    const wLineL = Math.max(wallX + 8, leftAmp - 26);
    const wLineR = Math.min(rightEndX - 4, rightAmp + 26);
    parts.push(`<line class="osc-total-line" x1="${wLineL.toFixed(1)}" x2="${wLineR.toFixed(1)}" y1="${yOfW}" y2="${yOfW}"/>`);
    parts.push(`<circle class="osc-turn-dot" cx="${leftAmp.toFixed(1)}" cy="${yOfW}" r="4.2"/>`);
    parts.push(`<circle class="osc-turn-dot" cx="${rightAmp.toFixed(1)}" cy="${yOfW}" r="4.2"/>`);

    // Total energy W label cleanly placed above right end of W line (clear of curve & turning point)
    const wLabelText = `${sym('W')} = ${fmtE(model.totalEnergy)} J`;
    parts.push(`<text class="osc-total-label" x="${(rightEndX - 4).toFixed(1)}" y="${(yOfW - 8).toFixed(1)}" text-anchor="end">${wLabelText}</text>`);

    // Parabola equation label tucked quietly beside the upper-left wall of the curve
    const leftWallPt = curvePts[0];
    const eqWellX = Math.max(12, Math.min(leftAmp - 10, leftWallPt[0] - 6));
    const wellFormulaFitsLeft = eqWellX > 88;
    parts.push(`<text class="osc-curve-label" x="${(wellFormulaFitsLeft ? eqWellX : Math.max(wallX + 12, leftWallPt[0] + 8)).toFixed(1)}" y="${(wellTop + 12).toFixed(1)}" text-anchor="${wellFormulaFitsLeft ? 'end' : 'start'}">${sym('W', 't')} = ½${sym('k')}${sym('x')}²</text>`);

    // 4. Vertical energy segments at (x, Wt): Wđ above ball up to W line, Wt below ball down to baseline
    const keGap = ballY - yOfW;
    const peGap = wellBottom - ballY;
    if (keGap > 2) {
      parts.push(`<line class="osc-ke-seg" x1="${ballX.toFixed(1)}" x2="${ballX.toFixed(1)}" y1="${yOfW}" y2="${ballY.toFixed(1)}"/>`);
      parts.push(`<line class="osc-ke-cap" x1="${(ballX - 5).toFixed(1)}" x2="${(ballX + 5).toFixed(1)}" y1="${yOfW}" y2="${yOfW}"/>`);
    }
    if (peGap > 2) {
      parts.push(`<line class="osc-pe-seg" x1="${ballX.toFixed(1)}" x2="${ballX.toFixed(1)}" y1="${ballY.toFixed(1)}" y2="${wellBottom}"/>`);
      parts.push(`<line class="osc-pe-cap" x1="${(ballX - 5).toFixed(1)}" x2="${(ballX + 5).toFixed(1)}" y1="${wellBottom}" y2="${wellBottom}"/>`);
    }

    // Non-overlapping labels for Wđ and Wt strictly inside [yOfW + 14 .. wellBottom - 8] on open interior side
    const placeLeft = state.position >= 0;
    const rawLblX = placeLeft ? ballX - 15 : ballX + 15;
    const energyLblX = placeLeft
      ? Math.max(92, rawLblX)
      : Math.min(stageW - 92, rawLblX);
    const energyAnchor = placeLeft ? 'end' : 'start';
    let yKe = keGap < 22 ? yOfW + 14 : (yOfW + ballY) / 2 + 4;
    let yPe = peGap < 22 ? wellBottom - 8 : (ballY + wellBottom) / 2 + 4;
    if (yPe - yKe < 22) {
      yPe = Math.min(wellBottom - 8, Math.max(yPe, yKe + 22));
      if (yPe - yKe < 20) yKe = Math.max(yOfW + 14, yPe - 22);
    }
    parts.push(`<text class="osc-ke-label" x="${energyLblX.toFixed(1)}" y="${yKe.toFixed(1)}" text-anchor="${energyAnchor}">${sym('W', 'đ')} = ${fmtE(state.kineticEnergy)} J</text>`);
    parts.push(`<text class="osc-pe-label" x="${energyLblX.toFixed(1)}" y="${yPe.toFixed(1)}" text-anchor="${energyAnchor}">${sym('W', 't')} = ${fmtE(state.potentialEnergy)} J</text>`);

    // Position persistent steel-ball sprite right at (x, Wt)
    const ballScale = compact ? 0.56 : 0.66;
    ballG.setAttribute('transform', `translate(${ballX.toFixed(1)} ${ballY.toFixed(1)}) scale(${ballScale})`);

    // 5. Shared x-axis baseline & turning-point labels (-A, 0, +A)
    const ampGap = rightAmp - leftAmp;
    parts.push(`<line class="osc-axis-line" x1="${(wallX + 6).toFixed(1)}" x2="${(rightEndX - 4).toFixed(1)}" y1="${wellBottom}" y2="${wellBottom}"/>`);
    const ticks = ampGap >= 150 ? [-amp, -amp / 2, 0, amp / 2, amp] : [-amp, 0, amp];
    for (const val of ticks) {
      const tx = track.toPx(val);
      const isZero = Math.abs(val) < 1e-6;
      const isAmp = Math.abs(Math.abs(val) - amp) < 1e-6;
      parts.push(`<line class="osc-axis-tick${isZero || isAmp ? '' : ' minor'}" x1="${tx.toFixed(1)}" x2="${tx.toFixed(1)}" y1="${wellBottom}" y2="${wellBottom + (isZero || isAmp ? 7 : 4)}"/>`);
      if (isZero) {
        parts.push(`<text class="osc-axis-text is-eq" x="${tx.toFixed(1)}" y="${wellBottom + 20}" text-anchor="middle">0</text>`);
      } else if (isAmp && ampGap >= 64) {
        const signTxt = val < 0 ? '−' : '+';
        const ampTxt = !compact && ampGap >= 170 ? `${signTxt}A (${signTxt}${format(amp)} m)` : `${signTxt}A`;
        parts.push(`<text class="osc-axis-text is-amp" x="${tx.toFixed(1)}" y="${wellBottom + 20}" text-anchor="middle">${ampTxt}</text>`);
      }
    }
    parts.push(`<text class="osc-axis-text" x="${(rightEndX - 2).toFixed(1)}" y="${wellBottom + 20}" text-anchor="end">${sym('x')} (m)</text>`);

    // Turning-point cues along the dashed guides between oscillator and energy well (clear of v & F_đh)
    const tightAmp = ampGap < 90;
    const ampMidY = wellTop - 6;
    parts.push(`<text class="osc-amp-top" x="${(tightAmp ? Math.max(wallX + 10, leftAmp - 6) : leftAmp).toFixed(1)}" y="${ampMidY.toFixed(1)}" text-anchor="${tightAmp ? 'end' : 'middle'}">−A</text>`);
    parts.push(`<text class="osc-amp-top" x="${(tightAmp ? Math.min(stageW - 10, rightAmp + 6) : rightAmp).toFixed(1)}" y="${ampMidY.toFixed(1)}" text-anchor="${tightAmp ? 'start' : 'middle'}">+A</text>`);

    // 6. Restoring force F_đh = -kx & velocity v vectors on the upper mass (separate lanes)
    if (Math.abs(state.position) > 1e-3 && Math.abs(restoring) > 1e-4) {
      const fDir = restoring > 0 ? 1 : -1;
      const startX = massCenterX + fDir * (mw / 2 + 2);
      const maxF = Math.max(1e-6, params.stiffness * amp);
      const maxArrowPx = Math.min(104, track.halfTrackPx * 0.68);
      const fLen = Math.max(16, (Math.abs(restoring) / maxF) * maxArrowPx);
      const endX = Math.max(wallX + 10, Math.min(rightEndX - 8, startX + fDir * fLen));
      const actualLen = Math.abs(endX - startX);
      if (actualLen > 8) {
        const fy = axisY;
        const head = Math.min(9.5, actualLen * 0.44);
        parts.push(`<line class="osc-force-line" x1="${startX.toFixed(1)}" y1="${fy}" x2="${(endX - fDir * head * 0.76).toFixed(1)}" y2="${fy}"/>`);
        parts.push(`<path class="osc-force-head" d="M${endX.toFixed(1)},${fy} L${(endX - fDir * head).toFixed(1)},${(fy - 4.2).toFixed(1)} L${(endX - fDir * head).toFixed(1)},${(fy + 4.2).toFixed(1)}Z"/>`);
        const fLabelX = Math.max(52, Math.min(stageW - 52, (startX + endX) / 2));
        parts.push(`<text class="osc-force-text" x="${fLabelX.toFixed(1)}" y="${(axisY + mh / 2 + 16).toFixed(1)}" text-anchor="middle">${sym('F', 'đh')} = ${format(Math.abs(restoring), 1)} N</text>`);
      }
    }

    const vMax = Math.max(1e-6, amp * model.angularFrequency);
    if (Math.abs(state.velocity) > vMax * 0.02) {
      const vDir = state.velocity > 0 ? 1 : -1;
      const vLen = Math.max(16, (Math.abs(state.velocity) / vMax) * Math.min(90, track.halfTrackPx * 0.55));
      const vy = Math.max(18, axisY - mh / 2 - 14);
      const vxEnd = Math.max(wallX + 14, Math.min(rightEndX - 10, massCenterX + vDir * vLen));
      const actualV = Math.abs(vxEnd - massCenterX);
      if (actualV > 6) {
        const head = Math.min(8.5, actualV * 0.44);
        parts.push(`<line class="osc-vel-line" x1="${massCenterX.toFixed(1)}" y1="${vy}" x2="${(vxEnd - vDir * head * 0.76).toFixed(1)}" y2="${vy}"/>`);
        parts.push(`<path class="osc-vel-head" d="M${vxEnd.toFixed(1)},${vy} L${(vxEnd - vDir * head).toFixed(1)},${(vy - 3.8).toFixed(1)} L${(vxEnd - vDir * head).toFixed(1)},${(vy + 3.8).toFixed(1)}Z"/>`);
        const vTxtX = vDir > 0 ? Math.min(stageW - 14, vxEnd + 6) : Math.max(14, vxEnd - 6);
        parts.push(`<text class="osc-vel-text" x="${vTxtX.toFixed(1)}" y="${(vy + 4).toFixed(1)}" text-anchor="${vDir > 0 ? 'start' : 'end'}">${sym('v')}</text>`);
      }
    }

    dynLayer.innerHTML = parts.join('');
    $('#scene-caption').textContent = `x = ${format(state.position)} m · biên độ A = ${format(params.amplitude)} m · Fđh = ${format(restoring)} N`;
  }

  function frame(time) {
    const state = model.at(time);
    graphs.forEach(graph => graph.update(time));
    $('#mechanics-time').textContent = `t = ${format(state.time)} s`;
    $('#duration-label').textContent = `/ ${format(model.duration)} s`;
    scrubber.value = String((state.time / Math.max(model.duration, 1e-9)) * 1000);
    scrubber.setAttribute('aria-valuetext', `${format(state.time)} giây`);
    play.textContent = timeline.state.get().playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy');
    valueElements.forEach(element => {
      const value = state[element.dataset.readout];
      element.textContent = Number.isFinite(value) ? format(value) : '—';
    });
    renderScene(state);
    $('#stage-left-status').textContent = `Chu kỳ T = ${format(model.period)} s`;
    $('#stage-right-status').textContent = `x = ${format(state.position)} m`;
    const energy = computeOscillatorEnergyBars(model, state);
    $('#energy-one').value = 100 * energy.keRatio;
    $('#energy-two').value = 100 * energy.peRatio;
    $('#energy-label-one').textContent = `Động năng: ${format(energy.kineticEnergy)} J`;
    $('#energy-label-two').textContent = `Thế năng: ${format(energy.potentialEnergy)} J`;
    $('#model-note').textContent = config.explain(model);
  }

  function apply(next) {
    try {
      model = config.create(next);
      params = { ...model.parameters };
      for (const parameter of config.parameters) {
        $(`#param-${parameter.key}`).value = params[parameter.key];
        $(`[data-param-value="${parameter.key}"]`).textContent = `${format(params[parameter.key])} ${parameter.unit}`;
      }
      timeline.reset(model.duration);
      graphs.forEach(graph => graph.setModel(model));
      frame(0);
      persist();
    } catch (error) {
      $('#model-note').textContent = error.message;
    }
  }

  for (const parameter of config.parameters) {
    $(`[data-param-value="${parameter.key}"]`).textContent = `${format(params[parameter.key])} ${parameter.unit}`;
    bind(`#param-${parameter.key}`, 'input', event => apply({ ...params, [parameter.key]: Number(event.target.value) }));
  }

  // Scene background time scrubbing
  let gestureId = null;
  const seekFromPointer = event => timeline.seek(normalizePointerX(event.clientX, stage.getBoundingClientRect()) * model.duration);
  stage.addEventListener('pointerdown', event => {
    if (event.target.closest('.scene-grabbable')) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    if (gestureId !== null) return;
    gestureId = event.pointerId;
    stage.classList.add('scene-is-dragging');
    stage.setPointerCapture?.(event.pointerId);
    seekFromPointer(event);
  }, { signal: abort.signal });
  stage.addEventListener('pointermove', event => { if (event.pointerId === gestureId) seekFromPointer(event); }, { signal: abort.signal });
  const finishGesture = event => {
    if (event.pointerId !== gestureId) return;
    gestureId = null;
    stage.classList.remove('scene-is-dragging');
    persist();
  };
  stage.addEventListener('pointerup', finishGesture, { signal: abort.signal });
  stage.addEventListener('pointercancel', finishGesture, { signal: abort.signal });
  stage.addEventListener('lostpointercapture', finishGesture, { signal: abort.signal });
  stage.addEventListener('keydown', event => {
    if (event.target !== stage) return;
    const step = model.duration / 40;
    const offset = event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : null;
    const destination = event.key === 'Home' ? 0 : event.key === 'End' ? model.duration : offset === null ? null : timeline.state.get().time + offset;
    if (destination === null) return;
    event.preventDefault();
    timeline.seek(destination);
    persist();
  }, { signal: abort.signal });

  // Direct drag & keyboard on #oscillator-mass (controls amplitude & phase)
  const ampDef = config.parameters.find(p => p.key === 'amplitude');
  massEl.setAttribute('aria-valuemin', String(ampDef.min));
  massEl.setAttribute('aria-valuemax', String(ampDef.max));
  massEl.setAttribute('aria-valuenow', String(params.amplitude));
  massEl.title = 'Kéo để đổi biên độ';
  let grabbed = null;
  massEl.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    if (grabbed !== null) return;
    event.stopPropagation();
    event.preventDefault();
    timeline.pause();
    grabbed = { id: event.pointerId, startX: event.clientX, value: params.amplitude, phase: params.phase, width: stage.getBoundingClientRect().width };
    massEl.classList.add('is-grabbed');
    massEl.setPointerCapture?.(event.pointerId);
  }, { signal: abort.signal });
  massEl.addEventListener('pointermove', event => {
    if (grabbed?.id !== event.pointerId) return;
    const signedStart = grabbed.value * (grabbed.phase === 180 ? -1 : 1);
    const signed = Math.max(-ampDef.max, Math.min(ampDef.max, signedStart + (event.clientX - grabbed.startX) / Math.max(180, grabbed.width) * ampDef.max / 0.3));
    const amplitude = quantizeParameter((Math.max(ampDef.min, Math.abs(signed)) - ampDef.min) / (ampDef.max - ampDef.min), ampDef);
    apply({ ...params, amplitude, phase: signed < 0 ? 180 : 0 });
    massEl.setAttribute('aria-valuenow', String(params.amplitude));
    massEl.setAttribute('aria-valuetext', `${format(params.amplitude)} m`);
  }, { signal: abort.signal });
  const releaseMass = (event, run) => {
    if (grabbed?.id !== event.pointerId) return;
    grabbed = null;
    massEl.classList.remove('is-grabbed');
    persist();
    if (run) timeline.play();
  };
  massEl.addEventListener('pointerup', event => releaseMass(event, true), { signal: abort.signal });
  massEl.addEventListener('pointercancel', event => releaseMass(event, false), { signal: abort.signal });
  massEl.addEventListener('lostpointercapture', event => releaseMass(event, false), { signal: abort.signal });
  massEl.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.stopPropagation();
    event.preventDefault();
    timeline.pause();
    const val = event.key === 'Home' ? ampDef.min : event.key === 'End' ? ampDef.max
      : params.amplitude + (event.key === 'ArrowRight' ? 1 : -1) * ampDef.step;
    const next = quantizeParameter((val - ampDef.min) / (ampDef.max - ampDef.min), ampDef);
    apply({ ...params, amplitude: next, phase: event.key === 'ArrowLeft' ? 180 : 0 });
    massEl.setAttribute('aria-valuenow', String(params.amplitude));
    persist();
  }, { signal: abort.signal });

  const examples = { left: { phase: 180 }, right: { phase: 0 }, soft: { stiffness: 8 } };
  main.querySelectorAll('[data-mech-example]').forEach(button => button.addEventListener('click', () => {
    const changes = examples[button.dataset.mechExample];
    if (changes) apply({ ...params, ...changes });
  }, { signal: abort.signal }));

  bind('#play', 'click', () => timeline.state.get().playing ? timeline.pause() : timeline.play());
  bind('#reset', 'click', () => { timeline.reset(model.duration); persist(); });
  bind('#scrubber', 'input', event => { timeline.seek(Number(event.target.value) / 1000 * model.duration); persist(); });
  bind('#playback-rate', 'change', event => timeline.rate(Number(event.target.value)));

  const unsubscribe = timeline.state.subscribe(state => {
    play.textContent = state.playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy');
  });
  graphs.forEach(graph => graph.setModel(model));
  timeline.reset(model.duration);
  timeline.seek(savedTime);
  frame(savedTime);
  persist();

  context.activeSimulation = () => ({
    id: config.id,
    parameters: { ...params },
    state: timeline.state.get(),
    measurements: model.at(timeline.state.get().time),
    graphs: config.graphs.map(graph => graph.key)
  });

  return () => {
    persist();
    abort.abort();
    unsubscribe();
    timeline.destroy();
    resizeObserver?.disconnect();
    context.activeSimulation = null;
  };
}
