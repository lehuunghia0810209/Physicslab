/**
 * Pure geometry and layout helpers for the Work & Kinetic Energy scene.
 * Maps the full planned distance [0, s] across the track, builds calibrated metre ruler ticks,
 * equal-time strobe cues from model.at(t), and non-overlapping force/velocity label placements.
 */

export function niceWorkStep(distance, targetTicks = 6) {
  const safe = Math.max(0.5, Number(distance) || 1);
  const raw = safe / Math.max(2, targetTicks);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10;
  return step * mag;
}

export function workBlockSize(mass, stageWidth) {
  const m = Math.max(0.5, Number(mass) || 1);
  if (stageWidth < 520) {
    return {
      width: Math.round(Math.min(84, 62 + 4.4 * Math.sqrt(m))),
      height: Math.round(Math.min(64, 48 + 3.0 * Math.sqrt(m)))
    };
  }
  return {
    width: Math.round(Math.min(122, 82 + 7.5 * Math.sqrt(m))),
    height: Math.round(Math.min(88, 60 + 5.2 * Math.sqrt(m)))
  };
}

export function createWorkTrack(distance, stageWidth, blockWidth) {
  const s = Math.max(0.5, Number(distance) || 1);
  const padLeft = Math.max(blockWidth * 0.65 + 24, stageWidth < 500 ? 54 : 84);
  const padRight = Math.max(blockWidth * 0.65 + 34, stageWidth < 500 ? 52 : 92);
  const usable = Math.max(100, stageWidth - padLeft - padRight);
  const pxPerMeter = usable / s;
  const toPx = x => padLeft + Math.max(0, Math.min(s, x)) * pxPerMeter;
  return { distance: s, startX: padLeft, endX: padLeft + usable, usable, pxPerMeter, toPx };
}

export function computeWorkRulerTicks(track, stageWidth) {
  const target = stageWidth < 460 ? 4 : 6;
  const step = niceWorkStep(track.distance, target);
  const half = step / 2;
  const ticks = [];
  for (let m = 0; m <= track.distance + 1e-9; m += half) {
    const clean = Math.abs(m) < 1e-9 ? 0 : Number(m.toFixed(6));
    const major = Math.abs(clean / step - Math.round(clean / step)) < 1e-5;
    ticks.push({ value: clean, x: track.toPx(clean), major });
  }
  return { step, ticks };
}

/**
 * Equal-time strobe snapshots strictly driven by model.at(t).
 * Expanding gaps show acceleration; shrinking gaps show deceleration.
 */
export function computeWorkStrobe(model, currentTime, steps = 8) {
  const count = Math.max(4, Math.min(12, Math.round(steps)));
  const dt = model.duration / count;
  const marks = [];
  if (!(currentTime > 1e-6)) return { dt, marks };
  for (let i = 0; i <= count; i++) {
    const t = i * dt;
    if (t > currentTime - 1e-6) break;
    const s = model.at(t);
    marks.push({ index: i, t, position: s.position, velocity: s.velocity });
  }
  return { dt, marks };
}

/**
 * Work-energy summary bar ratios strictly from the current model state.
 */
export function computeWorkEnergyBars(model, state) {
  const ke0 = 0.5 * model.parameters.mass * model.parameters.initialSpeed ** 2;
  const keNow = Math.max(0, state.kineticEnergy);
  const endState = model.at(model.duration);
  const ref = Math.max(
    1e-6,
    ke0,
    keNow,
    Math.max(0, endState.kineticEnergy),
    Math.abs(endState.appliedWork),
    Math.abs(endState.frictionWork),
    Math.abs(endState.netWork)
  );
  return {
    ref,
    ke0,
    keNow,
    appliedWork: state.appliedWork,
    frictionWork: state.frictionWork,
    netWork: state.netWork,
    deltaKe: state.energyChange,
    appliedRatio: Math.min(1, Math.abs(state.appliedWork) / ref),
    frictionRatio: Math.min(1, Math.abs(state.frictionWork) / ref),
    keRatio: Math.min(1, keNow / ref),
    ke0Ratio: Math.min(1, ke0 / ref)
  };
}
