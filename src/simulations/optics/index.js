import './optics.css';
import { createThinLens, OPTICS_DEFAULTS } from '../../core/optics.js';
import { format } from '../../core/units.js';
import { GraphRenderer } from '../../engines/graph.js';
import { clampSceneValue } from '../../core/direct-manipulation.js';
import { isScreenFocused } from '../../core/optical-scene-geometry.js';
import { minimumSvgHitRadius, holdTouchOnHandles } from '../../core/svg-touch-target.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import { VisualScene } from '../../engines/visual-engine.js';
import {
  OPTICS_VIEW,
  computeEnlargedOpticsGeometry,
  computeEnlargedScreenFootprint,
  resolveOpticsLabels
} from './scene-layout.js';

/** Direct-manipulation optics bench. The physical model stays in SI; SVG is a viewport. */
const LENS_X = OPTICS_VIEW.lensX;
const AXIS_Y = OPTICS_VIEW.axisY;
const WIDTH = OPTICS_VIEW.width;
const HEIGHT = OPTICS_VIEW.height;
const MIN_SCALE = 135;
const MAX_SCALE = 760;
const RAIL_Y = OPTICS_VIEW.railY; // top surface of the optical bench rail
const RIDER = RAIL_Y - AXIS_Y; // rider offset below the principal axis
const clamp = clampSceneValue;
const n = value => Number(value.toFixed(6));
const quantize = (value, min, max, step = .01) => clamp(n(min + Math.round((clamp(value, min, max) - min) / step) * step), min, max);
const calculateFitScale = (p, imageDistance, screenDistance) => {
  const leftDistance = Math.max(p.objectDistance, Math.abs(Math.min(0, imageDistance ?? 0)), p.focalLength);
  const rightDistance = Math.max(screenDistance, Math.max(0, imageDistance ?? 0), p.focalLength);
  return clamp(Math.min(290 / Math.max(.1, leftDistance), 295 / Math.max(.1, rightDistance)), MIN_SCALE, MAX_SCALE);
};
function svgLine(x1, y1, x2, y2, className, extra = '') {
  if (![x1, y1, x2, y2].every(Number.isFinite)) return '';
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${className}" ${extra}/>`;
}
function rayArrow(x1, y1, x2, y2, className, at = .5) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (!(length > 30) || ![x1, y1, x2, y2].every(Number.isFinite)) return '';
  const ux = (x2 - x1) / length, uy = (y2 - y1) / length, mx = x1 + (x2 - x1) * at, my = y1 + (y2 - y1) * at;
  return `<path class="optics-ray-arrow ${className}" d="M${mx + ux * 6},${my + uy * 6} L${mx - ux * 5 - uy * 4.5},${my - uy * 5 + ux * 4.5} L${mx - ux * 5 + uy * 4.5},${my - uy * 5 - ux * 4.5}Z"/>`;
}
function lensRayMarkup(p, state, scale, screenX = Infinity) {
  const geometry = computeEnlargedOpticsGeometry(p, state, scale, LENS_X, AXIS_Y);
  const { objectX: ox, objectY: oy, imageX: ix, imageY: realY } = geometry;
  const rightEnd = WIDTH - 24;
  const outFirst = geometry.outgoingParallelY(rightEnd);
  const outCentral = geometry.outgoingCentralY(rightEnd);
  let markup = svgLine(ox, oy, LENS_X, oy, 'optics-ray');
  markup += svgLine(ox, oy, LENS_X, AXIS_Y, 'optics-ray secondary');
  // The screen is opaque: outgoing rays are solid up to it and only a faint dashed trace continues behind it.
  const stopX = screenX > LENS_X + 2 && screenX < rightEnd ? screenX : rightEnd;
  markup += svgLine(LENS_X, oy, stopX, geometry.outgoingParallelY(stopX), 'optics-ray');
  if (stopX < rightEnd) markup += svgLine(stopX, geometry.outgoingParallelY(stopX), rightEnd, outFirst, 'optics-ray blocked');
  markup += svgLine(LENS_X, AXIS_Y, stopX, geometry.outgoingCentralY(stopX), 'optics-ray secondary');
  if (stopX < rightEnd) markup += svgLine(stopX, geometry.outgoingCentralY(stopX), rightEnd, outCentral, 'optics-ray secondary blocked');
  // Arrowheads show the direction light travels; only real rays get them, never the dashed extensions.
  markup += rayArrow(ox, oy, LENS_X, oy, '') + rayArrow(ox, oy, LENS_X, AXIS_Y, 'secondary') + rayArrow(LENS_X, oy, stopX, geometry.outgoingParallelY(stopX), '', .45) + rayArrow(LENS_X, AXIS_Y, stopX, geometry.outgoingCentralY(stopX), 'secondary', .45);
  // A virtual image is found by extending outgoing rays BACKWARDS, not by bending rays left.
  if (state.imageType === 'virtual' && ix !== null && Number.isFinite(realY)) {
    markup += svgLine(LENS_X, oy, ix, realY, 'optics-ray virtual');
    markup += svgLine(LENS_X, AXIS_Y, ix, realY, 'optics-ray secondary virtual');
  }
  return { markup, geometry, ox, oy, ix, realY };
}
export function mount(main, context) {
  const { progress } = context;
  const id = 'lens';
  const saved = progress.get().sessions[id];
  let params = { ...OPTICS_DEFAULTS };
  try { if (saved?.parameters) params = createThinLens(saved.parameters).parameters; } catch { /* keep safe defaults */ }
  let model = createThinLens(params);
  let screenDistance = Number.isFinite(saved?.setup?.screenDistance) ? clamp(saved.setup.screenDistance, .02, 2) : .15;
  let scale = calculateFitScale(params, model.imageDistance, screenDistance);
  let drag = null;
  let raysVisible = true;
  const abort = new AbortController();
  progress.visit(id, 'Khám phá ảnh qua thấu kính hội tụ');

  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">QUANG HỌC · LỚP 11</p><h1>Thấu kính hội tụ</h1><p>Kéo vật sáng, di chuyển màn hứng và quan sát tia sáng ngay trên bàn quang học.</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
  <div class="optics-layout optics-direct-layout"><section class="panel optics-workbench optics-direct-workbench"><div class="optics-topline"><span class="tag">KHÁM PHÁ TRỰC TIẾP</span><strong id="optics-focus-state" role="status">Đang dựng ảnh</strong></div>
  <div class="optics-quick-actions"><button class="button secondary" type="button" data-optics-preset="real">Ảnh thật</button><button class="button secondary" type="button" data-optics-preset="virtual">Ảnh ảo</button><button class="button secondary" type="button" data-optics-preset="infinity">Vật tại F</button><button class="button secondary" type="button" id="optics-align">Đưa màn vào nét</button><button class="button secondary" type="button" id="optics-fit">Vừa khung</button><label class="optics-ray-toggle"><input type="checkbox" id="optics-show-rays" checked aria-label="Hiện các tia sáng"> Hiện tia sáng</label></div>
  <svg id="optics-scene" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="group" aria-label="Bàn quang học: kéo tay nắm VẬT và MÀN; phím mũi tên để dịch chuyển dụng cụ" tabindex="0">
    <defs><clipPath id="optics-viewport-clip"><rect x="12" y="48" width="696" height="266"/></clipPath></defs>
    <rect x="0" y="0" width="720" height="368" rx="14" class="optics-scene-back" data-pve-layer="background"/>
    <text x="23" y="31" class="optics-scene-title" data-pve-layer="annotations">BÀN QUANG HỌC · TIA SÁNG</text>
    <text id="optics-vscale-note" x="698" y="31" text-anchor="end" class="optics-vscale-note" data-pve-layer="annotations"></text>
    <g clip-path="url(#optics-viewport-clip)">
      <line class="optics-axis" data-pve-layer="environment" x1="20" y1="${AXIS_Y}" x2="700" y2="${AXIS_Y}"/>
      <g id="optics-rays" data-pve-layer="vectors"></g><g id="optics-screen-footprint" data-pve-layer="measurements" aria-hidden="true"></g>
      <g data-pve-layer="apparatus" aria-hidden="true"><line class="optics-post" x1="360" y1="284" x2="360" y2="${RAIL_Y - 8}"/><path class="optics-rider" d="M343 ${RAIL_Y} L346 ${RAIL_Y - 9} L374 ${RAIL_Y - 9} L377 ${RAIL_Y}Z"/><path class="optics-lens" d="M360 74 Q326 184 360 290 Q394 184 360 74Z"/><path class="optics-lens-sheen" d="M354 96 Q338 160 346 220"/><rect class="optics-lens-clamp" x="350" y="68" width="20" height="9" rx="3"/><rect class="optics-lens-clamp" x="350" y="285" width="20" height="9" rx="3"/><text id="optics-label-o" x="370" y="201" class="optics-point-label">O</text></g>
      <g id="optics-marks" data-pve-layer="annotations"></g>
      <g id="optics-screen" data-pve-layer="interaction" data-screen-handle="true" tabindex="0" role="slider" aria-label="Kéo màn hứng" aria-valuemin="0.02" aria-valuemax="2" aria-valuenow="0.15">
         <line class="optics-post" x1="0" y1="90" x2="0" y2="${RIDER - 8}"/><rect x="-6" y="-96" width="12" height="188" rx="3" class="optics-screen-shaft"/><path class="optics-rider" d="M-17 ${RIDER} L-14 ${RIDER - 9} L14 ${RIDER - 9} L17 ${RIDER}Z"/><circle cx="0" cy="${RIDER - 22}" r="30" class="optics-hit-area"/><circle cy="${RIDER - 22}" r="10" class="optics-screen-grip"/>
      </g>
      <g id="optics-image-layer" data-pve-layer="annotations" aria-hidden="true"></g>
      <g id="optics-object-handle" data-pve-layer="interaction" data-object-handle="true" tabindex="0" role="slider" aria-label="Kéo vật sáng" aria-valuemin="0.02" aria-valuemax="2" aria-valuenow="0.3">
        <line class="optics-post" x1="0" y1="2" x2="0" y2="${RIDER - 8}"/><path class="optics-rider" d="M-17 ${RIDER} L-14 ${RIDER - 9} L14 ${RIDER - 9} L17 ${RIDER}Z"/><line id="optics-object-line" x1="0" y1="0" x2="0" y2="-74" class="optics-object"/><polygon id="optics-object-tip" points="0,-74 -9,-56 9,-56" class="optics-object"/><text id="optics-object-a" x="-12" y="16" text-anchor="end" class="optics-point-label">A</text><text id="optics-object-b" x="-12" y="-69" text-anchor="end" class="optics-point-label">B</text><circle id="optics-object-hit" cx="0" cy="${RIDER - 22}" r="32" class="optics-hit-area"/><circle id="optics-object-knob" cx="0" cy="${RIDER - 22}" r="10" class="optics-object-knob"/>
      </g>
      <!-- F sits on top: on phones the screen/object hit circles are large and would otherwise cover it. -->
      <g id="optics-focus-handle" data-pve-layer="interaction" data-focus-handle="true" tabindex="0" role="slider" aria-label="Kéo tiêu điểm ảnh F′ để đổi tiêu cự" aria-valuemin="0.02" aria-valuemax="1" aria-valuenow="0.1"><circle id="optics-focus-hit" cx="0" cy="54" r="24" class="optics-hit-area"/><path d="M0 42 L10 54 L0 66 L-10 54Z" class="optics-focus-knob"/></g>
    </g>
    <g id="optics-bench" data-pve-layer="apparatus" aria-hidden="true"><rect x="16" y="${RAIL_Y}" width="688" height="11" rx="3" class="optics-rail"/><line x1="16" x2="704" y1="${RAIL_Y + 3}" y2="${RAIL_Y + 3}" class="optics-rail-groove"/><g id="optics-ruler" class="optics-ruler"></g></g>
    <text id="optics-object-caption" x="190" y="342" text-anchor="middle" class="optics-bottom-label">← KÉO VẬT</text>
    <text x="360" y="342" text-anchor="middle" class="optics-bottom-label">THẤU KÍNH</text>
    <text id="optics-screen-caption" x="480" y="342" text-anchor="middle" class="optics-bottom-label">KÉO MÀN →</text>
  </svg>
  <p class="optics-gesture-hint">Kéo vật ở bên trái; kéo màn ở bên phải. Tia nét liền là tia sáng thật, nét đứt là đường kéo dài để xác định ảnh ảo.</p>
  <div class="optics-readouts"><div><span>Khoảng cách ảnh d′</span><strong id="optics-di"></strong><small>m · d′ &lt; 0: ảnh ảo</small></div><div><span>Tỉ số h′/h</span><strong id="optics-mag"></strong><small>lần</small></div><div><span>Chiều cao ảnh h′</span><strong id="optics-hi"></strong><small>m</small></div><div><span>Tính chất ảnh</span><strong id="optics-type"></strong><small id="optics-orientation"></small></div></div></section>
  <aside class="panel optics-controls"><h2>Thử thay đổi điều kiện</h2>${[['focalLength', 'Tiêu cự f', 0.02, 1, 0.01, 'm'], ['objectDistance', 'Khoảng cách vật d', 0.02, 2, 0.01, 'm'], ['objectHeight', 'Chiều cao vật h', 0.01, 1, 0.01, 'm']].map(([key, label, min, max, step]) => `<label class="optics-parameter" for="optics-${key}"><span>${label}</span><strong data-optics-param="${key}"></strong><input id="optics-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${params[key]}" aria-label="${label}"></label>`).join('')}
  <p id="optics-equation" class="optics-equation"></p><p id="optics-status" role="status"></p><details class="assumptions"><summary>Giải thích và giới hạn mô hình</summary><p class="optics-assumption">Thấu kính mỏng hội tụ trong không khí. Như KHTN 9, d, d′, h, h′ là khoảng cách vật, khoảng cách ảnh, chiều cao vật, chiều cao ảnh; với ảnh thật h′/h = d′/d (dựng hình, tam giác đồng dạng). Công thức 1/f = 1/d + 1/d′ là nội dung mở rộng, dùng quy ước dấu: d′ &gt; 0 với ảnh thật, d′ &lt; 0 với ảnh ảo (ảnh cách thấu kính |d′|, cùng phía với vật). Ảnh ảo không thu được trên màn. Chiều cao vẽ trên hình được phóng đại theo tỉ lệ dọc (ghi ở góc phải trên) để dễ quan sát mà không thay đổi kết quả quang học.</p></details></aside></div>
  <section class="optics-graph"><div class="section-heading"><div><h2>Khoảng cách ảnh theo vị trí vật</h2><p>Quan sát sự thay đổi d′ khi kéo vật qua tiêu điểm.</p></div></div><article id="graph-image-distance" class="graph-card"></article></section><section id="simulation-measurements"></section>`;

  const $ = selector => main.querySelector(selector);
  const graph = new GraphRenderer($('#graph-image-distance'), { key: 'imageDistance', label: 'Khoảng cách ảnh · d′–d', unit: 'm', xKey: 'objectDistance', xLabel: 'd (m)', role: 'blue' });
  const stage = $('#optics-scene');
  const scene = new VisualScene({ root: stage, id }).mount();
  context.visualScene = scene;
  mountMeasurementPanel($('#simulation-measurements'), {
    columns: [
      { key: 'objectDistance', label: 'Vật d', unit: 'm', csv: 'object_distance_m' },
      { key: 'focalLength', label: 'Tiêu cự f', unit: 'm', csv: 'focal_length_m' },
      { key: 'imageDistance', label: 'Ảnh d′', unit: 'm', csv: 'image_distance_m' },
      { key: 'magnification', label: '−d′/d (có dấu: âm là ngược chiều)', unit: 'lần', csv: 'magnification' },
      { key: 'imageHeight', label: 'h′ có dấu (âm: ngược chiều)', unit: 'm', csv: 'image_height_m' },
      { key: 'screenDistance', label: 'Vị trí màn', unit: 'm', csv: 'screen_distance_m' },
      { key: 'focusError', label: 'Sai lệch lấy nét', unit: 'm', csv: 'focus_error_m' }
    ],
    state: () => { const reading = model.at(params.objectDistance); return { ...reading, screenDistance, focusError: reading.imageDistance > 0 ? Math.abs(screenDistance - reading.imageDistance) : NaN }; },
    filename: 'physicslab-thau-kinh-measurements.csv',
    signal: abort.signal,
    experiment: { id: 'lens', title: 'Thấu kính hội tụ', parameters: () => ({ ...params, screenDistance }), assumptions: 'Thấu kính mỏng hội tụ, gần trục. Ảnh ảo không hứng được trên màn; ảnh tại vô cực không có số đo khoảng cách hữu hạn.', reset: () => { render(); persist(); } }
  });
  function resizeHitTargets() {
    const matrix = stage.getScreenCTM();
    const scaleX = matrix ? Math.hypot(matrix.a, matrix.b) : 0;
    const scaleY = matrix ? Math.hypot(matrix.c, matrix.d) : 0;
    const radius = minimumSvgHitRadius(Math.min(scaleX, scaleY));
    $('#optics-object-hit').setAttribute('r', String(radius));
    $('#optics-screen .optics-hit-area').setAttribute('r', String(radius));
    $('#optics-focus-hit').setAttribute('r', String(radius));
  }
  const hitObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resizeHitTargets) : null;
  hitObserver?.observe(stage);
  window.addEventListener('resize', resizeHitTargets, { signal: abort.signal });
  function persist() { progress.session(id, { parameters: { ...params }, setup: { screenDistance } }); }
  let rulerScale = null;
  function renderRuler() {
    if (rulerScale === scale) return; rulerScale = scale;
    const step = [.005, .01, .02, .05, .1, .2].find(value => value * scale >= 7) ?? .2, parts = [];
    for (let i = -Math.floor((LENS_X - 18) / (step * scale)); LENS_X + i * step * scale <= 702; i++) {
      const x = (LENS_X + i * step * scale).toFixed(1), major = i % 5 === 0;
      parts.push(`<line x1="${x}" x2="${x}" y1="${RAIL_Y + 11}" y2="${RAIL_Y + (major ? 19 : 15)}"/>`);
      if (major && Number(x) < 684) parts.push(`<text x="${x}" y="${RAIL_Y + 29}" text-anchor="middle">${(Math.round(Math.abs(i * step) * 1000) / 10).toLocaleString('vi-VN')}</text>`);
    }
    parts.push(`<text x="700" y="${RAIL_Y + 29}" text-anchor="end" class="optics-ruler-unit">cm</text>`);
    $('#optics-ruler').innerHTML = parts.join('');
  }
  function render() {
    const state = model.at(params.objectDistance);
    scene.renderFrame(params.objectDistance, state);
    const sx = LENS_X + screenDistance * scale;
    const { markup, geometry, ox, oy, ix, realY } = lensRayMarkup(params, state, scale, sx);
    const focalX = params.focalLength * scale;
    $('#optics-rays').innerHTML = raysVisible ? markup : '';

    // State vertical visual exaggeration scale clearly when height is visually enlarged/compressed.
    const vScaleEl = $('#optics-vscale-note');
    vScaleEl.textContent = Math.abs(geometry.verticalScale - 1) > 0.08
      ? `Tỉ lệ vẽ dọc ×${format(geometry.verticalScale, 1)}`
      : 'Tỉ lệ vẽ 1:1';

    const footprint = computeEnlargedScreenFootprint(params, state, scale, screenDistance, LENS_X, AXIS_Y);
    const labels = resolveOpticsLabels({ geometry, state, scale, screenX: sx, footprint });

    // Apply de-collided O, A, B
    const labelO = $('#optics-label-o');
    labelO.setAttribute('x', labels.O.x.toFixed(1));
    labelO.setAttribute('y', labels.O.y.toFixed(1));
    labelO.setAttribute('text-anchor', labels.O.anchor);

    const labelA = $('#optics-object-a');
    labelA.setAttribute('x', (labels.A.x - ox).toFixed(1));
    labelA.setAttribute('y', (labels.A.y - AXIS_Y).toFixed(1));
    labelA.setAttribute('text-anchor', labels.A.anchor);

    const labelB = $('#optics-object-b');
    labelB.setAttribute('x', (labels.B.x - ox).toFixed(1));
    labelB.setAttribute('y', (labels.B.y - AXIS_Y).toFixed(1));
    labelB.setAttribute('text-anchor', labels.B.anchor);

    // Image arrow + de-collided A′ / B′
    let imageMarkup = '';
    if (state.imageType !== 'infinity' && ix !== null && Number.isFinite(realY) && ix > 10 && ix < WIDTH - 12) {
      const kind = state.imageType === 'virtual' ? 'virtual' : 'real';
      const direction = realY < AXIS_Y ? 1 : -1;
      const tipH = Math.min(16, Math.max(9, Math.abs(realY - AXIS_Y) * 0.42));
      imageMarkup += `<g class="optics-image-arrow ${kind}">${svgLine(ix, AXIS_Y, ix, realY + tipH * 0.4 * direction, 'optics-image')}<polygon class="optics-image" points="${ix.toFixed(1)},${realY.toFixed(1)} ${(ix - 8.5).toFixed(1)},${(realY + tipH * direction).toFixed(1)} ${(ix + 8.5).toFixed(1)},${(realY + tipH * direction).toFixed(1)}"/>`;
      if (labels.APrime) imageMarkup += `<text x="${labels.APrime.x.toFixed(1)}" y="${labels.APrime.y.toFixed(1)}" text-anchor="${labels.APrime.anchor}" class="optics-point-label image">A′</text>`;
      if (labels.BPrime) imageMarkup += `<text x="${labels.BPrime.x.toFixed(1)}" y="${labels.BPrime.y.toFixed(1)}" text-anchor="${labels.BPrime.anchor}" class="optics-point-label image">B′</text>`;
      imageMarkup += '</g>';
    }
    $('#optics-image-layer').innerHTML = imageMarkup;

    // Screen spot + de-collided ẢNH RÕ / ẢNH MỜ badge
    const spot = $('#optics-screen-footprint');
    if (footprint && footprint.x > 16 && footprint.x < 710) {
      const spotY = Math.min(310, Math.max(58, footprint.y));
      const spotR = Math.min(35, Math.max(3.5, footprint.blurRadius));
      const sl = labels.spotLabel;
      const pill = sl
        ? `<rect class="optics-spot-pill${footprint.focused ? ' is-focused' : ''}" x="${(sl.box.left - 5).toFixed(1)}" y="${(sl.box.top - 2).toFixed(1)}" width="${(sl.box.width + 10).toFixed(1)}" height="${(sl.box.height + 5).toFixed(1)}" rx="6"/><text x="${sl.x.toFixed(1)}" y="${sl.y.toFixed(1)}" text-anchor="${sl.anchor}" class="optics-spot-label${footprint.focused ? ' is-focused' : ''}">${sl.text}</text>`
        : '';
      spot.innerHTML = `<circle class="optics-projected-spot" cx="${footprint.x.toFixed(1)}" cy="${spotY.toFixed(1)}" r="${spotR.toFixed(1)}"/>${pill}`;
    } else {
      spot.innerHTML = '';
    }

    // Focal marks (F, F′, 2F, 2F′) with de-collided labels
    $('#optics-marks').innerHTML = labels.marks.map(m => {
      const tick = `<line class="optics-focus${m.major ? '' : ' minor'}" x1="${m.x.toFixed(1)}" y1="${AXIS_Y - (m.major ? 8 : 5)}" x2="${m.x.toFixed(1)}" y2="${AXIS_Y + (m.major ? 8 : 5)}"/>`;
      const lbl = m.placed
        ? `<text x="${m.placed.x.toFixed(1)}" y="${m.placed.y.toFixed(1)}" text-anchor="${m.placed.anchor}" class="optics-mark-label${m.major ? '' : ' minor'}">${m.label}</text>`
        : '';
      return tick + lbl;
    }).join('');

    renderRuler();
    $('#optics-object-handle').setAttribute('transform', `translate(${ox}, ${AXIS_Y})`);
    $('#optics-focus-handle').setAttribute('transform', `translate(${LENS_X + focalX}, ${AXIS_Y})`);
    $('#optics-focus-handle').setAttribute('aria-valuenow', String(params.focalLength));
    $('#optics-focus-handle').setAttribute('aria-valuetext', `Tiêu cự ${format(params.focalLength)} mét`);
    const objDy = oy - AXIS_Y;
    $('#optics-object-line').setAttribute('y2', String(objDy + 6));
    $('#optics-object-tip').setAttribute('points', `0,${objDy} -9,${objDy + 17} 9,${objDy + 17}`);
    $('#optics-object-handle').setAttribute('aria-valuenow', String(params.objectDistance));
    $('#optics-object-handle').setAttribute('aria-valuetext', `Vật cách thấu kính ${format(params.objectDistance)} mét`);
    $('#optics-screen').setAttribute('aria-valuetext', `Màn cách thấu kính ${format(screenDistance)} mét`);
    $('#optics-screen').setAttribute('transform', `translate(${sx}, ${AXIS_Y})`);
    $('#optics-screen').setAttribute('aria-valuenow', String(screenDistance));
    $('#optics-screen').classList.toggle('in-focus', isScreenFocused(state.imageDistance, screenDistance));
    $('#optics-object-caption').setAttribute('x', String(clamp(ox, 70, 250)));
    $('#optics-screen-caption').setAttribute('x', String(clamp(sx, 440, 640)));
    const type = state.imageType === 'real' ? 'Ảnh thật' : state.imageType === 'virtual' ? 'Ảnh ảo' : 'Ảnh ở vô cực';
    $('#optics-di').textContent = state.imageDistance === null ? '∞' : format(state.imageDistance);
    $('#optics-mag').textContent = state.magnification === null ? '∞' : format(Math.abs(state.magnification)); // h′/h as a ratio of lengths; orientation is shown separately
    $('#optics-hi').textContent = state.imageHeight === null ? '—' : format(Math.abs(state.imageHeight), 3);
    $('#optics-type').textContent = type;
    $('#optics-orientation').textContent = state.magnification === null ? '' : state.magnification < 0 ? 'ngược chiều' : 'cùng chiều';
    $('#optics-equation').textContent = state.imageDistance === null ? 'Vật đặt tại tiêu điểm: các tia ló song song; ảnh ở vô cực.' : `1/f = 1/d + 1/d′ · ${format(1 / params.focalLength)} = ${format(1 / params.objectDistance)} + ${format(1 / state.imageDistance)} m⁻¹ · h′/h = |d′|/d = ${format(Math.abs(state.magnification))}`;
    const focused = isScreenFocused(state.imageDistance, screenDistance);
    $('#optics-focus-state').textContent = focused ? '✓ Ảnh thật đã hội tụ trên màn' : state.imageType === 'virtual' ? 'Ảnh ảo · màn không hứng được' : state.imageType === 'infinity' ? 'Ảnh ở vô cực' : 'Di chuyển màn để lấy nét';
    $('#optics-status').textContent = focused ? 'Vị trí màn trùng với ảnh thật.' : state.imageType === 'virtual' ? 'Tia ló phân kỳ. Đường kéo dài gặp nhau bên trái thấu kính.' : state.imageType === 'infinity' ? 'Không có vị trí màn hữu hạn để hứng ảnh.' : 'Hãy kéo màn đến giao điểm của hai tia ló.';
    for (const key of Object.keys(OPTICS_DEFAULTS)) { $(`[data-optics-param="${key}"]`).textContent = `${format(params[key])} m`; }
    if (state.imageDistance === null) { graph.cursor.setAttribute('visibility', 'hidden'); graph.dot.setAttribute('visibility', 'hidden'); graph.live.textContent = `d = ${format(params.objectDistance)} m · d′ → ∞ tại tiêu diện`; }
    else { graph.cursor.removeAttribute('visibility'); graph.dot.removeAttribute('visibility'); graph.update(params.objectDistance); }
  }
  function update(next, { fit = false } = {}) {
    try {
      model = createThinLens(next); params = { ...model.parameters };
      if (fit && !drag) scale = calculateFitScale(params, model.imageDistance, screenDistance);
      for (const key of Object.keys(OPTICS_DEFAULTS)) $(`#optics-${key}`).value = String(params[key]);
      if (drag) graph.update(params.objectDistance); else graph.setModel(model); render(); persist();
    } catch (error) { $('#optics-status').textContent = error.message; }
  }
  const pointer = (e) => { const matrix = stage.getScreenCTM(); return matrix ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse()) : null; };
  for (const key of Object.keys(OPTICS_DEFAULTS)) $(`#optics-${key}`).addEventListener('input', e => update({ ...params, [key]: Number(e.target.value) }, { fit: true }), { signal: abort.signal });
  holdTouchOnHandles(stage, '[data-object-handle],[data-screen-handle],[data-focus-handle]', abort.signal);
  stage.addEventListener('pointerdown', e => {
    const target = e.target.closest('[data-object-handle],[data-screen-handle],[data-focus-handle]');
    if (!target || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = pointer(e); if (!p) return;
    drag = { id: e.pointerId, kind: target.hasAttribute('data-object-handle') ? 'object' : target.hasAttribute('data-focus-handle') ? 'focus' : 'screen', point: p, scale, objectDistance: params.objectDistance, focalLength: params.focalLength, screenDistance };
    stage.setPointerCapture(e.pointerId); e.preventDefault(); target.focus({ preventScroll: true });
  }, { signal: abort.signal });
  stage.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return; const p = pointer(e); if (!p) return;
    const difference = (p.x - drag.point.x) / drag.scale;
    if (drag.kind === 'object') update({ ...params, objectDistance: quantize(drag.objectDistance - difference, .02, 2) });
    else if (drag.kind === 'focus') update({ ...params, focalLength: quantize(drag.focalLength + difference, .02, 1) });
    else { screenDistance = quantize(drag.screenDistance + difference, .02, 2); render(); persist(); }
  }, { signal: abort.signal });
  const end = e => { if (drag?.id !== e.pointerId) return; drag = null; graph.setModel(model); render(); try { stage.releasePointerCapture(e.pointerId); } catch {/* already released */ } };
  stage.addEventListener('pointerup', end, { signal: abort.signal }); stage.addEventListener('pointercancel', end, { signal: abort.signal }); stage.addEventListener('lostpointercapture', e => { if (drag?.id !== e.pointerId) return; drag = null; graph.setModel(model); render(); persist(); }, { signal: abort.signal });
  scene.registerCleanup(() => { if (drag) { try { if (stage.hasPointerCapture?.(drag.id)) stage.releasePointerCapture(drag.id); } catch {/* detached target */ } drag = null; } });
  stage.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault(); const delta = e.key === 'ArrowRight' ? .01 : -.01;
    if (e.target.closest('[data-screen-handle]')) { screenDistance = quantize(screenDistance + delta, .02, 2); render(); persist(); }
    else if (e.target.closest('[data-focus-handle]')) update({ ...params, focalLength: quantize(params.focalLength + delta, .02, 1) });
    else update({ ...params, objectDistance: quantize(params.objectDistance - delta, .02, 2) });
  }, { signal: abort.signal });
  main.querySelectorAll('[data-optics-preset]').forEach(button => button.addEventListener('click', () => {
    const preset = button.dataset.opticsPreset;
    const focalLength = .1, objectDistance = preset === 'real' ? .3 : preset === 'virtual' ? .05 : .1;
    update({ ...params, focalLength, objectDistance }, { fit: true });
  }, { signal: abort.signal }));
  $('#optics-show-rays').addEventListener('change', event => { raysVisible = event.target.checked; render(); }, { signal: abort.signal });
  $('#optics-fit').addEventListener('click', () => { scale = calculateFitScale(params, model.imageDistance, screenDistance); render(); }, { signal: abort.signal });
  $('#optics-align').addEventListener('click', () => {
    if (model.imageDistance === null || model.imageDistance <= 0) { $('#optics-status').textContent = 'Ảnh ảo hoặc ở vô cực không thể hứng trên màn.'; return; }
    screenDistance = clamp(model.imageDistance, .02, 2); scale = calculateFitScale(params, model.imageDistance, screenDistance); render(); persist();
  }, { signal: abort.signal });
  graph.setModel(model); render(); resizeHitTargets();
  context.activeSimulation = () => ({ id, parameters: { ...params }, state: { time: params.objectDistance, playing: false, rate: 1 }, measurements: model.at(params.objectDistance), graphs: ['imageDistance'] });
  return () => { hitObserver?.disconnect(); abort.abort(); scene.destroy(); if (context.visualScene === scene) context.visualScene = null; context.activeSimulation = null; };
}
