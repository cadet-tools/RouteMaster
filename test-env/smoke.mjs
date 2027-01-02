// Checks a running test environment: closed without the phrase, open with it. TEST_PHRASE=… node test-env/smoke.mjs <address>
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';

const site = process.argv[2].replace(/\/$/, ''), phrase = process.env.TEST_PHRASE, which = process.env.TEST_ENV || '', every = which === 'integration', separate = !!which;
const play = every || which === 'routeplay' ? ['/RouteMaster/routeplay/', '/RouteMaster/routeplay/demo/'] : [], demo = every || which === 'demo', lab = every || which === 'lab';
const board = [...(demo || lab ? ['/RouteMaster/routetools/', '/RouteMaster/learning/'] : []), ...(demo ? ['/RouteMaster/routedemo/', '/RouteMaster/routedemo/board/'] : []), ...(lab ? ['/RouteMaster/routelab/', '/RouteMaster/routelab-lead/'] : [])];
// 429 comes from Cloudflare, not from worker.mjs (which gives it only for /ieeja): waiting or repeating does not help.
// Every answer of worker.mjs has x-robots-tag. A 404 without it is Cloudflare's own: for the first minutes some of its servers
// do not know a new address yet, so ask again, at most two minutes in all. A 404 from worker.mjs is never repeated.
const patience = Date.now() + 12e4;
let unknown = 0;
const ask = async (path, options) => {
    let answer = await fetch(site + path, { redirect: 'manual', ...options });
    while (answer.status === 404 && !answer.headers.has('x-robots-tag') && Date.now() < patience) {
        unknown++;
        await new Promise(done => setTimeout(done, 2000));
        answer = await fetch(site + path, { redirect: 'manual', ...options });
    }
    if (answer.status === 429 && path !== '/ieeja') {
        console.error('::error::Cloudflare atbild 429. Ticamākais iemesls: iztērēts bezmaksas plāna dienas limits (100 000 pieprasījumu); tas atjaunojas 00:00 UTC. Jaunā versija ir augšupielādēta, bet nav pārbaudīta. Pēc tam palaid neizdevušos darbus vēlreiz.');
        console.error((await answer.text()).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 200));
        process.exit(1);
    }
    return answer;
};
const local = site.startsWith('http://localhost');
// A new address or version takes a while to reach every Cloudflare server, so wait for ten good answers in a row.
for (let good = 0, tries = 0; good < 10 && tries < 90; tries++) {
    const status = (await ask('/').catch(() => ({ status: 0 }))).status;
    good = status === 401 ? good + 1 : 0;
    await new Promise(done => setTimeout(done, status === 401 ? 200 : 2000));
}

for (const path of ['/', '/versija.json', '/RouteMaster/', '/RouteMaster/routemap/engine.js', '/RouteMaster/routecards/', '/v2/', '/v2/versija.json', '/RouteMaster/routego/', '/RouteMaster/routego/run/', ...play, '/RouteMaster/routedemo/board/pack.json', '/RouteMaster/routedemo/board/index.html', '/RouteMaster/routelab/', '/RouteMaster/routelab-lead/', '/server/exec', '/pasts', '/pasts.json'])
    assert.equal((await ask(path)).status, 401, path + ' must be closed');
assert.equal((await ask('/server/exec', { method: 'POST', body: '{"action":"inbox.create"}' })).status, 401);
assert.equal((await ask('/', { headers: { cookie: 'route_test=9999999999999.' + '0'.repeat(64) } })).status, 401, 'a made-up ticket');
// Every published file is closed, except the names and icons that browsers ask for without cookies.
const folder = new URL('../dist-test/site/', import.meta.url), open = /\/(manifest\.webmanifest|assets\/icon-[\w-]+\.png)$/;
const files = (await readdir(folder, { recursive: true, withFileTypes: true })).filter(f => f.isFile())
    .map(f => '/' + (f.parentPath + '/' + f.name).split('/dist-test/site/')[1].replace(/^\/+/, ''));
assert.ok(files.length > 300, 'the build is complete');
for (let i = 0; i < files.length; i += 25) await Promise.all(files.slice(i, i + 25).map(async path => {
    const read = async () => (await ask(path.split('/').map(encodeURIComponent).join('/'))).status;
    let status = await read();
    // An icon that is new in this version is missing (404) until the version reaches every server. A closed file is never asked twice.
    for (let tries = 0; !local && open.test(path) && status === 404 && tries < 45; tries++) { await new Promise(done => setTimeout(done, 2000)); status = await read(); }
    assert.equal(status, open.test(path) ? 200 : 401, path);
}));
// Addresses made to look like an open file do not open a closed one.
for (const path of ['/RouteMaster/family.js/manifest.webmanifest', '/RouteMaster/family.js%3F/manifest.webmanifest', '/RouteMaster/family.js%23/assets/icon-1.png', '/v2/index.html%00/icons/icon-1.png', '/RouteMaster/manifest.webmanifest%2F..%2Ffamily.js'])
    assert.notEqual((await ask(path)).status, 200, path);
