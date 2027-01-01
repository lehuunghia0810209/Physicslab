import test from 'node:test';
import assert from 'node:assert/strict';
import { createLab } from '../src/field/state.js';
import { snapshot, compareRuns, settings, toCsv } from '../src/field/compare.js';
import { createNotebook, validateNotebook, FIELD_KEY, NOTE_LIMIT } from '../src/field/notebook.js';

const near = (x, y, tolerance = 1e-3) => assert.ok(Math.abs(x / y - 1) < tolerance, `${x} is not ${y}`);
/** Run A is the preset as it opens (after `first`), run B the same bench after `second`. Particles fly well over one turn. */
function pair(preset, second, first = () => {}) {
  const lab = createLab(preset), fly = () => { if (lab.state.chamber === 'particle') { lab.flight.reset(); lab.flight.advance(4e-6); } return snapshot(lab, 1); };
  first(lab); const a = fly(); second(lab); return compareRuns(a, fly());
}
const beam = patch => lab => lab.change('beam', patch);

test('doubling B halves radius and period', () => {
  const c = pair('circle', beam({ B: 0.11 }));
  assert.equal(c.controlled, true); assert.deepEqual(c.changed.map(x => x.key), ['B']); assert.equal(c.law.expected, 0.5); near(c.law.measured, 0.5); assert.equal(c.law.agrees, true);
  near(c.results.find(r => r.key === 'period').ratio, 0.5); near(c.results.find(r => r.key === 'K').ratio, 1);
});
test('speed changes the radius and leaves the period', () => {
  const c = pair('circle', beam({ speed: 3e5 })); near(c.law.expected, 1.5, 1e-12); near(c.law.measured, 1.5); near(c.results.find(r => r.key === 'period').ratio, 1); near(c.results.find(r => r.key === 'K').ratio, 2.25);
});
test('another particle is one change, with its mass and charge', () => {
  const deuteron = pair('circle', beam({ species: 'deuteron' })); assert.deepEqual(deuteron.changed.map(x => x.key), ['species']); near(deuteron.law.expected, 2.01355 / 1.00728, 1e-9); near(deuteron.law.measured, 1.99900);
  const alpha = pair('circle', beam({ species: 'alpha' })); near(alpha.law.measured, 4.00151 / 2 / 1.00728);
  const negative = pair('circle', beam({ species: 'hydride' })); near(negative.law.measured, 1.00837 / 1.00728); assert.match(negative.text, /ngược lại/); assert.doesNotMatch(deuteron.text, /ngược lại/);
});
test('the angle sets the radius through its sine and the pitch through its cosine', () => {
  const c = pair('helix', beam({ az: 30 })); assert.deepEqual(c.changed.map(x => x.key), ['angle']); near(c.law.expected, 0.5 / Math.sin(70 * Math.PI / 180), 1e-6);
  const lab = createLab('helix'); lab.flight.advance(4e-6); const run = snapshot(lab, 1);
  if (run.results.pitch) near(run.results.pitch, 3e5 * Math.cos(70 * Math.PI / 180) * 2 * Math.PI * 1.00728 * 1.66053906660e-27 / (1.602176634e-19 * 0.1), 2e-3);
});
test('two changes at once never yield a law', () => {
  const c = pair('circle', beam({ B: 0.11, speed: 3e5 })); assert.equal(c.controlled, false); assert.equal(c.law, null); assert.match(c.text, /2 thông số/);
});
test('nothing changed is said plainly', () => assert.match(pair('circle', () => {}).text, /Chưa đổi/));
test('a track shorter than half a turn gives no radius and asks for a longer flight', () => {
  const lab = createLab('circle'); lab.flight.advance(4e-6); const a = snapshot(lab, 1); lab.change('beam', { B: 0.03 }); lab.flight.advance(1e-7); const c = compareRuns(a, snapshot(lab, 2));
  assert.equal(c.law, null); assert.match(c.text, /nửa vòng/); assert.equal(c.results.find(r => r.key === 'radius').b, 'chưa đo được');
});
test('no radius law where the formula does not hold', () => {
  for (const c of [pair('real-coils', beam({ speed: 3e5 })), pair('selector', beam({ speed: 2e5 })), pair('circle', beam({ species: 'neutron' })), pair('circle', beam({ B: 0 })), pair('circle', beam({ real: true }))]) { assert.equal(c.controlled, true, c.changed.map(x => x.key).join()); assert.equal(c.law, null); assert.ok(c.text.length > 20); }
});
test('turning the whole bench changes no radius', () => {
  const c = pair('circle', beam({ r0: [0, 0, 0.03] })); assert.deepEqual(c.changed.map(x => x.key), ['r0']); assert.equal(c.law, null); near(c.results.find(r => r.key === 'radius').ratio, 1);
});
test('one charge: inverse square in distance, proportional in charge', () => {
  const at = x => lab => { lab.state.probes.electric = [x, 0, 0]; lab.change('probe'); };
  const far = pair('single', at(0.1), at(0.05)); assert.deepEqual(far.changed.map(x => x.key), ['probe']); near(far.law.expected, 0.25, 1e-9); near(far.law.measured, 0.25, 1e-9);
  const more = pair('single', lab => { lab.state.charges[0].q = -1e-8; lab.change('charges', lab.state.charges); }); assert.equal(more.changed.length, 1); near(more.law.measured, 2, 1e-9);
});
test('several charges: no ratio is promised', () => {
  const c = pair('dipole', lab => { lab.state.charges[0].q = 1e-8; lab.change('charges', lab.state.charges); }); assert.equal(c.controlled, true); assert.equal(c.law, null); assert.match(c.text, /tổng vectơ/);
  const added = pair('dipole', lab => lab.change('charges', [...lab.state.charges, { id: 'x', q: 1e-9, p: [0, 0, 0.1] }])); assert.deepEqual(added.changed.map(x => x.key), ['count']);
});
test('flipping the test charge keeps E', () => { const c = pair('dipole', lab => lab.change('testSign', -1)); assert.deepEqual(c.changed.map(x => x.key), ['testSign']); near(c.results[0].ratio, 1, 1e-12); assert.equal(c.law, null); });
test('magnetic sources: current, distance, turns, remanence', () => {
  const put = patch => lab => lab.change('source', patch), at = (...p) => lab => { lab.state.probes.magnetic = p; lab.change('probe'); };
  near(pair('wire', put({ I: 5 })).law.measured, 0.5, 1e-9); near(pair('wire', at(0.14, 0, 0)).law.measured, 0.5, 1e-9); near(pair('loop', put({ N: 100 })).law.measured, 2, 1e-6); near(pair('magnet', put({ Br: 0.6 })).law.measured, 0.5, 1e-9); near(pair('solenoid', put({ I: -4 })).law.measured, 2, 1e-9);
  near(pair('loop', put({ R: 0.03 }), at(0, 0, 0)).law.measured, 2, 1e-4); assert.equal(pair('loop', put({ R: 0.03 })).law, null); assert.match(pair('solenoid', put({ N: 40, heights: undefined })).text, /gần bằng/);
});
test('runs of two chambers cannot be compared; another source is one change', () => {
  assert.equal(compareRuns(snapshot(createLab('circle'), 1), snapshot(createLab('wire'), 1)).comparable, false);
  const c = compareRuns(snapshot(createLab('loop'), 1), snapshot(createLab('magnet'), 1)); assert.ok(c.changed.some(x => x.key === 'type')); assert.ok(!c.changed.some(x => ['I', 'N', 'R', 'Br'].includes(x.key)));
});
test('every setting of every preset has a readable text', async () => {
  const { PRESETS } = await import('../src/field/presets.js');
  for (const id of Object.keys(PRESETS)) for (const [key, label, , text] of settings(snapshot(createLab(id), 1))) assert.ok(label && text && !/undefined|NaN|null/.test(text), `${id} ${key}: ${text}`);
});

