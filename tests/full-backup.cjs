const assert = require('node:assert/strict');

module.exports = async (browser,source,site) => {
    await source.goto(site+'#data');
    const password = 'isolated-test-fixture';
    const save = source.locator('#archive');
    await save.locator('[name=password]').fill(password);
    const [download] = await Promise.all([source.waitForEvent('download'),save.locator('button[value=save]').click()]);
    const file = await download.path();
    const context = await browser.newContext();
    context.setDefaultTimeout(10000);
    try {
        const page = await context.newPage();
        await page.goto(site+'#data');
        const restore = async (target,secret) => {
            const form = target.locator('#archive');
            await form.locator('[name=password]').fill(secret);
            await form.locator('[name=archiveFile]').setInputFiles(file);
            await form.locator('button[value=restore]').click();
        };
        await restore(source,password);
        await source.locator('#archive-status').getByText(/jau ir vadītāja dati/).waitFor();
        await restore(page,'wrong-password');
        await page.locator('#archive-status').getByText(/Pārbaudi paroli/).waitFor();
        assert.equal(await page.evaluate(() => routeSuite.read('master')), null);
        await restore(page,password);
        await page.waitForURL(/#overview$/);
        await page.getByRole('heading',{name:'Darba pārskats'}).waitFor();
        await page.locator('#nav a[href="#inbox"]').click();
        await page.locator('#main').getByText(/1 saņemti rezultāti/).waitFor();
        await page.getByRole('link',{name:'Pārbaudīt',exact:true}).click();
        await page.waitForFunction(() => typeof subs !== 'undefined' && subs.length === 1 && !!encPrivate);
        assert.equal(await page.evaluate(() => assess(subs[0]).pct),100);
        assert.equal(await page.evaluate(() => !!signPrivate),false);
        await page.locator('#main').getByRole('link',{name:'Uzdevums un QR'}).click();
        await page.waitForFunction(() => typeof signPrivate !== 'undefined' && !!signPrivate && !!assignmentLink);
        assert.equal(await page.evaluate(() => incidents.length),1);
        console.log('Passed: encrypted backup, wrong password, occupied target, restored Master, Check, Cards, review and QR.');
    } finally { await context.close(); }
};
