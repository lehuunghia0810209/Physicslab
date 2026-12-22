import '../../styles/mechanics.css';
import '../simulation-first-half.css';
import './oscillation.css';
import '../../styles/sim-scenes-b.css';
import { OSCILLATION_DEFAULTS, createOscillation } from '../../core/oscillation.js';
import { format } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { setMarkupParts } from '../../engines/svg.js';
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
            <svg class="scene-env-svg" id="oscillation-env-svg" aria-hidden="true"></svg>
            <div class="oscillator-track">
              <span class="oscillator-rail" aria-hidden="true"></span>
              <span class="oscillator-anchor" aria-hidden="true"></span>
              <svg class="oscillator-spring" id="spring-coil" viewBox="0 0 180 76" aria-hidden="true">
                <path class="coil-lead" d=""/>
                <path class="coil-back" d=""/>
                <path class="coil-front" d=""/>
                <path class="coil-spec" d=""/>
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
  const envSvg = $('#oscillation-env-svg');
  const svg = $('#oscillation-svg');
  const massEl = $('#oscillator-mass');
  const springEl = $('#spring-coil');
  const coilLeadPath = springEl.querySelector('.coil-lead');
  const coilBackPath = springEl.querySelector('.coil-back');
  const coilFrontPath = springEl.querySelector('.coil-front');
  const coilSpecPath = springEl.querySelector('.coil-spec');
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
    const { width: mw, height: mh } = oscillatorMassSize(params.mass, stageW);
    const track = createOscillatorTrack(params.amplitude, stageW, mw);
    const massCenterX = track.toPx(state.position);
    const compact = stageW < 500;

    // Vertical layout anchored cleanly to stageH with dedicated non-overlapping lanes
    const energyCardH = compact ? 92 : 96;
    const energyCardY = stageH - 12 - energyCardH;
    const railY = Math.max(208, energyCardY - 40);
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
    const springWidth = Math.max(24, massCenterX - mw / 2 - springLeft);
    springEl.style.left = `${springLeft.toFixed(1)}px`;
    springEl.style.width = `${springWidth.toFixed(1)}px`;
    springEl.style.top = `${Math.round(centerY - 38)}px`;
    // Build true pixel-space 3D helical turns (shaded back curves behind bright front curves)
    const coilH = 76;
    const midY = 38;
    const topY = 16;
    const botY = 60;
    const turns = 10;
    const lead = Math.min(12, springWidth * 0.12);
    const span = Math.max(8, springWidth - lead * 2);
    const dx = span / turns;
    const wireW = 3.0 + 2.2 * Math.sqrt(Math.max(0, params.stiffness - 1) / 199);
    springEl.style.setProperty('--coil-w', wireW.toFixed(2));
    springEl.setAttribute('viewBox', `0 0 ${springWidth.toFixed(1)} ${coilH}`);
    const backSegs = [];
    const frontSegs = [];
    const specSegs = [];
    for (let i = 0; i < turns; i++) {
      const x0 = lead + i * dx;
      const xm = x0 + dx * 0.5;
      const x1 = x0 + dx;
      // Back half-turn (top -> bottom receding behind axis)
      backSegs.push(`M${x0.toFixed(1)},${topY} C${(x0 + dx * 0.36).toFixed(1)},${topY} ${(x0 + dx * 0.14).toFixed(1)},${botY} ${xm.toFixed(1)},${botY}`);
      // Front half-turn (bottom -> top crossing in front)
      frontSegs.push(`M${xm.toFixed(1)},${botY} C${(x0 + dx * 0.86).toFixed(1)},${botY} ${(x0 + dx * 0.64).toFixed(1)},${topY} ${x1.toFixed(1)},${topY}`);
      specSegs.push(`M${(xm + dx * 0.04).toFixed(1)},${botY - 1.5} C${(x0 + dx * 0.82).toFixed(1)},${botY - 1.5} ${(x0 + dx * 0.62).toFixed(1)},${topY + 1.5} ${(x1 - dx * 0.04).toFixed(1)},${topY + 1.5}`);
    }
    coilLeadPath.setAttribute('d', `M0,${midY} L${(lead * 0.5).toFixed(1)},${midY} L${lead.toFixed(1)},${topY} M${(springWidth - lead).toFixed(1)},${topY} L${(springWidth - lead * 0.5).toFixed(1)},${midY} L${springWidth.toFixed(1)},${midY}`);
    coilBackPath.setAttribute('d', backSegs.join(' '));
    coilFrontPath.setAttribute('d', frontSegs.join(' '));
    coilSpecPath.setAttribute('d', specSegs.join(' '));

    const restoring = -params.stiffness * state.position;
    forceMirror.dataset.direction = restoring >= 0 ? 'right' : 'left';
    forceMirror.dataset.value = format(Math.abs(restoring));
    forceMirror.title = `F = −kx = ${format(restoring)} N`;

    const envParts = [];
    const parts = [];
    const eqPillY = 12;
    const ampLabelY = 50;
    const bandTop = 60;
    const bandBottom = railY;
    const leftAmp = track.leftAmplitudeX;
    const rightAmp = track.rightAmplitudeX;

    // 0. White lab wall seams, steel end-bracket post, bolts, sleeve bearing & reference band (behind bob)
    const wallStep = compact ? 110 : 160;
    for (let wx = wallStep; wx < stageW - 40; wx += wallStep) {
      envParts.push(`<line class="osc-wall-seam" x1="${wx}" y1="0" x2="${wx}" y2="${(energyCardY - 8).toFixed(1)}"/>`);
    }
    envParts.push(`<line class="osc-wall-seam" x1="0" y1="${(railY + 9).toFixed(1)}" x2="${stageW.toFixed(1)}" y2="${(railY + 9).toFixed(1)}"/>`);

    // Shaded oscillation range [-A, +A] and vertical reference lines behind the bob
    envParts.push(`<rect class="osc-band" x="${leftAmp.toFixed(1)}" y="${bandTop.toFixed(1)}" width="${Math.max(2, rightAmp - leftAmp).toFixed(1)}" height="${(bandBottom - bandTop).toFixed(1)}" rx="5"/>`);
    envParts.push(`<line class="osc-amp-line" x1="${leftAmp.toFixed(1)}" x2="${leftAmp.toFixed(1)}" y1="${bandTop.toFixed(1)}" y2="${(railY + 12).toFixed(1)}"/>`);
    envParts.push(`<line class="osc-amp-line" x1="${rightAmp.toFixed(1)}" x2="${rightAmp.toFixed(1)}" y1="${bandTop.toFixed(1)}" y2="${(railY + 12).toFixed(1)}"/>`);
    envParts.push(`<line class="osc-eq-line" x1="${track.eqX.toFixed(1)}" x2="${track.eqX.toFixed(1)}" y1="${(eqPillY + 20).toFixed(1)}" y2="${(railY + 14).toFixed(1)}"/>`);

    // Right steel end-bracket post completing the steel lab frame
    const rightPostX = stageW - (compact ? 18 : 26);
    const postTop = Math.round(centerY - 44);
    const postH = Math.round(railY + 14 - postTop);
    envParts.push(`<rect class="osc-frame-post" x="${rightPostX.toFixed(1)}" y="${postTop}" width="${compact ? 10 : 14}" height="${postH}" rx="2"/>`);
    envParts.push(`<circle class="osc-frame-bolt" cx="${(rightPostX + (compact ? 5 : 7)).toFixed(1)}" cy="${postTop + 10}" r="2.2"/>`);
    envParts.push(`<circle class="osc-frame-bolt" cx="${(rightPostX + (compact ? 5 : 7)).toFixed(1)}" cy="${(railY + 4).toFixed(1)}" r="2.2"/>`);
    // Linear sleeve bearing under the cylindrical bob riding on the steel guide rail
    const bearingW = Math.min(46, mw * 0.52);
    envParts.push(`<rect class="osc-bearing" x="${(massCenterX - bearingW / 2).toFixed(1)}" y="${(railY - 4).toFixed(1)}" width="${bearingW.toFixed(1)}" height="11" rx="2.5"/>`);
    setMarkupParts(envSvg, envParts);

    // 1. Amplitude limit labels (−A and +A) guaranteed clear of VTCB pill and each other
    const ampGap = rightAmp - leftAmp;
    const showDetailedAmp = !compact && ampGap >= 165;
    const leftAmpTxt = showDetailedAmp ? `−A = −${format(params.amplitude)} m` : '−A';
    const rightAmpTxt = showDetailedAmp ? `+A = +${format(params.amplitude)} m` : '+A';
    const tightAmp = ampGap < 115;
    const edgePad = showDetailedAmp ? 48 : 16;
    const leftAmpX = tightAmp ? Math.max(24, leftAmp - 6) : Math.max(edgePad, Math.min(stageW - edgePad, leftAmp));
    const rightAmpX = tightAmp ? Math.min(stageW - 24, rightAmp + 6) : Math.max(edgePad, Math.min(stageW - edgePad, rightAmp));
    parts.push(`<text class="osc-amp-label" x="${leftAmpX.toFixed(1)}" y="${ampLabelY}" text-anchor="${tightAmp ? 'end' : 'middle'}">${leftAmpTxt}</text>`);
    parts.push(`<text class="osc-amp-label" x="${rightAmpX.toFixed(1)}" y="${ampLabelY}" text-anchor="${tightAmp ? 'start' : 'middle'}">${rightAmpTxt}</text>`);

    // 2. Equilibrium marker pill (VTCB · x = 0) at top lane
    const eqPillW = compact ? 74 : 104;
    parts.push(`<rect class="osc-eq-pill" x="${(track.eqX - eqPillW / 2).toFixed(1)}" y="${eqPillY}" width="${eqPillW}" height="20" rx="10"/>`);
    parts.push(`<text class="osc-eq-label" x="${track.eqX.toFixed(1)}" y="${(eqPillY + 13.5).toFixed(1)}" text-anchor="middle">${compact ? 'x = 0' : 'VTCB · x = 0'}</text>`);

    // 3. Calibrated ruler below the steel rail (suppresses ±A numeric text when ampGap < 76 so 0 never collides)
    const rulerY = railY + 14;
    parts.push(`<line class="osc-ruler-line" x1="${(track.wallRight + 6).toFixed(1)}" x2="${(rightPostX - 4).toFixed(1)}" y1="${rulerY.toFixed(1)}" y2="${rulerY.toFixed(1)}"/>`);
    const tickValues = ampGap >= 145
      ? [-params.amplitude, -params.amplitude / 2, 0, params.amplitude / 2, params.amplitude]
      : [-params.amplitude, 0, params.amplitude];
    for (const val of tickValues) {
      const tx = track.toPx(val);
      const isZero = Math.abs(val) < 1e-6;
      const isAmp = Math.abs(Math.abs(val) - params.amplitude) < 1e-6;
      const isMajor = isZero || isAmp;
      parts.push(`<line class="osc-ruler-tick" x1="${tx.toFixed(1)}" x2="${tx.toFixed(1)}" y1="${rulerY.toFixed(1)}" y2="${(rulerY + (isMajor ? 8 : 5)).toFixed(1)}"/>`);
      if (isZero || (isAmp && ampGap >= 76)) {
        const lbl = isZero ? '0' : `${val > 0 ? '+' : '−'}${format(Math.abs(val))}`;
        parts.push(`<text class="osc-ruler-text" x="${tx.toFixed(1)}" y="${(rulerY + 20).toFixed(1)}" text-anchor="middle">${lbl}</text>`);
      }
    }
    parts.push(`<text class="osc-ruler-text" x="${(stageW - 14).toFixed(1)}" y="${(rulerY + 20).toFixed(1)}" text-anchor="end">m</text>`);

    // 4. Restoring force F_đh = -kx (starts at bob edge pointing toward equilibrium; label in lower lane)
    if (Math.abs(state.position) > 1e-3 && Math.abs(restoring) > 1e-4) {
      const fDir = restoring > 0 ? 1 : -1;
      const startX = massCenterX + fDir * (mw / 2 + 2);
      const maxF = Math.max(1e-6, params.stiffness * params.amplitude);
      const maxArrowPx = Math.min(110, track.halfTrackPx * 0.72);
      const fLen = Math.max(18, (Math.abs(restoring) / maxF) * maxArrowPx);
      const endX = Math.max(track.wallRight + 10, Math.min(rightPostX - 6, startX + fDir * fLen));
      const actualLen = Math.abs(endX - startX);
      if (actualLen > 8) {
        const fy = centerY;
        const head = Math.min(11, actualLen * 0.45);
        parts.push(`<line class="osc-force-line" x1="${startX.toFixed(1)}" y1="${fy.toFixed(1)}" x2="${(endX - fDir * head * 0.75).toFixed(1)}" y2="${fy.toFixed(1)}"/>`);
        parts.push(`<path class="osc-force-head" d="M${endX.toFixed(1)},${fy.toFixed(1)} L${(endX - fDir * head).toFixed(1)},${(fy - 5).toFixed(1)} L${(endX - fDir * head).toFixed(1)},${(fy + 5).toFixed(1)}Z"/>`);
        const fLabelX = Math.max(58, Math.min(stageW - 58, (startX + endX) / 2));
        const fLabelY = massTop - 12;
        parts.push(`<text class="osc-force-text" x="${fLabelX.toFixed(1)}" y="${fLabelY.toFixed(1)}" text-anchor="middle">${sub('F', 'đh')} = ${format(Math.abs(restoring))} N</text>`);
      }
    }

    // 5. Live velocity vector v in dedicated upper lane (28 px clear above F_đh label)
    const vMax = Math.max(1e-6, params.amplitude * model.angularFrequency);
    if (Math.abs(state.velocity) > vMax * 0.02) {
      const vDir = state.velocity > 0 ? 1 : -1;
      const vLen = Math.max(16, (Math.abs(state.velocity) / vMax) * Math.min(92, track.halfTrackPx * 0.55));
      const vy = Math.max(bandTop + 14, massTop - 40);
      const vxEnd = Math.max(track.wallRight + 14, Math.min(rightPostX - 10, massCenterX + vDir * vLen));
      const head = Math.min(9, Math.abs(vxEnd - massCenterX) * 0.45);
      parts.push(`<line class="osc-vel-line" x1="${massCenterX.toFixed(1)}" y1="${vy.toFixed(1)}" x2="${(vxEnd - vDir * head * 0.75).toFixed(1)}" y2="${vy.toFixed(1)}"/>`);
      parts.push(`<path class="osc-vel-head" d="M${vxEnd.toFixed(1)},${vy.toFixed(1)} L${(vxEnd - vDir * head).toFixed(1)},${(vy - 4.5).toFixed(1)} L${(vxEnd - vDir * head).toFixed(1)},${(vy + 4.5).toFixed(1)}Z"/>`);
      const vTxtX = vDir > 0 ? Math.min(stageW - 14, vxEnd + 6) : Math.max(14, vxEnd - 6);
      parts.push(`<text class="osc-vel-text" x="${vTxtX.toFixed(1)}" y="${(vy + 4).toFixed(1)}" text-anchor="${vDir > 0 ? 'start' : 'end'}">v</text>`);
    }

    // 6. Star: Energy Exchange Panel (combined W = Wđ + Wt split strip + individual bars)
    const energy = computeOscillatorEnergyBars(model, state);
    const cardPadX = compact ? 10 : 16;
    const cardW = stageW - cardPadX * 2;
    const lblCol = compact ? 52 : 110;
    const valCol = compact ? 104 : 106;
    const barX = cardPadX + lblCol;
    const barW = Math.max(60, cardW - lblCol - valCol - 12);
    const valX = cardPadX + cardW - 10;

    parts.push(`<rect class="osc-energy-card" x="${cardPadX}" y="${energyCardY.toFixed(1)}" width="${cardW.toFixed(1)}" height="${energyCardH}" rx="10"/>`);
    parts.push(`<text class="osc-energy-header" x="${cardPadX + 12}" y="${(energyCardY + 18).toFixed(1)}">${compact ? `W = Wđ + Wt = ${format(energy.totalEnergy)} J` : `TRAO ĐỔI NĂNG LƯỢNG · Cơ năng W = Wđ + Wt = ${format(energy.totalEnergy)} J`}</text>`);

    // Combined 100% conservation strip showing exact Wđ + Wt = W exchange
    const splitY = energyCardY + 26;
    const splitW = cardW - 24;
    const splitX = cardPadX + 12;
    const keSplitW = splitW * energy.keRatio;
    parts.push(`<rect class="osc-energy-track" x="${splitX.toFixed(1)}" y="${splitY.toFixed(1)}" width="${splitW.toFixed(1)}" height="6" rx="3"/>`);
    if (keSplitW > 0.5) {
      parts.push(`<rect class="osc-energy-fill ke" x="${splitX.toFixed(1)}" y="${splitY.toFixed(1)}" width="${keSplitW.toFixed(1)}" height="6" rx="3"/>`);
    }
    if (splitW - keSplitW > 0.5) {
      parts.push(`<rect class="osc-energy-fill pe" x="${(splitX + keSplitW).toFixed(1)}" y="${splitY.toFixed(1)}" width="${(splitW - keSplitW).toFixed(1)}" height="6" rx="3"/>`);
    }
    if (keSplitW > 2 && splitW - keSplitW > 2) {
      parts.push(`<line class="osc-energy-split" x1="${(splitX + keSplitW).toFixed(1)}" x2="${(splitX + keSplitW).toFixed(1)}" y1="${(splitY - 1).toFixed(1)}" y2="${(splitY + 7).toFixed(1)}"/>`);
    }

    const row1Y = energyCardY + 51;
    parts.push(`<text class="osc-energy-label ke" x="${cardPadX + 12}" y="${(row1Y + 4).toFixed(1)}">${compact ? 'Wđ' : 'Động năng Wđ'}</text>`);
    parts.push(`<rect class="osc-energy-track" x="${barX.toFixed(1)}" y="${(row1Y - 6).toFixed(1)}" width="${barW.toFixed(1)}" height="11" rx="5.5"/>`);
    if (energy.keRatio > 0.002) {
      parts.push(`<rect class="osc-energy-fill ke" x="${barX.toFixed(1)}" y="${(row1Y - 6).toFixed(1)}" width="${Math.max(4, barW * energy.keRatio).toFixed(1)}" height="11" rx="5.5"/>`);
    }
    parts.push(`<text class="osc-energy-val" x="${valX.toFixed(1)}" y="${(row1Y + 4).toFixed(1)}" text-anchor="end">${format(energy.kineticEnergy)} J (${Math.round(energy.keRatio * 100)}%)</text>`);

    const row2Y = energyCardY + 74;
    parts.push(`<text class="osc-energy-label pe" x="${cardPadX + 12}" y="${(row2Y + 4).toFixed(1)}">${compact ? 'Wt' : 'Thế năng Wt'}</text>`);
    parts.push(`<rect class="osc-energy-track" x="${barX.toFixed(1)}" y="${(row2Y - 6).toFixed(1)}" width="${barW.toFixed(1)}" height="11" rx="5.5"/>`);
    if (energy.peRatio > 0.002) {
      parts.push(`<rect class="osc-energy-fill pe" x="${barX.toFixed(1)}" y="${(row2Y - 6).toFixed(1)}" width="${Math.max(4, barW * energy.peRatio).toFixed(1)}" height="11" rx="5.5"/>`);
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
