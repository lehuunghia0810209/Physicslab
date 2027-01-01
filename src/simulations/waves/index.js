import './waves.css';
import { createWaveExperiment, WAVE_DEFAULTS } from '../../core/waves.js';
import { ROPE_LENGTH } from '../../core/lab-16-physics.js';
import { format } from '../../core/units.js';
import { GraphRenderer } from '../../engines/graph.js';
import { Timeline } from '../../engines/timeline.js';
import { path } from '../../engines/svg.js';
import { apparatusMarkup } from '../../engines/apparatus.js';
import { quantizeParameter, clampSceneValue } from '../../core/direct-manipulation.js';
import { holdTouchOnHandles } from '../../core/svg-touch-target.js';
import { VisualScene } from '../../engines/visual-engine.js';
import { computeWavelengthMarker } from './wave-visuals.js';

// Stage geometry on the 960×360 viewBox: rope, beads, instruments, probe and drag handlers share these constants.
const ROPE_X0 = 118;
const ROPE_X1 = 842;
const ROPE_SPAN = ROPE_X1 - ROPE_X0;
const ROPE_Y = 164;
const BENCH_Y = 308;
const WAVE_Y_SCALE = 33;
const SETTLE_MS = 140;

// The string fixes the propagation speed c; the source fixes f; λ = c/f follows. Model inputs stay (f, λ).
const SLIDERS = ['amplitude', 'frequency', 'speed', 'phase', 'phaseDifference'];
const sliderId = key => key === 'speed' ? 'wave-medium-speed' : `wave-${key}`; // #wave-speed is the readout
const UNITS = { amplitude: 'm', frequency: 'Hz', speed: 'm/s', phase: '°', phaseDifference: '°' };
const PULSE_FWHM_S = 2 * 0.125 * Math.sqrt(Math.LN2); // time width of the Gaussian pulse in ropeDisplacement
const markedMetresFor = length => length <= 8.5 ? [1.5, 4.0, 6.5] : [2.5, 5.0, 7.5];
const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const lerp = (a, b, t) => t >= 1 ? b : a + (b - a) * t;

function sampleCountFor(length, params) {
  const cycles = params.mode === 'pulse' ? 10 : Math.max(1, length / Math.max(0.1, params.wavelength));
  return Math.min(720, Math.max(180, Math.ceil(cycles * 24)));
}

function localAmplitudeFor(model, params, x, currentY) {
  const A = params.amplitude;
  if (params.mode === 'standing') return 2 * A * Math.abs(Math.sin(model.waveNumber * x));
  if (params.mode === 'interference') return 2 * A * Math.abs(Math.cos((params.phaseDifference * Math.PI) / 360));
  return Math.max(A, Math.abs(currentY));
}

function setAttr(el, name, value) {
  if (!el) return;
  const str = String(value);
  if (el.getAttribute(name) !== str) el.setAttribute(name, str);
}

function setText(el, value) {
  if (!el) return;
  const str = String(value);
  if (el.textContent !== str) el.textContent = str;
}

function setStyleDisplay(el, value) {
  if (el && el.style.display !== value) el.style.display = value;
}

function resampleArray(src, count) {
  const out = new Float64Array(count);
  if (!src || src.length === 0) return out;
  if (src.length === count) { out.set(src); return out; }
  const maxSrc = src.length - 1;
  const maxOut = Math.max(1, count - 1);
  for (let i = 0; i < count; i++) {
    const pos = (i / maxOut) * maxSrc;
    const lo = Math.floor(pos);
    const hi = Math.min(maxSrc, lo + 1);
    const f = pos - lo;
    out[i] = src[lo] + (src[hi] - src[lo]) * f;
  }
  return out;
}

