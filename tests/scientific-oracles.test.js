import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createProjectile, DEFAULTS } from '../src/core/projectile.js';
import { createFrictionMotion, FRICTION_DEFAULTS } from '../src/core/friction.js';
import { SimulationRegistry } from '../src/data/registry.js';
import { createIdealGas, IDEAL_GAS_DEFAULTS } from '../src/core/ideal-gas.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8 * Math.max(1, Math.abs(b)), `${a} != ${b}`);

test('Gas catalog and model use work done by gas consistently in the first law', () => {
  const m = createIdealGas(IDEAL_GAS_DEFAULTS), s = m.at(m.duration);
  near(s.changeInInternalEnergy, s.heat - s.work);
  assert.ok(s.work > 0, 'expansion does positive work by gas');
  // KNTT form: ΔU = A + Q with A = −W (work received by the gas); same convention as the model's `work` (W).
  assert.ok(SimulationRegistry.get('ideal-gas').equations.includes('ΔU = A + Q'));
  near(s.changeInInternalEnergy, -s.work + s.heat);
});

// Expected values use input SI quantities, never another method of the model under test.
test('Projectile independent SI oracle covers canonical, horizontal, elevated and parameter limits', () => {
  const cases = [
    { v0: 20, angle: 45, height: 0 }, { v0: 10, angle: 0, height: 20 },
    { v0: 20, angle: 30, height: 10 }, { v0: 0, angle: 0, height: 0 },
    { v0: 0, angle: 90, height: 30 }, { v0: 60, angle: 90, height: 30 },
    { v0: 60, angle: 0, height: 0 }
  ];
  for (const g of [0.1, 1.62, DEFAULTS.g, 25]) for (const setup of cases) {
    const input = { ...setup, g }, m = createProjectile(input);
    const ux = input.v0 * Math.cos(input.angle * Math.PI / 180);
    const uy = input.v0 * Math.sin(input.angle * Math.PI / 180);
    const hit = (uy + Math.sqrt(uy ** 2 + 2 * g * input.height)) / g;
    near(m.duration, hit); near(m.range, ux * hit);
    near(m.maxHeight, input.height + uy ** 2 / (2 * g));
    for (const t of [0, hit * .25, hit * .5, hit * .75, hit * .999, hit]) {
      const s = m.at(t);
      near(s.x, ux * t); near(s.y, input.height + uy * t - g * t * t / 2);
      near(s.vx, ux); near(s.vy, uy - g * t); near(s.ax, 0); near(s.ay, -g);
    }
  }
});

test('Kinetic friction stays mu_k N when pull changes, while net force and acceleration change', () => {
  const p = FRICTION_DEFAULTS, expected = p.kineticCoefficient * p.mass * p.gravity;
  for (const force of [-45, -40, -38, -22, 22, 38, 40, 45]) {
    const m = createFrictionMotion({ ...p, force });
    near(Math.abs(m.frictionForce), expected);
    near(m.netForce, force - Math.sign(force) * expected);
    near(m.acceleration, (force - Math.sign(force) * expected) / p.mass);
  }
  const limit = p.staticCoefficient * p.mass * p.gravity;
  for (const force of [0, 5, -5, limit, -limit]) {
    const m = createFrictionMotion({ ...p, force });
    assert.equal(m.threshold, true); near(m.frictionForce, -force); near(m.acceleration, 0);
  }
  assert.equal(createFrictionMotion({ ...p, force: limit + .001 }).moving, true);
});
