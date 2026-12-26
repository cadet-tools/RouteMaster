'use strict';
// Savas kartes maiņa darba laikā: tā pati lapa labākā kvalitātē, cita karte ar punktiem (saskaņojot ar tiešsaistes karti),
// cita saglabāta karte, karte bez punktiem un atsaukšana. Īstais dzinējs, zīmētas kartes, bez īstiem kartes serveriem.
const assert = require('node:assert/strict');
const path = require('node:path');
const { run } = require('./map-flow.cjs');
const shots = process.env.MAP_SHOTS;

module.exports = async ({ browser, site }) => {
    for (const [name, options] of [['dators', { viewport: { width: 1366, height: 768 } }], ['telefons', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true }]].filter(([x]) => !process.env.MAP_ONLY || x === process.env.MAP_ONLY)) {
        const context = await browser.newContext(options), page = await context.newPage(), errors = [], phone = name === 'telefons';
        context.setDefaultTimeout(12000);
        page.on('pageerror', e => errors.push(e.message));
        const look = async step => { if (shots) await page.screenshot({ path: path.join(shots, `maina-${name}-${step}.png`) }); };
        const press = label => page.getByRole('button', { name: label, exact: true }).click();
        const project = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
        const picture = async (label, w, h, color) => ({ name: label + '.png', mimeType: 'image/png', buffer: Buffer.from(await page.evaluate(([label, w, h, color]) => {
            const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
            g.fillStyle = color; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; g.font = h / 10 + 'px sans-serif'; g.fillText(label, w / 10, h / 2);
            return c.toDataURL('image/png').split(',')[1];
        }, [label, w, h, color]), 'base64') });
        const dialog = page.locator('dialog.map-dialog');
        const create = async (title, file) => {
            await page.goto(site + 'routemap/'); await press('Jauna karte');
            await dialog.locator('select').first().selectOption('file');
            await dialog.locator('input[type=file]').setInputFiles(file);
            await dialog.getByLabel('Nosaukums').fill(title); await press('Izveidot');
            await page.locator('.map-canvas img.leaflet-image-layer').waitFor();
        };
        // Kalibrēšanu un punktus ieliek projektā tieši; to vadīšanu ar roku pārbauda map-calibrate un map-under.
        const prepare = async ({ e, n, k, points }) => {
            await page.evaluate(({ e, n, k, points }) => {
                const store = routeMapStore.create({ storage: localStorage }), p = store.get(location.hash.slice(1).split('/')[0]), { widthPx: w, heightPx: h } = p.source;
                p.source = mapEngine.calibrate(p.source, [[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => ({ x, y, e: e + k * x, n: n - k * y }))).source;
                p.grid = { type: 'lks92', stepM: 1000 };
                p.points = points.map(([x, y], i) => ({ id: 'p-' + i, name: 'KP' + (i + 1), role: 'control', symbol: 'circle', legend: 'mala', code: '', notes: '', pos: { space: 'image', x, y } }));
                p.routes = points.length > 1 ? [{ id: 'r-1', name: 'M', pointIds: p.points.map(x => x.id) }] : [];
                store.save(p);
            }, { e, n, k, points });
            await page.reload(); await page.locator('.map-canvas img.leaflet-image-layer').waitFor();
        };
        const places = p => page.evaluate(p => p.points.map(x => mapEngine.placeToGrid(p, x.pos, 'lks92')), p);
        const near = (a, b, by) => { assert.equal(a.length, b.length); a.forEach((x, i) => assert.ok(Math.hypot(x.e - b[i].e, x.n - b[i].n) <= by, JSON.stringify([x, b[i]]))); };
        const change = async () => {
            if (phone) { await page.getByRole('button', { name: 'Slāņi' }).first().click(); await press('Nomainīt karti'); } else await press('Mainīt karti');
            await dialog.waitFor();
        };
        const shownWidth = () => page.locator('.map-canvas img.leaflet-image-layer').first().evaluate(async i => { await i.decode(); return i.naturalWidth; });
        try {
            // A saved, calibrated map to be taken later.
            await page.goto(site + 'routemap/');
            await create('Otra karte', await picture('Otra', 1500, 1200, '#cfe8cf'));
            await prepare({ e: 505800, n: 313200, k: 2, points: [] });
            await create('Darba karte', await picture('Pirma', 1000, 800, '#f6d9b2'));
            await prepare({ e: 506000, n: 313000, k: 2, points: [[300, 200], [600, 500]] });
            const first = await project(), real = await places(first);

            // The same sheet in a better quality.
            await change();
            await dialog.getByLabel(/^Tā pati lapa/).check();
            await dialog.locator('input[type=file]').setInputFiles(await picture('Kvadrats', 900, 900, '#fff'));
            await press('Nomainīt');
            await dialog.getByText('citas malu attiecības').waitFor();
            assert.equal((await project()).revision, first.revision, 'a wrong file changes nothing');
            await dialog.locator('input[type=file]').setInputFiles(await picture('Labaka', 2000, 1600, '#ffe7c4'));
            await dialog.locator('.map-import-view').waitFor();
            await look('logs');
            await press('Nomainīt'); await dialog.waitFor({ state: 'detached' });
            let now = await project();
            assert.deepEqual([now.source.fileName, now.source.widthPx, now.points[0].id, now.points[0].pos.x, now.routes.length], ['Labaka.png', 2000, 'p-0', 600, 1]);
            near(await places(now), real, .1);
            await page.waitForFunction(() => document.querySelectorAll('.vce-point-icon').length === 2);
            assert.equal(await shownWidth(), 2000);

            // One step back returns the previous picture with its points.
            await press('Atsaukt');
            await page.waitForFunction(() => document.querySelector('.map-canvas img.leaflet-image-layer')?.naturalWidth === 1000);
            assert.deepEqual((await project()).points.map(x => x.pos), first.points.map(x => x.pos));

            // Another saved map that is already calibrated: the points keep their real places.
            await change();
            await dialog.locator('select').first().selectOption('map');
            await press('Nomainīt'); await dialog.waitFor({ state: 'detached' });
            now = await project();
            assert.equal(now.source.fileName, 'Otra.png');
            near(await places(now), real, .1);
            assert.ok(now.points[0].pos.x !== first.points[0].pos.x);
            await look('cita-karte');

            // A new file of another area: matched first; closing the window changes nothing.
            await change();
            await dialog.locator('input[type=file]').setInputFiles(await picture('Jauna', 1400, 1100, '#dde6ff'));
            await dialog.getByLabel(/^Cita karte/).check();
            await press('Nomainīt');
            const matcher = page.locator('[data-part="done"]');
            await matcher.waitFor();
            await page.waitForTimeout(500);
            await look('saskanosana');
            const reach = await page.locator('[data-part="done"]').evaluate(n => { const b = n.getBoundingClientRect(), top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return n === top || n.contains(top); });
            assert.ok(reach, 'the matching window is on top');
            await page.locator('[data-part="cancel"]').click();
            await dialog.getByText('vēl nav saskaņota').waitFor();
            assert.equal((await project()).source.fileName, 'Otra.png');
            // The same file matched to the end: points from a file stand for the clicks that map-calibrate checks.
            const spots = await page.evaluate(() => [[0, 0], [1400, 0], [0, 1100], [1400, 1100]].map(([x, y]) => ({ px: x, py: y, ...mapEngine.geo.fromPlane({ e: 505600 + 2 * x, n: 313400 - 2 * y }, 'lks92') })));
            await press('Nomainīt'); await matcher.waitFor();
            await page.locator('[data-part="file"]').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ v: 1, width: 1400, height: 1100, pairs: spots })) });
            await page.waitForFunction(() => document.querySelectorAll('.vcm-list li').length === 4);
            await matcher.click();
            await dialog.waitFor({ state: 'detached' });
            now = await project();
            assert.deepEqual([now.source.fileName, now.source.georef, now.view.under.on], ['Jauna.png', 'calibrated', true]);
            near(await places(now), real, 1);
            await page.locator('.vce-under img.leaflet-tile').first().waitFor({ state: 'attached' });
            await look('saskanota');

            // Without points any map will do, and the calibration is offered at once.
            await create('Tuksa', await picture('Tuksa', 800, 600, '#eee'));
            await prepare({ e: 506000, n: 313000, k: 2, points: [] });
            await change();
            await dialog.locator('input[type=file]').setInputFiles(await picture('Cita', 700, 900, '#fdd'));
            await press('Nomainīt'); await dialog.waitFor({ state: 'detached' });
            await page.getByRole('button', { name: 'Pa vienai kartei', exact: true }).waitFor();
            now = await project();
            assert.deepEqual([now.source.fileName, now.source.georef, now.grid], ['Cita.png', 'none', { type: 'none' }]);
            await look('tuksa');
            assert.deepEqual(errors, []);
        } catch (e) { await look('kluda'); throw e; } finally { await context.close(); }
    }
    console.log('map-replace: OK');
};
if (require.main === module) run(module.exports);
