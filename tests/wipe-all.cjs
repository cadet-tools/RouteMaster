const assert = require('node:assert/strict');

// Clear all data (RouteCheck danger dialog pattern): confirmation step and random code; synthetic data only.
module.exports = async ({browser,site}) => {
    const context = await browser.newContext();
    context.setDefaultTimeout(12000);
    try {
        const page = await context.newPage();
        await page.goto(site+'#groups');
        await page.locator('#group input').fill('Dzēšamā grupa');
        await page.locator('#group button').click();
        await page.evaluate(() => localStorage.setItem('routemaster:routecards:v1:v4:workspace', JSON.stringify({v:4,activeId:'',tasks:{}})));
        await page.goto(site+'#data');
        await page.locator('#wipe-all').click();
        const go = page.locator('dialog #wipe-go');
        assert.equal(await go.isDisabled(), true);
        assert.equal(await page.locator('#wipe-code').isDisabled(), true);
        await page.locator('#wipe-ok').check();
        await page.locator('#wipe-code').fill('XXXXX');
        assert.equal(await go.isDisabled(), true);
        await page.locator('dialog button[value=cancel]').click();
        assert.equal(await page.evaluate(() => routeSuite.read('master').groups.length), 1);
        await page.locator('#wipe-all').click();
        await page.locator('#wipe-ok').check();
        await page.locator('#wipe-code').fill(await page.locator('dialog .danger-code').textContent());
        await Promise.all([page.waitForEvent('load'), go.click()]);
        await page.locator('#main h1').first().waitFor();
        const left = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('route-suite:v1:') || k.startsWith('routemaster:')).length);
        assert.equal(left, 0);
        console.log('Passed: clear all data needs confirmation and code, cancel keeps data, delete removes every Route key.');
    } finally { await context.close(); }
};
