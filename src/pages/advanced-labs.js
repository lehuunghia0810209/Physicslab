import { ADVANCED_DEFAULTS, ADVANCED_META, advancedSample, interferenceSample } from '../core/advanced-labs.js';
import { getExperimentStore } from '../core/experiment-session.js';
import { apparatusMarkup } from '../engines/apparatus.js';
import '../styles/advanced-labs.css';
const specs={
 induction:[['turns','Số vòng dây','vòng',1,600,1],['field','Cảm ứng từ cực đại','T',.05,.8,.05],['area','Diện tích vòng dây','m²',.001,.02,.001],['amplitude','Biên độ nam châm','m',.05,.3,.01],['frequency','Tần số dao động','Hz',.1,3,.1]],
 interference:[['amplitude','Biên độ mỗi nguồn','m',.02,.5,.01],['frequency','Tần số','Hz',.5,6,.1],['wavelength','Bước sóng','m',.3,4,.1],['phase','Độ lệch pha','°',-180,180,10]],
 calorimetry:[['m1','Khối lượng mẫu nóng','kg',.05,1,.05],['m2','Khối lượng mẫu lạnh','kg',.05,1,.05],['T1','Nhiệt độ ban đầu mẫu 1','K',283.15,373.15,5],['T2','Nhiệt độ ban đầu mẫu 2','K',283.15,373.15,5],['conductance','Hệ số truyền nhiệt mô hình','W/K',5,120,5]]
};
const cols={
 induction:[['t','Thời gian','s'],['x','Vị trí nam châm','m'],['velocity','Vận tốc','m/s'],['flux','Từ thông mỗi vòng','Wb'],['emf','Suất điện động','V']],
 interference:[['t','Thời gian','s'],['px','Đầu dò x','m'],['py','Đầu dò y','m'],['u1','Nguồn 1','m'],['u2','Nguồn 2','m'],['displacement','Li độ tổng','m']],
 calorimetry:[['t','Thời gian','s'],['temperature1','Nhiệt độ mẫu 1','K'],['temperature2','Nhiệt độ mẫu 2','K'],['heat1','Nhiệt lượng 1','J'],['heat2','Nhiệt lượng 2','J']]
};
const f=n=>Number.isFinite(n)?(Math.abs(n)>999?Number(n.toFixed(1)).toString():Number(n.toFixed(4)).toString()):'—';
const fv=n=>f(n).replace('.',',');
const h=(s)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const d=path=>path.join(' ');
const circle=(cx,cy,r,fill)=>`<circle cx="${f(cx)}" cy="${f(cy)}" r="${r}" fill="${fill}"/>`;
function apparatusSvg(mode,p,t,s){
 if(mode==='induction'){
  const x=340+s.x*750;
  return `<path class="adv-axis" d="M30 163H650"/><g aria-hidden="true">${apparatusMarkup('induction-coil',340,163)}</g>
   <g data-handle="magnet" tabindex="0" role="slider" aria-label="Kéo nam châm dọc trục cuộn dây" aria-valuemin="-0.5" aria-valuemax="0.5" aria-valuenow="${f(s.x)}" aria-valuetext="${f(s.x)} mét" style="cursor:grab;outline:none">${apparatusMarkup('magnet',f(x),163,{scaleX:-.85,scaleY:.85})}<g class="adv-pole"><text x="${f(x-52)}" y="169">N</text><text x="${f(x+40)}" y="169">S</text></g><rect x="${f(x-74)}" y="100" width="148" height="130" rx="16" fill="transparent"/></g>
   <text x="28" y="34">Kéo nam châm dọc trục cuộn dây</text><text x="340" y="308" text-anchor="middle">Cuộn dây</text><text x="28" y="340">Nam châm đứng yên: v = 0, ℰ = 0</text>`;
 }
 if(mode==='interference'){
  const xy=(x,y)=>[45+x*94,30+y*49];
  const points=Array.from({length:18},(_,yi)=>Array.from({length:30},(_,xi)=>{
   const x=(xi+.5)*.2,y=(yi+.5)/3,env=interferenceSample(p,t,{px:x,py:y}).envelope/(2*p.amplitude);
   return `<rect x="${f(45+x*94-9.4)}" y="${f(30+y*49-8.1667)}" width="18.8" height="16.3334" shape-rendering="crispEdges" fill="#0b5c50" opacity="${f(.04+.6*env)}"/>`;
  }).join('')).join('');
  const mark=(key,label,color)=>{const [x,y]=xy(p[`${key}x`],p[`${key}y`]);return `<g data-handle="${key}" role="slider" tabindex="0" aria-label="Di chuyển ${label}" aria-valuetext="x ${f(p[`${key}x`])} mét, y ${f(p[`${key}y`])} mét" style="cursor:grab">${circle(x,y,20,color)}<text x="${f(x-9)}" y="${f(y+6)}" fill="#142a33" font-weight="800" font-size="18">${label}</text>${circle(x,y,25,'transparent')}</g>`;};
  return `<rect x="45" y="30" width="564" height="294" fill="#f4f6f5"/>${points}${mark('s1','1','#f0b45a')}${mark('s2','2','#f0b45a')}${mark('p','P','#ffffff')}<text x="45" y="348">Vùng đậm: biên độ giao thoa lớn hơn. P là đầu dò.</text>`;
 }
 const kelvin=(T)=>clamp((T-273.15)/100,0,1),height1=42+p.m1*145,height2=42+p.m2*145,tint=T=>`color-mix(in srgb, #cf4a1c ${Math.round(kelvin(T)*100)}%, #2f78b4)`;
 return `<path class="adv-table" d="M30 293H650"/><path class="adv-glass" d="M68 76Q80 78 80 90V276Q80 291 95 291H255Q270 291 270 276V84"/><path class="adv-glass" d="M375 76Q387 78 387 90V276Q387 291 402 291H562Q577 291 577 276V84"/><rect x="86" y="${f(282-height1)}" width="178" height="${f(height1)}" fill="${tint(s.temperature1)}" opacity=".5"/><rect x="393" y="${f(282-height2)}" width="178" height="${f(height2)}" fill="${tint(s.temperature2)}" opacity=".5"/><text x="175" y="58" text-anchor="middle">Mẫu nóng</text><text x="482" y="58" text-anchor="middle">Mẫu lạnh</text><text class="adv-reading" x="175" y="272" text-anchor="middle">${s.temperature1>=0?(s.temperature1-273.15).toFixed(1).replace('.',','):'—'} °C</text><text class="adv-reading" x="482" y="272" text-anchor="middle">${s.temperature2>=0?(s.temperature2-273.15).toFixed(1).replace('.',','):'—'} °C</text><path class="adv-heat" d="M288 190H368m-12-9 12 9-12 9"/><text x="328" y="172" text-anchor="middle"><tspan class="adv-q">Q</tspan></text><text x="30" y="340">Mức trong cốc theo khối lượng, màu theo nhiệt độ. Không thất thoát nhiệt.</text>`;
}
function chartSvg(mode,p,time){
 const len=mode==='calorimetry'?600:mode==='induction'?Math.max(1,3/p.frequency):Math.max(1,3/p.frequency);
 const samples=Array.from({length:101},(_,i)=>advancedSample(mode,p,len*i/100));
 // Never overlay Wb and V on the same Y-axis. Flux remains in the SI HUD.
 const keys=mode==='calorimetry'?['temperature1','temperature2']:mode==='induction'?['emf']:['u1','u2','displacement'];
 const vals=samples.flatMap(s=>keys.map(key=>s[key]));const lo=Math.min(...vals),hi=Math.max(...vals);const span=hi-lo||1;
 const colors=mode==='calorimetry'?['var(--adv-hot)','var(--adv-cold)']:mode==='induction'?['var(--primary)']:['var(--adv-hot)','var(--adv-cold)','var(--ink)'];
 const paths=keys.map((key,index)=>`<polyline fill="none" stroke="${colors[index]}" stroke-width="2.2" stroke-linejoin="round" points="${samples.map((s,i)=>`${28+i*5.1},${130-(s[key]-lo)/span*108}`).join(' ')}"/>`).join('');
 return `<svg viewBox="0 0 560 175" role="img" aria-label="Đồ thị các đại lượng tính theo thời gian"><path d="M28 12V133H542" stroke="currentColor" opacity=".4" fill="none"/>${paths}<line x1="${f(28+clamp(time/len,0,1)*510)}" y1="12" x2="${f(28+clamp(time/len,0,1)*510)}" y2="133" stroke="currentColor" opacity=".65" stroke-dasharray="5 5"/><text x="28" y="156" fill="currentColor" font-size="12">0 s</text><text x="485" y="156" fill="currentColor" font-size="12">${fv(len)} s</text>${keys.map((key,i)=>`<text x="${28+i*170}" y="171" fill="${colors[i]}" font-size="12">${h(cols[mode].find(c=>c[0]===key)[1])}</text>`).join('')}</svg>`;
}
function saveFile(filename,content,mime){const url=URL.createObjectURL(new Blob([content],{type:mime}));const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function mountAdvancedLab(host, initialMode = 'induction'){
 const abort=new AbortController();const store=getExperimentStore();
 let mode='induction',params={...ADVANCED_DEFAULTS.induction},time=0,playing=false,drag=null,manualX=null,speed=0,playbackSpeed=1,rows=[],runId='',frame=0,last=0,lastDraw=0;
 const metadata=()=>ADVANCED_META[mode];
 const current=()=>advancedSample(mode,params,time,mode==='induction'&&manualX!==null?{x:manualX,velocity:speed}:undefined);
 function hydrate(id){mode=id;playing=false;time=0;speed=0;drag=null;manualX=null;const draft=store.get().drafts[metadata().simulationId];params={...ADVANCED_DEFAULTS[mode]};rows=[];runId=`v24-${Date.now().toString(36)}-${Math.floor(Math.random()*1e8).toString(36)}`;
  if(draft && Object.keys(params).every(k=>Number.isFinite(draft.parameters[k]))){const valid=specs[mode].every(([k,, ,min,max])=>draft.parameters[k]>=min&&draft.parameters[k]<=max);if(valid){params={...params,...Object.fromEntries(Object.keys(params).map(k=>[k,draft.parameters[k]]))};rows=draft.rows;}}
 }
 function runData(){return {id:runId,simulationId:metadata().simulationId,name:metadata().title,createdAt:Date.now(),parameters:Object.fromEntries(Object.entries(params).filter(([,v])=>Number.isFinite(v))),modelVersion:'2.4.0-dev',assumptions:metadata().assumptions,columns:cols[mode].map(([key,label,unit])=>({key,label,unit,csv:label})),rows,selected:rows.map((_,i)=>i),notebook:{objective:metadata().description,observations:'',conclusion:''}};}
 function status(message){host.querySelector('[data-status]').textContent=message||'';}
 function display(){const s=current();const svg=host.querySelector('[data-apparatus]');if(!svg)return;
  svg.innerHTML=apparatusSvg(mode,params,time,s);
  host.querySelector('[data-time]').textContent=`${fv(time)} s`;
  const displayed=cols[mode].slice(1).map(([k,label,unit])=>`<div><small>${h(label)}</small><strong>${fv(s[k])} <span>${h(unit)}</span></strong></div>`).join('');
  host.querySelector('[data-readouts]').innerHTML=displayed;
  host.querySelector('[data-graph]').innerHTML=chartSvg(mode,params,time);
  host.querySelector('[data-count]').textContent=`${rows.length}/100 mẫu đo`;
  host.querySelector('[data-save]').disabled=!rows.length;
  host.querySelector('[data-csv]').disabled=!rows.length;
  host.querySelector('[data-play]').textContent=playing?'Tạm dừng':'Chạy mô phỏng';
 }
 function render(){const meta=metadata();host.innerHTML=`<section class="advanced-lab" aria-label="Phòng thí nghiệm nâng cao"><div class="advanced-top"><div><h2>Trạm thực hành chuyên sâu</h2><p>Tương tác trực tiếp với thiết bị. Mọi số đo tính từ mô hình Vật lí và có đơn vị SI.</p></div></div>
 <div class="advanced-tabs" role="group" aria-label="Chọn thí nghiệm nâng cao">${Object.entries(ADVANCED_META).map(([id,m])=>`<button type="button" data-mode="${id}" aria-pressed="${mode===id}">Lớp ${m.grade} · ${h(m.title.split(' · ')[0])}</button>`).join('')}</div>
 <div class="advanced-header"><h3>${h(meta.title)}</h3><p>${h(meta.description)}</p></div>
 <div class="advanced-grid"><div class="advanced-apparatus-wrap"><svg data-apparatus viewBox="0 0 680 360" role="group" aria-label="Thiết bị Vật lí có thể thao tác" tabindex="0"></svg><div class="advanced-transport"><button type="button" data-play class="button primary">Chạy mô phỏng</button><button type="button" data-reset class="button secondary">Về đầu</button><label class="advanced-speed">Tốc độ <select data-speed aria-label="Tốc độ chạy thí nghiệm"><option value="1">1×</option><option value="5">5×</option><option value="20">20×</option></select></label><span>Thời gian: <strong data-time>0 s</strong></span></div><div class="advanced-readouts" data-readouts></div></div>
 <aside class="advanced-controls"><h3>Thiết lập thí nghiệm</h3>${specs[mode].map(([k,label,unit,min,max,step])=>`<label><span>${h(label)} <output data-value="${k}">${fv(params[k])} ${h(unit)}</output></span><input type="range" data-param="${k}" min="${min}" max="${max}" step="${step}" value="${params[k]}" aria-label="${h(label)}"></label>`).join('')}<p class="advanced-note"><strong>Giả định của mô hình</strong>${h(meta.assumptions)}</p></aside></div>
 <div class="advanced-results"><div><h3>Đồ thị theo thời gian</h3><div data-graph></div></div><div><h3>Bảng số đo</h3><p data-count>0/100 mẫu đo</p><div class="advanced-actions"><button class="button primary" data-capture>Ghi phép đo</button><button class="button secondary" data-save>Lưu lần chạy</button><button class="button secondary" data-csv>Xuất CSV</button></div><p data-status role="status" aria-live="polite"></p><div class="advanced-rows" data-rows></div></div></div></section>`;
  const parent=host.querySelector('.advanced-lab');
  parent.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{hydrate(b.dataset.mode);render();},{signal:abort.signal}));
  parent.querySelectorAll('[data-param]').forEach(input=>input.addEventListener('input',()=>{playing=false;time=0;rows=[];manualX=null;params[input.dataset.param]=Number(input.value);host.querySelector(`[data-value="${input.dataset.param}"]`).textContent=`${fv(params[input.dataset.param])} ${specs[mode].find(x=>x[0]===input.dataset.param)[2]}`;display();try{store.draft(runData());status('Đã đổi thiết lập: bản nháp mới không trộn mẫu của thiết lập trước. Các lần chạy đã lưu vẫn được giữ.');}catch(e){status(e.message);}},{signal:abort.signal}));
  parent.querySelector('[data-play]').addEventListener('click',()=>{if(!playing&&mode==='induction'&&manualX!==null){time=Math.acos(clamp(manualX/Math.max(.00001,params.amplitude),-1,1))/(2*Math.PI*params.frequency);manualX=null;}playing=!playing;last=0;display();},{signal:abort.signal});
  parent.querySelector('[data-speed]').value=String(playbackSpeed);
  parent.querySelector('[data-speed]').addEventListener('change',e=>{playbackSpeed=Number(e.target.value);},{signal:abort.signal});
  parent.querySelector('[data-reset]').addEventListener('click',()=>{time=0;playing=false;speed=0;manualX=null;display();},{signal:abort.signal});
  parent.querySelector('[data-capture]').addEventListener('click',()=>{try{if(rows.length>=100)throw Error('Đã đủ 100 mẫu. Hãy lưu lần chạy hoặc đổi thiết lập.');const s=current();rows.push(Object.fromEntries(cols[mode].map(([k])=>[k,s[k]])));store.draft(runData());refreshRows();display();status(store.issue()||'Đã ghi một mẫu từ mô hình.');}catch(e){status(e.message);}},{signal:abort.signal});
  parent.querySelector('[data-save]').addEventListener('click',()=>{try{store.save(runData());status(store.issue()||'Đã lưu lần chạy vào sổ đo, có thể mở và so sánh trong bảng đo.');runId=`v24-${Date.now().toString(36)}-${Math.floor(Math.random()*1e8).toString(36)}`;}catch(e){status(e.message);}},{signal:abort.signal});
  parent.querySelector('[data-csv]').addEventListener('click',()=>{const columns=cols[mode],csv='\uFEFF'+[columns.map(([,label,unit])=>`"${label} (${unit})"`).join(','),...rows.map(s=>columns.map(([key])=>s[key]).join(','))].join('\r\n');saveFile(`physicslab-24-${mode}.csv`,csv,'text/csv;charset=utf-8');},{signal:abort.signal});
  const svg=parent.querySelector('[data-apparatus]');
  svg.addEventListener('pointerdown',e=>{const el=e.target.closest('[data-handle]');if(!el||!svg.contains(el))return;drag={key:el.dataset.handle,x:mode==='induction'?(manualX??current().x):0,lastX:0,lastT:e.timeStamp};manualX=mode==='induction'?drag.x:manualX;speed=0;playing=false;svg.setPointerCapture(e.pointerId);e.preventDefault();},{signal:abort.signal});
  svg.addEventListener('pointermove',e=>{if(!drag)return;const rect=svg.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*680,y=(e.clientY-rect.top)/rect.height*360;
   const old=drag.x,dt=(e.timeStamp-drag.lastT)/1000;
   if(mode==='induction'){const next=clamp((x-340)/750,-params.amplitude,params.amplitude);speed=dt>0?clamp((next-old)/dt,-10,10):0;drag.x=next;manualX=next;}
   if(mode==='interference'){const key=drag.key;params[`${key}x`]=clamp((x-45)/94,0,6);params[`${key}y`]=clamp((y-30)/49,0,6);rows=[];}
   drag.lastT=e.timeStamp;time=mode==='induction'?0:time;display();e.preventDefault();
  },{signal:abort.signal});
  const end=e=>{if(!drag)return;if(svg.hasPointerCapture(e.pointerId))svg.releasePointerCapture(e.pointerId);if(mode==='induction'){speed=0;time=0;}drag=null;display();};
  svg.addEventListener('pointerup',end,{signal:abort.signal});svg.addEventListener('pointercancel',end,{signal:abort.signal});svg.addEventListener('lostpointercapture',()=>{drag=null;speed=0;display();},{signal:abort.signal});
  svg.addEventListener('keydown',e=>{const el=e.target.closest('[data-handle]')||(e.target===svg?{dataset:{handle:mode==='interference'?'p':'magnet'}}:null);if(!el||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const dir=['ArrowLeft','ArrowDown'].includes(e.key)?-1:1;playing=false;
   if(mode==='induction'){manualX=clamp((manualX??current().x)+.01*dir,-params.amplitude,params.amplitude);speed=0;}
   else if(mode==='interference'){const key=el.dataset.handle,coord=['ArrowUp','ArrowDown'].includes(e.key)?'y':'x';params[`${key}${coord}`]=clamp(params[`${key}${coord}`]+dir*.1,0,6);rows=[];}
   display();svg.focus();},{signal:abort.signal});
  refreshRows();display();
 }
 function refreshRows(){const panel=host.querySelector('[data-rows]');if(panel)panel.innerHTML=rows.length?`<div class="table-scroll" tabindex="0" role="region" aria-label="Bảng số đo"><table><thead><tr>${cols[mode].map(([_,label])=>`<th>${h(label)}</th>`).join('')}</tr></thead><tbody>${rows.slice(-5).map(r=>`<tr>${cols[mode].map(([k])=>`<td>${fv(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<p class="subtle">Chưa ghi mẫu nào. Chọn “Ghi phép đo” khi đã điều chỉnh thiết bị.</p>';}
 hydrate(Object.hasOwn(ADVANCED_META,initialMode)?initialMode:mode);render();
 function tick(now){if(abort.signal.aborted)return;if(last&&playing&&!drag){const dt=Math.min(.1,(now-last)/1000);time+=dt*playbackSpeed;const max=mode==='calorimetry'?600:Math.max(1,3/params.frequency);if(time>=max){time=max;playing=false;}if(now-lastDraw>32||!playing){lastDraw=now;display();}}last=now;frame=requestAnimationFrame(tick);}frame=requestAnimationFrame(tick);
 return ()=>{abort.abort();cancelAnimationFrame(frame);};
}
