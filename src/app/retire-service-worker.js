/** PhysicsLab 2.5 is online-only: retire the offline worker earlier releases installed.
 * Only PhysicsLab registrations under this app's scope and `physicslab-static-*`
 * caches are removed. Learner data (localStorage/IndexedDB) is never touched and
 * the page is never reloaded; the next navigation simply bypasses the old worker. */
export async function retireServiceWorker({ nav = globalThis.navigator, cacheStorage = globalThis.caches, scope } = {}) {
  const result = { unregistered: 0, cachesDeleted: 0 };
  try {
    if (nav?.serviceWorker?.getRegistrations) {
      for (const registration of await nav.serviceWorker.getRegistrations()) {
        if (scope && registration.scope !== scope) continue;
        if (await registration.unregister()) result.unregistered += 1;
      }
    }
  } catch { /* Service workers can be blocked (private mode, policies); nothing to retire. */ }
  try {
    if (cacheStorage?.keys) {
      for (const key of await cacheStorage.keys()) {
        if (key.startsWith('physicslab-static-') && await cacheStorage.delete(key)) result.cachesDeleted += 1;
      }
    }
  } catch { /* CacheStorage unavailable: no PhysicsLab caches can exist. */ }
  return result;
}
