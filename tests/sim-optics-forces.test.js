import test from 'node:test';
import assert from 'node:assert/strict';
import { createThinLens, OPTICS_DEFAULTS } from '../src/core/optics.js';
import { createNewtonMotion, NEWTON_DEFAULTS } from '../src/core/newton.js';
import { createFrictionMotion, FRICTION_DEFAULTS } from '../src/core/friction.js';
import {
  OPTICS_VIEW,
  computeEnlargedOpticsGeometry,
  computeEnlargedScreenFootprint,
  resolveOpticsLabels,
  boxesOverlap
} from '../src/simulations/optics/scene-layout.js';
import { resolveNewtonForceLabels, rectsOverlap } from '../src/simulations/newton/scene-layout.js';
import { frictionBlockSize, resolveFrictionLabels, frictionBoxesOverlap } from '../src/simulations/friction/scene-layout.js';

test('lens scene: vertical drawing scale enlarges object and image while keeping exact paraxial intersections and zero label collisions', () => {
  const cases = [
    { name: 'default real', params: OPTICS_DEFAULTS, screen: 0.15, scale: 760 },
    { name: 'near 2F real', params: { focalLength: 0.1, objectDistance: 0.2, objectHeight: 0.05 }, screen: 0.2, scale: 760 },
    { name: 'magnified real', params: { focalLength: 0.1, objectDistance: 0.15, objectHeight: 0.04 }, screen: 0.3, scale: 760 },
    { name: 'virtual', params: { focalLength: 0.1, objectDistance: 0.05, objectHeight: 0.05 }, screen: 0.15, scale: 760 },
    { name: 'at focus', params: { focalLength: 0.1, objectDistance: 0.1, objectHeight: 0.05 }, screen: 0.15, scale: 760 },
    { name: 'tiny object', params: { focalLength: 0.2, objectDistance: 0.8, objectHeight: 0.02 }, screen: 0.27, scale: 360 }
  ];

  // Default object and image must be visibly larger than the old isotropic 38px / 19px heights
  const defModel = createThinLens(OPTICS_DEFAULTS);
  const defState = defModel.at(OPTICS_DEFAULTS.objectDistance);
  const defGeom = computeEnlargedOpticsGeometry(OPTICS_DEFAULTS, defState, 760);
  assert.ok(defGeom.h >= 65, `default drawn object height should be enlarged, got ${defGeom.h}`);
  assert.ok(Math.abs(defGeom.imageY - OPTICS_VIEW.axisY) >= 32, 'default drawn image height should be enlarged');
  assert.ok(defGeom.verticalScale > 1.5, 'vertical visual scale factor is explicitly reported');

  // Monotonic in objectHeight
  const taller = computeEnlargedOpticsGeometry({ ...OPTICS_DEFAULTS, objectHeight: 0.1 }, defState, 760);
  assert.ok(taller.h > defGeom.h, 'increasing object height h strictly increases drawn object height');

  for (const c of cases) {
    const model = createThinLens(c.params);
    const state = model.at(c.params.objectDistance);
    const geom = computeEnlargedOpticsGeometry(c.params, state, c.scale);
    // Paraxial invariant: parallel ray crosses the axis at exact F' = lensX + f * scale
    const yAtFocus = geom.outgoingParallelY(OPTICS_VIEW.lensX + c.params.focalLength * c.scale);
    assert.ok(Math.abs(yAtFocus - OPTICS_VIEW.axisY) < 1e-7, `${c.name}: ray passes through exact F'`);
    // When image is finite, both principal rays intersect at exact (imageX, imageY)
    if (geom.imageX !== null) {
      assert.ok(Math.abs(geom.outgoingParallelY(geom.imageX) - geom.imageY) < 1e-6, `${c.name}: parallel ray meets image tip`);
      assert.ok(Math.abs(geom.outgoingCentralY(geom.imageX) - geom.imageY) < 1e-6, `${c.name}: central ray meets image tip`);
    }

    const footprint = computeEnlargedScreenFootprint(c.params, state, c.scale, c.screen);
    const screenX = OPTICS_VIEW.lensX + c.screen * c.scale;
    const labels = resolveOpticsLabels({ geometry: geom, state, scale: c.scale, screenX, footprint });

    // Every pair of placed labels must NOT overlap!
    const allPlaced = [
      labels.O, labels.A, labels.B, labels.APrime, labels.BPrime, labels.spotLabel,
      ...labels.marks.map(m => m.placed)
    ].filter(Boolean);
    for (let i = 0; i < allPlaced.length; i++) {
      for (let j = i + 1; j < allPlaced.length; j++) {
        assert.equal(
          boxesOverlap(allPlaced[i].box, allPlaced[j].box, 1),
          false,
          `${c.name}: labels "${allPlaced[i].text}" and "${allPlaced[j].text}" must not overlap`
        );
      }
    }
  }
});

