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
        await page.locator('#master-tabs a').last().click();
        await page.locator('.master-menu [href="#about"]').click();
        await page.locator('#main a[href="#guide"]').waitFor();
        await fits();
        // The guide replaced the old instructions: opened from the same page, and it fits too.
        await page.locator('#main a[href="#guide"]').click();
        await page.locator('.rg-block').first().waitFor();
        await fits();
        await page.goBack();
        await page.locator('#main a[href="#guide"]').waitFor();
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
        // Filter bars (search + selects + count) must stay inside their card on phones (V5.9.5 regression).
        await page.goto(site+'#activities');
        for (const width of [320,360,390]) {
            await page.setViewportSize({width,height:844});
            const out = await page.evaluate(() => {
                const card = document.createElement('section'); card.className = 'card'; card.id = 'lf-probe';
                card.innerHTML = '<div class="list-filter"><label class="lf-q">Meklēt<input type="search" placeholder="Uzdevums, aktivitāte vai grupa"></label><label>Aktivitāte<select><option>Visas</option><option>Ļoti gara aktivitātes nosaukuma opcija ar daudz vārdiem</option></select></label><label>Grupa<select><option>Visas</option></select></label><span class="lf-count muted"><b>10</b> rādīti</span></div>';
                document.querySelector('#main').prepend(card);
                const box = card.getBoundingClientRect(); const over = [...card.querySelectorAll('*')].filter(el => el.getBoundingClientRect().right > box.right + 1).length;
                const sw = document.documentElement.scrollWidth; card.remove(); return {over, sw, w: innerWidth};
            });
            assert.equal(out.over, 0, 'filter bar fits its card at ' + width);
            assert.ok(out.sw <= out.w + 1, 'no sideways scroll at ' + width);
        }
        await page.setViewportSize({width:390,height:844});
        await page.locator('#master-tabs a').first().click();
        await page.locator('details:has(#quick-card)').evaluate(d => { d.open = true; });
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
