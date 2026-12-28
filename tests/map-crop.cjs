'use strict';
// An own map with empty edges: the studio finds the edges, crops what everyone sees (studio, print, participant) and keeps the file and
// the points. The crop box and the grid box are two separate settings. Real engine, a drawn map, no map servers.
const assert = require('node:assert/strict');
const { run } = require('./map-flow.cjs');
const W = 1300, H = 900, MAP = { x: 325, y: 150, w: 700, h: 500 };

module.exports = async ({ browser, site }) => {
    for (const phone of [false, true]) {
        const context = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: 'dark' } : { viewport: { width: 1366, height: 768 } }), page = await context.newPage(), errors = [];
        context.setDefaultTimeout(12000);
        page.on('pageerror', e => errors.push(e.message));
        const press = name => page.getByRole('button', { name, exact: true }).click(), project = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
        const image = page.locator('.map-canvas img.leaflet-image-layer').first(), clip = () => image.evaluate(x => x.style.clipPath), dialog = page.locator('.fit-dialog');
        try {
            await page.goto(site + 'routemap/');
            const picture = Buffer.from(await page.evaluate(([W, H, M]) => {
                const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
                g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#f6b26b'; g.fillRect(M.x, M.y, M.w, M.h);
                return c.toDataURL('image/png').split(',')[1];
            }, [W, H, MAP]), 'base64');
            await press('Jauna karte');
            await page.getByRole('dialog').locator('select').first().selectOption('file');
            await page.getByRole('dialog').locator('input[type=file]').setInputFiles({ name: 'lapa.png', mimeType: 'image/png', buffer: picture });
            await press('Izveidot');
            await image.waitFor();
            await page.evaluate(([W, H, M]) => {
                const store = routeMapStore.create({ storage: localStorage }), p = store.get(location.hash.slice(1).split('/')[0]);
                p.source = mapEngine.setGridArea(mapEngine.calibrate(p.source, [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => ({ x, y, e: 506000 + x * 3, n: 312000 - y * 3 }))).source, { x: 100, y: 50, w: 1100, h: 800 });
                p.grid = { type: 'lks92', stepM: 200, simulation: { realScale: 5000, scale: 25000, anchor: { e: 506000, n: 311000 }, as: { e: 10000, n: 20000 } } };
                p.points = [[.1, .1], [.9, .2], [.8, .9]].map(([x, y], i) => ({ id: 'pt-' + i, name: ['S', 'KP1', 'F'][i], role: ['start', 'control', 'finish'][i], symbol: i ? 'circle' : 'triangle', legend: '', code: '', notes: '', pos: { space: 'image', x: M.x + x * M.w, y: M.y + y * M.h } }));
                p.routes = [{ id: 'rt-1', name: 'M', pointIds: p.points.map(x => x.id) }]; p.v = 4; store.save(p);
            }, [W, H, MAP]);
            await page.reload(); await image.waitFor();
            const start = await project(), wide = (await image.boundingBox()).width;

            // Print explains and offers to crop; the box opens on the map, already around the coloured part.
            await page.evaluate(() => { location.hash += '/print'; });
            await page.getByRole('button', { name: 'Jauna dalībnieka karte' }).click();
            await dialog.waitFor(); await dialog.locator('.fit-crop.is-found').waitFor();
            // Each option is a slide show: the diagram first, the arrows switch to the leader's own map and back.
            const card = dialog.locator('[data-variant=fitted]');
            const seen = async () => [await card.locator('.fit-diagram').isVisible(), await card.locator('.fit-real').isVisible()];
            assert.deepEqual(await seen(), [true, false]);
            await card.getByRole('button', { name: 'Nākamais attēls' }).click(); assert.deepEqual(await seen(), [false, true]);
            await card.getByRole('button', { name: 'Iepriekšējais attēls' }).click(); assert.deepEqual(await seen(), [true, false]);
            await card.getByRole('button', { name: 'Tava karte' }).click(); assert.deepEqual(await seen(), [false, true]);
            await dialog.locator('[name=fit-crop]').click();
            await page.locator('.vce-frame-handle.is-crop').first().waitFor();
            await page.getByText('Kaste ir ap karti').waitFor();
            assert.equal(await clip(), '', 'while cropping the whole sheet is visible');
            await press('Apgriezt');

            // The options are shown again with the cropped map; it no longer has empty edges.
            await dialog.waitFor(); await page.waitForTimeout(600); assert.equal(await dialog.locator('.fit-crop.is-found').count(), 0);
            await card.getByRole('button', { name: 'Izvēlēties šo' }).click();
            const chosen = await project(); assert.ok(chosen.printProfiles[0].extent.scale < 12000, 'the cropped map is larger on the page: ' + chosen.printProfiles[0].extent.scale);

            // Back in print; the crop is around the map, the grid area and the points have not changed.
            await page.locator('.map-sheet svg').waitFor();
            const cut = await project(), { mapCrop, gridArea } = cut.source.calibration;
            for (const k of ['x', 'y', 'w', 'h']) assert.ok(Math.abs(mapCrop[k] - MAP[k]) <= 8, JSON.stringify(mapCrop));
            assert.deepEqual([gridArea, cut.points], [start.source.calibration.gridArea, start.points]);
            await page.locator('.map-sheet svg image').first().waitFor({ state: 'attached' });
            assert.match(await page.locator('.map-sheet svg image').first().evaluate(x => x.style.clipPath), /^inset/);
            // The cropped map is larger on the page than the whole sheet was.
            const scale = source => page.evaluate(source => { const d = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]); if (source) d.source = source; const v = mapEngine.visibleMapOf(d.source); return v.w; }, source);
            assert.ok(await scale() < await scale(start.source));

            // The participant's data keeps the crop.
            assert.deepEqual(await page.evaluate(() => { const d = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]); const { data } = routeMapParticipant.from({ schema: 'map.published', v: d.v, id: 'mv-1', snapshot: d }, { show: { points: true, names: true, route: true, grid: true } }); return mapEngine.mapCropOf(routeMapParticipant.toProject(data).source); }), mapCrop);

            // On the map: cropped and closer. A point may not be left outside; the whole map comes back.
            await page.evaluate(() => { location.hash = location.hash.split('/')[0]; });
            await image.waitFor(); await page.waitForFunction(() => /^inset/.test(document.querySelector('.map-canvas img.leaflet-image-layer').style.clipPath));
            if (!phone) assert.ok((await image.boundingBox()).width > wide, 'the cropped map fills the view');
            // The same tool is in the map tools, in the layers window and in the look.
            await page.getByRole('button', { name: 'Slāņi' }).first().click(); assert.ok(await page.locator('[name=crop-map]').isVisible());
            await page.evaluate(() => { location.hash += '/style'; }); await page.locator('[name=crop-style]').waitFor({ state: 'attached' }); await page.locator('[name=crop-style]').evaluate(x => x.click());
            await page.locator('.vce-frame-handle.is-crop').first().waitFor(); await press('Atcelt'); await page.locator('.vce-frame-handle').first().waitFor({ state: 'detached' });
            await page.evaluate(() => { location.hash = location.hash.split('/')[0]; }); await image.waitFor();
            await page.locator('.tool-crop').click();
            await page.locator('.vce-frame-handle.is-crop').first().waitFor();
            const from = await page.getByRole('button', { name: 'Kreisā mala', exact: true }).boundingBox();
            await page.mouse.move(from.x + 18, from.y + 18); await page.mouse.down(); await page.mouse.move(from.x + 110, from.y + 18, { steps: 5 }); await page.mouse.up();
            await press('Apgriezt'); await page.getByText('Ārpus kastes būtu punkti: S').waitFor();
            await press('Rādīt visu karti'); await press('Apgriezt');
            const whole = await project();
            assert.deepEqual([whole.source.calibration.mapCrop, whole.source.calibration.gridArea, whole.points], [undefined, start.source.calibration.gridArea, start.points]);
            assert.equal(await clip(), '');
            assert.deepEqual(errors, []);
        } finally { await context.close(); }
    }
    console.log('map-crop: OK');
};
if (require.main === module) run(module.exports);
