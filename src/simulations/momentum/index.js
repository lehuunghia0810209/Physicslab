import { apparatusMarkup } from '../../engines/apparatus.js';
import '../../styles/mechanics.css';
import './momentum.css';
import { COLLISION_DEFAULTS, createCollision } from '../../core/momentum.js';
import { format, rulerLabelEvery } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { setMarkup } from '../../engines/svg.js';
import { GraphRenderer } from '../../engines/graph.js';
import { normalizePointerX, quantizeParameter } from '../../core/direct-manipulation.js';
import { velocityFromDrag, parameterFromDragDelta, momentumBalance } from '../../core/hands-on-mechanics.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import {
  collisionCartSize,
  computeCollisionBounds,
  createWorldMapper,
  computeRulerTicks,
  computeCollisionStrobe
} from './scene-layout.js';

const sym = (letter, sub = '') =>
  `<tspan class="mom-sym">${letter}</tspan>${sub ? `<tspan class="mom-sub" dy="3">${sub}</tspan><tspan dy="-3">&#8203;</tspan>` : ''}`;

const config = {
  id: 'momentum-collision',
  title: 'Động lượng và va chạm',
  subtitle: 'Quan sát va chạm một chiều và so sánh động lượng, động năng trước và sau va chạm.',
  grade: 10,
  kind: 'collision',
  sceneLabel: 'Va chạm một chiều trên bàn đệm khí',
  defaults: COLLISION_DEFAULTS,
  create: createCollision,
  parameters: [
    { key: 'mass1', label: 'Khối lượng vật 1', min: 0.5, max: 30, step: 0.5, unit: 'kg' },
    { key: 'mass2', label: 'Khối lượng vật 2', min: 0.5, max: 30, step: 0.5, unit: 'kg' },
    { key: 'velocity1', label: 'Vận tốc vật 1', min: -20, max: 20, step: 0.5, unit: 'm/s' },
    { key: 'velocity2', label: 'Vận tốc vật 2', min: -20, max: 20, step: 0.5, unit: 'm/s' },
    { key: 'restitution', label: 'Hệ số đàn hồi e', min: 0, max: 1, step: 0.05, unit: '' },
    { key: 'separation', label: 'Khoảng cách ban đầu', min: 2, max: 12, step: 0.5, unit: 'm' }
  ],
  readouts: [
    { key: 'v1', label: 'Vận tốc vật 1', unit: 'm/s' },
    { key: 'v2', label: 'Vận tốc vật 2', unit: 'm/s' },
    { key: 'momentum', label: 'Động lượng hệ', unit: 'kg·m/s' },
    { key: 'kineticEnergy', label: 'Động năng hệ', unit: 'J' },
    { key: 'x1', label: 'Vị trí vật 1', unit: 'm' },
    { key: 'x2', label: 'Vị trí vật 2', unit: 'm' }
  ],
  graphs: [
    { key: 'momentum', label: 'Động lượng hệ · p–t', unit: 'kg·m/s', role: 'teal' },
    { key: 'kineticEnergy', label: 'Động năng hệ · Wđ–t', unit: 'J', role: 'blue' }
  ],
  graphHeading: 'Bảo toàn động lượng và biến thiên động năng',
  explain: model => model.approaching
    ? `Va chạm tại t = ${Number(model.collisionTime.toFixed(2)).toLocaleString('vi-VN').replace(/\./g, '\u00a0')} s. Động lượng được bảo toàn; động năng chỉ bảo toàn khi e = 1.`
    : 'Hai vật không tiến lại gần nhau với các vận tốc hiện tại nên không xảy ra va chạm trong mô phỏng.',
  assumptions: [
    'Va chạm thẳng một chiều, thời gian va chạm coi như tức thời.',
    'Hệ kín theo phương chuyển động nên tổng động lượng được bảo toàn.',
    'Hệ số đàn hồi e nằm từ 0 (mềm) đến 1 (đàn hồi hoàn toàn).'
  ]
};

