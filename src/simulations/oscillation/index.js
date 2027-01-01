import '../../styles/mechanics.css';
import './oscillation.css';
import { OSCILLATION_DEFAULTS, createOscillation } from '../../core/oscillation.js';
import { format } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { GraphRenderer } from '../../engines/graph.js';
import { apparatusMarkup } from '../../engines/apparatus.js';
import { normalizePointerX, quantizeParameter } from '../../core/direct-manipulation.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import {
  oscillatorMassSize,
  createOscillatorTrack,
  computeOscillatorEnergyBars
} from './scene-layout.js';

const SETTLE_MS = 140;
const PHASE_DIAL_MIN_W = 480;
const PHASE_DIAL_RESERVE = 112;
const PHASE_DIAL_R = 33;

const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const lerp = (a, b, t) => t >= 1 ? b : a + (b - a) * t;
const lerpAngle = (a, b, t) => {
  if (t >= 1) return b;
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + diff * t;
};

const setAttr = (el, name, value) => {
  if (!el) return;
  const str = String(value);
  if (el.getAttribute(name) !== str) el.setAttribute(name, str);
};
const setText = (el, value) => {
  if (!el) return;
  const str = String(value);
  if (el.textContent !== str) el.textContent = str;
};

const sym = (letter, sub = '') =>
  `<tspan class="osc-sym">${letter}</tspan>${sub ? `<tspan class="osc-sub" dy="3">${sub}</tspan><tspan dy="-3">&#8203;</tspan>` : ''}`;

const fmtE = value => {
  const clean = Math.abs(value) < 1e-6 ? 0 : value;
  const digits = Math.abs(clean) >= 100 ? 0 : Math.abs(clean) >= 10 ? 1 : 2;
  return format(clean, digits);
};

// Side view of a round-wire helix: the near half of every turn passes in front of the rod, the far half
// behind it. Only the pitch changes with the length; wire and coil diameter stay constant.
function buildCoilPaths(xL, xR, y, radius, coils) {
  const span = Math.max(24, xR - xL);
  const stem = Math.min(10, span * 0.12);
  const c0 = xL + stem;
  const pitch = (span - 2 * stem) / coils;
  const yAt = turn => y - radius * Math.cos(2 * Math.PI * turn);
  const half = from => {
    let d = '';
    for (let i = 0; i <= 8; i++) {
      const turn = from + i / 16;
      d += `${i ? 'L' : 'M'}${(c0 + turn * pitch).toFixed(1)},${yAt(turn).toFixed(1)}`;
    }
    return d;
  };
  let near = `M${xL.toFixed(1)},${y.toFixed(1)}L${c0.toFixed(1)},${yAt(0).toFixed(1)}`, far = '';
  for (let n = 0; n < coils; n++) { near += half(n); far += half(n + 0.5); }
  near += `M${(xR - stem).toFixed(1)},${yAt(coils).toFixed(1)}L${xR.toFixed(1)},${y.toFixed(1)}`;
  return { near, far };
}

