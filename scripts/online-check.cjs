/* Online-only deployment QA for PhysicsLab 2.5 (run after `vite build`).
 * 1. A browser still controlled by the pre-2.5 offline worker is migrated:
 *    the worker is unregistered, only PhysicsLab caches are removed and
 *    learner localStorage plus foreign caches survive.
 * 2. The replacement /sw.js retires the old worker on its own (no page code),
 *    without reloading a tab that is still open.
 * 3. A client that is offline when 2.5 ships keeps its cached shell and data,
 *    and migrates on the first navigation back online.
 * 4. Fresh clients never register a worker; repeated reloads, lazy routes and
 *    new tabs load without console errors or failed requests. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');

const dist = path.resolve('dist');
const legacyWorker = path.resolve('tests/fixtures/legacy-offline-sw.js');
const PORT = 5191;
const ORIGIN = `http://127.0.0.1:${PORT}/`;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
// legacy: old worker + a page without 2.5 code; killswitch: new sw.js, page still old; current: real deployment; down: network failure.
let phase = 'legacy';
const legacyPage = '<!doctype html><html lang="vi"><meta charset="utf-8"><title>legacy</title><body>legacy PhysicsLab</body></html>';

const server = http.createServer(async (req, res) => {
  if (phase === 'down') return req.socket.destroy();
  const pathname = decodeURIComponent(new URL(req.url, ORIGIN).pathname);
  try {
    if (pathname === '/sw.js') {
      const body = await fs.readFile(phase === 'legacy' ? legacyWorker : path.join(dist, 'sw.js'));
      res.writeHead(200, { 'Content-Type': types['.js'], 'Cache-Control': 'no-cache' }); return res.end(body);
    }
    if ((pathname === '/' || pathname === '/index.html') && phase !== 'current') {
      res.writeHead(200, { 'Content-Type': types['.html'] }); return res.end(legacyPage);
    }
    const file = path.join(dist, pathname === '/' ? 'index.html' : pathname);
    if (!file.startsWith(dist)) throw new Error('outside dist');
    const body = await fs.readFile(file);
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }); res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});

async function installLegacyClient(context) {
  phase = 'legacy';
  const page = await context.newPage();
  await page.goto(ORIGIN);
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('./sw.js', { scope: './' });
    await navigator.serviceWorker.ready;
    localStorage.setItem('physicslab.learning.v1', '{"learner":"keep-me"}');
    localStorage.setItem('physicslab.experiments.v1', '{"runs":["keep-me"]}');
    await caches.open('other-app-cache');
  });
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const keys = await page.evaluate(() => caches.keys());
  assert.ok(keys.some(key => key.startsWith('physicslab-static-')), 'legacy worker did not precache');
  return page;
}

const state = page => page.evaluate(async () => ({
  registrations: (await navigator.serviceWorker.getRegistrations()).length,
  caches: await caches.keys(),
  learning: localStorage.getItem('physicslab.learning.v1'),
  experiments: localStorage.getItem('physicslab.experiments.v1')
}));

async function assertRetired(page) {
  // waitForFunction treats a returned Promise as truthy, so poll the async state explicitly.
  for (let tries = 0; tries < 60; tries++) {
    const { registrations, caches } = await state(page);
    if (!registrations && !caches.some(key => key.startsWith('physicslab-static-'))) break;
    await page.waitForTimeout(250);
  }
  const after = await state(page);
  assert.deepEqual(after.caches, ['other-app-cache']);
  assert.equal(after.learning, '{"learner":"keep-me"}');
  assert.equal(after.experiments, '{"runs":["keep-me"]}');
}

(async () => {
  await fs.access(path.join(dist, 'sw.js'));
  await new Promise(resolve => server.listen(PORT, '127.0.0.1', resolve));
  let browser;
  try { browser = await chromium.launch({ headless: true }); }
  catch { browser = await chromium.launch({ channel: 'msedge', headless: true }); }
  try {
    let context = await browser.newContext();
    let page = await installLegacyClient(context);
    phase = 'current';
    await page.reload();
    await page.getByRole('heading', { name: /Phòng thí nghiệm Vật lí/ }).waitFor();
    await assertRetired(page);
    console.log('PASS Legacy offline client: 2.5 page unregisters the worker, removes PhysicsLab caches, keeps learner data and foreign caches');
    await context.close();

    context = await browser.newContext();
    page = await installLegacyClient(context);
    await page.evaluate(() => { window.__openTab = true; });
    phase = 'killswitch';
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
    await assertRetired(page);
    assert.equal(await page.evaluate(() => window.__openTab), true, 'the open tab was reloaded');
    console.log('PASS Replacement /sw.js retires the old worker by itself, keeps learner data and never reloads the open tab');
    await context.close();

    context = await browser.newContext();
    page = await installLegacyClient(context);
    phase = 'down';
    await page.reload();
    await page.locator('body', { hasText: 'legacy PhysicsLab' }).waitFor();
    const offline = await state(page);
    assert.equal(offline.registrations, 1);
    assert.equal(offline.learning, '{"learner":"keep-me"}');
    phase = 'current';
    await page.reload();
    await page.getByRole('heading', { name: /Phòng thí nghiệm Vật lí/ }).waitFor();
    await assertRetired(page);
    console.log('PASS Offline during the upgrade: cached shell and learner data survive, migration completes on the next online navigation');
    await context.close();

    phase = 'current';
    context = await browser.newContext();
    page = await context.newPage();
    const problems = [];
    page.on('console', message => { if (message.type() === 'error') problems.push(message.text()); });
    page.on('pageerror', error => problems.push(error.message));
    page.on('requestfailed', request => problems.push(`failed ${request.url()}`));
    page.on('response', response => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
    await page.goto(ORIGIN);
    for (let n = 0; n < 15; n++) {
      await page.reload({ waitUntil: 'load' });
      await page.getByRole('heading', { name: /Phòng thí nghiệm Vật lí/ }).waitFor();
    }
    assert.equal((await state(page)).registrations, 0);
    assert.equal(await page.evaluate(() => navigator.serviceWorker.controller), null);
    console.log('PASS 15 successive reloads come from the network with no Service Worker registered');

    for (let round = 0; round < 2; round++) {
      for (const route of ['simulation/newton', 'tools', 'learning', 'lab', 'simulation/projectile-motion', 'explorer3d', 'home']) {
        await page.evaluate(next => { location.hash = `#/${next}`; }, route);
        await page.locator('#app h1').first().waitFor();
        await page.waitForLoadState('networkidle');
        assert.equal(await page.locator('.empty-state').count(), 0, `${route} failed to load`);
      }
    }
    const tab = await context.newPage();
    await tab.goto(`${ORIGIN}#/simulation/newton`);
    await tab.locator('#play, [data-s3="play"]').filter({ visible: true }).first().waitFor();   // the run button of the page or, with a 3D bench, of the bench
    assert.deepEqual(problems, []);
    console.log('PASS Newton, Tools, Learning, Lab, Projectile and 3D lazy routes load twice and in a new tab without errors or failed requests');
    await context.close();
  } finally {
    await browser?.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
