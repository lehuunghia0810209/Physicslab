// The geometry the 3D benches add on top of the engines, checked against formulas written here again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { num, timeAt, needsUpdate } from '../src/scene3d/read.js';
import { ceilNice, steady } from '../src/scene3d/scenes/common.js';
import { onScreen } from '../src/scene3d/scenes/optics.js';
import { fringes } from '../src/scene3d/scenes/ripple.js';
import { createCollision } from '../src/core/momentum.js';
import { LAB_EXPERIMENTS } from '../src/core/lab-experiments.js';
import { SimulationRegistry } from '../src/data/registry.js';
import { readFileSync } from 'node:fs';

test('Readings use three digits, a decimal comma and a true minus sign', () => {
  assert.equal(num(1.2345), '1,23'); assert.equal(num(-0.5), '−0,5'); assert.equal(num(0), '0'); assert.equal(num(NaN), '—'); assert.equal(num(-1e-12), '0');
});
test('A scale only changes in 1–2–5 steps and never during a drag', () => {
  for (const x of [0.013, 0.7, 3, 42, 900]) { const n = ceilNice(x); assert.ok(n >= x && n < 2.5 * x + 1e-12); }
  const s = steady(2); const k = s.for(10); assert.equal(s.for(9), k); s.hold(); assert.equal(s.for(50), k); s.free(); assert.ok(s.for(50) * 50 <= 2 + 1e-9);
});
test('The moment nearest to a position is found on a sampled motion', () => assert.ok(Math.abs(timeAt(t => t * t, 4, x => x - 9) - 3) < 0.011));
test('A bench redraws for time, parameters and extra state only', () => { const a = { t: 1, playing: false, p: { m: 1 }, extra: {} }; assert.equal(needsUpdate(a, { ...a, p: { m: 1 } }), false); assert.equal(needsUpdate(a, { ...a, p: { m: 2 } }), true); assert.equal(needsUpdate(a, { ...a, t: 2 }), true); });

test('Screen: sharp exactly at 1/d + 1/d′ = 1/f, inverted, size d′/d; blurred elsewhere', () => {
  for (const [d, f] of [[0.3, 0.1], [0.25, 0.2], [1, 0.4]]) { const image = d * f / (d - f), at = onScreen({ objectDistance: d, focalLength: f }, 1, 1, image); assert.ok(at.blur < 1e-9); assert.ok(Math.abs(at.size + image / d) < 1e-9); assert.ok(onScreen({ objectDistance: d, focalLength: f }, 1, 1, image * 1.3).blur > 0.1); }
});
test('Screen blur is the width of the light cone that two traced rays leave on it', () => {
  const d = 0.3, f = 0.12, s = 0.27, hit = y => { const slope = y / d - y / f; return y + slope * s; };
  assert.ok(Math.abs(Math.abs(hit(0.05)) - onScreen({ objectDistance: d, focalLength: f }, 0.02, 0.05, s).blur) < 1e-9);
});
test('Still-water lines: the two waves cancel at every drawn point, for every moment', () => {
  const X = -2.1, Y = 0.92; let points = 0;
  for (const [lambda, phase] of [[0.8, 0], [0.5, Math.PI / 2], [1.1, Math.PI]]) for (const line of fringes(lambda, phase, 0.5)) for (const [x, y] of line) { const k = 2 * Math.PI / lambda; for (const wt of [0, 0.9, 2.3]) assert.ok(Math.abs(Math.sin(k * Math.hypot(x - X, y - Y) - wt) + Math.sin(k * Math.hypot(x - X, y + Y) - wt + phase)) < 1e-6); points++; }
  assert.ok(points > 500);
});
test('Carts never pass through each other: the touching faces keep their order all the time', () => {
  for (const p of [{ mass1: 2, mass2: 3, velocity1: 4, velocity2: 0, restitution: 1, separation: 6 }, { mass1: 1, mass2: 9, velocity1: 8, velocity2: -3, restitution: 0.3, separation: 4 }, { mass1: 5, mass2: 1, velocity1: 6, velocity2: 1, restitution: 0, separation: 2 }]) {
    const run = createCollision(p); for (let i = 0; i <= 500; i++) { const m = run.at(run.duration * i / 500); assert.ok(m.x2 - m.x1 > -1e-9, JSON.stringify([p, i, m.x1, m.x2])); }
  }
});
test('Every simulation and every experiment has a first thing to try; the kits exist', () => {
  const catalog = readFileSync(new URL('../src/scene3d/catalog.js', import.meta.url), 'utf8');
  const ids = [...SimulationRegistry.all().map(s => `simulation/${s.id}`), ...LAB_EXPERIMENTS.map(e => `lab/${e.id}`)]; assert.equal(ids.length, 30);
  for (const id of ids) assert.ok(catalog.includes(`'${id}'`), id);
  for (const kit of ['mechanics', 'optics', 'vessels', 'electro']) assert.ok(existsSync(new URL(`../public/scene3d/${kit}.glb`, import.meta.url)));
});
test('three.js stays out of everything a 2D page loads', () => {
  for (const file of ['index.js', 'catalog.js', 'sources.js', 'read.js']) assert.ok(!/^import .*(three|stage\.js|scenes\/)/m.test(readFileSync(new URL(`../src/scene3d/${file}`, import.meta.url), 'utf8')), file);
});
