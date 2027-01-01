// The three chambers. Each one turns the shared state into apparatus positions and overlays; field values come from src/core/field.
import * as THREE from 'three';
import { electricField, electricPotential, magneticField } from '../../core/field/sources.js';
import { electricLines, magneticLines, traceLine } from '../../core/field/lines.js';
import { SOLID } from './contact.js';
import { length, cross } from '../../core/field/particle.js';
import { inChamber, direction, rangeOf, BULB, PLATE_HALF, flightSetup, particleOf } from '../state.js';
import { Strokes, Arrows, Scatter, SliceMap, PLANES, planePoint, coneGeometry, needleGeometry, lineHeads, toScene, UNIT } from './marks.js';
import { read, cm } from '../read.js';

const DECK = -1.5;                                   // deck height of the open chambers, scene units
const clampTo = (x, low, high) => Math.max(low, Math.min(high, x));
const q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0);
const aim = (object, from, d) => object.quaternion.copy(q.setFromUnitVectors(from, new THREE.Vector3(...d).normalize()));
/** Arrow length grows with the square root, so a field four times as strong is twice as long and weak places stay visible. */
const root = (value, reference, unit = 0.35, most = 1.25) => Math.min(most, unit * Math.sqrt(value / reference));

function stand(room, height, kind = 'support') {    // a support whose stem reaches from the deck to the object
  const node = room.part(kind), stem = node.children.find(o => o.name.startsWith('stem')), collar = node.getObjectByName('collar');
  return { node, set(x, y, z) { node.position.set(x, y, DECK); const h = Math.max(0.02, z - DECK - height); stem.scale.z = h; if (collar) collar.position.z = Math.max(0.16, h - 0.06); } };
}
function probeOf(room) {
  const node = new THREE.Group(), head = room.part('probe'), leg = stand(room, 0.32); node.add(head, leg.node);
  const leads = [0, 1].map(() => { const lead = new THREE.Mesh(new THREE.BufferGeometry(), room.materials.rubber); lead.castShadow = lead.receiveShadow = true; lead.layers.enable(SOLID); node.add(lead); return lead; });
  return {
    node, leads,
    set(p) {
      const s = toScene(p), away = Math.sign(s[1] + 0.3) || 1; head.position.set(...s); leg.set(...s);
      // One cable along the deck, over its edge and up to the two input terminals of the meter.
      leads.forEach((lead, i) => {
        const d = i ? 0.016 : -0.016, path = [[s[0] + 0.15, s[1] + d, DECK + 0.02], [Math.min(2.1, s[0] + 0.6), s[1] * 0.75 + d + 0.1 * away, DECK + 0.02], [2.45, -0.75 + d, DECK + 0.03], [2.75, -0.82 + d, DECK - 0.2], [2.95, -0.88 + d, DECK - 0.45], [3.13 + i * 0.12, -1.0, DECK + 0.3], [3.262 + i * 0.25, -1.205 - i * 0.08, DECK + 0.62]];
        lead.geometry.dispose(); lead.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map(x => new THREE.Vector3(...x)), false, 'centripetal'), 56, 0.016, 7);
      });
    }
  };
}
/** Where to stand for the views that depend on what is on the bench: direction, target and distance in scene units. */
function benchView(name, ruler, slice) {
  if (name === 'probe') { const { from, to } = ruler(); return { toward: [0.22, -1, 0.24], target: toScene(from.map((x, i) => (x + to[i]) / 2)), distance: Math.max(5.4, 3.4 * length(from.map((x, i) => (x - to[i]) * UNIT))) }; }
  if (name === 'slice') return { toward: { xz: [0.1, -1, 0.08], xy: [0, -0.3, 1], yz: [1, -0.14, 0.1] }[slice.plane], target: [0, 0, -0.1], distance: 9.4 };
  return null;
}
/** Woven electrode: fine wires, so the track between the discs stays in sight. */
function gauze() {
  const canvas = document.createElement('canvas'), n = canvas.width = canvas.height = 1024, c = canvas.getContext('2d'), gap = n / 64;
  c.fillStyle = '#2a2a2a'; c.fillRect(0, 0, n, n); c.fillStyle = '#fff';
  for (let i = 0; i < 64; i++) { c.fillRect(i * gap, 0, 3, n); c.fillRect(0, i * gap, n, 3); }
  const map = new THREE.CanvasTexture(canvas); map.anisotropy = 8; return map;
}
function gridOn(slice, columns = 15) {
  const { u, v } = PLANES[slice.plane], rows = Math.round(columns * (v === 2 ? 0.75 : 1)), points = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) points.push(planePoint(slice, ((i + 0.5) / columns * 2 - 1), ((j + 0.5) / rows * 2 - 1)));
  return points;
}

