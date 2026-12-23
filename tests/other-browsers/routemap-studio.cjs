'use strict';
// RouteMap Studio with the real engine: a finger places points exactly where it touches, draws a symbol that also gets into
// the PDF, and the sheet fits the print view in windows of many sizes. Synthetic data, drawn map tiles.
//   node tests/other-browsers/routemap-studio.cjs <site built with ROUTE_MAP=1 and the engine> [folder for the results]
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { execFileSync } = require('node:child_process'), { chromium } = require('playwright');
const [site, out = fs.mkdtempSync(path.join(os.tmpdir(), 'routemap-studio-'))] = process.argv.slice(2), origin = new URL(site).origin;
const TILE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP88fn/fwAKBQPnm0qAcAAAAABJRU5ErkJggg==', 'base64');
const SCREENS = { phone: { width: 390, height: 844 }, small: { width: 360, height: 640 }, lying: { width: 844, height: 390 } };

async function open(browser, options) {
    const context = await browser.newContext({ acceptDownloads: true, ...options }), errors = [];
    context.setDefaultTimeout(15000);
    await context.route(url => /^https?:$/.test(url.protocol) && url.origin !== origin, route => route.request().resourceType() === 'script' ? route.abort()
        : route.fulfill({ contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: TILE }));
    const page = await context.newPage(), press = name => page.getByRole('button', { name, exact: true }).click();
    page.on('pageerror', e => errors.push(e.message));
    const tab = async name => {
        await page.locator('.map-tabs').getByRole('link', { name, exact: true }).click();
        await page.locator('.map-tabs a[aria-current=page]', { hasText: name }).waitFor();
    };
    const panel = async shown => { await page.locator('.studio').waitFor(); if (await page.locator('.studio-panel').isVisible() !== shown) await press('Panelis'); };
    await page.goto(site + 'routemap/');
    await press('Jauna karte');
    await page.getByRole('dialog').getByLabel('Nosaukums').fill('Studija');
    await press('Izveidot');
    await page.locator('.studio').waitFor();
    return { context, page, errors, press, tab, panel };
}
const narrow = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

