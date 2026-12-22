/**
 * Pure geometry and layout helpers for the Spring & Simple Harmonic Oscillation scene.
 * Computes a strictly monotonic displacement scale, amplitude limits (-A, +A),
 * equilibrium marker (x = 0), calibrated ruler ticks, and live Wđ / Wt energy bar ratios
 * strictly from the oscillation model state.
 */

export function oscillatorMassSize(mass, stageWidth) {
  const m = Math.max(0.2, Number(mass) || 1);
  if (stageWidth < 520) {
    return {
      width: Math.round(Math.min(82, 62 + 4.2 * Math.sqrt(m))),
      height: Math.round(Math.min(68, 52 + 3.2 * Math.sqrt(m)))
    };
  }
  return {
    width: Math.round(Math.min(118, 86 + 6.8 * Math.sqrt(m))),
    height: Math.round(Math.min(92, 70 + 4.8 * Math.sqrt(m)))
  };
}

/**
 * Strictly monotonic half-span in metres: increasing amplitude ALWAYS increases visible
 * displacement on screen, while keeping default A = 0.5 m generous and max A = 2 m unclipped.
 */
export function oscillatorWorldHalfSpan(amplitude) {
  const a = Math.max(0.05, Math.min(2, Number(amplitude) || 0.5));
  return 1.0 + 0.5 * a;
}

export function createOscillatorTrack(amplitude, stageWidth, massWidth) {
  const compact = stageWidth < 500;
  const wallRight = compact ? 38 : 62;
  const rightPad = compact ? 20 : 34;
  const minSpringClear = compact ? 42 : 66;
  const leftLimit = wallRight + minSpringClear + massWidth / 2;
  const rightLimit = Math.max(leftLimit + 60, stageWidth - rightPad - massWidth / 2);
  const eqX = (leftLimit + rightLimit) / 2;
  const halfTrackPx = Math.max(30, (rightLimit - leftLimit) / 2);
  const halfSpan = oscillatorWorldHalfSpan(amplitude);
  const pxPerMeter = halfTrackPx / halfSpan;
  const toPx = x => eqX + Math.max(-halfSpan, Math.min(halfSpan, x)) * pxPerMeter;
  return {
    wallRight,
    eqX,
    halfTrackPx,
    halfSpan,
    pxPerMeter,
    leftAmplitudeX: toPx(-amplitude),
    rightAmplitudeX: toPx(amplitude),
    toPx
  };
}

export function computeOscillatorEnergyBars(model, state) {
  const total = Math.max(1e-9, Number(model.totalEnergy) || 0);
  const ke = Math.max(0, Number(state.kineticEnergy) || 0);
  const pe = Math.max(0, Number(state.potentialEnergy) || 0);
  const keRatio = Math.max(0, Math.min(1, ke / total));
  const peRatio = Math.max(0, Math.min(1, pe / total));
  return {
    kineticEnergy: ke,
    potentialEnergy: pe,
    totalEnergy: model.totalEnergy,
    keRatio,
    peRatio
  };
}
