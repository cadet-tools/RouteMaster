const assert = require('node:assert/strict');
const path = require('node:path');
const { createServer, runAlone } = require('./remote-server.cjs');

// V5.11.7 targeted check on the current server flow (synthetic data, the real Code.gs in memory): remote activity with
// incidents and correction requests switched off → formal simulation text → shared link: no result before the group ends →
// tidy level badge after it → a forged entry and a repeated guess are reported in Master and give no result →
// «Attālināti» chips in participants and in the RouteCheck list → privacy policies describe the server.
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
        // 1. Remote activity with incidents and correction requests switched off.
        await teacher.locator('#activity [name=name]').fill('V5117 attālināti');
        await teacher.locator('#activity [name=remote][value="1"]').check();
        await teacher.locator('#activity [name=incidents]').uncheck();
        await teacher.locator('#activity [name=returns]').uncheck();
        await teacher.locator('#activity [name=confirmPlan]').check();
        await teacher.locator('#activity button[type=submit]').click();
        await teacher.waitForURL(/#activities\//);
        const activityId = teacher.url().split('#activities/')[1];
        assert.deepEqual(await teacher.evaluate(id => { const a = routeSuite.read('master').activities.find(x => x.id === id); return [a.noIncidents, a.noReturn]; }, activityId), [true, true]);
        await teacher.locator('#assign [name=newGroup]').fill('Grupa A');
        await teacher.locator('#assign button[type=submit]').click();
        await Promise.all([teacher.waitForURL(/routecards\//), teacher.locator('#give-card a.button').click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'editor' && !!workspace.activeId);
        await teacher.evaluate(() => { title = 'V5117 kartīte'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 3); cfg.strict = true; saveWorkspace(); });
        // Simulation reads like RouteWrite: formal Latvian in the simulated participant.
        await teacher.goto(teacher.url().replace(/view=[^&]*/, 'view=student'));
        await settled(teacher);
        const frame = teacher.frameLocator('iframe').first();
        await frame.locator('#main').waitFor({timeout: 20000});
        await teacher.waitForTimeout(800);
        const simText = await frame.locator('body').innerText();
        assert.doesNotMatch(simText, /(^|[\s(«])(tu|tev|tavs|tava|tavu|Ievadi|Ieraksti|Spied|Izvēlies|Noskenē|Atver)(?=[\s.,!?»)]|$)/m, 'formal Latvian in the simulation: ' + (simText.match(/(^|[\s(«])(tu|tev|tavs|tava|tavu|Ievadi|Ieraksti|Spied|Izvēlies|Noskenē|Atver)(?=[\s.,!?»)]|$)/m) || [''])[0]);
        await teacher.goto(site + '#activities/' + activityId);
        await teacher.locator('#assign [name=newGroup]').fill('Grupa B');
        await teacher.locator('#assign button[type=submit]').click();
        await teacher.locator('h2', {hasText: 'Grupa B · kartītes un rezultāti'}).waitFor();
        await teacher.locator('#give-card select option', {hasText: 'V5117 kartīte'}).waitFor({state: 'attached'});
        await teacher.locator('#give-card select').selectOption(await teacher.locator('#give-card select option', {hasText: 'V5117 kartīte'}).getAttribute('value'));
        await teacher.locator('#give-card button[type=submit]').click();
        await teacher.locator('.chosen-card').filter({hasText: 'V5117 kartīte'}).waitFor();
        const groupId = await teacher.evaluate(id => routeSuite.read('master').activities.find(a => a.id === id).groups[1], activityId);
        await Promise.all([teacher.waitForURL(/routecards\/.*view=qr/), teacher.locator('.chosen-card a.button', {hasText: 'Atvērt uzdevuma lapu'}).click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'qr' && !!activeRecord()?.cardId);
        await settled(teacher);
        await teacher.locator('.grp-row.on [data-route-time-form] [name=limit]').fill('20');
        await teacher.locator('.grp-row.on [data-route-time-form] button[type=submit]').click();
        await teacher.locator('.grp-row.on [data-route-time-form].ok').waitFor();
        await require('./start-group.cjs').press(teacher, teacher.locator('.grp-row.on [data-a=grpStart]'));
        await teacher.waitForFunction(() => !!publicTask && publicTask.rm === 1 && !!assignmentLink);
        const [taskId, pub] = await teacher.evaluate(() => [workspace.activeId, {strict: publicTask.strict, alarm: publicTask.alarm, nr: publicTask.nr, id: publicTask.id}]);
        assert.deepEqual([pub.strict, pub.alarm, pub.nr], [false, 0, 1], 'incidents and correction requests off for this remote task');
        await teacher.waitForFunction(() => !!localStorage.getItem('route-suite:v1:grade-key:' + publicTask.id), null, {timeout: 20000});
        await teacher.waitForFunction(() => /\/routewrite\/\?c=[A-Z0-9]{5}/.test(document.querySelector('#remote-give textarea')?.value || ''), null, {timeout: 20000});
        const shortUrl = (await teacher.locator('#remote-give textarea').inputValue()).match(/https?:\S+\/routewrite\/\?c=[A-Z0-9]{5}/)[0];
        // 2. Participant: summary with a tidy level badge; no «Lūgt labot» when the instructor switched it off.
        const learner = await learnerCtx.newPage(); learner.on('pageerror', e => errors.push('learner: ' + e.message));
        await learner.goto(shortUrl);
        await learner.waitForFunction(() => /^#task=/.test(location.hash) && typeof page !== 'undefined' && page === 'student' && publicTask?.rm === 1, null, {timeout: 30000});
        await learner.waitForFunction(() => !document.querySelector('#startup')?.checkVisibility?.() && !document.body.classList.contains('starting') && !!document.querySelector('#main .tutorial'), null, {timeout: 30000});
        await learner.evaluate(() => { while (tutorialStep < tutorialSteps().length - 1) { tutorialSolve(); tutorialNext(); } tutorialAgree = true; tutorialCalcOpened = true; render(); });
        await learner.locator('[data-a=tutorialNext]').click();
        await learner.locator('dialog.route-confirm[open]').locator('button[value=yes]').click();
        await learner.waitForFunction(() => startedAt > 0 && tutorialDone);
        await learner.locator('#main input#name').fill('Pēteris Liepa');
        await learner.locator('#route-pid').waitFor();
        await learner.evaluate(() => { name = 'Pēteris Liepa'; studentGroup = 'Grupa B'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; saveDraft(true); });
        await learner.evaluate(() => submit());
        await learner.waitForFunction(() => subview === 'sent' && !!packetLink, null, {timeout: 20000});
        // Shared link: the server gives no points before the group ends (V5.12.0).
        await learner.locator('#remote-send .remote-summary', {hasText: 'pēc grupas darba beigām'}).waitFor({timeout: 20000});
        assert.doesNotMatch(await learner.locator('#remote-send .remote-summary').innerText(), /%/, 'no result before the group ends');
        // 3. Somebody with the shared link skips RouteWrite: the packet cannot be decrypted, then a second guess in the same session.
        const guess = {inbox: server.sent('session.open').at(-1).inbox, task: pub.id, attempt: 'fakeattempt01', pid: 'ZZZZZ'};
        const opened = server.call({action: 'session.open', ...guess});
        assert.ok(opened.ok, JSON.stringify(opened));
        const spec = server.sent('grade.key').find(r => r.task === pub.id).spec, blank = spec.refs.map(() => spec.fields.map(() => '1'));
        const forged = server.call({action: 'work.submit', inbox: guess.inbox, token: opened.token, id: 'fakeitem0001', text: 'submit=AgAE' + 'A'.repeat(124), a: blank});
        assert.ok(forged.ok && forged.pending && !forged.summary && !forged.detail, 'the forged work gets no result: ' + JSON.stringify(forged));
        assert.equal(server.call({action: 'work.submit', inbox: guess.inbox, token: opened.token, id: 'fakeitem0002', text: 'submit=AgAE' + 'A'.repeat(124), a: blank}).error, 'already-submitted', 'no second guess');
        assert.equal(server.call({action: 'grade.check', inbox: guess.inbox, task: pub.id, id: 'fakeitem0001', pid: 'ZZZZZ', a: blank}).ok, false, 'the old grading request is closed');
        // 4. The group ends: the points open for the participant.
        await teacher.locator('.grp-row.on button', {hasText: 'Beigt nodarbību'}).first().click();
        await teacher.locator('.grp-row.on [data-a=grpEnd]', {hasText: 'Jā, beigt'}).click();
        await teacher.waitForFunction(p => !!localStorage.getItem('route-suite:v1:released:' + p), pub.id, {timeout: 20000});
        await learner.locator('[data-remote-check]').first().click();
        await learner.locator('#remote-send .remote-summary-pct .lvl').waitFor({timeout: 20000});
        const badge = await learner.evaluate(() => { const p = document.querySelector('.remote-summary-pct'), b = p.querySelector('.lvl'), n = p.querySelector('b'); const r = b.getBoundingClientRect(), q = n.getBoundingClientRect(); return {h: r.height, fs: parseFloat(getComputedStyle(b).fontSize), mid: Math.abs((r.top + r.bottom) / 2 - (q.top + q.bottom) / 2), sub: p.querySelector('.lvl-sub')?.textContent || ''}; });
        assert.ok(badge.h <= 36 && badge.fs <= 17 && badge.mid <= 6, 'level badge small and aligned: ' + JSON.stringify(badge));
        assert.match(badge.sub, /apgūts/);
        assert.equal(await learner.evaluate(() => document.body.classList.contains('route-noreturn')), true);
        assert.equal(await learner.locator('[data-a=receiptReturn]').isVisible().catch(() => false), false, 'no correction request button');
        await learner.locator('#remote-send').scrollIntoViewIfNeeded(); await shot(learner, 'v5117-summary');
        // 5. Master: participant list and RouteCheck results list show «Attālināti»; suspicious entry notice.
        await teacher.goto(site + '#inbox');
        await teacher.waitForFunction(() => (routeNotices.read().items || []).some(x => /Jauns darbs: Pēteris Liepa/.test(x.title)), null, {timeout: 40000});
        await teacher.waitForFunction(() => (routeNotices.read().items || []).some(x => /Aizdomīgi attālināti ieraksti/.test(x.title) && /iesniegt vēlreiz/.test(x.title) && /ZZZZZ/.test(x.detail)), null, {timeout: 40000});
        await teacher.waitForFunction(() => routeNotices.cases().some(c => c.ref?.endsWith(':fakeitem0001')), null, {timeout: 40000});
        assert.deepEqual(await teacher.evaluate(() => routeData.works().map(w => w.name)), ['Pēteris Liepa'], 'the forged entry is not among the results');
        assert.ok(server.rows('inbox_items').some(r => r[1] === 'fakeitem0001'), 'the forged entry stays on the server as evidence');
        await teacher.goto(site + '#people');
        const person = teacher.locator('tr', {hasText: 'Pēteris Liepa'}).first();
        await person.waitFor();
        assert.match(await person.innerText(), /Attālināti/);
        assert.match(await person.innerText(), /ID [A-Z2-9]{5}/);
        await teacher.goto(site + 'routecheck/?' + new URLSearchParams({activity: activityId, group: groupId, task: taskId, view: 'review'}));
        const pp = teacher.locator('.pp[data-a=pick]').first();
        await pp.locator('.route-mode .mode-chip').waitFor({timeout: 20000});
        assert.match(await pp.innerText(), /Attālināti/);
        assert.match(await pp.innerText(), /ID [A-Z2-9]{5}/);
        await pp.scrollIntoViewIfNeeded(); await shot(teacher, 'v5117-review');
        // 6. Privacy policies describe the server (Master and the instructor tools).
        await teacher.goto(site + '#privacy');
        await teacher.locator('h2', {hasText: 'Serveris: īsie kodi un attālinātā izpilde'}).waitFor();
        assert.doesNotMatch(await teacher.locator('#main').innerText(), /CADET\.LV nav servera/);
        await teacher.goto(site + 'routecards/privatums.html');
        assert.match(await teacher.locator('body').innerText(), /Serveris: īsie kodi un attālinātā izpilde/);
        assert.equal(errors.length, 0, errors.join('\n'));
        console.log('Passed: V5.11.7 — remote incidents/corrections switched off, formal simulation text, shared link without a result before the group ends, tidy summary level badge, forged entry kept out, «Attālināti» chips in participants and RouteCheck list, suspicious-entry notice, server described in privacy policies.');
    } finally {
        await teacherCtx.close(); await learnerCtx.close();
    }
};

if (require.main === module) runAlone(module.exports);
