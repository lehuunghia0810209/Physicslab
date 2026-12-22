import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createOscillation, OSCILLATION_DEFAULTS } from '../src/core/oscillation.js';
import {
  oscillatorMassSize,
  oscillatorWorldHalfSpan,
  createOscillatorTrack,
  computeOscillatorEnergyBars
} from '../src/simulations/oscillation/scene-layout.js';
import {
  INCLINED_VIEW,
  BLOCK_HALF_W,
  BLOCK_H,
  rampLengthForAngle,
  computeRampGeometry,
  clampLabelPoint
} from '../src/simulations/inclined/scene-layout.js';

test('spring oscillation scene: enlarged mass, monotonic amplitude scale, symmetric ±A limits, and exact Wđ + Wt = W bars', () => {
  const massSize = oscillatorMassSize(OSCILLATION_DEFAULTS.mass, 760);
  assert.ok(massSize.width >= 90 && massSize.height >= 72, 'spring mass is enlarged on desktop');
  const compact = oscillatorMassSize(0.2, 340);
  assert.ok(compact.width >= 44 && compact.height >= 44, 'compact mass keeps >=44px target');

  // Monotonic displacement scaling as amplitude grows from 0.05 to 2.0 m
  let prevPx = 0;
  for (const amp of [0.05, 0.25, 0.5, 1.0, 1.5, 2.0]) {
    const track = createOscillatorTrack(amp, 760, massSize.width);
    const displacementPx = track.rightAmplitudeX - track.eqX;
    assert.ok(displacementPx > prevPx, `amplitude ${amp} m must increase visible displacement`);
    assert.ok(Math.abs((track.eqX - track.leftAmplitudeX) - displacementPx) < 1e-6, '±A limits stay symmetric about x = 0');
    assert.ok(track.leftAmplitudeX > track.wallRight, 'left amplitude stays clear of anchor wall');
    assert.ok(track.rightAmplitudeX < 760, 'right amplitude stays inside stage');
    assert.ok(oscillatorWorldHalfSpan(amp) >= amp);
    prevPx = displacementPx;
  }

  // Live kinetic/potential energy bar pair synced strictly to engine values
  const model = createOscillation(OSCILLATION_DEFAULTS);
  for (const frac of [0, 0.125, 0.25, 0.375, 0.5, 0.75, 1]) {
    const s = model.at(model.period * frac);
    const bars = computeOscillatorEnergyBars(model, s);
    assert.ok(Math.abs(bars.keRatio + bars.peRatio - 1) < 1e-9, `Wđ + Wt = W at t = ${frac}T`);
    assert.equal(bars.kineticEnergy, s.kineticEnergy);
    assert.equal(bars.potentialEnergy, s.potentialEnergy);
  }
  // At x = +A (t = 0), Wt = 100%, Wđ = 0%; at x = 0 (t = T/4), Wđ = 100%, Wt = 0%
  const atAmp = computeOscillatorEnergyBars(model, model.at(0));
  const atEq = computeOscillatorEnergyBars(model, model.at(model.period / 4));
  assert.ok(atAmp.peRatio > 0.999 && atAmp.keRatio < 1e-9);
  assert.ok(atEq.keRatio > 0.999 && atEq.peRatio < 1e-9);
});

test('inclined plane scene: slope and block are enlarged, stay in bounds across 5°–80°, and canvas text is shortened', () => {
  assert.ok(BLOCK_HALF_W * 2 >= 64 && BLOCK_H >= 42, 'block is enlarged');
  assert.ok(rampLengthForAngle(30) >= 320, 'default 30° ramp is substantially larger than old 220 units');

  for (const angle of [5, 15, 30, 45, 55, 70, 80]) {
    for (const traveled of [0, 0.5, 1]) {
      const g = computeRampGeometry(angle, traveled);
      assert.ok(g.end.x < INCLINED_VIEW.width && g.end.y >= 48, `ramp top stays in view at ${angle}°`);
      assert.ok(g.grip.x <= INCLINED_VIEW.width - 30 && g.grip.y >= 56 && g.grip.y <= INCLINED_VIEW.height - 30, `grip stays in view at ${angle}°`);
      assert.ok(g.block.x > 60 && g.block.y <= INCLINED_VIEW.height - 20, `block stays in view at ${angle}°`);
    }
  }

  const clamped = clampLabelPoint(-40, 10, 'end', 14);
  assert.ok(clamped.x > 0 && clamped.y >= 56 && clamped.y <= INCLINED_VIEW.height - 12);

  // Verify the canvas info text was shortened compared to the old verbose string
  const source = readFileSync(resolve(import.meta.dirname, '../src/simulations/inclined/index.js'), 'utf8');
  const match = source.match(/class="inclined-info">([^<]+)</);
  assert.ok(match, 'inclined-info text element exists');
  assert.ok(match[1].length <= 30, `inclined canvas info text should be concise, got "${match[1]}" (${match[1].length} chars)`);
});
