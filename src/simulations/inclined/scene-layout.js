/**
 * Pure geometry helpers for the enlarged Inclined Plane SVG scene (viewBox 640 × 360).
 * Keeps the ramp and block prominent across 5°–80° while guaranteeing every grip and
 * force label stays inside the viewport without clipping.
 */

export const INCLINED_VIEW = Object.freeze({ width: 640, height: 360 });
export const RAMP_FOOT = Object.freeze({ x: 122, y: 304 });
export const BLOCK_HALF_W = 34;
export const BLOCK_H = 44;

export function rampLengthForAngle(angleDeg) {
  const theta = (Math.max(5, Math.min(80, Number(angleDeg) || 30)) * Math.PI) / 180;
  const maxHoriz = 344 / Math.max(0.15, Math.cos(theta));
  const maxVert = 246 / Math.max(0.15, Math.sin(theta));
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
    x: Math.min(INCLINED_VIEW.width - 52, end.x + 86),
    y: Math.max(72, Math.min(260, end.y + (end.y < 84 ? 22 : -12)))
  };
  const nx = -sin;
  const ny = -cos;
  const cartGrip = { x: block.x + nx * (BLOCK_H + 10), y: block.y - 2 + ny * (BLOCK_H + 10) };
  return { theta, cos, sin, length, start, end, stop, block, grip, cartGrip, nx, ny };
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
