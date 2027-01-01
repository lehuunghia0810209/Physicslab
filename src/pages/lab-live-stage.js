/** Host of the live benches: clock, pointer, keyboard, probe and readouts. Each bench draws itself in ./benches/. */
import { createCollision } from '../core/momentum.js';
import { createOscillation } from '../core/oscillation.js';
import { createProjectile } from '../core/projectile.js';
import { createNewtonMotion } from '../core/newton.js';
import { createFrictionMotion } from '../core/friction.js';
import { createWorkEnergyMotion } from '../core/work-energy.js';
import { BENCH_SIZE, benchHandleFor, benchHandlePoint, benchValueFromPoint, benchGuidance, benchLocalObservation } from '../core/lab-workbench-model.js';
import { onApparatusLoaded } from '../engines/apparatus.js';
import { benchPalette, grip, dot, line } from './benches/bench-kit.js';
import { drawNewton, drawFriction, drawWorkEnergy, drawCollision } from './benches/mechanics.js';
import { drawSpringBench, drawProjectileBench } from './benches/motion.js';
import { drawLorentz, drawInduction } from './benches/fields.js';
import { drawArchimedesBench } from './benches/buoyancy.js';
import { TRIAL } from '../core/archimedes.js';
import { clockRate, slowMotionNote } from './benches/motion-cues.js';
import { phoneFrame } from './benches/phone-frame.js';
import { createRewind } from './benches/rewind.js';
import { onThemeChange, darkTheme } from './benches/theme.js';

const { width: W, height: H } = BENCH_SIZE;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const fmt=v=>Number.isFinite(v)?Number(v).toLocaleString('vi-VN',{maximumFractionDigits:3}).replace(/\./g, '\u00a0'):'—';
// run: the verb of the main button. live: the grip stays on the apparatus while it runs.
const BENCHES={
 'newton-second-law':{draw:drawNewton,center:340,run:'Thả xe'},
 friction:{draw:drawFriction,run:'Kéo vật'},
 'work-energy':{draw:drawWorkEnergy,run:'Kéo xe',live:true},
 'momentum-collision':{draw:drawCollision,run:'Cho va chạm'},
 'spring-oscillation':{draw:drawSpringBench,run:'Thả vật'},
 'projectile-motion':{draw:drawProjectileBench,run:'Phóng'},
 'lorentz-force':{draw:drawLorentz,run:'Bắn hạt',live:true},
 archimedes:{draw:drawArchimedesBench,run:'Nhấc ra rồi nhúng lại'},
 'electromagnetic-induction':{draw:drawInduction,run:'Quay nam châm',live:true,center:560}
};
const SCIENCE_NOTE={
 'newton-second-law':'Mô hình xe trên máng ngang; bỏ qua cản không khí.',
 friction:'Ngưỡng ma sát nghỉ và hệ số ma sát trượt theo mô hình Coulomb.',
 'momentum-collision':'Va chạm 1 chiều của hai xe trong hệ cô lập, không có ma sát.',
 'work-energy':'Chuyển động 1 chiều; tính công bằng mô hình cơ học hiện có.',
 'spring-oscillation':'Dao động điều hòa lí tưởng; không mô phỏng tắt dần.',
 'projectile-motion':'Bỏ qua sức cản không khí; chuyển động trong trọng trường đều.',
 'lorentz-force':'Từ trường đều; bỏ qua bức xạ và các hiệu ứng tương đối tính.',
 archimedes:'Chất lỏng đứng yên và đồng chất; bình được châm đầy tới miệng vòi trước mỗi lần nhúng; bỏ qua sức căng bề mặt, lượng chất lỏng dính trên vật và lực đẩy của không khí. g = 9,8 m/s².',
 'electromagnetic-induction':'Từ thông hình sin; suất điện động theo định luật Faraday.'
};

