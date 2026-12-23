'use strict';
// One published map measured in all its three forms with the real engine: the answers RouteMap Studio calculates, the
// printed PDF and the interactive map in RouteWrite, where the ruler, compass, protractor and coordinate scale are laid
// on the points with the mouse, as a participant does. The truth is computed here, not by the engine.
// Path: RouteMap -> version -> RouteCards -> activity -> RouteWrite, once per scale. Synthetic data, blank map tiles.
//   node tests/other-browsers/map-precision.cjs <site built with ROUTE_MAP=1 and the engine> [folder for the results]
// Needs pdftoppm. Prints the largest errors. OLD_COMPASS=1 for an engine before 0.18.1. FLOW=<folder of the tests> takes map-flow.cjs from another checkout.
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), zlib = require('node:zlib');
const { execFileSync } = require('node:child_process'), { chromium } = require('playwright');
const { grade } = require(path.join(process.env.FLOW || path.join(__dirname, '..'), 'map-flow.cjs'));
const [site, out = fs.mkdtempSync(path.join(os.tmpdir(), 'map-precision-'))] = process.argv.slice(2);
const SCALES = (process.env.SCALES || '10000,25000,50000').split(',').map(Number);

// LKS-92 from latitude and longitude (Kruger series), checked against PROJ (EPSG:3059).
const RAD = Math.PI / 180;
function lks(lat, lng) {
    const f = 1 / 298.257222101, n = f / (2 - f), e = Math.sqrt(f * (2 - f)), A = 6378137 / (1 + n) * (1 + n * n / 4 + n ** 4 / 64) * .9996;
    const a = [n / 2 - 2 * n * n / 3 + 5 * n ** 3 / 16, 13 * n * n / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240];
    const s = Math.sin(lat * RAD), t = Math.sinh(Math.atanh(s) - e * Math.atanh(e * s)), d = (lng - 24) * RAD;
    const x = Math.atan2(t, Math.cos(d)), y = Math.asinh(Math.sin(d) / Math.hypot(t, Math.cos(d)));
    let E = y, N = x;
    a.forEach((k, i) => { const m = 2 * (i + 1); E += k * Math.cos(m * x) * Math.sinh(m * y); N += k * Math.sin(m * x) * Math.cosh(m * y); });
    return { e: 500000 + A * E, n: -6000000 + A * N };
}
function geographic({ e, n }) {
    const at = { lat: 57, lng: 24 };
    for (let i = 0; i < 9; i++) { const now = lks(at.lat, at.lng); at.lat += (n - now.n) / 111300; at.lng += (e - now.e) / (111300 * Math.cos(at.lat * RAD)); }
    return at;
}
const known = lks(56.96323488635521, 24.121695014705764);
assert.ok(Math.hypot(known.e - 507400, known.n - 313300) < .002, 'the reference projection');
const R = 6378137, web = ({ lat, lng }) => ({ x: R * lng * RAD, y: R * Math.asinh(Math.tan(lat * RAD)) });
const wrap = d => ((d % 360) + 540) % 360 - 180, angle = (dx, dy) => (Math.atan2(dx, dy) / RAD + 360) % 360, largest = list => Math.max(...list.map(Math.abs));

// Six legs: every quadrant and just beside 0 and 360 degrees. The whole route fits A4 at 1:10 000.
const POINTS = [['S', 'start', 507000, 312000], ['1', 'control', 507006, 312800], ['2', 'control', 507700, 313150], ['3', 'control', 508100, 312350], ['4', 'control', 507400, 311800], ['5', 'control', 506800, 312400], ['F', 'finish', 506795, 313190]]
    .map(([name, role, e, n], i) => ({ id: 'pt-' + i, name, role, e, n }));
const LEGS = POINTS.slice(1).map((b, i) => { const a = POINTS[i]; return { a, b, distance: Math.hypot(b.e - a.e, b.n - a.n), bearing: angle(b.e - a.e, b.n - a.n) }; });
const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), all = Buffer.alloc(body.length + 8); all.writeUInt32BE(data.length); body.copy(all, 4); all.writeUInt32BE(zlib.crc32(body), body.length + 4); return all; };
function plain(w, h) {   // an even sand-coloured picture
    const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array(w).fill([244, 241, 230]).flat())]), head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(Buffer.concat(Array(h).fill(row)), { level: 1 })), chunk('IEND', Buffer.alloc(0))]);
}
const mapTile = route => { const q = new Map([...new URL(route.request().url()).searchParams].map(([k, v]) => [k.toLowerCase(), +v])); return route.fulfill({ contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: plain(q.get('width') || 256, q.get('height') || 256) }); };
const away = url => /^https?:$/.test(url.protocol) && url.origin !== new URL(site).origin;
const offline = async context => {
    await context.route(away, route => route.request().resourceType() === 'script' ? route.abort() : mapTile(route));
    await context.addInitScript(() => { try { sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); } catch { } });
};

