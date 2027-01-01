// Browser checks of the 3D benches: every scene opens, its handle moves the experiment, its readings agree with formulas written here again.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const out = process.env.PHYSICSLAB_QA_OUTPUT_DIR ? path.resolve(process.env.PHYSICSLAB_QA_OUTPUT_DIR) : path.resolve('work', `scene3d-qa-${Date.now()}`);
fs.mkdirSync(out, { recursive: true });
let base = process.env.PHYSICSLAB_TEST_URL, server = null;
const errors = [], failures = [], g = 9.80665;
const near = (a, b, tolerance, text) => assert.ok(Math.abs(a - b) <= tolerance * Math.max(1e-9, Math.abs(b)), `${text}: ${a} so với ${b}`);

/** Formulas are restated here on purpose: nothing is imported from src. Each gets { p, m, t, extra }. */
const ORACLE = {
  newton: ({ p, m }) => near(m.acceleration, Math.max(0, p.force - p.friction * p.mass * (p.gravity ?? g)) / p.mass, 0.005, 'a = (F − µmg)/m'),
  'momentum-collision': ({ p, m }) => near(p.mass1 * m.v1 + p.mass2 * m.v2, p.mass1 * p.velocity1 + p.mass2 * p.velocity2, 1e-6, 'bảo toàn động lượng'),
  'spring-oscillation': ({ p, m, t }) => assert.ok(Math.abs(m.position - p.amplitude * Math.cos(Math.sqrt(p.stiffness / p.mass) * t + (p.phase || 0) * Math.PI / 180)) < 1e-6, 'x = A cos(ωt + φ)'),
  lens: ({ p, m }) => near(1 / m.imageDistance + 1 / p.objectDistance, 1 / p.focalLength, 1e-6, '1/d + 1/d′ = 1/f'),
  'ideal-gas': ({ p, m }) => near(m.pressure * m.volume, p.amount * 8.314462618 * m.temperature, 1e-4, 'pV = nRT')
};
const SIMS = ['newton', 'friction', 'work-energy', 'momentum-collision', 'inclined-plane', 'projectile-motion', 'spring-oscillation', 'simple-pendulum', 'wave-on-string', 'lens', 'ideal-gas', 'magnetic-field'];
const LABS = ['newton-second-law', 'friction', 'work-energy', 'momentum-collision', 'inclined-plane', 'projectile-motion', 'spring-oscillation', 'hooke-law', 'wave-speed', 'wave-interference', 'thin-lens', 'gas-law', 'lorentz-force', 'electromagnetic-induction', 'archimedes'];
const FLAT = ['simulation/electric-field', 'simulation/electric-circuits', 'lab/ohms-law'];

