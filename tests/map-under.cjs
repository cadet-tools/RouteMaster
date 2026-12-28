'use strict';
// Kalibrēta sava karte: tiešsaistes karte zem tās, savas kartes redzamība, un īsto koordinātu izslēgšana, ja kartē jau ir iedrukāts
// mācību režģis. Īstais dzinējs (būve kā tests/map-calibrate.cjs), zīmēta karte ar zināmu vietu, bez īstiem kartes serveriem.
const assert = require('node:assert/strict');
const path = require('node:path');
const { run } = require('./map-flow.cjs');
const shots = process.env.MAP_SHOTS;
// 1 pikselis ir 1 m; iedrukātās līnijas ir ik pēc 200 m, ar numuriem 24–30 un 44–40, kā 1:5 000 kartē, ko lieto kā 1:25 000.
const REAL = { e: 509800, n: 312700 }, W = 1300, H = 900, FIRST = { x: 100, y: 100 };
const plane = (x, y) => ({ e: REAL.e + x, n: REAL.n - y });

module.exports = async ({ browser, site }) => {
    for (const [name, options] of [['dators', { viewport: { width: 1366, height: 768 } }], ['telefons', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true }]].filter(([x]) => !process.env.MAP_ONLY || x === process.env.MAP_ONLY)) {
        const context = await browser.newContext(options), page = await context.newPage(), errors = [], phone = name === 'telefons';
        context.setDefaultTimeout(12000);
        page.on('pageerror', e => errors.push(e.message));
        const press = label => page.getByRole('button', { name: label, exact: true }).click();
        const look = async step => { if (shots) await page.screenshot({ path: path.join(shots, `zem-kartes-${name}-${step}.png`) }); };
        const project = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
        const at = async (x, y) => { const b = await page.locator('.map-canvas img.leaflet-image-layer').first().boundingBox(); return [b.x + x / W * b.width, b.y + y / H * b.height]; };
        const tap = async (x, y) => { const spot = await at(x, y); await (phone ? page.touchscreen.tap(...spot) : page.mouse.click(...spot)); };
        const pop = page.locator('.studio-pop'), hint = page.locator('.studio-hint'), under = page.locator('.vce-under');
        const closePop = async () => { if (await pop.isVisible()) await pop.getByRole('button', { name: 'Aizvērt' }).click(); };
        const strength = () => page.evaluate(() => +document.querySelector('.leaflet-vcePicture-pane').style.opacity);
        try {
            await page.goto(site + 'routemap/');
            const picture = Buffer.from(await page.evaluate(([W, H, F]) => {
                const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
                g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#f6b26b'; g.fillRect(F.x, F.y, 1100, 700);
                g.font = 'bold 26px sans-serif'; g.fillStyle = '#000'; g.lineWidth = 2;
                for (let i = 0; i < 6; i++) { const x = F.x + i * 200; g.strokeRect(x, F.y, 0, 700); g.fillText(24 + i, x - 14, F.y - 12); }
                for (let i = 0; i < 4; i++) { const y = F.y + i * 200; g.strokeRect(F.x, y, 1100, 0); g.fillText(44 - i, F.x - 40, y + 9); }
                return c.toDataURL('image/png').split(',')[1];
            }, [W, H, FIRST]), 'base64');
            await press('Jauna karte');
            const dialog = page.getByRole('dialog');
            await dialog.locator('select').first().selectOption('file');
            await dialog.locator('input[type=file]').setInputFiles({ name: 'mazs-merogs.png', mimeType: 'image/png', buffer: picture });
            await dialog.getByLabel('Nosaukums').fill('Iedrukāts režģis');
            await press('Izveidot');
            await page.locator('.map-canvas img.leaflet-image-layer').waitFor();
            // Before the calibration the layers window says when the online map will be there.
            await page.getByRole('button', { name: 'Slāņi' }).first().click();
            await pop.getByText('pēc kalibrēšanas').waitFor();
            assert.equal(await pop.getByLabel('Rādīt tiešsaistes karti').count(), 0);
            await closePop();
            // Four corners with coordinates, as the instructor types them.
            await press('Ar koordinātām');
            for (const [i, [x, y]] of [[60, 60], [1240, 60], [60, 840], [1240, 840]].entries()) {
                if (phone && i) await page.getByRole('button', { name: 'Paslēpt paneli' }).click().catch(() => { });
                if (phone && !i) await page.getByRole('button', { name: 'Paslēpt paneli' }).click();
                if (phone) await page.waitForTimeout(500);
                await tap(x, y);
                if (phone) await page.getByRole('button', { name: 'Panelis' }).click();
                const spot = (await page.locator('.map-tie tr').count()) && await page.getByLabel(`${i + 1}. X`).isVisible();
                assert.ok(spot, 'the row of the point is there');
                const p = plane(x, y);
                await page.getByLabel(`${i + 1}. X`).fill(String(p.e)); await page.getByLabel(`${i + 1}. Y`).fill(String(p.n));
            }
            await press('Saglabāt kalibrēšanu');
            // The online map is on at once, with the visibility of the own map next to it.
            await under.locator('img.leaflet-tile').first().waitFor({ state: 'attached' });
            await pop.getByText('Savas kartes redzamība').waitFor();
            await look('pec-kalibresanas');
            await pop.locator('input[name=under-opacity]').fill('0.4');
            assert.equal(await strength(), .4);
            await page.waitForTimeout(300);
            await look('caurspidiga');
            await pop.getByLabel('OSM DE').check();
            assert.deepEqual((await project()).view.under, { on: true, opacity: .4, layerId: 'osm-de' });
            // The content of the project is untouched, and the choice is there after a reload.
            await page.reload();
            await under.locator('img.leaflet-tile').first().waitFor({ state: 'attached' });
            assert.equal(await strength(), .4);
            await page.getByRole('button', { name: 'Slāņi' }).click();
            await pop.getByLabel('Rādīt tiešsaistes karti').uncheck();
            assert.deepEqual([await under.count(), await strength()], [0, 1]);
            await pop.getByLabel('Rādīt tiešsaistes karti').check();
            await pop.locator('input[name=under-opacity]').fill('1');

            // The grid lines are over the picture, not only the numbers; the style view gives the grid and the point colours before any point.
            await closePop();
            const own = page.url();
            await page.goto(own.replace(/(#[^/]*).*$/, '$1/style'));
            const panel = page.locator('.studio-panel');
            await panel.getByText('Karte un režģis').waitFor();
            await panel.getByText('Simbola izmērs').waitFor();
            assert.equal(await panel.getByText('Forma', { exact: true }).count(), 0);
            await look('noformejums');
            await panel.locator('.studio-mapstyle').getByRole('button', { name: 'Režģis' }).click();
            await pop.getByLabel('MGRS').waitFor();
            await closePop();
            await page.goto(own);
            await page.locator('.map-canvas img.leaflet-image-layer').waitFor();
            const [red, green, blue] = await (async () => {
                const spot = await at(200, 750), png = (await page.screenshot({ clip: { x: Math.round(spot[0]) - 6, y: Math.round(spot[1]), width: 12, height: 1 } })).toString('base64');
                return page.evaluate(async png => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = Object.assign(document.createElement('canvas'), { width: i.width, height: 1 }), g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, 1).data; let dark = [255, 255, 255]; for (let k = 0; k < d.length; k += 4) if (d[k] < dark[0]) dark = [...d.slice(k, k + 3)]; return dark; }, png);
            })();
            assert.ok(red < 190, `the line of the grid is seen on the picture: ${[red, green, blue]}`);
            await page.getByRole('button', { name: 'Slāņi' }).first().click();

            // The map has its own training grid: the real numbers go away, and the points count in the printed ones.
            assert.ok(await page.locator('.vce-grid-labels > *').count(), 'the real grid is numbered');
            await pop.getByRole('button', { name: 'Izslēgt īstās koordinātas' }).click();
            await closePop();
            await hint.getByText('krustpunkta').waitFor();
            if (phone && await page.getByRole('button', { name: 'Paslēpt paneli' }).isVisible()) await page.getByRole('button', { name: 'Paslēpt paneli' }).click();
            await page.waitForTimeout(400);
            await tap(300, 700);
            await hint.getByLabel(/^X/).fill('25');
            await hint.getByRole('button', { name: 'Pabeigt' }).click();
            await page.getByText('Ieraksti abu līniju numurus').waitFor();
            await hint.getByLabel(/^Y/).fill('41');
            await look('krustpunkts');
            await hint.getByRole('button', { name: 'Pabeigt' }).click();
            await page.getByText('Īstās koordinātas ir izslēgtas.').first().waitFor();
            assert.equal(await page.locator('.vce-grid-labels > *').count(), 0, 'no numbers over the map');
            const { grid, participantView } = await project();
            assert.deepEqual([grid.type, participantView.grid, grid.simulation.as, grid.simulation.scale / grid.simulation.realScale], ['none', false, { e: 25000, n: 41000 }, 5]);
            const { e, n } = plane(300, 700), miss = phone ? 5 : 2;
            assert.ok(Math.abs(grid.simulation.anchor.e - e) <= miss && Math.abs(grid.simulation.anchor.n - n) <= miss, JSON.stringify(grid.simulation.anchor));
            // The map prints before any point: the middle of the own map, at its real scale, with nothing drawn over it.
            const editor = page.url();
            await page.goto(editor.replace(/(#[^/]*).*$/, '$1/print'));
            await press('Jauna dalībnieka karte');
            await page.locator('.map-sheet canvas, .map-sheet img, .map-sheet svg').first().waitFor();
            await page.locator('[name=print-tips]').click(); await page.getByText('lapas vidū ir kartes vidus').waitFor({ state: 'attached' }); await page.locator('[name=print-tips]').click();
            assert.equal(await page.getByText('Nav ko drukāt').count(), 0);
            const print = await page.evaluate(() => { const d = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]), r = mapEngine.planPrint(d, d.printProfiles[0].id, {}); return { scale: r.plan.scale, e: mapEngine.geo.toPlane(r.plan.center, 'lks92').e, kinds: [...new Set(r.plan.items.map(i => i.kind))] }; });
            assert.equal(print.scale, 5000);
            assert.ok(Math.abs(print.e - REAL.e - W / 2) < 2, JSON.stringify(print));
            assert.ok(!print.kinds.some(k => k.startsWith('grid')), print.kinds.join());
            await page.waitForTimeout(500);
            await look('druka');
            const [pdf] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /PDF/ }).last().click()]);
            assert.match(pdf.suggestedFilename(), /\.pdf$/);
            if (shots) await pdf.saveAs(path.join(shots, `druka-${name}.pdf`));
            await page.goto(editor);
            await page.locator('.map-canvas img.leaflet-image-layer').waitFor();
            await page.waitForTimeout(300);

            // Another crossing reads as on the map, and nothing real is shown for the point.
            await press('Sākt likt punktus');
            await tap(500, 700); // vieta zem pogu joslas; atvērtais režģa logs, sākot likt punktus, aizveras
            await hint.getByRole('button', { name: 'Pabeigt' }).click();
            await page.locator('.vce-point-icon').click();
            const read = await page.locator('.map-readout').innerText(), [x, y] = read.match(/X ([\d\s]+) Y ([\d\s]+)/).slice(1).map(v => +v.replace(/\s/g, ''));
            assert.ok(Math.abs(x - 26000) <= 6 * miss && Math.abs(y - 41000) <= 6 * miss, read);
            const places = await page.locator('.studio-places').innerText();
            assert.match(places, /Kartes režģis/);
            assert.doesNotMatch(places, /LKS|MGRS|WGS/);
            await look('punkts');
            if (phone) await page.getByRole('button', { name: 'Paslēpt paneli' }).click();
            assert.doesNotMatch(await page.locator('.studio-stage, .map-canvas').first().innerText(), /false/);
            // Back to the real ones at any time.
            await page.locator('.studio-quick').getByRole('button', { name: /Režģis/ }).click();
            await look('rezgis');
            await press('Ieslēgt īstās koordinātas');
            await page.waitForFunction(() => document.querySelectorAll('.vce-grid-labels > *').length > 0);
            assert.equal((await project()).grid.simulation, undefined);
            assert.deepEqual(errors, []);
        } catch (e) { await look('kluda'); throw e; } finally { await context.close(); }
    }
    console.log('map-under: OK');
};
if (require.main === module) run(module.exports);
