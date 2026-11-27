import test from 'node:test';
import assert from 'node:assert/strict';
import { PVE_LAYERS, VisualScene, bindDragHandle, configureHiDPICanvas, createCoordinateSpace, createSceneGuide, mapDragValue } from '../src/engines/visual-engine.js';
import { vectorArrowGeometry } from '../src/engines/vector.js';

function classes() {
  const values = new Set();
  return { add: (...items) => items.forEach(item => values.add(item)), remove: (...items) => items.forEach(item => values.delete(item)), toggle: (item, on) => on ? values.add(item) : values.delete(item), contains: item => values.has(item) };
}

function node(layer) {
  return { dataset: { pveLayer: layer }, classList: classes(), style: { setProperty(name, value) { this[name] = value; } }, setAttribute(name, value) { this[name] = value; }, removeAttribute(name) { delete this[name]; } };
}

function pointerTarget() {
  const target = new EventTarget();
  target.dataset = {}; target.classList = classes(); target.captured = new Set(); target.attributes = {};
  target.setPointerCapture = id => target.captured.add(id);
  target.hasPointerCapture = id => target.captured.has(id);
  target.releasePointerCapture = id => target.captured.delete(id);
  target.focus = () => { target.focused = true; };
  target.setAttribute = (name, value) => { target.attributes[name] = value; };
  target.fire = (type, values = {}) => {
    const event = new Event(type, { cancelable: true });
    Object.defineProperties(event, Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { value }])));
    target.dispatchEvent(event); return event;
  };
  return target;
}

test('PVE coordinate space round-trips world and view coordinates, including upward physics y', () => {
  const space = createCoordinateSpace({ world: { x: -2, y: -1, width: 4, height: 2 }, viewport: { x: 10, y: 20, width: 800, height: 400 }, screen: { x: 100, y: 50, width: 400, height: 200 }, flipY: true });
  const view = space.worldToView({ x: 1.25, y: .4 });
  assert.deepEqual(space.viewToWorld(view), { x: 1.25, y: .3999999999999999 });
  const screen = space.worldToScreen({ x: 1.25, y: .4 });
  assert.ok(Math.abs(space.screenToWorld(screen).x - 1.25) < 1e-12);
  assert.ok(Math.abs(space.screenToWorld(screen).y - .4) < 1e-12);
  assert.deepEqual(space.clampWorld({ x: 9, y: -5 }), { x: 2, y: -1 });
  assert.throws(() => space.screenToWorld({ x: NaN, y: 0 }), /hữu hạn/);
});

test('PVE drag mapping preserves the grab value, quantizes and clamps', () => {
  assert.equal(mapDragValue(20, 0, 400, { min: -80, max: 80, step: 1 }), 20);
  assert.equal(mapDragValue(20, 100, 400, { min: -80, max: 80, step: 1 }), 60);
  assert.equal(mapDragValue(20, -1000, 400, { min: -80, max: 80, step: 1 }), -80);
  assert.throws(() => mapDragValue(0, 1, 100, { min: 1, max: 1, step: 1 }), /không hợp lệ/);
});

test('PVE drag keeps grab offset, ignores a second pointer, cancels without commit and cleans listeners', () => {
  const handle = pointerTarget();
  let value = 20, pauses = 0, commits = 0, cancels = 0;
  const dispose = bindDragHandle(handle, {
    min: -80, max: 80, step: 1, span: 400,
    getValue: () => value, setValue: next => { value = next; },
    pause: () => pauses++, commit: () => commits++, cancel: () => cancels++
  });
  handle.fire('pointerdown', { pointerId: 7, pointerType: 'touch', button: 0, clientX: 100, clientY: 0 });
  handle.fire('pointermove', { pointerId: 8, clientX: 300, clientY: 0 });
  assert.equal(value, 20);
  handle.fire('pointermove', { pointerId: 7, clientX: 200, clientY: 0 });
  assert.equal(value, 60); assert.equal(pauses, 1); assert.equal(handle.captured.has(7), true);
  handle.fire('pointercancel', { pointerId: 7 });
  assert.equal(commits, 0); assert.equal(cancels, 1); assert.equal(handle.captured.has(7), false);
  dispose();
  handle.fire('pointerdown', { pointerId: 9, pointerType: 'touch', button: 0, clientX: 0, clientY: 0 });
  assert.equal(pauses, 1);
});

test('Owner abort during drag releases pointer capture and reports cancellation once', () => {
  const handle = pointerTarget(), owner = new AbortController();
  let cancels = 0;
  bindDragHandle(handle, { min: 0, max: 10, step: 1, span: 100, getValue: () => 2, setValue: () => {}, cancel: () => cancels++, signal: owner.signal });
  handle.fire('pointerdown', { pointerId: 4, pointerType: 'touch', button: 0, clientX: 10, clientY: 0 });
  assert.equal(handle.captured.has(4), true);
  owner.abort();
  assert.equal(handle.captured.has(4), false); assert.equal(cancels, 1);
  owner.abort(); assert.equal(cancels, 1);
});

test('HiDPI canvas sizing is bounded and resets the transform', () => {
  const transforms = [];
  const canvas = { width: 0, height: 0, style: {}, getContext: () => ({ setTransform: (...args) => transforms.push(args) }) };
  const result = configureHiDPICanvas(canvas, 320, 180, 5);
  assert.deepEqual([canvas.width, canvas.height], [1280, 720]);
  assert.deepEqual([canvas.style.width, canvas.style.height], ['320px', '180px']);
  assert.equal(result.pixelRatio, 4); assert.deepEqual(transforms, [[4, 0, 0, 4, 0, 0]]);
});

