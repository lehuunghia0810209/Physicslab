import { quantizeParameter } from '../core/direct-manipulation.js';

export const PVE_LAYERS = Object.freeze([
  'background', 'environment', 'apparatus', 'objects', 'effects', 'vectors',
  'measurements', 'annotations', 'interaction', 'teacher'
]);

const LAYER_ORDER = new Map(PVE_LAYERS.map((name, index) => [name, index]));
const noop = () => {};
const finite = (value, label) => {
  if (!Number.isFinite(value)) throw new RangeError(`${label} phải là số hữu hạn.`);
  return value;
};
const validBox = (box, label) => {
  if (!box || ![box.x, box.y, box.width, box.height].every(Number.isFinite) || box.width <= 0 || box.height <= 0) {
    throw new RangeError(`Khung ${label} không hợp lệ.`);
  }
  return Object.freeze({ x: box.x, y: box.y, width: box.width, height: box.height });
};

/** Pure world/scene/screen mapping. `viewport` is the SVG viewBox or canvas scene box. */
export function createCoordinateSpace({ world, viewport, screen = viewport, flipY = false }) {
  world = validBox(world, 'world');
  viewport = validBox(viewport, 'viewport');
  screen = validBox(screen, 'screen');
  const sx = viewport.width / world.width;
  const sy = viewport.height / world.height;
  const sceneToScreenScaleX = screen.width / viewport.width;
  const sceneToScreenScaleY = screen.height / viewport.height;
  const worldToScene = ({ x, y }) => {
    finite(x, 'Tọa độ x'); finite(y, 'Tọa độ y');
    return {
      x: viewport.x + (x - world.x) * sx,
      y: flipY ? viewport.y + viewport.height - (y - world.y) * sy : viewport.y + (y - world.y) * sy
    };
  };
  const sceneToWorld = ({ x, y }) => {
    finite(x, 'Tọa độ x'); finite(y, 'Tọa độ y');
    return {
      x: world.x + (x - viewport.x) / sx,
      y: flipY ? world.y + (viewport.y + viewport.height - y) / sy : world.y + (y - viewport.y) / sy
    };
  };
  const sceneToScreen = ({ x, y }) => {
    finite(x, 'Tọa độ x'); finite(y, 'Tọa độ y');
    return { x: screen.x + (x - viewport.x) * sceneToScreenScaleX, y: screen.y + (y - viewport.y) * sceneToScreenScaleY };
  };
  const screenToScene = ({ x, y }) => {
    finite(x, 'Tọa độ x'); finite(y, 'Tọa độ y');
    return { x: viewport.x + (x - screen.x) / sceneToScreenScaleX, y: viewport.y + (y - screen.y) / sceneToScreenScaleY };
  };
  return Object.freeze({
    world, viewport, screen,
    worldToView: worldToScene,
    viewToWorld: sceneToWorld,
    worldToScene,
    sceneToWorld,
    sceneToScreen,
    screenToScene,
    worldToScreen: point => sceneToScreen(worldToScene(point)),
    screenToWorld: point => sceneToWorld(screenToScene(point)),
    clampWorld({ x, y }) {
      finite(x, 'Tọa độ x'); finite(y, 'Tọa độ y');
      return { x: Math.max(world.x, Math.min(world.x + world.width, x)), y: Math.max(world.y, Math.min(world.y + world.height, y)) };
    }
  });
}

/** Resize a canvas without accumulating transforms; physics coordinates remain independent of DPR. */
export function configureHiDPICanvas(canvas, width, height, pixelRatio = globalThis.devicePixelRatio || 1) {
  [width, height, pixelRatio].forEach((value, index) => finite(value, `Kích thước canvas ${index + 1}`));
  if (!canvas || width <= 0 || height <= 0 || pixelRatio <= 0) throw new RangeError('Canvas hoặc tỉ lệ điểm ảnh không hợp lệ.');
  const ratio = Math.min(4, pixelRatio);
  const physicalWidth = Math.max(1, Math.round(width * ratio));
  const physicalHeight = Math.max(1, Math.round(height * ratio));
  if (canvas.width !== physicalWidth) canvas.width = physicalWidth;
  if (canvas.height !== physicalHeight) canvas.height = physicalHeight;
  if (canvas.style) { canvas.style.width = `${width}px`; canvas.style.height = `${height}px`; }
  const context = canvas.getContext?.('2d');
  context?.setTransform?.(ratio, 0, 0, ratio, 0, 0);
  return { width, height, pixelRatio: ratio, context };
}

