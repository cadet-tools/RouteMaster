'use strict';
// The whole path with a simulated training grid switched on in RouteMap Studio: Studio → RouteCards → RouteWrite → RouteCheck, with a
// paper and a digital map. It checks the numbers themselves, so the site must be built with ROUTE_MAP=1 and an engine that has
// simulations (0.21.0 or newer). With an older or stand-in engine there is nothing to check here and it says so.
const assert = require('node:assert/strict');
const { grade, run } = require('./map-flow.cjs');

module.exports = async ({ browser, site }) => {
    const teacher = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    teacher.setDefaultTimeout(15000);
    const page = await teacher.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const ready = () => page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return !document.querySelector('#startup:not([hidden])')?.checkVisibility?.(); });
    const press = name => page.getByRole('button', { name, exact: true }).click();
    const tab = name => page.locator('.map-tabs').getByRole('link', { name, exact: true }).click();
    const shot = name => process.env.SHOT ? page.screenshot({ path: process.env.SHOT + '-' + name + '.png' }) : null;
    try {
        await page.goto(site + 'routemap/');
        if (!await page.evaluate(() => typeof mapEngine.simulatedGridFor === 'function')) return console.log('sim-grid-path: skipped, the engine has no simulated grid');
        await press('Jauna karte');
        await page.getByRole('dialog').getByLabel('Nosaukums').fill('Simulēts ceļš');
        await press('Izveidot');
        const pop = page.locator('.studio-pop'), open = async label => { await page.locator('.studio-quick button', { hasText: label }).click(); await pop.waitFor(); };
        await open('Slāņi');
        await pop.getByLabel('LVM OSM').check();
        await page.keyboard.press('Escape');
        await press('Likt punktus');
        const canvas = page.locator('.map-canvas'), box = await canvas.boundingBox(), nearer = page.locator('.leaflet-control-zoom-in');
        for (let i = 0; i < 8; i++) { await nearer.click(); await page.waitForTimeout(350); }
        for (const [x, y] of [[.2, .7], [.4, .3], [.6, .5], [.8, .2]]) await canvas.click({ position: { x: box.width * x, y: box.height * y } });
        await page.getByRole('heading', { name: 'Punkti (4)' }).waitFor();
        await press('Izvēlēties');
        await open('Režģis');
        await pop.getByLabel('Simulēts mācību režģis').check();
        await page.locator('.studio-sim').waitFor();
        await page.keyboard.press('Escape');
        await shot('studio');
        await tab('Versijas');
        await page.getByRole('button', { name: /^Publicēt 1\./ }).click();
        await page.getByText('Versija publicēta.').waitFor();
        const real = await page.evaluate(() => { const key = Object.keys(localStorage).find(k => k.startsWith('route-suite:v1:map-pub:')); return JSON.parse(localStorage.getItem(key)).snapshot.points.map(p => mapEngine.toGrid(p.pos, 'lks92')); });
        await tab('Nodot RouteCards');
        await page.getByLabel('Esmu pārbaudījis aprēķinātās atbildes').check();
        await Promise.all([page.waitForURL(/\/routecards\//), page.getByRole('button', { name: 'Izveidot kartīti RouteCards' }).click()]);
        await ready();
        const card = await page.evaluate(() => { const link = activeRecord().mapLink; return { title, link, scale: cfg.scale, given: Object.keys(given).filter(k => given[k]),
            answers: refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k]]))), map: routeSuite.read('map-pub:' + link.publishedMapId) }; });
        const { simulation } = card.link.calc, factor = simulation.scale / simulation.realScale, points = card.map.snapshot.points;
        assert.deepEqual([card.scale, factor, card.link.calc.grid], [25000, 5, 'simulated']);
        assert.ok(await page.locator('#simNote').isVisible());
        await shot('card');

        // The numbers against an independent calculation: the real LKS-92 place of each point, moved and enlarged.
        const exact = card.link.calc.exact;
        assert.equal(real.length, points.length);
        real.forEach((p, i) => { for (const k of ['e', 'n']) assert.ok(Math.abs(simulation.as[k] + (p[k] - simulation.anchor[k]) * factor - exact.points[i][k]) < .01, 'point ' + i); });
        card.answers.forEach((leg, i) => {
            const [a, b] = [exact.points[i], exact.points[i + 1]], e = b.e - a.e, n = b.n - a.n;
            assert.ok(Math.abs(Math.hypot(e, n) - exact.legs[i].distance) < .01 && Math.abs(leg.distance - Math.hypot(e, n)) <= .51);
            assert.ok(Math.abs((Math.atan2(e, n) * 180 / Math.PI - leg.angle + 540) % 360 - 180) <= .051);
            for (const [k, p] of [['from', a], ['to', b]]) assert.equal(leg[k], ['e', 'n'].map(x => String(Math.floor(p[x] / 10) % 10000).padStart(4, '0')).join(''));
        });

        // Paper: only the two scales. Digital: the map of the task is simulated too, and RouteWrite opens it.
        const scales = { scale: simulation.scale, realScale: simulation.realScale };
        const paper = await grade({ browser, page, site, errors, ready }, card.title, 'Papīrs', card.answers, card.given, { async card(page) { await page.evaluate(() => { window.page = page = 'settings'; render(); }); await page.locator('[data-map-use="mode:paper"]').check(); } });
        assert.deepEqual([paper.public.sim, paper.public.mp, paper.checked.delivery.results[0].detail.sim], [scales, undefined, scales]);
        const digital = await grade({ browser, page, site, errors, ready }, card.title, 'Digitāla', card.answers, card.given, {
            async card(page) { await page.evaluate(() => { window.page = page = 'settings'; render(); }); await page.locator('[data-map-use="mode:digital"]').check(); },
            async working(learner) {
                await learner.locator('#rwm-tabs [data-rwm="view:map"]').click();
                await learner.locator('#rwm-canvas :visible').first().waitFor();
                assert.equal(await learner.locator('#rwm-message').isVisible(), false);
                assert.match(await learner.locator('#rwm-system').textContent(), /Simulēts mācību režģis 1:25\s000/);
                await learner.waitForTimeout(800);
                if (process.env.SHOT) await learner.screenshot({ path: process.env.SHOT + '-write.png' });
                await learner.locator('#rwm-tabs [data-rwm="view:card"]').click();
            }
        });
        assert.deepEqual([digital.public.sim, digital.public.mp.m.online.grid.simulation], [scales, simulation]);
        assert.deepEqual(digital.checked.delivery.results[0].detail.sim, scales);
        assert.deepEqual(errors, []);
        console.log('sim-grid-path: OK');
    } finally { await teacher.close(); }
};
if (require.main === module) run(module.exports);
