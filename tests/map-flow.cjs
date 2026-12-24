'use strict';
const assert = require('node:assert/strict');

// The path from a card to the grade, run twice in the real tools (synthetic data, in person, no server):
// an ordinary card, then a card received from RouteMap (docs/MAP-INTEGRATION.md). Both must behave the same, and the
// participant's task must hold no answer, control mark or map link. RouteMap's converter is a small stand-in,
// so the site must be the ordinary build, without ROUTE_MAP=1; tests/map-to-grade.cjs covers the other one.
const link = { projectId: 'map-test-1', projectRevision: 3, routeId: 'rt-1', publishedMapId: 'pub-test-1', calc: { grid: 'lks92', digits: 8 } };
const legs = [
    { from: '06531307', to: '07011317', angle: '79', distance: '490', legend: 'Ceļa krustojums', mark: 'ZQX71', notes: '' },
    { from: '07011317', to: '07901276', angle: '115', distance: '980', legend: 'Purva mala', mark: 'ZQX72', notes: '' }
];

// One group of the activity: publish, participant work, RouteCheck, result in RouteMaster.
async function grade({ browser, page, site, errors, ready }, cardTitle, groupName, answers, given, { card, published, participant, working } = {}) {
    await page.goto(site + '#activities');
    await page.locator('#activity [name=name]').fill('Kartes tests ' + groupName);
    await page.locator('#activity button[type=submit]').click();
    await page.waitForURL(/#activities\//);
    await page.locator('#assign [name=newGroup]').fill(groupName);
    await page.locator('#assign button[type=submit]').click();
    await page.locator('#give-card select').selectOption(await page.locator('#give-card select option', { hasText: cardTitle }).getAttribute('value'));
    await page.locator('#give-card button[type=submit]').click();
    await page.locator('.chosen-card').waitFor();
    await Promise.all([page.waitForURL(/routecards\/.*view=qr/), page.locator('.chosen-card a.button').click()]);
    await ready();
    if (card) await card(page);
    const task = await page.evaluate(async () => {
        await publish(true);
        const record = activeRecord();
        return { id: record.id, link: assignmentLink, public: publicTask, mapLink: record.mapLink,
            assignment: routeSuite.read('assignment:' + routeSuite.suffix(toolContext) + ':' + record.id), context: toolContext };
    });
    const text = JSON.stringify(task.public);
    for (const leg of answers) for (const [field, value] of Object.entries(leg)) {
        if (value && !given.includes(field) && value.length > 4) assert.ok(!text.includes(value), 'the task holds the answer ' + field);
    }
    assert.ok(!/mapLink|projectId|publishedMapId|map-test-1|pub-test-1/.test(text));

    if (published) await published(page, task);
    const learnerCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    learnerCtx.setDefaultTimeout(15000);
    const learner = await learnerCtx.newPage();
    learner.on('pageerror', e => errors.push(e.message));
    await learner.goto(task.link);
    await learner.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return true; });
    const received = await learner.evaluate(() => JSON.stringify(publicTask) + JSON.stringify(Object.entries(localStorage)));
    for (const leg of answers) if (leg.mark?.length > 4) assert.ok(!received.includes(leg.mark), 'the participant device holds a control mark');
    if (participant) await participant(learner, task);
    await learner.evaluate(values => {
        for (let s = 0; s < 20 && !tutorialDone; s++) { tutorialSolve(); tutorialNext(); }
        name = 'Testa Dalībnieks'; studentGroup = 'Grupa'; studentSchool = 'Testa skola'; studentIns = 'Testa Vadītājs';
        answers = values.map(row => Object.fromEntries(fields.map(([k]) => [k, String(row[k] || '')]))); saveDraft(true); render();
    }, answers);
    if (working) await working(learner, task);
    await learner.locator('[data-a=preview]:visible').first().click();
    await learner.locator('[data-a=submit]:visible').first().click();
    await learner.waitForFunction(() => submitAsk || !!packetLink);
    if (await learner.evaluate(() => submitAsk)) await learner.locator('.slide-knob').press('End');
    await learner.waitForFunction(() => !!packetLink);
    const submission = await learner.evaluate(() => packetLink);
    await learnerCtx.close();

    await page.goto(site + `routecheck/?activity=${task.context.activity}&group=${task.context.group}&task=${task.id}`);
    await page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return page === 'transfer' && !!encPrivate; });
    await page.locator('#importText').fill(submission);
    await page.locator('[data-a=import]').click();
    await page.waitForFunction(() => subs.length === 1);
    const checked = await page.evaluate(() => ({ pct: assess(subs[0]).pct, mapLink: activeRecord().mapLink, revision: activeRecord().routeReviewRevision,
        delivery: routeSuite.read('results:' + routeSuite.suffix(toolContext) + ':' + workspace.activeId) }));
    assert.equal(checked.revision, 1);
    assert.deepEqual([checked.delivery.reviewRevision, checked.delivery.results.length, checked.delivery.results[0].percent], [1, 1, checked.pct]);
    assert.equal(checked.pct, 100);
    return { ...task, checked };
}

