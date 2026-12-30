'use strict';
// Instrumentu izmēri uz ekrāna pret karti: RouteTools un RouteDemo tāfele dažādos mērogos, tālummaiņās, režģos un ekrānos.
// Gaidāmo garumu rēķina šeit no kartes attēla vai Merkatora formulas, nevis ar dzinēju. Vajag ROUTE_MAP_ENGINE un ROUTE_DEMO_PACK.
// `MATRIX_LOG=1` izdrukā tabulu. To pašu palaiž pirms un pēc dzinēja maiņas (docs/ROUTETOOLS-ROUTEDEMO-AUDIT.md).
const assert = require('node:assert/strict');
const { withSite } = require('./route-tools.cjs');
const LIMIT = 0.006; // 0,6 %: 1 km noteicējam tas ir 6 m
const SCREENS = {
    'telefons 360×740': { viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true },
    'telefons guļus 844×390': { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true },
    'planšete 820×1180': { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, hasTouch: true },
    'dators 1366×768': { viewport: { width: 1366, height: 768 } },
    'projektors 1920×1080': { viewport: { width: 1920, height: 1080 } },
    'tāfele 3840×2160': { viewport: { width: 3840, height: 2160 }, hasTouch: true }
};
const rows = [], note = (...row) => rows.push(row);
// Zīmējuma punkti (dzinēja ARTWORK): nulle un 1 km pa labi, lineālam 10 cm.
const SPOTS = { coordinateScale: [[189, 896], [189 + 739.5, 896]], ruler: [[50, 0], [1050, 0]] };

// Attālums ekrānā starp diviem zīmējuma punktiem: instrumentā uz brīdi ieliek divas bezizmēra zīmes.
const span = (scope, id, spots) => scope.locator('.vci-' + id + ' .vci-body').evaluate((body, [from, to]) => {
    const at = [from, to].map(([x, y]) => { const mark = document.createElement('i'); mark.style.cssText = `position:absolute;width:0;height:0;left:${x}px;top:${y}px`; body.append(mark); const { x: left, y: top } = mark.getBoundingClientRect(); mark.remove(); return [left, top]; });
    return Math.hypot(at[1][0] - at[0][0], at[1][1] - at[0][1]);
}, spots);
const compassKm = scope => scope.locator('.vci-compass-base, #compassBase').first().evaluate(image => image.getBoundingClientRect().width / 853 * 298.5);
const settle = page => page.evaluate(async () => { const frame = document.getElementById('rdemo-board')?.contentDocument || document, where = () => JSON.stringify([...frame.querySelectorAll('.leaflet-vcePicture-pane>*,#local-map-layer img,.vci-body,#compassBase')].map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width].map(Math.round); })); for (let last = '', still = 0; still < 6;) { const now = where(); still = now === last ? still + 1 : 0; last = now; await new Promise(done => setTimeout(done, 40)); } });
function judge(where, what, got, want) {
    const off = got / want - 1; note(where, what, want.toFixed(1), got.toFixed(1), (off * 100).toFixed(2) + ' %');
    assert.ok(Math.abs(off) <= LIMIT, `${where}: ${what} ir ${got.toFixed(1)} px, vajag ${want.toFixed(1)} px`);
}

