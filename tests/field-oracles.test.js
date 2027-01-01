// Independent scientific oracle tests for PhysicsLab Field (sources.js and particle.js).
// All reference values are computed independently inside this file from first-principles SI
// formulas or brute-force numerical integration, never from the modules under test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { electricField, electricPotential, magneticField } from '../src/core/field/sources.js';
import { createFlight, forces, uniformPrediction } from '../src/core/field/particle.js';

// Independent SI physical constants.
const C_LIGHT = 299792458; // m/s (exact)
const MU0 = 4 * Math.PI * 1e-7; // N/A^2
const EPS0 = 1 / (MU0 * C_LIGHT * C_LIGHT); // F/m
const K_E = 1 / (4 * Math.PI * EPS0); // N*m^2/C^2 (= 1e-7 * c^2)
const Q_E = 1.602176634e-19; // C
const M_PROTON = 1.67e-27; // kg
const M_ELECTRON = 9.11e-31; // kg

// Vector helpers.
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
];
const norm = (a) => Math.hypot(a[0], a[1], a[2]);
const dist = (a, b) => norm(sub(a, b));

function assertFiniteVec(v, label) {
  assert.ok(Array.isArray(v) && v.length === 3, `${label}: expected 3-vector, got ${v}`);
  assert.ok(v.every(Number.isFinite), `${label}: non-finite vector ${JSON.stringify(v)}`);
}

function assertRelClose(actual, expected, relTol, label) {
  assert.ok(Number.isFinite(actual), `${label}: expected finite number, got ${actual}`);
  const denom = Math.max(Math.abs(expected), 1e-30);
  const rel = Math.abs(actual - expected) / denom;
  assert.ok(
    rel <= relTol,
    `${label}: actual=${actual}, expected=${expected}, relErr=${rel.toExponential(3)} > ${relTol}`
  );
}

function assertVecRelClose(actual, expected, relTol, label) {
  assertFiniteVec(actual, label);
  const denom = Math.max(norm(expected), 1e-30);
  const rel = dist(actual, expected) / denom;
  assert.ok(
    rel <= relTol,
    `${label}: actual=${JSON.stringify(actual)}, expected=${JSON.stringify(expected)}, relErr=${rel.toExponential(3)} > ${relTol}`
  );
}

// Independent Coulomb field & potential formulas.
function oracleCoulombField(charges, p) {
  let ex = 0;
  let ey = 0;
  let ez = 0;
  for (const c of charges) {
    const dx = p[0] - c.p[0];
    const dy = p[1] - c.p[1];
    const dz = p[2] - c.p[2];
    const r2 = dx * dx + dy * dy + dz * dz;
    const invR3 = 1 / (r2 * Math.sqrt(r2));
    const f = K_E * c.q * invR3;
    ex += f * dx;
    ey += f * dy;
    ez += f * dz;
  }
  return [ex, ey, ez];
}

function oracleCoulombPotential(charges, p) {
  let v = 0;
  for (const c of charges) {
    v += (K_E * c.q) / dist(p, c.p);
  }
  return v;
}

// Independent brute-force Biot-Savart integration for a circular loop in z = 0.
function bruteForceLoopField({ I, N, R }, p, segments = 20000) {
  const dPhi = (2 * Math.PI) / segments;
  const pref = (MU0 * N * I * R * dPhi) / (4 * Math.PI);
  const [x, y, z] = p;
  let bx = 0;
  let by = 0;
  let bz = 0;
  for (let k = 0; k < segments; k++) {
    const phi = (k + 0.5) * dPhi;
    const cp = Math.cos(phi);
    const sp = Math.sin(phi);
    const dx = x - R * cp;
    const dy = y - R * sp;
    const r2 = dx * dx + dy * dy + z * z;
    const invR3 = 1 / (r2 * Math.sqrt(r2));
    // dl x (p - r') = R dPhi [-sin phi, cos phi, 0] x [dx, dy, z]
    //               = R dPhi [z cos phi, z sin phi, R - x cos phi - y sin phi]
    bx += z * cp * invR3;
    by += z * sp * invR3;
    bz += (R - x * cp - y * sp) * invR3;
  }
  return [pref * bx, pref * by, pref * bz];
}

// Independent brute-force integration over the two magnetically charged +-x faces of a bar magnet.
// Valid strictly outside the magnet where B = mu0 * H.
function bruteForceBarMagnetOutside({ Br, size: [a, b, c] }, p, n = 200) {
  const [x, y, z] = p;
  const dy = b / n;
  const dz = c / n;
  const pref = (Br / (4 * Math.PI)) * dy * dz;
  const dxp = x - a / 2;
  const dxm = x + a / 2;
  const dxp2 = dxp * dxp;
  const dxm2 = dxm * dxm;
  let bx = 0;
  let by = 0;
  let bz = 0;
  for (let iy = 0; iy < n; iy++) {
    const dy0 = y - (-b / 2 + (iy + 0.5) * dy);
    const dy02 = dy0 * dy0;
    for (let iz = 0; iz < n; iz++) {
      const dz0 = z - (-c / 2 + (iz + 0.5) * dz);
      const yz2 = dy02 + dz0 * dz0;
      const rp2 = dxp2 + yz2;
      const rm2 = dxm2 + yz2;
      const invRp3 = 1 / (rp2 * Math.sqrt(rp2));
      const invRm3 = 1 / (rm2 * Math.sqrt(rm2));
      bx += dxp * invRp3 - dxm * invRm3;
      by += dy0 * (invRp3 - invRm3);
      bz += dz0 * (invRp3 - invRm3);
    }
  }
  return [pref * bx, pref * by, pref * bz];
}

// ============================================================================
// A. Electric field and potential (sources.js)
// ============================================================================

