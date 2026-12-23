import test from 'node:test';
import assert from 'node:assert/strict';
import {QUESTION_BANK} from '../src/data/learning/question-bank.js';
import {TRUE_FALSE_UPGRADES} from '../src/data/learning/true-false-upgrades.js';
import {scoreQuestion,questionVersions,attemptMatchesQuestions,validateQuestionBank} from '../src/core/question-engine.js';
import {createLearningStore,validateLearningBackup} from '../src/core/learning-store.js';

test('four-statement situations agree with independently solved physics',()=>{
 const expected={
  'n3-tf-forces':{a:true,b:(6-2)/2===3,c:false,d:4+(6-2)/2*2===8},
  'w3-tf-phase':{a:Math.abs((.8-.2)-.6)<1e-12,b:1/5===.2,c:false,d:Math.abs(5*(.8-.2)-3)<1e-12},
  'g3-tf-model':{a:true,b:false,c:100*3*400/(300*2)===200,d:300===400}
 };
 for(const[id,response]of Object.entries(expected)){
  const q=QUESTION_BANK.find(q=>q.id===id);
  assert.equal(q.version,2);assert.equal(q.statements.length,4);
  assert.equal(scoreQuestion(q,response).score,100,id);
  const wrong={...response,a:!response.a};
  assert.equal(scoreQuestion(q,wrong).score,75,id);
  assert.equal(scoreQuestion(q,{}).score,0,id);
 }
});

test('old v1 scores survive backup and are identified as earlier question content',()=>{
 let raw=JSON.stringify({version:1,attempts:{'newton-discovery':{score:80,wrong:['n3-tf-forces'],at:123}},notes:{'newton-discovery':'Ghi chú cũ'}});
 const storage={getItem:()=>raw,setItem:(_,value)=>{raw=value;}};
 const qs=QUESTION_BANK.filter(q=>q.lessonId==='newton-discovery');
 const store=createLearningStore(storage),before=raw;
 assert.equal(attemptMatchesQuestions(store.get().attempts['newton-discovery'],qs),false);
 assert.equal(raw,before);
 assert.equal(store.get().attempts['newton-discovery'].score,80);
 store.record('newton-discovery',100,[],questionVersions(qs));
 const restored=createLearningStore(storage).get();
 assert.equal(attemptMatchesQuestions(restored.attempts['newton-discovery'],qs),true);
 assert.equal(restored.notes['newton-discovery'],'Ghi chú cũ');
 assert.equal(restored.version,1);
 assert.equal(attemptMatchesQuestions(restored.attempts['newton-discovery'],qs.slice(1)),false);
 const old={score:50};assert.equal(attemptMatchesQuestions(old,[{id:'unchanged'}]),true);
});

test('newly versioned prompts preserve old score history when content or assumptions change',()=>{
 // These got new data on 2026-12-23 on top of their version 2 wording.
 const third=new Set(['10-equilibrium-q3','10-energy-q3','12-phase-q3','12-isothermal-q3','12-isochoric-q3','12-induction-q3','12-nuclear-q3','12-calorimetry-q3','11-potential-q3','11-gravity-elective-q3','11-osc-q3','11-capacitor-q3','11-current-q3','11-electric-power-q3',
  // Final Edition: fresh data because a worked example already gave the answer.
  '12-thermal-q3','12-specific-heat-q3','12-magnet-q3','12-magnetic-force-q3','11-osc-energy-q3','11-field-q3']);
 for(const id of ['10-forces-q1','10-equilibrium-q3','12-nuclear-q4','12-magnet-q5','12-magnetic-force-q5','n3-num-basic','n3-num-friction','w3-short-node','w3-single-medium','g3-single-kelvin','g3-num-isochoric','g3-num-boyle','10-energy-q3','12-thermal-q1','12-thermal-q3','12-thermal-q5','12-phase-q3','12-specific-heat-q3','12-isothermal-q3','12-isochoric-q3','12-magnet-q3','12-induction-q3','12-magnetic-force-q3','12-nuclear-q3','12-calorimetry-q3','11-potential-q3','11-gravity-elective-q3','11-field-q4','11-osc-q3','11-osc-energy-q3','11-field-q3','11-capacitor-q3','11-current-q3','11-electric-power-q3','11-lens-extension-q3']){
  const question=QUESTION_BANK.find(item=>item.id===id); // every single-choice question was rewritten with four options
  const version=third.has(id)||question.type==='single'?3:2;
  assert.equal(question.version,version,id);
  assert.equal(attemptMatchesQuestions({score:80,wrong:[id]},[question]),false,id);
  assert.deepEqual(questionVersions([question]),{[id]:version});
  if(version===3) assert.equal(attemptMatchesQuestions({questionVersions:{[id]:2}},[question]),false,id);
 }
});

