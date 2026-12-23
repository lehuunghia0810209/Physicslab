import test from 'node:test';import assert from 'node:assert/strict';
import {validateQuestionBank,scoreQuestion,parseNumericAnswer} from '../src/core/question-engine.js';
import {QUESTION_BANK} from '../src/data/learning/question-bank.js';
const base={id:'q-1',lessonId:'lesson-1',grade:10,level:'vận dụng',prompt:'Tính đại lượng.',explanation:'Lời giải đủ bước.',review:'Ôn định luật.'};
test('numeric scoring accepts decimal comma and equivalent notation within declared tolerance',()=>{
 const q={...base,type:'numeric',answer:2,tolerance:{absolute:.01},unit:'m/s²',formula:'a=F/m'};
 assert.equal(validateQuestionBank([q],['lesson-1']),true);assert.equal(parseNumericAnswer('2,00 m/s²'),2);
 assert.equal(scoreQuestion(q,'2.009 m/s²').correct,true);assert.equal(scoreQuestion(q,'2.02').correct,false);
});
test('question validation rejects duplicates, dangling lessons, bad choices and incomplete solutions',()=>{
 const q={...base,type:'single',options:[{id:'a',text:'A'},{id:'b',text:'B'}],answer:'a'};
 assert.equal(scoreQuestion(q,'a').score,100);assert.throws(()=>validateQuestionBank([q,q],['lesson-1']));
 assert.throws(()=>validateQuestionBank([{...q,lessonId:'missing'}],['lesson-1']));
 assert.throws(()=>validateQuestionBank([{...q,answer:'c'}],['lesson-1']));assert.throws(()=>validateQuestionBank([{...q,explanation:''}],['lesson-1']));
});
test('true/false grades each statement and short answers ignore accents and case',()=>{
 const tf={...base,type:'true-false',statements:[{id:'a',text:'Một',answer:true,explanation:'Đúng.'},{id:'b',text:'Hai',answer:false,explanation:'Sai.'}]};
 assert.deepEqual(scoreQuestion(tf,{a:true,b:true}).details.map(x=>x.correct),[true,false]);assert.equal(scoreQuestion(tf,{a:true,b:true}).score,50);
 const short={...base,id:'q-2',type:'short',accepted:['hợp lực']};assert.equal(scoreQuestion(short,'HOP LỰC').correct,true);
 assert.equal(validateQuestionBank([tf,short],['lesson-1']),true);
});
test('short-answer grading does not accept a generic field name for electric-field strength',()=>{
 const question=QUESTION_BANK.find(item=>item.id==='11-field-q4');
 assert.equal(scoreQuestion(question,'cường độ điện trường').correct,true);
 assert.equal(scoreQuestion(question,'điện trường').correct,false);
});
test('wave questions distinguish propagating oscillation and energy from material transport',()=>{
 const question=QUESTION_BANK.find(item=>item.id==='w3-single-medium');
 assert.equal(question.version,3);
 for(const option of question.options)assert.equal(scoreQuestion(question,option.id).correct,option.id===question.answer);
 assert.match(question.options.find(option=>option.id===question.answer).text,/năng lượng/);
});

test('numeric grading rejects wrong or malformed physical units instead of accepting a numeric prefix',()=>{
 const q={...base,type:'numeric',answer:2,tolerance:{absolute:.01},unit:'m/s²',formula:'a=F/m'};
 for(const answer of ['2 m/s','2 s','2,0,1 m/s²','2 m/s² other','2 apples','2 + 3 m/s²','2,0 m/s²!'])
  assert.equal(scoreQuestion(q,answer).correct,false,answer);
 for(const answer of ['2','2,00 m/s²','2.000 m / s2','2e0 m/s²'])
  assert.equal(scoreQuestion(q,answer).correct,true,answer);
 assert.equal(parseNumericAnswer('2,0,1 m/s²'),NaN);
 assert.equal(parseNumericAnswer('2.0!'),NaN);
});
test('numeric grading reads the ways Vietnamese students write large, small and unit-bearing numbers',()=>{
 const q=(answer,unit)=>({...base,type:'numeric',answer,tolerance:{relative:.01},unit,formula:'x'});
 for(const [answer,unit,responses] of [
  [3.313e-19,'J',['3,313×10^-19','3.313x10^-19 J','3,313.10^-19 J','3,313·10⁻¹⁹ J','3,313 * 10^(-19)','3,313×10−19','3,313e-19']],
  [66800,'J',['66800','66 800','66.800 J','66\u00a0800 J','6,68.10^4','66800,0']],
  [1e-4,'J',['10^-4','1.10^-4 J','0,0001']],
  [2,'m/s²',['2 m/s^2','2,0 m/s2']],[6,'kg·m/s',['6 kg.m/s','6 kg*m/s','6kgm/s']],[10,'Ω',['10 ohm','10 Ω']]
 ])for(const response of responses)assert.equal(scoreQuestion(q(answer,unit),response).correct,true,response);
 for(const [answer,unit,responses] of [
  [3.313e-19,'J',['3,313×10^19','3,313','3,313×10^-19 N']],[66800,'J',['66,8','66 80','6 680','66.80']],
  [2,'m/s²',['2 3','2.10','1 2']],[2003,'J',['2 03','2 0 03']]
 ])for(const response of responses)assert.equal(scoreQuestion(q(answer,unit),response).correct,false,response);
});
test('numeric tolerance metadata cannot contain NaN or Infinity even if another tolerance is valid',()=>{
 for(const invalid of [NaN,Infinity,-0.1]){
  const q={...base,type:'numeric',answer:2,tolerance:{absolute:invalid,relative:.05},unit:'m',formula:'s=vt'};
  assert.throws(()=>validateQuestionBank([q],['lesson-1']));
 }
});
test('numeric feedback names the mistake: sign, power of ten, unit or unreadable number',()=>{
 const q={...base,type:'numeric',answer:.15,tolerance:{relative:.01},unit:'m',formula:'x'};
 const reason=answer=>scoreQuestion(q,answer);
 for(const answer of ['0,15','15 cm','150 mm','1,5.10^-1 m'])assert.equal(reason(answer).correct,true,answer);
 for(const [answer,pattern] of [['-0,15',/sai dấu/],['15',/lần/],['1,5',/10 lần/],['0,15 s',/Đơn vị/],['abc',/Chưa đọc được/],['0,153',/làm tròn/]]){
  assert.equal(reason(answer).correct,false,answer);assert.match(reason(answer).reason,pattern,answer);
 }
 // A prefix is converted, never ignored: 0,15 cm is a hundred times too small.
 assert.equal(scoreQuestion(q,'0,15 cm').correct,false);
 assert.equal(reason('0,15').reason,'');
});
