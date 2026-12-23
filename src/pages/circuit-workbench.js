import '../styles/circuit-workbench.css';
import { BENCH_PARTS, makeBenchPreset, sanitizeBench, solveBench } from '../core/circuit-workbench.js';
import { apparatusMarkup } from '../engines/apparatus.js';
import { computeBulbVisual, computeWireFlowMarkers, portPoint as portOf, wireRoutePoints } from '../simulations/electricity/circuit-visuals.js';
import { holdTouchOnHandles } from '../core/svg-touch-target.js';

import { CIRCUIT_SAMPLES_KEY as STORAGE } from '../core/notebook-report.js';
const STEP = 10;
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const fmt = (n, digits = 2) => Number.isFinite(n) ? (Math.abs(n) < 0.00001 ? '0' : Number(n.toFixed(digits)).toLocaleString('vi-VN')) : '—';
const snap = n => Math.round(n / STEP) * STEP;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
/** Wire path with rounded bends, like a stiff plug-in lead; the diagram keeps square corners. */
function route(bench, wire, radius = 0) {
  const points = wireRoutePoints(bench, wire).filter((p, i, all) => !i || Math.hypot(p.x - all[i - 1].x, p.y - all[i - 1].y) > 0.5);
  if (points.length < 2) return '';
  const at = p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  let d = `M ${at(points[0])}`;
  for (let i = 1; i < points.length; i++) {
    const p = points[i], next = points[i + 1];
    const before = Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y), after = next ? Math.hypot(next.x - p.x, next.y - p.y) : 0;
    const r = next ? Math.min(radius, before / 2, after / 2) : 0;
    if (r < 1) { d += ` L ${at(p)}`; continue; }
    const toward = (q, len) => ({ x: p.x + (q.x - p.x) * r / len, y: p.y + (q.y - p.y) * r / len });
    d += ` L ${at(toward(points[i - 1], before))} Q ${at(p)} ${at(toward(next, after))}`;
  }
  return d;
}
/** School convention for lead colours: red from the + pole of a source, black from its − pole. */
function leadColour(bench, wire) {
  const pole = side => [wire.a, wire.b].some(port => port.endsWith(`:${side}`) && bench.components.find(p => p.id === port.split(':')[0])?.type === 'battery');
  return pole('a') ? 'is-plus' : pole('b') ? 'is-minus' : '';
}

