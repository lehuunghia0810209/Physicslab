// Field sources of PhysicsLab Field. SI units, vectors are [x, y, z], z is up.
// A field function returns null where the idealised model is undefined (on a point charge, on a thin wire).
export const MU0 = 1.25663706212e-6;             // T·m/A
export const EPS0 = 8.8541878128e-12;            // F/m
export const K_E = 1 / (4 * Math.PI * EPS0);     // N·m²/C²
export const E_CHARGE = 1.602176634e-19;         // C
export const U_MASS = 1.66053906660e-27;         // kg
export const E_MASS = 9.1093837015e-31;          // kg
export const CORE_RADIUS = 0.012;                // m, drawn radius of a charged ball
export const WIRE_RADIUS = 0.002;                // m

export function electricField(charges, p) {
  let x = 0, y = 0, z = 0;
  for (const { q, p: c } of charges) {
    if (!q) continue;
    const dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2], r2 = dx * dx + dy * dy + dz * dz;
    if (r2 < CORE_RADIUS * CORE_RADIUS) return null;
    const s = K_E * q / (r2 * Math.sqrt(r2));
    x += s * dx; y += s * dy; z += s * dz;
  }
  return [x, y, z];
}

export function electricPotential(charges, p) {
  let v = 0;
  for (const { q, p: c } of charges) {
    if (!q) continue;
    const r = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]);
    if (r < CORE_RADIUS) return null;
    v += K_E * q / r;
  }
  return v;
}

/** Circular loop in the plane z = z0, exact solution with complete elliptic integrals (AGM). Returns [Bρ, Bz] or null. */
function loopField(current, a, rho, z) {
  const inner = (a - rho) ** 2 + z * z, outer = (a + rho) ** 2 + z * z;
  if (inner < WIRE_RADIUS * WIRE_RADIUS) return null;
  const k2 = 4 * a * rho / outer;
  let x = 1, y = Math.sqrt(1 - k2), sum = k2 / 2, power = 1;
  while (Math.abs(x - y) > 1e-15 * x) {
    const c = (x - y) / 2, mean = (x + y) / 2;
    y = Math.sqrt(x * y); x = mean; sum += power * c * c; power *= 2;
  }
  const K = Math.PI / (2 * x), E = K * (1 - sum), front = MU0 * current / (2 * Math.PI * Math.sqrt(outer));
  const bz = front * (K + (a * a - rho * rho - z * z) / inner * E);
  // Near the axis the closed form subtracts two equal numbers; its first-order expansion is the accurate one.
  const br = rho < 1e-4 * a
    ? 0.75 * MU0 * current * a * a * z * rho / (a * a + z * z) ** 2.5
    : front * z / rho * (-K + (a * a + rho * rho + z * z) / inner * E);
  return [br, bz];
}

function coaxialLoops(current, a, heights, p) {
  const rho = Math.hypot(p[0], p[1]);
  let br = 0, bz = 0;
  for (const h of heights) {
    const b = loopField(current, a, rho, p[2] - h);
    if (!b) return null;
    br += b[0]; bz += b[1];
  }
  return rho ? [br * p[0] / rho, br * p[1] / rho, bz] : [0, 0, bz];
}

/** ∫∫ r/r³ dS over the face x = x0 of a b × c rectangle centred on the x axis. */
function faceIntegral(out, sign, u, y, z, b, c) {
  for (const sy of [1, -1]) {
    const Y = y - sy * b / 2, rhoY = Math.hypot(u, Y);
    for (const sz of [1, -1]) {
      const Z = z - sz * c / 2, R = Math.hypot(rhoY, Z), s = sign * sy * sz, rhoZ = Math.hypot(u, Z);
      if (!rhoY || !rhoZ) return false;          // exactly on an edge
      if (u) out[0] += s * Math.atan(Y * Z / (u * R));
      out[1] -= s * Math.asinh(Z / rhoY);
      out[2] -= s * Math.asinh(Y / rhoZ);
    }
  }
  return true;
}
function magnetField(Br, [a, b, c], [x, y, z]) {
  const s = [0, 0, 0];
  if (!faceIntegral(s, 1, x - a / 2, y, z, b, c) || !faceIntegral(s, -1, x + a / 2, y, z, b, c)) return null;
  const f = Br / (4 * Math.PI), inside = Math.abs(x) < a / 2 && Math.abs(y) < b / 2 && Math.abs(z) < c / 2;
  return [f * s[0] + (inside ? Br : 0), f * s[1], f * s[2]];
}

export const solenoidHeights = (N, L) => Array.from({ length: N }, (_, i) => L * ((i + 0.5) / N - 0.5));

export function magneticField(source, p) {
  const { type, I, N = 1, R } = source;
  if (type === 'wire') {
    const r2 = p[0] * p[0] + p[1] * p[1];
    if (r2 < WIRE_RADIUS * WIRE_RADIUS) return null;
    const s = MU0 * I / (2 * Math.PI * r2);
    return [-s * p[1], s * p[0], 0];
  }
  if (type === 'loop') return coaxialLoops(I * N, R, [0], p);
  if (type === 'helmholtz') return coaxialLoops(I * N, R, [-R / 2, R / 2], p);
  if (type === 'solenoid') {
    // The turn positions are fixed for one source object, and tracing asks for the field thousands of times.
    source.heights ??= solenoidHeights(N, source.L);
    return coaxialLoops(I, R, source.heights, p);
  }
  if (type === 'magnet') return magnetField(source.Br, source.size, p);
  throw new RangeError(`Nguồn từ trường không hỗ trợ: ${type}`);
}

/** Ampere-turns that give the field B at the middle of a Helmholtz pair of radius R. */
export const helmholtzAmpereTurns = (B, R) => B * R / (MU0 * 0.8 ** 1.5);
