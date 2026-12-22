import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { createNewtonMotion, NEWTON_DEFAULTS } from '../src/core/newton.js';
import { createFrictionMotion, FRICTION_DEFAULTS } from '../src/core/friction.js';
import { defaultLabSetup } from '../src/core/lab-experiments.js';

register(
  'data:text/javascript,' + encodeURIComponent(
    'export async function resolve(s,c,n){return s.endsWith(".css")?{url:new URL(s,c.parentURL).href,format:"module",shortCircuit:true}:n(s,c);}' +
    'export async function load(u,c,n){return u.endsWith(".css")?{format:"module",shortCircuit:true,source:""}:n(u,c);}'
  ),
  import.meta.url
);
const { motionCues, clockRate, slowMotionNote } = await import('../src/pages/benches/motion-cues.js');

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

test('Ground scale and cart pixel position stay strictly consistent for Newton and friction benches', () => {
  const models = [
    createNewtonMotion(defaultLabSetup('newton-second-law')),
    createFrictionMotion(defaultLabSetup('friction'))
  ];
  for (const motion of models) {
    const start = motionCues(motion, 0);
    assert.equal(start.x, start.x0);
    assert.equal(start.ghosts.length, 0);
    assert.equal(start.velocityPx, 0);
    close(start.ppm, start.span / start.range, 1e-12);
    // Ruler ticks (0..10) map identically to cart ppm.
    for (let i = 0; i <= 10; i++) {
      const meters = start.range * i / 10;
      close(start.x0 + meters * start.ppm, start.x0 + start.span * i / 10, 1e-9);
    }
    const end = motionCues(motion, motion.duration);
    assert.ok(end.range >= end.state.position, 'scale range covers full travel without clamping');
    assert.ok(end.x <= end.x0 + end.span + 1e-9, 'cart stays on the ruler');
    assert.ok(end.x - end.x0 >= end.span * 0.5, 'motion covers most of the track');
    for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
      const c = motionCues(motion, motion.duration * frac);
      close(c.x, c.x0 + c.state.position * c.ppm, 1e-9);
    }
  }
});

test('Equal-time-interval ghosts match model positions and grow in spacing (1:3:5:...) when accelerating', () => {
  const models = [
    createNewtonMotion(defaultLabSetup('newton-second-law')),
    createFrictionMotion(defaultLabSetup('friction'))
  ];
  for (const motion of models) {
    const end = motionCues(motion, motion.duration);
    assert.ok(end.ghosts.length >= 4, `expected >=4 ghosts, got ${end.ghosts.length}`);
    assert.equal(end.ghosts[0].t, 0);
    assert.equal(end.ghosts[0].x, end.x0);
    const gaps = [];
    for (let i = 0; i < end.ghosts.length; i++) {
      const g = end.ghosts[i];
      close(g.x, end.x0 + motion.at(g.t).position * end.ppm, 1e-9);
      if (i > 0) {
        close(g.t - end.ghosts[i - 1].t, end.dt, 1e-12);
        gaps.push(g.x - end.ghosts[i - 1].x);
      }
    }
    for (let i = 1; i < gaps.length; i++) {
      assert.ok(gaps[i] > gaps[i - 1], `gap ${i} (${gaps[i]}) should exceed gap ${i - 1} (${gaps[i - 1]})`);
      close(gaps[i] / gaps[0], 2 * i + 1, 1e-9);
    }
    // Earlier ghosts stay anchored at identical pixel positions as time advances.
    const mid = motionCues(motion, motion.duration * 0.5);
    assert.equal(mid.dt, end.dt);
    for (let i = 0; i < mid.ghosts.length; i++) close(mid.ghosts[i].x, end.ghosts[i].x, 1e-9);
  }
});

test('Velocity arrow grows linearly with speed and stays within canvas bounds', () => {
  for (const motion of [
    createNewtonMotion(defaultLabSetup('newton-second-law')),
    createFrictionMotion(defaultLabSetup('friction'))
  ]) {
    const c0 = motionCues(motion, 0);
    const c1 = motionCues(motion, motion.duration * 0.25);
    const c2 = motionCues(motion, motion.duration * 0.5);
    const c3 = motionCues(motion, motion.duration);
    assert.equal(c0.velocityPx, 0);
    assert.ok(c1.velocityPx > 0 && c2.velocityPx > c1.velocityPx && c3.velocityPx > c2.velocityPx);
    close(c1.velocityPx / c3.velocityPx, c1.state.velocity / c3.state.velocity, 1e-9);
    close(c2.velocityPx / c3.velocityPx, c2.state.velocity / c3.state.velocity, 1e-9);
    assert.ok(c3.x + c3.velocityPx < 960, 'velocity arrow stays inside 960px bench');
  }
});

test('Static friction stays at rest; slow and fast acceleration both stay truthful and readable', () => {
  const held = createFrictionMotion({ ...FRICTION_DEFAULTS, force: 10 });
  const cHeld = motionCues(held, 2);
  assert.equal(cHeld.x, cHeld.x0);
  assert.equal(cHeld.ghosts.length, 0);
  assert.equal(cHeld.velocityPx, 0);
  close(cHeld.ppm, cHeld.span / cHeld.range, 1e-12);

  const slow = createNewtonMotion({ ...NEWTON_DEFAULTS, mass: 20, force: 21, friction: 0.1 });
  const cSlow = motionCues(slow, slow.duration);
  assert.ok(cSlow.x - cSlow.x0 > 300, 'slow acceleration still traverses >300px on adapted scale');
  close(cSlow.x, cSlow.x0 + cSlow.state.position * cSlow.ppm, 1e-9);
  assert.ok(cSlow.ghosts.length >= 4);

  const fast = createNewtonMotion({ ...NEWTON_DEFAULTS, mass: 1, force: 80, friction: 0 });
  const cFast = motionCues(fast, fast.duration);
  assert.ok(cFast.x <= cFast.x0 + cFast.span + 1e-9, 'fast acceleration never clips off ruler');
  close(cFast.x, cFast.x0 + cFast.state.position * cFast.ppm, 1e-9);
});

test('Fast periodic benches run in slow motion and say so; ordinary settings keep the normal clock', () => {
  const lorentz = defaultLabSetup('lorentz-force'), fast = { ...lorentz, charge: 10, mass: .1, magneticField: 2 };
  assert.equal(clockRate('lorentz-force', lorentz), .75);
  assert.equal(slowMotionNote(.75), 'Đang chạy');
  const period = 2 * Math.PI * .1 / 20;
  assert.ok(Math.abs(period / clockRate('lorentz-force', fast) - 1) < 1e-9, 'one turn lasts one second on screen');
  assert.match(slowMotionNote(clockRate('lorentz-force', fast)), /chậm 32 lần/);
  assert.equal(clockRate('wave-interference', { frequency: 10 }, 1), .1);
  assert.equal(clockRate('newton-second-law', defaultLabSetup('newton-second-law')), .75);
});
