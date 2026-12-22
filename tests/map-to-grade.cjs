'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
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
        // A new map shows all of Latvia; a real route is a few kilometres long.
        const nearer = page.locator('.leaflet-control-zoom-in');
        for (let i = 0; i < 6 && await nearer.count(); i++) { await nearer.click(); await page.waitForTimeout(350); }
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

        // The leader's choice, made with the real controls in the card settings.
        async function choose(page, off = [], absent = []) {
            await page.evaluate(() => { window.page = page = 'settings'; render(); });
            await page.locator('[data-map-use="mode:digital"]').check();
            for (const name of off) await page.locator(`[data-map-use="${name}"]`).uncheck();
            for (const name of absent) assert.equal(await page.locator(`[data-map-use="${name}"]`).isChecked(), false, name);
        }
        // The participant has the map beside the card on a phone, with the allowed instruments only, and the answers stay.
        async function panel(learner) {
            const before = await learner.evaluate(() => JSON.stringify(answers));
            await learner.locator('#rwm-tabs [data-rwm="view:map"]').click();
            await learner.locator('#rwm-canvas :visible').first().waitFor();
            assert.equal(await learner.locator('#rwm-message').isVisible(), false);
            await learner.locator('#rwm-tabs [data-rwm="view:card"]').click();
            assert.equal(await learner.evaluate(() => JSON.stringify(answers)), before);
        }

        // Paper map: the ordinary task, without any map field.
        const paper = await grade({ browser, page, site, errors, ready }, card.title, 'Fiziska karte', card.answers, card.given);
        assert.equal(paper.public.mp, undefined);
        assert.equal(paper.assignment.map, card.link.publishedMapId);

        // Digital map: the task holds the participant's part only, and RouteWrite opens it.
        const digital = await grade({ browser, page, site, errors, ready }, card.title, 'Digitālā karte', card.answers, card.given, {
            card: page => choose(page, ['tools:coordinateScale', 'tools:protractor'], ['show:route']),
            working: panel,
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
        // A map from the leader's own picture: the participant opens the map file once, before the start.
        await page.goto(site + 'routemap/');
        await press('Jauna karte');
        await page.getByRole('dialog').locator('select').selectOption('file');
        await page.locator('dialog input[type=file]').setInputFiles(path.join(__dirname, '../assets/icon-512.png'));
        await page.getByRole('dialog').getByLabel('Nosaukums').fill('Lokāla karte');
        await press('Izveidot');
        await press('Likt punktus');
        const at = async (x, y) => { const b = await canvas.boundingBox(); await canvas.click({ position: { x: b.width * x, y: b.height * y } }); };
        await at(.4, .6); await at(.5, .4); await at(.6, .55);
        await page.getByRole('heading', { name: 'Punkti (3)' }).waitFor();
        await press('Kalibrēt');
        await at(.35, .35); await at(.65, .65);
        for (const [label, value] of [['1. X', '506000'], ['1. Y', '313000'], ['2. X', '508000'], ['2. Y', '311000']]) await page.getByLabel(label).fill(value);
        await press('Saglabāt kalibrēšanu');
        await page.getByText('Karte ir kalibrēta').waitFor();
        await tab('Versijas');
        await page.getByRole('button', { name: /^Publicēt 1\./ }).click();
        await page.getByText('Versija publicēta.').waitFor();
        await tab('Nodot RouteCards');
        await page.getByLabel('Esmu pārbaudījis aprēķinātās atbildes').check();
        await Promise.all([page.waitForURL(/\/routecards\//), page.getByRole('button', { name: 'Izveidot kartīti RouteCards' }).click()]);
        await ready();
        const local = await page.evaluate(() => ({ title, given: Object.keys(given).filter(k => given[k]), answers: refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k]]))) }));
        assert.equal(local.answers.length, 2);
        let file;
        const picture = await grade({ browser, page, site, errors, ready }, local.title, 'Lokāla karte', local.answers, local.given, {
            async card(page) {
                await choose(page);
                // Without the picture on this device the task is not given out.
                const refused = await page.evaluate(async () => {
                    const id = routeSuite.read('map-pub:' + activeRecord().mapLink.publishedMapId).snapshot.source.assetId, blob = await routeMapAssets.get(id);
                    await routeMapAssets.remove(id);
                    try { await publish(true); return 'published'; } catch (e) { return e.message; } finally { await routeMapAssets.put(id, blob); }
                });
                assert.match(refused, /Kartes attēls nav šajā ierīcē/);
                assert.equal(await page.evaluate(() => publicTask), null);
            },
            async published(page) {
                await page.evaluate(() => render());
                const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Kartes fails dalībniekiem' }).click()]);
                file = { name: download.suggestedFilename(), mimeType: 'application/json', buffer: fs.readFileSync(await download.path()) };
                assert.ok(!/projectId|"legend"|"angle"|"distance"/.test(file.buffer.toString()));
            },
            async participant(learner) {
                const input = learner.locator('#rwm-file input[type=file]');
                await input.setInputFiles({ ...file, buffer: Buffer.from(file.buffer.toString().replace('"residualM"', '"residualX"')) });
                await learner.locator('#rwm-file [role=alert]').waitFor();
                await input.setInputFiles(file);
                await learner.locator('#rwm-file').waitFor({ state: 'hidden' });
                assert.equal(await learner.evaluate(async () => (await routeTaskMap.load(publicTask)).image instanceof Blob), true);
            },
            working: panel
        });
        assert.deepEqual([picture.public.mp.m, picture.public.mp.t.length], [undefined, 4]);
        const { mp, ...rest } = digital.public;
        assert.ok(mp);
        assert.deepEqual(Object.keys(rest).sort(), Object.keys(paper.public).sort(), 'only mp is added');
        // Both groups are in the RouteMaster results.
        await page.goto(site + '#results');
        await page.waitForFunction(() => routeData.works().length === 3);
        assert.deepEqual(await page.evaluate(() => routeData.works().map(w => [w.percent, w.current])), [[100, true], [100, true], [100, true]]);
        assert.deepEqual(errors, []);
        console.log('map-to-grade: OK');
    } finally { await teacher.close(); }
};
if (require.main === module) run(module.exports);
