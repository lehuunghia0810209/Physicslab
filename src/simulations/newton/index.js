/** Newton studio — free-body force workbench with one model for scene, readouts and graphs. */
import '../../styles/mechanics.css';
import './newton.css';
import { createNewtonMotion, continueNewtonMotion, NEWTON_DEFAULTS } from '../../core/newton.js';
import { clamp, format, rulerLabelEvery } from '../../core/units.js';
import { GraphRenderer } from '../../engines/graph.js';
import { Timeline } from '../../engines/timeline.js';
import { quantizeParameter } from '../../core/direct-manipulation.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import { VisualScene, bindDragHandle } from '../../engines/visual-engine.js';
import { apparatusMarkup } from '../../engines/apparatus.js';
import { resolveNewtonForceLabels } from './scene-layout.js';

const LIMITS = { mass: [1, 30, .5], force: [-80, 80, 1], friction: [0, 1, .05], gravity: [1, 25, .1] };
const fmt = number => format(Math.abs(number) < .0005 ? 0 : number);
const readouts = [
  ['acceleration', 'Gia tốc', 'm/s²'], ['netForce', 'Hợp lực', 'N'],
  ['velocity', 'Vận tốc', 'm/s'], ['position', 'Độ dời', 'm'], ['frictionForce', 'Ma sát', 'N']
];
const fields = [
  ['mass', 'Khối lượng', 'kg'], ['force', 'Lực tác dụng', 'N'],
  ['friction', 'Hệ số ma sát', ''], ['gravity', 'Trọng trường', 'm/s²']
];

function cartWeightsMarkup(mass, deckY, cartScale) {
  const ws = cartScale * 0.48;
  const step2 = 17.5 * ws;
  const n2 = Math.min(6, Math.floor(mass / 4));
  const has1 = n2 === 0 || (mass - n2 * 4) >= 1.5;
  const cols = n2 >= 3 ? [-24 * (cartScale / 1.6), 24 * (cartScale / 1.6)] : [0];
  const leftN2 = cols.length === 2 ? Math.ceil(n2 / 2) : n2;
  const rightN2 = cols.length === 2 ? n2 - leftN2 : 0;
  const parts = [];
  const stack = (cx, count2, top1) => {
    if (!count2 && !top1) return;
    let y = deckY;
    for (let i = 0; i < count2; i++) {
      parts.push(apparatusMarkup('weight-2', cx.toFixed(1), y.toFixed(1), { scale: ws }));
      y -= step2;
    }
    if (top1) parts.push(apparatusMarkup('weight-1', cx.toFixed(1), y.toFixed(1), { scale: ws }));
  };
  stack(cols[0], leftN2, has1);
  if (cols.length === 2) stack(cols[1], rightN2, false);
  return parts.join('');
}

