'use strict';
// RouteGo no kartes līdz apstiprinātam rezultātam (docs/ROUTEGO-STATUS.md): Studio → distance → zīmes → izdošana grupai → izvietotājs →
// dalībnieks bez interneta → QR nodošana un nosūtīšana → RouteMaster. Būve ar ROUTE_MAP=1 un īsto dzinēju, serveris ir tests/remote-server.cjs. Izdomāti dati.
const assert = require('node:assert/strict'), path = require('node:path');
const { run } = require('./map-flow.cjs'), { createServer } = require('./remote-server.cjs');
const shots = process.env.GO_SHOTS;
module.exports = async options => {
    const pages = [];
    try { await flow(options, pages); } catch (error) { console.error('Lapas kļūdas:', pages.errors); for (const page of pages) console.error(page.url().slice(0, 160), (await page.locator('#main').innerText().catch(() => '')).slice(0, 700)); throw error; }
};
// Pieprasījumus skaita pārlūkā, lai tas pats tests derētu arī izvietotajā vidē (test-env/run-test.cjs).
async function flow({ browser, site }, pages) {
    const calls = [], sent = action => calls.filter(x => x === action);
    const errors = pages.errors = [], server = createServer();
    const open = async options => {
        const context = await browser.newContext(options);
        await server.mock(context); context.on('request', r => { if (r.method() === 'POST' && /script\.google|\/server\/exec$/.test(r.url())) calls.push(/"action":"([\w.]+)"/.exec(r.postData() || '')?.[1]); }); context.setDefaultTimeout(+process.env.GO_WAIT || 15000);
        const page = await context.newPage(); pages.push(page); page.on('pageerror', e => { errors.push(e.message); if (process.env.GO_WAIT) console.error(e.stack.slice(0, 400)); }); page.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
        return page;
    };
    const look = async (page, name) => {
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ': horizontāla pārplūde');
        if (shots) await page.evaluate(() => scrollTo(0, 0)), await page.screenshot({ path: path.join(shots, 'go-' + name + '.png'), fullPage: true });
    };
    const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: shots ? 2 : 1 };
    const leader = await open({ viewport: { width: 1366, height: 768 }, colorScheme: 'light' });
    // Vadītājs: aktivitāte, grupa un karte ar maršrutu.
    await leader.goto(site + '#activities');
    await leader.locator('#activity [name=name]').fill('Orientēšanās nodarbība'); await leader.locator('#activity button[type=submit]').click(); await leader.waitForURL(/#activities\//);
    await leader.locator('#assign [name=newGroup]').fill('1. vads'); await leader.locator('#assign button[type=submit]').click(); await leader.locator('#give-card').waitFor();
    const context = await leader.evaluate(() => { const f = document.getElementById('give-card'); return { activity: f.dataset.activity, group: f.dataset.group }; }), from = new URLSearchParams(context);
    await leader.goto(site + 'routemap/?' + from + '&new=1');
    await leader.getByRole('dialog').getByLabel('Nosaukums').fill('Meža karte'); await leader.getByRole('button', { name: 'Izveidot', exact: true }).click(); await leader.locator('.map-canvas').waitFor();
    await leader.evaluate(() => {
        const store = routeMapStore.create({ storage: localStorage }), p = store.get(location.hash.slice(1).split('/')[0]);
        p.points = [['S', 56.95, 24.1, 'start'], ['31', 56.951, 24.101, 'control'], ['32', 56.952, 24.103, 'control'], ['F', 56.9505, 24.104, 'finish'], ['77', 56.953, 24.106, 'control']].map(([name, lat, lng, role]) => ({ id: 'p' + name, name, role, symbol: role === 'start' ? 'triangle' : role === 'finish' ? 'double' : 'circle', legend: 'Vieta ' + name, code: 'MARK' + name, notes: 'Piezīme ' + name, pos: { space: 'wgs84', lat, lng } }));
        p.routes = [{ ...(p.routes[0] || { id: 'rt-1' }), name: 'Meža aplis', pointIds: ['pS', 'p31', 'p32', 'pF'] }];
        store.save(p);
    });
    await leader.reload();

    // 1. virziens: Studio → «Izmantot RouteGo».
    await leader.locator('.map-tabs').getByRole('link', { name: 'Izmantot RouteGo' }).click();
    await leader.waitForURL(/routego\/.*#new\//);
    await leader.getByRole('button', { name: 'Izveidot distanci' }).click();
    assert.equal(await leader.getByRole('dialog').getByRole('textbox').inputValue(), 'Meža aplis');
    await leader.getByRole('button', { name: 'Izveidot', exact: true }).click();
    await leader.locator('.go-stop').nth(3).waitFor(); await leader.locator('.go-map .leaflet-container, .go-map.leaflet-container, .go-map *').first().waitFor();
    const courseId = new URL(leader.url()).hash.slice(1);
    await leader.getByLabel('Apraksts dalībniekam').fill('Uzmanies no purva malas.');
    await leader.getByLabel('Paredzētais laiks, min').fill('30'); await leader.getByLabel('Paredzētais laiks, min').press('Tab');
    await look(leader, 'vaditajs-distance');
    await leader.locator('[data-go=save]').click(); await leader.locator('.go-save').waitFor({ state: 'hidden' });
    // 3. virziens: distance → Studio → tā pati distance.
    await leader.locator('[data-go=studio]').click(); await leader.locator('.map-canvas').waitFor();
    await leader.locator('.map-return').click(); await leader.waitForURL(url => url.pathname.includes('routego') && url.hash === '#' + courseId); await leader.locator('.go-stop').first().waitFor();

    await leader.locator('.go-tabs').getByRole('link', { name: 'KP zīmes' }).click(); await leader.locator('.go-sign').nth(3).waitFor();
    await look(leader, 'vaditajs-zimes');
    if (shots) { await leader.emulateMedia({ media: 'print' }); await leader.pdf({ path: path.join(shots, 'go-zimes.pdf'), format: 'A4' }); await leader.emulateMedia({ media: 'screen' }); }
    await leader.locator('.go-tabs').getByRole('link', { name: 'Izdošana' }).click();
    assert.equal(await leader.locator('[data-go=context]').inputValue(), context.activity + '/' + context.group);
    await look(leader, 'vaditajs-izdosana');
    await leader.locator('[data-go=issue]').click(); await leader.waitForURL(/#issue\//); await leader.locator('[data-go=copy]').waitFor();
    await look(leader, 'vaditajs-izdota');
    const issueId = new URL(leader.url()).hash.split('/')[1], start = await leader.locator('[data-go=copy]').getAttribute('data-link'), placer = await leader.locator('[data-go=placer]').getAttribute('data-link');
    assert.ok(start.length < 1800, 'mazas distances starts ietilpst vienā QR: ' + start.length);
    const secrets = await leader.evaluate(id => { const c = JSON.parse(localStorage.getItem('route-suite:v1:go-course:' + id)); return { base: new URL('run/', location.href).href.split(/[?#]/)[0], ...c.secrets }; }, courseId);
    const sign = id => secrets.base + '#kp=' + courseId + '.' + secrets[id].token;

    // Izvietotājs.
    const staff = await open(phone);
    await staff.goto(placer); await staff.locator('.go-place').nth(3).waitFor();
    assert.match(await staff.locator('.go-place').nth(1).innerText(), /MARK31[\s\S]*Piezīme 31/);
    await staff.locator('.go-place').first().getByRole('button', { name: 'Atzīmēt kā izvietotu' }).click();
    await staff.goto(sign('p31')); await staff.getByText('kods pārbaudīts').waitFor();
    await staff.locator('.go-place').nth(1).getByRole('button', { name: 'Vieta kartē' }).click(); await staff.locator('.go-map .leaflet-marker-icon, .go-map svg').first().waitFor();
    await look(staff, 'izvietotajs');
    // Pēc sacensībām to pašu sarakstu lieto zīmju savākšanai.
    await staff.locator('[data-place=got]').first().click(); await staff.getByText('savāktas 1').waitFor();
    await staff.locator('[data-run=placed]').click(); await staff.waitForFunction(() => document.querySelector('[data-run=placed]').dataset.link);
    const placed = await staff.locator('[data-run=placed]').getAttribute('data-link');

    // Dalībnieks: sagatavojas ar internetu, distanci veic bez tā.
    const runner = await open({ ...phone, colorScheme: 'dark' });
    await runner.goto(start); await runner.locator('[data-run=name]').fill('Testa Dalībnieks'); await look(runner, 'dalibnieks-noteikumi');
    const kept = await runner.evaluate(() => JSON.stringify(localStorage));
    assert.ok(!/MARK|Piezīme|encPriv|map-/.test(kept) && !Object.values(secrets).some(s => s.token && (kept.includes(s.token) || kept.includes(s.code))));
    assert.equal(await runner.evaluate(() => typeof routeGoStore + typeof routeMapStore + typeof routeInbox), 'undefinedundefinedundefined');
    await runner.getByRole('button', { name: 'Tālāk' }).click();
    await runner.getByText('Atzīmēties varēs arī bez interneta').waitFor({ timeout: 60000 });
    await look(runner, 'dalibnieks-gatavs');
    await runner.context().setOffline(true);
    await runner.goto(sign('p31')); await runner.getByText('vēl nav sākta').waitFor();
    await runner.locator('[data-run=start]').click(); await runner.locator('.go-next', { hasText: '31' }).waitFor();
    // Kods pa kameras lietotni atver lapu no jauna; atzīme un laiks paliek.
    await runner.goto(sign('p32')); await runner.getByText('Šis nav nākamais punkts').waitFor();
    const scan = async value => { await runner.evaluate(v => { routeGoKit.startScanner = async (box, onCode) => { onCode(v); return () => {}; }; }, value); await runner.locator('[data-run=scan]').click(); };
    await scan(sign('p31')); await runner.getByText('31 ir atzīmēts').waitFor(); await look(runner, 'dalibnieks-trase');
    await scan(sign('p31')); await runner.getByText('Otrreiz to nepieskaita').waitFor();
    await runner.reload(); await runner.locator('.go-next', { hasText: '32' }).waitFor();
    await scan(sign('pF')); await runner.getByRole('button', { name: 'Turpināt distanci' }).click();
    await runner.locator('[data-run=code]').click(); await runner.locator('.go-code-input').fill(secrets.p32.code.toLowerCase()); await runner.getByRole('button', { name: 'Atzīmēt', exact: true }).click(); await runner.getByText('32 ir atzīmēts').waitFor();
    await scan(sign('pF')); await runner.getByRole('heading', { name: 'Distance pabeigta' }).waitFor(); await runner.getByText('Rezultāts vēl nav nosūtīts').waitFor();
    await look(runner, 'dalibnieks-finiss');
    const result = await runner.locator('[data-run=copy]').getAttribute('data-link');
    assert.equal(sent('inbox.put').length, 0);
    await runner.context().setOffline(false); await runner.getByText('Rezultāts nosūtīts').waitFor();
    await runner.reload(); await runner.waitForTimeout(500);
    assert.equal(sent('inbox.put').length, 1, 'atkārtota atvēršana nesūta vēlreiz');

    // RouteMaster: izvietotāja ziņa un rezultāts ar kodu, tad tas pats no servera; dublikāta nav.
    await leader.goto(site + '#inbox');
    const give = async text => { await leader.locator('#intake [name=code]').fill(text); await leader.locator('#intake button').click(); };
    await give(placed); await leader.getByText('KP zīmes izvietotas').first().waitFor(); assert.equal(await leader.evaluate(id => Object.values(JSON.parse(localStorage.getItem('route-suite:v1:go-results:' + id)).placed).filter(p => p.got).length, issueId), 1, 'savāktā zīme nonāk pie vadītāja');
    await give(result); await leader.getByText(/Testa Dalībnieks · 100%/).first().waitFor(); await look(leader, 'master-sanemts');
    const count = () => leader.evaluate(id => { const x = JSON.parse(localStorage.getItem('route-suite:v1:go-results:' + id)); return [x.results.length, x.results[0].other.length, Object.keys(x.placed).length]; }, issueId);
    assert.deepEqual(await count(), [1, 0, 2]);
    await assert.doesNotReject(leader.waitForFunction(() => true)); for (let i = 0; i < 80 && !sent('inbox.ack').length; i++) await leader.waitForTimeout(500);
    assert.equal(sent('inbox.ack').length, 1); assert.deepEqual(await count(), [1, 0, 2]);
    await runner.getByRole('button', { name: 'Pārbaudīt' }).click(); await runner.getByText('Vadītājs rezultātu ir saņēmis').waitFor();

    assert.ok(!await leader.evaluate(() => JSON.stringify(localStorage.getItem('route-suite:v1:notices'))).then(x => /bez derīga servera/.test(x)), 'RouteGo rezultāts nav drošības brīdinājums');
    await leader.goto(site + '#results'); await leader.locator('#go-results [data-go-approve]').waitFor(); await look(leader, 'master-rezultati');
    await leader.locator('#go-results [data-go-approve]').click(); await leader.locator('#go-results').getByText('Apstiprināts').waitFor();
    await leader.goto(site + '#activities/' + context.activity + '/' + context.group); await leader.locator('.go-group [data-go-result]').waitFor(); await look(leader, 'master-grupa');
    await leader.locator('.go-group [data-go-result] .button').click(); await leader.locator('#detail').waitFor(); await look(leader, 'vaditajs-rezultats');
    assert.match(await leader.locator('#detail').innerText(), /Rakstīts kods/);
    assert.match(await leader.locator('#main').innerText(), /Izvietots: 2 \/ 4/);

    // GPS: tuvums tikai piedāvā; vājš signāls un liegta piekļuve nebloķē rakstīto kodu.
    await leader.goto(site + 'routego/?' + from + '#' + courseId); await leader.locator('[data-rule=check]').selectOption('gps'); await leader.locator('[data-rule=map]').selectOption('digital');
    await look(leader, 'vaditajs-gps'); await leader.locator('[data-go=save]').click(); await leader.locator('.go-save').waitFor({ state: 'hidden' });
    await leader.locator('.go-tabs').getByRole('link', { name: 'Izdošana' }).click(); await leader.locator('[data-go=issue]').click(); await leader.waitForURL(url => /#issue\//.test(url.hash) && !url.hash.includes(issueId)); await leader.locator('[data-go=copy]').waitFor();
    const second = await leader.locator('[data-go=copy]').getAttribute('data-link');
    const gps = await open({ ...phone, permissions: ['geolocation'], geolocation: { latitude: 56.95, longitude: 24.1, accuracy: 6 } }), at = (latitude, longitude, accuracy = 6) => gps.context().setGeolocation({ latitude, longitude, accuracy });
    await gps.goto(second); await gps.locator('[data-run=name]').fill('GPS Dalībnieks'); await gps.getByRole('button', { name: 'Tālāk' }).click();
    await gps.getByText('Karte nāk no interneta').waitFor({ timeout: 60000 }); await gps.locator('[data-run=start]').click(); await gps.getByText(/Līdz punktam 31: 1\d\d m/).waitFor();
    await at(56.951, 24.1011, 90); await gps.getByText('GPS signāls ir vājš').waitFor(); assert.equal(await gps.locator('[data-run=gps]').count(), 0);
    await at(56.951, 24.1011); await gps.locator('[data-run=gps]').waitFor(); assert.equal(await gps.locator('.go-progress .done').count(), 1, 'tuvums pats neko neieskaita');
    await gps.getByRole('button', { name: 'Atvērt karti' }).click(); await gps.locator('.go-map .leaflet-marker-icon, .go-map svg').first().waitFor(); await look(gps, 'dalibnieks-gps');
    await gps.locator('[data-run=gps]').click(); await gps.getByText('31 ir atzīmēts').waitFor();
    await gps.locator('[data-run=code]').click(); await gps.locator('.go-code-input').fill(secrets.p32.code); await gps.getByRole('button', { name: 'Atzīmēt', exact: true }).click(); await gps.getByText('32 ir atzīmēts').waitFor();
    await gps.getByRole('button', { name: 'Beigt agrāk' }).click(); await gps.getByRole('dialog').getByRole('button', { name: 'Beigt agrāk' }).click(); await gps.getByRole('heading', { name: 'Distance beigta agrāk' }).waitFor();
    const early = await gps.locator('[data-run=copy]').getAttribute('data-link');
    await leader.goto(site + '#inbox'); await give(early); await leader.getByText(/GPS Dalībnieks/).first().waitFor();
    await leader.goto(site + '#results'); await leader.locator('#go-results').getByText('Izstājās').waitFor();
    // Pirmās izdotās versijas rezultāts pēc distances maiņas ir tas pats.
    assert.match(await leader.locator(`[data-go-issue="${issueId}"]`).innerText(), /Testa Dalībnieks[\s\S]*Apstiprināts/);
    // Automātiska GPS atzīme, ja vadītājs to atļāvis. Telefons, kas stāv uz vietas, vietu te nosūta tikai vienreiz: pārējos mērījumus lapa palūdz pati.
    await leader.goto(site + 'routego/?' + from + '#' + courseId); assert.equal(await leader.locator('[data-rule=autoGps]').isChecked(), false, 'noklusējums ir poga'); await leader.locator('[data-rule=autoGps]').check(); await leader.locator('[data-go=save]').click(); await leader.locator('.go-save').waitFor({ state: 'hidden' }); await look(leader, 'vaditajs-gps-auto');
    await leader.locator('.go-tabs').getByRole('link', { name: 'Izdošana' }).click(); await leader.locator('[data-go=issue]').click(); await leader.waitForURL(url => /#issue\//.test(url.hash) && !url.hash.includes(issueId)); await leader.locator('[data-go=copy]').waitFor();
    const third = await leader.locator('[data-go=copy]').getAttribute('data-link'); assert.notEqual(third, second);
    const self = await open({ ...phone, permissions: ['geolocation'], geolocation: { latitude: 56.95, longitude: 24.1, accuracy: 6 } });
    await self.addInitScript(() => {
        const watchers = [], answer = f => f({ coords: { latitude: spot[0], longitude: spot[1], accuracy: 6 }, timestamp: Date.now() }); let spot = [56.95, 24.1];
        window.stand = (...to) => { spot = to; watchers.forEach(answer); };
        Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition(f) { watchers.push(f); setTimeout(answer, 20, f); return watchers.length; }, clearWatch(id) { delete watchers[id - 1]; }, getCurrentPosition(f) { setTimeout(answer, 20, f); } } });
    });
    await self.goto(third); await self.locator('[data-run=name]').fill('Pats Dalībnieks'); await self.getByRole('button', { name: 'Tālāk' }).click(); await self.getByText('GPS atzīmi pievieno automātiski').waitFor(); await self.locator('[data-run=start]:enabled').click({ timeout: 60000 }); await self.getByText('Starts atzīmēts').waitFor();
    await self.evaluate(() => stand(56.951, 24.1011)); await self.getByText('atzīme pievienosies pati').waitFor(); await self.getByText('31 ir atzīmēts').waitFor({ timeout: 40000 }); assert.equal(await self.locator('.go-progress .done').count(), 2);
    assert.deepEqual(errors, []);
    console.log('go-flow: OK');
}
if (require.main === module) run(module.exports);
