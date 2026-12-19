const assert = require('node:assert/strict');

// Developer panel (V5.9.5): five taps on About open one family panel; log scrubs e-mails; display aids reach other tabs.
module.exports = async ({browser,site}) => {
    const context = await browser.newContext({viewport:{width:1400,height:900}});
    context.setDefaultTimeout(15000);
    try {
        const page = await context.newPage();
        await page.goto(site+'#overview');
        await page.evaluate(() => routeDev.log('E', 'Testa kļūda test@example.com ' + 'x'.repeat(40)));
        const popup = context.waitForEvent('page');
        for (let i = 0; i < 5; i++) await page.locator('#nav a[href="#about"]').click();
        const panel = await popup;
        await panel.waitForLoadState();
        assert.match(panel.url(), /\/dev\/$/);
        await panel.locator('#dv-log').waitFor();
        const log = await panel.locator('#dv-log').innerText();
        assert.match(log, /Testa kļūda \[e-pasts\] \[…\]/);
        assert.doesNotMatch(log, /example\.com/);
        for (const tab of ['device','storage','display','app']) { await panel.locator(`[data-tab=${tab}]`).click(); await panel.locator('.dv-card').first().waitFor(); }
        await panel.locator('[data-tab=display]').click();
        await panel.locator('[data-flag=size]').check();
        await page.locator('.dev-size').waitFor();
        await page.locator('#dev-open').waitFor();
        await panel.locator('[data-tab=app]').click();
        // The panel closes its own window on this click.
        await panel.locator('#dv-off').click({noWaitAfter:true}).catch(error => { if (!/closed/.test(error.message)) throw error; });
        await page.waitForFunction(() => !document.querySelector('.dev-size') && !localStorage.getItem('route-suite:dev:on'));
        console.log('Passed: developer panel opens from five About taps, scrubs the log, applies and removes display aids.');
    } finally { await context.close(); }
};
