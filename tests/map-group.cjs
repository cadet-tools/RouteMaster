'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { run } = require('./map-flow.cjs');

// RouteMap opened from a group in RouteMaster (?activity=&group=): the group is named on every page, a new or an existing map
// goes to RouteCards with the same group, and the way back leads to that group. Without the query nothing changes.
// The site must be built with ROUTE_MAP=1. Synthetic data.
const shots = process.env.MAP_SHOTS;
module.exports = async ({ browser, site }) => {
    for (const [name, options] of [['dators', { viewport: { width: 1366, height: 768 }, colorScheme: 'light' }], ['telefons', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true }]]) {
        const context = await browser.newContext(options), errors = [];
        context.setDefaultTimeout(15000);
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        const press = label => page.getByRole('button', { name: label, exact: true }).click(), line = page.locator('.map-group');
        const tab = label => page.locator('.map-tabs').getByRole('link', { name: label, exact: true }).click();
        const look = async step => {
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' ' + step + ': horizontāla pārplūde');
            if (shots) await page.screenshot({ path: path.join(shots, 'grupa-' + name + '-' + step + '.png') });
        };
        const query = () => new URL(page.url()).searchParams;
        try {
            // An activity with a group, made in RouteMaster itself.
            await page.goto(site + '#activities');
            await page.locator('#activity [name=name]').fill('Orientēšanās nodarbība');
            await page.locator('#activity button[type=submit]').click();
            await page.waitForURL(/#activities\//);
            await page.locator('#assign [name=newGroup]').fill('1. vads');
            await page.locator('#assign button[type=submit]').click();
            await page.locator('#give-card').waitFor();
            const { activity, group } = await page.evaluate(() => { const form = document.getElementById('give-card'); return { activity: form.dataset.activity, group: form.dataset.group }; });
            const from = new URLSearchParams({ activity, group });

            // A new map: the window opens once, not again after a reload.
            await page.goto(site + 'routemap/?' + from + '&new=1');
            await page.getByRole('dialog').getByLabel('Nosaukums').fill('Meža karte');
            assert.equal(query().get('new'), null);
            await press('Izveidot');
            await page.locator('.map-canvas').waitFor();
            assert.match(await line.innerText(), /Orientēšanās nodarbība · 1\. vads/);
            await look('studio');
            for (const label of ['Versijas', 'Druka', 'Karte']) { await tab(label); await line.waitFor(); }

            // The grid switched off and on again is on for the participant too.
            const project = () => page.evaluate(() => routeMapStore.create({ storage: localStorage }).get(location.hash.slice(1).split('/')[0]));
            for (const label of ['Bez režģa', 'LKS-92']) {
                await page.locator('.studio-quick button', { hasText: 'Režģis' }).click();
                await page.locator('.studio-pop').getByLabel(label, { exact: true }).check();
                await page.keyboard.press('Escape');
            }
            assert.deepEqual([(await project()).grid.type, (await project()).participantView.grid], ['lks92', true]);
            // A map saved before that repair says what is wrong and mends it with one button.
            await page.evaluate(() => {
                const store = routeMapStore.create({ storage: localStorage }), p = store.get(location.hash.slice(1).split('/')[0]);
                p.points = [[56.95, 24.1], [56.955, 24.11]].map(([lat, lng], i) => ({ id: 'p' + i, name: i ? 'F' : 'S', role: i ? 'finish' : 'start', symbol: 'circle', legend: 'Vieta ' + i, code: '', notes: '', pos: { space: 'wgs84', lat, lng } }));
                p.routes = [{ ...(p.routes[0] || { id: 'rt-1', name: 'Maršruts' }), pointIds: ['p0', 'p1'] }];
                p.participantView.grid = false;
                store.save(p);
            });
            await page.reload();
            assert.equal(await page.getByRole('dialog').count(), 0);

            // Back to the group and then the same map as an existing one.
            const id = new URL(page.url()).hash.slice(1).split('/')[0];
            await line.getByRole('link', { name: 'Atpakaļ uz grupu' }).click();
            await page.locator(`#give-card[data-group="${group}"]`).waitFor();
            await page.goto(site + 'routemap/?' + from);
            await look('saraksts');
            await press('Izmantot šai grupai');
            assert.equal(new URL(page.url()).hash, '#' + id + '/cards');
            await page.getByText('dalībnieka interaktīvajā kartē tas ir izslēgts').waitFor();
            await look('nodot');
            await press('Rādīt režģi dalībniekam');
            await page.getByText('Nesaderību nav').waitFor();
            await page.getByLabel('Esmu pārbaudījis aprēķinātās atbildes').check();
            const [request] = await Promise.all([page.waitForRequest(r => r.isNavigationRequest() && /\/routecards\//.test(r.url())), press('Izveidot kartīti RouteCards')]);
            const sent = new URL(request.url()).searchParams;
            assert.deepEqual([sent.get('activity'), sent.get('group'), /^[0-9a-f]{24}$/.test(sent.get('map'))], [activity, group, true]);
            await page.waitForURL(/\/routecards\//);

            // A group that is gone is said so; RouteMap opened on its own has no group and goes to the plain start page.
            await page.goto(site + 'routemap/?activity=nav&group=nav');
            await page.getByText('vairs nav pieejama').waitFor();
            assert.equal(await line.count(), 0);
            await page.goto(site + 'routemap/');
            await page.getByRole('heading', { name: 'Kartes', exact: true }).waitFor();
            assert.deepEqual([await line.count(), await page.locator('main .map-warn').count(), await page.getByRole('button', { name: 'Izmantot šai grupai' }).count(), await page.locator('.map-return').getAttribute('href')], [0, 0, 0, '../']);
            assert.deepEqual(errors, []);
        } catch (e) { if (shots) await page.screenshot({ path: path.join(shots, 'grupa-' + name + '-kluda.png') }); throw e; } finally { await context.close(); }
    }
    console.log('map-group: OK');
};
if (require.main === module) run(module.exports);
