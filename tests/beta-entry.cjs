'use strict';
// The door of the joint test address (test-env/worker.mjs, beta.mjs): the shared phrase works as before, a beta tester gets only what the
// licence server allows, and nobody can name himself a tester. No browser; the licence server is made up here.  node tests/beta-entry.cjs
const assert = require('node:assert/strict'), { registerHooks } = require('node:module'), path = require('node:path'), { pathToFileURL } = require('node:url');
const phrase = 'synthetic-only-phrase', site = 'https://test.invalid';
// The test server needs Cloudflare; its part here is only the count of wrong phrases.
const stub = { resolve: (name, context, next) => name === './server.mjs' ? { url: 'data:text/javascript,export class TestServer{}', shortCircuit: true } : next(name, context) };
const html = '<html><head></head><body><ul>\n<li><a href="RouteMaster/">x</a></li></ul></body></html>';

module.exports = async () => {
    registerHooks(stub); const { default: worker } = await import(pathToFileURL(path.join(__dirname, '../test-env/worker.mjs'))), { MODULES } = await import(pathToFileURL(path.join(__dirname, '../test-env/beta.mjs')));
    let tries = 0, calls = [], tester = { id: 7, email: 't@example.invalid', modules: ['map'], features: [], ends_at: Date.now() + 9 * 864e5 }, error = null, down = false; const realNow = Date.now;
    const env = { TEST_PHRASE: phrase, ASSETS: { fetch: async r => new Response(/\.js$/.test(new URL(r.url).pathname) ? 'code' : html, { headers: { 'content-type': /\.js$/.test(new URL(r.url).pathname) ? 'text/javascript' : 'text/html' } }) }, V2: { fetch: async () => new Response(html, { headers: { 'content-type': 'text/html' } }) },
        SERVER: { idFromName: () => 1, get: () => ({ loginBlocked: async () => tries >= 10, loginFailed: async () => { tries++; }, info: async () => '{}', mails: async () => [] }) },
        LICENCES: { fetch: async (url, options) => {
            const r = url instanceof Request ? url : new Request(url, options), at = new URL(r.url).pathname; calls.push([at, r.headers.get('x-beta-tester')]); if (down) throw Error('down');
            if (at.endsWith('/enter')) { const { credential } = await r.json(); return credential === 'good' ? Response.json(tester) : Response.json({ error: 'not-tester' }, { status: 403 }); }
            if (at.endsWith('/access')) return error ? Response.json({ error }, { status: 403 }) : Response.json(tester);
            return Response.json({ seen: r.headers.get('x-beta-tester') });
        } } };
    const ask = (at, cookie, options = {}) => worker.fetch(new Request(site + at, { redirect: 'manual', ...options, headers: { accept: 'text/html', ...options.headers, ...(cookie && { cookie }) } }), env);
    const enter = async body => { const r = await ask('/ieeja', null, { method: 'POST', body: JSON.stringify(body) }); return [r.status, (r.headers.get('set-cookie') || '').split(';')[0], r]; };
    const pages = Object.values(MODULES).flat().map(f => `/RouteMaster/${f}/`).concat('/v2/');

    assert.equal((await ask('/')).headers.get('referrer-policy'), 'strict-origin-when-cross-origin', 'Google refuses its button without the address of the page');
    // The phrase: everything as before, and the licence server is not even asked.
    const [ok, owner] = await enter({ phrase }); assert.equal(ok, 204); for (const at of ['/', '/RouteMaster/', '/pasts', ...pages]) { const r = await ask(at, owner); assert.equal(r.status, 200, at); assert.ok(!(await r.text()).includes('ROUTE_BETA')); } assert.deepEqual(calls, []);
    assert.deepEqual(await (await ask('/licences/v1/beta/me', owner, { headers: { 'x-beta-tester': '7' } })).json(), { seen: null }, 'a visitor cannot name himself a tester');
    console.log('The phrase opens everything as before: ok');

    assert.equal((await enter({ credential: 'bad' }))[0], 403); assert.equal(tries, 1, 'a refused account counts as a wrong try'); const [, beta, answer] = await enter({ credential: 'good' }); assert.match(beta, /^route_beta=7\./); assert.match(answer.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/); assert.ok(Number(answer.headers.get('set-cookie').match(/Max-Age=(\d+)/)[1]) <= 9 * 86400, 'not longer than the access');
    for (const at of ['/', '/RouteMaster/', '/RouteMaster/routemap/', '/RouteMaster/routewrite/', '/RouteMaster/routego/run/', '/RouteMaster/family.js']) assert.equal((await ask(at, beta)).status, 200, at);
    for (const at of [...pages.filter(p => !p.includes('routemap')), '/v2/index.html', '/RouteMaster/routecards/index.html', '/pasts', '/pasts.json']) assert.equal((await ask(at, beta)).status, 403, at);
    const start = await (await ask('/', beta)).text(); assert.match(start, /a\[href\*="routecards\/"\]/); assert.doesNotMatch(start, /a\[href\*="routemap\/"\]/); assert.match(start, /licences\/beta/); assert.match(start, /ROUTE_BETA=\{"modules":\["map"\]/);
    assert.deepEqual(await (await ask('/licences/v1/beta/me', beta, { headers: { 'x-beta-tester': '1' } })).json(), { seen: '7' });
    console.log('A tester: the allowed modules, the participant pages, not the shared mailbox: ok');

    // Made-up tickets: another tester, a longer time, a phrase ticket's signature.
    const [id, until, sign] = beta.split('=')[1].split('.'); for (const bad of [`8.${until}.${sign}`, `${id}.${Number(until) + 1}.${sign}`, `${id}.${until}.${'0'.repeat(64)}`, `${id}.${until}.${owner.split('.')[1]}`]) assert.equal((await ask('/', 'route_beta=' + bad)).status, 401); assert.equal((await ask('/', 'route_test=' + until + '.' + sign)).status, 401);
    // Revoked: the next page closes at once, files within half a minute; a fault is not «revoked» and keeps the ticket.
    down = true; const fault = await ask('/RouteMaster/', beta); assert.equal(fault.status, 503); assert.equal(fault.headers.get('set-cookie'), null); assert.equal((await ask('/RouteMaster/', owner)).status, 200, 'the phrase does not need the licence server'); down = false;
    await ask('/RouteMaster/', beta); error = 'beta-revoked'; assert.equal((await ask('/RouteMaster/family.js', beta)).status, 200); const closed = await ask('/RouteMaster/', beta); assert.equal(closed.status, 401); assert.match(await closed.text(), /why="beta-revoked"/); assert.match(closed.headers.get('set-cookie'), /route_beta=;.*Max-Age=0/); assert.equal((await ask('/RouteMaster/family.js', beta)).status, 401);
    error = null; await ask('/RouteMaster/', beta); error = 'beta-ended'; Date.now = () => realNow() + 31e3; try { assert.equal((await ask('/RouteMaster/family.js', beta)).status, 401); Date.now = () => realNow() + 10 * 864e5; assert.equal((await ask('/', beta)).status, 401); } finally { Date.now = realNow; }
    tries = 10; assert.equal((await enter({ credential: 'good' }))[0], 429);
    // Without a licence server the address works with the phrase only.
    delete env.LICENCES; tries = 0; assert.equal((await ask('/', beta)).status, 401); assert.equal((await ask('/', owner)).status, 200); assert.equal((await enter({ credential: 'good' }))[0], 403);
    console.log('Made-up, revoked and ended access is closed: ok'); console.log('beta-entry: OK');
};
if (require.main === module) module.exports().catch(error => { console.error(error); process.exit(1); });
