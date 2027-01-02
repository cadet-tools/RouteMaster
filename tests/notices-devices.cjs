'use strict';
// Two devices of one leader, a computer and a phone, joined by Google Drive: a task prepared on one, the work received on
// the other, one notice and one result on each, and the e-mail notice. Only Google itself is imitated; the server is the
// real Code.gs (in the test environment, the deployed one).
const assert = require('node:assert/strict');
const { createServer, runAlone } = require('./remote-server.cjs');

// Google sign-in and the Drive app folder of one account, shared by both devices.
function createDrive() {
    let last = 0;
    const files = new Map(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS', 'access-control-allow-headers': '*' };
    return {
        files,
        async mock(ctx) {
            await ctx.route('https://accounts.google.com/gsi/client', route => route.fulfill({ contentType: 'application/javascript',
                body: "window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>o.callback({access_token:'test',expires_in:3600})})}}}" }));
            await ctx.route('https://www.googleapis.com/**', route => {
                const req = route.request(), url = new URL(req.url()), method = req.method(), id = url.pathname.split('/').pop();
                const json = data => route.fulfill({ headers, json: data });
                if (method === 'OPTIONS') return route.fulfill({ headers, status: 204 });
                if (id === 'userinfo') return json({ sub: 'test-id', email: 'test@example.invalid' });
                // A folder is made without contents; only the appDataFolder of this one account exists.
                if (method === 'POST' && !/multipart/.test(req.headers()['content-type'])) { const key = String(++last), meta = req.postDataJSON(); files.set(key, { id: key, ...meta, version: 1, body: Buffer.alloc(0) }); return json({ id: key }); }
                if (method === 'DELETE') { files.delete(id); return route.fulfill({ headers, status: 204 }); }
                if (method === 'POST') {
                    const part = req.postDataBuffer().toString('latin1').split('--' + req.headers()['content-type'].split('boundary=')[1]);
                    const key = String(++last), after = text => text.slice(text.indexOf('\r\n\r\n') + 4);
                    files.set(key, { id: key, ...JSON.parse(after(part[1])), version: 1, body: Buffer.from(after(part[2]).slice(0, -2), 'latin1') });
                    return json({ id: key });
                }
                if (method === 'PATCH') { const f = files.get(id); f.body = req.postDataBuffer(); f.version++; return json({ id }); }
                if (id === 'files') {
                    const start = /name contains '([^']+)'/.exec(url.searchParams.get('q'))[1], parents = /parents/.test(url.searchParams.get('fields'));
                    return json({ files: [...files.values()].filter(f => f.name.startsWith(start)).map(f => ({ id: f.id, name: f.name, version: f.version, ...(parents && { parents: f.parents }) })) });
                }
                return route.fulfill({ headers, body: files.get(id).body, contentType: 'application/octet-stream' });
            });
        }
    };
}

