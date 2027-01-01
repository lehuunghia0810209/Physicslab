/** Mass on a horizontal spring, simple pendulum, and the vertical spring of the Hooke bench. */
import { createOscillation } from '../../core/oscillation.js';
import { num, keep, timeAt, clamp } from '../read.js';
import { V, steady, rollingCart, uprightRule, paper } from './common.js';

const milli = value => Math.round(value * 1e3) / 1e3;
export const spring = (kit, source) => {
  const { THREE } = kit, group = new THREE.Group(), c = rollingCart(kit, '#1d6a5d'), coil = kit.spring(18, 0.2, 0.03), rule = kit.strip(9.9, 0.19), sheet = paper(kit, 5, 2.4), pen = kit.lines(260, { width: 3 }), before = kit.lines(260, { width: 2.4, opacity: 0.75 }), axis = kit.lines(6, { width: 1.5, opacity: 0.75 }), arrows = kit.arrows(4), model = keep(createOscillation), scale = steady(1.9, 0.2), push = steady(1.5), speed = steady(1.5), anchor = kit.part('anchor'), X0 = 0.6, LEFT = -4.45, PAPER = 1.15;
  anchor.position.set(LEFT, 0, 0.33); coil.position.set(LEFT + 0.1, 0, 0.33); rule.mesh.position.set(0, -0.556, -0.1); sheet.position.set(X0, PAPER, 2.45);
  group.add(kit.part('track'), anchor, c.cart, coil, rule.mesh, sheet, before.mesh, pen.mesh, axis.mesh, arrows.group);
  let s, run, x, k, kf, kv, span; const earlier = keep(createOscillation);
  return {
    group, floor: -0.72, views: { home: { label: 'Tổng quan', toward: [-0.3, -1, 0.3], target: [-0.1, 0, 1.15], distance: 10.2, narrow: { distance: 10.4, wide: 1.5 } }, front: { label: 'Chính diện', toward: V.front, target: [0, 0, 1.15], distance: 10, narrow: { distance: 10.4, wide: 1.5 } }, near: { label: 'Cận cảnh', toward: [-0.35, -1, 0.34], get target() { return [x - 0.6, 0, 0.35]; }, distance: 5, narrow: { wide: 1.5 } } },
    theme(dark) { sheet.theme(dark); pen.color(kit.tone.needle); before.color(kit.tone.ghost); axis.color(kit.tone.muted); },
    update(now) {
      s = now; const { p } = s; run = model(p); s.m ??= run.at(s.t); k = scale.for(Math.max(p.amplitude, s.extra?.widest || 0)); x = X0 + s.m.position * k; c.load(p.mass, 3.5); c.roll(x); coil.stretch(x - 0.93 - LEFT - 0.1); rule.draw((-4.9 - X0) / k, (4.9 - X0) / k, d => X0 + d * k);
      // The pen sits on the cart and the paper runs upwards: the curve is x(t) itself, newest point at the bottom.
      span = 2 * run.period; const n = 240, shown = Math.min(s.t, span); pen.set([Array.from({ length: n + 1 }, (_, i) => { const back = shown * i / n; return [X0 + run.at(s.t - back).position * k, PAPER - 0.03, 1.27 + 2.3 * back / span]; })]);
      const old = s.extra?.before && earlier(s.extra.before); before.set(old ? [Array.from({ length: n + 1 }, (_, i) => { const back = shown * i / n; return [X0 + old.at((s.t - back) % old.duration).position * k, PAPER - 0.025, 1.27 + 2.3 * back / span]; })] : []);
      const A = p.amplitude * k; axis.set([[[X0, PAPER - 0.02, 1.25], [X0, PAPER - 0.02, 3.65]], [[X0 - A, PAPER - 0.02, 1.25], [X0 - A, PAPER - 0.02, 3.65]], [[X0 + A, PAPER - 0.02, 1.25], [X0 + A, PAPER - 0.02, 3.65]]]);
      const F = -p.stiffness * s.m.position; kf = push.for(p.stiffness * p.amplitude); kv = speed.for(p.amplitude * run.angularFrequency);
      arrows.set(0, [x, -0.66, 0.33], [Math.sign(F) || 1, 0, 0], Math.abs(F) * kf, kit.tone.force); arrows.set(1, [x, 0, c.top + 0.22], [Math.sign(s.m.velocity) || 1, 0, 0], Math.abs(s.m.velocity) * kv, kit.tone.velocity); arrows.flush();
    },
    label(put) {
      const F = -s.p.stiffness * s.m.position, A = s.p.amplitude * k;
      put('F', Math.abs(F) * kf > 0.1 ? [x + F * kf, -0.66, 0.33] : null, `<var>F</var> đàn hồi = ${num(Math.abs(F))} N`, 'force', [Math.sign(F) * 66, 12]); put('v', Math.abs(s.m.velocity) * kv > 0.1 ? [x + s.m.velocity * kv, 0, c.top + 0.22] : null, `<var>v</var> = ${num(Math.abs(s.m.velocity))} m/s`, 'velocity', [Math.sign(s.m.velocity) * 52, 0]);
      put('O', [X0, PAPER, 3.65], 'Cân bằng', 'ghost', [0, -10]); put('A-', [X0 - A, PAPER, 3.65], `−<var>A</var>`, '', [0, -10]); put('A+', [X0 + A, PAPER, 3.65], `+<var>A</var> = ${num(s.p.amplitude)} m`, '', [12, -10]); put('paper', [X0 + 2.5, PAPER, 1.3], `Giấy chạy lên: ${num(span)} s`, 'ghost', [-60, 14]);
    },
    handles: () => [{ id: 'amplitude', cue: true, at: [x, 0, 0.35], axis: kit.AXIS.x, name: 'Kéo lệch rồi thả', reach: 46, start() { scale.hold(); source.seek(0, run.duration); }, end() { scale.free(); source.seek(0, run.duration); }, drag: q => { const first = Math.cos(s.p.phase * Math.PI / 180); source.set('amplitude', clamp(Math.abs((q[0] - X0) / k / (Math.abs(first) > 0.2 ? first : 1)), 0.05, 2)); }, step: d => source.set('amplitude', s.p.amplitude + d * 0.05) }],
    readings: () => [['Li độ <var>x</var>', num(s.m.position), 'm'], ['Chu kì <var>T</var>', num(run.period), 's'], ['Động năng', num(milli(s.m.kineticEnergy)), 'J'], ['Thế năng', num(milli(s.m.potentialEnergy)), 'J'], ['Cơ năng', num(s.m.totalEnergy), 'J']]
  };
};

