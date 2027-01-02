'use strict';
// Google Drive between a computer and a phone with the records of every module at once (docs/GOOGLE-SYNC.md): cards, maps, RouteGo and
// RoutePlay courses, RouteLab, own readers and profiles. Also the map file on the second device, work without a connection, an editor open
// during a sync, a copy from a newer version and, with a second site, devices that still have an older version. Only Google is imitated.
//   node tests/sync-modules.cjs <site with all modules> [site of the older version]
const assert = require('node:assert/strict');
const { createServer, runAlone } = require('./remote-server.cjs'), { createDrive } = require('./notices-devices.cjs');

const P = 'route-suite:v1:', password = 'synthetic-only-password';
module.exports = async ({ browser, site, older = /^https?:/.test(process.argv[3]) ? process.argv[3] : '' }) => {
    const errors = [], contexts = [], server = createServer();
    // In a build with accounts Google Drive is on «Mans konts», not in the settings.
    const toDrive = page => { const goto = page.goto.bind(page); page.goto = async address => { const answer = await goto(address); if (/#settings$/.test(address) && await page.evaluate(() => !!window.routeLicence && !window.ROUTE_DEMO)) await goto(address.replace(/#settings$/, '#account')); return answer; }; };
    const device = async (drive, options) => {
        const ctx = await browser.newContext({ locale: 'lv-LV', serviceWorkers: 'block', ...options }); contexts.push(ctx); ctx.setDefaultTimeout(15000);
        await ctx.route(url => !['127.0.0.1', 'localhost', new URL(site).hostname].includes(url.hostname) && /^http/.test(url.protocol), route => route.request().resourceType() === 'image'
            ? route.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>' }) : route.abort());
        await drive.mock(ctx); await server.mock(ctx); await ctx.addInitScript(() => { try { localStorage.setItem('route-suite:v1:mail-offer', '1'); } catch { } });
        const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); toDrive(page); return page;
    };
    const big = { viewport: { width: 1366, height: 900 } }, small = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
    const out = (page, text) => page.locator('#drive output').filter({ hasText: text }).waitFor();
    const connect = async (page, first, at = site, done = 'Sinhronizēts') => {
        await page.goto(at + '#settings'); await page.locator('#drive-connect').click(); await out(page, 'Turpini');
        await page.locator('#drive-connect').click(); await page.locator('#drive-secret').waitFor();
        if (first) await page.locator('#drive-confirm').fill(password);
        await page.locator('#drive-secret').fill(password); await page.locator('#drive-unlock').click(); await out(page, done);
    };
    const home = async (page, hash = '#overview', at = site) => { await page.goto('about:blank'); await page.goto(at + hash); await page.waitForFunction(() => typeof routeDrive !== 'undefined' && !!document.querySelector('header.top .route-cloud')); };
    const label = page => page.evaluate(() => document.querySelector('header.top .route-cloud')?.getAttribute('aria-label') || '');
    const sync = page => page.evaluate(async () => { const busy = () => /Sinhronizē…/.test(document.querySelector('header.top .route-cloud')?.getAttribute('aria-label') || ''); for (let i = 0; i < 2; i++) { while (busy()) await new Promise(r => setTimeout(r, 50)); await routeDrive.run('now'); } });
    const entries = page => page.evaluate(() => instructorBackup.keys().sort().map(k => [k, localStorage.getItem(k)]));
    const settle = async (...pages) => {
        for (let i = 0; i < 15; i++) {
            for (const p of pages) { await sync(p); assert.doesNotMatch(await label(p), /izvēle|neizdevās|Nepareiza|jaunāka/); }
            const [a, b] = await Promise.all(pages.map(entries)); if (JSON.stringify(a) === JSON.stringify(b)) return new Map(a); await pages[0].waitForTimeout(300);
        }
        assert.fail('the devices do not reach the same state');
    };
    const kinds = map => { const n = {}; for (const k of map.keys()) { const kind = k.startsWith(P) ? k.slice(P.length).split(':').slice(0, k.includes('lab-lead') ? 2 : 1).join(':') : k.split(':')[1]; n[kind] = (n[kind] || 0) + 1; } return n; };
    try {
        const drive = createDrive(), pc = await device(drive, big), phone = await device(drive, small);
        await connect(pc, true);

        // ---------- Everything is made on the computer, each thing in its own module ----------
        await pc.goto(site + 'routecards/?view=editor'); await pc.waitForFunction(() => typeof page === 'string' && !document.body.classList.contains('starting'));
        await pc.evaluate(async () => { await createTask(false, true); title = 'Datora kartīte'; refs = sampleRefs(8).slice(0, 2); saveWorkspace(); });
        await pc.goto(site + 'routeplay/demo/'); await pc.getByRole('button', { name: 'Sagatavot paraugus' }).click(); await pc.locator('[data-demo=old]').waitFor();
        await pc.goto(site + 'routelab-lead/#new'); await pc.fill('[name=title]', 'Mēroga darbs'); await pc.uncheck('[name=practical]'); await pc.fill('[name=count]', '1'); await pc.click('[data-issue]'); await pc.waitForSelector('[data-link]');
        await pc.goto(site + 'routemap/');
        const picture = Buffer.from((await pc.evaluate(() => { const c = Object.assign(document.createElement('canvas'), { width: 900, height: 700 }), x = c.getContext('2d'); x.fillStyle = '#eef'; x.fillRect(0, 0, 900, 700); x.fillStyle = '#245'; x.fillRect(90, 90, 200, 120); return c.toDataURL('image/png'); })).split(',')[1], 'base64');
        const pictureFile = { name: 'nometne.png', mimeType: 'image/png', buffer: picture };
        await pc.getByRole('button', { name: 'Jauna karte', exact: true }).click(); const dialog = pc.getByRole('dialog');
        await dialog.locator('input[type=text], input:not([type])').first().fill('Nometnes plāns'); await dialog.locator('select').first().selectOption('file'); await dialog.locator('input[type=file]').setInputFiles(pictureFile);
        await dialog.getByRole('button', { name: 'Izveidot', exact: true }).click(); await pc.locator('.map-canvas').waitFor(); const mapId = await pc.evaluate(() => location.hash.slice(1).split('/')[0]);
        assert.equal(await pc.evaluate(() => routeMapSetups.addPreset('Datora profils', { scale: { scale: 25000 } }) || routeMapSetups.addPreset('Datora profils', Object.fromEntries(['scale', 'grid', 'reader'].map(k => [k, 25000])))), true);
        await home(pc); await sync(pc);

        // ---------- The phone gets all of it ----------
        await connect(phone, false); let all = await settle(pc, phone); const n = kinds(all);
        for (const kind of ['master', 'routecards', 'map', 'map-pub', 'map-setups', 'go-course', 'go-issue', 'go-results', 'lab-lead:task']) assert.ok(n[kind] > 0, 'on the phone: ' + kind + ' ' + JSON.stringify(n));
        console.log('Every module from the computer is on the phone: ok ' + JSON.stringify(n));
        await phone.goto(site + 'routelab-lead/'); await phone.getByText('Mēroga darbs').first().waitFor();
        await phone.goto(site + 'routego/'); await phone.locator('#main, main').first().waitFor(); assert.match(await phone.locator('body').innerText(), /distanc/i);
        await phone.goto(site + 'routecards/?view=editor'); await phone.waitForFunction(() => typeof page === 'string' && !document.body.classList.contains('starting')); assert.ok(await phone.evaluate(() => Object.values(workspace.tasks).some(r => r.title === 'Datora kartīte')));
        console.log('The modules open them there: ok');

        // ---------- Map files stay on the device: the phone says so, keeps the points and takes the file back ----------
        await phone.goto(site + 'routemap/#' + mapId); await phone.locator('.map-lost').waitFor(); assert.match(await phone.locator('.map-lost').innerText(), /nometne\.png/);
        const attach = async file => { await phone.locator('.map-lost button').click(); await phone.getByRole('dialog').locator('input[type=file]').setInputFiles(file); await phone.getByRole('dialog').getByRole('button', { name: 'Pievienot', exact: true }).click(); };
        await attach({ ...pictureFile, buffer: Buffer.concat([picture.subarray(0, 60), Buffer.from([1, 2]), picture.subarray(62)]) }); await phone.getByRole('dialog').getByText(/cits fails/).waitFor(); await phone.getByRole('dialog').getByRole('button', { name: 'Atcelt' }).click();
        // The file made by «Saglabāt failā» on the computer carries the exact picture.
        const packed = await pc.goto(site + 'routemap/#' + mapId).then(() => pc.evaluate(async id => { const p = routeMapStore.create({ storage: localStorage }).get(id); return (await routeMapFile.pack(p, await routeMapAssets.get(p.source.assetId))).text(); }, mapId));
        await attach({ name: 'plans.routemap', mimeType: 'application/json', buffer: Buffer.from(packed) }); await phone.locator('.map-lost').waitFor({ state: 'detached' });
        assert.equal(await phone.evaluate(() => routeMapStore.create({ storage: localStorage }).list().filter(x => x.value?.name === 'Nometnes plāns').length), 1, 'the map is not doubled');
        console.log('A map file: missing is said, another file refused, the right one attached: ok');

        // ---------- Without a connection, different modules on each device ----------
        await home(pc); await home(phone); await settle(pc, phone); await Promise.all([pc, phone].map(p => p.context().setOffline(true)));
        const store = (page, work) => page.evaluate(new Function('arg', 'const maps = routeMapStore.create({ storage: localStorage }); ' + work), mapId);
        await store(pc, "const d = maps.get(arg); d.name = 'No datora'; maps.save(d)");
        await phone.evaluate(() => { const go = routeGoStore.create(localStorage), c = go.courses().find(x => x.value).value; c.name = 'Telefona distance'; go.save(c); const s = JSON.parse(localStorage.getItem('route-suite:v1:map-setups')); s.presets.push({ ...s.presets[0], id: 'tel', name: 'Telefona profils' }); localStorage.setItem('route-suite:v1:map-setups', JSON.stringify(s)); });
        await sync(pc); assert.match(await label(pc), /Bezsaistē|savienojum/);
        await Promise.all([pc, phone].map(p => p.context().setOffline(false))); all = await settle(pc, phone); const text = JSON.stringify([...all]);
        for (const x of ['No datora', 'Telefona distance', 'Telefona profils', 'Datora profils']) assert.ok(text.includes(x), x);
        console.log('Offline on both, different modules, everything kept: ok');

        // ---------- The same map on both: the leader is asked; an editor left open cannot overwrite the choice ----------
        const studio = await pc.context().newPage(); studio.on('pageerror', e => errors.push(e.message)); await studio.goto(site + 'routemap/#' + mapId); await studio.locator('.map-canvas').waitFor();
        await Promise.all([pc, phone].map(p => p.context().setOffline(true)));
        const held = await store(pc, "const d = maps.get(arg); d.name = 'Datora variants'; return maps.save(d)"); await store(phone, "const d = maps.get(arg); d.name = 'Telefona variants'; maps.save(d)");
        await phone.context().setOffline(false); await sync(phone); await pc.context().setOffline(false); await home(pc, '#settings'); await sync(pc); await pc.locator('#drive-conflicts').waitFor(); assert.match(await pc.locator('#drive-conflicts').innerText(), /Karte «(Datora|Telefona) variants»/);
        await pc.locator('#drive-keeptheirs').click(); await out(pc, 'Sinhronizēts'); await settle(pc, phone);
        const late = await studio.evaluate(d => { const maps = routeMapStore.create({ storage: localStorage }), now = maps.get(d.id); d.name = 'Vecā cilne'; try { maps.save(d); return 'saved'; } catch (e) { return [e.code, now.revision === d.revision]; } }, held);
        assert.deepEqual(late, ['conflict', true], 'the same revision number with other content is not overwritten');
        const wasCourse = await pc.evaluate(() => { const go = routeGoStore.create(localStorage), c = go.courses().find(x => x.value).value, other = { ...c, updated: '2020-01-01T00:00:00.000Z', name: 'Cits' }; try { go.save(other); return 'saved'; } catch (e) { return e.code; } }); assert.equal(wasCourse, 'conflict');
        await studio.close(); console.log('The same map on both devices: asked, an open editor does not undo the choice: ok');

        // ---------- A copy from a newer version: said plainly, nothing is touched ----------
        await phone.evaluate(() => { const keys = instructorBackup.permitted; localStorage.setItem('route-suite:v1:master', localStorage.getItem('route-suite:v1:master')); return !!keys; });
        const before = JSON.stringify(await entries(pc)), fresh = await device(drive, big);
        await fresh.goto(site + '#settings'); await fresh.close();
        const future = await phone.context().newPage(); toDrive(future); await future.route(/\/(backup|sync)\.js/, async route => { const r = await route.fetch(); route.fulfill({ response: r, body: (await r.text()).replaceAll("id === 'card-templates' ||", "id === 'card-templates' || id === 'nakotne' ||").replace("if (id === 'appearance') {", "if (id === 'nakotne') return; if (id === 'appearance') {") }); });
        await future.goto(site + '#settings'); await connect(future, false); await future.evaluate(() => localStorage.setItem('route-suite:v1:nakotne', '{}')); await sync(future);
        await sync(pc); await out(pc, 'jaunāka RouteMaster versija'); assert.equal(JSON.stringify(await entries(pc)), before); await future.close();
        console.log('A newer version on the other device: explained, data untouched: ok');

        // ---------- Google refuses the app itself: the unticked permission or a switched off Drive API ----------
        const refused = await device(createDrive(), big); await refused.route('https://www.googleapis.com/drive/**', route => route.fulfill({ status: 403, headers: { 'access-control-allow-origin': '*' }, json: { error: { errors: [{ reason: 'insufficientPermissions' }] } } }));
        await refused.goto(site + '#settings'); await refused.locator('#drive-connect').click(); await out(refused, 'Turpini'); await refused.locator('#drive-connect').click(); await out(refused, 'piekļuvi lietotnes datiem');

        // ---------- Moving from the older public version through the same Drive account ----------
        if (older) {
            const shared = createDrive(), old = await device(shared, big), now = await device(shared, small);
            await connect(old, true, older); await old.goto(older + 'routecards/?view=editor'); await old.waitForFunction(() => typeof page === 'string' && !document.body.classList.contains('starting'));
            await old.evaluate(async () => { await createTask(false, true); title = 'Vecā kartīte'; refs = sampleRefs(8).slice(0, 2); saveWorkspace(); const m = routeSuite.read('master') || { groups: [], activities: [], people: [], final: {} }; m.groups.push({ id: 'veca', name: 'Vecā grupa' }); routeSuite.write('master', m); });
            await home(old, '#overview', older); await sync(old); await connect(now, false); all = await settle(old, now); assert.ok(JSON.stringify([...all]).includes('Vecā kartīte') && JSON.stringify([...all]).includes('Vecā grupa'));
            console.log('From the older version to the new one: ok');
            await now.evaluate(() => localStorage.setItem('route-suite:v1:map-setups', '{"v":1,"readers":[],"presets":[]}')); await sync(now); const kept = JSON.stringify(await entries(old)); await home(old, '#settings', older); await sync(old);
            console.log('The older version afterwards says: ' + await label(old)); assert.equal(JSON.stringify(await entries(old)), kept, 'the older device loses nothing');
            await old.evaluate(() => { const m = routeSuite.read('master'); m.groups.push({ id: 'velak', name: 'Vēlāk vecajā' }); routeSuite.write('master', m); });
            // The same device after the update: its storage goes on under the new version.
            const moved = await old.evaluate(() => Object.entries(localStorage)), base = await old.evaluate(() => new Promise(done => { const r = indexedDB.open('route-suite-sync', 1); r.onsuccess = () => { const q = r.result.transaction('states').objectStore('states').getAll(); q.onsuccess = () => done(q.result); }; }));
            const updated = await device(shared, big); await updated.goto(site + '#settings');
            await updated.evaluate(async ([items, states]) => { localStorage.clear(); for (const [k, v] of items) localStorage.setItem(k, v); await new Promise(done => { const r = indexedDB.open('route-suite-sync', 1); r.onupgradeneeded = () => r.result.createObjectStore('states', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => { const tx = r.result.transaction('states', 'readwrite'); for (const s of states) tx.objectStore('states').put(s); tx.oncomplete = () => { r.result.close(); done(); }; }; }); }, [moved, base]);
            await old.context().close(); await updated.goto('about:blank'); await connect(updated, false); all = await settle(updated, now); assert.ok(JSON.stringify([...all]).includes('Vēlāk vecajā') && all.has(P + 'map-setups'));
            console.log('After updating that device everything is joined: ok');
        }
        assert.deepEqual(errors, []); console.log('sync-modules: OK');
    } catch (error) {
        for (const c of contexts) for (const p of c.pages()) console.log(await p.evaluate(() => [location.href, document.querySelector('header.top .route-cloud')?.getAttribute('aria-label'), document.querySelector('#drive output')?.textContent, document.querySelector('dialog[open]')?.innerText?.slice(0, 200)]).catch(() => 'closed'));
        console.log(errors); throw error;
    } finally { for (const c of contexts) await c.close().catch(() => { }); }
};
if (require.main === module) runAlone(module.exports);
