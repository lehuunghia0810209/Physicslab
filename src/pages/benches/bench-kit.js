/** Shared canvas vocabulary for the Laboratory benches ("digital science atelier", docs/DESIGN.md).
 * Every bench keeps its own composition; only the drawing primitives and vector colours are common.
 * All positions are in the internal 960×540 drawing space. */
import { placeApparatus, contactShadow, whenApparatusReady } from '../../engines/apparatus.js';

export const W = 960;
export const H = 540;
export const FONT_UI = "'Archivo', 'Segoe UI', sans-serif";
export const FONT_SCI = "'STIX Two Text', Cambria, serif";
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const vi = (v, digits = 2) => Number.isFinite(v)
  ? v.toLocaleString('vi-VN', { maximumFractionDigits: digits }).replace(/\./g, '\u00a0').replace(/^-0$/, '0').replace('-', '−')
  : '—';

/** Atelier tokens (src/styles/tokens.css): neutral enamel wall, hairline ink, consistent vector colours. */
const LIGHT = {
  dark: false,
  bg: '#e2e6e4', wallTop: '#e6e9e7', wallBottom: '#d8dcda',
  bench: '#cfd5d2', benchEdge: '#a4aeaa', benchFront: '#c2c9c6',
  panel: '#f4f6f5', edge: '#b5beb9', hairline: '#939e9a',
  ink: '#151c1b', muted: '#4b5653', metal: '#8f9a96', metalDark: '#505b58',
  accent: '#0b5c50', needle: '#d5381a',
  force: '#b45309', friction: '#b3261e', velocity: '#1f58a6', accel: '#6d3aa3', path: '#0b5c50', second: '#c2500f'
};
const DARK = {
  dark: true,
  bg: '#161a19', wallTop: '#1d2221', wallBottom: '#161a19',
  bench: '#202625', benchEdge: '#3b4441', benchFront: '#191e1d',
  panel: '#1c2120', edge: '#38413e', hairline: '#576360',
  ink: '#edf1ef', muted: '#a8b3af', metal: '#7c8884', metalDark: '#55605d',
  accent: '#74cdbb', needle: '#ff6b45',
  force: '#ffb45c', friction: '#ff8f85', velocity: '#8fbcff', accel: '#cba6ff', path: '#74cdbb', second: '#ffac7d'
};
export const benchPalette = dark => dark ? DARK : LIGHT;

const safeWeight = w => clamp(Math.round(w), 400, 600);

export function line(c, x, y, x2, y2, color, width = 1.5, dash = []) {
  c.beginPath(); c.setLineDash(dash); c.moveTo(x, y); c.lineTo(x2, y2);
  c.lineWidth = width; c.strokeStyle = color; c.stroke(); c.setLineDash([]);
}
export function curve(c, points, color, width = 2.5, dash = []) {
  c.beginPath(); c.setLineDash(dash);
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.lineWidth = width; c.lineJoin = 'round'; c.strokeStyle = color; c.stroke(); c.setLineDash([]);
}
export function label(c, x, y, value, color, size = 14, align = 'left', weight = 500) {
  c.font = `${safeWeight(weight)} ${size}px ${FONT_UI}`;
  c.fillStyle = color; c.textAlign = align; c.fillText(String(value), x, y); c.textAlign = 'left';
}
/** Draws mixed UI text and STIX italic quantity symbols (with optional subscripts) in one aligned run.
 * Each item in `runs` is either a plain string or `{ q?: string, sub?: string, italic?: boolean }`. */
