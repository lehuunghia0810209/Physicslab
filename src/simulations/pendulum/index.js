import '../../styles/mechanics.css';
import './pendulum.css';
import { createPendulum, PENDULUM_DEFAULTS, PENDULUM_LIMITS } from '../../core/pendulum.js';
import { format } from '../../core/units.js';
import { Timeline } from '../../engines/timeline.js';
import { GraphRenderer } from '../../engines/graph.js';
import { apparatusMarkup } from '../../engines/apparatus.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import { clampSceneValue } from '../../core/direct-manipulation.js';
import { holdTouchOnHandles } from '../../core/svg-touch-target.js';

const VIEW = { width: 760, height: 440 };
const PIVOT = { x: 380, y: 50 };
const PX_PER_M = 162; // the longest string (2 m) still hangs above the floor
const RAD = Math.PI / 180;
const DIAL = 96;
const WEIGHT_PX = 58; // the weight arrow keeps this length; the other forces share its scale
const PARAMETERS = [
  ['length', 'Chiều dài dây l', .05, 'm'], ['mass', 'Khối lượng m', .05, 'kg'], ['angle', 'Góc thả α₀', 1, '°'],
  ['gravity', 'Trọng trường g', .1, 'm/s²'], ['drag', 'Lực cản (hệ số b)', .005, 'kg/s']
];
const READOUTS = [
  ['thetaDegrees', 'Góc lệch α', '°'], ['speed', 'Tốc độ', 'm/s'], ['tension', 'Lực căng dây', 'N'],
  ['period', 'Chu kì đo được', 's'], ['smallAnglePeriod', '2π√(l/g)', 's'], ['totalEnergy', 'Cơ năng', 'J']
];
const ENERGIES = [['ke', 'Động năng', 'kineticEnergy'], ['pe', 'Thế năng', 'potentialEnergy'], ['lost', 'Đã chuyển thành nhiệt', 'lostEnergy']];
const ASSUMPTIONS = [
  'Vật nhỏ coi là chất điểm; dây nhẹ, không dãn và luôn căng (góc thả tối đa 80°).',
  'Chuyển động được tính từ phương trình đầy đủ α″ = −(g/l)·sin α, không dùng công thức góc nhỏ.',
  'Lực cản tỉ lệ với tốc độ: F = −b·v. Khi b = 0, cơ năng được bảo toàn.'
];
const COLUMNS = [
  ['t', 'Thời gian', 's', 't_s'], ['thetaDegrees', 'Góc lệch', '°', 'angle_deg'], ['speed', 'Tốc độ', 'm/s', 'speed_m_s'],
  ['tension', 'Lực căng dây', 'N', 'tension_N'], ['kineticEnergy', 'Động năng', 'J', 'KE_J'], ['potentialEnergy', 'Thế năng', 'J', 'PE_J'],
  ['period', 'Chu kì đo được', 's', 'T_s'], ['smallAnglePeriod', 'Chu kì theo công thức góc nhỏ', 's', 'T0_s']
].map(([key, label, unit, csv]) => ({ key, label, unit, csv }));
const at = (theta, r) => [PIVOT.x + r * Math.sin(theta), PIVOT.y + r * Math.cos(theta)];
const p = n => n.toFixed(1);

function dialMarkup() {
  const from = at(-80 * RAD, DIAL), to = at(80 * RAD, DIAL);
  let out = `<path class="pd-dial" d="M${from.map(p).join(' ')}A${DIAL} ${DIAL} 0 0 0 ${to.map(p).join(' ')}"/>`;
  for (let a = -80; a <= 80; a += 10) {
    const major = a % 30 === 0, [x1, y1] = at(a * RAD, DIAL), [x2, y2] = at(a * RAD, DIAL + (major ? 10 : 5));
    out += `<line class="pd-dial" x1="${p(x1)}" y1="${p(y1)}" x2="${p(x2)}" y2="${p(y2)}"/>`;
    if (major && a) { const [x, y] = at(a * RAD, DIAL + 22); out += `<text class="pd-dial-text" x="${p(x)}" y="${p(y + 4)}" text-anchor="middle">${Math.abs(a)}°</text>`; }
  }
  return out;
}