test('A1. Point charge: magnitude and direction at several 3D points (+q and -q)', () => {
  const posCharge = [{ id: 'q1', q: 2.5e-9, p: [0.02, -0.01, 0.03] }];
  const points = [
    [0.07, -0.01, 0.03],
    [0.02, -0.01, -0.05],
    [0.08, 0.05, -0.04],
    [-0.03, -0.06, 0.09]
  ];
  for (const p of points) {
    const actual = electricField(posCharge, p);
    const expected = oracleCoulombField(posCharge, p);
    const rVec = sub(p, posCharge[0].p);
    const r = norm(rVec);
    const expectedMag = (K_E * Math.abs(posCharge[0].q)) / (r * r);
    assertVecRelClose(actual, expected, 1e-7, `pos charge at ${JSON.stringify(p)}`);
    assertRelClose(norm(actual), expectedMag, 1e-7, 'pos charge magnitude');
    const cosAngle = dot(actual, rVec) / (norm(actual) * r);
    assert.ok(cosAngle > 1 - 1e-12, `pos charge E must point radially outward, cos=${cosAngle}`);
  }

  const negCharge = [{ id: 'q2', q: -3.2e-9, p: [-0.01, 0.02, -0.02] }];
  const pNeg = [0.04, -0.03, 0.05];
  const actualNeg = electricField(negCharge, pNeg);
  const expectedNeg = oracleCoulombField(negCharge, pNeg);
  assertVecRelClose(actualNeg, expectedNeg, 1e-7, 'neg charge vector');
  const rVecNeg = sub(pNeg, negCharge[0].p);
  const cosNeg = dot(actualNeg, rVecNeg) / (norm(actualNeg) * norm(rVecNeg));
  assert.ok(cosNeg < -1 + 1e-12, `neg charge E must point radially inward, cos=${cosNeg}`);
});

test('A2. Two charges: superposition matches analytical sum and sum of individual fields', () => {
  const c1 = { id: 'q1', q: 4.0e-9, p: [-0.03, 0.01, 0.02] };
  const c2 = { id: 'q2', q: -1.5e-9, p: [0.04, -0.02, -0.01] };
  const pair = [c1, c2];
  const probes = [
    [0.0, 0.04, 0.03],
    [0.09, 0.02, -0.05],
    [-0.06, -0.04, -0.03]
  ];
  for (const p of probes) {
    const combined = electricField(pair, p);
    const sumIndiv = add(electricField([c1], p), electricField([c2], p));
    const analytical = oracleCoulombField(pair, p);
    assertVecRelClose(combined, analytical, 1e-7, `superposition analytical at ${JSON.stringify(p)}`);
    assertVecRelClose(combined, sumIndiv, 1e-12, `superposition linearity at ${JSON.stringify(p)}`);
  }
});

test('A3. Dipole midpoint and equatorial plane', () => {
  const q = 5.0e-9;
  const d = 0.05;
  const dipole = [
    { id: 'plus', q: +q, p: [-d, 0, 0] },
    { id: 'minus', q: -q, p: [+d, 0, 0] }
  ];
  // Midpoint: E points from +q toward -q (+x) with magnitude 2 k q / d^2; V = 0.
  const eMid = electricField(dipole, [0, 0, 0]);
  const expectedExMid = (2 * K_E * q) / (d * d);
  assertVecRelClose(eMid, [expectedExMid, 0, 0], 1e-7, 'dipole midpoint E');
  const vMid = electricPotential(dipole, [0, 0, 0]);
  assert.ok(Math.abs(vMid) < 1e-12 * ((K_E * q) / d), `dipole midpoint V should be 0, got ${vMid}`);

  // Equatorial point (0, y, z): V = 0 and E is purely along +x with 2 k q d / (d^2 + y^2 + z^2)^(3/2).
  const pEq = [0, 0.04, 0.03];
  const rEq = Math.hypot(d, pEq[1], pEq[2]);
  const expectedExEq = (2 * K_E * q * d) / (rEq * rEq * rEq);
  assertVecRelClose(electricField(dipole, pEq), [expectedExEq, 0, 0], 1e-7, 'dipole equatorial E');
  assert.ok(
    Math.abs(electricPotential(dipole, pEq)) < 1e-12 * ((K_E * q) / rEq),
    'dipole equatorial V should be 0'
  );
});

test('A4. Electric potential and E = -grad V by central differences', () => {
  const charges = [
    { id: 'q1', q: 3.0e-9, p: [-0.04, 0.01, -0.02] },
    { id: 'q2', q: -2.0e-9, p: [0.03, -0.03, 0.01] },
    { id: 'q3', q: 1.5e-9, p: [0.01, 0.04, 0.03] }
  ];
  const h = 1e-6;
  const probes = [
    [0.02, 0.02, -0.03],
    [-0.01, -0.02, 0.04],
    [0.08, -0.05, 0.06]
  ];
  for (const p of probes) {
    const vActual = electricPotential(charges, p);
    const vExpected = oracleCoulombPotential(charges, p);
    assertRelClose(vActual, vExpected, 1e-7, `V at ${JSON.stringify(p)}`);

    const [x, y, z] = p;
    const negGradV = [
      -(electricPotential(charges, [x + h, y, z]) - electricPotential(charges, [x - h, y, z])) / (2 * h),
      -(electricPotential(charges, [x, y + h, z]) - electricPotential(charges, [x, y - h, z])) / (2 * h),
      -(electricPotential(charges, [x, y, z + h]) - electricPotential(charges, [x, y, z - h])) / (2 * h)
    ];
    const eActual = electricField(charges, p);
    assertVecRelClose(eActual, negGradV, 1e-6, `E = -grad V at ${JSON.stringify(p)}`);
  }
});

