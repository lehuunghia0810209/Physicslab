import test from 'node:test';
import assert from 'node:assert/strict';
import { formatReading, formatUncertainty } from '../src/core/format-reading.js';

test('reading precision follows its uncertainty, with a decimal comma', () => {
  assert.equal(formatReading(217.368, 0.5), '217,4');
  assert.equal(formatReading(-12.2625, 0.05), '-12,26');
  assert.equal(formatReading(124716.94, 500), '124\u00a0717');
  assert.equal(formatReading(0.1234, 0.001), '0,123');
  assert.equal(formatReading(2.5, 0), '2,5');
  assert.equal(formatUncertainty(0.0288675), '0,029');
});
