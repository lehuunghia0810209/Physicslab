import { format, clamp } from '../../core/units.js';
import { particlePositions } from '../../core/gas-particles.js';

/**
 * Sensible display-only precision for ideal-gas readouts so large Pa/J values
 * never display spurious trailing decimals (e.g., 124.716,94 Pa → 124.717 Pa).
 * Raw SI model values and CSV exports remain untouched.
 */
export function formatGasDisplay(value, kind = 'generic') {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (kind === 'pressure') {
    if (abs >= 1000) return format(value, 0);
    if (abs >= 100) return format(value, 1);
    return format(value, 2);
  }
  if (kind === 'pressureKpa') {
    if (abs >= 10) return format(value, 1);
    return format(value, 2);
  }
  if (kind === 'energy') {
    if (abs >= 1000) return format(value, 0);
    if (abs >= 100) return format(value, 1);
    return format(value, 2);
  }
  if (kind === 'temperature') {
    return Math.abs(value - Math.round(value)) < 0.05 ? format(value, 0) : format(value, 1);
  }
  if (kind === 'volume') {
    return format(value, 3);
  }
  return format(value, 2);
}

/**
 * Deterministic kinetic-view visual data driven purely by ideal-gas model state:
 * - molecule thermal speed ratio follows √(T / 300)
 * - wall-hit frequency increases as temperature rises or volume shrinks
 * - wall impacts and outward piston pressure arrows visually track computed pressure p.
 */
export function computeGasKinetics({
  time = 0,
  temperature = 300,
  volume = 0.02,
  pressure = 124717,
  amount = 1,
  chamberLeft = 118,
  chamberTop = 66,
  chamberWidth = 184,
  chamberHeight = 171,
  count = 28
} = {}) {
  if (![time, temperature, volume, pressure, amount].every(Number.isFinite) || temperature <= 0 || volume <= 0 || time < 0) {
    throw new RangeError('Trạng thái động học khí không hợp lệ.');
  }
  const speedRatio = Math.sqrt(temperature / 300);
  // Compressing volume makes molecules cross the narrower chamber and hit the piston more frequently.
  const compressionBoost = clamp(0.02 / Math.max(0.002, volume), 0.65, 2.5);
  const tEff = time * 2.2 * compressionBoost;
  const dtProbe = 0.025;

  const now = particlePositions({ time: tEff, temperature, count });
  const next = particlePositions({ time: tEff + dtProbe, temperature, count });

  const pressureLevel = pressure > 0
    ? clamp(Math.log10(Math.max(1000, pressure) / 1000) / 3, 0.08, 1)
    : 0;
  // Relative kinetic collision rate index ∝ (n / V) * √(T / 300), normalized to n=1, V=0.02, T=300.
  const collisionIndex = ((amount / volume) * speedRatio) / 50;

  const tailLen = clamp(6.8 * speedRatio, 3.4, 16.5);
  const particles = [];
  const wallHits = [];

  for (let i = 0; i < now.length; i++) {
    const p = now[i];
    const q = next[i];
    const cx = chamberLeft + p.x * chamberWidth;
    const cy = chamberTop + p.y * chamberHeight;
    const vx = (q.x - p.x) * chamberWidth;
    const vy = (q.y - p.y) * chamberHeight;
    const vmag = Math.hypot(vx, vy);
    const ux = vmag > 1e-6 ? vx / vmag : 1;
    const uy = vmag > 1e-6 ? vy / vmag : 0;

    particles.push({
      cx,
      cy,
      radius: p.radius,
      tailX: clamp(cx - ux * tailLen, chamberLeft + 2, chamberLeft + chamberWidth - 2),
      tailY: clamp(cy - uy * tailLen, chamberTop + 2, chamberTop + chamberHeight - 2),
      speedRatio
    });

    // Detect wall contacts on left wall, moving piston face, top wall, and bottom wall.
    const hitRadius = 4.5 + speedRatio * 3.8 + pressureLevel * 3.2;
    const hitOpacity = clamp(0.32 + pressureLevel * 0.55, 0.25, 0.92);
    if (p.x <= 0.115) {
      wallHits.push({ wall: 'left', x: chamberLeft - 1, y: cy, radius: hitRadius, opacity: hitOpacity });
    } else if (p.x >= 0.885) {
      wallHits.push({ wall: 'piston', x: chamberLeft + chamberWidth + 1, y: cy, radius: hitRadius, opacity: hitOpacity });
    }
    if (p.y <= 0.13) {
      wallHits.push({ wall: 'top', x: cx, y: chamberTop - 1, radius: hitRadius, opacity: hitOpacity });
    } else if (p.y >= 0.87) {
      wallHits.push({ wall: 'bottom', x: cx, y: chamberTop + chamberHeight + 1, radius: hitRadius, opacity: hitOpacity });
    }
  }

  return {
    speedRatio,
    pressureLevel,
    collisionIndex,
    tailLen,
    particles,
    wallHits
  };
}