test('A5. Electric field and potential return null inside 12 mm core radius', () => {
  const charges = [
    { id: 'q1', q: 2e-9, p: [0.01, -0.02, 0.03] },
    { id: 'q2', q: -1e-9, p: [-0.05, 0.04, 0.0] }
  ];
  // Inside 12 mm of q1 (0 mm, 5 mm, 11.9 mm).
  assert.equal(electricField(charges, [0.01, -0.02, 0.03]), null);
  assert.equal(electricPotential(charges, [0.01, -0.02, 0.03]), null);
  assert.equal(electricField(charges, [0.01 + 0.005, -0.02, 0.03]), null);
  assert.equal(electricPotential(charges, [0.01 + 0.005, -0.02, 0.03]), null);
  assert.equal(electricField(charges, [0.01, -0.02 + 0.0119, 0.03]), null);
  assert.equal(electricPotential(charges, [0.01, -0.02 + 0.0119, 0.03]), null);

  // Inside 12 mm of q2.
  assert.equal(electricField(charges, [-0.05, 0.04, 0.0115]), null);
  assert.equal(electricPotential(charges, [-0.05, 0.04, 0.0115]), null);

  // Just outside 12 mm (12.1 mm): well-defined.
  const outside = [0.01, -0.02, 0.03 + 0.0121];
  assertFiniteVec(electricField(charges, outside), 'E outside 12 mm');
  assert.ok(Number.isFinite(electricPotential(charges, outside)), 'V outside 12 mm');
});

// ============================================================================
// B. Magnetic field of current distributions (sources.js)
// ============================================================================

test('B1. Long straight wire: B = mu0 I / (2 pi rho) with right-hand direction and 2 mm core', () => {
  const wire = { type: 'wire', I: 12.0 };
  const probes = [
    [0.05, 0, 0],
    [0, 0.04, 0.12],
    [-0.03, 0.04, -0.07],
    [0.025, -0.06, 0.03]
  ];
  for (const p of probes) {
    const [x, y] = p;
    const rho = Math.hypot(x, y);
    const mag = (MU0 * wire.I) / (2 * Math.PI * rho);
    // Current along +z => phi_hat = [-y/rho, x/rho, 0].
    const expected = [(-y / rho) * mag, (x / rho) * mag, 0];
    const actual = magneticField(wire, p);
    assertVecRelClose(actual, expected, 1e-7, `wire at ${JSON.stringify(p)}`);
  }

  // Negative current flips direction.
  const revWire = { type: 'wire', I: -12.0 };
  const bPos = magneticField(wire, [0.03, 0.04, 0.01]);
  const bNeg = magneticField(revWire, [0.03, 0.04, 0.01]);
  assertVecRelClose(bNeg, scale(bPos, -1), 1e-12, 'reversed wire current');

  // Null within 2 mm wire radius.
  assert.equal(magneticField(wire, [0, 0, 0]), null);
  assert.equal(magneticField(wire, [0.001, 0.001, 0.05]), null);
  assertFiniteVec(magneticField(wire, [0.0021, 0, 0]), 'wire outside 2 mm');
});

test('B2. Circular loop on axis matches exact analytical formula', () => {
  const loop = { type: 'loop', I: 3.5, N: 15, R: 0.06 };
  for (const z of [0, 0.03, -0.06, 0.12]) {
    const denom = Math.pow(loop.R * loop.R + z * z, 1.5);
    const expectedBz = (MU0 * loop.N * loop.I * loop.R * loop.R) / (2 * denom);
    const actual = magneticField(loop, [0, 0, z]);
    assertVecRelClose(actual, [0, 0, expectedBz], 1e-7, `loop on axis z=${z}`);
  }
  // Null within 2 mm of the wire ring.
  assert.equal(magneticField(loop, [loop.R, 0, 0]), null);
  assert.equal(magneticField(loop, [loop.R + 0.001, 0, 0.001]), null);
});

test('B3. Circular loop OFF axis matches brute-force Biot-Savart (20000 segments, rel 1e-6)', () => {
  const loop = { type: 'loop', I: 4.2, N: 8, R: 0.05 };
  const offAxisPoints = [
    [0.02, 0.01, 0.03], // inside radius, above plane
    [0.07, -0.03, -0.02], // outside radius, below plane
    [0.025, -0.015, 0.0], // in loop plane, inside ring
    [-0.08, 0.04, 0.05] // far general 3D point
  ];
  for (const p of offAxisPoints) {
    const actual = magneticField(loop, p);
    const ref = bruteForceLoopField(loop, p, 20000);
    assertVecRelClose(actual, ref, 1e-6, `loop off-axis Biot-Savart at ${JSON.stringify(p)}`);
  }
});

test('B4. Circular loop satisfies div B ~ 0 and curl B ~ 0 off the wire by central differences', () => {
  const loop = { type: 'loop', I: 5.0, N: 10, R: 0.05 };
  const h = 1e-6;
  const probes = [
    [0.025, 0.015, 0.035],
    [0.075, -0.025, -0.03],
    [-0.03, 0.035, 0.02]
  ];
  for (const p of probes) {
    const [x, y, z] = p;
    const b0 = magneticField(loop, p);
    const scaleGrad = norm(b0) / loop.R;

    const bxp = magneticField(loop, [x + h, y, z]);
    const bxm = magneticField(loop, [x - h, y, z]);
    const byp = magneticField(loop, [x, y + h, z]);
    const bym = magneticField(loop, [x, y - h, z]);
    const bzp = magneticField(loop, [x, y, z + h]);
    const bzm = magneticField(loop, [x, y, z - h]);

    const dBx_dx = (bxp[0] - bxm[0]) / (2 * h);
    const dBy_dx = (bxp[1] - bxm[1]) / (2 * h);
    const dBz_dx = (bxp[2] - bxm[2]) / (2 * h);

    const dBx_dy = (byp[0] - bym[0]) / (2 * h);
    const dBy_dy = (byp[1] - bym[1]) / (2 * h);
    const dBz_dy = (byp[2] - bym[2]) / (2 * h);

    const dBx_dz = (bzp[0] - bzm[0]) / (2 * h);
    const dBy_dz = (bzp[1] - bzm[1]) / (2 * h);
    const dBz_dz = (bzp[2] - bzm[2]) / (2 * h);

    const divB = dBx_dx + dBy_dy + dBz_dz;
    const curlB = [dBz_dy - dBy_dz, dBx_dz - dBz_dx, dBy_dx - dBx_dy];

    assert.ok(
      Math.abs(divB) <= 1e-6 * scaleGrad,
      `div B too large at ${JSON.stringify(p)}: |divB|=${Math.abs(divB)}, scale=${scaleGrad}`
    );
    assert.ok(
      norm(curlB) <= 1e-6 * scaleGrad,
      `curl B too large at ${JSON.stringify(p)}: |curlB|=${norm(curlB)}, scale=${scaleGrad}`
    );
  }
});

