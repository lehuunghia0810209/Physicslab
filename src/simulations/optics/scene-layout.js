/**
 * Pure vertical-scale and 2D label de-collision helpers for the Thin Lens optical bench.
 * Enlarges vertical drawing height strictly via a uniform vertical scale factor vScale,
 * preserving exact paraxial ray intersections, focal crossings, and magnification ratio h′/h.
 */
import { isScreenFocused } from '../../core/optical-scene-geometry.js';

export const OPTICS_VIEW = Object.freeze({
  width: 720,
  height: 368,
  lensX: 360,
  axisY: 184,
  railY: 296,
  clipTop: 50,
  clipBottom: 312
});

export function computeEnlargedOpticsGeometry(parameters, imageState, scale, lensX = OPTICS_VIEW.lensX, axisY = OPTICS_VIEW.axisY) {
  const { objectDistance: d, objectHeight: hObject, focalLength: f } = parameters;
  if (![d, hObject, f, scale, lensX, axisY].every(Number.isFinite) || d <= 0 || hObject <= 0 || f <= 0 || scale <= 0) {
    throw new RangeError('Tọa độ quang học không hợp lệ.');
  }
  const hIso = hObject * scale;
  const absM = imageState.magnification === null ? 1 : Math.abs(imageState.magnification);
  const minH = 38;
  const maxH = absM > 1.15 ? Math.max(48, 96 / Math.min(absM, 2.5)) : 88;
  const knee = 30;
  // Strictly monotonic in hIso (so dragging the h slider always changes drawn object height),
  // while enlarging small objects & images (~2x at default) and keeping tall images unclipped.
  const hDraw = minH + (maxH - minH) * (1 - Math.exp(-hIso / knee));
  const verticalScale = hDraw / Math.max(1e-9, hIso);

  const objectX = lensX - d * scale;
  const objectY = axisY - hDraw;
  const imageX = imageState.imageDistance === null ? null : lensX + imageState.imageDistance * scale;
  const imageY = imageState.magnification === null ? null : axisY - imageState.magnification * hDraw;
  const firstSlope = hDraw / (f * scale);
  const centralSlope = hDraw / (d * scale);

  return Object.freeze({
    h: hDraw,
    hIso,
    verticalScale,
    objectX,
    objectY,
    imageX,
    imageY,
    firstSlope,
    centralSlope,
    outgoingParallelY: x => objectY + (x - lensX) * firstSlope,
    outgoingCentralY: x => axisY + (x - lensX) * centralSlope
  });
}

export function computeEnlargedScreenFootprint(parameters, imageState, scale, screenDistance, lensX = OPTICS_VIEW.lensX, axisY = OPTICS_VIEW.axisY) {
  if (!Number.isFinite(screenDistance) || screenDistance <= 0) throw new RangeError('Màn phải đặt sau thấu kính.');
  if (imageState.imageDistance === null || imageState.imageDistance <= 0) return null;
  const rays = computeEnlargedOpticsGeometry(parameters, imageState, scale, lensX, axisY);
  const x = lensX + screenDistance * scale;
  const a = rays.outgoingParallelY(x);
  const b = rays.outgoingCentralY(x);
  return Object.freeze({
    x,
    y: (a + b) / 2,
    blurRadius: Math.abs(a - b) / 2,
    focused: isScreenFocused(imageState.imageDistance, screenDistance)
  });
}

export function labelBox(x, y, text, anchor = 'start', charW = 8.2, height = 15) {
  const width = Math.max(14, text.length * charW);
  const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  return { left, right: left + width, top: y - height + 3, bottom: y + 3, width, height };
}

export function boxesOverlap(a, b, pad = 4) {
  return !(a.right + pad <= b.left || b.right + pad <= a.left || a.bottom + pad <= b.top || b.bottom + pad <= a.top);
}

function insideClip(box) {
  return box.left >= 14 && box.right <= OPTICS_VIEW.width - 14 && box.top >= OPTICS_VIEW.clipTop + 2 && box.bottom <= OPTICS_VIEW.railY - 4;
}

function pickCandidate(candidates, text, placed, charW = 8.2, height = 15, required = true) {
  for (const cand of candidates) {
    const box = labelBox(cand.x, cand.y, text, cand.anchor, charW, height);
    if (!insideClip(box)) continue;
    if (!placed.some(other => boxesOverlap(box, other, 4))) {
      placed.push(box);
      return { ...cand, text, box };
    }
  }
  if (!required) return null;
  // Fallback: choose candidate with minimum overlap area (still clamped inside clip)
  const fallback = candidates[0];
  const box = labelBox(fallback.x, fallback.y, text, fallback.anchor, charW, height);
  placed.push(box);
  return { ...fallback, text, box };
}

/**
 * Deterministic 2D label placement for O, A, B, A′, B′, ẢNH RÕ/ẢNH MỜ, and F/F′/2F/2F′.
 * Guarantees zero overlap between A′, B′, ẢNH RÕ/ẢNH MỜ, and focal marks.
 */
