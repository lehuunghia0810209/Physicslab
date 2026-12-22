import test from 'node:test';
import assert from 'node:assert/strict';
import { contactProfiles } from '../src/simulations/friction/scene-layout.js';
import { wheelAngle } from '../src/engines/apparatus.js';

test('friction close-up: the surfaces always touch and never pass through each other', () => {
  for (const shift of [0, 1.6, 7, 23, -40, 310]) {
    const gaps = contactProfiles(60, 9, shift).map(p => p.upper - p.lower);
    assert.ok(Math.min(...gaps) >= -1e-9, `penetration at shift ${shift}`);
    assert.ok(Math.min(...gaps) < 1e-9, `no contact at shift ${shift}`);
  }
  const touching = shift => contactProfiles(60, 9, shift).filter(p => p.upper - p.lower < 0.22).length;
  assert.ok(touching(0) > touching(23), 'meshed at rest, only a few asperities carry the load when sliding');
});

test('cart wheels roll without slipping', () => {
  const circumference = 2 * Math.PI * 12.5;
  assert.ok(Math.abs(wheelAngle(circumference) - 2 * Math.PI) < 1e-12);
  assert.ok(Math.abs(wheelAngle(circumference * 2, 2) - 2 * Math.PI) < 1e-12);
  assert.equal(wheelAngle(-5), -wheelAngle(5));
});
