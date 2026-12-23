import test from 'node:test';
import assert from 'node:assert/strict';
import { createPendulum, exactPeriod, PENDULUM_DEFAULTS } from '../src/core/pendulum.js';
const near = (a, b, tolerance, message) => assert.ok(Math.abs(a - b) <= tolerance, `${message || ''} ${a} vs ${b}`);

test('small swings follow T = 2π√(L/g); large swings are slower by the published series', () => {
  const small = createPendulum({ length: 1, gravity: 9.8, angle: 2 });
  near(small.period, 2 * Math.PI * Math.sqrt(1 / 9.8), 2e-4);
  // Independent check: power series T/T₀ = 1 + θ²/16 + 11θ⁴/3072 + 173θ⁶/737280 + …
  for (const angle of [10, 30, 45, 60]) {
    const q = angle * Math.PI / 180, ratio = 1 + q ** 2 / 16 + 11 * q ** 4 / 3072 + 173 * q ** 6 / 737280 + 22931 * q ** 8 / 1321205760;
    const model = createPendulum({ angle });
    near(model.period / model.smallAnglePeriod, ratio, 2e-5, `${angle}°`);
  }
  const wide = createPendulum({ angle: 60 });
  near(wide.period / wide.smallAnglePeriod, 1.0732, 1e-4);
});
test('the integrated motion agrees with the elliptic-integral period over the whole range', () => {
  for (const [length, gravity, angle] of [[0.25, 25, 80], [2, 1.6, 80], [1, 9.8, -45], [0.5, 3.7, 15]])
    near(createPendulum({ length, gravity, angle }).period, exactPeriod(length, gravity, angle), 1e-6 * exactPeriod(length, gravity, angle));
});
test('period does not depend on mass and scales with √L and 1/√g', () => {
  const T = extra => createPendulum({ angle: 10, ...extra }).period;
  near(T({ mass: 0.05 }), T({ mass: 1 }), 1e-12);
  near(T({ length: 2 }) / T({ length: 0.5 }), 2, 1e-6);
  near(T({ gravity: 2 }) / T({ gravity: 18 }), 3, 1e-6);
});
test('without drag mechanical energy is conserved and the speed at the bottom follows from it', () => {
  const model = createPendulum({ length: 1.5, mass: 0.3, angle: 70 });
  for (const p of model.sample(500)) near(p.totalEnergy, model.energy0, model.energy0 * 1e-8);
  const bottom = model.at(model.period / 4), v2 = 2 * 9.8 * 1.5 * (1 - Math.cos(70 * Math.PI / 180));
  near(bottom.thetaDegrees, 0, 1e-3); near(bottom.speed ** 2, v2, 1e-6);
  near(bottom.tension, 0.3 * 9.8 * (3 - 2 * Math.cos(70 * Math.PI / 180)), 1e-6);
});
test('at the turning point the string only balances the radial part of the weight', () => {
  const p = createPendulum({ angle: 60, mass: 0.2 }).at(0);
  assert.equal(p.speed, 0); near(p.tension, 0.2 * 9.8 * 0.5, 1e-12); near(Math.abs(p.restoringForce), 0.2 * 9.8 * Math.sqrt(3) / 2, 1e-12);
  assert.ok(p.restoringForce < 0);
});
test('drag lowers the amplitude like exp(−bt/2m) for small swings; energy never grows', () => {
  const b = 0.02, m = 0.2, model = createPendulum({ angle: 4, drag: b, mass: m });
  const T = model.period, w1 = Math.sqrt(9.8 - (b / m / 2) ** 2);
  for (let n = 1; n <= 4; n++) near(model.at(n * 2 * Math.PI / w1).thetaDegrees / 4, Math.exp(-b / m / 2 * n * 2 * Math.PI / w1), 1e-3);
  assert.ok(T > 0);
  let last = Infinity;
  for (const p of model.sample(400)) { assert.ok(p.totalEnergy <= last + 1e-12); last = p.totalEnergy; near(p.totalEnergy + p.lostEnergy, model.energy0, 1e-12); }
});
test('halving the integration step does not change the result', () => {
  // Same equation, plain symplectic Euler with a very small step, as an unrelated integrator.
  let q = 50 * Math.PI / 180, w = 0; const h = 1e-6;
  for (let i = 0; i < 1.3 / h; i++) { w += -9.8 * Math.sin(q) * h; q += w * h; }
  near(createPendulum({ angle: 50 }).at(1.3).theta, q, 1e-5);
});
test('impossible settings are refused and zero angle stays at rest', () => {
  for (const bad of [{ length: 0 }, { mass: -1 }, { angle: 170 }, { gravity: NaN }, { drag: 1 }]) assert.throws(() => createPendulum(bad), RangeError);
  const rest = createPendulum({ angle: 0 });
  assert.equal(rest.period, null); assert.equal(rest.at(1).speed, 0);
  assert.equal(PENDULUM_DEFAULTS.drag, 0);
});
