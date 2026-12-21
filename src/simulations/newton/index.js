/** Newton studio — direct-force workbench with one model for scene, readouts and graphs. */
import './newton.css';
import '../simulation-first-half.css';
import { createNewtonMotion, continueNewtonMotion, NEWTON_DEFAULTS } from '../../core/newton.js';
import { clamp, format } from '../../core/units.js';
import { GraphRenderer } from '../../engines/graph.js';
import { Timeline } from '../../engines/timeline.js';
import { quantizeParameter } from '../../core/direct-manipulation.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import { VisualScene, bindDragHandle } from '../../engines/visual-engine.js';

const LIMITS = { mass: [1,30,.5], force: [-80,80,1], friction: [0,1,.05], gravity: [1,25,.1] };
const fmt = number => format(Math.abs(number) < .0005 ? 0 : number);
const readouts = [
  ['acceleration','Gia tốc','m/s²'],['netForce','Hợp lực','N'],
  ['velocity','Vận tốc','m/s'],['position','Độ dời','m'],['frictionForce','Ma sát','N']
];
const fields = [
  ['mass','Khối lượng','kg'],['force','Lực tác dụng','N'],
  ['friction','Hệ số ma sát',''],['gravity','Trọng trường','m/s²']
];

export function mount(main, context) {
  const {progress}=context, abort=new AbortController();
  let params={...NEWTON_DEFAULTS}, savedTime=0;
  const saved=progress.get().sessions.newton;
  let model=null, blockGesture=null;
  if(saved?.parameters){try{
    // Replay recorded force changes so a returning user sees the same run (sessions before 2.5 have none).
    let restored=createNewtonMotion(Array.isArray(saved.changes)&&saved.initial?saved.initial:saved.parameters);
    if(Array.isArray(saved.changes)&&saved.initial)for(const change of saved.changes.slice(0,50))restored=continueNewtonMotion(restored,change.time,change.parameters);
    model=restored;params={...restored.parameters};savedTime=Number.isFinite(saved.time)?saved.time:0;
  }catch{/* stale local data */model=null;params={...NEWTON_DEFAULTS};}}
  model??=createNewtonMotion(params);
  progress.visit('newton','Khám phá định luật Newton');
  main.innerHTML=`<div class="page-heading"><div><p class="eyebrow">CƠ HỌC · LỚP 10 · TƯƠNG TÁC TRỰC TIẾP</p><h1>Định luật II Newton</h1><p>Thử đẩy mạnh hơn hoặc đổi khối lượng. Vật phản ứng như thế nào?</p></div><a href="#/simulations" class="button secondary">Thư viện mô phỏng</a></div>
  <div class="simulation-layout physics-first-layout"><section class="simulation-workbench"><div class="viewport-panel physics-first-panel">
    <div class="viewport-top"><span class="tag">SÂN THÍ NGHIỆM LỰC</span><span id="newton-time" class="time-label">t = 0 s</span></div>
    <div class="newton-scene physics-stage" id="newton-stage" role="group" aria-label="Mô phỏng khối chịu lực trên mặt bàn nằm ngang">
      <div class="physics-stage-tip" data-pve-layer="annotations">KÉO TAY NẮM <b>MÀU VÀNG</b> Ở ĐẦU VECTƠ F ĐỂ ĐỔI LỰC · KÉO KHỐI ĐỂ TUA</div>
      <svg class="newton-svg" id="newton-svg" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid meet" aria-hidden="false">
        <defs>
          <linearGradient id="nw-block-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f8f9a"/><stop offset=".55" stop-color="#3d6772"/><stop offset="1" stop-color="#2a4b55"/></linearGradient>
          <linearGradient id="nw-block-top" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9cc7cc"/><stop offset="1" stop-color="#7fb0b7"/></linearGradient>
          <linearGradient id="nw-g-bench" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdb48a"/><stop offset="1" stop-color="#9c815a"/></linearGradient>
          <radialGradient id="nw-g-shadow"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
        </defs>
        <g data-pve-layer="environment" aria-hidden="true"><line id="nw-origin" class="nw-origin"/><text id="nw-origin-label" class="nw-small-label">x = 0</text><text id="nw-strobe" class="nw-small-label nw-strobe"></text><g id="nw-ghosts"></g></g>
        <g data-pve-layer="apparatus" aria-hidden="true"><rect id="nw-bench-top" class="nw-bench-top"/><path id="nw-rough" class="nw-rough"/><rect id="nw-bench-face" fill="url(#nw-g-bench)"/><text id="nw-mu-label" class="nw-mu-label"></text></g>
        <g id="newton-block" class="newton-block" data-pve-layer="objects" role="slider" tabindex="0" aria-label="Kéo khối để xem các thời điểm chuyển động" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <ellipse id="nw-shadow" fill="url(#nw-g-shadow)"/><polygon id="nw-top" fill="url(#nw-block-top)"/><polygon id="nw-side" class="nw-side"/><rect id="nw-front" fill="url(#nw-block-front)" class="nw-front"/><rect id="nw-plate" class="nw-plate"/><text id="nw-mass" class="nw-mass"></text><rect id="nw-block-hit" class="nw-hit"/>
        </g>
        <g data-pve-layer="vectors" class="newton-vectors" aria-hidden="true">
          <g id="newton-friction-vector" class="newton-vector nw-vec nw-vec--friction"><line/><path/><text></text></g>
          <g id="nw-weight" class="newton-vector nw-vec nw-vec--weight"><line/><path/><text></text><path class="nw-break"/></g>
          <g id="nw-normal" class="newton-vector nw-vec nw-vec--normal"><line/><path/><text></text><path class="nw-break"/></g>
          <g id="newton-force-vector" class="newton-vector nw-vec nw-vec--force"><line/><path/><text></text></g>
          <g id="nw-velocity" class="newton-vector nw-vec nw-vec--velocity"><line/><path/><text></text><path class="nw-break"/></g>
          <g id="nw-accel" class="newton-vector nw-vec nw-vec--accel"><line/><path/><text></text><path class="nw-break"/></g>
          <g id="nw-resultant" class="newton-vector nw-vec nw-vec--resultant"><line/><path/><text></text><path class="nw-break"/></g>
          <circle id="nw-cg" class="nw-cg" r="4"/>
        </g>
        <g data-pve-layer="measurements" aria-hidden="true"><g id="nw-ruler" class="nw-ruler"></g></g>
        <g data-pve-layer="interaction"><g id="newton-force-handle" class="newton-force-handle" role="slider" tabindex="0" aria-label="Kéo tay nắm để thay đổi lực tác dụng" aria-valuemin="-80" aria-valuemax="80" aria-valuenow="22"><rect class="nw-hit" x="-34" y="-34" width="68" height="68"/><circle class="nw-grip" r="17"/><path class="nw-grip-arrows" d="M-9,0 h18 M-9,0 l5,-5 M-9,0 l5,5 M9,0 l-5,-5 M9,0 l-5,5"/><text id="newton-force-label" class="nw-handle-label" y="-27"></text></g></g>
      </svg>
      <div class="nw-legend" data-pve-layer="annotations" aria-hidden="true"><span class="k-force">F lực tác dụng</span><span class="k-friction">F<sub>ms</sub> ma sát</span><span class="k-weight">P trọng lực</span><span class="k-normal">N phản lực</span><span class="k-velocity">v</span><span class="k-accel">a</span></div>
      <div class="newton-direction" id="newton-direction" data-pve-layer="measurements" role="status">Hãy kéo lực để thử.</div>
    </div>
    <div class="newton-quick physics-first-quick" role="group" aria-label="Tình huống thử nhanh"><button type="button" class="button secondary" data-newton-preset="0">Cân bằng</button><button type="button" class="button secondary" data-newton-preset="25">Đẩy phải</button><button type="button" class="button secondary" data-newton-preset="-45">Đẩy trái</button><label class="physics-first-check"><input id="newton-show-forces" type="checkbox" checked> Hiện vectơ</label></div>
    <div class="playback-row physics-first-play"><button class="button primary" id="play">▶ Chạy</button><button class="button secondary" id="newton-restart" title="Giữ thông số hiện tại, đưa vật về trạng thái nghỉ tại t = 0">⏮ Thả lại từ đầu</button><button class="button secondary" id="reset">↺ Đặt lại</button><label class="speed-control">Tốc độ <select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
    <label class="timeline-label" for="scrubber">Tua thời gian <span id="newton-duration"></span></label><input id="scrubber" class="timeline-slider" type="range" min="0" max="1000" value="0" aria-label="Thời điểm mô phỏng">
    <div class="measurement-strip physics-first-meters">${readouts.map(([key,label,unit])=>`<div><span>${label}</span><strong data-newton-value="${key}">0</strong><small>${unit}</small></div>`).join('')}</div>
    <p id="result-state" class="physics-first-feedback" role="status"></p>
  </div></section>
  <aside class="control-panel physics-first-controls"><div class="control-heading"><h2>Tùy chỉnh điều kiện</h2><span>SI</span></div><p class="physics-first-caption">Thử ngay trên sân mô phỏng trước; những điều kiện khác có thể đổi ở đây.</p><div class="parameters">${fields.map(([key,label,unit])=>`<div class="parameter"><div class="parameter-title"><label for="${key}">${label}</label><output data-newton-output="${key}">${fmt(params[key])} ${unit}</output></div><input id="${key}" type="range" min="${LIMITS[key][0]}" max="${LIMITS[key][1]}" step="${LIMITS[key][2]}" value="${params[key]}"></div>`).join('')}</div><details class="assumptions"><summary>Giả thiết và giới hạn mô hình</summary><ul><li>Vật ban đầu đứng yên trên mặt phẳng ngang.</li><li>Ma sát nghỉ giữ vật đứng yên khi |F| ≤ μmg; khi chuyển động, dùng lực ma sát có độ lớn μmg.</li><li>Lực và gia tốc được quy ước có dấu. Có thể đổi lực khi vật đang chạy: vị trí, vận tốc và số liệu trước đó giữ nguyên, chỉ gia tốc đổi từ thời điểm đó. «Thả lại từ đầu» đưa vật về trạng thái nghỉ.</li></ul></details></aside></div>
  <details class="physics-first-graphs" open><summary><strong>Đồ thị x–t và v–t</strong><span> Theo cùng thời gian với vật</span></summary><div class="graphs-grid"><article class="graph-card" id="graph-position"></article><article class="graph-card" id="graph-velocity"></article></div></details><section id="simulation-measurements"></section>`;
  const $=selector=>main.querySelector(selector), bind=(selector,type,fn)=>$(selector).addEventListener(type,fn,{signal:abort.signal});
  const stage=$('#newton-stage'), block=$('#newton-block'),handle=$('#newton-force-handle');
  const svgRoot=$('#newton-svg'),H=400,FLOOR=300,SVGNS='http://www.w3.org/2000/svg';
  const scaleNote=document.createElement('p');scaleNote.className='scene-gesture-hint';stage.after(scaleNote);
  // Uniform-scale scene: height is fixed at 400 units, width follows the stage aspect so hit targets keep their pixel size.
  let W=1000,pxPerUnit=1,sceneReady=false,layoutKey='';
  const node=id=>svgRoot.querySelector(id),attr=(el,values)=>{for(const k in values)el.setAttribute(k,values[k]);};
  const vec=Object.fromEntries([['force','#newton-force-vector'],['friction','#newton-friction-vector'],['weight','#nw-weight'],['normal','#nw-normal'],['velocity','#nw-velocity'],['accel','#nw-accel'],['resultant','#nw-resultant']].map(([k,id])=>{const g=node(id);return [k,{g,line:g.querySelector('line'),head:g.querySelector('path'),label:g.querySelector('text'),brk:g.querySelector('.nw-break')}];}));
  const blockSize=()=>{const w=64+13*Math.sqrt(params.mass);return {w,h:w*.68,d:Math.min(16,w*.12)};};
  const forceScale=()=>clamp((W*.5-110)/80,.8,2.1); // viewport-only scale, independent of mass and force
  const extent=()=>Math.max(model.maxDistance,Math.abs(model.at(model.duration).position)); // drawn track always covers the full run
  const niceStep=span=>{const raw=span/4,mag=10**Math.floor(Math.log10(raw)),n=raw/mag;return (n<1.5?1:n<3.5?2:n<7.5?5:10)*mag;};
  function layoutStatic(){
    const span=extent(),key=`${W.toFixed(1)}|${params.friction}|${span}`;if(key===layoutKey)return;layoutKey=key;
    attr(node('#nw-bench-top'),{x:0,y:FLOOR,width:W,height:7});
    attr(node('#nw-bench-face'),{x:0,y:FLOOR+7,width:W,height:H-FLOOR-7});
    const amp=params.friction*4.2;let d=`M0,${FLOOR}`;
    if(amp>.05)for(let x=0;x<W;x+=7)d+=` L${(x+2.3).toFixed(1)},${(FLOOR-amp*(.55+.45*Math.sin(x*1.7))).toFixed(2)} L${(x+4.6).toFixed(1)},${FLOOR} L${x+7},${FLOOR}`;else d+=` L${W},${FLOOR}`;
    attr(node('#nw-rough'),{d});
    const mu=node('#nw-mu-label');attr(mu,{x:W-14,y:FLOOR+84,'text-anchor':'end'});attr(node('#nw-strobe'),{x:14,y:132});mu.textContent=params.friction<.005?'Mặt nhẵn · μ = 0':`Mặt bàn · μ = ${fmt(params.friction)}`;
    const cx=W/2,travel=.31*W,perMeter=travel/span,step=niceStep(span),ruler=node('#nw-ruler');
    const parts=[`<line x1="${cx-travel-20}" x2="${cx+travel+20}" y1="${FLOOR+16}" y2="${FLOOR+16}" class="nw-ruler-base"/>`];
    const first=-Math.floor(span/step)*step;
    for(let i=0;first+i*step/2<=span+1e-9;i++){const m=first+i*step/2,xx=cx+m*perMeter,major=i%2===0;parts.push(`<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${FLOOR+16}" y2="${FLOOR+(major?32:25)}"/>`);if(major)parts.push(`<text x="${xx.toFixed(1)}" y="${FLOOR+50}" text-anchor="middle">${(Math.round(m*100)/100).toLocaleString('vi-VN')}${Math.abs(m)<1e-9?' m':''}</text>`);}
    ruler.innerHTML=parts.join('');
    attr(node('#nw-origin'),{x1:cx,x2:cx,y1:FLOOR-212,y2:FLOOR});attr(node('#nw-origin-label'),{x:cx+6,y:FLOOR-202}); // above the ΣF/a/v rows
  }
  function arrow(item,x,y,len,angle,text,sub='',maxLen=Infinity,{mid=false,side=1}={}){
    const shown=Math.min(len,maxLen);
    if(!(shown>1.5)){item.g.setAttribute('visibility','hidden');return;}
    item.g.setAttribute('visibility','visible');
    const dx=Math.cos(angle),dy=-Math.sin(angle),ex=x+dx*shown,ey=y+dy*shown,head=Math.min(15,shown*.45),hw=head*.5;
    attr(item.line,{x1:x,y1:y,x2:ex-dx*head*.8,y2:ey-dy*head*.8});
    item.head.setAttribute('d',`M${ex},${ey} L${ex-dx*head-dy*hw},${ey-dy*head+dx*hw} L${ex-dx*head+dy*hw},${ey-dy*head-dx*hw} Z`);
    const horizontal=Math.abs(dx)>.5;
    // Labels sit beyond the arrow head (or above the shaft for F) so they never cover the block or a neighbouring vector.
    const room=(text.length+sub.length)*8.6+10,out=dx>0?ex+room<W:ex-room>0;
    if(horizontal)attr(item.label,mid?{x:(x+ex)/2,y:ey+22,'text-anchor':'middle'}:out?{x:ex+(dx>0?7:-7),y:ey+6,'text-anchor':dx>0?'start':'end'}:{x:ex,y:ey-11,'text-anchor':dx>0?'end':'start'});
    else attr(item.label,{x:ex+side*10,y:ey+(dy>0?-4:-6),'text-anchor':side>0?'start':'end'}); // upward labels sit above the head, clear of the block's mass plate
    const html=`${text}${sub?`<tspan class="nw-sub">${sub}</tspan>`:''}`;if(item.html!==html){item.label.innerHTML=html;item.html=html;}
    if(item.brk){if(len>maxLen){const mx=x+dx*shown*.55,my=y+dy*shown*.55;item.brk.setAttribute('d',`M${mx-8},${my-3} l16,-5 M${mx-8},${my+4} l16,-5`);item.brk.setAttribute('visibility','visible');}else item.brk.setAttribute('visibility','hidden');}
  }
  function drawScene(s,time){
    layoutStatic();
    const {w,h,d}=blockSize(),cx=W/2,travel=.31*W,perMeter=travel/extent();
    const x=cx+clamp(s.position*perMeter,-travel,travel),top=FLOOR-h,cy=FLOOR-h/2;
    block.setAttribute('transform',`translate(${x.toFixed(2)},0)`);
    attr(node('#nw-shadow'),{cx:0,cy:FLOOR+2,rx:w*.62,ry:6});
    attr(node('#nw-front'),{x:-w/2,y:top,width:w,height:h,rx:3});
    node('#nw-top').setAttribute('points',`${-w/2},${top} ${-w/2+d},${top-d*.6} ${w/2+d},${top-d*.6} ${w/2},${top}`);
    node('#nw-side').setAttribute('points',`${w/2},${FLOOR} ${w/2+d},${FLOOR-d*.6} ${w/2+d},${top-d*.6} ${w/2},${top}`);
    const massText=`${params.mass.toLocaleString('vi-VN')} kg`,natural=massText.length*8.6,plateW=Math.min(12+natural,w/2-11),massEl=node('#nw-mass');
    attr(node('#nw-plate'),{x:-w/2+5,y:top+5,width:plateW,height:22,rx:4});
    attr(massEl,{x:-w/2+5+plateW/2,y:top+21,'text-anchor':'middle'});massEl.textContent=massText;
    if(natural>plateW-8)attr(massEl,{textLength:plateW-8,lengthAdjust:'spacingAndGlyphs'});else{massEl.removeAttribute('textLength');massEl.removeAttribute('lengthAdjust');}
    const hitW=Math.max(w+d,50/pxPerUnit),hitH=Math.max(h+d,50/pxPerUnit);attr(node('#nw-block-hit'),{x:-hitW/2,y:FLOOR-hitH,width:hitW,height:hitH});
    block.setAttribute('aria-valuenow',String(Math.round(100*time/Math.max(model.duration,.001))));
    block.setAttribute('aria-valuetext',`t = ${fmt(time)} s, x = ${fmt(s.position)} m`);
    // Ghost outlines at equal time steps: growing spacing makes the acceleration visible.
    const ghosts=node('#nw-ghosts'),dt=model.duration/10,count=s.moving?Math.min(10,Math.floor(time/dt+1e-9)):0;
    while(ghosts.childElementCount<10)ghosts.append(document.createElementNS(SVGNS,'rect'));
    [...ghosts.children].forEach((r,i)=>{if(i>=count){r.setAttribute('visibility','hidden');return;}const gx=cx+clamp(model.at(i*dt).position*perMeter,-travel,travel);attr(r,{x:gx-w/2,y:top,width:w,height:h,rx:3,visibility:'visible',opacity:(.25+.45*(i+1)/Math.max(count,1)).toFixed(2)});});
    $('#nw-strobe').textContent=count?`Hoạt nghiệm · Δt = ${fmt(dt)} s`:'';
    // Free-body diagram: one scale (units per newton) for F, Fms, P, N so their lengths compare honestly.
    const k=forceScale(),sign=s.force>=0?1:-1,face=x+sign*(w/2+(sign>0?d*.5:0)),vmax=Math.min(140,H-cy-14);
    arrow(vec.force,face,cy,Math.abs(s.force)*k,sign>0?0:Math.PI,'F','',Infinity,{mid:true});
    // Friction acts along the contact surface, drawn from the trailing bottom edge so it never hides under the block.
    const fs=s.frictionSign??-sign; // friction opposes v while sliding, F while held
    arrow(vec.friction,x+fs*w/2,FLOOR,s.frictionForce*k,fs>0?0:Math.PI,'F',`${s.moving?'mst':'msn'} = ${fmt(s.frictionForce)} N`);
    const weight=params.mass*params.gravity;
    arrow(vec.weight,x,cy,weight*k,-Math.PI/2,'P',` = ${fmt(weight)} N`,Math.max(60,vmax),{side:1});
    arrow(vec.normal,x,FLOOR,weight*k,Math.PI/2,'N',` = ${fmt(weight)} N`,Math.max(60,vmax),{side:-sign});
    // N acts at the contact face; when its head is still inside the block (small screens) lift only the label above the block.
    if(Number(vec.normal.label.getAttribute('y'))>top-d-6)vec.normal.label.setAttribute('y',String(top-d-6));
    // Keep the weight label clear of the ruler numbers.
    if(Number(vec.weight.label.getAttribute('y'))>FLOOR+34)vec.weight.label.setAttribute('y',String(FLOOR+14));
    // On narrow stages the F label sits right beside the weight label: drop the weight label one line.
    if(W<400)vec.weight.label.setAttribute('y',String(Math.max(Number(vec.weight.label.getAttribute('y')),Number(vec.force.label.getAttribute('y'))+22)));
    attr(node('#nw-cg'),{cx:x,cy});
    // Fixed scales (7 units per m/s, 14 units per m/s²) across runs; break marks show when an arrow is capped.
    arrow(vec.velocity,x+sign*14,top-d-30,Math.abs(s.velocity)*7,s.velocity>=0?0:Math.PI,'v',` = ${fmt(Math.abs(s.velocity))} m/s`,w*1.5);
    arrow(vec.accel,x+sign*14,top-d-58,s.moving?Math.abs(s.acceleration)*14:0,s.acceleration>=0?0:Math.PI,'a',` = ${fmt(Math.abs(s.acceleration))} m/s²`,w*1.5);
    arrow(vec.resultant,x+sign*14,top-d-86,Math.abs(s.netForce)*k,s.netForce>=0?0:Math.PI,'ΣF',` = ${fmt(s.netForce)} N`,w*1.5);
    scaleNote.textContent='Mọi vectơ lực cùng một tỉ lệ; ΣF (nét đứt) là tổng lực. v và a dùng thang riêng. Dấu //: vectơ đã rút gọn cho vừa khung.';
    // Grip sits just beyond the F arrow head, clamped inside the scene.
    const gx=clamp(face+sign*(Math.abs(s.force)*k+22),26,W-26);
    handle.setAttribute('transform',`translate(${gx.toFixed(2)},${cy.toFixed(2)})`);
    const gripLabel=$('#newton-force-label');attr(gripLabel,gx<70?{x:-19,'text-anchor':'start'}:gx>W-70?{x:19,'text-anchor':'end'}:{x:0,'text-anchor':'middle'});
    $("#newton-force-label").textContent=`${s.force>0?"+":""}${fmt(s.force)} N`;handle.setAttribute("aria-valuenow",String(s.force));handle.setAttribute("aria-valuetext",`${fmt(s.force)} N`);
  }
  const scene=new VisualScene({root:stage,id:'newton',duration:model.duration,resize:({rect})=>{
    if(!(rect?.width>0&&rect?.height>0))return;
    W=Math.max(320,H*rect.width/rect.height);pxPerUnit=rect.height/H;svgRoot.setAttribute('viewBox',`0 0 ${W.toFixed(2)} ${H}`);layoutKey='';
    if(sceneReady)drawScene(model.at(timeline.state.get().time),timeline.state.get().time);
  }}).mount();
  context.visualScene=scene;
  const graphs=[new GraphRenderer($('#graph-position'),{key:'position',label:'Độ dời · x–t',unit:'m',role:'teal'}),new GraphRenderer($('#graph-velocity'),{key:'velocity',label:'Vận tốc · v–t',unit:'m/s',role:'blue'})];
  const timeline=new Timeline(model.duration,frame,()=>{progress.complete('newton');persist();});
  mountMeasurementPanel($('#simulation-measurements'),{
    columns:[{key:'t',label:'Thời gian',unit:'s',csv:'t_s'},{key:'position',label:'Độ dời',unit:'m',csv:'x_m'},{key:'velocity',label:'Vận tốc',unit:'m/s',csv:'v_m_s'},{key:'acceleration',label:'Gia tốc',unit:'m/s²',csv:'a_m_s2'},{key:'netForce',label:'Hợp lực',unit:'N',csv:'net_force_N'},{key:'frictionForce',label:'Ma sát',unit:'N',csv:'friction_N'}],
    state:()=>model.at(timeline.state.get().time),filename:'physicslab-newton-measurements.csv',signal:abort.signal
    , experiment:{id:'newton',title:'Định luật II Newton',parameters:()=>({...params}),assumptions:'Vật ban đầu đứng yên. Lực không đổi trong từng đoạn (đổi lực giữa chừng giữ liên tục vị trí và vận tốc) trên mặt phẳng ngang; cùng hệ số cho giới hạn ma sát nghỉ và ma sát trượt. Bỏ qua cản không khí.',reset:()=>{timeline.reset(model.duration);persist();},seek:time=>{timeline.seek(time);persist();},subscribe:fn=>timeline.state.subscribe(fn)}
  });
  function persist(){progress.session('newton',{parameters:{...params},time:timeline.state.get().time,...(model.changes?.length?{initial:{...model.initialParameters},changes:model.changes.map(change=>({time:change.time,parameters:{...change.parameters}}))}:{})});}
  function frame(time){
    const s=model.at(time),playing=timeline.state.get().playing;
    scene.duration=model.duration;scene.renderFrame(time,s);
    graphs.forEach(g=>g.update(time));
    $('#newton-time').textContent=`t = ${fmt(time)} s`;
    $('#newton-duration').textContent=`0 – ${fmt(model.duration)} s`;
    $('#scrubber').value=String(1000*time/Math.max(model.duration,.001));
    $('#play').textContent=playing?'Ⅱ Tạm dừng':time>=model.duration?'↺ Chạy lại':'▶ Chạy';
    drawScene(s,time);
    for(const [key] of readouts){const element=$(`[data-newton-value="${key}"]`);element.textContent=fmt(s[key]);}
    const held=!s.moving,slowing=s.moving&&s.velocity*s.acceleration<-1e-12;
    $('#newton-direction').textContent=held?(Math.abs(s.force)>0?'ĐỨNG YÊN · MA SÁT NGHỈ':'ĐỨNG YÊN'):slowing?`CHẬM DẦN · ĐANG SANG ${s.velocity>0?'PHẢI':'TRÁI'}`:s.force>0?'ĐẨY SANG PHẢI':'ĐẨY SANG TRÁI';
    const change=model.changes?.length&&time>=model.changes.at(-1).time?` Lực đã đổi tại t = ${fmt(model.changes.at(-1).time)} s: vị trí và vận tốc giữ liên tục, chỉ gia tốc đổi.`:'';
    $('#result-state').textContent=(held?(Math.abs(s.force)>0?`Ma sát nghỉ cân bằng lực ${fmt(Math.abs(s.force))} N. Chưa có gia tốc.`:'Không có lực kéo và vật đứng yên.'):`Hợp lực ${fmt(s.netForce)} N tạo gia tốc ${fmt(s.acceleration)} m/s². Đổi khối lượng để quan sát a = Fₕ/m.`)+change;
  }
  function apply(next,{restart=false}={}){
    try{
      // Mid-run changes continue the same motion (x, v, history kept); at t = 0 or after the run they start a new release.
      const {time,playing}=timeline.state.get(),continuing=!restart&&time>1e-9&&time<model.duration-1e-9;
      model=continuing?continueNewtonMotion(model,time,next):createNewtonMotion(next);params={...model.parameters};
      for(const [key,,unit] of fields){$(`#${key}`).value=String(params[key]);$(`[data-newton-output="${key}"]`).textContent=`${fmt(params[key])} ${unit}`;}
      graphs.forEach(g=>g.setModel(model));
      if(continuing){timeline.duration=model.duration;timeline.completed=false;timeline.seek(time);if(playing)timeline.play();}else timeline.reset(model.duration);
      persist();
    }catch(error){$('#result-state').textContent=error.message;}
  }
  function setForce(f){const [min,max,step]=LIMITS.force;const value=quantizeParameter((clamp(f,min,max)-min)/(max-min),{min,max,step});if(value!==params.force)apply({...params,force:value});}
  for(const [key] of fields)bind(`#${key}`,'input',e=>apply({...params,[key]:Number(e.target.value)}));
  bind('#play','click',()=>timeline.state.get().playing?timeline.pause():timeline.play());
  bind('#reset','click',()=>{apply({...NEWTON_DEFAULTS},{restart:true});});
  bind('#newton-restart','click',()=>{apply({...params},{restart:true});});
  bind('#scrubber','input',e=>{timeline.seek(Number(e.target.value)/1000*model.duration);persist();});
  bind('#playback-rate','change',e=>timeline.rate(Number(e.target.value)));
  main.querySelectorAll('[data-newton-preset]').forEach(node=>node.addEventListener('click',()=>setForce(Number(node.dataset.newtonPreset)),{signal:abort.signal}));
  bind('#newton-show-forces','change',e=>stage.classList.toggle('hide-vectors',!e.target.checked));
  scene.registerCleanup(bindDragHandle(handle,{axis:'x',min:-80,max:80,step:1,getValue:()=>params.force,setValue:setForce,span:()=>Math.max(120,160*forceScale()*pxPerUnit),pause:()=>timeline.pause(),commit:persist,signal:abort.signal}));
  block.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.stopPropagation();timeline.pause();blockGesture={id:e.pointerId,start:e.clientX,time:timeline.state.get().time,width:Math.max(200,stage.getBoundingClientRect().width)};block.setPointerCapture(e.pointerId);},{signal:abort.signal});
  block.addEventListener('pointermove',e=>{if(blockGesture?.id!==e.pointerId)return;timeline.seek(blockGesture.time+(e.clientX-blockGesture.start)/blockGesture.width*model.duration*2);},{signal:abort.signal});
  const endBlock=e=>{if(blockGesture?.id===e.pointerId){try{if(block.hasPointerCapture?.(e.pointerId))block.releasePointerCapture(e.pointerId);}catch{/* detached target */}blockGesture=null;persist();}};
  block.addEventListener('pointerup',endBlock,{signal:abort.signal});block.addEventListener('pointercancel',endBlock,{signal:abort.signal});block.addEventListener('lostpointercapture',endBlock,{signal:abort.signal});
  block.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();timeline.seek(timeline.state.get().time+(e.key==='ArrowRight'?1:-1)*model.duration/40);persist();},{signal:abort.signal});
  scene.registerCleanup(()=>{if(blockGesture){try{if(block.hasPointerCapture?.(blockGesture.id))block.releasePointerCapture(blockGesture.id);}catch{/* detached target */}blockGesture=null;}});
  const unsubscribe=timeline.state.subscribe(s=>{$('#play').textContent=s.playing?'Ⅱ Tạm dừng':s.time>=model.duration?'↺ Chạy lại':'▶ Chạy';});
  sceneReady=true;graphs.forEach(g=>g.setModel(model));timeline.reset(model.duration);timeline.seek(savedTime);frame(timeline.state.get().time);
  context.activeSimulation=()=>({id:'newton',parameters:{...params},state:timeline.state.get(),measurements:model.at(timeline.state.get().time),graphs:['position','velocity']});
  return ()=>{persist();abort.abort();unsubscribe();timeline.destroy();scene.destroy();if(context.visualScene===scene)context.visualScene=null;context.activeSimulation=null;};
}
