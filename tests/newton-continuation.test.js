// Oracles from kinematics with Coulomb friction: never from the model under test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewtonMotion, continueNewtonMotion } from '../src/core/newton.js';

const base = { mass: 5, force: 22, friction: 0.15, gravity: 9.81 };
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

test('Changing F mid-run keeps x, v and the earlier history; only a changes', () => {
  const first = createNewtonMotion(base), t0 = 2, before = first.at(t0);
  const next = continueNewtonMotion(first, t0, { ...base, force: -30 });
  for (const t of [0, 0.7, 1.5, 1.999]) { close(next.at(t).position, first.at(t).position); close(next.at(t).velocity, first.at(t).velocity); }
  close(next.at(t0).position, before.position); close(next.at(t0).velocity, before.velocity);
  const limit = 0.15 * 5 * 9.81, a1 = (-30 - limit) / 5; // still moving right: kinetic friction points left too
  const tau = 0.3, s = next.at(t0 + tau);
  close(s.acceleration, a1); close(s.velocity, before.velocity + a1 * tau); close(s.position, before.position + before.velocity * tau + 0.5 * a1 * tau * tau);
  assert.equal(s.frictionSign, -1);
  // After stopping, |F| > μmg so it accelerates to the left with kinetic friction now pointing right.
  const stop = -before.velocity / a1, later = next.at(t0 + stop + 0.5);
  close(later.acceleration, (-30 + limit) / 5); assert.equal(later.frictionSign, 1); assert.ok(later.velocity < 0);
});

test('Removing the force lets kinetic friction stop the block, then static friction keeps it at rest', () => {
  const first = createNewtonMotion(base), before = first.at(2);
  const next = continueNewtonMotion(first, 2, { ...base, force: 0 });
  const g = 0.15 * 9.81, stopAt = before.velocity / g, travel = before.velocity ** 2 / (2 * g);
  close(next.at(2 + stopAt / 2).acceleration, -g);
  const end = next.at(next.duration);
  assert.ok(next.duration > 2 + stopAt); assert.equal(end.velocity, 0); assert.equal(end.moving, false);
  close(end.position, before.position + travel, 1e-9); assert.equal(end.frictionForce, 0);
});

test('Changes chain: each change starts from the state at its own time', () => {
  const one = continueNewtonMotion(createNewtonMotion(base), 1, { ...base, force: 40 });
  const two = continueNewtonMotion(one, 2, { ...base, force: 10 });
  close(two.at(1.5).position, one.at(1.5).position); close(two.at(2).velocity, one.at(2).velocity);
  assert.deepEqual(two.changes.map(change => [change.time, change.parameters.force]), [[1, 40], [2, 10]]);
});
