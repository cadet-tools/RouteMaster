'use strict';
// RouteGo testa vides paraugi (test-env/routego/paraugi) tā, kā tos lieto aprobācijā: viss vienā pārlūkā, ar simulētu GPS un pārtītu laiku.
// Vajag būvi ar ROUTE_MAP=1 ROUTE_GO_DEMO=1 un īsto dzinēju; tiešsaistē to palaiž test-env/run-test.cjs. Izdomāti dati.
const assert = require('node:assert/strict'), path = require('node:path');
const { createServer, runAlone } = require('./remote-server.cjs');
const shots = process.env.GO_SHOTS;
module.exports = async ({ browser, site }) => {
    const errors = [], context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }); context.setDefaultTimeout(+process.env.GO_WAIT || 15000);
    context.on('page', p => p.on('pageerror', e => errors.push(p.url().slice(0, 90) + ' ' + e.message)));
    const look = async (page, name) => {
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ': horizontāla pārplūde');
        if (shots) { await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(shots, 'demo-' + name + '.png'), fullPage: true }); }
    };
    const page = await context.newPage(), card = kind => page.locator(`[data-demo-course=${kind}]`);
    // Vadītāja pašas dati jau ir ierīcē; paraugi tos nedrīkst mainīt.
    await page.goto(site); await page.evaluate(() => localStorage.setItem('route-suite:v1:master', JSON.stringify({ version: 1, activities: [{ id: 'mana', name: 'Mana', groups: ['g'] }], groups: [{ id: 'g', name: 'Mana grupa' }], people: [], final: {} })));
    await page.goto(site + 'routego/paraugi/'); await look(page, 'sakums');
    await page.locator('[data-demo=prepare]').click(); await page.getByText('Paraugi ir gatavi', { exact: true }).waitFor({ timeout: 60000 });
    assert.equal(await page.locator('[data-demo-course]').count(), 8); await look(page, 'gatavs');

    let runner = null;
    const start = async (kind, name) => {
        const link = card(kind).locator('[data-demo=start]');
        if (runner) await link.click(); else [runner] = await Promise.all([context.waitForEvent('page'), link.click()]);
        await runner.locator('[data-run=name]').fill(name); await runner.getByRole('button', { name: 'Tālāk' }).click(); await runner.locator('[data-run=start]:enabled').click({ timeout: 60000 }); await runner.getByText('Starts atzīmēts').waitFor();
    };
    const signs = {};
    const sign = async (kind, name) => {
        if (!signs[kind]) { if (!await card(kind).locator('[data-sign]').count()) await card(kind).locator('[data-demo=signs]').click(); signs[kind] = true; }
        for (let i = 0; i < 8 && await card(kind).locator(`[data-sign="${name}"]`).count() === 0; i++) await card(kind).locator('[data-demo=next]').click();
        await card(kind).locator('[data-demo=here]').click();
    };
    // 1. distance: secība, atkārtota zīme, finišs par agru.
    await start('qr', 'Testa Pirmais');
    await sign('qr', '32'); await runner.getByText('Šis nav nākamais punkts').waitFor();
    await sign('qr', '31'); await runner.getByText('31 ir atzīmēts').waitFor(); await sign('qr', '31'); await runner.getByText('Otrreiz to nepieskaita').waitFor();
    await sign('qr', 'F'); await runner.getByRole('button', { name: 'Turpināt distanci' }).click();
    await sign('qr', '32'); await runner.getByText('32 ir atzīmēts').waitFor(); await sign('qr', '33'); await runner.getByText('33 ir atzīmēts').waitFor();
    await sign('qr', 'F'); await runner.getByRole('heading', { name: 'Distance pabeigta' }).waitFor(); await runner.getByText('Rezultāts nosūtīts').waitFor();
    // Rezultāts pats nonāk RouteMaster.
    const master = await context.newPage(); await master.goto(site + '#results'); await master.locator('#go-results').getByText('Testa Pirmais').waitFor({ timeout: 60000 });
    await master.locator('[data-go-result]', { hasText: 'Testa Pirmais' }).locator('[data-go-approve]').click(); await master.locator('[data-go-result]', { hasText: 'Testa Pirmais' }).getByText('Apstiprināts').waitFor(); await look(master, 'rezultati');
    assert.equal(await master.locator('[data-go-result]', { hasText: 'Testa Pirmais' }).count(), 1);

    // 2. distance: simulēts GPS ar attālumu un precizitāti.
    await page.locator('[data-demo=sim]').check(); await start('gps', 'Testa Otrais'); await runner.locator('#sim').waitFor();
    const move = async (point, away, accuracy) => { await runner.locator('[name=point]').selectOption({ label: point }); await runner.locator('[name=away]').selectOption(String(away)); await runner.locator('[name=accuracy]').selectOption(String(accuracy)); };
    await move('31', 45, 5); await runner.getByText('Līdz punktam 31: 45 m').waitFor(); assert.equal(await runner.locator('[data-run=gps]').count(), 0);
    await move('31', 20, 20); await runner.getByText('GPS signāls ir vājš').waitFor(); await look(runner, 'gps');
    await move('31', 20, 5); await runner.locator('[data-run=gps]').click(); await runner.getByText('31 ir atzīmēts').waitFor();
    await move('32', 0, 12); await runner.locator('[data-run=gps]').click(); await runner.getByText('32 ir atzīmēts').waitFor();
    await move('F', 0, 5); await runner.locator('[data-run=gps]').click(); await runner.getByRole('heading', { name: 'Distance pabeigta' }).waitFor(); await runner.getByText('Rezultāts nosūtīts').waitFor();

    // 2A. distance: KP atzīme pievienojas pati, starts un finiss ar pogu.
    await start('auto', 'Testa Sestais'); await move('31', 45, 5); await runner.getByText('Līdz punktam 31: 45 m').waitFor();
    await move('31', 20, 5); await runner.getByText('atzīme pievienosies pati').waitFor(); await look(runner, 'gps-auto'); await runner.getByText('31 ir atzīmēts').waitFor({ timeout: 30000 });
    await move('32', 0, 12); await runner.getByText('32 ir atzīmēts').waitFor({ timeout: 30000 }); await move('F', 0, 5); await runner.waitForTimeout(10000); assert.equal(await runner.getByRole('heading', { name: 'Distance pabeigta' }).count(), 0, 'finišu apstiprina dalībnieks');
    await runner.locator('[data-run=gps]').click(); await runner.getByRole('heading', { name: 'Distance pabeigta' }).waitFor(); await runner.getByText('Rezultāts nosūtīts').waitFor();

    // 5. distance: kavējuma sods un neapmeklēts KP, tad diskvalifikācija otrajā mēģinājumā.
    const later = async () => { const load = runner.waitForEvent('load'); await runner.getByRole('button', { name: 'Pārtīt laiku par 5 min' }).click(); await load; await runner.locator('#sim').waitFor(); };
    const finish = async () => { await sign('time', 'F'); await runner.getByRole('dialog').getByRole('button', { name: 'Beigt' }).click(); await runner.getByRole('heading', { name: 'Distance pabeigta' }).waitFor(); await runner.getByText('Rezultāts nosūtīts').waitFor(); };
    await start('time', 'Testa Trešais'); await sign('time', '31'); await runner.getByText('31 ir atzīmēts').waitFor(); await later(); await finish();
    await runner.locator('[data-run=again]').click(); await runner.getByRole('dialog').getByRole('button', { name: 'Jauns mēģinājums' }).click(); await runner.locator('[data-run=name]').fill('Testa Ceturtais'); await runner.getByRole('button', { name: 'Tālāk' }).click(); await runner.locator('[data-run=start]:enabled').click(); await runner.getByText('Starts atzīmēts').waitFor(); await later(); await later(); await finish();
    await master.goto(site + '#inbox'); await master.goto(site + '#results'); await master.locator('#go-results').getByText('Testa Ceturtais').waitFor({ timeout: 60000 });
    const row = name => master.locator('[data-go-result]', { hasText: name }).innerText();
    // 5 punkti − 5 par kavējumu (5 līdz 6 min pie 1 min) − 2 par KP: ne zem nulles.
    assert.match(await row('Testa Trešais'), /1 \/ 2[\s\S]*0 \/ 10/); assert.match(await row('Testa Ceturtais'), /Diskvalificēts/); assert.match(await row('Testa Otrais'), /2 \/ 2[\s\S]*Pabeigts/);

    // 5A. distance: pēc 31 pulkstenis stāv, un neto laiks ir par 5 minūtēm mazāks.
    await start('calm', 'Testa Septītais'); await sign('calm', '31'); await runner.locator('[data-run=neutral]').getByText('Neitrālais laiks').waitFor(); await later(); await runner.locator('.go-clock').waitFor();
    await sign('calm', '32'); await runner.getByText('32 ir atzīmēts').waitFor(); await sign('calm', 'F'); await runner.getByText('Kopā ar neitrālo laiku').waitFor(); await runner.getByText('Rezultāts nosūtīts').waitFor(); await look(runner, 'neitralais');

    // 4. distance: izdomātie rezultāti un vietas vadītāja skatā.
    const [leader] = await Promise.all([context.waitForEvent('page'), card('score').locator('[data-demo=leader]').click()]); await leader.locator('#results tbody tr').nth(5).waitFor(); await look(leader, 'rogainings');
    const rows = await leader.locator('#results tbody tr').allInnerTexts();
    assert.match(rows[0], /^1\s+Paraugs Lūši[\s\S]*5\/5\s+90\/90/); assert.ok(rows.some(x => /Bebri[\s\S]*70\/90[\s\S]*kavējumu/.test(x)), rows.join('\n')); assert.ok(rows.some(x => /Vāveres[\s\S]*Diskvalificēts/.test(x)) && rows.some(x => /Zaķi[\s\S]*Izstājās/.test(x)) && rows.some(x => /Caunas[\s\S]*Pārbaudi/.test(x)) && rows.some(x => /Stirnas[\s\S]*Trūkst/.test(x)));

    // 6. distance: kartes fails un punktu vietas simulētajā GPS.
    const [files] = await Promise.all([context.waitForEvent('page'), card('file').locator('[data-demo=leader]').click()]), [file] = await Promise.all([files.waitForEvent('download'), files.locator('[data-go=mapfile]').click()]);
    await card('file').locator('[data-demo=start]').click(); await runner.locator('[data-run=name]').fill('Testa Piektais'); await runner.getByRole('button', { name: 'Tālāk' }).click(); await runner.getByText('Vajag kartes failu').waitFor({ timeout: 60000 });
    await runner.locator('input[type=file]').setInputFiles({ name: 'karte.routemap.json', mimeType: 'application/json', buffer: require('node:fs').readFileSync(await file.path()) }); await runner.locator('[data-run=start]:enabled').click({ timeout: 60000 }); await runner.getByText('Starts atzīmēts').waitFor();
    await runner.getByRole('button', { name: 'Atvērt karti' }).click(); await runner.locator('.go-map .leaflet-marker-icon, .go-map svg').first().waitFor(); await move('34', 0, 5); await runner.locator('[data-run=gps]').click(); await runner.getByText('34 ir atzīmēts').waitFor();
    // Instrumenti: poga katram atļautajam; vieta paliek pēc atzīmes.
    await runner.locator('[data-tool=reader]').selectOption('5000');
    for (const id of ['compass', 'coordinateScale', 'ruler', 'protractor']) { await runner.locator(`[data-tool=${id}]`).click(); await runner.locator(`[data-tool=${id}][aria-pressed=true]`).waitFor(); }
    await runner.locator('[data-tool=method]').selectOption({ index: 1 }); for (const id of ['compass', 'ruler', 'protractor']) await runner.locator(`[data-tool=${id}]`).click(); await look(runner, 'attels');
    await move('35', 0, 5); await runner.locator('[data-run=gps]').click(); await runner.getByText('35 ir atzīmēts').waitFor(); await runner.locator('[data-tool=coordinateScale][aria-pressed=true]').waitFor(); assert.equal(await runner.locator('[data-tool=ruler]').getAttribute('aria-pressed'), 'false');

    // Aprobācijas atzīmes paliek pēc pārlādes un nonāk atzinumā.
    await page.locator('[data-step=paraugi]').getByLabel('Strādā', { exact: true }).check(); await page.locator('[data-step=secība] input[type=text]').fill('Izdomāta piezīme'); await page.reload(); await page.getByText(/Pārbaudīti 1 no/).waitFor(); assert.equal(await page.locator('[data-step=secība] input[type=text]').inputValue(), 'Izdomāta piezīme');

    // Telefons ārā: paraugi ap īsto vietu, viss vienā ierīcē. Iepriekšējais komplekts paliek arhīvā.
    const spot = { latitude: 57.31, longitude: 25.27, accuracy: 8 }, phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ['geolocation'], geolocation: spot }), field = await phone.newPage(); field.on('pageerror', e => errors.push(e.message));
    await field.goto(site + 'routego/paraugi/'); await field.locator('[data-demo=around]').click(); await field.getByText('Vieta: ap manu vietu').waitFor({ timeout: 60000 }); await look(field, 'telefons');
    const far = await field.evaluate(() => Object.keys(localStorage).filter(k => k.includes(':go-issue:')).map(k => JSON.parse(localStorage.getItem(k)).task.p.filter(p => p.g).map(p => Math.round(routeGoModel.distance([57.31, 25.27], p.g)))));
    assert.ok(far.flat().length >= 14 && far.flat().every(m => m <= 125) && far.filter(x => x.length).every(x => x[0] <= 1), JSON.stringify(far)); await phone.close();

    // Pilna krātuve: jaunu komplektu nesagatavo pa daļai, iepriekšējais paliek, poga atkal darbojas un pēc vietas atbrīvošanas izdodas.
    const all = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => !k.startsWith('fill-')).sort())), sets = () => page.evaluate(() => JSON.parse(localStorage.getItem('routego-tests:demo')).sets.length), before = [await all(), await sets()];
    for (const room of [10, 20000, 50000]) {
        await page.evaluate(room => { localStorage.setItem('fill-room', 'x'.repeat(room)); let n = 0; for (let size = 1 << 20; size >= 1; size >>= 1) for (;;) try { localStorage.setItem('fill-' + n, 'x'.repeat(size)); n++; } catch { break; } localStorage.removeItem('fill-room'); }, room);
        await page.locator('[data-demo=prepare]').click(); await page.getByText('Pārlūka krātuve šajā ierīcē ir pilna').waitFor({ timeout: 60000 }); assert.equal(await all(), before[0], 'brīvas ' + room); assert.ok(await page.locator('[data-demo=prepare]').isEnabled());
        await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('fill-')).forEach(k => localStorage.removeItem(k))); await page.reload();
    }
    await page.locator('[data-demo=prepare]').click(); await page.getByText('Paraugi ir gatavi.', { exact: true }).waitFor({ timeout: 60000 }); assert.equal(await sets(), before[1] + 1);

    // Izņemot paraugus, paliek tikai vadītāja paša dati.
    await page.locator('[data-demo=clear]').click(); await page.getByRole('dialog').getByRole('button', { name: 'Izņemt', exact: true }).click(); await page.getByRole('heading', { name: 'Sagatavo paraugus' }).waitFor();
    const left = await page.evaluate(() => ({ keys: Object.keys(localStorage).filter(k => /:(go-|map)/.test(k) && k.startsWith('route-suite:v1:')), master: JSON.parse(localStorage.getItem('route-suite:v1:master')) }));
    assert.deepEqual([left.keys.filter(k => !/map-(print|ui)/.test(k)), left.master.activities.map(a => a.id), left.master.groups.map(g => g.id), Object.keys(left.master.final)], [[], ['mana'], ['g'], []]);
    assert.deepEqual(errors, []);
    console.log('go-demo: OK');
};
// Vietējā būvē (ROUTE_GO_DEMO=1) serveri dod īstais Code.gs atmiņā; testa adresē atbild tās pašas serveris.
if (require.main === module) runAlone(async ({ browser, site }) => {
    const server = createServer(), newContext = browser.newContext;
    browser.newContext = async options => { const context = await newContext(options); await server.mock(context); return context; };
    await module.exports({ browser, site });
});
