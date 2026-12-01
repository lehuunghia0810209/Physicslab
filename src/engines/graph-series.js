/** Numerical helpers shared by scientific graphs. No browser dependencies. */
export function sampleSeries(model, xKey, yKey, count = 120) {
  if (!model || typeof model.sample !== 'function') throw new TypeError('Thiếu mô hình đồ thị.');
  if (!Number.isInteger(count) || count < 2 || count > 5000) throw new RangeError('Số mẫu đồ thị phải từ 2 đến 5000.');
  const points = model.sample(count);
  if (!Array.isArray(points) || points.length < 2 || points.some(point => !point || !Number.isFinite(point[xKey]) || !Number.isFinite(point[yKey]))) {
    throw new RangeError('Mô hình cung cấp dữ liệu đồ thị không hợp lệ.');
  }
  return points;
}

/** Plot limits include zero and both traces. Avoid Math.min(...largeArray). */
export function seriesBounds(series, xKey, yKey) {
  let xMin = Infinity, xMax = -Infinity, yMin = 0, yMax = 0, count = 0;
  for (const points of series) {
    for (const point of points) {
      const x = point[xKey], y = point[yKey];
      if (!Number.isFinite(x) || !Number.isFinite(y)) throw new RangeError('Giá trị đồ thị phải hữu hạn.');
      xMin = Math.min(xMin, x); xMax = Math.max(xMax, x);
      yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); count++;
    }
  }
  if (!count) throw new RangeError('Đồ thị chưa có dữ liệu.');
  // Round-off (a node of a standing wave gives ~1e-16) must not be magnified into a fake oscillation.
  const spread = yMax - yMin, size = Math.max(Math.abs(yMin), Math.abs(yMax));
  const span = spread > 1e-9 * Math.max(1, size) ? spread : Math.max(size, 1);
  return { xMin, xMax, low: yMin - span * 0.12, high: yMax + span * 0.12 };
}

/** Works with increasing or decreasing and even non-monotone x. */
export function nearestSeriesPoint(points, xKey, xValue) {
  if (!Array.isArray(points) || !points.length || !Number.isFinite(xValue)) return null;
  let nearest = null, best = Infinity;
  for (const point of points) {
    const distance = Math.abs(point[xKey] - xValue);
    if (Number.isFinite(distance) && distance < best) { best = distance; nearest = point; }
  }
  return nearest;
}

/** Round-number axis ticks inside [min, max] (1–2–5 steps) and the decimals their step needs. */
export function niceTicks(min, max, count = 4) {
  const span = max - min;
  if (!(span > 0) || !Number.isFinite(span)) return { ticks: [min], decimals: 2 };
  const raw = span / count, magnitude = 10 ** Math.floor(Math.log10(raw)), n = raw / magnitude;
  const step = (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * magnitude;
  const ticks = [];
  for (let i = Math.ceil(min / step - 1e-9); i * step <= max + step * 1e-9; i++) ticks.push(Math.abs(i * step) < step * 1e-9 ? 0 : i * step);
  return { ticks, decimals: Math.min(6, Math.max(0, -Math.floor(Math.log10(step) + 1e-9))) };
}
