/** Pieces the benches share. Scene units: 1 = 0.1 m of apparatus; model metres are mapped onto the bench by each scene. */
export const ceilNice = x => { const mag = 10 ** Math.floor(Math.log10(Math.max(x, 1e-9))); return [1, 2, 5, 10].map(k => k * mag).find(s => s >= x * (1 - 1e-9)); };
/** Scale that is kept while the quantity stays comfortably visible, so a larger value is drawn larger; it moves in 1-2-5 steps and never while a handle is held. */
export function steady(limit, low = 0.14) { let k = null, held = false; return { for(max) { const x = Math.max(max, 1e-9); if (k === null || (!held && (x * k > limit * 1.001 || x * k < limit * low))) k = limit / ceilNice(x); return k; }, hold() { held = true; }, free() { held = false; } }; }
export const range = (at, duration, pick) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i <= 60; i++) { const x = pick(at(duration * i / 60)); if (x < lo) lo = x; if (x > hi) hi = x; } return [lo, hi]; };
export const V = { home: [-0.34, -1, 0.4], front: [0, -1, 0.05] };
const WHEEL = 0.18;
export function rollingCart(kit, color) {
  const cart = kit.tint(kit.part('cart'), color), wheels = []; cart.traverse(o => { if (/^cart_wheel(_?\d+)?$/.test(o.name) && !o.isMesh) wheels.push(o); });
  const bars = Array.from({ length: 6 }, (_, i) => { const bar = kit.part('bar_mass'); bar.position.z = 0.455 + i * 0.147; cart.add(bar); return bar; });
  return { cart, top: 0.5, roll(x) { cart.position.x = x; for (const w of wheels) w.rotation.y = x / WHEEL; }, load(mass, per) { const n = Math.max(0, Math.min(6, Math.round(mass / per))); bars.forEach((b, i) => { b.visible = i < n; }); this.top = 0.5 + n * 0.147; } };
}
/** Spring balance with the cord behind it: the case moves out as the force grows. */
export function springBalance(kit) {
  const gauge = kit.part('gauge'), shell = gauge.getObjectByName('gauge_case');
  return { gauge, set(force, full) { shell.position.x = Math.min(0.5, Math.abs(force) / full * 0.5); return 1.73 + shell.position.x; } };
}
/** Box-projected texture coordinates for parts that come without any. */
export function boxUV(kit, mesh, scale = 0.5) {
  const g = mesh.geometry = mesh.geometry.clone(), p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], k = a.indexOf(Math.max(...a)); uv[i * 2] = (k === 0 ? p.getY(i) : p.getX(i)) * scale; uv[i * 2 + 1] = (k === 2 ? p.getY(i) : p.getZ(i)) * scale; }
  g.setAttribute('uv', new kit.THREE.BufferAttribute(uv, 2));
}
const random = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
/** Long-grained wood: base colour plus fine dark lines that wander a little. */
export function woodMap(kit, base = '#c8a06a', line = '#6d431f') {
  const { map, c } = kit.canvasMap(1024, 512), r = random(11); c.fillStyle = base; c.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 210; i++) { const y = r() * 512, sway = 3 + r() * 9, f = (1 + Math.floor(r() * 2)) * 2 * Math.PI / 1024, a = r() * 6; c.globalAlpha = 0.04 + r() * 0.16; c.strokeStyle = line; c.lineWidth = 0.6 + r() * 2.4; c.beginPath(); for (let x = 0; x <= 1024; x += 32) c.lineTo(x, y + Math.sin(x * f + a) * sway); c.stroke(); }
  c.globalAlpha = 1; map.wrapS = map.wrapT = kit.THREE.RepeatWrapping; return map;
}
/** Grains of a rough paper, or the faint streaks of polished glass. */
export function grainMap(kit, base, spots, count) {
  const { map, c } = kit.canvasMap(512, 512), r = random(5); c.fillStyle = base; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < count; i++) { c.globalAlpha = 0.1 + r() * 0.5; c.fillStyle = spots[i % spots.length]; const s = 0.6 + r() * 1.8; c.fillRect(r() * 512, r() * 512, s, s); }
  c.globalAlpha = 1; map.wrapS = map.wrapT = kit.THREE.RepeatWrapping; return map;
}
export const dark2 = (color, k) => color.clone().multiplyScalar(k);
/** Upright rule whose numbers can be read from the front; `at(value)` gives the height on the bench. */
export function uprightRule(kit, width, height) {
  const { canvas, map, c } = kit.canvasMap(256, Math.round(256 * height / width)), mesh = kit.solid(new kit.THREE.MeshStandardMaterial({ map, roughness: 0.6 }), new kit.THREE.PlaneGeometry(width, height).rotateX(Math.PI / 2)); let shown = '';
  return { mesh, draw(values, at, { label = v => String(v), major = 5 } = {}) {
    const key = JSON.stringify(values.map(v => [v, +at(v).toFixed(3)])); if (key === shown) return; shown = key;
    c.fillStyle = '#f1efe6'; c.fillRect(0, 0, 256, canvas.height); c.fillStyle = '#16201e'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.font = '600 72px Archivo, sans-serif';
    values.forEach((v, i) => { const y = (0.5 - (at(v) - mesh.position.z) / height) * canvas.height, big = i % major === 0; if (y < 2 || y > canvas.height - 2) return; c.fillRect(0, y - (big ? 3 : 2), big ? 70 : 40, big ? 6 : 4); if (big) c.fillText(label(v), 244, Math.max(34, Math.min(canvas.height - 34, y))); });
    map.needsUpdate = true;
  } };
}
/** Sheet of squared paper standing behind the bench, for curves that are drawn by the motion itself. */
export function paper(kit, width, height, step = 0.4) {
  const { canvas, map, c } = kit.canvasMap(1024, Math.round(1024 * height / width)), px = 1024 / width, mesh = kit.solid(new kit.THREE.MeshStandardMaterial({ map, roughness: 0.9 }), new kit.THREE.PlaneGeometry(width, height).rotateX(Math.PI / 2));
  mesh.material.side = kit.THREE.DoubleSide;
  mesh.theme = dark => { c.fillStyle = dark ? '#222927' : '#fbfaf5'; c.fillRect(0, 0, canvas.width, canvas.height); c.strokeStyle = dark ? '#3c4643' : '#cfdad4'; c.lineWidth = 1.5; c.beginPath(); for (let x = width / 2 % step; x <= width; x += step) { c.moveTo(x * px, 0); c.lineTo(x * px, canvas.height); } for (let y = 0; y <= height; y += step) { c.moveTo(0, canvas.height - y * px); c.lineTo(1024, canvas.height - y * px); } c.stroke(); map.needsUpdate = true; };
  return mesh;
}
