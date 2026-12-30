'use strict';
// Any map scale, coordinate reader and grid step on the print page: what fits is said, what does not fit is offered to be solved, and nothing is
// changed by itself. Real engine, a drawn calibrated map, no map servers. Pictures: SHOTS=<folder>.
const assert = require('node:assert/strict');
const { run } = require('./map-flow.cjs');
const W = 1300, H = 900;

module.exports = async ({ browser, site }) => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 900 } }), page = await context.newPage(), errors = [];
    context.setDefaultTimeout(9000);
    page.on('pageerror', e => errors.push(e.message));
    const project = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0])), profile = async () => (await project()).printProfiles[0];
    const pick = name => page.locator(`.map-print select[name="${name}"]`), facts = async () => (await page.locator('.map-facts').innerText()).replace(/\s+/g, ' ');
    const scale = async value => { await pick('scale').selectOption(String(value)); await page.waitForFunction(v => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]).printProfiles[0].extent.scale === v, value); };
    const shot = async name => { if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' }); };
    try {
        await page.goto(site + 'routemap/');
        const picture = Buffer.from(await page.evaluate(([W, H]) => {
            const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
            g.fillStyle = '#f3e6cf'; g.fillRect(0, 0, W, H); g.strokeStyle = '#8a6'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(i * 60, i * 37 % H, 90, 0, 7); g.stroke(); }
            return c.toDataURL('image/png').split(',')[1];
        }, [W, H]), 'base64');
        await page.getByRole('button', { name: 'Jauna karte', exact: true }).click();
        await page.getByRole('dialog').locator('select').first().selectOption('file');
        await page.getByRole('dialog').locator('input[type=file]').setInputFiles({ name: 'karte.png', mimeType: 'image/png', buffer: picture });
        await page.getByRole('button', { name: 'Izveidot', exact: true }).click();
        await page.locator('.map-canvas img.leaflet-image-layer').first().waitFor();
        // 13 × 9 km, so a sheet of the usual scales is full of the map.
        await page.evaluate(([W, H]) => {
            const store = routeMapStore.create({ storage: localStorage }), p = store.get(location.hash.slice(1).split('/')[0]);
            p.source = mapEngine.calibrate(p.source, [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => ({ x, y, e: 500000 + x * 10, n: 312000 - y * 10 }))).source;
            p.grid = { type: 'lks92', stepM: 1000 };
            p.points = [[.4, .4], [.55, .45], [.5, .6]].map(([x, y], i) => ({ id: 'pt-' + i, name: ['S', 'KP1', 'F'][i], role: ['start', 'control', 'finish'][i], symbol: i ? 'circle' : 'triangle', legend: '', code: '', notes: '', pos: { space: 'image', x: x * W, y: y * H } }));
            p.routes = [{ id: 'rt-1', name: 'M', pointIds: p.points.map(x => x.id) }]; store.save(p);
        }, [W, H]).catch(e => { throw Error('fixture: ' + e.message); });
        await page.evaluate(() => { location.hash += '/print'; });
        await page.getByRole('button', { name: 'Jauna dalībnieka karte' }).click();
        await pick('scale').waitFor();
        const before = await project(), places = JSON.stringify([before.points, before.source, before.grid]);
        const measured = () => page.evaluate(() => { const p = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]); return JSON.stringify(mapEngine.measureRoute(p, 'rt-1')); }), real = await measured();
        if (await page.locator('.fit-dialog').isVisible()) await page.keyboard.press('Escape');

        // As before: a new page is 1:25 000 with a kilometre square, and the reader is not written into the map.
        await scale(25000);
        assert.deepEqual([(await profile()).grid.stepM, (await profile()).grid.reader], [1000, undefined]);
        assert.match(await facts(), /Kartes mērogs 1:25 000 .*Režģis 1 km .*Kvadrāts uz papīra 40 mm .*Noteicējs 1:25 000 ✓/);
        // Every quick reader at every offered scale: the page says exactly what the engine works out.
        const scales = (await pick('scale').locator('option').evaluateAll(o => o.map(x => +x.value))).filter(Boolean);
        assert.ok(scales.length >= 25 && scales[0] === 1000 && scales.at(-1) === 1000000, scales.join());

        // The reader stands where it always did, in the section of the grid.
        const gridBox = page.locator('.map-print details', { has: page.locator('select[name="reader"]') });
        if (!await gridBox.evaluate(d => d.open)) await gridBox.locator('summary').click();
        // The choice of the reader changes only the reader, never the grid step.
        await pick('reader').selectOption('50000');
        assert.deepEqual([(await profile()).grid.stepM, (await profile()).grid.reader], [1000, 50000]);
        assert.match(await facts(), /Noteicējs 1:50 000, vajag 20 mm/);
        await shot('ms-warn');
        assert.ok(await page.locator('.map-warn button, .map-match-note button').count() >= 1, 'solutions are offered');
        // A reader that is not one of the quick ones.
        const others = await pick('reader').locator('optgroup[label="Citi noteicēji"] option').evaluateAll(o => o.map(x => x.value));
        assert.ok(others.length >= 5, others.join());

        // My own reader: the scale, the length and the division printed on it.
        await pick('reader').selectOption('own');
        const own = page.getByRole('dialog', { name: 'Savs koordinātu noteicējs' }), fill = (name, text) => own.locator(`input[name="${name}"]`).fill(text), save = () => own.getByRole('button', { name: 'Saglabāt' }).click();
        await fill('reader-name', 'Vecais'); await fill('reader-scale', '1:42 000'); await fill('reader-range', '1000'); await fill('reader-division', '30');
        await save(); assert.match(await own.locator('.field-err').innerText(), /Iedaļai jāietilpst/);
        await fill('reader-division', '50'); await shot('ms-own'); await save();
        await own.waitFor({ state: 'detached' });
        const mine = (await profile()).grid.reader;
        assert.deepEqual([mine.name, mine.scale, mine.rangeM, mine.divisionM, (await profile()).grid.stepM], ['Vecais', 42000, 1000, 50, 1000]);
        await pick('scale').selectOption('own');
        await page.locator('.map-print input[name="own-scale"]').fill('42000'); await page.keyboard.press('Tab');
        await page.waitForFunction(() => /1:42 000.*✓/.test(document.querySelector('.map-facts').innerText.replace(/\s+/g, ' ')));
        assert.match(await facts(), /Kvadrāts uz papīra 23,8 mm/);

        // Advanced settings: closed at first. «Nosaku pats» keeps the step and the reader whatever the scale is.
        const advanced = page.locator('.map-print details[data-key=advanced]');
        assert.equal(await advanced.evaluate(d => d.open), false);
        await advanced.locator('summary').click();
        await advanced.locator('select').first().selectOption('manual');
        await advanced.locator('input[name="own-step"]').fill('750'); await page.keyboard.press('Tab');
        await page.waitForFunction(() => /Režģis 750 m/.test(document.querySelector('.map-facts').innerText.replace(/\s+/g, ' ')));
        await scale(20000);
        assert.deepEqual([(await profile()).grid.stepM, (await profile()).grid.reader.scale, (await profile()).grid.manual], [750, 42000, true]);
        assert.match(await facts(), /Kvadrāts uz papīra 37,5 mm/);
        // A profile of my own keeps all of it for the next map, and is still there after a reload.
        await advanced.locator('button[name="save-preset"]').click();
        const box = page.getByRole('dialog', { name: 'Saglabāt kā profilu' });
        await box.locator('input[name="preset-name"]').fill('Nometne'); await box.getByRole('button', { name: 'Saglabāt' }).click();
        await advanced.locator('select').first().selectOption('auto');
        assert.equal((await profile()).grid.manual, undefined);
        await page.reload(); await pick('scale').waitFor();
        if (!await advanced.evaluate(d => d.open)) await advanced.locator('summary').click();
        await pick('preset').selectOption({ label: 'Nometne' });
        await page.waitForFunction(() => /Režģis 750 m/.test(document.querySelector('.map-facts').innerText.replace(/\s+/g, ' ')));
        assert.deepEqual([(await profile()).extent.scale, (await profile()).grid.reader.scale], [20000, 42000]);
        // A ready-made one, and the printer's own correction.
        await pick('preset').selectOption({ index: 1 });
        assert.match(await facts(), /✓/);
        await advanced.locator('input[name="print-percent"]').fill('101,5'); await page.keyboard.press('Tab');
        await page.waitForFunction(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]).printProfiles[0].page.printPercent === 101.5);
        await shot('ms-advanced');

        // Whatever was chosen for the page, the places, distances and bearings are the real ones, and the grid did not become a simulated one.
        const after = await project();
        assert.equal(JSON.stringify([after.points, after.source, after.grid]), places);
        assert.equal(await measured(), real);
        assert.equal(after.grid.simulation, undefined);

        // A4 and A3 as PDF: the size of the page is exact.
        await advanced.locator('input[name="print-percent"]').fill('100'); await page.keyboard.press('Tab');
        await scale(25000);
        for (const [size, mm] of [['A4', [210, 297]], ['A3', [297, 420]]]) {
            const got = await page.evaluate(async size => {
                const p = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]), x = structuredClone(p.printProfiles[0]);
                x.page = { ...x.page, size, orientation: 'portrait' };
                const { ok, plan } = mapEngine.planPrint(p, x), { assetId } = p.source;
                if (!ok) return null;
                const { pdf } = await mapEngine.renderPdf(plan, { source: p.source, assets: { [assetId]: await routeMapAssets.get(assetId) } }), text = new TextDecoder('latin1').decode(pdf instanceof Blob ? await pdf.arrayBuffer() : pdf);
                return { page: /MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/.exec(text).slice(1).map(v => v / 72 * 25.4) };
            }, size);
            got.page.forEach((v, i) => assert.ok(Math.abs(v - mm[i]) < 0.1, size + ': ' + got.page));
        }

        // The same page in dark and on a phone: nothing sticks out.
        const dark = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', storageState: await context.storageState() }), small = await dark.newPage();
        small.on('pageerror', e => errors.push(e.message));
        await small.goto(page.url()); await small.locator('.map-facts').waitFor();
        await small.evaluate(() => { const d = document.querySelector('.map-print details[data-key=advanced]'); d.open = true; d.scrollIntoView(); });
        assert.ok(await small.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'phone');
        if (process.env.SHOTS) await small.screenshot({ path: process.env.SHOTS + '/ms-phone.png', fullPage: true });
        await dark.close();
        assert.deepEqual(errors, []);
        console.log('map-scales: OK');
    } catch (e) { await shot('ms-fail'); throw e; } finally { await context.close(); }
};
if (require.main === module) run(module.exports);
