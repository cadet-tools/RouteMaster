'use strict';
// Runs an existing browser test against the published version: node production/run-test.cjs <address> tests/map-to-grade.cjs
// The pages are the published ones. The server, Google and map pictures are imitated: a check writes nothing to the public server.
const path = require('node:path');
const { chromium } = require('playwright');
(async () => {
    const site = process.argv[2].replace(/\/$/, ''), test = require(path.resolve(process.argv[3])), host = new URL(site).hostname;
    // The arguments also keep the names of Google's script servers from resolving at all.
    const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('../tests/browser-args.cjs') });
    const newContext = browser.newContext.bind(browser);
    browser.newContext = async (options = {}) => {
        const context = await newContext(options);
        await context.route(url => /^http/.test(url.protocol) && url.hostname !== host, route => route.request().resourceType() === 'image'
            ? route.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#cde"/></svg>' }) : route.abort());
        await context.addInitScript(() => { try { if (!sessionStorage.getItem('route-suite:entry')) sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); } catch { } });
        return context;
    };
    try { await test({ browser, site: site + '/' }); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
