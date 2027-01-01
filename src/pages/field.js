import './field.css';
import { createLab, SPECIES } from '../field/state.js';
import { PRESETS, CHAMBERS, SHORT, presetsOf } from '../field/presets.js';
import { mountControls, readingRows, LAYERS } from '../field/controls.js';
import { mountMissions, doneMissions } from '../field/missions.js';
import { SERIES, seriesOf, drawPlot } from '../field/plot.js';
import { TOUR, setStep } from '../field/tour.js';
import { FIELD_MISSIONS } from '../data/field-missions.js';
import { read, number, cm } from '../field/read.js';

const MODES = { discover: 'Khám phá', investigate: 'Khảo sát', present: 'Trình chiếu' };
const VIEWS = { home: 'Tổng thể', front: 'Chính diện', top: 'Từ trên', field: 'Ngược chiều B' };
const TABLE = {
  electric: [['x; y; z (cm)', r => r.p.map(x => cm(x)).join('; ')], ['E', r => read('E', r.size)], ['V', r => read('V', r.V)]],
  magnetic: [['x; y; z (cm)', r => r.p.map(x => cm(x)).join('; ')], ['Nguồn', (r, s) => s.source.type === 'magnet' ? `${number(s.source.Br, 2)} T` : read('I', s.source.I)], ['B', r => read('B', r.size)]],
  particle: [['Hạt', (r, s) => SPECIES[s.beam.species].label], ['v₀', (r, s) => read('v', s.beam.speed)], ['B', (r, s) => read('B', s.beam.B)], ['E', (r, s) => read('E', s.beam.E)], ['t', r => read('t', r.t)], ['r', r => r.orbit ? read('r', r.orbit.radius) : '–'], ['T', r => r.orbit?.period ? read('t', r.orbit.period) : '–'], ['Wđ', r => read('K', r.K)]]
};

