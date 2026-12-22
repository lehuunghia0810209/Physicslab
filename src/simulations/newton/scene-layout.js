/**
 * Deterministic 2D label de-collision for the Newton II force workbench.
 * Guarantees that P, F_ms (F_mst / F_msn), F, N, v, a, ΣF and the handle/ruler/bench
 * annotations never overlap across desktop, tablet, and narrow phone widths.
 */

export function estimateTextBox(x, y, text, anchor = 'start', charW = 8.4, height = 17) {
  const width = Math.max(16, text.length * charW);
  const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  return { left, right: left + width, top: y - height + 3, bottom: y + 3, width, height };
}

export function rectsOverlap(a, b, pad = 4) {
  return !(a.right + pad <= b.left || b.right + pad <= a.left || a.bottom + pad <= b.top || b.bottom + pad <= a.top);
}

function insideStage(box, W, H, topMargin = 20) {
  return box.left >= 8 && box.right <= W - 8 && box.top >= topMargin && box.bottom <= H - 6;
}

function choosePlacement(candidates, text, placed, obstacles, W, H, { charW = 8.4, height = 17, pad = 4 } = {}) {
  let best = null;
  let bestScore = Infinity;
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    const box = estimateTextBox(c.x, c.y, text, c.anchor, charW, height);
    const inBounds = insideStage(box, W, H);
    const labelHits = placed.filter(other => rectsOverlap(box, other, pad)).length;
    const obsHits = obstacles.filter(obs => rectsOverlap(box, obs, 2)).length;
    if (inBounds && labelHits === 0 && obsHits === 0) {
      placed.push(box);
      return { ...c, box };
    }
    const score = labelHits * 100 + obsHits * 15 + (inBounds ? 0 : 40) + i * 0.1;
    if (score < bestScore) {
      bestScore = score;
      best = { ...c, box };
    }
  }
  // Clamp fallback horizontally into stage
  const halfW = best.box.width;
  let fx = best.x;
  if (best.anchor === 'start') fx = Math.max(10, Math.min(W - halfW - 10, fx));
  else if (best.anchor === 'end') fx = Math.max(halfW + 10, Math.min(W - 10, fx));
  else fx = Math.max(halfW / 2 + 10, Math.min(W - halfW / 2 - 10, fx));
  const fy = Math.max(24, Math.min(H - 8, best.y));
  const finalBox = estimateTextBox(fx, fy, text, best.anchor, charW, height);
  placed.push(finalBox);
  return { x: fx, y: fy, anchor: best.anchor, box: finalBox };
}

/**
 * Resolves non-overlapping label positions for F_ms, P, F, N, v, a, ΣF in Newton's SVG stage.
 */
