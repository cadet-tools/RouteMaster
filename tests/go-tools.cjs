'use strict';
// RouteGo un kopīgais dzinējs: uzdevuma mērogs no RouteMap Studio, instrumenti tikai ar vadītāja atļauju, noteicēja izvēle, izskats, karte no saites starta kodā,
// neitrālais laiks, KP termiņš un rezultātu tabula. Būve ar ROUTE_MAP=1 un īsto dzinēju. Izdomāti dati.
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const { run } = require('./map-flow.cjs'), { createServer } = require('./remote-server.cjs');
const shots = process.env.GO_SHOTS;
module.exports = async ({ browser, site }) => {
    const errors = [], server = createServer(), CLOUD = 'https://files.example.org/karte.enc'; let cloud = null;
    const open = async options => {
        const context = await browser.newContext({ acceptDownloads: true, ...options }); await server.mock(context); context.setDefaultTimeout(+process.env.GO_WAIT || 15000);
        await context.route(CLOUD, r => cloud ? r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/octet-stream', body: cloud }) : r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' } }));
        const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message)); return page;
    };
    const look = async (page, name) => {
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ': horizontāla pārplūde');
        if (shots) { await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(shots, 'tools-' + name + '.png'), fullPage: true }); }
    };
    const leader = await open({ viewport: { width: 1280, height: 900 } });
    await leader.goto(site + 'routemap/');
    await leader.evaluate(async () => {
        const c = document.createElement('canvas'); c.width = 1000; c.height = 800; const x = c.getContext('2d'); x.fillStyle = '#dfe8d4'; x.fillRect(0, 0, 1000, 800);
        const blob = await new Promise(done => c.toBlob(done, 'image/png')), { sha256, assetId } = await routeMapAssets.identify(blob); await routeMapAssets.put(assetId, blob);
        const at = (x, y) => ({ x, y, e: 506000 + x * 5, n: 316000 - y * 5 }), rights = { display: 'unknown', print: 'unknown', export: 'unknown', attribution: 'Tests' }, now = new Date().toISOString();
        const p = routeMapModel.blankProject({ id: 'map-t', name: 'Mēroga karte', now, source: { kind: 'image', assetId, sha256, fileName: 'karte.png', page: null, widthPx: 1000, heightPx: 800, georef: 'calibrated', rights, calibration: { grid: 'lks92', pairs: [at(0, 0), at(1000, 0), at(1000, 800), at(0, 800)], checks: [], residualM: 0 } } });
        p.grid = { type: 'lks92', stepM: 1000 };
        p.points = [['S', 100, 700], ['A', 400, 300], ['B', 700, 200], ['F', 800, 600]].map(([name, x, y], i) => ({ id: 'p' + name, name, role: i ? 'control' : 'start', symbol: i ? 'circle' : 'triangle', legend: 'Vieta ' + name, code: '', notes: '', pos: { space: 'image', x, y } }));
        p.routes = [{ id: 'rt', name: 'Aplis', pointIds: ['pS', 'pA', 'pB', 'pF'] }];
        const store = routeMapStore.create({ storage: localStorage }); localStorage.setItem('route-suite:v1:map:map-t', JSON.stringify(routeMapModel.validateProject(p) || p));
        const saved = store.get('map-t'); store.save({ ...saved, view: { ...saved.view, taskScale: 50000 } });
    });
    await leader.goto(site + 'routego/#new'); await leader.locator('[data-route=rt]').click(); await leader.getByRole('dialog').getByRole('textbox').fill('Mērogs'); await leader.getByRole('dialog').getByRole('button', { name: 'Izveidot' }).click(); await leader.locator('.go-stop').nth(3).waitFor();
    const id = new URL(leader.url()).hash.slice(1), play = await leader.evaluate(() => !!routeGoKit.play), course = () => leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-course:' + id)), id);
    const save = async () => { await leader.locator('[data-go=save]').click(); await leader.locator('.go-save').waitFor({ state: 'hidden' }); };
    const issue = async () => {
        await leader.goto(site + 'routego/#' + id + '/issue'); await leader.locator('[data-go=issue]').click(); await leader.waitForURL(url => url.hash.startsWith('#issue/')); await leader.locator('[data-go=copy]').waitFor();
        const at = new URL(leader.url()).hash.split('/')[1]; return { at, task: await leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-issue:' + id)).task, at), link: () => leader.locator('[data-go=copy]').getAttribute('data-link') };
    };
    await leader.locator('[data-rule=map]').selectOption('digital');
    // Instrumentu saraksts ir dzinēja; neviens nav ieslēgts, kamēr vadītājs to nav izvēlējies.
    const offered = await leader.locator('[data-tool-on]').evaluateAll(all => all.map(x => [x.dataset.toolOn, x.checked])), registry = await leader.evaluate(() => mapEngine.instrumentRegistry.map(x => x.id));
    assert.deepEqual(offered, registry.map(x => [x, false])); assert.match(await leader.locator('label:has([data-rule=mapScale])').innerText(), /1 : 50\s000/); await save();
    const bare = await issue(); assert.deepEqual([bare.task.v, bare.task.mp.s, bare.task.mp.t, bare.task.mp.r], [1, 50000, [], undefined], 'mērogs ir no Studio, instrumentu nav');

    // Vadītājs ieslēdz divus instrumentus un noteicēja sarakstu; klāt neitrālais laiks pēc A un termiņš B.
    await leader.goto(site + 'routego/#' + id); await leader.locator('[data-tool-on=coordinateScale]').check(); await leader.locator('[data-tool-on=ruler]').check(); await leader.locator('[data-rule=reader]').selectOption('list'); await leader.locator('[data-go=reader-scales]').fill('25000'); await leader.locator('[data-go=reader-scales]').press('Tab'); await leader.getByText('Sarakstā vajag vismaz divus').waitFor();
    await leader.locator('[data-go=reader-scales]').fill('1:25 000, 1:50 000'); await leader.locator('[data-go=reader-scales]').press('Tab');
    for (const [name, value] of [['neutral=s2', '2'], ['by=s3', '5']]) { const box = leader.locator(`[data-stop-${name}]`); if (!await box.isVisible()) await leader.locator(`[data-stop=${name.split('=')[1]}] summary`).click(); await box.fill(value); await box.press('Tab'); }
    await look(leader, 'vaditajs'); await save(); assert.equal((await course()).rules.reader, 'list:25000,50000');
    const full = await issue(); assert.deepEqual([full.task.v, full.task.mp.s, full.task.mp.t, full.task.mp.r, full.task.nt, full.task.lt], [2, 50000, ['coordinateScale', 'ruler'], { m: 'list', a: [25000, 50000] }, { 1: 2 }, { 2: 5 }]);

    // Karte ar saiti: krātuvē ir tikai šifrēts fails, un saiti pieņem tikai tad, ja fails no tās tiešām ir pareizs.
    if (!await leader.locator('[data-go=maplink]').isVisible()) await leader.getByText('Nodot karti ar saiti').click();
    await leader.locator('[data-go=maplink]').fill(CLOUD); await leader.locator('[data-go=maplink-check]').click(); await leader.getByText('Vispirms lejupielādē šifrēto failu').waitFor();
    const [sealed] = await Promise.all([leader.waitForEvent('download'), leader.locator('[data-go=maplink-file]').click()]), bytes = fs.readFileSync(await sealed.path()); assert.ok(!bytes.includes('map.participant'));
    await leader.locator('[data-go=maplink-check]').click(); await leader.getByText('Fails šajā saitē nav pieejams').waitFor();
    cloud = Buffer.from(bytes); cloud[40] ^= 1; await leader.locator('[data-go=maplink-check]').click(); await leader.locator('[data-go=maplink-note]').getByText('cits vai bojāts fails').waitFor();
    cloud = bytes; await leader.locator('[data-go=maplink-check]').click(); await leader.getByText('Saite strādā un ir starta kodā').waitFor(); await look(leader, 'saite');
    const start = await full.link(); assert.match(start, /&map=/); assert.deepEqual(await leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-issue:' + id)).task, full.at), full.task, 'saite izdoto uzdevumu nemaina');
    // Mērogs Studio mainās: izdotais uzdevums paliek ar savu, jauns ņem jauno.
    await leader.evaluate(() => { const s = routeMapStore.create({ storage: localStorage }), p = s.get('map-t'); s.save({ ...p, view: { ...p.view, taskScale: 10000 } }); });
    const third = await issue(); assert.deepEqual([third.task.mp.s, (await leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-issue:' + id)).task.mp.s, full.at))], [10000, 50000]);
    if (play) { assert.deepEqual(errors, []); console.log('go-tools: OK (dalībnieka daļa ir RoutePlay)'); return; }

    const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await phone.goto(start); await phone.getByText('lejupielādē no saites').waitFor(); await phone.getByText(/Uzdevuma mērogs instrumentiem: 1 : 50\s000/).waitFor(); await phone.locator('[data-run=name]').fill('Testa Mērītājs'); await phone.getByRole('button', { name: 'Tālāk' }).click();
    await phone.getByText('Karte vēl nav telefonā').waitFor({ timeout: 60000 }); assert.equal(await phone.locator('[data-run=start]').isDisabled(), true);
    cloud = null; await phone.locator('[data-run=mapget]').click(); await phone.getByText('Fails šajā saitē nav pieejams').waitFor(); assert.equal(await phone.locator('[data-run=start]').isDisabled(), true);
    cloud = bytes; await phone.locator('[data-run=mapget]').click(); await phone.locator('.go-ready').getByText('Karte ir telefonā').waitFor({ timeout: 60000 }); await phone.context().setOffline(true); await phone.reload();
    await phone.locator('[data-run=start]:enabled').click({ timeout: 60000 }); await phone.getByText('Starts atzīmēts').waitFor(); await phone.getByRole('button', { name: 'Atvērt karti' }).click();
    // Redzami tikai atļautie; noteicēju nevar atvērt, pirms izvēlēts mērogs.
    await phone.locator('[data-tool=ruler]').waitFor({ timeout: 20000 }); assert.deepEqual(await phone.locator('.go-tools button[data-tool]').evaluateAll(all => all.map(x => x.dataset.tool)), ['coordinateScale', 'ruler']);
    await phone.locator('[data-tool=coordinateScale]').click(); await phone.getByText('Vispirms izvēlieties koordinātu noteicēja mērogu').waitFor(); assert.equal(await phone.locator('[data-tool=coordinateScale]').getAttribute('aria-pressed'), 'false');
    assert.deepEqual(await phone.locator('[data-tool=reader] option').evaluateAll(all => all.map(x => x.value)), ['', '25000', '50000']); await phone.locator('[data-tool=reader]').selectOption('50000');
    await phone.locator('[data-tool=coordinateScale]').click(); await phone.locator('[data-tool=ruler]').click(); await phone.locator('[data-tool=method]').waitFor(); await look(phone, 'instrumenti');
    // Izskats ir dzinēja panelis, un izvēle paliek telefonā.
    await phone.locator('[data-look=ruler]').click();
    // Joslas stils nedrīkst pārkrāsot paneļa krāsu paraugus: arī izvēlētais rāda savu krāsu (fona pāreja ilgst brīdi).
    await phone.waitForTimeout(500); const odd = await phone.locator('.go-look .vci-look-swatch[aria-pressed=true]').evaluateAll(all => all.length ? all.filter(e => { const own = document.createElement('i'); own.style.color = e.style.getPropertyValue('--swatch'); return getComputedStyle(e).backgroundColor !== own.style.color; }).map(e => e.title) : ['nav neviena']); assert.deepEqual(odd, []);
    const kept = () => phone.evaluate(() => JSON.parse(localStorage.getItem('routemaster:routego:v1:instrument-look'))?.ruler.transparency); const see = await kept(); assert.ok(see > 0); await phone.locator('[data-look=ruler]').click(); assert.equal(await phone.locator('.go-look').count(), 0);

    // Neitrālais laiks: pēc A pulkstenis stāv; B ir pēc termiņa.
    const { secrets } = await course(), type = async p => { await phone.locator('[data-run=code]').click(); await phone.locator('.go-code-input').fill(secrets[p].code); await phone.getByRole('button', { name: 'Atzīmēt', exact: true }).click(); };
    const skip = async sec => { await phone.evaluate(sec => { const k = Object.keys(localStorage).find(k => k.includes(':v1:run:')), x = JSON.parse(localStorage.getItem(k)); x.run.started -= sec * 1000; localStorage.setItem(k, JSON.stringify(x)); }, sec); await phone.reload(); await phone.locator('.go-clock').waitFor(); };
    await skip(60); await type('pA'); await phone.getByText('A ir atzīmēts').waitFor(); await phone.locator('[data-run=neutral]').getByText('Neitrālais laiks: pulkstenis stāv vēl').waitFor(); await phone.getByText('Jāatzīmē līdz 5 min no starta').waitFor(); await look(phone, 'neitrals');
    const frozen = await phone.locator('.go-clock').innerText(); await phone.waitForTimeout(2500); assert.equal(await phone.locator('.go-clock').innerText(), frozen, 'neitrālajā laikā pulkstenis stāv');
    await skip(480); assert.equal(await phone.locator('[data-run=neutral]').isVisible(), false); await type('pB'); await phone.getByText('B ir atzīmēts').waitFor(); await type('pF'); await phone.getByRole('heading', { name: 'Distance pabeigta' }).waitFor(); await phone.getByText('Kopā ar neitrālo laiku').waitFor();
    const result = await phone.locator('[data-run=copy]').getAttribute('data-link'); assert.equal(await kept(), see);

    await leader.goto(site + '#inbox'); await leader.locator('#intake [name=code]').fill(result); await leader.locator('#intake button').click(); await leader.getByText(/Testa Mērītājs · /).first().waitFor();
    await leader.goto(site + 'routego/#issue/' + full.at); await leader.locator('[data-result]').getByRole('link', { name: 'Skatīt' }).click(); await leader.locator('[data-go=times]').getByText('neitrālais: 02:00').waitFor(); await leader.locator('#detail').getByText('Pēc termiņa', { exact: true }).waitFor(); await leader.getByText('par KP pēc termiņa').waitFor();
    // Tabula visai distancei: filtri pa versijām un CSV bez vārdiem, ja vadītājs tos paslēpj.
    await leader.goto(site + 'routego/#' + id + '/results'); await leader.locator('[data-result]').waitFor(); await look(leader, 'rezultati'); await leader.locator('[data-go=named]').uncheck(); assert.equal(await leader.getByText('Testa Mērītājs').count(), 0);
    const [csv] = await Promise.all([leader.waitForEvent('download'), leader.locator('[data-go=csv]').click()]), sheet = fs.readFileSync(await csv.path(), 'utf8'); assert.ok(sheet.startsWith('\ufeff') && !sheet.includes('Mērītājs') && /;0:02:00;/.test(sheet), 'CSV ir neitrālais laiks un nav vārda');
    await leader.locator('[data-go=filter-version]').selectOption(bare.at); await leader.getByText('Šai izvēlei rezultātu vēl nav').waitFor();
    assert.deepEqual(errors, []);
    console.log('go-tools: OK');
};
if (require.main === module) run(module.exports);
