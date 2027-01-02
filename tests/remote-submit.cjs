const assert = require('node:assert/strict');

// V5.9.5 remote submission and short codes end to end, with a synthetic in-memory Apps Script server (V2 contract):
// publish (task carries inbox id) → participant submits on the phone → short code appears by itself → "send remotely"
// gives a receipt (resend = same receipt) → Master "Iesniegumi" takes, saves and acknowledges → the participant sees
// "received"; the submission short code entered in Master is resolved and recognised as already received.
module.exports = async ({browser, site, card}) => {
    // V5.12.7: the participant flow, inboxes, sessions and grading run on the real server/apps-script/Code.gs (V9) in memory —
    // the earlier V2 imitation could not register remote access, so the remote message never appeared. Only short codes
    // (with the slow / V2 switches), and the e-mail confirmation (fixed code 482913) stay imitated here.
    const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
    const env = require('./apps-script.cjs').services({ get now() { return Date.now(); } });
    const gs = vm.createContext(env.context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'server', 'apps-script', 'Code.gs'), 'utf8'), gs);
    gs.install();
    const rows = name => Object.values(env.books).flatMap(b => b[name] ? b[name].rows : []);
    const itemRow = r => { const v3 = String(r[4]).startsWith('v3:'); return {id: String(r[1]), hint: v3 ? String(r[5] || '') : '', text: r.slice(v3 ? 6 : 4).join('')}; };
    const server = {codes: new Map(), n: 0, boxes: new Map(),
        get items() { const m = new Map(rows('inbox_items').map(r => [String(r[0]) + String(r[1]), itemRow(r)])); return m; },
        get receipts() { return new Map(rows('inbox_receipts').map(r => [String(r[0]) + String(r[1]), r])); }};
    const real = body => JSON.parse(gs.doPost({postData: {contents: JSON.stringify(body)}}).text);
    const handle = body => {
        const a = body.action;
        if (a === 'put' && body.kind === 'rtask' && server.v2) return {ok: false, error: 'bad-kind'};
        if (a === 'put') { const code = 'K' + String(++server.n).padStart(4, '2').replace(/[01]/g, '2'); server.codes.set(code, body.text); if (body.kind === 'rtask') { server.rtask = {code, ttl: body.ttlMs}; (server.rtaskCodes ||= new Set()).add(code); } return {ok: true, code, expires: Date.now() + (body.ttlMs || 600e3)}; }
        if (a === 'inbox.mail') { if (server.boxes.get(body.inbox) !== body.key) return {ok: false, error: 'not-found'}; if (body.email && !server.verified?.has(body.email + '|' + body.secret)) return {ok: false, error: 'not-verified'}; server.mail = body.email; return {ok: true, email: body.email}; }
        // V4 e-mail confirmation (imitation; the real server is tested in tests/apps-script.cjs).
        if (a === 'mail.start') { if (!/^[a-f0-9]{32}$/.test(body.secret || '')) return {ok: false, error: 'bad-secret'}; if (server.verified?.has(body.email + '|' + body.secret)) return {ok: true, verified: true}; server.mailCode = {email: body.email, secret: body.secret, code: '482913'}; server.mailsSent = (server.mailsSent || 0) + 1; return {ok: true, pending: true, expires: Date.now() + 900e3}; }
        if (a === 'mail.verify') { const c = server.mailCode; if (!c || c.email !== body.email || c.secret !== body.secret) return {ok: false, error: 'no-code'}; if (body.code !== c.code) return {ok: false, error: 'bad-code'}; (server.verified ||= new Set()).add(c.email + '|' + c.secret); server.mailCode = null; return {ok: true, verified: true}; }
        if (a === 'get') { const text = server.codes.get(body.code); if (!text) return {ok: false, error: 'not-found'}; if (!server.rtaskCodes?.has(body.code)) server.codes.delete(body.code); return {ok: true, text}; }
        const out = real(body);
        if (a === 'inbox.create' && out.ok) { server.boxes.set(out.inbox, out.key); server.box = out.inbox; server.key = out.key; }
        return out;
    };
    const mock = async ctx => ctx.route('https://script.google.com/**', async route => {
        const req = route.request();
        if (server.slowGet && /"action":"get"/.test(req.postData() || '')) await new Promise(r => setTimeout(r, 2500));
        if (req.method() === 'OPTIONS') return route.fulfill({status: 204, headers: {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}});
        const body = req.method() === 'POST' ? JSON.parse(req.postData() || '{}') : {};
        return route.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: req.method() === 'GET' ? gs.doGet().text : JSON.stringify(handle(body))});
    });
    const teacherCtx = await browser.newContext({viewport: {width: 1280, height: 900}});
    const learnerCtx = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    teacherCtx.setDefaultTimeout(15000); learnerCtx.setDefaultTimeout(15000);
    await mock(teacherCtx); await mock(learnerCtx);
    // V5.10.1: participants are addressed formally («Jūs») in Latvian — no «tu/tev/tavs» and no singular imperatives.
    const informal = page => page.evaluate(() => {
        const text = document.querySelector('#main')?.innerText || '';
        const re = /(?<![\p{L}])(tu|Tu|tev|Tev|tevi|tavs|tava|tavu|tavas|tavi|tavā|Tavs|Tava|Tavu|Tavas|Tavi|esi|Atver|atver|Noskenē|Parādi|Ievadi|Ieraksti|Pieskaries|Izvēlies|Spied|Pārskati|Turpini|Sagaidi|Aizver|Mēģini|Izej|Iepazīsties|norādi|Norādi|ielīmē|Redzēsi|redzēsi|Pildi|pildi|nemaini|Nemaini|pievieno RouteWrite)(?![\p{L}])/u;
        const m = text.match(re); return m ? text.slice(Math.max(0, m.index - 40), m.index + 40) : '';
    });
    const errors = [];
    const shot = (pg, name) => process.env.ROUTE_SHOTS ? pg.screenshot({path: require('node:path').join(process.env.ROUTE_SHOTS, name + '.png'), fullPage: true}) : null;
    try {
        const teacher = await teacherCtx.newPage(); teacher.on('pageerror', e => errors.push(e.message));
        await teacher.goto(site + '#activities');
        // The participant below names another instructor («Testa Vadītājs»): Master must ask, not lose the work (V5.10.1).
        await teacher.evaluate(() => routeSuite.write('master-profile', 'Jānis Kalns'));
        await teacher.locator('#activity [name=name]').fill('Attālinātā iesniegšana');
        // V5.10.0: how the work is done is the instructor's choice per activity — in person by default, or remotely
        // with the channel for participants' messages and extra conditions.
        assert.equal(await teacher.locator('#activity [name=remote][value=""]').isChecked(), true);
        assert.equal(await teacher.locator('#activity [name=contactKind]').isVisible(), false);
        await teacher.locator('#activity [name=remote][value="1"]').check();
        await teacher.locator('#activity [name=contactKind]').selectOption('eklase');
        await teacher.locator('#activity [name=contactTo]').fill('Testa Vadītājs');
        await teacher.locator('#activity [name=terms]').fill('Izmanto savu karti.');
        // V5.11.0: the instructor sets how long the link is valid; it goes into the message and the task.
        const until = new Date(Date.now() + 7 * 864e5), untilIso = until.toISOString().slice(0, 10);
        await teacher.locator('#activity [name=until]').fill(untilIso);
        // V5.12.4: a remote activity is saved only after the instructor confirms the summary of its settings.
        await teacher.locator('#activity [name=confirmPlan]').check();
        await teacher.locator('#activity button[type=submit]').click();
        await teacher.waitForURL(/#activities\//);
        // V5.11.1: the activity settings (mode, channel, link validity) come before the groups and «Dot grupai kartīti».
        await teacher.locator('#assign').waitFor(); await teacher.locator('form[data-activity]').waitFor();
        const order = await teacher.evaluate(() => { const set = document.querySelector('form[data-activity]'), grp = document.querySelector('#assign'); return !!set && !!grp && (set.compareDocumentPosition(grp) & Node.DOCUMENT_POSITION_FOLLOWING) > 0; });
        assert.equal(order, true, 'settings above the groups');
        await teacher.locator('#assign [name=newGroup]').fill('Attālinātā grupa');
        await teacher.locator('#assign button[type=submit]').click();
        await Promise.all([teacher.waitForURL(/routecards\//), teacher.locator('#give-card a.button').click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'editor');
        await teacher.evaluate(() => { title = 'Attālinātā kartīte'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 3); saveWorkspace(); });
        if (card) await card(teacher); // tests/card-columns-remote.cjs
        // RouteCards prepares the inbox in the background when it opens; publishing itself never waits for the network.
        await teacher.waitForFunction(() => !!routeInbox.current());
        await require('./start-group.cjs').fromCard(teacher);
        await teacher.waitForFunction(() => !!publicTask && !!assignmentLink && routeSuite.assignments(toolContext).some(a => /^#task=/.test(a.learner || '')));
        const lesson = await teacher.evaluate(() => ({url: assignmentLink, ib: publicTask.ib, task: workspace.activeId, ctx: toolContext, inbox: JSON.parse(localStorage.getItem('route-suite:v1:inbox')),
            answers: refs.map(record => Object.fromEntries(fields.map(([key]) => [key, String(record[key] || '')])))}));
        assert.equal(lesson.ib, server.box, 'published task carries the inbox id');
        assert.equal(lesson.inbox.boxes[0].key, server.key);
        assert.deepEqual(await teacher.evaluate(() => ({rm: publicTask.rm, ch: publicTask.ch})), {rm: 1, ch: {k: 'eklase', to: 'Testa Vadītājs'}});
        const dl = await teacher.evaluate(() => publicTask.dl);
        assert.equal(new Date(dl).getDate(), new Date(untilIso + 'T12:00').getDate(), 'task carries the deadline');
        // Remote group page: the message for participants instead of the QR, short code and presentation.
        const give = teacher.locator('#remote-give');
        await give.waitFor();
        await give.locator('[data-link-note]').filter({hasText: /Īsā saite derīga līdz/}).waitFor();
        // No sideways scrolling on the remote task page (seen on the public site at 1040 px).
        for (const width of [1040, 1280]) {
            await teacher.setViewportSize({width, height: 900}); await teacher.waitForTimeout(200);
            const wide = await teacher.evaluate(() => { const scroller = [...document.querySelectorAll('*')].find(el => el.scrollWidth > el.clientWidth + 1 && ['auto', 'scroll'].includes(getComputedStyle(el).overflowX)); if (!scroller) return ''; const r = scroller.getBoundingClientRect(); const out = [...scroller.querySelectorAll('*')].filter(el => el.getBoundingClientRect().right > r.right + 1).slice(0, 3).map(el => el.tagName + '.' + el.className + ' ' + Math.round(el.getBoundingClientRect().right)); return (scroller.id || scroller.className) + ' > ' + out.join(' | '); });
            assert.equal(wide, '', 'no horizontal overflow at ' + width);
        }
        await teacher.setViewportSize({width: 1280, height: 900});
        const message = await give.locator('textarea').inputValue();
        const shortUrl = (message.match(/https?:\S+\/routewrite\/\?c=[A-Z0-9]{5}/) || [])[0];
        // The date typed into the form (untilIso) — not the local date of «now + 7 days», which differs around midnight.
        const untilLv = untilIso.split('-').reverse().join('.');
        assert.ok(shortUrl && !message.includes('#task=') && /Attālinātā kartīte/.test(message) && /e-klase: Testa Vadītājs/.test(message) && /Izmanto savu karti\./.test(message) && message.includes('saite derīga līdz ' + untilLv), 'instructor message: ' + message);
        assert.ok(server.rtask && server.rtask.ttl > 6 * 864e5 && server.rtask.ttl <= 8 * 864e5, 'short link valid until the chosen day');
        assert.equal(server.codes.get(server.rtask.code), lesson.url, 'short code holds the task link');
        assert.equal(await teacher.locator('#main .grp-qr > .qr, #main section.card > .qr').first().isVisible(), false, 'no QR in remote mode');
        assert.equal(await teacher.locator('#main [data-a=shortGive]:visible').count(), 0, 'no short code in remote mode');
        assert.equal(await teacher.locator('#main [data-a=present]:visible').count(), 0, 'no presentation in remote mode');
        // The in-person view of the same task (V5.9.6/V5.9.7 short code and presentation checks below).
        await teacher.evaluate(() => { delete publicTask.rm; render(); });
        await teacher.locator('#remote-give').waitFor({state: 'detached'});
        // V5.9.6: the short code button shows progress at once (no repeated taps) …
        assert.equal(await teacher.evaluate(() => { const b = document.querySelector('#main [data-a=shortGive]'); b.click(); return b.getAttribute('aria-busy'); }), 'true');
        await teacher.locator('#main .short-code b').waitFor();
        // … and the presentation shows the short code and the RouteWrite address (participants without a camera).
        // Newer Chromium refuses to resize a full-screen window, so here the presentation only asks for it.
        await teacher.evaluate(() => { document.documentElement.requestFullscreen = async () => { window.__fullAsked = true; }; });
        await teacher.locator('#main [data-a=present]').first().click();
        await teacher.waitForFunction(() => window.__fullAsked);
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
        await teacher.evaluate(() => { publicTask.rm = 1; render(); });
        await teacher.locator('#remote-give').waitFor();
        // Participant on the phone.
        const learner = await learnerCtx.newPage(); learner.on('pageerror', e => errors.push(e.message));
        await learner.goto(lesson.url);
        await learner.waitForFunction(() => typeof publicTask !== 'undefined' && publicTask);

        await learner.evaluate(async () => { await appReady; });
        await learner.locator('#main .tutorial').waitFor();
        assert.equal(await informal(learner), '', 'tutorial in formal Latvian');
        assert.match(await learner.locator('#main').innerText(), /Atveriet|Ierakstiet|Izvēlieties|Pieskarieties|Spiediet|Turpināt/);
        // V5.12.0: a remote work starts only through the real «Esmu gatavs» step, which opens the server session.
        await learner.evaluate(() => {
            while (tutorialStep < tutorialSteps().length - 1) { if (tutorialKey() === 'submit') { render(); window.__submitStep = document.querySelector('#main').innerText; } tutorialSolve(); tutorialNext(); }
            tutorialAgree = true; tutorialCalcOpened = true;
            name = 'Attālināts Dalībnieks'; studentGroup = 'Attālinātā grupa'; studentSchool = 'Testa skola'; studentIns = 'Testa Vadītājs'; saveDraft(true); render();
        });
        await learner.locator('[data-a=tutorialNext]').click();
        await learner.locator('dialog.route-confirm[open]').locator('button[value=yes]').click();
        await learner.waitForFunction(() => startedAt > 0 && tutorialDone && page === 'student', null, {timeout: 30000});
        // Remote tutorial: the «review and submit» step speaks about automatic sending, not about showing a QR.
        const submitStep = await learner.evaluate(() => window.__submitStep || '');
        if (submitStep) assert.ok(/automātiski/.test(submitStep) && !/Parādu iesnieguma QR/.test(submitStep), 'remote tutorial step: ' + submitStep.slice(0, 300));
        assert.equal(await informal(learner), '', 'work page in formal Latvian');
        assert.equal(await learner.locator('.foot-storage').first().textContent(), 'Dati paliek Jūsu ierīcē');
        // Leaving the page covers it completely (RouteCheck's cover had no style and was a line of text at the bottom).
        const cover = await learner.evaluate(() => { const b = document.getElementById('blackout'); b.hidden = false; const r = b.getBoundingClientRect(), cs = getComputedStyle(b); const out = {full: r.top <= 0 && r.left <= 0 && r.right >= innerWidth && r.bottom >= innerHeight, position: cs.position, text: b.textContent}; b.hidden = true; return out; });
        assert.deepEqual(cover, {full: true, position: 'fixed', text: 'Saturs paslēpts. Atgriezieties darbā.'});
        // V5.10.2 privacy policy of a remote task: server section, remote section, no QR texts.
        await learner.evaluate(() => showStudentPrivacy(true));
        await learner.locator('#studentPrivacyBody [data-route-remote]').waitFor();
        const privacy = await learner.locator('#studentPrivacyBody').innerText();
        assert.ok(/Attālinātā izpilde/.test(privacy) && /Apps Script/.test(privacy) && !/QR kod[^i]/.test(privacy.replace(/QR kodi netiek izmantoti|citādi būtu QR kodā/g, '')), 'remote privacy policy: ' + privacy.slice(0, 400));
        await learner.evaluate(() => document.getElementById('studentPrivacy').close());
        // «Par rīku» closes with a click outside the dialog, and it is in formal Latvian too.
        await learner.locator('[data-a=studentAbout]').first().click();
        await learner.locator('#studentAbout[open]').waitFor();
        assert.equal(await learner.evaluate(() => { const t = document.getElementById('studentAbout').innerText; const m = t.match(/(?<![\p{L}])(tu|tev|tavs|tavu|esi|Atver|atver|norādi|ielīmē|Redzēsi|redzēsi|Noskenē|Parādi|Ievadi|Izpildi|Pārskati)(?![\p{L}])/u); return m ? t.slice(Math.max(0, m.index - 30), m.index + 30) : ''; }), '', 'About dialog in formal Latvian');
        await learner.mouse.click(4, 838);
        await learner.locator('#studentAbout[open]').waitFor({state: 'detached'});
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
        // An invalid value says why it is red (before, only the colour changed).
        const angleCell = learner.locator('input[id="c-angle-0"]');
        await angleCell.fill('999'); await angleCell.press('Tab');
        await learner.locator('.cell-err-tip').waitFor();
        assert.ok((await learner.locator('.cell-err-tip').textContent()).trim().length > 5, 'error message for the field');
        const tipPos = await learner.locator('.cell-err-tip').evaluate(el => { const r = el.getBoundingClientRect(); return {centre: Math.abs((r.left + r.right) / 2 - innerWidth / 2) < 3, top: r.top < 60}; });
        assert.deepEqual(tipPos, {centre: true, top: true}, 'error message centred in the header');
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
        // V5.10.0 remote task: the work is sent by itself (no button, no QR, no short code) → receipt, and the message
        // for the instructor (name, group, school, task, receipt) is ready to copy.
        await learner.locator('#remote-send').getByText(/nosūtīts un saglabāts serverī/).waitFor();
        const hints = [...server.items.values()].map(x => x.hint);
        assert.deepEqual(hints, ['start', 'work'], 'start notice, then the work; the server knows only the kind (for the e-mail): ' + hints);
        assert.match([...server.items.values()][0].text, /(^|#)submit=/, 'the start notice is encrypted like a submission');
        assert.equal(await learner.locator('#main .student .qr').first().isVisible(), false, 'no submission QR in remote mode');
        assert.equal(await learner.locator('#main .short-code, #main .short-give').count() && await learner.locator('#main .short-code:visible, #main .short-give:visible').count(), 0, 'no short code in remote mode');
        assert.equal(await learner.locator('#remote-send [data-remote-send]').count(), 0);
        const reply = await learner.locator('#remote-send .remote-msg textarea').inputValue();
        assert.ok(/Attālināts Dalībnieks \(Attālinātā grupa, Testa skola\)/.test(reply) && /«Attālinātā kartīte»/.test(reply) && /kvīts/.test(reply) && !reply.includes('submit='), 'participant message: ' + reply);
        assert.match(await learner.locator('#remote-send .remote-msg').textContent(), /e-klase: Testa Vadītājs/);
        // Without the server the same message carries the work link (sent by the participant, opened in Master → Iesniegumi).
        const fallback = await learner.evaluate(() => routeRemote.participantMessage({name: 'A B', title: 'T', link: 'https://example.invalid/routewrite/#submit=abc'}));
        assert.ok(fallback.includes('#submit=abc') && !/kvīts/.test(fallback));
        // For the Master short-code check below: a submission code made directly (remote mode shows none).
        const shortCode = await learner.evaluate(async () => shortCodePut(packetLink, 'submission'));
        assert.equal(server.items.size, 2);
        const again = await learner.evaluate(async () => routeInbox.put(localStorage.getItem('routemaster:routewrite:v1:inbox:' + completionView.id), packetLink));
        assert.equal(again.repeated, true); assert.equal(server.items.size, 2);
        // V5.10.1: the participant chose another instructor. In the background nobody can confirm, so the work stays on
        // the server (not acknowledged — before it was lost) and the bell asks for a decision; «Iesniegumi» asks and saves it.
        await teacher.goto(site + '#overview');
        await teacher.waitForFunction(() => (routeNotices.read().items || []).some(x => x.id.startsWith('held:') && /gaida tavu lēmumu: Attālināts Dalībnieks/.test(x.title) && /Testa Vadītājs/.test(x.detail)), null, {timeout: 20000});
        // The start notice is acknowledged at the end of the same round (after its notice is saved).
        for (let i = 0; i < 50 && server.items.size !== 1; i++) await teacher.waitForTimeout(100);
        assert.equal(server.items.size, 1, 'held work is not acknowledged');
        assert.equal(server.receipts.size, 1, 'only the start notice is acknowledged');
        // V5.11.3: the start notice reached Master: the bell says who started and when; the activity lists it.
        assert.ok((await teacher.evaluate(() => routeNotices.read().items || [])).some(x => /Sāka darbu: Attālināts Dalībnieks/.test(x.title) && /sāka \d\d:\d\d/.test(x.detail)), 'start notice in the bell');
        await teacher.goto(site + '#inbox');
        // V5.10.2: the decision is asked in the family dialog, centred (not the browser's confirm).
        const ask = teacher.locator('dialog.route-confirm[open]');
        await ask.waitFor({timeout: 40000});
        assert.match(await ask.textContent(), /Attālināts Dalībnieks izvēlējās vadītāju «Testa Vadītājs»/);
        const askBox = await ask.evaluate(el => { const r = el.getBoundingClientRect(); return Math.abs((r.left + r.right) / 2 - innerWidth / 2) < 4 && Math.abs((r.top + r.bottom) / 2 - innerHeight / 2) < 40; });
        assert.equal(askBox, true, 'decision dialog is centred');
        const disk = await require('./receive-crash.cjs').before(teacher);
        await ask.getByRole('button', {name: 'Pieņemt darbu'}).click();
        await teacher.waitForFunction(() => !(routeNotices.read().items || []).some(x => x.id.startsWith('held:')), null, {timeout: 20000});
        // Master receives it on any page, without any QR, and the bell says so.
        await teacher.goto(site + '#overview');
        await teacher.waitForFunction(() => (routeNotices.read().items || []).some(x => x.kind === 'remote' && /Jauns darbs: Attālināts Dalībnieks · \d+%/.test(x.title)), null, {timeout: 20000});
        // The work and its start notice; the guide's own hello (first visit) is counted too, and the bell says exactly how many are unread.
        await teacher.waitForFunction(() => document.querySelector('.route-bell-btn .route-bell-n')?.textContent === String((routeNotices.read().items || []).filter(x => !x.read).length));
        assert.match(String(await teacher.evaluate(() => routeNotices.read().items.filter(x => !x.read && x.id !== 'guide-hello').length)), /^[12]$/);
        await teacher.locator('.route-bell-btn').click();
        const note = teacher.locator('.route-bell-item', {hasText: 'Jauns darbs: Attālināts Dalībnieks'});
        await note.waitFor();
        // Says where it comes from (card · group · activity) and opens exactly that participant's work.
        assert.match(await note.textContent(), /Attālinātā kartīte · Attālinātā grupa · Attālinātā iesniegšana · attālināti/);
        assert.match(await note.getAttribute('href'), /routecheck\/.*view=review.*work=/);
        await Promise.all([teacher.waitForURL(/routecheck\/.*work=/), note.click()]);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'review' && subs?.[active]?.name === 'Attālināts Dalībnieks');
        assert.equal(await teacher.evaluate(() => subs[active].remote), 1, 'work received through the server is marked remote');
        for (let i = 0; i < 50 && server.items.size; i++) await teacher.waitForTimeout(100);
        assert.equal(server.items.size, 0, 'acknowledged items leave the server');
        assert.equal(server.receipts.size, 2);
        const resultCount = () => teacher.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('route-suite:v1:results:')).map(k => JSON.parse(localStorage.getItem(k)).results.length).reduce((a, b) => a + b, 0));
        assert.equal(await resultCount(), 1, 'saved in Master results');
        // The browser is killed right after the acknowledgement: the work is not on the server and not in localStorage. It comes back once, with the same question.
        await require('./receive-crash.cjs').after(teacher, site, disk);
        await teacher.goto(site + '#inbox');
        await teacher.getByRole('button', {name: 'Pieņemt darbu'}).click();
        await teacher.waitForFunction(() => Object.keys(localStorage).some(k => k.startsWith('route-suite:v1:results:') && JSON.parse(localStorage[k]).results.length === 1), null, {timeout: 20000});
        await teacher.goto(site + '#overview'); await teacher.reload(); await teacher.waitForTimeout(5000);
        assert.equal(await resultCount(), 1, 'restored after a crash, no duplicate');
        // Ending the session / renaming must not hide received results (user report V5.9.4); a grading change keeps
        // them visible with a refresh note.
        await teacher.goto(site + 'routecards/?' + new URLSearchParams({activity: lesson.ctx.activity, group: lesson.ctx.group, task: lesson.task, view: 'qr'}));
        await teacher.waitForFunction(id => typeof workspace === 'object' && workspace.activeId === id && !!publicTask, lesson.task);
        await teacher.evaluate(() => { title = 'Attālinātā kartīte (pārdēvēta)'; activeRecord().closed = Date.now(); saveWorkspace(); toolAfterSave(); });
        await teacher.goto(site + '#results');
        await teacher.locator('#main').getByText('Attālināts Dalībnieks').first().waitFor();
        await teacher.locator('#main .res-row .remote-chip', {hasText: 'Attālināti'}).first().waitFor();
        // V5.11.1: each result row has a visible «Atvērt» button (not only the name link).
        assert.match(await teacher.locator('#main .res-row .res-open-work').first().getAttribute('href'), /routecheck\/.*view=review.*work=/);
        await teacher.goto(site + '#people');
        await teacher.locator('#main').getByText('Attālināts Dalībnieks').first().waitFor();
        await teacher.locator('#main .remote-chip', {hasText: 'Attālināti'}).first().waitFor();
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
        if (await learner.locator('#remote-send [data-remote-check]').count()) await learner.locator('#remote-send [data-remote-check]').click();
        await learner.locator('#remote-send').getByText(/saņēma un saglabāja/).waitFor();
        await teacher.goto(site + '#inbox');
        // The submission short code typed in Master is resolved (and recognised as already received).
        await teacher.locator('#intake [name=code]').fill(shortCode.toLowerCase());
        await teacher.locator('#intake button[type=submit], #intake button').last().click();
        // V5.12.7: an identical copy of a saved remote work is a duplicate, not a new suspicious entry.
        await teacher.locator('#intake-status').getByText(/Jau saņemts/).waitFor();
        // V5.11.0: the receipt from the participant's message is checked in Master («Iesniegumi»), in any letter case.
        const receipt = (reply.match(/kvīts ([A-Za-z0-9_-]{8})/) || [])[1];
        assert.ok(receipt, 'receipt in the message');
        await teacher.locator('#intake [name=code]').fill(receipt.toUpperCase());
        await teacher.locator('#intake button[type=submit], #intake button').last().click();
        await teacher.locator('#intake-status').getByText(/Kvīts derīga: darbs saņemts — Attālināts Dalībnieks/).waitFor();
        await teacher.locator('#intake [name=code]').fill('zzzz9999');
        await teacher.locator('#intake button[type=submit], #intake button').last().click();
        await teacher.locator('#intake-status').getByText(/Ar šo kvīti darbs šajā RouteMaster nav saņemts/).waitFor();
        // Unknown code: clear message, not the generic error.
        await teacher.locator('#intake [name=code]').fill('ZZZZZ');
        await teacher.locator('#intake button[type=submit], #intake button').last().click();
        await teacher.locator('#intake-status').getByText(/nav atrasts vai tā derīgums beidzies/).waitFor();
        // Global search (instructor pages only): a participant's work from Master, a card's settings from RouteCards.
        await teacher.goto(site + '#overview');
        await teacher.locator('.route-find-btn').waitFor();
        await teacher.keyboard.press('Control+k');
        // V5.10.1: endings and linking words do not matter — «dati un kopijas» finds the page and its sections.
        await teacher.locator('#route-find-q').fill('dati un kopijas');
        await teacher.locator('#route-find-list a', {hasText: 'Dati un kopija'}).first().waitFor();
        // Layout: the search field on top, results below it across the full width (Master form rules broke it).
        const findBox = await teacher.evaluate(() => { const q = document.querySelector('#route-find-q').getBoundingClientRect(), l = document.querySelector('#route-find-list').getBoundingClientRect(), b = document.querySelector('.route-find-box').getBoundingClientRect(); return {below: l.top >= q.bottom - 1, wide: l.width >= b.width * 0.85}; });
        assert.deepEqual(findBox, {below: true, wide: true}, 'search layout');
        await teacher.locator('#route-find-q').fill('pazinojumi datora');
        await teacher.locator('#route-find-list a', {hasText: 'Paziņojumi datorā'}).first().waitFor();
        await teacher.locator('#route-find-q').fill('attalinats dal');
        await teacher.locator('#route-find-list a', {hasText: 'Attālināts Dalībnieks'}).first().click();
        await teacher.waitForURL(/routecheck\/.*view=review.*work=/);
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'review');
        await teacher.goto(site + 'routecards/?view=tasks');
        // The list counts the work received in RouteMaster for this group (it showed "0 darbi" before V5.9.5).
        await teacher.locator('#main').getByText(/· 1 darbi/).first().waitFor();
        await teacher.locator('.route-find-btn').waitFor();
        await teacher.locator('.route-find-btn').click();
        // The settings belong to the library card; the started session keeps its own name (renamed above).
        await teacher.locator('#route-find-q').fill('attalinata vertesana');
        await teacher.locator('#route-find-list a', {hasText: 'vērtēšana un laiks'}).first().click();
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'settings');
        assert.equal(await learner.locator('.route-find-btn').count(), 0, 'no search for participants');
        // V5.10.1 stopped work: the incident short code is made (RouteCheck ignored the button while locked) and the
        // instructor's unlock short code can be typed in.
        const stoppedCtx = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
        stoppedCtx.setDefaultTimeout(15000); await mock(stoppedCtx);
        const stopped = await stoppedCtx.newPage(); stopped.on('pageerror', e => errors.push(e.message));
        // V5.11.1: the short link pasted into the RouteWrite start field opens the task too.
        const entryCtx = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}); await mock(entryCtx);
        const entry = await entryCtx.newPage(); entry.on('pageerror', e => errors.push(e.message));
        await entry.goto(site + 'routewrite/');
        await entry.locator('#assignmentEntryValue').fill(shortUrl);
        await entry.locator('#assignmentEntry button[type=submit]').click();
        // Two navigations (to #c=CODE, then to the task link); poll until the settled page shows the task.
        let opened = '';
        for (let i = 0; i < 60 && opened !== 'Attālinātā kartīte'; i++) {
            await entry.waitForTimeout(500);
            opened = await entry.evaluate(() => /^#task=/.test(location.hash) && typeof page !== 'undefined' && page === 'student' && typeof publicTask !== 'undefined' && publicTask ? publicTask.title : '').catch(() => '');
        }
        assert.equal(opened, 'Attālinātā kartīte', 'short link in the start field opens the task');
        await entryCtx.close();
        // V5.11.0: opened through the short link …/routewrite/#c=CODE.
        // While the server answers, the boot logo is shown (never a blank page).
        server.slowGet = true;
        await stopped.goto(shortUrl, {waitUntil: 'commit'});
        await stopped.locator('#route-boot').filter({hasText: /RouteWrite/}).filter({hasText: /Atver uzdevumu/}).waitFor();
        server.slowGet = false;
        await stopped.waitForFunction(url => location.href === url && performance.getEntriesByType('navigation')[0]?.type === 'reload' && typeof appReady !== 'undefined' && typeof publicTask !== 'undefined' && publicTask?.rm === 1, lesson.url, {timeout: 20000});
        await stopped.evaluate(async () => { await appReady; for (let step = 0; step < 20 && !tutorialDone; step++) { tutorialSolve(); tutorialNext(); } name = 'Apturēts Dalībnieks'; saveDraft(true); render(); });
        await stopped.waitForFunction(() => page === 'student', null, {timeout: 30000});
        if (await stopped.getByRole('button', {name: 'Sākt darbu'}).count()) await stopped.getByRole('button', {name: 'Sākt darbu'}).click();
        await stopped.evaluate(async () => { await violation('Testa incidents', {forced: true}); render(); });
        await stopped.locator('#main [data-a=scanUnlock]').waitFor();
        // Remote: the incident goes to the instructor by itself; the QR is not needed then.
        await stopped.locator('#route-incident-sent.ok').getByText(/Incidents automātiski nosūtīts vadītājam/).waitFor();
        assert.ok([...server.items.values()].some(x => x.hint === 'incident' && /submit=/.test(x.text)), 'incident in the inbox');
        assert.equal(await stopped.locator('#main .student .qr').first().isVisible(), false, 'no incident QR when it was sent');
        await stopped.locator('#main [data-unlock-code] input[name=code]').waitFor();
        // (The incident short code itself is covered by the locked-state fix: made directly while RouteCheck blocks actions.)
        await stopped.evaluate(() => document.querySelector('#main [data-a=shortGive]')?.click());
        await stopped.waitForFunction(() => typeof shortShown !== 'undefined' && /^[A-Z2-9]{5}$/.test(shortShown?.code || ''));
        await stopped.locator('#main [data-unlock-code] input[name=code]').fill('ZZZZZ');
        await stopped.locator('#main [data-unlock-code] button').click();
        await stopped.locator('#main .unlock-code-msg').filter({hasText: /nav atrasts|derīgum/}).waitFor();
        assert.equal(await informal(stopped), '', 'stopped page in formal Latvian');
        await stoppedCtx.close();
        // Server still V2 (as right after this release): the message carries the full link and says why.
        server.v2 = true;
        await teacher.goto(site + 'routecards/?' + new URLSearchParams({activity: lesson.ctx.activity, group: lesson.ctx.group, task: lesson.task, view: 'qr'}));
        // An ended session has no message to send, so this one is opened again (it was closed above).
        await teacher.evaluate(async () => { await appReady; delete activeRecord().closed; saveWorkspace(); page = 'qr'; render(); });
        // V5.11.2: the user sees a plain note (server versions are for developer mode).
        await teacher.locator('#remote-give [data-link-note]').filter({hasText: /neizdevās izveidot/}).waitFor();
        // V5.11.2: the remote group row offers the message, not the QR or presentation, counts RouteMaster work and is marked.
        const row = await teacher.evaluate(() => { const r = activeRecord(), gp = groupPhase; groupPhase = () => 'open'; qrCollapsed = false; try { return groupRow({ ...r, cardId: r.cardId || 'x' }); } finally { groupPhase = gp; } });
        assert.match(row, /data-a="grpQrClose"[^>]*>[^<]*(<svg[\s\S]*?<\/svg>)?[^<]*Paslēpt ziņu|data-a="grpQr"[^>]*>[\s\S]*?Rādīt ziņu/, 'message instead of QR');
        assert.doesNotMatch(row, /data-a="grpPresent"/, 'no presentation for a remote group');
        assert.match(row, /remote-chip">Attālināti/);
        assert.match(row, /[1-9]\d* darbi/, 'counts the work received in RouteMaster');
        assert.match(row, /Rezultāti \([1-9]/);
        assert.equal(await teacher.locator('#groupsCard').getByText(/savs QR/).count(), 0, 'no QR wording for users');
        assert.ok((await teacher.locator('#remote-give textarea').inputValue()).includes('#task='), 'full link with a V2 server');
        server.v2 = false;
        // V5.11.2: the result for the remote participant — a message with a short link and the receipt; it opens on the
        // participant's own device (the work stays there for 30 days in remote mode).
        await teacher.locator('.route-find-btn').click();
        await teacher.locator('#route-find-q').fill('attalinats dal');
        await teacher.locator('#route-find-list a', {hasText: 'Attālināts Dalībnieks'}).first().click();
        await teacher.waitForFunction(() => typeof page === 'string' && page === 'review');
        await teacher.locator('#remote-result [data-rr-make]').click();
        const resultMsg = await teacher.locator('#remote-result textarea').inputValue();
        await shot(teacher, 'v5112-remote-result');
        assert.match(resultMsg, /ir novērtēts/);
        assert.match(resultMsg, /Kvīts: [A-Za-z0-9_-]{8}\./, 'receipt in the message');
        const resultUrl = resultMsg.match(/https?:\S+\/routewrite\/\?c=[A-Z0-9]{5}/)?.[0];
        assert.ok(resultUrl, 'short result link');
        assert.match(server.codes.get(resultUrl.slice(-5)) || '', /#result=/);
        const keep = await learner.evaluate(() => Object.keys(localStorage).filter(k => /^(routemaster:routewrite:v1:)?routecheck:completion:|^routemaster:routewrite:v1:completion:/.test(k)).map(k => JSON.parse(localStorage.getItem(k))).find(r => r.rm === 1)?.expiresAt || 0);
        assert.ok(keep > Date.now() + 29 * 864e5, 'remote work kept on the device for 30 days');
        await learner.goto(resultUrl);
        await learner.waitForFunction(() => typeof page !== 'undefined' && page === 'result' && typeof fbView !== 'undefined' && !!fbView, null, {timeout: 20000});
        // Global search finds the work by its receipt / work code (V5.11.2).
        const resultReceipt = resultMsg.match(/Kvīts: ([A-Za-z0-9_-]{8})/)[1];
        await teacher.goto(site + '#results');
        await teacher.locator('.route-find-btn').click();
        await teacher.locator('#route-find-q').fill(resultReceipt.slice(0, 6));
        await teacher.locator('#route-find-list a', {hasText: 'Attālināts Dalībnieks'}).first().waitFor();
        await teacher.keyboard.press('Escape');
        // Results: «Attālināti» filter.
        await teacher.locator('[data-res="mode"]').selectOption('remote');
        await teacher.locator('.res-row', {hasText: 'Attālināts Dalībnieks'}).first().waitFor();
        await shot(teacher, 'v5112-results-remote');
        await teacher.locator('[data-res="mode"]').selectOption('person');
        await teacher.locator('#main .filter-empty').waitFor();
        await teacher.locator('[data-res="mode"]').selectOption('');
        // V5.12.7: the incident notice opens RouteCards «Pārkāpumi» with exactly that incident highlighted.
        await teacher.waitForFunction(() => routeNotices.read().items.some(x => /^Incidents: Apturēts Dalībnieks/.test(x.title)), null, {timeout: 40000});
        const incNote = await teacher.evaluate(() => routeNotices.read().items.find(x => /^Incidents: Apturēts Dalībnieks/.test(x.title)));
        assert.match(incNote.target, /^incident:/);
        await teacher.evaluate(() => routeNotices.open());
        await teacher.locator(`.route-bell-item[data-id="${incNote.id}"]`).click();
        await teacher.waitForURL(/routecards\/.*view=incidents/);
        await teacher.locator(`.taskrow.route-focus[data-focus="${incNote.target}"]`).waitFor({timeout: 20000});
        await teacher.goto(site + '#results');
        // Incidents: tasks with incidents first, with the count; the rest folded.
        await teacher.goto(site + '#incidents');
        await teacher.locator('#main .inc-count').first().waitFor();
        await shot(teacher, 'v5112-incidents');
        const incBlocks = await teacher.evaluate(() => ({hit: document.querySelectorAll('#inc-list li').length, calm: document.querySelectorAll('#inc-calm-list li').length, open: document.querySelector('.inc-calm')?.open ?? null}));
        assert.ok(incBlocks.hit >= 1, 'the task with the stopped work is listed with incidents');
        assert.equal(await teacher.locator('#inc-list .inc-count').first().evaluate(el => /^\d+ incident/.test(el.textContent) && el.classList.contains('bad')), true);
        if (incBlocks.calm) assert.equal(incBlocks.open, false, 'tasks without incidents are folded');
        // Simulation of a remote group says so; the phone link carries the remote mode.
        await teacher.goto(site + 'routecards/?' + new URLSearchParams({activity: lesson.ctx.activity, group: lesson.ctx.group, task: lesson.task, view: 'student'}));
        await teacher.locator('.sim-mode').filter({hasText: /attālinātu/}).waitFor();
        await shot(teacher, 'v5112-sim');
        assert.ok(await teacher.locator('iframe[src*="rm=1"]').count() > 0, 'simulation iframe in remote mode');
        // V5.11.3: «Simulācija fiziskā ierīcē» — choose the phone (QR) or this device (new window); remote scenes.
        assert.equal(await teacher.evaluate(() => SCENES.sent[5].includes('automātiski')), true, 'remote scene: work arrives automatically');
        await teacher.locator('[data-a=showPhoneSimulation]').filter({hasText: 'Simulācija fiziskā ierīcē'}).click();
        await teacher.locator('#phoneSimulationQR [data-sim-pick=phone]').click();
        await teacher.locator('#phoneSimulationQR [data-sim-pane=phone]:not([hidden]) canvas').waitFor();
        const [popup] = await Promise.all([teacher.context().waitForEvent('page'), teacher.locator('#phoneSimulationQR [data-sim-pick=here]').click()]);
        await popup.waitForURL(/[?&]rm=1/, {timeout: 15000}).catch(() => {});
        assert.match(popup.url(), /[?&]rm=1/, 'the new window simulates the remote group');
        await popup.close();
        // V5.11.0 e-mail notices: the address is set on the workspace inboxes (server V3).
        await teacher.goto(site + '#settings');
        // V5.11.2 (server V4): the address is confirmed with a code from the e-mail; then RouteMaster says it is connected.
        await teacher.locator('#mail-form [name=email]').fill('vaditajs@example.invalid');
        await teacher.locator('#mail-form button[type=submit]').click();
        await teacher.locator('#mail-code-form').getByText('vaditajs@example.invalid').waitFor();
        await shot(teacher, 'v5112-mail-code');
        assert.equal(server.mail, undefined, 'not set before the code');
        await teacher.locator('#mail-code-form [name=code]').fill('111111');
        await teacher.locator('#mail-code-form button[type=submit]').click();
        await teacher.locator('#mail-status').getByText('Nepareizs kods.').waitFor();
        await teacher.locator('#mail-code-form [name=code]').fill('482913');
        await teacher.locator('#mail-code-form button[type=submit]').click();
        await teacher.locator('#mail-status').getByText(/E-pasts savienots/).waitFor();
        assert.equal(server.mail, 'vaditajs@example.invalid');
        await teacher.reload();
        await teacher.locator('#mail-status').getByText(/Savienots: vaditajs@example\.invalid/).waitFor();
        assert.equal(await teacher.locator('#mail-code-form').count(), 0);
        // V5.10.0 desktop notifications: off by default; once allowed, a new notice also becomes a system notification.
        await teacher.goto(site + '#settings');
        await teacher.locator('#desktop-state[data-state="off"]').waitFor();
        await teacherCtx.grantPermissions(['notifications']);
        await teacher.evaluate(() => { window.__shown = []; const N = window.Notification; window.Notification = class extends N { constructor(t, o) { super(t, o); window.__shown.push(t + ' | ' + (o?.body || '')); } }; Object.defineProperty(window.Notification, 'permission', {get: () => 'granted'}); window.Notification.requestPermission = async () => 'granted'; });
        await teacher.locator('#desktop-on').click();
        await teacher.locator('#desktop-state[data-state="on"]').waitFor();
        await teacher.locator('#desktop-test').click();
        await teacher.waitForFunction(() => window.__shown.some(x => /paziņojumu pārbaude/.test(x)));
        await teacher.locator('#desktop-off').click();
        await teacher.locator('#desktop-state[data-state="off"]').waitFor();
        assert.deepEqual(errors, []);
        console.log('Passed: remote submission — remote mode (channel, conditions, instructor message instead of QR/short code/presentation, auto send, participant message, «Attālināti» marks, desktop notifications), task carries inbox id, send with receipt (idempotent), Master takes/saves/acks, participant sees received; Master resolves short codes.');
    } finally { await teacherCtx.close(); await learnerCtx.close(); }
};
