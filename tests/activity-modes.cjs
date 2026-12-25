'use strict';
// How a group works (in person or remotely) and which map it uses (paper or digital) are two separate choices. This is the
// leader's own way through the pages: a card made without an activity, an activity made from the card, the start from
// RouteCards opened from the menu (no activity in the address), the participant's work and its reception.
// The site has to be built with ROUTE_MAP=1 for the digital map; without maps only the paper cases run.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createServer, runAlone } = require('./remote-server.cjs');
const published = JSON.parse(fs.readFileSync(path.join(__dirname, '../docs/routemap/examples/published-instructor.json'), 'utf8'));

// The mode choices and the remote settings stand under each other, each as wide as the block they are in.
async function formLayout(page, mode) {
    const wide = await page.evaluate(() => {
        const pick = document.querySelector('#activity fieldset.mode-pick'), css = getComputedStyle(pick);
        const room = pick.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
        return [...pick.children].filter(x => x.tagName !== 'LEGEND' && x.getClientRects().length).map(x => ({ part: x.className, share: x.getBoundingClientRect().width / room }));
    });
    assert.ok(wide.length >= (mode === 'person' ? 2 : 3), JSON.stringify(wide));
    for (const { part, share } of wide) assert.ok(share > .97, `«${part}» is squeezed in the activity form: ${share.toFixed(2)}`);
    // On a phone the text wraps, and every row has to grow with it.
    const size = page.viewportSize(); await page.setViewportSize({ width: 390, height: 844 });
    const over = await page.evaluate(() => [...document.querySelectorAll('#activity fieldset.mode-pick label.master-check')].filter(x => x.getClientRects().length && x.querySelector('span').getBoundingClientRect().bottom > x.getBoundingClientRect().bottom + 1).map(x => x.innerText.slice(0, 40)));
    await page.setViewportSize(size);
    assert.deepEqual(over, [], 'text runs over the next row on a phone');
}

