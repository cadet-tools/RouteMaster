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
            page.on('pageerror', e => errors.push(where + ': ' + e.message)); page.on('console', m => { if (/origin is not allowed|Content Security Policy/i.test(m.text())) errors.push(where + ': ' + m.text()); });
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
            where = 'panel'; await page.goto(site + '/licences/'); await page.getByText('Pieslēdzies ar administratora Google kontu.').waitFor(); await signIn('#google'); assert.equal(await page.locator('#nav a').count(), 0, 'nothing is shown without the sign-in'); await page.locator('#language').click(); await page.getByText('Sign in with the administrator’s Google account.').waitFor(); await page.locator('#language').click();
            where = 'beta'; await page.goto(site + '/licences/beta'); await page.getByText('Šī lapa ir beta testētājiem').waitFor();
            where = 'entry'; await page.goto(site + '/RouteMaster/'); assert.equal(await page.locator('#entry-local').count(), 0); await signIn('#licence-google');
            // Inside, without an account there is no page any more: every address leads back to this door.
            for (const address of ['#settings', 'routecards/?view=editor', 'routemap/']) { await page.goto('about:blank'); await page.goto(site + '/RouteMaster/' + address); await page.locator('.workspace-entry #licence-google').waitFor(); }
            assert.ok(google.length && google.every(([, status]) => status < 400), JSON.stringify(google)); await context.close();
        }
        // The administrator's own address. Google opens its button there only after the owner has added the address in the Google project.
        const context = await browser.newContext({ locale: 'lv-LV', viewport: { width: 1280, height: 800 } }), page = await context.newPage(), refused = []; context.setDefaultTimeout(20000);
        page.on('pageerror', e => errors.push('admin: ' + e.message)); page.on('response', r => { if (/accounts\.google\.com\/gsi\/button/.test(r.url()) && r.status() >= 400) refused.push(r.status()); });
        await page.goto(ADMIN);
        if (new URL(page.url()).hostname.endsWith('.cloudflareaccess.com')) console.log('admin: Cloudflare Access stands in front');
        else { await page.getByText('Pieslēdzies ar administratora Google kontu.').waitFor(); await page.waitForTimeout(8000); if (pictures) await page.screenshot({ path: path.join(pictures, 'admin-own-address.png') }); if (refused.length) { await page.getByText('vēl jāpievieno Google projektā').waitFor(); console.log('::warning::admin: Google does not know this address yet, the owner has to add ' + new URL(ADMIN).origin); } else console.log('admin: the Google button is there'); }
        await context.close(); assert.deepEqual(errors, []); console.log('licence-pages: OK');
    } finally { await browser.close(); }
})().catch(error => { console.error(hide(error.stack || error)); process.exit(1); });
