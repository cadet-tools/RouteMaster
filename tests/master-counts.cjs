'use strict';
// The numbers in the RouteMaster menu and overview are what the pages list (approbation AI-M-01): works of cards and of other modules,
// without archived activities. Synthetic data; RouteGo and RouteLab are stand-ins with the interface their branches have.
const assert = require('node:assert/strict');
const { grade, run } = require('./map-flow.cjs');

module.exports = async ({ browser, site }) => {
    const teacher = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    teacher.setDefaultTimeout(15000);
    const page = await teacher.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const ready = () => page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return !document.querySelector('#startup:not([hidden])')?.checkVisibility?.(); });
    const master = async (hash = '#results') => { await page.goto('about:blank'); await page.goto(site + hash); await page.locator('#nav a[href="#results"] .count').waitFor(); };
    const menu = async () => Object.fromEntries(await page.locator('#nav a:has(.count)').evaluateAll(links => links.map(a => [a.getAttribute('href').slice(1), +a.querySelector('.count').textContent])));
    try {
        const works = [];
        for (const title of ['Pirmā kartīte', 'Otrā kartīte']) {
            await page.goto(site + 'routecards/'); await ready();
            const answers = await page.evaluate(async t => { await createTask(false, true); title = t; refs = sampleRefs(8).slice(0, 2); saveWorkspace(); render(); return refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k]]))); }, title);
            const given = await page.evaluate(() => Object.keys(given).filter(k => given[k]));
            works.push(await grade({ browser, page, site, errors, ready }, title, 'Grupa ' + title, answers, given));
        }
        const key = work => `incidents:${work.context.activity}:${work.context.group}:${work.id}`;
        await master();
        await page.evaluate(names => { for (const name of names) routeSuite.write(name, { count: 2 }); }, works.map(key));
        await master();
        assert.deepEqual(await menu(), { activities: 2, assignments: 2, results: 2, incidents: 4 });
        if (process.env.SHOW) console.log(await page.locator('#res-body').innerHTML());

        // An archived activity leaves the pages, so it leaves the menu as well.
        await page.evaluate(id => { const m = routeSuite.read('master'); m.activities.find(a => a.id === id).archived = true; routeSuite.write('master', m); }, works[0].context.activity);
        await master();
        assert.deepEqual(await menu(), { activities: 1, assignments: 1, results: 1, incidents: 2 });
        const text = await page.locator('#res-body').innerText();
        assert.ok(text.includes('Otrā kartīte') && !text.includes('Pirmā kartīte'), text);

        // Results of other modules: in an open activity and without one they count, in an archived one they do not.
        await teacher.addInitScript(([open, archived]) => {
            if (!open) return;
            const goes = { g1: { activity: open, n: 2 }, g2: { activity: archived, n: 5 }, g3: { activity: null, n: 1 } }, labs = { l1: { activity: open, n: 1 }, l2: { activity: archived, n: 7 } };
            window.routeGoMaster = { store: { issues: () => Object.entries(goes).map(([id, x]) => ({ id, ...(x.activity && { context: { activity: x.activity } }) })), results: id => ({ results: Array(goes[id].n).fill({}) }) } };
            window.routeLabMaster = { tasks: () => Object.entries(labs).map(([id, x]) => ({ task: { id, activity: x.activity } })), results: id => Array(labs[id].n).fill({}) };
        }, [works[1].context.activity, works[0].context.activity]);
        await master();
        assert.equal((await menu()).results, 1 + 3 + 1);
        await master('#overview');
        assert.equal(await page.locator('.dash-stats a[href="#results"] .v').first().textContent(), '5');

        // A module that cannot be read does not take the others with it.
        await teacher.addInitScript(() => { window.routeLabMaster = { tasks() { throw Error('unreadable'); } }; });
        await master();
        assert.equal((await menu()).results, 1 + 3);
        assert.deepEqual(errors, []);
        console.log('master-counts: OK');
    } finally { await teacher.close(); }
};
if (require.main === module) run(module.exports);
