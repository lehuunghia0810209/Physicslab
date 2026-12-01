import { clamp } from './units.js';

export const NEWTON_DEFAULTS = Object.freeze({
  mass: 5,
  force: 22,
  friction: 0.15,
  gravity: 9.81
});

export function validateNewtonInput(input) {
  if (!input || typeof input !== 'object') throw new TypeError('Thiếu dữ liệu lực và khối lượng.');
  const mass = Number(input.mass);
  const force = Number(input.force);
  const friction = Number(input.friction);
  const gravity = Number(input.gravity);

  if (!Number.isFinite(mass) || mass <= 0 || mass > 30) throw new RangeError('Khối lượng phải là số dương và không quá 30 kg.');
  if (!Number.isFinite(force) || force < -80 || force > 80) throw new RangeError('Lực tác dụng phải nằm trong khoảng -80 đến 80 N.');
  if (!Number.isFinite(friction) || friction < 0 || friction > 1) throw new RangeError('Hệ số ma sát phải nằm trong khoảng 0 đến 1.');
  if (!Number.isFinite(gravity) || gravity <= 0 || gravity > 25) throw new RangeError('Gia tốc trọng trường phải nằm giữa 0.1 và 25 m/s².');

  return { mass, force, friction, gravity };
}

export function createNewtonMotion(input) {
  const p = validateNewtonInput(input);
  const frictionLimit = p.friction * p.mass * p.gravity;
  const staticHolding = Math.abs(p.force) <= frictionLimit + 1e-9;
  const movingDirection = staticHolding ? 0 : (p.force >= 0 ? 1 : -1);
  const frictionForce = staticHolding ? Math.abs(p.force) : frictionLimit;
  const netForce = staticHolding ? 0 : p.force - movingDirection * frictionLimit;
  const acceleration = staticHolding ? 0 : netForce / p.mass;
  const direction = staticHolding ? 'tĩnh' : (p.force >= 0 ? 'đồng hướng' : 'ngược hướng');
  const maxDistance = 5 + Math.min(18, Math.abs(p.force) * 0.26 + p.mass * 0.8);
  const duration = staticHolding ? 2.5 : clamp(Math.sqrt((2 * maxDistance) / Math.max(0.05, Math.abs(acceleration))), 1.8, 10);

  function at(time) {
    const t = clamp(Number(time), 0, duration);
    const moving = !staticHolding;
    const position = moving ? 0.5 * acceleration * t * t : 0;
    const velocity = moving ? acceleration * t : 0;
    return Object.freeze({
      t,
      time: t,
      position,
      velocity,
      acceleration,
      netForce,
      frictionForce,
      frictionSign: staticHolding ? -Math.sign(p.force) : -movingDirection, // friction always opposes F (static) or v (kinetic)
      force: p.force,
      mass: p.mass,
      threshold: staticHolding,
      moving
    });
  }

  return Object.freeze({
    parameters: Object.freeze({ ...p }),
    frictionForce,
    netForce,
    acceleration,
    duration,
    direction,
    threshold: staticHolding,
    moving: !staticHolding,
    maxDistance,
    at,
    sample(count = 120) {
      return Array.from({ length: count + 1 }, (_, i) => at(duration * i / count));
    }
  });
}

/** Constant force F on a block that starts at (x0, v0), Coulomb friction with one coefficient μ.
 * Closed form with at most two phases: kinetic friction opposes v until the block stops,
 * then the rest rule applies (static if |F| ≤ μmg). Returns (τ) → state, τ measured from the start. */
function motionFrom(p, x0, v0) {
  const limit = p.friction * p.mass * p.gravity, F = p.force, m = p.mass;
  const fromRest = x => {
    if (Math.abs(F) <= limit + 1e-9) return () => ({ position: x, velocity: 0, acceleration: 0, netForce: 0, frictionSigned: -F, moving: false });
    const s = Math.sign(F), a = (F - s * limit) / m;
    return tau => ({ position: x + 0.5 * a * tau * tau, velocity: a * tau, acceleration: a, netForce: F - s * limit, frictionSigned: -s * limit, moving: true });
  };
  if (Math.abs(v0) < 1e-12) return fromRest(x0);
  const s = Math.sign(v0), a1 = (F - s * limit) / m;
  const slide = tau => ({ position: x0 + v0 * tau + 0.5 * a1 * tau * tau, velocity: v0 + a1 * tau, acceleration: a1, netForce: F - s * limit, frictionSigned: -s * limit, moving: true });
  if (s * a1 >= 0) return slide;
  const stopAt = -v0 / a1, rest = fromRest(x0 + v0 * stopAt + 0.5 * a1 * stopAt * stopAt);
  return tau => tau < stopAt ? slide(tau) : rest(tau - stopAt);
}

/** Change the conditions of a running Newton experiment at `time`: position, velocity and the
 * recorded history before `time` stay exactly as they were; only the forces change from then on. */
export function continueNewtonMotion(previous, time, input) {
  const p = validateNewtonInput(input);
  const t0 = clamp(Number(time), 0, previous.duration);
  const start = previous.at(t0), segment = motionFrom(p, start.position, start.velocity);
  const limit = p.friction * p.mass * p.gravity;
  // Run on long enough to see the new motion: until it stops (plus a pause) or about one track length.
  const probe = segment(1e-6), decelerating = probe.moving && probe.velocity * probe.acceleration < 0;
  const stopAt = decelerating ? -start.velocity / probe.acceleration : 0;
  const settled = segment(stopAt + 1e-6);
  const span = settled.moving ? clamp(Math.sqrt((2 * previous.maxDistance) / Math.max(0.05, Math.abs(settled.acceleration))), 1.8, 10) : 1.5;
  const duration = Math.min(60, t0 + stopAt + span);
  const changes = Object.freeze([...(previous.changes || []), Object.freeze({ time: t0, parameters: Object.freeze({ ...p }) })]);
  function at(time) {
    const t = clamp(Number(time), 0, duration);
    if (t < t0) return previous.at(t);
    const s = segment(t - t0);
    return Object.freeze({
      t, time: t, position: s.position, velocity: s.velocity, acceleration: s.acceleration, netForce: s.netForce,
      frictionForce: Math.abs(s.frictionSigned), frictionSign: Math.sign(s.frictionSigned), force: p.force, mass: p.mass,
      threshold: !s.moving && Math.abs(p.force) <= limit + 1e-9, moving: s.moving
    });
  }
  const samples = Array.from({ length: 201 }, (_, i) => Math.abs(at(duration * i / 200).position));
  return Object.freeze({
    parameters: Object.freeze({ ...p }), initialParameters: previous.initialParameters || previous.parameters, changes,
    frictionForce: Math.abs(settled.frictionSigned), netForce: settled.netForce, acceleration: settled.acceleration,
    duration, direction: previous.direction, threshold: !settled.moving, moving: settled.moving,
    maxDistance: Math.max(previous.maxDistance, ...samples), at,
    sample(count = 120) { return Array.from({ length: count + 1 }, (_, i) => at(duration * i / count)); }
  });
}
