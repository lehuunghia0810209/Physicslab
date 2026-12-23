import test from 'node:test';
import assert from 'node:assert/strict';
import { archimedesState, trialDepth, TRIAL, SOLIDS, LIQUIDS, LIQUID_DEPTH, GRAVITY } from '../src/core/archimedes.js';
import { measureLabExperiment } from '../src/core/lab-experiments.js';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const state = (over = {}) => archimedesState({ solid: 'aluminium', liquid: 'water', volume: 100, depth: 10, ...over });

test('hand-worked case: 100 cm³ of aluminium in water', () => {
  const s = state(); // P = 0,27 kg · 9,8; F_A = 0,1 kg · 9,8
  near(s.weight, 2.646); near(s.buoyancy, 0.98); near(s.tension, 1.666); near(s.displaced, 100);
});
test('buoyancy equals the pressure difference between the two faces', () => {
  for (const liquid of Object.keys(LIQUIDS)) for (const depth of [1, 3.5, 4, 6, 11]) {
    const s = state({ liquid, depth }), rho = LIQUIDS[liquid].density, area = 25e-4;
    const bottom = rho * GRAVITY * s.bottom / 100, top = rho * GRAVITY * Math.max(0, s.bottom - s.height) / 100;
    near(s.buoyancy, (bottom - top) * area);
  }
});
test('once fully under, going deeper changes nothing', () => {
  near(state({ depth: 5 }).tension, state({ depth: 11 }).tension);
});
test('the solid does not matter for buoyancy at equal displaced volume, the liquid does', () => {
  near(state({ solid: 'steel' }).buoyancy, state().buoyancy);
  near(state({ liquid: 'brine' }).buoyancy / state().buoyancy, 1.15);
});
test('a light body floats: buoyancy equals weight and the string is slack', () => {
  const s = state({ solid: 'wood', depth: 11 });
  assert.ok(s.floating); near(s.tension, 0); near(s.buoyancy, s.weight); near(s.submerged / s.height, 0.7);
  near(state({ solid: 'wood', depth: 1 }).tension, 0.686 - 0.245);
  assert.equal(state({ solid: 'plastic', liquid: 'brine' }).floating, false);
});
test('tension is never negative, continuous, and the body never reaches the bottom', () => {
  for (const solid of Object.keys(SOLIDS)) for (const liquid of Object.keys(LIQUIDS)) for (const volume of [50, 200]) {
    let last = null;
    for (let depth = -2; depth <= 11; depth += .05) {
      const s = state({ solid, liquid, volume, depth });
      assert.ok(s.tension >= -1e-12 && s.bottom < LIQUID_DEPTH);
      near(s.tension + s.buoyancy, s.weight, 1e-12);
      if (last !== null) assert.ok(Math.abs(s.tension - last) < .02);
      last = s.tension;
    }
  }
});
test('invalid input is refused', () => {
  for (const bad of [{ depth: 12 }, { depth: NaN }, { volume: 500 }, { solid: 'lead' }, { liquid: 'air' }]) assert.throws(() => state(bad), RangeError);
});
test('a trial starts and ends at the set depth and leaves the liquid in between', () => {
  assert.equal(trialDepth(6, 0), 6); assert.equal(trialDepth(6, TRIAL.end), 6);
  assert.ok(trialDepth(6, 1.2) < 0);
});
test('the recorded point is P − F against the displaced volume', () => {
  const row = measureLabExperiment('archimedes', { solid: 'aluminium', liquid: 'water', volume: 100, depth: 2 });
  near(row.x, 50); near(row.y, 0.49); near(row.values.displacedWeight, row.y);
});
