/**
 * Pure visual geometry helpers for wave-on-string, strictly derived from wave model values.
 * No physics formulas are duplicated: wavelength brackets use the model's λ, k, ω, v,
 * and marked-element vertical traces sample model.profile(t) at fixed x.
 */

export function computeWavelengthMarker({ mode, amplitude, wavelength, frequency, phase = 0, phaseDifference = 0, time = 0, length = 10 }) {
  if (!Number.isFinite(wavelength) || wavelength <= 0 || !Number.isFinite(length) || length <= 0) return null;
  if (mode === 'pulse') return null; // A single Gaussian pulse has no wavelength.
  if (wavelength > length + 1e-9) return null;
  const A = Number(amplitude);
  if (!Number.isFinite(A) || A <= 0) return null;
  const k = 2 * Math.PI / wavelength;
  const w = 2 * Math.PI * frequency;
  const phi = phase * Math.PI / 180;
  const dphi = phaseDifference * Math.PI / 180;

  if (mode === 'standing') {
    const maxAmp = 2 * A;
    if (maxAmp <= 0.05) return null;
    // Prefer antinode-to-same-phase-antinode [λ/4, 5λ/4] when it fits, else node-to-same-phase-node [0, λ].
    const useAntinodes = 1.25 * wavelength <= length + 1e-9;
    const x1 = useAntinodes ? wavelength / 4 : 0;
    const x2 = x1 + wavelength;
    const currentPeak = useAntinodes ? maxAmp * Math.cos(w * time + phi) : 0;
    return {
      x1,
      x2,
      wavelength,
      anchorY: currentPeak,
      crestX: wavelength / 4 <= length ? wavelength / 4 : null,
      amplitudeValue: maxAmp,
      amplitudeLabel: '2A',
      isReference: false
    };
  }

  if (mode === 'harmonic') {
    const speed = frequency * wavelength;
    const front = Math.min(length, Math.max(0, speed * time));
    // Forward harmonic crests satisfy 2πf(t - x/v) = π/2 + 2πn => x = v·t - (0.25 + n)·λ.
    let best = null;
    if (front >= 1.25 * wavelength) {
      const nMin = Math.ceil((speed * time - front) / wavelength - 0.25);
      const nMax = Math.floor((speed * time) / wavelength - 0.25);
      for (let n = nMax; n >= nMin; n--) {
        const x1 = speed * time - (0.25 + n) * wavelength;
        const x2 = x1 + wavelength;
        if (x1 >= -1e-9 && x2 <= front + 1e-9) {
          best = { x1: Math.max(0, x1), x2: Math.min(length, x2), anchorY: A, crestX: Math.max(0, x1), isReference: false };
          break;
        }
      }
    }
    if (best) {
      return { ...best, wavelength, amplitudeValue: A, amplitudeLabel: 'A' };
    }
    // Before two crests are both visible on the rope, show the exact λ = v/f reference span.
    const refStart = Math.min(Math.max(0, (length - wavelength) * 0.25), length - wavelength);
    return {
      x1: refStart,
      x2: refStart + wavelength,
      wavelength,
      anchorY: 0,
      crestX: null,
      amplitudeValue: A,
      amplitudeLabel: 'A',
      isReference: true
    };
  }

  let crestAmp = 0, crestPhase = 0, amplitudeLabel = 'A';
  if (mode === 'traveling') {
    crestAmp = A;
    crestPhase = phi;
  } else if (mode === 'interference') {
    crestAmp = 2 * A * Math.cos(dphi / 2);
    crestPhase = phi + dphi / 2;
    amplitudeLabel = 'Aᵣ';
    if (crestAmp < 0) {
      crestAmp = -crestAmp;
      crestPhase += Math.PI;
    }
  } else {
    return null;
  }
  if (crestAmp <= 0.05) return null;

  // y = crestAmp * sin(kx - ωt + crestPhase) peaks at kx - ωt + crestPhase = π/2 + 2πn.
  const firstCrest = (Math.PI / 2 + w * time - crestPhase) / k;
  const crest = firstCrest - Math.floor(firstCrest / wavelength) * wavelength;
  let x1 = crest;
  let anchorY = crestAmp;
  if (x1 + wavelength > length + 1e-9) {
    // Anchor on two consecutive troughs if two crests straddle the right end, else equal-phase start.
    const trough = (crest + wavelength / 2) % wavelength;
    if (trough + wavelength <= length + 1e-9) {
      x1 = trough;
      anchorY = -crestAmp;
    } else {
      x1 = crest % (wavelength / 4);
      anchorY = crestAmp * Math.sin(k * x1 - w * time + crestPhase);
    }
  }
  return {
    x1,
    x2: x1 + wavelength,
    wavelength,
    anchorY,
    crestX: crest <= length ? crest : null,
    amplitudeValue: crestAmp,
    amplitudeLabel,
    isReference: false
  };
}

/**
 * Computes short recent motion traces for marked rope elements in one shared profile pass.
 * Every sample for a given bead lies at the exact same x coordinate, proving transverse motion (up–down only).
 */
export function computeMarkedElementTraces(model, beadIndices, time, { beadCount = 32, steps = 5 } = {}) {
  if (!model || typeof model.profile !== 'function') throw new TypeError('Mô hình sóng không hợp lệ.');
  const t = Math.max(0, Math.min(model.duration, Number(time) || 0));
  const windowSeconds = Math.min(0.45, Math.max(0.22, (model.period || 0.6) * 0.5));
  const tStart = Math.max(0, t - windowSeconds);
  const profiles = [];
  for (let i = 0; i <= steps; i++) {
    const frac = steps === 0 ? 1 : i / steps;
    const ti = tStart + (t - tStart) * frac;
    profiles.push({ ti, age: 1 - frac, points: model.profile(ti, beadCount) });
  }
  const eps = 1e-3;
  const tBefore = Math.max(0, t - eps);
  const tAfter = Math.min(model.duration, t + eps);
  const beforePts = tAfter > tBefore ? model.profile(tBefore, beadCount) : null;
  const afterPts = tAfter > tBefore ? model.profile(tAfter, beadCount) : null;

  return beadIndices.map(beadIndex => {
    const idx = Math.max(0, Math.min(beadCount, Math.round(beadIndex)));
    const xFixed = profiles[profiles.length - 1].points[idx].x;
    let minY = Infinity, maxY = -Infinity;
    const samples = profiles.map(({ ti, age, points }) => {
      const y = points[idx].y;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      return { t: ti, x: xFixed, y, age };
    });
    const currentY = samples[samples.length - 1].y;
    const vy = beforePts && afterPts ? (afterPts[idx].y - beforePts[idx].y) / (tAfter - tBefore) : 0;
    return { beadIndex: idx, x: xFixed, currentY, minY, maxY, vy, samples };
  });
}

export function computeMarkedElementTrace(model, beadIndex, time, { beadCount = 32, steps = 6 } = {}) {
  return computeMarkedElementTraces(model, [beadIndex], time, { beadCount, steps })[0];
}
