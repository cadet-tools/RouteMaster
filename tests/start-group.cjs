'use strict';
// The leader's way from a prepared card to a published session, with the buttons on the page: the first start of a card
// leads through the grading approval (docs/CARD-PREPARE.md); a group's time is confirmed in its row before «Sākt».
async function press(page, button) {
    await button.click();
    await page.waitForFunction(() => page !== 'settings' || !!document.querySelector('[data-prep-approve]'));
    const approve = page.locator('[data-prep-approve]');
    if (!await approve.count()) return;
    await approve.click();
    await button.click();
}
// From the card page: «Uz uzdevumu sākšanu», approval, time, «Sākt».
async function fromCard(page) {
    await page.locator('[data-a=showQr]').first().click();
    if (await page.locator('[data-prep-approve]').count()) await page.locator('[data-prep-approve]').click();
    await page.waitForFunction(() => page === 'qr');
    await page.locator('[data-route-time-form] button[type=submit]').first().click();
    await page.locator('[data-route-time-form].ok').first().waitFor();
    await page.locator('[data-a=grpStart]').first().click();
}
module.exports = { press, fromCard };