function wrapPhaseDeg(rad) {
  let deg = ((rad * 180) / Math.PI) % 360;
  if (deg > 180) deg -= 360;
  if (deg <= -180) deg += 360;
  if (Math.abs(deg) < 0.5) deg = 0;
  return Math.round(deg);
}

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
  explain: model => `ω = √(k/m) = ${Number(model.angularFrequency.toFixed(2)).toLocaleString('vi-VN').replace(/\./g, '\u00a0')} rad/s; chu kì T = ${Number(model.period.toFixed(2)).toLocaleString('vi-VN').replace(/\./g, '\u00a0')} s. Cơ năng không đổi khi bỏ qua ma sát.`,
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
    <div class="page-heading"><div><p class="eyebrow">Cơ học · Lớp ${config.grade}</p><h1>${config.title}</h1><p>${config.subtitle}</p></div><a class="button secondary" href="#/simulations">Thư viện mô phỏng</a></div>
    <div class="mechanics-layout physics-first-layout">
      <section class="mechanics-workbench">
        <div class="mechanics-viewport physics-first-panel">
          <div class="mechanics-viewport-top"><strong id="mechanics-time">t = 0 s</strong></div>
          <div class="mechanics-scene mechanics-scene--oscillation physics-stage" tabindex="0" role="group" aria-label="${config.sceneLabel}. Chạm vùng trống để tua thời gian, dùng phím trái phải hoặc thước thời gian bên dưới.">
            <div class="mechanics-stage-hud" aria-hidden="true"><span id="stage-left-status">Chu kì T = 1,57 s</span><span id="stage-right-status">x = 0,50 m</span></div>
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
              </defs>
              <g id="osc-env-back">
                <path id="osc-spring-far" class="osc-spring-far"/>
                <rect id="osc-rod" rx="2" fill="url(#osc-rod-grad)"/>
                <rect id="osc-end-cap" class="osc-end-cap" width="8" height="36" rx="2"/>
                <line id="osc-eq-line" class="osc-eq-line"/>
                <line id="osc-eq-tick" class="osc-eq-tick"/>
                <line id="osc-amp-guide-l" class="osc-amp-guide"/>
                <line id="osc-amp-guide-r" class="osc-amp-guide"/>
                <line id="osc-amp-tick-l" class="osc-amp-tick"/>
                <line id="osc-amp-tick-r" class="osc-amp-tick"/>
                <path id="osc-well-area" class="osc-well-area"/>
                <path id="osc-well-curve" class="osc-well-curve"/>
              </g>
              <g id="osc-wall-g">${apparatusMarkup('wall-block', 0, 0)}</g>
              <g id="osc-spring-g">
                <path id="osc-spring-shadow" class="osc-spring-shadow"/>
                <path id="osc-spring-wire" class="osc-spring-wire"/>
                <path id="osc-spring-hi" class="osc-spring-hi"/>
                <circle id="osc-hook-left" class="osc-spring-hook" r="3.4"/>
                <circle id="osc-hook-right" class="osc-spring-hook" r="3.4"/>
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
              <g id="osc-dyn-layer">
                <line id="osc-mass-drop" class="osc-mass-drop"/>
                <line id="osc-total-line" class="osc-total-line"/>
                <circle id="osc-turn-l" class="osc-turn-dot" r="4.2"/>
                <circle id="osc-turn-r" class="osc-turn-dot" r="4.2"/>
                <text id="osc-total-label" class="osc-total-label" text-anchor="end">${sym('W')}<tspan id="osc-total-val"></tspan></text>
                <text id="osc-curve-label" class="osc-curve-label">${sym('W', 't')} = ½${sym('k')}${sym('x')}²</text>
                <line id="osc-ke-seg" class="osc-ke-seg"/>
                <line id="osc-ke-cap" class="osc-ke-cap"/>
                <line id="osc-pe-seg" class="osc-pe-seg"/>
                <line id="osc-pe-cap" class="osc-pe-cap"/>
                <text id="osc-ke-label" class="osc-ke-label" text-anchor="end">${sym('W', 'đ')}<tspan id="osc-ke-val"></tspan></text>
                <text id="osc-pe-label" class="osc-pe-label" text-anchor="end">${sym('W', 't')}<tspan id="osc-pe-val"></tspan></text>
                <line id="osc-axis-line" class="osc-axis-line"/>
                <g id="osc-axis-ticks">
                  <line class="osc-axis-tick" data-tk="0"/>
                  <line class="osc-axis-tick minor" data-tk="1"/>
                  <line class="osc-axis-tick" data-tk="2"/>
                  <line class="osc-axis-tick minor" data-tk="3"/>
                  <line class="osc-axis-tick" data-tk="4"/>
                </g>
                <text id="osc-tick-l" class="osc-axis-text is-amp" text-anchor="middle">−A</text>
                <text id="osc-tick-0" class="osc-axis-text is-eq" text-anchor="middle">0</text>
                <text id="osc-tick-r" class="osc-axis-text is-amp" text-anchor="middle">+A</text>
                <text id="osc-axis-unit" class="osc-axis-text" text-anchor="end">${sym('x')} (m)</text>
                <text id="osc-amp-top-l" class="osc-amp-top">−A</text>
                <text id="osc-amp-top-r" class="osc-amp-top">+A</text>
                <g id="osc-force-vec">
                  <line id="osc-force-line" class="osc-force-line"/>
                  <path id="osc-force-head" class="osc-force-head"/>
                  <text id="osc-force-text" class="osc-force-text" text-anchor="middle">${sym('F', 'đh')}<tspan id="osc-force-val"></tspan></text>
                </g>
                <g id="osc-vel-vec">
                  <line id="osc-vel-line" class="osc-vel-line"/>
                  <path id="osc-vel-head" class="osc-vel-head"/>
                  <text id="osc-vel-text" class="osc-vel-text">${sym('v')}</text>
                </g>
                <g id="osc-phase-dial" class="osc-phase-dial">
                  <circle id="osc-dial-ring" class="osc-dial-ring" r="${PHASE_DIAL_R}"/>
                  <line id="osc-dial-ax-h" class="osc-dial-axis"/>
                  <line id="osc-dial-ax-v" class="osc-dial-axis"/>
                  <line id="osc-dial-proj" class="osc-dial-proj"/>
                  <circle id="osc-dial-proj-dot" class="osc-dial-proj-dot" r="2.6"/>
                  <line id="osc-dial-hand" class="osc-dial-hand"/>
                  <circle id="osc-dial-tip" class="osc-dial-tip" r="3.2"/>
                  <circle id="osc-dial-pivot" class="osc-dial-pivot" r="2.8"/>
                  <text id="osc-dial-title" class="osc-dial-title" text-anchor="middle">Pha</text>
                  <text id="osc-dial-angle" class="osc-dial-angle" text-anchor="middle"></text>
                </g>
              </g>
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
        <details class="assumptions"><summary>Giả định vật lí</summary><ul>${config.assumptions.map(text => `<li>${text}</li>`).join('')}</ul></details>
      </aside>
    </div>
    <section class="mechanics-graphs"><div class="section-heading"><div><h2>${config.graphHeading}</h2><p>Đồ thị được đồng bộ với thời gian trên mô phỏng.</p></div></div><div class="graphs-grid">${config.graphs.map(graph => `<article class="graph-card" id="graph-${graph.key}"></article>`).join('')}</div></section>
    <section id="simulation-measurements"></section>`;

  const $ = selector => main.querySelector(selector);
  const stage = $('.mechanics-scene');
  const envSvg = $('#oscillation-env-svg');
  const wallG = $('#osc-wall-g');
  const springShadow = $('#osc-spring-shadow');
  const springFar = $('#osc-spring-far');
  const springWire = $('#osc-spring-wire');
  const springHi = $('#osc-spring-hi');
  const hookLeft = $('#osc-hook-left');
  const hookRight = $('#osc-hook-right');
  const massG = $('#osc-mass-g');
  const massPlate = $('#osc-mass-plate');
  const svg = $('#oscillation-svg');
  const ballG = $('#osc-ball-g');
  const massEl = $('#oscillator-mass');
  const massValSpan = massEl.querySelector('.osc-mass-val');
  const velValSpan = massEl.querySelector('.osc-vel-val');
  const forceMirror = $('#oscillator-force');
  const play = $('#play');
  const scrubber = $('#scrubber');
  const timeEl = $('#mechanics-time');
  const durationLabelEl = $('#duration-label');
  const leftStatusEl = $('#stage-left-status');
  const rightStatusEl = $('#stage-right-status');
  const energyOneEl = $('#energy-one');
  const energyTwoEl = $('#energy-two');
  const energyLabelOneEl = $('#energy-label-one');
  const energyLabelTwoEl = $('#energy-label-two');
  const modelNoteEl = $('#model-note');
  const captionEl = $('#scene-caption');
  const valueElements = [...main.querySelectorAll('[data-readout]')];
  const paramInputs = Object.fromEntries(config.parameters.map(p => [p.key, $(`#param-${p.key}`)]));
  const paramOutputs = Object.fromEntries(config.parameters.map(p => [p.key, $(`[data-param-value="${p.key}"]`)]));

  // Cached static/dynamic SVG nodes (zero innerHTML in frame loop)
  const rodEl = $('#osc-rod');
  const endCapEl = $('#osc-end-cap');
  const eqLineEl = $('#osc-eq-line');
  const eqTickEl = $('#osc-eq-tick');
  const ampGuideL = $('#osc-amp-guide-l');
  const ampGuideR = $('#osc-amp-guide-r');
  const ampTickL = $('#osc-amp-tick-l');
  const ampTickR = $('#osc-amp-tick-r');
  const wellAreaEl = $('#osc-well-area');
  const wellCurveEl = $('#osc-well-curve');
  const massDropEl = $('#osc-mass-drop');
  const totalLineEl = $('#osc-total-line');
  const turnL = $('#osc-turn-l');
  const turnR = $('#osc-turn-r');
  const totalLabelEl = $('#osc-total-label');
  const totalValEl = $('#osc-total-val');
  const curveLabelEl = $('#osc-curve-label');
  const keSegEl = $('#osc-ke-seg');
  const keCapEl = $('#osc-ke-cap');
  const peSegEl = $('#osc-pe-seg');
  const peCapEl = $('#osc-pe-cap');
  const keLabelEl = $('#osc-ke-label');
  const keValEl = $('#osc-ke-val');
  const peLabelEl = $('#osc-pe-label');
  const peValEl = $('#osc-pe-val');
  const axisLineEl = $('#osc-axis-line');
  const axisTickEls = [...main.querySelectorAll('#osc-axis-ticks line')];
  const tickLEl = $('#osc-tick-l');
  const tick0El = $('#osc-tick-0');
  const tickREl = $('#osc-tick-r');
  const axisUnitEl = $('#osc-axis-unit');
  const ampTopLEl = $('#osc-amp-top-l');
  const ampTopREl = $('#osc-amp-top-r');
  const forceVecG = $('#osc-force-vec');
  const forceLineEl = $('#osc-force-line');
  const forceHeadEl = $('#osc-force-head');
  const forceTextEl = $('#osc-force-text');
  const forceValEl = $('#osc-force-val');
  const velVecG = $('#osc-vel-vec');
  const velLineEl = $('#osc-vel-line');
  const velHeadEl = $('#osc-vel-head');
  const velTextEl = $('#osc-vel-text');
  const phaseDialG = $('#osc-phase-dial');
  const dialRingEl = $('#osc-dial-ring');
  const dialAxHEl = $('#osc-dial-ax-h');
  const dialAxVEl = $('#osc-dial-ax-v');
  const dialProjEl = $('#osc-dial-proj');
  const dialProjDotEl = $('#osc-dial-proj-dot');
  const dialHandEl = $('#osc-dial-hand');
  const dialTipEl = $('#osc-dial-tip');
  const dialPivotEl = $('#osc-dial-pivot');
  const dialTitleEl = $('#osc-dial-title');
  const dialAngleEl = $('#osc-dial-angle');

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
      reset: () => { cancelSettle(); timeline.reset(model.duration); persist(); },
      seek: time => { cancelSettle(); timeline.seek(time); persist(); },
      subscribe: fn => timeline.state.subscribe(fn)
    }
  });

  let stageW = 720;
  let stageH = 480;
  let lastState = model.at(0);
  let lastEnvKey = '';
  let settleRaf = 0;
  let lastVisual = null;
  let grabbed = null;

  function cancelSettle() {
    if (settleRaf) { cancelAnimationFrame(settleRaf); settleRaf = 0; }
  }

  const measureStage = () => {
    if (stage.clientWidth > 0 && stage.clientHeight > 0) {
      stageW = stage.clientWidth;
      stageH = stage.clientHeight;
    }
    const vb = `0 0 ${stageW.toFixed(1)} ${stageH.toFixed(1)}`;
    setAttr(envSvg, 'viewBox', vb);
    setAttr(svg, 'viewBox', vb);
    lastEnvKey = '';
  };
  const resizeObserver = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => { cancelSettle(); measureStage(); renderScene(lastState); })
    : null;
  resizeObserver?.observe(stage);
  measureStage();

  function persist() {
    progress.session(config.id, { parameters: { ...params }, time: timeline.state.get().time });
  }

  function computeLayout() {
    const showDial = stageW >= PHASE_DIAL_MIN_W;
    const trackAreaW = showDial ? stageW - PHASE_DIAL_RESERVE : stageW;
    const compact = trackAreaW < 460;
    const massScale = Math.max(0.76, Math.min(1.16, trackAreaW / 580));
    const mw = Math.round(94 * massScale);
    const mh = Math.round(74 * massScale);
    const layoutMass = oscillatorMassSize(params.mass, trackAreaW);
    const track = createOscillatorTrack(params.amplitude, trackAreaW, Math.max(layoutMass.width, mw));
    const wallX = track.wallRight;
    const rightEndX = trackAreaW - (compact ? 12 : 20);
    const axisY = Math.round(stageH * 0.24);
    const wellTop = Math.round(stageH * 0.47);
    const wellBottom = stageH - 30;
    const wellH = Math.max(120, wellBottom - wellTop);
    const yOfW = wellTop + Math.round(wellH * 0.22);
    const totalE = Math.max(1e-9, model.totalEnergy);
    const pxPerJ = (wellBottom - yOfW) / totalE;
    const yOfE = energy => wellBottom - energy * pxPerJ;
    return { showDial, trackAreaW, compact, massScale, mw, mh, track, wallX, rightEndX, axisY, wellTop, wellBottom, yOfW, yOfE };
  }

  function updateStaticEnvironment(layout) {
    const { showDial, compact, massScale, mh, track, wallX, rightEndX, axisY, wellTop, wellBottom, yOfW, yOfE } = layout;
    const envKey = `${stageW.toFixed(0)}|${stageH.toFixed(0)}|${params.amplitude}|${params.stiffness}|${params.mass}`;
    if (lastEnvKey === envKey) return;
    lastEnvKey = envKey;

    const rodH = compact ? 7 : 8.5;
    const wallScale = massScale * 0.92;
    const leftAmp = track.leftAmplitudeX;
    const rightAmp = track.rightAmplitudeX;
    const amp = params.amplitude;
    const guideTop = Math.max(24, axisY - mh / 2 - 10);

    setAttr(wallG, 'transform', `translate(${wallX.toFixed(1)} ${axisY.toFixed(1)}) scale(${wallScale.toFixed(3)})`);
    setAttr(rodEl, 'x', wallX.toFixed(1));
    setAttr(rodEl, 'y', (axisY - rodH / 2).toFixed(1));
    setAttr(rodEl, 'width', Math.max(40, rightEndX - wallX).toFixed(1));
    setAttr(rodEl, 'height', rodH.toFixed(1));
    setAttr(endCapEl, 'x', (rightEndX - 4).toFixed(1));
    setAttr(endCapEl, 'y', (axisY - 18).toFixed(1));

    setAttr(eqLineEl, 'x1', track.eqX.toFixed(1)); setAttr(eqLineEl, 'x2', track.eqX.toFixed(1));
    setAttr(eqLineEl, 'y1', guideTop.toFixed(1)); setAttr(eqLineEl, 'y2', wellBottom.toFixed(1));
    setAttr(eqTickEl, 'x1', track.eqX.toFixed(1)); setAttr(eqTickEl, 'x2', track.eqX.toFixed(1));
    setAttr(eqTickEl, 'y1', (axisY - 18).toFixed(1)); setAttr(eqTickEl, 'y2', (axisY + 18).toFixed(1));

    setAttr(ampGuideL, 'x1', leftAmp.toFixed(1)); setAttr(ampGuideL, 'x2', leftAmp.toFixed(1));
    setAttr(ampGuideL, 'y1', guideTop.toFixed(1)); setAttr(ampGuideL, 'y2', wellBottom.toFixed(1));
    setAttr(ampGuideR, 'x1', rightAmp.toFixed(1)); setAttr(ampGuideR, 'x2', rightAmp.toFixed(1));
    setAttr(ampGuideR, 'y1', guideTop.toFixed(1)); setAttr(ampGuideR, 'y2', wellBottom.toFixed(1));
    setAttr(ampTickL, 'x1', leftAmp.toFixed(1)); setAttr(ampTickL, 'x2', leftAmp.toFixed(1));
    setAttr(ampTickL, 'y1', (axisY - 22).toFixed(1)); setAttr(ampTickL, 'y2', (axisY + 22).toFixed(1));
    setAttr(ampTickR, 'x1', rightAmp.toFixed(1)); setAttr(ampTickR, 'x2', rightAmp.toFixed(1));
    setAttr(ampTickR, 'y1', (axisY - 22).toFixed(1)); setAttr(ampTickR, 'y2', (axisY + 22).toFixed(1));

    const xMaxForTop = amp * Math.sqrt((wellBottom - wellTop) / Math.max(1, wellBottom - yOfW));
    const xCurveLim = Math.min(track.halfSpan, xMaxForTop);
    const samples = 64;
    const curvePts = new Array(samples + 1);
    for (let i = 0; i <= samples; i++) {
      const xm = -xCurveLim + (2 * xCurveLim * i) / samples;
      const e = 0.5 * params.stiffness * xm * xm;
      curvePts[i] = [track.toPx(xm), Math.max(wellTop, yOfE(e))];
    }
    const curvePath = curvePts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const areaPath = `${curvePath} L${curvePts[curvePts.length - 1][0].toFixed(1)},${wellBottom} L${curvePts[0][0].toFixed(1)},${wellBottom} Z`;
    setAttr(wellAreaEl, 'd', areaPath);
    setAttr(wellCurveEl, 'd', curvePath);

    const wLineL = Math.max(wallX + 8, leftAmp - 26);
    const wLineR = Math.min(rightEndX - 4, rightAmp + 26);
    setAttr(totalLineEl, 'x1', wLineL.toFixed(1)); setAttr(totalLineEl, 'x2', wLineR.toFixed(1));
    setAttr(totalLineEl, 'y1', yOfW); setAttr(totalLineEl, 'y2', yOfW);
    setAttr(turnL, 'cx', leftAmp.toFixed(1)); setAttr(turnL, 'cy', yOfW);
    setAttr(turnR, 'cx', rightAmp.toFixed(1)); setAttr(turnR, 'cy', yOfW);
    setAttr(totalLabelEl, 'x', (rightEndX - 4).toFixed(1));
    setAttr(totalLabelEl, 'y', (yOfW - 8).toFixed(1));
    setText(totalValEl, ` = ${fmtE(model.totalEnergy)} J`);

    const leftWallPt = curvePts[0];
    const eqWellX = Math.max(12, Math.min(leftAmp - 10, leftWallPt[0] - 6));
    const wellFormulaFitsLeft = eqWellX > 88;
    setAttr(curveLabelEl, 'x', (wellFormulaFitsLeft ? eqWellX : Math.max(wallX + 12, leftWallPt[0] + 8)).toFixed(1));
    setAttr(curveLabelEl, 'y', (wellTop + 12).toFixed(1));
    setAttr(curveLabelEl, 'text-anchor', wellFormulaFitsLeft ? 'end' : 'start');

    const ampGap = rightAmp - leftAmp;
    setAttr(axisLineEl, 'x1', (wallX + 6).toFixed(1)); setAttr(axisLineEl, 'x2', (rightEndX - 4).toFixed(1));
    setAttr(axisLineEl, 'y1', wellBottom); setAttr(axisLineEl, 'y2', wellBottom);
    const tickVals = [-amp, -amp / 2, 0, amp / 2, amp];
    const showMinor = ampGap >= 150;
    tickVals.forEach((val, idx) => {
      const el = axisTickEls[idx];
      const minor = idx === 1 || idx === 3;
      if (minor && !showMinor) {
        setAttr(el, 'visibility', 'hidden');
        return;
      }
      const tx = track.toPx(val).toFixed(1);
      setAttr(el, 'visibility', 'visible');
      setAttr(el, 'x1', tx); setAttr(el, 'x2', tx);
      setAttr(el, 'y1', wellBottom); setAttr(el, 'y2', wellBottom + (minor ? 4 : 7));
    });
    setAttr(tick0El, 'x', track.eqX.toFixed(1)); setAttr(tick0El, 'y', wellBottom + 20);
    if (ampGap >= 64) {
      setAttr(tickLEl, 'visibility', 'visible');
      setAttr(tickREl, 'visibility', 'visible');
      setAttr(tickLEl, 'x', leftAmp.toFixed(1)); setAttr(tickLEl, 'y', wellBottom + 20);
      setAttr(tickREl, 'x', rightAmp.toFixed(1)); setAttr(tickREl, 'y', wellBottom + 20);
      const showDetail = !compact && ampGap >= 170;
      setText(tickLEl, showDetail ? `−A (−${format(amp)} m)` : '−A');
      setText(tickREl, showDetail ? `+A (+${format(amp)} m)` : '+A');
    } else {
      setAttr(tickLEl, 'visibility', 'hidden');
      setAttr(tickREl, 'visibility', 'hidden');
    }
    setAttr(axisUnitEl, 'x', (rightEndX - 2).toFixed(1)); setAttr(axisUnitEl, 'y', wellBottom + 20);

    const tightAmp = ampGap < 90;
    const ampMidY = (wellTop - 6).toFixed(1);
    setAttr(ampTopLEl, 'x', (tightAmp ? Math.max(wallX + 10, leftAmp - 6) : leftAmp).toFixed(1));
    setAttr(ampTopLEl, 'y', ampMidY);
    setAttr(ampTopLEl, 'text-anchor', tightAmp ? 'end' : 'middle');
    setAttr(ampTopREl, 'x', (tightAmp ? Math.min(layout.trackAreaW - 10, rightAmp + 6) : rightAmp).toFixed(1));
    setAttr(ampTopREl, 'y', ampMidY);
    setAttr(ampTopREl, 'text-anchor', tightAmp ? 'start' : 'middle');

    setText(massPlate, `${format(params.mass, params.mass % 1 ? 1 : 0)} kg`);
    const isSoft = params.stiffness < 35;
    const wireW = isSoft ? 2.5 : 3.3;
    setAttr(springShadow, 'stroke-width', (wireW + 1.5).toFixed(1));
    setAttr(springWire, 'stroke-width', wireW.toFixed(1));

    // Phase dial sits cleanly beside the oscillator when scene width >= 480 px; hidden on phones.
    if (showDial) {
      const dialCx = stageW - 56;
      const dialCy = axisY + 2;
      setAttr(phaseDialG, 'display', 'inline');
      setAttr(dialRingEl, 'cx', dialCx.toFixed(1)); setAttr(dialRingEl, 'cy', dialCy.toFixed(1));
      setAttr(dialAxHEl, 'x1', (dialCx - PHASE_DIAL_R - 4).toFixed(1)); setAttr(dialAxHEl, 'x2', (dialCx + PHASE_DIAL_R + 4).toFixed(1));
      setAttr(dialAxHEl, 'y1', dialCy.toFixed(1)); setAttr(dialAxHEl, 'y2', dialCy.toFixed(1));
      setAttr(dialAxVEl, 'x1', dialCx.toFixed(1)); setAttr(dialAxVEl, 'x2', dialCx.toFixed(1));
      setAttr(dialAxVEl, 'y1', (dialCy - PHASE_DIAL_R - 4).toFixed(1)); setAttr(dialAxVEl, 'y2', (dialCy + PHASE_DIAL_R + 4).toFixed(1));
      setAttr(dialPivotEl, 'cx', dialCx.toFixed(1)); setAttr(dialPivotEl, 'cy', dialCy.toFixed(1));
      setAttr(dialTitleEl, 'x', dialCx.toFixed(1)); setAttr(dialTitleEl, 'y', (dialCy - PHASE_DIAL_R - 10).toFixed(1));
      setAttr(dialAngleEl, 'x', dialCx.toFixed(1)); setAttr(dialAngleEl, 'y', (dialCy + PHASE_DIAL_R + 17).toFixed(1));
    } else {
      setAttr(phaseDialG, 'display', 'none');
    }
  }

  function buildVisualSnapshot(state, layout) {
    const { massScale, track, wallX, yOfE } = layout;
    const massCenterX = track.toPx(state.position);
    const restoring = -params.stiffness * state.position;
    const phaseRad = model.angularFrequency * state.time + (params.phase * Math.PI) / 180;
    return {
      massCenterX,
      ballY: yOfE(state.potentialEnergy),
      position: state.position,
      velocity: state.velocity,
      restoring,
      phaseRad,
      wallX,
      massScale
    };
  }

  function paintVisual(snap, layout, labelState) {
    lastVisual = snap;
    const { showDial, trackAreaW, compact, massScale, mw, mh, track, wallX, rightEndX, axisY, wellBottom, yOfW } = layout;
    const { massCenterX, ballY, position, velocity, restoring, phaseRad } = snap;
    const coils = params.stiffness < 35 ? 15 : 19;
    const coilR = (params.stiffness < 35 ? 12.5 : 14) * massScale;
    const xL = wallX - 1;
    const xR = Math.max(xL + 24, massCenterX - 48 * massScale);
    const { near: helixD, far } = buildCoilPaths(xL, xR, axisY, coilR, coils);
    setAttr(springFar, 'd', far);
    setAttr(springShadow, 'd', helixD);
    setAttr(springWire, 'd', helixD);
    setAttr(springHi, 'd', helixD);
    setAttr(hookLeft, 'cx', xL.toFixed(1)); setAttr(hookLeft, 'cy', axisY.toFixed(1));
    setAttr(hookRight, 'cx', xR.toFixed(1)); setAttr(hookRight, 'cy', axisY.toFixed(1));

    setAttr(massG, 'transform', `translate(${massCenterX.toFixed(1)} ${axisY.toFixed(1)}) scale(${massScale.toFixed(3)})`);

    massEl.style.setProperty('--ox', `${massCenterX.toFixed(1)}px`);
    massEl.style.setProperty('--oy', `${axisY.toFixed(1)}px`);
    massEl.style.setProperty('--ow', `${Math.max(54, mw)}px`);
    massEl.style.setProperty('--oh', `${Math.max(52, mh)}px`);

    const ballX = massCenterX;
    setAttr(massDropEl, 'x1', ballX.toFixed(1)); setAttr(massDropEl, 'x2', ballX.toFixed(1));
    setAttr(massDropEl, 'y1', (axisY + mh / 2 + 2).toFixed(1)); setAttr(massDropEl, 'y2', yOfW.toFixed(1));

    const keGap = ballY - yOfW;
    const peGap = wellBottom - ballY;
    if (keGap > 2) {
      setAttr(keSegEl, 'visibility', 'visible'); setAttr(keCapEl, 'visibility', 'visible');
      setAttr(keSegEl, 'x1', ballX.toFixed(1)); setAttr(keSegEl, 'x2', ballX.toFixed(1));
      setAttr(keSegEl, 'y1', yOfW); setAttr(keSegEl, 'y2', ballY.toFixed(1));
      setAttr(keCapEl, 'x1', (ballX - 5).toFixed(1)); setAttr(keCapEl, 'x2', (ballX + 5).toFixed(1));
      setAttr(keCapEl, 'y1', yOfW); setAttr(keCapEl, 'y2', yOfW);
    } else {
      setAttr(keSegEl, 'visibility', 'hidden'); setAttr(keCapEl, 'visibility', 'hidden');
    }
    if (peGap > 2) {
      setAttr(peSegEl, 'visibility', 'visible'); setAttr(peCapEl, 'visibility', 'visible');
      setAttr(peSegEl, 'x1', ballX.toFixed(1)); setAttr(peSegEl, 'x2', ballX.toFixed(1));
      setAttr(peSegEl, 'y1', ballY.toFixed(1)); setAttr(peSegEl, 'y2', wellBottom);
      setAttr(peCapEl, 'x1', (ballX - 5).toFixed(1)); setAttr(peCapEl, 'x2', (ballX + 5).toFixed(1));
      setAttr(peCapEl, 'y1', wellBottom); setAttr(peCapEl, 'y2', wellBottom);
    } else {
      setAttr(peSegEl, 'visibility', 'hidden'); setAttr(peCapEl, 'visibility', 'hidden');
    }

    // Energy readings stand still under W, clear of the curve and the moving ball.
    setAttr(keLabelEl, 'x', (rightEndX - 4).toFixed(1)); setAttr(keLabelEl, 'y', (yOfW + 20).toFixed(1));
    setAttr(peLabelEl, 'x', (rightEndX - 4).toFixed(1)); setAttr(peLabelEl, 'y', (yOfW + 44).toFixed(1));
    setText(keValEl, ` = ${fmtE(labelState.kineticEnergy)} J`);
    setText(peValEl, ` = ${fmtE(labelState.potentialEnergy)} J`);

    const ballScale = compact ? 0.56 : 0.66;
    setAttr(ballG, 'transform', `translate(${ballX.toFixed(1)} ${ballY.toFixed(1)}) scale(${ballScale})`);

    // Restoring force F_đh = -kx arrow
    const amp = params.amplitude;
    let showForce = false;
    if (Math.abs(position) > 1e-3 && Math.abs(restoring) > 1e-4) {
      const fDir = restoring > 0 ? 1 : -1;
      const startX = massCenterX + fDir * (mw / 2 + 2);
      const maxF = Math.max(1e-6, params.stiffness * amp);
      const maxArrowPx = Math.min(104, track.halfTrackPx * 0.68);
      const fLen = Math.max(16, (Math.abs(restoring) / maxF) * maxArrowPx);
      const endX = Math.max(wallX + 10, Math.min(rightEndX - 8, startX + fDir * fLen));
      const actualLen = Math.abs(endX - startX);
      if (actualLen > 8) {
        showForce = true;
        const fy = axisY;
        const head = Math.min(9.5, actualLen * 0.44);
        setAttr(forceLineEl, 'x1', startX.toFixed(1)); setAttr(forceLineEl, 'y1', fy);
        setAttr(forceLineEl, 'x2', (endX - fDir * head * 0.76).toFixed(1)); setAttr(forceLineEl, 'y2', fy);
        setAttr(forceHeadEl, 'd', `M${endX.toFixed(1)},${fy} L${(endX - fDir * head).toFixed(1)},${(fy - 4.2).toFixed(1)} L${(endX - fDir * head).toFixed(1)},${(fy + 4.2).toFixed(1)}Z`);
        const fLabelX = Math.max(52, Math.min(trackAreaW - 52, (startX + endX) / 2));
        setAttr(forceTextEl, 'x', fLabelX.toFixed(1));
        setAttr(forceTextEl, 'y', (axisY + mh / 2 + 16).toFixed(1));
        setText(forceValEl, ` = ${format(Math.abs(-params.stiffness * labelState.position), 1)} N`);
      }
    }
    setAttr(forceVecG, 'visibility', showForce ? 'visible' : 'hidden');

    // Velocity v arrow
    let showVel = false;
    const vMax = Math.max(1e-6, amp * model.angularFrequency);
    if (Math.abs(velocity) > vMax * 0.02) {
      const vDir = velocity > 0 ? 1 : -1;
      const vLen = Math.max(16, (Math.abs(velocity) / vMax) * Math.min(90, track.halfTrackPx * 0.55));
      const vy = Math.max(18, axisY - mh / 2 - 14);
      const vxEnd = Math.max(wallX + 14, Math.min(rightEndX - 10, massCenterX + vDir * vLen));
      const actualV = Math.abs(vxEnd - massCenterX);
      if (actualV > 6) {
        showVel = true;
        const head = Math.min(8.5, actualV * 0.44);
        setAttr(velLineEl, 'x1', massCenterX.toFixed(1)); setAttr(velLineEl, 'y1', vy);
        setAttr(velLineEl, 'x2', (vxEnd - vDir * head * 0.76).toFixed(1)); setAttr(velLineEl, 'y2', vy);
        setAttr(velHeadEl, 'd', `M${vxEnd.toFixed(1)},${vy} L${(vxEnd - vDir * head).toFixed(1)},${(vy - 3.8).toFixed(1)} L${(vxEnd - vDir * head).toFixed(1)},${(vy + 3.8).toFixed(1)}Z`);
        const vTxtX = vDir > 0 ? Math.min(trackAreaW - 14, vxEnd + 6) : Math.max(14, vxEnd - 6);
        setAttr(velTextEl, 'x', vTxtX.toFixed(1));
        setAttr(velTextEl, 'y', (vy + 4).toFixed(1));
        setAttr(velTextEl, 'text-anchor', vDir > 0 ? 'start' : 'end');
      }
    }
    setAttr(velVecG, 'visibility', showVel ? 'visible' : 'hidden');

    // Phase dial hand at exact angle ωt + φ from the model
    if (showDial) {
      const dialCx = stageW - 56;
      const dialCy = axisY + 2;
      const hx = dialCx + PHASE_DIAL_R * Math.cos(phaseRad);
      const hy = dialCy - PHASE_DIAL_R * Math.sin(phaseRad);
      setAttr(dialHandEl, 'x1', dialCx.toFixed(1)); setAttr(dialHandEl, 'y1', dialCy.toFixed(1));
      setAttr(dialHandEl, 'x2', hx.toFixed(1)); setAttr(dialHandEl, 'y2', hy.toFixed(1));
      setAttr(dialTipEl, 'cx', hx.toFixed(1)); setAttr(dialTipEl, 'cy', hy.toFixed(1));
      setAttr(dialProjEl, 'x1', hx.toFixed(1)); setAttr(dialProjEl, 'x2', hx.toFixed(1));
      setAttr(dialProjEl, 'y1', hy.toFixed(1)); setAttr(dialProjEl, 'y2', dialCy.toFixed(1));
      setAttr(dialProjDotEl, 'cx', hx.toFixed(1)); setAttr(dialProjDotEl, 'cy', dialCy.toFixed(1));
      const exactPhaseRad = model.angularFrequency * labelState.time + (params.phase * Math.PI) / 180;
      setText(dialAngleEl, `${wrapPhaseDeg(exactPhaseRad)}°`);
    }
  }

  function renderScene(state, { settle = false } = {}) {
    lastState = state;
    const layout = computeLayout();
    updateStaticEnvironment(layout);
    const restoring = -params.stiffness * state.position;
    setText(massValSpan, `${format(params.mass)} kg`);
    setText(velValSpan, `v = ${format(state.velocity)} m/s`);
    forceMirror.dataset.direction = restoring >= 0 ? 'right' : 'left';
    forceMirror.dataset.value = format(Math.abs(restoring));
    forceMirror.title = `F = −kx = ${format(restoring)} N`;
    setText(captionEl, `x = ${format(state.position)} m · biên độ A = ${format(params.amplitude)} m · Fđh = ${format(restoring)} N`);

    const target = buildVisualSnapshot(state, layout);
    const from = lastVisual;
    if (!settle || !from || prefersReducedMotion()) {
      cancelSettle();
      paintVisual(target, layout, state);
      return;
    }
    const start = performance.now();
    cancelSettle();
    const step = now => {
      const u = Math.min(1, (now - start) / SETTLE_MS);
      const ease = 1 - (1 - u) ** 3;
      if (u >= 1) {
        settleRaf = 0;
        paintVisual(target, layout, state);
        return;
      }
      paintVisual({
        massCenterX: lerp(from.massCenterX, target.massCenterX, ease),
        ballY: lerp(from.ballY, target.ballY, ease),
        position: lerp(from.position, target.position, ease),
        velocity: lerp(from.velocity, target.velocity, ease),
        restoring: lerp(from.restoring, target.restoring, ease),
        phaseRad: lerpAngle(from.phaseRad, target.phaseRad, ease),
        wallX: target.wallX,
        massScale: target.massScale
      }, layout, state);
      settleRaf = requestAnimationFrame(step);
    };
    settleRaf = requestAnimationFrame(step);
  }

  function updateReadouts(time, state) {
    graphs.forEach(graph => graph.update(time));
    setText(timeEl, `t = ${format(state.time)} s`);
    setText(durationLabelEl, `/ ${format(model.duration)} s`);
    scrubber.value = String((state.time / Math.max(model.duration, 1e-9)) * 1000);
    setAttr(scrubber, 'aria-valuetext', `${format(state.time)} giây`);
    setText(play, timeline.state.get().playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy'));
    valueElements.forEach(element => {
      const value = state[element.dataset.readout];
      setText(element, Number.isFinite(value) ? format(value) : '—');
    });
    setText(leftStatusEl, `Chu kì T = ${format(model.period)} s`);
    setText(rightStatusEl, `x = ${format(state.position)} m`);
    const energy = computeOscillatorEnergyBars(model, state);
    energyOneEl.value = 100 * energy.keRatio;
    energyTwoEl.value = 100 * energy.peRatio;
    setText(energyLabelOneEl, `Động năng: ${format(energy.kineticEnergy)} J`);
    setText(energyLabelTwoEl, `Thế năng: ${format(energy.potentialEnergy)} J`);
    setText(modelNoteEl, config.explain(model));
  }

  function frame(time) {
    cancelSettle();
    const state = model.at(time);
    updateReadouts(time, state);
    renderScene(state);
  }

  function apply(next, { immediate = false } = {}) {
    try {
      const wasPlaying = timeline.state.get().playing;
      const shouldSettle = !wasPlaying && !immediate && !grabbed;
      const prevSnap = shouldSettle ? lastVisual : null;
      model = config.create(next);
      params = { ...model.parameters };
      for (const parameter of config.parameters) {
        paramInputs[parameter.key].value = params[parameter.key];
        setText(paramOutputs[parameter.key], `${format(params[parameter.key])} ${parameter.unit}`);
      }
      timeline.reset(model.duration);
      graphs.forEach(graph => graph.setModel(model));
      const state = model.at(0);
      updateReadouts(0, state);
      if (shouldSettle && prevSnap) {
        lastVisual = prevSnap;
        renderScene(state, { settle: true });
      } else {
        renderScene(state);
      }
      persist();
    } catch (error) {
      setText(modelNoteEl, error.message);
    }
  }

  for (const parameter of config.parameters) {
    setText(paramOutputs[parameter.key], `${format(params[parameter.key])} ${parameter.unit}`);
    bind(`#param-${parameter.key}`, 'input', event => apply({ ...params, [parameter.key]: Number(event.target.value) }));
  }

  // Scene background time scrubbing
  let gestureId = null;
  const seekFromPointer = event => {
    cancelSettle();
    timeline.seek(normalizePointerX(event.clientX, stage.getBoundingClientRect()) * model.duration);
  };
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
    cancelSettle();
    timeline.seek(destination);
    persist();
  }, { signal: abort.signal });

  // Direct drag & keyboard on #oscillator-mass (controls amplitude & phase)
  const ampDef = config.parameters.find(p => p.key === 'amplitude');
  massEl.setAttribute('aria-valuemin', String(ampDef.min));
  massEl.setAttribute('aria-valuemax', String(ampDef.max));
  massEl.setAttribute('aria-valuenow', String(params.amplitude));
  massEl.title = 'Kéo để đổi biên độ';
  massEl.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    if (grabbed !== null) return;
    event.stopPropagation();
    event.preventDefault();
    cancelSettle();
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
    apply({ ...params, amplitude, phase: signed < 0 ? 180 : 0 }, { immediate: true });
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

  bind('#play', 'click', () => { cancelSettle(); timeline.state.get().playing ? timeline.pause() : timeline.play(); });
  bind('#reset', 'click', () => { cancelSettle(); timeline.reset(model.duration); persist(); });
  bind('#scrubber', 'input', event => { cancelSettle(); timeline.seek(Number(event.target.value) / 1000 * model.duration); persist(); });
  bind('#playback-rate', 'change', event => timeline.rate(Number(event.target.value)));

  const unsubscribe = timeline.state.subscribe(state => {
    if (state.playing) cancelSettle();
    setText(play, state.playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy'));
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
    cancelSettle();
    persist();
    abort.abort();
    unsubscribe();
    timeline.destroy();
    resizeObserver?.disconnect();
    context.activeSimulation = null;
  };
}
