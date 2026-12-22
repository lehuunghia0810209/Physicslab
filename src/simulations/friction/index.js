import '../../styles/mechanics.css';
import '../simulation-first-half.css';
import './friction.css';
import '../../styles/sim-scenes-b.css';
import { FRICTION_DEFAULTS, createFrictionMotion } from '../../core/friction.js';
import { format } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { setMarkupParts } from '../../engines/svg.js';
import { GraphRenderer } from '../../engines/graph.js';
import { normalizePointerX, quantizeParameter } from '../../core/direct-manipulation.js';
import { parameterFromDragDelta } from '../../core/hands-on-mechanics.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import {
  contactRoughness,
  frictionBlockSize,
  frictionCurveGeometry,
  resolveFrictionLabels
} from './scene-layout.js';

const sub = (base, small) => `${base}<tspan class="fr-sub" dy="2.5">${small}</tspan><tspan dy="-2.5"></tspan>`;

const config = {
  id: 'friction',
  title: 'Ma sát nghỉ và ma sát trượt',
  subtitle: 'Thay đổi lực kéo để quan sát ngưỡng bắt đầu trượt và chuyển động khi có ma sát.',
  grade: 10,
  kind: 'friction',
  sceneLabel: 'KHỐI TRÊN MẶT PHẲNG NGANG',
  defaults: FRICTION_DEFAULTS,
  create: createFrictionMotion,
  normalize: input => ({ ...input, staticCoefficient: Math.max(input.staticCoefficient, input.kineticCoefficient) }),
  parameters: [
    { key: 'mass', label: 'Khối lượng', min: 1, max: 30, step: 0.5, unit: 'kg' },
    { key: 'force', label: 'Lực kéo có hướng', min: -80, max: 80, step: 1, unit: 'N' },
    { key: 'staticCoefficient', label: 'Hệ số ma sát nghỉ', min: 0, max: 1.2, step: 0.05, unit: '' },
    { key: 'kineticCoefficient', label: 'Hệ số ma sát trượt', min: 0, max: 1.2, step: 0.05, unit: '' },
    { key: 'gravity', label: 'Gia tốc trọng trường', min: 1, max: 25, step: 0.1, unit: 'm/s²' }
  ],
  readouts: [
    { key: 'frictionForce', label: 'Lực ma sát (có hướng)', unit: 'N' },
    { key: 'staticFrictionLimit', label: 'Ngưỡng ma sát nghỉ', unit: 'N' },
    { key: 'netForce', label: 'Lực tổng', unit: 'N' },
    { key: 'acceleration', label: 'Gia tốc', unit: 'm/s²' },
    { key: 'velocity', label: 'Vận tốc', unit: 'm/s' },
    { key: 'position', label: 'Độ dời', unit: 'm' }
  ],
  graphs: [
    { key: 'position', label: 'Độ dời · x–t', unit: 'm', role: 'teal' },
    { key: 'velocity', label: 'Vận tốc · v–t', unit: 'm/s', role: 'blue' }
  ],
  graphHeading: 'Chuyển động khi có ma sát',
  explain: model => model.threshold
    ? `Lực kéo ${model.parameters.force} N chưa vượt ngưỡng ma sát nghỉ ${Number(model.staticFrictionLimit.toFixed(2)).toLocaleString('vi-VN')} N. Ma sát cân bằng lực kéo nên vật đứng yên.`
    : `Vật trượt; Fₘₛₜ = μₜN = ${Number(Math.abs(model.frictionForce).toFixed(2)).toLocaleString('vi-VN')} N, ngược chiều chuyển động. Giữ μₜ và N không đổi thì ma sát trượt không đổi khi tăng lực kéo. ΣF là tổng các lực, a = ΣF/m.`,
  assumptions: [
    'Mặt phẳng ngang, lực kéo song song mặt phẳng.',
    'Ma sát nghỉ tự điều chỉnh đến giới hạn μₙN; khi trượt dùng μₜN.',
    'Bỏ qua lực cản không khí.'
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
          <div class="mechanics-scene mechanics-scene--friction physics-stage" tabindex="0" role="group" aria-label="${config.sceneLabel}. Chạm vùng trống để tua thời gian, dùng phím trái phải hoặc thước thời gian bên dưới.">
            <div class="mechanics-stage-hud" aria-hidden="true"><span id="stage-left-status">ĐỨNG YÊN · MA SÁT NGHỈ</span><span id="stage-right-status">F kéo = 22 N | F mst = 12,26 N</span></div>
            <svg class="scene-env-svg" id="friction-env-svg" aria-hidden="true"></svg>
            <div class="force-track">
              <span class="force-label">Lực F</span>
              <span class="force-arrow" role="slider" aria-label="Kéo ngang để thay đổi lực tác dụng" tabindex="0" aria-valuemin="-80" aria-valuemax="80" aria-valuenow="${params.force}" title="Kéo mũi tên để đổi lực">⟶</span>
              <span class="motion-block scene-grabbable" id="motion-block" tabindex="0" role="slider" aria-label="Kéo khối để thiết lập lực kéo"><span class="fr-mass">5 kg</span></span>
              <span class="motion-floor"></span>
            </div>
            <svg class="friction-svg" id="friction-svg" aria-hidden="true">
              <defs><clipPath id="fr-closeup-clip"><rect id="fr-closeup-clip-rect"/></clipPath></defs>
              <g id="fr-surface-layer"></g>
              <g id="fr-graph-layer"></g>
              <g id="fr-apparatus-layer"></g>
              <g id="fr-vectors-layer" data-pve-layer="vectors"></g>
            </svg>
          </div>
          <p id="scene-caption" class="scene-gesture-hint" role="status"></p>
          <div class="mechanics-quick physics-first-quick" role="group" aria-label="Tình huống thử nhanh">
            <button type="button" class="button secondary" data-mech-example="smooth">Mặt nhẵn</button>
            <button type="button" class="button secondary" data-mech-example="wood">Mặt gỗ</button>
            <button type="button" class="button secondary" data-mech-example="rough">Mặt thô</button>
            <button type="button" class="button secondary" data-mech-example="zero">Ngừng đẩy</button>
          </div>
          <div class="mechanics-visual-key" aria-hidden="true"><span><i></i> Vật mô phỏng</span><span><i></i> Kéo vật để đổi lực kéo</span><span>Thả để quan sát</span></div>
          <p class="scene-gesture-hint" id="mechanics-gesture-hint">Kéo khối sang trái/phải để tác dụng lực. Thử tìm lực nhỏ nhất khiến vật bắt đầu trượt. Dùng phím ← → khi chọn vật; chạm nền để tua thời gian.</p>
          <div class="mechanics-controls">
            <div class="mechanics-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
            <label class="timeline-label" for="scrubber">Thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Thời điểm trong mô phỏng">
          </div>
          <div class="mechanics-energy-bars" id="mechanics-energy-bars" hidden><div class="energy-item"><span id="energy-label-one">ĐỘNG NĂNG</span><progress id="energy-one" value="0" max="100"></progress></div><div class="energy-item"><span id="energy-label-two">THẾ NĂNG / CÔNG</span><progress id="energy-two" value="0" max="100"></progress></div></div>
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
  const envSvg = $('#friction-env-svg');
  const svg = $('#friction-svg');
  const surfaceLayer = $('#fr-surface-layer');
  const graphLayer = $('#fr-graph-layer');
  const apparatusLayer = $('#fr-apparatus-layer');
  const vectorsLayer = $('#fr-vectors-layer');
  const closeupClipRect = $('#fr-closeup-clip-rect');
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
    const travel = Math.max(model.maxDistance, Math.abs(model.at(model.duration).position));
    const ratio = Math.max(-1, Math.min(1, state.position / Math.max(0.1, travel)));
    const { width: bw, height: bh } = frictionBlockSize(params.mass, stageW);

    const glyph = params.force < 0 ? '⟵' : '⟶';
    if (forceArrow.textContent !== glyph) forceArrow.textContent = glyph;
    const surfaceKind = params.staticCoefficient <= 0.1 ? 'smooth' : params.staticCoefficient >= 0.7 ? 'rough' : 'wood';
    stage.dataset.surface = surfaceKind;

    const cxRaw = stageW * (50 + ratio * 33) / 100;
    const cx = Math.max(bw / 2 + 8, Math.min(stageW - bw / 2 - 8, cxRaw));
    const floorTop = stageH - 102;
    const cy = floorTop - bh / 2;
    const blockTop = floorTop - bh;

    block.style.width = `${bw}px`;
    block.style.height = `${bh}px`;
    block.style.left = `${cx.toFixed(1)}px`;
    block.style.transform = 'translateX(-50%)';
    block.querySelector('.fr-mass').textContent = `${params.mass.toLocaleString('vi-VN')} kg`;

    // 0. Heavy timber workshop workbench + preset-reactive surface plate behind the block
    const envParts = [
      '<defs><linearGradient id="fr-apron-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--fr-apron-top)"/><stop offset="100%" stop-color="var(--fr-apron-bot)"/></linearGradient></defs>'
    ];
    const wallLineY = Math.max(20, floorTop - 140);
    envParts.push(`<line class="fr-wall-line" x1="0" y1="${wallLineY.toFixed(1)}" x2="${stageW.toFixed(1)}" y2="${wallLineY.toFixed(1)}"/>`);
    const plateH = 18;
    const apronY = floorTop + plateH;
    const apronH = Math.max(20, stageH - apronY);
    // Solid timber table apron and recessed leg silhouettes
    envParts.push(`<rect class="fr-bench-apron" x="0" y="${apronY.toFixed(1)}" width="${stageW.toFixed(1)}" height="${apronH.toFixed(1)}"/>`);
    envParts.push(`<rect class="fr-bench-leg" x="18" y="${(apronY + apronH * 0.62).toFixed(1)}" width="26" height="${(apronH * 0.42).toFixed(1)}" opacity="0.28"/>`);
    envParts.push(`<rect class="fr-bench-leg" x="${(stageW - 44).toFixed(1)}" y="${(apronY + apronH * 0.62).toFixed(1)}" width="26" height="${(apronH * 0.42).toFixed(1)}" opacity="0.28"/>`);
    for (let gy0 = apronY + 14; gy0 < stageH - 6; gy0 += 16) {
      envParts.push(`<path class="fr-bench-grain" d="M0,${gy0.toFixed(1)} Q${(stageW * 0.32).toFixed(1)},${(gy0 - 3).toFixed(1)} ${(stageW * 0.64).toFixed(1)},${(gy0 + 2).toFixed(1)} T${stageW.toFixed(1)},${gy0.toFixed(1)}"/>`);
    }
    envParts.push(`<line class="fr-bench-edge" x1="0" y1="${apronY.toFixed(1)}" x2="${stageW.toFixed(1)}" y2="${apronY.toFixed(1)}"/>`);

    // Interchangeable top test surface plate
    envParts.push(`<rect class="fr-surf-plate" x="0" y="${floorTop.toFixed(1)}" width="${stageW.toFixed(1)}" height="${plateH}"/>`);
    envParts.push(`<rect class="fr-surf-plate-bot" x="0" y="${(floorTop + plateH - 5).toFixed(1)}" width="${stageW.toFixed(1)}" height="5"/>`);
    if (surfaceKind === 'smooth') {
      // Polished glass/ice slab with diagonal specular streaks
      for (let sx = 24; sx < stageW; sx += 92) {
        envParts.push(`<polygon class="fr-surf-sheen" points="${sx},${(floorTop + 1).toFixed(1)} ${sx + 26},${(floorTop + 1).toFixed(1)} ${sx + 14},${(floorTop + plateH - 2).toFixed(1)} ${sx - 12},${(floorTop + plateH - 2).toFixed(1)}"/>`);
      }
      envParts.push(`<circle class="fr-surf-pin" cx="14" cy="${(floorTop + 9).toFixed(1)}" r="2.2"/><circle class="fr-surf-pin" cx="${(stageW - 14).toFixed(1)}" cy="${(floorTop + 9).toFixed(1)}" r="2.2"/>`);
    } else if (surfaceKind === 'rough') {
      // Coarse abrasive grit / rubberized mat stippling
      for (let gx0 = 6; gx0 < stageW - 4; gx0 += 10) {
        const yOff = (gx0 % 20 === 6) ? 5 : 10;
        envParts.push(`<rect class="fr-surf-grit" x="${gx0}" y="${(floorTop + yOff).toFixed(1)}" width="3" height="2.4" rx="0.8"/>`);
        envParts.push(`<rect class="fr-surf-grit" x="${gx0 + 5}" y="${(floorTop + (yOff === 5 ? 11 : 4)).toFixed(1)}" width="2.4" height="2.2" rx="0.8"/>`);
      }
    } else {
      // Planed oak plank with joinery seams and wood-grain lines
      for (let wx = 68; wx < stageW; wx += 84) {
        envParts.push(`<line class="fr-surf-detail" x1="${wx}" y1="${floorTop.toFixed(1)}" x2="${wx}" y2="${(floorTop + plateH).toFixed(1)}"/>`);
      }
      envParts.push(`<path class="fr-surf-detail" d="M0,${(floorTop + 6).toFixed(1)} Q${(stageW * 0.25).toFixed(1)},${(floorTop + 4).toFixed(1)} ${(stageW * 0.5).toFixed(1)},${(floorTop + 7).toFixed(1)} T${stageW.toFixed(1)},${(floorTop + 6).toFixed(1)}"/>`);
      envParts.push(`<path class="fr-surf-detail" d="M0,${(floorTop + 12).toFixed(1)} Q${(stageW * 0.35).toFixed(1)},${(floorTop + 14).toFixed(1)} ${(stageW * 0.7).toFixed(1)},${(floorTop + 11).toFixed(1)} T${stageW.toFixed(1)},${(floorTop + 12).toFixed(1)}"/>`);
    }
    setMarkupParts(envSvg, envParts);

    const surfaceParts = [];
    const graphParts = [];
    const apparatusParts = [];
    const vectorParts = [];
    const k = Math.min(2.3, stageW * 0.28 / 80);
    const force = params.force;
    const s = force > 0 ? 1 : force < 0 ? -1 : 1;
    const face = cx + s * bw / 2;
    const isHolding = model.threshold;
    const narrow = stageW < 500;

    // 1. In-scene mini graph of friction force magnitude Fms (N) vs pulling force magnitude |F| (N)
    const gw = narrow ? Math.min(234, Math.max(150, stageW - 88)) : Math.min(296, Math.round(stageW * 0.44));
    const gh = narrow ? 104 : 116;
    const gx = narrow ? stageW - gw - 10 : Math.min(stageW - gw - 14, Math.max(96, Math.round(stageW * 0.62 - gw / 2)));
    const gy = narrow ? 12 : 14;
    const curve = frictionCurveGeometry(model, { x: gx, y: gy, width: gw, height: gh });
    const { plot, origin, peak, dropEnd, plateauEnd, dot, staticLimit, kineticFriction, hasDrop } = curve;

    graphParts.push(`<rect class="fr-curve-bg" x="${gx.toFixed(1)}" y="${gy}" width="${gw.toFixed(1)}" height="${gh}" rx="9"/>`);
    if (peak.x > plot.left + 2) {
      graphParts.push(`<rect class="fr-curve-zone" x="${plot.left.toFixed(1)}" y="${plot.top.toFixed(1)}" width="${(peak.x - plot.left).toFixed(1)}" height="${(plot.bottom - plot.top).toFixed(1)}"/>`);
    }
    graphParts.push(`<line class="fr-curve-axis-line" x1="${plot.left.toFixed(1)}" y1="${plot.bottom.toFixed(1)}" x2="${plot.left.toFixed(1)}" y2="${plot.top.toFixed(1)}"/>`);
    graphParts.push(`<line class="fr-curve-axis-line" x1="${plot.left.toFixed(1)}" y1="${plot.bottom.toFixed(1)}" x2="${plot.right.toFixed(1)}" y2="${plot.bottom.toFixed(1)}"/>`);
    graphParts.push(`<path class="fr-curve-axis-head" d="M${plot.left.toFixed(1)},${(plot.top - 4).toFixed(1)} l-3,6 h6 Z"/>`);
    graphParts.push(`<path class="fr-curve-axis-head" d="M${(plot.right + 4).toFixed(1)},${plot.bottom.toFixed(1)} l-6,-3 v6 Z"/>`);
    graphParts.push(`<text class="fr-curve-axis" x="${(gx + 8).toFixed(1)}" y="${(gy + 14).toFixed(1)}" text-anchor="start">${sub('F', 'ms')} (N)</text>`);
    graphParts.push(`<text class="fr-curve-status ${isHolding ? 'is-holding' : 'is-sliding'}" x="${(gx + gw - 8).toFixed(1)}" y="${(gy + 14).toFixed(1)}" text-anchor="end">${isHolding ? 'Ma sát nghỉ' : 'Ma sát trượt'}</text>`);
    graphParts.push(`<text class="fr-curve-axis" x="${plot.right.toFixed(1)}" y="${(gy + gh - 5).toFixed(1)}" text-anchor="end">|F| (N)</text>`);
    graphParts.push(`<text class="fr-curve-tick" x="${plot.left.toFixed(1)}" y="${(plot.bottom + 14).toFixed(1)}" text-anchor="middle">0</text>`);

    if (staticLimit > 0.05) {
      graphParts.push(`<line class="fr-curve-ref" x1="${peak.x.toFixed(1)}" y1="${peak.y.toFixed(1)}" x2="${peak.x.toFixed(1)}" y2="${plot.bottom.toFixed(1)}"/>`);
      if (plot.bottom - peak.y >= 12) {
        graphParts.push(`<line class="fr-curve-tick-mark" x1="${(plot.left - 3).toFixed(1)}" y1="${peak.y.toFixed(1)}" x2="${plot.left.toFixed(1)}" y2="${peak.y.toFixed(1)}"/>`);
        graphParts.push(`<text class="fr-curve-tick" x="${(plot.left - 5).toFixed(1)}" y="${(peak.y + 4).toFixed(1)}" text-anchor="end">${format(staticLimit, 1)}</text>`);
      }
      if (peak.x - plot.left >= 24 && plot.right - peak.x >= 52) {
        graphParts.push(`<line class="fr-curve-tick-mark" x1="${peak.x.toFixed(1)}" y1="${plot.bottom.toFixed(1)}" x2="${peak.x.toFixed(1)}" y2="${(plot.bottom + 3).toFixed(1)}"/>`);
        graphParts.push(`<text class="fr-curve-tick" x="${peak.x.toFixed(1)}" y="${(plot.bottom + 14).toFixed(1)}" text-anchor="middle">${format(staticLimit, 1)}</text>`);
      }
    }
    if (hasDrop && kineticFriction > 0.05 && (dropEnd.y - peak.y) >= 13 && (plot.bottom - dropEnd.y) >= 11) {
      graphParts.push(`<line class="fr-curve-ref" x1="${plot.left.toFixed(1)}" y1="${dropEnd.y.toFixed(1)}" x2="${dropEnd.x.toFixed(1)}" y2="${dropEnd.y.toFixed(1)}"/>`);
      graphParts.push(`<text class="fr-curve-tick" x="${(plot.left - 5).toFixed(1)}" y="${(dropEnd.y + 4).toFixed(1)}" text-anchor="end">${format(kineticFriction, 1)}</text>`);
    }
    if (staticLimit > 1e-6) graphParts.push(`<path class="fr-curve-static" d="${curve.staticPath}"/>`);
    if (hasDrop) graphParts.push(`<path class="fr-curve-drop" d="${curve.dropPath}"/>`);
    graphParts.push(`<path class="fr-curve-kinetic" d="${curve.kineticPath}"/>`);
    if (Math.abs(dot.x - origin.x) > 1.5 && Math.abs(plot.bottom - dot.y) > 1.5) {
      graphParts.push(`<line class="fr-curve-guide" x1="${dot.x.toFixed(1)}" y1="${dot.y.toFixed(1)}" x2="${dot.x.toFixed(1)}" y2="${plot.bottom.toFixed(1)}"/>`);
    }
    graphParts.push(`<circle class="fr-curve-dot ${isHolding ? 'is-holding' : 'is-sliding'}" cx="${dot.x.toFixed(1)}" cy="${dot.y.toFixed(1)}" r="5"/>`);
    const gaugeBox = { left: gx - 6, right: gx + gw + 6, top: gy - 6, bottom: gy + gh + 6 };

    // 2. Contact-surface roughness teeth along the floor + magnified contact close-up loupe
    const rough = contactRoughness(params.staticCoefficient, params.kineticCoefficient);
    if (rough.floorAmp > 0.05) {
      let rd = `M0,${floorTop.toFixed(1)}`;
      for (let rx0 = 0; rx0 < stageW; rx0 += 8) {
        const h1 = rough.floorAmp * (0.55 + 0.45 * Math.sin(rx0 * 1.3));
        rd += ` L${(rx0 + 2.6).toFixed(1)},${(floorTop - h1).toFixed(2)} L${(rx0 + 5.2).toFixed(1)},${floorTop.toFixed(1)} L${(rx0 + 8).toFixed(1)},${floorTop.toFixed(1)}`;
      }
      surfaceParts.push(`<path class="fr-floor-rough" d="${rd}"/>`);
    }

    const cw = narrow ? Math.min(128, Math.max(112, stageW - cx - 24)) : 164; // leaves the P arrow free at 320 px
    const ch = 58;
    const cx0 = cx > stageW * 0.62 ? 10 : stageW - cw - 10;
    const cy0 = floorTop + 21;
    closeupClipRect.setAttribute('x', (cx0 + 1).toFixed(1));
    closeupClipRect.setAttribute('y', (cy0 + 16).toFixed(1));
    closeupClipRect.setAttribute('width', (cw - 2).toFixed(1));
    closeupClipRect.setAttribute('height', (ch - 17).toFixed(1));
    closeupClipRect.setAttribute('rx', '6');

    // Callout leader connecting block-surface contact interface to the magnifier loupe
    const contactAnchorX = cx + (cx0 > cx ? bw * 0.25 : -bw * 0.25);
    const loupeCornerX = cx0 > cx ? cx0 + 8 : cx0 + cw - 8;
    surfaceParts.push(`<path class="fr-closeup-leader" d="M${contactAnchorX.toFixed(1)},${floorTop.toFixed(1)} L${loupeCornerX.toFixed(1)},${(cy0 + 4).toFixed(1)}"/>`);
    surfaceParts.push(`<circle class="fr-closeup-pin" cx="${contactAnchorX.toFixed(1)}" cy="${floorTop.toFixed(1)}" r="3"/>`);

    const midY = cy0 + 37;
    const gap = isHolding ? 1.4 : 3.2;
    const teethStep = cw / rough.teethCount;
    const phaseShift = isHolding ? 0 : (state.position * 18) % (teethStep * 2);
    let topPath = `M${(cx0 - teethStep * 2).toFixed(1)},${(cy0 + 15).toFixed(1)}`;
    let botPath = `M${(cx0 - teethStep * 2).toFixed(1)},${(cy0 + ch + 2).toFixed(1)}`;
    if (rough.amplitude <= 0.05) {
      topPath += ` L${(cx0 + cw + 4).toFixed(1)},${(cy0 + 15).toFixed(1)} L${(cx0 + cw + 4).toFixed(1)},${(midY - 1.5).toFixed(1)} L${(cx0 - teethStep * 2).toFixed(1)},${(midY - 1.5).toFixed(1)} Z`;
      botPath += ` L${(cx0 - teethStep * 2).toFixed(1)},${(midY + 1.5).toFixed(1)} L${(cx0 + cw + 4).toFixed(1)},${(midY + 1.5).toFixed(1)} L${(cx0 + cw + 4).toFixed(1)},${(cy0 + ch + 2).toFixed(1)} Z`;
    } else {
      const topPts = [];
      const botPts = [];
      for (let i = rough.teethCount + 2; i >= -2; i--) {
        const xTop = cx0 + i * teethStep + phaseShift;
        const tAmp = rough.amplitude * (0.62 + 0.38 * Math.sin(i * 2.1));
        topPts.push(`L${(xTop + teethStep * 0.5).toFixed(1)},${(midY - gap / 2 + tAmp * 0.55).toFixed(1)}`);
        topPts.push(`L${xTop.toFixed(1)},${(midY - gap / 2 - tAmp * 0.45).toFixed(1)}`);
      }
      for (let i = -2; i <= rough.teethCount + 2; i++) {
        const xBase = cx0 + i * teethStep;
        const bAmp = rough.amplitude * (0.62 + 0.38 * Math.cos(i * 2.1));
        botPts.push(`L${xBase.toFixed(1)},${(midY + gap / 2 + bAmp * 0.45).toFixed(1)}`);
        botPts.push(`L${(xBase + teethStep * 0.5).toFixed(1)},${(midY + gap / 2 - bAmp * 0.55).toFixed(1)}`);
      }
      topPath = `M${(cx0 - teethStep * 2).toFixed(1)},${(cy0 + 15).toFixed(1)} L${(cx0 + cw + teethStep * 2).toFixed(1)},${(cy0 + 15).toFixed(1)} `
        + topPts.join(' ') + ' Z';
      botPath = `M${(cx0 - teethStep * 2).toFixed(1)},${(cy0 + ch + 2).toFixed(1)} `
        + botPts.join(' ') + ` L${(cx0 + cw + teethStep * 2).toFixed(1)},${(cy0 + ch + 2).toFixed(1)} Z`;
    }
    surfaceParts.push(`<rect class="fr-closeup-bg" x="${cx0.toFixed(1)}" y="${cy0.toFixed(1)}" width="${cw}" height="${ch}" rx="8"/>`);
    surfaceParts.push(`<g clip-path="url(#fr-closeup-clip)"><path class="fr-closeup-block" d="${topPath}"/><path class="fr-closeup-floor" d="${botPath}"/></g>`);
    surfaceParts.push(`<rect class="fr-closeup-frame" x="${cx0.toFixed(1)}" y="${cy0.toFixed(1)}" width="${cw}" height="${ch}" rx="8"/>`);
    surfaceParts.push(`<text class="fr-closeup-label" x="${(cx0 + cw / 2).toFixed(1)}" y="${(cy0 + 12).toFixed(1)}" text-anchor="middle">Tiếp xúc ${format(params.staticCoefficient)} / ${format(params.kineticCoefficient)}</text>`);
    const closeupBox = { left: cx0 - 6, right: cx0 + cw + 6, top: cy0 - 4, bottom: cy0 + ch + 4 };

    // 3. Spring scale (lực kế) hooked past the F arrowhead
    const bodyLen = Math.min(88, stageW * 0.2);
    const reach = Math.abs(force) * k + 12;
    const x0 = s > 0 ? Math.min(face + reach, stageW - bodyLen - 18) : Math.max(face - reach, bodyLen + 18);
    const x1 = x0 + s * bodyLen;
    const lo = Math.min(x0, x1);
    apparatusParts.push(`<circle class="fr-hook" cx="${(face + s * 2).toFixed(1)}" cy="${cy.toFixed(1)}" r="3.5"/>`);
    apparatusParts.push(`<line class="fr-rope" x1="${(face + s * 4).toFixed(1)}" y1="${cy.toFixed(1)}" x2="${x0.toFixed(1)}" y2="${cy.toFixed(1)}"/>`);
    apparatusParts.push(`<rect class="fr-dyn-body" x="${lo.toFixed(1)}" y="${(cy - 9).toFixed(1)}" width="${bodyLen.toFixed(1)}" height="18" rx="9"/>`);
    for (let i = 0; i <= 4; i++) {
      const tx = x0 + s * (10 + (bodyLen - 26) * i / 4);
      apparatusParts.push(`<line class="fr-dyn-tick" x1="${tx.toFixed(1)}" x2="${tx.toFixed(1)}" y1="${(cy - 9).toFixed(1)}" y2="${(cy - (i % 2 ? 4 : 1)).toFixed(1)}"/>`);
    }
    const pointer = x0 + s * (10 + (bodyLen - 26) * Math.min(1, Math.abs(force) / 80));
    apparatusParts.push(`<path class="fr-dyn-ptr" d="M${pointer.toFixed(1)},${(cy - 1).toFixed(1)} l-5,9 h10 Z"/>`);
    apparatusParts.push(`<circle class="fr-dyn-ring" cx="${(x1 + s * 7).toFixed(1)}" cy="${cy.toFixed(1)}" r="7"/>`);
    apparatusParts.push(`<text class="fr-dyn-read" x="${((x0 + x1) / 2).toFixed(1)}" y="${(cy + 25).toFixed(1)}" text-anchor="middle">lực kế ${format(Math.abs(force), 0)} N</text>`);
    const dynBox = { left: lo - 12, right: lo + bodyLen + 12, top: cy - 12, bottom: cy + 32 };

    // 4. Build vector geometry (all forces share scale k; a uses ka)
    const buildVec = (ax, ay, len, angle, cls, htmlLabel, plainText, maxLen = Infinity) => {
      const shown = Math.min(len, maxLen);
      if (!(shown > 1.5)) return { visible: false, markup: '' };
      const dx = Math.cos(angle), dy = -Math.sin(angle);
      const ex = ax + dx * shown, ey = ay + dy * shown;
      const head = Math.min(13, shown * 0.45), hw = head * 0.5;
      let mk = `<line class="fr-vec ${cls}" x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${(ex - dx * head * 0.8).toFixed(1)}" y2="${(ey - dy * head * 0.8).toFixed(1)}"/>`
        + `<path class="fr-head ${cls}" d="M${ex.toFixed(1)},${ey.toFixed(1)} L${(ex - dx * head - dy * hw).toFixed(1)},${(ey - dy * head + dx * hw).toFixed(1)} L${(ex - dx * head + dy * hw).toFixed(1)},${(ey - dy * head - dx * hw).toFixed(1)}Z"/>`;
      if (len > maxLen) {
        const mx = ax + dx * shown * 0.52, my = ay + dy * shown * 0.52;
        mk += `<path class="fr-break" d="M${(mx - 7 * dy - 4 * dx).toFixed(1)},${(my + 7 * dx - 4 * dy).toFixed(1)} l${(14 * dy).toFixed(1)},${(-14 * dx).toFixed(1)} M${(mx - 7 * dy + 4 * dx).toFixed(1)},${(my + 7 * dx + 4 * dy).toFixed(1)} l${(14 * dy).toFixed(1)},${(-14 * dx).toFixed(1)}"/>`;
      }
      return { visible: true, x: ax, y: ay, ex, ey, cls, htmlLabel, text: plainText, markup: mk };
    };

    const fMag = Math.abs(state.frictionForce);
    const fSign = state.frictionForce > 0 ? 1 : state.frictionForce < 0 ? -1 : -s;
    const weight = params.mass * params.gravity;
    const vmaxUp = Math.max(42, Math.min(floorTop - (gy + gh + 18), 115));
    const vmaxDown = Math.max(46, stageH - cy - 22);
    const ka = k * 5;
    const ry = Math.max(gy + gh + 34, blockTop - 38);
    const rx = cx + (state.netForce < 0 ? -12 : 12);

    const arrows = {
      force: buildVec(
        face, cy, Math.abs(force) * k, s > 0 ? 0 : Math.PI, 'fr-force',
        `F = ${format(Math.abs(force))} N`, `F = ${format(Math.abs(force))} N`,
        Math.max(0, s > 0 ? stageW - face - 6 : face - 6)
      ),
      friction: buildVec(
        cx + fSign * bw / 2, floorTop, fMag * k, fSign > 0 ? 0 : Math.PI,
        isHolding ? 'fr-friction is-static' : 'fr-friction',
        sub('F', `${isHolding ? 'msn' : 'mst'} = ${format(fMag)} N`),
        `F${isHolding ? 'msn' : 'mst'} = ${format(fMag)} N`,
        Math.max(20, fSign > 0 ? stageW - (cx + bw / 2) - 10 : cx - bw / 2 - 10)
      ),
      weight: buildVec(cx, cy, weight * k, -Math.PI / 2, 'fr-weight', `P = ${format(weight)} N`, `P = ${format(weight)} N`, vmaxDown),
      normal: buildVec(cx, floorTop, model.normalForce * k, Math.PI / 2, 'fr-normal', `N = ${format(model.normalForce)} N`, `N = ${format(model.normalForce)} N`, vmaxUp),
      net: buildVec(rx, ry, Math.abs(state.netForce) * k, state.netForce >= 0 ? 0 : Math.PI, 'fr-resultant', `ΣF = ${format(state.netForce)} N`, `ΣF = ${format(state.netForce)} N`, stageW * 0.28),
      accel: buildVec(rx, ry - 24, Math.abs(state.acceleration) * ka, state.acceleration >= 0 ? 0 : Math.PI, 'fr-accel', `a = ${format(state.acceleration)} m/s²`, `a = ${format(state.acceleration)} m/s²`, stageW * 0.28)
    };

    for (const a of Object.values(arrows)) if (a.visible) vectorParts.push(a.markup);
    vectorParts.push(`<circle class="fr-cg" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.5"/>`);

    // 5. Resolve non-overlapping label positions across all vectors
    const placed = resolveFrictionLabels({
      W: stageW, H: stageH, floorY: floorTop,
      cx, bw, bh,
      forceSign: s, frictionSign: fSign,
      dynBox, gaugeBox, closeupBox, arrows
    });
    for (const [key, pos] of Object.entries(placed)) {
      const a = arrows[key];
      if (pos && a?.visible) {
        vectorParts.push(`<text class="fr-label ${a.cls}" x="${pos.x.toFixed(1)}" y="${pos.y.toFixed(1)}" text-anchor="${pos.anchor}">${a.htmlLabel}</text>`);
      }
    }

    if (isHolding) {
      vectorParts.push(`<text class="fr-small fr-holding-note" x="${(cx + s * 12).toFixed(1)}" y="${ry.toFixed(1)}" text-anchor="${s > 0 ? 'start' : 'end'}">ΣF = 0 N · a = 0 m/s²</text>`);
    }
    apparatusParts.push(`<text class="fr-small" x="12" y="${(stageH - 8).toFixed(1)}">Lực: ${format(k)} px/N · //: rút gọn</text>`);

    setMarkupParts(surfaceLayer, surfaceParts);
    graphLayer.innerHTML = graphParts.join('');
    apparatusLayer.innerHTML = apparatusParts.join('');
    vectorsLayer.innerHTML = vectorParts.join('');
    $('#scene-caption').textContent = isHolding
      ? 'Ma sát nghỉ giữ vật đứng yên'
      : 'Vật trượt; ma sát ngược chiều chuyển động';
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
    $('#stage-left-status').textContent = model.threshold ? 'ĐỨNG YÊN · MA SÁT NGHỈ' : 'ĐANG TRƯỢT · MA SÁT TRƯỢT';
    $('#stage-right-status').textContent = `F kéo = ${format(params.force)} N | ${model.threshold ? 'F msn' : 'F mst'} = ${format(Math.abs(state.frictionForce))} N`;
    $('#model-note').textContent = config.explain(model);
  }

  function apply(next) {
    try {
      const normalized = config.normalize ? config.normalize(next) : next;
      model = config.create(normalized);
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

  // Motion block direct handle (controls force)
  block.setAttribute('aria-valuemin', String(forceConfig.min));
  block.setAttribute('aria-valuemax', String(forceConfig.max));
  block.setAttribute('aria-valuenow', String(params.force));
  block.title = 'Kéo để đổi lực kéo có hướng';
  let grabbed = null;
  block.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    if (grabbed !== null) return;
    event.stopPropagation();
    event.preventDefault();
    timeline.pause();
    grabbed = { id: event.pointerId, startX: event.clientX, value: params.force, width: stage.getBoundingClientRect().width };
    block.classList.add('is-grabbed');
    block.setPointerCapture?.(event.pointerId);
  }, { signal: abort.signal });
  block.addEventListener('pointermove', event => {
    if (grabbed?.id !== event.pointerId) return;
    const force = parameterFromDragDelta(event.clientX - grabbed.startX, grabbed.width, grabbed.value, forceConfig);
    apply({ ...params, force });
    block.setAttribute('aria-valuenow', String(params.force));
    block.setAttribute('aria-valuetext', `${format(params.force)} N`);
  }, { signal: abort.signal });
  const releaseBlock = (event, run) => {
    if (grabbed?.id !== event.pointerId) return;
    grabbed = null;
    block.classList.remove('is-grabbed');
    persist();
    if (run && !model.threshold) timeline.play();
  };
  block.addEventListener('pointerup', event => releaseBlock(event, true), { signal: abort.signal });
  block.addEventListener('pointercancel', event => releaseBlock(event, false), { signal: abort.signal });
  block.addEventListener('lostpointercapture', event => releaseBlock(event, false), { signal: abort.signal });
  block.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.stopPropagation();
    event.preventDefault();
    timeline.pause();
    const val = event.key === 'Home' ? forceConfig.min : event.key === 'End' ? forceConfig.max
      : params.force + (event.key === 'ArrowRight' ? 1 : -1) * forceConfig.step;
    const next = quantizeParameter((val - forceConfig.min) / (forceConfig.max - forceConfig.min), forceConfig);
    apply({ ...params, force: next });
    block.setAttribute('aria-valuenow', String(params.force));
    persist();
  }, { signal: abort.signal });

  const examples = {
    smooth: { staticCoefficient: 0.05, kineticCoefficient: 0.03 },
    wood: { staticCoefficient: 0.4, kineticCoefficient: 0.25 },
    rough: { staticCoefficient: 0.85, kineticCoefficient: 0.65 },
    zero: { force: 0 }
  };
  main.querySelectorAll('[data-mech-example]').forEach(button => button.addEventListener('click', () => {
    const changes = examples[button.dataset.mechExample];
    if (!changes) return;
    const next = { ...params, ...changes };
    if (next.kineticCoefficient > next.staticCoefficient) next.kineticCoefficient = next.staticCoefficient;
    apply(next);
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
