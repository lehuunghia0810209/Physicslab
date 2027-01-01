/** Cart released on an inclined track clamped to a quadrant. Slope, forces and motion are those of the page's model. */
import { createInclinedPlane } from '../../core/inclined.js';
import { rampState } from '../../core/lab-16-physics.js';
import { num, keep, clamp } from '../read.js';
import { V, steady, rollingCart } from './common.js';

const PIN = -0.18, TOP = 4.42, FOOT = 1.18;            // cart centre on the track: behind the top end, and resting on the buffer
export const incline = (kit, source) => {
  const { THREE } = kit, group = new THREE.Group(), pivot = new THREE.Group(), ramp = kit.part('ramp'), c = rollingCart(kit, '#1d6a5d'), rule = kit.strip(5.3, 0.19), arrows = kit.arrows(8), arc = kit.lines(40, { width: 2 }), model = keep(createInclinedPlane), push = steady(1.7);
  ramp.position.z = -PIN; c.cart.position.z = -PIN; rule.mesh.position.set(2.68, -0.556, -0.1 - PIN); pivot.position.z = PIN; pivot.add(ramp, c.cart, rule.mesh); group.add(kit.part('ramp_base'), pivot, arrows.group, arc.mesh); group.position.x = -2.6;
  let s, f, a = 0, r = TOP, k = 1, per = 1, length = 10, moved = 0, still = false, v = 0, acc = 0;
  const at = (along, up, y = 0) => [along * Math.cos(a) - up * Math.sin(a), y, PIN + along * Math.sin(a) + up * Math.cos(a)], world = p => [p[0] - 2.6, p[1], p[2]];
  const mid = () => at(r, 0.35 - PIN, -0.66), dirs = () => ({ down: [-Math.cos(a), 0, -Math.sin(a)], up: [Math.cos(a), 0, Math.sin(a)], out: [-Math.sin(a), 0, Math.cos(a)], into: [Math.sin(a), 0, -Math.cos(a)] });
  const parts = () => { const d = dirs(), drag = still ? f.gravityComponent <= f.staticLimit ? f.gravityComponent : 0 : f.moving ? f.friction : f.gravityComponent; return [['P', mid(), [0, 0, -1], Math.hypot(f.gravityComponent, f.normal), 'field', '<var>P</var>'], ['N', at(r, -PIN, -0.66), d.out, f.normal, 'primary', '<var>N</var>'], ['Fms', at(r, -PIN, -0.66), d.up, drag, 'friction', '<var>F</var>ms'], ['Px', mid(), d.down, f.gravityComponent, 'force', '<var>P</var> dọc dốc'], ['Py', mid(), d.into, f.normal, 'ghost', '<var>P</var> ép dốc']]; };
  return {
    group, floor: -0.72,
    views: { home: { label: 'Tổng quan', toward: [-0.3, -1, 0.26], target: [0.1, 0, 1.35], distance: 9.4, narrow: { distance: 9.8, wide: 1.5 } }, front: { label: 'Chính diện', toward: V.front, target: [0.1, 0, 1.35], distance: 9.4, narrow: { distance: 9.8, wide: 1.5 } }, near: { label: 'Theo xe', toward: [-0.35, -1, 0.3], get target() { const p = world(at(r, 0.5)); return [p[0], 0, p[2]]; }, distance: 5, narrow: { wide: 1.5 } } },
    theme() { arc.color(kit.tone.ink); },
    update(now) {
      s = now; const { p } = s; f = model(p); a = p.angle * Math.PI / 180;
      if (s.m) { length = s.extra.length; moved = s.m.position; v = s.m.velocity; acc = s.m.acceleration; still = !!s.m.atEnd; } else { length = 4; const q = rampState(p, s.t, s.extra.release || 0); moved = q.distance; v = q.velocity; acc = q.acceleration; still = q.atEnd; }
      per = (TOP - FOOT) / length; r = TOP - moved * per; pivot.rotation.y = -a; c.load(p.mass, 5); c.roll(r); k = push.for(Math.hypot(f.gravityComponent, f.normal));
      rule.draw((TOP - 5.25) / per, (TOP - 0.1) / per, d => TOP - d * per - 2.68);
      parts().forEach(([, from, d, force, tone], i) => arrows.set(i, from, d, force * k, kit.tone[tone], i > 2 ? 0.75 : 1)); arrows.set(5, at(r, c.top + 0.25 - PIN), dirs().down, v > 1e-6 ? Math.min(1.8, 0.25 + v * 0.16) : 0, kit.tone.velocity); arrows.flush();
      const bow = Array.from({ length: 31 }, (_, i) => [1.5 * Math.cos(a * i / 30), -0.72, PIN + 1.5 * Math.sin(a * i / 30)]); arc.set([bow, [[0, -0.72, PIN], [2.1, -0.72, PIN]]]);
    },
    label(put) {
      put('angle', world([1.85 * Math.cos(a / 2), -0.72, PIN + 1.85 * Math.sin(a / 2)]), `<var>α</var> = ${num(s.p.angle)}°`, '', [34, 10]);
      for (const [id, from, d, force, tone, text] of parts()) { const tip = from.map((x, i) => x + d[i] * force * k); put(id, force * k > 0.12 ? world(tip) : null, `${text}${id === 'Py' ? '' : ` = ${num(force)} N`}`, { field: 'magnetic', primary: 'electric' }[tone] || tone, [d[0] * 46, -d[2] * 14]); }
      put('v', v > 1e-6 ? world(at(r - 0.25 - v * 0.16, c.top + 0.25 - PIN)) : null, `<var>v</var> = ${num(v)} m/s`, 'velocity', [-44, -8]);
      put('state', !f.moving && !still ? world(at(r, c.top + 0.1 - PIN)) : null, 'Chưa trượt: ma sát nghỉ giữ xe', 'ghost', [0, -26]);
    },
    handles: () => [{ id: 'angle', cue: true, at: world(at(5.42, -PIN)), plane: kit.AXIS.y, name: 'Nâng hoặc hạ máng', reach: 40, start: push.hold, end: push.free, drag: q => source.set('angle', clamp(Math.atan2(q[2] - PIN, q[0] + 2.6) * 180 / Math.PI, 5, 80)), step: d => source.set('angle', s.p.angle + d) },
      { id: 'cart', at: world(at(r, 0.35 - PIN)), plane: kit.AXIS.y, name: 'Chọn chỗ thả xe', reach: 40, drag: q => source.set('release', clamp((TOP - ((q[0] + 2.6) * Math.cos(a) + (q[2] - PIN) * Math.sin(a))) / per, 0, length * 0.95)), step: d => source.set('release', clamp(moved - d * 0.1, 0, length * 0.95)) }],
    readings: () => [['Góc nghiêng', num(s.p.angle), '°'], ['Gia tốc <var>a</var>', num(Math.abs(acc)), 'm/s²'], ['Vận tốc <var>v</var>', num(v), 'm/s'], ['Đã trượt', num(moved), 'm']]
  };
};