export function mount(main, context) {
  const { progress } = context;
  const id = 'wave-on-string';
  const defaults = { ...WAVE_DEFAULTS, mode: 'pulse', boundary: 'fixed', probePosition: 2 };
  let params = { ...defaults };
  let savedTime = 0;
  const saved = progress.get().sessions[id];
  if (saved?.parameters) {
    try {
      const restored = createWaveExperiment({ ...defaults, ...saved.parameters });
      params = { ...defaults, ...saved.parameters, ...restored.parameters };
      savedTime = Number.isFinite(saved.time) ? saved.time : 0;
    } catch {
      params = { ...defaults };
    }
  }
  let model = createWaveExperiment(params);
  progress.visit(id, 'Khám phá sóng truyền trên dây');

  const driverSprite = apparatusMarkup('wave-driver', ROPE_X0, BENCH_Y - 110, { scale: 0.78 });
  const endPostSprite = apparatusMarkup('end-post', ROPE_X1, ROPE_Y, { scale: 0.96 });
  const standSprite = apparatusMarkup('stand', ROPE_X1 + 17.1, BENCH_Y - 2, { scale: 0.57 });

  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">Sóng · Lớp 11</p><h1>Sóng trên dây</h1><p>Kéo nguồn để tạo xung, dời đầu dò trên thước và quan sát sóng phản xạ tại đầu cố định hoặc tự do.</p></div><a class="button secondary" href="#/simulations">Thư viện mô phỏng</a></div>
    <div class="wave-layout"><section class="wave-viewport panel"><div class="wave-toolbar"><span class="wave-mode-status" id="wave-scene-mode">Xung sóng · đầu cố định</span><strong id="wave-time">t = 0 s</strong></div>
      <svg id="wave-scene" viewBox="0 0 960 360" role="group" aria-label="Dây sóng có nguồn điều khiển, đầu phản xạ và đầu dò di chuyển được">
        <defs>
          <linearGradient id="wave-wall-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" style="stop-color:var(--wave-wall-top)"/><stop offset="100%" style="stop-color:var(--wave-wall-bot)"/></linearGradient>
          <linearGradient id="wave-bench-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" style="stop-color:var(--wave-bench-hi)"/><stop offset="100%" style="stop-color:var(--wave-bench-mid)"/></linearGradient>
          <linearGradient id="wave-bench-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" style="stop-color:var(--wave-bench-edge)"/><stop offset="100%" style="stop-color:var(--wave-bench-deep)"/></linearGradient>
          <linearGradient id="wave-rod-grad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#6d7679"/><stop offset="35%" stop-color="#eef2f3"/><stop offset="70%" stop-color="#96a0a3"/><stop offset="100%" stop-color="#4e5659"/></linearGradient>
          <radialGradient id="wave-shadow-grad" cx="50%" cy="50%" r="50%"><stop offset="25%" stop-color="#0b1010" stop-opacity="0.3"/><stop offset="100%" stop-color="#0b1010" stop-opacity="0"/></radialGradient>
        </defs>
        <g class="wave-room" data-pve-layer="environment" aria-hidden="true">
          <rect x="0" y="0" width="960" height="${BENCH_Y}" fill="url(#wave-wall-grad)"/>
          <rect x="0" y="${BENCH_Y - 14}" width="960" height="14" fill="url(#wave-bench-top)"/>
          <rect x="0" y="${BENCH_Y}" width="960" height="${360 - BENCH_Y}" fill="url(#wave-bench-front)"/>
          <line class="wave-bench-rim" x1="0" y1="${BENCH_Y}" x2="960" y2="${BENCH_Y}"/>
          <g id="wave-ruler" class="wave-ruler"></g>
        </g>
        <line class="wave-axis" data-pve-layer="environment" x1="${ROPE_X0}" y1="${ROPE_Y}" x2="${ROPE_X1}" y2="${ROPE_Y}"/>
        <g id="wave-element-traces" class="wave-element-traces" data-pve-layer="measurements" aria-hidden="true"></g>
        <path id="wave-envelope" class="wave-envelope" data-pve-layer="environment" aria-hidden="true"></path>
        <g id="wave-driver" class="wave-driver" data-pve-layer="apparatus" aria-hidden="true">
          <ellipse cx="${ROPE_X0}" cy="${BENCH_Y - 1}" rx="56" ry="6.5" fill="url(#wave-shadow-grad)"/>
          <rect id="wave-driver-rod" x="${ROPE_X0 - 3}" y="${ROPE_Y}" width="6" height="${BENCH_Y - 108 - ROPE_Y}" fill="url(#wave-rod-grad)" rx="1.5"/>
          ${driverSprite}
        </g>
        <g id="wave-end-fixed" class="wave-end" data-pve-layer="apparatus" aria-hidden="true">
          <ellipse cx="${ROPE_X1 + 21}" cy="${BENCH_Y - 1}" rx="48" ry="6" fill="url(#wave-shadow-grad)"/>
          ${endPostSprite}
        </g>
        <g id="wave-end-free" class="wave-end" data-pve-layer="apparatus" aria-hidden="true">
          <ellipse cx="${ROPE_X1 + 28}" cy="${BENCH_Y - 1}" rx="50" ry="6" fill="url(#wave-shadow-grad)"/>
          ${standSprite}
          <ellipse id="wave-end-ring" class="wave-ring" cx="${ROPE_X1}" cy="${ROPE_Y}" rx="11" ry="5"/>
        </g>
        <g class="wave-rope" data-pve-layer="objects">
          <path id="wave-profile" class="wave-profile"></path>
        </g>
        <g id="wave-beads" class="wave-beads" data-pve-layer="objects" aria-hidden="true"></g>
        <g id="wave-dims" class="wave-dims" data-pve-layer="measurements" aria-hidden="true">
          <g id="wave-lambda" class="wave-dim"><line class="wave-lambda-drop"/><line class="wave-lambda-drop"/><line class="wave-dim-line"/><path class="wave-dim-arrow"/><path class="wave-dim-arrow"/><line class="wave-dim-tick"/><line class="wave-dim-tick"/><text class="wave-dim-label"><tspan class="qty">λ</tspan><tspan class="wave-dim-val"></tspan></text></g>
          <g id="wave-amp" class="wave-dim"><line class="wave-dim-line"/><text class="wave-dim-label"><tspan class="qty wave-dim-val"></tspan></text></g>
          <g id="wave-nodes"></g>
        </g>
        <line id="wave-probe-line" class="wave-probe-line" data-pve-layer="measurements" x1="299" y1="34" x2="299" y2="${BENCH_Y}"/>
        <path id="wave-probe-needle" class="wave-probe-needle" data-pve-layer="measurements" d="M293,300 L305,300 L299,310 Z" aria-hidden="true"/>
        <circle id="wave-probe" class="wave-probe" data-pve-layer="measurements" cx="299" cy="${ROPE_Y}" r="6.5"/>
        <g id="wave-probe-control" class="wave-control" data-pve-layer="interaction" data-wave-drag="probe" role="slider" tabindex="0" aria-label="Vị trí đầu dò" aria-valuemin="0" aria-valuemax="8" aria-valuenow="2">
          <circle class="wave-hit-target" cx="299" cy="332" r="68"/>
          <circle class="wave-handle" cx="299" cy="336" r="10"/>
          <circle class="wave-handle-core" cx="299" cy="336" r="3"/>
        </g>
        <g id="wave-source-control" class="wave-control" data-pve-layer="interaction" data-wave-drag="source" role="slider" tabindex="0" aria-label="Biên độ nguồn" aria-valuemin="0.1" aria-valuemax="2" aria-valuenow="0.5">
          <circle class="wave-hit-target" id="wave-source-hit" cx="${ROPE_X0}" cy="${ROPE_Y}" r="68"/>
          <circle class="wave-source-handle" id="wave-source-handle" cx="${ROPE_X0}" cy="${ROPE_Y}" r="10"/>
          <circle class="wave-handle-core" id="wave-source-core" cx="${ROPE_X0}" cy="${ROPE_Y}" r="3"/>
        </g>
        <text id="wave-length-label" class="sr-only" x="${ROPE_X1}" y="352">8 m</text>
      </svg>
      <p class="wave-legend" aria-hidden="true"><span class="lg-bead">Hạt cách nhau 0,5 m: chỉ dao động lên – xuống</span><span class="lg-mark">3 hạt đánh dấu (biên độ và vận tốc đứng)</span><span class="lg-dir">Chiều truyền sóng →</span></p>
      <p class="wave-gesture-hint" id="wave-gesture-hint">Kéo nút nguồn lên hoặc xuống rồi thả để phát xung. Kéo con trỏ trên thước để dời đầu dò.</p>
      <div class="wave-playback"><button class="button primary" id="wave-launch">Phát xung</button><button class="button secondary" id="play">Chạy</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
      <div class="wave-readouts"><div><span>Biên độ thành phần A</span><strong id="wave-amplitude-value"></strong><small>m</small></div><div id="wave-frequency-cell"><span>Tần số f</span><strong id="wave-frequency-value"></strong><small>Hz</small></div><div id="wave-wavelength-cell"><span>Bước sóng λ = v/f</span><strong id="wave-wavelength-value"></strong><small>m</small></div><div id="wave-pulse-cell"><span>Độ rộng xung (nửa cực đại)</span><strong id="wave-pulse-width"></strong><small>m</small></div><div><span>Tốc độ truyền sóng</span><strong id="wave-speed"></strong><small>m/s</small></div><div><span>Li độ tại đầu dò</span><strong id="wave-displacement"></strong><small>m</small></div><div><span>Vận tốc dao động</span><strong id="wave-particle-velocity"></strong><small>m/s</small></div></div>
      <label class="timeline-label" for="scrubber">Thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Thời điểm trong mô phỏng"></section>
    <aside class="panel wave-parameters"><h2>Thông số sóng</h2><label class="wave-mode" for="wave-mode"><span>Kiểu khám phá</span><select id="wave-mode" aria-label="Kiểu khám phá sóng"><option value="pulse">Xung và phản xạ</option><option value="harmonic">Nguồn rung tuần hoàn</option><option value="traveling">Sóng truyền lí tưởng</option><option value="standing">Sóng dừng</option><option value="interference">Giao thoa hai sóng</option></select></label><label class="wave-mode" id="wave-boundary-field" for="wave-boundary"><span>Điều kiện biên</span><select id="wave-boundary" aria-label="Điều kiện biên"><option value="fixed">Đầu cố định · đảo dấu</option><option value="free">Đầu tự do · không đảo dấu</option></select></label>${[
      ['amplitude', 'Biên độ', 0.1, 2, 0.1, 'm'],
      ['frequency', 'Tần số nguồn f', 0.5, 5, 0.1, 'Hz'],
      ['speed', 'Tốc độ truyền sóng v (do dây quy định)', 1, 10, 0.1, 'm/s'],
      ['phase', 'Pha ban đầu', -180, 180, 5, '°'],
      ['phaseDifference', 'Độ lệch pha hai nguồn', -180, 180, 5, '°']
    ].map(([key, label, min, max, step, unit]) => `<label class="wave-parameter" for="${sliderId(key)}"><span>${label}</span><strong data-wave-param="${key}"></strong><input id="${sliderId(key)}" type="range" min="${min}" max="${max}" step="${step}" value="${key === 'speed' ? params.frequency * params.wavelength : params[key]}" aria-label="${label}"></label>`).join('')}
      <p id="wave-equation" class="wave-equation"></p><p id="wave-assumption" class="wave-assumption"></p></aside></div>
    <section class="wave-graphs"><div class="section-heading"><div><h2 id="wave-graph-title">Dao động tại đầu dò</h2><p>Đồ thị theo thời gian của li độ và vận tốc phần tử dây tại vị trí đầu dò.</p></div></div><div class="graphs-grid"><article class="graph-card" id="graph-displacement"></article><article class="graph-card" id="graph-particleVelocity"></article></div></section>`;

  const $ = selector => main.querySelector(selector);
  const graphs = [
    new GraphRenderer($('#graph-displacement'), { key: 'displacement', label: 'Li độ đầu dò · u–t', unit: 'm', role: 'teal' }),
    new GraphRenderer($('#graph-particleVelocity'), { key: 'particleVelocity', label: 'Vận tốc dao động của phần tử · theo t', unit: 'm/s', role: 'blue' })
  ];
  const waveScene = $('#wave-scene');
  const play = $('#play');
  const scrubber = $('#scrubber');
  const profileEl = $('#wave-profile');
  const driverEl = $('#wave-driver');
  const driverRodEl = $('#wave-driver-rod');
  const endFixedEl = $('#wave-end-fixed');
  const endFreeEl = $('#wave-end-free');
  const endRingEl = $('#wave-end-ring');
  const envelopeEl = $('#wave-envelope');
  const probeEl = $('#wave-probe');
  const probeLineEl = $('#wave-probe-line');
  const probeNeedleEl = $('#wave-probe-needle');
  const probeControlEl = $('#wave-probe-control');
  const probeControlCircles = [...probeControlEl.querySelectorAll('circle')];
  const sourceControlEl = $('#wave-source-control');
  const sourceEls = ['#wave-source-hit', '#wave-source-handle', '#wave-source-core'].map(sel => $(sel));
  const lengthLabelEl = $('#wave-length-label');
  const waveTimeEl = $('#wave-time');
  const durationLabelEl = $('#duration-label');
  const speedReadoutEl = $('#wave-speed');
  const dispReadoutEl = $('#wave-displacement');
  const velReadoutEl = $('#wave-particle-velocity');
  const graphTitleEl = $('#wave-graph-title');
  const lgDirEl = $('.wave-legend .lg-dir');
  const equationEl = $('#wave-equation');
  const assumptionEl = $('#wave-assumption');
  const modeSelectEl = $('#wave-mode');
  const boundarySelectEl = $('#wave-boundary');
  const launchBtnEl = $('#wave-launch');
  const sceneModeEl = $('#wave-scene-mode');
  const gestureHintEl = $('#wave-gesture-hint');
  const ampValueEl = $('#wave-amplitude-value');
  const freqValueEl = $('#wave-frequency-value');
  const lambdaValueEl = $('#wave-wavelength-value');
  const pulseWidthEl = $('#wave-pulse-width');
  const freqCellEl = $('#wave-frequency-cell');
  const lambdaCellEl = $('#wave-wavelength-cell');
  const pulseCellEl = $('#wave-pulse-cell');
  const boundaryFieldEl = $('#wave-boundary-field');
  const sliderInputs = Object.fromEntries(SLIDERS.map(key => [key, $(`#${sliderId(key)}`)]));
  const sliderOutputs = Object.fromEntries(SLIDERS.map(key => [key, $(`[data-wave-param="${key}"]`)]));

  const scene = new VisualScene({ root: waveScene, id, duration: model.duration }).mount();
  context.visualScene = scene;
  const timeline = new Timeline(model.duration, frame, () => { progress.complete(id); persist(); });
  const abort = new AbortController();
  const bind = (selector, event, handler) => $(selector).addEventListener(event, handler, { signal: abort.signal });
  const isRopeMode = () => params.mode === 'pulse' || params.mode === 'harmonic';
  let sourcePreviewY = null;
  let settleRaf = 0;
  let lastVisual = null;

  function cancelSettle() {
    if (settleRaf) { cancelAnimationFrame(settleRaf); settleRaf = 0; }
  }

  function persist() { progress.session(id, { parameters: { ...params }, time: timeline.state.get().time }); }
  function equation() {
    const medium = `v = ${format(model.speed)} m/s (do dây) · λ = v/f = ${format(params.wavelength)} m`;
    if (params.mode === 'pulse') return `Xung truyền với v = ${format(model.speed)} m/s (do dây quy định) · kích thích ≈ ${format(PULSE_FWHM_S)} s → độ rộng xung ≈ v·Δt = ${format(model.speed * PULSE_FWHM_S)} m · phản xạ ${params.boundary === 'fixed' ? 'đảo dấu' : 'không đảo dấu'}`;
    if (params.mode === 'harmonic') return `u(x,t) = A sin[2πf(t − x/v)] sau khi mặt sóng tới · ${medium}`;
    if (params.mode === 'standing') return `u = 2A sin(kx) cos(ωt + φ) · Nút sóng cách nhau λ/2 · ${medium}`;
    if (params.mode === 'interference') return `u = u₁ + u₂ · Aᵣ = 2A|cos(Δφ/2)| · ${medium}`;
    return `u = A sin(kx − ωt + φ) · ${medium} · T = 1/f = ${format(model.period)} s`;
  }
  function renderEquation() {
    setText(equationEl, params.mode === 'pulse' ? equation() : `${equation()} · k = 2π/λ = ${format(model.waveNumber)} rad/m`);
    setText(assumptionEl, isRopeMode()
      ? `Dây 1D lí tưởng, không tán sắc: tốc độ truyền sóng v chỉ do dây quy định, đổi tần số nguồn thì λ = v/f đổi theo còn v giữ nguyên. Đầu ${params.boundary === 'fixed' ? 'cố định có li độ bằng 0 và xung phản xạ đảo dấu' : 'tự do phản xạ không đảo dấu'}. Chuyển động phần tử vuông góc với hướng truyền năng lượng.`
      : params.mode === 'standing'
      ? 'Sóng dừng là chồng chất hai sóng cùng tần số, biên độ truyền ngược chiều; nút cố định và bụng dao động mạnh nhất. Trên dây dài L có hai đầu cố định, sóng dừng chỉ hình thành khi L = nλ/2 (n = 1, 2, 3…); ở đây biểu diễn dạng lí tưởng u = 2A sin kx cos ωt.'
      : params.mode === 'interference'
        ? `Hai nguồn kết hợp cùng biên độ, tần số, truyền cùng chiều; độ lệch pha Δφ = ${format(params.phaseDifference)}°.`
        : 'Các phần tử môi trường dao động quanh vị trí cân bằng; sóng truyền mang năng lượng, không mang vật chất đi theo.');
    sliderInputs.phaseDifference.parentElement.hidden = params.mode !== 'interference';
    sliderInputs.phase.parentElement.hidden = isRopeMode();
    const pulse = params.mode === 'pulse';
    sliderInputs.frequency.parentElement.hidden = pulse;
    freqCellEl.hidden = pulse;
    lambdaCellEl.hidden = pulse;
    pulseCellEl.hidden = !pulse;
    setText(pulseWidthEl, format(model.speed * PULSE_FWHM_S));
    boundaryFieldEl.hidden = !isRopeMode();
    launchBtnEl.hidden = !isRopeMode();
    setText(launchBtnEl, params.mode === 'pulse' ? 'Phát xung' : 'Khởi động nguồn');
    boundarySelectEl.value = params.boundary;
    setText(sceneModeEl, params.mode === 'pulse'
      ? `Xung sóng · đầu ${params.boundary === 'fixed' ? 'cố định' : 'tự do'}`
      : params.mode === 'harmonic'
        ? `Nguồn tuần hoàn · đầu ${params.boundary === 'fixed' ? 'cố định' : 'tự do'}`
        : params.mode === 'standing' ? 'Sóng dừng' : params.mode === 'interference' ? 'Giao thoa hai sóng' : 'Sóng truyền lí tưởng');
    setText(gestureHintEl, isRopeMode()
      ? 'Kéo nút nguồn lên hoặc xuống rồi thả để phát sóng. Kéo con trỏ trên thước để dời đầu dò.'
      : 'Kéo nút nguồn lên hoặc xuống để đổi biên độ. Kéo con trỏ trên thước để quan sát phần tử khác.');
  }

  const SVGNS = 'http://www.w3.org/2000/svg';
  const beadLayer = $('#wave-beads');
  const traceLayer = $('#wave-element-traces');
  const rulerLayer = $('#wave-ruler');
  let beadsLength = 0;
  let beads = [];
  let markedNodes = [];

  function ensureBeadsAndRuler(length) {
    if (beadsLength === length) return;
    beadsLength = length;
    const markedSet = new Set(markedMetresFor(length));
    beadLayer.replaceChildren();
    traceLayer.replaceChildren();
    beads = [];
    markedNodes = [];

    // One bead per half metre; moves strictly vertically along fixed x.
    for (let m = 0.5; m < length - 1e-6; m += 0.5) {
      const mClean = Math.round(m * 2) / 2;
      const marked = markedSet.has(mClean);
      const xPx = ROPE_X0 + (mClean / length) * ROPE_SPAN;
      const bead = document.createElementNS(SVGNS, 'circle');
      bead.setAttribute('class', marked ? 'wave-bead is-followed' : 'wave-bead');
      bead.setAttribute('cx', xPx.toFixed(2));
      bead.setAttribute('cy', String(ROPE_Y));
      bead.setAttribute('r', marked ? '6.6' : '5.2');
      beadLayer.append(bead);
      beads.push({ m: mClean, idx: Math.round(mClean * 2), xPx, el: bead, marked });

      if (marked) {
        const g = document.createElementNS(SVGNS, 'g');
        g.setAttribute('class', 'wave-mark-group');
        const rangeLine = document.createElementNS(SVGNS, 'line');
        rangeLine.setAttribute('class', 'wave-follow-span');
        rangeLine.setAttribute('x1', xPx.toFixed(1));
        rangeLine.setAttribute('x2', xPx.toFixed(1));
        const capTop = document.createElementNS(SVGNS, 'line');
        capTop.setAttribute('class', 'wave-follow-cap');
        capTop.setAttribute('x1', (xPx - 4.5).toFixed(1));
        capTop.setAttribute('x2', (xPx + 4.5).toFixed(1));
        const capBot = document.createElementNS(SVGNS, 'line');
        capBot.setAttribute('class', 'wave-follow-cap');
        capBot.setAttribute('x1', (xPx - 4.5).toFixed(1));
        capBot.setAttribute('x2', (xPx + 4.5).toFixed(1));
        const velLine = document.createElementNS(SVGNS, 'line');
        velLine.setAttribute('class', 'wave-vel-line');
        velLine.setAttribute('x1', xPx.toFixed(1));
        velLine.setAttribute('x2', xPx.toFixed(1));
        const velHead = document.createElementNS(SVGNS, 'path');
        velHead.setAttribute('class', 'wave-vel-head');
        g.append(rangeLine, capTop, capBot, velLine, velHead);
        traceLayer.append(g);
        markedNodes.push({ m: mClean, idx: Math.round(mClean * 2), xPx, rangeLine, capTop, capBot, velLine, velHead });
      }
    }

    // Engraved steel metre rule along the front edge of the bench.
    const parts = [`<rect class="wave-rule-bar" x="${ROPE_X0 - 16}" y="${BENCH_Y + 2}" width="${ROPE_SPAN + 48}" height="24" rx="2"/>`];
    const totalSub = Math.round(length * 2);
    for (let i = 0; i <= totalSub; i++) {
      const m = i * 0.5;
      const x = ROPE_X0 + (m / length) * ROPE_SPAN;
      const major = i % 2 === 0;
      parts.push(`<line class="wave-rule-tick${major ? ' is-major' : ''}" x1="${x.toFixed(1)}" y1="${BENCH_Y + 2}" x2="${x.toFixed(1)}" y2="${BENCH_Y + (major ? 12 : 7)}"/>`);
      if (major) parts.push(`<text class="wave-rule-num" x="${x.toFixed(1)}" y="${BENCH_Y + 22}" text-anchor="middle">${format(m, 0)}</text>`);
    }
    parts.push(`<text class="wave-rule-unit" x="${ROPE_X1 + 20}" y="${BENCH_Y + 21}" text-anchor="middle">m</text>`);
    rulerLayer.innerHTML = parts.join('');
  }

  const dim = selector => {
    const group = $(selector);
    return {
      group,
      line: group.querySelector('.wave-dim-line'),
      ticks: group.querySelectorAll('.wave-dim-tick'),
      drops: group.querySelectorAll('.wave-lambda-drop'),
      arrows: group.querySelectorAll('.wave-dim-arrow'),
      label: group.querySelector('.wave-dim-label'),
      val: group.querySelector('.wave-dim-val')
    };
  };
  const lambdaDim = dim('#wave-lambda'), ampDim = dim('#wave-amp'), nodeLayer = $('#wave-nodes');

  function updateStandingAndDims(state, sceneX, length) {
    const k = model.waveNumber, A = params.amplitude, lambda = params.wavelength;
    const marker = computeWavelengthMarker({
      mode: params.mode, amplitude: A, wavelength: lambda, frequency: params.frequency,
      phase: params.phase, phaseDifference: params.phaseDifference, time: state.time, length
    });
    setStyleDisplay(lambdaDim.group, marker ? '' : 'none');
    setStyleDisplay(ampDim.group, marker && marker.crestX !== null && !marker.isReference ? '' : 'none');
    if (marker) {
      const x1 = sceneX(marker.x1), x2 = sceneX(marker.x2);
      const anchorSvgY = ROPE_Y - marker.anchorY * WAVE_Y_SCALE;
      const peakY = ROPE_Y - marker.amplitudeValue * WAVE_Y_SCALE;
      const y = marker.isReference ? 42 : Math.max(30, Math.min(peakY - 20, 74));
      const midX = (x1 + x2) / 2;
      const x1s = x1.toFixed(1), x2s = x2.toFixed(1), ys = y.toFixed(1);
      setAttr(lambdaDim.line, 'x1', x1s); setAttr(lambdaDim.line, 'x2', x2s);
      setAttr(lambdaDim.line, 'y1', ys); setAttr(lambdaDim.line, 'y2', ys);
      setAttr(lambdaDim.ticks[0], 'x1', x1s); setAttr(lambdaDim.ticks[0], 'x2', x1s);
      setAttr(lambdaDim.ticks[0], 'y1', (y - 6).toFixed(1)); setAttr(lambdaDim.ticks[0], 'y2', (y + 6).toFixed(1));
      setAttr(lambdaDim.ticks[1], 'x1', x2s); setAttr(lambdaDim.ticks[1], 'x2', x2s);
      setAttr(lambdaDim.ticks[1], 'y1', (y - 6).toFixed(1)); setAttr(lambdaDim.ticks[1], 'y2', (y + 6).toFixed(1));
      setAttr(lambdaDim.arrows[0], 'd', `M${x1s},${ys} l7,-3.2 v6.4 Z`);
      setAttr(lambdaDim.arrows[1], 'd', `M${x2s},${ys} l-7,-3.2 v6.4 Z`);
      if (marker.isReference) {
        setAttr(lambdaDim.drops[0], 'visibility', 'hidden');
        setAttr(lambdaDim.drops[1], 'visibility', 'hidden');
      } else {
        setAttr(lambdaDim.drops[0], 'visibility', 'visible');
        setAttr(lambdaDim.drops[0], 'x1', x1s); setAttr(lambdaDim.drops[0], 'x2', x1s);
        setAttr(lambdaDim.drops[0], 'y1', ys); setAttr(lambdaDim.drops[0], 'y2', anchorSvgY.toFixed(1));
        setAttr(lambdaDim.drops[1], 'visibility', 'visible');
        setAttr(lambdaDim.drops[1], 'x1', x2s); setAttr(lambdaDim.drops[1], 'x2', x2s);
        setAttr(lambdaDim.drops[1], 'y1', ys); setAttr(lambdaDim.drops[1], 'y2', anchorSvgY.toFixed(1));
      }
      setAttr(lambdaDim.label, 'x', midX.toFixed(1));
      setAttr(lambdaDim.label, 'y', (y - 9).toFixed(1));
      setText(lambdaDim.val, ` = ${format(lambda)} m`);
      if (marker.crestX !== null && !marker.isReference) {
        const xc = sceneX(marker.crestX), crestY = ROPE_Y - marker.amplitudeValue * WAVE_Y_SCALE;
        setAttr(ampDim.line, 'x1', xc.toFixed(1)); setAttr(ampDim.line, 'x2', xc.toFixed(1));
        setAttr(ampDim.line, 'y1', String(ROPE_Y)); setAttr(ampDim.line, 'y2', crestY.toFixed(1));
        setAttr(ampDim.label, 'x', (xc + 8).toFixed(1));
        setAttr(ampDim.label, 'y', ((ROPE_Y + crestY) / 2 + 5).toFixed(1));
        setText(ampDim.val, marker.amplitudeLabel);
      }
    }

    // Standing wave envelope + node (N) & antinode (B) markers strictly from the model.
    lgDirEl.hidden = params.mode === 'standing';
    const envelopeKey = `${lambda}|${A}|${length}`;
    if (params.mode === 'standing') {
      if (envelopeEl.dataset.key !== envelopeKey) {
        envelopeEl.dataset.key = envelopeKey;
        const envCount = sampleCountFor(length, params);
        const upper = [], lower = [];
        for (let i = 0; i <= envCount; i++) {
          const x = length * i / envCount;
          const e = 2 * A * Math.abs(Math.sin(k * x)) * WAVE_Y_SCALE;
          upper.push([sceneX(x), ROPE_Y - e]);
          lower.push([sceneX(x), ROPE_Y + e]);
        }
        setAttr(envelopeEl, 'd', `${path(upper)} ${path(lower)}`);
      }
      if (nodeLayer.dataset.key !== envelopeKey) {
        nodeLayer.dataset.key = envelopeKey;
        nodeLayer.replaceChildren();
        const halfPx = (lambda / 2) * ROPE_SPAN / length;
        const showLabels = halfPx >= 36;
        const antiEnvPx = 2 * A * WAVE_Y_SCALE;
        const antiDotY = Math.min(BENCH_Y - 18, ROPE_Y + antiEnvPx);
        const antiLabelY = antiEnvPx > 105 ? ROPE_Y + antiEnvPx - 8 : Math.min(BENCH_Y - 8, antiDotY + 16);
        for (let x = 0; x <= length + 1e-9; x += lambda / 2) {
          const nx = sceneX(x).toFixed(1);
          const c = document.createElementNS(SVGNS, 'circle');
          c.setAttribute('cx', nx); c.setAttribute('cy', String(ROPE_Y));
          c.setAttribute('r', '3.5'); c.setAttribute('class', 'wave-node-dot');
          nodeLayer.append(c);
          if (showLabels) {
            const t = document.createElementNS(SVGNS, 'text');
            t.setAttribute('x', nx); t.setAttribute('y', String(ROPE_Y + 19));
            t.setAttribute('text-anchor', 'middle'); t.setAttribute('class', 'wave-node-label');
            t.textContent = 'N';
            nodeLayer.append(t);
          }
        }
        for (let x = lambda / 4; x <= length + 1e-9; x += lambda / 2) {
          const bx = sceneX(x).toFixed(1);
          const c = document.createElementNS(SVGNS, 'circle');
          c.setAttribute('cx', bx); c.setAttribute('cy', antiDotY.toFixed(1));
          c.setAttribute('r', '3.2'); c.setAttribute('class', 'wave-antinode-dot');
          nodeLayer.append(c);
          if (showLabels) {
            const t = document.createElementNS(SVGNS, 'text');
            t.setAttribute('x', bx); t.setAttribute('y', antiLabelY.toFixed(1));
            t.setAttribute('text-anchor', 'middle'); t.setAttribute('class', 'wave-antinode-label');
            t.textContent = 'B';
            nodeLayer.append(t);
          }
        }
      }
    } else {
      if (envelopeEl.dataset.key) { envelopeEl.removeAttribute('d'); envelopeEl.dataset.key = ''; }
      if (nodeLayer.dataset.key) { nodeLayer.dataset.key = ''; nodeLayer.replaceChildren(); }
    }
  }

  function buildVisualSnapshot(time, state) {
    const length = model.length ?? 10;
    const sceneX = position => ROPE_X0 + (position / length) * ROPE_SPAN;
    ensureBeadsAndRuler(length);

    const sampleCount = sampleCountFor(length, params);
    const points = model.profile(time, sampleCount);
    const pointsY = new Float64Array(points.length);
    for (let i = 0; i < points.length; i++) pointsY[i] = ROPE_Y - points[i].y * WAVE_Y_SCALE;

    const beadCount = Math.round(length * 2);
    const beadPts = model.profile(time, beadCount);
    const beadY = beads.map(item => ROPE_Y - beadPts[item.idx].y * WAVE_Y_SCALE);

    // Compute exact vertical velocity vy for the 3 marked beads from the model.
    const eps = 1e-3;
    const tBefore = Math.max(0, state.time - eps);
    const tAfter = Math.min(model.duration, state.time + eps);
    const beforePts = tAfter > tBefore ? model.profile(tBefore, beadCount) : null;
    const afterPts = tAfter > tBefore ? model.profile(tAfter, beadCount) : null;
    const vRef = params.mode === 'pulse'
      ? Math.max(1e-6, params.amplitude / 0.125)
      : Math.max(1e-6, (params.mode === 'standing' || params.mode === 'interference' ? 2 : 1) * params.amplitude * model.angularFrequency);

    const markedAmpPx = [];
    const markedVelLen = [];
    for (const item of markedNodes) {
      const yPhys = beadPts[item.idx].y;
      const ampPhys = localAmplitudeFor(model, params, item.m, yPhys);
      markedAmpPx.push(Math.min(130, ampPhys * WAVE_Y_SCALE));
      const vy = beforePts && afterPts ? (afterPts[item.idx].y - beforePts[item.idx].y) / (tAfter - tBefore) : 0;
      // Negative SVG delta means upward motion (vy > 0).
      const signedPx = -Math.sign(vy) * Math.min(44, (Math.abs(vy) / vRef) * 34);
      markedVelLen.push(Math.abs(signedPx) < 4 ? 0 : signedPx);
    }

    const probeX = sceneX(state.probePosition);
    const probeY = ROPE_Y - state.displacement * WAVE_Y_SCALE;
    const idleSourceY = ROPE_Y - params.amplitude * WAVE_Y_SCALE;
    const sourceY = sourcePreviewY ?? (timeline.state.get().playing || state.time > 0
      ? ROPE_Y - (state.sourceDisplacement ?? points[0].y) * WAVE_Y_SCALE
      : idleSourceY);
    const endRingY = pointsY[pointsY.length - 1];

    return { length, pointsY, beadY, markedAmpPx, markedVelLen, probeX, probeY, sourceY, endRingY };
  }

  function paintVisual(snap) {
    lastVisual = snap;
    const n = snap.pointsY.length;
    const denom = Math.max(1, n - 1);
    const parts = new Array(n);
    for (let i = 0; i < n; i++) {
      const x = ROPE_X0 + (i / denom) * ROPE_SPAN;
      parts[i] = `${i ? 'L' : 'M'}${x.toFixed(2)},${snap.pointsY[i].toFixed(2)}`;
    }
    setAttr(profileEl, 'd', parts.join(' '));

    for (let i = 0; i < beads.length; i++) {
      setAttr(beads[i].el, 'cy', snap.beadY[i].toFixed(2));
    }

    for (let i = 0; i < markedNodes.length; i++) {
      const node = markedNodes[i];
      const cy = snap.beadY[node.idx - 1];
      const ampPx = snap.markedAmpPx[i];
      const showRange = ampPx > 1.5;
      if (showRange) {
        const yTop = Math.max(16, ROPE_Y - ampPx).toFixed(1);
        const yBot = Math.min(BENCH_Y - 10, ROPE_Y + ampPx).toFixed(1);
        setAttr(node.rangeLine, 'visibility', 'visible');
        setAttr(node.rangeLine, 'y1', yTop); setAttr(node.rangeLine, 'y2', yBot);
        setAttr(node.capTop, 'visibility', 'visible');
        setAttr(node.capTop, 'y1', yTop); setAttr(node.capTop, 'y2', yTop);
        setAttr(node.capBot, 'visibility', 'visible');
        setAttr(node.capBot, 'y1', yBot); setAttr(node.capBot, 'y2', yBot);
      } else {
        setAttr(node.rangeLine, 'visibility', 'hidden');
        setAttr(node.capTop, 'visibility', 'hidden');
        setAttr(node.capBot, 'visibility', 'hidden');
      }

      const vLen = snap.markedVelLen[i];
      if (Math.abs(vLen) >= 4) {
        const dir = vLen > 0 ? 1 : -1;
        const tipY = clampSceneValue(cy + vLen, 14, BENCH_Y - 10);
        const actual = Math.abs(tipY - cy);
        if (actual >= 5) {
          const head = Math.min(8, actual * 0.45);
          const shaftEnd = tipY - dir * head * 0.72;
          const x = node.xPx;
          setAttr(node.velLine, 'visibility', 'visible');
          setAttr(node.velLine, 'y1', cy.toFixed(1));
          setAttr(node.velLine, 'y2', shaftEnd.toFixed(1));
          setAttr(node.velHead, 'visibility', 'visible');
          setAttr(node.velHead, 'd', `M${x.toFixed(1)},${tipY.toFixed(1)} L${(x - 3.6).toFixed(1)},${(tipY - dir * head).toFixed(1)} L${(x + 3.6).toFixed(1)},${(tipY - dir * head).toFixed(1)} Z`);
        } else {
          setAttr(node.velLine, 'visibility', 'hidden');
          setAttr(node.velHead, 'visibility', 'hidden');
        }
      } else {
        setAttr(node.velLine, 'visibility', 'hidden');
        setAttr(node.velHead, 'visibility', 'hidden');
      }
    }

    const rope = isRopeMode();
    setStyleDisplay(driverEl, '');
    setStyleDisplay(endFixedEl, (rope && params.boundary === 'fixed') || params.mode === 'standing' ? '' : 'none');
    setStyleDisplay(endFreeEl, rope && params.boundary === 'free' ? '' : 'none');
    setAttr(endRingEl, 'cy', snap.endRingY.toFixed(2));

    const px = snap.probeX.toFixed(1);
    setAttr(probeEl, 'cx', px); setAttr(probeEl, 'cy', snap.probeY.toFixed(1));
    setAttr(probeLineEl, 'x1', px); setAttr(probeLineEl, 'x2', px);
    setAttr(probeNeedleEl, 'd', `M${(snap.probeX - 6).toFixed(1)},${BENCH_Y - 8} L${(snap.probeX + 6).toFixed(1)},${BENCH_Y - 8} L${px},${BENCH_Y + 2} Z`);
    for (const el of probeControlCircles) setAttr(el, 'cx', px);

    const sy = snap.sourceY.toFixed(1);
    for (const el of sourceEls) setAttr(el, 'cy', sy);
    const rodBottom = BENCH_Y - 108;
    setAttr(driverRodEl, 'y', Math.min(snap.sourceY, rodBottom).toFixed(1));
    setAttr(driverRodEl, 'height', Math.max(4, Math.abs(rodBottom - snap.sourceY)).toFixed(1));
  }

  function updateReadouts(time, state) {
    const length = model.length ?? 10;
    const sceneX = position => ROPE_X0 + (position / length) * ROPE_SPAN;
    updateStandingAndDims(state, sceneX, length);
    setText(lengthLabelEl, `${format(length)} m`);
    setAttr(probeControlEl, 'aria-valuemax', String(length));
    setAttr(probeControlEl, 'aria-valuenow', String(state.probePosition));
    setAttr(probeControlEl, 'aria-valuetext', `${format(state.probePosition)} mét`);
    setAttr(sourceControlEl, 'aria-valuenow', String(params.amplitude));
    setAttr(sourceControlEl, 'aria-valuetext', `${format(params.amplitude)} mét`);
    setText(waveTimeEl, `t = ${format(state.time)} s`);
    setText(durationLabelEl, `/ ${format(model.duration)} s`);
    scrubber.value = String(state.time / model.duration * 1000);
    setText(speedReadoutEl, format(state.speed));
    setText(dispReadoutEl, format(state.displacement));
    setText(velReadoutEl, format(state.particleVelocity));
    setText(graphTitleEl, `Dao động tại đầu dò x = ${format(state.probePosition)} m`);
    setText(play, timeline.state.get().playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy'));
    graphs.forEach(graph => graph.update(time));
  }

  function frame(time) {
    cancelSettle();
    const state = model.at(time);
    scene.duration = model.duration;
    scene.renderFrame(time, state);
    const snap = buildVisualSnapshot(time, state);
    paintVisual(snap);
    updateReadouts(time, state);
  }

  function settleToCurrentTime() {
    const time = timeline.state.get().time;
    const state = model.at(time);
    scene.duration = model.duration;
    scene.renderFrame(time, state);
    const target = buildVisualSnapshot(time, state);
    updateReadouts(time, state);
    const from = lastVisual;
    if (!from || from.length !== target.length || from.beadY.length !== target.beadY.length || prefersReducedMotion()) {
      cancelSettle();
      paintVisual(target);
      return;
    }
    const fromPoints = resampleArray(from.pointsY, target.pointsY.length);
    const start = performance.now();
    cancelSettle();
    const step = now => {
      const u = Math.min(1, (now - start) / SETTLE_MS);
      const ease = 1 - (1 - u) ** 3;
      if (u >= 1) {
        settleRaf = 0;
        paintVisual(target);
        return;
      }
      const pts = new Float64Array(target.pointsY.length);
      for (let i = 0; i < pts.length; i++) pts[i] = lerp(fromPoints[i], target.pointsY[i], ease);
      paintVisual({
        length: target.length,
        pointsY: pts,
        beadY: target.beadY.map((v, i) => lerp(from.beadY[i], v, ease)),
        markedAmpPx: target.markedAmpPx.map((v, i) => lerp(from.markedAmpPx[i], v, ease)),
        markedVelLen: target.markedVelLen.map((v, i) => lerp(from.markedVelLen[i], v, ease)),
        probeX: lerp(from.probeX, target.probeX, ease),
        probeY: lerp(from.probeY, target.probeY, ease),
        sourceY: lerp(from.sourceY, target.sourceY, ease),
        endRingY: lerp(from.endRingY, target.endRingY, ease)
      });
      settleRaf = requestAnimationFrame(step);
    };
    settleRaf = requestAnimationFrame(step);
  }

  function updateModel(next, { keepTime = false, immediate = false } = {}) {
    try {
      const previousTime = timeline.state.get().time;
      const wasPlaying = timeline.state.get().playing;
      const candidate = { ...defaults, ...params, ...next };
      if (['pulse', 'harmonic'].includes(candidate.mode)) candidate.probePosition = Math.min(candidate.probePosition, ROPE_LENGTH);
      model = createWaveExperiment(candidate);
      params = { ...candidate, ...model.parameters };
      syncSliders();
      setText(ampValueEl, format(params.amplitude));
      setText(freqValueEl, format(params.frequency));
      setText(lambdaValueEl, format(params.wavelength));
      modeSelectEl.value = params.mode;
      renderEquation();
      graphs.forEach(graph => graph.setModel(model));
      const nextTime = keepTime ? Math.min(previousTime, model.duration) : 0;
      const shouldSettle = !wasPlaying && !immediate && !draggingWave;
      const prevSnap = shouldSettle ? lastVisual : null;
      timeline.reset(model.duration);
      if (nextTime > 0) timeline.seek(nextTime);
      if (shouldSettle && prevSnap) {
        lastVisual = prevSnap;
        settleToCurrentTime();
      }
      persist();
    } catch (error) {
      setText(equationEl, error.message);
    }
  }

  function syncSliders() {
    for (const key of SLIDERS) {
      const value = key === 'speed' ? params.frequency * params.wavelength : params[key];
      sliderInputs[key].value = value;
      setText(sliderOutputs[key], `${format(value)} ${UNITS[key]}`);
    }
  }

  setText(ampValueEl, format(params.amplitude));
  setText(freqValueEl, format(params.frequency));
  setText(lambdaValueEl, format(params.wavelength));
  modeSelectEl.value = params.mode;
  boundarySelectEl.value = params.boundary;
  renderEquation();
  syncSliders();
  for (const key of SLIDERS) {
    bind(`#${sliderId(key)}`, 'input', event => {
      const value = Number(event.target.value), speed = params.frequency * params.wavelength;
      if (key === 'frequency') updateModel({ ...params, frequency: value, wavelength: speed / value });
      else if (key === 'speed') updateModel({ ...params, wavelength: value / params.frequency });
      else updateModel({ ...params, [key]: value });
    });
  }
  bind('#wave-mode', 'change', event => updateModel({ ...params, mode: event.target.value }));
  bind('#wave-boundary', 'change', event => updateModel({ ...params, boundary: event.target.value }));

  holdTouchOnHandles(waveScene, '[data-wave-drag]', abort.signal);
  let draggingWave = null;
  const scenePoint = event => {
    const matrix = waveScene.getScreenCTM();
    if (!matrix) return;
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  };
  const updateDrag = event => {
    if (!draggingWave || event.pointerId !== draggingWave.pointerId) return;
    const point = scenePoint(event);
    if (!point) return;
    if (draggingWave.type === 'probe') {
      const length = model.length ?? 10;
      const raw = clampSceneValue(draggingWave.value + (point.x - draggingWave.start.x) * length / ROPE_SPAN, 0, length);
      const probePosition = quantizeParameter(raw / length, { min: 0, max: length, step: 0.1 });
      updateModel({ ...params, probePosition }, { keepTime: true, immediate: true });
    } else {
      const screenScale = Math.hypot(waveScene.getScreenCTM()?.d || 0, waveScene.getScreenCTM()?.c || 0) || 1;
      const pxPerMetre = Math.max(WAVE_Y_SCALE * screenScale, 36);
      const raw = clampSceneValue(draggingWave.value + (draggingWave.startClientY - event.clientY) / pxPerMetre, 0.1, 2);
      const amplitude = quantizeParameter((raw - 0.1) / 1.9, { min: 0.1, max: 2, step: 0.1 });
      sourcePreviewY = ROPE_Y - amplitude * WAVE_Y_SCALE;
      updateModel({ ...params, amplitude }, { keepTime: true, immediate: true });
    }
  };
  waveScene.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const control = event.target.closest('[data-wave-drag]');
    if (!control) return;
    const point = scenePoint(event);
    if (!point) return;
    cancelSettle();
    timeline.pause();
    draggingWave = {
      pointerId: event.pointerId,
      type: control.dataset.waveDrag,
      start: point,
      startClientY: event.clientY,
      value: control.dataset.waveDrag === 'probe' ? params.probePosition : params.amplitude
    };
    waveScene.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  }, { signal: abort.signal });
  waveScene.addEventListener('pointermove', updateDrag, { signal: abort.signal });
  const endWaveDrag = (event, launchSource) => {
    if (!draggingWave || event.pointerId !== draggingWave.pointerId) return;
    const releasedSource = draggingWave.type === 'source';
    try { if (waveScene.hasPointerCapture?.(event.pointerId)) waveScene.releasePointerCapture(event.pointerId); } catch { /* detached target */ }
    draggingWave = null;
    sourcePreviewY = null;
    if (launchSource && releasedSource && isRopeMode()) { timeline.reset(model.duration); timeline.play(); } else frame(timeline.state.get().time);
    persist();
  };
  waveScene.addEventListener('pointerup', event => endWaveDrag(event, true), { signal: abort.signal });
  waveScene.addEventListener('pointercancel', event => endWaveDrag(event, false), { signal: abort.signal });
  waveScene.addEventListener('lostpointercapture', event => endWaveDrag(event, false), { signal: abort.signal });
  scene.registerCleanup(() => {
    cancelSettle();
    if (draggingWave) {
      try { if (waveScene.hasPointerCapture?.(draggingWave.pointerId)) waveScene.releasePointerCapture(draggingWave.pointerId); } catch { /* detached target */ }
      draggingWave = null;
      sourcePreviewY = null;
    }
  });

  const adjustHandle = (type, direction) => {
    if (type === 'probe') {
      const length = model.length ?? 10;
      updateModel({ ...params, probePosition: clampSceneValue(params.probePosition + direction * 0.1, 0, length) }, { keepTime: true });
    } else updateModel({ ...params, amplitude: clampSceneValue(params.amplitude + direction * 0.1, 0.1, 2) }, { keepTime: true });
  };
  for (const type of ['probe', 'source']) {
    bind(`#wave-${type}-control`, 'keydown', event => {
      const horizontal = type === 'probe' && (event.key === 'ArrowLeft' || event.key === 'ArrowRight');
      const vertical = type === 'source' && (event.key === 'ArrowDown' || event.key === 'ArrowUp');
      if (horizontal || vertical) {
        event.preventDefault();
        adjustHandle(type, event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : -1);
      } else if (type === 'source' && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        cancelSettle();
        timeline.reset(model.duration);
        timeline.play();
      }
    });
  }
  bind('#wave-launch', 'click', () => { cancelSettle(); timeline.reset(model.duration); timeline.play(); });
  bind('#play', 'click', () => { cancelSettle(); timeline.state.get().playing ? timeline.pause() : timeline.play(); });
  bind('#reset', 'click', () => { cancelSettle(); timeline.reset(model.duration); persist(); });
  bind('#scrubber', 'input', event => { cancelSettle(); timeline.seek(Number(event.target.value) / 1000 * model.duration); persist(); });
  bind('#playback-rate', 'change', event => timeline.rate(Number(event.target.value)));

  const unsubscribe = timeline.state.subscribe(state => {
    if (state.playing) cancelSettle();
    setText(play, state.playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy'));
  });
  graphs.forEach(graph => graph.setModel(model));
  timeline.reset(model.duration);
  timeline.seek(savedTime);
  frame(savedTime);
  context.activeSimulation = () => ({ id, parameters: { ...params }, state: timeline.state.get(), measurements: model.at(timeline.state.get().time), graphs: ['displacement', 'particleVelocity'], scene: { set: { probe: value => updateModel({ ...params, probePosition: Math.round(value * 20) / 20 }, { keepTime: true, immediate: true }) } } });
  persist();
  return () => {
    cancelSettle();
    persist();
    abort.abort();
    unsubscribe();
    timeline.destroy();
    scene.destroy();
    if (context.visualScene === scene) context.visualScene = null;
    context.activeSimulation = null;
  };
}
