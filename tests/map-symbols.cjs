'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { run } = require('./map-flow.cjs');

// Symbols in RouteMap Studio with the real engine (built as for tests/map-to-grade.cjs): search, placing, a curved arrow,
// an area, text, layers, legend, IOF control descriptions, print choices, undo and what the published version keeps.
const shots = process.env.MAP_SHOTS;

module.exports = async ({ browser, site }) => {
    for (const [name, options] of [['dators', { viewport: { width: 1366, height: 768 }, colorScheme: 'light' }], ['telefons', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true }]].filter(([name]) => !process.env.MAP_ONLY || process.env.MAP_ONLY === name)) {
        const context = await browser.newContext(options), errors = [], phone = name === 'telefons';
        context.setDefaultTimeout(12000);
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        const look = async step => {
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' ' + step + ': horizontal overflow');
            if (shots) await page.screenshot({ path: path.join(shots, `symbols-${name}-${step}.png`) });
        };
        const project = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
        const save = work => page.evaluate(`(() => { const store = routeMapStore.create({ storage: localStorage }), d = store.get(location.hash.slice(1).split('/')[0]); (${work})(d); store.save(d); })()`);
        const tab = async text => { await page.locator('.map-tabs a', { hasText: text }).click(); await page.locator('.map-tabs a[aria-current=page]', { hasText: text }).waitFor(); };
        const panel = page.locator('.mark-panel'), hint = page.locator('.studio-hint'), chosen = page.locator('.mark-chosen').first();
        const showPanel = async () => { if (!await panel.isVisible()) await page.locator('.tool-panel').click(); await panel.waitFor(); };
        const part = async text => { await showPanel(); await page.locator('.studio-panel .seg button', { hasText: text }).click(); };
        const canvas = page.locator('.map-canvas'), click = async (x, y) => { const b = await canvas.boundingBox(); await page.mouse.click(b.x + b.width * x, b.y + b.height * y); await page.waitForTimeout(420); };
        const find = async text => { await part('Pievienot'); await panel.locator('[name=mark-search]').fill(text); };
        const done = async () => { assert.doesNotMatch(await hint.innerText(), /false|undefined|null/); await hint.getByRole('button', { name: 'Pabeigt', exact: true }).click(); };
        try {
            await page.goto(site + 'routemap/');
            await page.getByRole('button', { name: 'Jauna karte', exact: true }).click();
            await page.getByRole('dialog').getByLabel('Nosaukums').fill('Apzīmējumu karte');
            await page.getByRole('button', { name: 'Izveidot', exact: true }).click();
            await page.locator('.map-canvas.leaflet-container').waitFor();
            assert.equal((await project()).v, 1, 'a map without symbols keeps its old version');
            await tab('Apzīmējumi');
            await showPanel();
            await look('biblioteka');

            // A symbol from the library: found by name without diacritics, placed twice, size stays the standard one.
            await find('baznica');
            await look('meklesana');
            await panel.locator('[data-symbol^="lgia-topo50"]').first().click();
            await click(.35, .35); await click(.45, .3);
            await done();
            let p = await project();
            assert.equal(p.v, 9);
            assert.deepEqual([p.overlay.items.length, p.overlay.layers.length, p.overlay.items[0].set, p.overlay.items[0].sizeMm], [2, 1, 'lgia-topo50', null]);

            // A curved arrow, drawn point by point; its shape, width and colour can be changed afterwards.
            await part('Pievienot');
            await panel.locator('[name=mark-arrow]').click();
            await click(.3, .55); await click(.45, .45); await click(.62, .55);
            await look('bulta');
            await done();
            await chosen.waitFor();
            await chosen.locator('[name=mark-head]').selectOption('wide');
            await chosen.locator('[name=mark-widthMm]').fill('2');
            await chosen.locator('[name=mark-widthMm]').press('Tab');
            await chosen.locator('.look-swatch').nth(1).click();
            let arrow = (await project()).overlay.items.at(-1);
            assert.deepEqual([arrow.type, arrow.points.length, arrow.head, arrow.widthMm, arrow.color, arrow.curved], ['line', 3, 'wide', 2, '#c62828', true]);
            await look('bulta-izveleta');

            // An area and text; a NATO symbol with the chosen identity.
            await part('Pievienot');
            await panel.locator('[name=mark-area]').click();
            await click(.55, .25); await click(.7, .25); await click(.7, .38);
            await done();
            await part('Pievienot');
            await panel.locator('[name=mark-text]').fill('Pulcēšanās vieta');
            await panel.getByRole('button', { name: 'Likt tekstu' }).click();
            await click(.5, .65);
            await done();
            await part('Pievienot');
            await panel.locator('[name=mark-search]').fill('');
            await panel.locator('[name=mark-set]').selectOption('app6d');
            await panel.locator('[name=mark-identity]').selectOption('6');
            await look('nato');
            await panel.locator('[data-symbol^="app6d"]').first().click();
            await click(.3, .7);
            await done();
            p = await project();
            assert.deepEqual(p.overlay.items.map(x => x.type), ['symbol', 'symbol', 'line', 'area', 'text', 'symbol']);
            assert.equal(p.overlay.items[5].code[3], '6');

            // Layers: a new one takes the next object; the participant flag is off until the instructor turns it on.
            await part('Slāņi');
            await panel.locator('[name=mark-new-layer]').click();
            await find('');
            await panel.locator('[name=mark-set]').selectOption('lgia-topo50');
            await panel.locator('[data-symbol]').first().click();
            await click(.6, .6);
            await done();
            await part('Slāņi');
            await panel.locator('[data-layer-flag=participant]').nth(1).check();
            p = await project();
            assert.deepEqual(p.overlay.layers.map(x => x.participant), [false, true]);
            assert.equal(p.overlay.items.at(-1).layerId, p.overlay.layers[1].id);
            await look('slani');
            // Undo steps back through the same history as everything else.
            await page.locator('.tool-undo').click();
            assert.deepEqual((await project()).overlay.layers.map(x => x.participant), [false, false]);
            await showPanel();
            await panel.locator('[data-layer-flag=participant]').nth(1).check();

            // The legend builds itself: one entry for two equal symbols, renamed and hidden entries are kept.
            await part('Leģenda');
            assert.ok(await panel.locator('.mark-legend li').count() >= 4);
            assert.match(await panel.locator('.mark-legend').textContent(), /×2/);
            await panel.locator('.mark-legend input[type=text]').first().fill('Mūsu baznīca');
            await panel.locator('.mark-legend input[type=text]').first().press('Tab');
            await panel.locator('.mark-legend input[type=checkbox]').last().uncheck();
            p = await project();
            assert.deepEqual([Object.values(p.overlay.legend.names), p.overlay.legend.hidden.length], [['Mūsu baznīca'], 1]);
            await look('legenda');

            // IOF control descriptions follow the route; removing a control removes its description.
            await save(d => { const at = i => ({ space: 'wgs84', lat: 56.95 + i * .004, lng: 24.1 + i % 2 * .006 }), point = (id, role, i) => ({ id, name: { start: 'Starts', finish: 'Finišs' }[role] || 'KP' + i, role, symbol: 'auto', legend: '', code: role === 'control' ? String(30 + i) : '', notes: '', pos: at(i) });
                d.points = [point('s', 'start', 0), point('a', 'control', 1), point('b', 'control', 2), point('f', 'finish', 3)]; d.routes = [{ id: 'r', name: 'Distance A', pointIds: ['s', 'a', 'b', 'f'] }];
                // The objects were drawn on a map of the whole country; bring them to the printed area.
                d.overlay.items.forEach((x, i) => { const near = k => ({ space: 'wgs84', lat: 56.9515 + i * .0015 + k % 2 * .001, lng: 24.098 + k * .003 }); if (x.at) x.at = near(i % 3); else x.points = x.points.map((_, k) => near(k)); }); });
            await page.reload();
            await page.locator('.map-canvas.leaflet-container').waitFor();
            await part('Apraksti');
            await panel.locator('[data-cell="KP1:D"]').click();
            await panel.locator('.desc-picker').waitFor();
            await panel.locator('.desc-grid button').nth(3).click();
            await panel.locator('[data-cell="KP1:F"]').click();
            await panel.locator('[name=desc-size]').fill('1,5');
            await panel.locator('[name=desc-size]').press('Tab');
            await panel.locator('[data-cell="KP2:G"]').click();
            await look('apraksti');
            await panel.locator('.desc-grid button').first().click();
            p = await project();
            assert.equal(p.overlay.descriptions.rows.a.size, '1,5');
            assert.ok(p.overlay.descriptions.rows.a.D && p.overlay.descriptions.rows.b.G);

            // Print: symbols by layer, the legend and the sheet only where the instructor puts them.
            await tab('Druka');
            await page.locator('.map-print-side, .map-print').first().waitFor();
            const own = page.getByRole('button', { name: 'Jauna vadītāja karte' });
            if (!(await project()).printProfiles.length) await own.click();
            await page.waitForFunction(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]).printProfiles.length > 0);
            const marks = page.locator('.map-section[data-key=marks]');
            if (!await marks.isVisible()) await page.locator('.map-print-panel, .tool-panel').first().click().catch(() => {});
            await marks.locator('summary').click();
            await marks.getByLabel('Leģenda').selectOption('top-left');
            await marks.getByLabel('Kontrolpunktu apraksti').selectOption('top-right');
            await page.waitForTimeout(2500);
            await look('druka');
            p = await project();
            assert.deepEqual([p.printProfiles[0].legendAt, p.printProfiles[0].sheetAt], ['top-left', 'top-right']);
            const planned = await page.evaluate(() => { const d = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]), run = work => { const c = JSON.parse(JSON.stringify(d)); work(c.printProfiles[0]); const { view, ...rest } = c; return JSON.stringify(mapEngine.planPrint({ ...rest, view: null }, c.printProfiles[0].id, routeMapPrint.optionsFor(mapEngine, c, c.printProfiles[0].id)).plan.items.filter(x => x.kind === 'marks').map(x => [x.role, x.marks.length])); };
                return [run(() => {}), run(x => { x.symbols = false; x.legendAt = x.sheetAt = 'none'; }), run(x => { x.audience = 'participant'; x.legendAt = x.sheetAt = 'none'; })]; });
            assert.notEqual(planned[0], '[]');
            assert.equal(planned[1], '[]', 'switched off: nothing on the page');
            assert.ok(planned[2] !== '[]' && planned[2].length < planned[0].length, 'the participant page has only the allowed layer');

            // Points: removing a control also removes its description row; the map still opens.
            await tab('Karte');
            await save(d => { routeMapEdits.removePoint(d, 'a'); });
            assert.deepEqual(Object.keys((await project()).overlay.descriptions.rows), ['b']);
            assert.deepEqual(errors, [], name + ': page errors');
            console.log('PASS symbols: ' + name);
        } catch (e) { if (shots) await page.screenshot({ path: path.join(shots, `symbols-${name}-kluda.png`) }); console.error(errors); throw e; }
        finally { await context.close(); }
    }
};
if (require.main === module) run(module.exports).catch(e => { console.error(e); process.exit(1); });
