import './inclined.css';
import '../simulation-first-half.css';
import '../../styles/sim-scenes-a.css';
import { createInclinedPlane, DEFAULT_INCLINED } from '../../core/inclined.js';
import { format } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { setMarkup } from '../../engines/svg.js';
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

function labelBox(x, y, anchor, plainLen) {
  const w = Math.max(24, plainLen * 7.4);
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

function buildBrassProtractor(cx, cy) {
  const rOut = 54, rIn = 32;
  const maxRad = (85 * Math.PI) / 180;
  const x1 = cx + rOut, y1 = cy;
  const x2 = cx + rOut * Math.cos(maxRad), y2 = cy - rOut * Math.sin(maxRad);
  const x3 = cx + rIn * Math.cos(maxRad), y3 = cy - rIn * Math.sin(maxRad);
  const x4 = cx + rIn, y4 = cy;
  const body = `<path class="inc-protractor-body" d="M${x1.toFixed(1)},${y1.toFixed(1)} A${rOut},${rOut} 0 0 0 ${x2.toFixed(1)},${y2.toFixed(1)} L${x3.toFixed(1)},${y3.toFixed(1)} A${rIn},${rIn} 0 0 1 ${x4.toFixed(1)},${y4.toFixed(1)} Z"/>`;
  let ticks = '';
  for (let deg = 5; deg <= 80; deg += 5) {
    const a = (deg * Math.PI) / 180;
    const major = deg % 15 === 0;
    const r0 = major ? rOut - 9 : rOut - 5;
    ticks += `<line class="inc-protractor-tick${major ? ' is-major' : ''}" x1="${(cx + r0 * Math.cos(a)).toFixed(1)}" y1="${(cy - r0 * Math.sin(a)).toFixed(1)}" x2="${(cx + rOut * Math.cos(a)).toFixed(1)}" y2="${(cy - rOut * Math.sin(a)).toFixed(1)}"/>`;
  }
  return body + ticks;
}

function screwMarkup(x, y, angleDeg = 35) {
  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * 2.4, dy = Math.sin(rad) * 2.4;
  return `<circle class="inc-screw-head" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.1"/><line class="inc-screw-slot" x1="${(x - dx).toFixed(1)}" y1="${(y - dy).toFixed(1)}" x2="${(x + dx).toFixed(1)}" y2="${(y + dy).toFixed(1)}"/>`;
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
  let showVectors = true; // forces are the point of the lesson: visible by default
  const abort = new AbortController();
  progress.visit(id, 'Khám phá mặt phẳng nghiêng');

  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">CƠ HỌC · LỚP 10</p><h1>Mặt phẳng nghiêng</h1><p>Kéo góc dốc, đặt xe ở vị trí muốn thả rồi quan sát lực và chuyển động.</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
  <div class="simulation-layout physics-first-layout"><section class="simulation-workbench"><div class="viewport-panel physics-first-panel"><div class="viewport-top"><span class="tag">THÍ NGHIỆM TƯƠNG TÁC · CƠ HỌC</span><strong id="inclined-clock">t = 0 s</strong></div>
  <div class="inclined-visual physics-stage physics-first-inclined-stage" id="plane-visual">
    <svg id="inclined-scene" viewBox="0 0 ${INCLINED_VIEW.width} ${INCLINED_VIEW.height}" role="group" aria-label="Mặt phẳng nghiêng, kéo tay nắm ở đầu dốc để thay đổi góc và dùng nút Chạy để vật trượt">
      <defs>
        <linearGradient id="ramp-shade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--inc-wall-dado)"/><stop offset="1" style="stop-color:var(--inc-wall-dado)"/></linearGradient>
        <linearGradient id="inc-wall-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--inc-wall-top)"/><stop offset="1" style="stop-color:var(--inc-wall-bottom)"/></linearGradient>
        <linearGradient id="inc-wood-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--inc-wood-hi)"/><stop offset=".52" style="stop-color:var(--inc-wood-mid)"/><stop offset="1" style="stop-color:var(--inc-wood-lo)"/></linearGradient>
        <linearGradient id="inc-steel-grad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--inc-steel-lo)"/><stop offset=".35" style="stop-color:var(--inc-steel-hi)"/><stop offset=".7" style="stop-color:var(--inc-steel-mid)"/><stop offset="1" style="stop-color:var(--inc-steel-lo)"/></linearGradient>
        <linearGradient id="inc-brass-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--inc-brass-hi)"/><stop offset=".55" style="stop-color:var(--inc-brass-mid)"/><stop offset="1" style="stop-color:var(--inc-brass-lo)"/></linearGradient>
        <linearGradient id="inc-crate-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--inc-crate-hi)"/><stop offset="1" style="stop-color:var(--inc-crate-lo)"/></linearGradient>
      </defs>
      <g id="inclined-workshop-env" aria-hidden="true">
        <rect x="0" y="0" width="${INCLINED_VIEW.width}" height="304" class="inc-wall-bg"/>
        <line x1="0" y1="214" x2="${INCLINED_VIEW.width}" y2="214" class="inc-wall-dado"/>
        <line x1="120" y1="0" x2="120" y2="214" class="inc-wall-dado"/>
        <line x1="276" y1="0" x2="276" y2="214" class="inc-wall-dado"/>
        <line x1="432" y1="0" x2="432" y2="214" class="inc-wall-dado"/>
        <line x1="588" y1="0" x2="588" y2="214" class="inc-wall-dado"/>
        <rect x="0" y="304" width="${INCLINED_VIEW.width}" height="16" class="inc-bench-top"/>
        <rect x="0" y="320" width="${INCLINED_VIEW.width}" height="40" class="inc-bench-front"/>
        <line x1="0" y1="304" x2="${INCLINED_VIEW.width}" y2="304" class="inc-bench-line"/>
        <line x1="0" y1="320" x2="${INCLINED_VIEW.width}" y2="320" class="inc-bench-line"/>
      </g>
      <g id="inclined-grid"></g><path id="ramp-face" class="ramp-face"/><g id="inclined-structure" aria-hidden="true"></g><path id="ramp-surface" class="ramp-surface"/><g id="inclined-ticks"></g><path id="inclined-stop" class="inclined-stop"/><path id="inclined-stop-pad" class="inc-stop-pad" aria-hidden="true"/>
      <path id="inclined-angle-arc" class="inclined-angle-arc"/><text id="inclined-angle-arc-label" class="inclined-angle-arc-label"></text><line id="inclined-angle-leader" class="inclined-angle-leader"/>
      <g id="inclined-moving-block">
        <rect x="${-BLOCK_HALF_W}" y="${-BLOCK_H}" width="${BLOCK_HALF_W * 2}" height="${BLOCK_H}" rx="3" class="inclined-block"/>
        <line x1="${-BLOCK_HALF_W + 2}" y1="${-BLOCK_H + 16}" x2="${BLOCK_HALF_W - 2}" y2="${-BLOCK_H + 16}" class="inc-crate-seam"/>
        <line x1="${-BLOCK_HALF_W + 2}" y1="${-BLOCK_H + 32}" x2="${BLOCK_HALF_W - 2}" y2="${-BLOCK_H + 32}" class="inc-crate-seam"/>
        <path class="inc-crate-corner" d="M${-BLOCK_HALF_W},${-BLOCK_H} h13 v5 h-8 v8 h-5 Z"/>
        <path class="inc-crate-corner" d="M${BLOCK_HALF_W},${-BLOCK_H} h-13 v5 h8 v8 h5 Z"/>
        <path class="inc-crate-corner" d="M${-BLOCK_HALF_W},0 h13 v-5 h-8 v-8 h-5 Z"/>
        <path class="inc-crate-corner" d="M${BLOCK_HALF_W},0 h-13 v-5 h8 v-8 h5 Z"/>
        <circle class="inc-crate-rivet" cx="${-BLOCK_HALF_W + 9}" cy="${-BLOCK_H + 2.5}" r="1.2"/><circle class="inc-crate-rivet" cx="${-BLOCK_HALF_W + 2.5}" cy="${-BLOCK_H + 9}" r="1.2"/>
        <circle class="inc-crate-rivet" cx="${BLOCK_HALF_W - 9}" cy="${-BLOCK_H + 2.5}" r="1.2"/><circle class="inc-crate-rivet" cx="${BLOCK_HALF_W - 2.5}" cy="${-BLOCK_H + 9}" r="1.2"/>
        <circle class="inc-crate-rivet" cx="${-BLOCK_HALF_W + 9}" cy="-2.5" r="1.2"/><circle class="inc-crate-rivet" cx="${-BLOCK_HALF_W + 2.5}" cy="-9" r="1.2"/>
        <circle class="inc-crate-rivet" cx="${BLOCK_HALF_W - 9}" cy="-2.5" r="1.2"/><circle class="inc-crate-rivet" cx="${BLOCK_HALF_W - 2.5}" cy="-9" r="1.2"/>
        <rect id="inclined-block-plate" class="inclined-block-plate" rx="3"/><text id="inclined-block-mass" text-anchor="middle" class="inclined-block-text">m</text>
      </g><g id="inclined-vector-markers"></g>
      <g id="inclined-cart-grip" tabindex="0" role="slider" aria-label="Di chuyển xe đến vị trí thả trên máng" aria-valuemin="0" aria-valuemax="9.5" aria-valuenow="0"><circle r="56" class="inclined-cart-hit"/><circle r="9" class="inclined-cart-ring"/></g>
      <g id="inclined-grip" tabindex="0" role="slider" aria-label="Kéo lên hoặc xuống để đổi góc dốc" aria-valuemin="5" aria-valuemax="80" aria-valuenow="30"><circle r="56" class="inclined-grip-hit"/><circle r="17" class="inclined-grip-ring"/><path d="M-7 0H7M0 -7V7"/></g>
      <text id="inclined-angle-text" class="inclined-angle-text"></text><text x="18" y="24" class="inclined-info">Dốc 10 m · không cản KK</text>
    </svg>
    <p class="inclined-gesture-hint">Kéo (+) chỉnh góc · kéo vòng trên thùng gỗ chọn vị trí thả.</p>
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
    const { theta, cos, sin, length, start, end, stop, block, grip: gripPt, cartGrip: cartPt, nx, ny } = geom;

    main.querySelector('#ramp-face').setAttribute('d', `M${start.x} ${start.y}L${end.x.toFixed(1)} ${end.y.toFixed(1)}L${end.x.toFixed(1)} ${start.y}Z`);
    main.querySelector('#ramp-surface').setAttribute('d', `M${start.x} ${start.y}L${end.x.toFixed(1)} ${end.y.toFixed(1)}`);

    // Workshop apparatus: base sill, vertical steel support post, brass protractor, and solid timber ramp with end grain & screws.
    const postTopY = end.y + 11;
    const postH = Math.max(0, start.y - 6 - postTopY);
    const collarY = postTopY + postH * 0.48;
    const steelPost = `<rect class="inc-base-shadow" x="${(start.x - 14).toFixed(1)}" y="${start.y}" width="${(end.x - start.x + 34).toFixed(1)}" height="5" rx="2"/>`
      + `<rect class="inc-sill" x="${(start.x - 12).toFixed(1)}" y="${(start.y - 6).toFixed(1)}" width="${(end.x - start.x + 30).toFixed(1)}" height="6" rx="1"/>`
      + (postH > 6
        ? `<rect class="inc-post-shaft" x="${(end.x - 6.5).toFixed(1)}" y="${postTopY.toFixed(1)}" width="13" height="${postH.toFixed(1)}" rx="1"/>`
          + (postH > 54 ? `<rect class="inc-post-collar" x="${(end.x - 9.5).toFixed(1)}" y="${(collarY - 5).toFixed(1)}" width="19" height="10" rx="1.5"/><rect class="inc-post-collar" x="${(end.x + 9.5).toFixed(1)}" y="${(collarY - 2).toFixed(1)}" width="7" height="4" rx="1"/>` : '')
          + `<path class="inc-post-bracket" d="M${(end.x - 11).toFixed(1)},${(postTopY + 6).toFixed(1)} L${(end.x - 9).toFixed(1)},${(end.y - 1).toFixed(1)} L${(end.x + 9).toFixed(1)},${(end.y - 1).toFixed(1)} L${(end.x + 11).toFixed(1)},${(postTopY + 6).toFixed(1)} Z"/>`
        : '')
      + `<rect class="inc-post-flange" x="${(end.x - 16).toFixed(1)}" y="${(start.y - 7).toFixed(1)}" width="32" height="7" rx="1"/>`
      + screwMarkup(end.x - 11, start.y - 3.5, 20) + screwMarkup(end.x + 11, start.y - 3.5, 110);

    const plankH = 20;
    const timberPlank = `<g transform="translate(${start.x} ${start.y}) rotate(${-params.angle})">`
      + `<rect class="inc-timber-body" x="-2" y="0" width="${(length + 4).toFixed(1)}" height="${plankH}" rx="1.2"/>`
      + `<path class="inc-timber-grain" d="M8,5 Q${(length * 0.35).toFixed(1)},3.2 ${(length * 0.65).toFixed(1)},5.6 T${(length - 12).toFixed(1)},4.8"/>`
      + `<path class="inc-timber-grain" d="M12,11 Q${(length * 0.4).toFixed(1)},12.8 ${(length * 0.72).toFixed(1)},10.2 T${(length - 14).toFixed(1)},11.5"/>`
      + `<path class="inc-timber-grain" d="M6,16.2 Q${(length * 0.3).toFixed(1)},14.8 ${(length * 0.6).toFixed(1)},16.8 T${(length - 10).toFixed(1)},15.8"/>`
      // Visible cut end grain at top and foot of timber board.
      + `<polygon class="inc-timber-end" points="${(length + 2).toFixed(1)},0 ${(length + 9).toFixed(1)},3 ${(length + 9).toFixed(1)},${plankH - 2} ${(length + 2).toFixed(1)},${plankH}"/>`
      + `<path class="inc-timber-ring" d="M${(length + 3.5).toFixed(1)},6 Q${(length + 7.5).toFixed(1)},10 ${(length + 3.5).toFixed(1)},14"/>`
      + `<path class="inc-timber-ring" d="M${(length + 5.5).toFixed(1)},8 Q${(length + 8.2).toFixed(1)},10 ${(length + 5.5).toFixed(1)},12"/>`
      + `<polygon class="inc-timber-end" points="-2,0 -7,2.5 -7,${plankH - 2} -2,${plankH}"/>`
      + screwMarkup(12, 10, 40)
      + screwMarkup(length * 0.5, 10, 125)
      + screwMarkup(length - 14, 6.5, 15)
      + screwMarkup(length - 14, 14, 80)
      + `</g>`;

    const brassProtractor = buildBrassProtractor(start.x, start.y)
      + `<circle class="inc-hinge-pin" cx="${start.x}" cy="${start.y}" r="5.5"/>`;

    setMarkup(main.querySelector('#inclined-structure'), steelPost + brassProtractor + timberPlank);

    // 0 m / 5 m / 10 m scale marks positioned clear of the timber face and brass protractor.
    const ticks = [0, 5, 10].map(m => {
      const f = m / TRACK_LENGTH;
      const tx = end.x + (stop.x - end.x) * f;
      const ty = end.y + (stop.y - end.y) * f;
      const ox = -nx * 21, oy = -ny * 21;
      const tickEndX = tx - nx * 27, tickEndY = ty - ny * 27;
      let labelMarkup = '';
      if (m === 10 && traveled <= 0.72) {
        labelMarkup = `<text x="${stop.x.toFixed(1)}" y="${(start.y + 32).toFixed(1)}" text-anchor="middle" class="inclined-tick-label">10 m</text>`;
      } else if (m === 5 && length >= 280 && !showVectors) {
        labelMarkup = `<text x="${(tickEndX - nx * 12).toFixed(1)}" y="${(tickEndY - ny * 12 + 3).toFixed(1)}" text-anchor="middle" class="inclined-tick-label">5 m</text>`;
      }
      return `<line x1="${(tx + ox).toFixed(1)}" y1="${(ty + oy).toFixed(1)}" x2="${tickEndX.toFixed(1)}" y2="${tickEndY.toFixed(1)}" class="inclined-tick"/>` + labelMarkup;
    }).join('');
    setMarkup(main.querySelector('#inclined-ticks'), ticks);

    const sx = stop.x - BLOCK_HALF_W * cos, sy = stop.y + BLOCK_HALF_W * sin;
    main.querySelector('#inclined-stop').setAttribute('d', `M${sx.toFixed(1)} ${sy.toFixed(1)}L${(sx - 42 * sin).toFixed(1)} ${(sy - 42 * cos).toFixed(1)}`);
    const padX = sx + 4 * cos, padY = sy - 4 * sin;
    main.querySelector('#inclined-stop-pad').setAttribute('d', `M${(padX - 4 * sin).toFixed(1)} ${(padY - 4 * cos).toFixed(1)}L${(padX - 36 * sin).toFixed(1)} ${(padY - 36 * cos).toFixed(1)}`);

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
    main.querySelector('#inclined-angle-text').setAttribute('y', '26');
    main.querySelector('#inclined-angle-text').setAttribute('text-anchor', 'end');
    main.querySelector('#inclined-angle-text').textContent = `α = ${format(params.angle, 0)}°`;

    const arcR = 54;
    main.querySelector('#inclined-angle-arc').setAttribute('d', `M${start.x + arcR} ${start.y}A${arcR} ${arcR} 0 0 0 ${(start.x + arcR * cos).toFixed(1)} ${(start.y - arcR * sin).toFixed(1)}`);
    const arcLabel = main.querySelector('#inclined-angle-arc-label');
    const arcLabelX = start.x + (arcR + 18) * Math.cos(theta / 2);
    const arcLabelY = start.y - (arcR + 18) * Math.sin(theta / 2) + 4;
    arcLabel.setAttribute('x', arcLabelX.toFixed(1));
    arcLabel.setAttribute('y', arcLabelY.toFixed(1));
    arcLabel.textContent = traveled > .72 ? '' : `${format(params.angle, 0)}°`;

    if (showVectors) {
      // One scale for every force (up to 96 px = P). Axes: Ox down the slope, Oy along the outward normal.
      const ux = -cos, uy = sin;
      const cx = block.x + nx * (BLOCK_H / 2), cy = block.y - 2 + ny * (BLOCK_H / 2);
      const weight = params.mass * params.gravity;
      const maxP = Math.min(96, INCLINED_VIEW.height - cy - 18);
      const pLen = Math.max(58, maxP);
      const k = pLen / weight;

      const px = cx + ux * model.gravityComponent * k, py = cy + uy * model.gravityComponent * k;
      const qx = cx - nx * model.normal * k, qy = cy - ny * model.normal * k;
      const yAxisEndX = cx + nx * 116, yAxisEndY = Math.max(54, cy + ny * 116);

      // Obstacles to keep force labels clear of block, handles, protractor label, and arrowheads.
      const placed = [];
      // Bounding box of the block as it leans with the ramp.
      const halfX = BLOCK_HALF_W * cos + BLOCK_H / 2 * sin, halfY = BLOCK_HALF_W * sin + BLOCK_H / 2 * cos;
      const obstacles = [
        { left: cx - halfX, right: cx + halfX, top: cy - halfY, bottom: cy + halfY },
        { left: gripPt.x - 24, right: gripPt.x + 24, top: gripPt.y - 24, bottom: gripPt.y + 24 },
        { left: cartPt.x - 14, right: cartPt.x + 14, top: cartPt.y - 14, bottom: cartPt.y + 14 },
        { left: INCLINED_VIEW.width - 96, right: INCLINED_VIEW.width - 8, top: 8, bottom: 38 },
        { left: 10, right: 196, top: 8, bottom: 36 }
      ];
      if (traveled <= .72) obstacles.push(labelBox(arcLabelX, arcLabelY, 'start', 4));

      const specs = [
        { key: 'px', x: cx, y: cy, dx: ux, dy: uy, len: model.gravityComponent * k, cls: 'inclined-component', label: `P<tspan class="it-sub" dy="4">x</tspan><tspan dy="-4"> = ${format(model.gravityComponent)} N</tspan>`, plain: `Px = ${format(model.gravityComponent)} N` },
        { key: 'py', x: cx, y: cy, dx: -nx, dy: -ny, len: model.normal * k, cls: 'inclined-component', label: `P<tspan class="it-sub" dy="4">y</tspan><tspan dy="-4"> = ${format(model.normal)} N</tspan>`, plain: `Py = ${format(model.normal)} N` },
        { key: 'p', x: cx, y: cy, dx: 0, dy: 1, len: pLen, cls: 'inclined-gravity', label: `P = ${format(weight)} N`, plain: `P = ${format(weight)} N` },
        { key: 'n', x: block.x, y: block.y - 2, dx: nx, dy: ny, len: model.normal * k, cls: 'inclined-normal', label: `N = ${format(model.normal)} N`, plain: `N = ${format(model.normal)} N` },
        { key: 'f', x: block.x, y: block.y - 2, dx: -ux, dy: -uy, len: state.friction * k, cls: 'inclined-friction', label: `F<tspan class="it-sub" dy="4">ms${state.frictionKind === 'kinetic' ? 't' : 'n'}</tspan><tspan dy="-4"> ${state.stopForce > 0 ? '≤' : '='} ${format(state.friction)} N</tspan>`, plain: `Fms = ${format(state.friction)} N` },
        { key: 'q', x: block.x + ux * BLOCK_HALF_W + nx * 12, y: block.y - 2 + uy * BLOCK_HALF_W + ny * 12, dx: -ux, dy: -uy, len: state.stopForce * k, cls: 'inclined-stop-force', label: `Q<tspan class="it-sub" dy="4">chặn</tspan><tspan dy="-4"> ≥ ${format(state.stopForce)} N</tspan>`, plain: `Q >= ${format(state.stopForce)} N` }
      ];

      for (const s of specs) {
        if (!(s.len > 1)) continue;
        const ex = s.x + s.dx * s.len, ey = s.y + s.dy * s.len;
        obstacles.push({ left: ex - 7, right: ex + 7, top: ey - 7, bottom: ey + 7 });
      }

      const drawArrow = s => {
        if (!(s.len > 1)) return '';
        const ex = s.x + s.dx * s.len, ey = s.y + s.dy * s.len;
        const h = Math.min(12, s.len * .45), w = h * .5;
        let out = `<line x1="${s.x.toFixed(1)}" y1="${s.y.toFixed(1)}" x2="${(ex - s.dx * h * .8).toFixed(1)}" y2="${(ey - s.dy * h * .8).toFixed(1)}" class="iv ${s.cls}"/><path d="M${ex.toFixed(1)},${ey.toFixed(1)}L${(ex - s.dx * h - s.dy * w).toFixed(1)},${(ey - s.dy * h + s.dx * w).toFixed(1)}L${(ex - s.dx * h + s.dy * w).toFixed(1)},${(ey - s.dy * h - s.dx * w).toFixed(1)}Z" class="ih ${s.cls}"/>`;
        let candidates;
        if (s.key === 'px') {
          candidates = [
            { x: ex - 10, y: ey + 4, anchor: 'end' },
            { x: ex - 10, y: ey - 12, anchor: 'end' },
            { x: ex - 10, y: ey + 18, anchor: 'end' },
            { x: ex + 10, y: ey - 10, anchor: 'start' }
          ];
        } else if (s.key === 'py') {
          candidates = [
            { x: ex + 10, y: ey + 12, anchor: 'start' },
            { x: ex + 10, y: ey - 4, anchor: 'start' },
            { x: ex + 12, y: ey + 24, anchor: 'start' },
            { x: ex - 10, y: ey + 16, anchor: 'end' }
          ];
        } else if (s.key === 'p') {
          candidates = [
            { x: ex - 10, y: ey + 4, anchor: 'end' },
            { x: ex + 10, y: ey + 4, anchor: 'start' },
            { x: ex - 10, y: ey - 12, anchor: 'end' },
            { x: ex, y: ey + 18, anchor: 'middle' }
          ];
        } else if (s.key === 'n') {
          candidates = [
            { x: ex - 10, y: ey - 4, anchor: 'end' },
            { x: ex + 10, y: ey - 4, anchor: 'start' },
            { x: ex - 10, y: ey + 12, anchor: 'end' },
            { x: ex, y: ey - 12, anchor: 'middle' },
            { x: ex - 32, y: ey + 4, anchor: 'end' },
            { x: cx, y: cy - halfY - 10, anchor: 'middle' }
          ];
        } else if (s.key === 'f') {
          candidates = [
            { x: ex - nx * 18 + 8, y: ey - ny * 18 + 8, anchor: 'start' },
            { x: ex + 12, y: ey + 12, anchor: 'start' },
            { x: ex + 12, y: ey - 10, anchor: 'start' },
            { x: ex - 10, y: ey - 12, anchor: 'end' }
          ];
        } else {
          candidates = [
            { x: ex + 10, y: ey - 10, anchor: 'start' },
            { x: ex - 10, y: ey - 12, anchor: 'end' },
            { x: ex + 10, y: ey + 14, anchor: 'start' },
            { x: ex + 10, y: ey - 32, anchor: 'start' }
          ];
        }
        const pt = pickForceLabel(candidates, s.plain.length, placed, obstacles);
        out += `<text x="${pt.x.toFixed(1)}" y="${pt.y.toFixed(1)}" text-anchor="${pt.anchor}" style="text-anchor:${pt.anchor}" class="it ${s.cls}">${s.label}</text>`;
        return out;
      };

      main.querySelector('#inclined-vector-markers').innerHTML =
        `<line x1="${(cx - ux * 74).toFixed(1)}" y1="${(cy - uy * 74).toFixed(1)}" x2="${(cx + ux * 112).toFixed(1)}" y2="${(cy + uy * 112).toFixed(1)}" class="inclined-axis"/>`
        + `<line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${yAxisEndX.toFixed(1)}" y2="${yAxisEndY.toFixed(1)}" class="inclined-axis"/>`
        + `<polygon class="inc-parallelogram-fill" points="${cx.toFixed(1)},${cy.toFixed(1)} ${px.toFixed(1)},${py.toFixed(1)} ${cx.toFixed(1)},${(cy + pLen).toFixed(1)} ${qx.toFixed(1)},${qy.toFixed(1)}"/>`
        + `<line x1="${cx.toFixed(1)}" y1="${(cy + pLen).toFixed(1)}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" class="inclined-guide"/><line x1="${cx.toFixed(1)}" y1="${(cy + pLen).toFixed(1)}" x2="${qx.toFixed(1)}" y2="${qy.toFixed(1)}" class="inclined-guide"/>`
        + specs.map(drawArrow).join('')
        + `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.6" class="inclined-cg"/>`;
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
