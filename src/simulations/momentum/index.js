import '../../styles/mechanics.css';
import '../simulation-first-half.css';
import './momentum.css';
import '../../styles/sim-scenes-b.css';
import { COLLISION_DEFAULTS, createCollision } from '../../core/momentum.js';
import { format, rulerLabelEvery } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { setMarkupParts } from '../../engines/svg.js';
import { GraphRenderer } from '../../engines/graph.js';
import { normalizePointerX, quantizeParameter } from '../../core/direct-manipulation.js';
import { velocityFromDrag, parameterFromDragDelta, momentumBalance } from '../../core/hands-on-mechanics.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import {
  collisionCartSize,
  computeCollisionBounds,
  createWorldMapper,
  computeRulerTicks,
  computeCollisionStrobe,
  computeMomentumComparison
} from './scene-layout.js';

const NS = 'http://www.w3.org/2000/svg';

const config = {
  id: 'momentum-collision',
  title: 'Động lượng và va chạm',
  subtitle: 'Quan sát va chạm một chiều và so sánh động lượng, động năng trước và sau va chạm.',
  grade: 10,
  kind: 'collision',
  sceneLabel: 'VA CHẠM MỘT CHIỀU',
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
    ? `Va chạm tại t = ${Number(model.collisionTime.toFixed(2)).toLocaleString('vi-VN')} s. Động lượng được bảo toàn; động năng chỉ bảo toàn khi e = 1.`
    : 'Hai vật không tiến lại gần nhau với các vận tốc hiện tại nên không xảy ra va chạm trong mô phỏng.',
  assumptions: [
    'Va chạm thẳng một chiều, thời gian va chạm coi như tức thời.',
    'Hệ kín theo phương chuyển động nên tổng động lượng được bảo toàn.',
    'Hệ số đàn hồi e nằm từ 0 (mềm) đến 1 (đàn hồi hoàn toàn).'
  ]
};

