import { browserStorage } from '../core/progress.js';
import '../styles/stage-marks.css';
import './field.css';
import { createLab, SPECIES } from '../field/state.js';
import { PRESETS, CHAMBERS, SHORT, presetsOf } from '../field/presets.js';
import { mountControls, readingRows, LAYERS } from '../field/controls.js';
import { mountMissions, doneMissions } from '../field/missions.js';
import { SERIES, seriesOf, drawPlot } from '../field/plot.js';
import { TOUR, setStep } from '../field/tour.js';
import { mountDiscover } from '../field/discover.js';
import { mountRecords, compareTable } from '../field/records.js';
import { createNotebook } from '../field/notebook.js';
import { createNotes, noteHtml } from '../field/presenter.js';
import { snapshot, compareRuns } from '../field/compare.js';
import { FIELD_MISSIONS } from '../data/field-missions.js';

const MODES = { discover: 'Khám phá', investigate: 'Khảo sát', present: 'Trình chiếu' };
const VIEWS = {
  electric: { home: 'Góc chuẩn', probe: 'Nơi đo', slice: 'Mặt cắt', top: 'Từ trên' }, magnetic: { home: 'Góc chuẩn', probe: 'Nơi đo', slice: 'Mặt cắt', top: 'Từ trên' },
  particle: { home: 'Góc chuẩn', front: 'Chính diện', field: 'Ngược chiều B', side: 'Ngang với B', top: 'Từ trên' }
};

