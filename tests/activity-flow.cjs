const assert = require('node:assert/strict');

// V5.9.5 instructor path in RouteMaster (synthetic data only):
// activity → group → new card → publish → the same library card for a second group → archive,
// the reusable card stays in the library and each group keeps its own session.
module.exports = async ({browser, site}) => {
    const context = await browser.newContext({viewport: {width: 1280, height: 900}});
    context.setDefaultTimeout(15000);
    const errors = [];
    try {
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        const toolReady = () => page.waitForFunction(() => typeof render === 'function' && typeof workspace === 'object' && !document.querySelector('#startup:not([hidden])')?.checkVisibility?.());
        await page.goto(site + '#activities');
        await page.locator('#activity [name=name]').fill('Plūsmas tests: orientēšanās apvidū');
        await page.locator('#activity button[type=submit]').click();
        await page.waitForURL(/#activities\//);
        const activityId = page.url().split('#activities/')[1];
        await page.locator('#assign [name=newGroup]').fill('Plūsmas grupa A');
        await page.locator('#assign button[type=submit]').click();
        // Step list: group done, card is the current step.
        await page.locator('.flow-steps li.done').first().waitFor();
        assert.match(await page.locator('.flow-steps li.now').textContent(), /Kartīte/);
        // New card from the activity: RouteCards opens the editor bound to the group.
        await Promise.all([page.waitForURL(/routecards\/.*new=1|routecards\/.*task=/), page.locator('#give-card a.button').click()]);
        await toolReady();
        await page.waitForFunction(() => page === 'editor' && !!workspace.activeId);
        const cardTask = await page.evaluate(() => { title = 'Plūsmas kartīte'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)); saveWorkspace(); return workspace.activeId; });
        // Publish for group A (“Sākt” in the group list).
        await require('./start-group.cjs').fromCard(page);
        await page.waitForFunction(id => !!publicTask && !!assignmentLink && workspace.activeId === id, cardTask);
        // The tool registers the published assignment for the activity group; leave only after that.
        await page.waitForFunction(() => routeSuite.assignments(toolContext).some(a => /^#task=/.test(a.learner || '')));
        // The single-card QR view offers the short code too (it was missing there before V5.9.5).
        await page.waitForFunction(() => page === 'qr');
        await page.locator('#main .short-give [data-a=shortGive]').waitFor();
        // Synthetic server answer: the code appears with the task rule (whole group, ~12 h), not "30 min, once".
        await context.route('https://script.google.com/**', route => route.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: JSON.stringify({ok: true, code: 'K7M2Q'})}));
        await page.locator('#main .short-give [data-a=shortGive]').click();
        await page.locator('#main .short-code').getByText('K7M2Q').waitFor();
        assert.match(await page.locator('#main .short-code').textContent(), /12 h visai grupai/);
        await context.unroute('https://script.google.com/**');
        await page.goto(site + '#activities/' + activityId);
        await page.locator('.flow-steps li.done', {hasText: 'Sākts'}).waitFor();
        // Second group gets the same card from the library: its own session, no new library card.
        await page.locator('#assign [name=newGroup]').fill('Plūsmas grupa B');
        await page.locator('#assign button[type=submit]').click();
        await page.locator('h2', {hasText: 'Plūsmas grupa B · kartītes un rezultāti'}).waitFor();
        await page.locator('.flow-steps li.now', {hasText: 'Kartīte'}).waitFor();
        const option = page.locator('#give-card select option', {hasText: 'Plūsmas kartīte'});
        assert.equal(await option.count(), 1, 'the card is in the library once');
        await page.locator('#give-card select').selectOption(await option.getAttribute('value'));
        // V5.11.3: «Izmantot šo kartīti» only saves the choice; «Atvērt uzdevuma lapu» opens RouteCards.
        await page.locator('#give-card button[type=submit]').click();
        await page.locator('.chosen-card').filter({hasText: 'Plūsmas kartīte'}).waitFor();
        assert.match(page.url(), /#activities\//, 'stays in RouteMaster');
        await Promise.all([page.waitForURL(/routecards\/.*view=qr/), page.locator('.chosen-card a.button').click()]);
        await toolReady();
        const sessions = await page.evaluate(() => Object.values(workspace.tasks).filter(r => r.title === 'Plūsmas kartīte' && !r.retake).map(r => ({id: r.id, group: r.group, template: !!r.cardTemplate, card: r.cardId || '', ctx: r.routeContext?.group || ''})));
        const templates = sessions.filter(r => r.template), groupB = sessions.filter(r => r.group === 'Plūsmas grupa B');
        assert.equal(templates.length, 1, 'one reusable card definition: ' + JSON.stringify(sessions));
        assert.equal(groupB.length, 1);
        assert.equal(groupB[0].card, templates[0].id, 'group B session comes from the library card');
        // Same choice again: reuse, never a duplicate session.
        await page.goto(site + '#activities/' + activityId);
        const groupBId = await page.evaluate(id => routeSuite.read('master').activities.find(a => a.id === id).groups[1], activityId);
        await page.goto(site + '#activities/' + activityId + '/' + groupBId);
        await page.locator('#give-card select').selectOption(await page.locator('#give-card select option', {hasText: 'Plūsmas kartīte'}).getAttribute('value'));
        // Same card again for the same group: no chosen-card prompt (it is already the group's card); open its page.
        await page.locator('#give-card button[type=submit]').click();
        await page.waitForTimeout(300);
        assert.equal(await page.locator('.chosen-card').count(), 0, 'card already used by the group');
        await Promise.all([page.waitForURL(/routecards\/.*view=qr/), page.locator('a.open-task').first().click()]);
        await toolReady();
        assert.equal(await page.evaluate(() => Object.values(workspace.tasks).filter(r => r.group === 'Plūsmas grupa B' && r.title === 'Plūsmas kartīte').length), 1, 'no duplicate session');
        // V5.9.6: remote submission is off unless the instructor allows it for the activity: no inbox id in the task.
        assert.equal(await page.evaluate(() => publicTask?.ib ?? null), null, 'no inbox id without the activity option');
        // V5.11.2: the library card has no work time; each group gets its own when it is added.
        await page.goto(site + 'routecards/?task=' + encodeURIComponent(templates[0].id) + '&view=settings');
        await page.locator('.card-time-note').waitFor();
        assert.equal(await page.locator('#main #limit').count(), 0, 'no work time on a card');
        await page.goto(site + 'routecards/?task=' + encodeURIComponent(templates[0].id) + '&view=qr');
        await page.locator('[data-grp-mode][value=person]').check(); await page.locator('.grp-quick summary').click();
        assert.equal(await page.locator('#grpLimit').inputValue(), '', 'a new group starts without a limit');
        // The overview counts library cards, not their sessions or retakes.
        await page.goto(site + '#overview');
        await page.waitForFunction(() => !!document.querySelector('#main a[href*="view=tasks"]'), null, {timeout: 15000}).catch(async () => console.log('OVERVIEW', (await page.locator('#main').innerText()).slice(0, 300)));
        const cardsShown = await page.evaluate(() => document.querySelector('#main a[href*="view=tasks"]').textContent.match(/\d+/)[0]);
        const cardsReal = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('routemaster:routecards:v1:v4:workspace')).tasks).filter(r => !r.cardId && !r.retake).length);
        assert.equal(+cardsShown, cardsReal, 'overview card count');
        // Archive the activity: the reusable card definition stays in the library.
        await page.goto(site + '#activities/' + activityId);
        await page.locator(`[data-archive-activity="${activityId}"]`).click();
        await page.waitForFunction(id => routeSuite.read('master').activities.find(a => a.id === id)?.archived, activityId);
        const ws = await page.evaluate(() => JSON.parse(localStorage.getItem('routemaster:routecards:v1:v4:workspace')));
        assert.ok(Object.values(ws.tasks).some(r => r.cardTemplate && r.title === 'Plūsmas kartīte'), 'card definition kept after archiving');
        await page.goto(site + '#activities');
        await page.locator('#give-card').count();
        assert.deepEqual(errors, []);
        console.log('Passed: activity flow — group, new card, publish, same library card for a second group (own session, no duplicate), archive keeps the card.');
    } finally { await context.close(); }
};
