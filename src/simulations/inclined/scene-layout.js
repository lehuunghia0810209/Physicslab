/**
 * Pure geometry helpers for the enlarged Inclined Plane SVG scene (viewBox 640 × 360).
 * Keeps the ramp and block prominent across 5°–80° while guaranteeing every grip,
 * force label, and the block's mass plate stay inside the viewport without clipping or
 * intersecting any force arrow.
 */

export const INCLINED_VIEW = Object.freeze({ width: 640, height: 360 });
export const RAMP_FOOT = Object.freeze({ x: 122, y: 304 });
export const BLOCK_HALF_W = 42;
export const BLOCK_H = 48;

export function rampLengthForAngle(angleDeg) {
  const theta = (Math.max(5, Math.min(80, Number(angleDeg) || 30)) * Math.PI) / 180;
  const maxHoriz = 344 / Math.max(0.15, Math.cos(theta));
  const maxVert = 234 / Math.max(0.15, Math.sin(theta));
  return Math.min(350, maxHoriz, maxVert);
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
  const grip = {
    // Steep slopes: further right, clear of the F_ms and P_y labels beside the block.
    x: Math.min(INCLINED_VIEW.width - 52, end.x + 86 + 84 * Math.max(0, Math.min(1, (112 - end.y) / 40))),
    y: Math.max(72, Math.min(260, end.y + (end.y < 84 ? 22 : -38)))
  };
  const nx = -sin;
  const ny = -cos;
  const cartGrip = { x: block.x + nx * (BLOCK_H + 10), y: block.y - 2 + ny * (BLOCK_H + 10) };
  return { theta, cos, sin, length, start, end, stop, block, grip, cartGrip, nx, ny };
}

/**
 * Computes block-local coordinates (u along uphill +slope, v along inward +normal; block spans
 * u in [-BLOCK_HALF_W, +BLOCK_HALF_W], v in [-BLOCK_H, 0], CG at (0, -BLOCK_H/2)) for the
 * mass plate. Placed strictly in the uphill-top quadrant (u >= 5.5, v <= -26.5) where
 * none of N (u=0), P (u<=0, v>=-24), P_x (u<=0, v=-24), P_y (u=0, v>=-24), F_ms (v=0),
 * or Q_chặn (v=-12) ever enter for any slope angle in [5°, 80°].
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
 * Returns every force arrow segment in the block's rigid-body local (u, v) frame for a given
 * slope angle and arrow lengths, used for geometric verification against inclinedMassPlate().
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
  const estW = Math.max(24, textLength * 7.2);
  const minX = anchor === 'end' ? estW + 10 : anchor === 'middle' ? estW / 2 + 10 : 10;
  const maxX = anchor === 'start' ? INCLINED_VIEW.width - estW - 10 : anchor === 'middle' ? INCLINED_VIEW.width - estW / 2 - 10 : INCLINED_VIEW.width - 10;
  return {
    x: Math.max(minX, Math.min(maxX, x)),
    y: Math.max(56, Math.min(INCLINED_VIEW.height - 12, y))
  };
}
