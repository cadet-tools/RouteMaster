'use strict';
// The remote server for browser tests: the real server/apps-script/Code.gs in memory, reached through the same requests as
// the deployed one. Sessions, the atomic submit, grading, release and incidents are therefore the server's own logic.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

function createServer() {
    const env = require('./apps-script.cjs').services({ get now() { return Date.now(); } });
    const gs = vm.createContext(env.context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'server', 'apps-script', 'Code.gs'), 'utf8'), gs);
    gs.install();
    const requests = [];
    const call = body => JSON.parse(gs.doPost({postData: {contents: JSON.stringify(body)}}).text);
    return {
        requests, call, mails: env.mails,
        sent: action => requests.filter(r => r.action === action),
        rows: name => Object.values(env.books).flatMap(b => b[name] ? b[name].rows : []),
        mock: ctx => ctx.route('https://script.google.com/**', route => {
            const req = route.request();
            if (req.method() === 'OPTIONS') return route.fulfill({status: 204, headers: {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}});
            const body = req.method() === 'POST' ? JSON.parse(req.postData() || '{}') : {};
            if (body.action) requests.push(body);
            return route.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: req.method() === 'GET' ? gs.doGet().text : JSON.stringify(call(body))});
        })
    };
}

// A test run alone (node tests/<x>.cjs <site>) works exactly like inside module-flow: the local workspace is chosen up front
// (otherwise Master shows the sign-in step) and the deployed Apps Script is never reached.
function runAlone(test) {
    (async () => {
        const { chromium } = require('playwright');
        const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') });
        const newContext = browser.newContext.bind(browser);
        browser.newContext = async ({ noEntry, ...options } = {}) => {
            const context = await newContext(options);
            await context.route(/^https:\/\/script\.google(usercontent)?\.com\//, route => route.abort());
            if (!noEntry) await context.addInitScript(() => { try { if (!sessionStorage.getItem('route-suite:entry')) sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); } catch { } });
            return context;
        };
        try { await test({ browser, site: process.argv[2] || 'http://127.0.0.1:3036/RouteMaster/' }); } finally { await browser.close(); }
    })().catch(error => { console.error(error); process.exit(1); });
}
module.exports = { createServer, runAlone };
