'use strict';
// Runs an existing browser test against a running test environment, with its real server instead of the imitation:
//   TEST_PHRASE=… node test-env/run-test.cjs <address> tests/activity-modes.cjs
const path = require('node:path');
const { chromium } = require('playwright');
(async () => {
    const site = process.argv[2].replace(/\/$/, ''), test = require(path.resolve(process.argv[3]));
    const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('../tests/browser-args.cjs') });
    const newContext = browser.newContext.bind(browser);
    let calls = 0;
    browser.newContext = async (options = {}) => {
        const context = await newContext(options);
        const entered = await context.request.post(site + '/ieeja', { data: { phrase: process.env.TEST_PHRASE } });
        if (entered.status() !== 204) throw Error('The phrase was refused: ' + entered.status());
        // Nothing in the test environment may reach the public server.
        context.on('request', r => {
            if (/^https:\/\/script\.google/.test(r.url())) { console.error('Public server called: ' + r.url()); process.exit(1); }
            if (r.url() === site + '/server/exec') calls++;
        });
        await context.addInitScript(() => { try { if (!sessionStorage.getItem('route-suite:entry')) sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); } catch { } });
        return context;
    };
    try { await test({ browser, site: site + '/RouteMaster/' }); console.log('Test server calls: ' + calls); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
