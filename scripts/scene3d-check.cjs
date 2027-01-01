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

/** Runs in the page before anything else: notes every word drawn on a canvas, and finds where a spot of a canvas lies in the scene.
 * The drawing code and its formulas are not consulted: only the pixels, the mesh, its texture coordinates and the camera. */
const INK = () => {
  const words = new WeakMap(), P = CanvasRenderingContext2D.prototype, text = P.fillText, clear = P.fillRect;
  P.fillText = function (t, x, y, ...rest) { const m = this.getTransform(), at = (a, b) => [m.a * a + m.c * b + m.e, m.b * a + m.d * b + m.f], list = words.get(this.canvas) || []; list.push({ text: String(t), at: at(x, y), right: at(x + 12, y), up: at(x, y - 12) }); words.set(this.canvas, list); return text.call(this, t, x, y, ...rest); };
  P.fillRect = function (x, y, w, h) { if (w >= this.canvas.width && h >= this.canvas.height) words.delete(this.canvas); return clear.call(this, x, y, w, h); };
  window.qa = {
    get stage() { return [...document.querySelectorAll('.s3')].find(n => n.getClientRects().length).bench3d.stage; },
    sheets() { const found = []; this.stage.room.scene.updateMatrixWorld(true); this.stage.room.scene.traverse(o => { const map = o.isMesh && o.material?.map; if (map?.image instanceof HTMLCanvasElement && o.visible) found.push({ mesh: o, map, words: words.get(map.image) || [] }); }); return found; },
    place({ mesh, map }, [px, py]) {
      const g = mesh.geometry, uv = g.attributes.uv, pos = g.attributes.position, n = g.index ? g.index.count : pos.count, id = i => g.index ? g.index.getX(i) : i, u = px / map.image.width, v = map.flipY ? 1 - py / map.image.height : py / map.image.height;
      for (let i = 0; i < n; i += 3) {
        const q = [id(i), id(i + 1), id(i + 2)], [a, b, c] = q.map(j => [uv.getX(j), uv.getY(j)]), det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(det) < 1e-9) continue;
        const s = ((u - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (v - a[1])) / det, t = ((b[0] - a[0]) * (v - a[1]) - (u - a[0]) * (b[1] - a[1])) / det; if (s < -1e-4 || t < -1e-4 || s + t > 1.0001) continue;
        const w = [1 - s - t, s, t], p = mesh.position.clone().set(0, 0, 0); q.forEach((j, k) => { p.x += w[k] * pos.getX(j); p.y += w[k] * pos.getY(j); p.z += w[k] * pos.getZ(j); }); return mesh.localToWorld(p).toArray();
      }
      return null;
    },
    see(p) { return this.stage.screen(p); }
  };
};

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

  const crowded = () => {
    const box = [...document.querySelectorAll('.s3')].find(n => n.getClientRects().length), pane = box.querySelector('.s3-canvas').getBoundingClientRect(), bad = [], seen = n => n.getClientRects().length && getComputedStyle(n).visibility !== 'hidden' && n.textContent.trim();
    const all = [...box.querySelectorAll('.field-label, .field-ring > b, .s3-read, .s3-picks button')].filter(seen).map(n => ({ name: n.textContent.trim().slice(0, 30), label: n.matches('.field-label, b'), r: n.getBoundingClientRect() })).filter(n => n.r.top < pane.bottom);
    all.forEach((a, i) => { if (a.label && (a.r.left < pane.left - 2 || a.r.right > pane.right + 2 || a.r.top < pane.top - 2 || a.r.bottom > pane.bottom + 2)) bad.push(`ngoài khung: ${a.name}`); for (const b of all.slice(i + 1)) if ((a.label || b.label) && Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 3 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 4) bad.push(`${a.name} × ${b.name}`); });
    return bad;
  };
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
      // In every view, at rest and under way, labels keep clear of each other, of the readings and of the buttons, and stay inside the picture.
      if ((await read()).playing) await button(page, 'play').click();
      for (const view of await page.evaluate(() => [...document.querySelectorAll('.s3')].find(n => n.getClientRects().length).bench3d.stage.views.map(v => v[0]))) { await page.locator(`.s3 [data-s3-view="${view}"]`).filter({ visible: true }).first().click(); await page.waitForTimeout(700); const bad = await page.evaluate(crowded); assert.deepEqual(bad, [], `góc nhìn ${view}: nhãn đè nhau`); }
      const oracle = route.startsWith('simulation/') && ORACLE[route.split('/')[1]]; if (oracle) oracle(await read());
      await page.screenshot({ path: path.join(out, `${route.replace('/', '-')}.png`) });
    } finally { await close(); }
  });
  const only = process.argv[2] && new RegExp(process.argv[2]);
  const queue = [...SIMS.map(x => `simulation/${x}`), ...LABS.map(x => `lab/${x}`)];
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) { const next = queue.shift(); if (!only || only.test(next)) await scene(next); } }));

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
    ...['light', 'dark'].map(theme => [`áp kế (${theme}): chữ đúng chiều, số tăng theo chiều kim, kim chỉ đúng áp suất`, async () => {
      const { page, close } = await open('simulation/ideal-gas', { init: `localStorage.setItem('physicslab.theme','${theme}');(${INK})()` });
      const seen = [];
      for (const [volume, temperature] of [[0.02, 300], [0.012, 300], [0.04, 300], [0.1, 300], [0.02, 600]]) {
        await page.evaluate(([v, T]) => { const s = qa.stage && [...document.querySelectorAll('.s3')].find(n => n.getClientRects().length).bench3d.source; s.set('temperature', T); s.set('initialTemperature', T); s.set('finalVolume', v); s.seek(1, 1); }, [volume, temperature]); await page.waitForTimeout(250);
        const r = await page.evaluate(() => {
          const stage = qa.stage, s = [...document.querySelectorAll('.s3')].find(n => n.getClientRects().length).bench3d.source.read(), sheet = qa.sheets().find(x => x.mesh.name === 'dial_face'), hand = stage.room.scene.getObjectByName('dial_hand'), hub = hand.getWorldPosition(hand.position.clone()).toArray();
          // Angles as a person in front of the gauge (looking along +y, x to the right, z up) reads them: clockwise from straight up.
          const turn = p => Math.atan2(p[0] - hub[0], p[2] - hub[2]) * 180 / Math.PI, far = hand.position.clone(); const ends = [];
          hand.traverse(o => { const g = o.geometry?.attributes.position; if (g) for (let i = 0; i < g.count; i++) { const p = o.localToWorld(far.clone().set(g.getX(i), g.getY(i), g.getZ(i))).toArray(), d = Math.hypot(p[0] - hub[0], p[2] - hub[2]); ends.push([d, p]); } });
          const reach = Math.max(...ends.map(e => e[0])), point = ends.filter(e => e[0] > reach - 0.01).map(e => e[1]), tip = [0, 1, 2].map(j => point.reduce((sum, q) => sum + q[j], 0) / point.length);   // the middle of the blunt end
          return { shown: stage.readings()[0], true: s.m.pressure / 1000, needle: turn(tip), words: sheet.words.map(w => { const at = qa.place(sheet, w.at), right = qa.place(sheet, w.right), up = qa.place(sheet, w.up); return { text: w.text, angle: turn(at), right: right[0] - at[0], up: up[2] - at[2] }; }) };
        });
        assert.ok(r.words.some(w => w.text === 'kPa'), 'mặt áp kế thiếu đơn vị'); assert.ok(r.words.every(w => w.right > 0 && w.up > 0), 'chữ trên áp kế bị lật hoặc lộn ngược');
        const marks = r.words.filter(w => /^\d/.test(w.text)).map(w => ({ value: Number(w.text.replace(/\u00a0/g, '').replace(',', '.')), angle: w.angle })).sort((a, b) => a.value - b.value);
        assert.ok(marks.length >= 5 && marks.every((m, i) => !i || m.angle > marks[i - 1].angle), `số trên mặt không tăng theo chiều kim đồng hồ: ${JSON.stringify(marks)}`);
        const first = marks[0], last = marks.at(-1), pointed = first.value + (r.needle - first.angle) / (last.angle - first.angle) * (last.value - first.value);
        assert.ok(r.true <= last.value, `áp suất ${r.true} vượt thang ${last.value}`); near(pointed, r.true, 0.02, 'kim áp kế so với áp suất'); near(Number(r.shown[1].replace(/\u00a0/g, '').replace(',', '.')), r.true, 0.01, 'số hiển thị so với áp suất'); assert.equal(r.shown[2], 'kPa'); seen.push(r.true);
      }
      assert.ok(new Set(seen.map(Math.round)).size >= 4, `áp suất không đổi: ${seen}`); await close();
    }]),
    ['thấu kính: ảnh trên màn đúng chiều, đúng cỡ, đúng chỗ; ảnh ảo không lên màn', async () => {
      const { page, close } = await open('simulation/lens', { init: INK });
      const look = (f, d, h, sd) => page.evaluate(([f, d, h, sd]) => { const s = [...document.querySelectorAll('.s3')].find(n => n.getClientRects().length).bench3d.source; s.set('focalLength', f); s.set('objectDistance', d); s.set('objectHeight', h); s.set('screenDistance', sd); }, [f, d, h, sd]).then(() => page.waitForTimeout(250)).then(() => page.evaluate(() => {
        const stage = qa.stage, sheet = qa.sheets().find(x => x.mesh.name === 'screen_panel'), image = sheet.map.image, n = image.width, copy = Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d', { willReadFrequently: true }), data = (copy.drawImage(image, 0, 0), copy.getImageData(0, 0, n, n).data), spot = [];
        const back = [data[0], data[1], data[2]]; for (let y = 2; y < n; y += 6) for (let x = 2; x < n; x += 6) { const i = (y * n + x) * 4; if (Math.abs(data[i + 2] - back[2]) > 70) spot.push(qa.place(sheet, [x, y])); }
        let edge = 0; for (let y = 2; y < n; y += 6) for (let x = 2; x < n - 8; x += 3) edge = Math.max(edge, Math.abs(data[(y * n + x) * 4 + 2] - data[(y * n + x + 6) * 4 + 2]));   // the steepest step from light to dark
        // The glowing letter and, when it stands in the air, its image: the two groups of three bars.
        const letters = []; stage.room.scene.traverse(o => { if (o.isGroup && o.children.length === 3 && o.children.every(c => c.geometry?.type === 'BoxGeometry')) { const pts = []; for (const c of o.children) { c.geometry.computeBoundingBox(); const b = c.geometry.boundingBox; for (let i = 0; i <= 14; i++) for (let j = 0; j <= 30; j++) pts.push(c.localToWorld(b.min.clone().set(0, b.min.y + (b.max.y - b.min.y) * i / 14, b.min.z + (b.max.z - b.min.z) * j / 30)).toArray()); } letters.push({ shown: o.visible, x: o.getWorldPosition(o.position.clone()).x, pts }); } });
        const s = [...document.querySelectorAll('.s3')].find(q => q.getClientRects().length).bench3d.source.read(), focus = stage.handles().find(q => q.id === 'focus').at, ring = stage.handles().find(q => q.id === 'object').at;
        return { spot, edge, letters, m: s.m, k: stage.readings().find(r => /phóng/.test(r[0]))[1], focus, ring, sd: s.extra.screenDistance, screenX: sheet.mesh.getWorldPosition(sheet.mesh.position.clone()).x };
      }));
      const box = (pts, j) => [Math.min(...pts.map(p => p[j])), Math.max(...pts.map(p => p[j]))], axis = r => r.focus[2], number = t => Number(t.replace('−', '-').replace(/\u00a0/g, '').replace(',', '.'));
      let crisp = 0;
      for (const [f, d] of [[0.1, 0.3], [0.1, 0.2], [0.12, 0.4], [0.1, 0.19]]) {
        const sharp = f * d / (d - f), k = -f / (d - f), r = await look(f, d, 0.05, sharp), object = r.letters.reduce((a, b) => a.x < b.x ? a : b); assert.ok(r.spot.length > 12, `không có ảnh trên màn ở d = ${d}`); near(number(r.k), k, 0.02, 'số phóng đại k có dấu');
        // Every lit spot of the sheet, turned back by 1/k about the axis, must fall on the letter; and the letter's own size must come back.
        const grid = new Set(object.pts.map(p => `${Math.round(p[1] / 0.06)},${Math.round((p[2] - axis(r)) / 0.06)}`)), hits = (a, b) => r.spot.filter(p => { const y = p[1] / (k * a), z = (p[2] - axis(r)) / (k * b); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (grid.has(`${Math.round(y / 0.06) + i},${Math.round(z / 0.06) + j}`)) return true; return false; }).length / r.spot.length;
        crisp = Math.max(crisp, r.edge); const right = hits(1, 1); assert.ok(right > 0.9, `ảnh trên màn không phải vật nhân k (khớp ${right.toFixed(2)}) ở d = ${d}`); assert.ok(right > hits(1, -1) + 0.2 && right > hits(-1, 1) + 0.05, 'ảnh trên màn bị lật');
        const a = box(r.spot, 2), b = box(object.pts, 2); near(a[1] - a[0], Math.abs(k) * (b[1] - b[0]), 0.12, 'chiều cao ảnh trên màn');
        // Distances on the rail keep one scale: lens to screen over lens to object is d′/d.
        const lensX = (r.focus[0] * d + r.ring[0] * f) / (d + f); near((r.screenX - lensX) / (lensX - object.x), sharp / d, 0.01, 'vị trí màn theo d′/d');
      }
      // Out of focus the letter dissolves; a virtual image stands upright on the side of the object and never reaches the sheet.
      const v = await look(0.1, 0.05, 0.05, 0.3), [o, i] = v.letters.sort((a, b) => b.x - a.x); near(number(v.k), 2, 0.02, 'k của ảnh ảo'); assert.ok(i.shown && i.x < o.x, 'ảnh ảo phải cùng phía với vật'); assert.ok(box(i.pts, 2)[1] > axis(v) && Math.abs(box(i.pts, 2)[0] - axis(v)) < 0.02, 'ảnh ảo phải cùng chiều'); near(box(i.pts, 2)[1] - axis(v), 2 * (box(o.pts, 2)[1] - axis(v)), 0.02, 'chiều cao ảnh ảo'); assert.ok(v.edge < 0.2 * crisp, `ảnh ảo không được hiện nét trên màn (${v.edge} so với ${crisp})`);
      const at = await look(0.1, 0.1, 0.05, 0.3); assert.ok(at.m.imageDistance === null || !Number.isFinite(at.m.imageDistance), 'vật tại F: ảnh ở vô cực'); assert.ok(!/NaN|Infinity/.test(at.k), at.k); assert.equal(at.letters.filter(q => q.shown).length, 1, 'vật tại F không có ảnh trong khung'); await close();
    }],
    ['mọi chữ trên dụng cụ đọc xuôi, không bị soi gương', async () => {
      for (const route of ['simulation/newton', 'simulation/inclined-plane', 'simulation/projectile-motion', 'simulation/wave-on-string', 'simulation/lens', 'simulation/ideal-gas', 'lab/hooke-law', 'lab/archimedes', 'lab/electromagnetic-induction']) {
        const { page, close } = await open(route, { init: INK }); await page.waitForTimeout(250);
        const r = await page.evaluate(() => { const bad = []; let count = 0; for (const sheet of qa.sheets()) for (const w of sheet.words) { const p = [w.at, w.right, w.up].map(q => qa.place(sheet, q)); if (p.includes(null)) continue; const [o, a, b] = p.map(q => qa.see(q)); count++; if ((a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]) >= 0 || b[1] > o[1]) bad.push(w.text); } return { count, bad }; });
        assert.ok(r.count > 0, `${route}: không tìm thấy chữ nào`); assert.deepEqual(r.bad, [], `${route}: chữ bị lật`); await close();
      }
    }],
    ['giảm chuyển động: không tự chạy', async () => { const { page, read, close } = await open('lab/wave-interference', { reducedMotion: 'reduce' }); await page.waitForTimeout(300); assert.equal((await read()).playing, false); await close(); }],
    ...[[320, 640], [390, 844], [768, 1024], [1920, 1080]].map(([width, height]) => [`khổ ${width} × ${height} không tràn ngang`, async () => {
      for (const route of ['simulation/momentum-collision', 'lab/wave-speed', 'lab/hooke-law']) { const { page, close } = await open(route, { width, height }); const wide = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth, ...[...document.querySelectorAll('.s3 button')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect()).filter(r => r.right > innerWidth + 1 || r.height < (innerWidth < 700 ? 43.5 : 30)).map(r => Math.round(r.height))]); assert.ok(wide[0] <= wide[1] && wide.length === 2, `${route} ${wide}`); await centre(page); await page.screenshot({ path: path.join(out, `${width}-${route.replace('/', '-')}.png`) }); await close(); }
    }])
  ];
  await Promise.all(Array.from({ length: 3 }, async () => { while (rest.length) { const [name, run] = rest.shift(); if (!only || only.test(name)) await check(name, run); } }));

  if (errors.length) { failures.push('console'); console.log('FAIL console:', [...new Set(errors)].slice(0, 8).join('\n')); }
  await browser.close(); await server?.close();
  console.log(failures.length ? `FAIL ${failures.length}: ${failures.join(', ')}` : 'PASS 3D benches'); process.exit(failures.length ? 1 : 0);
})().catch(error => { console.error(error); process.exit(1); });
