import '../../styles/mechanics.css';
import '../simulation-first-half.css';
import './work-energy.css';
import '../../styles/sim-scenes-b.css';
import { WORK_ENERGY_DEFAULTS, createWorkEnergyMotion } from '../../core/work-energy.js';
import { format } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { setMarkupParts } from '../../engines/svg.js';
import { GraphRenderer } from '../../engines/graph.js';
import { normalizePointerX, quantizeParameter } from '../../core/direct-manipulation.js';
import { parameterFromDragDelta } from '../../core/hands-on-mechanics.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import {
  workBlockSize,
  createWorkTrack,
  computeWorkRulerTicks,
  computeWorkStrobe,
  computeWorkEnergyBars
} from './scene-layout.js';

const sub = (base, small) => `${base}<tspan class="wk-sub" dy="3.5">${small}</tspan><tspan dy="-3.5"></tspan>`;

const config = {
  id: 'work-energy',
  title: 'Công và động năng',
  subtitle: 'Theo dõi công của lực kéo, công của ma sát và sự biến đổi động năng.',
  grade: 10,
  kind: 'work',
  sceneLabel: 'CÔNG CỦA LỰC TRÊN MẶT PHẲNG',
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
    <div class="page-heading"><div><p class="eyebrow">CƠ HỌC · LỚP ${config.grade}</p><h1>${config.title}</h1><p>${config.subtitle}</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
    <div class="mechanics-layout physics-first-layout">
      <section class="mechanics-workbench">
        <div class="mechanics-viewport physics-first-panel">
          <div class="mechanics-viewport-top"><span class="tag">${config.sceneLabel}</span><strong id="mechanics-time">t = 0 s</strong></div>
          <div class="mechanics-scene mechanics-scene--work physics-stage" tabindex="0" role="group" aria-label="${config.sceneLabel}. Chạm vùng trống để tua thời gian, dùng phím trái phải hoặc thước thời gian bên dưới.">
            <div class="mechanics-stage-hud" aria-hidden="true"><span id="stage-left-status">A hợp lực = 0 J</span><span id="stage-right-status">ΔWđ = 0 J</span></div>
            <svg class="scene-env-svg" id="work-env-svg" aria-hidden="true"></svg>
            <div class="force-track">
              <span class="force-label">Lực F</span>
              <span class="force-arrow" role="slider" aria-label="Kéo ngang để thay đổi lực tác dụng" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${params.force}" title="Kéo mũi tên để đổi lực">⟶</span>
              <span class="motion-block scene-grabbable" id="motion-block" tabindex="0" role="slider" aria-label="Kéo khối để thiết lập quãng đường khảo sát"><span class="work-mass">4 kg</span><span class="work-speed">v = 2,00 m/s</span></span>
              <span class="motion-floor"></span>
            </div>
            <svg class="work-svg" id="work-svg" aria-hidden="true" data-pve-layer="vectors"></svg>
            <p id="scene-caption" role="status"></p>
          </div>
          <div class="mechanics-quick physics-first-quick" role="group" aria-label="Tình huống thử nhanh">
            <button type="button" class="button secondary" data-mech-example="clean">Không ma sát</button>
            <button type="button" class="button secondary" data-mech-example="resist">Có ma sát</button>
            <button type="button" class="button secondary" data-mech-example="angle">Kéo chếch 30°</button>
          </div>
          <div class="mechanics-visual-key" aria-hidden="true"><span><i></i> Vật mô phỏng</span><span><i></i> Kéo vật để đổi quãng đường</span><span>Hoạt nghiệm Δt đều nhau</span></div>
          <p class="scene-gesture-hint" id="mechanics-gesture-hint">Kéo khối trên bàn để thiết lập quãng đường khảo sát; kéo mũi tên lực để đổi độ lớn F. Dùng phím ← → khi chọn vật; chạm nền để tua thời gian.</p>
          <div class="mechanics-controls">
            <div class="mechanics-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
            <label class="timeline-label" for="scrubber">Thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Thời điểm trong mô phỏng">
          </div>
          <div class="mechanics-energy-bars" id="mechanics-energy-bars"><div class="energy-item"><span id="energy-label-one">ĐỘNG NĂNG</span><progress id="energy-one" value="0" max="100"></progress></div><div class="energy-item"><span id="energy-label-two">|CÔNG TỔNG|</span><progress id="energy-two" value="0" max="100"></progress></div></div>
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
  const envSvg = $('#work-env-svg');
  const svg = $('#work-svg');
  const block = $('#motion-block');
  const forceLabel = $('.force-label');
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

  let stageW = 680;
  let stageH = 410;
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
    if (!(len > 1.5)) return '';
    const dx = Math.cos(angleRad);
    const dy = -Math.sin(angleRad);
    const ex = x + dx * len;
    const ey = y + dy * len;
    const head = Math.min(12, len * 0.42);
    const hw = head * 0.5;
    let out = `<line class="wk-vec ${cls}" x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(ex - dx * head * 0.78).toFixed(1)}" y2="${(ey - dy * head * 0.78).toFixed(1)}"/>`
      + `<path class="wk-head ${cls}" d="M${ex.toFixed(1)},${ey.toFixed(1)} L${(ex - dx * head - dy * hw).toFixed(1)},${(ey - dy * head + dx * hw).toFixed(1)} L${(ex - dx * head + dy * hw).toFixed(1)},${(ey - dy * head - dx * hw).toFixed(1)}Z"/>`;
    if (label) {
      const lx = labelOffset ? labelOffset.x : ex + (dx >= 0 ? 7 : -7);
      const ly = labelOffset ? labelOffset.y : ey + 4;
      const ta = anchor || (dx >= 0 ? 'start' : 'end');
      out += `<text class="wk-label ${cls}" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${ta}">${label}</text>`;
    }
    return out;
  }

  function renderScene(state) {
    lastState = state;
    const { width: bw, height: bh } = workBlockSize(params.mass, stageW);
    const track = createWorkTrack(params.distance, stageW, bw);
    const cx = track.toPx(state.position);
    const floorTop = stageH - 82;
    const cartLift = 4;
    const cy = floorTop - cartLift - bh / 2;
    const blockTop = floorTop - cartLift - bh;

    block.style.width = `${bw}px`;
    block.style.height = `${bh}px`;
    block.style.left = `${cx.toFixed(1)}px`;
    block.style.transform = 'translateX(-50%)';
    block.querySelector('.work-mass').textContent = `${params.mass.toLocaleString('vi-VN')} kg`;
    block.querySelector('.work-speed').textContent = `v = ${format(state.velocity)} m/s`;

    const envParts = [];
    const parts = [];
    const compact = stageW < 500;
    if (forceLabel) forceLabel.textContent = 'Lực F';

    // 0. Warehouse bay backdrop, poured concrete floor deck, expansion joints & travelled work strip
    const bayCount = compact ? 3 : 5;
    const bayStep = stageW / bayCount;
    for (let i = 1; i < bayCount; i++) {
      envParts.push(`<rect class="wk-pilaster" x="${(i * bayStep - 9).toFixed(1)}" y="0" width="18" height="${floorTop.toFixed(1)}"/>`);
    }
    const dadoY = Math.max(106, floorTop - 118);
    envParts.push(`<line class="wk-dado" x1="0" y1="${dadoY.toFixed(1)}" x2="${stageW.toFixed(1)}" y2="${dadoY.toFixed(1)}"/>`);

    // Concrete floor slab from floorTop to bottom of stage
    const floorH = Math.max(40, stageH - floorTop);
    envParts.push(`<rect class="wk-floor-slab" x="0" y="${floorTop.toFixed(1)}" width="${stageW.toFixed(1)}" height="${floorH.toFixed(1)}"/>`);
    envParts.push(`<rect class="wk-floor-sub" x="0" y="${(floorTop + 50).toFixed(1)}" width="${stageW.toFixed(1)}" height="${Math.max(10, floorH - 50).toFixed(1)}"/>`);
    for (let jx = 110; jx < stageW - 40; jx += 130) {
      envParts.push(`<line class="wk-floor-joint" x1="${jx}" y1="${(floorTop + 12).toFixed(1)}" x2="${jx}" y2="${stageH.toFixed(1)}"/>`);
    }
    envParts.push(`<line class="wk-floor-curb" x1="0" y1="${floorTop.toFixed(1)}" x2="${stageW.toFixed(1)}" y2="${floorTop.toFixed(1)}"/>`);

    // Filled travelled strip along the floor top as work accumulates from startX to cx
    if (cx - track.startX > 2) {
      envParts.push(`<rect class="wk-work-strip" x="${track.startX.toFixed(1)}" y="${(floorTop + 1).toFixed(1)}" width="${(cx - track.startX).toFixed(1)}" height="11" rx="2"/>`);
      if (params.friction > 1e-4 && Math.abs(state.frictionWork) > 1e-4) {
        envParts.push(`<line class="wk-work-strip-fric" x1="${track.startX.toFixed(1)}" x2="${cx.toFixed(1)}" y1="${(floorTop + 10.5).toFixed(1)}" y2="${(floorTop + 10.5).toFixed(1)}"/>`);
      }
    }

    // Checkered finish stripe on floor edge at track.endX
    const sq = 5.5;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        envParts.push(`<rect class="${(r + c) % 2 === 0 ? 'wk-check-a' : 'wk-check-b'}" x="${(track.endX - sq + c * sq).toFixed(1)}" y="${(floorTop + 1 + r * sq).toFixed(1)}" width="${sq}" height="${sq}"/>`);
      }
    }

    // Equal-time strobe ghost outlines rendered behind the solid loaded cart
    const strobe = computeWorkStrobe(model, state.time, 8);
    const totalMarks = Math.max(1, strobe.marks.length);
    for (let i = 0; i < strobe.marks.length; i++) {
      const m = strobe.marks[i];
      const gx = track.toPx(m.position);
      const opacity = (0.18 + 0.5 * (i + 1) / totalMarks).toFixed(2);
      envParts.push(`<rect class="wk-strobe-box" x="${(gx - bw / 2).toFixed(1)}" y="${blockTop.toFixed(1)}" width="${bw}" height="${bh}" rx="5" opacity="${opacity}"/>`);
      envParts.push(`<circle class="wk-strobe-dot" cx="${gx.toFixed(1)}" cy="${(floorTop - 1).toFixed(1)}" r="3.2" opacity="${opacity}"/>`);
    }
    // The finish post stands behind the cart, so it never crosses the numbers on the cart.
    const markerTop = Math.max(122, blockTop - 54);
    envParts.push(`<line class="wk-flag-pole" x1="${track.endX.toFixed(1)}" x2="${track.endX.toFixed(1)}" y1="${markerTop.toFixed(1)}" y2="${floorTop.toFixed(1)}"/>`);
    envParts.push(`<path class="wk-flag" d="M${track.endX.toFixed(1)},${markerTop.toFixed(1)} l17,6.5 l-17,6.5 Z"/>`);
    setMarkupParts(envSvg, envParts);

    // 1. Calm Work & Kinetic Energy panel (upper-right, clear of force grip on left)
    const bars = computeWorkEnergyBars(model, state);
    const cardW = compact ? Math.min(206, stageW - 86) : 254;
    const cardH = 84;
    const cardX = stageW - cardW - 12;
    const cardY = 12;
    const barX = cardX + (compact ? 62 : 72);
    const barW = Math.max(48, cardW - (compact ? 72 : 82) - 54);
    const valX = cardX + cardW - 8;
    parts.push(`<rect class="wk-energy-card" x="${cardX.toFixed(1)}" y="${cardY}" width="${cardW.toFixed(1)}" height="${cardH}" rx="9"/>`);
    parts.push(`<text class="wk-energy-title" x="${(cardX + 10).toFixed(1)}" y="${cardY + 17}">CÔNG – ĐỘNG NĂNG (J)</text>`);
    const rows = [
      { label: 'Wđ(t)', cls: 'ke', ratio: bars.keRatio, text: `${format(bars.keNow)}` },
      { label: 'A kéo', cls: 'work', ratio: bars.appliedRatio, text: `+${format(bars.appliedWork)}` },
      { label: 'A ms', cls: 'fric', ratio: bars.frictionRatio, text: `${format(bars.frictionWork)}` }
    ];
    rows.forEach((row, idx) => {
      const ry = cardY + 33 + idx * 18;
      parts.push(`<text class="wk-energy-lbl" x="${(cardX + 10).toFixed(1)}" y="${ry + 3}">${row.label}</text>`);
      parts.push(`<rect class="wk-energy-track" x="${barX.toFixed(1)}" y="${ry - 5}" width="${barW.toFixed(1)}" height="9" rx="4.5"/>`);
      if (row.ratio > 0.005) {
        parts.push(`<rect class="wk-energy-fill ${row.cls}" x="${barX.toFixed(1)}" y="${ry - 5}" width="${(barW * row.ratio).toFixed(1)}" height="9" rx="4.5"/>`);
      }
      if (idx === 0 && bars.ke0Ratio > 0.005) {
        const k0x = barX + barW * bars.ke0Ratio;
        parts.push(`<line class="wk-energy-k0" x1="${k0x.toFixed(1)}" x2="${k0x.toFixed(1)}" y1="${ry - 7}" y2="${ry + 6}"/>`);
      }
      parts.push(`<text class="wk-energy-lbl" x="${valX.toFixed(1)}" y="${ry + 3}" text-anchor="end">${row.text}</text>`);
    });

    parts.push(`<text class="wk-strobe-note" x="14" y="${compact ? 114 : 92}">Hoạt nghiệm · Δt = ${format(strobe.dt)} s</text>`);

    // 2. Start marker and checkered finish line post
    parts.push(`<line class="wk-start-line" x1="${track.startX.toFixed(1)}" x2="${track.startX.toFixed(1)}" y1="${markerTop.toFixed(1)}" y2="${floorTop.toFixed(1)}"/>`);
    parts.push(`<text class="wk-marker-text" x="${track.startX.toFixed(1)}" y="${(markerTop - 6).toFixed(1)}" text-anchor="middle">0 m</text>`);
    parts.push(`<text class="wk-marker-text" x="${Math.min(stageW - 10, track.endX + 4).toFixed(1)}" y="${(markerTop - 6).toFixed(1)}" text-anchor="${track.endX + 44 > stageW ? 'end' : 'middle'}">s = ${format(params.distance)} m</text>`);

    // 3. Painted metre marks directly on the warehouse floor
    const rulerY = floorTop + 20;
    const ruler = computeWorkRulerTicks(track, stageW);
    parts.push(`<line class="wk-ruler-line" x1="${(track.startX - 10).toFixed(1)}" x2="${(track.endX + 10).toFixed(1)}" y1="${rulerY.toFixed(1)}" y2="${rulerY.toFixed(1)}"/>`);
    for (const tick of ruler.ticks) {
      parts.push(`<line class="wk-ruler-tick${tick.major ? '' : ' minor'}" x1="${tick.x.toFixed(1)}" x2="${tick.x.toFixed(1)}" y1="${rulerY.toFixed(1)}" y2="${(rulerY + (tick.major ? 10 : 5)).toFixed(1)}"/>`);
      if (tick.major) {
        const text = `${tick.value.toLocaleString('vi-VN')}${tick.value === 0 ? ' m' : ''}`;
        parts.push(`<text class="wk-ruler-text" x="${tick.x.toFixed(1)}" y="${(rulerY + 24).toFixed(1)}" text-anchor="middle">${text}</text>`);
      }
    }
    parts.push(`<text class="wk-ruler-text" x="${Math.min(stageW - 10, track.endX + 22).toFixed(1)}" y="${(rulerY + 24).toFixed(1)}" text-anchor="end">m</text>`);

    // 4. Rubber-tired warehouse cart wheels and front tow clevis
    const wheelY = floorTop - 4.5;
    for (const frac of [-0.28, 0.28]) {
      const wx = cx + bw * frac;
      parts.push(`<circle class="wk-wheel-tire" cx="${wx.toFixed(1)}" cy="${wheelY.toFixed(1)}" r="6"/><circle class="wk-wheel-rim" cx="${wx.toFixed(1)}" cy="${wheelY.toFixed(1)}" r="2.3"/>`);
    }

    // 5. Taut pulling rope + Force vectors (F, F cos α, F_ms) & live velocity vector v
    const fx = cx + bw / 2;
    const kForce = Math.min(1.65, (stageW * 0.24) / 100);
    const theta = params.angle * Math.PI / 180;
    const fLen = Math.min(params.force * kForce, Math.max(36, stageW - fx - 24));
    if (params.force > 1e-6) {
      const tipX = fx + Math.cos(theta) * fLen;
      const tipY = cy - Math.sin(theta) * fLen;
      const ropeLen = Math.min(fLen + 26, Math.max(fLen, (stageW - fx - 10) / Math.max(0.25, Math.cos(theta))));
      const rxEnd = Math.min(stageW - 6, fx + Math.cos(theta) * ropeLen);
      const ryEnd = Math.max(cardY + cardH + 6, cy - Math.sin(theta) * ropeLen);
      parts.push(`<line class="wk-rope" x1="${fx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${rxEnd.toFixed(1)}" y2="${ryEnd.toFixed(1)}"/>`);
      parts.push(`<circle class="wk-clevis" cx="${(fx + 2).toFixed(1)}" cy="${cy.toFixed(1)}" r="3.5"/>`);

      const fLabelText = `F = ${format(params.force)} N`;
      const estW = fLabelText.length * 6.8;
      const fFitsRight = tipX + 8 + estW < stageW - 8;
      let lx = fFitsRight ? tipX + 7 : tipX - 6;
      let ly = fFitsRight ? tipY + 4 : tipY - 10;
      let ta = fFitsRight ? 'start' : 'end';
      // Keep the F label below the upper-right energy card when pulling at steep angles near the finish.
      if (ly < cardY + cardH + 14 && (ta === 'start' ? lx + estW > cardX - 6 : lx > cardX - 6)) {
        ly = Math.max(cardY + cardH + 14, tipY + 14);
        if (lx + estW > stageW - 8 && ta === 'start') {
          lx = tipX - 8;
          ta = 'end';
        }
      }
      parts.push(arrowMarkup(fx, cy, fLen, theta, 'wk-force', fLabelText, {
        labelOffset: { x: lx, y: ly },
        anchor: ta
      }));
      if (theta > 0.01) {
        const compLen = fLen * Math.cos(theta);
        const hx = fx + compLen;
        parts.push(arrowMarkup(fx, cy, compLen, 0, 'wk-force is-comp', sub('F', `cos α = ${format(model.forceAlong)} N`), {
          labelOffset: { x: Math.min(stageW - 60, (fx + hx) / 2 + 8), y: cy + 19 },
          anchor: 'middle'
        }));
        parts.push(`<line class="wk-comp-guide" x1="${hx.toFixed(1)}" y1="${tipY.toFixed(1)}" x2="${hx.toFixed(1)}" y2="${cy.toFixed(1)}"/>`);
        const r = Math.min(28, fLen * 0.45);
        parts.push(`<path class="wk-angle" d="M${(fx + r).toFixed(1)},${cy.toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 0 0 ${(fx + r * Math.cos(theta)).toFixed(1)},${(cy - r * Math.sin(theta)).toFixed(1)}"/>`);
        parts.push(`<text class="wk-angle-text" x="${(fx + (r + 12) * Math.cos(theta / 2)).toFixed(1)}" y="${(cy - (r + 12) * Math.sin(theta / 2) + 4).toFixed(1)}">${format(params.angle, 0)}°</text>`);
      }
    }

    // Friction arrow at trailing bottom edge with label cleanly clear of cart and floor
    if (Math.abs(state.frictionForce) > 1e-6) {
      const fmsX = cx - bw / 2;
      const fmsLen = Math.min(Math.abs(state.frictionForce) * kForce, Math.max(24, fmsX - 18));
      const fmsTipX = fmsX - fmsLen;
      const fmsText = sub('F', `${model.atRest ? 'msn' : 'mst'} = ${format(Math.abs(state.frictionForce))} N`);
      const estW = compact ? 86 : 98;
      const fitsLeft = fmsTipX - estW > 10;
      parts.push(arrowMarkup(fmsX, floorTop - 2, fmsLen, Math.PI, 'wk-friction', fmsText, {
        labelOffset: fitsLeft
          ? { x: fmsTipX - 6, y: floorTop - 12 }
          : { x: 10, y: blockTop - 36 },
        anchor: fitsLeft ? 'end' : 'start'
      }));
    }

    // Live velocity vector above the cart
    if (state.velocity > 1e-4) {
      const vLen = Math.min(Math.max(18, state.velocity * 6.5), Math.min(115, stageW * 0.2));
      const vy = blockTop - 18;
      const vText = `v = ${format(state.velocity)} m/s`;
      const fitsRight = cx + vLen + 8 + vText.length * 6.5 < stageW - 8;
      parts.push(arrowMarkup(cx, vy, vLen, 0, 'wk-velocity', vText, {
        labelOffset: fitsRight ? { x: cx + vLen + 7, y: vy + 4 } : { x: cx + vLen / 2, y: vy - 9 },
        anchor: fitsRight ? 'start' : 'middle'
      }));
    }

    parts.push(`<circle class="wk-cg" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.5"/>`);
    svg.innerHTML = parts.join('');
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
    $('#energy-label-one').textContent = `ĐỘNG NĂNG: ${format(ek)} J`;
    $('#energy-label-two').textContent = `|CÔNG TỔNG|: ${format(other)} J`;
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

  // Force arrow slider (controls force)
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
