import { escapeHtml } from './icons.js';
import { mountLessonAssessment } from './lesson-assessment.js';
import { LAB_QUESTIONS, SIMULATION_QUESTIONS, chapter, cutout, paper } from '../data/phenomena.js';
import { tasksForLesson } from '../data/learning/lesson-tasks.js';
import { installLessonNoteAutosave } from '../core/note-autosave.js';

const strandOf = (type, id) => type === 'field' ? (id === 'wire' ? 'magnetism' : 'electricity') : (type === 'lab' ? LAB_QUESTIONS : SIMULATION_QUESTIONS)[id].strand;
const list = items => `<ul>${items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;

export function mountLessonReader(root, { content, questions, progress, store }) {
  if (!content) {
    root.innerHTML = '<aside class="lesson-coverage-notice"><strong>Bài khám phá tương tác</strong><p>Bài này có quy trình dự đoán–thử nghiệm–kiểm tra, chưa thuộc dạng bài đọc đầy đủ.</p></aside>';
    return;
  }

  const tasks = tasksForLesson(content.id), [strand, kind, pictureId] = chapter(content.topic);
  const taskLink = ({ type, id, task, look }) => `<a class="lesson-media-link" href="#/${type}/${escapeHtml(id)}"><span class="lesson-media-picture" ${paper(strandOf(type, id))}>${cutout(type === 'simulation' ? 'sim' : type, id)}</span><span class="lesson-media-copy"><strong>${{ lab: 'Thí nghiệm', field: 'Field 3D', simulation: 'Mô phỏng' }[type]}: ${escapeHtml(task)}</strong><small>Trả lời: ${escapeHtml(look)}</small></span><span class="lesson-media-arrow" aria-hidden="true">→</span></a>`;
  const mediaLinks = [
    ...tasks.map(taskLink),
    content.experiment.stationUrl
      ? `<a class="lesson-media-link" href="${escapeHtml(content.experiment.stationUrl)}"><span class="lesson-media-copy"><strong>Mở trạm thực nghiệm</strong><small>Thực hành theo quy trình trạm</small></span><span class="lesson-media-arrow" aria-hidden="true">→</span></a>`
      : ''
  ].filter(Boolean).join('');

  // A suggestion, not a gate: every step stays open at any time.
  const path = [['lesson-theory', 'Hiểu kiến thức'], tasks.some(x => x.type === 'simulation') && ['lesson-practice', 'Quan sát mô phỏng'], ['lesson-practice', tasks.some(x => x.type === 'lab') ? 'Thử nghiệm' : 'Làm hoạt động'], ['lesson-exercises', 'Làm bài và xem phản hồi'], ['lesson-summary', 'Tự tóm tắt']].filter(Boolean);

  root.innerHTML = `<article class="complete-lesson">
    <nav class="lesson-toc" aria-label="Mục lục bài học">
      <button type="button" data-lesson-anchor="lesson-objectives" aria-current="location">Mục tiêu</button>
      <button type="button" data-lesson-anchor="lesson-theory">Kiến thức</button>
      <button type="button" data-lesson-anchor="lesson-examples">Ví dụ</button>
      <button type="button" data-lesson-anchor="lesson-practice">Thực nghiệm</button>
      <button type="button" data-lesson-anchor="lesson-exercises">Luyện tập</button>
      <button type="button" data-lesson-anchor="lesson-summary">Tổng kết</button>
    </nav>
    <div class="lesson-body">
      <header class="lesson-article-header" ${paper(strand)}>
        <span class="lesson-kicker">Vật lí lớp ${content.grade} · ${escapeHtml(content.topic)}</span>
        <h2>${escapeHtml(content.title)}</h2>
        <p class="lesson-meta">Thời lượng dự kiến: khoảng ${content.duration} phút</p>${pictureId ? cutout(kind, pictureId) : ''}
      </header>
      <nav class="lesson-path" aria-label="Gợi ý cách học bài này">
        <ol>${path.map(([anchor, label]) => `<li><button type="button" data-lesson-jump="${anchor}">${label}</button></li>`).join('')}</ol>
      </nav>
      <section id="lesson-objectives">
        <h3>Mục tiêu và chuẩn bị</h3>
        ${list(content.objectives)}
        <h4>Kiến thức cần có</h4>
        ${list(content.prerequisites)}
        <dl class="lesson-quantities">${content.quantities.map(q => `<div class="lesson-quantity-row"><dt><var>${escapeHtml(q.symbol)}</var></dt><dd>${escapeHtml(q.name)} <span class="lesson-quantity-unit">(${escapeHtml(q.unit)})</span></dd></div>`).join('')}</dl>
        <aside class="lesson-warmup">
          <strong>Khởi động</strong>
          <p>${escapeHtml(content.warmup.scenario)}</p>
          <p class="lesson-warmup-question">${escapeHtml(content.warmup.question)}</p>
        </aside>
      </section>
      <section id="lesson-theory">
        <h3>Kiến thức trọng tâm</h3>
        ${content.theory.map(section => `<section class="lesson-theory-block">
          <h4>${escapeHtml(section.title)}</h4>
          ${section.paragraphs.map(p => `<p>${escapeHtml(p)}</p>`).join('')}
          ${section.formula ? `<div class="lesson-formula"><strong>${escapeHtml(section.formula.expression)}</strong><span class="lesson-formula-cond">Điều kiện áp dụng: ${escapeHtml(section.formula.conditions)}</span></div>` : ''}
          <details class="lesson-misconceptions"><summary>Sai lầm thường gặp</summary>${list(section.misconceptions)}</details>
        </section>`).join('')}
      </section>
      <section id="lesson-examples">
        <h3>Ví dụ giải mẫu</h3>
        ${content.examples.map((example, index) => `<details class="worked-example" ${index === 0 ? 'open' : ''}>
          <summary>Ví dụ ${index + 1}. ${escapeHtml(example.title)}</summary>
          <div class="worked-example-body">
            <p><strong>Đề bài:</strong> ${escapeHtml(example.problem)}</p>
            <p><strong>Phân tích:</strong> ${escapeHtml(example.analysis)}</p>
            <ol class="worked-steps">${example.steps.map(step => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
            <p class="worked-answer"><strong>Đáp số:</strong> ${escapeHtml(example.answer)}</p>
            <p class="worked-meaning">${escapeHtml(example.meaning)}</p>
          </div>
        </details>`).join('')}
      </section>
      <section id="lesson-practice" class="lesson-experiment">
        <h3>Thí nghiệm và quan sát</h3>
        <p><strong>Mục tiêu:</strong> ${escapeHtml(content.experiment.goal)}</p>
        <p><strong>Dự đoán:</strong> ${escapeHtml(content.experiment.prediction)}</p>
        <p><strong>Thiết lập:</strong> ${escapeHtml(content.experiment.setup)}</p>
        <ol class="worked-steps">${content.experiment.steps.map(step => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
        <p><strong>Số đo:</strong> ${escapeHtml(content.experiment.measurements.join(' · '))}</p>
        ${list(content.experiment.questions)}
        ${mediaLinks
          ? `<div class="thpt-program-actions">${mediaLinks}</div>`
          : '<p class="lesson-offline-activity"><strong>Hoạt động không màn hình:</strong> Bài này không gắn liên kết mô phỏng giả; thực hiện trực tiếp theo quy trình trên.</p>'}
        <p><strong>Kết luận cần kiểm chứng:</strong> ${escapeHtml(content.experiment.conclusion)}</p>
      </section>
      <section id="lesson-exercises"><div data-lesson-assessment></div></section>
      <section id="lesson-summary">
        <h3>Tổng kết</h3>
        ${list(content.summary.points)}
        <div class="lesson-formula">
          <strong>${escapeHtml(content.summary.formulas.join(' · '))}</strong>
          <span class="lesson-formula-cond">Chỉ áp dụng khi thỏa các điều kiện đã nêu trong bài.</span>
        </div>
        <h4>Cần tránh</h4>
        ${list(content.summary.mistakes)}
        <label class="lesson-note">Ghi chú của em<textarea maxlength="4000" rows="4" data-lesson-note placeholder="Tự tóm tắt điều em vừa hiểu..."></textarea></label>
        <p data-note-status role="status"></p>
      </section>
    </div>
  </article>`;

  const tocButtons = [...root.querySelectorAll('[data-lesson-anchor]')];
  const setActiveAnchor = id => {
    tocButtons.forEach(btn => {
      if (btn.dataset.lessonAnchor === id) btn.setAttribute('aria-current', 'location');
      else btn.removeAttribute('aria-current');
    });
  };

  const jump = id => {
    setActiveAnchor(id);
    root.querySelector('#' + id)?.scrollIntoView({ block: 'start', behavior: 'auto' });
  };
  tocButtons.forEach(button => button.addEventListener('click', () => jump(button.dataset.lessonAnchor)));
  root.querySelectorAll('[data-lesson-jump]').forEach(button => button.addEventListener('click', () => jump(button.dataset.lessonJump)));

  if (typeof IntersectionObserver === 'function') {
    const sections = tocButtons.map(b => root.querySelector('#' + b.dataset.lessonAnchor)).filter(Boolean);
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActiveAnchor(visible[0].target.id);
    }, { rootMargin: '-18% 0px -68% 0px', threshold: 0 });
    sections.forEach(s => observer.observe(s));
  }

  mountLessonAssessment(root.querySelector('[data-lesson-assessment]'), {
    lessonId: content.id,
    questions,
    progress,
    store
  });

  const note = root.querySelector('[data-lesson-note]');
  const status = root.querySelector('[data-note-status]');
  note.value = store.get().notes[content.id] || '';
  installLessonNoteAutosave({ note, status, store, lessonId: content.id });
}
