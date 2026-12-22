/**
 * Pure geometry and 2D label de-collision helpers for the Static & Kinetic Friction scene.
 * Separates F_ms (above contact floor), P (below bench, opposite F_ms), F (above shaft),
 * N (above block opposite ΣF/a), spring-scale readout, and the static-threshold gauge.
 */

export function frictionBlockSize(mass, stageWidth) {
  const m = Math.max(1, Number(mass) || 5);
  if (stageWidth < 500) {
    return {
      width: Math.round(Math.min(82, 60 + 3.8 * Math.sqrt(m))),
      height: Math.round(Math.min(62, 48 + 2.6 * Math.sqrt(m)))
    };
  }
  return {
    width: Math.round(Math.min(108, 72 + 5.8 * Math.sqrt(m))),
    height: Math.round(Math.min(78, 56 + 4.0 * Math.sqrt(m)))
  };
}

export function estimateFrictionBox(x, y, text, anchor = 'start', charW = 7.4, height = 15) {
  const width = Math.max(16, text.length * charW);
  const left = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  return { left, right: left + width, top: y - height + 3, bottom: y + 3, width, height };
}

export function frictionBoxesOverlap(a, b, pad = 4) {
  return !(a.right + pad <= b.left || b.right + pad <= a.left || a.bottom + pad <= b.top || b.bottom + pad <= a.top);
}

function insideBounds(box, W, H) {
  return box.left >= 8 && box.right <= W - 8 && box.top >= 46 && box.bottom <= H - 6;
}

function pickBest(candidates, text, placed, obstacles, W, H, { charW = 7.4, height = 15, pad = 4 } = {}) {
  let best = null;
  let bestScore = Infinity;
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    const box = estimateFrictionBox(c.x, c.y, text, c.anchor, charW, height);
    const inBox = insideBounds(box, W, H);
    const labelHits = placed.filter(other => frictionBoxesOverlap(box, other, pad)).length;
    const obsHits = obstacles.filter(obs => frictionBoxesOverlap(box, obs, 2)).length;
    if (inBox && labelHits === 0 && obsHits === 0) {
      placed.push(box);
      return { ...c, box };
    }
    const score = labelHits * 100 + obsHits * 18 + (inBox ? 0 : 40) + i * 0.1;
    if (score < bestScore) {
      bestScore = score;
      best = { ...c, box };
    }
  }
  const w = best.box.width;
  let fx = best.x;
  if (best.anchor === 'start') fx = Math.max(10, Math.min(W - w - 10, fx));
  else if (best.anchor === 'end') fx = Math.max(w + 10, Math.min(W - 10, fx));
  else fx = Math.max(w / 2 + 10, Math.min(W - w / 2 - 10, fx));
  const fy = Math.max(52, Math.min(H - 8, best.y));
  const finalBox = estimateFrictionBox(fx, fy, text, best.anchor, charW, height);
  placed.push(finalBox);
  return { x: fx, y: fy, anchor: best.anchor, box: finalBox };
}

/**
 * Resolves non-overlapping label positions for F_ms, P, F, N, ΣF, a in the Friction stage.
 */
export function resolveFrictionLabels({
  W, H, floorY,
  cx, bw, bh,
  forceSign, frictionSign,
  dynBox, gaugeBox,
  arrows // { force, friction, weight, normal, net, accel } each: { visible, x, y, ex, ey, text }
}) {
  const top = floorY - bh;
  const cy = floorY - bh / 2;
  const placed = [];
  const obstacles = [
    // Block body
    { left: cx - bw / 2 - 2, right: cx + bw / 2 + 2, top: top - 2, bottom: floorY + 2 },
    // Bottom-left scale legend
    { left: 6, right: Math.min(205, W * 0.56), top: H - 36, bottom: H - 2 }
  ];
  if (dynBox) obstacles.push(dynBox);
  if (gaugeBox) obstacles.push(gaugeBox);

  const out = {};

  // 1. Friction label (F_mst / F_msn): ALWAYS above floorY so it never collides with bench edge or P.
  if (arrows.friction?.visible) {
    const a = arrows.friction;
    const fs = frictionSign || -forceSign || -1;
    const anchor = fs > 0 ? 'start' : 'end';
    const edgeOut = cx + fs * (bw / 2 + 8);
    out.friction = pickBest([
      { x: a.ex + fs * 7, y: floorY - 10, anchor },
      { x: edgeOut, y: floorY - 12, anchor },
      { x: a.ex + fs * 7, y: floorY - 26, anchor },
      { x: (a.x + a.ex) / 2, y: floorY - 14, anchor: 'middle' },
      { x: fs > 0 ? W - 12 : 12, y: floorY - 12, anchor: fs > 0 ? 'end' : 'start' }
    ], a.text, placed, obstacles, W, H);
  }

  // 2. Weight label (P): ALWAYS below floorY (beside lower arrowhead, preferring side opposite F_ms).
  if (arrows.weight?.visible) {
    const a = arrows.weight;
    const pSide = frictionSign ? -frictionSign : 1;
    const py = Math.min(H - 12, Math.max(floorY + 34, a.ey + 2));
    out.weight = pickBest([
      { x: cx + pSide * 11, y: py, anchor: pSide > 0 ? 'start' : 'end' },
      { x: cx - pSide * 11, y: py, anchor: pSide > 0 ? 'end' : 'start' },
      { x: cx + pSide * 11, y: floorY + 28, anchor: pSide > 0 ? 'start' : 'end' },
      { x: cx - pSide * 11, y: floorY + 28, anchor: pSide > 0 ? 'end' : 'start' }
    ], a.text, placed, obstacles, W, H);
  }

  // 3. Applied force label (F): above the shaft so it stays clear of the spring scale readout below.
  if (arrows.force?.visible) {
    const a = arrows.force;
    const dir = forceSign >= 0 ? 1 : -1;
    out.force = pickBest([
      { x: a.x + dir * 6, y: cy - 12, anchor: dir > 0 ? 'start' : 'end' },
      { x: (a.x + a.ex) / 2, y: cy - 12, anchor: 'middle' },
      { x: a.ex + dir * 6, y: cy - 12, anchor: dir > 0 ? 'start' : 'end' },
      { x: a.x + dir * 6, y: top - 8, anchor: dir > 0 ? 'start' : 'end' }
    ], a.text, placed, obstacles, W, H);
  }

  // 4. Normal force label (N): above the block, on the side opposite ΣF/a.
  if (arrows.normal?.visible) {
    const a = arrows.normal;
    const nSide = -(forceSign || 1);
    const ny = Math.min(top - 10, a.ey + 2);
    out.normal = pickBest([
      { x: cx + nSide * 11, y: ny, anchor: nSide > 0 ? 'start' : 'end' },
      { x: cx - nSide * 11, y: ny, anchor: nSide > 0 ? 'end' : 'start' },
      { x: cx, y: Math.max(54, a.ey - 10), anchor: 'middle' }
    ], a.text, placed, obstacles, W, H);
  }

  // 5. Resultant ΣF and acceleration a above the block.
  for (const key of ['net', 'accel']) {
    const a = arrows[key];
    if (!a?.visible) continue;
    const dir = a.ex >= a.x ? 1 : -1;
    out[key] = pickBest([
      { x: a.ex + dir * 7, y: a.ey + 4, anchor: dir > 0 ? 'start' : 'end' },
      { x: (a.x + a.ex) / 2, y: a.ey - 9, anchor: 'middle' },
      { x: a.x - dir * 7, y: a.ey + 4, anchor: dir > 0 ? 'end' : 'start' }
    ], a.text, placed, obstacles, W, H);
  }

  return out;
}
