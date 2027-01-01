/** Ripple tank. Height at every point of the water is u = A sin(k r₁ − ωt) + A sin(k r₂ − ωt + φ), the formula of the page's precise drawing. */
import { interferenceDisplacement } from '../../core/lab-16-physics.js';
import { num, clamp } from '../read.js';
import { steady } from './common.js';

const W = 6, D = 4.6, SX = -2.1, SY = 0.92;
/** Lines of constant path difference r₁ − r₂: where the water always rests (half = ½) or swings most (half = 0). Scene units. */
export function fringes(lambda, phase, half) {
  const out = []; for (let n = -12; n <= 12; n++) { const delta = (phase / (2 * Math.PI) + n + half) * lambda; if (Math.abs(delta) >= 2 * SY * 0.995) continue; const a = -delta / 2, b = Math.sqrt(SY * SY - a * a), line = []; for (let i = 0; i <= 60; i++) { const u = i / 60 * 3.4, x = SX + b * Math.sinh(u), y = a * Math.cosh(u); if (x > W / 2 || Math.abs(y) > D / 2) break; line.push([x, y]); } if (line.length > 1) out.push(line); } return out;
}
/** How much the water swings at (x, y): 0 rests, 1 is the sum of both waves. Scene units. */
export const swing = (x, y, lambda, phase) => Math.abs(Math.cos(Math.PI / lambda * (Math.hypot(x - SX, y - SY) - Math.hypot(x - SX, y + SY)) - phase / 2));
export const ripple = (kit, source) => {
  const { THREE } = kit, group = new THREE.Group(), high = steady(0.16, 0.3), wide = steady(W, 0.2), dippers = [0, 1].map(() => kit.part('dipper')), motors = [0, 1].map(() => kit.part('dipper_motor')), beam = kit.part('dipper_beam'), still = kit.lines(900, { width: 2.2, opacity: 0.9 }), strong = kit.lines(900, { width: 2.2, opacity: 0.9 }), cut = kit.lines(240, { width: 3 }), base = kit.lines(6, { width: 1.3, opacity: 0.7 });
  const NX = 180, NY = 138, geometry = new THREE.PlaneGeometry(W, D, NX, NY), count = geometry.attributes.position.count, r = new THREE.BufferAttribute(new Float32Array(count * 2), 2), xy = geometry.attributes.position;
  for (let i = 0; i < count; i++) r.setXY(i, Math.hypot(xy.getX(i) - SX, xy.getY(i) - SY), Math.hypot(xy.getX(i) - SX, xy.getY(i) + SY)); geometry.setAttribute('range', r);
  const uniforms = { k: { value: 1 }, wt: { value: 0 }, phi: { value: 0 }, amp: { value: 0.1 }, crest: { value: new THREE.Color() }, trough: { value: new THREE.Color() } };
  const water = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05 });
  water.onBeforeCompile = shader => { Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 range; uniform float k, wt, phi, amp; varying float vRise;')
      .replace('#include <beginnormal_vertex>', `vec2 s1 = vec2(${SX.toFixed(3)}, ${SY.toFixed(3)}), s2 = vec2(${SX.toFixed(3)}, ${(-SY).toFixed(3)}); float a1 = k * range.x - wt, a2 = k * range.y - wt + phi;
        vec2 slope = amp * k * (cos(a1) * (position.xy - s1) / max(range.x, .05) + cos(a2) * (position.xy - s2) / max(range.y, .05)); vec3 objectNormal = normalize(vec3(-slope, 1.));`)
      .replace('#include <begin_vertex>', 'vRise = (sin(a1) + sin(a2)) * .5; vec3 transformed = vec3(position.xy, amp * 2. * vRise);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRise; uniform vec3 crest, trough;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(trough, crest, smoothstep(-1., 1., vRise));'); };
  const sheet = new THREE.Mesh(geometry, water); sheet.receiveShadow = true;
  beam.position.x = SX; motors.forEach((m, i) => m.position.set(SX, i ? -SY : SY, 0.35)); group.add(kit.part('tank'), sheet, beam, ...dippers, ...motors, still.mesh, strong.mesh, cut.mesh, base.mesh);
  let s, per, k, lines = true, lambda, phase, float = null;
  const buoy = () => { const g = new THREE.Group(), paint = color => new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.8 }); g.add(kit.solid(paint('#c8321a'), new THREE.SphereGeometry(0.19, 28, 18, 0, 2 * Math.PI, 0, Math.PI / 2).rotateX(Math.PI / 2)), kit.solid(paint('#f4f1e6'), new THREE.SphereGeometry(0.19, 28, 18, 0, 2 * Math.PI, Math.PI / 2, Math.PI / 2).rotateX(Math.PI / 2)), kit.solid(paint('#20282a'), new THREE.CylinderGeometry(0.022, 0.022, 0.42, 10).rotateX(Math.PI / 2).translate(0, 0, 0.36))); group.add(g); return g; };
  const rise = (x, y) => { const { p, t } = s, w = 2 * Math.PI * p.frequency * t, q = 2 * Math.PI / lambda; return p.amplitude * (Math.sin(q * Math.hypot(x - SX, y - SY) - w) + Math.sin(q * Math.hypot(x - SX, y + SY) - w + phase)); };
  return {
    group, floor: -0.86, rise, views: { home: { label: 'Tổng quan', toward: [0.34, -1, 0.72], target: [0.35, 0, 0.3], distance: 10.4, narrow: { distance: 9.4, wide: 1.45 } }, top: { label: 'Từ trên', toward: [0, -0.06, 1], target: [0, 0, 0], distance: 9.6, narrow: { distance: 9.6, wide: 1.4 } }, near: { label: 'Mặt nước', toward: [0.9, -0.8, 0.3], target: [0.2, 0, 0], distance: 6, narrow: { wide: 1.4 } } },
    theme(dark) { uniforms.crest.value.set(dark ? '#a9dbe6' : '#d6f0f4'); uniforms.trough.value.set(dark ? '#0d3a4b' : '#2c7891'); still.color(kit.tone.needle); strong.color(kit.tone.ink); cut.color(kit.tone.primary); base.color(kit.tone.muted); },
    update(now) {
      s = now; const { p, t } = s; per = wide.for(p.wavelength * 3); lambda = p.wavelength * per; phase = p.phaseDifference * Math.PI / 180; k = high.for(2 * p.amplitude);
      uniforms.k.value = 2 * Math.PI / lambda; uniforms.wt.value = 2 * Math.PI * p.frequency * t % (2 * Math.PI); uniforms.phi.value = phase; uniforms.amp.value = p.amplitude * k;
      [0, phase].forEach((f, i) => dippers[i].position.set(SX, i ? -SY : SY, 0.06 + p.amplitude * k * Math.sin(f - 2 * Math.PI * p.frequency * t))); const lift = list => list.map(line => line.map(([x, y]) => [x, y, 0.2]));
      if (s.extra?.floatX !== undefined) { const { floatX: x, floatY: y } = s.extra; (float ??= buoy()).position.set(x, y, 0.05 + rise(x, y) * k); source.report({ share: swing(x, y, lambda, phase) }); }
      still.set(lines && s.extra?.reveal !== 0 ? lift(fringes(lambda, phase, 0.5)) : []); strong.set([]);
      cut.set([Array.from({ length: 200 }, (_, i) => { const x = SX + (W / 2 - SX) * (i + 0.5) / 200; return [x, D / 2 + 0.25, 1.15 + rise(x, 0) * k * 1.8]; })]); base.set([[[SX, D / 2 + 0.25, 1.15], [W / 2, D / 2 + 0.25, 1.15]]]);
    },
    label(put) { put('S1', [SX, SY, 1.75], '<var>S</var>₁', 'velocity', [0, -12]); put('S2', [SX, -SY, 1.75], `<var>S</var>₂${s.p.phaseDifference ? ` lệch ${num(s.p.phaseDifference)}°` : ''}`, 'force', [0, -12]); put('still', lines && s.extra?.reveal !== 0 ? [W / 2, -D / 2, 0.1] : null, 'Vạch đỏ: nước đứng yên', 'ghost', [-40, 34]); put('cut', [0.4, D / 2 + 0.25, 1.15], 'Mặt cắt dọc đường giữa hai nguồn', 'electric', [30, -62]); },
    handles: () => [...(float ? [{ id: 'float', cue: true, at: [s.extra.floatX, s.extra.floatY, 0.3], plane: kit.AXIS.z, name: 'Phao', reach: 44, drag: q => { source.set('floatX', q[0]); source.set('floatY', q[1]); }, step: d => source.set('floatY', s.extra.floatY + d * 0.1) }] : []), { id: 'phase', cue: !float, at: [SX, -SY, 1.45], axis: kit.AXIS.z, name: 'Kéo lên xuống để lệch pha', reach: 40, drag: q => source.set('phaseDifference', clamp((q[2] - 1.45) * 120, -180, 180)), step: d => source.set('phaseDifference', s.p.phaseDifference + d * 5) }],
    choices: [['Đồng pha', () => source.set('phaseDifference', 0)], ['Ngược pha', () => source.set('phaseDifference', 180)], ['Ẩn vân đứng yên', b => { lines = !lines; b.textContent = lines ? 'Ẩn vân đứng yên' : 'Hiện vân đứng yên'; }]],
    readings() { const { p, t } = s, u = interferenceDisplacement(p, (W / 2 - SX) / per, t); return [['Bước sóng <var>λ</var>', num(p.wavelength), 'm'], ['Tốc độ truyền', num(p.wavelength * p.frequency), 'm/s'], ['Độ lệch pha', num(p.phaseDifference), '°'], ['Biên độ trên đường giữa', num(2 * p.amplitude * Math.abs(Math.cos(phase / 2))), 'm']]; }
  };
};
