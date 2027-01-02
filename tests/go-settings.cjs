'use strict';
// RouteGo iestatījumi pārlūkā: visu var mainīt un saglabāt, nederīgu skaitli izlabo ar paziņojumu, sagatave un citas distances noteikumi,
// izdota versija nemainās, dalībnieka telefons ievēro noteikumus. Būve ar ROUTE_MAP=1 un īsto dzinēju. Izdomāti dati.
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
        if (shots) { await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(shots, 'set-' + name + '.png'), fullPage: true }); }
    };
    const leader = await open({ viewport: { width: 1280, height: 800 } });
    await leader.goto(site + 'routemap/');
    await leader.evaluate(() => {
        const p = routeMapModel.blankProject({ id: 'map-set', name: 'Karte', source: { kind: 'online', layerId: 'osm', georef: 'georeferenced', rights: { display: 'unknown', print: 'unknown', export: 'unknown', attribution: 'Tests' } }, now: new Date().toISOString() });
        p.points = [['S', 56.95, 24.1], ['31', 56.951, 24.101], ['32', 56.952, 24.103], ['F', 56.9505, 24.104]].map(([name, lat, lng], i) => ({ id: 'p' + name, name, role: i ? 'control' : 'start', symbol: 'circle', legend: 'Vieta ' + name, code: '', notes: '', pos: { space: 'wgs84', lat, lng } }));
        p.routes = [{ id: 'rt', name: 'Aplis', pointIds: ['pS', 'p31', 'p32', 'pF'] }];
        routeMapStore.create({ storage: localStorage }); localStorage.setItem('route-suite:v1:map:map-set', JSON.stringify(p));
    });
    const make = async name => {
        await leader.goto(site + 'routego/#new'); await leader.reload(); await leader.locator('[data-route=rt]').click();
        await leader.getByRole('dialog').getByRole('textbox').fill(name); await leader.getByRole('dialog').getByRole('button', { name: 'Izveidot' }).click(); await leader.locator('.go-stop').nth(3).waitFor();
        return new URL(leader.url()).hash.slice(1);
    };
    const set = (rule, value) => leader.locator(`[data-rule=${rule}]`).evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, String(value));
    const save = async () => { await leader.locator('[data-go=save]').click(); await leader.locator('.go-save').waitFor({ state: 'hidden' }); };
    const rules = id => leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-course:' + id)).rules, id);

    const id = await make('Pilnā');
    assert.equal(await leader.locator('[data-rule=accuracyM]').count(), 0, 'GPS lauki tikai tad, kad tos lieto');
    await set('wrongOrder', 'penalty'); await leader.locator('[data-stop=s2] summary').click(); await leader.locator('[data-stop-check=p31]').selectOption('gps');
    assert.deepEqual([await leader.locator('[data-rule=radiusM]').inputValue(), await leader.locator('[data-rule=accuracyM]').inputValue()], ['30', '15']);
    // Nederīgs skaitlis netiek pieņemts klusi.
    await set('radiusM', 2); await leader.getByText('Derīgs ir vesels skaitlis no 5 līdz 500. Iestatīts 5.').waitFor(); await set('radiusM', ''); assert.equal(await leader.locator('[data-rule=radiusM]').inputValue(), '5');
    const wanted = { radiusM: 40, accuracyM: 20, durationMin: 50, limitMin: 60, penalty: 2, penaltyEach: 5, graceMin: 3, missPenalty: 4, orderPenalty: 3, dqMin: 90, dqMissing: 2, attempts: 1, showResult: 'none', rank: 'controls', finishBy: 'button' };
    for (const [key, value] of Object.entries(wanted)) await set(key, value);
    await leader.locator('[data-rule=codeOk]').uncheck(); await leader.locator('[data-rule=earlyFinish]').uncheck(); await leader.locator('[data-rule=showClock]').uncheck();
    await leader.locator('[data-stop-radius=p31]').fill('60'); await leader.locator('[data-stop-radius=p31]').press('Tab');
    await leader.getByLabel('Punkti par 31').fill('10'); await leader.getByLabel('Punkti par 31').press('Tab');
    await set('openTo', '2020-01-01T10:00'); await leader.getByText('Starta beigām jābūt pēc starta sākuma').waitFor(); await set('openTo', '');
    await look(leader, 'visi'); await save(); await leader.reload(); await leader.locator('[data-rule=penalty]').waitFor();
    const kept = await rules(id); for (const [key, value] of Object.entries({ ...wanted, wrongOrder: 'penalty', codeOk: false, earlyFinish: false, showClock: false, openTo: 0 })) assert.equal(kept[key], value, key);

    // Sagatave un citas distances noteikumi.
    await leader.locator('[data-go=preset-save]').click(); await leader.getByRole('dialog').getByRole('textbox').fill('Mežs'); await leader.getByRole('dialog').getByRole('button', { name: 'Saglabāt' }).click(); await leader.getByText('Sagatave saglabāta').waitFor();
    const second = await make('Otrā'); assert.equal((await rules(second)).penalty, 1);
    await leader.locator('[data-go=preset]').selectOption({ label: 'Sagatave: Mežs' }); await leader.locator('[data-go=preset-take]').click(); await leader.getByText('Iestatījumi paņemti').waitFor(); await save(); assert.deepEqual(await rules(second), kept);
    await leader.locator('[data-go=preset]').selectOption({ label: 'Sākuma vērtības' }); await leader.locator('[data-go=preset-take]').click(); await save(); assert.equal((await rules(second)).penalty, 1);
    await leader.locator('[data-go=preset]').selectOption({ label: 'Distance: Pilnā' }); await leader.locator('[data-go=preset-take]').click(); await save(); assert.deepEqual(await rules(second), kept);

    // Izdod; pēc tam distanci maina, bet izdotā versija paliek.
    await leader.goto(site + 'routego/#' + id + '/issue'); await leader.locator('[data-go=issue]').click(); await leader.locator('[data-go=copy]').waitFor();
    const link = await leader.locator('[data-go=copy]').getAttribute('data-link'), secrets = await leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-course:' + id)).secrets, id);
    await leader.goto(site + 'routego/#' + id); await leader.locator('[data-rule=penalty]').waitFor(); await set('penalty', 9); await save();
    assert.deepEqual(await leader.evaluate(() => { const x = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.includes(':go-issue:')))); return [x.course.rules.penalty, x.task.r.penalty]; }), [2, 2]);

    const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ['geolocation'], geolocation: { latitude: 56.95, longitude: 24.1, accuracy: 5 } });
    await phone.goto(link); await phone.getByText('Kavējuma sods punktos: 2 par katrām 5 min, pirmās 3 min bez soda.').waitFor(); await phone.getByText('Mēģinājumi: 1.').waitFor(); await look(phone, 'noteikumi');
    await phone.locator('[data-run=name]').fill('Testa Skrējējs'); await phone.getByRole('button', { name: 'Tālāk' }).click(); await phone.locator('[data-run=start]:enabled').click(); await phone.getByText('Starts atzīmēts').waitFor();
    assert.equal(await phone.locator('[data-run=code]').count(), 0); assert.equal(await phone.locator('.go-clock').isVisible(), false);
    const sign = point => phone.goto(link.split('#')[0] + '#kp=' + id + '.' + secrets[point].token);
    await sign('p32'); await phone.getByText('32 ir atzīmēts. Secība nav pareiza').waitFor(); assert.equal(await phone.locator('[data-run=finish]').count(), 0);
    await sign('pF'); await phone.getByText('Finišēt varēs, kad būs apmeklēti visi vajadzīgie punkti. Trūkst 31.').waitFor(); await look(phone, 'trase');
    // 50 m no KP: distances rādiuss ir 40 m, šim KP 60 m.
    await phone.context().setGeolocation({ latitude: 56.95145, longitude: 24.101, accuracy: 18 }); await phone.locator('[data-run=gps]').click(); await phone.getByText('31 ir atzīmēts').waitFor();
    await phone.locator('[data-run=finish]').click(); await phone.getByRole('dialog').getByRole('button', { name: 'Beigt' }).click(); await phone.getByRole('heading', { name: 'Distance pabeigta' }).waitFor();
    assert.deepEqual([await phone.locator('.go-clock').count(), await phone.locator('.go-progress').count(), await phone.locator('[data-run=again]').count()], [0, 0, 0]);
    const result = await phone.locator('[data-run=copy]').getAttribute('data-link');
    await leader.goto(site + '#inbox'); await leader.locator('#intake [name=code]').fill(result); await leader.locator('#intake button').click(); await leader.getByText(/Testa Skrējējs · 73%/).first().waitFor();
    await leader.goto(site + '#results'); await leader.locator('#go-results .row-link').click(); await leader.getByText('Punkti: 11 − 3 par secību = 8 / 11').waitFor(); await look(leader, 'rezultats');

    // Šifrētā kopija ar distancēm, izdoto versiju, rezultātu un sagatavi citā ierīcē.
    await leader.goto(site + '#data'); const form = page => page.locator('#archive'), go = page => page.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith('route-suite:v1:go-')).sort());
    await form(leader).locator('[name=password]').fill('izdomata-parole'); const [file] = await Promise.all([leader.waitForEvent('download'), form(leader).locator('button[value=save]').click()]);
    const other = await open({ viewport: { width: 1280, height: 800 } }); await other.goto(site + '#data'); await form(other).locator('[name=password]').fill('izdomata-parole'); await form(other).locator('[name=archiveFile]').setInputFiles(await file.path()); await form(other).locator('button[value=restore]').click(); await other.waitForURL(/#overview$/); await other.getByRole('heading', { name: 'Darba pārskats' }).waitFor(); await other.goto(site + '?atjaunots#overview'); await other.getByRole('heading', { name: 'Darba pārskats' }).waitFor();
    const before = await go(leader); assert.deepEqual(before.map(([k]) => k.split(':')[2]), ['go-course', 'go-course', 'go-issue', 'go-preset', 'go-results']); assert.deepEqual(await go(other), before);
    assert.deepEqual(errors, []);
    console.log('go-settings: OK');
};
if (require.main === module) run(module.exports);
