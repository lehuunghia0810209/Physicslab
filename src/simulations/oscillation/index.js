import '../../styles/mechanics.css';
import '../simulation-first-half.css';
import './oscillation.css';
import { OSCILLATION_DEFAULTS, createOscillation } from '../../core/oscillation.js';
import { format } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { GraphRenderer } from '../../engines/graph.js';
import { normalizePointerX, quantizeParameter } from '../../core/direct-manipulation.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import {
  oscillatorMassSize,
  createOscillatorTrack,
  computeOscillatorEnergyBars
} from './scene-layout.js';

const sub = (base, small) => `${base}<tspan class="osc-sub" dy="3.5">${small}</tspan><tspan dy="-3.5"></tspan>`;

const config = {
  id: 'spring-oscillation',
  title: 'Lò xo và dao động điều hòa',
  subtitle: 'Khảo sát li độ, vận tốc và trao đổi động năng – thế năng trong dao động lò xo.',
  grade: 11,
  kind: 'oscillation',
  sceneLabel: 'DAO ĐỘNG CỦA VẬT GẮN LÒ XO',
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
    <div class="page-heading"><div><p class="eyebrow">CƠ HỌC · LỚP ${config.grade}</p><h1>${config.title}</h1><p>${config.subtitle}</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
    <div class="mechanics-layout physics-first-layout">
      <section class="mechanics-workbench">
        <div class="mechanics-viewport physics-first-panel">
          <div class="mechanics-viewport-top"><span class="tag">${config.sceneLabel}</span><strong id="mechanics-time">t = 0 s</strong></div>
          <div class="mechanics-scene mechanics-scene--oscillation physics-stage" tabindex="0" role="group" aria-label="${config.sceneLabel}. Chạm vùng trống để tua thời gian, dùng phím trái phải hoặc thước thời gian bên dưới.">
            <div class="mechanics-stage-hud" aria-hidden="true"><span id="stage-left-status">CHU KỲ T = 1,57 s</span><span id="stage-right-status">x = 0,50 m</span></div>
            <div class="oscillator-track">
              <span class="oscillator-rail" aria-hidden="true"></span>
              <span class="oscillator-anchor" aria-hidden="true"></span>
              <svg class="oscillator-spring" id="spring-coil" viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true">
                <path class="coil-lead" vector-effect="non-scaling-stroke" d="M0,22 L4,6 M96,6 L100,22"/>
                <path class="coil-back" vector-effect="non-scaling-stroke" d="M4.00,6 L7.29,38 M10.57,6 L13.86,38 M17.14,6 L20.43,38 M23.71,6 L27.00,38 M30.29,6 L33.57,38 M36.86,6 L40.14,38 M43.43,6 L46.71,38 M50.00,6 L53.29,38 M56.57,6 L59.86,38 M63.14,6 L66.43,38 M69.71,6 L73.00,38 M76.29,6 L79.57,38 M82.86,6 L86.14,38 M89.43,6 L92.71,38"/>
                <path class="coil-front" vector-effect="non-scaling-stroke" d="M7.29,38 L10.57,6 M13.86,38 L17.14,6 M20.43,38 L23.71,6 M27.00,38 L30.29,6 M33.57,38 L36.86,6 M40.14,38 L43.43,6 M46.71,38 L50.00,6 M53.29,38 L56.57,6 M59.86,38 L63.14,6 M66.43,38 L69.71,6 M73.00,38 L76.29,6 M79.57,38 L82.86,6 M86.14,38 L89.43,6 M92.71,38 L96.00,6"/>
              </svg>
              <span class="oscillator-force" id="oscillator-force" aria-hidden="true"><b>F<sub>đh</sub></b></span>
              <span class="oscillator-mass scene-grabbable" id="oscillator-mass" tabindex="0" role="slider" aria-label="Kéo quả nặng sang trái hoặc phải rồi thả để dao động"><span class="osc-mass-val">1,00 kg</span><span class="osc-vel-val">v = 0 m/s</span></span>
              <span class="oscillator-center" aria-hidden="true"></span>
            </div>
            <svg class="oscillation-svg" id="oscillation-svg" aria-hidden="true" data-pve-layer="vectors"></svg>
            <p id="scene-caption" role="status"></p>
          </div>
          <div class="mechanics-quick physics-first-quick" role="group" aria-label="Tình huống thử nhanh">
            <button type="button" class="button secondary" data-mech-example="left">Kéo trái</button>
            <button type="button" class="button secondary" data-mech-example="right">Kéo phải</button>
            <button type="button" class="button secondary" data-mech-example="soft">Lò xo mềm</button>
          </div>
          <div class="mechanics-visual-key" aria-hidden="true"><span><i></i> Vật mô phỏng</span><span><i></i> Kéo vật để đổi biên độ A</span><span>Vạch nét đứt: −A · VTCB (x = 0) · +A</span></div>
          <p class="scene-gesture-hint" id="mechanics-gesture-hint">Kéo quả nặng sang trái hoặc phải rồi thả để bắt đầu dao động. Vạch giữa là vị trí cân bằng; hai vạch cam là hai biên −A và +A. Dùng phím ← → khi chọn vật; chạm nền để tua thời gian.</p>
          <div class="mechanics-controls">
            <div class="mechanics-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
            <label class="timeline-label" for="scrubber">Thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Thời điểm trong mô phỏng">
          </div>
          <div class="mechanics-energy-bars" id="mechanics-energy-bars"><div class="energy-item"><span id="energy-label-one">ĐỘNG NĂNG</span><progress id="energy-one" value="0" max="100"></progress></div><div class="energy-item"><span id="energy-label-two">THẾ NĂNG</span><progress id="energy-two" value="0" max="100"></progress></div></div>
          <div class="mechanics-measurements physics-first-meters">${config.readouts.map(readout => `<div><span>${readout.label}</span><strong data-readout="${readout.key}">0</strong><small>${readout.unit}</small></div>`).join('')}</div>
        </div>
      </section>
      <aside class="mechanics-panel physics-first-controls">
        <div class="control-heading"><h2>Thiết lập</h2><span>SI</span></div>
        <div class="mechanics-parameters">${config.parameters.map(parameter => `<div class="mechanics-parameter"><label for="param-${parameter.key}">${parameter.label}</label><input id="param-${parameter.key}" type="range" min="${parameter.min}" max="${parameter.max}" step="${parameter.step}" value="${params[parameter.key]}" aria-label="${parameter.label}"><span data-param-value="${parameter.key}"></span></div>`).join('')}</div>
        <p id="model-note" class="mechanics-note"></p>
        <details class="assumptions"><summary>Giả định vật lý</summary><ul>${config.assumptions.map(text => `<li>${text}</li>`).join('')}</ul></details>
      </aside>
    </div>
    <section class="mechanics-graphs"><div class="section-heading"><div><h2>${config.graphHeading}</h2><p>Đồ thị được đồng bộ với thời gian trên mô phỏng.</p></div></div><div class="graphs-grid">${config.graphs.map(graph => `<article class="graph-card" id="graph-${graph.key}"></article>`).join('')}</div></section>
    <section id="simulation-measurements"></section>`;

  const $ = selector => main.querySelector(selector);
  const stage = $('.mechanics-scene');
  const svg = $('#oscillation-svg');
  const massEl = $('#oscillator-mass');
  const springEl = $('#spring-coil');
  const anchorEl = $('.oscillator-anchor');
  const railEl = $('.oscillator-rail');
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

  let stageW = 680;
  let stageH = 425;
  let lastState = model.at(0);
  const measureStage = () => {
    if (stage.clientWidth > 0 && stage.clientHeight > 0) {
      stageW = stage.clientWidth;
      stageH = stage.clientHeight;
    }
    svg.setAttribute('viewBox', `0 0 ${stageW.toFixed(1)} ${stageH.toFixed(1)}`);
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
    const { width: mw, height: mh } = oscillatorMassSize(params.mass, stageW);
    const track = createOscillatorTrack(params.amplitude, stageW, mw);
    const massCenterX = track.toPx(state.position);
    const compact = stageW < 500;

    // Vertical layout anchored cleanly to stageH
    const energyCardH = 82;
    const energyCardY = stageH - 38 - energyCardH; // sits cleanly above caption
    const railY = Math.max(216, energyCardY - 46);
    const centerY = railY - mh / 2 - 6;
    const massTop = centerY - mh / 2;

    anchorEl.style.top = `${Math.round(centerY - 68)}px`;
    railEl.style.top = `${Math.round(railY)}px`;

    massEl.style.width = `${mw}px`;
    massEl.style.height = `${mh}px`;
    massEl.style.top = `${Math.round(massTop)}px`;
    massEl.style.left = `${massCenterX.toFixed(1)}px`;
    massEl.style.transform = 'translateX(-50%)';
    massEl.querySelector('.osc-mass-val').textContent = `${format(params.mass)} kg`;
    massEl.querySelector('.osc-vel-val').textContent = `v = ${format(state.velocity)} m/s`;

    const springLeft = track.wallRight;
    const springWidth = Math.max(20, massCenterX - mw / 2 - springLeft);
    springEl.style.left = `${springLeft.toFixed(1)}px`;
    springEl.style.width = `${springWidth.toFixed(1)}px`;
    springEl.style.top = `${Math.round(centerY - 38)}px`;

    const restoring = -params.stiffness * state.position;
    forceMirror.dataset.direction = restoring >= 0 ? 'right' : 'left';
    forceMirror.dataset.value = format(Math.abs(restoring));
    forceMirror.title = `F = −kx = ${format(restoring)} N`;

    const parts = [];
    const bandTop = Math.max(82, massTop - 28);
    const bandBottom = railY;
    const leftAmp = track.leftAmplitudeX;
    const rightAmp = track.rightAmplitudeX;

    // 1. Shaded oscillation range [-A, +A]
    parts.push(`<rect class="osc-band" x="${leftAmp.toFixed(1)}" y="${bandTop.toFixed(1)}" width="${Math.max(2, rightAmp - leftAmp).toFixed(1)}" height="${(bandBottom - bandTop).toFixed(1)}" rx="6"/>`);

    // 2. Amplitude limit lines (-A and +A)
    const ampLabelY = compact ? bandTop - 10 : bandTop - 8;
    const ampGap = rightAmp - leftAmp;
    const showDetailedAmp = !compact && ampGap >= 150;
    const leftAmpTxt = showDetailedAmp ? `−A = −${format(params.amplitude)} m` : '−A';
    const rightAmpTxt = showDetailedAmp ? `+A = +${format(params.amplitude)} m` : '+A';
    parts.push(`<line class="osc-amp-line" x1="${leftAmp.toFixed(1)}" x2="${leftAmp.toFixed(1)}" y1="${bandTop.toFixed(1)}" y2="${(railY + 12).toFixed(1)}"/>`);
    parts.push(`<line class="osc-amp-line" x1="${rightAmp.toFixed(1)}" x2="${rightAmp.toFixed(1)}" y1="${bandTop.toFixed(1)}" y2="${(railY + 12).toFixed(1)}"/>`);
    parts.push(`<text class="osc-amp-label" x="${Math.max(12, leftAmp - 4).toFixed(1)}" y="${ampLabelY.toFixed(1)}" text-anchor="${ampGap < 120 ? 'end' : 'middle'}">${leftAmpTxt}</text>`);
    parts.push(`<text class="osc-amp-label" x="${Math.min(stageW - 12, rightAmp + 4).toFixed(1)}" y="${ampLabelY.toFixed(1)}" text-anchor="${ampGap < 120 ? 'start' : 'middle'}">${rightAmpTxt}</text>`);

    // 3. Equilibrium marker (VTCB · x = 0) positioned cleanly above the band and ±A labels
    const eqPillW = compact ? 78 : 104;
    const eqPillY = compact ? Math.max(50, bandTop - 52) : Math.max(48, bandTop - 32);
    parts.push(`<line class="osc-eq-line" x1="${track.eqX.toFixed(1)}" x2="${track.eqX.toFixed(1)}" y1="${(eqPillY + 20).toFixed(1)}" y2="${(railY + 14).toFixed(1)}"/>`);
    parts.push(`<rect class="osc-eq-pill" x="${(track.eqX - eqPillW / 2).toFixed(1)}" y="${eqPillY.toFixed(1)}" width="${eqPillW}" height="20" rx="10"/>`);
    parts.push(`<text class="osc-eq-label" x="${track.eqX.toFixed(1)}" y="${(eqPillY + 13.5).toFixed(1)}" text-anchor="middle">${compact ? 'x = 0' : 'VTCB · x = 0'}</text>`);

    // 4. Calibrated ruler below the rail (-A, 0, +A plus half-amplitude ticks when wide)
    const rulerY = railY + 14;
    parts.push(`<line class="osc-ruler-line" x1="${(track.wallRight + 6).toFixed(1)}" x2="${(stageW - 18).toFixed(1)}" y1="${rulerY.toFixed(1)}" y2="${rulerY.toFixed(1)}"/>`);
    const tickValues = ampGap >= 140
      ? [-params.amplitude, -params.amplitude / 2, 0, params.amplitude / 2, params.amplitude]
      : [-params.amplitude, 0, params.amplitude];
    for (const val of tickValues) {
      const tx = track.toPx(val);
      const isMajor = Math.abs(val) < 1e-6 || Math.abs(Math.abs(val) - params.amplitude) < 1e-6;
      parts.push(`<line class="osc-ruler-tick" x1="${tx.toFixed(1)}" x2="${tx.toFixed(1)}" y1="${rulerY.toFixed(1)}" y2="${(rulerY + (isMajor ? 8 : 5)).toFixed(1)}"/>`);
      if (isMajor) {
        const lbl = Math.abs(val) < 1e-6 ? '0' : `${val > 0 ? '+' : '−'}${format(Math.abs(val))}`;
        parts.push(`<text class="osc-ruler-text" x="${tx.toFixed(1)}" y="${(rulerY + 20).toFixed(1)}" text-anchor="middle">${lbl}</text>`);
      }
    }
    parts.push(`<text class="osc-ruler-text" x="${(stageW - 16).toFixed(1)}" y="${(rulerY + 20).toFixed(1)}" text-anchor="end">m</text>`);

    // 5. Restoring force F_đh = -kx (starts at mass edge pointing back to equilibrium)
    if (Math.abs(state.position) > 1e-3 && Math.abs(restoring) > 1e-4) {
      const fDir = restoring > 0 ? 1 : -1;
      const startX = massCenterX + fDir * (mw / 2 + 2);
      const maxF = Math.max(1e-6, params.stiffness * params.amplitude);
      const maxArrowPx = Math.min(110, track.halfTrackPx * 0.72);
      const fLen = Math.max(18, (Math.abs(restoring) / maxF) * maxArrowPx);
      const endX = Math.max(track.wallRight + 10, Math.min(stageW - 14, startX + fDir * fLen));
      const actualLen = Math.abs(endX - startX);
      if (actualLen > 8) {
        const fy = centerY - 6;
        const head = Math.min(11, actualLen * 0.45);
        parts.push(`<line class="osc-force-line" x1="${startX.toFixed(1)}" y1="${fy.toFixed(1)}" x2="${(endX - fDir * head * 0.75).toFixed(1)}" y2="${fy.toFixed(1)}"/>`);
        parts.push(`<path class="osc-force-head" d="M${endX.toFixed(1)},${fy.toFixed(1)} L${(endX - fDir * head).toFixed(1)},${(fy - 5).toFixed(1)} L${(endX - fDir * head).toFixed(1)},${(fy + 5).toFixed(1)}Z"/>`);
        const fLabelX = compact ? track.eqX : Math.max(54, Math.min(stageW - 54, (startX + endX) / 2));
        const fLabelY = compact ? eqPillY - 14 : massTop - 10;
        parts.push(`<text class="osc-force-text" x="${fLabelX.toFixed(1)}" y="${fLabelY.toFixed(1)}" text-anchor="middle">${sub('F', 'đh')} = ${format(Math.abs(restoring))} N</text>`);
      }
    }

    // 6. Live velocity vector v above mass (only when |v| > 0)
    const vMax = Math.max(1e-6, params.amplitude * model.angularFrequency);
    if (Math.abs(state.velocity) > vMax * 0.02) {
      const vDir = state.velocity > 0 ? 1 : -1;
      const vLen = Math.max(16, (Math.abs(state.velocity) / vMax) * Math.min(92, track.halfTrackPx * 0.55));
      const vy = massTop - 26;
      const vxEnd = Math.max(track.wallRight + 12, Math.min(stageW - 14, massCenterX + vDir * vLen));
      const head = Math.min(9, Math.abs(vxEnd - massCenterX) * 0.45);
      parts.push(`<line class="osc-vel-line" x1="${massCenterX.toFixed(1)}" y1="${vy.toFixed(1)}" x2="${(vxEnd - vDir * head * 0.75).toFixed(1)}" y2="${vy.toFixed(1)}"/>`);
      parts.push(`<path class="osc-vel-head" d="M${vxEnd.toFixed(1)},${vy.toFixed(1)} L${(vxEnd - vDir * head).toFixed(1)},${(vy - 4.5).toFixed(1)} L${(vxEnd - vDir * head).toFixed(1)},${(vy + 4.5).toFixed(1)}Z"/>`);
      const vTxtX = vDir > 0 ? Math.min(stageW - 14, vxEnd + 6) : Math.max(14, vxEnd - 6);
      parts.push(`<text class="osc-vel-text" x="${vTxtX.toFixed(1)}" y="${(vy + 4).toFixed(1)}" text-anchor="${vDir > 0 ? 'start' : 'end'}">v</text>`);
    }

    // 7. Live Kinetic & Potential Energy Bar Pair inside the canvas (synced strictly to engine state)
    const energy = computeOscillatorEnergyBars(model, state);
    const cardPadX = compact ? 12 : 18;
    const cardW = stageW - cardPadX * 2;
    const lblCol = compact ? 64 : 112;
    const valCol = compact ? 74 : 104;
    const barX = cardPadX + lblCol;
    const barW = Math.max(60, cardW - lblCol - valCol - 12);
    const valX = cardPadX + cardW - 10;

    parts.push(`<rect class="osc-energy-card" x="${cardPadX}" y="${energyCardY.toFixed(1)}" width="${cardW.toFixed(1)}" height="${energyCardH}" rx="12"/>`);
    parts.push(`<text class="osc-energy-header" x="${cardPadX + 12}" y="${(energyCardY + 19).toFixed(1)}">${compact ? `W = Wđ + Wt = ${format(energy.totalEnergy)} J` : `TRAO ĐỔI NĂNG LƯỢNG · Cơ năng W = Wđ + Wt = ${format(energy.totalEnergy)} J`}</text>`);

    const row1Y = energyCardY + 41;
    parts.push(`<text class="osc-energy-label ke" x="${cardPadX + 12}" y="${(row1Y + 4).toFixed(1)}">${compact ? 'Wđ' : 'Động năng Wđ'}</text>`);
    parts.push(`<rect class="osc-energy-track" x="${barX.toFixed(1)}" y="${(row1Y - 6).toFixed(1)}" width="${barW.toFixed(1)}" height="12" rx="6"/>`);
    if (energy.keRatio > 0.002) {
      parts.push(`<rect class="osc-energy-fill ke" x="${barX.toFixed(1)}" y="${(row1Y - 6).toFixed(1)}" width="${Math.max(4, barW * energy.keRatio).toFixed(1)}" height="12" rx="6"/>`);
    }
    parts.push(`<text class="osc-energy-val" x="${valX.toFixed(1)}" y="${(row1Y + 4).toFixed(1)}" text-anchor="end">${format(energy.kineticEnergy)} J (${Math.round(energy.keRatio * 100)}%)</text>`);

    const row2Y = energyCardY + 64;
    parts.push(`<text class="osc-energy-label pe" x="${cardPadX + 12}" y="${(row2Y + 4).toFixed(1)}">${compact ? 'Wt' : 'Thế năng Wt'}</text>`);
    parts.push(`<rect class="osc-energy-track" x="${barX.toFixed(1)}" y="${(row2Y - 6).toFixed(1)}" width="${barW.toFixed(1)}" height="12" rx="6"/>`);
    if (energy.peRatio > 0.002) {
      parts.push(`<rect class="osc-energy-fill pe" x="${barX.toFixed(1)}" y="${(row2Y - 6).toFixed(1)}" width="${Math.max(4, barW * energy.peRatio).toFixed(1)}" height="12" rx="6"/>`);
    }
    parts.push(`<text class="osc-energy-val" x="${valX.toFixed(1)}" y="${(row2Y + 4).toFixed(1)}" text-anchor="end">${format(energy.potentialEnergy)} J (${Math.round(energy.peRatio * 100)}%)</text>`);

    svg.innerHTML = parts.join('');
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
    $('#stage-left-status').textContent = `CHU KỲ T = ${format(model.period)} s`;
    $('#stage-right-status').textContent = `x = ${format(state.position)} m`;
    const energy = computeOscillatorEnergyBars(model, state);
    $('#energy-one').value = 100 * energy.keRatio;
    $('#energy-two').value = 100 * energy.peRatio;
    $('#energy-label-one').textContent = `ĐỘNG NĂNG: ${format(energy.kineticEnergy)} J`;
    $('#energy-label-two').textContent = `THẾ NĂNG: ${format(energy.potentialEnergy)} J`;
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
