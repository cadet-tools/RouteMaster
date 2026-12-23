'use strict';
// RouteMap with the real engine: a map from a picture, a map from a PDF and an online map, on a computer and a phone.
// Points and calibration (by touch on the phone), reload, print PDF and the map file. Synthetic data, drawn map tiles.
//   node tests/other-browsers/routemap-real.cjs <site built with ROUTE_MAP=1 and the engine> [folder for the results]
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { chromium } = require('playwright');
const [site, out = fs.mkdtempSync(path.join(os.tmpdir(), 'routemap-real-'))] = process.argv.slice(2);
const DEVICES = { desktop: { viewport: { width: 1280, height: 900 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } };

// A 300 x 200 mm page with a red and a blue line, written by hand so that no printer is needed.
const draw = '1 0 0 RG 4 w 100 0 m 100 567 l S 0 0 1 RG 0 200 m 850 200 l S';
const PDF = Buffer.from(`%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 850 567]/Contents 4 0 R>>endobj
4 0 obj<</Length ${draw.length}>>stream
${draw}
endstream endobj
trailer<</Root 1 0 R/Size 5>>
%%EOF`);
const picture = (page, width, height) => page.evaluate(([w, h]) => {
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = w; c.height = h; x.fillStyle = '#e9efdc'; x.fillRect(0, 0, w, h); x.strokeRect(2, 2, w - 4, h - 4);
    x.beginPath(); x.moveTo(0, h * .7); x.lineTo(w, h * .4); x.stroke();
    return c.toDataURL('image/png').split(',')[1];
}, [width, height]).then(data => Buffer.from(data, 'base64'));

async function check(browser, device, kind, files) {
    const context = await browser.newContext({ ...DEVICES[device], acceptDownloads: true }), errors = [], origin = new URL(site).origin;
    context.setDefaultTimeout(20000);
    let step = 'open';
    try {
        await context.route(url => /^https?:$/.test(url.protocol) && url.origin !== origin, route => route.request().resourceType() === 'script' ? route.abort()
            : route.fulfill({ contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: files.tile }));
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        const press = name => page.getByRole('button', { name, exact: true }).click();
        const tab = async name => {
            await page.locator('.map-tabs').getByRole('link', { name, exact: true }).click();
            await page.locator('.map-tabs a[aria-current=page]', { hasText: name }).waitFor();
        };
        // On a phone the panel is a sheet over the map, so it is opened only to read or write in it.
        const panel = async open => { await page.locator('.studio').waitFor(); if (await page.locator('.studio-panel').isVisible() !== open) await press('Panelis'); };
        const at = async (x, y) => {
            const b = await page.locator('.map-canvas').boundingBox(), where = [b.x + b.width * x, b.y + b.height * y];
            if (device === 'phone') await page.touchscreen.tap(...where); else await page.mouse.click(...where);
            await page.waitForTimeout(350);
        };
        const shown = () => page.waitForFunction(() => { const i = document.querySelector('.map-canvas .leaflet-image-layer'); return i?.complete && i.naturalWidth > 100; });
        await page.goto(site + 'routemap/');
        await press('Jauna karte');
        const dialog = page.getByRole('dialog');
        if (kind !== 'online') {
            await dialog.locator('select').selectOption('file');
            await dialog.locator('input[type=file]').setInputFiles({ name: 'karte.' + kind, mimeType: kind === 'pdf' ? 'application/pdf' : 'image/png', buffer: files[kind] });
        }
        await dialog.getByLabel('Nosaukums').fill('Karte ' + kind);
        await press('Izveidot');
        if (kind === 'online') {
            const nearer = page.locator('.leaflet-control-zoom-in');
            for (let i = 0; i < 6; i++) { await nearer.click(); await page.waitForTimeout(350); }
        } else await shown();
        step = 'points';
        await press('Likt punktus');
        await at(.35, .55); await at(.5, .45); await at(.65, .55);
        await press('Pabeigt');
        await panel(true); if (device === 'phone') await press('Visi punkti').catch(() => {});
        await page.getByRole('heading', { name: 'Punkti (3)' }).waitFor();
        if (device === 'phone') await panel(false);
        if (kind !== 'online') {
            step = 'calibration';
            await press('Kalibrēt');
            await at(.3, .42); await at(.62, .6);   // both places are marked one after the other, without scrolling back
            for (const [label, value] of [['1. X', '506000'], ['1. Y', '313000'], ['2. X', '507000'], ['2. Y', '312000']]) await page.getByLabel(label).fill(value);
            await press('Saglabāt kalibrēšanu');
            await page.getByText('Karte ir kalibrēta').waitFor();
        }
        // Firefox 155 can crash when a PDF map is reloaded in the same moment as its calibration is saved.
        await page.waitForTimeout(3000);
        step = 'reload';
        await page.reload();
        if (kind !== 'online') await shown();
        await page.locator('.studio').waitFor(); await panel(true);
        await page.getByRole('heading', { name: 'Punkti (3)' }).waitFor();
        await page.screenshot({ path: path.join(out, `${device}-${kind}.png`) });
        step = 'print';
        await tab('Druka');
        await press('Jauna vadītāja karte');
        const tooBig = page.getByRole('heading', { name: 'Karte neietilpst lapā' }), make = page.getByRole('button', { name: 'Izveidot PDF' });
        await tooBig.or(make).first().waitFor();
        if (await tooBig.isVisible()) await page.locator('.map-actions button').filter({ hasText: /1\s*:/ }).first().click();
        await make.waitFor();
        const [sheet] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), make.click()]), pdf = path.join(out, `${device}-${kind}.pdf`);
        await sheet.saveAs(pdf);
        assert.equal(fs.readFileSync(pdf).subarray(0, 5).toString(), '%PDF-');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page is wider than the screen');
        step = 'map file';
        await page.getByRole('link', { name: '‹ Visas kartes' }).click();
        const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Saglabāt failā' }).first().click()]);
        const saved = JSON.parse(fs.readFileSync(await file.path(), 'utf8'));
        assert.equal(saved.project.points.length, 3);
        assert.equal(!!saved.asset, kind !== 'online');
        assert.deepEqual(errors, []);
        console.log(`${device} ${kind}: OK`);
    } catch (error) {
        await context.pages().at(-1)?.screenshot({ path: path.join(out, `${device}-${kind}-failed.png`) }).catch(() => {});
        console.error(`${device} ${kind}: FAILED at ${step}`, error.message, errors);
        process.exitCode = 1;
    } finally { await context.close(); }
}
(async () => {
    const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: ['--no-sandbox'] });
    try {
        const page = await browser.newPage(), files = { png: await picture(page, 1800, 1200), tile: await picture(page, 256, 256), pdf: PDF };
        await page.close();
        for (const device of Object.keys(DEVICES)) for (const kind of ['png', 'pdf', 'online']) await check(browser, device, kind, files);
        console.log('results: ' + out);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
