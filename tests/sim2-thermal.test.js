import test from 'node:test';
import assert from 'node:assert/strict';
import { createIdealGas, IDEAL_GAS_DEFAULTS } from '../src/core/ideal-gas.js';
import { formatGasDisplay, computeGasKinetics } from '../src/simulations/thermal/gas-visuals.js';

const near = (actual, expected, tol = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tol, `expected ${expected}, got ${actual}`);

test('ideal-gas display formatting avoids absurd trailing decimals on large Pa and J values', () => {
  const defaultPressure = createIdealGas(IDEAL_GAS_DEFAULTS).at(0).pressure; // ~124716.94 Pa
  const paText = formatGasDisplay(defaultPressure, 'pressure');
  assert.ok(!paText.includes(','), `large Pa display should not show decimal cents: got "${paText}"`);
  assert.equal(paText, '124\u00a0717');

  const kpaText = formatGasDisplay(defaultPressure / 1000, 'pressureKpa');
  assert.equal(kpaText, '124,7');

  const uText = formatGasDisplay(3741.508, 'energy');
  assert.equal(uText, '3\u00a0742');

  assert.equal(formatGasDisplay(300, 'temperature'), '300');
  assert.equal(formatGasDisplay(312.5, 'temperature'), '312,5');
  assert.equal(formatGasDisplay(0.02, 'volume'), '0,020');
  assert.equal(formatGasDisplay(NaN, 'pressure'), '—');
});

test('molecule speed ratio and velocity streaks scale with √T while pressure indicators follow wall hits', () => {
  const cold = computeGasKinetics({ time: 1.2, temperature: 150, volume: 0.04, pressure: 31179, amount: 1 });
  const warm = computeGasKinetics({ time: 1.2, temperature: 300, volume: 0.02, pressure: 124717, amount: 1 });
  const hotCompressed = computeGasKinetics({ time: 1.2, temperature: 900, volume: 0.01, pressure: 748302, amount: 1 });

  assert.equal(cold.particles.length, 28);
  assert.equal(warm.particles.length, 28);
  assert.equal(hotCompressed.particles.length, 28);

  near(warm.speedRatio, 1);
  near(hotCompressed.speedRatio, Math.sqrt(3));
  assert.ok(cold.tailLen < warm.tailLen && warm.tailLen < hotCompressed.tailLen);
  assert.ok(cold.pressureLevel < warm.pressureLevel && warm.pressureLevel < hotCompressed.pressureLevel);
  assert.ok(cold.collisionIndex < warm.collisionIndex && warm.collisionIndex < hotCompressed.collisionIndex);
});
