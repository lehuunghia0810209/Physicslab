import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { format } from '../src/core/units.js';
import { SimulationRegistry } from '../src/data/registry.js';

const root = resolve(import.meta.dirname, '..');
test('Scientific readouts use a normalized zero, never negative zero', () => {
 assert.equal(format(-0), '0,00');
 assert.equal(format(-0.00001), '0,00');
 assert.equal(format(-0.0049), '0,00');
 assert.equal(format(-0.0051), '-0,01');
 assert.equal(format(0.00001), '0,00');
 assert.equal(format(-Infinity), '—');
 assert.equal(format(NaN), '—');
 assert.equal(format(2.5, 1), '2,5');
});

test('The mechanics scene is an accessible group, not a nested slider widget', async () => {
 const s = await readFile(resolve(root,'src/simulations/friction/index.js'),'utf8');
 assert.match(s, /physics-stage" tabindex="0" role="group"/);
 assert.doesNotMatch(s, /physics-stage" tabindex="0" role="slider"/);
 assert.match(s, /lostpointercapture/);
 assert.match(s, /if ?\(run &&/);
});

test('PhysicsLab 2.5 is online-only: no manifest link, no worker registration, no update prompt', async () => {
 const html=await readFile(resolve(root,'index.html'),'utf8');
 const main=await readFile(resolve(root,'src/main.js'),'utf8');
 assert.doesNotMatch(html,/rel="manifest"/);
 assert.doesNotMatch(main,/serviceWorker\.register\(/);
 assert.match(main,/retireServiceWorker\(/);
});

test('All 14 simulation identifiers remain available for the learning and classroom routes',()=>{
 assert.equal(SimulationRegistry.all().filter(item=>item.status==='available').length,14);
});
