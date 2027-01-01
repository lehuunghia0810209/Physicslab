// Retakes the instrument pictures of the library, the Laboratory and the home page from the running 3D benches.
// Usage: start the dev server, then `node scripts/cutouts.cjs <folder for png> [name filter]`, and convert with scripts/cutouts.py.
// The canvas is transparent, so one picture stands on any paper.
const { chromium } = require('playwright'), fs = require('fs');
const base = process.env.PHYSICSLAB_TEST_URL || 'http://127.0.0.1:5173', [, , out, filter = ''] = process.argv;
// route: [model time, view or camera, settings]
const SHOTS = {
  'simulation/projectile-motion': [1.5], 'simulation/inclined-plane': [0.5], 'simulation/newton': [1.1, { toward: [0.5, -1, 0.3], target: [-1.9, 0, 0.3], distance: 6 }], 'simulation/friction': [1.1, { toward: [-0.75, -1, 0.34], target: [-2.2, 0, 0.3], distance: 6.4 }], 'simulation/work-energy': [1.6, { toward: [0.95, -1, 0.42], target: [0, 0, 0.5], distance: 8.6 }], 'simulation/momentum-collision': [0.9, { toward: [0.25, -1, 0.95], target: [-0.6, 0, 0.1], distance: 7.6 }],
  'simulation/spring-oscillation': [1.5, , { widest: 1 }], 'simulation/simple-pendulum': [0.25, , { angle: 25 }], 'simulation/wave-on-string': [0.7], 'simulation/lens': [0], 'simulation/ideal-gas': [9.5], 'simulation/magnetic-field': [7],
  'lab/newton-second-law': [0.9, { toward: [-0.9, -1, 0.5], target: [-0.6, 0, 0.1], distance: 8.4 }], 'lab/friction': [0.5, { toward: [0.3, -1, 0.5], target: [-2.4, 0, 0.3], distance: 5.4 }], 'lab/work-energy': [1.4, { toward: [-0.5, -1, 0.3], target: [0.2, 0, 0.5], distance: 8 }], 'lab/momentum-collision': [0.7, { toward: [-0.55, -1, 0.3], target: [-0.9, 0, 0.3], distance: 6.2 }], 'lab/projectile-motion': [0.45, { toward: [0.5, -1, 0.34], target: [0, 0, 0.9], distance: 11 }], 'lab/inclined-plane': [0.7, { toward: [0.6, -1, 0.3], target: [0.1, 0, 1.35], distance: 9.4 }], 'lab/archimedes': [3, , { depth: 1 }], 'lab/hooke-law': [0], 'lab/spring-oscillation': [1, { toward: [0.5, -1, 0.3], target: [0, 0, 1.15], distance: 10 }, { widest: 1 }],
  'lab/wave-speed': [0.7], 'lab/wave-interference': [1], 'lab/lorentz-force': [5, { toward: [0.06, -1, 0.1], target: [0, 0, -0.1], distance: 8 }], 'lab/electromagnetic-induction': [1.3], 'lab/thin-lens': [0, { toward: [-1, -0.55, 0.3], target: [0.2, 0, 1.2], distance: 8 }], 'lab/gas-law': [9.5, { toward: [0.45, -1, 0.3], target: [0.1, 0, 1], distance: 10.6 }]
};
// The same bench after one change (`then` in src/data/phenomena.js says which): [settings, model time if it differs].
const THEN = {
  'simulation/projectile-motion': [{ angle: 70 }], 'simulation/inclined-plane': [{ angle: 12 }], 'simulation/newton': [{ force: 44 }], 'simulation/friction': [{ force: 15 }], 'simulation/work-energy': [{ force: 48 }], 'simulation/momentum-collision': [{}, 2.3],
  'simulation/spring-oscillation': [{ amplitude: 1, widest: 1 }], 'simulation/simple-pendulum': [{ length: 2, angle: 25 }, 0.25], 'simulation/wave-on-string': [{ mode: 'harmonic' }, 1.25], 'simulation/lens': [{ objectDistance: 0.2 }], 'simulation/ideal-gas': [{}, 0], 'simulation/magnetic-field': [{ magneticField: 1 }],
  'lab/newton-second-law': [{ force: 60 }], 'lab/friction': [{ force: 15 }], 'lab/work-energy': [{ force: 48 }], 'lab/momentum-collision': [{}, 2.2], 'lab/projectile-motion': [{ angle: 70 }], 'lab/inclined-plane': [{ angle: 55 }], 'lab/archimedes': [{ depth: 7 }], 'lab/hooke-law': [{ mass: 1, extension: 0.392 }], 'lab/spring-oscillation': [{ amplitude: 1, widest: 1 }],
  'lab/wave-speed': [{ speed: 10 }], 'lab/wave-interference': [{ phaseDifference: 180 }], 'lab/lorentz-force': [{ magneticField: 1 }], 'lab/electromagnetic-induction': [{ frequency: 2 }], 'lab/thin-lens': [{ objectDistance: 0.2 }], 'lab/gas-law': [{}, 0]
};
(async () => {
  const { SIMULATION_QUESTIONS, LAB_QUESTIONS, PAPER_LIGHT } = await import('../src/data/phenomena.js');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu'] }), queue = Object.keys(SHOTS).filter(route => route.includes(filter)).flatMap(route => [[route], [route, 'then']]);
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (queue.length) {
      const [route, then] = queue.shift(), [first, view = 'home', own = {}] = SHOTS[route], [settings, time = first] = then ? THEN[route] : [own], [kind, id] = route.split('/'), { strand } = (kind === 'lab' ? LAB_QUESTIONS : SIMULATION_QUESTIONS)[id];
      const page = await browser.newPage({ viewport: { width: 1680, height: 945 } });
      await page.goto(`${base}/#/${route}`);
      await page.waitForFunction(() => [...document.querySelectorAll('.s3')].some(n => n.getClientRects().length && n.bench3d?.stage && n.querySelector('.s3-canvas').dataset.note === ''), null, { timeout: 15000 });
      await page.addStyleTag({ content: '.s3.is-full :is(.s3-read, .s3-picks, .s3-foot, .s3-knobs) { display: none !important }' });
      await page.evaluate(([strand, light]) => {
        const node = [...document.querySelectorAll('.s3')].find(n => n.getClientRects().length); window.bench = node.bench3d;
        node.dataset.paper = strand; node.dataset.light = light; node.querySelector('[data-s3=full]').click();
        bench.stage.quiet(true); bench.stage.room.auto = false; bench.stage.room.setQuality('high'); document.body.setAttribute('data-theme', light);
      }, [strand, PAPER_LIGHT[strand]]);
      await page.evaluate(values => { for (const [key, value] of Object.entries(values)) if (key === 'widest') { const read = bench.source.read; bench.source.read = () => { const state = read(); return { ...state, extra: { ...state.extra, widest: value } }; }; } else bench.source.set(key, value); }, settings);
      if (time) {
        await page.evaluate(() => { if (bench.source.read().playing) bench.source.play(); bench.source.rewind(); if (!bench.source.read().playing) bench.source.play(); });
        await page.waitForFunction(t => bench.source.read().t >= t, time, { timeout: 12000, polling: 10 }).catch(() => console.log('time not reached', route));
        await page.evaluate(() => { if (bench.source.read().playing) bench.source.play(); });
      }
      await page.waitForTimeout(400); await page.evaluate(view => typeof view === 'string' ? bench.stage.look(view, true) : bench.stage.room.look(view.toward, { ...view, instant: true }), view); await page.waitForTimeout(500);
      const url = await page.evaluate(() => { bench.stage.room.draw(); return bench.stage.room.canvas.toDataURL('image/png'); });
      fs.writeFileSync(`${out}/${kind === 'simulation' ? 'sim' : kind}-${id}${then ? '-then' : ''}.png`, Buffer.from(url.split(',')[1], 'base64')); await page.close();
    }
  }));
  await browser.close();
})();
