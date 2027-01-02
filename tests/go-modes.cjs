'use strict';
// RouteGo G2 un G3: kalibrēts kartes attēls ar simulētu režģi (GPS lieto īstās koordinātas), kartes fails un karte bez interneta, rogainings komandai,
// brīva secība otrai grupai no tās pašas kartes, kartes maiņa Studio. Būve ar ROUTE_MAP=1 un īsto dzinēju. Izdomāti dati.
const assert = require('node:assert/strict'), path = require('node:path');
const { run } = require('./map-flow.cjs'), { createServer } = require('./remote-server.cjs');
const shots = process.env.GO_SHOTS;
module.exports = async ({ browser, site }) => {
    const errors = [], server = createServer();
    const open = async options => {
        const context = await browser.newContext(options); await server.mock(context); context.setDefaultTimeout(+process.env.GO_WAIT || 15000);
        const page = await context.newPage(); page.on('pageerror', e => { errors.push(e.message); if (process.env.GO_WAIT) console.error(e.stack.slice(0, 400)); }); return page;
    };
    const look = async (page, name) => {
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ': horizontāla pārplūde');
        if (shots) { await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(shots, 'mode-' + name + '.png'), fullPage: true }); }
    };
    const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
    // Vadītājs strādā telefonā: 2 grupas un kalibrēta karte no attēla.
    const leader = await open(phone);
    await leader.goto(site + 'routemap/');
    await leader.evaluate(async () => {
        localStorage.setItem('route-suite:v1:master', JSON.stringify({ version: 1, activities: [{ id: 'act', name: 'Pārgājiens', groups: ['g1', 'g2'] }], groups: [{ id: 'g1', name: '1. grupa' }, { id: 'g2', name: '2. grupa' }], people: [], final: {} }));
        const c = document.createElement('canvas'); c.width = 1000; c.height = 800; const x = c.getContext('2d'); x.fillStyle = '#dfe8d4'; x.fillRect(0, 0, 1000, 800); x.fillStyle = '#7a9'; x.fillRect(300, 200, 260, 180);
        const blob = await new Promise(done => c.toBlob(done, 'image/png')), { sha256, assetId } = await routeMapAssets.identify(blob); await routeMapAssets.put(assetId, blob);
        // 1 px = 1 m; režģis ir simulēts, tāpēc rādītie skaitļi nav īstās koordinātas.
        const at = (x, y) => ({ x, y, e: 506000 + x, n: 312000 - y }), rights = { display: 'unknown', print: 'unknown', export: 'unknown', attribution: 'Tests' }, now = new Date().toISOString();
        const source = { kind: 'image', assetId, sha256, fileName: 'karte.png', page: null, widthPx: 1000, heightPx: 800, georef: 'calibrated', rights, calibration: { grid: 'lks92', pairs: [at(0, 0), at(1000, 0), at(1000, 800), at(0, 800)], checks: [], residualM: 0 } };
        const p = routeMapModel.blankProject({ id: 'map-img', name: 'Sava karte', source, now });
        p.v = 4; p.grid = { type: 'lks92', stepM: 200, simulation: { realScale: 5000, scale: 25000, anchor: { e: 506000, n: 311000 }, as: { e: 506000, n: 311000 } } };
        p.points = [['S', 100, 700], ['A', 400, 300], ['B', 700, 200], ['C', 800, 600]].map(([name, x, y], i) => ({ id: 'p' + name, name, role: i ? 'control' : 'start', symbol: i ? 'circle' : 'triangle', legend: 'Vieta ' + name, code: '', notes: '', pos: { space: 'image', x, y } }));
        p.routes = [{ id: 'rt', name: 'Aplis', pointIds: ['pS', 'pA', 'pB', 'pC', 'pS'] }];
        routeMapStore.create({ storage: localStorage }); localStorage.setItem('route-suite:v1:map:map-img', JSON.stringify(routeMapModel.validateProject(p) || p));
    });
    const make = async (name, group) => {
        await leader.goto(site + 'routego/?activity=act&group=' + group + '#new'); await leader.reload(); await leader.locator('[data-route=rt]').click();
        await leader.getByRole('dialog').getByRole('textbox').fill(name); await leader.getByRole('dialog').getByRole('button', { name: 'Izveidot' }).click(); await leader.locator('.go-stop').nth(4).waitFor();
        return new URL(leader.url()).hash.slice(1);
    };
    const save = async () => { await leader.locator('[data-go=save]').click(); await leader.locator('.go-save').waitFor({ state: 'hidden' }).catch(async e => { throw Error('nav saglabāts: ' + await leader.locator('.go-status').innerText(), { cause: e }); }); };
    const issue = async () => {
        await leader.locator('.go-tabs').getByRole('link', { name: 'Izdošana' }).click(); await leader.locator('[data-go=issue]').click(); await leader.waitForURL(url => url.hash.startsWith('#issue/')); await leader.locator('[data-go=copy]').waitFor();
        return leader.locator('[data-go=copy]').getAttribute('data-link');
    };
    const secretsOf = id => leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-course:' + id)).secrets, id);
    const set = (rule, value) => leader.locator(`[data-rule=${rule}]`).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, String(value));

    // Rogainings komandai: QR vai GPS, karte telefonā no faila, vieta kartē, soda punkti.
    const rog = await make('Rogainings', 'g1');
    await set('mode', 'score'); await set('who', 'team'); await set('check', 'any'); await set('map', 'digital'); await set('durationMin', 40); await set('penalty', 5);
    await leader.locator('[data-rule=showPosition]').check(); await leader.getByLabel('Kompass').check();
    for (const [name, points] of [['A', 10], ['B', 30], ['C', 20]]) { await leader.getByLabel('Punkti par ' + name).fill(String(points)); await leader.getByLabel('Punkti par ' + name).press('Tab'); }
    await look(leader, 'vaditajs-telefons'); await save();
    const start = await issue(), secrets = await secretsOf(rog);
    const [file] = await Promise.all([leader.waitForEvent('download'), leader.locator('[data-go=mapfile]').click()]), mapFile = await file.path();
    const real = await leader.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.startsWith('route-suite:v1:go-issue:')))).task.p.map(p => p.g));
    assert.ok(real.every(([lat, lng]) => lat > 56.9 && lat < 57 && lng > 24 && lng < 24.2), 'GPS lieto īsto vietu, nevis simulēto režģi: ' + real[1]);

    const team = await open({ ...phone, permissions: ['geolocation'], geolocation: { latitude: real[0][0], longitude: real[0][1], accuracy: 5 } });
    await team.goto(start); await team.locator('[data-run=name]').fill('Lūši'); await team.locator('[data-run=members]').fill('Anna P.\nJānis P.'); await team.getByRole('button', { name: 'Tālāk' }).click();
    await team.getByText('Vajag kartes failu').waitFor({ timeout: 60000 }); assert.equal(await team.locator('[data-run=start]').isDisabled(), true);
    // Arī starta zīme bez kartes faila distanci nesāk; noteikumos un gatavībā par karti ir teikts tas pats.
    await team.getByText('Tā ir failā, ko nosūta vadītājs').waitFor();
    await team.evaluate(h => { location.hash = h; }, '#kp=' + rog + '.' + secrets.pA.token); await team.getByText('Vispirms izvēlieties kartes failu').waitFor();
    assert.equal(await team.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('routemaster:routego:v1:run:')).map(k => JSON.parse(localStorage.getItem(k)).run?.status).join()), 'ready');
    await team.locator('input[type=file]').setInputFiles({ name: 'cits.json', mimeType: 'application/json', buffer: Buffer.from('{}') }); await team.getByText('neatbilst šim uzdevumam').waitFor();
    // Kartei nav vietas telefonā: to nesauc par gatavu, startēt nevar, un tas pats fails vēlāk der.
    await team.evaluate(() => { const put = IDBObjectStore.prototype.put; window.spaceBack = () => { IDBObjectStore.prototype.put = put; }; IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
    await team.locator('input[type=file]').setInputFiles({ name: 'karte.routemap.json', mimeType: 'application/json', buffer: require('node:fs').readFileSync(mapFile) }); await team.getByText('Karti neizdevās saglabāt').waitFor(); assert.ok(await team.locator('[data-run=start]').isDisabled()); await team.evaluate(() => spaceBack());
    await team.locator('input[type=file]').setInputFiles({ name: 'karte.routemap.json', mimeType: 'application/json', buffer: require('node:fs').readFileSync(mapFile) });
    await team.getByText('Karte ir telefonā').waitFor({ timeout: 60000 }); await look(team, 'komanda-gatava');
    await team.context().setOffline(true); await team.reload(); await team.getByText('Karte ir telefonā').waitFor({ timeout: 60000 });
    await team.locator('[data-run=start]').click(); await team.getByText('Starts atzīmēts').waitFor();
    // Kartes dzinējs un attēls atveras bez interneta.
    await team.getByRole('button', { name: 'Atvērt karti' }).click(); await team.locator('.go-map .vce-point').first().waitFor({ timeout: 20000 }); await team.locator('.vce-track-spot').first().waitFor({ state: 'attached' });
    await team.context().setGeolocation({ latitude: real[2][0], longitude: real[2][1], accuracy: 8 }); await team.locator('[data-run=gps]', { hasText: 'B' }).click(); await team.getByText('B ir atzīmēts').waitFor(); await look(team, 'komanda-karte');
    await team.context().setGeolocation({ latitude: real[2][0] + .01, longitude: real[2][1], accuracy: 8 });
    const type = async id => { await team.locator('[data-run=code]').click(); await team.locator('.go-code-input').fill(secrets[id].code); await team.getByRole('button', { name: 'Atzīmēt', exact: true }).click(); };
    await type('pA'); await team.getByText('A ir atzīmēts').waitFor(); await team.getByText('2 / 3 KP · 40 p.').waitFor();
    // Laiks: 43 minūtes, tāpēc 3 min × 5 punkti sods.
    await team.evaluate(() => { const k = Object.keys(localStorage).find(k => k.includes(':v1:run:')), x = JSON.parse(localStorage.getItem(k)); x.run.started -= 43 * 60000 - 20000; localStorage.setItem(k, JSON.stringify(x)); }); await team.reload();
    await type('pS'); await team.getByRole('button', { name: 'Beigt', exact: true }).click(); await team.getByRole('heading', { name: 'Distance pabeigta' }).waitFor();
    const result = await team.locator('[data-run=copy]').getAttribute('data-link');
    // Jauns mēģinājums nepārraksta iepriekšējo.
    await team.locator('[data-run=again]').click(); await team.getByRole('dialog').getByRole('button', { name: 'Jauns mēģinājums' }).click(); await team.locator('[data-run=name]').waitFor();
    assert.equal(await team.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.includes(':v1:run:')))).done.length), 1);

    await leader.goto(site + '#inbox'); await leader.locator('#intake [name=code]').fill(result); await leader.locator('#intake button').click(); await leader.getByText(/Lūši · 42%/).first().waitFor();
    await leader.goto(site + '#results'); assert.match(await leader.locator('#go-results').innerText(), /Lūši[\s\S]*2 \/ 3[\s\S]*25 \/ 60[\s\S]*Pabeigts ar kavējumu/); await look(leader, 'rezultati');
    await leader.locator('[data-res=group]').evaluate(e => { e.append(new Option('x', 'g2')); e.value = 'g2'; e.dispatchEvent(new Event('change', { bubbles: true })); }); await leader.waitForFunction(() => !/Lūši/.test(document.querySelector('#go-results')?.innerText));

    // Tā pati karte, cita distance otrai grupai: brīva secība. Pirmā distance nemainās.
    const free = await make('Brīvā', 'g2'); await set('mode', 'free'); await set('finishBy', 'button'); await save();
    // Karte Studio mainās: punkts pārvietots un pievienots.
    await leader.evaluate(() => { const s = routeMapStore.create({ storage: localStorage }), p = s.get('map-img'); p.points[1].pos.x = 420; p.points.push({ ...p.points[1], id: 'pD', name: 'D', pos: { space: 'image', x: 500, y: 500 } }); p.routes[0].pointIds = ['pS', 'pA', 'pD', 'pB', 'pC', 'pS']; s.save(p); });
    await leader.reload(); await leader.getByRole('button', { name: 'Paņemt karti un maršruta secību' }).click(); await leader.locator('.go-stop').nth(5).waitFor(); await save();
    assert.equal(await leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-course:' + id)).stops.length, rog), 5);
    const second = await issue(), codes = await secretsOf(free), one = await open(phone);
    assert.notEqual(codes.pA.token, secrets.pA.token);
    await one.goto(second); await one.locator('[data-run=name]').fill('Brīvais'); await one.getByRole('button', { name: 'Tālāk' }).click(); await one.locator('[data-run=start]:enabled').click(); await one.getByText('Izvēlieties nākamo punktu paši').waitFor();
    // Pirmās distances zīme otrajā neder.
    await one.goto(second.split('#')[0] + '#kp=' + rog + '.' + secrets.pA.token); await one.getByText('kas šajā telefonā nav atvērta').waitFor();
    for (const id of ['pC', 'pD', 'pA', 'pB']) { await one.goto(second.split('#')[0] + '#kp=' + free + '.' + codes[id].token); await one.getByText(id.slice(1) + ' ir atzīmēts').waitFor(); }
    await one.getByText('Visi punkti apmeklēti').waitFor(); await one.locator('[data-run=finish]').click(); await one.getByRole('dialog').getByRole('button', { name: 'Beigt' }).click(); await one.getByRole('heading', { name: 'Distance pabeigta' }).waitFor();
    const last = await one.locator('[data-run=copy]').getAttribute('data-link');
    await leader.goto(site + '#inbox'); await leader.locator('#intake [name=code]').fill(last); await leader.locator('#intake button').click(); await leader.getByText(/Brīvais · 100%/).first().waitFor();
    assert.deepEqual(errors, []);
    console.log('go-modes: OK');
};
if (require.main === module) run(module.exports);
