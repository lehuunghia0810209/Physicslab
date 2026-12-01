// Field-line geometry checked against the Coulomb field itself (direction, endpoints, crossings, flux count).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleElectricFieldLines, FIELD_VIEW } from '../src/core/electric-field-lines.js';
import { measureElectricField, FIELD_MIN_DISTANCE } from '../src/core/electric-field.js';

const CONFIGS = {
  single: [{ x: 0, y: 0, charge: 2 }],
  singleNegative: [{ x: 0, y: 0, charge: -3 }],
  dipole: [{ x: -1.2, y: 0, charge: 2 }, { x: 1.2, y: 0, charge: -2 }],
  like: [{ x: -1.2, y: 0, charge: 2 }, { x: 1.2, y: 0, charge: 2 }],
  unequal: [{ x: -1, y: 0.3, charge: 4 }, { x: 1.3, y: -0.2, charge: -1 }]
};
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const nearCharge = (p, charges, r) => charges.some(q => dist(p, q) < r);
const atEdge = p => Math.min(p.x - FIELD_VIEW.xmin, FIELD_VIEW.xmax - p.x, p.y - FIELD_VIEW.ymin, FIELD_VIEW.ymax - p.y) < 0.08;
// Orient a line so its points run along E (forward lines already do; lines traced back from a negative charge run against E).
function orient(points, charges) {
  const mid = Math.floor(points.length / 2), a = points[mid - 1] || points[0], b = points[mid];
  const f = measureElectricField(charges, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  return (b.x - a.x) * f.ex + (b.y - a.y) * f.ey >= 0 ? points : [...points].reverse();
}

for (const [name, charges] of Object.entries(CONFIGS)) {
  test(`Field lines (${name}): every segment follows E, starts/ends on a charge or the view edge`, () => {
    const lines = sampleElectricFieldLines(charges).map(points => orient(points, charges));
    assert.ok(lines.length > 0);
    for (const line of lines) {
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i], m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        if (nearCharge(m, charges, 0.2)) continue;
        const f = measureElectricField(charges, m), len = dist(a, b);
        const cos = ((b.x - a.x) * f.ex + (b.y - a.y) * f.ey) / (len * f.magnitude);
        assert.ok(cos > 0.98, `${name}: segment ${i} deviates from E (cos ${cos.toFixed(3)})`);
      }
      const start = line[0], end = line[line.length - 1];
      // Along E a line starts at a positive charge (or enters from the edge) and ends at a negative charge (or leaves).
      const startsOk = charges.some(q => q.charge > 0 && dist(start, q) < 0.2) || atEdge(start);
      const endsOk = charges.some(q => q.charge < 0 && dist(end, q) < FIELD_MIN_DISTANCE * 1.7 + 0.08) || atEdge(end) || line.length >= 200;
      assert.ok(startsOk, `${name}: line starts in empty space at (${start.x.toFixed(2)}, ${start.y.toFixed(2)})`);
      assert.ok(endsOk || (name === 'like' && Math.abs(end.x) < 0.3), `${name}: line ends in empty space at (${end.x.toFixed(2)}, ${end.y.toFixed(2)})`);
    }
  });
}

test('Field lines never cross each other away from the charges', () => {
  const crosses = (p1, p2, p3, p4) => {
    const d = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    return d(p1, p2, p3) * d(p1, p2, p4) < 0 && d(p3, p4, p1) * d(p3, p4, p2) < 0;
  };
  for (const [name, charges] of Object.entries(CONFIGS)) {
    const lines = sampleElectricFieldLines(charges);
    for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
      for (let a = 1; a < lines[i].length; a++) for (let b = 1; b < lines[j].length; b++) {
        const p1 = lines[i][a - 1], p2 = lines[i][a], p3 = lines[j][b - 1], p4 = lines[j][b];
        if (nearCharge(p2, charges, 0.25) || nearCharge(p4, charges, 0.25)) continue;
        assert.ok(!crosses(p1, p2, p3, p4), `${name}: lines ${i} and ${j} cross near (${p2.x.toFixed(2)}, ${p2.y.toFixed(2)})`);
      }
    }
  }
});

test('Line count follows Gauss: lines on a charge ∝ |q| (dipole balanced, unequal pair 4:1)', () => {
  const arriving = (charges, target) => sampleElectricFieldLines(charges)
    .map(points => orient(points, charges))
    .filter(line => dist(line[line.length - 1], target) < FIELD_MIN_DISTANCE * 1.7 + 0.08).length;
  const leaving = (charges, source) => sampleElectricFieldLines(charges)
    .map(points => orient(points, charges)).filter(line => dist(line[0], source) < 0.2).length;
  const dipole = CONFIGS.dipole;
  assert.equal(leaving(dipole, dipole[0]), 11);
  assert.ok(Math.abs(arriving(dipole, dipole[1]) - 11) <= 1, `dipole: ${arriving(dipole, dipole[1])} lines reach −q`);
  const unequal = CONFIGS.unequal;
  assert.equal(leaving(unequal, unequal[0]), 22);
  const into = arriving(unequal, unequal[1]);
  assert.ok(into >= 4 && into <= 7, `−1 nC should receive about 5–6 lines, got ${into}`);
});
