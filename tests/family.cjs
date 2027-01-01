'use strict';
// All result-bearing modules in one build and one leader's browser (docs/INTEGRATION-PLAN.md, section 7): a card, a RoutePlay course and a RouteLab
// work are given, done and received; the counters agree; one backup restores everything on an empty device; two devices merge without loss;
// clearing leaves nothing. The site is built with ROUTE_MAP, ROUTE_PLAY_DEMO, ROUTE_TOOLS_DEMO and ROUTE_LAB. Synthetic data.
const assert = require('node:assert/strict');
const { grade, run } = require('./map-flow.cjs'), X = require('../apps/learning-content/practical.js');

module.exports = async ({ browser, site }) => {
    const errors = [], contexts = [];
    const open = async options => {
        const context = await browser.newContext({ locale: 'lv-LV', ...options }); contexts.push(context); context.setDefaultTimeout(15000);
        const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message)); return page;
    };
    const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
    const ready = page => page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return !document.querySelector('#startup:not([hidden])')?.checkVisibility?.(); });
    const master = async (page, hash) => { await page.goto('about:blank'); await page.goto(site + hash); await page.locator('#nav a[href="#results"] .count').waitFor(); };
    const results = page => page.evaluate(() => +document.querySelector('#nav a[href="#results"] .count').textContent);
    // What every device must hold, by module.
    const held = page => page.evaluate(() => {
        const suite = Object.keys(localStorage).filter(k => k.startsWith('route-suite:v1:')).map(k => k.slice(15)), all = kind => suite.filter(k => k.startsWith(kind + ':'));
        const go = all('go-results').flatMap(k => routeSuite.read(k).results.map(r => r.id || r.person?.name || JSON.stringify(r).length)).length, lab = routeLabMaster.tasks().reduce((n, x) => n + routeLabMaster.results(x.task.id).length, 0);
        return { cards: all('results').reduce((n, k) => n + routeSuite.read(k).results.length, 0), go, lab, maps: all('map').length, published: all('map-pub').length, courses: all('go-course').length, issues: all('go-issue').length, activities: routeSuite.read('master').activities.length };
    });
    const give = async (page, text, reply) => { await master(page, '#inbox'); await page.locator('#intake [name=code]').fill(text); await page.locator('#intake [name=code]').press('Enter'); await page.getByText(reply).first().waitFor(); };
    try {
        const lead = await open({ viewport: { width: 1280, height: 900 } });
        // A card, to the grade in RouteCheck.
        await lead.goto(site + 'routecards/'); await ready(lead);
        const answers = await lead.evaluate(async () => { await createTask(false, true); title = 'Saimes kartīte'; refs = sampleRefs(8).slice(0, 2); saveWorkspace(); render(); return refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k]]))); });
        const given = await lead.evaluate(() => Object.keys(given).filter(k => given[k]));
        await grade({ browser, page: lead, site, errors, ready: () => ready(lead) }, 'Saimes kartīte', '1. grupa', answers, given);

        // A course from the RoutePlay examples; one of them already has four results.
        await lead.goto(site + 'routeplay/demo/'); await lead.getByRole('button', { name: 'Sagatavot paraugus' }).click(); await lead.locator('[data-demo=old]').waitFor();
        const start = await lead.locator('[data-demo-start=old]').getAttribute('href');
        const codes = await lead.evaluate(() => { const { secrets } = routePlayDemo.items().find(x => x.kind === 'old').issue.course; return ['p31', 'p32', 'pF'].map(id => secrets[id].code); });
        const runner = await open(phone); await runner.goto(start);
        await runner.locator('[data-run=name]').fill('Testa Skrējējs'); await runner.getByRole('button', { name: 'Tālāk' }).click(); await runner.locator('[data-run=start]').click();
        for (const code of codes) { await runner.locator('[data-run=code]').click(); await runner.locator('.go-code-input').fill(code); await runner.getByRole('button', { name: 'Atzīmēt', exact: true }).click(); await runner.locator('.go-code-input').waitFor({ state: 'detached' }); }
        await runner.locator('[data-run=copy]').waitFor(); const course = await runner.locator('[data-run=copy]').getAttribute('data-link');

        // A RouteLab work.
        await lead.goto(site + 'routelab-lead/#new'); await lead.fill('[name=title]', 'Mēroga darbs'); await lead.uncheck('[name=practical]'); await lead.fill('[name=count]', '1'); await lead.click('.lab-exact summary'); await lead.fill('[name=own-scale-length]', '5'); await lead.click('[data-issue]');
        const learner = await open(phone); await learner.goto(await lead.inputValue('[data-link]')); await learner.click('[data-begin]'); await learner.fill('#lab-name', 'Anna Paraugs'); await learner.click('[data-name-ok]'); await learner.waitForSelector('[data-check]');
        const exercise = await learner.evaluate(() => labStore.sessions()[0].items[0].exercise); await learner.fill('#lab-value', String(X.answer(exercise)).replace('.', ',')); await learner.click('[data-check]'); await learner.click('[data-next]');
        await learner.waitForSelector('#lab-result-text', { state: 'attached' }); await learner.waitForFunction(() => document.getElementById('lab-result-text').value); const lab = await learner.inputValue('#lab-result-text');

        // Both are received in the same place; the menu, the results page and the activity agree.
        await give(lead, course, /Testa Skrējējs/); await give(lead, lab, /[Ss]aņemts/); await give(lead, lab, /Jau saņemts/);
        const have = await held(lead);
        assert.deepEqual([have.cards, have.go, have.lab], [1, 5, 1]);
        await master(lead, '#results'); assert.equal(await results(lead), 7);
        const page = await lead.locator('#main').innerText(); for (const text of ['Saimes kartīte', 'Testa Skrējējs', 'Mēroga darbs']) assert.ok(page.includes(text), 'results page: ' + text);
        if (process.env.FAMILY_SHOTS) await lead.screenshot({ path: process.env.FAMILY_SHOTS + '/family-results.png', fullPage: true });

        // One backup, an empty device.
        const password = 'isolated-test-fixture'; await master(lead, '#data'); await lead.locator('#archive [name=password]').fill(password);
        const [download] = await Promise.all([lead.waitForEvent('download'), lead.locator('#archive button[value=save]').click()]), file = await download.path();
        const other = await open({ viewport: { width: 1280, height: 900 } }); await other.goto(site + '#data'); await other.locator('#archive [name=password]').fill(password); await other.locator('#archive [name=archiveFile]').setInputFiles(file); // The page opens the overview and then reloads itself; leaving earlier would interrupt it.
        await other.evaluate(() => { window.beforeRestore = true; }); await other.locator('#archive button[value=restore]').click(); await other.waitForFunction(() => !window.beforeRestore && document.readyState === 'complete'); await other.waitForURL(/#overview$/);
        await master(other, '#results'); assert.deepEqual(await held(other), have); assert.equal(await results(other), 7);
        const entries = p => p.evaluate(() => instructorBackup.keys().sort().map(k => [k, localStorage.getItem(k)]));
        const base = await entries(lead), kept = new Map(await entries(other));
        for (const [key, value] of base) if (!key.endsWith(':notices')) assert.equal(kept.get(key), value, 'restored: ' + key);
        // The keys came along: a result can still be opened and graded there.
        await other.goto(site + 'routelab-lead/'); await other.click('[data-task]'); assert.match(await other.locator('[data-ready]').innerText(), /1/);

        // Each device approves or receives something of another module; the merge keeps all of it and asks nothing.
        await master(lead, '#results'); await lead.locator('#go-results [data-go-approve]').first().click(); await lead.locator('#go-results').getByText('Apstiprināts').first().waitFor();
        await master(other, '#groups'); await other.locator('#group input').fill('Otrās ierīces grupa'); await other.locator('#group button').click();
        await other.goto(site + 'routelab-lead/#new'); await other.fill('[name=title]', 'Otrs darbs'); await other.uncheck('[name=practical]'); await other.fill('[name=count]', '1'); await other.click('[data-issue]'); await other.waitForSelector('[data-link]'); await master(other, '#overview');
        const [mine, theirs] = [await entries(lead), await entries(other)]; await master(lead, '#data');
        const merged = await lead.evaluate(([o, a, b]) => ['mine', 'theirs'].map(side => routeMerge.merge(o, a, b, side)), [base, mine, theirs]);
        for (const { entries: list, conflicts } of merged) {
            assert.deepEqual(conflicts, []); const all = JSON.stringify(list), keys = list.map(([k]) => k);
            assert.ok(all.includes('Otrās ierīces grupa') && all.includes('Otrs darbs') && all.includes('Mēroga darbs') && all.includes('Saimes kartīte'));
            for (const [key] of [...mine, ...theirs]) assert.ok(keys.includes(key), 'lost in the merge: ' + key);
            const changed = mine.filter(([k, v]) => k.includes(':go-') && v !== new Map(base).get(k)); for (const [k, v] of changed) assert.deepEqual(JSON.parse(new Map(list).get(k)), JSON.parse(v));
        }
        assert.deepEqual(merged[0].entries.length, merged[1].entries.length);

        // Full clearing takes every module along, the picture databases included.
        await lead.locator('#wipe-all').click(); await lead.locator('#wipe-ok').check(); await lead.locator('#wipe-code').fill(await lead.locator('dialog .danger-code').textContent()); await lead.locator('dialog #wipe-go').click(); await lead.waitForTimeout(2500);
        const left = await lead.evaluate(async () => ({ keys: Object.keys(localStorage).filter(k => /go-|lab-lead|map(-pub)?:|results:|assignment:|tasks?:/.test(k)), databases: (await indexedDB.databases()).map(d => d.name).filter(n => /map|lab|demo/.test(n)) }));
        assert.deepEqual(left, { keys: [], databases: [] });
        assert.deepEqual(errors, []); console.log('family: OK');
    } finally { for (const c of contexts) await c.close(); }
};
if (require.main === module) run(module.exports);