(async () => {
  if (!base) { const { createServer } = await import('vite'); server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 5188 } }); await server.listen(); base = server.resolvedUrls.local[0].replace(/\/$/, ''); }
  const args = ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])];
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args }).catch(() => chromium.launch({ headless: true, args }));
  async function open(route, { width = 1440, height = 900, init, quiet = false, flat = false, ...rest } = {}) {
    const context = await browser.newContext({ viewport: { width, height }, locale: 'vi-VN', hasTouch: width < 800, isMobile: width < 800, ...rest });
    if (init) await context.addInitScript(init);
    const page = await context.newPage();
    if (!quiet) { page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/X4122|GPU stall/.test(m.text())) errors.push(`${route}: ${m.text().slice(0, 240)}`); }); page.on('pageerror', e => errors.push(`${route}: ${e.stack.slice(0, 300)}`)); }
    await page.goto(`${base}/#/${route}`);
    if (!flat) await ready(page);
    const read = () => page.evaluate(() => { const b = [...document.querySelectorAll('.s3')].find(n => n.getClientRects().length).bench3d, s = b.source.read(); return JSON.parse(JSON.stringify({ p: s.p, t: s.t, m: s.m, playing: s.playing, rate: s.rate, extra: { ...s.extra, set: 0, model: 0 }, rows: b.stage.readings(), handles: b.stage.handles().map(h => ({ id: h.id, cue: h.cue, at: b.stage.screen(h.at), step: !!h.step })) })); });
    return { page, context, read, close: () => context.close() };
  }
  const ready = page => page.waitForFunction(() => [...document.querySelectorAll('.s3')].some(n => n.getClientRects().length && n.bench3d?.stage && n.querySelector('.s3-canvas').dataset.note === ''), null, { timeout: 30000 });
  const centre = page => page.evaluate(() => { const c = [...document.querySelectorAll('.s3-canvas')].find(n => n.offsetParent); c.scrollIntoView({ block: 'center', behavior: 'instant' }); });
  const canvas = page => page.locator('.s3-canvas canvas').filter({ visible: true }).first();
  const button = (page, name) => page.locator(`.s3 [data-s3="${name}"]`).filter({ visible: true }).first();
  const state = s => JSON.stringify([s.p, s.extra, s.rows]);

  async function check(name, run) { const from = Date.now(); try { await run(); console.log(`PASS ${name} (${Date.now() - from} ms)`); } catch (error) { failures.push(name); console.log(`FAIL ${name}: ${String(error.message).split('\n').slice(0, 3).join(' | ')}`); } }

  const scene = route => check(route, async () => {
    const { page, read, close } = await open(route);
    try {
      await centre(page); await page.waitForTimeout(350);
      let s = await read(); if (s.playing) { await button(page, 'play').click(); await page.waitForTimeout(150); s = await read(); }
      assert.ok(await page.locator('.s3-first').filter({ visible: true }).count(), 'không có gợi ý thử trước'); assert.ok(s.rows.length >= 3, 'thiếu số đo');
      for (const [label, value] of s.rows) assert.ok(!/NaN|undefined|null|Infinity/.test(`${label}${value}`), `số đo hỏng: ${label} = ${value}`);
      const cue = s.handles.find(h => h.cue) || s.handles[0], box = await canvas(page).boundingBox(); assert.ok(cue, 'không có điểm kéo');
      assert.ok(cue.at[0] > 0 && cue.at[0] < box.width && cue.at[1] > 0 && cue.at[1] < box.height, `điểm kéo ngoài khung: ${cue.at}`);
      // A hand that pulls the handle with the mouse changes the experiment itself.
      const before = state(s), x = box.x + cue.at[0], y = box.y + cue.at[1]; let moved = false;
      for (const [dx, dy] of [[60, -40], [-60, 40]]) { const now = (await read()).handles.find(h => h.id === cue.id)?.at || cue.at, X = box.x + now[0], Y = box.y + now[1]; await page.mouse.move(X, Y); await page.mouse.down(); for (let i = 1; i <= 5; i++) await page.mouse.move(X + dx * i / 5, Y + dy * i / 5); await page.waitForTimeout(60); moved ||= state(await read()) !== before; await page.mouse.up(); if (moved) break; }
      assert.ok(moved, `kéo "${cue.id}" ở ${Math.round(x)},${Math.round(y)} không đổi gì`);
      if (s.handles.some(h => h.step)) { await canvas(page).focus(); await page.waitForTimeout(120); const a = state(await read()); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(80); const b = state(await read()); await page.keyboard.press('ArrowRight'); assert.ok(a !== b || state(await read()) !== a, 'phím mũi tên không đổi gì'); }
      if (await button(page, 'play').count()) {
        if (!route.includes('hooke')) { await button(page, 'rewind').click(); await page.waitForTimeout(60); }
        if (!(await read()).playing) await button(page, 'play').click();
        const from = (await read()).t; await page.waitForTimeout(450); s = await read(); assert.ok(s.t > from, `thời gian đứng yên: ${from} → ${s.t}`);
      }
      const oracle = route.startsWith('simulation/') && ORACLE[route.split('/')[1]]; if (oracle) oracle(await read());
      await page.screenshot({ path: path.join(out, `${route.replace('/', '-')}.png`) });
    } finally { await close(); }
  });
  const queue = [...SIMS.map(x => `simulation/${x}`), ...LABS.map(x => `lab/${x}`)];
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await scene(queue.shift()); }));

  const rest = [
    ['ba trang giữ hình 2D vẫn có gợi ý thử trước', async () => { for (const route of FLAT) { const { page, close } = await open(route, { flat: true }); await page.waitForSelector('.s3-first', { timeout: 15000 }); assert.equal(await page.locator('.s3-canvas canvas').count(), 0); await close(); } }],
    ['chuyển qua lại giữa bàn 3D và sơ đồ, nhớ lựa chọn', async () => {
      const { page, close } = await open('simulation/newton'); await page.click('[data-s3-mode="flat"]'); await page.waitForTimeout(200);
      assert.equal(await page.locator('.s3-canvas canvas').count(), 0); assert.equal(await page.locator('.s3-flat').count(), 0); await page.reload(); await page.waitForSelector('.s3-switch'); await page.waitForTimeout(500);
      assert.equal(await page.locator('.s3-canvas canvas').count(), 0); await page.click('[data-s3-mode="3d"]'); await ready(page); await close();
    }],
    ['toàn cảnh: thanh trượt, Escape', async () => {
      const { page, read, close } = await open('simulation/newton'); await centre(page); await button(page, 'full').click(); await page.waitForSelector('.s3.is-full'); await page.waitForTimeout(400);
      const box = await canvas(page).boundingBox(); assert.ok(box.width > 1380 && box.height > 500, JSON.stringify(box)); await page.locator('[data-s3-knob="mass"]').fill('8'); assert.equal((await read()).p.mass, 8);
      await page.screenshot({ path: path.join(out, 'full.png') }); await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.querySelector('.s3.is-full')); await close();
    }],
    ['máy không có WebGL dùng sơ đồ', async () => {
      const { page, close } = await open('simulation/newton', { flat: true, init: () => { const own = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...a) { return /webgl/.test(type) ? null : own.call(this, type, ...a); }; } });
      await page.waitForSelector('.s3-first'); await page.waitForTimeout(400); assert.equal(await page.locator('.s3-switch').isVisible(), false); assert.ok(await page.locator('.physics-stage').isVisible()); assert.equal(await page.locator('.s3-flat').count(), 0); await close();
    }],
    ['nút Chậm: đồng hồ mô hình chạy chậm, quỹ đạo không đổi', async () => {
      for (const route of ['simulation/momentum-collision', 'lab/wave-speed']) { const { page, read, close } = await open(route); await centre(page); const first = (await read()).rate; await button(page, 'slow').click(); await page.waitForTimeout(150); const s = await read(); assert.ok(s.rate < first, `${route}: ${first} → ${s.rate}`); if (route.startsWith('sim')) { if (!s.playing) await button(page, 'play').click(); await page.waitForTimeout(600); ORACLE['momentum-collision'](await read()); } await button(page, 'slow').click(); await page.waitForTimeout(100); assert.equal((await read()).rate, first); await close(); }
    }],
    ['mất rồi khôi phục ngữ cảnh WebGL', async () => {
      const { page, close } = await open('simulation/spring-oscillation', { quiet: true }); await centre(page);
      await page.evaluate(() => { const gl = document.querySelector('.s3').bench3d.stage.room.renderer.getContext(); window.ext = gl.getExtension('WEBGL_lose_context'); window.ext.loseContext(); });
      await page.waitForFunction(() => document.querySelector('.s3-canvas').dataset.note !== ''); await page.evaluate(() => window.ext.restoreContext()); await page.waitForFunction(() => document.querySelector('.s3-canvas').dataset.note === ''); await close();
    }],
    ['rời trang trả lại bộ nhớ đồ họa', async () => {
      const { page, close } = await open('simulation/newton'); await page.evaluate(() => { window.held = []; });
      for (const id of ['lens', 'ideal-gas', 'momentum-collision', 'simple-pendulum', 'magnetic-field', 'newton']) { await page.evaluate(() => window.held.push(document.querySelector('.s3').bench3d.stage.room.renderer)); await page.evaluate(x => { location.hash = `#/simulation/${x}`; }, id); await page.waitForFunction(x => document.querySelector('.s3')?.dataset.stage === `simulation/${x}`, id); await ready(page); }
      const left = await page.evaluate(() => window.held.map(r => [r.info.memory.geometries, r.info.memory.textures])); assert.ok(left.every(([a, b]) => a === 0 && b === 0), JSON.stringify(left)); assert.equal(await page.locator('.s3-canvas canvas').count(), 1); await close();
    }],
    ['cảnh đứng yên thì không vẽ thêm', async () => {
      const { page, read, close } = await open('simulation/newton'); await centre(page); if ((await read()).playing) await button(page, 'play').click(); await page.waitForTimeout(1200);
      const frames = () => page.evaluate(() => document.querySelector('.s3').bench3d.stage.room.renderer.info.render.frame); const a = await frames(); await page.waitForTimeout(600); const b = await frames(); assert.ok(b - a <= 2, `${b - a} khung hình khi đứng yên`); await close();
    }],
    ['giảm chuyển động: không tự chạy', async () => { const { page, read, close } = await open('lab/wave-interference', { reducedMotion: 'reduce' }); await page.waitForTimeout(300); assert.equal((await read()).playing, false); await close(); }],
    ...[[320, 640], [390, 844], [768, 1024], [1920, 1080]].map(([width, height]) => [`khổ ${width} × ${height} không tràn ngang`, async () => {
      for (const route of ['simulation/momentum-collision', 'lab/wave-speed', 'lab/hooke-law']) { const { page, close } = await open(route, { width, height }); const wide = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth, ...[...document.querySelectorAll('.s3 button')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect()).filter(r => r.right > innerWidth + 1 || r.height < (innerWidth < 700 ? 43.5 : 30)).map(r => Math.round(r.height))]); assert.ok(wide[0] <= wide[1] && wide.length === 2, `${route} ${wide}`); await centre(page); await page.screenshot({ path: path.join(out, `${width}-${route.replace('/', '-')}.png`) }); await close(); }
    }])
  ];
  await Promise.all(Array.from({ length: 3 }, async () => { while (rest.length) { const [name, run] = rest.shift(); await check(name, run); } }));

  if (errors.length) { failures.push('console'); console.log('FAIL console:', [...new Set(errors)].slice(0, 8).join('\n')); }
  await browser.close(); await server?.close();
  console.log(failures.length ? `FAIL ${failures.length}: ${failures.join(', ')}` : 'PASS 3D benches'); process.exit(failures.length ? 1 : 0);
})().catch(error => { console.error(error); process.exit(1); });
