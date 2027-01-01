import test from 'node:test';
import assert from 'node:assert/strict';
import { FIELD_MISSIONS } from '../src/data/field-missions.js';
import { PRESETS } from '../src/field/presets.js';
import { COMPLETE_LESSONS } from '../src/data/learning/lesson-content.js';
import { createLab } from '../src/field/state.js';

test('nine missions, each with a prediction, steps, an explanation and a check that has one right answer', () => {
  assert.equal(FIELD_MISSIONS.length, 9); assert.equal(new Set(FIELD_MISSIONS.map(m => m.id)).size, 9);
  const lessons = new Set(COMPLETE_LESSONS.map(l => l.id));
  for (const m of FIELD_MISSIONS) {
    assert.ok(PRESETS[m.preset], m.id); assert.ok(lessons.has(m.lesson), m.lesson);
    assert.equal(m.predict.options.length, 3); assert.equal(m.check.options.length, 4);
    for (const q of [m.predict, m.check]) { assert.equal(q.options.filter(o => o.correct).length, 1, m.id); for (const o of q.options) assert.ok((o.evidence || o.feedback).length > 25, `${m.id}: ${o.text}`); }
    assert.ok(m.steps.length >= 2 && m.explain.length >= 2 && m.observe.endsWith('?'), m.id);
  }
});
test('the right answer does not give itself away by place or length', () => {
  const places = FIELD_MISSIONS.map(m => m.check.options.findIndex(o => o.correct)), longest = FIELD_MISSIONS.filter(m => { const n = m.check.options.map(o => o.text.length); return m.check.options[n.indexOf(Math.max(...n))].correct; });
  assert.equal(new Set(places).size, 4); for (const p of [0, 1, 2, 3]) assert.ok(places.filter(x => x === p).length <= 3); assert.ok(longest.length <= 3, `${longest.length}`);
});

const fly = (lab, patch = {}) => { lab.change('beam', patch); lab.launch(); for (let i = 0; i < 4000 && lab.state.playing; i++) lab.tick(.02); return lab.readings(); };
test('what the missions tell the student to measure really happens', () => {
  const lab = createLab('circle'), h = fly(lab).orbit, d = fly(lab, { species: 'deuteron' }).orbit, he = fly(lab, { species: 'alpha' }).orbit;
  assert.ok(Math.abs(d.radius / h.radius - 2) < .01 && Math.abs(d.period / h.period - 2) < .01 && Math.abs(he.radius / d.radius - 1) < .01);
  const slow = fly(lab, { species: 'proton', speed: 1.5e5 }).orbit, fast = fly(lab, { speed: 3e5 }).orbit;
  assert.ok(Math.abs(fast.radius / slow.radius - 2) < .01 && Math.abs(fast.period / slow.period - 1) < 1e-3);
  lab.open('rest'); const one = fly(lab), two = fly(lab, { E: 4000 }); assert.ok(Math.abs(two.K / one.K - 2) < 1e-6 && one.ended === 'plate');
  lab.open('selector'); assert.ok(Math.abs(fly(lab).r[2]) < 1e-9); assert.ok(fly(lab, { speed: 2e5 }).r[2] > .01); assert.ok(fly(lab, { speed: 4e5 }).r[2] < -.01); assert.ok(Math.abs(fly(lab, { speed: 3e5, species: 'hydride' }).r[2]) < 1e-9);
  lab.open('same-sign'); lab.change('probes', { electric: [0, 0, 0] }); assert.ok(lab.readings().size < 1e-6);
});
