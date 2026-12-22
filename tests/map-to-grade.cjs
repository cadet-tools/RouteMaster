'use strict';
const assert = require('node:assert/strict');
const { grade, run } = require('./map-flow.cjs');

// RouteMap → RouteCards → RouteWrite → RouteCheck → RouteMaster in one browser, with the real RouteMap editor (synthetic data).
// The site must be built with ROUTE_MAP=1 and an engine: tests/routemap-engine-stub.js here, engine.js for the real calculations.
module.exports = async ({ browser, site }) => {
    const teacher = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    teacher.setDefaultTimeout(15000);
    const page = await teacher.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const ready = () => page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return !document.querySelector('#startup:not([hidden])')?.checkVisibility?.(); });
    const press = name => page.getByRole('button', { name, exact: true }).click();
    const tab = name => page.locator('.map-tabs').getByRole('link', { name, exact: true }).click();
    try {
        // RouteMap: a new online map, a route with three legs, a published version.
        await page.goto(site + 'routemap/');
        await press('Jauna karte');
        await page.getByRole('dialog').getByLabel('Nosaukums').fill('Ceļa tests');
        await press('Izveidot');
        await press('Likt punktus');
        const canvas = page.locator('.map-canvas'), box = await canvas.boundingBox();
        for (const [x, y] of [[.2, .7], [.4, .3], [.6, .5], [.8, .2]]) await canvas.click({ position: { x: box.width * x, y: box.height * y } });
        await page.getByRole('heading', { name: 'Punkti (4)' }).waitFor();
        await page.locator('.map-form').getByLabel('Marķējums dabā').fill('ZQX79');
        await press('Izvēlēties');
        await tab('Versijas');
        await page.getByRole('button', { name: /^Publicēt 1\./ }).click();
        await page.getByText('Versija publicēta.').waitFor();
        await tab('Nodot RouteCards');
        await page.getByLabel('Esmu pārbaudījis aprēķinātās atbildes').check();
        await Promise.all([page.waitForURL(/\/routecards\//), page.getByRole('button', { name: 'Izveidot kartīti RouteCards' }).click()]);
        await ready();
        const card = await page.evaluate(() => ({ page, title, template: activeRecord().cardTemplate, link: activeRecord().mapLink, given: Object.keys(given).filter(k => given[k]),
            version: routeSuite.read('map-pub:' + activeRecord().mapLink.publishedMapId), answers: refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k]]))) }));
        assert.deepEqual([card.page, card.template, card.answers.length], ['editor', true, 3]);
        assert.deepEqual([card.version.projectId, card.version.projectRevision, card.version.number], [card.link.projectId, card.link.projectRevision, 1]);
        for (const leg of card.answers) assert.match(leg.from + leg.to + '|' + leg.angle + '|' + leg.distance, /^\d{16}\|\d+\|\d+$/);
        // The angle and distance agree with the coordinates of the same leg. Eight digits are cut to
        // 10 m and repeat every 100 km, so a long leg may cross into the next 100 km square.
        for (const leg of card.answers) {
            const [e, n] = [0, 4].map(at => (+leg.to.slice(at, at + 4) - +leg.from.slice(at, at + 4)) * 10);
            const agrees = [-1e5, 0, 1e5].some(de => [-1e5, 0, 1e5].some(dn => {
                const d = Math.hypot(e + de, n + dn), turn = Math.abs((Math.atan2(e + de, n + dn) * 180 / Math.PI - leg.angle + 540) % 360 - 180);
                return Math.abs(d - leg.distance) <= 20 && turn <= Math.atan(15 / d) * 180 / Math.PI + .5;
            }));
            assert.ok(agrees, JSON.stringify(leg));
        }

        // Paper map: the ordinary task, without any map field.
        const paper = await grade({ browser, page, site, errors, ready }, card.title, 'Fiziska karte', card.answers, card.given);
        assert.equal(paper.public.mp, undefined);
        assert.equal(paper.assignment.map, card.link.publishedMapId);

        // Digital map: the task holds the participant's part only, and RouteWrite opens it.
        const digital = await grade({ browser, page, site, errors, ready }, card.title, 'Digitālā karte', card.answers, card.given, {
            card: () => { activeRecord().mapUse = { mode: 'digital', tools: ['compass', 'ruler'], controls: {}, show: { points: true, names: true, route: false, grid: true } }; saveWorkspace(); },
            async participant(learner, task) {
                const got = await learner.evaluate(async () => {
                    const { data, image } = await routeTaskMap.load(publicTask), code = async change => { try { const t = structuredClone(publicTask); change(t.mp); await routeTaskMap.load(t); return 'opened'; } catch (e) { return e.code; } };
                    return { data, image, tools: publicTask.mp.t, moved: await code(mp => { mp.m.points[0].x += .1; }), other: await code(mp => { mp.id = 'pub-x'; }), file: await code(mp => { delete mp.m; }) };
                });
                assert.deepEqual([got.data.id, got.image, got.tools, got.moved, got.other, got.file], [card.link.publishedMapId, null, ['compass', 'ruler'], 'damaged', 'damaged', 'missing']);
                assert.equal(got.data.points.length, 4);
                const text = JSON.stringify(task.public);
                assert.ok(!/ZQX79|"lat"|"lng"|projectId|Ceļa tests"|legend"\s*:\s*"/.test(JSON.stringify(got.data)));
                assert.ok(!text.includes('ZQX79') && !text.includes(card.link.projectId));
                console.log('task link with the map: ' + task.link.length + ' characters, without: ' + paper.link.length);
            }
        });
        const { mp, ...rest } = digital.public;
        assert.ok(mp);
        assert.deepEqual(Object.keys(rest).sort(), Object.keys(paper.public).sort(), 'only mp is added');
        // Both groups are in the RouteMaster results.
        await page.goto(site + '#results');
        await page.waitForFunction(() => routeData.works().length === 2);
        assert.deepEqual(await page.evaluate(() => routeData.works().map(w => [w.percent, w.current])), [[100, true], [100, true]]);
        assert.deepEqual(errors, []);
        console.log('map-to-grade: OK');
    } finally { await teacher.close(); }
};
if (require.main === module) run(module.exports);
