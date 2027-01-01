/* Real touch input at phone width (360 px): CDP touch events go through the browser's
 * touch-action and pointer pipeline, unlike synthetic mouse drags. */
const assert = require('node:assert/strict');

module.exports = async function checkTouch(browser, base) {
  const context = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true, locale: 'vi-VN', reducedMotion: 'reduce' });
  await context.addInitScript(() => { try { localStorage.setItem('physicslab.stage-view', 'flat'); } catch {} });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const cdp = await context.newCDPSession(page);
  const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  async function drag(x, y, dx, dy, steps = 8) {
    await touch('touchStart', x, y);
    for (let n = 1; n <= steps; n++) await touch('touchMove', x + dx * n / steps, y + dy * n / steps);
    await touch('touchEnd');
    await page.waitForTimeout(60);
  }
  const center = async selector => {
    // Centre it: the fixed bottom navigation can cover elements merely 'in view'.
    await page.locator(selector).first().evaluate(el => el.scrollIntoView({ block: 'center' }));
    const box = await page.locator(selector).first().boundingBox();
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  const value = selector => page.locator(selector).inputValue().then(Number);
  const open = async id => {
    await page.goto(`${base}/#/simulation/${id}`);
    await page.locator('.sim-stage-toolbar').waitFor();
  };
  try {
    for (const mode of ['explore', 'analyze']) {
      await page.goto(base); await page.evaluate(m => localStorage.setItem('physicslab.simulation-mode', m), mode);

      // Wave: the source knob follows the model amplitude (≥36 px per metre on phones).
      await open('wave-on-string');
      await page.locator('#wave-amplitude').evaluate(input => { input.value = '0.5'; input.dispatchEvent(new Event('input', { bubbles: true })); });
      let [x, y] = await center('#wave-source-handle');
      const scrollBefore = await page.evaluate(() => scrollY);
      await touch('touchStart', x, y);
      for (let n = 1; n <= 8; n++) await touch('touchMove', x, y - 36 * n / 8);
      // While held, the knob must sit at the model amplitude (after release it launches a pulse).
      await page.waitForTimeout(80); // let the last coalesced pointermove land
      const amplitude = await value('#wave-amplitude');
      const knobY = Number(await page.locator('#wave-source-handle').getAttribute('cy'));
      assert.ok(Math.abs(knobY - (164 - amplitude * 33)) < 0.5, `${mode}: wave knob cy ${knobY} does not match amplitude ${amplitude}`);
      await touch('touchEnd');
      assert.ok(Math.abs(amplitude - 1.5) <= 0.11, `${mode}: 36 px upward touch should add ~1 m amplitude, got ${amplitude}`);
      assert.equal(await page.evaluate(() => scrollY), scrollBefore, `${mode}: dragging the wave knob scrolled the page`);

      // Gas: grabbing the piston off-centre must not move it; dragging left compresses.
      await open('ideal-gas');
      const startVolume = await value('#gas-finalVolume');
      [x, y] = await center('#gas-piston');
      await drag(x + 6, y, 0, 0, 1);
      assert.equal(await value('#gas-finalVolume'), startVolume, `${mode}: touching the piston changed V ${startVolume} -> ${await value("#gas-finalVolume")}`);
      await drag(x + 6, y, -25, 0);
      assert.ok(await value('#gas-finalVolume') < startVolume, `${mode}: dragging the piston left did not reduce V`);

      // Magnetic field: grabbing the knob off-centre keeps the angle; dragging left lowers it.
      await open('magnetic-field');
      await page.locator('[data-em-preset=perpendicular]').click();
      [x, y] = await center('[data-em-gesture=pitchAngle] circle');
      await drag(x + 7, y, 0, 0, 1);
      assert.equal(await value('#em-param-pitchAngle'), 90, `${mode}: touching the knob changed the angle`);
      await drag(x + 7, y, -30, 0);
      const angle = await value('#em-param-pitchAngle');
      assert.ok(angle < 90 && angle > 30, `${mode}: knob drag gave ${angle}°`);

      // Handles inside pan-y SVG scenes (Chromium ignores touch-action on SVG children).
      for (const [id, handle, dx, dy] of [['inclined-plane', '#inclined-grip', 0, mode === 'explore' ? -40 : 40], ['projectile-motion', '.launch-aim-handle', mode === 'explore' ? 25 : -25, mode === 'explore' ? -25 : 25], ['lens', '[data-object-handle]', -30, 0], ['lens', '[data-focus-handle]', 20, 0]]) {
        await open(id);
        const read = () => page.locator(handle).first().evaluate(el => `${el.getAttribute('aria-valuenow')}|${el.getAttribute('aria-valuetext')}`);
        const before = await read();
        const [hx, hy] = await center(`${handle} ${handle === '.launch-aim-handle' ? '.launch-aim-point' : handle === '[data-focus-handle]' ? '.optics-focus-knob' : handle === '[data-object-handle]' ? '#optics-object-knob' : ''}`.trim());
        const scroll = await page.evaluate(() => scrollY);
        await drag(hx, hy, dx, dy);
        assert.notEqual(await read(), before, `${mode}: touch drag on ${id} ${handle} did not change the model`);
        assert.equal(await page.evaluate(() => scrollY), scroll, `${mode}: touch drag on ${id} ${handle} scrolled the page`);
      }

      // Vertical swipes on scene backgrounds scroll the page instead of being swallowed.
      for (const [id, selector] of [['wave-on-string', '#wave-scene'], ['magnetic-field', '#em-scene']]) {
        await open(id);
        await page.locator(selector).evaluate(el => el.scrollIntoView({ block: 'center' }));
        const box = await page.locator(selector).boundingBox();
        const before = await page.evaluate(() => scrollY);
        // Left-middle of the scene: away from the wave source/probe and the magnetic knob.
        await drag(box.x + box.width * 0.5, box.y + box.height * 0.4, 0, -150, 10);
        await page.waitForTimeout(250);
        assert.ok(await page.evaluate(() => scrollY) > before, `${mode}: vertical swipe on ${id} scene did not scroll the page`);
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
};
