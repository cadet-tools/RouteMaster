const assert = require('node:assert/strict');
const path = require('node:path');
const { createServer, runAlone } = require('./remote-server.cjs');

// V5.11.6 targeted check on the current server flow (synthetic data, the real Code.gs in memory): individual links with the
// detailed summary right after submitting. The V5 grade.check of the original test is gone; its result is checked in work.submit.
// RouteCards time visible and «Sākt» only after confirming it → grading data to the server → participant ID next to the
// name → summary right after submitting (no correct answers) → result page says «Izpildīts attālināti» → Master shows the
// ID and what was given to the participant → whole rows open → session flow steps for both modes → incidents selected
// and deleted with slider + code → sessions selected and deleted with slider + code.
module.exports = async ({browser, site}) => {
    const server = createServer(), { mock } = server;
    const teacherCtx = await browser.newContext({viewport: {width: 1280, height: 900}});
    const learnerCtx = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    teacherCtx.setDefaultTimeout(15000); learnerCtx.setDefaultTimeout(15000);
    await mock(teacherCtx); await mock(learnerCtx);
    const errors = [];
    const shot = (pg, n) => process.env.ROUTE_SHOTS ? pg.screenshot({path: path.join(process.env.ROUTE_SHOTS, n + '.png')}) : null;
    const settled = pg => pg.waitForFunction(() => typeof page === 'string' && !document.querySelector('#startup:not([hidden])')?.checkVisibility?.() && !document.body.classList.contains('starting'));
    try {
        const teacher = await teacherCtx.newPage(); teacher.on('pageerror', e => errors.push('teacher: ' + e.message));
        await teacher.goto(site + '#activities');
        await teacher.evaluate(() => routeSuite.write('master-profile', 'Ilze Ozola'));
        await teacher.locator('#activity [name=name]').fill('V5116 attālināti');
        await teacher.locator('#activity [name=remote][value="1"]').check();
        // Immediate points and summary exist only for individual one-time links (V5.12.0).
        await teacher.locator('#activity [name=access]').selectOption('codes');
        await teacher.locator('#activity [name=seats]').fill('2');
        await teacher.locator('#activity [name=feedback]').selectOption('now');
        await teacher.locator('#activity [name=confirmPlan]').check();
        await teacher.locator('#activity button[type=submit]').click();
        await teacher.waitForURL(/#activities\//);
        const activityId = teacher.url().split('#activities/')[1];
        await teacher.locator('#assign [name=newGroup]').fill('Grupa V');
        await teacher.locator('#assign button[type=submit]').click();
        await Promise.all([teacher.waitForURL(/routecards\//), teacher.locator('#give-card a.button').click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'editor' && !!workspace.activeId);
        await teacher.evaluate(() => { title = 'V5116 kartīte'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 3); saveWorkspace(); });
        const refsJson = await teacher.evaluate(() => JSON.stringify(refs));
        await teacher.goto(site + '#activities/' + activityId);
        await teacher.locator('#assign [name=newGroup]').fill('Grupa W');
        await teacher.locator('#assign button[type=submit]').click();
        await teacher.locator('h2', {hasText: 'Grupa W · kartītes un rezultāti'}).waitFor();
        await teacher.locator('#give-card select option', {hasText: 'V5116 kartīte'}).waitFor({state: 'attached'});
        await teacher.locator('#give-card select').selectOption(await teacher.locator('#give-card select option', {hasText: 'V5116 kartīte'}).getAttribute('value'));
        await teacher.locator('#give-card button[type=submit]').click();
        await teacher.locator('.chosen-card').filter({hasText: 'V5116 kartīte'}).waitFor();
        const groupId = await teacher.evaluate(id => routeSuite.read('master').activities.find(a => a.id === id).groups[1], activityId);
        await Promise.all([teacher.waitForURL(/routecards\/.*view=qr/), teacher.locator('.chosen-card a.button', {hasText: 'Atvērt uzdevuma lapu'}).click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'qr' && !!activeRecord()?.cardId);
        await settled(teacher);
        // 1. Time is visible in the row; «Sākt» is disabled until the time is confirmed (remote: work time only).
        const row = teacher.locator('.grp-row.on');
        const form = row.locator('[data-route-time-form]');
        await form.waitFor();
        assert.equal(await form.locator('[name=prep]').count(), 0, 'remote group: no common preparation time');
        assert.equal(await row.locator('[data-a=grpStart]').isDisabled(), true, 'Sākt disabled before the time is confirmed');
        // Even if the button is reached some other way (old page, keyboard), nothing starts before the time is confirmed.
        await teacher.evaluate(() => { toolConfirmGrading(); const b = document.querySelector('.grp-row.on [data-a=grpStart]'); b.removeAttribute('disabled'); b.click(); });
        await teacher.locator('#main .notice', {hasText: 'apstipriniet grupas laiku'}).waitFor();
        assert.equal(await teacher.evaluate(() => !!publicTask), false, 'nothing started');
        await shot(teacher, 'v5116-time');
        await teacher.locator('.grp-row.on [data-route-time-form] [name=limit]').fill('30');
        await teacher.locator('.grp-row.on [data-route-time-form] button[type=submit]').click();
        await teacher.locator('.grp-row.on [data-route-time-form].ok').waitFor();
        assert.equal(await teacher.locator('.grp-row.on [data-a=grpStart]').isDisabled(), false);
        await teacher.locator('.grp-row.on [data-a=grpStart]').click();
        await teacher.waitForFunction(() => !!publicTask && publicTask.rm === 1 && !!assignmentLink);
        const [taskId, pubId] = await teacher.evaluate(() => [workspace.activeId, publicTask.id]);
        // 2. The card's grading data reach the server (inbox key), never the participant.
        await teacher.waitForFunction(() => !!localStorage.getItem('route-suite:v1:grade-key:' + publicTask.id), null, {timeout: 20000});
        const registered = server.sent('grade.key').find(r => r.task === pubId);
        assert.ok(registered && registered.spec.refs.length === 3 && registered.spec.fields.includes('from'), 'grading data on the server');
        const correct = JSON.parse(refsJson), given = await teacher.evaluate(() => JSON.stringify(publicTask));
        for (const leg of correct) for (const secret of [leg.from, leg.to]) assert.ok(!given.includes(secret), 'no answers in the task');
        await teacher.locator('#remote-give .remote-codes li').nth(1).waitFor({timeout: 20000});
        const personal = (await teacher.locator('#remote-give .remote-codes code').allInnerTexts())[0];
        assert.match(personal, /\/routewrite\/\?c=[A-Z0-9]{5}&k=[A-Z2-9]{8}$/);
        // 3. Participant: ID appears next to the name; work submitted; the summary comes right away from the server.
        const learner = await learnerCtx.newPage(); learner.on('pageerror', e => errors.push('learner: ' + e.message));
        await learner.goto(personal);
        await learner.waitForFunction(() => /^#task=/.test(location.hash) && typeof page !== 'undefined' && page === 'student' && publicTask?.rm === 1, null, {timeout: 30000});
        await learner.waitForFunction(() => !document.querySelector('#startup')?.checkVisibility?.() && !document.body.classList.contains('starting') && !!document.querySelector('#main .tutorial'), null, {timeout: 30000});
        await learner.evaluate(() => { while (tutorialStep < tutorialSteps().length - 1) { tutorialSolve(); tutorialNext(); } tutorialAgree = true; tutorialCalcOpened = true; render(); });
        await learner.locator('[data-a=tutorialNext]').click();
        await learner.locator('dialog.route-confirm[open]').locator('button[value=yes]').click();
        await learner.waitForFunction(() => startedAt > 0 && tutorialDone);
        const nameInput = learner.locator('#main input#name');
        await nameInput.waitFor();
        await nameInput.fill('Anna Kalniņa');
        await learner.locator('#route-pid').waitFor();
        const pid = (await learner.locator('#route-pid b').innerText()).trim();
        assert.match(pid, /^[A-Z2-9]{5}$/, 'participant ID shown next to the name');
        await shot(learner, 'v5116-pid');
        await learner.evaluate(r => {
            const refs = JSON.parse(r);
            name = 'Anna Kalniņa'; studentGroup = 'Grupa V'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola';
            answers[0] = { ...answers[0], from: refs[0].from, to: refs[0].to, angle: String(refs[0].angle), distance: String(refs[0].distance) };
            saveDraft(true);
        }, refsJson);
        // The page changes again while the id of the work is still being computed (Firefox and WebKit do this by themselves).
        await learner.evaluate(() => {
            const itemId = routeInbox.itemId;
            routeInbox.itemId = async text => {
                document.body.append(document.createElement('i'));
                await new Promise(done => setTimeout(done, 150));
                return itemId(text);
            };
        });
        await learner.evaluate(() => submit());
        await learner.waitForFunction(() => subview === 'sent' && !!packetLink, null, {timeout: 20000});
        await learner.locator('#remote-send .remote-summary-pct').waitFor({timeout: 20000});
        assert.equal(await learner.locator('[id=remote-send]').count(), 1, 'one summary block');
        const works = server.sent('work.submit'), row0 = server.rows('results').find(r => r[10] === pubId);
        assert.equal(works.length, 1, 'work, answers and grading in one request');
        assert.equal(server.sent('grade.check').length, 0, 'the old grading request is not used');
        assert.equal(row0[2], pid, 'server gets the ID');
        assert.equal(server.sent('session.open').at(-1).pid, pid);
        assert.ok(!/Anna|Kalniņa/.test(JSON.stringify(server.requests)), 'server gets no name');
        const summaryText = await learner.locator('#remote-send .remote-summary').innerText();
        // First leg exact in four fields, the rest left empty: the percentage is worked out here, not read back from the server.
        const asked = correct.flatMap(leg => registered.spec.fields.filter(f => String(leg[f] ?? '').trim())).length;
        const expected = {pct: Math.round(100 * ['from', 'to', 'angle', 'distance'].filter(f => registered.spec.fields.includes(f)).length / asked)};
        for (const leg of correct) for (const secret of [leg.from, leg.to]) assert.ok(!summaryText.includes(secret), 'no correct answers in the summary');
        assert.match(summaryText, new RegExp(expected.pct + '%'));
        assert.match(summaryText, new RegExp('Anna Kalniņa · ID ' + pid));
        assert.ok(expected.pct > 0, 'first leg exact');
        await learner.locator('#remote-send').scrollIntoViewIfNeeded(); await shot(learner, 'v5116-summary');
        // 4. «Skatīt kopsavilkumu pa posmiem» opens the result page: name with the ID and «Izpildīts attālināti».
        await learner.locator('[data-remote-summary]').click();
        await learner.waitForFunction(() => typeof page !== 'undefined' && page === 'result' && !!fbView, null, {timeout: 30000});
        await learner.locator('.fbx-mode', {hasText: 'Izpildīts attālināti'}).waitFor();
        assert.match(await learner.locator('#main').innerText(), new RegExp('ID ' + pid));
        await shot(learner, 'v5116-result');
        // 5. Master receives the work: ID and the summary given to the participant; whole rows open the work.
        await teacher.goto(site + '#inbox');
        await teacher.waitForFunction(() => (routeNotices.read().items || []).some(x => /Jauns darbs: Anna Kalniņa/.test(x.title)), null, {timeout: 40000});
        await teacher.goto(site + '#results');
        const resRow = teacher.locator('tr.res-row', {hasText: 'Anna Kalniņa'});
        await resRow.waitFor();
        assert.match(await resRow.innerText(), new RegExp('ID ' + pid));
        assert.match(await resRow.innerText(), new RegExp('Dalībniekam izsniegts: ' + expected.pct + '%'));
        await resRow.scrollIntoViewIfNeeded(); await shot(teacher, 'v5116-results');
        await teacher.goto(site + '#overview');
        const steps = await teacher.locator('.checklist').innerText();
        assert.match(steps, /Sāc uzdevumu/); assert.match(steps, /Attālināti|attālināti/); assert.doesNotMatch(steps, /Publicē un parādi QR/);
        const recent = teacher.locator('table.results tr', {hasText: 'Anna Kalniņa'}).first();
        await recent.locator('td.pct').click();
        await teacher.waitForURL(/routecheck\/.*view=review/, {timeout: 20000});
        // 6. RouteCards incidents: several selected, deleted only after the slider and the code.
        await teacher.goto(site + 'routecards/?' + new URLSearchParams({activity: activityId, group: groupId, task: taskId, view: 'incidents'}));
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'incidents');
        await settled(teacher);
        await teacher.evaluate(() => { for (const n of ['Pirmais Tests', 'Otrais Tests', 'Trešais Tests']) incidents.push({ incidentId: 'inc' + n.length + n[0] + Math.random().toString(36).slice(2, 8), id: 'w' + n[0], name: n, type: 'Iziet no lapas', time: '10:00', pos: 1, task: publicTask.id }); saveWorkspace(); render(); });
        await teacher.locator('#main [data-inc-pick]').nth(2).waitFor();
        await teacher.locator('#main [data-inc-pick]').nth(0).check();
        await teacher.locator('#main [data-inc-pick]').nth(1).check();
        await teacher.locator('[data-inc-delete]').click();
        const dlg = teacher.locator('#dangerDialog[open]');
        await dlg.waitFor();
        assert.equal(await dlg.locator('[data-a=dangerGo]').isDisabled(), true);
        await shot(teacher, 'v5116-incidents');
        await teacher.evaluate(() => document.querySelector('#dangerDialog [data-a=dangerSlid]').click());
        const code = (await dlg.locator('.danger-code').innerText()).trim();
        await dlg.locator('#dangerCode').fill(code);
        await dlg.locator('[data-a=dangerGo]').click();
        await teacher.waitForFunction(() => incidents.length === 1);
        assert.equal(await teacher.evaluate(() => incidents[0].name), 'Trešais Tests');
        // A single «Dzēst» also asks for the slider and the code now.
        await teacher.locator('#main [data-a=askDelete][data-v^="inc:"]').first().click();
        await teacher.locator('#dangerDialog[open]').waitFor();
        await teacher.locator('#dangerDialog [data-a=dangerCancel]').click();
        assert.equal(await teacher.evaluate(() => incidents.length), 1);
        // 7. Master sessions: select and delete with the slider and the code; the RouteCards group session goes too.
        await teacher.goto(site + '#overview');
        const pick = teacher.locator(`[data-sess-pick="${activityId}|${groupId}|${taskId}"]`);
        await teacher.waitForFunction(() => !document.querySelector('#startup')?.checkVisibility?.() && !document.body.classList.contains('starting'));
        await teacher.locator('.sess-bar').first().scrollIntoViewIfNeeded(); await shot(teacher, 'v5116-overview');
        await pick.check();
        await teacher.locator('[data-sess-delete="ov"]').click();
        const md = teacher.locator('dialog.danger-dialog[open]');
        await md.waitFor();
        await shot(teacher, 'v5116-sessions');
        assert.equal(await md.locator('[data-go]').isDisabled(), true);
        await md.locator('.danger-slide').evaluate(el => { el.value = 100; el.dispatchEvent(new Event('input', {bubbles: true})); });
        await shot(teacher, 'v5116-slid');
        await md.locator('.danger-input').fill((await md.locator('.danger-code').innerText()).trim());
        await md.locator('[data-go]').click();
        await teacher.waitForFunction(k => !document.querySelector(`[data-sess-pick="${k}"]`), `${activityId}|${groupId}|${taskId}`);
        const left = await teacher.evaluate(([a, g, t]) => ({ assignment: !!routeSuite.read(`assignment:${a}:${g}:${t}`), results: !!routeSuite.read(`results:${a}:${g}:${t}`),
            cards: (() => { const ws = JSON.parse(localStorage.getItem('routemaster:routecards:v1:v4:workspace')); return { session: !!ws.tasks[t], tomb: !!ws.tomb?.[t], card: Object.values(ws.tasks).some(r => r.cardTemplate && r.title === 'V5116 kartīte') }; })() }), [activityId, groupId, taskId]);
        assert.deepEqual(left, {assignment: false, results: false, cards: {session: false, tomb: true, card: true}}, 'session deleted, card kept');
        assert.equal(errors.length, 0, errors.join('\n'));
        console.log('Passed: V5.11.6 — time visible and «Sākt» after confirming, grading data to the V9+ server, participant ID, immediate server summary without answers, «Izpildīts attālināti», Master ID and issued summary, whole-row open, both-mode steps, incidents and sessions deleted with slider + code.');
    } finally {
        await teacherCtx.close(); await learnerCtx.close();
    }
};

if (require.main === module) runAlone(module.exports);
