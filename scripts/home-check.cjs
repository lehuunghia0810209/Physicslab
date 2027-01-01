// The six benches of the home page, tried the way a student does: pull, let go, press the button, use the keyboard.
// Usage: PHYSICSLAB_TEST_URL=http://127.0.0.1:5199 node scripts/home-check.cjs [folder for pictures]
const assert = require('node:assert/strict'), fs = require('node:fs'), { chromium } = require('playwright');
let base = process.env.PHYSICSLAB_TEST_URL; const out = process.argv[2]; if (out) fs.mkdirSync(out, { recursive: true });
const SIZES = [[1366, 768], [1920, 1080], [390, 844]], results = [];
const ok = name => { results.push(name); console.log(`PASS ${name}`); };

async function openBench(browser, [width, height], index, theme = 'light', extra = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 500, isMobile: width < 500, ...extra }), page = await context.newPage(); page.faults = [];
  page.on('pageerror', e => page.faults.push(e.message)); page.on('console', m => ['error'].includes(m.type()) && page.faults.push(m.text()));
  await page.addInitScript(t => localStorage.setItem('physicslab.theme', t), theme);
  await page.goto(`${base}/#/home`); await page.locator('[data-hero-tab]').first().waitFor();
  if (index) await page.locator(`[data-hero-tab="${index}"]`).click();
  await page.waitForFunction(i => document.querySelector('.hero-canvas.is-live') && document.querySelector(`[data-hero-tab="${i}"]`).getAttribute('aria-pressed') === 'true', index, { timeout: 20000 });
  page.value = () => page.locator('[data-hero-value]').textContent(); page.note = () => page.locator('[data-hero-note]').textContent(); page.act = page.locator('[data-hero-act]');
  page.say = (pattern, timeout = 9000) => page.waitForFunction(([source]) => new RegExp(source).test(document.querySelector('[data-hero-reading]').textContent), [pattern.source], { timeout });
  /** Screen place of a handle, or of a point of the scene. */
  page.place = what => page.evaluate(what => { const b = document.querySelector('.hero').bench3d, box = document.querySelector('.hero-canvas').getBoundingClientRect(), at = typeof what === 'string' ? b.stage.handles().find(h => h.id.startsWith(what)).at : what, [x, y] = b.stage.screen(at); return [box.left + x, box.top + y]; }, what);
  page.pull = async (id, to) => { const [x, y] = await page.place(id), [X, Y] = typeof to === 'function' ? to(x, y) : to; await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= 12; i++) { await page.mouse.move(x + (X - x) * i / 12, y + (Y - y) * i / 12); await page.waitForTimeout(16); } await page.mouse.up(); };
  page.read = () => page.evaluate(() => { const { state } = document.querySelector('.hero').bench3d, r = state.read(); return { p: r.p, extra: r.extra, t: r.t, playing: r.playing }; });
  return page;
}
const TRY = [
  async page => {
    await page.say(/35,3 m/);
    const tip = await page.place('angle'), foot = await page.place([-4.1, 0, 0.0]); await page.pull('angle', [foot[0] + Math.hypot(tip[0] - foot[0], tip[1] - foot[1]) * 0.71, foot[1] - Math.hypot(tip[0] - foot[0], tip[1] - foot[1]) * 0.72]);
    const { p, extra } = await page.read(); assert.ok(p.angle > 38 && p.angle < 54, `angle ${p.angle}`); assert.ok(extra.shots.length >= 1, 'the first throw stays on the bench'); await page.say(/đang bay/); await page.say(/(39|40|41)(,\d)? m/);
    await page.act.click(); await page.say(/đang bay/); await page.say(/ m/); assert.ok((await page.read()).extra.shots.length >= 2);
  },
  async page => {
    await page.say(/mạnh nhất/); 
    let found = false; for (let y = 0.2; y <= 1.9 && !found; y += 0.1) { await page.evaluate(y => document.querySelector('.hero').bench3d.state.set('floatY', y), y); await page.waitForTimeout(130); found = /nước đứng yên/.test(await page.value()); }
    assert.ok(found, 'the float finds water at rest'); assert.equal((await page.read()).extra.reveal, 1, 'the quiet lines appear');
    const { extra } = await page.read(); await page.pull('float', (x, y) => [x - 60, y - 40]); const after = (await page.read()).extra; assert.ok(Math.hypot(after.floatX - extra.floatX, after.floatY - extra.floatY) > 0.2, 'the float follows the hand');
    await page.act.click(); await page.waitForTimeout(1100); assert.equal((await page.read()).p.phaseDifference, 180);
  },
  async page => {
    await page.say(/T = 1,57 s/); await page.waitForTimeout(400); await page.pull('amplitude', (x, y) => [x + 70, y]); const one = await page.read(); assert.ok(one.extra.before && one.playing, 'the earlier recording stays, the cart runs'); assert.match(await page.value(), /1,57/);
    const was = one.p.amplitude; await page.act.click(); await page.waitForTimeout(1200); assert.ok(Math.abs((await page.read()).p.amplitude - was) > 0.1); await page.say(/T = 1,57 s.*chu kì vẫn thế/);
  },
  async page => {
    await page.say(/còn nhòe/); const before = (await page.read()).extra.screenDistance; await page.pull('screen', (x, y) => [x - 50, y + 12]); const moved = (await page.read()).extra.screenDistance; assert.ok(moved < before - 0.01, `${before} → ${moved}`);
    await page.act.click(); await page.waitForTimeout(1100); await page.say(/rõ nét/); const { p, extra } = await page.read(); assert.ok(Math.abs(1 / p.objectDistance + 1 / extra.screenDistance - 1 / p.focalLength) < 0.02, 'sharp exactly where 1/f = 1/d + 1/d′');
  },
  async page => {
    await page.say(/62,4 kPa/); await page.pull('piston', (x, y) => [x - 90, y]); const { p } = await page.read(); assert.ok(p.finalVolume < 0.036, `pushed in to ${p.finalVolume}`); await page.say(/áp suất gấp/);
    if (/về chỗ cũ/.test(await page.act.textContent())) { await page.act.click(); await page.say(/62,4 kPa/); }
    await page.act.click(); await page.say(/125 kPa.*50% thì áp suất gấp 2 lần/);
  },
  async page => {
    await page.say(/E = 5,99 kV\/m.*16 cm/); const at = await page.place('q'); await page.pull('q', [at[0] - 60, at[1] - 30]); await page.waitForTimeout(150); assert.doesNotMatch(await page.note(), /cách nhau 16 cm/, 'the charge follows the hand');
    await page.act.click(); await page.say(/Cùng dấu/); await page.act.click(); await page.say(/Trái dấu/);
  }
];
/** What must hold on every bench: nothing of the instrument names lies on other words, nothing runs off the picture, and text can be read. */
const AUDIT = () => {
  const box = n => n.getBoundingClientRect(), cross = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3, problems = [], hero = document.querySelector('.hero');
  const labels = [...hero.querySelectorAll('.field-label')].filter(n => !n.hidden && n.style.visibility !== 'hidden' && n.textContent), words = ['h1', '.hero-hint', '[data-hero-value]', '[data-hero-note]', '[data-hero-act]', '[data-hero-open]'].map(q => hero.querySelector(q)), frame = box(hero.querySelector('.hero-canvas'));
  labels.forEach((a, i) => { for (const b of labels.slice(i + 1)) if (cross(box(a), box(b))) problems.push(`labels cross: ${a.textContent} / ${b.textContent}`); const range = document.createRange(); for (const w of words) { range.selectNodeContents(w); if ([...range.getClientRects()].some(r => cross(r, box(a)))) problems.push(`label on text: ${a.textContent} / ${w.textContent}`); } const r = box(a); if (r.left < frame.left || r.right > frame.right + 1 || r.top < frame.top) problems.push(`label cut: ${a.textContent}`); });
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), rgb = color => { c.fillStyle = '#000'; c.fillStyle = color; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); }, light = v => { const [r, g, b] = v.map(x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, ratio = (a, b) => { const [x, y] = [light(rgb(a)), light(rgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const paper = getComputedStyle(hero).backgroundColor; for (const n of [...labels, ...words.slice(0, 4), ...hero.querySelectorAll('[data-hero-tab]')]) { const k = ratio(getComputedStyle(n).color, paper); if (k < 4.5) problems.push(`contrast ${k.toFixed(2)}: ${n.textContent}`); }
  if (document.documentElement.scrollWidth > innerWidth) problems.push('page wider than the screen');
  return problems;
};
const PACE = () => new Promise(done => { const gaps = []; let last = performance.now(); const step = now => { gaps.push(now - last); last = now; gaps.length < 150 ? requestAnimationFrame(step) : done(gaps.slice(5).sort((a, b) => a - b)); }; requestAnimationFrame(step); });

(async () => {
  if (!base) { const { createServer } = await import('vite'), server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 5189 } }); await server.listen(); base = server.resolvedUrls.local[0].replace(/\/$/, ''); }
  const args = ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])];
  const browser = await chromium.launch({ channel: 'chrome', args }).catch(() => chromium.launch({ args })), failures = [], queue = [], only = process.env.PART;
  const names = ['Ném xiên', 'Sóng nước', 'Lò xo', 'Thấu kính', 'Khí trong xilanh', 'Field 3D'];
  for (const i of (process.env.BENCH || '012345').split('').map(Number)) { queue.push(async () => { const page = await openBench(browser, [1366, 768], i); await TRY[i](page); if (out) await page.screenshot({ path: `${out}/after-${i}-1366.png` }); assert.deepEqual(page.faults, []); await page.context().close(); ok(`${names[i]}: pull, release and button change the real model`); });
    if (only !== 'try') for (const size of SIZES) queue.push(async () => { const page = await openBench(browser, size, i); await page.waitForTimeout(2300); const problems = await page.evaluate(AUDIT); if (out) await page.screenshot({ path: `${out}/hero-${i}-${size[0]}.png` }); await page.context().close(); assert.deepEqual(problems, []); ok(`${names[i]} at ${size.join('×')}: labels apart, uncut, contrast ≥ 4.5`); }); }
  queue.push(async () => { const page = await openBench(browser, [1366, 768], 4); await page.locator('.hero-canvas canvas').focus(); const a = (await page.read()).p.finalVolume; for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft'); assert.ok((await page.read()).p.finalVolume < a); await page.locator('[data-hero-tab="3"]').focus(); await page.keyboard.press('Enter'); await page.waitForFunction(() => document.querySelector('.hero').dataset.bench === 'lens'); await page.context().close(); ok('Keyboard moves the handle and changes the phenomenon'); });
  queue.push(async () => { const page = await openBench(browser, [1366, 768], 0, 'light', { reducedMotion: 'reduce' }); await page.waitForTimeout(700); assert.equal((await page.read()).playing, false, 'nothing moves by itself'); await page.act.click(); await page.say(/đang bay/); await page.context().close(); ok('Reduced motion: still until asked'); });
  queue.push(async () => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } }), page = await context.newPage(), faults = []; page.on('pageerror', e => faults.push(e.message));
    await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest); }; });
    await page.goto(`${base}/#/home`); await page.waitForTimeout(3500);
    for (const [i, route] of [[0, /projectile-motion/], [3, /lens/], [5, /field/]]) {
      if (i) { await page.locator(`[data-hero-tab="${i}"]`).click(); await page.waitForTimeout(900); }
      const seen = await page.evaluate(() => { const img = document.querySelector('.hero-poster img'), poster = getComputedStyle(img.parentElement); return { drawn: img.complete && img.naturalWidth > 0, shown: poster.opacity === '1' && getComputedStyle(img).visibility === 'visible', act: !!document.querySelector('[data-hero-act]').getClientRects().length, href: document.querySelector('[data-hero-open]').getAttribute('href'), question: document.querySelector('[data-hero-question]').textContent.length, live: !!document.querySelector('.hero-canvas.is-live') }; });
      assert.ok(seen.drawn && seen.shown && !seen.act && !seen.live && seen.question > 10 && route.test(seen.href), JSON.stringify(seen));
    }
    await context.close(); assert.deepEqual(faults, []); ok('Without WebGL: picture, question and link to the full bench');
  });
  const run = async () => { while (queue.length) { const job = queue.shift(); try { await job(); } catch (error) { failures.push(error); console.log(`FAIL ${String(error.message).slice(0, 700)}`); } } };
  await Promise.all([run(), run(), run()]);
  // Frame pace alone on the machine: each bench while it moves.
  if (only !== 'try') for (const size of [[1366, 768], [1920, 1080]]) for (let i = 0; i < 6; i++) { const page = await openBench(browser, size, i); await page.waitForTimeout(900); if (i > 2) await page.act.click(); const gaps = await page.evaluate(PACE), mid = gaps[gaps.length >> 1], slow = gaps[Math.floor(gaps.length * 0.95)]; console.log(`PACE ${names[i]} ${size.join('×')}: median ${mid.toFixed(1)} ms, p95 ${slow.toFixed(1)} ms`); await page.context().close(); if (mid > 34) failures.push(new Error(`slow: ${names[i]}`)); }
  await browser.close(); console.log(`${results.length} PASS, ${failures.length} FAIL`); process.exit(failures.length ? 1 : 0);
})();
