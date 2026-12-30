'use strict';
// The owner's question (5.19.507): is the grid and scale chosen on the map offered by the print page, and can it be changed there?
// The reader scale has to follow the map scale, and an existing page asks instead of changing or staying silently.
const assert = require('node:assert/strict'), print = (require('./routemap-engine-stub.js'), require('../apps/map/print.js'));

module.exports = async ({ browser, site }) => {
    // Every scale where a reader fits a round grid step gets it at once.
    const map = scale => ({ name: 'x', source: { kind: 'online', georef: 'georeferenced' }, view: { taskScale: scale }, grid: { type: 'lks92', stepM: 1000 }, points: [], routes: [], printProfiles: [] });
    const fits = { 1000: [50000, 20], 2000: [100000, 20], 2500: [undefined, 100], 5000: [undefined, 200], 10000: [50000, 200], 20000: [100000, 200], 25000: [undefined, 1000], 50000: [50000, 1000], 100000: [100000, 1000] };
    for (const [scale, want] of Object.entries(fits)) { const { grid } = print.profile(map(+scale), 'participant', 'a', 'b'); assert.deepEqual([grid.reader, grid.stepM], want, 'scale ' + scale); }

    for (const phone of [false, true]) {
        const ctx = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: 'dark' } : { viewport: { width: 1366, height: 900 } });
        ctx.setDefaultTimeout(9000); await ctx.route(/^https:\/\//, route => route.abort());
        const page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
        const saved = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
        const sheet = async n => { const { extent, grid } = (await saved()).printProfiles[n]; return [extent.scale, grid.reader, grid.stepM]; };
        const tab = name => page.locator('.map-tabs a', { hasText: name }).click(), note = page.locator('.map-match-note');
        const press = name => page.locator(`button[name=${name}]`).first().click();
        const drawn = text => page.waitForFunction(x => [...document.querySelectorAll('.map-sheet svg text')].some(n => n.textContent.replace(/\s/g, ' ').includes(x)), text);
        const set = async work => { await page.evaluate(work => { const s = routeMapStore.create({ storage: localStorage }), d = s.get(location.hash.slice(1).split('/')[0]); new Function('d', 'edits', work)(d, routeMapEdits); s.save(d); }, work); await page.reload(); };
        await page.goto(site + 'routemap/'); await page.getByRole('button', { name: 'Jauna karte', exact: true }).click(); await page.getByRole('button', { name: 'Izveidot', exact: true }).click(); await page.locator('.map-canvas').waitFor();
        await set('d.view = { ...d.view, taskScale: 100000 };');

        // A new page takes the task scale and the reader of the same scale; nothing is left to ask.
        await tab('Druka'); await page.getByRole('button', { name: 'Jauna dalībnieka karte' }).click(); await drawn('1:100 000');
        assert.deepEqual(await sheet(0), [100000, 100000, 1000]); assert.equal(await note.count(), 0);

        const settings = page.locator('[data-key=page]'), openSettings = async () => { if (!await settings.evaluate(n => n.open)) await settings.locator('summary').click(); };
        // The map changes later: the page asks, and one button makes it follow.
        await set('d.view = { ...d.view, taskScale: 50000 };'); await note.waitFor();
        assert.match(await note.innerText(), /1:50\s000.*1:100\s000/s);
        if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + (phone ? '-m' : '-d') + '1.png' });
        await press('page-as-map'); await note.waitFor({ state: 'detached' }); assert.deepEqual(await sheet(0), [50000, 50000, 1000]);

        // The scale is still free to change here, and the reader follows it. The task can take the page's scale.
        await openSettings(); await page.locator('[data-key=page] label', { hasText: /^Mērogs/ }).locator('select').selectOption('10000'); await note.waitFor(); assert.deepEqual(await sheet(0), [10000, 50000, 200]);
        await press('map-as-page'); await note.waitFor({ state: 'detached' }); assert.equal((await saved()).view.taskScale, 10000);
        // «Keep both» is remembered.
        await openSettings(); await page.locator('[data-key=page] label', { hasText: /^Mērogs/ }).locator('select').selectOption('25000'); await note.waitFor(); assert.deepEqual(await sheet(0), [25000, 25000, 1000]);
        await press('keep-both'); await note.waitFor({ state: 'detached' }); await page.reload(); await drawn('1:25 000'); assert.equal(await note.count(), 0);

        // The reader can be chosen by hand; if it does not fit, the page says so and offers the one that does.
        await openSettings(); await page.locator('[data-key=page] label', { hasText: /^Mērogs/ }).locator('select').selectOption('100000'); await press('keep-both');
        const section = page.locator('[data-key=shows]'); if (!await section.evaluate(n => n.open)) await section.locator('summary').click();
        await page.locator('[data-key=shows] label', { hasText: 'Noteicēja skala' }).locator('select').selectOption('25000'); await note.waitFor(); assert.match(await note.innerText(), /noteicējs šai lapai vēl neder/);
        await press('use-reader'); await note.waitFor({ state: 'detached' }); assert.deepEqual(await sheet(0), [100000, 100000, 1000]);

        // The simulated training grid of every task scale, chosen on the map: the page offers the right scale and reader.
        for (const [real, scale, reader, step] of [[5000, 100000, 100000, 50], [5000, 50000, 50000, 100], [5000, 25000, 25000, 200]]) {
            // An older page follows with one button; a page made afterwards has it from the start.
            await set(`const pair = mapEngine.simulations().find(x => x.realScale === ${real} && x.scale === ${scale}); routeMapEdits.setSimulation(d, pair, { e: 506000, n: 312000 }); const p = d.printProfiles[0]; p.extent.scale = 100000; p.grid.stepM = 5000; delete p.grid.reader; d.printProfiles.length = 1;`);
            await openSettings(); await page.getByRole('button', { name: /^Iestatīt mērogu 1:5\s?000/ }).first().click();
            await page.waitForFunction(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]).printProfiles[0].extent.scale === 5000);
            assert.equal(await page.locator('button[name=use-reader]').count(), 0);
            const made = await page.evaluate(() => { const g = routeMapPrint.profile(routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]), 'participant', 'x', 'x').grid; return [g.reader ?? 25000, g.stepM]; }); assert.deepEqual(made, [reader, step]);
            const [at, by, grid] = await sheet(0); assert.deepEqual([at, by ?? 25000, grid], [real, reader, step], 'simulated ' + scale);
        }
        // Chosen before 5.19.509, a 1:100 000 grid had 5 km squares that fit no reader.
        await set("d.grid.simulation = { ...d.grid.simulation, realScale: 5000, scale: 100000 }; d.grid.stepM = 250; d.printProfiles[0].grid = { ...d.printProfiles[0].grid, reader: 25000, stepM: 250 };");
        await note.waitFor(); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + (phone ? '-m' : '-d') + '2.png' });
        await press('use-reader'); await note.waitFor({ state: 'detached' }); assert.equal((await saved()).grid.stepM, 50); assert.deepEqual(await sheet(0), [5000, 100000, 50]);
        await drawn('1:100 000');
        assert.deepEqual(errors, []); await ctx.close();
    }
    console.log('map-reader: OK');
};
