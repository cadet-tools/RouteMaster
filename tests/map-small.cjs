'use strict';
// The owner's own map (5.19.496): a picture of 1.4 × 0.8 km inside a white page with a title and a scale bar. Printed at the usual
// 1:25 000 it was 5.6 cm wide and nothing said so. Now the studio offers it as large as the page allows, with a 4 cm grid square.
const assert = require('node:assert/strict');

const picture = () => {
    const k = Object.assign(document.createElement('canvas'), { width: 1428, height: 1010 }), g = k.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 1428, 1010); g.fillStyle = '#f7b26a'; g.fillRect(46, 60, 1340, 766);
    g.fillStyle = '#333'; for (let i = 0; i < 200; i++) g.fillRect(60 + i * 97 % 1290, 70 + i * 53 % 730, 14, 10);
    g.fillStyle = '#000'; g.font = '28px sans-serif'; g.fillText('Izdruka', 660, 44); g.font = '17px sans-serif'; g.fillText('01.01.2026.', 48, 856); g.fillText('0       70       140          280 m', 1050, 868); g.fillRect(1054, 880, 280, 2);
    return k.toDataURL();
};

module.exports = async ({ browser, site }) => {
    for (const phone of [false, true]) {
        const ctx = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: 'dark' } : { viewport: { width: 1366, height: 900 } });
        ctx.setDefaultTimeout(12000); await ctx.route(/^https:\/\//, route => route.abort());
        // A big map takes a while to read from the device; the window must wait for it (5.19.498 showed the grid without the map).
        await ctx.addInitScript(() => { const get = IDBObjectStore.prototype.get, on = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess'); IDBObjectStore.prototype.get = function (...a) { const r = get.apply(this, a); Object.defineProperty(r, 'onsuccess', { configurable: true, get() { return on.get.call(this); }, set(f) { on.set.call(this, f && function (e) { setTimeout(() => f.call(r, e), 1500); }); } }); return r; }; });
        const page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
        const saved = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
        await page.goto(site + 'routemap/');
        const buffer = Buffer.from((await page.evaluate(picture)).split(',')[1], 'base64');
        await page.getByRole('button', { name: 'Jauna karte', exact: true }).click();
        const dialog = page.getByRole('dialog'); await dialog.locator('select').first().selectOption('file'); await dialog.locator('input[type=file]').setInputFiles({ name: 'karte.png', mimeType: 'image/png', buffer });
        await dialog.getByRole('button', { name: 'Izveidot', exact: true }).click(); await page.locator('.map-canvas').waitFor(); await page.waitForTimeout(600);
        await page.evaluate(() => {
            const store = routeMapStore.create({ storage: localStorage }), d = store.get(location.hash.slice(1).split('/')[0]), { widthPx: w, heightPx: h } = d.source, m = 1000 / 956 * 1428 / w, a = .007;
            const at = (x, y) => ({ x, y, e: 509763 + (x * Math.cos(a) + y * Math.sin(a)) * m, n: 312560 + (x * Math.sin(a) - y * Math.cos(a)) * m });
            d.source = { ...d.source, georef: 'calibrated', calibration: { grid: 'lks92', pairs: [at(0, 0), at(w, 0), at(w, h), at(0, h)], checks: [], residualM: 0, gridArea: { x: 46, y: 60, w: 1340, h: 766 } } }; d.grid = { type: 'lks92', stepM: 1000 }; store.save(d);
        });
        await page.reload(); await page.waitForTimeout(600);
        await page.locator('.map-tabs a', { hasText: 'Druka' }).click(); await page.getByRole('button', { name: 'Jauna dalībnieka karte' }).click();
        const choice = page.locator('.fit-dialog'), option = id => choice.locator(`[data-variant=${id}]`); await choice.waitFor();
        const drawn = async () => { await page.waitForFunction(() => { const all = [...document.querySelectorAll('.fit-dialog .fit-real')]; return all.length && all.every(x => x.querySelector('image[href^="data:"]')); }); };
        await drawn();
        const first = (await saved()).printProfiles[0]; assert.ok(first.extent.scale < 25000, 'the first page is already larger than 1:25 000');
        assert.match(await choice.innerText(), /karte aizņem tikai mazu daļu lapas/); assert.match(await choice.innerText(), /tukšas malas/);
        assert.deepEqual(await choice.locator('[data-variant]').evaluateAll(all => all.map(x => [x.dataset.variant, !!x.querySelector('.fit-reader.is-off'), x.classList.contains('is-best')])), [['fitted', false, false], ['real', false, true], ['part', false, false]]);
        assert.match(await option('fitted').innerText(), /Lapā ir visa karte/); assert.match(await option('real').innerText(), /gandrīz visa karte: gar malām nogriežas līdz \d mm/);
        if (!phone) for (const height of [900, 720]) { await page.setViewportSize({ width: 1366, height }); await page.waitForTimeout(150); assert.ok(await choice.evaluate(x => [...x.querySelectorAll('.fit-card>button')].every(b => b.getBoundingClientRect().bottom <= x.getBoundingClientRect().bottom) && x.getBoundingClientRect().width < 1170), 'all choices are visible without scrolling'); }
        assert.equal((await saved()).source.calibration.mapCrop, undefined, 'nothing is cropped before the choice');
        // Without the crop the whole map with real coordinates leaves the page half empty: it stays in the list, says so and is not recommended.
        await page.evaluate(() => { const real = routeMapCrop.find; routeMapCrop.find = async () => null; window.findAgain = () => { routeMapCrop.find = real; }; });
        await choice.getByRole('button', { name: 'Aizvērt' }).click(); await choice.waitFor({ state: 'detached' }); await page.getByRole('button', { name: 'Pielāgot karti lapai' }).first().click(); await choice.waitFor();
        assert.deepEqual(await choice.locator('[data-variant]').evaluateAll(all => all.map(x => [x.dataset.variant, /pustukša/.test(x.innerText)])), [['fitted', false], ['real', true], ['part', false]]); assert.equal(await choice.locator('.is-best').getAttribute('data-variant'), 'fitted'); await page.evaluate(() => findAgain());
        // Every visit to the print page asks again while the map does not fit; within a visit a closed window stays closed.
        for (const back of [() => page.reload(), async () => { await page.locator('.map-tabs a', { hasText: 'Karte' }).click(); await page.waitForTimeout(400); await page.locator('.map-tabs a', { hasText: 'Druka' }).click(); }]) {
            await choice.getByRole('button', { name: 'Aizvērt' }).click(); await choice.waitFor({ state: 'detached' });
            await page.getByLabel('Drukas iestatījums').selectOption({ index: 0 }); await page.waitForTimeout(700); assert.equal(await choice.count(), 0); await back(); await choice.waitFor(); await drawn();
        }
        // The guide hidden in the corner does not stop the question; an open guide card is not interrupted: the question comes once the card is hidden.
        const steps = { q: ['map-print'], i: 0, s: 1 };
        for (const hide of [true, false]) {
            await choice.getByRole('button', { name: 'Aizvērt' }).click(); await choice.waitFor({ state: 'detached' });
            await page.evaluate(v => sessionStorage.setItem('route-suite:guide-tour', JSON.stringify(v)), { ...steps, hide }); await page.reload();
            await page.locator(hide ? '[data-rg=unhide]' : '[data-rg=hide]').waitFor();
            if (!hide) { await page.waitForTimeout(1200); assert.equal(await choice.count(), 0); await page.locator('[data-rg=hide]').click(); }
            await choice.waitFor(); await drawn();
        }
        await page.evaluate(() => sessionStorage.removeItem('route-suite:guide-tour')); await page.reload(); await choice.waitFor(); await drawn();
        // Every scale of the coordinate reader: the square, the grid and the words on the page follow the choice.
        for (const [scale, cm, by] of [[50000, "2 × 2 cm", 10], [100000, "1 × 1 cm", 20], [25000, "4 × 4 cm", 5]]) {
            await choice.locator(`[data-reader="${scale}"]`).click(); await choice.locator(`[data-reader="${scale}"][aria-pressed=true]`).waitFor(); await drawn();
            assert.match(await choice.innerText(), new RegExp(cm)); assert.equal(await choice.locator('.is-off').count(), 0); assert.ok(await choice.evaluate(x => x.scrollWidth <= x.clientWidth + 1));
            assert.match(await option('real').innerText(), new RegExp('nolasījumu dali ar ' + by)); assert.match(await option('fitted').innerText(), new RegExp('skalu 1:' + (scale / 1000) + '\\s000\\s'));
        }
        const before = await page.evaluate(() => JSON.stringify({ ...localStorage }));
        for (const [scale, step] of [[100000, 50], [50000, 100]]) {
            await choice.locator(`[data-reader="${scale}"]`).click(); await option('real').getByRole('button', { name: 'Izvēlēties šo' }).click(); await choice.waitFor({ state: 'detached' }); await page.waitForTimeout(500);
            const q = (await saved()).printProfiles[0]; assert.deepEqual([q.extent.scale, q.grid.stepM, q.grid.reader], [5000, step, scale]);
            assert.match((await page.locator('.map-sheet svg text').allTextContents()).join('|'), new RegExp('1:' + (scale / 1000) + ' 000, dalīt ar ' + scale / 5000));
            await page.getByRole('button', { name: 'Pielāgot karti lapai' }).first().click(); await choice.waitFor(); assert.equal(await choice.locator('[aria-pressed=true][data-reader]').getAttribute('data-reader'), String(scale));
        }
        await page.evaluate(all => { localStorage.clear(); Object.assign(localStorage, JSON.parse(all)); }, before); await page.reload(); await choice.waitFor(); await drawn();
        // Closed with the cross, it opens again from the button above the page, as often as needed.
        const content = () => choice.evaluate(x => x.innerText.replace(/\s+/g, ' ')), byItself = await content();
        for (let i = 0; i < 2; i++) { await choice.getByRole('button', { name: 'Aizvērt' }).click(); await choice.waitFor({ state: 'detached' }); const again = page.getByRole('button', { name: 'Pielāgot karti lapai' }).first(); await page.waitForTimeout(300); assert.ok(await again.isVisible()); await again.click(); await choice.waitFor(); assert.equal(await content(), byItself, 'the same options as when it opened by itself'); }
        await option('real').getByRole('button', { name: 'Izvēlēties šo' }).click(); await choice.waitFor({ state: 'detached' }); await page.waitForTimeout(500);
        const d = await saved(), p = d.printProfiles[0]; assert.deepEqual([p.extent.scale, p.grid.stepM, d.grid.simulation], [5000, 200, undefined]);
        // Without the title above and the scale bar below, but with the whole map.
        const c = d.source.calibration.mapCrop, k = d.source.widthPx / 1428; assert.ok(Math.abs(c.x / k - 46) < 8 && Math.abs(c.y / k - 60) < 8 && Math.abs(c.w / k - 1340) < 16 && Math.abs(c.h / k - 766) < 16, JSON.stringify(c));
        const numbers = (await page.locator('.map-sheet svg text').allTextContents()).filter(x => /^\d+$/.test(x) && x !== '0' && x !== '200'); assert.ok(numbers.includes('100') && numbers.every(x => x.length === 3), numbers.join());
        assert.equal(await page.getByText('drukas tiesības').count(), 0);
        // Explanations wait behind one button instead of lying around the page.
        const tips = page.locator('.map-tips'), ask = page.locator('[name=print-tips]'); assert.equal(await tips.isVisible(), false); await ask.click(); assert.match(await tips.innerText(), /Kustini karti vai lapu[^]*Faktiskais izmērs/);
        assert.ok(await tips.evaluate(x => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })); await page.keyboard.press('Escape'); assert.equal(await tips.isVisible(), false);
        await ask.click(); assert.doesNotMatch(await tips.innerText(), /object/); await ask.click();
        // Columns or a list: the leader chooses and the choice stays.
        if (!phone) { const columns = () => tips.locator('ol').evaluate(x => getComputedStyle(x).gridTemplateColumns.split(' ').length); await ask.click(); assert.equal(await columns(), 2); await tips.getByRole('button', { name: 'Saraksts' }).click(); assert.equal(await columns(), 1); await ask.click(); await ask.click(); assert.equal(await columns(), 1); await tips.getByRole('button', { name: 'Kolonnas' }).click(); assert.equal(await columns(), 2); await ask.click(); }
        // Every tip can be pressed: it shows the movement or the place on the page itself.
        const press = async name => { await ask.click(); await tips.getByRole('button', { name }).click(); assert.equal(await tips.isVisible(), false); };
        await press(/Kustini karti/); await page.locator('.map-pull').waitFor(); assert.ok(await page.locator('.map-modes.is-here').count());
        await press(/Kā drukāt/); assert.match(await page.locator('.is-here:focus').innerText(), /PDF/);
        await press(/Kas ir lapas vidū/); assert.ok(await page.locator('[data-key=page] .is-here select').isVisible());
        await press(/Karte un slāņi/); assert.ok(await page.locator('.look-slider.is-here').isVisible());
        await press(/Mērogs un koordinātu/); await choice.waitFor(); await choice.getByRole('button', { name: 'Aizvērt' }).click(); await choice.waitFor({ state: 'detached' });
        assert.equal(await page.getByRole('button', { name: 'Iestatīt mērogu 1:25 000' }).count(), 0);
        // The map has a red box around the grid, but on paper the lines and numbers reach the page frame; the leader can keep them on the map.
        const onFrame = () => page.evaluate(() => { const d = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]), p = Object.assign(d.printProfiles[0].extent, { scale: 12500 }) && d.printProfiles[0], { plan } = mapEngine.planPrint(d, p.id), f = plan.frame, all = plan.items.filter(i => i.kind === 'grid-label'); return [all.length > 4, all.every(({ x, y }) => Math.min(Math.abs(x - f.x), Math.abs(x - f.x - f.w), Math.abs(y - f.y), Math.abs(y - f.y - f.h)) < .01)]; });
        assert.deepEqual(await onFrame(), [true, true]);
        const settings = () => page.locator('.map-section[data-key=page]').evaluate(x => { x.open = true; }); await settings();
        const place = page.getByLabel('Režģis ir'), box = (await saved()).source.calibration.gridArea; assert.equal(await place.inputValue(), 'page');
        await place.selectOption('area'); await page.waitForTimeout(300); assert.equal((await onFrame())[1], false);
        await place.selectOption('map'); await page.waitForTimeout(300); assert.equal((await onFrame())[1], false);
        await place.selectOption('page'); await page.waitForTimeout(300); assert.deepEqual([await onFrame(), (await saved()).source.calibration.gridArea], [[true, true], box]);
        // “Whole map on the page” shows the options instead of a page the reader does not fit, and once the map fits, nothing opens by itself.
        await page.reload(); await page.locator('.map-sheet svg').waitFor(); await page.waitForTimeout(500); assert.equal(await choice.count(), 0); await settings();
        await page.locator('[name=whole-map]').click(); await choice.waitFor(); assert.ok(await choice.evaluate(x => x.scrollWidth <= x.clientWidth + 1));
        assert.deepEqual(errors, []); await ctx.close();
    }
    console.log('map-small: OK');
};
