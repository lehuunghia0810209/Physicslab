import { QUESTION_BANK } from '../../../src/data/learning/question-bank.js';
import { COMPLETE_LESSONS } from '../../../src/data/learning/lesson-content.js';
import { writeFileSync } from 'node:fs';
const lessons = new Map(COMPLETE_LESSONS.map(l=>[l.id,l]));
const inventory = QUESTION_BANK.map(q=>({id:q.id,lessonId:q.lessonId,lessonTitle:lessons.get(q.lessonId)?.title,grade:q.grade,type:q.type,level:q.level,prompt:q.prompt,options:q.options?.map(x=>({id:x.id,text:x.text})),statements:q.statements?.map(x=>({id:x.id,text:x.text})),accepted:q.accepted,appAnswer:q.type==='true-false'?q.statements.map(x=>({id:x.id,answer:x.answer})):q.answer,unit:q.unit,tolerance:q.tolerance,formula:q.formula,explanation:q.explanation,verification:q.verification}));
writeFileSync('docs/qa/codex-real-user-acceptance/question-audit-inventory.json',JSON.stringify(inventory,null,2));
const counts={total:inventory.length,types:Object.groupBy(inventory,x=>x.type),grades:Object.groupBy(inventory,x=>x.grade),lessons:lessons.size,uniqueIds:new Set(inventory.map(x=>x.id)).size};
console.log(JSON.stringify({total:counts.total,uniqueIds:counts.uniqueIds,types:Object.fromEntries(Object.entries(counts.types).map(([k,v])=>[k,v.length])),grades:Object.fromEntries(Object.entries(counts.grades).map(([k,v])=>[k,v.length])),numericUnverifiedMeta:inventory.filter(x=>x.type==='numeric'&&!x.verification).length},null,2));

