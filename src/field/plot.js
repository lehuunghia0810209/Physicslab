// Graph of a quantity against time (particle) or along x through the probe (fields). Values come from the lab; the plot only draws them.
import { electricField, electricPotential, magneticField } from '../core/field/sources.js';
import { kineticEnergy, length } from '../core/field/particle.js';
import { niceTicks } from '../engines/graph-series.js';
import { rangeOf, SPECIES } from './state.js';

export const SERIES = {
  electric: { size: 'E dọc trục x', potential: 'V dọc trục x' }, magnetic: { size: 'B dọc trục x' },
  particle: { K: 'Động năng Wđ', speed: 'Tốc độ v', x: 'Tọa độ x', y: 'Tọa độ y', z: 'Tọa độ z' }
};
function particleSeries(key, run) {
  const light = SPECIES[run.beam?.species]?.light, k = light ? 1e9 : 1e6, { m } = run.setup;
  const y = key === 'K' ? s => kineticEnergy(m, s.v) / 1.602176634e-19 : key === 'speed' ? s => length(s.v) / 1e5 : s => s.r['xyz'.indexOf(key)] * 100;
  const step = Math.max(1, Math.floor(run.samples.length / 500)), out = [];
  for (let i = 0; i < run.samples.length; i += step) out.push([run.samples[i].t * k, y(run.samples[i])]);
  const last = run.state || run.samples.at(-1); out.push([last.t * k, y(last)]);
  return { points: out, x: light ? 't (ns)' : 't (µs)', y: key === 'K' ? 'Wđ (eV)' : key === 'speed' ? 'v (10⁵ m/s)' : `${key} (cm)` };
}
export function seriesOf(lab, key) {
  const { state } = lab;
  if (state.chamber === 'particle') {
    const now = particleSeries(key, { ...lab.flight, samples: lab.flight.samples, state: lab.flight.state, setup: lab.flight.setup, beam: state.beam }), old = state.kept && particleSeries(key, state.kept);
    const span = rangeOf(state.beam).slow * (SPECIES[state.beam.species].light ? 1e9 : 1e6) * 4;
    return { ...now, ghost: old && old.x === now.x ? old.points : null, least: span };
  }
  const p = state.probes[state.chamber], electric = state.chamber === 'electric', points = [];
  const unit = electric ? 1 : { wire: 1e6, magnet: 1e3, loop: 1e3, solenoid: 1e6 }[state.source.type];
  const at = (x, { charges, source } = state, [, y, z] = p) => { const q = [x, y, z]; if (electric) { if (key === 'potential') return electricPotential(charges, q); const e = electricField(charges, q); return e && length(e); } const b = magneticField(source, q); return b && length(b) * unit; };
  const a = state.marked[state.chamber], ghost = a && (electric || a.source.type === state.source.type) ? [] : null;
  for (let i = 0; i <= 200; i++) { const x = -0.2 + i * 0.002; points.push([x * 100, at(x)]); ghost?.push([x * 100, at(x, a, a.probe)]); }
  return { points, ghost, markA: ghost && [a.probe[0] * 100, at(a.probe[0], a, a.probe)], x: 'x (cm)', y: electric ? key === 'potential' ? 'V (V)' : 'E (V/m)' : `B (${unit === 1e6 ? 'µT' : 'mT'})`, mark: [p[0] * 100, at(p[0])] };
}
export function drawPlot(canvas, data) {
  const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(2, devicePixelRatio); if (!w) return;
  if (canvas.width !== Math.round(w * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
  const c = canvas.getContext('2d'), css = getComputedStyle(document.body), color = n => css.getPropertyValue(n).trim();
  c.setTransform(ratio, 0, 0, ratio, 0, 0); c.clearRect(0, 0, w, h);
  const all = [...data.points, ...(data.ghost || [])], ys = all.map(p => p[1]).filter(y => y !== null).sort((a, b) => a - b), xs = all.map(p => p[0]);
  // Near a charge the curve runs off to infinity: the scale follows the bulk of the values, the curve is cut at the frame.
  let low = Math.min(0, ys[Math.floor(ys.length * 0.03)]), high = Math.max(0, data.mark ? Math.max(ys[Math.floor(ys.length * 0.93)], data.mark[1] ?? 0) : ys.at(-1)); if (high - low < 1e-9 * Math.max(1, Math.abs(high))) high = low + 1; high += (high - low) * 0.12;
  const x0 = data.mark ? -20 : 0, x1 = data.mark ? 20 : Math.max(data.least, ...xs), left = 52, right = 10, top = 22, bottom = 30, X = x => left + (x - x0) / (x1 - x0) * (w - left - right), Y = y => h - bottom - (y - low) / (high - low) * (h - top - bottom);
  c.font = '12px Archivo, sans-serif'; c.lineWidth = 1; c.fillStyle = color('--muted'); c.strokeStyle = color('--line');
  const rows = niceTicks(low, high, 4), columns = niceTicks(x0, x1, 5), tick = (t, { decimals }) => t.toFixed(decimals).replace('.', ',').replace('-', '−');
  c.textAlign = 'right'; c.textBaseline = 'middle';
  for (const t of rows.ticks) { if (t < low || t > high) continue; c.beginPath(); c.moveTo(left, Y(t)); c.lineTo(w - right, Y(t)); c.stroke(); c.fillText(tick(t, rows), left - 6, Y(t)); }
  c.textAlign = 'center'; c.textBaseline = 'top'; for (const t of columns.ticks) { if (t < x0 || t > x1) continue; c.beginPath(); c.moveTo(X(t), top); c.lineTo(X(t), h - bottom); c.stroke(); c.fillText(tick(t, columns), X(t), h - bottom + 5); }
  c.fillStyle = color('--ink'); c.textAlign = 'left'; c.fillText(data.y, 4, 2); c.textAlign = 'right'; c.fillText(data.x, w - right, h - 14);
  c.save(); c.beginPath(); c.rect(left, top - 6, w - left - right, h - top - bottom + 8); c.clip();
  const line = (points, stroke, width, dash) => { c.beginPath(); let pen = false; for (const [x, y] of points) { if (y === null) { pen = false; continue; } const a = X(x), b = Math.max(-1e4, Math.min(1e4, Y(y))); pen ? c.lineTo(a, b) : c.moveTo(a, b); pen = true; } c.strokeStyle = stroke; c.lineWidth = width; c.setLineDash(dash); c.stroke(); c.setLineDash([]); };
  if (data.ghost) line(data.ghost, color('--line-strong'), 1.8, [5, 4]);
  line(data.points, color('--primary'), 2.2, []);
  const mark = data.mark || data.points.at(-1), dot = ([x, y], fill, ring) => { if (y === null) return; c.beginPath(); c.arc(X(x), Y(y), 4.5, 0, 7); c.fillStyle = fill; c.fill(); if (ring) { c.strokeStyle = ring; c.lineWidth = 1.6; c.stroke(); } };
  if (data.markA) dot(data.markA, color('--surface'), color('--muted'));
  dot(mark, color('--needle'));
  c.restore();
}
