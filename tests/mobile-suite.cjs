const assert = require('node:assert/strict');

module.exports = async (browser, site) => {
    const context = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    context.setDefaultTimeout(9000);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const fits = async () => {
        const metrics = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth,
            document.querySelector('.top').scrollWidth, document.querySelector('.top').clientWidth]);
        assert.ok(metrics[0] <= metrics[1]+1 && metrics[2] <= metrics[3]+1, page.url()+' '+metrics);
    };
    try {
        await page.goto(site);
        await page.locator('#entry-local').click();
        await page.locator('#master-tabs a').last().click();
        await page.locator('.master-menu [href="#about"]').click();
        await page.locator('.master-guide').waitFor();
        await fits();
        await page.locator('#master-back').click();
        await page.locator('.master-menu [href="#settings"]').click();
        await page.locator('[data-pref=sound]').uncheck();
        assert.equal(await page.locator('.sty-grid button').count(),6);
        await page.locator('#bgPick').fill('#203147');
        await page.waitForFunction(() => document.documentElement.dataset.style === 'custom');
        for (const width of [320,390,768]) {
            await page.setViewportSize({width,height:844});
            await fits();
            for (const path of ['overview','activities','groups','tools','data','about','settings','menu']) {
                await page.goto(site+'#'+path);
                await page.waitForTimeout(80);
                await fits();
            }
        }
        await page.setViewportSize({width:390,height:844});
        await page.locator('#master-tabs a').first().click();
        await page.locator('details:has(#quick-card) summary').click();
        await page.locator('#quick-card [name=name]').fill('A');
        await page.locator('#quick-card [name=newGroup]').fill('G');
        await page.locator('#quick-card button').click();
        await page.locator('#title').waitFor();
        assert.equal(await page.evaluate(() => group),'G');
        for (const [tool, count] of [['routecards',5],['routecheck',4]]) {
            await page.goto(site+tool+'/');
            await page.locator('#tabbar [data-v=menu]').click();
            await page.waitForFunction(() => page === 'menu');
            assert.equal(await page.locator('.top .instructor-back:visible').count(),1);
            assert.equal(await page.locator('#tabbar').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length),count);
            assert.equal(await page.evaluate(() => profile().sound),false);
            for (const width of [320,390]) {
                await page.setViewportSize({width,height:844});
                await fits();
            }
        }
        await page.goto(site+'routewrite/');
        await page.waitForFunction(() => document.documentElement.dataset.style === 'custom');
        assert.equal(await page.locator('.family-switch').count(),0);
        assert.deepEqual(errors,[]);
        console.log('Passed: mobile navigation, header width, quick start, shared color and sound.');
    } finally { await context.close(); }
};
