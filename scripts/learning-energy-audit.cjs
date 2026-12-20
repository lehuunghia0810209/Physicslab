const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const {createServer}=await import('vite');
 const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:5191,strictPort:true}});
 await server.listen();let browser;
 try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:5191/?pm=2,0,5,10#/simulation/projectile-motion');
  await page.locator('#scrubber').waitFor();
  const readings=[];
  for(const value of [0,250,500]){
   await page.locator('#scrubber').fill(String(value));await page.locator('#scrubber').dispatchEvent('input');
   const state=await page.evaluate(()=>window.PhysicsLabApp.context().simulation);
   const {vx,vy,y}=state.measurements;
   assert.equal(state.parameters.v0,2);assert.equal(state.parameters.g,10);assert.equal(state.parameters.height,5);
   const energy=(vx*vx+vy*vy)/2+10*y;
   assert.ok(Math.abs(energy-52)<1e-7,JSON.stringify({value,energy,state}));
   readings.push({value,vx,vy,y,energy});
  }
  await page.evaluate(()=>window.PhysicsLabApp.navigate('learning/wave-discovery'));
  const field=page.locator('[data-question="w3-tf-phase"]');await field.waitFor();
  fs.mkdirSync('work/learning-independent-audit',{recursive:true});
  for(const width of [1440,320]){
   await page.setViewportSize({width,height:1000});
   for(const theme of ['light','dark']){
    if(await page.locator('body').getAttribute('data-theme')!==theme)await page.locator('#theme-toggle').click();
    await field.locator('img').evaluate(img=>img.decode());
    const fits=await field.locator('img').evaluate(img=>img.getBoundingClientRect().right<=innerWidth);
    assert.equal(fits,true);
    await field.screenshot({path:`work/learning-independent-audit/wave-${width}-${theme}.png`});
   }
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync('work/learning-independent-audit/results.json',JSON.stringify({readings,errors},null,2));
  console.log('PASS Three real projectile samples conserve 52 J; wave figures fit 320/1440 px in light/dark; no page errors');
 }finally{await browser?.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
