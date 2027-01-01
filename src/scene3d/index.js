/** The bar above every stage: 3D bench or precise drawing, what to try first, and the full stage for a classroom.
 * Loads three.js only when a 3D bench is really shown; without WebGL the precise drawing stays as it always was.
 */
import { SCENES } from './catalog.js';
import './scene3d.css';

const KEY = 'physicslab.stage-view';
const wanted = () => { try { return localStorage.getItem(KEY) !== 'flat'; } catch { return true; } };
const remember = on => { try { localStorage.setItem(KEY, on ? '3d' : 'flat'); } catch { /* storage unavailable */ } };
let gpu = null;
/** One probe context per visit; it is given back at once. */
export function webgl() {
  if (gpu === null) { const c = document.createElement('canvas').getContext('webgl2'); gpu = !!c; c?.getExtension('WEBGL_lose_context')?.loseContext(); }
  return gpu;
}

/** @param {{ id: string, flat: HTMLElement, source?: object, before?: HTMLElement }} options flat is the element that holds the precise drawing. */
export function offerStage({ id, flat, source, before = flat }) {
  const entry = SCENES[id]; if (!entry || !flat) return { dispose() {} };
  const abort = new AbortController(), on = (node, type, fn) => node.addEventListener(type, fn, { signal: abort.signal }), has3d = !!(entry.scene || entry.pick) && !!source;
  const box = document.createElement('div'); box.className = 's3'; box.dataset.stage = id;
  const button = (name, text, title = '') => `<button type="button" data-s3="${name}"${title ? ` title="${title}" aria-label="${title}"` : ''}>${text}</button>`;
  box.innerHTML = `<div class="s3-bar">${has3d ? `<div class="s3-switch" role="group" aria-label="Cách xem"><button type="button" data-s3-mode="3d" aria-pressed="false">Bàn 3D</button><button type="button" data-s3-mode="flat" aria-pressed="true">Sơ đồ</button></div>` : ''}<p class="s3-first" data-s3-first><strong>Thử trước:</strong> <span>${entry.first}</span></p>${entry.field ? `<a class="s3-field" href="#/field/${entry.field}">Mở trong Field 3D</a>` : ''}</div>
  ${has3d ? `<div class="s3-stage" hidden><div class="s3-canvas" data-s3-canvas></div><dl class="s3-read" data-s3-read></dl><div class="s3-picks" role="group" aria-label="Tình huống" data-s3-picks></div><div class="s3-foot"><div class="s3-run">${source.timed ? button('play', 'Chạy') + button('rewind', 'Thử lại') + (source.slow?.() ? button('slow', 'Chậm', 'Chạy chậm lại để quan sát') : '') : ''}<span class="s3-time" data-s3-time></span></div><div class="s3-views" role="group" aria-label="Góc nhìn" data-s3-views></div><div class="s3-tools">${button('quiet', 'Nhãn', 'Hiện hoặc ẩn nhãn trên cảnh')}${button('closer', '+', 'Lại gần')}${button('farther', '−', 'Ra xa')}<select data-s3-quality aria-label="Chất lượng hình"><option value="auto">Tự chỉnh</option><option value="high">Cao</option><option value="medium">Vừa</option><option value="low">Nhẹ</option></select>${button('full', 'Toàn cảnh', 'Mở cảnh ra toàn màn hình')}</div></div><div class="s3-knobs" data-s3-knobs hidden></div></div>` : ''}`;
  before.insertAdjacentElement('beforebegin', box);
  const $ = name => box.querySelector(name), first = $('[data-s3-first]');
  const began = () => { first.classList.add('is-done'); };
  // The hint folds away after the first real action, wherever it happens.
  for (const node of [flat]) for (const type of ['pointerdown', 'keydown']) on(node, type, began);
  const page = flat.closest('main') || document.body;
  on(page, 'input', began);
  if (!has3d) return { dispose() { abort.abort(); box.remove(); } };

  const host = $('.s3-stage'), canvasBox = $('[data-s3-canvas]'), play = $('[data-s3="play"]');
  let stage = null, mode = 'flat', full = false, clock = 0, opening = 0, closed = false, kind = null, quiet = false, chosen = false;
  const choose = () => entry.pick ? entry.pick(source.read()?.p || {}) : entry;
  const status = text => { canvasBox.dataset.note = text; };
  function shut() { cancelAnimationFrame(clock); stage?.dispose(); stage = null; canvasBox.replaceChildren(); }
  async function open() {
    const turn = ++opening; kind = choose(); first.querySelector('span').textContent = kind.first; host.hidden = false; flat.classList.add('s3-flat'); flat.inert = true; status('Đang bày dụng cụ…');
    try {
      const { createStage } = await import('./stage.js'); if (turn !== opening || closed) return;
      const made = await createStage(canvasBox, kind, source, {
        onTouch: began, onView: name => { for (const b of box.querySelectorAll('[data-s3-view]')) b.setAttribute('aria-pressed', String(b.dataset.s3View === name)); },
        onLost: lost => status(lost ? 'Trình duyệt đang khôi phục hình ba chiều…' : '')
      });
      if (turn !== opening || closed) { made?.dispose(); return; }
      if (!made) return;
      stage = made; status(''); stage.quiet(quiet);
      stage.room.canvas.setAttribute('aria-label', `${kind.first} Kéo các vòng tròn trên dụng cụ, hoặc dùng phím mũi tên${source.timed ? '; phím cách để chạy và dừng' : ''}. Kéo nền để xoay góc nhìn.`);
      $('[data-s3-views]').innerHTML = stage.views.map(([name, label]) => `<button type="button" data-s3-view="${name}" aria-pressed="${name === 'home'}">${label}</button>`).join('');
      $('[data-s3-picks]').innerHTML = (stage.scene.choices || []).map(([label], i) => `<button type="button" data-s3-pick="${i}">${label}</button>`).join('');
      if (kind.start && !source.read()?.playing && !matchMedia('(prefers-reduced-motion: reduce)').matches) source.play();
      knobs(); follow();
    } catch (error) {
      if (turn !== opening || closed) return;
      console.warn('3D bench unavailable, the precise drawing is shown instead.', error); show('flat'); first.querySelector('span').textContent = 'Không mở được cảnh 3D trên máy này. Sơ đồ bên dưới có đủ thao tác và số đo.'; first.classList.remove('is-done');
    }
  }
  function show(next) {
    mode = next; for (const b of box.querySelectorAll('[data-s3-mode]')) b.setAttribute('aria-pressed', String(b.dataset.s3Mode === next)); box.classList.toggle('is-3d', next === '3d');
    if (next === '3d') open(); else { opening++; fill(false); shut(); host.hidden = true; flat.classList.remove('s3-flat'); flat.inert = false; window.dispatchEvent(new Event('resize')); }
  }
  /** The page's own speed control does the work: a list of rates in a simulation, a half-speed button on a bench. */
  const isSlow = () => { const own = source.slow?.(); return !!own && (own.matches('select') ? Number(own.value) < 1 : own.getAttribute('aria-pressed') === 'true'); };
  function slower() {
    const own = source.slow(); if (!own.matches('select')) { own.click(); return; }
    const rates = [...own.options].map(o => Number(o.value)).filter(x => x < 1); own.value = [...own.options].find(o => Number(o.value) === (isSlow() ? 1 : Math.min(...rates)))?.value ?? own.value; own.dispatchEvent(new Event('change', { bubbles: true }));
  }
  let said = '', tick = 0;
  function follow() {
    clock = requestAnimationFrame(follow); if (!stage || tick++ % 4) return;
    const now = source.read(); if (!now) return;
    if (entry.pick && choose() !== kind) { shut(); open(); return; }
    const rows = stage.readings(), html = rows.map(([name, value, unit = '']) => `<div><dt>${name}</dt><dd>${value}${unit ? ` <span>${unit}</span>` : ''}</dd></div>`).join('');
    if (html !== said) $('[data-s3-read]').innerHTML = said = html;
    const slow = $('[data-s3="slow"]'); if (slow) slow.setAttribute('aria-pressed', String(isSlow()));
    if (play) { const text = now.playing ? 'Tạm dừng' : 'Chạy'; if (play.textContent !== text) play.textContent = text; const rate = now.rate === 1 ? '' : ` · tốc độ ${now.rate.toLocaleString('vi-VN', { maximumFractionDigits: 2 }).replace(/\./g, '\u00a0')}×`, time = `t = ${now.t.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\./g, '\u00a0')} s${rate}`; const node = $('[data-s3-time]'); if (node.textContent !== time) node.textContent = time; }
    if (full) for (const s of box.querySelectorAll('[data-s3-knob]')) { const own = source.control(s.dataset.s3Knob); if (own && document.activeElement !== s && s.value !== own.value) s.value = own.value; const out = s.nextElementSibling, text = Number(own?.value ?? s.value).toLocaleString('vi-VN').replace(/\./g, '\u00a0'); if (out.textContent !== text) out.textContent = text; }
  }
  const NAMES = { force: 'Lực kéo (N)', mass: 'Khối lượng (kg)', friction: 'Hệ số ma sát', staticCoefficient: 'Hệ số ma sát nghỉ', distance: 'Quãng đường (m)', mass1: 'Khối lượng xe A (kg)', mass2: 'Khối lượng xe B (kg)', velocity1: 'Vận tốc đầu xe A (m/s)', restitution: 'Hệ số hồi phục', angle: 'Góc (°)', mu: 'Hệ số ma sát', v0: 'Tốc độ đầu (m/s)', height: 'Độ cao (m)', amplitude: 'Biên độ (m)', stiffness: 'Độ cứng (N/m)', length: 'Chiều dài dây (m)', frequency: 'Tần số (Hz)', speed: 'Tốc độ (m/s)', phaseDifference: 'Độ lệch pha (°)', wavelength: 'Bước sóng (m)', objectDistance: 'Khoảng cách vật (m)', focalLength: 'Tiêu cự (m)', objectHeight: 'Độ cao vật (m)', amount: 'Lượng khí (mol)', initialTemperature: 'Nhiệt độ đầu (K)', magneticField: 'Cảm ứng từ (T)', pitchAngle: 'Góc giữa v và B (°)', turns: 'Số vòng dây', depth: 'Độ sâu (cm)', volume: 'Thể tích vật (cm³)' };
  function knobs() {
    const list = kind.knobs.map(key => [key, source.control(key)]).filter(([, input]) => input);
    $('[data-s3-knobs]').innerHTML = list.map(([key, input]) => `<label><span>${NAMES[key] || key}</span><input type="range" data-s3-knob="${key}" min="${input.min}" max="${input.max}" step="${input.step || 'any'}" value="${input.value}"><output>${Number(input.value).toLocaleString('vi-VN').replace(/\./g, '\u00a0')}</output></label>`).join('');
  }
  function fill(next) {
    if (full === next) return; full = next; box.classList.toggle('is-full', full); document.body.classList.toggle('s3-open', full); stage?.full(full); $('[data-s3-knobs]').hidden = !full || !$('[data-s3-knobs]').children.length;
    const b = $('[data-s3="full"]'); b.textContent = full ? 'Thu lại' : 'Toàn cảnh'; b.title = full ? 'Trở về trang' : 'Mở cảnh ra toàn màn hình'; b.setAttribute('aria-label', b.title);
    if (full && navigator.userActivation?.isActive !== false) box.requestFullscreen?.().catch(() => {}); else if (!full && document.fullscreenElement === box) document.exitFullscreen().catch(() => {});
  }
  on(box, 'click', event => {
    const b = event.target.closest('button'); if (!b) return;
    if (b.dataset.s3Mode) { if (b.dataset.s3Mode !== mode) { chosen = true; remember(b.dataset.s3Mode === '3d'); show(b.dataset.s3Mode); } return; }
    if (b.dataset.s3View) return stage?.look(b.dataset.s3View);
    if (b.dataset.s3Pick) { began(); stage?.touch(); stage?.scene.choices[b.dataset.s3Pick][1](b); stage?.refresh(); return; }
    const act = b.dataset.s3; if (!act) return;
    if (act === 'play') { stage?.touch(); began(); source.play(); } else if (act === 'rewind') source.rewind(); else if (act === 'slow') slower(); else if (act === 'closer') stage?.zoom(0.85); else if (act === 'farther') stage?.zoom(1.18); else if (act === 'full') fill(!full);
    else if (act === 'quiet') { quiet = !quiet; b.setAttribute('aria-pressed', String(!quiet)); stage?.quiet(quiet); box.classList.toggle('is-quiet', quiet); }
  });
  $('[data-s3="quiet"]').setAttribute('aria-pressed', 'true');
  on($('[data-s3-knobs]'), 'input', event => { const key = event.target.dataset.s3Knob; if (key) { event.stopPropagation(); began(); stage?.touch(); source.set(key, Number(event.target.value)); } });
  on($('[data-s3-quality]'), 'change', event => { if (!stage) return; const auto = event.target.value === 'auto'; stage.room.auto = auto; stage.room.setQuality(auto ? 'high' : event.target.value); });
  on(document, 'keydown', event => { if (event.key === 'Escape' && full) fill(false); });
  on(document, 'fullscreenchange', () => { if (!document.fullscreenElement && full && box.dataset.entered) fill(false); box.dataset.entered = document.fullscreenElement === box ? '1' : ''; });
  if (!webgl()) { box.querySelector('.s3-switch').hidden = true; } else if (wanted()) {
    // A bench inside a closed workspace waits until its workspace opens: no graphics context for what nobody sees.
    const seen = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { seen.disconnect(); if (!closed && mode === 'flat' && !chosen) show('3d'); } }, { rootMargin: '300% 0px' }); seen.observe(box); abort.signal.addEventListener('abort', () => seen.disconnect());
  }
  return box.bench3d = { source, get stage() { return stage; }, show, refresh: () => stage?.refresh(), dispose() { closed = true; opening++; fill(false); shut(); abort.abort(); flat.classList.remove('s3-flat'); flat.inert = false; box.remove(); } };
}