export const pendulum = (kit, source) => {
  const { THREE } = kit, group = new THREE.Group(), stand = kit.part('stand'), arm = kit.part('stand_arm'), bob = kit.part('bob'), cord = kit.lines(1, { width: 2.6 }), scale = kit.lines(140, { width: 1.5, opacity: 0.8 }), trace = kit.lines(90, { width: 3, opacity: 0.5 }), arrows = kit.arrows(4), push = steady(1.1), speed = steady(1.3), HEIGHT = 5.15, K = 2.05;
  stand.position.x = -1.5; arm.position.set(-1.5, 0, HEIGHT + 0.09); group.add(stand, arm, bob, cord.mesh, scale.mesh, trace.mesh, arrows.group);
  let s, L, a, at, kf, kv;
  const on = (r, angle, y = 0) => [r * Math.sin(angle), y, HEIGHT - r * Math.cos(angle)];
  return {
    group, floor: 0, views: { home: { label: 'Tổng quan', toward: [0.28, -1, 0.2], target: [0, 0, 2.75], distance: 11.4, narrow: { distance: 11.6, wide: 1.28 } }, front: { label: 'Chính diện', toward: V.front, target: [0, 0, 2.75], distance: 11.4, narrow: { distance: 11.6, wide: 1.28 } }, near: { label: 'Quả nặng', toward: [0.25, -1, 0.15], get target() { return [0, 0, HEIGHT - L]; }, distance: 5.4, narrow: { wide: 1.28 } } },
    theme() { cord.color(kit.tone.ink); scale.color(kit.tone.muted); trace.color(kit.tone.velocity); },
    update(now) {
      s = now; const { p, m } = s; L = p.length * K; a = m.theta; at = on(L, a); bob.position.set(...at); bob.rotation.y = -a; bob.scale.setScalar(0.75 + 0.5 * Math.cbrt(p.mass)); cord.set([[on(0.04, a), on(L - 0.24 * bob.scale.x, a)]]);
      const R = Math.min(1.15, L * 0.7), marks = []; marks.push(Array.from({ length: 61 }, (_, i) => on(R, (i / 60 * 160 - 80) * Math.PI / 180, 0.12))); for (let d = -80; d <= 80; d += 10) { const g = d * Math.PI / 180, long = d % 30 ? 0.08 : 0.16; marks.push([on(R, g, 0.12), on(R - long, g, 0.12)]); } marks.push([on(0.1, 0, 0.12), on(L + 0.5, 0, 0.12)]); scale.set(marks);
      const A = Math.abs(p.angle) * Math.PI / 180; trace.set([Array.from({ length: 61 }, (_, i) => on(L, -A + 2 * A * i / 60, 0.14))]);
      kf = push.for(Math.max(m.weight, m.tension)); kv = speed.for(Math.max(0.3, Math.sqrt(2 * p.gravity * p.length * (1 - Math.cos(A)))));
      const front = [at[0], -0.34, at[2]]; arrows.set(0, front, [0, 0, -1], m.weight * kf, kit.tone.field); arrows.set(1, front, [-Math.sin(a), 0, Math.cos(a)], m.tension * kf, kit.tone.force); arrows.set(2, front, [Math.cos(a) * (Math.sign(m.speed) || 1), 0, Math.sin(a) * (Math.sign(m.speed) || 1)], Math.abs(m.speed) * kv, kit.tone.velocity); arrows.flush();
    },
    label(put) {
      const { m } = s, side = Math.sign(m.speed) || 1;
      put('P', [at[0], -0.34, at[2] - m.weight * kf], `<var>P</var> = ${num(m.weight)} N`, 'magnetic', [46, 4]); put('T', [at[0] - Math.sin(a) * m.tension * kf, -0.34, at[2] + Math.cos(a) * m.tension * kf], `<var>T</var> = ${num(m.tension)} N`, 'force', [-50, 0]);
      put('v', Math.abs(m.speed) * kv > 0.1 ? [at[0] + Math.cos(a) * m.speed * kv, -0.34, at[2] + Math.sin(a) * m.speed * kv] : null, `<var>v</var> = ${num(Math.abs(m.speed))} m/s`, 'velocity', [side * 50, 0]); put('l', on(L * 0.55, a), `<var>l</var> = ${num(s.p.length)} m`, '', [46, 0]); put('a', on(Math.min(1.15, L * 0.7), a, 0.12), `${num(m.thetaDegrees)}°`, '', [a < 0 ? -26 : 26, 14]);
    },
    handles: () => [{ id: 'angle', cue: true, at, plane: kit.AXIS.y, name: 'Kéo lệch rồi thả', reach: 44, start() { source.seek(0, 1); }, end() { source.seek(0, 1); }, drag: q => source.set('angle', clamp(Math.atan2(q[0], HEIGHT - q[2]) * 180 / Math.PI, -80, 80)), step: d => source.set('angle', s.p.angle + d) }],
    readings: () => [['Chu kì <var>T</var>', num(s.m.period), 's'], ['2π√(<var>l</var>/<var>g</var>)', num(s.m.smallAnglePeriod), 's'], ['Góc lệch', num(s.m.thetaDegrees), '°'], ['Động năng', num(milli(s.m.kineticEnergy)), 'J'], ['Thế năng', num(milli(s.m.potentialEnergy)), 'J']]
  };
};

