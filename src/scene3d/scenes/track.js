/** Straight-line mechanics: a cart on a dynamics track, a block on a plank, two carts that collide. Every position comes from the model of the page. */
import { createNewtonMotion } from '../../core/newton.js';
import { createFrictionMotion } from '../../core/friction.js';
import { createWorkEnergyMotion } from '../../core/work-energy.js';
import { createCollision } from '../../core/momentum.js';
import { num, keep, timeAt, clamp } from '../read.js';
import { V, steady, range, rollingCart, springBalance, boxUV, woodMap, grainMap, ceilNice } from './common.js';

const FRONT = -0.66;                                   // vectors stand just in front of the apparatus, at the height where they act
const FLOOR = -0.72, HOOK = 0.22;
const views = (near, home = [0.1, 0, 0.1]) => ({
  home: { label: 'Tổng quan', toward: V.home, target: home, distance: 10.5, narrow: { distance: 11.5, wide: 1.85 } },
  front: { label: 'Chính diện', toward: V.front, target: home, distance: 10.4, narrow: { distance: 11.5, wide: 1.85 } },
  near: { label: 'Cận cảnh', toward: [0.45, -1, 0.34], get target() { return near(); }, distance: 4.6, narrow: { wide: 1.5 } }
});
/** Small studs left behind at equal time steps: wider gaps mean faster motion. */
function timeMarks(kit, group) {
  const studs = kit.scatter(new kit.THREE.CylinderGeometry(0.5, 0.5, 1, 20).rotateX(Math.PI / 2), 9, new kit.THREE.MeshStandardMaterial({ roughness: 0.4, color: kit.tone.needle })); group.add(studs.mesh);
  return (model, t, place, y, z) => { const dt = model.duration / 8; studs.mesh.material.color.copy(kit.tone.needle); studs.begin(); if (t > 1e-6) for (let i = 0; i <= 8 && i * dt <= t + 1e-9; i++) studs.add([place(model.at(i * dt).position), y, z], [0, 0, 1], 0.09); studs.end(); return dt; };
}

