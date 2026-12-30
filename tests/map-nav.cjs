'use strict';
const assert = require('node:assert/strict');
const { run } = require('./map-flow.cjs');

// Moving around RouteMap Studio on a computer and a phone, light and dark, in both languages: all maps, the six sections,
// the marked section, the browser's Back and the way back to RouteMaster. The site must be built with ROUTE_MAP=1.
module.exports = async ({ browser, site }) => {
    for (const [width, height, colorScheme] of [[1366, 768, 'light'], [390, 844, 'light'], [360, 740, 'dark'], [740, 360, 'dark']]) {
        const context = await browser.newContext({ viewport: { width, height }, colorScheme }), where = width + 'x' + height;
        context.setDefaultTimeout(15000);
        const page = await context.newPage(), errors = [];
        page.on('pageerror', e => errors.push(e.message));
        try {
            await page.goto(site + 'routemap/');
            await page.getByRole('button', { name: 'Jauna karte', exact: true }).click();
            await page.getByRole('dialog').getByLabel('Nosaukums').fill('Garš kartes nosaukums navigācijas pārbaudei');
            await page.getByRole('button', { name: 'Izveidot', exact: true }).click();
            const tabs = page.locator('.map-tabs'), names = { lv: ['Karte', 'Maršruts', 'Noformējums', 'Druka', 'Versijas', 'Nodot RouteCards'], en: ['Map', 'Route', 'Style', 'Print', 'Versions', 'Send to RouteCards'] };
            // The real engine has a seventh one, the symbols.
            await tabs.waitFor();
            if (await tabs.getByRole('link', { name: 'Apzīmējumi', exact: true }).count()) { names.lv.splice(3, 0, 'Apzīmējumi'); names.en.splice(3, 0, 'Symbols'); }
            for (const lang of ['lv', 'en']) {
                for (const name of names[lang]) {
                    await tabs.getByRole('link', { name, exact: true }).click();
                    await tabs.locator('[aria-current=page]', { hasText: name }).waitFor();
                    assert.equal(await tabs.locator('[aria-current]').count(), 1);
                    const seen = await page.evaluate(() => {
                        const row = document.querySelector('.map-tabs').getBoundingClientRect(), links = [...document.querySelectorAll('.map-tabs a')].map(a => a.getBoundingClientRect());
                        const now = getComputedStyle(document.querySelector('.map-tabs [aria-current]')), other = getComputedStyle(document.querySelector('.map-tabs a:not([aria-current])'));
                        const home = [...document.querySelectorAll('.map-return,.map-home')].filter(a => a.checkVisibility()).map(a => a.getBoundingClientRect());
                        return { all: links.every(r => r.left >= row.left - 1 && r.right <= Math.min(row.right, innerWidth) + 1), low: Math.min(...links.map(r => r.height)), marked: now.borderBottomColor !== other.borderBottomColor && now.color !== other.color,
                            home: home.length === 1 && home[0].left >= 0 && home[0].right <= innerWidth && home[0].height >= 44, over: document.documentElement.scrollWidth - innerWidth };
                    });
                    assert.deepEqual(seen, { all: true, low: seen.low, marked: true, home: true, over: 0 }, where + ' ' + name);
                    assert.ok(seen.low >= 43.5, where + ' ' + name + ': ' + seen.low);
                }
                await page.goBack();
                await tabs.locator('[aria-current=page]', { hasText: names[lang].at(-2) }).waitFor();
                if (lang === 'lv') { await page.locator('#language').click(); await tabs.getByRole('link', { name: 'Map', exact: true }).waitFor(); }
            }
            await page.getByRole('link', { name: 'All maps', exact: true }).click();
            await page.getByRole('heading', { name: 'Maps', exact: true }).waitFor();
            await page.getByRole('link', { name: 'Back to RouteMaster' }).click();
            await page.waitForURL(url => !/routemap/.test(url.pathname));
            assert.equal(new URL(page.url()).pathname, new URL(site).pathname);
            assert.deepEqual(errors, []);
        } finally { await context.close(); }
    }
    console.log('map-nav: OK');
};
if (require.main === module) run(module.exports);
