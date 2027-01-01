import test from 'node:test';
import assert from 'node:assert/strict';
import { createLab, flightSetup, direction, angles, BULB, PLATE_HALF, inChamber, SPECIES } from '../src/field/state.js';
import { PRESETS } from '../src/field/presets.js';
import { length } from '../src/core/field/particle.js';

const run = (lab, seconds) => { lab.launch(); for (let t = 0; t < seconds && lab.state.playing; t += .02) lab.tick(.02); };
test('every preset opens with everything inside its chamber and a defined reading', () => {
  const lab = createLab();
  for (const [id, preset] of Object.entries(PRESETS)) {
    assert.ok(lab.open(id)); const s = lab.state, r = lab.readings();
    assert.equal(s.chamber, preset.chamber);
    if (preset.beam) { assert.ok(length(s.beam.r0) < BULB, id); if (s.beam.E) assert.ok(Math.abs(s.beam.r0[2]) < PLATE_HALF, id); assert.ok(Number.isFinite(r.K)); }
    else { assert.ok(inChamber(s.probes[s.chamber]), id); assert.ok(Number.isFinite(r.size), id); }
  }
  assert.equal(lab.open('nope'), false);
});
test('presets show what they promise', () => {
  const lab = createLab('circle');
  run(lab, 8); let r = lab.readings();
  assert.equal(r.ended, null); assert.ok(Math.abs(r.orbit.radius / r.prediction.radius - 1) < 1e-3); assert.ok(Math.abs(r.orbit.period / r.prediction.period - 1) < 1e-3);
  for (const species of ['deuteron', 'alpha', 'hydride']) { lab.open('circle'); lab.change('beam', { species }); run(lab, 12); assert.equal(lab.flight.ended, null, `${species} stays in the bulb`); }
  lab.open('rest'); run(lab, 20); r = lab.readings(); assert.equal(r.ended, 'plate'); assert.ok(Math.abs((r.K - r.K0) / r.work - 1) < 1e-9);
  lab.open('selector'); run(lab, 20); assert.equal(lab.readings().ended, 'wall'); assert.ok(Math.abs(lab.flight.state.r[2]) < 1e-9);
  lab.open('neutral'); run(lab, 20); assert.ok(Math.abs(lab.flight.state.r[2]) < 1e-12);
  lab.open('parabola'); run(lab, 20); assert.equal(lab.flight.ended, 'wall'); assert.ok(lab.flight.state.r[2] > .02);
  lab.open('helix'); run(lab, 20); assert.ok(lab.readings().t > 2.5 * lab.readings().prediction.period);
  lab.open('electron-beam'); run(lab, 8); assert.ok(Math.abs(lab.readings().orbit.radius - .0534) < 5e-4);
  lab.open('two-signs'); run(lab, 3); const z = lab.flight.state.r[2], twin = lab.state.kept.samples.find(s => s.t >= lab.flight.state.t); assert.ok(z > 0 && twin.r[2] < 0);
});
test('in the real coil field the track does not close on itself', () => {
  const lab = createLab('real-coils'); run(lab, 40);
  assert.equal(lab.flight.ended, null);
  const { period } = lab.readings().orbit, after = lab.flight.samples.find(s => s.t >= period);
  assert.ok(length(after.r.map((x, i) => x - lab.flight.setup.r0[i])) > 5e-4);
});
test('a changed launch keeps the previous track until the student pins one', () => {
  const lab = createLab('circle'); run(lab, 4);
  lab.change('beam', { speed: 1e5 }); assert.equal(lab.flight.state.t, 0); assert.equal(lab.state.kept.beam.speed, 2e5);
  lab.change('beam', { speed: 1.1e5 }); assert.equal(lab.state.kept.beam.speed, 2e5, 'a drag does not replace it');
  run(lab, 4); lab.keep(); lab.change('beam', { B: .02 }); assert.equal(lab.state.kept.beam.speed, 1.1e5);
  lab.forget(); assert.equal(lab.state.kept, null);
});
test('switching chambers brings back what was left there', () => {
  const lab = createLab('dipole'); lab.change('charges', lab.state.charges.slice(0, 1)); lab.chamber('magnetic'); lab.chamber('electric');
  assert.equal(lab.state.charges.length, 1);
});
test('directions and angles are inverse, and coil pairs point along B', () => {
  for (const [az, el] of [[0, 0], [-90, 0], [70, 25], [10, 90]]) { const a = angles(direction(az, el), az); assert.ok(Math.abs(a.az - az) < .1 && Math.abs(a.el - el) < .1); }
  const B = flightSetup({ ...PRESETS['real-coils'].beam, baz: 30, bel: 40 }).B([0, 0, 0]);
  B.forEach((x, i) => assert.ok(Math.abs(x - .05 * direction(30, 40)[i]) < 1e-9));
  assert.ok(Object.values(SPECIES).every(s => s.m > 0));
});
