// Drawing aids laid over the instruments: lines, arrows, the measuring plane, labels. Buffers are allocated once and rewritten.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

export const UNIT = 10;                              // scene units per metre
export const toScene = p => [p[0] * UNIT, p[1] * UNIT, p[2] * UNIT];
const Z = new THREE.Vector3(0, 0, 1), v1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), s1 = new THREE.Vector3(), p1 = new THREE.Vector3(), HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

/** Screen-width lines shaded across their width so they read as round wires. One draw call. */
export class Strokes {
  constructor(capacity, { width = 2, opacity = 1, through = 0, fade = null } = {}) {
    this.capacity = capacity; this.count = 0;
    this.array = new Float32Array(capacity * 6);
    const geometry = new LineSegmentsGeometry();
    this.buffer = new THREE.InstancedInterleavedBuffer(this.array, 6, 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('instanceStart', new THREE.InterleavedBufferAttribute(this.buffer, 3, 0));
    geometry.setAttribute('instanceEnd', new THREE.InterleavedBufferAttribute(this.buffer, 3, 3));
    this.material = new LineMaterial({ linewidth: width, transparent: opacity < 1 || !!fade, opacity });
    this.material.fog = true; this.material.toneMapped = false;
    this.material.onBeforeCompile = shader => {
      if (fade) {                                    // a line that goes on outside the chamber thins out instead of being cut off
        shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vAt;\nvoid main() {\n vAt = position.y < 0.5 ? instanceStart : instanceEnd;');
        shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying vec3 vAt;\nvoid main() {').replace('#include <tonemapping_fragment>', `vec3 rim = abs(vAt) / vec3(${fade.map(x => x.toFixed(3)).join()});\ngl_FragColor.a *= 1. - smoothstep(.84, 1., max(rim.x, max(rim.y, rim.z)));\n#include <tonemapping_fragment>`);
      }
      shader.fragmentShader = shader.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb *= mix( .72, 1.14, sqrt( max( 0., 1. - vUv.x * vUv.x ) ) );\n#include <tonemapping_fragment>');
    };
    this.material.customProgramCacheKey = () => `stroke${fade || ''}`;
    this.mesh = new LineSegments2(geometry, this.material);
    this.mesh.frustumCulled = false; this.mesh.visible = false;
    if (through) {                                   // the same line once more, faint, where an instrument stands in front of it
      this.hidden = this.material.clone(); Object.assign(this.hidden, { transparent: true, opacity: through, depthTest: false, depthWrite: false, fog: true, toneMapped: false });
      const copy = new LineSegments2(geometry, this.hidden); copy.frustumCulled = false; copy.renderOrder = 7; this.mesh.add(copy);
    }
  }
  color(value) { this.material.color.set(value); this.hidden?.color.set(value); return this; }
  /** Rewrite everything from arrays of points in metres. */
  set(lines) {
    let n = 0;
    for (const line of lines) for (let i = 1; i < line.length && n < this.capacity; i++) this.write(n++, line[i - 1], line[i]);
    this.done(n);
  }
  write(n, a, b) { const k = n * 6, t = this.array; t[k] = a[0] * UNIT; t[k + 1] = a[1] * UNIT; t[k + 2] = a[2] * UNIT; t[k + 3] = b[0] * UNIT; t[k + 4] = b[1] * UNIT; t[k + 5] = b[2] * UNIT; }
  done(n) { this.count = n; this.mesh.geometry.instanceCount = n; this.mesh.visible = n > 0; this.buffer.clearUpdateRanges(); this.buffer.addUpdateRange(0, n * 6); this.buffer.needsUpdate = true; }
}

const place = (mesh, i, position, dir, sx, sy, sz) => { q1.setFromUnitVectors(Z, dir); mesh.setMatrixAt(i, m1.compose(position, q1, s1.set(sx, sy, sz))); };
const lit = (roughness = 0.5) => new THREE.MeshStandardMaterial({ roughness, metalness: 0.05 });

/** Solid arrows: the head keeps its proportions whatever the length. */
export class Arrows {
  constructor(capacity, radius = 0.014) {
    this.capacity = capacity; this.radius = radius; this.group = new THREE.Group();
    this.shaft = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12).rotateX(Math.PI / 2).translate(0, 0, 0.5), lit(), capacity);
    this.head = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 18).rotateX(Math.PI / 2).translate(0, 0, 0.5), this.shaft.material, capacity);
    for (const mesh of [this.shaft, this.head]) { mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < capacity; i++) { mesh.setMatrixAt(i, HIDDEN); mesh.setColorAt(i, new THREE.Color()); } this.group.add(mesh); }
  }
  /** position and length in scene units; a length below the head size draws a smaller head. */
  set(i, position, direction, length, color, thick = 1) {
    if (!(length > 0.002) || !direction) { this.shaft.setMatrixAt(i, HIDDEN); this.head.setMatrixAt(i, HIDDEN); return; }
    const r = this.radius * thick, head = Math.min(length * 0.55, r * 9), d = v1.set(...direction).normalize();
    p1.set(...position); place(this.shaft, i, p1, d, r, r, length - head * 0.9);
    p1.addScaledVector(d, length - head); place(this.head, i, p1, d, head * 0.36, head * 0.36, head);
    this.shaft.setColorAt(i, color); this.head.setColorAt(i, color);
  }
  clear(from = 0) { for (let i = from; i < this.capacity; i++) this.set(i, null, null, 0); }
  flush() { for (const mesh of [this.shaft, this.head]) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; } }
}