// --- The PDF: middle of each printed point, in millimetres.
function printed(pdf) {
    const DPI = 600, MM = 25.4 / DPI, ppm = execFileSync('pdftoppm', ['-r', DPI, '-singlefile', pdf], { maxBuffer: 2 ** 30 }), head = /^P6\s+(\d+)\s+(\d+)\s+255\s/.exec(ppm.subarray(0, 40).toString('latin1'));
    const w = +head[1], h = +head[2], at = head[0].length, seen = new Uint8Array(w * h), blobs = [];
    const red = i => ppm[at + i * 3] - ppm[at + i * 3 + 1] > 90 && ppm[at + i * 3] - ppm[at + i * 3 + 2] > 20 && ppm[at + i * 3 + 2] > 60;
    for (let i = 0; i < w * h; i++) {
        if (seen[i] || !red(i)) continue;
        const stack = [i]; seen[i] = 1;
        let [x0, x1, y0, y1, count] = [1e9, 0, 1e9, 0, 0];
        while (stack.length) {
            const k = stack.pop(), x = k % w, y = (k - x) / w; count++;
            x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
            for (const next of [k - 1, k + 1, k - w, k + w]) if (next >= 0 && next < w * h && !seen[next] && red(next)) { seen[next] = 1; stack.push(next); }
        }
        const size = [(x1 - x0 + 1) * MM, (y1 - y0 + 1) * MM];
        if (size[0] > 3 && size[1] > 3 && size[0] < 9 && Math.abs(size[0] - size[1]) < .4) blobs.push({ x: (x0 + x1 + 1) / 2 * MM, y: (y0 + y1 + 1) / 2 * MM });
    }
    return blobs;
}

// --- The participant's page: places on the screen are read from the page, never from the engine's calculations.
const spots = (page, selector, points) => page.evaluate(([sel, list]) => {
    const el = document.querySelector(sel); let matrix = new DOMMatrix();
    for (let node = el; node; node = node.parentElement) { const { transform } = getComputedStyle(node); if (transform !== 'none') matrix = new DOMMatrix(transform).multiply(matrix); }
    matrix.e = matrix.f = 0;
    const box = el.getBoundingClientRect(), { width, height } = getComputedStyle(el);
    return list.map(([u, v]) => { const p = matrix.transformPoint({ x: (u - .5) * parseFloat(width), y: (v - .5) * parseFloat(height) }); return [box.left + box.width / 2 + p.x, box.top + box.height / 2 + p.y]; });
}, [selector, points]);
const screenAngle = ([ax, ay], [bx, by]) => angle(bx - ax, ay - by);
// Direction on the screen of the top of a part of the compass.
const top = async (page, selector) => page.evaluate(sel => {
    let matrix = new DOMMatrix();
    for (let el = document.querySelector(sel); el; el = el.parentElement) { const { transform } = getComputedStyle(el); if (transform !== 'none') matrix = new DOMMatrix(transform).multiply(matrix); }
    return (Math.atan2(-matrix.c, matrix.d) * 180 / Math.PI + 360) % 360;
}, selector);

