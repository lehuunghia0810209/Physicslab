import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBenchPreset, solveBench } from '../src/core/circuit-workbench.js';
import { computeBulbVisual, computeWireFlowMarkers } from '../src/simulations/electricity/circuit-visuals.js';

test('bulb brightness follows computed electrical power monotonically without early saturation', () => {
  const off = computeBulbVisual(0);
  const dim = computeBulbVisual(0.75);
  const twoInSeries = computeBulbVisual(1.6875); // two 12Ω bulbs in series on 9V
  const singleBulb = computeBulbVisual(6.75);    // single 12Ω bulb on 9V
  const highVoltage = computeBulbVisual(24);

  assert.equal(off.lit, false);
  assert.equal(off.level, 0);
  assert.ok(dim.lit && twoInSeries.lit && singleBulb.lit && highVoltage.lit);
  assert.ok(dim.level < twoInSeries.level && twoInSeries.level < singleBulb.level && singleBulb.level < highVoltage.level);
  assert.ok(twoInSeries.outerRadius < singleBulb.outerRadius);
  assert.ok(twoInSeries.rayLength < singleBulb.rayLength);
  assert.notEqual(twoInSeries.coreFill, singleBulb.coreFill);
});

test('wire flow markers appear on every live wire in conventional current direction and vanish when switch opens', () => {
  const series = makeBenchPreset('series');
  const solvedRunning = solveBench(series);
  const markers = computeWireFlowMarkers(series, solvedRunning);
  assert.ok(markers.length >= series.wires.length, 'every live wire must show at least one current arrow');
  assert.ok(markers.every(m => Number.isFinite(m.x) && Number.isFinite(m.y) && Number.isFinite(m.angleDeg) && m.current > 0));

  // Reverse a wire endpoint order; its solved wireCurrent flips sign and the arrow direction flips by ~180° (pointing the same physical way!).
  const flipped = structuredClone(series);
  const w1 = flipped.wires[0];
  [w1.a, w1.b] = [w1.b, w1.a];
  const solvedFlipped = solveBench(flipped);
  assert.ok(solvedRunning.wireCurrents[w1.id] * solvedFlipped.wireCurrents[w1.id] < 0);
  const mOrig = markers.find(m => m.wireId === w1.id);
  const mFlip = computeWireFlowMarkers(flipped, solvedFlipped).find(m => m.wireId === w1.id);
  const dot = Math.cos(mOrig.angleDeg * Math.PI / 180) * Math.cos(mFlip.angleDeg * Math.PI / 180)
    + Math.sin(mOrig.angleDeg * Math.PI / 180) * Math.sin(mFlip.angleDeg * Math.PI / 180);
  assert.ok(dot > 0.99, 'physical conventional current direction must stay unchanged when wire terminals are swapped');

  series.components.find(p => p.type === 'switch').closed = false;
  assert.deepEqual(computeWireFlowMarkers(series, solveBench(series)), []);
});
