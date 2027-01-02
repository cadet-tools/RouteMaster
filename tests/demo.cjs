'use strict';
// The demonstration address `demo/` (docs/ACCOUNTS-LICENSING.md, section 5): the sample opens in every module, everything can be pressed, and
// neither the leader's own work in the same browser nor any server notices it.
//   node tests/demo.cjs <site built with ROUTE_LICENCES=enforce> [public site]
const assert = require('node:assert/strict');
const { runAlone } = require('./remote-server.cjs');
module.exports = async ({ browser, site, publicSite = /^http/.test(process.argv[3] || '') ? process.argv[3] : '' }) => {
    const errors = [], outside = [], contexts = [], demo = site + 'demo/', shots = process.env.DEMO_SHOTS;
    const device = async options => { const ctx = await browser.newContext({ locale: 'lv-LV', viewport: { width: 1280, height: 860 }, ...options }); contexts.push(ctx); ctx.setDefaultTimeout(15000); await ctx.addInitScript(() => { try { Object.getPrototypeOf(window); } catch { } });
        ctx.on('request', r => { const u = new URL(r.url()); if (/^http/.test(u.protocol) && (u.origin !== new URL(site).origin && /google|script/.test(u.hostname) || /^\/(server|licences)\//.test(u.pathname)) && (r.frame().url().startsWith(demo))) outside.push(r.url()); }); return ctx; };
    const open = async (ctx, path) => { const page = await ctx.newPage(); page.on('pageerror', e => errors.push(path + ': ' + e.message)); await page.goto(demo + path); return page; };
    const real = page => page.evaluate(() => { const f = document.createElement('iframe'); f.src = 'about:blank'; document.body.append(f); const s = f.contentWindow.localStorage, all = Object.fromEntries(Object.entries(s)); f.remove(); return all; });
    const begin = async page => { await page.goto(demo + 'start.html'); await page.locator('#begin').click(); await page.waitForURL(demo); await page.locator('.hero').waitFor(); };
    const shot = async (page, name) => { if (shots) await page.screenshot({ path: shots + '/' + name + '.png' }); };
    const parts = {
        async apart() {
            if (publicSite) { const ctx = await device(), r = await ctx.request.get(publicSite + 'demo/start.html'); assert.equal(r.status(), 404, 'the public build has no demonstration'); }
            // The leader has own work in this browser first.
            const ctx = await device(), own = await ctx.newPage(); await require('./licence-seed.cjs').seed(ctx); await own.addInitScript(() => sessionStorage.setItem('route-suite:entry', '{"mode":"local"}')); await own.goto(site + '#groups'); await own.locator('#group [name=name]').fill('Mana īstā grupa'); await own.locator('#group button').click(); await own.getByText('Mana īstā grupa').first().waitFor(); const before = await own.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => !/devlog/.test(k)).sort()));
            // No page opens without a start, also not a deep one.
            for (const path of ['', 'routecards/', 'routego/run/']) { const page = await open(ctx, path); await page.waitForURL(demo + 'start.html'); await page.close(); } assert.equal(await own.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => !/devlog/.test(k)).sort())), before, 'a page that leads away writes nothing');
            const page = await open(ctx, 'start.html'); await page.getByText('Viss paraugs ir izdomāts').waitFor(); await shot(page, 'start'); await begin(page); assert.ok(!(await page.locator('#main').innerText()).includes('Mana īstā grupa')); await shot(page, 'overview');
            await page.goto(demo + '#groups'); await page.getByText('1. vads').first().waitFor(); assert.ok(!(await page.locator('#main').innerText()).includes('Mana īstā grupa')); await page.locator('#group [name=name]').fill('Demo grupa'); await page.locator('#group button').click(); await page.getByText('Demo grupa').first().waitFor();
            const mine = entries => JSON.stringify(Object.entries(entries).filter(([k]) => !/^route-demo|devlog/.test(k)).sort()); const now = mine(await real(page)); assert.equal(now, before, 'the own work has not changed'); await own.reload(); await own.getByText('Mana īstā grupa').first().waitFor(); assert.ok(!(await own.locator('#main').innerText()).includes('Demo grupa'));
            // Two pages of the demonstration hear each other, the own page does not.
            const second = await open(ctx, '#groups'); await second.getByText('Demo grupa').first().waitFor(); await page.locator('#group [name=name]').fill('Otra demo'); await page.locator('#group button').click(); await second.getByText('Otra demo').first().waitFor(); await second.close();
            // Databases and the offline copies are apart too.
            assert.deepEqual(await own.evaluate(async () => (await indexedDB.databases()).map(d => d.name).filter(n => n.startsWith('route-demo:')).length > 0 && !!(await navigator.serviceWorker.getRegistrations()).every(r => !r.scope.includes('/demo/'))), true);
            // Files, Google, settings.
            await page.goto(demo + '#data'); await page.locator('#export').click(); await page.getByText('Demonstrācijā failus nesaglabā').waitFor(); await page.goto(demo + '#settings'); await page.locator('#master-profile').waitFor(); assert.equal(await page.locator('#drive').count() + await page.locator('#licence').count(), 0);
            // The ways on: again, out.
            await page.locator('.route-demo-mark button').first().click(); await shot(page, 'mark'); await page.getByRole('button', { name: 'Sākt demonstrāciju no jauna' }).click(); await page.waitForURL(demo); await page.locator('.hero').waitFor(); await page.goto(demo + '#groups'); await page.getByText('1. vads').first().waitFor(); assert.equal(await page.getByText('Demo grupa').count(), 0);
            await page.locator('.route-demo-mark button').first().click(); await page.getByRole('button', { name: 'Beigt demonstrāciju' }).click(); await page.waitForURL(site); assert.ok(!Object.keys(await real(page)).some(k => k.startsWith('route-demo')), 'nothing of it is left'); assert.equal(await page.evaluate(async () => (await indexedDB.databases()).filter(d => d.name.startsWith('route-demo')).length), 0); assert.equal(await own.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => !/devlog/.test(k)).sort())), before);
            // A day later it has ended by itself.
            await begin(page); await page.evaluate(() => { const f = document.createElement('iframe'); document.body.append(f); f.contentWindow.localStorage.setItem('route-demo-active', String(Date.now() - 25 * 36e5)); f.remove(); }); await page.goto(demo + 'routemap/'); await page.waitForURL(demo + 'start.html'); console.log('Apart from the own work, no files, again, out, a day: ok');
        },
        async modules() {
            const ctx = await device(), page = await open(ctx, 'start.html'); await begin(page);
            const see = async (path, ...texts) => { await page.goto(demo + path); for (const t of texts) await page.getByText(t).filter({ visible: true }).first().waitFor(); await page.waitForTimeout(300); await shot(page, 'm-' + path.replace(/\W+/g, '-')); };
            await see('#activities', 'Orientēšanās nodarbība'); await see('#results', 'Alise Bērza', 'Zane Vītola'); await see('routecards/?view=tasks', 'Maršruts ar karti'); await see('routecheck/?view=review', 'Elza Egle'); await see('routemap/', 'izdomāta karte'); await see('routego/', '1. Pilnā distance'); await see('routelab-lead/', 'Azimuts un koordinātas'); await see('routelab/', 'Tēmas'); await see('routetools/', 'Kompass');
            // New work can be tried without a question: a map, a course from it, its issued version with results, the participant's page.
            await page.goto(demo + 'routemap/'); await page.getByRole('link', { name: /izdomāta karte/ }).first().click(); await page.locator('.map-canvas').waitFor(); await page.waitForTimeout(800); assert.ok(await page.evaluate(() => [...document.querySelectorAll('.map-canvas img, .map-canvas canvas')].some(x => (x.naturalWidth || x.width) > 100)), 'the picture of the map is there'); await shot(page, 'm-map');
            await page.goto(demo + 'routemap/'); await page.getByRole('button', { name: 'Jauna karte' }).click(); await page.getByRole('dialog').getByLabel('Nosaukums').fill('Izmēģinu'); await page.getByRole('button', { name: 'Izveidot', exact: true }).click(); await page.locator('.map-canvas').waitFor();
            await page.goto(demo + 'routego/'); const href = await page.locator('a', { hasText: 'Atvērt' }).first().getAttribute('href'); await page.goto(demo + 'routego/' + href + '/issue'); await page.locator('[data-go=issue]').click(); await page.waitForURL(/#issue\//); await page.locator('.go-link, .go-qr, svg, canvas').first().waitFor();
            await page.goto(demo + 'routecards/?view=editor'); await page.locator('[data-a=newTask]:visible').first().click(); await page.waitForTimeout(300); assert.equal(await page.locator('dialog.route-licence').count(), 0);
            // An issued link opens only in this browser: another device sees the first page.
            const link = await page.evaluate(() => Object.values(workspace.tasks).find(t => t.published)?.link || '') || demo + 'routewrite/#task=x'; const other = await device(), guest = await other.newPage(); await guest.goto(link); await guest.waitForURL(/demo\/start\.html/); console.log('Every module opens the sample and lets to try: ok');
        },
        async phone() {
            const ctx = await device({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: 'dark', locale: 'en-GB' }), page = await open(ctx, 'start.html'); await page.getByText('The whole sample is made up').waitFor(); await shot(page, 'phone-start'); await begin(page); await shot(page, 'phone-overview');
            for (const path of ['', '#results', 'routecards/?view=tasks', 'routecheck/?view=review', 'routemap/', 'routego/', 'routelab-lead/']) { await page.goto(demo + path); await page.waitForTimeout(700); await shot(page, 'phone-' + path.replace(/\W+/g, '-')); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path); assert.equal(await page.locator('.route-demo-mark button').innerText(), 'DEMO'); const text = await page.locator('main, #main').first().innerText(); assert.doesNotMatch(text, /vads|Paraugs|izdomāta/, path); }
            await page.goto(demo + '#results'); await page.getByText('Alice Birch').first().waitFor(); await page.locator('.route-demo-mark button').click(); await shot(page, 'phone-mark'); await page.getByRole('button', { name: 'Start the trial' }).click(); await page.waitForURL(site + '#settings'); console.log('Phone, English, dark: ok');
        }
    };
    try { const only = process.env.DEMO_PART; for (const [name, run] of Object.entries(parts)) if (!only || only.split(',').includes(name)) await run(); assert.deepEqual(errors, []); assert.deepEqual(outside, [], 'nothing goes to a server or Google'); console.log('demo: OK'); }
    finally { for (const c of contexts) await c.close().catch(() => { }); }
};
if (require.main === module) runAlone(module.exports);
