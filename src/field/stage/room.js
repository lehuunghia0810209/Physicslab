// Renderer, light, camera and frame loop, shared by PhysicsLab Field and the 3D benches (src/scene3d). Knows nothing about physics. Scene axes are the physics axes: z is up, 1 unit = 0.1 m.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createContact, SOLID } from './contact.js';

export const QUALITY = {
  high: { label: 'Cao', ratio: 2, shadow: 2048, slice: 200, contact: true },
  medium: { label: 'Vừa', ratio: 1.5, shadow: 1024, slice: 140, contact: true },
  low: { label: 'Nhẹ', ratio: 1, shadow: 0, slice: 100 },
  coarse: { label: 'Rất nhẹ', ratio: 0.5, shadow: 0, slice: 70 }      // reached only by itself, when a machine draws without a GPU
};
const VIEWS = { home: [0.36, -1, 0.3], front: [0.08, -1, 0.16], top: [0, -0.12, 1], side: [1, -0.1, 0.2] };

/** Studio of soft boxes, used only for reflections and fill light. */
function studio() {
  const scene = new THREE.Scene(), box = new THREE.BoxGeometry();
  const panel = (size, at, power) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(power) })); m.scale.set(...size); m.position.set(...at); scene.add(m); };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.30, 0.315, 0.32), side: THREE.BackSide })));
  panel([14, 8, 0.2], [-3, -3, 13], 9);
  panel([0.2, 9, 7], [-14, -4, 4], 5);
  panel([0.2, 3, 9], [14, 2, 4], 7);
  panel([10, 0.2, 2], [2, -15, 6], 3);
  panel([5, 0.2, 5], [-9, 13, 6], 6);
  panel([30, 30, 0.2], [0, 0, -9], 0.35);
  return scene;
}
/** Hammertone enamel: smooth random dimples as a tiling normal map. */
function hammertone() {
  const n = 128, height = new Float32Array(n * n), data = new Uint8Array(n * n * 4);
  let seed = 7; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) {
    const cx = random() * n, cy = random() * n, r = 4 + random() * 5;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy) / r, k = (y + n) % n * n + (x + n) % n;
      if (d < 1) height[k] = Math.max(height[k], (1 - d * d) ** 2);
    }
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const at = (i, j) => height[(j + n) % n * n + (i + n) % n], k = (y * n + x) * 4, v = new THREE.Vector3(at(x - 1, y) - at(x + 1, y), at(x, y - 1) - at(x, y + 1), 1.6).normalize();
    data[k] = v.x * 127 + 128; data[k + 1] = v.y * 127 + 128; data[k + 2] = v.z * 127 + 128; data[k + 3] = 255;
  }
  const map = new THREE.DataTexture(data, n, n);
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1.7, 1.7); map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true;
  return map;
}
/** Thin glass: almost clear face on, brighter at the rim, two soft window reflections. */
const glassMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { tint: { value: new THREE.Color() }, strength: { value: 1 } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 p = modelMatrix * vec4(position,1.); vN = normalize(mat3(modelMatrix)*normal); vV = cameraPosition - p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
  fragmentShader: `uniform vec3 tint; uniform float strength; varying vec3 vN; varying vec3 vV;
    void main(){ vec3 n = normalize(vN), v = normalize(vV), r = reflect(-v,n); float rim = pow(1.-abs(dot(n,v)),3.2);
      float soft = smoothstep(.90,.965,dot(r,normalize(vec3(-.45,-.5,.75)))) * .2 + smoothstep(.975,.99,dot(r,normalize(vec3(.9,-.1,.35)))) * .12;
      gl_FragColor = vec4(mix(tint, vec3(1.), min(1., soft*2.)), (.035 + .46*rim + soft) * strength); #include <colorspace_fragment>
    }`.replace('#include', '\n#include')
});

