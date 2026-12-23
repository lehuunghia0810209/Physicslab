/**
 * Pure visual helpers for the DC electric-circuits simulation, driven strictly by
 * Kirchhoff/Ohm solver outputs (solved.powers and solved.wireCurrents).
 */
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function mixHex(a, b, t) {
  const f = clamp(t, 0, 1);
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  return '#' + pa.map((c, i) => Math.round(c + (pb[i] - c) * f).toString(16).padStart(2, '0')).join('');
}

/**
 * Smooth, non-saturating bulb visual intensity from computed electrical power P (W).
 * Monotonic in P so comparing 1 bulb vs 2 in series vs 2 in parallel or varying U/R
 * produces unmistakable brightness differences.
 */
export function computeBulbVisual(powerWatts) {
  const power = Number.isFinite(powerWatts) && powerWatts > 0 ? powerWatts : 0;
  if (power <= 1e-4) {
    return {
      lit: false,
      power: 0,
      level: 0,
      coreFill: null,
      strokeColor: null,
      filamentStroke: null,
      outerRadius: 34,
      outerOpacity: 0,
      innerRadius: 30,
      innerOpacity: 0,
      rayLength: 0,
      rayWidth: 0,
      rayOpacity: 0
    };
  }
  const level = power / (power + 3.5);
  const coreFill = level < 0.45
    ? mixHex('#d8933a', '#ffd552', level / 0.45)
    : mixHex('#ffd552', '#fff8c9', (level - 0.45) / 0.55);
  const strokeColor = mixHex('#c47418', '#ffb72b', level);
  const filamentStroke = mixHex('#9a4805', '#e67e00', level);
  return {
    lit: true,
    power,
    level,
    coreFill,
    strokeColor,
    filamentStroke,
    outerRadius: 36 + level * 36,
    outerOpacity: 0.14 + level * 0.44,
    innerRadius: 31 + level * 15,
    innerOpacity: 0.18 + level * 0.42,
    rayLength: 7 + level * 22,
    rayWidth: 1.8 + level * 2.2,
    rayOpacity: 0.25 + level * 0.72
  };
}

export function portPoint(part, side) {
  // Third terminal: below the part, or to its left once the part is turned.
  if (side === 'c') return part.rotation === 90 ? { x: part.x - 50, y: part.y, dx: -1, dy: 0 } : { x: part.x, y: part.y + 50, dx: 0, dy: 1 };
  const sign = side === 'a' ? -1 : 1;
  return part.rotation === 90
    ? { x: part.x, y: part.y + sign * 50, dx: 0, dy: sign }
    : { x: part.x + sign * 50, y: part.y, dx: sign, dy: 0 };
}

export function wireRoutePoints(bench, wire) {
  const [aid, aside] = wire.a.split(':');
  const [bid, bside] = wire.b.split(':');
  const from = bench.components.find(part => part.id === aid);
  const to = bench.components.find(part => part.id === bid);
  if (!from || !to) return [];
  const x = portPoint(from, aside);
  const y = portPoint(to, bside);
  const x1 = { x: x.x + x.dx * 24, y: x.y + x.dy * 24 };
  const y1 = { x: y.x + y.dx * 24, y: y.y + y.dy * 24 };
  const middle = (x.dx !== 0 && y.dy !== 0) ? { x: y1.x, y: x1.y }
    : (x.dy !== 0 && y.dx !== 0) ? { x: x1.x, y: y1.y }
      : (x.dx !== 0 ? { x: (x1.x + y1.x) / 2, y: x1.y } : { x: x1.x, y: (x1.y + y1.y) / 2 });
  const points = [x, x1, middle];
  if (x.dx !== 0 && y.dx !== 0) points.push({ x: middle.x, y: y1.y });
  if (x.dy !== 0 && y.dy !== 0) points.push({ x: y1.x, y: middle.y });
  points.push(y1, y);
  return points;
}

/**
 * Computes static directional chevron markers along every live wire in the exact
 * direction of conventional current (positive wireCurrent: a → b; negative: b → a).
 * Visible even when animations are paused or prefers-reduced-motion is enabled.
 */
export function computeWireFlowMarkers(bench, solved) {
  if (!bench || !solved || solved.status !== 'running') return [];
  const markers = [];
  for (const wire of bench.wires) {
    const current = solved.wireCurrents?.[wire.id] || 0;
    const mag = Math.abs(current);
    if (mag <= 1e-6) continue;
    let points = wireRoutePoints(bench, wire);
    if (points.length < 2) continue;
    if (current < 0) points = points.slice().reverse();

    const segments = [];
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      const dx = points[i].x - points[i - 1].x;
      const dy = points[i].y - points[i - 1].y;
      const len = Math.hypot(dx, dy);
      if (len > 1e-3) {
        segments.push({ x0: points[i - 1].x, y0: points[i - 1].y, dx, dy, len, start: total });
        total += len;
      }
    }
    if (total < 16) continue;
    const count = Math.max(1, Math.min(5, Math.floor((total - 44) / 92) + 1));
    const scale = clamp(0.9 + Math.log1p(mag) * 0.32, 0.9, 1.4);
    for (let k = 0; k < count; k++) {
      const dist = count === 1 ? total * 0.5 : (total * (k + 0.5)) / count;
      const seg = segments.find(s => dist >= s.start && dist <= s.start + s.len) || segments[segments.length - 1];
      const frac = clamp((dist - seg.start) / seg.len, 0, 1);
      markers.push({
        wireId: wire.id,
        x: seg.x0 + seg.dx * frac,
        y: seg.y0 + seg.dy * frac,
        angleDeg: Math.atan2(seg.dy, seg.dx) * 180 / Math.PI,
        current: mag,
        scale
      });
    }
  }
  return markers;
}
