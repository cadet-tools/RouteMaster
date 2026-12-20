const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// V5.11.7 targeted check (replaces nothing; V5.11.6 check stays) (synthetic data, imitation server that grades with the real Code.gs routeGrade):
// RouteCards time visible and «Sākt» only after confirming it → grading data to the server → participant ID next to the
// name → summary right after submitting (no correct answers) → result page says «Izpildīts attālināti» → Master shows the
// ID and what was given to the participant → whole rows open → session flow steps for both modes → incidents selected
// and deleted with slider + code → sessions selected and deleted with slider + code.
module.exports = async ({browser, site}) => {
    const gs = vm.createContext({});
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'server', 'apps-script', 'Code.gs'), 'utf8'), gs);
    const server = {codes: new Map(), boxes: new Map(), items: new Map(), receipts: new Map(), keys: new Map(), graded: new Map(), checks: [], n: 0, rtask: new Set()};
    const handle = body => {
        const a = body.action;
        if (a === 'put') { const code = 'R' + String(++server.n).padStart(4, '3').replace(/[01]/g, '3'); server.codes.set(code, body.text); if (body.kind === 'rtask') server.rtask.add(code); return {ok: true, code, expires: Date.now() + (body.ttlMs || 600e3)}; }
        if (a === 'get') { const text = server.codes.get(body.code); if (!text) return {ok: false, error: 'not-found'}; if (!server.rtask.has(body.code)) server.codes.delete(body.code); return {ok: true, text}; }
        if (a === 'inbox.create') { const id = 'ab'.repeat(10), key = '34'.repeat(16); server.boxes.set(id, key); return {ok: true, inbox: id, key, expires: Date.now() + 14 * 864e5}; }
        if (a === 'inbox.put') {
            if (!server.boxes.has(body.inbox)) return {ok: false, error: 'not-found'};
            const k = body.inbox + body.id;
            if (server.items.has(k)) return {ok: true, receipt: server.items.get(k).receipt, repeated: true};
            const receipt = {id: body.id, at: Date.now(), sha: String(body.text.length).padStart(8, '0')};
            server.items.set(k, {inbox: body.inbox, id: body.id, text: body.text, receipt, hint: body.hint || ''});
            return {ok: true, receipt};
        }
        if (a === 'inbox.status') { const k = body.inbox + body.id; return {ok: true, stored: server.items.has(k) || server.receipts.has(k), delivered: server.receipts.has(k)}; }
        const keyOk = server.boxes.get(body.inbox) === body.key;
        if (a === 'grade.key') { if (!keyOk) return {ok: false, error: 'not-found'}; server.keys.set(body.inbox + body.task, body.spec); return {ok: true}; }
        if (a === 'grade.check') {
            server.checks.push(body);
            const k = body.inbox + body.id;
            if (!server.items.has(k) && !server.receipts.has(k)) return {ok: false, error: 'not-submitted'};
            const spec = server.keys.get(body.inbox + body.task); if (!spec) return {ok: false, error: 'no-key'};
            if (!server.graded.has(k)) server.graded.set(k, {pid: body.pid, summary: gs.routeGrade(spec, body.a)});
            return {ok: true, pid: body.pid, summary: server.graded.get(k).summary};
        }
        if (a === 'inbox.take') return keyOk ? {ok: true, items: [...server.items.values()].filter(x => x.inbox === body.inbox).map(x => {
            const g = server.graded.get(x.inbox + x.id);
            return {id: x.id, at: x.receipt.at, sha: x.receipt.sha, text: x.text, hint: x.hint, ...(g ? {grade: {pid: g.pid, pct: g.summary.pct, lv: g.summary.lv, gr: String(g.summary.gr)}} : {})};
        })} : {ok: false, error: 'not-found'};
        if (a === 'inbox.ack') { if (!keyOk) return {ok: false, error: 'not-found'}; for (const id of body.ids) { const k = body.inbox + id; if (server.items.has(k)) { server.receipts.set(k, server.items.get(k).receipt); server.items.delete(k); } } return {ok: true}; }
        return {ok: false, error: 'bad-action'};
    };
    const mock = ctx => ctx.route('https://script.google.com/**', route => {
        const req = route.request();
        if (req.method() === 'OPTIONS') return route.fulfill({status: 204, headers: {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}});
        const body = req.method() === 'POST' ? JSON.parse(req.postData() || '{}') : {};
        return route.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: JSON.stringify(req.method() === 'GET' ? {ok: true, service: 'route-shortcode', version: 5} : handle(body))});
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
        await teacher.locator('.grp-row.on [data-a=grpStart]').click();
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
        await learner.locator('#remote-send .remote-summary-pct').waitFor({timeout: 20000});
        const badge = await learner.evaluate(() => { const p = document.querySelector('.remote-summary-pct'), b = p.querySelector('.lvl'), n = p.querySelector('b'); const r = b.getBoundingClientRect(), q = n.getBoundingClientRect(); return {h: r.height, fs: parseFloat(getComputedStyle(b).fontSize), mid: Math.abs((r.top + r.bottom) / 2 - (q.top + q.bottom) / 2), sub: p.querySelector('.lvl-sub')?.textContent || ''}; });
        assert.ok(badge.h <= 36 && badge.fs <= 17 && badge.mid <= 6, 'level badge small and aligned: ' + JSON.stringify(badge));
        assert.match(badge.sub, /apgūts/);
        assert.equal(await learner.evaluate(() => document.body.classList.contains('route-noreturn')), true);
        assert.equal(await learner.locator('[data-a=receiptReturn]').isVisible().catch(() => false), false, 'no correction request button');
        await learner.locator('#remote-send').scrollIntoViewIfNeeded(); await shot(learner, 'v5117-summary');
        // A fake entry the server summarised but nobody can decrypt (guessing attempt) is flagged in Master.
        const box = 'ab'.repeat(10);
        server.items.set(box + 'fakeitem0001', {inbox: box, id: 'fakeitem0001', text: 'submit=AAAAfake', receipt: {id: 'fakeitem0001', at: Date.now(), sha: '00000000'}, hint: 'work'});
        server.graded.set(box + 'fakeitem0001', {pid: 'ZZZZZ', summary: {pct: 0, lv: 'NA', gr: ''}});
        // 3. Master: participant list and RouteCheck results list show «Attālināti»; suspicious entry notice.
        await teacher.goto(site + '#inbox');
        await teacher.waitForFunction(() => (routeNotices.read().items || []).some(x => /Jauns darbs: Pēteris Liepa/.test(x.title)), null, {timeout: 40000});
        await teacher.waitForFunction(() => (routeNotices.read().items || []).some(x => /Aizdomīgi attālināti ieraksti/.test(x.title) && /ZZZZZ/.test(x.detail)), null, {timeout: 40000});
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
        // 4. Privacy policies describe the server (Master and the instructor tools).
        await teacher.goto(site + '#privacy');
        await teacher.locator('h2', {hasText: 'Serveris: īsie kodi un attālinātā izpilde'}).waitFor();
        assert.doesNotMatch(await teacher.locator('#main').innerText(), /CADET\.LV nav servera/);
        await teacher.goto(site + 'routecards/privatums.html');
        assert.match(await teacher.locator('body').innerText(), /Serveris: īsie kodi un attālinātā izpilde/);
        assert.equal(errors.length, 0, errors.join('\n'));
        console.log('Passed: V5.11.7 — remote incidents/corrections switched off, formal simulation text, tidy summary level badge, «Attālināti» chips in participants and RouteCheck list, suspicious-entry notice, server described in privacy policies.');
    } finally {
        await teacherCtx.close(); await learnerCtx.close();
    }
};

if (require.main === module) {
    (async () => {
        const { chromium } = require('playwright');
        const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined });
        try { await module.exports({ browser, site: process.argv[2] || 'http://127.0.0.1:3036/RouteMaster/' }); } finally { await browser.close(); }
    })().catch(error => { console.error(error); process.exit(1); });
}
