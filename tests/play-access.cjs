'use strict';
// RoutePlay dalībnieks bez Google konta un licences (standarts V1.2, S13 un S14): lapa neko neprasa un nesazinās ne ar Google, ne licenču serveri; distanci sāk un nodod arī tad,
// kad vadītāja licence pēc izdošanas ir beigusies, apturēta vai atsaukta; vadītājs rezultātu saņem. Tajā pašā pārlūkā mainīts vadītāja konts iesākto distanci neskar.
//   node tests/play-access.cjs <vietne>      būve ar ROUTE_PLAY_DEMO=1; licenču daļa darbojas kopīgajā būvē ar ROUTE_LICENCES=enforce, citur to izlaiž un pasaka.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { createServer, runAlone } = require('./remote-server.cjs');
const KEY = 'route-suite:license:v1', OWNER = 'route-suite:license:owner', RUN = 'routemaster:routego:v1:run:';
module.exports = async ({ browser, site }) => {
    const errors = [], server = createServer(), origin = new URL(site).origin, made = fs.existsSync(path.join(__dirname, 'licence-seed.cjs')) ? await require('./licence-seed.cjs').maker() : null;
    const open = async (options, asked) => {
        const c = await browser.newContext({ serviceWorkers: 'block', ...options }); c.setDefaultTimeout(+process.env.GO_WAIT || 20000); await server.mock(c); await server.mock({ route: (_, answer) => c.route('**/server/exec', answer) }); await c.route(/\/licences\/|accounts\.google\.com/, r => r.fulfill({ status: 503, json: { error: 'not-ready' } }));
        await c.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'serviceWorker', { configurable: true, get: () => undefined }); delete Navigator.prototype.serviceWorker; }); // Bez tā gatavība gaida 20 s; bezsaisti pārbauda play-resilience.
        if (asked) c.on('request', r => asked.push(r.url())); const page = await c.newPage(); page.on('pageerror', e => errors.push(e.message)); return page;
    };
    const lead = await open({ viewport: { width: 1280, height: 900 } }), DAY = 86400, now = () => Math.floor(Date.now() / 1000);
    await lead.goto(site + 'routeplay/demo/'); const licence = async (state, ends = null) => { const entry = await made.entry(made.claims(state, ends)); await lead.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, entry]); };
    if (made) await licence('licence', now() + DAY);
    await lead.goto(site + 'routego/'); const joint = await lead.evaluate(() => typeof routeLicence !== 'undefined');
    await lead.goto(site + 'routeplay/demo/'); await lead.locator('[data-demo=prepare]').click(); await lead.locator('[data-demo-start=old]').waitFor({ timeout: 60000 });
    const issue = await lead.evaluate(() => routeGoStore.create(localStorage).issues().find(x => x.course.id.startsWith('go-demo-play-old'))), start = await lead.locator('[data-demo-start=old]').getAttribute('href'), sign = name => '#kp=' + issue.course.id + '.' + issue.course.secrets['p' + name].token;
    const begin = async (page, name) => { await page.goto(start); await page.locator('[data-run=name]').fill(name); await page.getByRole('button', { name: 'Tālāk' }).click(); await page.locator('[data-run=start]:enabled').click({ timeout: 60000 }); await page.getByText('Starts atzīmēts').waitFor(); };
    const mark = async (page, name) => { await page.evaluate(h => { location.hash = h; }, sign(name)); }, end = async page => { await mark(page, '31'); await page.getByText('31 ir atzīmēts').waitFor(); await mark(page, '32'); await page.getByText('32 ir atzīmēts').waitFor(); await mark(page, 'F'); await page.getByRole('heading', { name: 'Distance pabeigta' }).waitFor(); await page.getByText('Rezultāts nosūtīts').waitFor(); };
    const arrived = async name => { await lead.goto(site + '#inbox'); await lead.getByText(new RegExp(name + ' · 100%')).first().waitFor({ timeout: 30000 }); };

    // Kopīgajā testa adresē vadītāja lapas saņem `routeShare`; arī paraugu saitei jānes dalībnieka atļauja.
    const shared = await lead.context().newPage(); await shared.addInitScript(() => { window.routeShare = u => { const x = new URL(u); x.searchParams.set('ieeja', '12345-a'); return x.href; }; }); await shared.goto(site + 'routeplay/demo/');
    for (const a of await shared.locator('[data-demo=old] a[href*="task="]').evaluateAll(all => all.map(x => x.href))) assert.match(a, /\/\?ieeja=12345-a#go=1&task=/); assert.equal(await shared.locator('[data-demo=old] a[href*="ieeja="]').count(), 2); await shared.close();
    // Tukšs telefons: ne konta, ne licences, ne sveša pieprasījuma.
    const plain = async (name) => {
        const asked = [], page = await open({ viewport: { width: 390, height: 844 }, hasTouch: true }, asked); await begin(page, name); await end(page);
        assert.deepEqual(asked.filter(u => !/^(data|blob):/.test(u) && new URL(u).origin !== origin && !/script\.google\.com\/macros/.test(u)), [], 'sveši pieprasījumi'); assert.deepEqual(asked.filter(u => /licen[cs]e|gsi\/client/.test(u)), []);
        assert.equal(await page.evaluate(() => typeof routeLicence), 'undefined'); assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter(k => /licen[cs]e|drive/.test(k))), []); assert.doesNotMatch(await page.locator('body').innerText(), /licenc|Google|pieslēdz/i); await page.context().close();
    };
    await plain('Bez konta'); await arrived('Bez konta');
    if (joint) {
        // Saite izdota ar derīgu licenci; dalībnieks sāk pēc tās beigām.
        for (const [state, name, ends] of [['ended', 'Pēc beigām', now() - 60], ['suspended', 'Pēc apturēšanas'], ['revoked', 'Pēc atsaukšanas']]) { await lead.goto(site + 'routeplay/demo/'); await licence(state, ends); await plain(name); await arrived(name); await lead.goto(site + 'routego/#issue/' + issue.id); await lead.getByText(name).first().waitFor(); }
        // Viens pārlūks: iesākta distance un vadītāja konta maiņa vai izrakstīšanās.
        const both = await lead.context().newPage(); both.on('pageerror', e => errors.push(e.message)); await begin(both, 'Tajā pašā pārlūkā'); await mark(both, '31'); await both.getByText('31 ir atzīmēts').waitFor();
        await lead.evaluate(([k, o]) => { localStorage.removeItem(k); localStorage.setItem(o, JSON.stringify({ id: 'f'.repeat(32), who: 'cits' })); }, [KEY, OWNER]); await both.reload(); await both.locator('.play-next b', { hasText: '32' }).waitFor(); assert.equal(await both.evaluate(k => JSON.parse(localStorage.getItem(k)).run.visits.length, RUN + issue.id), 2);
        await mark(both, '32'); await both.getByText('32 ir atzīmēts').waitFor(); await mark(both, 'F'); await both.getByText('Rezultāts nosūtīts').waitFor();
    }
    assert.deepEqual(errors, []);
    console.log('play-access: OK (' + (joint ? 'ar licencēm' : 'šajā būvē licenču nav') + ')');
};
if (require.main === module) runAlone(module.exports);
