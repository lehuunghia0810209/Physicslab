// Targeted renderer regression and evidence. Uses an isolated browser profile; never user data.
// Usage: node scripts/scientific-audit.cjs [label=current]
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const label = process.argv[2] || 'current';
const out = path.resolve('docs/visual-revolution/evidence/final-audit');
fs.mkdirSync(out, { recursive: true });
const report = { label, checks: [], errors: [] };
const near = (a, b, tolerance = .05) => assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);
(async () => {
  const server = await (await import('vite')).createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
  await server.listen();
  let browser;
  try {
    try { browser = await chromium.launch({ headless: true }); }
    catch { browser = await chromium.launch({ channel: 'msedge', headless: true }); }
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'vi-VN', reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      window.__auditClickBindings={};
      const add=EventTarget.prototype.addEventListener;
      EventTarget.prototype.addEventListener=function(type,...args) {
        if (type==='click' && this.matches?.('[data-launch-angle],#projectile-compare-shortcut')) {
          const key=this.id || this.dataset.launchAngle;
          window.__auditClickBindings[key]=(window.__auditClickBindings[key]||0)+1;
        }
        return add.call(this,type,...args);
      };
    });
    const page = await context.newPage();
    page.on('pageerror', e => report.errors.push(e.message));
    const base = server.resolvedUrls.local[0];
    const check = async (name, run) => {
      try { const evidence = await run(); report.checks.push({ name, status: 'PASS', evidence }); console.log('PASS ' + name); }
      catch (e) { report.checks.push({ name, status: 'FAIL', error: e.message }); console.log('FAIL ' + name + ': ' + e.message); }
    };
    const route = async id => { await page.goto(`${base}#/simulation/${id}`); await page.locator('main h1').waitFor(); };
    const set = async (id, value) => page.locator(id).evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, String(value));
    await route('friction');
    await page.getByRole('button', { name: 'Phân tích', exact: true }).click();
    await check('Friction force anchors at rope hook; normal at contact; gravity at CG', async () => {
      const g = await page.evaluate(() => {
        const svg = document.querySelector('.mech-apparatus');
        const attrs = sel => { const el = svg.querySelector(sel); return ['x1','y1'].map(a => Number(el.getAttribute(a))); };
        const cg = svg.querySelector('.ma-cg');
        const block = document.querySelector('#motion-block'), stage = document.querySelector('.mechanics-scene');
        return { force: attrs('line.ma-force'), hook: attrs('.ma-rope'), normal: attrs('line.ma-normal'), friction: attrs('line.ma-friction'), weight: attrs('line.ma-weight'),
          cg: ['cx','cy'].map(a => Number(cg.getAttribute(a))), contact: block.getBoundingClientRect().bottom - stage.getBoundingClientRect().top - stage.clientTop };
      });
      near(g.force[0], g.hook[0]); near(g.force[1], g.hook[1]); near(g.normal[1], g.contact); near(g.friction[1],g.contact);
      near(g.weight[0], g.cg[0]); near(g.weight[1], g.cg[1]); return g;
    });
    await check('Friction pull 22 to 40 N scales arrow and keeps kinetic friction constant', async () => {
      const values = [];
      for (const force of [0, 5, 22, 38, 40, -40]) {
        await set('#param-force', force);
        values.push(await page.evaluate(() => {
          const root = document.querySelector('.mech-apparatus'), line = root.querySelector('line.ma-force'), head = root.querySelector('.ma-head.ma-force');
          const tip = head?.getAttribute('d').match(/^M([^,]+),([^ ]+)/);
          return { force: Number(document.querySelector('#param-force').value), friction: document.querySelector('[data-readout="frictionForce"]').textContent,
            length: line && line.getAttribute('visibility') !== 'hidden' ? Math.hypot(Number(tip[1])-Number(line.getAttribute('x1')),Number(tip[2])-Number(line.getAttribute('y1'))) : 0 };
        }));
      }
      near(values[0].length, 0); near(values[4].length / values[2].length, 40 / 22, .001);
      assert.equal(values[2].friction, values[3].friction); assert.equal(values[3].friction, values[4].friction);
      return values;
    });
    await check('Friction HUD separates named quantities and shows resultant and acceleration', async () => {
      await set('#param-force', 38);
      const text = await page.locator('#stage-right-status').innerText();
      assert.match(text, /F kéo/); assert.match(text, /F mst/);
      assert.ok(await page.locator('line.ma-resultant').count()); assert.ok(await page.locator('line.ma-acceleration').count());
      return text;
    });
    await page.locator('.mechanics-scene').screenshot({ path: path.join(out, `friction-${label}.png`) });
    await check('Mobile friction separates resultant/acceleration from block and keeps caption outside scene', async () => {
      const rows=[];
      for (const width of [320,390]) {
        await page.setViewportSize({width,height:900});await page.waitForTimeout(50);
        const boxes=await page.evaluate(()=>{
          const block=document.querySelector('#motion-block').getBoundingClientRect();
          const rects=[...document.querySelectorAll('text.ma-resultant,text.ma-acceleration')].map(el=>el.getBoundingClientRect().toJSON());
          return {block:block.toJSON(),rects,captionInside:!!document.querySelector('.mechanics-scene #scene-caption'),overflow:document.documentElement.scrollWidth-innerWidth};
        });
        assert.equal(boxes.captionInside,false);assert.ok(boxes.overflow<=1);
        for (const box of boxes.rects) assert.ok(box.bottom<boxes.block.top,JSON.stringify(boxes));
        rows.push({width,...boxes});
      }
      await page.setViewportSize({width:1440,height:1000});await page.waitForTimeout(100);return rows;
    });
    await check('Fast friction block continues moving until model endpoint', async () => {
      await set('#param-mass', 1); await set('#param-force', 80);
      await set('#scrubber', 600); const a = await page.locator('#motion-block').evaluate(el => el.offsetLeft);
      await set('#scrubber', 1000); const b = await page.locator('#motion-block').evaluate(el => el.offsetLeft);
      assert.ok(b > a + 5, `${a} -> ${b}`); return { a, b };
    });
    await check('Newton contact normal, fixed force scale, zero force and separate resultant', async () => {
      await route('newton');
      const rows=[];
      for (const [mass,force] of [[5,22],[5,40],[15,40],[5,0],[5,-45]]) {
        await set('#mass',mass); await set('#force',force);
        const row=await page.evaluate(()=>{
          const group=document.querySelector('#newton-force-vector'), line=group.querySelector('line'), head=group.querySelector('path');
          const tip=head.getAttribute('d')?.match(/^M([^,]+),([^ ]+)/);
          return {normalY:Number(document.querySelector('#nw-normal line').getAttribute('y1')),forceVisible:group.getAttribute('visibility'),
            length:group.getAttribute('visibility')==='hidden'?0:Math.hypot(Number(tip[1])-Number(line.getAttribute('x1')),Number(tip[2])-Number(line.getAttribute('y1'))),
            resultant:document.querySelector('#nw-resultant').getAttribute('visibility')};
        });
        near(row.normalY,300); if (!force) {near(row.length,0);assert.equal(row.resultant,'hidden');}
        rows.push({mass,force,...row});
      }
      near(rows[1].length/rows[0].length,40/22,.001);near(rows[1].length,rows[2].length);
      return rows;
    });
    await check('Spring restoring-force arrow changes with stiffness and marks truncation', async () => {
      await route('spring-oscillation');
      const widths=[];
      for (const k of [16,32,200]) {
        await set('#param-stiffness',k);
        widths.push(await page.locator('#oscillator-force').evaluate(el=>{const head=getComputedStyle(el,'::after'),box=el.getBoundingClientRect();return {width:parseFloat(el.style.width),tipLength:box.width-parseFloat(el.dataset.direction==='left'?head.left:head.right),cut:el.classList.contains('is-truncated'),direction:el.dataset.direction};}));
      }
      near(widths[1].width/widths[0].width,2,.001);assert.equal(widths[0].direction,'left');assert.equal(widths[2].cut,true);
      near(widths[1].tipLength/widths[0].tipLength,2,.002);
      return widths;
    });
    await check('Inclined normal starts at contact and force scale is disclosed', async () => {
      await route('inclined-plane');
      const g=await page.evaluate(()=>{
        const pos=document.querySelector('#inclined-moving-block').getAttribute('transform').match(/translate\(([^ ]+) ([^)]+)/);
        const n=document.querySelector('line.inclined-normal');
        return {x:Number(pos[1]),y:Number(pos[2]),nx:Number(n.getAttribute('x1')),ny:Number(n.getAttribute('y1')),text:document.querySelector('#inclined-vector-markers').textContent};
      });
      near(g.x,g.nx);near(g.y,g.ny);assert.match(g.text,/80.*SVG.*P/);
      await page.locator('[data-sim-hints]').click();
      assert.ok(await page.locator('#inclined-vector-markers text').filter({hasText:'vẽ cùng tỉ lệ'}).isVisible(),'Force scale is scientific information, not a drag hint');
      return g;
    });
    await check('Collision cart faces stay separated immediately before and after contact', async () => {
      await route('momentum-collision');
      const gaps=[];
      for (const value of [0,250,333,334,500,1000]) {
        await set('#scrubber',value);
        gaps.push(await page.evaluate(()=>document.querySelector('#body-two').getBoundingClientRect().left-document.querySelector('#body-one').getBoundingClientRect().right));
      }
      assert.ok(gaps.every(g=>g>=-.05),JSON.stringify(gaps));assert.ok(gaps[2]<2);return gaps;
    });
    await check('Wave particles keep material x coordinates in traveling, standing and interference modes', async () => {
      await route('wave-on-string');
      const rows=[];
      for (const mode of ['traveling','standing','interference']) {
        await page.locator('#wave-mode').selectOption(mode);
        await set('#scrubber',0);const x0=await page.locator('#wave-beads circle').evaluateAll(els=>els.map(el=>el.getAttribute('cx')));
        await set('#scrubber',370);const x1=await page.locator('#wave-beads circle').evaluateAll(els=>els.map(el=>el.getAttribute('cx')));
        assert.equal(x0.length,33);assert.deepEqual(x1,x0);
        const nodes=await page.locator('#wave-nodes').evaluate(el=>el.childElementCount);
        assert.equal(nodes>0,mode==='standing');rows.push({mode,beads:x0.length,nodes});
      }return rows;
    });
    await check('Lens virtual image cannot be focused on screen; focal singularity stays finite', async () => {
      await route('lens');
      await page.locator('[data-optics-preset="virtual"]').click();
      assert.match(await page.locator('#optics-focus-state').innerText(),/màn không hứng được/);
      assert.ok(await page.locator('.optics-image-arrow.virtual').count());
      await page.locator('[data-optics-preset="infinity"]').click();
      assert.match(await page.locator('#optics-focus-state').innerText(),/vô cực/);
      assert.ok(!/NaN|Infinity/.test(await page.locator('#optics-scene').innerHTML()));
    });
    await check('Electric field uses equal physical scale on both coordinate axes', async () => {
      await page.goto(`${base}#/simulation/electric-field`);await page.locator('#field-stage').waitFor();
      const steps=await page.locator('#field-grid').evaluate(el=>{
        const lines=[...el.querySelectorAll('line')];
        const xs=lines.filter(n=>n.getAttribute('x1')===n.getAttribute('x2')).map(n=>Number(n.getAttribute('x1'))).sort((a,b)=>a-b);
        const ys=lines.filter(n=>n.getAttribute('y1')===n.getAttribute('y2')).map(n=>Number(n.getAttribute('y1'))).sort((a,b)=>a-b);
        const step=a=>Math.min(...a.slice(1).map((n,i)=>n-a[i]).filter(n=>n>1e-6));
        return {x:step(xs),y:step(ys)};
      });near(steps.x,steps.y,1e-7);return steps;
    });
    await check('Magnetic force is perpendicular to rendered velocity at interior frame', async () => {
      await route('magnetic-field');await set('#scrubber',370);
      const vectors=await page.evaluate(()=>{
        const v=document.querySelector('.em-velocity'),f=document.querySelector('.em-force');
        const delta=n=>[Number(n.getAttribute('x2'))-Number(n.getAttribute('x1')),Number(n.getAttribute('y2'))-Number(n.getAttribute('y1'))];
        return {v:delta(v),f:delta(f)};
      });const {v,f}=vectors;near((v[0]*f[0]+v[1]*f[1])/Math.hypot(...v)/Math.hypot(...f),0,.001);return vectors;
    });
    await check('Ideal gas thermometer uses kelvin and exchanger follows heating or cooling', async () => {
      await route('ideal-gas');
      await page.locator('#gas-process').selectOption('isothermal');await set('#scrubber',500);
      assert.match(await page.locator('#gas-thermo-value').textContent(),/300 K/);
      assert.equal(await page.locator('#gas-heat-exchanger').getAttribute('data-flow'),'in');
      await page.locator('#gas-process').selectOption('isochoric');await set('#gas-finalTemperature',150);await set('#scrubber',500);
      assert.equal(await page.locator('#gas-heat-exchanger').getAttribute('data-flow'),'out');
      assert.match(await page.locator('.gas-gesture-hint').innerText(),/logarit/);
    });
    await check('Circuit explains conventional current, opposite electron direction and qualitative animation', async () => {
      await page.goto(`${base}#/simulation/electric-circuits`);await page.locator('.cwb-flow-legend').waitFor();
      const text=await page.locator('.cwb-flow-legend').innerText();
      assert.match(text,/dòng điện quy ước/);assert.match(text,/Electron.*ngược chiều/);assert.match(text,/định tính/);return text;
    });
    await check('Projectile independent geometry at six flight frames and comparison rescale', async () => {
      await route('projectile-motion');
      return page.evaluate(async () => {
        // Browser module URLs are resolved against the temporary Vite origin.
        const { createProjectile } = await import(new URL('/src/core/projectile.js', location.href).href);
        const { ProjectileScene } = await import(new URL('/src/simulations/projectile/scene.js', location.href).href);
        const host = document.createElement('div'); document.body.append(host);
        const scene = new ProjectileScene(host), rows = [];
        const near = (a,b) => { if (Math.abs(a-b) > 1e-7) throw Error(`${a} != ${b}`); };
        try {
          for (const p of [{v0:20,angle:45,height:0,g:9.81},{v0:10,angle:0,height:20,g:9.81},{v0:20,angle:30,height:10,g:9.81},{v0:0,angle:0,height:0,g:9.81}]) {
            const m = createProjectile(p); scene.setComparison(null); scene.setModel(m);
            const ux=p.v0*Math.cos(p.angle*Math.PI/180), uy=p.v0*Math.sin(p.angle*Math.PI/180);
            const hit=(uy+Math.sqrt(uy*uy+2*p.g*p.height))/p.g;
            const frames=[];
            for (const t of [0,hit*.25,uy/p.g,hit*.75,hit*.999,hit]) {
              scene.update(t);
              const x=ux*t, y=p.height+uy*t-p.g*t*t/2;
              near(Number(scene.ball.getAttribute('cx')),60+x*scene.scale);
              near(Number(scene.ball.getAttribute('cy')),350-y*scene.scale);
              const a=scene.svg.querySelector('.vector--acceleration line');
              if (!a || Number(a.getAttribute('y2')) <= Number(a.getAttribute('y1'))) throw Error('Missing downward acceleration vector');
              const v=scene.svg.querySelector('.vector--velocity line');
              if (v) {
                near((Number(v.getAttribute('x2'))-Number(v.getAttribute('x1')))/1.1,ux);
                near((Number(v.getAttribute('y1'))-Number(v.getAttribute('y2')))/1.1,uy-p.g*t);
              }
              frames.push({t,expected:{x,y,vx:ux,vy:uy-p.g*t,ay:-p.g},model:m.at(t),scene:{x:Number(scene.ball.getAttribute('cx')),y:Number(scene.ball.getAttribute('cy')),scale:scene.scale}});
            }
            rows.push({p,hit,range:ux*hit,maxHeight:p.height+uy*uy/(2*p.g),frames});
          }
          const m=createProjectile({v0:20,angle:45,height:0,g:9.81}); scene.setModel(m);
          scene.setComparison(createProjectile({v0:60,angle:45,height:30,g:1.62})); scene.update(m.duration);
          const last=scene.strobe.lastElementChild;
          near(Number(last.getAttribute('cx')),60+m.range*scene.scale);
          near(Number(last.getAttribute('cy')),350);
          const muzzle=scene.barrel.querySelector('.launcher-muzzle');
          near(Number(muzzle.getAttribute('x'))+Number(muzzle.getAttribute('width')),0);
          scene.setModel(createProjectile({v0:0,angle:0,height:0,g:9.81}));
          if (scene.strobe.firstElementChild.getAttribute('visibility')!=='visible') throw Error('Zero flight hides initial point');
          return rows;
        } finally { scene.vectors.destroy(); host.remove(); }
      });
    });
    // UI readouts/graphs must describe the very same model time as the geometry above.
    await check('Projectile UI readouts and graph cursors follow SI oracle at six frames', async () => {
      await route('projectile-motion'); await page.getByRole('button', { name:'Phân tích', exact:true }).click();
      const p = { v0:20, angle:30, height:10, g:9.81 };
      for (const [key,value] of Object.entries(p)) {
        await page.locator(`#number-${key}`).fill(String(value)); await page.locator(`#number-${key}`).dispatchEvent('change');
      }
      const ux=p.v0*Math.cos(Math.PI/6),uy=p.v0/2,hit=(uy+Math.sqrt(uy*uy+2*p.g*p.height))/p.g;
      const values=[];
      let frameIndex=0;
      for (const fraction of [0,.25,uy/p.g/hit,.75,.999,1]) {
        await set('#scrubber', Math.round(fraction*1000));
        const t=Math.round(fraction*1000)/1000*hit;
        const row = await page.evaluate(() => ({x:document.querySelector('[data-measure="x"]').textContent,y:document.querySelector('[data-measure="y"]').textContent,graphs:[...document.querySelectorAll('.graph-value')].map(el=>el.textContent)}));
        const number=s=>Number(s.replaceAll('.','').replace(',','.'));
        near(number(row.x),ux*t,.015); near(number(row.y),Math.max(0,p.height+uy*t-p.g*t*t/2),.015);
        assert.equal(row.graphs.length,4);
        for (const text of row.graphs) assert.ok(text.includes(`t = ${new Intl.NumberFormat('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2}).format(t)} s`),text);
        for (const [i,expected] of [ux*t,Math.max(0,p.height+uy*t-p.g*t*t/2),ux,uy-p.g*t].entries()) {
          near(number(row.graphs[i].match(/ · [^=]+ = ([^ ]+)/)[1]),expected,.015);
        }
        await page.locator('#scene-container').screenshot({path:path.join(out,`projectile-${label}-frame-${frameIndex++}.png`)});
        values.push({t,...row});
      }
      await page.locator('#scene-container').screenshot({path:path.join(out,`projectile-${label}.png`)});
      return values;
    });
    await check('Projectile parameter edits register quick-action listeners only once per mount', async () => {
      const counts=await page.evaluate(()=>window.__auditClickBindings);
      for (const key of ['30','45','60','projectile-compare-shortcut']) assert.equal(counts[key],1,key);
      await page.locator('[data-launch-angle="60"]').click();
      assert.equal(await page.locator('#number-angle').inputValue(),'60');
      return counts;
    });
    await check('Saving comparison preserves paused projectile model time and rendered position', async () => {
      await set('#scrubber',650);
      const before=await page.locator('.projectile-ball').evaluate(el=>[el.getAttribute('cx'),el.getAttribute('cy')]);
      const time=await page.locator('#time-display').textContent();
      await page.locator('#compare-save').click();
      const after=await page.locator('.projectile-ball').evaluate(el=>[el.getAttribute('cx'),el.getAttribute('cy')]);
      assert.deepEqual(after,before);assert.equal(await page.locator('#time-display').textContent(),time);
      return {before,after,time};
    });
    assert.deepEqual(report.errors, []);
  } finally {
    if (browser) await browser.close(); await server.close();
    fs.writeFileSync(path.join(out, `scientific-${label}.json`), JSON.stringify(report,null,2));
  }
  if (report.checks.some(row=>row.status==='FAIL')) process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
