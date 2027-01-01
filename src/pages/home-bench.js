/** The bench on the first screen: one question, one 3D bench to answer it on, one reading. */
import { HOME_BENCHES, benchState } from '../core/home-benches.js';
import { SIMULATION_QUESTIONS, LAB_QUESTIONS, PAPER_LIGHT, cutout, paper } from '../data/phenomena.js';
import { tintChrome } from '../app/shell.js';
import { SCENES } from '../scene3d/catalog.js';
import { webgl } from '../scene3d/index.js';

const FIELD = { strand: 'magnetism', question: SIMULATION_QUESTIONS['electric-field'].question };   // Field is the dark green room, whatever it shows
const about = bench => bench.field ? FIELD : (bench.kind === 'lab' ? LAB_QUESTIONS : SIMULATION_QUESTIONS)[bench.id];
const picture = bench => bench.field ? cutout('sim', 'electric-field') : cutout(bench.kind === 'lab' ? 'lab' : 'sim', bench.id, { eager: bench === HOME_BENCHES[0] });
const BESIDE = { right: 0.175, up: 0.03, room: 0.72 };   // the words take the left third

export const homeBench = () => {
  const first = HOME_BENCHES[0];
  return `<section class="hero" ${paper(about(first).strand)} aria-label="Thử ngay một hiện tượng">
    <div class="hero-stage"><div class="hero-poster">${picture(first)}</div><div class="hero-canvas" data-hero-canvas></div></div>
    <div class="hero-copy"><h1 data-hero-question>${about(first).question}</h1><p class="hero-hint" data-hero-hint>${first.hint}</p>
      <p class="hero-formula" data-hero-reading><strong data-hero-value></strong><span data-hero-note></span></p>
      <div class="hero-actions"><button type="button" class="button primary" data-hero-act hidden></button><a class="button secondary" data-hero-open href="${first.href}">Mở bàn đầy đủ</a></div></div>
    <div class="hero-tabs" role="group" aria-label="Chọn hiện tượng">${HOME_BENCHES.map((bench, i) => `<button type="button" data-hero-tab="${i}" aria-pressed="${!i}">${bench.tab}</button>`).join('')}</div>
  </section>`;
};

export function mountHomeBench(root) {
  const $ = name => root.querySelector(name), hero = $('.hero'), canvas = $('[data-hero-canvas]'), act = $('[data-hero-act]'), wide = matchMedia('(min-width: 861px)'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let stage = null, state = null, bench = null, turn = 0, closed = false, frame = 0, said = '';
  async function open(index, asked) {
    const mine = ++turn, stale = () => mine !== turn || closed; stage?.dispose(); stage = state = null; cancelAnimationFrame(frame); canvas.replaceChildren(); canvas.classList.remove('is-live'); act.hidden = true;
    bench = HOME_BENCHES[index];
    const { strand, question } = about(bench);
    hero.dataset.paper = strand; hero.dataset.light = PAPER_LIGHT[strand]; hero.dataset.bench = bench.id; tintChrome(strand);
    for (const tab of hero.querySelectorAll('[data-hero-tab]')) tab.setAttribute('aria-pressed', String(Number(tab.dataset.heroTab) === index));
    if (asked) { $('[data-hero-question]').textContent = question; $('[data-hero-hint]').textContent = bench.hint; $('.hero-poster').innerHTML = picture(bench); $('[data-hero-open]').href = bench.href; }
    if (!webgl()) { $('[data-hero-hint]').textContent = 'Máy này không mở được cảnh 3D. Bấm Mở bàn đầy đủ để dùng sơ đồ có đủ thao tác và số đo.'; $('[data-hero-reading]').hidden = true; return; }
    const place = { aside: () => wide.matches && BESIDE, view: bench.view, only: bench.only, clear: [$('.hero-copy')] };
    try {
      let made;
      if (bench.field) {
        const [{ createLab }, { createStage }] = await Promise.all([import('../field/state.js'), import('../field/stage/index.js')]); if (stale()) return;
        const lab = createLab(bench.field); lab.cue = 'charge'; lab.subscribe(what => { if (what === 'charges') lab.cue = null; });
        state = lab; say(); made = await createStage(canvas, lab, place);
      } else {
        state = benchState(bench); say();
        const entry = SCENES[bench.stage], scene = entry.pick ? entry.pick(bench.p) : entry, { createStage } = await import('../scene3d/stage.js'); if (stale()) return;
        made = await createStage(canvas, scene, state, place);
      }
      if (stale()) { made?.dispose(); return; } if (!made) return;
      stage = made; hero.bench3d = { stage, state }; stage.room.canvas.setAttribute('aria-label', `${question} ${bench.hint} Bàn phím: phím mũi tên để đổi${bench.launch ? ', phím cách để chạy và dừng' : ''}.`);
      canvas.classList.add('is-live'); act.hidden = false; if (!calm && !bench.field) state.start();
    } catch (error) { if (!stale()) console.warn('Home bench unavailable, the picture stays.', error); }
  }
  const now = () => bench.field ? state : state.read();
  function say() {
    if (!state) return;
    const at = now(); if (bench.after) bench.after(at, state.set);
    const [value, note] = bench.say(at), name = bench.act.name(at), key = `${value}|${note}|${name}`; if (key === said) return; said = key;
    $('[data-hero-value]').textContent = value; $('[data-hero-note]').textContent = note; if (act.textContent !== name) act.textContent = name;
  }
  /** Move one setting to its new value while the class can follow it, then let the bench run. */
  function glide(key, to) {
    cancelAnimationFrame(frame); const from = { ...state.read().p, ...state.read().extra }[key], began = performance.now(), last = calm ? 1 : 900; if (bench.launch) state.seek(0);
    const step = time => { const u = Math.min(1, Math.max(0, time - began) / last), ease = u * u * (3 - 2 * u); state.set(key, from + (to - from) * ease); stage?.room.invalidate(); if (u < 1) frame = requestAnimationFrame(step); else if (bench.launch) state.start(); };
    frame = requestAnimationFrame(step);
  }
  act.addEventListener('click', () => { if (!stage) return; stage.touch?.(); bench.act.run(now(), glide); });
  /** Letting go of the handle starts the motion again. */
  const release = () => { if (bench?.launch && stage && !state.read().playing && state.read().t === 0) state.start(); };
  const clock = setInterval(() => { if (bench && !document.hidden) say(); }, 100);
  canvas.addEventListener('pointerdown', () => cancelAnimationFrame(frame), true); canvas.addEventListener('pointerup', release); canvas.addEventListener('keyup', event => { if (event.key.startsWith('Arrow') && bench?.launch) state.start(); });
  hero.addEventListener('click', event => { const tab = event.target.closest('[data-hero-tab]'); if (tab && Number(tab.dataset.heroTab) !== HOME_BENCHES.indexOf(bench)) { open(Number(tab.dataset.heroTab), true); tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' }); } });
  const idle = window.requestIdleCallback ? requestIdleCallback(() => open(0, false), { timeout: 1200 }) : setTimeout(() => open(0, false), 300);
  return () => { closed = true; turn++; clearInterval(clock); cancelAnimationFrame(frame); window.cancelIdleCallback?.(idle); clearTimeout(idle); stage?.dispose(); stage = hero.bench3d = null; };
}
