const assert = require('node:assert/strict');

// V5.12.9 targeted check (synthetic data, phone 390 px unless noted):
// 1. After creating an activity, adding a group and choosing a card, the next step is brought under the header.
// 2. The assignment page opened from Master shows that group's session at the top, unfolding an ended one.
// 3. RouteCards «Uzdevumu sākšana»: in-person and remote blocks; active/ready shown newest first; ended folded with count.
// 4. Master activity list: completed activities folded, found by search; active/prepared shown.
// 5. A notification on the same page highlights its object quickly (no fixed start delay).
// 6. Lists at 320/375/390 px: checkbox on the name's line, «Atvērt» in one place, buttons on one line.
module.exports = async ({browser, site}) => {
    const context = await browser.newContext({viewport: {width: 390, height: 760}, isMobile: true, hasTouch: true});
    context.setDefaultTimeout(15000);
    const errors = [];
    const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
    const toolReady = () => page.waitForFunction(() => typeof render === 'function' && typeof workspace === 'object' && !document.querySelector('#startup:not([hidden])')?.checkVisibility?.());
    // The element's top is just under the fixed header (within 70 px of its bottom edge).
    const underHeader = sel => page.waitForFunction(s => { const el = document.querySelector(s), h = document.querySelector('header.top, .top'); if (!el || !h) return false;
        const d = el.getBoundingClientRect().top - h.getBoundingClientRect().bottom, end = scrollY + innerHeight >= document.scrollingElement.scrollHeight - 2;
        return d >= -4 && (d < 70 || (end && el.getBoundingClientRect().top < innerHeight)); }, sel, {timeout: 6000});
    const newActivity = async (name, remote) => {
        await page.goto(site + '#activities');
        await page.locator('#activity [name=name]').fill(name);
        if (remote) { await page.locator('#activity [name=remote][value="1"]').check(); await page.locator('#activity [name=confirmPlan]').check(); }
        await page.locator('#activity button[type=submit]').click();
        await page.waitForURL(/#activities\//);
        await underHeader('[data-focus="activity-groups"]');
        return page.url().split('#activities/')[1];
    };
    const addGroup = async name => {
        await page.locator('#assign [name=newGroup]').fill(name); await page.locator('#assign button[type=submit]').click();
        await page.waitForFunction(n => [...document.querySelectorAll('section[data-focus^="group:"] h2')].some(h => h.textContent.startsWith(n)), name);
        await underHeader('section[data-focus^="group:"]');
    };
    const newCard = async () => {
        await Promise.all([page.waitForURL(/routecards\//), page.locator('#give-card a.button').click()]); await toolReady();
        await page.waitForFunction(() => page === 'editor' && !!workspace.activeId);
        await page.evaluate(() => { title = 'Kartīte V5129'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 3); saveWorkspace(); page = 'qr'; render(); });
        // A new card made in the activity is the group's own session: its row has the time and «Sākt».
        await page.locator('[data-route-time-form] button[type=submit]').first().click(); await page.locator('[data-route-time-form].ok').first().waitFor();
        await require('./start-group.cjs').press(page, page.locator('[data-a=grpStart]').first());
        await page.waitForFunction(() => !!publicTask && routeSuite.assignments(toolContext).some(a => /^#task=/.test(a.learner || '')));
    };
    const libraryCard = async (end = false) => {
        await page.locator('#give-card select').selectOption(await page.locator('#give-card select option', {hasText: 'Kartīte V5129'}).first().getAttribute('value'));
        await page.locator('#give-card button[type=submit]').click();
        await page.locator('.chosen-card').waitFor();
        await underHeader('.chosen-card');
        await Promise.all([page.waitForURL(/routecards\/.*view=qr/), page.locator('.chosen-card a.button').click()]); await toolReady();
        await underHeader('.grp-row.on');
        await page.locator('.grp-row.on [data-route-time-form] button[type=submit]').click();
        await page.locator('.grp-row.on [data-route-time-form].ok').waitFor();
        await page.locator('.grp-row.on [data-a=grpStart]').click();
        await page.waitForFunction(() => !['draft'].includes(groupPhase(workspace.tasks[workspace.activeId])));
        // Wait until the start has reached RouteMaster (the assignment is published there), as a slow runner may lag.
        await page.waitForFunction(() => routeSuite.assignments(toolContext).some(a => a.task === workspace.activeId && !a.draft && /^#task=/.test(a.learner || '')), null, {timeout: 15000});
        if (end) await page.evaluate(() => { workspace.tasks[workspace.activeId].closed = Date.now(); saveWorkspace(); render(); });
        return page.evaluate(() => workspace.activeId);
    };
    try {
        const a1 = await newActivity('V5129 klātienē');
        await addGroup('Grupa A'); await newCard();
        await page.goto(site + '#activities/' + a1);
        await addGroup('Grupa B'); const ended = await libraryCard(true);
        await page.goto(site + '#activities/' + a1);
        await addGroup('Grupa C'); await libraryCard();
        const a2 = await newActivity('V5129 attālināti', true);
        await addGroup('Grupa D'); const remoteRow = await libraryCard();
        // 3. Blocks and order on the start page.
        // V5.12.14: active/ready by kind; all ended in one archive → «Klātienes» / «Attālinātās» → list.
        const blocks = await page.evaluate(() => [...document.querySelectorAll('.grp-block')].map(b => ({kind: b.dataset.grpKind,
            open: [...b.querySelectorAll(':scope > section .grp-row h3')].map(h => h.textContent)})));
        const arch = await page.evaluate(() => { const a = document.querySelector('details.grp-archive'), p = a?.querySelector('details[data-grp-kind="person"]');
            return {folded: !a?.open, summary: a?.querySelector(':scope > summary')?.textContent || '', ended: [...(p?.querySelectorAll('.grp-row h3') || [])].map(h => h.textContent), sub: p?.querySelector(':scope > summary')?.textContent || ''}; });
        const person = blocks.find(b => b.kind === 'person'), remote = blocks.find(b => b.kind === 'remote');
        assert.ok(person && remote, 'in-person and remote blocks');
        assert.deepEqual(person.open.slice(0, 2), ['Grupa C', 'Grupa A'], 'newest first');
        assert.deepEqual([arch.ended, arch.folded, /· 1$/.test(arch.summary.trim()), /Klātienes nodarbības · 1$/.test(arch.sub.trim())], [['Grupa B'], true, true, true], 'ended in the archive, folded, with counts');
        assert.deepEqual(remote.open, ['Grupa D']);
        assert.equal(await page.evaluate(id => !!document.querySelector(`[data-grp-row="${id}"]`), remoteRow), true);
        // 2. Opening the ended group's page from Master unfolds its block and shows it at the top.
        const g = await page.evaluate(id => ({...workspace.tasks[id].routeContext, task: id}), ended);
        await page.goto(site + 'routecards/?' + new URLSearchParams({activity: g.activity, group: g.group, task: g.task, view: 'qr'})); await toolReady();
        await underHeader(`[data-grp-row="${ended}"]`);
        assert.equal(await page.locator(`details.grp-ended:has([data-grp-row="${ended}"])`).evaluateAll(ds => ds.length === 2 && ds.every(d => d.open)), true, 'archive and its list unfolded');
        // 4. Master list: the activity with only an ended group is completed; search finds and opens it.
        await page.evaluate(() => { const m = routeSuite.read('master'); m.activities.push({id:'done-act', name:'Pabeigta V5129', groups:[], tool:'RouteCards', created:1}, {id:'prep-act', name:'Sagatavota V5129', groups:[], tool:'RouteCards', created:2}); routeSuite.write('master', m); });
        await page.goto(site + '#activities');
        assert.equal(await page.locator('#activity-list > ul.rows strong', {hasText: 'V5129 klātienē'}).count(), 1, 'active activity shown');
        assert.equal(await page.locator('#activity-list > ul.rows strong', {hasText: 'Pabeigta V5129'}).count(), 1, 'activity without groups is prepared, not completed');
        // 5. Same-page notification: highlight quickly.
        await page.goto(site + '#activities/' + a1);
        await page.evaluate(([a, gid]) => routeNotices.add({kind:'info', id:'v5129-focus', title:'Pārbaude', href:'#activities/' + a + '/' + gid, target:'group:' + gid}), [a1, g.group]);
        // Measured once the start screen of a fresh page load is gone (it hides the page anyway).
        await page.waitForFunction(() => !document.querySelector('#startup')?.checkVisibility?.());
        await page.evaluate(() => scrollTo(0, 0));
        const t0 = Date.now();
        await page.evaluate(() => routeNotices.go(routeNotices.read().items.find(x => x.id === 'v5129-focus')));
        await page.locator('section.route-focus[data-focus^="group:"]').waitFor({timeout: 3000});
        const delay = Date.now() - t0;
        assert.ok(delay < 900, 'highlight within 900 ms (was ' + delay + ' ms)');
        // 4b. When every session of an activity has ended, it moves to the folded «Pabeigtās»; search opens that part.
        await page.goto(site + 'routecards/?' + new URLSearchParams({activity: g.activity, group: g.group, task: g.task, view: 'qr'})); await toolReady();
        await page.evaluate(a => { for (const r of Object.values(workspace.tasks)) if (r.routeContext?.activity === a && r.published) r.closed = r.closed || Date.now(); saveWorkspace(); render(); }, a1);
        await page.waitForTimeout(600);
        // Slow runners: the ended state reaches Master through storage events — reload until it is there (max 10 s).
        for (let i = 0; i < 10; i++) {
            await page.goto(site + '#activities'); await page.locator('#activity-list').waitFor();
            if (await page.locator('#activity-list details.act-finished strong', {hasText: 'V5129 klātienē'}).count()) break;
            await page.waitForTimeout(1000);
        }
        assert.equal(await page.locator('#activity-list details.act-finished strong', {hasText: 'V5129 klātienē'}).count(), 1, 'completed activity folded');
        assert.equal(await page.locator('#activity-list details.act-finished').evaluate(d => d.open), false);
        await page.locator('[data-filter="#activity-list"]').first().fill('klātienē');
        await page.waitForFunction(() => document.querySelector('#activity-list details.act-finished')?.open === true);
        assert.equal(await page.locator('#activity-list > ul.rows li:not([hidden]) strong', {hasText: 'V5129 attālināti'}).count(), 0, 'search filters the shown part too');
        await page.locator('[data-filter="#activity-list"]').first().fill('');
        // 6. Phone layouts.
        for (const width of [320, 375, 390]) {
            await page.setViewportSize({width, height: 760});
            await page.goto(site + '#overview'); await page.goto(site + '#activities'); await page.locator('#activity-list').waitFor();
            const rows = await page.evaluate(() => [...document.querySelectorAll('#activity-list li:has(> .act-pick)')].filter(li => li.offsetParent).map(li => {
                const box = li.querySelector('.act-pick input').getBoundingClientRect(), name = li.querySelector('.act-main strong').getBoundingClientRect(), open = li.querySelector(':scope > .tools :is(a, button), :scope > a.button')?.getBoundingClientRect();
                if (!open) return {sameLine: true, openRight: 'missing: ' + li.innerHTML.slice(-200), openH: 0};
                return {sameLine: Math.abs(box.top - name.top) < 14 && box.right <= name.left, openRight: Math.round(li.getBoundingClientRect().right - open.right), openH: Math.round(open.height)}; }));
            assert.ok(rows.length >= 2, 'rows at ' + width);
            assert.ok(rows.every(r => r.sameLine), 'checkbox beside the name at ' + width);
            assert.equal(new Set(rows.map(r => r.openRight)).size, 1, '«Atvērt» in the same place at ' + width);
            assert.equal(new Set(rows.map(r => r.openH)).size, 1, 'equal button heights at ' + width);
            await page.goto(site + '#overview'); await page.locator('[data-sess-list]').first().waitFor();
            const buttons = await page.evaluate(() => [...document.querySelectorAll('.dash-row.has-pick .tools :is(.button, button)')].filter(b => b.offsetParent).map(b => ({h: Math.round(b.getBoundingClientRect().height), lines: Math.round(b.scrollHeight / parseFloat(getComputedStyle(b).lineHeight || '20'))})));
            assert.ok(buttons.length > 0);
            assert.equal(new Set(buttons.map(b => b.h)).size, 1, 'session buttons one height at ' + width);
            const picks = await page.evaluate(() => [...document.querySelectorAll('.dash-row.has-pick')].filter(r => r.offsetParent).map(r => { const p = r.querySelector('.sess-pick').getBoundingClientRect(), m = r.querySelector('.dash-row-main').getBoundingClientRect(); return p.right <= m.left + 1 && p.top < m.bottom; }));
            assert.ok(picks.every(Boolean), 'session checkbox beside its text at ' + width);
        }
        assert.deepEqual(errors, []);
        console.log('Passed: V5.12.9 — next step under the header after create/add/choose, start page opens the group (unfolding ended), in-person/remote blocks newest first with ended folded, completed activities folded and searchable, quick same-page highlight, consistent phone lists at 320/375/390.');
    } finally { await context.close(); }
};

if (require.main === module) {
    (async () => {
        const { chromium } = require('playwright');
        const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') });
        const newContext = browser.newContext.bind(browser);
        browser.newContext = async (options = {}) => {
            const context = await newContext(options);
            await context.route(/^https:\/\/script\.google(usercontent)?\.com\//, route => route.abort());
            await context.addInitScript(() => { try { if (!sessionStorage.getItem('route-suite:entry')) sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); } catch { } });
            return context;
        };
        try { await module.exports({ browser, site: process.argv[2] || 'http://127.0.0.1:3036/RouteMaster/' }); } finally { await browser.close(); }
    })().catch(error => { console.error(error); process.exit(1); });
}