test('four-idea revisions keep prior two-idea results as earlier versions',()=>{
 const revisedAgain=new Set(['11-damping-q2','11-lens-extension-q2','12-nuclear-q2','12-ac-elective-q2','12-quantum-elective-q2','12-induction-q2','12-magnetic-force-q2','12-atom-q2','12-calorimetry-q2','12-isochoric-q2','12-temperature-q2','12-phase-q2','11-current-q2','11-interf-q2','11-osc-energy-q2','10-energy-q2','10-power-q2','10-intro-q2','10-freefall-q2','10-acceleration-q2','10-forces-q2','11-wavelength-q2','11-source-q2','12-isothermal-q2']);
 for(const id of Object.keys(TRUE_FALSE_UPGRADES)){
  const question=QUESTION_BANK.find(item=>item.id===id);
  const version=['10-forces-q2','11-source-q2','12-phase-q2'].includes(id)?4:revisedAgain.has(id)||id==='10-circular-q2'?3:2;
  assert.equal(question.version,version,id);
  assert.equal(question.statements.length,4,id);
  assert.equal(attemptMatchesQuestions({score:75,wrong:[id]},[question]),false,id);
  assert.deepEqual(questionVersions([question]),{[id]:version});
  if(version>2) assert.equal(attemptMatchesQuestions({questionVersions:{[id]:version-1}},[question]),false,id);
 }
});

test('invalid question version metadata cannot overwrite learner storage',()=>{
 let raw=null;const store=createLearningStore({getItem:()=>raw,setItem:(_,v)=>{raw=v;}});
 assert.throws(()=>store.record('lesson-1',100,[],{'q-1':NaN}));assert.equal(raw,null);
 assert.throws(()=>validateLearningBackup({version:1,attempts:{'lesson-1':{score:20,wrong:[],at:1,questionVersions:[]}}}));
 const q=QUESTION_BANK[0];assert.throws(()=>validateQuestionBank([{...q,version:0}]));
 assert.throws(()=>validateQuestionBank([{...q,figure:{src:'https://example.com/picture.svg',alt:'A'}}]));
 assert.throws(()=>validateQuestionBank([{...q,figure:{src:'/learning/wave-snapshot.svg',alt:''}}]));
});

test('half-amplitude oscillator has three times as much kinetic as potential energy',()=>{
 const k=200,A=.1,x=A/2;
 const total=k*A*A/2,potential=k*x*x/2,kinetic=total-potential;
 assert.equal(kinetic/potential,3);
 const question=QUESTION_BANK.find(q=>q.id==='11-osc-energy-q2');
 assert.equal(question.version,3);
 assert.equal(scoreQuestion(question,{a:true,b:false,c:true,d:kinetic===potential}).score,100);
 for(const id of ['n3-num-basic','n3-num-friction']){
  const q=QUESTION_BANK.find(q=>q.id===id);
  assert.equal(q.version,2);
  assert.equal(scoreQuestion(q,'3').correct,true);
  assert.equal(scoreQuestion(q,'-3').correct,false);
  assert.equal(scoreQuestion(q,'').correct,false);
 }
});

