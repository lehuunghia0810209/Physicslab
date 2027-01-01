// The stage of PhysicsLab Field: one room, one instrument base, three chambers. Reads the lab state and reports gestures back.
import * as THREE from 'three';
import { createRoom, QUALITY } from './room.js';
import { electricChamber, magneticChamber, particleChamber } from './chambers.js';
import { Labels, Strokes, PLANES, toScene, UNIT } from './marks.js';
import { angles, LIMITS } from '../state.js';
import { cm } from '../read.js';

const SERIES = [1, 2, 5, 10, 20, 50, 100, 200, 500];
const METER = { E: [[1e3, 'kV/m'], [1, 'V/m']], B: [[1, 'T'], [1e-3, 'mT'], [1e-6, 'µT']], K: [[1.602176634e-16, 'keV'], [1.602176634e-19, 'eV']] };
/** Smallest full scale of the dial that holds the value: 1, 2, 5, … in a fitting unit. */
export function dialRange(kind, value) {
  const scales = METER[kind];
  for (const [k, unit] of [...scales].reverse()) for (const top of SERIES) if (value <= top * k * 1.0001) return { top, unit, k };
  return { top: 500, unit: scales[0][1], k: scales[0][0] };
}
function deckGrid() {
  const canvas = document.createElement('canvas'), n = canvas.width = canvas.height = 2048, c = canvas.getContext('2d'), px = n / 44;
  c.strokeStyle = c.fillStyle = '#e8edeb';
  for (let i = 2; i <= 42; i++) {
    const five = (i - 22) % 5 === 0; c.globalAlpha = i === 22 ? 0.8 : five ? 0.46 : 0.15; c.lineWidth = five ? 2.4 : 1.4;
    c.beginPath(); c.moveTo(i * px, 2 * px); c.lineTo(i * px, 42 * px); c.moveTo(2 * px, i * px); c.lineTo(42 * px, i * px); c.stroke();
  }
  c.globalAlpha = 0.8; c.font = `500 ${px * 0.9}px Archivo, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = -20; i <= 20; i += 10) { c.fillText(String(i).replace('-', '−'), (i + 22) * px, 43 * px); if (i > -20) c.fillText(String(i).replace('-', '−'), px, (22 - i) * px); }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.position.z = 0.004; return mesh;
}
function dial() {
  const canvas = document.createElement('canvas'); canvas.width = 1216; canvas.height = 592;
  const c = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const px = x => (x + 0.76) / 1.52 * 1216, py = y => (0.37 - y) / 0.74 * 592, at = (r, a) => [px(r * Math.sin(a)), py(-0.27 + r * Math.cos(a))], most = 0.96;
  let shown = '';
  return { map, most, draw(name, top, unit) {
    const key = name + top + unit; if (key === shown) return; shown = key;
    c.fillStyle = '#f3f1e9'; c.fillRect(0, 0, 1216, 592); c.strokeStyle = c.fillStyle = '#16201e'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 9; c.beginPath(); for (let i = 0; i <= 60; i++) c.lineTo(...at(0.5, (i / 30 - 1) * most)); c.stroke();
    for (let i = 0; i <= 50; i++) { const a = (i / 25 - 1) * most, major = i % 10 === 0, r = major ? 0.565 : i % 5 === 0 ? 0.54 : 0.525; c.lineWidth = major ? 13 : 7; c.beginPath(); c.moveTo(...at(0.5, a)); c.lineTo(...at(r, a)); c.stroke(); if (major) { c.font = `700 ${top >= 100 ? 60 : 82}px Archivo, sans-serif`; c.fillText(String(+(top * i / 50).toFixed(2)).replace('.', ','), ...at(0.415, a)); } }
    c.font = 'italic 700 124px "STIX Two Text", serif'; c.fillText(name, px(-0.56), py(-0.25)); c.font = '700 78px Archivo, sans-serif'; c.fillText(unit, px(0.52), py(-0.26));
    map.needsUpdate = true;
  } };
}

const NAMES = { probe: 'Đầu dò', launcher: 'Ống phóng', v0: '<var>v</var>₀: kéo để đổi hướng', B: '<var>B</var>: kéo để đổi hướng', E: '<var>E</var>: kéo để đổi hướng' };
export async function createStage(container, lab, { onLost, onTier, onSelect, onView, aside, view: own, only } = {}) {
  const layer = document.createElement('div'); layer.className = 'field-labels'; layer.setAttribute('aria-hidden', 'true'); container.append(layer);
  const lift = document.createElement('button'); lift.type = 'button'; lift.className = 'field-lift'; lift.tabIndex = -1; lift.textContent = '⤢'; lift.hidden = true; container.append(lift);
  const tone = {}; for (const key of ['electric', 'magnetic', 'force', 'velocity', 'positive', 'negative', 'part', 'muted', 'ink', 'ghost', 'current']) tone[key] = new THREE.Color();
  const labels = new Labels(layer), ring = (kind, text = '') => { const node = document.createElement('i'); node.className = `field-ring ${kind}`; node.hidden = true; node.innerHTML = `<b>${text}</b>`; layer.append(node); return node; }, hoverRing = ring('is-hover'), cueRing = ring('is-cue', 'Kéo');
  const shownLabels = { set: (id, at, ...rest) => { if (!only || only.test(id)) labels.set(id, at, ...rest); }, drop: (...x) => labels.drop(...x) };
  let view = null, grab = null, hover = null, reading = -1, shownAngle = 0, disposed = false;
  const room = await createRoom(container, { onLost, onFrame });
  if (container.isConnected === false) { room.dispose(); return null; }
  room.sliceSize = () => QUALITY[room.tier].slice; room.onTier = tier => { lab.change('layers', {}); onTier?.(tier); };
  const { scene, canvas, camera, controls } = room;
  const base = room.part('base'), posts = room.part('posts'), grid = deckGrid(), meter = room.part('meter'), face = dial(), needle = meter.getObjectByName('meter_needle');
  meter.getObjectByName('meter_face').material = room.contact.apply(new THREE.MeshStandardMaterial({ map: face.map, roughness: 0.55 }));
  const rule = new Strokes(3, { width: 2, through: 0.55 });
  scene.add(base, posts, grid, meter, rule.mesh);
  const chambers = { electric: electricChamber(room, lab, tone), magnetic: magneticChamber(room, lab, tone), particle: particleChamber(room, lab, tone) };
  for (const c of Object.values(chambers)) { c.group.visible = false; scene.add(c.group); }

  function theme() {
    const css = getComputedStyle(container), get = name => css.getPropertyValue(name).trim(), dark = document.body.dataset.theme === 'dark' || container.closest('[data-light]')?.dataset.light === 'dark';
    const pick = { electric: get('--primary'), magnetic: get('--pve-field'), force: get('--pve-force'), velocity: get('--pve-velocity'), positive: dark ? '#e8604f' : get('--pve-positive'), negative: dark ? '#5f9bf0' : get('--pve-negative'), part: dark ? '#9db8b2' : '#6f8f88', muted: dark ? '#8d9a96' : '#7b8784', ink: get('--ink'), ghost: dark ? '#9aa6a2' : '#7d8886', current: dark ? '#ffd36e' : '#b77d05' };
    for (const [key, value] of Object.entries(pick)) tone[key].set(value);
    room.setTheme(dark);
    for (const c of Object.values(chambers)) c.theme();
    rule.color(tone.ink);
  }
  function enter(instant) {
    for (const [id, c] of Object.entries(chambers)) c.group.visible = id === lab.state.chamber;
    view = chambers[lab.state.chamber]; labels.drop('');
    base.position.z = posts.position.z = view.deck; grid.position.z = view.deck + 0.004; posts.visible = view.posts; grid.visible = view.grid;
    meter.position.set(3.74, -1.5, view.deck - 0.58); meter.rotation.z = -0.26;
    room.setFloor(view.deck - 0.62); reading = -1;
    look(lab.state.view || 'home', instant);
  }
  function look(name, instant = false) {
    const { chamber, mode } = lab.state, particle = chamber === 'particle', narrow = camera.aspect < 0.95, near = mode === 'present' ? particle ? 0.9 : 0.86 : narrow ? 0.92 : 1, spot = view.focus(name);
    meter.visible = !narrow; for (const lead of view.leads || []) lead.visible = !narrow;                            // on a phone the number beside the probe is enough and the bench gets the room
    const beside = aside?.(); room.stand(beside);
    if (own && name === 'home') { const { toward, target, distance } = beside ? own : { ...own, ...own.narrow }; room.look(toward, { target, distance: distance * Math.max(1, beside ? 2.1 / (camera.aspect * beside.room) : 1), instant }); }
    else if (spot) {
      // projected, the readings stand at the left: a head-on view keeps the chamber clear of them
      const [x, y] = spot.toward, clear = mode === 'present' && particle && !narrow ? 0.36 / (Math.hypot(x, y) || 1) : 0;
      room.look(spot.toward, { ...spot, target: [spot.target[0] + y * clear, spot.target[1] - x * clear, spot.target[2]], instant });
    }
    else room.look(name, { target: near < 1 ? [narrow ? 0 : 0.2, 0, particle ? -0.35 : -0.25] : [particle ? 0.72 : 0.66, 0, particle ? -0.5 : -0.3], distance: (particle ? 12.2 : 11) * near, instant });
    onView?.(name);
  }
  function sync(what) {
    if (disposed) return;
    if (what === 'open') enter(false);
    if (what === 'mode') look(lab.state.view || 'home');
    if (what === 'mode' || what === 'selected') return room.invalidate();
    view.sync(what === 'open' ? 'all' : what);
    if (what !== 'run') room.shade();
    room.invalidate();
  }
  function onFrame(dt) {
    if (!view) return false;
    const moving = lab.tick(dt);
    if (moving) view.frame();
    const { value, name, kind } = view.meter(), range = dialRange(kind, value), goal = Math.min(1.04, value / (range.top * range.k));
    if (reading < 0) shownAngle = 0;
    face.draw(name, range.top, range.unit);
    reading = goal; const gap = goal - shownAngle;                 // the needle has inertia, the number beside it does not
    shownAngle += Math.abs(gap) < 0.001 ? gap : gap * Math.min(1, dt * 11);
    needle.rotation.z = -(shownAngle * 2 - 1) * face.most;
    return moving || Math.abs(gap) > 0.001;
  }
  /** Dimension line between two points of the bench, with a short bar at each end. */
  function measure() {
    const r = lab.measuring() && view.ruler(), far = r && Math.hypot(...r.to.map((x, i) => x - r.from[i]));
    if (!r || far < 0.004) { rule.done(0); labels.set('rule', null); return; }
    const d = new THREE.Vector3(...r.to).sub(new THREE.Vector3(...r.from)).normalize(), side = camera.getWorldDirection(new THREE.Vector3()).cross(d).normalize().multiplyScalar(0.0045).toArray();
    rule.write(0, r.from, r.to); [r.from, r.to].forEach((p, i) => rule.write(i + 1, p.map((x, k) => x - side[k]), p.map((x, k) => x + side[k]))); rule.done(3);
    labels.set('rule', toScene(r.from.map((x, i) => (x + r.to[i]) / 2)), r.text || `${cm(far)} cm`, 'rule', [0, -14]);
  }
  /** One ring on what the pointer can take or holds, one on what to take first. Both mark places; neither is part of the apparatus. */
  function rings() {
    const all = view.handles(), held = grab && all.find(h => h.id === grab.id), hot = held || all.find(h => h.id === hover), cue = !grab && lab.cue && all.find(h => lab.cue === 'charge' ? h.id !== 'probe' && !h.pivot : h.id === lab.cue);
    const pin = (node, h) => { node.hidden = !h; if (h) { const [x, y, z] = screen(h.at); node.hidden = z > 1; node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; } };
    pin(hoverRing, hot); pin(cueRing, cue && cue !== hot ? cue : null); hoverRing.classList.toggle('is-held', !!held);
    if (hot) { const text = held && !held.pivot ? `${'xyz'.split('').map((axis, i) => `${axis} ${cm(hot.at[i])}`).join('&ensp;')} cm` : NAMES[hot.id] || 'Điện tích'; if (hoverRing.firstChild.innerHTML !== text) hoverRing.firstChild.innerHTML = text; }
  }
  room.drawing = () => { if (view) { view.face?.(camera); measure(); } };
  room.drawn = () => { if (view) { view.label(shownLabels); rings(); labels.render(camera, container.clientWidth, container.clientHeight); pinLift(); } };

  /* ── Direct manipulation ── */
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3(), point = new THREE.Vector3();
  const aimRay = event => { const r = canvas.getBoundingClientRect(); pointer.set((event.clientX - r.left) / r.width * 2 - 1, 1 - (event.clientY - r.top) / r.height * 2); ray.setFromCamera(pointer, camera); };
  const screen = at => { point.set(...toScene(at)).project(camera); return [(point.x + 1) / 2 * container.clientWidth, (1 - point.y) / 2 * container.clientHeight, point.z]; };
  function nearest(event) {
    const r = canvas.getBoundingClientRect(), x = event.clientX - r.left, y = event.clientY - r.top, reach = event.pointerType === 'touch' ? 38 : 26;
    let best = null, least = reach;
    for (const h of view.handles()) { const [sx, sy, z] = screen(h.at), d = Math.hypot(sx - x, sy - y); if (z < 1 && d < least) { least = d; best = h; } }
    return best;
  }
  function limited(p) { const limit = LIMITS[lab.state.chamber]; if (limit) { p = p.map((x, i) => Math.max(-limit[i], Math.min(limit[i], x))); p[2] = Math.max(p[2], -0.118); } return p.map(x => Math.round(x * 1000) / 1000); }
  function down(event) {
    if (event.button) return;
    const h = nearest(event);
    if (!h) { if (lab.state.selected && event.target === canvas) select(null); return; }
    event.stopImmediatePropagation(); event.preventDefault(); canvas.classList.add('by-pointer'); canvas.focus({ preventScroll: true }); canvas.setPointerCapture(event.pointerId);
    select(h.pivot ? null : h.id);
    aimRay(event);
    if (h.pivot) grab = { ...h, reach: new THREE.Vector3(...toScene(h.at)).distanceTo(new THREE.Vector3(...toScene(h.pivot))) };
    else {
      // Move in the measuring plane; when that plane is seen edge-on, in the axis plane that faces the viewer best.
      const facing = camera.getWorldDirection(new THREE.Vector3()).toArray().map(Math.abs); let axis = PLANES[view.normal()].n;
      if (facing[axis] < 0.28) axis = facing.indexOf(Math.max(...facing));
      const n = [0, 0, 0]; n[axis] = 1; plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(...n), new THREE.Vector3(...toScene(h.at)));
      ray.ray.intersectPlane(plane, hit); grab = { ...h, offset: new THREE.Vector3(...toScene(h.at)).sub(hit) };
    }
    canvas.classList.add('is-grabbing'); room.invalidate();
  }
  function move(event) {
    if (!grab) { const near = !event.buttons && nearest(event), id = near ? near.id : null; canvas.classList.toggle('can-grab', !!near); if (id !== hover) { hover = id; room.invalidate(); } return; }
    event.stopImmediatePropagation(); aimRay(event);
    if (grab.pivot) {
      // The tip slides over a sphere about its foot; outside the outline it follows the edge.
      const centre = new THREE.Vector3(...toScene(grab.pivot)), ball = new THREE.Sphere(centre, grab.reach), on = ray.ray.intersectSphere(ball, hit) || ray.ray.closestPointToPoint(centre, hit);
      const d = on.sub(centre).normalize().multiplyScalar(grab.back ? -1 : 1).toArray(), a = angles(d);
      for (const k of ['az', 'el']) { const near = Math.round(a[k] / 15) * 15; a[k] = Math.abs(a[k] - near) < 4 ? near : Math.round(a[k]); }
      view.turnTo(grab.id, a);
    } else if (ray.ray.intersectPlane(plane, hit)) view.move(grab.id, limited(hit.add(grab.offset).toArray().map(x => x / UNIT)));
  }
  function up(event) { if (grab && event?.pointerType === 'touch') hover = null; grab = null; canvas.classList.remove('is-grabbing'); room.invalidate(); }
  canvas.addEventListener('pointerleave', () => { if (!grab && hover) { hover = null; canvas.classList.remove('can-grab'); room.invalidate(); } });
  canvas.addEventListener('lostpointercapture', up);
  controls.addEventListener('start', () => onView?.(null));
  canvas.tabIndex = 0;
  const parent = container;                            // capture phase: a hit on an object never reaches the camera controls
  parent.addEventListener('pointerdown', e => e.target === canvas && down(e), true); parent.addEventListener('pointermove', e => e.target === canvas && move(e), true);
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, up);

  function select(id) { if (lab.state.selected === id) return; lab.change('selected', id); onSelect?.(id); }
  const selected = () => view.handles().find(h => h.id === lab.state.selected && !h.pivot);
  /** The round handle beside the selected object moves it along the direction the plane drag cannot reach. */
  function pinLift() {
    const h = selected(); lift.hidden = !h; if (!h) return;
    const [x, y] = screen(h.at); lift.style.transform = `translate(${Math.round(x + 26)}px, ${Math.round(y - 22)}px)`;
    lift.title = PLANES[view.normal()].n === 2 ? 'Kéo lên xuống để đổi độ cao' : 'Kéo lên xuống để đưa ra xa hoặc lại gần';
  }
  let lifting = null;
  lift.addEventListener('pointerdown', event => { const h = selected(); if (!h) return; lift.setPointerCapture(event.pointerId); lifting = { y: event.clientY, at: [...h.at], id: h.id }; event.preventDefault(); });
  lift.addEventListener('pointermove', event => { if (!lifting) return; const p = [...lifting.at]; p[PLANES[view.normal()].n] += (lifting.y - event.clientY) * 0.0006; view.move(lifting.id, limited(p)); });
  for (const type of ['pointerup', 'pointercancel']) lift.addEventListener(type, () => { lifting = null; });
  canvas.addEventListener('blur', () => canvas.classList.remove('by-pointer'));
  canvas.addEventListener('keydown', event => {
    canvas.classList.remove('by-pointer');                                       // the focus frame is for the keyboard only
    const step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowDown: [2, -1], ArrowUp: [2, 1], PageUp: [1, 1], PageDown: [1, -1] }[event.key];
    if (!step) return;
    const h = selected() || view.handles().find(x => !x.pivot); if (!h) return;
    event.preventDefault(); event.stopPropagation(); select(h.id);
    const p = [...h.at]; p[step[0]] += step[1] * (event.shiftKey ? 0.002 : 0.01); view.move(h.id, limited(p));
  });

  const sized = aside && new ResizeObserver(() => look(lab.state.view || 'home', true)); sized?.observe(container);
  const stop = lab.subscribe(sync), watch = new MutationObserver(() => { theme(); sync('layers'); });
  watch.observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
  try { theme(); enter(true); sync('all'); } catch (error) { disposed = true; stop(); watch.disconnect(); room.dispose(); throw error; }   // never leave a half-built room drawing
  document.fonts?.ready.then(() => { if (!disposed) { grid.material.map.dispose(); const fresh = deckGrid(); grid.material.map = fresh.material.map; room.invalidate(); } });
  return {
    room, look, screen, handles: () => view.handles(), invalidate: room.invalidate,
    dispose() { disposed = true; stop(); sized?.disconnect(); watch.disconnect(); room.dispose(); layer.remove(); lift.remove(); }
  };
}
