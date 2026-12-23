'use strict';
// Drukātā un interaktīvā karte nāk no vienas izdotās versijas: node tests/map-same-version.cjs
// Pēc izdošanas projektu pārtaisa; no kartītes saites drukātajai lapai un RouteWrite kartei jāpaliek pie izdotajiem punktiem.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname;
    // Dzinējs nav šajā repozitorijā, tāpēc te ir imitācija. Īsta dzinēja PDF izmēra dzinēja repozitorija testi.
    const file = name === '/apps/map/engine.js' ? path.join(root, 'tests/routemap-engine-stub.js') : path.join(root, decodeURIComponent(name));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
});
const SCALES = [5000, 10000, 25000, 50000, 100000];
(async () => {
    const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') });
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    try {
        const page = await browser.newPage({ viewport: { width: 1200, height: 850 } }), errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.goto('http://127.0.0.1:' + server.address().port + '/apps/map/index.html');
        await page.waitForFunction(() => typeof routeMapStore !== 'undefined' && Object.keys(sessionStorage).some(k => k.startsWith('route-map-preview:map:')));
        const issued = await page.evaluate(scales => {
            const store = routeMapStore.create({ storage: sessionStorage, prefix: 'route-map-preview:' });
            const id = Object.keys(sessionStorage).find(k => k.startsWith('route-map-preview:map:')).split(':').pop();
            const project = store.get(id);
            project.printProfiles = scales.map(scale => { const p = routeMapPrint.profile(project, 'participant', 'pp-' + scale, 'Karte ' + scale); p.page.size = 'A3'; p.page.orientation = 'landscape'; p.extent.scale = scale; p.extent.paddingM = 0; return p; });
            const version = store.publish(store.save(project)?.id || id);
            const later = store.get(id);
            later.points.forEach((p, i) => { p.pos.lat += .001 * (i + 1); p.name = 'Vēlāk ' + i; });
            store.save(later);
            store.publish(id);
            window.planned = [];
            const plan = mapEngine.planPrint;
            mapEngine.planPrint = (given, profileId, ...rest) => {
                const p = given.printProfiles.find(x => x.id === profileId);
                window.planned.push({ scale: p.extent.scale, points: given.points.map(x => [x.name, x.pos.lat, x.pos.lng]) });
                return plan(given, profileId, ...rest);
            };
            // Tas pats izsaukums, ar ko RouteCards izsniedz RouteWrite interaktīvo karti.
            const shown = routeMapParticipant.toProject(routeMapParticipant.from(store.version(version.id), { show: { points: true, names: true, route: true, grid: true } }).data);
            return {
                id: version.id, points: version.snapshot.points.map(p => [p.name, p.pos.lat, p.pos.lng]),
                changed: store.get(id).points.map(p => [p.name, p.pos.lat, p.pos.lng]),
                shown: shown.points.map(p => [p.name, p.pos.lat, p.pos.lng]), grid: [shown.grid, version.snapshot.grid],
            };
        }, SCALES);
        assert.notDeepEqual(issued.changed, issued.points);

        await page.evaluate(id => { location.hash = '#version/' + id + '/participant'; }, issued.id);
        await page.locator('.stub-sheet').waitFor();
        for (const scale of SCALES) await page.locator('select').filter({ has: page.locator('option', { hasText: 'Karte ' + scale }) }).first().selectOption({ label: 'Karte ' + scale });
        const planned = await page.evaluate(() => window.planned);
        assert.deepEqual([...new Set(planned.map(p => p.scale))].filter(s => SCALES.includes(s)).sort((a, b) => a - b), SCALES);
        for (const sheet of planned) assert.deepEqual(sheet.points, issued.points, 'druka 1:' + sheet.scale + ' nav no izdotās versijas');

        // Dalībnieka datos punktu secība ir cita, tāpēc salīdzina pēc nosaukuma.
        assert.deepEqual(issued.shown.map(p => p[0]).sort(), issued.points.map(p => p[0]).sort());
        issued.shown.forEach(([name, lat, lng]) => {
            const [, wantLat, wantLng] = issued.points.find(p => p[0] === name);
            const off = Math.hypot((lat - wantLat) * 111320, (lng - wantLng) * 111320 * Math.cos(lat * Math.PI / 180));
            assert.ok(off < 0.2, name + ' interaktīvajā kartē ir ' + off.toFixed(2) + ' m no izdotās vietas');
        });
        assert.deepEqual([issued.grid[0].type, issued.grid[0].stepM], [issued.grid[1].type, issued.grid[1].stepM]);
        assert.deepEqual(errors, []);
        console.log('Druka ' + SCALES.length + ' mērogos un interaktīvā karte: viena un tā pati izdotā versija');
    } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
