'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { grade, run } = require('./map-flow.cjs');

// An MGRS map from RouteMap to a grade (synthetic data, built as for tests/map-to-grade.cjs). The numbers of a card are always
// LKS-92: a new digital task gets that grid, a task given out earlier keeps the map it was published with, and an MGRS print can
// be used when coordinates and bearings are not graded.
module.exports = async ({ browser, site }) => {
    const teacher = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    teacher.setDefaultTimeout(15000);
    const page = await teacher.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const ready = () => page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return !document.querySelector('#startup:not([hidden])')?.checkVisibility?.(); });
    const press = name => page.getByRole('button', { name, exact: true }).click();
    const tab = name => page.locator('.map-tabs').getByRole('link', { name, exact: true }).click();
    const checked = page.getByLabel('Esmu pārbaudījis aprēķinātās atbildes');
    const send = async () => {
        await checked.check();
        await Promise.all([page.waitForURL(/\/routecards\//), page.getByRole('button', { name: 'Izveidot kartīti RouteCards' }).click()]);
        await ready();
        return page.evaluate(() => ({ title, given: Object.keys(given).filter(k => given[k]), answers: refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k]]))) }));
    };
    try {
        // A calibrated picture: its participants get the map as a file.
        await page.goto(site + 'routemap/');
        await press('Jauna karte');
        await page.getByRole('dialog').locator('select').selectOption('file');
        await page.locator('dialog input[type=file]').setInputFiles(path.join(__dirname, '../assets/icon-512.png'));
        await page.getByRole('dialog').getByLabel('Nosaukums').fill('MGRS karte');
        await press('Izveidot');
        await press('Likt punktus');
        const canvas = page.locator('.map-canvas'), at = async (x, y) => { const b = await canvas.boundingBox(); await canvas.click({ position: { x: b.width * x, y: b.height * y } }); };
        await at(.4, .6); await at(.5, .4); await at(.6, .55);
        await page.getByRole('heading', { name: 'Punkti (3)' }).waitFor();
        await press('Kalibrēt');
        // The stand-in engine cannot match two maps, so there Studio opens this way at once.
        if (await page.evaluate(() => !!mapEngine.matchCalibration)) await press('Ar koordinātām');
        await at(.35, .35); await at(.65, .65);
        for (const [label, value] of [['1. X', '506000'], ['1. Y', '313000'], ['2. X', '508000'], ['2. Y', '311000']]) await page.getByLabel(label).fill(value);
        await press('Saglabāt kalibrēšanu');
        await page.getByText('Karte ir kalibrēta').waitFor();
        const mapUrl = page.url().replace(/(#[^/]*).*$/, '$1');
        // The leader works in MGRS, on the screen and on the participant's print. The second route belongs to another group.
        await page.evaluate(() => {
            const store = routeMapStore.create({ storage: localStorage }), id = location.hash.slice(1).split('/')[0], project = store.get(id);
            project.grid = { type: 'mgrs', stepM: 1000 }; project.participantView.grid = true;
            project.routes.push({ ...project.routes[0], id: 'rt-other', name: 'Cita grupa', pointIds: project.routes[0].pointIds.slice(0, 2) });
            if (!project.printProfiles.some(p => p.audience === 'participant')) project.printProfiles.push(routeMapPrint.profile(project, 'participant', 'pp-mgrs', 'Dalībniekam'));
            for (const p of project.printProfiles) if (p.audience === 'participant') p.grid = { ...p.grid, type: 'mgrs', stepM: 1000 };
            // Symbols that grow with the map (schema v3) reach the participant too.
            project.look = { base: null, points: {}, symbols: [], scaleWithMap: true }; project.v = 3;
            store.save(project);
        });
        await page.reload();
        await tab('Nodot RouteCards');

        // Coordinates would be measured in one system and graded in another: no card until the leader decides.
        await page.getByText('Drukātajai dalībnieka kartei ir MGRS režģis').waitFor();
        await page.getByText('Dalībnieks interaktīvajā kartē tā vietā redzēs LKS-92 režģi').waitFor();
        assert.equal(await checked.isDisabled(), true);
        await page.locator('.map-rules .map-field').filter({ has: page.getByText('Koordinātas un leņķi', { exact: true }) }).locator('select').selectOption('off');
        const distances = await send();
        for (const leg of distances.answers) assert.deepEqual([leg.from, leg.to, leg.angle, /^\d+$/.test(leg.distance)], ['', '', '', true]);
        const paper = await grade({ browser, page, site, errors, ready }, distances.title, 'MGRS izdruka', distances.answers, distances.given, { card: async page => {
            await page.evaluate(() => { window.page = page = 'settings'; render(); });
            await page.locator('[data-map-use="mode:paper"]').check();
        } });
        assert.equal(paper.public.mp, undefined);

        // With the print in LKS-92 everything is graded.
        await page.goto(mapUrl);
        await tab('Nodot RouteCards');
        await press('Dalībnieka izdrukai iestatīt LKS-92');
        const full = await send();
        for (const leg of full.answers) assert.match(leg.from + leg.to + '|' + leg.angle, /^\d{16}\|\d+(\.\d)?$/);

        const digital = async (groupName, earlier, grid) => {
            let file;
            const task = await grade({ browser, page, site, errors, ready }, full.title, groupName, full.answers, full.given, {
                async card(page) {
                    await page.evaluate(() => { window.page = page = 'settings'; render(); });
                    await page.locator('[data-map-use="mode:digital"]').check();
                    await page.locator('[data-map-use="show:route"]').check();
                    // Earlier versions published the map with its own grid, and before that with all its routes.
                    await page.evaluate(drop => {
                        if (!drop) return;
                        window.nowFrom = routeMapParticipant.from;
                        routeMapParticipant.from = (published, options) => { options = { ...options }; for (const k of drop) delete options[k]; return nowFrom(published, options); };
                    }, earlier);
                },
                async published(page) {
                    await page.evaluate(() => { if (window.nowFrom) routeMapParticipant.from = nowFrom; render(); });
                    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Kartes fails dalībniekiem' }).click()]);
                    file = { name: download.suggestedFilename(), mimeType: 'application/json', buffer: fs.readFileSync(await download.path()) };
                },
                async participant(learner) {
                    await learner.locator('#rwm-file input[type=file]').setInputFiles(file);
                    await learner.locator('#rwm-file').waitFor({ state: 'hidden' });
                    const got = await learner.evaluate(async () => {
                        for (let i = 0; i < 100; i++) { try { return (await routeTaskMap.load(publicTask)).data; } catch { await new Promise(done => setTimeout(done, 100)); } }
                    });
                    assert.deepEqual([got.image.grid.type, got.v, got.look.scaleWithMap], [grid, 3, true], groupName);
                },
                async working(learner) {
                    await learner.locator('#rwm-tabs [data-rwm="view:map"]').click();
                    await learner.locator('#rwm-canvas :visible').first().waitFor();
                    assert.equal(await learner.locator('#rwm-message').isVisible(), false);
                    await learner.locator('#rwm-tabs [data-rwm="view:card"]').click();
                }
            });
            return task.public.mp.h;
        };
        const now = await digital('MGRS tagad', null, 'lks92');
        const before = await digital('MGRS agrāk', ['answers'], 'mgrs');
        const first = await digital('MGRS sākumā', ['answers', 'routeId'], 'mgrs');
        assert.equal(new Set([now, before, first]).size, 3);
        assert.deepEqual(errors, []);
        console.log('map-mgrs: OK');
    } finally { await teacher.close(); }
};
if (require.main === module) run(module.exports);
