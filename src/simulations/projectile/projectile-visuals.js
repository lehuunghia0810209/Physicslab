import { clamp } from '../../core/units.js';

/**
 * Equal-time-step strobe positions strictly derived from the projectile model.
 * Constant horizontal steps (Δx = vₓ·Δt) and changing vertical steps (Δy under gravity)
 * emerge directly from model.at(i * Δt).
 */
export function computeStrobeSamples(model, steps = 10) {
  if (!model || typeof model.at !== 'function' || !Number.isFinite(model.duration) || model.duration < 0) {
    throw new TypeError('Mô hình ném xiên không hợp lệ.');
  }
  const count = Math.max(1, Math.trunc(Number.isFinite(steps) ? steps : 10));
  if (model.duration === 0) {
    const p0 = model.at(0);
    return [{ index: 0, t: p0.t, x: p0.x, y: p0.y, vx: p0.vx, vy: p0.vy, speed: p0.speed, dxFromPrev: 0, dyFromPrev: 0 }];
  }
  const dt = model.duration / count;
  const samples = [];
  for (let index = 0; index <= count; index++) {
    const p = model.at(index * dt);
    const prev = index > 0 ? samples[index - 1] : null;
    samples.push({
      index,
      t: p.t,
      x: p.x,
      y: p.y,
      vx: p.vx,
      vy: p.vy,
      speed: p.speed,
      dxFromPrev: prev ? p.x - prev.x : 0,
      dyFromPrev: prev ? p.y - prev.y : 0
    });
  }
  return samples;
}

/**
 * Fixed velocity-arrow scale (SVG units per m/s) for one launch setup.
 * Keeping the scale constant during flight ensures vₓ stays visibly constant
 * while vᵧ visibly shrinks to zero at the apex and reverses downward.
 */
export function computeVelocityVectorScale(model) {
  if (!model || typeof model.at !== 'function' || !model.parameters) {
    throw new TypeError('Mô hình ném xiên không hợp lệ.');
  }
  const endSpeed = model.at(model.duration).speed;
  const peakSpeed = Math.max(model.parameters.v0, endSpeed, 4);
  return clamp(108 / peakSpeed, 1.8, 5.6);
}
