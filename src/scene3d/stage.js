// Runs one 3D bench: room, labels, handles and views around a scene module. The scene reads the experiment; it never computes physics of its own.
import * as THREE from 'three';
import { createRoom, QUALITY } from '../field/stage/room.js';
import { Labels, Arrows, Scatter, Strokes } from '../field/stage/marks.js';
import { needsUpdate } from './read.js';

const M = 0.1;                                        // the drawing aids count in metres of Field (1 scene unit = 0.1 m); scenes here count in scene units
const AXIS = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
/** Lines given in scene units. */
class Lines extends Strokes { set(lines) { super.set(lines.map(line => line.map(p => [p[0] * M, p[1] * M, p[2] * M]))); } }

/** Everything a scene may use. Textures and geometries it makes are freed with the scene graph. */
function toolbox(room, tone) {
  const { contact, materials, part } = room;
  const canvasMap = (w, h) => { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return { canvas, map, c: canvas.getContext('2d') }; };
  const solid = (material, geometry) => { const mesh = new THREE.Mesh(geometry, contact.apply(material)); mesh.layers.enable(1); mesh.castShadow = mesh.receiveShadow = true; return mesh; };
  return {
    THREE, part, materials, tone, canvasMap, solid, AXIS,
    lines: (capacity, options) => new Lines(capacity, options),
    arrows: (capacity, radius = 0.05) => new Arrows(capacity, radius),
    scatter: (geometry, capacity, material) => new Scatter(geometry, capacity, material),
    /** A copy of an enamelled part in its own colour. */
    tint(node, color) { const own = contact.apply(new THREE.MeshPhysicalMaterial({ color, metalness: 0.1, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.12 })); node.traverse(o => { if (o.material === materials.paint) o.material = own; }); return node; },
    /** Graduated strip lying in the xz plane. `at(x)` turns a graduation into scene units; labels are written by the strip itself. */
    strip(length, height, { dark = false } = {}) {
      const { canvas, map, c } = canvasMap(4096, Math.round(4096 * height / length)), mesh = solid(new THREE.MeshStandardMaterial({ map, roughness: 0.6 }), new THREE.PlaneGeometry(length, height).rotateX(Math.PI / 2));
      mesh.castShadow = false; let shown = '';
      return { mesh, draw(from, to, place, { unit = 'm', zero = 0 } = {}) {
        const key = [from, to, place(from), place(to), unit].join(); if (key === shown) return; shown = key;
        const span = to - from, raw = span / 9, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(k => k * mag).find(s => s >= raw * 0.999), fine = step / (String(step / mag)[0] === '2' ? 4 : 5), px = x => (x / length + 0.5) * canvas.width, h = canvas.height;
        c.fillStyle = dark ? '#1c2221' : '#f1efe6'; c.fillRect(0, 0, canvas.width, h); c.fillStyle = dark ? '#eef1ee' : '#16201e'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `600 ${h * 0.66}px Archivo, sans-serif`;
        for (let i = Math.ceil((from - zero) / fine - 1e-6); i * fine + zero <= to + 1e-9; i++) {
          const value = i * fine, x = px(place(value + zero)), major = Math.abs(value / step - Math.round(value / step)) < 1e-6; if (x < 4 || x > canvas.width - 4) continue;
          c.fillRect(x - (major ? 2.5 : 1.5), 0, major ? 5 : 3, h * (major ? 0.26 : 0.16));
          if (major) { const last = value + step + zero > to + 1e-9, text = Number(value.toFixed(6)).toLocaleString('vi-VN').replace(/\./g, '\u00a0') + (last ? ` ${unit}` : ''), w = c.measureText(text).width / 2; c.fillText(text, Math.max(w + 6, Math.min(canvas.width - w - 6, x)), h * 0.9); }
        }
        map.needsUpdate = true;
      } };
    },
    /** Coil spring between two x positions; the same wire is stretched, so its thickness stays. */
    spring(coils = 16, radius = 0.2, wire = 0.028) {
      const along = coils * 18, around = 7, geometry = new THREE.BufferGeometry(), position = new THREE.BufferAttribute(new Float32Array((along + 1) * around * 3), 3).setUsage(THREE.DynamicDrawUsage), normal = new THREE.BufferAttribute(new Float32Array(position.array.length), 3).setUsage(THREE.DynamicDrawUsage), index = [];
      for (let i = 0; i < along; i++) for (let j = 0; j < around; j++) { const a = i * around + j, b = i * around + (j + 1) % around; index.push(a, a + around, b, b, a + around, b + around); }
      geometry.setAttribute('position', position); geometry.setAttribute('normal', normal); geometry.setIndex(index);
      const mesh = solid(materials.steel || new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.25, color: '#a9adb0' }), geometry); mesh.frustumCulled = false;
      const ring = Array.from({ length: around }, (_, j) => [Math.cos(j / around * 2 * Math.PI), Math.sin(j / around * 2 * Math.PI)]);
      let shown = null;
      mesh.stretch = length => {
        if (shown === length) return; shown = length;
        const lead = Math.min(0.18, length * 0.12), pitch = (length - 2 * lead) / (2 * Math.PI * coils), slope = 1 / Math.hypot(radius, pitch);
        for (let i = 0, k = 0; i <= along; i++) {
          const u = i / along, a = u * coils * 2 * Math.PI, grow = Math.min(1, Math.min(u, 1 - u) * coils * 1.6), r = radius * grow, x = lead + (length - 2 * lead) * u, end = i === 0 ? -lead : i === along ? lead : 0, cos = Math.cos(a), sin = Math.sin(a);
          for (const [p, q] of ring) {            // p along the radius, q along the binormal of the helix
            const nx = q * radius * slope, t = -q * pitch * slope, ny = p * cos - t * sin, nz = p * sin + t * cos;
            position.array[k] = x + end + nx * wire; position.array[k + 1] = r * cos + ny * wire; position.array[k + 2] = r * sin + nz * wire;
            normal.array[k++] = nx; normal.array[k++] = ny; normal.array[k++] = nz;
          }
        }
        position.needsUpdate = normal.needsUpdate = true;
      };
      mesh.stretch(3);
      return mesh;
    }
  };
}