if (!local) {
    const plain = await fetch(site.replace('https:', 'http:') + '/', { redirect: 'manual' });
    assert.ok([301, 308].includes(plain.status) && plain.headers.get('location').startsWith(site), 'only https');
    if (!separate || every) {
        const direct = await fetch(site.replace('routemaster-', 'virtual-compass-v2-') + '/', { redirect: 'manual' }).catch(() => ({ status: 0 }));
        assert.ok(direct.status === 404 || direct.status === 0, 'V2 has no address of its own: ' + direct.status);
    }
}
// Tickets from before the change of TICKETS (worker.mjs) are refused.
const until = String(Date.now() + 864e5), old = createHmac('sha256', phrase).update(until).digest('hex');
assert.equal((await ask('/', { headers: { cookie: `route_test=${until}.${old}` } })).status, 401, 'an old ticket');
const enter = phrase => ask('/ieeja', { method: 'POST', body: JSON.stringify({ phrase }) });
assert.equal((await enter('nepareiza-fraze')).status, 403);
const entered = await enter(phrase);
assert.equal(entered.status, 204);
const headers = { cookie: entered.headers.get('set-cookie').split(';')[0] };

const { release, lock } = { release: (await readFile(new URL('../scripts/build-test-site.mjs', import.meta.url), 'utf8')).match(/const release = '(\d+\.\d+)/)[1], lock: JSON.parse(await readFile(new URL('../engine.lock.json', import.meta.url), 'utf8')) };
const readVersion = async () => (await ask('/versija.json', { headers })).json();
// The previous version answers the closed-door checks above just as well, so the new one needs its own wait: twenty answers
// in a row (about eight seconds, because servers switch one by one), at most about two minutes. If it never arrives, the check below fails as before.
if (process.env.EXPECT_COMMIT) for (let good = 0, end = Date.now() + 120e3; good < 20 && Date.now() < end;) {
    const now = await readVersion().catch(() => null);
    good = now?.commit && process.env.EXPECT_COMMIT.startsWith(now.commit) ? good + 1 : 0;
    await new Promise(done => setTimeout(done, good ? 300 : 2000));
}
const version = await readVersion();
assert.ok(version.version.startsWith(release + '.') && version.engine === lock.version, JSON.stringify(version));
if (process.env.EXPECT_COMMIT) assert.ok(process.env.EXPECT_COMMIT.startsWith(version.commit), 'the newest commit is online');
// The licence server: closed without the phrase, no address of its own, and behind the phrase nothing without a Google sign-in. 503 until its database is there.
if (every) {
    for (const path of ['/licences/', '/licences/v1/keys', '/licences/v1/admin/people']) assert.equal((await ask(path)).status, 401, path + ' must be closed');
    if (!local) { const direct = await fetch(site.replace('routemaster-integration-tests', 'routemaster-licences-test') + '/licences/', { redirect: 'manual' }).catch(() => ({ status: 0 })); assert.ok([0, 404].includes(direct.status), 'the licence server has no address of its own: ' + direct.status); }
    const keys = await ask('/licences/v1/keys', { headers }), ready = keys.status === 200; assert.ok(ready || keys.status === 503, 'licence server: ' + keys.status);
    console.log('Licence server: ' + (ready ? 'ready' : 'waits for its database'));
    if (ready) {
        // The panel is only at the administrator's own address, behind Cloudflare Access; here every way into it is closed, also with the phrase.
        const panel = await ask('/licences/', { headers }); assert.equal(panel.status, 302); assert.equal(new URL(panel.headers.get('location')).hostname.split('.')[0], 'routemaster-admin-test');
        for (const [path, body] of [['people'], ['me'], ['settings'], ['session', '{}'], ['out', '{}']]) { const r = await ask('/licences/v1/admin/' + path, { method: body ? 'POST' : 'GET', body, headers: { ...headers, 'x-routemaster': 'admin', 'x-access-jwt': 'a.b.c', 'cf-access-jwt-assertion': 'a.b.c' } }); assert.equal(r.status, 403, path); assert.equal((await r.json()).error, 'admin-address', path); }
        assert.equal((await ask('/licences/v1/session', { method: 'POST', headers, body: '{"credential":"a.b.c"}' })).status, 401);
    }
}
// Issued links without the phrase, the demonstration and the permission to issue new work (docs/ACCOUNTS-LICENSING.md, sections 5, 8, 9).
if (every) {
    const share = (await (await ask('/RouteMaster/routecards/', { headers })).text()).match(/searchParams\.set\('ieeja','([\w-]+)'\)/)[1];
    const given = await ask('/RouteMaster/routewrite/?ieeja=' + share), work = { cookie: (given.headers.get('set-cookie') || '').split(';')[0] }; assert.equal(given.status, 302); assert.equal(given.headers.get('location'), '/RouteMaster/routewrite/');
    for (const path of ['/RouteMaster/routewrite/', '/RouteMaster/routego/run/', '/RouteMaster/routeplay/', '/RouteMaster/routelab/']) assert.equal((await ask(path, { headers: work })).status, 200, path);
    for (const path of ['/RouteMaster/', '/RouteMaster/routecards/', '/RouteMaster/routemap/', '/pasts', '/v2/', '/licences/', '/RouteMaster/demo/']) assert.equal((await ask(path, { headers: work })).status, 401, path + ' is not for participants');
    assert.equal((await ask('/RouteMaster/demo/start.html', { headers })).status, 200);
    const exec = async (body, more = {}) => (await ask('/server/exec', { method: 'POST', headers: { ...headers, ...more }, body: JSON.stringify(body) })).json(), create = more => exec({ action: 'inbox.create', ...more });
    assert.equal((await create()).error, 'no-licence', 'the work server asks for a permission'); assert.equal((await create({ ticket: '9999999999.' + 'a'.repeat(16) + '.' + 'b'.repeat(64) })).error, 'no-licence'); assert.equal((await exec({ action: 'get', code: 'AAAAA' })).error, 'not-found', 'a participant is not asked');
    assert.equal((await ask('/licences/v1/ticket', { method: 'POST', headers, body: '{}' })).status, 401);
    // Nobody gets a permission without an account, also not with the request of the former transition period. That a real permission is accepted
    // needs an account, so it is checked before the deployment (licences/tests/walk.mjs, private repository).
    const old = await ask('/licences/v1/ticket', { method: 'POST', headers, body: '{"transition":true}' }); assert.equal(old.status, 401); assert.equal((await old.json()).error, 'sign-in');
    console.log('Issued links, the demonstration and the permission to issue: ok');
}
for (const path of ['/', '/RouteMaster/', '/RouteMaster/routemap/', '/RouteMaster/routecards/', '/RouteMaster/routecheck/', '/RouteMaster/routewrite/', '/RouteMaster/routego/', '/RouteMaster/routego/run/', ...play, ...board, ...(separate && !every ? [] : ['/v2/'])]) {
    const page = await ask(path, { headers });
    assert.equal(page.status, 200, path); assert.match(await page.text(), /<html/, path);
}
assert.equal((await (await ask('/server/exec', { headers })).json()).service, 'route-shortcode');
const family = await (await ask('/RouteMaster/family.js', { headers })).text();
const url = separate ? '' : JSON.parse(await readFile(new URL('server.json', import.meta.url), 'utf8')).url, used = family.match(/const ROUTE_SHORTCODE_URL = "([^"]*)"/)[1];
assert.equal(used, url || '/server/exec', 'only the test server');
if (url && !local) {
    const info = await (await fetch(url)).json(), wanted = Number((await readFile(new URL('../server/apps-script/Code.gs', import.meta.url), 'utf8')).match(/var VERSION = (\d+)/)[1]);
    // The client is published first and the owner deploys the server after it (AGENTS.md, V5.13.0), so one version behind is the
    // expected state in between; anything older or unknown is still an error.
    assert.ok(info.service === 'route-shortcode' && [wanted, wanted - 1].includes(info.version), 'Apps Script must be version ' + wanted + ' or ' + (wanted - 1) + ': ' + JSON.stringify(info));
    console.log((info.version === wanted ? '' : '::warning::Waiting for the owner to deploy V' + wanted + '. ') + 'Apps Script version ' + info.version);
}
const mailbox = await ask('/pasts', { headers });
assert.equal(mailbox.status, 200); assert.match(await mailbox.text(), /Testa pastkaste/);
if (unknown) console.log('Cloudflare did not know the new address yet: asked again ' + unknown + ' times');
console.log(files.length + ' files closed without the phrase');
console.log('Test environment works: ' + version.version + ' (' + version.commit + ')');