export function electricChamber(room, lab, tone) {
  const group = new THREE.Group(), balls = new Map(), probe = probeOf(room), map = new SliceMap();
  const lines = new Strokes(24000, { width: 2.1, fade: [2, 2, 1.5] }), heads = new Scatter(coneGeometry(), 900), field = new Arrows(260, 0.009), vectors = new Arrows(12, 0.019);
  group.add(probe.node, lines.mesh, heads.mesh, field.group, vectors.group, map.mesh, map.edge.mesh);
  function charges() {
    const { charges: list } = lab.state, alive = new Set(list.map(c => c.id + Math.sign(c.q)));
    for (const [key, ball] of balls) if (!alive.has(key)) { group.remove(ball.node); balls.delete(key); }
    for (const c of list) {
      const key = c.id + Math.sign(c.q); let ball = balls.get(key);
      if (!ball) { const node = new THREE.Group(), head = room.part(c.q < 0 ? 'ball_negative' : 'ball_positive'), leg = stand(room, 0.3, 'support_charge'); node.add(head, leg.node); ball = { node, head, leg }; balls.set(key, ball); group.add(node); }
      const s = toScene(c.p); ball.head.position.set(...s); ball.leg.set(...s);
    }
  }
  function overlays(what) {
    const { state } = lab, { layers, charges: list } = state, slice = state.slices.electric, E = p => electricField(list, p);
    if (what !== 'probe') {
      const drawn = layers.lines ? electricLines(list, { perCharge: Math.round(20 * state.density), inside: inChamber, step: 0.005, maxPoints: 260 }) : [];
      lines.set(drawn); lineHeads(heads, drawn, 0.085);
      map.mesh.visible = map.edge.mesh.visible = layers.slice;
      if (layers.slice) { map.place(slice); map.sample(slice, p => electricPotential(list, p), room.sliceSize()); map.uniforms.step.value = state.potentialStep = 100; }
      const grid = layers.arrows ? gridOn(slice) : [];
      if (layers.arrows) map.edge.mesh.visible = true;
      grid.forEach((p, i) => { const e = E(p); if (!e) field.set(i, null, null, 0); else field.set(i, toScene(p), e, Math.min(0.3, root(length(e), 4500, 0.15)), tone.electric, 1); });
      field.clear(grid.length); field.flush();
    }
    const r = lab.readings(), at = toScene(r.p); probe.set(r.p); vectors.clear();
    if (r.E) {
      if (layers.parts) r.parts.forEach((e, i) => e && vectors.set(i, at, e, root(length(e), 4500), tone.part, 0.62));
      vectors.set(8, at, r.E, root(r.size, 4500), tone.electric, 0.85);
      if (layers.forces) vectors.set(9, at, r.F, root(length(r.F), 4.5e-6, 0.2), tone.force, 1.25);      // short and stout around the slender E, so both show when they point the same way
    }
    const a = state.marked.electric, e = a && electricField(a.charges, a.probe); if (e) vectors.set(10, toScene(a.probe), e, root(length(e), 4500), tone.ghost, 1);
    vectors.flush();
  }
  /** From the probe to the nearest charge. */
  const ruler = () => { const p = lab.state.probes.electric, near = lab.state.charges.reduce((best, c) => length(c.p.map((x, i) => x - p[i])) < length(best.p.map((x, i) => x - p[i])) ? c : best); return { from: p, to: near.p }; };
  return {
    group, deck: DECK, posts: true, grid: true, map, leads: probe.leads, ruler, focus: name => benchView(name, ruler, lab.state.slices.electric),
    sync(what) { charges(); overlays(what); },
    theme() { lines.color(tone.electric); heads.mesh.material.color.copy(tone.electric); map.edge.color(tone.muted); map.uniforms.high.value.copy(tone.positive); map.uniforms.low.value.copy(tone.negative); map.uniforms.ink.value.copy(tone.ink); map.uniforms.alpha.value = 0.55; },
    handles() { return [{ id: 'probe', at: lab.state.probes.electric }, ...lab.state.charges.map(c => ({ id: c.id, at: c.p }))]; },
    move(id, p) { if (id === 'probe') { lab.state.probes.electric = p; lab.change('probe'); } else { lab.state.charges.find(c => c.id === id).p = p; lab.change('charges', lab.state.charges); } },
    normal: () => lab.state.slices.electric.plane,
    label(labels) {
      const r = lab.readings(), { layers, charges: list } = lab.state, at = toScene(r.p), keep = new Set(list.map(c => `c-${c.id}`));
      labels.drop('c-', keep);
      for (const c of list) labels.set(`c-${c.id}`, toScene(c.p), `${c.q > 0 ? '+' : ''}${read('q', c.q)}`, c.q < 0 ? 'negative' : 'positive', [0, 26]);
      labels.set('probe', at, r.E ? `<var>E</var> = ${read('E', r.size)}` : 'quá gần điện tích', 'reading', [0, 30]);
      const tip = (v, k) => at.map((x, i) => x + v[i] / length(v) * k);
      labels.set('E', r.E && r.size > 1 ? tip(r.E, root(r.size, 4500) + 0.1) : null, '<var>E</var>', 'electric', [0, 0]);
      labels.set('F', r.E && r.size > 1 && layers.forces ? tip(r.F, root(length(r.F), 4.5e-6, 0.2) * 0.8) : null, '<var>F</var>', 'force', [0, -18]);
      const a = lab.state.marked.electric; labels.set('A', a ? toScene(a.probe) : null, a ? `A: ${read('E', a.run.results.E)}` : '', 'ghost', [0, 20]);
    },
    meter() { const r = lab.readings(); return { value: r.size || 0, name: 'E', kind: 'E' }; }
  };
}