test('B5. Helmholtz coils centre field equals (4/5)^(3/2) mu0 N I / R', () => {
  const helm = { type: 'helmholtz', I: 2.4, N: 50, R: 0.08 };
  const expectedBz = Math.pow(4 / 5, 1.5) * ((MU0 * helm.N * helm.I) / helm.R);
  const actual = magneticField(helm, [0, 0, 0]);
  assertVecRelClose(actual, [0, 0, expectedBz], 1e-7, 'Helmholtz centre');
});

test('B6. Solenoid: long limit (L = 40 R) within 1% and finite solenoid centre formula', () => {
  // Long solenoid limit: L = 40 R.
  const longSol = { type: 'solenoid', I: 2.0, N: 400, R: 0.02, L: 0.8 };
  const expectedInf = (MU0 * longSol.N * longSol.I) / longSol.L;
  const actualLong = magneticField(longSol, [0, 0, 0]);
  assertFiniteVec(actualLong, 'long solenoid centre');
  assertRelClose(actualLong[2], expectedInf, 0.01, 'long solenoid Bz within 1% of mu0 N I / L');
  assert.ok(
    Math.hypot(actualLong[0], actualLong[1]) < 1e-12 * expectedInf,
    'long solenoid transverse B on axis should vanish'
  );

  // Finite solenoid centre formula: B_z(0) = mu0 N I / sqrt(L^2 + 4 R^2).
  // Use moderate aspect ratios (L = 2R and L = 4R) where finite-length factor differs by 10%-29% from 1.
  for (const [R, L] of [
    [0.05, 0.1],
    [0.05, 0.2]
  ]) {
    const sol = { type: 'solenoid', I: 1.8, N: 400, R, L };
    const expectedFinite = (MU0 * sol.N * sol.I) / Math.hypot(L, 2 * R);
    const actual = magneticField(sol, [0, 0, 0]);
    assertVecRelClose(actual, [0, 0, expectedFinite], 5e-3, `finite solenoid centre L=${L}, R=${R}`);
  }
});

// ============================================================================
// C. Bar magnet (sources.js)
// ============================================================================

test('C1. Bar magnet outside points match brute-force 200x200 charged faces (rel 1e-4)', () => {
  const magnet = { type: 'magnet', Br: 1.2, size: [0.06, 0.03, 0.02] };
  const outsidePoints = [
    [0.06, 0, 0], // on +x axis outside north face
    [0.05, 0.025, 0.02], // general 3D point near north pole
    [0, 0.04, 0.03], // equatorial plane (return field along -x)
    [-0.055, -0.02, 0.03] // general 3D point near south pole
  ];
  for (const p of outsidePoints) {
    const actual = magneticField(magnet, p);
    const ref = bruteForceBarMagnetOutside(magnet, p, 200);
    assertVecRelClose(actual, ref, 1e-4, `bar magnet brute-force at ${JSON.stringify(p)}`);
  }
});

test('C2. Bar magnet far-field dipole limit on axis: B = mu0 2m / (4 pi r^3), m = Br V / mu0', () => {
  const size = [0.06, 0.03, 0.02];
  const Br = 1.2;
  const magnet = { type: 'magnet', Br, size };
  const volume = size[0] * size[1] * size[2];
  const mDipole = (Br * volume) / MU0;
  const r = 2.5; // > 40x magnet length
  const expectedBx = (MU0 * 2 * mDipole) / (4 * Math.PI * r * r * r);
  const actual = magneticField(magnet, [r, 0, 0]);
  assertVecRelClose(actual, [expectedBx, 0, 0], 1e-3, 'bar magnet far-field dipole');
});

test('C3. Bar magnet: continuity of normal component Bx across the +x face', () => {
  const magnet = { type: 'magnet', Br: 1.2, size: [0.06, 0.04, 0.04] };
  const xFace = magnet.size[0] / 2;
  const eps = 1e-5;
  for (const [y, z] of [
    [0, 0],
    [0.006, -0.005]
  ]) {
    const bIn = magneticField(magnet, [xFace - eps, y, z]);
    const bOut = magneticField(magnet, [xFace + eps, y, z]);
    assertFiniteVec(bIn, `magnet inside +x face (${y}, ${z})`);
    assertFiniteVec(bOut, `magnet outside +x face (${y}, ${z})`);
    assert.ok(bIn[0] > 0 && bOut[0] > 0, `Bx must be positive on both sides of +x face: in=${bIn[0]}, out=${bOut[0]}`);
    const jump = Math.abs(bOut[0] - bIn[0]);
    assert.ok(
      jump < 2e-3 * magnet.Br,
      `Normal component Bx must be continuous across +x face: |Bx_out - Bx_in|=${jump} (Br=${magnet.Br})`
    );
  }
});

test('C4. Bar magnet: centre field of a very long thin magnet approaches Br', () => {
  const magnet = { type: 'magnet', Br: 1.25, size: [2.0, 0.02, 0.02] };
  const bCentre = magneticField(magnet, [0, 0, 0]);
  assertVecRelClose(bCentre, [magnet.Br, 0, 0], 5e-4, 'long thin magnet centre');
});

// ============================================================================
// D. Charged particle motion (particle.js)
// ============================================================================

