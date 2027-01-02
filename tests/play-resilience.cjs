'use strict';
// RoutePlay noturība (Issue 100, pārbaude pirms beta): tīkls pazūd, kavējas un apraujas; cilne, kas neko nezina par citu cilni; nogalināts pārlūks; pilna krātuve;
// GPS ar lēcieniem, pārtraukumiem un vēlāk dotu atļauju; programmas atjaunināšana distances vidū; serveris, kas darbu saņem, bet neatbild; iepriekšējās versijas ieraksti.
// Tests pats apkalpo vietni un servera kopiju, tāpēc bezsaiste un servisa darbinieks ir īsti arī Safari dzinējā un Firefox:
//   TEST_BROWSER=webkit|firefox node tests/play-resilience.cjs <vietne>
// Vietne ir būve ar ROUTE_MAP=1 ROUTE_PLAY_DEMO=1 un īsto dzinēju. GPS un atteikumi ir simulēti, dati izdomāti; īstu telefonu tas neaizstāj.
const assert = require('node:assert/strict'), fs = require('node:fs'), http = require('node:http'), os = require('node:os'), path = require('node:path'), { execFileSync } = require('node:child_process');
const { createServer } = require('./remote-server.cjs');
const NAME = process.env.TEST_BROWSER || 'chromium', engineOf = () => require('playwright')[NAME], ONLY = process.env.PLAY_ONLY?.split(',');
const options = NAME === 'chromium' ? { executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') } : {};
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, ...(NAME !== 'firefox' && { isMobile: true }) }, wait = ms => new Promise(done => setTimeout(done, ms));

/** Vietne ar savu tīklu: katram telefonam sava adrese, tāpēc viena pārtraukums citus neskar. `net.mode`: up, down, slow (gaida ar atbildi), stall (sāk sūtīt un apstājas). */
async function serve(site, server) {
    const files = new Map(); let answer; await server.mock({ route: (_, handler) => { answer = handler; } });
    const file = address => { if (!files.has(address)) files.set(address, fetch(address).then(async r => ({ status: r.status, type: r.headers.get('content-type') || 'application/octet-stream', body: Buffer.from(await r.arrayBuffer()) }))); return files.get(address); };
    const all = [];
    return { close: () => all.forEach(x => { x.closeAllConnections(); x.close(); }), async open() {
        const net = { mode: 'up', api: 'ok', version: '', calls: [] };
        const app = http.createServer(async (q, r) => {
            const { mode } = net, url = new URL(q.url, 'http://x');
            if (mode === 'down') return q.socket.destroy();
            if (url.pathname === '/server/exec') {
                let text = ''; for await (const part of q) text += part;
                const action = /"action":"([\w.]+)"/.exec(text)?.[1]; if (action) net.calls.push(action);
                if (net.api === 'error') { r.writeHead(500); return r.end('error'); }
                if (net.api === 'silent') return; // Neatbild nemaz.
                const out = await new Promise(done => answer({ request: () => ({ method: () => q.method, postData: () => text }), fulfill: done }));
                if (net.api === 'lost') return q.socket.destroy(); // Darbs ir saņemts, atbilde pazūd.
                r.writeHead(out.status || 200, { 'content-type': out.contentType || 'text/plain' }); return r.end(out.body || '');
            }
            const got = await file(new URL(site).origin + url.pathname + url.search.replace(/v=new\d*-/, 'v=')); let { body } = got;
            if (/javascript/.test(got.type)) { body = String(body).replace(/^const ROUTE_SHORTCODE_URL = .*$/m, 'const ROUTE_TEST_SITE = true, ROUTE_SHORTCODE_URL = ' + JSON.stringify(net.at + '/server/exec') + ';').replace(/^const ROUTE_TEST_SITE = true;$/m, ''); if (net.version) body = body.replace(/engine\.js\?v=/g, 'engine.js?v=' + net.version + '-').replace(/(const VERSION = ')/, '$1' + net.version + '-'); }
            if (mode === 'slow') await wait(6000);
            r.writeHead(got.status, { 'content-type': got.type, 'cache-control': 'no-store', date: new Date(Date.now() + (net.ahead || 0)).toUTCString() });
            if (mode === 'stall' && /html/.test(got.type)) { r.write(String(body).slice(0, 300)); return; }
            r.end(q.method === 'HEAD' ? undefined : body);
        });
        await new Promise(done => app.listen(0, '127.0.0.1', done)); all.push(app);
        net.at = 'http://127.0.0.1:' + app.address().port; net.site = net.at + new URL(site).pathname; net.play = net.site + 'routeplay/';
        net.set = mode => { net.mode = mode; if (mode !== 'up') app.closeAllConnections(); };
        return net;
    } };
}
// Simulēts GPS: gps(lat, lng, precizitāte) ir viens mērījums, gpsFail(kods) ir kļūda.
const sensor = () => {
    const all = new Map(); let n = 0, denied = window.gpsDenied;
    const point = (lat, lng, accuracy) => ({ coords: { latitude: lat, longitude: lng, accuracy }, timestamp: Date.now() });
    window.gps = (...to) => all.forEach(x => x.good(point(...to))); window.gpsFail = code => all.forEach(x => x.bad?.({ code })); window.gpsAllow = () => { denied = false; }; window.gpsWatching = () => all.size;
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition(good, bad) { all.set(++n, { good, bad }); if (denied) setTimeout(() => bad?.({ code: 1 }), 10); return n; }, clearWatch(id) { all.delete(id); }, getCurrentPosition() {} } });
};
const KEY = 'routemaster:routego:v1:run:';