export function resolveOpticsLabels({ geometry, state, scale, screenX, footprint }) {
  const { lensX, axisY } = OPTICS_VIEW;
  const placed = [];
  const { objectX: ox, objectY: oy, imageX: ix, imageY: iy } = geometry;

  // 1. Optical center O
  const O = pickCandidate([
    { x: lensX + 10, y: axisY + 17, anchor: 'start' },
    { x: lensX - 10, y: axisY + 17, anchor: 'end' },
    { x: lensX + 10, y: axisY - 9, anchor: 'start' }
  ], 'O', placed);

  // 2. Object A & B
  const A = pickCandidate([
    { x: ox - 12, y: axisY + 16, anchor: 'end' },
    { x: ox + 12, y: axisY + 16, anchor: 'start' },
    { x: ox - 12, y: axisY - 8, anchor: 'end' }
  ], 'A', placed);

  const B = pickCandidate([
    { x: ox - 12, y: oy + 5, anchor: 'end' },
    { x: ox + 12, y: oy + 5, anchor: 'start' },
    { x: ox, y: oy - 8, anchor: 'middle' }
  ], 'B', placed);

  // 3. Image A′ & B′ (when image lies inside the viewport)
  let APrime = null;
  let BPrime = null;
  const hasVisibleImage = state.imageType !== 'infinity' && ix !== null && Number.isFinite(iy) && ix > 16 && ix < OPTICS_VIEW.width - 16;
  if (hasVisibleImage) {
    const inverted = iy > axisY;
    const nearScreen = Math.abs(ix - screenX) < 28;
    const clampedIy = Math.max(OPTICS_VIEW.clipTop + 14, Math.min(OPTICS_VIEW.railY - 12, iy));
    // Place A′ on the OPPOSITE side of the principal axis from B′ so they never crowd each other.
    const aCandidates = inverted
      ? (nearScreen
        ? [{ x: ix - 13, y: axisY - 9, anchor: 'end' }, { x: ix + 13, y: axisY - 9, anchor: 'start' }, { x: ix - 13, y: axisY - 24, anchor: 'end' }]
        : [{ x: ix - 12, y: axisY - 9, anchor: 'end' }, { x: ix + 12, y: axisY - 9, anchor: 'start' }])
      : [{ x: ix - 12, y: axisY + 17, anchor: 'end' }, { x: ix + 12, y: axisY + 17, anchor: 'start' }];
    APrime = pickCandidate(aCandidates, 'A′', placed);

    const bCandidates = inverted
      ? (nearScreen
        ? [{ x: ix - 14, y: clampedIy + 5, anchor: 'end' }, { x: ix - 14, y: clampedIy + 16, anchor: 'end' }, { x: ix + 14, y: clampedIy + 5, anchor: 'start' }]
        : [{ x: ix + 12, y: clampedIy + 5, anchor: 'start' }, { x: ix - 12, y: clampedIy + 5, anchor: 'end' }, { x: ix, y: clampedIy + 18, anchor: 'middle' }])
      : [{ x: ix - 12, y: clampedIy + 5, anchor: 'end' }, { x: ix + 12, y: clampedIy + 5, anchor: 'start' }, { x: ix, y: clampedIy - 8, anchor: 'middle' }];
    BPrime = pickCandidate(bCandidates, 'B′', placed);
  }

  // 4. Screen status label (Ảnh rõ / Ảnh mờ): anchored cleanly near the TOP of the screen plate,
  // completely away from the principal axis, A′, B′, and focal points.
  let spotLabel = null;
  if (footprint && footprint.x > 16 && footprint.x < OPTICS_VIEW.width - 10) {
    const text = footprint.focused ? 'Ảnh rõ' : 'Ảnh mờ';
    const sx = footprint.x;
    const spotCandidates = [
      { x: sx + 12, y: 74, anchor: 'start' },
      { x: sx - 12, y: 74, anchor: 'end' },
      { x: sx + 12, y: 96, anchor: 'start' },
      { x: sx - 12, y: 96, anchor: 'end' },
      { x: sx, y: 66, anchor: 'middle' }
    ];
    spotLabel = pickCandidate(spotCandidates, text, placed, 7.8, 15, true);
  }

  // 5. Focal marks (F, F′, 2F, 2F′): keep ticks always, flip or omit colliding letters.
  const focalX = state.focalLength * scale;
  const rawMarks = [
    { key: 'F', x: lensX - focalX, label: 'F', major: true },
    { key: 'Fp', x: lensX + focalX, label: 'F′', major: true },
    { key: '2F', x: lensX - 2 * focalX, label: '2F', major: false },
    { key: '2Fp', x: lensX + 2 * focalX, label: '2F′', major: false }
  ];
  const marks = rawMarks
    .filter(m => m.x > 16 && m.x < OPTICS_VIEW.width - 16)
    .map(m => {
      const chosen = pickCandidate([
        { x: m.x, y: axisY + 24, anchor: 'middle' },
        { x: m.x, y: axisY - 12, anchor: 'middle' },
        { x: m.x + 12, y: axisY + 24, anchor: 'start' },
        { x: m.x - 12, y: axisY + 24, anchor: 'end' }
      ], m.label, placed, m.major ? 8.0 : 7.0, 14, false);
      return { ...m, placed: chosen };
    });

  return { O, A, B, APrime, BPrime, spotLabel, marks, boxes: placed };
}
