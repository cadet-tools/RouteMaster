'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { run } = require('./map-flow.cjs');

// The route planner in RouteMap Studio with the real engine (built as for tests/map-to-grade.cjs): points from GPX and from a
// V1 plan, times, a zone drawn on the map, taking a route from another map, GPX and the time table, the zone in print.
const shots = process.env.MAP_SHOTS;
const GPX = '<?xml version="1.0"?><gpx version="1.1" creator="x" xmlns="http://www.topografix.com/GPX/1/1"><rte><name>Aplis</name>'
    + [[56.95, 24.10, 'Sākums'], [56.95, 24.12, 'Vecais ozols pie upes'], [56.96, 24.12, 'Beigas']].map(([lat, lon, name]) => `<rtept lat="${lat}" lon="${lon}"><name>${name}</name></rtept>`).join('') + '</rte></gpx>';
const V1 = JSON.stringify({ version: 'mp4pro@1', waypoints: [{ lat: 56.955, lng: 24.105, title: 'A1' }, { lat: 56.955, lng: 24.115, title: 'B2' }], planner: { speedWalk: 6, pauseMin: 5 },
    zones: [{ name: 'Purvs', type: 'restricted', points: [{ lat: 56.954, lng: 24.109 }, { lat: 56.954, lng: 24.111 }, { lat: 56.956, lng: 24.110 }] }] });

