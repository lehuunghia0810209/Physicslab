/** Optical bench. Rays and image follow the thin-lens model; what the screen shows is worked out for its own position, sharp or blurred. */
import { createThinLens } from '../../core/optics.js';
import { num, keep, clamp } from '../read.js';
import { steady } from './common.js';

const AXIS = 1.55, XL = -0.5, R = 0.98;
/** Picture on a screen at distance s: size of the projected figure and radius of the blur, both in the unit of the object height. */
export function onScreen({ objectDistance: d, focalLength: f }, height, aperture, s) { const inverse = 1 / f - 1 / d; return { size: -height * s / d, blur: aperture * Math.abs(1 - s * inverse) }; }
export const lens = (kit, source) => {
  const { THREE } = kit, group = new THREE.Group(), model = keep(createThinLens), rays = kit.lines(40, { width: 2.6, through: 0.35 }), back = kit.lines(400, { width: 1.8, opacity: 0.8 }), axis = kit.lines(200, { width: 1.4, opacity: 0.8 }), rule = kit.strip(10.5, 0.17), scale = steady(1, 0.3), tall = steady(0.85, 0.2);
  const stand = (...nodes) => { const g = new THREE.Group(), post = kit.solid(kit.materials.steel, new THREE.CylinderGeometry(0.05, 0.05, 1, 16).rotateX(Math.PI / 2)); g.add(kit.part('carrier'), post, ...nodes); g.post = post; group.add(g); return g; }, reach = (g, top) => { g.post.scale.z = top - 0.2; g.post.position.z = (top + 0.2) / 2; };
  const figure = material => { const g = new THREE.Group(); for (const [w, h, y, z] of [[0.2, 1, -0.2, 0.5], [0.62, 0.19, 0.01, 0.905], [0.46, 0.18, -0.07, 0.53]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, w, h), material); m.position.set(0, y, z); g.add(m); } return g; };
  const glow = new THREE.MeshBasicMaterial({ toneMapped: false }), faint = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.38, depthWrite: false }), source_ = figure(glow), image = figure(faint), plate = kit.solid(kit.materials.enamel_dark, new THREE.BoxGeometry(0.1, 0.9, 0.07));
  const object = stand(source_, plate), holder = stand(kit.part('lens_ring')), screen = stand(kit.part('screen')), { map, c, canvas } = kit.canvasMap(512, 512); holder.children[2].position.z = screen.children[2].position.z = AXIS; holder.position.x = XL; reach(holder, AXIS - 1.1); reach(screen, AXIS - 1.1); plate.position.z = AXIS - 0.035; reach(object, AXIS - 0.05);
  map.flipY = false; const face = screen.getObjectByName('screen_panel'); face.material = new THREE.MeshStandardMaterial({ map, roughness: 0.9, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.25, side: THREE.DoubleSide });
  const focus = [1, -1].map(() => { const m = kit.solid(new THREE.MeshStandardMaterial({ roughness: 0.4 }), new THREE.SphereGeometry(0.075, 20, 14)); group.add(m); return m; }); rule.mesh.position.set(0, -0.47, -0.23); group.add(kit.part('optical_rail'), rays.mesh, back.mesh, axis.mesh, rule.mesh, image);
  let s, m, k, h, xs, seen, dark = false, sheet = '';
  const X = d => XL + d * k, dash = (a, b, n = 24) => Array.from({ length: n }, (_, i) => [i / n, (i + 0.55) / n].map(u => a.map((x, j) => x + (b[j] - x) * u)));
  /** Shadow blur draws the soft figure: the letter itself stays outside the sheet and only its blurred shadow falls on it. */
  function project() {
    const px = 512 / 2.16, size = seen.size, blur = Math.min(2.2, seen.blur), key = `${size.toFixed(3)} ${blur.toFixed(3)} ${dark}`; if (key === sheet) return; sheet = key;
    c.setTransform(1, 0, 0, 1, 0, 0); c.shadowColor = 'transparent'; c.fillStyle = '#cfd2cc'; c.fillRect(0, 0, 512, 512); const a = Math.abs(size); if (a < 1e-3) return;
    const strength = clamp((a * a) / (a * a + 2.4 * blur * blur) * 1.1, 0.05, 1); c.shadowColor = `rgba(214, 84, 12, ${strength})`; c.shadowBlur = blur * px * 0.9; c.shadowOffsetX = 2000; c.shadowOffsetY = 0; c.fillStyle = '#000';
    for (const [w, hh, y, z] of [[0.2, 1, -0.2, 0.5], [0.62, 0.19, 0.01, 0.905], [0.46, 0.18, -0.07, 0.53]]) c.fillRect(256 - (y * size + w * a / 2) * px - 2000, 256 - (z * size + hh * a / 2) * px, w * a * px, hh * a * px);
    c.shadowColor = 'transparent'; map.needsUpdate = true;
  }
  return {
    group, floor: -0.72, onScreen,
    views: { home: { label: 'Tổng quan', toward: [-0.85, -1, 0.36], target: [0, 0, 0.82], distance: 11.9, narrow: { distance: 10.2, wide: 1.5 } }, front: { label: 'Chính diện', toward: [0, -1, 0.03], target: [0, 0, 1.0], distance: 10, narrow: { distance: 10.4, wide: 1.5 } }, screen: { label: 'Nhìn lên màn', toward: [-1, -0.62, 0.18], get target() { return [xs, 0, AXIS]; }, distance: 5.4, narrow: { wide: 1.5 } } },
    theme(on) { dark = on; rays.color(kit.tone.ray); back.color(kit.tone.ray); axis.color(kit.tone.muted); glow.color.copy(kit.tone.ray); faint.color.copy(kit.tone.ray); for (const f of focus) f.material.color.copy(kit.tone.needle); sheet = ''; },
    update(now) {
      s = now; const { p } = s, { objectDistance: d, focalLength: f } = p; m = model(p).at(d); const sd = s.extra.screenDistance, real = m.imageDistance > 0, far = Number.isFinite(m.imageDistance) && m.imageDistance !== null;
      k = scale.for(Math.max(Math.max(d, f) / 4.6, Math.max(sd, f, real && far ? Math.min(m.imageDistance, sd * 1.6) : 0) / 5.3)); h = tall.for(p.objectHeight) * p.objectHeight; xs = X(sd);
      object.position.x = X(-d); source_.position.z = AXIS; source_.scale.set(1, h, h); screen.position.x = xs; focus[0].position.set(X(f), 0, AXIS); focus[1].position.set(X(-f), 0, AXIS); rule.draw((-5.2 - XL) / k, (5.2 - XL) / k, x => X(x));
      seen = onScreen(p, h, R, sd); project();
      const shown = far && Math.abs(m.imageDistance) * k < 30; image.visible = shown && Math.abs(X(m.imageDistance)) < 5.3 && !(real && Math.abs(m.imageDistance - sd) * k < 0.14); if (shown) { const hi = m.magnification * h; image.position.set(X(m.imageDistance), 0, AXIS); image.scale.set(1, hi, hi); }
      // Three principal rays from the tip of the figure. After the lens each is the straight line through the image point.
      const tip = [X(-d), 0, AXIS + h], lines = [], dashes = []; const end = Math.min(5.3, xs), inverse = 1 / f - 1 / d;
      for (const z of [h, 0, d !== f && Math.abs(-f * h / (d - f)) < 1.5 ? -f * h / (d - f) : null]) { if (z === null) continue; const hit = [XL, 0, AXIS + z], slope = (-h / d - (z - 0) * inverse) / k, zEnd = z + slope * (end - XL); lines.push([tip, hit], [hit, [end, 0, AXIS + zEnd]]); if (!real && far) dashes.push(...dash(hit, [X(m.imageDistance), 0, AXIS + m.magnification * h])); }
      rays.set(lines); back.set(dashes); axis.set(dash([-5.25, 0, AXIS], [5.25, 0, AXIS], 60));
    },
    label(put) {
      const { p } = s, sharp = m.imageDistance > 0 && seen.blur < 0.06; put('F1', [X(p.focalLength), 0, AXIS], '<var>F</var>′', '', [0, 20]); put('F2', [X(-p.focalLength), 0, AXIS], '<var>F</var>', '', [0, 20]); put('obj', [X(-p.objectDistance), 0, AXIS + h], 'Vật', 'ray', [0, -18]);
      put('img', image.visible ? [X(m.imageDistance), 0, AXIS + m.magnification * h] : null, m.imageDistance > 0 ? 'Ảnh thật ở đây' : 'Ảnh ảo', 'ray', [0, m.magnification < 0 ? 20 : -18]); put('screen', [xs, 0, AXIS + 1.15], sharp ? 'Ảnh rõ nét trên màn' : 'Ảnh trên màn bị nhòe', sharp ? 'electric' : 'ghost', [0, -14]);
    },
    handles: () => [{ id: 'screen', cue: true, at: [xs, -0.4, AXIS - 0.55], axis: kit.AXIS.x, name: 'Dời màn', reach: 46, start: scale.hold, end: scale.free, drag: q => source.set('screenDistance', (q[0] - XL) / k), step: d => source.set('screenDistance', s.extra.screenDistance + d * 0.01) },
      { id: 'object', at: [X(-s.p.objectDistance), 0, AXIS + h / 2], axis: kit.AXIS.x, name: 'Dời vật', reach: 40, start: scale.hold, end: scale.free, drag: q => source.set('objectDistance', (XL - q[0]) / k), step: d => source.set('objectDistance', s.p.objectDistance - d * 0.01) },
      { id: 'focus', at: [X(s.p.focalLength), 0, AXIS], axis: kit.AXIS.x, name: 'Đổi tiêu cự', start: scale.hold, end: scale.free, drag: q => source.set('focalLength', (q[0] - XL) / k), step: d => source.set('focalLength', s.p.focalLength + d * 0.01) }],
    choices: [['Ảnh thật', () => { source.set('focalLength', 0.1); source.set('objectDistance', 0.3); }], ['Ảnh ảo', () => { source.set('focalLength', 0.1); source.set('objectDistance', 0.05); }], ['Vật tại F', () => { source.set('focalLength', 0.1); source.set('objectDistance', 0.1); }], ['Đưa màn vào nét', () => { if (m.imageDistance > 0) source.set('screenDistance', m.imageDistance); }]],
    readings: () => [['Vật <var>d</var>', num(s.p.objectDistance), 'm'], ['Ảnh <var>d</var>′', m.imageDistance === null || !Number.isFinite(m.imageDistance) ? 'ở vô cực' : num(m.imageDistance), m.imageDistance === null || !Number.isFinite(m.imageDistance) ? '' : 'm'], ['Màn', num(s.extra.screenDistance), 'm'], ['Số phóng đại <var>k</var>', m.magnification === null || !Number.isFinite(m.magnification) ? '—' : num(m.magnification), '']]
  };
};
