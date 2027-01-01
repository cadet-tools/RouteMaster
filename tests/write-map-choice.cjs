'use strict';
// RouteCards: the instructor's choice of a paper or a digital map (apps/tools/map-choice.js), then the published task in RouteWrite.
// node tests/write-map-choice.cjs <build with ROUTE_MAP=1 and an engine>   Synthetic data only.
const assert = require('node:assert/strict');
const { BASE, serve, ready, finishTutorial, fillPerson, launch } = require('./write-map-lib.cjs');
const example = require('../docs/routemap/examples/published-instructor.json');

async function main(dir) {
    const browser = await launch();
    try {
        const { context } = await serve(browser, dir, { viewport: { width: 1280, height: 900 } }), errors = [];
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(BASE + 'routecards/'); await ready(page);
        const published = structuredClone(example);
        published.snapshot.source.layerId = published.snapshot.layers[0].id = 'topo50';
        published.snapshot.points[1].code = 'ZQX71';
        const settings = () => page.evaluate(() => { page = 'settings'; render(); });
        const use = () => page.evaluate(() => activeRecord().mapUse), at = name => page.locator(`[data-map-use="${name}"]`);

        // An ordinary card: the page offers the choice, says why a digital map is not possible, and writes nothing into the card.
        await page.evaluate(async () => { await createTask(false, true); title = 'Meža aplis'; refs = sampleRefs(8).slice(0, 5); saveWorkspace(); });
        await settings();
        assert.ok(await at('mode:paper').isChecked() && await at('mode:digital').isDisabled());
        assert.match(await page.locator('#mapChoice').innerText(), /RouteMap/);
        assert.equal(await use(), undefined);

        // The card of a published map.
        await page.evaluate(map => {
            routeSuite.write('map-pub:' + map.id, map);
            activeRecord().mapLink = { projectId: map.projectId, projectRevision: map.projectRevision, routeId: 'rt-1', publishedMapId: map.id, calc: { grid: 'lks92', digits: 8 } };
            saveWorkspace();
        }, published);
        await settings();
        // Nothing is chosen for the leader: not on the card, not in the summary, not on the start page.
        const none = () => page.locator('[data-map-use^="mode:"]:checked, [data-map-kind]:checked').count();
        assert.equal(await none(), 0);
        assert.match(await page.locator('#gradingApprove dl').innerText(), /nav izvēlēta/);
        await page.evaluate(() => { toolConfirmGrading(); page = 'qr'; render(); });
        assert.deepEqual([await none(), await page.locator('[data-map-kind]').count()], [0, 2]);
        assert.match(await page.evaluate(() => publish(true).then(() => 'published', e => e.message)), /izvēlies dalībnieka kartes veidu/);
        // Groups made earlier wait for the card's choice; one group may be changed without touching the other.
        const groups = await page.evaluate(() => { const ids = ['A0', 'B0'].map(n => addGroupSession(workspace.activeId, n, '', { prep: 3, limit: 30 }).id); render(); return ids; });
        assert.equal(await page.locator('[data-grp-row] [data-map-kind]').count(), 4);
        await settings(); await at('mode:paper').check();
        const kinds = () => page.evaluate(ids => ids.map(id => toolMapKind(workspace.tasks[id])), groups);
        assert.deepEqual(await kinds(), ['paper', 'paper']);
        await page.evaluate(() => { page = 'qr'; render(); });
        await page.locator(`[data-map-kind="${groups[1]}"][value=digital]`).check();
        assert.deepEqual([await kinds(), (await use()).mode], [['paper', 'digital'], 'paper']);
        // The grid hidden from the participant in RouteMap: the coordinate scale is not left without it unnoticed.
        await page.evaluate(([map, id]) => {
            map.snapshot.participantView.grid = false; routeSuite.write('map-pub:' + map.id, map);
            workspace.tasks[id].mapUse = { mode: 'paper' }; render();
        }, [published, groups[1]]);
        await page.locator(`[data-map-kind="${groups[1]}"][value=digital]`).check();
        assert.match(await page.locator('[data-map-grid-note]').innerText(), /dalībniekam tas ir paslēpts/);
        await page.locator('[data-map-grid-on]').click();
        assert.equal(await page.locator('[data-map-grid-note]').count(), 0);
        assert.equal(await page.evaluate(id => workspace.tasks[id].mapUse.show.grid, groups[1]), true);
        await page.evaluate(ids => {
            for (const id of ids) delete workspace.tasks[id];
            delete activeRecord().mapUse; saveWorkspace();
        }, groups);
        await settings();
        await at('mode:digital').check();
        assert.ok(!await at('show:grid').isChecked());
        await page.locator('#mapChoice [data-map-grid-on]').click();
        assert.ok(await at('show:grid').isChecked() && !await page.locator('[data-map-grid-note]').count());
        assert.deepEqual([(await use()).mode, (await use()).tools.length, await at('controls:zoom').isChecked()], ['digital', 4, true]);
        await at('tools:protractor').uncheck();
        await at('controls:layers').check();
        await at('show:route').check();
        assert.match(await page.locator('#mapChoice').innerText(), /punktu secību/);
        // Hiding the points hides the line too: it would show their places.
        await at('show:points').uncheck();
        assert.deepEqual([(await use()).show.route, await at('show:route').isDisabled()], [false, true]);
        await page.evaluate(() => { activeRecord().mapUse.show.route = true; render(); });
        assert.match(await page.locator('#mapChoice').innerText(), /slēpto punktu vietas/);
        await at('show:route').uncheck();
        await at('show:points').check();
        // Scale, grid step and instruments that do not fit together are named; the grading is not changed by itself.
        const notes = () => page.locator('#mapChoice').innerText();
        const scaleTo = value => page.evaluate(v => { const e = document.getElementById('scaleSel'); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, value);
        await scaleTo('10000');
        await page.waitForFunction(() => /1 : 25 000/.test(document.getElementById('mapChoice').innerText));
        assert.equal(await page.evaluate(() => +cfg.scale), 10000);
        await scaleTo('25000');
        await page.waitForFunction(() => !/1 : 25 000/.test(document.getElementById('mapChoice').innerText));
        assert.ok(!/kilometra kvadrātam/.test(await notes()));
        const step = m => page.evaluate(([id, stepM]) => { const map = routeSuite.read('map-pub:' + id); map.snapshot.grid.stepM = stepM; routeSuite.write('map-pub:' + id, map); render(); }, [published.id, m]);
        await step(2000); assert.match(await notes(), /kilometra kvadrātam/);
        await at('show:grid').uncheck(); assert.match(await notes(), /koordinātu noteicējs neder/);
        await at('show:grid').check(); assert.ok(!/koordinātu noteicējs neder/.test(await notes()));
        await step(500); assert.ok(!/kilometra kvadrātam/.test(await notes()));
        // The coordinate reader: automatic writes nothing, the other three ways are the leader's choice and go into the task as a copy.
        const rule = () => page.evaluate(() => JSON.parse(JSON.stringify(toolReaderRule(activeRecord().mapUse)))), scales = () => page.locator('[data-map-use="reader:scale"]');
        assert.deepEqual([(await use()).reader, await rule()], [undefined, {}]);
        await page.locator('#mapReader summary').click();
        await at('reader:mode').selectOption('fixed');
        assert.deepEqual([await rule(), await scales().count()], [{ r: { m: 'fixed', a: [25000] } }, 3]);
        await scales().nth(1).check();
        assert.deepEqual(await rule(), { r: { m: 'fixed', a: [50000] } });
        await at('reader:mode').selectOption('manual');
        await at('reader:change').uncheck(); await at('reader:help').check();
        assert.deepEqual(await rule(), { r: { m: 'manual', x: 0, w: 1 } });
        await page.evaluate(() => routeSuite.write('map-setups', { v: 1, readers: [{ id: 'mine', name: 'Mans', scale: 40000, rangeM: 1000, divisionM: 50 }], presets: [] }));
        await at('reader:mode').selectOption('list');
        await at('reader:add').fill('1:250 000'); await at('reader:add').press('Enter');
        await page.waitForFunction(() => activeRecord().mapUse.reader.allowed.includes(250000));
        await scales().nth(0).uncheck();
        await page.locator('#mapReader label', { hasText: 'Mans' }).locator('input').check();
        assert.deepEqual((await rule()).r.a.map(v => v.id || v).sort(), [100000, 250000, 50000, 'mine']);
        // A typed scale leaves the list when it is taken off, so the list grows shorter.
        for (const ticked = page.locator('[data-map-use="reader:scale"]:checked'); await ticked.count();) await ticked.first().click();
        assert.match(await page.evaluate(() => { try { toolReaderRule(activeRecord().mapUse); return ''; } catch (e) { return e.message; } }), /vismaz vienu/);
        await scales().nth(0).check(); await scales().nth(1).check();
        // What is at the top of the map: free unless the leader sets it.
        assert.equal((await use()).north, undefined);
        await at('north:rule').selectOption('geographic');
        assert.equal((await use()).north, 'geographic');
        await at('north:rule').selectOption('');
        assert.equal('north' in await use(), false);
        await at('north:rule').selectOption('geographic');
        // Back to paper and again to digital: the settings are still there.
        await at('mode:paper').check();
        assert.equal(await at('tools:compass').count(), 0);
        await at('mode:digital').check();
        assert.deepEqual((await use()).tools, ['compass', 'coordinateScale', 'ruler']);
        await page.reload(); await ready(page); await settings();
        assert.ok(await at('mode:digital').isChecked() && !await at('tools:protractor').isChecked() && await at('controls:layers').isChecked());
        for (const [name, width] of [['computer', 1280], ['phone', 390]]) {
            await page.setViewportSize({ width, height: 900 });
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sticks out: ' + name);
            if (process.env.SHOTS) { await page.locator('#mapChoice').scrollIntoViewIfNeeded(); await page.locator('#mapChoice').screenshot({ path: process.env.SHOTS + '/choice-' + name + '.png' }); }
        }
        await page.setViewportSize({ width: 1280, height: 900 });

        // A group session takes the choice over from the card. Publishing takes exactly the instructor's choice; afterwards it is fixed.
        const task = await page.evaluate(async () => { await createGroupSession(workspace.activeId, 'Grupa A', ''); await publish(true); return { link: link('task', await packObj(publicTask)), mp: publicTask.mp, text: JSON.stringify(publicTask), refs }; });
        assert.deepEqual([task.mp.t, task.mp.c.layers, task.mp.m.routes], [['compass', 'coordinateScale', 'ruler'], true, []]);
        assert.deepEqual(task.mp.r, { m: 'list', a: [25000, 50000], x: 0, w: 1 });
        assert.equal(task.mp.n, 'geographic');
        await settings();
        assert.ok(await at('mode:paper').isDisabled(), 'fixed after publishing');

        // Nothing in the task gives an answer away.
        for (const leg of task.refs) for (const key of ['from', 'to', 'mark']) if (String(leg[key] || '').length > 4) assert.ok(!task.text.includes(leg[key]), key);
        assert.ok(!/ZQX71|"lat"|"lng"|projectId|publishedMapId/.test(task.text));

        // RouteWrite opens it with the same permissions.
        const learner = await serve(browser, dir, { viewport: { width: 1366, height: 768 } }), work = await learner.context.newPage();
        work.on('pageerror', e => errors.push(e.message));
        await work.goto(BASE + 'routewrite/' + task.link.slice(task.link.indexOf('#'))); await ready(work);
        await finishTutorial(work); await fillPerson(work);
        await work.locator('#rwm-canvas :visible').first().waitFor();
        assert.equal(await work.locator('#rwm-layer').count(), 1);
        // The grid turned on by the leader is there, and the coordinate scale opens on it.
        assert.deepEqual([task.mp.m.online.grid.type, await work.locator('[data-rwm="grid"]').getAttribute('aria-pressed')], ['lks92', 'true']);
        // The stand-in engine of the CI build has no instruments.
        if (await work.evaluate(() => mapEngine.version === 'stub')) console.log('coordinate scale: skipped, the stand-in engine has no instruments');
        else {
            // The leader's orientation is shown, and the participant cannot change it.
            await work.locator('.vce-north-button.is-fixed').click();
            assert.deepEqual([await work.locator('.vce-north').getAttribute('data-north'), await work.locator('.vce-north-menu [data-north="grid"]').isDisabled()], ['geographic', true]);
            await work.keyboard.press('Escape');
            if (await work.locator('#rwm-reader').count()) await work.locator('#rwm-reader').selectOption({ index: 1 });
            await work.locator('[data-rwm="tool:coordinateScale"]').click();
            await work.locator('#rwm-methods [data-rwm^="method:"]').first().click();
            await work.locator('[data-rwm="tool:coordinateScale"][aria-pressed=true]').waitFor();
        }
        if (process.env.SHOTS) await work.screenshot({ path: process.env.SHOTS + '/scale.png' });
        assert.deepEqual(errors, []);
        console.log('write-map-choice: OK');
    } finally { await browser.close(); }
}
main(process.argv[2]).catch(error => { console.error(error); process.exit(1); });
