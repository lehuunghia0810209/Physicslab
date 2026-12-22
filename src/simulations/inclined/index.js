import './inclined.css';
import '../simulation-first-half.css';
import { createInclinedPlane, DEFAULT_INCLINED } from '../../core/inclined.js';
import { format } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { GraphRenderer } from '../../engines/graph.js';
import { quantizeParameter, clampSceneValue } from '../../core/direct-manipulation.js';
import { createInclineRelease, TRACK_LENGTH } from '../../core/incline-release.js';
import { holdTouchOnHandles } from '../../core/svg-touch-target.js';
import {
  INCLINED_VIEW,
  BLOCK_HALF_W,
  BLOCK_H,
  rampLengthForAngle,
  computeRampGeometry,
  inclinedMassPlate,
  clampLabelPoint
} from './scene-layout.js';

export function mount(main, context) {
  const { progress } = context;
  const id = 'inclined-plane';
  const saved = progress.get().sessions[id];
  let params = { ...DEFAULT_INCLINED };
  try { if (saved?.parameters) params = createInclinedPlane(saved.parameters).parameters; } catch { /* invalid saved session */ }
  let model = createInclinedPlane(params);
  let releasePosition = Number.isFinite(saved?.setup?.releasePosition) ? clampSceneValue(saved.setup.releasePosition, 0, 9.5) : 0;
  let animation = createInclineRelease(model, releasePosition);
  let showVectors = true; // forces are the point of the lesson: visible by default
  const abort = new AbortController();
  progress.visit(id, 'Khám phá mặt phẳng nghiêng');

  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">CƠ HỌC · LỚP 10</p><h1>Mặt phẳng nghiêng</h1><p>Kéo góc dốc, đặt xe ở vị trí muốn thả rồi quan sát lực và chuyển động.</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
  <div class="simulation-layout physics-first-layout"><section class="simulation-workbench"><div class="viewport-panel physics-first-panel"><div class="viewport-top"><span class="tag">THÍ NGHIỆM TƯƠNG TÁC · CƠ HỌC</span><strong id="inclined-clock">t = 0 s</strong></div>
  <div class="inclined-visual physics-stage physics-first-inclined-stage" id="plane-visual">
    <svg id="inclined-scene" viewBox="0 0 ${INCLINED_VIEW.width} ${INCLINED_VIEW.height}" role="group" aria-label="Mặt phẳng nghiêng, kéo tay nắm ở đầu dốc để thay đổi góc và dùng nút Chạy để vật trượt">
      <defs><linearGradient id="ramp-shade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#318e81"/><stop offset="1" stop-color="#14575d"/></linearGradient></defs>
      <g id="inclined-grid"></g><path id="ramp-face" class="ramp-face"/><path id="ramp-surface" class="ramp-surface"/><g id="inclined-ticks"></g><path id="inclined-stop" class="inclined-stop"/>
      <path id="inclined-angle-arc" class="inclined-angle-arc"/><text id="inclined-angle-arc-label" class="inclined-angle-arc-label"></text><line id="inclined-angle-leader" class="inclined-angle-leader"/>
      <g id="inclined-moving-block"><rect x="${-BLOCK_HALF_W}" y="${-BLOCK_H}" width="${BLOCK_HALF_W * 2}" height="${BLOCK_H}" rx="8" class="inclined-block"/><rect id="inclined-block-plate" class="inclined-block-plate" rx="4"/><text id="inclined-block-mass" text-anchor="middle" class="inclined-block-text">m</text></g><g id="inclined-vector-markers"></g>
      <g id="inclined-cart-grip" tabindex="0" role="slider" aria-label="Di chuyển xe đến vị trí thả trên máng" aria-valuemin="0" aria-valuemax="9.5" aria-valuenow="0"><circle r="56" class="inclined-cart-hit"/><circle r="10" class="inclined-cart-ring"/></g>
      <g id="inclined-grip" tabindex="0" role="slider" aria-label="Kéo lên hoặc xuống để đổi góc dốc" aria-valuemin="5" aria-valuemax="80" aria-valuenow="30"><circle r="56" class="inclined-grip-hit"/><circle r="19" class="inclined-grip-ring"/><path d="M-8 0H8M0 -8V8"/></g>
      <text id="inclined-angle-text" class="inclined-angle-text"></text><text x="18" y="24" class="inclined-info">Dốc 10 m · không cản KK</text>
    </svg>
    <p class="inclined-gesture-hint">Kéo (+) chỉnh góc · kéo chấm trên xe chọn vị trí thả.</p>
  </div>
  <div class="inclined-quick-actions"><button class="button secondary" type="button" data-inclined-preset="15">Dốc nhẹ 15°</button><button class="button secondary" type="button" data-inclined-preset="35">Dốc 35°</button><button class="button secondary" type="button" data-inclined-preset="55">Dốc 55°</button><label class="inclined-vector-toggle"><input type="checkbox" id="inclined-show-vectors" checked> Hiện các lực</label></div>
  <div class="mechanics-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="pause-simulation">Tạm dừng</button><button class="button secondary" id="reset-time">Đặt lại vị trí xe</button><label class="speed-control">Tốc độ <select id="playback-rate"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div><div class="measurement-strip inclined-measurements physics-first-meters"><div><span>Gia tốc</span><strong id="result-accel">0</strong><small>m/s²</small></div><div><span>Lực xuống dốc</span><strong id="result-force">0</strong><small>N</small></div><div><span>Phản lực</span><strong id="result-normal">0</strong><small>N</small></div><div><span>Ma sát</span><strong id="result-friction">0</strong><small>N</small></div><div><span>Vận tốc</span><strong id="result-velocity">0</strong><small>m/s</small></div><div><span>Đã trượt</span><strong id="result-distance">0</strong><small>m</small></div></div>
  <label class="timeline-label" for="scrubber">Tua thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" value="0" aria-label="Thời gian mô phỏng">
  </div></section><aside class="control-panel physics-first-controls"><div class="control-heading"><h2>Thiết lập mặt phẳng</h2><span>SI</span></div><div class="parameters">
  ${[['angle', 'Góc nghiêng α', 5, 80, 1, '°'], ['mass', 'Khối lượng m', 1, 30, .5, 'kg'], ['gravity', 'Trọng trường g', 1, 25, .1, 'm/s²'], ['mu', 'Hệ số ma sát μ', 0, 1.2, .05, '']].map(([key, label, min, max, step, unit]) => `<div class="parameter"><label for="${key}">${label}</label><input id="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${params[key]}"><span data-value="${key}">${params[key]} ${unit}</span></div>`).join('')}
  </div><button class="button secondary" id="reset">Khôi phục cấu hình</button><p id="result-state" class="helper-text" role="status"></p><p id="result-threshold" class="helper-text"></p><details class="assumptions"><summary>Giả định của mô hình</summary><ul><li>Ma sát nghỉ tự cân bằng thành phần trọng lực đến ngưỡng μN.</li><li>Vật thả không vận tốc đầu, xét dọc mặt phẳng nghiêng dài 10 m.</li><li>Sau khi bắt đầu trượt, gia tốc không đổi a = g(sin α − μcos α).</li><li>Cuối dốc có chặn: vật dừng hẳn (va chạm mềm). Khi nằm trên chặn: Fₘₛₙ + Q = P·sinα với Fₘₛₙ ≤ μN (bài toán không xác định tĩnh); hình vẽ trường hợp Fₘₛₙ = μN, tức Q nhỏ nhất.</li></ul></details></aside></div>
  <section class="panel inclined-graph-section"><div class="section-heading"><div><h2>Quan sát vận tốc</h2><p>Thời gian và tốc độ được lấy từ phương trình chuyển động thẳng biến đổi đều trên mặt dốc.</p></div></div><div id="sample-graph" class="graph-card"></div></section>`;

  const graph = new GraphRenderer(main.querySelector('#sample-graph'), { key: 'velocity', label: 'Vận tốc khi trượt · v–t', unit: 'm/s' });
  const clock = main.querySelector('#inclined-clock');
  const stage = main.querySelector('#inclined-scene');
  const grip = main.querySelector('#inclined-grip');
  const cartGrip = main.querySelector('#inclined-cart-grip');
  const scrub = main.querySelector('#scrubber');
  const play = main.querySelector('#play');
  const timeline = new Timeline(animation.duration, frame, () => { if (animation.at(animation.duration).distance > 0) progress.complete(id); persist(); });

  function persist() { progress.session(id, { parameters: { ...params }, time: timeline.state.get().time, setup: { releasePosition } }); }
  function redrawRamp(time) {
    const state = animation.at(time);
    const traveled = clampSceneValue(state.position / TRACK_LENGTH, 0, 1);
    const geom = computeRampGeometry(params.angle, traveled);
    const { theta, cos, sin, start, end, stop, block, grip: gripPt, cartGrip: cartPt, nx, ny } = geom;

    main.querySelector('#ramp-face').setAttribute('d', `M${start.x} ${start.y}L${end.x.toFixed(1)} ${end.y.toFixed(1)}L${end.x.toFixed(1)} ${start.y}Z`);
    main.querySelector('#ramp-surface').setAttribute('d', `M${start.x} ${start.y}L${end.x.toFixed(1)} ${end.y.toFixed(1)}`);

    // Subtle 0 m / 5 m / 10 m marks along the underside of the ramp
    const ticks = [0, 5, 10].map(m => {
      const f = m / TRACK_LENGTH;
      const tx = end.x + (stop.x - end.x) * f;
      const ty = end.y + (stop.y - end.y) * f;
      const ox = -nx * 7, oy = -ny * 7;
      return `<line x1="${tx.toFixed(1)}" y1="${ty.toFixed(1)}" x2="${(tx + ox).toFixed(1)}" y2="${(ty + oy).toFixed(1)}" class="inclined-tick"/>`
        + (m !== 0 && (m !== 5 || (geom.length >= 280 && !showVectors)) ? `<text x="${(tx + ox * 2.5).toFixed(1)}" y="${(ty + oy * 2.5 + 3).toFixed(1)}" text-anchor="middle" class="inclined-tick-label">${m} m</text>` : '');
    }).join('');
    main.querySelector('#inclined-ticks').innerHTML = ticks;

    const sx = stop.x - BLOCK_HALF_W * cos, sy = stop.y + BLOCK_HALF_W * sin;
    main.querySelector('#inclined-stop').setAttribute('d', `M${sx.toFixed(1)} ${sy.toFixed(1)}L${(sx - 42 * sin).toFixed(1)} ${(sy - 42 * cos).toFixed(1)}`);
    main.querySelector('#inclined-moving-block').setAttribute('transform', `translate(${block.x.toFixed(1)} ${(block.y - 2).toFixed(1)}) rotate(${-params.angle})`);
    const massText = `${params.mass.toLocaleString('vi-VN')} kg`;
    const plate = inclinedMassPlate(massText);
    const plateEl = main.querySelector('#inclined-block-plate');
    plateEl.setAttribute('x', plate.x.toFixed(1));
    plateEl.setAttribute('y', plate.y.toFixed(1));
    plateEl.setAttribute('width', plate.width.toFixed(1));
    plateEl.setAttribute('height', plate.height.toFixed(1));
    const massEl = main.querySelector('#inclined-block-mass');
    massEl.setAttribute('x', plate.textX.toFixed(1));
    massEl.setAttribute('y', plate.textY.toFixed(1));
    massEl.textContent = massText;
    if (plate.textLength) {
      massEl.setAttribute('textLength', plate.textLength.toFixed(1));
      massEl.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    } else {
      massEl.removeAttribute('textLength');
      massEl.removeAttribute('lengthAdjust');
    }

    grip.setAttribute('transform', `translate(${gripPt.x.toFixed(1)} ${gripPt.y.toFixed(1)})`);
    main.querySelector('#inclined-angle-leader').setAttribute('x1', end.x.toFixed(1));
    main.querySelector('#inclined-angle-leader').setAttribute('y1', end.y.toFixed(1));
    main.querySelector('#inclined-angle-leader').setAttribute('x2', gripPt.x.toFixed(1));
    main.querySelector('#inclined-angle-leader').setAttribute('y2', gripPt.y.toFixed(1));

    cartGrip.setAttribute('transform', `translate(${cartPt.x.toFixed(1)} ${cartPt.y.toFixed(1)})`);
    cartGrip.setAttribute('aria-valuenow', String(releasePosition));
    grip.setAttribute('aria-valuenow', String(params.angle));

    main.querySelector('#inclined-angle-text').setAttribute('x', String(INCLINED_VIEW.width - 18));
    main.querySelector('#inclined-angle-text').setAttribute('y', '28');
    main.querySelector('#inclined-angle-text').setAttribute('text-anchor', 'end');
    main.querySelector('#inclined-angle-text').textContent = `α = ${format(params.angle, 0)}°`;

    const arcR = 54;
    main.querySelector('#inclined-angle-arc').setAttribute('d', `M${start.x + arcR} ${start.y}A${arcR} ${arcR} 0 0 0 ${(start.x + arcR * cos).toFixed(1)} ${(start.y - arcR * sin).toFixed(1)}`);
    const arcLabel = main.querySelector('#inclined-angle-arc-label');
    arcLabel.setAttribute('x', (start.x + (arcR + 16) * Math.cos(theta / 2)).toFixed(1));
    arcLabel.setAttribute('y', (start.y - (arcR + 16) * Math.sin(theta / 2) + 4).toFixed(1));
    arcLabel.textContent = traveled > .72 ? '' : `${format(params.angle, 0)}°`;

    if (showVectors) {
      // One scale for every force (94 px = P). Axes: Ox down the slope, Oy along the outward normal.
      const ux = -cos, uy = sin;
      const cx = block.x + nx * (BLOCK_H / 2), cy = block.y - 2 + ny * (BLOCK_H / 2);
      const weight = params.mass * params.gravity;
      const maxP = Math.min(96, INCLINED_VIEW.height - cy - 18);
      const pLen = Math.max(58, maxP);
      const k = pLen / weight;
      const arrow = (x, y, dx, dy, len, cls, label, plainLen, lx = 8, ly = 4, anchor = 'start') => {
        if (!(len > 1)) return '';
        const ex = x + dx * len, ey = y + dy * len, h = Math.min(12, len * .45), w = h * .5;
        let out = `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(ex - dx * h * .8).toFixed(1)}" y2="${(ey - dy * h * .8).toFixed(1)}" class="iv ${cls}"/><path d="M${ex.toFixed(1)},${ey.toFixed(1)}L${(ex - dx * h - dy * w).toFixed(1)},${(ey - dy * h + dx * w).toFixed(1)}L${(ex - dx * h + dy * w).toFixed(1)},${(ey - dy * h - dx * w).toFixed(1)}Z" class="ih ${cls}"/>`;
        if (label) {
          const pt = clampLabelPoint(ex + lx, ey + ly, anchor, plainLen);
          out += `<text x="${pt.x.toFixed(1)}" y="${pt.y.toFixed(1)}" text-anchor="${anchor}" class="it ${cls}">${label}</text>`;
        }
        return out;
      };
      const px = cx + ux * model.gravityComponent * k, py = cy + uy * model.gravityComponent * k;
      const qx = cx - nx * model.normal * k, qy = cy - ny * model.normal * k;
      const yAxisEndX = cx + nx * 116, yAxisEndY = Math.max(54, cy + ny * 116);
      const pxStr = `Px = ${format(model.gravityComponent)} N`;
      const pyStr = `Py = ${format(model.normal)} N`;
      const pStr = `P = ${format(weight)} N`;
      const nStr = `N = ${format(model.normal)} N`;
      const fStr = `Fms = ${format(state.friction)} N`;
      const qStr = `Q >= ${format(state.stopForce)} N`;
      main.querySelector('#inclined-vector-markers').innerHTML =
        `<line x1="${(cx - ux * 74).toFixed(1)}" y1="${(cy - uy * 74).toFixed(1)}" x2="${(cx + ux * 112).toFixed(1)}" y2="${(cy + uy * 112).toFixed(1)}" class="inclined-axis"/>`
        + `<line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${yAxisEndX.toFixed(1)}" y2="${yAxisEndY.toFixed(1)}" class="inclined-axis"/>`
        + `<line x1="${cx.toFixed(1)}" y1="${(cy + pLen).toFixed(1)}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" class="inclined-guide"/><line x1="${cx.toFixed(1)}" y1="${(cy + pLen).toFixed(1)}" x2="${qx.toFixed(1)}" y2="${qy.toFixed(1)}" class="inclined-guide"/>`
        + arrow(cx, cy, ux, uy, model.gravityComponent * k, 'inclined-component', `P<tspan class="it-sub" dy="4">x</tspan><tspan dy="-4"> = ${format(model.gravityComponent)} N</tspan>`, pxStr.length, -10, 4, 'end')
        + arrow(cx, cy, -nx, -ny, model.normal * k, 'inclined-component', `P<tspan class="it-sub" dy="4">y</tspan><tspan dy="-4"> = ${format(model.normal)} N</tspan>`, pyStr.length, 10, 14, 'start')
        + arrow(cx, cy, 0, 1, pLen, 'inclined-gravity', `P = ${format(weight)} N`, pStr.length, -10, 4, 'end')
        + arrow(block.x, block.y - 2, nx, ny, model.normal * k, 'inclined-normal', `N = ${format(model.normal)} N`, nStr.length, -10, -4, 'end')
        + arrow(block.x, block.y - 2, -ux, -uy, state.friction * k, 'inclined-friction', `F<tspan class="it-sub" dy="4">ms${state.frictionKind === 'kinetic' ? 't' : 'n'}</tspan><tspan dy="-4"> ${state.stopForce > 0 ? '≤' : '='} ${format(state.friction)} N</tspan>`, fStr.length, -nx * 18 + 6, -ny * 18 + 6, 'start')
        + arrow(block.x + ux * BLOCK_HALF_W + nx * 12, block.y - 2 + uy * BLOCK_HALF_W + ny * 12, -ux, -uy, state.stopForce * k, 'inclined-stop-force', `Q<tspan class="it-sub" dy="4">chặn</tspan><tspan dy="-4"> ≥ ${format(state.stopForce)} N</tspan>`, qStr.length, 10, -6, 'start')
        + `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.8" class="inclined-cg"/><text x="18" y="42" class="inclined-axis-label">Tỉ lệ lực: P = ${format(weight)} N</text>`;
    } else main.querySelector('#inclined-vector-markers').replaceChildren();

    main.querySelector('#result-velocity').textContent = format(state.velocity);
    main.querySelector('#result-distance').textContent = format(state.distance);
    main.querySelector('#result-accel').textContent = format(state.acceleration);
    main.querySelector('#result-friction').textContent = state.stopForce > 0 ? `≤ ${format(state.friction)}` : format(state.friction);
    const status = state.atEnd && model.moving ? `Vật chạm chặn với vận tốc ${format(Math.sqrt(2 * model.acceleration * (TRACK_LENGTH - releasePosition)))} m/s rồi dừng hẳn (va chạm mềm). Trên chặn: v = 0, a = 0, ΣF = 0 và Fₘₛₙ + Q = P·sinα = ${format(model.gravityComponent)} N. Cách chia giữa hai lực không xác định được từ cân bằng (Fₘₛₙ ≤ μN), nên Q ≥ ${format(state.stopForce)} N; hình vẽ trường hợp Fₘₛₙ = μN.`
      : model.moving ? 'Vật trượt xuống: hợp lực hướng xuống dốc, ma sát trượt Fₘₛₜ = μN.' : 'Vật đứng yên: ma sát nghỉ cân bằng thành phần trọng lực.';
    const statusEl = main.querySelector('#result-state'); if (statusEl.textContent !== status) statusEl.textContent = status;
  }
  function frame(time) {
    const state = animation.at(time);
    clock.textContent = `t = ${format(state.t)} s`;
    scrub.value = String((time / Math.max(animation.duration, 1e-8)) * 1000);
    main.querySelector('#duration-label').textContent = `0 → ${format(animation.duration)} s`;
    play.textContent = timeline.state.get().playing ? 'Đang chạy' : state.t >= animation.duration ? 'Chạy lại' : 'Chạy';
    redrawRamp(time); graph.update(time);
  }
  function syncParameters() {
    for (const [key, unit] of [['angle', '°'], ['mass', 'kg'], ['gravity', 'm/s²'], ['mu', '']]) {
      main.querySelector(`#${key}`).value = String(params[key]);
      main.querySelector(`[data-value="${key}"]`).textContent = `${format(params[key], key === 'angle' ? 0 : 2)} ${unit}`;
    }
    main.querySelector('#result-force').textContent = format(model.gravityComponent);
    main.querySelector('#result-normal').textContent = format(model.normal);
    main.querySelector('#result-threshold').textContent = `F∥ = ${format(model.gravityComponent)} N · Fma sát = ${format(model.friction)} N`;
  }
  function apply(next) {
    try {
      const candidate = createInclinedPlane(next);
      model = candidate; params = { ...model.parameters }; animation = createInclineRelease(model, releasePosition);
      syncParameters(); graph.setModel(animation); timeline.reset(animation.duration); frame(0); persist();
    } catch (error) { main.querySelector('#result-state').textContent = error.message; }
  }
  for (const key of ['angle', 'mass', 'gravity', 'mu']) main.querySelector(`#${key}`).addEventListener('input', event => apply({ ...params, [key]: Number(event.target.value) }), { signal: abort.signal });
  const toScene = e => { const matrix = stage.getScreenCTM(); return matrix ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse()) : null; };
  let drag = null;
  holdTouchOnHandles(stage, '#inclined-grip,#inclined-cart-grip', abort.signal);
  grip.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return; const pt = toScene(e); if (!pt) return;
    drag = { id: e.pointerId, kind: 'angle', start: pt, angle: params.angle };
    stage.setPointerCapture(e.pointerId); e.preventDefault();
  }, { signal: abort.signal });
  cartGrip.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return; const pt = toScene(e); if (!pt) return;
    drag = { id: e.pointerId, kind: 'cart', start: pt, releasePosition, angle: params.angle };
    stage.setPointerCapture(e.pointerId); e.preventDefault();
  }, { signal: abort.signal });
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; const pt = toScene(e); if (!pt) return;
    if (drag.kind === 'angle') {
      const angle = quantizeParameter(clampSceneValue((drag.angle - (pt.y - drag.start.y) * .28 - 5) / 75, 0, 1), { min: 5, max: 80, step: 1 });
      if (angle !== params.angle) apply({ ...params, angle });
    } else {
      const theta = drag.angle * Math.PI / 180;
      const downX = -Math.cos(theta), downY = Math.sin(theta);
      const pixelTravel = (pt.x - drag.start.x) * downX + (pt.y - drag.start.y) * downY;
      const rampLen = rampLengthForAngle(drag.angle);
      const next = clampSceneValue(Math.round((drag.releasePosition + pixelTravel * TRACK_LENGTH / rampLen) * 10) / 10, 0, 9.5);
      if (next !== releasePosition) { releasePosition = next; animation = createInclineRelease(model, releasePosition); graph.setModel(animation); timeline.reset(animation.duration); frame(0); persist(); }
    }
  }, { signal: abort.signal });
  const endDrag = e => { if (!drag || e.pointerId !== drag.id) return; drag = null; try { stage.releasePointerCapture(e.pointerId); } catch {/* capture lost */ } };
  stage.addEventListener('pointerup', endDrag, { signal: abort.signal });
  stage.addEventListener('pointercancel', endDrag, { signal: abort.signal });
  stage.addEventListener('lostpointercapture', () => { drag = null; }, { signal: abort.signal });
  grip.addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); apply({ ...params, angle: clampSceneValue(params.angle + (['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : -1), 5, 80) }); }, { signal: abort.signal });
  cartGrip.addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); releasePosition = clampSceneValue(Math.round((releasePosition + (['ArrowRight', 'ArrowDown'].includes(e.key) ? .1 : -.1)) * 10) / 10, 0, 9.5); animation = createInclineRelease(model, releasePosition); graph.setModel(animation); timeline.reset(animation.duration); persist(); }, { signal: abort.signal });
  main.querySelectorAll('[data-inclined-preset]').forEach(button => button.addEventListener('click', () => apply({ ...params, angle: Number(button.dataset.inclinedPreset) }), { signal: abort.signal }));
  main.querySelector('#inclined-show-vectors').addEventListener('change', e => { showVectors = e.target.checked; redrawRamp(timeline.state.get().time); }, { signal: abort.signal });
  main.querySelector('#reset').addEventListener('click', () => apply({ ...DEFAULT_INCLINED }), { signal: abort.signal });
  main.querySelector('#reset-time').addEventListener('click', () => { releasePosition = 0; animation = createInclineRelease(model, releasePosition); graph.setModel(animation); timeline.reset(animation.duration); persist(); }, { signal: abort.signal });
  main.querySelector('#play').addEventListener('click', () => timeline.state.get().playing ? timeline.pause() : timeline.play(), { signal: abort.signal });
  main.querySelector('#pause-simulation').addEventListener('click', () => timeline.pause(), { signal: abort.signal });
  scrub.addEventListener('input', event => timeline.seek(Number(event.target.value) / 1000 * animation.duration), { signal: abort.signal });
  main.querySelector('#playback-rate').addEventListener('change', event => timeline.rate(Number(event.target.value)), { signal: abort.signal });
  const unsubscribe = timeline.state.subscribe(() => { play.textContent = timeline.state.get().playing ? 'Đang chạy' : 'Chạy'; });
  syncParameters(); graph.setModel(animation); timeline.seek(saved?.time ?? 0); frame(timeline.state.get().time);
  // Shared studio controls (teacher pause, Step) read playback state through this hook.
  context.activeSimulation = () => ({ id, parameters: { ...params }, state: timeline.state.get(), measurements: animation.at(timeline.state.get().time) });
  return () => { persist(); unsubscribe(); abort.abort(); timeline.destroy(); context.activeSimulation = null; };
}
