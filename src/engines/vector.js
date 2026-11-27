import { svg } from './svg.js';

/** Pure screen-space arrow geometry; input direction follows physics coordinates (+y upward). */
export function vectorArrowGeometry({ origin, magnitude, direction, scale = 1, headSize = 8 }) {
  if (!Array.isArray(origin) || origin.length !== 2 || ![...origin, magnitude, direction, scale, headSize].every(Number.isFinite) || magnitude < 0 || scale < 0 || headSize <= 0) {
    throw new RangeError('Hình học vectơ không hợp lệ.');
  }
  if (magnitude < 1e-8 || scale === 0) return null;
  const [x, y] = origin;
  const dx = Math.cos(direction) * magnitude * scale;
  const dy = -Math.sin(direction) * magnitude * scale;
  const length = Math.hypot(dx, dy);
  const ex = x + dx, ey = y + dy;
  const unitX = dx / length, unitY = dy / length;
  const head = Math.min(headSize, length * 0.4);
  return {
    x, y, ex, ey,
    headPath: `M${ex - unitX * head - unitY * head * 0.45},${ey - unitY * head + unitX * head * 0.45} L${ex},${ey} L${ex - unitX * head + unitY * head * 0.45},${ey - unitY * head - unitX * head * 0.45}`,
    labelX: ex + 9,
    labelY: ey - 8
  };
}

// Shared SVG renderer with stable element identity; repeated frames update attributes only.
export class VectorRenderer {
  constructor(parent) {
    this.group = svg('g', { class: 'vectors', 'data-pve-layer': 'vectors' });
    this.items = [];
    parent.append(this.group);
  }
  #item(index) {
    if (this.items[index]) return this.items[index];
    const group = svg('g', { class: 'vector' });
    const line = svg('line');
    const head = svg('path');
    const label = svg('text');
    group.append(line, head, label); this.group.append(group);
    return (this.items[index] = { group, line, head, label });
  }
  render(vectors) {
    if (!Array.isArray(vectors)) throw new TypeError('Danh sách vectơ không hợp lệ.');
    let visibleIndex = 0;
    for (const { label = '', role = 'velocity', visible = true, ...input } of vectors) {
      if (!visible) continue;
      const geometry = vectorArrowGeometry(input);
      if (!geometry) continue;
      const item = this.#item(visibleIndex++);
      item.group.setAttribute('class', `vector vector--${role}`);
      item.group.removeAttribute('hidden');
      item.line.setAttribute('x1', geometry.x); item.line.setAttribute('y1', geometry.y);
      item.line.setAttribute('x2', geometry.ex); item.line.setAttribute('y2', geometry.ey);
      item.head.setAttribute('d', geometry.headPath);
      item.label.setAttribute('x', geometry.labelX); item.label.setAttribute('y', geometry.labelY);
      item.label.textContent = label;
    }
    for (let index = visibleIndex; index < this.items.length; index++) this.items[index].group.setAttribute('hidden', '');
  }
  destroy() { this.group.remove(); this.items.length = 0; }
}
