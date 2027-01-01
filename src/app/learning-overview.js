import { escapeHtml } from './icons.js';
import { filterLearningCatalog } from '../core/learning-catalog.js';
import { topicsToReview, wrongRevisionQuestions } from '../core/revision-engine.js';
import { tasksForLesson } from '../data/learning/lesson-tasks.js';
import { chapter, cutout, paper } from '../data/phenomena.js';
import { THPT_GRADES, THPT_SOURCE } from '../data/thpt-program.js';

const html=escapeHtml;
// Remember the selected class/topic while switching between a reader and the catalog.
let lastFilters={grade:'10',topic:'all',query:''};
const gradeLabel = grade => grade === 'all' ? 'Tất cả lớp' : `Lớp ${grade}`;
/** One visible path: grade → topic → complete reader. Legacy adventures remain optional. */
export function mountLearningOverview(main, { catalog, legacy, learningStore, progress, contents = [], questions = [] }) {
  const learningData=learningStore.get(),attempts=learningData.attempts;
  const started=item=>Boolean(learningData.notes[item.id]||learningData.practiceWrong[item.id]);
  const tested=catalog.filter(item=>attempts[item.id]),wrong=wrongRevisionQuestions(questions,learningData);
  const topics=topicsToReview(contents,questions,learningData).slice(0,3);
  const savedId=progress.get().sessions['learning-active']?.setup?.lessonId;
  const recent=catalog.find(item=>item.id===savedId);
  const wanted=/[?&]grade=(10|11|12)\b/.exec(globalThis.location?.hash||'')?.[1];   // the class chosen on the home page
  let filters=wanted?{grade:wanted,topic:'all',query:''}:{...lastFilters};
  // Next lesson: the first untested one after the lesson opened last, in the same class.
  const sameGrade=catalog.filter(item=>item.grade===(recent?.grade??Number(filters.grade)));
  const next=[...sameGrade.slice(sameGrade.indexOf(recent)+1),...sameGrade].find(item=>!attempts[item.id]&&item!==recent);
  const revisionLink=x=>`#/learning/revision?grade=${x.grade}&topic=${encodeURIComponent(x.topic)}&mode=wrong`;
  const summary=tested.length||wrong.length?`<section class="learning-progress" aria-label="Tiến độ học tập"><dl><div><dt>Đã kiểm tra</dt><dd>${tested.length}/${catalog.length} bài</dd></div><div><dt>Đang học</dt><dd>${catalog.filter(item=>!attempts[item.id]&&started(item)).length} bài</dd></div><div><dt>Câu cần làm lại</dt><dd>${wrong.length} câu</dd></div></dl><div class="learning-progress-next">${topics.length?`<p><strong>Nên ôn:</strong> ${topics.map(x=>`<a href="${html(revisionLink(x))}">${html(x.topic)} (lớp ${x.grade}, ${x.count} câu)</a>`).join(' ')}</p>`:''}${next?`<p><strong>Bài tiếp theo:</strong> <a href="#/learning/${html(next.id)}">${html(next.title)}</a></p>`:''}</div></section>`:'';
  const gradeLessonNumbers = new Map();
  for (const grade of THPT_GRADES) {
    let idx = 0;
    for (const item of catalog) {
      if (item.grade === grade) {
        idx += 1;
        gradeLessonNumbers.set(item.id, idx);
      }
    }
  }
  main.innerHTML=`<header class="learning-home-heading">
    <div>
      <h1>Học Vật lí THPT</h1>
      <p>Chọn lớp, chọn chương và mở bài học. Lí thuyết, ví dụ, thí nghiệm và luyện tập ở cùng một nơi.</p>
    </div>
    <div class="learning-home-actions">
      <a class="button primary" href="#/learning/revision">Ôn tập và kiểm tra</a>
      ${recent?`<a class="button secondary" href="#/learning/${html(recent.id)}">Tiếp tục: ${html(recent.title)}</a>`:''}
    </div>
  </header>
  ${summary}
  <section class="learning-home-browser" aria-label="Danh mục bài học lớp 10 đến lớp 12">
    <div class="learning-home-grade-tabs" role="group" aria-label="Lọc chương trình theo lớp">${[...THPT_GRADES,'all'].map(grade=>`<button type="button" data-learning-grade="${grade}" aria-pressed="${filters.grade===String(grade)}">${gradeLabel(grade)} <span>${grade==='all'?catalog.length:catalog.filter(x=>x.grade===grade).length}</span></button>`).join('')}</div>
    <div class="learning-home-filters">
      <label for="learning-search"><span class="sr-only">Tìm bài học</span><input id="learning-search" type="search" autocomplete="off" placeholder="Tìm bài học (ví dụ: dao động, lực từ, nhiệt lượng...)"></label>
      <label for="learning-topic"><span class="sr-only">Chủ đề</span><select id="learning-topic" aria-label="Chủ đề"><option value="all">Tất cả chủ đề</option></select></label>
      <div class="learning-home-result-head"><p id="learning-filter-count" aria-live="polite" role="status"></p><button type="button" id="learning-reset">Đặt lại</button></div>
    </div>
    <div class="learning-home-results" id="learning-results"></div>
    <p class="learning-filter-empty" id="learning-filter-empty" hidden>Không có bài học phù hợp. Hãy thử từ khóa khác hoặc chọn Tất cả lớp.</p>
  </section>
  <section class="learning-home-explore" aria-label="Khám phá nhanh"><details><summary><span><strong>16 hoạt động khám phá nhanh</strong><small>Dự đoán → mô phỏng → quan sát → kiểm tra, dành cho thực hành ngắn.</small></span></summary><div class="learning-home-explore-links">${legacy.map(x=>`<a href="#/learning/explore-${html(x.id)}" data-explore="${html(x.id)}">${html(x.title)} <small>· Lớp ${x.grade}</small></a>`).join('')}</div></details></section>
  <p class="thpt-course-note">Định hướng chương trình: <a target="_blank" rel="noopener noreferrer" href="${THPT_SOURCE.url}">${html(THPT_SOURCE.name)}</a>. Các bài đã có nội dung nhưng chưa được giáo viên phản biện độc lập; số bài không phải chứng nhận đã nghiệm thu học thuật.</p>`;
  const search=main.querySelector('#learning-search');
  const topic=main.querySelector('#learning-topic');
  const list=main.querySelector('#learning-results');
  const count=main.querySelector('#learning-filter-count');
  const empty=main.querySelector('#learning-filter-empty');
  const buttons=[...main.querySelectorAll('[data-learning-grade]')];
  const heading=group=>{const {topic,grade}=group[0],[strand,kind,id]=chapter(topic);return `<div class="learning-home-topic-heading" ${paper(strand)}><h3>${html(topic)}</h3><span>${filters.grade==='all'?`Lớp ${grade}, `:''}${group.length} bài</span>${id?cutout(kind,id):''}</div>`;};
  function render(animate=true) {
    buttons.forEach(button=>{button.setAttribute('aria-pressed',String(button.dataset.learningGrade===filters.grade));});
    const topics=[...new Set(catalog.filter(x=>filters.grade==='all'||String(x.grade)===filters.grade).map(x=>x.topic))];
    if (filters.topic!=='all'&&!topics.includes(filters.topic)) filters.topic='all';
    lastFilters={...filters};
    topic.innerHTML=`<option value="all">Tất cả chủ đề</option>${topics.map(x=>`<option value="${html(x)}">${html(x)}</option>`).join('')}`;
    topic.value=filters.topic;
    const visible=filterLearningCatalog(catalog,filters);
    count.textContent=`${visible.length} trong ${catalog.length} bài`;
    empty.hidden=visible.length>0;
    const groups=new Map();
    for(const item of visible){const key=`${item.grade}||${item.topic}`;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item);}
    // Typing re-renders on every keystroke; only filter changes replay the card entrance.
    list.classList.toggle('no-enter',!animate);
    list.innerHTML=[...groups.values()].map(group=>`<section class="learning-home-topic" aria-label="${html(group[0].topic)} — Lớp ${group[0].grade}">${heading(group)}<div class="learning-home-cards">${group.map(item=>{const attempt=attempts[item.id];const lessonNum=String(gradeLessonNumbers.get(item.id)).padStart(2,'0');const meta=tasksForLesson(item.id)[0]?.task||(item.hasExperiment?'Có bài thực hành kèm theo':'');const stateText=attempt?`Đã kiểm tra ${attempt.score}%`:started(item)?'Đang học':'';return `<a class="learning-home-card" href="#/learning/${html(item.id)}" data-lesson="${html(item.id)}"><span class="learning-row-num">${lessonNum}</span><span class="learning-row-body"><strong>${html(item.title)}</strong>${meta?`<span class="learning-home-card-meta">${html(meta)}</span>`:''}</span>${stateText?`<span class="learning-card-state ${attempt?'is-done':'is-started'}">${stateText}</span>`:''}</a>`;}).join('')}</div></section>`).join('');
    list.querySelectorAll('[data-lesson]').forEach(link=>link.addEventListener('click',()=>progress.session('learning-active',{setup:{lessonId:link.dataset.lesson}})));
  }
  buttons.forEach(button=>button.addEventListener('click',()=>{filters.grade=button.dataset.learningGrade;filters.topic='all';render();}));
  search.value=filters.query;
  search.addEventListener('input',()=>{filters.query=search.value;render(false);});
  topic.addEventListener('change',()=>{filters.topic=topic.value;render();});
  main.querySelector('#learning-reset').addEventListener('click',()=>{filters={grade:'all',topic:'all',query:''};search.value='';render();search.focus();});
  render();
}