module.exports = async ({ browser, site }) => {
    const server = createServer(), drive = createDrive(), errors = [], contexts = [];
    const online = !/^http:\/\/(127|localhost)/.test(site) || !!process.env.TEST_PHRASE;
    const domain = 'd' + Date.now().toString(36) + '.example.invalid';
    const open = async (options, leader) => {
        const ctx = await browser.newContext({ serviceWorkers: 'block', ...options }); contexts.push(ctx);
        ctx.setDefaultTimeout(30000);
        if (leader) { await drive.mock(ctx); await ctx.addInitScript(() => { try { localStorage.setItem('route-suite:v1:mail-offer', '1'); } catch { } }); }
        await server.mock(ctx);
        const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
        return page;
    };
    const phoneSize = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
    const mails = async page => (online ? await (await page.context().request.get(new URL('/pasts.json', site).href)).json() : [...server.mails].reverse()).filter(m => m.to.endsWith('@' + domain));
    const ready = page => page.waitForFunction(() => typeof page === 'string' && !document.body.classList.contains('starting') && !document.querySelector('#startup')?.checkVisibility?.());
    const connect = async (page, first) => {
        await page.goto(site + '#settings');
        const out = text => page.locator('#drive output').filter({ hasText: text }).waitFor();
        await page.locator('#drive-connect').click(); await out('Turpini');
        await page.locator('#drive-connect').click(); await page.locator('#drive-secret').waitFor();
        if (first) await page.locator('#drive-confirm').fill('synthetic-only-password');
        await page.locator('#drive-secret').fill('synthetic-only-password');
        await page.locator('#drive-unlock').click(); await out('Sinhronizēts');
    };
    const sync = async page => {
        await page.evaluate(() => routeDrive.run('now'));
        const state = await page.evaluate(() => document.querySelector('header.top .route-cloud')?.getAttribute('aria-label') || '');
        assert.doesNotMatch(state, /Vajadzīga tava izvēle/, 'nothing to choose');
    };
    // Both devices keep synchronising by themselves; here until they hold the same.
    const settle = async (...pages) => {
        for (let i = 0; i < 15; i++) {
            for (const p of pages) await sync(p);
            const [a, b] = await Promise.all(pages.map(p => p.evaluate(() => JSON.stringify(instructorBackup.keys().sort().map(k => [k, localStorage.getItem(k)])))));
            if (a === b) return;
            await pages[0].waitForTimeout(500);
        }
        assert.fail('the devices do not reach the same state');
    };
    const work = async (url, who) => {
        const page = await open(phoneSize);
        await page.goto(url);
        await page.waitForFunction(() => typeof page !== 'undefined' && page === 'student' && !!publicTask && !!document.querySelector('#main .tutorial') && !document.body.classList.contains('starting'));
        await page.evaluate(() => { while (tutorialStep < tutorialSteps().length - 1) { tutorialSolve(); tutorialNext(); } tutorialAgree = true; tutorialCalcOpened = true; render(); });
        await page.locator('[data-a=tutorialNext]').click();
        await page.locator('dialog.route-confirm[open] button[value=yes]').click();
        await page.waitForFunction(() => tutorialDone);
        return async () => {
            await page.evaluate(who => { name = who; studentGroup = 'Grupa'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; saveDraft(true); submit(); }, who);
            await page.waitForFunction(() => subview === 'sent' && !!packetLink);
        };
    };
    const count = (page, who) => page.evaluate(who => ({ works: routeData.works().filter(w => w.name === who).length,
        notices: routeNotices.read().items.filter(x => /^received:/.test(x.id) && x.title.includes('darbs: ' + who)).length }), who);
    const arrived = (page, who) => page.waitForFunction(who => routeData.works().some(w => w.name === who) && routeNotices.read().items.some(x => x.title.includes('darbs: ' + who)), who, { timeout: 60000 });
    const one = async (page, who, where) => assert.deepEqual(await count(page, who), { works: 1, notices: 1 }, where + ': one work and one notice');

    try {
        const pc = await open({ viewport: { width: 1366, height: 900 } }, true), phone = await open(phoneSize, true);
        await pc.goto(site + '#settings');
        await pc.evaluate(() => routeSuite.write('master-profile', 'Ilze Ozola'));
        await connect(pc, true);

        // The e-mail address is confirmed with the code that the server sends.
        await pc.locator('#mail-form [name=email]').fill('vaditajs@' + domain);
        await pc.locator('#mail-form button[type=submit]').click(); await pc.locator('#mail-code-form').waitFor();
        await pc.locator('#mail-code-form [name=code]').fill((await mails(pc))[0].subject.match(/(\d{6})$/)[1]);
        await pc.locator('#mail-code-form button[type=submit]').click();
        await pc.locator('#mail-status', { hasText: 'E-pasts savienots' }).waitFor();
        assert.match((await mails(pc))[0].subject, /savienots/);

        // Prepared on the computer: a remote activity, a group and a started card.
        await pc.goto(site + 'routecards/?view=editor'); await ready(pc);
        const card = await pc.evaluate(async () => { await createTask(false, true); title = 'Divu ierīču kartīte'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 2); saveWorkspace(); return workspace.activeId; });
        await pc.goto(site + 'routecards/?view=qr&task=' + card); await ready(pc);
        await pc.locator('[data-grp-mode][value=remote]').check();
        await pc.locator('[data-grp-give-new]').click(); await pc.locator('[data-prep-approve]').click();
        await Promise.all([pc.waitForURL(/\?card=.*#activities/), pc.locator('[data-grp-give-new]').click()]);
        await pc.locator('#activity [name=name]').fill('Divas ierīces');
        await pc.locator('#activity [name=remote][value="1"]').check();
        await pc.locator('#activity [name=access]').selectOption('shared');
        await pc.locator('#activity [name=confirmPlan]').check();
        await pc.locator('#activity button[type=submit]').click(); await pc.waitForURL(/#activities\/./);
        await pc.locator('#assign [name=newGroup]').fill('Grupa D'); await pc.locator('#assign button[type=submit]').click();
        await pc.locator('.chosen-card').waitFor();
        await Promise.all([pc.waitForURL(/routecards\/.*view=qr/), pc.locator('.chosen-card a.button').click()]); await ready(pc);
        await pc.waitForFunction(() => page === 'qr' && !!activeRecord()?.routeContext && !!routeInbox.current());
        const row = pc.locator('[data-grp-row]', { hasText: 'Grupa D' });
        await row.locator('[data-route-time-form] button[type=submit]').click(); await row.locator('[data-route-time-form].ok').waitFor();
        await row.locator('[data-a=grpStart]').click(); await pc.waitForFunction(() => !!publicTask && !!assignmentLink);
        const url = (await pc.locator('#remote-give textarea').inputValue()).match(/https?:\S+/)[0];
        await pc.goto(site + '#overview'); await sync(pc);

        // The phone gets the activity and the group.
        await connect(phone, false);
        await phone.goto(site + '#activities'); await phone.locator('main').getByText('Divas ierīces').first().waitFor();
        assert.ok(await phone.evaluate(() => routeSuite.read('master').groups.some(g => g.name === 'Grupa D')));
        await phone.goto(site + '#settings');
        assert.equal(await phone.evaluate(() => routeInbox.mail()), 'vaditajs@' + domain, 'e-mail notices are on for inboxes made on the phone too');
        console.log('Activity and group prepared on the computer are on the phone: ok');

        // The computer is closed: the phone receives the work, the computer gets it by synchronisation.
        await pc.goto('about:blank');
        await phone.goto(site + '#overview');
        await (await work(url, 'Anna Telefons'))();
        await arrived(phone, 'Anna Telefons'); await one(phone, 'Anna Telefons', 'phone'); await sync(phone);
        await pc.goto(site + '#overview'); await arrived(pc, 'Anna Telefons');
        await pc.reload(); await settle(pc, phone);
        await one(pc, 'Anna Telefons', 'computer'); await one(phone, 'Anna Telefons', 'phone after synchronisation');
        console.log('Work received on the phone is on the computer, one notice on each: ok');
        const sent = (await mails(pc)).filter(m => /jauns attālināts ieraksts/.test(m.subject));
        assert.equal(sent.length, 1, 'one e-mail within ten minutes: ' + JSON.stringify(sent.map(m => m.subject)));
        assert.ok(!JSON.stringify(sent).includes('Anna'), 'no names in the e-mail');
        console.log('One e-mail notice without names or content: ok');

        // The notice opens exactly this work.
        for (const [page, where] of [[pc, 'computer'], [phone, 'phone']]) {
            await page.goto(site + '#overview'); await page.locator('.route-bell-btn').click();
            await page.locator('.route-bell-item', { hasText: 'darbs: Anna Telefons' }).click();
            await page.locator('.route-focus[data-focus^="work:"]', { hasText: 'Anna Telefons' }).waitFor();
            console.log('The notice opens its work on the ' + where + ': ok');
        }

        // Both devices are open when works arrive.
        for (const p of [pc, phone]) await p.goto(site + '#overview');
        const both = ['Berta Abas', 'Carl Abas'], submits = [];
        for (const who of both) submits.push(await work(url, who));
        await Promise.all(submits.map(submit => submit()));
        // Both ask the server in the same moment.
        await Promise.all([pc, phone].map(p => p.evaluate(() => masterIntake.remote())));
        await settle(pc, phone);
        for (const who of both) for (const [p, where] of [[pc, 'computer'], [phone, 'phone']]) { await arrived(p, who); await one(p, who, where); }
        await pc.reload(); await phone.reload(); await settle(pc, phone);
        for (const who of ['Anna Telefons', ...both]) { await one(pc, who, 'computer, reopened'); await one(phone, who, 'phone, reopened'); }
        console.log('Both devices open at once, no conflict and no repeated notices: ok');

        // Each device receives a different work before they have synchronised: nothing to choose, both works are kept.
        const apart = ['Dace Dators', 'Edgars Telefons'], later = [];
        for (const who of apart) later.push(await work(url, who));
        await pc.waitForTimeout(3000); for (const p of [pc, phone]) await p.evaluate(() => masterIntake.remote());
        await settle(pc, phone);
        const offline = (p, off) => p.context().setOffline(off);
        await offline(phone, true); await later[0](); await arrived(pc, 'Dace Dators'); await offline(pc, true);
        await offline(phone, false); await later[1](); await arrived(phone, 'Edgars Telefons'); await offline(pc, false);
        await settle(phone, pc);
        for (const who of apart) for (const [p, where] of [[pc, 'computer'], [phone, 'phone']]) { await arrived(p, who); await one(p, who, where); }
        console.log('Each device received a different work, both are on both: ok');

        // The leader's own change on one device and a new work on the other are both kept.
        const [kept, last] = [await work(url, 'Fricis Jaunais'), await work(url, 'Guna Jauna')];
        await pc.waitForTimeout(3000); for (const p of [pc, phone]) await p.evaluate(() => masterIntake.remote());
        await settle(pc, phone);
        await offline(pc, true); await pc.evaluate(() => { const m = routeSuite.read('master'); m.groups.push({ id: 'vaditaja-grupa', name: 'Vadītāja grupa' }); routeSuite.write('master', m); });
        await kept(); await arrived(phone, 'Fricis Jaunais'); await sync(phone); await offline(pc, false);
        await settle(pc, phone);
        for (const [p, where] of [[pc, 'computer'], [phone, 'phone']]) {
            await one(p, 'Fricis Jaunais', where); assert.ok(await p.evaluate(() => routeSuite.read('master').groups.some(g => g.id === 'vaditaja-grupa')), where);
        }
        for (const p of [pc, phone]) assert.equal(await p.evaluate(() => routeNotices.read().items.filter(x => /^work:/.test(x.id)).length), 0, 'no second notice for a work that already has one');
        console.log("The leader's change and a new work, both kept: ok");

        // A work deleted on one device does not come back, although the other one received a new work meanwhile.
        await offline(pc, true);
        await pc.evaluate(() => { for (const k of Object.keys(localStorage)) {
            if (k.startsWith('route-suite:v1:results:')) { const v = JSON.parse(localStorage[k]); v.results = v.results.filter(x => x.name !== 'Dace Dators'); localStorage[k] = JSON.stringify(v); }
            if (k === 'routemaster:routecheck:v1:v4:workspace') { const v = JSON.parse(localStorage[k]); for (const r of Object.values(v.tasks)) r.subs = r.subs.filter(x => x.name !== 'Dace Dators'); localStorage[k] = JSON.stringify(v); }
        } });
        await last(); await arrived(phone, 'Guna Jauna'); await sync(phone); await offline(pc, false);
        await settle(pc, phone);
        for (const [p, where] of [[pc, 'computer'], [phone, 'phone']]) { assert.equal((await count(p, 'Dace Dators')).works, 0, where); await one(p, 'Guna Jauna', where); }
        console.log('A deleted work does not come back, a new one stays: ok');
        assert.equal(drive.files.size, 2);

        // A third device with another password: refused, and the copies stay as they were. One account has one synchronisation.
        for (const p of [pc, phone]) await p.goto('about:blank');
        const third = await open(phoneSize, true), before = JSON.stringify([...drive.files.values()]);
        await third.goto(site + '#settings');
        await third.locator('#drive-connect').click(); await third.locator('#drive output').filter({ hasText: 'Turpini' }).waitFor();
        await third.locator('#drive-connect').click(); await third.locator('#drive-secret').waitFor();
        assert.equal(await third.locator('#drive-confirm').isVisible(), false, 'no new password is offered');
        await third.locator('#drive-secret').fill('another-synthetic-password'); await third.locator('#drive-unlock').click();
        await third.locator('#drive output').filter({ hasText: 'Nepareiza' }).waitFor();
        assert.equal(JSON.stringify([...drive.files.values()]), before);
        console.log('Another password is refused and overwrites nothing: ok');
        assert.deepEqual(errors, []);
    } catch (error) {
        const [pc, phone] = contexts.map(c => c.pages()[0]);
        for (const p of [pc, phone]) if (p) console.log(await p.evaluate(() => [location.href, document.querySelector('header.top .route-cloud')?.getAttribute('aria-label'), typeof routeNotices !== 'undefined' && routeNotices.read().items.map(x => x.id.slice(0, 12) + ' ' + x.title)]).catch(e => e.message));
        console.log(errors); throw error;
    } finally { for (const c of contexts) await c.close(); }
};
module.exports.createDrive = createDrive;
if (require.main === module) runAlone(module.exports);
