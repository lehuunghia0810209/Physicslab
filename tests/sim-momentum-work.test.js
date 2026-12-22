import test from 'node:test';
import assert from 'node:assert/strict';
import { createCollision, COLLISION_DEFAULTS } from '../src/core/momentum.js';
import { createWorkEnergyMotion, WORK_ENERGY_DEFAULTS } from '../src/core/work-energy.js';
import {
  collisionCartSize,
  computeCollisionBounds,
  createWorldMapper,
  computeRulerTicks,
  computeCollisionStrobe,
  computeMomentumComparison
} from '../src/simulations/momentum/scene-layout.js';
import {
  workBlockSize,
  createWorkTrack,
  computeWorkRulerTicks,
  computeWorkStrobe,
  computeWorkEnergyBars
} from '../src/simulations/work-energy/scene-layout.js';

test('momentum scene: carts are enlarged, ruler ticks map linearly, and equal-time strobe reflects velocity change', () => {
  const model = createCollision(COLLISION_DEFAULTS);
  const s1 = collisionCartSize(model.parameters.mass1, 760);
  const s2 = collisionCartSize(model.parameters.mass2, 760);
  assert.ok(s1.width >= 80 && s1.height >= 60, 'cart 1 should be clearly enlarged on desktop');
  assert.ok(s2.width > s1.width, 'heavier cart should be wider');

  const compactSize = collisionCartSize(0.5, 340);
  assert.ok(compactSize.width >= 44 && compactSize.height >= 44, 'compact cart keeps >=44px touch target');

  const bounds = computeCollisionBounds(model);
  const mapper = createWorldMapper(bounds, 760, s1.width, s2.width);
  const ruler = computeRulerTicks(bounds, mapper, 760);
  assert.ok(ruler.ticks.filter(t => t.major).length >= 4, 'metre ruler exposes calibrated major ticks');
  for (const tick of ruler.ticks) {
    assert.ok(Math.abs(tick.x - mapper.toPx(tick.value)) < 1e-6);
  }

  // Equal-time strobe snapshots strictly from model.at(t)
  const strobe = computeCollisionStrobe(model, model.duration, 8);
  assert.ok(strobe.marks.length >= 4);
  for (const mark of strobe.marks) {
    const expected = model.at(mark.t);
    assert.equal(mark.x1, expected.x1);
    assert.equal(mark.x2, expected.x2);
  }
  // Cart 2 starts at rest (dx = 0 before collision) and moves after collision (dx > 0)
  const preMarks = strobe.marks.filter(m => !m.collided);
  const postMarks = strobe.marks.filter(m => m.collided);
  assert.ok(preMarks.length >= 2 && postMarks.length >= 2);
  const preGap2 = Math.abs(preMarks[1].x2 - preMarks[0].x2);
  const postGap2 = Math.abs(postMarks[1].x2 - postMarks[0].x2);
  assert.ok(preGap2 < 1e-9 && postGap2 > 0.5, 'equal-time spacing reveals cart 2 accelerating on impact');
});

test('momentum scene: before and after momentum bars share one linear scale so conserved Σp matches exactly', () => {
  const model = createCollision({ ...COLLISION_DEFAULTS, restitution: 0.6 });
  const preState = model.at(0);
  const postState = model.at(model.duration);

  const compBefore = computeMomentumComparison(model, preState, 760);
  assert.equal(compBefore.before.active, true);
  assert.equal(compBefore.after.active, false);

  const compAfter = computeMomentumComparison(model, postState, 760);
  assert.equal(compAfter.before.active, false);
  assert.equal(compAfter.after.active, true);

  const totalBefore = compAfter.before.rows.find(r => r.key === 'pt');
  const totalAfter = compAfter.after.rows.find(r => r.key === 'pt');
  assert.ok(Math.abs(totalBefore.value - totalAfter.value) < 1e-9);
  assert.ok(Math.abs(totalBefore.signedPx - totalAfter.signedPx) < 1e-9, 'conserved system momentum renders identical bar length');
});

test('work-energy scene: uses full horizontal track, calibrated metre ruler, equal-time accelerating strobe, and live work/KE bars', () => {
  const model = createWorkEnergyMotion(WORK_ENERGY_DEFAULTS);
  const size = workBlockSize(model.parameters.mass, 760);
  assert.ok(size.width >= 90 && size.height >= 68, 'work block is enlarged on desktop');

  const track = createWorkTrack(model.parameters.distance, 760, size.width);
  assert.ok(track.usable > 760 * 0.6, 'track uses most of the canvas width rather than wasting the left half');
  assert.equal(track.toPx(0), track.startX);
  assert.ok(Math.abs(track.toPx(model.parameters.distance) - track.endX) < 1e-9);

  const ruler = computeWorkRulerTicks(track, 760);
  assert.ok(ruler.ticks.some(t => t.value === 0 && t.major));
  assert.ok(ruler.ticks.filter(t => t.major).length >= 4);

  // Equal-time strobe gaps must grow strictly under positive acceleration
  const strobe = computeWorkStrobe(model, model.duration, 8);
  assert.ok(strobe.marks.length >= 6);
  const gaps = [];
  for (let i = 1; i < strobe.marks.length; i++) {
    gaps.push(strobe.marks[i].position - strobe.marks[i - 1].position);
  }
  assert.ok(gaps.at(-1) > gaps[0], 'accelerating motion produces wider equal-time spacing');

  const barsEnd = computeWorkEnergyBars(model, model.at(model.duration));
  assert.ok(Math.abs((barsEnd.keNow - barsEnd.ke0) - barsEnd.netWork) < 1e-9, 'work-energy theorem holds in displayed bars');
  assert.ok(barsEnd.keRatio > barsEnd.ke0Ratio);
});
