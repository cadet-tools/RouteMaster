'use strict';
// Runs an existing browser test against a running test environment, with its real server instead of the imitation:
//   TEST_PHRASE=… node test-env/run-test.cjs <address> tests/activity-modes.cjs
// When the environment uses its own Apps Script (server.json), tests still go to the built-in server, which has the same
// code: no quotas are used and no e-mails are sent. TEST_REAL_SERVER=1 leaves the way to Apps Script open.
const path = require('node:path');
const { chromium } = require('playwright');
// The log is public: the access ticket must never be in it, also when an error message quotes the request.
const secrets = [process.env.TEST_PHRASE].filter(Boolean);
const hide = text => secrets.reduce((all, secret) => all.replaceAll(secret, '***'), String(text)).replace(/route_test=[^;\s"']*/g, 'route_test=***');
for (const name of ['log', 'warn', 'error']) { const print = console[name].bind(console); console[name] = (...all) => print(hide(require('node:util').format(...all))); }
const stop = error => { console.error(error); process.exit(1); };
process.on('uncaughtException', stop); process.on('unhandledRejection', stop);
(async () => {
    const site = process.argv[2].replace(/\/$/, ''), test = require(path.resolve(process.argv[3]));
    const own = process.env.TEST_ENV ? '' : require('./server.json').url, real = !!own && process.env.TEST_REAL_SERVER === '1';
    // The usual arguments close the way to Google's servers altogether; the real server needs it open.
    const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('../tests/browser-args.cjs').filter(arg => !real || !arg.startsWith('--host-resolver-rules')) });
    const newContext = browser.newContext.bind(browser);
    let calls = 0, fetched = 0, cookie = '';
    // Cloudflare's free plan has a daily limit of requests, and a test opens the same pages dozens of times. So each file is
    // taken from the environment once per run and then answered from here. The server and the version are always asked.
    const files = new Map();
    const take = (method, address) => {
        const url = new URL(address), key = method + ' ' + url.pathname;
        // HEAD asks for the server's time (RoutePlay), so an old answer would be wrong.
        if (method === 'HEAD' || !files.has(key)) {
            fetched++;
            files.set(key, fetch(url, { method, headers: { cookie }, redirect: 'manual' }).then(async answer => {
                if (answer.status === 429) stop(Error('Cloudflare refuses requests (429): ' + (await answer.text()).slice(0, 80)));
                const headers = Object.fromEntries([...answer.headers].filter(([name]) => !['content-encoding', 'content-length', 'transfer-encoding'].includes(name)));
                return { status: answer.status, headers, body: Buffer.from(await answer.arrayBuffer()) };
            }));
        }
        return files.get(key);
    };
    browser.newContext = async (options = {}) => {
        const context = await newContext(options);
        // One sign-in for the run: the ticket is the same for every device.
        if (cookie) await context.addCookies([{ name: cookie.split('=')[0], value: cookie.split('=')[1], url: site, httpOnly: true, secure: true, sameSite: 'Lax' }]);
        else {
            const entered = await context.request.post(site + '/ieeja', { data: { phrase: process.env.TEST_PHRASE } });
            if (entered.status() !== 204) throw Error(entered.status() === 429 ? 'Sign-in answers 429: the daily limit of Cloudflare is spent, or too many wrong phrases' : 'The phrase was refused: ' + entered.status());
            cookie = (await context.cookies(site)).map(c => c.name + '=' + c.value).join('; ');
        }
        for (const { value } of await context.cookies(site)) { secrets.push(value); if (process.env.GITHUB_ACTIONS) process.stdout.write('::add-mask::' + value + '\n'); }
        // Tests bring their own imitation of the server, which must not answer here.
        const route = context.route.bind(context);
        context.route = async (address, ...rest) => /script\.google/.test(String(address)) ? undefined : route(address, ...rest);
        let offline = false;
        const setOffline = context.setOffline.bind(context);
        context.setOffline = off => { offline = off; return setOffline(off); };
        // The browser calls a page secure only when it came over the network itself, so a test of installing asks for that.
        const direct = !!options.extraHTTPHeaders?.['x-test-direct'];
        await route(url => !direct && url.origin === new URL(site).origin && !/^\/(server|ieeja|pasts|versija\.json)/.test(url.pathname), async r => {
            const method = r.request().method();
            if (!['GET', 'HEAD'].includes(method)) return r.continue();
            if (offline) return r.abort('internetdisconnected');
            try {
                const file = await take(method, r.request().url());
                // The browser follows a redirect itself; Playwright cannot answer with one in every case.
                if (file.status >= 300 && file.status < 400) return await r.continue();
                await r.fulfill(file);
            } catch (error) { if (!/has been closed|already handled/.test(error.message)) throw error; }
        });
        if (own && !real) await route(own, async r => {
            try {
                const answer = await fetch(site + '/server/exec', { method: r.request().method(), body: r.request().postData() || undefined, headers: { cookie, 'x-route-test': encodeURIComponent(process.env.TEST_PHRASE) } });
                await r.fulfill({ status: answer.status, body: await answer.text(), headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' } });
            } catch (error) { if (!/has been closed/.test(error.message)) throw Error('The built-in server did not answer: ' + error.name); }
        });
        // The automatic leader has no licence account, so the permission to issue new work is signed for this run (test-env/worker.mjs).
        if (!own && !/licence\.cjs$/.test(process.argv[3])) await route(url => url.origin === new URL(site).origin && url.pathname === '/server/exec', r => r.continue({ headers: { ...r.request().headers(), 'x-route-test': encodeURIComponent(process.env.TEST_PHRASE) } }));
        // Nothing in the test environment may reach the public server.
        await route(url => url.hostname === 'script.google.com' && url.origin + url.pathname !== own, async r => { await r.abort(); stop(Error('Another server called: ' + r.request().url())); });
        context.on('request', r => {
            if (r.url() === (own || site + '/server/exec')) calls++;
        });
        // How the real server behaves: only the action, the time and the error code, never what was sent.
        if (real) {
            const about = (r, end) => { if (r.url() === own && r.method() === 'POST') console.log('  Apps Script ' + (/"action":"([\w.]+)"/.exec(r.postData() || '')?.[1] || '?') + ' ' + ((Date.now() - r.at) / 1000).toFixed(1) + ' s ' + end); };
            context.on('request', r => { r.at = Date.now(); });
            context.on('requestfailed', r => about(r, 'failed: ' + r.failure()?.errorText));
            context.on('requestfinished', async r => { const to = r.redirectedTo(); if (!to) about(r, 'answered without a redirect: ' + (await r.response())?.status()); });
            context.on('response', async r => {
                const from = r.request().redirectedFrom(); if (from?.url() !== own || from.method() !== 'POST') return;
                const body = await r.json().catch(() => null); about(from, r.status() + ' ' + (body ? body.ok ? 'ok' : body.error : 'not JSON'));
            });
        }
        // A test works as a leader with a licence, and nobody renews the made-up certificate here. The licence and demonstration tests have their own
        // state, and RouteTools needs no licence and checks exactly what it keeps.
        if (!['licence', 'demo', 'route-tools'].includes(path.basename(process.argv[3], '.cjs'))) { await require('../tests/licence-seed.cjs').seed(context); await route(/\/licences\/v1\//, r => r.fulfill({ status: 503, json: { error: 'not-ready' } })); }
        await context.addInitScript(() => { try { if (!sessionStorage.getItem('route-suite:entry')) sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); } catch { } });
        return context;
    };
    try { await test({ browser, site: site + '/RouteMaster/' }); console.log((real ? 'Apps Script' : 'Built-in test server') + ' calls: ' + calls + ', files taken from the environment: ' + fetched); } finally { await browser.close(); }
})().catch(stop);