async function tools({ open }) {
    for (const [screen, options] of Object.entries(SCREENS)) {
        const { page, context } = await open('routetools/', options); await page.locator('[data-tool=compass]').waitFor();
        await page.evaluate(() => { document.getElementById('rtool-side').hidden = true; });
        const canvas = page.locator('#rtool-canvas'), pxPerM = () => page.evaluate(() => document.querySelector('.leaflet-vcePicture-pane').firstElementChild.getBoundingClientRect().width / 5000);
        for (const id of ['compass', 'coordinateScale', 'ruler', 'protractor']) {
            await page.click(`[data-tool=${id}]`); await settle(page);
            // Atvērtu instrumentu var satvert: vismaz puse no tā ir kartes laukumā.
            const seen = await canvas.evaluate((area, id) => { const a = area.getBoundingClientRect(), b = area.querySelector('.vci-' + id + ' .vci-body').getBoundingClientRect(); return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) / (b.width * b.height); }, id);
            note(screen, id + ' kartē', '', '', Math.round(seen * 100) + ' %'); assert.ok(seen > .3, `${screen}: ${id} kartē redzams ${Math.round(seen * 100)} %`);
            await page.click(`[data-tool=${id}]`);
        }
        await page.click('[data-tool=coordinateScale]'); await page.click('[data-tool=ruler]'); await page.click('[data-tool=compass]'); await page.click('[data-fit=compass]');
        for (const zoom of [0, 1, 2]) {
            if (zoom) { await page.locator('.leaflet-control-zoom-in').click(); await page.waitForTimeout(350); }
            await settle(page); const k = await pxPerM(), where = `RouteTools, ${screen}, tuvinājums +${zoom}`;
            judge(where, 'noteicējs 1 km', await span(page, 'coordinateScale', SPOTS.coordinateScale), 1000 * k);
            judge(where, 'kompass pēc kartes', await compassKm(page), 1000 * k);
            for (const scale of screen === 'dators 1366×768' && !zoom ? await page.locator('#rtool-scale option').evaluateAll(list => list.map(x => +x.value)) : [5000, 10000, 25000, 50000, 100000]) { await page.selectOption('#rtool-scale', String(scale)); await settle(page); judge(where, `lineāls 1:${scale}, 10 cm`, await span(page, 'ruler', SPOTS.ruler), scale / 10 * k); }
            await page.selectOption('#rtool-scale', '25000');
        }
        // Katrs dzinēja noteicējs dažādos mērogos: mala aptver diapazonu × kartes mērogs ÷ noteicēja mērogs. «Pēc kartes» ir 1 km, pārskata kartēs 10 km.
        if (screen === 'dators 1366×768') {
            const readers = await page.evaluate(() => mapEngine.scales.listReaders().map(({ id, scale, rangeM }) => ({ id, scale, rangeM })));
            await page.click('#rtool-whole'); await settle(page); const k = await pxPerM();
            for (const scale of [10000, 25000, 40000, 250000]) {
                await page.selectOption('#rtool-scale', String(scale)); await settle(page);
                judge('RouteTools, noteicējs pēc kartes', `1:${scale}`, await span(page, 'coordinateScale', SPOTS.coordinateScale), (scale < 200000 ? 1000 : 10000) * k);
                for (const { id, scale: own, rangeM } of readers) { await page.selectOption('#rtool-reader', id); await settle(page); judge('RouteTools, noteicējs 1:' + own, `kartē 1:${scale}`, await span(page, 'coordinateScale', SPOTS.coordinateScale), rangeM * scale / own * k); }
                await page.selectOption('#rtool-reader', '');
            }
            await page.selectOption('#rtool-scale', '25000');
        }
        // Simulētie režģi: uzdevuma 1 km dabā ir realScale / scale kilometri.
        for (const [real, task] of [[5000, 25000], [10000, 50000], [2000, 10000]]) {
            if (!await page.locator(`#rtool-grid option[value=sim-${real}-${task}]`).count()) { note(screen, `simulēts ${real}→${task}`, '', '', 'nav izvēlnē'); continue; }
            await page.selectOption('#rtool-grid', `sim-${real}-${task}`); await page.locator('.vce-simulated').waitFor(); await settle(page);
            const k = await pxPerM() * real / task, where = `RouteTools, ${screen}, simulēts 1:${task} kartē 1:${real}`;
            judge(where, 'noteicējs 1 km', await span(page, 'coordinateScale', SPOTS.coordinateScale), 1000 * k); judge(where, 'lineāls 10 cm', await span(page, 'ruler', SPOTS.ruler), task / 10 * k);
        }
        await context.close();
    }
    // Tiešsaistes karte: metrus uz pikseli nosaka platums un tālummaiņa.
    const { page, context } = await open('routetools/'); await page.selectOption('#rtool-surface', 'online'); await page.locator('#rtool-layer').waitFor();
    await page.click('[data-tool=coordinateScale]'); await page.click('[data-tool=ruler]');
    for (let i = 0; i < 9; i++) {
        await page.waitForTimeout(400); await settle(page);
        const view = await page.evaluate(() => JSON.parse(localStorage.getItem('route-suite:v1:tools:ui')).views.online), k = view && 2 ** view.zoom / (156543.03392 * Math.cos(view.center.lat * Math.PI / 180));
        if (view && 1000 * k > 30) judge(`RouteTools, tiešsaiste, z${view.zoom}`, 'noteicējs 1 km', await span(page, 'coordinateScale', SPOTS.coordinateScale), 1000 * k);
        await page.locator('.leaflet-control-zoom-in').click();
    }
    await context.close();
}

async function board({ open }) {
    for (const [screen, options] of Object.entries(SCREENS)) {
        const { page, context } = await open('routedemo/', options); await page.waitForSelector('main[data-ready]'); const inside = page.frameLocator('#rdemo-board');
        const call = work => page.evaluate(work), pxPerM = () => inside.locator('#local-map-layer img').evaluate(image => image.getBoundingClientRect().width / 5000);
        for (const size of options.isMobile ? [null] : [1, 2]) {
            if (size) { await page.evaluate(value => document.getElementById('rdemo-board').contentWindow.routeBoard.setUiScale(value), size); await page.waitForTimeout(200); }
            for (const [tool, fit, id] of [['compass', '#fitCompass', 'compass'], ['protractor', '#fitProtractor', 'coordinateScale'], ['ruler', '#fitRuler', 'ruler']]) {
                await page.evaluate(name => document.getElementById('rdemo-board').contentWindow.selectDockTool(name), tool);
                await inside.locator(fit).evaluate(button => button.click()); await page.waitForTimeout(150);
                const keep = inside.locator('#instrument-fit-menu [data-fit=keep]'); if (await keep.isVisible()) await keep.click();
                await settle(page); const k = await pxPerM(), where = `RouteDemo, ${screen}${size ? ', pogas ' + size * 100 + ' %' : ''}`;
                if (id === 'compass') judge(where, 'kompass pēc kartes', await compassKm(inside), 1000 * k);
                else judge(where, id === 'ruler' ? 'lineāls 10 cm' : 'noteicējs 1 km', await span(inside, id, SPOTS[id]), (id === 'ruler' ? 2500 : 1000) * k);
            }
        }
        await context.close();
    }
}
if (require.main === module) (async () => {
    const only = process.env.MATRIX_ONLY; let failed = null;
    try { if (only !== 'board') await withSite(tools); if (only !== 'tools') await withSite(board); } catch (error) { failed = error; }
    if (process.env.MATRIX_LOG || failed) console.log(rows.map(row => row.join(' | ')).join('\n'));
    if (failed) throw failed;
    console.log('Instrumentu matrica: ' + rows.length + ' mērījumu kārtībā');
})().catch(error => { console.error(error); process.exit(1); });
