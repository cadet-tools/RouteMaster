'use strict';
const assert = require('node:assert/strict');
const { run } = require('./map-flow.cjs');

// The activity and the group travel from RouteMaster to RouteMap and RouteCards and back (Aprobācija 27, points 1 and 6).
// Synthetic data; the site must be built with ROUTE_MAP=1 and an engine (tests/routemap-engine-stub.js or engine.js).
module.exports = async ({ browser, site }) => {
    for (const [device, options] of [['dators', { viewport: { width: 1280, height: 900 } }], ['telefons', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
        const context = await browser.newContext(options), errors = [];
        context.setDefaultTimeout(15000);
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        const ready = () => page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return !document.querySelector('#startup:not([hidden])')?.checkVisibility?.(); });
        const press = name => page.getByRole('button', { name, exact: true }).click();
        const params = () => Object.fromEntries(new URL(page.url()).searchParams);
        const fits = async where => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${device}: ${where} fits the width`);
        const step = n => page.locator('.flow-steps li').nth(n).innerText();
        const shot = async name => { if (!process.env.ROUTE_TEST_SHOTS) return; await page.locator('.flow-steps').first().scrollIntoViewIfNeeded({ timeout: 300 }).catch(() => { }); await page.screenshot({ path: `${process.env.ROUTE_TEST_SHOTS}/${device}-${name}.png` }); };
        try {
            await page.goto(site + '#activities');
            await page.locator('#activity [name=name]').fill('Orientēšanās');
            await page.locator('#activity button[type=submit]').click();
            await page.waitForURL(/#activities\//);
            await page.locator('#assign [name=newGroup]').fill('9.c');
            await page.locator('#assign button[type=submit]').click();
            await page.locator('#give-card').waitFor();
            const { activity, group } = await page.evaluate(() => { const a = routeSuite.read('master').activities[0]; return { activity: a.id, group: a.groups[0] }; });
            const groupPage = site + `#activities/${activity}/${group}`, here = { activity, group };
            const toGroup = async () => { await page.goto('about:blank'); await page.goto(groupPage); await page.locator('#give-card').waitFor(); };

            // Nothing chosen: all four ways are there, and the page says that there is no card.
            assert.match(await step(1), /vēl nav/);
            assert.equal(await page.getByText('Šai grupai vēl nav kartītes').count(), 1);
            await page.getByText('RouteMap vēl nav nevienas kartes').waitFor();
            await fits('group page'); await shot('1-tuksa-grupa');

            // A new map: the dialog opens at once, the group is named, and the card comes back to this group.
            await page.locator('#give-map a.button', { hasText: 'Jauna karte' }).click();
            await page.waitForURL(/\/routemap\//);
            await page.getByRole('dialog').getByLabel('Nosaukums').fill('Meža karte');
            await press('Izveidot');
            await page.waitForFunction(() => /^#map-/.test(location.hash));
            assert.deepEqual(params(), here, 'the group stays in the address and the dialog is not opened again by a reload');
            await page.getByText('Karte grupai: Orientēšanās · 9.c').first().waitFor();
            const map = { id: new URL(page.url()).hash.slice(1).split('/')[0] };
            await press('Likt punktus');
            const canvas = page.locator('.map-canvas'), nearer = page.locator('.leaflet-control-zoom-in');
            for (let i = 0; i < 6 && await nearer.count(); i++) { await nearer.click(); await page.waitForTimeout(350); }
            const box = await canvas.boundingBox();
            for (const [x, y] of [[.3, .6], [.5, .35], [.7, .55]]) await canvas.click({ position: { x: box.width * x, y: box.height * y } });
            await page.waitForFunction(id => JSON.parse(localStorage.getItem('route-suite:v1:map:' + id)).points.length === 3, map.id);
            const send = async () => {
                if (!page.url().endsWith('/cards')) await page.locator('.map-tabs').getByRole('link', { name: 'Nodot RouteCards', exact: true }).click();
                await page.getByLabel('Esmu pārbaudījis aprēķinātās atbildes').check();
                await shot('2-nodosana');
                await Promise.all([page.waitForURL(/\/routecards\//), page.getByRole('button', { name: 'Izveidot kartīti RouteCards' }).click()]);
                await ready();
            };
            await send();
            const card = await page.evaluate(() => ({ id: activeRecord().id, page, title, group, bound: activeRecord().routeContext, map: activeRecord().mapLink.projectId, use: activeRecord().mapUse, tasks: Object.values(workspace.tasks).filter(r => r.mapLink).length }));
            assert.deepEqual([card.page, card.group, card.bound, card.map, card.tasks], ['editor', '9.c', here, map.id, 1]);
            assert.deepEqual([params().activity, params().group, params().task, params().map], [activity, group, card.id, undefined]);
            await fits('card'); await shot('3-kartite');
            await page.reload(); await ready();
            assert.equal(await page.evaluate(() => activeRecord().id), card.id, 'a reload keeps the same card');

            // Back in RouteMaster the group has a prepared task that is not started.
            await toGroup();
            assert.ok((await step(1)).includes(card.title));
            assert.match(await step(2), /uzdevums sagatavots, vēl nav sākts/);
            assert.equal(await page.getByText('Šai grupai vēl nav kartītes').count(), 0);
            assert.equal(await page.locator('[data-sess-list=grp] .dash-row').count(), 1);
            assert.match(await page.locator('[data-sess-list=grp] [data-map-kind]').innerText(), /Kartes veids: nav izvēlēts/);
            await fits('group page with a card'); await shot('4-sagatavots');

            // The task of the group cannot start until the kind of map is chosen; the choice is seen in RouteMaster.
            await page.locator('[data-sess-list=grp] .open-task').click(); await page.waitForURL(/view=qr/); await ready();
            await page.evaluate(() => { toolConfirmGrading(); render(); });
            assert.match(await page.evaluate(() => publish(true).then(() => 'published', e => e.message)), /izvēlies dalībnieka kartes veidu/);
            const choice = page.locator(`[data-map-kind-of="${card.id}"]`);
            assert.equal(await choice.locator('input:checked').count(), 0);
            await choice.locator('[value=digital]').check(); await choice.scrollIntoViewIfNeeded();
            await fits('kind of map'); await shot('4b-kartes-veids');
            const task = await page.evaluate(async () => { await publish(true); return { map: !!publicTask.mp, group: publicTask.group }; });
            assert.deepEqual(task, { map: true, group: '9.c' });
            await toGroup();
            assert.equal(await page.locator('[data-sess-list=grp] [data-map-kind]').innerText(), 'Kartes veids: interaktīva');
            assert.match(await step(2), /QR, saite un īsais kods gatavi/);

            // An existing map: straight to the handover of that map, and the back link returns to the group.
            await page.locator('#give-map select').selectOption(map.id);
            await page.locator('#give-map button[type=submit]').click();
            await page.waitForURL(/\/routemap\//);
            assert.deepEqual(params(), here);
            assert.equal(new URL(page.url()).hash, `#${map.id}/cards`);
            const back = await page.evaluate(() => [...document.querySelectorAll('a')].filter(a => a.textContent.trim().endsWith('RouteMaster')).map(a => a.href));
            assert.ok(back.length && back.every(href => href === groupPage), 'back links lead to the group: ' + back);
            await send();
            assert.deepEqual(await page.evaluate(() => [activeRecord().routeContext, group]), [here, '9.c']);

            // The way that starts in RouteMap stays: no group, a card in the library.
            await page.goto(site + `routemap/#${map.id}/cards`);
            await send();
            const loose = await page.evaluate(() => ({ id: activeRecord().id, title, template: activeRecord().cardTemplate, bound: activeRecord().routeContext }));
            assert.equal(loose.template, true); assert.equal(loose.bound, undefined);

            // Another group takes that card: chosen, then prepared. The two messages never contradict each other.
            await toGroup();
            await page.locator('#assign [name=newGroup]').fill('9.d');
            await page.locator('#assign button[type=submit]').click();
            await page.locator('.flow-steps li', { hasText: '9.d' }).waitFor();
            await page.locator('#give-card select').selectOption(loose.id);
            await page.locator('#give-card button[type=submit]').click();
            await page.locator('.chosen-card').waitFor();
            assert.match(await step(1), /izvēlēta, uzdevums vēl jāsagatavo/);
            assert.equal(await page.getByText('Šai grupai vēl nav kartītes').count(), 0);
            assert.match(await page.locator('.chosen-card').innerText(), /Uzdevums grupai vēl nav sagatavots/);
            await fits('chosen card'); await shot('5-izveleta');
            await Promise.all([page.waitForURL(/routecards\/.*view=qr/), page.locator('.chosen-card a.button').click()]); await ready();
            assert.equal(await page.evaluate(() => activeRecord().cardId), loose.id);

            // A group that no longer exists: RouteMap still works, without sending anything to a wrong place.
            await page.goto(site + `routemap/?activity=${activity}&group=nav-tadas#${map.id}/cards`);
            await page.getByRole('button', { name: 'Izveidot kartīti RouteCards' }).waitFor();
            assert.equal(await page.getByText('Karte grupai:').count(), 0);
            assert.deepEqual(errors, []);
        } finally { await context.close(); }
    }
    console.log('map-context: OK');
};
if (require.main === module) run(module.exports);
