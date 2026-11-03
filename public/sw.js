/* PhysicsLab 2.5 is online-only. This file replaces the old offline worker for
 * browsers that still have it registered: it activates immediately, removes only
 * PhysicsLab's own static caches and unregisters itself. It has no fetch handler,
 * so every request goes straight to the network. It never touches localStorage
 * or IndexedDB (learning progress, notes, experiments) and never reloads tabs.
 * Keep this file deployed at /sw.js until old clients have had time to update. */
const CACHE_PREFIX = 'physicslab-static-';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX)).map(key => caches.delete(key)));
    } catch { /* CacheStorage may be unavailable; unregistering is still safe. */ }
    await self.registration.unregister();
  })());
});
