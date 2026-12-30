'use strict';
// RouteTools: kalkulatori bez pārlūka, tad lapa ar īsto dzinēju (ROUTE_MAP_ENGINE=<engine.js>). Bez dzinēja lapas daļu izlaiž un to pasaka.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync, existsSync } = require('node:fs');
const http = require('node:http');
const { readFile } = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const C = require('../apps/route-tools/calc.js');

function calculations() {
    const close = (a, b, by = 1e-9) => assert.ok(Math.abs(a - b) <= by, `${a} ≠ ${b}`);
    close(C.ground({ scale: 25000, mapMm: 64 }), 1600); close(C.onMap({ scale: 50000, metres: 1600 }), 32); close(C.scaleOf({ mapMm: 40, metres: 1000 }), 25000);
    close(C.paceLength({ metres: 100, paces: 65 }), 100 / 65); close(C.paces({ metres: 450, paceM: 1.5 }), 300); close(C.paced({ paces: 300, paceM: 1.5 }), 450); close(C.seconds({ metres: 4000, speedKmh: 4 }), 3600);
    close(C.toMils(90), 1600); close(C.fromMils(6400), 360); close(C.difference(359, 1), 2); close(C.difference(10, 190), 180); close(C.back(225), 45); close(C.back(45), 225); close(C.turn(-10), 350);
    assert.deepEqual(C.toDms(12.5083333333), { d: 12, m: 30, s: 30 }); assert.deepEqual(C.toDms(359.99999), { d: 0, m: 0, s: 0 }); close(C.fromDms({ d: 12, m: 30, s: 30 }), 12.508333333333333);
    // Konverģence +1, deklinācija +9 (abas uz austrumiem): 80° no režģa ir 81° īstais un 72° pēc adatas; atpakaļ tas pats.
    const out = C.directions({ value: 80, from: 'grid', convergence: 1, declination: 9 });
    assert.deepEqual(out, { grid: 80, true: 81, magnetic: 72 });
    for (const from of ['true', 'magnetic']) assert.deepEqual(C.directions({ value: out[from], from, convergence: 1, declination: 9 }), out);
    assert.equal(C.read('25 000'), 25000); assert.equal(C.read('6,4'), 6.4); assert.equal(C.readScale('1:25 000'), 25000);
    // Tūkstoši un mīnuss, kā tos raksta cilvēki: mērogs nedrīkst klusi kļūt par 1:25.
    for (const text of ['25.000', '25,000', '1:25,000', '1: 25 000']) assert.equal(C.readScale(text), 25000, text); assert.equal(C.readScale('1,000,000'), 1000000); assert.ok(Number.isNaN(C.readScale('2,5')));
    assert.equal(C.read('\u22122,5'), -2.5); assert.equal(C.read('1,600'), 1.6); assert.equal(C.read('1,600', true), 1600); assert.equal(C.read('12,345.5', true), 12345.5); assert.equal(C.read('1.5', true), 1.5); assert.equal(C.read('6,4', true), 6.4);
    for (const bad of ['', 'abc', '1,2,3', '1e3']) assert.ok(Number.isNaN(C.read(bad)), bad);
    assert.throws(() => C.ground({ scale: 0, mapMm: 1 }), { code: 'positive' }); assert.throws(() => C.paces({ metres: 1, paceM: NaN }), { code: 'positive' });
    assert.equal(C.format(1234567.891, { digits: 1 }), '1\u00a0234\u00a0567,9'); assert.equal(C.format(-0.001), '0');
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
// Būvē lapu ar abiem moduļiem un palaiž pārbaudi; lieto arī route-demo.cjs.
async function withSite(work, env = {}, remote = null) {
    if (remote) return visit(work, remote.site, remote.browser);
    const engine = process.env.ROUTE_MAP_ENGINE;
    if (!engine || !existsSync(engine)) { console.log('Lapa nav pārbaudīta: vajag ROUTE_MAP_ENGINE=<engine.js>.'); return false; }
    const { chromium } = require('playwright'), root = mkdtempSync(path.join(os.tmpdir(), 'route-tools-'));
    execFileSync(process.execPath, [path.join(__dirname, '../scripts/build-test-site.mjs'), path.join(root, 'RouteMaster')], { stdio: 'ignore', env: { ...process.env, ROUTE_MAP_ENGINE_UNPINNED: '1', ROUTE_DEMO_PACK_UNPINNED: '1', ROUTE_MAP: '1', ROUTE_TOOLS_DEMO: '1', ROUTE_SHORTCODE_URL: '', ...env } });
    const server = http.createServer(async (request, response) => {
        const name = decodeURIComponent(new URL(request.url, 'http://x').pathname), file = path.join(root, name.endsWith('/') ? name + 'index.html' : name);
        try { if (!file.startsWith(root)) throw Error(); const body = await readFile(file); response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(body); }
        catch { response.writeHead(404).end(); }
    });
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const site = `http://127.0.0.1:${server.address().port}/RouteMaster/`, browser = await chromium.launch({ args: require('./browser-args.cjs'), executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined });
    try { return await visit(work, site, browser); }
    finally { await browser.close(); server.close(); rmSync(root, { recursive: true, force: true }); }
}
async function visit(work, site, browser) {
    const errors = [], outside = [];
    async function open(address, options = {}) {
        const context = await browser.newContext({ viewport: { width: 1366, height: 820 }, ...options }), page = await context.newPage();
        page.setDefaultTimeout(12000);
        await context.route(url => url.protocol.startsWith('http') && url.origin !== new URL(site).origin, route => { outside.push(new URL(route.request().url()).hostname); return route.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#dfe8d4"/></svg>' }); });
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(site + address);
        return { page, context };
    }
    await work({ site, open, errors, outside });
    assert.deepEqual(errors, []);
    return true;
}
// test-env/run-test.cjs lieto šo pašu pārbaudi izvietotai lapai.
module.exports = Object.assign(remote => withSite(pageChecks, {}, remote), { withSite, installable, headerFits });

const state = page => page.evaluate(() => { const ui = JSON.parse(localStorage.getItem('route-suite:v1:tools:ui')); return ui.kits[ui.surface]; });
const same = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-6, `${what}: ${a} ≠ ${b}`);

async function pageChecks({ open, outside }) {
    const { page, context } = await open('routetools/');
    await page.locator('[data-tool=compass]').waitFor();
    assert.deepEqual(outside, [], 'demonstrācijas lapa neko neprasa no interneta');
    // Sarakstu, nosaukumus un ikonas dod dzinēja reģistrs; patstāvīgā lapā ir viss, kas dzinējā ir.
    const listed = await page.evaluate(() => mapEngine.instrumentRegistry.map(({ id, name, icon }) => [id, name.lv, new DOMParser().parseFromString(icon, 'text/html').querySelector('svg').innerHTML]));
    assert.deepEqual(await page.locator('#rtool-rail [data-tool]').evaluateAll(list => list.map(e => e.dataset.tool)), [...listed.map(([id]) => id), 'measure', 'calculators']);
    for (const [id, name, icon] of listed) { const face = page.locator(`[data-tool=${id}]`); assert.match(await face.innerText(), RegExp(name)); assert.equal(await face.locator('svg').evaluate(x => x.innerHTML), icon); }
    // Kompasam malas mēroga nav, tāpēc par to nerunā; izskats ir dzinēja panelis, un izvēle paliek ierīcē.
    await page.click('[data-tool=compass]'); const notice = page.locator('.rm-note'), dialog = page.locator('.rtool-look');
    assert.equal(await notice.count(), 0); assert.equal(await page.locator('[data-methods=compass]').count(), 0);
    await page.click('[data-look=compass]'); await dialog.locator('input[type=range]').first().fill('80');
    // Tajā pašā panelī izmērs un bloķēšana; bloķēts izmērs nemainās arī ar paneļa pogām.
    const sizeText = () => dialog.locator('.vci-look-choices').first().innerText(); assert.match(await sizeText(), /100 %/); await dialog.getByRole('button', { name: 'Palielināt' }).click(); assert.match(await sizeText(), /125 %/);
    await dialog.getByLabel('Bloķēt griešanu').check(); assert.equal((await state(page)).locks.compass.base, true); await dialog.getByLabel('Bloķēt griešanu').uncheck(); await dialog.locator('.vci-look-choices button').nth(1).click();
    await page.click('.rtool-look .rtool-close');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('route-suite:v1:tools:look')).compass.transparency), 80);
    await page.reload(); await page.click('[data-look=compass]'); assert.equal(await dialog.locator('input[type=range]').first().inputValue(), '80'); await page.click('.rtool-look .rtool-close');
    // Fokusa rāmis: ar peli nav, ar tastatūru ir.
    const body = page.locator('.vci-compass .vci-body'), edge = page.locator('.vci-compass-base');
    const grab = async () => { const b = await edge.boundingBox(); return [b.x + b.width * .12, b.y + b.height * .75]; };
    let [x, y] = await grab();
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 30, y + 10, { steps: 3 }); await page.mouse.up();
    assert.equal(await body.evaluate(e => getComputedStyle(e).outlineStyle), 'none');
    // Shift + ritenis griež pamatni, Ctrl + ritenis skalu, bultas pa 5°, ar Shift pa 0,5°.
    const turn = async () => { const { rotation, dial } = (await state(page)).instruments.compass; return [rotation, dial]; };
    let before = await turn();
    await page.keyboard.press('ArrowRight'); let now = await turn(); same(now[0] - before[0], 5, 'bulta'); before = now;
    assert.notEqual(await body.evaluate(e => getComputedStyle(e).outlineStyle), 'none');
    await page.keyboard.press('Shift+ArrowUp'); now = await turn(); same(now[1] - before[1], .5, 'Shift+bulta skalai'); same(now[0], before[0], 'pamatne paliek'); before = now;
    [x, y] = await grab(); await page.mouse.move(x, y);
    await page.keyboard.down('Shift'); await page.mouse.wheel(0, 100); await page.keyboard.up('Shift'); await page.waitForTimeout(80); now = await turn(); assert.notEqual(now[0], before[0], 'Shift+ritenis griež pamatni'); before = now;
    await page.keyboard.down('Control'); await page.mouse.wheel(0, 100); await page.keyboard.up('Control'); await page.waitForTimeout(80); now = await turn(); assert.notEqual(now[1], before[1], 'Ctrl+ritenis griež skalu'); same(now[0], before[0], 'pamatne paliek');
    // Bloķēšana: pamatne, skala, izmērs, viss; bloķēts kompass paliek redzams, leņķis nemainās arī tuvinot karti.
    const lock = async (key, on) => { await page.click('[data-rtool-lock=compass]'); await page.locator('.rtool-menu [data-lock=' + key + ']').setChecked(on); await page.keyboard.press('Escape'); };
    await lock('base', true); before = await turn(); await body.focus(); await page.keyboard.press('ArrowRight'); same((await turn())[0], before[0], 'pamatne bloķēta');
    await page.keyboard.press('ArrowUp'); assert.notEqual((await turn())[1], before[1], 'skala ir brīva'); await lock('scale', true); before = await turn(); await body.focus(); await page.keyboard.press('ArrowUp'); same((await turn())[1], before[1], 'skala bloķēta');
    await lock('size', true); let size = (await state(page)).instruments.compass; [x, y] = await grab(); await page.mouse.move(x, y); await page.mouse.wheel(0, -300); await page.waitForTimeout(100); assert.deepEqual([(await state(page)).instruments.compass.size, (await state(page)).instruments.compass.fitted], [size.size, size.fitted], 'izmērs bloķēts');
    await lock('all', true); before = await turn(); const zero = (await state(page)).instruments.compass.at;
    [x, y] = await grab(); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 60, y + 30, { steps: 4 }); await page.mouse.up(); await page.mouse.wheel(0, -200); await page.waitForTimeout(400);
    assert.deepEqual(await turn(), before, 'bloķēts leņķis nemainās'); assert.deepEqual((await state(page)).instruments.compass.at, zero, 'bloķēts kompass paliek savā vietā kartē');
    assert.ok(await edge.isVisible()); assert.ok(await page.locator('.rtool-badge.on').isVisible(), 'slēdzene redzama');
    // Pārlāde atjauno instrumentu, leņķi un bloķējumu.
    await page.reload(); await page.locator('.rtool-badge.on').waitFor(); assert.deepEqual(await turn(), before);
    await page.click('.rtool-badge'); await page.click('[data-unlock]'); await page.keyboard.press('Escape');
    assert.deepEqual((await state(page)).locks.compass, { base: false, scale: false, size: false, all: false });
    await page.click('[data-reset=compass]'); assert.deepEqual(await turn(), [0, 0]);
    await page.click('[data-tool=compass]');
    // Koordinātu noteicējs: abas metodes ar attēliem; metode bloķē griešanu.
    await page.click('[data-tool=coordinateScale]'); await page.click('[data-methods=coordinateScale]');
    assert.equal(await page.locator('.rtool-methods section').count(), 2); assert.ok(await page.locator('.rtool-methods img').count() >= 2);
    await page.click('[data-method=point]'); same((await state(page)).instruments.coordinateScale.rotation % 360, 180, 'nulle uz punkta');
    await page.selectOption('#rtool-grid', 'none'); assert.match(await page.locator('.rtool-warn').innerText(), /vajag režģi/);
    await page.selectOption('#rtool-grid', 'sim-5000-25000'); await page.locator('.vce-simulated').waitFor(); assert.equal(await page.locator('.rtool-warn').count(), 0);
    await page.selectOption('#rtool-grid', 'mgrs'); await page.selectOption('#rtool-grid', 'lks92'); await page.click('[data-tool=coordinateScale]');
    // Mērogi, režģa soļi un noteicēji ir no `mapEngine.scales`. Noteicējs seko kartei, kamēr lietotājs neizvēlas pats; nepareizu nosauc.
    const values = selector => page.locator(selector + ' option').evaluateAll(list => list.map(x => x.value)), engineSays = await page.evaluate(() => ({ scales: mapEngine.scales.MAP_SCALES.map(String), steps: mapEngine.scales.gridSteps(50000).map(String), readers: mapEngine.scales.listReaders().map(x => x.id).sort() }));
    assert.deepEqual(await values('#rtool-scale'), engineSays.scales); await page.selectOption('#rtool-scale', '50000'); assert.deepEqual((await values('#rtool-step')).slice(1), engineSays.steps);
    await page.click('[data-tool=coordinateScale]'); assert.deepEqual((await values('#rtool-reader')).slice(1).sort(), engineSays.readers); assert.equal(await page.locator('.rtool-warn').count(), 0);
    await page.selectOption('#rtool-reader', 'r25000'); assert.match(await page.locator('.rtool-warn').innerText(), /noteicējs ir kartei 1:25\s000, bet karte ir 1:50\s000/); assert.equal((await state(page)).reader, 25000);
    await page.reload(); await page.locator('#rtool-reader').waitFor(); assert.equal(await page.locator('#rtool-reader').inputValue(), 'r25000'); await page.selectOption('#rtool-reader', 'r50000'); assert.equal(await page.locator('.rtool-warn').count(), 0);
    await page.selectOption('#rtool-step', '5000'); assert.match(await page.locator('.rtool-warn').innerText(), /kvadrāts noteicējam ir par lielu.* 1000 m|1\s000 m/); await page.selectOption('#rtool-reader', ''); await page.selectOption('#rtool-scale', '25000'); assert.equal(await page.locator('#rtool-step').inputValue(), '', 'cits mērogs, solis atkal pēc mēroga');
    await page.click('[data-tool=coordinateScale]');
    // Savs mērogs lineāla panelī maina arī lapas izvēli.
    await page.click('[data-tool=ruler]'); await page.click('[data-look=ruler]'); await dialog.getByLabel('Kartes mērogs', { exact: true }).last().selectOption('own'); await dialog.getByLabel('Mērogs 1:').fill('12000'); await page.keyboard.press('Tab'); await page.click('.rtool-look .rtool-close');
    assert.equal(await page.locator('#rtool-scale').inputValue(), '12000'); assert.match(await page.locator('#rtool-options').innerText(), /1 cm = 120 m/); await page.selectOption('#rtool-scale', '25000'); await page.click('[data-tool=ruler]');
    // Lineāla mērogu var mainīt uzreiz: garums mainās, vieta, pagrieziens un bloķējums paliek.
    await page.click('[data-tool=ruler]'); await page.locator('.vci-ruler .vci-body').focus(); await page.keyboard.press('ArrowRight'); await page.click('[data-rtool-lock=ruler]'); await page.locator('.rtool-menu [data-lock=base]').setChecked(true); await page.keyboard.press('Escape');
    const ruler = async () => { const { at, rotation } = (await state(page)).instruments.ruler; return { at, rotation, lock: (await state(page)).locks.ruler.base }; }, wide = () => page.locator('.vci-ruler .vci-body').evaluate(e => new DOMMatrix(getComputedStyle(e).transform)).then(({ a, b }) => Math.hypot(a, b));
    const kept = await ruler(), long = await wide(); await page.selectOption('#rtool-scale', '10000'); same((await wide()) / long, .4, 'lineāls 1:10 000'); assert.deepEqual(await ruler(), kept); assert.match(await page.locator('#rtool-options').innerText(), /1 cm = 100 m/);
    await page.selectOption('#rtool-scale', '25000'); await page.click('[data-reset=ruler]'); await page.click('[data-tool=ruler]');
    // Mērījums: zināmā vieta lapā. Lapa ir 5 km plata.
    await page.click('#rtool-whole'); await page.click('[data-tool=measure]');
    // Rīka josla kartei atņem vietu; mēra, kad karte ir nostājusies.
    await page.evaluate(async () => { const where = () => JSON.stringify(document.querySelector('.leaflet-vcePicture-pane').firstElementChild.getBoundingClientRect()); for (let last = '', still = 0; still < 6;) { const now = where(); still = now === last ? still + 1 : 0; last = now; await new Promise(done => setTimeout(done, 50)); } });
    const at = await page.evaluate(() => { const r = document.querySelector('.leaflet-vcePicture-pane').firstElementChild.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
    await page.mouse.click(at[0] + at[2] * .3, at[1] + at[3] * .5); await page.mouse.click(at[0] + at[2] * .5, at[1] + at[3] * .5);
    const read = await page.locator('.rtool-reading').innerText(), metres = +read.match(/: ([\d\s]+) m/)[1].replace(/\s/g, '');
    assert.ok(Math.abs(metres - 1000) < 15, read); assert.match(read, /direkcijas leņķis (90|89,\d|90,\d)°/); assert.match(read, /īstais azimuts/);
    await page.selectOption('[data-unit]', 'mil'); assert.match(await page.locator('.rtool-reading').innerText(), /(159\d|160\d) mil/);
    await page.selectOption('[data-unit]', 'deg'); await page.click('[data-tool=measure]'); await page.click('[data-clear]');
    // Lapa bez mēroga pasaka robežas un nemēra.
    await page.selectOption('#rtool-surface', 'blank'); await page.locator('[data-scale-it]').waitFor(); await page.getByRole('button', { name: 'Turpināt bez mēroga' }).click();
    await page.click('[data-tool=measure]'); assert.match(await notice.innerText(), /mērogs nav zināms/); await page.click('[data-tool=ruler]'); assert.match(await page.locator('.rtool-warn').innerText(), /Mērogs nav zināms/);
    // Kalkulatori: visi atveras ar derīgu rezultātu, kļūda ir saprotama.
    if (!await page.locator('#rtool-side').isVisible()) await page.click('[data-tool=calculators]');
    for (const id of await page.locator('#rcalc-choice option').evaluateAll(list => list.map(x => x.value))) { await page.selectOption('#rcalc-choice', id); assert.equal(await page.locator('.rcalc-result.bad').count(), 0, id); assert.ok((await page.locator('.rcalc-result').innerText()).length > 2, id); }
    await page.selectOption('#rcalc-choice', 'ground'); assert.match(await page.locator('.rcalc-result').innerText(), /1\s600 m/); await page.fill('[name=map]', 'x'); assert.ok(await page.locator('.rcalc-result.bad').isVisible());
    // Lapa raksta tikai savu ierakstu.
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).sort()), ['route-suite:v1:tools:look', 'route-suite:v1:tools:ui']);
    await context.close();
    await embedded(open);
    for (const options of [{ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, colorScheme: 'dark' }, { viewport: { width: 820, height: 1180 }, hasTouch: true }]) {
        const phone = await open('routetools/', options); await phone.page.locator('[data-tool=compass]').tap(); await phone.page.locator('.rtool-badge').waitFor();
        assert.ok(await phone.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'lapa nav platāka par ekrānu');
        const canvas = await phone.page.locator('#rtool-canvas').boundingBox(); assert.ok(canvas.height > options.viewport.height * .4, 'kartei paliek vieta: ' + canvas.height); await headerFits(phone.page); await fingers(phone); await phone.context.close();
    }
    // Tiešsaistes karte, kas neielādējas, pasaka, kāpēc ir pelēka; testā tās daļas nenāk.
    const grey = await open('routetools/'); await grey.page.locator('#rtool-surface').waitFor(); const site = new URL(grey.page.url()).origin;
    await grey.context.route(url => url.protocol.startsWith('http') && url.origin !== site, route => route.abort());
    await grey.page.selectOption('#rtool-surface', 'online'); await grey.page.locator('.rm-note').getByText('Kartes serveris neatbild').waitFor(); await grey.context.close();
    await installable(open, 'routetools/', 'RouteTools');
    const english = await open('routetools/#calc=pace'); await english.page.evaluate(() => localStorage.setItem('route-suite:v1:ui-language', 'en')); await english.page.reload(); await english.page.locator('[data-tool=compass]').click();
    assert.equal(await english.page.locator('#rcalc-choice').inputValue(), 'pace');
    const words = await english.page.locator('body').innerText(); assert.doesNotMatch(words, /[āčēģīķļņšūž]/i, 'angliskajā lapā nav latviešu teksta'); await english.context.close();
}
// Komplekts citā modulī: tikai vadītāja atļautais, arī nākotnes instruments; iesākta darba stāvoklis no dzinēja 0.32 paliek derīgs.
async function embedded(open) {
    const { page, context } = await open('routetools/'); await page.locator('[data-tool=compass]').waitFor();
    const out = await page.evaluate(async () => {
        document.querySelector('.rtool').remove();
        const box = (...items) => { const el = document.createElement('div'); el.append(...items); return el; }, rail = box(), options = box(), canvas = box(), stage = box(canvas); canvas.style.cssText = 'position:relative;width:800px;height:600px'; document.body.append(rail, options, stage);
        const { project, assets } = await routeSurfaces.demoSheet(mapEngine, true), map = mapEngine.createMap(canvas, { project, assets, lang: 'lv', mode: 'select' }), base = { rail, options, canvas, map, engine: mapEngine, project: () => project };
        const buttons = () => [...rail.querySelectorAll('[data-tool]')].map(x => x.dataset.tool), got = {};
        // Dzinējs ar vienu instrumentu vairāk, nekā šodien zināms.
        const future = { ...mapEngine, instruments: [...mapEngine.instruments, 'jauns'], createInstruments: (at, o) => mapEngine.createInstruments(at, { ...o, allowed: o.allowed.filter(id => id !== 'jauns') }) };
        let kit = routeTools.mount({ ...base, engine: future }); got.usual = buttons(); kit.destroy();
        kit = routeTools.mount({ ...base, allowed: ['ruler', 'compass', 'nav-tada'] }); got.allowed = buttons(); kit.show('ruler'); kit.show('compass');
        options.querySelector('[data-look=ruler]').click(); got.rows = [...document.querySelectorAll('.rtool-look .vci-look-row,.rtool-look .vci-look-toggle')].map(x => x.getAttribute('aria-label') || x.textContent); document.querySelector('.rtool-look').close(); got.reader = [!!options.querySelector('#rtool-reader'), kit.state().reader]; kit.destroy();
        // Modulis pats izvēlas noteicēju, arī apzināti nepareizu; komplekts to nemaina.
        kit = routeTools.mount({ ...base, scale: 50000, allowed: ['coordinateScale'] }); kit.show('coordinateScale'); kit.tools.setReader(mapEngine.scales.readerForScale(25000)); kit.paint(); kit.setScale(10000); got.own = kit.tools.reader.scale; kit.destroy();
        const at = { x: 2500, y: 2000 }, old = { v: 1, instruments: { compass: { visible: true, at, rotation: 30, dial: 12, fitted: true, size: .5 }, coordinateScale: { visible: true, at, rotation: 180, dial: 0, fitted: true, size: .5, method: 'point' } }, locks: { compass: { base: true, scale: false, size: true, all: false } }, unit: 'mil', reading: true, twist: 'both' };
        kit = routeTools.mount({ ...base, saved: old }); const now = kit.state(); got.old = [now.instruments.compass.rotation, now.instruments.compass.dial, now.instruments.coordinateScale.method, now.locks.compass, now.unit, kit.isOpen('compass')]; kit.destroy(); map.destroy();
        return got;
    });
    assert.deepEqual(out.usual, ['compass', 'coordinateScale', 'ruler', 'protractor'], 'bez atļaujas jauns instruments neparādās'); assert.deepEqual(out.allowed, ['ruler', 'compass']);
    assert.ok(out.rows.length && !out.rows.some(text => /Bloķēt|Kartes mērogs/.test(text)), 'uzdevumā mērogu un bloķēšanu panelis nerāda: ' + out.rows); assert.deepEqual(out.reader, [false, undefined]);
    assert.equal(out.own, 25000); assert.deepEqual(out.old, [30, 12, 'point', { base: true, scale: false, size: true, all: false }, 'mil', true]);
    await context.close();
}
// Skārienvadība: viens pirksts pārvieto, divi griež; bloķētu pagriezt nevar.
async function fingers({ page, context }) {
    const cdp = await context.newCDPSession(page), send = async (type, points) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) }); await page.waitForTimeout(16); };
    const now = async () => (await state(page)).instruments.compass, middle = async () => { const b = await page.locator('.vci-compass-scale').boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b.width * .3]; };
    const twist = async () => { const [x, y, r] = await middle(), at = a => [[x + r * Math.cos(a), y + r * Math.sin(a)], [x - r * Math.cos(a), y - r * Math.sin(a)]]; await send('touchStart', at(0).slice(0, 1)); await send('touchStart', at(0)); for (let i = 1; i <= 8; i++) await send('touchMove', at(i * Math.PI / 36)); await send('touchEnd', []); await page.waitForTimeout(100); };
    let before = await now(); const [x, y] = await middle(); await send('touchStart', [[x, y]]); for (let i = 1; i <= 5; i++) await send('touchMove', [[x + 6 * i, y + 4 * i]]); await send('touchEnd', []); await page.waitForTimeout(100);
    let after = await now(); assert.notDeepEqual(after.at, before.at, 'pirksts pārvieto'); same(after.rotation, before.rotation, 'viens pirksts negriež');
    before = after; await twist(); after = await now(); const turned = ((after.rotation - before.rotation) % 360 + 360) % 360; assert.ok(Math.abs(turned - 40) < 6, 'divi pirksti pagriež par 40°: ' + turned);
    await page.tap('[data-rtool-lock=compass]'); await page.locator('.rtool-menu [data-lock-both]').tap(); await page.keyboard.press('Escape'); before = await now(); await twist(); after = await now(); assert.deepEqual([after.rotation, after.dial], [before.rotation, before.dial], 'bloķētu negriež');
}
// Galvenes elementi šaurā ekrānā nepārklājas.
async function headerFits(page) {
    assert.deepEqual(await page.evaluate(() => { const boxes = [...document.querySelectorAll('.top a, .top button')].filter(item => item.offsetWidth).map(item => [item.id || item.className, item.getBoundingClientRect()]).sort((a, b) => a[1].left - b[1].left); return boxes.slice(1).filter(([, box], i) => box.left < boxes[i][1].right - 1).map(([name]) => name); }), []);
}
// Instalēšana kā lietotnei: pārlūks pats pasaka, kas tai traucē; ikonas un manifests ir arī bez interneta.
async function installable(open, path, name) {
    const { page, context } = await open(path, { extraHTTPHeaders: { 'x-test-direct': '1' } }); await page.locator('.top .brand img').waitFor();
    const session = await context.newCDPSession(page), { errors, data } = await session.send('Page.getAppManifest'); assert.deepEqual(errors, []);
    const manifest = JSON.parse(data); assert.equal(manifest.name, name); assert.equal(manifest.start_url, './'); assert.equal(manifest.display, 'standalone');
    // Testa pārlūka logs ir inkognito; tas ir vienīgais pieļaujamais šķērslis.
    assert.deepEqual((await session.send('Page.getInstallabilityErrors')).installabilityErrors.map(error => error.errorId).filter(id => id !== 'in-incognito'), []);
    await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => navigator.serviceWorker.controller); await context.setOffline(true);
    const sizes = await page.evaluate(list => Promise.all(list.map(async src => (await createImageBitmap(await (await fetch(src)).blob())).width)), manifest.icons.map(icon => icon.src)); assert.deepEqual(sizes, [192, 512, 512]);
    await context.close();
}
if (require.main === module) (async () => {
    calculations();
    const seen = await withSite(pageChecks);
    console.log('RouteTools: kalkulatori' + (seen ? ' un lapa' : '') + ' kārtībā');
})().catch(error => { console.error(error); process.exit(1); });
