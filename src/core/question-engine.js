const TYPES=new Set(['single','true-false','numeric','short']);
const LEVELS=new Set(['nhận biết','thông hiểu','vận dụng','vận dụng cao']);
const text=value=>typeof value==='string'&&value.trim().length>0;
export function normalizeLearningAnswer(value){return String(value??'').trim().toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/\s+/g,' ');}
// Parse the entire response: a number and (optionally) a physical unit. Never accept
// a valid-looking numeric prefix followed by arbitrary text or a second value.
// `values` holds every reading of the same digits: "66.800" is 66,8 or 66 800 in Vietnamese writing.
const SUPERSCRIPT='⁰¹²³⁴⁵⁶⁷⁸⁹';
const POWER_OF_TEN=/^([+-]?[\d.,\s]*\d)\s*[x×*·.]\s*10(?:\s*\^\s*\(?\s*([+-]?\d+)\s*\)?|([+-]\d+))/i;
function parseNumericResponse(value){
 const bad={value:NaN,values:[],unit:''};
 const source=String(value??'').trim().replace(/[−–]/g,'-')
  .replace(/10([⁺⁻]?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/,(_,sign,digits)=>`10^${sign==='⁻'?'-':''}${[...digits].map(x=>SUPERSCRIPT.indexOf(x)).join('')}`)
  .replace(POWER_OF_TEN,(_,mantissa,a,b)=>`${mantissa}e${a??b}`)
  .replace(/^10\^([+-]?\d+)/,'1e$1');
 const match=source.match(/^([+-]?)(\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:,\d+)?(?!\d)|\d{1,3}(?:\.\d{3}){2,}(?:,\d+)?(?!\d)|\d{1,3}\.\d{3},\d+|\d+(?:[.,]\d*)?|[.,]\d+)((?:[eE][+-]?\d+)?)(.*)$/u);
 if(!match)return bad;
 const [,sign,digits,power]=match,unit=match[4].trim();
 if(unit&&!/^[\p{L}%°Ωλµμ][\p{L}\p{M}\d%°Ωλµμ·.*/²³^\- ]*$/u.test(unit))return bad;
 const plain=/[ \u00a0\u202f]|\..*[.,]/.test(digits)?digits.replace(/[ \u00a0\u202f.]/g,''):digits;
 const readings=[plain.replace(',','.')];
 if(/^[1-9]\d{0,2}\.\d{3}$/.test(digits))readings.push(digits.replace('.',''));
 const values=readings.map(x=>Number(sign+x+power)).filter(Number.isFinite);
 return values.length?{value:values[0],values,unit}:bad;
}
const normalizeUnit=unit=>String(unit).replace(/ohm|ôm/i,'Ω').replace(/[\s^·.*]+/g,'').replace(/²/g,'2').replace(/³/g,'3');
export function parseNumericAnswer(value){return parseNumericResponse(value).value;}

export function questionVersions(questions){return Object.fromEntries(questions.map(q=>[q.id,q.version??1]));}
export function attemptMatchesQuestions(attempt,questions){
 const current=questionVersions(questions),saved=attempt?.questionVersions;
 if(!saved)return Object.values(current).every(version=>version===1);
 return Object.keys(saved).length===questions.length&&Object.entries(current).every(([id,version])=>saved[id]===version);
}

export function validateQuestionBank(questions,lessonIds){
 if(!Array.isArray(questions))throw new TypeError('Ngân hàng câu hỏi phải là một mảng.');
 const ids=new Set(),known=lessonIds?new Set(lessonIds):null;
 for(const q of questions){
  if(!q||!text(q.id)||!text(q.lessonId)||!TYPES.has(q.type)||![10,11,12].includes(q.grade)||!LEVELS.has(q.level)||!text(q.prompt)||!text(q.explanation)||!text(q.review))throw new RangeError(`Câu hỏi không đủ metadata: ${q?.id||'không rõ'}.`);
  if(ids.has(q.id))throw new RangeError(`Trùng mã câu hỏi: ${q.id}.`);ids.add(q.id);
  if(q.version!==undefined&&(!Number.isSafeInteger(q.version)||q.version<1))throw new RangeError(`Phiên bản câu hỏi không hợp lệ: ${q.id}.`);
  if(q.figure&&(!/^\/learning\/[a-z0-9-]+\.svg$/.test(q.figure.src)||!text(q.figure.alt)))throw new RangeError(`Hình câu hỏi không hợp lệ: ${q.id}.`);
  if(known&&!known.has(q.lessonId))throw new RangeError(`Câu hỏi ${q.id} không liên kết được bài học.`);
  if(q.type==='single'){
   if(!Array.isArray(q.options)||q.options.length<2||new Set(q.options.map(x=>x.id)).size!==q.options.length||q.options.some(x=>!text(x.id)||!text(x.text))||!q.options.some(x=>x.id===q.answer))throw new RangeError(`Đáp án lựa chọn không hợp lệ: ${q.id}.`);
  }else if(q.type==='true-false'){
   if(!Array.isArray(q.statements)||q.statements.length<2||new Set(q.statements.map(x=>x.id)).size!==q.statements.length||q.statements.some(x=>!text(x.id)||!text(x.text)||typeof x.answer!=='boolean'||!text(x.explanation)))throw new RangeError(`Mệnh đề đúng/sai không hợp lệ: ${q.id}.`);
  }else if(q.type==='numeric'){
   const tolerance=q.tolerance||{};
   if(!Number.isFinite(q.answer)||!text(q.unit)||!text(q.formula)||(!Number.isFinite(tolerance.absolute)&&!Number.isFinite(tolerance.relative))||[tolerance.absolute,tolerance.relative].some(x=>x!==undefined&&(!Number.isFinite(x)||x<0)))throw new RangeError(`Đáp án số hoặc sai số không hợp lệ: ${q.id}.`);
  }else if(!Array.isArray(q.accepted)||!q.accepted.length||q.accepted.some(x=>!text(x)))throw new RangeError(`Đáp án ngắn không hợp lệ: ${q.id}.`);
 }
 return true;
}
export function scoreQuestion(q,response){
 if(q.type==='single')return {correct:response===q.answer,score:response===q.answer?100:0,explanation:q.explanation};
 if(q.type==='true-false'){
  const details=q.statements.map(statement=>({id:statement.id,correct:response?.[statement.id]===statement.answer,explanation:statement.explanation}));
  const score=Math.round(details.filter(x=>x.correct).length/details.length*100);
  return {correct:score===100,score,details,explanation:q.explanation};
 }
 if(q.type==='numeric'){
  const {value,values,unit}=parseNumericResponse(response),absolute=q.tolerance?.absolute??0,relative=(q.tolerance?.relative??0)*Math.abs(q.answer);
  const close=x=>Math.abs(x-q.answer)<=Math.max(absolute,relative)+4*Number.EPSILON*Math.max(Math.abs(q.answer),Math.abs(x));
  const correct=(!unit||normalizeUnit(unit)===normalizeUnit(q.unit))&&values.some(close);
  return {correct,score:correct?100:0,value,explanation:q.explanation};
 }
 const correct=q.accepted.some(answer=>normalizeLearningAnswer(answer)===normalizeLearningAnswer(response));
 return {correct,score:correct?100:0,explanation:q.explanation};
}