test('destructive interference of unequal amplitudes need not have zero displacement amplitude',()=>{
 const first=.03,second=.01;
 const amplitude=Math.sqrt(first*first+second*second+2*first*second*Math.cos(Math.PI));
 assert.ok(Math.abs(amplitude-.02)<1e-12);
 const q=QUESTION_BANK.find(q=>q.id==='11-interf-q2');
 assert.equal(q.version,3);
 assert.equal(scoreQuestion(q,{a:true,b:false,c:true,d:amplitude===0}).score,100);
 assert.equal(attemptMatchesQuestions({questionVersions:{[q.id]:2}},[q]),false);
});

test('audit revisions preserve v2 history and distinguish endpoints from an isothermal process',()=>{
 const ids=['10-acceleration-q2','10-forces-q2','11-wavelength-q2','11-source-q2','12-isothermal-q2'];
 for(const id of ids){
  const q=QUESTION_BANK.find(item=>item.id===id);
  assert.equal(q.version,['10-forces-q2','11-source-q2'].includes(id)?4:3,id);
  assert.equal(attemptMatchesQuestions({questionVersions:{[id]:2}},[q]),false,id);
 }
 // At constant n and V, temperatures 300, 600, 300 K give identical endpoint
 // temperatures but double pV halfway through: equal endpoints do not prove an isotherm.
 const pvAt=[300,600,300].map(t=>2*8.314*t);
 assert.equal(pvAt[0],pvAt[2]);
 assert.equal(pvAt[1],2*pvAt[0]);
 const q=QUESTION_BANK.find(item=>item.id==='12-isothermal-q2');
 assert.match(q.prompt,/đẳng nhiệt/);
 assert.match(QUESTION_BANK.find(item=>item.id==='11-source-q2').prompt,/r > 0/);
});

test('microscopic photon energies do not accept zero through an absolute epsilon floor',()=>{
 const q=QUESTION_BANK.find(q=>q.lessonId==='12-quantum-elective'&&q.type==='numeric');
 const energy=6.626e-34*6e14;
 assert.equal(scoreQuestion(q,String(energy)).correct,true);
 assert.equal(scoreQuestion(q,'0').correct,false);
 assert.equal(scoreQuestion(q,'3.976e-19').correct,true);
 assert.equal(scoreQuestion(q,'3.99e-19').correct,false);
 const exact={...q,answer:0,tolerance:{absolute:0}};
 assert.equal(scoreQuestion(exact,'0').correct,true);
 assert.equal(scoreQuestion(exact,'1e-30').correct,false);
});

test('correct textbook roundings and synonyms are not marked wrong',()=>{
 const check=(id,response)=>scoreQuestion(QUESTION_BANK.find(q=>q.id===id),response).correct;
 for(const response of ['315','315,15','315 K'])assert.equal(check('12-temperature-q3',response),true,response);
 for(const response of ['314','316','-231'])assert.equal(check('12-temperature-q3',response),false,response);
 assert.equal(check('12-quantum-elective-q3','3,98.10^-19 J'),true);
 assert.equal(check('12-quantum-elective-q3','4,0.10^-19 J'),false);
 assert.equal(check('10-acceleration-q4','Gia tốc tức thời'),true);
 assert.equal(check('10-acceleration-q4','vận tốc'),false);
});

test('all 102 numeric exercises reject blank, zero, negative and malformed responses and respect tolerance boundaries',()=>{
 const numeric=QUESTION_BANK.filter(q=>q.type==='numeric');
 assert.equal(numeric.length,102);
 for(const q of numeric){
  assert.ok(q.answer>0,q.id);
  for(const response of ['', ' ', 'NaN', 'Infinity', '0', String(-q.answer), '1 2'])
   assert.equal(scoreQuestion(q,response).correct,false,`${q.id}: ${response}`);
  assert.equal(scoreQuestion(q,String(q.answer).replace('.',',')).correct,true,q.id);
  const margin=Math.max(q.tolerance.absolute??0,(q.tolerance.relative??0)*Math.abs(q.answer));
  assert.equal(scoreQuestion(q,String(q.answer+margin*.99)).correct,true,q.id);
  assert.equal(scoreQuestion(q,String(q.answer+margin*1.01)).correct,false,q.id);
 }
});