/** Instanced solids that only need a place, a direction and a size: line heads, compass needles, time marks. */
export class Scatter {
  constructor(geometry, capacity, material = lit()) {
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity); this.mesh.frustumCulled = false; this.capacity = capacity; this.mesh.count = 0;
  }
  begin() { this.n = 0; }
  add(position, direction, size) { if (this.n < this.capacity) place(this.mesh, this.n++, p1.set(...position), v1.set(...direction).normalize(), size, size, size); }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = true; }
}
export const coneGeometry = () => new THREE.ConeGeometry(0.34, 1, 12).rotateX(Math.PI / 2);
export function needleGeometry() {
  const half = (sign, color) => { const g = new THREE.ConeGeometry(0.17, 0.5, 4, 1).rotateX(sign * Math.PI / 2).scale(1, 0.45, 1).translate(0, 0, sign * 0.25).toNonIndexed(), c = new THREE.Color(color), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) c.toArray(a, i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const [n, s] = [half(1, '#c23a24'), half(-1, '#dfe4e2')], out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) { const a = n.attributes[name].array, b = s.attributes[name].array, all = new Float32Array(a.length + b.length); all.set(a); all.set(b, a.length); out.setAttribute(name, new THREE.BufferAttribute(all, 3)); }
  return out;
}

/** Direction marks on field lines: one near the middle of short lines, more on long ones. */
export function lineHeads(scatter, lines, size) {
  scatter.begin();
  for (const line of lines) {
    let total = 0; const at = [0];
    for (let i = 1; i < line.length; i++) at.push(total += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1], line[i][2] - line[i - 1][2]));
    if (total < 0.012) continue;
    const marks = Math.max(1, Math.round(total / 0.17));
    for (let k = 0, i = 1; k < marks; k++) {
      const goal = total * (k + 0.5) / marks; while (i < at.length - 1 && at[i] < goal) i++;
      scatter.add(toScene(line[i]), [line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1], line[i][2] - line[i - 1][2]], size);
    }
  }
  scatter.end();
}

