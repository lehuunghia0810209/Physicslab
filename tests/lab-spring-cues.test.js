import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { createOscillation } from '../src/core/oscillation.js';
import { defaultLabSetup } from '../src/core/lab-experiments.js';

register(
  'data:text/javascript,' + encodeURIComponent(
    'export async function resolve(s,c,n){return s.endsWith(".css")?{url:new URL(s,c.parentURL).href,format:"module",shortCircuit:true}:n(s,c);}' +
    'export async function load(u,c,n){return u.endsWith(".css")?{format:"module",shortCircuit:true,source:""}:n(u,c);}'
  ),
  import.meta.url
);
const { springCues } = await import('../src/pages/benches/motion-cues.js');

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

test('At amplitude turning points, v is hidden (0) and a is maximal toward equilibrium', () => {
  const model = createOscillation(defaultLabSetup('spring-oscillation'));
  const T = model.period;

  const posAmp = springCues(model, 0);
  assert.equal(posAmp.velocityPx, 0);
  assert.equal(posAmp.velocityDir, 0);
  close(posAmp.accelerationPx, -100);
  assert.equal(posAmp.accelerationDir, -1);
  close(posAmp.massX, posAmp.x0 + model.parameters.amplitude * 140);

  const negAmp = springCues(model, T / 2);
  assert.equal(negAmp.velocityPx, 0);
  assert.equal(negAmp.velocityDir, 0);
  close(negAmp.accelerationPx, 100);
  assert.equal(negAmp.accelerationDir, 1);
  close(negAmp.massX, negAmp.x0 - model.parameters.amplitude * 140);

  const wrapped = springCues(model, model.duration);
  assert.equal(wrapped.velocityPx, 0);
  close(wrapped.accelerationPx, posAmp.accelerationPx);
});

test('At equilibrium crossings, |v| is maximal and a is hidden (0)', () => {
  const model = createOscillation(defaultLabSetup('spring-oscillation'));
  const T = model.period;

  const eqLeft = springCues(model, T / 4);
  close(eqLeft.massX, eqLeft.x0);
  close(eqLeft.velocityPx, -100);
  assert.equal(eqLeft.velocityDir, -1);
  assert.equal(eqLeft.accelerationPx, 0);
  assert.equal(eqLeft.accelerationDir, 0);

  const eqRight = springCues(model, 3 * T / 4);
  close(eqRight.massX, eqRight.x0);
  close(eqRight.velocityPx, 100);
  assert.equal(eqRight.velocityDir, 1);
  assert.equal(eqRight.accelerationPx, 0);
  assert.equal(eqRight.accelerationDir, 0);
});

test('Acceleration always has opposite sign to displacement and points toward equilibrium', () => {
  const base = defaultLabSetup('spring-oscillation');
  for (const phase of [0, 60, -120]) {
    const model = createOscillation({ ...base, phase });
    for (let i = 0; i < 24; i++) {
      const c = springCues(model, (model.period * i) / 24);
      if (c.accelerationPx !== 0) {
        assert.equal(c.accelerationDir, -Math.sign(c.state.position));
        assert.ok(c.accelerationPx * c.state.position < 0, 'a has opposite sign to x');
        assert.ok((c.massX - c.x0) * c.accelerationPx < 0, 'a arrow points toward equilibrium x0');
        close(c.accelerationPx, (c.state.acceleration / c.aMax) * 100);
      }
      if (c.velocityPx !== 0) {
        assert.equal(c.velocityDir, Math.sign(c.state.velocity));
        close(c.velocityPx, (c.state.velocity / c.vMax) * 100);
      }
    }
  }
});

test('Arrow lengths scale proportionally, hide near zero, and stay inside the 960 px bench', () => {
  const model = createOscillation(defaultLabSetup('spring-oscillation'));
  const T = model.period;

  const c30 = springCues(model, T / 12);
  close(c30.velocityPx, -50);
  close(c30.accelerationPx, -100 * Math.sqrt(3) / 2);

  const c45 = springCues(model, T / 8);
  close(c45.velocityPx, -100 * Math.SQRT1_2);
  close(c45.accelerationPx, -100 * Math.SQRT1_2);

  const nearAmp = springCues(model, 0.001 * T);
  assert.equal(nearAmp.velocityPx, 0);
  assert.ok(nearAmp.accelerationPx < -99);

  const nearEq = springCues(model, 0.251 * T);
  assert.equal(nearEq.accelerationPx, 0);
  assert.ok(nearEq.velocityPx < -99);

  for (const setup of [
    { mass: 0.5, stiffness: 200, amplitude: 2, phase: 0 },
    { mass: 20, stiffness: 1, amplitude: 0.05, phase: 0 }
  ]) {
    const m = createOscillation(setup);
    for (let i = 0; i < 24; i++) {
      const c = springCues(m, (m.period * i) / 24);
      assert.ok(c.massX + c.velocityPx > 0 && c.massX + c.velocityPx < 960, 'v arrow stays in canvas');
      assert.ok(c.massX + c.accelerationPx > 0 && c.massX + c.accelerationPx < 960, 'a arrow stays in canvas');
    }
  }
});
