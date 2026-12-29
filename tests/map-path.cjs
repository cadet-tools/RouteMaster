'use strict';
// Ceļš pa ceļiem un takām, pagriezieni un augstuma grafiks; režģa krāsa, funkciju meklētājs, tēmas poga, visi simulācijas mērogi
// un drukas bultiņas. Īstais dzinējs, zīmēta karte; ceļu un augstumu serveru atbildes ir izdomātas.
const assert = require('node:assert/strict');
const path = require('node:path');
const { run } = require('./map-flow.cjs');
const shots = process.env.MAP_SHOTS;
const W = 900, H = 1300; // stāvus lapa, 1 attēla punkts = 2 m

module.exports = async ({ browser, site }) => {
    for (const [name, options] of [['dators', { viewport: { width: 1366, height: 768 } }], ['telefons', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true }]].filter(([x]) => !process.env.MAP_ONLY || x === process.env.MAP_ONLY)) {
        const context = await browser.newContext(options), page = await context.newPage(), errors = [], phone = name === 'telefons', asked = [];
        context.setDefaultTimeout(12000);
        page.on('pageerror', e => errors.push(e.message));
        let shot = 0, answer = 'ok';
        const look = async step => { assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), step + ': horizontāla pārplūde'); if (shots) await page.screenshot({ path: path.join(shots, `cels-${name}-${++shot}-${step}.png`) }); };
        const press = label => page.getByRole('button', { name: label, exact: true }).click();
        const project = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
        const tab = async text => { await page.locator('.map-tabs a', { hasText: text }).click(); await page.locator('.map-tabs a[aria-current=page]', { hasText: text }).waitFor(); };
        const json = (route, body, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
        // Ceļš ar līkumu katra posma vidū.
        await context.route('https://routing.openstreetmap.de/**', route => {
            const url = new URL(route.request().url());
            asked.push(url.href);
            if (answer === 'none') return json(route, { code: 'NoRoute', message: 'x' }, 400);
            const at = url.pathname.split('/').at(-1).split(';').map(x => x.split(',').map(Number)), bend = (a, b) => [(a[0] + b[0]) / 2 + .001, (a[1] + b[1]) / 2 + .0005];
            const legs = at.slice(1).map((b, i) => ({ distance: 1000 + i * 100, duration: 700, steps: [{ distance: 600, name: 'Meža ceļš', maneuver: { type: i ? 'depart' : 'depart', location: at[i] } }, { distance: 400, name: '', maneuver: { type: 'turn', modifier: 'sharp left', location: bend(at[i], b) } }, { distance: 0, name: '', maneuver: { type: 'arrive', location: b } }] }));
            json(route, { code: 'Ok', routes: [{ distance: 1, duration: 1, geometry: { type: 'LineString', coordinates: at.flatMap((a, i) => i ? [bend(at[i - 1], a), a] : [a]) }, legs }], waypoints: [] });
        });
        await context.route('https://api.open-meteo.com/**', route => { const n = new URL(route.request().url()).searchParams.get('latitude').split(',').length; asked.push(route.request().url()); json(route, { elevation: Array.from({ length: n }, (_, i) => 20 + 40 * Math.sin(i / (n - 1) * Math.PI)) }); });
        try {
            await page.goto(site + 'routemap/');
            // Tēmas poga ir galvenē un strādā uzreiz.
            const dark = () => page.evaluate(() => document.documentElement.dataset.theme), first = await dark();
            await page.locator('#theme').click();
            assert.notEqual(await dark(), first);
            await look('tema');
            await page.locator('#theme').click();
            assert.equal(await dark(), first);

            const picture = Buffer.from(await page.evaluate(([W, H]) => {
                const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
                g.fillStyle = '#e7f0dc'; g.fillRect(0, 0, W, H); g.strokeStyle = '#b08050'; g.lineWidth = 3;
                for (let i = 1; i < 9; i++) { g.beginPath(); g.ellipse(W * .55, H * .45, i * 45, i * 65, .4, 0, 7); g.stroke(); }
                g.strokeStyle = '#333'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8);
                return c.toDataURL('image/png').split(',')[1];
            }, [W, H]), 'base64');
            await press('Jauna karte');
            const dialog = page.getByRole('dialog');
            await dialog.locator('select').first().selectOption('file');
            await dialog.locator('input[type=file]').setInputFiles({ name: 'lapa.png', mimeType: 'image/png', buffer: picture });
            await press('Izveidot');
            const image = page.locator('.map-canvas img.leaflet-image-layer').first();
            await image.waitFor();
            // Funkciju meklētājs darbojas arī pirms kalibrēšanas, un vietu bez kalibrēšanas nemeklē.
            const query = page.locator('.studio-search input'), hits = () => page.locator('.studio-function').allTextContents();
            await query.fill('kalibret'); assert.deepEqual(await hits(), ['Kalibrēt karti']);
            await query.fill('');
            await page.evaluate(([W, H]) => {
                const store = routeMapStore.create({ storage: localStorage }), p = store.get(location.hash.slice(1).split('/')[0]);
                p.source = mapEngine.calibrate(p.source, [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => ({ x, y, e: 509830 + x * 2, n: 312760 - y * 2 }))).source;
                p.grid = { type: 'lks92', stepM: 1000 };
                store.save(p);
            }, [W, H]);
            await page.reload(); await image.waitFor();

            // Meklētājs: griešana, krāsa, augstums; saprot arī citas galotnes un vairākus vārdus.
            for (const [text, wanted] of [['apgriezt režģi', 'Nogriezt lieko režģi'], ['apgriezt karti', 'Apgriezt karti'], ['kā nogriezt režģi', 'Nogriezt lieko režģi'], ['režģa krāsu', 'Režģa krāsa'], ['augstumlīkne', 'Ceļš un augstuma grafiks'], ['drukāt', 'Drukāt karti'], ['tumšs', 'Tumšs vai gaišs izskats'], ['simulēts mērogs', 'Simulēts mācību režģis un mērogi']]) {
                await query.fill(text); assert.equal((await hits())[0], wanted, text);
            }
            await query.fill('Meža iela 5'); assert.deepEqual(await hits(), []);
            await query.fill('509900 312500'); assert.deepEqual(await hits(), []);
            await query.fill('apgriezt režģi'); await look('mekletajs');
            await page.locator('.studio-function').first().click();
            await page.getByText('Pavelc sarkanās kastes malas').waitFor();
            await press('Atcelt');

            // Režģa krāsa kartē un tāda pati drukā.
            await query.fill('režģa krāsa'); await page.locator('.studio-function').first().click();
            await page.locator('.grid-color').waitFor();
            await page.getByRole('button', { name: 'Režģa krāsa #c00000', exact: true }).click();
            await page.waitForFunction(() => [...document.querySelectorAll('.leaflet-vceGrid-pane path')].some(x => x.getAttribute('stroke') === '#c00000'));
            assert.deepEqual([(await project()).v, (await project()).look.gridColor], [7, '#c00000']);
            await look('rezga-krasa');

            // Punkti un maršruts.
            await page.evaluate(() => {
                const store = routeMapStore.create({ storage: localStorage }), p = store.get(location.hash.slice(1).split('/')[0]);
                for (const [x, y] of [[200, 1100], [380, 700], [650, 500], [500, 250]]) routeMapEdits.addPoint(p, { space: 'image', x, y }, p.routes[0]?.id ?? null);
                store.save(p);
            });
            await page.reload(); await image.waitFor();
            await tab('Maršruts');
            const panel = page.locator('.path-panel');
            assert.equal(asked.length, 0, 'bez pogas nekur neko nesūta');
            const straights = { count: () => page.locator('.map-canvas path[stroke-dasharray]').evaluateAll(all => all.filter(x => x.getBBox().width > 1).length) };
            assert.equal(await straights.count(), 1, 'bez ceļa redzamas taisnes');
            await panel.getByRole('button', { name: 'Kājām', exact: true }).click(); // pietiek izvēlēties veidu
            await panel.locator('.path-chart').waitFor();
            assert.match(asked[0], /routed-foot\/route\/v1\/foot\/24\.\d+,56\.\d+;/);
            assert.ok(!/KP1|lapa/.test(asked.join()), 'nosaukumus nesūta');
            assert.match(await panel.locator('.path-stats').textContent(), /3\s?300 m/);
            assert.match(await panel.locator('.path-foot').textContent(), /20 m.*60 m.*\+40 m.*−40 m/);
            const line = page.locator('.map-canvas path.vce-track');
            assert.ok(await line.count() > 0, 'ceļš ir kartē');
            const saved = (await project()).plan.paths[0];
            assert.deepEqual([saved.kind, saved.legs.length, saved.heights.length], ['walk', 3, 100]);
            await panel.locator('.path-chart').scrollIntoViewIfNeeded();
            const chart = await panel.locator('.path-chart').boundingBox();
            await page.mouse.move(chart.x + chart.width * .55, chart.y + chart.height / 2);
            assert.match(await panel.locator('.path-tell').textContent(), /km · (5|6)\d m/);
            assert.equal(await page.locator('.vce-track-spot').count(), 1, 'grafika vieta ir kartē');
            await look('augstums');
            // Pavelkot rokturi, grafiks aizņem visu paneļa platumu, bet burti un augstums nepieaug.
            const handle = page.locator('[role=separator]');
            if (page.viewportSize().width > 900) {
                const tall = chart.height, at = await handle.boundingBox();
                await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2); await page.mouse.down(); await page.mouse.move(at.x - 420, at.y + at.height / 2, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(400);
                const [wide, room, svg] = [await panel.locator('.path-heights').boundingBox(), await panel.boundingBox(), await panel.locator('.path-chart').boundingBox()];
                assert.ok(room.width > 640 && Math.abs(wide.width - room.width) < 3 && svg.width > wide.width - 40 && svg.height < tall * 1.6, JSON.stringify([wide, room, svg, tall]));
                await look('augstums-plats'); await handle.dblclick(); await page.waitForTimeout(300);
            }
            // Taisnes ir paslēptas, un tās var ieslēgt.
            assert.equal(await straights.count(), 0);
            await panel.getByLabel('Taisnes starp punktiem').check(); assert.equal(await straights.count(), 1);
            await panel.getByLabel('Taisnes starp punktiem').uncheck(); assert.equal(await straights.count(), 0);
            // Pārējie grafiki; laika plāns rēķina pa ceļu, nevis taisnē.
            await panel.getByRole('button', { name: 'Stāvums', exact: true }).click();
            assert.match(await panel.locator('.path-foot').textContent(), /Stāvākais kāpums\d+ %.*Stāvāks par 10 %\d+ m/);
            await look('stavums');
            await panel.getByRole('button', { name: 'Posmi', exact: true }).click();
            assert.equal(await panel.locator('.path-bars>div').count(), 3);
            assert.match(await panel.locator('.path-legs').textContent(), /1200 m|1\s200 m/);
            await look('posmi');
            assert.match(await page.locator('.plan-times tfoot').textContent(), /3\s?300 m/);
            await panel.getByRole('button', { name: 'Augstums', exact: true }).click();
            // Tas pats veids atkal: serverim neprasa vēlreiz.
            const first2 = asked.length;
            await panel.getByRole('button', { name: 'Ar velosipēdu', exact: true }).click(); await panel.locator('.path-stats', { hasText: 'Ar velosipēdu' }).waitFor();
            assert.match(asked[first2], /routed-bike/);
            const second = asked.length;
            await panel.getByRole('button', { name: 'Kājām', exact: true }).click(); await panel.locator('.path-stats', { hasText: 'Kājām' }).waitFor();
            assert.equal(asked.length, second);
            // «Noformējums»: abas līnijas izslēdz un ieslēdz neatkarīgi, un izvēle paliek pēc pārlādes.
            const goTab = name => page.locator('.map-tabs a', { hasText: name }).click(), lines = page.locator('.map-line-choice');
            await goTab('Noformējums');
            await lines.getByLabel('Ceļš pa ceļiem un takām').uncheck(); assert.equal(await line.count(), 0); assert.equal(await straights.count(), 0);
            await look('linijas');
            await lines.getByLabel('Taisnes starp punktiem').check(); assert.equal(await straights.count(), 1);
            await lines.getByLabel('Taisnes starp punktiem').uncheck();
            await page.reload(); await lines.waitFor({ state: 'attached' }); await page.waitForTimeout(400);
            if (!await lines.isVisible()) await page.locator('.tool-panel').click();
            assert.deepEqual([await line.count(), await straights.count()], [0, 0]);
            await lines.getByLabel('Ceļš pa ceļiem un takām').check(); assert.ok(await line.count() > 0);
            await goTab('Maršruts'); await panel.locator('.path-chart').waitFor();
            // Rokturis starp karti un paneli: ar peli, tastatūru, paliek pēc pārlādes, dubultklikšķis atjauno.
            const grip = page.locator('.studio-panel .map-divider'), size = () => page.locator('.studio-panel').evaluate((e, f) => Math.round(f ? e.offsetHeight : e.offsetWidth), phone), was = await size(), g = await grip.boundingBox();
            await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await page.mouse.down(); await page.mouse.move(g.x + g.width / 2 - (phone ? 0 : 120), g.y + g.height / 2 - (phone ? 90 : 0), { steps: 6 }); await page.mouse.up();
            assert.ok(Math.abs(await size() - was - (phone ? 90 : 120)) <= 3, was + ' → ' + await size());
            await look('rokturis');
            await grip.focus(); await page.keyboard.press(phone ? 'ArrowDown' : 'ArrowRight');
            const kept = await size(); assert.ok(Math.abs(kept - was - (phone ? 66 : 96)) <= 4);
            await page.reload(); await image.waitFor(); if (phone && !await panel.isVisible()) await page.locator('.tool-panel').click();
            await panel.waitFor(); assert.ok(Math.abs(await size() - kept) <= 2, 'izmērs paliek');
            await grip.dblclick(); assert.ok(Math.abs(await size() - was) <= 2, 'dubultklikšķis atjauno');
            await panel.locator('.path-chart').scrollIntoViewIfNeeded();
            // Grafiks ņem krāsu no kopējās tēmas, arī pielāgotas.
            const colour = () => page.evaluate(() => [getComputedStyle(document.querySelector('.path-chart .line')).stroke, getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()]);
            const plain = await colour(), style = await page.evaluate(() => themePref());
            await page.evaluate(() => setStyle('custom', '#3a1420'));
            await page.waitForTimeout(400);
            const own = await colour();
            assert.notEqual(own[0], plain[0]);
            assert.equal(own[0], await page.evaluate(c => { const x = document.createElement('i'); x.style.color = c; document.body.append(x); const v = getComputedStyle(x).color; x.remove(); return v; }, own[1]));
            await look('augstums-sava-tema');
            await page.evaluate(x => setStyle(x), style);
            await panel.locator('.path-steps summary').click();
            assert.match(await panel.locator('.path-step').nth(1).textContent(), /^Griezies asi pa kreisi400 m$/);
            await panel.locator('.path-step').nth(1).click();
            await page.waitForTimeout(400);
            assert.equal(await page.locator('.vce-track-spot').count(), 1);
            await look('pagrieziens');
            if (phone) await page.locator('.tool-panel').click();

            // Kartītes atbildes paliek taisnē; pārbīdot secību, vecais ceļš vairs neder.
            await page.locator('.map-order li').nth(1).getByRole('button', { name: /vēlāk/ }).click();
            await panel.getByText('iepriekšējais ceļš vairs neder').waitFor();
            assert.equal(await line.count(), 0);
            // Pēc brīža ceļu atjauno pats; «Atsaukt» to atkal nesāk.
            await panel.locator('.path-chart').waitFor(); assert.ok(await line.count() > 0);
            await page.getByRole('button', { name: 'Atsaukt', exact: true }).first().click();
            await panel.getByText('iepriekšējais ceļš vairs neder').waitFor(); await page.waitForTimeout(1500);
            assert.equal(await line.count(), 0, 'pēc «Atsaukt» rīks neiejaucas');
            // Serveris ceļu neatrod: skaidrs teksts, taisne strādā bez ceļu servera.
            answer = 'none';
            await panel.getByRole('button', { name: 'Ar auto', exact: true }).click();
            await page.getByText('Starp šiem punktiem ceļu neatradu').waitFor();
            assert.match(asked.at(-1), /routed-car\/route\/v1\/driving/);
            const before = asked.length;
            await panel.getByRole('button', { name: 'Taisnē', exact: true }).click();
            await panel.locator('.path-chart').waitFor();
            assert.equal(asked.length, before + 1, 'taisnei vajag tikai augstumu');

            // Druka: karte stāvus lapas vidū, bultiņas līdz pirmajai kustībai.
            await tab('Druka');
            await press('Jauna vadītāja karte');
            await page.locator('.map-pull').waitFor();
            const plan = change => page.evaluate(() => { const d = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]), p = d.printProfiles[0], r = mapEngine.planPrint(d, p.id, { tracks: [{ line: d.plan.paths[0].line, color: '#1565c0', widthMm: .9 }] }).plan; return { scale: r.scale, frame: r.frame, sim: r.simulation, track: r.items.filter(i => i.kind === 'track').length, page: p.page, grid: p.grid, extent: p.extent }; }, change);
            let now = await plan();
            assert.deepEqual([now.page.orientation, now.grid.color, now.track > 0], ['portrait', '#c00000', true]);
            if (!phone) { // rokturis ir arī drukā, un lapa paliek blakus iestatījumiem
                const side = page.locator('.map-print-side'), was = await side.boundingBox(), main = await page.locator('.map-print-main').boundingBox(), g = await page.locator('.map-print>.map-divider').boundingBox();
                assert.ok(main.x + main.width <= was.x && Math.abs(main.y - was.y) < 40, 'lapa un iestatījumi blakus');
                await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await page.mouse.down(); await page.mouse.move(g.x + g.width / 2 - 80, g.y + g.height / 2, { steps: 5 }); await page.mouse.up();
                assert.ok(Math.abs((await side.boundingBox()).width - was.width - 80) <= 3);
            }
            await look('druka-bultinas');
            if (phone) await page.locator('.map-nudge button').nth(1).click();
            else {
                const f = await page.locator('.map-sheet>*').first().boundingBox();
                await page.mouse.move(f.x + f.width / 2, f.y + f.height / 2); await page.mouse.down(); await page.mouse.move(f.x + f.width / 2 + 40, f.y + f.height / 2 + 30, { steps: 5 }); await page.mouse.up();
            }
            await page.locator('.map-pull').waitFor({ state: 'hidden' });
            await look('druka-pakustinata');

            // Simulētais režģis ar citiem mērogiem Studio un drukā.
            await tab('Karte');
            await query.fill('simulēts'); await page.locator('.studio-function').first().click();
            const pop = page.locator('.studio-pop');
            await pop.getByLabel('Simulēts mācību režģis').check();
            await pop.locator('[name=sim-real]').selectOption('10000');
            await pop.locator('[name=sim-scale]').selectOption('50000');
            now = (await project()).grid;
            assert.deepEqual([now.simulation.realScale, now.simulation.scale, now.stepM], [10000, 50000, 200]); // a 2 cm square: the 1:50 000 reader scale
            await look('simulacija');
            await pop.locator('[name=sim-e]').fill('11'); await pop.locator('[name=sim-e]').press('Enter');
            assert.equal((await project()).grid.simulation.as.e, 11000);
            // A 1:50 000 grid chosen before 5.19.509 has a line every 2 km, so its numbers still go by two.
            await page.evaluate(() => { const s = routeMapStore.create({ storage: localStorage }), d = s.get(location.hash.slice(1).split('/')[0]); d.grid.stepM = 400; const { as, anchor } = d.grid.simulation; as.e = 10000; for (const k of ['e', 'n']) anchor[k] = Math.floor(anchor[k] / 400) * 400; s.save(d); });
            await page.reload(); await query.fill('simulēts'); await page.locator('.studio-function').first().click();
            await pop.locator('[name=sim-e]').fill('11'); await pop.locator('[name=sim-e]').press('Enter');
            await page.getByText('Šajā mērogā režģa līnijas ir ik pēc 2 km').waitFor();
            await tab('Druka');
            const keep = async () => { const b = page.getByRole('button', { name: 'Saglabāt kartē', exact: true }); if (await b.isVisible()) await b.click(); };
            await keep();
            const scale = page.locator('.map-print-side .map-field', { hasText: /^Mērogs/ }).locator('select');
            await page.waitForTimeout(600);
            if (phone) await page.locator('.map-print-side summary', { hasText: 'Lapa un mērogs' }).click(); // telefonā sadaļas ir aizvērtas
            for (const v of ['5000', '10000', '25000', '50000', '2000']) {
                await scale.selectOption(v);
                await keep();
                now = await plan();
                assert.deepEqual([now.scale, now.sim.scale], [+v, +v * 5], v);
                assert.equal(await page.locator('.map-print .map-warn', { hasText: 'nevar izdrukāt' }).count(), 0);
            }
            await scale.selectOption('5000');
            await page.waitForTimeout(500);
            await look('druka-simulacija');
            assert.deepEqual(errors, []);
        } catch (e) { await look('kluda').catch(() => {}); throw e; } finally { await context.close(); }
    }
    console.log('map-path: OK');
};
if (require.main === module) run(module.exports);
