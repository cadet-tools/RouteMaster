'use strict';
// A published group task always keeps its participant link, also when another save lands while the link is still being packed.
// Before 5.19.531 such a task showed in RouteMaster as «Publicēšana apturēta» and was missing in «Uzdevumu sākšana»
// (seen as 5 rows of 6 in sim-grid-flow). node tests/publish-link.cjs [site]   Synthetic data only.
const assert = require('node:assert/strict');
const { run } = require('./map-flow.cjs');

module.exports = async ({ browser, site }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); ctx.setDefaultTimeout(15000);
    const page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
    const ready = () => page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return true; });
    try {
        await page.goto(site + 'routecards/'); await ready();
        await page.evaluate(async () => { await createTask(false, true); title = 'Saites tests'; refs = sampleRefs(8).slice(0, 2); saveWorkspace(); });
        await page.goto(site + '#activities');
        await page.locator('#activity [name=name]').fill('Saites aktivitāte'); await page.locator('#activity button[type=submit]').click();
        await page.waitForURL(/#activities\//);
        await page.locator('#assign [name=newGroup]').fill('Saites grupa'); await page.locator('#assign button[type=submit]').click();
        await page.locator('#give-card select').selectOption({ label: await page.locator('#give-card select option', { hasText: 'Saites tests' }).textContent() });
        await page.locator('#give-card button[type=submit]').click();
        await Promise.all([page.waitForURL(/routecards\/.*view=qr/), page.locator('.chosen-card a.button').click()]); await ready();

        const step = action => page.evaluate(async action => {
            const pack = packObj; let saves = 0;
            // The other save, at the worst moment: the task is ready, its link is not.
            packObj = async value => { saveWorkspace(); saves++; return pack(value); };
            try { if (action === 'start') { cfg.limit = 30; cfg.prep = 1; await startSession(); } else await publish(true); } finally { packObj = pack; }
            const stored = routeSuite.read('assignment:' + routeSuite.suffix(toolContext) + ':' + workspace.activeId);
            return { saves, learner: stored.learner, expected: new URL(assignmentLink, location.href).hash, start: publicTask.start || 0 };
        }, action);
        const published = await step('publish');
        assert.ok(published.saves > 0); assert.match(published.expected, /^#task=[\w-]+$/);
        assert.equal(published.learner, published.expected, 'the stored task has its participant link');
        const started = await step('start');
        assert.ok(started.start > 0 && started.expected !== published.expected);
        assert.equal(started.learner, started.expected, 'after the common start the stored link has the time too');

        await page.goto(site + '#overview'); await page.locator('#start-tasks').click();
        const row = page.locator('.start-dialog .start-scroll [data-search]', { hasText: 'Saites aktivitāte' });
        assert.match(await row.innerText(), /Publicēts/);
        assert.deepEqual(errors, []);
        console.log('publish-link: OK');
    } finally { await ctx.close(); }
};
if (require.main === module) run(module.exports);
