import './magnetism.css';
import { createElectromagneticModel, ELECTROMAGNETISM_DEFAULTS } from '../../core/electromagnetism.js';
import { format } from '../../core/units.js';
import { GraphRenderer } from '../../engines/graph.js';
import { Timeline } from '../../engines/timeline.js';
import { path } from '../../engines/svg.js';
import { holdTouchOnHandles } from '../../core/svg-touch-target.js';
import { apparatusMarkup } from '../../engines/apparatus.js';
import { computeLorentzVisuals, computeInductionVisuals } from './magnetism-visuals.js';

const VIEW_W = 760, VIEW_H = 440;
const CHAMBER_CX = 380, CHAMBER_CY = 220, CHAMBER_R = 188, CHAMBER_RIM = 204;
const V_MIN_LEN = 22, V_SPAN_LEN = 66;
const TURNS_X0 = 216, TURNS_SPAN = 220, TURNS_Y = 406;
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

function chamberFieldLattice() {
  const marks = [];
  for (let row = -3; row <= 3; row++) {
    for (let col = -3; col <= 3; col++) {
      const x = CHAMBER_CX + col * 52, y = CHAMBER_CY + row * 52;
      if (Math.hypot(x - CHAMBER_CX, y - CHAMBER_CY) > CHAMBER_R - 18) continue;
      marks.push(`<circle cx="${x}" cy="${y}" r="5.5"/><path d="M${x - 3.2} ${y - 3.2}L${x + 3.2} ${y + 3.2}M${x + 3.2} ${y - 3.2}L${x - 3.2} ${y + 3.2}"/>`);
    }
  }
  return marks.join('');
}

function chamberBolts() {
  const bolts = [];
  const r = (CHAMBER_R + CHAMBER_RIM) / 2;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.PI / 8;
    bolts.push(`<circle class="em-chamber-bolt" cx="${(CHAMBER_CX + r * Math.cos(a)).toFixed(1)}" cy="${(CHAMBER_CY + r * Math.sin(a)).toFixed(1)}" r="2.6"/>`);
  }
  return bolts.join('');
}

