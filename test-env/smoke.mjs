// Checks a running test environment: closed without the phrase, open with it. TEST_PHRASE=… node test-env/smoke.mjs <address>
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const site = process.argv[2].replace(/\/$/, ''), phrase = process.env.TEST_PHRASE;
const ask = (path, options) => fetch(site + path, { redirect: 'manual', ...options });
// A new version can take a moment to reach every Cloudflare location.
for (let i = 0; i < 20 && (await ask('/').catch(() => ({ status: 0 }))).status !== 401; i++) await new Promise(done => setTimeout(done, 3000));

for (const path of ['/', '/versija.json', '/RouteMaster/', '/RouteMaster/routemap/engine.js', '/RouteMaster/routecards/', '/v2/', '/v2/versija.json', '/server/exec'])
    assert.equal((await ask(path)).status, 401, path + ' must be closed');
assert.equal((await ask('/server/exec', { method: 'POST', body: '{"action":"inbox.create"}' })).status, 401);
assert.equal((await ask('/', { headers: { cookie: 'route_test=9999999999999.' + '0'.repeat(64) } })).status, 401, 'a made-up ticket');
const enter = phrase => ask('/ieeja', { method: 'POST', body: JSON.stringify({ phrase }) });
assert.equal((await enter('nepareiza-fraze')).status, 403);
const entered = await enter(phrase);
assert.equal(entered.status, 204);
const headers = { cookie: entered.headers.get('set-cookie').split(';')[0] };

const { release, lock } = { release: (await readFile(new URL('../scripts/build-test-site.mjs', import.meta.url), 'utf8')).match(/const release = '(\d+\.\d+)/)[1], lock: JSON.parse(await readFile(new URL('../engine.lock.json', import.meta.url), 'utf8')) };
const version = await (await ask('/versija.json', { headers })).json();
assert.ok(version.version.startsWith(release + '.') && version.engine === lock.version, JSON.stringify(version));
if (process.env.EXPECT_COMMIT) assert.ok(process.env.EXPECT_COMMIT.startsWith(version.commit), 'the newest commit is online');
for (const path of ['/', '/RouteMaster/', '/RouteMaster/routemap/', '/RouteMaster/routecards/', '/RouteMaster/routecheck/', '/RouteMaster/routewrite/', '/v2/']) {
    const page = await ask(path, { headers });
    assert.equal(page.status, 200, path); assert.match(await page.text(), /<html/, path);
}
assert.equal((await (await ask('/server/exec', { headers })).json()).service, 'route-shortcode');
const family = await (await ask('/RouteMaster/family.js', { headers })).text();
assert.ok(family.includes("const ROUTE_SHORTCODE_URL = \"/server/exec\"") && !family.includes('/macros/s/AK'), 'only the test server');
console.log('Test environment works: ' + version.version + ' (' + version.commit + ')');
