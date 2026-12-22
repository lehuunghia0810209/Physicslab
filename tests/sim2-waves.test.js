import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaveExperiment } from '../src/core/waves.js';
import { computeWavelengthMarker, computeMarkedElementTrace, computeMarkedElementTraces } from '../src/simulations/waves/wave-visuals.js';

const near = (actual, expected, tol = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tol, `expected ${expected}, got ${actual}`);

test('wavelength marker spans exact λ across harmonic, traveling, standing, and constructive interference modes', () => {
  for (const mode of ['harmonic', 'traveling', 'standing', 'interference']) {
    const length = mode === 'harmonic' ? 8 : 10;
    const marker = computeWavelengthMarker({
      mode, amplitude: 0.6, wavelength: 2.5, frequency: 2, phase: 0, phaseDifference: 0, time: 1.5, length
    });
    assert.ok(marker, `expected wavelength marker for mode ${mode}`);
    near(marker.x2 - marker.x1, 2.5);
    assert.ok(marker.x1 >= -1e-9 && marker.x2 <= length + 1e-9);
  }
});

test('pulse mode and destructive interference omit the wavelength marker', () => {
  assert.equal(computeWavelengthMarker({ mode: 'pulse', amplitude: 0.5, wavelength: 4, frequency: 1.5, time: 0.5, length: 8 }), null);
  assert.equal(computeWavelengthMarker({ mode: 'interference', amplitude: 0.5, wavelength: 4, frequency: 1.5, phaseDifference: 180, time: 0.5, length: 10 }), null);
});

test('marked rope element trace stays strictly vertical at fixed x while wave travels horizontally', () => {
  const pulseModel = createWaveExperiment({ mode: 'pulse', boundary: 'fixed', amplitude: 0.8, frequency: 1.5, wavelength: 4, phase: 0, probePosition: 2 });
  // Speed = 6 m/s; bead 12 sits at x = 12/32 * 8 = 3 m; pulse peak reaches x = 3 m around t = 3/6 + 0.35 = 0.85 s.
  const trace = computeMarkedElementTrace(pulseModel, 12, 0.85, { beadCount: 32, steps: 6 });
  near(trace.x, 3);
  assert.ok(trace.samples.every(s => Math.abs(s.x - 3) < 1e-12), 'every trace sample must share fixed x');
  assert.ok(trace.maxY - trace.minY > 0.3, 'rope element must visibly oscillate vertically as pulse arrives');

  const batch = computeMarkedElementTraces(pulseModel, [4, 12, 20, 28], 0.85, { beadCount: 32, steps: 5 });
  assert.equal(batch.length, 4);
  near(batch[1].x, 3);
  assert.ok(batch[1].samples.every(s => Math.abs(s.x - 3) < 1e-12));
});
