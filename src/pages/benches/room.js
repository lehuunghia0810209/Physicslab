/** The room a bench stands in, and quantity labels set as in the textbook. Drawing only. */
import { apparatusSize, contactShadow, placeApparatus } from '../../engines/apparatus.js';
import { W, H, still, wallLight } from './bench-kit.js';

export const SCIENCE = "'STIX Two Text', Cambria, serif";
export const TEXT = "'Archivo', 'Segoe UI', sans-serif";

/** Neutral wall and a beech bench whose front edge starts at `edge`; instruments stand on y = edge - 12. */
export function room(c, dark, edge) { still(c, `room ${dark} ${edge}`, layer => paintRoom(layer, dark, edge)); }
function paintRoom(c, dark, edge) {
  const wall = c.createLinearGradient(0, 0, 0, edge);
  wall.addColorStop(0, dark ? '#1b201f' : '#dfe3e1'); wall.addColorStop(1, dark ? '#272d2b' : '#eef0ef');
  c.fillStyle = wall; c.fillRect(0, 0, W, H);
  const lit = wallLight(c, dark, edge);
  const top = c.createLinearGradient(0, edge - 30, 0, edge);
  top.addColorStop(0, dark ? '#4b3b29' : '#c9a273'); top.addColorStop(1, dark ? '#5d4932' : '#dbb585');
  c.fillStyle = top; c.fillRect(0, edge - 30, W, 30);
  const front = c.createLinearGradient(0, edge, 0, H);
  front.addColorStop(0, dark ? '#3d2f20' : '#b98f5f'); front.addColorStop(1, dark ? '#2a2117' : '#a67d50');
  c.fillStyle = front; c.fillRect(0, edge, W, H - edge);
  const placed = placeApparatus(c, 'bench-beech', W / 2, edge);
  if (placed && dark) { c.fillStyle = 'rgba(14,15,14,.5)'; c.fillRect(0, edge - 31, W, H - edge + 31); }
  return lit && placed;
}
/** An instrument standing on the bench, with its contact shadow. */
export function stand(c, name, x, y, scale = 1, options = {}) {
  const size = apparatusSize(name);
  contactShadow(c, x + (size.w / 2 - size.x) * scale, y + (size.h - size.y) * scale - 2, size.w * scale * 0.5);
  return placeApparatus(c, name, x, y, { scale, ...options });
}
/** Symbol in STIX italic followed by the value in the interface face, e.g. "v" + " = 2,1 m/s". */
export function quantity(c, x, y, symbol, rest, color, size = 17, align = 'left', weight = 500) {
  const italic = `italic ${weight + 100} ${size * 1.12}px ${SCIENCE}`, plain = `${weight} ${size}px ${TEXT}`;
  c.save(); c.textAlign = 'left'; c.fillStyle = color;
  c.font = italic; const a = symbol ? c.measureText(symbol).width : 0;
  c.font = plain; const b = c.measureText(rest).width;
  const start = align === 'right' ? x - a - b : align === 'center' ? x - (a + b) / 2 : x;
  if (symbol) { c.font = italic; c.fillText(symbol, start, y); }
  c.font = plain; c.fillText(rest, start + a, y); c.restore();
  return a + b;
}
/** Polished rod between two points on a horizontal or vertical line. */
export function rod(c, x1, y1, x2, y2, width = 8) {
  const vertical = x1 === x2, half = width / 2;
  const g = vertical ? c.createLinearGradient(x1 - half, 0, x1 + half, 0) : c.createLinearGradient(0, y1 - half, 0, y1 + half);
  g.addColorStop(0, '#767f82'); g.addColorStop(.3, '#f4f7f8'); g.addColorStop(.62, '#9aa3a6'); g.addColorStop(1, '#4d5558');
  c.fillStyle = g;
  if (vertical) c.fillRect(x1 - half, Math.min(y1, y2), width, Math.abs(y2 - y1)); else c.fillRect(Math.min(x1, x2), y1 - half, Math.abs(x2 - x1), width);
}
