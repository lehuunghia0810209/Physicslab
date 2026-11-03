/* Performance audit (not part of the release gate).
 * Usage: node scripts/perf-audit.cjs [distDir=dist] [label]
 * Serves a production build, then in headless Chromium/Edge measures for each animated
 * simulation, at 1× and 4× CPU throttling: rAF frames/s while playing, main-thread busy
 * share (CDP TaskDuration), long tasks (>50 ms); plus JS heap after 30 route changes + GC.
 * Headless frame rate is capped by the compositor (~60 Hz); numbers compare builds on the
 * same machine and are not device benchmarks. */
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const dist = path.resolve(process.argv[2] || 'dist');
const label = process.argv[3] || path.basename(path.dirname(dist));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(dist, pathname === '/' ? 'index.html' : pathname);
  try { if (!file.startsWith(dist)) throw 0; const body = await fs.readFile(file); res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
});
const SIMS = ['wave-on-string', 'ideal-gas', 'magnetic-field', 'projectile-motion', 'newton', 'spring-oscillation'];

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/`;
  let browser;
  try { browser = await chromium.launch({ headless: true }); } catch { browser = await chromium.launch({ channel: 'msedge', headless: true }); }
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(() => {
    localStorage.setItem('physicslab.simulation-mode', 'analyze');
    window.__long = 0;
    try { new PerformanceObserver(list => { window.__long += list.getEntries().length; }).observe({ type: 'longtask', buffered: false }); } catch {}
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  const metric = async name => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === name)?.value ?? 0;
  const rows = [];
  for (const throttle of [1, 4]) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
    for (const id of SIMS) {
      await page.goto(`${base}#/simulation/${id}`); await page.locator('#play').waitFor(); await page.waitForTimeout(500);
      await page.evaluate(() => { window.__long = 0; });
      await page.locator('#play').click();
      const task0 = await metric('TaskDuration');
      const frames = await page.evaluate(() => new Promise(resolve => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else resolve(n / ((performance.now() - t0) / 1000)); }; requestAnimationFrame(f); }));
      const busy = (await metric('TaskDuration') - task0) / 3;
      rows.push({ label, throttle: `${throttle}×`, id, fps: +frames.toFixed(1), busyPct: +(busy * 100).toFixed(1), longTasks: await page.evaluate(() => window.__long) });
    }
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await page.goto(base); await page.waitForTimeout(500);
  await cdp.send('HeapProfiler.collectGarbage');
  const heap0 = await metric('JSHeapUsedSize');
  for (let n = 0; n < 30; n++) {
    for (const route of ['simulation/wave-on-string', 'simulation/ideal-gas', 'simulation/magnetic-field', 'lab', 'learning', 'home']) {
      await page.evaluate(r => { location.hash = `#/${r}`; }, route); await page.locator('#app h1').first().waitFor();
    }
  }
  const cycle = async () => {
    for (let n = 0; n < 30; n++) for (const route of ['simulation/wave-on-string', 'simulation/ideal-gas', 'simulation/magnetic-field', 'lab', 'learning', 'home']) {
      await page.evaluate(r => { location.hash = `#/${r}`; }, route); await page.locator('#app h1').first().waitFor();
    }
    await page.waitForTimeout(500); await cdp.send('HeapProfiler.collectGarbage');
    return metric('JSHeapUsedSize');
  };
  await page.waitForTimeout(500); await cdp.send('HeapProfiler.collectGarbage');
  const heap1 = await metric('JSHeapUsedSize');
  // A leak grows with every cycle; a warm cache plateaus.
  const heap2 = await cycle();
  console.table(rows);
  console.log(JSON.stringify({ label, heapStartMB: +(heap0 / 1048576).toFixed(2), heapAfter180RoutesMB: +(heap1 / 1048576).toFixed(2), heapAfter360RoutesMB: +(heap2 / 1048576).toFixed(2), listeners: await cdp.send('Runtime.evaluate', { expression: 'document.querySelectorAll("*").length' }).then(r => ({ domNodes: r.result.value })) }));
  await browser.close(); server.close();
})().catch(error => { console.error(error); process.exitCode = 1; server.close(); });
