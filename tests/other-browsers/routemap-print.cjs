'use strict';
// RouteMap print studio with the real engine: every setting is chosen in the page, and the finished PDF is measured.
// Scale, grid lines and their numbers, points, map picture and layers are compared with coordinates computed here,
// not by the engine. Synthetic map: a dot in the middle of every square kilometre of LKS-92. Needs pdftoppm and pdftotext.
// Three maps: online, a picture scanned 5 degrees askew, and a PDF page turned the other way; the last two are calibrated.
//   node tests/other-browsers/routemap-print.cjs <site built with ROUTE_MAP=1 and the engine> [folder for the results] [online|image|pdf ...]
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), zlib = require('node:zlib');
const { execFileSync } = require('node:child_process'), { chromium } = require('playwright');
const [site, out = fs.mkdtempSync(path.join(os.tmpdir(), 'routemap-print-')), ...kinds] = process.argv.slice(2);
const DEVICES = { desktop: { viewport: { width: 1366, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } };

// --- Coordinates. Transverse Mercator (GRS80, Krüger series); checked against PROJ below.
const RAD = Math.PI / 180;
function mercator(lon0, falseNorth) {
    const f = 1 / 298.257222101, n = f / (2 - f), e = Math.sqrt(f * (2 - f)), A = 6378137 / (1 + n) * (1 + n * n / 4 + n ** 4 / 64) * .9996;
    const a = [n / 2 - 2 * n * n / 3 + 5 * n ** 3 / 16, 13 * n * n / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240];
    return ({ lat, lng }) => {
        const s = Math.sin(lat * RAD), t = Math.sinh(Math.atanh(s) - e * Math.atanh(e * s)), d = (lng - lon0) * RAD;
        const x = Math.atan2(t, Math.cos(d)), y = Math.asinh(Math.sin(d) / Math.hypot(t, Math.cos(d)));
        let E = y, N = x;
        a.forEach((k, i) => { const m = 2 * (i + 1); E += k * Math.cos(m * x) * Math.sinh(m * y); N += k * Math.sin(m * x) * Math.cosh(m * y); });
        return { e: 500000 + A * E, n: falseNorth + A * N };
    };
}
const lks = mercator(24, -6000000), utm35 = mercator(27, 0);
function inverse({ e, n }) {
    const at = { lat: 57, lng: 24 };
    for (let i = 0; i < 8; i++) { const now = lks(at); at.lat += (n - now.n) / 111300; at.lng += (e - now.e) / (111300 * Math.cos(at.lat * RAD)); }
    return at;
}
// PROJ: EPSG:3059 -> 4326 and 32635.
const KNOWN = { lat: 56.96323488635521, lng: 24.121695014705764 }, near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what}: ${a}, expected ${b}`);
near(lks(KNOWN).e, 507400, .001, 'LKS-92 E'); near(lks(KNOWN).n, 313300, .001, 'LKS-92 N');
near(utm35(KNOWN).e, 325006.536, .002, 'UTM E'); near(utm35(KNOWN).n, 6316979.471, .002, 'UTM N');

const POINTS = [['S', 'start', 'triangle', 506200, 312200], ['1', 'control', 'circle', 507400, 313300], ['2', 'control', 'circle', 508300, 311700], ['F', 'finish', 'double', 509250, 313750]].map(([name, role, symbol, e, n], i) => ({ id: 'pt-' + i, name, role, symbol, e, n }));

// --- Synthetic map pictures.
function png(w, h, colour) {
    const raw = Buffer.alloc(h * (w * 4 + 1));
    for (let y = 0, i = 0; y < h; y++) { i++; for (let x = 0; x < w; x++) { const c = colour(x + .5, y + .5); if (c) { raw[i] = c[0]; raw[i + 1] = c[1]; raw[i + 2] = c[2]; raw[i + 3] = 255; } i += 4; } }
    const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), all = Buffer.alloc(body.length + 8); all.writeUInt32BE(data.length); body.copy(all, 4); all.writeUInt32BE(zlib.crc32(body), body.length + 4); return all; };
    const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 1 })), chunk('IEND', Buffer.alloc(0))]);
}
const PAPER = [244, 241, 230], BLUE = [30, 60, 255], ORANGE = [255, 128, 0], CYAN = [0, 190, 190];
// Dots of `radius` metres at `part` of every square kilometre; place(x, y) gives metres.
const dots = (place, radius, part, dot, ground) => (x, y) => { const p = place(x, y), k = v => ((v / 1000 - part) % 1 + 1.5) % 1 - .5; return Math.hypot(k(p.e), k(p.n)) * 1000 < radius ? dot : ground; };
function picture(url) {
    const q = new Map([...url.searchParams].map(([k, v]) => [k.toLowerCase(), v]));
    if (q.has('bbox')) {
        const w = +q.get('width'), h = +q.get('height');
        if (q.get('srs') !== 'EPSG:3059') return png(w, h, () => PAPER);   // the map on the screen
        const [west, south, east, north] = q.get('bbox').split(',').map(Number);
        return png(w, h, dots((x, y) => ({ e: west + (east - west) * x / w, n: north - (north - south) * y / h }), 16 * (east - west) / w, .5, BLUE, PAPER));
    }
    const [z, x, y] = url.pathname.match(/(\d+)\/(\d+)\/(\d+)\.png$/).slice(1).map(Number), side = 2 ** z;
    const [a, b, c, d] = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].map(([i, j]) => lks({ lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * j / side))) / RAD, lng: i / side * 360 - 180 }));
    const mix = k => (u, v) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (c[k] * (1 - u) + d[k] * u) * v, e = mix('e'), n = mix('n');
    const over = url.hostname.includes('waymarked');
    return png(256, 256, dots((u, v) => ({ e: e(u / 256, v / 256), n: n(u / 256, v / 256) }), 9 * (b.e - a.e) / 256, over ? .75 : .5, over ? CYAN : ORANGE, over ? null : PAPER));
}

// Local maps: `at` gives LKS-92 metres for a place in the file, `to` the reverse. The middle of the file is the middle of the points.
const MIDDLE = { e: 507725, n: 312725 };
function askew(w, h, metres, degrees) {
    const c = Math.cos(degrees * RAD) * metres, s = Math.sin(degrees * RAD) * metres, size = metres * metres;
    return {
        w, h,
        at: (x, y) => { const u = x - w / 2, v = h / 2 - y; return { e: MIDDLE.e + u * c + v * s, n: MIDDLE.n + v * c - u * s }; },
        to: ({ e, n }) => { const u = e - MIDDLE.e, v = n - MIDDLE.n; return { x: w / 2 + (u * c - v * s) / size, y: h / 2 - (v * c + u * s) / size }; }
    };
}
const LOCAL = { image: askew(3600, 3400, 2, 5), pdf: askew(1800, 1700, 4, -5) }, DOT = 40;
const FILES = {
    image: () => png(LOCAL.image.w, LOCAL.image.h, dots(LOCAL.image.at, DOT, .5, BLUE, PAPER)),
    pdf() {
        const { w, h, to } = LOCAL.pdf, ink = c => c.map(v => (v / 255).toFixed(4)).join(' ');
        let draw = `${ink(PAPER)} rg 0 0 ${w} ${h} re f ${ink(BLUE)} rg\n`;
        const r = DOT / 4, k = r * .5523, circle = (x, y) => [[[r, 0]], [[r, k], [k, r], [0, r]], [[-k, r], [-r, k], [-r, 0]], [[-r, -k], [-k, -r], [0, -r]], [[k, -r], [r, -k], [r, 0]]].map((part, i) => part.map(([u, v]) => `${(x + u).toFixed(4)} ${(y + v).toFixed(4)}`).join(' ') + (i ? ' c' : ' m')).join(' ') + ' f\n';
        for (let e = 502500; e < 513000; e += 1000) for (let n = 307500; n < 318000; n += 1000) { const p = to({ e, n }); if (p.x > 0 && p.x < w && p.y > 0 && p.y < h) draw += circle(p.x, h - p.y); }
        return Buffer.from(`%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Contents 4 0 R>>endobj\n4 0 obj<</Length ${draw.length}>>stream\n${draw}endstream endobj\ntrailer<</Root 1 0 R/Size 5>>\n%%EOF`);
    }
};

// --- The finished sheet, measured from its pixels.
const DPI = 400, MM = 25.4 / DPI;
const INK = {
    grid: (r, g, b) => g - Math.max(r, b) > 60, point: (r, g, b) => r - g > 90 && b > 60 && b < r - 20,
    blue: (r, g, b) => b - Math.max(r, g) > 80, orange: (r, g, b) => r - b > 130 && g > 70, cyan: (r, g, b) => Math.min(g, b) - r > 70
};
function read(pdf) {
    const ppm = execFileSync('pdftoppm', ['-r', DPI, '-singlefile', pdf], { maxBuffer: 2 ** 29 }), head = /^P6\s+(\d+)\s+(\d+)\s+255\s/.exec(ppm.subarray(0, 40).toString('latin1'));
    const w = +head[1], h = +head[2], at = head[0].length, words = [];
    for (const m of execFileSync('pdftotext', ['-bbox', pdf, '-']).toString().matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</g)) {
        const [x0, y0, x1, y1] = m.slice(1, 5).map(v => v * 25.4 / 72); words.push({ text: m[5], x: (x0 + x1) / 2, y: (y0 + y1) / 2 });
    }
    const px = (x, y) => ppm.subarray(at + (y * w + x) * 3, at + (y * w + x) * 3 + 3);
    return {
        w: w * MM, h: h * MM, words,
        // Middle of the box around the ink within `r` mm.
        mark(ink, x, y, r) {
            let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, count = 0;
            for (let j = Math.max(0, Math.floor((y - r) / MM)); j < Math.min(h, (y + r) / MM); j++) for (let i = Math.max(0, Math.floor((x - r) / MM)); i < Math.min(w, (x + r) / MM); i++) if (INK[ink](...px(i, j))) { count++; x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
            return count > 12 ? { x: (x0 + x1 + 1) / 2 * MM, y: (y0 + y1 + 1) / 2 * MM, size: [(x1 - x0 + 1) * MM, (y1 - y0 + 1) * MM], count } : null;
        },
        count(ink) { let n = 0; for (let i = at; i < ppm.length; i += 3) if (INK[ink](ppm[i], ppm[i + 1], ppm[i + 2])) n++; return n; },
        // Straight green lines across the frame: place and thickness in mm, from how much colour each pixel row holds.
        lines(vertical, f) {
            const [a0, a1, b0, b1] = (vertical ? [f.x, f.x + f.w, f.y, f.y + f.h] : [f.y, f.y + f.h, f.x, f.x + f.w]).map(v => Math.round(v / MM)), found = [];
            let now = null;
            for (let a = a0 - 4; a < a1 + 4; a++) {
                let sum = 0, n = 0;
                for (let b = b0 + 12; b < b1 - 12; b += 5) { const [r, g, bl] = vertical ? px(a, b) : px(b, a); sum += Math.max(0, g - Math.max(r, bl)); n++; }
                const ink = sum / n / 160;
                if (ink > .05) { now ??= { ink: 0, at: 0 }; now.ink += ink; now.at += ink * (a + .5); } else if (now) { found.push({ at: now.at / now.ink * MM, width: now.ink * MM }); now = null; }
            }
            return found;
        }
    };
}

// `want`: scale, grid step, what is on the sheet, the moved centre and rotation.
function measure(pdf, { scale, step, paper = [210, 297], points = POINTS, base = 'blue', overlay = false, move = [0, 0], rotate = 0, plane = 'lks', width = .2, dotsMin = 4, letters = null, local = null }) {
    const sheet = read(pdf), f = { x: 12, y: 21, w: paper[0] - 24, h: paper[1] - 53 }, to = p => plane === 'lks' ? p : utm35(inverse(p));
    near(sheet.w, paper[0], .1, 'paper width'); near(sheet.h, paper[1], .1, 'paper height');
    const c = Math.cos(rotate * RAD), s = Math.sin(rotate * RAD), turned = p => ({ r: p.e * c + p.n * s, u: p.n * c - p.e * s });
    const all = POINTS.map(p => turned(to(p))), mid = k => (Math.min(...all.map(p => p[k])) + Math.max(...all.map(p => p[k]))) / 2, centre = { r: mid('r') + move[0], u: mid('u') + move[1] };
    const page = p => { const t = turned(p); return { x: f.x + f.w / 2 + (t.r - centre.r) * 1000 / scale, y: f.y + f.h / 2 - (t.u - centre.u) * 1000 / scale }; };
    const inside = (p, d) => p.x > f.x + d && p.x < f.x + f.w - d && p.y > f.y + d && p.y < f.y + f.h - d, off = { point: 0, map: 0, grid: 0 };
    const compare = (kind, seen, p, limit, what) => { assert.ok(seen, what + ' is missing'); const d = Math.hypot(seen.x - p.x, seen.y - p.y); off[kind] = Math.max(off[kind], d); assert.ok(d <= limit, `${what} is ${d.toFixed(2)} mm off`); };
    const symbols = {};
    for (const q of POINTS) {
        const p = page(to(q)), wanted = points.includes(q);
        if (!inside(p, 4)) continue;
        if (q.symbol === 'triangle') p.y -= .75;   // the place is the middle of the circle around the triangle, not of its box
        const seen = sheet.mark('point', p.x, p.y, 3.2);
        if (wanted) { compare('point', seen, p, .2, 'point ' + q.name); symbols[q.name] = seen; } else assert.equal(seen, null, `point ${q.name} must not be printed`);
    }
    // The map picture: the dot of each square kilometre is where the coordinates say.
    const mean = POINTS.reduce((a, p) => ({ e: a.e + p.e / POINTS.length, n: a.n + p.n / POINTS.length }), { e: 0, n: 0 }), reach = Math.min(12, Math.ceil(scale / 5000));
    for (const [ink, part, needed] of [[base, 500, true], ['cyan', 750, overlay]]) {
        if (!needed) { if (ink === 'cyan') assert.equal(sheet.count('cyan') > 200, false, 'an overlay nobody chose'); continue; }
        let seen = 0;
        for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) {
            const e = Math.floor(mean.e / 1000 + i) * 1000 + part, n = Math.floor(mean.n / 1000 + j) * 1000 + part, p = page(to({ e, n }));
            if (Math.hypot(p.x - (f.x + f.w - 9.5), p.y - (f.y + 9.5)) < 11) continue;   // under the north arrow
            if (!inside(p, 5) || POINTS.some(q => { const o = page(to(q)); return Math.hypot(o.x - p.x, o.y - p.y) < 13; })) continue;
            if (local) { const q = local.to({ e, n }); if (Math.min(q.x, q.y, local.w - q.x, local.h - q.y) < local.w / 60) continue; }
            compare('map', sheet.mark(ink, p.x, p.y, 4), p, .35, `map dot ${e} ${n}`); seen++;
        }
        assert.ok(seen >= dotsMin, `only ${seen} ${ink} map dots`);
    }
    for (const other of ['blue', 'orange']) if (other !== base) assert.ok(sheet.count(other) < 200, `${other} map must not be on the sheet`);
    // Grid: all lines of the step and no other, each with its number.
    let square = null;
    if (step && !rotate) {
        for (const vertical of [true, false]) {
            const origin = page({ e: 0, n: 0 }), expected = [], [from, size] = vertical ? [f.x, f.w] : [f.y, f.h], k = 1000 / scale, value0 = vertical ? (from - origin.x) / k : (origin.y - from - size) / k;
            for (let v = Math.ceil(value0 / step) * step; v <= value0 + size / k; v += step) { const at = vertical ? origin.x + v * k : origin.y - v * k; if (at > from + 1 && at < from + size - 1) expected.push({ v, at }); }
            const seen = sheet.lines(vertical, f).filter(l => l.at > from + 1 && l.at < from + size - 1);
            expected.sort((a, b) => a.at - b.at);
            assert.equal(seen.length, expected.length, `${vertical ? 'E' : 'N'} grid lines`);
            expected.forEach(({ v, at }, i) => {
                compare('grid', { x: seen[i].at, y: 0 }, { x: at, y: 0 }, .1, `grid line ${v}`);
                near(seen[i].width, v % 1000 ? width / 2.5 : width, .07, `thickness of line ${v}`);
                if (v % 1000) return;
                const text = String(Math.floor(v / 1000) % 100).padStart(2, '0');
                assert.ok(sheet.words.some(l => l.text === text && (vertical ? Math.abs(l.x - at) < .8 && (l.y < f.y || l.y > f.y + f.h) : Math.abs(l.y - at) < 1.2 && (l.x < f.x || l.x > f.x + f.w))), `number ${text} of line ${v}`);
            });
            if (seen.length > 1) square = (seen.at(-1).at - seen[0].at) / (seen.length - 1);
            if (square) near(square, step * 1000 / scale, .03, 'grid square');
        }
    } else if (!step) assert.equal(sheet.lines(true, f).length, 0, 'no grid');
    // Letters of the 100 km squares: at 24 E each stands on its own side of the meridian, and all are named below the map.
    if (letters) {
        const meridian = page(to(lks({ lat: 56.96, lng: 24 }))).x, found = sheet.words.map((l, i) => ({ ...l, text: l.text + ' ' + sheet.words[i + 1]?.text })).filter(l => /^\d\d[A-Z] [A-Z]{2}$/.test(l.text));
        const onMap = found.filter(l => l.y < f.y + f.h);
        assert.deepEqual(onMap.map(l => l.text).sort(), letters.length > 1 ? letters : [], 'letters on the map');
        for (const l of onMap) assert.ok(l.text.startsWith('34') === l.x < meridian, `${l.text} is on the wrong side of 24 E`);
        assert.deepEqual(found.filter(l => l.y > f.y + f.h).map(l => l.text).sort(), letters, 'letters below the map');
    }
    const words = sheet.words.map(l => l.text).join(' ').replace(/[\s\u00a0\u202f]/g, '');
    assert.ok(words.includes('1:' + scale), `1:${scale} is not written on the sheet`);
    return { note: [square && `square ${square.toFixed(3)} mm`, `points ${off.point.toFixed(2)}`, `map ${off.map.toFixed(2)}`, `grid ${off.grid.toFixed(2)} mm off`].filter(Boolean).join(', '), symbols };
}

async function check(browser, device, kind) {
    const context = await browser.newContext({ ...DEVICES[device], acceptDownloads: true }), errors = [], label = `${device} ${kind}`, local = LOCAL[kind], origin = new URL(site).origin;
    context.setDefaultTimeout(20000);
    let step = 'open';
    try {
        const cache = new Map();
        await context.route(url => /^https?:$/.test(url.protocol) && url.origin !== origin, route => {
            if (route.request().resourceType() === 'script') return route.abort();
            const url = route.request().url(), key = url.replace(/&_=.*/, '');
            if (!cache.has(key)) cache.set(key, picture(new URL(url)));
            return route.fulfill({ contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: cache.get(key) });
        });
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        const press = name => page.getByRole('button', { name, exact: true }).click();
        const tab = async name => {
            await page.locator('.map-tabs').getByRole('link', { name, exact: true }).click();
            await page.locator('.map-tabs a[aria-current=page]', { hasText: name }).waitFor();
        };
        const panel = async open => { await page.locator('.studio').waitFor(); if (await page.locator('.studio-panel').isVisible() !== open) await press('Panelis'); };
        // The groups of print settings can be folded; every setting is used here, so all are opened.
        const unfold = async () => { for (const s of await page.locator('.map-section:not([open]) > summary').all().then(all => all.reverse())) await s.click(); await page.waitForFunction(() => !document.querySelector('.map-section:not([open])')); };
        // On a computer the whole sheet has to be visible in its frame, on a phone it is as wide as the page.
        const fits = async what => {
            const s = await page.locator('.map-sheet').evaluate(n => { const a = n.getBoundingClientRect(), b = n.firstElementChild.getBoundingClientRect(); return { frame: [a.width, a.height], sheet: [b.width, b.height], ratio: b.width / b.height, inside: b.left >= a.left - 1 && b.right <= a.right + 1 && b.top >= a.top - 1 && b.bottom <= a.bottom + 1 }; });
            assert.ok(s.inside, what + ': the sheet is cut off ' + JSON.stringify(s));
            if (device === 'desktop') assert.ok(Math.abs(s.sheet[0] - s.frame[0]) < 3 || Math.abs(s.sheet[1] - s.frame[1]) < 3, what + ': the sheet is smaller than its frame ' + JSON.stringify(s));
            return s;
        };
        const choice = name => page.locator('.map-print-side .map-field').filter({ has: page.getByText(name, { exact: true }) }).locator('select');
        const save = async () => {
            await page.getByRole('link', { name: '‹ Visas kartes' }).click();
            const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Saglabāt failā' }).first().click()]);
            return JSON.parse(fs.readFileSync(await file.path(), 'utf8'));
        };
        await page.goto(site + 'routemap/');
        // The points and the calibration get exact places in the map file, everything else is done in the page.
        await press('Jauna karte'); await page.getByRole('dialog').getByLabel('Nosaukums').fill('Druka');
        if (local) {
            await page.getByRole('dialog').locator('select').selectOption('file');
            await page.getByRole('dialog').locator('input[type=file]').setInputFiles({ name: 'karte.' + (kind === 'pdf' ? 'pdf' : 'png'), mimeType: kind === 'pdf' ? 'application/pdf' : 'image/png', buffer: FILES[kind]() });
        }
        await press('Izveidot');
        await page.locator('.map-tabs').waitFor();
        const file = await save();
        const { source } = file.project, unit = local ? source.widthPx / local.w : 1, spot = p => { const { x, y } = local.to(p); return { x: x * unit, y: y * unit }; };
        file.project.points = POINTS.map(({ e, n, ...p }) => ({ ...p, legend: '', code: '', notes: '', pos: local ? { space: 'image', ...spot({ e, n }) } : { space: 'wgs84', ...inverse({ e, n }) } }));
        file.project.routes = [{ id: 'rt-1', name: 'Maršruts', pointIds: POINTS.map(p => p.id) }];
        if (local) {
            const pairs = [[505500, 311000], [510000, 310500], [509500, 315000], [506000, 314500]].map(([e, n]) => ({ ...spot({ e, n }), e, n }));
            Object.assign(source, { georef: 'calibrated', calibration: { grid: 'lks92', pairs, residualM: 0 } }); file.project.grid = { type: 'lks92', stepM: 1000 };
        } else { source.layerId = 'topo50'; file.project.layers = [{ id: 'topo50', visible: true, opacity: 1 }]; }
        file.project.name = 'Mērījums';
        await press('Atvērt failu');
        await page.getByRole('dialog').locator('input[type=file]').setInputFiles({ name: 'm.routemap', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
        await press('Atvērt');
        step = 'symbols and groups';
        await panel(true); await page.getByRole('link', { name: 'Tabula un punktu grupas' }).click(); await page.getByRole('heading', { name: 'Punktu grupas' }).waitFor();
        await page.getByLabel('Simbols').nth(1).selectOption('diamond'); await page.getByLabel('Simbols').nth(2).selectOption('square');
        await press('Jauna punktu grupa'); await press('Izveidot');
        const group = page.getByRole('group', { name: 'Grupa 1', exact: true });
        await group.getByRole('checkbox').nth(1).check(); await group.getByRole('checkbox').nth(3).check();
        await tab('Druka');
        await press('Jauna vadītāja karte'); await unfold();
        const line = page.getByLabel('Līnija: Maršruts'), names = page.getByLabel('Punktu nosaukumi');
        await line.uncheck(); await names.uncheck(); await page.getByLabel('Režģa krāsa').fill('#00a000');
        await choice('Teritorija').selectOption('points');
        const sheet = async (name, want) => {
            step = name;
            await page.locator('.map-sheet svg').first().waitFor();
            const make = page.getByRole('button', { name: 'Izveidot PDF' }), pdf = path.join(out, `${device}-${kind}-${name}.pdf`);
            const [file] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), make.click()]);
            await file.saveAs(pdf);
            const { note, symbols } = measure(pdf, { ...want, local });
            console.log(`${label} ${name}: OK (${note})`);
            return symbols;
        };
        const own = async text => { await choice('Mērogs').selectOption('own'); const i = page.getByLabel('Savs 1:N'); await i.fill(text); await i.press('Tab'); };
        const symbols = await sheet('25000', { scale: 25000, step: 1000 });
        near((await fits('A4 portrait')).ratio, 210 / 297, .01, 'shape of the sheet');
        await choice('Lapa').selectOption('A4 landscape'); await page.locator('.map-sheet svg').first().waitFor();
        near((await fits('A4 landscape')).ratio, 297 / 210, .02, 'shape of the sheet');
        await choice('Lapa').selectOption('A4 portrait'); await page.locator('.map-sheet svg').first().waitFor();
        if (device === 'desktop') {
            await press('Palielināt lapu');
            const [a, b] = await page.locator('.map-sheet').evaluate(n => [n.clientWidth, n.firstElementChild.getBoundingClientRect().width]);
            assert.ok(Math.abs(a - b) < 20, `enlarged sheet ${b} in ${a}`);
            await press('Palielināt lapu'); await fits('A4 after enlarging');
        }
        // A square fills its corners, a diamond does not.
        assert.ok(symbols['2'].size[0] > 3 && symbols['1'].size[0] > 3, 'symbol size');
        assert.notEqual(symbols['1'].count, symbols['2'].count);
        await own('1:30 000');
        await sheet('own-30000', { scale: 30000, step: 1000 });
        await choice('Mērogs').selectOption('fit');
        // The area with 200 m on each side has to fit 186 x 244 mm; the engine rounds up to a whole hundred.
        await page.getByRole('button', { name: /^Nofiksēt mērogu 1:18/ }).waitFor();
        await sheet('fit', { scale: 18600, step: 1000 });
        await page.getByRole('button', { name: /^Nofiksēt mērogu 1:18/ }).click();
        await sheet('fixed-18600', { scale: 18600, step: 1000 });
        await choice('Mērogs').selectOption('25000');
        step = 'move';
        for (const [name, times] of [['uz augšu', 2], ['pa labi', 1]]) for (let i = 0; i < times; i++) await page.getByRole('button', { name: 'Pārvietot laukumu ' + name }).click();
        await sheet('moved', { scale: 25000, step: 1000, move: [500, 1000] });
        if (device === 'desktop') {
            const paper = page.locator('.map-sheet').locator('> *').first(); await paper.scrollIntoViewIfNeeded();
            const box = await page.locator('.map-sheet').boundingBox(), full = await paper.boundingBox(), mm = full.width / 210, x = Math.round(box.x + 80 * mm), y = Math.round(Math.max(box.y, 0) + 200);
            const [dx, dy] = [Math.round(20 * mm), Math.round(12 * mm)];
            await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 6 }); await page.mouse.up();
            await sheet('dragged', { scale: 25000, step: 1000, move: [Math.round(500 - dx / mm * 25), Math.round(1000 + dy / mm * 25)] });
        }
        if (device === 'phone') {
            // The browser's own scrolling is not tested here; the page has to forbid it on the map only while dragging is on.
            step = 'finger';
            const finger = page.getByRole('button', { name: 'Vilkt ar pirkstu' }), paper = page.locator('.map-sheet > *').first(), cdp = await context.newCDPSession(page);
            const swipe = async (dx, dy) => {
                await page.waitForTimeout(300); await paper.evaluate(n => n.scrollIntoView({ block: 'center' }));
                const box = await paper.boundingBox(), mm = box.width / 210, x = Math.round(box.x + box.width / 2), y = Math.round(box.y + box.height / 2), touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
                await touch('touchStart', [{ x, y }]);
                for (let i = 1; i <= 8; i++) await touch('touchMove', [{ x: x + dx * i / 8, y: y + dy * i / 8 }]);
                await touch('touchEnd', []); await page.waitForTimeout(300);
                return [Math.round(500 - dx / mm * 25), Math.round(1000 + dy / mm * 25)];
            };
            const action = () => paper.evaluate(n => getComputedStyle(n).touchAction);
            assert.notEqual(await action(), 'pinch-zoom');
            await swipe(30, 50);
            await sheet('finger-off', { scale: 25000, step: 1000, move: [500, 1000] });
            await finger.tap();
            assert.deepEqual([await finger.getAttribute('aria-pressed'), await action()], ['true', 'pinch-zoom']);
            const move = await swipe(32, 48);
            await sheet('finger-on', { scale: 25000, step: 1000, move });
            await finger.tap();
            assert.notEqual(await action(), 'pinch-zoom');
        }
        await choice('Teritorija').selectOption('points');
        step = 'group';
        await choice('Punkti').selectOption('selected'); await press('Tikai grupa Grupa 1');
        await sheet('group', { scale: 25000, step: 1000, points: [POINTS[1], POINTS[3]] });
        await choice('Punkti').selectOption('ends');
        await sheet('ends', { scale: 25000, step: 1000, points: [POINTS[0], POINTS[3]] });
        await choice('Punkti').selectOption('all');
        step = 'layers';
        if (local) assert.equal(await page.getByRole('heading', { name: 'Drukas slāņi' }).count(), 0, 'a local map has no layers to choose');
        else {
            await page.getByLabel('Tie paši, kas redaktorā').uncheck();
            await choice('Pamatkarte drukai').selectOption('osm-fr'); await page.getByLabel('Pārgājienu takas').check();
            await sheet('layers', { scale: 25000, step: 1000, base: 'orange', overlay: true });
            await page.getByLabel('Pārgājienu takas').uncheck();
            await sheet('base-only', { scale: 25000, step: 1000, base: 'orange' });
            await page.getByLabel('Tie paši, kas redaktorā').check();
        }
        if (device === 'desktop') {
            await page.getByLabel('Režģa biezums').selectOption('0.5');
            await sheet('grid-0.5', { scale: 25000, step: 1000, width: .5 });
            await page.getByLabel('Režģa biezums').selectOption('0.2');
            await choice('Režģa solis').selectOption('500');
            await sheet('step-500', { scale: 25000, step: 500 });
            await choice('Mērogs').selectOption('50000');
            await sheet('50000', { scale: 50000, step: 2000 });
            await choice('Mērogs').selectOption('100000');
            await sheet('100000', { scale: 100000, step: 5000, dotsMin: local ? 15 : 20 });
            // 1:12 500 does not fit A4: the scale stays and the page offers what helps.
            await own('12500');
            await page.getByRole('heading', { name: 'Karte neietilpst lapā' }).waitFor();
            await choice('Lapa').selectOption('A3 landscape');
            await sheet('own-12500-A3', { scale: 12500, step: 500, paper: [420, 297], dotsMin: 3 });
            await choice('Lapa').selectOption('A4 portrait'); await choice('Mērogs').selectOption('25000');
            const turn = page.getByLabel('Pagrieziens pa labi, grādi');
            await turn.fill('30'); await turn.press('Tab');
            await sheet('rotated-30', { scale: 25000, step: 1000, rotate: 30 });
            await turn.fill('0'); await turn.press('Tab');
            await choice('Režģis').selectOption('mgrs');
            await sheet('mgrs', { scale: 25000, step: 1000, plane: 'utm', letters: ['35V LD'] });
            await choice('Mērogs').selectOption('100000');
            await sheet('mgrs-100000', { scale: 100000, step: 5000, plane: 'utm', dotsMin: local ? 15 : 20, letters: ['34V FJ', '35V LD'] });
            await choice('Mērogs').selectOption('25000');
            await choice('Režģis').selectOption('lks92');
        }
        step = 'after a reload';
        await page.waitForTimeout(500); await page.reload(); await tab('Druka'); await unfold();
        await sheet('reloaded', { scale: 25000, step: 1000 });
        await page.screenshot({ path: path.join(out, `${device}-${kind}-studio.png`) });
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page is wider than the screen');
        step = 'map file';
        const saved = (await save()).project;
        if (!local) assert.deepEqual(saved.layers.map(l => l.id), ['topo50'], 'print layers must not change the layers of the editor');
        assert.deepEqual([saved.points.map(p => p.symbol), saved.groups[0].pointIds], [['triangle', 'diamond', 'square', 'double'], ['pt-1', 'pt-3']]);
        assert.deepEqual(errors, []);
        console.log(`${label}: OK`);
    } catch (error) {
        await context.pages().at(-1)?.screenshot({ path: path.join(out, `${device}-${kind}-failed.png`), fullPage: true }).catch(() => {});
        console.error(`${label}: FAILED at ${step}`, error.message, errors);
        process.exitCode = 1;
    } finally { await context.close(); }
}
(async () => {
    const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: ['--no-sandbox'] });
    try { for (const kind of kinds.length ? kinds : ['online', 'image', 'pdf']) for (const device of Object.keys(DEVICES)) await check(browser, device, kind); console.log('results: ' + out); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
