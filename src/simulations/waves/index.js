import './waves.css';
import { createWaveExperiment, WAVE_DEFAULTS } from '../../core/waves.js';
import { ROPE_LENGTH } from '../../core/lab-16-physics.js';
import { format } from '../../core/units.js';
import { GraphRenderer } from '../../engines/graph.js';
import { Timeline } from '../../engines/timeline.js';
import { path } from '../../engines/svg.js';
import { quantizeParameter, clampSceneValue } from '../../core/direct-manipulation.js';
import { holdTouchOnHandles } from '../../core/svg-touch-target.js';
import { VisualScene } from '../../engines/visual-engine.js';
import { computeWavelengthMarker, computeMarkedElementTraces } from './wave-visuals.js';

// SVG units per metre of transverse displacement; string, probe and source knob share it.
const WAVE_Y_SCALE = 20;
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
  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">DAO ĐỘNG & SÓNG · LỚP 11</p><h1>Sóng trên dây</h1><p>Kéo nguồn để tạo xung, di chuyển đầu dò và quan sát sóng phản xạ tại đầu cố định hoặc tự do.</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
    <section class="wave-viewport panel"><div class="wave-toolbar"><span class="tag" id="wave-scene-mode">XUNG SÓNG · ĐẦU CỐ ĐỊNH</span><strong id="wave-time">t = 0 s</strong></div>
      <svg id="wave-scene" viewBox="0 0 640 220" role="group" aria-label="Dây sóng có nguồn điều khiển, đầu phản xạ và đầu dò di chuyển được">
        <defs><pattern id="wave-wall-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" class="wave-hatch-line"/></pattern></defs>
        <line class="wave-axis" data-pve-layer="environment" x1="40" y1="110" x2="600" y2="110"></line><g id="wave-guides" class="wave-guides" data-pve-layer="environment" aria-hidden="true"></g><g id="wave-element-traces" class="wave-element-traces" data-pve-layer="measurements" aria-hidden="true"></g><path id="wave-envelope" class="wave-envelope" data-pve-layer="environment" aria-hidden="true"></path>
        <g id="wave-driver" class="wave-driver" data-pve-layer="apparatus" aria-hidden="true"><line id="wave-driver-rod" class="wave-driver-rod" x1="40" y1="150" x2="40" y2="110"></line><rect class="wave-driver-box" x="16" y="150" width="48" height="36" rx="6"></rect><rect class="wave-driver-slot" x="36" y="146" width="8" height="8" rx="2"></rect><circle class="wave-driver-dial" cx="30" cy="168" r="7"></circle><path class="wave-driver-wave" d="M44,168 q4,-6 8,0 t8,0"></path></g>
        <g id="wave-end-fixed" class="wave-end" data-pve-layer="apparatus" aria-hidden="true"><rect class="wave-wall" x="606" y="28" width="30" height="164" fill="url(#wave-wall-hatch)"></rect><line class="wave-wall-face" x1="606" y1="28" x2="606" y2="192"></line><rect class="wave-clamp" x="596" y="101" width="14" height="18" rx="3"></rect></g>
        <g id="wave-end-free" class="wave-end" data-pve-layer="apparatus" aria-hidden="true"><line class="wave-pole" x1="606" y1="26" x2="606" y2="190"></line><rect class="wave-pole-base" x="590" y="188" width="32" height="8" rx="3"></rect><ellipse id="wave-end-ring" class="wave-ring" cx="606" cy="110" rx="9" ry="5"></ellipse></g>
        <path id="wave-profile-core" class="wave-profile-core" data-pve-layer="objects" aria-hidden="true"></path><path id="wave-profile" class="wave-profile" data-pve-layer="objects"></path><g id="wave-beads" class="wave-beads" data-pve-layer="objects" aria-hidden="true"></g>
        <g id="wave-dims" class="wave-dims" data-pve-layer="measurements" aria-hidden="true"><g id="wave-lambda" class="wave-dim"><line class="wave-lambda-drop"></line><line class="wave-lambda-drop"></line><line class="wave-dim-line"></line><path class="wave-dim-arrow"></path><path class="wave-dim-arrow"></path><line class="wave-dim-tick"></line><line class="wave-dim-tick"></line><rect class="wave-lambda-pill" rx="6"></rect><text class="wave-dim-label"></text></g><g id="wave-amp" class="wave-dim"><line class="wave-dim-line"></line><text class="wave-dim-label"></text></g><g id="wave-nodes"></g></g>
        <line id="wave-probe-line" class="wave-probe-line" data-pve-layer="measurements" x1="180" y1="38" x2="180" y2="182"></line><circle id="wave-probe" class="wave-probe" data-pve-layer="measurements" cx="180" cy="110" r="7"></circle>
        <g id="wave-probe-control" class="wave-control" data-pve-layer="interaction" data-wave-drag="probe" role="slider" tabindex="0" aria-label="Vị trí đầu dò" aria-valuemin="0" aria-valuemax="8" aria-valuenow="2"><circle class="wave-hit-target" cx="180" cy="31" r="60"></circle><circle class="wave-handle-halo" cx="180" cy="31" r="20"></circle><circle class="wave-handle" cx="180" cy="31" r="9"></circle><text x="180" y="16" text-anchor="middle">ĐẦU DÒ</text></g>
        <g id="wave-source-control" class="wave-control" data-pve-layer="interaction" data-wave-drag="source" role="slider" tabindex="0" aria-label="Biên độ nguồn" aria-valuemin="0.1" aria-valuemax="2" aria-valuenow="0.5"><line id="wave-source-arm" class="wave-source-arm" x1="20" y1="110" x2="40" y2="110"></line><circle class="wave-hit-target" id="wave-source-hit" cx="40" cy="110" r="60"></circle><circle class="wave-handle-halo" id="wave-source-halo" cx="40" cy="110" r="20"></circle><circle class="wave-source-handle" id="wave-source-handle" cx="40" cy="110" r="10"></circle><text x="72" y="182" class="wave-drag-label">KÉO NGUỒN</text></g>
        <text x="40" y="212" text-anchor="middle">0 m</text><text id="wave-length-label" x="600" y="212" text-anchor="middle">8 m</text><text x="592" y="104" text-anchor="end">x</text>
      </svg>
      <p class="wave-legend" aria-hidden="true"><span class="lg-bead">Phần tử dây: chỉ dao động lên – xuống</span><span class="lg-mark">Phần tử đánh dấu</span><span class="lg-dir">Sóng truyền dọc theo dây →</span></p>
      <p class="wave-gesture-hint" id="wave-gesture-hint">Kéo nút NGUỒN lên hoặc xuống rồi thả để phát xung. Kéo ĐẦU DÒ dọc theo dây để đo tại vị trí khác.</p>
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
    // A single pulse has no frequency or wavelength: hide them and show the pulse width instead.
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
      ? `XUNG SÓNG · ĐẦU ${params.boundary === 'fixed' ? 'CỐ ĐỊNH' : 'TỰ DO'}`
      : params.mode === 'harmonic'
        ? `NGUỒN TUẦN HOÀN · ĐẦU ${params.boundary === 'fixed' ? 'CỐ ĐỊNH' : 'TỰ DO'}`
        : params.mode === 'standing' ? 'SÓNG DỪNG' : params.mode === 'interference' ? 'GIAO THOA HAI SÓNG' : 'SÓNG TRUYỀN LÝ TƯỞNG';
    main.querySelector('#wave-gesture-hint').textContent = isRopeMode()
      ? 'Kéo nút NGUỒN lên hoặc xuống rồi thả để phát sóng. Kéo ĐẦU DÒ dọc theo dây để đo tại vị trí khác.'
      : 'Kéo nút NGUỒN để đổi biên độ. Kéo ĐẦU DÒ dọc theo dây để quan sát một phần tử khác.';
  }
  // Beads sit at fixed x (every 5th profile sample = 0.25 m on the 8 m rope) and take the model displacement there:
  // they move only perpendicular to the string, so particle motion and wave propagation stay visually distinct.
  const beadLayer = main.querySelector('#wave-beads'), guideLayer = main.querySelector('#wave-guides'), traceLayer = main.querySelector('#wave-element-traces'), SVGNS = 'http://www.w3.org/2000/svg';
  const beads = [], markedIndices = [];
  const FEATURED_BEAD = 12;
  for (let index = 0; index <= 32; index++) {
    const marked = index % 8 === 4;
    const featured = index === FEATURED_BEAD;
    const bead = document.createElementNS(SVGNS, 'circle');
    bead.setAttribute('class', featured ? 'wave-bead is-marked is-featured' : marked ? 'wave-bead is-marked' : 'wave-bead');
    bead.setAttribute('r', featured ? '6.5' : marked ? '5.5' : '3');
    beadLayer.append(bead); beads.push(bead);
    if (marked) {
      markedIndices.push(index);
      const guide = document.createElementNS(SVGNS, 'line');
      guide.dataset.index = String(index);
      if (featured) guide.setAttribute('class', 'is-featured');
      guide.setAttribute('y1', '30'); guide.setAttribute('y2', '190');
      guideLayer.append(guide);
    }
  }
  const dim = selector => {
    const group = main.querySelector(selector);
    return {
      group,
      line: group.querySelector('.wave-dim-line'),
      ticks: group.querySelectorAll('.wave-dim-tick'),
      drops: group.querySelectorAll('.wave-lambda-drop'),
      arrows: group.querySelectorAll('.wave-dim-arrow'),
      pill: group.querySelector('.wave-lambda-pill'),
      label: group.querySelector('.wave-dim-label')
    };
  };
  const lambdaDim = dim('#wave-lambda'), ampDim = dim('#wave-amp'), nodeLayer = main.querySelector('#wave-nodes');
  const set = (element, values) => { for (const key in values) element.setAttribute(key, values[key]); };
  function drawApparatus(points, state, sceneX) {
    const rope = isRopeMode();
    const step = (points.length - 1) / 32;
    beads.forEach((bead, index) => { const point = points[Math.round(index * step)]; set(bead, { cx: sceneX(point.x).toFixed(2), cy: (110 - point.y * WAVE_Y_SCALE).toFixed(2) }); });
    for (const guide of guideLayer.children) { const x = sceneX(points[Math.round(Number(guide.dataset.index) * step)].x).toFixed(2); set(guide, { x1: x, x2: x }); }
    // Short vertical motion trace for each marked rope element, strictly at fixed x.
    const traceParts = [];
    const traces = computeMarkedElementTraces(model, markedIndices, state.time, { beadCount: 32, steps: 5 });
    for (const trace of traces) {
      const mIndex = trace.beadIndex;
      const mx = sceneX(trace.x);
      const curY = 110 - trace.currentY * WAVE_Y_SCALE;
      const yTop = 110 - trace.maxY * WAVE_Y_SCALE;
      const yBot = 110 - trace.minY * WAVE_Y_SCALE;
      if (yBot - yTop > 1.5) {
        traceParts.push(`<line class="wave-element-trace-bar" x1="${mx.toFixed(1)}" y1="${yTop.toFixed(1)}" x2="${mx.toFixed(1)}" y2="${yBot.toFixed(1)}"/>`);
        for (let s = 0; s < trace.samples.length - 1; s++) {
          const sample = trace.samples[s];
          const gy = 110 - sample.y * WAVE_Y_SCALE;
          const opacity = (0.16 + (1 - sample.age) * 0.42).toFixed(2);
          const radius = (2.1 + (1 - sample.age) * 2.1).toFixed(1);
          traceParts.push(`<circle class="wave-element-ghost" cx="${mx.toFixed(1)}" cy="${gy.toFixed(1)}" r="${radius}" opacity="${opacity}"/>`);
        }
      }
      if (mIndex === FEATURED_BEAD) {
        // Explicit up-down track arrows at fixed x, plus live vertical velocity arrow when moving.
        traceParts.push(`<path class="wave-element-arrow" d="M${mx.toFixed(1)},28 l-4,7 h8 Z M${mx.toFixed(1)},192 l-4,-7 h8 Z"/>`);
        if (Math.abs(trace.vy) > 0.08) {
          const dir = trace.vy > 0 ? -1 : 1; // +y physics is -y SVG
          const len = Math.min(26, Math.max(10, Math.abs(trace.vy) * 4));
          const tipY = Math.max(36, Math.min(184, curY + dir * len));
          traceParts.push(`<line class="wave-element-vel-line" x1="${mx.toFixed(1)}" y1="${curY.toFixed(1)}" x2="${mx.toFixed(1)}" y2="${tipY.toFixed(1)}"/><path class="wave-element-vel-head" d="M${mx.toFixed(1)},${(tipY + dir * 5).toFixed(1)} l-4,${(-dir * 6).toFixed(1)} h8 Z"/>`);
        }
        traceParts.push(`<text class="wave-element-caption" x="${(mx + 8).toFixed(1)}" y="189">↕ x cố định</text>`);
      }
    }
    traceLayer.innerHTML = traceParts.join('');
    main.querySelector('#wave-driver').style.display = rope ? '' : 'none';
    main.querySelector('#wave-end-fixed').style.display = rope && params.boundary === 'fixed' ? '' : 'none';
    main.querySelector('#wave-end-free').style.display = rope && params.boundary === 'free' ? '' : 'none';
    main.querySelector('#wave-end-ring').setAttribute('cy', (110 - points[points.length - 1].y * WAVE_Y_SCALE).toFixed(2));
    // Wavelength and amplitude dimension markers driven purely by the wave model.
    const length = model.length ?? 10, k = model.waveNumber, A = params.amplitude, lambda = params.wavelength;
    const marker = computeWavelengthMarker({
      mode: params.mode, amplitude: A, wavelength: lambda, frequency: params.frequency,
      phase: params.phase, phaseDifference: params.phaseDifference, time: state.time, length
    });
    lambdaDim.group.style.display = marker ? '' : 'none';
    ampDim.group.style.display = marker && marker.crestX !== null && !marker.isReference ? '' : 'none';
    if (marker) {
      const x1 = sceneX(marker.x1), x2 = sceneX(marker.x2);
      const anchorSvgY = 110 - marker.anchorY * WAVE_Y_SCALE;
      const peakY = 110 - marker.amplitudeValue * WAVE_Y_SCALE;
      const y = marker.isReference ? 30 : Math.max(24, Math.min(peakY - 14, 52));
      const midX = (x1 + x2) / 2;
      const labelText = `λ = ${format(lambda)} m`;
      set(lambdaDim.line, { x1: x1.toFixed(1), x2: x2.toFixed(1), y1: y.toFixed(1), y2: y.toFixed(1) });
      set(lambdaDim.ticks[0], { x1: x1.toFixed(1), x2: x1.toFixed(1), y1: (y - 6).toFixed(1), y2: (y + 6).toFixed(1) });
      set(lambdaDim.ticks[1], { x1: x2.toFixed(1), x2: x2.toFixed(1), y1: (y - 6).toFixed(1), y2: (y + 6).toFixed(1) });
      set(lambdaDim.arrows[0], { d: `M${x1.toFixed(1)},${y.toFixed(1)} l7,-4 v8 Z` });
      set(lambdaDim.arrows[1], { d: `M${x2.toFixed(1)},${y.toFixed(1)} l-7,-4 v8 Z` });
      if (marker.isReference) {
        set(lambdaDim.drops[0], { visibility: 'hidden' });
        set(lambdaDim.drops[1], { visibility: 'hidden' });
      } else {
        set(lambdaDim.drops[0], { visibility: 'visible', x1: x1.toFixed(1), x2: x1.toFixed(1), y1: y.toFixed(1), y2: anchorSvgY.toFixed(1) });
        set(lambdaDim.drops[1], { visibility: 'visible', x1: x2.toFixed(1), x2: x2.toFixed(1), y1: y.toFixed(1), y2: anchorSvgY.toFixed(1) });
      }
      const pillW = Math.max(76, labelText.length * 8.2 + 12);
      set(lambdaDim.pill, { x: (midX - pillW / 2).toFixed(1), y: (y - 21).toFixed(1), width: pillW.toFixed(1), height: '18' });
      set(lambdaDim.label, { x: midX.toFixed(1), y: (y - 8).toFixed(1) });
      lambdaDim.label.textContent = labelText;
      if (marker.crestX !== null && !marker.isReference) {
        const xc = sceneX(marker.crestX), crestY = 110 - marker.amplitudeValue * WAVE_Y_SCALE;
        set(ampDim.line, { x1: xc.toFixed(1), x2: xc.toFixed(1), y1: '110', y2: crestY.toFixed(1) });
        set(ampDim.label, { x: (xc + 6).toFixed(1), y: ((110 + crestY) / 2 + 4).toFixed(1) });
        ampDim.label.textContent = marker.amplitudeLabel;
      }
    }
    const envelope = main.querySelector('#wave-envelope');
    main.querySelector('.wave-legend .lg-dir').hidden = params.mode === 'standing';
    const envelopeKey = `${lambda}|${A}|${length}`;
    if (params.mode === 'standing' && envelope.dataset.key !== envelopeKey) {
      envelope.dataset.key = envelopeKey;
      const upper = [], lower = [];
      for (let i = 0; i <= 160; i++) { const x = length * i / 160, e = 2 * A * Math.abs(Math.sin(k * x)) * WAVE_Y_SCALE; upper.push([sceneX(x), 110 - e]); lower.push([sceneX(x), 110 + e]); }
      envelope.setAttribute('d', `${path(upper)} ${path(lower)}`);
    }
    if (params.mode === 'standing') {
      const key = `${lambda}|${length}|${A}`;
      if (nodeLayer.dataset.key !== key) {
        nodeLayer.dataset.key = key; nodeLayer.replaceChildren();
        // Wide spacing: letters N / B. Narrow spacing: small markers so nodes and antinodes stay visible.
        if (lambda / 2 * 560 / length < 34) {
          for (let x = 0; x <= length + 1e-9; x += lambda / 2) { const c = document.createElementNS(SVGNS, 'circle'); set(c, { cx: sceneX(x), cy: 110, r: 2.6, class: 'wave-node-dot' }); nodeLayer.append(c); }
          for (let x = lambda / 4; x <= length + 1e-9; x += lambda / 2) { const c = document.createElementNS(SVGNS, 'circle'); set(c, { cx: sceneX(x), cy: Math.max(16, 110 - 2 * A * WAVE_Y_SCALE - 6), r: 2.6, class: 'wave-antinode-dot' }); nodeLayer.append(c); }
        } else {
          for (let x = 0; x <= length + 1e-9; x += lambda / 2) { const t = document.createElementNS(SVGNS, 'text'); set(t, { x: sceneX(x), y: 128, 'text-anchor': 'middle', class: 'wave-node-label' }); t.textContent = 'N'; nodeLayer.append(t); }
          for (let x = lambda / 4; x <= length + 1e-9; x += lambda / 2) { const t = document.createElementNS(SVGNS, 'text'); set(t, { x: sceneX(x), y: Math.max(20, 110 - 2 * A * WAVE_Y_SCALE - 8), 'text-anchor': 'middle', class: 'wave-antinode-label' }); t.textContent = 'B'; nodeLayer.append(t); }
        }
      }
    } else { envelope.removeAttribute('d'); envelope.dataset.key = ''; if (nodeLayer.dataset.key) { nodeLayer.dataset.key = ''; nodeLayer.replaceChildren(); } }
  }
  function frame(time) {
    const state = model.at(time);
    scene.duration=model.duration;scene.renderFrame(time,state);
    const points = model.profile(time);
    const length = model.length ?? 10;
    const sceneX = position => 40 + position / length * 560;
    const probeX = sceneX(state.probePosition);
    const profilePath = path(points.map(point => [sceneX(point.x), 110 - point.y * WAVE_Y_SCALE]));
    main.querySelector('#wave-profile').setAttribute('d', profilePath);
    main.querySelector('#wave-profile-core').setAttribute('d', profilePath);
    drawApparatus(points, state, sceneX);
    main.querySelector('#wave-probe').setAttribute('cx', probeX);
    main.querySelector('#wave-probe').setAttribute('cy', 110 - state.displacement * WAVE_Y_SCALE);
    for (const element of [main.querySelector('#wave-probe-line'), main.querySelector('#wave-probe-control .wave-hit-target'), main.querySelector('#wave-probe-control .wave-handle-halo'), main.querySelector('#wave-probe-control .wave-handle')]) {
      element.setAttribute('x1', probeX); element.setAttribute('x2', probeX); element.setAttribute('cx', probeX);
    }
    main.querySelector('#wave-probe-control text').setAttribute('x', probeX);
    const idleSourceY = 110 - params.amplitude * WAVE_Y_SCALE;
    const sourceY = sourcePreviewY ?? (timeline.state.get().playing || state.time > 0 ? 110 - (state.sourceDisplacement ?? points[0].y) * WAVE_Y_SCALE : idleSourceY);
    main.querySelector('#wave-source-arm').setAttribute('y2', sourceY);
    main.querySelector('#wave-source-hit').setAttribute('cy', sourceY);
    main.querySelector('#wave-source-halo').setAttribute('cy', sourceY);
    main.querySelector('#wave-source-handle').setAttribute('cy', sourceY);
    main.querySelector('#wave-driver-rod').setAttribute('y2', sourceY);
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
      // The rope bench is 8 m long; keep a probe placed on the 10 m ideal string inside it when switching modes.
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
      // Changing the source frequency keeps the string (and so c); λ follows. Changing c means a different string.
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
    const matrix = waveScene.getScreenCTM(); if (!matrix) return;
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  };
  const updateDrag = event => {
    if (!draggingWave || event.pointerId !== draggingWave.pointerId) return;
    const point = scenePoint(event); if (!point) return;
    if (draggingWave.type === 'probe') {
      const length = model.length ?? 10;
      const raw = clampSceneValue(draggingWave.value + (point.x - draggingWave.start.x) * length / 560, 0, length);
      const probePosition = quantizeParameter(raw / length, { min: 0, max: length, step: 0.1 });
      updateModel({ ...params, probePosition }, { keepTime: true });
    } else {
      // On small screens 1 m of amplitude is only ~9 px; use at least 36 screen px per metre so a
      // finger can set 0.1 m steps. The knob still shows the model amplitude, not the finger.
      const screenScale = Math.hypot(waveScene.getScreenCTM()?.d || 0, waveScene.getScreenCTM()?.c || 0) || 1;
      const pxPerMetre = Math.max(WAVE_Y_SCALE * screenScale, 36);
      const raw = clampSceneValue(draggingWave.value + (draggingWave.startClientY - event.clientY) / pxPerMetre, 0.1, 2);
      const amplitude = quantizeParameter((raw - 0.1) / 1.9, { min: 0.1, max: 2, step: 0.1 });
      // The knob shows exactly the amplitude the model uses (no drift past the clamp).
      sourcePreviewY = 110 - amplitude * WAVE_Y_SCALE;
      updateModel({ ...params, amplitude }, { keepTime: true });
    }
  };
  waveScene.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const control = event.target.closest('[data-wave-drag]');
    if (!control) return;
    const point = scenePoint(event); if (!point) return;
    timeline.pause();
    draggingWave = { pointerId: event.pointerId, type: control.dataset.waveDrag, start: point, startClientY: event.clientY, value: control.dataset.waveDrag === 'probe' ? params.probePosition : params.amplitude };
    waveScene.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  }, { signal: abort.signal });
  waveScene.addEventListener('pointermove', updateDrag, { signal: abort.signal });
  const endWaveDrag = (event, launchSource) => {
    if (!draggingWave || event.pointerId !== draggingWave.pointerId) return;
    const releasedSource = draggingWave.type === 'source';
    try { if (waveScene.hasPointerCapture?.(event.pointerId)) waveScene.releasePointerCapture(event.pointerId); } catch { /* detached target */ }
    draggingWave = null; sourcePreviewY = null;
    if (launchSource && releasedSource && isRopeMode()) { timeline.reset(model.duration); timeline.play(); } else frame(timeline.state.get().time);
    persist();
  };
  waveScene.addEventListener('pointerup', event => endWaveDrag(event, true), { signal: abort.signal });
  waveScene.addEventListener('pointercancel', event => endWaveDrag(event, false), { signal: abort.signal });
  waveScene.addEventListener('lostpointercapture', event => endWaveDrag(event, false), { signal: abort.signal });
  scene.registerCleanup(()=>{if(draggingWave){try{if(waveScene.hasPointerCapture?.(draggingWave.pointerId))waveScene.releasePointerCapture(draggingWave.pointerId);}catch{/* detached target */}draggingWave=null;sourcePreviewY=null;}});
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
        event.preventDefault(); timeline.reset(model.duration); timeline.play();
      }
    });
  }
  bind('#wave-launch', 'click', () => { timeline.reset(model.duration); timeline.play(); });
  bind('#play', 'click', () => timeline.state.get().playing ? timeline.pause() : timeline.play());
  bind('#reset', 'click', () => { timeline.reset(model.duration); persist(); });
  bind('#scrubber', 'input', event => { timeline.seek(Number(event.target.value) / 1000 * model.duration); persist(); });
  bind('#playback-rate', 'change', event => timeline.rate(Number(event.target.value)));
  const unsubscribe = timeline.state.subscribe(state => { play.textContent = state.playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy'); });
  graphs.forEach(graph => graph.setModel(model));
  timeline.reset(model.duration);
  timeline.seek(savedTime);
  frame(savedTime);
  context.activeSimulation = () => ({ id, parameters: { ...params }, state: timeline.state.get(), measurements: model.at(timeline.state.get().time), graphs: ['displacement', 'particleVelocity'] });
  persist();
  return () => { persist(); abort.abort(); unsubscribe(); timeline.destroy(); scene.destroy(); if(context.visualScene===scene)context.visualScene=null; context.activeSimulation = null; };
}
