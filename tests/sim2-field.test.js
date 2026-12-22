import test from 'node:test';
import assert from 'node:assert/strict';
import { ELECTRIC_FIELD_DEFAULTS, measureElectricField } from '../src/core/electric-field.js';
import { computeSuperpositionVectors } from '../src/simulations/field/field-visuals.js';

const near = (actual, expected, tol = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tol, `expected ${expected}, got ${actual}`);

test('electric field E1 and E2 contributions sum to E under one shared linear vector scale', () => {
  const charges = ELECTRIC_FIELD_DEFAULTS.map(c => ({ ...c }));
  const probe = { x: 0.4, y: 1.1 };
  const result = computeSuperpositionVectors(charges, probe);
  const direct = measureElectricField(charges, probe);

  near(result.total.ex, direct.ex);
  near(result.total.ey, direct.ey);
  near(result.e1.ex + result.e2.ex, result.total.ex);
  near(result.e1.ey + result.e2.ey, result.total.ey);
  // Drawn pixel vectors must close the parallelogram exactly.
  near(result.vectors.e1.dx + result.vectors.e2.dx, result.vectors.total.dx, 1e-8);
  near(result.vectors.e1.dy + result.vectors.e2.dy, result.vectors.total.dy, 1e-8);
  assert.ok(result.vectors.e1.length > 10 && result.vectors.e2.length > 10 && result.vectors.total.length > 10);
});

test('symmetric equal charges show equal-and-opposite E1 and E2 cancelling to E = 0 at midpoint', () => {
  const charges = [{ x: -1.2, y: 0, charge: 2 }, { x: 1.2, y: 0, charge: 2 }];
  const result = computeSuperpositionVectors(charges, { x: 0, y: 0 });
  near(result.total.magnitude, 0);
  near(result.vectors.total.length, 0);
  assert.ok(result.vectors.e1.dx > 20);
  near(result.vectors.e1.dx, -result.vectors.e2.dx, 1e-8);
  near(result.vectors.e1.dy, 0, 1e-8);
});

test('singularity at a charge still throws without fabricating vectors', () => {
  assert.throws(() => computeSuperpositionVectors(ELECTRIC_FIELD_DEFAULTS, { x: -1.2, y: 0 }), /kỳ dị/);
});
