import '../styles/worksheet.css';
import { escapeHtml as html } from '../app/icons.js';
import { questionFigure } from '../app/question-figure.js';
import { COMPLETE_LESSONS } from '../data/learning/lesson-content.js';
import { QUESTION_BANK } from '../data/learning/question-bank.js';
import { tasksForLesson } from '../data/learning/lesson-tasks.js';
import { PRESETS } from '../field/presets.js';
import { TEACHER_REVIEW_PENDING } from '../data/learning/review-status.js';
import { buildRevisionTest } from '../core/revision-engine.js';
import { SimulationRegistry } from '../data/registry.js';
import { LAB_EXPERIMENTS } from '../core/lab-experiments.js';

const LEVELS = ['nhận biết', 'thông hiểu', 'vận dụng', 'vận dụng cao'];
const TYPES = { single: 'Bốn lựa chọn', 'true-false': 'Đúng/Sai', numeric: 'Tính toán', short: 'Trả lời ngắn' };
const LETTERS = 'ABCD';
const number = value => String(value).replace('.', ',').replace('-', '−');
const isLesson = id => COMPLETE_LESSONS.some(lesson => lesson.id === id);

export function answerText(q) {
  if (q.type === 'single') { const i = q.options.findIndex(option => option.id === q.answer); return `${LETTERS[i]}. ${q.options[i].text}`; }
  if (q.type === 'true-false') return q.statements.map((s, i) => `${'abcd'[i]}) ${s.answer ? 'Đúng' : 'Sai'}`).join(', ');
  return q.type === 'numeric' ? `${number(q.answer)}${q.unit ? ` ${q.unit}` : ''}` : q.accepted[0];
}
const guidance = q => `<p>${html(q.explanation)}</p>${q.type === 'true-false' ? `<ul>${q.statements.map((s, i) => `<li>${'abcd'[i]}) ${html(s.explanation || '')}</li>`).join('')}</ul>` : ''}`;
const body = q => q.type === 'single' ? `<ol class="sheet-options">${q.options.map((option, i) => `<li><b>${LETTERS[i]}.</b> ${html(option.text)}</li>`).join('')}</ol>`
  : q.type === 'true-false' ? `<table class="sheet-tf"><thead><tr><th>Nhận định</th><th>Đúng</th><th>Sai</th></tr></thead><tbody>${q.statements.map((s, i) => `<tr><td>${'abcd'[i]}) ${html(s.text)}</td><td></td><td></td></tr>`).join('')}</tbody></table>`
    : `<p class="sheet-line">Trả lời: <span></span>${q.unit ? ` ${html(q.unit)}` : ''}</p>`;
const place = task => task.type === 'simulation'
  ? { href: `#/simulation/${task.id}`, kind: 'Mô phỏng', name: SimulationRegistry.get(task.id)?.title }
  : task.type === 'field' ? { href: `#/field/${task.id}`, kind: 'Field 3D', name: PRESETS[task.id].title }
  : { href: `#/lab/${task.id}`, kind: 'Thí nghiệm', name: LAB_EXPERIMENTS.find(item => item.id === task.id)?.title };