/** In-plane axes of a measuring plane: u to the right, v up the picture, n the normal. */
export const PLANES = { xz: { u: 0, v: 2, n: 1, label: 'đứng (xz)' }, xy: { u: 0, v: 1, n: 2, label: 'ngang (xy)' }, yz: { u: 1, v: 2, n: 0, label: 'dọc (yz)' } };
const HALF = [0.2, 0.2, 0.15];
export const planePoint = ({ plane, offset }, a, b) => { const { u, v, n } = PLANES[plane], p = [0, 0, 0]; p[u] = a * HALF[u]; p[v] = b * HALF[v]; p[n] = offset; return p; };

/** Coloured map of a scalar on the plane. The values are sampled from the model on the CPU; the shader only colours them and draws level lines. */
export class SliceMap {
  constructor() {
    this.uniforms = { map: { value: null }, scale: { value: 1 }, step: { value: 1 }, signed: { value: 1 }, high: { value: new THREE.Color() }, low: { value: new THREE.Color() }, ink: { value: new THREE.Color() }, alpha: { value: 0.5 } };
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, side: THREE.DoubleSide, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform sampler2D map; uniform float scale, step, signed, alpha; uniform vec3 high, low, ink; varying vec2 vUv;
        void main(){ vec2 s = texture2D(map, vUv).rg; float x = s.r * scale; if (s.g < .5) discard;
          float level = signed > .5 ? x / step : log2(max(x, 1e-30) / step), width = fwidth(level);
          float line = (1. - smoothstep(.0, 1.5, abs(fract(level - .5) - .5) / max(width, 1e-6))) * (1. - smoothstep(.25, .6, width));
          float t = signed > .5 ? x / (abs(x) + step * 5.) : clamp(.5 + level / 12., 0., 1.);
          vec3 c = signed > .5 ? (t > 0. ? high : low) : high; float body = signed > .5 ? abs(t) : t;
          gl_FragColor = vec4(mix(c, ink, line * .75), max(body * alpha, line * .62));
          #include <colorspace_fragment>
        }`
    }));
    this.mesh.renderOrder = 2; this.mesh.visible = false;
    const g = this.mesh.geometry;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.edge = new Strokes(4, { width: 1.2 });
  }
  /** value(p) returns a number or null; n is the number of samples across. */
  sample(slice, value, n) {
    const rows = Math.round(n * 0.75);
    if (this.uniforms.map.value?.image.width !== n) {
      this.uniforms.map.value?.dispose();
      const texture = new THREE.DataTexture(new Float32Array(n * rows * 2), n, rows, THREE.RGFormat, THREE.FloatType); texture.minFilter = texture.magFilter = THREE.LinearFilter; this.uniforms.map.value = texture;
    }
    const { data } = this.uniforms.map.value.image;
    for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < n; i++, k += 2) { const x = value(planePoint(slice, (i + 0.5) / n * 2 - 1, (j + 0.5) / rows * 2 - 1)); data[k] = x ?? 0; data[k + 1] = x === null ? 0 : 1; }
    this.uniforms.map.value.needsUpdate = true;
  }
  place(slice) {
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => planePoint(slice, a, b)), position = this.mesh.geometry.attributes.position;
    corners.forEach((c, i) => position.setXYZ(i, ...toScene(c))); position.needsUpdate = true; this.mesh.geometry.computeBoundingSphere();
    this.edge.set([[...corners, corners[0]]]);
  }
}

/** HTML labels pinned to points of the scene. Later labels step aside when they would cover an earlier one. */
export class Labels {
  constructor(layer) { this.layer = layer; this.items = new Map(); this.point = new THREE.Vector3(); }
  set(id, at, html, kind = '', shift = [0, -18]) {
    let item = this.items.get(id);
    if (!at) { if (item) item.node.hidden = true; return; }
    if (!item) { item = { node: document.createElement('span'), html: '' }; this.layer.append(item.node); this.items.set(id, item); }
    if (item.html !== html) { item.node.innerHTML = item.html = html; item.size = null; }
    item.node.className = `field-label ${kind}`; item.node.hidden = false; item.at = at; item.shift = shift;
  }
  drop(prefix, keep = new Set()) { for (const [id, item] of this.items) if (id.startsWith(prefix) && !keep.has(id)) { item.node.remove(); this.items.delete(id); } }
  /** @param {{x:number,y:number,w:number,h:number}[]} [clear] places (by their centres) that stay free (soft: a label may start from inside); a bench passes them, and a label whose subject left the picture then goes too. */
  render(camera, width, height, clear) {
    if (clear) return this.arrange(camera, width, height, clear);
    const taken = [];
    for (const item of this.items.values()) {
      if (item.node.hidden) continue;
      const p = this.point.set(...item.at).project(camera);
      if (p.z > 1) { item.node.style.visibility = 'hidden'; continue; }
      item.size ??= [item.node.offsetWidth || 20, item.node.offsetHeight || 20];
      const [w, h] = item.size, x = Math.max(w / 2 + 4, Math.min(width - w / 2 - 4, (p.x + 1) / 2 * width + item.shift[0])); let y = (1 - p.y) / 2 * height + item.shift[1];
      for (const t of taken) if (Math.abs(x - t.x) < (w + t.w) / 2 && Math.abs(y - t.y) < (h + t.h) / 2) y = y <= t.y ? t.y - (h + t.h) / 2 : t.y + (h + t.h) / 2;
      taken.push({ x, y, w, h });
      item.node.style.visibility = ''; item.node.style.transform = `translate(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px)`;
    }
  }
  /** Each label takes the freest place beside its subject and keeps its side while that side stays as good, so nothing hops while the bench moves. */
  arrange(camera, width, height, clear) {
    const taken = [...clear], hit = (x, y, w, h) => taken.reduce((sum, t) => sum + Math.max(0, (w + t.w) / 2 - Math.abs(x - t.x)) * Math.max(0, (h + t.h) / 2 - Math.abs(y - t.y)), 0);
    for (const item of this.items.values()) {
      if (item.node.hidden) continue;
      const p = this.point.set(...item.at).project(camera), ax = (p.x + 1) / 2 * width, ay = (1 - p.y) / 2 * height;
      const covered = clear.some(t => !t.soft && Math.abs(ax - t.x) < t.w / 2 && Math.abs(ay - t.y) < t.h / 2);
      if (p.z > 1 || covered || ax < -6 || ax > width + 6 || ay < -6 || ay > height + 6) { item.node.style.visibility = 'hidden'; continue; }
      item.size ??= [item.node.offsetWidth || 20, item.node.offsetHeight || 20];
      const [w, h] = item.size, [dx, dy] = item.shift, side = w / 2 + 12, rise = Math.max(18, h / 2 + 8);
      const spots = [[dx, dy], [dx, -dy || rise], [side, 0], [-side, 0], [side, -rise], [-side, -rise], [side, rise], [-side, rise], [0, -rise * 2], [0, rise * 2], [side, -rise * 2], [-side, -rise * 2], [side, rise * 2], [-side, rise * 2]];
      let best = null;
      spots.forEach(([sx, sy], i) => {
        const x = Math.max(w / 2 + 4, Math.min(width - w / 2 - 4, ax + sx)), y = Math.max(h / 2 + 4, Math.min(height - h / 2 - 4, ay + sy));
        const on = hit(x, y, w, h), cost = on * 4 + (i ? 30 + i : 0) + Math.hypot(x - ax - sx, y - ay - sy) - (item.spot === i ? 40 : 0);
        if (!best || cost < best.cost) best = { cost, on, x, y, i };
      });
      item.spot = best.i; if (best.on > 24) { item.node.style.visibility = 'hidden'; continue; }   // no free place: two words on one spot tell nothing
      taken.push({ x: best.x, y: best.y, w, h });
      item.node.style.visibility = ''; item.node.style.transform = `translate(${(best.x - w / 2).toFixed(1)}px, ${(best.y - h / 2).toFixed(1)}px)`;
    }
    return taken;
  }
}
