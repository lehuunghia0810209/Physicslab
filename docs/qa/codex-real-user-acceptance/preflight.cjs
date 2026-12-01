const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:900}, reducedMotion:'reduce'});
 const page=await context.newPage(); const errors=[]; const requests=[];
 page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{if(m.type()==='error')errors.push(m.text())}); page.on('requestfailed',r=>requests.push({url:r.url(),error:r.failure()?.errorText}));
 const response=await page.goto('http://localhost:5198/',{waitUntil:'networkidle',timeout:30000});
 await page.screenshot({path:'docs/qa/codex-real-user-acceptance/home-desktop.png',fullPage:true});
 const result={status:response?.status(),url:page.url(),title:await page.title(),heading:await page.locator('h1').allTextContents(),mainText:(await page.locator('main').innerText().catch(()=>'' )).slice(0,1200),bodyWidth:await page.locator('body').evaluate(e=>e.scrollWidth),viewport:await page.evaluate(()=>innerWidth),links:await page.locator('a').evaluateAll(as=>as.map(a=>({text:a.innerText.trim(),href:a.getAttribute('href')})).slice(0,30)),errors,requests};
 console.log(JSON.stringify(result,null,2)); await context.close(); await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
