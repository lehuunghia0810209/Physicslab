// What the guides, the demonstration and the missions tell people to see is checked against the model itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLab, direction } from '../src/field/state.js';
import { PRESETS } from '../src/field/presets.js';
import { GUIDES } from '../src/field/guides.js';
import { TOUR, setStep } from '../src/field/tour.js';
import { TOUR_NOTES } from '../src/data/field-tour-notes.js';
import { FIELD_MISSIONS } from '../src/data/field-missions.js';
import { snapshot, compareRuns } from '../src/field/compare.js';
import { length, cross } from '../src/core/field/particle.js';

const near = (x, y, tolerance) => assert.ok(Math.abs(x - y) <= tolerance, `${x} is not ${y}`);
const words = text => text.split(/\s+/).length;
const fly = (lab, seconds) => { lab.flight.reset(); lab.flight.advance(seconds); return lab; };
const probe = (lab, p) => { lab.state.probes[lab.state.chamber] = p; lab.change('probe'); return lab.readings(); };

test('every phenomenon has one short guide with one right answer', () => {
  assert.deepEqual(Object.keys(GUIDES).sort(), Object.keys(PRESETS).sort());
  for (const [id, g] of Object.entries(GUIDES)) {
    assert.ok(words(g.ask) <= 20 && words(g.act) <= 14 && words(g.see) <= 20 && words(g.why) <= 40, id);
    assert.equal(g.options.length, 2); assert.ok([0, 1].includes(g.answer)); assert.equal(typeof g.done, 'function');
    const lab = createLab(id), start = structuredClone(lab.state); assert.equal(Boolean(g.done(lab, start)), false, `${id} must wait for the student`);
  }
});
test('electric guides say what the probe reads', () => {
  const single = createLab('single'); near(probe(single, [0.12, 0, 0]).size / probe(single, [0.06, 0, 0]).size, 0.25, 1e-9);
  const same = createLab('same-sign'); assert.ok(probe(same, [0, 0, 0]).size < 1e-6 * probe(same, [0.02, 0, 0.06]).size);
  const three = createLab('three-charges'), before = three.readings(); near(before.size, 11100, 60); assert.ok(before.E[2] > 0);
  three.state.charges[2].q = 5e-9; three.change('charges', three.state.charges); near(three.readings().size, 2900, 60); assert.ok(three.readings().E[2] < 0); assert.ok(GUIDES['three-charges'].done(three));
});
test('magnetic guides say what the probe reads', () => {
  const magnet = createLab('magnet'); assert.ok(probe(magnet, [0.08, 0, 0]).B[0] > 0 && probe(magnet, [-0.08, 0, 0]).B[0] > 0, 'out of N on the right, into S on the left');
  const wire = createLab('wire'), b = wire.readings().B; wire.change('source', { I: -10 }); wire.readings().B.forEach((x, i) => near(x, -b[i], 1e-15));
  const loop = createLab('loop'), one = loop.readings().size; loop.change('source', { N: 100 }); near(loop.readings().size / one, 2, 1e-9);
  const coil = createLab('solenoid'), middle = probe(coil, [0, 0, 0]).size; near(probe(coil, [0, 0, 0.02]).size / middle, 1, 0.03); near(probe(coil, [0, 0, 0.07]).size / middle, 0.52, 0.06);
});
test('particle guides say what the flight shows', () => {
  const rest = fly(createLab('rest'), 1e-4); assert.equal(rest.flight.ended, 'plate'); assert.ok(rest.flight.state.r[2] > 0.079, 'the upper plate is the negative one'); near(rest.readings().K / 1.602176634e-19, 2000 * 0.155, 1);
  const bent = fly(createLab('parabola'), 1e-4); assert.ok(bent.flight.state.r[2] > 0.02 && bent.flight.ended === 'wall');
  const helix = fly(createLab('helix'), 4e-7); assert.ok(helix.flight.state.r[0] > -0.1 && !helix.flight.ended); near(helix.readings().v[0], 3e5 * Math.cos(70 * Math.PI / 180), 1);
  const fast = createLab('selector'); fast.change('beam', { speed: 5e5 }); const start = fast.readings().forces; assert.ok(length(start.magnetic) > length(start.electric)); fly(fast, 1.5e-7); const s = fast.flight.state; assert.ok(s.r[2] * start.magnetic[2] > 0);
  const straight = fly(createLab('selector'), 1e-4); near(straight.flight.state.r[2], 0, 1e-6); const n = fly(createLab('neutral'), 1e-4); near(n.flight.state.r[2], 0, 1e-12); assert.equal(length(n.readings().forces.total), 0);
  const beam = createLab('electron-beam'); near(beam.readings().K / 1.602176634e-19, 251, 1); fly(beam, 6e-8); const wide = beam.readings().orbit.radius; beam.change('beam', { B: 0.0015 }); fly(beam, 6e-8); near(beam.readings().orbit.radius / wide, 2 / 3, 1e-3);
});

