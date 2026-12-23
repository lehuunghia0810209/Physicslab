import { measureElectricField } from '../../core/electric-field.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * Uses the canonical Coulomb model measureElectricField() to compute:
 *  - total field E from all charges
 *  - individual contributions E1 (from charges[0]) and E2 (from charges[1])
 *  - one shared linear pixels-per-(V/m) scale so E1 + E2 = E closes as a true parallelogram.
 */
export function computeSuperpositionVectors(charges, probe) {
  const total = measureElectricField(charges, probe);
  const e1 = charges.length >= 1 ? measureElectricField([charges[0]], probe) : { ex: 0, ey: 0, magnitude: 0, potential: 0 };
  const e2 = charges.length >= 2 ? measureElectricField([charges[1]], probe) : { ex: 0, ey: 0, magnitude: 0, potential: 0 };
  const maxMag = Math.max(total.magnitude, e1.magnitude, e2.magnitude);
  const targetLength = maxMag > 1e-9 ? clamp(44 + Math.log1p(maxMag) * 14, 52, 108) : 0;
  const pxPerVm = maxMag > 1e-9 ? targetLength / maxMag : 0;

  const project = field => ({
    ex: field.ex,
    ey: field.ey,
    magnitude: field.magnitude,
    dx: field.ex * pxPerVm,
    dy: -field.ey * pxPerVm, // SVG +y points downward
    length: field.magnitude * pxPerVm
  });

  return {
    total,
    e1,
    e2,
    pxPerVm,
    vectors: {
      e1: project(e1),
      e2: project(e2),
      total: project(total)
    }
  };
}


/** F = q₀E. With q₀ in nC and E in V/m the force comes out in nN. */
export function testForce(field, q0) {
  return { fx: q0 * field.ex, fy: q0 * field.ey, magnitude: Math.abs(q0) * field.magnitude };
}
