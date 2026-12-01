import test from 'node:test';
import assert from 'node:assert/strict';
import { gaugeAngle, pressureGaugeMarkup } from '../src/simulations/thermal/pressure-gauge.js';

// Tolerance only absorbs floating-point rounding in log10, not design slack.
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `expected ${expected}, got ${actual}`);

test('log angles for max 1e6 Pa (1..1000 kPa, 3 decades over 270 deg)', () => {
  close(gaugeAngle(1e3, 1e6), -135);
  close(gaugeAngle(1e4, 1e6), -45);
  close(gaugeAngle(1e5, 1e6), 45);
  close(gaugeAngle(1e6, 1e6), 135);
  close(gaugeAngle(1e5), 45); // default maxPa
});

test('angle follows the exact log formula between ticks', () => {
  const p = 101325;
  close(gaugeAngle(p, 1e6), -135 + (270 * Math.log10(p / 1000)) / 3);
});

test('clamps to dial range', () => {
  close(gaugeAngle(5e7, 1e6), 135);
  close(gaugeAngle(500, 1e6), -135);
  close(gaugeAngle(1e5, 1e5), 135);
  close(gaugeAngle(1e4, 1e5), 0);
});

test('invalid pressures sit at min and never leak NaN', () => {
  for (const p of [0, -5, NaN, Infinity, -Infinity, undefined]) {
    close(gaugeAngle(p, 1e6), -135);
    const svg = pressureGaugeMarkup({ pressurePa: p });
    assert.ok(!svg.includes('NaN'), `NaN in markup for ${p}`);
    assert.ok(svg.includes('n/a'), `missing n/a marker for ${p}`);
  }
});

test('markup has unit, log note and over/under indication', () => {
  const ok = pressureGaugeMarkup({ pressurePa: 101325, cx: 50, cy: 60 });
  assert.ok(ok.includes('kPa'));
  assert.ok(ok.includes('thang log'));
  assert.ok(!ok.includes('NaN'));
  assert.ok(pressureGaugeMarkup({ pressurePa: 2e6 }).includes('VƯỢT THANG'));
  assert.ok(pressureGaugeMarkup({ pressurePa: 200 }).includes('DƯỚI THANG'));
});

test('gradient ids are unique per position and bad geometry is sanitised', () => {
  const a = pressureGaugeMarkup({ pressurePa: 1e5, cx: 10, cy: 20 });
  const b = pressureGaugeMarkup({ pressurePa: 1e5, cx: -10.5, cy: 20 });
  assert.ok(a.includes('id="pg_10_20-rim"'));
  assert.ok(b.includes('id="pg__10_5_20-rim"'));
  const bad = pressureGaugeMarkup({ pressurePa: 1e5, maxPa: NaN, cx: NaN, r: -1 });
  assert.ok(!bad.includes('NaN'));
});