test('D1. Particle from rest in uniform E: x = a t^2 / 2, K = q E * distance, and reset()', () => {
  const E = [5000, 0, 0];
  const setup = {
    q: Q_E,
    m: M_PROTON,
    r0: [0, 0, 0],
    v0: [0, 0, 0],
    E,
    B: [0, 0, 0],
    radius: 10,
    plates: null,
    dt: 2e-9,
    maxTime: 1e-4
  };
  const f0 = forces(setup, { r: setup.r0, v: setup.v0 });
  assertVecRelClose(f0.electric, [Q_E * E[0], 0, 0], 1e-12, 'forces.electric');
  assertVecRelClose(f0.total, [Q_E * E[0], 0, 0], 1e-12, 'forces.total');
  assert.equal(norm(f0.magnetic), 0);

  const flight = createFlight(setup);
  const initialSampleCount = flight.samples.length;
  const duration = 2e-6;
  flight.advance(duration);
  assert.ok(!flight.ended, `flight should not end early, ended=${flight.ended}`);

  const { t, r, v } = flight.state;
  assert.ok(Math.abs(t - duration) <= setup.dt * 1.01, `time mismatch: t=${t}, duration=${duration}`);
  const ax = (Q_E * E[0]) / M_PROTON;
  const expectedX = 0.5 * ax * t * t;
  const expectedVx = ax * t;
  assertRelClose(r[0], expectedX, 1e-10, 'rest in E: x = a t^2 / 2');
  assert.ok(Math.hypot(r[1], r[2]) < 1e-14, 'rest in E: y and z stay zero');
  assertRelClose(v[0], expectedVx, 1e-10, 'rest in E: vx = a t');

  const kineticEnergy = 0.5 * M_PROTON * dot(v, v);
  const workDone = Q_E * E[0] * r[0];
  assertRelClose(kineticEnergy, workDone, 1e-10, 'work-energy K = q E * distance');

  // Verify reset() restores initial state.
  flight.reset();
  assert.equal(flight.state.t, 0);
  assert.equal(dist(flight.state.r, setup.r0), 0);
  assert.equal(dist(flight.state.v, setup.v0), 0);
  assert.ok(!flight.ended);
  assert.equal(flight.samples.length, initialSampleCount);
});

test('D2. Perpendicular entry into uniform E traces exact parabola (electron)', () => {
  const v0x = 1e7;
  const Ey = -2000; // q_e * Ey > 0 => deflects toward +y
  const setup = {
    q: -Q_E,
    m: M_ELECTRON,
    r0: [0, 0, 0],
    v0: [v0x, 0, 0],
    E: [0, Ey, 0],
    B: [0, 0, 0],
    radius: 10,
    plates: null,
    dt: 2e-11,
    maxTime: 1e-6
  };
  const flight = createFlight(setup);
  const duration = 2e-8;
  flight.advance(duration);
  assert.ok(!flight.ended);

  const ay = (setup.q * Ey) / setup.m;
  assert.ok(ay > 0);
  const checkState = (s) => {
    const xExp = v0x * s.t;
    const yExp = 0.5 * ay * s.t * s.t;
    assert.ok(Math.abs(s.r[0] - xExp) <= 1e-10 * Math.max(Math.abs(xExp), 1e-12));
    assert.ok(Math.abs(s.r[1] - yExp) <= 1e-10 * Math.max(Math.abs(yExp), 1e-12));
    assert.ok(Math.abs(s.r[2]) < 1e-14);
    if (s.r[0] > 1e-4) {
      const yFromX = (ay / (2 * v0x * v0x)) * s.r[0] * s.r[0];
      assertRelClose(s.r[1], yFromX, 1e-10, 'parabola y(x) = a x^2 / (2 v0^2)');
    }
  };
  checkState(flight.state);
  for (const s of flight.samples) checkState(s);
});

