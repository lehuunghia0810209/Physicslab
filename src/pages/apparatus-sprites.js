/** Blender-rendered bench apparatus (scripts/blender/render-apparatus.py). Appearance only. */
const images = new Map();
function load(name) {
  if (!images.has(name)) { const image = new Image(); image.src = `/apparatus/${name}.webp`; images.set(name, image); }
  return images.get(name);
}
/** Draws the sprite at (x, y, w, h); returns false until it has loaded so callers keep a vector fallback. */
export function drawSprite(c, name, x, y, w, h) {
  const image = load(name);
  if (!image.complete || !image.naturalWidth) return false;
  c.drawImage(image, x, y, w, h);
  return true;
}
/** Repaints a bench once its apparatus has arrived (a paused bench has no animation frame to do it). */
export function whenSpritesReady(names, repaint) {
  // A missing sprite keeps its vector fallback without holding back the others.
  Promise.allSettled(names.map(name => load(name).decode())).then(repaint);
}
