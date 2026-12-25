const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// V5.13.1 (synthetic data; real Code.gs V10 in memory): «when everybody submitted» with 2 individual links —
// the earlier participant's page shows the detailed summary by itself after the last submission (no button pressed);
// the wording follows the mode; Master shows «Dalībniekam izsniegts» only when the participant really has the summary.
module.exports = async ({browser, site}) => {
    const env = require('./apps-script.cjs').services({ get now() { return Date.now(); } });
    const gs = vm.createContext(env.context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'server', 'apps-script', 'Code.gs'), 'utf8'), gs);
    gs.install();
    const calls = []; let blockStatus = false;
    const mock = ctx => ctx.route('https://script.google.com/**', route => {
        const req = route.request();
        if (req.method() === 'OPTIONS') return route.fulfill({status: 204, headers: {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}});
        const body = req.method() === 'POST' ? JSON.parse(req.postData() || '{}') : {};
        if (body.action) calls.push(body.action);
        if (blockStatus && body.action === 'grade.status') return route.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: JSON.stringify({ok: false, error: 'busy'})});
        return route.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: req.method() === 'GET' ? gs.doGet().text : gs.doPost({postData: {contents: JSON.stringify(body)}}).text});
    });
    const teacherCtx = await browser.newContext({viewport: {width: 1280, height: 900}});
    teacherCtx.setDefaultTimeout(20000); await mock(teacherCtx);
    const errors = [], learners = [];
    const settled = pg => pg.waitForFunction(() => typeof page === 'string' && !document.querySelector('#startup:not([hidden])')?.checkVisibility?.() && !document.body.classList.contains('starting'));
    try {
        const teacher = await teacherCtx.newPage(); teacher.on('pageerror', e => errors.push('teacher: ' + e.message));
        await teacher.goto(site + '#activities');
        await teacher.evaluate(() => routeSuite.write('master-profile', 'Ilze Ozola'));
        await teacher.locator('#activity [name=name]').fill('V5131 visi');
        await teacher.locator('#activity [name=remote][value="1"]').check();
        await teacher.locator('#activity [name=access]').selectOption('codes');
        await teacher.locator('#activity [name=seats]').fill('2');
        await teacher.locator('#activity [name=feedback]').selectOption('all');
        await teacher.locator('#activity [name=confirmPlan]').check();
        await teacher.locator('#activity button[type=submit]').click();
        await teacher.waitForURL(/#activities\//);
        const activityId = teacher.url().split('#activities/')[1];
        await teacher.locator('#assign [name=newGroup]').fill('Grupa A');
        await teacher.locator('#assign button[type=submit]').click();
        await Promise.all([teacher.waitForURL(/routecards\//), teacher.locator('#give-card a.button').click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'editor' && !!workspace.activeId);
        await teacher.evaluate(() => { title = 'V5131 kartīte'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 3); saveWorkspace(); });
        const refsJson = await teacher.evaluate(() => JSON.stringify(refs));
        await teacher.goto(site + '#activities/' + activityId);
        await teacher.locator('#assign [name=newGroup]').fill('Grupa B');
        await teacher.locator('#assign button[type=submit]').click();
        await teacher.locator('h2', {hasText: 'Grupa B · kartītes un rezultāti'}).waitFor();
        await teacher.locator('#give-card select option', {hasText: 'V5131 kartīte'}).waitFor({state: 'attached'});
        await teacher.locator('#give-card select').selectOption(await teacher.locator('#give-card select option', {hasText: 'V5131 kartīte'}).getAttribute('value'));
        await teacher.locator('#give-card button[type=submit]').click();
        await teacher.locator('.chosen-card').filter({hasText: 'V5131 kartīte'}).waitFor();
        await Promise.all([teacher.waitForURL(/routecards\/.*view=qr/), teacher.locator('.chosen-card a.button', {hasText: 'Atvērt uzdevuma lapu'}).click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'qr' && !!activeRecord()?.cardId);
        await settled(teacher);
        await teacher.locator('.grp-row.on [data-route-time-form] [name=limit]').fill('20');
        await teacher.locator('.grp-row.on [data-route-time-form] button[type=submit]').click();
        await teacher.locator('.grp-row.on [data-route-time-form].ok').waitFor();
        await require('./start-group.cjs').press(teacher, teacher.locator('.grp-row.on [data-a=grpStart]'));
        await teacher.waitForFunction(() => !!publicTask && publicTask.rm === 1 && publicTask.af === 'all' && !!assignmentLink);
        await teacher.locator('#remote-give .remote-codes li').nth(1).waitFor({timeout: 30000});
        const links = await teacher.locator('#remote-give .remote-codes code').allInnerTexts();
        const pubId = await teacher.evaluate(() => publicTask.id);
        // Two participants on their own phones.
        const open = async (link, who) => {
            const ctx = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
            ctx.setDefaultTimeout(30000); await mock(ctx);
            const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(who + ': ' + e.message));
            await pg.goto(link);
            await pg.waitForFunction(() => /^#task=/.test(location.hash) && typeof page !== 'undefined' && page === 'student' && publicTask?.rm === 1 && !!document.querySelector('#main .tutorial') && !document.body.classList.contains('starting'));
            await pg.evaluate(() => { while (tutorialStep < tutorialSteps().length - 1) { tutorialSolve(); tutorialNext(); } tutorialAgree = true; tutorialCalcOpened = true; render(); });
            await pg.locator('[data-a=tutorialNext]').click();
            await pg.locator('dialog.route-confirm[open]').locator('button[value=yes]').click();
            await pg.waitForFunction(() => startedAt > 0 && tutorialDone);
            await pg.evaluate(([r, n]) => { const refs = JSON.parse(r); name = n; studentGroup = 'Grupa B'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola';
                answers[0] = { ...answers[0], from: refs[0].from, to: refs[0].to, angle: String(refs[0].angle), distance: String(refs[0].distance) }; saveDraft(true); }, [refsJson, who]);
            await pg.evaluate(() => submit());
            await pg.waitForFunction(() => subview === 'sent' && !!packetLink, null, {timeout: 30000});
            await pg.locator('#remote-send .remote-summary-pct').waitFor();
            learners.push(ctx);
            return pg;
        };
        const first = await open(links[0], 'Anna Testa');
        // Mode wording: the detail comes when everybody submitted; nothing to press.
        const waitingText = await first.locator('#remote-send .remote-summary').innerText();
        assert.match(waitingText, /kad visi dalībnieki iesniegs darbus/);
        assert.match(waitingText, /nekas nav jāspiež/);
        assert.doesNotMatch(waitingText, /Spiediet|kad vadītājs to atvērs/);
        assert.equal(await first.locator('[data-remote-summary]').count(), 0, 'no detail before everybody submitted');
        await open(links[1], 'Bruno Testa');
        // The first participant's page shows the detail by itself (automatic check, no button pressed).
        const t0 = Date.now();
        await first.locator('[data-remote-summary]').waitFor({timeout: 25000});
        console.log('  detail appeared after ' + Math.round((Date.now() - t0) / 1000) + ' s without a click');
        // Master: the individual link gave the short summary at submission → «Dalībniekam izsniegts».
        await teacher.goto(site + '#inbox');
        await teacher.waitForFunction(() => routeData.works().filter(w => /Testa$/.test(w.name)).length === 2, null, {timeout: 60000});
        await teacher.goto(site + '#results');
        await teacher.locator('.res-row .issued-chip').first().waitFor();
        assert.equal(await teacher.locator('.res-row .issued-wait').count(), 0);
        // A shared link before the group ended: the server prepared it, the participant does not have it yet.
        blockStatus = true;
        await teacher.evaluate(([id, pub]) => { const m = routeSuite.read('master'); m.activities.find(a => a.id === id).access = 'shared'; routeSuite.write('master', m);
            localStorage.removeItem('route-suite:v1:summary-open:' + pub); localStorage.removeItem('route-suite:v1:released:' + pub); }, [activityId, pubId]);
        await teacher.reload(); await teacher.locator('.res-row').first().waitFor();
        await teacher.locator('.res-row .issued-wait').first().waitFor();
        assert.equal(await teacher.locator('.res-row .issued-chip').count(), 0, 'shared link: not shown as given before the summary is open');
        assert.match(await teacher.locator('.res-row .issued-wait').first().innerText(), /Dalībniekam vēl nav izsniegts/);
        // V5.13.2 Master asks the server itself (V10 grade.status) — no RouteCards page needed: everybody submitted → given.
        blockStatus = false; const n0 = calls.filter(c => c === 'grade.status').length;
        await teacher.reload(); await teacher.locator('.res-row').first().waitFor();
        await teacher.locator('.res-row .issued-chip').first().waitFor({timeout: 20000});
        assert.ok(calls.filter(c => c === 'grade.status').length > n0, 'status asked by Master');
        assert.ok(await teacher.evaluate(pub => !!localStorage.getItem('route-suite:v1:summary-open:' + pub), pubId));
        assert.equal(await teacher.locator('.res-row .issued-wait').count(), 0);
        assert.deepEqual(errors, []);
        console.log('Passed: V5.13.2 — Master syncs the summary status with the server (V10) without RouteCards; V5.13.1 — «when everybody submitted»: the summary appears by itself after the last submission, mode wording, «Dalībniekam izsniegts» only when actually given.');
    } finally { await teacherCtx.close(); for (const c of learners) await c.close(); }
};

if (require.main === module) {
    (async () => {
        const { chromium } = require('playwright');
        const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') });
        const newContext = browser.newContext.bind(browser);
        browser.newContext = async (options = {}) => {
            const context = await newContext(options);
            await context.route(/^https:\/\/(script\.google(usercontent)?\.com|accounts\.google\.com)\//, route => route.abort());
            await context.addInitScript(() => { try { if (!sessionStorage.getItem('route-suite:entry')) sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); } catch { } });
            return context;
        };
        try { await module.exports({ browser, site: process.argv[2] || 'http://127.0.0.1:3036/RouteMaster/' }); } finally { await browser.close(); }
    })().catch(error => { console.error(error); process.exit(1); });
}
