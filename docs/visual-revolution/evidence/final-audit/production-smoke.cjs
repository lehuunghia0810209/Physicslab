const {chromium}=require('playwright');
const fs=require('node:fs');
const url='https://physicslab-edulab.pages.dev/';
const ids=['newton','wave-on-string','lens','spring-oscillation','projectile-motion','ideal-gas','inclined-plane','friction','work-energy','momentum-collision','electric-circuits','electric-field','magnetic-field'];
(async()=>{const report={url,urlSource:'index.html:16 og:url; Cloudflare project name in docs/AI_PROJECT_CONTEXT.md',productionCommit:'NOT VERIFIED',routes:[],pageErrors:[],consoleErrors:[],requestsFailed:[]};let b;
 try{b=await chromium.launch({headless:true});const context=await b.newContext({viewport:{width:1440,height:1000},locale:'vi-VN',reducedMotion:'reduce'});const p=await context.newPage();p.on('pageerror',e=>report.pageErrors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text());});p.on('requestfailed',r=>report.requestsFailed.push({url:r.url(),error:r.failure()?.errorText}));
 for(const route of ['home',...ids.map(id=>'simulation/'+id)]){
  await p.goto(url+'#/'+route,{waitUntil:'domcontentloaded'});await p.reload({waitUntil:'domcontentloaded'});await p.locator('main h1').waitFor();await p.waitForTimeout(150);
  const row=await p.evaluate(()=>{const c=window.PhysicsLabApp?.context?.();return {title:document.title,heading:document.querySelector('main h1').textContent.trim(),version:c?.version||window.PHYSICSLAB_VERSION,route:c?.route,simulation:c?.simulation?.id,forceHUD:document.querySelector('#stage-right-status')?.textContent,overflow:document.documentElement.scrollWidth-innerWidth};});
  report.routes.push({requested:route,...row});console.log(route,row.heading,row.version||'',row.forceHUD||'');
  if(route==='simulation/friction')await p.locator('.mechanics-scene').screenshot({path:'docs/visual-revolution/evidence/final-audit/production-friction.png'});
 }
 report.passed=report.routes.length===14&&!report.pageErrors.length&&!report.consoleErrors.length&&!report.requestsFailed.length;
 const local=fs.readFileSync('dist/index.html','utf8');report.localEntryAssets=[...local.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(m=>m[1]);
 }catch(e){report.passed=false;report.failure=e.message;}finally{if(b)await b.close();fs.writeFileSync('docs/visual-revolution/evidence/final-audit/production-smoke.json',JSON.stringify(report,null,2));}
 if(!report.passed)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
