'use strict';
// The practical trial of 23.12.2026, step by step: a card from RouteMap, a session started without an activity, the work
// entered by its one-time short code, twice. A work must never be lost between the code and the results, never be saved
// twice, and the leader sees why it waits. Incidents and correction requests go the same way.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createServer, runAlone } = require('./remote-server.cjs');
const published = JSON.parse(fs.readFileSync(path.join(__dirname, '../docs/routemap/examples/published-instructor.json'), 'utf8'));

module.exports = async ({ browser, site }) => {
    const errors = [], shots = process.env.ROUTE_SHOTS, server = createServer();
    const open = async (options = {}) => {
        const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, ...options });
        ctx.setDefaultTimeout(30000); await server.mock(ctx);
        const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
        return { ctx, page };
    };
    const shot = (page, name) => shots ? page.screenshot({ path: path.join(shots, name + '.png'), fullPage: true }) : null;
    const { ctx, page } = await open({ serviceWorkers: 'block' });
    const startLoose = async (title, group) => {
        await page.goto(site + 'routecards/?view=editor');
        await page.waitForFunction(() => typeof appReady !== 'undefined' && !document.body.classList.contains('starting'));
        return page.evaluate(async ([titleText, group, map]) => {
            await appReady; await createTask(false, true);
            title = titleText; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 2);
            if (typeof ROUTE_MAP !== 'undefined') {
                routeSuite.write('map-pub:' + map.id, map);
                activeRecord().mapLink = { projectId: map.projectId, projectRevision: map.projectRevision, routeId: map.snapshot.routes[0].id, publishedMapId: map.id };
                activeRecord().mapUse = { mode: 'digital', tools: ['compass'], controls: { zoom: true, pan: true }, show: { points: true, names: true, route: true, grid: true } };
            }
            saveWorkspace();
            await createGroupSession(workspace.activeId, group, 'Testa skola');
            await publish(true); saveWorkspace();
            return { url: assignmentLink, task: workspace.activeId, linked: !!activeRecord().routeContext };
        }, [title, group, published]);
    };
    const start = async (url, who) => {
        const l = await open({ viewport: { width: 390, height: 844 } });
        await l.page.goto(url);
        await l.page.waitForFunction(() => typeof page !== 'undefined' && page === 'student' && !!publicTask && !document.body.classList.contains('starting'));
        await l.page.evaluate(async who => {
            await appReady;
            for (let step = 0; step < 30 && !tutorialDone; step++) { tutorialSolve(); tutorialNext(); }
            tutorialDone = true; name = who; studentGroup = 'Grupa'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; subview = 'form'; saveDraft(true); render();
        }, who);
        return l;
    };
    const send = async l => { await l.page.evaluate(() => submit()); await l.page.waitForFunction(() => subview === 'sent' && !!packetLink); return l.page.evaluate(() => packetLink); };
    const code = (text, kind = 'submission') => page.evaluate(([text, kind]) => routeShortcode.provider.put(text, { kind }), [text, kind]);
    const enter = async text => {
        if (!page.url().endsWith('#inbox')) await page.goto(site + '#inbox');
        await page.locator('#intake [name=code]').fill(text); await page.locator('#intake button').click();
        await page.waitForFunction(() => !document.querySelector('#intake button').disabled && document.querySelector('#intake-status').dataset.state !== 'reading' && !!document.querySelector('#intake-status').textContent);
        return page.locator('#intake-status').innerText();
    };
    const names = () => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('route-suite:v1:results:')).flatMap(k => JSON.parse(localStorage[k]).results.map(r => r.name)).sort());
    const saved = who => page.waitForFunction(who => Object.keys(localStorage).some(k => k.startsWith('route-suite:v1:results:') && localStorage[k].includes(who)), who);
    try {
        await page.goto(site); await page.evaluate(() => localStorage.setItem('route-suite:v1:master-profile', '"Ilze Ozola"'));
        const loose = await startLoose('Maršruts mežā', 'Klase A');
        assert.equal(loose.linked, false);
        const [anna, bruno] = [await start(loose.url, 'Anna Pirmā'), await start(loose.url, 'Bruno Otrais')];
        const annaWork = await send(anna), brunoWork = await send(bruno), annaCode = await code(annaWork);

        // 1. The code twice, then another work in between, then a reload: both works stay, no technical link is shown.
        for (const text of [annaCode, annaCode.toLowerCase(), brunoWork, annaCode]) {
            assert.match(await enter(text), /Darbs ir saņemts šajā ierīcē, bet vēl nav pievienots rezultātiem.*bez RouteMaster aktivitātes/);
            assert.equal(await page.locator('#intake [name=code]').inputValue(), '', 'the long link is not put in the field');
        }
        await page.locator('#intake-kept li', { hasText: 'Anna Pirmā' }).waitFor();
        assert.equal(await page.locator('#intake-kept li').count(), 2);
        await page.goto(site + '#results'); await page.goto(site + '#inbox'); await page.reload();
        await page.locator('#intake-kept li', { hasText: 'Bruno Otrais' }).waitFor();
        assert.equal(await page.locator('#intake-kept li').count(), 2, 'both works survive leaving and reloading');
        assert.equal(await page.locator('#intake-status').innerText(), '', 'no error on every visit');
        for (const width of [360, 1366]) for (const theme of ['light', 'dark']) {
            await page.setViewportSize({ width, height: 900 }); await page.evaluate(theme => { localStorage.setItem('route-suite:v1:appearance', theme); applyTheme(); }, theme);
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no overflow at ' + width);
            await shot(page, `kept-${width}-${theme}`);
        }
        await page.evaluate(() => { localStorage.setItem('route-suite:v1:appearance', 'light'); applyTheme(); });

        // 2. One press links the session and receives everything that waited for it. The same code again: already received.
        await page.locator('#intake-kept li', { hasText: 'Anna Pirmā' }).locator('[data-intake-link]').click();
        await saved('Anna Pirmā'); await saved('Bruno Otrais');
        await page.waitForFunction(() => !document.querySelector('#intake-kept'));
        // The menu counts and the note about unlinked cards follow at once, without a reload.
        assert.deepEqual(await page.evaluate(() => ['activities', 'results'].map(x => document.querySelector(`#nav a[href="#${x}"] .count`).textContent)), ['1', '2']);
        assert.equal(await page.locator('[data-loose-note]').count(), 0);
        await shot(page, 'kept-linked');
        assert.match(await enter(annaCode), /Jau saņemts/);
        assert.match(await enter(brunoWork), /Jau saņemts/);
        assert.deepEqual(await names(), ['Anna Pirmā', 'Bruno Otrais'], 'no duplicates');
        const act = await page.evaluate(() => { const m = routeSuite.read('master'); return m.activities.map(a => [a.name, a.remote === true, a.groups.map(g => m.groups.find(x => x.id === g).name)]); });
        assert.deepEqual(act, [['Maršruts mežā', false, ['Klase A']]]);

        // 3. A session linked now takes the next work without anything by hand; the server being away is explained.
        const cilla = await start(loose.url, 'Cilla Trešā'), cillaCode = await code(await send(cilla));
        assert.match(await enter(cillaCode), /Saņemts · Darbs · Cilla Trešā/);
        assert.match(await enter('ZZZZZ'), /nav atrasts vai tā derīgums beidzies/);

        // 4. Saving fails after the code was used up (RouteCheck does not load): kept, then saved by «Mēģināt vēlreiz».
        const dace = await start(loose.url, 'Dace Ceturtā'), daceCode = await code(await send(dace));
        await page.route('**/routecheck/**', route => route.abort());
        assert.match(await enter(daceCode), /neizdevās saglabāt.*paturēts šajā ierīcē/i);
        await page.unroute('**/routecheck/**');
        await page.locator('[data-intake-retry]').click();
        await saved('Dace Ceturtā');
        await page.waitForFunction(() => !document.querySelector('#intake-kept'));
        assert.equal((await names()).filter(n => n === 'Dace Ceturtā').length, 1);

        // 5. A second session without an activity, joined to the activity that exists already. Its incident comes by short
        // code, the leader allows to go on, the participant enters the leader's code, finishes, and asks for a correction.
        const second = await startLoose('Maršruts pilsētā', 'Klase B');
        const elza = await start(second.url, 'Elza Piektā');
        await elza.page.evaluate(() => violation('Testa incidents', { forced: true }));
        await elza.page.waitForFunction(() => !!incidentLink);
        const incidentCode = await code(await elza.page.evaluate(() => incidentLink), 'incident');
        assert.match(await enter(incidentCode), /bez RouteMaster aktivitātes/);
        const row = page.locator('#intake-kept li', { hasText: 'Incidents · Elza Piektā' });
        await row.locator('select').selectOption({ label: 'Maršruts mežā' });
        await shot(page, 'kept-incident');
        await row.locator('[data-intake-link]').click();
        await page.locator('#intake-action', { hasText: 'Izskatīt incidentu' }).click();
        await page.waitForURL(/routecards\/.*view=incidents/);
        await page.waitForFunction(() => typeof page === 'string' && page === 'incidents' && incidents.length === 1);
        assert.equal(await page.evaluate(() => activeRecord().title + '|' + activeRecord().group), 'Maršruts pilsētā|Klase B', 'the right card and group');
        const allow = await code(await page.evaluate(async () => link('unlock', await signWorkPermission(incidents[0]))), 'unlock');
        await elza.page.evaluate(() => render());
        await elza.page.locator('[data-unlock-code] input[name=code]').fill(allow); await elza.page.evaluate(() => render()); // the page may be drawn anew at any moment
        await elza.page.locator('[data-unlock-code] button').click();
        await elza.page.waitForFunction(() => lockedUntil <= Date.now() && !incident);
        const elzaWork = await code(await send(elza));
        assert.match(await enter(elzaWork), /Saņemts · Darbs · Elza Piektā/);
        assert.deepEqual(await page.evaluate(() => { const m = routeSuite.read('master'); return m.activities.map(a => [a.name, a.groups.length]); }), [['Maršruts mežā', 2]]);
        assert.equal(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('route-suite:v1:incidents:')).reduce((n, k) => n + JSON.parse(localStorage[k]).count, 0)), 1);
        // The participant asks for a correction; the leader's permission goes back by short code and reopens the same work.
        const request = await elza.page.evaluate(() => { const info = (completionView || readCompletion(task().id))?.returnInfo; return info ? link('submit', info.request) : ''; });
        assert.ok(request, 'the finished work can ask for a correction');
        const requestCode = await code(request, 'permission');
        await page.goto(site + '#inbox'); await page.locator('#intake [name=code]').fill(requestCode); await page.locator('#intake button').click();
        await page.waitForURL(/routecards\/.*view=permissions/);
        await page.waitForFunction(() => typeof page === 'string' && page === 'permissions' && permissions.length === 1);
        // Leaving the page does not lose the request: it waits in «Iesniegumi», in the bell and in the overview.
        await page.goto(site + '#overview'); await page.locator('.mod-figure', { hasText: 'gaida atļauju' }).waitFor();
        assert.equal(await page.locator('.mod-figure', { hasText: 'gaida atļauju' }).locator('b').innerText(), '1');
        assert.deepEqual(await page.evaluate(() => routeNotices.read().items.filter(x => /Labošanas pieprasījums/.test(x.title)).map(x => [x.title, /klātienē$/.test(x.detail), Math.abs(Date.now() - x.at) < 600000])), [['Labošanas pieprasījums: Elza Piektā', true, true]]);
        await page.locator('.mod-figure', { hasText: 'gaida atļauju' }).click();
        await page.locator('#assignment-list h2', { hasText: 'Gaida izskatīšanu · 1' }).waitFor();
        await shot(page, 'request-waits');
        await page.locator('[data-focus^="request:"]', { hasText: 'Elza Piektā' }).waitFor();
        await page.locator('[data-request]').click();
        await page.waitForURL(/routecards\/.*view=permissions/);
        await page.waitForFunction(() => typeof page === 'string' && page === 'permissions' && permissions.length === 1);
        await page.locator('[data-a=selectPermission]').first().click(); await page.locator('[data-a=issueReturnPermission]').click();
        await page.locator('.unlock-card').waitFor(); await page.locator('.inc-bar').waitFor();
        assert.equal(await page.locator('.inc-bar').evaluate(x => getComputedStyle(x).position), 'static', 'the bar does not cover the QR');
        await shot(page, 'permission-qr');
        const grant = await code(await page.evaluate(async () => { return link('unlock', await signWorkPermission(permissions[0], await makeReceiptGrant(permissions[0]))); }), 'unlock');
        await page.goto(site + '#inbox');
        await page.locator('#assignment-list h2', { hasText: 'Gaida izskatīšanu · 0' }).waitFor();
        await elza.page.evaluate(() => { receiptReturnOpen = true; completionView = completionView || readCompletion(task().id); render(); });
        await elza.page.locator('[data-unlock-code] input[name=code]').fill(grant); await elza.page.evaluate(() => render()); // the page may be drawn anew at any moment
        await elza.page.locator('[data-unlock-code] button').click();
        await elza.page.waitForFunction(() => subview !== 'sent').catch(async e => { throw Error('not reopened: ' + await elza.page.evaluate(() => [subview, receiptReturnOpen, document.querySelector('.unlock-code-msg')?.textContent, document.querySelector('#main').innerText.slice(0, 400)].join(' | '))); });

        // 6. The developer log shows each stage, and nothing of the works themselves.
        const log = await page.evaluate(() => routeDev.read().filter(x => /^Saņemšana/.test(x.msg)));
        const text = JSON.stringify(log);
        for (const part of ['sākta — īsais kods', 'īsais kods — atrasts', 'jau nolasīts', 'aktivitāte un grupa — nav atrasta (unlinked)', 'aktivitāte un grupa — atrasta', 'saglabāts, jauns darbs', 'jau bija saņemts', 'saglabāšana — neizdevās', 'apstājās posmā «saglabāšana»', 'saglabāts, incidents', 'sasaiste ar aktivitāti — izdevās']) assert.ok(text.includes(part), part);
        for (const secret of ['Anna', 'Elza', annaCode, incidentCode, 'submit=', 'encPriv']) assert.ok(!text.includes(secret), 'not in the log: ' + secret);

        // 7. The QR image of a work goes in the same way.
        const filip = await start(loose.url, 'Filips Sestais'), filipWork = await send(filip);
        await filip.page.waitForFunction(() => !!document.querySelector('.qr canvas'));
        const png = await filip.page.evaluate(async text => { const c = document.createElement('canvas'); drawQR(text, c, 700); return c.toDataURL(); }, filipWork).catch(() => '');
        if (png) {
            await page.goto(site + '#inbox'); await page.locator('#intake [name=photo]').setInputFiles({ name: 'qr.png', mimeType: 'image/png', buffer: Buffer.from(png.split(',')[1], 'base64') }); await page.locator('#intake button').click();
            await saved('Filips Sestais');
        } else console.log('qr image not made');
        // 8. The mode chosen in RouteCards comes along with the card, and a mismatch is said aloud before anything is given out.
        const cardId = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('routemaster:routecards:v1:v4:workspace')).tasks).find(r => r.cardTemplate && r.title === 'Maršruts mežā').id);
        for (const [mode, value] of [['remote', '1'], ['person', '']]) {
            await page.goto(site + `?card=${cardId}&mode=${mode}#activities`);
            await page.locator('[data-brought-card]').waitFor();
            assert.equal(await page.locator('#activity [name=remote]:checked').inputValue(), value);
        }
        await page.goto(site + `?card=${cardId}&mode=remote#activities`);
        await page.locator('#activity-list a', { hasText: 'Atvērt' }).first().click();
        await page.locator('[data-mode-clash]', { hasText: 'attālinātu izpildi' }).waitFor();
        await shot(page, 'mode-clash');
        assert.deepEqual(errors, []);
        console.log('Passed: works kept from the short code to the results, linked once, no duplicates, incident and permission by short code, log without personal data.');
    } catch (error) { await shot(page, 'fail'); console.log(page.url(), await page.evaluate(() => [document.querySelector('#intake-status')?.innerText, document.querySelector('#main')?.innerText.slice(0, 900), routeDev.read().slice(-14).map(x => x.level + ' ' + x.msg)])); throw error; }
    finally { await ctx.close(); }
};
if (require.main === module) runAlone(module.exports);
