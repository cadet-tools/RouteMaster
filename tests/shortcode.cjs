const assert = require('node:assert/strict');

// Short codes through the Apps Script server (mocked): RouteCards gives a task code, RouteWrite opens the task from it.
// Synthetic task only. The real Google deployment is checked by the user (docs/APPS-SCRIPT.md).
module.exports = async ({browser, site, record}) => {
    const url = 'https://script.google.com/macros/s/TESTDEPLOYMENT1234567890/exec';
    const store = new Map(), calls = [];
    const context = await browser.newContext({viewport:{width:1280, height:900}});
    context.setDefaultTimeout(15000);
    await context.addInitScript(([u]) => {
        sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}');
        localStorage.setItem('route-suite:dev:on', '1');
        localStorage.setItem('route-suite:dev:shortcode-url', u);
    }, [url]);
    await context.route(url, async route => {
        const body = JSON.parse(route.request().postData() || '{}');
        calls.push(body.action + ':' + (body.kind || ''));
        let out;
        if (body.action === 'put') {
            const code = 'K' + String(store.size + 2).padStart(4, '2').replace(/[01]/g, '2');
            store.set(code, {text: body.text, kind: body.kind});
            out = {ok: true, code};
        } else if (body.action === 'get') {
            const hit = store.get(body.code);
            if (hit && hit.kind !== 'task') store.delete(body.code);
            out = hit ? {ok: true, text: hit.text, kind: hit.kind} : {ok: false, error: 'not-found'};
        } else out = {ok: false, error: 'unknown-action'};
        await route.fulfill({status: 200, contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: JSON.stringify(out)});
    });
    const errors = [];
    try {
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(site + 'routecards/');
        await page.waitForFunction(() => typeof SHORT_CODE !== 'undefined' && !!SHORT_CODE.provider);
        // A task link packed like RouteCards does for a published card.
        const taskLink = await page.evaluate(async published => link('task', await packObj(published)), record.published);
        assert.match(taskLink, /#task=/);
        const code = await page.evaluate(text => shortCodePut(text, 'task'), taskLink);
        assert.match(code, /^[A-Z2-9]{5}$/);
        // Participant: RouteWrite start screen, type the code (lowercase with a space works too).
        const learner = await context.newPage();
        learner.on('pageerror', e => errors.push(e.message));
        await learner.goto(site + 'routewrite/');
        await learner.locator('#assignmentEntryValue').waitFor();
        // Unknown code first: clear message, nothing opens.
        await learner.locator('#assignmentEntryValue').fill('ZZZZZ');
        await learner.locator('#assignmentEntry button[type=submit]').click();
        await learner.locator('#assignmentEntryError').getByText(/nav atrasts|derīgums beidzies/).waitFor();
        await learner.locator('#assignmentEntryValue').fill(code.slice(0, 2).toLowerCase() + ' ' + code.slice(2));
        await learner.locator('#assignmentEntry button[type=submit]').click();
        await learner.waitForFunction(() => typeof page !== 'undefined' && page !== 'studentStart', null, {timeout: 15000});
        const opened = await learner.evaluate(() => ({page, title: typeof task === 'function' ? task()?.title : '', error: document.getElementById('assignmentEntryError')?.textContent || ''}));
        assert.equal(opened.error, '', 'no entry error');
        assert.notEqual(opened.page, 'studentStart');
        console.log('  short code opened RouteWrite page:', opened.page);
        // RouteCards may prepare the remote-submission inbox in the background (covered by remote-submit.cjs).
        assert.deepEqual(calls.filter(call => !call.startsWith('inbox.')), ['put:task', 'get:', 'get:']);
        // Server unreachable: a clear message within the time limit; nothing hangs.
        await context.unroute(url);
        await context.route(url, route => route.abort('connectionrefused'));
        const failed = await page.evaluate(async text => { const t0 = Date.now(); try { await shortCodePut(text, 'task'); return 'no error'; } catch (e) { return e.message + ' @' + (Date.now() - t0); } }, taskLink);
        assert.match(failed, /QR un saite darbojas arī bez interneta/);
        assert.ok(+failed.split('@')[1] < 13000, 'within the time limit');
        // No internet at all: the code field explains it; the full link still opens the task without any server.
        // A separate clean profile: the learner's open task lives in this profile's storage (incl. IndexedDB/service worker).
        const clean = await browser.newContext({viewport: {width: 390, height: 844}});
        try {
        const offline = await clean.newPage();
        offline.on('pageerror', e => errors.push(e.message));
        await offline.goto(site + 'routewrite/');
        await offline.locator('#assignmentEntryValue').waitFor({timeout: 30000});
        await clean.setOffline(true);
        await offline.locator('#assignmentEntryValue').fill('ABCDE');
        await offline.locator('#assignmentEntry button[type=submit]').click();
        await offline.locator('#assignmentEntryError').getByText(/QR un saite darbojas arī bez interneta/).waitFor();
        await offline.locator('#assignmentEntryValue').fill(taskLink);
        await offline.locator('#assignmentEntry button[type=submit]').click();
        await offline.waitForFunction(() => typeof page !== 'undefined' && page !== 'studentStart', null, {timeout: 15000});
        await clean.setOffline(false);
        } finally { await clean.close(); }
        assert.deepEqual(errors, []);
        console.log('Passed: short codes via Apps Script provider — task code opens the task; unknown code explained; unreachable server and offline keep QR/link working.');
    } finally { await context.close(); }
};
