/** A rope driven at its left end; the right end is clamped or slides freely on a rod. Shape and arrival time come from the wave model. */
import { createRopeWave } from '../../core/waves.js';
import { ROPE_LENGTH, ropeDisplacement, waveSpeed } from '../../core/lab-16-physics.js';
import { num, keep, clamp } from '../read.js';
import { V, steady } from './common.js';

const X0 = -4.1, K = 8.2 / ROPE_LENGTH, Z = 1.55, N = 240, FLOOR = -0.72;
export const rope = (kit, source) => {
  const { THREE } = kit, { enamel, enamel_dark, aluminium, steel, rubber } = kit.materials, group = new THREE.Group(), line = kit.lines(N, { width: 6 }), beads = kit.scatter(new THREE.SphereGeometry(0.5, 18, 14), 40, new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.6, color: '#e7e3d6' })), marked = kit.scatter(new THREE.SphereGeometry(0.5, 20, 16), 1, new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.7 })), guide = kit.lines(40, { width: 1.5, opacity: 0.7 }), arrows = kit.arrows(3), rule = kit.strip(9.4, 0.26), high = steady(1.15), wave = keep(createRopeWave);
  const box = (material, size, at, round = 0) => { const mesh = kit.solid(material, round ? new THREE.CylinderGeometry(round, round, size, 28).rotateX(Math.PI / 2) : new THREE.BoxGeometry(...size)); mesh.position.set(...at); group.add(mesh); return mesh; };
  box(enamel_dark, [9.9, 1.3, 0.16], [0, 0, FLOOR + 0.08]); for (const x of [X0, -X0]) { box(enamel, [0.5, 0.9, 0.2], [x, 0, FLOOR + 0.24]); }
  // Driver: a motor whose plunger carries the rope end. Far end: a rod with a clamp, or with a light ring that slides.
  box(aluminium, 1.15, [X0, 0, 0.05], 0.3); box(enamel, 0.16, [X0, 0, 0.66], 0.33); const plunger = box(steel, 1.6, [X0, 0, 0], 0.045), jaw = box(rubber, [0.16, 0.2, 0.2], [X0, 0, Z]); box(steel, 3.9, [-X0, 0, 1.4], 0.055);
  const clamp_ = new THREE.Group(), block = kit.solid(enamel, new THREE.BoxGeometry(0.34, 0.34, 0.34)), ring = kit.solid(kit.materials.brass, new THREE.TorusGeometry(0.12, 0.035, 14, 36)); clamp_.add(block); group.add(clamp_, ring);
  const probe = new THREE.Group(), stem = kit.solid(steel, new THREE.CylinderGeometry(0.03, 0.03, 1.7, 14).rotateX(Math.PI / 2)), foot = kit.solid(enamel, new THREE.BoxGeometry(0.3, 0.3, 0.2)); stem.position.z = FLOOR + 1.0; foot.position.z = FLOOR + 0.26; probe.add(stem, foot); probe.position.y = -0.52;
  rule.mesh.position.set(0, -0.66, FLOOR + 0.3); group.add(line.mesh, beads.mesh, marked.mesh, guide.mesh, arrows.group, rule.mesh, probe);
  let s, y, k, v, px, lab, lambda;
  return {
    group, floor: FLOOR, views: { home: { label: 'Tổng quan', toward: [-0.3, -1, 0.24], target: [0.25, 0, 1.25], distance: 10.5, narrow: { distance: 10.4, wide: 1.95 } }, front: { label: 'Chính diện', toward: V.front, target: [0, 0, 1], distance: 9.7, narrow: { distance: 10.4, wide: 1.95 } }, near: { label: 'Đầu phản xạ', toward: [-0.5, -1, 0.2], target: [-X0 - 1.2, 0, Z], distance: 5, narrow: { wide: 1.5 } } },
    theme() { line.color(kit.tone.primary); guide.color(kit.tone.muted); marked.mesh.material.color.copy(kit.tone.needle); },
    update(now) {
      s = now; const { p, t, extra } = s; lab = !('mode' in p); const mode = lab ? extra.mode : p.mode, boundary = lab ? extra.boundary : p.boundary, amplitude = lab ? 0.5 : p.amplitude; v = waveSpeed(p); lambda = mode === 'harmonic' ? v / p.frequency : 0;
      y = lab ? x => ropeDisplacement(p, x, t, { mode, boundary, amplitude }) : (run => x => ropeDisplacement(run.parameters, x, Math.min(t, run.duration), { mode, boundary, amplitude }))(wave(p)); px = lab ? extra.probe : p.probePosition ?? 2; k = high.for(amplitude * 2);
      const pts = Array.from({ length: N + 1 }, (_, i) => { const x = ROPE_LENGTH * i / N; return [X0 + x * K, 0, Z + y(x) * k]; }); line.set([pts]); beads.begin(); for (let i = 1; i < 32; i++) { const x = i * ROPE_LENGTH / 32; if (Math.abs(x - px) > 0.05) beads.add([X0 + x * K, 0, Z + y(x) * k], [0, 0, 1], 0.13); } beads.end();
      const at = [X0 + px * K, 0, Z + y(px) * k]; marked.begin(); marked.add(at, [0, 0, 1], 0.24); marked.end(); probe.position.x = at[0]; jaw.position.z = pts[0][2]; plunger.position.z = pts[0][2] - 0.8; clamp_.position.set(-X0, 0, Z); clamp_.visible = boundary !== 'free'; ring.visible = boundary === 'free'; ring.position.set(-X0, 0, pts[N][2]);
      rule.draw(-0.5, 8.5, d => X0 + d * K); const lines = [[[X0, 0, Z], [-X0, 0, Z]], [[at[0], 0, Z], at]]; if (lambda && lambda * K < 7) { const e = X0 + 0.15, top = Z + amplitude * 2 * k + 0.2; lines.push([[e, 0, top], [e + lambda * K, 0, top]], [[e, 0, top - 0.1], [e, 0, top + 0.1]], [[e + lambda * K, 0, top - 0.1], [e + lambda * K, 0, top + 0.1]]); } guide.set(lines);
      const dt = 1e-3, speed = (ropeAt(t + dt) - ropeAt(t)) / dt; function ropeAt(time) { return ropeDisplacement(p, px, time, { mode, boundary, amplitude }); } arrows.set(0, at, [0, 0, Math.sign(speed) || 1], Math.min(1, Math.abs(speed) * 0.1), kit.tone.velocity); const front = X0 + clamp((t - (mode === 'harmonic' ? 0 : 0.35)) * v, 0, ROPE_LENGTH) * K; arrows.set(1, [front - 0.25, 0, Z + amplitude * k + 0.45], [1, 0, 0], t > 0 && front < -X0 - 0.01 ? 0.6 : 0, kit.tone.primary); arrows.flush(); s.front = front; s.start = mode === 'harmonic' ? 0 : 0.35; s.amplitude = amplitude;
    },
    label(put) {
      const moving = s.t > 0 && s.front < -X0 - 0.01; put('front', moving ? [s.front + 0.35, 0, Z + s.amplitude * k + 0.45] : null, `Sóng truyền <var>v</var> = ${num(v)} m/s`, 'electric', [0, -18]); put('probe', [X0 + px * K, -0.52, FLOOR + 0.3], `Đầu dò ở ${num(px)} m`, '', [0, 40]); put('end', [-X0, 0, Z], ring.visible ? 'Đầu tự do' : 'Đầu cố định', 'ghost', [0, 34]);
      put('lambda', lambda && lambda * K < 7 ? [X0 + 0.15 + lambda * K / 2, 0, Z + s.amplitude * 2 * k + 0.2] : null, `<var>λ</var> = ${num(lambda)} m`, '', [0, -14]);
    },
    handles: () => [{ id: 'probe', cue: false, at: [X0 + px * K, -0.3, Z + y(px) * k], axis: kit.AXIS.x, name: 'Dời đầu dò', reach: 36, drag: q => source.set(lab ? 'distance' : 'probe', clamp((q[0] - X0) / K, 0.5, ROPE_LENGTH)), step: d => source.set(lab ? 'distance' : 'probe', clamp(px + d * 0.1, 0.5, ROPE_LENGTH)) }],
    choices: [['Xung', () => source.set('mode', 'pulse')], ['Sóng liên tục', () => source.set('mode', 'harmonic')], ['Đầu cố định', () => source.set('boundary', 'fixed')], ['Đầu tự do', () => source.set('boundary', 'free')]],
    readings() { const need = px / v, passed = clamp(s.t - s.start, 0, need), there = s.t - s.start >= need - 1e-9; return [['Tốc độ truyền <var>v</var>', lab && !there ? 'chưa đo xong' : num(v), lab && !there ? '' : 'm/s'], ['Quãng đường tới đầu dò', num(px), 'm'], [there ? 'Thời gian đã đi' : 'Đồng hồ', num(passed), 's'], ['Li độ tại đầu dò', num(y(px)), 'm']]; }
  };
};