/** One body pulled along a line: the cart of Newton's second law and the wooden block of the friction bench. */
function pulled(kit, source, { build, body, base, unit, strip: [stripY, stripZ], hook, forces }) {
  const group = new kit.THREE.Group(), gauge = springBalance(kit), winch = kit.part('winch'), spool = winch.getObjectByName('winch_spool'), cord = kit.lines(2, { width: 2.4 }), arrows = kit.arrows(6), rule = kit.strip(9.9, 0.19), mark = timeMarks(kit, group), model = keep(build), push = steady(2.1), speed = steady(1.9);
  rule.mesh.position.set(0, stripY, stripZ);
  group.add(base, body.node, gauge.gauge, winch, cord.mesh, arrows.group, rule.mesh);
  let s = null, run = null, side = 1, x = 0, tip = 0, place = null, k = 1, kv = 1, dt = 0;
  return {
    group, floor: FLOOR, gauge, arrows,
    views: views(() => [x + 0.5 * side, 0, 0.35]),
    theme() { cord.color(kit.tone.ink); },
    update(now) {
      s = now; const { p } = s; run = s.extra.model?.() || model(p); s.m ??= run.at(s.t);
      if (p.force) side = Math.sign(p.force);
      const [lo, hi] = range(t => run.at(t), run.duration, m => m.position), per = 5.3 / Math.max(hi - lo, 0.05);
      place = d => side > 0 ? -3.5 + (d - lo) * per : 3.5 - (hi - d) * per; x = place(s.m.position); k = push.for(Math.max(Math.abs(p.force), 20)); kv = speed.for(Math.max(1, ...range(t => run.at(t), run.duration, m => Math.abs(m.velocity))));
      body.set(x, p); dt = mark(run, s.t, place, stripY - 0.02, stripZ - 0.16);
      const zero = place(0); rule.draw((-4.9 - zero) / per, (4.9 - zero) / per, d => zero + d * per);
      const start = x + side * hook[0], reach = gauge.set(p.force, 80); gauge.gauge.position.set(start, 0, hook[1]); gauge.gauge.rotation.z = side > 0 ? 0 : Math.PI; gauge.gauge.visible = winch.visible = true;
      winch.position.set(side * 5.02, 0, hook[1] + 0.02); winch.rotation.z = side > 0 ? 0 : Math.PI; spool.rotation.y = side * x / 0.16;
      cord.set([[[start + side * reach, 0, hook[1]], [side * 5.02, side * -0.2, hook[1]]]]);
      tip = x + side * hook[2] + p.force * k;
      arrows.set(0, [x + side * hook[2], FRONT, hook[1]], [side, 0, 0], Math.abs(p.force) * k, kit.tone.force);
      const f = forces(s.m, p); arrows.set(1, [x, FRONT, hook[3]], [Math.sign(f.friction) || 1, 0, 0], Math.abs(f.friction) * k, kit.tone.friction);
      arrows.set(2, [x, 0, body.top + 0.22], [Math.sign(s.m.velocity) || 1, 0, 0], Math.abs(s.m.velocity) * kv, kit.tone.velocity);
      arrows.flush();
    },
    label(put) {
      const { p, m } = s, f = forces(m, p);
      put('F', [x + side * hook[2] + p.force * k * 0.6, FRONT, hook[1]], `<var>F</var> = ${num(Math.abs(p.force))} N`, 'force', [0, 24]);
      put('Fms', Math.abs(f.friction) > 1e-6 ? [x + Math.sign(f.friction) * Math.abs(f.friction) * k, FRONT, hook[3]] : null, `<var>F</var>ms = ${num(Math.abs(f.friction))} N`, 'friction', [Math.sign(f.friction) * 46, 6]);
      put('v', Math.abs(m.velocity) > 1e-6 ? [x + Math.sign(m.velocity) * Math.abs(m.velocity) * kv, 0, body.top + 0.22] : null, `<var>v</var> = ${num(Math.abs(m.velocity))} m/s`, 'velocity', [Math.sign(m.velocity) * 50, 0]);
      put('m', [x, 0, body.top], `<var>m</var> = ${num(p.mass)} kg`, '', [0, Math.abs(m.velocity) > 1e-6 ? -44 : -14]);
      put('dt', s.t > dt ? [place(0), stripY, stripZ] : null, `Mỗi chốt đỏ cách nhau ${num(dt, 2)} s`, 'ghost', [90, 40]);
      forces.note?.(put, x, m, s.t);
    },
    handles() {
      return [{ id: 'force', cue: true, at: [Math.abs(tip - x) < 0.05 ? x + side * hook[2] : tip, FRONT, hook[1]], axis: kit.AXIS.x, name: 'Lực kéo', reach: 34, start: push.hold, end() { push.free(); source.seek(s.t, run.duration); }, drag: q => source.set('force', (q[0] - x - side * hook[2]) / k), step: d => source.set('force', s.p.force + d) },
        { id: unit, at: [x, 0, body.top * 0.6], axis: kit.AXIS.x, name: 'Kéo để tua thời gian', reach: 40, drag: q => source.seek(timeAt(run.at, run.duration, m => place(m.position) - q[0]), run.duration) }];
    },
    readings: () => forces.read(s.m, s.p)
  };
}

export const newton = (kit, source) => {
  const c = rollingCart(kit, '#1d6a5d'), track = kit.part('track');
  const forces = m => ({ friction: m.frictionSign ? m.frictionSign * m.frictionForce : 0 });
  forces.read = m => [['Lực kéo <var>F</var>', num(Math.abs(m.force)), 'N'], ['Hợp lực', num(Math.abs(m.netForce)), 'N'], ['Gia tốc <var>a</var>', num(Math.abs(m.acceleration)), 'm/s²'], ['Vận tốc <var>v</var>', num(Math.abs(m.velocity)), 'm/s']];
  return pulled(kit, source, { build: createNewtonMotion, base: track, unit: 'cart', strip: [-0.556, -0.1], hook: [0.93, HOOK, 0.95, 0.03], forces,
    body: { node: c.cart, get top() { return c.top; }, set(x, p) { c.load(p.mass, 5); c.roll(x); } } });
};

