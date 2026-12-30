'use strict';
// RouteMaster as the place where all modules meet (Issue 100, AI-INT-01, AI-INT-03, AI-INT-04): the new activity names what can be given and
// nothing that works is called unfinished; the group leads to every module with its context; the backup text names what the build really holds;
// «Apstiprināt» approves with a real mouse click and with the keyboard at every width and never opens «Posmi». The site is built with all modules.
const assert = require('node:assert/strict');
const { grade, run } = require('./map-flow.cjs');

module.exports = async ({ browser, site }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'lv-LV' }), errors = []; context.setDefaultTimeout(15000);
    const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
    const ready = () => page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return !document.querySelector('#startup:not([hidden])')?.checkVisibility?.(); });
    const open = async hash => { await page.goto('about:blank'); await page.goto(site + hash); await page.locator('#nav a[href="#results"] .count').waitFor({ state: 'attached' }); await page.waitForFunction(() => { const s = document.getElementById('startup'); return !s || s.hidden || !s.checkVisibility(); }); };
    try {
        await page.goto(site + 'routecards/'); await ready();
        const answers = await page.evaluate(async () => { await createTask(false, true); title = 'Klikšķa kartīte'; refs = sampleRefs(8).slice(0, 2); saveWorkspace(); render(); return refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k]]))); });
        const given = await page.evaluate(() => Object.keys(given).filter(k => given[k]));
        const work = await grade({ browser, page, site, errors, ready }, 'Klikšķa kartīte', 'Klikšķa grupa', answers, given), { activity, group } = work.context;

        // Sections can be folded, therefore textContent.
        // AI-INT-01: the form and the overview do not contradict each other.
        await open('#activities'); const form = page.locator('#activity');
        assert.equal(await form.locator('select[name=tool]').count(), 0); assert.doesNotMatch(await form.textContent(), /izstrādē/i);
        for (const name of ['RouteCards', 'RouteGo', 'RouteLab']) assert.ok((await page.locator('#activity-tools').textContent()).includes(name), name);
        await open('#about'); assert.doesNotMatch(await page.locator('#main').textContent(), /izstrādē/i);
        // From the group into each module and back to the same group.
        for (const [block, path] of [['.go-group', 'routego/'], ['.lab-group', 'routelab-lead/'], ['#give-map', 'routemap/']]) {
            await open(`#activities/${activity}/${group}`); await page.locator(block + ' a.button').first().click(); await page.waitForURL(url => url.pathname.endsWith(path));
            const at = new URL(page.url()).searchParams; assert.deepEqual([at.get('activity'), at.get('group')], [activity, group], path);
        }
        await page.goto(site + `routelab-lead/?activity=${activity}&group=${group}#new`); await page.fill('[name=title]', 'Grupas treniņš'); await page.uncheck('[name=practical]'); await page.fill('[name=count]', '1');
        assert.deepEqual([await page.inputValue('[name=activity]'), await page.inputValue('[name=group]')], [activity, group]);
        await page.click('[data-issue]'); await page.waitForSelector('[data-link]');
        await open(`#activities/${activity}/${group}`); await page.locator('.lab-group').getByRole('link', { name: 'Grupas treniņš' }).click(); await page.waitForURL(/routelab-lead\/#task=/);

        // AI-INT-03: the text follows the build.
        for (const lang of ['lv', 'en']) {
            await page.evaluate(l => localStorage.setItem('route-suite:v1:ui-language', l), lang); await open('#data'); const text = await page.locator('.backup-list').textContent();
            for (const name of ['RouteCards', 'RouteCheck', 'RouteMap Studio', 'RouteGo', 'RouteLab']) assert.ok(text.includes(name), lang + ' ' + name);
            assert.match(await page.locator('#main').textContent(), lang === 'lv' ? /Kopijā nav:[^]*PDF/ : /Not in the backup:[^]*PDF/);
        }
        await page.evaluate(() => localStorage.setItem('route-suite:v1:ui-language', 'lv'));

        // AI-INT-04: a mouse click in the middle of the button, at its edges, then Enter and Space.
        const clear = () => page.evaluate(() => { const m = routeSuite.read('master'); m.final = {}; routeSuite.write('master', m); }), finals = () => page.evaluate(() => Object.keys(routeSuite.read('master').final).length);
        for (const hash of ['#results', `#activities/${activity}/${group}`]) for (const width of [1920, 1280, 1024, 820, 390]) for (const how of ['middle', 'right', width % 4 ? 'Space' : 'Enter']) {
            await page.setViewportSize({ width, height: 850 }); await clear(); await open(hash);
            const button = page.locator('.res-table [data-approve]').first(), legs = page.locator('.res-table [data-res-open]').first(), what = [hash.slice(0, 11), width, how].join(' '); await button.evaluate(e => e.scrollIntoView({ block: 'center' }));
            if (/^[A-Z]/.test(how)) { await button.focus(); await page.keyboard.press(how); }
            else {
                const box = await button.boundingBox(), x = how === 'middle' ? box.x + box.width / 2 : how === 'left' ? box.x + 3 : box.x + box.width - 3, y = box.y + box.height / 2;
                const top = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e?.closest('[data-approve]') ? 'button' : e?.outerHTML.slice(0, 160); }, [x, y]); assert.equal(top, 'button', what); await page.mouse.click(x, y);
            }
            await page.locator('.res-table').getByText(/Apstiprināts/).first().waitFor(); assert.equal(await finals(), 1, what); assert.equal(await legs.getAttribute('aria-expanded'), 'false', what);
        }
        assert.deepEqual(errors, []); console.log('master-modules: OK');
    } finally { await context.close(); }
};
if (require.main === module) run(module.exports);
