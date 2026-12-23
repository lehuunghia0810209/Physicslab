import './magnetism.css';
import { createElectromagneticModel, ELECTROMAGNETISM_DEFAULTS } from '../../core/electromagnetism.js';
import { format } from '../../core/units.js';
import { GraphRenderer } from '../../engines/graph.js';
import { Timeline } from '../../engines/timeline.js';
import { path, setMarkup } from '../../engines/svg.js';
import { holdTouchOnHandles } from '../../core/svg-touch-target.js';
import { apparatusMarkup } from '../../engines/apparatus.js';
import { computeLorentzVisuals, computeInductionVisuals, helixSideView } from './magnetism-visuals.js';

const VIEW_W = 760, VIEW_H = 460;
// View along B: the 'field-chamber' sprite has a clear window of radius 170 and its winding at radius 201.
const CHAMBER_CX = 205, CHAMBER_CY = 232, CHAMBER_SCALE = 0.85, CHAMBER_R = 170 * CHAMBER_SCALE;
// Side view of the same apparatus, drawn at SIDE_ZOOM of the view along B.
const SIDE_ZOOM = 0.66, SIDE = { cx: 590, cy: 232, span: 208 };
const V_MIN_LEN = 22, V_SPAN_LEN = 66;
const TURNS_X0 = 216, TURNS_SPAN = 220, TURNS_Y = 430;
// Induction bench: every foot stands on the bench top at y = 370.
const COIL = { x: 326, y: 212 }, MAGNET = { x: 616, y: 212 }, METER = { x: 86, y: 296 };
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function filledArrow(x0, y0, x1, y1, lineCls, headCls, headLen = 11, headHalf = 4.5) {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
  if (len < 3) return '';
  const ux = dx / len, uy = dy / len;
  const sx = x1 - ux * (headLen * 0.72), sy = y1 - uy * (headLen * 0.72);
  const p1x = x1 - ux * headLen - uy * headHalf, p1y = y1 - uy * headLen + ux * headHalf;
  const p2x = x1 - ux * headLen + uy * headHalf, p2y = y1 - uy * headLen - ux * headHalf;
  return `<line class="${lineCls}" x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}"/><path class="${headCls}" d="M${x1.toFixed(1)},${y1.toFixed(1)}L${p1x.toFixed(1)},${p1y.toFixed(1)}L${p2x.toFixed(1)},${p2y.toFixed(1)}Z"/>`;
}

const GRIP = '<circle class="em-gesture-hit" r="24"/><circle class="em-grip-ring" r="9.5"/><circle class="em-grip-dot" r="2.2"/>';
const CONTACT_SHADOW = '<radialGradient id="em-contact-shadow"><stop offset="0%" stop-color="rgba(10,16,16,0.36)"/><stop offset="68%" stop-color="rgba(10,16,16,0.14)"/><stop offset="100%" stop-color="rgba(10,16,16,0)"/></radialGradient>';
const CHAMBER_GLASS = '<radialGradient id="em-chamber-bg" cx="46%" cy="42%" r="60%"><stop offset="0%" stop-color="var(--em-chamber-mid)"/><stop offset="100%" stop-color="var(--em-chamber-edge)"/></radialGradient>';

function chamberFieldLattice() {
  const marks = [];
  for (let row = -3; row <= 3; row++) {
    for (let col = -3; col <= 3; col++) {
      const x = CHAMBER_CX + col * 42, y = CHAMBER_CY + row * 42;
      if (Math.hypot(x - CHAMBER_CX, y - CHAMBER_CY) > CHAMBER_R - 12) continue;
      marks.push(`<circle cx="${x}" cy="${y}" r="5"/><path d="M${x - 2.9} ${y - 2.9}L${x + 2.9} ${y + 2.9}M${x + 2.9} ${y - 2.9}L${x - 2.9} ${y + 2.9}"/>`);
    }
  }
  return marks.join('');
}

// Clockwise current seen from the front gives B into the page (right-hand rule).
function windingArrows() {
  const rad = 201 * CHAMBER_SCALE;
  return [45, 135, 225, 315].map(deg => {
    const a = deg * Math.PI / 180;
    return `<path class="em-coil-current" transform="translate(${(CHAMBER_CX + rad * Math.cos(a)).toFixed(1)} ${(CHAMBER_CY + rad * Math.sin(a)).toFixed(1)}) rotate(${deg + 90})" d="M9,0L-6,-6.5L-2,0L-6,6.5Z"/>`;
  }).join('');
}

