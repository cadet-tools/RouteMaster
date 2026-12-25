const assert = require('node:assert/strict');

// V5.12.10 targeted check (synthetic data; short codes and the server run on the real Code.gs V9 in memory):
// 1. One tally everywhere: RouteCheck review, the participant's result view and the Master results row show the same
//    precise / within tolerance / imprecise / errors / empty counts (an answer set with imprecise and empty fields).
// 2. Result short code: RouteCheck individual review, the result presentation (under the QR) and «Rezultāta kods» from
//    the Master results table; RouteWrite «Ievadīt rezultāta kodu» opens the same summary as the result QR; a code is
//    read once and another device (without this work) cannot open it.
// 3. The tutorial private-browsing note is a general condition (no «nav atļauts» warning).
// 4. Master results: changing a filter clears the selection.
module.exports = async ({browser, site}) => {
    const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
    const env = require('./apps-script.cjs').services({ get now() { return Date.now(); } });
    const gs = vm.createContext(env.context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'server', 'apps-script', 'Code.gs'), 'utf8'), gs);
    gs.install();
    const mock = ctx => ctx.route('https://script.google.com/**', route => {
        const req = route.request();
        if (req.method() === 'OPTIONS') return route.fulfill({status: 204, headers: {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}});
        const body = req.method() === 'POST' ? JSON.parse(req.postData() || '{}') : {};
        return route.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: req.method() === 'GET' ? gs.doGet().text : gs.doPost({postData: {contents: JSON.stringify(body)}}).text});
    });
    const teacherCtx = await browser.newContext({viewport: {width: 1280, height: 900}});
    const learnerCtx = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    const otherCtx = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    for (const c of [teacherCtx, learnerCtx, otherCtx]) { c.setDefaultTimeout(15000); await mock(c); }
    const errors = [];
    const page = await teacherCtx.newPage(), learner = await learnerCtx.newPage(), other = await otherCtx.newPage();
    for (const p of [page, learner, other]) p.on('pageerror', e => errors.push(e.message));
    const toolReady = p => p.waitForFunction(() => typeof render === 'function' && typeof workspace === 'object' && !document.querySelector('#startup:not([hidden])')?.checkVisibility?.());
    const counts = text => { const m = {}; for (const [, n, w] of String(text).matchAll(/(\d+)\s*(precīzi|pielaidē|neprecīzi|kļūdas|neaizpildīti|tukši)/g)) m[w] = +n; return m; };
    const full = m => ({precīzi: 0, pielaidē: 0, neprecīzi: 0, kļūdas: 0, neaizpildīti: 0, ...m});
    try {
        // Master: in-person activity, group, new card.
        await page.goto(site + '#activities');
        await page.locator('#activity [name=name]').fill('V51210 klātienē');
        await page.locator('#activity button[type=submit]').click();
        await page.waitForURL(/#activities\//);
        await page.locator('#assign [name=newGroup]').fill('Grupa A'); await page.locator('#assign button[type=submit]').click();
        await page.locator('section[data-focus^="group:"]').first().waitFor();
        await Promise.all([page.waitForURL(/routecards\//), page.locator('#give-card a.button').click()]); await toolReady(page);
        await page.waitForFunction(() => page === 'editor' && !!workspace.activeId);
        await page.evaluate(() => { title = 'Kartīte V51210'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 4); saveWorkspace(); page = 'qr'; render(); });
        // A new card made in the activity is the group's own session: its row has the time and «Sākt».
        await page.locator('[data-route-time-form] button[type=submit]').first().click(); await page.locator('[data-route-time-form].ok').first().waitFor();
        await require('./start-group.cjs').press(page, page.locator('[data-a=grpStart]').first());
        await page.waitForFunction(() => !!publicTask && !!assignmentLink && routeSuite.assignments(toolContext).some(a => /^#task=/.test(a.learner || '')));
        // Answers with precise, empty, wrong and (searched) imprecise fields; expected tally from the result payload.
        const plan = await page.evaluate(() => {
            const base = refs.map(r => Object.fromEntries(fields.map(([k]) => [k, String(r[k] || '')])));
            const graded = fields.map(([k]) => k).filter(k => cfg.graded?.[k] !== false && !publicTask.given?.[k] && base.some(r => r[k]));
            const tally = a => routeTally(feedbackData({ name: '', answers: a }));
            const a = structuredClone(base);
            a[0][graded[0]] = '';
            a[1][graded[0]] = graded[0] === 'angle' ? '1234' : '00000000';
            let found = false;
            for (let i = 2; i < a.length && !found; i++) for (const k of graded) {
                const v = base[i][k]; if (!/^\d+$/.test(v)) continue;
                for (let d = 1; d <= 400 && !found; d++) {
                    const t = structuredClone(a); t[i][k] = String(+v + d).padStart(v.length, '0').slice(-v.length);
                    if (tally(t).imp > tally(a).imp) { Object.assign(a, t); found = true; }
                }
                if (found) break;
            }
            return { url: assignmentLink, answers: a, expect: tally(a), found };
        });
        assert.ok(plan.found, 'an imprecise answer was found for the test');
        assert.ok(plan.expect.imp >= 1 && plan.expect.empty >= 1 && plan.expect.bad >= 1, JSON.stringify(plan.expect));
        const expect = {precīzi: plan.expect.ok, pielaidē: plan.expect.near, neprecīzi: plan.expect.imp, kļūdas: plan.expect.bad, neaizpildīti: plan.expect.empty};

        // RouteWrite: tutorial note wording, then the work.
        await learner.goto(plan.url);
        await learner.waitForFunction(() => typeof appReady !== 'undefined');
        await learner.evaluate(() => appReady);
        await learner.locator('.route-private-note').waitFor();
        assert.equal(await learner.locator('text=Privātais režīms nav atļauts').count(), 0);
        assert.equal(await learner.locator('.route-private-note').evaluate(el => el.classList.contains('warn')), false);
        await learner.evaluate(() => { for (let s = 0; s < 20 && !tutorialDone; s++) { tutorialSolve(); tutorialNext(); } name = 'Testa Dalībnieks'; studentGroup = 'Grupa A'; studentSchool = 'Testa skola'; studentIns = 'Testa Vadītājs'; saveDraft(true); });
        await learner.evaluate(values => { answers = values; render(); }, plan.answers);
        await learner.locator('[data-a=preview]:visible').first().click();
        await learner.locator('[data-a=submit]:visible').first().click();
        await learner.waitForFunction(() => submitAsk || !!packetLink);
        if (await learner.evaluate(() => submitAsk)) await learner.locator('.slide-knob').press('End');
        await learner.waitForFunction(() => !!packetLink);
        const submission = await learner.evaluate(() => packetLink);
        await learner.locator('[data-route-rcode-open]').waitFor();

        // RouteCheck: receive the work; the review tally has the five groups.
        await Promise.all([page.waitForURL(/routecheck\//), page.getByRole('link', {name: 'Saņemt un pārbaudīt darbus'}).click()]);
        await page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return page === 'transfer' && !!encPrivate; });
        await page.locator('#importText').fill(submission);
        await page.locator('[data-a=import]').click();
        await page.waitForFunction(() => subs.length === 1);
        await page.locator('#nav [data-v=review]').click();
        await page.locator('#subDetail .tally[data-v51210]').waitFor();
        assert.deepEqual(full(counts(await page.locator('#subDetail .tally').textContent())), expect, 'RouteCheck review tally');
        // Participant list: status chips share one line with the mode chip (no row per chip).
        await page.evaluate(() => { subs[0].updated = 1; render(); });
        await page.waitForFunction(() => !!document.querySelector('.pp .route-mode .chip:not(.mode-chip)'));
        assert.equal(await page.evaluate(() => document.querySelectorAll('.pp-main > .chip').length), 0);
        if (process.env.ROUTE_SHOTS) await page.locator('.rs-list').screenshot({path: path.join(process.env.ROUTE_SHOTS, 'v51210-list.png')});
        const lines = await page.evaluate(() => { const c = [...document.querySelectorAll('.pp .route-mode .chip')]; return [c.length, new Set(c.map(x => Math.round(x.getBoundingClientRect().top))).size]; });
        assert.ok(lines[0] >= 3 && lines[1] < lines[0], 'chips share lines: ' + lines);

        // Individual review → result code → RouteWrite «Ievadīt rezultāta kodu» → same summary as the result QR.
        await page.locator('#route-rcode [data-rcode-make]').click();
        const code1 = (await page.locator('#route-rcode .short-code b').textContent()).trim();
        assert.match(code1, /^[A-Z2-9]{5}$/);
        if (process.env.ROUTE_SHOTS) await page.screenshot({path: path.join(process.env.ROUTE_SHOTS, 'v51210-review.png')});
        await learner.locator('[data-route-rcode-open]').click();
        await learner.locator('#route-rcode-input').fill(code1.toLowerCase());
        if (process.env.ROUTE_SHOTS) await learner.screenshot({path: path.join(process.env.ROUTE_SHOTS, 'v51210-routewrite.png')});
        await learner.locator('[data-route-rcode-go]').click();
        await learner.waitForFunction(() => page === 'result' && !!fbView);
        const shown = full(counts(await learner.locator('.fbx-tiles').textContent()));
        assert.deepEqual(shown, expect, 'participant result tiles');
        const viaCode = await learner.evaluate(() => JSON.stringify(fbView));
        // Read once: the same code no longer opens anything.
        await other.goto(plan.url.split('#')[0]);
        await other.waitForFunction(() => typeof appReady !== 'undefined'); await other.evaluate(() => appReady);
        assert.match(await other.evaluate(c => shortCodeGet(c).then(() => 'opened', e => e.message), code1), /nav atrasts|derīgums/);

        // Presentation: short code under the QR; another device cannot open it; the participant's device can.
        const popupReady = page.waitForEvent('popup');
        await page.getByRole('button', {name: 'Rādīt rezultātu izglītojamajam'}).first().click();
        const popup = await popupReady; popup.on('pageerror', e => errors.push(e.message));
        await popup.waitForFunction(() => typeof fbShow !== 'undefined' && !!fbShow?.code && !!document.querySelector('#qrcanvas'));
        await popup.locator('.pv-info .route-rcode [data-a=shortGive]').click();
        await popup.locator('.pv-info .short-code b').waitFor();
        if (process.env.ROUTE_SHOTS) await popup.screenshot({path: path.join(process.env.ROUTE_SHOTS, 'v51210-presentation.png')});
        // The presentation still fits one screen with the code under the QR.
        assert.ok(await popup.evaluate(() => ['.pv-info .short-code', '#qrcanvas', '.pv-tools'].every(s => { const r = document.querySelector(s).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })), 'presentation fits one screen');
        const code2 = (await popup.locator('.pv-info .short-code b').textContent()).trim();
        const qrText = await popup.evaluate(() => fbShow.code);
        await popup.close();
        const stolen = await other.evaluate(async c => { const text = await shortCodeGet(c); try { await openFeedback(text, {fromScanner: true}); return 'opened'; } catch (e) { return e.message; } }, code2);
        assert.notEqual(stolen, 'opened', 'another device must not open the result');
        await page.locator('#route-rcode [data-rcode-make]').click();
        const code3 = (await page.locator('#route-rcode .short-code b').textContent()).trim();
        await learner.goto(plan.url.split('#')[0] + '#'); await learner.goto(plan.url);
        await learner.waitForFunction(() => typeof appReady !== 'undefined'); await learner.evaluate(() => appReady);
        const sameAsQr = await learner.evaluate(async ([c, qr]) => {
            await openFeedback(await shortCodeGet(c), {fromScanner: true}); const a = JSON.stringify({...fbView, exp: 0});
            await openFeedback(qr, {fromScanner: true}); const b = JSON.stringify({...fbView, exp: 0});
            return a === b;
        }, [code3, qrText]);
        assert.ok(sameAsQr, 'short code gives the same summary as the result QR');
        assert.ok(viaCode.includes('"c"'));

        // Master results: same tally, «Rezultāta kods» per participant, filter change clears the selection.
        await page.goto(site + '#results');
        await page.locator('.res-row').first().waitFor();
        await page.waitForFunction(() => /neprecīzi/.test(document.querySelector('.res-detail-meta')?.textContent || ''));
        assert.deepEqual(full(counts(await page.locator('.res-detail-meta').first().textContent())), expect, 'Master results tally');
        await page.locator('.res-row input[data-res-pick]').first().check();
        await page.locator('.res-pickbar b').waitFor();
        await page.locator('[data-res="q"]').fill('nav-tāda-vārda');
        await page.waitForFunction(() => !document.querySelector('.res-pickbar b'));
        await page.locator('[data-res="q"]').fill('');
        await page.locator('.res-row').first().waitFor();
        assert.equal(await page.locator('.res-row input[data-res-pick]').first().isChecked(), false, 'selection cleared after a filter change');
        // V5.12.13: «Kods» issues the code right under the row (no page change); the full result is a separate button.
        const resultsUrl = page.url();
        await page.locator('.res-row button.res-code').first().click();
        await page.locator('.res-code-row .res-code-box b').waitFor();
        assert.equal(page.url(), resultsUrl, 'no navigation for the code');
        const code4 = (await page.locator('.res-code-row .res-code-box b').textContent()).trim();
        assert.match(code4, /^[A-Z2-9]{5}$/);
        assert.ok(await page.locator('.res-code-row a', {hasText: 'Skatīt visu rezultātu'}).isVisible());
        if (process.env.ROUTE_SHOTS) await page.locator('.res-table').screenshot({path: path.join(process.env.ROUTE_SHOTS, 'v51213-code.png')});
        const masterSame = await learner.evaluate(async ([c, qr]) => {
            await openFeedback(await shortCodeGet(c), {fromScanner: true}); const a = JSON.stringify({...fbView, exp: 0});
            await openFeedback(qr, {fromScanner: true}); const b = JSON.stringify({...fbView, exp: 0});
            return a === b || [a, b];
        }, [code4, qrText]);
        assert.equal(masterSame, true, 'Master code gives the same summary as the result QR');
        // V5.13.1 narrower windows: the row actions stay inside their cell, each button on one line, none overlapping.
        for (const width of [1280, 1100, 960, 820, 390]) {
            await page.setViewportSize({width, height: 900}); await page.waitForTimeout(250);
            const bad = await page.evaluate(() => [...document.querySelectorAll('.res-row .res-actions')].flatMap(box => {
                const sc = box.closest('.table-scroll, .scroll, [style*="overflow"]') || box.closest('table').parentElement, view = sc.getBoundingClientRect();
                const cell0 = box.closest('td').getBoundingClientRect(), cell = { left: Math.max(cell0.left, view.left), right: Math.min(cell0.right, view.right, innerWidth) }, items = [...box.children].filter(x => x.getBoundingClientRect().width);
                const out = items.filter(x => { const r = x.getBoundingClientRect(); return r.right > cell.right + 1 || r.left < cell.left - 1 || r.height > 52 || x.scrollWidth > x.clientWidth + 2; }).map(x => x.textContent.trim());
                for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i].getBoundingClientRect(), b = items[j].getBoundingClientRect();
                    if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push('overlap ' + items[i].textContent.trim()); }
                return out; }));
            if (process.env.ROUTE_SHOTS) { await page.locator('.res-row').first().scrollIntoViewIfNeeded(); await page.screenshot({path: path.join(process.env.ROUTE_SHOTS, 'v5131-res-' + width + '.png')}); }
            assert.deepEqual(bad, [], 'results actions at ' + width + ' px');
        }
        await page.setViewportSize({width: 1280, height: 900});
        // V5.12.11: a work of group A opened with group B's link opens with group A (no «Atver šai kartītei piesaistīto…»).
        const ids = await page.evaluate(() => { const r = Object.values(JSON.parse(localStorage.getItem('route-suite:v1:master') || '{}').activities || []).find(a => a.name === 'V51210 klātienē'); return r; });
        const m = await page.evaluate(() => JSON.parse(localStorage.getItem('route-suite:v1:master')));
        const act = m.activities.find(a => a.name === 'V51210 klātienē'), gA = act.groups[0];
        const gB = 'g51211';
        await page.evaluate(([aid, gid]) => { const m = JSON.parse(localStorage.getItem('route-suite:v1:master')); m.groups.push({id: gid, name: 'Grupa B'}); m.activities.find(a => a.id === aid).groups.push(gid); localStorage.setItem('route-suite:v1:master', JSON.stringify(m)); }, [act.id, gB]);
        const taskA = plan.url.length && await page.evaluate(([aid, gid]) => Object.keys(localStorage).find(k => k.startsWith('route-suite:v1:assignment:' + aid + ':' + gid + ':'))?.split(':').pop(), [act.id, gA]);
        assert.ok(ids && taskA);
        await page.goto(site + `routecards/?activity=${act.id}&group=${gB}&task=${taskA}&view=qr`); await toolReady(page);
        await page.waitForFunction(g => new URLSearchParams(location.search).get('group') === g, gA);
        assert.equal(await page.locator('text=Atver šai kartītei piesaistīto').count(), 0);
        assert.equal(await page.locator('text=nav piesaistīta atvērtajai').count(), 0);
        await page.goto(site + `routecheck/?activity=${act.id}&group=${gB}&task=${taskA}&view=review`);
        await page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return page === 'review' && subs.length === 1; });
        assert.equal(new URL(page.url()).searchParams.get('group'), gA);
        assert.deepEqual(errors, []);
        console.log('Passed: V5.12.11 — a work opened with another group\'s link opens with its own group (RouteCards, RouteCheck). V5.12.10 — one tally (precise/within tolerance/imprecise/errors/empty) in RouteCheck review, participant result and Master; result short code from review, presentation and Master opens the same summary as the QR, once, only on the participant\'s device; private-browsing note is a condition; filter change clears the selection.');
    } finally { await teacherCtx.close(); await learnerCtx.close(); await otherCtx.close(); }
};

if (require.main === module) {
    (async () => {
        const { chromium } = require('playwright');
        const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') });
        const newContext = browser.newContext.bind(browser);
        browser.newContext = async (options = {}) => {
            const context = await newContext(options);
            await context.route(/^https:\/\/script\.google(usercontent)?\.com\//, route => route.abort());
            await context.addInitScript(() => { try { if (!sessionStorage.getItem('route-suite:entry')) sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); } catch { } });
            return context;
        };
        try { await module.exports({ browser, site: process.argv[2] || 'http://127.0.0.1:3036/RouteMaster/' }); } finally { await browser.close(); }
    })().catch(error => { console.error(error); process.exit(1); });
}
