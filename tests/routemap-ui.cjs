'use strict';
// RouteMap saskarne pārlūkā: node tests/routemap-ui.cjs [ekrānuzņēmumu mape]. Tikai izdomāti dati, bez tīkla.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..'), shots = process.argv[2];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname;
    // Dzinējs nav šajā repozitorijā; tests vienmēr lieto imitāciju.
    const file = name === '/apps/map/engine.js' ? path.join(root, 'tests/routemap-engine-stub.js') : path.join(root, decodeURIComponent(name));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
});
(async () => {
    const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') });
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const base = 'http://127.0.0.1:' + server.address().port + '/apps/map/index.html';
    try {
        for (const [name, options] of [['dators', { viewport: { width: 1200, height: 850 }, colorScheme: 'light' }], ['telefons', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true }]]) {
            const context = await browser.newContext(options);
            // Kā WebKit privātajā logā: IndexedDB nepieņem Blob, tikai baitus.
            await context.addInitScript(() => {
                const put = IDBObjectStore.prototype.put, holds = v => v instanceof Blob || !!v && typeof v === 'object' && Object.values(v).some(x => x instanceof Blob);
                IDBObjectStore.prototype.put = function (value, key) {
                    if (window.stubStoreBroken || !window.stubOldBlob && holds(value)) throw new DOMException('BlobURLs are not yet supported', 'DataCloneError');
                    return put.call(this, value, key);
                };
            });
            const page = await context.newPage(), errors = [];
            page.on('pageerror', e => errors.push(e.message));
            page.on('console', m => m.type() === 'error' && errors.push(m.text()));
            const look = async step => {
                assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' ' + step + ': horizontāla pārplūde');
                if (shots) await page.screenshot({ path: path.join(shots, name + '-' + step + '.png'), fullPage: true });
            };
            const press = text => page.getByRole('button', { name: text, exact: true }).click();
            const tab = async text => {
                const link = page.locator('.map-tabs').getByRole('link', { name: text, exact: true });
                await link.click();
                // Skatu pārzīmē pēc klikšķa; līdz tam redzams vēl iepriekšējais panelis.
                await page.locator('.map-tabs a[aria-current=page]', { hasText: text }).waitFor();
            };
            const said = text => page.locator('.map-status', { hasText: text }).waitFor();
            await page.goto(base);
            await look('biblioteka');

            // Saglabāšana un pārlāde.
            await page.getByRole('link', { name: 'Meža aplis, 6 posmi' }).click();
            // Karte: likšana, automātiskais nosaukums, vilkšana, atsaukšana un dzīvie aprēķini.
            const canvas = page.locator('.map-canvas'), dots = page.locator('.stub-point');
            await dots.nth(6).waitFor();
const count = n => page.waitForFunction(n => document.querySelectorAll('.stub-point').length === n, n);
            const panel = async open => { await page.locator('.studio').waitFor(); if (await page.locator('.studio-panel').isVisible() !== open) await press('Panelis'); };
            await press('Likt punktus');
            await page.getByText('Klikšķini kartē: nākamais ir KP6').waitFor();
            const box = await canvas.boundingBox();
            await canvas.click({ position: { x: box.width * .5, y: box.height * .38 } });
            await count(8);
            // Josla visu laiku pasaka, cik pievienots, kas būs nākamais un kā pabeigt.
            await page.getByText('Pievienoti: 1. Klikšķini kartē: nākamais ir KP7').waitFor();
            await look('likt');
            await page.getByRole('group', { name: 'Nākamā punkta veids' }).getByRole('button', { name: 'Finišs' }).click();
            await page.getByText('nākamais ir F2').waitFor();
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('.studio-hint').isVisible(), false, 'Esc beidz punktu likšanu');
            await panel(true);
            const form = page.locator('.map-form');
            assert.equal(await form.getByLabel('Nosaukums').inputValue(), 'KP6');
            await form.getByLabel('Marķējums dabā').fill('RC9');
            // Pāreja ar Tab: panelis pārzīmējas, bet fokuss paliek nākamajā laukā.
            await form.getByLabel('Marķējums dabā').press('Tab');
            await said('Saglabāts.');
            await page.waitForTimeout(50);
            assert.equal(await form.getByLabel('Piezīmes vadītājam').evaluate(x => x === document.activeElement), true, 'fokuss paliek');
            // Režīmu maiņa karti nepārzīmē: tas pats kartes objekts un tas pats punkts.
            await page.evaluate(() => { window.sameMap = [...mapEngine.open][0]; });
            await tab('Maršruts');
            const legRows = page.locator('.studio-legs tbody tr');
            await legRows.first().waitFor();
            assert.ok(await page.evaluate(() => mapEngine.open.size === 1 && mapEngine.open.has(window.sameMap)), 'karte paliek atvērta');
            assert.equal(await legRows.count(), 7, 'jaunais punkts ir pirms finiša');
            assert.match(await legRows.last().innerText(), /KP6 → F/);
            assert.match(await legRows.first().innerText(), /79,\d°\s+48\d m/);
            const before = await legRows.last().innerText(), last = dots.filter({ hasText: 'KP6' });
            const spot = await last.boundingBox();
            await page.mouse.move(spot.x + 5, spot.y + 5); await page.mouse.down(); await page.mouse.move(spot.x + 40, spot.y + 30, { steps: 4 }); await page.mouse.up();
            await page.waitForFunction(text => document.querySelector('.studio-legs tbody tr:last-child').innerText !== text, before);
            await look('marsruts-karte');
            // Lapa pati neritinās nevienā ekrānā, un paslēpta paneļa vietu iegūst karte.
            const size = () => page.evaluate(() => { const c = document.querySelector('.map-canvas').getBoundingClientRect(); return { share: c.width * c.height / innerWidth / innerHeight, width: c.width, scroll: document.documentElement.scrollHeight - innerHeight }; });
            const open = await size();
            await panel(false);
            const wide = await size();
            assert.ok(open.scroll <= 0 && wide.scroll <= 0, JSON.stringify([open, wide]));
            assert.ok(wide.share > open.share + .15 && wide.share > .68, JSON.stringify([open, wide]));
            await panel(true);
            await press('Atsaukt');
            await page.waitForFunction(text => document.querySelector('.studio-legs tbody tr:last-child').innerText === text, before);
            // Savienošana kartē: klikšķis uz punkta to pieliek maršruta beigās.
            await press('Savienot');
            await dots.filter({ hasText: 'KP1' }).click();
            await page.waitForFunction(() => document.querySelectorAll('.studio-legs tbody tr').length === 8);
            await press('Pabeigt');
            await press('Atsaukt');
            await page.waitForFunction(() => document.querySelectorAll('.studio-legs tbody tr').length === 7);
            // Pārdēvēšana pēc secības, atsaucama ar vienu soli.
            await press('Pārdēvēt punktus pēc secības');
            await page.getByRole('dialog').getByLabel('Kontrolpunkti').selectOption('letters');
            await page.getByRole('dialog').getByLabel('Teksts pirms tā').fill('');
            await page.getByRole('dialog').getByRole('button', { name: 'Pārdēvēt' }).click();
            await page.waitForFunction(() => [...document.querySelectorAll('.map-order b')].map(x => x.textContent).join() === 'S,A,B,C,D,E,F,F' || [...document.querySelectorAll('.map-order b')].map(x => x.textContent).join() === 'S,A,B,C,D,E,F');
            await press('Atsaukt');
            await tab('Karte');
            await panel(true);
            await dots.filter({ hasText: 'KP6' }).click();
            await press('Izņemt punktu');
            await count(7);
            await press('Atsaukt');
            await count(8);
            await press('Atsaukt'); await press('Atsaukt');
            await count(7);

            // Meklētājs: koordinātas nolasa uz vietas, adresi sūta tikai pēc «Meklēt», rezultātu var pārvērst punktā.
            const field = page.getByRole('searchbox', { name: 'Meklēt funkciju vai vietu' }), find = async text => { await field.fill(text); await press('Meklēt'); };
            const asked = () => page.evaluate(() => window.stubAsked || 0);
            await find('507000 313200');
            await page.getByRole('button', { name: 'Likt punktu šeit' }).waitFor();
            assert.deepEqual([await asked(), await page.evaluate(() => !!sameMap.shown)], [0, true]);
            // Klikšķis uz meklēšanas marķiera to paslēpj; par punktu tas pats nekļūst.
            assert.match(await page.evaluate(() => sameMap.shown.hint), /^Noklikšķini uz marķiera/);
            await page.evaluate(() => sameMap.emit('placeHidden', {}));
            assert.deepEqual([await page.getByRole('button', { name: 'Likt punktu šeit' }).count(), await field.inputValue()], [0, '']);
            await count(7);
            await find('507000 313200');
            await press('Likt punktu šeit');
            await count(8);
            await press('Atsaukt');
            await field.fill('Meža iela');
            assert.equal(await asked(), 0);
            await find('Meža iela');
            await page.locator('.studio-hit').first().waitFor();
            await look('meklet');
            await page.locator('.studio-hit').nth(1).click();
            await page.locator('.studio-place', { hasText: 'Meža iela 2' }).waitFor();
            await page.evaluate(() => { window.stubNoNetwork = true; });
            await find('cita');
            await page.getByText('Adrešu meklēšana neatbild').waitFor();
            await field.press('Escape');
            assert.equal(await page.evaluate(() => sameMap.shown), null);

            // Slāņi un režģis ir uz kartes.
            const pop = page.locator('.studio-pop');
            // Atpakaļ pie maršruta un punkta; projekts no tā nemainās.
            const visited = () => page.evaluate(() => sameMap.visited), untouched = await page.evaluate(() => JSON.stringify(sameMap.project()));
            await press('Rādīt maršrutu');
            assert.ok(await visited());
            await page.evaluate(() => { sameMap.visited = null; });
            await dots.first().click();
            await page.getByRole('button', { name: 'Rādīt kartē' }).click();
            assert.equal(await visited(), await dots.first().getAttribute('data-id'));
            assert.equal(await page.evaluate(() => JSON.stringify(sameMap.project())), untouched);
            await press('Slāņi');
            await pop.getByLabel('Otra karte').check();
            // Pamatkarte ar iedrukātu režģi: par to pasaka, tikai ja izvēlētais režģis ir cits.
            const printed = pop.getByText('ir iedrukāts LKS-92 režģis');
            assert.equal(await printed.count(), 0);
            await pop.getByLabel('Takas').check();
            await look('slani');
            await press('Režģis: LKS-92');
            await pop.getByLabel('MGRS', { exact: true }).check();
            await printed.waitFor();
            await look('iedrukats-rezgis');
            await pop.getByLabel('LKS-92', { exact: true }).check();
            assert.equal(await printed.count(), 0);
            await press('Slāņi');
            await page.getByRole('button', { name: /^Režģis: LKS-92/ }).click();
            await pop.getByLabel('Režģa solis').selectOption('500');
            await page.keyboard.press('Escape');
            assert.equal(await pop.isVisible(), false, 'Esc aizver logu arī no lauka');
            await page.locator('.map-canvas').click({ position: { x: 5, y: 200 } });
            assert.equal(await pop.isVisible(), false);
            // Skata mērogs ir augšā blakus slāņiem un režģim; uzdevuma mērogu tas nemaina, un robežu nosaka pamatkarte.
            const view = page.getByRole('button', { name: /^Skata mērogs 1:/ }), whole = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('route-map-preview:map:' + location.hash.slice(1).split('/')[0])));
            await view.click();
            assert.ok(await pop.getByRole('button', { name: /^1:10\s000$/ }).isDisabled(), 'Otra karte tik tuvu neiet');
            await pop.getByText(/^Šo pamatkarti tuvāk par 1:20\s000/).waitFor();
            await pop.getByRole('button', { name: /^1:50\s000$/ }).click();
            assert.equal(await page.evaluate(() => sameMap.getScale()), 50000);
            await page.getByRole('button', { name: /^Skata mērogs 1:50\s000$/ }).waitFor();
            assert.match(await page.locator('.studio-task').textContent(), /1:25\s000$/, 'uzdevuma mērogs paliek');
            const revision = (await whole()).revision;
            await pop.getByLabel('Uzdevuma mērogs').selectOption('10000');
            assert.match(await page.locator('.studio-task').textContent(), /1:10\s000$/);
            assert.equal(await page.evaluate(() => sameMap.getScale()), 50000, 'karte paliek, kur bija');
            await look('merogs');
            await page.keyboard.press('Escape');
            await page.evaluate(() => [...mapEngine.open][0].emit('viewChanged', { view: { center: { space: 'wgs84', lat: 57, lng: 24 }, zoom: 12, rotationDeg: 0 } }));
            const zoomed = await whole();
            assert.deepEqual([zoomed.view.zoom, zoomed.view.taskScale, zoomed.revision], [12, 10000, revision], 'tuvināšana uzdevuma mērogu nemaina');
            assert.equal(await page.evaluate(() => 'taskScale' in ([...mapEngine.open][0].project().view || {})), false);
            await page.evaluate(() => [...mapEngine.open][0].emit('layerError', { layerId: 'over-1' }));
            await said('neielādējās: Takas');
            // Par pamatkarti ziņo pats dzinējs, tāpēc otra paziņojuma nav.
            await page.evaluate(() => [...mapEngine.open][0].emit('layerError', { layerId: 'base-b' }));
            assert.equal(await page.getByText('neielādējās: Otra karte').count(), 0);
            // Izņemts slānis: dzinēja skaidrojums un atvērta karšu izvēle.
            await page.evaluate(() => [...mapEngine.open][0].emit('layerError', { layerId: 'vecs', error: { code: 'layer-removed', message: 'Karte „Vecā” vairs nav pieejama.' } }));
            await said('Karte „Vecā” vairs nav pieejama.');
            await pop.getByText('Kartes slāņi').waitFor();
            await page.keyboard.press('Escape');

            await tab('Nodot RouteCards');
            assert.equal(await page.getByLabel('Uzdevuma mērogs').inputValue(), '10000');
            await page.getByLabel('Uzdevuma mērogs').selectOption('25000');
            await tab('Karte');
            assert.match(await page.locator('.studio-task').textContent(), /1:25\s000$/);

            // Noformējums: visiem, vienam, savs simbols; saglabājas pēc pārlādes un ir atsaucams.
            await tab('Noformējums');
            const scaling = page.getByLabel('Kontrolpunktu simboli mērogojas kopā ar karti');
            await scaling.check();
            await said('Saglabāts.');
            assert.deepEqual(await page.evaluate(() => { const p = [...mapEngine.open][0].project(); return [p.v, p.look.scaleWithMap, p.look.scaleAt > 0]; }), [8, true, true]);
            await look('merogojas');
            await scaling.uncheck();
            assert.equal(await page.evaluate(() => [...mapEngine.open][0].project().v), 1);
            const style = page.locator('.studio-panel'), looks = () => dots.evaluateAll(list => list.map(x => x.dataset.look));
            await style.getByText('Simbols', { exact: true }).click();
            await style.getByRole('button', { name: '#0070c0', exact: true }).first().click();
            await page.waitForFunction(() => [...document.querySelectorAll('.stub-point')].every(x => x.dataset.look.includes('#0070c0')));
            await dots.nth(1).click();
            assert.equal(await style.getByLabel('Ko noformēt').inputValue(), 'id:pt-1');
            await style.getByLabel('Simbola izmērs').fill('10');
            await style.getByRole('button', { name: 'Rombs' }).click();
            await page.waitForFunction(() => document.querySelectorAll('.stub-point')[1].dataset.look === 'diamond #0070c0 10');
            await look('noformejums');
            await style.getByRole('button', { name: 'Zīmēt jaunu simbolu' }).click();
            const dialog = page.getByRole('dialog'), pad = await dialog.locator('canvas').boundingBox();
            await dialog.getByRole('button', { name: 'Notīrīt' }).click();
            await page.mouse.move(pad.x + 40, pad.y + 40); await page.mouse.down(); await page.mouse.move(pad.x + 200, pad.y + 200, { steps: 9 }); await page.mouse.up();
            await dialog.getByLabel('Nosaukums').fill('Tornis');
            await look('zimet');
            await dialog.getByRole('button', { name: 'Saglabāt simbolu' }).click();
            await page.waitForFunction(() => document.querySelectorAll('.stub-point')[1].dataset.look.startsWith('own-1'));
            const styled = await looks();
            await page.reload();
            await count(7);
            assert.deepEqual(await looks(), styled);
            await panel(true);
            await style.getByLabel('Ko noformēt').selectOption('id:pt-1');
            await press('Dzēst simbolu');
            await page.waitForFunction(() => document.querySelectorAll('.stub-point')[1].dataset.look.startsWith('circle'));
            await press('Atsaukt');
            await page.waitForFunction(() => document.querySelectorAll('.stub-point')[1].dataset.look.startsWith('own-1'));
            await tab('Karte');
            await look('karte');
            const kept = await page.evaluate(() => JSON.parse(sessionStorage.getItem(Object.keys(sessionStorage).find(k => k.startsWith('route-map-preview:map:')))));
            assert.deepEqual([kept.source.layerId, kept.layers.map(l => l.id), kept.grid.stepM, kept.view.zoom], ['base-b', ['base-b', 'over-1'], 500, 12]);
            const table = async () => { await tab('Karte'); await panel(true); if (await page.getByRole('button', { name: 'Visi punkti' }).count()) await press('Visi punkti'); await page.getByRole('link', { name: 'Tabula un punktu grupas' }).click(); };
            await table();
            await page.waitForFunction(() => mapEngine.open.size === 0);
            const legend = page.getByLabel('Leģenda').nth(1);
            await legend.fill('Jauna leģenda');
            await legend.press('Tab');
            await said('Saglabāts.');
            await page.reload();
            assert.equal(await page.getByLabel('Leģenda').nth(1).inputValue(), 'Jauna leģenda');
            const label = page.getByLabel('Nosaukums', { exact: true }).nth(1);
            await label.fill('A,B');
            await label.press('Tab');
            await said('nelieto komatu');
            assert.equal(await label.getAttribute('aria-invalid'), 'true');
            await label.fill('<b>1</b>');
            await label.press('Tab');
            await said('Saglabāts.');
            await look('punkti');

            // Publicēšana, izmaiņa un atgriešanās pie versijas.
            await tab('Versijas');
            await press('Publicēt 1. versiju');
            await page.getByText('Karte sakrīt ar jaunāko versiju.').waitFor();
            assert.ok(await page.getByRole('button', { name: 'Publicēt 2. versiju' }).isDisabled());
            // Drukas iestatījumi vien karti nemaina, tāpēc par izdoto versiju nebrīdina.
            const unissued = page.getByText('Karte ir mainīta pēc 1. versijas publicēšanas.');
            await tab('Druka');
            await press('Jauna vadītāja karte');
            await page.locator('.map-sheet').waitFor();
            assert.equal(await unissued.count(), 0);
            await tab('Maršruts');
            await panel(true);
            await page.locator('.map-order').waitFor();
            assert.equal(await page.locator('.map-order b b').count(), 0, 'nosaukums ir teksts, nevis HTML');
            await page.getByRole('button', { name: 'KP2: agrāk' }).click();
            // «Saglabāts.» var būt vēl no iepriekšējās darbības, tāpēc gaida pašu secību.
            await page.waitForFunction(() => document.querySelectorAll('.map-order b')[1]?.textContent === 'KP2');
            await said('Saglabāts.');
            assert.deepEqual((await page.locator('.map-order b').allTextContents()).slice(0, 3), ['S', 'KP2', '<b>1</b>']);
            await look('marsruts');
            await tab('Versijas');
            await page.getByText('Karte ir mainīta pēc publicēšanas.').waitFor();
            await look('versijas');
            await tab('Druka');
            await unissued.waitFor();
            await look('druka-nepublicēta');
            await page.getByRole('link', { name: 'Drukāt izdoto versiju' }).click();
            await page.getByText('Izmaiņas šeit attiecas tikai uz šo izdruku.').waitFor();
            assert.match(await page.evaluate(() => location.hash), /^#version\/.+\/participant$/);
            await page.goBack();
            await tab('Versijas');
            await press('Izveidot karti no šīs versijas');
            await press('Izveidot');
            await page.getByText('Redakcija 1', { exact: true }).waitFor({ state: 'attached' });
            // Paziņojums nedrīkst aizsegt kartes autorības norādi apakšējā malā.
            assert.ok(await page.evaluate(() => {
                const x = document.querySelector('.map-status'), old = x.textContent;
                x.textContent = 'Pārbaude';
                const note = x.getBoundingClientRect(), map = document.querySelector('.map-canvas').getBoundingClientRect();
                x.textContent = old;
                return note.top >= 0 && note.bottom < map.bottom - 90;
            }), 'paziņojums aizsedz autorības norādi');
            await tab('Maršruts');
            await panel(true);
            await page.locator('.map-order').waitFor();
            assert.deepEqual((await page.locator('.map-order b').allTextContents()).slice(0, 3), ['S', '<b>1</b>', 'KP2']);

            // Drukas studija: mērogu nemaina klusām, piedāvā derīgus variantus, trūkstoša flīze aptur PDF.
            await tab('Druka');
            const sections = () => page.evaluate(() => { for (const d of document.querySelectorAll('.map-section')) d.open = true; });
            await press('Jauna dalībnieka karte');
            await sections();
            // Noklusējums ir A4 guļus; tālāk pārbauda šauro lapu.
            const paperChoice = page.locator('.map-print-side select').filter({ has: page.locator('option[value="A4 portrait"]') });
            assert.equal(await paperChoice.inputValue(), 'A4 landscape');
            await paperChoice.selectOption('A4 portrait');
            await sections();
            const scale = page.locator('.map-print-side .map-field', { hasText: 'Mērogs' }).locator('select');
            assert.equal(await scale.inputValue(), '25000');
            // Šaurākā brīvā mala ap maršrutu vien lapu neaptur; ja neietilpst pats maršruts, lapu tomēr rāda un pasaka to.
            await scale.selectOption('10000');
            await page.locator('.stub-sheet').waitFor();
            assert.equal(await page.getByText('Viss maršruts lapā neietilpst').count(), 0);
            await sections();
            // 1:10 000 der noteicēja skala 1:50 000 (2 cm = 200 m), tāpēc mērogs vairs nav jāmaina.
            assert.equal(await page.locator('.map-print-side .map-field', { hasText: 'Noteicēja skala' }).locator('select').inputValue(), '50000');
            assert.equal(await page.getByRole('button', { name: 'Iestatīt mērogu 1:25' }).count(), 0);
            await scale.selectOption('5000');
            await page.getByText('Viss maršruts lapā neietilpst').waitFor();
            assert.ok(await page.locator('.stub-sheet').count(), 'the page stays visible');
            // Lēnā datorā «toggle» notikums atnāk pēc pārzīmēšanas, un tikko atvērtās sadaļas atkal ir ciet.
            await sections();
            assert.equal(await scale.inputValue(), '5000');
            await press('1:25 000');
            await page.locator('.stub-sheet').waitFor();
            assert.equal(await scale.inputValue(), '25000');
            const profile = await page.evaluate(() => { const id = location.hash.slice(1).split('/')[0]; return JSON.parse(sessionStorage.getItem('route-map-preview:map:' + id)).printProfiles[0]; });
            assert.deepEqual([profile.grid.stepM, profile.routes.ids, profile.audience], [1000, [], 'participant']);
            // Zemā datora logā (pārlūka tālummaiņa) lapa paliek salasāma, un visa lapa neritinās.
            if (name === 'dators') {
                for (const height of [560, 657]) {
                    await page.setViewportSize({ width: 1200, height });
                    assert.ok(await page.evaluate(() => document.querySelector('.map-sheet').clientHeight >= 380 && document.documentElement.scrollHeight <= innerHeight), 'zems logs ' + height);
                }
                // Cilnes visās sadaļās ir vienā vietā.
                await page.setViewportSize({ width: 1366, height: 768 });
                const places = new Set();
                for (const name of ['Karte', 'Versijas', 'Nodot RouteCards', 'Druka']) {
                    await tab(name);
                    const box = await page.locator('.map-tabs a').first().boundingBox();
                    // Kartes un drukas skats sniedzas līdz loga apakšai.
                    const view = page.locator(name === 'Karte' ? '.studio' : '.map-print');
                    if (name === 'Karte' || name === 'Druka') assert.ok(await view.evaluate(e => Math.abs(e.getBoundingClientRect().bottom - innerHeight) <= 1), name + ': skats neaizpilda loga augstumu');
                    places.add(Math.round(box.x) + ',' + Math.round(box.y));
                }
                assert.equal(places.size, 1, 'cilnes lec: ' + [...places].join(' '));
                await page.setViewportSize(options.viewport);
            }
            // Pavilkšana: 25 mm pa labi mērogā 1:25 000 ir 625 m uz rietumiem; mērogs paliek.
            await page.locator('.stub-sheet').scrollIntoViewIfNeeded();
            const paper = await page.locator('.stub-sheet').boundingBox(), px = paper.width / 210;
            await page.mouse.move(paper.x + 50, paper.y + 50); await page.mouse.down(); await page.mouse.move(paper.x + 50 + 25 * px, paper.y + 50, { steps: 3 }); await page.mouse.up();
            await press('Saglabāt kartē');
            const moved = await page.evaluate(() => JSON.parse(sessionStorage.getItem('route-map-preview:map:' + location.hash.slice(1).split('/')[0])).printProfiles[0].extent);
            assert.deepEqual([moved.area, moved.scale, moved.center.n], ['center', 25000, 313000]);
            assert.ok(Math.abs(moved.center.e - 506375) <= 10, String(moved.center.e));
            // Pagriezta lapa: vilkšana seko lapai, nevis režģim. Pa 90° pagrieztā kartē «pa labi» ir ziemeļi, tāpēc vidus iet uz dienvidiem.
            const turn = page.getByLabel('Pagrieziens pa labi, grādi'), stored = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('route-map-preview:map:' + location.hash.slice(1).split('/')[0])).printProfiles[0]);
            await turn.fill('200'); await turn.press('Tab');
            await said('no −180 līdz 180');
            await turn.fill('90'); await turn.press('Tab');
            await page.locator('.stub-sheet').waitFor();
            assert.equal((await stored()).extent.rotationDeg, 90);
            await page.locator('.stub-sheet').scrollIntoViewIfNeeded();
            const turned = await page.locator('.stub-sheet').boundingBox();
            await page.mouse.move(turned.x + 50, turned.y + 150); await page.mouse.down(); await page.mouse.move(turned.x + 50 + 25 * px, turned.y + 150, { steps: 3 }); await page.mouse.up();
            await press('Saglabāt kartē');
            const after = (await stored()).extent.center;
            assert.ok(Math.abs(after.e - moved.center.e) <= 1 && Math.abs(after.n - (moved.center.n - 625)) <= 10, JSON.stringify(after));
            await turn.fill('0'); await turn.press('Tab');
            // MGRS ir izvēle; noklusējums ir LKS-92, un dalībnieka kartei par to brīdina.
            const kind = page.locator('.map-print-side .map-field').filter({ has: page.getByText('Režģis', { exact: true }) }).locator('select');
            assert.equal(await kind.inputValue(), 'lks92');
            await kind.selectOption('mgrs');
            await page.getByText('Kartītes atbildes ir LKS-92 režģī').waitFor();
            assert.deepEqual([(await stored()).grid.type, (await stored()).grid.stepM, (await stored()).frame.coordinates], ['mgrs', 1000, true]);
            await tab('Nodot RouteCards');
            await page.getByText('Drukātajai dalībnieka kartei ir MGRS režģis').waitFor();
            // Kamēr izdruka un vērtēšana ir dažādās sistēmās, kartīti nodot nevar; labojums ir turpat.
            assert.ok(await page.getByLabel('Esmu pārbaudījis aprēķinātās atbildes').isDisabled());
            await look('mgrs');
            // Ja koordinātas un leņķus nevērtē, MGRS izdruku var izsniegt: kartītē paliek tikai pārējie lauki.
            const graded = page.locator('.map-rules .map-field').filter({ has: page.getByText('Koordinātas un leņķi', { exact: true }) }).locator('select'), heads = () => page.locator('.map-scroll thead th').allTextContents();
            assert.ok((await heads()).includes('Direkcijas leņķis'));
            await graded.selectOption('off');
            assert.ok(await page.getByLabel('Esmu pārbaudījis aprēķinātās atbildes').isEnabled());
            assert.deepEqual((await heads()).filter(x => ['No', 'Uz', 'Direkcijas leņķis', 'Attālums'].includes(x)), ['Attālums']);
            await look('mgrs-off');
            await graded.selectOption('grade');
            assert.ok(await page.getByLabel('Esmu pārbaudījis aprēķinātās atbildes').isDisabled());
            await press('Dalībnieka izdrukai iestatīt LKS-92');
            assert.ok(await page.getByLabel('Esmu pārbaudījis aprēķinātās atbildes').isEnabled());
            assert.equal(await graded.count(), 0);
            await tab('Druka');
            await kind.selectOption('none');
            await kind.selectOption('lks92');
            assert.deepEqual([(await stored()).grid.type, (await stored()).frame.coordinates], ['lks92', true]);
            // Savs mērogs un ietilpināšana ir atsevišķi režīmi; nederīgu skaitli nepieņem.
            const mode = page.locator('.map-print-side .map-field').filter({ has: page.getByText('Mērogs', { exact: true }) }).locator('select');
            await mode.selectOption('own');
            await page.getByLabel('Savs 1:N').fill('12'); await page.getByLabel('Savs 1:N').press('Tab');
            await said('veselu skaitli no 1000');
            await page.getByLabel('Savs 1:N').fill('1:30 000'); await page.getByLabel('Savs 1:N').press('Tab');
            await page.locator('.stub-sheet').waitFor();
            assert.deepEqual([(await stored()).extent.scale, (await stored()).grid.stepM, await mode.inputValue()], [30000, 1000, 'own']);
            await mode.selectOption('fit');
            await page.getByText('Lai teritorija ietilptu lapā').waitFor();
            assert.deepEqual([(await stored()).extent.mode, (await stored()).extent.area, await page.locator('.map-nudge').isVisible()], ['fit', 'route', false]);
            await page.getByRole('button', { name: /^Nofiksēt mērogu 1:13/ }).click();
            assert.deepEqual([(await stored()).extent.mode, (await stored()).extent.scale], ['fixed', 13700]);
            await mode.selectOption('25000');
            // Bultiņas: 20 mm lapā mērogā 1:25 000 ir 500 m; fokuss paliek uz pogas.
            const arrow = page.getByRole('button', { name: 'Pārvietot laukumu uz augšu' });
            await arrow.click();
            await press('Saglabāt kartē');
            await arrow.focus();
            const up = (await stored()).extent.center;
            await page.keyboard.press('Enter');
            assert.equal(await arrow.evaluate(n => n === document.activeElement), true);
            await press('Saglabāt kartē');
            assert.equal((await stored()).extent.center.n - up.n, 500);
            // Īsti pirksta notikumi: izslēgta poga ritina lapu, ieslēgta pārvieto laukumu; mērogs paliek.
            const byFinger = page.getByRole('button', { name: 'Vilkt ar pirkstu' });
            assert.equal(await byFinger.count(), name === 'telefons' ? 1 : 0);
            if (name === 'telefons') {
                const cdp = await context.newCDPSession(page);
                const swipe = async (dx, dy) => {
                    await page.locator('.stub-sheet').evaluate(n => n.scrollIntoView({ block: 'center' }));
                    const box = await page.locator('.stub-sheet').boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2, before = await page.evaluate(() => scrollY);
                    const touch = (type, k) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx * k, y: y + dy * k }] });
                    await touch('touchStart', 0);
                    for (let i = 1; i <= 8; i++) await touch('touchMove', i / 8);
                    await touch('touchEnd', 1);
                    // Ritināšana pēc pirksta atlaišanas vēl slīd: gaida, līdz lapa stāv.
                    await page.evaluate(async () => { let last, still = 0; while (still < 5) { await new Promise(r => setTimeout(r, 60)); still = scrollY === last ? still + 1 : 0; last = scrollY; } });
                    await page.locator('.stub-sheet').waitFor();
                    const scrolled = await page.evaluate(() => scrollY) - before, keep = page.getByRole('button', { name: 'Saglabāt kartē' });
                    if (await keep.count()) await keep.click();
                    return { scrolled, mm: 210 / box.width, extent: (await stored()).extent };
                };
                await byFinger.scrollIntoViewIfNeeded();
                const still = (await stored()).extent, off = await swipe(0, 120);
                assert.ok(off.scrolled < -50, 'pirksts ritina lapu: ' + off.scrolled);
                assert.deepEqual(off.extent, still);
                await byFinger.tap();
                assert.equal(await byFinger.getAttribute('aria-pressed'), 'true');
                const on = await swipe(40, 80);
                assert.equal(on.scrolled, 0, 'velkot lapa neritinās');
                assert.equal(on.extent.scale, still.scale);
                assert.ok(Math.abs(on.extent.center.e - still.center.e + 40 * on.mm * 25) <= 15 && Math.abs(on.extent.center.n - still.center.n - 80 * on.mm * 25) <= 15, JSON.stringify([still, on]));
                // Uzreiz nākamais vilciens: paziņojums virs kartes pirkstu neaiztur.
                const back = await swipe(-40, -80);
                assert.equal(back.scrolled, 0);
                assert.ok(Math.abs(back.extent.center.e - still.center.e) <= 2 && Math.abs(back.extent.center.n - still.center.n) <= 2, JSON.stringify([still, back]));
                await look('druka-pirksts');
                await byFinger.tap();
                const again = await swipe(0, 120);
                assert.ok(again.scrolled < -50, 'izslēgts atkal ritina: ' + again.scrolled);
                assert.deepEqual(again.extent, back.extent);
            }
            // Drukas slāņi redaktora slāņus nemaina.
            await page.getByLabel('Tie paši, kas redaktorā').uncheck();
            await page.getByLabel('Pamatkarte drukai').selectOption('base-a');
            const editorLayers = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('route-map-preview:map:' + location.hash.slice(1).split('/')[0])).layers.map(l => l.id));
            const before2 = await editorLayers();
            const over = page.locator('.map-print-side').getByLabel('Takas');
            const had = await over.isChecked();
            await over.click();
            assert.deepEqual([(await stored()).layers, await editorLayers()], [had ? ['base-a'] : ['base-a', 'over-1'], before2]);
            await page.getByLabel('Tie paši, kas redaktorā').check();
            assert.equal((await stored()).layers, null);
            // Konkrēti punkti, režģa krāsa un biezums.
            const which = page.locator('.map-print-side .map-field').filter({ has: page.getByText('Punkti', { exact: true }) }).locator('select');
            await which.selectOption('selected');
            await page.getByRole('group', { name: 'Punkti drukā' }).getByRole('checkbox').first().uncheck();
            assert.deepEqual([(await stored()).points.show, (await stored()).points.ids.length], ['selected', 6]);
            await which.selectOption('ends');
            assert.equal((await stored()).points.ids.length, 2);
            await which.selectOption('all');
            await page.getByLabel('Režģa biezums').selectOption('0.5');
            await page.getByLabel('Režģa krāsa').fill('#aa0000');
            assert.deepEqual([(await stored()).grid.widthMm, (await stored()).grid.color], [0.5, '#aa0000']);
            await look('druka-izveles');
            // Punkta simbols un grupas; veida maiņa vadītāja izvēlētu simbolu nepārraksta.
            await table();
            const project = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('route-map-preview:map:' + location.hash.slice(1).split('/')[0])));
            await page.getByLabel('Simbols').nth(1).selectOption('diamond');
            await page.getByLabel('Veids').nth(1).selectOption('finish');
            await page.getByLabel('Veids').nth(1).selectOption('control');
            await page.getByLabel('Veids').nth(2).selectOption('finish');
            assert.deepEqual((await project()).points.slice(1, 3).map(x => x.symbol), ['diamond', 'double']);
            await page.getByLabel('Veids').nth(2).selectOption('control');
            await press('Jauna punktu grupa');
            await press('Izveidot');
            const group = page.getByRole('group', { name: 'Grupa 1', exact: true });
            await group.getByRole('checkbox').nth(1).check();
            await group.getByRole('checkbox').nth(3).check();
            assert.equal((await project()).groups[0].pointIds.length, 2);
            await look('grupas');
            await tab('Druka');
            await which.selectOption('selected');
            await page.getByRole('button', { name: 'Tikai grupa Grupa 1' }).click();
            assert.deepEqual((await stored()).points.ids, (await project()).groups[0].pointIds);
            await which.selectOption('all');
            await page.evaluate(() => { window.stubMissingTile = true; });
            await press('Izveidot PDF');
            await page.getByText('Daļa kartes attēla neielādējās').waitFor();
            await page.evaluate(() => { window.stubMissingTile = false; });
            const [pdf] = await Promise.all([page.waitForEvent('download'), press('Izveidot PDF')]);
            assert.match(pdf.suggestedFilename(), /\.pdf$/);
            await look('druka');

            // Saite no kartītes: tieši izdotā versija, tās druka un labošana projektā. Vēlāki labojumi to nemaina.
            const link = await page.evaluate(() => { const id = location.hash.slice(1).split('/')[0], origin = JSON.parse(sessionStorage.getItem('route-map-preview:map:' + id)).copiedFrom; return Object.keys(sessionStorage).filter(k => k.startsWith('route-map-preview:map-pub:')).map(k => JSON.parse(sessionStorage.getItem(k)))[0]; }), here = await page.evaluate(() => location.hash);
            await page.evaluate(id => { location.hash = '#version/' + id; }, link.id);
            await page.getByText('1. versija', { exact: true }).waitFor();
            await count(7);
            assert.equal(await page.getByRole('button', { name: 'Likt punktus' }).count(), 0, 'izdotu versiju nevar labot');
            await look('versija');
            const raw = () => page.evaluate(id => sessionStorage.getItem('route-map-preview:map-pub:' + id), link.id), frozen = await raw();
            for (const who of ['Drukāt vadītājam', 'Drukāt dalībniekam']) {
                await page.getByRole('link', { name: who }).click();
                await page.locator('.stub-sheet').waitFor();
                await sections();
                await page.locator('.map-print-side .map-field', { hasText: 'Mērogs' }).locator('select').first().selectOption('50000');
                const [file] = await Promise.all([page.waitForEvent('download'), press('Izveidot PDF')]);
                assert.match(file.suggestedFilename(), who.includes('vad') ? /Vaditaja/ : /Dalibnieka/);
            }
            await look('versija-druka');
            assert.equal(await raw(), frozen);
            await page.getByRole('link', { name: 'Labot projektā' }).click();
            await said('Izdotā versija nemainās');
            assert.equal(await page.evaluate(() => location.hash), '#' + link.projectId);
            await page.evaluate(() => { location.hash = '#version/pub-nav'; });
            await page.getByText('Karti nevar atvērt').waitFor();
            await page.evaluate(hash => { location.hash = hash; }, here);
            await page.locator('.stub-sheet').waitFor();

            // Dalībnieka skats: tie paši punkti bez maršruta līnijas; slēptie punkti pazūd pavisam.
            await tab('Versijas');
            // Paslēpti punkti: maršruta līnija izslēdzas līdzi, jo tā atklātu to vietas.
            const seen = name => page.locator('.map-checks').getByLabel(name, { exact: true });
            if (!await seen('Maršruta līnija').isChecked()) await seen('Maršruta līnija').click();
            await seen('Punkti').click();
            assert.equal(await seen('Maršruta līnija').isChecked(), false);
            assert.equal(await seen('Maršruta līnija').isDisabled(), true);
            await seen('Punkti').click();
            assert.equal(await seen('Maršruta līnija').isDisabled(), false);
            await press('Apskatīt kā dalībnieks');
            await page.locator('.map-canvas .stub-point').first().waitFor();
            await page.getByLabel('Punkti', { exact: true }).uncheck();
            await press('Apskatīt kā dalībnieks');
            await page.locator('.map-canvas').waitFor();
            assert.equal(await page.locator('.map-canvas .stub-point').count(), 0);
            await page.getByLabel('Punkti', { exact: true }).check();
            await tab('Nodot RouteCards');
            await press('Publicēt karti');
            await page.getByText(/Kartīte būs saistīta ar \d+\. versiju/).waitFor();
            await tab('Versijas');

            // Nodošana prasa apstiprinājumu un pārrēķina noapaļošanu.
            await tab('Nodot RouteCards');
            await page.getByLabel('Koordinātu cipari').waitFor();
            const first = page.locator('tbody tr').first();
            assert.match(await first.innerText(), /06531307\s+0701131\d\s+79,\d°\s*79,\d\d°\s+48\d m\s*48\d,\d m/);
            await page.getByLabel('Koordinātu cipari').selectOption('12');
            assert.match(await first.innerText(), /50653131307\d/);
            await page.getByLabel('Koordinātu cipari').selectOption('8');
            const send = page.getByRole('button', { name: 'Pārbaudīt nodošanu (simulācija)' });
            assert.ok(await send.isDisabled());
            await page.getByLabel('Esmu pārbaudījis aprēķinātās atbildes').check();
            await page.getByText('Šis ir izmēģinājums').waitFor();
            await page.getByText('Nesaderību nav').waitFor();
            await page.getByLabel('Uzdevuma mērogs').selectOption('50000');
            await page.getByText('Kartītē norādīts mērogs 1:50').waitFor();
            await page.getByLabel('Uzdevuma mērogs').selectOption('25000');
            await page.getByLabel('Esmu pārbaudījis aprēķinātās atbildes').check();
            await look('nodosana');
            await send.click();
            await said('posmi: 6');

            // Lokāla karte no attēla: bez koordinātām, fails pārnesams ar projektu.
            await page.getByRole('link', { name: 'Visas kartes' }).click();
            await press('Jauna karte');
            const png = path.join(root, 'assets/icon-512.png');
            await page.getByRole('dialog').locator('select').selectOption('file');
            await page.locator('dialog input[type=file]').setInputFiles({ name: 'KARTE.PDF', mimeType: '', buffer: Buffer.from('%PDF-1.4') });
            await page.getByRole('dialog').getByLabel('PDF lapa').waitFor();
            // Fails bez norādīta tipa: atver, un tālāk to var arī saglabāt failā un ielādēt.
            await page.locator('dialog input[type=file]').setInputFiles({ name: 'karte.png', mimeType: '', buffer: fs.readFileSync(png) });
            await page.getByRole('dialog').getByLabel('Nosaukums').fill('No attēla');
            // Ja krātuve atsaka pavisam, paskaidrojums ir latviski, un karte netiek izveidota.
            await page.evaluate(() => { window.stubStoreBroken = true; });
            await press('Izveidot');
            await page.getByRole('dialog').getByText('Kartes failu šajā pārlūkā neizdevās saglabāt').waitFor();
            assert.match(errors.pop(), /BlobURLs/);
            await page.evaluate(() => { window.stubStoreBroken = false; });
            await press('Izveidot');
            await press('Likt punktus');
            const area = await canvas.boundingBox();
            await canvas.click({ position: { x: area.width * .25, y: area.height * .25 } });
            await canvas.click({ position: { x: area.width * .75, y: area.height * .75 } });
            await tab('Maršruts'); await panel(true); await page.getByText('Karte nav kalibrēta, tāpēc leņķus').waitFor();
            await tab('Nodot RouteCards');
            await page.getByText('Vēl nevar nodot').waitFor();
            await page.getByRole('link', { name: 'Visas kartes' }).click();
            const local = page.locator('.map-list li', { hasText: 'No attēla' });
            const [download] = await Promise.all([page.waitForEvent('download'), local.getByRole('button', { name: 'Saglabāt failā' }).click()]);
            const saved = await download.path();
            assert.match(download.suggestedFilename(), /^No attela\.routemap$/);
            await press('Atvērt failu');
            await page.locator('dialog input[type=file]').setInputFiles({ name: 'x.routemap', mimeType: 'application/json', buffer: Buffer.from(fs.readFileSync(saved, 'utf8').replace('"base64":"iVBO', '"base64":"iVBP')) });
            await press('Atvērt');
            await page.getByText('Kartes fails ir bojāts').waitFor();
            await page.locator('dialog input[type=file]').setInputFiles({ name: 'x.routemap', mimeType: 'application/json', buffer: fs.readFileSync(saved) });
            await press('Atvērt');
            await count(2);
            await dots.nth(1).waitFor();
            // Kalibrēšana: nepilnu koordinātu nepieņem; pēc tās ir leņķi un nodošana; atsaukšana atgriež nekalibrētu karti.
            await press('Kalibrēt');
            assert.equal(await dots.count(), 0, 'kalibrējot maršruta punkti netraucē');
            const sheet = await canvas.boundingBox();
            // Datorā pēc klikšķa uzreiz var rakstīt; pēc pieskāriena lauku nefokusē, lai karte paliek redzama.
            await canvas[name === 'telefons' ? 'tap' : 'click']({ position: { x: sheet.width * .3, y: sheet.height * .3 } });
            await page.getByLabel('1. X').waitFor();
            assert.equal(await page.evaluate(() => document.activeElement.tagName === 'INPUT'), name === 'dators');
            await canvas.click({ position: { x: sheet.width * .7, y: sheet.height * .7 } });
            await page.getByLabel('1. X').fill('506 000'); await page.getByLabel('1. Y').fill('313000');
            await page.getByLabel('2. X').fill('5065');
            await press('Saglabāt kalibrēšanu');
            await said('6 cipari X');
            await page.getByLabel('2. X').fill('508000'); await page.getByLabel('2. Y').fill('311000');
            await look('kalibresana');
            await press('Saglabāt kalibrēšanu');
            await said('Karte ir kalibrēta');
            await tab('Maršruts'); await page.locator('.studio-legs tbody tr').first().waitFor(); await tab('Karte');
            await dots.nth(1).waitFor();
            await panel(true); await page.locator('.map-picks button').first().click();
            assert.match(await page.locator('.map-readout').innerText(), /LKS-92 X/);
            await tab('Nodot RouteCards');
            await page.getByText('Aprēķinātās atbildes', { exact: true }).waitFor();
            await tab('Druka');
            await press('Jauna vadītāja karte');
            await page.locator('.stub-sheet, .map-print-main h2').first().waitFor();
            await press('Dzēst');
            await tab('Karte');
            await dots.nth(1).waitFor();
            await press('Atsaukt'); await press('Atsaukt'); await press('Atsaukt');
            await tab('Maršruts'); await panel(true); await page.getByText('Karte nav kalibrēta, tāpēc leņķus').waitFor();
            await dots.nth(1).waitFor();
            // Fails pazudis: punkti paliek, un der tikai tas pats fails.
            await page.evaluate(async () => { for (const id of await routeMapAssets.keys()) await routeMapAssets.remove(id); });
            await page.reload();
            await press('Pievienot failu vēlreiz');
            await page.locator('dialog input[type=file]').setInputFiles(path.join(root, 'assets/icon-192.png'));
            await press('Pievienot');
            await page.getByText('Tas ir cits fails.').waitFor();
            await page.locator('dialog input[type=file]').setInputFiles(png);
            await press('Pievienot');
            await dots.nth(1).waitFor();

            // Jauna karte, arhīvs, dzēšana.
            await page.getByRole('link', { name: 'Visas kartes' }).click();
            await press('Jauna karte');
            await page.getByRole('dialog').getByRole('textbox').fill('Tukša');
            await press('Izveidot');
            await page.getByRole('button', { name: 'Sākt likt punktus' }).waitFor();
            await tab('Nodot RouteCards');
            await page.getByText('Vispirms izveido maršrutu.').waitFor();
            await page.getByRole('link', { name: 'Visas kartes' }).click();
            const row = page.locator('.map-list li', { hasText: 'Tukša' });
            await row.getByRole('button', { name: 'Arhivēt' }).click();
            await page.getByRole('button', { name: 'Arhīvs (1)' }).click();
            await row.getByRole('button', { name: 'Dzēst' }).click();
            await look('dzesana');
            await page.getByRole('dialog').getByRole('button', { name: 'Dzēst' }).click();
            await page.getByText('Arhīvs ir tukšs').waitFor();
            await page.getByRole('button', { name: 'Mainīt valodu' }).click();
            await page.getByText('The archive is empty').waitFor();

            // Priekšskatījums neraksta vadītāja glabātuvē.
            assert.equal(await page.evaluate(() => Object.keys(localStorage).length), 0);
            assert.deepEqual(errors, []);
            await context.close();
        }
        console.log('routemap-ui: OK (dators gaišs, telefons tumšs)');
    } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