/** Everything in the Lorentz scene that never moves; data-live groups are filled by renderScene(). */
function lorentzScenery() {
  const top = SIDE.cy - 154, bottom = SIDE.cy + 154, coilScale = CHAMBER_SCALE * SIDE_ZOOM * 435 / 223;
  const half = CHAMBER_R * SIDE_ZOOM;
  const lines = [-2, -1, 0, 1, 2].map(i => {
    const x = SIDE.cx + i * half * 0.42, y = top + 76;
    return `<path class="em-side-field" d="M${x.toFixed(1)} ${top + 14}V${bottom - 14}"/><path class="em-side-field-head" d="M${x.toFixed(1)} ${y + 5}l-3.8 -9h7.6Z"/>`;
  }).join('');
  return `<defs>${CONTACT_SHADOW}${CHAMBER_GLASS}<clipPath id="em-chamber-clip"><circle cx="${CHAMBER_CX}" cy="${CHAMBER_CY}" r="${CHAMBER_R}"/></clipPath></defs>
    <ellipse cx="${CHAMBER_CX}" cy="${CHAMBER_CY + 10}" rx="205" ry="202" fill="url(#em-contact-shadow)"/>
    <circle cx="${CHAMBER_CX}" cy="${CHAMBER_CY}" r="${CHAMBER_R + 3}" fill="url(#em-chamber-bg)"/>
    <g class="em-field-mark">${chamberFieldLattice()}</g>
    ${apparatusMarkup('field-chamber', CHAMBER_CX, CHAMBER_CY, { scale: CHAMBER_SCALE })}${windingArrows()}
    <rect x="${SIDE.cx - half}" y="${top}" width="${half * 2}" height="${bottom - top}" fill="url(#em-chamber-bg)"/>
    ${lines}
    ${apparatusMarkup('coil-edge', SIDE.cx, top, { scale: coilScale })}${apparatusMarkup('coil-edge', SIDE.cx, bottom, { scale: coilScale })}
    <text class="em-view-title" x="${CHAMBER_CX}" y="28" text-anchor="middle">Nhìn dọc theo <tspan class="em-sci">B</tspan> · ⊗ vào trang</text>
    <text class="em-view-title" data-live="b-note" x="${SIDE.cx}" y="28" text-anchor="middle"></text>
    <g clip-path="url(#em-chamber-clip)"><g data-live="track"></g><g data-live="now"></g></g>
    <g data-live="side-track"></g><g data-live="side-now"></g>
    <g data-em-gesture="pitchAngle" aria-hidden="true">${GRIP}</g>
    <text data-live="q-note" x="${CHAMBER_CX}" y="${VIEW_H - 14}" text-anchor="middle"></text>
    <text class="em-side-note" data-live="path-note" x="${SIDE.cx}" y="${VIEW_H - 14}" text-anchor="middle"></text>`;
}

// Field lines of the bar magnet in its own frame: out of N (+x), round, into S (−x).
function magnetLoops() {
  return [1, -1].flatMap(side => [[58, 118], [104, 158], [150, 202]].map(([h, reach], i) => {
    const y0 = side * (4 + i * 4), y1 = side * h;
    const topY = (y0 * 2 + y1 * 6) / 8;
    return `<path class="em-flux-curve" d="M92 ${y0}C${reach} ${y1},${-reach} ${y1},-92 ${y0}"/><path class="em-flux-head" d="M-6 ${topY}l10 -4v8Z"/>`;
  })).join('');
}

/** Everything in the induction scene that keeps its nodes; the magnet only turns. */
function inductionScenery() {
  const { x: mx, y: my } = METER;
  const dialR = 44, pivotY = my + 18, swing = u => -Math.PI / 2 + u * 0.90;
  const on = (radius, a) => `${(mx + radius * Math.cos(a)).toFixed(1)} ${(pivotY + radius * Math.sin(a)).toFixed(1)}`;
  const ticks = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(n => `M${on(dialR - (n % 2 ? 5.5 : 9), swing(n / 4))}L${on(dialR, swing(n / 4))}`).join('');
  return `<defs>${CONTACT_SHADOW}</defs>
    ${apparatusMarkup('wall-day', VIEW_W / 2, VIEW_H / 2, { attrs: 'class="em-wall-day"' })}${apparatusMarkup('wall-night', VIEW_W / 2, VIEW_H / 2, { attrs: 'class="em-wall-night"' })}
    ${apparatusMarkup('bench-beech', VIEW_W / 2, 384, { scaleX: 1, scaleY: 1.3 })}
    <ellipse cx="${mx}" cy="${my + 62}" rx="58" ry="8" fill="url(#em-contact-shadow)"/>
    <ellipse cx="${COIL.x}" cy="370" rx="130" ry="12" fill="url(#em-contact-shadow)"/>
    <ellipse cx="${MAGNET.x}" cy="371" rx="48" ry="8" fill="url(#em-contact-shadow)"/>
    <path class="em-wire-neg" d="M${COIL.x - 88} ${COIL.y + 108}C190 372,150 376,${mx + 18} ${my + 54}"/>
    <path class="em-wire-pos" d="M${COIL.x + 42} ${COIL.y + 122}C330 402,130 402,${mx - 18} ${my + 54}"/>
    <g data-live="flux"></g>
    ${apparatusMarkup('induction-coil', COIL.x, COIL.y, { scale: 1.42 })}
    <g data-live="current"></g>
    ${apparatusMarkup('pivot-stand', MAGNET.x, MAGNET.y)}
    <g data-live="magnet"><g class="em-magnet-field">${magnetLoops()}</g>${apparatusMarkup('magnet', 0, 0, { scale: 1.08 })}<circle r="6" fill="#d9b566" stroke="#5e4a1f" stroke-width="1.2"/></g>
    <text class="em-magnet-pole" data-live="pole-s" text-anchor="middle">S</text><text class="em-magnet-pole" data-live="pole-n" text-anchor="middle">N</text>
    ${apparatusMarkup('panel-meter', mx, my, { scale: 1.22 })}
    <path class="em-galv-arc" d="M${on(dialR, swing(-1))}A${dialR} ${dialR} 0 0 1 ${on(dialR, swing(1))}"/><path class="em-galv-tick" d="${ticks}"/>
    <text class="em-galv-mark" x="${mx - 31}" y="${my - 12}" text-anchor="middle">−</text><text class="em-galv-mark" x="${mx}" y="${my - 31}" text-anchor="middle">0</text><text class="em-galv-mark" x="${mx + 31}" y="${my - 12}" text-anchor="middle">+</text><text class="em-galv-mark" x="${mx}" y="${my + 4}" text-anchor="middle">G</text>
    <line class="em-galv-needle" data-live="needle" x1="${mx}" y1="${pivotY}" x2="${mx + dialR - 3}" y2="${pivotY}"/><circle class="em-galv-pivot" cx="${mx}" cy="${pivotY}" r="3.8"/>
    <text data-live="trend" x="24" y="30"></text><text data-live="current-note" x="${VIEW_W - 24}" y="30" text-anchor="end"></text>
    <text x="${mx}" y="${my - 72}" text-anchor="middle">Điện kế</text>
    <text data-live="turns-note" x="${COIL.x}" y="72" text-anchor="middle"></text>
    <text x="${MAGNET.x}" y="62" text-anchor="middle">Nam châm quay</text>
    <path class="em-turns-rule" d="M${TURNS_X0} ${TURNS_Y}h${TURNS_SPAN}M${TURNS_X0} ${TURNS_Y - 5}v10M${TURNS_X0 + TURNS_SPAN} ${TURNS_Y - 5}v10"/>
    <text class="em-on-wood" x="${TURNS_X0 - 14}" y="${TURNS_Y + 5}" text-anchor="end">Số vòng <tspan class="em-sci">N</tspan></text>
    <text class="em-on-wood" data-live="turns-value" x="${TURNS_X0 + TURNS_SPAN + 14}" y="${TURNS_Y + 5}"></text>
    <g data-em-gesture="turns" aria-hidden="true">${GRIP}</g>`;
}

