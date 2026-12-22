'use strict';
// RouteWrite without a digital map must be exactly the RouteWrite of the build without map code: the same page, layout,
// pixels, saved work and requests at every step, on a computer and on a phone.
// node tests/write-map-none.cjs <default build> <ROUTE_MAP=1 build>
const assert = require('node:assert/strict');
const { BASE, serve, ready, publishTask, finishTutorial, fillPerson, launch } = require('./write-map-lib.cjs');

const DEVICES = {
    computer: { viewport: { width: 1280, height: 900 } },
    phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
};
// Taken until two in a row are the same, so a focus effect that is just ending is not compared.
async function stillPicture(page) {
    const take = async () => (await page.screenshot({ animations: 'disabled', caret: 'hide' })).toString('base64');
    let last = await take();
    for (let i = 0; i < 12; i++) {
        await new Promise(done => setTimeout(done, 80));
        const next = await take();
        if (next === last) return next;
        last = next;
    }
    throw Error('the page does not come to rest');
}
// The largest colour difference of any pixel. Rounded corners are drawn up to 2 of 255 apart from run to run in the same build.
async function pictureGap(browser, a, b) {
    if (a === b) return 0;
    const page = await browser.newPage();
    try {
        return await page.evaluate(async list => {
            const [x, y] = await Promise.all(list.map(async data => {
                const image = new Image(); image.src = 'data:image/png;base64,' + data; await image.decode();
                const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d'); canvas.drawImage(image, 0, 0);
                return canvas.getImageData(0, 0, image.width, image.height).data;
            }));
            if (x.length !== y.length) return 255;
            let gap = 0;
            for (let i = 0; i < x.length; i++) gap = Math.max(gap, Math.abs(x[i] - y[i]));
            return gap;
        }, [a, b]);
    } finally { await page.close(); }
}
async function walk(browser, dir, device, link) {
    const { context, requests } = await serve(browser, dir, { reducedMotion: 'reduce', ...device }); // a pulsing mark has no fixed size
    try {
        const page = await context.newPage(), errors = [], steps = {};
        page.on('pageerror', e => errors.push(e.message));
        // The same time and the same random identifiers in both runs.
        await page.clock.install({ time: new Date('2026-12-22T10:00:00Z') });
        await page.addInitScript(() => {
            let seed = 7; const next = () => (seed = (seed * 48271) % 2147483647);
            Math.random = () => next() / 2147483647;
            crypto.getRandomValues = list => { for (let i = 0; i < list.length; i++) list[i] = next(); return list; };
        });
        const record = async step => {
            await page.evaluate(async () => { document.activeElement?.blur?.(); await document.fonts.ready; scrollTo({ top: 0, behavior: 'instant' }); });
            await page.clock.runFor(1500); // short field effects end; the clock stands still otherwise
            assert.ok(await page.locator('#main').isVisible(), step + ': the page is shown');
            steps[step] = {
                ...await page.evaluate(() => ({
                    state: [typeof subview === 'string' && subview, document.body.className, document.documentElement.className],
                    // The page shell plus everything the participant sees; only the added script and style tags are left out.
                    shell: [...document.body.children].filter(e => e.tagName !== 'SCRIPT').map(e => e.id || e.className || e.tagName),
                    html: ['top', 'main', 'foot'].map(id => document.getElementById(id).outerHTML),
                    layout: [...document.querySelectorAll('#layout, #main *, .foot')].map(e => { const r = e.getBoundingClientRect(); return [e.tagName, r.x, r.y, r.width, r.height].join(' '); }),
                    saved: Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith('routemaster:routewrite'))
                        .map(([key, value]) => [key, value.replace(/\b1\d{12}\b/g, 'time')])),
                    session: Object.keys(sessionStorage).sort()
                })),
                picture: await stillPicture(page)
            };
        };
        await page.goto(BASE + 'routewrite/' + link.slice(link.indexOf('#'))); await ready(page);
        await page.clock.pauseAt(new Date('2026-12-22T10:05:00Z'));
        await record('tutorial');
        await finishTutorial(page); await record('own data');
        await fillPerson(page); await record('card');
        const field = page.locator(device.isMobile ? '#c-pt-1' : '#c-from-1');
        if (await field.isVisible()) await field.fill('02318901');
        await record('first answer');
        await page.evaluate(() => { fillMode = 'legs'; saveDraft(); render(); }); await record('by legs');
        await page.evaluate(() => { fillMode = 'card'; subview = 'preview'; render(); }); await record('review');
        await page.evaluate(() => violation('Testa apturēšana')); await page.waitForFunction(() => !!incidentLink); await record('stopped');
        assert.deepEqual(errors, []);
        return { steps, requests: requests.map(url => url.replace(/\?.*$/, '')) };
    } finally { await context.close(); }
}

(async () => {
    const [plain, withMap] = process.argv.slice(2);
    if (!plain || !withMap) throw Error('node tests/write-map-none.cjs <default build> <map build>');
    const browser = await launch();
    try {
        const { link } = await publishTask(browser, plain);
        for (const [name, device] of Object.entries(DEVICES)) {
            const before = await walk(browser, plain, device, link), after = await walk(browser, withMap, device, link);
            assert.equal(Object.keys(before.steps).length, 7);
            for (const [step, expected] of Object.entries(before.steps)) for (const key of Object.keys(expected)) {
                // An incident is encrypted with a fresh key each time, so only its text may differ.
                if (step === 'stopped' && ['saved', 'picture', 'html'].includes(key)) continue;
                if (key === 'picture') { const gap = await pictureGap(browser, after.steps[step].picture, expected.picture); assert.ok(gap <= 3, name + ' · ' + step + ': the picture differs by ' + gap); continue; }
                assert.deepEqual(after.steps[step][key], expected[key], name + ' · ' + step + ' · ' + key);
            }
            assert.ok(!after.requests.some(url => url.includes('map-engine')), 'the engine is not downloaded without a map');
            const added = after.requests.filter(url => !before.requests.includes(url)).map(url => url.split('/').pop()).sort();
            assert.ok(added.every(file => /map/.test(file)), 'unexpected requests: ' + added);
        }
        console.log('write-map-none: OK');
    } finally { await browser.close(); }
})().catch(error => { console.error(error.message.slice(0, 3000)); process.exit(1); });
