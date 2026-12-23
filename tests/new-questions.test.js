import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {QUESTION_BANK} from '../src/data/learning/question-bank.js';
import {NEW_QUESTIONS} from '../src/data/learning/new-questions.js';
import {scoreQuestion} from '../src/core/question-engine.js';

const {sqrt,sin,cos,PI,abs,hypot}=Math,rad=d=>d*PI/180;
// Step-by-step integration, used where the published solution uses a closed formula.
const run=(state,step,done,dt=1e-4)=>{let s={...state,t:0};while(!done(s)){s=step(s,dt);s.t+=dt;}return s;};
const bisect=(f,a,b)=>{for(let i=0;i<200;i++){const m=(a+b)/2;if(f(a)*f(m)<=0)b=m;else a=m;}return a;};

// Each value is found by another route than the one shown to the student.
const second={
 '10-measure-q6':()=>{const x=[2.01,2.05,1.99,2.03,2.02],m=x.reduce((a,b)=>a+b)/5;return x.reduce((a,v)=>a+abs(v-m),0)/5;},
 '10-speed-q6':()=>2/(1/40+1/60),
 '10-freefall-q6':()=>{const s=run({y:45,v:0},(s,dt)=>({...s,y:s.y-s.v*dt,v:s.v+10*dt}),s=>s.y<=0);return hypot(15,s.v);},
 '10-kinematics-q6':()=>run({x:0},(s,dt)=>({...s,x:s.x+(s.t<4?2.5*s.t:s.t<8?10:10-5*(s.t-8))*dt}),s=>s.t>=10).x,
 '10-kinematics-q7':()=>run({x:0,v:20},(s,dt)=>({...s,x:s.x+s.v*dt,v:s.t<.5?20:s.v-5*dt}),s=>s.v<=0).x,
 '10-projectile-q6':()=>run({y:0,v:20*sin(rad(30))},(s,dt)=>({...s,y:s.y+s.v*dt,v:s.v-10*dt}),s=>s.v<=0).y,
 '10-equilibrium-q6':()=>bisect(T=>2*T*sin(rad(30))-30,0,100),
 '10-equilibrium-q7':()=>bisect(cm3=>1000*cm3*1e-6*10+1.7-2.7,0,1000),
 '10-friction-q6':()=>run({x:0,v:6},(s,dt)=>({...s,x:s.x+s.v*dt,v:s.v-(10*sin(rad(30))+.1*10*cos(rad(30)))*dt}),s=>s.v<=0).x,
 '10-energy-q6':()=>(50*cos(rad(60))-10)*8,
 '10-power-q6':()=>bisect(P=>P*.8*120-600*10*10,0,5000),
 '10-kinetic-q6':()=>2*(10*5-8*8/2),
 '10-momentum-q7':()=>abs(.5*-8-.5*10)/.02,
 '10-circular-q6':()=>{const w=(54/3.6)/50;return 1200*w*w*50;},
 '10-deformation-q6':()=>{const k=.2*10/.04;return 20+100*.5*10/k;},
 'newton-discovery-q6':()=>20-3*(20/5),
 '11-osc-q6':()=>{const x=t=>4*cos(2*PI*t/.8);let best=0;for(let t=0;t<.8;t+=1e-4)best=Math.max(best,abs(x(t+1e-6)-x(t-1e-6))/2e-6);return best;},
 '11-osc-energy-q6':()=>{let work=0;for(let x=.06;x>.03;x-=1e-6)work+=100*x*1e-6;return work;},
 '11-damping-q6':()=>bisect(p=>(p/100)**2-.81,0,100),
 '11-wavelength-q6':()=>12/4*(10/20),
 '11-standing-q6':()=>{const v=bisect(v=>3*v/(2*.9)-50,0,100);return v;},
 '11-interf-q6':()=>{let n=0;for(let k=-50;k<=50;k++){const r1=(9+2*k)/2;if(r1>0&&r1<9)n++;}return n;},
 '11-interf-q7':()=>{const a=.5e-3,D=1.5,path=x=>hypot(D,x+a/2)-hypot(D,x-a/2);return 1000*bisect(x=>path(x)-3*.6e-6,0,.05);},
 '11-field-q6':()=>bisect(r=>4/r**2-1/(30-r)**2,1,29),
 '11-potential-q6':()=>bisect(v=>9.1e-31*v*v/2-1.6e-19*182,0,3e7),
 '11-capacitor-q6':()=>bisect(U=>3*U-6*(12-U),0,12),
 '11-current-q6':()=>1.7e-8*100/(1e-3)**2,
 '11-electric-power-q6':()=>bisect(t=>1500*t*.9-2*4200*80,0,2000),
 '11-source-q6':()=>{const r=bisect(r=>(5.4+.4*r)-(3.6+1.6*r),0,10);return r;},
 '11-circuit-q6':()=>{const V=bisect(V=>(24-V)/4-V/6-V/12,0,24);return V/6;},
 '11-lens-extension-q6':()=>bisect(d=>20*d/(d-20)-2*d,20.5,100),
 '11-gravity-elective-q6':()=>{const R=6.371e6,GM=9.8*R*R;return GM/(2*R)**2;},
 'wave-discovery-q6':()=>bisect(h=>2*h/1500-.4,0,1000),
 '12-thermal-q6':()=>{let U=0;const n=3000;for(let i=0;i<n;i++)U+=1500/n-2e5*(.003/n);return U;},
 '12-temperature-q6':()=>bisect(t=>(-2+1.04*t)-24,0,100),
 '12-phase-q7':()=>{let Q=0;for(let i=0;i<1000;i++)Q+=.2*2100*10/1000;Q+=.2*334000;for(let i=0;i<1000;i++)Q+=.2*4200*20/1000;return Q;},
 '12-specific-heat-q6':()=>bisect(c=>1*c*7-500*60,0,1e4),
 '12-calorimetry-q6':()=>bisect(c=>(.2*c*100+.4*4200*20)/(.2*c+.4*4200)-24,1,5000),
 '12-isothermal-q6':()=>{let p=100;for(let i=0;i<10;i++)p+=100*.5/2.5;return p;},
 '12-isochoric-q7':()=>{const nR=250/300;return nR*330;},
 'ideal-gas-discovery-q6':()=>bisect(n=>n*8.31*300/.02493-2e5,0,10),
 'ideal-gas-discovery-q7':()=>{const nR=100*10/300;return nR*240/40;},
 '12-magnet-q6':()=>{// integrate the orbit and measure its diameter
  const w=1.6e-19*.1/1.67e-27;let x=0,y=0,vx=2e6,vy=0,top=0;const dt=1e-11,c=cos(w*dt),s=sin(w*dt);for(let i=0;i<7e4;i++){[vx,vy]=[vx*c-vy*s,vx*s+vy*c];x+=vx*dt;y+=vy*dt;top=Math.max(top,y);}return top/2;},
 '12-induction-q6':()=>{const flux=t=>100*50e-4*(.4-4*t);return abs(flux(.06)-flux(.05))/.01/4;},
 '12-magnetic-force-q6':()=>bisect(I=>.4*I*.5-.02*10,0,20),
 '12-atom-q6':()=>(2*(1.0073+1.0087)-4.0015)/4*931.5,
 '12-nuclear-q7':()=>90*2*(1/3)**2,
 '12-ac-elective-q6':()=>{const R=110,T=.02;let Q=0;const n=2000;for(let i=0;i<n;i++)Q+=(220*sqrt(2)*cos(100*PI*(i*T/n)))**2/R*T/n;return Q*60/T;},
 '12-ac-elective-q7':()=>bisect(N=>220*N/1000-11,0,1000),
 '12-quantum-elective-q6':()=>1240/400-2.1
};