export async function createRoom(container, { onFrame, onLost, kits = ['field/field-kit.glb'] }) {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  container.prepend(canvas);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.09, minDistance: 3, maxDistance: 22, minPolarAngle: 0.02, maxPolarAngle: 1.62, zoomSpeed: 0.7, rotateSpeed: 0.75 });

  const key = new THREE.DirectionalLight(0xffffff, 1.7);
  key.position.set(-4, -5.5, 9); key.castShadow = true; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 1, far: 22 });
  const contact = createContact(renderer);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), contact.apply(new THREE.ShadowMaterial({ opacity: 0.2 })));
  floor.receiveShadow = true; floor.layers.enable(SOLID);
  scene.add(key, key.target, floor);
  let environment = null;
  function light() {
    environment?.dispose();
    const maker = new THREE.PMREMGenerator(renderer), set = studio();
    environment = maker.fromScene(set, 0.03); scene.environment = environment.texture; maker.dispose();
    set.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  }
  light();

  const grain = hammertone(), materials = {};
  const loader = new GLTFLoader(), kit = new THREE.Group();
  try { for (const file of await Promise.all(kits.map(path => loader.loadAsync(import.meta.env.BASE_URL + path)))) kit.add(file.scene); }
  catch (error) { controls.dispose(); contact.dispose(); grain.dispose(); environment.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); throw error; }
  const glass = glassMaterial();
  kit.traverse(node => {
    if (!node.isMesh) return;
    const { name } = node.material, clear = name === 'glass' || name === 'sheet' || name === 'lens';
    materials[name] ??= name === 'glass' ? glass : contact.apply(node.material);
    if (!clear) node.layers.enable(SOLID);
    node.material = name === 'glass' ? glass : materials[name];
    node.castShadow = node.receiveShadow = !clear;
  });
  for (const name of ['enamel', 'enamel_dark', 'paint']) if (materials[name]) { materials[name].normalMap = grain; materials[name].normalScale.set(0.22, 0.22); }
  if (materials.sheet) { materials.sheet.depthWrite = false; materials.sheet.side = THREE.DoubleSide; }
  materials.glass = glass;
  const pane = glassMaterial(); pane.uniforms.strength.value = 0.2;      // over a dial the reflection must not hide the scale
  const cover = kit.getObjectByName('meter_glass'); if (cover) cover.material = pane;
  const part = name => { const node = kit.getObjectByName(name), copy = node.clone(true); copy.position.set(0, 0, 0); return copy; };

  let tier = 'high', dirty = true, frame = 0, before = 0, glide = null, visible = true, lost = false, slow = 0, settled = false, auto = true, gone = false;
  const room = { THREE, canvas, renderer, scene, camera, controls, materials, part, contact, draw, drawing: null, drawn: null, invalidate, shade, look, stand, setQuality, setTheme, setFloor, dispose, stats: { frames: 0, ms: 0, worst: 0 }, get tier() { return tier; }, set auto(value) { auto = value; } };
  function invalidate() { dirty = true; }
  function shade() { renderer.shadowMap.needsUpdate = true; dirty = true; }
  function draw() { room.drawing?.(); contact.render(scene, camera); renderer.render(scene, camera); room.drawn?.(); }
  function setFloor(z) { floor.position.z = z; shade(); }
  function setQuality(id) {
    tier = id; const q = QUALITY[id];
    key.castShadow = q.shadow > 0;
    if (q.shadow && key.shadow.mapSize.x !== q.shadow) { key.shadow.mapSize.setScalar(q.shadow); key.shadow.map?.dispose(); key.shadow.map = null; }
    resize(); shade();
  }
  function setTheme(dark) {
    scene.environmentIntensity = dark ? 0.5 : 0.82; key.intensity = dark ? 1.5 : 1.9; floor.material.opacity = dark ? 0.5 : 0.2;
    glass.uniforms.tint.value.set(dark ? '#cfe6e2' : '#5d7773'); glass.uniforms.strength.value = dark ? 0.8 : 1;
    invalidate();
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY[tier].ratio)); renderer.setSize(w, h, false);
    contact.resize(w, h, renderer.getPixelRatio(), !!QUALITY[tier].contact);
    camera.aspect = w / h; camera.updateProjectionMatrix(); invalidate();
  }
  /** Words stand on the same stage: move the middle of the picture `right` and `up` by a share of its size. */
  function stand(place) {
    const { clientWidth: w, clientHeight: h } = container;
    if (place) camera.setViewOffset(w, h, -place.right * w, place.up * h, w, h); else if (camera.view) camera.clearViewOffset();
  }
  /** Glide to a named view or to the direction of a vector. */
  function look(view, { target = [0, 0, 0], distance = 11, instant = false } = {}) {
    const d = new THREE.Vector3(...(Array.isArray(view) ? view : VIEWS[view] || VIEWS.home)).normalize();
    if (Math.abs(d.z) > 0.995) d.set(0, -0.08, Math.sign(d.z)).normalize();
    const goal = new THREE.Vector3(...target), far = distance * Math.max(1, 1.28 / camera.aspect);
    const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target).applyAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));
    const to = new THREE.Spherical().setFromVector3(d.multiplyScalar(far).applyAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));
    while (to.theta - from.theta > Math.PI) to.theta -= 2 * Math.PI;
    while (to.theta - from.theta < -Math.PI) to.theta += 2 * Math.PI;
    glide = { from, to, start: controls.target.clone(), goal, t: instant || matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0 };
    invalidate();
  }
  function moveCamera(dt) {
    if (!glide) return;
    glide.t = Math.min(1, glide.t + dt / 0.65);
    const k = glide.t * glide.t * (3 - 2 * glide.t), mix = (a, b) => a + (b - a) * k, { from, to } = glide;
    controls.target.lerpVectors(glide.start, glide.goal, k);
    camera.position.setFromSpherical(new THREE.Spherical(mix(from.radius, to.radius), mix(from.phi, to.phi), mix(from.theta, to.theta))).applyAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2).add(controls.target);
    if (glide.t === 1) glide = null;
    dirty = true;
  }
  controls.addEventListener('start', () => { glide = null; });
  controls.addEventListener('change', invalidate);
  function loop(now) {
    frame = requestAnimationFrame(loop);
    const ms = before ? now - before : 16, dt = Math.min(0.05, ms / 1000); before = now;
    if (!visible || lost) return;
    moveCamera(dt); controls.update();
    const moving = onFrame(dt);
    if (moving) dirty = true;
    if (!dirty) { slow = 0; settled = false; return; }
    dirty = false;
    draw();
    room.stats.frames++; room.stats.ms = room.stats.ms * 0.95 + ms * 0.05;
    // Step down a tier only after more than a second of frames that are really late while something moves.
    if (settled && auto && ms > 24 && ms < 2000) slow += Math.min(ms, 400); else slow = Math.max(0, slow - ms / 2);
    settled = true;
    if (slow > 1300 && tier !== 'coarse') { slow = 0; const all = Object.keys(QUALITY); setQuality(all[all.indexOf(tier) + 1]); room.onTier?.(tier); }
  }
  const sizes = new ResizeObserver(resize), sight = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; dirty = true; });
  sizes.observe(container); sight.observe(container);
  canvas.addEventListener('webglcontextlost', event => { if (gone) return; event.preventDefault(); lost = true; onLost(true); });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; environment = null; light(); shade(); onLost(false); });
  resize(); frame = requestAnimationFrame(loop);
  function dispose() {
    gone = true;                                        // the loss forced below must not ask for a restore: that would keep the page alive
    cancelAnimationFrame(frame); sizes.disconnect(); sight.disconnect(); controls.dispose();
    // three keeps one reflection table per module and hangs a listener of every renderer on it; without this each visit would stay in memory.
    scene.traverse(o => { for (const m of [o.material].flat()) if (m) renderer.properties.get(m).uniforms?.dfgLUT?.value?.dispose(); });
    for (const root of [scene, kit]) root.traverse(o => { o.geometry?.dispose(); o.dispose?.(); for (const m of [o.material].flat()) { if (!m) continue; for (const value of Object.values(m)) if (value?.isTexture) value.dispose(); m.dispose(); } });
    contact.dispose(); grain.dispose(); environment?.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
  }
  return room;
}
