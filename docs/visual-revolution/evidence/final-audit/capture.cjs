const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
 let browser;try{browser=await chromium.launch({headless:true});}catch{browser=await chromium.launch({channel:'msedge',headless:true});}
 const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'vi-VN',reducedMotion:'reduce'});
 const page=await context.newPage();const report={captures:[],keyboard:[],errors:[]};page.on('pageerror',e=>report.errors.push(e.message));
 try{
  for(const [id,stage] of [['friction','.mechanics-scene'],['projectile-motion','#scene-container'],['newton','#newton-stage']]){
   await page.goto('http://127.0.0.1:5193/#/simulation/'+id);await page.locator(stage).waitFor();
   if(id==='friction')await page.locator('#param-force').evaluate(el=>{el.value='38';el.dispatchEvent(new Event('input',{bubbles:true}));});
   if(id==='friction'){
    await page.locator('.force-arrow').focus();await page.keyboard.press('ArrowRight');
    const force=await page.locator('#param-force').inputValue();if(force!=='39')throw Error('keyboard force '+force);
    report.keyboard.push({id,force});await page.keyboard.press('ArrowLeft');
   }
   for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:1000});await page.waitForTimeout(100);
    if(width===320)continue;
    for(const theme of ['light','dark']){
     const current=await page.locator('body').getAttribute('data-theme');
     if(current!==theme)await page.locator('#theme-toggle').click();
     const file='docs/visual-revolution/evidence/final-audit/'+id+'-'+width+'-'+theme+'.png';
     await page.locator(stage).screenshot({path:file});report.captures.push({id,width,theme,file,overflow:await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)});
    }
   }
  }
 }finally{await browser.close();fs.writeFileSync('docs/visual-revolution/evidence/final-audit/captures.json',JSON.stringify(report,null,2));}
 if(report.errors.length)throw Error(report.errors.join('\n'));
})().catch(e=>{console.error(e);process.exitCode=1;});
