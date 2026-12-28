'use strict';
// Režģa laukums savā kartē: kasti pavelk līdz kartes malām, un režģis (īstais un simulētais) neiet tai pāri Studio; drukā tas iet līdz lapas rāmim, ja vien neizvēlas citādi,
// ne dalībnieka kartē. Īstais dzinējs, zīmēta karte ar baltu malu, bez īstiem kartes serveriem.
const assert = require('node:assert/strict');
const path = require('node:path');
const { run } = require('./map-flow.cjs');
const shots = process.env.MAP_SHOTS;
const W = 1300, H = 900, MAP = { x: 160, y: 130, w: 980, h: 640 }; // kartes laukums lapā

module.exports = async ({ browser, site }) => {
    for (const [name, options] of [['dators', { viewport: { width: 1366, height: 768 } }], ['telefons', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true }]].filter(([x]) => !process.env.MAP_ONLY || x === process.env.MAP_ONLY)) {
        const context = await browser.newContext(options), page = await context.newPage(), errors = [], phone = name === 'telefons';
        context.setDefaultTimeout(12000);
        page.on('pageerror', e => errors.push(e.message));
        const look = async step => { if (shots) await page.screenshot({ path: path.join(shots, `laukums-${name}-${step}.png`) }); };
        const press = label => page.getByRole('button', { name: label, exact: true }).click();
        const project = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
        const image = page.locator('.map-canvas img.leaflet-image-layer').first(), slack = phone ? 14 : 5;
        const pull = async (side, x, y) => {
            const b = await image.boundingBox(), from = await page.getByRole('button', { name: side, exact: true }).boundingBox();
            await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2); await page.mouse.down();
            await page.mouse.move(b.x + x / W * b.width, b.y + y / H * b.height, { steps: 5 }); await page.mouse.up();
        };
        // Kur attēla pikseļos ir režģa līnijas.
        const reach = () => page.evaluate(W => {
            const at = document.querySelector('.map-canvas img.leaflet-image-layer').getBoundingClientRect(), k = W / at.width;
            const all = [...document.querySelectorAll('.leaflet-vceGrid-pane path')].map(x => x.getBoundingClientRect());
            return all.length && [(Math.min(...all.map(r => r.left)) - at.left) * k, (Math.min(...all.map(r => r.top)) - at.top) * k, (Math.max(...all.map(r => r.right)) - at.left) * k, (Math.max(...all.map(r => r.bottom)) - at.top) * k];
        }, W);
        const inside = async () => { const r = await reach(); assert.ok(r && r[0] > MAP.x - slack && r[1] > MAP.y - slack && r[2] < MAP.x + MAP.w + slack && r[3] < MAP.y + MAP.h + slack, JSON.stringify(r)); };
        const printed = () => page.evaluate(MAP => {
            const d = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]), { plan } = mapEngine.planPrint(d, d.printProfiles[0].id, {});
            const [a, b, , c] = plan.items.find(i => i.kind === 'image' && i.layer === 'source').corners, kx = 1300 / (b.x - a.x), ky = 900 / (c.y - a.y);
            const at = plan.items.filter(i => i.kind === 'grid-line').flatMap(i => [[i.x1, i.y1], [i.x2, i.y2]]).map(([x, y]) => [(x - a.x) * kx, (y - a.y) * ky]);
            return { lines: at.length / 2, out: at.filter(([x, y]) => x < MAP.x - 15 || y < MAP.y - 15 || x > MAP.x + MAP.w + 15 || y > MAP.y + MAP.h + 15).length };
        }, MAP);
        try {
            await page.goto(site + 'routemap/');
            const picture = Buffer.from(await page.evaluate(([W, H, M]) => {
                const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
                g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#f6b26b'; g.fillRect(M.x, M.y, M.w, M.h); g.strokeRect(M.x, M.y, M.w, M.h);
                return c.toDataURL('image/png').split(',')[1];
            }, [W, H, MAP]), 'base64');
            await press('Jauna karte');
            const dialog = page.getByRole('dialog');
            await dialog.locator('select').first().selectOption('file');
            await dialog.locator('input[type=file]').setInputFiles({ name: 'lapa.png', mimeType: 'image/png', buffer: picture });
            await press('Izveidot');
            await image.waitFor();
            // Kalibrēšanu ieliek projektā tieši; ar roku to pārbauda map-calibrate un map-under.
            await page.evaluate(([W, H]) => {
                const store = routeMapStore.create({ storage: localStorage }), p = store.get(location.hash.slice(1).split('/')[0]);
                p.source = mapEngine.calibrate(p.source, [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => ({ x, y, e: 509830 + x, n: 312760 - y }))).source;
                p.grid = { type: 'lks92', stepM: 200 };
                store.save(p);
            }, [W, H]);
            await page.reload(); await image.waitFor();
            await page.waitForFunction(() => document.querySelectorAll('.leaflet-vceGrid-pane path').length > 0);
            const whole = await reach();
            assert.ok(whole[0] < 60 && whole[1] < 60, 'at first the grid reaches the edges of the sheet');

            // Atcelšana neko nemaina.
            const open = async label => { await page.locator('.studio-quick').getByRole('button', { name: /Režģis/ }).click(); await press(label); };
            const before = (await project()).revision;
            await open('Nogriezt lieko režģi');
            await page.waitForTimeout(400);
            await look('kaste');
            await pull('Kreisā mala', 400, 450);
            await press('Atcelt');
            assert.equal((await project()).revision, before);
            assert.ok((await reach())[0] < 60);

            await open('Nogriezt lieko režģi');
            await page.waitForTimeout(400);
            await pull('Augšējais kreisais stūris', MAP.x, MAP.y);
            await pull('Apakšējais labais stūris', MAP.x + MAP.w, MAP.y + MAP.h);
            await inside();
            await look('pavilkta');
            await press('Saglabāt');
            await page.getByText('Režģis kartē tagad ir tikai kastē').waitFor();
            await inside();
            assert.equal(await page.locator('.vce-frame-handle').count(), 0);
            const saved = (await project()).source.calibration.gridArea;
            assert.ok(Math.abs(saved.x - MAP.x) < slack && Math.abs(saved.h - MAP.h) < 2 * slack, JSON.stringify(saved));
            await look('istais');

            // Pēc pārlādes un ar simulēto režģi laukums ir tas pats.
            await page.reload(); await image.waitFor();
            await page.waitForFunction(() => document.querySelectorAll('.leaflet-vceGrid-pane path').length > 0);
            await inside();
            await page.locator('.studio-quick').getByRole('button', { name: /Režģis/ }).click();
            await page.locator('.studio-pop input[type=checkbox]').first().check();
            await page.waitForFunction(() => !!routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]).grid.simulation);
            await inside();
            await page.locator('.studio-pop').getByRole('button', { name: 'Aizvērt' }).click();
            await page.waitForTimeout(300);
            await look('simuletais');

            // Druka un dalībnieka karte.
            const editor = page.url();
            await page.goto(editor.replace(/(#[^/]*).*$/, '$1/print'));
            await press('Jauna dalībnieka karte');
            await page.locator('.map-sheet canvas, .map-sheet img, .map-sheet svg').first().waitFor();
            const paper = await printed();
            // Uz papīra režģis iet līdz lapas rāmim; kastē tas paliek tikai tad, ja to izvēlas drukai.
            assert.ok(paper.lines >= 6 && paper.out > 0, JSON.stringify(paper));
            await page.locator('.map-section[data-key=page]').evaluate(x => { x.open = true; }); await page.getByLabel('Režģis ir').selectOption('area'); await page.waitForTimeout(300);
            const cut = await printed(); assert.ok(cut.lines >= 6 && cut.out === 0, JSON.stringify(cut));
            await page.waitForTimeout(500);
            await look('druka');
            // Savu karti lapā velk tāpat: lapa stāv, attēls iet līdzi. Rullītis maina lapas mērogu arī simulētajam režģim, bet tikai šai izdrukai.
            if (!phone) {
                const at = () => page.evaluate(() => ['svg', 'svg [data-print-map]'].map(q => { const r = document.querySelector('.map-sheet ' + q).getBoundingClientRect(); return [r.x, r.y, r.width]; }));
                const [sheet, map] = await at(), x = sheet[0] + sheet[2] / 2, y = sheet[1] + 150;
                await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 50, y + 30, { steps: 4 });
                await page.waitForTimeout(150);
                const [still, went] = await at();
                assert.deepEqual(still, sheet);
                assert.ok(Math.abs(went[0] - map[0] - 50) < 1 && Math.abs(went[1] - map[1] - 30) < 1 && Math.abs(went[2] - map[2]) < .01, JSON.stringify([map, went]));
                await look('druka-velk');
                await page.mouse.up();
                const { revision } = await project(), shown = () => page.locator('.map-scale-now').textContent(), before = await shown();
                await page.mouse.wheel(0, -120);
                await page.waitForFunction(x => document.querySelector('.map-scale-now').textContent !== x, before);
                await page.waitForTimeout(450);
                assert.equal((await project()).revision, revision);
                assert.equal((await printed()).out, 0);
            }
            const area = await page.evaluate(() => {
                const p = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]);
                p.points = [{ id: 'p-1', name: 'S', role: 'start', symbol: 'triangle', legend: '', code: '', notes: '', pos: { space: 'image', x: 500, y: 400 } }];
                const { data } = routeMapParticipant.from(routeMapModel.publishedFrom(p, { id: 'preview', number: 1, now: p.updated }), { routeId: null });
                return routeMapParticipant.toProject(data).source.calibration.gridArea;
            });
            assert.deepEqual(area, saved);

            // Atpakaļ līdz lapas malām un atsaukšana.
            await page.goto(editor); await image.waitFor();
            await open('Mainīt režģa laukumu');
            await press('Visa lapa'); await press('Saglabāt');
            await page.getByText('Režģis iet līdz lapas malām.').waitFor();
            assert.equal((await project()).source.calibration.gridArea, undefined);
            assert.ok((await reach())[0] < 60);
            await press('Atsaukt');
            await page.waitForTimeout(300);
            await inside();
            assert.deepEqual(errors, []);
        } catch (e) { await look('kluda'); throw e; } finally { await context.close(); }
    }
    console.log('map-grid-area: OK');
};
if (require.main === module) run(module.exports);
