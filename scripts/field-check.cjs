// Browser checks of PhysicsLab Field: real pointer, keyboard, context loss, route changes, fallback, layouts.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const out = process.env.PHYSICSLAB_QA_OUTPUT_DIR ? path.resolve(process.env.PHYSICSLAB_QA_OUTPUT_DIR) : path.resolve('work', `field-qa-${Date.now()}`);
fs.mkdirSync(out, { recursive: true });
let base = process.env.PHYSICSLAB_TEST_URL, server = null;
const errors = [];
const near = (a, b, tolerance, text) => assert.ok(Math.abs(a - b) <= tolerance * Math.abs(b), `${text}: ${a} so với ${b}`);

(async () => {
  if (!base) { const { createServer } = await import('vite'); server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 5189 } }); await server.listen(); base = server.resolvedUrls.local[0].replace(/\/$/, ''); }
  const args = ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])];
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args }).catch(() => chromium.launch({ headless: true, args }));

  async function open(route, { width = 1440, height = 900, init, quiet = false, ...rest } = {}) {
    const context = await browser.newContext({ viewport: { width, height }, locale: 'vi-VN', hasTouch: width < 800, isMobile: width < 800, acceptDownloads: true, ...rest });
    if (init) await context.addInitScript(init);
    const page = await context.newPage();
    if (!quiet) { page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/X4122|GPU stall/.test(m.text())) errors.push(`${route}: ${m.text().slice(0, 240)}`); }); page.on('pageerror', e => errors.push(`${route}: ${e.stack.slice(0, 300)}`)); }
    await page.goto(`${base}/#/field/${route}${route.includes('?') ? '&' : '?'}debug`);
    if (!quiet) await page.waitForSelector('.fieldlab.is-ready', { timeout: 30000 });
    const lab = fn => page.evaluate(`(({ lab, stage }) => (${fn})({ lab, stage, state: lab.state }))(document.querySelector('.field-stage').fieldStage)`);
    const settle = () => page.waitForTimeout(800);
    const at = async point => { const [x, y] = await lab(`({ stage }) => stage.screen(${point})`), box = await page.locator('.field-stage canvas').boundingBox(); return [box.x + x, box.y + y]; };
    const drag = async (from, dx, dy) => { await page.mouse.move(...from); await page.mouse.down(); for (let i = 1; i <= 6; i++) await page.mouse.move(from[0] + dx * i / 6, from[1] + dy * i / 6); await page.mouse.up(); };
    return { page, lab, settle, at, drag, close: () => context.close() };
  }

  const checks = {
    async 'mọi hiện tượng dựng được'() {
      const t = await open('single'), ids = Object.keys((await import('../src/field/presets.js')).PRESETS);
      assert.equal(ids.length, 17);
      for (const id of ids) {
        await t.lab(`({ lab }) => { lab.open('${id}'); if (lab.state.chamber === 'particle') lab.launch(); }`); await t.page.waitForTimeout(350);
        const r = await t.lab('({ stage, lab }) => ({ triangles: stage.room.renderer.info.render.triangles, bad: JSON.stringify(lab.readings()).includes("NaN"), labels: [...document.querySelectorAll(".field-label:not([hidden])")].length })');
        assert.ok(r.triangles > 15000, `${id}: cảnh trống`); assert.ok(!r.bad, `${id}: NaN`); assert.ok(r.labels > 0, `${id}: không có nhãn`);
        assert.equal(await t.page.evaluate(() => location.hash.split('?')[0]), `#/field/${id}`);
      }
      await t.close();
    },
    async 'kéo đầu dò, điện tích, nền và cuộn chuột'() {
      const t = await open('dipole'); await t.settle();
      const probe = await t.lab('({ state }) => state.probes.electric'), E = await t.lab('({ lab }) => lab.readings().size');
      await t.drag(await t.at(JSON.stringify(probe)), 70, -50);
      const moved = await t.lab('({ state }) => state.probes.electric'), E2 = await t.lab('({ lab }) => lab.readings().size');
      assert.ok(moved[0] > probe[0] + 0.01 && moved[2] > probe[2] + 0.005, `đầu dò không đi theo chuột: ${probe} → ${moved}`); assert.equal(moved[1], probe[1], 'kéo phải nằm trong mặt đo'); assert.notEqual(E, E2);
      const [x, y] = await t.at(JSON.stringify(moved)), from = await t.at(JSON.stringify(probe)); assert.ok(Math.hypot(x - from[0] - 70, y - from[1] + 50) < 4, 'đầu dò phải nằm dưới con trỏ');
      const charge = await t.lab('({ state }) => state.charges[0].p'); await t.drag(await t.at(JSON.stringify(charge)), -50, 20);
      assert.ok((await t.lab('({ state }) => state.charges[0].p'))[0] < charge[0] - 0.005, 'điện tích không di chuyển');
      const camera = '({ stage }) => stage.room.camera.position.toArray()', before = await t.lab(camera), state = JSON.stringify(await t.lab('({ state }) => [state.charges, state.probes]')), box = await t.page.locator('.field-stage canvas').boundingBox();
      await t.drag([box.x + 60, box.y + 260], 120, 30); await t.settle(); const turned = await t.lab(camera); assert.ok(Math.hypot(...turned.map((v, i) => v - before[i])) > 1, 'kéo nền phải xoay camera');
      assert.equal(JSON.stringify(await t.lab('({ state }) => [state.charges, state.probes]')), state, 'xoay camera không được đổi thí nghiệm');
      await t.page.mouse.move(box.x + 300, box.y + 300); await t.page.mouse.wheel(0, -400); await t.settle(); assert.ok(Math.hypot(...await t.lab(camera)) < Math.hypot(...turned), 'cuộn chuột phải phóng to');
      for (const view of ['top', 'slice', 'probe', 'home']) { await t.page.click(`[data-view=${view}]`); await t.page.waitForTimeout(900); const p = await t.lab(camera); if (view === 'top') assert.ok(p[2] > 9); if (view === 'slice') assert.ok(Math.abs(p[2]) < 2 && p[1] < -8); if (view === 'probe') assert.ok(Math.hypot(...p) < 8); assert.equal(await t.page.getAttribute(`[data-view=${view}]`, 'aria-pressed'), 'true'); if (view === 'home') assert.ok(Math.hypot(...p.map((v, i) => v - before[i])) < 0.1); }
      await t.close();
    },
    async 'bàn phím và nút chỉnh độ sâu'() {
      const t = await open('magnet'); await t.settle(); const read = () => t.lab('({ state }) => [...state.probes.magnetic]'), a = await read();
      await t.page.focus('.field-stage canvas'); await t.page.keyboard.press('ArrowRight'); await t.page.keyboard.press('ArrowUp'); await t.page.keyboard.press('PageUp');
      const b = await read(); b.forEach((x, i) => near(x - a[i], 0.01, 0.01, `trục ${i}`));
      const lift = await t.page.locator('.field-lift').boundingBox(); assert.ok(lift, 'vật đang chọn phải có nút độ sâu'); await t.drag([lift.x + lift.width / 2, lift.y + lift.height / 2], 0, -60); assert.ok((await read())[1] > b[1] + 0.02, 'nút độ sâu không có tác dụng');
      await t.close();
    },
    async 'phóng, dừng, từng bước, bán kính đo khớp công thức'() {
      const t = await open('circle'); await t.settle(); const read = () => t.lab('({ lab }) => { const r = lab.readings(); return { t: r.t, K: r.K, radius: r.orbit?.radius, period: r.orbit?.period, formula: r.prediction }; }');
      await t.page.click('[data-do=step]'); const one = await read(); assert.ok(one.t > 0); await t.page.waitForTimeout(300); assert.equal((await read()).t, one.t, 'từng bước phải đứng yên');
      await t.page.click('[data-do=play]'); await t.page.waitForTimeout(6200); await t.page.click('[data-do=play]'); const r = await read();
      near(r.radius, 1.67262e-27 * 2e5 / (1.60218e-19 * 0.055), 0.003, 'bán kính'); near(r.period, 2 * Math.PI * 1.67262e-27 / (1.60218e-19 * 0.055), 0.003, 'chu kì'); near(r.K, one.K, 1e-9, 'động năng');
      await t.page.waitForTimeout(300); assert.equal((await read()).t, r.t, 'dừng phải đứng yên');
      await t.page.click('[data-do=rewind]'); assert.equal((await read()).t, 0); await t.page.keyboard.press('Tab');
      // A frame is drawn only when something changed.
      await t.page.waitForTimeout(1500); const frames = '({ stage }) => stage.room.stats.frames', n = await t.lab(frames); await t.page.waitForTimeout(700); assert.ok(await t.lab(frames) - n < 3, 'cảnh đứng yên vẫn vẽ liên tục');
      await t.close();
    },
    async 'kéo mũi tên B, mũi tên v₀ và bộ phóng'() {
      const t = await open('circle'); await t.settle(); const handle = async id => t.at(JSON.stringify(await t.lab(`({ stage }) => stage.handles().find(h => h.id === '${id}').at`))), beam = () => t.lab('({ state }) => ({ ...state.beam })');
      const a = await beam(); await t.drag(await handle('v0'), 30, 60); const b = await beam(); assert.ok(a.az !== b.az || a.el !== b.el, 'v₀ không quay'); assert.equal(a.speed, b.speed);
      await t.drag(await handle('B'), 90, 0); const c = await beam(); assert.ok(c.baz !== b.baz, 'B không quay'); assert.equal(c.B, b.B);
      await t.drag(await handle('launcher'), 20, 20); const d = await beam(); assert.notDeepEqual(d.r0, c.r0, 'bộ phóng không di chuyển');
      await t.close();
    },
    async 'đổi dấu điện tích giữ lại đường trước để so sánh'() {
      const t = await open('circle'); await t.page.click('[data-do=play]'); await t.page.waitForTimeout(2200); await t.page.getByRole('button', { name: 'H−' }).or(t.page.getByRole('button', { name: 'H⁻' })).first().click();
      const r = await t.lab('({ lab, state }) => ({ kept: state.kept?.samples.length, q: lab.flight.setup.q, t: lab.readings().t })'); assert.ok(r.kept > 60, 'không giữ đường trước'); assert.ok(r.q < 0); assert.ok(r.t < 1e-7, 'hạt phải được phóng lại từ đầu'); await t.close();
    },
    async 'ba chế độ dùng chung một trạng thái'() {
      const t = await open('helix'); await t.lab("({ lab }) => lab.change('beam', { B: 0.08 })");
      await t.page.click('.flab-head [data-mode=investigate]'); assert.ok(await t.page.locator('.field-graph canvas').isVisible()); await t.page.click('[data-do=play]'); await t.page.waitForTimeout(900);
      await t.page.click('[data-run=record]'); await t.page.click('[data-run=record]'); assert.equal(await t.page.locator('.field-log li').count(), 2);
      const [file] = await Promise.all([t.page.waitForEvent('download'), t.page.click('[data-run=csv]')]), csv = fs.readFileSync(await file.path(), 'utf8'); assert.equal(csv.split('\r\n').length, 3); assert.match(csv.split('\r\n')[0], /"B \(mT\)"/); assert.match(csv.split('\r\n')[1], /"H⁺".*"300000";"80"/);
      await t.page.click('.flab-head [data-mode=present]'); await t.settle(); assert.ok(await t.page.locator('.field-big').isVisible()); assert.equal(await t.lab('({ state }) => state.beam.B'), 0.08); assert.ok(await t.page.evaluate(() => !!document.fullscreenElement));
      await t.page.screenshot({ path: path.join(out, 'field-present.png') });
      await t.page.keyboard.press('n'); assert.equal(await t.lab('({ state }) => state.preset'), 'selector'); await t.page.evaluate(() => document.exitFullscreen()); await t.settle(); assert.equal(await t.lab('({ state }) => state.mode'), 'discover');
      await t.page.click('[data-chamber=electric]'); await t.page.click('[data-chamber=particle]'); assert.equal(await t.lab('({ state }) => state.preset'), 'selector'); await t.close();
    },
    async 'nhiệm vụ: dự đoán, trả lời sai, trả lời đúng, lưu kết quả'() {
      const t = await open('single?mission=e-direction'); const ask = name => t.page.locator(`[data-question=${name}] button`);
      await ask('predict').nth(0).click(); assert.match(await t.page.locator('[data-feedback=predict]').textContent(), /kiểm chứng/);
      await ask('check').nth(0).click(); assert.match(await t.page.locator('[data-feedback=check]').textContent(), /Chưa đúng/); await ask('check').nth(1).click(); assert.match(await t.page.locator('[data-feedback=check]').textContent(), /Đúng/);
      assert.match(await t.page.locator('[data-count]').textContent(), /1\/9/); await t.page.reload(); await t.page.waitForSelector('.fieldlab.is-ready'); assert.match(await t.page.locator('[data-count]').textContent(), /1\/9/);
      await t.page.click('.field-next a'); await t.page.waitForFunction(() => location.hash.startsWith('#/learning/11-field') && !document.querySelector('.fieldlab')); await t.close();
    },
    async 'trình diễn 9 bước lặp lại được, kể cả sau khi bị nghịch'() {
      const t = await open('circle?mode=present'), look = () => t.lab('({ state, lab, stage }) => JSON.stringify([state.preset, state.mode, state.playing, state.layers, state.chamber === "particle" ? [state.beam, state.marked.particle?.run.results ?? null] : state.chamber === "electric" ? state.charges.map(c => [c.q, c.p]) : state.source, stage.room.camera.position.toArray().map(x => +x.toFixed(2))])');
      // On a busy machine the camera needs more than its 800 ms: read the step once two looks agree.
      const still = async () => { await t.page.waitForTimeout(820); for (let last = await look(), i = 0; i < 20; i++) { await t.page.waitForTimeout(150); const now = await look(); if (now === last) return now; last = now; } return look(); };
      const run = async meddle => { const seen = []; await t.page.click('.field-tour-start'); for (let i = 0; i < 9; i++) { seen.push(await still()); assert.match(await t.page.locator('.is-tour [aria-current]').textContent(), new RegExp(`^${i + 1}$`));
        if (meddle) { await t.lab(`({ lab, state, stage }) => { if (state.chamber === 'particle') lab.change('beam', { speed: 1e5, B: 0.1, species: 'alpha' }); else { state.probes[state.chamber] = [0.15, 0.1, 0.1]; lab.change('probe'); } lab.change('layers', { lines: false, slice: true }); stage.look('top'); }`); if (i === 4) { await t.page.click('[data-again]'); assert.equal(await still(), seen[4], 'Làm lại bước phải trả đúng trạng thái'); } }
        if (i < 8) await t.page.click('.is-tour [data-next]'); } return seen; };
      const first = await run(false); assert.equal(new Set(first.map(x => JSON.parse(x)[0])).size, 4); assert.ok(first.every(x => JSON.parse(x)[1] === 'present')); assert.ok(await t.page.locator('.field-big table').isVisible(), 'bước 9 phải có lần A để so');
      await t.page.screenshot({ path: path.join(out, 'field-tour.png') }); await t.page.click('.tour-steps [data-tour="0"]'); await t.page.click('.is-tour > button:last-of-type'); assert.deepEqual(await run(true), first); await t.close();
    },
    async 'ghi chú người trình bày: cửa sổ riêng, điều khiển được, không làm mất chế độ trình chiếu'() {
      const t = await open('circle?tour'); const [notes] = await Promise.all([t.page.context().waitForEvent('page'), t.page.click('[data-do=notes]')]);
      await notes.waitForSelector('section.now'); assert.equal(await notes.locator('section').count(), 9); assert.match(await notes.locator('section.now h2').textContent(), /^1\./); await notes.click('[data-go="1"]'); assert.match(await notes.locator('section.now h2').textContent(), /^2\./); assert.match(await t.page.locator('.is-tour [aria-current]').textContent(), /2/);
      await t.page.waitForTimeout(600); assert.equal(await t.lab('({ state }) => state.mode'), 'present'); await t.page.click('.is-tour [data-tour="-1"]'); assert.ok(notes.isClosed() || await notes.waitForEvent('close', { timeout: 2000 }).then(() => true)); await t.close();
      const u = await open('circle?tour', { init: () => { window.open = () => null; } }); await u.page.click('[data-do=notes]'); assert.ok(await u.page.locator('.field-notes').isVisible(), 'bị chặn cửa sổ thì ghi chú phải hiện trong trang'); await u.page.click('.is-tour [data-next]'); assert.match(await u.page.locator('.field-notes h2').textContent(), /^2\./); await u.page.click('[data-do=notes]'); assert.ok(!await u.page.locator('.field-notes').isVisible()); await u.close();
    },
    async 'so sánh A và B bằng số đo thật, rồi lưu vào sổ'() {
      const t = await open('circle?mode=investigate'), fly = () => t.lab('({ lab }) => { lab.flight.advance(2e-6); lab.change("layers", {}); }'), text = () => t.page.locator('.field-ab').textContent(); await t.page.evaluate(() => localStorage.setItem('physicslab.probe', 'giữ nguyên'));
      await fly(); await t.page.click('[data-run=mark]'); assert.match(await text(), /Chưa đổi thông số nào/); await t.page.fill('#fc-B', '0.11'); assert.match(await text(), /nửa vòng/); await fly();
      assert.match(await text(), /55,0 mT → 110 mT/); assert.match(await text(), /3,80 cm.*1,90 cm.*×0,500/); assert.match(await text(), /Theo công thức ×0,500, đo được ×0,500/);
      await t.page.screenshot({ path: path.join(out, 'field-ab.png') }); await t.page.click('[data-run=pair]'); await t.page.fill('#fc-speed', '300000'); await fly(); assert.match(await text(), /Đã đổi 2 thông số/); assert.ok(!/Theo công thức/.test(await text()));
      await t.page.click('[data-run=recall]'); assert.equal(await t.lab('({ state }) => `${state.beam.B} ${state.beam.speed}`'), '0.055 200000'); await t.page.fill('.field-log input', 'B gấp đôi, r còn một nửa <b>'); await t.page.keyboard.press('Tab');
      await t.page.reload(); await t.page.waitForSelector('.fieldlab.is-ready'); assert.equal(await t.page.locator('.field-log li').count(), 1); assert.match(await t.page.locator('.field-log li').textContent(), /×0,500/); assert.equal(await t.page.inputValue('.field-log input'), 'B gấp đôi, r còn một nửa <b>');
      await t.page.click('.field-log [data-run=remove]'); assert.equal(await t.page.locator('.field-log li').count(), 0); await t.page.click('[data-run=undo]'); assert.equal(await t.page.locator('.field-log li').count(), 1); assert.equal(await t.page.evaluate(() => localStorage.getItem('physicslab.probe')), 'giữ nguyên');
      await t.page.click('[data-chamber=electric]'); assert.equal(await t.page.locator('.field-log li').count(), 0); await t.page.click('[data-run=mark]'); await t.lab('({ lab, state }) => { state.probes.electric = [0, 0, 0.1]; lab.change("probe"); }'); assert.match(await text(), /tổng vectơ/); await t.close();
    },
    async 'khám phá: quan sát chỉ hiện sau khi làm, vòng chỉ chỗ cần kéo'() {
      const t = await open('single'); await t.settle(); assert.equal(await t.page.locator('.field-ring.is-cue:not([hidden])').count(), 1); assert.equal(await t.page.locator('.guide-see').count(), 0); assert.equal(await t.page.locator('.field-records').isVisible(), false);
      await t.page.click('[data-guess="0"]'); const at = await t.at(JSON.stringify(await t.lab('({ state }) => state.probes.electric'))); await t.page.mouse.move(...at); assert.match(await t.page.locator('.field-ring.is-hover').textContent(), /Đầu dò/);
      await t.page.mouse.down(); await t.page.mouse.move(at[0] + 50, at[1]); await t.page.waitForTimeout(120); assert.match(await t.page.locator('.field-ring.is-hover').textContent(), /x \d+,\d.*cm/); await t.page.mouse.move(at[0] + 110, at[1]); await t.page.mouse.up();
      assert.match(await t.page.locator('.guide-see').textContent(), /Một phần tư/); assert.equal(await t.page.locator('.field-ring.is-cue:not([hidden])').count(), 0); assert.ok(!await t.page.locator('.guide-why p').isVisible());
      await t.page.click('[data-chamber=particle]'); assert.equal(await t.page.locator('.guide-see').count(), 0); await t.page.click('[data-do=play]'); await t.page.waitForTimeout(300); assert.equal(await t.page.locator('.guide-see').count(), 0); await t.page.waitForSelector('.guide-see', { timeout: 4000 }); await t.close();
    },
    async 'nhiệm vụ đo hai lần rồi đối chiếu với dự đoán'() {
      const t = await open('circle?mission=mass'); await t.page.locator('[data-question=predict] button').nth(1).click(); assert.ok(await t.page.locator('[data-take=a]').isDisabled(), 'chưa bay đủ một vòng thì chưa ghi được');
      const fly = () => t.lab('({ lab }) => { lab.flight.advance(3e-6); lab.change("layers", {}); }'); await fly(); await t.page.click('[data-take=a]'); await t.lab('({ lab }) => lab.change("beam", { species: "deuteron" })'); assert.ok(await t.page.locator('[data-take=b]').isDisabled()); await fly(); await t.page.click('[data-take=b]');
      const text = await t.page.locator('[data-measured]').textContent(); assert.match(text, /3,80 cm.*7,59 cm.*×2,00/); assert.match(text, /nhỏ đi một nửa/); await t.close();
    },
    async 'đổi nhanh ba buồng và ba chế độ'() {
      const t = await open('circle'), count = '({ stage }) => ({ ...stage.room.renderer.info.memory, programs: stage.room.renderer.info.programs.length, nodes: document.querySelectorAll(".fieldlab *").length })';
      const spin = async n => { for (let i = 0; i < n; i++) { await t.lab(`() => { const q = s => document.querySelector(s); q('[data-chamber=${['electric', 'magnetic', 'particle'][i % 3]}]').click(); q('.flab-head [data-mode=${['discover', 'investigate', 'discover', 'present'][i % 4]}]').click(); q('[data-do=play]').click(); }`); await t.page.waitForTimeout(i % 5 ? 20 : 120); } await t.lab('({ lab }) => lab.open("circle")'); await t.page.evaluate(() => document.querySelector('.flab-head [data-mode=discover]').click()); await t.settle(); };
      await t.lab('({ stage }) => { stage.room.auto = false; }');   // a step down in quality compiles new shaders; this check is about leaks
      await spin(24); const a = await t.lab(count); await spin(60); const b = await t.lab(count); console.log(`INFO sau 60 lần đổi: hình học ${a.geometries} → ${b.geometries}, vân ${a.textures} → ${b.textures}, chương trình ${a.programs} → ${b.programs}`);
      assert.ok(b.geometries - a.geometries <= 2 && b.textures - a.textures <= 1 && b.programs - a.programs <= 1, JSON.stringify([a, b])); near(b.nodes, a.nodes, 0.05, 'số nút'); assert.equal(await t.lab('({ state }) => state.preset'), 'circle');
      await t.page.click('[data-do=play]'); await t.page.waitForTimeout(500); assert.ok(await t.lab('({ lab }) => lab.readings().t') > 0, 'hạt vẫn phải bay'); await t.close();
    },
    async 'mất và khôi phục ngữ cảnh WebGL'() {
      const t = await open('dipole'); await t.settle(); const calls = '({ stage }) => stage.room.renderer.info.render.calls', before = await t.lab(calls);
      await t.lab('({ stage }) => { window.lost = stage.room.renderer.getContext().getExtension("WEBGL_lose_context"); window.lost.loseContext(); }'); await t.page.waitForSelector('.field-stage.is-lost');
      await t.lab("({ lab, state }) => { state.probes.electric = [0.05, 0, 0.05]; lab.change('probe'); }"); await t.page.evaluate(() => window.lost.restoreContext()); await t.page.waitForFunction(() => !document.querySelector('.field-stage.is-lost')); await t.settle();
      assert.ok(Math.abs(await t.lab(calls) - before) <= 2, 'cảnh không được vẽ lại đủ'); await t.page.screenshot({ path: path.join(out, 'field-restored.png') });
      const lost = errors.findIndex(e => /Context Lost|CONTEXT_LOST/i.test(e)); if (lost >= 0) errors.splice(lost, 1); await t.close();
    },
    async 'vào ra trang mười lần không rò rỉ'() {
      const t = await open('circle'), cdp = await t.page.context().newCDPSession(t.page), heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value])); return { mb: m.JSHeapUsedSize / 1e6, nodes: m.Nodes, listeners: m.JSEventListeners }; };
      await cdp.send('Performance.enable'); const round = async () => { await t.page.evaluate(() => { location.hash = '#/tools'; }); await t.page.waitForFunction(() => !document.querySelector('.fieldlab')); await t.page.evaluate(() => { location.hash = '#/field/circle?debug'; }); await t.page.waitForFunction(() => !!document.querySelector('.fieldlab.is-ready'));   // a selector wait would itself hold the old page in memory
        };
      await round(); await round(); const a = await heap(); for (let i = 0; i < 8; i++) await round(); const b = await heap();
      assert.equal(await t.page.locator('canvas').count(), 2); assert.ok(b.mb - a.mb < 4, `bộ nhớ tăng ${(b.mb - a.mb).toFixed(1)} MB`); assert.ok(b.listeners - a.listeners < 10, `listener tăng ${b.listeners - a.listeners}`);
      console.log(`INFO JS heap ${a.mb.toFixed(1)} → ${b.mb.toFixed(1)} MB, listener ${a.listeners} → ${b.listeners} sau 8 lượt`); await t.close();
    },
    async 'máy không có WebGL vẫn đo được'() {
      const t = await open('circle', { quiet: true, init: () => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/.test(type) ? null : get.call(this, type, ...rest); }; } });
      await t.page.waitForSelector('.field-failed', { timeout: 20000 }); await t.page.click('[data-do=play]'); await t.page.waitForTimeout(4200); assert.match(await t.page.locator('.field-readings').textContent(), /3,80 cm/); await t.close();
    },
    async 'năm cỡ màn hình không tràn ngang'() {
      await Promise.all([[320, 640], [390, 844], [768, 1024], [1440, 900], [1920, 1080]].map(async ([width, height]) => {
        const t = await open(width < 500 ? 'circle' : 'dipole', { width, height });
        for (const mode of ['discover', 'investigate', 'present']) {
          await t.lab(`({ lab }) => { const b = document.querySelector('.flab-head [data-mode=${mode}]'); b.click(); }`); await t.page.waitForTimeout(500);
          const r = await t.page.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, stage: document.querySelector('.field-stage').getBoundingClientRect().height / innerHeight, small: [...document.querySelectorAll('.fieldlab button, .fieldlab select')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 32 && !b.closest('.field-labels')).map(b => `${b.textContent.trim().slice(0, 20)} ${Math.round(b.getBoundingClientRect().height)}`) }));
          assert.ok(r.over <= 0, `${width} ${mode}: tràn ${r.over}px`); assert.ok(r.stage > 0.3, `${width} ${mode}: cảnh chỉ cao ${r.stage}`); assert.deepEqual(r.small, [], `${width} ${mode}: nút quá nhỏ`);
        }
        await t.page.screenshot({ path: path.join(out, `field-${width}.png`) }); await t.close();
      }));
    }
  };
  let failed = 0; const only = process.argv[2]?.normalize('NFC'), names = Object.keys(checks).filter((n, i) => !only || n.includes(only) || String(i + 1) === only);
  // Three pages at a time: more of them would fight over the GPU and spoil the timing checks.
  const queue = [...names]; await Promise.all([0, 1, 2].map(async () => { for (let name; (name = queue.shift());) { try { await checks[name](); console.log('PASS ' + name); } catch (error) { failed++; console.log(`FAIL ${name}\n  ${error.message.split('\n').slice(0, 4).join('\n  ').slice(0, 420)}`); } } }));
  if (errors.length) { failed++; console.log('FAIL lỗi console\n  ' + [...new Set(errors)].slice(0, 6).join('\n  ')); } else console.log('PASS không có lỗi console');
  await browser.close(); await server?.close(); console.log(`${names.length + 1 - failed}/${names.length + 1} PASS, ảnh: ${out}`); process.exit(failed ? 1 : 0);
})();
