const assert = require('node:assert/strict');

// V5.11.3 remote work, step by step as the instructor and a participant do it (synthetic data, imitation server only):
// Master activity «Attālināti» → library card «Izmantot šo kartīti» (only saves the choice) → «Atvērt uzdevuma lapu» →
// RouteCards «Uzdevumu sākšana»: group time before «Sākt» → remote «Sākt» (no common start) → message with …/routewrite/?c=
// → participant opens the link (also when the message system encoded it) → «Sākšu vēlāk» / «Esmu gatavs» → personal time
// → start notice in Master → incident → «Iesniegt darbu tādu, kāds tas ir» → Master receives start, incident and work →
// «Lūgt labot» goes to Master by itself → ended group «Sākt vēlreiz» → simulation of the remote group.
// `extra` lets tests/map-remote.cjs repeat the same path with a digital map: card(teacher) before the start, work(learner) during it, done(teacher) at the end.
module.exports = async ({browser, site, extra = {}}) => {
    // V5.12.7: inboxes, sessions and grading run on the real server/apps-script/Code.gs (V9) in memory; short codes stay
    // imitated (fixed code shapes). The earlier V4 imitation could not register remote access, so no message appeared.
    const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
    const env = require('./apps-script.cjs').services({ get now() { return Date.now(); } });
    const gs = vm.createContext(env.context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'server', 'apps-script', 'Code.gs'), 'utf8'), gs);
    gs.install();
    const rows = name => Object.values(env.books).flatMap(b => b[name] ? b[name].rows : []);
    const itemRow = r => { const v3 = String(r[4]).startsWith('v3:'); return {id: String(r[1]), hint: v3 ? String(r[5] || '') : '', text: r.slice(v3 ? 6 : 4).join('')}; };
    const server = {codes: new Map(), n: 0, rtask: new Set(),
        get items() { return new Map(rows('inbox_items').map(r => [String(r[0]) + String(r[1]), itemRow(r)])); },
        get receipts() { return new Map(rows('inbox_receipts').map(r => [String(r[0]) + String(r[1]), r])); }};
    const handle = body => {
        const a = body.action;
        if (a === 'put') { const code = 'R' + String(++server.n).padStart(4, '3').replace(/[01]/g, '3'); server.codes.set(code, body.text); if (body.kind === 'rtask') server.rtask.add(code); return {ok: true, code, expires: Date.now() + (body.ttlMs || 600e3)}; }
        if (a === 'get') { const text = server.codes.get(body.code); if (!text) return {ok: false, error: 'not-found'}; if (!server.rtask.has(body.code)) server.codes.delete(body.code); return {ok: true, text}; }
        return JSON.parse(gs.doPost({postData: {contents: JSON.stringify(body)}}).text);
    };
    const mock = ctx => ctx.route('https://script.google.com/**', route => {
        const req = route.request();
        if (req.method() === 'OPTIONS') return route.fulfill({status: 204, headers: {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}});
        const body = req.method() === 'POST' ? JSON.parse(req.postData() || '{}') : {};
        return route.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: req.method() === 'GET' ? gs.doGet().text : JSON.stringify(handle(body))});
    });
    const hints = () => [...server.items.values(), ...[...server.receipts.keys()].map(() => null)].filter(Boolean).map(x => x.hint);
    const teacherCtx = await browser.newContext({viewport: {width: 1280, height: 900}});
    const learnerCtx = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    teacherCtx.setDefaultTimeout(15000); learnerCtx.setDefaultTimeout(15000);
    await mock(teacherCtx); await mock(learnerCtx);
    const errors = [];
    const shot = (pg, n) => process.env.ROUTE_SHOTS ? pg.screenshot({path: require('node:path').join(process.env.ROUTE_SHOTS, n + '.png')}) : null;
    try {
        const teacher = await teacherCtx.newPage(); teacher.on('pageerror', e => errors.push('teacher: ' + e.message));
        await teacher.goto(site + '#activities');
        await teacher.evaluate(() => routeSuite.write('master-profile', 'Ilze Ozola'));
        // 1. Activity «Attālināti», group A gets a new card (it goes to the library), group B gets it from the library.
        await teacher.locator('#activity [name=name]').fill('Attālinātā plūsma');
        await teacher.locator('#activity [name=remote][value="1"]').check();
        await teacher.locator('#activity [name=contactKind]').selectOption('phone');
        await teacher.locator('#activity [name=contactTo]').fill('20000000');
        await teacher.locator('#activity [name=confirmPlan]').check();
        await teacher.locator('#activity button[type=submit]').click();
        await teacher.waitForURL(/#activities\//);
        const activityId = teacher.url().split('#activities/')[1];
        await teacher.locator('#assign [name=newGroup]').fill('Plūsma A');
        await teacher.locator('#assign button[type=submit]').click();
        await Promise.all([teacher.waitForURL(/routecards\//), teacher.locator('#give-card a.button').click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'editor' && !!workspace.activeId);
        await teacher.evaluate(() => { title = 'Plūsmas attālinātā kartīte'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 3); saveWorkspace(); });
        await teacher.goto(site + '#activities/' + activityId);
        await teacher.locator('#assign [name=newGroup]').fill('Plūsma B');
        await teacher.locator('#assign button[type=submit]').click();
        await teacher.locator('h2', {hasText: 'Plūsma B · kartītes un rezultāti'}).waitFor();
        await teacher.locator('#give-card select option', {hasText: 'Plūsmas attālinātā kartīte'}).waitFor({state: 'attached'});
        await teacher.locator('#give-card select').selectOption(await teacher.locator('#give-card select option', {hasText: 'Plūsmas attālinātā kartīte'}).getAttribute('value'));
        // «Izmantot šo kartīti» saves the choice and stays; «Atvērt uzdevuma lapu» is the clear way to RouteCards.
        await teacher.locator('#give-card button[type=submit]').click();
        await teacher.locator('.chosen-card').filter({hasText: 'Plūsmas attālinātā kartīte'}).waitFor();
        await teacher.locator('.chosen-card').scrollIntoViewIfNeeded(); await shot(teacher, 'v5113-chosen');
        assert.match(teacher.url(), /#activities\//);
        assert.match(await teacher.locator('.flow-steps').innerText(), /Sākts/);
        await Promise.all([teacher.waitForURL(/routecards\/.*view=qr/), teacher.locator('.chosen-card a.button', {hasText: 'Atvērt uzdevuma lapu'}).click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'qr' && !!activeRecord()?.cardId);
        await extra.card?.(teacher);
        // 2. RouteCards «Uzdevumu sākšana»: page name, the group's time before «Sākt».
        await teacher.locator('#main h1', {hasText: 'Uzdevumu sākšana'}).waitFor();
        const row = teacher.locator('.grp-row.on');
        await row.locator('.remote-chip', {hasText: 'Attālināti'}).waitFor();
        // V5.11.6: the time block is always visible; «Sākt» waits until the time is confirmed.
        assert.equal(await row.locator('[data-a=grpStart]').isDisabled(), true, 'Sākt waits for the confirmed time');
        await teacher.locator('.grp-row.on [data-route-time-form] [name=limit]').fill('30');
        await shot(teacher, 'v5113-time');
        await teacher.locator('.grp-row.on [data-route-time-form] button[type=submit]').click();
        await teacher.locator('.grp-row.on .meta', {hasText: 'Katram: 30 min'}).waitFor();
        assert.equal(await teacher.evaluate(() => cfg.limit), 30);
        // 3. Remote «Sākt»: published with the work time but without a common start; message with …/routewrite/?c=.
        await require('./start-group.cjs').press(teacher, teacher.locator('.grp-row.on [data-a=grpStart]'));
        await teacher.waitForFunction(() => !!publicTask && !!assignmentLink);
        assert.deepEqual(await teacher.evaluate(() => ({rm: publicTask.rm, limit: publicTask.limit, start: publicTask.start || 0})), {rm: 1, limit: 30, start: 0}, 'personal time, no common start');
        // V5.12.x: the access registration notice may come first; the start notice itself names no QR.
        await teacher.locator('#remote-give [data-access-confirmed]').waitFor({timeout: 20000});
        assert.doesNotMatch((await teacher.locator('#main .notice').allInnerTexts()).join(' '), /QR/);
        await teacher.waitForFunction(() => /\/routewrite\/\?c=[A-Z0-9]{5}/.test(document.querySelector('#remote-give textarea')?.value || ''), null, {timeout: 20000});
        const message = await teacher.locator('#remote-give textarea').inputValue();
        const shortUrl = message.match(/https?:\S+\/routewrite\/\?c=[A-Z0-9]{5}/)?.[0];
        assert.ok(shortUrl, 'short link ?c= in the message: ' + message);
        assert.match(message, /darba laiks 30 min no brīža, kad spiežat «Esmu gatavs»/);
        assert.match(message, /darbu var sākt tikai vienreiz/);
        const code = shortUrl.slice(-5);
        // No sideways scrolling on the open remote group (seen on the public site at 1040 px).
        for (const width of [1040, 1280]) {
            await teacher.setViewportSize({width, height: 900}); await teacher.waitForTimeout(250);
            const wide = await teacher.evaluate(() => { const s = [...document.querySelectorAll('*')].find(el => el.scrollWidth > el.clientWidth + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowX)); if (!s) return ''; const lim = s.getBoundingClientRect().right - parseFloat(getComputedStyle(s).paddingRight); const kids = [...s.querySelectorAll('*')].filter(el => el.getBoundingClientRect().right > lim + 1).sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right).slice(0, 6).map(el => el.tagName + '.' + el.className + ' ' + Math.round(el.getBoundingClientRect().right)); return s.tagName + '.' + s.className + ' ' + s.scrollWidth + '/' + s.clientWidth + ' ' + kids.join(' | '); });
            assert.equal(wide, '', 'no horizontal overflow at ' + width);
        }
        await teacher.setViewportSize({width: 1280, height: 900});
        const taskId = await teacher.evaluate(() => workspace.activeId);
        // 4. Participant: a message system that encoded the «#» form still opens the task (before: «Šis QR neatver…»).
        const learner = await learnerCtx.newPage(); learner.on('pageerror', e => errors.push('learner: ' + e.message));
        await learner.goto(site + 'routewrite/#c%3D' + code.toLowerCase());
        await learner.waitForFunction(() => /^#task=/.test(location.hash) && typeof page !== 'undefined' && page === 'student' && !!publicTask, null, {timeout: 30000});
        await learner.goto('about:blank');
        await learner.goto(shortUrl);
        await learner.waitForFunction(() => /^#task=/.test(location.hash) && typeof page !== 'undefined' && page === 'student' && publicTask?.rm === 1, null, {timeout: 30000});
        await learner.waitForFunction(() => !document.querySelector('#startup')?.checkVisibility?.() && !document.body.classList.contains('starting') && !!document.querySelector('#main .tutorial'), null, {timeout: 30000});
        assert.doesNotMatch(await learner.locator('#main').innerText(), /Šis QR neatver/);
        // 5. «Sākšu vēlāk» keeps the work unstarted; «Esmu gatavs» starts the personal time.
        await learner.evaluate(() => { while (tutorialStep < tutorialSteps().length - 1) { tutorialSolve(); tutorialNext(); } tutorialAgree = true; tutorialCalcOpened = true; render(); });
        assert.match(await learner.locator('#main').innerText(), /Esmu gatavs/, 'rules say when the time starts');
        await learner.locator('[data-a=tutorialNext]').click();
        const ready = learner.locator('dialog.route-confirm[open]');
        await ready.waitFor();
        assert.match(await ready.innerText(), /30 min/);
        await shot(learner, 'v5113-ready');
        assert.match(await ready.innerText(), /tikai vienreiz/);
        await ready.locator('button[value=no]', {hasText: 'Sākšu vēlāk'}).click();
        await learner.locator('#main .notice', {hasText: 'Darbs nav sākts'}).waitFor();
        assert.equal(await learner.evaluate(() => startedAt), 0);
        await learner.locator('[data-a=tutorialNext]').click();
        await learner.locator('dialog.route-confirm[open]').locator('button[value=yes]', {hasText: 'Esmu gatavs'}).click();
        await learner.waitForFunction(() => startedAt > 0 && tutorialDone);
        const left = await learner.evaluate(() => timeLeft());
        assert.ok(left > 29 * 60000 && left <= 30 * 60000 + 1000, 'personal 30-minute timer: ' + left);
        await extra.work?.(learner, teacher, shortUrl);
        // 6. Name → start notice to Master (encrypted like a submission, server sees only «start»).
        await learner.evaluate(() => { name = 'Rūta Bērziņa'; studentGroup = 'Plūsma B'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; saveDraft(true); render(); });
        await learner.waitForFunction(() => !!localStorage.getItem('routemaster:routewrite:v1:start-sent:' + attempt), null, {timeout: 20000});
        const start = [...server.items.values()].find(x => x.hint === 'start');
        assert.ok(start && /(^|#)submit=/.test(start.text) && !start.text.includes('Rūta'), 'encrypted start notice');
        // 7. Incident → sent automatically; the stopped work can be submitted as it is.
        await learner.evaluate(() => violation('Iziet no lapas', {forced: true}));
        await learner.waitForFunction(() => [...document.querySelectorAll('#route-incident-sent')].some(el => /automātiski nosūtīts/.test(el.textContent)), null, {timeout: 20000});
        await learner.locator('[data-route-submit-stopped]').click();
        await learner.locator('dialog.route-confirm[open] button[value=yes]').click();
        await learner.waitForFunction(() => subview === 'sent' && !!packetLink, null, {timeout: 20000});
        await learner.waitForFunction(() => document.querySelector('#remote-send')?.textContent.includes('nosūtīts'), null, {timeout: 20000});
        for (let i = 0; i < 100 && [...server.items.values()].length < 3; i++) await learner.waitForTimeout(100);
        assert.deepEqual([...server.items.values()].map(x => x.hint).sort(), ['incident', 'start', 'work'], 'start, incident and work on the server');
        // 8. Master receives all three: the start notice, the incident and the work; the activity lists who started.
        await teacher.goto(site + '#inbox');
        await teacher.waitForFunction(n => (routeNotices.read().items || []).filter(x => /Sāka darbu: Rūta Bērziņa|Incidents: Rūta Bērziņa|Jauns darbs: Rūta Bērziņa/.test(x.title)).length >= 3, null, {timeout: 40000});
        await teacher.waitForFunction(() => true);
        for (let i = 0; i < 50 && server.items.size; i++) await teacher.waitForTimeout(100); // the entry is first written to the disk
        assert.equal(server.items.size, 0, 'all acknowledged');
        const groupB = await teacher.evaluate(id => routeSuite.read('master').activities.find(a => a.id === id).groups[1], activityId);
        await teacher.goto(site + '#activities/' + activityId + '/' + groupB);
        const starts = teacher.locator('.starts-block');
        await starts.waitFor();
        await starts.locator('summary').click();
        assert.match(await starts.innerText(), /Rūta Bērziņa · sāka .* laiks līdz .*iesniegts/s);
        await starts.scrollIntoViewIfNeeded(); await shot(teacher, 'v5113-starts');
        assert.equal(await teacher.locator('a.open-task', {hasText: 'Atvērt uzdevuma lapu'}).count() > 0, true);
        // A second start of the same name in another browser is flagged.
        const other = await browser.newContext({viewport: {width: 390, height: 844}}); await mock(other);
        const second = await other.newPage(); second.on('pageerror', e => errors.push('second: ' + e.message));
        await second.goto(shortUrl);
        await second.waitForFunction(() => typeof page !== 'undefined' && page === 'student' && publicTask?.rm === 1, null, {timeout: 30000});
        await second.waitForFunction(() => !document.querySelector('#startup')?.checkVisibility?.() && !document.body.classList.contains('starting') && !!document.querySelector('#main .tutorial'), null, {timeout: 30000});
        await second.evaluate(() => { while (tutorialStep < tutorialSteps().length - 1) { tutorialSolve(); tutorialNext(); } tutorialAgree = true; tutorialCalcOpened = true; render(); });
        await second.locator('[data-a=tutorialNext]').click();
        await second.locator('dialog.route-confirm[open]').locator('button[value=yes]', {hasText: 'Esmu gatavs'}).click();
        await second.evaluate(() => { name = 'rūta  bērziņa'; studentGroup = 'Plūsma B'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; saveDraft(true); render(); });
        await second.waitForFunction(() => !!localStorage.getItem('routemaster:routewrite:v1:start-sent:' + attempt), null, {timeout: 20000});
        await other.close();
        await teacher.goto(site + '#inbox');
        await teacher.waitForFunction(() => (routeNotices.read().items || []).some(x => /Atkārtots darba sākums: rūta {2}bērziņa/.test(x.title)), null, {timeout: 40000});
        // 9. «Lūgt labot» (correction request) goes to Master by itself; the participant can type the permission code.
        await learner.locator('[data-a=receiptReturn]').click();
        await learner.locator('#route-request-sent.ok').waitFor({timeout: 20000});
        assert.ok([...server.items.values()].some(x => x.hint === 'request'), 'request on the server');
        await learner.locator('[data-unlock-code]').waitFor();
        await shot(learner, 'v5113-request');
        // 10. Ended group → «Sākt vēlreiz» creates a new session of the card for the same group, with the time editor.
        await teacher.goto(site + 'routecards/?' + new URLSearchParams({activity: activityId, group: groupB, task: taskId, view: 'qr'}));
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'qr' && !document.querySelector('#startup:not([hidden])')?.checkVisibility?.() && !!document.querySelector('#main .grp-row.on')?.innerText.trim());
        await teacher.locator('.grp-row.on button', {hasText: 'Beigt nodarbību'}).first().click();
        await teacher.locator('.grp-row.on [data-a=grpEnd]', {hasText: 'Jā, beigt'}).click();
        await teacher.locator('[data-route-rerun]').first().waitFor({timeout: 20000});
        const before = await teacher.evaluate(() => Object.values(workspace.tasks).filter(r => r.group === 'Plūsma B' && !r.cardTemplate).length);
        await teacher.locator('[data-route-rerun]').first().click();
        await teacher.locator('.grp-row.on [data-route-time-form]').waitFor();
        await shot(teacher, 'v5113-rerun');
        assert.equal(await teacher.evaluate(() => Object.values(workspace.tasks).filter(r => r.group === 'Plūsma B' && !r.cardTemplate).length), before + 1, 'a new session for the group');
        await teacher.locator('#main .notice', {hasText: 'Jauna grupas nodarbība'}).first().waitFor();
        // 11. Simulation of this remote group: remote scenes, «Simulācija fiziskā ierīcē».
        await teacher.goto(site + 'routecards/?' + new URLSearchParams({activity: activityId, group: groupB, task: taskId, view: 'student'}));
        await teacher.locator('.sim-mode', {hasText: 'attālinātu'}).waitFor();
        assert.match(await teacher.locator('#main').innerText(), /Simulācija fiziskā ierīcē/);
        await shot(teacher, 'v5113-sim');
        await teacher.locator('[data-a=showPhoneSimulation]').click();
        await teacher.locator('#phoneSimulationQR [data-sim-pick=phone]').click();
        await shot(teacher, 'v5113-sim-dialog');
        await teacher.keyboard.press('Escape');
        await extra.done?.(teacher);
        assert.equal(errors.length, 0, errors.join('\n'));
        console.log('Passed: remote flow V5.11.3 — chosen card and «Atvērt uzdevuma lapu», group time before «Sākt», remote start without common start, ?c= and encoded links, «Sākšu vēlāk» / «Esmu gatavs», personal timer, start notice and repeated-start flag in Master, stopped work submitted, «Lūgt labot» sent, «Sākt vēlreiz», remote simulation.');
    } finally {
        await teacherCtx.close(); await learnerCtx.close();
    }
};
