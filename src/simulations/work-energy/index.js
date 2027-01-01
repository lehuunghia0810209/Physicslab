import '../../styles/mechanics.css';
import './work-energy.css';
import { WORK_ENERGY_DEFAULTS, createWorkEnergyMotion } from '../../core/work-energy.js';
import { format, rulerLabelEvery } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { GraphRenderer } from '../../engines/graph.js';
import { cartMarkup, rollWheels } from '../../engines/apparatus.js';
import { normalizePointerX, quantizeParameter } from '../../core/direct-manipulation.js';
import { parameterFromDragDelta } from '../../core/hands-on-mechanics.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import {
  workBlockSize,
  createWorkTrack,
  computeWorkRulerTicks,
  computeWorkStrobe
} from './scene-layout.js';

const MAX_STROBE = 8;
const TWEEN_MS = 140;
const attrCache = new WeakMap();
function setAttr(el, k, v) {
  let c = attrCache.get(el);
  if (!c) { c = Object.create(null); attrCache.set(el, c); }
  const s = String(v);
  if (c[k] !== s) { c[k] = s; el.setAttribute(k, s); }
}
function setAttrs(el, map) {
  let c = attrCache.get(el);
  if (!c) { c = Object.create(null); attrCache.set(el, c); }
  for (const k in map) {
    const s = String(map[k]);
    if (c[k] !== s) { c[k] = s; el.setAttribute(k, s); }
  }
}
function setText(el, val) {
  const s = String(val);
  if (el.textContent !== s) el.textContent = s;
}
function createVectorSmoother(onStep) {
  let raf = 0, current = null, from = null, to = null, t0 = 0;
  const reduced = () => typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cancel = () => {
    if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
    raf = 0;
  };
  const snap = target => { cancel(); current = { ...target }; from = null; to = null; return current; };
  const set = (target, animate) => {
    if (!animate || !current || reduced() || typeof requestAnimationFrame !== 'function') return snap(target);
    let diff = false;
    for (const k in target) {
      if (Math.abs((target[k] ?? 0) - (current[k] ?? 0)) > 1e-4) { diff = true; break; }
    }
    if (!diff) return snap(target);
    cancel();
    from = { ...current };
    to = { ...target };
    t0 = performance.now();
    const tick = now => {
      const u = Math.min(1, (now - t0) / TWEEN_MS);
      const e = 1 - (1 - u) ** 3;
      const next = {};
      for (const k in to) {
        const a = from[k] ?? to[k];
        next[k] = u >= 1 ? to[k] : a + (to[k] - a) * e;
      }
      current = next;
      if (u < 1) raf = requestAnimationFrame(tick);
      else { raf = 0; from = null; to = null; }
      onStep(current);
    };
    raf = requestAnimationFrame(tick);
    return current;
  };
  return { get: () => current, set, snap, cancel };
}

const sym = (letter, sub = '') =>
  `<tspan class="wk-sym">${letter}</tspan>${sub ? `<tspan class="wk-sub" dy="3">${sub}</tspan><tspan dy="-3">&#8203;</tspan>` : ''}`;

const fmtJ = value => {
  const clean = Math.abs(value) < 1e-6 ? 0 : value;
  const digits = Math.abs(clean) >= 100 ? 0 : 1;
  return format(clean, digits);
};

const fmtSignedJ = value => {
  const clean = Math.abs(value) < 1e-6 ? 0 : value;
  const sign = clean > 0 ? '+' : clean < 0 ? '−' : '';
  return `${sign}${fmtJ(Math.abs(clean))} J`;
};

