import '../../styles/mechanics.css';
import './inclined.css';
import { createInclinedPlane, DEFAULT_INCLINED } from '../../core/inclined.js';
import { format } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { setMarkup } from '../../engines/svg.js';
import { GraphRenderer } from '../../engines/graph.js';
import { quantizeParameter, clampSceneValue } from '../../core/direct-manipulation.js';
import { createInclineRelease, TRACK_LENGTH } from '../../core/incline-release.js';
import { holdTouchOnHandles } from '../../core/svg-touch-target.js';
import { apparatusMarkup } from '../../engines/apparatus.js';
import {
  INCLINED_VIEW,
  BLOCK_HALF_W,
  BLOCK_H,
  rampLengthForAngle,
  computeRampGeometry,
  clampLabelPoint
} from './scene-layout.js';

const STROBE_STEPS = 8;

function labelBox(x, y, anchor, plainLen) {
  const w = Math.max(18, plainLen * 7.6);
  const left = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
  return { left, right: left + w, top: y - 13, bottom: y + 3 };
}

function overlaps(a, b, pad = 4) {
  return !(a.right + pad <= b.left || b.right + pad <= a.left || a.bottom + pad <= b.top || b.bottom + pad <= a.top);
}

function pickForceLabel(candidates, plainLen, placed, obstacles) {
  let best = null;
  let bestScore = Infinity;
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    const pt = clampLabelPoint(c.x, c.y, c.anchor, plainLen);
    const box = labelBox(pt.x, pt.y, c.anchor, plainLen);
    const labelHits = placed.reduce((n, o) => n + (overlaps(box, o, 4) ? 1 : 0), 0);
    const obsHits = obstacles.reduce((n, o) => n + (overlaps(box, o, 3) ? 1 : 0), 0);
    const clamped = Math.hypot(pt.x - c.x, pt.y - c.y) > 4 ? 1 : 0;
    const score = labelHits * 120 + obsHits * 35 + clamped * 15 + i * 0.2;
    if (score < bestScore) { bestScore = score; best = { x: pt.x, y: pt.y, anchor: c.anchor, box }; }
    if (score === 0) break;
  }
  placed.push(best.box);
  return best;
}

