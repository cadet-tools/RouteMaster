const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

// V5.12.8 targeted check (synthetic data; the server is the real Code.gs V9 in memory):
// 1. «Sākt» puts the result (QR / message and links with their loading state) in that group's block, scrolls to it and
//    highlights it, without a second status at the top — in person on a phone and remote (shared link) on a phone.
// 2. RouteCheck «Grupa» picker names the group of the open work even when another group's session of the same card is
//    in the workspace (before: AUDITS 15 showed AUDITS 15.1).
module.exports = async ({browser, site}) => {
    const env = require('./apps-script.cjs').services({ get now() { return Date.now(); } });
    const gs = vm.createContext(env.context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'server', 'apps-script', 'Code.gs'), 'utf8'), gs);
    gs.install();
    let n = 0;
    const handle = body => body.action === 'put' ? {ok: true, code: 'Q' + String(++n).padStart(4, '7'), expires: Date.now() + (body.ttlMs || 600e3)}
        : JSON.parse(gs.doPost({postData: {contents: JSON.stringify(body)}}).text);
    const context = await browser.newContext({viewport: {width: 390, height: 760}, isMobile: true, hasTouch: true});
    await context.route('https://script.google.com/**', route => {
        const req = route.request();
        if (req.method() === 'OPTIONS') return route.fulfill({status: 204, headers: {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}});
        return route.fulfill({contentType: 'application/json', headers: {'access-control-allow-origin': '*'}, body: req.method() === 'GET' ? gs.doGet().text : JSON.stringify(handle(JSON.parse(req.postData() || '{}')))});
    });
    context.setDefaultTimeout(15000);
    const errors = [];
    const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
    const toolReady = () => page.waitForFunction(() => typeof render === 'function' && typeof workspace === 'object' && !document.querySelector('#startup:not([hidden])')?.checkVisibility?.());
    const inView = async sel => { await page.waitForTimeout(900); assert.equal(await page.locator(sel).count(), 1, 'one highlighted block'); return page.locator(sel).evaluate(el => { const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }); };
    const activity = async (name, remote) => {
        await page.goto(site + '#activities');
        await page.locator('#activity [name=name]').fill(name);
        if (remote) { await page.locator('#activity [name=remote][value="1"]').check(); await page.locator('#activity [name=confirmPlan]').check(); }
        await page.locator('#activity button[type=submit]').click(); await page.waitForURL(/#activities\//);
        return page.url().split('#activities/')[1];
    };
    const group = async (activityId, name, card) => {
        await page.goto(site + '#activities/' + activityId);
        await page.locator('#assign [name=newGroup]').fill(name); await page.locator('#assign button[type=submit]').click();
        if (!card) {
            await Promise.all([page.waitForURL(/routecards\//), page.locator('#give-card a.button').click()]); await toolReady();
            await page.waitForFunction(() => page === 'editor' && !!workspace.activeId);
            await page.evaluate(() => { title = 'Audita kartīte'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 3); saveWorkspace(); });
            await page.evaluate(() => { page = 'qr'; render(); });
        } else {
            await page.locator('h2', {hasText: name + ' · kartītes'}).waitFor();
            await page.locator('#give-card select').selectOption(await page.locator('#give-card select option', {hasText: card}).getAttribute('value'));
            await page.locator('#give-card button[type=submit]').click(); await page.locator('.chosen-card').waitFor();
            await Promise.all([page.waitForURL(/routecards\/.*view=qr/), page.locator('.chosen-card a.button').click()]);
        }
        await toolReady();
    };
    const start = async () => {
        await page.waitForFunction(() => page === 'qr' && !!document.querySelector('[data-a=grpStart], [data-a=publish]'));
        const form = page.locator('[data-route-time-form]').first();
        if (await form.count()) { await form.locator('button[type=submit]').click(); await page.locator('[data-route-time-form].ok').first().waitFor(); }
        await page.evaluate(() => scrollTo(0, document.scrollingElement.scrollHeight));
        await require('./start-group.cjs').press(page, page.locator('[data-a=grpStart], [data-a=publish]').first());
    };
    try {
        // 1a. In person, phone: the QR appears in the group's block, which is scrolled to and highlighted.
        const a1 = await activity('AUDITS', false);
        await group(a1, 'AUDITS 15', '');
        await start();
        await page.waitForFunction(() => !!publicTask && routeSuite.assignments(toolContext).some(a => /^#task=/.test(a.learner || '')));
        await page.locator('.route-focus .qr, .route-focus canvas').first().waitFor();
        assert.equal(await page.locator('#main > .notice').count(), 0, 'first group: no separate status at the top');
        await group(a1, 'AUDITS 15.1', 'Audita kartīte');
        await start();
        await page.locator('.grp-qr.route-focus canvas, .grp-qr.route-focus .qr, section.card.route-focus .qr').first().waitFor();
        assert.equal(await page.locator('#main > .notice').count(), 0, 'in person: no separate status at the top');
        assert.equal(await page.locator('.route-focus > .notice.route-here').count(), 1, 'in person: status inside the block');
        assert.ok(await inView('.route-focus'), 'in person: block in view');
        if (process.env.ROUTE_SHOTS) await page.screenshot({path: path.join(process.env.ROUTE_SHOTS, 'v5128-start.png')});
        // 2. RouteCheck group picker matches the open work's group, also with another group's session in the workspace.
        const m = await page.evaluate(() => routeSuite.read('master'));
        const act = m.activities.find(a => a.id === a1);
        for (const g of act.groups) {
            const task = await page.evaluate(c => routeSuite.assignments(c).filter(e => e.publication).at(-1)?.task, {activity: a1, group: g});
            await page.goto(site + 'routecheck/?' + new URLSearchParams({activity: a1, group: g, task, view: 'review'}));
            await toolReady();
            const shown = await page.evaluate(() => {
                const r = activeRecord(), fake = {...JSON.parse(JSON.stringify(r)), id: 'otherSess001', cardId: cardRootId(r), group: 'CITA GRUPA', subs: []};
                workspace.tasks[fake.id] = fake; render();
                const out = document.querySelector('#taskSwitch')?.selectedOptions?.[0]?.textContent || '';
                delete workspace.tasks[fake.id]; render(); return out;
            });
            assert.equal(shown, m.groups.find(x => x.id === g).name, 'picker names the open group');
        }
        // 1b. Remote, shared link, phone: the message and its loading state are in the group's block.
        const a2 = await activity('AUDITS attālināti', true);
        await group(a2, 'AUDITS 16', '');
        await start();
        await page.locator('.route-focus #remote-give').waitFor();
        assert.equal(await page.locator('#main > .notice').count(), 0, 'remote: no separate status at the top');
        assert.ok(await inView('.route-focus'), 'remote: block in view');
        await page.locator('#remote-give [data-access-confirmed]').waitFor({timeout: 20000});
        assert.match(await page.locator('#remote-give textarea').inputValue(), /\/routewrite\/\?c=/);
        assert.deepEqual(errors, []);
        console.log('Passed: V5.12.8 — result of «Sākt» in the group block (in person and remote, phone), scrolled and highlighted, no top duplicate; RouteCheck group picker matches the open work.');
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
