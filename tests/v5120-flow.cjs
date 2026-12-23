const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// V5.12.0 targeted check of the secured remote flow. The imitation server is the real server/apps-script/Code.gs (V9) in
// memory, so sessions, the atomic submit, codes, incidents and release are the server's own logic. Synthetic data only.
module.exports = async ({browser, site}) => {
    const env = require('./apps-script.cjs').services({ get now() { return Date.now(); } });
    const gs = vm.createContext(env.context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'server', 'apps-script', 'Code.gs'), 'utf8'), gs);
    gs.install();
    const calls = [];
    let slowTake = 0;
    let releaseRegistration;
    const registrationGate = new Promise(resolve => { releaseRegistration = resolve; });
    const mock = ctx => ctx.route('https://script.google.com/**', async route => {
        const req = route.request();
        if (req.method() === 'OPTIONS') return route.fulfill({status: 204, headers: {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}});
        const body = req.method() === 'POST' ? JSON.parse(req.postData() || '{}') : {};
        if (body.action) calls.push(body.action);
        if (body.action === 'grade.key') await registrationGate;
        const out = req.method() === 'GET' ? gs.doGet().text : gs.doPost({postData: {contents: JSON.stringify(body)}}).text;
        if (body.action === 'inbox.take' && slowTake) await new Promise(done => setTimeout(done, slowTake));
        return route.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: out});
    });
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
        // 1. Remote activity: individual one-time links (2), detailed summary after the group ends.
        await teacher.locator('#activity [name=name]').fill('V512 drošā');
        await teacher.locator('#activity [name=remote][value="1"]').check();
        await teacher.locator('#activity [name=access]').selectOption('codes');
        await teacher.locator('#activity [name=seats]').fill('2');
        await teacher.locator('#activity .mode-secure').scrollIntoViewIfNeeded(); await shot(teacher, 'v512-settings');
        await teacher.locator('#activity [name=confirmPlan]').check();
        await teacher.locator('#activity button[type=submit]').click();
        await teacher.waitForURL(/#activities\//);
        const activityId = teacher.url().split('#activities/')[1];
        await teacher.locator('#assign [name=newGroup]').fill('Grupa A');
        await teacher.locator('#assign button[type=submit]').click();
        await Promise.all([teacher.waitForURL(/routecards\//), teacher.locator('#give-card a.button').click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'editor' && !!workspace.activeId);
        await teacher.evaluate(() => { title = 'V512 kartīte'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 3); saveWorkspace(); });
        const refsJson = await teacher.evaluate(() => JSON.stringify(refs));
        await teacher.goto(site + '#activities/' + activityId);
        await teacher.locator('#assign [name=newGroup]').fill('Grupa B');
        await teacher.locator('#assign button[type=submit]').click();
        await teacher.locator('h2', {hasText: 'Grupa B · kartītes un rezultāti'}).waitFor();
        await teacher.locator('#give-card select option', {hasText: 'V512 kartīte'}).waitFor({state: 'attached'});
        await teacher.locator('#give-card select').selectOption(await teacher.locator('#give-card select option', {hasText: 'V512 kartīte'}).getAttribute('value'));
        await teacher.locator('#give-card button[type=submit]').click();
        await teacher.locator('.chosen-card').filter({hasText: 'V512 kartīte'}).waitFor();
        const groupId = await teacher.evaluate(id => routeSuite.read('master').activities.find(a => a.id === id).groups[1], activityId);
        // The page scrolls smoothly to the chosen card for about half a second. A click during it can be pressed on the link and
        // released beside it, so wait until the link has stood still for a while.
        await teacher.waitForFunction(() => {
            const top = document.querySelector('.chosen-card a.button').getBoundingClientRect().top, seen = window.linkSeen;
            if (seen?.top !== top) { window.linkSeen = {top, at:performance.now()}; return false; }
            return performance.now() - seen.at > 300;
        });
        await Promise.all([teacher.waitForURL(/routecards\/.*view=qr/), teacher.locator('.chosen-card a.button', {hasText: 'Atvērt uzdevuma lapu'}).click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'qr' && !!activeRecord()?.cardId);
        await settled(teacher);
        await teacher.locator('.grp-row.on [data-route-time-form]').scrollIntoViewIfNeeded(); await shot(teacher, 'v512-time');
        await teacher.locator('.grp-row.on [data-route-time-form] [name=limit]').fill('20');
        await teacher.locator('.grp-row.on [data-route-time-form] button[type=submit]').click();
        await teacher.locator('.grp-row.on [data-route-time-form].ok').waitFor();
        await require('./start-group.cjs').press(teacher, teacher.locator('.grp-row.on [data-a=grpStart]'));
        await teacher.waitForFunction(() => !!publicTask && publicTask.rm === 1 && !!assignmentLink);
        const [taskId, pubId] = await teacher.evaluate(() => [workspace.activeId, publicTask.id]);
        // 2. Message waits for the short link (loading bar, never the long link first); then two personal links.
        await teacher.locator('#remote-give', {hasText: 'Notiek saišu reģistrēšana serverī'}).waitFor();
        // V5.12.8: the message, links and their loading state are in this group's block, which is scrolled to and highlighted.
        await teacher.locator('.grp-row.on .grp-qr.route-focus #remote-give').waitFor();
        assert.equal(await teacher.locator('#main > .notice').count(), 0, 'no separate status at the top of the page');
        assert.ok(await teacher.locator('.grp-row.on .grp-qr').evaluate(el => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), 'block in view');
        assert.equal(await teacher.locator('#remote-give [data-code-copy], #remote-give [data-codes-all], #remote-give [data-remote-link], #remote-give [data-remote-copy]').count(), 0, 'no links before V9 confirmation');
        assert.equal(await teacher.evaluate(() => publicTask.am), 'codes');
        const firstText = await teacher.locator('#remote-give').innerText();
        releaseRegistration();
        assert.doesNotMatch(firstText, /#task=/, 'no long link shown first');
        await teacher.locator('#remote-give .remote-codes li').nth(1).waitFor({timeout: 20000});
        await teacher.waitForFunction(() => !!localStorage.getItem('route-suite:v1:grade-key:' + publicTask.id), null, {timeout: 20000});
        assert.match(await teacher.locator('#remote-give [data-access-confirmed]').innerText(), /2 no 2 individuālajām saitēm apstiprinātas/);
        assert.match(await teacher.locator('.grp-row.on .meta').innerText(), /Katram: 20 min/);
        assert.doesNotMatch(await teacher.locator('.grp-row.on .grp-badge').innerText(), /bez laika limita/);
        const links = await teacher.locator('#remote-give .remote-codes code').allInnerTexts();
        assert.equal(links.length, 2);
        assert.match(links[0], /\/routewrite\/\?c=[A-Z0-9]{5}&k=[A-Z2-9]{8}$/);
        assert.match(await teacher.locator('#remote-give textarea').inputValue(), /\[personīgā saite\]/);
        await teacher.locator('#remote-give').scrollIntoViewIfNeeded(); await shot(teacher, 'v512-codes');
        const shared = links[0].replace(/&k=.*/, '');
        // 3. Shared link without the personal code cannot start the work (server refuses, Master sees it later).
        const intruder = await learnerCtx.newPage(); intruder.on('pageerror', e => errors.push('intruder: ' + e.message));
        const toReady = async pg => {
            await pg.waitForFunction(() => /^#task=/.test(location.hash) && typeof page !== 'undefined' && page === 'student' && publicTask?.rm === 1, null, {timeout: 30000});
            await pg.waitForFunction(() => !document.querySelector('#startup')?.checkVisibility?.() && !document.body.classList.contains('starting') && !!document.querySelector('#main .tutorial'), null, {timeout: 30000});
            await pg.evaluate(() => { while (tutorialStep < tutorialSteps().length - 1) { tutorialSolve(); tutorialNext(); } tutorialAgree = true; tutorialCalcOpened = true; render(); });
            assert.match(await pg.locator('#main .tutorial').innerText(), /Punkti, procenti un līmenis|punkti, procenti un līmenis/i);
            await pg.locator('[data-a=tutorialNext]').click();
            await pg.locator('dialog.route-confirm[open]').locator('button[value=yes]').click();
        };
        await intruder.goto(shared); await toReady(intruder);
        await intruder.locator('#main .notice', {hasText: 'personīgo saiti'}).waitFor({timeout: 20000});
        assert.equal(await intruder.evaluate(() => startedAt), 0, 'not started without the code');
        await intruder.close();
        // 4. The participant with a personal link: server session, then the summary right after submitting (totals only).
        const mobile = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}); await mock(mobile);
        const learner = await mobile.newPage(); learner.on('pageerror', e => errors.push('learner: ' + e.message));
        await learner.goto(links[0]); await toReady(learner);
        await learner.waitForFunction(() => startedAt > 0 && tutorialDone);
        const sess = await learner.evaluate(() => JSON.parse(localStorage.getItem('routemaster:routewrite:v1:sess:' + attempt) || 'null'));
        assert.ok(sess && /^[a-f0-9]{64}$/.test(sess.token), 'server session kept on the device');
        assert.match(env.books.book0.sessions.rows.find(r => r[2] === pubId)[5], /^[a-f0-9]{64}$/, 'personal session has a code hash');
        await learner.locator('#main input#name').fill('Līga Ozoliņa');
        await learner.evaluate(r => { const refs = JSON.parse(r); name = 'Līga Ozoliņa'; studentGroup = 'Grupa B'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola';
            answers[0] = { ...answers[0], from: refs[0].from, to: refs[0].to, angle: String(refs[0].angle), distance: String(refs[0].distance) }; saveDraft(true); }, refsJson);
        await learner.evaluate(() => submit());
        await learner.waitForFunction(() => subview === 'sent' && !!packetLink, null, {timeout: 20000});
        await learner.locator('#remote-send .remote-summary-pct').waitFor({timeout: 20000});
        assert.ok(calls.includes('work.submit') && !calls.includes('grade.check'), 'submitted in the session; the old grading call is not used');
        const sumText = await learner.locator('#remote-send .remote-summary').innerText();
        assert.match(sumText, /Līga Ozoliņa · ID [A-Z2-9]{5}/);
        assert.match(sumText, /punkti/);
        assert.match(sumText, /automātiski pēc grupas darba beigām vai saites termiņa beigām/, 'detail waits for the end of the group');
        assert.equal(await learner.locator('[data-remote-summary]').count(), 0);
        await learner.locator('#remote-send').scrollIntoViewIfNeeded(); await shot(learner, 'v512-summary');
        // V5.12.3: another personal link in the SAME storage profile is independent.
        const sameProfile = await mobile.newPage(); sameProfile.on('pageerror', e => errors.push('sameProfile: ' + e.message));
        await sameProfile.goto(links[1]);
        await sameProfile.waitForFunction(() => /^#task=/.test(location.hash) && typeof page !== 'undefined' && page === 'student' && publicTask?.rm === 1 && subview === 'tutorial');
        assert.equal(await sameProfile.evaluate(() => name), '', 'no previous participant name');
        assert.equal(await sameProfile.evaluate(() => readCompletion(publicTask.id)), null, 'no previous receipt');
        await toReady(sameProfile);
        await sameProfile.waitForFunction(() => startedAt > 0 && tutorialDone);
        const sameAttempt = await sameProfile.evaluate(() => attempt);
        assert.notEqual(sameAttempt, await learner.evaluate(() => completionView.attempt));
        const sameScope = await sameProfile.evaluate(() => routeStudentStorage.scope());
        assert.notEqual(sameScope, await learner.evaluate(() => routeStudentStorage.scope()));
        assert.equal(env.books.book0.sessions.rows.filter(r => r[2] === pubId).length, 2);
        await sameProfile.reload();
        await sameProfile.waitForFunction(a => attempt === a && startedAt > 0, sameAttempt);
        await sameProfile.close();
        // The same personal link cannot be used again on another device.
        const second = await learnerCtx.newPage(); await second.goto(links[0]); await toReady(second);
        await second.locator('#main .notice', {hasText: 'jau izmantota'}).waitFor({timeout: 20000});
        await second.close();
        // 5. A tampered server record (graded answers ≠ the work) is caught by Master when it decrypts the work.
        const res = env.books.book0.results.rows.find(r => r[10] === pubId);
        const originalHash = res[9]; res[9] = 'f'.repeat(64);
        await teacher.goto(site + '#inbox');
        await teacher.waitForFunction(() => routeNotices.read().items.some(x => x.category === 'security' && /Aizdomīgs iesniegums nav pieņemts/.test(x.title)), null, {timeout: 40000});
        assert.equal(await teacher.evaluate(() => routeData.works().some(w => w.name === 'Līga Ozoliņa')), false, 'quarantined packet must not enter results');
        res[9] = originalHash;
        // V5.12.7: the quarantine notice opens exactly its record (not the first one in the list), which is revealed and
        // highlighted; «Pārbaudīt vēlreiz» on that record shows progress and its own result, and the work moves to results.
        const qid = await teacher.evaluate(() => routeNotices.read().items.find(x => /Aizdomīgs iesniegums nav pieņemts/.test(x.title)).id);
        await teacher.goto(site + '#overview');
        await teacher.locator('.route-bell-btn').click();
        await teacher.locator(`.route-bell-item[data-id="${qid}"]`).click();
        await teacher.waitForURL(/#inbox\//);
        const record = teacher.locator('.inbox-case.route-focus');
        await record.waitFor({timeout: 15000});
        assert.equal(await teacher.locator('.route-focus').count(), 1, 'only the record of the notice is highlighted');
        const caseId = await record.getAttribute('data-case-id');
        assert.equal(caseId, 'quarantine:' + (await teacher.evaluate(id => routeNotices.cases().find(c => c.id === id)?.ref, caseId)), 'the quarantine record of this item');
        assert.equal(await record.locator('details.case-more').evaluate(d => d.open), true, 'details of the selected record open');
        assert.match(await record.locator('.case-facts').innerText(), /Līga Ozoliņa[\s\S]*atbildes/, 'record names the participant and the problem');
        await teacher.waitForTimeout(900); await shot(teacher, 'v5127-focus');
        // The check starts while a background round is waiting for the server. That round must not take the entry first:
        // the check would then say «not on the server any more» although the work was saved.
        slowTake = 1500;
        const roundsBefore = calls.filter(x => x === 'inbox.take').length;
        await teacher.evaluate(() => dispatchEvent(new Event('online')));
        while (calls.filter(x => x === 'inbox.take').length === roundsBefore) await teacher.waitForTimeout(50);
        await record.locator('[data-case-retry]').click();
        await teacher.locator('#assignment-list .notice.ok', {hasText: 'Saņemts un saglabāts rezultātos'}).waitFor({timeout: 40000});
        slowTake = 0;
        await teacher.waitForFunction(() => routeData.works().some(w => w.name === 'Līga Ozoliņa' && w.detail?.trust?.state === 'verified'), null, {timeout: 40000});
        const closed = await teacher.evaluate(id => routeNotices.cases().find(c => c.id === id), caseId);
        assert.ok(closed.archived && closed.lastCheck?.status === 'saved' && closed.history.some(h => h.type === 'check'), 'check result kept with the record');
        // An entry that really is gone (here: just received and removed from the server) must still be reported as gone.
        const goneCheck = await teacher.evaluate(ref => masterIntake.retry('gone:' + ref), closed.ref);
        assert.equal(goneCheck.status, 'not-found');
        assert.match(goneCheck.text, /Serverī šī ieraksta vairs nav/);
        await shot(teacher, 'v5127-retry');
        // V5.12.7: every kind of notice opens its object. Work start → that participant's start in the group page.
        const openNotice = async id => { await teacher.goto(site + '#overview'); await teacher.locator('.route-bell-btn').click(); await teacher.locator(`.route-bell-item[data-id="${id}"]`).click(); };
        const startNote = await teacher.evaluate(() => routeNotices.read().items.find(x => /^Sāka darbu: Līga Ozoliņa/.test(x.title)));
        assert.match(startNote.target, /^start:/);
        await openNotice(startNote.id);
        await teacher.locator(`li.route-focus[data-focus="${startNote.target}"]`).waitFor({timeout: 15000});
        assert.equal(await teacher.locator('li.route-focus').evaluate(li => li.closest('details').open), true, 'folded start list opened');
        // New work → RouteCheck review of exactly that work, highlighted.
        const workNote = await teacher.evaluate(() => routeNotices.read().items.find(x => /^Jauns darbs: Līga Ozoliņa/.test(x.title)));
        assert.match(workNote.target, /^work:/);
        await openNotice(workNote.id);
        await teacher.waitForURL(/routecheck\/.*work=/);
        await teacher.locator('#subDetail.route-focus').waitFor({timeout: 20000});
        // A notice whose work is gone explains why, offers the notification list, and does not open an empty page.
        await teacher.goto(site + '#overview');
        await teacher.evaluate(n => routeNotices.add({...n, id:'stale-test', href:n.href.replace(/work=[^&]+/, 'work=missing-work'), target:'work:missing-work', at:Date.now()}), workNote);
        await teacher.locator('.route-bell-btn').click();
        await teacher.locator('.route-bell-item[data-id="stale-test"]').click();
        const why = teacher.locator('dialog.route-confirm[open]');
        await why.waitFor();
        assert.match(await why.innerText(), /Darbs šajā ierīcē nav saglabāts rezultātos/);
        await why.locator('button[value=yes]').click();
        await teacher.locator('dialog.route-bell[open]').waitFor();
        assert.match(teacher.url(), /#overview$/, 'no navigation to a missing work');
        await teacher.keyboard.press('Escape');
        // «Waiting on the server» list from the tools' summary notice.
        // Nothing is really waiting, so a background round would rightly remove this notice: keep the rounds' lock meanwhile.
        await teacher.evaluate(() => new Promise(held => { navigator.locks.request('route-remote-round', () => new Promise(done => { window.releaseRound = done; held(); })); }));
        await teacher.evaluate(() => routeNotices.add({kind:'remote', category:'submission', id:'remote-pending', title:'Attālināti ieraksti gaida saņemšanu: 1', detail:'darbi 1', href:'#inbox', target:'section:pending'}));
        // Already on the overview; opening it again would reload the page in WebKit and drop the lock.
        await teacher.locator('.route-bell-btn').click();
        await teacher.locator('.route-bell-item[data-id="remote-pending"]').click();
        await teacher.locator('.inbox-pending.route-focus').waitFor({timeout: 15000});
        await teacher.evaluate(() => releaseRound());
        await teacher.waitForFunction(() => (routeNotices.read().items || []).some(x => /Aizdomīgi attālināti ieraksti: Šim darbam vajag|Aizdomīgi attālināti ieraksti: Individuālā saite jau izmantota/.test(x.title)), null, {timeout: 20000}).catch(() => {});
        const notices = await teacher.evaluate(() => (routeNotices.read().items || []).map(x => x.title).join('\n'));
        assert.match(notices, /Individuālā saite jau izmantota/, 'server incident shown in Master: ' + notices);
        // 6. Ending the group opens the detailed summary; the participant gets it with «Pārbaudīt».
        await teacher.goto(site + 'routecards/?' + new URLSearchParams({activity: activityId, group: groupId, task: taskId, view: 'qr'}));
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'qr' && !!document.querySelector('#main .grp-row.on'));
        await settled(teacher);
        await teacher.locator('.grp-row.on button', {hasText: 'Beigt nodarbību'}).first().click();
        await teacher.locator('.grp-row.on [data-a=grpEnd]', {hasText: 'Jā, beigt'}).click();
        await teacher.waitForFunction(p => !!localStorage.getItem('route-suite:v1:released:' + p), pubId, {timeout: 20000});
        await learner.locator('[data-remote-check]').first().click();
        await learner.locator('[data-remote-summary]').waitFor({timeout: 20000});
        // In a build with maps the panel arrives late on a slow connection: the page must not be drawn before it is complete.
        await mobile.route('**/js/ui/write-map.js*', async route => { await new Promise(done => setTimeout(done, 1500)); await route.continue(); });
        await learner.locator('[data-remote-summary]').click();
        await learner.waitForFunction(() => typeof page !== 'undefined' && page === 'result' && !!fbView, null, {timeout: 30000});
        await learner.locator('.fbx-mode', {hasText: 'Izpildīts attālināti'}).waitFor();
        await shot(learner, 'v512-result');
        // V5.13.0 (audit finding): after a permitted correction the work has a newer revision on the device; the detailed
        // summary of the newest accepted work must still open for it (it was refused as «another version of the work»).
        const again = await mobile.newPage(); again.on('pageerror', e => errors.push('again: ' + e.message));
        await again.goto(links[0]);
        await again.waitForFunction(() => typeof page !== 'undefined' && page === 'result');
        await again.evaluate(() => { const id = completionView?.id || publicTask?.id; const r = readCompletion(id); writeCompletion({ ...r, returnRevision: (+r.returnRevision || 0) + 1 }); });
        await Promise.all([again.waitForNavigation(), again.evaluate(() => window.routeRemoteSummaryOpen())]);
        await again.waitForFunction(() => typeof page !== 'undefined' && page === 'result' && !!fbView && fbView.rev >= 1, null, {timeout: 30000});
        assert.equal(await again.locator('text=attiecas uz citu darba versiju').count(), 0, 'corrected work: detail opens');
        assert.equal(errors.length, 0, errors.join('\n'));
        console.log('Passed: V5.12.0 — individual one-time links, server session at «Esmu gatavs», shared link without code refused, used code refused, atomic submit with immediate totals, detail after the group ends, Master compares graded answers with the decrypted work, server incidents in Master, no long link before the short one.');
        await mobile.close();
    } finally {
        releaseRegistration();
        await teacherCtx.close(); await learnerCtx.close();
    }
};

if (require.main === module) {
    (async () => {
        const { chromium } = require('playwright');
        const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') });
        // V5.12.8: run alone exactly like inside module-flow — the local workspace is chosen up front (otherwise Master shows
        // the sign-in step and there is no activity form) and the real Apps Script is never reached.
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

