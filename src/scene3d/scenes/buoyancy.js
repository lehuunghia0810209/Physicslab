/** Archimedes: a solid on a spring balance goes down into a vessel filled to the spout; the liquid it pushes out is caught and weighed. */
import { archimedesState, trialDepth, BASE_AREA } from '../../core/archimedes.js';
import { num, clamp } from '../read.js';
import { springBalance, uprightRule } from './common.js';

const CM = 0.2, LEVEL = 2.28, JAR = 1.35 / 200, XJ = 2.05;
const LIQUID = { oil: '#d9b23c', water: '#4fa3bd', brine: '#3f8f9a' }, SOLID = { wood: ['#b98b57', 0, 0.6], plastic: ['#c8452f', 0, 0.35], aluminium: ['#cfd3d3', 1, 0.35], steel: ['#9aa0a2', 1, 0.2] };
export const buoyancy = (kit, source) => {
  const { THREE } = kit, group = new THREE.Group(), stand = kit.part('stand'), arm = kit.part('stand_arm'), balance = springBalance(kit), can = kit.part('overflow_can'), jar = kit.part('measuring_jar'), cord = kit.lines(3, { width: 2.2 }), arrows = kit.arrows(4), rule = uprightRule(kit, 0.34, 1.45);
  const liquid = () => new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.5, roughness: 0.08, clearcoat: 1, depthWrite: false }), pool = new THREE.Mesh(new THREE.CylinderGeometry(1.085, 1.085, LEVEL - 0.07, 56).rotateX(Math.PI / 2), liquid()), caught = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 1, 40).rotateX(Math.PI / 2).translate(0, 0, 0.5), pool.material), radius = Math.sqrt(BASE_AREA / Math.PI) * CM, body = kit.solid(new THREE.MeshPhysicalMaterial({ clearcoat: 0.3 }), new THREE.CylinderGeometry(radius, radius, 1, 48).rotateX(Math.PI / 2).translate(0, 0, 0.5));
  pool.position.z = (LEVEL + 0.07) / 2; pool.renderOrder = 3; caught.renderOrder = 3; stand.position.set(-1.5, 0.95, 0); can.position.z = 0.07; pool.position.z += 0; jar.position.set(XJ, 0, 0.08); rule.mesh.position.set(XJ + 0.72, -0.1, 0.92); caught.position.set(XJ, 0, 0.14);
  balance.gauge.rotation.y = -Math.PI / 2; group.add(stand, arm, balance.gauge, can, jar, pool, caught, body, cord.mesh, arrows.group, rule.mesh); group.position.x = -0.5;
  let s, q, top, foot, full, kf = 0.4;
  return {
    group, floor: 0, views: { home: { label: 'Tổng quan', toward: [0.2, -1, 0.2], target: [0.1, 0, 2.95], distance: 12, narrow: { distance: 12, wide: 1.28 } }, front: { label: 'Ngang mặt nước', toward: [0, -1, 0.01], target: [0, 0, 2.2], distance: 8, narrow: { wide: 1.28 } }, near: { label: 'Bình chia độ', toward: [0.12, -1, 0.06], target: [XJ - 0.2, 0, 0.95], distance: 4.6, narrow: { wide: 1.28 } } },
    theme() { cord.color(kit.tone.ink); },
    update(now) {
      s = now; const { p } = s; q = archimedesState({ ...p, depth: trialDepth(p.depth, s.t) }); const final = archimedesState(p); foot = LEVEL - q.bottom * CM; top = foot + q.height * CM; body.position.z = foot; body.scale.z = q.height * CM;
      const [color, metal, rough] = SOLID[p.solid]; body.material.color.set(color); body.material.metalness = metal; body.material.roughness = rough; pool.material.color.set(LIQUID[p.liquid]);
      full = Math.max(q.weight, 1); const hook = LEVEL - trialDepth(p.depth, s.t) * CM + q.height * CM + 0.55, stretch = balance.set(q.tension, full), slack = q.floating; balance.gauge.position.set(0, 0, hook); arm.position.set(-1.5, 0.95, hook + stretch + 0.25); arm.rotation.z = Math.atan2(-0.95, 1.5); const eye = [0, 0, hook + stretch + 0.06];
      cord.set([slack ? [[0, 0, top], [0.1, -0.05, (top + hook) / 2], [0, 0, hook]] : [[0, 0, top], [0, 0, hook]], [[0, 0, hook + stretch], eye]]);
      // Before the body has come back down the catch jar is empty; then it holds what has been displaced so far.
      const volume = s.t > 0 && s.t < 1.7 ? (s.t < 1 ? final.displaced : 0) : q.displaced; caught.scale.z = Math.max(0.001, volume * JAR); caught.visible = volume > 0.1; rule.draw(Array.from({ length: 21 }, (_, i) => i * 10), v => 0.14 + v * JAR, { label: v => String(v), major: 5 });
      kf = 1.35 / Math.max(q.weight, q.buoyancy, 0.2); const x = -radius - 0.28; arrows.set(0, [x, -0.6, (foot + top) / 2], [0, 0, -1], q.weight * kf, kit.tone.field); arrows.set(1, [x + 0.16, -0.6, (foot + top) / 2], [0, 0, 1], q.buoyancy * kf, kit.tone.primary); arrows.set(2, [radius + 0.28, -0.6, (foot + top) / 2], [0, 0, 1], q.tension * kf, kit.tone.force); arrows.flush(); s.volume = volume;
    },
    label(put) { const z = (foot + top) / 2, x = -radius - 0.28; put('P', [x, -0.6, z - q.weight * kf], `<var>P</var> = ${num(q.weight)} N`, 'magnetic', [-44, 8]); put('FA', q.buoyancy > 0 ? [x, -0.6, z + q.buoyancy * kf] : null, `<var>F</var><sub>A</sub> = ${num(q.buoyancy)} N`, 'electric', [-44, -8]); put('T', q.tension > 0 ? [radius + 0.28, -0.6, z + q.tension * kf] : null, `Lực kế ${num(q.tension)} N`, 'force', [60, 0]); put('jar', [XJ, 0, 0.14 + s.volume * JAR], `${num(s.volume)} cm³`, '', [0, -14]); put('state', [0, -1.2, 0.1], q.status, 'ghost', [0, 26]); },
    handles: () => [{ id: 'depth', cue: true, at: [0, 0, (foot + top) / 2], axis: kit.AXIS.z, name: 'Nhúng sâu hoặc nhấc lên', reach: 46, drag: g => source.set('depth', clamp((LEVEL - g[2] + q.height * CM / 2) / CM, 0, 11)), step: d => source.set('depth', s.p.depth - d * 0.5) }],
    choices: [['Gỗ', () => source.set('solid', 'wood')], ['Nhôm', () => source.set('solid', 'aluminium')], ['Nước', () => source.set('liquid', 'water')], ['Nước muối', () => source.set('liquid', 'brine')]],
    readings: () => [['Lực đẩy <var>F</var><sub>A</sub>', num(q.buoyancy), 'N'], ['Nước tràn ra nặng', num(q.displacedWeight), 'N'], ['Số chỉ lực kế', num(q.tension), 'N'], ['Trọng lượng vật', num(q.weight), 'N']]
  };
};