async function touch(browser, name) {
    const { context, page, errors, press, tab, panel } = await open(browser, { viewport: SCREENS[name], isMobile: true, hasTouch: true });
    let step = 'points';
    try {
        await panel(false);
        for (let i = 0; i < 5; i++) { await page.locator('.leaflet-control-zoom-in').tap(); await page.waitForTimeout(350); }
        await page.getByRole('button', { name: 'Likt punktus', exact: true }).tap();
        const canvas = page.locator('.map-canvas'), box = await canvas.boundingBox(), wanted = [];
        // Places with nothing over the map, spread over it.
        const free = () => canvas.evaluate((node, area) => {
            const list = [];
            for (let v = .1; v < .95; v += .05) for (let u = .1; u < .95; u += .05) { const x = Math.round(area.x + area.width * u), y = Math.round(area.y + area.height * v); if ([[0, 0], [22, 0], [-22, 0], [0, 22], [0, -22]].every(([a, b]) => { const hit = document.elementFromPoint(x + a, y + b); return node.contains(hit) && !hit.closest('.leaflet-control,button,a'); })) list.push([x, y]); }
            return list;
        }, box);
        for (const k of [0, .35, .65, .999]) {
            const list = (await free()).filter(p => wanted.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > 40)); assert.ok(list.length, 'no room to touch the map');
            const place = list[Math.floor(k * list.length)];
            await page.touchscreen.tap(...place); wanted.push(place);
            await page.locator('.studio-hint', { hasText: 'Pievienoti: ' + wanted.length }).waitFor();
            await page.waitForTimeout(80);   // quick touches must not zoom the map while points are placed (engine 0.17.2)
        }
        await page.waitForTimeout(400);
        // Where the engine drew the points: the middle of each marker against the touched place, however the map moved since.
        const seen = await canvas.evaluate(node => [...node.querySelectorAll('.leaflet-marker-icon')].map(m => ({ text: m.textContent.trim(), html: m.outerHTML.slice(0, 120), ...(({ left, top, width, height }) => ({ x: left + width / 2, y: top + height / 2 }))((m.querySelector('svg') || m).getBoundingClientRect()) })));
        const now = await canvas.boundingBox(); assert.deepEqual([now.x, now.y, now.width, now.height], [box.x, box.y, box.width, box.height], 'the map moved while points were placed');
        const off = wanted.map(([x, y]) => Math.min(...seen.map(m => Math.hypot(m.x - x, m.y - y))));
        assert.ok(off.every(d => d < 3), 'points are not where the finger was: ' + JSON.stringify({ off, wanted, seen }));
        await page.getByRole('button', { name: 'Pabeigt', exact: true }).tap();
        await page.screenshot({ path: path.join(out, name + '-points.png') });
        step = 'layers and grid';
        for (const button of [/^Slāņi/, /^Režģis/]) {
            await page.getByRole('button', { name: button }).first().tap();
            const pop = await page.locator('.studio-pop').boundingBox();
            assert.ok(pop.x >= 0 && pop.x + pop.width <= SCREENS[name].width && pop.y >= 0 && pop.y + pop.height <= SCREENS[name].height, 'the window is outside the screen ' + JSON.stringify(pop));
            await page.locator('.studio-pop').getByRole('button', { name: 'Aizvērt' }).tap();
        }
        step = 'symbol';
        await tab('Noformējums'); await panel(true);
        await page.getByLabel('Ko noformēt').selectOption('all');
        await page.getByRole('button', { name: 'Zīmēt jaunu simbolu' }).tap();
        await press('Notīrīt');
        const paper = page.locator('.look-canvas'); await paper.scrollIntoViewIfNeeded();
        const cdp = await context.newCDPSession(page);
        const draw = async dots => {
            const b = await paper.boundingBox(), at = ([u, v]) => ({ x: b.x + b.width * u, y: b.y + b.height * v });
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at(dots[0])] });
            for (let i = 1; i < dots.length; i++) for (let k = 1; k <= 6; k++) { const [a, c] = [dots[i - 1], dots[i]]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at([a[0] + (c[0] - a[0]) * k / 6, a[1] + (c[1] - a[1]) * k / 6])] }); }
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        };
        await draw([[.15, .15], [.85, .85]]); await draw([[.85, .15], [.15, .85]]); await draw([[.15, .15], [.85, .15]]);
        const inked = await paper.evaluate(c => { const x = c.getContext('2d'), red = (u, v) => { const [r, g, b] = x.getImageData(c.width * u, c.height * v, 1, 1).data; return r > 180 && g < 120 && b < 120; }; return [red(.3, .3), red(.7, .3), red(.5, .15), red(.3, .7), red(.5, .85), red(.12, .5)]; });
        assert.deepEqual(inked, [true, true, true, true, false, false], 'the drawing is not where the finger was');
        await page.screenshot({ path: path.join(out, name + '-symbol.png') });
        await press('Saglabāt simbolu');
        await page.getByRole('dialog').waitFor({ state: 'detached' });
        assert.equal(await page.getByRole('button', { name: 'Mans simbols' }).getAttribute('aria-pressed'), 'true');
        step = 'colour and size';
        await page.locator('.look-color summary').first().click(); await page.locator('.look-swatch[aria-label="#00b050"]').first().click();
        await page.getByLabel('Simbola izmērs').fill('12');
        await page.locator('.map-status', { hasText: 'Saglabāts' }).waitFor();
        await page.screenshot({ path: path.join(out, name + '-style.png') });
        assert.ok(await narrow(page), 'the page is wider than the screen');
        step = 'print';
        await tab('Druka'); await press('Jauna vadītāja karte');
        for (const s of await page.locator('.map-section:not([open]) > summary').all().then(all => all.reverse())) await s.click();
        await page.getByLabel('Līnija: Maršruts').uncheck(); await page.getByLabel('Punktu nosaukumi').uncheck();
        await page.locator('.map-field').filter({ has: page.getByText('Režģis', { exact: true }) }).locator('select').selectOption('none');
        await page.locator('.map-field').filter({ has: page.getByText('Mērogs', { exact: true }) }).locator('select').selectOption('fit');
        await page.locator('.map-sheet svg').first().waitFor();
        const [file] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.getByRole('button', { name: 'Izveidot PDF' }).click()]), pdf = path.join(out, name + '.pdf');
        await file.saveAs(pdf);
        // Four green symbols of the chosen size: 12 mm across 36 units, the drawing takes 70 % of it plus the line.
        const ppm = execFileSync('pdftoppm', ['-r', 100, '-singlefile', pdf], { maxBuffer: 2 ** 28 }), head = /^P6\s+(\d+)\s+(\d+)\s+255\s/.exec(ppm.subarray(0, 40).toString('latin1')), [w, h] = [+head[1], +head[2]], start = head[0].length, green = new Uint8Array(w * h), sizes = [];
        for (let i = 0; i < w * h; i++) { const [r, g, b] = ppm.subarray(start + i * 3, start + i * 3 + 3); if (g - r > 60 && g - b > 30) green[i] = 1; }
        for (let i = 0; i < w * h; i++) if (green[i]) {
            const stack = [i]; let [x0, x1, y0, y1] = [w, 0, h, 0]; green[i] = 0;
            while (stack.length) { const p = stack.pop(), x = p % w, y = (p - x) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = p + dx + dy * w; if (green[q]) { green[q] = 0; stack.push(q); } } }
            if (x1 - x0 > 5) sizes.push([(x1 - x0 + 1) * .254, (y1 - y0 + 1) * .254]);
        }
        assert.equal(sizes.length, 4, 'symbols on the sheet: ' + JSON.stringify(sizes));
        assert.ok(Math.max(...sizes.flat()) - Math.min(...sizes.flat()) < 1, 'symbols differ ' + JSON.stringify(sizes));
        await page.screenshot({ path: path.join(out, name + '-print.png') });
        assert.ok(await narrow(page), 'the page is wider than the screen');
        assert.deepEqual(errors, []);
        console.log(`${name}: OK (points ${Math.max(...off).toFixed(1)} px from the finger, symbols ${sizes[0].map(v => v.toFixed(1)).join(' x ')} mm)`);
    } catch (error) {
        await page.screenshot({ path: path.join(out, name + '-failed.png') }).catch(() => {});
        console.error(`${name}: FAILED at ${step}`, error.message, errors); process.exitCode = 1;
    } finally { await context.close(); }
}

