export const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attributes = {}, text = '') {
  const el = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  if (text) el.textContent = text;
  return el;
}
export function path(points) { return points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(3)},${y.toFixed(3)}`).join(' '); }

const drawn = new WeakMap();
/** Sets markup only when it differs from the last call, so scenery is not rebuilt on every frame. */
export function setMarkup(root, html) {
  if (drawn.get(root) === html) return;
  drawn.set(root, html);
  root.innerHTML = html;
}
/** Draws a list of complete elements; the leading ones that stay the same between frames keep their DOM nodes. */
export function setMarkupParts(root, parts) {
  const last = drawn.get(root);
  let same = 0;
  while (last && same < parts.length && parts[same] === last.parts[same]) same++;
  const reuse = last && same >= last.kept && same < last.kept + 6; // a much longer stable run is worth regrouping once
  const kept = reuse ? last.kept : same;
  drawn.set(root, { parts, kept });
  if (reuse) root.lastElementChild.innerHTML = parts.slice(kept).join('');
  else root.innerHTML = `<g>${parts.slice(0, kept).join('')}</g><g>${parts.slice(kept).join('')}</g>`;
}
