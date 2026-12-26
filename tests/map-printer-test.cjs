'use strict';
// Printera testa lapas ar īsto dzinēju (būve kā tests/map-calibrate.cjs): sākumā un drukas daļā, PDF izmēri un spriedums pēc mērījuma.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { run } = require('./map-flow.cjs');
const shots = process.env.MAP_SHOTS;

module.exports = async ({ browser, site }) => {
    for (const [name, options] of [['dators', { viewport: { width: 1366, height: 768 } }], ['telefons', { viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true }]]) {
        const context = await browser.newContext({ ...options, acceptDownloads: true }), page = await context.newPage(), errors = [];
        context.setDefaultTimeout(15000);
        page.on('pageerror', e => errors.push(e.message));
        const press = label => page.getByRole('button', { name: label, exact: true }).click();
        const look = async step => { if (shots) await page.screenshot({ path: path.join(shots, `printeris-${name}-${step}.png`) }); };
        const box = page.locator('.printer-dialog'), verdict = box.locator('.printer-verdict');
        const pages = async () => {
            const [download] = await Promise.all([page.waitForEvent('download'), box.getByRole('button', { name: 'Lejupielādēt testa lapas (PDF)' }).click()]);
            assert.match(download.suggestedFilename(), /^Printera testa lapas.*\.pdf$/);
            const pdf = fs.readFileSync(await download.path());
            // Lapu izmēri ir saspiestos objektos, tāpēc tos izmēra dzinēja PDF bibliotēka lapā.
            assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
            return pdf;
        };
        try {
            // Sākumā, bez nevienas kartes.
            await page.goto(site + 'routemap/');
            await look('sakums');
            await press('Printera testa lapas');
            assert.equal(await box.locator('.printer-sheet svg').count(), 2);
            await look('logs');
            const wide = await pages();
            await box.locator('select').selectOption('A4 portrait');
            assert.equal(await box.locator('.printer-sheet svg').first().getAttribute('viewBox'), '0 0 210 297');
            assert.notDeepEqual(await pages(), wide);
            const fill = async values => { for (const [label, value] of Object.entries(values)) await box.locator('.printer-fields .map-field').filter({ hasText: label + ', jābūt' }).locator('input').fill(value); };
            assert.deepEqual(await box.locator('.printer-fields .map-field').allInnerTexts(), ['H, jābūt 170', 'V, jābūt 100', 'K40 × 2, jābūt 80', 'K20 × 3, jābūt 60', 'D, jābūt 113,1']);
            await box.locator('select').selectOption('A4 landscape');
            await fill({ H: '200,25', V: '99,75' });
            assert.match(await verdict.innerText(), /drukā pareizi/);
            await fill({ 'K20 × 3': '57' });
            assert.match(await verdict.innerText(), /Izmēri vēlreiz: K20 × 3/);
            await fill({ H: '192', V: '96', 'K40 × 2': '76,75', 'K20 × 3': '57,5', D: '108,5' });
            assert.match(await verdict.innerText(), /iestati mērogu 104,2 %/);
            await look('spriedums');
            const seen = await verdict.boundingBox(), frame = await box.boundingBox();
            assert.ok(seen.y >= frame.y && seen.y + seen.height <= frame.y + frame.height, 'the verdict is in view');
            await fill({ H: '200', V: '96', 'K40 × 2': '', 'K20 × 3': '', D: '' });
            assert.match(await verdict.innerText(), /atšķiras dažādi/);
            await fill({ H: '20 cm' });
            assert.match(await verdict.innerText(), /Pārbaudi skaitļus/);
            await box.getByRole('button', { name: 'Aizvērt' }).click();
            await box.waitFor({ state: 'detached' });

            // Drukas daļā: arī nekalibrētai kartei un pirms ir drukas iestatījumi; lapa ir tā pati, kas kartei.
            await press('Jauna karte');
            const dialog = page.getByRole('dialog');
            await dialog.locator('select').first().selectOption('file');
            await dialog.locator('input[type=file]').setInputFiles(path.join(__dirname, '../assets/icon-512.png'));
            await dialog.getByLabel('Nosaukums').fill('Printerim');
            await press('Izveidot');
            await page.locator('.map-canvas img.leaflet-image-layer').waitFor();
            await page.goto(page.url().replace(/(#[^/]*).*$/, '$1/print'));
            await press('Printera testa lapas');
            await box.getByRole('button', { name: 'Aizvērt' }).click();
            await press('Jauna dalībnieka karte');
            await page.locator('.map-sheet svg').first().waitFor();
            await page.evaluate(() => { for (const d of document.querySelectorAll('.map-section')) d.open = true; });
            await page.locator('.map-print-side .map-field').filter({ has: page.getByText('Lapa', { exact: true }) }).locator('select').selectOption('A3 portrait');
            await look('druka');
            await press('Printera testa lapas');
            assert.equal(await box.locator('select').inputValue(), 'A3 portrait');
            assert.deepEqual(errors, []);
        } catch (e) { await look('kluda'); throw e; } finally { await context.close(); }
    }
    console.log('map-printer-test: OK');
};
if (require.main === module) run(module.exports);
