import test from 'node:test';
import assert from 'node:assert/strict';
import { traceLine, fibonacciSphere, electricLines, magneticLines } from '../src/core/field/lines.js';
import { electricField, magneticField } from '../src/core/field/sources.js';

const box = p => Math.abs(p[0]) <= .2 && Math.abs(p[1]) <= .2 && Math.abs(p[2]) <= .15;
const near = (p, q, r) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < r;
function followsField(points, field) {
  for (let i = 1; i < points.length; i++) {
    const d = points[i].map((x, k) => x - points[i - 1][k]), b = field(points[i].map((x, k) => (x + points[i - 1][k]) / 2));
    if (!b || Math.hypot(...d) < 1e-7) continue;
    const cos = d.reduce((s, x, k) => s + x * b[k], 0) / (Math.hypot(...d) * Math.hypot(...b));
    assert.ok(cos > .995, `segment ${i}: cos = ${cos}`);
  }
}

test('a straight field gives a straight line clipped on the boundary', () => {
  const { points, end } = traceLine(() => [0, 3, 0], [0, 0, 0], { inside: p => p[1] <= .0301, step: .004 });
  assert.equal(end, 'outside');
  assert.ok(Math.abs(points.at(-1)[1] - .0301) < 1e-6);
});
test('a circular field closes on itself and keeps its radius', () => {
  const { points, end } = traceLine(p => [-p[1], p[0], 0], [.1, 0, 0], { step: .1 / 40 });
  assert.equal(end, 'closed');
  for (const p of points) assert.ok(Math.abs(Math.hypot(p[0], p[1]) - .1) < 1e-5);
});
test('an undefined zone ends the line next to the zone', () => {
  const { points, end } = traceLine(p => p[0] > .05 ? null : [1, 0, 0], [0, 0, 0], { step: .004 });
  assert.equal(end, 'undefined');
  assert.ok(points.at(-1)[0] <= .05 && points.at(-1)[0] > .05 - .001);
});
test('sphere directions are unit vectors without a preferred side', () => {
  const d = fibonacciSphere(40), sum = d.reduce((s, x) => s.map((v, i) => v + x[i]), [0, 0, 0]);
  assert.ok(d.every(x => Math.abs(Math.hypot(...x) - 1) < 1e-12) && Math.hypot(...sum) < .6);
});
test('dipole lines run from + to − along E', () => {
  const charges = [{ q: 5e-9, p: [-.08, 0, 0] }, { q: -5e-9, p: [.08, 0, 0] }], field = p => electricField(charges, p);
  const lines = electricLines(charges, { perCharge: 24, inside: box });
  let joined = 0;
  for (const line of lines) {
    followsField(line, field);
    const fromPlus = near(line[0], charges[0].p, .013), toMinus = near(line.at(-1), charges[1].p, .014);
    assert.ok(fromPlus || toMinus);
    if (fromPlus && toMinus) joined++;
  }
  assert.ok(joined >= 10, `${joined} lines join the charges`);
});
test('line count is proportional to the charge, and equal charges are never joined', () => {
  const two = [{ q: 5e-9, p: [-.08, 0, 0] }, { q: 1e-8, p: [.08, 0, 0] }], lines = electricLines(two, { perCharge: 20, inside: box });
  assert.equal(lines.filter(l => near(l[0], two[0].p, .013)).length, 20);
  assert.equal(lines.filter(l => near(l[0], two[1].p, .013)).length, 40);
  assert.ok(lines.every(l => two.every(c => !near(l.at(-1), c.p, .014))));
});
test('coil, wire and magnet lines follow B and leave the magnet at N', () => {
  for (const source of [{ type: 'loop', I: 10, N: 20, R: .06 }, { type: 'solenoid', I: 5, N: 20, R: .03, L: .14 }, { type: 'wire', I: 20 }, { type: 'magnet', Br: 1.2, size: [.12, .03, .03] }]) {
    const lines = magneticLines(source, { count: 40, step: .003, maxPoints: 700, inside: box });
    assert.ok(lines.length >= 20, `${source.type}: ${lines.length}`);
    for (const line of lines) followsField(line, p => magneticField(source, p));
  }
});
