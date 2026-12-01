const {chromium,firefox,webkit}=require('playwright');
const fs=require('node:fs');
const axePath='C:/Users/Lenovo/AppData/Roaming/npm/node_modules/@axe-core/cli/node_modules/axe-core/axe.min.js';
const out='docs/visual-revolution/evidence/final-audit/';
const sims=['projectile-motion','inclined-plane','newton','friction','work-energy','momentum-collision','spring-oscillation','wave-on-string','electric-circuits','electric-field','magnetic-field','lens','ideal-gas'];
const expectedHeadings={"projectile-motion": "Chuy\u1ec3n \u0111\u1ed9ng n\u00e9m xi\u00ean", "inclined-plane": "M\u1eb7t ph\u1eb3ng nghi\u00eang", "newton": "\u0110\u1ecbnh lu\u1eadt II Newton", "friction": "Ma s\u00e1t ngh\u1ec9 v\u00e0 ma s\u00e1t tr\u01b0\u1ee3t", "work-energy": "C\u00f4ng v\u00e0 \u0111\u1ed9ng n\u0103ng", "momentum-collision": "\u0110\u1ed9ng l\u01b0\u1ee3ng v\u00e0 va ch\u1ea1m", "spring-oscillation": "L\u00f2 xo v\u00e0 dao \u0111\u1ed9ng \u0111i\u1ec1u h\u00f2a", "wave-on-string": "S\u00f3ng tr\u00ean d\u00e2y", "electric-circuits": "L\u1eafp m\u1ea1ch \u0111i\u1ec7n m\u1ed9t chi\u1ec1u", "electric-field": "\u0110i\u1ec7n tr\u01b0\u1eddng c\u1ee7a \u0111i\u1ec7n t\u00edch \u0111i\u1ec3m", "magnetic-field": "T\u1eeb tr\u01b0\u1eddng v\u00e0 c\u1ea3m \u1ee9ng \u0111i\u1ec7n t\u1eeb", "lens": "Th\u1ea5u k\u00ednh h\u1ed9i t\u1ee5", "ideal-gas": "Kh\u00ed l\u00ed t\u01b0\u1edfng v\u00e0 c\u00e1c qu\u00e1 tr\u00ecnh"};
(async()=>{
 const report={axe:[],browsers:[],errors:[]};let browser;
 try{
  try{browser=await chromium.launch({headless:true});}catch{browser=await chromium.launch({channel:'msedge',headless:true});}
  const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'vi-VN',reducedMotion:'reduce'});
  const page=await context.newPage();
  for(const width of [1440,390])for(const theme of ['light','dark'])for(const route of ['home','simulations','learning','lab','tools','explorer3d',...sims.map(id=>'simulation/'+id)]){
   await page.setViewportSize({width,height:1000});await page.goto('http://127.0.0.1:5195/#/'+route);await page.reload();await page.locator('main h1').waitFor();
   if(await page.locator('body').getAttribute('data-theme')!==theme)await page.locator('#theme-toggle').click();
   await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(500);
   await page.addScriptTag({path:axePath});
   const results=await page.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});return {passes:r.passes.length,incomplete:r.incomplete.map(x=>({id:x.id,impact:x.impact,count:x.nodes.length})),violations:r.violations.map(x=>({id:x.id,impact:x.impact,help:x.help,url:x.helpUrl,nodes:x.nodes.map(n=>({target:n.target,summary:n.failureSummary,html:n.html} ))}))};});
   report.axe.push({width,theme,route,...results});console.log('AXE',width,route,results.violations.map(x=>x.id+':'+x.nodes.length).join(','));
  }
  await browser.close();browser=null;
  for(const [name,engine]of [['Firefox',firefox],['WebKit',webkit]]){
   const row={name,checks:[],errors:[]};report.browsers.push(row);
   try{
    browser=await engine.launch({headless:true});const ctx=await browser.newContext({viewport:{width:1440,height:1000},locale:'vi-VN',reducedMotion:'reduce'});const p=await ctx.newPage();p.on('pageerror',e=>row.errors.push(e.message));
    for(const width of [1440,390])for(const id of sims){
     await p.setViewportSize({width,height:1000});await p.goto('http://127.0.0.1:5195/#/simulation/'+id);await p.getByRole('heading',{name:expectedHeadings[id],exact:true}).waitFor();await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(100);
     const data=await p.evaluate(()=>({heading:document.querySelector('main h1').textContent,overflow:document.documentElement.scrollWidth-innerWidth,nonfinite:/NaN|Infinity/.test(document.querySelector('main').innerHTML),scene:!!document.querySelector('main svg,main canvas')}));
     if(data.overflow>1||data.nonfinite||!data.scene)throw Error(JSON.stringify({id,width,...data}));
     const analyze=p.getByRole('button',{name:'Ph\u00e2n t\u00edch',exact:true});if(await analyze.count())await analyze.click();
     if(await p.locator('#scrubber').count())await p.locator('#scrubber').evaluate(el=>{el.value='500';el.dispatchEvent(new Event('input',{bubbles:true}));});
     row.checks.push({width,id,...data});
    }
    row.status=row.errors.length?'FAIL':'PASS';
   }catch(e){row.status=row.checks.length?'FAIL':'BLOCKED';row.failure=e.message;}
   finally{if(browser)await browser.close();browser=null;}
   console.log(name,row.status,row.checks.length,row.failure||'');
  }
  if(report.axe.some(x=>x.violations.length)||report.browsers.some(x=>x.status!=='PASS'))throw Error('Accessibility or cross-engine QA failed; see report.');
 }finally{if(browser)await browser.close();fs.writeFileSync(out+'accessibility-browsers.json',JSON.stringify(report,null,2));}
})().catch(e=>{console.error(e);process.exitCode=1;});
