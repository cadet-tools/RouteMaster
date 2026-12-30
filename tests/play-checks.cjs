'use strict';
// RoutePlay robežgadījumi, ko `play-flow` neiziet (Issue 100, B07 un B08 datora daļa): GPS atzīme pati tikai ar vadītāja atļauju, vājš signāls un paiešana garām,
// liegts GPS un kamera, sods par kavēšanu, rezultāta kods bez interneta un tā atkārtota saņemšana, izvēles rūtiņu nosaukumi. Būve: ROUTE_MAP=1 ROUTE_PLAY_DEMO=1 un īstais dzinējs. Izdomāti dati.
const assert = require('node:assert/strict');
const { createServer, runAlone } = require('./remote-server.cjs');
module.exports = async ({ browser, site }) => {
    const errors = [], server = createServer(), play = site + 'routeplay/';
    const open = async options => {
        const context = await browser.newContext({ acceptDownloads: true, ...options }); context.setDefaultTimeout(+process.env.GO_WAIT || 15000); await server.mock(context);
        const page = await context.newPage(); page.on('pageerror', e => errors.push(page.url().slice(0, 90) + ' ' + e.message)); return page;
    };
    const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
    // GPS ar skaidru mērījumu secību: katrs `gps(...)` ir viens mērījums.
    const sensor = () => {
        const watchers = new Set(); let last = null; const answer = f => last && f({ coords: { latitude: last[0], longitude: last[1], accuracy: last[2] }, timestamp: Date.now() });
        window.gps = (...to) => { last = to; watchers.forEach(answer); };
        Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition(f) { watchers.add(f); setTimeout(answer, 20, f); return f; }, clearWatch(f) { watchers.delete(f); }, getCurrentPosition(f) { setTimeout(answer, 20, f); } } });
    };
    const stored = (page, id) => page.evaluate(id => JSON.parse(localStorage.getItem('routemaster:routego:v1:run:' + id)), id);

    // ---- Vadītājs: paraugi, kartes faili un izvēļu nosaukumi
    const leader = await open({ viewport: { width: 1366, height: 900 } });
    await leader.goto(play + 'demo/'); await leader.locator('[data-demo=prepare]').click(); await leader.locator('[data-demo-start=full]').waitFor({ timeout: 60000 });
    const item = async kind => {
        const [file] = await Promise.all([leader.waitForEvent('download'), leader.locator(`[data-demo-map=${kind}]`).click()]), link = await leader.locator(`[data-demo-start=${kind}]`).getAttribute('href');
        const data = await leader.evaluate(kind => { const x = Object.keys(localStorage).filter(k => k.startsWith('route-suite:v1:go-issue:')).map(k => JSON.parse(localStorage.getItem(k))).find(x => x.course.id.startsWith('go-demo-play-' + kind)); return { id: x.id, course: x.course, task: x.task }; }, kind);
        for (const s of Object.values(data.course.secrets)) assert.ok(!link.includes(s.code) && !JSON.stringify(data.task).includes(s.code) && !JSON.stringify(data.task).includes(s.token), 'starta kodā nav KP kodu');
        return { ...data, link, file: await file.path(), sign: name => '#kp=' + data.course.id + '.' + data.course.secrets['p' + name].token, at: name => data.task.p[data.course.stops.findIndex(s => s.pointId === 'p' + name)].g };
    };
    const full = await item('full'), score = await item('score');
    assert.equal(full.task.r.autoGps, false, 'noklusējums ir atzīme ar roku'); assert.equal(score.task.r.autoGps, true);
    await leader.goto(site + 'routego/#' + full.course.id); await leader.locator('[data-tool-on=compass]').waitFor({ state: 'attached' }); await leader.evaluate(() => document.querySelectorAll('details').forEach(x => { x.open = true; }));
    for (const kind of ['data-tool-on', 'data-calc']) for (const box of await leader.locator(`[${kind}]`).all()) {
        const label = (await box.evaluate(x => x.parentElement.textContent)).trim(), named = leader.getByRole('checkbox', { name: label, exact: true }), id = await box.getAttribute(kind);
        assert.equal(await named.count(), 1, `${id}: rūtiņas nosaukums ir tikai «${label}»`); assert.equal(await named.getAttribute(kind), id);
        const was = await box.isChecked(); for (const want of [!was, was]) { await leader.locator(`[${kind}=${id}]`).focus(); await leader.keyboard.press('Space'); assert.equal(await leader.locator(`[${kind}=${id}]`).isChecked(), want, id + ' ar tastatūru'); }
    }
    const go = async (page, item, name, team) => {
        await page.goto(item.link); await page.locator('[data-run=name]').fill(name); if (team) await page.locator('[data-run=members]').fill('Viens'); await page.getByRole('button', { name: 'Tālāk' }).click();
        await page.locator('[data-run=mapfile]').waitFor(); assert.ok(await page.locator('[data-run=start]').isDisabled(), 'bez kartes nesāk'); await page.locator('input[type=file][accept*=json]').setInputFiles(item.file); await page.locator('[data-run=start]:enabled').waitFor({ timeout: 60000 });
    };

    // ---- Ar roku: arī ilgi stāvot pie punkta, GPS to tikai piedāvā
    const hand = await open(phone); await hand.addInitScript(sensor); await go(hand, full, 'Testa Roka'); await hand.locator('[data-run=start]').click(); await hand.getByText('Starts atzīmēts').waitFor();
    for (let i = 0; i < 9; i++) { await hand.evaluate(([a, b]) => gps(a, b, 5), full.at('31')); await hand.waitForTimeout(1100); }
    await hand.locator('[data-run=gps]').waitFor(); assert.equal((await stored(hand, full.id)).run.visits.length, 1, 'bez vadītāja atļaujas pati neatzīmē');
    // Rezultāts bez interneta: kods vadītājam, ko saņem divreiz un vēl pa internetu.
    await hand.context().setOffline(true); for (const n of ['31', '32']) await hand.goto(play + full.sign(n)); await hand.getByText('32 ir atzīmēts').waitFor();
    await hand.goto(play + full.sign('32')); await hand.getByText('Otrreiz to nepieskaita').waitFor(); await hand.goto(play + full.sign('33').replace(/[^.]+$/, x => [...x].reverse().join(''))); await hand.getByText('Šis kods nav no Jūsu distances').waitFor(); assert.equal((await stored(hand, full.id)).run.visits.length, 3);
    await hand.locator('[data-run=retire]').click(); await hand.getByRole('dialog').getByRole('button', { name: 'Beigt agrāk' }).click(); await hand.getByRole('heading', { name: 'Distance beigta agrāk' }).waitFor(); const result = await hand.locator('[data-run=copy]').getAttribute('data-link');
    await leader.goto(site + 'routego/#issue/' + score.id); await leader.getByRole('link', { name: 'Saņemt rezultātu' }).click(); await leader.locator('#intake [name=code]').waitFor(); assert.match(leader.url(), /#inbox$/); await leader.goBack(); await leader.getByRole('link', { name: 'Saņemt rezultātu' }).waitFor(); await leader.goForward(); await leader.locator('#intake [name=code]').waitFor();
    const rows = () => leader.evaluate(id => { const x = JSON.parse(localStorage.getItem('route-suite:v1:go-results:' + id)); return x.results.map(r => [JSON.stringify(r).includes('Testa Roka'), r.other?.length || 0]).filter(r => r[0]).map(r => r[1]); }, full.id);
    const cut = result.length - 60, broken = result.slice(0, cut) + (result[cut] === 'A' ? 'B' : 'A') + result.slice(cut + 1);
    await leader.locator('#intake [name=code]').fill(broken); await leader.locator('#intake button').first().click(); await leader.locator('#intake-status[data-state=error]').waitFor(); assert.deepEqual(await rows().catch(() => []), [], 'bojātu kodu nepieņem');
    for (let i = 0; i < 2; i++) { await leader.locator('#intake [name=code]').fill(result); await leader.locator('#intake button').first().click(); await leader.getByText(/Testa Roka/).first().waitFor(); await leader.waitForTimeout(700); assert.deepEqual(await rows(), [0], 'viens rezultāts pēc ' + (i + 1) + '. reizes'); }
    await hand.context().setOffline(false); await hand.reload(); await hand.getByText(/Rezultāts nosūtīts|Vadītājs rezultātu ir saņēmis/).first().waitFor(); await leader.waitForTimeout(6000); assert.deepEqual(await rows(), [0], 'internetā nosūtītais to nedubulto');

    // ---- Automātiski: vājš signāls un paiešana garām neatzīmē; stāvēšana atzīmē vienreiz
    const auto = await open(phone); await auto.addInitScript(sensor); await go(auto, score, 'Testa Automāts', true); await auto.locator('[data-run=start]').click(); await auto.getByText('Starts atzīmēts').waitFor();
    const visits = async () => (await stored(auto, score.id)).run.visits, p = score.at('32'), fixes = async (n, accuracy, north = 0) => { for (let i = 0; i < n; i++) { await auto.evaluate(x => gps(...x), [p[0] + north / 111320, p[1], accuracy]); await auto.waitForTimeout(1100); } };
    await fixes(9, 60); await auto.getByText('GPS signāls ir vājš').waitFor(); assert.equal((await visits()).length, 1, 'ar vāju signālu neatzīmē');
    await fixes(2, 5); await fixes(3, 5, 55); await fixes(2, 5); assert.equal((await visits()).length, 1, 'garāmejot neatzīmē');
    await fixes(9, 5); await auto.getByText('32 ir atzīmēts').waitFor(); await fixes(4, 5); assert.deepEqual((await visits()).map(v => [v.method, !!v.auto]), [['button', false], ['gps', true]]);
    // Sods: starts pirms 34 minūtēm, laiks ir 30.
    await auto.goto('about:blank'); await auto.goto(play + 'demo/'); await auto.evaluate(id => { const k = 'routemaster:routego:v1:run:' + id, x = JSON.parse(localStorage.getItem(k)); x.run.started -= 34 * 60000; localStorage.setItem(k, JSON.stringify(x)); }, score.id);
    await auto.goto(play + score.sign('33')); await auto.locator('.play-action').waitFor(); await auto.locator('[data-action=done]').click(); await auto.goto(play + score.sign('F')); await auto.getByRole('dialog').getByRole('button', { name: 'Beigt' }).click(); await auto.getByRole('heading', { name: 'Distance pabeigta' }).waitFor(); await auto.getByText('Rezultāts nosūtīts').waitFor();
    const late = (await stored(auto, score.id)), got = await auto.evaluate(({ task, run }) => { const c = routeGoModel.clock(task, run, 0); return Math.ceil((c.net - task.r.durationMin * 60) / 60); }, late);
    assert.ok(got >= 4 && got <= 7, 'kavējums ' + got);
    await leader.goto(site + '#results'); await leader.locator('#go-results').getByText('Testa Automāts').waitFor({ timeout: 60000 });
    await leader.goto(site + 'routego/#' + score.course.id + '/results'); const row = leader.locator('.go-board tbody tr', { hasText: 'Testa Automāts' }); await row.waitFor({ timeout: 60000 });
    assert.ok((await row.innerText()).includes(50 - got * score.task.r.penalty + '/90'), 'sods par katru iesākto minūti: ' + await row.innerText());

    // ---- Liegts GPS un nav kameras: paliek rakstītais kods
    const bare = await open(phone); await bare.addInitScript(() => { Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition(_, bad) { setTimeout(bad, 20, { code: 1 }); return 1; }, clearWatch() {}, getCurrentPosition(_, bad) { setTimeout(bad, 20, { code: 1 }); } } }); navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('x', 'NotAllowedError'); }; });
    await go(bare, full, 'Testa Kods'); await bare.locator('[data-run=camera]').click(); await bare.getByText('Varēsiet lietot rakstīto kodu zem QR').waitFor(); await bare.getByText('Telefons nedod piekļuvi vietai').waitFor(); await bare.locator('[data-run=start]').click();
    await bare.locator('[data-run=code]').click(); await bare.locator('.go-code-input').fill(full.course.secrets.p31.code); await bare.getByRole('button', { name: 'Atzīmēt', exact: true }).click(); await bare.getByText('31 ir atzīmēts').waitFor();
    // Dalībnieka lapā katrai vadīklai ir savs īss nosaukums.
    for (const tab of ['course', 'map', 'compass', 'calc']) {
        await bare.locator(`[data-tab=${tab}]`).click(); await bare.waitForTimeout(400);
        const bad = await bare.evaluate(() => [...document.querySelectorAll('button,a[href],input,select,textarea')].filter(x => x.offsetParent && x.type !== 'file').map(x => [x.outerHTML.slice(0, 90), (x.getAttribute('aria-label') || document.getElementById(x.getAttribute('aria-labelledby'))?.textContent || [...x.labels || []].map(l => l.textContent).join(' ') || x.title || (/^(BUTTON|A)$/.test(x.tagName) ? x.textContent : '')).trim()]).filter(([, name]) => !name || name.length > 90));
        assert.deepEqual(bad, [], tab + ': vadīklas bez skaidra nosaukuma');
    }
    assert.deepEqual(errors, []);
    console.log('play-checks: OK');
};
if (require.main === module) runAlone(module.exports);
