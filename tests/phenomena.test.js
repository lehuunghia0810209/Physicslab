import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LAB_QUESTIONS, PAPER_LIGHT, SIMULATION_QUESTIONS, chapter, cutout } from '../src/data/phenomena.js';
import { SimulationRegistry } from '../src/data/registry.js';
import { LAB_EXPERIMENTS } from '../src/core/lab-experiments.js';
import { THPT_PROGRAM } from '../src/data/thpt-program.js';
import { HOME_BENCHES, benchState } from '../src/core/home-benches.js';
import { swing } from '../src/scene3d/scenes/ripple.js';
import { turn } from '../src/scene3d/sources.js';

const picture = name => existsSync(new URL(`../public/cutouts/${name}.webp`, import.meta.url));
const bench = id => HOME_BENCHES.find(item => item.id === id);

test('every simulation and experiment asks a question and has both pictures of its bench', () => {
  assert.deepEqual(Object.keys(SIMULATION_QUESTIONS).sort(), SimulationRegistry.all().map(item => item.id).sort());
  assert.deepEqual(Object.keys(LAB_QUESTIONS).sort(), LAB_EXPERIMENTS.map(item => item.simulationId ?? item.id).sort());
  for (const [kind, all] of [['sim', SIMULATION_QUESTIONS], ['lab', LAB_QUESTIONS]]) for (const [id, { strand, question, then }] of Object.entries(all)) {
    assert.ok(PAPER_LIGHT[strand], id); assert.match(question, /\?$/); assert.ok(then, id);
    assert.ok(picture(`${kind}-${id}`) && picture(`${kind}-${id}-then`), `${kind}-${id}`);
    assert.ok(cutout(kind, id).includes(`data-then="${then}"`));
  }
});

test('a simulation stands on the paper of its library category', () => {
  for (const item of SimulationRegistry.all()) assert.equal(SIMULATION_QUESTIONS[item.id].strand, item.category, item.id);
});

test('chapters name a real strand and an existing picture', () => {
  const topics = [...new Set(THPT_PROGRAM.map(item => item.theme))];
  for (const topic of topics) { const [strand, kind, id] = chapter(topic); assert.ok(PAPER_LIGHT[strand], topic); if (id) assert.ok(picture(`${kind}-${id}`), topic); }
});

test('home projectile: 45° goes farthest, 30° and 60° land together, earlier throws stay', () => {
  const { length, measure, say, ...rest } = bench('projectile-motion');
  const g = rest.p.g, range = angle => rest.p.v0 ** 2 * Math.sin(2 * angle * Math.PI / 180) / g;
  const value = angle => Number.parseFloat(say({ p: { ...rest.p, angle }, t: length({ ...rest.p, angle }), playing: false, extra: { shots: [] } })[0].replace(',', '.'));
  for (const angle of [30, 45, 60, 75]) assert.ok(Math.abs(value(angle) - range(angle)) < 0.06, `${angle}°: ${value(angle)}`);
  assert.equal(value(30), value(60)); assert.ok(value(45) > value(30));
  let now = 0; const state = benchState(bench('projectile-motion'), () => now);
  state.start(); for (let i = 0; i < 200; i++) { now += 40; state.read(); }
  assert.equal(state.read().playing, false); state.set('angle', 60); state.start();
  assert.deepEqual(state.read().extra.shots.map(shot => shot.angle), [30]);
  state.set('v0', 90); assert.equal(state.read().p.v0, 20, 'the speed of the launcher is fixed');
  state.set('angle', 200); assert.equal(state.read().p.angle, 80);
});

test('water between two sources in phase is strongest on the axis and still half a wavelength off it', () => {
  assert.ok(Math.abs(swing(0.3, 0, 1, 0) - 1) < 1e-12);
  assert.ok(swing(0.3, 0, 1, Math.PI) < 1e-12);
});

test('a bench can turn a select with named options, not only numbers', () => {
  const sent = [], select = { min: undefined, max: undefined, value: 'pulse', dispatchEvent: event => sent.push(event.type) };
  assert.equal(turn(select, 'harmonic'), true); assert.equal(select.value, 'harmonic'); assert.deepEqual(sent, ['input', 'change']);
  assert.equal(turn(select, 'harmonic'), false);
});