test('D3. Circular orbit in uniform B: radius, period, and right-hand rotation sense (+q proton, -q electron)', () => {
  const cases = [
    { name: 'proton (+q)', q: +Q_E, m: M_PROTON, v0x: 3e5, Bz: 0.05, signY: -1 },
    { name: 'electron (-q)', q: -Q_E, m: M_ELECTRON, v0x: 1e7, Bz: 0.001, signY: +1 }
  ];
  for (const c of cases) {
    const omega = (Math.abs(c.q) * c.Bz) / c.m;
    const period = (2 * Math.PI) / omega;
    const radiusOrbit = c.v0x / omega;
    const setup = {
      q: c.q,
      m: c.m,
      r0: [0, 0, 0],
      v0: [c.v0x, 0, 0],
      E: [0, 0, 0],
      B: [0, 0, c.Bz],
      radius: 10,
      plates: null,
      dt: period / 400,
      maxTime: 20 * period
    };

    // Check forces at t = 0: F = q v x B = [0, -q v0x Bz, 0].
    const f0 = forces(setup, { r: setup.r0, v: setup.v0 });
    assertVecRelClose(f0.magnetic, [0, -c.q * c.v0x * c.Bz, 0], 1e-12, `${c.name} initial Lorentz force`);

    // Check uniformPrediction.
    const pred = uniformPrediction(setup);
    assertRelClose(pred.radius, radiusOrbit, 1e-9, `${c.name} pred.radius`);
    assertRelClose(pred.period, period, 1e-9, `${c.name} pred.period`);
    assertRelClose(Math.abs(pred.omega), omega, 1e-9, `${c.name} pred.omega`);
    assertRelClose(pred.angle, Math.PI / 2, 1e-9, `${c.name} pred.angle`);
    assert.ok(Math.abs(pred.pitch) < 1e-12 * radiusOrbit, `${c.name} pred.pitch should be 0`);

    const flight = createFlight(setup);
    const center = [0, c.signY * radiusOrbit, 0];

    // Quarter period: verify rotation sense from right-hand rule F = q v x B.
    flight.advance(period / 4);
    assert.ok(!flight.ended);
    const sQ = flight.state;
    assert.ok(Math.sign(sQ.r[1]) === c.signY, `${c.name}: wrong deflection sense at T/4, y=${sQ.r[1]}`);
    assert.ok(Math.sign(sQ.v[1]) === c.signY, `${c.name}: wrong velocity sense at T/4, vy=${sQ.v[1]}`);
    const angMomZ = cross(sub(sQ.r, center), sQ.v)[2];
    assert.ok(
      Math.sign(angMomZ) === c.signY,
      `${c.name}: wrong orbital rotation sense (Lz=${angMomZ}, expected sign ${c.signY})`
    );
    const expQ = [
      radiusOrbit * Math.sin(omega * sQ.t),
      c.signY * radiusOrbit * (1 - Math.cos(omega * sQ.t)),
      0
    ];
    assert.ok(dist(sQ.r, expQ) < 2e-4 * radiusOrbit, `${c.name} T/4 position error=${dist(sQ.r, expQ)}`);

    // Half period: opposite side of circle at y = signY * 2 R.
    flight.advance(period / 4);
    const sH = flight.state;
    const expH = [
      radiusOrbit * Math.sin(omega * sH.t),
      c.signY * radiusOrbit * (1 - Math.cos(omega * sH.t)),
      0
    ];
    assert.ok(dist(sH.r, expH) < 2e-4 * radiusOrbit, `${c.name} T/2 diameter check`);

    // Full period: returns to origin with initial velocity.
    flight.advance(period / 2);
    const sF = flight.state;
    assert.ok(Math.abs(sF.t - period) <= setup.dt * 1.01, `${c.name} period time`);
    const expF = [
      radiusOrbit * Math.sin(omega * sF.t),
      c.signY * radiusOrbit * (1 - Math.cos(omega * sF.t)),
      0
    ];
    assert.ok(dist(sF.r, expF) < 2e-4 * radiusOrbit, `${c.name} full period closure`);
    assertVecRelClose(sF.v, [c.v0x * Math.cos(omega * sF.t), c.signY * c.v0x * Math.sin(omega * sF.t), 0], 2e-4, `${c.name} velocity after 1 period`);

    // Every sample stays on the circle of radius R around center.
    for (const s of flight.samples) {
      const rDev = Math.abs(dist(s.r, center) - radiusOrbit);
      assert.ok(rDev < 2e-4 * radiusOrbit, `${c.name} sample left circle by ${rDev}`);
    }
  }
});

test('D4. Kinetic energy conserved to 1e-12 relative over 10 periods in uniform B', () => {
  const Bz = 0.05;
  const omega = (Q_E * Bz) / M_PROTON;
  const period = (2 * Math.PI) / omega;
  const setup = {
    q: Q_E,
    m: M_PROTON,
    r0: [0, 0, 0],
    v0: [3e5, 0, 1.2e5],
    E: [0, 0, 0],
    B: [0, 0, Bz],
    radius: 10,
    plates: null,
    dt: period / 200,
    maxTime: 20 * period
  };
  const flight = createFlight(setup);
  flight.advance(10 * period);
  assert.ok(!flight.ended);

  const k0 = 0.5 * M_PROTON * dot(setup.v0, setup.v0);
  const checkKE = (v, label) => {
    const k = 0.5 * M_PROTON * dot(v, v);
    const rel = Math.abs(k - k0) / k0;
    assert.ok(rel < 1e-12, `${label}: KE drift rel=${rel.toExponential(3)} >= 1e-12`);
  };
  checkKE(flight.state.v, 'final state');
  for (const s of flight.samples) checkKE(s.v, `sample t=${s.t}`);
});

test('D5. Helix pitch and angle in uniform B', () => {
  const Bz = 0.05;
  const vPerp = 3e5;
  const vPar = 1.5e5;
  const omega = (Q_E * Bz) / M_PROTON;
  const period = (2 * Math.PI) / omega;
  const radiusOrbit = vPerp / omega;
  const pitchExpected = vPar * period;
  const angleExpected = Math.atan2(vPerp, vPar);

  const setup = {
    q: Q_E,
    m: M_PROTON,
    r0: [0, 0, 0],
    v0: [vPerp, 0, vPar],
    E: [0, 0, 0],
    B: [0, 0, Bz],
    radius: 10,
    plates: null,
    dt: period / 400,
    maxTime: 10 * period
  };
  const pred = uniformPrediction(setup);
  assertRelClose(pred.pitch, pitchExpected, 1e-9, 'helix pred.pitch');
  assertRelClose(pred.angle, angleExpected, 1e-9, 'helix pred.angle');
  assertRelClose(pred.radius, radiusOrbit, 1e-9, 'helix pred.radius');

  const flight = createFlight(setup);
  flight.advance(3 * period);
  assert.ok(!flight.ended);
  const { t, r } = flight.state;
  assertRelClose(r[2], vPar * t, 1e-10, 'helix axial progress z = v_par * t');
  assertRelClose(r[2] / 3, pitchExpected, 5e-3, 'helix 3-period average pitch');
  assert.ok(Math.hypot(r[0] - radiusOrbit * Math.sin(omega * t), r[1] + radiusOrbit * (1 - Math.cos(omega * t))) < 5e-4 * radiusOrbit);
});