async function test({ site }) {
    const errors = [], server = createServer(), world = await serve(site, server), browser = await engineOf().launch(options), LIMIT = +process.env.GO_WAIT || 20000;
    const watch = page => { page.on('pageerror', e => { if (!/access control checks|Load failed|NetworkError|Failed to fetch/.test(e.message)) errors.push(page.url().slice(0, 80) + ' ' + e.message); }); return page; };
    const context = async (more = {}) => { const c = await browser.newContext({ acceptDownloads: true, ...more }); c.setDefaultTimeout(LIMIT); await c.addInitScript(() => { try { if (!sessionStorage.getItem('route-suite:entry')) sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); } catch { } }); return c; };
    try {
        // ---- Vadītājs ar trim paraugiem
        const home = await world.open(), lead = watch(await (await context({ viewport: { width: 1280, height: 900 } })).newPage());
        await lead.goto(home.play + 'demo/'); await lead.locator('[data-demo=prepare]').click(); await lead.locator('[data-demo-start=full]').waitFor({ timeout: 60000 });
        const item = async kind => {
            const [file] = await Promise.all([lead.waitForEvent('download'), lead.locator(`[data-demo-map=${kind}]`).click()]), link = await lead.locator(`[data-demo-start=${kind}]`).getAttribute('href');
            const x = await lead.evaluate(kind => Object.keys(localStorage).filter(k => k.startsWith('route-suite:v1:go-issue:')).map(k => JSON.parse(localStorage.getItem(k))).find(x => x.course.id.startsWith('go-demo-play-' + kind)), kind), of = name => x.course.secrets['p' + name];
            return { id: x.id, course: x.course, task: x.task, hash: new URL(link).hash, file: await file.path(), sign: name => '#kp=' + x.course.id + '.' + of(name).token, code: name => of(name).code, at: name => x.task.p[x.course.stops.findIndex(s => s.pointId === 'p' + name)].g };
        };
        const full = await item('full'), score = await item('score'), oldHash = new URL(await lead.locator('[data-demo-start=old]').getAttribute('href')).hash;
        const old = await lead.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('route-suite:v1:go-issue:')).map(k => JSON.parse(localStorage.getItem(k))).find(x => x.course.id.startsWith('go-demo-play-old')));
        const results = (id, name) => lead.evaluate(([id, name]) => JSON.parse(localStorage.getItem('route-suite:v1:go-results:' + id) || '{"results":[]}').results.filter(r => JSON.stringify(r).includes(name)).map(r => r.other?.length || 0), [id, name]);

        const stored = (page, id = full.id) => page.evaluate(k => JSON.parse(localStorage.getItem(k))?.run?.visits.length ?? null, KEY + id), count = async (page, n, text, id) => { for (let i = 0; i < 40 && await stored(page, id) !== n; i++) await wait(100); assert.equal(await stored(page, id), n, text); };
        const begin = async (page, net, item, name) => {
            await page.goto(net.play + item.hash); await page.locator('[data-run=name]').fill(name); if (item.task.r.who === 'team') await page.locator('[data-run=members]').fill('Viens'); await page.getByRole('button', { name: 'Tālāk' }).click();
            await page.locator('[data-run=mapfile]').waitFor({ timeout: 60000 }); await page.locator('input[type=file][accept*=json]').setInputFiles(item.file); await page.locator('[data-run=start]:enabled').waitFor({ timeout: 60000 }); await page.locator('[data-run=start]').click(); await page.getByText('Starts atzīmēts').waitFor();
        };
        const next = (page, name) => page.locator('.play-next b', { hasText: name }).waitFor(), mark = (page, item, name) => page.evaluate(hash => { location.hash = hash; }, item.sign(name));
        const type = async (page, item, name) => { await page.locator('[data-run=code]').click(); await page.locator('.go-code-input').fill(item.code(name)); await page.getByRole('button', { name: 'Atzīmēt', exact: true }).click(); };
        const retire = async page => { await page.locator('[data-run=retire]').click(); await page.getByRole('dialog').getByRole('button', { name: 'Beigt agrāk' }).click(); await page.getByRole('heading', { name: 'Distance beigta agrāk' }).waitFor(); };
        const runner = async (name, item = full, before) => { const net = await world.open(), c = await context(phone); if (before) await c.addInitScript(before); const page = watch(await c.newPage()); await begin(page, net, item, name); return { net, c, page }; };
        const fill = page => page.evaluate(() => { let n = 0; for (let size = 1 << 20; size >= 1; size >>= 1) for (;;) try { localStorage.setItem('fill-' + n, 'x'.repeat(size)); n++; } catch { break; } try { for (;;) localStorage.setItem('fill-0', localStorage.getItem('fill-0') + 'x'); } catch { } });

        const cases = {
            // Serveris pazūd pavisam: pārlāde, aizvērta lapa un karte no telefona krātuves.
            async offline() {
                const { net, c, page } = await runner('Bez tīkla'); await page.locator('[data-tab=map]').click(); await page.locator('.leaflet-container').first().waitFor({ timeout: 60000 }); await page.locator('[data-tab=course]').click();
                net.set('down'); await mark(page, full, '31'); await next(page, '32'); await page.reload(); await next(page, '32'); await page.close();
                const again = watch(await c.newPage()); await again.goto(net.play + '#run/' + full.id); await next(again, '32'); await again.locator('[data-tab=map]').click(); await again.locator('.leaflet-container img.leaflet-image-layer').waitFor({ timeout: 60000 });
                // Telefona kameras nolasīta zīme atver RouteGo adresi jaunā cilnē; arī tad nav tīkla.
                const camera = watch(await c.newPage()); await camera.goto(net.site + 'routego/run/' + full.sign('32')); await camera.waitForURL(/routeplay/); await camera.getByText('32 ir atzīmēts').waitFor(); await count(camera, 3);
            },
            // Vājš tīkls: atbilde kavējas vai apraujas pēc pirmajiem baitiem. Lapa atveras no telefona.
            async weak() {
                const { net, page } = await runner('Vājš tīkls'); await mark(page, full, '31'); await next(page, '32');
                for (const mode of ['slow', 'stall']) { net.set(mode); const from = Date.now(); await page.goto('about:blank'); await page.goto(net.play + '#run/' + full.id, { waitUntil: 'commit', timeout: 30000 }); await next(page, '32'); assert.ok(Date.now() - from < 15000, mode + ': ' + (Date.now() - from) + ' ms'); }
            },
            // Cilne, kas bija apturēta, nezina par otrā cilnē pievienotu atzīmi.
            async tabs() {
                const { net, c, page } = await runner('Divas cilnes', full, () => addEventListener('storage', e => e.stopImmediatePropagation(), true));
                const other = watch(await c.newPage()); await other.goto(net.play + full.sign('31')); await other.getByText('31 ir atzīmēts').waitFor(); await count(other, 2); await other.close();
                await type(page, full, '32'); await count(page, 3, 'otrās cilnes atzīme nepazūd'); await page.getByText('32 ir atzīmēts').waitFor();
            },
            // Pārlūku nogalina tūlīt pēc atzīmes (avārija, tukša baterija). Pēc tam nav arī tīkla.
            async killed() {
                const net = await world.open(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'play-killed-')), start = async () => { const c = await engineOf().launchPersistentContext(dir, { ...options, ...phone }); c.setDefaultTimeout(LIMIT); return c; };
                try {
                    let c = await start(), page = watch(await c.newPage()); await begin(page, net, full, 'Avārija'); await mark(page, full, '31'); await next(page, '32'); await wait(200);
                    const gone = new Promise(done => c.once('close', done)); try { execFileSync('pkill', ['-9', '-f', '--', dir]); } catch { } await Promise.race([gone, wait(5000)]);
                    for (const name of ['SingletonLock', 'SingletonSocket', 'SingletonCookie', 'lock', '.parentlock']) fs.rmSync(path.join(dir, name), { force: true });
                    net.set('down'); c = await start(); page = watch(await c.newPage()); await page.goto(net.play + '#run/' + full.id); await next(page, '32'); await count(page, 2, 'atzīme pēc avārijas'); await c.close();
                } finally { fs.rmSync(dir, { recursive: true, force: true }); }
            },
            // Pilna krātuve un aizvērta lapa: atzīme atgriežas.
            async space() {
                const { net, c, page } = await runner('Pilns telefons'); await fill(page); await mark(page, full, '31'); await next(page, '32'); await page.locator('[data-run=save-now]').waitFor(); assert.equal(await stored(page), 1); await wait(500); await page.close({ runBeforeUnload: false });
                const again = watch(await c.newPage()); await again.goto(net.play + '#run/' + full.id); await next(again, '32'); await again.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('fill-')).forEach(k => localStorage.removeItem(k))); await again.locator('[data-run=save-now]').click(); await count(again, 2);
            },
            // GPS: liegts un vēlāk atļauts; lēciens, pārtraukums, slikta un neiespējama precizitāte neko neatzīmē.
            async gps() {
                const { page } = await runner('Testa GPS', full, 'window.gpsDenied = true; (' + sensor + ')()'), [lat, lng] = full.at('31'), at = (north, accuracy) => page.evaluate(x => gps(...x), [lat + north / 111320, lng, accuracy]);
                await page.getByText('nedod piekļuvi vietai').waitFor(); await page.evaluate(() => gpsAllow()); await page.locator('[data-run=gps-retry]').click(); await page.waitForFunction(() => gpsWatching() === 1);
                await at(900, 8); await page.getByText(/Līdz punktam 31: \d+ m/).waitFor(); for (const [north, accuracy] of [[5, 120], [5, -1], [5, null], [300, 5]]) { await at(north, accuracy); await wait(150); assert.equal(await page.locator('[data-run=gps]').count(), 0, `${north} m, ±${accuracy}`); }
                await page.evaluate(() => gpsFail(3)); await wait(200); assert.equal(await stored(page), 1); await at(6, 9); await page.locator('[data-run=gps]').click(); await page.getByText('31 ir atzīmēts').waitFor(); await count(page, 2);
            },
            // Automātiskā atzīme: signāls lēkā ap robežu un pazūd; atzīmē tikai pēc nepārtrauktas stāvēšanas.
            async jitter() {
                const { page } = await runner('Lēkā', score, sensor), [lat, lng] = score.at('32'), radius = score.task.r.radiusM, at = north => page.evaluate(x => gps(...x), [lat + north / 111320, lng, 6]);
                for (let i = 0; i < 10; i++) { await at(i % 2 ? radius + 40 : 3); await wait(800); } assert.equal(await stored(page, score.id), 1, 'lēkājošs signāls neatzīmē');
                await at(3); await wait(800); await at(3); await page.evaluate(() => gpsFail(2)); await wait(400); await at(radius + 200); await wait(300); assert.equal(await stored(page, score.id), 1);
                for (let i = 0; i < 9; i++) { await at(3); await wait(900); } await count(page, 2, 'stāvot atzīmē vienreiz', score.id);
            },
            // Jauna programmas un dzinēja versija distances vidū; pēc tam tīkla nav.
            async update() {
                const { net, c, page } = await runner('Atjaunināts'); await page.locator('[data-tab=map]').click(); await page.locator('.leaflet-container img.leaflet-image-layer').waitFor({ timeout: 60000 });
                net.version = 'new1'; await page.reload(); await page.locator('.play-tabs').waitFor();
                // Lapa paliek vaļā, kamēr jauno versiju ieliek krātuvē; karti neatver.
                const ready = () => page.evaluate(async () => { const all = []; for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) if (/engine\.js/.test(r.url)) all.push(r.url); return all.join(); }); await page.locator('[data-tab=course]').click();
                await wait(1500); await page.reload(); for (let i = 0; i < 100 && !/v=new1-/.test(await ready()); i++) await wait(200);
                net.set('down'); await page.close(); const again = watch(await c.newPage()); await again.goto(net.play + '#run/' + full.id); await next(again, '31'); await again.locator('[data-tab=map]').click(); await again.locator('.leaflet-container img.leaflet-image-layer').waitFor({ timeout: 60000 });
            },
            // Serveris darbu saņem, bet atbilde pazūd; pēc tam kļūda; tad viss strādā. Vadītājam ir viens rezultāts.
            async lost() {
                const { net, page } = await runner('Zudusi atbilde'); net.api = 'lost'; await mark(page, full, '31'); await next(page, '32'); await retire(page); await page.getByText('Rezultāts vēl nav nosūtīts').waitFor(); for (let i = 0; i < 50 && !net.calls.includes('inbox.put'); i++) await wait(100);
                net.api = 'error'; await page.locator('[data-run=sent] button').click(); await wait(600); await page.getByText('Rezultāts vēl nav nosūtīts').waitFor(); await page.reload(); await page.getByText('Rezultāts vēl nav nosūtīts').waitFor();
                net.api = 'ok'; await page.locator('[data-run=sent] button').click(); await page.getByText('Rezultāts nosūtīts').waitFor();
                // Tas pats rezultāts vadītājam vēl arī ar kodu.
                const code = await page.locator('[data-run=copy]').getAttribute('data-link'); await lead.goto(home.site + '#inbox'); for (let i = 0; i < 2; i++) { await lead.locator('#intake [name=code]').fill(code); await lead.locator('#intake button').first().click(); await lead.getByText(/Zudusi atbilde/).first().waitFor(); await wait(500); }
                for (let i = 0; i < 100 && server.sent('inbox.ack').length < 1; i++) await wait(200); assert.deepEqual(await results(full.id, 'Zudusi atbilde'), [0], 'viens rezultāts, dublikāta nav');
            },
            // Mazs telefons: pēc pogas vai atzīmes lapas apakšā redzams tas, kas vajadzīgs tālāk.
            async small() {
                const net = await world.open(), page = watch(await (await context({ viewport: { width: 320, height: 568 }, hasTouch: true })).newPage()), seen = async (what, text) => { await wait(200); const box = await page.locator(what).first().boundingBox(); assert.ok(box && box.y >= 0 && box.y + Math.min(box.height, 120) <= 568 - 80, text + ': ' + JSON.stringify(box)); };
                await begin(page, net, full, 'Mazs'); await seen('.go-message', 'starts'); await page.locator('[data-run=retire]').scrollIntoViewIfNeeded(); await mark(page, full, '31'); await next(page, '32'); await seen('.go-message', 'atzīme');
                await page.locator('[data-tab=map]').click(); await page.locator('.leaflet-container').first().waitFor({ timeout: 60000 }); await seen('.play-tabs', 'cilnes'); await seen('.go-map', 'karte'); await page.locator('[data-tab=course]').click(); await seen('.play-next b', 'nākamais KP');
            },
            // Ieraksts, ko atstājusi iepriekšējā versija (bez jaunajiem laukiem), un agrākā RouteGo distance (`v` 1).
            async legacy() {
                const net = await world.open(), c = await context(phone), page = watch(await c.newPage()); assert.equal(old.task.v, 1); await page.goto(net.play);
                await page.evaluate(([key, task]) => localStorage.setItem(key, JSON.stringify({ v: 1, task, done: [], ui: 'play', run: { attempt: 'at-old1', pid: 'ABCDE', name: 'Agrākais', members: [], ready: Date.now() - 700000, started: Date.now() - 600000, status: 'running', finishSec: 0, visits: [{ stopId: task.s[0][0], elapsedSec: 0, method: 'button' }, { stopId: task.s[1][0], elapsedSec: 200, method: 'qr', proof: 'ABCDEFGH' }], events: [], actions: [] } })), [KEY + old.id, old.task]);
                await page.goto('about:blank'); await page.goto(net.play + '#run/' + old.id); await next(page, '32'); await page.evaluate(hash => { location.hash = hash; }, '#kp=' + old.course.id + '.' + old.course.secrets.p32.token); await page.getByText('32 ir atzīmēts').waitFor(); await count(page, 3, 'turpina iepriekšējās versijas ierakstu', old.id);
                await page.goto(net.play + oldHash); await next(page, 'F'); await count(page, 3, 'tas pats starta kods iesākto neatiestata', old.id);
            }
        };
        const failed = [], list = Object.entries(cases).filter(([name]) => !ONLY || ONLY.includes(name));
        await Promise.all([0, 1, 2].map(async () => { for (let next; (next = list.shift());) { const from = Date.now(); try { await next[1](); if (process.env.PLAY_LOG) console.log('  ' + next[0] + ' ' + (Date.now() - from) + ' ms'); } catch (e) { failed.push(next[0]); console.error(next[0] + ': ' + e.stack.split('\n').filter(x => x.trim()).slice(0, 9).join('\n')); } } }));
        // Vadītāja pārlūks avarē tūlīt pēc saņemšanas apstiprinājuma: serverī rezultāta vairs nav un localStorage pēdējie ieraksti ir pazuduši.
        // Rezultāts atgriežas vienreiz; apzināti izdzēsts neatgriežas. Atsevišķi, jo maina kopīgo vadītāja krātuvi.
        if (!ONLY || ONLY.includes('crash')) {
            const crash = require('./receive-crash.cjs'), name = 'Vadītāja avārija', acks = () => server.sent('inbox.ack').length, here = async (n, text) => { for (let i = 0; i < 100 && (await results(full.id, name)).length !== n; i++) await wait(200); assert.equal((await results(full.id, name)).length, n, text); };
            await lead.goto(home.site + 'privacy.html'); const { page } = await runner(name); await mark(page, full, '31'); await next(page, '32'); await retire(page); await page.getByText('Rezultāts nosūtīts').waitFor();
            const disk = await crash.before(lead), before = acks(); assert.equal((await results(full.id, name)).length, 0); await lead.goto(home.site + '#inbox'); await here(1, 'saņemts'); for (let i = 0; i < 50 && acks() === before; i++) await wait(200); assert.ok(acks() > before, 'serverim apstiprināts');
            await crash.after(lead, home.site, disk); assert.equal((await results(full.id, name)).length, 0, 'avārijā ieraksts pazūd'); await lead.goto(home.site + '#overview'); await here(1, 'pēc avārijas atgriežas');
            await lead.reload(); await wait(5000); await here(1, 'dublikāta nav');
            await lead.evaluate(([id, name]) => { const key = 'route-suite:v1:go-results:' + id, v = JSON.parse(localStorage.getItem(key)); v.results = v.results.filter(r => !JSON.stringify(r).includes(name)); localStorage.setItem(key, JSON.stringify(v)); }, [full.id, name]); await lead.reload(); await wait(5000); await here(0, 'apzināti izdzēsts neatgriežas');
            console.log('Vadītāja avārija pēc saņemšanas: nekas nepazūd, dublikāta nav: ok');
        }
        assert.deepEqual(failed, []); assert.deepEqual(errors, []);
        console.log('play-resilience: OK (' + NAME + ', ' + Object.keys(cases).length + ' gadījumi)');
    } finally { await browser.close(); world.close(); }
}
module.exports = test;
if (require.main === module) test({ site: process.argv[2] || 'http://127.0.0.1:3036/RouteMaster/' }).catch(e => { console.error(e); process.exit(1); });