export function mapDragValue(startValue, deltaPixels, spanPixels, { min, max, step }) {
  [startValue, deltaPixels, spanPixels, min, max, step].forEach((value, index) => finite(value, `Giá trị kéo ${index + 1}`));
  if (spanPixels <= 0 || max <= min || step <= 0) throw new RangeError('Khoảng kéo hoặc bước kéo không hợp lệ.');
  const raw = startValue + deltaPixels / spanPixels * (max - min);
  return quantizeParameter((raw - min) / (max - min), { min, max, step });
}

/** One-pointer scalar drag with grab offset, keyboard parity and deterministic cleanup. */
export function bindDragHandle(element, options) {
  const {
    axis = 'x', min, max, step, getValue, setValue, span,
    pause = noop, commit = noop, cancel = noop, disabled = () => false,
    formatValue = value => String(value), signal
  } = options || {};
  if (!element?.addEventListener || !['x', 'y'].includes(axis) || typeof getValue !== 'function' || typeof setValue !== 'function') {
    throw new TypeError('Cấu hình tay nắm kéo không hợp lệ.');
  }
  mapDragValue(min, 0, 1, { min, max, step });
  if (span !== undefined && typeof span !== 'function' && !(Number.isFinite(span) && span > 0)) throw new RangeError('Khoảng kéo không hợp lệ.');
  const controller = new AbortController();
  const eventSignal = controller.signal;
  let drag = null;
  const position = event => axis === 'x' ? event.clientX : -event.clientY;
  const setInteractionState = active => {
    element.classList?.toggle('pve-dragging', active);
    if (element.dataset) element.dataset.pveInteraction = active ? 'dragging' : 'idle';
  };
  const updateAccessibleValue = value => {
    element.setAttribute?.('aria-valuenow', String(value));
    element.setAttribute?.('aria-valuetext', formatValue(value));
  };
  const release = (pointerId, shouldCommit) => {
    if (!drag || pointerId !== drag.id) return;
    try { if (element.hasPointerCapture?.(pointerId)) element.releasePointerCapture?.(pointerId); } catch { /* detached target */ }
    drag = null;
    setInteractionState(false);
    if (shouldCommit) commit(); else cancel();
  };
  element.addEventListener('pointerdown', event => {
    if (drag || disabled() || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const current = getValue();
    finite(current, 'Giá trị tay nắm');
    pause();
    drag = { id: event.pointerId, position: position(event), value: current };
    element.setPointerCapture?.(event.pointerId);
    element.focus?.({ preventScroll: true });
    setInteractionState(true);
    event.preventDefault();
  }, { signal: eventSignal });
  element.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const pixels = typeof span === 'function' ? span() : span;
    const value = mapDragValue(drag.value, position(event) - drag.position, pixels, { min, max, step });
    setValue(value); updateAccessibleValue(value); event.preventDefault();
  }, { signal: eventSignal });
  element.addEventListener('pointerup', event => release(event.pointerId, true), { signal: eventSignal });
  element.addEventListener('pointercancel', event => release(event.pointerId, false), { signal: eventSignal });
  element.addEventListener('lostpointercapture', event => release(event.pointerId, true), { signal: eventSignal });
  element.addEventListener('keydown', event => {
    if (disabled() || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const current = getValue();
    const next = event.key === 'Home' ? min : event.key === 'End' ? max : current + (['ArrowRight', 'ArrowUp'].includes(event.key) ? step : -step);
    const value = quantizeParameter((next - min) / (max - min), { min, max, step });
    setValue(value); updateAccessibleValue(value); commit();
  }, { signal: eventSignal });
  const cleanup = () => {
    if (drag) release(drag.id, false);
    signal?.removeEventListener?.('abort', abortFromOwner);
    controller.abort();
  };
  const abortFromOwner = () => cleanup();
  eventSignal.addEventListener('abort', () => { drag = null; setInteractionState(false); }, { once: true });
  signal?.addEventListener?.('abort', abortFromOwner, { once: true });
  if (signal?.aborted) cleanup();
  return cleanup;
}

