'use strict';
// The pages with a Google sign-in in the DEPLOYED joint test environment, in a real browser with the real Google: the texts are drawn, the
// button is there, Google accepts this address and its sign-in window opens. Nobody signs in, so nothing is written.
//   TEST_PHRASE=… node test-env/licence-pages.cjs <address> [folder for pictures]
const assert = require('node:assert/strict'), path = require('node:path'), { chromium } = require('playwright');
const ADMIN = 'https://routemaster-admin-test.cadet-latvia.workers.dev/';
const site = process.argv[2].replace(/\/$/, ''), pictures = process.argv[3], phrase = process.env.TEST_PHRASE;
// The log is public: no phrase and no ticket in it.
const hide = text => String(text).replaceAll(phrase, '***').replace(/route_(test|beta|work)=[^;\s"']*/g, 'route_$1=***');
(async () => {
    const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined }), errors = [];
    try {
        for (const [device, options] of [['computer', { viewport: { width: 1280, height: 800 }, colorScheme: 'dark' }], ['phone', { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }]]) {
            const context = await browser.newContext({ locale: 'lv-LV', ...options }); context.setDefaultTimeout(20000);
            const page = await context.newPage(), google = []; let where = '';
            // Cloudflare's sign-in page breaks its own policy with its own picture (2027-01-02); that page is not ours.
            page.on('pageerror', e => errors.push(where + ': ' + e.message)); page.on('console', m => { if (!new URL(page.url()).hostname.endsWith('.cloudflareaccess.com') && /origin is not allowed|Content Security Policy/i.test(m.text())) errors.push(where + ': ' + m.text()); });
            page.on('response', r => { if (/accounts\.google\.com\/gsi\/(client|button|status)/.test(r.url())) google.push([new URL(r.url()).pathname, r.status()]); });
            // The real button is a frame from Google; the sign-in window must be Google's page and not its refusal.
            const signIn = async box => {
                const frame = page.locator(box + ' iframe[src*="accounts.google.com/gsi/button"]'); await frame.waitFor(); await page.waitForTimeout(1500); const size = await frame.boundingBox(); assert.ok(size.width > 100 && size.height > 30, where + ': the Google button is visible');
                if (pictures) await page.screenshot({ path: path.join(pictures, device + '-' + where + '.png') });
                const [popup] = await Promise.all([context.waitForEvent('page'), page.frameLocator(box + ' iframe[src*="accounts.google.com/gsi/button"]').locator('[role=button]').first().click()]);
                await popup.waitForLoadState('domcontentloaded'); await popup.waitForTimeout(2500); const url = new URL(popup.url()), text = (await popup.locator('body').innerText()).replace(/\s+/g, ' ');
                assert.equal(url.hostname, 'accounts.google.com', where); assert.doesNotMatch(text + url.href, /error 400|origin_mismatch|invalid_request|access blocked|Kļūda 400/i, where); assert.ok(text.length > 20, where + ': the window is not empty'); console.log(`${device}, ${where}: button ${Math.round(size.width)}×${Math.round(size.height)}, Google window «${text.slice(0, 60)}»`); await popup.close();
            };
            where = 'door'; await page.goto(site + '/'); await page.locator('#beta').click(); await signIn('#google');
            await page.locator('#phrase').fill(phrase); await page.getByRole('button', { name: 'Turpināt' }).click(); await page.getByText('Kopīgā testa vide').first().waitFor();
            where = 'panel'; await page.goto(site + '/licences/'); assert.ok(new URL(page.url()).hostname.endsWith('.cloudflareaccess.com'), 'the panel is only behind Cloudflare Access: ' + new URL(page.url()).hostname); if (pictures) await page.screenshot({ path: path.join(pictures, device + '-access.png') });
            where = 'beta'; await page.goto(site + '/licences/beta'); await page.getByText('Šī lapa ir beta testētājiem').waitFor();
            where = 'entry'; await page.goto(site + '/RouteMaster/'); assert.equal(await page.locator('#entry-local').count(), 0); await signIn('#licence-google');
            // Inside, without an account there is no page any more: every address leads back to this door.
            for (const address of ['#settings', '#account/licence', 'routecards/?view=editor', 'routemap/']) { await page.goto('about:blank'); await page.goto(site + '/RouteMaster/' + address); await page.locator('.workspace-entry #licence-google').waitFor(); }
            assert.ok(google.length && google.every(([, status]) => status < 400), JSON.stringify(google)); await context.close();
        }
        // The administrator's own address: only Cloudflare's sign-in can be seen from outside.
        const context = await browser.newContext({ locale: 'lv-LV', viewport: { width: 1280, height: 800 } }), page = await context.newPage(); context.setDefaultTimeout(20000);
        page.on('pageerror', e => errors.push('admin: ' + e.message));
        await page.goto(ADMIN);
        assert.ok(new URL(page.url()).hostname.endsWith('.cloudflareaccess.com'), 'Cloudflare Access stands in front'); console.log('admin: Cloudflare Access stands in front');
        await context.close(); assert.deepEqual(errors, []); console.log('licence-pages: OK');
    } finally { await browser.close(); }
})().catch(error => { console.error(hide(error.stack || error)); process.exit(1); });
