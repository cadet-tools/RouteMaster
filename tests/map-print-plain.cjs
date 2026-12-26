'use strict';
// Karti var izdrukāt bez neviena punkta: lapas vidus ir tas, kas bija redzams kartē. Tiešsaistes karte tieši pēc izveides,
// pēc pabīdīšanas un ar katru drukas teritoriju.
const assert = require('node:assert/strict');
const path = require('node:path');
const { run } = require('./map-flow.cjs');
const shots = process.env.MAP_SHOTS;

module.exports = async ({ browser, site }) => {
    for (const [name, options] of [['dators', { viewport: { width: 1366, height: 768 } }], ['telefons', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]]) {
        const context = await browser.newContext(options), page = await context.newPage(), errors = [];
        context.setDefaultTimeout(12000);
        page.on('pageerror', e => errors.push(e.message));
        // PDF kartes gabalus ielādē ar fetch, tāpēc arī tos dod zīmētus.
        const tile = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
        await context.route(url => /\/\d+\/\d+\/\d+(\.png)?$/.test(url.pathname) && url.hostname !== '127.0.0.1', route => route.fulfill({ contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: tile }));
        const look = async step => { if (shots) await page.screenshot({ path: path.join(shots, `vienkarsi-${name}-${step}.png`) }); };
        const press = label => page.getByRole('button', { name: label, exact: true }).click();
        const saved = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
        const canPrint = async step => {
            await page.getByRole('link', { name: 'Druka', exact: true }).or(page.getByRole('button', { name: 'Druka', exact: true })).or(page.getByRole('tab', { name: 'Druka', exact: true })).first().click();
            if (!(await saved()).printProfiles.length) { await look(step + '-pirms'); await press('Jauna dalībnieka karte'); }
            await page.getByRole('button', { name: 'Izveidot PDF', exact: true }).waitFor();
            assert.equal(await page.getByText('Nav ko drukāt').count(), 0);
            await look(step);
        };
        try {
            await page.goto(site + 'routemap/');
            await press('Jauna karte'); await press('Izveidot');
            await page.locator('.map-canvas .leaflet-tile-pane').waitFor({ state: 'attached' });
            await canPrint('uzreiz');
            assert.equal((await saved()).points.length, 0);

            await page.goBack(); await page.locator('.map-canvas .leaflet-tile-pane').waitFor({ state: 'attached' });
            const b = await page.locator('.map-canvas').boundingBox();
            await page.locator('.map-canvas .leaflet-control-zoom-in').click(); await page.waitForTimeout(500);
            await page.mouse.move(b.x + b.width * .4, b.y + b.height * .5); await page.mouse.down(); await page.mouse.move(b.x + b.width * .4 - 120, b.y + b.height * .5 - 80, { steps: 6 }); await page.mouse.up();
            await page.waitForTimeout(700);
            // Uzreiz uz druku: arī pēdējais pabīdījums ir ņemts vērā.
            await canPrint('pabidita');
            const { centre, plan, areas } = await page.evaluate(() => {
                const d = routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]), profile = d.printProfiles[0];
                const areas = ['route', 'points', 'view'].map(area => { const r = mapEngine.planPrint(d, { ...profile, extent: { ...profile.extent, area } }, {}); return !!r?.plan; });
                return { centre: d.view.center, plan: !!mapEngine.planPrint(d, profile, {}).plan, areas };
            });
            assert.ok(centre && plan && areas.every(Boolean), JSON.stringify({ centre, areas }));
            const [file] = await Promise.all([page.waitForEvent('download'), press('Izveidot PDF')]);
            assert.match(file.suggestedFilename(), /\.pdf$/);
            assert.deepEqual(errors, []);
        } catch (e) { await look('kluda'); throw e; } finally { await context.close(); }
    }
    console.log('map-print-plain: OK');
};
if (require.main === module) run(module.exports);