module.exports = async ({ browser, site }) => {
    const errors = [], shots = process.env.ROUTE_SHOTS;
    const shot = (page, name) => shots ? page.screenshot({ path: path.join(shots, name + '.png'), fullPage: true }) : null;
    const ready = page => page.waitForFunction(() => typeof page === 'string' && !document.body.classList.contains('starting') && !document.querySelector('#startup')?.checkVisibility?.());
    const open = async server => {
        const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true });
        ctx.setDefaultTimeout(30000); await server.mock(ctx);
        const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
        return { ctx, page };
    };
    // A card without an activity, as RouteMap hands it over.
    const makeCard = async (page, titleText, mode) => {
        await page.goto(site + 'routecards/?view=editor'); await ready(page);
        const maps = await page.evaluate(() => typeof ROUTE_MAP !== 'undefined');
        if (mode === 'digital' && !maps) return null;
        return page.evaluate(async ([titleText, mode, map]) => {
            await createTask(false, true);
            title = titleText; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 2);
            if (typeof ROUTE_MAP !== 'undefined') {
                routeSuite.write('map-pub:' + map.id, map);
                activeRecord().mapLink = { projectId: map.projectId, projectRevision: map.projectRevision, routeId: map.snapshot.routes[0].id, publishedMapId: map.id };
            }
            saveWorkspace();
            return workspace.activeId;
        }, [titleText, mode, published]);
    };
    const doWork = async (learner, url, who, mode, digital) => {
        await learner.goto(url);
        await learner.waitForFunction(() => typeof page !== 'undefined' && page === 'student' && !!publicTask, null, { timeout: 40000 });
        await learner.waitForFunction(() => !document.body.classList.contains('starting') && !!document.querySelector('#main .tutorial'));
        const guide = await learner.locator('#main').innerText();
        if (mode !== 'person') assert.doesNotMatch(guide, /QR/, 'the remote tutorial has no QR step');
        assert.equal(await learner.evaluate(() => publicTask.mp ? 'digital' : 'paper'), digital, 'the map kind reaches the participant');
        await learner.evaluate(() => { while (tutorialStep < tutorialSteps().length - 1) { tutorialSolve(); tutorialNext(); } tutorialAgree = true; tutorialCalcOpened = true; render(); });
        await learner.locator('[data-a=tutorialNext]').click();
        if (mode !== 'person') await learner.locator('dialog.route-confirm[open] button[value=yes]').click();
        await learner.waitForFunction(() => tutorialDone);
        assert.equal(await learner.locator('#rwm-tabs').count() > 0, digital === 'digital', 'the interactive map opens only with a digital map');
        await learner.evaluate(who => { name = who; studentGroup = 'Grupa'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; saveDraft(true); submit(); }, who);
        await learner.waitForFunction(() => subview === 'sent' && !!packetLink);
    };
    const received = (page, who) => page.waitForFunction(who => Object.keys(localStorage).some(k => k.startsWith('route-suite:v1:results:') && localStorage[k].includes(who)), who, { timeout: 40000 }).catch(async e => { await shot(page, 'fail'); console.log(page.url(), await page.evaluate(() => [document.querySelector('#main').innerText.slice(0, 1200), document.querySelector('#intake-status')?.innerText, Object.keys(localStorage).filter(k => /results|assignment/.test(k))])); throw e; });
    const receive = async (page, text) => {
        await page.goto(site + '#inbox'); await page.reload();
        await page.locator('#intake [name=code]').fill(text);
        await page.locator('#intake button').click();
    };
    const shortCode = async learner => { return (await learner.locator('.short-code:not(.off) b.mono').first().innerText()).trim(); };

    const only = process.env.ROUTE_MODES;
    for (const [mode, digital] of [['person', 'paper'], ['person', 'digital'], ['shared', 'paper'], ['shared', 'digital'], ['codes', 'paper'], ['codes', 'digital']]) {
        if (only && !only.split(',').includes(mode + '-' + digital)) continue;
        const server = createServer(), { ctx, page } = await open(server), name = mode + '-' + digital;
        try {
            const card = await makeCard(page, 'Kartīte ' + name, digital);
            if (!card) { console.log(name + ': skipped, the site is built without maps'); continue; }
            await page.evaluate(() => routeSuite.write('master-profile', 'Ilze Ozola'));
            // RouteCards sends the leader to an activity, where the mode is chosen; the card comes along.
            await page.goto(site + 'routecards/?view=qr&task=' + card); await ready(page);
            // The mode is chosen first and in words; nothing leads to a group before that. The first card also needs its grading approved.
            assert.equal(await page.locator('[data-grp-mode]:checked, [data-grp-give-new], #grpName').count(), 0, 'no mode is chosen silently');
            await page.locator(`[data-grp-mode][value=${mode === 'person' ? 'person' : 'remote'}]`).check();
            assert.equal(await page.locator('.grp-quick').count(), mode === 'person' ? 1 : 0, 'the quick group is only in person');
            await shot(page, name + '-1-card');
            await page.locator('[data-grp-give-new]').click();
            await page.locator('[data-prep-approve]').click();
            await Promise.all([page.waitForURL(/\?card=.*#activities/), page.locator('[data-grp-give-new]').click()]);
            assert.equal(new URL(page.url()).searchParams.get('mode'), mode === 'person' ? 'person' : 'remote');
            await page.locator('[data-brought-card]', { hasText: 'Kartīte ' + name }).waitFor();
            await page.locator('#activity [name=name]').fill('Aktivitāte ' + name);
            await formLayout(page, mode); await shot(page, name + '-1b-form');
            if (mode !== 'person') {
                assert.ok(await page.locator('#activity [name=remote][value="1"]').isChecked(), 'the mode chosen in RouteCards is already set here');
                await page.locator('#activity [name=access]').selectOption(mode);
                await page.locator('#activity [name=seats]').fill('2');
                await page.locator('#activity [name=confirmPlan]').check();
            }
            await page.locator('#activity button[type=submit]').click(); await page.waitForURL(/#activities\/./);
            await page.locator('main .hero').waitFor();
            assert.ok(await page.evaluate(() => document.querySelector('main .hero').getBoundingClientRect().top - document.querySelector('main > a.button').getBoundingClientRect().bottom) >= 8, 'a gap under «Visas aktivitātes»');
            await page.locator('#assign [name=newGroup]').fill('Grupa ' + name); await page.locator('#assign button[type=submit]').click();
            await page.locator('.chosen-card', { hasText: 'Kartīte ' + name }).waitFor();
            await shot(page, name + '-2-activity');
            await Promise.all([page.waitForURL(/routecards\/.*view=qr/), page.locator('.chosen-card a.button').click()]); await ready(page);
            await page.waitForFunction(() => page === 'qr' && !!activeRecord()?.routeContext);
            const session = await page.evaluate(() => workspace.activeId);
            // Opened again from the menu: no activity in the address, the group keeps its mode.
            await page.goto(site + 'routecards/'); await ready(page);
            await page.locator('#main button', { hasText: 'Uzdevumu sākšana' }).first().click();
            assert.equal(await page.evaluate(() => toolContext), null);
            const kind = mode === 'person' ? 'person' : 'remote', row = page.locator(`[data-grp-kind="${kind}"] [data-grp-row="${session}"]`);
            await row.waitFor({ timeout: 8000 }).catch(async e => { await shot(page, 'fail'); console.log(await page.evaluate(() => [location.href, page, workspace.activeId, JSON.stringify(Object.values(workspace.tasks).map(r => [r.id, r.title, r.cardTemplate, r.cardId, r.group, r.routeContext])), document.querySelector('#main').innerText.slice(0, 900)])); throw e; });
            assert.equal(await row.locator('.remote-chip').count(), mode === 'person' ? 0 : 1);
            if (await page.evaluate(() => typeof ROUTE_MAP !== 'undefined')) { // The map is never chosen silently: «Sākt» leads to the choice.
                assert.match(await row.locator('[data-grp-facts]').innerText(), /Karte: nav izvēlēta/);
                assert.equal(await row.locator('[data-map-kind]:checked').count(), 0);
                await row.locator('[data-route-time-form] button[type=submit]').click(); await row.locator('[data-route-time-form].ok').waitFor();
                await row.locator('[data-a=grpStart]').click();
                await page.locator('.notice', { hasText: 'izvēlies kartes veidu' }).first().waitFor();
                assert.equal(await page.evaluate(() => !!publicTask || !document.activeElement.dataset.mapKind), false, 'nothing is published, the choice has the focus');
                await row.locator(`[data-map-kind][value=${digital === 'digital' ? 'paper' : 'digital'}]`).check(); // and can be changed until then
                await row.locator(`[data-map-kind][value=${digital}]`).check();
                await shot(page, name + '-2b-map');
            }
            const facts = await row.locator('[data-grp-facts]').innerText();
            assert.match(facts, mode === 'person' ? /klātienē/ : /attālināti/, 'the mode is shown before publishing');
            assert.match(facts, digital === 'digital' ? /interaktīva digitālā karte/ : /fiziska karte/, 'the map kind is shown before publishing');
            assert.match(facts, new RegExp('Aktivitāte ' + name + ' · Grupa ' + name));
            if (mode !== 'person') await page.waitForFunction(() => !!routeInbox.current());
            await row.locator('[data-route-time-form] button[type=submit]').click();
            await row.locator('[data-route-time-form].ok').waitFor();
            await row.locator('[data-a=grpStart]').click();
            await page.waitForFunction(() => !!publicTask && !!assignmentLink);
            const task = await page.evaluate(() => ({ rm: publicTask.rm, am: publicTask.am, ib: publicTask.ib, mp: !!publicTask.mp, use: activeRecord().mapUse?.mode, text: JSON.stringify(publicTask), answer: refs[0].to }));
            assert.deepEqual([task.rm, task.am, !!task.ib], mode === 'person' ? [undefined, undefined, false] : [1, mode, true], 'the execution mode is published');
            assert.equal(task.mp, digital === 'digital', 'the map mode is published');
            assert.ok(!task.text.includes(task.answer), 'no answers in the task');
            let url;
            if (mode === 'person') {
                await page.locator('.grp-qr canvas:visible').first().waitFor();
                assert.equal(await page.locator('#remote-give').count(), 0);
                url = await page.evaluate(() => assignmentLink);
            } else {
                await page.locator('#remote-give textarea').waitFor();
                assert.equal(await page.locator('.grp-qr canvas:visible, .short-give:visible, [data-a=grpPresent]:visible').count(), 0, 'a remote group has no QR, short code or presentation');
                url = mode === 'codes' ? (await page.locator('#remote-give .remote-codes code').first().innerText()).trim() : (await page.locator('#remote-give textarea').inputValue()).match(/https?:\S+/)[0];
            }
            await shot(page, name + '-3-started');
            // Point 7: the map opens and prints from the card and from the activity, always the version the task was given with.
            const mapLinks = p => p.locator('.map-links [data-map-link]').evaluateAll(list => list.map(a => [a.dataset.mapLink, new URL(a.href).pathname.split('/').at(-2) + new URL(a.href).hash]));
            if (await page.evaluate(() => typeof ROUTE_MAP !== 'undefined')) {
                const want = [['open', ''], ['participant', '/participant'], ['instructor', '/instructor'], ['edit', '/edit']].map(([key, tail]) => [key, 'routemap#version/' + published.id + tail]);
                assert.deepEqual(await mapLinks(page), want);
                await page.goto(site + '#activities/' + await page.evaluate(() => activeRecord().routeContext.activity));
                await page.locator('.map-links summary').click();
                await page.locator('[data-map-link=participant]').waitFor();
                assert.deepEqual(await mapLinks(page), want);
                await shot(page, name + '-3b-activity');
            } else assert.equal(await page.locator('.map-links').count(), 0);
            const { ctx: learnerCtx, page: learner } = await open(server), who = 'Anna ' + name;
            await doWork(learner, url, who, mode, digital);
            if (mode === 'person') {
                await learner.locator('.qr canvas:visible').first().waitFor();
                // Both ways the leader tried: the short code and the full link.
                await receive(page, digital === 'paper' ? await shortCode(learner) : await learner.evaluate(() => packetLink));
            } else {
                await learner.locator('#remote-send').waitFor();
                assert.equal(await learner.locator('.qr canvas:visible, .short-give:visible, .short-code:visible').count(), 0, 'the remote ending has no QR or short code');
                await page.goto(site + '#inbox');
            }
            await shot(learner, name + '-4-sent');
            await received(page, who);
            await page.goto(site + '#results');
            const result = page.locator('tr.res-row', { hasText: who }); await result.waitFor();
            assert.match(await result.innerText(), mode === 'person' ? /Klātienē/ : /Attālināti/);
            await shot(page, name + '-5-results');
            await learnerCtx.close();
            console.log(name + ': ok');
        } finally { await ctx.close(); }
    }

    // A quick in-person group without an activity: its work is recognised, explained, and received after linking, also when the
    // one-time short code has been used up. This is where the practical trial of 23.12.2026 stopped.
    const server = createServer(), { ctx, page } = await open(server);
    try {
        const card = await makeCard(page, 'Bez aktivitātes', 'paper');
        await page.goto(site + 'routecards/?view=qr&task=' + card); await ready(page);
        await page.locator('[data-grp-mode][value=person]').check(); await page.locator('.grp-quick summary').click();
        assert.match(await page.locator('.grp-quick').innerText(), /tikai klātienē[\s\S]*RouteMaster nav redzami/, 'the quick form says what it is');
        await page.locator('#grpName').fill('testa grupa'); await page.locator('[data-a=grpAdd]').click();
        const row = page.locator('[data-grp-row]', { hasText: 'testa grupa' });
        await row.locator('[data-route-time-form] button[type=submit]').click();
        await row.locator('[data-route-time-form].ok').waitFor();
        assert.match(await row.locator('[data-grp-facts]').innerText(), /klātienē[\s\S]*nav sasaistīta/);
        await row.locator('[data-a=grpStart]').click();
        await page.locator('[data-prep-approve]').click();
        if (await row.locator('[data-map-kind]').count()) await row.locator('[data-map-kind][value=paper]').check();
        await row.locator('[data-a=grpStart]').click();
        await page.waitForFunction(() => !!publicTask && !!assignmentLink);
        const url = await page.evaluate(() => assignmentLink), learners = [];
        for (const who of ['Berta Kods', 'Carl Saite']) { const l = await open(server); await doWork(l.page, url, who, 'person', 'paper'); learners.push(l); }
        const code = await shortCode(learners[0].page);
        await receive(page, code);
        await page.locator('#intake-status', { hasText: 'bez RouteMaster aktivitātes' }).waitFor();
        await shot(page, 'loose-1-explained');
        assert.equal(await page.locator('#intake [name=code]').inputValue(), '', 'no technical link instead of the code');
        await page.locator('[data-intake-link]').click();
        await received(page, 'Berta Kods');
        await receive(page, await learners[1].page.evaluate(() => packetLink));
        await received(page, 'Carl Saite');
        await page.goto(site + '#results'); await page.locator('tr.res-row', { hasText: 'Berta Kods' }).waitFor();
        await shot(page, 'loose-2-results');
        for (const l of learners) await l.ctx.close();
        console.log('without an activity: ok');
    } finally { await ctx.close(); }
    assert.deepEqual(errors, []);
};
if (require.main === module) runAlone(module.exports);
