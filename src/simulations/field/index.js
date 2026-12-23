import './field.css';
import { ELECTRIC_FIELD_DEFAULTS, measureElectricField } from '../../core/electric-field.js';
import { format } from '../../core/units.js';
import { sampleElectricFieldLines } from '../../core/electric-field-lines.js';
import { minimumSvgHitRadius } from '../../core/svg-touch-target.js';
import { apparatusMarkup } from '../../engines/apparatus.js';
import { computeSuperpositionVectors, testForce } from './field-visuals.js';

const X_MIN = -3.6, X_MAX = 3.6, Y_MIN = -2.4, Y_MAX = 2.4;
const WORLD_W = 880, WORLD_H = 560;
// The table top is what shows inside the 18 px bar of the 'field-frame' sprite.
const PLATE_X = 18, PLATE_Y = 18, PLATE_W = 844, PLATE_H = 524;
// One scale for both axes (px per metre): angles of field lines and of E stay physical.
const PX_PER_M = 92, CX = 440, CY = 280;
const FORCE_LENGTH = 0.78, FORCE_OFFSET = 11;
const xToPx = x => CX + x * PX_PER_M;
const yToPx = y => CY - y * PX_PER_M;
const pxToX = px => (px - CX) / PX_PER_M;
const pxToY = py => (CY - py) / PX_PER_M;
// A little wider than the table, so clipped field lines reach the frame.
const PLATE = { xmin: pxToX(PLATE_X - 6), xmax: pxToX(PLATE_X + PLATE_W + 6), ymin: pxToY(PLATE_Y + PLATE_H + 6), ymax: pxToY(PLATE_Y - 6) };
const signed = value => value < 0 ? `−${Math.abs(value)}` : String(value);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// Seen from straight above: sphere in its insulating cup, sign on top.
function chargeMarkup(charge) {
  const body = charge === 0
    ? '<circle r="30" class="field-neutral-cup"/><circle r="23" class="field-neutral-sphere"/>'
    : apparatusMarkup(charge > 0 ? 'source-positive' : 'source-negative', 0, 0);
  return `<circle cx="5" cy="8" r="39" fill="url(#field-contact-shadow)" pointer-events="none"/>${body}<text y="8" text-anchor="middle" class="field-charge-sign">${charge > 0 ? '+' : charge < 0 ? '−' : '0'}</text>`;
}

function drawArrow(px, py, vec, lineClass, headClass, headLen, headHalf) {
  if (vec.length < 3) return '';
  const ux = vec.dx / vec.length, uy = vec.dy / vec.length;
  const tipX = px + vec.dx, tipY = py + vec.dy;
  const shaftX = tipX - ux * (headLen * 0.72), shaftY = tipY - uy * (headLen * 0.72);
  const p1x = tipX - ux * headLen - uy * headHalf, p1y = tipY - uy * headLen + ux * headHalf;
  const p2x = tipX - ux * headLen + uy * headHalf, p2y = tipY - uy * headLen - ux * headHalf;
  return `<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${shaftX.toFixed(1)}" y2="${shaftY.toFixed(1)}" class="${lineClass}"/><path class="${headClass}" d="M${tipX.toFixed(1)},${tipY.toFixed(1)}L${p1x.toFixed(1)},${p1y.toFixed(1)}L${p2x.toFixed(1)},${p2y.toFixed(1)}Z"/>`;
}