export function mountLabLiveStage(host,{experiment,setup,onParameterChange,onCapture}){
 const abort=new AbortController();let active=true,playing=false,mode='move',time=0,last=0,raf=0,pointerId=null,probe=null,grab=0;
 const guide=benchGuidance(experiment.id),handleInfo=benchHandleFor(experiment.id),bench=BENCHES[experiment.id],canProbe=experiment.id==='projectile-motion';
 host.innerHTML=`<section class="bench" data-experiment="${experiment.id}" aria-label="${experiment.title}">
 <div class="bench-stage"><div class="bench-scroll"><canvas data-lab15-canvas width="${W}" height="${H}" tabindex="0" role="group" aria-label="${experiment.title}: ${handleInfo?.label||'thử và quan sát'}; dùng các phím mũi tên trái và phải để điều chỉnh"></canvas></div><div data-lab15-badge class="bench-status">Sẵn sàng</div>
 <button type="button" class="button bench-fit-toggle" data-bench-fit aria-pressed="false">Xem toàn cảnh bàn</button></div>
 <div class="bench-sheet"><p class="bench-task">${guide[0]}</p>
 <div class="bench-run"><button type="button" data-lab15-play class="button primary">▶ ${bench.run}</button><button type="button" data-lab15-reset class="button">Thử lại</button>${canProbe?'<button type="button" data-lab15-probe class="button" aria-pressed="false">Đo độ cao</button>':''}</div>
 <div class="bench-readouts">${[0,1,2].map(i=>`<div><small data-lab15-name="${i}"></small><strong data-lab15-value="${i}">—</strong></div>`).join('')}</div>
 <ol class="bench-steps">${guide.slice(1).map(item=>`<li>${item}</li>`).join('')}</ol><p class="bench-feedback" data-lab15-probe-note role="status"></p>
 <button class="button bench-record" type="button" data-lab15-record>Ghi phép đo vào sổ</button></div>
 <details class="bench-limits"><summary>Giới hạn của mô hình và cách đọc kết quả</summary><p>${SCIENCE_NOTE[experiment.id]||'Mô hình Vật lí lí tưởng ở cấp trung học.'} Chuyển động và hình vẽ giúp quan sát hiện tượng; số đo trong sổ được tính bằng mô hình khoa học và làm tròn theo độ chia dụng cụ đã chọn.</p></details></section>`;
 const $=selector=>host.querySelector(selector);
 const canvas=$('[data-lab15-canvas]'),c=canvas.getContext('2d');
 const phone=phoneFrame($('.bench-scroll'),canvas,$('[data-bench-fit]'));
 const rewind=createRewind();
 const getPoint=e=>{const box=canvas.getBoundingClientRect();return {x:(e.clientX-box.left)*W/box.width,y:(e.clientY-box.top)*H/box.height};};
 function draw(){
  if(!active)return;
  const P=benchPalette(darkTheme());c.clearRect(0,0,W,H);
  try{
   const {readouts,focus}=bench.draw(c,P,{id:experiment.id,setup,time:rewind.shown??time,playing});
   if(playing)phone.follow(focus);
   readouts.forEach(([name,value],i)=>{$(`[data-lab15-name="${i}"]`).textContent=name;$(`[data-lab15-value="${i}"]`).textContent=value;});
   if((time===0&&rewind.shown===null)||bench.live)grip(c,P,benchHandlePoint(experiment.id,setup));
  }catch(error){$('[data-lab15-probe-note]').textContent='Điều kiện ngoài phạm vi mô hình: mở mục Thông số để điều chỉnh.';console.warn(error);}
  if(probe){line(c,probe.x,0,probe.x,H,P.force,1.5,[5,5]);dot(c,probe.x,probe.y,8,P.force,P.panel);}
 }
 function sceneDuration(){
    try {
      switch(experiment.id){
        case 'projectile-motion': return createProjectile(setup).duration;
        case 'momentum-collision': return createCollision(setup).duration;
        case 'newton-second-law': return createNewtonMotion(setup).duration;
        case 'friction': return createFrictionMotion(setup).duration;
        case 'work-energy': return createWorkEnergyMotion(setup).duration;
        case 'spring-oscillation': return createOscillation(setup).duration;
        case 'archimedes': return TRIAL.end;
        default: return 30;
      }
    } catch {return 30;}
  }
 function tick(now){if(!playing||!active)return;const limit=sceneDuration();if(last)time=Math.min(time+Math.min((now-last)/1000,.05)*clockRate(experiment.id,setup),limit);last=now;draw();if(time>=limit)pause();else raf=requestAnimationFrame(tick);}
 function pause(){playing=false;cancelAnimationFrame(raf);last=0;$('[data-lab15-play]').textContent=`▶ ${bench.run}`;$('[data-lab15-badge]').textContent=time>=sceneDuration()?'Đã xong':'Tạm dừng';}
 function start(){rewind.stop();phone.start();if(time>=sceneDuration())time=0;playing=true;last=0;$('[data-lab15-play]').textContent='Ⅱ Tạm dừng';$('[data-lab15-badge]').textContent=slowMotionNote(clockRate(experiment.id,setup));raf=requestAnimationFrame(tick);}
 $('[data-lab15-play]').addEventListener('click',()=>playing?pause():start(),{signal:abort.signal});
 $('[data-lab15-reset]').addEventListener('click',()=>{pause();const from=time;time=0;probe=null;rewind.run(from,draw);$('[data-lab15-probe-note]').textContent='';$('[data-lab15-badge]').textContent='Sẵn sàng';},{signal:abort.signal});
 $('[data-lab15-probe]')?.addEventListener('click',e=>{mode=mode==='probe'?'move':'probe';e.currentTarget.setAttribute('aria-pressed',String(mode==='probe'));e.currentTarget.textContent=mode==='probe'?'Kéo nòng phóng':'Đo độ cao';},{signal:abort.signal});
 $('[data-lab15-record]').addEventListener('click',onCapture,{signal:abort.signal});
 canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse' && e.button!==0)return;
  const point=getPoint(e);if(mode==='probe'){probe=point;const local=benchLocalObservation(experiment.id,setup,point,time);
  $('[data-lab15-probe-note]').textContent=local?`${local.label}: ${fmt(local.value)} ${local.unit}.`:'Chưa đo được ở điểm này.';draw();return;}
  if(!handleInfo)return;
  // The handle is deliberately large and touch-friendly, but also supports tapping the scene.
  const hp=benchHandlePoint(experiment.id,setup);
  if(!hp||Math.hypot(hp.x-point.x,hp.y-point.y)>105)return;
  grab=handleInfo.mode==='dip'?hp.y-point.y:0; // the hanging body keeps its place under the finger
  pointerId=e.pointerId;canvas.setPointerCapture?.(e.pointerId);e.preventDefault();
 },{signal:abort.signal});
 // Phones show the bench wider than the screen: a swipe scrolls it, except when it starts on the handle.
 canvas.addEventListener('touchstart',e=>{
  const hp=mode!=='probe'&&handleInfo&&benchHandlePoint(experiment.id,setup),point=getPoint(e.touches[0]);
  if(hp&&Math.hypot(hp.x-point.x,hp.y-point.y)<=105)e.preventDefault();
 },{passive:false,signal:abort.signal});
 requestAnimationFrame(()=>{
  const hp=handleInfo&&benchHandlePoint(experiment.id,setup);
  if(bench.center||hp)phone.center(bench.center||hp.x);
 });
 canvas.addEventListener('pointermove',e=>{
  if(pointerId!==e.pointerId)return;
  const at=getPoint(e);at.y+=grab;
  const value=benchValueFromPoint(experiment.id,at,setup[handleInfo.key],setup);
  if(value!==null&&value!==setup[handleInfo.key]){pause();time=0;onParameterChange(handleInfo.key,value);draw();}
 },{signal:abort.signal});
 const end=e=>{if(pointerId===e.pointerId){pointerId=null;try{canvas.releasePointerCapture(e.pointerId)}catch{/* may already be released */}}};
 canvas.addEventListener('pointerup',end,{signal:abort.signal});canvas.addEventListener('pointercancel',end,{signal:abort.signal});
 canvas.addEventListener('keydown',e=>{if(!handleInfo||!['ArrowLeft','ArrowRight',' ','Enter'].includes(e.key))return;e.preventDefault();if(e.key===' '||e.key==='Enter'){playing?pause():start();return;}const p=handleInfo.parameter;const direction=e.key==='ArrowRight'?1:-1;onParameterChange(p.key,Number(clamp(Number(setup[p.key])+p.step*direction,p.min,p.max).toFixed(6)));time=0;draw();},{signal:abort.signal});
 // Reduced motion: all motion remains opt-in via explicit Play, not automatic.
 const offTheme=onThemeChange(draw),offApparatus=onApparatusLoaded(draw);draw();
 const scene={read:()=>({p:setup,t:rewind.shown??time,m:null,playing,rate:clockRate(experiment.id,setup),extra:{}}),set(key,value){const p=experiment.parameters.find(item=>item.key===key);if(!p)return;const next=p.type==='select'?value:Number(clamp(p.min+Math.round((value-p.min)/p.step)*p.step,p.min,p.max).toFixed(6));if(next===setup[key])return;pause();time=0;onParameterChange(key,next);draw();},
  play:()=>playing?pause():start(),rewind:()=>$('[data-lab15-reset]').click(),seek(t){pause();rewind.stop();time=clamp(t,0,sceneDuration());draw();}};
 return { pause, scene, flat:$('.bench-scroll'), update(nextSetup){setup=nextSetup;draw();},destroy(){active=false;rewind.stop();pause();offTheme();offApparatus();abort.abort();host.replaceChildren();} };
}
