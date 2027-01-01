/** PhysicsLab 1.7: refined apparatus-first interactive optical, wave and incline labs. */
import { escapeHtml } from '../app/icons.js';
import { LAB16_IDS, rampGeometry, opticalBench, waveSpeed, ROPE_LENGTH } from '../core/lab-16-physics.js';
import { benchPalette, grip, W, H } from './benches/bench-kit.js';
import { drawRampBench, drawWaveSpeedBench } from './benches/motion.js';
import { drawRippleTank } from './benches/ripple-tank.js';
import { drawOpticalBench } from './benches/optical-bench.js';
import { clockRate, slowMotionNote } from './benches/motion-cues.js';
import { phoneFrame } from './benches/phone-frame.js';
import { createRewind } from './benches/rewind.js';
import { onThemeChange, darkTheme } from './benches/theme.js';
import { onApparatusLoaded } from '../engines/apparatus.js';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const guided={
  'inclined-plane':['Thử kéo đầu máng để tạo dốc thấp, bấm Thả xe.','Tăng góc đến khi xe tự trượt; quan sát gia tốc và lực ma sát.','Ghi ba góc khác nhau vào sổ để so sánh.'],
  'thin-lens':['Kéo vật sáng về phía trước hoặc sau thấu kính.','Kéo màn hứng tới nơi các tia hội tụ để tạo ảnh rõ.','Đưa vật vào trong tiêu cự: ảnh ảo không hứng được trên màn.'],
  'wave-speed':['Bấm Phát sóng, đọc đồng hồ khi sóng tới đầu dò.','Kéo đầu dò tới chỗ khác, đo lại d và t rồi tính v = d/t.','Thử đổi đầu cố định/tự do; quan sát xung phản xạ.'],
  'wave-interference':['Kéo cần gạt để làm nguồn S₂ lệch pha so với S₁.','Quan sát các dải nước dao động mạnh và các dải đứng yên dịch chuyển.','Thử Δφ = 0° và 180°, rồi ghi phép đo để so sánh.']
};
const science={
  'inclined-plane':'Máng dài 4 m, xe thả không vận tốc đầu, lực ma sát Coulomb có cùng hệ số trong mô hình. Trượt khi mg sinα > μmg cosα; khi xe đến chân dốc nó dừng tại chặn cuối. Vectơ lực vẽ theo quy ước minh họa. Sổ đo ghi gia tốc lí thuyết theo góc và độ chia dụng cụ, không giả số đo thực nghiệm ngẫu nhiên.',
  'thin-lens':'Mô hình thấu kính mỏng, gần trục; 1/f = 1/d + 1/d′. Ảnh thật có thể hứng trên màn, ảnh ảo không. Tia và độ cao biểu tượng được tăng kích thước để dễ nhìn; khoảng cách đo bằng mô hình SI. Khi d = f, ảnh ở vô cực và không thể ghi một phép đo hữu hạn.',
  'wave-speed':'Dây 1D lí tưởng, không tán sắc: tốc độ truyền v do dây quy định, đổi tần số nguồn thì bước sóng λ = v/f đổi theo còn v giữ nguyên. Xung và sóng tuần hoàn được phát từ đầu trái; đầu phải có điều kiện phản xạ cố định hoặc tự do. Sóng không tính ma sát, âm thanh, hay lực căng dây độc lập. Sổ đo ghi d/v theo khoảng cách đầu dò và độ chia thiết bị.',
  'wave-interference':'Hai nguồn đồng bộ cùng biên độ, tần số và bước sóng; sóng tổng là tổng li độ tức thời của từng nguồn. Số đọc tại đầu dò là tức thời theo mô hình lí tưởng. Sổ đo có quy ước đo tại thời điểm tham chiếu của thí nghiệm, không phải vị trí đầu dò trên ảnh.'
};
const isWave=id=>id.startsWith('wave-');
function options(id){
 if(id==='inclined-plane')return `<button type="button" class="bench-chip" data-lab16-preset="15">Dốc nhẹ 15°</button><button type="button" class="bench-chip" data-lab16-preset="35">Dốc 35°</button><button type="button" class="bench-chip" data-lab16-preset="55">Dốc lớn 55°</button><label class="bench-chip bench-toggle"><input type="checkbox" data-lab16-vectors checked> Hiện lực</label>`;
 if(id==='thin-lens')return `<button type="button" class="bench-chip" data-lab16-object="real">Ảnh thật</button><button type="button" class="bench-chip" data-lab16-object="virtual">Ảnh ảo</button><button type="button" class="bench-chip" data-lab16-object="infinity">Ở tiêu điểm</button><button type="button" class="bench-chip" data-lab16-align>Đưa màn vào nét</button>`;
 if(id==='wave-speed')return `<label class="bench-field">Nguồn <select data-lab16-wave-mode><option value="pulse">Phát xung</option><option value="harmonic">Rung tuần hoàn</option></select></label><label class="bench-field">Đầu dây <select data-lab16-boundary><option value="fixed">Cố định</option><option value="free">Tự do</option></select></label>`;
 return `<button type="button" class="bench-chip" data-lab16-phase="0">Đồng pha</button><button type="button" class="bench-chip" data-lab16-phase="90">Lệch 90°</button><button type="button" class="bench-chip" data-lab16-phase="180">Ngược pha</button>`;
}
export function mountLab16Workbench(host,{experiment,setup:initialSetup,onParameterChange,onCapture}){
 if(!LAB16_IDS.includes(experiment.id))throw new RangeError('Bàn thí nghiệm chưa có chế độ chuyên sâu.');
 let setup={...initialSetup};let time=0,last=0,raf=0,playing=false,disposed=false,drag=null;
 let dragSession=null;
 let release=0,screenDistance=0.22,probe=isWave(experiment.id)?Number(setup.distance||2):0;
 let waveMode='pulse',boundary='fixed',vectors=true,focused='';
 const id=experiment.id;
 host.innerHTML=`<section class="bench" data-lab16-id="${id}" aria-label="${escapeHtml(experiment.title)}">
 <div class="bench-stage"><div class="bench-scroll"><canvas data-lab16-canvas width="${W}" height="${H}" tabindex="0" role="group" aria-label="${escapeHtml(experiment.title)}. Kéo tay nắm trên bàn. Phím ← → thay đổi ${id==='inclined-plane'?'góc dốc':id==='thin-lens'?'khoảng cách vật':id==='wave-interference'?'độ lệch pha':'vị trí đầu dò'}; Space phát hoặc dừng."></canvas></div><div class="bench-status" data-lab16-chip>Sẵn sàng</div>
 <button type="button" class="button bench-fit-toggle" data-bench-fit aria-pressed="false">Xem toàn cảnh bàn</button></div>
 <div class="bench-sheet"><p class="bench-task">${escapeHtml(guided[id][0])}</p>
 <div class="bench-run"><button type="button" class="button primary" data-lab16-play ${id==='thin-lens'?'hidden':''}>${id==='inclined-plane'?'▶ Thả xe':'▶ Phát sóng'}</button><button type="button" class="button" data-lab16-reset>Thử lại</button><button type="button" class="button" data-lab16-slow aria-label="Chạy chậm một nửa" aria-pressed="false" ${id==='thin-lens'?'hidden':''}>½×</button></div>
 <div class="bench-options">${options(id)}</div>
 <div class="bench-readouts" aria-live="polite">${[0,1,2].map(i=>`<div><small data-lab16-r${i}></small><strong data-lab16-v${i}>—</strong></div>`).join('')}</div>
 <ol class="bench-steps">${guided[id].slice(1).map(item=>`<li>${escapeHtml(item)}</li>`).join('')}</ol><p class="bench-feedback" data-lab16-feedback role="status"></p><p class="bench-time" data-lab16-time ${id==='thin-lens'?'hidden':''}>Thời gian: 0,00 s</p>
 <button type="button" class="button bench-record" data-lab16-capture>Ghi phép đo vào sổ</button></div>
 <details class="bench-limits"><summary>Giới hạn của mô hình và cách đọc kết quả</summary><p>${escapeHtml(science[id])}</p></details>
 </section>`;
 const $=s=>host.querySelector(s);const canvas=$('[data-lab16-canvas]');const scroller=$('.bench-scroll');const c=canvas.getContext('2d');const phone=phoneFrame(scroller,canvas,$('[data-bench-fit]'));
 if(!c)throw new Error('Trình duyệt không hỗ trợ Canvas 2D.');
 const events=new AbortController();let result;
 function info(text){$('[data-lab16-feedback]').textContent=text;}
 function status(text){$('[data-lab16-chip]').textContent=text;}
 function pointer(e){const b=canvas.getBoundingClientRect();return{x:(e.clientX-b.left)*960/b.width,y:(e.clientY-b.top)*540/b.height};}
 function format(num){return Number(num).toLocaleString('vi-VN',{maximumFractionDigits:3}).replace(/\./g, '\u00a0');}
 const rewind=createRewind();
 function render(){if(disposed)return; const shownTime=rewind.shown??time;const P=benchPalette(darkTheme());c.clearRect(0,0,W,H);
   try {result=id==='inclined-plane'?drawRampBench(c,P,{setup,time:shownTime,release,vectors})
     :id==='thin-lens'?drawOpticalBench(c,P,{setup,screenDistance})
     :id==='wave-interference'?drawRippleTank(c,P,{setup,time:shownTime})
     :drawWaveSpeedBench(c,P,{setup,time:shownTime,probe,waveMode,boundary});
    if(id!=='inclined-plane'||!playing)result.handles.forEach(h=>grip(c,P,h));
    if(playing)phone.follow(result.focus);
    result.readouts.forEach(([label,val],i)=>{$(`[data-lab16-r${i}]`).textContent=label;$(`[data-lab16-v${i}]`).textContent=val;});
   }catch(error){info(`Cần chỉnh lại thông số: ${error.message}`);}
   $('[data-lab16-time]').textContent=`Thời gian: ${format(time)} s`;
 }
 function setParam(key,value){const param=experiment.parameters.find(p=>p.key===key);if(!param||param.type==='select')return;
  const adjusted=Number((param.min+Math.round((clamp(value,param.min,param.max)-param.min)/param.step)*param.step).toFixed(6));
  if(!Number.isFinite(adjusted)||adjusted===setup[key])return;
  setup={...setup,[key]:adjusted}; time=0; release=0;onParameterChange(key,adjusted); render();
 }
 function maxTime(){if(id==='inclined-plane'){const a=Math.max(.03,result?.state?.acceleration||0);return Math.min(12,Math.sqrt(8/a)+.5);}if(id==='wave-speed')return Math.min(18,Math.max(3,2*ROPE_LENGTH/waveSpeed(setup)+.95));return 12;}
 function pause(){playing=false;cancelAnimationFrame(raf);raf=0;last=0;const button=$('[data-lab16-play]');if(button)button.textContent=id==='inclined-plane'?'▶ Thả xe':'▶ Phát sóng';status(time>=maxTime()?'Đã xong':'Tạm dừng');if(result&&!disposed)render();}
 function tick(now){if(!playing||disposed)return;if(last)time+=Math.min(.05,(now-last)/1000)*clockRate(id,setup,1)*($('[data-lab16-slow]').getAttribute('aria-pressed')==='true'?.5:1);last=now;
  if(time>=maxTime()){time=maxTime();pause();}else render();if(playing)raf=requestAnimationFrame(tick);
 }
 function play(){if(id==='thin-lens')return;if(playing){pause();return;}if(time>=maxTime())time=0;rewind.stop();playing=true;phone.start();last=0;$('[data-lab16-play]').textContent='Ⅱ Tạm dừng';status(slowMotionNote(clockRate(id,setup,1)));raf=requestAnimationFrame(tick);}
 function restart(){pause();const from=time,slid=release;time=0;release=0;rewind.run(slid?0:from,render);info(id==='thin-lens'?'Hãy kéo vật sáng và màn hứng.':'Đã đặt lại thời gian và vị trí ban đầu.');}
 function hit(p){const items=result?.handles||[];const away=h=>Math.hypot(p.x-h.x,p.y-h.y);
  return items.filter(h=>away(h)<h.r).sort((a,b)=>away(a)-away(b))[0]?.id||null;}
 function dragTo(p,which){
  if(which==='ramp-angle'){const g=rampGeometry(setup.angle),ang= Math.atan2(g.foot.y-p.y,p.x-g.foot.x)*180/Math.PI;setParam('angle',ang);info('Đã điều chỉnh dốc. Thả xe và quan sát lực ma sát.');}
  else if(which==='ramp-cart'){const {geometry:g}=result.state;const vx=g.foot.x-g.top.x,vy=g.foot.y-g.top.y;const projection=clamp(((p.x-g.top.x)*vx+(p.y-g.top.y)*vy)/(vx*vx+vy*vy),0,.98);release=4*projection;time=0;render();info(`Xe đang ở vị trí ${format(release)} m dọc máng; bấm Thả xe.`);}
  else if(which==='lens-object'){
    const base=dragSession?.id===which?dragSession:{setup,scale:result?.state?.scale||1,startPointer:p};
    const nextDistance=clamp(base.setup.objectDistance-(p.x-base.startPointer.x)/base.scale,.02,2);
    setParam('objectDistance',nextDistance);info('Vật đã dịch chuyển; hãy nhìn vị trí ảnh rồi kéo màn.');
  }
  else if(which==='lens-screen'){
    const base=dragSession?.id===which?dragSession:{screenDistance,scale:result?.state?.scale||1,startPointer:p};
    screenDistance=clamp(base.screenDistance+(p.x-base.startPointer.x)/base.scale,.02,5);render();info(result?.state?.screenFocused?'Ảnh thật đã nét trên màn.':'Kéo màn đến nơi hội tụ tia; ảnh ảo không hứng được.');
  }
  else if(which==='wave-probe'){probe=clamp((p.x-125)*ROPE_LENGTH/710,0,ROPE_LENGTH);setParam('distance',probe);render();info(`Đầu dò ở ${format(probe)} m. Xem thời gian xung đi qua.`);}
  else if(which==='wave-phase'){setParam('phaseDifference',clamp((315-p.y)/.55,-180,180));info(`Độ lệch pha: ${format(setup.phaseDifference)}°`);}
 }
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;const p=pointer(e);const picked=hit(p);drag=picked;
  dragSession=null;
  // Direct dragging the scale in wave-speed is also allowed, not only the tiny probe.
  if(!drag && id==='wave-speed'&&p.y>200&&p.y<450&&p.x>=125&&p.x<=835)drag='wave-probe';
  if(!drag && e.pointerType==='touch'){drag='pan';canvas.dataset.panX=String(e.clientX);}
  if(drag){
    if(drag!=='pan'){
      pause();
      const handle=(result?.handles||[]).find(item=>item.id===drag);
      dragSession={id:drag,startPointer:p,handle,setup:{...setup},screenDistance,release,probe,scale:result?.state?.scale||1};
    }
    canvas.setPointerCapture?.(e.pointerId);canvas.dataset.dragging=drag;canvas.dataset.pointer=String(e.pointerId);e.preventDefault();if(drag!=='pan')dragTo(p,drag);}
 },{signal:events.signal});
 canvas.addEventListener('pointermove',e=>{if(!drag||Number(canvas.dataset.pointer)!==e.pointerId)return; if(drag==='pan'){const previous=Number(canvas.dataset.panX);scroller.scrollLeft-=e.clientX-previous;canvas.dataset.panX=String(e.clientX);}else dragTo(pointer(e),drag);},{signal:events.signal});
 const end=e=>{if(drag&&Number(canvas.dataset.pointer)===e.pointerId){drag=null;dragSession=null;delete canvas.dataset.dragging;delete canvas.dataset.pointer;delete canvas.dataset.panX;try{canvas.releasePointerCapture(e.pointerId);}catch{/* already lost */}}};
 canvas.addEventListener('pointerup',end,{signal:events.signal});canvas.addEventListener('pointercancel',end,{signal:events.signal});
 canvas.addEventListener('keydown',e=>{if(!['ArrowRight','ArrowLeft',' ','Enter'].includes(e.key))return;e.preventDefault();if(e.key===' '||e.key==='Enter'){play();return;}
   const direction=e.key==='ArrowRight'?1:-1;
   if(id==='inclined-plane')setParam('angle',setup.angle+direction);
   else if(id==='thin-lens')setParam('objectDistance',setup.objectDistance+direction*.01);
   else if(id==='wave-interference')setParam('phaseDifference',setup.phaseDifference+direction*5);
   else {probe=clamp(probe+direction*.1,.5,8);setParam('distance',probe);render();}
 },{signal:events.signal});
 $('[data-lab16-play]').addEventListener('click',play,{signal:events.signal});
 $('[data-lab16-reset]').addEventListener('click',restart,{signal:events.signal});
 $('[data-lab16-capture]').addEventListener('click',onCapture,{signal:events.signal});
 $('[data-lab16-slow]').addEventListener('click',e=>{const next=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',String(next));e.currentTarget.textContent=next?'1× Thường':'½× Chậm';},{signal:events.signal});
 host.querySelectorAll('[data-lab16-preset]').forEach(btn=>btn.addEventListener('click',()=>{setParam('angle',Number(btn.dataset.lab16Preset));restart();},{signal:events.signal}));
 host.querySelectorAll('[data-lab16-object]').forEach(btn=>btn.addEventListener('click',()=>{const type=btn.dataset.lab16Object;setParam('focalLength',.1);setParam('objectDistance',type==='real'?.3:type==='virtual'?.05:.1);info(type==='virtual'?'Ảnh ảo: không thể thu lên màn.':type==='infinity'?'Vật ở tiêu điểm: ảnh ở vô cực.':'Ảnh thật: kéo màn sang phải đến điểm hội tụ.');},{signal:events.signal}));
 $('[data-lab16-vectors]')?.addEventListener('change',e=>{vectors=e.target.checked;render();},{signal:events.signal});
 $('[data-lab16-align]')?.addEventListener('click',()=>{const lens=opticalBench(setup,screenDistance);if(lens.imageDistance!==null&&lens.imageDistance>0){screenDistance=lens.imageDistance;render();info('Màn đã đặt đúng vị trí ảnh thật; thử kéo vật để mất nét.');}else info('Ảnh ảo hoặc ở vô cực không thu được trên màn.');},{signal:events.signal});
 $('[data-lab16-wave-mode]')?.addEventListener('change',e=>{waveMode=e.target.value;restart();},{signal:events.signal});
 $('[data-lab16-boundary]')?.addEventListener('change',e=>{boundary=e.target.value;restart();},{signal:events.signal});
 host.querySelectorAll('[data-lab16-phase]').forEach(btn=>btn.addEventListener('click',()=>{setParam('phaseDifference',Number(btn.dataset.lab16Phase));info('Đã đổi độ lệch pha giữa hai nguồn.');},{signal:events.signal}));
 const offTheme=onThemeChange(render);render();
 // On narrow touch screens, reveal the apparatus instead of an empty edge of the 960px scene.
 requestAnimationFrame(()=>{if(!disposed)phone.center(id==='wave-interference'||id==='wave-speed'?250:id==='thin-lens'?495:420);});
 const offApparatus=onApparatusLoaded(render);
 const scene={timed:id!=='thin-lens',read:()=>({p:setup,t:rewind.shown??time,m:null,playing,rate:clockRate(id,setup,1)*($('[data-lab16-slow]').getAttribute('aria-pressed')==='true'?.5:1),extra:{release,screenDistance,probe,mode:waveMode,boundary}}),
  set(key,value){if(key==='release'){pause();time=0;release=clamp(value,0,3.9);render();}else if(key==='screenDistance'){screenDistance=clamp(value,.02,5);render();}else if(key==='mode'||key==='boundary'){const s=$(key==='mode'?'[data-lab16-wave-mode]':'[data-lab16-boundary]');s.value=value;s.dispatchEvent(new Event('change',{bubbles:true}));}else{if(playing)pause();setParam(key,value);if(key==='distance'){probe=Number(setup.distance);render();}}},
  play,rewind:restart,seek(t){pause();time=clamp(t,0,maxTime());render();}};
 return {pause,scene,flat:$('.bench-scroll'),update(next){setup={...next};if(id==='wave-speed')probe=Number(setup.distance);render();},destroy(){disposed=true;rewind.stop();pause();offTheme();offApparatus();events.abort();host.replaceChildren();}};
}
