const { chromium }=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true}); const ctx=await browser.newContext({viewport:{width:1440,height:900}}); const p=await ctx.newPage(); const errors=[], failed=[];
 p.on('pageerror',e=>errors.push({url:p.url(),kind:'page',message:e.message})); p.on('console',m=>m.type()==='error'&&errors.push({url:p.url(),kind:'console',message:m.text()})); p.on('requestfailed',r=>failed.push({url:r.url(),error:r.failure()?.errorText}));
 await p.goto('http://localhost:5198/#/simulations');
 const routes=await p.locator('main a[href*="#/simulation/"]').evaluateAll(as=>as.map(a=>({name:a.closest('article')?.querySelector('h2,h3')?.innerText||a.closest('article')?.innerText.split('\n').filter(Boolean).slice(0,3).join(' · ')||a.innerText,href:a.getAttribute('href')})));
 const records=[];
 for(let i=0;i<routes.length;i++){
   const r=routes[i]; await p.goto('http://localhost:5198/'+r.href,{waitUntil:'domcontentloaded'}); try{await p.locator('main h1').first().waitFor({state:'visible',timeout:8000});}catch{}
   await p.waitForTimeout(250);
   const rec={index:i+1,route:r.href,heading:await p.locator('main h1').allTextContents(),headings:await p.locator('main h2').allTextContents(),text:(await p.locator('main').innerText().catch(()=>'' )).slice(0,1200),controls:await p.locator('main button, main input, main select, main [role="slider"]').evaluateAll(es=>es.map(e=>({tag:e.tagName,role:e.getAttribute('role'),type:e.type||'',name:e.getAttribute('aria-label')||e.getAttribute('title')||e.labels?.[0]?.innerText||e.innerText?.trim()||'',value:e.value||'',min:e.min||'',max:e.max||''})).slice(0,50)),bodyWidth:await p.locator('body').evaluate(e=>e.scrollWidth),viewport:await p.evaluate(()=>innerWidth)};
   records.push(rec); await p.screenshot({path:`docs/qa/codex-real-user-acceptance/sim-${String(i+1).padStart(2,'0')}-desktop.png`,fullPage:true});
 }
 require('node:fs').writeFileSync('docs/qa/codex-real-user-acceptance/simulation-ui-baseline.json',JSON.stringify({routes:routes.length,records,errors,failed},null,2)); console.log(JSON.stringify({routes:routes.length,records:records.map(x=>({index:x.index,route:x.route,heading:x.heading,headings:x.headings,controls:x.controls.map(c=>c.name).filter(Boolean).slice(0,15),ranges:x.controls.filter(c=>c.type==='range').map(c=>({name:c.name,value:c.value,min:c.min,max:c.max})),bodyWidth:x.bodyWidth,viewport:x.viewport})),errors,failed},null,2)); await ctx.close();await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});

