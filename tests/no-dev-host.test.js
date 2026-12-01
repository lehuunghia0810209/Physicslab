// The production app must not depend on a development or preview server (e.g. the 5199 preview used in QA).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DEV_HOST = /\b(localhost|127\.0\.0\.1|0\.0\.0\.0)\b|:(5173|5193|5195|5196|5198|5199)\b/;
function files(dir) {
  return readdirSync(dir).flatMap(name => { const p = join(dir, name); return statSync(p).isDirectory() ? files(p) : [p]; });
}
test('Shipped sources (src, public, index.html) contain no localhost or dev-server port', () => {
  const shipped = [...files('src'), ...files('public'), 'index.html'].filter(f => /\.(js|css|html|json|svg|webmanifest)$/.test(f));
  const offenders = shipped.filter(f => DEV_HOST.test(readFileSync(f, 'utf8')));
  assert.deepEqual(offenders, []);
});
