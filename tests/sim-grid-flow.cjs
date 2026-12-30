'use strict';
// Simulated training grid from a card to the RouteMaster results (docs/MAP-INTEGRATION.md), in person, with synthetic data.
// An ordinary card goes first and must stay as it is; then a real 1:5 000 map as 1:25 000 and, to prove that no factor is fixed in
// the code, another pair of scales. The conversion is the real apps/map/handoff.js. Use the ordinary build, without ROUTE_MAP=1.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { grade, run } = require('./map-flow.cjs');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const example = JSON.parse(read('docs/routemap/examples/handoff-simulated.json'));
const scales = [[5000, 25000, 'Simulēts mācību režģis 1:25\u00a0000', '1 km kartē = 200 m dabā'], [20000, 50000, 'Simulēts mācību režģis 1:50\u00a0000', '1 km kartē = 400 m dabā']];

module.exports = async ({ browser, site }) => {
    const teacher = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
    teacher.setDefaultTimeout(15000);
    const page = await teacher.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const ready = () => page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return !document.querySelector('#startup:not([hidden])')?.checkVisibility?.(); });
    const note = page.locator('#simNote');
    const csv = async button => { const [file] = await Promise.all([page.waitForEvent('download'), button.click()]); return fs.readFileSync(await file.path(), 'utf8').split('\r\n'); };
    const review = async (task, first) => {
        await page.goto(site + `routecheck/?activity=${task.context.activity}&group=${task.context.group}&task=${task.id}&view=review`); await ready();
        await page.locator('[data-a=csv][data-v=summary]').waitFor();
        const files = [await csv(page.locator('[data-a=csv][data-v=summary]')), await csv(page.locator('[data-a=csv][data-v=detail]'))];
        return { files, detail: task.checked.delivery.results[0].detail };
    };
    try {
        // 1. An ordinary card: no new field in the task or the result, no mark, no column.
        await page.goto(site + 'routecards/'); await ready();
        const plain = await page.evaluate(async () => { await createTask(false, true); title = 'Parasta kartīte'; refs = sampleRefs(8).slice(0, 2); saveWorkspace(); render();
            return refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k]]))); });
        const givenPlain = await page.evaluate(() => Object.keys(given).filter(k => given[k]));
        assert.equal(await note.count(), 0);
        const ordinary = await grade({ browser, page, site, errors, ready }, 'Parasta kartīte', 'Īstā', plain, givenPlain);
        assert.ok(!('sim' in ordinary.public) && !('sim' in ordinary.checked.delivery.results[0].detail));
        const real = await review(ordinary);
        assert.equal(await note.count(), 0);
        assert.ok(!await page.evaluate(() => 'sim' in feedbackData(subs[0])));
        assert.ok(!real.files.flat().join().includes('Režģis'));

        // 2. Cards from RouteMap with a simulated grid.
        await teacher.addInitScript(code => { window.ROUTE_MAP = true; window.routeMapHandoff = new Function(code + '; return routeMapHandoff;')(); }, read('apps/map/handoff.js'));
        const done = [];
        for (const [realScale, scale, mark, unit] of scales) {
            const envelope = structuredClone(example), title = 'Simulētā 1:' + scale;
            envelope.payload.title = title;
            envelope.payload.calc.printScale = scale;
            Object.assign(envelope.payload.calc.simulation, { realScale, scale });
            await page.goto(site + 'routecards/'); await ready();
            await page.evaluate(value => sessionStorage.setItem('route-suite:v1:map-handoff:sim1', JSON.stringify(value)), { expires: Date.now() + 60000, envelope });
            await page.goto(site + 'routecards/?map=sim1'); await ready();
            const card = await page.evaluate(() => ({ title, scale: cfg.scale, link: activeRecord().mapLink.calc.simulation, notice, answers: refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k]]))), given: Object.keys(given).filter(k => given[k]) }));
            assert.deepEqual([card.title, card.scale, card.link.realScale, card.link.scale], [title, scale, realScale, scale]);
            assert.ok((await note.textContent()).includes(mark) && (await note.textContent()).includes(unit));
            // The mark stays on every page of the preparation, once; a different card scale is pointed out, also for a paper map.
            for (const view of ['settings', 'qr', 'editor']) { await page.evaluate(v => { page = v; render(); }, view); assert.equal(await note.count(), 1, view); assert.ok(!/cits mērogs/.test(await note.textContent())); }
            await page.evaluate(() => { cfg.scale = 10000; render(); });
            assert.match(await note.textContent(), /cits mērogs/);
            await page.evaluate(v => { cfg.scale = v; saveWorkspace(); render(); }, scale);

            const task = await grade({ browser, page, site, errors, ready }, title, 'Simulētā ' + scale, card.answers, card.given, {
                card: page => page.evaluate(() => { activeRecord().mapUse = { mode: 'paper' }; }),
                published: async page => {
                    assert.ok(await page.evaluate(m => presentView(sessionState()).includes(m), mark), 'the presentation has the mark');
                    // An issued task keeps its scales when the card changes later.
                    const after = await page.evaluate(() => { const r = activeRecord(), old = r.mapLink; r.mapLink = { ...old, calc: { ...old.calc, grid: 'lks92', simulation: undefined } };
                        render(); const out = [toolSimOf(r), !!document.getElementById('simNote')]; r.mapLink = old; render(); return out; });
                    assert.deepEqual(after, [{ scale, realScale }, true]);
                },
                participant: async learner => assert.deepEqual(await learner.evaluate(() => publicTask.sim), { scale, realScale })
            });
            // Point names come from any map; the only new field is `sim` with the two scales: the real place of the map does not reach the participant.
            assert.deepEqual(Object.keys(task.public).filter(k => !(k in ordinary.public)).sort(), ['pts', 'sim']);
            assert.deepEqual(task.public.sim, { scale, realScale });
            assert.ok(!/506000|312000|anchor/.test(JSON.stringify(task.public)));
            const { files, detail } = await review(task);
            assert.deepEqual(detail.sim, { scale, realScale });
            assert.deepEqual(await page.evaluate(() => feedbackData(subs[0]).sim), { scale, realScale }, 'the result for the participant says it too');
            assert.ok((await note.textContent()).includes(mark));
            await page.emulateMedia({ media: 'print' }); assert.ok(await note.isVisible(), 'the mark is printed'); await page.emulateMedia({ media: null });
            for (const lines of files) { assert.ok(lines[0].endsWith(';Režģis')); for (const line of lines.slice(1)) assert.ok(line.includes(mark) && line.includes(unit), line); }
            assert.equal(files[0][0], real.files[0][0] + ';Režģis');
            done.push({ task, mark });
        }

        // 3. RouteMaster: the simulated work and session are marked, the ordinary one is not; a mixed CSV says which is which.
        await page.goto(site + '#results'); await page.locator('#res-body').waitFor();
        const chips = await page.locator('#res-body .sim-grid-chip').allInnerTexts();
        for (const { mark } of done) assert.ok(chips.includes(mark), mark);
        const all = await csv(page.locator('#res-csv-all'));
        assert.ok(all[0].endsWith(';Režģis'));
        assert.equal(all.length, 4);
        assert.equal(all.filter(line => line.endsWith(';Īsts')).length, 1);
        for (const { mark } of done) assert.equal(all.filter(line => line.includes(mark)).length, 1);
        await page.goto(site + '#overview'); await page.locator('#start-tasks').click();
        const dialog = page.locator('.start-dialog');
        const items = dialog.locator('.start-scroll [data-search]');
        // Once, on 2026-12-30, one row was missing and nobody could say which: now the rows and what is stored are named (synthetic data).
        const stored = () => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('routemaster:routecards:v1:v4:workspace')).tasks).map(r => [r.id, r.title, !!r.published, !!r.cardId, !!r.closed])
            .concat(Object.keys(localStorage).filter(k => k.includes('assignment:')).map(k => [k, localStorage.getItem(k).slice(0, 300)])));
        if (await items.count() !== 6) assert.fail(`${await items.count()} rows, 6 expected: ` + JSON.stringify({ rows: await items.allInnerTexts(), stored: await stored() }, null, 1));
        assert.equal(await items.filter({ has: page.locator('.sim-grid-chip') }).count(), 4, 'both simulated cards and both their sessions, not the ordinary ones');
        if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '-start.png' });
        assert.deepEqual(errors, []);
        console.log('sim-grid-flow: OK');
    } finally { await teacher.close(); }
};
if (require.main === module) run(module.exports);
