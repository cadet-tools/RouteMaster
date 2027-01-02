'use strict';
// RouteGo datoraprobācija: tas, ko atrada neatkarīgā pārbaude (Issue 100, AI-INT-02 un AI-INT-05), un dalībnieka ceļš ar sliktiem ievadiem:
// svešs un nederīgs kods, liegts vai zudis GPS, atkārtota un bojāta nodošana. Tikai īsti klikšķi un taustiņi. Būve ar ROUTE_MAP=1 un īsto dzinēju. Izdomāti dati.
const assert = require('node:assert/strict'), path = require('node:path');
const { run } = require('./map-flow.cjs'), { createServer } = require('./remote-server.cjs');
const shots = process.env.GO_SHOTS;
module.exports = async ({ browser, site }) => {
    const errors = [], server = createServer();
    const open = async options => { const context = await browser.newContext(options); await server.mock(context); context.setDefaultTimeout(+process.env.GO_WAIT || 15000); const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message)); return page; };
    const look = async (page, name) => { assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ': horizontāla pārplūde'); if (shots) await page.screenshot({ path: path.join(shots, 'check-' + name + '.png'), fullPage: true }); };
    const leader = await open({ viewport: { width: 1280, height: 900 } });
    await leader.goto(site + 'routemap/');
    await leader.evaluate(() => {
        const store = routeMapStore.create({ storage: localStorage }), at = i => ({ space: 'wgs84', lat: 56.95 + i * .001, lng: 24.1 }), p = routeMapModel.blankProject({ id: 'map-c', name: 'Pārbaudes karte', now: new Date().toISOString(), source: { kind: 'online', layerId: 'osm', georef: 'georeferenced', rights: { display: 'unknown', print: 'unknown', export: 'unknown', attribution: '© OpenStreetMap contributors' } } });
        p.points = ['S', 'A', 'B', 'F'].map((name, i) => ({ id: 'p' + name, name, role: i ? 'control' : 'start', symbol: i ? 'circle' : 'triangle', legend: 'Vieta ' + name, code: '', notes: '', pos: at(i) }));
        p.routes = [{ id: 'rt', name: 'Taisne', pointIds: ['pS', 'pA', 'pB', 'pF'] }]; localStorage.setItem('route-suite:v1:map:map-c', JSON.stringify(routeMapModel.validateProject(p) || p)); store.get('map-c');
    });
    const make = async name => { await leader.goto(site + 'routego/#new'); await leader.reload(); await leader.locator('[data-route=rt]').click(); await leader.getByRole('dialog').getByRole('textbox').fill(name); await leader.getByRole('dialog').getByRole('button', { name: 'Izveidot' }).click(); await leader.locator('.go-stop').nth(3).waitFor(); return new URL(leader.url()).hash.slice(1); };
    const save = async () => { await leader.locator('[data-go=save]').click(); await leader.locator('.go-save').waitFor({ state: 'hidden' }); };
    const issue = async id => { await leader.goto(site + 'routego/#' + id + '/issue'); await leader.locator('[data-go=issue]').click(); await leader.waitForURL(url => url.hash.startsWith('#issue/')); return await leader.locator('[data-go=copy]').getAttribute('data-link'); };
    const secretsOf = id => leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-course:' + id)).secrets, id);
    const other = await make('Cita distance'), foreign = await secretsOf(other), id = await make('Pārbaude'), secrets = await secretsOf(id);

    // AI-INT-05: katrai rūtiņai savs nosaukums, grupai savs; virsraksts neko nepārslēdz; ar tastatūru fokuss paliek arī tad, ja lapa pārzīmējas.
    await leader.locator('[data-rule=map]').selectOption('digital');
    const names = await leader.evaluate(() => mapEngine.instrumentRegistry.map(x => [x.id, x.name.lv])), tools = leader.getByRole('group', { name: 'Instrumenti telefonā', exact: true });
    assert.equal(await tools.getByRole('checkbox').count(), names.length);
    for (const [tool, name] of names) assert.equal(await tools.getByRole('checkbox', { name, exact: true }).getAttribute('data-tool-on'), tool);
    await leader.getByText('Instrumenti telefonā', { exact: true }).click(); assert.equal(await tools.getByRole('checkbox', { checked: true }).count(), 0, 'klikšķis uz grupas virsraksta neko neieslēdz');
    await tools.locator('[data-tool-on=compass]').focus();
    for (const [tool] of names) { assert.equal(await leader.evaluate(() => document.activeElement.dataset.toolOn), tool); await leader.keyboard.press('Space'); assert.equal(await leader.evaluate(() => document.activeElement.dataset.toolOn), tool, tool + ': fokuss paliek'); await leader.keyboard.press('Tab'); }
    assert.equal(await tools.getByRole('checkbox', { checked: true }).count(), names.length);
    // Pārējām rūtiņām nosaukums ir tikai to pašu teksts, un neviens lauks nav bez nosaukuma.
    const odd = await leader.locator('#main input[type=checkbox]').evaluateAll(all => all.filter(e => e.labels.length !== 1 || e.labels[0].querySelectorAll('input').length !== 1).length); assert.equal(odd, 0);
    assert.equal(await leader.locator('#main :is(input,select,textarea)').evaluateAll(all => all.filter(e => !e.labels?.length && !e.ariaLabel && !e.title && !e.placeholder).length), 0);
    await look(leader, 'iestatijumi'); await save();
    // Grupas virsraksts izskatās kā pārējo lauku virsraksti.
    const face = l => l.evaluate(e => { const c = getComputedStyle(e); return [c.fontSize, c.fontWeight, c.color].join(); });
    assert.equal(await face(leader.getByText('Instrumenti telefonā', { exact: true })), await face(leader.getByText('Ko dalībnieks redz pēc finiša', { exact: true })));
    // Kalkulatori ir RoutePlay daļa. Vadītāja lapa tos rāda, ja būvē ir RoutePlay; te tā adresi pieliek tests.
    const pair = await open({ viewport: { width: 390, height: 844 } });
    await pair.goto(site + 'routego/'); await pair.evaluate(all => all.forEach(([k, v]) => localStorage.setItem(k, v)), await leader.evaluate(() => Object.entries(localStorage)));
    const kit = await pair.evaluate(() => [...document.scripts].map(s => s.src).find(src => /kit\.js/.test(src)));
    await pair.route(kit, async r => { const got = await r.fetch(); await r.fulfill({ response: got, body: await got.text() + '\nif (!routeGoKit.play) routeGoKit.play = "../routeplay/";' }); });
    await pair.reload(); await pair.goto(site + 'routego/#' + id); const calcs = pair.getByRole('group', { name: 'Kalkulatori telefonā', exact: true });
    const wanted = ['Attālums dabā no kartes', 'Attālums kartē', 'Kartes mērogs']; await calcs.waitFor(); for (const name of wanted) assert.equal(await calcs.getByRole('checkbox', { name, exact: true }).count(), 1, name);
    assert.equal(await calcs.getByRole('checkbox').count(), await pair.evaluate(() => routeGoModel.CALCS.length)); await calcs.getByRole('checkbox').first().focus(); await pair.keyboard.press('Space'); await pair.keyboard.press('Tab'); await pair.keyboard.press('Space');
    assert.deepEqual(await calcs.getByRole('checkbox', { checked: true }).evaluateAll(all => all.map(e => e.dataset.calc)), ['ground', 'onmap']); await look(pair, 'kalkulatori'); await pair.context().close();

    // Dalībnieks ar GPS vai QR: liegta vieta nebloķē kodu, svešs un nepareizs kods neko neieskaita.
    await leader.goto(site + 'routego/#' + id); await leader.locator('[data-rule=check]').selectOption('any'); await save(); const start = await issue(id), issueUrl = leader.url();
    // AI-INT-02: no izdotās distances īsts klikšķis ved uz iesniegumiem, un «atpakaļ» atgriež pie tās pašas distances.
    const toInbox = async () => { await leader.goto(site); await leader.goto(issueUrl); await leader.getByRole('link', { name: 'Saņemt rezultātu' }).click(); await leader.waitForURL(url => url.hash === '#inbox' && !/routego/.test(url.pathname)); await leader.locator('#intake [name=code]').waitFor(); };
    await toInbox(); await leader.goBack(); await leader.waitForURL(issueUrl); await leader.getByRole('link', { name: 'Saņemt rezultātu' }).waitFor();
    if (await leader.evaluate(() => !!routeGoKit.play)) { console.log('go-check: OK (dalībnieka daļa ir RoutePlay)'); return; }
    const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    for (const url of ['https://script.google.com/**', '**/server/exec']) await phone.context().route(url, r => r.abort()); // serveris nav sasniedzams: rezultātu nodod tikai ar kodu
    await phone.addInitScript(() => { const all = []; window.gps = (kind, ...x) => all.forEach(([ok, bad]) => kind === 'at' ? ok({ coords: { latitude: x[0], longitude: x[1], accuracy: x[2] }, timestamp: Date.now() }) : bad({ code: x[0], message: '' })); Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition(ok, bad) { all.push([ok, bad]); if (!window.gpsAllowed) setTimeout(() => bad({ code: 1, message: '' }), 20); return all.length; }, clearWatch(i) { all[i - 1] = [() => { }, () => { }]; }, getCurrentPosition(ok, bad) { window.asked = (window.asked || 0) + 1; setTimeout(() => window.gpsAllowed ? ok({ coords: { latitude: 56.951, longitude: 24.1, accuracy: 5 }, timestamp: Date.now() }) : bad({ code: 1 }), 20); } } }); });
    await phone.goto(start); await phone.locator('[data-run=name]').fill('Testa Pārbaudītājs'); await phone.getByRole('button', { name: 'Tālāk' }).click(); await phone.locator('[data-run=start]:enabled').click({ timeout: 60000 });
    await phone.getByText('Telefons nedod piekļuvi vietai').waitFor(); await phone.getByText('Lietojiet rakstīto kodu uz zīmes').waitFor(); await look(phone, 'gps-liegts');
    const done = () => phone.evaluate(() => { const k = Object.keys(localStorage).find(k => k.includes(':v1:run:')); return JSON.parse(localStorage.getItem(k)).run.visits.length; });
    const type = async code => { await phone.locator('[data-run=code]').click(); await phone.locator('.go-code-input').fill(code); await phone.getByRole('button', { name: 'Atzīmēt', exact: true }).click(); };
    await type('12'); await phone.getByText('Kodā ir 6 burti un cipari').waitFor(); await phone.getByRole('dialog').getByRole('button', { name: 'Atcelt' }).click();
    await type(foreign.pA.code); await phone.locator('.notice.bad, .go-message.bad, [role=alert], .notice').filter({ hasText: /neder|nav no|neatbilst|nav šīs/ }).first().waitFor(); assert.equal(await done(), 1, 'citas distances kodu neieskaita');
    await type(secrets.pB.code); await phone.getByText('Šis nav nākamais punkts').waitFor(); assert.equal(await done(), 1);
    // Vieta atkal ir: slikta precizitāte un ārpus rādiusa neko nepiedāvā, īstajā vietā ir tikai poga.
    const gps = (...x) => phone.evaluate(x => gps(...x), x);
    // Pēc liegtas vietas pārlūks pats vairs nemēra: kad to atļauj, mērīšanu sāk ar pogu.
    await phone.evaluate(() => { window.gpsAllowed = true; }); await phone.locator('[data-run=gps-retry]').click(); await phone.getByText('Meklē GPS signālu').waitFor();
    await gps('at', 56.951, 24.1, 60); await phone.getByText('GPS signāls ir vājš').waitFor(); assert.equal(await phone.locator('[data-run=gps]').count(), 0);
    await gps('at', 56.9515, 24.1, 5); await phone.getByText(/Līdz punktam A: 5\d m/).waitFor(); assert.equal(await phone.locator('[data-run=gps]').count(), 0);
    for (let i = 0; i < 8; i++) { await gps('at', 56.951, 24.1, 5); await phone.waitForTimeout(400); } assert.equal(await done(), 1, 'bez vadītāja atļaujas GPS pats neatzīmē');
    // Stāvot uz vietas, pārlūks jaunus mērījumus var nesūtīt: lapa tos palūdz pati, un poga nepazūd.
    await phone.evaluate(() => { const real = Date.now.bind(Date); window.asked = 0; Date.now = () => real() + 15000; }); await phone.waitForFunction(() => window.asked > 0); await phone.locator('[data-run=gps]').waitFor(); assert.equal(await done(), 1);
    await phone.locator('[data-run=gps]').click(); await phone.getByText('A ir atzīmēts').waitFor();
    await type(secrets.pA.code); await phone.getByText('Otrreiz to nepieskaita').waitFor(); assert.equal(await done(), 2);
    await type(secrets.pB.code); await phone.getByText('B ir atzīmēts').waitFor(); await type(secrets.pF.code); await phone.getByRole('heading', { name: 'Distance pabeigta' }).waitFor(); const result = await phone.locator('[data-run=copy]').getAttribute('data-link');

    // AI-INT-02: imports, atpakaļ, un tas pats vai bojāts kods otru ierakstu nerada.
    await toInbox();
    const give = async text => { await leader.locator('#intake [name=code]').fill(text); await leader.locator('#intake button').click(); }, count = () => leader.evaluate(() => Object.keys(localStorage).filter(k => k.includes(':go-results:')).flatMap(k => JSON.parse(localStorage.getItem(k)).results.map(r => r.other.length)));
    await give(result.slice(0, -9) + 'AAAAAAAAA'); await leader.locator('#intake-status[data-state=error]').waitFor(); assert.deepEqual(await count(), []); await look(leader, 'bojats');
    await give(result); await leader.getByText(/Testa Pārbaudītājs · 100%/).first().waitFor(); await give(result); await leader.waitForTimeout(1500); assert.deepEqual(await count(), [0], 'viens rezultāts, bez otra varianta');
    await leader.goBack(); await leader.waitForURL(issueUrl); await leader.locator('[data-result]', { hasText: 'Testa Pārbaudītājs' }).waitFor(); assert.equal(await leader.getByRole('link', { name: 'Saņemt rezultātu' }).count(), 0); await look(leader, 'atpakal');
    assert.deepEqual(errors, []);
    console.log('go-check: OK');
};
if (require.main === module) run(module.exports);