function signedFormat(v) {
  const clean = Math.abs(v) < 1e-9 ? 0 : v;
  return `${clean > 0 ? '+' : ''}${format(clean)}`;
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
    <div class="page-heading"><div><p class="eyebrow">CƠ HỌC · LỚP ${config.grade}</p><h1>${config.title}</h1><p>${config.subtitle}</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
    <div class="mechanics-layout physics-first-layout">
      <section class="mechanics-workbench">
        <div class="mechanics-viewport physics-first-panel">
          <div class="mechanics-viewport-top"><span class="tag">${config.sceneLabel}</span><strong id="mechanics-time">t = 0 s</strong></div>
          <div class="mechanics-scene mechanics-scene--collision physics-stage" tabindex="0" role="group" aria-label="${config.sceneLabel}. Chạm vùng trống để tua thời gian, dùng phím trái phải hoặc thước thời gian bên dưới.">
            <div class="mechanics-stage-hud" aria-hidden="true"><span id="stage-left-status">TRƯỚC VA CHẠM</span><span id="stage-right-status">p = 0 kg·m/s</span></div>
            <svg class="scene-env-svg" id="momentum-env-svg" aria-hidden="true"></svg>
            <div class="collision-track">
              <span class="collision-separation-handle scene-grabbable" id="collision-separation-handle" tabindex="0" role="slider" aria-label="Kéo để đặt khoảng cách ban đầu">↔ khoảng cách</span>
              <span class="collision-block collision-block--one scene-grabbable" id="body-one" tabindex="0" role="slider" aria-label="Kéo để đặt vận tốc đầu xe số 1"><span class="cart-tag">Xe 1</span><span class="cart-mass">m₁</span></span>
              <span class="collision-block collision-block--two scene-grabbable" id="body-two" tabindex="0" role="slider" aria-label="Kéo để đặt vận tốc đầu xe số 2"><span class="cart-tag">Xe 2</span><span class="cart-mass">m₂</span></span>
              <span class="collision-floor"></span>
            </div>
            <svg class="momentum-svg" id="momentum-svg" aria-hidden="true" data-pve-layer="vectors"></svg>
            <p id="scene-caption" role="status"></p>
          </div>
          <div class="mechanics-quick physics-first-quick" role="group" aria-label="Tình huống thử nhanh">
            <button type="button" class="button secondary" data-mech-example="elastic">Đàn hồi hoàn toàn</button>
            <button type="button" class="button secondary" data-mech-example="inelastic">Dính vào nhau</button>
            <button type="button" class="button secondary" data-mech-example="headon">Đối đầu</button>
          </div>
          <div class="mechanics-visual-key" aria-hidden="true"><span><i></i> Vật mô phỏng</span><span><i></i> Kéo xe để đổi vận tốc đầu</span><span>Hoạt nghiệm Δt đều nhau</span></div>
          <p class="scene-gesture-hint" id="mechanics-gesture-hint">Kéo xe để điều chỉnh vận tốc xuất phát. Hai xe chỉ va chạm khi đang tiến lại gần nhau. Dùng phím ← → khi chọn vật; chạm nền để tua thời gian.</p>
          <div class="mechanics-controls">
            <div class="mechanics-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
            <label class="timeline-label" for="scrubber">Thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Thời điểm trong mô phỏng">
          </div>
          <div class="mechanics-energy-bars" id="mechanics-energy-bars"><div class="energy-item"><span id="energy-label-one">ĐỘNG NĂNG</span><progress id="energy-one" value="0" max="100"></progress></div><div class="energy-item"><span id="energy-label-two">ĐỘNG NĂNG TRƯỚC</span><progress id="energy-two" value="0" max="100"></progress></div></div>
          <div class="collision-balance" role="group" aria-label="So sánh trước và sau va chạm"><div><span>Động lượng trước</span><strong data-collision-balance="momentum-before"></strong></div><div><span>Động lượng sau</span><strong data-collision-balance="momentum-after"></strong></div><div><span>Động năng trước</span><strong data-collision-balance="energy-before"></strong></div><div><span>Động năng sau</span><strong data-collision-balance="energy-after"></strong></div></div>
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
  const envSvg = $('#momentum-env-svg');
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

  let stageW = 680;
  let stageH = 430;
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

  function renderPanelMarkup(panel, compact) {
    const parts = [
      `<rect class="mom-card${panel.active ? ' is-active' : ''}" x="${panel.x.toFixed(1)}" y="${panel.y.toFixed(1)}" width="${panel.width.toFixed(1)}" height="${panel.height.toFixed(1)}" rx="9"/>`,
      `<text class="mom-card-title${panel.active ? ' is-active' : ''}" x="${(panel.x + 10).toFixed(1)}" y="${(panel.y + 17).toFixed(1)}">${panel.title}</text>`,
      `<line class="mom-zero" x1="${panel.zeroX.toFixed(1)}" x2="${panel.zeroX.toFixed(1)}" y1="${(panel.y + 24).toFixed(1)}" y2="${(panel.y + panel.height - 8).toFixed(1)}"/>`
    ];
    const minLeft = panel.x + (compact ? 28 : 40);
    for (const row of panel.rows) {
      const len = Math.abs(row.signedPx);
      const dir = row.signedPx >= 0 ? 1 : -1;
      parts.push(`<text class="mom-row-label ${row.cls}" x="${(panel.x + 10).toFixed(1)}" y="${(row.y + 4).toFixed(1)}">${row.label}</text>`);
      if (len > 1.5) {
        const head = Math.min(8, len * 0.45);
        const lineEnd = row.endX - dir * head * 0.7;
        parts.push(`<line class="mom-bar ${row.cls}" x1="${row.zeroX.toFixed(1)}" y1="${row.y.toFixed(1)}" x2="${lineEnd.toFixed(1)}" y2="${row.y.toFixed(1)}"/>`);
        parts.push(`<path class="mom-head ${row.cls}" d="M${row.endX.toFixed(1)},${row.y.toFixed(1)} L${(row.endX - dir * head).toFixed(1)},${(row.y - 4.5).toFixed(1)} L${(row.endX - dir * head).toFixed(1)},${(row.y + 4.5).toFixed(1)}Z"/>`);
      }
      const valText = compact ? (Math.abs(row.value) >= 1000 ? `${row.value > 0 ? '+' : ''}${format(row.value, 0)}` : signedFormat(row.value)) : `${signedFormat(row.value)} kg·m/s`;
      const estW = valText.length * 5.6;
      const onRight = dir >= 0;
      const anchorX = onRight
        ? Math.min(panel.x + panel.width - 6, Math.max(row.endX + 6, row.zeroX + 8))
        : Math.max(minLeft, Math.min(row.endX - 6, row.zeroX - 8));
      const needsFlip = onRight
        ? anchorX + estW > panel.x + panel.width - 4
        : anchorX - estW < minLeft;
      let finalX = needsFlip ? (onRight ? row.zeroX - 6 : row.zeroX + 6) : anchorX;
      let anchor = needsFlip ? (onRight ? 'end' : 'start') : (onRight ? 'start' : 'end');
      if (anchor === 'end' && finalX - estW < minLeft) {
        finalX = minLeft;
        anchor = 'start';
      }
      parts.push(`<text class="mom-row-value ${row.cls}" x="${finalX.toFixed(1)}" y="${(row.y + 4).toFixed(1)}" text-anchor="${anchor}">${valText}</text>`);
    }
    return parts.join('');
  }

  function renderVelocityArrow(cx, y, v, maxPx, cls, label) {
    const absV = Math.abs(v);
    if (absV < 1e-9) {
      return `<text class="mom-vel-text ${cls}" x="${cx.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${label} = 0</text>`;
    }
    const dir = v > 0 ? 1 : -1;
    const len = Math.max(16, Math.min(maxPx, absV * (stageW * 0.14 / 12)));
    const ex = cx + dir * len;
    const head = Math.min(10, len * 0.42);
    const txt = `${label} = ${signedFormat(v)} m/s`;
    const estW = txt.length * 6.8;
    const fitsOut = dir > 0 ? ex + 6 + estW < stageW - 8 : ex - 6 - estW > 8;
    const tx = fitsOut ? ex + dir * 7 : Math.max(estW / 2 + 8, Math.min(stageW - estW / 2 - 8, (cx + ex) / 2));
    const ty = fitsOut ? y + 4 : y - 9;
    const anchor = fitsOut ? (dir > 0 ? 'start' : 'end') : 'middle';
    return `<line class="mom-vel-line ${cls}" x1="${cx.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(ex - dir * head * 0.7).toFixed(1)}" y2="${y.toFixed(1)}"/>`
      + `<path class="mom-vel-head ${cls}" d="M${ex.toFixed(1)},${y.toFixed(1)} L${(ex - dir * head).toFixed(1)},${(y - 4.8).toFixed(1)} L${(ex - dir * head).toFixed(1)},${(y + 4.8).toFixed(1)}Z"/>`
      + `<text class="mom-vel-text ${cls}" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${anchor}">${txt}</text>`;
  }

  function renderScene(state) {
    lastState = state;
    const outcome = momentumBalance(model);
    stage.dataset.momentumCheck = Math.abs(outcome.drift) < 1e-6 ? 'Bảo toàn động lượng' : 'Kiểm tra mô hình';

    const s1 = collisionCartSize(params.mass1, stageW);
    const s2 = collisionCartSize(params.mass2, stageW);
    const mapper = createWorldMapper(bounds, stageW, s1.width, s2.width);
    const x1Px = mapper.toPx(state.x1);
    const x2Px = mapper.toPx(state.x2);

    bodyOne.style.width = `${s1.width}px`;
    bodyOne.style.height = `${s1.height}px`;
    bodyOne.style.left = `${x1Px.toFixed(1)}px`;
    bodyOne.querySelector('.cart-mass').textContent = `${format(params.mass1)} kg`;
    bodyOne.dataset.speed = `v₁ ${format(state.v1)} m/s`;

    bodyTwo.style.width = `${s2.width}px`;
    bodyTwo.style.height = `${s2.height}px`;
    bodyTwo.style.left = `${x2Px.toFixed(1)}px`;
    bodyTwo.querySelector('.cart-mass').textContent = `${format(params.mass2)} kg`;
    bodyTwo.dataset.speed = `v₂ ${format(state.v2)} m/s`;

    const sepX = Math.max(64, Math.min(stageW - 64, stageW * (0.18 + ((params.separation - 2) / 10) * 0.64)));
    sepHandle.style.left = `${sepX.toFixed(1)}px`;
    sepHandle.style.top = `${stageW < 540 ? 152 : 155}px`;
    sepHandle.textContent = `↔ d = ${format(params.separation, 1)} m`;
    sepHandle.setAttribute('aria-valuenow', String(params.separation));

    const cartBottom = stageH - 84;
    const railTop = stageH - 81;
    const railH = 18;
    const rulerY = railTop + railH + 8;
    const maxCartH = Math.max(s1.height, s2.height);

    const envParts = [];
    const svgParts = [];

    // 0. Perforated triangular air track, levelling feet, two optical photogates & strobe ghosts (behind gliders)
    const trackLeft = 10;
    const trackRight = stageW - 10;
    const trackW = Math.max(80, trackRight - trackLeft);
    // Support feet under the extruded triangular air rail
    envParts.push(`<rect class="mom-air-foot" x="${(trackLeft + 18).toFixed(1)}" y="${(railTop + railH).toFixed(1)}" width="16" height="7" rx="2"/>`);
    envParts.push(`<rect class="mom-air-foot" x="${(trackRight - 34).toFixed(1)}" y="${(railTop + railH).toFixed(1)}" width="16" height="7" rx="2"/>`);
    // Extruded triangular-profile anodized aluminum rail
    envParts.push(`<polygon class="mom-air-top" points="${(trackLeft + 6).toFixed(1)},${railTop.toFixed(1)} ${(trackRight - 6).toFixed(1)},${railTop.toFixed(1)} ${trackRight.toFixed(1)},${(railTop + 6).toFixed(1)} ${trackLeft.toFixed(1)},${(railTop + 6).toFixed(1)}"/>`);
    envParts.push(`<rect class="mom-air-mid" x="${trackLeft.toFixed(1)}" y="${(railTop + 6).toFixed(1)}" width="${trackW.toFixed(1)}" height="9"/>`);
    envParts.push(`<rect class="mom-air-bot" x="${trackLeft.toFixed(1)}" y="${(railTop + 15).toFixed(1)}" width="${trackW.toFixed(1)}" height="3"/>`);
    // Perforation air-jet holes along the angled triangular face
    for (let hx = trackLeft + 12; hx <= trackRight - 12; hx += 12) {
      envParts.push(`<circle class="mom-air-hole" cx="${hx.toFixed(1)}" cy="${(railTop + 10.5).toFixed(1)}" r="1.45"/>`);
    }
    // Thin air cushion lines directly beneath the two hovering gliders
    envParts.push(`<rect class="mom-air-cushion" x="${(x1Px - s1.width + 4).toFixed(1)}" y="${(cartBottom + 0.5).toFixed(1)}" width="${Math.max(10, s1.width - 8).toFixed(1)}" height="2.5" rx="1"/>`);
    envParts.push(`<rect class="mom-air-cushion" x="${(x2Px + 4).toFixed(1)}" y="${(cartBottom + 0.5).toFixed(1)}" width="${Math.max(10, s2.width - 8).toFixed(1)}" height="2.5" rx="1"/>`);

    // Two optical photogates straddling the air track (rendered behind the gliders)
    const gatePositions = [Math.round(stageW * 0.25), Math.round(stageW * 0.75)];
    const gateTop = cartBottom - maxCartH - 8;
    const gateH = Math.max(46, railTop - gateTop + 6);
    const glider1Span = [x1Px - s1.width, x1Px];
    const glider2Span = [x2Px, x2Px + s2.width];
    for (const gx of gatePositions) {
      const triggered = (gx >= glider1Span[0] && gx <= glider1Span[1]) || (gx >= glider2Span[0] && gx <= glider2Span[1]);
      envParts.push(`<rect class="mom-gate-frame" x="${(gx - 11).toFixed(1)}" y="${gateTop.toFixed(1)}" width="22" height="9" rx="2.5"/>`);
      envParts.push(`<rect class="mom-gate-frame" x="${(gx - 9).toFixed(1)}" y="${(gateTop + 8).toFixed(1)}" width="4.5" height="${(gateH - 8).toFixed(1)}" rx="1"/>`);
      envParts.push(`<rect class="mom-gate-frame" x="${(gx + 4.5).toFixed(1)}" y="${(gateTop + 8).toFixed(1)}" width="4.5" height="${(gateH - 8).toFixed(1)}" rx="1"/>`);
      envParts.push(`<line class="mom-gate-beam" x1="${gx.toFixed(1)}" y1="${(gateTop + 9).toFixed(1)}" x2="${gx.toFixed(1)}" y2="${railTop.toFixed(1)}"/>`);
      envParts.push(`<circle class="mom-gate-led${triggered ? ' is-triggered' : ''}" cx="${gx.toFixed(1)}" cy="${(gateTop + 4.5).toFixed(1)}" r="2.6"/>`);
    }

    // Stacked brass calibration ballast weights + photogate timing fins mounted atop each glider
    const drawGliderTopGear = (leftPx, w, h, mass) => {
      const topY = cartBottom - h;
      const finX = leftPx + w * 0.5;
      envParts.push(`<rect class="mom-flag-fin" x="${(finX - 2).toFixed(1)}" y="${(topY - 7).toFixed(1)}" width="4" height="7" rx="1"/>`);
      const plates = mass >= 12 ? 3 : mass >= 4 ? 2 : mass >= 1.5 ? 1 : 0;
      const pw = Math.min(28, w * 0.34);
      for (let p = 0; p < plates; p++) {
        envParts.push(`<rect class="mom-ballast" x="${(leftPx + 8).toFixed(1)}" y="${(topY - 3.5 * (p + 1)).toFixed(1)}" width="${pw.toFixed(1)}" height="3" rx="0.8"/>`);
      }
    };
    drawGliderTopGear(x1Px - s1.width, s1.width, s1.height, params.mass1);
    drawGliderTopGear(x2Px, s2.width, s2.height, params.mass2);

    // Equal-time strobe ghost outlines rendered behind the gliders
    const strobe = computeCollisionStrobe(model, state.time, 8);
    const totalMarks = Math.max(1, strobe.marks.length);
    for (let i = 0; i < strobe.marks.length; i++) {
      const m = strobe.marks[i];
      const opacity = (0.18 + 0.5 * (i + 1) / totalMarks).toFixed(2);
      const gx1 = mapper.toPx(m.x1) - s1.width;
      const gx2 = mapper.toPx(m.x2);
      envParts.push(`<rect class="mom-strobe-c1" x="${gx1.toFixed(1)}" y="${(cartBottom - s1.height).toFixed(1)}" width="${s1.width}" height="${s1.height}" rx="6" opacity="${opacity}"/>`);
      envParts.push(`<rect class="mom-strobe-c2" x="${gx2.toFixed(1)}" y="${(cartBottom - s2.height).toFixed(1)}" width="${s2.width}" height="${s2.height}" rx="6" opacity="${opacity}"/>`);
      envParts.push(`<circle class="mom-strobe-dot c1" cx="${(gx1 + s1.width / 2).toFixed(1)}" cy="${(railTop + 2).toFixed(1)}" r="2.8" opacity="${opacity}"/>`);
      envParts.push(`<circle class="mom-strobe-dot c2" cx="${(gx2 + s2.width / 2).toFixed(1)}" cy="${(railTop + 2).toFixed(1)}" r="2.8" opacity="${opacity}"/>`);
    }
    setMarkupParts(envSvg, envParts);

    // 1. Before / After momentum vector-bar comparison panels (same linear scale — the star)
    const comp = computeMomentumComparison(model, state, stageW);
    const eLabel = params.restitution >= 0.999
      ? 'e = 1 · đàn hồi'
      : params.restitution <= 0.001
        ? 'e = 0 · va chạm mềm'
        : `e = ${format(params.restitution)} · không đàn hồi`;
    svgParts.push(`<text class="mom-header-note" x="${comp.before.x.toFixed(1)}" y="28">${comp.compact ? 'ĐỘNG LƯỢNG' : 'ĐỘNG LƯỢNG TRƯỚC & SAU VA CHẠM'}</text>`);
    svgParts.push(`<text class="mom-e-badge" x="${(stageW - comp.before.x).toFixed(1)}" y="28" text-anchor="end">${comp.compact ? `e = ${format(params.restitution)} · Δt = ${format(strobe.dt)} s` : `${eLabel} · Δt = ${format(strobe.dt)} s`}</text>`);
    svgParts.push(renderPanelMarkup(comp.before, comp.compact));
    svgParts.push(renderPanelMarkup(comp.after, comp.compact));

    // 2. Facing spring bumpers (leaf-spring hoops for elastic/partial, Velcro/putty pads for e = 0)
    const noseGap = Math.max(0, x2Px - x1Px);
    const bumpY = cartBottom - Math.min(s1.height, s2.height) * 0.5;
    if (params.restitution > 0.05) {
      const bow = Math.min(7.5, Math.max(2.5, noseGap * 0.35));
      svgParts.push(`<path class="mom-bumper-spring" d="M${x1Px.toFixed(1)},${(bumpY - 10).toFixed(1)} Q${(x1Px + bow).toFixed(1)},${bumpY.toFixed(1)} ${x1Px.toFixed(1)},${(bumpY + 10).toFixed(1)}"/>`);
      svgParts.push(`<path class="mom-bumper-spring" d="M${x2Px.toFixed(1)},${(bumpY - 10).toFixed(1)} Q${(x2Px - bow).toFixed(1)},${bumpY.toFixed(1)} ${x2Px.toFixed(1)},${(bumpY + 10).toFixed(1)}"/>`);
    } else {
      svgParts.push(`<rect class="mom-bumper-putty" x="${(x1Px - 0.5).toFixed(1)}" y="${(bumpY - 9).toFixed(1)}" width="3.5" height="18" rx="1"/>`);
      svgParts.push(`<rect class="mom-bumper-putty" x="${(x2Px - 3).toFixed(1)}" y="${(bumpY - 9).toFixed(1)}" width="3.5" height="18" rx="1"/>`);
    }

    // 3. Collision point marker with label parked cleanly below the ruler so it never overlaps v₁/v₂
    if (model.approaching && model.collisionTime !== null) {
      const impactX = mapper.toPx(model.at(model.collisionTime).x1);
      svgParts.push(`<line class="mom-impact-line" x1="${impactX.toFixed(1)}" x2="${impactX.toFixed(1)}" y1="${(cartBottom - maxCartH - 4).toFixed(1)}" y2="${(railTop + railH + 4).toFixed(1)}"/>`);
      svgParts.push(`<polygon class="mom-impact-diamond" points="${impactX.toFixed(1)},${(railTop - 2).toFixed(1)} ${(impactX + 4).toFixed(1)},${(railTop + 3).toFixed(1)} ${impactX.toFixed(1)},${(railTop + 8).toFixed(1)} ${(impactX - 4).toFixed(1)},${(railTop + 3).toFixed(1)}"/>`);
      if (state.collided) {
        svgParts.push(`<circle class="mom-impact-ring" cx="${impactX.toFixed(1)}" cy="${bumpY.toFixed(1)}" r="13" opacity="0.8"/>`);
      }
      const lblX = Math.max(46, Math.min(stageW - 46, impactX));
      svgParts.push(`<text class="mom-impact-label" x="${lblX.toFixed(1)}" y="${(stageH - 8).toFixed(1)}" text-anchor="middle">${state.collided ? 'Điểm va chạm' : 'x va chạm'}</text>`);
    }

    // 4. Calibrated metre ruler directly below the air track
    const ruler = computeRulerTicks(bounds, mapper, stageW);
    svgParts.push(`<line class="mom-ruler-line" x1="16" x2="${(stageW - 16).toFixed(1)}" y1="${rulerY.toFixed(1)}" y2="${rulerY.toFixed(1)}"/>`);
    const labelChars = Math.max(3, ...ruler.ticks.map(tick => tick.major ? tick.value.toLocaleString('vi-VN').length : 0));
    const labelEvery = rulerLabelEvery(mapper.toPx(ruler.step) - mapper.toPx(0), labelChars);
    for (const tick of ruler.ticks) {
      svgParts.push(`<line class="mom-ruler-tick${tick.major ? '' : ' minor'}" x1="${tick.x.toFixed(1)}" x2="${tick.x.toFixed(1)}" y1="${rulerY.toFixed(1)}" y2="${(rulerY + (tick.major ? 9 : 4.5)).toFixed(1)}"/>`);
      if (tick.major && Math.round(tick.value / ruler.step) % labelEvery === 0) {
        const text = `${tick.value.toLocaleString('vi-VN')}${tick.value === 0 ? ' m' : ''}`;
        svgParts.push(`<text class="mom-ruler-text" x="${tick.x.toFixed(1)}" y="${(rulerY + 21).toFixed(1)}" text-anchor="middle">${text}</text>`);
      }
    }
    svgParts.push(`<text class="mom-ruler-text" x="${(stageW - 14).toFixed(1)}" y="${(rulerY + 21).toFixed(1)}" text-anchor="end">m</text>`);

    // 5. Velocity vectors on two distinct vertical lanes well below the separation handle and above gliders
    const maxVelPx = Math.min(130, stageW * 0.24);
    const lane1Y = cartBottom - maxCartH - 20;
    const lane2Y = lane1Y - 24;
    svgParts.push(renderVelocityArrow(x1Px - s1.width / 2, lane1Y, state.v1, maxVelPx, 'v1', 'v₁'));
    svgParts.push(renderVelocityArrow(x2Px + s2.width / 2, lane2Y, state.v2, maxVelPx, 'v2', 'v₂'));

    svg.innerHTML = svgParts.join('');

    const final = model.at(model.duration);
    $('[data-collision-balance="momentum-before"]').textContent = `${format(model.momentumBefore)} kg·m/s`;
    $('[data-collision-balance="momentum-after"]').textContent = `${format(final.momentum)} kg·m/s`;
    $('[data-collision-balance="energy-before"]').textContent = `${format(model.kineticBefore)} J`;
    $('[data-collision-balance="energy-after"]').textContent = `${format(final.kineticEnergy)} J`;
    $('#scene-caption').textContent = state.collided
      ? `Đã va chạm · Σp trước = ${format(model.momentumBefore)} kg·m/s · Σp sau = ${format(state.momentum)} kg·m/s`
      : model.approaching
        ? 'Hai xe đang tiến lại gần nhau · kéo xe để chỉnh vận tốc đầu'
        : 'Hai xe không tiến lại gần nhau với vận tốc hiện tại';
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
    $('#stage-left-status').textContent = state.collided ? 'SAU VA CHẠM' : 'TRƯỚC VA CHẠM';
    $('#stage-right-status').textContent = `Σp = ${format(state.momentum)} kg·m/s`;
    const ek = Math.max(0, state.kineticEnergy || 0);
    const beforeEk = Math.max(0, model.kineticBefore || 0);
    if (energyRef.model !== model) {
      energyRef.model = model;
      energyRef.value = Math.max(1e-9, ...model.sample(120).map(s => Math.max(Math.max(0, s.kineticEnergy || 0), beforeEk)));
    }
    $('#energy-one').value = 100 * ek / energyRef.value;
    $('#energy-two').value = 100 * beforeEk / energyRef.value;
    $('#energy-label-one').textContent = `ĐỘNG NĂNG: ${format(ek)} J`;
    $('#energy-label-two').textContent = `ĐỘNG NĂNG TRƯỚC: ${format(beforeEk)} J`;
    $('#model-note').textContent = config.explain(model);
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
