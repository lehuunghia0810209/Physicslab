import { EXPLORATION_MISSIONS, applyExplorationPreset } from '../data/exploration-missions.js';
import { guideForSimulation } from '../data/experiment-guides.js';
import '../styles/exploration-studio.css';
import '../styles/sim-compact.css';
import { SIMULATION_STAGE_SELECTORS } from '../core/simulation-stage-layout.js';
import { VisualScene } from '../engines/visual-engine.js';
import { installPresentationFit } from './presentation-fit.js';
import { installPhoneStage, installPhoneTransport } from './phone-stage.js';
import { offerStage } from '../scene3d/index.js';
import { simulationSource } from '../scene3d/sources.js';
const FIELD_SCENE={'electric-field':'dipole','magnetic-field':'circle'};   // the same phenomenon in PhysicsLab Field

/** Classroom-first controls: a reversible visual-focus mode shared by every simulation.
 * Never changes simulation model state, saved sessions, DOM control IDs or graph data.
 */
export function installSimulationStudio(main,id,context,{returnHash=null}={}) {
 const heading=main.querySelector('.page-heading');if(!heading)return()=>{};
 const abort=new AbortController();
 installPresentationFit(main,abort.signal);
 installPhoneStage(main,abort.signal);
 installPhoneTransport(main,abort.signal);
 // Time scrubbers have 1000 fine steps for dragging; arrow keys move 2 % (Page keys 10 %) so keyboard users can reach a moment.
 main.addEventListener('keydown',event=>{
  const s=event.target;if(!(s instanceof HTMLInputElement)||s.type!=='range'||s.id!=='scrubber')return;
  const size={ArrowRight:.02,ArrowUp:.02,ArrowLeft:-.02,ArrowDown:-.02,PageUp:.1,PageDown:-.1}[event.key];if(!size)return;
  event.preventDefault();const min=Number(s.min||0),max=Number(s.max||100);
  s.value=String(Math.min(max,Math.max(min,Number(s.value)+size*(max-min))));s.dispatchEvent(new Event('input',{bubbles:true}));
 },{signal:abort.signal});
 const hints={
  'projectile-motion':'Kéo đầu vectơ hướng phóng để thay đổi góc và tốc độ; quan sát quỹ đạo ngay.',
  'newton':'Kéo mũi tên lực. Khi chạy, so sánh hướng gia tốc và hướng lực tổng hợp.',
  'inclined-plane':'Kéo để thay đổi độ nghiêng; theo dõi lực và vị trí của vật.',
  'friction':'Kéo lực để tìm thời điểm vật bắt đầu trượt.',
  'work-energy':'Kéo vật trên đường để chọn quãng đường thí nghiệm; chạy để quan sát công và động năng.',
  'momentum-collision':'Kéo từng xe để thay vận tốc đầu, rồi quan sát trước và sau va chạm.',
  'spring-oscillation':'Kéo vật và quan sát li độ thay đổi theo thời gian.',
  'simple-pendulum':'Kéo quả nặng rồi thả; so chu kì đo được với công thức góc nhỏ.',
  'wave-on-string':'Kéo dây lên xuống; quan sát nút, bụng và bước sóng.',
  'electric-circuits':'Chọn linh kiện, kéo lên bàn và nối hai đầu tròn để tự tạo mạch điện.',
  'electric-field':'Di chuyển điện tích và đầu dò trên mặt phẳng.',
  'magnetic-field':'Thay đổi hướng vận tốc để quan sát lực Lorentz.',
  lens:'Kéo vật lại gần hoặc ra xa thấu kính, quan sát ảnh.',
  'ideal-gas':'Kéo piston để thay đổi thể tích; theo dõi va chạm của phân tử.'
 };
 const guide=guideForSimulation(id);
 const bar=document.createElement('section');
 bar.className='simulation-studio-bar';bar.setAttribute('aria-label','Điều khiển bàn mô phỏng');
 bar.innerHTML=`<div class="simulation-studio-caption"><p>${hints[id]||guide?.[0]||'Thử thay đổi một đại lượng và quan sát hiện tượng.'}</p></div><div class="simulation-studio-actions">${returnHash?`<a class="button secondary" data-return-lesson href="${returnHash}">Quay lại bài học</a>`:''}<button type="button" class="button ghost" data-studio-graphs>Xem đồ thị</button><button type="button" class="button ghost" data-studio-help>Các bước khám phá</button></div>`;
 const mission=EXPLORATION_MISSIONS[id];
 if(mission){
   const missionSection=document.createElement('section');
   missionSection.className='studio-discovery';
   missionSection.setAttribute('aria-label','Thử thách khám phá vật lý');
   missionSection.innerHTML=`<h2>Thử một tình huống</h2><div class="studio-presets" role="group" aria-label="Tình huống thí nghiệm">${mission.presets.map(([label],i)=>`<button class="studio-preset" type="button" data-scenario="${i}" aria-pressed="false">${label}</button>`).join('')}</div><details class="studio-prediction"><summary><span>Dự đoán trước khi thử</span> <b class="studio-question">${mission.question}</b></summary><div class="studio-choices" role="group" aria-label="Chọn dự đoán">${mission.choices.map((answer,i)=>`<button type="button" data-answer="${i}">${answer}</button>`).join('')}</div><p class="studio-feedback" role="status" aria-live="polite">Hãy chọn dự đoán, rồi kiểm chứng trên mô phỏng.</p></details>${mission.labLink?'<a href="#/lab" class="studio-lab-link">Sang phòng thí nghiệm để lắp mạch tự do</a>':''}`;
   bar.append(missionSection);
   missionSection.addEventListener('click',event=>{
     const preset=event.target.closest('[data-scenario]');
     if(preset){
       const n=Number(preset.dataset.scenario);
       const count=applyExplorationPreset(main,mission.presets[n][1]);
       if(count){
         missionSection.querySelectorAll('[data-scenario]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===preset)));
         const play=main.querySelector('#play');
         if(play && !play.disabled && !(/tạm dừng/i.test(play.textContent))) play.click();
       }
     }
     const answer=event.target.closest('[data-answer]');
     if(answer){
       const ok=Number(answer.dataset.answer)===mission.correct;
       const feedback=missionSection.querySelector('.studio-feedback');
       feedback.textContent=`${ok?'Đúng rồi!':'Hãy thử và đối chiếu:'} ${mission.why}`;
       feedback.dataset.answerStatus=ok?'correct':'review';
       missionSection.querySelectorAll('[data-answer]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===answer)));
     }
   },{signal:abort.signal});
 }
 const previousGuide=main.querySelector('.experiment-guide');
 (previousGuide||heading).insertAdjacentElement('afterend',bar);
 // Mode switch sits directly above the scene so it is reachable on phones without scrolling past it.
 const toolbar=document.createElement('div');
 toolbar.className='sim-stage-toolbar';
 toolbar.innerHTML=`<div class="sim-mode-switch" role="group" aria-label="Chế độ mô phỏng"><button type="button" data-sim-mode="explore" aria-pressed="true" title="Không gian lớn, ít bảng số">Khám phá</button><button type="button" data-sim-mode="analyze" aria-pressed="false" title="Đồ thị, bảng dữ liệu, phép đo và so sánh">Phân tích</button></div><button type="button" class="sim-hint-toggle" data-sim-hints aria-pressed="true" title="Ẩn/hiện chữ hướng dẫn kéo thả trên cảnh; số đo và cảnh báo luôn hiển thị">Nhãn gợi ý</button><button type="button" class="sim-focus-toggle" data-studio-focus aria-pressed="false">Chỉ xem cảnh</button>`;
 const stage=main.querySelector(SIMULATION_STAGE_SELECTORS[id]||'.page-heading');
 const legacyScene=!context.visualScene&&stage?new VisualScene({root:stage,id:`${id}-adapter`}).mount():null;
 if(legacyScene){
  context.visualScene=legacyScene;
  if(stage.dataset)stage.dataset.pveCompatibility='legacy-adapter';
 }
 (stage||heading).insertAdjacentElement(stage?'beforebegin':'afterend',toolbar);
 // Hint labels ("KÉO …") can be hidden for a clean view; readouts, units and warnings are never hidden.
 const HINTS_KEY='physicslab.simulation-hints';
 const hintsButton=toolbar.querySelector('[data-sim-hints]');
 const setHints=(on,persist=true)=>{
  main.classList.toggle('sim-hide-hints',!on);hintsButton.setAttribute('aria-pressed',String(on));
  if(persist){try{localStorage.setItem(HINTS_KEY,on?'on':'off');}catch{/* storage unavailable */}}
 };
 let hintsOn=true;try{hintsOn=localStorage.getItem(HINTS_KEY)!=='off';}catch{/* storage unavailable */}
 setHints(hintsOn,false);
 hintsButton.addEventListener('click',()=>setHints(hintsButton.getAttribute('aria-pressed')!=='true'),{signal:abort.signal});
 // Step: advance the model's own timeline by 1% through the scrubber, the same path dragging it uses.
 const play=main.querySelector('#play'),scrubber=main.querySelector('#scrubber');
 if(play&&scrubber&&scrubber.max==='1000'){
  const stepButton=document.createElement('button');
  stepButton.type='button';stepButton.className='button secondary';stepButton.dataset.simStep='';
  stepButton.textContent='Bước';stepButton.title='Dừng và tiến một bước thời gian (1% quá trình)';
  stepButton.setAttribute('aria-label','Tiến một bước thời gian');
  play.insertAdjacentElement('afterend',stepButton);
  stepButton.addEventListener('click',()=>{
   if(context.activeSimulation?.()?.state?.playing)play.click();
   scrubber.value=String(Math.min(1000,Number(scrubber.value)+10));
   scrubber.dispatchEvent(new Event('input',{bubbles:true}));
   scrubber.dispatchEvent(new Event('change',{bubbles:true}));
  },{signal:abort.signal});
 }
 const teacher=document.createElement('section');
 teacher.className='teacher-studio';teacher.setAttribute('aria-label','Teacher Studio');
 teacher.innerHTML=`<div class="teacher-studio-heading"><div><h2>Điều phối tiết học</h2><p>Lưu cấu hình hiện tại, dừng tại điểm cần phân tích và chọn lớp thông tin học sinh nhìn thấy.</p></div><div class="teacher-studio-actions"><button type="button" class="button secondary" data-teacher-save>Lưu cấu hình</button><button type="button" class="button secondary" data-teacher-restore>Khôi phục</button><button type="button" class="button primary" data-teacher-pause>Dừng để phân tích</button>${FIELD_SCENE[id]?`<a class="button secondary" href="#/field/${FIELD_SCENE[id]}?mode=present">Trình chiếu bằng Field 3D</a>`:''}</div></div><fieldset class="teacher-visibility"><legend>Lớp hiển thị</legend>${[['measurements','Số đo'],['vectors','Vectơ'],['graphs','Đồ thị'],['explanations','Giải thích']].map(([key,label])=>`<label><input type="checkbox" data-teacher-layer="${key}" checked> ${label}</label>`).join('')}</fieldset><p class="teacher-studio-status" data-teacher-status role="status" aria-live="polite">Cấu hình được lưu riêng trên trình duyệt này.</p>`;
 bar.insertAdjacentElement('afterend',teacher);
 const teacherStatus=teacher.querySelector('[data-teacher-status]');
 const setupId=`teacher-${id}`;
 const editableControls=()=>[...main.querySelectorAll('input[id],select[id]')].filter(control=>control.id!=='scrubber'&&control.type!=='file'&&/^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/.test(control.id));
 teacher.querySelector('[data-teacher-save]').addEventListener('click',()=>{
   const controls={};
   for(const control of editableControls()){
     if(control.type==='number'&&control.value==='')continue;
     controls[control.id]=control.type==='checkbox'?(control.checked?1:0):control.type==='range'||control.type==='number'?Number(control.value):control.value;
   }
   if(!Object.keys(controls).length){teacherStatus.textContent='Bàn lắp mạch tự lưu cấu hình liên tục trên thiết bị này.';return;}
   context.progress.session(setupId,{setup:{controls}});
   teacherStatus.textContent=`Đã lưu ${Object.keys(controls).length} thiết lập cho mô phỏng này.`;
 },{signal:abort.signal});
 teacher.querySelector('[data-teacher-restore]').addEventListener('click',()=>{
   const controls=context.progress.get().sessions[setupId]?.setup?.controls;
   if(!controls){teacherStatus.textContent=editableControls().length?'Chưa có cấu hình đã lưu cho mô phỏng này.':'Bàn lắp mạch đã tự khôi phục cấu hình gần nhất trên thiết bị này.';return;}
   let restored=0;
   for(const [controlId,value] of Object.entries(controls)){
     const control=document.getElementById(controlId);
     if(!control||!main.contains(control))continue;
     if(control.type==='checkbox')control.checked=Boolean(value);else control.value=String(value);
     control.dispatchEvent(new Event('input',{bubbles:true}));
     control.dispatchEvent(new Event('change',{bubbles:true}));
     restored++;
   }
   teacherStatus.textContent=`Đã khôi phục ${restored} thiết lập.`;
 },{signal:abort.signal});
 const topPause=document.createElement('button');topPause.type='button';topPause.className='button secondary teacher-top-pause';topPause.textContent='Dừng để phân tích';
 topPause.title='Giáo viên: dừng mô hình tại thời điểm hiện tại (cùng nút trong phần Điều phối tiết học)';
 toolbar.append(topPause);topPause.addEventListener('click',()=>teacher.querySelector('[data-teacher-pause]').click(),{signal:abort.signal});
 teacher.querySelector('[data-teacher-pause]').addEventListener('click',()=>{
   const state=context.activeSimulation?.()?.state;
   const circuitFlow=main.querySelector('#circuit-flow-toggle[aria-pressed="true"]') || (state?.playing ? main.querySelector('[data-play]') : null);
   const pause=main.querySelector('#pause-simulation')||main.querySelector('#play');
   if(circuitFlow){circuitFlow.click();teacherStatus.textContent='Đã dừng dòng điện minh họa để phân tích.';}
   else if(state?.playing&&pause){pause.click();teacherStatus.textContent='Đã dừng mô phỏng tại trạng thái hiện tại.';}
   else teacherStatus.textContent='Mô hình đang đứng yên; có thể bắt đầu phân tích.';
 },{signal:abort.signal});
 teacher.querySelector('.teacher-visibility').addEventListener('change',event=>{
   const layer=event.target.dataset.teacherLayer;
   if(!layer)return;
   main.classList.toggle(`teacher-hide-${layer}`,!event.target.checked);
   const visualLayer={measurements:'measurements',vectors:'vectors'}[layer];
   if(visualLayer)context.visualScene?.setLayerVisibility(visualLayer,event.target.checked);
   // One state for vectors: the simulation's own "show forces" box follows the teacher switch.
   const own=layer==='vectors'&&main.querySelector('#newton-show-forces,#inclined-show-vectors,#pendulum-show-vectors');
   if(own&&own.checked!==event.target.checked){own.checked=event.target.checked;own.dispatchEvent(new Event('change',{bubbles:true}));}
   window.dispatchEvent(new Event('resize'));
 },{signal:abort.signal});
 main.addEventListener('change',event=>{
  if(!event.target.matches?.('#newton-show-forces,#inclined-show-vectors,#pendulum-show-vectors'))return;
  const box=teacher.querySelector('[data-teacher-layer="vectors"]');
  if(box&&box.checked!==event.target.checked){box.checked=event.target.checked;main.classList.toggle('teacher-hide-vectors',!box.checked);context.visualScene?.setLayerVisibility('vectors',box.checked);}
 },{signal:abort.signal});
 // Explore/Analyze only toggles visibility: controls stay mounted, so parameters and model state are kept.
 const MODE_KEY='physicslab.simulation-mode';
 function setMode(mode,persist=true){
  main.classList.toggle('sim-mode-explore',mode==='explore');
  toolbar.querySelectorAll('[data-sim-mode]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.simMode===mode)));
  if(persist){try{localStorage.setItem(MODE_KEY,mode);}catch{/* storage unavailable */}}
  window.dispatchEvent(new Event('resize'));
 }
 let savedMode='explore';
 try{if(localStorage.getItem(MODE_KEY)==='analyze')savedMode='analyze';}catch{/* storage unavailable */}
 setMode(savedMode,false);
 toolbar.querySelector('.sim-mode-switch').addEventListener('click',event=>{const mode=event.target.closest('[data-sim-mode]')?.dataset.simMode;if(mode)setMode(mode);},{signal:abort.signal});
 const focusBtn=toolbar.querySelector('[data-studio-focus]');
 function focus(on) {
  main.classList.toggle('sim-studio-focus',on);
  context.visualScene?.setPresentationMode(on);
  focusBtn.setAttribute('aria-pressed',String(on));
  focusBtn.textContent=on?'Hiện lại điều khiển':'Chỉ xem cảnh';
  window.dispatchEvent(new Event('resize'));
 }
 focusBtn.addEventListener('click',()=>focus(!main.classList.contains('sim-studio-focus')),{signal:abort.signal});
 // Simulations without a graph (circuit bench) do not offer a button that can only apologise.
 if(!main.querySelector('.graphs-section,.mechanics-graphs,.wave-graphs,.gas-graph,.em-graph,.optics-graph,.generic-lab-graph,.graphs-grid,.graph-card'))bar.querySelector('[data-studio-graphs]').hidden=true;
 bar.querySelector('[data-studio-graphs]').addEventListener('click',()=>{
  focus(false);setMode('analyze');
  const target=main.querySelector('.graphs-section,.mechanics-graphs,.wave-graphs,.gas-graph,.em-graph,.optics-graph,.generic-lab-graph,.graphs-grid,.graph-card');
  if(target)target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
  else bar.querySelector('[data-studio-graphs]').textContent='Mô phỏng này chưa có đồ thị riêng';
 },{signal:abort.signal});
 bar.querySelector('[data-studio-help]').addEventListener('click',()=>{
  const help=main.querySelector('.experiment-guide');
  if(help){help.open=!help.open;help.scrollIntoView({behavior:'smooth',block:'start'});}
 },{signal:abort.signal});
 const stage3d=offerStage({id:`simulation/${id}`,flat:main.querySelector(id==='electric-circuits'?'.cwb-layout':'.physics-stage')||main.querySelector('.phone-stage'),source:simulationSource(main,context)});
 const escape=event=>{if(event.key==='Escape'&&main.classList.contains('sim-studio-focus'))focus(false);};
 document.addEventListener('keydown',escape,{signal:abort.signal});
 return ()=>{stage3d.dispose();focus(false);main.classList.remove('sim-mode-explore','sim-hide-hints');toolbar.remove();main.querySelector('[data-sim-step]')?.remove();['measurements','vectors','graphs','explanations'].forEach(layer=>main.classList.remove(`teacher-hide-${layer}`));abort.abort();if(legacyScene){legacyScene.destroy();if(context.visualScene===legacyScene)context.visualScene=null;}};
}
