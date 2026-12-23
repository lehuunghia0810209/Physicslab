import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTION_BANK } from '../src/data/learning/question-bank.js';
import { TEACHER_REVIEW_PENDING, TEACHER_APPROVED } from '../src/data/learning/review-status.js';

test('questions waiting for a teacher exist in the bank and are never listed as approved', () => {
  const ids = new Set(QUESTION_BANK.map(q => q.id));
  for (const id of [...TEACHER_REVIEW_PENDING, ...TEACHER_APPROVED]) assert.ok(ids.has(id), id);
  assert.deepEqual(TEACHER_REVIEW_PENDING.filter(id => TEACHER_APPROVED.includes(id)), []);
});
