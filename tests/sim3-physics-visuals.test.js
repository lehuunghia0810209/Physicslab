import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFrictionMotion, FRICTION_DEFAULTS } from '../src/core/friction.js';
import {
  contactRoughness,
  frictionBlockSize,
  frictionCurveGeometry,
  frictionCurveValue,
  frictionMassPlate
} from '../src/simulations/friction/scene-layout.js';
import { newtonBlockSize, newtonMassPlate } from '../src/simulations/newton/scene-layout.js';
import {
  BLOCK_HALF_W,
  BLOCK_H,
  inclinedLocalForceSegments,
  inclinedMassPlate
} from '../src/simulations/inclined/scene-layout.js';

const near = (actual, expected, tol = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tol * Math.max(1, Math.abs(expected)), `${actual} != ${expected}`);

function segmentIntersectsRect({ x1, y1, x2, y2 }, rect, pad = 0) {
  const minX = rect.left - pad;
  const maxX = rect.right + pad;
  const minY = rect.top - pad;
  const maxY = rect.bottom + pad;
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const checks = [
    [-dx, x1 - minX],
    [dx, maxX - x1],
    [-dy, y1 - minY],
    [dy, maxY - y1]
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-12) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

function pointRectDistance(px, py, rect) {
  const cx = Math.max(rect.left, Math.min(rect.right, px));
  const cy = Math.max(rect.top, Math.min(rect.bottom, py));
  return Math.hypot(px - cx, py - cy);
}

test('Friction curve static branch has slope 1 up to F_msn,max and places live dot on it when held', () => {
  const model = createFrictionMotion({ ...FRICTION_DEFAULTS, force: 12 });
  assert.equal(model.threshold, true);
  const f1 = frictionCurveValue(model, 4);
  const f2 = frictionCurveValue(model, 15);
  assert.equal(f1.regime, 'static');
  assert.equal(f2.regime, 'static');
  near(f1.frictionMagnitude, 4);
  near(f2.frictionMagnitude, 15);
  near((f2.frictionMagnitude - f1.frictionMagnitude) / (f2.absForce - f1.absForce), 1);

  const geom = frictionCurveGeometry(model, { x: 100, y: 54, width: 260, height: 112 });
  // Dot at |F| = 12 must lie collinearly on the static segment from origin to peak.
  const vx = geom.peak.x - geom.origin.x;
  const vy = geom.peak.y - geom.origin.y;
  const cross = Math.abs((geom.dot.x - geom.origin.x) * vy - (geom.dot.y - geom.origin.y) * vx);
  assert.ok(cross < 1e-9, `Static dot should sit on slope-1 segment, cross=${cross}`);
  assert.ok(geom.dot.x > geom.origin.x && geom.dot.x < geom.peak.x);
  assert.ok(geom.dot.y < geom.origin.y && geom.dot.y > geom.peak.y);
});

test('Friction curve transitions at F_msn,max and drops to constant kinetic plateau mu_t * N', () => {
  const base = { mass: 5, staticCoefficient: 0.4, kineticCoefficient: 0.25, gravity: 9.81 };
  const sliding = createFrictionMotion({ ...base, force: 22 });
  const expectedLimit = sliding.staticFrictionLimit;
  const expectedKinetic = sliding.parameters.kineticCoefficient * sliding.normalForce;

  const atThreshold = frictionCurveValue(sliding, expectedLimit);
  assert.equal(atThreshold.regime, 'static');
  near(atThreshold.frictionMagnitude, expectedLimit);

  const justAbove = frictionCurveValue(sliding, expectedLimit + 0.05);
  assert.equal(justAbove.regime, 'kinetic');
  near(justAbove.frictionMagnitude, expectedKinetic);
  assert.ok(justAbove.frictionMagnitude < atThreshold.frictionMagnitude);

  for (const pull of [22, 45, 80]) {
    const pt = frictionCurveValue(sliding, pull);
    assert.equal(pt.regime, 'kinetic');
    near(pt.frictionMagnitude, expectedKinetic);
  }

  const geom = frictionCurveGeometry(sliding, { x: 100, y: 54, width: 260, height: 112 });
  assert.equal(geom.hasDrop, true);
  assert.ok(geom.peak.y < geom.dropEnd.y, 'Static peak must be above kinetic plateau in SVG coordinates');
  near(geom.dropEnd.y, geom.plateauEnd.y);
  near(geom.dot.y, geom.dropEnd.y);
  assert.ok(geom.dot.x > geom.peak.x);
});

test('Friction curve handles zero force and negative force in both static and kinetic regimes', () => {
  const zeroModel = createFrictionMotion({ ...FRICTION_DEFAULTS, force: 0 });
  const zeroVal = frictionCurveValue(zeroModel, 0);
  assert.equal(zeroVal.regime, 'static');
  near(zeroVal.absForce, 0);
  near(zeroVal.frictionMagnitude, 0);
  const zeroGeom = frictionCurveGeometry(zeroModel, { x: 90, y: 58, width: 230, height: 104 });
  near(zeroGeom.dot.x, zeroGeom.origin.x);
  near(zeroGeom.dot.y, zeroGeom.origin.y);

  const negStaticModel = createFrictionMotion({ ...FRICTION_DEFAULTS, force: -10 });
  const negStatic = frictionCurveValue(negStaticModel);
  assert.equal(negStatic.regime, 'static');
  near(negStatic.absForce, 10);
  near(negStatic.frictionMagnitude, Math.abs(negStaticModel.frictionForce));

  const negKineticModel = createFrictionMotion({ ...FRICTION_DEFAULTS, force: -40 });
  const negKinetic = frictionCurveValue(negKineticModel);
  assert.equal(negKinetic.regime, 'kinetic');
  near(negKinetic.absForce, 40);
  near(negKinetic.frictionMagnitude, negKineticModel.parameters.kineticCoefficient * negKineticModel.normalForce);
  near(negKinetic.frictionMagnitude, Math.abs(negKineticModel.frictionForce));

  const frictionless = createFrictionMotion({ mass: 5, force: 20, staticCoefficient: 0, kineticCoefficient: 0, gravity: 9.81 });
  const zeroMuGeom = frictionCurveGeometry(frictionless, { x: 90, y: 58, width: 230, height: 104 });
  assert.equal(zeroMuGeom.hasDrop, false);
  near(zeroMuGeom.dot.y, zeroMuGeom.plot.bottom);
});

test('Contact-surface roughness grows monotonically with static and kinetic friction coefficients', () => {
  const zero = contactRoughness(0, 0);
  const smooth = contactRoughness(0.05, 0.03);
  const wood = contactRoughness(0.4, 0.25);
  const rough = contactRoughness(0.85, 0.65);
  assert.equal(zero.amplitude, 0);
  assert.ok(zero.amplitude < smooth.amplitude && smooth.amplitude < wood.amplitude && wood.amplitude < rough.amplitude);
  assert.ok(smooth.teethCount < wood.teethCount && wood.teethCount < rough.teethCount);
});

test('Friction mass plate stays inside the block and never intersects N, P, F, F_ms, or CG dot', () => {
  const masses = [1, 1.5, 2.5, 5, 10.5, 29.5, 30];
  const widths = [320, 390, 680, 1100];
  const floorY = 330;

  for (const stageW of widths) {
    for (const mass of masses) {
      const { width: bw, height: bh } = frictionBlockSize(mass, stageW);
      const cx = stageW * 0.5;
      const cy = floorY - bh / 2;
      const blockTop = floorY - bh;
      const massText = `${mass.toLocaleString('vi-VN')} kg`;
      const plate = frictionMassPlate({ cx, floorY, bw, bh, massText });

      assert.ok(plate.left >= cx - bw / 2 + 2, `plate left inside block (${mass} kg, ${stageW}px)`);
      assert.ok(plate.right <= cx - 4.5, `plate right clear of centerline (${mass} kg, ${stageW}px)`);
      assert.ok(plate.top >= blockTop + 2 && plate.bottom <= floorY - 2, 'plate vertically inside block');

      for (const forceSign of [-1, 1]) {
        const face = cx + forceSign * bw / 2;
        const fEdge = cx - forceSign * bw / 2;
        const arrows = {
          normal: { x1: cx, y1: floorY, x2: cx, y2: floorY - 115 },
          weight: { x1: cx, y1: cy, x2: cx, y2: cy + 120 },
          force: { x1: face, y1: cy, x2: face + forceSign * 80, y2: cy },
          friction: { x1: fEdge, y1: floorY, x2: fEdge - forceSign * 50, y2: floorY }
        };
        for (const [name, seg] of Object.entries(arrows)) {
          assert.equal(
            segmentIntersectsRect(seg, plate, 2.2),
            false,
            `Friction mass plate intersects ${name} (mass=${mass}, stageW=${stageW}, dir=${forceSign})`
          );
        }
      }
      assert.ok(pointRectDistance(cx, cy, plate) > 4.5, 'Friction mass plate clears the CG dot');
    }
  }
});

test('Inclined-plane mass plate stays inside the block and never intersects any force arrow across 5°–80°', () => {
  const angles = [5, 10, 15, 20, 30, 45, 60, 75, 80];
  const masses = [1, 1.5, 4, 12.5, 29.5, 30];

  for (const mass of masses) {
    const massText = `${mass.toLocaleString('vi-VN')} kg`;
    const plate = inclinedMassPlate(massText);
    const rect = { left: plate.x, right: plate.right, top: plate.y, bottom: plate.bottom };

    assert.ok(rect.left >= -BLOCK_HALF_W + 2 && rect.right <= BLOCK_HALF_W - 2, 'plate horizontally inside block');
    assert.ok(rect.top >= -BLOCK_H + 2 && rect.bottom <= -2, 'plate vertically inside block');
    assert.ok(pointRectDistance(0, -BLOCK_H / 2, rect) > 4.8, 'plate clears the CG dot');

    for (const angle of angles) {
      const segments = inclinedLocalForceSegments(angle, { pLen: 96, nLen: 96, pxLen: 96, pyLen: 96, fLen: 80, qLen: 90 });
      for (const [name, seg] of Object.entries(segments)) {
        assert.equal(
          segmentIntersectsRect(seg, rect, 2.0),
          false,
          `Inclined plate intersects ${name} at angle=${angle}°, mass=${mass} kg`
        );
      }
    }
  }
});

test('Newton mass plate stays inside small and large blocks and never intersects N, P, F, F_ms, or CG dot', () => {
  const masses = [1, 1.5, 2.5, 5, 10.5, 29.5, 30];

  for (const mass of masses) {
    const { w, h } = newtonBlockSize(mass);
    const massText = `${mass.toLocaleString('vi-VN')} kg`;
    const plate = newtonMassPlate(w, h, massText);
    const rect = {
      left: plate.x,
      right: plate.right,
      top: plate.localY,
      bottom: plate.localY + plate.height
    };

    assert.ok(rect.left >= -w / 2 + 2 && rect.right <= -5.5, `Newton plate stays left of centerline (m=${mass})`);
    assert.ok(rect.top >= 2 && rect.bottom <= h - 2, `Newton plate vertically inside block (m=${mass})`);
    assert.ok(pointRectDistance(0, h / 2, rect) > 4.5, `Newton plate clears CG dot (m=${mass})`);

    for (const forceSign of [-1, 1]) {
      const arrows = {
        normal: { x1: 0, y1: h, x2: 0, y2: -120 },
        weight: { x1: 0, y1: h / 2, x2: 0, y2: h + 120 },
        force: { x1: forceSign * w / 2, y1: h / 2, x2: forceSign * (w / 2 + 90), y2: h / 2 },
        friction: { x1: -forceSign * w / 2, y1: h, x2: -forceSign * (w / 2 + 60), y2: h }
      };
      for (const [name, seg] of Object.entries(arrows)) {
        assert.equal(
          segmentIntersectsRect(seg, rect, 2.0),
          false,
          `Newton plate intersects ${name} (mass=${mass} kg, dir=${forceSign})`
        );
      }
    }
  }
});
