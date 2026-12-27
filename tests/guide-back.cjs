// Ceļvedī var paiet atpakaļ: lapās uz iepriekšējo vietu (ar ritinājumu un ierakstīto tekstu), soļos līdz pirmajam un ārā. Abās valodās, datorā un telefonā.
const assert = require('node:assert/strict');

module.exports = async ({ browser, site }) => {
    for (const [name, viewport, language] of [['dators', { width: 1366, height: 768 }, 'lv'], ['telefons', { width: 390, height: 844 }, 'en']]) {
        const context = await browser.newContext({ viewport }), page = await context.newPage(), errors = [];
        context.setDefaultTimeout(9000);
        page.on('pageerror', e => errors.push(e.message));
        try {
            await context.route(/^https:/, r => r.abort());
            await context.addInitScript(l => { sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); localStorage.setItem('ui-language', l); localStorage.setItem('route-suite:v1:language', JSON.stringify(l)); }, language);
            const back = page.locator('[data-guide-back]'), at = hash => page.waitForFunction(x => location.hash === x, hash), top = () => page.evaluate(() => routeFamily.scrollTop());
            const text = language === 'lv' ? 'gribu izdrukāt karti' : 'print the map', counter = page.locator('.rg-head small');
            await page.goto(site + '#guide');
            await page.locator('#rg-q').fill(text);
            await page.locator('.rg-answer a').first().waitFor();
            const link = page.locator('main a[href*="#guide/"]').last();
            await link.scrollIntoViewIfNeeded();
            const y = await top(), first = await link.evaluate(a => a.hash);
            assert.ok(y > 100);
            await link.click(); await at(first);
            assert.equal((await back.innerText()).replace(/\s+/g, ' ').trim(), language === 'lv' ? '← Atpakaļ' : '← Back');
            const second = await page.locator('.rg-more a').first().evaluate(a => a.hash);
            await page.locator('.rg-more a').first().click(); await at(second);
            await back.click(); await at(first);
            await back.click(); await at('#guide');
            await page.waitForFunction(v => Math.abs(routeFamily.scrollTop() - v) < 60, y);
            assert.equal(await page.locator('#rg-q').inputValue(), text);
            // Tieša saite bez iepriekšējās vietas: atpakaļ ir viss ceļvedis.
            await page.evaluate(() => { sessionStorage.removeItem('route-suite:v1:guide-trail'); location.hash = '#guide/tour'; }); await at('#guide/tour');
            await back.click(); await at('#guide');
            // Soļi: atpakaļ pa vienam, no pirmā soļa uz scenārija lapu.
            await page.evaluate(() => { location.hash = '#guide/tour'; }); await at('#guide/tour');
            await page.locator('[data-guide-start=tour]').click();
            await page.locator('[data-rg=next]').click();
            await counter.filter({ hasText: '2/' }).waitFor();
            await page.locator('[data-rg=back]').click();
            await counter.filter({ hasText: '1/' }).waitFor();
            await page.locator('[data-rg=back]').click(); await at('#guide/tour');
            assert.equal(await page.locator('.rg-card').count(), 0);
            assert.deepEqual(errors, []);
        } finally { await context.close(); }
        console.log('guide-back: ' + name + ' OK');
    }
};
