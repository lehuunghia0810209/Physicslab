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
