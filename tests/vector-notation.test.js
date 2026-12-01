import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// The renderer must keep every vector symbol; here we check the source rule it relies on.
test('Vector notation: every combining arrow in content sits on a single base character', () => {
  const files = ['src/data/curriculum.js', 'src/data/learning/grade10-mechanics.js', 'src/data/learning/grade11.js', 'src/data/learning/grade12.js', 'src/data/learning/lesson-content.js', 'src/data/registry.js'];
  for (const file of files) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    for (const match of text.matchAll(/(.)?\u20d7/gu)) assert.ok(match[1] && /\p{L}/u.test(match[1]), `${file}: arrow without a letter before it`);
  }
});
