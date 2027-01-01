// A reading is shown to the decimal place of its uncertainty, in Vietnamese number format. Stored data is untouched.
export function formatReading(value, uncertainty) {
  if (!Number.isFinite(value)) return String(value);
  const digits = uncertainty > 0 ? Math.min(6, Math.max(0, -Math.floor(Math.log10(uncertainty) + 1e-9))) : 3;
  return value.toLocaleString('vi-VN', { maximumFractionDigits: digits }).replace(/\./g, '\u00a0');
}
export const formatUncertainty = value => Number.isFinite(value) ? value.toLocaleString('vi-VN', { maximumSignificantDigits: 2 }).replace(/\./g, '\u00a0') : String(value);
