const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** Truthful on-screen position, metre scale, equal-interval ghosts, and velocity arrow length. */
export function motionCues(motion,t,{x0=265,span=540,maxVelocityPx=120}={}){
 const duration=Math.max(0,Number(motion.duration)||0),time=clamp(Number(t)||0,0,duration);
 const state=motion.at(time),end=motion.at(duration),endPos=Math.abs(end.position);
 const moving=Boolean(motion.moving)&&endPos>1e-9,raw=moving?Math.max(.1,endPos):10;
 const decade=10**Math.floor(Math.log10(raw));
 const range=Number((decade*[1,1.5,2,2.5,5,10].find(k=>k*decade>=raw*(1-1e-12))).toPrecision(6));
 const ppm=span/range,x=x0+state.position*ppm;
 const dt=[.25,.5,1,2].find(step=>duration/step<=8)||2,ghosts=[];
 if(moving&&time>1e-9)for(let k=0;k*dt<time-1e-9;k++){const gt=k*dt,gs=motion.at(gt);ghosts.push({t:gt,position:gs.position,x:x0+gs.position*ppm});}
 const endSpeed=Math.abs(end.velocity),velocityPx=moving&&endSpeed>1e-9?(state.velocity/endSpeed)*maxVelocityPx:0;
 return {x0,span,range,ppm,x,time,dt,state,ghosts,velocityPx};
}
/** On-screen body position and signed velocity/acceleration arrow cues for the spring bench. */
export function springCues(model,t,{x0=400,ppm=140,maxPx=100,minPx=4}={}){
 const duration=model.duration||0,time=duration?((Number(t)||0)%duration+duration)%duration:0;
 const state=model.at(time),A=model.parameters.amplitude,w=model.angularFrequency;
 const vMax=A*w,aMax=A*w*w;
 const px=(val,max)=>{const len=max>0?(val/max)*maxPx:0;return Math.abs(len)<minPx?0:len;};
 const velocityPx=px(state.velocity,vMax),accelerationPx=px(state.acceleration,aMax);
 return {x0,massX:x0+state.position*ppm,time,state,vMax,aMax,velocityPx,accelerationPx,velocityDir:Math.sign(velocityPx),accelerationDir:Math.sign(accelerationPx)};
}

/** Clock rate for periodic benches: a cycle never lasts under 1 s on screen, so it neither flickers nor aliases. */
export function clockRate(id,setup,base=.75){
 const period=id==='lorentz-force'?2*Math.PI*setup.mass/Math.abs(setup.charge*setup.magneticField)
  :id==='electromagnetic-induction'||id==='wave-interference'?1/setup.frequency:Infinity;
 return Math.min(base,period);
}
export const slowMotionNote=rate=>rate<.7?`Đang chạy chậm ${(1/rate).toLocaleString('vi-VN',{maximumSignificantDigits:2}).replace(/\./g, '\u00a0')} lần`:'Đang chạy';
