'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { run } = require('./map-flow.cjs');
const redCursor = require('./map-cursor.cjs');

// A picture and a PDF page tied to an online map in RouteMap Studio with the real engine (built as for tests/map-to-grade.cjs).
// The picture has a known scale and turn, and places on the online map are worked out from the tile addresses, so the result is
// compared with the truth and not with the engine itself.
const shots = process.env.MAP_SHOTS;
const PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R 4 0 R]/Count 2>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj
4 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 842 595]>>endobj
trailer<</Root 1 0 R/Size 5>>
%%EOF`;
const TURN = 7 * Math.PI / 180;
// Eight kilometres across, turned by 7 degrees, the middle at LKS-92 506500, 312500.
const chart = ({ widthPx: w, heightPx: h }) => {
    const m = 8000 / w, [c, s] = [Math.cos(TURN), Math.sin(TURN)];
    return {
        image: ({ e, n }) => ({ x: w / 2 + ((e - 506500) * c + (n - 312500) * s) / m, y: h / 2 + ((e - 506500) * s - (n - 312500) * c) / m }),
        plane: (x, y) => ({ e: 506500 + ((x - w / 2) * c + (y - h / 2) * s) * m, n: 312500 + ((x - w / 2) * s - (y - h / 2) * c) * m })
    };
};

module.exports = async ({ browser, site }) => {
    for (const [name, options] of [['dators', { viewport: { width: 1366, height: 768 }, colorScheme: 'light' }], ['telefons', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true }]].filter(([name]) => !process.env.MAP_ONLY || name === process.env.MAP_ONLY)) {
        const context = await browser.newContext(options), errors = [];
        context.setDefaultTimeout(15000);
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        const phone = name === 'telefons', part = x => page.locator(`[data-part="${x}"]`);
        const look = async step => { if (shots) await page.screenshot({ path: path.join(shots, `kalibresana-${name}-${step}.png`) }); };
        const press = label => page.getByRole('button', { name: label, exact: true }).click();
        const tap = ([x, y]) => phone ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
        const project = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
        const create = async (title, file, pdfPage) => {
            await page.goto(site + 'routemap/');
            await press('Jauna karte');
            const dialog = page.getByRole('dialog');
            await dialog.locator('select').first().selectOption('file');
            await dialog.locator('input[type=file]').setInputFiles(file);
            if (pdfPage) await dialog.getByLabel(/lapa/i).fill(String(pdfPage));
            await dialog.getByLabel('Nosaukums').fill(title);
            await press('Izveidot');
            await page.locator('.map-canvas img.leaflet-image-layer').waitFor();
            // A new map offers the calibration at once, with all three ways explained and no coordinates asked.
            for (const way of ['Abas kartes blakus', 'Pa vienai kartei', 'Ar koordinātām']) await page.getByRole('button', { name: way, exact: true }).waitFor();
            return chart((await project()).source);
        };
        // The first point makes the list of points appear and moves the picture: the place is taken when it stands still.
        const onPicture = async at => {
            const { widthPx, heightPx } = (await project()).source, box = () => page.locator('.vcm-picture img.leaflet-image-layer').first().boundingBox();
            let b = await box();
            for (let last = '', still = 0, i = 0; i < 60 && still < 3; i++) { await page.waitForTimeout(60); b = await box(); const now = [b.x, b.y, b.width, b.height].map(Math.round).join(); still = now === last ? still + 1 : 0; last = now; }
            return [b.x + at.x / widthPx * b.width, b.y + at.y / heightPx * b.height];
        };
        // On a busy computer the tiles of the previous view are still there for a moment: the answer has to stay the same.
        const onOnline = async place => {
            for (let last = '', still = 0, i = 0; i < 60; i++) {
                const at = await onTile(place), now = at.map(Math.round).join();
                still = now === last ? still + 1 : 0; last = now;
                if (still >= 3) return at;
                await page.waitForTimeout(60);
            }
            throw Error('the online map does not stand still');
        };
        const onTile = async place => {
            await page.locator('.vcm-online img.leaflet-tile').first().waitFor();
            return page.evaluate(place => {
                const { lat, lng } = mapEngine.geo.fromPlane(place, 'lks92');
                const img = [...document.querySelectorAll('.vcm-online img.leaflet-tile')].map(i => ({ b: i.getBoundingClientRect(), t: i.src.match(/\/(\d+)\/(\d+)\/(\d+)\.png/)?.slice(1).map(Number) })).filter(i => i.t).sort((a, b) => b.t[0] - a.t[0])[0];
                const [z, x, y] = img.t, r = lat * Math.PI / 180, size = Math.round(img.b.width / 256 * 8) * 32 || img.b.width;
                return [img.b.x + ((lng + 180) / 360 * 2 ** z - x) * size, img.b.y + ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z - y) * size];
            }, place);
        };
        const tieOnline = async (map, places) => {
            await press('Abas kartes blakus');
            await page.locator('.vcm-picture img.leaflet-image-layer').first().waitFor();
            await part('layer').selectOption('osm-de');
            for (const place of places) await add(map, place);
        };
        const add = async (map, place) => {
                await part('query').fill(place.e + ' ' + place.n);
                await part('query').press('Enter');
                await tap(await onPicture(map.image(place)));
                await page.waitForFunction(() => /tiešsaistes kartē\./.test(document.querySelector('[data-part=status]').textContent));
                const before = await page.locator('.vcm-list li').count();
                await tap(await onOnline(place));
                await page.waitForFunction(n => document.querySelectorAll('.vcm-list li').length === n + 1, before);
        };
        // The largest distance between the calibrated map and the truth, in metres, over the whole picture.
        const offBy = async map => {
            const saved = await project(), { widthPx: w, heightPx: h } = saved.source;
            const spots = [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]];
            const got = await page.evaluate(([saved, spots]) => spots.map(([x, y]) => mapEngine.placeToGrid(saved, { space: 'image', x, y }, 'lks92')), [saved, spots]);
            return Math.max(...spots.map(([x, y], i) => { const t = map.plane(x, y); return Math.hypot(got[i].e - t.e, got[i].n - t.n); }));
        };
        const PLACES = [[503600, 310900], [509000, 311400], [503800, 313900], [508800, 314200]].map(([e, n]) => ({ e, n }));
        try {
            const png = path.join(__dirname, '../assets/icon-512.png');
            for (const [title, file, pdfPage] of [['Attēls', png], ['PDF', { name: 'karte.pdf', mimeType: 'application/pdf', buffer: Buffer.from(PDF) }, 2]]) {
                const map = await create(name + ' ' + title, file, pdfPage), inside = PLACES.filter(p => { const { x, y } = map.image(p); return x > 0 && y > 0; });
                assert.equal(inside.length, 4);
                await tieOnline(map, inside);
                assert.match(await part('pairErrors').innerText(), /lielākā kļūda .* m \(\d\.\), RMSE/);
                assert.match(await part('verdict').innerText(), /nav pārbaudīta/);
                await part('asCheck').click();
                await add(map, { e: 506500, n: 312500 });
                assert.match(await part('checkErrors').innerText(), /Pārbaudes punkti \(1\): lielākā kļūda/);
                const box = await page.locator('[data-part=search] button').boundingBox();
                assert.ok(box.x + box.width <= options.viewport.width, 'the search button is on the screen');
                await look(title + '-abas');
                await redCursor(page, name + ' abas');
                await part('overlay').click();
                await page.waitForFunction(() => document.querySelector('.vcm-overlay')?.complete);
                await look(title + '-parklajums');
                await redCursor(page, name + ' parklajums');
                await part('done').click();
                await page.getByText('Karte ir kalibrēta').first().waitFor();
                assert.equal(await page.locator('.studio-panel:not(.shut)').count(), phone ? 0 : 1, 'the panel is back as it was before the choice');
                const saved = await project(), off = await offBy(map);
                assert.deepEqual([saved.source.georef, saved.source.calibration.pairs.length, saved.grid.type], ['calibrated', 4, 'lks92']);
                assert.deepEqual([saved.source.calibration.checks.length, saved.source.calibration.targetM], [1, 10]);
                // A finger or a mouse hits whole screen pixels; on a phone the whole 8 km fit in 360 of them.
                assert.ok(off < (phone ? 70 : 40), `${name} ${title}: ${off.toFixed(1)} m`);
                // What was matched stays under the own map, with its visibility at hand.
                await page.locator('.vce-under img.leaflet-tile').first().waitFor({ state: 'attached' });
                assert.deepEqual(saved.view.under, { on: true, opacity: 1, layerId: 'osm-de' });
                await page.locator('.studio-pop input[name=under-opacity]').waitFor();
                await look(title + '-studio');
                await redCursor(page, name + ' studio');
            }

            // One map at a time: all points on the own map, then the same ones online; the overlay opens by itself.
            const steps = await create(name + ' pa vienai', png);
            await look('veidi');
            await redCursor(page, name + ' veidi');
            await tap(await page.locator('.map-canvas').boundingBox().then(b => [b.x + b.width - 30, b.y + b.height * .15]));
            assert.equal(await page.locator('.map-tie').count(), 0, 'before a way is chosen, a click on the map asks for no coordinates');
            // The offer can be put off and opened again.
            await press('Vēlāk');
            await press('Kalibrēt karti');
            await press('Pa vienai kartei');
            await page.locator('.vcm-picture img.leaflet-image-layer').first().waitFor();
            for (const [i, place] of PLACES.entries()) { await tap(await onPicture(steps.image(place))); await page.waitForFunction(n => document.querySelectorAll('.vcm-list li').length === n, i + 1); }
            assert.equal(await page.locator('.vcm-list li').count(), 4);
            await look('pa-vienai-1');
            await part('next').click();
            await part('layer').selectOption('osm-de');
            const online = async (place, i) => {
                await page.waitForFunction(n => document.querySelector('[data-part=status]').textContent.includes('uz ' + n + '. punkta'), i + 1);
                await part('query').fill(place.e + ' ' + place.n); await part('query').press('Enter');
                await tap(await onOnline(place));
            };
            await online(PLACES[0], 0);
            await look('pa-vienai-2');
            await redCursor(page, name + ' pa-vienai-2');
            // The way can be changed at any time, here and back from the coordinates, and no point is lost.
            await part('split').click();
            await online(PLACES[1], 1);
            await part('coordinates').click();
            await page.getByLabel('4. X').waitFor();
            assert.equal(await page.getByLabel('3. X').inputValue(), '');
            assert.ok(Math.abs(await page.getByLabel('2. X').inputValue() - PLACES[1].e) < 60);
            await look('koordinatas-no-kartes');
            await press('Pa vienai kartei');
            await part('layer').selectOption('osm-de');
            await online(PLACES[2], 2); await online(PLACES[3], 3);
            await page.waitForFunction(() => document.querySelector('.vce-matcher.is-overlay .vcm-overlay')?.complete);
            await page.waitForFunction(() => { const i = document.querySelector('.vcm-overlay').getBoundingClientRect(), m = document.querySelector('.vcm-online .vcm-map').getBoundingClientRect(); return i.width > 100 && i.left >= m.left && i.right <= m.right && i.top >= m.top && i.bottom <= m.bottom; });
            if (shots) await page.waitForTimeout(500);
            await look('pa-vienai-3');
            await part('done').click();
            await page.getByText('Karte ir kalibrēta').first().waitFor();
            const missed = await offBy(steps);
            assert.ok(missed < 60, `one map at a time: ${missed.toFixed(1)} m`);

            // Import as in V1 and V2: a dropped PDF shows its pages, an address loads a file, a locked site is explained.
            await page.goto(site + 'routemap/');
            // The same footer as in the other tools is at the bottom of the start view.
            const foot = await page.locator('.foot').boundingBox();
            assert.match(await page.locator('.foot').innerText(), /RouteMap V[\s\S]*Par rīku[\s\S]*Privātuma politika/);
            assert.ok(foot.y + foot.height >= options.viewport.height - 1, 'the footer is at the bottom');
            await look('sakums');
            await press('Jauna karte');
            const dialog = page.getByRole('dialog');
            await dialog.locator('select').first().selectOption('file');
            await dialog.locator('.map-drop').evaluate((zone, text) => { const data = new DataTransfer(); data.items.add(new File([text], 'purvs.pdf', { type: 'application/pdf' })); zone.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data })); }, PDF);
            await dialog.getByText('1. lapa no 2').waitFor();
            assert.equal(await dialog.getByLabel('Nosaukums').inputValue(), 'purvs');
            const tall = await dialog.locator('.map-import-view').boundingBox();
            await dialog.getByLabel('PDF lapa').fill('2'); await dialog.getByLabel('PDF lapa').press('Tab');
            await dialog.getByText('2. lapa no 2').waitFor();
            const wide = await dialog.locator('.map-import-view').boundingBox();
            assert.ok(tall.height > tall.width && wide.width > wide.height, 'the preview is the chosen page');
            await look('imports');
            await dialog.getByLabel('PDF lapa').fill('5'); await dialog.getByLabel('PDF lapa').press('Tab');
            await dialog.getByText('Šādas lapas PDF failā nav').waitFor();
            await dialog.getByText('Ielādēt no interneta adreses').click();
            await context.route('https://maps.example/**', route => route.request().url().endsWith('.png') ? route.fulfill({ contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(png) }) : route.abort());
            await dialog.getByLabel('Kartes adrese internetā').fill('https://maps.example/slegts.pdf');
            await press('Ielādēt');
            await dialog.getByText('vietne to neatļauj').waitFor();
            await dialog.getByLabel('Kartes adrese internetā').fill('https://maps.example/meza-karte.png');
            await press('Ielādēt');
            await dialog.getByText('512 × 512 px').waitFor();
            assert.equal(await dialog.getByLabel('Nosaukums').inputValue(), 'meza-karte');
            await press('Izveidot');
            await page.locator('.map-canvas img.leaflet-image-layer').waitFor();
            assert.deepEqual([(await project()).source.fileName, (await project()).source.kind], ['meza-karte.png', 'image']);

            // The participant's copy of the map holds only what places it: no check points and no limit. An older copy is byte for byte the same.
            await create(name + ' dalībnieks', png);
            const copies = await page.evaluate(() => {
                const pairs = [[100, 100], [400, 110], [120, 420], [430, 400]].map(([x, y]) => ({ x, y, e: 505000 + x * 5, n: 314000 - y * 5 })), checks = [{ x: 250, y: 250, e: 506300, n: 312800 }];
                const store = routeMapStore.create({ storage: localStorage }), p = store.get(location.hash.slice(1).split('/')[0]);
                const text = extras => { const project = { ...p, source: mapEngine.calibrate(p.source, pairs, extras).source, points: [{ id: 'a', name: 'S', role: 'start', symbol: 'triangle', legend: '', code: '', notes: '', pos: { space: 'image', x: 200, y: 200 } }] };
                    return routeMapParticipant.from(routeMapModel.publishedFrom(project, { id: 'pub-1', number: 1, now: '2026-12-26T00:00:00.000Z' })).text; };
                return [text(), text({ checks, targetM: 5, excluded: [{ x: 1, y: 1, e: 1, n: 1, check: true }] })];
            });
            assert.equal(copies[1], copies[0]);
            assert.ok(copies[0].includes('"calibration":{"grid":"lks92","pairs":['));

            // Scale only: two lines of known length, then distances and printing, but no coordinates, grid or card.
            await create(name + ' mērogs', png);
            await press('Noteikt tikai mērogu');
            await page.locator('.vcm-picture img.leaflet-image-layer').first().waitFor();
            for (const at of [{ x: 100, y: 100 }, { x: 350, y: 100 }, { x: 100, y: 180 }, { x: 100, y: 430 }]) await tap(await onPicture(at));
            await look('merogs-logs');
            await part('done').click();
            await page.getByText('Kartes mērogs ir noteikts').first().waitFor();
            const flat = await project();
            assert.deepEqual([flat.v, flat.source.georef, flat.source.calibration.lines.length, flat.grid.type], [5, 'scaled', 2, 'none']);
            const per = await page.evaluate(s => mapEngine.calibrateScale(s, s.calibration.lines).metresPerPx, flat.source);
            assert.ok(Math.abs(per.x - 4) < .1 && Math.abs(per.y - 4) < .1, JSON.stringify(per));
            await look('merogs-studio');
            await page.goto(site + 'routemap/#' + flat.id + '/route');
            await press('Likt punktus');
            for (const [x, y] of [[.4, .35], [.6, .35]]) { const b = await page.locator('.map-canvas').boundingBox(); await tap([b.x + b.width * x, b.y + b.height * y]); }
            await page.keyboard.press('Escape');
            await page.locator('.studio-legs tbody td', { hasText: '–' }).first().waitFor({ state: 'attached' });
            assert.match(await page.locator('.studio-legs').textContent(), /Kopā [\d\s]+ m\. Leņķu nav/);
            await look('merogs-marsruts');
            await page.goto(site + 'routemap/#' + flat.id + '/cards');
            await page.getByText('Kartei ir tikai mērogs, tāpēc').waitFor();
            await page.goto(site + 'routemap/#' + flat.id + '/print');
            await press('Jauna dalībnieka karte');
            await page.locator('.map-sheet svg').first().waitFor();
            await look('merogs-druka');

            // Known coordinates: kilometres, MGRS in one box, the error beside each point, and cancelling the window changes nothing.
            await create(name + ' koordinātas', png);
            await press('Ar koordinātām');
            // The panel opens over the lower part on a phone, so the map is measured again for every point.
            for (const [i, [x, y]] of [[.35, .3], [.65, .3], [.35, .55]].entries()) {
                const canvas = await page.locator('.map-canvas').boundingBox();
                await tap([canvas.x + canvas.width * x, canvas.y + canvas.height * y]);
                await page.getByLabel(i + 1 + '. X').waitFor();
            }
            const spots = [{ e: 505000, n: 314000 }, { e: 509000, n: 314000 }, { e: 505000, n: 310400 }];
            await page.getByLabel('1. X').fill('505'); await page.getByLabel('1. Y').fill('314');
            await page.getByLabel('2. X').fill(await page.evaluate(p => mapEngine.toMgrs(mapEngine.geo.fromPlane(p, 'lks92'), 5), spots[1]));
            await page.getByLabel('2. X').press('Tab');
            assert.ok(Math.abs(await page.getByLabel('2. X').inputValue() - 509000) <= 1.5 && Math.abs(await page.getByLabel('2. Y').inputValue() - 314000) <= 1.5);
            await page.getByLabel('3. X').fill('505000'); await page.getByLabel('3. Y').fill('311000');
            assert.equal((await page.locator('.map-tie-error').allInnerTexts()).filter(t => /^\d+ m$/.test(t)).length, 3);
            await look('koordinatas');
            await press('Abas kartes blakus');
            await page.locator('.vcm-list li').nth(2).waitFor();
            await part('cancel').click();
            assert.equal(await page.getByLabel('3. X').inputValue(), '505000');
            await press('Saglabāt kalibrēšanu');
            await page.getByText('Karte ir kalibrēta').first().waitFor();
            assert.deepEqual(errors, []);
        } catch (e) { await look('kluda'); throw e; } finally { await context.close(); }
    }
    console.log('map-calibrate: OK');
};
if (require.main === module) run(module.exports);
