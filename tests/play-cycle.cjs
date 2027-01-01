'use strict';
// Pilnais cikls ar klikšķiem, neko neieliekot krātuvē: Studio karte no attēla, kalibrēšana ar dzinēju, punkti un maršruts → RouteGo distance, zīmes un izdošana →
// RoutePlay ar kartes failu, bez interneta un pēc pārlādes → rezultāts RouteMaster un tā apstiprināšana. Vēlākas izmaiņas kartē izdoto distanci nemaina.
// Būve: ROUTE_MAP=1 ROUTE_PLAY_DEMO=1 un īstais dzinējs. Izdomāti dati.
const assert = require('node:assert/strict');
const { createServer, runAlone } = require('./remote-server.cjs');
module.exports = async ({ browser, site }) => {
    const errors = [], server = createServer(), W = 1200, H = 900, shots = process.env.PLAY_SHOTS;
    const open = async options => {
        const context = await browser.newContext({ acceptDownloads: true, ...options }); context.setDefaultTimeout(+process.env.GO_WAIT || 15000); await server.mock(context);
        const page = await context.newPage(); page.on('pageerror', e => errors.push(page.url().slice(0, 90) + ' ' + e.message)); return page;
    };
    const look = async (page, name) => { assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ': horizontāla pārplūde'); if (shots) await page.screenshot({ path: shots + '/cycle-' + name + '.png' }); };
    const lead = await open({ viewport: { width: 1366, height: 768 } }), press = name => lead.getByRole('button', { name, exact: true }).click();

    // ---- RouteMaster: aktivitāte un grupa
    await lead.goto(site + '#activities'); await lead.locator('#activity [name=name]').fill('Pilnais cikls'); await lead.locator('#activity button[type=submit]').click(); await lead.waitForURL(/#activities\//);
    await lead.locator('#assign [name=newGroup]').fill('1. vads'); await lead.locator('#assign button[type=submit]').click(); await lead.locator('#give-card').waitFor();
    const at = await lead.evaluate(() => { const f = document.getElementById('give-card'); return { activity: f.dataset.activity, group: f.dataset.group }; });

    // ---- Studio: karte no attēla, punkti ar klikšķiem
    await lead.goto(site + 'routemap/?' + new URLSearchParams(at));
    const picture = Buffer.from(await lead.evaluate(([W, H]) => { const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'); g.fillStyle = '#e7f0dc'; g.fillRect(0, 0, W, H); g.strokeStyle = '#b08050'; g.lineWidth = 3; for (let i = 1; i < 9; i++) { g.beginPath(); g.ellipse(W * .55, H * .45, i * 65, i * 45, .4, 0, 7); g.stroke(); } return c.toDataURL('image/png').split(',')[1]; }, [W, H]), 'base64');
    await press('Jauna karte'); const box = lead.getByRole('dialog'); await box.getByLabel('Nosaukums').fill('Cikla karte'); await box.locator('select').first().selectOption('file'); await box.locator('input[type=file]').setInputFiles({ name: 'cikls.png', mimeType: 'image/png', buffer: picture }); await press('Izveidot');
    const image = lead.locator('.map-canvas img.leaflet-image-layer').first(); await image.waitFor(); const mapId = new URL(lead.url()).hash.slice(1).split('/')[0];
    // Kalibrēšanas logu pārbauda map-calibrate; te to pašu aprēķinu dod dzinējs.
    await lead.evaluate(([id, W, H]) => { const store = routeMapStore.create({ storage: localStorage }), p = store.get(id); p.source = mapEngine.calibrate(p.source, [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => ({ x, y, e: 509830 + x, n: 312760 - y }))).source; p.grid = { type: 'lks92', stepM: 1000 }; store.save(p); }, [mapId, W, H]);
    await lead.reload(); await image.waitFor(); await press('Likt punktus'); const kind = lead.getByRole('group', { name: 'Nākamā punkta veids' }), spot = await image.boundingBox(), spots = [[.25, .75], [.4, .5], [.6, .4], [.75, .7]];
    for (let i = 0; i < spots.length; i++) { if (i === 3) await kind.getByRole('button', { name: 'Finišs' }).click(); await lead.mouse.click(spot.x + spot.width * spots[i][0], spot.y + spot.height * spots[i][1]); await lead.waitForTimeout(400); }
    await lead.keyboard.press('Escape');
    const project = () => lead.evaluate(id => routeMapStore.create({ storage: localStorage }).get(id), mapId), drawn = await project();
    assert.deepEqual(drawn.points.map(p => p.role), ['start', 'control', 'control', 'finish']); assert.equal(drawn.routes[0].pointIds.length, 4); await look(lead, 'studio');

    // ---- RouteGo: distance, zīmes, izdošana
    await lead.locator('.map-tabs a', { hasText: 'Maršruts' }).click(); await lead.locator('.map-tabs').getByRole('link', { name: 'Izmantot RouteGo' }).click(); await lead.waitForURL(/routego\/.*#new\//); await lead.getByRole('button', { name: 'Izveidot distanci' }).click(); await press('Izveidot'); await lead.locator('.go-stop').nth(3).waitFor();
    const courseId = new URL(lead.url()).hash.slice(1); await lead.locator('[data-rule=check]').selectOption('any'); await lead.locator('[data-rule=map]').selectOption('digital'); await lead.locator('[data-go=save]').click(); await lead.locator('.go-save').waitFor({ state: 'hidden' });
    await lead.locator('.go-tabs').getByRole('link', { name: 'KP zīmes' }).click(); await lead.locator('.go-sign').nth(3).waitFor();
    await lead.locator('.go-tabs').getByRole('link', { name: 'Izdošana' }).click(); assert.equal(await lead.locator('[data-go=context]').inputValue(), at.activity + '/' + at.group); await lead.locator('[data-go=issue]:enabled').click(); await lead.waitForURL(/#issue\//); await lead.locator('[data-go=place]').selectOption('play'); await lead.locator('[data-go=copy][data-link*=routeplay]').waitFor(); await look(lead, 'izdota');
    const issueId = new URL(lead.url()).hash.split('/')[1], start = await lead.locator('[data-go=copy]').getAttribute('data-link'), [file] = await Promise.all([lead.waitForEvent('download'), lead.locator('[data-go=mapfile]').click()]);
    const issue = await lead.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-issue:' + id)), issueId), sign = i => site + 'routeplay/#kp=' + courseId + '.' + issue.course.secrets[drawn.points[i].id].token;

    // Pēc izdošanas karti maina; izdotā distance paliek iepriekšējā.
    await lead.goto(site + 'routemap/#' + mapId); await image.waitFor(); await lead.evaluate(id => { const store = routeMapStore.create({ storage: localStorage }), p = store.get(id); p.name = 'Mainīta karte'; p.points[1].name = 'X9'; store.save(p); }, mapId);
    assert.deepEqual(await lead.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-issue:' + id)), issueId), issue);

    // ---- RoutePlay: sagatavojas ar internetu, distanci veic bez tā
    const run = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), mark = async i => { await run.evaluate(hash => { location.hash = hash; }, new URL(sign(i)).hash); }, name = i => drawn.points[i].name;
    await run.goto(start); assert.match(run.url(), /routeplay/); await run.locator('[data-run=name]').fill('Testa Cikls'); await run.getByRole('button', { name: 'Tālāk' }).click(); await run.locator('[data-run=mapfile]').waitFor({ timeout: 60000 });
    await run.locator('input[type=file][accept*=json]').setInputFiles(await file.path()); await run.getByText('Karte ir telefonā').waitFor({ timeout: 60000 });
    assert.ok(!await run.evaluate(codes => codes.some(c => JSON.stringify(localStorage).includes(c)), Object.values(issue.course.secrets).flatMap(s => [s.token, s.code])), 'dalībnieka telefonā kodu nav');
    await run.context().setOffline(true); await run.locator('[data-run=start]:enabled').click(); await run.locator('.play-next b', { hasText: name(1) }).waitFor(); assert.equal(await run.getByText('X9').count(), 0);
    await run.locator('[data-tab=map]').click(); await run.locator('.leaflet-container img.leaflet-image-layer').waitFor({ timeout: 60000 }); await look(run, 'karte'); await run.locator('.play-tabs [data-tab]').first().click();
    await mark(1); await run.locator('.play-next b', { hasText: name(2) }).waitFor(); await run.reload(); await run.locator('.play-next b', { hasText: name(2) }).waitFor();
    await run.locator('[data-run=code]').click(); await run.locator('.go-code-input').fill(issue.course.secrets[drawn.points[2].id].code); await run.getByRole('button', { name: 'Atzīmēt', exact: true }).click(); await run.locator('.play-next b', { hasText: name(3) }).waitFor();
    await mark(3); await run.getByRole('heading', { name: 'Distance pabeigta' }).waitFor(); await look(run, 'finiss');
    await run.context().setOffline(false); await run.getByText('Rezultāts nosūtīts').waitFor({ timeout: 60000 });

    // ---- RouteMaster: saņem pats, rezultāts pareizs, apstiprina; tas pats kods otrreiz dublikātu neveido
    const result = await run.locator('[data-run=copy]').getAttribute('data-link'), results = () => lead.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-results:' + id) || '{"results":[]}').results, issueId);
    await lead.goto(site + '#inbox'); await lead.waitForFunction(id => JSON.parse(localStorage.getItem('route-suite:v1:go-results:' + id) || '{"results":[]}').results.length === 1, issueId, { timeout: 60000 });
    await lead.locator('#intake [name=code]').fill(result); await lead.locator('#intake button').first().click(); await lead.getByText(/Testa Cikls · 100%/).first().waitFor(); assert.equal((await results()).length, 1);
    await lead.goto(site + '#results'); await lead.locator('#go-results').getByText('Testa Cikls').waitFor(); await look(lead, 'rezultati'); await lead.locator('#go-results [data-go-approve]').click(); await lead.locator('#go-results').getByText('Apstiprināts').waitFor();
    await lead.goto(site + '#activities/' + at.activity + '/' + at.group); await lead.locator('.go-group [data-go-result] .button').click(); await lead.locator('#detail').waitFor(); assert.match(await lead.locator('#detail').innerText(), /Rakstīts kods/); await look(lead, 'detalas');
    await run.getByRole('button', { name: 'Pārbaudīt' }).click(); await run.getByText('Vadītājs rezultātu ir saņēmis').waitFor();
    assert.deepEqual(errors, []);
    console.log('play-cycle: OK');
};
if (require.main === module) runAlone(module.exports);
