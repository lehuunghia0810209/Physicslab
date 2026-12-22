import './magnetism.css';
import { createElectromagneticModel, ELECTROMAGNETISM_DEFAULTS } from '../../core/electromagnetism.js';
import { format } from '../../core/units.js';
import { GraphRenderer } from '../../engines/graph.js';
import { Timeline } from '../../engines/timeline.js';
import { path } from '../../engines/svg.js';
import { normalizePointerX } from '../../core/direct-manipulation.js';
import { orbitForceDirection } from '../../core/lorentz-vectors.js';
import { magneticKnobValue, magneticKnobX } from '../../core/magnetism-gestures.js';
import { holdTouchOnHandles } from '../../core/svg-touch-target.js';
import { computeLorentzVisuals, computeInductionVisuals } from './magnetism-visuals.js';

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
  main.innerHTML = `<div class="page-heading"><div><p class="eyebrow">ĐIỆN TỪ HỌC · LỚP 11–12</p><h1>Từ trường và cảm ứng điện từ</h1><p>Khảo sát lực Lorentz lên điện tích chuyển động và suất điện động cảm ứng khi từ thông biến thiên.</p></div><a class="button secondary" href="#/simulations">Quay lại thư viện</a></div>
    <div class="em-layout"><section class="panel em-workbench"><div class="em-heading"><span class="tag">MÔ HÌNH ĐIỆN TỪ</span><strong id="em-mode-label"></strong></div>
      <div class="em-primary-actions" role="group" aria-label="Các tình huống điện từ"><button type="button" data-em-preset="perpendicular">v ⟂ B</button><button type="button" data-em-preset="parallel">v ∥ B</button><button type="button" data-em-preset="reverse">Đổi dấu q</button><button type="button" data-em-preset="induction">Khảo sát cảm ứng</button></div><label class="em-direct-control" for="em-direct-value"><span id="em-direct-label">Góc giữa v và B</span><strong id="em-direct-reading">90°</strong><input id="em-direct-value" type="range" min="0" max="90" step="1" value="90" aria-label="Góc giữa vận tốc và từ trường"></label><svg id="em-scene" viewBox="0 0 620 300" role="slider" tabindex="0" aria-label="Kéo trên cảnh để tua thời gian của hiện tượng" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></svg><p class="em-gesture-hint">Kéo nút trên cảnh để đổi góc vận tốc hoặc số vòng dây. Kéo trên nền để tua thời gian; số đo luôn lấy từ cùng mô hình.</p>
      <div class="em-playback"><button class="button primary" id="play">Chạy</button><button class="button secondary" id="reset">Đặt lại</button><label class="speed-control">Tốc độ<select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label><strong id="em-time"></strong></div><div id="em-readouts" class="em-readouts"></div>
      <label class="timeline-label" for="scrubber">Thời gian <span id="duration-label"></span></label><input id="scrubber" type="range" min="0" max="1000" step="1" value="0" aria-label="Thời điểm trong mô phỏng"></section>
      <aside class="panel em-controls"><h2>Thiết lập thí nghiệm</h2><label class="em-mode" for="em-mode"><span>Hiện tượng</span><select id="em-mode" aria-label="Hiện tượng điện từ"><option value="lorentz">Lực Lorentz</option><option value="induction">Cảm ứng điện từ</option></select></label><div id="em-parameters"></div><p id="em-equation" class="em-equation"></p><p id="em-assumption" class="em-assumption"></p></aside></div>
    <section class="em-graph"><div class="section-heading"><div><h2 id="em-graph-heading"></h2><p id="em-graph-description"></p></div></div><article id="em-graph" class="graph-card"></article></section>`;

  const scene = main.querySelector('#em-scene');
  const scrubber = main.querySelector('#scrubber');
  const play = main.querySelector('#play');
  let graph;
  let configuredMode = null;
  let unsubscribe;
  let abort = new AbortController();
  let timeline;

  function persist() { progress.session(id, { parameters: { ...params }, time: timeline?.state.get().time ?? 0 }); }
  function readout(key, label, unit) { return `<div><span>${label}</span><strong id="em-${key}"></strong><small>${unit}</small></div>`; }

  function configure() {
    const forceMode = params.mode === 'lorentz';
    const definitions = forceMode
      ? [['charge', 'Điện tích q', -5, 5, 0.1, 'C', true], ['mass', 'Khối lượng m', 0.1, 20, 0.1, 'kg'], ['speed', 'Tốc độ v', 0, 50, 0.5, 'm/s'], ['magneticField', 'Cảm ứng từ B', 0.01, 2, 0.01, 'T'], ['pitchAngle', 'Góc với B', 0, 90, 1, '°']]
      : [['magneticField', 'Cảm ứng từ cực đại B₀', 0.01, 2, 0.01, 'T'], ['area', 'Diện tích cuộn dây S', 0.001, 2, 0.001, 'm²'], ['turns', 'Số vòng dây N', 1, 1000, 1, 'vòng'], ['frequency', 'Tần số biến thiên f', 0.1, 20, 0.1, 'Hz'], ['resistance', 'Điện trở mạch R', 0.1, 1000, 0.1, 'Ω']];
    // Do not replace input elements on every range `input` event: doing so
    // detaches the dragged slider and makes the experiment look frozen.
    const modeChanged = configuredMode !== params.mode;
    main.querySelector('[data-em-preset="perpendicular"]').hidden=!forceMode;
    main.querySelector('[data-em-preset="parallel"]').hidden=!forceMode;
    main.querySelector('[data-em-preset="reverse"]').hidden=!forceMode;
    main.querySelector('[data-em-preset="induction"]').hidden=!forceMode;
    const direct=main.querySelector('#em-direct-value');
    direct.min=forceMode?'0':'1';direct.max=forceMode?'90':'1000';direct.step=forceMode?'1':'1';direct.value=forceMode?params.pitchAngle:params.turns;
    direct.setAttribute('aria-label',forceMode?'Góc giữa vận tốc và từ trường':'Số vòng dây');
    main.querySelector('#em-direct-label').textContent=forceMode?'Góc giữa v và B':'Số vòng dây N';
    main.querySelector('#em-direct-reading').textContent=forceMode?`${params.pitchAngle}°`:`${params.turns} vòng`;
    if (modeChanged) {
      main.querySelector('#em-parameters').innerHTML = definitions.map(([key, label, min, max, step, unit, signed]) => `<label class="em-parameter" for="em-param-${key}"><span>${label}</span><strong data-em-param="${key}"></strong><input id="em-param-${key}" type="range" min="${min}" max="${max}" step="${step}" value="${params[key]}" aria-label="${label}"></label>${signed ? `<p class="em-hint">Dấu của điện tích quyết định chiều lực từ.</p>` : ''}`).join('');
    }
    // Live value beside every slider (they were rendered empty).
    for (const [name, , , , , unit] of definitions) { const out = main.querySelector(`[data-em-param="${name}"]`); if (out) out.textContent = `${format(params[name])} ${unit}`.trim(); }
    const key = forceMode ? 'force' : 'emf';
    const graphLabel = forceMode ? 'Lực từ theo thời gian · F–t' : 'Suất điện động cảm ứng theo thời gian · ℰ–t';
    main.querySelector('#em-graph-heading').textContent = graphLabel;
    main.querySelector('#em-graph-description').textContent = forceMode ? 'Lực từ vuông góc với vận tốc và cảm ứng từ.' : 'Suất điện động cảm ứng tuân theo định luật Faraday–Lenz.';
    if (modeChanged) {
      graph = new GraphRenderer(main.querySelector('#em-graph'), { key, label: graphLabel, unit: forceMode ? 'N' : 'V', role: forceMode ? 'teal' : 'blue' });
      configuredMode = params.mode;
    }
    graph.setModel(model);
    main.querySelector('#em-mode-label').textContent = forceMode ? 'LỰC LORENTZ · QUỸ ĐẠO HẠT' : 'ĐỊNH LUẬT FARADAY–LENZ';
    main.querySelector('#em-equation').textContent = forceMode
      ? 'Lực Lorentz (mở rộng ngoài SGK Vật lí 12): F = |q|vB sinα · r = mv⊥/(|q|B) · T = 2πm/(|q|B)'
      : 'Φ = BS cos(ωt) · ℰ = −N ΔΦ/Δt (Δt → 0) · I = ℰ/R';
    main.querySelector('#em-assumption').textContent = forceMode
      ? 'Điện tích chuyển động trong từ trường đều; mũi tên F luôn hướng về tâm quỹ đạo tròn. Dấu q quyết định chiều quay; thành phần song song B không bị đổi hướng. Giá trị F trên đồ thị mang dấu q.'
      : 'Từ trường đều vuông góc cuộn dây; điện trở cuộn dây và tải được gộp thành R.';
    if(modeChanged)renderReadouts();
  }

  function renderReadouts() {
    main.querySelector('#em-readouts').innerHTML = params.mode === 'lorentz'
      ? readout('force', 'Lực từ F', 'N') + readout('acceleration', 'Gia tốc a', 'm/s²') + readout('radius', 'Bán kính r', 'm') + readout('period', 'Chu kỳ T', 's')
      : readout('flux', 'Từ thông Φ', 'mWb') + readout('emf', 'Suất điện động cảm ứng ℰ', 'V') + readout('current', 'Dòng cảm ứng I', 'A') + readout('period', 'Chu kỳ T', 's');
  }

  let orbitCache = null;
  function renderScene(state) {
    const filledArrow = (x0, y0, x1, y1, lineCls, headCls, headLen = 13, headHalf = 6) => {
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
      if (len < 3) return '';
      const ux = dx / len, uy = dy / len;
      const sx = x1 - ux * (headLen * 0.7), sy = y1 - uy * (headLen * 0.7);
      const p1x = x1 - ux * headLen - uy * headHalf, p1y = y1 - uy * headLen + ux * headHalf;
      const p2x = x1 - ux * headLen + uy * headHalf, p2y = y1 - uy * headLen - ux * headHalf;
      return `<line class="${lineCls}" x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}"/><path class="${headCls}" d="M${x1.toFixed(1)},${y1.toFixed(1)}L${p1x.toFixed(1)},${p1y.toFixed(1)}L${p2x.toFixed(1)},${p2y.toFixed(1)}Z"/>`;
    };
    if (params.mode === 'lorentz') {
      // Shift orbit center slightly left (x=225) so both q > 0 (upper) and q < 0 (lower) orbits stay clear of the angle knob box.
      const originX = 225, originY = 150;
      if (orbitCache?.model !== model) {
        const samples = Array.from({ length: 121 }, (_, index) => model.at(model.duration * index / 120));
        const maxRadius = Math.max(1, ...samples.map(point => Math.hypot(point.x, point.y)));
        const scale = Math.min(18, 108 / maxRadius);
        orbitCache = { model, scale, coords: samples.map(point => [originX + point.x * scale, originY - point.y * scale]) };
      }
      const { scale, coords } = orbitCache;
      const currentX = originX + state.x * scale;
      const currentY = originY - state.y * scale;
      const lorentz = computeLorentzVisuals(model, state, params);
      const forceDirection = lorentz.forceDir || orbitForceDirection(state, params.charge);
      const velDir = lorentz.velocityDir;
      const centreY = originY - Math.sign(params.charge || 1) * state.radius * scale;
      const radiusMarkup = state.radius > 0 && Number.isFinite(state.radius)
        ? `<circle class="em-centre" cx="${originX}" cy="${centreY.toFixed(1)}" r="3.5"/><line class="em-radius" x1="${originX}" y1="${centreY.toFixed(1)}" x2="${(originX - state.radius * scale).toFixed(1)}" y2="${centreY.toFixed(1)}"/><text class="em-radius-label" x="${(originX - state.radius * scale / 2).toFixed(1)}" y="${(centreY - 7).toFixed(1)}" text-anchor="middle">r = ${format(state.radius)} m</text>`
        : '';
      const orbitChevrons = lorentz.chevrons.map(c => {
        const cx = originX + c.x * scale, cy = originY - c.y * scale;
        const ux = c.tx, uy = -c.ty;
        return `<path class="em-orbit-chevron" d="M${(cx + ux * 6).toFixed(1)},${(cy + uy * 6).toFixed(1)}L${(cx - ux * 5 - uy * 4.5).toFixed(1)},${(cy - uy * 5 + ux * 4.5).toFixed(1)}L${(cx - ux * 2).toFixed(1)},${(cy - uy * 2).toFixed(1)}L${(cx - ux * 5 + uy * 4.5).toFixed(1)},${(cy - uy * 5 - ux * 4.5).toFixed(1)}Z"/>`;
      }).join('');

      let vMarkup = '';
      if (velDir) {
        const vux = velDir.x, vuy = -velDir.y;
        const vLen = 58;
        const vx2 = currentX + vux * vLen, vy2 = currentY + vuy * vLen;
        const vText = params.pitchAngle < 90 ? 'v⊥' : 'v';
        const vlx = Math.min(596, Math.max(20, vx2 + vux * 13));
        const vly = Math.min(282, Math.max(38, vy2 + vuy * 13 + 5));
        vMarkup = `${filledArrow(currentX, currentY, vx2, vy2, 'em-velocity', 'em-velocity-head', 13, 6)}<text class="em-velocity-label" x="${vlx.toFixed(1)}" y="${vly.toFixed(1)}" text-anchor="middle">${vText}</text>`;
      } else if (lorentz.isParallel) {
        vMarkup = `<text class="em-velocity-label" x="${(currentX + 22).toFixed(1)}" y="${(currentY + 5).toFixed(1)}">⊗ v ∥ B (vào trang) ⇒ F = 0 N</text>`;
      }

      let fMarkup = '';
      let rightAngleMarkup = '';
      if (forceDirection) {
        const fux = forceDirection.x, fuy = -forceDirection.y;
        const fLen = Math.max(44, Math.min(62, 0.72 * state.radius * scale));
        const fx2 = currentX + fux * fLen, fy2 = currentY + fuy * fLen;
        const flx = Math.min(510, fx2 + 10); // right of the arrow; the radius label lives to the left of the centre
        const fly = Math.min(282, Math.max(40, fy2 + fuy * 14 + (fuy > 0 ? 8 : -2)));
        fMarkup = `${filledArrow(currentX, currentY, fx2, fy2, 'em-force', 'em-force-head', 13, 6)}<text x="${flx.toFixed(1)}" y="${fly.toFixed(1)}" text-anchor="start" class="em-vector-label">F = ${format(Math.abs(state.force))} N</text>`;
        if (velDir) {
          const vux = velDir.x, vuy = -velDir.y, s = 11;
          const p1x = currentX + vux * s, p1y = currentY + vuy * s;
          const p2x = p1x + fux * s, p2y = p1y + fuy * s;
          const p3x = currentX + fux * s, p3y = currentY + fuy * s;
          rightAngleMarkup = `<path class="em-right-angle" d="M${p1x.toFixed(1)},${p1y.toFixed(1)}L${p2x.toFixed(1)},${p2y.toFixed(1)}L${p3x.toFixed(1)},${p3y.toFixed(1)}"/>`;
        }
      }

      const signSummary = lorentz.isParallel
        ? `q = ${format(params.charge)} C · v ∥ B ⇒ F = 0`
        : params.charge >= 0
          ? `q = +${format(params.charge)} C · quay ↺ (ngược KĐH)`
          : `q = ${format(params.charge)} C · quay ↻ (cùng KĐH)`;

      scene.setAttribute('aria-label', 'Điện tích trong từ trường đều chịu lực Lorentz và chuyển động cong');
      scene.innerHTML = `<g class="em-field">${Array.from({ length: 5 }, (_, row) => Array.from({ length: 9 }, (_, column) => {
        const x = 35 + column * 69, y = 44 + row * 56;
        return `<circle cx="${x}" cy="${y}" r="7"/><path d="M${x - 4} ${y - 4} L${x + 4} ${y + 4} M${x + 4} ${y - 4} L${x - 4} ${y + 4}"/>`;
      }).join('')).join('')}</g><path class="em-trajectory" d="${path(coords)}"/>${orbitChevrons}${radiusMarkup}${rightAngleMarkup}${fMarkup}${vMarkup}<circle class="em-particle ${params.charge >= 0 ? 'is-pos' : 'is-neg'}" cx="${currentX.toFixed(1)}" cy="${currentY.toFixed(1)}" r="12"/><text class="em-particle-sign" x="${currentX.toFixed(1)}" y="${(currentY + 5).toFixed(1)}" text-anchor="middle">${params.charge >= 0 ? '+' : '−'}</text><g class="em-hud-badges"><rect class="em-badge-bg" x="12" y="6" width="212" height="26" rx="8"/><text class="em-badge-b" x="22" y="23">⊗ B = ${format(params.magneticField)} T (vào trang)</text><rect class="em-badge-bg ${params.charge >= 0 ? 'is-pos' : 'is-neg'}" x="358" y="6" width="250" height="26" rx="8"/><text class="em-badge-sign ${params.charge >= 0 ? 'is-pos' : 'is-neg'}" x="483" y="23" text-anchor="middle">${signSummary}</text></g><g class="em-lorentz-legend"><rect class="em-badge-bg" x="12" y="268" width="268" height="24" rx="7"/><text class="em-legend-text" x="22" y="284"><tspan class="em-key-b">⊗ B</tspan> · <tspan class="em-key-v">→ v</tspan> · <tspan class="em-key-f">→ F ⟂ v</tspan> · quy tắc bàn tay trái</text></g><g data-em-gesture="pitchAngle" aria-hidden="true"><rect class="em-gesture-hit" x="375" y="180" width="230" height="120" rx="16"/><rect class="em-gesture-track-bg" x="385" y="210" width="213" height="73" rx="13"/><text x="402" y="231" class="em-gesture-label">KÉO ĐIỂM ĐỂ ĐỔI GÓC v/B · ${params.pitchAngle}°</text><path class="em-gesture-track" d="M406 256H570"/><circle class="em-gesture-knob" cx="${406 + params.pitchAngle / 90 * 164}" cy="256" r="12"/></g>`;
    } else {
      const ind = computeInductionVisuals(state, params);
      const current = state.current;
      scene.setAttribute('aria-label', 'Cuộn dây trong từ trường biến thiên tạo suất điện động cảm ứng');
      const bIn = ind.bIntoPage;
      const br = 3.2 + 5.6 * Math.abs(ind.fluxRatio);
      const needle = ind.currentRatio * 55 * Math.PI / 180;
      const L = 54, T = 56, Rt = 356, Bt = 192;
      const gx = (L + Rt) / 2, gy = 250, gr = 24;
      const galvanometer = `<g class="em-galvanometer"><circle cx="${gx}" cy="${gy}" r="${gr}" class="em-galv-body"/><path d="M${gx - 20} ${gy + 4} A20 20 0 0 1 ${gx + 20} ${gy + 4}" class="em-galv-scale"/><line x1="${gx}" y1="${gy + 8}" x2="${(gx + Math.sin(needle) * 21).toFixed(1)}" y2="${(gy + 8 - Math.cos(needle) * 21).toFixed(1)}" class="em-galv-needle"/><circle cx="${gx}" cy="${gy + 8}" r="3" class="em-galv-pivot"/><text x="${gx}" y="${gy + 21}" text-anchor="middle" class="em-galv-label">G</text></g>`;
      const flow = ind.flowDirection;
      const symbols = [];
      for (let row = 0; row < 3; row++) for (let col = 0; col < 6; col++) {
        const cx = L + 34 + col * 47, cy = T + 31 + row * 38, d = br * 0.62;
        const opacity = (0.28 + 0.72 * Math.abs(ind.fluxRatio)).toFixed(2);
        symbols.push(bIn
          ? `<g opacity="${opacity}"><circle cx="${cx}" cy="${cy}" r="${br.toFixed(1)}"/><path d="M${(cx - d).toFixed(1)} ${(cy - d).toFixed(1)} L${(cx + d).toFixed(1)} ${(cy + d).toFixed(1)} M${(cx + d).toFixed(1)} ${(cy - d).toFixed(1)} L${(cx - d).toFixed(1)} ${(cy + d).toFixed(1)}"/></g>`
          : `<g opacity="${opacity}"><circle cx="${cx}" cy="${cy}" r="${br.toFixed(1)}"/><circle cx="${cx}" cy="${cy}" r="${Math.max(1.8, br * 0.34).toFixed(1)}" class="em-dot"/></g>`);
      }
      const curScale = 0.85 + Math.abs(ind.currentRatio) * 0.55;
      const head = (x, y, dx, dy) => `<path class="em-current-head" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${curScale.toFixed(2)})" d="M${dx * 9},${dy * 9} L${-dx * 7 - dy * 7},${-dy * 7 + dx * 7} L${-dx * 3},${-dy * 3} L${-dx * 7 + dy * 7},${-dy * 7 - dx * 7}Z"/>`;
      const heads = flow ? [
        head(L + 85, T, flow, 0), head(Rt - 85, T, flow, 0),
        head(Rt, (T + Bt) / 2, 0, flow),
        head(L + 60, Bt, -flow, 0), head(Rt - 60, Bt, -flow, 0),
        head(L, (T + Bt) / 2, 0, -flow)
      ].join('') : '';
      const loops = [0, 5, 10].map(o => `<rect class="em-loop ${flow ? 'is-live' : ''}" x="${L + o}" y="${T + o}" width="${Rt - L - 2 * o}" height="${Bt - T - 2 * o}" rx="10"/>`).join('');

      // Flux & flux-change indicator panel on the right (x=378..604, y=42..216), above the turns knob box.
      const meterMidX = 490, barHalf = 82, barY = 98;
      const fluxBarW = Math.abs(ind.fluxRatio) * barHalf;
      const fluxBarX = ind.fluxRatio >= 0 ? meterMidX : meterMidX - fluxBarW;
      const trendLabel = ind.fluxTrend === 'increasing' ? '↑ Φ đang tăng (ΔΦ/Δt > 0)'
        : ind.fluxTrend === 'decreasing' ? '↓ Φ đang giảm (ΔΦ/Δt < 0)'
          : '• Φ cực trị (ΔΦ/Δt = 0)';
      const trendClass = ind.fluxTrend === 'increasing' ? 'is-up' : ind.fluxTrend === 'decreasing' ? 'is-down' : 'is-flat';
      const lenzText = ind.inducedB === 'in' ? 'Lenz: B cảm ứng ⊗ ⇒ I quay ↻'
        : ind.inducedB === 'out' ? 'Lenz: B cảm ứng ⊙ ⇒ I quay ↺'
          : 'Không có dòng cảm ứng (I = 0)';
      const currentBadge = flow
        ? `${flow > 0 ? '↻ I cùng chiều KĐH' : '↺ I ngược chiều KĐH'} · I = ${format(current, 2)} A`
        : 'I = 0 A (ΔΦ/Δt = 0)';

      const fluxPanel = `<g class="em-flux-panel">
        <rect class="em-flux-panel-bg" x="378" y="40" width="226" height="174" rx="12"/>
        <text class="em-flux-panel-title" x="392" y="61">TỪ THÔNG &amp; BIẾN THIÊN</text>
        <text class="em-flux-val" x="392" y="81">Φ = ${format(state.flux * 1000, 2)} mWb (${bIn ? '⊗ vào' : '⊙ ra'})</text>
        <rect class="em-flux-track" x="${meterMidX - barHalf}" y="${barY}" width="${barHalf * 2}" height="12" rx="6"/>
        <line class="em-flux-zero" x1="${meterMidX}" y1="${barY - 3}" x2="${meterMidX}" y2="${barY + 15}"/>
        <rect class="em-flux-fill ${bIn ? 'is-in' : 'is-out'}" x="${fluxBarX.toFixed(1)}" y="${barY}" width="${Math.max(2, fluxBarW).toFixed(1)}" height="12" rx="4"/>
        <text class="em-flux-axis" x="${meterMidX - barHalf}" y="${barY + 26}">⊙ −Φ₀</text>
        <text class="em-flux-axis" x="${meterMidX}" y="${barY + 26}" text-anchor="middle">0</text>
        <text class="em-flux-axis" x="${meterMidX + barHalf}" y="${barY + 26}" text-anchor="end">+Φ₀ ⊗</text>
        <rect class="em-trend-pill ${trendClass}" x="390" y="136" width="202" height="28" rx="8"/>
        <text class="em-trend-text ${trendClass}" x="491" y="155" text-anchor="middle">${trendLabel}</text>
        <text class="em-lenz-note" x="491" y="182" text-anchor="middle">${lenzText}</text>
        <text class="em-lenz-sub" x="491" y="201" text-anchor="middle">ℰ = ${format(state.emf, 2)} V · N = ${params.turns} vòng</text>
      </g>`;

      scene.innerHTML = `<g class="em-field ${bIn ? 'is-in' : 'is-out'}">${symbols.join('')}</g>${loops}<path class="em-wire" d="M${gx - 26} ${Bt} V250 H${gx - gr} M${gx + gr} 250 H${gx + 26} V${Bt}"/><rect class="em-gap" x="${gx - 22}" y="${Bt - 4}" width="44" height="18"/>${heads}${galvanometer}${fluxPanel}<rect class="em-badge-bg" x="12" y="8" width="350" height="28" rx="8"/><text x="187" y="27" text-anchor="middle" class="em-loop-label ${flow ? 'is-live' : ''}">${currentBadge}</text><g data-em-gesture="turns" aria-hidden="true"><rect class="em-gesture-hit" x="375" y="180" width="230" height="120" rx="16"/><rect class="em-gesture-track-bg" x="380" y="233" width="220" height="57" rx="12"/><text x="397" y="252" class="em-gesture-label">KÉO ĐỔI SỐ VÒNG N = ${params.turns}</text><path class="em-gesture-track" d="M400 271H576"/><circle class="em-gesture-knob" cx="${400 + (params.turns - 1) / 999 * 176}" cy="271" r="10"/></g>`;
    }
  }

  function frame(time) {
    const state = model.at(time);
    for (const [key, value] of Object.entries(state)) {
      const element = main.querySelector(`#em-${key}`);
      if (element && Number.isFinite(value)) element.textContent = format(key === 'flux' ? value * 1000 : value); // Φ in mWb: 2 decimals of Wb hid it
    }
    main.querySelector('#em-time').textContent = `t = ${format(time)} s`;
    main.querySelector('#duration-label').textContent = `/ ${format(model.duration)} s`;
    scrubber.value = String(time / model.duration * 1000);
    play.textContent = timeline.state.get().playing ? 'Tạm dừng' : (time >= model.duration ? 'Chạy lại' : 'Chạy');
    graph.update(time);
    scene.setAttribute('aria-valuenow',String(Number(time.toFixed(3))));
    scene.setAttribute('aria-valuemax',String(Number(model.duration.toFixed(3))));
    scene.setAttribute('aria-valuetext',`${format(time)} giây`);
    renderScene(state);
  }

  function replaceModel(next,{retainTime=false}={}) {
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
      const previousTime=timeline.state.get().time;
      timeline.reset(model.duration);
      if(retainTime)timeline.seek(Math.min(previousTime,model.duration));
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
    unsubscribe = timeline.state.subscribe(state => { play.textContent = state.playing ? 'Tạm dừng' : (state.time >= model.duration ? 'Chạy lại' : 'Chạy'); });
  }

  configure();
  startTimeline();
  frame(savedTime);
  const bind = (selector, event, handler) => main.querySelector(selector).addEventListener(event, handler, { signal: abort.signal });
  let scenePointer = null;
  let sceneGesture = null;
  let grabOffset = 0;
  const moveScenePointer = event => {
    const matrix=scene.getScreenCTM();
    const scenePoint=matrix?new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()):null;
    if(!scenePoint)return;
    // Knobs keep the offset between finger and knob centre, so grabbing never jumps the value.
    const fraction=Math.max(0,Math.min(1,(scenePoint.x-(sceneGesture?grabOffset:0))/620));
    if (sceneGesture === 'pitchAngle') {
      const angle = magneticKnobValue(fraction,'pitchAngle');
      if (angle !== params.pitchAngle) replaceModel({...params,pitchAngle:angle},{retainTime:true});
    } else if (sceneGesture === 'turns') {
      const turns = magneticKnobValue(fraction,'turns');
      if (turns !== params.turns) replaceModel({...params,turns},{retainTime:true});
    } else {
      timeline.seek(fraction*model.duration);persist();
    }
  };
  holdTouchOnHandles(scene, '[data-em-gesture]', abort.signal);
  scene.addEventListener('pointerdown',event=>{
    if(event.button!==0&&event.pointerType==='mouse')return;
    scenePointer=event.pointerId;
    sceneGesture=event.target.closest?.('[data-em-gesture]')?.dataset.emGesture||null;
    grabOffset=0;
    if(sceneGesture){
      const matrix=scene.getScreenCTM();
      const start=matrix?new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()):null;
      if(start)grabOffset=start.x-magneticKnobX(params[sceneGesture],sceneGesture);
    }
    scene.setPointerCapture?.(event.pointerId);moveScenePointer(event);
  },{signal:abort.signal});
  scene.addEventListener('pointermove',event=>{if(event.pointerId===scenePointer)moveScenePointer(event);},{signal:abort.signal});
  const endGesture = event=>{if(event.pointerId===scenePointer){scenePointer=null;sceneGesture=null;}};
  scene.addEventListener('pointerup',endGesture,{signal:abort.signal});
  scene.addEventListener('pointercancel',endGesture,{signal:abort.signal});
  scene.addEventListener('keydown',event=>{
    const handle=event.target.closest?.('[data-em-gesture]');
    if(handle && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
      event.preventDefault();event.stopPropagation();
      const field=handle.dataset.emGesture;
      const [min,max,step]=field==='pitchAngle'?[0,90,1]:[1,1000,10];
      const value=event.key==='Home'?min:event.key==='End'?max:Math.max(min,Math.min(max,params[field]+(event.key==='ArrowRight'?step:-step)));
      replaceModel({...params,[field]:value},{retainTime:true});return;
    }
  },{signal:abort.signal});
  scene.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();timeline.seek(timeline.state.get().time+(event.key==='ArrowRight'?1:-1)*model.duration/40);persist();
  },{signal:abort.signal});
  main.querySelectorAll('[data-em-preset]').forEach(button=>button.addEventListener('click',()=>{
    const preset=button.dataset.emPreset;
    if(preset==='induction')replaceModel({...params,mode:'induction'});
    else if(preset==='reverse')replaceModel({...params,charge:-params.charge},{retainTime:true});
    else replaceModel({...params,pitchAngle:preset==='parallel'?0:90},{retainTime:true});
  },{signal:abort.signal}));
  bind('#em-direct-value','input',event=>replaceModel({...params,[params.mode==='lorentz'?'pitchAngle':'turns']:Number(event.target.value)},{retainTime:true}));
  bind('#em-mode', 'change', event => replaceModel({ ...ELECTROMAGNETISM_DEFAULTS, ...params, mode: event.target.value }));
  bind('#em-parameters', 'input', event => {
    if (event.target.matches('input[type="range"]')) replaceModel({ ...params, [event.target.id.replace('em-param-', '')]: Number(event.target.value) },{retainTime:true});
  });
  bind('#play', 'click', () => timeline.state.get().playing ? timeline.pause() : timeline.play());
  bind('#reset', 'click', () => { timeline.reset(model.duration); persist(); });
  bind('#scrubber', 'input', event => { timeline.seek(Number(event.target.value) / 1000 * model.duration); persist(); });
  bind('#playback-rate', 'change', event => timeline.rate(Number(event.target.value)));
  context.activeSimulation = () => ({ id, parameters: { ...params }, state: timeline.state.get(), measurements: model.at(timeline.state.get().time), graphs: [params.mode === 'lorentz' ? 'force' : 'emf'] });
  persist();
  return () => { persist(); abort.abort(); unsubscribe?.(); timeline.destroy(); context.activeSimulation = null; };
}
