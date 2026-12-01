// Independent oracles: expected values come from textbook formulas, never from the model under test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createElectromagneticModel, ELECTROMAGNETISM_DEFAULTS } from '../src/core/electromagnetism.js';
import { createFrictionMotion, FRICTION_DEFAULTS } from '../src/core/friction.js';
import { createOscillation, OSCILLATION_DEFAULTS } from '../src/core/oscillation.js';

test('Lorentz orbit: every sample lies on a circle of radius mv⊥/|q|B centred at (0, sign(q)·r)', () => {
  for (const charge of [1, -2]) {
    const p = { ...ELECTROMAGNETISM_DEFAULTS, mode: 'lorentz', charge, pitchAngle: 90 };
    const model = createElectromagneticModel(p);
    const r = p.mass * p.speed / (Math.abs(charge) * p.magneticField); // v⊥ = v at 90°
    for (let i = 0; i <= 24; i++) {
      const s = model.at(model.duration * i / 24);
      assert.ok(Math.abs(s.radius - r) < 1e-9 * r, `radius ${s.radius} vs ${r}`);
      assert.ok(Math.abs(Math.hypot(s.x, s.y - Math.sign(charge) * r) - r) < 1e-6 * r, `sample ${i} off the orbit circle`);
    }
  }
});

test('Friction: static friction equals |F| up to μs·mg, kinetic friction is μk·mg independent of F and opposes motion', () => {
  const { mass, gravity, staticCoefficient: us, kineticCoefficient: uk } = FRICTION_DEFAULTS;
  const n = mass * gravity;
  for (const force of [-80, -38, -19, 0, 5, 19.6, 22, 38, 80]) {
    const s = createFrictionMotion({ ...FRICTION_DEFAULTS, force }).at(1);
    if (Math.abs(force) <= us * n) {
      assert.ok(Math.abs(Math.abs(s.frictionForce) - Math.abs(force)) < 1e-9, `static ${force}`);
      assert.equal(s.acceleration, 0);
    } else {
      assert.ok(Math.abs(Math.abs(s.frictionForce) - uk * n) < 1e-9, `kinetic magnitude at F=${force}`);
      assert.ok(Math.sign(s.frictionForce) === -Math.sign(s.velocity), `kinetic direction at F=${force}`);
      assert.ok(Math.abs(s.acceleration - (force - Math.sign(force) * uk * n) / mass) < 1e-9, `a = ΣF/m at F=${force}`);
    }
  }
});

test('Spring: restoring force −kx points to equilibrium and energy ½kA² is conserved', () => {
  const p = { ...OSCILLATION_DEFAULTS, amplitude: 0.5, stiffness: 16, mass: 1 };
  const model = createOscillation(p);
  for (let i = 0; i <= 40; i++) {
    const s = model.at(model.duration * i / 40);
    assert.ok(Math.abs(s.acceleration * p.mass + p.stiffness * s.position) < 1e-9, 'ma = −kx');
    assert.ok(Math.abs(s.kineticEnergy + s.potentialEnergy - 0.5 * p.stiffness * p.amplitude ** 2) < 1e-9, 'E = ½kA²');
  }
});

import { solveBench } from '../src/core/circuit-workbench.js';
const cell = (id, x) => ({ id, type: 'battery', x, y: 200, rotation: 0, value: 9 });
const lamp = { id: 'L', type: 'bulb', x: 600, y: 200, rotation: 0, value: 12 };
test('Circuit: series cells share one current I = ΣE/R; identical parallel cells act as one bank E_b = E', () => {
  const series = solveBench({ components: [cell('b1', 200), cell('b2', 400), lamp], wires: [{ id: 'w1', a: 'b1:a', b: 'b2:b' }, { id: 'w2', a: 'b2:a', b: 'L:a' }, { id: 'w3', a: 'L:b', b: 'b1:b' }] });
  assert.ok(Math.abs(series.totalCurrent - 18 / 12) < 1e-9, `series I ${series.totalCurrent}`);
  assert.ok(Math.abs(series.sourceVoltage - 18) < 1e-9 && Math.abs(series.totalPower - 27) < 1e-9);
  const parallel = solveBench({ components: [cell('b1', 200), cell('b2', 400), lamp], wires: [{ id: 'w1', a: 'b1:a', b: 'b2:a' }, { id: 'w2', a: 'b1:b', b: 'b2:b' }, { id: 'w3', a: 'b1:a', b: 'L:a' }, { id: 'w4', a: 'L:b', b: 'b1:b' }] });
  // Textbook bank of identical cells: E_b = E, I = E/R, each cell carries I/2 (different EMFs: see circuit-kirchhoff-oracles).
  assert.equal(parallel.status, 'running');
  assert.ok(Math.abs(parallel.totalCurrent - 9 / 12) < 1e-9 && Math.abs(parallel.currents.b1 - parallel.currents.b2) < 1e-12);
});

test('Faraday: induced current sign follows ε = −N dΦ/dt (I > 0 exactly when the flux is decreasing)', () => {
  const p = { ...ELECTROMAGNETISM_DEFAULTS, mode: 'induction', turns: 100, area: 0.01, frequency: 1, resistance: 10, magneticField: 0.5 };
  const model = createElectromagneticModel(p);
  for (const t of [0.05, 0.125, 0.3, 0.55, 0.8]) {
    const h = 1e-6, dPhi = (model.at(t + h).flux - model.at(t - h).flux) / (2 * h), s = model.at(t);
    assert.ok(Math.abs(s.emf + p.turns * dPhi) < 1e-6 * Math.max(1, Math.abs(s.emf)), `ε = −N dΦ/dt at t=${t}`);
    assert.equal(Math.sign(s.current), -Math.sign(dPhi), `Lenz sign at t=${t}`);
  }
});

test('Lenz in all four flux quadrants: induced B opposes the change; clockwise (I > 0) ⇔ induced B into the page', () => {
  const p = { ...ELECTROMAGNETISM_DEFAULTS, mode: 'induction', turns: 50, area: 0.02, frequency: 1, resistance: 5, magneticField: 0.4 };
  const model = createElectromagneticModel(p), T = 1;
  const cases = [
    { t: 0.1 * T, phi: 'into', change: 'decreasing', inducedB: 'into' },  // keep the inward flux → clockwise
    { t: 0.4 * T, phi: 'out', change: 'growing', inducedB: 'into' },      // oppose growing outward flux
    { t: 0.6 * T, phi: 'out', change: 'shrinking', inducedB: 'out' },     // keep the outward flux → counter-clockwise
    { t: 0.9 * T, phi: 'into', change: 'growing', inducedB: 'out' }       // oppose growing inward flux
  ];
  for (const c of cases) {
    const s = model.at(c.t);
    assert.equal(s.flux > 0 ? 'into' : 'out', c.phi, `flux sign at ${c.t}`);
    const expectedClockwise = c.inducedB === 'into'; // right-hand rule for a loop in the page
    assert.equal(s.current > 0, expectedClockwise, `current direction at t=${c.t} (${c.phi}, ${c.change})`);
  }
  // Instant of constant flux (dΦ/dt = 0): no induced current.
  assert.ok(Math.abs(model.at(0).current) < 1e-12 && Math.abs(model.at(0.5 * T).current) < 1e-9);
});
