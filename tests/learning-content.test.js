import test from 'node:test';import assert from 'node:assert/strict';
import {COMPLETE_LESSONS} from '../src/data/learning/lesson-content.js';
import {QUESTION_BANK} from '../src/data/learning/question-bank.js';
import {TRUE_FALSE_UPGRADES} from '../src/data/learning/true-false-upgrades.js';
import {validateLessonContents} from '../src/core/lesson-content.js';
import {validateQuestionBank,scoreQuestion} from '../src/core/question-engine.js';
test('complete lessons meet the content contract across all three grades',()=>{
 assert.deepEqual([...new Set(COMPLETE_LESSONS.map(x=>x.grade))],[10,11,12]);
 assert.equal(validateQuestionBank(QUESTION_BANK,COMPLETE_LESSONS.map(x=>x.id)),true);
 assert.equal(validateLessonContents(COMPLETE_LESSONS,QUESTION_BANK),true);
 assert.equal(COMPLETE_LESSONS.filter(x=>x.grade===10).length,17);
 assert.equal(COMPLETE_LESSONS.reduce((n,x)=>n+x.examples.length,0),98);
 assert.equal(QUESTION_BANK.length,321);
});
test('independent formula checks match numeric answer keys',()=>{
 const by=id=>QUESTION_BANK.find(q=>q.id===id);
 assert.equal(by('n3-num-basic').answer,18/6);
 assert.equal(by('n3-num-friction').answer,(20-8)/4);
 assert.equal(by('w3-num-speed').answer,2*3);
 assert.equal(by('w3-num-wavelength').answer,4/8);
 assert.equal(by('g3-num-isochoric').answer,100*600/300);
 assert.equal(by('g3-num-boyle').answer,100*3/150);
 for(const q of QUESTION_BANK.filter(q=>q.type==='numeric'))assert.equal(scoreQuestion(q,String(q.answer)).correct,true);
});
test('grade 10 numeric answer keys are independently recalculated from their declared data',()=>{
 const calculate=({op,values:v})=>({mean:()=>v.reduce((a,b)=>a+b,0)/v.length,half:()=>v[0]/2,divide:()=>v[0]/v[1],differenceDivide:()=>(v[0]-v[1])/v[2],halfProductSquare:()=>v[0]*v[1]**2/2,linear:()=>v[0]+v[1]*v[2],squareDivide:()=>v[0]**2/v[1],hypot:()=>Math.hypot(...v),subtract:()=>v[0]-v[1],product3:()=>v[0]*v[1]*v[2],multiply:()=>v[0]*v[1],kinetic:()=>v[0]*v[1]**2/2,momentum:()=>v[0]*v[1]+v[2]*v[3]}[op]());
 const grade10Numeric=QUESTION_BANK.filter(q=>q.grade===10&&q.verification);
 assert.equal(grade10Numeric.length,18);
 for(const question of grade10Numeric)assert.equal(question.answer,calculate(question.verification),question.id);
});
test('discovery numerical keys carry independent inputs and reproduce the declared answers',()=>{
 // The Final Edition questions carry `source` instead and are solved a second way in new-questions.test.js.
 const numeric=QUESTION_BANK.filter(question=>question.type==='numeric'&&!question.source);
 assert.equal(numeric.filter(question=>!question.verification).length,0);
 const discovery=numeric.filter(question=>['newton-discovery','wave-discovery','ideal-gas-discovery'].includes(question.lessonId));
 assert.equal(discovery.length,6);
 const calculate=({op,values:v})=>({divide:()=>v[0]/v[1],differenceDivide:()=>(v[0]-v[1])/v[2],mul:()=>v[0]*v[1],div:()=>v[0]/v[1],ratio:()=>v[0]*v[1]/v[2]}[op]());
 for(const question of discovery){
  assert.equal(question.answer,calculate(question.verification),question.id);
  assert.ok(question.unit,question.id);
 }
});
test('lesson and question text uses KNTT notation without raw underscores or English shorthand',()=>{
 const lessons=Object.fromEntries(COMPLETE_LESSONS.map(l=>[l.id,JSON.stringify([l,QUESTION_BANK.filter(q=>q.lessonId===l.id)])]));
 const all=Object.values(lessons).join('\n');
 assert.doesNotMatch(all,/[A-Za-z]_[A-Za-z]/,'raw underscore subscripts render literally');
 assert.doesNotMatch(all,/\bemf\b|\bReq\b|U_rms|K_?max/);
 assert.doesNotMatch(lessons['10-projectile'],/(?<![\p{L}])R(?![\p{L}])/u,'projectile range is L');
 assert.doesNotMatch(lessons['10-power'],/P=W\//,'power is 𝒫 = A/t');
 assert.doesNotMatch(lessons['12-nuclear'],/A *= *λN/,'activity is H = λN');
 for(const l of COMPLETE_LESSONS) for(const e of l.examples) assert.doesNotMatch(e.title,/undefined/,`${l.id} example title`);
});
test('lesson question levels reflect the authored operation rather than question order',()=>{
 for(const q of QUESTION_BANK.filter(question=>question.grade>10&&question.id.endsWith('-q4')))assert.equal(q.level,'nhận biết',q.id);
 assert.equal(QUESTION_BANK.find(question=>question.id==='12-atom-q5').level,'nhận biết');
 assert.equal(QUESTION_BANK.find(question=>question.id==='11-current-q5').level,'thông hiểu');
 assert.equal(QUESTION_BANK.find(question=>question.id==='11-wavelength-q5').level,'thông hiểu');
 assert.equal(QUESTION_BANK.find(question=>question.id==='10-intro-q5').level,'thông hiểu');
 for(const q of QUESTION_BANK.filter(question=>question.grade===10&&question.id.endsWith('-q4'))){
  assert.equal(q.type,'short',q.id);
  assert.equal(q.level,'nhận biết',q.id);
 }
});
test('every Learning true-false question has four independently explained and scoreable ideas',()=>{
 const trueFalse=QUESTION_BANK.filter(question=>question.type==='true-false'&&!question.source);
 assert.equal(Object.keys(TRUE_FALSE_UPGRADES).length,46);
 assert.equal(trueFalse.length,49);
 assert.equal(trueFalse.filter(question=>question.statements.length===2).length,0);
 assert.equal(trueFalse.filter(question=>question.statements.length===4).length,49);
 const revisedAgain=new Set(['11-damping-q2','11-lens-extension-q2','12-nuclear-q2','12-ac-elective-q2','12-quantum-elective-q2','12-induction-q2','12-magnetic-force-q2','12-atom-q2','12-calorimetry-q2','12-isochoric-q2','12-temperature-q2','12-phase-q2','11-current-q2','11-interf-q2','11-osc-energy-q2','10-energy-q2','10-power-q2','10-intro-q2','10-freefall-q2','10-acceleration-q2','10-forces-q2','11-wavelength-q2','11-source-q2','12-isothermal-q2']);
 // Third revision of 2026-12-23: one statement of each was replaced because it repeated another statement or question.
 const versionOf=id=>['10-forces-q2','11-source-q2','12-phase-q2'].includes(id)?4:revisedAgain.has(id)||id==='10-circular-q2'?3:2;
 assert.ok(trueFalse.every(question=>question.version===versionOf(question.id)));
 for(const [id,upgrade] of Object.entries(TRUE_FALSE_UPGRADES)){
  const question=trueFalse.find(item=>item.id===id);
  assert.ok(question,id);
  assert.equal(question.version,versionOf(id),id);
  assert.equal(question.prompt,upgrade.prompt,id);
  assert.deepEqual(question.statements.map(statement=>statement.id).sort(),['a','b','c','d'],id);
  for(const statement of question.statements){
   assert.ok(statement.explanation,id+':'+statement.id);
   assert.equal(scoreQuestion(question,{[statement.id]:statement.answer}).score,25,id+':'+statement.id);
  }
  assert.equal(scoreQuestion(question,Object.fromEntries(question.statements.map(statement=>[statement.id,statement.answer]))).score,100,id);
 }
});
test('wave, gas-temperature, and thermal-law questions state the intended concept and assumptions',()=>{
 const by=id=>QUESTION_BANK.find(question=>question.id===id);
 const wave=by('w3-short-node');
 assert.equal(wave.version,2);
 assert.match(wave.prompt,/cùng pha/);
 assert.ok(wave.accepted.includes('bước sóng'));
 const kelvin=by('g3-single-kelvin');
 assert.equal(kelvin.version,3);
 assert.match(kelvin.options.find(option=>option.id===kelvin.answer).text,/độ không tuyệt đối/);
 assert.match(kelvin.explanation,/độ không tuyệt đối/);
 const thermal=by('12-thermal-q1');
 assert.equal(thermal.version,3);
 assert.match(thermal.prompt,/A > 0 khi khí nhận công, Q > 0 khi khí nhận nhiệt/);
 const thermalNumeric=by('12-thermal-q3');
 assert.equal(thermalNumeric.version,3);
 assert.match(thermalNumeric.prompt,/A>0 khi khí nhận công và Q>0 khi khí nhận nhiệt/);
 assert.equal(thermalNumeric.answer,180);
 const calorimetry=by('12-calorimetry-q3');
 assert.equal(calorimetry.version,3);
 assert.match(calorimetry.prompt,/bình cách nhiệt; bỏ qua nhiệt dung bình/);
 const potential=by('11-potential-q3');
 assert.equal(potential.version,3);
 assert.match(potential.prompt,/dịch chuyển từ A đến B/);
 const gravity=by('11-gravity-elective-q3');
 assert.equal(gravity.version,3);
 assert.match(gravity.prompt,/khối lượng điểm/);
});
test('true-false situations keep every retained assertion consistent with its revised context',()=>{
 const by=id=>QUESTION_BANK.find(question=>question.id===id);
 const statement=(id,key)=>by(id).statements.find(item=>item.id===key);
 assert.match(statement('11-interf-q2','a').text,/hai nguồn cùng pha/);
 assert.equal(statement('11-interf-q2','c').answer,true);
 assert.match(statement('11-current-q2','b').text,/song song với điện trở/);
 assert.equal(statement('11-current-q2','b').answer,false);
 assert.match(statement('11-source-q2','a').text,/đang phát điện/);
 assert.equal(statement('11-source-q2','a').answer,true);
 assert.match(statement('11-lens-extension-q2','a').text,/ảnh ảo và cùng chiều/);
 assert.equal(statement('11-lens-extension-q2','a').answer,true);
 assert.match(statement('12-isochoric-q2','a').text,/T₂>T₁/);
 assert.equal(statement('12-isochoric-q2','a').answer,true);
});
test('application questions do not hand out the answer of a worked example in the same lesson',()=>{
 const numbers=text=>text.replace(/[₀-₉]/g,'').match(/\d+(?:,\d+)?/g)||[];
 // Same numbers, different problem: velocity instead of position; one resultant force instead of a pull with friction.
 const sameDataOtherProblem=new Set(['10-kinematics-q3','n3-num-basic']);
 for(const question of QUESTION_BANK.filter(item=>item.type==='numeric'&&!sameDataOtherProblem.has(item.id))){
  const data=numbers(question.prompt+(question.figure?.alt||''));
  for(const example of COMPLETE_LESSONS.find(lesson=>lesson.id===question.lessonId).examples){
   const known=new Set(numbers(example.problem));
   assert.ok(data.some(value=>!known.has(value)),question.id+' repeats '+example.title);
  }
 }
});
test('statements replaced in the 2026-12-23 review follow from the physics',()=>{
 const answers=id=>Object.fromEntries(QUESTION_BANK.find(question=>question.id===id).statements.map(item=>[item.id,item.answer]));
 const emf=12,r=1,terminal=current=>emf-current*r;
 assert.equal(answers('11-source-q2').c,terminal(0)===emf);
 const centripetal=(v,radius)=>v*v/radius;
 assert.equal(answers('10-circular-q2').d,centripetal(8,2)===2*centripetal(4,2));
 const resultant=angle=>Math.hypot(6+8*Math.cos(angle),8*Math.sin(angle));
 assert.equal(answers('10-forces-q2').b,resultant(0)<resultant(Math.PI/2));
 // First law at constant volume and temperature change zero: heat taken in while melting is all internal energy.
 assert.equal(answers('12-phase-q2').c,334000*.1===0);
});
