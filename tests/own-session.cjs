'use strict';
// Aprobācija 27A, A9. A card made inside an activity group («Jauna kartīte», or a map sent from RouteMap for the group) is
// published and opened again: from RouteMaster, from the RouteCards library and after a reload it must be the same session,
// with its own mode, map, time and — for remote work — the message and the link. Also for sessions published before the fix.
// The site has to be built with ROUTE_MAP=1 (tests/routemap-engine-stub.js is enough); the server is Code.gs in memory.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createServer, runAlone } = require('./remote-server.cjs');
const map = JSON.parse(fs.readFileSync(path.join(__dirname, '../docs/routemap/examples/published-instructor.json'), 'utf8'));

module.exports = async ({ browser, site }) => {
    const errors = [], shots = process.env.ROUTE_SHOTS, only = process.env.ROUTE_MODES;
    for (const [mode, kind] of [['person', 'paper'], ['person', 'digital'], ['shared', 'paper'], ['shared', 'digital'], ['codes', 'paper'], ['codes', 'digital']]) {
        const name = mode + '-' + kind, remote = mode !== 'person', server = createServer();
        if (only && !only.split(',').includes(name)) continue;
        const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
        ctx.setDefaultTimeout(20000); await server.mock(ctx);
        const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
        const shot = part => shots ? page.screenshot({ path: path.join(shots, name + '-' + part + '.png') }) : null;
        const ready = async () => { await page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return !document.body.classList.contains('starting') && !document.querySelector('#startup')?.checkVisibility?.(); }); };
        const go = async url => { await page.goto('about:blank'); await page.goto(url); };
        try {
            await go(site + '#activities');
            await page.evaluate(([remote, mode]) => {
                routeSuite.write('master-profile', 'Ilze Ozola');
                routeSuite.write('master', { ...routeSuite.read('master'), people: [], final: {}, groups: [{ id: 'g1', name: 'TEST 27A' }, { id: 'g2', name: 'TEST 27B' }],
                    activities: [{ id: 'a1', name: 'APROBĀCIJA 27A', groups: ['g1', 'g2'], tool: 'RouteCards', finalApproval: true, created: Date.now(), ...(remote ? { remote: true, access: mode, seats: 2, feedback: 'end' } : {}) }] });
            }, [remote, mode]);
            // The card of the group, as «Jauna kartīte» and the handover from RouteMap make it.
            await go(site + 'routecards/?activity=a1&group=g1&new=1'); await ready();
            const id = await page.evaluate(map => {
                title = 'APROBĀCIJA 27A MAP'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 5);
                routeSuite.write('map-pub:' + map.id, map);
                activeRecord().mapLink = { projectId: map.projectId, projectRevision: map.projectRevision, routeId: map.snapshot.routes[0].id, publishedMapId: map.id };
                saveWorkspace(); toolConfirmGrading(); return workspace.activeId;
            }, map);
            const card = [...id].reverse().join('');
            const inGroup = async group => { await go(site + '#activities/a1/' + group); await page.locator('#give-card').waitFor(); };
            const fromMaster = async () => { await inGroup('g1'); await page.locator('[data-sess-list=grp] .open-task').click(); await page.waitForURL(/view=qr/); await ready(); };
            const row = page.locator(`[data-grp-row="${id}"]`);
            await fromMaster();
            await row.locator(`[data-map-kind][value=${kind}]`).check();
            await row.locator('[name=limit]').fill('20');
            await row.locator('[data-route-time-form] button').click(); await row.locator('[data-route-time-form].ok').waitFor();
            if (remote) await page.waitForFunction(() => !!routeInbox.current());
            await row.locator('[data-a=grpStart]').click();
            await page.waitForFunction(remote => !!publicTask && !!assignmentLink && (remote || !!publicTask.start), remote);
            // The common start is written a moment before the link is packed again; the QR is shown only after that.
            await page.waitForFunction(async () => assignmentLink === link('task', await packObj(publicTask)));

            // Everything that must stay the same however the session is opened.
            const state = () => page.evaluate(() => ({ active: workspace.activeId, publication: publicTask?.id, link: assignmentLink, limit: publicTask?.limit, start: publicTask?.start, remote: publicTask?.rm, access: publicTask?.am,
                map: activeRecord().mapUse?.mode, digital: !!publicTask?.mp, codes: activeRecord().accessCodes?.list, context: activeRecord().routeContext, works: Object.values(workspace.tasks).filter(r => !r.cardTemplate && r.published).length }));
            const first = await state();
            assert.deepEqual([first.active, first.limit, first.remote, first.access, first.map, first.digital, first.works], [id, 20, remote ? 1 : undefined, remote ? mode : undefined, kind, kind === 'digital', 1]);
            assert.equal(!!first.start, !remote, 'only a group in person has a common start');
            let given = '';
            const panel = async where => {
                await page.waitForFunction(id => workspace.activeId === id && !!assignmentLink, id);
                assert.deepEqual(await state(), first, `${name}, ${where}: the same session`);
                assert.equal(await page.getByText('Sākt laiku un rādīt QR').count(), 0, `${name}, ${where}: no in-person start screen`);
                await page.locator(`[data-grp-kind="${remote ? 'remote' : 'person'}"] [data-grp-row="${id}"]`).waitFor();
                if (!remote) { await page.locator('.grp-qr canvas:visible').first().waitFor(); assert.equal(await page.locator('#remote-give').count(), 0); return; }
                await page.locator('#remote-give [data-access-confirmed]').waitFor();
                assert.equal(await page.locator('.grp-qr canvas:visible').count(), 0);
                const text = await page.locator('#remote-give textarea').inputValue();
                if (mode === 'codes') { assert.equal(await page.locator('.remote-codes li').count(), 2); await page.locator('[data-codes-all]').click(); }
                else { await page.locator('[data-remote-link]').click(); assert.match(text, /routewrite\/\?c=/); await page.locator('[data-remote-copy]').click(); await page.waitForTimeout(100); assert.equal(await page.evaluate(() => navigator.clipboard.readText()), text); await page.locator('[data-remote-link]').click(); }
                await page.waitForTimeout(100);
                const copied = await page.evaluate(() => navigator.clipboard.readText());
                assert.equal(copied.match(/https?:\S+/g).length, mode === 'codes' ? 2 : 1);
                if (mode === 'codes') { const codes = s => [...s.matchAll(/k=(\w+)/g)].map(x => x[1]); if (given) assert.deepEqual(codes(copied), codes(given), 'the same individual links'); }
                given = copied;
            };
            await panel('after the start'); await shot('1-started');
            await page.reload(); await ready(); await panel('after a reload');
            await fromMaster(); await panel('from RouteMaster');
            assert.match(await page.evaluate(() => document.querySelector('#groupsCard').innerText), /TEST 27A/);

            // The state the person has: published by 5.16.409, where the session had no library card of its own, and opened again.
            await page.evaluate(() => { const r = activeRecord(); delete workspace.tasks[r.cardId]; delete r.cardId; saveWorkspace(); });
            await fromMaster(); await panel('an earlier published session'); await shot('2-earlier');
            if (remote) { // The person may also have pressed the wrong button; the common start is taken off, the publication stays.
                await page.evaluate(() => { const r = activeRecord(); delete workspace.tasks[r.cardId]; delete r.cardId; publicTask.start = Date.now() - 36e5; publicTask.end = Date.now() - 24e5; saveWorkspace(); });
                await fromMaster(); await panel('an earlier session with a common start');
            }
            // A mistake in the correct answers or points can still be corrected after publishing, as before the library card was added.
            const corrected = await page.evaluate(async () => {
                const back = page; page = 'editor'; render();
                const el = document.querySelector('[data-ref="0"][data-k="distance"]'), old = refs[0].distance, fixed = String(+old + 5), locked = el.readOnly || !!el.closest('fieldset[disabled]');
                const put = v => { const x = document.querySelector('[data-ref="0"][data-k="distance"]'); x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); };
                put(fixed); const now = refs[0].distance; put(old);
                page = 'settings'; render(); const points = !document.querySelector('[data-points=angle]').closest('fieldset[disabled]'), limit = document.querySelector('#limit').readOnly;
                page = back; render(); return { locked, ok: now === fixed && refs[0].distance === old, points, limit };
            });
            assert.deepEqual(corrected, { locked: false, ok: true, points: true, limit: true });
            const cards = await page.evaluate(() => Object.values(workspace.tasks).filter(r => r.mapLink).map(r => [r.id, !!r.cardTemplate, r.cardId || '']).sort());
            assert.deepEqual(cards, [[card, true, ''], [id, false, card]].sort(), 'one library card and its session');

            // From the library, without an activity in the address: the group is listed under the card and opens the same session.
            await go(site + 'routecards/?view=tasks'); await ready();
            await page.locator('.task-family', { hasText: 'APROBĀCIJA 27A MAP' }).locator('.session-list h3', { hasText: 'TEST 27A' }).waitFor(); await shot('3-library');
            await page.evaluate(async id => { await activate(id); page = 'qr'; render(); }, card);
            await row.locator('[data-a=grpQr]').click(); await panel('from the library'); await shot('4-from-library');

            // The next group gets its own session of the same card; giving the card again to the first one opens the first session.
            await inGroup('g2');
            await page.locator('#give-card select').selectOption(card); await page.locator('#give-card button[type=submit]').click();
            await page.locator('.chosen-card a.button').click(); await page.waitForURL(/view=qr/); await ready();
            const second = await page.evaluate(() => ({ id: workspace.activeId, card: activeRecord().cardId, group: activeRecord().group, published: !!publicTask }));
            assert.deepEqual([second.card, second.group, second.published, second.id !== id], [card, 'TEST 27B', false, true]);
            assert.equal(await page.locator('[data-grp-row]').count(), 2, 'both groups are listed');
            await go(site + `routecards/?activity=a1&group=g1&card=${card}&view=qr`); await ready(); await panel('the card given again');
            assert.equal(await page.evaluate(() => Object.values(workspace.tasks).filter(r => r.cardId).length), 2, 'no extra session');
            await inGroup('g1'); assert.equal(await page.locator('[data-sess-list=grp] .dash-row').count(), 1);
            console.log(name + ': ok');
        } catch (e) { await shot('fail'); throw e; } finally { await ctx.close(); }
    }
    assert.deepEqual(errors, []);
    console.log('own-session: OK');
};
if (require.main === module) runAlone(module.exports);
