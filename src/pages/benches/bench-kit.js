/** Shared canvas vocabulary for the Laboratory benches. Every bench keeps its own composition; only the drawing tools
 * and the meaning of the vector colours are common. All positions are in the internal 960×540 drawing space. */
import { drawSprite } from '../apparatus-sprites.js';

export const W = 960;
export const H = 540;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const vi = (v, digits = 2) => Number.isFinite(v) ? v.toLocaleString('vi-VN', { maximumFractionDigits: digits }).replace(/^-0$/, '0').replace('-', '−') : '—';

/** Vector colours mean the same quantity on every bench: force, friction, velocity, acceleration, displacement. */
const LIGHT = { bg: '#f3f6f5', panel: '#ffffff', edge: '#c3d0d2', ink: '#12303a', muted: '#4d6670', metal: '#9aabb1', metalDark: '#5b6d75',
  accent: '#0d7f6b', force: '#9a5b00', friction: '#c0401b', velocity: '#1d5fc0', accel: '#7a3cc0', path: '#0d7f6b', second: '#c0401b' };
const DARK = { bg: '#0e2029', panel: '#173039', edge: '#35525d', ink: '#eaf5f6', muted: '#a3bcc4', metal: '#8397a0', metalDark: '#4a5f69',
  accent: '#5ce1c5', force: '#ffd073', friction: '#ff9d76', velocity: '#86baff', accel: '#d0a8ff', path: '#5ce1c5', second: '#ff9d76' };
export const benchPalette = dark => dark ? DARK : LIGHT;

export function line(c, x, y, x2, y2, color, width = 3, dash = []) {
  c.beginPath(); c.setLineDash(dash); c.moveTo(x, y); c.lineTo(x2, y2); c.lineWidth = width; c.strokeStyle = color; c.stroke(); c.setLineDash([]);
}
export function curve(c, points, color, width = 3, dash = []) {
  c.beginPath(); c.setLineDash(dash); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.lineWidth = width; c.lineJoin = 'round'; c.strokeStyle = color; c.stroke(); c.setLineDash([]);
}
export function label(c, x, y, value, color, size = 16, align = 'left', weight = 650) {
  c.font = `${weight} ${size}px system-ui, sans-serif`; c.fillStyle = color; c.textAlign = align; c.fillText(String(value), x, y); c.textAlign = 'left';
}
export function box(c, x, y, w, h, r, fill, stroke, width = 1.5) {
  c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
export function dot(c, x, y, r, fill, stroke, width = 2) {
  c.beginPath(); c.arc(x, y, Math.max(.5, r), 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
/** Straight vector with a filled head; the tip is exactly (x2, y2). Shorter than 2 px draws nothing. */
export function arrow(c, x, y, x2, y2, color, width = 4) {
  const length = Math.hypot(x2 - x, y2 - y); if (length < 2) return;
  const a = Math.atan2(y2 - y, x2 - x), n = Math.min(8 + width * 1.8, length);
  line(c, x, y, x2 - n * .8 * Math.cos(a), y2 - n * .8 * Math.sin(a), color, width);
  c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - n * Math.cos(a - .42), y2 - n * Math.sin(a - .42)); c.lineTo(x2 - n * Math.cos(a + .42), y2 - n * Math.sin(a + .42)); c.closePath(); c.fillStyle = color; c.fill();
}
export function ruler(c, P, x1, y, x2, max, unit = 'm', major = 5) {
  line(c, x1, y, x2, y, P.metalDark, 2);
  for (let i = 0; i <= major * 5; i++) { const x = x1 + (x2 - x1) * i / (major * 5), big = i % 5 === 0; line(c, x, y, x, y + (big ? 13 : 6), P.metalDark, big ? 2 : 1); if (big) label(c, x, y + 30, vi(max * i / (major * 5), 3), P.muted, 14, 'center'); }
  label(c, x2 + 16, y + 8, unit, P.muted, 14);
}
/** The one draggable grip of a bench. Drawn last. */
export function grip(c, P, p) {
  if (!p) return; c.save(); c.globalAlpha = .2; dot(c, p.x, p.y, 25, P.accent); c.restore();
  dot(c, p.x, p.y, 25, null, P.accent, 2.5); dot(c, p.x, p.y, 11, P.accent, P.panel, 3);
}
export function cart(c, x, floorY, name, tone = 'teal', width = 110) {
  const h = width * 90 / 105, y = floorY - h;
  if (!drawSprite(c, tone === 'orange' ? 'cart-orange' : 'cart-teal', x - width / 2, y, width, h)) {
    box(c, x - width / 2, y + 8, width, h - 26, 12, tone === 'orange' ? '#d9704d' : '#2ba894');
    for (const s of [-1, 1]) dot(c, x + s * width * .27, floorY - 14, 14, '#a8bac6', '#1e303c');
  }
  if (name) label(c, x, y + h * .5, name, '#ffffff', 17, 'center', 750);
}
/** Small live graph in its own panel. series: [{points:[[x,y]…], color, width?, dash?}]; now: [x, y] is the moving point. */
export function graph(c, P, { x, y, w, h, title, xMin = 0, xMax, yMin = 0, yMax, xLabel, yLabel, series, now }) {
  box(c, x, y, w, h, 12, P.panel, P.edge);
  label(c, x + 14, y + 23, title, P.ink, 14);
  const x0 = x + 44, x1 = x + w - 18, y0 = y + h - 30, y1 = y + 48;
  const px = v => x0 + (x1 - x0) * clamp((v - xMin) / (xMax - xMin), 0, 1), py = v => y0 - (y0 - y1) * clamp((v - yMin) / (yMax - yMin), 0, 1);
  line(c, px(0), y0, px(0), y1 - 8, P.metalDark, 1.5); line(c, x0, py(0), x1 + 6, py(0), P.metalDark, 1.5);
  label(c, px(0) + 6, y1 - 4, yLabel, P.muted, 13); label(c, x1 + 4, py(0) + 20, xLabel, P.muted, 13, 'right');
  for (const s of series) if (s.points.length > 1) curve(c, s.points.map(([a, b]) => [px(a), py(b)]), s.color, s.width || 3, s.dash || []);
  if (now) { line(c, px(now[0]), py(0), px(now[0]), py(now[1]), P.muted, 1, [3, 4]); dot(c, px(now[0]), py(now[1]), 6, P.accent, P.panel); }
  return { px, py };
}
