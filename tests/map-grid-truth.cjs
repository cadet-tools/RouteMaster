'use strict';
// Vai režģis savā kartē ir tur, kur tam jābūt: karti ar iedrukātām patiesām LKS-92 līnijām kalibrē lietotāja ceļā, ar klikšķiem,
// kas kļūdās par pāris pikseļiem, un dzinēja līnijas salīdzina ar iedrukātajām un ar tiešsaistes kartes režģi tajā pašā vietā.
const assert = require('node:assert/strict');
const path = require('node:path');
const { run } = require('./map-flow.cjs');
const shots = process.env.MAP_SHOTS;
const W = 1430, H = 1010, MID = { e: 510500, n: 312300 }, WEB = 1.8; // Web Mercator metri pikselī; dabā ap 1 m
// Klikšķu kļūdas ekrāna pikseļos: vispirms savā, tad tiešsaistes kartē.
const SLIPS = [[1, -1, 2, 1], [-1, 1, -2, 2], [1, 1, 1, -2], [-1, -1, -1, -2]];

module.exports = async ({ browser, site }) => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } }), page = await context.newPage(), errors = [], report = {};
    context.setDefaultTimeout(12000);
    page.on('pageerror', e => errors.push(e.message));
    const look = async step => { if (shots) await page.screenshot({ path: path.join(shots, `patiess-${step}.png`) }); };
    const press = label => page.getByRole('button', { name: label, exact: true }).click(), part = x => page.locator(`[data-part="${x}"]`);
    const project = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
    // Lapas pikselis vietai dabā: ziemeļi (īstie) uz augšu, kā eksportā no tiešsaistes kartes.
    const helpers = () => page.evaluate(([W, H, MID, WEB]) => {
        const R = 6378137, D = Math.PI / 180, web = p => { const { lat, lng } = mapEngine.geo.fromPlane(p, 'lks92'); return { x: R * lng * D, y: R * Math.log(Math.tan(Math.PI / 4 + lat * D / 2)) }; }, c = web(MID);
        window.truth = p => { const w = web(p); return { x: W / 2 + (w.x - c.x) / WEB, y: H / 2 - (w.y - c.y) / WEB }; };
        // Režģa līnijas uz ekrāna: gali un slīpums grādos.
        window.gridOnScreen = pane => [...document.querySelectorAll(pane + ' path')].map(x => { const m = x.getScreenCTM(), n = x.getTotalLength(), [a, b] = [0, n].map(v => x.getPointAtLength(v).matrixTransform(m)); return { a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y }, n }; }).filter(x => x.n > 120)
            .map(x => { const flat = Math.abs(x.b.x - x.a.x) > Math.abs(x.b.y - x.a.y), [p, q] = flat === (x.a.x < x.b.x) && (flat || x.a.y > x.b.y) ? [x.a, x.b] : flat ? (x.a.x < x.b.x ? [x.a, x.b] : [x.b, x.a]) : (x.a.y > x.b.y ? [x.a, x.b] : [x.b, x.a]); return { flat, p, q, tilt: flat ? Math.atan2(q.y - p.y, q.x - p.x) / D : Math.atan2(q.x - p.x, p.y - q.y) / D }; });
    }, [W, H, MID, WEB]);
    const middle = list => list.sort((a, b) => a - b)[list.length >> 1];
    const tilts = async pane => { const lines = await page.evaluate(pane => gridOnScreen(pane), pane); return { flat: middle(lines.filter(x => x.flat).map(x => x.tilt)), upright: middle(lines.filter(x => !x.flat).map(x => x.tilt)) }; };
    // Lielākais attālums starp dzinēja un iedrukāto līniju, dabas metros; dzinēja līnijas pieder zināmām koordinātām.
    const offTruth = (source, step) => page.evaluate(([source, step]) => {
        let worst = 0;
        const c = source.calibration.pairs, at = p => { // dzinēja vieta attēlā: atrod ar tuvinājumu no placeToGrid
            let x = truth(p);
            for (let i = 0; i < 8; i++) { const g = mapEngine.placeToGrid({ source }, { space: 'image', ...x }, 'lks92'), k = (c[1].e - c[0].e) / (c[1].x - c[0].x); x = { x: x.x + (p.e - g.e) / k, y: x.y - (p.n - g.n) / k }; }
            return x;
        };
        for (let e = 509800; e <= 511200; e += step) for (let n = 311800; n <= 312800; n += step) { const a = at({ e, n }), b = truth({ e, n }); worst = Math.max(worst, Math.hypot(a.x - b.x, a.y - b.y)); }
        return worst; // 1 pikselis ir 1 m
    }, [source, step]);
    try {
        await page.goto(site + 'routemap/');
        await helpers();
        const picture = Buffer.from(await page.evaluate(([W, H]) => {
            const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
            g.fillStyle = '#f7e3cd'; g.fillRect(0, 0, W, H); g.strokeStyle = '#e0007a'; g.lineWidth = 2;
            const line = (a, b) => { const [p, q] = [truth(a), truth(b)]; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); };
            for (let e = 509600; e <= 511400; e += 200) line({ e, n: 311600 }, { e, n: 313000 });
            for (let n = 311600; n <= 313000; n += 200) line({ e: 509600, n }, { e: 511400, n });
            return c.toDataURL('image/png').split(',')[1];
        }, [W, H]), 'base64');
        await press('Jauna karte');
        const dialog = page.getByRole('dialog');
        await dialog.locator('select').first().selectOption('file');
        await dialog.locator('input[type=file]').setInputFiles({ name: 'purvciems.png', mimeType: 'image/png', buffer: picture });
        await press('Izveidot');
        await page.locator('.map-canvas img.leaflet-image-layer').waitFor();
        await press('Abas kartes blakus');
        await page.locator('.vcm-picture img.leaflet-image-layer').first().waitFor();
        await part('layer').selectOption('osm-de');
        const PLACES = [[509900, 311900], [511100, 311900], [511100, 312700], [509900, 312700]].map(([e, n]) => ({ e, n }));
        for (const [i, place] of PLACES.entries()) {
            const [ax, ay, bx, by] = SLIPS[i];
            await part('query').fill(place.e + ' ' + place.n); await part('query').press('Enter');
            const b = await page.locator('.vcm-picture img.leaflet-image-layer').first().boundingBox(), at = await page.evaluate(p => truth(p), place);
            await page.mouse.click(b.x + at.x / W * b.width + ax, b.y + at.y / H * b.height + ay);
            await page.waitForFunction(() => /tiešsaistes kartē\./.test(document.querySelector('[data-part=status]').textContent));
            await page.locator('.vcm-online img.leaflet-tile').first().waitFor();
            const spot = await page.evaluate(place => {
                const { lat, lng } = mapEngine.geo.fromPlane(place, 'lks92');
                const img = [...document.querySelectorAll('.vcm-online img.leaflet-tile')].map(i => ({ i, b: i.getBoundingClientRect(), t: i.src.match(/\/(\d+)\/(\d+)\/(\d+)\.png/)?.slice(1).map(Number) })).filter(i => i.t).sort((a, b) => b.t[0] - a.t[0])[0];
                const [z, x, y] = img.t, r = lat * Math.PI / 180, size = parseFloat(getComputedStyle(img.i).width);
                // Režģa plaknē flīzes ir nedaudz pagrieztas: vietu flīzē pārliek ar tās īsto CSS transformāciju.
                let m = new DOMMatrix(); for (let el = img.i; el; el = el.parentElement) { const { transform } = getComputedStyle(el); if (transform !== 'none') m = new DOMMatrix(transform).multiply(m); }
                const u = ((lng + 180) / 360 * 2 ** z - x - .5) * size, v = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z - y - .5) * size;
                return [img.b.x + img.b.width / 2 + m.a * u + m.c * v, img.b.y + img.b.height / 2 + m.b * u + m.d * v];
            }, place);
            await page.mouse.click(spot[0] + bx, spot[1] + by);
            await page.waitForFunction(n => document.querySelectorAll('.vcm-list li').length === n, i + 1);
        }
        await part('done').click();
        await page.getByText('Karte ir kalibrēta').first().waitFor();
        await page.evaluate(() => { const store = routeMapStore.create({ storage: localStorage }), p = store.get(location.hash.slice(1).split('/')[0]); p.grid = { type: 'lks92', stepM: 200 }; store.save(p); });
        await page.reload(); await page.locator('.map-canvas img.leaflet-image-layer').waitFor();
        await page.waitForFunction(() => document.querySelectorAll('.leaflet-vceGrid-pane path').length > 0);
        await helpers();
        const { source } = await project(), { fit, ...old } = source.calibration;
        assert.equal(fit, 'straight');
        report.own = await tilts('.leaflet-vceGrid-pane');
        report.metres = { straight: await offTruth(source, 200), before: await offTruth({ ...source, calibration: old }, 200) };
        await look('sava');

        // Druka: tās pašas līnijas uz papīra ir taisnā leņķī, un 200 m mērogā 1:5000 ir 40 mm.
        report.print = await page.evaluate(() => {
            const d = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]);
            const r = mapEngine.planPrint(d, { id: 'x', name: 'x', audience: 'participant', page: { size: 'A4', orientation: 'landscape', marginsMm: [10, 10, 10, 10] }, extent: { area: 'route', mode: 'fixed', scale: 5000 }, grid: { type: 'lks92', stepM: 200 } }, {});
            const x = [...new Set(r.plan.items.filter(i => i.kind === 'grid-line' && i.axis === 'E').map(i => Math.round(i.x1 * 100) / 100))].sort((a, b) => a - b);
            return x.slice(1).map((v, i) => v - x[i]);
        });
        assert.ok(report.print.length > 3 && report.print.every(v => Math.abs(v - 40) < .02), JSON.stringify(report.print));

        // Simulētais režģis: tās pašas līnijas, citi numuri.
        await page.locator('.studio-quick').getByRole('button', { name: /Režģis/ }).click();
        await page.locator('.studio-pop input[type=checkbox]').first().check();
        await page.waitForFunction(() => !!routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]).grid.simulation);
        report.simulated = await tilts('.leaflet-vceGrid-pane');
        const { grid: { simulation } } = await project();
        assert.deepEqual([simulation.anchor.e % 200, simulation.anchor.n % 200], [0, 0], 'the simulated lines are lines of the real 200 m grid');
        await look('simulets');

        // Tiešsaistes karte tajā pašā vietā.
        const own = page.url();
        await page.goto(site + 'routemap/'); await press('Jauna karte'); await press('Izveidot');
        await page.locator('.map-canvas .leaflet-tile-pane').waitFor({ state: 'attached' });
        await page.evaluate(MID => { const store = routeMapStore.create({ storage: localStorage }), p = store.get(location.hash.slice(1).split('/')[0]), at = mapEngine.geo.fromPlane(MID, 'lks92'); p.grid = { type: 'lks92', stepM: 200 }; store.save({ ...p, view: { center: { space: 'wgs84', ...at }, zoom: 16, rotationDeg: 0 } }); }, MID);
        await page.reload();
        await page.waitForFunction(() => document.querySelectorAll('.vce-grid-labels span').length > 2);
        await helpers();
        const pane = await page.evaluate(() => [...document.querySelectorAll('.leaflet-pane')].filter(x => x.querySelectorAll(':scope > svg path').length > 5).map(x => '.' + [...x.classList].find(c => /leaflet-.+-pane/.test(c)))[0]);
        // Režģa ziemeļi (noklusējums): līnijas ir taisnas. Ģeogrāfiskie: tiešsaistes, sava un simulētā karte ir slīpa vienādi, par meridiānu konverģenci.
        report.upright = { own: report.own, simulated: report.simulated, online: await tilts(pane) };
        await page.evaluate(() => mapEngine.chooseNorth('geographic')); await page.waitForTimeout(500);
        report.online = await tilts(pane);
        await page.goto(own); await page.reload(); await page.waitForFunction(() => document.querySelectorAll('.leaflet-vceGrid-pane path').length > 0); await helpers();
        report.simulated = await tilts('.leaflet-vceGrid-pane');
        await page.evaluate(() => { const store = routeMapStore.create({ storage: localStorage }), p = store.get(location.hash.slice(1).split('/')[0]); p.grid = { type: 'lks92', stepM: 200 }; store.save(p); });
        await page.reload(); await page.waitForFunction(() => document.querySelectorAll('.leaflet-vceGrid-pane path').length > 0); await helpers();
        report.own = await tilts('.leaflet-vceGrid-pane');
        await look('tiessaistes');
        console.log(JSON.stringify(report, (k, v) => typeof v === 'number' ? +v.toFixed(3) : v));

        for (const key of ['flat', 'upright']) {
            for (const name of ['own', 'simulated', 'online']) assert.ok(Math.abs(report.upright[name][key]) < .01, name + ': grid north is straight up');
            assert.ok(Math.abs(report.online[key] - .137) < .06, 'the online grid turns as the meridian does here');
            assert.ok(Math.abs(report.own[key] - report.online[key]) < .25 && Math.abs(report.simulated[key] - report.own[key]) < .06, key);
        }
        assert.ok(Math.abs(report.own.flat - report.own.upright) < .06, 'the lines of the own map are square to each other');
        assert.ok(report.metres.straight < 10 && report.metres.straight <= report.metres.before + .01, JSON.stringify(report.metres));
        assert.deepEqual(errors, []);
    } catch (e) { await look('kluda'); throw e; } finally { await context.close(); }
    console.log('map-grid-truth: OK');
};
if (require.main === module) run(module.exports);