test('every new numeric key is reproduced by a second, independent calculation',()=>{
 const numeric=NEW_QUESTIONS.filter(q=>q.type==='numeric');
 assert.deepEqual(numeric.map(q=>q.id).sort(),Object.keys(second).sort());
 for(const q of numeric){const value=second[q.id]();assert.ok(abs(value-q.answer)<=q.tolerance.absolute,`${q.id}: ${value} ≠ ${q.answer}`);
  assert.equal(scoreQuestion(q,String(value.toPrecision(6))).correct,true,q.id);}
});

test('new questions say how they were checked and never claim an outside source',()=>{
 assert.equal(NEW_QUESTIONS.length,76);
 for(const q of NEW_QUESTIONS){assert.equal(q.source,'self-written, independently recalculated',q.id);assert.ok(q.explanation.length>=45,q.id);
  if(q.figure)assert.match(readFileSync(new URL('../public'+q.figure.src,import.meta.url),'utf8'),/^<svg/,q.id);}
});

test('every single-choice question offers four distinct options with balanced, unguessable keys',()=>{
 const single=QUESTION_BANK.filter(q=>q.type==='single'),count={a:0,b:0,c:0,d:0};let longest=0;
 assert.equal(single.length,110);
 for(const q of single){
  assert.deepEqual(q.options.map(o=>o.id),['a','b','c','d'],q.id);
  assert.equal(new Set(q.options.map(o=>o.text.trim().toLowerCase())).size,4,q.id);
  count[q.answer]++;
  const right=q.options.find(o=>o.id===q.answer).text.length;
  if(q.options.every(o=>o.id===q.answer||o.text.length<right))longest++;
 }
 for(const n of Object.values(count))assert.ok(n>=single.length*.18&&n<=single.length*.32,JSON.stringify(count));
 assert.ok(longest<=single.length*.3,`correct option is the longest in ${longest}`);
});

test('each grade has questions at all four levels and no grade is short of questions',()=>{
 for(const grade of [10,11,12]){
  const own=QUESTION_BANK.filter(q=>q.grade===grade);assert.ok(own.length>=100,`grade ${grade}`);
  for(const level of ['nhận biết','thông hiểu','vận dụng','vận dụng cao'])assert.ok(own.filter(q=>q.level===level).length>=5,`${grade} ${level}`);
 }
});
