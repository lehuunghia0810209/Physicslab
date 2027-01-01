// Behaviour the oracle suite (field-oracles.test.js) does not cover.
import test from 'node:test';
import assert from 'node:assert/strict';
import { electricField, magneticField, helmholtzAmpereTurns } from '../src/core/field/sources.js';
import { createFlight, kineticEnergy } from '../src/core/field/particle.js';

const e = 1.602176634e-19, mp = 1.67262192e-27, mu0 = 4e-7 * Math.PI;
const close = (a, b, rel) => assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `${a} ≠ ${b}`);

test('null points: between equal charges, and at d/3 from the smaller of charges 1 : 4', () => {
  assert.ok(Math.hypot(...electricField([{ q: 5e-9, p: [-.08, 0, 0] }, { q: 5e-9, p: [.08, 0, 0] }], [0, 0, 0])) < 1e-9);
  assert.ok(Math.hypot(...electricField([{ q: 1e-9, p: [0, 0, 0] }, { q: 4e-9, p: [.15, 0, 0] }], [.05, 0, 0])) < 1e-9);
});
test('solenoid field falls to one half at the end; Helmholtz field is flat in the middle only', () => {
  const long = { type: 'solenoid', I: 2, N: 4000, R: .01, L: .4 };
  close(magneticField(long, [0, 0, .2])[2], mu0 * 4000 * 2 / .4 / 2, .01);
  const pair = { type: 'helmholtz', I: 1, N: helmholtzAmpereTurns(.05, .16), R: .16 };
  close(magneticField(pair, [0, 0, 0])[2], .05, 1e-8);
  close(magneticField(pair, [0, 0, .016])[2], .05, 2e-4);
  assert.ok(magneticField(pair, [.12, 0, 0])[2] < .045);
});
test('model time does not depend on the frame rate; reset returns to the launch', () => {
  const s = { radius: 10, q: e, m: mp, r0: [0, 0, 0], v0: [3e5, 0, 0], B: [0, 0, .05] }, a = createFlight(s), b = createFlight(s);
  a.advance(1e-6); for (let i = 0; i < 1000; i++) b.advance(1e-9);
  close(b.state.t, 1e-6, 1e-9); a.state.r.forEach((x, i) => assert.ok(Math.abs(x - b.state.r[i]) < 1e-6));
  a.reset(); assert.deepEqual(a.state.r, [0, 0, 0]); assert.equal(a.samples.length, 1); assert.equal(a.ended, null);
});
test('energy theorem holds up to the plate: ΔK = qEd', () => {
  const f = createFlight({ q: e, m: mp, r0: [-.06, 0, 0], v0: [1e5, 0, 0], E: [0, 0, 2e4], plates: { normal: [0, 0, 1], half: .08 } });
  f.advance(1e-3);
  assert.equal(f.ended, 'plate');
  close(kineticEnergy(mp, f.state.v) - mp * 1e10 / 2, e * 2e4 * .08, 1e-6);
});
