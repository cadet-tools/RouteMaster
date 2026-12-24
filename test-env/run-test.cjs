'use strict';
// Runs an existing browser test against a running test environment, with its real server instead of the imitation:
//   TEST_PHRASE=… node test-env/run-test.cjs <address> tests/activity-modes.cjs
// When the environment uses its own Apps Script (server.json), tests still go to the built-in server, which has the same
// code: no quotas are used and no e-mails are sent. TEST_REAL_SERVER=1 leaves the way to Apps Script open.
const path = require('node:path');
const { chromium } = require('playwright');
(async () => {
    const site = process.argv[2].replace(/\/$/, ''), test = require(path.resolve(process.argv[3]));
    const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('../tests/browser-args.cjs') });
    const newContext = browser.newContext.bind(browser);
    const own = require('./server.json').url, real = !!own && process.env.TEST_REAL_SERVER === '1';
    let calls = 0;
    browser.newContext = async (options = {}) => {
        const context = await newContext(options);
        const entered = await context.request.post(site + '/ieeja', { data: { phrase: process.env.TEST_PHRASE } });
        if (entered.status() !== 204) throw Error('The phrase was refused: ' + entered.status());
        // Tests bring their own imitation of the server, which must not answer here.
        const route = context.route.bind(context);
        context.route = async (address, ...rest) => /script\.google/.test(String(address)) ? undefined : route(address, ...rest);
        if (own && !real) await route(own, async r => r.fulfill({ response: await context.request.fetch(site + '/server/exec', { method: r.request().method(), data: r.request().postData() || undefined }), headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' } }));
        // Nothing in the test environment may reach the public server.
        context.on('request', r => {
            if (/^https:\/\/script\.google\./.test(r.url()) && r.url().split('?')[0] !== own) { console.error('Another server called: ' + r.url()); process.exit(1); }
            if (r.url() === (own || site + '/server/exec')) calls++;
        });
        await context.addInitScript(() => { try { if (!sessionStorage.getItem('route-suite:entry')) sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); } catch { } });
        return context;
    };
    try { await test({ browser, site: site + '/RouteMaster/' }); console.log((real ? 'Apps Script' : 'Built-in test server') + ' calls: ' + calls); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
