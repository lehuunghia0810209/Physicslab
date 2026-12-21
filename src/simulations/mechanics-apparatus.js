/**
 * Shared scientific-apparatus overlay for the friction, work–energy and collision scenes.
 * Units are CSS pixels of the stage (viewBox follows the stage size), so the overlay lines up with
 * the existing HTML blocks, which stay the interactive/accessible elements.
 * Everything drawn here comes from the model state passed in; nothing is integrated or invented.
 */
import { format } from '../core/units.js';

const NS = 'http://www.w3.org/2000/svg';
const sub = (main, small) => `${main}<tspan class="ma-sub" dy="4">${small}</tspan><tspan dy="-4"></tspan>`;

export function createMechanicsApparatus(stage, kind) {
  const root = document.createElementNS(NS, 'svg');
  root.setAttribute('class', `mech-apparatus mech-apparatus--${kind}`);
  root.setAttribute('aria-hidden', 'true');
  root.dataset.pveLayer = 'vectors';
  stage.append(root);
  const blocks = [...stage.querySelectorAll(kind === 'collision' ? '.collision-block' : '.motion-block')];
  let W = 600, H = 320, sizes = blocks.map(() => [68, 60]);
  const measure = () => {
    if (stage.clientWidth > 0 && stage.clientHeight > 0) { W = stage.clientWidth; H = stage.clientHeight; }
    sizes = blocks.map(block => [block.offsetWidth || 68, block.offsetHeight || 60]);
    root.setAttribute('viewBox', `0 0 ${W.toFixed(1)} ${H.toFixed(1)}`);
  };
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { measure(); redraw?.(); }) : null;
  observer?.observe(stage); measure();
  let redraw = null;

  // Keyed node cache: each frame only updates attributes; untouched nodes are hidden.
  const cache = new Map();
  let used = new Set();
  function el(key, tag, attrs = {}, html) {
    let node = cache.get(key);
    if (!node) { node = document.createElementNS(NS, tag); root.append(node); cache.set(key, node); }
    for (const name in attrs) node.setAttribute(name, attrs[name]);
    if (html !== undefined && node.dataset.html !== html) { node.innerHTML = html; node.dataset.html = html; }
    node.removeAttribute('visibility'); used.add(key);
    return node;
  }
  function frame(draw) {
    used = new Set();
    draw();
    for (const [key, node] of cache) if (!used.has(key)) node.setAttribute('visibility', 'hidden');
  }
  // Arrow with filled head. `max` caps very long vectors and marks them with a double break.
  function arrow(key, x, y, length, angle, cls, label, { max = Infinity, labelAt = 'tip', side = 1 } = {}) {
    if (!(length > 1e-8) || ![x, y, length, angle].every(Number.isFinite)) return;
    const shown = Math.min(length, max), dx = Math.cos(angle), dy = -Math.sin(angle);
    const ex = x + dx * shown, ey = y + dy * shown, head = Math.min(13, shown * .45), hw = head * .5;
    el(`${key}-l`, 'line', { class: `ma-vec ${cls}`, x1: x, y1: y, x2: ex - dx * head * .8, y2: ey - dy * head * .8 });
    el(`${key}-h`, 'path', { class: `ma-head ${cls}`, d: `M${ex},${ey} L${ex - dx * head - dy * hw},${ey - dy * head + dx * hw} L${ex - dx * head + dy * hw},${ey - dy * head - dx * hw}Z` });
    if (length > max) { const mx = x + dx * shown * .5, my = y + dy * shown * .5; el(`${key}-b`, 'path', { class: 'ma-break', d: `M${mx - 7 * dy - 4 * dx},${my + 7 * dx - 4 * dy} l${14 * dy},${-14 * dx} M${mx - 7 * dy + 4 * dx},${my + 7 * dx + 4 * dy} l${14 * dy},${-14 * dx}` }); }
    if (!label) return;
    const horizontal = Math.abs(dx) > .7;
    const pos = labelAt === 'mid' ? { x: (x + ex) / 2, y: ey - 9, 'text-anchor': 'middle' }
      : labelAt === 'outward' ? { x: x + dx * 4, y: ey - 10, 'text-anchor': dx > 0 ? 'start' : 'end' } // grows away from the object it is attached to
      : labelAt === 'below' ? { x: (x + ex) / 2, y: ey + 18, 'text-anchor': 'middle' }
      : horizontal ? { x: ex + (dx > 0 ? 6 : -6), y: ey + 5, 'text-anchor': dx > 0 ? 'start' : 'end' }
        : { x: ex + side * 8, y: ey + (dy > 0 ? -2 : -4), 'text-anchor': side > 0 ? 'start' : 'end' };
    // N sits left of the block so it never covers the mass written on it.
    if (key === 'N') pos.x = x - sizes[0][0] / 2 - 4;
    // Keep labels inside the stage: flip a tip label inward when it would leave the frame.
    if (pos['text-anchor'] === 'start' && pos.x + label.replace(/<[^>]+>/g, '').length * 7 > W) Object.assign(pos, { x: ex, y: ey - (key === 'F' ? sizes[0][1] / 2 + 6 : 10), 'text-anchor': 'end' });
    if (pos['text-anchor'] === 'end' && pos.x - label.replace(/<[^>]+>/g, '').length * 7 < 0) Object.assign(pos, { x: ex, y: ey + 40, 'text-anchor': 'start' });
    el(`${key}-t`, 'text', { class: `ma-label ${cls}`, ...pos }, label);
  }
  const floorTop = () => H * .82 - 17;

  function friction({ xPct, state, model, params }) {
    const [bw, bh] = sizes[0], cx = W * xPct / 100, base = floorTop(), cy = base - bh / 2;
    const k = Math.min(2.4, W * .3 / 80), force = params.force, s = force > 0 ? 1 : force < 0 ? -1 : 1;
    const face = cx + s * bw / 2;
    // Spring scale (lực kế) hooked to the side the pull comes from; its pointer reads |F| on a 0–80 N scale.
    // The rope runs along F, so the spring scale hangs past the arrow tip instead of covering it (F still starts at the hook).
    const bodyLen = Math.min(92, W * .2), reach = Math.abs(force) * k + 12;
    const x0 = s > 0 ? Math.min(face + reach, W - bodyLen - 18) : Math.max(face - reach, bodyLen + 18), x1 = x0 + s * bodyLen, lo = Math.min(x0, x1);
    el('rope', 'line', { class: 'ma-rope', x1: face, y1: cy, x2: x0, y2: cy });
    el('dyn-body', 'rect', { class: 'ma-dyn-body', x: lo, y: cy - 9, width: bodyLen, height: 18, rx: 9 });
    for (let i = 0; i <= 4; i++) { const tx = x0 + s * (10 + (bodyLen - 26) * i / 4); el(`dyn-tick${i}`, 'line', { class: 'ma-dyn-tick', x1: tx, x2: tx, y1: cy - 9, y2: cy - (i % 2 ? 4 : 1) }); }
    const pointer = x0 + s * (10 + (bodyLen - 26) * Math.min(1, Math.abs(force) / 80));
    el('dyn-ptr', 'path', { class: 'ma-dyn-ptr', d: `M${pointer},${cy - 1} l-5,9 h10 Z` });
    el('dyn-ring', 'circle', { class: 'ma-dyn-ring', cx: x1 + s * 7, cy, r: 7 });
    el('dyn-read', 'text', { class: 'ma-dyn-read', x: (x0 + x1) / 2, y: cy + 25, 'text-anchor': 'middle' }, `lực kế ${format(Math.abs(force), 0)} N`);
    arrow('F', face, cy, Math.abs(force) * k, s > 0 ? 0 : Math.PI, 'ma-force', `F = ${format(Math.abs(force))} N`, { labelAt: 'outward', max: Math.max(0, s > 0 ? W - face - 4 : face - 4) });
    // Friction: static (dashed, "nghỉ") until |F| exceeds the static limit, then kinetic (solid, "trượt").
    const f = Math.abs(state.frictionForce), fs = model.threshold;
    const fDir = state.frictionForce > 0 ? 0 : state.frictionForce < 0 ? Math.PI : (s > 0 ? Math.PI : 0);
    // Starts at the edge it points away from, so the arrow is never hidden under the block.
    arrow('Fms', cx + (fDir === 0 ? bw / 2 : -bw / 2), base, f * k, fDir, fs ? 'ma-friction is-static' : 'ma-friction', fs ? sub('F', `msn = ${format(f)} N`) : sub('F', `mst = ${format(f)} N`));
    const weight = params.mass * params.gravity, vmax = Math.max(40, Math.min(base - 70, H - cy - 22));
    arrow('P', cx, cy, weight * k, -Math.PI / 2, 'ma-weight', `P = ${format(weight)} N`, { max: vmax, side: 1 });
    arrow('N', cx, base, model.normalForce * k, Math.PI / 2, 'ma-normal', `N = ${format(model.normalForce)} N`, { max: vmax, side: -1 });
    el('cg', 'circle', { class: 'ma-cg', cx, cy, r: 3.5 });
    // Resultant is a separate vector sum, not an extra force on the block; acceleration has its own scale.
    // Drawn above the block (like Newton's v and a) so cause and effect sit on the object they describe.
    const top = base - bh, ry = Math.max(70, top - 30), rx = cx + (state.netForce < 0 ? -12 : 12), ka = k * 5;
    arrow('net', rx, ry, Math.abs(state.netForce) * k, state.netForce >= 0 ? 0 : Math.PI, 'ma-resultant', `ΣF = ${format(state.netForce)} N`);
    arrow('accel', rx, ry - 26, Math.abs(state.acceleration) * ka, state.acceleration >= 0 ? 0 : Math.PI, 'ma-acceleration', `a = ${format(state.acceleration)} m/s²`, { max: W * .3 });
    if (model.threshold) el('net-zero', 'text', { class: 'ma-small', x: rx, y: ry, 'text-anchor': 'middle' }, 'ΣF = 0 N · a = 0 m/s²');
    el('scale', 'text', { class: 'ma-small', x: 12, y: H - 26 }, `Lực: ${format(k)} px/N · //: rút gọn`);
    el('accel-scale', 'text', { class: 'ma-small', x: 12, y: H - 10 }, `a: ${format(ka)} px/(m/s²) · ΣF: tổng lực`);
    // Threshold gauge: compares |F| with Fms,max = μn·N, the condition for the block to start sliding.
    const limit = model.staticFrictionLimit, gMax = Math.max(80, limit * 1.15), gw = Math.min(260, W * .42), gx = W * .6 - gw / 2, gy = W < 480 ? 164 : 64; // narrow stages: below the force handle row
    el('g-track', 'rect', { class: 'ma-gauge-track', x: gx, y: gy, width: gw, height: 10, rx: 5 });
    el('g-fill', 'rect', { class: `ma-gauge-fill ${fs ? 'is-holding' : 'is-sliding'}`, x: gx, y: gy, width: gw * Math.min(1, Math.abs(force) / gMax), height: 10, rx: 5 });
    const lx = gx + gw * Math.min(1, limit / gMax);
    el('g-limit', 'line', { class: 'ma-gauge-limit', x1: lx, x2: lx, y1: gy - 5, y2: gy + 15 });
    el('g-limit-t', 'text', { class: 'ma-gauge-text', x: lx, y: gy + 29, 'text-anchor': 'middle' }, sub('F', `msn,max = ${format(limit)} N`));
    el('g-title', 'text', { class: `ma-gauge-title ${fs ? 'is-holding' : 'is-sliding'}`, x: W * .6, y: gy - 8, 'text-anchor': 'middle' }, fs ? `|F| ≤ Fmsn,max → vật đứng yên` : `|F| > Fmsn,max → vật trượt`);
  }

  function work({ xPct, state, model, params }) {
    const [bw, bh] = sizes[0], cx = W * xPct / 100, base = floorTop(), cy = base - bh / 2;
    const startX = W * .5, endX = W * .84, k = W * .3 / 100, fx = cx + bw / 2; // F applied at the front face
    el('start', 'line', { class: 'ma-marker', x1: startX, x2: startX, y1: base - bh - 46, y2: base });
    el('start-t', 'text', { class: 'ma-small', x: startX - 4, y: base - bh - 50, 'text-anchor': 'end' }, 'vị trí đầu');
    el('finish', 'path', { class: 'ma-flag', d: `M${endX},${base} V${base - bh - 46} l16,7 l-16,7` });
    el('finish-t', 'text', { class: 'ma-small', x: endX + 4, y: base - bh - 50 }, `s = ${format(params.distance)} m`);
    // Displacement bracket on the bench face, from the start line to the block.
    const dy = base + 8;
    if (cx - startX > 2) {
      el('d-line', 'line', { class: 'ma-dim', x1: startX, x2: cx, y1: dy, y2: dy });
      el('d-tick1', 'line', { class: 'ma-dim', x1: startX, x2: startX, y1: dy - 5, y2: dy + 5 });
      el('d-tick2', 'line', { class: 'ma-dim', x1: cx, x2: cx, y1: dy - 5, y2: dy + 5 });
      el('d-text', 'text', { class: 'ma-dim-text', x: (startX + cx) / 2, y: dy + 24, 'text-anchor': 'middle' }, `d = ${format(state.position)} m`);
    }
    const theta = params.angle * Math.PI / 180, len = params.force * k;
    arrow('F', fx, cy, len, theta, 'ma-force', `F = ${format(params.force)} N`, { max: Math.max(40, (W - fx - 12) / Math.max(.2, Math.cos(theta))) });
    if (theta > .01 && params.force > 0) {
      const hx = fx + Math.cos(theta) * len;
      arrow('Fx', fx, cy, Math.cos(theta) * len, 0, 'ma-force is-component', sub('F', `cos α = ${format(model.forceAlong)} N`), { labelAt: 'below', max: Math.max(40, W - fx - 12) });
      el('Fx-drop', 'line', { class: 'ma-component-guide', x1: hx, y1: cy - Math.sin(theta) * len, x2: hx, y2: cy });
      const r = Math.min(30, len * .5);
      el('arc', 'path', { class: 'ma-angle', d: `M${fx + r},${cy} A${r},${r} 0 0 0 ${fx + r * Math.cos(theta)},${cy - r * Math.sin(theta)}` });
      el('arc-t', 'text', { class: 'ma-angle-text', x: fx + (r + 10) * Math.cos(theta / 2), y: cy - (r + 10) * Math.sin(theta / 2) + 4 }, `α = ${format(params.angle, 0)}°`);
    }
    if (Math.abs(state.frictionForce) > 1e-6) arrow('Fms', cx - bw / 2, base, Math.abs(state.frictionForce) * k, Math.PI, 'ma-friction', sub('F', `mst = ${format(Math.abs(state.frictionForce))} N`)); // only drawn while sliding
    el('cg', 'circle', { class: 'ma-cg', cx, cy, r: 3.5 });
  }

  function collision({ xPcts, state, model, params }) {
    const base = floorTop() - 12, kv = W * .16 / 20;
    el('rail1', 'line', { class: 'ma-rail', x1: 0, x2: W, y1: base + 9, y2: base + 9 });
    xPcts.forEach((pct, i) => {
      // Cart 1 is drawn behind its model position and cart 2 ahead of it, so the two front faces meet exactly at contact.
      const [bw, bh] = sizes[i], left = W * pct / 100 - (i ? 0 : bw), cx = left + bw / 2, v = i ? state.v2 : state.v1;
      el(`w${i}a`, 'circle', { class: 'ma-wheel', cx: left + bw * .24, cy: base + 3, r: 6.5 });
      el(`w${i}b`, 'circle', { class: 'ma-wheel', cx: left + bw * .76, cy: base + 3, r: 6.5 });
      arrow(`v${i}`, cx, base - bh - 18 - i * 20, Math.abs(v) * kv, v >= 0 ? 0 : Math.PI, `ma-velocity v${i + 1}`, `v${i ? '₂' : '₁'} = ${format(v)} m/s`, { max: W * .3 });
      if (Math.abs(v) < 1e-9) el(`v${i}-rest`, 'text', { class: `ma-label ma-velocity v${i + 1}`, x: cx, y: base - bh - 14 - i * 20, 'text-anchor': 'middle' }, `v${i ? '₂' : '₁'} = 0`);
    });
    // Momentum diagram: p₁ and p₂ head to tail, the system total underneath. The total stays the same through the collision.
    const p1 = params.mass1 * state.v1, p2 = params.mass2 * state.v2, total = p1 + p2;
    // Fixed per run (before and after states), so the conserved p hệ keeps the same length through the collision.
    const after = model.at(model.duration);
    const ref = Math.max(1e-6, Math.abs(params.mass1 * params.velocity1) + Math.abs(params.mass2 * params.velocity2), Math.abs(params.mass1 * after.v1) + Math.abs(params.mass2 * after.v2));
    const kp = Math.min(W * .26, 220) / ref, ox = W * .64, narrow = W < 480, py = narrow ? 88 : 64; // right half keeps clear of the separation handle
    if (!narrow) el('p-title', 'text', { class: 'ma-small', x: ox, y: py - 27, 'text-anchor': 'middle' }, state.collided ? 'ĐỘNG LƯỢNG · SAU VA CHẠM' : 'ĐỘNG LƯỢNG · TRƯỚC VA CHẠM');
    // Three rows (p₁, p₂ head-to-tail via a guide, p hệ) so no two labels share a line.
    el('p-origin', 'line', { class: 'ma-marker', x1: ox, x2: ox, y1: py - 8, y2: py + 60 });
    arrow('p1', ox, py, Math.abs(p1) * kp, p1 >= 0 ? 0 : Math.PI, 'ma-momentum p1', sub('p', `1 = ${format(p1)} kg·m/s`), { labelAt: 'mid' });
    if (Math.abs(p1) * kp <= 1.5) el('p1-zero', 'text', { class: 'ma-label ma-momentum p1', x: ox, y: py - 4, 'text-anchor': 'middle' }, sub('p', '1 = 0'));
    const p1x = ox + p1 * kp;
    el('p2-guide', 'line', { class: 'ma-marker', x1: p1x, x2: p1x, y1: py, y2: py + 26 });
    arrow('p2', p1x, py + 26, Math.abs(p2) * kp, p2 >= 0 ? 0 : Math.PI, 'ma-momentum p2', sub('p', `2 = ${format(p2)} kg·m/s`), { labelAt: 'mid' });
    if (Math.abs(p2) * kp <= 1.5) el('p2-zero', 'text', { class: 'ma-label ma-momentum p2', x: p1x + 6, y: py + 22 }, sub('p', '2 = 0'));
    arrow('pt', ox, py + 54, Math.abs(total) * kp, total >= 0 ? 0 : Math.PI, 'ma-momentum total', `p hệ = ${format(total)} kg·m/s`, { labelAt: narrow ? 'tip' : 'below' });
    if (Math.abs(total) * kp <= 1.5) el('pt-zero', 'text', { class: 'ma-label ma-momentum total', x: ox + 6, y: py + 58 }, 'p hệ = 0');
    if (!narrow) el('e-tag', 'text', { class: 'ma-small', x: ox, y: py + 96, 'text-anchor': 'middle' }, params.restitution >= .999 ? 'e = 1 · đàn hồi hoàn toàn' : params.restitution <= .001 ? 'e = 0 · va chạm mềm (dính nhau)' : `e = ${format(params.restitution)} · va chạm không đàn hồi (0 < e < 1)`);
  }

  const draw = { friction, work, collision }[kind];
  return {
    update(input) { if (!draw) return; redraw = () => frame(() => draw(input)); redraw(); },
    destroy() { observer?.disconnect(); root.remove(); cache.clear(); redraw = null; }
  };
}
