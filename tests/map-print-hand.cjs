'use strict';
// Drukas lapā karti velk un tālummaina, bet pati lapa stāv uz vietas. Īstais dzinējs, zīmēti kartes gabali.
const assert = require('node:assert/strict');
const path = require('node:path');
const { run } = require('./map-flow.cjs');
const shots = process.env.MAP_SHOTS;

module.exports = async ({ browser, site }) => {
    for (const [name, options] of [['dators', { viewport: { width: 1366, height: 768 } }], ['telefons', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]].filter(([x]) => !process.env.MAP_ONLY || x === process.env.MAP_ONLY)) {
        const context = await browser.newContext(options), page = await context.newPage(), errors = [], phone = name === 'telefons';
        let asked = 0;
        context.setDefaultTimeout(12000);
        page.on('pageerror', e => errors.push(e.message));
        page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) errors.push(m.text()); });
        await context.route(url => /\/\d+\/\d+\/\d+(\.png)?$/.test(url.pathname) && url.hostname !== '127.0.0.1', async route => {
            asked++;
            const [, x, y] = new URL(route.request().url()).pathname.match(/(\d+)\/(\d+)(?:\.png)?$/), dark = (+x + +y) % 2;
            await route.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${dark ? '#cfe3c0' : '#f1ecdf'}"/><text x="20" y="140" font-size="44" fill="#567">${x % 1000}/${y % 1000}</text></svg>` });
        });
        const look = async step => { if (shots) await page.screenshot({ path: path.join(shots, `roka-${name}-${step}.png`) }); };
        const press = label => page.getByRole('button', { name: label, exact: true }).click();
        const saved = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
        const calm = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 30)))));
        // Lapa uz ekrāna, kāda flīze, līnijas un skaitļi.
        const state = () => page.evaluate(() => {
            const svg = document.querySelector('.map-sheet svg'), r = svg.getBoundingClientRect(), k = r.width / svg.viewBox.baseVal.width, box = n => { const b = n.getBoundingClientRect(); return [b.x, b.y, b.width]; };
            return { page: [r.x, r.y, r.width, r.height], k, tiles: Object.fromEntries([...svg.querySelectorAll('[data-print-map]')].map(n => [n.getAttribute('href'), box(n)])),
                texts: [...svg.querySelectorAll('text')].map(n => [n.textContent, +n.getAttribute('x'), +n.getAttribute('y')]) };
        });
        const same = (a, b, what, by = 1) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) <= by, `${what}: ${a} / ${b}`));
        // Vertikālo līniju skaitļi augšā: vieta mm pēc nosaukuma.
        const tops = s => Object.fromEntries(s.texts.filter(([t, , y]) => /^\d\d$/.test(t) && y < 25).map(([t, x]) => [t, x]));
        const placeAt = async (x, y) => page.evaluate(([x, y]) => {
            const d = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]), { plan } = mapEngine.planPrint(d, d.printProfiles[0].id, {}), r = document.querySelector('.map-sheet svg').getBoundingClientRect(), k = plan.page.widthMm / r.width;
            return { ...mapEngine.pagePlace(plan)({ x: (x - r.x) * k, y: (y - r.y) * k }), scale: plan.scale };
        }, [x, y]);
        try {
            await page.goto(site + 'routemap/');
            await press('Jauna karte'); await press('Izveidot');
            await page.locator('.map-canvas .leaflet-tile-pane').waitFor({ state: 'attached' });
            const editor = page.url();
            await page.goto(editor.replace(/(#[^/]*).*$/, '$1/print'));
            await press('Jauna dalībnieka karte');
            await page.locator('.map-sheet svg').waitFor();
            await page.waitForTimeout(700);
            await page.locator('.map-sheet').scrollIntoViewIfNeeded();
            const start = await state(), revision = (await saved()).revision, asks = asked;
            const [px, py, pw, ph] = start.page, cx = px + pw * .5, cy = py + ph * .45;
            if (!phone) {
                // Vilkšana: katrā solī lapa stāv, bet flīzes un režģa skaitļi iet līdzi pelei.
                await page.mouse.move(cx, cy); await page.mouse.down();
                for (const [dx, dy] of [[30, 10], [70, 40], [-60, 25]]) {
                    await page.mouse.move(cx + dx, cy + dy); await calm();
                    const now = await state();
                    same(now.page, start.page, 'the page stands still', .01);
                    const [href, at] = Object.entries(start.tiles)[0];
                    same(now.tiles[href], [at[0] + dx, at[1] + dy, at[2]], 'a tile follows the mouse');
                    const a = tops(start), b = tops(now), common = Object.keys(a).filter(t => t in b);
                    assert.ok(common.length > 2 && common.every(t => Math.abs((b[t] - a[t]) * start.k - dx) < 1.5), JSON.stringify([a, b]));
                    assert.deepEqual(now.texts.filter(([t]) => /uzdevums|Mērogs/.test(t)), start.texts.filter(([t]) => /uzdevums|Mērogs/.test(t)), 'the title and the table stay');
                }
                assert.equal(asked, asks, 'nothing is downloaded while dragging');
                assert.equal((await saved()).revision, revision);
                await look('velk');
                const during = await state();
                await page.mouse.up(); await calm();
                const after = await state();
                same(after.page, start.page, 'the page after the drag', .01);
                const [h] = Object.keys(during.tiles).filter(x => x in after.tiles);
                same(after.tiles[h], during.tiles[h], 'nothing jumps on release');
                // Līdz atbildei projekts nemainās; «Nē» jautājumu noņem, bet izdruka paliek, kā to redz.
                await page.getByText('Vai šo vietu un mērogu saglabāt arī kartē?').waitFor();
                assert.equal((await saved()).revision, revision);
                await press('Nē, tikai šai izdrukai');
                await page.getByText('Tikai šai izdrukai; karte nav mainīta.').waitFor();
                same((await state()).page, start.page, 'the page after the answer', .01);
                // Cita iestatījuma maiņa pārvietojumu nesaglabā un nepazaudē.
                await page.getByText('Kas redzams kartē').click(); await page.getByLabel('Mēroga josla').uncheck();
                assert.deepEqual([(await saved()).printProfiles[0].extent.area, (await saved()).printProfiles[0].legend.scaleBar], ['route', false]);
                same((await state()).tiles[h], during.tiles[h], 'the map stays where it was dragged');
                await page.goto(editor); await page.locator('.map-canvas').waitFor(); await page.goBack(); await page.locator('.map-sheet svg').waitFor();
                same((await state()).tiles[h], during.tiles[h], 'and after a visit to the map');
                await page.waitForTimeout(500);
                await press('Saglabāt kartē');
                assert.equal((await saved()).printProfiles[0].extent.area, 'center');
                await page.locator('.map-keep:empty').waitFor({ state: 'attached' });
                await page.waitForTimeout(500);
                await look('atlaista');

                // Rullītis: vieta zem peles paliek, mērogs iet pa apaļiem skaitļiem, vairāki soļi ir viena izmaiņa.
                const rev = (await saved()).revision, mx = px + pw * .7, my = py + ph * .35, held = await placeAt(mx, my);
                await page.mouse.move(mx, my);
                for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, -120); await calm(); same((await state()).page, start.page, 'the page while zooming', .01); }
                assert.equal(await page.locator('.map-scale-now').innerText(), '1:12\u00a0500');
                await look('tuvina');
                await page.waitForTimeout(600);
                assert.equal((await saved()).printProfiles[0].extent.scale, 25000);
                await press('Saglabāt kartē');
                const near = await placeAt(mx, my), zoomed = await saved();
                assert.equal(near.scale, 12500);
                assert.ok(Math.hypot(near.e - held.e, near.n - held.n) < 8, JSON.stringify([held, near]));
                assert.equal(zoomed.revision, rev + 1, 'three notches are one step');
                same((await state()).page, start.page, 'the page after zooming', .01);
                await page.waitForTimeout(500);
                await look('tuvinata');
                // Sadaļā «Karte» ir tā pati vieta un mērogs.
                const lap = await page.evaluate(() => { const d = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]); return mapEngine.planPrint(d, d.printProfiles[0].id, {}).plan.center; });
                await page.goto(editor); await page.locator('.map-canvas .leaflet-tile-pane').waitFor({ state: 'attached' }); await page.waitForTimeout(500);
                assert.match(await page.locator('.studio-quick').innerText(), /1:12\s500/);
                const { center } = (await saved()).view;
                assert.ok(Math.abs(center.lat - lap.lat) < 2e-4 && Math.abs(center.lng - lap.lng) < 2e-4, JSON.stringify([center, lap]));
                await look('karte');
                await page.goBack(); await page.locator('.map-sheet svg').waitFor(); await page.waitForTimeout(400);

                // Slēdzis «Lapu»: rullītis, vilkšana un bultiņas kustina lapu ekrānā, izdruka un projekts nemainās.
                const whole = await state();
                await press('Lapu');
                same((await state()).page, whole.page, 'the switch itself moves nothing', .01);
                await page.mouse.move(mx, my); await page.mouse.wheel(0, -240); await calm();
                const big = await state(), grew = big.page[2] / whole.page[2];
                assert.ok(grew > 1.2, 'the whole page is larger');
                assert.ok(Math.abs((mx - big.page[0]) / big.page[2] - (mx - whole.page[0]) / whole.page[2]) < .005, 'the place under the mouse stays');
                assert.deepEqual(big.texts, whole.texts, 'the printout is the same');
                await look('lapa');
                await page.mouse.down(); await page.mouse.move(mx - 90, my - 40, { steps: 3 }); await page.mouse.up(); await calm();
                same((await state()).page, [big.page[0] - 90, big.page[1] - 40, big.page[2], big.page[3]], 'the page follows the mouse', 1.5);
                await press('Pārvietot lapu pa labi');
                same((await state()).page, [big.page[0] - 10, big.page[1] - 40, big.page[2], big.page[3]], 'and the arrows', 1.5);
                // Palielinātā lapā karti var kustināt tālāk.
                await press('Karti');
                const close = await state();
                await page.mouse.move(mx, my); await page.mouse.down(); await page.mouse.move(mx + 40, my, { steps: 3 }); await page.mouse.up(); await calm();
                same((await state()).page, close.page, 'the enlarged page stays while the map moves', 1);
                await page.getByRole('button', { name: /Atiestatīt novietojumu/ }).click();
                await press('Lapu'); await press('Ietilpināt lapu logā');
                same((await state()).page, whole.page, 'back in the window', 1);
                // Arī nepalielinātu lapu var pabīdīt.
                await page.mouse.move(mx, my); await page.mouse.down(); await page.mouse.move(mx + 60, my + 30, { steps: 3 }); await page.mouse.up(); await calm();
                same((await state()).page, [whole.page[0] + 60, whole.page[1] + 30, whole.page[2], whole.page[3]], 'a page that fits can be moved too', 1.5);
                await press('Ietilpināt lapu logā'); await press('Karti');
                assert.equal((await saved()).revision, rev + 1);
                // Virs lapas malas rullītis mērogu nemaina.
                await page.mouse.move(px + 8, py + ph - 8); await page.mouse.wheel(0, -120); await page.waitForTimeout(450);
                assert.equal((await saved()).revision, rev + 1);
            } else {
                await press('Vilkt ar pirkstu');
                await page.locator('.map-sheet').evaluate(n => n.scrollIntoView({ block: 'center' }));
                const cdp = await context.newCDPSession(page), { page: [x0, y0, w, hh] } = await state(), x = x0 + w / 2, y = y0 + hh * .45, held = await placeAt(x, y);
                const touch = (type, ...at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) });
                await touch('touchStart', [x, y]); await touch('touchMove', [x + 40, y + 20]); await calm();
                same((await state()).page, [x0, y0, w, hh], 'the page under a finger', .5);
                await touch('touchEnd');
                await calm(); await press('Saglabāt kartē'); await page.locator('.map-sheet').evaluate(n => n.scrollIntoView({ block: 'center' }));
                same((await state()).page, [x0, y0, w, hh], 'the page after saving', 1);
                const moved = await placeAt(x + 40, y + 20);
                assert.ok(Math.hypot(moved.e - held.e, moved.n - held.n) < 30, JSON.stringify([held, moved]));
                // Divi pirksti divreiz plašāk: 1:25 000 → 1:12 500.
                await touch('touchStart', [x - 40, y]); await touch('touchStart', [x - 40, y], [x + 40, y]);
                for (const d of [50, 60, 70, 80]) await touch('touchMove', [x - d, y], [x + d, y]);
                await calm();
                await look('pirksti');
                same((await state()).page, [x0, y0, w, hh], 'the page under two fingers', .5);
                await touch('touchEnd'); await calm(); await press('Saglabāt kartē');
                assert.equal((await saved()).printProfiles[0].extent.scale, 12500);
                assert.equal(await page.evaluate(() => visualViewport.scale), 1);
            }
            // Pogas, atiestatīšana un PDF.
            await press('Attālināt karti lapā'); await press('Saglabāt kartē');
            assert.equal((await saved()).printProfiles[0].extent.scale, 15000);
            await press('Tuvināt karti lapā'); await press('Saglabāt kartē');
            assert.equal((await saved()).printProfiles[0].extent.scale, 12500);
            await page.waitForTimeout(400);
            await look('pogas');
            await page.getByRole('button', { name: /Atiestatīt novietojumu/ }).click();
            const { extent } = (await saved()).printProfiles[0];
            assert.deepEqual([extent.area, extent.scale, extent.fromScale], ['route', 25000, undefined], 'the reset brings back the place and the scale');
            assert.deepEqual(errors, []);
        } catch (e) { await look('kluda'); throw e; } finally { await context.close(); }
    }
    console.log('map-print-hand: OK');
};
if (require.main === module) run(module.exports);
