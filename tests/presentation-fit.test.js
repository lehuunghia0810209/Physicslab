import test from 'node:test';
import assert from 'node:assert/strict';
import { unitsPerPixel, labelScale } from '../src/app/presentation-fit.js';

test('label units follow the rendered scale of a meet-fitted viewBox', () => {
  assert.equal(unitsPerPixel(600, 300, 1200, 600), 0.5);
  // letterboxed: the tighter axis decides the scale
  assert.equal(unitsPerPixel(600, 300, 1200, 300), 1);
  assert.equal(unitsPerPixel(600, 300, 0, 300), 1);
});

test('label scale grows with the projector and never shrinks below the 720p floor', () => {
  assert.equal(labelScale(1280, 720), 1);
  assert.equal(labelScale(768, 1024), 1);
  assert.equal(labelScale(1920, 1080), 1.45);
});