const SURFACES = [['Kính', 0.12, 0.08], ['Gỗ', 0.4, 0.25], ['Giấy nhám', 0.8, 0.6]];
export const friction = (kit, source) => {
  const { THREE } = kit, block = kit.part('block'), plank = kit.part('plank'), old = plank.getObjectByName('plank_top'), bars = Array.from({ length: 6 }, (_, i) => { const b = kit.part('bar_mass'); b.position.z = 0.62 + i * 0.147; block.add(b); return b; });
  const grain = woodMap(kit), planks = woodMap(kit, '#b98b57', '#5a3718'); planks.repeat.set(3, 1);
  block.traverse(o => { if (o.material === kit.materials.wood) { boxUV(kit, o); o.material = kit.solid(new THREE.MeshPhysicalMaterial({ map: grain, roughness: 0.5, clearcoat: 0.25 }), o.geometry).material; } });
  const look = { glass: new THREE.MeshPhysicalMaterial({ color: '#a9c4c0', map: grainMap(kit, '#dfeeeb', ['#ffffff'], 160), roughness: 0.06, metalness: 0, clearcoat: 1 }), wood: new THREE.MeshPhysicalMaterial({ map: planks, roughness: 0.55, clearcoat: 0.15 }), rough: new THREE.MeshStandardMaterial({ map: grainMap(kit, '#8a5a3c', ['#3d2415', '#c79a78', '#5d3823'], 26000), roughness: 1 }) };
  look.rough.map.repeat.set(8, 1.2);
  const top = kit.solid(look.wood, new THREE.BoxGeometry(10, 1.5, 0.1)); top.position.z = -0.05; old.parent.add(top); old.removeFromParent();
  for (const m of [look.glass, look.rough]) kit.solid(m, top.geometry);      // both take part in contact shading too
  let height = 0.62, slide = 0;
  const forces = (m) => ({ friction: m.frictionForce });
  forces.read = m => [['Lực kéo <var>F</var>', num(Math.abs(m.force)), 'N'], ['Lực ma sát', num(Math.abs(m.frictionForce)), 'N'], ['Nghỉ cực đại', num(m.staticFrictionLimit), 'N'], ['Gia tốc', num(Math.abs(m.acceleration)), 'm/s²']];
  forces.note = (put, x, m, t) => put('state', [x, FRONT, -0.05], m.moving ? t > 0 ? 'Đang trượt' : 'Lực kéo đã vượt ma sát nghỉ cực đại' : Math.abs(m.force) < 1e-9 ? 'Chưa có lực kéo' : 'Chưa trượt: ma sát nghỉ cân bằng lực kéo', 'ghost', [150, 62]);
  const scene = pulled(kit, source, { build: createFrictionMotion, base: plank, unit: 'block', strip: [-0.79, -0.19], hook: [1.03, 0.31, 1.0, 0.03], forces,
    body: { node: block, get top() { return height; }, set(x, p) { const n = clamp(Math.round(p.mass / 5) - 1, 0, 6); bars.forEach((b, i) => { b.visible = i < n; }); height = 0.64 + n * 0.147; slide = x; block.position.x = x; top.material = p.staticCoefficient < 0.22 ? look.glass : p.staticCoefficient < 0.62 ? look.wood : look.rough; } } });
  scene.views.near = { label: 'Mặt tiếp xúc', toward: [0.3, -1, 0.12], get target() { return [slide + 0.2, -0.3, 0.12]; }, distance: 3.6, narrow: { wide: 1.6 } };
  scene.choices = SURFACES.map(([name, s, k]) => [name, () => { source.set('kineticCoefficient', Math.min(k, 0.05)); source.set('staticCoefficient', s); source.set('kineticCoefficient', k); }]);
  scene.dispose = () => { for (const m of Object.values(look)) { m.map?.dispose(); m.dispose(); } };
  return scene;
};

