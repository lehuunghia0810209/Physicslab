/** A square prism hung from a force gauge and lowered into an overflow vessel filled to the spout.
 * Water at rest, uniform liquid; the vessel is topped up to the spout before every trial, so the
 * displaced volume is exactly what runs into the measuring cylinder. Lengths in cm, volumes in cm³. */
export const GRAVITY = 9.8;
export const BASE_AREA = 25;
export const LIQUID_DEPTH = 12;
export const SOLIDS = Object.freeze({
  wood: Object.freeze({ label: 'Gỗ', density: 700 }),
  plastic: Object.freeze({ label: 'Nhựa', density: 1200 }),
  aluminium: Object.freeze({ label: 'Nhôm', density: 2700 }),
  steel: Object.freeze({ label: 'Thép', density: 7800 })
});
export const LIQUIDS = Object.freeze({
  oil: Object.freeze({ label: 'Dầu ăn', density: 900 }),
  water: Object.freeze({ label: 'Nước', density: 1000 }),
  brine: Object.freeze({ label: 'Nước muối đậm', density: 1150 })
});
const weightOf = (density, volume) => density * volume * 1e-6 * GRAVITY;

/** `depth`: how far the bottom face is lowered below the free surface (negative: still in the air). */
export function archimedesState({ solid, liquid, volume, depth }) {
  const body = SOLIDS[solid], fluid = LIQUIDS[liquid];
  if (!body || !fluid) throw new RangeError('Chất làm vật hoặc chất lỏng không có trong bộ dụng cụ.');
  if (!(volume >= 50 && volume <= 200)) throw new RangeError('Thể tích vật phải từ 50 đến 200 cm³.');
  if (!Number.isFinite(depth) || depth >= LIQUID_DEPTH) throw new RangeError('Vật phải ở phía trên đáy bình.');
  const height = volume / BASE_AREA, weight = weightOf(body.density, volume);
  const floatDraft = body.density < fluid.density ? height * body.density / fluid.density : Infinity;
  const bottom = Math.min(depth, floatDraft), submerged = Math.max(0, Math.min(bottom, height));
  const displaced = BASE_AREA * submerged, buoyancy = weightOf(fluid.density, displaced);
  const floating = depth >= floatDraft;
  return Object.freeze({
    height, bottom, submerged, displaced, weight, buoyancy, floating,
    tension: floating ? 0 : weight - buoyancy,
    displacedWeight: weightOf(fluid.density, displaced),
    status: submerged === 0 ? 'Vật ở ngoài chất lỏng' : floating ? 'Vật nổi, dây chùng' : submerged < height ? 'Vật chìm một phần' : 'Vật chìm hoàn toàn'
  });
}

/** One trial: lift the body out, empty the cylinder and top up the vessel, then lower it to the set depth. */
export const TRIAL = Object.freeze({ lift: 1, refill: 1.7, end: 5 });
const RAISED = -2;
export function trialDepth(depth, time) {
  const smooth = u => u * u * (3 - 2 * u);
  if (time <= 0 || time >= TRIAL.end) return depth;
  if (time < TRIAL.lift) return depth + (RAISED - depth) * smooth(time / TRIAL.lift);
  if (time < TRIAL.refill) return RAISED;
  return RAISED + (depth - RAISED) * smooth((time - TRIAL.refill) / (TRIAL.end - TRIAL.refill));
}
