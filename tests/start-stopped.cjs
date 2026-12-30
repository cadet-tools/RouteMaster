'use strict';
// Practical trial of 24.12.2026, RouteMaster side. Point 19: «Uzdevumu sākšana» in the overview leads to the existing start
// page, with a choice when there is more than one assignment or card. Point 21: a stopped work that the participant hands in
// without permission is received, graded and marked, in person and remotely; how it ended is not counted as an incident.
const assert = require('node:assert/strict');
const path = require('node:path');
const { createServer, runAlone } = require('./remote-server.cjs');

module.exports = async ({ browser, site }) => {
    const errors = [], shots = process.env.ROUTE_SHOTS, only = process.env.ROUTE_PART;
    const shot = (page, name) => shots ? page.screenshot({ path: path.join(shots, 'start-' + name + '.png'), fullPage: true }) : null;
    const ready = page => page.waitForFunction(() => typeof page === 'string' && !document.body.classList.contains('starting') && !document.querySelector('#startup')?.checkVisibility?.());
    const open = async (server, viewport = { width: 1366, height: 900 }) => {
        const ctx = await browser.newContext({ viewport }); ctx.setDefaultTimeout(30000); await server.mock(ctx);
        const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
        return { ctx, page };
    };
    const makeCard = async (page, titleText) => {
        await page.goto(site + 'routecards/?view=editor'); await ready(page);
        return page.evaluate(async titleText => {
            await createTask(false, true); title = titleText; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 2);
            activeRecord().prepApproved = Date.now(); saveWorkspace(); return workspace.activeId;
        }, titleText);
    };
    const start = async page => {
        await page.goto(site + '#overview'); await page.reload();
        await page.locator('#start-tasks').click();
    };
    // The leader's way from the overview to a started session of one group.
    const session = async (page, titleText, group, remote) => {
        const card = await makeCard(page, titleText);
        const ids = await page.evaluate(([group, remote]) => {
            const data = routeSuite.read('master') || { activities: [], groups: [], people: [], final: {} }, g = crypto.randomUUID(), a = crypto.randomUUID();
            data.groups.push({ id: g, name: group });
            data.activities.push({ id: a, name: 'Aktivitāte ' + group, groups: [g], tool: 'RouteCards', finalApproval: true, remote, ...(remote ? { seats: 3 } : {}) });
            routeSuite.write('master', data); routeSuite.write('master-profile', 'Ilze Ozola');
            return { activity: a, group: g };
        }, [group, remote]);
        await page.goto(site + 'routecards/?' + new URLSearchParams({ ...ids, card, view: 'qr' })); await ready(page);
        await page.waitForFunction(() => page === 'qr' && !!activeRecord()?.routeContext);
        return { ...ids, card, task: await page.evaluate(() => workspace.activeId) };
    };
    const publish = async (page, task, remote) => {
        const row = page.locator(`[data-grp-row="${task}"]`);
        if (remote) await page.waitForFunction(() => !!routeInbox.current());
        await row.locator('[data-route-time-form] button[type=submit]').click(); await row.locator('[data-route-time-form].ok').waitFor();
        await row.locator('[data-a=grpStart]').click();
        const approve = page.locator('[data-prep-approve]');
        await page.waitForFunction(() => !!publicTask || !!document.querySelector('[data-prep-approve]'));
        if (await approve.count()) { await approve.click(); await row.locator('[data-a=grpStart]').click(); }
        await page.waitForFunction(() => !!publicTask && !!assignmentLink);
        return remote ? (await page.locator('#remote-give textarea').inputValue()).match(/https?:\S+/)[0] : page.evaluate(() => assignmentLink);
    };

    if (!only || only === 'start') {
        const server = createServer(), { ctx, page } = await open(server);
        try {
            await start(page);
            await page.locator('dialog.start-dialog[open]', { hasText: 'Vēl nav nevienas sagatavotas kartītes' }).waitFor();
            assert.equal(await page.locator('.start-dialog a[href*="view=editor"]').count(), 1, 'without cards the next step is a new card');
            await page.locator('[data-start-close]').click(); await page.locator('.start-dialog').waitFor({ state: 'detached' });
            const first = await makeCard(page, 'Viena kartīte');
            await start(page); await page.waitForURL(/routecards\/.*view=qr/); await ready(page);
            assert.deepEqual(await page.evaluate(() => [page, workspace.activeId]), ['qr', first], 'one card opens at once');
            const own = await session(page, 'Grupas kartīte', 'Alfa', false);
            for (const width of [1366, 390]) {
                await page.setViewportSize({ width, height: 844 }); await start(page);
                const box = page.locator('dialog.start-dialog[open]'); await box.waitFor();
                assert.match(await box.innerText(), /Grupas kartīte[\s\S]*Klātienē[\s\S]*Aktivitāte Alfa · Alfa[\s\S]*Viena kartīte/);
                assert.ok(await box.evaluate(d => { const r = d.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && d.scrollWidth <= d.clientWidth + 1; }), 'the choice fits at ' + width);
                await shot(page, 'choice-' + width);
            }
            await page.setViewportSize({ width: 1366, height: 900 });
            await page.locator('.start-dialog li', { hasText: 'Aktivitāte Alfa' }).locator('a').click();
            await page.waitForURL(/view=qr/); await ready(page);
            assert.deepEqual(await page.evaluate(() => [page, workspace.activeId, toolContext.group]), ['qr', own.task, own.group], 'the group session opens in its activity');
            for (const n of ['Trešā', 'Ceturtā']) await makeCard(page, n);
            await start(page); await page.locator('.start-dialog [type=search]').fill('ceturta');
            assert.deepEqual(await page.locator('.start-dialog li[data-search]:visible strong').allInnerTexts(), ['Ceturtā'], 'the list can be searched');
            await page.goto(site + '#overview'); await page.reload(); await page.locator('.mod-card').first().waitFor();
            const maps = (await page.request.get(site + 'routemap/')).ok();
            assert.equal(await page.locator('.mod-card:not(.is-pending) a[href="routemap/"]', { hasText: 'Atvērt RouteMap Studio' }).count(), maps ? 1 : 0, 'RouteMap opens from the overview in a build with maps');
            console.log('start: ok');
        } finally { await ctx.close(); }
    }

    for (const remote of [false, true]) {
        const mode = remote ? 'remote' : 'person';
        if (only && only !== mode) continue;
        const server = createServer(), { ctx, page } = await open(server), who = 'Anna ' + mode;
        const { ctx: learnerCtx, page: learner } = await open(server, { width: 390, height: 844 });
        try {
            const own = await session(page, 'Apturēts ' + mode, 'Beta ' + mode, remote), url = await publish(page, own.task, remote);
            await learner.goto(url);
            await learner.waitForFunction(() => typeof page !== 'undefined' && page === 'student' && !!publicTask, null, { timeout: 40000 });
            await learner.waitForFunction(() => !document.body.classList.contains('starting') && !!document.querySelector('#main .tutorial'));
            await learner.evaluate(() => { while (tutorialStep < tutorialSteps().length - 1) { tutorialSolve(); tutorialNext(); } tutorialAgree = true; tutorialCalcOpened = true; render(); });
            await learner.locator('[data-a=tutorialNext]').click();
            if (remote) await learner.locator('dialog.route-confirm[open] button[value=yes]').click();
            await learner.waitForFunction(() => tutorialDone);
            const right = await page.evaluate(() => fields.map(([k]) => String(refs[0][k] ?? '')));
            await learner.evaluate(([who, right]) => {
                name = who; studentGroup = 'Beta'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola';
                fields.forEach(([k], i) => { answers[0][k] = right[i]; }); saveDraft(true); render(); violation('Iziet no lapas', { forced: true });
            }, [who, right]);
            const incident = await learner.waitForFunction(() => typeof incidentLink === 'string' && incidentLink).then(h => h.jsonValue());
            // The leader sees the incident and what happens if they do not allow continuing.
            if (!remote) {
                await page.goto(site + '#inbox'); await page.reload();
                await page.locator('#intake [name=code]').fill(incident); await page.locator('#intake button').click();
                // Master moves on by itself, so the question may meet a page that is still loading.
                await page.waitForFunction(s => typeof routeSuite !== 'undefined' && routeSuite.read('incidents:' + s)?.count === 1, [own.activity, own.group, own.task].join(':'));
                // RouteMaster opens a received incident by itself.
                await page.waitForURL(/\/routecards\/\?/); await ready(page);
                await page.goto(site + 'routecards/?' + new URLSearchParams({ activity: own.activity, group: own.group, task: own.task, view: 'incidents' })); await ready(page);
                await page.locator('[data-a=selectIncident]').first().click();
                assert.match(await page.locator('[data-incident-outcome]').innerText(), /Ja neatļausiet turpināt[\s\S]*Iesniegt darbu/);
                await shot(page, mode + '-1-incident');
            }
            await shot(learner, mode + '-2-stopped');
            await learner.locator('[data-route-submit-stopped]').click();
            await learner.locator('dialog.route-confirm[open] button[value=no]').click();
            assert.ok(await learner.evaluate(() => lockedUntil > Date.now()), 'cancelling leaves the work stopped');
            await learner.locator('[data-route-submit-stopped]').click();
            await learner.locator('dialog.route-confirm[open] button[value=yes]').click();
            await learner.waitForFunction(() => subview === 'sent' && !!packetLink);
            await shot(learner, mode + '-3-sent');
            await page.goto(site + '#inbox'); await page.reload();
            if (!remote) { await page.locator('#intake [name=code]').fill(await learner.evaluate(() => packetLink)); await page.locator('#intake button').click(); }
            const work = await page.waitForFunction(s => typeof routeSuite !== 'undefined' && routeSuite.read('results:' + s)?.results?.[0], [own.activity, own.group, own.task].join(':'), { timeout: 40000 }).then(h => h.jsonValue());
            assert.equal(work.name, who); assert.equal(work.detail.stopped, 1);
            assert.equal(work.detail.viol, 1, 'the incident is kept and the way the work ended is not one more');
            assert.deepEqual(work.detail.legs[0].c.map(c => c[1]).slice(0, 2), right.slice(0, 2), 'the saved answers are what is handed in');
            assert.ok(work.points > 0 && work.points < work.maximum, 'what was filled in is graded: ' + work.points + '/' + work.maximum);
            await page.goto(site + '#results');
            await page.locator('tr.res-row', { hasText: who }).locator('.chip', { hasText: 'Iesniegts apturēts' }).waitFor();
            await page.locator('[data-res=status]').selectOption('stopped'); assert.equal(await page.locator('tr.res-row').count(), 1);
            await shot(page, mode + '-4-results');
            await page.locator('tr.res-row .res-open-work').click(); await ready(page);
            const log = page.locator('section.card', { hasText: 'Godīgas izpildes žurnāls' }).last(); await log.waitFor();
            assert.equal(await log.locator('.chip.bad').count(), 1); assert.match(await log.innerText(), /Apturēts darbs iesniegts bez turpināšanas/);
            await page.goto(site + 'routecards/?' + new URLSearchParams({ activity: own.activity, group: own.group, task: own.task, view: 'incidents' })); await ready(page);
            await page.locator('[data-a=selectIncident]').first().click();
            assert.match(await page.locator('[data-incident-outcome]').innerText(), /jau ir iesniedzis bez turpināšanas/);
            // Nothing opens again for editing after a reload.
            await learner.reload(); await ready(learner);
            assert.equal(await learner.evaluate(() => subview), 'sent');
            console.log('stopped ' + mode + ': ok');
        } finally { await learnerCtx.close(); await ctx.close(); }
    }
    assert.deepEqual(errors, []);
};
if (require.main === module) runAlone(module.exports);