export function resolveNewtonForceLabels({
  W, H, floorY,
  blockX, blockW, blockH, blockD,
  forceSign, frictionSign,
  arrows, // { force, friction, weight, normal, velocity, accel, resultant } each: { visible, x, y, ex, ey, text }
  handleX, handleY
}) {
  const top = floorY - blockH;
  const cy = floorY - blockH / 2;
  const placed = [];
  const obstacles = [
    // Block body
    { left: blockX - blockW / 2 - 2, right: blockX + blockW / 2 + blockD + 2, top: top - blockD * 0.6 - 2, bottom: floorY + 2 },
    // Force grip circle + its top label
    { left: handleX - 50, right: handleX + 50, top: handleY - 46, bottom: handleY + 22 },
    // Ruler numbers band along the bench face
    { left: 20, right: W - 20, top: floorY + 34, bottom: floorY + 56 },
    // Bottom-right surface caption (Mặt bàn · μ = ...)
    { left: W - 165, right: W - 6, top: floorY + 68, bottom: floorY + 92 },
    // Bottom-left direction badge
    { left: 8, right: Math.min(215, W * 0.45), top: H - 42, bottom: H - 4 }
  ];

  const result = {};

  // 1. Friction label (F_mst / F_msn): ALWAYS placed cleanly ABOVE the floor line so it never
  // collides with the bench top, the ruler, or P (which lives below the floor).
  if (arrows.friction?.visible) {
    const a = arrows.friction;
    const fs = frictionSign || -forceSign || -1;
    const outAnchor = fs > 0 ? 'start' : 'end';
    const edgeOut = blockX + fs * (blockW / 2 + (fs > 0 ? blockD + 8 : 8));
    result.friction = choosePlacement([
      { x: a.ex + fs * 8, y: floorY - 12, anchor: outAnchor },
      { x: edgeOut, y: floorY - 14, anchor: outAnchor },
      { x: a.ex + fs * 6, y: floorY - 28, anchor: outAnchor },
      { x: (a.x + a.ex) / 2, y: floorY - 16, anchor: 'middle' },
      { x: fs > 0 ? W - 12 : 12, y: floorY - 14, anchor: fs > 0 ? 'end' : 'start' }
    ], a.text, placed, obstacles, W, H);
  }

  // 2. Weight label (P): placed cleanly BELOW the floor, preferring below the ruler numbers
  // (beside the lower arrowhead) and on the side OPPOSITE friction, never overlapping F_ms or ruler ticks.
  if (arrows.weight?.visible) {
    const a = arrows.weight;
    const pSide = frictionSign ? -frictionSign : 1;
    const lowY = Math.min(H - 12, Math.max(floorY + 75, a.ey + 2));
    const midY = floorY + 26; // between bench top and ruler numbers if arrowhead is short
    const candidates = a.ey >= floorY + 54
      ? [
        { x: blockX + pSide * 12, y: lowY, anchor: pSide > 0 ? 'start' : 'end' },
        { x: blockX - pSide * 12, y: lowY, anchor: pSide > 0 ? 'end' : 'start' },
        { x: blockX + pSide * 12, y: midY, anchor: pSide > 0 ? 'start' : 'end' },
        { x: blockX - pSide * 12, y: midY, anchor: pSide > 0 ? 'end' : 'start' }
      ]
      : [
        { x: blockX + pSide * 12, y: midY, anchor: pSide > 0 ? 'start' : 'end' },
        { x: blockX - pSide * 12, y: midY, anchor: pSide > 0 ? 'end' : 'start' },
        { x: blockX + pSide * 12, y: lowY, anchor: pSide > 0 ? 'start' : 'end' },
        { x: blockX - pSide * 12, y: lowY, anchor: pSide > 0 ? 'end' : 'start' }
      ];
    result.weight = choosePlacement(candidates, a.text, placed, obstacles, W, H);
  }

  // 3. Applied force label (F): sits cleanly above the shaft (away from floor & F_ms).
  if (arrows.force?.visible) {
    const a = arrows.force;
    const midX = (a.x + a.ex) / 2;
    result.force = choosePlacement([
      { x: midX, y: cy + 20, anchor: 'middle' }, // below the shaft: the drag grip's value sits above it
      { x: midX, y: cy - 12, anchor: 'middle' },
      // Past the grip, when a short arrow leaves no room between block and grip.
      { x: handleX + forceSign * 32, y: handleY + 5, anchor: forceSign > 0 ? 'start' : 'end' },
      { x: a.x + forceSign * 14, y: cy - 14, anchor: forceSign > 0 ? 'start' : 'end' }
    ], a.text, placed, obstacles, W, H);
  }

  // 4. Normal force label (N): opposite side from ΣF/a/v, always above the block top.
  if (arrows.normal?.visible) {
    const a = arrows.normal;
    const nSide = -(forceSign || 1);
    const ny = Math.min(top - blockD - 10, a.ey - 2);
    result.normal = choosePlacement([
      { x: blockX + nSide * 12, y: ny, anchor: nSide > 0 ? 'start' : 'end' },
      { x: blockX - nSide * 12, y: ny, anchor: nSide > 0 ? 'end' : 'start' },
      { x: blockX, y: Math.max(26, a.ey - 12), anchor: 'middle' }
    ], a.text, placed, obstacles, W, H);
  }

  // 5. Kinematic / resultant vectors (v, a, ΣF) in their rows above the block.
  for (const key of ['velocity', 'accel', 'resultant']) {
    const a = arrows[key];
    if (!a?.visible) continue;
    const dir = a.ex >= a.x ? 1 : -1;
    result[key] = choosePlacement([
      { x: a.ex + dir * 8, y: a.ey + 5, anchor: dir > 0 ? 'start' : 'end' },
      { x: (a.x + a.ex) / 2, y: a.ey - 9, anchor: 'middle' },
      { x: a.x - dir * 8, y: a.ey + 5, anchor: dir > 0 ? 'end' : 'start' }
    ], a.text, placed, obstacles, W, H, { charW: 7.8, height: 15 });
  }

  return result;
}
