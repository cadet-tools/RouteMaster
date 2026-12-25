'use strict';
// RouteCards: the preparation steps, the grading approval before the first publication and the buttons between the card,
// «Vērtēšana un laiks» and «Uzdevumu sākšana» (docs/CARD-PREPARE.md). Takes a site URL; works with and without maps.
const assert = require('node:assert/strict');
const path = require('node:path');
const { createServer, runAlone } = require('./remote-server.cjs');

module.exports = async ({ browser, site }) => {
    const errors = [], shots = process.env.ROUTE_SHOTS;
    const ready = page => page.waitForFunction(() => typeof page === 'string' && !document.body.classList.contains('starting') && !document.querySelector('#startup')?.checkVisibility?.());
    const open = async (options = {}) => {
        const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, ...options });
        ctx.setDefaultTimeout(15000); await createServer().mock(ctx);
        const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
        await page.goto(site + 'routecards/?view=editor'); await ready(page);
        await page.evaluate(async () => {
            await createTask(false, true); title = 'Mežaparka maršruts'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 8);
            page = 'editor'; saveWorkspace(); render();
        });
        return { ctx, page };
    };
    const now = page => page.locator('#prepSteps [aria-current=step]').innerText();
    const at = (page, name) => page.waitForFunction(name => page === name, name);

    { // Point 5: the first card goes through every step.
        const { ctx, page } = await open();
        assert.match(await page.locator('#prepSteps p').innerText(), /^1\. solis no 5: Maršruta kartīte\./);
        await page.locator('.page-head [data-a=showQr]').click(); await at(page, 'settings');
        assert.match(await page.locator('#main .notice').first().innerText(), /pārskati vērtēšanas iestatījumus/);
        assert.match(await now(page), /Vērtēšana un laiks/);
        // Not approved: the upper button leads to the approval, not past it.
        await page.locator('#prepNavTop [data-a=showQr]').click();
        assert.equal(await page.evaluate(() => page), 'settings');
        assert.equal(await page.evaluate(() => document.activeElement.hasAttribute('data-prep-approve')), true);
        // Through the menu the page opens, but nothing can be given or started.
        await page.evaluate(() => { page = 'qr'; render(); });
        assert.match(await page.locator('#prepSteps p').innerText(), /^2\. solis no 5/);
        await page.locator('[data-grp-mode][value=person]').check(); await page.locator('.grp-quick summary').click();
        await page.locator('#grpName').fill('1. grupa'); await page.locator('[data-a=grpAdd]').click();
        const first = page.locator('[data-grp-row]', { hasText: '1. grupa' });
        await first.locator('[data-route-time-form] button[type=submit]').click();
        await first.locator('[data-a=grpStart]').click(); await at(page, 'settings');
        assert.equal(await page.evaluate(() => Object.values(workspace.tasks).some(r => r.published) || !!publicTask), false, 'nothing is published without the approval');

        // Point 7: a value typed just before pressing a button is kept, there and back.
        await page.locator('[data-cfg=angle]').fill('3'); await page.locator('#gradingApprove [data-a=page]').click(); await at(page, 'editor');
        await page.locator('#prepNavEnd [data-prep-go=settings]').click(); await at(page, 'settings');
        assert.equal(await page.locator('[data-cfg=angle]').inputValue(), '3');
        assert.match(await page.locator('#gradingApprove dl').innerText(), /±3°/);
        await page.locator('[data-prep-approve]').click(); await at(page, 'qr');
        assert.match(await now(page), /Publicēšana/);
        await first.locator('[data-a=grpStart]').click(); await page.waitForFunction(() => !!publicTask);
        // The task is ready a moment before the page is drawn again. A running session has no preparation steps.
        await page.locator('#prepSteps').waitFor({ state: 'detached' });
        await ctx.close();
    }
    { // A reusable card: approved once, asked again only after a change of the grading.
        const { ctx, page } = await open();
        await page.evaluate(() => { page = 'settings'; render(); });
        await page.locator('[data-prep-approve]').click(); await at(page, 'qr');
        const card = await page.evaluate(() => workspace.activeId);
        await page.reload(); await ready(page);
        const state = fn => page.evaluate(fn);
        assert.equal(await state(() => toolCardReady()), true, 'the approval is saved');
        assert.equal(await state(() => { const old = cfg.limit; cfg.limit = 45; cfg.prep = 5; title = 'Cits nosaukums'; refs[0].angle = '12'; const r = toolCardReady(); cfg.limit = old; return r; }), true, 'time, name and an answer are not grading settings');
        const session = await state(() => { saveWorkspace(); const r = addGroupSession(workspace.activeId, 'A', '', { prep: 3, limit: 30 }); return r.id; });
        assert.equal(await page.evaluate(id => toolCardReady(workspace.tasks[id]), session), true, 'a group of an approved card is ready');
        assert.equal(await state(async () => { await duplicateTask(workspace.activeId); return toolCardReady(); }), true, 'a copy keeps the approval');
        await page.evaluate(async card => { await activate(card); page = 'settings'; render(); }, card);
        assert.equal(await page.locator('#gradingApprove.ok').count(), 1);
        const before = await page.locator('[data-cfg=x]').inputValue();
        await page.locator('[data-cfg=x]').fill('4'); await page.locator('[data-prep-approve]').waitFor();
        await page.locator('[data-cfg=x]').fill(before); await page.locator('#gradingApprove.ok').waitFor();
        for (const change of ['refs[1].over = { angle: 5 }', 'given.angle = true', 'cfg.strict = !cfg.strict', 'cfg.points = { ...cfg.points, to: 3 }'])
            assert.equal(await page.evaluate(code => { const keep = JSON.stringify([refs, given, cfg]); (0, eval)(code); const r = toolCardReady(); [refs, given, cfg] = JSON.parse(keep); return r; }, change), false, change);
        // An older card: published before this version with the same settings, no approval field.
        assert.equal(await page.evaluate(({ card, session }) => {
            for (const r of Object.values(workspace.tasks)) delete r.gradingChecked;
            const none = toolCardReady(workspace.tasks[card]); workspace.tasks[session].published = { id: session };
            return [none, toolCardReady(workspace.tasks[card]), toolCardReady(workspace.tasks[session])].join();
        }, { card, session }), 'false,true,true');
        await ctx.close();
    }
    { // Point 6: the same buttons above and below, one answer state, no jump of the page.
        const { ctx, page } = await open();
        const names = await page.locator('.page-head .actions > *').allInnerTexts();
        assert.deepEqual(names.map(t => t.trim()), ['Jauna kartīte', 'Rādīt atbildes', 'Vērtēšanas iestatījumi', 'Uz uzdevumu sākšanu']);
        assert.deepEqual((await page.locator('#prepNavEnd > *').allInnerTexts()).map(t => t.trim()), ['Rādīt atbildes', 'Vērtēšanas iestatījumi', 'Uz uzdevumu sākšanu']);
        const both = () => page.locator('[data-a=ansToggle]').allInnerTexts().then(list => list.map(t => t.trim()));
        const low = page.locator('#prepNavEnd [data-a=ansToggle]');
        await low.scrollIntoViewIfNeeded(); const top = (await low.boundingBox()).y;
        await low.click(); assert.deepEqual(await both(), ['Slēpt atbildes', 'Slēpt atbildes']);
        assert.ok(Math.abs((await page.locator('#prepNavEnd [data-a=ansToggle]').boundingBox()).y - top) < 60, 'the page stays where it was');
        await page.locator('.page-head [data-a=ansToggle]').click(); assert.deepEqual(await both(), ['Rādīt atbildes', 'Rādīt atbildes']);
        await page.evaluate(() => { page = 'settings'; render(); });
        for (const [place, target] of [['#prepNavTop', 'editor'], ['#gradingApprove', 'editor']]) {
            await page.locator(place + ' [data-a=page]').click(); await at(page, target);
            await page.evaluate(() => { page = 'settings'; render(); });
        }
        await ctx.close();
    }
    // Every page of the way in the sizes of the trial, light and dark, both languages.
    for (const [width, height] of [[360, 780], [375, 812], [390, 844], [820, 1180], [1366, 900], [1920, 1080]]) for (const theme of ['light', 'dark']) {
        const phone = width < 500, { ctx, page } = await open({ viewport: { width, height }, isMobile: phone, hasTouch: phone, colorScheme: theme });
        await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, theme);
        for (const view of ['editor', 'settings', 'qr', 'given']) {
            await page.evaluate(view => {
                if (view === 'given') { toolConfirmGrading(); addGroupSession(workspace.activeId, 'Jaunsardzes 1. grupa', 'Testa skola', { prep: 3, limit: 45 }); toolGiveMode = 'person'; }
                page = view === 'given' ? 'qr' : view; render();
            }, view);
            const bad = await page.evaluate(() => {
                const out = [], main = document.querySelector('#main'), wide = document.documentElement.clientWidth;
                if (document.documentElement.scrollWidth > wide + 1) out.push('page overflow ' + document.documentElement.scrollWidth);
                for (const el of main.querySelectorAll('.prep-steps li > *, .prep-nav > *, .page-head .actions > *, .mode-card, .grp-facts span, .grp-give .button, .prep-steps p')) {
                    const r = el.getBoundingClientRect(); if (!r.width) continue;
                    if (r.left < -1 || r.right > wide + 1) out.push('outside: ' + el.innerText);
                    if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth) out.push('cut: ' + el.innerText);
                    if (el.matches('button, .button, .mode-card') && r.height < 40) out.push('low: ' + el.innerText + ' ' + r.height);
                }
                for (const box of main.querySelectorAll('.prep-nav, .page-head .actions, .prep-steps ol, .mode-pick')) {
                    const list = [...box.children].map(el => el.getBoundingClientRect()).filter(r => r.width);
                    list.forEach((a, i) => list.slice(i + 1).forEach(b => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push('overlap in ' + box.className); }));
                }
                return out;
            });
            if (shots) await page.screenshot({ path: path.join(shots, `prep-${width}-${theme}-${view}.png`), fullPage: true });
            assert.deepEqual(bad, [], `${view} ${width} ${theme}`);
        }
        await ctx.close();
    }
    { // English.
        const { ctx, page } = await open();
        await page.evaluate(() => { localStorage.setItem('route-suite:v1:ui-language', 'en'); }); await page.goto(site + 'routecards/?view=editor'); await ready(page);
        const text = async view => { await page.evaluate(view => { page = view; toolGiveMode = 'person'; render(); }, view); return page.locator('#main').evaluate(el => [...el.querySelectorAll('#prepSteps, .prep-nav, #gradingApprove, .grp-give, .page-head')].map(x => x.innerText).join('\n')); };
        for (const view of ['editor', 'settings', 'qr']) { const t = (await text(view)).replace(/Mežaparka maršruts/g, ''); assert.doesNotMatch(t, /[āčēģīķļņšūž]/i, view + ': ' + t); }
        await ctx.close();
    }
    assert.deepEqual(errors, []);
    console.log('card preparation: ok');
};
if (require.main === module) runAlone(module.exports);