/** Printable worksheet and one-question-at-a-time projection. Nothing is sent or stored. */
export function mount(main) {
  const wanted = location.hash.split('?')[0].split('/')[2];
  let grade = isLesson(wanted) ? COMPLETE_LESSONS.find(lesson => lesson.id === wanted).grade : 10;
  let lesson = isLesson(wanted) ? wanted : 'all', level = 'all', type = 'all', key = false, slide = 0, revealed = false;
  const picked = new Set(), tasks = new Set(), abort = new AbortController();
  const lessonsOf = () => COMPLETE_LESSONS.filter(item => item.grade === grade);
  const pool = () => QUESTION_BANK.filter(q => q.grade === grade && (lesson === 'all' || q.lessonId === lesson) && (level === 'all' || q.level === level) && (type === 'all' || q.type === type));
  const chosen = () => QUESTION_BANK.filter(q => picked.has(q.id));
  const taskList = () => (lesson === 'all' ? [] : tasksForLesson(lesson)).map((task, i) => ({ ...task, key: `${lesson}/${i}` }));
  const chosenTasks = () => [...tasks].map(item => { const [id, i] = item.split('/'); return tasksForLesson(id)[i]; });
  const select = (name, label, items, value) => `<label class="field"><span>${label}</span><select data-pick="${name}">${items.map(([id, text]) => `<option value="${html(String(id))}"${String(id) === String(value) ? ' selected' : ''}>${html(text)}</option>`).join('')}</select></label>`;

  main.innerHTML = `<div class="page-heading"><div><h1>Soạn phiếu học tập</h1><p>Chọn bài, nhiệm vụ thí nghiệm và câu hỏi, rồi in, lưu PDF hoặc chiếu từng câu. Phiếu chỉ có trên máy này.</p></div></div>
    <div class="sheet-layout"><section class="sheet-picker" aria-label="Chọn nội dung"><div class="sheet-filters"></div><div class="sheet-lesson"></div><div class="sheet-pool-head"><strong id="sheet-count" role="status"></strong><div><button type="button" class="button" data-random>Chọn giúp 10 câu</button><button type="button" class="button ghost" data-none>Bỏ chọn hết</button></div></div><ul class="sheet-pool"></ul></section>
    <section class="sheet-output" aria-label="Phiếu học tập"><div class="sheet-actions"><button type="button" class="button primary" data-print>In hoặc lưu PDF</button><button type="button" class="button" data-project>Chiếu từng câu</button><label class="sheet-key"><input type="checkbox" data-key> Kèm đáp án và hướng dẫn</label></div><article class="sheet-paper"></article></section></div>
    <dialog class="sheet-slide" aria-label="Chiếu câu hỏi"></dialog>`;
  const $ = selector => main.querySelector(selector), dialog = $('.sheet-slide');

  function renderPicker() {
    $('.sheet-filters').innerHTML = select('grade', 'Lớp', [10, 11, 12].map(g => [g, `Lớp ${g}`]), grade)
      + select('lesson', 'Bài', [['all', 'Tất cả bài'], ...lessonsOf().map(item => [item.id, item.title])], lesson)
      + select('level', 'Mức độ', [['all', 'Mọi mức độ'], ...LEVELS.map(item => [item, item[0].toUpperCase() + item.slice(1)])], level)
      + select('type', 'Dạng câu', [['all', 'Mọi dạng'], ...Object.entries(TYPES)], type);
    $('.sheet-lesson').innerHTML = lesson === 'all' ? '' : `<p><a href="#/learning/${lesson}">Mở bài học</a></p>${taskList().map(task => { const to = place(task); return `<div class="sheet-task"><label><input type="checkbox" data-task="${task.key}"${tasks.has(task.key) ? ' checked' : ''}><span><b>${to.kind}: ${html(to.name)}</b> ${html(task.task)}</span></label><a class="button" href="${to.href}">Mở</a></div>`; }).join('')}`;
    const items = pool();
    $('.sheet-pool').innerHTML = items.map(q => `<li><label><input type="checkbox" data-question="${q.id}"${picked.has(q.id) ? ' checked' : ''}><span>${html(q.prompt)}<small>${TYPES[q.type]} | ${q.level}${TEACHER_REVIEW_PENDING.includes(q.id) ? ' | Chờ giáo viên duyệt' : ''}</small></span></label></li>`).join('') || '<li class="sheet-empty">Không có câu nào khớp. Đổi mức độ hoặc dạng câu.</li>';
  }
  function renderSheet() {
    const questions = chosen(), work = chosenTasks(), titles = [...new Set([...questions.map(q => q.lessonId), ...[...tasks].map(item => item.split('/')[0])])].map(id => COMPLETE_LESSONS.find(item => item.id === id)?.title).filter(Boolean);
    $('#sheet-count').textContent = `Đã chọn ${questions.length} câu, ${work.length} nhiệm vụ`;
    const empty = !questions.length && !work.length;
    $('[data-print]').disabled = empty; $('[data-project]').disabled = empty;
    $('.sheet-paper').innerHTML = empty ? '<p class="sheet-empty">Phiếu còn trống. Đánh dấu câu hỏi hoặc nhiệm vụ ở bên cạnh.</p>' : `<header><h2>Phiếu học tập Vật lí ${grade}</h2><p>${html(titles.length > 3 ? `${titles.slice(0, 3).join('; ')}; …` : titles.join('; '))}</p><p class="sheet-name">Họ và tên: <span></span> Lớp: <span></span></p></header>
      ${work.length ? `<h3>Hoạt động</h3><ol class="sheet-list">${work.map(task => { const to = place(task); return `<li><p><b>${to.kind}: ${html(to.name)}.</b> ${html(task.task)}</p><p>${html(task.look)}</p><p class="sheet-write"></p><p class="sheet-write"></p></li>`; }).join('')}</ol>` : ''}
      ${questions.length ? `<h3>Câu hỏi</h3><ol class="sheet-list">${questions.map(q => `<li><p>${html(q.prompt)}</p>${questionFigure(q)}${body(q)}</li>`).join('')}</ol>` : ''}
      ${key && questions.length ? `<section class="sheet-answers"><h3>Đáp án và hướng dẫn</h3><ol class="sheet-list">${questions.map(q => `<li><p><b>${html(answerText(q))}</b></p>${guidance(q)}</li>`).join('')}</ol></section>` : ''}
      <footer>PhysicsLab, thuộc hệ sinh thái EduLab. Câu hỏi luyện tập tự biên soạn, không phải đề thi chính thức; giáo viên cần duyệt trước khi dùng để đánh giá.</footer>`;
  }
  const slides = () => [...chosenTasks().map(task => { const to = place(task); return { head: `${to.kind}: ${to.name}`, prompt: task.look, extra: `<p>${html(task.task)}</p><p><a class="button primary" href="${to.href}">Mở để quan sát</a></p>`, answer: null }; }),
    ...chosen().map(q => ({ head: `${TYPES[q.type]}, ${q.level}`, prompt: q.prompt, extra: questionFigure(q) + (q.type === 'numeric' || q.type === 'short' ? '' : body(q)), answer: `<p class="slide-answer">${html(answerText(q))}</p>${guidance(q)}` }))];
  function renderSlide() {
    const all = slides(), item = all[slide];
    dialog.innerHTML = `<header><span>${slide + 1}/${all.length} | ${html(item.head)}</span><button type="button" class="button" data-close>Đóng</button></header><div class="slide-body"><h2>${html(item.prompt)}</h2>${item.extra}${item.answer ? `<div aria-live="polite">${revealed ? item.answer : ''}</div>` : ''}</div><footer><button type="button" class="button" data-step="-1"${slide ? '' : ' disabled'}>Câu trước</button>${item.answer ? `<button type="button" class="button primary" data-reveal>${revealed ? 'Ẩn đáp án' : 'Hiện đáp án'}</button>` : ''}<button type="button" class="button" data-step="1"${slide < all.length - 1 ? '' : ' disabled'}>Câu tiếp</button></footer>`;
  }
  const step = by => { const next = slide + by; if (next < 0 || next >= slides().length) return; slide = next; revealed = false; renderSlide(); };

  main.addEventListener('change', event => {
    const { pick, question, task } = event.target.dataset, value = event.target.value;
    if (pick) {
      if (pick === 'grade') { grade = Number(value); lesson = 'all'; picked.clear(); tasks.clear(); } // one sheet, one grade
      if (pick === 'lesson') lesson = value; if (pick === 'level') level = value; if (pick === 'type') type = value;
      renderPicker(); renderSheet(); main.querySelector(`[data-pick="${pick}"]`).focus(); return;
    }
    const set = question ? picked : task ? tasks : null;
    if (set) { set[event.target.checked ? 'add' : 'delete'](question || task); renderSheet(); }
    if (event.target.matches('[data-key]')) { key = event.target.checked; renderSheet(); }
  }, { signal: abort.signal });
  main.addEventListener('click', event => {
    const hit = selector => event.target.closest(selector);
    if (hit('[data-random]')) { buildRevisionTest(pool().filter(q => !picked.has(q.id)), 10).forEach(q => picked.add(q.id)); renderPicker(); renderSheet(); }
    if (hit('[data-none]')) { picked.clear(); tasks.clear(); renderPicker(); renderSheet(); }
    if (hit('[data-print]')) { document.body.classList.add('sheet-printing'); window.print(); }
    if (hit('[data-project]')) { slide = 0; revealed = false; renderSlide(); dialog.showModal(); }
    if (hit('[data-close]')) dialog.close();
    if (hit('[data-reveal]')) { revealed = !revealed; renderSlide(); dialog.querySelector('[data-reveal]').focus(); }
    if (hit('[data-step]')) { const by = hit('[data-step]').dataset.step; step(Number(by)); (dialog.querySelector(`[data-step="${by}"]:not(:disabled)`) || dialog.querySelector('[data-close]')).focus(); }
  }, { signal: abort.signal });
  dialog.addEventListener('keydown', event => { if (event.key === 'ArrowRight') step(1); if (event.key === 'ArrowLeft') step(-1); }, { signal: abort.signal });
  window.addEventListener('afterprint', () => document.body.classList.remove('sheet-printing'), { signal: abort.signal });
  renderPicker(); renderSheet();
  return () => { abort.abort(); document.body.classList.remove('sheet-printing'); };
}