export async function createStage(container, entry, source, { onLost, onTier, onTouch, onView, aside, view: own, only, clear = [] } = {}) {
  const layer = document.createElement('div'); layer.className = 'field-labels'; layer.setAttribute('aria-hidden', 'true'); container.append(layer);
  const tone = {}; for (const key of ['force', 'friction', 'velocity', 'field', 'primary', 'ink', 'muted', 'ghost', 'ray', 'needle', 'positive', 'negative', 'amber']) tone[key] = new THREE.Color();
  const labels = new Labels(layer), ring = kind => { const node = document.createElement('i'); node.className = `field-ring ${kind}`; node.hidden = true; node.innerHTML = '<b></b>'; layer.append(node); return node; }, hoverRing = ring('is-hover'), cueRing = ring('is-cue'); cueRing.firstChild.textContent = 'Kéo';
  let covered = [], scene = null, shown = null, hover = null, grab = null, active = null, touched = false, disposed = false, dark = false, quiet = false, seen = '';
  const make = await entry.scene();
  const room = await createRoom(container, { kits: entry.kits, onLost, onFrame });
  if (!container.isConnected) { room.dispose(); return null; }
  room.onTier = onTier;
  const { canvas, camera, controls } = room;
  controls.enablePan = false; controls.enableZoom = false; controls.maxPolarAngle = 1.6; canvas.style.touchAction = 'pan-y';   // the page keeps its own scrolling
  try { scene = make(toolbox(room, tone), source); room.scene.add(scene.group); theme(); look('home', true); } catch (error) { room.dispose(); layer.remove(); throw error; }

  function theme() {
    const css = getComputedStyle(container), get = name => css.getPropertyValue(name).trim(); dark = document.body.dataset.theme === 'dark' || container.closest('[data-light]')?.dataset.light === 'dark';   // a sheet of coloured paper brings its own light
    const pick = { force: get('--pve-force'), friction: get('--pve-friction'), velocity: get('--pve-velocity'), field: get('--pve-field'), primary: get('--primary'), ink: get('--ink'), muted: get('--muted'), ghost: dark ? '#8d9a96' : '#87928f', ray: get('--pve-ray'), needle: get('--needle'), positive: get('--pve-positive'), negative: get('--pve-negative'), amber: get('--amber') };
    for (const [key, value] of Object.entries(pick)) tone[key].set(value);
    room.setTheme(dark); room.setFloor(scene.floor); scene.theme?.(dark); shown = null; room.invalidate();
  }
  function look(name, instant = false) {
    const view = name === 'home' && own ? { ...scene.views.home, ...own } : scene.views[name] || scene.views.home, narrow = camera.aspect < 1.25 && view.narrow ? { ...view, ...view.narrow } : view;
    // The distance of a view is meant for a stage 2.1 times as wide as high; the room itself steps back below 1.28.
    const beside = aside?.();   // the home page writes on the stage: the bench stands beside the words, in `room` of the width, its middle `right` and `up` of the centre
    room.stand(beside);
    room.look(narrow.toward, { target: narrow.target, distance: narrow.distance * Math.max(1, beside ? 2.1 / (camera.aspect * beside.room) : Math.min(2.1, narrow.wide || 2.1) / Math.max(1.28, camera.aspect)), instant });
    seen = name; onView?.(name);
  }
  function onFrame() {
    if (!scene || disposed) return false;
    const now = source.read(); if (!now) return false;
    if (!needsUpdate(shown, now)) return false;
    shown = now; scene.update(now); room.shade(); return true;
  }
  room.drawing = () => scene?.face?.(camera);
  room.drawn = () => { if (!scene || !shown) return; scene.label?.((id, at, html, kind, shift) => { if (!only || only.test(id)) labels.set(id, quiet ? null : at, html, kind, shift); }); const ring = !touched && !quiet && handles().find(h => h.cue), at = ring && screen(ring.at); rings(labels.render(camera, container.clientWidth, container.clientHeight, at ? [...covered, { x: at[0], y: at[1], w: 48, h: 48, soft: true }] : covered)); };

  /* ── Direct manipulation: every handle slides along a line or over a plane ── */
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), point = new THREE.Vector3(), v = p => new THREE.Vector3(...p);
  const screen = at => { point.set(...at).project(camera); return [(point.x + 1) / 2 * container.clientWidth, (1 - point.y) / 2 * container.clientHeight, point.z]; };
  const handles = () => scene && shown ? scene.handles() : [];
  function rings(taken) {
    const all = handles(), hot = grab ? all.find(h => h.id === grab.id) : all.find(h => h.id === hover), cue = !touched && !quiet && all.find(h => h.cue) || null;
    const pin = (node, h) => { node.hidden = !h; if (h) { const [x, y, z] = screen(h.at); node.hidden = z > 1 || x < 0 || y < 0 || x > container.clientWidth || y > container.clientHeight || node === cueRing && covered.some(t => Math.abs(x - t.x) < t.w / 2 && Math.abs(y - t.y) < t.h / 2); node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; } };
    pin(hoverRing, hot); pin(cueRing, cue && cue !== hot ? cue : null); hoverRing.classList.toggle('is-held', !!grab);
    if (hot && hoverRing.firstChild.innerHTML !== hot.name) hoverRing.firstChild.innerHTML = hot.name;
    for (const [node, h] of [[hoverRing, hot], [cueRing, cue]]) if (!node.hidden && h) tag(node, screen(h.at), taken);
  }
  /** The word beside a ring stands where it covers the least. */
  function tag(node, [x, y], taken) {
    const chip = node.firstChild, w = chip.offsetWidth, h = chip.offsetHeight; let best = null;
    for (const [cx, cy] of [[-26 - w / 2, -26], [26 + w / 2, -26], [-26 - w / 2, 26], [26 + w / 2, 26], [0, -30 - h / 2], [0, 30 + h / 2], [-32 - w / 2, 0], [32 + w / 2, 0]]) {
      const px = x + cx, py = y + cy, off = Math.max(0, w / 2 + 2 - px, px + w / 2 + 2 - container.clientWidth, h / 2 + 2 - py, py + h / 2 + 2 - container.clientHeight) * 200;
      const cost = off + taken.reduce((sum, t) => sum + Math.max(0, (w + t.w) / 2 - Math.abs(px - t.x)) * Math.max(0, (h + t.h) / 2 - Math.abs(py - t.y)), 0);
      if (!best || cost < best.cost - 1) best = { cost, cx, cy };
    }
    chip.style.transform = `translate(${(best.cx - w / 2).toFixed(0)}px, ${(best.cy - h / 2).toFixed(0)}px)`;
  }
  function nearest(event) {
    const box = canvas.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top; let best = null, least = Infinity;
    for (const h of handles()) { const [sx, sy, z] = screen(h.at), d = Math.hypot(sx - x, sy - y), reach = (h.reach || 26) * (event.pointerType === 'touch' || event.touches ? 1.5 : 1); if (z < 1 && d < reach && d < least) { least = d; best = h; } }
    return best;
  }
  /** Where the pointer's line of sight meets what the handle moves on. */
  function meet(event, h) {
    const box = canvas.getBoundingClientRect(); pointer.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2); ray.setFromCamera(pointer, camera);
    const at = v(h.at);
    if (h.plane) return ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(v(h.plane), at), new THREE.Vector3());
    const d = v(h.axis).normalize(), w = at.clone().sub(ray.ray.origin), k = d.dot(ray.ray.direction), low = 1 - k * k;
    return low < 1e-3 ? null : at.addScaledVector(d, (k * w.dot(ray.ray.direction) - w.dot(d)) / low);
  }
  const touch = () => { if (!touched) { touched = true; onTouch?.(); room.invalidate(); } };
  function down(event) {
    if (event.button || event.target !== canvas) return;
    canvas.classList.add('by-pointer'); const h = nearest(event); if (!h) return;
    event.stopImmediatePropagation(); event.preventDefault(); canvas.focus({ preventScroll: true }); canvas.setPointerCapture(event.pointerId);
    const on = meet(event, h); if (!on) return;
    grab = { ...h, offset: v(h.at).sub(on) }; active = h.id; canvas.classList.add('is-grabbing'); h.start?.(); touch(); room.invalidate();
  }
  function move(event) {
    if (!grab) { if (event.target !== canvas) return; const h = !event.buttons && nearest(event), id = h ? h.id : null; canvas.classList.toggle('can-grab', !!h); if (id !== hover) { hover = id; room.invalidate(); } return; }
    event.stopImmediatePropagation(); const on = meet(event, grab); if (on) grab.drag(on.add(grab.offset).toArray());
  }
  function up(event) { if (!grab) return; grab.end?.(); grab = null; if (event?.pointerType === 'touch') hover = null; canvas.classList.remove('is-grabbing'); room.invalidate(); }
  container.addEventListener('pointerdown', down, true); container.addEventListener('pointermove', move, true);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, up);
  canvas.addEventListener('pointerleave', () => { if (!grab && hover) { hover = null; canvas.classList.remove('can-grab'); room.invalidate(); } });
  canvas.addEventListener('touchstart', event => { if (event.touches.length === 1 && nearest(event.touches[0])) event.preventDefault(); }, { passive: false });
  canvas.addEventListener('wheel', event => { if (!controls.enableZoom && event.ctrlKey) { event.preventDefault(); zoom(event.deltaY < 0 ? 0.9 : 1.1); } }, { passive: false });
  controls.addEventListener('start', () => { seen = ''; onView?.(''); });
  canvas.tabIndex = 0; canvas.setAttribute('role', 'group');
  canvas.addEventListener('keydown', event => {
    canvas.classList.remove('by-pointer');
    if (event.key === ' ' && source.timed) { event.preventDefault(); touch(); source.play(); return; }
    const sign = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key], all = handles().filter(h => h.step); if (!sign || !all.length) return;
    event.preventDefault(); event.stopPropagation(); const h = all.find(x => x.id === active) || all[0]; hover = h.id; touch(); h.step(sign * (event.shiftKey ? 5 : 1)); room.invalidate();
  });
  function zoom(k) { const d = camera.position.clone().sub(controls.target); camera.position.copy(controls.target).add(d.multiplyScalar(Math.max(4 / d.length(), Math.min(20 / d.length(), k)))); room.invalidate(); }

  const watch = new MutationObserver(theme); watch.observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
  const sized = new ResizeObserver(() => { if (seen) look(seen, true); }); sized.observe(container);
  // The readings and the situation buttons lie over the picture: labels keep clear of them.
  function cover() {
    const box = container.getBoundingClientRect();
    covered = [...container.parentElement.querySelectorAll('.s3-read, .s3-picks button'), ...clear].map(n => n.getBoundingClientRect()).filter(r => r.width && r.top < box.bottom && r.bottom > box.top).map(r => ({ x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, w: r.width, h: r.height })); room.invalidate();
  }
  const covers = new ResizeObserver(cover); for (const node of [container, ...container.parentElement.querySelectorAll('.s3-read, .s3-picks'), ...clear]) covers.observe(node);
  document.fonts?.ready.then(() => { if (!disposed) { scene.fonts?.(); shown = null; room.invalidate(); } });
  return {
    room, scene, look, zoom, touch, screen, handles, QUALITY,
    views: Object.entries(scene.views).map(([id, view]) => [id, view.label]),
    readings: () => shown ? scene.readings?.() || [] : [],
    full(on) { controls.enableZoom = on; canvas.style.touchAction = on ? 'none' : 'pan-y'; },
    quiet(on) { quiet = on; room.invalidate(); },
    refresh() { shown = null; room.invalidate(); },
    dispose() { if (disposed) return; disposed = true; container.removeEventListener('pointerdown', down, true); container.removeEventListener('pointermove', move, true); watch.disconnect(); sized.disconnect(); covers.disconnect(); scene.dispose?.(); room.dispose(); layer.remove(); }
  };
}
