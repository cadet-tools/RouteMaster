'use strict';
// Simulētais mācību režģis Studio, versijās un nodošanā: node tests/map-simulated-ui.cjs [ekrānuzņēmumu mape]. Izdomāti dati, dzinēja imitācija.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..'), shots = process.argv[2];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname;
    const file = name === '/apps/map/engine.js' ? path.join(root, 'tests/routemap-engine-stub.js') : path.join(root, decodeURIComponent(name));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
});
(async () => {
    const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') });
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    try {
        for (const [name, options] of [['dators', { viewport: { width: 1200, height: 850 }, colorScheme: 'light' }], ['telefons', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true }]]) {
            const page = await (await browser.newContext(options)).newPage(), errors = [];
            page.on('pageerror', e => errors.push(e.message));
            page.on('console', m => m.type() === 'error' && errors.push(m.text()));
            const look = async step => {
                assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' ' + step + ': horizontāla pārplūde');
                if (shots) await page.screenshot({ path: path.join(shots, name + '-' + step + '.png') });
            };
            const grid = () => page.evaluate(() => [...mapEngine.open][0].project().grid), version = () => page.evaluate(() => [...mapEngine.open][0].project().v);
            const tab = async text => { await page.locator('.map-tabs a', { hasText: text }).click(); await page.locator('.map-tabs a[aria-current=page]', { hasText: text }).waitFor(); };
            const open = async (label, title) => { await page.locator('.studio-quick button', { hasText: label }).click(); await page.locator('.studio-pop h2', { hasText: title }).waitFor(); };
            await page.goto('http://127.0.0.1:' + server.address().port + '/apps/map/index.html');
            // Dalībnieka lapa, kas iestatīta pirms simulācijas, ir citā mērogā.
            await page.evaluate(() => {
                const key = Object.keys(sessionStorage).find(k => k.startsWith('route-map-preview:map:')), project = JSON.parse(sessionStorage.getItem(key));
                const sheet = routeMapPrint.profile(project, 'participant', 'pp-1', 'Dalībnieka karte'); routeMapPrint.setScale(sheet, 10000);
                project.printProfiles = [sheet]; sessionStorage.setItem(key, JSON.stringify(project));
            });
            await page.reload();
            await page.getByRole('link', { name: 'Meža aplis, 6 posmi' }).click();
            await page.locator('.stub-point').nth(6).waitFor();

            // Pēc noklusējuma izslēgts: nav ne zīmes, ne lauka datos.
            const mark = page.locator('.studio-sim'), before = await grid();
            assert.deepEqual([await mark.isVisible(), before.simulation, await version()], [false, undefined, 1]);
            await open('Režģis', 'Režģis');
            const pop = page.locator('.studio-pop'), box = pop.getByLabel('Simulēts mācību režģis');
            assert.equal(await box.isChecked(), false);
            await box.check();
            await mark.waitFor();
            assert.match(await mark.textContent(), /^Simulēts mācību režģis 1:25\s000 · 1 km kartē = 200 m dabā$/);
            assert.deepEqual(await grid(), { type: 'lks92', stepM: 200, simulation: { realScale: 5000, scale: 25000, anchor: { e: 506400, n: 312600 }, as: { e: 10000, n: 20000 } } });
            assert.equal(await version(), 4);
            assert.match(await page.locator('.studio-task').textContent(), /1:25\s000$/);
            // MGRS un režģa soli simulācijā nevar izvēlēties; bez zīmēta režģa simulācija paliek.
            assert.ok(await pop.getByLabel('MGRS').isDisabled());
            assert.equal(await pop.getByLabel('Režģa solis').count(), 0);
            await look('rezgis');
            await pop.getByLabel('Bez režģa').check();
            assert.deepEqual(Object.keys(await grid()), ['type', 'simulation']);
            assert.ok(await mark.isVisible());
            await pop.getByLabel('LKS-92').check();
            assert.equal((await grid()).stepM, 200);
            await pop.getByLabel('Sākuma numurs X').fill('45');
            await pop.getByLabel('Sākuma numurs X').press('Tab');
            assert.equal((await grid()).simulation.as.e, 45000);
            await pop.getByLabel('Sākuma numurs Y').fill('120');
            await pop.getByLabel('Sākuma numurs Y').press('Tab');
            await page.locator('.map-status', { hasText: 'no 0 līdz 99' }).waitFor();
            assert.equal((await grid()).simulation.as.n, 20000);
            await page.keyboard.press('Escape');
            // Karti ar iedrukātu īsto režģi izvēlēties nevar.
            await open('Slāņi', 'Kartes slāņi');
            assert.ok(await pop.getByLabel('Otra karte').isDisabled());
            await page.keyboard.press('Escape');

            // Punkta skaitļi: simulētais un īstais ir nosaukti atsevišķi.
            await page.locator('.stub-point[data-id=pt-s]').click();
            assert.match(await page.locator('.map-readout').textContent(), /^S · simulēts X 45\s655 Y 22\s395$/);
            const places = page.locator('.studio-places');
            await places.waitFor();
            assert.match(await places.textContent(), /Simulētais45\s655 \/ 22\s395.*Īstais LKS-92506531 313079/);
            await look('punkts');
            await tab('Maršruts');
            assert.match(await page.locator('.studio-legs').textContent(), /Attālumi ir simulētie: 1 km kartē = 200 m dabā/);

            // Zīme ir arī sadaļās bez kartes; nodod tikai simulētos skaitļus.
            await tab('Versijas');
            assert.match(await page.locator('.map-sim').textContent(), /Īstais kartes mērogs 1:5\s?000/);
            await look('versijas');
            await tab('Nodot');
            await page.locator('.map-sim').waitFor();
            assert.deepEqual(await page.getByLabel('Uzdevuma mērogs').locator('option').allTextContents(), ['1:25 000'].map(() => (25000).toLocaleString('lv-LV')).map(x => '1:' + x));
            assert.match(await page.locator('.map-scroll').textContent(), /45652239/);
            assert.doesNotMatch(await page.locator('.map-scroll').textContent(), /06531307/);
            await look('nodot');
            // Dalībnieka lapa citā mērogā: pasaka, kādai tai jābūt, nevis salīdzina ar kartītes mērogu.
            const wrong = page.getByText(/drukas lapai jābūt mērogā 1:5\s?000, bet tā ir 1:10\s000/);
            await wrong.waitFor();

            // Izslēdzot viss ir kā iepriekš, un ar iedrukātu režģi ieslēgt nevar.
            await tab('Karte');
            await open('Režģis', 'Režģis');
            await box.uncheck();
            await mark.waitFor({ state: 'hidden' });
            assert.deepEqual([await grid(), await version()], [{ type: 'lks92', stepM: 1000 }, 1]);
            await page.keyboard.press('Escape');
            await open('Slāņi', 'Kartes slāņi');
            await pop.getByLabel('Otra karte').check();
            await page.keyboard.press('Escape');
            await open('Režģis', 'Režģis');
            assert.ok(await box.isDisabled());
            await pop.getByText('Šīs kartes attēlā ir iedrukāts īstais režģis').waitFor();
            await page.keyboard.press('Escape');
            await open('Slāņi', 'Kartes slāņi');
            await pop.getByLabel('Parauga karte').check();
            await page.keyboard.press('Escape');

            // Cita mērogu kombinācija: papildināts tikai dzinēja saraksts.
            await page.evaluate(() => { window.stubPairs = [{ realScale: 5000, scale: 25000, stepM: 200 }, { realScale: 10000, scale: 25000, stepM: 400 }]; });
            await open('Režģis', 'Režģis');
            await box.check();
            await pop.getByLabel('Īstais mērogs').selectOption('10000');
            assert.match(await mark.textContent(), /1 km kartē = 400 m dabā/);
            assert.deepEqual([(await grid()).stepM, (await grid()).simulation.realScale], [400, 10000]);
            await page.keyboard.press('Escape');

            // Punkts tālu uz rietumiem: numurs būtu negatīvs, tāpēc brīdina un piedāvā pielāgot.
            await page.evaluate(() => { const map = [...mapEngine.open][0], at = map.project().points[0].pos; map.emit('pointMoved', { id: 'pt-s', pos: { ...at, lng: at.lng - .3 } }); });
            await tab('Nodot');
            await page.getByText('ārpus simulētā režģa numuriem').waitFor();
            await tab('Karte');
            await open('Režģis', 'Režģis');
            await pop.getByRole('button', { name: 'Pielāgot numurus punktiem' }).click();
            await pop.getByRole('button', { name: 'Pielāgot numurus punktiem' }).waitFor({ state: 'detached' });
            assert.deepEqual([(await grid()).stepM, (await grid()).simulation.as], [400, { e: 10000, n: 20000 }]);
            assert.deepEqual(errors, [], name);
        }
        console.log('map-simulated-ui: OK');
    } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
