'use strict';
// Simulated training grid in RouteWrite: a paper task names the simulated scale on every page until the work is sent (the task is cleared from the device then), and a task without
// `sim` shows nothing new. The interactive map is checked in write-map-panel, part `simulated`.
// node tests/write-simulation.cjs <build>   Synthetic data only.
const assert = require('node:assert/strict');
const { BASE, serve, ready, publishTask, finishTutorial, fillPerson, launch } = require('./write-map-lib.cjs');

async function main(dir) {
    const browser = await launch(), errors = [];
    const open = async (task, options, before) => {
        const { context } = await serve(browser, dir, options), page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(BASE + 'routewrite/' + task.link.slice(task.link.indexOf('#'))); await ready(page);
        if (before) await before(page);
        await finishTutorial(page); await fillPerson(page);
        return { page, context };
    };
    const line = page => page.locator('#main .route-sim');
    const shot = (page, name) => process.env.SHOTS ? page.screenshot({ path: process.env.SHOTS + '/sim-' + name + '.png' }) : null;
    try {
        for (const [sim, title, text] of [[{ scale: 25000, realScale: 5000 }, 'Simulēts mācību režģis 1:25 000', '1 km kartē = 200 m dabā'],
            // Another pair of scales needs no change in the program.
            [{ scale: 50000, realScale: 10000 }, 'Simulēts mācību režģis 1:50 000', '1 km kartē = 200 m dabā'], [{ scale: 25000, realScale: 4000 }, 'Simulēts mācību režģis 1:25 000', '1 km kartē = 160 m dabā']]) {
            const task = await publishTask(browser, dir, { cfg: { limit: 0 }, patch: { sim } });
            for (const [name, view] of Object.entries({ phone: { viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true }, computer: { viewport: { width: 1366, height: 768 } } })) {
                const same = async (page, at) => { await line(page).waitFor(); assert.equal(await line(page).count(), 1, at); assert.equal((await line(page).innerText()).replace(/\s+/g, ' ').trim(), title + ' ' + text, at); };
                const { page, context } = await open(task, view, page => same(page, 'before the work'));
                await same(page, 'work'); await shot(page, name + '-work');
                await page.evaluate(() => scrollTo(0, 400)); await page.waitForTimeout(200);
                assert.ok(await line(page).evaluate(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'stays in sight while scrolling');
                assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sticks out');
                await page.evaluate(() => { subview = 'preview'; render(); }); await same(page, 'review'); await shot(page, name + '-review');
                await context.close();
            }
        }
        // The result: in person `sim` comes with it, remotely the server does not know it and the device adds what it kept.
        const scales = { scale: 25000, realScale: 5000 };
        for (const remote of [false, true]) for (const sim of [scales, undefined]) {
            const at = (remote ? 'remote' : 'in person') + (sim ? '' : ', ordinary task');
            const { page, context } = await open(await publishTask(browser, dir, { cfg: { limit: 0 }, patch: { ...(sim && { sim }), ...(remote && { rm: 1, ib: 'a'.repeat(20) }) } }), { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
            await page.evaluate(async () => { await submit(); render(); }); await page.waitForFunction(() => subview === 'sent' && !!completionView);
            await Promise.all([page.waitForEvent('load'), page.evaluate(async ([remote, sim]) => {
                const row = '1'.repeat(fields.length), detail = { v: 2, name: 'Anna Testa', pct: 100, lv: 'augsts', gr: 10, pt: [5, 5], c: [5, 0, 0, 0], r: Array(5).fill(row), f: fields.map(([k]) => k), exp: Date.now() + 6e5 };
                if (remote) { routePid.keep(completionView.attempt, { detail, pid: 'ABCD' }); return routeRemoteSummaryOpen(); }
                history.replaceState(null, '', new URL(await encodeFeedback(completionView.id, completionView.attempt, { ...detail, rm: 0, ...(sim && { sim }) })).hash); location.reload();
            }, [remote, sim])]);
            await ready(page); await page.waitForFunction(() => page === 'result' && !!fbView);
            await page.locator('.fbx-mode', { hasText: remote ? 'Izpildīts attālināti' : 'Izpildīts klātienē' }).waitFor();
            assert.equal(await line(page).count(), sim ? 1 : 0, at);
            if (sim) { assert.match(await line(page).innerText(), /Simulēts mācību režģis 1:25 000/, at); await shot(page, 'result-' + (remote ? 'remote' : 'person')); }
            await context.close();
        }
        for (const sim of [undefined, { scale: 25000, realScale: 25000 }, { scale: '25000' }, 'x']) {
            const { page, context } = await open(await publishTask(browser, dir, { cfg: { limit: 0 }, patch: sim === undefined ? {} : { sim } }), { viewport: { width: 1366, height: 768 } });
            await page.waitForTimeout(200); assert.equal(await line(page).count(), 0, 'no line for ' + JSON.stringify(sim));
            await context.close();
        }
        assert.deepEqual(errors, []);
        console.log('write-simulation: OK');
    } finally { await browser.close(); }
}
main(process.argv[2]).catch(error => { console.error(error); process.exit(1); });
