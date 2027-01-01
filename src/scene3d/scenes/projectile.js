/** Spring launcher on an adjustable tower. The plane of flight faces the "Chính diện" view, so the track seen there is undistorted. */
import { createProjectile } from '../../core/projectile.js';
import { num, keep, timeAt, clamp } from '../read.js';
import { steady, ceilNice } from './common.js';

const X0 = -4.1, WIDE = 8.2, HIGH = 3.7;
export const projectile = (kit, source) => {
  const { THREE } = kit, group = new THREE.Group(), gun = kit.part('launcher'), barrel = gun.getObjectByName('launcher_barrel'), ball = kit.part('ball'), rule = kit.strip(9.4, 0.3), arrows = kit.arrows(6), path = kit.lines(200, { width: 3 }), rest = kit.lines(200, { width: 2, opacity: 0.35 }), ghost = kit.lines(600, { width: 2.6, opacity: 0.9 }), drop = kit.lines(4, { width: 1.4, opacity: 0.6 }), model = keep(createProjectile), speed = steady(1.6), scale = steady(1, 0.3);
  const table = kit.solid(new THREE.MeshStandardMaterial({ color: '#d8d6cc', roughness: 0.75 }), new THREE.BoxGeometry(9.4, 1.5, 0.12)), legs = [-3.6, 4.5].map(x => { const leg = kit.solid(kit.materials.enamel_dark, new THREE.BoxGeometry(0.2, 1.3, 0.84)); leg.position.set(x + 0.15, 0, -0.54); return leg; }), tower = kit.solid(kit.materials.aluminium, new THREE.BoxGeometry(1.1, 0.8, 1).translate(0, 0, 0.5)), stones = kit.scatter(new THREE.SphereGeometry(0.5, 16, 12), 24, new THREE.MeshStandardMaterial({ roughness: 0.4 }));
  table.position.set(0.75, 0, -0.06); rule.mesh.position.set(0.75, -0.76, -0.14); tower.position.set(X0 - 0.35, 0.12, -0.96);
  group.add(gun, ball, rule.mesh, arrows.group, path.mesh, rest.mesh, ghost.mesh, drop.mesh, table, ...legs, tower, stones.mesh);
  let s, run, k = 1, kv = 1, held = null, tip; const past = {};
  const at = m => [X0 + m.x * k, 0, m.y * k], curve = (r, to, from = 0) => Array.from({ length: 91 }, (_, i) => at(r.at(from + (to - from) * i / 90)));
  const shots = () => (s.extra?.shots || []).map(p => past[JSON.stringify(p)] ??= createProjectile(p));   // earlier throws, kept by the home page
  return {
    group, floor: -0.97,
    views: { home: { label: 'Tổng quan', toward: [-0.34, -1, 0.3], target: [0.05, 0, 1.05], distance: 10.8, narrow: { distance: 11, wide: 1.8 } }, front: { label: 'Chính diện', toward: [0, -1, 0.02], target: [-0.1, 0, 1.35], distance: 9.8, narrow: { distance: 10.4, wide: 1.5 } }, near: { label: 'Nòng phóng', toward: [-0.2, -1, 0.3], get target() { return [X0, 0, s.p.height * k]; }, distance: 5, narrow: { wide: 1.5 } } },
    theme() { path.color(kit.tone.primary); rest.color(kit.tone.primary); ghost.color(kit.tone.ghost); drop.color(kit.tone.muted); stones.mesh.material.color.copy(kit.tone.needle); },
    update(now) {
      s = now; const { p } = s; run = model(p); s.m ??= run.at(s.t); const need = s.extra?.widest ? s.extra.widest / WIDE : Math.max(run.range / WIDE, run.maxHeight / HIGH, held ? Math.max(held.range / WIDE, held.maxHeight / HIGH) : 0, 0.02); k = scale.for(need); kv = speed.for(Math.max(p.v0, 1));
      const a = p.angle * Math.PI / 180, h = p.height * k; gun.position.set(X0, 0, h); barrel.rotation.y = -a; tower.scale.z = Math.max(0.001, h); tower.visible = h > 0.02;
      ball.position.set(...at(s.m)); path.set([curve(run, s.t)]); rest.set([curve(run, run.duration, s.t)]); ghost.set([...(held ? [curve(held, held.duration)] : []), ...shots().map(r => curve(r, r.duration))]); rule.draw(-0.1 / k, 9 / k, d => X0 + d * k - 0.75);
      stones.begin(); const dt = ceilNice(run.duration / 9); for (let t = dt; t < s.t; t += dt) stones.add(at(run.at(t)), [0, 0, 1], 0.1); stones.end();
      const b = at(s.m), flying = s.t > 0 && s.t < run.duration; tip = [X0 + Math.cos(a) * p.v0 * kv, 0, h + Math.sin(a) * p.v0 * kv];
      arrows.set(0, flying ? b : [X0, 0, h], flying ? [s.m.vx, 0, s.m.vy] : [Math.cos(a), 0, Math.sin(a)], (flying ? Math.hypot(s.m.vx, s.m.vy) : p.v0) * kv, kit.tone.velocity);
      arrows.set(1, b, [1, 0, 0], flying && !s.extra?.shots ? s.m.vx * kv : 0, kit.tone.muted, 0.7); arrows.set(2, b, [0, 0, Math.sign(s.m.vy) || 1], flying && !s.extra?.shots ? Math.abs(s.m.vy) * kv : 0, kit.tone.muted, 0.7); arrows.flush();
      drop.set(flying ? [[b, [b[0], 0, 0]]] : [[[X0 + run.range * k, -0.5, 0.01], [X0 + run.range * k, 0.5, 0.01]]]);
    },
    label(put) {
      const flying = s.t > 0 && s.t < run.duration, b = at(s.m);
      put('v', flying ? [b[0] + s.m.vx * kv, 0, b[2] + s.m.vy * kv] : tip, flying ? `<var>v</var> = ${num(Math.hypot(s.m.vx, s.m.vy))} m/s` : `<var>v</var>₀ = ${num(s.p.v0)} m/s, ${num(s.p.angle)}°`, 'velocity', [56, -12]);
      put('vx', flying ? [b[0] + s.m.vx * kv, 0, b[2]] : null, `<var>v</var>ₓ = ${num(s.m.vx)}`, 'ghost', [40, 4]); put('vy', flying && Math.abs(s.m.vy) * kv > 0.15 ? [b[0], 0, b[2] + s.m.vy * kv] : null, `<var>v</var><sub>y</sub> = ${num(s.m.vy)}`, 'ghost', [-40, 0]);
      put('range', [X0 + run.range * k, 0, 0], `Tầm xa ${num(run.range)} m`, s.extra?.shots ? 'reading' : '', [0, s.extra?.shots ? -26 : -16]); put('top', [X0 + run.at(Math.max(0, run.apexTime)).x * k, 0, run.maxHeight * k], `Cao nhất ${num(run.maxHeight)} m`, 'ghost', [0, -16]);
      shots().forEach((r, i) => put(`shot${i}`, [X0 + r.range * k, 0.7, 0], `${num(s.extra.shots[i].angle)}°`, '', [0, -14]));
      put('held', held ? [X0 + held.range * k, 0, 0] : null, `Lần trước ${num(held?.range)} m`, 'ghost', [0, -38]);
    },
    handles: () => [{ id: 'angle', cue: true, at: tip, plane: kit.AXIS.y, name: 'Hướng và tốc độ phóng', reach: 38, start() { speed.hold(); scale.hold(); source.seek(0, run.duration); }, end() { speed.free(); scale.free(); source.seek(0, run.duration); }, drag: q => { const dx = q[0] - X0, dz = q[2] - s.p.height * k; source.set('angle', clamp(Math.atan2(dz, Math.max(dx, 1e-3)) * 180 / Math.PI, 0, 90)); source.set('v0', Math.hypot(Math.max(0, dx), Math.max(0, dz)) / kv); }, step: d => source.set('angle', s.p.angle + d) },
      { id: 'ball', at: at(s.m), plane: kit.AXIS.y, name: 'Kéo để tua thời gian', drag: q => source.seek(timeAt(run.at, run.duration, m => X0 + m.x * k - q[0]), run.duration) }],
    choices: [['Giữ quỹ đạo này để so', b => { held = held ? null : run; b.textContent = held ? 'Bỏ quỹ đạo đã giữ' : 'Giữ quỹ đạo này để so'; source.refresh?.(); }]],
    readings: () => [['Tầm xa', num(run.range), 'm'], ['Thời gian bay', num(run.duration), 's'], ['Độ cao lúc này', num(s.m.y), 'm'], ['Đi ngang được', num(s.m.x), 'm']]
  };
};
