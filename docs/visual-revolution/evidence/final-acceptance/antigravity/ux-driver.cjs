// Fixed user-action driver for Antigravity UX sessions. It only runs whitelisted actions
// from a JSON plan against the local PhysicsLab preview; plans cannot execute code.
// Usage: node ux-driver.cjs <plan.json>   (plan path must live in this folder's plans/)
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');
const req = createRequire('D:/EduLab/PhysicsLab/package.json');
const { chromium, devices } = req('playwright');

const ROOT = __dirname;
const BASE = 'http://127.0.0.1:5199/';
const planArg = process.argv[2];
if (!planArg) { console.error('usage: node ux-driver.cjs plans/<name>.json'); process.exit(2); }
const planPath = path.resolve(ROOT, planArg);
if (!planPath.startsWith(path.join(ROOT, 'plans') + path.sep)) { console.error('plan must be inside ux/plans/'); process.exit(2); }
const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
const name = String(plan.name || path.basename(planPath, '.json')).replace(/[^\w-]/g, '_');
const outDir = path.join(ROOT, 'out', name);
fs.mkdirSync(outDir, { recursive: true });

const ALLOWED = new Set(['goto', 'click', 'dblclick', 'hover', 'fill', 'press', 'type', 'drag', 'dragBy', 'tap', 'wait', 'screenshot', 'snapshot', 'text', 'focused', 'scroll', 'select', 'check', 'setRange', 'reload', 'viewport', 'measureOverflow']);

function locate(page, t) {
  if (!t || typeof t !== 'object') throw new Error('target must be an object');
  let loc;
  if (t.role) loc = page.getByRole(t.role, t.name ? { name: t.name, exact: !!t.exact } : {});
  else if (t.label) loc = page.getByLabel(t.label, { exact: !!t.exact });
  else if (t.text) loc = page.getByText(t.text, { exact: !!t.exact });
  else if (t.selector) loc = page.locator(String(t.selector));
  else throw new Error('target needs role, label, text or selector');
  return t.nth != null ? loc.nth(Number(t.nth)) : loc.first();
}