export const work = (kit, source) => {
  const { THREE } = kit, group = new THREE.Group(), c = rollingCart(kit, '#1d6a5d'), gauge = springBalance(kit), arrows = kit.arrows(6), rule = kit.strip(9.9, 0.19), mark = timeMarks(kit, group), model = keep(createWorkEnergyMotion), push = steady(2), speed = steady(1.7), reach = steady(6.4);
  const flag = new THREE.Group(), pole = kit.solid(new THREE.MeshStandardMaterial({ color: '#b9bfbd', metalness: 0.8, roughness: 0.3 }), new THREE.CylinderGeometry(0.025, 0.025, 1.5, 12).rotateX(Math.PI / 2)), cloth = kit.solid(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.62, 0.2), new THREE.Vector2(0, 0.42)])).rotateX(Math.PI / 2));
  pole.position.z = 0.75; cloth.position.set(0.02, 0, 1.06); flag.add(pole, cloth); flag.position.y = 0.5;
  // Three columns whose heights are the two works and the change of kinetic energy: the first two add up to the third.
  const bars = ['force', 'friction', 'primary'].map((key, i) => { const bar = kit.solid(new THREE.MeshStandardMaterial({ roughness: 0.5 }), new THREE.BoxGeometry(0.42, 0.42, 1).translate(0, 0, 0.5)); bar.position.set(2.9 + i, 1.5, 0); bar.key = key; return bar; }), shelf = kit.solid(kit.materials.enamel_dark, new THREE.BoxGeometry(3, 0.8, 0.1)); shelf.position.set(3.9, 1.5, -0.05);
  rule.mesh.position.set(0, -0.556, -0.1); group.add(kit.part('track'), c.cart, gauge.gauge, arrows.group, rule.mesh, flag, shelf, ...bars);
  let s, run, x, k, kv, per, high = [0, 0, 0];
  return {
    group, floor: FLOOR, views: views(() => [x + 0.3, 0, 0.35], [0.2, 0, 0.4]),
    theme() { cloth.material.color.copy(kit.tone.needle); for (const b of bars) b.material.color.copy(kit.tone[b.key]); },
    update(now) {
      s = now; const { p } = s; run = model(p); s.m ??= run.at(s.t); per = reach.for(p.distance); const place = d => -3.9 + d * per; x = place(s.m.position);
      k = push.for(Math.max(p.force, 20)); kv = speed.for(Math.max(1, ...range(run.at, run.duration, m => Math.abs(m.velocity)))); c.load(p.mass, 5); c.roll(x); mark(run, s.t, place, -0.575, -0.26);
      rule.draw(-1 / per, 8.8 / per, place); flag.position.x = place(p.distance); const a = p.angle * Math.PI / 180;
      gauge.set(p.force, 100); gauge.gauge.position.set(x + 0.93, 0, HOOK); gauge.gauge.rotation.y = -a;
      arrows.set(0, [x + 0.95, FRONT, HOOK], [Math.cos(a), 0, Math.sin(a)], p.force * k, kit.tone.force); arrows.set(1, [x, FRONT, 0.03], [-1, 0, 0], s.m.moving || s.m.velocity > 0 ? s.m.frictionForce * k : 0, kit.tone.friction); arrows.set(2, [x, 0, c.top + 0.22], [1, 0, 0], s.m.velocity * kv, kit.tone.velocity); arrows.flush();
      const works = [s.m.appliedWork, s.m.frictionWork, s.m.energyChange], most = ceilNice(Math.max(1, Math.abs(run.at(run.duration).appliedWork), Math.abs(run.at(run.duration).frictionWork), Math.abs(run.at(run.duration).energyChange)));
      high = works.map(w => Math.abs(w) / most * 2.2); bars.forEach((b, i) => { b.scale.z = Math.max(0.01, high[i]); });
    },
    label(put) {
      const { p, m } = s, a = p.angle * Math.PI / 180;
      put('F', [x + 0.95 + Math.cos(a) * p.force * k, FRONT, HOOK + Math.sin(a) * p.force * k], `<var>F</var> = ${num(p.force)} N`, 'force', [36, -14]); put('v', m.velocity > 1e-6 ? [x + m.velocity * kv, 0, c.top + 0.22] : null, `<var>v</var> = ${num(m.velocity)} m/s`, 'velocity', [50, 0]);
      put('d', [flag.position.x, 0.5, 1.55], `Đích: ${num(p.distance)} m`, '', [0, -12]);
      [['force', '<var>A</var> kéo'], ['friction', '<var>A</var> ma sát'], ['velocity', 'Δ<var>W</var>đ']].forEach(([kind, text], i) => put(`bar${i}`, [2.9 + i, 1.5, high[i]], `${text}<br>${num([m.appliedWork, m.frictionWork, m.energyChange][i])} J`, i === 2 ? 'electric' : kind, [0, -20]));
    },
    handles: () => [{ id: 'distance', cue: true, at: [flag.position.x, 0.5, 1.27], axis: kit.AXIS.x, name: 'Dời đích', reach: 36, start: reach.hold, end: reach.free, drag: q => source.set('distance', clamp((q[0] + 3.9) / per, 0.5, 30)), step: d => source.set('distance', s.p.distance + d * 0.5) },
      { id: 'force', at: [x + 0.95 + Math.cos(s.p.angle * Math.PI / 180) * s.p.force * k, FRONT, HOOK + Math.sin(s.p.angle * Math.PI / 180) * s.p.force * k], plane: kit.AXIS.y, name: 'Độ lớn và hướng lực', start: push.hold, end: push.free, drag: q => { const dx = Math.max(0, q[0] - x - 0.95), dz = Math.max(0, q[2] - HOOK); source.set('force', Math.hypot(dx, dz) / k); if (Math.hypot(dx, dz) > 0.25) source.set('angle', Math.atan2(dz, dx) * 180 / Math.PI); }, step: d => source.set('force', s.p.force + d) },
      { id: 'cart', at: [x, 0, 0.35], axis: kit.AXIS.x, name: 'Kéo để tua thời gian', reach: 40, drag: q => source.seek(timeAt(run.at, run.duration, m => -3.9 + m.position * per - q[0]), run.duration) }],
    readings: () => [['Công của lực kéo', num(s.m.appliedWork), 'J'], ['Công của ma sát', num(s.m.frictionWork), 'J'], ['Độ biến thiên <var>W</var>đ', num(s.m.energyChange), 'J'], ['Động năng', num(s.m.kineticEnergy), 'J']]
  };
};

