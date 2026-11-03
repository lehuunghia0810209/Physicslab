import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { retireServiceWorker } from '../src/app/retire-service-worker.js';

const killSwitch = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
const origin = 'https://physicslab-edulab.pages.dev/';

function runKillSwitch(cacheNames, { cacheError = null } = {}) {
  const callbacks = new Map();
  const deleted = [];
  let unregistered = 0, skipped = 0;
  vm.runInNewContext(killSwitch, {
    self: {
      registration: { scope: origin, unregister: async () => { unregistered++; return true; } },
      addEventListener: (name, callback) => callbacks.set(name, callback),
      skipWaiting: () => { skipped++; }
    },
    caches: {
      keys: async () => { if (cacheError) throw cacheError; return cacheNames; },
      delete: async name => { deleted.push(name); return true; }
    }
  });
  return { callbacks, deleted, counts: () => ({ unregistered, skipped }) };
}

test('Replacement /sw.js has no fetch handler, so every request goes to the network', () => {
  const { callbacks } = runKillSwitch([]);
  assert.equal(callbacks.has('fetch'), false);
  assert.doesNotMatch(killSwitch.replace(/\/\*[\s\S]*?\*\//g, ''), /localStorage|indexedDB|clients\.claim|navigate\(|reload/);
});

test('Replacement worker activates immediately, deletes only PhysicsLab caches and unregisters', async () => {
  const h = runKillSwitch(['physicslab-static-111111111111', 'physicslab-static-obsolete', 'other-app-cache', 'workbox-precache']);
  h.callbacks.get('install')({});
  let activation;
  h.callbacks.get('activate')({ waitUntil: work => { activation = work; } });
  await activation;
  assert.deepEqual(h.deleted.sort(), ['physicslab-static-111111111111', 'physicslab-static-obsolete']);
  assert.deepEqual(h.counts(), { unregistered: 1, skipped: 1 });
});

test('Replacement worker still unregisters when CacheStorage fails', async () => {
  const h = runKillSwitch([], { cacheError: new Error('storage blocked') });
  let activation;
  h.callbacks.get('activate')({ waitUntil: work => { activation = work; } });
  await activation;
  assert.equal(h.counts().unregistered, 1);
});

test('Page-side retirement unregisters only this scope and keeps foreign caches', async () => {
  const unregistered = [];
  const registrations = [origin, `${origin}other-app/`].map(scope => ({ scope, unregister: async () => { unregistered.push(scope); return true; } }));
  const deleted = [];
  const result = await retireServiceWorker({
    nav: { serviceWorker: { getRegistrations: async () => registrations } },
    cacheStorage: { keys: async () => ['physicslab-static-abc', 'other-app'], delete: async key => { deleted.push(key); return true; } },
    scope: origin
  });
  assert.deepEqual(unregistered, [origin]);
  assert.deepEqual(deleted, ['physicslab-static-abc']);
  assert.deepEqual(result, { unregistered: 1, cachesDeleted: 1 });
});

test('Page-side retirement never throws when service workers or caches are unavailable', async () => {
  assert.deepEqual(await retireServiceWorker({ nav: {}, cacheStorage: undefined, scope: origin }), { unregistered: 0, cachesDeleted: 0 });
  const blocked = await retireServiceWorker({
    nav: { serviceWorker: { getRegistrations: async () => { throw new Error('SecurityError'); } } },
    cacheStorage: { keys: async () => { throw new Error('blocked'); } },
    scope: origin
  });
  assert.deepEqual(blocked, { unregistered: 0, cachesDeleted: 0 });
});
