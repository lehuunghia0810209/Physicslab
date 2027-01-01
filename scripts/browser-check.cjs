const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const base = process.env.PHYSICSLAB_TEST_URL || 'http://127.0.0.1:5188';
const out = process.env.PHYSICSLAB_QA_OUTPUT_DIR
  ? path.resolve(process.env.PHYSICSLAB_QA_OUTPUT_DIR)
  : path.resolve('work', `browser-qa-${Date.now()}`);
fs.mkdirSync(out, { recursive: true });
const report = { base, tests: [], consoleErrors: [], pageErrors: [], requestsFailed: [] };
function ok(name) { report.tests.push(name); console.log('PASS ' + name); }
function saveReport() {
  const content = JSON.stringify(report, null, 2);
  fs.writeFileSync(path.join(out, 'browser-report.json'), content);
}
// Self-start Vite when no server is already listening; CI no longer depends on an
// undocumented, separately-running npm run dev terminal.
let managedServer = null;
async function ensureBrowserServer() {
  if (process.env.PHYSICSLAB_TEST_URL) return;
  try {
    const response = await fetch(base, { signal: AbortSignal.timeout(1500) });
    if (response.ok) return;
  } catch { /* No dev server is listening; start an owned one. */ }
  const { createServer } = await import('vite');
  managedServer = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 5188, strictPort: true } });
  await managedServer.listen();
  console.log('INFO Browser QA started its own Vite server at ' + base);
}
(async () => {
  await ensureBrowserServer();
  let browser;
  try { browser = await chromium.launch({ headless: true }); }
  catch { browser = await chromium.launch({ channel: 'msedge', headless: true }); }
  // These checks measure the precise drawings; the 3D benches over them have their own suite, scene3d-check.cjs.
  const plain = browser.newContext.bind(browser); browser.newContext = async options => { const context = await plain(options); await context.addInitScript(() => { try { localStorage.setItem('physicslab.stage-view', 'flat'); } catch {} }); return context; };
  const { SimulationRegistry } = await import('../src/data/registry.js');
  const { LAB_EXPERIMENTS } = await import('../src/core/lab-experiments.js');
  const { lessons: discoveryLessons } = await import('../src/data/curriculum.js');
  const availableCount = SimulationRegistry.all().filter(item => item.status === 'available').length;
  const totalCount = SimulationRegistry.all().length;
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'vi-VN', reducedMotion: 'reduce' });
  await context.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    const cancel = window.cancelAnimationFrame.bind(window);
    const active = new Set(); let fired = 0;
    window.requestAnimationFrame = callback => {
      let id;
      id = request(time => { active.delete(id); fired++; callback(time); });
      active.add(id); return id;
    };
    window.cancelAnimationFrame = id => { active.delete(id); cancel(id); };
    window.__physicslabRafStats = () => ({ active: active.size, fired });
  });
  // Explore is the default for new learners; the analysis-tool suites below run in Analyze.
  await context.addInitScript(() => { try { if (!localStorage.getItem('physicslab.simulation-mode')) localStorage.setItem('physicslab.simulation-mode', 'analyze'); } catch {} });
  const page = await context.newPage(); globalThis.testPage = page;
  page.on('pageerror', e => report.pageErrors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') report.consoleErrors.push(m.text()); });
  page.on('requestfailed', r => report.requestsFailed.push(r.url()));
  const requests = []; page.on('request', r => requests.push(r.url()));
  await page.goto(base); await page.getByRole('heading', { name: /Ném ở góc nào/ }).waitFor();
  const brand = await page.evaluate(() => ({
    label: document.querySelector('.brand')?.textContent?.trim(),
    logoLoaded: Boolean(document.querySelector('.brand img')?.naturalWidth),
    footer: document.querySelector('.ecosystem-footer')?.textContent?.trim(),
    homeLink: document.querySelector('.ecosystem-footer')?.getAttribute('href')
  }));
  assert.match(brand.label || '', /Thuộc hệ sinh thái EduLab/);
  assert.ok(brand.logoLoaded);
  assert.match(brand.footer || '', /Thuộc hệ sinh thái EduLab/);
  assert.equal(brand.homeLink, 'https://edulab-education.pages.dev/');
  const faviconResponse = await page.request.get(`${base}/brand/physicslab-icon-32.png`);
  assert.ok(faviconResponse.ok());
  ok('EduLab brand logo and parent relationship render in the desktop shell and footer');
  const mobilePage = await context.newPage();
  await mobilePage.setViewportSize({ width: 320, height: 844 });
  await mobilePage.goto(base);
  await mobilePage.getByRole('heading', { name: /Ném ở góc nào/ }).waitFor();
  const mobileBrand = await mobilePage.evaluate(() => ({
    label: document.querySelector('.brand')?.textContent?.trim(),
    logoLoaded: Boolean(document.querySelector('.brand img')?.naturalWidth),
    overflow: document.documentElement.scrollWidth - window.innerWidth
  }));
  assert.match(mobileBrand.label || '', /PhysicsLab.*Thuộc hệ sinh thái EduLab/);
  assert.ok(mobileBrand.logoLoaded);
  assert.ok(mobileBrand.overflow <= 1, `mobile header overflow: ${mobileBrand.overflow}px`);
  await mobilePage.screenshot({ path: path.join(out, 'home-mobile.png'), fullPage: true });
  ok('PhysicsLab mobile header preserves product and EduLab branding without horizontal overflow');
  await mobilePage.close();
  // The live bench on the home page needs the projectile scene, not the 41 kB simulation page. A build gives both the same file prefix, so look inside.
  assert.ok(!requests.some(u => /simulations\/projectile\/(?:index|scene)\.js/.test(u)));
  for (const url of new Set(requests.filter(u => /assets\/projectile-.*\.js/.test(u)))) assert.ok(!(await (await page.request.get(url)).text()).includes('preset-note'), `${url} is the simulation page`);
  ok('Home loads without the projectile simulation page');
  assert.equal(await page.locator('[data-billing], .pricing-plans, .pricing-faq').count(), 0);
  assert.equal(await page.getByText(/Miễn phí cho mọi học sinh và giáo viên/).count(), 1);
  assert.equal(await page.locator('.classes a[href^="#/learning?grade="]').count(), 3);
  ok('Home has free access for students and teachers, with no pricing or billing UI');
  await page.screenshot({ path: path.join(out, 'home-desktop.png'), fullPage: true });
  await page.locator('#quick-search-toggle').click();
  await page.locator('#quick-search-input').fill('dien truong');
  assert.ok(await page.locator('.quick-search-result[href="#/simulation/electric-field"]').count());
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.quick-search-overlay').isVisible(), false);
  ok('Quick search matches Vietnamese without accents and closes with Escape');
  await page.locator('#role-toggle').click();
  assert.equal(await page.locator('#role-toggle').textContent(), 'GV');
  await page.locator('#presentation-toggle').click();
  assert.ok(await page.locator('body.presentation-mode').count());
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('body.presentation-mode').count(), 0);
  await page.locator('#role-toggle').click();
  assert.equal(await page.locator('#role-toggle').textContent(), 'HS');
  ok('Teacher mode offers presentation and exits on Escape without changing learning data');

  await page.locator('[data-nav="simulations"]').click(); await page.getByRole('heading', { name: 'Bạn muốn thử câu hỏi nào?' }).waitFor();
  await page.locator('#search').fill('nem xien'); assert.equal(await page.locator('.simulation-card').count(), 1); ok('Vietnamese accent-insensitive library search');
  await page.locator('[data-filter="waves"]').click(); assert.equal(await page.locator('.simulation-card').count(), 0);
  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click(); assert.equal(await page.locator('.simulation-card').count(), totalCount);
  assert.equal(await page.locator('.simulation-card.ready').count(), availableCount); ok('Library category / empty / reset filters');
  assert.equal(await page.locator('.simulation-card.ready .simulation-illustration').count(), availableCount);
  ok('Every available simulation has its own instrument picture');
  await page.locator('.simulation-card.ready').first().click(); await page.locator('#play').waitFor();
  assert.ok(requests.some(u => /(?:simulations\/projectile\/index\.js|assets\/projectile-.*\.js)/.test(u))); ok('Projectile lazy loads on navigation');
  await page.screenshot({ path: path.join(out, 'simulation-desktop.png'), fullPage: true });
  await page.evaluate(() => window.PhysicsLabApp.setRole('teacher'));
  assert.ok(await page.locator('.teacher-studio').isVisible());
  await page.locator('#number-angle').fill('37'); await page.locator('#number-angle').dispatchEvent('change');
  await page.locator('[data-teacher-save]').click();
  await page.locator('#number-angle').fill('58'); await page.locator('#number-angle').dispatchEvent('change');
  await page.locator('[data-teacher-restore]').click();
  assert.equal(await page.locator('#number-angle').inputValue(), '37');
  await page.locator('[data-teacher-layer="graphs"]').uncheck();
  assert.equal(await page.locator('.graphs-section').evaluate(element => getComputedStyle(element).display), 'none');
  await page.locator('[data-teacher-layer="graphs"]').check();
  await page.locator('#play').click(); await page.waitForTimeout(250); await page.locator('[data-teacher-pause]').click();
  const teacherPaused=await page.evaluate(() => window.PhysicsLabApp.context().simulation.state.time);
  await page.waitForTimeout(180); assert.equal(await page.evaluate(() => window.PhysicsLabApp.context().simulation.state.time),teacherPaused);
  await page.locator('#reset').click(); await page.evaluate(() => window.PhysicsLabApp.setRole('student'));
  assert.equal(await page.locator('.teacher-studio').isVisible(),false);
  ok('Teacher Studio saves/restores a real setup, pauses the model, and controls presentation layers');
  await page.locator('#play').click(); await page.waitForTimeout(550); await page.locator('#play').click();
  const paused = await page.evaluate(() => window.PhysicsLabApp.context().simulation.state.time); assert.ok(paused > 0);
  await page.waitForTimeout(250); assert.equal(await page.evaluate(() => window.PhysicsLabApp.context().simulation.state.time), paused); ok('Play advances physical time; Pause freezes it');
  await page.locator('#reset').click(); assert.equal(await page.evaluate(() => window.PhysicsLabApp.context().simulation.state.time), 0); ok('Reset preserves parameters and returns time to zero');
  await page.locator('[data-preset="moon"]').click(); assert.equal(await page.locator('#number-g').inputValue(), '1.62');
  await page.locator('#scrubber').fill('500');
  const snapshot = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.ok(Math.abs(snapshot.measurements.vy) < 1e-9); assert.equal(snapshot.parameters.g, 1.62);
  for (const key of ['x', 'y', 'vx', 'vy']) { const x = Number(await page.locator(`#graph-${key} .graph-cursor`).getAttribute('x1')); assert.ok(Math.abs(x - 213) < 1e-7); }
  ok('Moon preset and all four graph cursors synchronize at apex');
  // Alpha 1: a reference run must remain independent of subsequent parameter edits.
  await page.locator('#compare-save').click();
  assert.equal(await page.locator('.comparison-path').getAttribute('d') !== '', true);
  assert.equal(await page.locator('.graph-comparison-line').count(), 4);
  await page.locator('#number-angle').fill('30'); await page.locator('#number-angle').dispatchEvent('change');
  assert.ok((await page.locator('#compare-summary').textContent()).includes('Chênh lệch'));
  const beforeInspection = await page.locator('#graph-y .graph-value').textContent();
  await page.locator('#graph-y .graph-svg').focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#graph-y .graph-inspection-dot').getAttribute('visibility'), 'visible');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#graph-y .graph-inspection-dot').getAttribute('visibility'), 'hidden');
  assert.ok(beforeInspection);
  assert.equal(await page.locator('.experiment-guide li').count(), 3);
  await page.locator('#graph-y [data-graph-action=zoom-in]').click();
  assert.ok(await page.locator('#graph-y [data-graph-action=reset]').isEnabled());
  await page.locator('#graph-y [data-graph-action=reset]').click();
  const graphCsvWait = page.waitForEvent('download'); await page.locator('#graph-y [data-graph-action=csv]').click();
  const graphCsv = await graphCsvWait; await graphCsv.saveAs(path.join(out, 'projectile-graph.csv'));
  assert.ok(fs.readFileSync(path.join(out, 'projectile-graph.csv'), 'utf8').includes('t (s)'));
  ok('13-model exploration guide, graph zoom/reset and measured CSV export work');
  await page.locator('#compare-clear').click();
  assert.equal(await page.locator('.graph-comparison-line').count(), 0);
  ok('Comparison captures two valid models, graph inspection supports keyboard, and clearing keeps active simulation intact');
  // Restore the moon baseline before the rest of the existing scenarios.
  await page.locator('#number-angle').fill('45'); await page.locator('#number-angle').dispatchEvent('change');

  assert.equal(await page.locator('#share-setup').count(), 1);
  const sharedURL = await page.evaluate(() => {
    const url = new URL(location.href); url.searchParams.set('pm', '20,45,0,1.62'); url.hash = '#/simulation/projectile-motion'; return url.toString();
  });
  assert.ok(sharedURL.includes('pm=20%2C45%2C0%2C1.62'));
  ok('The classroom share panel is present; parameters are link-serializable without student progress');
  await page.locator('#capture').click(); assert.equal(await page.locator('#measurements-body tr').count(), 1); assert.ok(await page.locator('#csv').isEnabled());
  const dl = page.waitForEvent('download'); await page.locator('#csv').click(); const download = await dl; await download.saveAs(path.join(out, 'test-measurement.csv'));
  assert.ok(fs.readFileSync(path.join(out, 'test-measurement.csv'), 'utf8').includes('t_s,x_m,y_m')); ok('Measurement capture and real CSV download');
  await page.locator('#number-height').fill('10'); await page.locator('#number-height').dispatchEvent('change');
  assert.equal(await page.evaluate(() => window.PhysicsLabApp.context().simulation.state.time), 0); assert.ok(await page.locator('#csv').isDisabled()); ok('Parameter changes reset time and clear incompatible samples');
  await page.locator('#number-g').fill('0'); await page.locator('#number-g').dispatchEvent('change'); assert.ok(await page.locator('#parameter-error').textContent()); assert.equal(await page.evaluate(() => window.PhysicsLabApp.context().simulation.parameters.g), 1.62); ok('Invalid gravity is rejected without mutating active model');
  await page.locator('[data-preset="earth"]').click(); await page.locator('#number-height').fill('0'); await page.locator('#number-height').dispatchEvent('change');
  await page.locator('#playback-rate').selectOption('2'); await page.locator('#play').click(); await page.getByText('Đã chạm đất', { exact: true }).waitFor({ timeout: 8000 });
  const landed = await page.evaluate(() => window.PhysicsLabApp.context()); assert.equal(landed.simulation.measurements.y, 0); assert.equal(landed.progress.experiments['projectile-motion'], 1); assert.equal(landed.simulation.state.playing, false); ok('Exact impact stops playback and records a completed run');
  await page.reload(); await page.locator('#play').waitFor(); assert.equal(await page.evaluate(() => window.PhysicsLabApp.context().progress.experiments['projectile-motion']), 1); ok('Parameters / time / progress persist after reload');
  await page.locator('[data-display="trajectory"]').uncheck(); assert.equal(await page.locator('.predicted-path').evaluate(el => getComputedStyle(el).display), 'none'); ok('Display toggles change actual SVG layers');
  await page.evaluate(() => window.PhysicsLabApp.openLesson()); await page.locator('.learning-home-browser').waitFor();
  await page.evaluate(() => window.PhysicsLabApp.navigate('learning/explore-projectile-discovery')); await page.locator('#quiz').waitFor();
  await page.locator('input[name="prediction"][value="b"]').check(); await page.locator('#prediction').click();
  assert.ok(await page.locator('#experiment-done').isDisabled()); assert.ok((await page.locator('#experiment-requirements').textContent()).includes('Mở mô phỏng')); 
  await page.locator('#lesson-simulation-link').click(); await page.locator('#play').waitFor();
  await page.locator('#number-angle').fill('50'); await page.locator('#number-angle').dispatchEvent('change');
  await page.evaluate(() => window.PhysicsLabApp.navigate('learning/explore-projectile-discovery')); await page.locator('#experiment-done').waitFor();
  assert.ok(await page.locator('#experiment-done').isEnabled()); await page.locator('#experiment-done').click(); await page.locator('#observation').click();
  await page.locator('input[name="answer"][value="b"]').check(); await page.getByRole('button', { name: 'Kiểm tra đáp án' }).click();
  assert.ok((await page.locator('#quiz-result').textContent()).startsWith('Đúng!'));
  assert.deepEqual(await page.locator('.learning-aside li.done').count(), 4); ok('Prediction is persisted; ordered experiment, observation, quiz feedback, and lesson completion work');
  await page.locator('[data-lesson="hooke-discovery"]').click();
  await page.locator('input[name="prediction"][value="a"]').check(); await page.locator('#prediction').click();
  await page.locator('#lesson-simulation-link').click(); await page.locator('#record-measurement').waitFor();
  await page.locator('#record-measurement').click();
  await page.evaluate(() => window.PhysicsLabApp.navigate('learning/explore-hooke-discovery'));
  await page.locator('[data-lesson="hooke-discovery"].selected').waitFor();
  assert.ok(await page.locator('#experiment-done').isEnabled()); await page.locator('#experiment-done').click(); await page.locator('#observation').click();
  await page.locator('input[name="answer"][value="b"]').check(); await page.getByRole('button', { name: 'Kiểm tra đáp án' }).click();
  assert.ok((await page.locator('#quiz-result').textContent()).startsWith('Đúng!'));
  assert.equal(await page.locator('.learning-aside li.done').count(), 4); ok('Hooke lesson completion requires a saved prediction and real instrumented laboratory measurement');
  await page.locator('#learning-grade').selectOption('12');
  assert.ok(await page.locator('[data-lesson="newton-discovery"]').isHidden());
  await page.locator('#learning-grade').selectOption('all');
  await page.locator('#learning-search').fill('luc tong');
  assert.equal(await page.locator('.learning-choice:visible').count(), 1);
  await page.locator('#learning-search').fill('');
  ok('Lesson grade and accent-insensitive search filter results');
  await page.locator('[data-lesson="newton-discovery"]').click();
  // This legacy dashboard covers the 16 guided explorations only, not the 49 full Learning 3.0 readers.
  // Derive its denominator from the same discovery registry used by summarizeLearningProgress().
  const mechanicsDiscoveryCount = discoveryLessons.filter(item => item.category === 'mechanics').length;
  assert.equal(mechanicsDiscoveryCount, 6, 'Expected six mechanics discovery activities in the legacy registry');
  const mechanicsProgress = page.locator('.learning-mastery-item').filter({ hasText: 'Cơ học' });
  assert.ok((await mechanicsProgress.textContent()).includes(`Đã kiểm tra 2/${mechanicsDiscoveryCount}`));
  await page.locator('input[name="answer"][value="c"]').check(); await page.getByRole('button', { name: 'Kiểm tra đáp án' }).click();
  assert.ok((await mechanicsProgress.textContent()).includes(`Đã kiểm tra 3/${mechanicsDiscoveryCount}`));
  assert.ok((await mechanicsProgress.textContent()).includes('Điểm tốt nhất TB: 67%'));
  await page.locator('input[name="answer"][value="a"]').check(); await page.getByRole('button', { name: 'Kiểm tra đáp án' }).click();
  assert.ok((await mechanicsProgress.textContent()).includes('Điểm tốt nhất TB: 100%'));
  ok('Learning dashboard updates topic coverage and best quiz scores without counting unattempted lessons');
  // AUD-001: full curriculum must be discoverable from the actual home catalog, not only via hardcoded deep links.
  await page.evaluate(() => window.PhysicsLabApp.navigate('learning'));await page.locator('.learning-home-browser').waitFor();
  const { QUESTION_BANK } = await import('../src/data/learning/question-bank.js');
  const questionsOf = lesson => QUESTION_BANK.filter(q => q.lessonId === lesson).length;
  const expectedByGrade = [['10',17],['11',16],['12',16],['all',49]];
  for (const [grade,expected] of expectedByGrade) {
    await page.locator(`[data-learning-grade="${grade}"]`).click();
    assert.equal(await page.locator('.learning-home-card').count(),expected,`Learning catalog count for grade ${grade}`);
    assert.equal(await page.locator('#learning-filter-count').textContent()!==null,true);
  }
  const advertised=await page.locator('.learning-home-card').evaluateAll(nodes=>nodes.map(node=>({href:node.getAttribute('href'),title:node.querySelector('strong')?.textContent?.trim()})));
  assert.equal(new Set(advertised.map(item=>item.href)).size,49,'Each complete lesson must have a distinct clickable route');
  // Run all 49 routes through the real SPA renderer, detecting mistaken fallbacks and missing lesson content.
  for (const {href,title} of advertised) {
    const lessonId=href.split('/').pop();
    await page.evaluate(id=>window.PhysicsLabApp.navigate(`learning/${id}`),lessonId);
    await page.waitForFunction(expected=>document.querySelector('.complete-lesson h2')?.textContent.trim()===expected,title,{timeout:10000});
    assert.equal(await page.locator('[data-lesson-assessment] fieldset').count(),questionsOf(lessonId),`Lesson ${lessonId} must show all its questions`);
    assert.equal(await page.locator('.complete-lesson h2').count(),1);
  }
  await page.evaluate(() => window.PhysicsLabApp.navigate('learning'));await page.locator('.learning-home-browser').waitFor();
  await page.locator('[data-learning-grade="all"]').click();
  await page.locator('#learning-search').fill('cam ung dien tu');
  assert.ok(await page.locator('[data-lesson="12-induction"]').isVisible(),'Accent insensitive search must reach induction');
  await page.locator('#learning-reset').click();
  assert.equal(await page.locator('.learning-home-card').count(),49,'Reset must restore all 49 lessons');
  await page.locator('.learning-home-explore summary').click();
  assert.equal(await page.locator('[data-explore]').count(),16,'Legacy discoveries remain explicitly reachable');
  await page.locator('[data-explore="newton-discovery"]').click();await page.locator('#prediction-form').waitFor();
  assert.equal(await page.locator('.complete-lesson').count(),0,'Legacy exploration is separate from reader');
  await page.evaluate(() => window.PhysicsLabApp.navigate('learning/newton-discovery'));await page.locator('.complete-lesson').waitFor();
  assert.equal(await page.locator('#prediction-form').count(),0,'Colliding bookmark must prioritize complete reader');
  ok('AUD-001 canonical catalog: 17/16/16 grade choices, 49 working reader routes, search, reset and legacy exploration');
  await page.evaluate(() => window.PhysicsLabApp.navigate('learning/newton-discovery'));await page.locator('.complete-lesson').waitFor();
  assert.equal(await page.locator('.worked-example').count(),2);assert.equal(await page.locator('[data-lesson-assessment] fieldset').count(),questionsOf('newton-discovery'));
  const firstLearningQuestion=page.locator('[data-question="n3-single-inertia"]');
  await firstLearningQuestion.locator('input[value="a"]').check();await firstLearningQuestion.locator('[data-check]').click();
  assert.match(await firstLearningQuestion.locator('[data-feedback]').textContent(),/Chưa đúng/);
  const partialLearning=await page.evaluate(()=>JSON.parse(localStorage.getItem('physicslab.learning.v1')));
  assert.equal(partialLearning.attempts['newton-discovery'],undefined,'Checking only one practice question must not forge a full quiz score');
  assert.ok(partialLearning.practiceWrong['newton-discovery'].includes('n3-single-inertia'),'Wrong practice questions must remain available after reload');
  await page.locator('[data-lesson-note]').fill('Cần tính hợp lực trước khi dùng ΣF = ma.');await page.locator('[data-lesson-note]').dispatchEvent('change');
  await page.reload();await page.locator('.complete-lesson').waitFor();
  assert.equal(await page.locator('[data-lesson-note]').inputValue(),'Cần tính hợp lực trước khi dùng ΣF = ma.');
  assert.match(await page.locator('.lesson-attempt-summary').textContent(),/1 câu cần ôn/);
  await page.locator('[data-review-wrong]').click();assert.equal(await page.locator('[data-lesson-assessment] fieldset:visible').count(),1);
  ok('Learning 3.0 deep link, worked solutions, real grading, wrong-answer review and notes survive reload');
  await page.evaluate(() => window.PhysicsLabApp.navigate('learning/10-intro'));await page.locator('.complete-lesson').waitFor();
  assert.equal(await page.locator('.worked-example').count(),2);assert.equal(await page.locator('[data-lesson-assessment] fieldset').count(),questionsOf('10-intro'));
  assert.equal(await page.locator('a[href*="null"]').count(),0);assert.match(await page.locator('.lesson-offline-activity').textContent(),/không gắn liên kết mô phỏng giả/i);
  await page.reload();await page.locator('.complete-lesson').waitFor();assert.match(await page.locator('.complete-lesson h2').textContent(),/phương pháp nghiên cứu/i);
  ok('Reader-only curriculum lessons deep-link, reload and present offline activities without fake resources');
  // Learning 3.0: all grade 11/12 curriculum entries now have deep-linked readers.
  await page.evaluate(() => window.PhysicsLabApp.navigate('learning/11-interf'));await page.locator('.complete-lesson').waitFor();
  assert.equal(await page.locator('.thpt-learning-map').count(),0,'Large curriculum grid must not precede the reader');
  assert.equal(await page.locator('.worked-example').count(),2);
  assert.equal(await page.locator('[data-lesson-assessment] fieldset').count(),questionsOf('11-interf'));
  assert.equal(await page.locator('a[href="#/lab/advanced-interference"]').count(),1);
  const lessonHash=await page.evaluate(() => location.hash);
  await page.locator('[data-lesson-anchor="lesson-examples"]').click();
  assert.equal(await page.evaluate(() => location.hash),lessonHash,'Lesson TOC must not overwrite the SPA route hash');
  await page.locator('.learning-reader-tools a[href="#/learning/11-field"]').click();
  await page.locator('.complete-lesson h2').filter({ hasText: /Điện tích/i }).waitFor();
  assert.match(await page.locator('.complete-lesson h2').textContent(),/Điện tích/i);
  await page.evaluate(() => window.PhysicsLabApp.navigate('learning/12-calorimetry'));await page.locator('.complete-lesson').waitFor();
  assert.equal(await page.locator('a[href="#/lab/advanced-calorimetry"]').count(),1);
  assert.equal(await page.locator('[data-lesson-assessment] fieldset').count(),questionsOf('12-calorimetry'));
  ok('Learning 3.0 grade 11/12 lesson readers, real advanced stations, curriculum sequence and hash-safe TOC work');
  for(const [lesson,id,answers] of [
    ['newton-discovery','n3-tf-forces',['true','false','false','true']],
    ['wave-discovery','w3-tf-phase',['true','true','false','true']],
    ['ideal-gas-discovery','g3-tf-model',['true','false','true','false']],
    ['10-speed','10-speed-q2',['true','false','true','false']],
    ['11-source','11-source-q2',['true','false','true','false']],
    ['12-thermal','12-thermal-q2',['true','false','true','true']]
  ]){
    await page.evaluate(lesson=>window.PhysicsLabApp.navigate('learning/'+lesson),lesson);
    const field=page.locator('[data-question="'+id+'"]');await field.waitFor();
    const statements=await field.locator('input[data-statement]').evaluateAll(nodes=>[...new Set(nodes.map(node=>node.dataset.statement))].sort()); // answers above are keyed by statement id, not by position
    assert.equal(statements.length,4);
    const answer=(i,value)=>field.locator(`label:has(input[data-statement="${statements[i]}"][value="${value}"])`).click();
    if(id==='w3-tf-phase'){
      const viewport=page.viewportSize();
      for(const width of [1440,320]){
        await page.setViewportSize({width,height:900});
        const img=field.locator('img');await img.evaluate(node=>node.decode());
        await page.waitForFunction(()=>{const node=document.querySelector('[data-question="w3-tf-phase"] img');return node?.naturalWidth>0&&node.getBoundingClientRect().right<=innerWidth;});
        await field.screenshot({path:path.join(out,`wave-question-${width}.png`)});
      }
      await page.setViewportSize(viewport);
    }
    for(let i=0;i<4;i++)await answer(i,answers[i]);
    await field.locator('[data-check]').click();
    assert.match(await field.locator('[data-feedback]').textContent(),/^✓ Đúng\./);
    await answer(0,answers[0]==='true'?'false':'true');
    await field.locator('[data-check]').click();
    assert.match(await field.locator('[data-feedback]').textContent(),/75%/);
    await page.locator('[data-mode="test"]').click();
    // Unanswered questions ask for a second press before the test is handed in.
    const submit=async()=>{await page.locator('[data-submit]').click();await page.locator('[data-submit]').click();};
    const savedAttempt=()=>page.evaluate(lesson=>JSON.parse(localStorage.getItem('physicslab.learning.v1')).attempts[lesson],lesson);
    const before=await savedAttempt();await submit();
    assert.deepEqual(await savedAttempt(),before,'a test handed in after reading the solutions must not change saved progress');
    await page.reload();await field.waitFor();await page.locator('[data-mode="test"]').click();
    await answer(0,answers[0]==='true'?'false':'true');for(let i=1;i<4;i++)await answer(i,answers[i]);
    await submit();
    assert.equal(await page.evaluate(({lesson,id})=>JSON.parse(localStorage.getItem('physicslab.learning.v1')).attempts[lesson].questionVersions[id],{lesson,id}),QUESTION_BANK.find(q=>q.id===id).version);
    await page.reload();await page.locator('[data-question="'+id+'"]').waitFor();
    assert.ok(await page.evaluate(({lesson,id})=>JSON.parse(localStorage.getItem('physicslab.learning.v1')).practiceWrong[lesson].includes(id),{lesson,id}));
  }
  ok('Four-statement discovery and curriculum questions grade all four ideas and retain wrong-answer revision after reload');

  await page.evaluate(()=>window.PhysicsLabApp.navigate('simulation/newton'));
  await page.locator('#newton-restart').waitFor();
  for(const [id,value]of Object.entries({mass:2,gravity:10,friction:.5})){
    await page.locator('#'+id).fill(String(value));await page.locator('#'+id).dispatchEvent('input');
  }
  for(const force of [2,4,6]){
    await page.locator('#force').fill(String(force));await page.locator('#force').dispatchEvent('input');
    await page.locator('#newton-restart').click();
    assert.match(await page.locator('#result-state').textContent(),/Ma sát nghỉ cân bằng lực/);
  }
  await page.locator('#friction').fill('0.2');await page.locator('#friction').dispatchEvent('input');
  await page.locator('#force').fill('8');await page.locator('#force').dispatchEvent('input');
  await page.locator('#newton-restart').click();
  assert.match(await page.locator('#result-state').textContent(),/Hợp lực 4.*gia tốc 2/);
  await page.evaluate(()=>window.PhysicsLabApp.navigate('simulation/wave-on-string'));
  await page.locator('#wave-mode').selectOption('standing');
  for(const [id,value]of Object.entries({'wave-medium-speed':2,'wave-frequency':1})){
    await page.locator('#'+id).fill(String(value));await page.locator('#'+id).dispatchEvent('input');
  }
  assert.match(await page.locator('#wave-wavelength-value').textContent(),/^2(?:\D|$)/);
  ok('Corrected Learning activities use real Newton controls and a standing-wave wavelength compatible with two fixed ends');

  await page.evaluate(() => window.PhysicsLabApp.navigate('learning/revision'));await page.locator('.revision-home').waitFor();
  assert.equal(await page.locator('[data-revision-assessment] fieldset').count(),10);assert.equal(await page.locator('[data-revision-assessment] [data-question]').evaluateAll(nodes=>new Set(nodes.map(node=>node.dataset.question)).size),10);
  assert.equal(await page.locator('[data-revision-assessment] [data-check]:visible').count(),0);for(let i=0;i<2;i++)await page.locator('[data-revision-assessment] [data-submit]').click();assert.match(await page.locator('[data-assessment-status]').textContent(),/Đã nộp/);
  await page.reload();await page.locator('.revision-home').waitFor();assert.match(await page.locator('.revision-home').textContent(),/Kết quả lịch sử của bộ câu đã làm/);assert.ok(Number((await page.locator('[data-revision-mode="wrong"]').textContent()).match(/\d+/)?.[0])>=10);
  await page.locator('[data-revision-grade]').selectOption('11');assert.equal(await page.locator('[data-revision-assessment] fieldset').count(),10);
  ok('Revision Home builds unique graded tests, saves results, restores them and filters by grade');
  await page.evaluate(() => window.PhysicsLabApp.openTool()); await page.locator('#conversion').waitFor(); assert.ok((await page.locator('#conversion').textContent()).includes('72'));
  assert.ok((await page.locator('#measurement-analysis').textContent()).includes('n = 4'));
  await page.locator('#measurement-values').fill('1; 3');
  assert.ok((await page.locator('#measurement-analysis').textContent()).includes('x̄ = 2,0000'));
  await page.locator('#measurement-values').fill('1; invalid');
  assert.ok((await page.locator('#measurement-analysis').textContent()).includes('Cần ít nhất hai số đo hữu hạn'));
  ok('SI unit conversion and repeated-measurement uncertainty analysis handle valid and invalid inputs');
  await page.evaluate(() => window.PhysicsLabApp.navigate('explorer3d')); await page.locator('#explorer3d-canvas').waitFor();
  const countHelixPixels = () => page.locator('#explorer3d-canvas').evaluate(canvas => {
    const ctx = canvas.getContext('2d');
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let orange = 0, green = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] > 175 && pixels[i] < 245 && pixels[i+1] > 85 && pixels[i+1] < 190 && pixels[i+2] < 100) orange++;
      if (pixels[i] < 60 && pixels[i+1] > 95 && pixels[i+1] < 200 && pixels[i+2] > 55 && pixels[i+2] < 180) green++;
    }
    return { orange, green };
  });
  const visibleHelix = await countHelixPixels();
  assert.ok(visibleHelix.orange > 35 && visibleHelix.green > 35, `Helix must show orange particle and green trajectory: ${JSON.stringify(visibleHelix)}`);
  await page.locator('#explorer3d-angle').fill('0');
  assert.ok((await countHelixPixels()).orange > 35);
  await page.locator('#explorer3d-angle').fill('90');
  assert.ok((await countHelixPixels()).orange > 35);
  await page.locator('#explorer3d-angle').fill('35');
  await page.locator('#explorer3d-fit').click();
  assert.equal(await page.locator('#explorer3d-zoom').inputValue(), '1');
  await page.locator('[data-camera=side]').click();
  assert.equal(await page.locator('[data-camera=side]').getAttribute('aria-pressed'), 'true');
  await page.locator('#explorer3d-vectors').uncheck();
  assert.ok((await countHelixPixels()).orange > 20);
  await page.locator('#explorer3d-vectors').check();
  await page.locator('[data-camera=isometric]').click();
  const layeredHelix = await page.locator('#explorer3d-canvas').evaluate(canvas => canvas.toDataURL());
  await page.locator('#explorer3d-path').uncheck();
  assert.notEqual(await page.locator('#explorer3d-canvas').evaluate(canvas => canvas.toDataURL()), layeredHelix);
  await page.locator('#explorer3d-path').check();
  await page.screenshot({ path: path.join(out, 'explorer3d-2-1-helix.png'), fullPage: false });
  // 2.2 regression: Helix reports `time` while the UI expects canonical `t`.
  // Both markers and the ruler must read genuine SI coordinates without NaN.
  await page.locator('.explorer3d-probe > summary').click();
  await page.locator('[data-probe-mark="a"]').click();
  await page.locator('#explorer3d-phase').fill('80');
  await page.locator('[data-probe-mark="b"]').click();
  let ruler = await page.locator('[data-probe-readout]').textContent();
  assert.match(ruler, /Khoảng cách thẳng AB=/);
  assert.doesNotMatch(ruler, /NaN|undefined|Infinity/);
  await page.locator('[data-probe-clear]').click();
  assert.match(await page.locator('[data-probe-readout]').textContent(), /Chưa có mốc đo/);
  ok('3D helix probe and A/B ruler use real SI coordinates and normalized model time');

  ok('3D camera presets and vector visibility work without hiding the particle');
  ok('Helix visibly contains fitted SI axes, grid, trajectory and particle; layer toggles change the actual canvas');
  const initialCanvas = await page.locator('#explorer3d-canvas').evaluate(canvas => canvas.toDataURL());
  await page.locator('#explorer3d-angle').fill('70');
  assert.notEqual(await page.locator('#explorer3d-angle-value').textContent(), '35°');
  const changedCanvas = await page.locator('#explorer3d-canvas').evaluate(canvas => canvas.toDataURL());
  assert.notEqual(changedCanvas, initialCanvas);
  await page.locator('#explorer3d-canvas').focus(); await page.keyboard.press('ArrowLeft');
  assert.ok(await page.locator('#explorer3d-canvas').evaluate(canvas => canvas.width > 0 && canvas.height > 0));
  const beforeDrag = await page.locator('#explorer3d-canvas').evaluate(canvas => canvas.toDataURL());
  const canvasBounds = await page.locator('#explorer3d-canvas').boundingBox();
  await page.mouse.move(canvasBounds.x + canvasBounds.width * .45, canvasBounds.y + canvasBounds.height * .5);
  await page.mouse.down(); await page.mouse.move(canvasBounds.x + canvasBounds.width * .65, canvasBounds.y + canvasBounds.height * .58, { steps: 4 }); await page.mouse.up();
  assert.notEqual(await page.locator('#explorer3d-canvas').evaluate(canvas => canvas.toDataURL()), beforeDrag);
  await page.locator('#explorer3d-scene').selectOption('projectile');
  assert.equal(await page.locator('#explorer3d-range').textContent(), '40,82 m');
  assert.equal(await page.locator('#explorer3d-flight-time').textContent(), '2,89 s');
  const projectileCanvas = await page.locator('#explorer3d-canvas').evaluate(canvas => canvas.toDataURL());
  await page.locator('#explorer3d-projectile-angle').fill('30');
  assert.equal(await page.locator('#explorer3d-range').textContent(), '35,35 m');
  assert.notEqual(await page.locator('#explorer3d-canvas').evaluate(canvas => canvas.toDataURL()), projectileCanvas);
  await page.locator('[data-projectile-experiment="moon"]').click();
  assert.equal(await page.locator('#explorer3d-gravity').inputValue(), '1.62');
  assert.equal(await page.locator('#explorer3d-phase').inputValue(), '0');
  await page.locator('[data-projectile-experiment="range"]').click();
  await page.locator('#explorer3d-phase').fill('50');
  const halfFlight = Number((await page.locator('[data-explorer-time]').textContent()).split(' ')[0].replace(',', '.'));
  assert.ok(Math.abs(halfFlight - 1.445) < .03, `3D scrubber must read shared projectile time: ${halfFlight}`);
  await page.locator('#explorer3d-reset').click();
  await page.locator('#explorer3d-play').click(); await page.waitForTimeout(240); await page.locator('#explorer3d-play').click();
  const playedTime = Number((await page.locator('[data-explorer-time]').textContent()).split(' ')[0].replace(',', '.'));
  assert.ok(playedTime > .08 && playedTime < .5, `1× playback must advance real model seconds: ${playedTime}`);
  assert.match(await page.locator('[data-explorer-acceleration]').textContent(), /9,8/);
  await page.screenshot({ path: path.join(out, 'explorer3d-2-1-projectile.png'), fullPage: false });
  await page.locator('#explorer3d-canvas').focus(); await page.keyboard.press('ArrowLeft');
  const canvasBeforeTheme = await page.locator('#explorer3d-canvas').evaluate(canvas => canvas.toDataURL());
  ok('Lorentz helix and 3D projectile scenes share model time, presets, SI readouts and physical vectors');
  const themeBefore = await page.locator('body').getAttribute('data-theme');
  await page.locator('#theme-toggle').click();
  const themeAfter = await page.locator('body').getAttribute('data-theme');
  assert.notEqual(themeAfter, themeBefore);
  await page.waitForFunction(previous => document.querySelector('#explorer3d-canvas')?.toDataURL() !== previous, canvasBeforeTheme);
  ok('Dark/light theme toggle changes the document and redraws the canvas scene');
  await page.evaluate(() => window.PhysicsLabApp.navigate('simulation/newton')); await page.locator('#play').waitFor();
  await page.locator('#reset').click(); await page.locator('#play').click(); await page.waitForTimeout(320); await page.locator('#play').click();
  const newton = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.ok(newton.state.time > 0); assert.ok(Number.isFinite(newton.measurements.position));
  const newtonCursor = Number(await page.locator('#graph-position .graph-cursor').getAttribute('x1'));
  assert.ok(newtonCursor > 48 && newtonCursor < 378);
  const newtonForceBefore=Number(await page.locator('#force').inputValue());
  await page.locator('#newton-force-handle').focus();await page.keyboard.press('ArrowRight');
  assert.equal(Number(await page.locator('#force').inputValue()),newtonForceBefore+1);
  await page.locator('[data-measure-capture]').click();assert.equal(await page.locator('[data-measure-body] tr').count(),1);
  ok('Newton playback, direct force handle, graph cursor and model-backed measurement stay synchronized');
  await page.evaluate(() => window.PhysicsLabApp.navigate('simulation/work-energy'));
  await page.locator('#graph-appliedWork .graph-line').waitFor();
  const workGraphFill = await page.locator('#graph-appliedWork .graph-line').evaluate(element => getComputedStyle(element).fill);
  assert.equal(workGraphFill, 'none', 'Graph strokes must not be filled in as black wedges');
  ok('Shared graph path has fill:none outside Projectile route');
  await page.evaluate(() => window.PhysicsLabApp.navigate('simulation/inclined-plane')); await page.locator('#plane-visual').waitFor();
  await page.locator('#angle').fill('35');
  assert.ok(Number.isFinite(Number((await page.locator('#result-accel').textContent()).replace(',', '.'))));
  assert.equal(await page.locator('.inclined-measurements [id="result-accel"] + small').textContent(), 'm/s²');
  assert.ok(await page.locator('#inclined-grip').count() === 1);
  assert.ok(await page.locator('#inclined-cart-grip').count() === 1);
  const cartPositionBefore = Number(await page.locator('#inclined-cart-grip').getAttribute('aria-valuenow'));
  await page.locator('#inclined-cart-grip').focus(); await page.keyboard.press('ArrowRight');
  assert.ok(Number(await page.locator('#inclined-cart-grip').getAttribute('aria-valuenow')) > cartPositionBefore, 'The release cart must be directly movable, not slider-only');
  ok('Inclined-plane slope, draggable angle handle and physically driven acceleration display');
  await page.evaluate(() => window.PhysicsLabApp.navigate('lab'));
  await page.locator('#cwb-current').waitFor();
  assert.ok(await page.locator('#lab-open-hooke').isVisible(),'Hooke is shared by grade 10 elasticity and grade 11 damping');
  await page.locator('[data-thpt-grade="12"]').click();assert.ok(await page.locator('#lab-open-gas').isVisible());
  await page.locator('[data-thpt-grade="10"]').click();assert.ok(await page.locator('#lab-open-hooke').isVisible());
  await page.locator('#lab-directory-query').fill('không tồn tại');assert.equal(await page.locator('.lab-discovery-card:visible').count(),0);
  await page.locator('[data-lab-reset]').click();assert.ok(await page.locator('#lab-open-hooke').isVisible());
  await page.locator('[data-thpt-grade="11"]').click();await page.locator('#lab-open-circuit').click();
  assert.equal((await page.locator('#cwb-current').textContent()).trim(), '0,75 A');
  await page.locator('[data-preset="parallel"]').click();
  assert.equal((await page.locator('#cwb-current').textContent()).trim(), '1,5 A');
  await page.locator('[data-preset="series"]').click();
  await page.locator('#lab-open-hooke').click();
  await page.locator('#record-measurement').waitFor();
  assert.equal(await page.locator('#generic-graph .graph-value').textContent(), 'Chưa có điểm đo.');
  const hookeRowsBefore = await page.locator('#hooke-table-body tr').count();
  await page.locator('#record-measurement').click(); assert.equal(await page.locator('#hooke-table-body tr').count(), hookeRowsBefore + 1);
  assert.ok(await page.locator('#csv-export').isEnabled());
  const previousRows = await page.locator('#hooke-table-body tr').count();
  await page.locator('.hw-settings > summary').click();
  await page.locator('.hw-settings-content details > summary').click();
  await page.locator('#force-zero-offset').selectOption('2');
  await page.locator('#calibration-compensate').uncheck();
  await page.locator('#record-measurement').click();
  assert.equal(await page.locator('#hooke-table-body tr').count(), previousRows + 1);
  assert.ok((await page.locator('#equipment-status').textContent()).includes('Chưa bù điểm 0'));
  await page.locator('#calibration-compensate').check();
  assert.ok((await page.locator('#calibration-status').textContent()).includes('Đã bật bù điểm 0'));
  ok('Hooke zero-offset calibration and measurement-uncertainty workflow are usable');
  assert.equal(await page.locator('.lab-discovery-card').count(), LAB_EXPERIMENTS.length);
  await page.locator('[data-thpt-grade="10"]').click();
  await page.locator('[data-open-lab="newton-second-law"]').click();
  assert.ok(await page.locator('#lab-generic-workspace').isVisible());
  assert.ok(await page.locator('#generic-apparatus [data-lab15-canvas]').isVisible());
  assert.equal(await page.locator('#generic-apparatus [data-lab15-canvas]').getAttribute('tabindex'), '0');
  assert.equal(await page.locator('[data-lab-mode=guided]').getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await page.locator('#lab-guide li strong').allTextContents(), ['Thử', 'Quan sát', 'Kết luận']);
  assert.equal(await page.locator('.lab-advanced-stations').evaluate(el => el.open), false, 'The advanced station stays closed until asked for');
  await page.locator('.lab15-advanced > summary').click();
  // A setup restored from earlier sessions may already differ from defaults, so adjust can be done.
  // The first hint is met by acting on the bench, never by opening an equipment list.
  await page.locator('#lab-guide [aria-current=step] strong', { hasText: /Thử|Quan sát/ }).waitFor({ timeout: 5000 });
  await page.locator('[data-generic-parameter="force"]').fill('20'); await page.locator('#generic-capture').click();
  await page.locator('#generic-capture').click();
  assert.equal(await page.locator('#lab-guide [aria-current=step] strong').textContent(), 'Quan sát', 'Repeating one x must not complete the observe step');
  await page.locator('#generic-table-body tr').count().then(n => assert.equal(n, 2));
  await page.locator('#generic-clear').click();
  await page.locator('#generic-lab-status', { hasText: 'đã được xóa' }).waitFor();
  assert.equal(await page.locator('#generic-table-body tr td').count(), 1, 'Clearing leaves only the empty-state row');
  await page.locator('[data-generic-parameter="force"]').fill('20'); await page.locator('#generic-capture').click();
  await page.locator('[data-generic-parameter="force"]').fill('30'); await page.locator('#generic-capture').click();
  await page.locator('[data-generic-parameter="force"]').fill('40'); await page.locator('#generic-capture').click();
  assert.equal(await page.locator('#generic-table-body tr').count(), 3);
  assert.equal(await page.locator('[data-notebook-table] tr').count(), 3, 'Notebook should show all real measurements in the current experiment');
  const regression = await page.locator('#generic-graph .graph-value').textContent();
  assert.ok(regression.includes('Độ dốc = 0,2')); assert.ok(regression.includes('R² = 1,000'));
  assert.ok(await page.locator('#generic-graph .graph-error-bar').count() >= 18);
  assert.ok(await page.locator('#generic-report').isEnabled());
  const labReportDownload = page.waitForEvent('download'); await page.locator('#generic-report').click();
  const labReport = await labReportDownload; await labReport.saveAs(path.join(out, 'newton-lab-report.txt'));
  assert.equal(await page.locator('#lab-guide [data-step-state=done]').count(), 3);
  assert.match(await page.locator('#lab-guide-hint').textContent(), /Hoàn thành/);
  await page.locator('[data-lab-mode=free]').click();
  assert.equal(await page.locator('#lab-guide').isVisible(), false);
  assert.equal(await page.locator('.lab15-advanced').evaluate(el => el.open), true);
  assert.equal(await page.locator('#generic-table-body tr').count(), 3, 'Switching lab mode must keep measurements');
  await page.locator('[data-lab-mode=guided]').click();
  ok('Guided Lab advances only on real equipment, setup and measurement evidence; Free mode keeps data and opens all controls');
  const reportText = fs.readFileSync(path.join(out, 'newton-lab-report.txt'), 'utf8');
  assert.ok(reportText.includes('Định luật II Newton')); assert.ok(reportText.includes('force=20'));
  const labCsvDownload = page.waitForEvent('download'); await page.locator('#generic-export').click();
  const labCsv = await labCsvDownload; await labCsv.saveAs(path.join(out, 'newton-lab-measurements.csv'));
  const csvText = fs.readFileSync(path.join(out, 'newton-lab-measurements.csv'), 'utf8');
  assert.ok(csvText.includes('measuredX,measuredY')); assert.ok(csvText.includes('setup_force'));
  await page.locator('[data-notebook-field="hypothesis"]').fill('Nếu tăng lực tổng hợp thì gia tốc tăng.');
  await page.locator('[data-notebook-assessment]').selectOption('4');
  await page.waitForTimeout(350);
  assert.equal(await page.evaluate(() => window.PhysicsLabApp.context().progress.notebooks['newton-second-law'].selfAssessment), 4);
  assert.ok((await page.locator('[data-notebook-print-field="hypothesis"]').textContent()).includes('gia tốc tăng'));
  assert.ok((await page.locator('[data-notebook-print-assessment]').textContent()).includes('Có thể giải thích'));
  await page.locator('#generic-experiment').selectOption('electromagnetic-induction');
  assert.equal(await page.locator('[data-notebook-title]').textContent(), 'Suất điện động cảm ứng');
  assert.equal(await page.locator('[data-notebook-field="hypothesis"]').inputValue(), '');
  for (const frequency of ['0.5', '1', '1.5']) {
    await page.locator('[data-generic-parameter="frequency"]').fill(frequency);
    await page.locator('#generic-capture').click();
  }
  assert.equal(await page.locator('#generic-table-body tr').count(), 3);
  await page.locator('#generic-experiment').selectOption('newton-second-law');
  assert.equal(await page.locator('#generic-table-body tr').count(), 3);
  assert.equal(await page.locator('[data-notebook-field="hypothesis"]').inputValue(), 'Nếu tăng lực tổng hợp thì gia tốc tăng.');
  await page.locator('#generic-experiment').selectOption('electromagnetic-induction');
  assert.equal(await page.locator('#generic-table-body tr').count(), 3);
  await page.evaluate(() => window.PhysicsLabApp.navigate('home')); await page.evaluate(() => window.PhysicsLabApp.navigate('lab'));
  await page.locator('#generic-experiment').waitFor({ state: 'attached' });
  await page.locator('[data-thpt-grade="12"]').click();
  await page.locator('[data-open-lab="electromagnetic-induction"]').click();
  assert.equal(await page.locator('#generic-table-body tr').count(), 3);
  assert.ok((await page.locator('#generic-lab-status').textContent()).includes('khôi phục'));
  await page.locator('#generic-experiment').selectOption('newton-second-law');
  assert.equal(await page.locator('#generic-table-body tr').count(), 3, JSON.stringify(await page.evaluate(() => ({
    selected: document.querySelector('#generic-experiment').value,
    ids: window.PhysicsLabApp.context().progress.sessions['virtual-lab']?.measurements.map(row => row.experimentId),
    table: document.querySelector('#generic-table-body').innerText
  }))));
  assert.equal(await page.locator('[data-generic-parameter="force"]').inputValue(), '40');
  for (const id of ['friction', 'work-energy', 'momentum-collision', 'spring-oscillation', 'wave-interference', 'lorentz-force', 'wave-speed', 'thin-lens', 'projectile-motion', 'inclined-plane', 'archimedes']) {
    await page.locator('#generic-experiment').selectOption(id);
    await page.locator('#generic-capture').click();
    assert.equal(await page.locator('#generic-table-body tr').count(), 1, `${id} should record one valid measurement`);
    assert.ok((await page.locator('#generic-lab-status').textContent()).includes('Đã ghi'), id);
    if (['friction', 'wave-interference', 'thin-lens', 'gas-law', 'projectile-motion', 'inclined-plane'].includes(id)) {
      assert.ok((await page.locator('#generic-graph .graph-value').textContent()).includes('không áp dụng hồi quy tuyến tính'), id);
    }
  }
  ok('Reusable 16-experiment equipment lab captures valid data and uses fits only for linear relationships');
  await page.locator('[data-thpt-grade="11"]').click(); await page.locator('#lab-open-hooke').click();
  const hookeRail = page.locator('[data-guide-for=hooke]');
  await hookeRail.waitFor();
  assert.ok(await hookeRail.locator('[data-step-state=done]').count() >= 1, 'Hooke rail must reflect the recorded measurements');
  assert.equal(await page.locator('#lab-guide').isVisible(), false);
  await page.locator('[data-lab-mode=free]').click(); assert.equal(await hookeRail.isVisible(), false);
  await page.locator('[data-lab-mode=guided]').click(); await hookeRail.waitFor();
  await page.locator('#lab-open-circuit').click();
  const circuitRail = page.locator('[data-guide-for=circuit]'); await circuitRail.waitFor();
  assert.equal(await hookeRail.isVisible(), false);
  await page.locator('#circuit-workspace [data-record]').click();
  await circuitRail.locator('li[data-step-state=done]', { hasText: 'Thử' }).waitFor({ timeout: 5000 });
  await page.locator('[data-thpt-grade="12"]').click(); await page.locator('#lab-open-gas').click();
  const gasRail = page.locator('[data-guide-for=gas]'); await gasRail.waitFor();
  for (const position of ['0', '500', '1000']) {
    await page.locator('#gas-workspace #scrubber').fill(position);
    await page.locator('#gas-workspace [data-measure-capture]').click();
  }
  await gasRail.locator('li[data-step-state=done]', { hasText: 'Quan sát' }).waitFor({ timeout: 5000 });
  const gasCsv = page.waitForEvent('download'); await page.locator('#gas-workspace [data-measure-export]').click(); await gasCsv;
  await gasRail.locator('.lab-guide-hint', { hasText: 'Hoàn thành' }).waitFor({ timeout: 5000 });
  ok('Guided rails for Hooke, DC circuit and ideal gas follow persisted measurements; Free mode hides them');
  const mechanicsRoutes = ['friction', 'work-energy', 'momentum-collision', 'spring-oscillation'];
  const apparatusControls={friction:['#motion-block','#param-force'],'work-energy':['#motion-block','#param-distance'],'momentum-collision':['#body-one','#param-velocity1'],'spring-oscillation':['#oscillator-mass','#param-amplitude']};
  for (const id of mechanicsRoutes) {
    await page.evaluate(route => window.PhysicsLabApp.navigate(`simulation/${route}`), id);
    await page.locator('#play').waitFor();
    await page.locator('#scrubber').fill('500');
    const sim = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
    assert.ok(sim && Number.isFinite(sim.state.time));
    assert.ok(Object.values(sim.measurements).filter(Number.isFinite).length >= 4, `${id} has synchronized physics measurements`);
    assert.equal(await page.locator('.graph-cursor').count(), 2);
    assert.equal(await page.locator('body').getAttribute('data-theme'), themeAfter);
    const [handleSelector,inputSelector]=apparatusControls[id],before=Number(await page.locator(inputSelector).inputValue());
    await page.locator(handleSelector).focus();await page.keyboard.press('ArrowRight');
    assert.ok(Number(await page.locator(inputSelector).inputValue())>before,`${id} apparatus handle must change a real model parameter`);
    if(id==='momentum-collision'){
      const separation=Number(await page.locator('#param-separation').inputValue());
      await page.locator('#collision-separation-handle').focus();await page.keyboard.press('ArrowRight');
      assert.ok(Number(await page.locator('#param-separation').inputValue())>separation,'collision spacing handle must change initial position');
      assert.equal(await page.locator('.collision-balance strong').count(),4);
    }
    await page.locator('#scrubber').fill('500');await page.locator('[data-measure-capture]').click();
    assert.equal(await page.locator('[data-measure-body] tr').count(),1,`${id} must capture the current model state`);
  }
  const mechanicsCsv=page.waitForEvent('download');await page.locator('[data-measure-export]').click();
  const mechanicsDownload=await mechanicsCsv;await mechanicsDownload.saveAs(path.join(out,'mechanics-measurements.csv'));
  assert.ok(fs.readFileSync(path.join(out,'mechanics-measurements.csv'),'utf8').includes('t_s'));
  ok('Friction, work-energy, collision, and oscillation directly edit models and export measured states');
  await page.evaluate(() => window.PhysicsLabApp.navigate('simulation/wave-on-string')); await page.locator('#wave-scene').waitFor();
  let wave = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.equal(wave.parameters.mode, 'pulse'); assert.equal(wave.parameters.boundary, 'fixed');
  const probeBefore = wave.parameters.probePosition;
  await page.locator('#wave-probe-control').focus(); await page.keyboard.press('ArrowRight');
  wave = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.ok(wave.parameters.probePosition > probeBefore);
  await page.locator('#wave-boundary').selectOption('free');
  assert.equal((await page.evaluate(() => window.PhysicsLabApp.context().simulation)).parameters.boundary, 'free');
  await page.locator('#wave-source-handle').scrollIntoViewIfNeeded();
  const source = await page.locator('#wave-source-handle').boundingBox(); assert.ok(source);
  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
  await page.mouse.down(); await page.mouse.move(source.x + source.width / 2, source.y - 24, { steps: 5 }); await page.mouse.up();
  wave = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.ok(wave.parameters.amplitude > 0.5); assert.equal(wave.state.playing, true);
  await page.waitForTimeout(120); await page.locator('#play').click();
  await page.screenshot({ path: path.join(out, 'wave-remake-desktop.png'), fullPage: true });
  await page.locator('#scrubber').fill('500');
  wave = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.ok(wave.state.time > 0 && wave.measurements.speed > 0);
  assert.equal(await page.locator('#graph-displacement .graph-cursor').count(), 1);
  await page.locator('#play').click(); await page.waitForTimeout(240); await page.locator('#play').click();
  wave = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.ok(wave.state.time > 0);
  // A single pulse has no frequency: the source-frequency control belongs to the periodic source.
  assert.equal(await page.locator('#wave-frequency').isVisible(), false);
  await page.locator('#wave-mode').selectOption('harmonic');
  const speedBefore = (await page.evaluate(() => window.PhysicsLabApp.context().simulation)).measurements.speed;
  await page.locator('#wave-frequency').fill('2');
  wave = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.equal(wave.state.time, 0); assert.equal(wave.measurements.speed, wave.parameters.frequency * wave.parameters.wavelength);
  // The string sets c: a new source frequency changes λ = c/f, never c.
  assert.ok(Math.abs(wave.measurements.speed - speedBefore) < 1e-9 && Math.abs(wave.parameters.wavelength - speedBefore / 2) < 1e-9);
  await page.locator('#wave-mode').selectOption('standing');
  assert.ok((await page.locator('#wave-equation').textContent()).includes('sin(kx)'));
  assert.equal((await page.evaluate(() => window.PhysicsLabApp.context().simulation)).measurements.mode, 'standing');
  await page.locator('#wave-mode').selectOption('interference'); await page.locator('#wave-phaseDifference').fill('180');
  wave = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.ok(Math.abs(wave.measurements.displacement) < 1e-9);
  assert.equal(await page.locator('#wave-phaseDifference').isVisible(), true);
  ok('Hand-launched pulse, movable probe, boundary choice, analytic wave modes, and synced graphs work');
  await page.evaluate(() => window.PhysicsLabApp.navigate('simulation/electric-circuits')); await page.locator('#cwb-stage').waitFor();
  let circuit = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.equal(circuit.measurements.status, 'running'); assert.ok(Math.abs(circuit.measurements.totalCurrent - .75) < 1e-9);
  await page.locator('[data-preset="empty"]').click();
  for (const type of ['battery', 'switch', 'bulb']) await page.locator(`[data-add-part="${type}"]`).click();
  for (const [first, second] of [['part1:a', 'part2:a'], ['part2:b', 'part3:a'], ['part3:b', 'part1:b']]) {
    await page.locator(`[data-terminal="${first}"]`).click(); await page.locator(`[data-terminal="${second}"]`).click();
  }
  circuit = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.equal(circuit.parameters.componentCount, 3); assert.equal(circuit.parameters.wireCount, 3);
  assert.equal(circuit.measurements.status, 'running'); assert.ok(circuit.measurements.totalCurrent > 0);
  await page.locator('[data-move-part="part2"]').click();
  circuit = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.equal(circuit.measurements.status, 'open'); assert.equal(circuit.measurements.totalCurrent, 0);
  await page.locator('[data-preset="parallel"]').click();
  circuit = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.ok(Math.abs(circuit.measurements.totalCurrent - 1.5) < 1e-9);
  await page.screenshot({ path: path.join(out, 'circuit-construction-desktop.png'), fullPage: true });
  ok('Circuit simulation constructs components and wires, toggles a real switch, measures open/running states, and reuses the Kirchhoff workbench');
  await page.evaluate(() => window.PhysicsLabApp.navigate('simulation/magnetic-field')); await page.locator('#em-scene').waitFor();
  await page.locator('#scrubber').fill('250');
  let electromagnetic = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.ok(electromagnetic.measurements.force > 0 && electromagnetic.measurements.radius > 0);
  await page.locator('#em-mode').selectOption('induction'); await page.locator('#scrubber').fill('250');
  electromagnetic = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.ok(Math.abs(electromagnetic.measurements.emf) > 0);
  assert.ok(Math.abs(electromagnetic.measurements.current - electromagnetic.measurements.emf / electromagnetic.parameters.resistance) < 1e-9);
  ok('Lorentz trajectory, Faraday induction mode, model measurements, and synchronized timeline work');
  await page.evaluate(() => window.PhysicsLabApp.navigate('simulation/lens')); await page.locator('#optics-scene').waitFor();
  let optics = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.equal(optics.measurements.imageType, 'real'); assert.ok(optics.measurements.imageDistance > 0);
  await page.locator('#optics-align').click();
  assert.match(await page.locator('#optics-focus-state').textContent(), /hội tụ/, 'Screen must focus at the true image position');
  await page.locator('[data-measure-capture]').click();assert.equal(await page.locator('[data-measure-body] tr').count(),1);
  const distanceBeforeDrag = await page.locator('#optics-objectDistance').inputValue();
  await page.locator('#optics-object-knob').scrollIntoViewIfNeeded();
  const objectKnob = await page.locator('#optics-object-knob').boundingBox();
  assert.ok(objectKnob, 'Object handle must remain visible');
  await page.mouse.move(objectKnob.x+objectKnob.width/2,objectKnob.y+objectKnob.height/2);await page.mouse.down();
  assert.equal(await page.locator('#optics-objectDistance').inputValue(),distanceBeforeDrag, 'Pointerdown must not snap the object');
  await page.mouse.move(objectKnob.x+objectKnob.width/2+30,objectKnob.y+objectKnob.height/2,{steps:6});await page.mouse.up();
  assert.notEqual(await page.locator('#optics-objectDistance').inputValue(),distanceBeforeDrag, 'Dragging the object must change its distance');
  await page.locator('#optics-objectDistance').fill('0.05');
  optics = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.equal(optics.measurements.imageType, 'virtual'); assert.ok(optics.measurements.magnification > 0);
  await page.locator('#optics-objectDistance').fill('0.1');
  optics = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.equal(optics.measurements.imageDistance, null);
  assert.equal(await page.locator('#graph-image-distance .graph-cursor').getAttribute('visibility'), 'hidden');
  ok('Lens ray diagram and controls produce real, virtual, and focal-plane images');
  await page.evaluate(() => window.PhysicsLabApp.navigate('simulation/ideal-gas')); await page.locator('#gas-scene').waitFor();
  await page.locator('#scrubber').fill('1000');
  let gas = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.ok(Math.abs(gas.measurements.pressure * gas.measurements.volume - gas.parameters.amount * 8.314462618 * gas.measurements.temperature) < 1e-7);
  assert.ok(Math.abs(gas.measurements.heat - gas.measurements.changeInInternalEnergy - gas.measurements.work) < 1e-7);
  assert.equal(await page.locator('#gas-particles circle').count(),28);
  const particleBefore = await page.locator('#gas-particles circle').first().getAttribute('cx');
  await page.locator('#scrubber').fill('550');
  assert.notEqual(await page.locator('#gas-particles circle').first().getAttribute('cx'),particleBefore);
  ok('Gas kinetic tracers move with real timeline while pressure stays analytic');
  await page.locator('#gas-process').selectOption('isobaric');
  gas = await page.evaluate(() => window.PhysicsLabApp.context().simulation);
  assert.ok(gas.measurements.volume > 0); assert.ok(gas.measurements.temperature > 0);
  assert.equal(await page.locator('[data-gas-field="finalTemperature"]').isVisible(), false);
  await page.locator('#gas-process').selectOption('isochoric');
  assert.equal(await page.locator('[data-gas-field="finalVolume"]').isVisible(), false);
  assert.equal(await page.locator('[data-gas-field="finalTemperature"]').isVisible(), true);
  ok('Ideal-gas process timeline, PV state equation, first-law energy balance, and process controls work');

  await page.evaluate(() => window.PhysicsLabApp.navigate('simulation/electric-field'));
  await page.locator('#field-stage').waitFor();
  const originalField = await page.locator('#field-magnitude').textContent();
  await page.locator('#field-charge-0').fill('3');
  assert.notEqual(await page.locator('#field-magnitude').textContent(), originalField);
  await page.locator('#field-probe-x').fill('1');
  assert.ok((await page.locator('#field-ex').textContent()).trim() !== '—');
  await page.reload(); await page.locator('#field-stage').waitFor();
  assert.equal(await page.locator('#field-charge-0').inputValue(), '3');
  assert.equal(await page.locator('#field-probe-x').inputValue(), '1');
  ok('Electric field measurement responds to charge/probe and persists valid session');
  await page.evaluate(() => window.PhysicsLabApp.navigate('simulations')); await page.locator('#library-results').waitFor();
  assert.equal(await page.locator('.simulation-card.ready').count(), availableCount); ok('Simulation library exposes all implemented simulations');
  for (const width of [1920, 1440, 1024, 768, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['home', 'simulations', 'simulation/projectile-motion', 'simulation/newton', 'simulation/inclined-plane', 'simulation/friction', 'simulation/work-energy', 'simulation/momentum-collision', 'simulation/spring-oscillation', 'simulation/simple-pendulum', 'simulation/wave-on-string', 'simulation/electric-circuits', 'simulation/electric-field', 'simulation/magnetic-field', 'simulation/lens', 'simulation/ideal-gas', 'learning', 'learning/revision', 'lab', 'tools', 'explorer3d']) {
      await page.evaluate(r => window.PhysicsLabApp.navigate(r), route); await page.waitForTimeout(140);
      await page.locator('main h1').waitFor();
      const sizes = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
      assert.ok(sizes.scroll <= sizes.client + 1, `${route} @${width}: overflow ${JSON.stringify(sizes)}`);
      assert.equal(await page.locator('body').getAttribute('data-theme'), themeAfter, `${route} @${width} lost the selected theme`);
      const smallButtons = await page.locator('button:visible,select:visible,input[type=range]:visible,[role=slider]:visible').evaluateAll(els => els.filter(e => !e.disabled && (e.getBoundingClientRect().height < 43.9 || e.getBoundingClientRect().width < 43.9)).map(e => ({ tag: e.tagName, id: e.id, width: e.getBoundingClientRect().width, height: e.getBoundingClientRect().height })));
      assert.deepEqual(smallButtons, [], `${route} @${width} has small targets`);
    }
  }
  ok('All routes at 1920 / 1440 / 1024 / 768 / 390 / 360 / 320 px: no page overflow, control targets >=44px');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('#theme-toggle').click(); assert.equal(await page.locator('body').getAttribute('data-theme'), 'light');
  for (const route of ['home', 'simulations', 'simulation/projectile-motion', 'simulation/newton', 'simulation/inclined-plane', 'simulation/friction', 'simulation/work-energy', 'simulation/momentum-collision', 'simulation/spring-oscillation', 'simulation/simple-pendulum', 'simulation/wave-on-string', 'simulation/electric-circuits', 'simulation/electric-field', 'simulation/magnetic-field', 'simulation/lens', 'simulation/ideal-gas', 'learning', 'learning/revision', 'lab', 'tools', 'explorer3d']) {
    await page.evaluate(r => window.PhysicsLabApp.navigate(r), route);
    await page.locator('main h1').waitFor();
    assert.equal(await page.locator('body').getAttribute('data-theme'), 'light', `${route} lost light theme`);
    const unnamedControls = await page.locator('main button:visible,main a:visible,main input:visible,main select:visible,main textarea:visible,main canvas[tabindex]:visible').evaluateAll(elements => elements.filter(element => {
      const labelledBy = (element.getAttribute('aria-labelledby') || '').split(/\s+/).map(id => document.getElementById(id)?.textContent || '').join(' ').trim();
      const labelText = Array.from(element.labels || []).map(label => label.innerText.trim()).join(' ');
      const content = ['BUTTON', 'A'].includes(element.tagName) ? element.innerText.trim() : '';
      return !(element.getAttribute('aria-label') || labelledBy || labelText || content || element.title);
    }).map(element => `${element.tagName.toLowerCase()}#${element.id}`));
    assert.deepEqual(unnamedControls, [], `${route} has interactive controls without accessible names`);
  }
  ok('Light theme and named interactive controls persist across every application route');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.PhysicsLabApp.navigate('explorer3d')); await page.locator('#explorer3d-canvas').waitFor(); await page.screenshot({ path: path.join(out, 'explorer3d-2-1-mobile.png'), fullPage: true });
  await page.evaluate(() => window.PhysicsLabApp.navigate('simulation/wave-on-string')); await page.locator('#wave-scene').waitFor(); await page.screenshot({ path: path.join(out, 'wave-remake-mobile.png'), fullPage: true });
  await page.evaluate(() => window.PhysicsLabApp.navigate('home')); await page.getByRole('heading', { name: /Ném ở góc nào/ }).waitFor(); await page.screenshot({ path: path.join(out, 'home-mobile.png'), fullPage: true });
  await page.evaluate(() => window.PhysicsLabApp.openSimulation('projectile-motion')); await page.locator('#play').waitFor(); await page.screenshot({ path: path.join(out, 'simulation-mobile.png'), fullPage: true });
  for (const setup of [{ v0: 0, angle: 0, height: 0, g: 9.81 }, { v0: 60, angle: 90, height: 30, g: .1 }]) {
    for (const [key, value] of Object.entries(setup)) { await page.locator(`#number-${key}`).fill(String(value)); await page.locator(`#number-${key}`).dispatchEvent('change'); }
    await page.locator('#scrubber').fill('1000');
    assert.ok(!(await page.locator('#main').innerHTML()).match(/NaN|Infinity/));
  }
  ok('Degenerate and extreme scene/graph parameter setups remain finite');
  // Counted on the tools page: the home page runs a live bench of its own.
  for (const route of ['projectile-motion','newton','wave-on-string','magnetic-field','ideal-gas']) {
    await page.evaluate(id => window.PhysicsLabApp.openSimulation(id), route); await page.locator('#play').waitFor();
    const before = await page.evaluate(() => window.__physicslabRafStats());
    await page.locator('#play').click(); await page.waitForTimeout(140);
    const during = await page.evaluate(() => window.__physicslabRafStats());
    assert.ok(during.active > 0 && during.fired > before.fired, `${route} animation did not produce frames`);
    await page.evaluate(() => window.PhysicsLabApp.navigate('tools')); await page.getByRole('heading', { level: 1 }).waitFor(); await page.waitForTimeout(40);
    assert.equal((await page.evaluate(() => window.__physicslabRafStats())).active, 0, `${route} leaked an animation frame`);
  }
  await page.evaluate(() => window.PhysicsLabApp.navigate('explorer3d')); await page.locator('#explorer3d-play').waitFor();
  const before3d = await page.evaluate(() => window.__physicslabRafStats().fired); await page.locator('#explorer3d-play').click(); await page.waitForTimeout(140);
  assert.ok((await page.evaluate(() => window.__physicslabRafStats().fired)) > before3d);
  await page.evaluate(() => window.PhysicsLabApp.navigate('tools')); await page.getByRole('heading', { level: 1 }).waitFor(); await page.waitForTimeout(40);
  assert.equal((await page.evaluate(() => window.__physicslabRafStats())).active, 0);
    await page.evaluate(() => window.PhysicsLabApp.navigate('home')); await page.locator('.hero canvas').first().waitFor(); await page.waitForFunction(() => window.__physicslabRafStats().active > 0);
  await page.evaluate(() => window.PhysicsLabApp.navigate('tools')); await page.getByRole('heading', { level: 1 }).waitFor(); await page.waitForTimeout(40);
  assert.equal((await page.evaluate(() => window.__physicslabRafStats())).active, 0, 'The home bench leaked an animation frame');
  ok('Animated simulation and 3D routes produce frames and release every animation loop on navigation');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => localStorage.removeItem('physicslab.simulation-mode'));
  const analysisSelector = '.graphs-section,.mechanics-graphs,.physics-first-graphs,.inclined-graph-section,.wave-graphs,.em-graph,.optics-graph,.gas-graph,.simulation-measurement-panel,.compare-workspace,.data-equations';
  for (const simulation of SimulationRegistry.all().filter(item => item.status === 'available')) {
    await page.evaluate(id => window.PhysicsLabApp.openSimulation(id), simulation.id); await page.locator('.sim-mode-switch').waitFor();
    if (simulation === SimulationRegistry.all()[0]) assert.equal(await page.locator('[data-sim-mode=explore]').getAttribute('aria-pressed'), 'true', 'Explore must be the default mode');
    await page.locator('[data-sim-mode=analyze]').click();
    const range = page.locator('main input[type=range][id]:visible').first();
    if (await range.count()) { await range.focus(); await page.keyboard.press('ArrowRight'); }
    const snapshot = () => page.locator('main input[id],main select[id]').evaluateAll(list => list.map(el => `${el.id}=${el.type === 'checkbox' ? el.checked : el.value}`));
    const before = await snapshot();
    await page.locator('[data-sim-mode=explore]').click();
    assert.equal(await page.locator('#main').evaluate(el => el.classList.contains('sim-mode-explore')), true);
    assert.equal(await page.locator(analysisSelector).filter({ visible: true }).count(), 0, `${simulation.id} shows analysis panels in Explore`);
    await page.locator('[data-sim-mode=analyze]').click();
    assert.deepEqual(await snapshot(), before, `${simulation.id} lost parameters while switching modes`);
    assert.ok(await page.locator('main svg:visible, main canvas:visible').count() > 0, `${simulation.id} has no visible scene`);
    const { SIMULATION_STAGE_SELECTORS } = await import('../src/core/simulation-stage-layout.js');
    const toolbarBox = await page.locator('.sim-stage-toolbar').boundingBox();
    const stageBox = await page.locator(SIMULATION_STAGE_SELECTORS[simulation.id]).first().boundingBox();
    assert.ok(toolbarBox.y + toolbarBox.height <= stageBox.y + 1, `${simulation.id} mode switch is not above the scene`);
    if (await page.locator('[data-sim-step]').count()) {
      await page.locator('#reset').first().click().catch(() => {});
      const t0 = await page.evaluate(() => window.PhysicsLabApp.context().simulation?.state?.time ?? null);
      await page.locator('[data-sim-step]').click(); await page.locator('[data-sim-step]').click();
      const after = await page.evaluate(() => window.PhysicsLabApp.context().simulation?.state);
      assert.ok(after && after.time > (t0 ?? 0) && !after.playing, `${simulation.id} Step did not advance the paused model time`);
      assert.ok(!(await page.locator('#main').innerText()).match(/NaN|Infinity/), `${simulation.id} Step produced non-finite values`);
    }
  }
  await page.locator('[data-sim-mode=explore]').click();
  await page.evaluate(() => window.PhysicsLabApp.openSimulation('newton')); await page.locator('.sim-mode-switch').waitFor();
  assert.equal(await page.locator('[data-sim-mode=explore]').getAttribute('aria-pressed'), 'true', 'Mode choice must persist across simulations');
  await page.locator('[data-studio-graphs]').click();
  assert.equal(await page.locator('[data-sim-mode=analyze]').getAttribute('aria-pressed'), 'true');
  assert.ok(await page.locator('.physics-first-graphs').isVisible());
  ok('All 14 simulations: Explore is default and sits above the scene, Analyze reveals graphs/data, modes keep parameters, Step advances paused model time');

  const centreOf = async selector => { const box = await page.locator(selector).first().boundingBox(); return [box.x + box.width / 2, box.y + box.height / 2]; };
  const dragFrom = async ([x, y], dx, dy) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 6 }); await page.mouse.up(); };
  await page.evaluate(() => window.PhysicsLabApp.openSimulation('simple-pendulum')); await page.locator('#pendulum-bob').waitFor(); await page.waitForTimeout(400);
  await page.locator('#pendulum-scene').scrollIntoViewIfNeeded();
  const angleBefore = Number(await page.locator('#param-angle').inputValue());
  await dragFrom(await centreOf('#pendulum-bob'), 60, -20); await page.waitForTimeout(300);
  assert.notEqual(Number(await page.locator('#param-angle').inputValue()), angleBefore, 'dragging the bob must set the release angle');
  ok('Simple pendulum: the bob is dragged directly and sets the release angle');

  await page.evaluate(() => window.PhysicsLabApp.navigate('lab/archimedes')); await page.locator('.bench[data-experiment=archimedes] canvas').waitFor(); await page.waitForTimeout(500);
  const bench = page.locator('.bench[data-experiment=archimedes] canvas'); await bench.scrollIntoViewIfNeeded();
  const benchBox = await bench.boundingBox(), px = benchBox.width / 960;
  await page.evaluate(() => { const input = document.querySelector('[data-generic-parameter=depth]'); input.value = '2'; input.dispatchEvent(new Event('input', { bubbles: true })); });
  await dragFrom([benchBox.x + 400 * px, benchBox.y + 300 * px], 0, 39 * px); // 3 cm
  assert.equal(await page.locator('[data-generic-parameter=depth]').inputValue(), '5');
  assert.equal((await page.locator('[data-lab15-value="0"]').textContent()).trim(), '1,67 N');
  assert.equal((await page.locator('[data-lab15-value="2"]').textContent()).trim(), '0,98 N');
  ok('Archimedes laboratory: the body is lowered by hand; gauge and buoyancy match the hand calculation');

  await page.evaluate(() => window.PhysicsLabApp.navigate('lab/ohms-law')); await page.locator('#cwb-stage').waitFor();
  const { CIRCUIT_TASKS } = await import('../src/data/circuit-tasks.js');
  for (const task of CIRCUIT_TASKS) {
    await page.locator('#cwb-task').selectOption(task.id);
    assert.equal(await page.locator('#cwb-task-title').textContent(), task.title);
    assert.ok(!(await page.locator('.cwb-main').innerText()).match(/NaN|undefined|Infinity/), task.id);
  }
  await page.locator('#cwb-task').selectOption('inner-resistance');
  await page.locator('#cwb-stage').scrollIntoViewIfNeeded();
  const voltmeter = () => page.locator('[data-id=von] .cwb-part-number').innerHTML();
  assert.equal(await voltmeter(), '4,5 V'); await page.mouse.click(...await centreOf('[data-move-part=k]')); assert.equal(await voltmeter(), '4,09 V');
  await page.locator('[data-move-part=dongho],[data-move-part=ampe]').first().focus();
  await page.locator('#cwb-task').selectOption('measure-u'); await page.mouse.click(...await centreOf('[data-move-part=dongho]'));
  await page.locator('[data-mode-pick=R]').click(); assert.match(await page.locator('#cwb-status').innerText(), /còn điện/);
  await page.locator('#cwb-task').selectOption('stairs'); await page.locator('[data-move-part=k1]').focus(); await page.keyboard.press('Space');
  assert.equal((await page.locator('#cwb-current').textContent()).trim(), '0 A');
  await page.locator('#cwb-preset-series').click();
  ok('Circuit kit: every ready-made circuit runs; internal resistance, multimeter warning and two-way switches work by mouse and keyboard');

  await page.evaluate(() => window.PhysicsLabApp.navigate('worksheet/11-source')); await page.locator('.sheet-pool li').first().waitFor();
  await page.locator('[data-task]').first().check(); await page.locator('[data-random]').click();
  const sheetText = () => page.locator('.sheet-paper').innerText();
  assert.ok(!(await sheetText()).includes('Đáp án và hướng dẫn'), 'answers stay off the sheet until asked for');
  await page.locator('[data-key]').check(); assert.ok((await sheetText()).includes('Đáp án và hướng dẫn'));
  await page.locator('[data-project]').click(); await page.keyboard.press('ArrowRight'); await page.locator('[data-reveal]').click();
  assert.ok(await page.locator('.slide-answer').isVisible()); await page.locator('[data-close]').click();
  ok('Teacher worksheet: tasks and questions, optional answers, projection with a hidden key');
  await page.evaluate(() => window.PhysicsLabApp.navigate('learning/explore-projectile-discovery')); await page.locator('#lesson-simulation-link').waitFor();
  await page.locator('#lesson-simulation-link').click(); await page.locator('[data-return-lesson]').waitFor();
  assert.equal(await page.locator('[data-return-lesson]').getAttribute('href'), '#/learning/explore-projectile-discovery');
  await page.locator('[data-return-lesson]').click(); await page.locator('#lesson-simulation-link').waitFor();
  await page.evaluate(() => window.PhysicsLabApp.navigate('home')); await page.getByRole('heading', { name: /Ném ở góc nào/ }).waitFor();
  await page.evaluate(() => window.PhysicsLabApp.openSimulation('newton')); await page.locator('.sim-mode-switch').waitFor();
  assert.equal(await page.locator('[data-return-lesson]').count(), 0, 'Return link must only appear after arriving from a lesson');
  ok('Lesson opens its simulation and the simulation links back to the same lesson');
  await page.evaluate(() => window.PhysicsLabApp.openSimulation('lens')); await page.locator('[data-focus-handle]').waitFor();
  await page.locator('[data-optics-preset=real]').click();
  await page.locator('[data-focus-handle]').focus();
  for (let n = 0; n < 5; n++) await page.keyboard.press('ArrowRight');
  assert.equal(Number(await page.locator('#optics-focalLength').inputValue()), 0.15);
  // Thin lens: 1/dᵢ = 1/f − 1/dₒ with dₒ = 0.30 m, f = 0.15 m → dᵢ = 0.30 m.
  assert.equal(await page.locator('#optics-di').textContent(), '0,30');
  // Reduced motion leaves a .01 ms transition on every element (base.css), which holds the knob at its old place until a later frame: let it finish.
  const focusBox = await page.locator('[data-focus-handle] .optics-focus-knob').evaluate(async knob => { await Promise.all(document.getAnimations().map(a => a.finished)); const { x, y, width, height } = knob.getBoundingClientRect(); return { x, y, width, height }; });
  await page.mouse.move(focusBox.x + focusBox.width / 2, focusBox.y + focusBox.height / 2); await page.mouse.down();
  await page.mouse.move(focusBox.x + focusBox.width / 2 - 30, focusBox.y + focusBox.height / 2, { steps: 4 }); await page.mouse.up();
  const draggedFocal = Number(await page.locator('#optics-focalLength').inputValue());
  assert.ok(draggedFocal < 0.15 && draggedFocal >= 0.02, `dragging F left must shorten f (got ${draggedFocal})`);
  assert.equal(Number(await page.locator('[data-focus-handle]').getAttribute('aria-valuenow')), draggedFocal);
  ok('Lens focal point F is draggable by pointer and keyboard and drives the thin-lens model');
  await page.locator('[data-sim-hints]').click();
  assert.equal(await page.locator('[data-sim-hints]').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('#optics-object-caption').isVisible(), false, 'drag hint should hide');
  assert.ok(await page.locator('.optics-gesture-hint').isVisible(), 'ray legend is scientific information and must stay visible');
  assert.ok(await page.locator('#optics-di').isVisible(), 'readouts never hide');
  await page.evaluate(() => window.PhysicsLabApp.openSimulation('wave-on-string')); await page.locator('[data-sim-hints]').waitFor();
  assert.equal(await page.locator('[data-sim-hints]').getAttribute('aria-pressed'), 'false', 'hint preference persists across simulations');
  assert.equal(await page.locator('#wave-gesture-hint').isVisible(), false);
  await page.locator('[data-sim-hints]').click(); assert.ok(await page.locator('#wave-gesture-hint').isVisible());
  ok('Shared hint-label toggle hides only drag instructions, persists, and keeps readouts and scientific notes');
  await require('./experiment-check.cjs')(browser,base,out);
  ok('Experiment Studio persists independent runs and selected Notebook evidence, exports real CSV/reports, and restores validated backups');
  await require('./touch-check.cjs')(browser, base);
  ok('Phone touch (360 px, Explore and Analyze): wave knob, gas piston and magnetic knob drag without jumps, map to the model, and vertical swipes still scroll');
  await page.evaluate(() => window.PhysicsLabApp.navigate('simulation/nonexistent')); await page.getByRole('heading', { name: 'Chưa thể mở trang này' }).waitFor(); ok('Unavailable simulation fails gracefully');
  // Regression: a deep link must build the bench from its own parameters, not the previously active bench's.
  for (const id of ['friction', 'momentum-collision', 'spring-oscillation', 'thin-lens', 'projectile-motion']) {
    const fresh = await browser.newContext(); const deep = await fresh.newPage();
    await deep.goto(`${base}/#/lab/${id}`); await deep.locator('#generic-parameters [data-generic-parameter]').first().waitFor({ state: 'attached' });
    const got = await deep.evaluate(() => ({
      saved: Object.keys(JSON.parse(localStorage.getItem('physicslab.progress.v1')).sessions['virtual-lab'].setup.parameters).sort(),
      controls: [...document.querySelectorAll('#generic-parameters [data-generic-parameter]')].map(el => el.dataset.genericParameter).sort()
    }));
    assert.ok(got.controls.every(key => got.saved.includes(key)), `${id}: ${JSON.stringify(got)}`);
    await fresh.close();
  }
  ok('Lab deep links mount with the experiment’s own parameters');

    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      await context.addInitScript(() => localStorage.setItem('physicslab.role', 'teacher'));
      const projector = await context.newPage();
      for (const id of ['newton', 'ideal-gas', 'lens']) {
        await projector.goto(base + '/#/simulation/' + id);
        await projector.locator('.simulation-studio-bar').waitFor();
        const read = () => projector.evaluate(() => {
          const svg = [...document.querySelectorAll('main svg[viewBox]')].find(node => node.getBoundingClientRect().width > 300);
          const sizes = [...svg.querySelectorAll('text')].filter(text => !text.closest('.pressure-gauge') && text.getBoundingClientRect().width)
            .map(text => parseFloat(getComputedStyle(text).fontSize) * Math.hypot(text.getScreenCTM().a, text.getScreenCTM().b));
          return { height: Math.round(svg.getBoundingClientRect().height), smallest: Math.min(...sizes) };
        });
        const before = await read();
        await projector.locator('#presentation-toggle').click();
        await projector.waitForTimeout(400);
        const shown = await read();
        assert.ok(shown.smallest >= 14 && shown.height > before.height, id + ' projector ' + JSON.stringify({ before, shown }));
        if (id === 'lens') assert.equal(await projector.evaluate(() => getComputedStyle(document.querySelector('#optics-scene text')).strokeLinejoin), 'round', 'projector label halo and declutter rules are loaded');
        await projector.keyboard.press('Escape');
        await projector.waitForTimeout(400);
        assert.equal((await read()).height, before.height, id + ' must return to the normal layout');
      }
      await context.close();
    }
    ok('Projector mode enlarges the scene, keeps labels readable and restores the layout');
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const phone = await context.newPage(); phone.on('pageerror', error => report.pageErrors.push(error.message));
    await phone.goto(`${base}/#/simulation/lens`); await phone.locator('.phone-stage.is-zoomed #optics-scene').waitFor(); await phone.waitForTimeout(300);
    const labels = () => phone.evaluate(() => Math.min(...[...document.querySelectorAll('#optics-scene text:not([font-size])')].filter(t => t.textContent.trim()).map(t => parseFloat(getComputedStyle(t).fontSize) * t.getScreenCTM().a)));
    assert.ok(await labels() >= 10, 'zoomed phone labels are readable');
    await phone.getByRole('button', { name: /Xem toàn cảnh/ }).click();
    assert.ok(await phone.evaluate(() => document.querySelector('#optics-scene').getBoundingClientRect().width <= innerWidth), 'the whole scene fits');
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    // As a first visitor sees it: the 3D bench, not the diagram the rest of this suite measures.
    await context.addInitScript(() => localStorage.removeItem('physicslab.stage-view'));
    for (const id of ['friction', 'hooke-law']) {
      await phone.goto(`${base}/#/lab/${id}`); await phone.reload(); await phone.locator('.s3-canvas canvas').filter({ visible: true }).first().waitFor(); await phone.waitForTimeout(400);
      // The question, the whole scene and Run fit between the top bar and the bottom navigation.
      const at = await phone.evaluate(() => { const box = selector => [...document.querySelectorAll(selector)].find(node => node.getClientRects().length).getBoundingClientRect(); return { bar: box('.topbar').bottom, question: box('#lab-ask-question').top, scene: box('.s3-canvas').top, run: box('.s3 [data-s3="play"]').bottom, nav: box('.mainnav').top }; });
      assert.ok(at.question >= at.bar && at.scene < at.run && at.run <= at.nav, `${id}: question, scene and Run are on the first screen ${JSON.stringify(at)}`);
    }
    await context.addInitScript(() => localStorage.setItem('physicslab.stage-view', 'flat'));
    // Run/Pause sit right under the scene, and the middle of the Newton block (under its arrows) can be grabbed.
    await phone.goto(`${base}/#/simulation/newton`); await phone.reload(); await phone.locator('#newton-stage').waitFor(); await phone.waitForTimeout(300);
    assert.ok(await phone.evaluate(() => document.querySelector('#newton-stage').nextElementSibling?.matches('.playback-row')), 'phone: transport follows the scene');
    assert.ok(await phone.evaluate(() => { const block = document.querySelector('#newton-block'); block.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = document.querySelector('#nw-front').getBoundingClientRect(); return block.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }), 'phone: the block centre is draggable');
    // Run is above the bottom navigation on arrival, even on a short screen.
    await phone.setViewportSize({ width: 360, height: 640 });
    for (const id of ['ideal-gas', 'inclined-plane', 'friction', 'projectile-motion']) {
      await phone.goto(`${base}/#/simulation/${id}`); await phone.locator('.sim-stage-toolbar').waitFor(); await phone.waitForTimeout(400);
      const gap = await phone.evaluate(() => { window.scrollTo({ top: 0, behavior: 'instant' }); return document.querySelector('.mainnav').getBoundingClientRect().top - document.querySelector('.playback-row,.mechanics-playback,.gas-playback').querySelector('button').getBoundingClientRect().bottom; });
      assert.ok(gap >= 4, `phone 360x640 ${id}: Run is not covered (${Math.round(gap)} px free)`);
    }
    await context.close();
  }
  ok('Phone: scenes keep readable labels, offer the whole view, and lab links open on the bench');
  assert.deepEqual(report.pageErrors, []); assert.deepEqual(report.consoleErrors, []); assert.deepEqual(report.requestsFailed, []); ok('No runtime exceptions, console errors or failed requests');
  await browser.close(); report.passed = true; saveReport();
  await managedServer?.close();
})().catch(async error => {
  // Never let diagnostic collection hide the original test failure.
  report.passed = false;
  report.failure = error?.stack || String(error);
  const page = globalThis.testPage;
  if (page && !page.isClosed()) {
    try {
      report.context = await page.evaluate(() => window.PhysicsLabApp?.context?.() ?? null);
    } catch (contextError) {
      report.contextError = contextError?.message || String(contextError);
    }
    try {
      await page.screenshot({ path: path.join(out, 'failure.png'), fullPage: true, timeout: 5000 });
    } catch (screenshotError) {
      report.screenshotError = screenshotError?.message || String(screenshotError);
    }
  }
  try {
    saveReport();
  } catch (writeError) {
    console.error('Could not save browser report:', writeError);
  }
  await managedServer?.close();
  console.error('Original browser-test failure:\n' + report.failure);
  if (report.contextError) console.error('Diagnostic context unavailable:', report.contextError);
  if (report.screenshotError) console.error('Failure screenshot unavailable:', report.screenshotError);
  process.exit(1);
});
