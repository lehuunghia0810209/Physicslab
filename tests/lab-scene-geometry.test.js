import test from 'node:test';
import assert from 'node:assert/strict';
import { lorentzView, collisionCartCentres } from '../src/core/lab-workbench-model.js';
import { createCollision, COLLISION_DEFAULTS } from '../src/core/momentum.js';

const setup = { charge: 1, mass: 1, speed: 4, magneticField: 0.5, pitchAngle: 90 };

test('Charge perpendicular to B: starts moving up, and seen along B it stays on a circle', () => {
  const early = lorentzView(setup, 0.2);
  assert.ok(early.y < 0, 'screen y decreases because the velocity arrow points up');
  assert.ok(early.face.x > 0 && early.face.y < 0, 'positive charge curves towards the centre on its left');
  for (const time of [0, 1, 3, 7]) { const { face, radius } = lorentzView(setup, time); assert.ok(Math.abs(Math.hypot(face.x, face.y) - radius) < 1e-9); }
});

test('Velocity along or against B drifts straight in the matching direction', () => {
  assert.equal(lorentzView({ ...setup, pitchAngle: 0 }, 1).radius, 0);
  assert.ok(lorentzView({ ...setup, charge: 10, magneticField: 2 }, 1).radius >= 16, 'a tight orbit stays a visible circle');
  assert.ok(lorentzView({ ...setup, pitchAngle: 0 }, 1).x > 0);
  assert.ok(lorentzView({ ...setup, pitchAngle: 180 }, 1).x < 0);
});

test('Without a field the charge keeps going straight', () => {
  const view = lorentzView({ ...setup, magneticField: 0 }, 1);
  assert.equal(view.y, -64);
  assert.equal(view.radius, 0);
});

test('Drawn carts touch at the collision and never pass through each other', () => {
  const model = createCollision({ ...COLLISION_DEFAULTS, restitution: 0 });
  const gap = time => { const { a, b } = collisionCartCentres(model.at(time)); return b - a - 110; };
  assert.ok(Math.abs(gap(0) - COLLISION_DEFAULTS.separation * 25) < 1e-9);
  assert.ok(Math.abs(gap(model.collisionTime)) < 1e-9);
  for (let time = 0; time <= model.duration; time += 0.1) assert.ok(gap(time) >= -1e-9, 'overlap at ' + time);
});