(async () => {
  const mobile = plan.device === 'mobile';
  const browser = await chromium.launch();
  const context = await browser.newContext(mobile
    ? { ...devices['iPhone 13'], defaultBrowserType: undefined, locale: 'vi-VN' }
    : { viewport: { width: plan.width || 1440, height: plan.height || 900 }, locale: 'vi-VN', colorScheme: plan.colorScheme || 'dark' });
  // Optional persisted storage between plans (local test data only, inside this folder).
  const statePath = path.join(ROOT, 'out', 'storage.json');
  if (plan.keepStorage && fs.existsSync(statePath)) {
    const saved = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    await context.addInitScript(items => { if (!sessionStorage.getItem('__uxRestored')) { for (const [k, v] of items) localStorage.setItem(k, v); sessionStorage.setItem('__uxRestored', '1'); } }, saved);
  }
  const page = await context.newPage();
  const log = [];
  const consoleErrors = [];
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', e => consoleErrors.push(String(e)));
  let shot = 0;
  for (const [i, step] of (plan.steps || []).entries()) {
    const entry = { i, action: step.action, note: step.note };
    try {
      if (!ALLOWED.has(step.action)) throw new Error(`action not allowed: ${step.action}`);
      switch (step.action) {
        case 'goto': { const hash = String(step.hash || '#/'); if (!/^#\/[\w/?=&.-]*$/.test(hash)) throw new Error('hash must look like #/route'); await page.goto(BASE + hash, { waitUntil: 'networkidle' }); break; }
        case 'reload': await page.reload({ waitUntil: 'networkidle' }); break;
        case 'viewport': if (mobile) throw new Error('viewport fixed on mobile device'); await page.setViewportSize({ width: Number(step.width), height: Number(step.height) }); break;
        case 'click': await locate(page, step.target).click({ timeout: 5000 }); break;
        case 'dblclick': await locate(page, step.target).dblclick({ timeout: 5000 }); break;
        case 'tap': await locate(page, step.target).tap({ timeout: 5000 }); break;
        case 'hover': await locate(page, step.target).hover({ timeout: 5000 }); break;
        case 'fill': await locate(page, step.target).fill(String(step.value), { timeout: 5000 }); break;
        case 'type': await page.keyboard.type(String(step.value)); break;
        case 'press': for (let n = 0; n < Math.min(60, Number(step.times || 1)); n++) await page.keyboard.press(String(step.key)); break;
        case 'select': await locate(page, step.target).selectOption(String(step.value), { timeout: 5000 }); break;
        case 'check': await locate(page, step.target).setChecked(step.value !== false, { timeout: 5000 }); break;
        case 'setRange': { // what a user does with a slider: focus it and use arrow keys
          const loc = locate(page, step.target); await loc.focus();
          const key = Number(step.steps) >= 0 ? 'ArrowRight' : 'ArrowLeft';
          for (let n = 0; n < Math.min(200, Math.abs(Number(step.steps))); n++) await page.keyboard.press(key);
          entry.value = await loc.inputValue(); break; }
        case 'drag': { // drag an element by its centre to another element or by dx,dy pixels
          const from = await locate(page, step.target).boundingBox();
          if (!from) throw new Error('drag source not visible');
          const sx = from.x + from.width / 2, sy = from.y + from.height / 2;
          let ex = sx + Number(step.dx || 0), ey = sy + Number(step.dy || 0);
          if (step.to) { const to = await locate(page, step.to).boundingBox(); if (!to) throw new Error('drag target not visible'); ex = to.x + to.width / 2; ey = to.y + to.height / 2; }
          await page.mouse.move(sx, sy); await page.mouse.down();
          for (let n = 1; n <= 12; n++) await page.mouse.move(sx + (ex - sx) * n / 12, sy + (ey - sy) * n / 12);
          await page.mouse.up(); entry.from = [Math.round(sx), Math.round(sy)]; entry.to = [Math.round(ex), Math.round(ey)]; break; }
        case 'dragBy': { // raw pointer drag between viewport points
          await page.mouse.move(Number(step.x), Number(step.y)); await page.mouse.down();
          for (let n = 1; n <= 12; n++) await page.mouse.move(Number(step.x) + Number(step.dx) * n / 12, Number(step.y) + Number(step.dy) * n / 12);
          await page.mouse.up(); break; }
        case 'scroll': if (step.target) await locate(page, step.target).scrollIntoViewIfNeeded(); else await page.mouse.wheel(0, Number(step.dy || 400)); break;
        case 'wait': await page.waitForTimeout(Math.min(8000, Number(step.ms || 500))); break;
        case 'screenshot': {
          const file = path.join(outDir, `${String(++shot).padStart(2, '0')}-${String(step.label || 'shot').replace(/[^\w-]/g, '_')}.png`);
          if (step.target) await locate(page, step.target).screenshot({ path: file }); else await page.screenshot({ path: file, fullPage: !!step.fullPage });
          entry.file = file; break; }
        case 'snapshot': entry.aria = (await (step.target ? locate(page, step.target) : page.locator('main')).ariaSnapshot()).slice(0, Number(step.max || 6000)); break;
        case 'text': entry.text = (await locate(page, step.target).innerText({ timeout: 5000 })).slice(0, 3000); break;
        case 'focused': entry.focused = await page.evaluate(() => { const el = document.activeElement; if (!el) return null; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { tag: el.tagName, role: el.getAttribute('role'), name: el.getAttribute('aria-label') || el.textContent.trim().slice(0, 80), id: el.id, rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)], outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, boxShadow: cs.boxShadow.slice(0, 80) }; }); break;
        case 'measureOverflow': entry.overflow = await page.evaluate(() => ({ docWidth: document.documentElement.scrollWidth, viewport: innerWidth, horizontalScroll: document.documentElement.scrollWidth > innerWidth + 1 })); break;
      }
      entry.ok = true;
    } catch (error) { entry.ok = false; entry.error = String(error.message || error).split('\n')[0]; }
    entry.url = page.url().replace(BASE, '/');
    log.push(entry);
    if (step.pauseMs) await page.waitForTimeout(Math.min(5000, Number(step.pauseMs)));
  }
  if (plan.keepStorage) fs.writeFileSync(statePath, JSON.stringify(await page.evaluate(() => Object.entries(localStorage))));
  await browser.close();
  const result = { plan: name, device: mobile ? 'iPhone 13 (Playwright emulation)' : `desktop ${plan.width || 1440}x${plan.height || 900}`, steps: log, consoleErrors };
  fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(result, null, 1));
  for (const e of log) console.log(`#${e.i} ${e.action} ${e.ok ? 'OK' : 'FAIL ' + e.error}${e.file ? ' -> ' + e.file : ''}${e.value != null ? ' value=' + e.value : ''}${e.focused ? ' focus=' + JSON.stringify(e.focused) : ''}${e.overflow ? ' ' + JSON.stringify(e.overflow) : ''}${e.text ? '\n  text: ' + e.text.replace(/\s+/g, ' ').slice(0, 600) : ''}${e.aria ? '\n  aria:\n' + e.aria : ''}`);
  console.log(`consoleErrors: ${consoleErrors.length}${consoleErrors.length ? '\n' + consoleErrors.slice(0, 10).join('\n') : ''}`);
  console.log(`result: ${path.join(outDir, 'result.json')}`);
})().catch(error => { console.error('driver error:', error.message); process.exit(1); });
