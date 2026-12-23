import test from 'node:test';
import assert from 'node:assert/strict';
import { createElectromagneticModel, ELECTROMAGNETISM_DEFAULTS } from '../src/core/electromagnetism.js';
import { computeLorentzVisuals, computeInductionVisuals, helixSideView } from '../src/simulations/magnetism/magnetism-visuals.js';

const near = (actual, expected, tol = 1e-6) =>
  assert.ok(Math.abs(actual - expected) <= tol, `expected ${expected}, got ${actual}`);

test('Lorentz visuals keep v perpendicular to F and flip force and orbit sense for opposite charge signs', () => {
  const posModel = createElectromagneticModel({ ...ELECTROMAGNETISM_DEFAULTS, mode: 'lorentz', charge: 2, pitchAngle: 90 });
  const negModel = createElectromagneticModel({ ...ELECTROMAGNETISM_DEFAULTS, mode: 'lorentz', charge: -2, pitchAngle: 90 });

  const pos0 = computeLorentzVisuals(posModel, posModel.at(0), posModel.parameters);
  const neg0 = computeLorentzVisuals(negModel, negModel.at(0), negModel.parameters);

  assert.equal(pos0.sense, 'ccw');
  assert.equal(neg0.sense, 'cw');
  assert.ok(pos0.forceDir.y > 0.99, 'q > 0 moving +x in B(-z) experiences +y force');
  assert.ok(neg0.forceDir.y < -0.99, 'q < 0 moving +x in B(-z) experiences -y force');
  assert.ok(pos0.velocityDir.x > 0.99 && neg0.velocityDir.x > 0.99);

  // Mid-orbit: velocity and Lorentz force remain orthogonal for both signs.
  for (const model of [posModel, negModel]) {
    const state = model.at(model.period * 0.3);
    const vis = computeLorentzVisuals(model, state, model.parameters);
    near(vis.velocityDir.x * vis.forceDir.x + vis.velocityDir.y * vis.forceDir.y, 0, 1e-3);
    assert.equal(vis.chevrons.length, 4);
  }
});

test('parallel velocity (v ∥ B) reports zero Lorentz force and parallel state', () => {
  const parModel = createElectromagneticModel({ ...ELECTROMAGNETISM_DEFAULTS, mode: 'lorentz', pitchAngle: 0 });
  const vis = computeLorentzVisuals(parModel, parModel.at(0.5), parModel.parameters);
  assert.equal(vis.isParallel, true);
  assert.equal(vis.forceDir, null);
  assert.equal(vis.chevrons.length, 0);
});

test('Faraday induction visuals report flux change trend, current direction, and Lenz opposing B', () => {
  const model = createElectromagneticModel({ ...ELECTROMAGNETISM_DEFAULTS, mode: 'induction', frequency: 1 });
  // t = 0: Φ = +Φ₀ (maximum, stationary) => I = 0
  const at0 = computeInductionVisuals(model.at(0), model.parameters);
  assert.equal(at0.bIntoPage, true);
  assert.equal(at0.fluxTrend, 'stationary');
  assert.equal(at0.flowDirection, 0);
  assert.equal(at0.inducedB, 'none');

  // t = T/4: Φ crosses 0 while decreasing (dΦ/dt < 0) => ε > 0 => I > 0 (CW) => induced B is ⊗ ('in')
  const atQuarter = computeInductionVisuals(model.at(model.period / 4), model.parameters);
  assert.equal(atQuarter.fluxTrend, 'decreasing');
  assert.equal(atQuarter.flowDirection, 1);
  assert.equal(atQuarter.inducedB, 'in');

  // t = 3T/4: Φ crosses 0 while increasing (dΦ/dt > 0) => ε < 0 => I < 0 (CCW) => induced B is ⊙ ('out')
  const atThreeQuarter = computeInductionVisuals(model.at(model.period * 0.75), model.parameters);
  assert.equal(atThreeQuarter.fluxTrend, 'increasing');
  assert.equal(atThreeQuarter.flowDirection, -1);
  assert.equal(atThreeQuarter.inducedB, 'out');
});

test('the side view of the helix advances by v∥T per turn, is flat at 90° and never outgrows its window', () => {
  const view = { cx: 100, cy: 200, span: 240, pxPerM: 50 };
  const make = pitchAngle => createElectromagneticModel({ ...ELECTROMAGNETISM_DEFAULTS, mode: 'lorentz', pitchAngle });
  const tilted = make(60);
  const side = helixSideView(tilted, view);
  near(side.pitch, tilted.at(0).parallelSpeed * tilted.period);
  const depth = side.points.at(-1)[1] - side.points[0][1];
  near(depth, view.span * Math.cos(Math.PI / 3), 1e-6);
  const oneTurn = side.place(tilted.at(tilted.period))[1] - side.place(tilted.at(0))[1];
  near(oneTurn / depth, tilted.period / tilted.duration, 1e-6);

  const flat = helixSideView(make(90), view);
  near(flat.pitch, 0);
  assert.ok(flat.points.every(([, y]) => Math.abs(y - view.cy) < 1e-6));
});
