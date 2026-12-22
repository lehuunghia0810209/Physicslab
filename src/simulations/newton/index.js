/** Newton studio — direct-force workbench with one model for scene, readouts and graphs. */
import './newton.css';
import '../simulation-first-half.css';
import '../../styles/sim-scenes-a.css';
import { createNewtonMotion, continueNewtonMotion, NEWTON_DEFAULTS } from '../../core/newton.js';
import { clamp, format, rulerLabelEvery } from '../../core/units.js';
import { GraphRenderer } from '../../engines/graph.js';
import { Timeline } from '../../engines/timeline.js';
import { quantizeParameter } from '../../core/direct-manipulation.js';
import { mountMeasurementPanel } from '../../app/measurement-panel.js';
import { VisualScene, bindDragHandle } from '../../engines/visual-engine.js';
import { newtonBlockSize, newtonMassPlate, resolveNewtonForceLabels } from './scene-layout.js';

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
    <div class="newton-scene physics-stage" id="newton-stage" role="group" aria-label="Mô phỏng xe lăn chịu lực trên đường ray nhôm nằm ngang">
      <div class="physics-stage-tip" data-pve-layer="annotations">Kéo đầu đo lực để đổi F · kéo xe để tua thời gian</div>
      <svg class="newton-svg" id="newton-svg" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid meet" aria-hidden="false">
        <defs>
          <linearGradient id="nw-block-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--nw-trolley-hi)"/><stop offset=".55" style="stop-color:var(--nw-trolley-mid)"/><stop offset="1" style="stop-color:var(--nw-trolley-lo)"/></linearGradient>
          <linearGradient id="nw-block-top" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--nw-trolley-top)"/><stop offset="1" style="stop-color:var(--nw-trolley-hi)"/></linearGradient>
          <linearGradient id="nw-g-bench" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--nw-track-hi)"/><stop offset=".45" style="stop-color:var(--nw-track-mid)"/><stop offset="1" style="stop-color:var(--nw-track-lo)"/></linearGradient>
          <linearGradient id="nw-disc-grad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--nw-disc-lo)"/><stop offset=".35" style="stop-color:var(--nw-disc-hi)"/><stop offset="1" style="stop-color:var(--nw-disc-lo)"/></linearGradient>
          <linearGradient id="nw-probe-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--nw-probe-hi)"/><stop offset="1" style="stop-color:var(--nw-probe-lo)"/></linearGradient>
          <radialGradient id="nw-g-shadow"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
        </defs>
        <g data-pve-layer="environment" aria-hidden="true"><g id="nw-wall-rules"></g><line id="nw-origin" class="nw-origin"/><text id="nw-origin-label" class="nw-small-label">x = 0</text><text id="nw-strobe" class="nw-small-label nw-strobe"></text><g id="nw-ghosts"></g></g>
        <g data-pve-layer="apparatus" aria-hidden="true">
          <rect id="nw-lab-bench" class="nw-lab-bench"/><line id="nw-bench-edge" class="nw-bench-edge"/>
          <g id="nw-track-feet"></g>
          <rect id="nw-bench-top" class="nw-bench-top"/><path id="nw-rough" class="nw-rough"/>
          <rect id="nw-bench-face" class="nw-track-beam" fill="url(#nw-g-bench)"/><rect id="nw-track-groove" class="nw-track-groove"/>
          <rect id="nw-track-cap-l" class="nw-track-cap" rx="2"/><rect id="nw-track-cap-r" class="nw-track-cap" rx="2"/>
          <text id="nw-mu-label" class="nw-mu-label"></text>
          <g id="nw-force-probe"><line id="nw-probe-rod" class="nw-probe-rod"/><circle id="nw-probe-eye" class="nw-probe-body" r="3.6"/></g>
        </g>
        <g id="newton-block" class="newton-block" data-pve-layer="objects" role="slider" tabindex="0" aria-label="Kéo xe để xem các thời điểm chuyển động" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <ellipse id="nw-shadow" fill="url(#nw-g-shadow)"/><polygon id="nw-top" class="nw-top-deck" fill="url(#nw-block-top)"/><g id="nw-discs"></g><polygon id="nw-side" class="nw-side"/><rect id="nw-front" fill="url(#nw-block-front)" class="nw-front"/><g id="nw-wheels"></g><rect id="nw-plate" class="nw-plate"/><text id="nw-mass" class="nw-mass"></text><rect id="nw-block-hit" class="nw-hit"/>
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
        <g data-pve-layer="interaction"><g id="newton-force-handle" class="newton-force-handle" role="slider" tabindex="0" aria-label="Kéo tay nắm để thay đổi lực tác dụng" aria-valuemin="-80" aria-valuemax="80" aria-valuenow="22"><rect class="nw-hit" x="-34" y="-34" width="68" height="68"/><rect class="nw-probe-body" x="-23" y="-11" width="46" height="22" rx="11"/><rect class="nw-probe-window" x="-19" y="-4" width="8" height="8" rx="2"/><line class="nw-probe-tick" x1="-15" y1="-4" x2="-15" y2="4"/><circle class="nw-grip" r="15"/><path class="nw-grip-arrows" d="M-8,0 h16 M-8,0 l4.5,-4.5 M-8,0 l4.5,4.5 M8,0 l-4.5,-4.5 M8,0 l-4.5,4.5"/><text id="newton-force-label" class="nw-handle-label" y="-26"></text></g></g>
      </svg>
      <div class="nw-legend" data-pve-layer="annotations" aria-hidden="true"><span class="k-resultant">ΣF hợp lực</span><span class="k-accel">a</span><span class="k-force">F lực</span><span class="k-friction">F<sub>ms</sub> ma sát</span><span class="k-weight">P</span><span class="k-normal">N</span><span class="k-velocity">v</span></div>
      <div class="newton-direction" id="newton-direction" data-pve-layer="measurements" role="status">Hãy kéo lực để thử.</div>
    </div>
    <div class="newton-quick physics-first-quick" role="group" aria-label="Tình huống thử nhanh"><button type="button" class="button secondary" data-newton-preset="0">Cân bằng</button><button type="button" class="button secondary" data-newton-preset="25">Đẩy phải</button><button type="button" class="button secondary" data-newton-preset="-45">Đẩy trái</button><label class="physics-first-check"><input id="newton-show-forces" type="checkbox" checked> Hiện vectơ</label></div>
    <div class="playback-row physics-first-play"><button class="button primary" id="play">▶ Chạy</button><button class="button secondary" id="newton-restart" title="Giữ thông số hiện tại, đưa vật về trạng thái nghỉ tại t = 0">Thả lại từ đầu</button><button class="button secondary" id="reset">↺ Đặt lại</button><label class="speed-control">Tốc độ <select id="playback-rate" aria-label="Tốc độ phát"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div>
    <label class="timeline-label" for="scrubber">Tua thời gian <span id="newton-duration"></span></label><input id="scrubber" class="timeline-slider" type="range" min="0" max="1000" value="0" aria-label="Thời điểm mô phỏng">
    <div class="measurement-strip physics-first-meters">${readouts.map(([key,label,unit])=>`<div><span>${label}</span><strong data-newton-value="${key}">0</strong><small>${unit}</small></div>`).join('')}</div>
    <p id="result-state" class="physics-first-feedback" role="status"></p>
  </div></section>
  <aside class="control-panel physics-first-controls"><div class="control-heading"><h2>Tùy chỉnh điều kiện</h2><span>SI</span></div><p class="physics-first-caption">Thử ngay trên sân mô phỏng trước; những điều kiện khác có thể đổi ở đây.</p><div class="parameters">${fields.map(([key,label,unit])=>`<div class="parameter"><div class="parameter-title"><label for="${key}">${label}</label><output data-newton-output="${key}">${fmt(params[key])} ${unit}</output></div><input id="${key}" type="range" min="${LIMITS[key][0]}" max="${LIMITS[key][1]}" step="${LIMITS[key][2]}" value="${params[key]}"></div>`).join('')}</div><details class="assumptions"><summary>Giả thiết và giới hạn mô hình</summary><ul><li>Vật ban đầu đứng yên trên mặt phẳng ngang.</li><li>Ma sát nghỉ giữ vật đứng yên khi |F| ≤ μmg; khi chuyển động, dùng lực ma sát có độ lớn μmg.</li><li>Lực và gia tốc được quy ước có dấu. Có thể đổi lực khi vật đang chạy: vị trí, vận tốc và số liệu trước đó giữ nguyên, chỉ gia tốc đổi từ thời điểm đó. «Thả lại từ đầu» đưa vật về trạng thái nghỉ.</li></ul></details></aside></div>
  <details class="physics-first-graphs" open><summary><strong>Đồ thị x–t và v–t</strong><span> Theo cùng thời gian với vật</span></summary><div class="graphs-grid"><article class="graph-card" id="graph-position"></article><article class="graph-card" id="graph-velocity"></article></div></details><section id="simulation-measurements"></section>`;
  const $=selector=>main.querySelector(selector), bind=(selector,type,fn)=>$(selector).addEventListener(type,fn,{signal:abort.signal});
  const stage=$('#newton-stage'), block=$('#newton-block'),handle=$('#newton-force-handle');
  const svgRoot=$('#newton-svg'),H=400,FLOOR=300;
  const scaleNote=document.createElement('p');scaleNote.className='scene-gesture-hint';stage.after(scaleNote);
  // Uniform-scale scene: height is fixed at 400 units, width follows the stage aspect so hit targets keep their pixel size.
  let W=1000,pxPerUnit=1,sceneReady=false,layoutKey='';
  const node=id=>svgRoot.querySelector(id),attr=(el,values)=>{for(const k in values)el.setAttribute(k,values[k]);};
  const vec=Object.fromEntries([['force','#newton-force-vector'],['friction','#newton-friction-vector'],['weight','#nw-weight'],['normal','#nw-normal'],['velocity','#nw-velocity'],['accel','#nw-accel'],['resultant','#nw-resultant']].map(([k,id])=>{const g=node(id);return [k,{g,line:g.querySelector('line'),head:g.querySelector('path'),label:g.querySelector('text'),brk:g.querySelector('.nw-break')}];}));
  const blockSize=()=>newtonBlockSize(params.mass);
  const forceScale=()=>clamp((W*.5-110)/80,.8,2.1); // viewport-only scale, independent of mass and force
  const extent=()=>Math.max(model.maxDistance,Math.abs(model.at(model.duration).position)); // drawn track always covers the full run
  const niceStep=span=>{const raw=span/4,mag=10**Math.floor(Math.log10(raw)),n=raw/mag;return (n<1.5?1:n<3.5?2:n<7.5?5:10)*mag;};
  function layoutStatic(){
    const span=extent(),key=`${W.toFixed(1)}|${params.friction}|${span}|${params.force<0}`;if(key===layoutKey)return;layoutKey=key;
    const trackX=18,trackW=Math.max(240,W-36),benchY=FLOOR+66;
    // Neutral pale lab wall guidelines.
    const wallRules=[];
    for(let rx=120;rx<W-60;rx+=120)wallRules.push(`<line class="nw-wall-rule" x1="${rx}" y1="0" x2="${rx}" y2="${benchY}"/>`);
    node('#nw-wall-rules').innerHTML=wallRules.join('');

    // Lab bench below the levelling feet, extruded aluminium track and end caps.
    attr(node('#nw-lab-bench'),{x:0,y:benchY,width:W,height:H-benchY});
    attr(node('#nw-bench-edge'),{x1:0,y1:benchY,x2:W,y2:benchY});
    attr(node('#nw-bench-top'),{x:trackX,y:FLOOR,width:trackW,height:6});
    attr(node('#nw-bench-face'),{x:trackX,y:FLOOR+6,width:trackW,height:30});
    attr(node('#nw-track-groove'),{x:trackX+6,y:FLOOR+10,width:trackW-12,height:3});
    attr(node('#nw-track-cap-l'),{x:trackX-5,y:FLOOR-4,width:7,height:40});
    attr(node('#nw-track-cap-r'),{x:trackX+trackW-2,y:FLOOR-4,width:7,height:40});

    // Adjustable steel levelling feet with rubber pads supporting the aluminium track.
    const footXs=W>680?[trackX+46,W-trackX-46]:[trackX+28,W-trackX-28];
    node('#nw-track-feet').innerHTML=footXs.map(fx=>
      `<rect class="nw-foot-stem" x="${(fx-5).toFixed(1)}" y="${FLOOR+36}" width="10" height="${benchY-(FLOOR+36)-5}"/>`
      +`<rect class="nw-foot-stem" x="${(fx-9).toFixed(1)}" y="${FLOOR+44}" width="18" height="4" rx="1"/>`
      +`<rect class="nw-foot-pad" x="${(fx-14).toFixed(1)}" y="${benchY-6}" width="28" height="6" rx="2"/>`
    ).join('');

    // Subtle matte friction-liner micro-strip on the aluminium track when μ > 0.
    const amp=params.friction*2.2;let d=`M${trackX},${FLOOR}`;
    if(amp>.04){
      for(let x=trackX;x<trackX+trackW;x+=6)d+=` L${(x+2).toFixed(1)},${(FLOOR-amp).toFixed(2)} L${(x+4).toFixed(1)},${FLOOR} L${Math.min(trackX+trackW,x+6)},${FLOOR}`;
    }else d+=` L${trackX+trackW},${FLOOR}`;
    attr(node('#nw-rough'),{d});

    const mu=node('#nw-mu-label');attr(mu,{x:W-14,y:FLOOR+86,'text-anchor':'end'});attr(node('#nw-strobe'),{x:14,y:54});
    mu.textContent=params.friction<.005?'Ray nhôm nhẵn · μ = 0':`${W<500?'':'Ray nhôm · '}μ = ${fmt(params.friction)}`;
    const cx=W/2,travel=.31*W,perMeter=travel/span,step=niceStep(span),ruler=node('#nw-ruler');
    const parts=[`<line x1="${cx-travel-20}" x2="${cx+travel+20}" y1="${FLOOR+16}" y2="${FLOOR+16}" class="nw-ruler-base"/>`];
    const majors=Math.floor(span/step),first=-majors*step,every=rulerLabelEvery(step*perMeter,(-majors*step).toLocaleString('vi-VN').length);
    for(let i=0;first+i*step/2<=span+1e-9;i++){const m=first+i*step/2,xx=cx+m*perMeter,major=i%2===0;parts.push(`<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${FLOOR+16}" y2="${FLOOR+(major?32:25)}"/>`);if(major&&(i/2-majors)%every===0)parts.push(`<text x="${xx.toFixed(1)}" y="${FLOOR+52}" text-anchor="middle">${(Math.round(m*100)/100).toLocaleString('vi-VN')}${Math.abs(m)<1e-9?' m':''}</text>`);}
    ruler.innerHTML=parts.join('');
    attr(node('#nw-origin'),{x1:cx,x2:cx,y1:FLOOR-212,y2:FLOOR});attr(node('#nw-origin-label'),{x:cx+(params.force<0?6:-6),y:FLOOR-202,'text-anchor':params.force<0?'start':'end'}); // on the side the ΣF/a arrows leave free
  }
  function drawScene(s,time){
    layoutStatic();
    const {w,h,d}=blockSize(),cx=W/2,travel=.31*W,perMeter=travel/extent();
    const x=cx+clamp(s.position*perMeter,-travel,travel),top=FLOOR-h,cy=FLOOR-h/2;
    const chassisBottom=FLOOR-8,chassisH=Math.max(26,chassisBottom-top);
    block.setAttribute('transform',`translate(${x.toFixed(2)},0)`);
    attr(node('#nw-shadow'),{cx:0,cy:FLOOR+1,rx:w*.56,ry:4.5});
    attr(node('#nw-front'),{x:-w/2,y:top,width:w,height:chassisH,rx:3});
    node('#nw-top').setAttribute('points',`${-w/2},${top} ${-w/2+d},${top-d*.6} ${w/2+d},${top-d*.6} ${w/2},${top}`);
    node('#nw-side').setAttribute('points',`${w/2},${chassisBottom} ${w/2+d},${chassisBottom-d*.6} ${w/2+d},${top-d*.6} ${w/2},${top}`);

    // Precision ball-bearing wheels under the trolley chassis resting on the aluminium track.
    const wheelOff=Math.max(12,w/2-13);
    node('#nw-wheels').innerHTML=[-wheelOff,wheelOff].map(wx=>
      `<circle class="nw-wheel-tire" cx="${wx.toFixed(1)}" cy="${FLOOR-7}" r="7"/>`
      +`<circle class="nw-wheel-hub" cx="${wx.toFixed(1)}" cy="${FLOOR-7}" r="2.8"/>`
    ).join('');

    // Slotted brass calibration mass discs stacked on the trolley deck (count scales with mass, clear of v arrow).
    const discCount=clamp(Math.round(1+(params.mass-1)/7),1,5);
    const discW=Math.min(34,w*.42),discX=d*.45,deckY=top-d*.35;
    const discs=[`<rect class="nw-disc-pin" x="${(discX-2).toFixed(1)}" y="${(deckY-discCount*4.2-4).toFixed(1)}" width="4" height="${(discCount*4.2+4).toFixed(1)}" rx="1"/>`];
    for(let i=0;i<discCount;i++){
      const dy=deckY-(i+1)*4.2;
      discs.push(`<rect class="nw-disc-body" x="${(discX-discW/2).toFixed(1)}" y="${dy.toFixed(1)}" width="${discW.toFixed(1)}" height="3.8" rx="1.4"/>`);
    }
    node('#nw-discs').innerHTML=discs.join('');

    const massText=`${params.mass.toLocaleString('vi-VN')} kg`,plate=newtonMassPlate(w,h,massText),massEl=node('#nw-mass');
    attr(node('#nw-plate'),{x:plate.x.toFixed(1),y:(top+plate.localY).toFixed(1),width:plate.width.toFixed(1),height:plate.height.toFixed(1),rx:4});
    attr(massEl,{x:plate.textX.toFixed(1),y:(top+plate.textOffsetY).toFixed(1),'text-anchor':'middle'});
    massEl.classList.toggle('is-compact',plate.compact);
    massEl.textContent=massText;
    if(plate.textLength)attr(massEl,{textLength:plate.textLength.toFixed(1),lengthAdjust:'spacingAndGlyphs'});else{massEl.removeAttribute('textLength');massEl.removeAttribute('lengthAdjust');}
    const hitW=Math.max(w+d,50/pxPerUnit),hitH=Math.max(h+d,50/pxPerUnit);attr(node('#nw-block-hit'),{x:-hitW/2,y:FLOOR-hitH,width:hitW,height:hitH});
    block.setAttribute('aria-valuenow',String(Math.round(100*time/Math.max(model.duration,.001))));
    block.setAttribute('aria-valuetext',`t = ${fmt(time)} s, x = ${fmt(s.position)} m`);

    // Equal-time stroboscopic ghosts: growing spacing between snapshots makes acceleration visible.
    const ghosts=node('#nw-ghosts'),dt=model.duration/10,count=s.moving&&time>1e-6?Math.min(10,Math.floor(time/dt+1e-9)+1):0;
    if(!count){
      ghosts.replaceChildren();
    }else{
      const gParts=[],pts=[];
      for(let i=0;i<count;i++){
        const gx=cx+clamp(model.at(i*dt).position*perMeter,-travel,travel);
        pts.push(gx);
        const op=(.34+.46*(i+1)/Math.max(count,1)).toFixed(2);
        gParts.push(`<rect class="nw-ghost-box" x="${(gx-w/2).toFixed(1)}" y="${top.toFixed(1)}" width="${w.toFixed(1)}" height="${chassisH.toFixed(1)}" rx="3" opacity="${op}"/>`);
      }
      if(pts.length){
        const x0=pts[0];
        gParts.push(`<line class="nw-ghost-track" x1="${x0.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${x.toFixed(1)}" y2="${cy.toFixed(1)}"/>`);
        pts.forEach((gx,i)=>{
          const op=(.5+.48*(i+1)/Math.max(count,1)).toFixed(2);
          gParts.push(`<circle class="nw-ghost-dot" cx="${gx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.4" opacity="${op}"/>`);
        });
      }
      ghosts.innerHTML=gParts.join('');
    }
    $('#nw-strobe').textContent=count?`Hoạt nghiệm · Δt = ${fmt(dt)} s`:'';

    // Free-body diagram: one scale (units per newton) for F, Fms, P, N, ΣF so lengths compare honestly.
    const k=forceScale(),sign=s.force>=0?1:-1,face=x+sign*(w/2+(sign>0?d*.5:0)),vmax=Math.min(140,H-cy-14);
    const drawVec=(item,ax,ay,len,angle,text,sub='',maxLen=Infinity,headMax=15)=>{
      const shown=Math.min(len,maxLen);
      if(!(shown>1.5)){item.g.setAttribute('visibility','hidden');return {visible:false};}
      item.g.setAttribute('visibility','visible');
      const dx=Math.cos(angle),dy=-Math.sin(angle),ex=ax+dx*shown,ey=ay+dy*shown,head=Math.min(headMax,shown*.48),hw=head*.5;
      attr(item.line,{x1:ax,y1:ay,x2:ex-dx*head*.78,y2:ey-dy*head*.78});
      item.head.setAttribute('d',`M${ex},${ey} L${ex-dx*head-dy*hw},${ey-dy*head+dx*hw} L${ex-dx*head+dy*hw},${ey-dy*head-dx*hw} Z`);
      const html=`${text}${sub?`<tspan class="nw-sub">${sub}</tspan>`:''}`;if(item.html!==html){item.label.innerHTML=html;item.html=html;}
      if(item.brk){if(len>maxLen){const mx=ax+dx*shown*.55,my=ay+dy*shown*.55;item.brk.setAttribute('d',`M${mx-8},${my-3} l16,-5 M${mx-8},${my+4} l16,-5`);item.brk.setAttribute('visibility','visible');}else item.brk.setAttribute('visibility','hidden');}
      return {visible:true,x:ax,y:ay,ex,ey,text:`${text}${sub}`};
    };
    const fs=s.frictionSign??-sign; // friction opposes v while sliding, F while held
    const weight=params.mass*params.gravity;
    const gx=clamp(face+sign*(Math.abs(s.force)*k+22),26,W-26);

    // Force-probe coupling rod between the trolley side eyelet and the force-sensor grip.
    attr(node('#nw-probe-eye'),{cx:face.toFixed(1),cy:cy.toFixed(1)});
    attr(node('#nw-probe-rod'),{x1:face.toFixed(1),y1:cy.toFixed(1),x2:gx.toFixed(1),y2:cy.toFixed(1)});

    const domMax=Math.min(W*.34,Math.max(w*1.6,150));
    const arrowGeom={
      force:drawVec(vec.force,face,cy,Math.abs(s.force)*k,sign>0?0:Math.PI,'F','',Infinity,14),
      friction:drawVec(vec.friction,x+fs*w/2,FLOOR,s.frictionForce*k,fs>0?0:Math.PI,'F',`${s.moving?'mst':'msn'} = ${fmt(s.frictionForce)} N`,Infinity,13),
      weight:drawVec(vec.weight,x,cy,weight*k,-Math.PI/2,'P',` = ${fmt(weight)} N`,Math.max(60,vmax),10),
      normal:drawVec(vec.normal,x,FLOOR,weight*k,Math.PI/2,'N',` = ${fmt(weight)} N`,Math.max(60,vmax),10),
      velocity:drawVec(vec.velocity,x+sign*14,top-d-28,Math.abs(s.velocity)*7,s.velocity>=0?0:Math.PI,'v',` = ${fmt(s.velocity)} m/s`,w*1.4,12),
      accel:drawVec(vec.accel,x+sign*14,top-d-58,s.moving?Math.abs(s.acceleration)*18:0,s.acceleration>=0?0:Math.PI,'a',` = ${fmt(s.acceleration)} m/s²`,domMax,18),
      resultant:drawVec(vec.resultant,x+sign*14,top-d-88,Math.abs(s.netForce)*k,s.netForce>=0?0:Math.PI,'ΣF',` = ${fmt(s.netForce)} N`,domMax,18)
    };
    const placedLabels=resolveNewtonForceLabels({
      W,H,floorY:FLOOR,blockX:x,blockW:w,blockH:h,blockD:d,
      forceSign:sign,frictionSign:fs,arrows:arrowGeom,handleX:gx,handleY:cy
    });
    for(const [key,pos] of Object.entries(placedLabels)){
      if(pos&&vec[key])attr(vec[key].label,{x:pos.x.toFixed(1),y:pos.y.toFixed(1),'text-anchor':pos.anchor});
    }
    attr(node('#nw-cg'),{cx:x,cy});
    scaleNote.textContent='Mọi vectơ lực cùng một tỉ lệ; ΣF (vàng sẫm) và a (tím hồng) cùng hướng theo a = ΣF/m. Dấu //: rút gọn cho vừa khung.';
    // Grip sits just beyond the F arrow head, clamped inside the scene.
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
  block.addEventListener('pointerup',endBlock,{signal:abort.signal});block.addEventListener('pointercancel',endBlock,{signal:abort.signal});block.addEventListener('lostpointercapture',()=>{blockGesture=null;},{signal:abort.signal});
  block.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();timeline.seek(timeline.state.get().time+(e.key==='ArrowRight'?1:-1)*model.duration/40);persist();},{signal:abort.signal});
  scene.registerCleanup(()=>{if(blockGesture){try{if(block.hasPointerCapture?.(blockGesture.id))block.releasePointerCapture(blockGesture.id);}catch{/* detached target */}blockGesture=null;}});
  const unsubscribe=timeline.state.subscribe(s=>{$('#play').textContent=s.playing?'Ⅱ Tạm dừng':s.time>=model.duration?'↺ Chạy lại':'▶ Chạy';});
  sceneReady=true;graphs.forEach(g=>g.setModel(model));timeline.reset(model.duration);timeline.seek(savedTime);frame(timeline.state.get().time);
  context.activeSimulation=()=>({id:'newton',parameters:{...params},state:timeline.state.get(),measurements:model.at(timeline.state.get().time),graphs:['position','velocity']});
  return ()=>{persist();abort.abort();unsubscribe();timeline.destroy();scene.destroy();if(context.visualScene===scene)context.visualScene=null;context.activeSimulation=null;};
}