export function richText(c, x, y, runs, color, size = 14, align = 'left', weight = 500) {
  const w = safeWeight(weight);
  const uiFont = `${w} ${size}px ${FONT_UI}`;
  const subFont = `${w} ${Math.max(10, Math.round(size * 0.74))}px ${FONT_UI}`;
  const sciFont = (italic = true) => `${italic ? 'italic ' : ''}${w} ${Math.round(size * 1.07)}px ${FONT_SCI}`;
  const items = runs.map(part => {
    if (typeof part === 'string') {
      c.font = uiFont;
      return { text: part, font: uiFont, dy: 0, width: c.measureText(part).width };
    }
    const out = [];
    if (part.q) {
      const f = sciFont(part.italic !== false);
      c.font = f;
      out.push({ text: part.q, font: f, dy: 0, width: c.measureText(part.q).width });
    }
    if (part.sub) {
      c.font = subFont;
      out.push({ text: part.sub, font: subFont, dy: Math.round(size * 0.24), width: c.measureText(part.sub).width });
    }
    return out;
  }).flat();
  const total = items.reduce((s, it) => s + it.width, 0);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  c.fillStyle = color;
  c.textAlign = 'left';
  for (const it of items) {
    c.font = it.font;
    c.fillText(it.text, cx, y + it.dy);
    cx += it.width;
  }
}
export function box(c, x, y, w, h, r, fill, stroke, width = 1) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
export function dot(c, x, y, r, fill, stroke, width = 1.5) {
  c.beginPath(); c.arc(x, y, Math.max(.5, r), 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}
const stills = new Map();
/** Scenery that does not change between frames: painted once per theme and pixel scale, then stamped.
    `paint` returns true once its Blender images have arrived; until then it paints straight to the bench. */
export function still(c, key, paint) {
  const m = c.getTransform?.(), scale = m ? Math.hypot(m.a, m.b) : 0, id = `${key} ${scale.toFixed(3)}`;
  if (stills.has(id)) { c.drawImage(stills.get(id), 0, 0, W, H); return; }
  if (!paint(c) || !scale || typeof document === 'undefined') return;
  const layer = document.createElement('canvas');
  layer.width = Math.round(W * scale); layer.height = Math.round(H * scale);
  const g = layer.getContext('2d');
  g.scale(layer.width / W, layer.height / H); paint(g);
  if (stills.size > 5) stills.clear();
  stills.set(id, layer);
}
/** Window light (day) or a lamp pool (night) on the plaster wall, rendered in Blender and kept faint: labels sit on it. */
export function wallLight(c, dark, bottom = H) {
  c.save(); c.beginPath(); c.rect(0, 0, W, bottom); c.clip(); c.globalAlpha = dark ? .8 : .34;
  const placed = placeApparatus(c, dark ? 'wall-night' : 'wall-day', W / 2, H / 2);
  c.restore();
  return placed;
}
/** Worktop from its rear edge at `y` down to the bottom of the picture. */
export function worktop(c, name, y, shade = 0) {
  c.save(); c.beginPath(); c.rect(0, y, W, H - y); c.clip();
  const placed = placeApparatus(c, name, W / 2, y);
  if (placed && shade) { c.fillStyle = `rgba(16,21,20,${shade})`; c.fillRect(0, y, W, H - y); }
  c.restore();
  return placed;
}
/** Calm neutral wall (soft vertical tone) with an optional flat laboratory bench surface below `benchY`. */
export function backdrop(c, P, benchY = null) {
  still(c, `backdrop ${P.dark} ${benchY}`, layer => paintBackdrop(layer, P, benchY));
}
function paintBackdrop(c, P, benchY) {
  const wallH = benchY ?? H;
  const wall = c.createLinearGradient(0, 0, 0, wallH);
  wall.addColorStop(0, P.wallTop);
  wall.addColorStop(1, P.wallBottom);
  c.fillStyle = wall;
  c.fillRect(0, 0, W, wallH);
  let ready = wallLight(c, P.dark, wallH);
  if (benchY !== null) {
    const lipH = 14;
    c.fillStyle = P.bench;
    c.fillRect(0, benchY, W, lipH);
    c.fillStyle = P.benchFront;
    c.fillRect(0, benchY + lipH, W, H - benchY - lipH);
    ready = worktop(c, 'bench-grey', benchY, P.dark ? .84 : 0) && ready;
    line(c, 0, benchY, W, benchY, P.benchEdge, 1);
  }
  return ready;
}
/** Straight vector with a crisp filled head; the tip is exactly (x2, y2). Shorter than 2 px draws nothing. */
export function arrow(c, x, y, x2, y2, color, width = 2.5) {
  const length = Math.hypot(x2 - x, y2 - y); if (length < 2) return;
  const a = Math.atan2(y2 - y, x2 - x), n = Math.min(7 + width * 1.9, length);
  line(c, x, y, x2 - n * .78 * Math.cos(a), y2 - n * .78 * Math.sin(a), color, width);
  c.beginPath(); c.moveTo(x2, y2);
  c.lineTo(x2 - n * Math.cos(a - .38), y2 - n * Math.sin(a - .38));
  c.lineTo(x2 - n * Math.cos(a + .38), y2 - n * Math.sin(a + .38));
  c.closePath(); c.fillStyle = color; c.fill();
}
/** Quiet engraved laboratory scale. */
export function ruler(c, P, x1, y, x2, max, unit = 'm', major = 5) {
  line(c, x1, y, x2, y, P.hairline, 1);
  for (let i = 0; i <= major * 5; i++) {
    const x = x1 + (x2 - x1) * i / (major * 5), big = i % 5 === 0;
    line(c, x, y, x, y + (big ? 10 : 5), big ? P.muted : P.hairline, big ? 1.2 : 0.9);
    if (big) label(c, x, y + 25, vi(max * i / (major * 5), 3), P.muted, 13, 'center', 500);
  }
  label(c, x2 + 12, y + 5, unit, P.muted, 13, 'left', 500);
}
/** The draggable grip of a bench. Flat atelier ring, drawn last so it stays clearly grabbable. */
export function grip(c, P, p) {
  if (!p) return;
  c.save(); c.globalAlpha = .14; dot(c, p.x, p.y, 21, P.accent); c.restore();
  dot(c, p.x, p.y, 21, null, P.accent, 1.5);
  dot(c, p.x, p.y, 7.5, P.accent, P.panel, 2);
}
export function cart(c, x, floorY, name, tone = 'teal', width = 110) {
  const sprite = tone === 'orange' ? 'cart-orange' : tone === 'grey' ? 'cart-grey' : 'cart-teal';
  const scale = width / 129;
  contactShadow(c, x, floorY, width * 0.44, 0.26);
  if (!placeApparatus(c, sprite, x, floorY, { scale })) {
    const h = width * 0.52;
    box(c, x - width / 2, floorY - h, width, h - 10, 4, tone === 'orange' ? '#d8582b' : tone === 'grey' ? '#66716f' : '#1c8a79');
    for (const s of [-1, 1]) dot(c, x + s * width * .28, floorY - 9, 9, '#9aa4a0', '#23282a', 1.5);
  }
  if (name) label(c, x, floorY - 25.5 * scale + 5, name, '#f4f2ea', Math.max(12, Math.round(13.5 * scale)), 'center', 500);
}
/** Plain engraved live graph (hairline axes, flat surface, needle pointer). */
export function graph(c, P, { x, y, w, h, title, xMin = 0, xMax, yMin = 0, yMax, xLabel, yLabel, series, now }) {
  line(c, x, y, x + w, y, P.edge, 1);
  if (title) label(c, x + 6, y + 20, title, P.ink, 13, 'left', 600);
  const x0 = x + 40, x1 = x + w - 16, y0 = y + h - 26, y1 = y + 40;
  const px = v => x0 + (x1 - x0) * clamp((v - xMin) / (xMax - xMin), 0, 1);
  const py = v => y0 - (y0 - y1) * clamp((v - yMin) / (yMax - yMin), 0, 1);
  line(c, px(0), y0, px(0), y1 - 6, P.hairline, 1);
  line(c, x0, py(0), x1 + 6, py(0), P.hairline, 1);
  label(c, px(0) + 6, y1 - 2, yLabel, P.muted, 12.5, 'left', 500);
  label(c, x1 + 4, py(0) + 18, xLabel, P.muted, 12.5, 'right', 500);
  for (const s of series) if (s.points.length > 1) curve(c, s.points.map(([a, b]) => [px(a), py(b)]), s.color, s.width || 2.2, s.dash || []);
  if (now) {
    line(c, px(now[0]), py(0), px(now[0]), py(now[1]), P.hairline, 1, [3, 3]);
    dot(c, px(now[0]), py(now[1]), 4.5, P.needle, P.panel, 1.5);
  }
  return { px, py };
}
/** Schedules one repaint of a paused bench once its Blender kit sprites finish loading. */
const pendingKit = new WeakMap();
export function scheduleApparatusRepaint(c, names, repaint) {
  const canvas = c?.canvas;
  if (!canvas) return;
  const existing = pendingKit.get(canvas);
  if (existing) { existing.repaint = repaint; return; }
  const entry = { repaint };
  pendingKit.set(canvas, entry);
  whenApparatusReady(names, () => {
    pendingKit.delete(canvas);
    if (canvas.isConnected) entry.repaint();
  });
}
