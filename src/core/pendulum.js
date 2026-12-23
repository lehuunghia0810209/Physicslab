/**
 * Simple pendulum: a point bob on a light, inextensible string.
 * Tangential equation of motion: θ″ = −(g/L)·sin θ − (b/m)·θ′. It is integrated numerically (RK4), so large
 * swings are real; T₀ = 2π√(L/g) is only reported next to the measured period, never used to move the bob.
 */
export const PENDULUM_DEFAULTS = Object.freeze({ length: 1, mass: 0.2, angle: 20, gravity: 9.8, drag: 0 });
export const PENDULUM_LIMITS = Object.freeze({ length: [0.25, 2], mass: [0.05, 1], angle: [-80, 80], gravity: [1.6, 25], drag: [0, 0.05] });
export const PENDULUM_SWINGS = 6;
const RAD = Math.PI / 180;

/** Exact undamped period from the arithmetic–geometric mean: T = 2π√(L/g) / AGM(1, cos(θ₀/2)). */
export function exactPeriod(length, gravity, angle) {
  let a = 1, b = Math.cos(angle * RAD / 2);
  for (let i = 0; i < 30 && Math.abs(a - b) > 1e-15; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return 2 * Math.PI * Math.sqrt(length / gravity) / a;
}

export function createPendulum(input = {}) {
  const parameters = { ...PENDULUM_DEFAULTS, ...input };
  for (const [key, [min, max]] of Object.entries(PENDULUM_LIMITS)) {
    if (!Number.isFinite(parameters[key]) || parameters[key] < min || parameters[key] > max) throw new RangeError(`Thông số con lắc ngoài phạm vi: ${key}.`);
  }
  const { length: L, mass: m, angle, gravity: g, drag: b } = parameters;
  const smallAnglePeriod = 2 * Math.PI * Math.sqrt(L / g), omega0 = 2 * Math.PI / smallAnglePeriod;
  const duration = PENDULUM_SWINGS * exactPeriod(L, g, angle), dt = smallAnglePeriod / 400;
  const slope = (theta, omega) => -g / L * Math.sin(theta) - b / m * omega;
  const step = ([q, w], h) => {
    const k1 = slope(q, w), k2 = slope(q + h / 2 * w, w + h / 2 * k1);
    const w2 = w + h / 2 * k1, w3 = w + h / 2 * k2, k3 = slope(q + h / 2 * w2, w3), w4 = w + h * k3, k4 = slope(q + h * w3, w4);
    return [q + h / 6 * (w + 2 * w2 + 2 * w3 + w4), w + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)];
  };
  const track = [[angle * RAD, 0]];
  while ((track.length - 1) * dt < duration) track.push(step(track.at(-1), dt));

  // Measured period: from one passage through the lowest point to the next passage in the same direction.
  const passages = [];
  for (let i = 1; i < track.length && passages.length < 3; i++) if (track[i - 1][0] * track[i][0] < 0) {
    let low = 0, high = dt;
    for (let k = 0; k < 50; k++) { const mid = (low + high) / 2; if (step(track[i - 1], mid)[0] * track[i - 1][0] > 0) low = mid; else high = mid; }
    passages.push((i - 1) * dt + low);
  }
  const period = passages.length === 3 ? passages[2] - passages[0] : null;
  const energy0 = m * g * L * (1 - Math.cos(angle * RAD));

  function at(time) {
    const t = Math.min(Math.max(Number(time) || 0, 0), duration), i = Math.min(Math.floor(t / dt), track.length - 1);
    const [theta, omega] = step(track[i], t - i * dt);
    const speed = L * omega, height = L * (1 - Math.cos(theta));
    const kineticEnergy = m * speed * speed / 2, potentialEnergy = m * g * height;
    return {
      t, theta, thetaDegrees: theta / RAD, omega, speed: Math.abs(speed), velocity: speed, height, kineticEnergy, potentialEnergy,
      totalEnergy: kineticEnergy + potentialEnergy, lostEnergy: Math.max(0, energy0 - kineticEnergy - potentialEnergy),
      weight: m * g, tension: m * (g * Math.cos(theta) + L * omega * omega),
      restoringForce: -m * g * Math.sin(theta), dragForce: -b * speed,
      smallAngleDegrees: angle * Math.cos(omega0 * t)
    };
  }
  const sample = (count = 120) => Array.from({ length: count }, (_, i) => at(duration * i / (count - 1)));
  return Object.freeze({
    parameters: Object.freeze(parameters), duration, period, smallAnglePeriod, energy0, at, sample,
    /** The same release if the small-angle formula were exact: for comparison only. */
    smallAngle: Object.freeze({ duration, sample: count => sample(count).map(p => ({ ...p, thetaDegrees: p.smallAngleDegrees })) })
  });
}