async function dragBody(page, id, from, to) {
    const grab = await page.evaluate(([name, dx, dy]) => {
        const pane = document.getElementById('rwm-canvas').getBoundingClientRect(), inside = (x, y) => x > pane.left + 8 && x < pane.right - 8 && y > pane.top + 8 && y < pane.bottom - 8;
        for (let y = pane.top + 10; y < pane.bottom - 10; y += 7) for (let x = pane.left + 10; x < pane.right - 10; x += 7) if (inside(x + dx, y + dy) && document.elementFromPoint(x, y)?.closest(`.vci-${name} .vci-body`)) return [x, y];
        return null;
    }, [id, to[0] - from[0], to[1] - from[1]]);
    assert.ok(grab, id + ' cannot be held');
    await page.mouse.move(...grab); await page.mouse.down(); await page.mouse.move(grab[0] + to[0] - from[0], grab[1] + to[1] - from[1], { steps: 4 }); await page.mouse.up();
}
// Puts the place `mark` of the drawing on `to`, in up to three corrections, as a person does.
async function put(page, id, mark, to) {
    for (let i = 0; i < 4; i++) { const [at] = await spots(page, `.vci-${id} .vci-body`, [mark]); if (Math.hypot(at[0] - to[0], at[1] - to[1]) < .6) return; await dragBody(page, id, at, to); }
}
// Turns by the handle until `now()` is `target` degrees.
async function turn(page, id, part, centre, now, target) {
    for (let i = 0; i < 14; i++) {
        const left = wrap(target - await now()); if (Math.abs(left) < .05) return;
        const c = await centre(), box = await page.locator(`.vci-${id} .vci-grip-${part}`).boundingBox(), grip = [box.x + box.width / 2, box.y + box.height / 2];
        const radius = Math.max(Math.hypot(grip[0] - c[0], grip[1] - c[1]), 1), start = Math.atan2(grip[1] - c[1], grip[0] - c[0]), step = Math.sign(left) * Math.min(Math.abs(left), 100) * RAD;
        await page.mouse.move(...grip); await page.mouse.down();
        for (let k = 1; k <= 5; k++) await page.mouse.move(c[0] + radius * Math.cos(start + step * k / 5), c[1] + radius * Math.sin(start + step * k / 5));
        await page.mouse.up();
    }
    const miss = wrap(target - await now()); assert.ok(Math.abs(miss) < .4, `${id} ${part} stays ${miss.toFixed(2)} degrees away`);
}

