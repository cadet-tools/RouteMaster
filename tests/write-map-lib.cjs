'use strict';
// Shared steps of the RouteWrite map tests: a built site served from its folder, a published task and a participant at work.
// Synthetic data only; no request leaves the test (map tiles are a drawn picture).
const fs = require('node:fs');
const path = require('node:path');

const ORIGIN = 'http://localhost:3999', BASE = ORIGIN + '/RouteMaster/';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
    '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const TILE = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#e9efdc"/><path d="M0 190Q90 120 256 150M40 0Q90 120 60 256" fill="none" stroke="#b98a4e" stroke-width="2"/><path d="M0 60L256 90" stroke="#fff" stroke-width="7"/><path d="M0 60L256 90" stroke="#777" stroke-width="1"/></svg>';

async function serve(browser, dir, options = {}) {
    const context = await browser.newContext({ serviceWorkers: 'block', locale: 'lv-LV', ...options });
    context.setDefaultTimeout(15000);
    const requests = [];
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        requests.push(url.href);
        if (url.origin !== ORIGIN) return route.request().resourceType() === 'image' ? route.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: TILE }) : route.abort();
        const file = path.join(dir, decodeURIComponent(url.pathname.slice('/RouteMaster/'.length)).replace(/\/$|^$/, m => m + 'index.html'));
        return fs.existsSync(file) ? route.fulfill({ contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) }) : route.fulfill({ status: 404, body: '' });
    });
    await context.addInitScript(() => { try { sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); } catch { } });
    return { context, requests };
}
// The start logo is gone and the first page is drawn. The conditions are separate because a promise counts as true while waiting.
const ready = async page => {
    await page.waitForFunction(() => typeof appReady !== 'undefined');
    await page.evaluate(() => appReady);
    await page.waitForFunction(() => !document.getElementById('startup') && !document.body.classList.contains('starting'));
};

// A task as RouteCards publishes it. `patch` changes the public task before the link is made.
async function publishTask(browser, dir, { cfg = {}, patch = {} } = {}) {
    const { context } = await serve(browser, dir, { viewport: { width: 1280, height: 900 } });
    try {
        const page = await context.newPage();
        await page.goto(BASE + 'routecards/'); await ready(page);
        return await page.evaluate(async ([settings, extra]) => {
            title = 'Meža aplis'; refs = sampleRefs(8).slice(0, 5); Object.assign(cfg, settings); saveWorkspace();
            await publish(true);
            Object.assign(publicTask, extra);
            return { link: link('task', await packObj(publicTask)), id: publicTask.id, refs };
        }, [cfg, patch]);
    } finally { await context.close(); }
}
const finishTutorial = page => page.evaluate(() => { for (let s = 0; s < 30 && !tutorialDone; s++) { tutorialSolve(); tutorialNext(); } render(); });
const fillPerson = async page => {
    await page.evaluate(() => { name = 'Anna Testa'; studentGroup = 'Grupa A'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; saveDraft(true); render(); });
    await page.waitForFunction(() => !document.getElementById('route-work-boot')); // the boot screen between the start and the work
};

async function launch() {
    const { chromium } = require('playwright');
    return chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') });
}
module.exports = { BASE, serve, ready, publishTask, finishTutorial, fillPerson, launch };
