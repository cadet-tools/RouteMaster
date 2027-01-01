'use strict';
// RouteCards «Izglītojamā skats»: the simulated participant gets the same interactive map as the real one in RouteWrite.
// node tests/write-map-simulation.cjs <build with ROUTE_MAP=1 and an engine>   Synthetic data only.
const assert = require('node:assert/strict');
const { BASE, serve, ready, finishTutorial, launch } = require('./write-map-lib.cjs');
const example = require('../docs/routemap/examples/published-instructor.json');
const SHOTS = process.env.SHOTS, EXPECTED = ['compass', 'coordinateScale', 'ruler'];

async function main(dir) {
    const browser = await launch();
    try {
        const { context } = await serve(browser, dir, { viewport: { width: 1500, height: 1000 }, acceptDownloads: true }), errors = [];
        context.on('weberror', e => errors.push(e.error().message));
        const page = await context.newPage();
        await page.goto(BASE + 'routecards/'); await ready(page);
        const published = structuredClone(example);
        published.snapshot.source.layerId = published.snapshot.layers[0].id = 'topo50';
        published.snapshot.points[1].code = 'ZQX71';
        await page.evaluate(async map => {
            await createTask(false, true); title = 'Meža aplis'; refs = sampleRefs(8).slice(0, 5);
            routeSuite.write('map-pub:' + map.id, map);
            activeRecord().mapLink = { projectId: map.projectId, projectRevision: map.projectRevision, routeId: 'rt-1', publishedMapId: map.id, calc: { grid: 'lks92', digits: 8 } };
            saveWorkspace();
        }, published);
        const stored = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([key]) => /map-pub|workspace|completion|draft|student/i.test(key)).sort()));
        const open = async (scene, device = 'desktop', rules = 'simulation') => {
            await page.evaluate(([s, d, r]) => { previewScene = s; previewDevice = d; previewRules = r; page = 'student'; render(); }, [scene, device, rules]);
            const frame = await (await page.locator('#devFrame').elementHandle()).contentFrame();
            await frame.waitForURL(url => url.search.includes('d=' + device) && url.search.includes(rules === 'real' ? 'real=1' : 'sc=' + scene));
            await ready(frame);
            return frame;
        };
        const mapShown = async frame => {
            await frame.waitForFunction(() => document.querySelector('#rwm-canvas .leaflet-marker-pane') && document.getElementById('rwm-message').hidden);
            assert.equal(await frame.evaluate(() => JSON.stringify(publicTask).match(/ZQX71|"lat"|projectId|publishedMapId/)?.[0] || ''), '');
        };
        const note = () => page.locator('#simMap').innerText();
        const use = change => page.evaluate(next => { activeRecord().mapUse = next; saveWorkspace(); }, change);

        // No choice and a paper map: no map in the simulation, and the page says why.
        let frame = await open('work');
        assert.match(await note(), /nav izvēlēts/);
        assert.equal(await frame.locator('#rwm-pane').count(), 0);
        await use({ mode: 'paper' });
        frame = await open('work');
        assert.match(await note(), /fiziska/);
        assert.equal(await frame.locator('#rwm-pane').count(), 0);

        // An interactive map, before publishing.
        await use({ mode: 'digital', tools: EXPECTED, controls: { zoom: true, pan: true, grid: true }, show: { points: true, grid: true } });
        const before = await stored();
        frame = await open('work'); await mapShown(frame);
        assert.match(await note(), /interaktīva/);
        const instruments = await frame.evaluate(() => mapEngine.version !== 'stub');
        if (instruments) {
            assert.deepEqual(await frame.evaluate(() => [...document.querySelectorAll('[data-rwm^="tool:"]')].map(e => e.dataset.rwm.slice(5))), EXPECTED);
            await frame.locator('[data-rwm="tool:compass"]').click();
            await frame.locator('.vci-compass').waitFor();
        }
        if (SHOTS) await page.screenshot({ path: SHOTS + '/sim-desktop.png' });
        // The phone: the card first, the map behind its button.
        frame = await open('work', 'phone');
        await frame.locator('[data-rwm="view:map"]').click(); await mapShown(frame);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/sim-phone.png' });
        // The map is hidden whenever the card is hidden, as in RouteWrite.
        frame = await open('incident');
        assert.ok(!await frame.locator('#rwm-pane').isVisible(), 'hidden while the work is stopped');
        frame = await open('start');
        assert.ok(!await frame.locator('#rwm-pane').isVisible(), 'hidden before the start');
        // The real rules: the instructor goes through the practice and the start like a participant.
        frame = await open('start', 'desktop', 'real');
        await finishTutorial(frame);
        await frame.evaluate(() => { name = 'Anna Testa'; studentGroup = 'Grupa A'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; render(); });
        await mapShown(frame);
        assert.equal(await stored(), before, 'the simulation writes nothing');
        assert.equal(await page.evaluate(() => publicTask), null, 'nothing is published');

        // A remote group, and a simulated training grid: the task has to carry its two scales, or the map is refused.
        const alone = await context.newPage();
        await alone.emulateMedia({ colorScheme: 'dark' });
        await alone.goto(BASE + 'routecards/?preview=1&rm=1&d=desktop&sim=run&sc=work'); await ready(alone); await mapShown(alone);
        assert.equal(await alone.evaluate(() => publicTask.rm), 1);
        if (SHOTS) await alone.screenshot({ path: SHOTS + '/sim-remote-dark.png' });
        const grid = simulation => page.evaluate(([id, value]) => {
            const map = routeSuite.read('map-pub:' + id); map.v = value ? 4 : 1;
            if (value) map.snapshot.grid.simulation = value; else delete map.snapshot.grid.simulation;
            routeSuite.write('map-pub:' + id, map);
            activeRecord().mapLink.calc = { grid: value ? 'simulated' : 'lks92', digits: 8, ...(value ? { simulation: value } : {}) }; saveWorkspace();
        }, [published.id, simulation]);
        await grid({ realScale: 5000, scale: 25000, anchor: { e: 506000, n: 312000 }, as: { e: 10000, n: 20000 } });
        await alone.reload(); await ready(alone);
        if (instruments) await mapShown(alone);
        assert.deepEqual(await alone.evaluate(() => publicTask.sim), { scale: 25000, realScale: 5000 });
        await grid(null); await alone.close();

        // The link for another device carries the map, and the map works there on its own.
        const link = await page.evaluate(() => phoneSimulationLink());
        const other = await serve(browser, dir, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), phone = await other.context.newPage();
        phone.on('pageerror', e => errors.push(e.message));
        await phone.goto(link); await ready(phone);
        await Promise.all([phone.waitForEvent('load'), phone.evaluate(() => changeLanguage('en'))]); await ready(phone);   // before the start, as the participant can
        await finishTutorial(phone);
        await phone.evaluate(() => { name = 'Anna Testa'; studentGroup = 'Grupa A'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; render(); });
        await phone.locator('[data-rwm="view:map"]').click(); await mapShown(phone);
        assert.match(await phone.locator('#rwm-tabs').innerText(), /Map[\s\S]*Card/);
        assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (SHOTS) await phone.screenshot({ path: SHOTS + '/sim-link-phone.png' });
        await other.context.close();

        // A published card: the map it was published with.
        await page.evaluate(async () => { toolConfirmGrading(); await createGroupSession(workspace.activeId, 'Grupa A', ''); await publish(true); });
        frame = await open('work'); await mapShown(frame);
        assert.equal(await frame.evaluate(() => publicTask.mp.h), await page.evaluate(() => publicTask.mp.h));

        // A local map: it opens by itself beside the card, and another device asks for its file, like in the real work.
        await page.evaluate(async id => {
            await createTask(false, true); title = 'Vietējā karte'; refs = sampleRefs(8).slice(0, 5);
            const canvas = Object.assign(document.createElement('canvas'), { width: 900, height: 600 }), ink = canvas.getContext('2d');
            ink.fillStyle = '#e9efdc'; ink.fillRect(0, 0, 900, 600); ink.strokeRect(100, 100, 500, 300);
            const blob = await new Promise(done => canvas.toBlob(done, 'image/png')), sum = new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()));
            await routeMapAssets.put('asset-sim', blob);
            const map = routeSuite.read('map-pub:' + id); map.id = 'pub-sim-image';
            map.snapshot.source = { kind: 'image', assetId: 'asset-sim', sha256: [...sum].map(b => b.toString(16).padStart(2, '0')).join(''), widthPx: 900, heightPx: 600, fileName: 'karte.png', page: null, georef: 'calibrated', rights: map.snapshot.source.rights,
                calibration: { grid: 'lks92', pairs: [{ x: 0, y: 600, e: 506000, n: 313000 }, { x: 900, y: 0, e: 507800, n: 314200 }], residualM: null } };
            map.snapshot.layers = []; map.snapshot.points.forEach((p, i) => { p.pos = { space: 'image', x: 180 + i * 90, y: 300 }; });
            routeSuite.write('map-pub:' + map.id, map);
            activeRecord().mapLink = { projectId: map.projectId, projectRevision: map.projectRevision, publishedMapId: map.id, calc: { grid: 'lks92', digits: 8 } };
            activeRecord().mapUse = { mode: 'digital', tools: [], controls: { zoom: true, pan: true }, show: { points: true } };
            saveWorkspace();
        }, published.id);
        frame = await open('work'); await mapShown(frame);
        await page.waitForFunction(() => /kartes failu/.test(document.getElementById('simMap').innerText));
        await page.evaluate(() => showPhoneSimulationQR());
        const [file] = await Promise.all([page.waitForEvent('download'), page.locator('[data-sim-file]').click()]);
        if (SHOTS) await page.screenshot({ path: SHOTS + '/sim-dialog.png' });
        const second = await serve(browser, dir, { viewport: { width: 1280, height: 900 } }), desk = await second.context.newPage();
        desk.on('pageerror', e => errors.push(e.message));
        await desk.goto(await page.evaluate(() => phoneSimulationLink())); await ready(desk);
        await desk.locator('#rwm-file input').setInputFiles(await file.path());
        await desk.locator('#rwm-file').waitFor({ state: 'hidden' });
        await finishTutorial(desk);
        await desk.evaluate(() => { name = 'Anna Testa'; studentGroup = 'Grupa A'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; render(); });
        await mapShown(desk);
        await second.context.close();
        // The picture is gone: the leader reads why, and the card still opens.
        await page.evaluate(() => { document.getElementById('phoneSimulationQR').close(); return routeMapAssets.remove?.('asset-sim') ?? routeMapAssets.put('asset-sim', null); });
        frame = await open('work');
        await page.waitForFunction(() => /nav šajā ierīcē/.test(document.getElementById('simMap').innerText));
        assert.equal(await frame.locator('#rwm-pane').count(), 0);

        assert.deepEqual(errors, []);
        console.log('write-map-simulation: OK' + (instruments ? '' : ' (stand-in engine: without instruments)'));
    } finally { await browser.close(); }
}
main(process.argv[2]).catch(error => { console.error(error); process.exit(1); });
