// Field lines traced through the model. A line is a drawing aid: its tangent is the field direction, nothing flows along it.
import { electricField, magneticField, CORE_RADIUS } from './sources.js';

const unit = (b, s) => { const n = s / Math.hypot(b[0], b[1], b[2]); return [b[0] * n, b[1] * n, b[2] * n]; };
const along = (p, d, h) => [p[0] + d[0] * h, p[1] + d[1] * h, p[2] + d[2] * h];

/** One RK4 step of arc length h along the unit field; null when the field is undefined on the way. */
function rk4(field, p, h, sign) {
  const b1 = field(p); if (!b1) return null; const k1 = unit(b1, sign);
  const b2 = field(along(p, k1, h / 2)); if (!b2) return null; const k2 = unit(b2, sign);
  const b3 = field(along(p, k2, h / 2)); if (!b3) return null; const k3 = unit(b3, sign);
  const b4 = field(along(p, k3, h)); if (!b4) return null; const k4 = unit(b4, sign);
  const s = h / 6;
  return [p[0] + s * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), p[1] + s * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]), p[2] + s * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2])];
}

export function traceLine(field, start, { sign = 1, step = 0.004, inside = () => true, maxPoints = 400, closeAt = step * 0.75 } = {}) {
  const points = [start], first = field(start);
  if (!first) return { points, end: 'undefined' };
  const floor = Math.hypot(...first) * 1e-9, least = step / 8;
  let p = start, h = step, heading = unit(first, sign);
  while (points.length < maxPoints) {
    let next = rk4(field, p, h, sign), b = next && field(next), turn;
    while (h > least) {                          // shorten the step near a charge, a wire or a sharp bend
      turn = b ? unit(b, sign) : null;
      if (turn && turn[0] * heading[0] + turn[1] * heading[1] + turn[2] * heading[2] > 0.98) break;
      h = Math.max(least, h / 2); next = rk4(field, p, h, sign); b = next && field(next);
    }
    if (!next) return { points, end: 'undefined' };
    if (!Number.isFinite(next[0] + next[1] + next[2])) return { points, end: 'weak' };
    if (!inside(next)) {
      let low = 0, high = 1;
      const mix = f => [0, 1, 2].map(i => p[i] + (next[i] - p[i]) * f);
      for (let i = 0; i < 20; i++) { const f = (low + high) / 2; if (inside(mix(f))) low = f; else high = f; }
      points.push(mix(low));
      return { points, end: 'outside' };
    }
    points.push(next); p = next;
    if (!b) return { points, end: 'undefined' };
    if (Math.hypot(b[0], b[1], b[2]) < floor) return { points, end: 'weak' };
    heading = unit(b, sign); h = Math.min(step, h * 1.5);
    if (points.length > 8 && Math.hypot(p[0] - start[0], p[1] - start[1], p[2] - start[2]) < closeAt) {
      const ahead = (start[0] - p[0]) * heading[0] + (start[1] - p[1]) * heading[1] + (start[2] - p[2]) * heading[2] > 0;
      if (ahead) points.push(start); else points[points.length - 1] = start;    // never a segment that runs backwards
      return { points, end: 'closed' };
    }
  }
  return { points, end: 'limit' };
}

/** n directions spread evenly over the sphere. */
export function fibonacciSphere(n) {
  const turn = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: n }, (_, i) => {
    const z = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - z * z);
    return [r * Math.cos(turn * i), r * Math.sin(turn * i), z];
  });
}

/** Lines of point charges, all running along E. The number at each charge is proportional to |q|. */
export function electricLines(charges, { perCharge = 20, unit: q0 = 5e-9, ...options }) {
  const field = p => electricField(charges, p), lines = [];
  for (const sign of [1, -1]) {
    for (const charge of charges) {
      if (Math.sign(charge.q) !== sign) continue;
      for (const d of fibonacciSphere(Math.max(4, Math.round(perCharge * Math.abs(charge.q) / q0)))) {
        const { points, end } = traceLine(field, along(charge.p, d, CORE_RADIUS * 1.02), { ...options, sign });
        const last = points.at(-1);
        // A line that reaches a positive charge was already drawn from there.
        if (sign < 0 && end === 'undefined' && charges.some(c => c.q > 0 && Math.hypot(last[0] - c.p[0], last[1] - c.p[1], last[2] - c.p[2]) < CORE_RADIUS * 1.5)) continue;
        if (points.length > 1) lines.push(sign > 0 ? points : points.reverse());
      }
    }
  }
  return lines;
}

const turned = (points, a) => { const c = Math.cos(a), s = Math.sin(a); return points.map(([x, y, z]) => [c * x - s * y, s * x + c * y, z]); };

/** Lines of one magnetic source, all running along B. */
export function magneticLines(source, { count = 48, ...options }) {
  const field = p => magneticField(source, p), lines = [];
  if (source.type === 'wire') {
    const radii = [0.02, 0.04, 0.065, 0.095, 0.13], levels = Math.max(1, Math.round(count / radii.length));
    for (let k = 0; k < levels; k++) {
      const z = levels > 1 ? -0.12 + 0.24 * k / (levels - 1) : 0;
      for (const r of radii) lines.push(traceLine(field, [r, 0, z], { ...options, step: 2 * Math.PI * r / 72, maxPoints: 90 }).points);
    }
    return lines;
  }
  if (source.type === 'magnet') {
    const [a, b, c] = source.size, side = Math.max(2, Math.round(Math.sqrt(count / 2)));
    const inBody = p => Math.abs(p[0]) < a / 2 && Math.abs(p[1]) < b / 2 && Math.abs(p[2]) < c / 2;
    const inside = p => options.inside(p) && !inBody(p);
    for (let i = 0; i < side; i++) for (let j = 0; j < side; j++) {
      const start = [a / 2 + 5e-4, b * ((i + 0.5) / side - 0.5) * 0.96, c * ((j + 0.5) / side - 0.5) * 0.96];
      const { points, end } = traceLine(field, start, { ...options, inside });
      lines.push(points);
      // The block is symmetric: a line that leaves the chamber on the north side has a mirror image coming back on the south side.
      if (end === 'outside' && !options.inside(along(points.at(-1), points.at(-1), 1e-3))) lines.push(points.map(([x, y, z]) => [-x, y, z]).reverse());
    }
    return lines;
  }
  // Coils are symmetric about z: trace in one half-plane, then turn the picture about the axis.
  const shells = Math.max(3, Math.round(Math.sqrt(count / 2))), around = Math.max(4, Math.round(count / (shells - 1)));
  for (let i = 0; i < shells; i++) {
    const start = [0.85 * source.R * Math.sqrt(i / (shells - 1)), 0, 0];          // equal flux between neighbours
    const forward = traceLine(field, start, options);
    let points = forward.points;
    if (forward.end !== 'closed') points = [...traceLine(field, start, { ...options, sign: -1 }).points.reverse(), ...points.slice(1)];
    for (let k = 0; k < (i ? around : 1); k++) lines.push(turned(points, 2 * Math.PI * (k + (i % 2) / 2) / around));
  }
  return lines;
}
