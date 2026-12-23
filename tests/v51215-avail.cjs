const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// V5.12.15 «Rezultātu pieejamība dalībniekiem» for the three modes (synthetic data; real Code.gs V9 in memory):
// Master settings (texts, options: no immediate release for a shared link), the RouteCards group block (conditions,
// statuses, the one V9 action with a confirmation, result in the same block) and the in-person block (no action).
module.exports = async ({browser, site}) => {
    const env = require('./apps-script.cjs').services({ get now() { return Date.now(); } });
    const gs = vm.createContext(env.context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'server', 'apps-script', 'Code.gs'), 'utf8'), gs);
    gs.install();
    const calls = [];
    const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
    ctx.setDefaultTimeout(15000);
    await ctx.route('https://script.google.com/**', route => {
        const req = route.request();
        if (req.method() === 'OPTIONS') return route.fulfill({status: 204, headers: {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}});
        const body = req.method() === 'POST' ? JSON.parse(req.postData() || '{}') : {};
        if (body.action) calls.push(body.action);
        return route.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: req.method() === 'GET' ? gs.doGet().text : gs.doPost({postData: {contents: JSON.stringify(body)}}).text});
    });
    const errors = [], page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const shot = n => process.env.ROUTE_SHOTS ? page.screenshot({path: path.join(process.env.ROUTE_SHOTS, n + '.png')}) : null;
    const settled = () => page.waitForFunction(() => typeof page === 'string' && !document.querySelector('#startup:not([hidden])')?.checkVisibility?.() && !document.body.classList.contains('starting'));
    // Creates an activity with one group and a card, starts it and returns on the group block.
    async function lesson(name, {remote, access, feedback}) {
        await page.goto(site + '#activities');
        await page.locator('#activity [name=name]').fill(name);
        if (remote) {
            await page.locator('#activity [name=remote][value="1"]').check();
            await page.locator('#activity [name=access]').selectOption(access);
            if (access === 'codes') await page.locator('#activity [name=seats]').fill('2');
            if (feedback) await page.locator('#activity [name=feedback]').selectOption(feedback);
            await page.locator('#activity [name=confirmPlan]').check();
        }
        await page.locator('#activity button[type=submit]').click();
        await page.waitForURL(/#activities\//);
        const activityId = page.url().split('#activities/')[1];
        await page.locator('#assign [name=newGroup]').fill('Grupa ' + name);
        await page.locator('#assign button[type=submit]').click();
        await Promise.all([page.waitForURL(/routecards\//), page.locator('#give-card a.button').click()]);
        await page.waitForFunction(() => typeof page === 'string' && page === 'editor' && !!workspace.activeId);
        await page.evaluate(n => { title = n; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 3); saveWorkspace(); }, 'Kartīte ' + name);
        await page.goto(site + '#activities/' + activityId);
        await page.locator('#assign [name=newGroup]').fill('Grupa B ' + name);
        await page.locator('#assign button[type=submit]').click();
        await page.locator('h2', {hasText: 'Grupa B ' + name}).first().waitFor();
        await page.locator('#give-card').waitFor();
        {
            const option = page.locator('#give-card select option', {hasText: 'Kartīte ' + name});
            await option.waitFor({state: 'attached'});
            await page.locator('#give-card select').selectOption(await option.getAttribute('value'));
            await page.locator('#give-card button[type=submit]').click();
        }
        await page.locator('.chosen-card').waitFor();
        await Promise.all([page.waitForURL(/routecards\/.*view=qr/), page.locator('.chosen-card a.button').first().click()]);
        await page.waitForFunction(() => typeof page === 'string' && page === 'qr' && !!activeRecord()?.cardId);
        await settled();
        await page.locator('.grp-row.on [data-route-time-form] button[type=submit]').click();
        await page.locator('.grp-row.on [data-route-time-form].ok').waitFor();
        await require('./start-group.cjs').press(page, page.locator('.grp-row.on [data-a=grpStart]'));
        await page.waitForFunction(() => !!publicTask && !!assignmentLink);
    }
    try {
        await page.goto(site + '#activities');
        await page.evaluate(() => routeSuite.write('master-profile', 'Testa Vadītājs'));
        // 1. Master settings block for the three modes.
        await page.waitForFunction(() => /Rezultātu pieejamība/.test(document.querySelector('#activity [data-availability-person]')?.innerText || ''));
        const person0 = await page.locator('#activity [data-availability-person]').innerText();
        assert.match(person0, /Pēc rezultāta izsniegšanas ar QR vai īso kodu/);
        assert.match(person0, /Nodarbības laika beigas rezultātu automātiski neizsniedz/);
        assert.equal(await page.locator('#activity .mode-avail-pick').isVisible(), false, 'in person: no release choice');
        assert.equal(await page.locator('#activity [data-avail-action]').count(), 0, 'no actions in settings');
        await page.locator('#activity [name=remote][value="1"]').check();
        await page.locator('#activity [name=access]').selectOption('shared');
        assert.equal(await page.locator('#activity [data-availability-person]').isVisible(), false, 'remote: in-person block hidden');
        await page.waitForFunction(() => /tikai pēc grupas beigām/.test(document.querySelector('#activity [data-availability]').innerText));
        assert.deepEqual(await page.locator('#activity [name=feedback] option:not([hidden])').evaluateAll(o => o.map(x => x.value)), ['end', 'all', 'approve'], 'shared: no immediate release');
        await page.locator('#activity [name=access]').selectOption('codes');
        await page.waitForFunction(() => /Uzreiz pēc derīga darba iesniegšanas/.test(document.querySelector('#activity [data-availability]').innerText));
        assert.deepEqual(await page.locator('#activity [name=feedback] option:not([hidden])').evaluateAll(o => o.map(x => x.value)), ['end', 'all', 'now', 'approve']);
        assert.equal(await page.locator('#activity [name=feedback]').inputValue(), 'end', 'individual: after the group ends by default');
        await page.locator('#activity [data-availability]').scrollIntoViewIfNeeded(); await shot('v51215-settings');

        // 2. Individual links, detail after the group ends: block above the message, statuses, «Izsniegt … tagad».
        await lesson('V51215 individ', {remote: true, access: 'codes', feedback: 'end'});
        const give = page.locator('#remote-give');
        await give.locator('.route-avail[data-avail="codes"]').waitFor();
        assert.ok(await give.evaluate(b => b.querySelector('.route-avail').compareDocumentPosition(b.querySelector('textarea')) & Node.DOCUMENT_POSITION_FOLLOWING), 'availability above the message');
        let text = await give.locator('.route-avail').innerText();
        assert.match(text, /Īsais kopsavilkums[\s\S]*Uzreiz pēc derīga darba iesniegšanas/);
        assert.match(text, /Detalizētais kopsavilkums[\s\S]*Automātiski pēc grupas beigām vai saites termiņa beigām \(ieteicams\)/);
        assert.match(text, /Gala vērtējums/);
        assert.match(text, /Gaida darba iesniegšanu/);
        const release = give.locator('[data-avail-action="release"]');
        assert.equal(await release.innerText(), 'Izsniegt detalizēto kopsavilkumu tagad');
        assert.equal(await page.locator('text=Atvērt detalizēto kopsavilkumu').count(), 0, 'old name gone');
        await give.locator('.route-avail').scrollIntoViewIfNeeded(); await shot('v51215-codes');
        const y0 = await page.evaluate(() => scrollY);
        await release.click();
        const dialog = page.locator('dialog.route-confirm');
        await dialog.waitFor();
        assert.match(await dialog.innerText(), /V9 neļauj jau atvērtu kopsavilkumu atkal paslēpt/);
        await dialog.locator('button[value=no]').click();
        assert.equal(calls.filter(c => c === 'grade.release').length, 0, 'cancel sends nothing');
        await release.click(); await dialog.locator('button[value=yes]').click();
        await give.locator('[data-avail-result]', {hasText: 'izsniegts'}).waitFor();
        assert.equal(calls.filter(c => c === 'grade.release').length, 1);
        assert.equal(await give.locator('[data-avail-action]').count(), 0, 'no action after release');
        assert.ok(Math.abs(await page.evaluate(() => scrollY) - y0) < 40, 'screen position kept');

        // 3. Shared link with instructor permission: «Atļaut …», only after the group ends.
        await lesson('V51215 kopīga', {remote: true, access: 'shared', feedback: 'approve'});
        await give.locator('.route-avail[data-avail="shared"]').waitFor();
        text = await give.locator('.route-avail').innerText();
        assert.match(text, /Pēc grupas beigām un manuāli pēc vadītāja atļaujas/);
        assert.match(text, /tikai pēc grupas beigām/);
        assert.match(text, /Gaida darba iesniegšanu/);
        assert.equal(await give.locator('[data-avail-action="release"]').innerText(), 'Atļaut detalizētā kopsavilkuma izsniegšanu');
        await give.locator('.route-avail').scrollIntoViewIfNeeded(); await shot('v51215-shared');
        // Shared, after the group ends (default): no early action is offered.
        await lesson('V51215 kopīga beigas', {remote: true, access: 'shared', feedback: 'end'});
        await give.locator('.route-avail[data-avail="shared"]').waitFor();
        assert.equal(await give.locator('[data-avail-action]').count(), 0, 'shared/end: no action');

        // V5.13.0 «when everybody submitted» (server V10): the server's count, no action needed, instructor may be away.
        await lesson('V5130 visi', {remote: true, access: 'codes', feedback: 'all'});
        await give.locator('.route-avail[data-avail="codes"]').waitFor();
        await give.locator('.avail-status', {hasText: 'Iesnieguši 0 no 2 dalībniekiem'}).waitFor({timeout: 20000});
        text = await give.locator('.route-avail').innerText();
        assert.match(text, /kad visi dalībnieki iesnieguši derīgus darbus, vai pēc saites termiņa beigām/);
        assert.match(text, /vadītājam nav jāatrodas pie datora/);
        assert.match(text, /tiks izsniegts automātiski pēc pēdējā derīgā iesnieguma/);
        assert.equal(await give.locator('[data-avail-v9]').count(), 0, 'V10 server: no compatibility warning');
        assert.ok(calls.includes('grade.status'));
        await give.locator('.route-avail').scrollIntoViewIfNeeded(); await shot('v5130-all');
        // 4. In person: the block explains the QR / short code; no server action.
        await lesson('V51215 klātiene', {remote: false});
        const person = page.locator('#route-avail-person');
        await person.waitFor();
        text = await person.innerText();
        assert.match(text, /Pēc rezultāta izsniegšanas ar QR vai īso kodu/);
        assert.match(text, /automātiski neizsniedz/);
        assert.match(text, /Gaida darba iesniegšanu/);
        assert.equal(await person.locator('[data-avail-action]').count(), 0);
        await person.scrollIntoViewIfNeeded(); await shot('v51215-person');
        // Phone layout: the block fits the width.
        await page.setViewportSize({width: 390, height: 844});
        assert.ok(await person.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth + 1), 'phone width');
        assert.deepEqual(errors, []);
        console.log('Passed: V5.13.0 — «when everybody submitted» block with the server count; V5.12.15 — results availability: Master settings (in person / shared without immediate release / individual with 3 options, default after the group ends), RouteCards group block above the message with conditions, statuses, the V9 action with confirmation, result in place; in-person block without action; phone width.');
    } finally { await ctx.close(); }
};

if (require.main === module) {
    (async () => {
        const { chromium } = require('playwright');
        const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') });
        const newContext = browser.newContext.bind(browser);
        browser.newContext = async (options = {}) => {
            const context = await newContext(options);
            await context.route(/^https:\/\/(script\.google(usercontent)?\.com|accounts\.google\.com)\//, route => route.abort());
            await context.addInitScript(() => { try { if (!sessionStorage.getItem('route-suite:entry')) sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); } catch { } });
            return context;
        };
        try { await module.exports({ browser, site: process.argv[2] || 'http://127.0.0.1:3036/RouteMaster/' }); } finally { await browser.close(); }
    })().catch(error => { console.error(error); process.exit(1); });
}