const B_REFERENCE = { wire: 3e-5, loop: 1e-3, solenoid: 3e-4, magnet: 2e-2 };
export function magneticChamber(room, lab, tone) {
  const group = new THREE.Group(), probe = probeOf(room), map = new SliceMap(), body = new THREE.Group();
  const lines = new Strokes(40000, { width: 2.1, fade: [2, 2, 1.5] }), heads = new Scatter(coneGeometry(), 1200), needles = new Scatter(needleGeometry(), 260, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.15 })), vectors = new Arrows(2, 0.02);
  const currents = new Scatter(coneGeometry(), 60);
  needles.mesh.castShadow = true;
  group.add(body, probe.node, lines.mesh, heads.mesh, needles.mesh, vectors.group, currents.mesh, map.mesh, map.edge.mesh);
  let built = '', traced = '', sampled = '', drawn = [];
  const own = [];
  function winding(geometry) { const mesh = new THREE.Mesh(geometry, room.materials.copper); mesh.castShadow = mesh.receiveShadow = true; mesh.layers.enable(SOLID); own.push(geometry); return mesh; }
  function post(x, y, top, clamp) {
    const arm = room.part('coil_stand'), foot = room.part('coil_foot'), out = new THREE.Group(); arm.position.set(x, y, DECK); arm.scale.z = top - DECK; foot.position.set(x, y, DECK); out.add(arm, foot);
    if (clamp) { const block = room.part('coil_clamp'); block.position.set(x, y - 0.035, top); out.add(block); }
    return out;
  }
  function build(s) {
    const key = [s.type, s.N, s.R, s.L].join();
    if (key === built) return; built = key;
    body.clear(); own.splice(0).forEach(g => g.dispose());
    if (s.type === 'magnet') { body.add(room.part('magnet'), post(0, 0, -0.24)); }
    if (s.type === 'wire') { const w = room.part('wire'); w.position.z = DECK; body.add(w); }
    if (s.type === 'loop') { const thick = 0.016 + 0.0028 * Math.sqrt(s.N); body.add(winding(new THREE.TorusGeometry(s.R * UNIT, thick, 16, 128)), post(0, s.R * UNIT + 0.035, 0, true)); }
    if (s.type === 'solenoid') {
      const R = s.R * UNIT, L = s.L * UNIT, curve = new THREE.Curve();
      curve.getPoint = (t, out = new THREE.Vector3()) => { const a = 2 * Math.PI * s.N * t + Math.PI / 2; return out.set(R * Math.cos(a), R * Math.sin(a), L * (t - 0.5)); };
      body.add(winding(new THREE.TubeGeometry(curve, s.N * 40, Math.min(0.022, L / s.N * 0.24), 8)), post(0, R + 0.035, -L / 2, true));
      const former = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.024, R - 0.024, L + 0.16, 72, 1, true).rotateX(Math.PI / 2), room.materials.glass); own.push(former.geometry); former.renderOrder = 6; body.add(former);
    }
  }
  function sync(what) {
    const { state } = lab, { source: s, layers } = state, slice = state.slices.magnetic, strength = s.type === 'magnet' ? s.Br : s.I, unit = s.type === 'magnet' ? { ...s, Br: 1 } : { ...s, I: 1 };
    const sign = Math.sign(strength), shape = [s.type, s.N, s.R, s.L].join();
    build(s);
    if (what !== 'probe') {
      // The pattern depends on the shape of the source only; the current scales it, so nothing is traced again while the current changes.
      const key = `${shape},${state.density}`;
      if (key !== traced) { traced = key; drawn = magneticLines(unit, { count: Math.round(44 * state.density), inside: inChamber, step: 0.004, maxPoints: 700 }); }
      const shown = layers.lines && sign ? sign > 0 ? drawn : drawn.map(l => [...l].reverse()) : [];
      lines.set(shown); lineHeads(heads, shown, 0.085);
      map.mesh.visible = layers.slice && !!sign; map.edge.mesh.visible = layers.slice || layers.vectors;
      if (layers.slice || layers.vectors) map.place(slice);
      if (layers.slice) {
        const at = `${shape},${slice.plane},${slice.offset},${room.sliceSize()}`;
        if (at !== sampled) { sampled = at; map.sample(slice, p => { const b = magneticField(unit, p); return b && length(b); }, room.sliceSize()); }
        map.uniforms.scale.value = Math.abs(strength); map.uniforms.step.value = B_REFERENCE[s.type]; map.uniforms.signed.value = 0;
      }
      needles.begin();
      if (layers.vectors) for (const p of gridOn(slice)) { const b = sign && magneticField(s, p); if (b && !inBody(s, p)) needles.add(toScene(p), b, 0.2); }
      needles.end();
      currents.begin();
      if (sign && s.type === 'wire') for (const z of [-0.9, 0.9]) currents.add([0, 0, z], [0, 0, sign], 0.14);
      if (sign && (s.type === 'loop' || s.type === 'solenoid')) for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; currents.add([s.R * UNIT * Math.cos(a), s.R * UNIT * Math.sin(a), s.type === 'solenoid' ? s.L * UNIT / 2 : 0], [-sign * Math.sin(a), sign * Math.cos(a), 0], 0.13); }
      currents.end();
    }
    const r = lab.readings(); probe.set(r.p);
    vectors.set(0, toScene(r.p), r.B, r.B ? root(r.size, B_REFERENCE[s.type]) : 0, tone.magnetic, 1.1);
    const a = state.marked.magnetic, b = a && magneticField(a.source, a.probe); vectors.set(1, b ? toScene(a.probe) : null, b, b ? root(length(b), B_REFERENCE[s.type]) : 0, tone.ghost, 0.95); vectors.flush();
  }
  /** From the probe straight to a long wire, or to the centre of any other source. */
  const ruler = () => { const p = lab.state.probes.magnetic; return { from: p, to: lab.state.source.type === 'wire' ? [0, 0, p[2]] : [0, 0, 0] }; };
  const inBody = (s, p) => s.type === 'magnet' && p.every((x, i) => Math.abs(x) < s.size[i] / 2 + 0.008);
  return {
    group, deck: DECK, posts: true, grid: true, sync, map, leads: probe.leads, ruler, focus: name => benchView(name, ruler, lab.state.slices.magnetic),
    theme() { lines.color(tone.magnetic); heads.mesh.material.color.copy(tone.magnetic); currents.mesh.material.color.copy(tone.current); map.edge.color(tone.muted); map.uniforms.high.value.copy(tone.magnetic); map.uniforms.ink.value.copy(tone.ink); map.uniforms.alpha.value = 0.5; },
    handles() { return [{ id: 'probe', at: lab.state.probes.magnetic }]; },
    move(id, p) { lab.state.probes.magnetic = p; lab.change('probe'); },
    normal: () => lab.state.slices.magnetic.plane,
    label(labels) {
      const r = lab.readings(), s = lab.state.source, at = toScene(r.p);
      labels.set('probe', at, r.B ? `<var>B</var> = ${read('B', r.size)}` : 'quá gần dây dẫn', 'reading', s.type === 'solenoid' || s.type === 'loop' ? [s.R * 1300 + 34, 0] : [0, 30]);
      labels.set('B', r.size ? at.map((x, i) => x + r.B[i] / r.size * (root(r.size, B_REFERENCE[s.type]) + 0.1)) : null, '<var>B</var>', 'magnetic', [0, 0]);
      const a = lab.state.marked.magnetic; labels.set('A', a ? toScene(a.probe) : null, a ? `A: ${read('B', a.run.results.B)}` : '', 'ghost', [0, 20]);
      const place = { wire: [0, 0, 0.9], loop: [0, -s.R * UNIT, 0], solenoid: [s.R * UNIT, 0, s.L * UNIT / 2] }[s.type];
      labels.set('I', place || null, `<var>I</var> = ${read('I', s.I)}`, 'current', s.type === 'loop' ? [0, 24] : [48, 0]);
    },
    meter() { return { value: lab.readings().size || 0, name: 'B', kind: 'B' }; }
  };
}

