import test from 'node:test';
import assert from 'node:assert/strict';
import { createProjectile, DEFAULTS } from '../src/core/projectile.js';
import { computeStrobeSamples, computeVelocityVectorScale } from '../src/simulations/projectile/projectile-visuals.js';

const near = (actual, expected, tol = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tol, `expected ${expected}, got ${actual}`);

test('equal-Δt projectile strobe positions have constant Δx and changing Δy under gravity', () => {
  const model = createProjectile(DEFAULTS);
  const samples = computeStrobeSamples(model, 10);
  assert.equal(samples.length, 11);
  const dt = model.duration / 10;
  const expectedDx = model.vx0 * dt;
  const expectedAccelStep = -model.parameters.g * dt * dt;

  for (let i = 1; i < samples.length; i++) {
    near(samples[i].t - samples[i - 1].t, dt);
    near(samples[i].dxFromPrev, expectedDx, 1e-7);
  }
  // Vertical step decreases linearly by g·Δt² on each equal time interval.
  for (let i = 2; i < samples.length; i++) {
    near(samples[i].dyFromPrev - samples[i - 1].dyFromPrev, expectedAccelStep, 1e-7);
  }
  assert.ok(samples[1].dyFromPrev > 0, 'ascent step must be upward');
  assert.ok(samples[samples.length - 1].dyFromPrev < 0, 'descent step must be downward');
});

test('zero-duration projectile setup produces one finite strobe sample', () => {
  const model = createProjectile({ v0: 0, angle: 0, height: 0, g: 9.81 });
  const samples = computeStrobeSamples(model, 10);
  assert.equal(samples.length, 1);
  near(samples[0].x, 0);
  near(samples[0].y, 0);
});

test('velocity vector scale stays fixed per flight so vx stays constant while vy reverses', () => {
  const model = createProjectile({ v0: 20, angle: 45, height: 0, g: 9.81 });
  const scale = computeVelocityVectorScale(model);
  assert.ok(Number.isFinite(scale) && scale > 1.8);
  const launch = model.at(0);
  const apex = model.at(model.apexTime);
  const land = model.at(model.duration);
  near(launch.vx * scale, apex.vx * scale);
  near(launch.vx * scale, land.vx * scale);
  assert.ok(launch.vy * scale > 40);
  near(apex.vy * scale, 0, 1e-9);
  assert.ok(land.vy * scale < -40);
});
