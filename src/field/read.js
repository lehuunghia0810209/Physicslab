// Numbers as a Vietnamese textbook writes them: decimal comma, three significant digits, a fitting unit.
const SCALES = {
  E: [[1e3, 'kV/m'], [1, 'V/m']], B: [[1, 'T'], [1e-3, 'mT'], [1e-6, 'µT']], V: [[1e3, 'kV'], [1, 'V']], K: [[1.602176634e-16, 'keV'], [1.602176634e-19, 'eV']],
  v: [[1e6, '·10⁶ m/s'], [1e5, '·10⁵ m/s'], [1e3, 'km/s']], t: [[1e-6, 'µs'], [1e-9, 'ns']], r: [[1e-2, 'cm']], F: [[1e-15, '·10⁻¹⁵ N'], [1e-18, '·10⁻¹⁸ N']], Fq: [[1e-6, 'µN'], [1e-9, 'nN']], q: [[1e-9, 'nC']], I: [[1, 'A']]
};
export function number(x, digits = 3) {
  if (!Number.isFinite(x)) return '∞';
  if (x === 0) return '0';
  const decimals = Math.max(0, Math.min(6, digits - 1 - Math.floor(Math.log10(Math.abs(x)) + 1e-9)));
  const text = x.toFixed(decimals);
  return (Number(text) === 0 ? '0' : text).replace('.', ',').replace('-', '−');
}
export function read(kind, x, digits = 3) {
  if (x === null || x === undefined) return 'không xác định';
  const scales = SCALES[kind], size = Math.abs(x), [k, unit] = scales.find(([s]) => size >= s * 0.9995) || scales.at(-1);
  return unit.startsWith('·') ? (size < k * 1e-6 ? `0 ${unit.split(' ')[1]}` : `${number(x / k, digits)}${unit}`) : `${number(size < k * 1e-6 ? 0 : x / k, digits)} ${unit}`;
}
export const cm = (x, digits = 1) => (x * 100).toFixed(digits).replace('.', ',').replace(/^-(?=.*[1-9])/, '−').replace(/^-/, '');