async function windows(browser) {
    const { context, page, errors, press, tab } = await open(browser, { viewport: { width: 1280, height: 900 } });
    let step = 'start';
    try {
        await press('Likt punktus');
        const b = await page.locator('.map-canvas').boundingBox();
        for (const [u, v] of [[.35, .5], [.5, .6]]) { await page.mouse.click(b.x + b.width * u, b.y + b.height * v); await page.waitForTimeout(350); }
        await tab('Druka'); await press('Jauna vadītāja karte');
        await page.locator('.map-field').filter({ has: page.getByText('Mērogs', { exact: true }) }).locator('select').selectOption('fit');
        const sheet = page.locator('.map-sheet'), choice = page.locator('.map-field').filter({ has: page.getByText('Lapa', { exact: true }) }).locator('select'), bad = [];
        for (const [paper, ratio] of [['A4 portrait', 210 / 297], ['A3 landscape', 420 / 297]]) {
            await choice.selectOption(paper);
            for (const [width, height] of [[1920, 1080], [1366, 657], [1280, 720], [1100, 700], [1024, 768], [1366, 600], [1280, 600], [901, 600], [901, 560], [901, 559], [900, 700], [768, 1024], [390, 844]]) {
                step = `${paper} ${width} x ${height}`;
                await page.setViewportSize({ width, height }); await sheet.locator('svg').first().waitFor(); await page.waitForTimeout(200);
                const s = await sheet.evaluate(n => { const a = n.getBoundingClientRect(), c = n.firstElementChild.getBoundingClientRect(); return { frame: [a.width, a.height].map(Math.round), sheet: [c.width, c.height].map(Math.round), inside: c.left >= a.left - 1 && c.right <= a.right + 1 && c.top >= a.top - 1 && c.bottom <= a.bottom + 1 }; });
                const wide = !await narrow(page), shape = Math.abs(s.sheet[0] / s.sheet[1] - ratio) > .03;
                if (!s.inside || wide || shape || Math.max(...s.sheet) < 240) bad.push(step + ' ' + JSON.stringify({ ...s, wide, shape }));
                await page.screenshot({ path: path.join(out, `window-${paper.replace(' ', '-')}-${width}x${height}.png`) });
            }
        }
        assert.deepEqual(bad, []); assert.deepEqual(errors, []);
        console.log('windows: OK');
    } catch (error) { await page.screenshot({ path: path.join(out, 'windows-failed.png') }).catch(() => {}); console.error('windows: FAILED at ' + step, error.message, errors); process.exitCode = 1; } finally { await context.close(); }
}
(async () => {
    const browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: ['--no-sandbox'] });
    try { for (const name of Object.keys(SCREENS)) await touch(browser, name); await windows(browser); console.log('results: ' + out); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
