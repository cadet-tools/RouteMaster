'use strict';
// Pilna krātuve (Issue 100: «Sagatavot paraugus» un QuotaExceededError): nekas nepaliek pa pusei, kļūda ir saprotama un darbību var atkārtot.
// Vadītājam tas ir paraugu lapā, dalībniekam kartes failā un atzīmē. Krātuvi piepilda pa īstam. Būve: ROUTE_MAP=1 ROUTE_PLAY_DEMO=1 un īstais dzinējs. Izdomāti dati.
const assert = require('node:assert/strict');
const { createServer, runAlone } = require('./remote-server.cjs');
module.exports = async ({ browser, site }) => {
    const errors = [], server = createServer(), play = site + 'routeplay/', phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
    const open = async options => {
        const context = await browser.newContext({ acceptDownloads: true, ...options }); context.setDefaultTimeout(+process.env.GO_WAIT || 15000); await server.mock(context);
        const page = await context.newPage(); page.on('pageerror', e => errors.push(page.url().slice(0, 90) + ' ' + e.message)); return page;
    };
    // Atstāj brīvas tieši `free` zīmes; aizpildījums ir svešs ieraksts, ko neviens nedrīkst aiztikt.
    const fill = (page, free) => page.evaluate(free => {
        localStorage.removeItem('filler'); let s = '';
        for (let n = 1 << 23; n >= 1; n = Math.floor(n / 2)) try { localStorage.setItem('filler', s + 'x'.repeat(n)); s += 'x'.repeat(n); } catch { }
        localStorage.setItem('filler', s.slice(0, s.length - free));
    }, free), empty = page => page.evaluate(() => localStorage.removeItem('filler'));
    const all = page => page.evaluate(async () => { const o = {}; for (const k of Object.keys(localStorage).sort()) if (!/devlog|remote-inbox|inbox/.test(k)) o[k] = localStorage.getItem(k); return { o: JSON.stringify(o), pictures: (await routeMapAssets.keys()).length }; });
    // Atšķirību pasaka ar ierakstu nosaukumiem, nevis saturu: tajā ir kodi.
    const same = (a, b, text) => { const [x, y] = [a, b].map(v => JSON.parse(v.o)); assert.deepEqual([...new Set([...Object.keys(x), ...Object.keys(y)])].filter(k => x[k] !== y[k]), [], text); assert.equal(a.pictures, b.pictures, text); };
    const prepare = '[data-demo=prepare]', ready = (page, path = play + 'demo/') => page.goto(path).then(() => page.locator(prepare + ':enabled').waitFor());
    const fails = async (page, text) => { await page.locator(prepare).click(); await page.locator('[data-demo=problem]', { hasText: text }).waitFor(); assert.ok(await page.locator(prepare).isEnabled(), 'poga atkal ir aktīva'); assert.equal(await page.locator(prepare).innerText(), 'Mēģināt vēlreiz'); };

    // ---- Tukša ierīce, kurā vietas nav nemaz vai pietrūkst dažādās vietās
    const lead = await open({ viewport: { width: 1280, height: 900 } }); await ready(lead);
    for (const free of [0, 3000, 12000, 20000, 28000]) { await fill(lead, free); const before = await all(lead); await fails(lead, /nepietiek vietas[\s\S]*Nekas nav mainīts[\s\S]*Vietu aizņem: citi dati \d,\d MB/); same(await all(lead), before, 'nekas nepaliek pa pusei, brīvas ' + free); }
    if (process.env.PLAY_SHOTS) await lead.screenshot({ path: process.env.PLAY_SHOTS + '/play-krātuve.png' });
    assert.ok(await lead.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await empty(lead); await lead.locator(prepare).click(); await lead.locator('[data-demo-start=full]').waitFor({ timeout: 60000 }); assert.equal(await lead.locator('[data-demo=problem]').count(), 0);

    // ---- Paraugi jau ir: neveiksme tos nenodzēš, arī ja lapu aizver vidū
    const good = await all(lead), ids = o => Object.keys(JSON.parse(o)).filter(k => /go-issue/.test(k)).length; assert.equal(ids(good.o), 3);
    await lead.evaluate(() => { const put = Storage.prototype.setItem; let n = 0; Storage.prototype.setItem = function (k, v) { if (/go-results/.test(k) && !n++) throw new DOMException('x', 'QuotaExceededError'); return put.call(this, k, v); }; window.mend = () => { Storage.prototype.setItem = put; }; });
    await fails(lead, /nepietiek vietas/); same(await all(lead), good, 'iepriekšējie paraugi paliek'); assert.equal(await lead.locator('[data-demo-start=full]').count(), 1); await lead.evaluate(() => mend());
    await lead.evaluate(() => { const put = routeMapAssets.identify; routeMapAssets.identify = async () => { routeMapAssets.identify = put; throw Error('tīša kļūda'); }; }); await fails(lead, /Neizdevās: tīša kļūda/); same(await all(lead), good);
    for (const wait of [5, 60, 150]) { await ready(lead); await lead.locator(prepare).click(); await lead.waitForTimeout(wait); await lead.goto('about:blank'); await ready(lead); const now = await all(lead); assert.equal(ids(now.o), 3, 'aizverot lapu, ir vai nu vecie, vai jaunie paraugi'); assert.equal(await lead.locator('[data-demo-start]').count(), 3); }
    await lead.locator(prepare).dblclick().catch(() => {}); await lead.locator(prepare + ':enabled').waitFor(); assert.equal(ids((await all(lead)).o), 3, 'dubults klikšķis');

    // ---- Dalībnieks: kartes fails un atzīme pilnā telefonā
    const [file] = await Promise.all([lead.waitForEvent('download'), lead.locator('[data-demo-map=full]').click()]), link = await lead.locator('[data-demo-start=full]').getAttribute('href');
    const issue = await lead.evaluate(() => Object.keys(localStorage).filter(k => /go-issue:/.test(k)).map(k => JSON.parse(localStorage.getItem(k))).find(x => x.course.id.startsWith('go-demo-play-full')));
    const sign = name => play + '#kp=' + issue.course.id + '.' + issue.course.secrets['p' + name].token, stored = page => page.evaluate(id => JSON.parse(localStorage.getItem('routemaster:routego:v1:run:' + id)).run.visits.length, issue.id);
    const runner = await open(phone); await runner.goto(link); await runner.locator('[data-run=name]').fill('Testa Pilnais'); await runner.getByRole('button', { name: 'Tālāk' }).click(); await runner.locator('[data-run=mapfile]').waitFor();
    await runner.evaluate(() => { const real = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function () { throw new DOMException('x', 'QuotaExceededError'); }; window.mend = () => { IDBObjectStore.prototype.put = real; }; });
    await runner.locator('input[type=file][accept*=json]').setInputFiles(await file.path()); await runner.locator('.go-status.bad').getByText('nepietiek vietas').waitFor(); assert.ok(await runner.locator('[data-run=start]').isDisabled(), 'bez saglabātas kartes nesāk');
    await runner.evaluate(() => mend());
    await fill(runner, 9000); await runner.reload(); await runner.locator('[data-run=recheck]').waitFor({ timeout: 60000 }); await empty(runner); await runner.locator('[data-run=recheck]').click(); await runner.locator('[data-run=recheck]').waitFor({ state: 'detached' });
    await runner.locator('input[type=file][accept*=json]').setInputFiles([]); await runner.locator('input[type=file][accept*=json]').setInputFiles(await file.path()); await runner.locator('[data-run=start]:enabled').click({ timeout: 60000 }); await runner.getByText('Starts atzīmēts').waitFor();
    await fill(runner, 0); await runner.evaluate(hash => { location.hash = hash; }, new URL(sign('31')).hash); await runner.locator('[data-run=save-again]').waitFor(); await runner.locator('[data-run=save-now]').waitFor(); assert.ok(await runner.locator('[data-run=save-now]').evaluate(x => { const r = x.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'brīdinājumu redz, arī ja lapa ir ritināta'); if (process.env.PLAY_SHOTS) await runner.screenshot({ path: process.env.PLAY_SHOTS + '/play-nav-saglabats.png' }); assert.equal(await stored(runner), 1);
    await runner.locator('.play-next b', { hasText: '32' }).waitFor(); await runner.locator('[data-run=save-again]').click(); await runner.locator('[data-run=save-again]').waitFor(); assert.equal(await stored(runner), 1, 'vietas vēl nav');
    await empty(runner); await runner.locator('[data-run=save-now]').click(); await runner.locator('[data-run=save-again]').waitFor({ state: 'detached' }); assert.equal(await stored(runner), 2, 'atzīme nav pazudusi');
    await runner.reload(); await runner.locator('.play-next b', { hasText: '32' }).waitFor();
    assert.deepEqual(errors, []);
    console.log('play-storage: OK');
};
if (require.main === module) runAlone(module.exports);