export const collision = (kit, source) => {
  const { THREE } = kit, group = new THREE.Group(), a = rollingCart(kit, '#1d6a5d'), b = rollingCart(kit, '#b5651d'), arrows = kit.arrows(4), rule = kit.strip(9.9, 0.19), model = keep(createCollision), speed = steady(1.7), HALF = 0.93;
  rule.mesh.position.set(0, -0.556, -0.1); group.add(kit.part('track'), a.cart, b.cart, arrows.group, rule.mesh);
  let s, run, per, xa, xb, kv, place;
  const tip = i => [(i ? xb : xa) + s.m[i ? 'v2' : 'v1'] * kv, 0, (i ? b : a).top + 0.22];
  return {
    group, floor: FLOOR, views: views(() => [(xa + xb) / 2, 0, 0.35]), theme() {},
    update(now) {
      s = now; const { p } = s; run = model(p); s.m ??= run.at(s.t); const all = [...range(run.at, run.duration, m => m.x1), ...range(run.at, run.duration, m => m.x2)], lo = Math.min(...all), hi = Math.max(...all);
      per = 6.1 / (hi - lo); place = d => -3.05 + (d - lo) * per;       // the scale is that of the touching faces, so the buffers meet exactly when the model says so
      xa = place(s.m.x1) - HALF; xb = place(s.m.x2) + HALF; kv = speed.for(Math.max(1, Math.abs(p.velocity1), Math.abs(p.velocity2), Math.abs(run.velocity1After || 0), Math.abs(run.velocity2After || 0)));
      a.load(p.mass1, 5); b.load(p.mass2, 5); a.roll(xa); b.roll(xb); const zero = place(0); rule.draw((-4.9 - zero) / per, (4.9 - zero) / per, d => zero + d * per);
      [[xa, s.m.v1, a], [xb, s.m.v2, b]].forEach(([x, v, c], i) => arrows.set(i, [x, 0, c.top + 0.22], [Math.sign(v) || 1, 0, 0], Math.abs(v) * kv, kit.tone.velocity)); arrows.flush();
    },
    label(put) {
      [['A', xa, s.p.mass1, s.m.v1, a], ['B', xb, s.p.mass2, s.m.v2, b]].forEach(([name, x, mass, v, c]) => { put(`m${name}`, [x, FRONT, 0.35], `Xe ${name} · ${num(mass)} kg`, '', [0, 0]); put(`v${name}`, [x + v * kv / 2, 0, c.top + 0.22], `<var>v</var> = ${num(v)} m/s`, 'velocity', [0, -18]); });
      put('hit', s.m.collided ? [place(run.at(run.collisionTime).x1), 0.5, 0] : null, `Chạm nhau lúc ${num(run.collisionTime)} s`, 'ghost', [0, -96]);
    },
    handles: () => s.t > 0 && s.playing ? [] : [0, 1].map(i => ({ id: i ? 'velocity2' : 'velocity1', cue: !i, at: tip(i), axis: kit.AXIS.x, name: `Vận tốc đầu xe ${i ? 'B' : 'A'}`, start() { speed.hold(); source.seek(0, run.duration); }, end: speed.free, drag: q => source.set(i ? 'velocity2' : 'velocity1', (q[0] - (i ? xb : xa)) / kv), step: d => source.set(i ? 'velocity2' : 'velocity1', s.p[i ? 'velocity2' : 'velocity1'] + d * 0.5) })),
    choices: [['Dính vào nhau', () => source.set('restitution', 0)], ['Đàn hồi một phần', () => source.set('restitution', 0.5)], ['Đàn hồi', () => source.set('restitution', 1)], ['Đối đầu', () => { source.set('velocity1', 4); source.set('velocity2', -3); source.set('separation', 6); }]],
    readings() { const after = s.m.collided, pa = s.p.mass1 * s.m.v1, pb = s.p.mass2 * s.m.v2; return [['<var>p</var> xe A', num(pa), 'kg·m/s'], ['<var>p</var> xe B', num(pb), 'kg·m/s'], ['Tổng <var>p</var> trước', num(s.m.momentumBefore), 'kg·m/s'], ['Tổng <var>p</var> sau', after ? num(pa + pb) : '—', 'kg·m/s'], ['<var>W</var>đ trước', num(s.m.kineticBefore), 'J'], ['<var>W</var>đ sau', after ? num(s.m.kineticEnergy) : '—', 'J']]; }
  };
};
