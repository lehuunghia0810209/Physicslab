// Motion of one charged particle in static fields. Classical mechanics, SI units.
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const length = a => Math.hypot(a[0], a[1], a[2]);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const at = (field, p) => typeof field === 'function' ? field(p) || [0, 0, 0] : field || [0, 0, 0];

/** Drift half, Boris kick at the midpoint, drift half. Second order; a magnetic field alone cannot change the speed. */
export function borisStep({ t, r, v }, { q, m, E, B }, dt) {
  const mid = [r[0] + v[0] * dt / 2, r[1] + v[1] * dt / 2, r[2] + v[2] * dt / 2];
  let e = at(E, mid); const b = at(B, mid), h = q * dt / (2 * m), size = length(b);
  const k = size && h ? Math.tan(h * size) / size : 0;   // exact gyration angle, not the small-angle value
  if (k) {
    // The same factor on E across B keeps the balance qE = −qv × B exact, so crossed fields drift at exactly E × B / B².
    const f = k / h, along = dot(e, b) / (size * size) * (1 - f);
    e = [f * e[0] + along * b[0], f * e[1] + along * b[1], f * e[2] + along * b[2]];
  }
  const minus = [v[0] + h * e[0], v[1] + h * e[1], v[2] + h * e[2]];
  let plus = minus;
  if (k) {
    const tv = [k * b[0], k * b[1], k * b[2]], s = 2 / (1 + dot(tv, tv));
    const c = cross(minus, tv), prime = [minus[0] + c[0], minus[1] + c[1], minus[2] + c[2]], d = cross(prime, tv);
    plus = [minus[0] + s * d[0], minus[1] + s * d[1], minus[2] + s * d[2]];
  }
  const w = [plus[0] + h * e[0], plus[1] + h * e[1], plus[2] + h * e[2]];
  return { t: t + dt, r: [mid[0] + w[0] * dt / 2, mid[1] + w[1] * dt / 2, mid[2] + w[2] * dt / 2], v: w };
}

export const kineticEnergy = (m, v) => m * dot(v, v) / 2;

export function forces({ q, E, B }, { r, v }) {
  const e = at(E, r), c = cross(v, at(B, r));
  const electric = e.map(x => q * x), magnetic = c.map(x => q * x);
  return { electric, magnetic, total: electric.map((x, i) => x + magnetic[i]) };
}

/** Textbook results for a uniform magnetic field and no electric field; null when they do not apply. */
export function uniformPrediction({ q, m, v0, E, B }) {
  if (typeof B === 'function' || typeof E === 'function' || q && length(E || [0, 0, 0])) return null;
  const b = length(B || [0, 0, 0]), speed = length(v0);
  const angle = b && speed ? Math.acos(Math.max(-1, Math.min(1, dot(v0, B) / (b * speed)))) : 0;
  const omega = Math.abs(q) * b / m, period = omega ? 2 * Math.PI / omega : Infinity;
  return { angle, omega, period, radius: omega ? speed * Math.sin(angle) / omega : Infinity, pitch: omega ? speed * Math.cos(angle) * period : Infinity };
}

const MAX_SAMPLES = 3000;
export function createFlight(setup) {
  const { q, m, r0, v0, radius = 0.12, plates = null, maxTime = Infinity } = setup;
  const inside = r => length(r) <= radius && (!plates || Math.abs(dot(r, plates.normal)) <= plates.half);
  const speed = length(v0), omega = Math.abs(q) * length(at(setup.B, r0)) / m, pull = length(at(setup.E, r0)) * Math.abs(q) / m;
  const scales = [omega && 2 * Math.PI / omega / 240, speed && radius / speed / (omega ? 50 : 200), pull && Math.sqrt(2 * radius / pull) / 200].filter(Boolean);
  const dt = setup.dt || (scales.length ? Math.min(...scales) : 1e-9);
  const flight = { setup, dt, samples: [], state: null, ended: null, reset, advance };
  let grid, clock;
  function reset() {
    grid = flight.state = { t: 0, r: [...r0], v: [...v0] };
    flight.samples = [grid]; flight.ended = null; clock = 0;
  }
  /** One step, or the part of it that fits inside the chamber. */
  function move(from, step) {
    const next = borisStep(from, setup, step);
    if (inside(next.r)) return next;
    let low = 0, high = step;
    for (let i = 0; i < 50; i++) { const half = (low + high) / 2; if (inside(borisStep(from, setup, half).r)) low = half; else high = half; }
    flight.ended = plates && Math.abs(dot(next.r, plates.normal)) > plates.half && length(next.r) <= radius * 1.000001 ? 'plate' : 'wall';
    return borisStep(from, setup, low);
  }
  function finish(state) { flight.state = state; flight.samples.push(state); return state; }
  function advance(duration) {
    if (flight.ended) return flight.state;
    clock = Math.min(clock + duration, maxTime);
    while (grid.t + dt <= clock * (1 + 1e-14)) {
      const next = move(grid, dt);
      if (flight.ended) return finish(next);
      grid = next; flight.samples.push(grid);
      if (flight.samples.length >= MAX_SAMPLES) { flight.ended = 'time'; flight.state = grid; return grid; }
    }
    // Between two grid points the shown state is its own short step, so motion stays smooth at any frame rate.
    const rest = clock - grid.t, shown = rest > 1e-12 * dt ? move(grid, rest) : grid;
    if (flight.ended) return finish(shown);
    flight.state = shown;
    if (clock >= maxTime) { flight.ended = 'time'; if (shown !== grid) flight.samples.push(shown); }
    return shown;
  }
  reset();
  return flight;
}

/** Radius and period read off the recorded track, independent of the textbook formula. null until half a turn has been flown. */
export function measureOrbit(samples, B) {
  const size = length(B || [0, 0, 0]);
  if (!size || samples.length < 3) return null;
  const axis = B.map(x => x / size), across = a => { const k = dot(a, axis); return a.map((x, i) => x - k * axis[i]); };
  let turned = 0, radius = null, period = null, centre = null, before = across(samples[0].v);
  if (length(before) < 1e-6 * length(samples[0].v) || !length(before)) return null;
  for (let i = 1; i < samples.length; i++) {
    const now = across(samples[i].v), angle = Math.abs(Math.atan2(dot(cross(before, now), axis), dot(before, now)));
    const reach = target => { const f = (target - turned) / angle, a = samples[i - 1], b = samples[i]; return { t: a.t + f * (b.t - a.t), r: a.r.map((x, k) => x + f * (b.r[k] - x)) }; };
    if (radius === null && turned + angle >= Math.PI) { const half = across(reach(Math.PI).r.map((x, k) => x - samples[0].r[k])); radius = length(half) / 2; centre = samples[0].r.map((x, k) => x + half[k] / 2); }
    if (turned + angle >= 2 * Math.PI) { period = reach(2 * Math.PI).t; break; }
    turned += angle; before = now;
  }
  return radius === null ? null : { radius, period, centre };
}
