const { chromium } = require('playwright');
const fs = require('node:fs');
const inventory = JSON.parse(fs.readFileSync('docs/qa/codex-real-user-acceptance/question-audit-inventory.json','utf8'));
const decisions = JSON.parse(fs.readFileSync('docs/qa/codex-real-user-acceptance/question-review-decisions.json','utf8'));
const groups = new Map();
for (const q of inventory) { if (!groups.has(q.lessonId)) groups.set(q.lessonId, []); groups.get(q.lessonId).push(q); }
(async()=>{
 const browser=await chromium.launch({headless:true});
 const report={base:(process.env.QA_BASE||'http://localhost:5198'),questions:0,lessons:0,passed:0,failed:[],pageErrors:[],consoleErrors:[],results:[]};
 for(const [lessonId, questions] of groups){
  const context=await browser.newContext({locale:'vi-VN'}); const page=await context.newPage();
  page.on('pageerror',e=>report.pageErrors.push({lessonId,error:e.message}));
  page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push({lessonId,error:m.text()});});
  try{
   await page.goto(`${report.base}/#/learning/${lessonId}`,{waitUntil:'networkidle'});
   await page.locator(`[data-question="${questions[0].id}"]`).waitFor({timeout:10000});
   for(const q of questions){
    const d=decisions[q.id]; const field=page.locator(`[data-question="${q.id}"]`);
    if(q.type==='single'){
      const opt=q.options.find(o=>o.text.trim().toLocaleLowerCase('vi')===String(d.answer).trim().toLocaleLowerCase('vi'));
      if(!opt) throw new Error(`No independent choice matched for ${q.id}: ${d.answer}`);
      await field.locator(`input[name="${q.id}"][value="${opt.id}"]`).check();
    }else if(q.type==='true-false'){
      q.statements.forEach;
      for(const st of q.statements){
       const ans=Array.isArray(d.answer)?d.answer[q.statements.indexOf(st)]:d.answer[st.id];
       await field.locator(`[data-statement="${st.id}"]`).selectOption(String(ans));
      }
    }else{
      const value=typeof d.answer==='number'?String(d.answer):String(d.answer);
      await field.locator('[data-written]').fill(value);
    }
    await field.locator(`[data-check="${q.id}"]`).click();
    const fb=(await field.locator(`[data-feedback="${q.id}"]`).innerText()).trim();
    const okay=fb.startsWith('Đúng.');
    report.questions++; report.results.push({id:q.id,lessonId,correct:okay,feedback:fb}); if(okay)report.passed++; else report.failed.push({id:q.id,answer:d.answer,feedback:fb});
   }
   report.lessons++; await context.close();
  }catch(e){report.failed.push({lessonId,error:e.message}); await context.close();}
 }
 await browser.close(); fs.writeFileSync('docs/qa/codex-real-user-acceptance/question-browser-submission.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify({lessons:report.lessons,questions:report.questions,passed:report.passed,failed:report.failed.length,pageErrors:report.pageErrors.length,consoleErrors:report.consoleErrors.length,failures:report.failed.slice(0,15)},null,2));
 if(report.failed.length||report.questions!==245)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});


