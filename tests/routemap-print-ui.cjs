'use strict';
// RouteMap drukas vide: node tests/routemap-print-ui.cjs. Dzinējs ir imitācija; īstu PDF izmēra tests/other-browsers/routemap-print.cjs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname;
    const file = name === '/apps/map/engine.js' ? path.join(root, 'tests/routemap-engine-stub.js') : path.join(root, decodeURIComponent(name));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
});
const DEVICES = { dators: { viewport: { width: 1280, height: 860 } }, telefons: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } };
(async () => {
    const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') });
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    try {
        for (const [device, options] of Object.entries(DEVICES)) {
            const context = await browser.newContext(options), page = await context.newPage(), errors = [];
            page.on('pageerror', e => errors.push(e.message));
            await page.goto('http://127.0.0.1:' + server.address().port + '/apps/map/index.html');
            await page.waitForFunction(() => typeof routeMapStore !== 'undefined' && Object.keys(sessionStorage).some(k => k.startsWith('route-map-preview:map:')));
            const id = await page.evaluate(() => {
                const store = routeMapStore.create({ storage: sessionStorage, prefix: 'route-map-preview:' });
                const id = Object.keys(sessionStorage).find(k => k.startsWith('route-map-preview:map:')).split(':').pop(), project = store.get(id);
                project.layers = project.layers.map(l => ({ ...l, opacity: .3 }));
                project.view = { center: { space: 'wgs84', lat: 56.97, lng: 24.12 }, zoom: 13 };
                project.routes.push({ ...project.routes[0], id: 'rt-otrs', name: 'Otrs', pointIds: project.routes[0].pointIds.slice(0, 2) });
                // Iestatījums no iepriekšējās versijas: stāvus lapa, piezīme un brīvs teksts datuma laukā, bez jaunajiem laukiem.
                const old = routeMapPrint.profile(project, 'instructor', 'pp-vecs', 'Vecā karte');
                old.page.orientation = 'portrait'; delete old.map; delete old.text.fields; old.layers = null;
                old.text.note = 'Veca piezīme'; old.text.date = 'sestdien';
                project.printProfiles = [old];
                store.save(project);
                window.plans = [];
                const plan = mapEngine.planPrint;
                mapEngine.planPrint = (given, profileId, ...rest) => {
                    const p = given.printProfiles.find(x => x.id === profileId), out = plan(given, profileId, ...rest);
                    window.plans.push(JSON.parse(JSON.stringify({ profile: p, layers: given.layers })));
                    // Divi punkti ir ārpus lapas, kad laukums ir pārvietots.
                    if (out.ok && p.extent.area === 'center') out.plan.warnings = [{ code: 'point-outside', ids: given.points.slice(0, 2).map(x => x.id), message: 'Ārpus lapas ir 2 punkti.' }];
                    return out;
                };
                return id;
            });
            await page.evaluate(id => { location.hash = '#' + id + '/print'; }, id);
            await page.locator('.stub-sheet').waitFor();
            const stored = () => page.evaluate(id => JSON.parse(sessionStorage.getItem('route-map-preview:map:' + id)), id);
            const profile = async () => (await stored()).printProfiles.at(-1), last = () => page.evaluate(() => window.plans.at(-1));
            const open = () => page.evaluate(() => { for (const d of document.querySelectorAll('.map-section')) d.open = true; });
            const press = name => page.getByRole('button', { name, exact: true }).click();
            const choice = name => page.locator('.map-print-side .map-field').filter({ has: page.getByText(name, { exact: true }) }).locator('select');
            const sheetBox = async () => { const b = await page.locator('.map-sheet').boundingBox(); return [b.width, b.height, b.y + await page.evaluate(() => scrollY)].map(Math.round); };

            // 9. un 14.: vecais iestatījums paliek, kāds bija; piezīme un datums ir rediģējami lauki.
            await open();
            assert.equal(await choice('Lapa').inputValue(), 'A4 portrait');
            assert.deepEqual(await page.locator('.map-text input:not([type=checkbox])').evaluateAll(all => all.map(x => [x.type, x.value])), [['text', 'sestdien'], ['text', 'Veca piezīme']]);
            // 10.: redaktora košums 0,3 drukā nepāriet arī vecajam iestatījumam.
            assert.ok((await last()).layers.every(l => l.opacity === 1));

            await press('Jauna dalībnieka karte');
            await open();
            assert.equal(await choice('Lapa').inputValue(), 'A4 landscape');
            assert.equal((await profile()).layers, null, 'jauna druka seko redaktoram');
            const shade = page.locator('.map-print-side input[type=range]');
            await shade.fill('0.6'); await shade.dispatchEvent('change');
            assert.deepEqual([(await profile()).map.opacity, (await stored()).printProfiles[0].map, (await stored()).layers[0].opacity], [.6, undefined, .3]);

            // 13.: virsraksts priekšskatījumā mainās rakstot; lauks un kursors paliek.
            const title = page.getByLabel('Virsraksts');
            await title.fill('Zieas'); await title.press('Home'); await title.press('ArrowRight'); await title.press('ArrowRight'); await title.press('ArrowRight');
            await title.pressSequentially('m');
            await page.waitForFunction(() => document.querySelector('.stub-sheet').textContent === 'Ziemas');
            await page.waitForFunction(id => JSON.parse(sessionStorage.getItem('route-map-preview:map:' + id)).printProfiles.at(-1).text.title === 'Ziemas', id);
            assert.deepEqual(await title.evaluate(x => [x === document.activeElement, x.selectionStart]), [true, 4]);

            // 14.: īsts datums un vairāki teksti; katram sava vieta, paslēpšana un izņemšana.
            await press('Pievienot datumu');
            assert.equal(await page.locator('[data-field=f1] input[type=date]').count(), 1);
            await page.locator('[data-field=f1] input[type=date]').fill('2026-12-31');
            await press('Pievienot tekstu'); await page.keyboard.type('Grupa A');
            await page.locator('[data-field=f2] select').selectOption('top-left');
            await press('Pievienot tekstu'); await page.keyboard.type('Lieks');
            await page.locator('[data-field=f2]').getByLabel('Rādīt lapā').uncheck();
            await page.getByRole('button', { name: 'Izņemt: Teksts 2' }).click();
            assert.deepEqual((await profile()).text.fields, [{ id: 'f1', kind: 'date', value: '2026-12-31', at: 'top-right', shown: true }, { id: 'f2', kind: 'text', value: 'Grupa A', at: 'top-left', shown: false }]);

            // 11.: teritorijai ir skaidrojums un savs maršruts; līniju redzamību tā nemaina, un mērogs paliek.
            await page.locator('[name=print-tips]').click(); await page.getByText('Lapas vidū ir izvēlētā maršruta punkti.').waitFor(); await page.locator('[name=print-tips]').click();
            await choice('Teritorijas maršruts').selectOption('rt-otrs');
            assert.deepEqual([(await profile()).extent.routeIds, (await profile()).routes.ids], [['rt-otrs'], []]);
            await page.getByLabel('Līnija: Otrs').check();
            await choice('Teritorija').selectOption('points');
            await page.locator('[name=print-tips]').click(); await page.getByText('arī tie, kas nav maršrutā').waitFor(); await page.locator('[name=print-tips]').click();
            await choice('Teritorija').selectOption('view');
            await page.locator('[name=print-tips]').click(); await page.getByText('pēdējā bija redzama kartes redaktora vidū').waitFor(); await page.locator('[name=print-tips]').click();
            assert.deepEqual([(await profile()).extent.viewCenter.lat, (await profile()).extent.scale, (await profile()).routes.ids], [56.97, 25000, ['rt-otrs']]);

            // 15. un 16.: viens paziņojums virs lapas, lapa nekust; atiestata tikai vietu.
            const before = await profile(), place = await sheetBox(), reset = page.getByRole('button', { name: 'Atiestatīt novietojumu' });
            assert.ok(await reset.isDisabled());
            for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Pārvietot laukumu pa labi' }).click();
            assert.equal(await page.getByText('Ārpus lapas ir 2 punkti', { exact: true }).count(), 1);
            assert.deepEqual(await sheetBox(), place, 'paziņojums nedrīkst nobīdīt lapu');
            await page.locator('[name=print-tips]').click(); await page.getByText('Teritorija ir pārvietota ar roku.').waitFor(); await page.locator('[name=print-tips]').click();
            await page.getByText('Rādīt punktus').click();
            assert.equal(await page.locator('.map-outside details button').count(), 2);
            assert.deepEqual(await profile(), before, 'līdz atbildei projekts nemainās');
            await page.getByRole('button', { name: 'Saglabāt kartē' }).click();
            const centre = (await profile()).extent.center;
            await page.locator('.map-outside details button').first().click();
            await page.getByRole('button', { name: 'Saglabāt kartē' }).click();
            assert.notDeepEqual((await profile()).extent.center, centre);
            await page.getByRole('button', { name: 'Paslēpt paziņojumu' }).click();
            assert.ok(await page.locator('.map-outside').isHidden());
            await reset.click();
            assert.deepEqual(await profile(), before);
            await page.getByRole('button', { name: 'Pārvietot laukumu pa labi' }).click();
            await page.locator('.map-outside').waitFor();
            await reset.click();
            await page.locator('.map-outside').waitFor({ state: 'hidden' });

            // 17.: poga sauc savu nākamo darbību; mērogs nemainās.
            if (device === 'dators') {
                await page.getByRole('button', { name: 'Lapu', exact: true }).click();
                await page.getByRole('button', { name: 'Tuvināt lapu' }).click();
                await page.getByRole('button', { name: 'Ietilpināt lapu logā' }).click();
                await page.getByRole('button', { name: 'Karti', exact: true }).click();
                assert.deepEqual(await profile(), before);
            }
            // PDF lejupielādējas pats; otras pogas nav, un lapa paliek savā vietā. Tikko ievadītais tekstā jau ir iekšā.
            await title.fill('Pēdējais');
            const [file] = await Promise.all([page.waitForEvent('download'), press('Izveidot PDF')]);
            assert.match(file.suggestedFilename(), /\.pdf$/);
            assert.equal((await profile()).text.title, 'Pēdējais');
            await page.getByText('PDF ir gatavs.').waitFor();
            assert.equal(await page.getByText('Lejupielādēt PDF').count(), 0);
            assert.deepEqual(await sheetBox(), place);

            // Aprobācija 27, 4.: redaktorā nomainīta karte mainās arī drukā; savi slāņi paliek, un tas ir redzams.
            const printed = async () => (await last()).layers.filter(l => l.visible).map(l => l.id), same = page.getByLabel('Tie paši, kas redaktorā'), notice = page.locator('.map-own-layers');
            const base = async layer => { // tas pats, ko dara slāņu izvēle redaktorā, un atkal uz druku
                const tab = name => page.locator('.map-tabs').getByRole('link', { name, exact: true }).click();
                await tab('Karte');
                await page.getByRole('button', { name: 'Slāņi', exact: true }).click();
                await page.getByRole('radio', { name: layer === 'base-a' ? 'Parauga karte' : 'Otra karte' }).check();
                await tab('Druka');
                await page.locator('.stub-sheet').waitFor();
                await page.locator('.map-print-side select').first().selectOption((await profile()).id);
                await open();
            };
            await base('base-b');
            assert.equal((await printed())[0], 'base-b');
            assert.deepEqual([await same.isChecked(), await notice.count()], [true, 0]);
            await same.uncheck();
            assert.equal(await notice.count(), 0, 'saraksts ir savs, bet pagaidām tāds pats');
            await base('base-a');
            assert.equal((await printed())[0], 'base-b', 'apzināti izvēlētie slāņi paliek');
            assert.match(await notice.innerText(), /Šai drukai ir savi kartes slāņi: Otra karte.*Redaktorā ir: Parauga karte/s);
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
            await press('Lietot redaktora slāņus');
            assert.deepEqual([(await profile()).layers, (await printed())[0], await notice.count()], [null, 'base-a', 0]);

            // Izdotajā versijā redaktora skata nav, bet lapa paliek tā pati.
            await page.evaluate(id => { const version = routeMapStore.create({ storage: sessionStorage, prefix: 'route-map-preview:' }).publish(id); location.hash = '#version/' + version.id + '/participant'; }, id);
            await page.getByText('Izmaiņas šeit attiecas tikai uz šo izdruku.').waitFor();
            assert.deepEqual((await last()).profile.extent, before.extent);
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
            assert.deepEqual(errors, []);
            await context.close();
            console.log('routemap-print-ui: ' + device + ' OK');
        }
    } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
