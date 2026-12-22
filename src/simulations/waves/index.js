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
import { computeWavelengthMarker, computeMarkedElementTraces } from './wave-visuals.js';

// Stage geometry on the 960×360 viewBox: rope, beads, instruments, probe and drag handlers share these constants.
const ROPE_X0 = 118;
const ROPE_X1 = 842;
const ROPE_SPAN = ROPE_X1 - ROPE_X0;
const ROPE_Y = 164;
const BENCH_Y = 308;
const WAVE_Y_SCALE = 33;
const FOLLOWED_METRE = 3;

// The string fixes the propagation speed c; the source fixes f; λ = c/f follows. Model inputs stay (f, λ).
const SLIDERS = ['amplitude', 'frequency', 'speed', 'phase', 'phaseDifference'];
const sliderId = key => key === 'speed' ? 'wave-medium-speed' : `wave-${key}`; // #wave-speed is the readout
const UNITS = { amplitude: 'm', frequency: 'Hz', speed: 'm/s', phase: '°', phaseDifference: '°' };
const PULSE_FWHM_S = 2 * 0.125 * Math.sqrt(Math.LN2); // time width of the Gaussian pulse in ropeDisplacement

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

  main.innerHTML = `<div class="page-heading"><div><h1>Sóng trên dây</h1><p>Kéo nguồn để tạo xung, dời đầu dò trên thước và quan sát sóng phản xạ tại đầu cố định hoặc tự do.</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
    <section class="wave-viewport panel"><div class="wave-toolbar"><span class="wave-mode-status" id="wave-scene-mode">Xung sóng · đầu cố định</span><strong id="wave-time">t = 0 s</strong></div>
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
          <path id="wave-profile-shadow" class="wave-profile-shadow" transform="translate(0 10)" aria-hidden="true"></path>
          <path id="wave-profile-core" class="wave-profile-core" aria-hidden="true"></path>
          <path id="wave-profile" class="wave-profile" transform="translate(0 -1.3)"></path>
          <path id="wave-profile-twist" class="wave-profile-twist" aria-hidden="true"></path>
        </g>
        <g id="wave-beads" class="wave-beads" data-pve-layer="objects" aria-hidden="true"></g>
        <g id="wave-dims" class="wave-dims" data-pve-layer="measurements" aria-hidden="true">
          <g id="wave-lambda" class="wave-dim"><line class="wave-lambda-drop"/><line class="wave-lambda-drop"/><line class="wave-dim-line"/><path class="wave-dim-arrow"/><path class="wave-dim-arrow"/><line class="wave-dim-tick"/><line class="wave-dim-tick"/><text class="wave-dim-label"></text></g>
          <g id="wave-amp" class="wave-dim"><line class="wave-dim-line"/><text class="wave-dim-label"></text></g>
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
      <p class="wave-legend" aria-hidden="true"><span class="lg-bead">Hạt cách nhau 0,5 m: chỉ dao động lên – xuống</span><span class="lg-mark">Hạt đang theo dõi</span><span class="lg-dir">Chiều truyền sóng →</span></p>
      <p class="wave-gesture-hint" id="wave-gesture-hint">Kéo nút nguồn lên hoặc xuống rồi thả để phát xung. Kéo con trỏ trên thước để dời đầu dò.</p>
      <div class="wave-playback"><button class="button primary" id="wave-launch">Phát xung</button><button class="button secondary" id="play">Chạy</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
      <div class="wave-readouts"><div><span>Biên độ thành phần A</span><strong id="wave-amplitude-value"></strong><small>m</small></div><div id="wave-frequency-cell"><span>Tần số f</span><strong id="wave-frequency-value"></strong><small>Hz</small></div><div id="wave-wavelength-cell"><span>Bước sóng λ = v/f</span><strong id="wave-wavelength-value"></strong><small>m</small></div><div id="wave-pulse-cell"><span>Độ rộng xung (nửa cực đại)</span><strong id="wave-pulse-width"></strong><small>m</small></div><div><span>Tốc độ truyền sóng</span><strong id="wave-speed"></strong><small>m/s</small></div><div><span>Li độ tại đầu dò</span><strong id="wave-displacement"></strong><small>m</small></div><div><span>Vận tốc dao động</span><strong id="wave-particle-velocity"></strong><small>m/s</small></div></div>
      <label class="timeline-label" for="scrubber">Thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Thời điểm trong mô phỏng"></section>
    <aside class="panel wave-parameters"><h2>Thông số sóng</h2><label class="wave-mode" for="wave-mode"><span>Kiểu khám phá</span><select id="wave-mode" aria-label="Kiểu khám phá sóng"><option value="pulse">Xung và phản xạ</option><option value="harmonic">Nguồn rung tuần hoàn</option><option value="traveling">Sóng truyền lý tưởng</option><option value="standing">Sóng dừng</option><option value="interference">Giao thoa hai sóng</option></select></label><label class="wave-mode" id="wave-boundary-field" for="wave-boundary"><span>Điều kiện biên</span><select id="wave-boundary" aria-label="Điều kiện biên"><option value="fixed">Đầu cố định · đảo dấu</option><option value="free">Đầu tự do · không đảo dấu</option></select></label>${[
      ['amplitude', 'Biên độ', 0.1, 2, 0.1, 'm'],
      ['frequency', 'Tần số nguồn f', 0.5, 5, 0.1, 'Hz'],
      ['speed', 'Tốc độ truyền sóng v (do dây quy định)', 1, 10, 0.1, 'm/s'],
      ['phase', 'Pha ban đầu', -180, 180, 5, '°'],
      ['phaseDifference', 'Độ lệch pha hai nguồn', -180, 180, 5, '°']
    ].map(([key, label, min, max, step, unit]) => `<label class="wave-parameter" for="${sliderId(key)}"><span>${label}</span><strong data-wave-param="${key}"></strong><input id="${sliderId(key)}" type="range" min="${min}" max="${max}" step="${step}" value="${key === 'speed' ? params.frequency * params.wavelength : params[key]}" aria-label="${label}"></label>`).join('')}
      <p id="wave-equation" class="wave-equation"></p><p id="wave-assumption" class="wave-assumption"></p></aside>
    <section class="wave-graphs"><div class="section-heading"><div><h2 id="wave-graph-title">Dao động tại đầu dò</h2><p>Đồ thị theo thời gian của li độ và vận tốc phần tử dây tại vị trí đầu dò.</p></div></div><div class="graphs-grid"><article class="graph-card" id="graph-displacement"></article><article class="graph-card" id="graph-particleVelocity"></article></div></section>`;

  const graphs = [
    new GraphRenderer(main.querySelector('#graph-displacement'), { key: 'displacement', label: 'Li độ đầu dò · u–t', unit: 'm', role: 'teal' }),
    new GraphRenderer(main.querySelector('#graph-particleVelocity'), { key: 'particleVelocity', label: 'Vận tốc dao động của phần tử · theo t', unit: 'm/s', role: 'blue' })
  ];
  const play = main.querySelector('#play');
  const scrubber = main.querySelector('#scrubber');
  const scene = new VisualScene({ root: main.querySelector('#wave-scene'), id, duration: model.duration }).mount();
  context.visualScene = scene;
  const timeline = new Timeline(model.duration, frame, () => { progress.complete(id); persist(); });
  const abort = new AbortController();
  const bind = (selector, event, handler) => main.querySelector(selector).addEventListener(event, handler, { signal: abort.signal });
  const isRopeMode = () => params.mode === 'pulse' || params.mode === 'harmonic';
  let sourcePreviewY = null;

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
    main.querySelector('#wave-equation').textContent = params.mode === 'pulse' ? equation() : `${equation()} · k = 2π/λ = ${format(model.waveNumber)} rad/m`;
    main.querySelector('#wave-assumption').textContent = isRopeMode()
      ? `Dây 1D lý tưởng, không tán sắc: tốc độ truyền sóng v chỉ do dây quy định, đổi tần số nguồn thì λ = v/f đổi theo còn v giữ nguyên. Đầu ${params.boundary === 'fixed' ? 'cố định có li độ bằng 0 và xung phản xạ đảo dấu' : 'tự do phản xạ không đảo dấu'}. Chuyển động phần tử vuông góc với hướng truyền năng lượng.`
      : params.mode === 'standing'
      ? 'Sóng dừng là chồng chất hai sóng cùng tần số, biên độ truyền ngược chiều; nút cố định và bụng dao động mạnh nhất. Trên dây dài L có hai đầu cố định, sóng dừng chỉ hình thành khi L = nλ/2 (n = 1, 2, 3…); ở đây biểu diễn dạng lí tưởng u = 2A sin kx cos ωt.'
      : params.mode === 'interference'
        ? `Hai nguồn kết hợp cùng biên độ, tần số, truyền cùng chiều; độ lệch pha Δφ = ${format(params.phaseDifference)}°.`
        : 'Các phần tử môi trường dao động quanh vị trí cân bằng; sóng truyền mang năng lượng, không mang vật chất đi theo.';
    main.querySelector('#wave-phaseDifference').parentElement.hidden = params.mode !== 'interference';
    main.querySelector('#wave-phase').parentElement.hidden = isRopeMode();
    const pulse = params.mode === 'pulse';
    main.querySelector('#wave-frequency').parentElement.hidden = pulse;
    main.querySelector('#wave-frequency-cell').hidden = pulse;
    main.querySelector('#wave-wavelength-cell').hidden = pulse;
    main.querySelector('#wave-pulse-cell').hidden = !pulse;
    main.querySelector('#wave-pulse-width').textContent = format(model.speed * PULSE_FWHM_S);
    main.querySelector('#wave-boundary-field').hidden = !isRopeMode();
    main.querySelector('#wave-launch').hidden = !isRopeMode();
    main.querySelector('#wave-launch').textContent = params.mode === 'pulse' ? 'Phát xung' : 'Khởi động nguồn';
    main.querySelector('#wave-boundary').value = params.boundary;
    main.querySelector('#wave-scene-mode').textContent = params.mode === 'pulse'
      ? `Xung sóng · đầu ${params.boundary === 'fixed' ? 'cố định' : 'tự do'}`
      : params.mode === 'harmonic'
        ? `Nguồn tuần hoàn · đầu ${params.boundary === 'fixed' ? 'cố định' : 'tự do'}`
        : params.mode === 'standing' ? 'Sóng dừng' : params.mode === 'interference' ? 'Giao thoa hai sóng' : 'Sóng truyền lý tưởng';
    main.querySelector('#wave-gesture-hint').textContent = isRopeMode()
      ? 'Kéo nút nguồn lên hoặc xuống rồi thả để phát sóng. Kéo con trỏ trên thước để dời đầu dò.'
      : 'Kéo nút nguồn lên hoặc xuống để đổi biên độ. Kéo con trỏ trên thước để quan sát phần tử khác.';
  }

  const SVGNS = 'http://www.w3.org/2000/svg';
  const beadLayer = main.querySelector('#wave-beads');
  const traceLayer = main.querySelector('#wave-element-traces');
  const rulerLayer = main.querySelector('#wave-ruler');
  let beadsLength = 0;
  let beads = [];

  function ensureBeadsAndRuler(length) {
    if (beadsLength === length) return;
    beadsLength = length;
    beadLayer.replaceChildren();
    beads = [];
    // One coloured bead per half metre; moves strictly vertically along fixed x.
    for (let m = 0.5; m < length - 1e-6; m += 0.5) {
      const followed = Math.abs(m - FOLLOWED_METRE) < 1e-6;
      const bead = document.createElementNS(SVGNS, 'circle');
      bead.setAttribute('class', followed ? 'wave-bead is-followed' : 'wave-bead');
      bead.setAttribute('r', followed ? '6.4' : '5.2');
      beadLayer.append(bead);
      beads.push({ m, el: bead, followed });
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
    const group = main.querySelector(selector);
    return {
      group,
      line: group.querySelector('.wave-dim-line'),
      ticks: group.querySelectorAll('.wave-dim-tick'),
      drops: group.querySelectorAll('.wave-lambda-drop'),
      arrows: group.querySelectorAll('.wave-dim-arrow'),
      label: group.querySelector('.wave-dim-label')
    };
  };
  const lambdaDim = dim('#wave-lambda'), ampDim = dim('#wave-amp'), nodeLayer = main.querySelector('#wave-nodes');
  const set = (element, values) => { for (const key in values) element.setAttribute(key, values[key]); };

  function drawApparatus(points, state, sceneX) {
    const length = model.length ?? 10;
    const rope = isRopeMode();
    ensureBeadsAndRuler(length);

    // Position every half-metre bead at its fixed x and exact model displacement y.
    const count = points.length - 1;
    for (const item of beads) {
      const idx = Math.round((item.m / length) * count);
      const pt = points[Math.max(0, Math.min(count, idx))];
      set(item.el, { cx: sceneX(item.m).toFixed(2), cy: (ROPE_Y - pt.y * WAVE_Y_SCALE).toFixed(2) });
    }

    // Faint vertical path strictly for the single followed bead (no dotted pink lines).
    const beadCount = Math.round(length * 2);
    const followedIndex = Math.round(FOLLOWED_METRE * 2);
    const trace = computeMarkedElementTraces(model, [followedIndex], state.time, { beadCount, steps: 5 })[0];
    if (trace) {
      const fx = sceneX(trace.x);
      const maxSpanPx = Math.min(132, Math.max(36, (params.mode === 'standing' || params.mode === 'interference' ? 2 : 1) * params.amplitude * WAVE_Y_SCALE + 14));
      const yTop = ROPE_Y - trace.maxY * WAVE_Y_SCALE;
      const yBot = ROPE_Y - trace.minY * WAVE_Y_SCALE;
      const parts = [
        `<line class="wave-follow-axis" x1="${fx.toFixed(1)}" y1="${(ROPE_Y - maxSpanPx).toFixed(1)}" x2="${fx.toFixed(1)}" y2="${(ROPE_Y + maxSpanPx).toFixed(1)}"/>`
      ];
      if (yBot - yTop > 1.5) {
        parts.push(`<line class="wave-follow-span" x1="${fx.toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${fx.toFixed(1)}" y2="${yBot.toFixed(1)}"/>`);
      }
      traceLayer.innerHTML = parts.join('');
    } else {
      traceLayer.replaceChildren();
    }

    // Left driver stays visible; right mount matches the physical boundary condition.
    main.querySelector('#wave-driver').style.display = '';
    main.querySelector('#wave-end-fixed').style.display = (rope && params.boundary === 'fixed') || params.mode === 'standing' ? '' : 'none';
    main.querySelector('#wave-end-free').style.display = rope && params.boundary === 'free' ? '' : 'none';
    main.querySelector('#wave-end-ring').setAttribute('cy', (ROPE_Y - points[points.length - 1].y * WAVE_Y_SCALE).toFixed(2));

    // Wavelength dimension line between two crests when a periodic wave is shown.
    const k = model.waveNumber, A = params.amplitude, lambda = params.wavelength;
    const marker = computeWavelengthMarker({
      mode: params.mode, amplitude: A, wavelength: lambda, frequency: params.frequency,
      phase: params.phase, phaseDifference: params.phaseDifference, time: state.time, length
    });
    lambdaDim.group.style.display = marker ? '' : 'none';
    ampDim.group.style.display = marker && marker.crestX !== null && !marker.isReference ? '' : 'none';
    if (marker) {
      const x1 = sceneX(marker.x1), x2 = sceneX(marker.x2);
      const anchorSvgY = ROPE_Y - marker.anchorY * WAVE_Y_SCALE;
      const peakY = ROPE_Y - marker.amplitudeValue * WAVE_Y_SCALE;
      const y = marker.isReference ? 42 : Math.max(30, Math.min(peakY - 20, 74));
      const midX = (x1 + x2) / 2;
      set(lambdaDim.line, { x1: x1.toFixed(1), x2: x2.toFixed(1), y1: y.toFixed(1), y2: y.toFixed(1) });
      set(lambdaDim.ticks[0], { x1: x1.toFixed(1), x2: x1.toFixed(1), y1: (y - 6).toFixed(1), y2: (y + 6).toFixed(1) });
      set(lambdaDim.ticks[1], { x1: x2.toFixed(1), x2: x2.toFixed(1), y1: (y - 6).toFixed(1), y2: (y + 6).toFixed(1) });
      set(lambdaDim.arrows[0], { d: `M${x1.toFixed(1)},${y.toFixed(1)} l7,-3.2 v6.4 Z` });
      set(lambdaDim.arrows[1], { d: `M${x2.toFixed(1)},${y.toFixed(1)} l-7,-3.2 v6.4 Z` });
      if (marker.isReference) {
        set(lambdaDim.drops[0], { visibility: 'hidden' });
        set(lambdaDim.drops[1], { visibility: 'hidden' });
      } else {
        set(lambdaDim.drops[0], { visibility: 'visible', x1: x1.toFixed(1), x2: x1.toFixed(1), y1: y.toFixed(1), y2: anchorSvgY.toFixed(1) });
        set(lambdaDim.drops[1], { visibility: 'visible', x1: x2.toFixed(1), x2: x2.toFixed(1), y1: y.toFixed(1), y2: anchorSvgY.toFixed(1) });
      }
      set(lambdaDim.label, { x: midX.toFixed(1), y: (y - 9).toFixed(1) });
      lambdaDim.label.innerHTML = `<tspan class="qty">λ</tspan> = ${format(lambda)} m`;
      if (marker.crestX !== null && !marker.isReference) {
        const xc = sceneX(marker.crestX), crestY = ROPE_Y - marker.amplitudeValue * WAVE_Y_SCALE;
        set(ampDim.line, { x1: xc.toFixed(1), x2: xc.toFixed(1), y1: String(ROPE_Y), y2: crestY.toFixed(1) });
        set(ampDim.label, { x: (xc + 8).toFixed(1), y: ((ROPE_Y + crestY) / 2 + 5).toFixed(1) });
        ampDim.label.innerHTML = `<tspan class="qty">${marker.amplitudeLabel}</tspan>`;
      }
    }

    // Standing wave envelope as quiet hairlines + node/antinode markers.
    const envelope = main.querySelector('#wave-envelope');
    main.querySelector('.wave-legend .lg-dir').hidden = params.mode === 'standing';
    const envelopeKey = `${lambda}|${A}|${length}`;
    if (params.mode === 'standing' && envelope.dataset.key !== envelopeKey) {
      envelope.dataset.key = envelopeKey;
      const upper = [], lower = [];
      for (let i = 0; i <= 180; i++) {
        const x = length * i / 180;
        const e = 2 * A * Math.abs(Math.sin(k * x)) * WAVE_Y_SCALE;
        upper.push([sceneX(x), ROPE_Y - e]);
        lower.push([sceneX(x), ROPE_Y + e]);
      }
      envelope.setAttribute('d', `${path(upper)} ${path(lower)}`);
    }
    if (params.mode === 'standing') {
      const key = `${lambda}|${length}|${A}`;
      if (nodeLayer.dataset.key !== key) {
        nodeLayer.dataset.key = key;
        nodeLayer.replaceChildren();
        if (lambda / 2 * ROPE_SPAN / length < 42) {
          for (let x = 0; x <= length + 1e-9; x += lambda / 2) {
            const c = document.createElementNS(SVGNS, 'circle');
            set(c, { cx: sceneX(x), cy: ROPE_Y, r: 2.8, class: 'wave-node-dot' });
            nodeLayer.append(c);
          }
          for (let x = lambda / 4; x <= length + 1e-9; x += lambda / 2) {
            const c = document.createElementNS(SVGNS, 'circle');
            set(c, { cx: sceneX(x), cy: Math.max(20, ROPE_Y - 2 * A * WAVE_Y_SCALE - 8), r: 2.8, class: 'wave-antinode-dot' });
            nodeLayer.append(c);
          }
        } else {
          for (let x = 0; x <= length + 1e-9; x += lambda / 2) {
            const t = document.createElementNS(SVGNS, 'text');
            set(t, { x: sceneX(x), y: ROPE_Y + 20, 'text-anchor': 'middle', class: 'wave-node-label' });
            t.textContent = 'N';
            nodeLayer.append(t);
          }
          const antiY = 2 * A * WAVE_Y_SCALE > 96 ? ROPE_Y - 2 * A * WAVE_Y_SCALE + 18 : Math.max(22, ROPE_Y - 2 * A * WAVE_Y_SCALE - 10);
          for (let x = lambda / 4; x <= length + 1e-9; x += lambda / 2) {
            const t = document.createElementNS(SVGNS, 'text');
            set(t, { x: sceneX(x), y: antiY, 'text-anchor': 'middle', class: 'wave-antinode-label' });
            t.textContent = 'B';
            nodeLayer.append(t);
          }
        }
      }
    } else {
      envelope.removeAttribute('d');
      envelope.dataset.key = '';
      if (nodeLayer.dataset.key) { nodeLayer.dataset.key = ''; nodeLayer.replaceChildren(); }
    }
  }

  function frame(time) {
    const state = model.at(time);
    scene.duration = model.duration;
    scene.renderFrame(time, state);
    const points = model.profile(time);
    const length = model.length ?? 10;
    const sceneX = position => ROPE_X0 + (position / length) * ROPE_SPAN;
    const probeX = sceneX(state.probePosition);
    const profilePath = path(points.map(point => [sceneX(point.x), ROPE_Y - point.y * WAVE_Y_SCALE]));
    for (const sel of ['#wave-profile-shadow', '#wave-profile-core', '#wave-profile', '#wave-profile-twist']) {
      main.querySelector(sel).setAttribute('d', profilePath);
    }
    drawApparatus(points, state, sceneX);

    const probeY = ROPE_Y - state.displacement * WAVE_Y_SCALE;
    set(main.querySelector('#wave-probe'), { cx: probeX.toFixed(1), cy: probeY.toFixed(1) });
    set(main.querySelector('#wave-probe-line'), { x1: probeX.toFixed(1), x2: probeX.toFixed(1) });
    main.querySelector('#wave-probe-needle').setAttribute('d', `M${(probeX - 6).toFixed(1)},${BENCH_Y - 8} L${(probeX + 6).toFixed(1)},${BENCH_Y - 8} L${probeX.toFixed(1)},${BENCH_Y + 2} Z`);
    for (const el of main.querySelectorAll('#wave-probe-control circle')) el.setAttribute('cx', probeX.toFixed(1));

    const idleSourceY = ROPE_Y - params.amplitude * WAVE_Y_SCALE;
    const sourceY = sourcePreviewY ?? (timeline.state.get().playing || state.time > 0 ? ROPE_Y - (state.sourceDisplacement ?? points[0].y) * WAVE_Y_SCALE : idleSourceY);
    for (const sel of ['#wave-source-hit', '#wave-source-handle', '#wave-source-core']) {
      main.querySelector(sel).setAttribute('cy', sourceY.toFixed(1));
    }
    const rodBottom = BENCH_Y - 108;
    set(main.querySelector('#wave-driver-rod'), {
      y: Math.min(sourceY, rodBottom).toFixed(1),
      height: Math.max(4, Math.abs(rodBottom - sourceY)).toFixed(1)
    });

    main.querySelector('#wave-length-label').textContent = `${format(length)} m`;
    const probeControl = main.querySelector('#wave-probe-control');
    probeControl.setAttribute('aria-valuemax', String(length));
    probeControl.setAttribute('aria-valuenow', String(state.probePosition));
    probeControl.setAttribute('aria-valuetext', `${format(state.probePosition)} mét`);
    const sourceControl = main.querySelector('#wave-source-control');
    sourceControl.setAttribute('aria-valuenow', String(params.amplitude));
    sourceControl.setAttribute('aria-valuetext', `${format(params.amplitude)} mét`);
    main.querySelector('#wave-time').textContent = `t = ${format(state.time)} s`;
    main.querySelector('#duration-label').textContent = `/ ${format(model.duration)} s`;
    scrubber.value = String(state.time / model.duration * 1000);
    main.querySelector('#wave-speed').textContent = format(state.speed);
    main.querySelector('#wave-displacement').textContent = format(state.displacement);
    main.querySelector('#wave-particle-velocity').textContent = format(state.particleVelocity);
    main.querySelector('#wave-graph-title').textContent = `Dao động tại đầu dò x = ${format(state.probePosition)} m`;
    play.textContent = timeline.state.get().playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy');
    graphs.forEach(graph => graph.update(time));
  }

  function updateModel(next, { keepTime = false } = {}) {
    try {
      const previousTime = timeline.state.get().time;
      const candidate = { ...defaults, ...params, ...next };
      if (['pulse', 'harmonic'].includes(candidate.mode)) candidate.probePosition = Math.min(candidate.probePosition, ROPE_LENGTH);
      model = createWaveExperiment(candidate);
      params = { ...candidate, ...model.parameters };
      syncSliders();
      main.querySelector('#wave-amplitude-value').textContent = format(params.amplitude);
      main.querySelector('#wave-frequency-value').textContent = format(params.frequency);
      main.querySelector('#wave-wavelength-value').textContent = format(params.wavelength);
      main.querySelector('#wave-mode').value = params.mode;
      renderEquation();
      graphs.forEach(graph => graph.setModel(model));
      timeline.reset(model.duration);
      if (keepTime) timeline.seek(Math.min(previousTime, model.duration));
      persist();
    } catch (error) {
      main.querySelector('#wave-equation').textContent = error.message;
    }
  }

  function syncSliders() {
    for (const key of SLIDERS) {
      const value = key === 'speed' ? params.frequency * params.wavelength : params[key];
      main.querySelector(`#${sliderId(key)}`).value = value;
      main.querySelector(`[data-wave-param="${key}"]`).textContent = `${format(value)} ${UNITS[key]}`;
    }
  }

  main.querySelector('#wave-amplitude-value').textContent = format(params.amplitude);
  main.querySelector('#wave-frequency-value').textContent = format(params.frequency);
  main.querySelector('#wave-wavelength-value').textContent = format(params.wavelength);
  main.querySelector('#wave-mode').value = params.mode;
  main.querySelector('#wave-boundary').value = params.boundary;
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

  const waveScene = main.querySelector('#wave-scene');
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
      updateModel({ ...params, probePosition }, { keepTime: true });
    } else {
      const screenScale = Math.hypot(waveScene.getScreenCTM()?.d || 0, waveScene.getScreenCTM()?.c || 0) || 1;
      const pxPerMetre = Math.max(WAVE_Y_SCALE * screenScale, 36);
      const raw = clampSceneValue(draggingWave.value + (draggingWave.startClientY - event.clientY) / pxPerMetre, 0.1, 2);
      const amplitude = quantizeParameter((raw - 0.1) / 1.9, { min: 0.1, max: 2, step: 0.1 });
      sourcePreviewY = ROPE_Y - amplitude * WAVE_Y_SCALE;
      updateModel({ ...params, amplitude }, { keepTime: true });
    }
  };
  waveScene.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const control = event.target.closest('[data-wave-drag]');
    if (!control) return;
    const point = scenePoint(event);
    if (!point) return;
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
        timeline.reset(model.duration);
        timeline.play();
      }
    });
  }
  bind('#wave-launch', 'click', () => { timeline.reset(model.duration); timeline.play(); });
  bind('#play', 'click', () => timeline.state.get().playing ? timeline.pause() : timeline.play());
  bind('#reset', 'click', () => { timeline.reset(model.duration); persist(); });
  bind('#scrubber', 'input', event => { timeline.seek(Number(event.target.value) / 1000 * model.duration); persist(); });
  bind('#playback-rate', 'change', event => timeline.rate(Number(event.target.value)));

  const unsubscribe = timeline.state.subscribe(state => {
    play.textContent = state.playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy');
  });
  graphs.forEach(graph => graph.setModel(model));
  timeline.reset(model.duration);
  timeline.seek(savedTime);
  frame(savedTime);
  context.activeSimulation = () => ({ id, parameters: { ...params }, state: timeline.state.get(), measurements: model.at(timeline.state.get().time), graphs: ['displacement', 'particleVelocity'] });
  persist();
  return () => {
    persist();
    abort.abort();
    unsubscribe();
    timeline.destroy();
    scene.destroy();
    if (context.visualScene === scene) context.visualScene = null;
    context.activeSimulation = null;
  };
}