async function interactive(browser, link, scale, errors) {
    const context = await browser.newContext({ viewport: { width: 1900, height: 1200 }, deviceScaleFactor: 1 }); context.setDefaultTimeout(15000);
    await offline(context);
    const page = await context.newPage(), result = {};
    page.on('pageerror', e => errors.push(e.message));
    try {
        await page.goto(link);
        for (let i = 0; i < 50 && !await page.evaluate(async () => { if (typeof appReady === 'undefined') return false; await appReady; return true; }); i++) await page.waitForTimeout(100);
        await page.evaluate(() => { for (let s = 0; s < 20 && !tutorialDone; s++) { tutorialSolve(); tutorialNext(); } name = 'Testa Dalībnieks'; studentGroup = 'Grupa'; studentSchool = 'Testa skola'; studentIns = 'Testa Vadītājs'; saveDraft(true); render(); });
        const tiles = () => page.waitForFunction(() => { const all = [...document.querySelectorAll('#rwm-canvas img.leaflet-tile')]; return all.length && all.every(t => t.complete && t.naturalWidth); });
        await tiles();
        // Screen place of a ground place, from the addresses of the tiles on the page.
        const locator = async () => {
            const t = await page.evaluate(() => [...document.querySelectorAll('#rwm-canvas img.leaflet-tile')].map(n => { const r = n.getBoundingClientRect(); return { src: n.src, x: r.left, y: r.top, w: r.width }; }).filter(r => r.w > 10)[0]);
            const q = new Map([...new URL(t.src).searchParams].map(([k, v]) => [k.toLowerCase(), v])), [x0, , x1, y1] = q.get('bbox').split(',').map(Number), k = t.w / (x1 - x0);
            return { k, at: p => { const m = web(geographic(p)); return [t.x + (m.x - x0) * k, t.y + (y1 - m.y) * k]; } };
        };
        let where = await locator();
        const pane = await page.locator('#rwm-canvas').boundingBox(), px = () => Math.max(...['e', 'n'].map(() => 0), Math.hypot(...[0, 1].map(i => where.at(POINTS[3])[i] - where.at(POINTS[5])[i])));
        for (let i = 0; i < 8 && px() < 330; i++) { await page.locator('#rwm-canvas .leaflet-control-zoom-in, [data-rwm="zoom:in"]').first().click(); await page.waitForTimeout(450); await tiles(); where = await locator(); }
        // The middle of the route to the middle of the map.
        const middle = where.at({ e: 507450, n: 312495 }), goal = [pane.x + pane.width / 2, pane.y + pane.height / 2];
        await page.mouse.move(...goal); await page.mouse.down(); await page.mouse.move(goal[0] + goal[0] - middle[0], goal[1] + goal[1] - middle[1], { steps: 12 }); await page.waitForTimeout(150); await page.mouse.up(); await page.waitForTimeout(500); await tiles();
        where = await locator();
        const metre = 1 / where.k * Math.cos(geographic(POINTS[0]).lat * RAD), tool = id => page.locator(`[data-rwm="tool:${id}"]`).first();
        result.metre = metre;

        // Points are drawn where their coordinates are.
        const icons = await page.locator('#rwm-canvas .vce-point-icon').evaluateAll(all => all.map(n => { const r = (n.querySelector('svg') || n).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
        result.points = POINTS.map(p => { const [x, y] = where.at(p); return Math.min(...icons.map(i => Math.hypot(i[0] - x, i[1] - y))) * metre; });
        const place = Object.fromEntries(POINTS.map(p => { const [x, y] = where.at(p); return [p.id, icons.reduce((a, b) => Math.hypot(a[0] - x, a[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? a : b)]; }));
        const north = screenAngle(where.at({ e: 507450, n: 312000 }), where.at({ e: 507450, n: 313000 }));

        // Ruler: zero on the first point, the edge through the second; millimetres times the scale.
        await tool('ruler').click();
        const zero = [50 / 1600, 0], end = [1050 / 1600, 0], ruler = () => spots(page, '.vci-ruler .vci-body', [zero, end]);
        result.distance = [];
        for (const leg of LEGS) {
            const [a, b] = [place[leg.a.id], place[leg.b.id]];
            await put(page, 'ruler', zero, a);
            await turn(page, 'ruler', 'body', async () => (await ruler())[0], async () => screenAngle(...await ruler()), screenAngle(a, b));
            await put(page, 'ruler', zero, a);
            const [o, e] = await ruler(), mm = Math.hypot(e[0] - o[0], e[1] - o[1]) / 100, along = ((b[0] - o[0]) * (e[0] - o[0]) + (b[1] - o[1]) * (e[1] - o[1])) / Math.hypot(e[0] - o[0], e[1] - o[1]);
            if (leg === LEGS[1]) await page.screenshot({ path: path.join(out, `ruler-${scale}.png`) });
            result.distance.push(along / mm * scale / 1000 - leg.distance);
        }
        await tool('ruler').click();

        // Protractor: middle on the point, 0 to grid north; the angle at the leg.
        await tool('protractor').click();
        result.protractor = [];
        const ring = () => spots(page, '.vci-protractor .vci-body', [[.5, .5], [.5, .01]]);
        for (const leg of LEGS) {
            const [a, b] = [place[leg.a.id], place[leg.b.id]];
            await put(page, 'protractor', [.5, .5], a);
            await turn(page, 'protractor', 'body', async () => (await ring())[0], async () => screenAngle(...await ring()), north);
            const [c, n] = await ring();
            result.protractor.push(wrap(screenAngle(c, b) - screenAngle(c, n) - leg.bearing));
        }
        await tool('protractor').click();

        // Compass: the arrow of the base along the leg, the north of the dial to grid north, the angle under the arrow.
        await tool('compass').click();
        const centre = async () => (await spots(page, '.vci-compass-scale', [[.5, .5]]))[0], base = () => top(page, '.vci-compass-base'), dial = () => top(page, '.vci-compass-scale');
        result.compass = [];
        // The participant turns the dial: it must not open already pointing north.
        const opened = wrap(await dial() - north); if (process.env.OLD_COMPASS !== '1') assert.ok(Math.abs(opened) > 20, `the compass opens with its dial ${opened.toFixed(1)} degrees from north`);
        await page.screenshot({ path: path.join(out, `compass-${scale}.png`) });
        for (const leg of LEGS) {
            await turn(page, 'compass', 'body', centre, base, screenAngle(place[leg.a.id], place[leg.b.id]) - 270);
            await turn(page, 'compass', 'dial', centre, dial, north);
            result.compass.push(wrap(270 + await base() - await dial() - leg.bearing));
        }
        await tool('compass').click();

        // Coordinate scale, both methods: zero on the point, and zero in the south-west corner of the square.
        await tool('coordinateScale').click();
        await page.locator('[data-rwm="method:point"]').click();
        const corner = [189, 896], marks = [corner, [928.5, 896], [189, 152.5]].map(p => p.map(v => v / 1080)), again = async id => { await page.locator('[data-rwm="methods"]:not(#rwm-methods *)').click(); await page.locator(`[data-rwm="method:${id}"]`).click(); };
        result.coordinates = [];
        for (const method of ['point', 'corner']) {
            if (method === 'corner') await again('corner');
            for (const p of POINTS) {
                const west = Math.floor(p.e / 1000) * 1000, south = Math.floor(p.n / 1000) * 1000, square = where.at({ e: west, n: south }), at = place[p.id];
                await put(page, 'coordinateScale', marks[0], method === 'point' ? at : square);
                const [o, ex, ny] = await spots(page, '.vci-coordinateScale .vci-body', marks), target = method === 'point' ? square : at;
                const read = m => { const d = [m[0] - o[0], m[1] - o[1]], km = Math.hypot(...d); return ((target[0] - o[0]) * d[0] + (target[1] - o[1]) * d[1]) / km / km * 1000; };
                result.coordinates.push(read(ex) - (p.e - west), read(ny) - (p.n - south));
            }
        }
        await page.screenshot({ path: path.join(out, `routewrite-${scale}.png`) });
        return result;
    } catch (error) { await page.screenshot({ path: path.join(out, `routewrite-${scale}-failed.png`) }).catch(() => {}); throw error; } finally { await context.close(); }
}

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: ['--no-sandbox'] }), errors = [];
    const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true }); context.setDefaultTimeout(20000);
    const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
    const press = name => page.getByRole('button', { name, exact: true }).click();
    const tab = async name => { await page.locator('.map-tabs').getByRole('link', { name, exact: true }).click(); await page.locator('.map-tabs a[aria-current=page]', { hasText: name }).waitFor(); };
    const ready = async (p = page) => { for (let i = 0; i < 100; i++) { if (await p.evaluate(async () => { if (typeof appReady === 'undefined') return false; await appReady; return !document.querySelector('#startup:not([hidden])')?.checkVisibility?.(); }).catch(() => false)) return; await p.waitForTimeout(100); } throw Error('the page did not start'); };
    try {
        await offline(context);
        await page.goto(site + 'routemap/');
        await press('Jauna karte'); await page.getByRole('dialog').getByLabel('Nosaukums').fill('Precizitāte'); await press('Izveidot'); await page.locator('.map-tabs').waitFor();
        await page.getByRole('link', { name: '‹ Visas kartes' }).click();
        const [saved] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Saglabāt failā' }).first().click()]), file = JSON.parse(fs.readFileSync(await saved.path(), 'utf8'));
        file.project.points = POINTS.map(({ e, n, ...p }) => ({ ...p, symbol: 'circle', legend: '', code: '', notes: '', pos: { space: 'wgs84', ...geographic({ e, n }) } }));
        file.project.routes = [{ id: 'rt-1', name: 'Maršruts', pointIds: POINTS.map(p => p.id) }];
        file.project.source.layerId = 'topo50'; file.project.layers = [{ id: 'topo50', visible: true, opacity: 1 }]; file.project.grid = { ...file.project.grid, type: 'lks92', stepM: 1000 };
        file.project.name = 'Precizitātes karte';
        await press('Atvērt failu'); await page.getByRole('dialog').locator('input[type=file]').setInputFiles({ name: 'm.routemap', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) }); await press('Atvērt');

        // Version, card, and the answers of the Studio.
        await tab('Versijas'); await page.getByRole('button', { name: /^Publicēt 1\./ }).click(); await page.getByText('Versija publicēta.').waitFor();

        // The same map printed at every scale.
        await tab('Druka'); await press('Jauna vadītāja karte');
        for (const s of await page.locator('.map-section:not([open]) > summary').all().then(all => all.reverse())) await s.click();
        await page.getByLabel('Līnija: Maršruts').uncheck(); await page.getByLabel('Punktu nosaukumi').uncheck(); await page.getByLabel('Režģa krāsa').fill('#00a000');
        const choice = name => page.locator('.map-print-side .map-field').filter({ has: page.getByText(name, { exact: true }) }).locator('select');
        await choice('Teritorija').selectOption('points');
        const paper = {};
        for (const scale of SCALES) {
            await choice('Mērogs').selectOption('own'); const own = page.getByLabel('Savs 1:N'); await own.fill(String(scale)); await own.press('Tab');
            await page.locator('.map-sheet svg').first().waitFor();
            const [sheet] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), page.getByRole('button', { name: 'Izveidot PDF' }).click()]), pdf = path.join(out, `print-${scale}.pdf`);
            await sheet.saveAs(pdf);
            const marks = printed(pdf), east = Math.min(...POINTS.map(p => p.e)), north = Math.max(...POINTS.map(p => p.n)), x0 = Math.min(...marks.map(m => m.x)), y0 = Math.min(...marks.map(m => m.y));
            assert.equal(marks.length, POINTS.length, `points on the sheet 1:${scale}`);
            const find = p => { const x = x0 + (p.e - east) * 1000 / scale, y = y0 + (north - p.n) * 1000 / scale; return marks.reduce((a, b) => Math.hypot(a.x - x, a.y - y) < Math.hypot(b.x - x, b.y - y) ? a : b); };
            paper[scale] = LEGS.map(leg => { const [a, b] = [find(leg.a), find(leg.b)]; return { mm: Math.hypot(b.x - a.x, b.y - a.y) - leg.distance * 1000 / scale, turn: wrap(angle(b.x - a.x, a.y - b.y) - leg.bearing), metres: Math.hypot(b.x - a.x, b.y - a.y) * scale / 1000 }; });
        }

        await tab('Nodot RouteCards'); await page.getByLabel('Esmu pārbaudījis aprēķinātās atbildes').check();
        await Promise.all([page.waitForURL(/\/routecards\//), page.getByRole('button', { name: 'Izveidot kartīti RouteCards' }).click()]); await ready();
        const card = await page.evaluate(() => ({ title, exact: activeRecord().mapLink.calc.exact.legs, version: activeRecord().mapLink.publishedMapId, given: Object.keys(given).filter(k => given[k]), answers: refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k]]))) }));
        const studio = { distance: card.exact.map((l, i) => l.distance - LEGS[i].distance), angle: card.exact.map((l, i) => wrap(l.angle - LEGS[i].bearing)), shown: card.answers.map((l, i) => l.distance - LEGS[i].distance) };
        const code = p => String(Math.floor(p.e / 10) % 1e4).padStart(4, '0') + String(Math.floor(p.n / 10) % 1e4).padStart(4, '0');
        console.log(`Studio: distance ${largest(studio.distance).toFixed(4)} m, angle ${largest(studio.angle).toFixed(5)}°, shown distance ${largest(studio.shown).toFixed(2)} m off`);
        assert.ok(largest(studio.distance) < .01 && largest(studio.angle) < .001 && largest(studio.shown) <= .51, 'the answers of the Studio');
        card.answers.forEach((l, i) => {
            assert.ok(Math.abs(wrap(l.angle - LEGS[i].bearing)) <= .051, `shown angle of leg ${i + 1}`);
            for (const [k, p] of [['from', LEGS[i].a], ['to', LEGS[i].b]]) assert.ok([p, { e: p.e + .01, n: p.n + .01 }].some(q => code(q) === l[k]), `coordinates ${k} of leg ${i + 1}: ${l[k]}`);
        });

        for (const scale of SCALES) {
            const print = paper[scale];
            console.log(`1:${scale} PDF: distance ${largest(print.map(l => l.mm)).toFixed(3)} mm (${largest(print.map((l, i) => l.metres - LEGS[i].distance)).toFixed(1)} m), angle ${largest(print.map(l => l.turn)).toFixed(2)}° off`);
            assert.ok(largest(print.map(l => l.mm)) < .15, 'distances on the sheet');
            let seen;
            await grade({ browser, page, site, errors, ready }, card.title, 'Precizitāte ' + scale, card.answers, card.given, {
                async card(p) { await p.evaluate(() => { window.page = page = 'settings'; render(); }); await p.locator('[data-map-use="mode:digital"]').check(); await p.evaluate(s => { cfg.scale = s; saveWorkspace(); }, scale); },
                async participant(learner, task) {
                    assert.equal(task.public.mp.id, card.version, 'the printed and the interactive map are one published version');
                    seen = await interactive(browser, task.link, scale, errors);
                }
            });
            const m = seen.metre, text = v => largest(v).toFixed(1) + ' m', turn = v => largest(v).toFixed(2) + '°';
            console.log(`1:${scale} RouteWrite (1 px = ${m.toFixed(1)} m): points ${text(seen.points)}, ruler ${text(seen.distance)}, protractor ${turn(seen.protractor)}, compass ${turn(seen.compass)}, coordinate scale ${text(seen.coordinates)} off`);
            assert.ok(largest(seen.points) < 1.2 * m, 'points on the interactive map');
            assert.ok(largest(seen.distance) < 2 * m + 3, 'distance by the ruler');
            assert.ok(largest(seen.protractor) < .6 && largest(seen.compass) < .6, 'bearing by the protractor and the compass');
            assert.ok(largest(seen.coordinates) < 2 * m + 5, 'coordinates by the coordinate scale');
        }
        assert.deepEqual(errors, []);
        console.log('map-precision: OK\nresults: ' + out);
    } catch (error) { await page.screenshot({ path: path.join(out, 'failed.png') }).catch(() => {}); console.error(error, errors, out); process.exitCode = 1; } finally { await browser.close(); }
})();
