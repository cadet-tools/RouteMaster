const assert = require('node:assert/strict');

// V5.9.5 remote submission and short codes end to end, with a synthetic in-memory Apps Script server (V2 contract):
// publish (task carries inbox id) → participant submits on the phone → short code appears by itself → "send remotely"
// gives a receipt (resend = same receipt) → Master "Iesniegumi" takes, saves and acknowledges → the participant sees
// "received"; the submission short code entered in Master is resolved and recognised as already received.
module.exports = async ({browser, site}) => {
    const server = {codes: new Map(), boxes: new Map(), items: new Map(), receipts: new Map(), n: 0};
    const handle = body => {
        const a = body.action;
        if (a === 'put') { const code = 'K' + String(++server.n).padStart(4, '2').replace(/[01]/g, '2'); server.codes.set(code, body.text); return {ok: true, code}; }
        if (a === 'get') { const text = server.codes.get(body.code); if (!text) return {ok: false, error: 'not-found'}; server.codes.delete(body.code); return {ok: true, text}; }
        if (a === 'inbox.create') { const id = 'ab'.repeat(10), key = 'cd'.repeat(16); server.boxes.set(id, key); return {ok: true, inbox: id, key, expires: Date.now() + 14 * 864e5}; }
        if (a === 'inbox.put') {
            if (!server.boxes.has(body.inbox)) return {ok: false, error: 'not-found'};
            const k = body.inbox + body.id, sha = String(body.text.length);
            if (server.receipts.has(k)) return {ok: true, receipt: server.receipts.get(k), repeated: true, delivered: true};
            if (server.items.has(k)) return server.items.get(k).text === body.text ? {ok: true, receipt: server.items.get(k).receipt, repeated: true} : {ok: false, error: 'conflict'};
            const receipt = {id: body.id, at: Date.now(), sha: sha.padStart(8, '0')};
            server.items.set(k, {inbox: body.inbox, id: body.id, text: body.text, receipt});
            return {ok: true, receipt};
        }
        if (a === 'inbox.status') { const k = body.inbox + body.id; return {ok: true, stored: server.items.has(k) || server.receipts.has(k), delivered: server.receipts.has(k)}; }
        const keyOk = server.boxes.get(body.inbox) === body.key;
        if (a === 'inbox.take') return keyOk ? {ok: true, items: [...server.items.values()].filter(x => x.inbox === body.inbox).map(x => ({id: x.id, at: x.receipt.at, sha: x.receipt.sha, text: x.text}))} : {ok: false, error: 'not-found'};
        if (a === 'inbox.ack') { if (!keyOk) return {ok: false, error: 'not-found'}; let removed = 0; for (const id of body.ids) { const k = body.inbox + id; if (server.items.has(k)) { server.receipts.set(k, server.items.get(k).receipt); server.items.delete(k); removed++; } } return {ok: true, removed}; }
        return {ok: false, error: 'bad-action'};
    };
    const mock = async ctx => ctx.route('https://script.google.com/**', route => {
        const req = route.request();
        if (req.method() === 'OPTIONS') return route.fulfill({status: 204, headers: {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}});
        const body = req.method() === 'POST' ? JSON.parse(req.postData() || '{}') : {};
        return route.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: JSON.stringify(req.method() === 'GET' ? {ok: true, service: 'route-shortcode', version: 2} : handle(body))});
    });
    const teacherCtx = await browser.newContext({viewport: {width: 1280, height: 900}});
    const learnerCtx = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    teacherCtx.setDefaultTimeout(15000); learnerCtx.setDefaultTimeout(15000);
    await mock(teacherCtx); await mock(learnerCtx);
    const errors = [];
    try {
        const teacher = await teacherCtx.newPage(); teacher.on('pageerror', e => errors.push(e.message));
        await teacher.goto(site + '#activities');
        await teacher.locator('#activity [name=name]').fill('Attālinātā iesniegšana');
        // V5.9.6: remote submission is the instructor's choice per activity (off by default).
        assert.equal(await teacher.locator('#activity [name=remote]').isChecked(), false);
        await teacher.locator('#activity [name=remote]').check();
        await teacher.locator('#activity button[type=submit]').click();
        await teacher.waitForURL(/#activities\//);
        await teacher.locator('#assign [name=newGroup]').fill('Attālinātā grupa');
        await teacher.locator('#assign button[type=submit]').click();
        await Promise.all([teacher.waitForURL(/routecards\//), teacher.locator('#give-card a.button').click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'editor');
        await teacher.evaluate(() => { title = 'Attālinātā kartīte'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 3); saveWorkspace(); });
        // RouteCards prepares the inbox in the background when it opens; publishing itself never waits for the network.
        await teacher.waitForFunction(() => !!routeInbox.current());
        await teacher.locator('[data-a=showQr]').first().click();
        await teacher.waitForFunction(() => !!publicTask && !!assignmentLink && routeSuite.assignments(toolContext).some(a => /^#task=/.test(a.learner || '')));
        const lesson = await teacher.evaluate(() => ({url: assignmentLink, ib: publicTask.ib, task: workspace.activeId, ctx: toolContext, inbox: JSON.parse(localStorage.getItem('route-suite:v1:inbox')),
            answers: refs.map(record => Object.fromEntries(fields.map(([key]) => [key, String(record[key] || '')])))}));
        assert.equal(lesson.ib, 'ab'.repeat(10), 'published task carries the inbox id');
        assert.equal(lesson.inbox.boxes[0].key, 'cd'.repeat(16));
        // V5.9.6: the short code button shows progress at once (no repeated taps) …
        assert.equal(await teacher.evaluate(() => { const b = document.querySelector('#main [data-a=shortGive]'); b.click(); return b.getAttribute('aria-busy'); }), 'true');
        await teacher.locator('#main .short-code b').waitFor();
        // … and the presentation shows the short code and the RouteWrite address (participants without a camera).
        await teacher.locator('#main [data-a=present]').first().click();
        await teacher.locator('.pv-code-v').filter({hasText: /^[A-Z2-9]{3} [A-Z2-9]{2}$/}).waitFor();
        assert.match(await teacher.locator('.pv-code-url').textContent(), /\/RouteMaster\/routewrite$/);
        // V5.9.7: the presentation with the code box fits one screen (no scrolling) on common projector/laptop sizes.
        // A planned group session adds the countdown panel (as in the user's report, start/end times shown).
        await teacher.evaluate(() => { const n = Date.now(); window.__plan = {limit: publicTask.limit, start: publicTask.start, end: publicTask.end}; Object.assign(publicTask, {limit: 40, start: n + 160000, end: n + 2560000}); render(); });
        await teacher.locator('.pv-session .session-clock').waitFor();
        const presentSize = teacher.viewportSize();
        for (const [width, height] of [[1920, 1075], [1920, 940], [1536, 864], [1536, 750], [1366, 657], [1280, 720], [1024, 700]]) {
            await teacher.setViewportSize({width, height});
            await teacher.waitForTimeout(150);
            const fit = await teacher.evaluate(() => {
                const pv = document.querySelector('.pv'), r = pv.getBoundingClientRect(), page = document.scrollingElement;
                const out = [...pv.querySelectorAll('.pv-info > *, .pv-qr .qr')].filter(el => el.getBoundingClientRect().bottom > innerHeight + 1).map(el => el.className);
                return {scroll: page.scrollHeight - innerHeight, bottom: Math.round(r.bottom - innerHeight), out};
            });
            assert.deepEqual(fit, {scroll: 0, bottom: 0, out: []}, `presentation fits ${width}×${height}`);
        }
        await teacher.setViewportSize(presentSize);
        await teacher.evaluate(() => { for (const [k, v] of Object.entries(window.__plan)) { if (v === undefined) delete publicTask[k]; else publicTask[k] = v; } render(); });
        await teacher.locator('.pv [data-a=present]').click();
        // Participant on the phone.
        const learner = await learnerCtx.newPage(); learner.on('pageerror', e => errors.push(e.message));
        await learner.goto(lesson.url);
        await learner.waitForFunction(() => typeof publicTask !== 'undefined' && publicTask);

        await learner.evaluate(async () => {
            await appReady;
            for (let step = 0; step < 20 && !tutorialDone; step++) { tutorialSolve(); tutorialNext(); }
            name = 'Attālināts Dalībnieks'; studentGroup = 'Attālinātā grupa'; studentSchool = 'Testa skola'; studentIns = 'Testa Vadītājs'; saveDraft(true); render();
        });
        await learner.waitForFunction(() => !document.querySelector('#startup')?.checkVisibility?.() && page === 'student', null, {timeout: 30000});
        const startBtn = learner.getByRole('button', {name: 'Sākt darbu'});
        if (await startBtn.count()) await startBtn.click();
        // V5.9.8: card mode on a phone — «Nākamā kolonna» shows the next column from its heading (below the sticky task bar)
        // and does not focus a cell (no keyboard opening by itself).
        const cardMode = learner.getByRole('button', {name: 'Kartīte'});
        if (await cardMode.count()) await cardMode.first().click();
        await learner.locator('[data-a=colStep][data-v="1"]:visible').first().click();
        await learner.waitForTimeout(250);
        const col = await learner.evaluate(() => {
            const bar = document.querySelector('.stu-top').getBoundingClientRect(), slide = document.querySelectorAll('.cf-slide')[colIdx];
            const head = slide.querySelector('.cf-head').getBoundingClientRect();
            return {colIdx, focused: document.activeElement?.tagName || '', headBelowBar: head.top >= bar.bottom - 1, headVisible: head.bottom <= innerHeight};
        });
        assert.deepEqual(col, {colIdx: 1, focused: 'BODY', headBelowBar: true, headVisible: true}, 'next column from the top, no keyboard: ' + JSON.stringify(col));
        const byStep = learner.getByRole('button', {name: 'Pa posmiem'});
        if (await byStep.count()) await byStep.first().click();
        await learner.locator('.student .actionbar button').first().waitFor();
        await learner.evaluate(values => { answers = values; render(); }, lesson.answers);
        // Step buttons: normal size, label not broken.
        const nav = await learner.locator('.student .actionbar button').first().evaluate(el => { const r = document.createRange(); r.selectNodeContents(el); return {h: el.getBoundingClientRect().height, lines: new Set([...r.getClientRects()].map(x => Math.round(x.top))).size, clipped: el.scrollWidth > el.clientWidth + 1}; });
        assert.ok(nav.h <= 60 && nav.lines <= 1 && !nav.clipped, 'step buttons are normal size and one line: ' + JSON.stringify(nav));
        await learner.locator('[data-a=preview]:visible').first().click();
        await learner.locator('[data-a=submit]:visible').first().click();
        await learner.waitForFunction(() => submitAsk || !!packetLink);
        if (await learner.evaluate(() => submitAsk)) await learner.locator('.slide-knob').press('End');
        await learner.waitForFunction(() => !!packetLink && subview === 'sent');
        // The short code appears by itself, with text for the participant.
        await learner.locator('#main .short-code b').waitFor();
        const shortCode = (await learner.locator('#main .short-code b').textContent()).trim();
        assert.match(await learner.locator('#main .short-code').textContent(), /nodarbību vadītājam/);
        // Send remotely → receipt; resend returns the same receipt (idempotent).
        await learner.locator('#remote-send [data-remote-send]').click();
        await learner.locator('#remote-send').getByText(/nosūtīts un saglabāts serverī/).waitFor();
        assert.equal(server.items.size, 1);
        const again = await learner.evaluate(async () => routeInbox.put(localStorage.getItem('routemaster:routewrite:v1:inbox:' + completionView.id), packetLink));
        assert.equal(again.repeated, true); assert.equal(server.items.size, 1);
        // Master receives it on any page (here the overview), without any QR, and the bell says so.
        await teacher.goto(site + '#overview');
        await teacher.waitForFunction(() => (routeNotices.read().items || []).some(x => x.kind === 'remote' && /Jauns darbs: Attālināts Dalībnieks · \d+%/.test(x.title)), null, {timeout: 20000});
        await teacher.locator('.route-bell-btn .route-bell-n').getByText('1').waitFor();
        await teacher.locator('.route-bell-btn').click();
        const note = teacher.locator('.route-bell-item', {hasText: 'Jauns darbs: Attālināts Dalībnieks'});
        await note.waitFor();
        // Says where it comes from (card · group · activity) and opens exactly that participant's work.
        assert.match(await note.textContent(), /Attālinātā kartīte · Attālinātā grupa · Attālinātā iesniegšana · attālināti/);
        assert.match(await note.getAttribute('href'), /routecheck\/.*view=review.*work=/);
        await Promise.all([teacher.waitForURL(/routecheck\/.*work=/), note.click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'review' && subs?.[active]?.name === 'Attālināts Dalībnieks');
        assert.equal(server.items.size, 0, 'acknowledged items leave the server');
        assert.equal(server.receipts.size, 1);
        const received = await teacher.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('route-suite:v1:results:')).map(k => JSON.parse(localStorage.getItem(k)).results.length).reduce((a, b) => a + b, 0));
        assert.equal(received, 1, 'saved in Master results');
        // Ending the session / renaming must not hide received results (user report V5.9.4); a grading change keeps
        // them visible with a refresh note.
        await teacher.goto(site + 'routecards/?' + new URLSearchParams({activity: lesson.ctx.activity, group: lesson.ctx.group, task: lesson.task, view: 'qr'}));
        await teacher.waitForFunction(id => typeof workspace === 'object' && workspace.activeId === id && !!publicTask, lesson.task);
        await teacher.evaluate(() => { title = 'Attālinātā kartīte (pārdēvēta)'; activeRecord().closed = Date.now(); saveWorkspace(); toolAfterSave(); });
        await teacher.goto(site + '#results');
        await teacher.locator('#main').getByText('Attālināts Dalībnieks').first().waitFor();
        await teacher.goto(site + '#people');
        await teacher.locator('#main').getByText('Attālināts Dalībnieks').first().waitFor();
        await teacher.goto(site + 'routecards/?' + new URLSearchParams({activity: lesson.ctx.activity, group: lesson.ctx.group, task: lesson.task, view: 'qr'}));
        await teacher.waitForFunction(id => typeof workspace === 'object' && workspace.activeId === id && !!publicTask, lesson.task);
        await teacher.evaluate(() => { cfg.levels = {ap: 90, da: 60}; saveWorkspace(); toolAfterSave(); });
        await teacher.goto(site + '#results');
        await teacher.locator('#main').getByText(/Rezultāti ir redzami/).waitFor();
        await teacher.locator('#main').getByText('Attālināts Dalībnieks').first().waitFor();
        // V5.9.6: «Šis uzdevums ir pabeigts» from a finished task is not carried over when a new task opens.
        const carried = await learner.evaluate(async url => {
            const hash = new URL(url).hash, keep = {...localStorage}, receipt = completionView?.id;
            showEndedStudentTask();
            const before = notice;
            for (const k of Object.keys(localStorage)) if (k.startsWith(COMPLETION_PREFIX)) localStorage.removeItem(k);
            await openStudentTask(hash);
            const after = notice;
            localStorage.clear(); for (const [k, v] of Object.entries(keep)) localStorage.setItem(k, v);
            return {before, after, page, receipt};
        }, lesson.url);
        assert.match(carried.before, /pabeigts/);
        assert.equal(carried.after, '', 'new task opens without the ended notice: ' + JSON.stringify(carried));
        await learner.goto(lesson.url.split('#')[0] + '#receipt=' + carried.receipt);
        await learner.reload();
        await learner.locator('#remote-send').waitFor();
        // Participant sees that the instructor received it.
        await learner.locator('#remote-send [data-remote-check]').click();
        await learner.locator('#remote-send').getByText(/saņēma un saglabāja/).waitFor();
        await teacher.goto(site + '#inbox');
        // The submission short code typed in Master is resolved (and recognised as already received).
        await teacher.locator('#intake [name=code]').fill(shortCode.toLowerCase());
        await teacher.locator('#intake button[type=submit], #intake button').last().click();
        await teacher.locator('#intake-status').getByText(/Jau saņemts/).waitFor();
        // Unknown code: clear message, not the generic error.
        await teacher.locator('#intake [name=code]').fill('ZZZZZ');
        await teacher.locator('#intake button[type=submit], #intake button').last().click();
        await teacher.locator('#intake-status').getByText(/nav atrasts vai tā derīgums beidzies/).waitFor();
        // Global search (instructor pages only): a participant's work from Master, a card's settings from RouteCards.
        await teacher.goto(site + '#overview');
        await teacher.locator('.route-find-btn').waitFor();
        await teacher.keyboard.press('Control+k');
        await teacher.locator('#route-find-q').fill('attalinats dal');
        await teacher.locator('#route-find-list a', {hasText: 'Attālināts Dalībnieks'}).first().click();
        await teacher.waitForURL(/routecheck\/.*view=review.*work=/);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'review');
        await teacher.goto(site + 'routecards/?view=tasks');
        // The list counts the work received in RouteMaster for this group (it showed "0 darbi" before V5.9.5).
        await teacher.locator('#main').getByText(/· 1 darbi/).first().waitFor();
        await teacher.locator('.route-find-btn').waitFor();
        await teacher.locator('.route-find-btn').click();
        await teacher.locator('#route-find-q').fill('parde vertesana');
        await teacher.locator('#route-find-list a', {hasText: 'vērtēšana un laiks'}).first().click();
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'settings');
        assert.equal(await learner.locator('.route-find-btn').count(), 0, 'no search for participants');
        assert.deepEqual(errors, []);
        console.log('Passed: remote submission — task carries inbox id, auto short code, send with receipt (idempotent), Master takes/saves/acks, participant sees received; Master resolves short codes.');
    } finally { await teacherCtx.close(); await learnerCtx.close(); }
};