function placeVectorLabel(px, py, vec, placed, obstacles) {
  const ux = vec.dx / vec.length, uy = vec.dy / vec.length;
  const nx = -uy, ny = ux;
  const tipX = px + vec.dx, tipY = py + vec.dy;
  const candidates = [
    [tipX + ux * 16, tipY + uy * 16 + 5],
    [tipX + ux * 6 + nx * 18, tipY + uy * 6 + ny * 18 + 5],
    [tipX + ux * 6 - nx * 18, tipY + uy * 6 - ny * 18 + 5],
    [tipX + ux * 26, tipY + uy * 26 + 5]
  ].map(([x, y]) => [clamp(x, PLATE_X + 26, PLATE_X + PLATE_W - 26), clamp(y, PLATE_Y + 24, PLATE_Y + PLATE_H - 18)]);

  const clear = ([x, y]) =>
    !placed.some(([ox, oy]) => Math.abs(x - ox) < 28 && Math.abs(y - oy) < 18) &&
    !obstacles.some(([ox, oy, r]) => Math.hypot(x - ox, y - oy) < r);

  const chosen = candidates.find(clear) || candidates[0];
  placed.push(chosen);
  return chosen;
}

export function mount(main, { progress }) {
  const saved = progress.get().sessions['electric-field'];
  let charges = ELECTRIC_FIELD_DEFAULTS.map(c => ({ ...c }));
  const savedCharges = [saved?.setup?.charge0, saved?.setup?.charge1];
  if (savedCharges.every(r => r && Number.isFinite(r.x) && Number.isFinite(r.y) && Number.isFinite(r.charge) && Math.abs(r.charge) <= 5)) {
    charges = savedCharges.map(r => ({ x: clamp(r.x, X_MIN + .2, X_MAX - .2), y: clamp(r.y, Y_MIN + .2, Y_MAX - .2), charge: r.charge }));
  }
  const previousProbe = saved?.setup?.probe;
  const probe = {
    x: Number.isFinite(previousProbe?.x) ? clamp(previousProbe.x, -3.4, 3.4) : 0,
    y: Number.isFinite(previousProbe?.y) ? clamp(previousProbe.y, -2.2, 2.2) : 1
  };
  let testCharge = saved?.setup?.testCharge === -1 ? -1 : 1;
  let frame = 0;
  const controller = new AbortController();
  let dragging = null;
  let lineMode = true, vectorMode = true;
  progress.visit('electric-field', 'Khám phá điện trường');

  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">Điện học · Lớp 11</p><h1>Điện trường của điện tích điểm</h1><p>Kéo hai điện tích nguồn trên bàn, rồi đưa điện tích thử <var>q</var>₀ đến một điểm để xem điện trường và lực điện tại đó.</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
    <div class="field-layout"><section class="panel field-workbench"><div class="field-stage-top"><span id="field-status" role="status">Kéo điện tích nguồn hoặc điện tích thử để khảo sát</span></div>
      <svg id="field-stage" class="field-stage" viewBox="0 0 ${WORLD_W} ${WORLD_H}" role="group" aria-label="Bản đồ vector điện trường từ hai điện tích điểm; kéo điện tích thử để đo">
        <defs>
          <radialGradient id="field-plate-bg" cx="50%" cy="46%" r="64%">
            <stop offset="0%" stop-color="var(--plate-top)"/>
            <stop offset="100%" stop-color="var(--plate-edge)"/>
          </radialGradient>
          <radialGradient id="field-contact-shadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="rgba(10,16,16,0.42)"/>
            <stop offset="65%" stop-color="rgba(10,16,16,0.16)"/>
            <stop offset="100%" stop-color="rgba(10,16,16,0)"/>
          </radialGradient>
          <clipPath id="field-plate-clip"><rect x="${PLATE_X}" y="${PLATE_Y}" width="${PLATE_W}" height="${PLATE_H}" rx="4"/></clipPath>
        </defs>
        <rect x="0" y="0" width="${WORLD_W}" height="${WORLD_H}" fill="url(#field-plate-bg)"/>
        <g clip-path="url(#field-plate-clip)">
          <g id="field-grid"></g>
          <g id="field-arrows"></g>
          <g id="field-lines"></g>
          <g id="field-line-arrows" aria-hidden="true"></g>
          <g id="field-probe-vector"></g>
        </g>
        ${apparatusMarkup('field-frame', CX, WORLD_H / 2)}
        <g id="field-objects"></g>
      </svg>
      <div class="field-scene-actions" role="group" aria-label="Tình huống điện trường"><button type="button" data-field-preset="dipole">Lưỡng cực +/−</button><button type="button" data-field-preset="positive">Hai điện tích +</button><button type="button" data-field-preset="negative">Hai điện tích −</button><span class="field-test-charge" role="group" aria-label="Điện tích thử q0"><span>Điện tích thử <var>q</var>₀</span><button type="button" data-test-charge="1">+1 nC</button><button type="button" data-test-charge="-1">−1 nC</button></span><label><input id="field-toggle-lines" type="checkbox" checked> Đường sức</label><label><input id="field-toggle-arrows" type="checkbox" checked> Lưới vectơ</label></div>
      <div class="field-legend"><span><i class="field-legend-line is-line"></i><b>Đường sức</b></span><span><i class="field-legend-line is-e1"></i><b><var>E</var>₁ do <var>q</var>₁</b></span><span><i class="field-legend-line is-e2"></i><b><var>E</var>₂ do <var>q</var>₂</b></span><span><i class="field-legend-line is-sum"></i><b><var>E</var> = <var>E</var>₁ + <var>E</var>₂</b></span><span><i class="field-legend-line is-force"></i><b>Lực <var>F</var> = <var>q</var>₀<var>E</var></b></span></div>
      <p class="field-assumption">Mô hình điện tích điểm trong chân không, các điện tích được giữ cố định và <var>q</var>₀ không làm thay đổi trường của <var>q</var>₁, <var>q</var>₂. Đường sức là hình vẽ, không phải vật chất chuyển động. Chiều dài vectơ chuẩn hóa để dễ đọc; giá trị chính xác hiển thị ở bảng số đo.</p>
    </section><aside class="panel field-controls"><h2>Thiết lập và đo lường</h2>
      <label class="field-control" for="field-charge-0"><span>Điện tích <var>q</var>₁</span><strong id="field-charge-value-0"></strong><input id="field-charge-0" type="range" min="-5" max="5" step="0.5" value="2"></label>
      <label class="field-control" for="field-charge-1"><span>Điện tích <var>q</var>₂</span><strong id="field-charge-value-1"></strong><input id="field-charge-1" type="range" min="-5" max="5" step="0.5" value="-2"></label>
      <h3>Vị trí điện tích thử (m)</h3>
      <label class="field-control" for="field-probe-x"><span>Tọa độ <var>x</var></span><strong id="field-probe-x-value"></strong><input id="field-probe-x" type="range" min="-3.4" max="3.4" step="0.1" value="0"></label>
      <label class="field-control" for="field-probe-y"><span>Tọa độ <var>y</var></span><strong id="field-probe-y-value"></strong><input id="field-probe-y" type="range" min="-2.2" max="2.2" step="0.1" value="1"></label>
      <div class="field-readouts" aria-live="polite"><div><span>|<var>E</var>|</span><strong id="field-magnitude">—</strong><small>V/m</small></div><div><span><var>E</var>ₓ</span><strong id="field-ex">—</strong><small>V/m</small></div><div><span><var>E</var>ᵧ</span><strong id="field-ey">—</strong><small>V/m</small></div><div><span>Điện thế <var>V</var></span><strong id="field-potential">—</strong><small>V</small></div><div class="field-force-readout"><span>Lực lên <var>q</var>₀</span><strong id="field-force">—</strong><small>nN</small></div></div>
      <button class="button secondary full-width" id="field-reset" type="button">Khôi phục điện tích</button>
      <details class="field-theory" open><summary>Công thức và giả định</summary><p><b><var>E</var></b> = Σ <var>k</var><var>q</var>ᵢ<b><var>r</var></b>ᵢ/|<var>r</var>ᵢ|³; <var>V</var> = Σ <var>k</var><var>q</var>ᵢ/|<var>r</var>ᵢ|. Hằng số <var>k</var> ≈ 8,99 × 10⁹ N·m²/C². Đơn vị cường độ điện trường V/m (1 V/m = 1 N/C). 1 nC = 10⁻⁹ C.</p><p>Không lấy mẫu ngay trên điện tích vì cường độ tiến tới vô cực.</p></details>
    </aside></div>`;

  const stage = main.querySelector('#field-stage');
  const grid = main.querySelector('#field-grid');
  const arrows = main.querySelector('#field-arrows');
  const objects = main.querySelector('#field-objects');
  const paths = main.querySelector('#field-lines');
  const lineArrows = main.querySelector('#field-line-arrows');
  const probeVector = main.querySelector('#field-probe-vector');

  objects.innerHTML = `<g data-charge="0" class="field-charge" role="slider" tabindex="0" aria-label="Vị trí điện tích 1" aria-valuemin="-3.4" aria-valuemax="3.4" aria-valuenow="-1.2"><circle r="30" class="field-hit"/><g class="field-charge-art"></g><text y="50" text-anchor="middle" class="field-q-label"></text></g>
    <g data-charge="1" class="field-charge" role="slider" tabindex="0" aria-label="Vị trí điện tích 2" aria-valuemin="-3.4" aria-valuemax="3.4" aria-valuenow="1.2"><circle r="30" class="field-hit"/><g class="field-charge-art"></g><text y="50" text-anchor="middle" class="field-q-label"></text></g>
    <g data-probe="1" class="field-probe" role="slider" tabindex="0" aria-label="Vị trí điện tích thử" aria-valuemin="-3.4" aria-valuemax="3.4" aria-valuenow="0"><circle r="26" class="field-hit"/><circle cx="3" cy="5" r="23" fill="url(#field-contact-shadow)" pointer-events="none"/>${apparatusMarkup('test-charge', 0, 0)}<text y="5.5" text-anchor="middle" class="field-test-sign"></text></g>`;

  function resizeHitTargets() {
    const matrix = stage.getScreenCTM();
    const scaleX = matrix ? Math.hypot(matrix.a, matrix.b) : 0;
    const scaleY = matrix ? Math.hypot(matrix.c, matrix.d) : 0;
    const radius = minimumSvgHitRadius(Math.min(scaleX, scaleY));
    objects.querySelectorAll('.field-hit').forEach(hit => hit.setAttribute('r', String(radius)));
  }
  const hitObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resizeHitTargets) : null;
  hitObserver?.observe(stage);
  window.addEventListener('resize', resizeHitTargets, { signal: controller.signal });

  charges.forEach((charge, i) => { main.querySelector(`#field-charge-${i}`).value = charge.charge; });

  // Engraved table: 0.5 m and 1 m lines; numbers run along the frame, clear of the vectors.
  const gridParts = [];
  for (let x = -4.5; x <= 4.5; x += 0.5) {
    const px = xToPx(x).toFixed(1), whole = Number.isInteger(x);
    gridParts.push(`<line x1="${px}" x2="${px}" y1="${PLATE_Y}" y2="${PLATE_Y + PLATE_H}" class="${x === 0 ? 'field-axis-line' : whole ? 'field-grid-line is-metre' : 'field-grid-line'}"/>`);
    if (whole) gridParts.push(`<text x="${px}" y="${PLATE_Y + PLATE_H - 8}" text-anchor="middle" class="field-scale-text">${signed(x)}</text>`);
  }
  for (let y = -2.5; y <= 2.5; y += 0.5) {
    const py = yToPx(y).toFixed(1), whole = Number.isInteger(y);
    gridParts.push(`<line x1="${PLATE_X}" x2="${PLATE_X + PLATE_W}" y1="${py}" y2="${py}" class="${y === 0 ? 'field-axis-line' : whole ? 'field-grid-line is-metre' : 'field-grid-line'}"/>`);
    if (whole) gridParts.push(`<text x="${PLATE_X + 9}" y="${Number(py) + 4}" class="field-scale-text">${signed(y)}</text>`);
  }
  gridParts.push(`<text x="${PLATE_X + PLATE_W - 9}" y="${PLATE_Y + PLATE_H - 8}" text-anchor="end" class="field-scale-text"><tspan class="field-sci">x</tspan> (m)</text>`);
  gridParts.push(`<text x="${PLATE_X + 9}" y="${PLATE_Y + 19}" class="field-scale-text"><tspan class="field-sci">y</tspan> (m)</text>`);
  grid.innerHTML = gridParts.join('');

  const chargeSignCache = [null, null];

  function persist() {
    progress.session('electric-field', { setup: { charge0: { ...charges[0] }, charge1: { ...charges[1] }, probe: { ...probe }, testCharge } });
  }

  // One redraw per screen frame while something is dragged.
  function scheduleRedraw() {
    frame ||= requestAnimationFrame(() => { frame = 0; redraw(); });
  }

  function redraw() {
    paths.style.display = lineMode ? '' : 'none';
    lineArrows.style.display = lineMode ? '' : 'none';
    arrows.style.display = vectorMode ? '' : 'none';

    const lineHeads = [];
    const fieldLines = lineMode ? sampleElectricFieldLines(charges, { bounds: PLATE }) : [];
    for (const points of fieldLines) {
      const cumulative = [0];
      for (let i = 1; i < points.length; i++) {
        cumulative.push(cumulative[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
      }
      const total = cumulative[cumulative.length - 1];
      for (let at = 0.8; at < total; at += 1.6) {
        const point = points[cumulative.findIndex(value => value >= at)];
        if (charges.some(c => Math.hypot(point.x - c.x, point.y - c.y) < 0.45) || Math.hypot(point.x - probe.x, point.y - probe.y) < 0.3) continue;
        try {
          const m = measureElectricField(charges, point);
          if (!(m.magnitude > 1e-9)) continue;
          const ux = m.ex / m.magnitude, uy = -m.ey / m.magnitude;
          const hx = xToPx(point.x), hy = yToPx(point.y);
          lineHeads.push(`<path class="field-line-head" d="M${(hx + ux * 5).toFixed(1)},${(hy + uy * 5).toFixed(1)}L${(hx - ux * 4 - uy * 3.2).toFixed(1)},${(hy - uy * 4 + ux * 3.2).toFixed(1)}L${(hx - ux * 4 + uy * 3.2).toFixed(1)},${(hy - uy * 4 - ux * 3.2).toFixed(1)}Z"/>`);
        } catch { /* singular point at a charge */ }
      }
    }
    lineArrows.innerHTML = lineHeads.join('');
    if (lineMode) {
      paths.innerHTML = fieldLines
        .map(points => `<path class="field-flow-line" d="M${points.map(p => `${xToPx(p.x).toFixed(1)},${yToPx(p.y).toFixed(1)}`).join('L')}"/>`)
        .join('');
    }

    if (vectorMode) {
      const segments = [];
      const maxOp = lineMode ? 0.42 : 0.85;
      for (let y = -2.64; y <= 2.65; y += 0.48) {
        for (let x = -4.4; x <= 4.41; x += 0.55) {
          if (charges.some(c => Math.hypot(x - c.x, y - c.y) < 0.6) || Math.hypot(x - probe.x, y - probe.y) < 0.6) continue;
          try {
            const m = measureElectricField(charges, { x, y });
            const norm = m.magnitude;
            if (norm < 1e-9) continue;
            const len = clamp(8 + Math.log1p(norm) * 1.5, 9, 17);
            const px = xToPx(x), py = yToPx(y), ux = m.ex / norm, uy = -m.ey / norm;
            const x1 = px - ux * len * 0.5, y1 = py - uy * len * 0.5;
            const x2 = px + ux * len * 0.5, y2 = py + uy * len * 0.5;
            // Ink follows the strength of the field, so strong and weak regions read at a glance.
            const op = (maxOp * clamp((Math.log1p(norm) / Math.log1p(60)) ** 2, 0.08, 1)).toFixed(2);
            const hx = x2 - ux * 4.2, hy = y2 - uy * 4.2;
            segments.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" class="field-lattice-arrow" opacity="${op}"/><path d="M${x2.toFixed(1)},${y2.toFixed(1)}L${(hx - uy * 2.2).toFixed(1)},${(hy + ux * 2.2).toFixed(1)}L${(hx + uy * 2.2).toFixed(1)},${(hy - ux * 2.2).toFixed(1)}Z" class="field-lattice-head" opacity="${op}"/>`);
          } catch { /* singular point */ }
        }
      }
      arrows.innerHTML = segments.join('');
    }

    charges.forEach((charge, i) => {
      const el = objects.querySelector(`[data-charge="${i}"]`);
      const signKey = charge.charge > 0 ? 'pos' : charge.charge < 0 ? 'neg' : 'zero';
      if (chargeSignCache[i] !== signKey) {
        el.querySelector('.field-charge-art').innerHTML = chargeMarkup(charge.charge);
        chargeSignCache[i] = signKey;
      }
      el.setAttribute('transform', `translate(${xToPx(charge.x).toFixed(1)} ${yToPx(charge.y).toFixed(1)})`);
      el.setAttribute('aria-valuenow', String(Number(charge.x.toFixed(2))));
      el.setAttribute('aria-valuetext', `x ${format(charge.x, 2)} mét, y ${format(charge.y, 2)} mét, điện tích ${format(charge.charge, 1)} nanocoulomb`);
      el.dataset.sign = signKey;
      const prefix = charge.charge > 0 ? '+' : '';
      el.querySelector('.field-q-label').innerHTML = `<tspan class="field-sci">q</tspan>${i ? '₂' : '₁'} = ${prefix}${format(charge.charge, 1).replace('-', '−')} nC`;
    });

    const tip = objects.querySelector('[data-probe]');
    tip.querySelector('.field-test-sign').textContent = testCharge > 0 ? '+' : '−';
    main.querySelectorAll('[data-test-charge]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.testCharge) === testCharge)));
    tip.setAttribute('transform', `translate(${xToPx(probe.x).toFixed(1)} ${yToPx(probe.y).toFixed(1)})`);
    tip.setAttribute('aria-valuenow', String(Number(probe.x.toFixed(2))));
    tip.setAttribute('aria-valuetext', `x ${format(probe.x, 2)} mét, y ${format(probe.y, 2)} mét`);

    main.querySelectorAll('[id^="field-charge-value-"]').forEach((el, i) => {
      el.textContent = `${charges[i].charge > 0 ? '+' : ''}${format(charges[i].charge, 1)} nC`;
    });
    main.querySelector('#field-probe-x').value = probe.x;
    main.querySelector('#field-probe-y').value = probe.y;
    main.querySelector('#field-probe-x-value').textContent = `${format(probe.x, 1)} m`;
    main.querySelector('#field-probe-y-value').textContent = `${format(probe.y, 1)} m`;

    try {
      const superpos = computeSuperpositionVectors(charges, probe);
      const result = superpos.total;
      const force = testForce(result, testCharge);
      for (const [id, value] of [['field-magnitude', result.magnitude], ['field-ex', result.ex], ['field-ey', result.ey], ['field-potential', result.potential], ['field-force', force.magnitude]]) {
        main.querySelector(`#${id}`).textContent = format(value, 2);
      }
      main.querySelector('#field-status').textContent = `Điểm đo (${format(probe.x, 1)}; ${format(probe.y, 1)}) m · |E| = ${format(result.magnitude, 2)} V/m${result.magnitude > 1e-9 ? ` · F ${testCharge > 0 ? 'cùng' : 'ngược'} chiều E` : ''}`;

      const px = xToPx(probe.x), py = yToPx(probe.y);
      const { e1, e2, total } = superpos.vectors;
      const parts = [];
      const placed = [];
      const obstacles = [
        [px, py, 24],
        ...charges.map(c => [xToPx(c.x), yToPx(c.y), 38])
      ];
      const hasE1 = e1.length >= 3, hasE2 = e2.length >= 3, hasSum = total.length >= 3;
      if (hasE1 && hasE2 && hasSum) {
        const e1x = px + e1.dx, e1y = py + e1.dy;
        const e2x = px + e2.dx, e2y = py + e2.dy;
        const sx = px + total.dx, sy = py + total.dy;
        parts.push(`<path class="field-sum-guide" d="M${e1x.toFixed(1)},${e1y.toFixed(1)}L${sx.toFixed(1)},${sy.toFixed(1)}L${e2x.toFixed(1)},${e2y.toFixed(1)}"/>`);
      }
      if (hasE1) parts.push(drawArrow(px, py, e1, 'field-comp-vector is-e1', 'field-comp-head is-e1', 9.5, 4));
      if (hasE2) parts.push(drawArrow(px, py, e2, 'field-comp-vector is-e2', 'field-comp-head is-e2', 9.5, 4));
      if (hasSum) parts.push(drawArrow(px, py, total, 'field-live-vector', 'field-live-head', 12, 4.8));

      if (hasSum) {
        // F lies on the line of E: a positive q₀ would cover it, so F is drawn beside E.
        const ux = total.dx / total.length, uy = total.dy / total.length;
        const side = testCharge > 0 ? FORCE_OFFSET : 0;
        const fx = px - uy * side, fy = py + ux * side;
        const f = { dx: total.dx * FORCE_LENGTH * testCharge, dy: total.dy * FORCE_LENGTH * testCharge, length: total.length * FORCE_LENGTH };
        parts.push(drawArrow(fx, fy, f, 'field-force-vector', 'field-force-head', 12, 4.8));
        const lx = fx + f.dx + (testCharge > 0 ? -uy * 15 : -ux * 15), ly = fy + f.dy + (testCharge > 0 ? ux * 15 : -uy * 15) + 5;
        placed.push([lx, ly]);
        parts.push(`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" class="field-live-caption is-force"><tspan class="field-sci">F</tspan></text>`);
      }

      // Place labels in priority order (E, E₁, E₂) so none ever overlap
      if (hasSum) {
        const [lx, ly] = placeVectorLabel(px, py, total, placed, obstacles);
        parts.push(`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" class="field-live-caption"><tspan class="field-sci">E</tspan></text>`);
      } else if (hasE1 || hasE2) {
        parts.push(`<text x="${clamp(px, 60, WORLD_W - 60).toFixed(1)}" y="${clamp(py - 22, 36, WORLD_H - 24).toFixed(1)}" text-anchor="middle" class="field-live-caption"><tspan class="field-sci">E</tspan> = 0</text>`);
      }
      if (hasE1) {
        const [lx, ly] = placeVectorLabel(px, py, e1, placed, obstacles);
        parts.push(`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" class="field-comp-label is-e1"><tspan class="field-sci">E</tspan>₁</text>`);
      }
      if (hasE2) {
        const [lx, ly] = placeVectorLabel(px, py, e2, placed, obstacles);
        parts.push(`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" class="field-comp-label is-e2"><tspan class="field-sci">E</tspan>₂</text>`);
      }
      probeVector.innerHTML = parts.join('');
    } catch (error) {
      probeVector.innerHTML = '';
      for (const id of ['field-magnitude', 'field-ex', 'field-ey', 'field-potential', 'field-force']) main.querySelector(`#${id}`).textContent = '—';
      main.querySelector('#field-status').textContent = error.message;
    }
  }

  function getPosition(event) {
    const ctm = stage.getScreenCTM();
    const point = ctm ? new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse()) : null;
    const x = point?.x ?? 0, y = point?.y ?? 0;
    return { x: clamp(pxToX(x), X_MIN + .2, X_MAX - .2), y: clamp(pxToY(y), Y_MIN + .2, Y_MAX - .2) };
  }

  stage.addEventListener('pointerdown', event => {
    const target = event.target.closest('[data-charge],[data-probe]');
    if (!target) return;
    dragging = { which: target.hasAttribute('data-probe') ? 'probe' : Number(target.dataset.charge), pointer: event.pointerId };
    stage.setPointerCapture(event.pointerId);
    event.preventDefault();
  }, { signal: controller.signal });

  stage.addEventListener('pointermove', event => {
    if (dragging === null || dragging.pointer !== event.pointerId) return;
    const pos = getPosition(event);
    if (dragging.which === 'probe') Object.assign(probe, pos);
    else Object.assign(charges[dragging.which], pos);
    scheduleRedraw();
  }, { signal: controller.signal });

  const stop = event => { if (dragging !== null && dragging.pointer === event.pointerId) { dragging = null; persist(); } };
  stage.addEventListener('pointerup', stop, { signal: controller.signal });
  stage.addEventListener('pointercancel', stop, { signal: controller.signal });
  stage.addEventListener('lostpointercapture', () => { dragging = null; }, { signal: controller.signal });

  stage.addEventListener('keydown', event => {
    const el = event.target.closest('[data-charge],[data-probe]');
    if (!el || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const dx = event.key === 'ArrowLeft' ? -.1 : event.key === 'ArrowRight' ? .1 : 0;
    const dy = event.key === 'ArrowUp' ? .1 : event.key === 'ArrowDown' ? -.1 : 0;
    const point = el.hasAttribute('data-probe') ? probe : charges[Number(el.dataset.charge)];
    point.x = clamp(Number((point.x + dx).toFixed(2)), X_MIN + .2, X_MAX - .2);
    point.y = clamp(Number((point.y + dy).toFixed(2)), Y_MIN + .2, Y_MAX - .2);
    redraw();
    persist();
  }, { signal: controller.signal });

  main.querySelectorAll('[data-field-preset]').forEach(button => button.addEventListener('click', () => {
    const kind = button.dataset.fieldPreset;
    charges = [{ x: -1.2, y: 0, charge: kind === 'negative' ? -2 : 2 }, { x: 1.2, y: 0, charge: kind === 'dipole' ? -2 : kind === 'negative' ? -2 : 2 }];
    charges.forEach((c, i) => { main.querySelector(`#field-charge-${i}`).value = c.charge; });
    redraw();
    persist();
  }, { signal: controller.signal }));

  main.querySelectorAll('[data-test-charge]').forEach(button => button.addEventListener('click', () => {
    testCharge = Number(button.dataset.testCharge);
    redraw();
    persist();
  }, { signal: controller.signal }));
  main.querySelector('#field-toggle-lines').addEventListener('change', e => { lineMode = e.target.checked; redraw(); }, { signal: controller.signal });
  main.querySelector('#field-toggle-arrows').addEventListener('change', e => { vectorMode = e.target.checked; redraw(); }, { signal: controller.signal });

  for (let i = 0; i < 2; i++) {
    main.querySelector(`#field-charge-${i}`).addEventListener('input', event => {
      charges[i].charge = Number(event.target.value);
      redraw();
      persist();
    }, { signal: controller.signal });
  }
  for (const axis of ['x', 'y']) {
    main.querySelector(`#field-probe-${axis}`).addEventListener('input', event => {
      probe[axis] = Number(event.target.value);
      redraw();
      persist();
    }, { signal: controller.signal });
  }
  main.querySelector('#field-reset').addEventListener('click', () => {
    charges = ELECTRIC_FIELD_DEFAULTS.map(c => ({ ...c }));
    probe.x = 0;
    probe.y = 1;
    testCharge = 1;
    for (let i = 0; i < 2; i++) main.querySelector(`#field-charge-${i}`).value = charges[i].charge;
    redraw();
    persist();
  }, { signal: controller.signal });

  redraw();
  resizeHitTargets();
  return () => { cancelAnimationFrame(frame); hitObserver?.disconnect(); controller.abort(); persist(); };
}