test('each step of the demonstration restores the same state whatever was done before', () => {
  assert.equal(TOUR.length, 9); assert.equal(TOUR_NOTES.length, 9);
  const state = lab => JSON.stringify([lab.state.preset, lab.state.layers, ...({ electric: () => [lab.state.charges.map(({ q, p }) => [q, p]), lab.state.probes.electric], magnetic: () => [lab.state.source, lab.state.probes.magnetic], particle: () => [lab.state.beam, lab.flight.state, lab.state.marked.particle?.run.results ?? null] })[lab.state.chamber]()]);
  const clean = TOUR.map((_, i) => { const lab = createLab('circle'); setStep(lab, i); return state(lab); }), lab = createLab('helix');
  for (const order of [[0, 1, 2, 3, 4, 5, 6, 7, 8], [8, 3, 7, 0, 5, 2, 6, 1, 4]]) for (const i of order) {
    if (lab.state.chamber === 'electric') { lab.state.charges[0].p = [0.1, 0.1, 0.1]; lab.change('charges', lab.state.charges); } else lab.change('beam', { speed: 1e5, species: 'alpha' }); lab.change('layers', { slice: true, lines: false });
    setStep(lab, i); assert.equal(state(lab), clean[i], `step ${i + 1}`);
  }
  for (const [i, step] of TOUR.entries()) { assert.ok(words(step.title) <= 6 && words(step.goal) <= 14, step.title); for (const key of ['say', 'act', 'see', 'question', 'answer', 'basis']) assert.ok(TOUR_NOTES[i][key].length > 10, `${i + 1} ${key}`); assert.ok(words(TOUR_NOTES[i].answer) <= 52); }
});
test('the numbers in the presenter notes are the numbers on the bench', () => {
  const lab = createLab('circle'), at = i => { setStep(lab, i); return lab.readings(); };
  near(at(0).size, 5990, 5); const plane = probe(lab, [0, 0, 0.03]); near(plane.V, 0, 1e-9); assert.ok(plane.size > 1000);
  const shot = at(4); near(shot.speed, 2e5, 1); near(shot.K / 1.602176634e-19, 209, 0.5); near(shot.angle0, 90, 1e-9);
  const orbit = at(5).orbit; near(orbit.radius, 0.0380, 5e-5); near(orbit.period, 1.19e-6, 5e-9); near(length(orbit.centre.map((x, i) => x - lab.flight.state.r[i])), orbit.radius, 2e-5);
  at(7); lab.flight.advance(2e-6); const c = compareRuns(lab.state.marked.particle.run, snapshot(lab)); assert.deepEqual(c.changed.map(x => x.key), ['species']); near(c.law.measured, 1.001, 5e-4); assert.equal(c.results.find(r => r.key === 'radius').a, '3,80 cm'); assert.equal(c.results.find(r => r.key === 'radius').b, '3,80 cm');
  at(8); lab.change('beam', { B: 0.11 }); lab.flight.advance(2e-6); const d = compareRuns(lab.state.marked.particle.run, snapshot(lab)); near(d.law.measured, 0.5, 1e-4); assert.equal(d.results.find(r => r.key === 'radius').b, '1,90 cm');
});
test('B points at the viewer and H+ turns the other way round than H-', () => {
  const turn = species => { const lab = createLab('circle'); lab.change('beam', { species }); lab.flight.advance(3e-7); const { v } = lab.flight.state, b = direction(lab.state.beam.baz, lab.state.beam.bel); return Math.sign(cross(lab.flight.setup.v0, v).reduce((s, x, i) => s + x * b[i], 0)); };
  assert.equal(turn('proton'), -turn('hydride'));
});

test('both runs of every mission give the readings it compares', () => {
  const run = { // what a student does for the second run, and the ratio B/A the mission is about
    'e-direction': [lab => probe(lab, [0.05, 0, 0]), lab => probe(lab, [0.1, 0, 0]), 'E', 0.25], superposition: [lab => probe(lab, [0, 0, 0]), lab => { lab.state.charges[1].q = -5e-9; lab.change('charges', lab.state.charges); }, 'E', null],
    'electric-force': [() => {}, lab => lab.change('testSign', -1), 'E', 1], 'predict-path': [lab => fly(lab, 3e-6), lab => { lab.change('beam', { species: 'hydride' }); fly(lab, 3e-6); }, 'radius', 1.0011],
    mass: [lab => fly(lab, 3e-6), lab => { lab.change('beam', { species: 'deuteron' }); fly(lab, 3e-6); }, 'period', 1.999], speed: [lab => { lab.change('beam', { speed: 1.5e5 }); fly(lab, 3e-6); }, lab => { lab.change('beam', { speed: 3e5 }); fly(lab, 3e-6); }, 'period', 1],
    'e-vs-b': [lab => fly(lab, 3e-6), lab => { lab.change('beam', { speed: 2e5 }); fly(lab, 3e-6); }, 'speed', null], 'electric-work': [lab => fly(lab, 1e-4), lab => { lab.change('beam', { E: 4000 }); fly(lab, 1e-4); }, 'K', 2], 'model-limits': [lab => fly(lab, 3e-6), lab => { lab.change('beam', { real: false }); fly(lab, 3e-6); }, 'radius', null]
  };
  for (const m of FIELD_MISSIONS) {
    const [first, second, key, ratio] = run[m.id], lab = createLab(m.preset); first(lab); const a = snapshot(lab, 1); second(lab); const c = compareRuns(a, snapshot(lab, 2));
    assert.equal(c.controlled, true, m.id); for (const k of m.measure.show) { const row = c.results.find(r => r.key === k); assert.ok(row && !/chưa/.test(row.a + row.b), `${m.id} ${k}: ${row?.a} ${row?.b}`); }
    if (ratio) near(c.results.find(r => r.key === key).ratio, ratio, 2e-3); if (c.law) assert.equal(c.law.agrees, true, m.id);
  }
  const lab = createLab('selector'); lab.change('beam', { speed: 2e5 }); fly(lab, 3e-6); assert.equal(lab.flight.ended, 'wall'); near(lab.flight.state.r[2], 0.041, 1e-3); assert.ok(lab.flight.setup.E[2] > 0, 'slow particles follow the electric force');
});
