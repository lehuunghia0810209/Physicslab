/**
 * Pure geometry, friction-curve math, surface-roughness scaling, mass-plate placement,
 * and 2D label de-collision helpers for the Static & Kinetic Friction scene.
 */

export function frictionBlockSize(mass, stageWidth) {
  const m = Math.max(1, Number(mass) || 5);
  if (stageWidth < 500) {
    return {
      width: Math.round(Math.min(116, 92 + 4.2 * Math.sqrt(m))),
      height: Math.round(Math.min(72, Math.max(60, 58 + 2.4 * Math.sqrt(m))))
    };
  }
  return {
    width: Math.round(Math.min(132, 98 + 6.0 * Math.sqrt(m))),
    height: Math.round(Math.min(82, Math.max(62, 60 + 3.8 * Math.sqrt(m))))
  };
}

/**
 * Computes the mass-plate rectangle inside the friction block (top-left quadrant).
 * N and P run vertically through x = cx (with CG dot at (cx, floorY - bh/2)), while F and F_ms
 * originate on the outer faces and point outward. Keeping the plate strictly in
 * [cx - bw/2 + 4, cx - 5] and above cy guarantees zero arrow intersections in every state.
 */
export function frictionMassPlate({ cx, floorY, bw, bh, massText = '5 kg' }) {
  const localLeft = 4;
  const localTop = 4;
  const clearanceFromCenter = 5;
  const maxWidth = Math.max(24, bw / 2 - localLeft - clearanceFromCenter);
  const natural = String(massText).length * 6.0 + 8;
  const width = Math.min(maxWidth, Math.max(28, natural));
  const height = 20;
  const left = cx - bw / 2 + localLeft;
  const top = floorY - bh + localTop;
  return {
    left,
    right: left + width,
    top,
    bottom: top + height,
    width,
    height,
    localLeft,
    localTop
  };
}

/**
 * Evaluates friction force magnitude F_ms against applied pulling force F using ONLY
 * values from createFrictionMotion: static limit F_msn,max = model.staticFrictionLimit
 * and constant kinetic friction F_mst = model.parameters.kineticCoefficient * model.normalForce.
 * Static regime (|F| <= F_msn,max): slope-1 line F_ms = |F|.
 * Kinetic regime (|F| > F_msn,max): constant plateau F_ms = mu_t * N.
 */
export function frictionCurveValue(model, appliedForce = model.parameters.force) {
  const staticLimit = model.staticFrictionLimit;
  const kineticFriction = model.parameters.kineticCoefficient * model.normalForce;
  const absForce = Math.abs(Number(appliedForce) || 0);
  if (absForce <= staticLimit + 1e-9) {
    return {
      absForce,
      frictionMagnitude: absForce,
      regime: 'static',
      staticLimit,
      kineticFriction
    };
  }
  return {
    absForce,
    frictionMagnitude: kineticFriction,
    regime: 'kinetic',
    staticLimit,
    kineticFriction
  };
}

/**
 * Maps the piecewise F_ms(|F|) friction curve and current live state dot into an SVG box.
 */
export function frictionCurveGeometry(model, box) {
  const current = frictionCurveValue(model, model.parameters.force);
  const { staticLimit, kineticFriction } = current;
  const xMax = Math.max(current.absForce * 1.15, staticLimit * 1.8, 20);
  const yMax = Math.max(staticLimit * 1.22, kineticFriction * 1.22, 10);

  const left = box.x + 38;
  const right = box.x + box.width - 12;
  const top = box.y + 22;
  const bottom = box.y + box.height - 24;
  const spanX = Math.max(10, right - left);
  const spanY = Math.max(10, bottom - top);

  const mapX = f => left + (Math.max(0, Math.min(xMax, f)) / xMax) * spanX;
  const mapY = fms => bottom - (Math.max(0, Math.min(yMax, fms)) / yMax) * spanY;

  const origin = { x: mapX(0), y: mapY(0) };
  const peak = { x: mapX(staticLimit), y: mapY(staticLimit) };
  const dropEnd = { x: mapX(staticLimit), y: mapY(kineticFriction) };
  const plateauEnd = { x: mapX(xMax), y: mapY(kineticFriction) };
  const dot = { x: mapX(current.absForce), y: mapY(current.frictionMagnitude) };
  const hasDrop = staticLimit > kineticFriction + 1e-9;

  return {
    plot: { left, right, top, bottom },
    xMax,
    yMax,
    staticLimit,
    kineticFriction,
    current,
    origin,
    peak,
    dropEnd,
    plateauEnd,
    dot,
    hasDrop,
    staticPath: `M${origin.x.toFixed(1)},${origin.y.toFixed(1)} L${peak.x.toFixed(1)},${peak.y.toFixed(1)}`,
    dropPath: hasDrop
      ? `M${peak.x.toFixed(1)},${peak.y.toFixed(1)} L${dropEnd.x.toFixed(1)},${dropEnd.y.toFixed(1)}`
      : '',
    kineticPath: `M${dropEnd.x.toFixed(1)},${dropEnd.y.toFixed(1)} L${plateauEnd.x.toFixed(1)},${plateauEnd.y.toFixed(1)}`
  };
}

/**
 * Contact-surface microscopic roughness parameters derived from the friction coefficients.
 * Amplitude and tooth density grow monotonically with mu_n and mu_t.
 */
export function contactRoughness(staticCoefficient, kineticCoefficient) {
  const muS = Math.max(0, Number(staticCoefficient) || 0);
  const muK = Math.max(0, Number(kineticCoefficient) || 0);
  const score = 0.6 * muS + 0.4 * muK;
  const amplitude = score <= 0.005 ? 0 : Math.min(9.5, 1.1 + score * 7.6);
  const teethCount = Math.round(6 + Math.min(1.2, score) * 14);
  const floorAmp = score <= 0.005 ? 0 : Math.min(4.6, 0.5 + score * 3.6);
  return { score, amplitude, teethCount, floorAmp };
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
  dynBox, gaugeBox, closeupBox,
  arrows // { force, friction, weight, normal, net, accel } each: { visible, x, y, ex, ey, text }
}) {
  const top = floorY - bh;
  const cy = floorY - bh / 2;
  const placed = [];
  const obstacles = [
    // Block body
    { left: cx - bw / 2 - 2, right: cx + bw / 2 + 2, top: top - 2, bottom: floorY + 2 },
    // Bottom-left scale legend
    { left: 6, right: Math.min(205, W * 0.56), top: H - 24, bottom: H - 2 }
  ];
  if (dynBox) obstacles.push(dynBox);
  if (gaugeBox) obstacles.push(gaugeBox);
  if (closeupBox) obstacles.push(closeupBox);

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
      { x: cx + pSide * 11, y: floorY + 34, anchor: pSide > 0 ? 'start' : 'end' },
      { x: cx - pSide * 11, y: floorY + 34, anchor: pSide > 0 ? 'end' : 'start' }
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
    obstacles.push({ left: cx - 5, right: cx + 5, top: a.ey, bottom: top }); // no later label across the N shaft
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

/** Two identical rough profiles, the upper one shifted sideways and lifted just enough to rest on the lower one. */
export function contactProfiles(radius, roughness, shift) {
  const height = x => roughness * (0.62 * Math.sin(x / 7.3) + 0.38 * Math.sin(x / 3.1 + 1.3));
  const points = [];
  for (let x = -radius; x <= radius; x += 1.5) points.push({ x, lower: height(x), upper: height(x - shift) });
  const lift = Math.max(...points.map(p => p.lower - p.upper));
  return points.map(p => ({ ...p, upper: p.upper + lift }));
}
