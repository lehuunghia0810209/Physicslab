/**
 * Pure geometry helpers for the Inclined Plane loading-ramp SVG scene (viewBox 640 × 360).
 * Uses the full stage width across 5°–80° while keeping the ramp, loading dock, crate,
 * grips and force labels inside the viewport without clipping.
 */

export const INCLINED_VIEW = Object.freeze({ width: 640, height: 360 });
export const RAMP_FOOT = Object.freeze({ x: 74, y: 318 });
export const BLOCK_HALF_W = 42;
export const BLOCK_H = 48;

export function rampLengthForAngle(angleDeg) {
  const theta = (Math.max(5, Math.min(80, Number(angleDeg) || 30)) * Math.PI) / 180;
  const maxHoriz = 426 / Math.max(0.15, Math.cos(theta));
  const maxVert = 216 / Math.max(0.15, Math.sin(theta));
  return Math.min(448, maxHoriz, maxVert);
}

export function computeRampGeometry(angleDeg, traveledFraction) {
  const theta = (Math.max(5, Math.min(80, Number(angleDeg) || 30)) * Math.PI) / 180;
  const length = rampLengthForAngle(angleDeg);
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const start = RAMP_FOOT;
  const end = { x: start.x + length * cos, y: start.y - length * sin };
  const stopOffset = BLOCK_HALF_W + 4;
  const stop = { x: start.x + stopOffset * cos, y: start.y - stopOffset * sin };
  const f = Math.max(0, Math.min(1, Number(traveledFraction) || 0));
  const block = { x: end.x + (stop.x - end.x) * f, y: end.y + (stop.y - end.y) * f };
  // Angle grip sits right on the loading dock edge beside the upper end of the plank.
  const grip = {
    x: Math.min(INCLINED_VIEW.width - 30, end.x + 56),
    y: Math.max(40, Math.min(310, end.y))
  };
  const nx = -sin;
  const ny = -cos;
  // Release-position grip sits directly on the crate's upper face.
  const cartGrip = { x: block.x + nx * (BLOCK_H + 6), y: block.y + ny * (BLOCK_H + 6) };
  return { theta, cos, sin, length, start, end, stop, block, grip, cartGrip, nx, ny };
}

/**
 * Block-local coordinates for the mass label in the arrow-free uphill-top quadrant
 * (u >= 5.5, v <= -26.5) where none of N, P, Px, Py, Fms or Q ever enter across [5°, 80°].
 */
export function inclinedMassPlate(massText = '4 kg') {
  const x = 5.5;
  const y = -BLOCK_H + 3;
  const height = 18.5;
  const maxWidth = BLOCK_HALF_W - x - 2.5;
  const natural = String(massText || '').length * 6.4;
  const width = Math.min(maxWidth, Math.max(26, natural + 7));
  const textBudget = Math.max(18, width - 5);
  return {
    x,
    y,
    right: x + width,
    bottom: y + height,
    width,
    height,
    textX: x + width / 2,
    textY: y + 13.2,
    textLength: natural > textBudget ? textBudget : null
  };
}

/**
 * Force arrow segments in the block's local (u, v) frame for geometric verification.
 */
export function inclinedLocalForceSegments(angleDeg, {
  pLen = 96, nLen = 84, pxLen = 48, pyLen = 84, fLen = 40, qLen = 40
} = {}) {
  const theta = (Math.max(5, Math.min(80, Number(angleDeg) || 30)) * Math.PI) / 180;
  const cy = -BLOCK_H / 2;
  return {
    normal: { x1: 0, y1: 0, x2: 0, y2: -nLen },
    weight: { x1: 0, y1: cy, x2: -Math.sin(theta) * pLen, y2: cy + Math.cos(theta) * pLen },
    px: { x1: 0, y1: cy, x2: -pxLen, y2: cy },
    py: { x1: 0, y1: cy, x2: 0, y2: cy + pyLen },
    friction: { x1: 0, y1: 0, x2: fLen, y2: 0 },
    stopForce: { x1: -BLOCK_HALF_W, y1: -12, x2: -BLOCK_HALF_W + qLen, y2: -12 }
  };
}

export function clampLabelPoint(x, y, anchor, textLength) {
  const estW = Math.max(20, textLength * 7.4);
  const minX = anchor === 'end' ? estW + 10 : anchor === 'middle' ? estW / 2 + 10 : 10;
  const maxX = anchor === 'start' ? INCLINED_VIEW.width - estW - 10 : anchor === 'middle' ? INCLINED_VIEW.width - estW / 2 - 10 : INCLINED_VIEW.width - 10;
  return {
    x: Math.max(minX, Math.min(maxX, x)),
    y: Math.max(56, Math.min(INCLINED_VIEW.height - 12, y))
  };
}
