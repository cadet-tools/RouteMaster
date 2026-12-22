'use strict';
// RouteMap saskarne pārlūkā: node tests/routemap-ui.cjs [ekrānuzņēmumu mape]. Tikai izdomāti dati, bez tīkla.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..'), shots = process.argv[2];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(fs.readFileSync(file));
});
(async () => {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const base = 'http://127.0.0.1:' + server.address().port + '/apps/map/index.html';
    const browser = await chromium.launch();
    try {
        for (const [name, options] of [['dators', { viewport: { width: 1200, height: 850 }, colorScheme: 'light' }], ['telefons', { viewport: { width: 390, height: 844 }, colorScheme: 'dark' }]]) {
            const context = await browser.newContext(options), page = await context.newPage(), errors = [];
            page.on('pageerror', e => errors.push(e.message));
            page.on('console', m => m.type() === 'error' && errors.push(m.text()));
            const look = async step => {
                assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' ' + step + ': horizontāla pārplūde');
                if (shots) await page.screenshot({ path: path.join(shots, name + '-' + step + '.png'), fullPage: true });
            };
            const press = text => page.getByRole('button', { name: text, exact: true }).click();
            const tab = text => page.locator('.map-tabs').getByRole('link', { name: text, exact: true }).click();
            const said = text => page.locator('.map-status', { hasText: text }).waitFor();
            await page.goto(base);
            await look('biblioteka');

            // Saglabāšana un pārlāde.
            await page.getByRole('link', { name: 'Meža aplis, 6 posmi' }).click();
            const legend = page.getByLabel('Leģenda').nth(1);
            await legend.fill('Jauna leģenda');
            await legend.press('Tab');
            await said('Saglabāts.');
            await page.reload();
            assert.equal(await page.getByLabel('Leģenda').nth(1).inputValue(), 'Jauna leģenda');
            const label = page.getByLabel('Nosaukums', { exact: true }).nth(1);
            await label.fill('A,B');
            await label.press('Tab');
            await said('nelieto komatu');
            assert.equal(await label.getAttribute('aria-invalid'), 'true');
            await label.fill('<b>1</b>');
            await label.press('Tab');
            await said('Saglabāts.');
            await look('punkti');

            // Publicēšana, izmaiņa un atgriešanās pie versijas.
            await tab('Versijas');
            await press('Publicēt 1. versiju');
            await page.getByText('Karte sakrīt ar jaunāko versiju.').waitFor();
            assert.ok(await page.getByRole('button', { name: 'Publicēt 2. versiju' }).isDisabled());
            await tab('Maršruts');
            await page.locator('.map-order').waitFor();
            assert.equal(await page.locator('.map-order b b').count(), 0, 'nosaukums ir teksts, nevis HTML');
            await page.getByRole('button', { name: 'KP2: agrāk' }).click();
            await said('Saglabāts.');
            assert.deepEqual((await page.locator('.map-order b').allTextContents()).slice(0, 3), ['S', 'KP2', '<b>1</b>']);
            await look('marsruts');
            await tab('Versijas');
            await page.getByText('Karte ir mainīta pēc publicēšanas.').waitFor();
            await look('versijas');
            await press('Izveidot karti no šīs versijas');
            await press('Izveidot');
            await page.getByText('Redakcija 1', { exact: true }).waitFor();
            await tab('Maršruts');
            await page.locator('.map-order').waitFor();
            assert.deepEqual((await page.locator('.map-order b').allTextContents()).slice(0, 3), ['S', '<b>1</b>', 'KP2']);

            // Nodošana prasa apstiprinājumu un pārrēķina noapaļošanu.
            await tab('Nodot RouteCards');
            await page.getByLabel('Koordinātu cipari').waitFor();
            const first = page.locator('tbody tr').first();
            assert.match(await first.innerText(), /06531307\s+07011317\s+79°\s+490 m/);
            await page.getByLabel('Koordinātu cipari').selectOption('12');
            assert.match(await first.innerText(), /506531313079/);
            await page.getByLabel('Koordinātu cipari').selectOption('8');
            const send = page.getByRole('button', { name: 'Izveidot kartīti RouteCards' });
            assert.ok(await send.isDisabled());
            await page.getByLabel('Esmu pārbaudījis aprēķinātās atbildes').check();
            await look('nodosana');
            await send.click();
            await said('posmi: 6');

            // Jauna karte, arhīvs, dzēšana.
            await page.getByRole('link', { name: '‹ Visas kartes' }).click();
            await press('Jauna karte');
            await page.getByRole('dialog').getByRole('textbox').fill('Tukša');
            await press('Izveidot');
            await page.getByText('Kartē nav punktu').waitFor();
            await tab('Nodot RouteCards');
            await page.getByText('Vispirms izveido maršrutu.').waitFor();
            await page.getByRole('link', { name: '‹ Visas kartes' }).click();
            const row = page.locator('.map-list li', { hasText: 'Tukša' });
            await row.getByRole('button', { name: 'Arhivēt' }).click();
            await page.getByRole('button', { name: 'Arhīvs (1)' }).click();
            await row.getByRole('button', { name: 'Dzēst' }).click();
            await look('dzesana');
            await page.getByRole('dialog').getByRole('button', { name: 'Dzēst' }).click();
            await page.getByText('Arhīvs ir tukšs').waitFor();
            await page.getByRole('button', { name: 'Mainīt valodu' }).click();
            await page.getByText('The archive is empty').waitFor();

            // Priekšskatījums neraksta vadītāja glabātuvē.
            assert.equal(await page.evaluate(() => Object.keys(localStorage).length), 0);
            assert.deepEqual(errors, []);
            await context.close();
        }
        console.log('routemap-ui: OK (dators gaišs, telefons tumšs)');
    } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