test('D6. Neutral particle (q = 0) travels straight; uniformPrediction returns Infinity for q=0 or B=0', () => {
  const setupNeutral = {
    q: 0,
    m: M_PROTON,
    r0: [0.01, -0.02, 0.03],
    v0: [3e5, -1e5, 2e5],
    E: [1e4, -5e3, 2e3],
    B: [0.02, -0.03, 0.05],
    radius: 10,
    plates: null,
    dt: 1e-9,
    maxTime: 1e-5
  };
  const predNeutral = uniformPrediction(setupNeutral);
  assert.equal(predNeutral.radius, Infinity);
  assert.equal(predNeutral.period, Infinity);

  const fNeutral = forces(setupNeutral, { r: setupNeutral.r0, v: setupNeutral.v0 });
  assert.equal(norm(fNeutral.electric), 0);
  assert.equal(norm(fNeutral.magnetic), 0);
  assert.equal(norm(fNeutral.total), 0);

  const flight = createFlight(setupNeutral);
  flight.advance(1e-6);
  assert.ok(!flight.ended);
  const { t, r, v } = flight.state;
  const expectedR = add(setupNeutral.r0, scale(setupNeutral.v0, t));
  assertVecRelClose(r, expectedR, 1e-12, 'neutral particle straight line');
  assertVecRelClose(v, setupNeutral.v0, 1e-12, 'neutral particle constant velocity');

  const predZeroB = uniformPrediction({ ...setupNeutral, q: Q_E, E: null, B: [0, 0, 0] });
  assert.equal(predZeroB.radius, Infinity);
  assert.equal(predZeroB.period, Infinity);
});

test('D7. Charge sign flip mirrors the trajectory across the symmetry plane', () => {
  const Bz = 0.05;
  const period = (2 * Math.PI * M_PROTON) / (Q_E * Bz);
  const base = {
    m: M_PROTON,
    r0: [0, 0, 0],
    v0: [3e5, 0, 1e5],
    E: [0, 0, 0],
    B: [0, 0, Bz],
    radius: 10,
    plates: null,
    dt: period / 400,
    maxTime: 5 * period
  };
  const posFlight = createFlight({ ...base, q: +Q_E });
  const negFlight = createFlight({ ...base, q: -Q_E });

  for (const stepDur of [0.35 * period, 0.4 * period, 0.55 * period]) {
    posFlight.advance(stepDur);
    negFlight.advance(stepDur);
    const rp = posFlight.state.r;
    const rn = negFlight.state.r;
    // With B along +z and v0 in xz-plane, flipping q mirrors y -> -y while keeping x and z identical.
    assertVecRelClose(rn, [rp[0], -rp[1], rp[2]], 1e-12, 'sign-flip mirror in B');
  }
});

test('D8. E x B velocity selector goes straight when v = E / B', () => {
  const v0x = 3e5;
  const Bz = 0.05;
  const Ey = v0x * Bz; // E = [0, v0 B, 0], B = [0, 0, B] => E x B / B^2 = [v0, 0, 0]
  const period = (2 * Math.PI * M_PROTON) / (Q_E * Bz);
  const setup = {
    q: Q_E,
    m: M_PROTON,
    r0: [0, 0, 0],
    v0: [v0x, 0, 0],
    E: [0, Ey, 0],
    B: [0, 0, Bz],
    radius: 10,
    plates: null,
    dt: period / 200,
    maxTime: 10 * period
  };
  const f = forces(setup, { r: setup.r0, v: setup.v0 });
  assert.ok(norm(f.total) < 1e-12 * norm(f.electric), 'velocity selector net force must vanish');

  const flight = createFlight(setup);
  flight.advance(3 * period);
  assert.ok(!flight.ended);
  const { t, r, v } = flight.state;
  assertRelClose(r[0], v0x * t, 1e-12, 'velocity selector x = v0 t');
  assert.ok(Math.hypot(r[1], r[2]) < 1e-12, `velocity selector transverse drift=${Math.hypot(r[1], r[2])}`);
  assertVecRelClose(v, setup.v0, 1e-12, 'velocity selector constant velocity');
});

test('D9. Crossed E x B drift velocity equals (E x B) / B^2 averaged over whole periods', () => {
  const cases = [
    {
      name: 'proton cycloid',
      q: +Q_E,
      m: M_PROTON,
      v0: [0, 0, 0],
      E: [0, 5000, 0],
      B: [0, 0, 0.05]
    },
    {
      name: 'electron cycloid (same E x B direction)',
      q: -Q_E,
      m: M_ELECTRON,
      v0: [0, 0, 0],
      E: [0, 2000, 0],
      B: [0, 0, 0.001]
    },
    {
      name: 'proton tilted 3D crossed fields',
      q: +Q_E,
      m: M_PROTON,
      v0: [1e5, 0, 0],
      E: [4000, 0, 0],
      B: [0, 0.03, 0.04]
    }
  ];
  for (const c of cases) {
    const bMag = norm(c.B);
    const period = (2 * Math.PI * c.m) / (Math.abs(c.q) * bMag);
    const vDrift = scale(cross(c.E, c.B), 1 / (bMag * bMag));
    const nPeriods = 5;
    const setup = {
      q: c.q,
      m: c.m,
      r0: [0, 0, 0],
      v0: c.v0,
      E: c.E,
      B: c.B,
      radius: 10,
      plates: null,
      dt: period / 400,
      maxTime: 10 * period
    };
    const flight = createFlight(setup);
    flight.advance(nPeriods * period);
    assert.ok(!flight.ended, `${c.name} ended early: ${flight.ended}`);
    const avgVel = scale(sub(flight.state.r, setup.r0), 1 / flight.state.t);
    assertVecRelClose(avgVel, vDrift, 5e-4, `${c.name} period-averaged drift velocity`);
  }
});

