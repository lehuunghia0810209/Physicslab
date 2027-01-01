import '../styles/hooke-workbench.css';
import { offerStage } from '../scene3d/index.js';
import { SPRINGS, toCsv } from '../core/hooke.js';
import { EQUIPMENT_CATALOG, getEquipment, sanitizeHookeMeasurements } from '../core/equipment.js';
import { calibrateReading, hookeStiffnessUncertainty } from '../core/lab-calibration.js';
import { analyzeHookeRows } from '../core/hooke-analysis.js';
import { apparatusMarkup, apparatusSize } from '../engines/apparatus.js';
import { springEquilibrium, sampleDampedSpring, HOOKE_STAGE, massCenterY, extensionFromStageY } from '../core/hooke-motion.js';

const WEIGHTS = [0.1, 0.2, 0.5];
const fmt = (n, digits = 3) => Number(n).toLocaleString('vi-VN', { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace(/\./g, '\u00a0');
const SPRING = id => SPRINGS.find(item => item.id === id) || SPRINGS[1];
const by = (root, selector) => root.querySelector(selector);
const defaultSettings = { springId: 'standard', mass: 0.5, gravity: 9.81, rulerId: 'ruler-0.1mm', forceGaugeId: 'force-sensor-0.01n', forceSteps: 0, rulerSteps: 0, compensated: 1 };

const ZERO = HOOKE_STAGE.naturalMassY, PX = HOOKE_STAGE.pixelsPerMeter, HOOK_GAP = 30;
/** Steel rule standing on the bench beside the spring; its zero is where the pointer rests without a load. */
function rulerMarkup() {
  const ticks = Array.from({ length: 35 }, (_, i) => {
    const y = ZERO + i * .05 * PX, whole = i % 4 === 0;
    return `<path d="M 432 ${y.toFixed(2)} h ${whole ? 20 : i % 2 ? 8 : 13}"/>${whole ? `<text x="457" y="${(y + 5).toFixed(2)}">${fmt(i * .05, 1)}</text>` : ''}`;
  }).join('');
  return `<rect class="hw-rule" x="432" y="222" width="58" height="250"/><g class="hw-rule-marks">${ticks}<text x="461" y="241" text-anchor="middle">m</text></g>`;
}
/** Which brass weight stands for the load on the hook. */
const massSprite = mass => mass <= .1 ? 'mass-100' : mass <= .3 ? 'mass-200' : mass < .95 ? 'mass-500' : 'mass-1000';
/** The sheet pinned behind the bench: F against Δℓ, 0–1 m and 0–10 N for every spring so that slopes can be compared. */
const sheetX = extension => 566 + extension * 190, sheetY = force => 296 - force * 19;
const sheetMarkup = () => `<g class="hw-sheet"><rect x="528" y="62" width="252" height="272"/><path class="hw-sheet-grid" d="${Array.from({ length: 5 }, (_, i) => `M566 ${sheetY(2 * i + 2)}H756M${sheetX(.2 * i + .2)} 296V106`).join('')}"/><path class="hw-sheet-axes" d="M566 96V296H766"/><text x="560" y="88">F (N)</text><text x="766" y="290" text-anchor="end">Δℓ (m)</text><text x="558" y="111" text-anchor="end">10</text><text x="558" y="301" text-anchor="end">0</text><text x="756" y="316" text-anchor="middle">1,0</text><path id="hw-sheet-line"/><g id="hw-sheet-points"></g><circle id="hw-sheet-now" r="6"/></g>`;

function graphMarkup(rows, springId) {
  const analysis = analyzeHookeRows(rows, springId);
  const maxX = Math.max(0.4, ...analysis.points.map(p => p.extension * 1.14));
  const maxY = Math.max(6, ...analysis.points.map(p => p.force * 1.18));
  const x = v => 64 + v / maxX * 560;
  const y = v => 250 - v / maxY * 197;
  return {
    svg: `<svg viewBox="0 0 690 305" role="img" aria-label="Đồ thị lực và độ dãn lò xo, ${analysis.points.length} điểm đo"><g stroke="currentColor" stroke-opacity=".1">${Array.from({length:5},(_,i)=>`<line x1="64" x2="628" y1="${250-i*49}" y2="${250-i*49}"/>`).join('')}</g><g stroke="currentColor" stroke-opacity=".6" stroke-width="2"><path d="M64 42V250H634" fill="none"/></g>${analysis.fit ? `<line x1="64" y1="250" x2="${x(Math.min(maxX, maxY/analysis.fit.stiffness))}" y2="${y(Math.min(maxY, maxX*analysis.fit.stiffness))}" stroke="var(--amber)" stroke-width="3" stroke-dasharray="8 6"/>` : ''}${analysis.points.map(p=>`<circle cx="${x(p.extension)}" cy="${y(p.force)}" r="7" fill="var(--primary)" stroke="var(--surface)" stroke-width="3"><title>Δℓ=${fmt(p.extension,4)} m; F=${fmt(p.force)} N</title></circle>`).join('')}<g fill="currentColor" font-size="14"><text x="60" y="271">0</text><text x="310" y="290">Độ dãn Δℓ (m)</text><text x="54" y="32">Lực F (N)</text><text x="${x(maxX)-34}" y="272">${fmt(maxX,2)}</text><text x="13" y="62">${fmt(maxY,1)}</text></g></svg>`,
    description: analysis.fit ? `Độ dốc k ≈ ${fmt(analysis.fit.stiffness,2)} N/m · R² = ${analysis.fit.rSquared === null ? '—' : fmt(analysis.fit.rSquared,3)} · ${analysis.fit.count} điểm của ${SPRING(springId).label}.` : 'Ghi ít nhất hai phép đo có độ dãn khác nhau với cùng một lò xo để tìm độ cứng từ độ dốc F–Δℓ.'
  };
}

const SPRING_SPAN = apparatusSize('spring-soft').w - 2 * apparatusSize('spring-soft').x;

export function mountHookeWorkbench(root, { progress } = {}) {
  const stored = progress?.get?.().sessions?.['hooke-lab'] || {};
  const saved = stored.setup || {};
  const safeSpringId = SPRINGS.some(s => s.id === saved.springId) ? saved.springId : defaultSettings.springId;
  const safeType = (id, type, fallback) => EQUIPMENT_CATALOG.some(e => e.id === id && e.type === type) ? id : fallback;
  const state = {
    springId: safeSpringId,
    mass: Number.isFinite(saved.mass) && saved.mass >= 0 ? Math.min(HOOKE_STAGE.maxMass, Math.round(saved.mass * 20) / 20) : defaultSettings.mass,
    gravity: [9.81, 1.62, 3.71].includes(saved.gravity) ? saved.gravity : 9.81,
    rulerId: safeType(saved.rulerId, 'ruler', defaultSettings.rulerId),
    forceGaugeId: safeType(saved.forceGaugeId, 'force-sensor', defaultSettings.forceGaugeId),
    forceSteps: Number.isInteger(saved.forceSteps) ? Math.max(-2,Math.min(2,saved.forceSteps)) : 0,
    rulerSteps: Number.isInteger(saved.rulerSteps) ? Math.max(-2,Math.min(2,saved.rulerSteps)) : 0,
    compensated: saved.compensated !== 0,
    rows: sanitizeHookeMeasurements(stored.measurements, defaultSettings),
    extension: 0, velocity: 0, motion: null, elapsed: 0, playing: true, dragging: false, vectors: false,
    status: Number.isFinite(saved.mass) && saved.mass > HOOKE_STAGE.maxMass ? 'Bộ giá treo tương tác giới hạn 1 kg để lò xo luôn trong tầm quan sát. Dữ liệu đo cũ vẫn được giữ.' : 'Lò xo đã treo quả cân. Hãy kéo quả cân rồi thả để quan sát dao động.'
  };
  const abort = new AbortController();
  const listen = (element, name, fn, options={}) => element?.addEventListener(name, fn, { ...options, signal: abort.signal });
  const stiffness = () => SPRING(state.springId).constant;
  const equilibrium = () => state.mass > 0 ? springEquilibrium(state.mass, stiffness(), state.gravity) : 0;
  const stable = () => state.mass > 0 && Math.abs(state.extension - equilibrium()) < .003 && Math.abs(state.velocity) < .012 && !state.dragging;
  state.extension = equilibrium();
  const persist = () => progress?.session?.('hooke-lab', { setup: {
    springId: state.springId, mass: state.mass, gravity: state.gravity,
    rulerId: state.rulerId, forceGaugeId: state.forceGaugeId,
    forceSteps: state.forceSteps, rulerSteps: state.rulerSteps, compensated: Number(state.compensated)
  }, measurements: state.rows });
  root.innerHTML = `<section class="hw" aria-label="Bàn thí nghiệm lò xo Hooke">
    <header class="lab-title"><div><h2>Lò xo và định luật Hooke</h2><p>Treo quả cân, đọc độ dãn trên thước và tìm độ cứng của lò xo từ độ dốc của đồ thị.</p></div></header>
    <div class="bench hw-layout"><section class="bench-stage hw-bench" aria-label="Bàn treo lò xo">
      <div class="hw-scene"><svg id="hw-svg" viewBox="0 0 800 510" role="group" aria-label="Bàn thí nghiệm. Kéo quả cân dọc theo lò xo để làm vật dao động. Dùng các nút quả cân phía dưới để thêm khối lượng.">
        <defs><linearGradient id="hw-wall" x2="0" y2="1"><stop class="hw-wall-top"/><stop offset="1" class="hw-wall-low"/></linearGradient><radialGradient id="hw-contact"><stop offset=".3" stop-color="#0c1010" stop-opacity=".34"/><stop offset="1" stop-color="#0c1010" stop-opacity="0"/></radialGradient></defs>
        <rect width="800" height="470" fill="url(#hw-wall)"/>${apparatusMarkup('wall-day', 400, 270, { attrs: 'class="hw-wall-day"' })}${apparatusMarkup('wall-night', 400, 270, { attrs: 'class="hw-wall-night"' })}<rect class="hw-table" y="462" width="800" height="48"/>${apparatusMarkup('bench-beech', 400, 490, { attrs: 'class="hw-table-top"' })}
        <ellipse cx="204" cy="480" rx="92" ry="9" fill="url(#hw-contact)"/><ellipse cx="461" cy="473" rx="42" ry="5" fill="url(#hw-contact)"/>
        ${sheetMarkup()}
        ${apparatusMarkup('stand', 174, 478, { scaleX: .95, scaleY: 1 })}${apparatusMarkup('stand-arm', 304, 76)}
        ${rulerMarkup()}
        <path class="hw-zero" d="M330 ${ZERO}H432"/><text class="hw-zero-label" x="424" y="${ZERO - 9}" text-anchor="end">khi chưa treo</text>
        <g id="hw-coil"></g>
        <path id="hw-equilibrium-line" class="hw-equilibrium"/>
        <g id="hw-mass" data-hooke-weight tabindex="0" role="slider" aria-label="Quả cân: kéo lên xuống để kích thích dao động" aria-valuemin="-0.1" aria-valuemax="1.6" aria-valuenow="0"><rect class="hw-mass-hit" x="252" y="${ZERO - HOOK_GAP - 6}" width="96" height="104"/><g id="hw-mass-sprite"></g><path class="hw-pointer" d="M306 ${ZERO - 1.5}H414V${ZERO - 6}L432 ${ZERO}L414 ${ZERO + 6}V${ZERO + 1.5}H306Z"/><text id="hw-mass-label" x="244" y="${ZERO + 26}" text-anchor="end">0,5 kg</text></g>
        <g id="hw-force-down" class="hw-force hw-force-down"><path id="hw-g-arrow"/><text id="hw-g-label" x="372"><tspan>P</tspan></text></g>
        <g id="hw-force-up" class="hw-force hw-force-up"><path id="hw-k-arrow"/><text id="hw-k-label" x="222" text-anchor="end"><tspan>F</tspan>đh</text></g>
        <text id="hw-empty" class="hw-empty" x="322" y="236" hidden>Treo một quả cân vào móc</text>
      </svg></div><span class="bench-status" id="hw-motion-badge">Cân bằng</span>
      <div class="hw-weights" role="group" aria-label="Khay quả cân, tối đa 1 kg">${WEIGHTS.map(w=>`<button type="button" class="hw-weight" data-add-mass="${w}" aria-label="Thêm quả cân ${fmt(w,2)} kilôgam"><img src="/kit/mass-${w*1000}.webp" alt="" width="${Math.round(apparatusSize(`mass-${w*1000}`).w)}" draggable="false"><span>${fmt(w*1000,0)} g</span></button>`).join('')}<p>Kéo quả cân lên móc hoặc chạm để treo thêm, tối đa 1 kg.</p><button type="button" class="hw-detach" id="hw-detach">Tháo hết</button></div>
    </section>
    <div class="bench-sheet"><p class="bench-task">Kéo quả cân xuống rồi thả. Khi vật đứng yên, đọc mũi tên đỏ trên thước.</p>
      <div class="bench-run"><button type="button" class="button primary" id="hw-play">Tạm dừng</button><button type="button" class="button secondary" id="hw-equilibrate">Về cân bằng</button></div>
      <div class="bench-options"><label class="bench-chip bench-toggle"><input type="checkbox" id="hw-vectors"> Vectơ lực</label></div>
      <div class="bench-readouts hw-readouts"><div><small>Khối lượng m</small><strong id="hw-mass-value">0,50 kg</strong></div><div><small>Trọng lực P</small><strong id="hw-gravity-force">4,905 N</strong></div><div><small>Độ dãn Δℓ</small><strong id="hw-extension">0,196 m</strong></div><div><small>Lực đàn hồi</small><strong id="hw-spring-force">4,905 N</strong></div><div><small>Vận tốc v</small><strong id="hw-velocity">0,000 m/s</strong></div></div>
      <p id="equipment-status" class="bench-feedback" role="status" aria-live="polite">${state.status}</p>
      <details class="hw-settings"><summary>Lò xo và dụng cụ <small id="hw-stage-status"></small></summary><div class="hw-settings-content"><label>Lò xo<select id="spring-select">${SPRINGS.map(s=>`<option value="${s.id}">${s.label}</option>`).join('')}</select></label><label>Trọng trường<select id="gravity-select"><option value="9.81">Trái Đất · 9,81 m/s²</option><option value="1.62">Mặt Trăng · 1,62 m/s²</option><option value="3.71">Sao Hỏa · 3,71 m/s²</option></select></label><label>Thước<select id="ruler-select">${EQUIPMENT_CATALOG.filter(e=>e.type==='ruler').map(e=>`<option value="${e.id}">${e.label}</option>`).join('')}</select></label><label>Lực kế<select id="force-sensor-select">${EQUIPMENT_CATALOG.filter(e=>e.type==='force-sensor').map(e=>`<option value="${e.id}">${e.label}</option>`).join('')}</select></label><details><summary>Hiệu chuẩn điểm 0</summary><label>Lực kế<select id="force-zero-offset"><option value="-2">−2 độ chia</option><option value="-1">−1 độ chia</option><option value="0">Không lệch</option><option value="1">+1 độ chia</option><option value="2">+2 độ chia</option></select></label><label>Thước<select id="ruler-zero-offset"><option value="-2">−2 độ chia</option><option value="-1">−1 độ chia</option><option value="0">Không lệch</option><option value="1">+1 độ chia</option><option value="2">+2 độ chia</option></select></label><label class="hw-check"><input type="checkbox" id="calibration-compensate" checked> Bù lệch điểm 0 khi ghi số đo</label><p id="calibration-status" role="status" aria-live="polite"></p></details><button class="button secondary" id="hw-reset">Đặt lại điều kiện ban đầu</button></div></details>
      <button type="button" class="button secondary bench-record" id="record-measurement">Ghi phép đo vào sổ</button></div>
      <details class="bench-limits"><summary>Vì sao vật dao động, và giới hạn của mô hình</summary><p>Trọng lực kéo vật xuống, lực đàn hồi kéo vật lên. Hai lực bằng nhau khi độ dãn bằng mg/k. Kéo vật lệch khỏi vị trí đó rồi thả, hợp lực hướng vật trở lại. Mô hình có lực cản nên biên độ giảm dần. Chiều dài tự nhiên của lò xo trên hình chỉ để minh họa; độ dãn đọc trên thước và các lực theo đúng mô hình SI.</p></details>
    </div>
    <section class="lab-results hw-notebook"><div class="lab-record"><h3>Số đo <small id="hw-count">0 phép đo</small></h3><div class="table-scroll" tabindex="0" role="region" aria-label="Bảng số đo"><table><thead><tr><th>Lần</th><th>Lò xo</th><th>m (kg)</th><th>F (N)</th><th>Δℓ (m)</th><th>k (N/m)</th><th>u(k)</th></tr></thead><tbody id="hooke-table-body"></tbody></table></div><div class="lab-actions"><button class="button secondary" id="csv-export" disabled>Xuất CSV</button><button class="button ghost" id="clear-results" disabled>Xóa phép đo</button></div></div><div class="hw-chart"><h3>Lực theo độ dãn</h3><div id="hooke-graph"></div><p id="graph-summary"></p></div></section>
  </section>`;
  const svg = by(root, '#hw-svg');
  const weight = by(root, '#hw-mass');
  const coil = by(root, '#hw-coil');
  let dragPointer = null, dragVelocity = 0, dragLastTime = 0, dragLastX = 0;
  let lastTick = 0, rafId = 0;
  let ghost = null;
  let suppressClick = false;
  const setText = (selector, value) => { const element = by(root, selector); if (element) element.textContent = value; };
  const renderCalibrationStatus = () => setText('#calibration-status', state.compensated
    ? 'Đã bật bù điểm 0 khi ghi số đo.'
    : 'Chưa bù điểm 0; số đo sẽ giữ nguyên sai lệch đã chọn.');
  function stopMotion() { state.motion = null; state.elapsed = 0; state.velocity = 0; }
  function startMotion(extension, velocity = 0) {
    if (!state.mass) return;
    state.extension = extension;
    state.velocity = velocity;
    state.motion = { mass: state.mass, stiffness: stiffness(), gravity: state.gravity, initialExtension: extension, initialVelocity: velocity, damping: .85 };
    state.elapsed = 0;
    state.playing = true;
    setText('#hw-play', 'Tạm dừng');
  }
  function renderScene() {
    const attached = state.mass > 0;
    const y = massCenterY(state.extension);
    const yEq = massCenterY(equilibrium());
    // The sprite lies along x with its first eye at the anchor; turned downwards and stretched, its last eye meets the hook.
    const length = (attached ? y : ZERO) - HOOK_GAP - HOOKE_STAGE.springTop + 8;
    coil.setAttribute('transform', `translate(300 ${HOOKE_STAGE.springTop - 6}) rotate(90) scale(${(length / SPRING_SPAN).toFixed(4)} .92)`);
    const kind = stiffness() > 25 ? 'spring-stiff' : 'spring-soft';
    if (coil.dataset.kind !== kind) { coil.dataset.kind = kind; coil.innerHTML = apparatusMarkup(kind, 0, 0); }
    const sprite = massSprite(state.mass), holder = by(root, '#hw-mass-sprite');
    if (holder.dataset.kind !== sprite) { holder.dataset.kind = sprite; holder.innerHTML = apparatusMarkup(sprite, 300, ZERO - HOOK_GAP, { scale: .95 }); }
    const force = stiffness() * state.extension, now = by(root, '#hw-sheet-now');
    now.style.display = attached && force >= 0 && force <= 10 && state.extension <= 1 ? '' : 'none';
    now.setAttribute('cx', sheetX(state.extension)); now.setAttribute('cy', sheetY(force));
    const end = Math.min(1, 10 / stiffness());
    by(root, '#hw-sheet-line').setAttribute('d', state.rows.length > 1 ? `M${sheetX(0)} ${sheetY(0)}L${sheetX(end)} ${sheetY(end * stiffness())}` : '');
    weight.setAttribute('transform', `translate(0 ${state.extension * HOOKE_STAGE.pixelsPerMeter})`);
    weight.hidden = !attached;
    by(root,'#hw-empty').hidden = attached;
    by(root,'#hw-equilibrium-line').setAttribute('d', attached ? `M 262 ${yEq} H 432` : '');
    weight.setAttribute('aria-valuenow',state.extension.toFixed(3));
    weight.setAttribute('tabindex', attached ? '0' : '-1');
    weight.setAttribute('aria-valuetext',`Độ dãn ${fmt(state.extension,3)} mét. Khối lượng ${fmt(state.mass,2)} kilôgam.`);
    setText('#hw-mass-label', `${fmt(state.mass,2)} kg`);
    setText('#hw-mass-value',`${fmt(state.mass,2)} kg`);
    setText('#hw-gravity-force', `${fmt(state.mass*state.gravity,3)} N`);
    setText('#hw-extension',`${attached ? fmt(state.extension,3) : '—'} m`);
    setText('#hw-spring-force',`${attached ? fmt(stiffness()*state.extension,3) : '—'} N`);
    setText('#hw-velocity',`${fmt(state.velocity,3)} m/s`);
    setText('#hw-motion-badge',!attached?'Chưa có quả cân':state.dragging?'Đang kéo':stable()?'Cân bằng':state.playing?'Đang dao động':'Đang tạm dừng');
    setText('#hw-stage-status', !attached ? 'Chọn một quả cân để bắt đầu' : `k = ${fmt(stiffness(),0)} N/m, g = ${fmt(state.gravity,2)} m/s²`);
    const visible = state.vectors && attached;
    by(root,'#hw-force-down').style.display = visible?'':'none';
    by(root,'#hw-force-up').style.display = visible?'':'none';
    if(visible) {
      const down = Math.min(100, 14+Math.abs(state.mass*state.gravity)*7);
      const up = Math.min(100, 14+Math.abs(stiffness()*state.extension)*7);
      by(root,'#hw-g-arrow').setAttribute('d',`M360 ${y+8} v${down} m-7 -11 l7 11 7 -11`);
      by(root,'#hw-k-arrow').setAttribute('d',`M236 ${y-22} v${state.extension >= 0 ? -up : up} m-7 ${state.extension >= 0 ? 11 : -11} l7 ${state.extension >= 0 ? -11 : 11} 7 ${state.extension >= 0 ? 11 : -11}`);
      by(root,'#hw-g-label').setAttribute('y',Math.min(490,y+down+8));
      by(root,'#hw-k-label').setAttribute('y',Math.max(24,y-up-12));
    }
    by(root, '#record-measurement').disabled = !stable();
  }
  function renderNotebook() {
    by(root, '#hw-sheet-points').innerHTML = state.rows.filter(r => r.springId === state.springId && r.extension <= 1 && r.force <= 10).map(r => `<circle cx="${sheetX(r.extension)}" cy="${sheetY(r.force)}" r="4.5"/>`).join('');
    const graph = graphMarkup(state.rows, state.springId);
    by(root,'#hooke-graph').innerHTML = graph.svg;
    setText('#graph-summary', graph.description);
    setText('#hw-count', `${state.rows.length} phép đo`);
    by(root,'#hooke-table-body').innerHTML = state.rows.length ? state.rows.map((r,i)=>{
      const gauge = getEquipment(r.forceGaugeId), ruler = getEquipment(r.rulerId);
      const uncertainty = hookeStiffnessUncertainty(r.force, r.extension, gauge.resolution/2, ruler.resolution/2).uncertainty;
      return `<tr><td>${i+1}</td><td>${r.springId ? SPRING(r.springId).label : 'Dữ liệu cũ'}</td><td>${fmt(r.mass,2)}</td><td>${fmt(r.force)}</td><td>${fmt(r.extension,4)}</td><td>${fmt(r.springConstant,2)}</td><td>± ${fmt(uncertainty,2)}</td></tr>`;
    }).join('') : '<tr><td colspan="7" class="hw-empty-data">Chưa có phép đo. Hãy treo quả cân và ghi kết quả khi lò xo đứng yên.</td></tr>';
    by(root,'#csv-export').disabled = !state.rows.length;
    by(root,'#clear-results').disabled = !state.rows.length;
  }
  function syncConfig() {
    for (const [id, field] of [['#spring-select','springId'], ['#gravity-select','gravity'], ['#ruler-select','rulerId'], ['#force-sensor-select','forceGaugeId'], ['#force-zero-offset','forceSteps'], ['#ruler-zero-offset','rulerSteps']]) by(root,id).value=String(state[field]);
    by(root,'#calibration-compensate').checked=state.compensated;
    renderCalibrationStatus();
  }
  function settle() { if(state.mass) { stopMotion(); state.extension=equilibrium(); } renderScene(); }
  function tick(timestamp) {
    if (abort.signal.aborted) return;
    const dt = lastTick ? Math.min((timestamp - lastTick)/1000,.05) : 0;
    lastTick = timestamp;
    if (!root.hidden && !document.hidden && state.playing && state.motion && !state.dragging) {
      state.elapsed += dt;
      const sample = sampleDampedSpring(state.motion,state.elapsed);
      state.extension=sample.extension; state.velocity=sample.velocity;
      if (Math.abs(state.extension - equilibrium()) < .001 && Math.abs(state.velocity) < .006) settle();
      renderScene();
    }
    rafId = requestAnimationFrame(tick);
  }
  function addMass(amount) {
    if (state.mass+amount > HOOKE_STAGE.maxMass + 1e-8) { setText('#equipment-status','Giới hạn khay treo là 1 kg. Hãy tháo bớt quả cân để thử lại.'); return; }
    const before = state.extension;
    state.mass = Math.round((state.mass + amount)*100)/100;
    startMotion(before);
    setText('#equipment-status',`Đã treo thêm ${fmt(amount,2)} kg. Quan sát lò xo dao động, rồi đưa về cân bằng để ghi số đo.`);
    renderScene(); persist();
  }
  function stagePoint(clientX, clientY) {
    const matrix = svg.getScreenCTM();
    if (!matrix) return null;
    return new DOMPoint(clientX,clientY).matrixTransform(matrix.inverse());
  }
  listen(svg,'pointerdown',event=>{
    if (!event.target.closest('[data-hooke-weight]') || !state.mass || (event.pointerType==='mouse' && event.button!==0)) return;
    event.preventDefault();
    dragPointer=event.pointerId; state.dragging=true; stopMotion();
    dragLastTime=event.timeStamp;dragLastX=state.extension;dragVelocity=0;
    svg.setPointerCapture?.(event.pointerId); renderScene();
  });
  listen(svg,'pointermove',event=>{
    if(event.pointerId!==dragPointer) return;
    const point=stagePoint(event.clientX,event.clientY); if(!point)return;
    const x=Math.min(1.7,Math.max(-.1,extensionFromStageY(point.y)));
    const dt=(event.timeStamp-dragLastTime)/1000;
    if(dt>.005) dragVelocity=Math.max(-.6,Math.min(.6,(x-dragLastX)/dt));
    dragLastTime=event.timeStamp;dragLastX=x;
    state.extension=x;state.velocity=dragVelocity;renderScene();
  });
  const stopDrag=event=>{
    if(event.pointerId!==dragPointer)return;
    dragPointer=null;state.dragging=false;startMotion(state.extension,dragVelocity);renderScene();
    setText('#equipment-status','Bạn đã thả quả cân. Quan sát lực và vị trí thay đổi, chờ lò xo đứng yên trước khi đo.');
  };
  listen(svg,'pointerup',stopDrag);listen(svg,'pointercancel',stopDrag);
  listen(weight,'keydown',event=>{
    if(!['ArrowUp','ArrowDown','Home','End'].includes(event.key)||!state.mass)return;
    event.preventDefault();
    let x=state.extension;
    if(event.key==='ArrowUp')x-=.05;else if(event.key==='ArrowDown')x+=.05;
    else x=event.key==='Home' ? -.1 : 1.6;
    state.extension=Math.max(-.1,Math.min(1.6,x)); stopMotion();renderScene();
    setText('#equipment-status','Đã thay đổi độ dãn bằng bàn phím. Nhấn Enter để thả vật.');
  });
  listen(weight,'keyup',event=>{
    if(event.key==='Enter'||event.key===' ') {event.preventDefault();startMotion(state.extension);renderScene();}
  });
  function clearGhost(){ghost?.remove();ghost=null;}
  root.querySelectorAll('[data-add-mass]').forEach(button=>{
    const amount=Number(button.dataset.addMass);
    let start=null;
    listen(button,'pointerdown',event=>{
      if(event.pointerType==='mouse' && event.button!==0)return;
      start={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
      button.setPointerCapture?.(event.pointerId);
    });
    listen(button,'pointermove',event=>{
      if(start?.id!==event.pointerId)return;
      if(Math.hypot(event.clientX-start.x,event.clientY-start.y)>8){
        start.moved=true;
        if(!ghost){ghost=document.createElement('div');ghost.className='hw-drag-ghost';ghost.textContent=`${fmt(amount,2)} kg`;document.body.appendChild(ghost);}
        ghost.style.transform=`translate(${event.clientX+12}px,${event.clientY-15}px)`;
      }
    });
    listen(button,'pointerup',event=>{
      if(start?.id!==event.pointerId)return;
      const wasDragging=start.moved;start=null;clearGhost();
      if(wasDragging){
        suppressClick=true;
        setTimeout(()=>{suppressClick=false;},0);
        const p=stagePoint(event.clientX,event.clientY);
        if(p && p.x>175 && p.x<420 && p.y>90 && p.y<475)addMass(amount);
        else setText('#equipment-status','Thả quả cân gần lò xo trong vùng thí nghiệm, hoặc nhấn vào quả cân để thêm.');
      }
    });
    listen(button,'pointercancel',()=>{start=null;clearGhost();});
    listen(button,'click',()=>{if(suppressClick){suppressClick=false;return;}addMass(amount);});
  });
  listen(by(root,'#hw-detach'),'click',()=>{state.mass=0;state.extension=0;stopMotion();renderScene();persist();setText('#equipment-status','Đã tháo tất cả quả cân. Chọn quả cân từ khay để treo lên lò xo.');});
  listen(by(root,'#hw-play'),'click',()=>{state.playing=!state.playing;lastTick=0;setText('#hw-play',state.playing?'Tạm dừng':'Tiếp tục');renderScene();});
  listen(by(root,'#hw-equilibrate'),'click',()=>{settle();setText('#equipment-status','Vật đã về trạng thái cân bằng; có thể đo và ghi kết quả.');});
  listen(by(root,'#hw-vectors'),'change',event=>{state.vectors=event.target.checked;renderScene();});
  for(const [id,key] of [['#spring-select','springId'], ['#gravity-select','gravity'], ['#ruler-select','rulerId'], ['#force-sensor-select','forceGaugeId'], ['#force-zero-offset','forceSteps'], ['#ruler-zero-offset','rulerSteps']]) {
    listen(by(root,id),'change',event=>{
      const before=state.extension;
      state[key] = ['gravity','forceSteps','rulerSteps'].includes(key) ? Number(event.target.value) : event.target.value;
      if(key==='springId'||key==='gravity'){if(state.mass)startMotion(before);renderNotebook();}
      setText('#equipment-status','Đã cập nhật thiết bị. Đợi lò xo về cân bằng trước khi ghi phép đo.');
      renderCalibrationStatus();
      renderScene();persist();
    });
  }
  listen(by(root,'#calibration-compensate'),'change',event=>{state.compensated=event.target.checked;renderCalibrationStatus();persist();});
  listen(by(root,'#hw-reset'),'click',()=>{
    Object.assign(state,{springId:defaultSettings.springId,mass:defaultSettings.mass,gravity:defaultSettings.gravity,rulerId:defaultSettings.rulerId,forceGaugeId:defaultSettings.forceGaugeId,forceSteps:0,rulerSteps:0,compensated:true,playing:true});
    settle();syncConfig();persist();renderNotebook();setText('#hw-play','Tạm dừng');setText('#equipment-status','Đã đặt lại điều kiện ban đầu. Các số liệu đã ghi được giữ lại.');
  });
  listen(by(root,'#record-measurement'),'click',()=>{
    if(!stable()){setText('#equipment-status','Chờ lò xo đứng yên hoặc nhấn “Về cân bằng” để đo chính xác.');return;}
    try {
      const forceReading=calibrateReading(state.forceGaugeId,state.mass*state.gravity,state.forceSteps,state.compensated);
      const extensionReading=calibrateReading(state.rulerId,equilibrium(),state.rulerSteps,state.compensated);
      if(forceReading.value<=0||extensionReading.value<=0)throw new Error('Số đo sau hiệu chuẩn phải dương.');
      const row={mass:state.mass,force:forceReading.value,extension:extensionReading.value,springConstant:forceReading.value/extensionReading.value,springId:state.springId,rulerId:state.rulerId,forceGaugeId:state.forceGaugeId};
      state.rows.push(row);state.rows=state.rows.slice(-100);
      renderNotebook();renderScene();persist();
      setText('#equipment-status',`${state.compensated ? '' : 'Chưa bù điểm 0. '}Đã ghi lần ${state.rows.length}: F = ${fmt(row.force)} ± ${fmt(forceReading.bound,4)} N; Δℓ = ${fmt(row.extension,4)} ± ${fmt(extensionReading.bound,5)} m.`);
    } catch(error) {setText('#equipment-status',`Chưa thể đo: ${error.message}`);}
  });
  listen(by(root,'#clear-results'),'click',()=>{state.rows=[];renderNotebook();renderScene();persist();setText('#equipment-status','Đã xóa các phép đo Hooke; không ảnh hưởng thí nghiệm mạch điện và những mục khác.');});
  listen(by(root,'#csv-export'),'click',()=>{
    const blob=new Blob(['\uFEFF'+toCsv(state.rows)],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='physicslab-hooke.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  syncConfig();renderScene();renderNotebook();
  // Narrow screens scroll the 650 px bench: open it on the spring and ruler (x ≈ 400–560 of 800), which step 3 asks to read.
  requestAnimationFrame(()=>{const scene=root.querySelector('.hw-scene');if(!abort.signal.aborted&&scene&&scene.scrollWidth>scene.clientWidth)scene.scrollLeft=Math.max(0,560*scene.scrollWidth/800-scene.clientWidth+16);});
  rafId=requestAnimationFrame(tick);
  const press = selector => () => by(root, selector).click();
  const stage3d = offerStage({ id: 'lab/hooke-law', flat: by(root, '.hw-scene'), source: {
    timed: true, control: () => null, play: press('#hw-play'), rewind: press('#hw-equilibrate'), seek() {},
    read: () => ({ p: { mass: state.mass, gravity: state.gravity, stiffness: stiffness() }, t: state.elapsed, m: null, playing: state.playing && !!state.motion, rate: 1, extra: { extension: state.extension } }),
    set(key, value) {
      if (!state.mass) return;
      if (key === 'extension') { state.dragging = true; stopMotion(); state.extension = value; }
      else { state.dragging = false; startMotion(state.extension); setText('#equipment-status', 'Bạn đã thả quả cân. Chờ lò xo đứng yên trước khi đo.'); }
      renderScene();
    },
    choices: [['Thêm 100 g', press('[data-add-mass="0.1"]')], ['Tháo hết', press('#hw-detach')], ['Đổi lò xo', () => { const list = by(root, '#spring-select'); list.selectedIndex = (list.selectedIndex + 1) % list.options.length; list.dispatchEvent(new Event('change', { bubbles: true })); }]]
  } });
  return ()=>{stage3d.dispose();abort.abort();cancelAnimationFrame(rafId);clearGhost();persist();};
}
