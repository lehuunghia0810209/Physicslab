/** Blender-rendered instruments (scripts/blender/render-kit.py), shared by the canvas benches and the SVG
 * simulations. Appearance only. Every sprite has an anchor, the point named "origin" in render-kit.py. */
import manifest from './apparatus-manifest.js';

const images = new Map(), waiting = new Set();
const source = name => `/kit/${name}.webp`;
function load(name) {
  if (!images.has(name)) { const image = new Image(); image.onload = () => waiting.forEach(repaint => repaint()); image.src = source(name); images.set(name, image); }
  return images.get(name);
}
/** Size and anchor in scene px: { w, h, x, y } where x, y is the anchor from the top-left corner. */
export const apparatusSize = name => manifest[name];

/** Draws an instrument with its anchor at (x, y). `rotate` is in radians. False until the image has loaded. */
export function placeApparatus(c, name, x, y, { scale = 1, scaleX = scale, scaleY = scale, rotate = 0 } = {}) {
  const image = load(name), m = manifest[name];
  if (!image.complete || !image.naturalWidth) return false;
  c.save(); c.translate(x, y); c.rotate(rotate); c.scale(scaleX, scaleY);
  c.drawImage(image, -m.x, -m.y, m.w, m.h);
  c.restore();
  return true;
}
/** The same instrument as SVG markup, anchor at (x, y); `rotate` is in degrees here, as SVG has it. */
export function apparatusMarkup(name, x, y, { scale = 1, scaleX = scale, scaleY = scale, rotate = 0, attrs = '' } = {}) {
  const m = manifest[name];
  return `<image href="${source(name)}" x="${-m.x}" y="${-m.y}" width="${m.w}" height="${m.h}" preserveAspectRatio="none" transform="translate(${x} ${y}) rotate(${rotate}) scale(${scaleX} ${scaleY})" pointer-events="none" ${attrs}/>`;
}
/** Cart wheels turn by the distance the engine says was travelled: angle = travel / radius, no slipping. */
const WHEEL = { x: 39, y: -8.6, r: 12.5 };
export const wheelAngle = (travel, scale = 1) => travel / (WHEEL.r * scale);
/** A cart with its two front wheels turned; `travel` is the distance covered along the rail in scene px. */
export function placeCart(c, name, x, y, { scale = 1, rotate = 0, travel = 0 } = {}) {
  if (!placeApparatus(c, name, x, y, { scale, rotate })) return false;
  c.save(); c.translate(x, y); c.rotate(rotate);
  for (const side of [-1, 1]) placeApparatus(c, 'cart-wheel', side * WHEEL.x * scale, WHEEL.y * scale, { scale, rotate: wheelAngle(travel, scale) });
  c.restore();
  return true;
}
/** SVG twin of placeCart, wheel centres relative to the cart anchor. Turn it with rollWheels(). */
export function cartMarkup(name, x, y, { scale = 1, attrs = '' } = {}) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" ${attrs}>${apparatusMarkup(name, 0, 0)}${[-1, 1].map(side => `<g transform="translate(${side * WHEEL.x} ${WHEEL.y})"><g data-wheel>${apparatusMarkup('cart-wheel', 0, 0)}</g></g>`).join('')}</g>`;
}
export function rollWheels(root, travel, scale = 1) {
  const turn = `rotate(${(wheelAngle(travel, scale) * 180 / Math.PI % 360).toFixed(1)})`;
  root.querySelectorAll('[data-wheel]').forEach(wheel => wheel.setAttribute('transform', turn));
}
/** Soft contact shadow under an instrument that stands on (x, y); draw it before the instrument. */
export function contactShadow(c, x, y, halfWidth, strength = 0.3) {
  c.save(); c.translate(x, y); c.scale(1, 0.1);
  const g = c.createRadialGradient(0, 0, halfWidth * 0.35, 0, 0, halfWidth * 1.12);
  g.addColorStop(0, `rgba(12,16,16,${strength})`); g.addColorStop(1, 'rgba(12,16,16,0)');
  c.fillStyle = g; c.fillRect(-halfWidth * 1.2, -halfWidth * 1.2, halfWidth * 2.4, halfWidth * 2.4); c.restore();
}
/** Calls `repaint` whenever another instrument arrives, so a paused bench completes itself. Returns the unsubscribe. */
export function onApparatusLoaded(repaint) { waiting.add(repaint); return () => waiting.delete(repaint); }
/** Repaints a paused bench once its instruments have arrived; a missing one does not hold back the others. */
export function whenApparatusReady(names, repaint) {
  Promise.allSettled(names.map(name => load(name).decode())).then(repaint);
}