export const hooke = (kit, source) => {
  const { THREE } = kit, group = new THREE.Group(), stand = kit.part('stand'), arm = kit.part('stand_arm'), load = kit.part('hook_mass'), coil = kit.spring(20, 0.22, 0.026), rule = uprightRule(kit, 0.5, 3.96), pointer = kit.solid(new THREE.MeshStandardMaterial({ roughness: 0.4 }), new THREE.BoxGeometry(0.62, 0.03, 0.03)), drop = kit.lines(4, { width: 1.6 }), arrows = kit.arrows(3), push = steady(1.2), HEIGHT = 5.15, NATURAL = 1.5, K = 2.35, values = Array.from({ length: 26 }, (_, i) => Math.round(i * 5) / 100);
  stand.position.x = -1.5; arm.position.set(-1.5, 0, HEIGHT + 0.09); coil.rotation.y = Math.PI / 2; coil.position.z = HEIGHT; rule.mesh.position.set(0.95, 0.05, HEIGHT - NATURAL - 1.66); group.add(stand, arm, load, coil, rule.mesh, pointer, drop.mesh, arrows.group);
  let s, z, kf;
  const height = ext => HEIGHT - NATURAL - ext * K;
  return {
    group, floor: 0, views: { home: { label: 'Tổng quan', toward: [0.25, -1, 0.16], target: [0.1, 0, 2.75], distance: 11.4, narrow: { distance: 11.6, wide: 1.28 } }, front: { label: 'Chính diện', toward: V.front, target: [0.1, 0, 2.75], distance: 11.4, narrow: { distance: 11.6, wide: 1.28 } }, near: { label: 'Đọc thước', toward: [0.12, -1, 0.04], get target() { return [0.5, 0, z]; }, distance: 4.6, narrow: { wide: 1.28 } } },
    theme() { pointer.material.color.copy(kit.tone.needle); drop.color(kit.tone.muted); },
    update(now) {
      s = now; const { p, extra } = s; z = height(extra.extension); coil.stretch(HEIGHT - z); coil.scale.set(1, 0.8 + p.stiffness / 90, 0.8 + p.stiffness / 90); load.visible = p.mass > 0; load.position.z = z; const size = 0.62 + 0.42 * Math.cbrt(Math.max(p.mass, 0.05)); load.scale.set(size, size, 0.95); pointer.position.set(0.44, 0, z); rule.draw(values, height, { label: v => v.toLocaleString('vi-VN').replace(/\./g, '\u00a0'), major: 4 });
      drop.set([[[-0.9, 0, height(0)], [1.25, 0, height(0)]]]); const F = p.stiffness * extra.extension, P = p.mass * p.gravity; kf = push.for(Math.max(P, F, 1)); arrows.set(0, [0, -0.34, z - 0.1], [0, 0, 1], p.mass ? Math.abs(F) * kf : 0, kit.tone.force); arrows.set(1, [0, -0.34, z - 0.55], [0, 0, -1], P * kf, kit.tone.field); arrows.flush();
    },
    label(put) { const { p, extra } = s, F = p.stiffness * extra.extension; put('F', p.mass ? [0, -0.34, z - 0.1 + Math.abs(F) * kf] : null, `<var>F</var> đàn hồi = ${num(F)} N`, 'force', [-78, 4]); put('P', p.mass ? [0, -0.34, z - 0.55 - p.mass * p.gravity * kf] : null, `<var>P</var> = ${num(p.mass * p.gravity)} N`, 'magnetic', [-50, 0]); put('zero', [-0.9, 0, height(0)], 'Chưa treo vật', 'ghost', [-44, 0]); put('ext', [1.2, 0, z], `Δ<var>l</var> = ${num(extra.extension)} m`, '', [56, 0]); },
    handles: () => s.p.mass > 0 ? [{ id: 'load', cue: true, at: [0, 0, z - 0.55], axis: kit.AXIS.z, name: 'Kéo xuống rồi thả', reach: 48, drag: q => source.set('extension', clamp((HEIGHT - NATURAL - q[2] - 0.55) / K, -0.1, 1.25)), end: () => source.set('released', true), step: d => { source.set('extension', clamp(s.extra.extension - d * 0.05, -0.1, 1.25)); source.set('released', true); } }] : [],
    choices: source.choices,
    readings: () => [['Lực đàn hồi', num(s.p.stiffness * s.extra.extension), 'N'], ['Độ dãn Δ<var>l</var>', num(s.extra.extension), 'm'], ['Độ cứng <var>k</var>', num(s.p.stiffness), 'N/m'], ['Khối lượng treo', num(s.p.mass), 'kg']]
  };
};