module.exports = async ({ browser, site }) => {
    const teacher = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    teacher.setDefaultTimeout(15000);
    const page = await teacher.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const ready = () => page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return !document.querySelector('#startup:not([hidden])')?.checkVisibility?.(); });
    const open = async (nonce, handoff) => {
        await page.goto(site + 'routecards/'); await ready();
        const before = await page.evaluate(([key, value]) => { if (value) sessionStorage.setItem(key, JSON.stringify(value)); return JSON.stringify(workspace.tasks); }, ['route-suite:v1:map-handoff:' + nonce, handoff]);
        await page.goto(site + 'routecards/?map=' + nonce); await ready();
        return { before: JSON.parse(before), after: await page.evaluate(() => structuredClone(workspace.tasks)), notice: await page.evaluate(() => notice),
            left: await page.evaluate(key => sessionStorage.getItem(key), 'route-suite:v1:map-handoff:' + nonce) };
    };
    const soon = () => Date.now() + 60000;

    try {
        // 1. Ordinary card, as today. The switch is off: a map request does nothing.
        await page.goto(site + 'routecards/'); await ready();
        const plain = await page.evaluate(async () => { await createTask(false, true); title = 'Parasta kartīte'; refs = sampleRefs(8).slice(0, 2); saveWorkspace();
            return refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k]]))); });
        const givenPlain = await page.evaluate(() => Object.keys(given).filter(k => given[k]));
        const off = await open('off1', { expires: soon(), envelope: { ok: true } });
        assert.deepEqual(Object.keys(off.after).sort(), Object.keys(off.before).sort(), 'switched off: no card is created');
        const first = await grade({ browser, page, site, errors, ready }, 'Parasta kartīte', 'Bez kartes', plain, givenPlain);
        assert.equal(first.mapLink, undefined);
        assert.ok(!('map' in first.assignment) && first.checked.mapLink === undefined, 'no map fields appear in an ordinary card');

        // 2. Switch on, with a stand-in for apps/map/handoff.js.
        await teacher.addInitScript(card => {
            window.ROUTE_MAP = true;
            window.routeMapHandoff = { check(e) { if (!e?.ok) throw Error('Nederīgs maršruts'); return e; }, toCard: e => ({ ...structuredClone(card), ...e.patch }) };
        }, { title: 'Kartīte no kartes', refs: legs.map(l => ({ ...l, over: {} })), given: { legend: true }, cfg: { coordDigits: 8, scale: 10000 }, mapLink: link });
        for (const [nonce, handoff] of [['bad1', null], ['bad2', { expires: Date.now() - 1, envelope: { ok: true } }], ['bad3', { envelope: { ok: true } }],
            ['bad4', { expires: soon(), envelope: {} }], ['bad5', { expires: soon(), envelope: { ok: true, patch: { refs: [{ ...legs[0], from: '12', over: {} }] } } }]]) {
            const r = await open(nonce, handoff);
            assert.deepEqual(Object.keys(r.after).sort(), Object.keys(r.before).sort(), nonce + ': a refused handoff leaves no card');
            assert.ok(r.notice && r.left === null, nonce);
        }
        const got = await open('good1', { expires: soon(), envelope: { ok: true } });
        const added = Object.keys(got.after).filter(id => !(id in got.before));
        assert.equal(added.length, 1);
        const card = got.after[added[0]];
        assert.deepEqual([card.title, card.cardTemplate, card.published, card.mapLink], ['Kartīte no kartes', true, null, link]);
        for (const id of Object.keys(got.before)) assert.deepEqual(got.after[id].refs, got.before[id].refs, 'existing cards stay as they were');
        assert.equal(got.left, null, 'a handoff works once');
        const again = await open('good1', null);
        assert.equal(Object.keys(again.after).length, Object.keys(got.after).length);

        // A route without legends: the column is not marked as given, otherwise the participant would get it empty and closed.
        const bare = await open('bare1', { expires: soon(), envelope: { ok: true, patch: { title: 'Bez leģendas', refs: legs.map(l => ({ ...l, legend: '', over: {} })) } } });
        assert.equal(Object.entries(bare.after).find(([id]) => !(id in again.after))[1].given.legend, false);

        // 3. The same path to the grade; the map version travels beside it.
        const second = await grade({ browser, page, site, errors, ready }, 'Kartīte no kartes', 'Ar karti', legs, ['legend'], { card: async page => {
            // A card from RouteMap has no map kind until the leader chooses one.
            assert.match(await page.evaluate(() => publish(true).then(() => 'published', e => e.message)), /izvēlies dalībnieka kartes veidu/);
            await page.evaluate(() => { activeRecord().mapUse = { mode: 'paper' }; });
        } });
        assert.deepEqual([second.mapLink, second.assignment.map, second.checked.mapLink], [link, 'pub-test-1', link]);
        assert.deepEqual(Object.keys(second.public).sort(), Object.keys(first.public).sort(), 'the published task has the same fields');

        // 4. A later map version on the card: the given task keeps its own, a retake too, and a changed link is not a new grading revision.
        await page.goto(site + `routecards/?activity=${second.context.activity}&group=${second.context.group}&task=${second.id}`); await ready();
        const later = await page.evaluate(async id => {
            const session = workspace.tasks[id], template = workspace.tasks[session.cardId], key = routeSuite.suffix(session.routeContext) + ':' + id;
            template.mapLink = { ...template.mapLink, publishedMapId: 'pub-test-2' }; saveWorkspace();
            const kept = session.mapLink.publishedMapId, retake = copyCardSettings(session, newRecord()).mapLink.publishedMapId;
            const fresh = copyCardSettings(template, newRecord()).mapLink.publishedMapId;
            activeRecord().mapLink = { ...activeRecord().mapLink, projectRevision: 4 }; saveWorkspace();
            const copy = routeSuite.read('managed-review:' + key);
            const revision = routeSuite.read('assignment:' + key).reviewRevision;
            await duplicateTask(session.cardId);
            return { kept, retake, fresh, copy: copy.mapLink.projectRevision, revision, duplicate: activeRecord().mapLink.publishedMapId };
        }, second.id);
        assert.deepEqual(later, { kept: 'pub-test-1', retake: 'pub-test-1', fresh: 'pub-test-2', copy: 4, revision: 1, duplicate: 'pub-test-2' });
        assert.deepEqual(errors, []);
        console.log('map-flow: OK');
    } finally { await teacher.close(); }
};

module.exports.grade = grade;
module.exports.run = run;

function run(test) {
    (async () => {
        const { chromium } = require('playwright');
        const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') });
        const newContext = browser.newContext.bind(browser);
        browser.newContext = async (options = {}) => {
            const context = await newContext(options);
            // No outside servers: map tiles are one synthetic picture, everything else fails.
            await context.route(url => !['127.0.0.1', 'localhost'].includes(url.hostname) && /^http/.test(url.protocol), route => route.request().resourceType() === 'image'
                ? route.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#cde"/></svg>' }) : route.abort());
            await context.addInitScript(() => { try { if (!sessionStorage.getItem('route-suite:entry')) sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); } catch { } });
            return context;
        };
        try { await test({ browser, site: process.argv[2] || 'http://127.0.0.1:3036/RouteMaster/' }); } finally { await browser.close(); }
    })().catch(error => { console.error(error); process.exit(1); });
}
if (require.main === module) run(module.exports);
