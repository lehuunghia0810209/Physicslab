import '../../styles/mechanics.css';
import './work-energy.css';
import { WORK_ENERGY_DEFAULTS, createWorkEnergyMotion } from '../../core/work-energy.js';
import { format, rulerLabelEvery } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { setMarkupParts } from '../../engines/svg.js';
import { GraphRenderer } from '../../engines/graph.js';
import { apparatusMarkup } from '../../engines/apparatus.js';
import { normalizePointerX, quantizeParameter } from '../../core/direct-manipulation.js';
import { parameterFromDragDelta } from '../../core/hands-on-mechanics.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import {
  workBlockSize,
  createWorkTrack,
  computeWorkRulerTicks,
  computeWorkStrobe
} from './scene-layout.js';

const sym = (letter, sub = '') =>
  `<tspan class="wk-sym">${letter}</tspan>${sub ? `<tspan class="wk-sub" dy="3">${sub}</tspan><tspan dy="-3"></tspan>` : ''}`;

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
  explain: model => `A hợp lực = ΔWđ = ${Number(model.at(model.duration).energyChange.toFixed(2)).toLocaleString('vi-VN')} J. Lực song song chuyển dời bằng F cos α; công ma sát âm.`,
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
    <div class="page-heading"><div><p class="eyebrow">Cơ học · Lớp ${config.grade}</p><h1>${config.title}</h1><p>${config.subtitle}</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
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
              <g id="wk-cart-g">
                <ellipse cx="0" cy="1.5" rx="60" ry="5.5" fill="url(#wk-cart-shadow)"/>
                ${apparatusMarkup('cart-orange', 0, 0)}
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
              <g id="wk-dyn-layer"></g>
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
        <details class="assumptions"><summary>Giả định vật lý</summary><ul>${config.assumptions.map(text => `<li>${text}</li>`).join('')}</ul></details>
      </aside>
    </div>
    <section class="mechanics-graphs"><div class="section-heading"><div><h2>${config.graphHeading}</h2><p>Đồ thị được đồng bộ với thời gian trên mô phỏng.</p></div></div><div class="graphs-grid">${config.graphs.map(graph => `<article class="graph-card" id="graph-${graph.key}"></article>`).join('')}</div></section>
    <section id="simulation-measurements"></section>`;

  const $ = selector => main.querySelector(selector);
  const stage = $('.mechanics-scene');
  const envSvg = $('#work-env-svg');
  const envStatic = $('#wk-env-static');
  const cartGroup = $('#wk-cart-g');
  const cartMassText = $('#wk-cart-mass');
  const svg = $('#work-svg');
  const dynLayer = $('#wk-dyn-layer');
  const block = $('#motion-block');
  const forceArrow = $('.force-arrow');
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
  let stageH = 445;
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

  function arrowMarkup(x, y, len, angleRad, cls, label, { labelOffset = null, anchor = null } = {}) {
    if (!(len > 2)) return '';
    const dx = Math.cos(angleRad);
    const dy = -Math.sin(angleRad);
    const ex = x + dx * len;
    const ey = y + dy * len;
    const head = Math.min(10, len * 0.4);
    const hw = head * 0.42;
    let out = `<line class="wk-vec ${cls}" x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(ex - dx * head * 0.78).toFixed(1)}" y2="${(ey - dy * head * 0.78).toFixed(1)}"/>`
      + `<path class="wk-head ${cls}" d="M${ex.toFixed(1)},${ey.toFixed(1)} L${(ex - dx * head - dy * hw).toFixed(1)},${(ey - dy * head + dx * hw).toFixed(1)} L${(ex - dx * head + dy * hw).toFixed(1)},${(ey - dy * head - dx * hw).toFixed(1)}Z"/>`;
    if (label) {
      const lx = labelOffset ? labelOffset.x : ex + (dx >= 0 ? 8 : -8);
      const ly = labelOffset ? labelOffset.y : ey + 4;
      const ta = anchor || (dx >= 0 ? 'start' : 'end');
      out += `<text class="wk-label ${cls}" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${ta}">${label}</text>`;
    }
    return out;
  }

  function renderScene(state) {
    lastState = state;
    const cartScale = Math.max(0.86, Math.min(1.5, stageW / 500));
    const cartW = 120 * cartScale;
    const cartH = 66 * cartScale;
    const baseBlock = workBlockSize(params.mass, stageW);
    const track = createWorkTrack(params.distance, stageW, Math.max(baseBlock.width, Math.round(cartW * 0.92)));
    const cx = track.toPx(state.position);
    const floorY = Math.round(stageH * 0.54);
    const cartTop = floorY - cartH;

    // Position the persistent Blender cart-orange sprite on the lane (no innerHTML reload flicker)
    cartGroup.setAttribute('transform', `translate(${cx.toFixed(1)} ${floorY.toFixed(1)}) scale(${cartScale.toFixed(3)})`);
    cartMassText.textContent = `${format(params.mass, params.mass % 1 ? 1 : 0)} kg`;

    // Align transparent hit target 1:1 over the cart sprite
    block.style.setProperty('--wk-bx', `${cx.toFixed(1)}px`);
    block.style.setProperty('--wk-by', `${floorY.toFixed(1)}px`);
    block.style.setProperty('--wk-bw', `${Math.max(56, Math.round(cartW)).toFixed(0)}px`);
    block.style.setProperty('--wk-bh', `${Math.max(52, Math.round(cartH)).toFixed(0)}px`);
    block.querySelector('.work-mass').textContent = `${params.mass.toLocaleString('vi-VN')} kg`;
    block.querySelector('.work-speed').textContent = `v = ${format(state.velocity)} m/s`;

    const envParts = [];
    const parts = [];

    // 1. Road lane, start guide, finish post (behind cart so post never blocks cart)
    const postTop = Math.max(28, cartTop - 38);
    envParts.push(`<rect class="wk-lane-body" x="0" y="${floorY}" width="${stageW.toFixed(1)}" height="10"/>`);
    envParts.push(`<rect class="wk-lane-lower" x="0" y="${floorY + 10}" width="${stageW.toFixed(1)}" height="4"/>`);
    envParts.push(`<line class="wk-lane-edge" x1="0" y1="${floorY}" x2="${stageW.toFixed(1)}" y2="${floorY}"/>`);
    envParts.push(`<line class="wk-lane-edge" x1="0" y1="${floorY + 14}" x2="${stageW.toFixed(1)}" y2="${floorY + 14}"/>`);

    // Start & finish vertical hairlines extending down into the energy ledger
    const ledgerBottom = stageH - 16;
    envParts.push(`<line class="wk-start-guide" x1="${track.startX.toFixed(1)}" x2="${track.startX.toFixed(1)}" y1="${(postTop + 10).toFixed(1)}" y2="${ledgerBottom.toFixed(1)}"/>`);
    envParts.push(`<line class="wk-start-guide" x1="${track.endX.toFixed(1)}" x2="${track.endX.toFixed(1)}" y1="${(floorY + 14).toFixed(1)}" y2="${ledgerBottom.toFixed(1)}"/>`);

    // Finish post with signature needle-red flag at chosen distance s
    envParts.push(`<line class="wk-post-pole" x1="${track.endX.toFixed(1)}" x2="${track.endX.toFixed(1)}" y1="${postTop.toFixed(1)}" y2="${floorY}"/>`);
    envParts.push(`<rect class="wk-post-base" x="${(track.endX - 6).toFixed(1)}" y="${(floorY - 3).toFixed(1)}" width="12" height="3.5" rx="1"/>`);
    envParts.push(`<path class="wk-post-flag" d="M${track.endX.toFixed(1)},${postTop.toFixed(1)} l15,5.5 l-15,5.5 Z"/>`);

    // Travelled highlight along the lane top edge
    if (cx - track.startX > 1.5) {
      envParts.push(`<line class="wk-lane-travel" x1="${track.startX.toFixed(1)}" y1="${(floorY + 1.5).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${(floorY + 1.5).toFixed(1)}"/>`);
    }

    // Quiet equal-time strobe ticks along the lane surface
    const strobe = computeWorkStrobe(model, state.time, 8);
    const totalMarks = Math.max(1, strobe.marks.length);
    for (let i = 0; i < strobe.marks.length; i++) {
      const gx = track.toPx(strobe.marks[i].position);
      const op = (0.22 + 0.55 * (i + 1) / totalMarks).toFixed(2);
      envParts.push(`<line class="wk-strobe-tick" x1="${gx.toFixed(1)}" x2="${gx.toFixed(1)}" y1="${(floorY - 5).toFixed(1)}" y2="${(floorY + 5).toFixed(1)}" opacity="${op}"/>`);
      envParts.push(`<circle class="wk-strobe-dot" cx="${gx.toFixed(1)}" cy="${(floorY + 5).toFixed(1)}" r="2.2" opacity="${op}"/>`);
    }
    setMarkupParts(envStatic, envParts);

    // 2. Start & finish distance labels above the post (clear of cart & vectors)
    const finishTextX = Math.min(stageW - 10, track.endX + 4);
    const finishAnchor = track.endX + 54 > stageW ? 'end' : 'middle';
    parts.push(`<text class="wk-marker-text" x="${track.startX.toFixed(1)}" y="${(postTop + 4).toFixed(1)}" text-anchor="middle">0 m</text>`);
    parts.push(`<text class="wk-marker-text is-finish" x="${finishTextX.toFixed(1)}" y="${(postTop - 7).toFixed(1)}" text-anchor="${finishAnchor}">${sym('s')} = ${format(params.distance, params.distance % 1 ? 1 : 0)} m</text>`);

    // 3. Engraved metre marks directly along the lane underside
    const rulerY = floorY + 14;
    const ruler = computeWorkRulerTicks(track, stageW);
    const maxChars = Math.max(2, ...ruler.ticks.map(t => t.major ? t.value.toLocaleString('vi-VN').length : 0));
    const labelEvery = rulerLabelEvery(track.pxPerMeter * ruler.step, maxChars);
    for (const tick of ruler.ticks) {
      const h = tick.major ? 8 : 4.5;
      parts.push(`<line class="wk-ruler-tick${tick.major ? '' : ' minor'}" x1="${tick.x.toFixed(1)}" x2="${tick.x.toFixed(1)}" y1="${rulerY}" y2="${rulerY + h}"/>`);
      if (tick.major && Math.round(tick.value / ruler.step) % labelEvery === 0) {
        parts.push(`<text class="wk-ruler-text" x="${tick.x.toFixed(1)}" y="${rulerY + 21}" text-anchor="middle">${tick.value.toLocaleString('vi-VN')}</text>`);
      }
    }
    parts.push(`<text class="wk-ruler-text" x="${Math.min(stageW - 10, track.endX + 22).toFixed(1)}" y="${rulerY + 21}" text-anchor="end">m</text>`);

    // Red needle pointer on the lane directly under the cart centre
    parts.push(`<polygon class="wk-needle-ptr" points="${cx.toFixed(1)},${floorY + 3} ${(cx - 4.5).toFixed(1)},${floorY + 11} ${(cx + 4.5).toFixed(1)},${floorY + 11}"/>`);

    // 4. Force vectors (F, F cos α, F_ms) & velocity vector v
    const hookX = cx + 60 * cartScale;
    const hookY = floorY - 26 * cartScale;
    const kForce = Math.min(1.5, (stageW * 0.22) / 100);
    const theta = params.angle * Math.PI / 180;
    const maxRight = Math.max(32, stageW - hookX - 28);
    const maxUp = Math.max(32, hookY - 26);
    const rawLen = params.force * kForce;
    const fLen = params.force > 1e-6
      ? Math.min(rawLen, Math.cos(theta) > 0.05 ? maxRight / Math.cos(theta) : Infinity, Math.sin(theta) > 0.05 ? maxUp / Math.sin(theta) : Infinity)
      : 0;
    const tipX = hookX + Math.cos(theta) * fLen;
    const tipY = hookY - Math.sin(theta) * fLen;

    // Position calm grip handle right on the force vector tip (or beside right bumper when F = 0)
    const gripX = Math.max(24, Math.min(stageW - 24, params.force > 1e-6 ? tipX : Math.min(stageW - 28, hookX + 14)));
    const gripY = Math.max(24, Math.min(floorY - 24, params.force > 1e-6 ? tipY : hookY));
    forceArrow.style.setProperty('--fa-x', `${gripX.toFixed(1)}px`);
    forceArrow.style.setProperty('--fa-y', `${gripY.toFixed(1)}px`);

    if (params.force > 1e-6 && fLen > 2) {
      const fLabel = `${sym('F')} = ${format(params.force, 0)} N`;
      const estW = 64;
      const fitsRight = tipX + 16 + estW < stageW - 8;
      const lx = fitsRight ? tipX + 14 : tipX - 14;
      const ly = Math.max(20, theta > 0.35 ? tipY - 12 : tipY - 14);
      const ta = fitsRight ? 'start' : 'end';
      parts.push(arrowMarkup(hookX, hookY, fLen, theta, 'wk-force', fLabel, { labelOffset: { x: lx, y: ly }, anchor: ta }));

      if (theta > 0.01) {
        const compLen = fLen * Math.cos(theta);
        if (compLen > 8) {
          const hx = hookX + compLen;
          parts.push(arrowMarkup(hookX, hookY, compLen, 0, 'wk-force is-comp', `${sym('F')} cos α = ${format(model.forceAlong, 1)} N`, {
            labelOffset: { x: Math.min(stageW - 44, (hookX + hx) / 2), y: hookY + 18 },
            anchor: 'middle'
          }));
          parts.push(`<line class="wk-comp-guide" x1="${hx.toFixed(1)}" y1="${tipY.toFixed(1)}" x2="${hx.toFixed(1)}" y2="${hookY.toFixed(1)}"/>`);
        }
        const r = Math.min(26, fLen * 0.42);
        parts.push(`<path class="wk-angle" d="M${(hookX + r).toFixed(1)},${hookY.toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 0 0 ${(hookX + r * Math.cos(theta)).toFixed(1)},${(hookY - r * Math.sin(theta)).toFixed(1)}"/>`);
        parts.push(`<text class="wk-angle-text" x="${(hookX + (r + 12) * Math.cos(theta / 2)).toFixed(1)}" y="${(hookY - (r + 12) * Math.sin(theta / 2) + 4).toFixed(1)}">${format(params.angle, 0)}°</text>`);
      }
    }

    // Friction arrow at trailing wheel contact
    if (Math.abs(state.frictionForce) > 1e-6) {
      const fmsX = cx - 54 * cartScale;
      const fmsLen = Math.min(Math.abs(state.frictionForce) * kForce, Math.max(22, fmsX - 18));
      const fmsTipX = fmsX - fmsLen;
      const fmsSub = model.atRest ? 'msn' : 'mst';
      const fmsText = `${sym('F', fmsSub)} = ${format(Math.abs(state.frictionForce), 1)} N`;
      const fitsLeft = fmsTipX - 88 > 10;
      parts.push(arrowMarkup(fmsX, floorY - 4, fmsLen, Math.PI, 'wk-friction', fmsText, {
        labelOffset: fitsLeft
          ? { x: fmsTipX - 6, y: floorY - 12 }
          : { x: Math.max(12, fmsTipX), y: Math.max(24, cartTop - 16) },
        anchor: fitsLeft ? 'end' : 'start'
      }));
    }

    // Live velocity vector above the cart (separate upper lane)
    if (state.velocity > 1e-4) {
      const vLen = Math.min(Math.max(18, state.velocity * 5.8), Math.min(110, stageW * 0.2));
      const vy = Math.max(24, cartTop - 16);
      const vText = `${sym('v')} = ${format(state.velocity)} m/s`;
      const fitsRight = cx + vLen + 10 + 78 < stageW - 8 && (params.angle < 45 || cx + vLen < hookX + 10);
      parts.push(arrowMarkup(cx, vy, vLen, 0, 'wk-velocity', vText, {
        labelOffset: fitsRight ? { x: cx + vLen + 8, y: vy + 4 } : { x: cx, y: vy - 10 },
        anchor: fitsRight ? 'start' : 'middle'
      }));
    }

    // 5. THE STAR: Energy ledger directly under the lane, sharing its exact x scale
    const ledgerTop = floorY + 46;
    const availH = Math.max(92, stageH - ledgerTop - 10);
    const bandH = Math.max(16, Math.min(22, Math.floor((availH - 36) / 3)));
    const rowGap = Math.max(8, Math.min(13, Math.floor((availH - 22 - bandH * 3) / 2)));
    const yWork = ledgerTop + 26;
    const yFric = yWork + bandH + rowGap;
    const yKe = yFric + bandH + rowGap;

    const travelW = Math.max(0, cx - track.startX);
    const fPull = Math.max(0, state.forceAlong);
    const fFric = Math.max(0, Math.abs(state.frictionForce));
    const fRef = Math.max(fPull, fFric, 1e-6);

    // Exact proportional widths aligned to the road's travelled span [startX .. cx]:
    // When F_pull >= F_fric: pulling work fills [startX..cx], friction eats back from cx to xRem,
    // leaving [startX..xRem] = ΔWđ. When F_fric > F_pull: friction spans [startX..cx] and ΔWđ < 0.
    let workX0 = track.startX, workW = 0;
    let fricX0 = track.startX, fricW = 0;
    let keX0 = track.startX, keW = 0;
    const keNeg = state.energyChange < -1e-6;
    if (travelW > 0.5) {
      if (fPull >= fFric) {
        workX0 = track.startX;
        workW = fPull > 1e-6 ? travelW : 0;
        fricW = fFric > 1e-6 ? travelW * (fFric / fRef) : 0;
        fricX0 = cx - fricW;
        keX0 = track.startX;
        keW = Math.max(0, workW - fricW);
      } else {
        workX0 = track.startX;
        workW = fPull > 1e-6 ? travelW * (fPull / fRef) : 0;
        fricX0 = track.startX;
        fricW = travelW;
        keX0 = track.startX + workW;
        keW = Math.max(0, travelW - workW);
      }
    }

    // Subtle hairline separating ruler and ledger + live cart alignment hairline
    parts.push(`<line class="wk-ledger-divider" x1="14" x2="${(stageW - 14).toFixed(1)}" y1="${(ledgerTop - 2).toFixed(1)}" y2="${(ledgerTop - 2).toFixed(1)}"/>`);
    parts.push(`<line class="wk-cart-guide" x1="${cx.toFixed(1)}" x2="${cx.toFixed(1)}" y1="${(floorY + 14).toFixed(1)}" y2="${(yKe + bandH + 4).toFixed(1)}"/>`);

    // Quiet equation cue above the bands (no card)
    parts.push(`<text class="wk-ledger-eq" x="${track.startX.toFixed(1)}" y="${(yWork - 11).toFixed(1)}">${sym('A', 'kéo')} + ${sym('A', 'ms')} = Δ${sym('W', 'đ')}</text>`);

    const labelX = Math.max(12, track.startX - 10);
    const labelAnchor = track.startX > 56 ? 'end' : 'start';
    const labelPos = track.startX > 56 ? labelX : 8;

    const placeBandVal = (endX, midY, text, cls) => {
      const estW = text.length * 7.2 + 8;
      const fitsRight = endX + 8 + estW <= stageW - 8;
      const vx = fitsRight ? endX + 8 : Math.min(stageW - 10, Math.max(track.startX + estW, endX - 6));
      const anchor = fitsRight ? 'start' : 'end';
      parts.push(`<text class="wk-ledger-val ${cls}" x="${vx.toFixed(1)}" y="${(midY + 4.5).toFixed(1)}" text-anchor="${anchor}">${text}</text>`);
    };

    // Row 1: Work of pulling force (added on top)
    parts.push(`<rect class="wk-ledger-rail" x="${track.startX.toFixed(1)}" y="${yWork}" width="${track.usable.toFixed(1)}" height="${bandH}" rx="2"/>`);
    if (workW > 0.8) {
      parts.push(`<rect class="wk-ledger-band work" x="${workX0.toFixed(1)}" y="${yWork}" width="${workW.toFixed(1)}" height="${bandH}" rx="2"/>`);
    }
    parts.push(`<text class="wk-ledger-name work" x="${labelPos.toFixed(1)}" y="${(yWork + bandH / 2 + 4.5).toFixed(1)}" text-anchor="${labelAnchor}">${sym('A', 'kéo')}</text>`);
    placeBandVal(workX0 + workW, yWork + bandH / 2, fmtSignedJ(state.appliedWork), 'work');

    // Row 2: Work of friction (taken away)
    parts.push(`<rect class="wk-ledger-rail" x="${track.startX.toFixed(1)}" y="${yFric}" width="${track.usable.toFixed(1)}" height="${bandH}" rx="2"/>`);
    if (fricW > 0.8) {
      parts.push(`<rect x="${fricX0.toFixed(1)}" y="${yFric}" width="${fricW.toFixed(1)}" height="${bandH}" rx="2" fill="url(#wk-fric-hatch)"/>`);
      parts.push(`<rect class="wk-ledger-band fric" x="${fricX0.toFixed(1)}" y="${yFric}" width="${fricW.toFixed(1)}" height="${bandH}" rx="2"/>`);
      if (fPull >= fFric && fricX0 > track.startX + 1) {
        parts.push(`<line class="wk-ledger-cut" x1="${fricX0.toFixed(1)}" x2="${fricX0.toFixed(1)}" y1="${yWork}" y2="${yKe + bandH}"/>`);
      }
    }
    parts.push(`<text class="wk-ledger-name fric" x="${labelPos.toFixed(1)}" y="${(yFric + bandH / 2 + 4.5).toFixed(1)}" text-anchor="${labelAnchor}">${sym('A', 'ms')}</text>`);
    placeBandVal(fricX0 + fricW, yFric + bandH / 2, fmtSignedJ(state.frictionWork), 'fric');

    // Row 3: Change in kinetic energy (what remains)
    const keCls = keNeg ? 'ke is-neg' : 'ke';
    parts.push(`<rect class="wk-ledger-rail" x="${track.startX.toFixed(1)}" y="${yKe}" width="${track.usable.toFixed(1)}" height="${bandH}" rx="2"/>`);
    if (keW > 0.8) {
      parts.push(`<rect class="wk-ledger-band ${keCls}" x="${keX0.toFixed(1)}" y="${yKe}" width="${keW.toFixed(1)}" height="${bandH}" rx="2"/>`);
    }
    parts.push(`<text class="wk-ledger-name ${keCls}" x="${labelPos.toFixed(1)}" y="${(yKe + bandH / 2 + 4.5).toFixed(1)}" text-anchor="${labelAnchor}">Δ${sym('W', 'đ')}</text>`);
    placeBandVal(keX0 + keW, yKe + bandH / 2, fmtSignedJ(state.energyChange), keCls);

    dynLayer.innerHTML = parts.join('');
    $('#scene-caption').textContent = `Quãng đường: ${format(state.position)} / ${format(params.distance)} m · v = ${format(state.velocity)} m/s`;
  }

  const energyRef = { model: null, value: 1 };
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
    $('#stage-left-status').textContent = `A hợp lực = ${format(state.netWork)} J`;
    $('#stage-right-status').textContent = `ΔWđ = ${format(state.energyChange)} J`;
    const ek = Math.max(0, state.kineticEnergy || 0);
    const other = Math.abs(state.netWork || 0);
    if (energyRef.model !== model) {
      energyRef.model = model;
      energyRef.value = Math.max(1e-9, ...model.sample(120).map(s => Math.max(Math.max(0, s.kineticEnergy || 0), Math.abs(s.netWork || 0))));
    }
    $('#energy-one').value = 100 * ek / energyRef.value;
    $('#energy-two').value = 100 * other / energyRef.value;
    $('#energy-label-one').textContent = `Động năng: ${format(ek)} J`;
    $('#energy-label-two').textContent = `|Công tổng|: ${format(other)} J`;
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
      forceArrow.setAttribute('aria-valuenow', String(params.force));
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
    apply({ ...params, force });
    forceArrow.title = `Lực kéo ${format(params.force)} N`;
  };
  forceArrow.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.stopPropagation();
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