test('newton scene: P, F_ms, F, N, v, a, ΣF labels never overlap across positive/negative force and desktop/mobile widths', () => {
  const scenarios = [
    { name: 'default right push desktop', params: NEWTON_DEFAULTS, W: 760, t: 0 },
    { name: 'left push desktop', params: { ...NEWTON_DEFAULTS, force: -45 }, W: 760, t: 0.5 },
    { name: 'static held desktop', params: { ...NEWTON_DEFAULTS, force: 5, friction: 0.4 }, W: 760, t: 0 },
    { name: 'default right push mobile', params: NEWTON_DEFAULTS, W: 340, t: 0 },
    { name: 'left push mobile', params: { ...NEWTON_DEFAULTS, force: -35 }, W: 340, t: 0.4 }
  ];

  for (const sc of scenarios) {
    const model = createNewtonMotion(sc.params);
    const s = model.at(sc.t);
    const W = sc.W, H = 400, FLOOR = 300;
    const w = 64 + 13 * Math.sqrt(sc.params.mass), h = w * 0.68, d = Math.min(16, w * 0.12);
    const x = W / 2, top = FLOOR - h, cy = FLOOR - h / 2;
    const k = Math.max(0.8, Math.min(2.1, (W * 0.5 - 110) / 80));
    const sign = s.force >= 0 ? 1 : -1;
    const fs = s.frictionSign ?? -sign;
    const face = x + sign * (w / 2 + (sign > 0 ? d * 0.5 : 0));
    const vmax = Math.min(140, H - cy - 14);
    const weight = sc.params.mass * sc.params.gravity;
    const pLen = Math.min(weight * k, Math.max(60, vmax));
    const fLen = Math.abs(s.force) * k;
    const fmsLen = s.frictionForce * k;

    const placed = resolveNewtonForceLabels({
      W, H, floorY: FLOOR, blockX: x, blockW: w, blockH: h, blockD: d,
      forceSign: sign, frictionSign: fs,
      handleX: Math.max(26, Math.min(W - 26, face + sign * (fLen + 22))),
      handleY: cy,
      arrows: {
        force: { visible: fLen > 1.5, x: face, y: cy, ex: face + sign * fLen, ey: cy, text: 'F' },
        friction: { visible: fmsLen > 1.5, x: x + fs * w / 2, y: FLOOR, ex: x + fs * w / 2 + fs * fmsLen, ey: FLOOR, text: `F${s.moving ? 'mst' : 'msn'} = ${s.frictionForce.toFixed(2)} N` },
        weight: { visible: true, x, y: cy, ex: x, ey: cy + pLen, text: `P = ${weight.toFixed(2)} N` },
        normal: { visible: true, x, y: FLOOR, ex: x, ey: FLOOR - pLen, text: `N = ${weight.toFixed(2)} N` },
        velocity: { visible: Math.abs(s.velocity) > 0.1, x: x + sign * 14, y: top - d - 30, ex: x + sign * 14 + Math.sign(s.velocity) * Math.min(w * 1.5, Math.abs(s.velocity) * 7), ey: top - d - 30, text: `v = ${Math.abs(s.velocity).toFixed(2)} m/s` },
        accel: { visible: s.moving && Math.abs(s.acceleration) > 0.1, x: x + sign * 14, y: top - d - 58, ex: x + sign * 14 + Math.sign(s.acceleration) * Math.min(w * 1.5, Math.abs(s.acceleration) * 14), ey: top - d - 58, text: `a = ${Math.abs(s.acceleration).toFixed(2)} m/s²` },
        resultant: { visible: Math.abs(s.netForce) > 0.1, x: x + sign * 14, y: top - d - 86, ex: x + sign * 14 + Math.sign(s.netForce) * Math.min(w * 1.5, Math.abs(s.netForce) * k), ey: top - d - 86, text: `ΣF = ${s.netForce.toFixed(2)} N` }
      }
    });

    // Critical check: P and F_ms MUST NEVER overlap
    if (placed.weight && placed.friction) {
      assert.equal(rectsOverlap(placed.weight.box, placed.friction.box, 2), false, `${sc.name}: P must not overlap F_ms`);
      assert.ok(placed.friction.y < FLOOR, `${sc.name}: F_ms sits above the bench floor`);
      assert.ok(placed.weight.y > FLOOR, `${sc.name}: P sits below the bench floor`);
    }
    // Check all force labels mutually non-overlapping
    const forceEntries = ['friction', 'weight', 'force', 'normal'].filter(key => placed[key]);
    for (let i = 0; i < forceEntries.length; i++) {
      for (let j = i + 1; j < forceEntries.length; j++) {
        assert.equal(
          rectsOverlap(placed[forceEntries[i]].box, placed[forceEntries[j]].box, 1),
          false,
          `${sc.name}: ${forceEntries[i]} and ${forceEntries[j]} labels must not overlap`
        );
      }
    }
  }
});