export function mount(main, context) {
  const wanted = location.hash.replace(/^#\/?/, '').split('?')[0].split('/')[1], query = new URLSearchParams(location.hash.split('?')[1]);
  const lab = createLab(PRESETS[wanted] ? wanted : 'circle'), { state } = lab, abort = new AbortController(), on = { signal: abort.signal };
  const tabs = (items, name, label) => `<div class="field-tabs" role="group" aria-label="${label}">${Object.entries(items).map(([id, text]) => `<button type="button" data-${name}="${id}">${text}</button>`).join('')}</div>`;
  main.innerHTML = `<section class="fieldlab" data-mode="discover" aria-label="PhysicsLab Field">
    <header class="flab-head"><h1>PhysicsLab <span>Field</span></h1>${tabs(CHAMBERS, 'chamber', 'Buồng thí nghiệm')}${tabs(MODES, 'mode', 'Cách dùng')}</header>
    <div class="field-stage"><p class="field-loading" role="status">Đang dựng phòng thí nghiệm…</p>
      <dl class="field-big" hidden></dl>
      <div class="field-views" role="group" aria-label="Góc nhìn">${Object.entries(VIEWS).map(([id, text]) => `<button type="button" data-view="${id}">${text}</button>`).join('')}</div>
      <div class="field-transport" role="group" aria-label="Điều khiển lần phóng"><button type="button" class="button primary" data-do="play">Phóng</button><button type="button" class="button" data-do="step">Từng bước</button><button type="button" class="button" data-do="rewind">Về đầu</button><label class="field-rate">Tốc độ xem<select data-rate><option value="0.25">0,25×</option><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label><span class="field-slow"></span></div>
    </div>
    <nav class="field-presets" aria-label="Hiện tượng"></nav>
    <aside class="field-panel" aria-label="Điều khiển và số đo">
      <div class="field-panel-tabs" role="group" aria-label="Nội dung bảng"><button type="button" data-tab="lab" aria-pressed="true">Thí nghiệm</button><button type="button" data-tab="missions" aria-pressed="false">Nhiệm vụ <span data-count></span></button></div>
      <div data-pane="lab">
        <div class="field-about"><h2></h2><p class="field-prompt"></p><p class="field-question"></p></div>
        <div class="flab-controls"></div>
        <dl class="field-readings" aria-label="Số đo"></dl>
        <div class="field-compare" hidden><button type="button" class="button" data-do="keep">Giữ để so sánh</button><button type="button" class="button ghost" data-do="forget">Bỏ đường xám</button></div>
        <fieldset class="field-layers"><legend>Hiển thị</legend><div></div></fieldset>
        <section class="field-graph"><div class="field-graph-head"><h3>Đồ thị</h3><select aria-label="Đại lượng trên đồ thị"></select></div><canvas role="img"></canvas><p class="field-graph-note"></p></section>
        <section class="field-log"><div class="field-graph-head"><h3>Bảng số liệu</h3><span><button type="button" class="button" data-do="record">Ghi số đo</button><button type="button" class="button ghost" data-do="csv" disabled>Tải CSV</button></span></div><div class="table-scroll" tabindex="0" role="region" aria-label="Bảng số liệu đã ghi"></div></section>
        <label class="field-quality">Chất lượng hình<select data-quality><option value="auto">Tự động</option><option value="high">Cao</option><option value="medium">Vừa</option><option value="low">Nhẹ</option></select></label>
        <details class="field-model"><summary>Mô hình và giới hạn</summary><div></div></details>
      </div>
      <div data-pane="missions" hidden></div>
    </aside>
    <p class="sr-only" role="status" data-announce></p></section>`;
  const $ = s => main.querySelector(s), root = $('.fieldlab'), box = $('.field-stage'), log = { electric: [], magnetic: [], particle: [] };
  let stage = null, closed = false, plotKey = {}, lastText = 0, quality = 'auto', recorded = '', shown = '', tour = -1;
  const updateControls = mountControls($('.flab-controls'), lab), missions = mountMissions($('[data-pane="missions"]'), lab, context.progress);

  /* ── Panel ── */
  function structure() {
    const p = PRESETS[state.preset], present = state.mode === 'present';
    root.dataset.mode = state.mode; root.dataset.chamber = state.chamber;
    for (const [key, value] of [['chamber', state.chamber], ['mode', state.mode]]) root.querySelectorAll(`.flab-head [data-${key}]`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[key] === value)));
    $('.field-presets').classList.toggle('is-tour', tour >= 0);
    $('.field-presets').innerHTML = tour >= 0 ? `<p role="status"><strong>${tour + 1}/${TOUR.length}</strong> ${TOUR[tour].text}</p><button type="button" data-tour="${tour - 1}" ${tour ? '' : 'disabled'}>Trước</button><button type="button" data-tour="${tour + 1}" ${tour < TOUR.length - 1 ? '' : 'disabled'}>Tiếp</button><button type="button" data-tour="-1">Thoát</button>`
      : presetsOf(state.chamber).map(([id, x]) => `<button type="button" data-preset="${id}" aria-pressed="${id === state.preset}" title="${x.title}">${SHORT[id]}</button>`).join('') + (present ? '<button type="button" class="field-tour-start" data-tour="0">Dẫn 9 bước</button>' : '');
    $('.field-about h2').textContent = p.title; $('.field-prompt').textContent = p.prompt; $('.field-question').textContent = `Câu hỏi cho lớp: ${p.question}`;
    $('.field-layers div').innerHTML = LAYERS[state.chamber].map(([id, text]) => `<label class="field-check"><input type="checkbox" data-layer="${id}" ${state.layers[id] ? 'checked' : ''}>${text}</label>`).join('');
    $('.field-transport').hidden = $('.field-compare').hidden = state.chamber !== 'particle'; $('[data-view="field"]').hidden = state.chamber !== 'particle';
    $('.field-big').hidden = !present; $('.field-slow').textContent = state.chamber === 'particle' ? `chậm ${SPECIES[state.beam.species].light ? '140 triệu' : '4 triệu'} lần` : '';
    const series = SERIES[state.chamber]; plotKey[state.chamber] ??= Object.keys(series)[0];
    $('.field-graph select').innerHTML = Object.entries(series).map(([id, text]) => `<option value="${id}" ${id === plotKey[state.chamber] ? 'selected' : ''}>${text}</option>`).join('');
    $('[data-count]').textContent = `${doneMissions(context.progress).length}/${FIELD_MISSIONS.length}`;
    $('.field-model div').innerHTML = MODEL[state.chamber]; drawLog();
  }
  function numbers() {
    const rows = readingRows(lab), cell = ([label, value, note]) => `<div><dt>${label}</dt><dd${/\d/.test(value) ? '' : ' class="wait"'}>${value}${note ? `<small>${note}</small>` : ''}</dd></div>`;
    $('.field-readings').innerHTML = rows.map(cell).join('');
    if (state.mode === 'present') $('.field-big').innerHTML = (state.chamber === 'particle' ? rows.filter(([l]) => !/Thời gian|Góc/.test(l)).slice(0, 4) : rows.slice(0, 2)).map(cell).join('');
    if (state.mode === 'investigate') {
      const key = plotKey[state.chamber], data = seriesOf(lab, key), canvas = $('.field-graph canvas'); drawPlot(canvas, data);
      canvas.setAttribute('aria-label', `Đồ thị ${SERIES[state.chamber][key]}`);
      $('.field-graph-note').textContent = state.chamber === 'particle' ? state.kept ? 'Nét đứt là lần bay được giữ lại.' : 'Điểm đỏ là thời điểm hiện tại.' : 'Giá trị dọc đường thẳng song song trục x, đi qua đầu dò. Điểm đỏ là đầu dò.';
    }
  }
  function transport() {
    if (state.chamber !== 'particle') return;
    const flown = lab.flight.samples.length > 1, { ended } = lab.flight, play = $('[data-do="play"]');
    play.textContent = state.playing ? 'Dừng' : ended || !flown ? flown ? 'Phóng lại' : 'Phóng' : 'Tiếp tục';
    $('[data-do="rewind"]').disabled = !flown; $('[data-do="keep"]').disabled = !flown; $('[data-do="forget"]').disabled = !state.kept;
    if (ended) $('[data-announce]').textContent = { wall: 'Hạt đã chạm thành buồng.', plate: 'Hạt đã chạm bản cực.', time: 'Hết thời gian ghi.' }[ended];
  }
  function drawLog() {
    const rows = log[state.chamber], columns = TABLE[state.chamber], key = state.chamber + rows.length; if (key === recorded) return; recorded = key;
    $('.field-log .table-scroll').innerHTML = rows.length ? `<table><thead><tr><th>Lần</th>${columns.map(([name]) => `<th>${name}</th>`).join('')}</tr></thead><tbody>${rows.map((row, i) => `<tr><td>${i + 1}</td>${row.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p class="subtle">Chưa có số liệu. Bấm "Ghi số đo" ở mỗi lần đo.</p>';
    $('[data-do="csv"]').disabled = !rows.length;
  }
  function refresh(what) {
    if (what === 'open' || what === 'mode') structure();
    if (what === 'open' && shown && state.preset !== shown) history.replaceState(null, '', `#/field/${state.preset}`);   // the address always reopens what is on the bench
    if (what === 'open') shown = state.preset;
    if (what === 'layers') root.querySelectorAll('[data-layer]').forEach(input => { input.checked = state.layers[input.dataset.layer]; });
    if (what !== 'run') updateControls();
    transport(); numbers();
  }
  function setMode(mode, fullscreen = true) {
    if (mode === state.mode) return;
    lab.change('mode', mode); document.body.classList.toggle('field-present', mode === 'present');
    if (mode === 'present') { tab('lab'); if (fullscreen) root.requestFullscreen?.().catch(() => { /* an embedded page may refuse; the layout still changes */ }); }
    else if (document.fullscreenElement) document.exitFullscreen();
  }
  function tab(id) { root.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === id))); root.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== id; }); if (id === 'lab') numbers(); }
  function guide(index) {
    tour = index; if (index < 0) return structure();
    const step = setStep(lab, index), mode = step.mode || 'present';
    if (state.mode !== mode) setMode(mode); else structure();
    tab(step.mission ? 'missions' : 'lab'); if (step.mission) missions.show(step.mission);
    $(`[data-tour="${index + 1 < TOUR.length ? index + 1 : index - 1}"]`).focus({ preventScroll: true });
  }
  const actions = {
    play: () => state.playing ? lab.pause() : lab.launch(), step: lab.step, rewind: lab.rewind, keep: lab.keep, forget: lab.forget,
    record() { const r = lab.readings(), rows = log[state.chamber]; if (rows.length < 40) rows.push(TABLE[state.chamber].map(([, get]) => get(r, state))); drawLog(); },
    csv() {
      const quote = x => `"${String(x).replace(/"/g, '""')}"`, text = [['Lần', ...TABLE[state.chamber].map(c => c[0])], ...log[state.chamber].map((r, i) => [i + 1, ...r])].map(r => r.map(quote).join(';')).join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/csv' })); a.download = `physicslab-field-${state.chamber}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  };
  root.addEventListener('click', event => {
    const b = event.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.tour) guide(Number(d.tour)); else if (d.chamber) lab.chamber(d.chamber); else if (d.mode) setMode(d.mode); else if (d.preset) lab.open(d.preset); else if (d.view) stage?.look(d.view); else if (d.tab) tab(d.tab); else if (d.do) actions[d.do]();
    if (d.option || d.mission) $('[data-count]').textContent = `${doneMissions(context.progress).length}/${FIELD_MISSIONS.length}`;
  }, on);
  root.addEventListener('change', event => {
    const t = event.target;
    if (t.dataset.layer) lab.change('layers', { [t.dataset.layer]: t.checked });
    if ('rate' in t.dataset) state.rate = Number(t.value);
    if ('quality' in t.dataset && stage) { quality = t.value; stage.room.auto = quality === 'auto'; stage.room.setQuality(quality === 'auto' ? 'high' : quality); lab.change('layers', {}); }
    if (t.closest('.field-graph')) { plotKey[state.chamber] = t.value; numbers(); }
  }, on);
  window.addEventListener('keydown', event => {
    if (event.target.closest?.('input, select, textarea') || (event.key === ' ' && event.target.closest?.('button, a, summary')) || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === ' ' && state.chamber === 'particle') { event.preventDefault(); actions.play(); }
    if (event.key === 'r' && state.chamber === 'particle') lab.rewind();
    if (state.mode === 'present' && (event.key === 'n' || event.key === 'p')) { const by = event.key === 'n' ? 1 : -1; if (tour >= 0) { if (TOUR[tour + by]) guide(tour + by); return; } const ids = Object.keys(PRESETS), i = ids.indexOf(state.preset); lab.open(ids[(i + by + ids.length) % ids.length]); }
    if (event.key === 'Escape' && state.mode === 'present') setMode('discover');
  }, on);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && state.mode === 'present') setMode('discover'); }, on);
  window.addEventListener('physicslab:presentationchange', event => setMode(event.detail.active ? 'present' : 'discover'), on);
  const resized = new ResizeObserver(() => { if (!closed) numbers(); }); resized.observe($('.field-graph'));

  const stop = lab.subscribe(refresh);
  // While a particle flies the numbers follow ten times a second; the picture itself runs at the frame rate.
  const clock = setInterval(() => { if (state.playing && document.visibilityState === 'visible') { numbers(); if (!lastText) transport(); } }, 100);
  document.body.classList.add('field-open'); refresh('open');
  context.activeSimulation = () => ({ id: 'field', preset: state.preset, chamber: state.chamber, mode: state.mode, readings: lab.readings() });
  if (FIELD_MISSIONS.some(m => m.id === query.get('mission'))) { tab('missions'); missions.show(query.get('mission')); }
  if (query.get('mode') in MODES) setMode(query.get('mode'), false);
  if (query.has('tour')) guide(0);

  function failed(text) {
    box.querySelector('.field-loading').hidden = true;
    box.insertAdjacentHTML('beforeend', `<div class="field-failed" role="alert"><h2>Chưa dựng được cảnh ba chiều</h2><p>${text}</p><p>Mô hình và số đo vẫn hoạt động ở bảng bên cạnh. Bạn cũng có thể dùng các cảnh không cần WebGL:</p><p><a class="button" href="#/simulation/electric-field">Điện trường</a> <a class="button" href="#/simulation/magnetic-field">Từ trường</a> <a class="button" href="#/explorer3d">Quỹ đạo hạt trong từ trường</a></p></div>`);
    // Without a frame loop the model still has to move.
    const timer = setInterval(() => { if (lab.tick(0.05)) numbers(); }, 50); abort.signal.addEventListener('abort', () => clearInterval(timer));
  }
  import('../field/stage/index.js').then(({ createStage }) => createStage(box, lab, {
    onLost: lost => box.classList.toggle('is-lost', lost)
  })).then(made => {
    if (!made) return; if (closed) { made.dispose(); return; }
    stage = made; box.querySelector('.field-loading').hidden = true; root.classList.add('is-ready'); box.querySelector('canvas').setAttribute('aria-label', 'Phòng thí nghiệm điện từ ba chiều. Kéo nền để xoay, kéo đầu dò, điện tích hoặc đầu mũi tên để thay đổi. Phím mũi tên và Page Up, Page Down di chuyển vật đang chọn.');
    if (import.meta.env.DEV || query.has('debug')) box.fieldStage = { stage, lab };
  }).catch(error => { if (!closed) { console.warn('PhysicsLab Field:', error.message); failed('Trình duyệt hoặc máy này chưa bật WebGL 2, hoặc tệp mô hình chưa tải được.'); } });
  return () => {
    closed = true; stop(); resized.disconnect(); clearInterval(clock); abort.abort(); document.body.classList.remove('field-open', 'field-present'); context.activeSimulation = null;
    if (document.fullscreenElement) document.exitFullscreen();
    stage?.dispose();                                   // now, while the canvas is still in the page: the camera controls look up their listeners through it
  };
}
const MODEL = {
  electric: '<p>Điện tích điểm đứng yên trong chân không. Mỗi điện tích gây ra E = k|q|/r², điện trường tổng hợp là tổng vectơ; V = Σ kq/r với mốc V = 0 ở vô cực. Trong phạm vi 12 mm quanh tâm một điện tích, mô hình không cho giá trị vì E tăng không giới hạn.</p><p>Số đường sức vẽ ra tỉ lệ với |q|. Đường sức và màu điện thế là cách biểu diễn, không phải vật thật. Độ dài vectơ tỉ lệ với căn bậc hai của E để vùng yếu vẫn nhìn được. Hai đường đẳng thế liền nhau cách nhau 100 V.</p>',
  magnetic: '<p>Dây thẳng dài vô hạn: B = μ₀I/(2πr). Vòng dây và ống dây: nghiệm chính xác của dòng điện tròn mảnh, cộng theo số vòng. Nam châm: khối nhiễm từ đều; đường sức bên trong nam châm không vẽ.</p><p>Đầu dò không đo được trong phạm vi 2 mm quanh dây. Hình dạng đường sức không đổi khi chỉ thay đổi độ lớn dòng điện; độ lớn B thì tỉ lệ với I. Độ dài vectơ tỉ lệ với căn bậc hai của B.</p>',
  particle: '<p>Một hạt, cơ học cổ điển, không tính trọng lực và va chạm. Máy tính giải F = q(E + v × B) từng bước nhỏ bằng phương pháp Boris; quỹ đạo không vẽ sẵn. Ở 1,2·10⁷ m/s, bỏ qua thuyết tương đối gây sai khác động năng khoảng 0,1 %.</p><p>Trường được coi là đều trong cả buồng, trừ khi bật "Trường thật của cuộn dây". Đổi thông số thì hạt được phóng lại từ đầu, vì mô hình không tính hiện tượng cảm ứng khi trường biến thiên. Hạt được phóng to để nhìn thấy; các chấm trên quỹ đạo cách nhau những khoảng thời gian bằng nhau.</p>'
};