export function mount(main, context) {
  const { progress } = context;
  const id = 'inclined-plane';
  const saved = progress.get().sessions[id];
  let params = { ...DEFAULT_INCLINED };
  try { if (saved?.parameters) params = createInclinedPlane(saved.parameters).parameters; } catch { /* invalid saved session */ }
  let model = createInclinedPlane(params);
  let releasePosition = Number.isFinite(saved?.setup?.releasePosition) ? clampSceneValue(saved.setup.releasePosition, 0, 9.5) : 0;
  let animation = createInclineRelease(model, releasePosition);
  let showVectors = true;
  const abort = new AbortController();
  progress.visit(id, 'Khám phá mặt phẳng nghiêng');

  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">Cơ học · Lớp 10</p><h1>Mặt phẳng nghiêng</h1><p>Kéo mép bục để đổi góc dốc, đặt thùng gỗ ở vị trí muốn thả rồi quan sát phân tích trọng lực.</p></div><a class="button secondary" href="#/simulations">Thư viện mô phỏng</a></div>
  <div class="simulation-layout physics-first-layout"><section class="simulation-workbench"><div class="viewport-panel physics-first-panel"><div class="viewport-top"><strong id="inclined-clock">t = 0 s</strong></div>
  <div class="inclined-visual physics-stage physics-first-inclined-stage" id="plane-visual">
    <svg id="inclined-scene" viewBox="0 0 ${INCLINED_VIEW.width} ${INCLINED_VIEW.height}" role="group" aria-label="Mặt phẳng nghiêng, kéo tay nắm ở đầu dốc để thay đổi góc và dùng nút Chạy để vật trượt">
      <defs>
        <radialGradient id="inc-shadow"><stop offset="0" stop-color="#0b1211" stop-opacity=".30"/><stop offset="1" stop-color="#0b1211" stop-opacity="0"/></radialGradient>
        <linearGradient id="inc-dock-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1211" stop-opacity=".26"/><stop offset=".16" stop-color="#0b1211" stop-opacity=".04"/><stop offset="1" stop-color="#0b1211" stop-opacity=".12"/></linearGradient>
      </defs>
      <g id="inclined-workshop-env" aria-hidden="true">
        <rect x="-600" y="318" width="${INCLINED_VIEW.width + 1200}" height="300" class="inc-floor"/>
        <line x1="-600" y1="318" x2="${INCLINED_VIEW.width + 600}" y2="318" class="inc-floor-line"/>
      </g>
      <g id="inclined-dock" aria-hidden="true"></g>
      <path id="ramp-face" class="ramp-face"/><g id="inclined-structure" aria-hidden="true"></g><path id="ramp-surface" class="ramp-surface"/><g id="inclined-ticks"></g><g id="inclined-strobe" aria-hidden="true"></g><path id="inclined-stop" class="inclined-stop"/><path id="inclined-stop-pad" class="inc-stop-pad" aria-hidden="true"/>
      <path id="inclined-angle-arc" class="inclined-angle-arc"/><text id="inclined-angle-arc-label" class="inclined-angle-arc-label"></text><line id="inclined-angle-leader" class="inclined-angle-leader"/>
      <g id="inclined-moving-block">
        <ellipse cx="0" cy="1.5" rx="45" ry="4.5" fill="url(#inc-shadow)"/>
        <g id="inclined-crate-sprite">${apparatusMarkup('wood-block', 0, 0, { scale: 0.74 })}</g>
        <text id="inclined-block-mass" x="22" y="-33" text-anchor="middle" class="inclined-block-text">m</text>
      </g>
      <g id="inclined-vector-markers"></g>
      <g id="inclined-cart-grip" tabindex="0" role="slider" aria-label="Di chuyển thùng gỗ đến vị trí thả trên ván" aria-valuemin="0" aria-valuemax="9.5" aria-valuenow="0"><circle r="28" class="inclined-cart-hit"/><circle r="9" class="inclined-cart-ring"/><circle r="2.2" class="inclined-grip-dot"/></g>
      <g id="inclined-grip" tabindex="0" role="slider" aria-label="Kéo lên hoặc xuống để đổi góc dốc" aria-valuemin="5" aria-valuemax="80" aria-valuenow="30"><circle r="28" class="inclined-grip-hit"/><circle r="10" class="inclined-grip-ring"/><circle r="2.5" class="inclined-grip-dot"/></g>
      <text id="inclined-angle-text" class="inclined-angle-text"></text><text x="16" y="22" class="inclined-info">Ván 10 m, bỏ qua lực cản khí</text><text id="inclined-strobe-label" x="16" y="40" class="inclined-info"></text>
    </svg>
    <p class="inclined-gesture-hint">Kéo vòng ở mép bục để chỉnh góc dốc · kéo vòng trên thùng gỗ để chọn vị trí thả.</p>
  </div>
  <div class="inclined-quick-actions"><button class="button secondary" type="button" data-inclined-preset="15">Dốc nhẹ 15°</button><button class="button secondary" type="button" data-inclined-preset="35">Dốc 35°</button><button class="button secondary" type="button" data-inclined-preset="55">Dốc 55°</button><label class="inclined-vector-toggle"><input type="checkbox" id="inclined-show-vectors" checked> Hiện các lực</label></div>
  <div class="mechanics-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="pause-simulation">Tạm dừng</button><button class="button secondary" id="reset-time">Đặt lại vị trí xe</button><label class="speed-control">Tốc độ <select id="playback-rate"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div><div class="measurement-strip inclined-measurements physics-first-meters"><div><span>Gia tốc</span><strong id="result-accel">0</strong><small>m/s²</small></div><div><span>Lực xuống dốc</span><strong id="result-force">0</strong><small>N</small></div><div><span>Phản lực</span><strong id="result-normal">0</strong><small>N</small></div><div><span>Ma sát</span><strong id="result-friction">0</strong><small>N</small></div><div><span>Vận tốc</span><strong id="result-velocity">0</strong><small>m/s</small></div><div><span>Đã trượt</span><strong id="result-distance">0</strong><small>m</small></div></div>
  <label class="timeline-label" for="scrubber">Tua thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" value="0" aria-label="Thời gian mô phỏng">
  </div></section><aside class="control-panel physics-first-controls"><div class="control-heading"><h2>Thiết lập mặt phẳng</h2></div><div class="parameters">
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

  function release(value) {
    const next = clampSceneValue(Math.round(value * 10) / 10, 0, 9.5); if (next === releasePosition) return;
    releasePosition = next; animation = createInclineRelease(model, releasePosition); graph.setModel(animation); timeline.reset(animation.duration); frame(0); persist();
  }
  function persist() { progress.session(id, { parameters: { ...params }, time: timeline.state.get().time, setup: { releasePosition } }); }

  function redrawRamp(time) {
    const state = animation.at(time);
    const traveled = clampSceneValue(state.position / TRACK_LENGTH, 0, 1);
    const geom = computeRampGeometry(params.angle, traveled);
    const { theta, cos, sin, length, start, end, stop, block, grip: gripPt, cartGrip: cartPt, nx, ny } = geom;

    main.querySelector('#ramp-face').setAttribute('d', `M${start.x} ${start.y}L${end.x.toFixed(1)} ${end.y.toFixed(1)}L${end.x.toFixed(1)} ${start.y}Z`);
    main.querySelector('#ramp-surface').setAttribute('d', `M${start.x} ${start.y}L${end.x.toFixed(1)} ${end.y.toFixed(1)}`);

    // Simple quiet loading dock / delivery-truck bed whose deck height follows the plank's upper end.
    const dockX = end.x;
    const dockW = INCLINED_VIEW.width - dockX + 600; // runs past the frame on wide stages
    const deckH = Math.min(14, Math.max(8, start.y - end.y));
    const wallY = end.y + deckH;
    const wallH = Math.max(0, start.y - wallY);
    const dockMarkup =
      `<ellipse cx="${start.x}" cy="${start.y + 1.5}" rx="28" ry="4" fill="url(#inc-shadow)"/>`
      + (wallH > 1
        ? `<rect class="inc-dock-wall" x="${(dockX + 6).toFixed(1)}" y="${wallY.toFixed(1)}" width="${Math.max(0, dockW - 6).toFixed(1)}" height="${wallH.toFixed(1)}"/>`
          + `<rect class="inc-dock-bumper" x="${(dockX + 1).toFixed(1)}" y="${wallY.toFixed(1)}" width="5" height="${Math.min(30, wallH).toFixed(1)}" rx="1"/>`
          + `<rect x="${(dockX + 6).toFixed(1)}" y="${wallY.toFixed(1)}" width="${Math.max(0, dockW - 6).toFixed(1)}" height="${wallH.toFixed(1)}" fill="url(#inc-dock-shade)"/>`
          + [62, 124, 186, 248].map(x => `<path class="inc-dock-joint" d="M${(dockX + x).toFixed(1)} ${wallY.toFixed(1)}V${start.y}"/>`).join('')
        : '')
      + `<rect class="inc-dock-deck" x="${(dockX - 2).toFixed(1)}" y="${end.y.toFixed(1)}" width="${(dockW + 2).toFixed(1)}" height="${deckH.toFixed(1)}" rx="1"/>`
      + `<line class="inc-dock-edge" x1="${(dockX - 2).toFixed(1)}" y1="${end.y.toFixed(1)}" x2="${INCLINED_VIEW.width + 600}" y2="${end.y.toFixed(1)}"/>`;
    setMarkup(main.querySelector('#inclined-dock'), dockMarkup);

    // Blender beech ramp board scaled to the exact ramp length.
    setMarkup(main.querySelector('#inclined-structure'), apparatusMarkup('ramp-board', start.x, start.y, {
      rotate: -params.angle,
      scaleX: Number((length / 620).toFixed(4)),
      scaleY: 1.05
    }));

    // Subtle distance marks along the plank (0 m, 5 m, 10 m).
    const ticks = [0, 5, 10].map(m => {
      const f = m / TRACK_LENGTH;
      const tx = end.x + (stop.x - end.x) * f;
      const ty = end.y + (stop.y - end.y) * f;
      const ox = -nx * 14, oy = -ny * 14;
      const tickEndX = tx - nx * 20, tickEndY = ty - ny * 20;
      let labelMarkup = '';
      if (m === 10 && traveled <= 0.72) {
        labelMarkup = `<text x="${stop.x.toFixed(1)}" y="${(start.y + 18).toFixed(1)}" text-anchor="middle" class="inclined-tick-label">10 m</text>`;
      } else if (m === 5 && length >= 310 && !showVectors) {
        labelMarkup = `<text x="${(tickEndX - nx * 10).toFixed(1)}" y="${(tickEndY - ny * 10 + 4).toFixed(1)}" text-anchor="middle" class="inclined-tick-label">5 m</text>`;
      }
      return `<line x1="${(tx + ox).toFixed(1)}" y1="${(ty + oy).toFixed(1)}" x2="${tickEndX.toFixed(1)}" y2="${tickEndY.toFixed(1)}" class="inclined-tick"/>` + labelMarkup;
    }).join('');
    setMarkup(main.querySelector('#inclined-ticks'), ticks);

    // Positions at equal time steps: the gaps widen because the crate speeds up.
    const slideTime = model.moving ? animation.duration : 0;
    let strobe = '';
    for (let i = 0; slideTime > 0 && i <= STROBE_STEPS && i * slideTime / STROBE_STEPS < time - 1e-6; i++) {
      const f = animation.at(i * slideTime / STROBE_STEPS).position / TRACK_LENGTH;
      strobe += `<circle cx="${(end.x + (stop.x - end.x) * f - nx * 7).toFixed(1)}" cy="${(end.y + (stop.y - end.y) * f - ny * 7).toFixed(1)}" r="3" class="inclined-strobe-dot"/>`;
    }
    setMarkup(main.querySelector('#inclined-strobe'), strobe);
    main.querySelector('#inclined-strobe-label').textContent = strobe ? `Dấu vị trí mỗi Δt = ${format(slideTime / STROBE_STEPS)} s` : '';

    // End-stop at foot of track (10 m).
    const sx = stop.x - BLOCK_HALF_W * cos, sy = stop.y + BLOCK_HALF_W * sin;
    main.querySelector('#inclined-stop').setAttribute('d', `M${sx.toFixed(1)} ${sy.toFixed(1)}L${(sx - 38 * sin).toFixed(1)} ${(sy - 38 * cos).toFixed(1)}`);
    const padX = sx + 3.5 * cos, padY = sy - 3.5 * sin;
    main.querySelector('#inclined-stop-pad').setAttribute('d', `M${(padX - 4 * sin).toFixed(1)} ${(padY - 4 * cos).toFixed(1)}L${(padX - 33 * sin).toFixed(1)} ${(padY - 33 * cos).toFixed(1)}`);

    // Crate sprite & mass text in the arrow-free uphill-top corner.
    main.querySelector('#inclined-moving-block').setAttribute('transform', `translate(${block.x.toFixed(1)} ${block.y.toFixed(1)}) rotate(${-params.angle})`);
    main.querySelector('#inclined-block-mass').textContent = `${params.mass.toLocaleString('vi-VN').replace(/\./g, '\u00a0')} kg`;

    // Calm handles on the dock lip (angle) and crate top (release position).
    grip.setAttribute('transform', `translate(${gripPt.x.toFixed(1)} ${gripPt.y.toFixed(1)})`);
    main.querySelector('#inclined-angle-leader').setAttribute('x1', end.x.toFixed(1));
    main.querySelector('#inclined-angle-leader').setAttribute('y1', end.y.toFixed(1));
    main.querySelector('#inclined-angle-leader').setAttribute('x2', gripPt.x.toFixed(1));
    main.querySelector('#inclined-angle-leader').setAttribute('y2', gripPt.y.toFixed(1));

    cartGrip.setAttribute('transform', `translate(${cartPt.x.toFixed(1)} ${cartPt.y.toFixed(1)})`);
    cartGrip.setAttribute('aria-valuenow', String(releasePosition));
    grip.setAttribute('aria-valuenow', String(params.angle));

    const angleText = main.querySelector('#inclined-angle-text');
    angleText.setAttribute('x', String(INCLINED_VIEW.width - 16));
    angleText.setAttribute('y', '24');
    angleText.setAttribute('text-anchor', 'end');
    angleText.innerHTML = `<tspan class="inc-sym">α</tspan> = ${format(params.angle, 0)}°`;

    // Angle α arc at the foot of the ramp.
    const arcR = 54;
    main.querySelector('#inclined-angle-arc').setAttribute('d', `M${start.x + arcR} ${start.y}A${arcR} ${arcR} 0 0 0 ${(start.x + arcR * cos).toFixed(1)} ${(start.y - arcR * sin).toFixed(1)}`);
    const arcLabel = main.querySelector('#inclined-angle-arc-label');
    const arcLabelX = start.x + (arcR + 14) * Math.cos(theta / 2);
    const arcLabelY = start.y - (arcR + 14) * Math.sin(theta / 2) + 4;
    arcLabel.setAttribute('x', arcLabelX.toFixed(1));
    arcLabel.setAttribute('y', arcLabelY.toFixed(1));
    arcLabel.innerHTML = traveled > .72 ? '' : '<tspan class="inc-sym">α</tspan>';

    if (showVectors) {
      // Star of the scene: decomposition of P into Px and Py with dashed parallelogram, right-angle mark, and equal angle α.
      const ux = -cos, uy = sin; // down-slope unit vector
      const ix = -nx, iy = -ny;  // inward normal unit vector (sin, cos)
      const cx = block.x + nx * (BLOCK_H / 2), cy = block.y + ny * (BLOCK_H / 2);
      const weight = params.mass * params.gravity;
      const maxP = Math.min(114, INCLINED_VIEW.height - cy - 16);
      const pLen = Math.max(68, maxP);
      const k = pLen / weight;

      const pxLen = model.gravityComponent * k;
      const pyLen = model.normal * k;
      const pxTip = { x: cx + ux * pxLen, y: cy + uy * pxLen };
      const pyTip = { x: cx + ix * pyLen, y: cy + iy * pyLen };
      const pTip = { x: cx, y: cy + pLen };
      const yAxisEndX = cx + nx * Math.min(118, pyLen + 26);
      const yAxisEndY = Math.max(20, cy + ny * Math.min(118, pyLen + 26));

      // Right-angle mark at pyTip (corner between Py and dashed leg pyTip -> pTip).
      let rightAngleMarkup = '';
      if (pxLen >= 13 && pyLen >= 13) {
        const sq = Math.min(9.5, pxLen * 0.4, pyLen * 0.4);
        const r1x = pyTip.x - ix * sq, r1y = pyTip.y - iy * sq;
        const r2x = r1x + ux * sq, r2y = r1y + uy * sq;
        const r3x = pyTip.x + ux * sq, r3y = pyTip.y + uy * sq;
        rightAngleMarkup = `<path class="inc-right-angle" d="M${r1x.toFixed(1)},${r1y.toFixed(1)} L${r2x.toFixed(1)},${r2y.toFixed(1)} L${r3x.toFixed(1)},${r3y.toFixed(1)}"/>`;
      }

      // Equal angle α arc between P (straight down) and Py (inward normal).
      const pArcR = Math.min(34, Math.max(12, pyLen * 0.55));
      const pArcStartX = cx, pArcStartY = cy + pArcR;
      const pArcEndX = cx + pArcR * sin, pArcEndY = cy + pArcR * cos;
      const midA = theta / 2;
      const pAlphaX = params.angle < 16 ? pArcEndX + 10 : cx + (pArcR + 12) * Math.sin(midA);
      const pAlphaY = params.angle < 16 ? pArcEndY + 2 : cy + (pArcR + 12) * Math.cos(midA) + 4;
      const pAngleMarkup =
        `<path class="inclined-angle-arc" d="M${pArcStartX.toFixed(1)},${pArcStartY.toFixed(1)} A${pArcR.toFixed(1)},${pArcR.toFixed(1)} 0 0 0 ${pArcEndX.toFixed(1)},${pArcEndY.toFixed(1)}"/>`
        + `<text class="inclined-angle-arc-label" x="${pAlphaX.toFixed(1)}" y="${pAlphaY.toFixed(1)}" text-anchor="middle"><tspan class="inc-sym">α</tspan></text>`;

      const placed = [labelBox(pAlphaX, pAlphaY, 'middle', 2)];
      const halfX = BLOCK_HALF_W * cos + BLOCK_H / 2 * sin;
      const halfY = BLOCK_HALF_W * sin + BLOCK_H / 2 * cos;
      const obstacles = [
        { left: cx - halfX, right: cx + halfX, top: cy - halfY, bottom: cy + halfY },
        { left: gripPt.x - 18, right: gripPt.x + 18, top: gripPt.y - 18, bottom: gripPt.y + 18 },
        { left: cartPt.x - 14, right: cartPt.x + 14, top: cartPt.y - 14, bottom: cartPt.y + 14 },
        { left: INCLINED_VIEW.width - 78, right: INCLINED_VIEW.width - 6, top: 6, bottom: 34 },
        { left: 8, right: 215, top: 6, bottom: 48 }
      ];
      if (traveled <= .72) obstacles.push(labelBox(arcLabelX, arcLabelY, 'start', 2));

      const specs = [
        { key: 'px', x: cx, y: cy, dx: ux, dy: uy, len: pxLen, cls: 'inclined-component', label: '<tspan class="inc-sym">P</tspan><tspan class="it-sub" dy="3">x</tspan><tspan dy="-3">&#8203;</tspan>', plain: 'Px' },
        { key: 'py', x: cx, y: cy, dx: ix, dy: iy, len: pyLen, cls: 'inclined-component', label: '<tspan class="inc-sym">P</tspan><tspan class="it-sub" dy="3">y</tspan><tspan dy="-3">&#8203;</tspan>', plain: 'Py' },
        { key: 'p', x: cx, y: cy, dx: 0, dy: 1, len: pLen, cls: 'inclined-gravity', label: '<tspan class="inc-sym">P</tspan>', plain: 'P' },
        { key: 'n', x: block.x, y: block.y, dx: nx, dy: ny, len: pyLen, cls: 'inclined-normal', label: '<tspan class="inc-sym">N</tspan>', plain: 'N' },
        { key: 'f', x: block.x, y: block.y, dx: -ux, dy: -uy, len: state.friction * k, cls: state.frictionKind === 'static' ? 'inclined-friction is-static' : 'inclined-friction', label: `<tspan class="inc-sym">F</tspan><tspan class="it-sub" dy="3">ms${state.frictionKind === 'kinetic' ? 't' : 'n'}</tspan><tspan dy="-3">&#8203;</tspan>`, plain: 'Fmsn' },
        { key: 'q', x: block.x + ux * BLOCK_HALF_W + nx * 12, y: block.y + uy * BLOCK_HALF_W + ny * 12, dx: -ux, dy: -uy, len: state.stopForce * k, cls: 'inclined-stop-force', label: '<tspan class="inc-sym">Q</tspan>', plain: 'Q' }
      ];

      for (const s of specs) {
        if (!(s.len > 1)) continue;
        const ex = s.x + s.dx * s.len, ey = s.y + s.dy * s.len;
        obstacles.push({ left: ex - 6, right: ex + 6, top: ey - 6, bottom: ey + 6 });
      }

      const drawArrow = s => {
        if (!(s.len > 1)) return '';
        const ex = s.x + s.dx * s.len, ey = s.y + s.dy * s.len;
        const h = Math.min(10.5, s.len * .42), w = h * .38;
        let out = `<line x1="${s.x.toFixed(1)}" y1="${s.y.toFixed(1)}" x2="${(ex - s.dx * h * .82).toFixed(1)}" y2="${(ey - s.dy * h * .82).toFixed(1)}" class="iv ${s.cls}"/>`
          + `<path d="M${ex.toFixed(1)},${ey.toFixed(1)}L${(ex - s.dx * h - s.dy * w).toFixed(1)},${(ey - s.dy * h + s.dx * w).toFixed(1)}L${(ex - s.dx * h + s.dy * w).toFixed(1)},${(ey - s.dy * h - s.dx * w).toFixed(1)}Z" class="ih ${s.cls}"/>`;
        let candidates;
        if (s.key === 'px') {
          candidates = [
            { x: ex - 10, y: ey + 4, anchor: 'end' },
            { x: ex - 10, y: ey - 10, anchor: 'end' },
            { x: ex - 10, y: ey + 16, anchor: 'end' },
            { x: ex + 10, y: ey - 10, anchor: 'start' }
          ];
        } else if (s.key === 'py') {
          candidates = [
            { x: ex + 10, y: ey + 6, anchor: 'start' },
            { x: ex + 10, y: ey - 6, anchor: 'start' },
            { x: ex + 12, y: ey + 18, anchor: 'start' },
            { x: ex - 10, y: ey + 14, anchor: 'end' }
          ];
        } else if (s.key === 'p') {
          candidates = [
            { x: ex - 10, y: ey + 4, anchor: 'end' },
            { x: ex + 10, y: ey + 4, anchor: 'start' },
            { x: ex, y: ey + 16, anchor: 'middle' },
            { x: ex - 10, y: ey - 10, anchor: 'end' }
          ];
        } else if (s.key === 'n') {
          candidates = [
            { x: ex - 10, y: ey - 2, anchor: 'end' },
            { x: ex + 10, y: ey - 2, anchor: 'start' },
            { x: ex, y: ey - 10, anchor: 'middle' },
            { x: ex - 10, y: ey + 12, anchor: 'end' }
          ];
        } else if (s.key === 'f') {
          candidates = [
            { x: ex + 8, y: ey - 8, anchor: 'start' },
            { x: ex - nx * 16 + 6, y: ey - ny * 16 + 6, anchor: 'start' },
            { x: ex + 10, y: ey + 12, anchor: 'start' },
            { x: ex - 10, y: ey - 10, anchor: 'end' }
          ];
        } else {
          candidates = [
            { x: ex + 10, y: ey - 8, anchor: 'start' },
            { x: ex - 10, y: ey - 10, anchor: 'end' },
            { x: ex + 10, y: ey + 12, anchor: 'start' }
          ];
        }
        const pt = pickForceLabel(candidates, s.plain.length, placed, obstacles);
        out += `<text x="${pt.x.toFixed(1)}" y="${pt.y.toFixed(1)}" text-anchor="${pt.anchor}" style="text-anchor:${pt.anchor}" class="it ${s.cls}">${s.label}</text>`;
        return out;
      };

      main.querySelector('#inclined-vector-markers').innerHTML =
        `<line x1="${(cx - ux * 68).toFixed(1)}" y1="${(cy - uy * 68).toFixed(1)}" x2="${(cx + ux * (pxLen + 26)).toFixed(1)}" y2="${(cy + uy * (pxLen + 26)).toFixed(1)}" class="inclined-axis"/>`
        + `<line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${yAxisEndX.toFixed(1)}" y2="${yAxisEndY.toFixed(1)}" class="inclined-axis"/>`
        + `<polygon class="inc-parallelogram-fill" points="${cx.toFixed(1)},${cy.toFixed(1)} ${pxTip.x.toFixed(1)},${pxTip.y.toFixed(1)} ${pTip.x.toFixed(1)},${pTip.y.toFixed(1)} ${pyTip.x.toFixed(1)},${pyTip.y.toFixed(1)}"/>`
        + `<line x1="${pTip.x.toFixed(1)}" y1="${pTip.y.toFixed(1)}" x2="${pxTip.x.toFixed(1)}" y2="${pxTip.y.toFixed(1)}" class="inclined-guide"/>`
        + `<line x1="${pTip.x.toFixed(1)}" y1="${pTip.y.toFixed(1)}" x2="${pyTip.x.toFixed(1)}" y2="${pyTip.y.toFixed(1)}" class="inclined-guide"/>`
        + rightAngleMarkup
        + pAngleMarkup
        + specs.map(drawArrow).join('')
        + `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.2" class="inclined-cg"/>`;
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
    main.querySelector('#result-threshold').textContent = `P sin α = ${format(model.gravityComponent)} N · Fma sát = ${format(model.friction)} N`;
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
      release(drag.releasePosition + pixelTravel * TRACK_LENGTH / rampLen);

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
  context.activeSimulation = () => ({ id, parameters: { ...params }, state: timeline.state.get(), measurements: animation.at(timeline.state.get().time), scene: { length: TRACK_LENGTH, release: releasePosition, set: { release } } });
  return () => { persist(); unsubscribe(); abort.abort(); timeline.destroy(); context.activeSimulation = null; };
}
