import test from 'node:test';
import assert from 'node:assert/strict';
import { guidedLabProgress, LAB_GUIDE_STEPS } from '../src/core/lab-guide.js';

const row = x => ({ readings: { measuredX: x } });

test('Guided lab has three light steps and never marks steps done without evidence', () => {
  const state = guidedLabProgress();
  assert.equal(state.current, 0);
  assert.equal(state.steps.filter(step => step.done).length, 0);
  assert.deepEqual(state.steps.map(step => step.title), ['Thử', 'Quan sát', 'Kết luận']);
  assert.equal(state.steps.length, LAB_GUIDE_STEPS.length);
});

test('Repeated measurements at one x do not satisfy the "observe" step', () => {
  const state = guidedLabProgress({ rows: [row(1), row(1), row(1)] });
  assert.equal(state.distinctX, 1);
  assert.equal(state.steps.find(step => step.id === 'observe').done, false);
  assert.equal(state.steps[state.current].id, 'observe');
});

test('Export only completes analysis once there are three distinct x values; invalid readings are ignored', () => {
  assert.equal(guidedLabProgress({ rows: [row(1), row(2)], exported: true }).complete, false);
  assert.equal(guidedLabProgress({ rows: [row(1), row(2), row(NaN), row(Infinity)], exported: true }).distinctX, 2);
  const done = guidedLabProgress({ rows: [row(1), row(2), row(3)], exported: true });
  assert.equal(done.complete, true);
  assert.equal(done.current, -1);
  assert.equal(guidedLabProgress({ rows: [row(1), row(2), row(3)], concluded: true }).complete, true, 'a written conclusion also finishes');
});

import { hookeGuideProgress, circuitGuideProgress, gasGuideProgress } from '../src/core/lab-guide.js';

test('Hooke guide needs three masses on the same spring and an export', () => {
  const rows = [[0.1, 'a'], [0.2, 'a'], [0.3, 'b']].map(([mass, springId]) => ({ mass, springId, extension: mass }));
  assert.equal(hookeGuideProgress({ mass: 0.3, rows, exported: true }).steps.find(s => s.id === 'observe').done, false);
  const ok = hookeGuideProgress({ rows: [...rows, { mass: 0.3, springId: 'a', extension: 0.3 }], exported: true });
  assert.equal(ok.complete, true);
  assert.equal(hookeGuideProgress({ mass: 0 }).current, 0);
});

test('Circuit guide ignores open or shorted samples and requires three different currents', () => {
  const parts = [{ type: 'battery' }, { type: 'resistor' }];
  const open = circuitGuideProgress({ components: parts, status: 'open', samples: [{ status: 'Hở', current: 0 }, { status: 'Đoản mạch', current: 9 }] });
  assert.equal(open.steps[open.current].id, 'try');
  const samples = [0.5, 0.5, 1].map(current => ({ status: 'Kín', current }));
  assert.equal(circuitGuideProgress({ components: parts, samples, exported: true }).complete, false);
  assert.equal(circuitGuideProgress({ components: parts, samples: [...samples, { status: 'Kín', current: 1.5 }], exported: true }).complete, true);
  assert.equal(circuitGuideProgress({ components: [{ type: 'resistor' }] }).current, 0);
});

test('Gas guide counts distinct recorded states, not repeated captures', () => {
  const row = pressure => ({ pressure, volume: 1 / pressure });
  assert.equal(gasGuideProgress({ rows: [row(1), row(1), row(1)], exported: true }).complete, false);
  assert.equal(gasGuideProgress({ rows: [row(1), row(2), row(3)], exported: true }).complete, true);
  assert.equal(gasGuideProgress({ rows: [{ pressure: NaN, volume: 1 }] }).current, 0);
});
