'use strict';
// RouteGo un CADET.LV standarts V1.2, S13 un S14 (docs/ROUTEGO-STATUS.md, 14): dalībniekam un izvietotājam nevajag ne kontu, ne licenci, arī pēc
// vadītāja licences beigām; vadītājs pēc beigām saņem un vērtē jau izdoto, bet jaunu neveido. Kopīgā būve ar ROUTE_LICENCES=enforce un īsto dzinēju.
// Būvē bez licencēm pārbauda tikai vadītāja paziņojumus, kad serveris atsaka. Licenču serveris ir imitēts, dati ir izdomāti.
const assert = require('node:assert/strict'), path = require('node:path');
const { createServer } = require('./remote-server.cjs'), shots = process.env.GO_SHOTS;
module.exports = async ({ browser, site }) => {
    const errors = [], outside = [], server = createServer(); let permit = false;
    const json = { contentType: 'application/json', headers: { 'access-control-allow-origin': '*' } };
    const open = async (options = {}, learner = false) => {
        const context = await browser.newContext(options); context.setDefaultTimeout(+process.env.GO_WAIT || 15000);
        // Darba serveris testa vidē jaunu iesūtni un jaunu uzdevuma kodu dod tikai ar atļauju (Code.gs V13); pārējo nejautā.
        await context.route(/script\.google\.com\/|\/server\/exec$/, route => {
            const req = route.request(); if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { ...json.headers, 'access-control-allow-headers': '*' } });
            const body = req.method() === 'POST' ? JSON.parse(req.postData() || '{}') : null, made = body && (body.action === 'inbox.create' || body.action === 'put' && /task=/.test(body.text));
            return route.fulfill({ ...json, body: JSON.stringify(!body ? { ok: true, version: 12 } : made && body.ticket !== 'atlauja' ? { ok: false, error: 'no-licence' } : server.call(body)) });
        });
        await context.route(/\/licences\/v1\//, route => { const at = route.request().url().split('/v1/')[1]; if (learner) outside.push(at); return at === 'ticket' && permit ? route.fulfill({ ...json, body: JSON.stringify({ ticket: 'atlauja', ends: Math.floor(Date.now() / 1000) + 86400 }) }) : route.fulfill({ ...json, status: 503, body: '{"error":"not-ready"}' }); });
        if (learner) context.on('request', r => { if (/accounts\.google|googleapis|gstatic/.test(r.url())) outside.push(r.url()); });
        const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message)); return page;
    };
    const look = async (page, name) => { assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ': horizontāla pārplūde'); if (shots) await page.screenshot({ path: path.join(shots, 'licence-' + name + '.png'), fullPage: true }); };
    const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

    const leader = await open({ viewport: { width: 1280, height: 900 } });
    await leader.goto(site); const licences = await leader.evaluate(() => typeof routeLicence !== 'undefined');
    let licence = async () => { };
    if (licences) { const { maker, sec, DAY, KEY } = require('./licence-seed.cjs'), own = await maker(); licence = async state => { await leader.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, await own.entry(own.claims(state, state === 'ended' ? sec() - DAY : sec() + 9 * DAY))]); }; await licence('licence'); }
    await leader.goto(site + 'routemap/');
    await leader.evaluate(() => {
        const store = routeMapStore.create({ storage: localStorage }), p = routeMapModel.blankProject({ id: 'map-l', name: 'Licences karte', now: new Date().toISOString(), source: { kind: 'online', layerId: 'osm', georef: 'georeferenced', rights: { display: 'unknown', print: 'unknown', export: 'unknown', attribution: '© OpenStreetMap contributors' } } });
        p.points = ['S', 'A', 'F'].map((name, i) => ({ id: 'p' + name, name, role: i ? 'control' : 'start', symbol: i ? 'circle' : 'triangle', legend: 'Vieta ' + name, code: '', notes: '', pos: { space: 'wgs84', lat: 56.95 + i * .001, lng: 24.1 } }));
        p.routes = [{ id: 'rt', name: 'Taisne', pointIds: ['pS', 'pA', 'pF'] }]; localStorage.setItem('route-suite:v1:map:map-l', JSON.stringify(routeMapModel.validateProject(p) || p)); store.get('map-l');
    });
    await leader.goto(site + 'routego/#new'); await leader.locator('[data-route=rt]').click(); await leader.getByRole('button', { name: 'Izveidot', exact: true }).click(); await leader.locator('.go-stop').nth(2).waitFor();
    const id = new URL(leader.url()).hash.slice(1), secrets = await leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-course:' + id)).secrets, id), sign = k => site + 'routego/run/#kp=' + id + '.' + secrets[k].token;
    const issue = async () => { await leader.goto(site + 'routego/#' + id + '/issue'); await leader.locator('[data-go=issue]').click(); await leader.waitForURL(/#issue\//); await leader.locator('[data-go=copy]').waitFor(); return new URL(leader.url()).hash.split('/')[1]; };

    // Atļaujas nav (licenču serveris neatbild): distanci izdod, QR un saite strādā, un vadītājs redz, kas nebūs.
    await issue(); await leader.locator('[data-go=no-inbox]').waitFor(); await leader.getByRole('button', { name: 'Izveidot īso starta kodu' }).click();
    await leader.getByText('Īso kodu izveido tikai ar derīgu licenci').waitFor(); assert.ok(!/no-licence/.test(await leader.locator('body').innerText())); await look(leader, 'bez-atlaujas');
    if (!licences) { assert.deepEqual(errors, []); console.log('go-licence: servera atteikums OK; S13 un S14 NAV PĀRBAUDĪTI, jo šajā būvē licenču nav'); return; }

    // Ar licenci: iesūtne, īsais kods.
    permit = true; const first = await issue(); assert.equal(await leader.locator('[data-go=no-inbox]').count(), 0);
    await leader.getByRole('button', { name: 'Izveidot īso starta kodu' }).click(); const code = (await leader.locator('p.go-code').innerText()).trim();
    const start = await leader.locator('[data-go=copy]').getAttribute('data-link'), placer = await leader.locator('[data-go=placer]').getAttribute('data-link');
    for (const link of [start, placer, sign('pA')]) assert.ok(!/ticket|atlauja|licen|@/.test(decodeURIComponent(link)), 'saitē nav licences vai konta datu');

    // Viens sāk pirms licences beigām, otrs, izvietotājs un īsais kods pēc tām.
    const plain = page => page.evaluate(() => [typeof routeLicence, typeof google, Object.keys(localStorage).filter(k => /license|drive/.test(k)).length].join());
    const begin = async (name, url = start) => { const page = await open(phone, true); await page.goto(url); await page.locator('[data-run=name]').fill(name); await page.getByRole('button', { name: 'Tālāk' }).click(); await page.locator('[data-run=start]').click({ timeout: 60000 }); await page.locator('.go-next', { hasText: 'A' }).waitFor(); return page; };
    const finish = async page => { await page.goto(sign('pA')); await page.getByText('A ir atzīmēts').waitFor(); await page.goto(sign('pF')); await page.getByRole('heading', { name: 'Distance pabeigta' }).waitFor(); };
    const early = await begin('Agrais Testa');
    permit = false; await licence('ended');
    const late = await begin('Vēlais Testa', site + 'routego/run/#code=' + code), staff = await open(phone, true);
    await staff.goto(placer); await staff.goto(sign('pA')); await staff.getByText('kods pārbaudīts').waitFor();
    for (const page of [early, late]) { await finish(page); await page.getByText('Rezultāts nosūtīts').waitFor(); await look(page, 'dalibnieks'); }
    for (const page of [early, late, staff]) assert.equal(await plain(page), 'undefined,undefined,0'); assert.deepEqual(outside, [], 'dalībnieks nejautā ne Google, ne licenču serverim');
    console.log('Dalībnieks un izvietotājs bez konta un licences, arī pēc vadītāja licences beigām: ok');

    // Vadītājs pēc beigām: saņem, atver, apstiprina, drukā zīmes un dod izdoto saiti; jaunu neizveido, nekopē un neizdod.
    await leader.goto(site + '#inbox'); await leader.waitForFunction(id => JSON.parse(localStorage.getItem('route-suite:v1:go-results:' + id) || '{"results":[]}').results.length === 2, first, { timeout: 60000 });
    await leader.goto(site + 'routego/#issue/' + first); await leader.locator('[data-go=copy]').waitFor(); assert.equal(await leader.locator('[data-go=copy]').getAttribute('data-link'), start); await leader.getByText('Vēlais Testa').first().waitFor();
    await leader.getByRole('button', { name: 'Izveidot īso starta kodu' }).click(); await leader.getByText('Īso kodu izveido tikai ar derīgu licenci').waitFor(); await look(leader, 'pec-beigam');
    await leader.goto(site + 'routego/#' + id + '/signs'); await leader.locator('.go-sign').nth(2).waitFor();
    const keep = () => leader.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /:go-(course|issue):/.test(k)).sort())), before = await keep(), asks = async () => { await leader.locator('dialog.route-licence').waitFor(); await leader.locator('dialog.route-licence [data-close]').click(); await leader.locator('dialog.route-licence').waitFor({ state: 'detached' }); };
    await leader.goto(site + 'routego/#' + id + '/issue'); await leader.locator('[data-go=issue]').click(); await asks();
    await leader.goto(site + 'routego/#'); await leader.getByRole('button', { name: 'Kopēt' }).first().click(); await asks();
    await leader.goto(site + 'routego/#new'); await leader.locator('[data-route=rt]').click(); await asks(); assert.equal(await keep(), before);
    console.log('Vadītājs pēc licences beigām: saņem un atver izdoto, jaunu neveido: ok');
    assert.deepEqual(errors, []); console.log('go-licence: OK');
};
if (require.main === module) require('./remote-server.cjs').runAlone(module.exports);