export function mount(main, context) {
  const { progress } = context, abort = new AbortController();
  let params = { ...NEWTON_DEFAULTS }, savedTime = 0;
  const saved = progress.get().sessions.newton;
  let model = null, blockGesture = null;
  if (saved?.parameters) {
    try {
      let restored = createNewtonMotion(Array.isArray(saved.changes) && saved.initial ? saved.initial : saved.parameters);
      if (Array.isArray(saved.changes) && saved.initial) {
        for (const change of saved.changes.slice(0, 50)) restored = continueNewtonMotion(restored, change.time, change.parameters);
      }
      model = restored; params = { ...restored.parameters }; savedTime = Number.isFinite(saved.time) ? saved.time : 0;
    } catch { model = null; params = { ...NEWTON_DEFAULTS }; }
  }
  model ??= createNewtonMotion(params);
  progress.visit('newton', 'Khám phá định luật Newton');

  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">Cơ học · Lớp 10</p><h1>Định luật II Newton</h1><p>Thử đẩy mạnh hơn hoặc đổi khối lượng. Hợp lực và gia tốc thay đổi thế nào?</p></div><a href="#/simulations" class="button secondary">Thư viện mô phỏng</a></div>
  <div class="simulation-layout physics-first-layout"><section class="simulation-workbench"><div class="viewport-panel physics-first-panel">
    <div class="viewport-top"><span id="newton-time" class="time-label">t = 0 s</span></div>
    <div class="newton-scene physics-stage" id="newton-stage" role="group" aria-label="Mô phỏng xe lăn chịu lực trên đường ray nhôm nằm ngang">
      <div class="physics-stage-tip" data-pve-layer="annotations">Kéo vòng ở đầu mũi tên để đổi F · kéo xe để tua thời gian</div>
      <svg class="newton-svg" id="newton-svg" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid meet" aria-hidden="false">
        <defs>
          <radialGradient id="nw-g-shadow"><stop offset="0" stop-color="#0b1211" stop-opacity=".32"/><stop offset="1" stop-color="#0b1211" stop-opacity="0"/></radialGradient>
        </defs>
        <g data-pve-layer="environment" aria-hidden="true">
          <rect id="nw-lab-bench" class="nw-lab-bench"/>
          <line id="nw-bench-edge" class="nw-bench-edge"/>
          <line id="nw-origin" class="nw-origin"/>
          <text id="nw-origin-label" class="nw-small-label"><tspan class="nw-sym">x</tspan> = 0</text>
          <text id="nw-strobe" class="nw-small-label nw-strobe"></text>
          <g id="nw-ghosts"></g>
        </g>
        <g data-pve-layer="apparatus" aria-hidden="true">
          <g id="nw-track-shadows"></g>
          <g id="nw-track-sprite"></g>
          <path id="nw-rough" class="nw-rough"/>
          <g id="nw-ruler" class="nw-ruler"></g>
          <text id="nw-mu-label" class="nw-mu-label"></text>
        </g>
        <g id="newton-block" class="newton-block" data-pve-layer="objects" role="slider" tabindex="0" aria-label="Kéo xe để xem các thời điểm chuyển động" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <ellipse id="nw-shadow" fill="url(#nw-g-shadow)"/>
          <g id="nw-cart-sprite"></g>
          <g id="nw-weights"></g>
          <text id="nw-mass" class="nw-mass"></text>
          <rect id="nw-front" class="nw-front nw-hit"/>
          <rect id="nw-block-hit" class="nw-hit"/>
        </g>
        <g data-pve-layer="vectors" class="newton-vectors" aria-hidden="true">
          <line id="nw-pair-origin" class="nw-pair-origin"/>
          <text id="nw-zero-pair" class="nw-zero-pair"></text>
          <g id="newton-friction-vector" class="newton-vector nw-vec nw-vec--friction"><line/><path/><text></text></g>
          <g id="nw-weight" class="newton-vector nw-vec nw-vec--weight"><line/><path/><text></text><path class="nw-break"/></g>
          <g id="nw-normal" class="newton-vector nw-vec nw-vec--normal"><line/><path/><text></text><path class="nw-break"/></g>
          <g id="newton-force-vector" class="newton-vector nw-vec nw-vec--force"><line/><path/><text></text></g>
          <g id="nw-velocity" class="newton-vector nw-vec nw-vec--velocity"><line/><path/><text></text><path class="nw-break"/></g>
          <g id="nw-accel" class="newton-vector nw-vec nw-vec--accel"><line/><path/><text></text><path class="nw-break"/></g>
          <g id="nw-resultant" class="newton-vector nw-vec nw-vec--resultant"><line/><path/><text></text><path class="nw-break"/></g>
          <circle id="nw-cg" class="nw-cg" r="3"/>
        </g>
        <g data-pve-layer="interaction">
          <g id="newton-force-handle" class="newton-force-handle" role="slider" tabindex="0" aria-label="Kéo tay nắm để thay đổi lực tác dụng" aria-valuemin="-80" aria-valuemax="80" aria-valuenow="22">
            <circle class="nw-hit" r="26"/>
            <circle class="nw-grip" r="10"/>
            <circle class="nw-grip-dot" r="2.6"/>
            <text id="newton-force-label" class="nw-handle-label" y="-17"></text>
          </g>
        </g>
      </svg>
      <div class="newton-direction" id="newton-direction" data-pve-layer="measurements" role="status">Hãy kéo lực để thử.</div>
    </div>
    <div class="newton-quick physics-first-quick" role="group" aria-label="Tình huống thử nhanh"><button type="button" class="button secondary" data-newton-preset="0">Cân bằng</button><button type="button" class="button secondary" data-newton-preset="25">Đẩy phải</button><button type="button" class="button secondary" data-newton-preset="-45">Đẩy trái</button><label class="physics-first-check"><input id="newton-show-forces" type="checkbox" checked> Hiện vectơ</label></div>
    <div class="playback-row physics-first-play"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="newton-restart" title="Giữ thông số hiện tại, đưa vật về trạng thái nghỉ tại t = 0">Thả lại từ đầu</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ <select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
    <label class="timeline-label" for="scrubber">Tua thời gian <span id="newton-duration"></span></label><input id="scrubber" class="timeline-slider" type="range" min="0" max="1000" value="0" aria-label="Thời điểm mô phỏng">
    <div class="measurement-strip physics-first-meters">${readouts.map(([key, label, unit]) => `<div><span>${label}</span><strong data-newton-value="${key}">0</strong><small>${unit}</small></div>`).join('')}</div>
    <p id="result-state" class="physics-first-feedback" role="status"></p>
  </div></section>
  <aside class="control-panel physics-first-controls"><div class="control-heading"><h2>Tùy chỉnh điều kiện</h2></div><p class="physics-first-caption">Thử ngay trên sân mô phỏng trước; những điều kiện khác có thể đổi ở đây.</p><div class="parameters">${fields.map(([key, label, unit]) => `<div class="parameter"><div class="parameter-title"><label for="${key}">${label}</label><output data-newton-output="${key}">${fmt(params[key])} ${unit}</output></div><input id="${key}" type="range" min="${LIMITS[key][0]}" max="${LIMITS[key][1]}" step="${LIMITS[key][2]}" value="${params[key]}"></div>`).join('')}</div><details class="assumptions"><summary>Giả thiết và giới hạn mô hình</summary><ul><li>Vật ban đầu đứng yên trên mặt phẳng ngang.</li><li>Ma sát nghỉ giữ vật đứng yên khi |F| ≤ μmg; khi chuyển động, dùng lực ma sát có độ lớn μmg.</li><li>Lực và gia tốc được quy ước có dấu. Có thể đổi lực khi vật đang chạy: vị trí, vận tốc và số liệu trước đó giữ nguyên, chỉ gia tốc đổi từ thời điểm đó. «Thả lại từ đầu» đưa vật về trạng thái nghỉ.</li></ul></details></aside></div>
  <details class="physics-first-graphs" open><summary><strong>Đồ thị x–t và v–t</strong><span> Theo cùng thời gian với vật</span></summary><div class="graphs-grid"><article class="graph-card" id="graph-position"></article><article class="graph-card" id="graph-velocity"></article></div></details><section id="simulation-measurements"></section>`;

  const $ = selector => main.querySelector(selector);
  const bind = (selector, type, fn) => $(selector).addEventListener(type, fn, { signal: abort.signal });
  const stage = $('#newton-stage'), block = $('#newton-block'), handle = $('#newton-force-handle');
  const svgRoot = $('#newton-svg'), H = 400, FLOOR = 300, BENCH_Y = 349;
  const scaleNote = document.createElement('p');
  scaleNote.className = 'scene-gesture-hint';
  stage.after(scaleNote);

  let W = 1000, pxPerUnit = 1, sceneReady = false, layoutKey = '', cartKey = '';
  const node = id => svgRoot.querySelector(id);
  const attr = (el, values) => { for (const k in values) el.setAttribute(k, values[k]); };
  const vec = Object.fromEntries(
    [['force', '#newton-force-vector'], ['friction', '#newton-friction-vector'], ['weight', '#nw-weight'],
      ['normal', '#nw-normal'], ['velocity', '#nw-velocity'], ['accel', '#nw-accel'], ['resultant', '#nw-resultant']]
      .map(([k, id]) => {
        const g = node(id);
        return [k, { g, line: g.querySelector('line'), head: g.querySelector('path'), label: g.querySelector('text'), brk: g.querySelector('.nw-break') }];
      })
  );
  const cartScaleForWidth = () => clamp(W / 540, 1.15, 1.6);
  const forceScale = () => clamp((W * .5 - 125) / 80, .85, 2.2);
  const extent = () => Math.max(model.maxDistance, Math.abs(model.at(model.duration).position));
  const niceStep = span => {
    const raw = span / 4, mag = 10 ** Math.floor(Math.log10(raw)), n = raw / mag;
    return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * mag;
  };

  function layoutStatic() {
    const span = extent(), key = `${W.toFixed(1)}|${params.friction}|${span}|${params.force < 0}`;
    if (key === layoutKey) return;
    layoutKey = key;

    // Quiet bench floor plane below the dynamics track feet.
    attr(node('#nw-lab-bench'), { x: 0, y: BENCH_Y, width: W, height: H - BENCH_Y });
    attr(node('#nw-bench-edge'), { x1: 0, y1: BENCH_Y, x2: W, y2: BENCH_Y });

    // Full-width Blender dynamics track + soft contact shadows under its two feet.
    const trackScaleX = (W + 18) / 920;
    const footOff = 0.4 * (W + 18);
    node('#nw-track-shadows').innerHTML = [-footOff, footOff].map(dx =>
      `<ellipse cx="${(W / 2 + dx).toFixed(1)}" cy="${BENCH_Y + 1}" rx="46" ry="5.5" fill="url(#nw-g-shadow)"/>`
    ).join('');
    node('#nw-track-sprite').innerHTML = apparatusMarkup('dynamics-track', (W / 2).toFixed(1), FLOOR, {
      scaleX: Number(trackScaleX.toFixed(4)),
      scaleY: 1.18
    });

    // Subtle friction-liner trace on rail top when μ > 0.
    const amp = params.friction * 1.8;
    let d = `M8,${FLOOR}`;
    if (amp > .04) {
      for (let rx = 8; rx < W - 8; rx += 7) {
        d += ` L${(rx + 2.5).toFixed(1)},${(FLOOR - amp).toFixed(2)} L${(rx + 4.5).toFixed(1)},${FLOOR} L${Math.min(W - 8, rx + 7)},${FLOOR}`;
      }
    } else d += ` L${W - 8},${FLOOR}`;
    attr(node('#nw-rough'), { d });

    // Engraved distance scale directly on the track front face.
    const cx = W / 2, travel = .30 * W, perMeter = travel / span, step = niceStep(span);
    const parts = [`<line x1="${(cx - travel - 18).toFixed(1)}" x2="${(cx + travel + 18).toFixed(1)}" y1="${FLOOR + 8}" y2="${FLOOR + 8}" class="nw-ruler-base"/>`];
    const majors = Math.floor(span / step), first = -majors * step;
    const every = rulerLabelEvery(step * perMeter, (-majors * step).toLocaleString('vi-VN').length);
    for (let i = 0; first + i * step / 2 <= span + 1e-9; i++) {
      const m = first + i * step / 2, xx = cx + m * perMeter, major = i % 2 === 0;
      parts.push(`<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${FLOOR + 8}" y2="${FLOOR + (major ? 19 : 14)}"/>`);
      if (major && (i / 2 - majors) % every === 0) {
        parts.push(`<text x="${xx.toFixed(1)}" y="${FLOOR + 37}" text-anchor="middle">${(Math.round(m * 100) / 100).toLocaleString('vi-VN')}${Math.abs(m) < 1e-9 ? ' m' : ''}</text>`);
      }
    }
    node('#nw-ruler').innerHTML = parts.join('');

    const mu = node('#nw-mu-label');
    attr(mu, { x: W - 14, y: H - 12, 'text-anchor': 'end' });
    mu.innerHTML = params.friction < .005
      ? 'Ray nhôm nhẵn · <tspan class="nw-sym">μ</tspan> = 0'
      : `${W < 500 ? '' : 'Ray nhôm · '}<tspan class="nw-sym">μ</tspan> = ${fmt(params.friction)}`;
    attr(node('#nw-strobe'), { x: 14, y: 42 });
    attr(node('#nw-origin'), { x1: cx, x2: cx, y1: 126, y2: FLOOR });
    attr(node('#nw-origin-label'), { x: cx + (params.force < 0 ? 7 : -7), y: 140, 'text-anchor': params.force < 0 ? 'start' : 'end' });
  }

  function drawScene(s, time) {
    layoutStatic();
    const cs = cartScaleForWidth();
    const w = 124 * cs, h = 64 * cs, deckY = FLOOR - 49.5 * cs;
    const cx = W / 2, travel = .30 * W, perMeter = travel / extent();
    const x = cx + clamp(s.position * perMeter, -travel, travel);
    const cy = FLOOR - 27 * cs;

    block.setAttribute('transform', `translate(${x.toFixed(2)},0)`);
    attr(node('#nw-shadow'), { cx: 0, cy: FLOOR + 1.5, rx: (w * .48).toFixed(1), ry: 5 });

    const cKey = `${cs.toFixed(3)}|${params.mass}`;
    if (cKey !== cartKey) {
      cartKey = cKey;
      node('#nw-cart-sprite').innerHTML = apparatusMarkup('cart-grey', 0, FLOOR, { scale: Number(cs.toFixed(4)) });
      node('#nw-weights').innerHTML = cartWeightsMarkup(params.mass, deckY, cs);
    }

    const massEl = node('#nw-mass');
    attr(massEl, { x: (-21 * cs).toFixed(1), y: (FLOOR - 25.5 * cs + 5).toFixed(1), 'text-anchor': 'middle' });
    massEl.textContent = `${params.mass.toLocaleString('vi-VN')} kg`;

    // Transparent hit rect matching the cart body: keeps #nw-front centered on the cart for touch & tests.
    attr(node('#nw-front'), { x: (-w / 2).toFixed(1), y: (FLOOR - h).toFixed(1), width: w.toFixed(1), height: h.toFixed(1), rx: 3 });
    const hitW = Math.max(w, 52 / pxPerUnit), hitH = Math.max(h + 24, 52 / pxPerUnit);
    attr(node('#nw-block-hit'), { x: (-hitW / 2).toFixed(1), y: (FLOOR - hitH).toFixed(1), width: hitW.toFixed(1), height: hitH.toFixed(1) });
    block.setAttribute('aria-valuenow', String(Math.round(100 * time / Math.max(model.duration, .001))));
    block.setAttribute('aria-valuetext', `t = ${fmt(time)} s, x = ${fmt(s.position)} m`);

    // Quiet equal-time stroboscopic markers along the rail when moving.
    const ghosts = node('#nw-ghosts'), dt = model.duration / 10;
    const count = s.moving && time > 1e-6 ? Math.min(10, Math.floor(time / dt + 1e-9) + 1) : 0;
    if (!count) {
      ghosts.replaceChildren();
    } else {
      const gParts = [];
      for (let i = 0; i < count; i++) {
        const gx = cx + clamp(model.at(i * dt).position * perMeter, -travel, travel);
        const op = (.22 + .48 * (i + 1) / Math.max(count, 1)).toFixed(2);
        gParts.push(`<line class="nw-ghost-tick" x1="${gx.toFixed(1)}" y1="${(FLOOR - 2).toFixed(1)}" x2="${gx.toFixed(1)}" y2="${(FLOOR - 16).toFixed(1)}" opacity="${op}"/>`);
        gParts.push(`<circle class="nw-ghost-dot" cx="${gx.toFixed(1)}" cy="${(FLOOR - 19).toFixed(1)}" r="2.6" opacity="${op}"/>`);
      }
      ghosts.innerHTML = gParts.join('');
    }
    $('#nw-strobe').textContent = count ? `Dấu vị trí mỗi Δt = ${fmt(dt)} s` : '';

    // Free-body diagram: one true scale k (scene px / N) for F, Fms, P, N, ΣF.
    const k = forceScale(), sign = s.force >= 0 ? 1 : -1;
    const face = x + sign * 62 * cs;
    const drawVec = (item, ax, ay, len, angle, html, plain, maxLen = Infinity, headMax = 11.5) => {
      const shown = Math.min(len, maxLen);
      if (!(shown > 1.5)) { item.g.setAttribute('visibility', 'hidden'); return { visible: false }; }
      item.g.setAttribute('visibility', 'visible');
      const dx = Math.cos(angle), dy = -Math.sin(angle);
      const ex = ax + dx * shown, ey = ay + dy * shown;
      const head = Math.min(headMax, shown * .45), hw = head * .38;
      attr(item.line, { x1: ax.toFixed(1), y1: ay.toFixed(1), x2: (ex - dx * head * .82).toFixed(1), y2: (ey - dy * head * .82).toFixed(1) });
      item.head.setAttribute('d', `M${ex.toFixed(1)},${ey.toFixed(1)} L${(ex - dx * head - dy * hw).toFixed(1)},${(ey - dy * head + dx * hw).toFixed(1)} L${(ex - dx * head + dy * hw).toFixed(1)},${(ey - dy * head - dx * hw).toFixed(1)} Z`);
      if (item.html !== html) { item.label.innerHTML = html; item.html = html; }
      if (item.brk) {
        if (len > maxLen) {
          const mx = ax + dx * shown * .52, my = ay + dy * shown * .52;
          item.brk.setAttribute('d', `M${(mx - 6).toFixed(1)},${(my - 2.5).toFixed(1)} l12,-4 M${(mx - 6).toFixed(1)},${(my + 3.5).toFixed(1)} l12,-4`);
          item.brk.setAttribute('visibility', 'visible');
        } else item.brk.setAttribute('visibility', 'hidden');
      }
      return { visible: true, x: ax, y: ay, ex, ey, text: plain };
    };

    const fs = s.frictionSign ?? -sign;
    const weight = params.mass * params.gravity;
    const isStaticFric = !s.moving;
    vec.friction.g.classList.toggle('is-static', isStaticFric);

    const maxVerticalDown = Math.max(58, H - cy - 16);
    const maxVerticalUp = Math.max(76, FLOOR - 134);
    const domMax = Math.min(W * .34, 240);
    const pairTopY = 52, pairBotY = 82, velY = 112;

    // Parallel ΣF and a arrows start at the exact same x (the cart centre).
    const hasNet = s.moving && Math.abs(s.netForce) > 1e-6;
    const pairOrigin = node('#nw-pair-origin');
    const zeroPair = node('#nw-zero-pair');
    if (hasNet) {
      attr(pairOrigin, { x1: x.toFixed(1), x2: x.toFixed(1), y1: pairTopY - 10, y2: pairBotY + 10, visibility: 'visible' });
      zeroPair.setAttribute('visibility', 'hidden');
    } else {
      pairOrigin.setAttribute('visibility', 'hidden');
      attr(zeroPair, { x: x.toFixed(1), y: pairBotY - 12, 'text-anchor': 'middle', visibility: 'visible' });
      zeroPair.innerHTML = 'Σ<tspan class="nw-sym">F</tspan> = 0 · <tspan class="nw-sym">a</tspan> = 0';
    }

    const gx = clamp(face + sign * (Math.abs(s.force) > 0 ? Math.abs(s.force) * k : 10), 26, W - 26);

    const arrowGeom = {
      force: drawVec(vec.force, face, cy, Math.abs(s.force) * k, sign > 0 ? 0 : Math.PI, '', '', Infinity, 11.5),
      friction: drawVec(vec.friction, x + fs * 38 * cs, FLOOR, s.frictionForce * k, fs > 0 ? 0 : Math.PI, `<tspan class="nw-sym">F</tspan><tspan class="nw-sub" dy="3">${s.moving ? 'mst' : 'msn'}</tspan><tspan dy="-3"></tspan>`, `F${s.moving ? 'mst' : 'msn'}`, Infinity, 11),
      weight: drawVec(vec.weight, x, cy, weight * k, -Math.PI / 2, '<tspan class="nw-sym">P</tspan>', 'P', maxVerticalDown, 10),
      normal: drawVec(vec.normal, x, FLOOR, weight * k, Math.PI / 2, '<tspan class="nw-sym">N</tspan>', 'N', maxVerticalUp, 10),
      velocity: drawVec(vec.velocity, x, velY, Math.abs(s.velocity) * 7, s.velocity >= 0 ? 0 : Math.PI, '<tspan class="nw-sym">v</tspan>', 'v', Math.min(180, W * .24), 10),
      accel: drawVec(vec.accel, x, pairBotY, s.moving ? Math.abs(s.acceleration) * 20 : 0, s.acceleration >= 0 ? 0 : Math.PI, '<tspan class="nw-sym">a</tspan>', 'a', domMax, 12),
      resultant: drawVec(vec.resultant, x, pairTopY, hasNet ? Math.abs(s.netForce) * k : 0, s.netForce >= 0 ? 0 : Math.PI, 'Σ<tspan class="nw-sym">F</tspan>', 'ΣF', domMax, 12)
    };

    const placedLabels = resolveNewtonForceLabels({
      W, H, floorY: FLOOR, blockX: x, blockW: w, blockH: h + 30, blockD: 0,
      forceSign: sign, frictionSign: fs, arrows: arrowGeom, handleX: gx, handleY: cy
    });
    for (const [key, pos] of Object.entries(placedLabels)) {
      if (pos && vec[key]) attr(vec[key].label, { x: pos.x.toFixed(1), y: pos.y.toFixed(1), 'text-anchor': pos.anchor });
    }
    // N and P sit beside their own arrow tips, clear of the brass weight on the cart.
    if (arrowGeom.normal.visible) attr(vec.normal.label, { x: (x + 11).toFixed(1), y: Math.min(arrowGeom.normal.ey + 5, FLOOR - 62 * cs).toFixed(1), 'text-anchor': 'start' });
    if (arrowGeom.weight.visible) attr(vec.weight.label, { x: (x + 11).toFixed(1), y: (arrowGeom.weight.ey + 5).toFixed(1), 'text-anchor': 'start' });
    attr(node('#nw-cg'), { cx: x.toFixed(1), cy: cy.toFixed(1) });
    scaleNote.textContent = 'Các vectơ lực vẽ cùng một tỉ lệ; ΣF và a cùng xuất phát một hoành độ, luôn cùng chiều theo a = ΣF/m. Dấu //: rút gọn cho vừa khung.';

    // Calm ring grip sits directly at the tip of the F vector.
    handle.setAttribute('transform', `translate(${gx.toFixed(2)},${cy.toFixed(2)})`);
    const gripLabel = $('#newton-force-label');
    attr(gripLabel, gx < 76 ? { x: -12, 'text-anchor': 'start' } : gx > W - 76 ? { x: 12, 'text-anchor': 'end' } : { x: 0, 'text-anchor': 'middle' });
    if (W < 480) gripLabel.setAttribute('y', (-42 * cs).toFixed(1)); else gripLabel.setAttribute('y', '-17');
    gripLabel.innerHTML = `<tspan class="nw-sym">F</tspan> = ${s.force > 0 ? '+' : ''}${fmt(s.force)} N`;
    handle.setAttribute('aria-valuenow', String(s.force));
    handle.setAttribute('aria-valuetext', `${fmt(s.force)} N`);
  }

  const scene = new VisualScene({
    root: stage, id: 'newton', duration: model.duration, resize: ({ rect }) => {
      if (!(rect?.width > 0 && rect?.height > 0)) return;
      W = Math.max(320, H * rect.width / rect.height);
      pxPerUnit = rect.height / H;
      svgRoot.setAttribute('viewBox', `0 0 ${W.toFixed(2)} ${H}`);
      layoutKey = '';
      cartKey = '';
      if (sceneReady) drawScene(model.at(timeline.state.get().time), timeline.state.get().time);
    }
  }).mount();
  context.visualScene = scene;

  const graphs = [
    new GraphRenderer($('#graph-position'), { key: 'position', label: 'Độ dời · x–t', unit: 'm', role: 'teal' }),
    new GraphRenderer($('#graph-velocity'), { key: 'velocity', label: 'Vận tốc · v–t', unit: 'm/s', role: 'blue' })
  ];
  const timeline = new Timeline(model.duration, frame, () => { progress.complete('newton'); persist(); });

  mountMeasurementPanel($('#simulation-measurements'), {
    columns: [
      { key: 't', label: 'Thời gian', unit: 's', csv: 't_s' },
      { key: 'position', label: 'Độ dời', unit: 'm', csv: 'x_m' },
      { key: 'velocity', label: 'Vận tốc', unit: 'm/s', csv: 'v_m_s' },
      { key: 'acceleration', label: 'Gia tốc', unit: 'm/s²', csv: 'a_m_s2' },
      { key: 'netForce', label: 'Hợp lực', unit: 'N', csv: 'net_force_N' },
      { key: 'frictionForce', label: 'Ma sát', unit: 'N', csv: 'friction_N' }
    ],
    state: () => model.at(timeline.state.get().time),
    filename: 'physicslab-newton-measurements.csv',
    signal: abort.signal,
    experiment: {
      id: 'newton', title: 'Định luật II Newton', parameters: () => ({ ...params }),
      assumptions: 'Vật ban đầu đứng yên. Lực không đổi trong từng đoạn (đổi lực giữa chừng giữ liên tục vị trí và vận tốc) trên mặt phẳng ngang; cùng hệ số cho giới hạn ma sát nghỉ và ma sát trượt. Bỏ qua cản không khí.',
      reset: () => { timeline.reset(model.duration); persist(); },
      seek: time => { timeline.seek(time); persist(); },
      subscribe: fn => timeline.state.subscribe(fn)
    }
  });

  function persist() {
    progress.session('newton', {
      parameters: { ...params },
      time: timeline.state.get().time,
      ...(model.changes?.length ? { initial: { ...model.initialParameters }, changes: model.changes.map(c => ({ time: c.time, parameters: { ...c.parameters } })) } : {})
    });
  }

  function frame(time) {
    const s = model.at(time), playing = timeline.state.get().playing;
    scene.duration = model.duration;
    scene.renderFrame(time, s);
    graphs.forEach(g => g.update(time));
    $('#newton-time').textContent = `t = ${fmt(time)} s`;
    $('#newton-duration').textContent = `0 – ${fmt(model.duration)} s`;
    $('#scrubber').value = String(1000 * time / Math.max(model.duration, .001));
    $('#play').textContent = playing ? 'Tạm dừng' : time >= model.duration ? 'Chạy lại' : 'Chạy';
    drawScene(s, time);
    for (const [key] of readouts) $(`[data-newton-value="${key}"]`).textContent = fmt(s[key]);
    const held = !s.moving, slowing = s.moving && s.velocity * s.acceleration < -1e-12;
    $('#newton-direction').textContent = held
      ? (Math.abs(s.force) > 0 ? 'Đứng yên · ma sát nghỉ' : 'Đứng yên')
      : slowing ? `Chậm dần · đang sang ${s.velocity > 0 ? 'phải' : 'trái'}`
        : s.force > 0 ? 'Đẩy sang phải' : 'Đẩy sang trái';
    const change = model.changes?.length && time >= model.changes.at(-1).time
      ? ` Lực đã đổi tại t = ${fmt(model.changes.at(-1).time)} s: vị trí và vận tốc giữ liên tục, chỉ gia tốc đổi.` : '';
    $('#result-state').textContent = (held
      ? (Math.abs(s.force) > 0 ? `Ma sát nghỉ cân bằng lực ${fmt(Math.abs(s.force))} N. Chưa có gia tốc.` : 'Không có lực kéo và vật đứng yên.')
      : `Hợp lực ${fmt(s.netForce)} N tạo gia tốc ${fmt(s.acceleration)} m/s². Đổi khối lượng để quan sát a = ΣF/m.`) + change;
  }

  function apply(next, { restart = false } = {}) {
    try {
      const { time, playing } = timeline.state.get();
      const continuing = !restart && time > 1e-9 && time < model.duration - 1e-9;
      model = continuing ? continueNewtonMotion(model, time, next) : createNewtonMotion(next);
      params = { ...model.parameters };
      for (const [key, , unit] of fields) {
        $(`#${key}`).value = String(params[key]);
        $(`[data-newton-output="${key}"]`).textContent = `${fmt(params[key])} ${unit}`;
      }
      graphs.forEach(g => g.setModel(model));
      if (continuing) { timeline.duration = model.duration; timeline.completed = false; timeline.seek(time); if (playing) timeline.play(); }
      else timeline.reset(model.duration);
      persist();
    } catch (error) { $('#result-state').textContent = error.message; }
  }

  function setForce(f) {
    const [min, max, step] = LIMITS.force;
    const value = quantizeParameter((clamp(f, min, max) - min) / (max - min), { min, max, step });
    if (value !== params.force) apply({ ...params, force: value });
  }

  for (const [key] of fields) bind(`#${key}`, 'input', e => apply({ ...params, [key]: Number(e.target.value) }));
  bind('#play', 'click', () => timeline.state.get().playing ? timeline.pause() : timeline.play());
  bind('#reset', 'click', () => { apply({ ...NEWTON_DEFAULTS }, { restart: true }); });
  bind('#newton-restart', 'click', () => { apply({ ...params }, { restart: true }); });
  bind('#scrubber', 'input', e => { timeline.seek(Number(e.target.value) / 1000 * model.duration); persist(); });
  bind('#playback-rate', 'change', e => timeline.rate(Number(e.target.value)));
  main.querySelectorAll('[data-newton-preset]').forEach(el => el.addEventListener('click', () => setForce(Number(el.dataset.newtonPreset)), { signal: abort.signal }));
  bind('#newton-show-forces', 'change', e => stage.classList.toggle('hide-vectors', !e.target.checked));

  scene.registerCleanup(bindDragHandle(handle, {
    axis: 'x', min: -80, max: 80, step: 1,
    getValue: () => params.force, setValue: setForce,
    span: () => Math.max(120, 160 * forceScale() * pxPerUnit),
    pause: () => timeline.pause(), commit: persist, signal: abort.signal
  }));

  block.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    timeline.pause();
    blockGesture = { id: e.pointerId, start: e.clientX, time: timeline.state.get().time, width: Math.max(200, stage.getBoundingClientRect().width) };
    block.setPointerCapture(e.pointerId);
  }, { signal: abort.signal });
  block.addEventListener('pointermove', e => {
    if (blockGesture?.id !== e.pointerId) return;
    timeline.seek(blockGesture.time + (e.clientX - blockGesture.start) / blockGesture.width * model.duration * 2);
  }, { signal: abort.signal });
  const endBlock = e => {
    if (blockGesture?.id === e.pointerId) {
      try { if (block.hasPointerCapture?.(e.pointerId)) block.releasePointerCapture(e.pointerId); } catch {}
      blockGesture = null; persist();
    }
  };
  block.addEventListener('pointerup', endBlock, { signal: abort.signal });
  block.addEventListener('pointercancel', endBlock, { signal: abort.signal });
  block.addEventListener('lostpointercapture', () => { blockGesture = null; }, { signal: abort.signal });
  block.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    timeline.seek(timeline.state.get().time + (e.key === 'ArrowRight' ? 1 : -1) * model.duration / 40);
    persist();
  }, { signal: abort.signal });
  scene.registerCleanup(() => {
    if (blockGesture) {
      try { if (block.hasPointerCapture?.(blockGesture.id)) block.releasePointerCapture(blockGesture.id); } catch {}
      blockGesture = null;
    }
  });

  const unsubscribe = timeline.state.subscribe(s => {
    $('#play').textContent = s.playing ? 'Tạm dừng' : s.time >= model.duration ? 'Chạy lại' : 'Chạy';
  });
  sceneReady = true;
  graphs.forEach(g => g.setModel(model));
  timeline.reset(model.duration);
  timeline.seek(savedTime);
  frame(timeline.state.get().time);
  context.activeSimulation = () => ({ id: 'newton', parameters: { ...params }, state: timeline.state.get(), measurements: model.at(timeline.state.get().time), graphs: ['position', 'velocity'] });
  return () => {
    persist(); abort.abort(); unsubscribe(); timeline.destroy(); scene.destroy();
    if (context.visualScene === scene) context.visualScene = null;
    context.activeSimulation = null;
  };
}
