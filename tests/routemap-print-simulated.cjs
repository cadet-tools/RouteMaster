'use strict';
// Simulēts mācību režģis drukas vidē: node tests/routemap-print-simulated.cjs
// Bez ROUTE_MAP_ENGINE dzinējs ir imitācija; ar to (īsta engine.js ceļš) pārbauda arī uzrakstus lapā un PDF.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..'), real = process.env.ROUTE_MAP_ENGINE;
const sample = JSON.parse(fs.readFileSync(path.join(root, 'docs/routemap/examples/project-simulated.json'), 'utf8'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname;
    const file = name === '/apps/map/engine.js' ? real || path.join(root, 'tests/routemap-engine-stub.js') : path.join(root, decodeURIComponent(name));
    if (!(file === real || file.startsWith(root + path.sep)) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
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
            await page.route(url => url.hostname !== '127.0.0.1', r => r.fulfill({ contentType: 'image/png', body: pixel, headers: { 'access-control-allow-origin': '*' } }));
            await page.goto('http://127.0.0.1:' + server.address().port + '/apps/map/index.html');
            await page.waitForFunction(() => typeof routeMapStore !== 'undefined' && Object.keys(sessionStorage).some(k => k.startsWith('route-map-preview:map:')));
            const id = await page.evaluate(([sample, layer]) => {
                const store = routeMapStore.create({ storage: sessionStorage, prefix: 'route-map-preview:' });
                const project = store.get(Object.keys(sessionStorage).find(k => k.startsWith('route-map-preview:map:')).split(':').pop());
                const { grid, points, groups, routes, view, participantView } = sample;
                Object.assign(project, { grid, points, groups, routes, view, participantView, name: sample.name });
                if (layer) { project.source.layerId = layer; project.layers = [{ id: layer, visible: true, opacity: 1 }]; }
                // Lapa, kas iestatīta, pirms simulācija bija ieslēgta.
                const old = routeMapPrint.profile({ ...project, grid: { type: 'lks92', stepM: 1000 } }, 'participant', 'pp-vecs', 'Vecā karte');
                project.printProfiles = [old];
                store.save(project);
                const plan = mapEngine.planPrint;
                if (!layer) mapEngine.planPrint = (given, profileId, ...rest) => {
                    const { simulation } = given.grid, { extent } = given.printProfiles.find(x => x.id === profileId);
                    let out;
                    if (simulation && extent.scale !== simulation.realScale) out = { ok: false, reason: 'simulation-scale', message: '', needed: { scale: simulation.realScale } };
                    else if (extent.area === 'center') { // imitācija teritoriju vienmēr mēra pēc punktiem, īstais dzinējs ne
                        const wide = JSON.parse(JSON.stringify(given));
                        wide.printProfiles.find(x => x.id === profileId).extent.scale = 50000;
                        out = plan(wide, profileId, ...rest);
                        out.plan.scale = extent.scale;
                    } else out = plan(given, profileId, ...rest);
                    return out;
                };
                return project.id;
            }, [sample, real ? 'ortho' : '']);
            await page.evaluate(id => { location.hash = '#' + id + '/print'; }, id);
            const stored = () => page.evaluate(id => JSON.parse(sessionStorage.getItem('route-map-preview:map:' + id)), id);
            const press = name => page.getByRole('button', { name, exact: true }).click();
            const choice = name => page.locator('.map-print-side .map-field').filter({ has: page.getByText(name, { exact: true }) }).locator('select');

            // Vecā lapa ar 1:25 000 netiek nodrukāta maldinoši; ar vienu pogu to sakārto.
            await page.getByText('Simulētajam režģim vajag citus iestatījumus').waitFor();
            assert.equal(await page.getByRole('button', { name: 'Izveidot PDF' }).isVisible(), false);
            await press('Sakārtot lapu');
            let sheet = (await stored()).printProfiles[0];
            assert.deepEqual([sheet.extent.scale, sheet.grid.stepM, sheet.grid.type], [5000, 200, 'lks92']);

            // Maršruts A4 lapā 1:5 000 neietilpst: sīkāku mērogu nepiedāvā, bet lapu var novietot ar roku.
            await page.getByText('Karte neietilpst lapā').waitFor();
            assert.equal(await page.getByRole('button', { name: /^1:/ }).count(), 0);
            await press('Novietot ar roku');
            sheet = (await stored()).printProfiles[0];
            assert.deepEqual([sheet.extent.area, sheet.extent.scale], ['center', 5000]);
            await page.getByRole('button', { name: 'Izveidot PDF' }).waitFor();

            // Mērogu un soli mainīt nevar; režģa izvēlē nav MGRS, un abi mērogi ir uzrakstīti.
            await page.evaluate(() => { for (const d of document.querySelectorAll('.map-section')) d.open = true; });
            assert.deepEqual(await choice('Mērogs').locator('option').evaluateAll(all => all.map(o => o.value)), ['5000']);
            assert.deepEqual(await choice('Režģis').locator('option').evaluateAll(all => all.map(o => o.textContent.replace(/\s/g, ' '))), ['Bez režģa', 'Simulēts 1:25 000']);
            assert.equal(await choice('Režģa solis').count(), 0);
            const note = (await page.locator('.map-print-side').innerText()).replace(/\s+/g, ' ');
            assert.match(note, /Simulēts mācību režģis 1:25 000\. Lapa ir īstajā mērogā 1:5 ?000, un 1 km kartē ir 200 m dabā\./);
            await choice('Režģis').selectOption('none');
            await choice('Režģis').selectOption('lks92');
            assert.equal((await stored()).printProfiles[0].grid.stepM, 200);
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

            if (real) {
                const texts = await page.evaluate(id => mapEngine.planPrint(routeMapStore.create({ storage: sessionStorage, prefix: 'route-map-preview:' }).get(id), 'pp-vecs').plan.items.map(i => i.text).filter(Boolean).map(t => t.replace(/\u00a0/g, ' ')), id);
                assert.ok(texts.includes('Simulēts mācību režģis 1:25 000') && texts.includes('Īstais mērogs 1:5 000 · 1 km kartē = 200 m dabā'));
                assert.ok(!texts.some(t => /LKS|500 000|300 000/.test(t)));
                const saved = page.waitForEvent('download');
                await press('Izveidot PDF');
                const file = path.join(require('node:os').tmpdir(), 'simulated-' + device + '.pdf');
                await (await saved).saveAs(file);
                assert.ok(fs.statSync(file).size > 5000);
                await page.screenshot({ path: file.replace('.pdf', '.png'), fullPage: true });
            }
            assert.deepEqual(errors, []);
            console.log('routemap-print-simulated: ' + device + ' OK');
            await context.close();
        }
    } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
