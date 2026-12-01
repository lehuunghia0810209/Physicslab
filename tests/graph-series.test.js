import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleSeries, seriesBounds, nearestSeriesPoint } from '../src/engines/graph-series.js';
import { createProjectile, DEFAULTS } from '../src/core/projectile.js';

test('Đồ thị ném xiên lấy mẫu hữu hạn với đơn vị thời gian đồng nhất', () => {
  const model = createProjectile(DEFAULTS);
  const points = sampleSeries(model, 't', 'y', 120);
  assert.equal(points.length, 121);
  assert.equal(points[0].t, 0);
  assert.ok(Math.abs(points.at(-1).t - model.duration) < 1e-9);
  assert.ok(points.every(point => Number.isFinite(point.y) && point.y >= 0));
});

test('Hai lần chạy khác trọng trường đều nằm trong miền đồ thị so sánh', () => {
  const earth = createProjectile(DEFAULTS);
  const moon = createProjectile({ ...DEFAULTS, g: 1.62 });
  const series = [sampleSeries(earth, 't', 'y'), sampleSeries(moon, 't', 'y')];
  const bounds = seriesBounds(series, 't', 'y');
  assert.equal(bounds.xMin, 0);
  assert.ok(bounds.xMax >= moon.duration);
  assert.ok(bounds.high > moon.maxHeight);
  assert.ok(bounds.low < 0);
});

test('Đầu dò chọn điểm gần nhất, không tự bịa giá trị ngoài tập mẫu', () => {
  const series = [{ t: 0, x: 0 }, { t: 1, x: 2 }, { t: 2, x: 4 }];
  assert.strictEqual(nearestSeriesPoint(series, 't', 1.3), series[1]);
  assert.strictEqual(nearestSeriesPoint(series, 't', 1.7), series[2]);
  assert.equal(nearestSeriesPoint([], 't', 1), null);
  assert.equal(nearestSeriesPoint(series, 't', Infinity), null);
});

test('Lõi đồ thị từ chối NaN/Infinity thay vì vẽ kết quả sai', () => {
  assert.throws(() => sampleSeries({ sample: () => [{ t: 0, y: 1 }, { t: 1, y: Infinity }] }, 't', 'y'), /không hợp lệ/);
  assert.throws(() => seriesBounds([[{ t: NaN, y: 3 }]], 't', 'y'), /hữu hạn/);
  assert.throws(() => sampleSeries({ sample: () => [] }, 't', 'x'), /không hợp lệ/);
});

import { niceTicks } from '../src/engines/graph-series.js';
test('Trục dùng mốc tròn: không có nhãn âm cho dữ liệu không âm, đủ chữ số cho khoảng nhỏ', () => {
  const volume = niceTicks(0.0176, 0.0424);
  assert.deepEqual(volume.ticks.map(v => +v.toFixed(3)), [0.02, 0.025, 0.03, 0.035, 0.04]);
  assert.equal(volume.decimals, 3);
  const pressure = niceTicks(-14966, 139683);
  assert.ok(pressure.ticks.every(v => v >= 0) && pressure.ticks[0] === 0, pressure.ticks.join(','));
  assert.equal(pressure.decimals, 0);
  assert.deepEqual(niceTicks(0, 10).ticks, [0, 2, 4, 6, 8, 10]);
});