const config = {
  id: 'work-energy',
  title: 'Công và động năng',
  subtitle: 'Theo dõi công của lực kéo, công của ma sát và sự biến đổi động năng.',
  grade: 10,
  kind: 'work',
  sceneLabel: 'Công của lực trên mặt phẳng',
  defaults: WORK_ENERGY_DEFAULTS,
  create: createWorkEnergyMotion,
  parameters: [
    { key: 'mass', label: 'Khối lượng', min: 0.5, max: 30, step: 0.5, unit: 'kg' },
    { key: 'force', label: 'Độ lớn lực kéo', min: 0, max: 100, step: 1, unit: 'N' },
    { key: 'distance', label: 'Quãng đường khảo sát', min: 0.5, max: 30, step: 0.5, unit: 'm' },
    { key: 'angle', label: 'Góc với chuyển dời', min: 0, max: 90, step: 1, unit: '°' },
    { key: 'friction', label: 'Hệ số ma sát', min: 0, max: 1, step: 0.05, unit: '' },
    { key: 'initialSpeed', label: 'Tốc độ ban đầu', min: 0, max: 20, step: 0.5, unit: 'm/s' }
  ],
  readouts: [
    { key: 'appliedWork', label: 'Công lực kéo', unit: 'J' },
    { key: 'frictionWork', label: 'Công ma sát', unit: 'J' },
    { key: 'netWork', label: 'Công tổng', unit: 'J' },
    { key: 'kineticEnergy', label: 'Động năng', unit: 'J' },
    { key: 'velocity', label: 'Tốc độ', unit: 'm/s' },
    { key: 'position', label: 'Độ dời', unit: 'm' }
  ],
  graphs: [
    { key: 'appliedWork', label: 'Công lực kéo · W–t', unit: 'J', role: 'teal' },
    { key: 'kineticEnergy', label: 'Động năng · Wđ–t', unit: 'J', role: 'blue' }
  ],
  graphHeading: 'Công và biến đổi năng lượng',
  explain: model => `A hợp lực = ΔWđ = ${Number(model.at(model.duration).energyChange.toFixed(2)).toLocaleString('vi-VN').replace(/\./g, '\u00a0')} J. Lực song song chuyển dời bằng F cos α; công ma sát âm.`,
  assumptions: [
    'Lực kéo hợp với chuyển dời góc α không đổi.',
    'Mặt phẳng ngang, lực kéo hướng lên góc α; N = mg − F sinα và lực ma sát trượt có độ lớn μN.',
    'Tốc độ không âm; mô hình dùng cùng hệ số cho ngưỡng ma sát nghỉ và ma sát trượt. Nếu lực kéo làm vật rời mặt phẳng, cấu hình không hợp lệ.'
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
          <div class="mechanics-scene mechanics-scene--work physics-stage" tabindex="0" role="group" aria-label="${config.sceneLabel}. Chạm vùng trống để tua thời gian, dùng phím trái phải hoặc thước thời gian bên dưới.">
            <div class="mechanics-stage-hud" aria-hidden="true"><span id="stage-left-status">A hợp lực = 0 J</span><span id="stage-right-status">ΔWđ = 0 J</span></div>
            <svg class="scene-env-svg" id="work-env-svg" aria-hidden="true">
              <defs>
                <radialGradient id="wk-cart-shadow">
                  <stop offset="0%" stop-color="rgba(12, 16, 16, 0.34)"/>
                  <stop offset="65%" stop-color="rgba(12, 16, 16, 0.14)"/>
                  <stop offset="100%" stop-color="rgba(12, 16, 16, 0)"/>
                </radialGradient>
              </defs>
              <g id="wk-env-static"></g>
              <g id="wk-env-dyn">
                <line id="wk-lane-travel" class="wk-lane-travel" visibility="hidden"/>
                <g id="wk-strobe-marks">${Array.from({ length: MAX_STROBE }, () => '<g class="wk-strobe-item" visibility="hidden"><line class="wk-strobe-tick"/><circle class="wk-strobe-dot" r="2.2"/></g>').join('')}</g>
              </g>
              <g id="wk-cart-g">
                <ellipse cx="0" cy="1.5" rx="60" ry="5.5" fill="url(#wk-cart-shadow)"/>
                <g id="wk-cart-sprite">${cartMarkup('cart-orange', 0, 0)}</g>
                <text class="wk-cart-mass" id="wk-cart-mass" x="0" y="-22" text-anchor="middle">4 kg</text>
              </g>
            </svg>
            <div class="force-track">
              <span class="force-arrow" role="slider" aria-label="Kéo ngang để thay đổi lực tác dụng" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${params.force}" title="Kéo đầu vectơ để đổi lực"></span>
              <span class="motion-block scene-grabbable" id="motion-block" tabindex="0" role="slider" aria-label="Kéo xe để thiết lập quãng đường khảo sát"><span class="work-mass">4 kg</span><span class="work-speed">v = 2,00 m/s</span></span>
              <span class="motion-floor"></span>
            </div>
            <svg class="work-svg" id="work-svg" aria-hidden="true" data-pve-layer="vectors">
              <defs>
                <pattern id="wk-fric-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <line x1="0" y1="0" x2="0" y2="7" stroke="var(--pve-friction)" stroke-width="1.2" stroke-opacity="0.32"/>
                </pattern>
              </defs>
              <g id="wk-static-overlay"></g>
              <g id="wk-dyn-layer">
                <polygon id="wk-needle-ptr" class="wk-needle-ptr"/>
                <line id="wk-ledger-divider" class="wk-ledger-divider"/>
                <g id="wk-fs-plot">
                  <line id="wk-fs-yaxis" class="wk-fs-axis"/>
                  <line id="wk-fs-xaxis" class="wk-fs-axis"/>
                  <line id="wk-fs-top-tick" class="wk-fs-axis"/>
                  <text id="wk-fs-ylabel" class="wk-fs-axis-label" text-anchor="end">${sym('F')} cos α</text>
                  <text id="wk-fs-ymax" class="wk-fs-tick-label" text-anchor="end">100 N</text>
                  <line id="wk-fs-ref" class="wk-fs-ref" visibility="hidden"/>
                  <rect id="wk-fs-area" class="wk-fs-area" visibility="hidden"/>
                  <rect id="wk-fs-fric-hatch" fill="url(#wk-fric-hatch)" visibility="hidden"/>
                  <rect id="wk-fs-fric-area" class="wk-fs-fric-area" visibility="hidden"/>
                  <line id="wk-fs-edge" class="wk-fs-edge" visibility="hidden"/>
                  <text id="wk-fs-val" class="wk-fs-val" visibility="hidden"><tspan class="wk-sym">A</tspan><tspan class="wk-sub" dy="3">kéo</tspan><tspan dy="-3" id="wk-fs-val-num"></tspan></text>
                  <path id="wk-hook-drop" class="wk-hook-drop" visibility="hidden"/>
                  <circle id="wk-hook-dot" class="wk-hook-dot" r="2.6" visibility="hidden"/>
                </g>
                <g id="wk-bars-secondary" class="wk-bars-secondary">
                  <text id="wk-ledger-eq" class="wk-ledger-eq">${sym('A', 'kéo')} + ${sym('A', 'ms')} = Δ${sym('W', 'đ')}</text>
                  <rect id="wk-rail-work" class="wk-ledger-rail" rx="1.5"/><rect id="wk-band-work" class="wk-ledger-band work" rx="1.5" visibility="hidden"/><text id="wk-name-work" class="wk-ledger-name work">${sym('A', 'kéo')}</text><text id="wk-val-work" class="wk-ledger-val work"></text>
                  <rect id="wk-rail-fric" class="wk-ledger-rail" rx="1.5"/><rect id="wk-band-fric-hatch" fill="url(#wk-fric-hatch)" rx="1.5" visibility="hidden"/><rect id="wk-band-fric" class="wk-ledger-band fric" rx="1.5" visibility="hidden"/><line id="wk-ledger-cut" class="wk-ledger-cut" visibility="hidden"/><text id="wk-name-fric" class="wk-ledger-name fric">${sym('A', 'ms')}</text><text id="wk-val-fric" class="wk-ledger-val fric"></text>
                  <rect id="wk-rail-ke" class="wk-ledger-rail" rx="1.5"/><rect id="wk-band-ke" class="wk-ledger-band ke" rx="1.5" visibility="hidden"/><text id="wk-name-ke" class="wk-ledger-name ke">Δ${sym('W', 'đ')}</text><text id="wk-val-ke" class="wk-ledger-val ke"></text>
                </g>
                <g id="wk-vec-force" visibility="hidden"><line class="wk-vec wk-force"/><path class="wk-head wk-force"/><text class="wk-label wk-force"><tspan class="wk-sym">F</tspan><tspan id="wk-lbl-force-num"></tspan></text></g>
                <g id="wk-vec-comp" visibility="hidden"><line class="wk-vec wk-force is-comp"/><path class="wk-head wk-force is-comp"/><line id="wk-comp-guide" class="wk-comp-guide"/><text class="wk-label wk-force is-comp"><tspan class="wk-sym">F</tspan><tspan id="wk-lbl-comp-num"></tspan></text></g>
                <g id="wk-angle-group" visibility="hidden"><path id="wk-angle-arc" class="wk-angle"/><text id="wk-angle-text" class="wk-angle-text"></text></g>
                <g id="wk-vec-fric" visibility="hidden"><line class="wk-vec wk-friction"/><path class="wk-head wk-friction"/><text class="wk-label wk-friction"><tspan class="wk-sym">F</tspan><tspan class="wk-sub" dy="3" id="wk-lbl-fric-sub">mst</tspan><tspan dy="-3" id="wk-lbl-fric-num"></tspan></text></g>
                <g id="wk-vec-vel" visibility="hidden"><line class="wk-vec wk-velocity"/><path class="wk-head wk-velocity"/><text class="wk-label wk-velocity"><tspan class="wk-sym">v</tspan><tspan id="wk-lbl-vel-num"></tspan></text></g>
              </g>
            </svg>
            <p id="scene-caption" role="status"></p>
          </div>
          <div class="mechanics-quick physics-first-quick" role="group" aria-label="Tình huống thử nhanh">
            <button type="button" class="button secondary" data-mech-example="clean">Không ma sát</button>
            <button type="button" class="button secondary" data-mech-example="resist">Có ma sát</button>
            <button type="button" class="button secondary" data-mech-example="angle">Kéo chếch 30°</button>
          </div>
          <p class="scene-gesture-hint" id="mechanics-gesture-hint">Kéo xe để đặt quãng đường khảo sát; kéo vòng đầu vectơ lực để đổi độ lớn F. Dùng phím ← → khi chọn xe hoặc lực; chạm nền để tua thời gian.</p>
          <div class="mechanics-controls">
            <div class="mechanics-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
            <label class="timeline-label" for="scrubber">Thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Thời điểm trong mô phỏng">
          </div>
          <div class="mechanics-energy-bars" id="mechanics-energy-bars" hidden><div class="energy-item"><span id="energy-label-one">Động năng</span><progress id="energy-one" value="0" max="100"></progress></div><div class="energy-item"><span id="energy-label-two">|Công tổng|</span><progress id="energy-two" value="0" max="100"></progress></div></div>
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
  const envSvg = $('#work-env-svg');
  const envStatic = $('#wk-env-static');
  const staticOverlay = $('#wk-static-overlay');
  const cartGroup = $('#wk-cart-g');
  const cartSprite = $('#wk-cart-sprite');
  const cartMassText = $('#wk-cart-mass');
  const svg = $('#work-svg');
  const block = $('#motion-block');
  const blockMassEl = block.querySelector('.work-mass');
  const blockSpeedEl = block.querySelector('.work-speed');
  const forceArrow = $('.force-arrow');
  const play = $('#play');
  const scrubber = $('#scrubber');
  const valueElements = [...main.querySelectorAll('[data-readout]')];
  const paramInputs = Object.fromEntries(config.parameters.map(p => [p.key, $(`#param-${p.key}`)]));
  const paramValues = Object.fromEntries(config.parameters.map(p => [p.key, $(`[data-param-value="${p.key}"]`)]));
  const graphs = config.graphs.map(graph => new GraphRenderer($(`#graph-${graph.key}`), graph));
  const abort = new AbortController();
  const bind = (selector, event, listener) => $(selector).addEventListener(event, listener, { signal: abort.signal });

  const vecNode = id => {
    const g = svg.querySelector(id);
    return { g, line: g.querySelector('.wk-vec'), head: g.querySelector('.wk-head'), label: g.querySelector('.wk-label') };
  };
  const refs = {
    laneTravel: envSvg.querySelector('#wk-lane-travel'),
    strobeItems: [...envSvg.querySelectorAll('#wk-strobe-marks .wk-strobe-item')].map(g => ({
      g, tick: g.querySelector('.wk-strobe-tick'), dot: g.querySelector('.wk-strobe-dot')
    })),
    needlePtr: svg.querySelector('#wk-needle-ptr'),
    ledgerDivider: svg.querySelector('#wk-ledger-divider'),
    fsYAxis: svg.querySelector('#wk-fs-yaxis'),
    fsXAxis: svg.querySelector('#wk-fs-xaxis'),
    fsTopTick: svg.querySelector('#wk-fs-top-tick'),
    fsYLabel: svg.querySelector('#wk-fs-ylabel'),
    fsYMax: svg.querySelector('#wk-fs-ymax'),
    fsRef: svg.querySelector('#wk-fs-ref'),
    fsArea: svg.querySelector('#wk-fs-area'),
    fsFricHatch: svg.querySelector('#wk-fs-fric-hatch'),
    fsFricArea: svg.querySelector('#wk-fs-fric-area'),
    fsEdge: svg.querySelector('#wk-fs-edge'),
    fsVal: svg.querySelector('#wk-fs-val'),
    fsValNum: svg.querySelector('#wk-fs-val-num'),
    hookDrop: svg.querySelector('#wk-hook-drop'),
    hookDot: svg.querySelector('#wk-hook-dot'),
    ledgerEq: svg.querySelector('#wk-ledger-eq'),
    railWork: svg.querySelector('#wk-rail-work'),
    bandWork: svg.querySelector('#wk-band-work'),
    nameWork: svg.querySelector('#wk-name-work'),
    valWork: svg.querySelector('#wk-val-work'),
    railFric: svg.querySelector('#wk-rail-fric'),
    bandFricHatch: svg.querySelector('#wk-band-fric-hatch'),
    bandFric: svg.querySelector('#wk-band-fric'),
    ledgerCut: svg.querySelector('#wk-ledger-cut'),
    nameFric: svg.querySelector('#wk-name-fric'),
    valFric: svg.querySelector('#wk-val-fric'),
    railKe: svg.querySelector('#wk-rail-ke'),
    bandKe: svg.querySelector('#wk-band-ke'),
    nameKe: svg.querySelector('#wk-name-ke'),
    valKe: svg.querySelector('#wk-val-ke'),
    vecForce: vecNode('#wk-vec-force'),
    lblForceNum: svg.querySelector('#wk-lbl-force-num'),
    vecComp: vecNode('#wk-vec-comp'),
    compGuide: svg.querySelector('#wk-comp-guide'),
    lblCompNum: svg.querySelector('#wk-lbl-comp-num'),
    angleGroup: svg.querySelector('#wk-angle-group'),
    angleArc: svg.querySelector('#wk-angle-arc'),
    angleText: svg.querySelector('#wk-angle-text'),
    vecFric: vecNode('#wk-vec-fric'),
    lblFricSub: svg.querySelector('#wk-lbl-fric-sub'),
    lblFricNum: svg.querySelector('#wk-lbl-fric-num'),
    vecVel: vecNode('#wk-vec-vel'),
    lblVelNum: svg.querySelector('#wk-lbl-vel-num'),
    timeEl: $('#mechanics-time'),
    durationEl: $('#duration-label'),
    leftStatus: $('#stage-left-status'),
    rightStatus: $('#stage-right-status'),
    captionEl: $('#scene-caption'),
    energyOne: $('#energy-one'),
    energyTwo: $('#energy-two'),
    energyLabelOne: $('#energy-label-one'),
    energyLabelTwo: $('#energy-label-two'),
    modelNote: $('#model-note')
  };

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
      reset: () => { vecSmoother.cancel(); timeline.reset(model.duration); persist(); },
      seek: time => { vecSmoother.cancel(); timeline.seek(time); persist(); },
      subscribe: fn => timeline.state.subscribe(fn)
    }
  });

  let stageW = 720;
  let stageH = 445;
  let lastState = model.at(0);
  let staticKey = '';
  let wheelKey = '';
  let pendingVecSmooth = false;
  let isDirectForceDrag = false;

  const vecTarget = state => ({
    force: params.force,
    angle: params.angle,
    forceAlong: state.forceAlong,
    friction: Math.abs(state.frictionForce),
    velocity: state.velocity
  });
  const vecSmoother = createVectorSmoother(vals => {
    renderScene(lastState, vals);
  });

  const measureStage = () => {
    if (stage.clientWidth > 0 && stage.clientHeight > 0) {
      stageW = stage.clientWidth;
      stageH = stage.clientHeight;
    }
    const vb = `0 0 ${stageW.toFixed(1)} ${stageH.toFixed(1)}`;
    setAttr(envSvg, 'viewBox', vb);
    setAttr(svg, 'viewBox', vb);
    staticKey = '';
  };
  const resizeObserver = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => { measureStage(); renderScene(lastState, vecSmoother.snap(vecTarget(lastState))); })
    : null;
  resizeObserver?.observe(stage);
  measureStage();

  function persist() {
    progress.session(config.id, { parameters: { ...params }, time: timeline.state.get().time });
  }

  function updateArrow(item, x, y, len, angleRad, labelOffset, anchor) {
    if (!(len > 2)) { setAttr(item.g, 'visibility', 'hidden'); return null; }
    setAttr(item.g, 'visibility', 'visible');
    const dx = Math.cos(angleRad);
    const dy = -Math.sin(angleRad);
    const ex = x + dx * len;
    const ey = y + dy * len;
    const head = Math.min(10, len * 0.4);
    const hw = head * 0.42;
    setAttrs(item.line, {
      x1: x.toFixed(1), y1: y.toFixed(1),
      x2: (ex - dx * head * 0.78).toFixed(1), y2: (ey - dy * head * 0.78).toFixed(1)
    });
    setAttr(item.head, 'd',
      `M${ex.toFixed(1)},${ey.toFixed(1)} L${(ex - dx * head - dy * hw).toFixed(1)},${(ey - dy * head + dx * hw).toFixed(1)} L${(ex - dx * head + dy * hw).toFixed(1)},${(ey - dy * head - dx * hw).toFixed(1)}Z`);
    if (item.label && labelOffset) {
      setAttrs(item.label, {
        x: labelOffset.x.toFixed(1),
        y: labelOffset.y.toFixed(1),
        'text-anchor': anchor || (dx >= 0 ? 'start' : 'end')
      });
    }
    return { ex, ey };
  }

  function layoutStatic(track, floorY, postTop) {
    const key = `${stageW.toFixed(1)}|${stageH.toFixed(1)}|${params.distance}|${track.startX.toFixed(1)}|${floorY}`;
    if (key === staticKey) return;
    staticKey = key;

    const ledgerBottom = stageH - 12;
    const envParts = [];
    envParts.push(`<rect class="wk-lane-body" x="0" y="${floorY}" width="${stageW.toFixed(1)}" height="10"/>`);
    envParts.push(`<rect class="wk-lane-lower" x="0" y="${floorY + 10}" width="${stageW.toFixed(1)}" height="4"/>`);
    envParts.push(`<line class="wk-lane-edge" x1="0" y1="${floorY}" x2="${stageW.toFixed(1)}" y2="${floorY}"/>`);
    envParts.push(`<line class="wk-lane-edge" x1="0" y1="${floorY + 14}" x2="${stageW.toFixed(1)}" y2="${floorY + 14}"/>`);
    envParts.push(`<line class="wk-start-guide" x1="${track.startX.toFixed(1)}" x2="${track.startX.toFixed(1)}" y1="${(postTop + 10).toFixed(1)}" y2="${ledgerBottom.toFixed(1)}"/>`);
    envParts.push(`<line class="wk-start-guide" x1="${track.endX.toFixed(1)}" x2="${track.endX.toFixed(1)}" y1="${(floorY + 14).toFixed(1)}" y2="${ledgerBottom.toFixed(1)}"/>`);
    envParts.push(`<line class="wk-post-pole" x1="${track.endX.toFixed(1)}" x2="${track.endX.toFixed(1)}" y1="${postTop.toFixed(1)}" y2="${floorY}"/>`);
    envParts.push(`<rect class="wk-post-base" x="${(track.endX - 6).toFixed(1)}" y="${(floorY - 3).toFixed(1)}" width="12" height="3.5" rx="1"/>`);
    envParts.push(`<path class="wk-post-flag" d="M${track.endX.toFixed(1)},${postTop.toFixed(1)} l15,5.5 l-15,5.5 Z"/>`);
    envStatic.innerHTML = envParts.join('');

    const ovParts = [];
    const finishTextX = Math.min(stageW - 10, track.endX + 4);
    const finishAnchor = track.endX + 54 > stageW ? 'end' : 'middle';
    ovParts.push(`<text class="wk-marker-text" x="${track.startX.toFixed(1)}" y="${(postTop + 4).toFixed(1)}" text-anchor="middle">0 m</text>`);
    ovParts.push(`<text class="wk-marker-text is-finish" x="${finishTextX.toFixed(1)}" y="${(postTop - 7).toFixed(1)}" text-anchor="${finishAnchor}">${sym('s')} = ${format(params.distance, params.distance % 1 ? 1 : 0)} m</text>`);

    const rulerY = floorY + 14;
    const ruler = computeWorkRulerTicks(track, stageW);
    const maxChars = Math.max(2, ...ruler.ticks.map(t => t.major ? t.value.toLocaleString('vi-VN').replace(/\./g, '\u00a0').length : 0));
    const labelEvery = rulerLabelEvery(track.pxPerMeter * ruler.step, maxChars);
    for (const tick of ruler.ticks) {
      const h = tick.major ? 8 : 4.5;
      ovParts.push(`<line class="wk-ruler-tick${tick.major ? '' : ' minor'}" x1="${tick.x.toFixed(1)}" x2="${tick.x.toFixed(1)}" y1="${rulerY}" y2="${rulerY + h}"/>`);
      if (tick.major && Math.round(tick.value / ruler.step) % labelEvery === 0) {
        ovParts.push(`<text class="wk-ruler-text" x="${tick.x.toFixed(1)}" y="${rulerY + 20}" text-anchor="middle">${tick.value.toLocaleString('vi-VN').replace(/\./g, '\u00a0')}</text>`);
      }
    }
    ovParts.push(`<text class="wk-ruler-text" x="${Math.min(stageW - 10, track.endX + 22).toFixed(1)}" y="${rulerY + 20}" text-anchor="end">m</text>`);
    staticOverlay.innerHTML = ovParts.join('');
  }

  function renderScene(state, v = vecSmoother.get() || vecTarget(state)) {
    lastState = state;
    const cartScale = Math.max(0.86, Math.min(1.48, stageW / 510));
    const cartW = 120 * cartScale;
    const cartH = 66 * cartScale;
    const baseBlock = workBlockSize(params.mass, stageW);
    const track = createWorkTrack(params.distance, stageW, Math.max(baseBlock.width, Math.round(cartW * 0.92)));
    const cx = track.toPx(state.position);
    const floorY = Math.round(stageH * 0.47);
    const cartTop = floorY - cartH;
    const postTop = Math.max(26, cartTop - 36);

    layoutStatic(track, floorY, postTop);

    // Position the persistent cart + roll its two wheels strictly by travelled px along the rail.
    setAttr(cartGroup, 'transform', `translate(${cx.toFixed(1)} ${floorY.toFixed(1)}) scale(${cartScale.toFixed(3)})`);
    const travelPx = state.position * track.pxPerMeter;
    const nextWheelKey = `${(travelPx / cartScale).toFixed(2)}|${cartScale.toFixed(3)}`;
    if (nextWheelKey !== wheelKey) {
      wheelKey = nextWheelKey;
      rollWheels(cartSprite, travelPx, cartScale);
    }
    setText(cartMassText, `${format(params.mass, params.mass % 1 ? 1 : 0)} kg`);

    // Align transparent hit target 1:1 over the cart sprite.
    block.style.setProperty('--wk-bx', `${cx.toFixed(1)}px`);
    block.style.setProperty('--wk-by', `${floorY.toFixed(1)}px`);
    block.style.setProperty('--wk-bw', `${Math.max(56, Math.round(cartW)).toFixed(0)}px`);
    block.style.setProperty('--wk-bh', `${Math.max(52, Math.round(cartH)).toFixed(0)}px`);
    setText(blockMassEl, `${params.mass.toLocaleString('vi-VN').replace(/\./g, '\u00a0')} kg`);
    setText(blockSpeedEl, `v = ${format(state.velocity)} m/s`);

    // Travelled highlight & equal-time strobe ticks along the lane surface.
    const travelW = Math.max(0, cx - track.startX);
    if (travelW > 1.5) {
      setAttrs(refs.laneTravel, {
        visibility: 'visible',
        x1: track.startX.toFixed(1), y1: (floorY + 1.5).toFixed(1),
        x2: cx.toFixed(1), y2: (floorY + 1.5).toFixed(1)
      });
    } else {
      setAttr(refs.laneTravel, 'visibility', 'hidden');
    }

    const strobe = computeWorkStrobe(model, state.time, MAX_STROBE);
    const totalMarks = Math.max(1, strobe.marks.length);
    for (let i = 0; i < MAX_STROBE; i++) {
      const item = refs.strobeItems[i];
      if (i < strobe.marks.length) {
        const gx = track.toPx(strobe.marks[i].position);
        const op = (0.22 + 0.55 * (i + 1) / totalMarks).toFixed(2);
        setAttrs(item.g, { visibility: 'visible', opacity: op });
        setAttrs(item.tick, { x1: gx.toFixed(1), x2: gx.toFixed(1), y1: (floorY - 5).toFixed(1), y2: (floorY + 5).toFixed(1) });
        setAttrs(item.dot, { cx: gx.toFixed(1), cy: (floorY + 5).toFixed(1) });
      } else {
        setAttr(item.g, 'visibility', 'hidden');
      }
    }

    // Red needle pointer on the lane directly under the cart centre.
    setAttr(refs.needlePtr, 'points', `${cx.toFixed(1)},${floorY + 3} ${(cx - 4.5).toFixed(1)},${floorY + 11} ${(cx + 4.5).toFixed(1)},${floorY + 11}`);

    // Force vectors (F, F cos α, F_ms) & velocity vector v (lengths smoothed on paused parameter edits; numbers immediate).
    const hookX = cx + 60 * cartScale;
    const hookY = floorY - 26 * cartScale;
    const kForce = Math.min(1.5, (stageW * 0.22) / 100);
    const theta = v.angle * Math.PI / 180;
    const maxRight = Math.max(32, stageW - hookX - 28);
    const maxUp = Math.max(32, hookY - 26);
    const rawLen = v.force * kForce;
    const fLen = v.force > 1e-4
      ? Math.min(rawLen, Math.cos(theta) > 0.05 ? maxRight / Math.cos(theta) : Infinity, Math.sin(theta) > 0.05 ? maxUp / Math.sin(theta) : Infinity)
      : 0;
    const tipX = hookX + Math.cos(theta) * fLen;
    const tipY = hookY - Math.sin(theta) * fLen;

    // Position calm grip handle right on the force vector tip (or beside right bumper when F = 0).
    const gripX = Math.max(24, Math.min(stageW - 24, v.force > 1e-4 ? tipX : Math.min(stageW - 28, hookX + 14)));
    const gripY = Math.max(24, Math.min(floorY - 24, v.force > 1e-4 ? tipY : hookY));
    forceArrow.style.setProperty('--fa-x', `${gripX.toFixed(1)}px`);
    forceArrow.style.setProperty('--fa-y', `${gripY.toFixed(1)}px`);

    if (v.force > 1e-4 && fLen > 2) {
      const fitsRight = tipX + 16 + 64 < stageW - 8;
      const lx = fitsRight ? tipX + 14 : tipX - 14;
      const ly = Math.max(20, theta > 0.35 ? tipY - 12 : tipY - 14);
      setText(refs.lblForceNum, ` = ${format(params.force, 0)} N`);
      updateArrow(refs.vecForce, hookX, hookY, fLen, theta, { x: lx, y: ly }, fitsRight ? 'start' : 'end');

      if (theta > 0.01) {
        const compLen = fLen * Math.cos(theta);
        if (compLen > 8) {
          const hx = hookX + compLen;
          setText(refs.lblCompNum, ` cos α = ${format(model.forceAlong, 1)} N`);
          updateArrow(refs.vecComp, hookX, hookY, compLen, 0, { x: Math.min(stageW - 44, (hookX + hx) / 2), y: hookY + 18 }, 'middle');
          setAttrs(refs.compGuide, { x1: hx.toFixed(1), y1: tipY.toFixed(1), x2: hx.toFixed(1), y2: hookY.toFixed(1) });
        } else {
          setAttr(refs.vecComp.g, 'visibility', 'hidden');
        }
        const r = Math.min(26, fLen * 0.42);
        setAttr(refs.angleGroup, 'visibility', 'visible');
        setAttr(refs.angleArc, 'd', `M${(hookX + r).toFixed(1)},${hookY.toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 0 0 ${(hookX + r * Math.cos(theta)).toFixed(1)},${(hookY - r * Math.sin(theta)).toFixed(1)}`);
        setAttrs(refs.angleText, {
          x: (hookX + (r + 12) * Math.cos(theta / 2)).toFixed(1),
          y: (hookY - (r + 12) * Math.sin(theta / 2) + 4).toFixed(1)
        });
        setText(refs.angleText, `${format(params.angle, 0)}°`);
      } else {
        setAttr(refs.vecComp.g, 'visibility', 'hidden');
        setAttr(refs.angleGroup, 'visibility', 'hidden');
      }
    } else {
      setAttr(refs.vecForce.g, 'visibility', 'hidden');
      setAttr(refs.vecComp.g, 'visibility', 'hidden');
      setAttr(refs.angleGroup, 'visibility', 'hidden');
    }

    // Friction arrow at trailing wheel contact.
    if (v.friction > 1e-4) {
      const fmsX = cx - 54 * cartScale;
      const fmsLen = Math.min(v.friction * kForce, Math.max(22, fmsX - 18));
      const fmsTipX = fmsX - fmsLen;
      const fitsLeft = fmsTipX - 88 > 10;
      setText(refs.lblFricSub, model.atRest ? 'msn' : 'mst');
      setText(refs.lblFricNum, fitsLeft ? ` = ${format(Math.abs(state.frictionForce), 1)} N` : '');
      updateArrow(refs.vecFric, fmsX, floorY - 4, fmsLen, Math.PI,
        fitsLeft ? { x: fmsTipX - 6, y: floorY - 12 } : { x: Math.max(12, fmsTipX), y: Math.max(24, cartTop - 16) },
        fitsLeft ? 'end' : 'start');
    } else {
      setAttr(refs.vecFric.g, 'visibility', 'hidden');
    }

    // Live velocity vector above the cart.
    if (v.velocity > 1e-4) {
      const vLen = Math.min(Math.max(18, v.velocity * 5.8), Math.min(110, stageW * 0.2));
      const vy = Math.max(24, cartTop - 16);
      const fitsRight = cx + vLen + 10 + 78 < stageW - 8 && (params.angle < 45 || cx + vLen < hookX + 10);
      setText(refs.lblVelNum, ` = ${format(state.velocity)} m/s`);
      updateArrow(refs.vecVel, cx, vy, vLen, 0,
        fitsRight ? { x: cx + vLen + 8, y: vy + 4 } : { x: cx, y: vy - 10 },
        fitsRight ? 'start' : 'middle');
    } else {
      setAttr(refs.vecVel.g, 'visibility', 'hidden');
    }

    // 5. F–s WORK AREA: grows horizontally with travelled distance [startX..cx] and height F cos α,
    // tied visually to the cart hook by a thin drop line to its leading edge.
    const divY = floorY + 41;
    setAttrs(refs.ledgerDivider, { x1: 14, x2: (stageW - 14).toFixed(1), y1: divY, y2: divY });

    const remainH = Math.max(126, stageH - divY - 10);
    const plotTop = divY + 14;
    const plotH = Math.max(54, Math.min(78, Math.round(remainH * 0.44)));
    const plotBot = plotTop + plotH;
    const fAxisMax = 100;
    const fAlongDraw = Math.max(0, Math.min(fAxisMax, v.forceAlong));
    const fFricDraw = Math.max(0, Math.min(fAxisMax, v.friction));
    const areaH = (fAlongDraw / fAxisMax) * plotH;
    const areaTop = plotBot - areaH;
    const fricAreaH = (fFricDraw / fAxisMax) * plotH;
    const fricAreaTop = plotBot - fricAreaH;

    setAttrs(refs.fsYAxis, { x1: track.startX.toFixed(1), x2: track.startX.toFixed(1), y1: plotTop, y2: plotBot });
    setAttrs(refs.fsXAxis, { x1: track.startX.toFixed(1), x2: track.endX.toFixed(1), y1: plotBot, y2: plotBot });
    setAttrs(refs.fsTopTick, { x1: (track.startX - 4).toFixed(1), x2: track.startX.toFixed(1), y1: plotTop, y2: plotTop });
    setAttrs(refs.fsYLabel, { x: Math.max(46, track.startX - 8).toFixed(1), y: (plotTop + 26).toFixed(1) });
    setAttrs(refs.fsYMax, { x: Math.max(40, track.startX - 8).toFixed(1), y: (plotTop + 4).toFixed(1) });

    if (areaH > 0.8) {
      setAttrs(refs.fsRef, {
        visibility: 'visible',
        x1: track.startX.toFixed(1), x2: track.endX.toFixed(1),
        y1: areaTop.toFixed(1), y2: areaTop.toFixed(1)
      });
    } else {
      setAttr(refs.fsRef, 'visibility', 'hidden');
    }

    if (travelW > 0.8 && areaH > 0.8) {
      setAttrs(refs.fsArea, {
        visibility: 'visible',
        x: track.startX.toFixed(1), y: areaTop.toFixed(1),
        width: travelW.toFixed(1), height: areaH.toFixed(1)
      });
      setAttrs(refs.fsEdge, {
        visibility: 'visible',
        x1: cx.toFixed(1), x2: cx.toFixed(1),
        y1: areaTop.toFixed(1), y2: plotBot.toFixed(1)
      });
      const valText = ` = ${fmtSignedJ(state.appliedWork)}`;
      setText(refs.fsValNum, valText);
      const valFitsInside = travelW > 96 && areaH > 22;
      const valFitsRight = cx + 8 + 86 <= stageW - 8;
      const vx = valFitsInside ? track.startX + travelW / 2 : valFitsRight ? cx + 8 : cx - 8;
      const vy = valFitsInside ? areaTop + areaH / 2 + 4.5 : Math.max(plotTop + 12, areaTop + 12);
      setAttrs(refs.fsVal, {
        visibility: 'visible',
        x: vx.toFixed(1), y: vy.toFixed(1),
        'text-anchor': valFitsInside ? 'middle' : valFitsRight ? 'start' : 'end'
      });
    } else {
      setAttr(refs.fsArea, 'visibility', 'hidden');
      setAttr(refs.fsEdge, 'visibility', 'hidden');
      setAttr(refs.fsVal, 'visibility', 'hidden');
    }

    if (travelW > 0.8 && fricAreaH > 0.8) {
      const box = {
        visibility: 'visible',
        x: track.startX.toFixed(1), y: fricAreaTop.toFixed(1),
        width: travelW.toFixed(1), height: fricAreaH.toFixed(1)
      };
      setAttrs(refs.fsFricHatch, box);
      setAttrs(refs.fsFricArea, box);
    } else {
      setAttr(refs.fsFricHatch, 'visibility', 'hidden');
      setAttr(refs.fsFricArea, 'visibility', 'hidden');
    }

    // Thin drop line connecting the cart hook (where F pulls) straight down to the live edge of the F–s area.
    const dropElbowY = plotTop - 5;
    const edgeTargetY = areaH > 0.8 ? areaTop : plotBot;
    setAttrs(refs.hookDot, { visibility: 'visible', cx: hookX.toFixed(1), cy: hookY.toFixed(1) });
    setAttrs(refs.hookDrop, {
      visibility: 'visible',
      d: `M${hookX.toFixed(1)},${hookY.toFixed(1)} L${hookX.toFixed(1)},${dropElbowY.toFixed(1)} L${cx.toFixed(1)},${dropElbowY.toFixed(1)} L${cx.toFixed(1)},${edgeTargetY.toFixed(1)}`
    });

    // 6. Secondary work/energy summary bars below the F–s area (compact & quiet).
    const barsTop = plotBot + 18;
    const barsAvail = Math.max(46, stageH - barsTop - 8);
    const bandH = Math.max(7, Math.min(10, Math.floor((barsAvail - 20) / 3)));
    const rowGap = Math.max(6, Math.min(11, Math.floor((barsAvail - 12 - bandH * 3) / 2)));
    const yWork = barsTop + 12;
    const yFric = yWork + bandH + rowGap;
    const yKe = yFric + bandH + rowGap;

    const fPull = Math.max(0, state.forceAlong);
    const fFric = Math.max(0, Math.abs(state.frictionForce));
    const fRef = Math.max(fPull, fFric, 1e-6);
    let workX0 = track.startX, workW = 0;
    let fricX0 = track.startX, fricW = 0;
    let keX0 = track.startX, keW = 0;
    const keNeg = state.energyChange < -1e-6;
    if (travelW > 0.5) {
      if (fPull >= fFric) {
        workW = fPull > 1e-6 ? travelW : 0;
        fricW = fFric > 1e-6 ? travelW * (fFric / fRef) : 0;
        fricX0 = cx - fricW;
        keW = Math.max(0, workW - fricW);
      } else {
        workW = fPull > 1e-6 ? travelW * (fPull / fRef) : 0;
        fricW = travelW;
        keX0 = track.startX + workW;
        keW = Math.max(0, travelW - workW);
      }
    }

    setAttrs(refs.ledgerEq, { x: track.startX.toFixed(1), y: (yWork - 11).toFixed(1) });
    const labelAnchor = track.startX > 56 ? 'end' : 'start';
    const labelPos = track.startX > 56 ? Math.max(12, track.startX - 10) : 8;
    const placeVal = (el, endX, midY, text) => {
      const estW = text.length * 6.5 + 8;
      const fitsRight = endX + 8 + estW <= stageW - 8;
      const vx = fitsRight ? endX + 8 : Math.min(stageW - 10, Math.max(track.startX + estW, endX - 6));
      setAttrs(el, { x: vx.toFixed(1), y: (midY + 4).toFixed(1), 'text-anchor': fitsRight ? 'start' : 'end' });
      setText(el, text);
    };

    setAttrs(refs.railWork, { x: track.startX.toFixed(1), y: yWork, width: track.usable.toFixed(1), height: bandH });
    if (workW > 0.8) setAttrs(refs.bandWork, { visibility: 'visible', x: workX0.toFixed(1), y: yWork, width: workW.toFixed(1), height: bandH });
    else setAttr(refs.bandWork, 'visibility', 'hidden');
    setAttrs(refs.nameWork, { x: labelPos.toFixed(1), y: (yWork + bandH / 2 + 4).toFixed(1), 'text-anchor': labelAnchor });
    placeVal(refs.valWork, workX0 + workW, yWork + bandH / 2, fmtSignedJ(state.appliedWork));

    setAttrs(refs.railFric, { x: track.startX.toFixed(1), y: yFric, width: track.usable.toFixed(1), height: bandH });
    if (fricW > 0.8) {
      const fb = { visibility: 'visible', x: fricX0.toFixed(1), y: yFric, width: fricW.toFixed(1), height: bandH };
      setAttrs(refs.bandFricHatch, fb);
      setAttrs(refs.bandFric, fb);
      if (fPull >= fFric && fricX0 > track.startX + 1) {
        setAttrs(refs.ledgerCut, { visibility: 'visible', x1: fricX0.toFixed(1), x2: fricX0.toFixed(1), y1: yWork, y2: yKe + bandH });
      } else setAttr(refs.ledgerCut, 'visibility', 'hidden');
    } else {
      setAttr(refs.bandFricHatch, 'visibility', 'hidden');
      setAttr(refs.bandFric, 'visibility', 'hidden');
      setAttr(refs.ledgerCut, 'visibility', 'hidden');
    }
    setAttrs(refs.nameFric, { x: labelPos.toFixed(1), y: (yFric + bandH / 2 + 4).toFixed(1), 'text-anchor': labelAnchor });
    placeVal(refs.valFric, fricX0 + fricW, yFric + bandH / 2, fmtSignedJ(state.frictionWork));

    refs.bandKe.classList.toggle('is-neg', keNeg);
    refs.nameKe.classList.toggle('is-neg', keNeg);
    refs.valKe.classList.toggle('is-neg', keNeg);
    setAttrs(refs.railKe, { x: track.startX.toFixed(1), y: yKe, width: track.usable.toFixed(1), height: bandH });
    if (keW > 0.8) setAttrs(refs.bandKe, { visibility: 'visible', x: keX0.toFixed(1), y: yKe, width: keW.toFixed(1), height: bandH });
    else setAttr(refs.bandKe, 'visibility', 'hidden');
    setAttrs(refs.nameKe, { x: labelPos.toFixed(1), y: (yKe + bandH / 2 + 4).toFixed(1), 'text-anchor': labelAnchor });
    placeVal(refs.valKe, keX0 + keW, yKe + bandH / 2, fmtSignedJ(state.energyChange));

    setText(refs.captionEl, `Quãng đường: ${format(state.position)} / ${format(params.distance)} m · v = ${format(state.velocity)} m/s`);
  }

  const energyRef = { model: null, value: 1 };
  function frame(time) {
    const state = model.at(time);
    const playing = timeline.state.get().playing;
    const animateVecs = pendingVecSmooth && !playing && !isDirectForceDrag;
    pendingVecSmooth = false;
    graphs.forEach(graph => graph.update(time));
    setText(refs.timeEl, `t = ${format(state.time)} s`);
    setText(refs.durationEl, `/ ${format(model.duration)} s`);
    scrubber.value = String((state.time / Math.max(model.duration, 1e-9)) * 1000);
    setAttr(scrubber, 'aria-valuetext', `${format(state.time)} giây`);
    setText(play, playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy'));
    valueElements.forEach(element => {
      const value = state[element.dataset.readout];
      setText(element, Number.isFinite(value) ? format(value) : '—');
    });
    const vState = vecSmoother.set(vecTarget(state), animateVecs);
    renderScene(state, vState);
    setText(refs.leftStatus, `A hợp lực = ${format(state.netWork)} J`);
    setText(refs.rightStatus, `ΔWđ = ${format(state.energyChange)} J`);
    const ek = Math.max(0, state.kineticEnergy || 0);
    const other = Math.abs(state.netWork || 0);
    if (energyRef.model !== model) {
      energyRef.model = model;
      energyRef.value = Math.max(1e-9, ...model.sample(120).map(s => Math.max(Math.max(0, s.kineticEnergy || 0), Math.abs(s.netWork || 0))));
    }
    refs.energyOne.value = 100 * ek / energyRef.value;
    refs.energyTwo.value = 100 * other / energyRef.value;
    setText(refs.energyLabelOne, `Động năng: ${format(ek)} J`);
    setText(refs.energyLabelTwo, `|Công tổng|: ${format(other)} J`);
    setText(refs.modelNote, config.explain(model));
  }

  function apply(next, { smooth = true } = {}) {
    try {
      const playing = timeline.state.get().playing;
      model = config.create(next);
      params = { ...model.parameters };
      for (const parameter of config.parameters) {
        paramInputs[parameter.key].value = params[parameter.key];
        setText(paramValues[parameter.key], `${format(params[parameter.key])} ${parameter.unit}`);
      }
      setAttr(forceArrow, 'aria-valuenow', params.force);
      pendingVecSmooth = smooth && !playing;
      timeline.reset(model.duration);
      graphs.forEach(graph => graph.setModel(model));
      persist();
    } catch (error) {
      setText(refs.modelNote, error.message);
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
    if (event.target.closest('.force-arrow,.scene-grabbable')) return;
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

  // Force vector tip handle (controls force)
  const forceConfig = config.parameters.find(p => p.key === 'force');
  let forcePointer = null;
  let forceStart = null;
  const moveForce = event => {
    if (!forceStart) return;
    const width = Math.max(180, forceStart.width);
    const raw = forceStart.value + (event.clientX - forceStart.clientX) / width * (forceConfig.max - forceConfig.min);
    const force = quantizeParameter((Math.max(forceConfig.min, Math.min(forceConfig.max, raw)) - forceConfig.min) / (forceConfig.max - forceConfig.min), forceConfig);
    isDirectForceDrag = true;
    try { apply({ ...params, force }, { smooth: false }); } finally { isDirectForceDrag = false; }
    forceArrow.title = `Lực kéo ${format(params.force)} N`;
  };
  forceArrow.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.stopPropagation();
    vecSmoother.cancel();
    timeline.pause();
    forcePointer = event.pointerId;
    forceStart = { clientX: event.clientX, value: params.force, width: stage.getBoundingClientRect().width };
    forceArrow.setPointerCapture?.(event.pointerId);
  }, { signal: abort.signal });
  forceArrow.addEventListener('pointermove', event => { if (event.pointerId === forcePointer) moveForce(event); }, { signal: abort.signal });
  forceArrow.addEventListener('pointerup', () => { forcePointer = null; forceStart = null; persist(); }, { signal: abort.signal });
  forceArrow.addEventListener('pointercancel', () => { forcePointer = null; forceStart = null; }, { signal: abort.signal });
  forceArrow.addEventListener('lostpointercapture', () => { forcePointer = null; forceStart = null; }, { signal: abort.signal });
  forceArrow.addEventListener('keydown', event => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const value = event.key === 'Home' ? forceConfig.min : event.key === 'End' ? forceConfig.max
      : params.force + (event.key === 'ArrowRight' ? forceConfig.step : -forceConfig.step);
    apply({ ...params, force: quantizeParameter((value - forceConfig.min) / (forceConfig.max - forceConfig.min), forceConfig) });
  }, { signal: abort.signal });

  // Motion block direct handle (controls distance)
  const distDef = config.parameters.find(p => p.key === 'distance');
  block.setAttribute('aria-valuemin', String(distDef.min));
  block.setAttribute('aria-valuemax', String(distDef.max));
  block.setAttribute('aria-valuenow', String(params.distance));
  block.title = 'Kéo để đổi quãng đường khảo sát';
  let grabbed = null;
  block.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    if (grabbed !== null) return;
    event.stopPropagation();
    event.preventDefault();
    timeline.pause();
    grabbed = { id: event.pointerId, startX: event.clientX, value: params.distance, width: stage.getBoundingClientRect().width };
    block.classList.add('is-grabbed');
    block.setPointerCapture?.(event.pointerId);
  }, { signal: abort.signal });
  block.addEventListener('pointermove', event => {
    if (grabbed?.id !== event.pointerId) return;
    const distance = parameterFromDragDelta(event.clientX - grabbed.startX, grabbed.width, grabbed.value, distDef);
    apply({ ...params, distance });
    block.setAttribute('aria-valuenow', String(params.distance));
    block.setAttribute('aria-valuetext', `${format(params.distance)} m`);
  }, { signal: abort.signal });
  const releaseBlock = (event, run) => {
    if (grabbed?.id !== event.pointerId) return;
    grabbed = null;
    block.classList.remove('is-grabbed');
    persist();
    if (run) timeline.play();
  };
  block.addEventListener('pointerup', event => releaseBlock(event, true), { signal: abort.signal });
  block.addEventListener('pointercancel', event => releaseBlock(event, false), { signal: abort.signal });
  block.addEventListener('lostpointercapture', event => releaseBlock(event, false), { signal: abort.signal });
  block.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.stopPropagation();
    event.preventDefault();
    timeline.pause();
    const val = event.key === 'Home' ? distDef.min : event.key === 'End' ? distDef.max
      : params.distance + (event.key === 'ArrowRight' ? 1 : -1) * distDef.step;
    const next = quantizeParameter((val - distDef.min) / (distDef.max - distDef.min), distDef);
    apply({ ...params, distance: next });
    block.setAttribute('aria-valuenow', String(params.distance));
    persist();
  }, { signal: abort.signal });

  const examples = { clean: { friction: 0 }, resist: { friction: 0.25 }, angle: { angle: 30 } };
  main.querySelectorAll('[data-mech-example]').forEach(button => button.addEventListener('click', () => {
    const changes = examples[button.dataset.mechExample];
    if (changes) apply({ ...params, ...changes });
  }, { signal: abort.signal }));

  bind('#play', 'click', () => { vecSmoother.cancel(); timeline.state.get().playing ? timeline.pause() : timeline.play(); });
  bind('#reset', 'click', () => { vecSmoother.cancel(); timeline.reset(model.duration); persist(); });
  bind('#scrubber', 'input', event => { vecSmoother.cancel(); timeline.seek(Number(event.target.value) / 1000 * model.duration); persist(); });
  bind('#playback-rate', 'change', event => timeline.rate(Number(event.target.value)));

  const unsubscribe = timeline.state.subscribe(state => {
    if (state.playing) vecSmoother.cancel();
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
    vecSmoother.cancel();
    persist();
    abort.abort();
    unsubscribe();
    timeline.destroy();
    resizeObserver?.disconnect();
    context.activeSimulation = null;
  };
}
