export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const radians = degrees => degrees * Math.PI / 180;
export function format(value, digits = 2) {
  if (!Number.isFinite(value)) return '—';
  const places = Math.min(12, Math.max(0, Math.trunc(Number.isFinite(digits) ? digits : 2)));
  const rounded = Math.round((value + Number.EPSILON * Math.sign(value)) * 10 ** places) / 10 ** places;
  const normalized = rounded === 0 ? 0 : rounded;
  // Constructing Intl.NumberFormat is costly and readouts format every animation frame.
  formatters[places] ??= new Intl.NumberFormat('vi-VN', { maximumFractionDigits: places, minimumFractionDigits: places });
  return formatters[places].format(normalized).replace(/\./g, '\u00a0');   // 124 717, as textbooks print it: a dot reads as a decimal point
}
const formatters = [];
export const UNITS = Object.freeze({ length: { m: 1, cm: 0.01, km: 1000 }, time: { s: 1, min: 60, h: 3600 }, speed: { 'm/s': 1, 'km/h': 1 / 3.6 } });
export function convert(value, family, from, to) {
  if (!Number.isFinite(value) || !UNITS[family]?.[from] || !UNITS[family]?.[to]) throw new RangeError('Đơn vị hoặc giá trị không hợp lệ.');
  return value * UNITS[family][from] / UNITS[family][to];
}

/** Label every n-th major tick (counted from zero) so ruler numbers of `chars` characters never touch. */
export function rulerLabelEvery(tickPx, chars, charPx = 6.5) {
  return [1, 2, 5, 10, 20].find(n => n * tickPx >= chars * charPx + 6) ?? 50;
}
