'use strict';
// RouteWrite with a digital map: the panel beside the unchanged work page (apps/write-map/), computer and phone.
// node tests/write-map-panel.cjs <build with ROUTE_MAP=1 and an engine>   Synthetic data, drawn map tiles.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { BASE, serve, ready, publishTask, finishTutorial, fillPerson, launch } = require('./write-map-lib.cjs');
const participant = require('../apps/map/participant.js');

const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const example = structuredClone(require('../docs/routemap/examples/published-participant.json'));
example.online.layerId = 'topo50';
const online = (extra = {}) => ({ mp: { id: example.id, h: sha256(JSON.stringify(example)), t: ['compass', 'coordinateScale', 'ruler', 'protractor'], c: { zoom: true, pan: true, grid: true, layers: true }, m: example, ...extra } });
const PC = { viewport: { width: 1366, height: 768 } }, PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const SAVED = 'routemaster:routewrite:v1:map-ui:';

async function main(dir) {
    const browser = await launch(), errors = [];
    const start = async (task, options, before) => {
        const { context, requests } = await serve(browser, dir, options), page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(BASE + 'routewrite/' + task.link.slice(task.link.indexOf('#'))); await ready(page);
        if (before) await before(page);
        await finishTutorial(page); await fillPerson(page);
        return { page, context, requests };
    };
    const has = (page, name) => page.evaluate(n => document.body.classList.contains(n), 'rwm-' + name);
    const go = (page, name) => page.locator(`[data-rwm="view:${name}"]:visible`).first().click();
    const mapReady = page => page.waitForFunction(() => document.querySelector('#rwm-canvas *') && !document.querySelector('#rwm-message:not([hidden])') && (mapEngine.version === 'stub' || document.querySelector('#rwm-canvas .leaflet-tile-loaded, #rwm-canvas .leaflet-image-layer')));
    const saved = page => page.evaluate(key => JSON.parse(Object.entries(sessionStorage).find(([k]) => k.startsWith(key))[1]), SAVED);
    const field = (page, row = 0) => page.locator('#main input[data-field-entry^="from:"]:visible, #main input[data-field-entry^="pt:"]:visible').nth(row);
    const work = page => page.evaluate(() => ({ answers, attempt, events, locked: lockedUntil > Date.now(), leaves: leaveCount, violations: violationCount }));
    // The stand-in engine of the CI build draws no real map: moving and zooming are checked with the real engine only.
    const real = page => page.evaluate(() => mapEngine.version !== 'stub');
    const map = page => page.evaluate(() => { const p = (document.querySelector('#rwm-canvas .leaflet-marker-pane') || document.querySelector('#rwm-canvas')).firstElementChild.getBoundingClientRect(); return [Math.round(p.x), Math.round(p.y)]; });

    const computer = async () => {
        const task = await publishTask(browser, dir, { cfg: { limit: 0 }, patch: online() });
        const { page, context } = await start(task, PC, async p => assert.equal(await p.locator('#rwm-pane:visible').count(), 0, 'no map during the tutorial'));
        await mapReady(page);
        assert.ok(await has(page, 'split'));
        // Map on the left, card on the right, nothing overlaps.
        const boxes = () => page.evaluate(() => ['rwm-pane', 'main'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }));
        let [pane, main] = await boxes();
        assert.ok(pane[0] === 0 && pane[1] <= main[0] + 1 && main[1] <= 1366, JSON.stringify([pane, main]));
        // Width by dragging and by keys, within limits.
        const grip = await page.locator('#rwm-divider').boundingBox();
        await page.mouse.move(grip.x + grip.width / 2, 400); await page.mouse.down(); await page.mouse.move(520, 400, { steps: 5 }); await page.mouse.up();
        [pane, main] = await boxes();
        assert.ok(Math.abs(pane[1] - 520) <= 2 && main[0] >= pane[1] - 1, 'dragged to 520: ' + pane[1]);
        await page.locator('#rwm-divider').press('ArrowRight');
        assert.ok((await boxes())[0][1] > pane[1] + 30, 'wider by key');
        for (let i = 0; i < 30; i++) await page.locator('#rwm-divider').press('ArrowRight');
        assert.ok(1366 - (await boxes())[0][1] >= 355, 'the card keeps its smallest width');
        for (let i = 0; i < 12; i++) await page.locator('#rwm-divider').press('ArrowLeft');
        // An answer typed beside the map; the map is enlarged, the card is enlarged, both come back unchanged.
        await field(page).click(); await page.keyboard.type('0653'); await field(page).blur();
        const before = await work(page), html = await page.evaluate(() => document.getElementById('main').innerHTML);
        await go(page, 'map');
        assert.ok(await has(page, 'map') && await page.evaluate(() => document.getElementById('main').inert));
        assert.ok((await boxes())[0][1] >= 1365);
        await go(page, 'split'); await go(page, 'card');
        assert.ok(!await page.locator('#rwm-pane').isVisible());
        await go(page, 'split');
        assert.deepEqual(await work(page), before);
        assert.equal(await page.evaluate(() => document.getElementById('main').innerHTML), html, 'the card is not redrawn');
        // Grid switch, map type, whole map.
        await page.locator('[data-rwm=grid]').click();
        assert.equal((await saved(page)).grid, false);
        const type = await page.evaluate(() => [...document.querySelectorAll('#rwm-layer option')].at(-1).value);
        await page.locator('#rwm-layer').selectOption(type);
        await page.locator('[data-rwm=fit]').click();
        // Everything survives a reload of the tab.
        const ui = await saved(page), quiet = await work(page);
        assert.deepEqual([quiet.locked, quiet.leaves, quiet.violations], [false, 0, 0], 'using the map is not leaving the work');
        await page.reload(); await ready(page); await mapReady(page);
        const again = await saved(page);
        assert.deepEqual([again.view, again.ratio, again.grid, again.layer], [ui.view, ui.ratio, false, type]);
        assert.equal((await work(page)).answers[0].from, before.answers[0].from);
        // The docked calculator keeps its place next to both.
        await page.evaluate(() => { document.body.classList.add('calc-docked'); dispatchEvent(new Event('resize')); });
        [pane, main] = await boxes();
        assert.ok(pane[1] <= main[0] + 1 && main[1] <= 1366 - 370, 'calculator: ' + JSON.stringify([pane, main]));
        await page.evaluate(() => { document.body.classList.remove('calc-docked'); dispatchEvent(new Event('resize')); });
        // Credits never lead away from the work page; the map itself raises no incident.
        await page.evaluate(() => document.querySelectorAll('#rwm-canvas a[href]').forEach(a => a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))));
        assert.ok(page.url().includes('/routewrite/'));
        const end = await work(page);
        assert.deepEqual([end.locked, end.violations], [false, 0]);
        // Coordinates of the points are not written anywhere on the page or in storage.
        const { points, bounds } = { points: example.points, bounds: example.online.bounds };
        const text = await page.evaluate(() => document.documentElement.outerHTML + JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage).filter(([k]) => !k.includes('map-ui'))]));
        const project = participant.toProject(example);
        assert.ok(points.length && bounds);
        for (const p of project.points) assert.ok(!text.includes(String(p.pos.lat).slice(0, 8)) && !text.includes(String(p.pos.lng).slice(0, 8)), 'position of ' + p.name);
        // Stopped by the supervision: the map is hidden together with the card.
        await page.evaluate(() => violation('Testa apturēšana', { forced: true }));
        await page.waitForFunction(() => lockedUntil > Date.now());
        assert.ok(!await page.locator('#rwm-pane').isVisible() && !await has(page, 'split'));
        assert.equal(await page.evaluate(() => document.getElementById('main').inert), false);
        await context.close();
        console.log('computer: OK');
    };

    const phone = async () => {
        const task = await publishTask(browser, dir, { cfg: { limit: 30 }, patch: online() });
        const { page, context } = await start(task, { ...PHONE, colorScheme: 'dark' });
        assert.ok(await has(page, 'card') && await has(page, 'narrow'));
        await field(page).fill('0653');
        await page.evaluate(() => scrollTo(0, 260));
        const before = { ...await work(page), y: await page.evaluate(() => scrollY) };
        await go(page, 'map'); await mapReady(page);
        assert.ok(!await page.locator('#rwm-credits').isVisible(), 'no way out of the page during the work');
        if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/work-phone.png' });
        assert.ok(await page.locator('#rwm-time').isVisible(), 'the work time stays visible over the map');
        // Zoomed in, because the whole area is kept in view otherwise.
        if (await real(page)) for (let i = 0; i < 2; i++) { await page.locator('#rwm-canvas .leaflet-control-zoom-in').click(); await page.waitForTimeout(400); }
        const place = await map(page);
        // Drag the map, then to the card and back: same place, same card, same scroll.
        const box = await page.locator('#rwm-canvas').boundingBox();
        await page.mouse.move(200, box.y + 300); await page.mouse.down(); await page.mouse.move(260, box.y + 350, { steps: 6 }); await page.waitForTimeout(150); await page.mouse.up();
        await page.waitForTimeout(400);
        const moved = await map(page);
        if (await real(page)) assert.notDeepEqual(moved, place);
        for (let i = 0; i < 3; i++) {
            await go(page, 'card');
            assert.ok(!await page.locator('#rwm-pane').isVisible());
            assert.deepEqual({ ...await work(page), y: await page.evaluate(() => scrollY) }, before);
            await go(page, 'map');
            assert.deepEqual(await map(page), moved);
        }
        // Turning the phone keeps both.
        const device = await context.newCDPSession(page), turn = (width, height) => device.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
        await turn(844, 390);
        await page.waitForFunction(() => innerWidth === 844);
        assert.ok(await has(page, 'map') && await page.locator('#rwm-tabs').isVisible());
        await turn(390, 844);
        await page.waitForFunction(() => innerWidth === 390);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        // The card's own buttons are not covered by the switch.
        await go(page, 'card');
        // Review from the map view, then submitted: the map is gone.
        await page.locator('[data-a=preview]:visible').first().click();
        await page.waitForFunction(() => subview === 'preview');
        const [bar, tabs] = [await page.locator('.actionbar:visible').first().boundingBox(), await page.locator('#rwm-tabs').boundingBox()];
        assert.ok(bar.y + bar.height <= tabs.y + 1, 'the card buttons sit above the switch: ' + JSON.stringify([bar, tabs]));
        await page.locator('[data-a=submit]:visible').first().click();
        await page.waitForFunction(() => submitAsk || !!packetLink);
        if (await page.evaluate(() => submitAsk)) await page.locator('.slide-knob').press('End');
        await page.waitForFunction(() => !!packetLink && subview === 'sent');
        assert.ok(!await page.locator('#rwm-pane').isVisible() && !await page.locator('#rwm-tabs').isVisible());
        if (await real(page)) assert.ok(await page.locator('#rwm-credits a[href="https://www.openstreetmap.org/copyright"]').isVisible(), 'the licence link opens after the work');
        if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/sent-phone.png', fullPage: true });
        await context.close();
        console.log('phone: OK');
    };

    // The instructor allows neither moving nor zooming, and time runs out.
    const limited = async () => {
        const task = await publishTask(browser, dir, { cfg: { limit: 30 }, patch: online({ t: [], c: { zoom: false, pan: false } }) });
        const { page, context } = await start(task, PC);
        await mapReady(page);
        assert.equal(await page.locator('#rwm-tools button, #rwm-tools select').count(), 0);
        const place = await map(page), box = await page.locator('#rwm-canvas').boundingBox();
        await page.mouse.move(300, box.y + 300); await page.mouse.wheel(0, -600);
        await page.mouse.down(); await page.mouse.move(400, box.y + 380, { steps: 5 }); await page.mouse.up();
        await page.mouse.dblclick(300, box.y + 300);
        await page.waitForTimeout(500);
        assert.deepEqual(await map(page), place, 'the map stays where the instructor left it');
        await page.evaluate(() => { startedAt = Date.now() - 31 * 60000; render(); });
        assert.ok(!await page.locator('#rwm-pane').isVisible(), 'hidden when the time is over');
        await context.close();
        console.log('limited: OK');
    };

    // A local image: the participant opens the instructor's file before the start; a wrong file is refused; the device keeps it.
    const file = async () => {
        const maker = await browser.newPage();
        const picture = Buffer.from((await maker.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#e9efdc'; x.fillRect(0, 0, 900, 600); x.strokeRect(100, 100, 500, 300); return c.toDataURL('image/png'); })).split(',')[1], 'base64');
        await maker.close();
        const data = { schema: 'map.participant', v: 1, id: 'pub-image-1', image: { assetId: 'asset-1', sha256: sha256(picture), widthPx: 900, heightPx: 600,
            calibration: { grid: 'lks92', pairs: [{ x: 0, y: 600, e: 506000, n: 313000 }, { x: 900, y: 0, e: 507800, n: 314200 }], residualM: null }, grid: { type: 'lks92', stepM: 500 } },
            points: [{ name: 'S', symbol: 'triangle', x: .2, y: .6 }, { name: 'KP1', symbol: 'circle', x: .7, y: .3 }], routes: [], attribution: '' };
        const pack = Buffer.from(await (await participant.packFile(data, new Blob([picture]))).arrayBuffer());
        const other = Buffer.from(await (await participant.packFile({ ...data, id: 'pub-image-2' }, new Blob([picture]))).arrayBuffer());
        const task = await publishTask(browser, dir, { cfg: { limit: 0, strict: true }, patch: { mp: { id: data.id, h: sha256(JSON.stringify(data)), t: [], c: { grid: true } } } });
        const { page, context } = await start(task, PC, async p => {
            await p.locator('#rwm-file input').setInputFiles({ name: 'karte.json', mimeType: 'application/json', buffer: other });
            await p.locator('#rwm-file [role=alert]').waitFor();
            await p.locator('#rwm-file input').setInputFiles({ name: 'karte.json', mimeType: 'application/json', buffer: pack });
            await p.locator('#rwm-file').waitFor({ state: 'hidden' });
        });
        await mapReady(page);
        assert.equal(await page.locator('[data-rwm=grid]').count(), 1, 'a calibrated image has a grid');
        await page.reload(); await ready(page); await mapReady(page);
        await context.close();
        console.log('file: OK');
    };

    // No connection for the map: the card works on, and a retry opens the map.
    const offline = async () => {
        const task = await publishTask(browser, dir, { cfg: { limit: 0 }, patch: online() });
        const { context } = await serve(browser, dir, PC), page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        await page.route('**/map-engine.js*', route => route.abort());
        await page.goto(BASE + 'routewrite/' + task.link.slice(task.link.indexOf('#'))); await ready(page);
        await finishTutorial(page); await fillPerson(page);
        await page.evaluate(() => changeLanguage('en'));
        await page.locator('#rwm-message [data-rwm=retry]').waitFor();
        assert.match(await page.locator('#rwm-message').innerText(), /answers are saved/);
        await field(page).fill('0653');
        await page.unroute('**/map-engine.js*');
        await page.locator('#rwm-message [data-rwm=retry]').click();
        await mapReady(page);
        assert.match(await page.locator('#rwm-tools').innerText(), /Whole map/);
        await context.close();
        console.log('offline: OK');
    };

    // Instruments: only the permitted ones, no computed value anywhere, and the same place after switching and a reload.
    const instruments = async () => {
        const task = await publishTask(browser, dir, { cfg: { limit: 0 }, patch: online({ t: ['compass', 'coordinateScale', 'ruler'], s: 50000 }) });
        const { page, context } = await start(task, PHONE);
        await go(page, 'map'); await mapReady(page);
        if (!await page.evaluate(() => typeof mapEngine.createInstruments === 'function')) { console.log('instruments: skipped, the engine has none'); return context.close(); }
        const tool = id => page.locator(`[data-rwm="tool:${id}"]`), pressed = async id => await tool(id).getAttribute('aria-pressed') === 'true';
        assert.deepEqual([await tool('compass').count(), await tool('protractor').count()], [1, 0], 'only what the instructor permits');
        for (const id of ['compass', 'coordinateScale', 'ruler']) { await tool(id).click(); assert.ok(await pressed(id), id); }
        assert.match(await page.locator('#rwm-scale').innerText(), /1 : 25 000/);
        // The coordinate scale keeps the scale of the map at every zoom: its height against the distance between two points.
        const fit = () => page.evaluate(() => {
            const [a, b] = [0, 4].map(i => document.querySelector('#rwm-canvas .leaflet-marker-pane').children[i].getBoundingClientRect());
            return document.querySelector('.vci-coordinateScale .vci-image').getBoundingClientRect().height / Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2);
        });
        const first = await fit();
        for (const button of ['in', 'in', 'out']) {
            await page.locator('#rwm-canvas .leaflet-control-zoom-' + button).click(); await page.waitForTimeout(300);
            // A busy machine zooms slowly: the scale has to be right once the movement has ended.
            await page.waitForFunction(() => !document.querySelector('.leaflet-zoom-anim'));
            let now = await fit();
            for (let n = 0; Math.abs(now / first - 1) >= .01 && n < 40; n++) { await page.waitForTimeout(200); now = await fit(); }
            assert.ok(Math.abs(now / first - 1) < .01, `scale after zoom ${button}: ${first} → ${now}`);
        }
        // The ruler follows the scale of the card: this task is 1 : 50 000, so it is twice as long on the map as at 1 : 25 000.
        const drawn = where => where.evaluate(() => { const r = document.querySelector('.vci-ruler .vci-body').getBoundingClientRect(), k = document.querySelector('.vci-coordinateScale .vci-image').getBoundingClientRect(); return r.width / k.width; });
        assert.match(await page.locator('#rwm-scale').innerText(), /50 000/);
        const wide = await drawn(page), other = await start(await publishTask(browser, dir, { cfg: { limit: 0 }, patch: online({ t: ['coordinateScale', 'ruler'] }) }), PHONE);
        await go(other.page, 'map'); await mapReady(other.page);
        for (const id of ['coordinateScale', 'ruler']) await other.page.locator(`[data-rwm="tool:${id}"]`).click();
        const usual = await drawn(other.page);
        assert.ok(Math.abs(wide / usual - 2) < .02, `ruler 1 : 50 000 against 1 : 25 000: ${wide / usual}`);
        await other.context.close();
        await tool('coordinateScale').click();
        assert.equal(await pressed('coordinateScale'), false);
        const box = await page.locator('#rwm-canvas').boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 50, box.y + box.height / 2 + 70, { steps: 6 }); await page.mouse.up();
        // An enlarged compass goes back to the scale of the map; what two fingers turn is kept over a reload.
        const compass = () => page.evaluate(() => document.querySelector('.vci-compass').getBoundingClientRect && [...document.querySelectorAll('.vci-compass img')].reduce((w, e) => Math.max(w, e.getBoundingClientRect().width), 0));
        const usualSize = await compass();
        await page.evaluate(() => { const c = document.querySelector('.vci-compass .vci-body'), b = document.getElementById('rwm-canvas').getBoundingClientRect(), y = b.y + b.height / 2, x = b.x + b.width / 2;
            const send = (type, id, dx) => c.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 11, button: 0, buttons: 1, clientX: x + dx, clientY: y, bubbles: true, cancelable: true }));
            const capture = Element.prototype.setPointerCapture; Element.prototype.setPointerCapture = () => {};
            send('pointerdown', 11, -30); send('pointerdown', 12, 30); send('pointermove', 11, -55); send('pointermove', 12, 55); send('pointerup', 11, -55); send('pointerup', 12, 55); Element.prototype.setPointerCapture = capture; });
        assert.ok(await compass() > usualSize * 1.2, 'two fingers enlarge the compass');
        await page.locator('[data-rwm="compass-fit"]').click();
        assert.ok(Math.abs(await compass() / usualSize - 1) < .02, 'back to the scale of the map');
        const twist = await page.locator('#rwm-twist').count();
        if (twist) await page.locator('#rwm-twist').selectOption('base');
        const state = (await saved(page)).tools;
        assert.ok(state && !/"(distance|bearing|azimuth|angle|lat|lng|e|n)\w*":/i.test(JSON.stringify(state)), JSON.stringify(state));
        await go(page, 'card'); await go(page, 'map');
        assert.deepEqual((await saved(page)).tools, state);
        await page.reload(); await ready(page); await mapReady(page);
        assert.ok(await pressed('compass') && await pressed('ruler') && !await pressed('coordinateScale'));
        assert.deepEqual((await saved(page)).tools, state);
        if (twist) assert.equal(await page.locator('#rwm-twist').inputValue(), 'base');
        if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/instruments-phone.png' });
        await context.close();
        console.log('instruments: OK');
    };

    const parts = { instruments, computer, phone, limited, file, offline }, wanted = process.argv.slice(3);
    try {
        const done = await Promise.allSettled(Object.entries(parts).filter(([name]) => !wanted.length || wanted.includes(name)).map(([name, part]) => part().catch(e => { console.error(name + ': FAILED', e); throw e; })));
        assert.ok(done.every(r => r.status === 'fulfilled'));
        assert.deepEqual(errors, []);
        console.log('write-map-panel: OK');
    } finally { await browser.close(); }
}
main(process.argv[2]).catch(error => { console.error(error.message); process.exit(1); });
