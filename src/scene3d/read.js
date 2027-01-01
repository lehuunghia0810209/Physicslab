/** Small pure helpers of the 3D benches (no three here, so they can be tested in Node). */
const same = (a, b) => { const keys = Object.keys(a); return keys.length === Object.keys(b).length && keys.every(k => a[k] === b[k] || typeof a[k] === 'function'); };
/** Redraw only when something the scene reads has changed. */
export const needsUpdate = (old, now) => !old || old.t !== now.t || old.playing !== now.playing || !same(old.p, now.p) || !same(old.extra, now.extra);

const nf = {};
/** Number for a learner: three significant digits, decimal comma, true minus sign. */
export function num(value, digits = 3) {
  if (!Number.isFinite(value)) return '—';
  const x = Number(value.toPrecision(digits)), places = x === 0 ? 0 : Math.max(0, digits - 1 - Math.floor(Math.log10(Math.abs(x))));
  return (nf[places] ??= new Intl.NumberFormat('vi-VN', { maximumFractionDigits: Math.min(6, places) })).format(Math.abs(x) < 1e-9 ? 0 : x).replace(/\./g, '\u00a0').replace('-', '−');
}
/** Keep the last model built for the same parameters. */
export function keep(build) { let key = null, value = null; return p => { const k = JSON.stringify(p); if (k !== key) { value = build(p); key = k; } return value; }; }
/** Moment at which a sampled motion is nearest to a position. */
export function timeAt(at, duration, distance) { let best = 0, least = Infinity; for (let i = 0; i <= 400; i++) { const t = duration * i / 400, d = Math.abs(distance(at(t))); if (d < least - 1e-9) { least = d; best = t; } } return best; }
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