export function mount(main, context) {
  const wanted = location.hash.replace(/^#\/?/, '').split('?')[0].split('/')[1], query = new URLSearchParams(location.hash.split('?')[1]);
  const lab = createLab(PRESETS[wanted] ? wanted : 'circle'), { state } = lab, abort = new AbortController(), on = { signal: abort.signal };
  const tabs = (items, name, label) => `<div class="field-tabs" role="group" aria-label="${label}">${Object.entries(items).map(([id, text]) => `<button type="button" data-${name}="${id}">${text}</button>`).join('')}</div>`;
  main.innerHTML = `<section class="fieldlab" data-mode="discover" aria-label="PhysicsLab Field">
    <header class="flab-head"><h1>PhysicsLab <span>Field</span></h1>${tabs(CHAMBERS, 'chamber', 'Buồng thí nghiệm')}${tabs(MODES, 'mode', 'Cách dùng')}</header>
    <div class="field-stage"><p class="field-loading" role="status">Đang dựng phòng thí nghiệm…</p>
      <div class="field-big" hidden></div>
      <div class="field-views" role="group" aria-label="Góc nhìn"></div>
      <div class="field-transport" role="group" aria-label="Điều khiển lần phóng"><button type="button" class="button primary" data-do="play">Phóng</button><button type="button" class="button" data-do="step">Từng bước</button><button type="button" class="button" data-do="rewind">Về đầu</button><label class="field-rate">Tốc độ xem<select data-rate><option value="0.25">0,25×</option><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label><span class="field-slow"></span></div>
    </div>
    <nav class="field-presets" aria-label="Hiện tượng"></nav>
    <aside class="field-panel" aria-label="Điều khiển và số đo">
      <div class="field-panel-tabs" role="group" aria-label="Nội dung bảng"><button type="button" data-tab="lab" aria-pressed="true">Thí nghiệm</button><button type="button" data-tab="missions" aria-pressed="false">Nhiệm vụ <span data-count></span></button></div>
      <div data-pane="lab">
        <div class="field-about"><h2></h2><div class="field-guide"></div><p class="field-prompt"></p><p class="field-question"></p></div>
        <div class="flab-controls"></div>
        <dl class="field-readings" aria-label="Số đo"></dl>
        <details class="field-layers"><summary>Hiển thị</summary><div role="group" aria-label="Hiển thị"></div></details>
        <section class="field-graph"><div class="field-graph-head"><h3>Đồ thị</h3><select aria-label="Đại lượng trên đồ thị"></select></div><canvas role="img"></canvas><p class="field-graph-note"></p></section>
        <div class="field-records"></div>
        <label class="field-quality">Chất lượng hình<select data-quality><option value="auto">Tự động</option><option value="high">Cao</option><option value="medium">Vừa</option><option value="low">Nhẹ</option></select></label>
        <details class="field-model"><summary>Mô hình và giới hạn</summary><div></div></details>
      </div>
      <div data-pane="missions" hidden></div>
      <div data-pane="notes" hidden></div>
    </aside>
    <p class="sr-only" role="status" data-announce></p></section>`;
  const $ = s => main.querySelector(s), root = $('.fieldlab'), box = $('.field-stage'), announce = text => { $('[data-announce]').textContent = text; };
  let stage = null, closed = false, plotKey = {}, lastText = 0, quality = 'auto', shown = '', tour = -1, keep = false;
  const updateControls = mountControls($('.flab-controls'), lab), missions = mountMissions($('[data-pane="missions"]'), lab, context.progress);
  const discover = mountDiscover($('.field-guide'), lab), updateRecords = mountRecords($('.field-records'), lab, createNotebook(browserStorage()), announce), notes = createNotes(by => { if (TOUR[tour + by]) guide(tour + by); });

  /* ── Panel ── */
  function structure() {
    const p = PRESETS[state.preset], present = state.mode === 'present';
    root.dataset.mode = state.mode; root.dataset.chamber = state.chamber;
    for (const [key, value] of [['chamber', state.chamber], ['mode', state.mode]]) root.querySelectorAll(`.flab-head [data-${key}]`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[key] === value)));
    $('.field-presets').classList.toggle('is-tour', tour >= 0); root.classList.toggle('has-tour', tour >= 0);
    $('.field-presets').innerHTML = tour >= 0 ? `<ol class="tour-steps" aria-label="Các bước">${TOUR.map((step, i) => `<li><button type="button" data-tour="${i}" aria-label="Bước ${i + 1}: ${step.title}" ${i === tour ? 'aria-current="step"' : ''}>${i + 1}</button></li>`).join('')}</ol><p role="status"><strong>${TOUR[tour].title}</strong> ${TOUR[tour].goal}</p><button type="button" data-tour="${tour}" data-again>Làm lại bước</button><button type="button" data-do="notes" aria-pressed="false">Ghi chú</button><button type="button" data-tour="${tour - 1}" ${tour ? '' : 'disabled'}>Trước</button><button type="button" data-tour="${tour + 1}" data-next ${tour < TOUR.length - 1 ? '' : 'disabled'}>Tiếp</button><button type="button" data-tour="-1">Thoát</button>`
      : presetsOf(state.chamber).map(([id, x]) => `<button type="button" data-preset="${id}" aria-pressed="${id === state.preset}" title="${x.title}">${SHORT[id]}</button>`).join('') + (present ? '<button type="button" class="field-tour-start" data-tour="0">Trình diễn 9 bước</button>' : '');
    $('.field-about h2').textContent = p.title; $('.field-prompt').textContent = p.prompt; $('.field-question').textContent = `Câu hỏi cho lớp: ${p.question}`;
    $('.field-layers div').innerHTML = LAYERS[state.chamber].map(([id, text]) => `<label class="field-check"><input type="checkbox" data-layer="${id}" ${layer(id) ? 'checked' : ''}>${text}</label>`).join(''); $('.field-layers').open = state.mode !== 'discover';
    $('.field-views').innerHTML = Object.entries(VIEWS[state.chamber]).map(([id, text]) => `<button type="button" data-view="${id}" aria-pressed="${id === looking}">${text}</button>`).join('');
    $('.field-transport').hidden = state.chamber !== 'particle';
    $('.field-big').hidden = !present; $('.field-slow').textContent = state.chamber === 'particle' ? `chậm ${SPECIES[state.beam.species].light ? '140 triệu' : '4 triệu'} lần` : '';
    const series = SERIES[state.chamber]; plotKey[state.chamber] ??= Object.keys(series)[0];
    $('.field-graph select').innerHTML = Object.entries(series).map(([id, text]) => `<option value="${id}" ${id === plotKey[state.chamber] ? 'selected' : ''}>${text}</option>`).join('');
    $('[data-count]').textContent = `${doneMissions(context.progress).length}/${FIELD_MISSIONS.length}`;
    $('.field-model div').innerHTML = MODEL[state.chamber];
  }
  let looking = 'home';
  const layer = id => id === 'measure' ? lab.measuring() : state.layers[id];
  const inDiscover = () => state.mode === 'discover' && $('[data-pane="missions"]').hidden;
  function numbers() {
    const rows = readingRows(lab), cell = ([label, value, note]) => `<div><dt>${label}</dt><dd${/\d/.test(value) ? '' : ' class="wait"'}>${value}${note ? `<small>${note}</small>` : ''}</dd></div>`;
    $('.field-readings').innerHTML = rows.map(cell).join('');
    const a = state.marked[state.chamber], big = $('.field-big'); big.classList.toggle('is-pair', !!a);
    if (state.mode === 'present' && a) big.innerHTML = compareTable(compareRuns(a.run, snapshot(lab)), ['radius', 'period', 'speed', 'E', 'V', 'B']);
    else if (state.mode === 'present') big.innerHTML = '<dl>' + (state.chamber === 'particle' ? rows.filter(([l]) => !/Thời gian|Góc/.test(l)).slice(0, 4) : rows.slice(0, 2)).map(cell).join('') + '</dl>';
    if (state.chamber === 'particle') { discover.update('run', inDiscover()); missions.update(); }
    if (state.mode === 'investigate') {
      updateRecords(); const key = plotKey[state.chamber], data = seriesOf(lab, key), canvas = $('.field-graph canvas'); drawPlot(canvas, data);
      canvas.setAttribute('aria-label', `Đồ thị ${SERIES[state.chamber][key]}`);
      $('.field-graph-note').textContent = state.chamber === 'particle' ? state.kept ? `Nét đứt là ${state.marked.particle ? 'lần A' : 'lần bay trước'}.` : 'Điểm đỏ là thời điểm hiện tại.' : `Giá trị dọc đường thẳng song song trục x, đi qua đầu dò. Điểm đỏ là đầu dò.${a ? ' Nét đứt là lần A.' : ''}`;
    }
  }
  function transport() {
    if (state.chamber !== 'particle') return;
    const flown = lab.flight.samples.length > 1, { ended } = lab.flight, play = $('[data-do="play"]');
    play.textContent = state.playing ? 'Dừng' : ended || !flown ? flown ? 'Phóng lại' : 'Phóng' : 'Tiếp tục';
    $('[data-do="rewind"]').disabled = !flown;
    if (ended) $('[data-announce]').textContent = { wall: 'Hạt đã chạm thành buồng.', plate: 'Hạt đã chạm bản cực.', time: 'Hết thời gian ghi.' }[ended];
  }
  function refresh(what) {
    if (what === 'open' || what === 'mode') structure();
    if (what === 'open' && shown && state.preset !== shown) history.replaceState(null, '', `#/field/${state.preset}`);   // the address always reopens what is on the bench
    if (what === 'open') shown = state.preset;
    if (what === 'layers') root.querySelectorAll('[data-layer]').forEach(input => { input.checked = layer(input.dataset.layer); });
    if (what !== 'run') updateControls();
    discover.update(what, inDiscover()); transport(); numbers(); stage?.invalidate();
  }
  function setMode(mode, fullscreen = true) {
    if (mode === state.mode) return;
    if (mode !== 'present' && tour >= 0) { tour = -1; notes.close(); state.layers.measure = null; tab('lab'); }
    lab.change('mode', mode); document.body.classList.toggle('field-present', mode === 'present');
    if (mode === 'present') { tab('lab'); if (fullscreen && navigator.userActivation?.isActive !== false) root.requestFullscreen?.().catch(() => { /* an embedded page may refuse; the layout still changes */ }); }
    else if (document.fullscreenElement) document.exitFullscreen();
  }
  function tab(id) { if (id !== 'notes') $('[data-do="notes"]')?.setAttribute('aria-pressed', 'false'); root.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === id))); root.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== id; }); if (id !== 'notes') { discover.update('tab', inDiscover()); stage?.invalidate(); } if (id === 'lab') numbers(); }
  function guide(index) {
    tour = index; if (index < 0) { notes.close(); lab.change('layers', { measure: null }); tab('lab'); return structure(); }
    const reading = !$('[data-pane="notes"]').hidden; setStep(lab, index);
    if (state.mode !== 'present') setMode('present'); else structure();
    notes.show(index); if (reading) paper(); else tab('lab');
    $(index + 1 < TOUR.length ? '.is-tour [data-next]' : `.is-tour [data-tour="${index - 1}"]`).focus({ preventScroll: true });
  }
  /** The notes of this step in the page itself, where the controls were: only when the browser refuses a second window. */
  function paper() { $('[data-pane="notes"]').innerHTML = `<div class="field-notes">${noteHtml(tour)}</div>`; tab('notes'); $('[data-do="notes"]')?.setAttribute('aria-pressed', 'true'); }
  const actions = {
    play: () => state.playing ? lab.pause() : lab.launch(), step: lab.step, rewind: lab.rewind,
    notes() {
      if (!$('[data-pane="notes"]').hidden) return tab('lab');
      keep = true; setTimeout(() => { keep = false; }, 1500);   // a second window ends full screen; the demonstration goes on all the same
      if (!notes.open(tour)) paper();
    }
  };
  root.addEventListener('click', event => {
    const b = event.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.tour) guide(Number(d.tour)); else if (d.chamber) lab.chamber(d.chamber); else if (d.mode) setMode(d.mode); else if (d.preset) lab.open(d.preset); else if (d.view) { state.view = d.view; stage?.look(d.view); } else if (d.tab) tab(d.tab); else if (d.do) actions[d.do]();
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
    if (event.key === '0') stage?.look('home');
    if (event.key === 'g' && tour >= 0) actions.notes();
    if (state.mode === 'present' && (event.key === 'n' || event.key === 'p')) { const by = event.key === 'n' ? 1 : -1; if (tour >= 0) { if (TOUR[tour + by]) guide(tour + by); return; } const ids = Object.keys(PRESETS), i = ids.indexOf(state.preset); lab.open(ids[(i + by + ids.length) % ids.length]); }
    if (event.key === 'Escape' && state.mode === 'present') setMode('discover');
  }, on);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && state.mode === 'present' && !keep) setMode('discover'); }, on);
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
    onLost: lost => box.classList.toggle('is-lost', lost), onView: id => { looking = id; root.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === id))); }
  })).then(made => {
    if (!made) return; if (closed) { made.dispose(); return; }
    stage = made; box.querySelector('.field-loading').hidden = true; root.classList.add('is-ready'); box.querySelector('canvas').setAttribute('aria-label', 'Phòng thí nghiệm điện từ ba chiều. Kéo nền để xoay, kéo đầu dò, điện tích hoặc đầu mũi tên để thay đổi. Phím mũi tên và Page Up, Page Down di chuyển vật đang chọn.');
    if (import.meta.env.DEV || query.has('debug')) box.fieldStage = { stage, lab };
  }).catch(error => { if (!closed) { console.warn('PhysicsLab Field:', error.message); failed('Trình duyệt hoặc máy này chưa bật WebGL 2, hoặc tệp mô hình chưa tải được.'); } });
  return () => {
    closed = true; stop(); resized.disconnect(); clearInterval(clock); abort.abort(); document.body.classList.remove('field-open', 'field-present'); context.activeSimulation = null;
    if (document.fullscreenElement) document.exitFullscreen();
    notes.close(); stage?.dispose();                                   // now, while the canvas is still in the page: the camera controls look up their listeners through it
  };
}
const MODEL = {
  electric: '<p>Điện tích điểm đứng yên trong chân không. Mỗi điện tích gây ra E = k|q|/r², điện trường tổng hợp là tổng vectơ; V = Σ kq/r với mốc V = 0 ở vô cực. Trong phạm vi 12 mm quanh tâm một điện tích, mô hình không cho giá trị vì E tăng không giới hạn.</p><p>Số đường sức vẽ ra tỉ lệ với |q|. Đường sức và màu điện thế là cách biểu diễn, không phải vật thật. Độ dài vectơ tỉ lệ với căn bậc hai của E để vùng yếu vẫn nhìn được. Hai đường đẳng thế liền nhau cách nhau 100 V.</p>',
  magnetic: '<p>Dây thẳng dài vô hạn: B = μ₀I/(2πr). Vòng dây và ống dây: nghiệm chính xác của dòng điện tròn mảnh, cộng theo số vòng. Nam châm: khối nhiễm từ đều; đường sức bên trong nam châm không vẽ.</p><p>Đầu dò không đo được trong phạm vi 2 mm quanh dây. Hình dạng đường sức không đổi khi chỉ thay đổi độ lớn dòng điện; độ lớn B thì tỉ lệ với I. Độ dài vectơ tỉ lệ với căn bậc hai của B.</p>',
  particle: '<p>Một hạt, cơ học cổ điển, không tính trọng lực và va chạm. Máy tính giải F = q(E + v × B) từng bước nhỏ bằng phương pháp Boris; quỹ đạo không vẽ sẵn. Ở 1,2·10⁷ m/s, bỏ qua thuyết tương đối gây sai khác động năng khoảng 0,1 %.</p><p>Trường được coi là đều trong cả buồng, trừ khi bật "Trường thật của cuộn dây". Đổi thông số thì hạt được phóng lại từ đầu, vì mô hình không tính hiện tượng cảm ứng khi trường biến thiên. Lực từ lên hạt mang điện là phần mở rộng, ngoài SGK Vật lí 12 Kết nối tri thức. Hạt được phóng to để nhìn thấy; các chấm trên quỹ đạo cách nhau những khoảng thời gian bằng nhau.</p>'
};