module.exports = async ({ browser, site }) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'map-plan-'));
    const put = (name, text) => { const file = path.join(dir, name); fs.writeFileSync(file, text); return file; };
    for (const [name, options] of [['dators', { viewport: { width: 1366, height: 768 }, colorScheme: 'light' }], ['telefons', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true }]].filter(([name]) => !process.env.MAP_ONLY || name === process.env.MAP_ONLY)) {
        const context = await browser.newContext(options), errors = [], phone = name === 'telefons';
        context.setDefaultTimeout(15000);
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        const look = async step => {
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' ' + step + ': horizontal overflow');
            if (shots) await page.screenshot({ path: path.join(shots, `plans-${name}-${step}.png`) });
        };
        const press = label => page.getByRole('button', { name: label, exact: true }).click();
        const project = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
        const tab = async text => { await page.locator('.map-tabs a', { hasText: text }).click(); await page.locator('.map-tabs a[aria-current=page]', { hasText: text }).waitFor(); };
        const panel = page.locator('.plan-panel'), dialog = page.getByRole('dialog');
        const showPanel = async () => { if (!await panel.isVisible()) await page.locator('.tool-panel').click(); await panel.waitFor(); };
        const create = async title => {
            await page.goto(site + 'routemap/');
            await press('Jauna karte');
            await dialog.getByLabel('Nosaukums').fill(title);
            await press('Izveidot');
            await page.locator('.map-canvas.leaflet-container').waitFor();
            await tab('Maršruts');
            await showPanel();
        };
        const take = async (file, how) => {
            await panel.getByRole('button', { name: 'Ņemt no faila vai citas kartes' }).click();
            await dialog.locator('input[type=file]').setInputFiles(file);
            if (how) await dialog.getByLabel('Šajā kartē jau ir punkti').selectOption(how);
            await press('Ņemt');
            await dialog.waitFor({ state: 'detached' });
        };

        try {
        // A route from another program: the full name of a point stays in the instructor's notes.
        await create(name + ' plāns');
        await take(put('aplis.gpx', GPX));
        let p = await project();
        assert.deepEqual(p.points.map(x => x.name), ['Sākums', 'KP2', 'Beigas']);
        assert.equal(p.points[1].notes, 'Vecais ozols pie upes');
        assert.equal(p.v, 1, 'default times are not stored');
        const row = i => panel.locator('.plan-times tbody tr').nth(i).locator('td');
        const metres = async i => Number((await row(i).first().textContent()).replace(/\D/g, ''));
        // 0.02 degrees of longitude at this latitude is about 1218 m, 0.01 of latitude about 1113 m.
        assert.ok(Math.abs(await metres(1) - 1218) < 4 && Math.abs(await metres(2) - 1113) < 4);
        assert.equal(await row(1).last().textContent(), '+18 min');

        // V1 numbers for a hike: 4.2 km/h, 3 minutes at every point between the start and the finish.
        await panel.getByLabel('Pārvietošanās').selectOption('hike');
        assert.deepEqual([await panel.getByLabel('Ātrums, km/h').inputValue(), await panel.getByLabel('Pauze punktā, min').inputValue()], ['4,2', '3']);
        await panel.getByLabel('Starts').fill('2026-12-26T09:00');
        await panel.getByLabel('Starts').press('Tab');
        await panel.getByLabel('Finišā līdz').fill('09:20');
        await panel.getByLabel('Finišā līdz').press('Tab');
        await panel.getByText('nevar paspēt').waitFor();
        assert.deepEqual([await row(1).last().textContent(), await row(2).last().textContent()], ['09:17', '09:36']);
        await panel.getByText('Vēlākais starts: 08:43').waitFor();
        await panel.getByLabel('Ātrums, km/h').fill('0');
        await panel.getByLabel('Ātrums, km/h').press('Tab');
        assert.equal(await panel.getByLabel('Ātrums, km/h').inputValue(), '4,2', 'an impossible speed is refused');
        p = await project();
        assert.deepEqual([p.v, p.plan.timings.length, p.plan.timings[0].mode], [6, 1, 'hike']);
        await look('laiki');

        // A zone over the second leg.
        await panel.getByLabel('Jaunās zonas veids').selectOption('risk');
        await press('Zīmēt zonu');
        const at = async (lat, lng) => {
            // The points on screen give the scale of the map, so the corner is placed without asking the engine.
            const [a, c] = await Promise.all([0, 2].map(async i => { const b = await page.locator('.map-canvas .vce-point-icon').nth(i).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }));
            const x = a.x + (lng - 24.10) / 0.02 * (c.x - a.x), y = a.y + (lat - 56.95) / 0.01 * (c.y - a.y);
            await (phone ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
            await page.waitForTimeout(400); // two quick clicks finish the zone
        };
        const hint = page.locator('.studio-hint');
        assert.ok(await hint.getByRole('button', { name: 'Pabeigt' }).isDisabled());
        for (const [lat, lng] of [[56.953, 24.117], [56.957, 24.117], [56.955, 24.123]]) await at(lat, lng);
        await hint.getByText('Stūri: 3').waitFor();
        await look('zona');
        await hint.getByRole('button', { name: 'Pabeigt' }).click();
        await showPanel();
        await panel.getByText('Zona 1 (riska): KP2 → Beigas').waitFor();
        p = await project();
        assert.ok(p.plan.zones[0].type === 'risk' && Math.abs(p.plan.zones[0].points[0].lat - 56.953) < 2e-4 && Math.abs(p.plan.zones[0].points[0].lng - 24.117) < 3e-4);
        assert.equal(await page.locator('.vce-zone-name').textContent(), 'Zona 1');
        await panel.locator('.plan-crossed').scrollIntoViewIfNeeded();
        await look('zonas-panelis');
        assert.equal(await panel.locator('.plan-zone input').inputValue(), 'Zona 1');
        assert.ok(!(await panel.innerText()).includes('[object'));

        // Files out.
        const saved = async label => { const [file] = await Promise.all([page.waitForEvent('download'), panel.getByRole('button', { name: label }).click()]); return [file.suggestedFilename(), fs.readFileSync(await file.path(), 'utf8')]; };
        const [gpxName, gpx] = await saved('Saglabāt GPX');
        assert.match(gpxName, /\.gpx$/);
        assert.equal(gpx.match(/<rtept /g).length, 3);
        const [csvName, csv] = await saved('Laika tabula Excel');
        assert.match(csvName, /\.csv$/);
        assert.match(csv, /2;KP2;\d+,\d;12\d\d;\d+;17 min;09:17/);

        // The participant's map never carries the plan; print shows zones on every page until they are turned off.
        const issued = await page.evaluate(() => {
            const store = routeMapStore.create({ storage: localStorage }), id = location.hash.slice(1).split('/')[0], version = store.publish(id);
            return routeMapParticipant.from(version, { answers: 'lks92' }).text;
        });
        assert.doesNotMatch(issued, /plan|Zona|zones/);
        await tab('Druka');
        const make = async kind => { await page.getByRole('button', { name: kind }).first().click(); await page.locator('.map-sheet svg, .map-sheet canvas, .map-sheet > *').first().waitFor(); };
        await make('Vadītāja karte');
        await page.locator('.map-sheet').getByText('Zona 1').first().waitFor();
        await look('druka');
        await make('Jauna dalībnieka karte');
        const zoneOnPage = page.locator('.map-sheet').getByText('Zona 1').first(), section = page.locator('[data-key=shows]');
        await zoneOnPage.waitFor();
        assert.equal(await page.getByRole('button', { name: 'Rādīt zonas' }).count(), 0);
        if (!await section.evaluate(n => n.open)) await section.locator('summary').click();
        await section.getByLabel('Zonas', { exact: true }).uncheck();
        await zoneOnPage.waitFor({ state: 'detached' });
        await look('druka-paslepts');
        await page.getByRole('button', { name: 'Rādīt zonas' }).click();
        await zoneOnPage.waitFor();

        // Another map takes this route by coordinates, then a V1 plan replaces everything.
        await create(name + ' otra');
        await panel.getByRole('button', { name: 'Ņemt no faila vai citas kartes' }).click();
        await dialog.getByLabel('No kurienes').selectOption('map');
        await dialog.locator('select').nth(1).selectOption({ label: name + ' plāns' });
        await look('nemt');
        await press('Ņemt');
        await panel.getByText('Zona 1 (riska)').waitFor();
        const second = await project();
        assert.deepEqual([second.points.map(x => [x.name, x.pos]), second.plan.timings[0].mode], [p.points.map(x => [x.name, x.pos]), 'hike']);
        await take(put('v1.json', V1), 'replace');
        await panel.getByText('Purvs (aizliegta): A1 → B2').waitFor();
        const third = await project();
        assert.deepEqual([third.points.map(x => x.name), third.routes.length, third.plan.zones.map(x => x.name), third.plan.timings[0].speedKmh, third.plan.timings[0].pauseMin], [['A1', 'B2'], 1, ['Purvs'], 6, 5]);
        await page.locator('.tool-undo').click();
        await panel.getByText('Zona 1 (riska)').waitFor();
        assert.deepEqual((await project()).points, second.points);
        await panel.getByRole('button', { name: 'Ņemt no faila vai citas kartes' }).click();
        await dialog.locator('input[type=file]').setInputFiles(put('cits.json', '{"a":1}'));
        await press('Ņemt');
        await dialog.locator('.field-err').filter({ hasText: /\S/ }).waitFor();
        await press('Atcelt');

        assert.deepEqual(errors, []);
        } catch (e) { if (shots) await page.screenshot({ path: path.join(shots, 'plans-' + name + '-kluda.png') }); throw e; } finally { await context.close(); }
    }
    fs.rmSync(dir, { recursive: true });
    console.log('map-plan: OK');
};
if (require.main === module) run(module.exports);