const STATIC_FIELD_LATTICE = chamberFieldLattice();
const STATIC_CHAMBER_BOLTS = chamberBolts();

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

  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">Điện từ học · Lớp 11–12</p><h1>Từ trường và cảm ứng điện từ</h1><p>Khảo sát lực Lorentz lên điện tích trong buồng từ trường và dòng cảm ứng sinh ra trong cuộn dây.</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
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
    main.querySelector('#em-mode-label').textContent = forceMode ? 'Lực Lorentz · Buồng chân không nhìn từ trên xuống' : 'Cảm ứng điện từ · Nam châm và cuộn dây';
    main.querySelector('#em-equation').textContent = forceMode
      ? 'F = |q|vB sinα · r = mv⊥/(|q|B) · T = 2πm/(|q|B)'
      : 'Φ = BS cos(ωt) · ℰ = −N ΔΦ/Δt (Δt → 0) · I = ℰ/R';
    main.querySelector('#em-assumption').textContent = forceMode
      ? 'Điện tích chuyển động trong từ trường đều vuông góc mặt phẳng buồng; mũi tên F luôn hướng về tâm quỹ đạo tròn. Giá trị F trên đồ thị mang dấu của q.'
      : 'Từ trường biến thiên điều hòa qua cuộn dây N vòng; điện trở toàn mạch là R.';
    if (modeChanged) renderReadouts();
  }

  function renderReadouts() {
    main.querySelector('#em-readouts').innerHTML = params.mode === 'lorentz'
      ? readout('force', 'Lực từ F', 'N') + readout('acceleration', 'Gia tốc a', 'm/s²') + readout('radius', 'Bán kính r', 'm') + readout('period', 'Chu kỳ T', 's')
      : readout('flux', 'Từ thông Φ', 'mWb') + readout('emf', 'Suất điện động ℰ', 'V') + readout('current', 'Dòng cảm ứng I', 'A') + readout('period', 'Chu kỳ T', 's');
  }

  let orbitCache = null;
  function renderScene(state) {
    if (params.mode === 'lorentz') {
      const sign = Math.sign(params.charge || 1);
      const hasOrbit = state.radius > 1e-9 && Number.isFinite(state.radius);
      const orbitPx = hasOrbit ? clamp(44 + Math.log1p(state.radius) * 26, 52, 128) : 0;
      const scale = hasOrbit ? orbitPx / state.radius : 1;
      const toScreen = (px, py) => [CHAMBER_CX + px * scale, CHAMBER_CY - (py - sign * state.radius) * scale];

      if (orbitCache?.model !== model || orbitCache?.orbitPx !== orbitPx) {
        const samples = Array.from({ length: 121 }, (_, i) => model.at(model.duration * i / 120));
        orbitCache = { model, orbitPx, coords: samples.map(pt => toScreen(pt.x, pt.y)) };
      }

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
        const vSub = params.pitchAngle < 90 ? '⊥' : '';
        vMarkup = `${filledArrow(currentX, currentY, vx2, vy2, 'em-velocity', 'em-velocity-head', 11, 4.5)}
          <text class="em-velocity-label" x="${vLblX.toFixed(1)}" y="${vLblY.toFixed(1)}" text-anchor="middle"><tspan class="em-sci">v</tspan>${vSub}</text>`;
      } else if (lorentz.isParallel) {
        vMarkup = `<text class="em-chamber-note" x="${CHAMBER_CX}" y="${CHAMBER_CY + 34}" text-anchor="middle"><tspan class="em-sci">v</tspan> ∥ <tspan class="em-sci">B</tspan> (vào trang) · <tspan class="em-sci">F</tspan> = 0 N</text>`;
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
        ? `q = ${params.charge >= 0 ? '+' : ''}${format(params.charge)} C · đi thẳng`
        : params.charge >= 0
          ? `q = +${format(params.charge)} C · quay ngược chiều KĐH`
          : `q = ${format(params.charge)} C · quay cùng chiều KĐH`;

      scene.setAttribute('aria-label', 'Buồng chân không nhìn từ trên xuống: điện tích chuyển động trong từ trường đều chịu lực Lorentz');
      scene.innerHTML = `<defs>
          <radialGradient id="em-chamber-bg" cx="46%" cy="42%" r="60%">
            <stop offset="0%" stop-color="var(--em-chamber-mid)"/>
            <stop offset="100%" stop-color="var(--em-chamber-edge)"/>
          </radialGradient>
          <linearGradient id="em-rim-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="var(--em-rim-hi)"/>
            <stop offset="50%" stop-color="var(--em-rim-mid)"/>
            <stop offset="100%" stop-color="var(--em-rim-lo)"/>
          </linearGradient>
          <radialGradient id="em-chamber-shadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="rgba(10,16,16,0.34)"/>
            <stop offset="78%" stop-color="rgba(10,16,16,0.14)"/>
            <stop offset="100%" stop-color="rgba(10,16,16,0)"/>
          </radialGradient>
          <clipPath id="em-chamber-clip"><circle cx="${CHAMBER_CX}" cy="${CHAMBER_CY}" r="${CHAMBER_R - 1}"/></clipPath>
        </defs>
        <ellipse cx="${CHAMBER_CX}" cy="${CHAMBER_CY + 10}" rx="${CHAMBER_RIM + 14}" ry="${CHAMBER_RIM + 8}" fill="url(#em-chamber-shadow)"/>
        <circle cx="${CHAMBER_CX}" cy="${CHAMBER_CY}" r="${CHAMBER_RIM}" fill="url(#em-rim-grad)"/>
        ${STATIC_CHAMBER_BOLTS}
        <circle cx="${CHAMBER_CX}" cy="${CHAMBER_CY}" r="${CHAMBER_R}" fill="url(#em-chamber-bg)" stroke="#050809" stroke-width="1.5"/>
        <g clip-path="url(#em-chamber-clip)">
          <line class="em-chamber-cross" x1="${CHAMBER_CX - CHAMBER_R}" y1="${CHAMBER_CY}" x2="${CHAMBER_CX + CHAMBER_R}" y2="${CHAMBER_CY}"/>
          <line class="em-chamber-cross" x1="${CHAMBER_CX}" y1="${CHAMBER_CY - CHAMBER_R}" x2="${CHAMBER_CX}" y2="${CHAMBER_CY + CHAMBER_R}"/>
          <g class="em-field-mark">${STATIC_FIELD_LATTICE}</g>
          ${hasOrbit ? `<path class="em-trajectory-glow" d="${path(orbitCache.coords)}"/><path class="em-trajectory" d="${path(orbitCache.coords)}"/>${orbitChevrons}` : ''}
          ${radiusMarkup}
          ${rightAngleMarkup}
          ${fMarkup}
          ${vMarkup}
          <circle class="em-particle ${signClass}" cx="${currentX.toFixed(1)}" cy="${currentY.toFixed(1)}" r="9.5"/>
          <text class="em-particle-sign" x="${currentX.toFixed(1)}" y="${(currentY + 4.5).toFixed(1)}" text-anchor="middle">${params.charge >= 0 ? '+' : '−'}</text>
        </g>
        <g data-em-gesture="pitchAngle" aria-hidden="true" transform="translate(${vx2.toFixed(1)} ${vy2.toFixed(1)})">
          <circle class="em-gesture-hit" r="24"/>
          <circle class="em-grip-ring" r="9.5"/>
          <circle class="em-grip-dot" r="2.2"/>
        </g>
        <text class="em-note-b" x="20" y="30">⊗ <tspan class="em-sci">B</tspan> = ${format(params.magneticField)} T (vào trang)</text>
        <text class="em-note-sign ${signClass}" x="${VIEW_W - 20}" y="30" text-anchor="end">${signSummary}</text>
        <text class="em-muted-text" x="20" y="${VIEW_H - 18}">Góc <tspan class="em-sci">α</tspan> = ${params.pitchAngle}°</text>
        <text class="em-muted-text" x="${VIEW_W - 20}" y="${VIEW_H - 18}" text-anchor="end"><tspan class="em-key-v">v</tspan> tiếp tuyến · <tspan class="em-key-f">F</tspan> hướng tâm</text>`;
    } else {
      const ind = computeInductionVisuals(state, params);
      const flow = ind.flowDirection;
      const theta = state.angularFrequency * state.time;
      const thetaDeg = (theta * 180 / Math.PI) % 360;

      // Three large, clearly spaced instruments on the bench plane y = 362
      const benchY = 362;
      const meterX = 86, meterY = 278, meterScale = 1.22;
      const coilX = 326, coilY = 204, coilScale = 1.42;
      const magX = 616, magY = 204, magScale = 1.08;

      // Magnetic field lines through the coil: count and opacity grow smoothly with |Φ/Φ₀|
      const absFlux = Math.abs(ind.fluxRatio);
      const lineCount = absFlux < 0.06 ? 0 : Math.min(7, Math.max(1, Math.round(absFlux * 7)));
      const fluxLines = [];
      const dir = ind.bIntoPage ? -1 : 1; // -1: right→left into coil (N facing coil); +1: left→right
      for (let i = 0; i < lineCount; i++) {
        const u = lineCount === 1 ? 0 : (i / (lineCount - 1) * 2 - 1); // -1..1
        const spreadCoil = u * 44;
        const spreadMag = u * 18;
        const arch = u * 26;
        const xStart = coilX - 118, yStart = coilY + spreadCoil * 1.15;
        const xMid1 = coilX - 20, yMid1 = coilY + spreadCoil * 0.72;
        const xMid2 = coilX + 115, yMid2 = coilY + spreadCoil * 0.85;
        const xEnd = magX - 72, yEnd = magY + spreadMag;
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
        const wx = 172, wy = 342;
        currentArrows.push(`<path class="em-current-head" transform="translate(${wx},${wy})" d="M${-flow * 8},0L${flow * 5},-5L${flow * 2},0L${flow * 5},5Z"/>`);
      }

      // Panel-meter live dial and red needle (centered at meterX, meterY, fitted cleanly inside the cream face)
      const dialR = 44;
      const pivotY = meterY + 18;
      const swing = u => -Math.PI / 2 + u * 0.90;
      const ticks = [];
      for (let n = -4; n <= 4; n++) {
        const a = swing(n / 4);
        const rIn = dialR - (n % 2 === 0 ? 9 : 5.5);
        ticks.push(`<line class="em-galv-tick" x1="${(meterX + rIn * Math.cos(a)).toFixed(1)}" y1="${(pivotY + rIn * Math.sin(a)).toFixed(1)}" x2="${(meterX + dialR * Math.cos(a)).toFixed(1)}" y2="${(pivotY + dialR * Math.sin(a)).toFixed(1)}"/>`);
      }
      const nAngle = swing(ind.currentRatio);
      const needleX = meterX + (dialR - 3) * Math.cos(nAngle);
      const needleY = pivotY + (dialR - 3) * Math.sin(nAngle);
      const arcStartA = swing(-1), arcEndA = swing(1);
      const meterOverlay = `<path class="em-galv-arc" d="M${(meterX + dialR * Math.cos(arcStartA)).toFixed(1)},${(pivotY + dialR * Math.sin(arcStartA)).toFixed(1)} A${dialR},${dialR} 0 0 1 ${(meterX + dialR * Math.cos(arcEndA)).toFixed(1)},${(pivotY + dialR * Math.sin(arcEndA)).toFixed(1)}"/>
        ${ticks.join('')}
        <text class="em-galv-mark" x="${(meterX - 31).toFixed(1)}" y="${(meterY - 12).toFixed(1)}" text-anchor="middle">−</text>
        <text class="em-galv-mark" x="${meterX}" y="${(meterY - 31).toFixed(1)}" text-anchor="middle">0</text>
        <text class="em-galv-mark" x="${(meterX + 31).toFixed(1)}" y="${(meterY - 12).toFixed(1)}" text-anchor="middle">+</text>
        <text class="em-galv-mark" x="${meterX}" y="${(meterY + 4).toFixed(1)}" text-anchor="middle">G</text>
        <line class="em-galv-needle" x1="${meterX}" y1="${pivotY.toFixed(1)}" x2="${needleX.toFixed(1)}" y2="${needleY.toFixed(1)}"/>
        <circle class="em-galv-pivot" cx="${meterX}" cy="${pivotY.toFixed(1)}" r="3.8"/>`;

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

      scene.setAttribute('aria-label', 'Nam châm quay trước cuộn dây đồng nối với điện kế kim đỏ');
      scene.innerHTML = `<defs>
          <radialGradient id="em-contact-shadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="rgba(10,16,16,0.36)"/>
            <stop offset="68%" stop-color="rgba(10,16,16,0.14)"/>
            <stop offset="100%" stop-color="rgba(10,16,16,0)"/>
          </radialGradient>
        </defs>
        <rect x="0" y="${benchY - 8}" width="${VIEW_W}" height="${VIEW_H - benchY + 8}" fill="var(--em-bench-top)"/>
        <line class="em-bench-line" x1="0" y1="${benchY - 8}" x2="${VIEW_W}" y2="${benchY - 8}"/>

        <ellipse cx="${meterX}" cy="${meterY + 62}" rx="58" ry="10" fill="url(#em-contact-shadow)"/>
        <ellipse cx="${coilX}" cy="${benchY}" rx="126" ry="13" fill="url(#em-contact-shadow)"/>
        <ellipse cx="${magX}" cy="${benchY}" rx="34" ry="9" fill="url(#em-contact-shadow)"/>

        <path class="em-wire-neg" d="M${coilX - 88} ${coilY + 108} C${coilX - 135} 348, 155 358, ${meterX + 18} ${meterY + 52}"/>
        <path class="em-wire-pos" d="M${coilX + 42} ${coilY + 122} C${coilX - 40} 372, 130 374, ${meterX - 18} ${meterY + 52}"/>

        <g class="em-flux-layer">${fluxLines.join('')}</g>

        <line class="em-stand-post" x1="${magX}" y1="${benchY - 6}" x2="${magX}" y2="${magY}"/>
        <rect class="em-stand-base" x="${magX - 22}" y="${benchY - 9}" width="44" height="9" rx="2"/>

        <g transform="translate(${coilX} ${coilY})">${apparatusMarkup('induction-coil', 0, 0, { scale: coilScale })}</g>
        <g class="em-winding-current">${currentArrows.join('')}</g>

        <g transform="translate(${magX} ${magY}) rotate(${magRot.toFixed(1)})">
          ${apparatusMarkup('magnet', 0, 0, { scale: magScale })}
          <circle cx="0" cy="0" r="6" fill="#d9b566" stroke="#5e4a1f" stroke-width="1.2"/>
        </g>
        <text class="em-magnet-pole" x="${poleS[0].toFixed(1)}" y="${(poleS[1] + 5.5).toFixed(1)}" text-anchor="middle">S</text>
        <text class="em-magnet-pole" x="${poleN[0].toFixed(1)}" y="${(poleN[1] + 5.5).toFixed(1)}" text-anchor="middle">N</text>

        <g transform="translate(${meterX} ${meterY})">${apparatusMarkup('panel-meter', 0, 0, { scale: meterScale })}</g>
        ${meterOverlay}

        <text class="${trendClass}" x="24" y="30">${trendText}</text>
        <text class="em-current-note ${flow ? 'is-live' : ''}" x="${VIEW_W - 24}" y="30" text-anchor="end">${currentText}</text>
        <text class="em-muted-text" x="${meterX}" y="${meterY - 72}" text-anchor="middle">Điện kế</text>
        <text x="${coilX}" y="72" text-anchor="middle">Cuộn dây · <tspan class="em-sci">N</tspan> = ${params.turns} vòng</text>
        <text x="${magX}" y="82" text-anchor="middle">Nam châm quay</text>

        <line class="em-turns-rule" x1="${TURNS_X0}" y1="${TURNS_Y}" x2="${TURNS_X0 + TURNS_SPAN}" y2="${TURNS_Y}"/>
        <line class="em-turns-tick" x1="${TURNS_X0}" y1="${TURNS_Y - 5}" x2="${TURNS_X0}" y2="${TURNS_Y + 5}"/>
        <line class="em-turns-tick" x1="${TURNS_X0 + TURNS_SPAN}" y1="${TURNS_Y - 5}" x2="${TURNS_X0 + TURNS_SPAN}" y2="${TURNS_Y + 5}"/>
        <text class="em-muted-text" x="${TURNS_X0 - 12}" y="${TURNS_Y + 4}" text-anchor="end"><tspan class="em-sci">N</tspan></text>
        <text class="em-muted-text" x="${TURNS_X0 + TURNS_SPAN + 12}" y="${TURNS_Y + 4}">${params.turns} vòng</text>
        <g data-em-gesture="turns" aria-hidden="true" transform="translate(${turnsKnobX.toFixed(1)} ${TURNS_Y})">
          <circle class="em-gesture-hit" r="24"/>
          <circle class="em-grip-ring" r="9.5"/>
          <circle class="em-grip-dot" r="2.2"/>
        </g>`;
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