function arrow(cls, x, y, dx, dy, length, label) {
  if (length < 7) return '';
  const ex = x + dx * length, ey = y + dy * length, h = Math.min(10, length * .42), w = h * .4, tx = ex + dx * 13, ty = ey + dy * 13;
  return `<line class="pd-vec ${cls}" x1="${p(x)}" y1="${p(y)}" x2="${p(ex - dx * h * .8)}" y2="${p(ey - dy * h * .8)}"/>`
    + `<path class="pd-head ${cls}" d="M${p(ex)} ${p(ey)}L${p(ex - dx * h - dy * w)} ${p(ey - dy * h + dx * w)}L${p(ex - dx * h + dy * w)} ${p(ey - dy * h - dx * w)}Z"/>`
    + `<text class="pd-label ${cls}" x="${p(tx)}" y="${p(ty + 4)}" text-anchor="middle">${label}</text>`;
}

export function mount(main, context) {
  const { progress } = context, id = 'simple-pendulum', abort = new AbortController(), { signal } = abort;
  const saved = progress.get().sessions[id];
  let params = { ...PENDULUM_DEFAULTS }, model;
  try { model = createPendulum(saved?.parameters); if (!model.period) throw new RangeError('Con lắc đứng yên.'); params = { ...model.parameters }; }
  catch { model = createPendulum(params); } // damaged saved session: start from the defaults
  let vectors = saved?.setup?.vectors !== 0, compare = saved?.setup?.compare === 1;
  progress.visit(id, 'Khám phá con lắc đơn');

  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">Dao động · Lớp 11</p><h1>Con lắc đơn</h1><p>Kéo quả nặng lệch khỏi vị trí cân bằng rồi thả. Đo chu kì và so với công thức góc nhỏ.</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
  <div class="mechanics-layout physics-first-layout"><section class="mechanics-workbench"><div class="mechanics-viewport physics-first-panel">
    <div class="mechanics-viewport-top"><strong id="mechanics-time">t = 0 s</strong></div>
    <div class="pendulum-visual physics-stage"><svg id="pendulum-scene" viewBox="0 0 ${VIEW.width} ${VIEW.height}" role="group" aria-label="Con lắc đơn treo trên giá, có thước đo góc. Kéo quả nặng để chọn góc thả.">
      <defs><linearGradient id="pd-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c8588"/><stop offset=".35" stop-color="#eef1f1"/><stop offset="1" stop-color="#596164"/></linearGradient>
      <radialGradient id="pd-shadow"><stop offset="0" stop-color="#0b1211" stop-opacity=".3"/><stop offset="1" stop-color="#0b1211" stop-opacity="0"/></radialGradient></defs>
      <g aria-hidden="true"><rect class="pd-floor" x="-600" y="404" width="1960" height="300"/><line class="pd-floor-line" x1="-600" x2="1360" y1="404" y2="404"/>
        ${apparatusMarkup('stand', 34, 412, { scale: .86 })}${apparatusMarkup('stand', 726, 412, { scaleX: -.86, scaleY: .86 })}
        <rect x="4" y="30" width="752" height="9" rx="4" fill="url(#pd-bar)"/><rect class="pd-clamp" x="366" y="24" width="28" height="24" rx="4"/>
        ${dialMarkup()}<line class="pd-rest" x1="${PIVOT.x}" x2="${PIVOT.x}" y1="${PIVOT.y}" y2="404"/></g>
      <g id="pd-guides" aria-hidden="true"></g><ellipse id="pd-shade" cy="408" rx="26" ry="4" fill="url(#pd-shadow)"/>
      <g id="pd-ghost" aria-hidden="true"></g><line id="pd-string" class="pd-string" x1="${PIVOT.x}" y1="${PIVOT.y}"/><circle class="pd-pivot" cx="${PIVOT.x}" cy="${PIVOT.y}" r="4"/>
      <g id="pd-bob">${apparatusMarkup('steel-ball', 0, 0)}</g><g id="pd-vectors" data-pve-layer="vectors"></g>
      <text id="pd-angle" class="pd-angle" text-anchor="middle"></text>
      <circle id="pendulum-bob" class="pd-hit" r="30" tabindex="0" role="slider" aria-label="Kéo quả nặng để chọn góc thả" aria-valuemin="-80" aria-valuemax="80"/>
    </svg></div>
    <p class="scene-gesture-hint">Kéo quả nặng rồi thả tay: con lắc dao động ngay. Khi chọn quả nặng, phím ← → đổi góc thả.</p>
    <div class="mechanics-quick pd-toggles"><label><input type="checkbox" id="pendulum-show-vectors" ${vectors ? 'checked' : ''}> Hiện các lực</label><label><input type="checkbox" id="pendulum-compare" ${compare ? 'checked' : ''}> So với công thức góc nhỏ</label></div>
    <div class="mechanics-controls"><div class="mechanics-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="reset-time">Về lúc thả</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
      <label class="timeline-label" for="scrubber">Thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Thời điểm trong mô phỏng"></div>
    <div class="mechanics-energy-bars pd-energy">${ENERGIES.map(([key, label]) => `<div class="energy-item" id="pd-${key}"><span></span><progress value="0" max="100" aria-label="${label}"></progress></div>`).join('')}</div>
    <div class="mechanics-measurements physics-first-meters">${READOUTS.map(([key, label, unit]) => `<div><span>${label}</span><strong data-readout="${key}">0</strong><small>${unit}</small></div>`).join('')}</div>
  </div></section><aside class="mechanics-panel physics-first-controls"><div class="control-heading"><h2>Thiết lập</h2></div>
    <div class="mechanics-parameters">${PARAMETERS.map(([key, label, step]) => `<div class="mechanics-parameter"><label for="param-${key}">${label}</label><input id="param-${key}" type="range" min="${PENDULUM_LIMITS[key][0]}" max="${PENDULUM_LIMITS[key][1]}" step="${step}"><span data-param-value="${key}"></span></div>`).join('')}</div>
    <button class="button secondary" id="reset" type="button">Khôi phục thiết lập đầu</button><p id="model-note" class="mechanics-note" role="status"></p>
    <details class="assumptions"><summary>Giả định vật lí</summary><ul>${ASSUMPTIONS.map(text => `<li>${text}</li>`).join('')}</ul></details></aside></div>
  <section class="mechanics-graphs"><div class="section-heading"><div><h2>Góc lệch và vận tốc theo thời gian</h2><p id="pd-graph-note"></p></div></div><div class="graphs-grid"><article class="graph-card" id="graph-theta"></article><article class="graph-card" id="graph-velocity"></article></div></section>
  <section id="simulation-measurements"></section>`;

  const $ = selector => main.querySelector(selector);
  const svg = $('#pendulum-scene'), handle = $('#pendulum-bob'), play = $('#play'), scrubber = $('#scrubber');
  const thetaGraph = new GraphRenderer($('#graph-theta'), { key: 'thetaDegrees', label: 'Góc lệch · α–t', unit: '°' });
  const speedGraph = new GraphRenderer($('#graph-velocity'), { key: 'velocity', label: 'Vận tốc · v–t', unit: 'm/s' });
  const readout = Object.fromEntries(READOUTS.map(([key]) => [key, $(`[data-readout="${key}"]`)]));
  const timeline = new Timeline(model.duration, frame, () => { progress.complete(id); persist(); });
  const values = time => ({ ...model.at(time), period: model.period, smallAnglePeriod: model.smallAnglePeriod });
  const now = () => timeline.state.get();
  function persist() { progress.session(id, { parameters: { ...params }, time: now().time, setup: { vectors: vectors ? 1 : 0, compare: compare ? 1 : 0 } }); }

  function draw(s) {
    const r = params.length * PX_PER_M, [x, y] = at(s.theta, r), size = 1.6 * Math.cbrt(params.mass), radius = 17.5 * size;
    $('#pd-string').setAttribute('x2', p(x)); $('#pd-string').setAttribute('y2', p(y));
    $('#pd-bob').setAttribute('transform', `translate(${p(x)} ${p(y)}) scale(${size.toFixed(3)})`);
    $('#pd-shade').setAttribute('cx', p(x));
    handle.setAttribute('cx', p(x)); handle.setAttribute('cy', p(y)); handle.setAttribute('r', p(Math.max(28, radius + 6)));
    handle.setAttribute('aria-valuenow', String(params.angle)); handle.setAttribute('aria-valuetext', `Góc thả ${format(params.angle, 0)} độ`);
    // Current angle on the protractor and the height above the lowest point.
    const side = s.theta < 0 ? -1 : 1, start = Math.abs(params.angle) * RAD, arc = DIAL - 26, low = PIVOT.y + r;
    $('#pd-guides').innerHTML = `<path class="pd-swing" d="M${at(-start, r).map(p).join(' ')}A${p(r)} ${p(r)} 0 0 0 ${at(start, r).map(p).join(' ')}"/>`
      + `<path class="pd-arc" d="M${PIVOT.x} ${PIVOT.y + arc}A${arc} ${arc} 0 0 ${side > 0 ? 0 : 1} ${at(s.theta, arc).map(p).join(' ')}"/>`
      + (s.height * PX_PER_M > 16 ? `<path class="pd-height" d="M${PIVOT.x} ${p(y)}H${p(x - side * radius)}M${PIVOT.x - side * 9} ${p(y)}V${p(low)}M${PIVOT.x - side * 14} ${p(low)}h${side * 28}"/><text class="pd-height-text" x="${PIVOT.x - side * 16}" y="${p((y + low) / 2 + 4)}" text-anchor="${side > 0 ? 'end' : 'start'}">h = ${format(s.height)} m</text>` : '');
    const angleText = $('#pd-angle'), [lx, ly] = at(-.36 * side, DIAL - 40);
    angleText.setAttribute('x', p(lx)); angleText.setAttribute('y', p(ly + 4)); angleText.textContent = `${format(Math.abs(s.thetaDegrees), 0)}°`;
    if (compare) {
      const [gx, gy] = at(s.smallAngleDegrees * RAD, r).map(p);
      $('#pd-ghost').innerHTML = `<line class="pd-ghost" x1="${PIVOT.x}" y1="${PIVOT.y}" x2="${gx}" y2="${gy}"/><circle class="pd-ghost" cx="${gx}" cy="${gy}" r="${p(radius)}"/>`;
    } else $('#pd-ghost').replaceChildren();
    if (vectors) {
      const k = WEIGHT_PX / s.weight, sin = Math.sin(s.theta), cos = Math.cos(s.theta), back = -Math.sign(s.theta), against = -Math.sign(s.velocity);
      $('#pd-vectors').innerHTML = arrow('is-weight', x, y, 0, 1, WEIGHT_PX, 'P') + arrow('is-tension', x, y, -sin, -cos, s.tension * k, 'T')
        + arrow('is-restoring', x, y, back * cos, -back * sin, Math.abs(s.restoringForce) * k, 'Pₜ')
        + arrow('is-drag', x, y, against * cos, -against * sin, Math.abs(s.dragForce) * k, 'F');
    } else $('#pd-vectors').replaceChildren();
  }
  function frame(time) {
    const s = values(time);
    $('#mechanics-time').textContent = `t = ${format(s.t)} s`; scrubber.value = String(time / model.duration * 1000);
    for (const key in readout) readout[key].textContent = format(s[key], key === 'period' || key === 'smallAnglePeriod' ? 3 : 2);
    for (const [key, label, field] of ENERGIES) {
      $(`#pd-${key} span`).textContent = `${label}: ${format(s[field], 3)} J`; $(`#pd-${key} progress`).value = 100 * s[field] / model.energy0;
    }
    draw(s); thetaGraph.update(time); speedGraph.update(time);
  }
  function refresh(time = 0) {
    for (const [key, , , unit] of PARAMETERS) { $(`#param-${key}`).value = String(params[key]); $(`[data-param-value="${key}"]`).textContent = `${format(params[key], key === 'angle' ? 0 : key === 'drag' ? 3 : 2)} ${unit}`; }
    $('#pd-lost').hidden = params.drag === 0; $('#duration-label').textContent = `0 → ${format(model.duration)} s`;
    const gap = (model.period / model.smallAnglePeriod - 1) * 100;
    $('#model-note').textContent = `Góc thả ${format(Math.abs(params.angle), 0)}°: chu kì đo được ${format(model.period, 3)} s, dài hơn công thức góc nhỏ ${format(gap, 2)}%. ${gap < .5 ? 'Có thể dùng T = 2π√(l/g).' : 'Góc đã lớn: T = 2π√(l/g) chỉ còn là gần đúng.'}`;
    $('#pd-graph-note').textContent = compare ? 'Đường so sánh là dự đoán của công thức góc nhỏ với cùng góc thả.' : 'Đồ thị được đồng bộ với thời gian trên mô phỏng.';
    thetaGraph.compareModel = compare ? model.smallAngle : null; thetaGraph.setModel(model); speedGraph.setModel(model);
    timeline.reset(model.duration); if (time) timeline.seek(time); frame(now().time);
  }
  function apply(change) {
    const next = { ...params, ...change };
    if (Math.abs(next.angle) < 2) next.angle = (next.angle || params.angle) < 0 ? -2 : 2; // without a displacement there is no swing to time
    model = createPendulum(next); params = { ...model.parameters }; refresh(); persist();
  }

  mountMeasurementPanel($('#simulation-measurements'), {
    columns: COLUMNS, state: () => values(now().time), filename: 'physicslab-simple-pendulum-measurements.csv', signal,
    experiment: {
      id, title: 'Con lắc đơn', parameters: () => ({ ...params }), assumptions: ASSUMPTIONS.join(' '),
      reset: () => { timeline.reset(model.duration); persist(); }, seek: time => { timeline.seek(time); persist(); }, subscribe: fn => timeline.state.subscribe(fn)
    }
  });

  for (const [key] of PARAMETERS) $(`#param-${key}`).addEventListener('input', event => apply({ [key]: Number(event.target.value) }), { signal });
  let drag = null;
  const pointerAngle = event => {
    const matrix = svg.getScreenCTM(); if (!matrix) return params.angle;
    const q = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return clampSceneValue(Math.round(Math.atan2(q.x - PIVOT.x, Math.max(1, q.y - PIVOT.y)) / RAD), -80, 80);
  };
  holdTouchOnHandles(svg, '#pendulum-bob', signal);
  handle.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button) return;
    timeline.pause(); drag = { id: event.pointerId, moved: false }; svg.setPointerCapture(event.pointerId); event.preventDefault(); handle.focus({ preventScroll: true });
  }, { signal });
  svg.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const angle = pointerAngle(event); if (angle === params.angle && !now().time) return;
    drag.moved = true; apply({ angle });
  }, { signal });
  svg.addEventListener('pointerup', event => { if (drag?.id !== event.pointerId) return; const { moved } = drag; drag = null; if (moved) timeline.play(); }, { signal });
  for (const type of ['pointercancel', 'lostpointercapture']) svg.addEventListener(type, () => { drag = null; }, { signal });
  handle.addEventListener('keydown', event => {
    const move = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key]; if (!move) return;
    event.preventDefault(); const angle = params.angle + move; apply({ angle: Math.abs(angle) < 2 ? 2 * move : clampSceneValue(angle, -80, 80) });
  }, { signal });
  play.addEventListener('click', () => now().playing ? timeline.pause() : timeline.play(), { signal });
  $('#reset-time').addEventListener('click', () => { timeline.reset(model.duration); persist(); }, { signal });
  $('#reset').addEventListener('click', () => apply({ ...PENDULUM_DEFAULTS }), { signal });
  scrubber.addEventListener('input', event => timeline.seek(Number(event.target.value) / 1000 * model.duration), { signal });
  scrubber.addEventListener('change', persist, { signal });
  $('#playback-rate').addEventListener('change', event => timeline.rate(Number(event.target.value)), { signal });
  $('#pendulum-show-vectors').addEventListener('change', event => { vectors = event.target.checked; draw(values(now().time)); persist(); }, { signal });
  $('#pendulum-compare').addEventListener('change', event => { compare = event.target.checked; const { time, playing } = now(); refresh(time); if (playing) timeline.play(); persist(); }, { signal });
  const unsubscribe = timeline.state.subscribe(() => { const { playing, time } = now(); play.textContent = playing ? 'Tạm dừng' : time >= model.duration ? 'Chạy lại' : 'Chạy'; });
  refresh(saved?.time ?? 0);
  context.activeSimulation = () => ({ id, parameters: { ...params }, state: now(), measurements: values(now().time) });
  return () => { persist(); unsubscribe(); abort.abort(); timeline.destroy(); context.activeSimulation = null; };
}
