'use strict';
// Card columns on real window sizes: browser zoom 67–200 %, phones in both directions, light and dark (docs/CARD-COLUMNS.md).
// node tests/card-columns-look.cjs <build> [folder for screenshots]   Synthetic data only.
const assert = require('node:assert/strict');
const path = require('node:path');
const { BASE, serve, ready, launch } = require('./write-map-lib.cjs');

// Zoom changes the size of the window in CSS pixels: a 1366 × 768 screen at 125 % is 1093 × 614.
const SIZES = [...[67, 80, 90, 100, 110, 125, 150, 175, 200].map(z => ['zoom-' + z, Math.round(1366 / z * 100), Math.round(768 / z * 100)]),
    ['desktop-1920', 1920, 1080], ['desktop-1280', 1280, 900], ['phone-360', 360, 740], ['phone-375', 375, 812], ['phone-390', 390, 844], ['phone-430', 430, 932], ['phone-land', 740, 360], ['tablet', 820, 1180]];
const faults = page => page.evaluate(() => {
    const bad = [], seen = e => e.checkVisibility() && e.getBoundingClientRect().width > 0, box = e => e.getBoundingClientRect();
    const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth) bad.push('the page scrolls sideways');
    for (const chip of document.querySelectorAll('.gtag.col-mode')) {
        if (!seen(chip)) continue;
        const text = chip.querySelector('.gtx'), cell = box(chip.closest('th,.col-status')), b = box(chip);
        if (text.scrollWidth > text.clientWidth + 1) bad.push('cut status ' + chip.dataset.colMode);
        if (b.left < cell.left - 1 || b.right > cell.right + 1) bad.push('status outside its column ' + chip.dataset.colMode);
        const name = chip.closest('th')?.querySelector('.eh-l'); if (name && hit(b, box(name))) bad.push('status over the name ' + chip.dataset.colMode);
    }
    for (const row of [...document.querySelectorAll('table.editor tr'), ...document.querySelectorAll('.col-row')]) {
        const parts = [...row.querySelectorAll('input,.rt,.gtag,.app-menu-trigger,.iconbtn')].filter(seen);
        for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) if (!parts[i].contains(parts[j]) && !parts[j].contains(parts[i]) && hit(box(parts[i]), box(parts[j]))) bad.push('overlap ' + parts[i].outerHTML.slice(0, 70) + ' | ' + parts[j].outerHTML.slice(0, 70));
    }
    for (const cell of document.querySelectorAll('table.editor td.leg')) if (seen(cell) && cell.scrollWidth > cell.clientWidth + 1) bad.push('leg name outside its cell');
    for (const i of document.querySelectorAll('table.editor input[data-k="from"],table.editor input[data-k="to"]')) if (seen(i) && i.scrollWidth > i.clientWidth + 1) bad.push('cut coordinates');
    return [...new Set(bad)];
});

module.exports = async (dir, shots) => {
    const browser = await launch(), found = [];
    try {
        await Promise.all(['light', 'dark'].map(async theme => {
            const { context } = await serve(browser, dir, { viewport: { width: 1366, height: 768 }, colorScheme: theme }), page = await context.newPage();
            page.on('pageerror', e => found.push(theme + ': ' + e.message));
            await page.goto(BASE + 'routecards/'); await ready(page);
            for (const own of [false, true]) {
                await page.evaluate(async ([own, theme]) => {
                    document.documentElement.dataset.theme = theme;
                    if (!own) { await createTask(false, true); title = 'Izskats'; refs = sampleRefs(8).slice(0, 4); }
                    else commitColumns([...columnList(), { id: 'cabc1', label: 'Pārvarētais augstums', type: 'number', unit: 'm', tol: 5 }, { id: 'cabc2', label: 'Ierašanās laiks kontrolpunktā', type: 'time', tol: 5 }, { id: 'cabc3', label: 'Tilta vieta', type: 'coord', tol: 2 }]);
                    showAnswers = true; page = 'editor'; columnPanelOpen = true;
                    for (const [k] of fields) setColumnMode(k, 'off');
                    if (own) setColumnMode('legend', 'given');
                    render();
                }, [own, theme]);
                for (const [name, width, height] of SIZES) {
                    await page.setViewportSize({ width, height });
                    for (const table of width <= 900 ? [false, true] : [true]) {
                        await page.evaluate(t => { editorTable = t; render(); }, table); await page.waitForTimeout(60);
                        const at = [theme, own ? 'own' : 'standard', name, table ? 'table' : 'legs'].join('-');
                        found.push(...(await faults(page)).map(f => at + ': ' + f));
                        if (shots && own === (theme === 'dark') ) { await page.evaluate(() => { columnPanelOpen = false; render(); }); await page.locator('.editor-scroll').screenshot({ path: path.join(shots, 'look-' + at + '.png') }); await page.evaluate(() => { columnPanelOpen = true; render(); }); }
                    }
                }
            }
            await context.close();
        }));
        assert.deepEqual(found, []);
        console.log('card-columns-look: OK, ' + SIZES.length + ' sizes, light and dark');
    } finally { await browser.close(); }
};
if (require.main === module) module.exports(path.resolve(process.argv[2]), process.argv[3]).catch(error => { console.error(error.actual ? error.actual.join('\n') : error); process.exit(1); });
