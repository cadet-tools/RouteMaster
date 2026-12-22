const assert = require('node:assert/strict');

// V5.12.11: the header cloud opens a Google Drive panel at the button (no jump to Settings); Settings keep their panel.
module.exports = async ({browser, site}) => {
    const context = await browser.newContext({viewport: {width: 1280, height: 800}});
    context.setDefaultTimeout(15000);
    const errors = [], page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
    try {
        for (const [url, wait] of [[site + '#activities', '#activity'], [site + 'routecards/', '#top']]) {
            await page.goto(url); await page.locator(wait).first().waitFor();
            await page.locator('.route-cloud').waitFor();
            const before = page.url();
            await page.locator('.route-cloud').click();
            await page.locator('.route-cloud-pop #drive').waitFor();
            assert.equal(page.url(), before, 'no navigation to Settings');
            assert.ok(await page.locator('.route-cloud-pop #drive-connect').isVisible(), 'connect button in the panel');
            assert.ok(await page.locator('.route-cloud-pop [data-cloud-settings]').isVisible(), 'link to all settings');
            // V5.12.13: no saved sign-in fill — Drive password fields are «new-password», search fields «off».
            assert.ok(await page.evaluate(() => [...document.querySelectorAll('.route-cloud-pop input[type=password]')].every(i => i.getAttribute('autocomplete') === 'new-password')));
            assert.ok(await page.evaluate(() => [...document.querySelectorAll('input[type=search]')].every(i => i.getAttribute('autocomplete') === 'off')));
            const box = await page.locator('.route-cloud-pop').boundingBox();
            assert.ok(box.x >= 0 && box.x + box.width <= 1280, 'panel inside the window');
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('.route-cloud-pop').count(), 0);
            await page.locator('.route-cloud').click(); await page.locator('.route-cloud-pop').waitFor();
            await page.mouse.click(20, 700);
            assert.equal(await page.locator('.route-cloud-pop').count(), 0, 'outside click closes');
        }
        // A browser-style fill (plain «input» event, no typing) of a saved e-mail into «Meklēt» is dropped.
        await page.goto(site + '#results'); await page.locator('[data-res="q"]').waitFor();
        await page.evaluate(() => { const q = document.querySelector('[data-res="q"]'); q.value = 'instructor@example.lv'; q.dispatchEvent(new Event('input', {bubbles: true})); });
        assert.equal(await page.locator('[data-res="q"]').inputValue(), '', 'autofilled e-mail dropped');
        await page.locator('[data-res="q"]').pressSequentially('a@b');
        assert.equal(await page.locator('[data-res="q"]').inputValue(), 'a@b', 'typed text kept');
        await page.locator('[data-res="q"]').fill('');
        await page.goto(site + '#settings'); await page.locator('#drive').waitFor();
        await page.locator('.route-cloud').click();
        assert.equal(await page.locator('.route-cloud-pop').count(), 0, 'Settings: its own panel is used');
        assert.equal(await page.locator('#drive').count(), 1);
        assert.deepEqual(errors, []);
        console.log('Passed: V5.12.11 — header cloud opens the Google Drive panel at the button in Master and RouteCards (Escape/outside click close, link to all settings); Settings unchanged.');
    } finally { await context.close(); }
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
