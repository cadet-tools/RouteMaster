'use strict';
// What the owner found on a real map (5.19.490): an own A4 map with a route from edge to edge must print, symbols that scale with
// the map keep a usable size, route lines can be hidden, and two fingers on a phone never enlarge the page instead of the map.
const assert = require('node:assert/strict');
const zlib = require('node:zlib');

// A4 landscape picture, white with a border.
function sheet(w = 1188, h = 840) {
    const rows = Buffer.alloc(h * (w + 1), 255);
    for (let y = 0; y < h; y++) { rows[y * (w + 1)] = 0; for (let x = 0; x < w; x++) if (x < 6 || y < 6 || x > w - 7 || y > h - 7) rows[y * (w + 1) + 1 + x] = 0; }
    const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length); body.copy(out, 4); out.writeUInt32BE(zlib.crc32(body) >>> 0, body.length + 4); return out; };
    const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8;
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

module.exports = async ({ browser, site }) => {
    for (const phone of [false, true]) {
        const ctx = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: 'dark' } : { viewport: { width: 1366, height: 900 }, acceptDownloads: true });
        ctx.setDefaultTimeout(12000);
        await ctx.route(/^https:\/\//, route => route.abort());
        const page = await ctx.newPage(), errors = [];
        page.on('pageerror', e => errors.push(e.message));
        const tab = name => page.locator('.map-tabs a', { hasText: name }).click();
        const saved = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
        await page.goto(site + 'routemap/');
        await page.getByRole('button', { name: 'Jauna karte', exact: true }).click();
        const dialog = page.getByRole('dialog');
        await dialog.locator('select').first().selectOption('file');
        await dialog.locator('input[type=file]').setInputFiles({ name: 'karte.png', mimeType: 'image/png', buffer: sheet() });
        await dialog.getByRole('button', { name: 'Izveidot', exact: true }).click();
        await page.locator('.map-canvas').waitFor(); await page.waitForTimeout(600);
        // 1:7500 on A4, a simulated 1:25 000 grid drawn for 1:5000, controls near every edge.
        await page.evaluate(() => {
            const store = routeMapStore.create({ storage: localStorage }), d = store.get(location.hash.slice(1).split('/')[0]), { widthPx: w, heightPx: h } = d.source, m = 297 * 7.5 / w;
            const at = (x, y) => ({ x, y, e: 506000 + x * m, n: 312000 - y * m });
            d.source = { ...d.source, georef: 'calibrated', calibration: { grid: 'lks92', pairs: [at(0, 0), at(w, 0), at(w, h), at(0, h)], checks: [], residualM: 0 } };
            d.grid = { type: 'lks92', stepM: 200, simulation: { realScale: 5000, scale: 25000, anchor: { e: 506000, n: 311000 }, as: { e: 506000, n: 311000 } } };
            d.points = [[.05, .93], [.06, .07], [.5, .5], [.94, .08], [.95, .92]].map(([x, y], i) => ({ id: 'pt-' + i, name: ['S', 'KP1', 'KP2', 'KP3', 'F'][i], role: i ? i === 4 ? 'finish' : 'control' : 'start', symbol: i ? 'circle' : 'triangle', legend: '', code: '', notes: '', pos: { space: 'image', x: Math.round(x * w), y: Math.round(y * h) } }));
            d.routes = [{ id: 'rt-1', name: 'M', pointIds: d.points.map(x => x.id) }]; d.v = 4; store.save(d);
        });
        await page.reload(); await page.locator('.vce-point').first().waitFor(); await page.waitForTimeout(500);

        // Two fingers on the buttons over the map: the page itself keeps its size, so no button can end up off the screen.
        if (phone) {
            const cdp = await ctx.newCDPSession(page), b = await page.locator('.studio-quick button').first().boundingBox(), y = b.y + b.height / 2;
            const fingers = gap => [{ x: 195 - gap, y, id: 1 }, { x: 195 + gap, y, id: 2 }];
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers(30) });
            for (let g = 40; g <= 130; g += 10) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: fingers(g) }); await page.waitForTimeout(16); }
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(200);
            assert.equal(await page.evaluate(() => visualViewport.scale), 1, 'the page was enlarged instead of the map');
        }

        // Symbols: ticking the box changes nothing at once; then the size on the map follows the slider.
        await tab('Noformējums');
        const box = page.getByLabel('Kontrolpunktu simboli mērogojas kopā ar karti'); await box.waitFor({ state: 'attached' });
        if (!await box.isVisible()) await page.locator('.tool-panel').click();
        const wide = () => page.locator('.vce-point svg').first().evaluate(e => e.getBoundingClientRect().width), before = await wide();
        await box.check(); await page.locator('[name=seen-size]').waitFor();
        assert.ok(Math.abs(await wide() - before) <= 3, `symbols jumped from ${before} to ${await wide()}`);
        await page.locator('[name=seen-size]').fill('4'); await page.waitForTimeout(200);
        const small = await wide(); assert.ok(small < 25, 'small: ' + small);
        await page.locator('[name=seen-size]').fill('16'); await page.waitForTimeout(200);
        assert.ok(Math.abs(await wide() / small - 4) < .5, 'four times larger');
        assert.equal((await saved()).v, 8);
        // Lines off, but the route stays.
        const lines = { count: () => page.locator('.map-canvas path[stroke-dasharray]').evaluateAll(all => all.filter(x => x.getBBox().width > 1).length) }; assert.ok(await lines.count());
        await page.locator('.map-line-choice').getByLabel('Taisnes starp punktiem').uncheck(); assert.equal(await lines.count(), 0);
        assert.equal((await saved()).routes[0].pointIds.length, 5);
        await page.locator('.map-line-choice').getByLabel('Taisnes starp punktiem').check();
        // The participant map keeps the size, and a map with a grid colour can be handed over too.
        const handed = await page.evaluate(() => { const d = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]); d.look.gridColor = '#c00000';
            const { data } = routeMapParticipant.from({ schema: 'map.published', v: d.v, id: 'mv-1', snapshot: d }, { show: { points: true, names: true, route: true, grid: true } }); return [data.look.scaleAt === d.look.scaleAt, routeMapParticipant.toProject(data).v]; });
        assert.deepEqual(handed, [true, 8]);

        // Print: there is always a page. The scale stays until the leader chooses; one press shows the whole map.
        await tab('Druka');
        await page.getByRole('button', { name: 'Jauna dalībnieka karte' }).click();
        await page.locator('.map-tight').waitFor(); await page.locator('.map-sheet svg, .map-sheet canvas').first().waitFor();
        assert.equal((await saved()).printProfiles[0].extent.scale, 5000);
        assert.ok(await page.getByRole('button', { name: 'Izveidot PDF' }).isVisible());
        await page.locator('.map-tight').getByRole('button', { name: 'Visa karte lapā' }).click();
        await page.locator('.map-tight').waitFor({ state: 'detached' });
        const { extent, page: paper } = (await saved()).printProfiles[0];
        assert.ok(paper.orientation === 'landscape' && extent.scale > 7500 && extent.scale < 12000, JSON.stringify(extent));
        assert.equal(await page.getByText('Ārpus lapas').isVisible().catch(() => false), false);
        if (!phone) { const [pdf] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Izveidot PDF' }).click()]); assert.match(pdf.suggestedFilename(), /\.pdf$/); }
        assert.deepEqual(errors, []);
        await ctx.close();
    }
    console.log('map-remarks: OK');
};
