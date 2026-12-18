const assert = require('node:assert/strict');

// Audit probes, not acceptance of current migration/settings gaps.
// Run in isolated synthetic browser profiles; no real user data.
module.exports = async ({browser, site, submission, file}) => {
    const context = await browser.newContext();
    context.setDefaultTimeout(15000);
    try {
        const master = await context.newPage();
        await master.goto(site + '#data');
        await master.locator('#import').setInputFiles(await file.path());
        await master.locator('#status').getByText(/Kopiju neizdevās ielādēt pilnībā|Kopija apvienota/).waitFor().catch(async () => {
            await master.waitForFunction(() => /Kopiju neizdevās ielādēt pilnībā|Kopija apvienota/.test(document.querySelector('#status').textContent));
        });
        console.log('AUDIT legacy-format import: ' + await master.locator('#status').textContent());
        await master.goto(site + '#settings');
        await master.locator('#master-profile input').fill('Audita Vadītājs');
        await master.locator('#master-profile button').click();
        await master.locator('[data-a=setTheme][data-v=dark]').click();
        await master.locator('#language-pref').selectOption('en');
        const cards = await context.newPage();
        await cards.goto(site + 'routecards/');
        await cards.locator('#nav [data-v=prefs]').click();
        const prefs = await cards.evaluate(() => ({
            language: document.documentElement.lang,
            inheritedProfile: document.querySelector('#profName').value === 'Audita Vadītājs',
            theme: document.documentElement.dataset.theme
        }));
        assert.deepEqual(prefs, {language:'en', inheritedProfile:true, theme:'dark'});
        console.log('AUDIT shared preferences: ' + JSON.stringify(prefs));

        // Actual buttons and file input, not direct importSubmission() calls.
        const check = await (await browser.newContext()).newPage();
        await check.goto(site + 'routecheck/');
        await check.locator('#nav [data-v=data]').click();
        await check.locator('#backupFile').setInputFiles(await file.path());
        await check.getByText(/Rezerves kopija ielādēta/).waitFor();
        await check.locator('#nav [data-v=transfer]').click();
        await check.locator('#importText').fill(submission);
        await check.locator('[data-a=import]').click();
        await check.getByText('Iesniegums atšifrēts, saņemts un pārbaudīts.', {exact:true}).waitFor();
        assert.equal(await check.evaluate(() => subs.length === 1 && assess(subs[0]).pct === 100), true);
        console.log('AUDIT review-file and submission via UI: PASS (100%)');
        await check.context().close();
    } finally { await context.close(); }
};