const memory = (start = {}) => { const data = { ...start }; return { data, getItem: k => data[k] ?? null, setItem(k, v) { if (data.full) throw new Error('quota'); data[k] = v; }, removeItem: k => delete data[k] }; };
test('notebook keeps, edits, removes and brings back a note', () => {
  const store = memory({ 'physicslab.progress.v1': 'keep me' }), book = createNotebook(store), lab = createLab('circle'); lab.flight.advance(2e-6);
  const note = book.add(snapshot(lab, 1700000000000)); book.write(note.id, 'x'.repeat(400)); const again = createNotebook(store);
  assert.equal(again.list().length, 1); assert.equal(again.list()[0].note.length, 300); near(again.list()[0].results.radius, 0.03796);
  const gone = again.remove(note.id); assert.equal(book.list().length, 0); again.restore(gone); assert.equal(book.list().length, 1); assert.equal(store.data['physicslab.progress.v1'], 'keep me'); assert.deepEqual(Object.keys(store.data).sort(), [FIELD_KEY, 'physicslab.progress.v1']);
});
test('notebook of another version or damaged text is never overwritten', () => {
  for (const text of ['{broken', '{"version":2,"notes":[]}', '{"version":1,"notes":[{"id":"a"}]}']) {
    const store = memory({ [FIELD_KEY]: text }), book = createNotebook(store); assert.equal(book.isDamaged(), true); assert.ok(book.add(snapshot(createLab('wire'), 5))); assert.equal(store.data[FIELD_KEY], text); assert.equal(book.isSaved(), false); assert.equal(book.list().length, 1);
  }
});
test('a full or blocked storage keeps the notes in the page and says so', () => {
  const store = memory({ full: true }), book = createNotebook(store); book.add(snapshot(createLab('wire'), 5)); assert.equal(book.isSaved(), false);
  assert.equal(createNotebook({ getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } }).list().length, 0);
});
test('the limit refuses a new note instead of dropping an old one', () => {
  const book = createNotebook(memory()), run = snapshot(createLab('wire'), 5); for (let i = 0; i < NOTE_LIMIT; i++) assert.ok(book.add(run)); assert.equal(book.add(run), null); assert.equal(book.list().length, NOTE_LIMIT); validateNotebook(book.get());
});
test('CSV carries units, decimal commas and defused formulas', () => {
  const book = createNotebook(memory()), lab = createLab('circle'); lab.flight.advance(2e-6); const n = book.add(snapshot(lab, 1700000000000)); book.write(n.id, '=1+1; "x"');
  const [head, row] = toCsv('particle', book.list()).split('\r\n'); assert.match(head, /"r đo được \(cm\)"/); assert.match(row, /"3,79\d"/); assert.match(row, /"'=1\+1; ""x"""/); assert.equal(toCsv('wire' in {} ? '' : 'electric', book.list()).split('\r\n').length, 1);
});
