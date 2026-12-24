const assert = require('node:assert/strict');

// Clear all data (RouteCheck danger dialog pattern): confirmation step and random code; synthetic data only.
module.exports = async ({browser,site}) => {
    const context = await browser.newContext();
    context.setDefaultTimeout(12000);
    try {
        const page = await context.newPage();
        await page.goto(site+'#groups');
        await page.locator('#group input').fill('Dzēšamā grupa');
        await page.locator('#group button').click();
        await page.evaluate(() => localStorage.setItem('routemaster:routecards:v1:v4:workspace', JSON.stringify({v:4,activeId:'',tasks:{}})));
        // V5.10.0 namespaces: desktop-notification choice (Master) and the remote-mode note of a task (RouteWrite).
        await page.evaluate(() => { localStorage.setItem('route-suite:v1:desktop-notices', '1'); localStorage.setItem('routemaster:routewrite:v1:mode:test', '{"rm":1}'); });
        // The leader's local map files (RouteMap) live in their own database and must go as well.
        for (const name of ['route-suite-map', 'route-suite-sync']) await page.evaluate(name => new Promise((done, fail) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore('assets'); r.onsuccess = () => { r.result.close(); done(); }; r.onerror = () => fail(r.error); }), name);
        await page.goto(site+'#data');
        await page.locator('#wipe-all').click();
        const go = page.locator('dialog #wipe-go');
        assert.equal(await go.isDisabled(), true);
        assert.equal(await page.locator('#wipe-code').isDisabled(), true);
        await page.locator('#wipe-ok').check();
        await page.locator('#wipe-code').fill('XXXXX');
        assert.equal(await go.isDisabled(), true);
        await page.locator('dialog button[value=cancel]').click();
        assert.equal(await page.evaluate(() => routeSuite.read('master').groups.length), 1);
        // Open instructor tabs (as in real use) must reload and must not write their old state back.
        const cards = await context.newPage(); await cards.goto(site+'routecards/?view=tasks'); await cards.waitForFunction(() => typeof render === 'function');
        const check = await context.newPage(); await check.goto(site+'routecheck/?view=review'); await check.waitForFunction(() => typeof render === 'function');
        // A card with a recognisable title lives in the open RouteCards tab's memory and storage.
        await cards.evaluate(() => { title = 'Veca dzēšamā kartīte'; saveWorkspace(); window.__before = 1; });
        await check.evaluate(() => { window.__before = 1; });
        assert.ok((await page.evaluate(() => localStorage.getItem('routemaster:routecards:v1:v4:workspace'))).includes('Veca dzēšamā kartīte'));
        await page.goto(site+'#data'); await page.locator('#wipe-all').click(); await page.locator('#wipe-ok').check();
        await page.locator('#wipe-code').fill(await page.locator('dialog .danger-code').textContent());
        await page.bringToFront();
        // Layout: icon, title, list, steps, code and buttons stacked and aligned (V5.9.5: Master form rules broke it).
        const box = await page.locator('dialog .danger-box').evaluate(el => {
            const r = s => el.querySelector(s).getBoundingClientRect();
            return {display:getComputedStyle(el).display, ico:r('.danger-ico'), title:r('h2'), step:r('.danger-step'), input:r('.danger-input'), actions:r('.danger-actions'), box:el.getBoundingClientRect()};
        });
        assert.equal(box.display, 'grid');
        assert.ok(box.ico.bottom <= box.title.top + 1, 'icon above the title');
        assert.ok(box.step.bottom <= box.input.top && box.input.bottom <= box.actions.top, 'steps, code and buttons in order');
        assert.ok(Math.abs(box.input.left - box.step.left) < 2 && Math.abs(box.input.right - box.actions.right) < 2, 'aligned to the same edges');
        await Promise.all([page.waitForEvent('load'), go.click()]);
        await page.locator('#main h1').first().waitFor();
        const routeKeys = p => p.evaluate(() => Object.keys(localStorage).filter(k => (k.startsWith('route-suite:v1:') || k.startsWith('routemaster:')) && k !== 'route-suite:v1:ui-language'));
        assert.ok((await routeKeys(page)).every(k => /:workspace$/.test(k)), 'only reloaded tools may create a fresh workspace');
        assert.deepEqual(await page.evaluate(() => Object.keys(sessionStorage).filter(k => k.startsWith('route-suite:') && !['route-suite:entry','route-suite:warm'].includes(k))), []);
        assert.ok(!(await page.evaluate(() => indexedDB.databases())).some(d => ['route-suite-map', 'route-suite-sync'].includes(d.name)), 'map files and earlier sync states deleted');
        for (const tab of [cards, check]) await tab.waitForFunction(() => !window.__before, null, {timeout: 8000});
        // The reloaded tools are empty; using them and closing them writes nothing old back.
        await cards.bringToFront(); await cards.waitForTimeout(500); await cards.close({runBeforeUnload: true});
        await check.close({runBeforeUnload: true});
        await page.reload(); await page.locator('#main h1').first().waitFor();
        assert.equal(await page.evaluate(() => routeSuite.read('master')?.groups?.length || 0), 0, 'data stays deleted after reload');
        const keys = await routeKeys(page);
        assert.ok(keys.every(k => /:workspace$/.test(k)), 'only fresh empty tool workspaces may appear: ' + keys);
        for (const k of keys) {
            const ws = JSON.parse(await page.evaluate(key => localStorage.getItem(key), k));
            assert.ok(!JSON.stringify(ws).includes('Veca dzēšamā kartīte'), 'old card not written back into ' + k);
            assert.ok(Object.values(ws.tasks || {}).every(r => !r.published && !(r.subs || []).length), 'only a fresh blank record: ' + JSON.stringify(Object.values(ws.tasks).map(r => [r.title, (r.refs||[]).length, !!r.published])));
        }
        console.log('Passed: clear all data with one action — confirmation and code, aligned dialog, cancel keeps data, open RouteCards/RouteCheck tabs reload and write nothing back, still empty after reload.');
    } finally { await context.close(); }
};
