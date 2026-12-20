import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {writeFileSync,readFileSync} from 'node:fs';
import {QUESTION_BANK} from '../src/data/learning/question-bank.js';
import {COMPLETE_LESSONS} from '../src/data/learning/lesson-content.js';

// Import the committed data without checking out files or changing the worktree.
const cache=new Map();
function committedModule(file){
 if(cache.has(file))return cache.get(file);
 let source=execFileSync('git',['show',`HEAD:${file}`],{encoding:'utf8'});
 source=source.replace(/from\s+(['"])(\.[^'"]+)\1/g,(_,quote,relative)=>{
  const resolved=path.posix.normalize(path.posix.join(path.posix.dirname(file),relative));
  return `from ${quote}${committedModule(resolved)}${quote}`;
 });
 const url='data:text/javascript;base64,'+Buffer.from(source).toString('base64');
 cache.set(file,url);return url;
}
const {QUESTION_BANK:before}=await import(committedModule('src/data/learning/question-bank.js'));
const old=new Map(before.map(q=>[q.id,q]));
const fields=['prompt','options','statements','answer','accepted','unit','tolerance','formula','explanation','review','level','version','verification','figure'];
const rows=QUESTION_BANK.map(q=>{
 const prior=old.get(q.id);
 const changed=prior?fields.filter(key=>JSON.stringify(prior[key])!==JSON.stringify(q[key])):['new'];
 const assessment=changed.filter(key=>!['review','level','version','verification'].includes(key));
 const revisedInAudit=q.version===3||['n3-num-basic','n3-num-friction','12-magnet-q5','12-magnetic-force-q5','11-osc-q2'].includes(q.id)||(q.id.endsWith('-q5')&&['thông hiểu','nhận biết'].includes(q.level));
 return {id:q.id,decision:revisedInAudit?'REVISE':'KEEP',changed,kind:assessment.length?'content':changed.length?'metadata':'unchanged',oldVersion:prior?.version??1,currentVersion:q.version??1};
});
const count=kind=>rows.filter(row=>row.kind===kind).length;
const evidence=readFileSync('docs/learning/INDEPENDENT_AUDIT_EVIDENCE.md','utf8')+'\n'+readFileSync('docs/learning/LEARNING_QUESTION_REVOLUTION_REPORT.md','utf8');
const missingQuestions=QUESTION_BANK.filter(q=>!evidence.includes(`| ${q.id} |`)&&!evidence.includes('`'+q.id+'` |')).map(q=>q.id);
const missingExamples=COMPLETE_LESSONS.flatMap(l=>l.examples.map((_,i)=>`${l.id}/example-${i+1}`)).filter(id=>!evidence.includes(id));
const report=['# Đối chiếu từng ID với HEAD','',
 'Bảng này chỉ đối chiếu HEAD với mã hiện tại. Đây không phải snapshot riêng trước/sau Copilot. Các trường thay đổi được tính bằng so sánh dữ liệu kết xuất; phân loại chất lượng và phép giải nằm trong INDEPENDENT_AUDIT_EVIDENCE.md.',
 '',`HEAD: ${execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()}.`,
 `Nội dung khác HEAD: ${count('content')}; chỉ metadata: ${count('metadata')}; không đổi: ${count('unchanged')}.`,
 '',`Quyết định vòng độc lập: KEEP ${rows.filter(r=>r.decision==='KEEP').length}, REVISE ${rows.filter(r=>r.decision==='REVISE').length}, REPLACE 0. Các quyết định dựa trên các sửa đã giải thích trong sổ: version3, bốn đề làm rõ, một lời giải dao động và33nhãn mức. Không suy chất lượng chỉ từ diff HEAD.`,
 '', '| ID | Quyết định vòng độc lập | Trường khác HEAD | Loại đối chiếu | Version cũ → hiện tại |','|---|---|---|---|---|',
 ...rows.map(r=>`| ${r.id} | ${r.decision} | ${r.changed.join(', ')||'—'} | ${r.kind} | ${r.oldVersion} → ${r.currentVersion} |`),
 '',`Kiểm tra bảng bằng chứng: ID câu thiếu: ${missingQuestions.join(', ')||'không'}; ID ví dụ thiếu: ${missingExamples.join(', ')||'không'}.`,
 'Kiểm tra sự hiện diện ID chỉ phát hiện bỏ sót bảng; không chứng minh đã giải hoặc nội dung đúng.',''];
writeFileSync('docs/learning/INDEPENDENT_HISTORY_COMPARISON.md',report.join('\n'));
console.log(JSON.stringify({questions:QUESTION_BANK.length,examples:COMPLETE_LESSONS.reduce((n,l)=>n+l.examples.length,0),content:count('content'),metadata:count('metadata'),unchanged:count('unchanged'),missingQuestions,missingExamples}));