const idSafe = name => `cwb-${name}`;
/** Standard circuit-diagram symbols, as in the textbook. */
function schematic(part) {
  const straight = '<path d="M-50 0H-28 M28 0H50"/>';
  const meter = letter => `${straight}<circle r="28" class="cwb-device"/><text text-anchor="middle" y="10" class="cwb-letter" transform="rotate(${-part.rotation})">${letter}</text>`;
  return `<g class="cwb-symbol">${{
    battery: '<path d="M-50 0H-7 M7 0H50 M-7 -24V24"/><path d="M7 -12V12" stroke-width="8"/><text x="-22" y="-12" text-anchor="middle" class="cwb-pole">+</text><text x="24" y="-12" text-anchor="middle" class="cwb-pole">−</text>',
    bulb: `${straight}<circle r="28" class="cwb-device cwb-bulb"/><path d="M-20 -20L20 20M20 -20L-20 20"/>`,
    resistor: `<path d="M-50 0H-32 M32 0H50"/><rect x="-32" y="-13" width="64" height="26" class="cwb-device"/>`,
    switch: `<path d="M-50 0H-22 M22 0H50 M-22 0L${part.closed ? '22 0' : '18 -24'}"/><circle cx="-22" r="4" class="cwb-dot"/><circle cx="22" r="4" class="cwb-dot"/>`,
    ammeter: meter('A'), voltmeter: meter('V')
  }[part.type]}</g>`;
}
/** Plug-in modules: the plate with its two sockets turns with the part, lamps, switches and meters on it stay upright. */
const plate = `<rect x="-61" y="-38" width="126" height="84" rx="5" class="cwb-plate-shadow"/>${apparatusMarkup('module-plate', 0, 0)}<path d="M-42 0H42" class="cwb-trace"/>`;
function photograph(part, solved) {
  return plate + instrument(part, solved);
}
function instrument(part, solved) {
  const upright = image => `<g transform="rotate(${-part.rotation})">${image}</g>`;
  if (part.type === 'battery') return apparatusMarkup('battery', 0, 0, { scaleX: -0.64, scaleY: 0.72 });
  if (part.type === 'resistor') return apparatusMarkup('resistor', 0, 0, { scale: 0.64 });
  if (part.type === 'switch') return upright(apparatusMarkup(part.closed ? 'switch-closed' : 'switch-open', 0, 0, { scale: 0.64 }));
  if (part.type === 'bulb') {
    const { lit, level } = computeBulbVisual(solved.powers[part.id] || 0), size = { scale: 0.92 };
    return `<g transform="rotate(${-part.rotation})">${lit ? `<circle cy="-16" r="${(46 + level * 70).toFixed(0)}" fill="url(#cwb-light)" opacity="${(0.35 + level * 0.65).toFixed(2)}"/>` : ''}${apparatusMarkup('bulb-off', 0, 4, size)}${lit ? apparatusMarkup('bulb-on', 0, 4, { ...size, attrs: `opacity="${(0.3 + level * 0.7).toFixed(2)}"` }) : ''}</g>`;
  }
  const amp = part.type === 'ammeter', value = Math.abs((amp ? solved.currents : solved.voltages)[part.id] || 0);
  const range = (amp ? [0.01, 0.1, 1, 3, 10, 30] : [1, 3, 10, 30, 100]).find(limit => value <= limit) || value;
  const ticks = Array.from({ length: 11 }, (_, i) => { const u = (-60 + i * 12) * Math.PI / 180, r = i % 5 ? 25 : 22; return `M${(r * Math.sin(u)).toFixed(1)} ${(10 - r * Math.cos(u)).toFixed(1)}L${(30 * Math.sin(u)).toFixed(1)} ${(10 - 30 * Math.cos(u)).toFixed(1)}`; }).join('');
  return upright(`<g transform="scale(.84)">${apparatusMarkup('panel-meter', 0, 0, { scale: 0.92 })}<path d="${ticks}" stroke="#26302e" stroke-width="1.2"/><path d="M0 10V-18" stroke="#d5381a" stroke-width="2.2" stroke-linecap="round" transform="rotate(${(-60 + 120 * value / range).toFixed(1)} 0 10)"/><circle cy="10" r="3" fill="#26302e"/><text y="31" text-anchor="middle" font-size="15" class="cwb-face">${amp ? 'A' : 'V'}</text></g>`);
}
function symbol(part, solved, diagram, plugs = {}) {
  const curr = Math.abs(solved.currents[part.id] || 0), vertical = part.rotation === 90, bulb = part.type === 'bulb';
  const annotation = part.type === 'battery' ? `${fmt(part.value, 1)} V`
    : part.type === 'resistor' || bulb ? `${fmt(part.value, 1)} Ω`
      : part.type === 'switch' ? (part.closed ? 'Đã đóng' : 'Đang mở')
        : part.type === 'ammeter' ? `${fmt(curr * 1000, 2)} mA`
          : `${fmt(Math.abs(solved.voltages[part.id]), 2)} V`;
  const x = vertical ? -70 : 0, anchor = vertical ? 'end' : 'middle';
  const port = i => { const cx = i ? 50 : -50; return `<circle class="cwb-port-hit" data-terminal="${esc(part.id)}:${i ? 'b' : 'a'}" cx="${cx}" cy="0" r="24" tabindex="0" role="button" aria-label="Cực ${i ? 2 : 1} của ${BENCH_PARTS[part.type].label}"/><circle class="cwb-port ${plugs[`${part.id}:${i ? 'b' : 'a'}`] ?? 'is-free'}" cx="${cx}" cy="0" r="${diagram ? 5 : 7}" pointer-events="none"/>`; };
  return `<g class="cwb-part" data-id="${esc(part.id)}" transform="translate(${part.x},${part.y})">
    <g transform="rotate(${part.rotation})">${diagram ? schematic(part) : photograph(part, solved)}<rect data-move-part="${esc(part.id)}" x="-31" y="-34" width="62" height="68" rx="4" fill="transparent" stroke="none" tabindex="0" role="button" class="cwb-part-hit" aria-label="${BENCH_PARTS[part.type].label} ${annotation}. Enter: chọn để xem số đo${part.type === 'switch' ? ', Space: đóng/mở' : ''}, Delete: xóa"/>${port(0)}${port(1)}</g>
    <text x="${x}" y="${vertical ? -6 : -58}" text-anchor="${anchor}" class="cwb-part-name">${BENCH_PARTS[part.type].label}</text><text x="${x}" y="${vertical ? 18 : 60}" text-anchor="${anchor}" class="cwb-part-number">${annotation}</text>${bulb && curr > 1e-6 ? `<text x="${x}" y="${vertical ? 42 : 83}" text-anchor="${anchor}" class="cwb-part-power"><tspan class="cwb-quantity">P</tspan> = ${fmt(solved.powers[part.id], 2)} W</text>` : ''}</g>`;
}