const LORENTZ_SCENERY = lorentzScenery(), INDUCTION_SCENERY = inductionScenery();

export function mount(main, context) {
  const { progress } = context;
  const id = 'magnetic-field';
  let params = { ...ELECTROMAGNETISM_DEFAULTS };
  let savedTime = 0;
  const saved = progress.get().sessions[id];
  if (saved?.parameters) {
    try {
      const restored = createElectromagneticModel(saved.parameters);
      params = { ...ELECTROMAGNETISM_DEFAULTS, ...restored.parameters };
      savedTime = Number.isFinite(saved.time) ? saved.time : 0;
    } catch {
      params = { ...ELECTROMAGNETISM_DEFAULTS };
    }
  }
  let model = createElectromagneticModel(params);
  progress.visit(id, 'Khám phá từ trường và cảm ứng điện từ');

  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">Điện từ học · Lớp 11–12</p><h1>Từ trường và cảm ứng điện từ</h1><p>Xem lực từ uốn đường đi của điện tích trong buồng chân không, và nam châm quay sinh ra dòng điện trong cuộn dây.</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
    <div class="em-layout"><section class="panel em-workbench"><div class="em-heading"><strong id="em-mode-label"></strong></div>
      <div class="em-primary-actions" role="group" aria-label="Các tình huống điện từ"><button type="button" data-em-preset="perpendicular">v ⟂ B</button><button type="button" data-em-preset="parallel">v ∥ B</button><button type="button" data-em-preset="reverse">Đổi dấu q</button><button type="button" data-em-preset="induction">Khảo sát cảm ứng</button></div>
      <label class="em-direct-control" for="em-direct-value"><span id="em-direct-label">Góc giữa v và B</span><strong id="em-direct-reading">90°</strong><input id="em-direct-value" type="range" min="0" max="90" step="1" value="90" aria-label="Góc giữa vận tốc và từ trường"></label>
      <svg id="em-scene" viewBox="0 0 ${VIEW_W} ${VIEW_H}" role="slider" tabindex="0" aria-label="Kéo trên cảnh để tua thời gian của hiện tượng" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></svg>
      <p class="em-gesture-hint" id="em-gesture-hint">Kéo vòng nắm ở đầu vectơ vận tốc để đổi góc với từ trường, hoặc kéo trên nền để tua thời gian.</p>
      <div class="em-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label><strong id="em-time"></strong></div>
      <div id="em-readouts" class="em-readouts"></div>
      <label class="timeline-label" for="scrubber">Thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Thời điểm trong mô phỏng"></section>
      <aside class="panel em-controls"><h2>Thiết lập thí nghiệm</h2><label class="em-mode" for="em-mode"><span>Hiện tượng</span><select id="em-mode" aria-label="Hiện tượng điện từ"><option value="lorentz">Lực Lorentz</option><option value="induction">Cảm ứng điện từ</option></select></label><div id="em-parameters"></div><p id="em-equation" class="em-equation"></p><p id="em-assumption" class="em-assumption"></p></aside></div>
    <section class="em-graph"><div class="section-heading"><div><h2 id="em-graph-heading"></h2><p id="em-graph-description"></p></div></div><article id="em-graph" class="graph-card"></article></section>`;

  const scene = main.querySelector('#em-scene');
  const scrubber = main.querySelector('#scrubber');
  const play = main.querySelector('#play');
  let graph;
  let configuredMode = null;
  let unsubscribe;
  const abort = new AbortController();
  let timeline;
  let lastLorentzHandle = { ox: CHAMBER_CX, oy: CHAMBER_CY, ux: 1, uy: 0 };

  function persist() { progress.session(id, { parameters: { ...params }, time: timeline?.state.get().time ?? 0 }); }
  function readout(key, label, unit) { return `<div><span>${label}</span><strong id="em-${key}"></strong><small>${unit}</small></div>`; }

  function configure() {
    const forceMode = params.mode === 'lorentz';
    const definitions = forceMode
      ? [['charge', 'Điện tích q', -5, 5, 0.1, 'C', true], ['mass', 'Khối lượng m', 0.1, 20, 0.1, 'kg'], ['speed', 'Tốc độ v', 0, 50, 0.5, 'm/s'], ['magneticField', 'Cảm ứng từ B', 0.01, 2, 0.01, 'T'], ['pitchAngle', 'Góc với B', 0, 90, 1, '°']]
      : [['magneticField', 'Cảm ứng từ cực đại B₀', 0.01, 2, 0.01, 'T'], ['area', 'Diện tích cuộn dây S', 0.001, 2, 0.001, 'm²'], ['turns', 'Số vòng dây N', 1, 1000, 1, 'vòng'], ['frequency', 'Tần số biến thiên f', 0.1, 20, 0.1, 'Hz'], ['resistance', 'Điện trở mạch R', 0.1, 1000, 0.1, 'Ω']];
    const modeChanged = configuredMode !== params.mode;
    main.querySelector('[data-em-preset="perpendicular"]').hidden = !forceMode;
    main.querySelector('[data-em-preset="parallel"]').hidden = !forceMode;
    main.querySelector('[data-em-preset="reverse"]').hidden = !forceMode;
    main.querySelector('[data-em-preset="induction"]').hidden = !forceMode;
    const direct = main.querySelector('#em-direct-value');
    direct.min = forceMode ? '0' : '1';
    direct.max = forceMode ? '90' : '1000';
    direct.step = '1';
    direct.value = forceMode ? params.pitchAngle : params.turns;
    direct.setAttribute('aria-label', forceMode ? 'Góc giữa vận tốc và từ trường' : 'Số vòng dây');
    main.querySelector('#em-direct-label').textContent = forceMode ? 'Góc giữa v và B' : 'Số vòng dây N';
    main.querySelector('#em-direct-reading').textContent = forceMode ? `${params.pitchAngle}°` : `${params.turns} vòng`;
    main.querySelector('#em-gesture-hint').textContent = forceMode
      ? 'Kéo vòng nắm ở đầu vectơ vận tốc để đổi góc với từ trường, hoặc kéo trên nền để tua thời gian.'
      : 'Kéo vòng nắm dưới cuộn dây để đổi số vòng dây, hoặc kéo trên nền để tua thời gian.';
    if (modeChanged) {
      main.querySelector('#em-parameters').innerHTML = definitions.map(([key, label, min, max, step, unit, signed]) => `<label class="em-parameter" for="em-param-${key}"><span>${label}</span><strong data-em-param="${key}"></strong><input id="em-param-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${params[key]}" aria-label="${label}"></label>${signed ? `<p class="em-hint">Dấu của điện tích quyết định chiều lực từ.</p>` : ''}`).join('');
    }
    for (const [name, , , , , unit] of definitions) {
      const out = main.querySelector(`[data-em-param="${name}"]`);
      if (out) out.textContent = `${format(params[name])} ${unit}`.trim();
    }
    const key = forceMode ? 'force' : 'emf';
    const graphLabel = forceMode ? 'Lực từ theo thời gian · F–t' : 'Suất điện động cảm ứng theo thời gian · ℰ–t';
    main.querySelector('#em-graph-heading').textContent = graphLabel;
    main.querySelector('#em-graph-description').textContent = forceMode
      ? 'Lực từ vuông góc với vận tốc và cảm ứng từ.'
      : 'Suất điện động cảm ứng tuân theo định luật Faraday–Lenz.';
    if (modeChanged) {
      graph = new GraphRenderer(main.querySelector('#em-graph'), { key, label: graphLabel, unit: forceMode ? 'N' : 'V', role: forceMode ? 'teal' : 'blue' });
      configuredMode = params.mode;
    }
    graph.setModel(model);
    main.querySelector('#em-mode-label').textContent = forceMode ? 'Lực Lorentz · Một hạt, hai hướng nhìn' : 'Cảm ứng điện từ · Nam châm và cuộn dây';
    main.querySelector('#em-equation').textContent = forceMode
      ? 'F = |q|vB sinα · r = mv⊥/(|q|B) · T = 2πm/(|q|B)'
      : 'Φ = BS cos(ωt) · ℰ = −N ΔΦ/Δt (Δt → 0) · I = ℰ/R';
    main.querySelector('#em-assumption').textContent = forceMode
      ? 'Điện tích chuyển động trong từ trường đều, bỏ qua trọng lực. Khi nhìn dọc theo B, F luôn hướng về tâm quỹ đạo. Đường sức từ (tím) không phải đường đi của hạt (xanh). Giá trị F trên đồ thị mang dấu của q.'
      : 'Từ trường biến thiên điều hòa qua cuộn dây N vòng; điện trở toàn mạch là R.';
    if (modeChanged) renderReadouts();
  }

  function renderReadouts() {
    main.querySelector('#em-readouts').innerHTML = params.mode === 'lorentz'
      ? readout('force', 'Lực từ F', 'N') + readout('acceleration', 'Gia tốc a', 'm/s²') + readout('radius', 'Bán kính r', 'm') + readout('period', 'Chu kỳ T', 's')
      : readout('flux', 'Từ thông Φ', 'mWb') + readout('emf', 'Suất điện động ℰ', 'V') + readout('current', 'Dòng cảm ứng I', 'A') + readout('period', 'Chu kỳ T', 's');
  }

  let orbitCache = null;
  let live = {}, grip = null;
  function showScenery(markup, label) {
    setMarkup(scene, markup);
    scene.setAttribute('aria-label', label);
    live = Object.fromEntries([...scene.querySelectorAll('[data-live]')].map(el => [el.dataset.live, el]));
    grip = scene.querySelector('[data-em-gesture]');
  }
  let shownMode = null;
  function renderScene(state) {
    if (shownMode !== params.mode) {
      shownMode = params.mode;
      orbitCache = null;
      if (shownMode === 'lorentz') showScenery(LORENTZ_SCENERY, 'Buồng chân không giữa hai cuộn dây, nhìn dọc theo từ trường và nhìn ngang: điện tích chịu lực Lorentz');
      else showScenery(INDUCTION_SCENERY, 'Nam châm quay trước cuộn dây đồng nối với điện kế kim đỏ');
    }
    if (params.mode === 'lorentz') {
      const sign = Math.sign(params.charge || 1);
      const hasOrbit = state.radius > 1e-9 && Number.isFinite(state.radius);
      const orbitPx = hasOrbit ? clamp(40 + Math.log1p(state.radius) * 21, 46, 106) : 0;
      const scale = hasOrbit ? orbitPx / state.radius : 1;
      const toScreen = (px, py) => [CHAMBER_CX + px * scale, CHAMBER_CY - (py - sign * state.radius) * scale];

      const redrawTrack = orbitCache?.model !== model;
      if (redrawTrack) {
        const samples = Array.from({ length: 121 }, (_, i) => model.at(model.duration * i / 120));
        orbitCache = { model, coords: samples.map(pt => toScreen(pt.x, pt.y)), side: helixSideView(model, { ...SIDE, pxPerM: scale * SIDE_ZOOM }) };
      }
      const side = orbitCache.side;

      const [currentX, currentY] = hasOrbit ? toScreen(state.x, state.y) : [CHAMBER_CX, CHAMBER_CY];
      const lorentz = computeLorentzVisuals(model, state, params);
      const velDir = lorentz.velocityDir;
      const forceDir = lorentz.forceDir;

      // Radius r dimension line flips left/right to stay completely clear of the particle and vectors.
      let radiusMarkup = '';
      if (hasOrbit) {
        const dir = (Math.abs(currentY - CHAMBER_CY) < 44 && currentX < CHAMBER_CX) ? 1 : -1;
        const endX = CHAMBER_CX + dir * orbitPx;
        const midX = (CHAMBER_CX + endX) / 2;
        radiusMarkup = `<circle class="em-centre" cx="${CHAMBER_CX}" cy="${CHAMBER_CY}" r="3.2"/>
          <line class="em-radius" x1="${CHAMBER_CX}" y1="${CHAMBER_CY}" x2="${endX.toFixed(1)}" y2="${CHAMBER_CY}"/>
          <line class="em-radius-tick" x1="${endX.toFixed(1)}" y1="${CHAMBER_CY - 5}" x2="${endX.toFixed(1)}" y2="${CHAMBER_CY + 5}"/>
          <text class="em-radius-label" x="${midX.toFixed(1)}" y="${CHAMBER_CY - 8}" text-anchor="middle"><tspan class="em-sci">r</tspan> = ${format(state.radius)} m</text>`;
      }

      const orbitChevrons = lorentz.chevrons.map(c => {
        const [cx, cy] = toScreen(c.x, c.y);
        const ux = c.tx, uy = -c.ty;
        return `<path class="em-orbit-chevron" d="M${(cx + ux * 5.5).toFixed(1)},${(cy + uy * 5.5).toFixed(1)}L${(cx - ux * 4.5 - uy * 3.8).toFixed(1)},${(cy - uy * 4.5 + ux * 3.8).toFixed(1)}L${(cx - ux * 1.8).toFixed(1)},${(cy - uy * 1.8).toFixed(1)}L${(cx - ux * 4.5 + uy * 3.8).toFixed(1)},${(cy - uy * 4.5 - ux * 3.8).toFixed(1)}Z"/>`;
      }).join('');

      // Tangent velocity vector + calm angle grip at the tip of v
      const vux = velDir ? velDir.x : 1;
      const vuy = velDir ? -velDir.y : 0;
      const vLen = V_MIN_LEN + (params.pitchAngle / 90) * V_SPAN_LEN;
      const vx2 = currentX + vux * vLen;
      const vy2 = currentY + vuy * vLen;
      lastLorentzHandle = { ox: currentX, oy: currentY, ux: vux, uy: vuy };

      let vMarkup = '';
      if (velDir) {
        // Place v label offset cleanly to the outside of the orbit so it avoids the grip ring and F
        const outX = currentX - CHAMBER_CX, outY = currentY - CHAMBER_CY;
        const outNorm = Math.hypot(outX, outY) || 1;
        const vLblX = (currentX + vx2) / 2 + (outX / outNorm) * 16;
        const vLblY = (currentY + vy2) / 2 + (outY / outNorm) * 16 + 5;
        const vSub = params.pitchAngle < 90 ? '<tspan font-size="11" dy="3">⊥</tspan>' : '';
        vMarkup = `${filledArrow(currentX, currentY, vx2, vy2, 'em-velocity', 'em-velocity-head', 11, 4.5)}
          <text class="em-velocity-label" x="${vLblX.toFixed(1)}" y="${vLblY.toFixed(1)}" text-anchor="middle"><tspan class="em-sci">v</tspan>${vSub}</text>`;
      } else if (lorentz.isParallel) {
        vMarkup = `<text class="em-chamber-note" x="${CHAMBER_CX}" y="${CHAMBER_CY + 34}" text-anchor="middle"><tspan class="em-sci">v</tspan> ∥ <tspan class="em-sci">B</tspan> · <tspan class="em-sci">F</tspan> = 0</text>`;
      }

      let fMarkup = '';
      let rightAngleMarkup = '';
      if (forceDir && hasOrbit) {
        const fux = forceDir.x, fuy = -forceDir.y;
        const fLen = clamp(orbitPx * 0.62, 38, 72);
        const fx2 = currentX + fux * fLen, fy2 = currentY + fuy * fLen;
        // Offset F label slightly perpendicular to F (away from v) so it never meets r or v
        const fLblX = (currentX + fx2) / 2 - vux * 16;
        const fLblY = (currentY + fy2) / 2 - vuy * 16 + 5;
        fMarkup = `${filledArrow(currentX, currentY, fx2, fy2, 'em-force', 'em-force-head', 11, 4.5)}
          <text class="em-vector-label" x="${fLblX.toFixed(1)}" y="${fLblY.toFixed(1)}" text-anchor="middle"><tspan class="em-sci">F</tspan></text>`;
        if (velDir) {
          const s = 10;
          const p1x = currentX + vux * s, p1y = currentY + vuy * s;
          const p2x = p1x + fux * s, p2y = p1y + fuy * s;
          const p3x = currentX + fux * s, p3y = currentY + fuy * s;
          rightAngleMarkup = `<path class="em-right-angle" d="M${p1x.toFixed(1)},${p1y.toFixed(1)}L${p2x.toFixed(1)},${p2y.toFixed(1)}L${p3x.toFixed(1)},${p3y.toFixed(1)}"/>`;
        }
      }

      const signClass = params.charge >= 0 ? 'is-pos' : 'is-neg';
      const signSummary = lorentz.isParallel
        ? `q = ${params.charge >= 0 ? '+' : '−'}${format(Math.abs(params.charge))} C · đi thẳng`
        : params.charge >= 0
          ? `q = +${format(params.charge)} C · quay ngược chiều KĐH`
          : `q = −${format(-params.charge)} C · quay cùng chiều KĐH`;

      const particle = (x, y) => `<circle class="em-particle ${signClass}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9.5"/><text class="em-particle-sign" x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle">${params.charge >= 0 ? '+' : '−'}</text>`;
      if (redrawTrack) {
        setMarkup(live.track, hasOrbit ? `<path class="em-trajectory-glow" d="${path(orbitCache.coords)}"/><path class="em-trajectory" d="${path(orbitCache.coords)}"/>${orbitChevrons}` : '');
        setMarkup(live['side-track'], `<path class="em-trajectory is-ahead" d="${path(side.points)}"/>`);
        setMarkup(live['b-note'], `Nhìn ngang · <tspan class="em-sci">B</tspan> = ${format(params.magneticField)} T hướng xuống`);
        live['q-note'].setAttribute('class', `em-note-sign ${signClass}`);
        live['q-note'].textContent = signSummary;
        setMarkup(live['path-note'], lorentz.isParallel
          ? '<tspan class="em-sci">α</tspan> = 0°: hạt đi thẳng dọc theo <tspan class="em-sci">B</tspan>'
          : side.pitch > 1e-9
            ? `<tspan class="em-sci">α</tspan> = ${params.pitchAngle}°: xoắn ốc, bước <tspan class="em-sci">h</tspan> = ${format(side.pitch)} m`
            : state.speed > 0 ? '<tspan class="em-sci">α</tspan> = 90°: quỹ đạo tròn trong một mặt phẳng' : 'Hạt đứng yên: không có lực từ');
      }
      setMarkup(live.now, radiusMarkup + rightAngleMarkup + fMarkup + vMarkup + particle(currentX, currentY));

      const [sideX, sideY] = side.place(state);
      const travelled = side.points.slice(0, Math.floor(state.time / model.duration * (side.points.length - 1)) + 1);
      const along = state.speed > 0 ? state.parallelSpeed / state.speed : 0;
      const alongTip = sideY + 16 + 40 * along;
      setMarkup(live['side-now'], `<path class="em-trajectory" d="${path([...travelled, [sideX, sideY]])}"/>${along > 0.05 ? `${filledArrow(sideX, sideY, sideX, alongTip, 'em-velocity', 'em-velocity-head', 10, 4.5)}<text class="em-velocity-label" x="${(sideX + 17).toFixed(1)}" y="${(alongTip + 2).toFixed(1)}" text-anchor="middle"><tspan class="em-sci">v</tspan><tspan font-size="11" dy="3">∥</tspan></text>` : ''}${particle(sideX, sideY)}`);
      grip.setAttribute('transform', `translate(${vx2.toFixed(1)} ${vy2.toFixed(1)})`);
    } else {
      const ind = computeInductionVisuals(state, params);
      const flow = ind.flowDirection;
      const theta = state.angularFrequency * state.time;
      const thetaDeg = (theta * 180 / Math.PI) % 360;

      const { x: coilX, y: coilY } = COIL, { x: magX, y: magY } = MAGNET;

      // Magnetic field lines through the coil: count and opacity grow smoothly with |Φ/Φ₀|
      const absFlux = Math.abs(ind.fluxRatio);
      const lineCount = absFlux < 0.06 ? 0 : Math.min(5, Math.max(1, Math.round(absFlux * 5)));
      const fluxLines = [];
      const dir = ind.bIntoPage ? -1 : 1; // -1: right→left into coil (N facing coil); +1: left→right
      for (let i = 0; i < lineCount; i++) {
        const u = lineCount === 1 ? 0 : (i / (lineCount - 1) * 2 - 1); // -1..1
        const spreadCoil = u * 44;
        const spreadMag = u * 40;
        const arch = u * 26;
        const xStart = coilX - 118, yStart = coilY + spreadCoil * 1.15;
        const xMid1 = coilX - 20, yMid1 = coilY + spreadCoil * 0.72;
        const xMid2 = coilX + 115, yMid2 = coilY + spreadCoil * 0.85;
        const xEnd = magX - 126, // stops where the magnet's own loops begin: field lines never cross
          yEnd = magY + spreadMag;
        const op = (0.24 + 0.56 * absFlux * (1 - 0.35 * Math.abs(u))).toFixed(2);
        fluxLines.push(`<path class="em-flux-curve" opacity="${op}" d="M${xStart.toFixed(1)},${(yStart + arch * 0.3).toFixed(1)} C${xMid1.toFixed(1)},${yMid1.toFixed(1)} ${xMid2.toFixed(1)},${yMid2.toFixed(1)} ${xEnd.toFixed(1)},${yEnd.toFixed(1)}"/>`);
        // Small arrowhead in the open gap between magnet and coil
        const hx = (xMid2 + xEnd) / 2;
        const hy = (yMid2 + yEnd) / 2;
        fluxLines.push(`<path class="em-flux-head" opacity="${op}" d="M${(hx + dir * 5.5).toFixed(1)},${hy.toFixed(1)}L${(hx - dir * 4.5).toFixed(1)},${(hy - 3.6).toFixed(1)}L${(hx - dir * 4.5).toFixed(1)},${(hy + 3.6).toFixed(1)}Z"/>`);
      }

      // Induced current arrows riding directly on the front copper turns of the coil
      const currentArrows = [];
      if (flow !== 0) {
        const curScale = 0.85 + Math.abs(ind.currentRatio) * 0.4;
        const arrowYDir = flow > 0 ? 1 : -1;
        for (const dx of [-58, -14, 30]) {
          const ax = coilX + dx;
          const ay = coilY + 4;
          currentArrows.push(`<path class="em-current-head" transform="translate(${ax.toFixed(1)},${ay.toFixed(1)}) scale(${curScale.toFixed(2)})" d="M0,${arrowYDir * 9}L-6,${-arrowYDir * 6}L0,${-arrowYDir * 2.5}L6,${-arrowYDir * 6}Z"/>`);
        }
        // Current direction arrow along the lower lead wire toward/from the panel meter
        const wx = 170, wy = 364;
        currentArrows.push(`<path class="em-current-head" transform="translate(${wx},${wy})" d="M${-flow * 8},0L${flow * 5},-5L${flow * 2},0L${flow * 5},5Z"/>`);
      }

      const needleAngle = -Math.PI / 2 + ind.currentRatio * 0.90;
      live.needle.setAttribute('x2', (METER.x + 41 * Math.cos(needleAngle)).toFixed(1));
      live.needle.setAttribute('y2', (METER.y + 18 + 41 * Math.sin(needleAngle)).toFixed(1));

      // Magnet rotates smoothly with phase: at theta=0, N (red, +x) faces left toward coil (rotate=180°)
      const magRot = 180 + thetaDeg;
      const magRad = magRot * Math.PI / 180;
      const poleN = [magX + 46 * Math.cos(magRad), magY + 46 * Math.sin(magRad)];
      const poleS = [magX - 46 * Math.cos(magRad), magY - 46 * Math.sin(magRad)];
      const trendClass = ind.fluxTrend === 'increasing' ? 'em-trend-up' : ind.fluxTrend === 'decreasing' ? 'em-trend-down' : 'em-trend-flat';
      const trendText = ind.fluxTrend === 'increasing' ? 'Từ thông đang tăng (ΔΦ/Δt > 0)'
        : ind.fluxTrend === 'decreasing' ? 'Từ thông đang giảm (ΔΦ/Δt < 0)'
          : 'Từ thông đạt cực trị (ΔΦ/Δt = 0)';
      const currentText = flow > 0 ? 'Dòng cảm ứng đi xuống ở mặt trước'
        : flow < 0 ? 'Dòng cảm ứng đi lên ở mặt trước'
          : 'Không có dòng cảm ứng (I = 0)';

      const turnsKnobX = TURNS_X0 + (params.turns - 1) / 999 * TURNS_SPAN;

      setMarkup(live.flux, fluxLines.join(''));
      setMarkup(live.current, currentArrows.join(''));
      live.magnet.setAttribute('transform', `translate(${magX} ${magY}) rotate(${magRot.toFixed(1)})`);
      for (const [key, [x, y]] of [['pole-s', poleS], ['pole-n', poleN]]) {
        live[key].setAttribute('x', x.toFixed(1));
        live[key].setAttribute('y', (y + 5.5).toFixed(1));
      }
      live.trend.setAttribute('class', trendClass);
      live.trend.textContent = trendText;
      live['current-note'].setAttribute('class', `em-current-note ${flow ? 'is-live' : ''}`);
      live['current-note'].textContent = currentText;
      setMarkup(live['turns-note'], `Cuộn dây · <tspan class="em-sci">N</tspan> = ${params.turns} vòng`);
      live['turns-value'].textContent = `${params.turns} vòng`;
      grip.setAttribute('transform', `translate(${turnsKnobX.toFixed(1)} ${TURNS_Y})`);
    }
  }

  function frame(time) {
    const state = model.at(time);
    for (const [key, value] of Object.entries(state)) {
      const element = main.querySelector(`#em-${key}`);
      if (element && Number.isFinite(value)) element.textContent = format(key === 'flux' ? value * 1000 : value);
    }
    main.querySelector('#em-time').textContent = `t = ${format(time)} s`;
    main.querySelector('#duration-label').textContent = `/ ${format(model.duration)} s`;
    scrubber.value = String(time / model.duration * 1000);
    play.textContent = timeline.state.get().playing ? 'Tạm dừng' : (time >= model.duration ? 'Chạy lại' : 'Chạy');
    graph.update(time);
    scene.setAttribute('aria-valuenow', String(Number(time.toFixed(3))));
    scene.setAttribute('aria-valuemax', String(Number(model.duration.toFixed(3))));
    scene.setAttribute('aria-valuetext', `${format(time)} giây`);
    renderScene(state);
  }

  function replaceModel(next, { retainTime = false } = {}) {
    try {
      const candidate = createElectromagneticModel(next);
      params = { ...ELECTROMAGNETISM_DEFAULTS, ...candidate.parameters };
      model = candidate;
      main.querySelector('#em-mode').value = params.mode;
      configure();
      for (const [key, value] of Object.entries(params)) {
        const input = main.querySelector(`#em-param-${key}`);
        if (input) input.value = value;
      }
      const previousTime = timeline.state.get().time;
      timeline.reset(model.duration);
      if (retainTime) timeline.seek(Math.min(previousTime, model.duration));
      frame(timeline.state.get().time);
      persist();
    } catch (error) {
      main.querySelector('#em-assumption').textContent = error.message;
    }
  }

  function startTimeline() {
    timeline = new Timeline(model.duration, frame, () => { progress.complete(id); persist(); });
    timeline.reset(model.duration);
    timeline.seek(savedTime);
    unsubscribe?.();
    unsubscribe = timeline.state.subscribe(state => {
      play.textContent = state.playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy');
    });
  }

  configure();
  startTimeline();
  frame(savedTime);
  const bind = (selector, event, handler) => main.querySelector(selector).addEventListener(event, handler, { signal: abort.signal });

  let scenePointer = null;
  let sceneGesture = null;
  let dragSnap = null;

  const toScenePoint = event => {
    const matrix = scene.getScreenCTM();
    return matrix ? new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()) : null;
  };

  const moveScenePointer = event => {
    const pt = toScenePoint(event);
    if (!pt) return;
    if (sceneGesture === 'pitchAngle' && dragSnap) {
      const proj = (pt.x - dragSnap.ox) * dragSnap.ux + (pt.y - dragSnap.oy) * dragSnap.uy;
      const delta = proj - dragSnap.startProj;
      const angle = clamp(Math.round(dragSnap.startVal + delta / V_SPAN_LEN * 90), 0, 90);
      if (angle !== params.pitchAngle) replaceModel({ ...params, pitchAngle: angle }, { retainTime: true });
    } else if (sceneGesture === 'turns' && dragSnap) {
      const nextX = pt.x - dragSnap.grabOffset;
      const turns = clamp(Math.round(1 + (nextX - TURNS_X0) / TURNS_SPAN * 999), 1, 1000);
      if (turns !== params.turns) replaceModel({ ...params, turns }, { retainTime: true });
    } else {
      const fraction = clamp(pt.x / VIEW_W, 0, 1);
      timeline.seek(fraction * model.duration);
      persist();
    }
  };

  holdTouchOnHandles(scene, '[data-em-gesture]', abort.signal);
  scene.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    scenePointer = event.pointerId;
    sceneGesture = event.target.closest?.('[data-em-gesture]')?.dataset.emGesture || null;
    dragSnap = null;
    const start = toScenePoint(event);
    if (sceneGesture === 'pitchAngle' && start) {
      const { ox, oy, ux, uy } = lastLorentzHandle;
      dragSnap = { ox, oy, ux, uy, startVal: params.pitchAngle, startProj: (start.x - ox) * ux + (start.y - oy) * uy };
    } else if (sceneGesture === 'turns' && start) {
      const currentX = TURNS_X0 + (params.turns - 1) / 999 * TURNS_SPAN;
      dragSnap = { grabOffset: start.x - currentX };
    }
    scene.setPointerCapture?.(event.pointerId);
    moveScenePointer(event);
  }, { signal: abort.signal });

  scene.addEventListener('pointermove', event => { if (event.pointerId === scenePointer) moveScenePointer(event); }, { signal: abort.signal });
  const endGesture = event => { if (event.pointerId === scenePointer) { scenePointer = null; sceneGesture = null; dragSnap = null; } };
  scene.addEventListener('pointerup', endGesture, { signal: abort.signal });
  scene.addEventListener('pointercancel', endGesture, { signal: abort.signal });

  scene.addEventListener('keydown', event => {
    const handle = event.target.closest?.('[data-em-gesture]');
    if (handle && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      const field = handle.dataset.emGesture;
      const [min, max, step] = field === 'pitchAngle' ? [0, 90, 1] : [1, 1000, 10];
      const value = event.key === 'Home' ? min : event.key === 'End' ? max : clamp(params[field] + (event.key === 'ArrowRight' ? step : -step), min, max);
      replaceModel({ ...params, [field]: value }, { retainTime: true });
      return;
    }
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    timeline.seek(timeline.state.get().time + (event.key === 'ArrowRight' ? 1 : -1) * model.duration / 40);
    persist();
  }, { signal: abort.signal });

  main.querySelectorAll('[data-em-preset]').forEach(button => button.addEventListener('click', () => {
    const preset = button.dataset.emPreset;
    if (preset === 'induction') replaceModel({ ...params, mode: 'induction' });
    else if (preset === 'reverse') replaceModel({ ...params, charge: -params.charge }, { retainTime: true });
    else replaceModel({ ...params, pitchAngle: preset === 'parallel' ? 0 : 90 }, { retainTime: true });
  }, { signal: abort.signal }));

  bind('#em-direct-value', 'input', event => replaceModel({ ...params, [params.mode === 'lorentz' ? 'pitchAngle' : 'turns']: Number(event.target.value) }, { retainTime: true }));
  bind('#em-mode', 'change', event => replaceModel({ ...ELECTROMAGNETISM_DEFAULTS, ...params, mode: event.target.value }));
  bind('#em-parameters', 'input', event => {
    if (event.target.matches('input[type="range"]')) replaceModel({ ...params, [event.target.id.replace('em-param-', '')]: Number(event.target.value) }, { retainTime: true });
  });
  bind('#play', 'click', () => timeline.state.get().playing ? timeline.pause() : timeline.play());
  bind('#reset', 'click', () => { timeline.reset(model.duration); persist(); });
  bind('#scrubber', 'input', event => { timeline.seek(Number(event.target.value) / 1000 * model.duration); persist(); });
  bind('#playback-rate', 'change', event => timeline.rate(Number(event.target.value)));

  context.activeSimulation = () => ({ id, parameters: { ...params }, state: timeline.state.get(), measurements: model.at(timeline.state.get().time), graphs: [params.mode === 'lorentz' ? 'force' : 'emf'] });
  persist();
  return () => { persist(); abort.abort(); unsubscribe?.(); timeline.destroy(); context.activeSimulation = null; };
}
