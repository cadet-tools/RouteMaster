'use strict';
// RouteGo noturība telefonā un pie vadītāja: otra cilne, kas par izmaiņām neuzzina, nogalināts pārlūks, distance bez interneta ar pārlādi un aizvērtu lapu,
// zudusi servera atbilde, nenosūtīts iepriekšējais mēģinājums, pulkstenis atpakaļ, kļūdaini un dubulti iesniegumi, kopija un atjaunošana, atjaunināts dzinējs.
// Būve ar ROUTE_MAP=1 un īsto dzinēju. Izdomāti dati. Tīkls, GPS un pārlūka avārija šeit ir simulēti; īstu telefonu tas neaizstāj.
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), vm = require('node:vm'), { execFileSync } = require('node:child_process');
const { run } = require('./map-flow.cjs'), { createServer } = require('./remote-server.cjs');
const shots = process.env.GO_SHOTS, engineName = process.env.TEST_BROWSER || 'chromium';
const RUN = "Object.keys(localStorage).find(k => k.includes(':v1:run:'))";
module.exports = async ({ browser, site }) => {
    await worker();
    // Testa adresē serveris ir īsts (`/server/exec`) un ieeja ir ar frāzi, tāpēc pārlūka avāriju un servera tabulas pārbauda tikai lokāli.
    const local = /^http:\/\/127\.0\.0\.1/.test(site), toServer = url => /script\.google\.com|\/server\/exec/.test(url.href), deaf = route => route.abort();
    const errors = [], server = createServer(), phoneSize = { viewport: { width: 390, height: 844 }, hasTouch: true, ...(engineName !== 'firefox' && { isMobile: true }) };
    // Atkārtota sūtīšana pēc 15 sekundēm testā notiek pēc 0,3.
    const fast = () => { const real = window.setTimeout; window.setTimeout = (f, ms, ...x) => real(f, ms === 15000 || ms === 30000 ? 300 : ms, ...x); };
    const ready = async context => { await server.mock(context); await context.addInitScript(fast); context.setDefaultTimeout(+process.env.GO_WAIT || 15000); context.on('page', page => page.on('pageerror', e => errors.push(e.message))); return context; };
    const open = async options => (await ready(await browser.newContext(options))).newPage();
    const look = async (page, name) => { assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ': horizontāla pārplūde'); if (shots) await page.screenshot({ path: path.join(shots, 'noturiba-' + name + '.png'), fullPage: true }); };

    // Vadītājs: viena distance (S, A, B, F) ar iesūtni un rakstītiem kodiem.
    const leader = await open({ viewport: { width: 1280, height: 900 } });
    await leader.goto(site + 'routemap/');
    await leader.evaluate(() => {
        const p = routeMapModel.blankProject({ id: 'map-r', name: 'Noturības karte', now: new Date().toISOString(), source: { kind: 'online', layerId: 'osm', georef: 'georeferenced', rights: { display: 'unknown', print: 'unknown', export: 'unknown', attribution: '© OpenStreetMap contributors' } } });
        p.points = ['S', 'A', 'B', 'F'].map((name, i) => ({ id: 'p' + name, name, role: i ? 'control' : 'start', symbol: i ? 'circle' : 'triangle', legend: 'Vieta ' + name, code: '', notes: '', pos: { space: 'wgs84', lat: 56.95 + i * .001, lng: 24.1 } }));
        p.routes = [{ id: 'rt', name: 'Taisne', pointIds: ['pS', 'pA', 'pB', 'pF'] }]; routeMapStore.create({ storage: localStorage }); localStorage.setItem('route-suite:v1:map:map-r', JSON.stringify(routeMapModel.validateProject(p) || p));
    });
    await leader.goto(site + 'routego/#new'); await leader.reload(); await leader.locator('[data-route=rt]').click(); await leader.getByRole('dialog').getByRole('textbox').fill('Noturība'); await leader.getByRole('dialog').getByRole('button', { name: 'Izveidot' }).click(); await leader.locator('.go-stop').nth(3).waitFor();
    const course = new URL(leader.url()).hash.slice(1), secrets = await leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-course:' + id)).secrets, course);
    const issue = async () => { await leader.goto(site + 'routego/#' + course + '/issue'); await leader.locator('[data-go=issue]').click(); await leader.waitForURL(url => url.hash.startsWith('#issue/')); return { link: await leader.locator('[data-go=copy]').getAttribute('data-link'), id: new URL(leader.url()).hash.slice(7) }; };
    const main = await issue();
    if (await leader.evaluate(() => !!routeGoKit.play)) { assert.deepEqual(errors, []); console.log('go-resilience: OK (dalībnieka daļa ir RoutePlay)'); return; }
    const box = id => leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-results:' + id) || '{"results":[]}').results, id);

    const saved = page => page.evaluate(`JSON.parse(localStorage.getItem(${RUN}))`), stops = async page => (await saved(page)).run.visits.length;
    const type = async (page, code) => { await page.locator('[data-run=code]').click(); await page.locator('.go-code-input').fill(code); await page.getByRole('button', { name: 'Atzīmēt', exact: true }).click(); };
    const join = async (page, link, name) => { await page.goto(link); await page.locator('[data-run=name]').fill(name); await page.getByRole('button', { name: 'Tālāk' }).click(); await page.getByText('Programma un distance ir telefonā').waitFor({ timeout: 60000 }); };
    const begin = async page => { await page.locator('[data-run=start]:enabled').click(); await page.locator('.go-next', { hasText: 'A' }).waitFor(); };
    const visit = async (page, n) => { await type(page, secrets['p' + n].code); await page.getByText(n === 'F' ? 'Distance pabeigta' : n + ' ir atzīmēts').first().waitFor(); };

    // 1. Divas cilnes, un pirmā par otras atzīmi neuzzina (iPhone aptur cilni; lapa atjaunota ar «Atpakaļ»). Atzīme nedrīkst pazust.
    const tabs = await open(phoneSize); await tabs.context().addInitScript(() => addEventListener('storage', e => e.stopImmediatePropagation(), true));
    await join(tabs, main.link, 'Divas Cilnes'); await begin(tabs); const second = await tabs.context().newPage(); await second.goto(tabs.url()); await visit(second, 'A');
    await type(tabs, secrets.pB.code); await tabs.getByText('B ir atzīmēts').waitFor(); assert.equal(await stops(tabs), 3, 'otras cilnes atzīme saglabājas');
    await second.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await second.locator('.go-next', { hasText: 'F' }).waitFor(); await tabs.context().close();
    console.log('  divas cilnes: ok');

    // 2. Telefons izslēdzas uzreiz pēc atzīmes: pārlūka procesus nogalina, un tas pats profils atveras no jauna.
    if (local) {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'go-crash-')), type2 = require('playwright')[engineName];
    const boot = async () => ready(await type2.launchPersistentContext(profile, { ...phoneSize, args: engineName === 'chromium' ? require('./browser-args.cjs') : [] }));
    try {
        let context = await boot(), page = await context.newPage(); await join(page, main.link, 'Tukša Baterija'); await begin(page); await visit(page, 'A'); const url = page.url(); await page.waitForTimeout(300);
        const pids = execFileSync('pgrep', ['-f', profile]).toString().trim().split('\n'); for (const pid of pids) try { process.kill(+pid, 'SIGKILL'); } catch { }
        await context.close().catch(() => {});
        context = await boot(); page = await context.newPage(); await page.goto(url); await page.locator('.go-next', { hasText: 'B' }).waitFor(); assert.equal(await stops(page), 2, 'atzīme pēc avārijas ir');
        // Vecāka parastā glabātuve nekad neuzvar jaunāku kopiju, un otrādi.
        await page.evaluate(`(() => { const k = ${RUN}, x = JSON.parse(localStorage.getItem(k)); x.n = 1; x.run.visits.pop(); localStorage.setItem(k, JSON.stringify(x)); })()`); await page.reload(); await page.locator('.go-next', { hasText: 'B' }).waitFor(); assert.equal(await stops(page), 2);
        await context.close();
    } finally { fs.rmSync(profile, { recursive: true, force: true }); }
    console.log('  nogalināts pārlūks: ok');
    }

    // 3. Visa distance bez interneta: pārlāde, aizvērta lapa un jauna cilne. Pēc finiša tīkls ir, bet servera atbilde pazūd.
    // Otrs mēģinājums tikmēr jau sākts; serverī un pie vadītāja katrs rezultāts ir vienreiz.
    const far = await open(phoneSize), net = far.context(); await join(far, main.link, 'Bez Interneta');
    const offline = on => net.setOffline(on);
    await offline(true); await begin(far); await visit(far, 'A'); await far.reload(); await far.locator('.go-next', { hasText: 'B' }).waitFor();
    const address = far.url(); await far.close(); let again = await net.newPage(); await again.goto(address); await again.locator('.go-next', { hasText: 'B' }).waitFor(); await visit(again, 'B');
    let lose = 2; const lost = async route => { const body = JSON.parse(route.request().postData() || '{}'); if (body.action === 'inbox.put' && lose-- > 0) { if (local) server.call(body); else await route.fetch(); return route.abort(); } return route.fallback(); }; await net.route(toServer, lost);
    await visit(again, 'F'); await look(again, 'nenosutits'); const first = (await saved(again)).run.attempt;
    await offline(false); await again.getByText('Rezultāts nosūtīts').waitFor(); assert.ok(lose <= 0, 'atbilde tiešām pazuda divreiz'); if (local) assert.equal(server.rows('inbox_items').length, 1, 'viens ieraksts serverī');
    // 4. Nenosūtīts mēģinājums, pēc kura sākts jauns, arī tiek nosūtīts.
    await net.route(toServer, deaf);
    await again.getByRole('button', { name: 'Jauns mēģinājums' }).click(); await again.getByRole('dialog').getByRole('button', { name: 'Jauns mēģinājums' }).click(); await again.locator('[data-run=name]').fill('Otrais Gājiens'); await again.getByRole('button', { name: 'Tālāk' }).click(); await begin(again); for (const n of ['A', 'B', 'F']) await visit(again, n);
    await again.locator('[data-run=sent]', { hasText: 'vēl nav nosūtīts' }).waitFor(); await again.getByRole('button', { name: 'Nosūtīt', exact: true }).click(); await again.getByText('Telefons mēģinās vēlreiz pats').waitFor();
    await again.getByRole('button', { name: 'Jauns mēģinājums' }).click(); await again.getByRole('dialog').getByRole('button', { name: 'Jauns mēģinājums' }).click(); await again.locator('[data-run=name]').waitFor();
    await net.unroute(toServer, deaf); await again.reload(); await again.waitForFunction(`JSON.parse(localStorage.getItem(${RUN})).done.every(r => r.sent)`); if (local) assert.equal(server.rows('inbox_items').length, 2);
    await leader.goto(site + '#inbox'); await leader.waitForFunction(id => JSON.parse(localStorage.getItem('route-suite:v1:go-results:' + id) || '{"results":[]}').results.length === 2, main.id, { timeout: 60000 }); assert.ok((await box(main.id)).some(r => r.id === first)); await net.close();
    console.log('  bez interneta, zudusi atbilde, iepriekšējais mēģinājums: ok');

    // 5. Telefona pulkstenis distances laikā pagriežas divas stundas atpakaļ. Rezultāts ir derīgs, un vadītājs to redz.
    const clock = await open(phoneSize); await clock.context().addInitScript(() => { const real = Date.now.bind(Date); Date.now = () => real() + (+sessionStorage.getItem('nobide') || 0); });
    await clock.context().route(toServer, deaf);
    await join(clock, main.link, 'Vecs Pulkstenis'); await begin(clock); await clock.evaluate(() => sessionStorage.setItem('nobide', '-7200000')); await type(clock, 'ABC234'); await clock.getByText('Šis kods nav no Jūsu distances').waitFor(); for (const n of ['A', 'B', 'F']) await visit(clock, n);
    const code = await clock.locator('[data-run=copy]').getAttribute('data-link'); await clock.context().close();
    const give = async text => { await leader.goto(site + '#inbox'); await leader.reload(); await leader.locator('#intake [name=code]').fill(text); await leader.locator('#intake button').first().click(); };
    await give(code); await leader.getByText(/Vecs Pulkstenis · 100%/).first().waitFor(); assert.equal((await box(main.id)).length, 3);
    const entry = (await box(main.id)).find(r => r.result.name === 'Vecs Pulkstenis'); assert.ok(entry.result.events.every(e => e.t >= 0) && entry.result.events.some(e => e.k === 'clock'));
    console.log('  pulkstenis atpakaļ: ok');

    // 6. Kļūdaini iesniegumi: tas pats vēlreiz, apgriezts, sabojāts, citas grupas versija, kas dzēsta. Jauna ieraksta nav, iepriekšējie paliek.
    const before = JSON.stringify(await box(main.id)); await give(code); await leader.waitForTimeout(500); assert.equal(JSON.stringify(await box(main.id)), before, 'tas pats kods');
    for (const bad of [code.slice(0, -9), code.slice(0, 200) + (code[200] === 'A' ? 'B' : 'A') + code.slice(201), code.replace('submit=', 'submit=AAAA')]) { await give(bad); await leader.locator('main').getByText(/bojāt|neatbilst|nav atrast|neizdevās|nav no/i).first().waitFor({ timeout: 6000 }).catch(async () => { throw Error(bad.slice(0, 90) + ' → ' + await leader.locator('main').innerText()); }); assert.equal(JSON.stringify(await box(main.id)), before); }
    // Tas pats mēģinājums ar citu saturu: pirmais paliek spēkā, otrs redzams vadītājam.
    const changed = await leader.evaluate(async ([id, name]) => { const store = routeGoMaster.store, r = structuredClone(store.results(id).results.find(x => x.result.name === name).result); r.finishSec += 60; return store.accept(id, r); }, [main.id, 'Vecs Pulkstenis']); assert.equal(changed.conflict, true); assert.equal((await box(main.id)).length, 3);
    await leader.goto(site + '#results'); await leader.locator('#go-results').getByText('Vecs Pulkstenis').first().waitFor(); await leader.goto(site + 'routego/#results/' + main.id).catch(() => {}); await look(leader, 'vaditajs');
    console.log('  kļūdaini iesniegumi: ok');

    // 7. Kopija citā pārlūkā: distance, izdotā versija un rezultāti ir tie paši, un tur var saņemt vēl nenodotu rezultātu (atslēga arī ir kopijā).
    const records = page => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => /^route-suite:v1:(map|map-pub|go-\w+):/.test(k)).sort()));
    await leader.goto(site + '#data'); const form = leader.locator('#archive'); await form.locator('[name=password]').fill('izdomata-parole-1'); const [file] = await Promise.all([leader.waitForEvent('download'), form.locator('button[value=save]').click()]), copy = await file.path();
    const late = await open(phoneSize); await late.context().route(toServer, deaf); await join(late, main.link, 'Pēc Kopijas'); await begin(late); for (const n of ['A', 'B', 'F']) await visit(late, n); const lateCode = await late.locator('[data-run=copy]').getAttribute('data-link');
    const fresh = await open({ viewport: { width: 1280, height: 900 } }); await fresh.goto(site + '#data'); const into = fresh.locator('#archive'); await into.locator('[name=password]').fill('izdomata-parole-1'); await into.locator('[name=archiveFile]').setInputFiles(copy); await into.locator('button[value=restore]').click(); await fresh.waitForURL(/#overview$/); await fresh.getByRole('heading', { name: 'Darba pārskats' }).waitFor(); await fresh.goto(site + '?atjaunots#overview'); await fresh.getByRole('heading', { name: 'Darba pārskats' }).waitFor();
    assert.deepEqual(await records(fresh), await records(leader)); await fresh.goto(site + '#inbox'); await fresh.locator('#intake [name=code]').fill(lateCode); await fresh.locator('#intake button').first().click(); await fresh.getByText(/Pēc Kopijas · 100%/).first().waitFor();
    console.log('  kopija un atjaunošana: ok');

    // 8. «Notīrīt visus datus» izdzēš arī dalībnieka kopiju, un tā pēc tam neatgriežas.
    const runUrl = late.url(); await late.goto(site + '#data'); await late.locator('#wipe-all').click(); await late.locator('#wipe-ok').check(); await late.locator('#wipe-code').fill(await late.locator('dialog .danger-code').textContent()); await late.locator('#wipe-go').click(); await late.locator('#wipe-go').waitFor({ state: 'detached' });
    await late.goto(runUrl); await late.getByRole('heading', { name: 'Orientēšanās distance' }).waitFor(); assert.equal(await late.getByText('Šajā telefonā').count(), 0, 'izdzēstais neatgriežas'); assert.equal(await late.evaluate(`${RUN} || ''`), '');
    console.log('  datu dzēšana: ok');
    assert.deepEqual(errors, []);
    console.log('go-resilience: OK');
};
// Servisa darbinieks bez pārlūka: programma atjaunināta distances vidū. Vecais dzinējs paliek, līdz jaunais ir telefonā; lapa, kas sāk nākt un apstājas, nerāda tukšumu.
async function worker() {
    const code = fs.readFileSync(path.join(__dirname, '../apps/go/run/sw.js'), 'utf8'), stores = new Map(), PAGE = 'https://x.test/run/'; let online = true, slow = false;
    const caches = { keys: async () => [...stores.keys()], delete: async n => stores.delete(n), open: async n => { if (!stores.has(n)) stores.set(n, new Map()); const s = stores.get(n), key = r => typeof r === 'string' ? r : r.url; return { match: async r => s.get(key(r)), keys: async () => [...s.keys()], addAll: async list => { for (const r of list) s.set(key(r), await fetch(r)); }, add: async r => { s.set(key(r), await fetch(r)); } }; } };
    const fetch = async (r, { signal } = {}) => { const url = typeof r === 'string' ? r : r.url; if (!online) throw Error('offline'); return { ok: true, url, headers: {}, blob: () => slow ? new Promise((_, bad) => signal.addEventListener('abort', () => bad(Error('abort')))) : Promise.resolve('jauna ' + url) }; };
    const start = version => {
        const on = {}, self = { location: { href: PAGE + 'sw.js', origin: 'https://x.test' }, addEventListener: (k, f) => { on[k] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
        vm.runInNewContext(code.replace('/* ROUTE_VERSION */', version).replace('/* ROUTE_FILES */', "'run.js?v=" + version + "'").replace('/* ROUTE_ENGINE */', '../engine.js?v=' + version), { self, caches, fetch, URL, AbortController, setTimeout: (f, ms) => setTimeout(f, ms / 100), clearTimeout, Request: class { constructor(url) { this.url = url; } }, Response: class { constructor(body) { this.body = body; } } });
        const wait = (k, e = {}) => { let p; on[k]({ ...e, waitUntil: x => { p = x; } }); return p; };
        return { install: async () => { await wait('install'); await wait('activate'); }, ask: async data => { let out; await wait('message', { data, ports: [{ postMessage: x => { out = x; } }] }); return out; }, get: (url, mode = 'no-cors') => { let p = null; on.fetch({ request: { url, method: 'GET', mode }, respondWith: x => { p = x; } }); return p; } };
    };
    const one = start('1'); await one.install(); assert.equal(await one.ask('route-go:engine'), true); assert.ok(stores.has('route-go-engine:../engine.js?v=1'));
    const two = start('2'); await two.install(); assert.ok(stores.has('route-go-engine:../engine.js?v=1'), 'vecais dzinējs paliek'); assert.ok(!stores.has('route-go-run:1'));
    online = false; assert.match((await two.get('https://x.test/engine.js?v=2')).url, /v=1$/, 'bez interneta karti rāda ar iepriekšējo dzinēju'); assert.equal(await two.ask('route-go:check'), true);
    online = true; await two.ask('route-go:check'); assert.deepEqual([...stores.keys()].filter(k => /engine/.test(k)), ['route-go-engine:../engine.js?v=2']);
    slow = true; assert.equal((await two.get(PAGE, 'navigate')).url, PAGE, 'lapa, kas neatnāk līdz galam, nāk no telefona');
}
if (require.main === module) run(module.exports);