test('friction scene: P, F_ms, F, N, ΣF, a labels never overlap across sliding/static and positive/negative pulls', () => {
  const scenarios = [
    { name: 'default sliding right desktop', params: FRICTION_DEFAULTS, W: 700, H: 440 },
    { name: 'sliding left desktop', params: { ...FRICTION_DEFAULTS, force: -35 }, W: 700, H: 440 },
    { name: 'static held right desktop', params: { ...FRICTION_DEFAULTS, force: 12 }, W: 700, H: 440 },
    { name: 'sliding left mobile', params: { ...FRICTION_DEFAULTS, force: -30 }, W: 340, H: 440 }
  ];

  for (const sc of scenarios) {
    const model = createFrictionMotion(sc.params);
    const s = model.at(0);
    const { width: bw, height: bh } = frictionBlockSize(sc.params.mass, sc.W);
    const cx = sc.W / 2, floorY = sc.H - 102, cy = floorY - bh / 2, blockTop = floorY - bh;
    const k = Math.min(2.3, sc.W * 0.28 / 80);
    const forceSign = sc.params.force >= 0 ? 1 : -1;
    const fSign = s.frictionForce > 0 ? 1 : s.frictionForce < 0 ? -1 : -forceSign;
    const face = cx + forceSign * bw / 2;
    const weight = sc.params.mass * sc.params.gravity;
    const pLen = Math.min(weight * k, Math.max(46, sc.H - cy - 22));
    const nLen = Math.min(model.normalForce * k, Math.max(46, Math.min(floorY - 120, 120)));
    const fLen = Math.abs(sc.params.force) * k;
    const fmsLen = Math.abs(s.frictionForce) * k;
    const ry = Math.max(126, blockTop - 28);
    const rx = cx + (s.netForce < 0 ? -12 : 12);

    const placed = resolveFrictionLabels({
      W: sc.W, H: sc.H, floorY, cx, bw, bh, forceSign, frictionSign: fSign,
      dynBox: { left: face + forceSign * (fLen + 12) - (forceSign < 0 ? 80 : 0), right: face + forceSign * (fLen + 12) + (forceSign > 0 ? 80 : 0), top: cy - 12, bottom: cy + 32 },
      gaugeBox: { left: sc.W * 0.35, right: sc.W * 0.85, top: 44, bottom: 104 },
      arrows: {
        force: { visible: fLen > 1.5, x: face, y: cy, ex: face + forceSign * fLen, ey: cy, text: `F = ${Math.abs(sc.params.force).toFixed(2)} N` },
        friction: { visible: fmsLen > 1.5, x: cx + fSign * bw / 2, y: floorY, ex: cx + fSign * bw / 2 + fSign * fmsLen, ey: floorY, text: `F${model.threshold ? 'msn' : 'mst'} = ${Math.abs(s.frictionForce).toFixed(2)} N` },
        weight: { visible: true, x: cx, y: cy, ex: cx, ey: cy + pLen, text: `P = ${weight.toFixed(2)} N` },
        normal: { visible: true, x: cx, y: floorY, ex: cx, ey: floorY - nLen, text: `N = ${model.normalForce.toFixed(2)} N` },
        net: { visible: Math.abs(s.netForce) > 0.1, x: rx, y: ry, ex: rx + Math.sign(s.netForce) * Math.min(sc.W * 0.28, Math.abs(s.netForce) * k), ey: ry, text: `ΣF = ${s.netForce.toFixed(2)} N` },
        accel: { visible: Math.abs(s.acceleration) > 0.05, x: rx, y: ry - 26, ex: rx + Math.sign(s.acceleration) * Math.min(sc.W * 0.28, Math.abs(s.acceleration) * k * 5), ey: ry - 26, text: `a = ${s.acceleration.toFixed(2)} m/s²` }
      }
    });

    assert.ok(placed.weight && placed.friction);
    assert.equal(frictionBoxesOverlap(placed.weight.box, placed.friction.box, 2), false, `${sc.name}: P must not overlap F_ms`);
    assert.ok(placed.friction.y < floorY, `${sc.name}: F_ms label stays above floor`);
    assert.ok(placed.weight.y > floorY, `${sc.name}: P label stays below floor`);

    const keys = ['friction', 'weight', 'force', 'normal'].filter(key => placed[key]);
    for (let i = 0; i < keys.length; i++) {
      for (let j = i + 1; j < keys.length; j++) {
        assert.equal(
          frictionBoxesOverlap(placed[keys[i]].box, placed[keys[j]].box, 1),
          false,
          `${sc.name}: ${keys[i]} and ${keys[j]} must not overlap`
        );
      }
    }
  }
});
