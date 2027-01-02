'use strict';
// RouteGo ar pilnu pārlūka krātuvi (Issue 100, QuotaExceededError): nekas nepaliek saglabāts pa pusei, atzīmes un saņemtie rezultāti nepazūd, un to pašu darbību var atkārtot.
// Būve ar ROUTE_MAP=1 un īsto dzinēju. Izdomāti dati.
const assert = require('node:assert/strict'), path = require('node:path');
const { run } = require('./map-flow.cjs'), { createServer } = require('./remote-server.cjs');
const shots = process.env.GO_SHOTS;
module.exports = async ({ browser, site }) => {
    const errors = [], server = createServer();
    const open = async options => { const context = await browser.newContext(options); await server.mock(context); context.setDefaultTimeout(+process.env.GO_WAIT || 15000); const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message)); return page; };
    const look = async (page, name) => { assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ': horizontāla pārplūde'); if (shots) await page.screenshot({ path: path.join(shots, 'storage-' + name + '.png'), fullPage: true }); };
    // Īsta pilna krātuve: aizpilda, līdz vairs neder ne zīme. `room` atstāj tik brīvu zīmju.
    const fill = (page, room = 0) => page.evaluate(room => { if (room) localStorage.setItem('fill-room', 'x'.repeat(room)); let n = 0; for (let size = 1 << 20; size >= 1; size >>= 1) for (;;) try { localStorage.setItem('fill-' + n, 'x'.repeat(size)); n++; } catch { break; } try { for (;;) localStorage.setItem('fill-0', localStorage.getItem('fill-0') + 'x'); } catch { } localStorage.removeItem('fill-room'); }, room);
    const free = page => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('fill-')).forEach(k => localStorage.removeItem(k)));
    const records = page => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => /^route-suite:v1:(map|map-pub|go-\w+):/.test(k)).sort()));

    const leader = await open({ viewport: { width: 1280, height: 900 } });
    await leader.goto(site + 'routemap/');
    await leader.evaluate(() => {
        const store = routeMapStore.create({ storage: localStorage }), p = routeMapModel.blankProject({ id: 'map-s', name: 'Krātuves karte', now: new Date().toISOString(), source: { kind: 'online', layerId: 'osm', georef: 'georeferenced', rights: { display: 'unknown', print: 'unknown', export: 'unknown', attribution: '© OpenStreetMap contributors' } } });
        p.points = ['S', 'A', 'B', 'F'].map((name, i) => ({ id: 'p' + name, name, role: i ? 'control' : 'start', symbol: i ? 'circle' : 'triangle', legend: 'Vieta ' + name, code: '', notes: '', pos: { space: 'wgs84', lat: 56.95 + i * .001, lng: 24.1 } }));
        p.routes = [{ id: 'rt', name: 'Taisne', pointIds: ['pS', 'pA', 'pB', 'pF'] }]; localStorage.setItem('route-suite:v1:map:map-s', JSON.stringify(routeMapModel.validateProject(p) || p)); store.get('map-s');
    });

    // Jauna distance: vietas pietiek kartes versijai, bet ne distancei. Nepaliek neviena, un tas pats logs pēc tam izdodas.
    await leader.goto(site + 'routego/#new'); await leader.reload(); await leader.locator('[data-route=rt]').click();
    const box = leader.getByRole('dialog'), before = await records(leader); await box.getByRole('textbox').fill('Pilnā krātuve');
    for (const room of [0, 2000]) { await fill(leader, room); await box.getByRole('button', { name: 'Izveidot' }).click(); await box.getByText('Pārlūka krātuve šajā ierīcē ir pilna').waitFor(); assert.deepEqual(await records(leader), before, 'brīvas ' + room + ' zīmes: daļēju ierakstu nav'); await free(leader); await box.getByRole('textbox').fill('Pilnā krātuve ' + room); }
    await box.getByRole('button', { name: 'Izveidot' }).click(); await leader.locator('.go-stop').nth(3).waitFor(); const id = new URL(leader.url()).hash.slice(1), secrets = await leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-course:' + id)).secrets, id);

    // Labojumi paliek lapā, kamēr tos nevar saglabāt; brīdinājums pasaka, kas aizņem vietu.
    await leader.locator('[data-rule=durationMin]').fill('1234'); await leader.keyboard.press('Tab'); await leader.locator('.go-save').waitFor(); const kept = await records(leader); await fill(leader); await leader.locator('[data-go=save]').click(); await leader.locator('.go-status.bad', { hasText: 'nekas nav saglabāts' }).waitFor();
    assert.deepEqual(await records(leader), kept); assert.equal(await leader.locator('[data-rule=durationMin]').inputValue(), '1234');
    const other = await leader.context().newPage(); await other.goto(site + 'routego/'); await other.locator('[data-go=storage]', { hasText: 'Krātuve ir pilna' }).waitFor(); await look(other, 'bridinajums'); await other.close();
    await free(leader); await leader.locator('[data-go=save]').click(); await leader.locator('.go-save').waitFor({ state: 'hidden' });
    await leader.goto(site + 'routego/'); await leader.locator('.go-list').waitFor(); assert.equal(await leader.locator('[data-go=storage]').count(), 0);

    await leader.goto(site + 'routego/#' + id + '/issue'); await leader.locator('[data-go=issue]').waitFor(); await fill(leader); const ready = await records(leader);
    await leader.locator('[data-go=issue]').click(); await leader.locator('.go-status.bad', { hasText: 'nekas nav saglabāts' }).waitFor(); assert.deepEqual(await records(leader), ready);
    await free(leader); await leader.locator('[data-go=issue]:enabled').click(); await leader.waitForURL(url => url.hash.startsWith('#issue/')); const start = await leader.locator('[data-go=copy]').getAttribute('data-link'), issue = new URL(leader.url()).hash.slice(7);
    if (await leader.evaluate(() => !!routeGoKit.play)) { assert.deepEqual(errors, []); console.log('go-storage: OK (dalībnieka daļa ir RoutePlay)'); return; }

    // Dalībnieks: pirms starta brīdina; atzīmes pilnā telefonā paliek lapā, arī aizejot uz sākumlapu, un pēc vietas atbrīvošanas saglabājas.
    const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); for (const url of ['https://script.google.com/**', '**/server/exec']) await phone.context().route(url, r => r.abort());
    const saved = () => phone.evaluate(() => { const k = Object.keys(localStorage).find(k => k.includes(':v1:run:')); return JSON.parse(localStorage.getItem(k)).run.visits.length; });
    const type = async code => { await phone.locator('[data-run=code]').click(); await phone.locator('.go-code-input').fill(code); await phone.getByRole('button', { name: 'Atzīmēt', exact: true }).click(); };
    await phone.goto(start); await phone.locator('[data-run=name]').fill('Testa Krātuve'); await phone.getByRole('button', { name: 'Tālāk' }).click(); await phone.getByText('Programma un distance ir telefonā').waitFor({ timeout: 60000 }); assert.equal(await phone.getByText('gandrīz nav vietas').count(), 0);
    await fill(phone, 9000); await phone.reload(); await phone.getByText('Telefonā gandrīz nav vietas').waitFor({ timeout: 60000 }); await look(phone, 'pirms-starta');
    await free(phone); await phone.locator('[data-run=start]').click(); await phone.locator('.go-next', { hasText: 'A' }).waitFor();
    await fill(phone); await type(secrets.pA.code); await phone.getByText('A ir atzīmēts').waitFor(); await phone.locator('[data-run=unsaved]').waitFor(); await look(phone, 'nav-saglabats'); assert.equal(await saved(), 1);
    await phone.locator('[data-run=save-again]').click(); await phone.getByText('Telefonā nepietiek vietas').waitFor(); await phone.locator('[data-run=unsaved]').waitFor();
    const hash = await phone.evaluate(() => location.hash); await phone.evaluate(() => { location.hash = '#'; }); await phone.getByRole('heading', { name: 'Šajā telefonā' }).waitFor(); await phone.evaluate(h => { location.hash = h; }, hash); await phone.locator('.go-next', { hasText: 'B' }).waitFor();
    await type(secrets.pB.code); await phone.getByText('B ir atzīmēts').waitFor();
    await free(phone); await phone.locator('[data-run=save-again]').click(); await phone.getByText('Saglabāts telefonā').waitFor(); assert.equal(await phone.locator('[data-run=unsaved]').count(), 0); assert.equal(await saved(), 3); await phone.reload(); await phone.locator('.go-next', { hasText: 'F' }).waitFor();
    // Arī finišs pilnā telefonā dod rezultāta kodu.
    await fill(phone); await type(secrets.pF.code); await phone.getByRole('heading', { name: 'Distance pabeigta' }).waitFor(); await phone.locator('[data-run=unsaved]').waitFor(); const result = await phone.locator('[data-run=copy]').getAttribute('data-link'); await look(phone, 'finiss');
    await free(phone); await phone.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await phone.getByText('Saglabāts telefonā').waitFor(); assert.equal(await saved(), 4);

    // RouteMaster: rezultātu pilnā krātuvē nesaglabā un nesauc par saņemtu; tas pats kods pēc tam izdodas.
    await leader.goto(site + '#inbox'); const give = async () => { await leader.locator('#intake [name=code]').fill(result); await leader.locator('#intake button').first().click(); }, count = () => leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-results:' + id) || '{"results":[]}').results.length, issue);
    await leader.locator('#intake [name=code]').waitFor(); await fill(leader); await give(); await leader.getByText('Darbu neizdevās saglabāt').first().waitFor(); await look(leader, 'sanemsana'); assert.equal(await count(), 0);
    await free(leader); await leader.getByRole('button', { name: 'Mēģināt vēlreiz' }).click(); await leader.getByText(/Testa Krātuve · 100%/).first().waitFor(); assert.equal(await count(), 1);
    await leader.goto(site + '#results'); await leader.locator('#go-results').getByText('Testa Krātuve').waitFor();

    // Automātiski: kamēr vadītājam nav vietas, rezultāts paliek serverī bez saņemšanas apstiprinājuma un pienāk, kad vieta ir.
    const second = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await second.goto(start); await second.locator('[data-run=name]').fill('Testa Serveris'); await second.getByRole('button', { name: 'Tālāk' }).click(); await second.locator('[data-run=start]:enabled').click({ timeout: 60000 });
    await leader.goto(site + '#inbox'); await leader.locator('#intake [name=code]').waitFor(); await fill(leader);
    for (const n of ['A', 'B', 'F']) { await second.locator('[data-run=code]').click(); await second.locator('.go-code-input').fill(secrets['p' + n].code); await second.getByRole('button', { name: 'Atzīmēt', exact: true }).click(); await second.locator('dialog').waitFor({ state: 'hidden' }).catch(() => {}); await second.getByText(n === 'F' ? 'Distance pabeigta' : n + ' ir atzīmēts').first().waitFor(); }
    await second.getByText('Rezultāts nosūtīts').waitFor(); await leader.reload(); await leader.waitForTimeout(6000); assert.equal(await count(), 1); assert.equal(server.sent('inbox.ack').length, 0, 'nesaglabātu darbu neapstiprina');
    const two = () => leader.waitForFunction(id => JSON.parse(localStorage.getItem('route-suite:v1:go-results:' + id))?.results.length === 2, issue, { timeout: 60000 }), crash = require('./receive-crash.cjs');
    await free(leader); const disk = await crash.before(leader); await leader.reload(); await two(); for (let i = 0; i < 50 && !server.sent('inbox.ack').length; i++) await leader.waitForTimeout(200); assert.equal(server.sent('inbox.ack').length, 1);
    // Pārlūks avarē tūlīt pēc apstiprinājuma: serverī darba vairs nav, krātuves pēdējie ieraksti pazuduši. Darbs atgriežas vienreiz; izdzēsts neatgriežas.
    await crash.after(leader, site, disk); await leader.goto(site + '#overview'); await two(); await leader.reload(); await leader.waitForTimeout(6000); assert.equal(await count(), 2, 'dublikāta nav');
    await leader.evaluate(id => { const key = 'route-suite:v1:go-results:' + id, v = JSON.parse(localStorage.getItem(key)); v.results.pop(); localStorage.setItem(key, JSON.stringify(v)); }, issue); await leader.reload(); await leader.waitForTimeout(6000); assert.equal(await count(), 1, 'apzināti izdzēsts neatgriežas');
    assert.deepEqual(errors, []);
    console.log('go-storage: OK');
};
if (require.main === module) run(module.exports);
