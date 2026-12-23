import {escapeHtml} from './icons.js';
import {mountLessonAssessment} from './lesson-assessment.js';
import {buildRevisionTest,revisionPool,revisionTopics,wrongRevisionQuestions} from '../core/revision-engine.js';

const LEVELS=[['all','Mọi mức độ'],['nhận biết','Nhận biết'],['thông hiểu','Thông hiểu'],['vận dụng','Vận dụng'],['vận dụng cao','Vận dụng cao']];
const COUNTS=[10,20,30];
const options=(items,selected)=>items.map(([value,label])=>`<option value="${escapeHtml(value)}" ${String(value)===String(selected)?'selected':''}>${escapeHtml(label)}</option>`).join('');
// Questions already shown in this visit; the last saved test adds its own, so a new test starts with other questions.
const shown=new Set();

export function mountRevisionHome(root,{contents,questions,store,progress,start={}}){
 let grade=[10,11,12].includes(Number(start.grade))?Number(start.grade):10,topic=start.topic&&revisionTopics(contents,grade).includes(start.topic)?start.topic:'all',level='all',count=10,mode=start.mode==='wrong'?'wrong':'test';
 const render=()=>{
  const data=store.get(),lessons=contents.filter(x=>x.grade===grade&&(topic==='all'||x.topic===topic));
  const pool=revisionPool(contents,questions,{grade,topic,level}),wrong=wrongRevisionQuestions(pool,data);
  const key=`revision-${grade}-${topic==='all'?'all':lessons[0]?.id||'all'}`,attempt=data.attempts[key];
  const recent=new Set([...shown,...Object.keys(attempt?.questionVersions||{})]);
  const selected=mode==='wrong'?wrong.slice(0,30):buildRevisionTest(pool,count,Math.random,recent);
  if(mode==='test')selected.forEach(question=>shown.add(question.id));
  const size=Math.min(count,pool.length);
  root.innerHTML=`<section class="revision-home"><header><h2>Ôn tập theo lớp và chủ đề</h2><p>Chọn phạm vi rồi làm đề. Đề mới ưu tiên câu em chưa gặp; kết quả lưu trên thiết bị này.</p></header><div class="revision-filters"><label>Lớp<select data-revision-grade>${options([10,11,12].map(x=>[x,`Lớp ${x}`]),grade)}</select></label><label>Chủ đề<select data-revision-topic>${options([['all','Tất cả chủ đề'],...revisionTopics(contents,grade).map(x=>[x,x])],topic)}</select></label><label>Mức độ<select data-revision-level>${options(LEVELS,level)}</select></label><label>Số câu<select data-revision-count>${options(COUNTS.map(x=>[x,`${x} câu`]),count)}</select></label></div><div class="revision-body"><section class="revision-summary"><h3>Kiến thức và công thức trọng tâm</h3>${lessons.map(x=>`<details><summary>${escapeHtml(x.title)}</summary><ul>${x.summary.points.map(p=>`<li>${escapeHtml(p)}</li>`).join('')}</ul><p class="lesson-formula"><strong>${escapeHtml(x.summary.formulas.join(' · '))}</strong></p></details>`).join('')}</section><div class="revision-test"><div class="revision-actions"><button type="button" class="button primary" data-revision-mode="test" aria-pressed="${mode==='test'}">${mode==='test'?'Đổi đề khác':'Đề tổng hợp'} (${size} câu)</button><button type="button" class="button secondary" data-revision-mode="wrong" aria-pressed="${mode==='wrong'}" ${wrong.length?'':'disabled'}>Luyện câu sai (${wrong.length})</button></div>${attempt?`<p class="lesson-attempt-summary">Kết quả lịch sử của bộ câu đã làm: ${attempt.score}% · ${attempt.wrong.length} câu cần ôn.</p>`:''}<div class="complete-lesson" data-revision-assessment></div></div></div></section>`;
  const change=(selector,apply)=>root.querySelector(selector).addEventListener('change',event=>{apply(event.target.value);mode='test';render();});
  change('[data-revision-grade]',value=>{grade=Number(value);topic='all';});
  change('[data-revision-topic]',value=>{topic=value;});
  change('[data-revision-level]',value=>{level=value;});
  change('[data-revision-count]',value=>{count=Number(value);});
  root.querySelectorAll('[data-revision-mode]').forEach(button=>button.addEventListener('click',()=>{mode=button.dataset.revisionMode;render();}));
  // Wrong questions are for practice: answers come at once and a mastered question leaves the list.
  if(selected.length)mountLessonAssessment(root.querySelector('[data-revision-assessment]'),{lessonId:mode==='wrong'?`${key}-wrong`:key,questions:selected,progress:mode==='wrong'?{quiz(){}}:progress,store:mode==='wrong'?masteryStore(store,questions):store,initialMode:mode==='wrong'?'practice':'test'});
  else root.querySelector('[data-revision-assessment]').innerHTML=`<p class="learning-filter-empty">${mode==='wrong'?'Chưa có câu sai trong phạm vi này. Hãy làm đề tổng hợp trước.':'Chưa có câu ở mức độ này trong chủ đề đã chọn. Hãy chọn mức độ khác.'}</p>`;
 };
 render();
}
// A corrected answer clears the question wherever it was recorded: in its lesson and in earlier mixed tests.
function masteryStore(store,questions){
 const lessonOf=new Map(questions.map(q=>[q.id,q.lessonId]));
 return {...store,
  get:()=>({...store.get(),attempts:{},history:{}}),
  record:()=>null,
  trackPractice(_,questionId,correct){
   const data=store.get(),places=new Set([lessonOf.get(questionId)]);
   for(const [place,ids] of Object.entries({...Object.fromEntries(Object.entries(data.attempts).map(([place,x])=>[place,x.wrong])),...data.practiceWrong}))if(ids.includes(questionId))places.add(place);
   for(const place of places)store.trackPractice(place,questionId,correct);
  }};
}