export class VisualScene {
  constructor({ root, id, duration = Infinity, fixedStep = 1 / 60, initialize = noop, update = noop, render = noop, resize = noop, reset = noop, destroy = noop } = {}) {
    if (!root?.querySelectorAll || !id) throw new TypeError('VisualScene cần root và id.');
    if (!(duration > 0) || !(fixedStep > 0)) throw new RangeError('Thời lượng cảnh không hợp lệ.');
    this.root = root; this.id = id; this.duration = duration; this.fixedStep = fixedStep;
    this.callbacks = { initialize, update, render, resize, reset, destroy };
    this.layers = new Map(); this.layerVisibility = new Map(); this.layerUpdaters = new Map();
    this.time = 0; this.rate = 1; this.playing = false; this.snapshot = null; this.selection = null;
    this.raf = 0; this.last = null; this.mounted = false; this.disposed = false;
    this.cleanups = new Set();
  }
  mount(initialState = null) {
    if (this.disposed) throw new Error('Cảnh đã bị hủy.');
    if (this.mounted) return this;
    this.mounted = true; this.root.classList?.add('pve-scene');
    if (this.root.dataset) this.root.dataset.pveScene = this.id;
    for (const node of this.root.querySelectorAll('[data-pve-layer]')) this.addLayer(node.dataset.pveLayer, node);
    this.lifecycle = new AbortController();
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); }, { signal: this.lifecycle.signal });
    if (typeof matchMedia === 'function') {
      this.motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
      const syncMotion = () => this.root.classList?.toggle('pve-reduced-motion', this.motionQuery.matches);
      this.motionQuery.addEventListener?.('change', syncMotion, { signal: this.lifecycle.signal }); syncMotion();
    }
    this.resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(entries => this.resize(entries[0]?.contentRect)) : null;
    this.resizeObserver?.observe(this.root);
    this.callbacks.initialize({ scene: this, state: initialState });
    this.resize();
    this.renderFrame(0, initialState);
    return this;
  }
  addLayer(name, node) {
    if (!LAYER_ORDER.has(name) || !node) throw new RangeError(`Lớp cảnh không hợp lệ: ${name}`);
    if (!this.layers.has(name)) this.layers.set(name, new Set());
    this.layers.get(name).add(node);
    node.style?.setProperty?.('--pve-layer-order', String(LAYER_ORDER.get(name)));
    if (node.dataset) node.dataset.pveLayerOrder = String(LAYER_ORDER.get(name));
    if (this.layerVisibility.has(name)) this.#applyLayerVisibility(name, this.layerVisibility.get(name), node);
    return node;
  }
  attach(name, node) { return this.addLayer(name, node); }
  detach(name, node) {
    const layer = this.layers.get(name); if (!layer) return false;
    const removed = layer.delete(node); if (!layer.size) this.layers.delete(name);
    return removed;
  }
  #applyLayerVisibility(name, visible, node) {
    node.classList?.toggle('pve-layer-hidden', !visible);
    node.setAttribute?.('aria-hidden', String(!visible));
    if (name === 'interaction' && !visible) node.setAttribute?.('inert', '');
    if (name === 'interaction' && visible) node.removeAttribute?.('inert');
  }
  setLayerVisibility(name, visible) {
    if (!LAYER_ORDER.has(name)) throw new RangeError(`Lớp cảnh không hợp lệ: ${name}`);
    visible = Boolean(visible); this.layerVisibility.set(name, visible);
    for (const node of this.layers.get(name) || []) this.#applyLayerVisibility(name, visible, node);
  }
  setLayerUpdater(name, update) {
    if (!LAYER_ORDER.has(name) || (update !== null && typeof update !== 'function')) throw new TypeError('Bộ cập nhật layer không hợp lệ.');
    if (update) this.layerUpdaters.set(name, update); else this.layerUpdaters.delete(name);
  }
  setPresentationMode(active) { this.root.classList?.toggle('pve-presentation', Boolean(active)); this.resize(); }
  highlight(target, active = true) {
    const nodes = typeof target === 'string' ? this.root.querySelectorAll(target) : [target];
    for (const node of nodes) node?.classList?.toggle('pve-highlight', Boolean(active));
  }
  select(target) {
    if (this.selection && this.selection !== target) this.selection.classList?.remove('pve-selected');
    this.selection = target || null; this.selection?.classList?.add('pve-selected'); return this.selection;
  }
  hitTest(clientX, clientY, { layers = ['interaction', 'objects', 'apparatus'] } = {}) {
    finite(clientX, 'Tọa độ con trỏ x'); finite(clientY, 'Tọa độ con trỏ y');
    const candidates = this.root.ownerDocument?.elementsFromPoint?.(clientX, clientY) || [];
    return candidates.find(node => {
      const owner = node.closest?.('[data-pve-layer]');
      return owner && this.root.contains?.(owner) && layers.includes(owner.dataset.pveLayer) && !owner.classList?.contains('pve-layer-hidden');
    }) || null;
  }
  registerCleanup(cleanup) { if (typeof cleanup !== 'function') throw new TypeError('Cleanup phải là hàm.'); this.cleanups.add(cleanup); return () => this.cleanups.delete(cleanup); }
  renderFrame(time, state = this.snapshot) {
    if (this.disposed) return;
    this.time = Math.max(0, Math.min(this.duration, finite(time, 'Thời gian cảnh')));
    this.snapshot = state;
    const frame = { scene: this, time: this.time, state };
    this.callbacks.render(frame);
    for (const name of PVE_LAYERS) if (this.layerVisibility.get(name) !== false) this.layerUpdaters.get(name)?.(frame);
    if (this.root.dataset) this.root.dataset.pveTime = String(Number(this.time.toFixed(4)));
  }
  render(time = this.time, state = this.snapshot) { this.renderFrame(time, state); }
  update(time, delta = 0) {
    const state = this.callbacks.update({ scene: this, time, delta, previous: this.snapshot });
    this.renderFrame(time, state === undefined ? this.snapshot : state); return this.snapshot;
  }
  tick = now => {
    if (!this.playing || this.disposed) return;
    const delta = this.last === null ? 0 : Math.min(.1, Math.max(0, (now - this.last) / 1000)) * this.rate;
    this.last = now; const time = Math.min(this.duration, this.time + delta);
    this.update(time, delta);
    if (time >= this.duration) this.pause(); else this.raf = this.schedule(this.tick);
  };
  schedule(callback) { return typeof requestAnimationFrame === 'function' ? requestAnimationFrame(callback) : setTimeout(() => callback(Date.now()), 16); }
  cancel(id) { if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id); else clearTimeout(id); }
  play() { if (this.playing || this.disposed) return; if (!this.mounted) throw new Error('Cảnh chưa được mount.'); this.playing = true; this.last = null; this.raf = this.schedule(this.tick); }
  resume() { this.play(); }
  pause() { if (this.raf) this.cancel(this.raf); this.raf = 0; this.last = null; this.playing = false; }
  seek(time) { this.pause(); this.update(time, 0); }
  step(delta = this.fixedStep) { finite(delta, 'Bước thời gian'); this.seek(this.time + delta); }
  setRate(rate) { finite(rate, 'Tốc độ'); if (rate <= 0) throw new RangeError('Tốc độ phải lớn hơn 0.'); this.rate = rate; }
  reset() { this.pause(); this.time = 0; this.snapshot = this.callbacks.reset({ scene: this }); this.renderFrame(0, this.snapshot); }
  resize(rect = this.root.getBoundingClientRect?.()) {
    if (this.disposed) return;
    const safeRect = rect && Number.isFinite(rect.width) && Number.isFinite(rect.height) ? rect : null;
    this.callbacks.resize({ scene: this, rect: safeRect, pixelRatio: Math.min(4, globalThis.devicePixelRatio || 1) });
  }
  state() { return { id: this.id, time: this.time, playing: this.playing, rate: this.rate, mounted: this.mounted, disposed: this.disposed }; }
  destroy() {
    if (this.disposed) return;
    this.pause(); this.lifecycle?.abort(); this.resizeObserver?.disconnect();
    for (const cleanup of [...this.cleanups].reverse()) { try { cleanup(); } catch { /* cleanup must continue */ } }
    this.cleanups.clear(); this.callbacks.destroy({ scene: this });
    this.selection?.classList?.remove('pve-selected'); this.selection = null;
    this.root.classList?.remove('pve-scene', 'pve-presentation', 'pve-reduced-motion');
    if (this.root.dataset) { delete this.root.dataset.pveScene; delete this.root.dataset.pveTime; }
    this.layers.clear(); this.layerUpdaters.clear(); this.mounted = false; this.disposed = true;
  }
}

export function createSceneGuide(scene, steps) {
  if (!(scene instanceof VisualScene) || !Array.isArray(steps) || !steps.length || steps.some(step => !step?.id || typeof step.complete !== 'function')) {
    throw new TypeError('Cấu hình hướng dẫn cảnh không hợp lệ.');
  }
  let active = null;
  return Object.freeze({
    activate(id) {
      const step = steps.find(item => item.id === id);
      if (!step) throw new RangeError(`Không có bước ${id}.`);
      if (active?.target) scene.highlight(active.target, false);
      active = step; if (step.target) scene.highlight(step.target, true); return step;
    },
    complete(evidence) { return Boolean(active?.complete(evidence)); },
    current() { return active?.id || null; },
    destroy() { if (active?.target) scene.highlight(active.target, false); active = null; }
  });
}