test('Scientific vector primitive uses physics-up coordinates and rejects corrupt geometry', () => {
  const arrow = vectorArrowGeometry({ origin: [10, 20], magnitude: 5, direction: Math.PI / 2, scale: 2 });
  assert.ok(Math.abs(arrow.ex - 10) < 1e-12); assert.equal(arrow.ey, 10);
  assert.match(arrow.headPath, /^M/);
  assert.equal(vectorArrowGeometry({ origin: [0, 0], magnitude: 0, direction: 0 }), null);
  assert.throws(() => vectorArrowGeometry({ origin: [0, 0], magnitude: NaN, direction: 0 }), /không hợp lệ/);
});

test('VisualScene discovers ordered layers, renders external model state and disposes safely', () => {
  const vector = node('vectors');
  const measurement = node('measurements');
  const root = { dataset: {}, classList: classes(), querySelectorAll(selector) { return selector === '[data-pve-layer]' ? [vector, measurement] : selector === '#force' ? [vector] : []; }, getBoundingClientRect() { return { width: 640, height: 360 }; } };
  let renders = 0, resizes = 0, cleanups = 0, layerUpdates = 0;
  const scene = new VisualScene({ root, id: 'reference', duration: 10, render: ({ state }) => { if (state) renders++; }, resize: ({ rect }) => { if (rect?.width === 640) resizes++; } }).mount({ x: 0 });
  scene.setLayerUpdater('vectors', () => layerUpdates++);
  scene.registerCleanup(() => cleanups++);
  scene.renderFrame(2, { x: 3 });
  assert.equal(scene.state().time, 2);
  assert.equal(renders, 2);
  assert.deepEqual([...scene.layers.keys()], ['vectors', 'measurements']);
  assert.equal(vector.style['--pve-layer-order'], String(PVE_LAYERS.indexOf('vectors')));
  assert.equal(layerUpdates, 1); assert.equal(resizes, 1);
  scene.setLayerVisibility('vectors', false);
  assert.equal(vector.classList.contains('pve-layer-hidden'), true);
  const laterVector = node('vectors'); scene.attach('vectors', laterVector);
  assert.equal(laterVector.classList.contains('pve-layer-hidden'), true);
  assert.equal(scene.detach('vectors', laterVector), true);
  scene.setPresentationMode(true);
  assert.equal(root.classList.contains('pve-presentation'), true);
  scene.destroy();
  assert.equal(scene.state().disposed, true);
  assert.equal(scene.state().mounted, false); assert.equal(cleanups, 1);
  assert.equal(root.dataset.pveScene, undefined);
});

test('VisualScene owns only one animation loop and cancels it on route disposal', () => {
  const scheduled = new Map(); let nextId = 0, cancelled = 0;
  const oldRequest = globalThis.requestAnimationFrame, oldCancel = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = callback => { const id = ++nextId; scheduled.set(id, callback); return id; };
  globalThis.cancelAnimationFrame = id => { if (scheduled.delete(id)) cancelled++; };
  try {
    const root = { dataset: {}, classList: classes(), querySelectorAll: () => [], getBoundingClientRect: () => ({ width: 10, height: 10 }) };
    const scene = new VisualScene({ root, id: 'clock', duration: 2 }).mount();
    scene.play(); scene.play();
    assert.equal(scheduled.size, 1);
    scene.destroy();
    assert.equal(scheduled.size, 0); assert.equal(cancelled, 1);
  } finally {
    globalThis.requestAnimationFrame = oldRequest; globalThis.cancelAnimationFrame = oldCancel;
  }
});

test('VisualScene mount and destroy can repeat 100 times without retaining observers or cleanup work', () => {
  const previousObserver = globalThis.ResizeObserver;
  let observed = 0, disconnected = 0, cleaned = 0;
  globalThis.ResizeObserver = class {
    observe() { observed++; }
    disconnect() { disconnected++; }
  };
  try {
    for (let index = 0; index < 100; index++) {
      const root = { dataset: {}, classList: classes(), querySelectorAll: () => [], getBoundingClientRect: () => ({ width: 640, height: 360 }) };
      const scene = new VisualScene({ root, id: `cycle-${index}` }).mount();
      scene.registerCleanup(() => cleaned++); scene.destroy(); scene.destroy();
      assert.equal(scene.state().mounted, false);
    }
  } finally { globalThis.ResizeObserver = previousObserver; }
  assert.deepEqual({ observed, disconnected, cleaned }, { observed: 100, disconnected: 100, cleaned: 100 });
});

test('Scene guide highlights the active apparatus and requires real evidence', () => {
  const target = node('interaction');
  const root = { dataset: {}, classList: classes(), querySelectorAll(selector) { return selector === '[data-pve-layer]' ? [target] : selector === '#handle' ? [target] : []; } };
  const scene = new VisualScene({ root, id: 'guided' }).mount();
  const guide = createSceneGuide(scene, [{ id: 'measure', target: '#handle', complete: evidence => evidence?.measurements >= 3 }]);
  guide.activate('measure');
  assert.equal(target.classList.contains('pve-highlight'), true);
  assert.equal(guide.complete({ measurements: 2 }), false);
  assert.equal(guide.complete({ measurements: 3 }), true);
  guide.destroy(); scene.destroy();
  assert.equal(target.classList.contains('pve-highlight'), false);
  assert.equal(PVE_LAYERS.includes('teacher'), true);
});
