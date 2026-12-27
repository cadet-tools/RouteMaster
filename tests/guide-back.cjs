// Ceļvedi var paslēpt un atvērt: soļu kartīti visos rīkos, lauku Pārskatā un sadaļas ceļveža lapā.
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
            // Paslēpts solis paliek paslēpts citā rīkā un pēc atvēršanas turpina no tās pašas vietas.
            const card = page.locator('.rg-card'), HIDE = language === 'lv' ? 'Paslēpt' : 'Hide', OPEN = language === 'lv' ? 'Atvērt' : 'Open';
            await page.locator('[data-guide-start=tour]').click(); await page.locator('[data-rg=next]').click();
            assert.equal(await page.locator('[data-rg=hide]').innerText(), HIDE);
            await page.locator('[data-rg=hide]').click();
            assert.match(await card.innerText(), new RegExp('2/6\\s+' + OPEN));
            assert.equal(await page.locator('.rg-ring').isVisible(), false);
            await page.goto(site + 'routecards/');
            await page.locator('[data-rg=unhide]').waitFor();
            await page.locator('header .rg-btn').click(); // galvenes poga to arī atver
            await counter.filter({ hasText: '2/' }).waitFor();
            await page.locator('[data-rg=close]').click(); assert.equal(await card.count(), 0);
            // Pārskats: izvēle paliek pēc pārlādes.
            await page.evaluate(() => routeGuide.greeted()); await page.goto(site + '#overview');
            const fold = page.locator('[data-guide-fold]'), field = page.locator('.rg-home #rg-q');
            const starts = () => page.waitForFunction(() => document.querySelector('[data-guide-fold]')?.innerText); // sākuma ekrāns vēl var aizsegt lapu
            await starts(); assert.equal(await fold.innerText(), HIDE); await fold.click(); assert.equal(await field.isVisible(), false);
            await page.reload(); await starts(); assert.equal(await fold.innerText(), OPEN); assert.equal(await field.isVisible(), false);
            await fold.click(); assert.equal(await field.isVisible(), true);
            // Sadaļas ceļveža lapā: visas, viena, un lēciens uz sadaļu to atver.
            await page.goto(site + '#guide');
            const lists = page.locator('.rg-block .rg-list'), seen = () => lists.evaluateAll(all => all.filter(x => x.offsetHeight).length), n = await lists.count();
            await page.locator('[data-guide-all="1"]').click(); assert.equal(await seen(), 0);
            await page.reload(); await lists.first().waitFor({ state: 'attached' }); assert.equal(await seen(), 0);
            await page.locator('[data-guide-block]').first().click(); assert.equal(await seen(), 1);
            await page.locator('[data-guide-jump]').nth(2).click(); assert.equal(await seen(), 2);
            await page.locator('[data-guide-all=""]').click(); assert.equal(await seen(), n);
            assert.deepEqual(errors, []);
        } finally { await context.close(); }
        console.log('guide-back: ' + name + ' OK');
    }
};