test('D10. Second-order convergence in dt (error ratio ~ 4) in non-uniform Helmholtz field', () => {
  // Off-axis proton crossing the throat of a Helmholtz coil pair (strongly non-uniform B),
  // staying well inside rho < 0.06 m (far from the wire rings at R = 0.12 m).
  const helm = { type: 'helmholtz', I: 100, N: 100, R: 0.12 };
  const fieldFn = (p) => magneticField(helm, p);
  // Exact binary power of 2 duration so all power-of-2 subdivisions hit the exact same final time.
  const duration = Math.pow(2, -21); // ~4.768e-7 s (~0.55 cyclotron period)

  const runWithSteps = (steps) => {
    const dt = duration / steps;
    const flight = createFlight({
      q: Q_E,
      m: M_PROTON,
      r0: [0.02, 0.0, 0.03],
      v0: [0, -2e5, 1.0e5],
      E: [0, 0, 0],
      B: fieldFn,
      radius: 10,
      plates: null,
      dt,
      maxTime: 10 * duration
    });
    flight.advance(duration);
    assert.ok(!flight.ended, `Helmholtz run (${steps} steps) ended early: ${flight.ended}`);
    assertRelClose(flight.state.t, duration, 1e-12, `Helmholtz end time (${steps} steps)`);
    return flight.state.r;
  };

  const rRef = runWithSteps(2048);
  const r32 = runWithSteps(32);
  const r64 = runWithSteps(64);
  const r128 = runWithSteps(128);

  const e32 = dist(r32, rRef);
  const e64 = dist(r64, rRef);
  const e128 = dist(r128, rRef);

  assert.ok(e128 > 0 && e64 > e128 && e32 > e64, `errors must strictly decrease: ${e32}, ${e64}, ${e128}`);
  const ratio1 = e32 / e64;
  const ratio2 = e64 / e128;
  assert.ok(
    ratio1 > 3.5 && ratio1 < 4.5,
    `expected O(dt^2) ratio ~ 4 for 32->64 steps, got ${ratio1.toFixed(3)} (e32=${e32}, e64=${e64})`
  );
  assert.ok(
    ratio2 > 3.5 && ratio2 < 4.5,
    `expected O(dt^2) ratio ~ 4 for 64->128 steps, got ${ratio2.toFixed(3)} (e64=${e64}, e128=${e128})`
  );
});

test('D11. Spherical wall, parallel plate, and maxTime stops land on surface within 1e-6 m', () => {
  // 1. Default spherical wall (radius omitted => 0.12 m) with straight flight.
  const straightWall = createFlight({
    q: Q_E,
    m: M_PROTON,
    r0: [0.01, -0.02, 0.015],
    v0: [3e5, 1.5e5, -1e5],
    E: [0, 0, 0],
    B: [0, 0, 0],
    plates: null,
    dt: 5e-9,
    maxTime: 1e-4
  });
  straightWall.advance(1e-5);
  assert.equal(straightWall.ended, 'wall');
  assert.ok(straightWall.state.t < 1e-5, 'wall stop must end early');
  assert.ok(
    Math.abs(norm(straightWall.state.r) - 0.12) < 1e-6,
    `default wall radius mismatch: |r|=${norm(straightWall.state.r)}`
  );
  assert.ok(
    Math.abs(norm(straightWall.samples[straightWall.samples.length - 1].r) - 0.12) < 1e-6,
    'final sample must lie on default spherical wall'
  );

  // 2. Curved flight in uniform B hitting custom spherical wall (radius: 0.08 m).
  const curvedWall = createFlight({
    q: Q_E,
    m: M_PROTON,
    r0: [0, 0, 0],
    v0: [3e5, 0, 0],
    E: [0, 0, 0],
    B: [0, 0, 0.05], // orbit diameter ~0.125 m > 0.08 m
    radius: 0.08,
    plates: null,
    dt: 1e-9,
    maxTime: 1e-4
  });
  curvedWall.advance(2e-6);
  assert.equal(curvedWall.ended, 'wall');
  assert.ok(
    Math.abs(norm(curvedWall.state.r) - 0.08) < 1e-6,
    `curved wall radius mismatch: |r|=${norm(curvedWall.state.r)}`
  );

  // 3. Axis-aligned plate stop (electron deflected onto y = +0.04 m plate).
  const plateAxis = createFlight({
    q: -Q_E,
    m: M_ELECTRON,
    r0: [0, 0, 0],
    v0: [1e7, 0, 0],
    E: [0, -5000, 0],
    B: [0, 0, 0],
    radius: 10,
    plates: { normal: [0, 1, 0], half: 0.04 },
    dt: 2e-11,
    maxTime: 1e-6
  });
  plateAxis.advance(5e-8);
  assert.equal(plateAxis.ended, 'plate');
  assert.ok(plateAxis.state.t < 5e-8, 'plate stop must end early');
  assert.ok(
    Math.abs(plateAxis.state.r[1] - 0.04) < 1e-6,
    `+y plate surface mismatch: y=${plateAxis.state.r[1]}`
  );
  assert.ok(
    Math.abs(plateAxis.samples[plateAxis.samples.length - 1].r[1] - 0.04) < 1e-6,
    'final sample must lie on +y plate'
  );

  // 4. Tilted plate stop (proton hitting negative half plane n . r = -0.05 m).
  const normal = [0, 0.6, 0.8];
  const plateTilted = createFlight({
    q: Q_E,
    m: M_PROTON,
    r0: [0, 0, 0],
    v0: [1e5, -2e5, -2e5],
    E: [0, 0, 0],
    B: [0, 0, 0],
    radius: 10,
    plates: { normal, half: 0.05 },
    dt: 1e-9,
    maxTime: 1e-5
  });
  plateTilted.advance(2e-6);
  assert.equal(plateTilted.ended, 'plate');
  const signedDist = dot(plateTilted.state.r, normal);
  assert.ok(
    Math.abs(signedDist + 0.05) < 1e-6,
    `tilted plate surface mismatch: n.r=${signedDist}, expected -0.05`
  );

  // 5. Time limit stop.
  const timeStop = createFlight({
    q: Q_E,
    m: M_PROTON,
    r0: [0, 0, 0],
    v0: [3e5, 0, 0],
    E: [0, 0, 0],
    B: [0, 0, 0],
    radius: 10,
    plates: null,
    dt: 1e-9,
    maxTime: 1e-7
  });
  timeStop.advance(5e-7);
  assert.equal(timeStop.ended, 'time');
  assert.ok(Math.abs(timeStop.state.t - 1e-7) <= 1e-9 * 1.01, `maxTime stop mismatch: t=${timeStop.state.t}`);
});