function signedFormat(v, digits = 2) {
  const clean = Math.abs(v) < 1e-9 ? 0 : v;
  return `${clean > 0 ? '+' : clean < 0 ? '−' : ''}${format(Math.abs(clean), digits)}`;
}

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
  let bounds = computeCollisionBounds(model);
  progress.visit(config.id, config.title);

  main.innerHTML = `
    <div class="page-heading"><div><p class="eyebrow">Cơ học · Lớp ${config.grade}</p><h1>${config.title}</h1><p>${config.subtitle}</p></div><a class="button secondary" href="#/simulations">Thư viện mô phỏng</a></div>
    <div class="mechanics-layout physics-first-layout">
      <section class="mechanics-workbench">
        <div class="mechanics-viewport physics-first-panel">
          <div class="mechanics-viewport-top"><strong id="mechanics-time">t = 0 s</strong></div>
          <div class="mechanics-scene mechanics-scene--collision physics-stage" tabindex="0" role="group" aria-label="${config.sceneLabel}. Chạm vùng trống để tua thời gian, dùng phím trái phải hoặc thước thời gian bên dưới.">
            <div class="mechanics-stage-hud" aria-hidden="true"><span id="stage-left-status">Trước va chạm</span><span id="stage-right-status">p = 0 kg·m/s</span></div>
            <svg class="scene-env-svg" id="momentum-env-svg" aria-hidden="true">
              <defs>
                <pattern id="mom-air-holes" width="14" height="14" patternUnits="userSpaceOnUse">
                  <circle cx="7" cy="7" r="1.05" fill="var(--mom-hole)"/>
                </pattern>
                <radialGradient id="mom-puck-shadow">
                  <stop offset="0%" stop-color="rgba(10, 14, 14, 0.34)"/>
                  <stop offset="72%" stop-color="rgba(10, 14, 14, 0.14)"/>
                  <stop offset="100%" stop-color="rgba(10, 14, 14, 0)"/>
                </radialGradient>
              </defs>
              <g id="mom-table"></g><g id="mom-strobe"></g><g id="mom-impact"></g><g id="mom-puck-1" class="mom-puck"></g><g id="mom-puck-2" class="mom-puck"></g>
            </svg>
            <div class="collision-track">
              <span class="collision-separation-handle scene-grabbable" id="collision-separation-handle" tabindex="0" role="slider" aria-label="Kéo để đặt khoảng cách ban đầu"></span>
              <span class="collision-block collision-block--one scene-grabbable" id="body-one" tabindex="0" role="slider" aria-label="Kéo để đặt vận tốc đầu đĩa 1"><span class="cart-tag">Đĩa 1</span><span class="cart-mass">m₁</span></span>
              <span class="collision-block collision-block--two scene-grabbable" id="body-two" tabindex="0" role="slider" aria-label="Kéo để đặt vận tốc đầu đĩa 2"><span class="cart-tag">Đĩa 2</span><span class="cart-mass">m₂</span></span>
              <span class="collision-floor"></span>
            </div>
            <svg class="momentum-svg" id="momentum-svg" aria-hidden="true" data-pve-layer="vectors"><g id="mom-fixed"></g><g id="mom-vectors"></g></svg>
            <p id="scene-caption" role="status"></p>
          </div>
          <div class="mechanics-quick physics-first-quick" role="group" aria-label="Tình huống thử nhanh">
            <button type="button" class="button secondary" data-mech-example="elastic">Đàn hồi hoàn toàn</button>
            <button type="button" class="button secondary" data-mech-example="inelastic">Dính vào nhau</button>
            <button type="button" class="button secondary" data-mech-example="headon">Đối đầu</button>
          </div>
          <p class="scene-gesture-hint" id="mechanics-gesture-hint">Kéo từng đĩa để chỉnh vận tốc đầu; kéo vòng tròn phía trên để đổi khoảng cách ban đầu. Dùng phím ← → khi chọn đĩa; chạm nền để tua thời gian.</p>
          <div class="mechanics-controls">
            <div class="mechanics-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
            <label class="timeline-label" for="scrubber">Thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Thời điểm trong mô phỏng">
          </div>
          <div class="mechanics-energy-bars" id="mechanics-energy-bars" hidden><div class="energy-item"><span id="energy-label-one">Động năng</span><progress id="energy-one" value="0" max="100"></progress></div><div class="energy-item"><span id="energy-label-two">Động năng trước</span><progress id="energy-two" value="0" max="100"></progress></div></div>
          <div class="collision-balance" role="group" aria-label="So sánh trước và sau va chạm"><div><span>Động lượng trước</span><strong data-collision-balance="momentum-before"></strong></div><div><span>Động lượng sau</span><strong data-collision-balance="momentum-after"></strong></div><div><span>Động năng trước</span><strong data-collision-balance="energy-before"></strong></div><div><span>Động năng sau</span><strong data-collision-balance="energy-after"></strong></div></div>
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
  const envSvg = $('#momentum-env-svg');
  const [tableLayer, strobeLayer, impactLayer, puckOne, puckTwo, fixedLayer, vectorLayer] = ['#mom-table', '#mom-strobe', '#mom-impact', '#mom-puck-1', '#mom-puck-2', '#mom-fixed', '#mom-vectors'].map($);
  const write = (element, text) => { if (element.textContent !== text) element.textContent = text; };
  const svg = $('#momentum-svg');
  const bodyOne = $('#body-one');
  const bodyTwo = $('#body-two');
  const sepHandle = $('#collision-separation-handle');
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
  let stageH = 475;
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

  // Drawn once around the origin; renderScene() only moves the group.
  function puckMarkup(r, mass, index, sprite) {
    const massTxt = `${format(mass, mass % 1 ? 1 : 0)} kg`;
    const massY = Math.min(20, r * 0.48);
    const idxY = -Math.min(16, r * 0.36);
    return `<circle cx="3" cy="5" r="${(r * 1.07).toFixed(1)}" fill="url(#mom-puck-shadow)"/>`
      + apparatusMarkup(sprite, 0, 0, { scale: (r / 50).toFixed(4) }) // the rendered bumper ring has radius 50
      + `<circle class="mom-puck-pin" r="3.2"/>`
      + `<text class="mom-puck-idx" y="${idxY.toFixed(1)}" text-anchor="middle">${index}</text>`
      + `<text class="mom-puck-mass" y="${massY.toFixed(1)}" text-anchor="middle">${massTxt}</text>`;
  }

  function horizontalArrow(x1, x2, y, lineCls, headCls, { halo = false, headSize = 9 } = {}) {
    const dx = x2 - x1;
    const len = Math.abs(dx);
    if (len < 2) return '';
    const dir = dx > 0 ? 1 : -1;
    const head = Math.min(headSize, len * 0.45);
    const hw = head * 0.45;
    const lineEnd = x2 - dir * head * 0.76;
    return (halo ? `<line class="mom-vel-halo" x1="${x1.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y.toFixed(1)}"/>` : '')
      + `<line class="${lineCls}" x1="${x1.toFixed(1)}" y1="${y.toFixed(1)}" x2="${lineEnd.toFixed(1)}" y2="${y.toFixed(1)}"/>`
      + `<path class="${headCls}" d="M${x2.toFixed(1)},${y.toFixed(1)} L${(x2 - dir * head).toFixed(1)},${(y - hw).toFixed(1)} L${(x2 - dir * head).toFixed(1)},${(y + hw).toFixed(1)}Z"/>`;
  }

  // What the unmoving layers were last drawn for: they change with the model, the stage size and the impact only.
  const drawnFor = {};

  function renderScene(state) {
    lastState = state;
    const fresh = drawnFor.model !== model || drawnFor.w !== stageW || drawnFor.h !== stageH || drawnFor.collided !== state.collided;
    Object.assign(drawnFor, { model, w: stageW, h: stageH, collided: state.collided });
    const compact = stageW < 520;

    // Exact radii matching collisionCartSize so discs touch tangentially at x1 === x2
    const s1 = collisionCartSize(params.mass1, stageW);
    const s2 = collisionCartSize(params.mass2, stageW);
    const r1 = s1.width / 2;
    const r2 = s2.width / 2;
    const maxR = Math.max(r1, r2);
    const mapper = createWorldMapper(bounds, stageW, s1.width, s2.width);
    const x1Edge = mapper.toPx(state.x1);
    const x2Edge = mapper.toPx(state.x2);
    const cx1 = x1Edge - r1;
    const cx2 = x2Edge + r2;

    // Top-down air table geometry (upper ~60% of stage)
    const tableX = compact ? 10 : 14;
    const tableY = 12;
    const tableW = Math.max(120, stageW - tableX * 2);
    const tableH = Math.max(210, Math.round(stageH * 0.56));
    const tableBot = tableY + tableH;
    const rimW = 7;
    const plateX = tableX + rimW;
    const plateY = tableY + rimW;
    const plateW = tableW - rimW * 2;
    const plateH = tableH - rimW * 2;
    const rulerY = tableBot - rimW - 22;
    const tableCy = Math.round(plateY + (rulerY - plateY) * 0.54);

    // Align transparent circular handles 1:1 over the two pucks
    bodyOne.style.setProperty('--px', `${cx1.toFixed(1)}px`);

    bodyTwo.style.setProperty('--px', `${cx2.toFixed(1)}px`);

    // Initial-separation dimension line & calm circular grip near top of plate
    const initX1 = mapper.toPx(0);
    const initX2 = mapper.toPx(params.separation);
    const sepY = plateY + 20;
    const sepMidX = Math.max(plateX + 36, Math.min(plateX + plateW - 36, (initX1 + initX2) / 2));
    const moving = [];

    puckOne.setAttribute('transform', `translate(${cx1.toFixed(1)} ${tableCy})`);
    puckTwo.setAttribute('transform', `translate(${cx2.toFixed(1)} ${tableCy})`);

    // 2. Faint equal-time strobe rings showing approach and separation
    const strobe = computeCollisionStrobe(model, state.time, 8);
    const totalMarks = Math.max(1, strobe.marks.length);
    const rings = [];
    for (let i = 0; i < strobe.marks.length; i++) {
      const m = strobe.marks[i];
      const op = (0.14 + 0.34 * (i + 1) / totalMarks).toFixed(2);
      const gx1 = mapper.toPx(m.x1) - r1;
      const gx2 = mapper.toPx(m.x2) + r2;
      rings.push(`<circle class="mom-strobe-ring c1" cx="${gx1.toFixed(1)}" cy="${tableCy}" r="${r1.toFixed(1)}" opacity="${op}"/>`);
      rings.push(`<circle class="mom-strobe-ring c2" cx="${gx2.toFixed(1)}" cy="${tableCy}" r="${r2.toFixed(1)}" opacity="${op}"/>`);
      rings.push(`<circle class="mom-strobe-dot c1" cx="${gx1.toFixed(1)}" cy="${tableCy}" r="2.2" opacity="${op}"/>`);
      rings.push(`<circle class="mom-strobe-dot c2" cx="${gx2.toFixed(1)}" cy="${tableCy}" r="2.2" opacity="${op}"/>`);
    }

    setMarkup(strobeLayer, rings.join(''));

    // 7. Velocity arrows starting at exact puck centres; v₁ label above, v₂ label below (never collide)
    const maxVelPx = Math.min(126, stageW * 0.22);
    const velPx = v => {
      if (Math.abs(v) < 1e-9) return 0;
      return Math.sign(v) * Math.max(18, Math.min(maxVelPx, Math.abs(v) * (stageW * 0.14 / 12)));
    };
    // After the impact the starting velocities stay as thin dashed references above the solid arrows.
    if (state.collided) {
      for (const [cx, v] of [[cx1, params.velocity1], [cx2, params.velocity2]]) {
        const end = Math.max(plateX + 10, Math.min(plateX + plateW - 10, cx + velPx(v)));
        if (Math.abs(end - cx) >= 2) moving.push(`<g class="mom-vel-before">${horizontalArrow(cx, end, tableCy - 12, 'mom-vel-line', 'mom-vel-head', { headSize: 7 })}</g>`);
      }
    }
    const drawVel = (cx, v, subLabel, labelY) => {
      const dx = velPx(v);
      const endX = Math.max(plateX + 10, Math.min(plateX + plateW - 10, cx + dx));
      if (Math.abs(dx) >= 2) {
        moving.push(horizontalArrow(cx, endX, tableCy, 'mom-vel-line', 'mom-vel-head', { halo: true, headSize: 10 }));
        moving.push(`<circle class="mom-vel-pivot" cx="${cx.toFixed(1)}" cy="${tableCy}" r="3.2"/>`);
      }
      const txt = Math.abs(v) < 1e-9
        ? `${sym('v', subLabel)} = 0`
        : `${sym('v', subLabel)} = ${signedFormat(v, compact ? 1 : 2)} m/s`;
      const tx = Math.max(plateX + 54, Math.min(plateX + plateW - 54, Math.abs(dx) >= 2 ? (cx + endX) / 2 : cx));
      moving.push(`<text class="mom-vel-text" x="${tx.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle">${txt}</text>`);
    };
    const v1LabelY = Math.max(sepY + 22, tableCy - maxR - 11);
    const v2LabelY = Math.min(rulerY - 8, tableCy + maxR + 18);
    drawVel(cx1, state.v1, '1', v1LabelY);
    drawVel(cx2, state.v2, '2', v2LabelY);

    setMarkup(vectorLayer, moving.join(''));
    if (!fresh) return;

    const outcome = momentumBalance(model);
    stage.dataset.momentumCheck = Math.abs(outcome.drift) < 1e-6 ? 'Bảo toàn động lượng' : 'Kiểm tra mô hình';
    for (const [body, r, mass] of [[bodyOne, r1, params.mass1], [bodyTwo, r2, params.mass2]]) {
      body.style.setProperty('--py', `${tableCy.toFixed(1)}px`);
      body.style.setProperty('--pd', `${(r * 2).toFixed(1)}px`);
      body.querySelector('.cart-mass').textContent = `${format(mass)} kg`;
    }
    sepHandle.style.setProperty('--sx', `${sepMidX.toFixed(1)}px`);
    sepHandle.style.setProperty('--sy', `${sepY.toFixed(1)}px`);
    sepHandle.setAttribute('aria-valuenow', String(params.separation));
    sepHandle.title = `Khoảng cách ban đầu ${format(params.separation, 1)} m`;
    setMarkup(puckOne, puckMarkup(r1, params.mass1, '1', 'puck-teal'));
    setMarkup(puckTwo, puckMarkup(r2, params.mass2, '2', 'puck-orange'));
    const svgParts = [];

    const tableParts = [];
    // 1. Air table: dark metal rim, corner screws, pale perforated plate, horizontal centerline
    tableParts.push(`<rect class="mom-rim" x="${tableX}" y="${tableY}" width="${tableW.toFixed(1)}" height="${tableH}" rx="6"/>`);
    tableParts.push(`<rect class="mom-plate" x="${plateX}" y="${plateY}" width="${plateW.toFixed(1)}" height="${plateH}" rx="3"/>`);
    tableParts.push(`<rect x="${plateX}" y="${plateY}" width="${plateW.toFixed(1)}" height="${plateH}" rx="3" fill="url(#mom-air-holes)"/>`);
    for (const sx of [tableX + 3.5, tableX + tableW - 3.5]) {
      for (const sy of [tableY + 3.5, tableBot - 3.5]) {
        tableParts.push(`<circle class="mom-screw" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="1.8"/>`);
      }
    }
    tableParts.push(`<line class="mom-axis" x1="${(plateX + 8).toFixed(1)}" x2="${(plateX + plateW - 8).toFixed(1)}" y1="${tableCy}" y2="${tableCy}"/>`);

    setMarkup(tableLayer, tableParts.join(''));

    const impactParts = [];
    // 3. Impact line & subtle ring at collision coordinate
    if (model.approaching && model.collisionTime !== null) {
      const impactX = mapper.toPx(model.at(model.collisionTime).x1);
      if (impactX >= plateX + 6 && impactX <= plateX + plateW - 6) {
        impactParts.push(`<line class="mom-impact-line" x1="${impactX.toFixed(1)}" x2="${impactX.toFixed(1)}" y1="${(plateY + 4).toFixed(1)}" y2="${rulerY}"/>`);
        impactParts.push(`<polygon class="mom-impact-diamond" points="${impactX.toFixed(1)},${(rulerY - 5).toFixed(1)} ${(impactX + 4).toFixed(1)},${rulerY} ${impactX.toFixed(1)},${(rulerY + 5).toFixed(1)} ${(impactX - 4).toFixed(1)},${rulerY}"/>`);
        if (state.collided) {
          impactParts.push(`<circle class="mom-impact-ring" cx="${impactX.toFixed(1)}" cy="${tableCy}" r="14"/>`);
        }
      }
    }
    setMarkup(impactLayer, impactParts.join(''));

    // 5. Initial-separation dimension line and readout beside the grip
    const sepLeft = Math.max(plateX + 10, Math.min(initX1, initX2));
    const sepRight = Math.min(plateX + plateW - 10, Math.max(initX1, initX2));
    if (sepRight - sepLeft > 24) {
      svgParts.push(`<line class="mom-sep-line" x1="${sepLeft.toFixed(1)}" x2="${sepRight.toFixed(1)}" y1="${sepY}" y2="${sepY}"/>`);
      svgParts.push(`<line class="mom-sep-tick" x1="${sepLeft.toFixed(1)}" x2="${sepLeft.toFixed(1)}" y1="${sepY - 5}" y2="${sepY + 5}"/>`);
      svgParts.push(`<line class="mom-sep-tick" x1="${sepRight.toFixed(1)}" x2="${sepRight.toFixed(1)}" y1="${sepY - 5}" y2="${sepY + 5}"/>`);
    }
    const sepTxtRight = sepMidX + 16 + 64 < plateX + plateW - 8;
    svgParts.push(`<text class="mom-sep-text" x="${(sepTxtRight ? sepMidX + 16 : sepMidX - 16).toFixed(1)}" y="${(sepY + 4).toFixed(1)}" text-anchor="${sepTxtRight ? 'start' : 'end'}">${sym('d')} = ${format(params.separation, 1)} m</text>`);

    // 6. Calibrated metre ruler engraved along the bottom of the air plate
    const ruler = computeRulerTicks(bounds, mapper, stageW);
    svgParts.push(`<line class="mom-ruler-line" x1="${(plateX + 10).toFixed(1)}" x2="${(plateX + plateW - 10).toFixed(1)}" y1="${rulerY}" y2="${rulerY}"/>`);
    const labelChars = Math.max(2, ...ruler.ticks.map(t => t.major ? t.value.toLocaleString('vi-VN').replace(/\./g, '\u00a0').length : 0));
    const labelEvery = rulerLabelEvery(mapper.toPx(ruler.step) - mapper.toPx(0), labelChars);
    for (const tick of ruler.ticks) {
      if (tick.x < plateX + 12 || tick.x > plateX + plateW - 12) continue;
      svgParts.push(`<line class="mom-ruler-tick${tick.major ? '' : ' minor'}" x1="${tick.x.toFixed(1)}" x2="${tick.x.toFixed(1)}" y1="${rulerY}" y2="${rulerY + (tick.major ? 6 : 3.5)}"/>`);
      if (tick.major && Math.round(tick.value / ruler.step) % labelEvery === 0) {
        svgParts.push(`<text class="mom-ruler-text" x="${tick.x.toFixed(1)}" y="${rulerY + 17}" text-anchor="middle">${tick.value.toLocaleString('vi-VN').replace(/\./g, '\u00a0')}</text>`);
      }
    }
    svgParts.push(`<text class="mom-ruler-text" x="${(plateX + plateW - 10).toFixed(1)}" y="${rulerY + 17}" text-anchor="end">m</text>`);

    // 8. THE STAR BELOW THE TABLE: Head-to-tail momentum arrows p₁ + p₂ = Σp, "Trước" & "Sau", shared scale, aligned left, no cards
    const momTop = tableBot + 14;
    const momH = Math.max(126, stageH - momTop - 10);
    const headY = momTop + 12;
    const axisTop = headY + 24;
    const row1Y = axisTop + Math.round((momH - 42) * 0.32);
    const row2Y = axisTop + Math.round((momH - 42) * 0.84);

    const eLabel = params.restitution >= 0.999
      ? 'e = 1 · đàn hồi'
      : params.restitution <= 0.001
        ? 'e = 0 · va chạm mềm'
        : `e = ${format(params.restitution)} · không đàn hồi`;
    svgParts.push(`<text class="mom-ledger-head" x="${tableX}" y="${headY}">Động lượng: <tspan class="is-p1">${sym('p', '1')}</tspan> + <tspan class="is-p2">${sym('p', '2')}</tspan> = <tspan class="is-tot">Σ${sym('p')}</tspan></text>`);
    svgParts.push(`<text class="mom-e-note" x="${(stageW - tableX).toFixed(1)}" y="${headY}" text-anchor="end">${compact ? `e = ${format(params.restitution)}` : eLabel}</text>`);

    const p1B = params.mass1 * params.velocity1;
    const p2B = params.mass2 * params.velocity2;
    const pTotB = p1B + p2B;
    const p1A = params.mass1 * model.velocity1After;
    const p2A = params.mass2 * model.velocity2After;
    const pTotA = p1A + p2A;

    const plotL = tableX + (compact ? 48 : 60);
    const plotR = stageW - tableX - (compact ? 74 : 114);
    const minP = Math.min(0, p1B, pTotB, p1A, pTotA);
    const maxP = Math.max(0, p1B, pTotB, p1A, pTotA);
    const spanP = maxP - minP;
    const lo = spanP < 1e-6 ? -10 : (minP >= 0 ? 0 : minP - spanP * 0.08);
    const hi = spanP < 1e-6 ? 10 : (maxP <= 0 ? 0 : maxP + spanP * 0.08);
    const toMomX = p => plotL + ((p - lo) / Math.max(1e-6, hi - lo)) * Math.max(60, plotR - plotL);

    const xZero = toMomX(0);
    const xTotal = toMomX(pTotB);

    // Shared zero axis and shared conservation line
    svgParts.push(`<line class="mom-zero-line" x1="${xZero.toFixed(1)}" x2="${xZero.toFixed(1)}" y1="${axisTop}" y2="${(row2Y + 14).toFixed(1)}"/>`);
    svgParts.push(`<line class="mom-total-line" x1="${xTotal.toFixed(1)}" x2="${xTotal.toFixed(1)}" y1="${axisTop}" y2="${(row2Y + 14).toFixed(1)}"/>`);
    if (Math.abs(xTotal - xZero) < 28) {
      svgParts.push(`<text class="mom-axis-lbl is-tot" x="${xTotal.toFixed(1)}" y="${axisTop - 4}" text-anchor="middle">0 · Σ${sym('p')}</text>`);
    } else {
      svgParts.push(`<text class="mom-axis-lbl" x="${xZero.toFixed(1)}" y="${axisTop - 4}" text-anchor="middle">0</text>`);
      svgParts.push(`<text class="mom-axis-lbl is-tot" x="${xTotal.toFixed(1)}" y="${axisTop - 4}" text-anchor="middle">Σ${sym('p')}</text>`);
    }

    const drawMomentumRow = (ry, title, active, p1, p2, tot, prime) => {
      svgParts.push(`<text class="mom-row-title${active ? ' is-active' : ''}" x="${tableX}" y="${(ry + 4).toFixed(1)}">${title}</text>`);
      svgParts.push(`<line class="mom-row-base" x1="${plotL.toFixed(1)}" x2="${plotR.toFixed(1)}" y1="${ry}" y2="${ry}"/>`);
      const x1 = toMomX(p1);
      const xEnd = toMomX(tot);
      const opposing = p1 * p2 < -1e-6;
      const y1 = opposing ? ry - 6 : ry;
      const y2 = opposing ? ry + 6 : ry;

      if (Math.abs(x1 - xZero) >= 2) {
        svgParts.push(horizontalArrow(xZero, x1, y1, 'mom-arr p1', 'mom-arr-head p1', { headSize: 8.5 }));
        if (Math.abs(x1 - xZero) >= 26) {
          svgParts.push(`<text class="mom-arr-lbl p1" x="${((xZero + x1) / 2).toFixed(1)}" y="${(y1 - 6).toFixed(1)}" text-anchor="middle">${sym(prime ? 'p′' : 'p', '1')}</text>`);
        }
      }
      if (opposing) {
        svgParts.push(`<line class="mom-conn" x1="${x1.toFixed(1)}" x2="${x1.toFixed(1)}" y1="${y1}" y2="${y2}"/>`);
      }
      if (Math.abs(xEnd - x1) >= 2) {
        svgParts.push(horizontalArrow(x1, xEnd, y2, 'mom-arr p2', 'mom-arr-head p2', { headSize: 8.5 }));
        if (Math.abs(xEnd - x1) >= 26) {
          const p2LblY = opposing ? y2 + 14 : y2 - 6;
          svgParts.push(`<text class="mom-arr-lbl p2" x="${((x1 + xEnd) / 2).toFixed(1)}" y="${p2LblY.toFixed(1)}" text-anchor="middle">${sym(prime ? 'p′' : 'p', '2')}</text>`);
        }
      }
      svgParts.push(`<circle class="mom-needle-dot" cx="${xEnd.toFixed(1)}" cy="${ry}" r="4"/>`);
      const totTxt = compact
        ? `${signedFormat(tot, Math.abs(tot) >= 100 ? 0 : 1)}`
        : `${signedFormat(tot, Math.abs(tot) >= 100 ? 0 : 1)} kg·m/s`;
      svgParts.push(`<text class="mom-row-tot" x="${(stageW - tableX).toFixed(1)}" y="${(ry + 4).toFixed(1)}" text-anchor="end">${totTxt}</text>`);
    };

    drawMomentumRow(row1Y, 'Trước', !state.collided, p1B, p2B, pTotB, false);
    drawMomentumRow(row2Y, 'Sau', Boolean(state.collided), p1A, p2A, pTotA, true);

    setMarkup(fixedLayer, svgParts.join(''));

    const final = model.at(model.duration);
    $('[data-collision-balance="momentum-before"]').textContent = `${format(model.momentumBefore)} kg·m/s`;
    $('[data-collision-balance="momentum-after"]').textContent = `${format(final.momentum)} kg·m/s`;
    $('[data-collision-balance="energy-before"]').textContent = `${format(model.kineticBefore)} J`;
    $('[data-collision-balance="energy-after"]').textContent = `${format(final.kineticEnergy)} J`;
    $('#scene-caption').textContent = state.collided
      ? `Đã va chạm · Σp trước = ${format(model.momentumBefore)} kg·m/s · Σp sau = ${format(state.momentum)} kg·m/s`
      : model.approaching
        ? 'Hai đĩa đang tiến lại gần nhau · kéo đĩa để chỉnh vận tốc đầu'
        : 'Hai đĩa không tiến lại gần nhau với vận tốc hiện tại';
  }

  const energyRef = { model: null, value: 1 };
  function frame(time) {
    const state = model.at(time);
    graphs.forEach(graph => graph.update(time));
    write($('#mechanics-time'), `t = ${format(state.time)} s`);
    write($('#duration-label'), `/ ${format(model.duration)} s`);
    scrubber.value = String((state.time / Math.max(model.duration, 1e-9)) * 1000);
    scrubber.setAttribute('aria-valuetext', `${format(state.time)} giây`);
    write(play, timeline.state.get().playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy'));
    valueElements.forEach(element => {
      const value = state[element.dataset.readout];
      write(element, Number.isFinite(value) ? format(value) : '—');
    });
    renderScene(state);
    write($('#stage-left-status'), state.collided ? 'Sau va chạm' : 'Trước va chạm');
    write($('#stage-right-status'), `Σp = ${format(state.momentum)} kg·m/s`);
    const ek = Math.max(0, state.kineticEnergy || 0);
    const beforeEk = Math.max(0, model.kineticBefore || 0);
    if (energyRef.model !== model) {
      energyRef.model = model;
      energyRef.value = Math.max(1e-9, ...model.sample(120).map(s => Math.max(Math.max(0, s.kineticEnergy || 0), beforeEk)));
    }
    $('#energy-one').value = 100 * ek / energyRef.value;
    $('#energy-two').value = 100 * beforeEk / energyRef.value;
    write($('#energy-label-one'), `Động năng: ${format(ek)} J`);
    write($('#energy-label-two'), `Động năng trước: ${format(beforeEk)} J`);
    write($('#model-note'), config.explain(model));
  }

  function apply(next) {
    try {
      model = config.create(next);
      bounds = computeCollisionBounds(model);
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

  // Direct manipulation handles: body-one (v1), body-two (v2), separation handle (separation)
  const gestureKeys = { 'body-one': 'velocity1', 'body-two': 'velocity2', 'collision-separation-handle': 'separation' };
  let grabbed = null;
  for (const [nodeId, key] of Object.entries(gestureKeys)) {
    const node = $(`#${nodeId}`);
    const definition = config.parameters.find(p => p.key === key);
    if (!node || !definition) continue;
    node.setAttribute('aria-valuemin', String(definition.min));
    node.setAttribute('aria-valuemax', String(definition.max));
    node.setAttribute('aria-valuenow', String(params[key]));
    node.title = `Kéo để đổi ${definition.label.toLowerCase()}`;
    const updateFromPoint = event => {
      const value = key.startsWith('velocity')
        ? velocityFromDrag(event.clientX - grabbed.startX, grabbed.width, grabbed.value, definition)
        : parameterFromDragDelta(event.clientX - grabbed.startX, grabbed.width, grabbed.value, definition);
      apply({ ...params, [key]: value });
      node.setAttribute('aria-valuenow', String(params[key]));
      node.setAttribute('aria-valuetext', `${format(params[key])} ${definition.unit}`);
    };
    node.addEventListener('pointerdown', event => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      if (grabbed !== null) return;
      event.stopPropagation();
      event.preventDefault();
      timeline.pause();
      grabbed = { id: event.pointerId, key, startX: event.clientX, value: params[key], width: stage.getBoundingClientRect().width };
      node.classList.add('is-grabbed');
      node.setPointerCapture?.(event.pointerId);
    }, { signal: abort.signal });
    node.addEventListener('pointermove', event => {
      if (grabbed?.id === event.pointerId && grabbed.key === key) updateFromPoint(event);
    }, { signal: abort.signal });
    const release = (event, run) => {
      if (grabbed?.id !== event.pointerId || grabbed.key !== key) return;
      grabbed = null;
      node.classList.remove('is-grabbed');
      persist();
      if (run && model.approaching) timeline.play();
    };
    node.addEventListener('pointerup', event => release(event, true), { signal: abort.signal });
    node.addEventListener('pointercancel', event => release(event, false), { signal: abort.signal });
    node.addEventListener('lostpointercapture', event => release(event, false), { signal: abort.signal });
    node.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.stopPropagation();
      event.preventDefault();
      timeline.pause();
      const val = event.key === 'Home' ? definition.min : event.key === 'End' ? definition.max
        : params[key] + (event.key === 'ArrowRight' ? 1 : -1) * definition.step;
      const next = quantizeParameter((val - definition.min) / (definition.max - definition.min), definition);
      apply({ ...params, [key]: next });
      node.setAttribute('aria-valuenow', String(params[key]));
      persist();
    }, { signal: abort.signal });
  }

  const examples = {
    elastic: { restitution: 1 },
    inelastic: { restitution: 0 },
    headon: { velocity1: 4, velocity2: -3, separation: 6 }
  };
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
