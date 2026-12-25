'use strict';
const assert = require('node:assert/strict');
const { createServer, runAlone } = require('./remote-server.cjs');

// Trial 27A/27B, A14, A15, A16, B01 (synthetic data, the real Code.gs in memory). One remote work like the person's 27B:
// 7 legs, 28 fields, 17 wrong and 11 empty. Every view shows the empty fields as empty and grey, never as errors.
// Then the state of the final grade: automatic summary, waiting for the approval, approved — first with a server before V12.
module.exports = async ({ browser, site }) => {
    const server = createServer(), shots = process.env.ROUTE_TEST_SHOTS, errors = [], contexts = [];
    let old = true, wait = true, down = false;
    const mock = ctx => ctx.route('https://script.google.com/**', route => {
        const req = route.request(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        const reply = value => route.fulfill({ contentType: 'application/json', headers, body: JSON.stringify(value) });
        if (req.method() === 'GET') return reply({ ok: true, version: old ? 11 : 12 });
        const body = JSON.parse(req.postData() || '{}'); server.requests.push(body);
        if (old && body.action === 'grade.final') return reply({ ok: false, error: 'unknown-action' });
        if (down && body.action === 'work.result') return route.abort();
        const out = server.call(body); if (old) delete out.final;
        // The summary is not ready yet: the participant can only ask for it.
        if (wait && /^work\.(submit|result)$/.test(body.action) && out.ok) { delete out.summary; delete out.detail; Object.assign(out, { pending: true, delivered: true }); }
        return reply(out);
    });
    const context = async options => { const ctx = await browser.newContext(options); ctx.setDefaultTimeout(30000); await mock(ctx); contexts.push(ctx); return ctx; };
    const settled = pg => pg.waitForFunction(() => typeof page === 'string' && !document.querySelector('#startup:not([hidden])')?.checkVisibility?.() && !document.body.classList.contains('starting'));
    const shot = async (pg, name) => { if (shots) await pg.screenshot({ path: shots + '/' + name + '.png', fullPage: true }); };
    // Grey: the three colour channels are close to each other; an error colour is clearly red.
    const spread = (loc, prop) => loc.evaluate((node, p) => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.fillStyle = getComputedStyle(node)[p]; c.fillRect(0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data; return { max: Math.max(r, g, b) - Math.min(r, g, b), red: r - Math.max(g, b) }; }, prop);
    try {
        const teacher = await (await context({ viewport: { width: 1280, height: 900 } })).newPage();
        teacher.on('pageerror', e => errors.push('teacher: ' + e.message));
        await teacher.goto(site + '#activities');
        await teacher.evaluate(() => routeSuite.write('master-profile', 'Ilze Ozola'));
        await teacher.locator('#activity [name=name]').fill('Aprobācija 27B');
        await teacher.locator('#activity [name=remote][value="1"]').check();
        await teacher.locator('#activity [name=access]').selectOption('codes');
        await teacher.locator('#activity [name=seats]').fill('2');
        await teacher.locator('#activity [name=feedback]').selectOption('now');
        await teacher.locator('#activity [name=confirmPlan]').check();
        await teacher.locator('#activity button[type=submit]').click();
        await teacher.waitForURL(/#activities\//);
        const activityId = teacher.url().split('#activities/')[1];
        assert.notEqual(await teacher.evaluate(id => routeSuite.read('master').activities.find(a => a.id === id).finalApproval, activityId), false, 'the instructor approves the final grade');
        await teacher.locator('#assign [name=newGroup]').fill('Grupa A');
        await teacher.locator('#assign button[type=submit]').click();
        await Promise.all([teacher.waitForURL(/routecards\//), teacher.locator('#give-card a.button').click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'editor' && !!workspace.activeId);
        await teacher.evaluate(() => {
            title = '27B kartīte';
            const at = i => String(1234 + i * 111) + String(5678 + i * 87);
            refs = Array.from({ length: 7 }, (_, i) => ({ ...sampleRefs(8)[0], from: at(i), to: at(i + 1), angle: String(40 + i * 10), distance: String(1000 + i * 100), legend: '', notes: '', mark: '' }));
            saveWorkspace();
        });
        const refs = await teacher.evaluate(() => JSON.parse(JSON.stringify(refs)));
        await teacher.goto(site + '#activities/' + activityId);
        await teacher.locator('#assign [name=newGroup]').fill('Grupa B');
        await teacher.locator('#assign button[type=submit]').click();
        await teacher.locator('h2', { hasText: 'Grupa B · kartītes un rezultāti' }).waitFor();
        const option = teacher.locator('#give-card select option', { hasText: '27B kartīte' }); await option.waitFor({ state: 'attached' });
        await teacher.locator('#give-card select').selectOption(await option.getAttribute('value'));
        await teacher.locator('#give-card button[type=submit]').click();
        await Promise.all([teacher.waitForURL(/routecards\/.*view=qr/), teacher.locator('.chosen-card a.button', { hasText: 'Atvērt uzdevuma lapu' }).click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'qr' && !!activeRecord()?.cardId);
        await settled(teacher);
        await teacher.locator('.grp-row.on [data-route-time-form] [name=limit]').fill('20');
        await teacher.locator('.grp-row.on [data-route-time-form] button[type=submit]').click();
        await teacher.locator('.grp-row.on [data-route-time-form].ok').waitFor();
        await require('./start-group.cjs').press(teacher, teacher.locator('.grp-row.on [data-a=grpStart]'));
        await teacher.waitForFunction(() => publicTask?.rm === 1 && publicTask.fa === 1 && !!assignmentLink);
        await teacher.locator('#remote-give .remote-codes li').nth(1).waitFor();
        const links = await teacher.locator('#remote-give .remote-codes code').allInnerTexts();

        const phone = await context({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
        const pg = await phone.newPage(); pg.on('pageerror', e => errors.push('learner: ' + e.message));
        await pg.goto(links[0]);
        await pg.waitForFunction(() => /^#task=/.test(location.hash) && typeof page !== 'undefined' && page === 'student' && publicTask?.rm === 1 && !!document.querySelector('#main .tutorial') && !document.body.classList.contains('starting'));
        await pg.evaluate(() => { while (tutorialStep < tutorialSteps().length - 1) { tutorialSolve(); tutorialNext(); } tutorialAgree = true; tutorialCalcOpened = true; render(); });
        await pg.locator('[data-a=tutorialNext]').click();
        await pg.locator('dialog.route-confirm[open]').locator('button[value=yes]').click();
        await pg.waitForFunction(() => startedAt > 0 && tutorialDone);
        await pg.evaluate(refs => {
            name = 'Anna Testa'; studentGroup = 'Grupa B'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola';
            // Legs 1 to 4 all wrong, leg 5 one wrong field, the rest empty.
            refs.forEach((ref, i) => { answers[i] = { ...answers[i], ...(i < 4 ? { from: '99990000', to: '00009999', angle: String((+ref.angle + 90) % 360), distance: String(ref.distance * 5) } : i === 4 ? { from: '99990000' } : {}) }; });
            saveDraft(true);
        }, refs);
        await pg.evaluate(() => submit());
        await pg.waitForFunction(() => subview === 'sent' && !!packetLink);
        // 27C: asking for the summary never says that the work could not be sent, never sends it again, and leaves no old message.
        const ask = pg.locator('#remote-send [data-remote-check]'), note = pg.locator('#remote-send .remote-note'); await ask.waitFor();
        assert.equal(await ask.innerText(), 'Pārbaudīt kopsavilkumu');
        down = true; await ask.click(); await note.filter({ hasText: 'neizdevās pārbaudīt' }).waitFor();
        assert.match(await note.innerText(), /^Darbs ir iesniegts un saglabāts serverī\./);
        await shot(pg, 'write-ask-offline');
        down = false; await ask.click(); await note.filter({ hasText: 'kopsavilkums vēl nav pieejams' }).waitFor();
        wait = false; await ask.click();
        const short = pg.locator('#remote-send .remote-summary'); await pg.locator('[data-remote-summary]').waitFor();
        assert.deepEqual([await note.count(), await pg.locator('#remote-send .remote-err').count()], [0, 0]);
        assert.doesNotMatch(await pg.locator('#remote-send').innerText(), /Neizdevās nosūtīt/);
        assert.equal(server.sent('work.submit').length, 1, 'the work is sent once');
        assert.match(await short.innerText(), /17 kļūdas · 11 neaizpildīti/);
        assert.match(await short.innerText(), /\b0%/);
        // Server before V12: the text says what the automatic summary is and claims nothing about the approval.
        assert.equal(await short.locator('.fbx-final').getAttribute('data-final'), 'unknown');
        assert.match(await short.innerText(), /Automātiskais kopsavilkums ir sagatavots\. Tas nav vadītāja apstiprināts gala vērtējums/);
        await shot(pg, 'write-short');

        // Detailed summary by leg (B01).
        await pg.evaluate(() => window.routeRemoteSummaryOpen());
        const legs = pg.locator('.fbx-leg'); await legs.nth(6).waitFor(); await settled(pg);
        const tags = await legs.evaluateAll(list => list.map(leg => [...leg.querySelectorAll('.fbx-tag')].map(t => t.textContent.trim()).join(' + ')));
        assert.deepEqual(tags, ['4 kļūdas', '4 kļūdas', '4 kļūdas', '4 kļūdas', '1 kļūda + 3 neaizpildīti', '4 neaizpildīti', '4 neaizpildīti']);
        assert.deepEqual(await pg.locator('.fbx-tile').evaluateAll(list => list.map(x => x.innerText.replace(/\s+/g, ' ').trim())), ['0 precīzi', '0 pielaidē', '0 neprecīzi', '17 kļūdas', '11 neaizpildīti']);
        const bars = await pg.locator('.fbx-bar').evaluateAll(list => list.map(bar => [bar.querySelector('.bad'), bar.querySelector('.empty')].map(i => Math.round(i.getBoundingClientRect().width / bar.getBoundingClientRect().width * 7))));
        assert.deepEqual(bars, [[5, 2], [4, 3], [4, 3], [4, 3]], 'statistic bars split wrong and empty');
        const aria = await pg.locator('.fbx-bar').first().getAttribute('aria-label'); assert.match(aria, /5 kļūdas, 2 neaizpildīti no 7/);
        for (const theme of ['light', 'dark']) {
            await pg.emulateMedia({ colorScheme: theme }); await pg.evaluate(() => applyTheme());
            assert.equal(await pg.evaluate(() => document.documentElement.dataset.theme), theme);
            for (const [sel, prop] of [['.fbx-bar i.empty', 'backgroundColor'], ['.fbx-tag.empty', 'color'], ['.fbx-row em.empty', 'color']])
                assert.ok((await spread(pg.locator(sel).first(), prop)).max < 40, theme + ' ' + sel + ' is grey');
            for (const [sel, prop] of [['.fbx-bar i.bad', 'backgroundColor'], ['.fbx-tag.bad', 'color']])
                assert.ok((await spread(pg.locator(sel).first(), prop)).red > 60, theme + ' ' + sel + ' keeps the error colour');
            assert.ok(await pg.locator('.fbx-row em', { hasText: 'Nav atbildes' }).evaluateAll(list => list.length === 11 && list.every(x => x.className === 'empty')));
            assert.ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scrolling');
            await shot(pg, 'write-detail-' + theme);
        }
        assert.match(await pg.locator('.fbx-help').innerText(), /Neaizpildīts/);
        // Answers within tolerance are counted in a leg too, next to its errors and empty fields.
        const mixed = await pg.evaluate(() => { const box = document.createElement('div'); box.innerHTML = feedbackBody({ ...fbView, c: [0, 2, 2, 24], r: ['c2l3000', '2333000', ...Array(5).fill('3333000')] }); return [...box.querySelectorAll('.fbx-leg')].slice(0, 2).map(leg => [...leg.querySelectorAll('.fbx-tag')].map(t => t.textContent.trim()).join(' + ')); });
        assert.deepEqual(mixed, ['1 kļūda + 1 neprecīzi + 1 pielaidē + 1 neaizpildīts', '1 pielaidē + 3 neaizpildīti']);
        // The timer of the availability really counts down.
        const left = () => pg.locator('#resultTimer').innerText();
        const before = await left(); await pg.waitForFunction(text => document.querySelector('#resultTimer')?.innerText !== text, before);
        assert.match(before, /\d/);

        // RouteMaster and RouteCheck.
        await teacher.goto(site + '#inbox');
        await teacher.waitForFunction(() => routeData.works().some(w => w.name === 'Anna Testa'), null, { timeout: 60000 });
        await teacher.goto(site + '#results');
        await teacher.locator('.res-open').first().click();
        const detail = teacher.locator('.res-detail:not([hidden])');
        assert.match(await detail.innerText(), /17 kļūdas · 11 neaizpildīti/);
        assert.deepEqual([await detail.locator('.res-cell.bad').count(), await detail.locator('.res-cell.empty').count()], [17, 11]);
        await shot(teacher, 'master-results');
        // A result saved by an earlier version, without the separate counts.
        assert.deepEqual(await teacher.evaluate(() => { const d = { ...routeData.works()[0].detail }; delete d.imp; delete d.empty; const { bad, empty } = routeTallyDetail(d); return [bad, empty]; }), [17, 11]);
        await teacher.locator('.res-open-work').first().click();
        await teacher.waitForURL(/routecheck\//); await teacher.locator('#subDetail .tally .chip.empty').waitFor(); await settled(teacher);
        assert.match(await teacher.locator('#subDetail .tally').innerText(), /0 neprecīzi\s*17 kļūdas\s*11 neaizpildīti/);
        assert.deepEqual([await teacher.locator('.rs-table .cell.bad').count(), await teacher.locator('.rs-table .cell.empty').count()], [17, 11]);
        await shot(teacher, 'check-review');
        const csv = await teacher.evaluate(() => [resultsCSV('summary'), resultsCSV('detail')]);
        const [head, row] = csv[0].split('\r\n').map(line => line.split(';')), at = label => row[head.indexOf(label)];
        assert.deepEqual([at('Neprecīzi'), at('Kļūdas'), at('Neaizpildīti')], ['0', '17', '11']);
        assert.equal(csv[1].split('\r\n').filter(line => /;neaizpildīts;/.test(line)).length, 11);
        assert.equal(csv[1].split('\r\n').filter(line => /;kļūda;/.test(line)).length, 17);
        assert.deepEqual(await teacher.evaluate(() => toolFinalState(subs[0])), { fin: 1 });

        // The approval with a server before V12: nothing is sent and the participant sees no false state.
        await teacher.goto(site + '#results');
        await teacher.locator('[data-approve]').first().click();
        await teacher.locator('.res-row .chip.ok', { hasText: 'Apstiprināts' }).waitFor();
        await teacher.evaluate(() => routeFinalSync.run());
        assert.equal(server.sent('grade.final').length, 0);
        // V12 is deployed: before the leader opens RouteMaster again the participant is told that it still waits.
        old = false;
        // A summary received before V12 learns the state by itself.
        await pg.reload(); await pg.locator('.fbx-final[data-final=pending]').waitFor({ timeout: 20000 });
        assert.match(await pg.locator('.fbx-final').innerText(), /Automātiskais kopsavilkums ir sagatavots\. Gala vērtējums vēl gaida vadītāja apstiprinājumu/);
        await shot(pg, 'write-pending');
        // The earlier approval reaches the server by itself, once; the open page of the participant changes without a click.
        await teacher.reload();
        for (let i = 0; i < 60 && !server.sent('grade.final').length; i++) await teacher.waitForTimeout(250);
        assert.deepEqual(server.sent('grade.final').map(x => x.percent), [0]);
        await pg.reload(); await pg.locator('.fbx-final[data-final=approved]').waitFor({ timeout: 20000 });
        assert.match(await pg.locator('.fbx-final').innerText(), /Gala vērtējums ir apstiprināts: 0%/);
        await shot(pg, 'write-approved');
        await teacher.evaluate(() => routeFinalSync.run()); assert.equal(server.sent('grade.final').length, 1, 'not sent again');

        // The leader's second device with the synced data: the same approval, and the state on the server does not change.
        const stored = () => server.rows('finals').map(r => [r[2], r[4]].join()), kept = stored(); assert.equal(kept.length, 1);
        const copy = await teacher.evaluate(() => Object.entries(localStorage).filter(([k]) => !k.startsWith('route-suite:v1:final-sent:')));
        const second = await context({ viewport: { width: 1280, height: 900 } });
        await second.addInitScript(items => { if (!localStorage.length) for (const [k, v] of items) localStorage.setItem(k, v); }, copy);
        const other = await second.newPage(); other.on('pageerror', e => errors.push('second device: ' + e.message));
        await other.goto(site + '#results'); await other.locator('.res-row .chip.ok', { hasText: 'Apstiprināts' }).waitFor();
        await other.waitForFunction(() => Object.keys(localStorage).some(k => k.startsWith('route-suite:v1:final-sent:')));
        assert.deepEqual(stored(), kept);
        // A participant has no inbox key, so the participant's session cannot approve anything.
        const token = await pg.evaluate(() => routePid.session(completionView.attempt).token), sample = server.sent('grade.final')[0];
        assert.equal(server.call({ ...sample, key: token, percent: 100 }).error, 'not-found'); assert.deepEqual(stored(), kept);

        // In person the given result carries the state; without approval in the activity nothing is awaited.
        const states = await teacher.evaluate(() => [{ id: 'pending', given: true }, { id: 'approved', pct: 85 }, { id: 'none' }].map(s => routeFinalState.html(s).replace(/<[^>]+>/g, '')));
        assert.match(states[0], /gaida vadītāja apstiprinājumu.*Tāds bija stāvoklis/); assert.match(states[1], /apstiprināts: 85%/); assert.doesNotMatch(states[2], /gala|vadītāj/i);
        await teacher.goto(site + '#results'); await teacher.locator('.res-open-work').first().click();
        await teacher.waitForURL(/routecheck\//); await teacher.locator('#subDetail .tally .chip.empty').waitFor();
        assert.deepEqual(await teacher.evaluate(() => toolFinalState(subs[0])), { fin: 2, fp: 0 });
        assert.deepEqual(errors, []);
        console.log('Passed: result groups (27B: 17 wrong, 11 empty, 0 %) in RouteWrite, RouteCheck, RouteMaster and CSV, grey and red in both themes; final grade: automatic, waiting, approved, also with a server before V12; the availability timer runs.');
    } finally { for (const ctx of contexts) await ctx.close(); }
};
if (require.main === module) runAlone(module.exports);