export function particleChamber(room, lab, tone) {
  const group = new THREE.Group(), coils = room.part('coil_pair'), turn = coils.getObjectByName('coil_turntable'), tilt = coils.getObjectByName('coil_tilt'), bulb = room.part('bulb'), plates = room.part('plates'), gun = room.part('launcher');
  const glass = []; bulb.traverse(o => { if (o.material === room.materials.glass) { o.renderOrder = 6; glass.push(o); } });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.062, 32, 20), new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.6 })); ball.castShadow = true; ball.layers.enable(SOLID);
  const bLines = new Strokes(3000, { width: 1.4, opacity: 0.55 }), eLines = new Strokes(200, { width: 1.5, opacity: 0.8 }), bHeads = new Scatter(coneGeometry(), 300), eHeads = new Scatter(coneGeometry(), 120);
  const track = new Strokes(3100, { width: 3.4, through: 0.4 }), ghost = new Strokes(3100, { width: 2, opacity: 0.75 }), marks = new Scatter(new THREE.SphereGeometry(0.5, 10, 8), 64), vectors = new Arrows(8, 0.018), aimers = new Arrows(2, 0.03);
  const arm = gun.getObjectByName('launcher_stem'), seal = gun.getObjectByName('launcher_seal'), weave = gauze(), GLASS = BULB * UNIT, MUZZLE = 0.58;
  plates.traverse(o => { if (o.material === room.materials.sheet) { o.geometry = new THREE.CircleGeometry(0.85, 64); o.material = new THREE.MeshStandardMaterial({ color: '#c9cfcd', metalness: 1, roughness: 0.35, alphaMap: weave, transparent: true, side: THREE.DoubleSide, depthWrite: false }); } });
  let back = 0;
  /** The launcher hangs on a rod that goes straight back through the glass. After the shot it is drawn out of the way of the track. */
  function mount() {
    const from = toScene(lab.state.beam.r0), along = from.reduce((a, x, i) => a + x * dir.v[i], 0), reach = along + Math.sqrt(Math.max(0, along * along - from.reduce((a, x) => a + x * x, 0) + GLASS * GLASS)) - back;
    gun.position.set(...from.map((x, i) => x - dir.v[i] * back)); aim(gun, X, dir.v);
    arm.visible = seal.visible = reach > MUZZLE; arm.scale.x = Math.max(0.01, reach - MUZZLE); seal.position.x = -reach;
  }
  group.add(coils, bulb, plates, gun, ball, bLines.mesh, eLines.mesh, bHeads.mesh, eHeads.mesh, track.mesh, ghost.mesh, marks.mesh, vectors.group, aimers.group);
  let drawn = 0, flight = null, markStep = 1, endOn = false;
  const dir = { b: [0, 0, 1], e: [0, 0, 1], v: [1, 0, 0] };

  function uniformLines(d, strength, reference, inside) {        // density of the parallel lines follows the strength
    const gap = clampTo(0.036 / Math.sqrt(strength / reference), 0.03, 0.075), side = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], a = cross(d, side).map(x => x / length(cross(d, side))), b = cross(d, a), out = [];
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
      const s = (i + (j % 2) / 2) * gap, t = j * gap * 0.866, half = inside(Math.hypot(s, t));
      if (half > 0.02) out.push([-half, half].map(h => a.map((x, k) => x * s + b[k] * t + d[k] * h)));
    }
    return out;
  }
  function setup() {
    const { beam, layers } = lab.state;
    dir.b = direction(beam.baz, beam.bel); dir.e = direction(beam.eaz, beam.eel); dir.v = direction(beam.az, beam.el);
    turn.rotation.z = beam.baz * Math.PI / 180; tilt.rotation.y = (90 - beam.bel) * Math.PI / 180;
    plates.visible = beam.E > 0; aim(plates, Z, dir.e);
    mount();
    let b = [];
    if (layers.lines && beam.B) {
      if (beam.real) {
        const B = flightSetup(beam).B, seeds = uniformLines(dir.b, beam.B, 0.055, r => r < 0.13 ? 0.03 : 0).map(([p, r]) => p.map((x, i) => (x + r[i]) / 2));
        b = seeds.map(seed => traceBoth(B, seed, p => length(p) < 0.2));
      } else b = uniformLines(dir.b, beam.B, rangeOf(beam).B * 0.37, r => r < BULB * 0.97 ? Math.sqrt((BULB * 0.97) ** 2 - r * r) : 0);
    }
    bLines.set(b); lineHeads(bHeads, b, 0.07);
    const e = layers.lines && beam.E ? uniformLines(dir.e, beam.E, rangeOf(beam).E * 0.2, r => r < 0.082 ? PLATE_HALF - 0.001 : 0) : [];
    eLines.set(e); lineHeads(eHeads, e, 0.07);
    aimers.set(0, toScene(dir.b.map(x => x * 0.128)), dir.b, beam.B && !endOn ? 0.3 + 0.55 * beam.B / rangeOf(beam).B : 0, tone.magnetic);
    const reach = beam.E ? 0.3 + 0.5 * beam.E / rangeOf(beam).E : 0;
    aimers.set(1, dir.e.map(x => -x * (1.28 + reach)), dir.e, reach, tone.electric);   // enters from the positive plate's side
    aimers.flush();
    const { q: charge } = particleOf(beam), color = charge > 0 ? tone.positive : charge < 0 ? tone.negative : tone.muted;
    ball.material.color.copy(color); track.color(color); marks.mesh.material.color.copy(color);
    markStep = Math.max(1, Math.round(rangeOf(beam).slow / 4 / lab.flight.dt));
  }
  function retrack() {
    flight = lab.flight; drawn = 0; ghost.set(lab.state.kept && lab.state.layers.track ? [lab.state.kept.samples.map(s => s.r)] : []);
    back = flight.samples.length > 1 ? 0.62 : 0; mount();
  }
  function frame() {
    if (flight !== lab.flight || drawn > flight.samples.length - 1) retrack();
    if (flight.samples.length > 1 && back < 0.62) { back = Math.min(0.62, back + 0.06); mount(); }
    const { samples, state } = flight, { layers, beam } = lab.state, r = lab.readings();
    ball.position.set(...toScene(state.r));
    if (layers.track) {
      while (drawn < samples.length - 1) { track.write(drawn, samples[drawn].r, samples[drawn + 1].r); drawn++; }
      track.write(drawn, samples[drawn].r, state.r); track.done(drawn + 1);
      marks.begin(); for (let i = Math.floor((samples.length - 1) / markStep) * markStep, k = 0; i >= 0 && k < 24; i -= markStep, k++) marks.add(toScene(samples[i].r), [0, 0, 1], 0.05); marks.end();
    } else { track.done(0); marks.begin(); marks.end(); }
    const at = toScene(state.r), F = r.forces, top = rangeOf(beam).speed;
    vectors.clear();
    if (layers.vectors) vectors.set(0, at, state.v, r.speed ? 0.16 + 1.05 * r.speed / top : 0, tone.velocity, 1);
    if (layers.forces) {
      const both = length(F.electric) > 1e-20 && length(F.magnetic) > 1e-20;
      if (both) { vectors.set(1, at, F.electric, root(length(F.electric), 1.5e-15), tone.electric, 0.7); vectors.set(2, at, F.magnetic, root(length(F.magnetic), 1.5e-15), tone.magnetic, 0.7); }
      vectors.set(3, at, F.total, length(F.total) > 1e-19 ? root(length(F.total), 1.5e-15) : 0, tone.force, 1);
    }
    vectors.flush();
  }
  return {
    /** Seen along B the large arrow would hide the track; the lines then show as points, as B out of the page is drawn in a textbook. */
    face(camera) { const d = camera.getWorldDirection(new THREE.Vector3()).toArray(), now = Math.abs(d.reduce((s, x, i) => s + x * dir.b[i], 0)) > 0.96; if (now !== endOn) { endOn = now; setup(); } },
    group, deck: -2.1, posts: false, grid: false,
    sync(what) { if (what !== 'run') setup(); retrack(); frame(); },
    frame,
    /** Radius from the centre found on the recorded track to the point opposite the particle, clear of the force arrow; null until half a turn has been flown. */
    ruler() { const { orbit, r } = lab.readings(); if (!orbit) return null; const along = r.reduce((s, x, i) => s + (x - orbit.centre[i]) * dir.b[i], 0); return { from: orbit.centre.map((x, i) => x + along * dir.b[i]), to: r.map((x, i) => 2 * (orbit.centre[i] + along * dir.b[i]) - x), text: `<var>r</var> = ${cm(orbit.radius, 2)} cm` }; },
    focus(name) {
      if (name === 'field') return { toward: dir.b.map((x, i) => x + (i === 2 ? 0.05 : 0)), target: [0, 0, 0], distance: 7.3 };
      if (name === 'side') { const across = cross(dir.b, Math.abs(dir.b[2]) > 0.9 ? [0, 1, 0] : [0, 0, -1]); return { toward: across.map((x, i) => x * (across[1] > 0.1 ? -1 : 1) + (i === 2 ? 0.12 : 0)), target: [0, 0, 0], distance: 9.6 }; }
      return name === 'front' ? { toward: [0.08, -1, 0.16], target: [0, 0, -0.15], distance: 10 } : null;
    },
    theme() { bLines.color(tone.magnetic); bHeads.mesh.material.color.copy(tone.magnetic); eLines.color(tone.electric); eHeads.mesh.material.color.copy(tone.electric); ghost.color(tone.ghost); if (lab.flight) setup(); },
    handles() {
      const { beam } = lab.state, out = [], ready = lab.flight.samples.length < 2;
      const tip = (base, d, k) => base.map((x, i) => x + d[i] * k / UNIT);
      if (ready && beam.speed && lab.state.layers.vectors) out.push({ id: 'v0', at: tip(beam.r0, dir.v, 0.16 + 1.05 * beam.speed / rangeOf(beam).speed), pivot: beam.r0 });
      if (beam.B && !endOn) out.push({ id: 'B', at: tip([0, 0, 0], dir.b, 1.28 + 0.3 + 0.55 * beam.B / rangeOf(beam).B), pivot: [0, 0, 0] });
      if (beam.E) out.push({ id: 'E', at: tip([0, 0, 0], dir.e, -1.28 - 0.15), pivot: [0, 0, 0], back: true });
      if (ready) out.push({ id: 'launcher', at: beam.r0 });
      return out;
    },
    move(id, p) { if (id === 'launcher') { const limit = BULB * 0.93, n = length(p); lab.change('beam', { r0: n > limit ? p.map(x => x * limit / n) : p }); } },
    turnTo(id, angles) { lab.change('beam', id === 'v0' ? { az: angles.az, el: angles.el } : id === 'B' ? { baz: angles.az, bel: angles.el } : { eaz: angles.az, eel: angles.el }); },
    normal: () => 'xz',
    label(labels) {
      const { beam, layers, kept } = lab.state, r = lab.readings(), at = toScene(r.r), F = r.forces, tip = (v, k) => at.map((x, i) => x + v[i] / length(v) * k), top = rangeOf(beam).speed;
      labels.set('v', layers.vectors && r.speed ? tip(r.v, 0.26 + 1.05 * r.speed / top) : null, lab.flight.samples.length < 2 ? '<var>v</var>₀' : '<var>v</var>', 'velocity', [0, 0]);
      const size = length(F.total), both = length(F.electric) > 1e-20 && length(F.magnetic) > 1e-20;
      labels.set('F', layers.forces && size > 1e-19 ? tip(F.total, root(size, 1.5e-15) + 0.1) : null, '<var>F</var>', 'force', [0, 0]);
      labels.set('Fe', layers.forces && both ? tip(F.electric, root(length(F.electric), 1.5e-15) + 0.1) : null, '<var>F</var>đ', 'electric', [16, 0]);
      labels.set('Fb', layers.forces && both ? tip(F.magnetic, root(length(F.magnetic), 1.5e-15) + 0.1) : null, '<var>F</var>t', 'magnetic', [16, 0]);
      labels.set('B', !beam.B ? null : endOn ? toScene(cross(dir.b, [0, 0, 1]).map((x, i) => x * 0.095 - (i === 2 ? 0.095 : 0))) : toScene(dir.b.map(x => x * 0.128)).map((x, i) => x + dir.b[i] * (0.42 + 0.55 * beam.B / rangeOf(beam).B)), `<var>B</var> = ${read('B', beam.B)}`, 'magnetic', [0, 26]);
      labels.set('E', beam.E ? toScene(dir.e.map(x => x * -0.128)).map((x, i) => x - dir.e[i] * 0.2) : null, `<var>E</var> = ${read('E', beam.E)}`, 'electric', [62, 0]);
      labels.set('plus', beam.E ? toScene(dir.e.map(x => -x * PLATE_HALF)) : null, '+', 'positive sign', [70, 0]);
      labels.set('minus', beam.E ? toScene(dir.e.map(x => x * PLATE_HALF)) : null, '−', 'negative sign', [70, 0]);
      const old = kept && layers.track ? kept.samples.reduce((low, s) => s.r[2] < low.r[2] ? s : low) : null;          // under the old track, not across it
      labels.set('kept', old ? toScene(old.r) : null, old ? `${lab.state.marked.particle ? 'A' : 'lần trước'}: ${keptName(kept, beam)}` : '', 'ghost', [0, 14]);
    },
    meter() { return { value: lab.readings().K, name: 'Wđ', kind: 'K' }; }
  };
}
/** What was different in the kept run, in a few characters. */
export function keptName(kept, beam) {
  const old = kept.beam, out = [];
  if (old.species !== beam.species) out.push({ proton: 'H⁺', hydride: 'H⁻', deuteron: 'D⁺', alpha: 'He²⁺', neutron: 'n', electron: 'e⁻', positron: 'e⁺', custom: 'hạt tự đặt' }[old.species]);
  if (old.speed !== beam.speed) out.push(`v₀ = ${read('v', old.speed)}`);
  if (old.B !== beam.B) out.push(`B = ${read('B', old.B)}`);
  if (old.E !== beam.E) out.push(`E = ${read('E', old.E)}`);
  if (old.real !== beam.real) out.push(old.real ? 'trường thật' : 'trường đều');
  return out.slice(0, 2).join(', ') || 'cùng thông số';
}
function traceBoth(field, seed, inside) {
  const options = { inside, step: 0.006, maxPoints: 120 };
  return [...traceLine(field, seed, { ...options, sign: -1 }).points.reverse(), ...traceLine(field, seed, options).points.slice(1)];
}