/** The same circuit in the other notation, read-only: students compare the real modules with the textbook symbols. */
function twin(bench, solved, diagram) {
  if (!bench.components.length) return '';
  const xs = bench.components.map(p => p.x), ys = bench.components.map(p => p.y);
  const box = [Math.min(...xs) - 95, Math.min(...ys) - 85, Math.max(...xs) - Math.min(...xs) + 190, Math.max(...ys) - Math.min(...ys) + 170];
  return `<svg viewBox="${box.join(' ')}" class="cwb-ink" data-view="${diagram ? 'diagram' : 'photo'}" aria-hidden="true">${bench.wires.map(w => `<path d="${route(bench, w, diagram ? 0 : 16)}" class="cwb-wire-body ${leadColour(bench, w)}"/>`).join('')}${bench.components.map(p => `<g transform="translate(${p.x},${p.y}) rotate(${p.rotation})">${diagram ? schematic(p) : photograph(p, solved)}</g>`).join('')}</svg>`;
}

/** Mount an independent workbench without destroying existing lab sessions. */
export function mountCircuitWorkbench(host, options = {}) {
  if (!host) return () => {};
  let store = null;
  try { store = JSON.parse(localStorage.getItem(STORAGE) || 'null'); } catch { /* unavailable */ }
  let bench = sanitizeBench(store?.bench || makeBenchPreset());
  let samples = Array.isArray(store?.samples) ? store.samples.filter(row => Number.isFinite(row?.current) && Number.isFinite(row?.voltage)).slice(-30) : [];
  let selected = null, pending = null, play = true, counter = 1, gesture = null;
  const controller = new AbortController();
  const signal = controller.signal;
  const toolImage = key => ({ battery: 'battery', bulb: 'bulb-off', resistor: 'resistor', switch: 'switch-open' })[key] || 'panel-meter';
  host.innerHTML = `<section class="cwb" aria-label="Bàn lắp mạch điện tương tác">
    <header class="cwb-heading"><div><h2>Lắp mạch điện</h2><p>Kéo linh kiện vào bàn, chạm hai đầu nối để nối dây. Mạch kín thì đèn sáng.</p></div>
    <div class="cwb-templates" role="group" aria-label="Bài thực hành mẫu"><button type="button" id="cwb-preset-series" data-preset="series" aria-pressed="true">Mạch nối tiếp</button><button type="button" id="cwb-preset-parallel" data-preset="parallel" aria-pressed="false">Mạch song song</button><button type="button" id="cwb-preset-empty" data-preset="empty" aria-pressed="false">Bàn trống</button></div></header>
    <div class="cwb-layout">
      <div class="cwb-main">
        <div class="cwb-toolbox" role="group" aria-label="Khay dụng cụ">
          ${Object.entries(BENCH_PARTS).map(([key, item]) => `<button type="button" data-add-part="${key}" draggable="true" class="cwb-tool"><span class="cwb-tool-icon"><img src="/kit/${toolImage(key)}.webp" alt="" draggable="false">${key.endsWith('meter') ? `<b>${key === 'ammeter' ? 'A' : 'V'}</b>` : ''}</span><span>${item.label}</span></button>`).join('')}
        </div>
        <div class="cwb-stage-shell"><svg id="cwb-stage" class="cwb-ink" viewBox="0 0 1000 560" role="group" aria-label="Bàn thực hành. Di chuyển linh kiện bằng chuột; chạm hai đầu tròn để nối dây; Tab để chọn đầu nối bằng bàn phím." tabindex="0"><defs><radialGradient id="cwb-light"><stop offset="0" stop-color="#ffe9a6"/><stop offset=".35" stop-color="#ffd978" stop-opacity=".55"/><stop offset="1" stop-color="#ffd978" stop-opacity="0"/></radialGradient></defs><rect width="1000" height="560" fill="transparent" data-stage-bg/><g id="cwb-wire-layer"></g><g id="cwb-part-layer"></g><g id="cwb-hint-layer"></g></svg>
          <div class="cwb-stage-tooltip" id="cwb-connect-tip"></div></div>
        <div class="cwb-stage-head"><div class="cwb-view" role="group" aria-label="Cách vẽ mạch"><button type="button" data-view="photo">Vật thật</button><button type="button" data-view="diagram">Sơ đồ mạch</button></div><div><button type="button" data-play>Dừng hiệu ứng</button><button type="button" data-clear-wires>Xóa dây</button><button type="button" data-fit>Đặt lại mẫu</button><button type="button" data-zoom aria-pressed="false" class="cwb-zoom">Xem toàn bàn</button></div></div>
        <div class="cwb-status" id="cwb-status" role="status" aria-live="polite"></div>
      </div>
      <aside class="cwb-side">
        <figure class="cwb-twin"><figcaption></figcaption><div></div></figure>
        <div class="cwb-meter-strip"><div><small>Dòng điện từ nguồn</small><strong id="cwb-current">0,00 <em>A</em></strong></div><div><small>Công suất nguồn cấp</small><strong id="cwb-power">0,00 <em>W</em></strong></div><div><small>Số linh kiện</small><strong id="cwb-count">0</strong></div></div>
        <section class="cwb-inspector"><h3>Linh kiện đang chọn</h3><div id="cwb-inspector-body"></div></section>
        <section class="cwb-challenge"><h3>Thử và quan sát</h3><ol><li>Ngắt công tắc: đèn thay đổi thế nào?</li><li>Lắp hai đèn song song: dòng từ nguồn có tăng không?</li><li>Mắc ampe kế nối tiếp, vôn kế song song với đèn.</li></ol><details><summary>Tại sao bóng đèn sáng?</summary><p>Dòng điện chạy qua điện trở của dây tóc và biến điện năng thành nhiệt, ánh sáng. Trong mô hình DC, công suất bóng đèn 𝒫 = I²R. Hiệu ứng sáng chỉ minh họa định tính.</p></details></section>
        <button type="button" data-record class="button primary">Ghi phép đo</button>
      </aside>
    </div>
    <p class="cwb-flow-legend"><span class="cwb-flow-key" aria-hidden="true"></span>Mũi tên trên dây: chiều <b>dòng điện quy ước</b>, từ cực + qua mạch ngoài về cực −. Electron chuyển động ngược chiều này. Tốc độ mũi tên và độ sáng chỉ mang tính định tính.</p>
    <section class="cwb-record"><div class="cwb-record-head"><div><h3>Bảng số đo</h3><p>Dòng điện, điện áp và công suất của mạch bạn tự lắp.</p></div><div class="cwb-record-actions"><button type="button" data-export class="button">Xuất CSV</button><button type="button" data-clear-record class="button ghost">Xóa bảng</button></div></div><div class="cwb-scroll" tabindex="0" role="region" aria-label="Bảng số đo mạch điện, cuộn ngang để xem"><table><thead><tr><th>STT</th><th>Thời điểm</th><th>Trạng thái</th><th>U nguồn (V)</th><th>I nguồn (A)</th><th>𝒫 nguồn (W)</th></tr></thead><tbody id="cwb-record-body"></tbody></table></div></section>
    <p class="cwb-disclaimer">Mô hình mạch một chiều theo định luật Ohm và Kirchhoff; dây dẫn và công tắc đóng là lí tưởng. Ampe kế có điện trở trong 0,02 Ω, vôn kế 10 MΩ. Không mô phỏng quá dòng, nhiệt độ thực, điện trở dây hoặc đặc tuyến phi tuyến của bóng đèn.</p>
  </section>`;
  let diagram = false;
  const $ = selector => host.querySelector(selector);
  const stage = $('#cwb-stage');
  const persist = () => { try { localStorage.setItem(STORAGE, JSON.stringify({ bench, samples })); } catch { /* quota/privacy */ } };
  const issueId = prefix => { let id; do { id = `${prefix}${counter++}`; } while (bench.components.some(p => p.id === id) || bench.wires.some(w => w.id === id)); return id; };
  const result = () => solveBench(bench);
  function renderSamples() {
    $('#cwb-record-body').innerHTML = samples.length ? samples.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s.time)}</td><td>${esc(s.status)}</td><td>${fmt(s.voltage, 2)}</td><td>${fmt(s.current, 4)}</td><td>${fmt(s.power, 2)}</td></tr>`).join('') : '<tr><td colspan="6">Chưa ghi phép đo. Đóng công tắc rồi ghi lần đầu.</td></tr>';
    $('[data-export]').disabled = $('[data-clear-record]').disabled = !samples.length;
    options.onSamples?.(structuredClone(samples));
  }
  function renderInspector(solved) {
    const body = $('#cwb-inspector-body');
    if (!selected) { body.innerHTML = '<p>Chạm một linh kiện để đọc số đo và đổi giá trị, hoặc chạm một dây để tháo.</p>'; return; }
    if (selected.startsWith('wire:')) {
      const item = bench.wires.find(w => `wire:${w.id}` === selected);
      if (!item) { selected = null; renderInspector(solved); return; }
      body.innerHTML = `<h4>Dây nối</h4><p>Đang nối ${esc(portName(item.a))} với ${esc(portName(item.b))}.</p><button class="button secondary cwb-danger" data-remove="${esc(item.id)}">Tháo dây này</button>`;
      return;
    }
    const part = bench.components.find(p => p.id === selected);
    if (!part) { selected = null; renderInspector(solved); return; }
    const meta = BENCH_PARTS[part.type];
    const changeable = meta.min !== undefined;
    const current = solved.currents[part.id] || 0;
    const voltage = solved.voltages[part.id] || 0;
    body.innerHTML = `<h4>${meta.label}</h4>
      ${part.type === 'switch' ? `<button type="button" class="button primary cwb-wide" data-toggle>${part.closed ? 'Ngắt công tắc' : 'Đóng công tắc'}</button>` : ''}
      ${changeable ? `<label class="cwb-value-field"><span>${part.type === 'battery' ? 'Điện áp nguồn' : 'Giá trị điện trở'}</span><span><input type="number" id="cwb-value" min="${meta.min}" max="${meta.max}" step="${part.type === 'battery' ? .5 : 1}" value="${part.value}"><b>${meta.unit}</b></span></label>` : ''}
      <div class="cwb-part-readings"><div><small>Điện áp</small><strong>${fmt(Math.abs(voltage), 3)} V</strong></div><div><small>Dòng điện</small><strong>${fmt(Math.abs(current), 4)} A</strong></div>${part.type === 'bulb' || part.type === 'resistor' ? `<div><small>Công suất</small><strong>${fmt(solved.powers[part.id], 3)} W</strong></div>` : ''}</div>
      <div class="cwb-inspector-buttons"><button class="button secondary" data-rotate>Xoay 90°</button><button class="button ghost cwb-danger" data-remove="${esc(part.id)}">Bỏ linh kiện</button></div>
      `;
  }
  function renderStage(solved) {
    const wireLayer = $('#cwb-wire-layer');
    const partLayer = $('#cwb-part-layer'), moving = play && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    stage.dataset.view = diagram ? 'diagram' : 'photo';
    host.querySelectorAll('button[data-view]').forEach(button => button.setAttribute('aria-pressed', String((button.dataset.view === 'diagram') === diagram)));
    wireLayer.innerHTML = bench.wires.map(w => {
      const path = route(bench, w, diagram ? 0 : 16), colour = leadColour(bench, w); const c = solved.wireCurrents[w.id] || 0;
      const isActive = solved.status === 'running' && Math.abs(c) > 1e-6;
      const duration = clamp(3 / Math.sqrt(Math.abs(c) + .05), 1.2, 5.5);
      const reversed = c < 0;
      return `<g data-wire="${esc(w.id)}" tabindex="0" role="button" aria-label="Dây nối ${esc(portName(w.a))} với ${esc(portName(w.b))}. Enter: chọn, Delete: xóa" class="cwb-wire ${selected === `wire:${w.id}` ? 'is-selected' : ''}"><path d="${path}" class="cwb-wire-hit"/><path d="${path}" class="cwb-wire-shadow"/><path id="${idSafe(w.id)}" d="${path}" class="cwb-wire-body ${colour}"/><path d="${path}" class="cwb-wire-shine"/>
        ${isActive && moving ? [0, .4, .8].map(offset => `<path d="M8 0L-7 -7.5L-3 0L-7 7.5Z" class="cwb-electron cwb-current-marker"><animateMotion dur="${duration.toFixed(2)}s" begin="-${(offset * duration).toFixed(2)}s" repeatCount="indefinite" rotate="auto" keyPoints="${reversed ? '1;0' : '0;1'}" keyTimes="0;1" calcMode="linear"><mpath href="#${idSafe(w.id)}"/></animateMotion></path>`).join('') : ''}</g>`;
    }).join('');
    // Paused or reduced motion: the direction of the current stays readable as still arrows.
    if (!moving) wireLayer.insertAdjacentHTML('beforeend', computeWireFlowMarkers(bench, solved).map(m => `<path d="M8 0L-7 -7.5L-3 0L-7 7.5Z" class="cwb-electron" transform="translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) rotate(${m.angleDeg.toFixed(1)})"/>`).join(''));
    const plugs = Object.fromEntries(bench.wires.flatMap(w => [w.a, w.b].map(port => [port, leadColour(bench, w)])));
    partLayer.innerHTML = bench.components.map(p => `<g class="${selected === p.id ? 'is-selected' : ''}">${symbol(p, solved, diagram, plugs)}</g>`).join('');
    $('.cwb-twin').hidden = !bench.components.length;
    $('.cwb-twin figcaption').textContent = diagram ? 'Mạch này bằng vật thật' : 'Sơ đồ của mạch này';
    $('.cwb-twin div').innerHTML = twin(bench, solved, !diagram);
    const pendingTip = pending ? `Đã chọn ${esc(portName(pending))}. Chạm một đầu nối khác để nối dây. <button type="button" data-cancel-wire>Hủy</button>` : 'Chạm đầu nối tròn hoặc kéo từ đầu này sang đầu kia để nối dây.';
    $('#cwb-connect-tip').innerHTML = pendingTip;
    stage.classList.toggle('is-wiring', Boolean(pending));
    $('#cwb-hint-layer').innerHTML = pending && !gesture ? (() => { const [id, side] = pending.split(':'); const p = bench.components.find(item => item.id === id); if (!p) return ''; const xy = portOf(p, side); return `<circle cx="${xy.x}" cy="${xy.y}" r="19" class="cwb-pending-halo"/>`; })() : '';
  }
  function render() {
    const solved = result();
    renderStage(solved);
    renderInspector(solved);
    const status = $('#cwb-status');
    status.dataset.mode = solved.status;
    status.innerHTML = `<span class="cwb-state-mark" aria-hidden="true">${solved.status === 'running' ? '✓' : solved.status === 'short' || solved.status === 'conflict' ? '!' : '○'}</span><span>${esc(solved.message)}</span>`;
    $('#cwb-current').innerHTML = `${fmt(solved.totalCurrent, 3)} <em>A</em>`;
    $('#cwb-power').innerHTML = `${fmt(solved.totalPower, 2)} <em>W</em>`;
    $('#cwb-count').textContent = String(bench.components.length);
    $('[data-play]').textContent = play ? 'Dừng hiệu ứng' : 'Chạy hiệu ứng';
    options.onState?.({
      bench: structuredClone(bench), samples: structuredClone(samples), playing: play,
      measurements: { status: solved.status, message: solved.message, totalCurrent: solved.totalCurrent, totalPower: solved.totalPower,
        currents: { ...solved.currents }, voltages: { ...solved.voltages }, powers: { ...solved.powers } }
    });
  }
  function commit() { bench = sanitizeBench(bench); persist(); render(); }
  function connect(a, b) {
    pending = null;
    if (a === b || a.split(':')[0] === b.split(':')[0]) return render(); // a wire between a part's own two poles short-circuits it, never a useful connection
    const duplicate = bench.wires.find(w => [w.a, w.b].sort().join('|') === [a, b].sort().join('|'));
    if (duplicate) { selected = `wire:${duplicate.id}`; return render(); }
    if (bench.wires.length >= 96) return;
    bench.wires.push({ id: issueId('w'), a, b }); selected = `wire:${bench.wires.at(-1).id}`; commit();
  }
  function portName(port) { // "part3:a" → "cực 1 của Bóng đèn" (never show internal ids)
    const [id, side] = port.split(':'); const part = bench.components.find(p => p.id === id);
    return `cực ${side === 'a' ? '1' : '2'} của ${part ? BENCH_PARTS[part.type].label : 'linh kiện'}`;
  }
  function refocus(selector) { stage.querySelector(selector)?.focus({ preventScroll: true }); }
  function choosePort(port) {
    if (!pending) {
      pending = port; selected = null; render();
      // Keep focus after SVG regeneration so keyboard users can Tab to the second terminal.
      stage.querySelector(`[data-terminal="${port}"]`)?.focus();
    } else connect(pending, port);
  }
  function addPart(type, coords) {
    const meta = BENCH_PARTS[type]; if (!meta || bench.components.length >= 32) return;
    // Without a drop point, use the first grid cell that is clear of every placed part (no spawning on top of the battery).
    const cells = [];
    for (const gy of [225, 355, 485, 95]) for (const gx of [245, 440, 635, 830, 120]) cells.push({ x: gx, y: gy });
    // Prefer cells outside the box of the wired circuit, so a new part never looks connected to a wire it is not on.
    const wired = bench.components.filter(p => bench.wires.some(w => w.a.startsWith(`${p.id}:`) || w.b.startsWith(`${p.id}:`)));
    const box = wired.length ? { x0: Math.min(...wired.map(p => p.x)) - 80, x1: Math.max(...wired.map(p => p.x)) + 80, y0: Math.min(...wired.map(p => p.y)) - 60, y1: Math.max(...wired.map(p => p.y)) + 60 } : null;
    const clear = c => bench.components.every(p => Math.hypot(p.x - c.x, p.y - c.y) > 165);
    const outside = c => !box || c.x < box.x0 || c.x > box.x1 || c.y < box.y0 || c.y > box.y1;
    const free = cells.find(c => clear(c) && outside(c)) || cells.find(clear) || cells[bench.components.length % cells.length];
    const x = clamp(snap(coords?.x ?? free.x), 65, 930);
    const y = clamp(snap(coords?.y ?? free.y), 70, 490);
    const part = { id: issueId('part'), type, x, y, rotation: 0, value: meta.defaultValue, closed: type === 'switch' };
    bench.components.push(part); selected = part.id; pending = null; commit();
    // On a phone the board is wider than the screen: bring a part placed by the tray into view.
    const shell = stage.parentElement;
    if (!coords) shell.scrollLeft = x / 1000 * stage.clientWidth - shell.clientWidth / 2;
  }
  function coordinates(event) {
    const ctm = stage.getScreenCTM();
    if (!ctm) return { x: 500, y: 280 };
    const pos = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse());
    return { x: pos.x, y: pos.y };
  }
  function reset(name) {
    bench = makeBenchPreset(name); selected = pending = null; play = true;
    host.querySelectorAll('[data-preset]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.preset === name)));
    commit();
  }
  function targetPart(event) { return event.target.closest('[data-move-part]')?.dataset.movePart; }
  stage.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const port = event.target.closest('[data-terminal]')?.dataset.terminal;
    const part = targetPart(event);
    if (port) gesture = { mode: 'wire', pointer: event.pointerId, from: port, started: coordinates(event), moved: false };
    else if (part) {
      const item = bench.components.find(p => p.id === part);
      gesture = { mode: 'part', pointer: event.pointerId, id: part, started: coordinates(event), x: item.x, y: item.y, moved: false };
    } else return;
    event.preventDefault(); stage.setPointerCapture(event.pointerId);
  }, { signal });
  stage.addEventListener('pointermove', event => {
    if (!gesture || gesture.pointer !== event.pointerId) return;
    const xy = coordinates(event);
    const dx = xy.x - gesture.started.x, dy = xy.y - gesture.started.y;
    if (Math.hypot(dx, dy) > 8) gesture.moved = true;
    if (gesture.mode === 'part' && gesture.moved) {
      const item = bench.components.find(p => p.id === gesture.id);
      if (!item) return;
      item.x = clamp(snap(gesture.x + dx), 65, 930);
      item.y = clamp(snap(gesture.y + dy), 70, 490);
      // Repaint only SVG, to preserve the edit-field focus/selection in the inspector.
      renderStage(result());
    }
    if (gesture.mode === 'wire' && gesture.moved) {
      const [id, side] = gesture.from.split(':'); const part = bench.components.find(p => p.id === id);
      if (!part) return;
      const pos = portOf(part, side);
      $('#cwb-hint-layer').innerHTML = `<path d="M${pos.x} ${pos.y} L${xy.x.toFixed(1)} ${xy.y.toFixed(1)}" class="cwb-draft-wire"/><circle cx="${pos.x}" cy="${pos.y}" r="18" class="cwb-pending-halo"/>`;
    }
  }, { signal });
  stage.addEventListener('pointerup', event => {
    if (!gesture || gesture.pointer !== event.pointerId) return;
    const g = gesture; gesture = null;
    const under = document.elementFromPoint(event.clientX, event.clientY);
    const hitPort = under?.closest('[data-terminal]')?.dataset.terminal;
    if (g.mode === 'wire') {
      if (g.moved && hitPort && hitPort !== g.from) connect(g.from, hitPort);
      else if (pending && pending !== g.from) connect(pending, g.from);
      else { pending = g.from; selected = null; render(); }
    } else {
      selected = g.id;
      if (!g.moved) { const item = bench.components.find(p => p.id === g.id); if (item?.type === 'switch') item.closed = !item.closed; }
      commit();
    }
  }, { signal });
  stage.addEventListener('pointercancel', () => { gesture = null; render(); }, { signal });
  stage.addEventListener('keydown', event => {
    const partId = event.target.closest?.('[data-move-part]')?.dataset.movePart;
    const wireId = event.target.closest?.('[data-wire]')?.dataset.wire;
    if (partId && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      const item = bench.components.find(p => p.id === partId);
      if (event.key === ' ' && item?.type === 'switch') { item.closed = !item.closed; selected = partId; commit(); }
      else { selected = partId; pending = null; render(); }
      refocus(`[data-move-part="${partId}"]`); return;
    }
    if (wireId && event.key === 'Enter') { event.preventDefault(); selected = `wire:${wireId}`; pending = null; render(); refocus(`[data-wire="${wireId}"]`); return; }
    const port = event.target.closest('[data-terminal]')?.dataset.terminal;
    if (port && ['Enter', ' '].includes(event.key)) { event.preventDefault(); choosePort(port); }
    if (event.key === 'Escape' && pending) { pending = null; render(); }
  }, { signal });
  stage.addEventListener('click', event => {
    if (event.target.closest('[data-wire]') && !event.target.closest('[data-terminal]')) {
      selected = `wire:${event.target.closest('[data-wire]').dataset.wire}`; pending = null; render();
    }
    else if (event.target.hasAttribute('data-stage-bg')) { selected = pending = null; render(); }
  }, { signal });
  stage.addEventListener('dragover', event => { if (event.dataTransfer?.types.includes('text/physicslab-component')) event.preventDefault(); }, { signal });
  stage.addEventListener('drop', event => {
    const type = event.dataTransfer?.getData('text/physicslab-component');
    if (Object.hasOwn(BENCH_PARTS, type)) { event.preventDefault(); addPart(type, coordinates(event)); }
  }, { signal });
  host.addEventListener('dragstart', event => {
    const button = event.target.closest('[data-add-part]'); if (!button || !event.dataTransfer) return;
    event.dataTransfer.setData('text/physicslab-component', button.dataset.addPart);
    event.dataTransfer.effectAllowed = 'copy';
  }, { signal });
  host.addEventListener('click', event => {
    const add = event.target.closest('[data-add-part]'); if (add) return addPart(add.dataset.addPart);
    const preset = event.target.closest('[data-preset]'); if (preset) return reset(preset.dataset.preset);
    const view = event.target.closest('button[data-view]'); if (view) { diagram = view.dataset.view === 'diagram'; return render(); }
    if (event.target.closest('[data-play]')) { play = !play; return render(); }
    if (event.target.closest('[data-clear-wires]')) { bench.wires = []; selected = pending = null; return commit(); }
    if (event.target.closest('[data-fit]')) return reset('series');
    const zoom = event.target.closest('[data-zoom]');
    if (zoom) { // phone overview: whole board at once; editing stays possible but parts are small
      const fit = shell.classList.toggle('is-fit');
      zoom.setAttribute('aria-pressed', String(fit)); zoom.textContent = fit ? 'Phóng to để lắp' : 'Xem toàn bàn';
      if (!fit) centreBoard();
      return;
    }
    if (event.target.closest('[data-cancel-wire]')) { pending = null; return render(); }
    const remove = event.target.closest('[data-remove]');
    if (remove) {
      const id = remove.dataset.remove;
      bench.components = bench.components.filter(item => item.id !== id);
      bench.wires = bench.wires.filter(w => w.id !== id && !w.a.startsWith(`${id}:`) && !w.b.startsWith(`${id}:`));
      selected = pending = null; return commit();
    }
    if (event.target.closest('[data-toggle]')) { const item = bench.components.find(p => p.id === selected); if (item?.type === 'switch') { item.closed = !item.closed; commit(); } return; }
    if (event.target.closest('[data-rotate]')) { const item = bench.components.find(p => p.id === selected); if (item) { item.rotation = item.rotation === 90 ? 0 : 90; commit(); } return; }
    if (event.target.closest('[data-record]')) {
      const solved = result(); const source = bench.components.find(item => item.type === 'battery');
      samples.push({ time: new Date().toLocaleTimeString('vi-VN'), status: solved.status === 'running' ? 'Kín' : solved.status === 'open' ? 'Hở' : solved.status === 'short' ? 'Đoản mạch' : solved.status === 'conflict' ? 'Lỗi' : 'Chưa có nguồn',
        voltage: solved.sourceVoltage ?? (source?.value || 0), current: solved.totalCurrent, power: solved.totalPower });
      samples = samples.slice(-30); persist(); renderSamples(); options.onRecord?.(structuredClone(samples.at(-1))); return;
    }
    if (event.target.closest('[data-clear-record]')) { samples = []; persist(); renderSamples(); return; }
    if (event.target.closest('[data-export]')) {
      if (!samples.length) return;
      const csv = '\uFEFFSTT,Thời gian,Trạng thái,U nguồn (V),I nguồn (A),P nguồn (W)\r\n' + samples.map((s, i) => [i + 1, s.time, s.status, s.voltage, s.current, s.power].map(x => `"${String(x).replaceAll('"', '""')}"`).join(',')).join('\r\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = 'physicslab-lap-mach-dien.csv'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }, { signal });
  host.addEventListener('change', event => {
    if (event.target.id !== 'cwb-value') return;
    const item = bench.components.find(part => part.id === selected);
    if (!item) return;
    const meta = BENCH_PARTS[item.type]; const number = Number(event.target.value);
    if (!Number.isFinite(number) || meta.min === undefined) return render();
    item.value = clamp(number, meta.min, meta.max); commit();
  }, { signal });
  // Keyboard Delete/Backspace only removes the focused SVG item, not while typing a value.
  stage.addEventListener('keydown', event => {
    if (!['Delete', 'Backspace'].includes(event.key)) return;
    // The focused part or wire wins over an older selection, so Delete never removes something else.
    const focusedWire = event.target.closest?.('[data-wire]')?.dataset.wire;
    const target = event.target.closest?.('[data-move-part]')?.dataset.movePart || (focusedWire ? `wire:${focusedWire}` : selected);
    if (!target) return;
    event.preventDefault();
    const id = target.replace(/^wire:/, '');
    bench.components = bench.components.filter(item => item.id !== id);
    bench.wires = bench.wires.filter(w => w.id !== id && !w.a.startsWith(`${id}:`) && !w.b.startsWith(`${id}:`));
    selected = pending = null; commit(); stage.focus({ preventScroll: true }); // keep keyboard users on the bench
  }, { signal });
  // Touches that start on a part or terminal drive the bench, not the page scroll (Chromium ignores touch-action on SVG children).
  holdTouchOnHandles(stage, '[data-move-part],[data-terminal]', signal);
  const shell = host.querySelector('.cwb-stage-shell');
  function centreBoard() { if (shell.scrollWidth > shell.clientWidth) shell.scrollLeft = (shell.scrollWidth - shell.clientWidth) / 2; }
  renderSamples(); render();
  requestAnimationFrame(() => { if (!signal.aborted) centreBoard(); });
  return () => { controller.abort(); };
}
