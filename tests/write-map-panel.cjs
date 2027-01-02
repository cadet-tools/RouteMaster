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
    // Opens or closes an instrument. The coordinate scale first asks for the method; here it is unlocked again to turn freely.
    const press = async (page, id) => { await page.locator(`[data-rwm="tool:${id}"]`).click(); const pick = page.locator('[data-rwm="method:corner"]'); if (!await pick.isVisible()) return;
        await pick.click(); await page.locator('[data-rwm="methods"]:not(#rwm-methods *)').click(); await page.locator('[data-rwm="method:free"]').click(); };
    const saved = page => page.evaluate(key => JSON.parse(Object.entries(sessionStorage).find(([k]) => k.startsWith(key))[1]), SAVED);
    const field = (page, row = 0) => page.locator('#main input[data-field-entry^="from:"]:visible, #main input[data-field-entry^="pt:"]:visible').nth(row);
    const work = page => page.evaluate(() => ({ answers, attempt, events, locked: lockedUntil > Date.now(), leaves: leaveCount, violations: violationCount }));
    // The stand-in engine of the CI build draws no real map: moving and zooming are checked with the real engine only.
    const real = page => page.evaluate(() => mapEngine.version !== 'stub');
    const map = page => page.evaluate(() => { const p = (document.querySelector('#rwm-canvas .leaflet-marker-pane') || document.querySelector('#rwm-canvas')).firstElementChild.getBoundingClientRect(); return [Math.round(p.x), Math.round(p.y)]; });

    const computer = async () => {
        const task = await publishTask(browser, dir, { cfg: { limit: 0 }, patch: { ...online(), alarm: 0 } }); // The alarm sound closes WebKit where the computer has no sound device.
        const { page, context } = await start(task, PC, async p => assert.equal(await p.locator('#rwm-pane:visible').count(), 0, 'no map during the tutorial'));
        await mapReady(page);
    // Avota zīmes ir arī dalībnieka kartē, bet pieskārienus neaizņem.
    if (await page.evaluate(() => mapEngine.version !== 'stub')) { await page.locator('.vce-brand svg').waitFor(); assert.ok(await page.locator('.vce-brand span').count() > 0); assert.equal(await page.locator('.vce-brand svg').evaluate(n => getComputedStyle(n).pointerEvents), 'none'); await page.waitForFunction(() => { const a = document.querySelector('.vce-brand svg').getBoundingClientRect(); return [...document.querySelectorAll('.rwm-notes > :not([hidden])')].map(n => n.getBoundingClientRect()).every(b => a.left >= b.right || a.right <= b.left || a.bottom <= b.top || a.top >= b.bottom); }); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT }); }
        assert.ok(await has(page, 'split'));
        // Map on the left, card on the right, nothing overlaps.
        const boxes = () => page.evaluate(() => ['rwm-pane', 'main'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }));
        let [pane, main] = await boxes();
        assert.ok(pane[0] === 0 && pane[1] <= main[0] + 1 && main[1] <= 1366, JSON.stringify([pane, main]));
        // Beside the map a whole coordinate is still visible in its field.
        assert.ok(await field(page).evaluate(el => { const was = el.value; el.value = '02158932'; const fits = el.scrollWidth <= el.clientWidth; el.value = was; return fits; }), 'all digits of a coordinate fit the field');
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
        if (await real(page)) await require('./map-cursor.cjs')(page, 'RouteWrite');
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

    // The scale of the task over the map, the handle between the panels and the footer under the card.
    const frame = async () => {
        const task = await publishTask(browser, dir, { cfg: { limit: 0 }, patch: online({ s: 25000 }) });
        const { page, context } = await start(task, PC);
        await mapReady(page);
        const label = page.locator('#rwm-task-scale'), screen = page.locator('#rwm-screen-scale'), text = async () => (await label.innerText()).replace(/\s+/g, ' ');
        assert.equal(await text(), 'Kartes mērogs: 1:25 000');
        // One coordinate system for the grid and the answers; a task published earlier with an MGRS grid names both.
        const system = page.locator('#rwm-system');
        assert.equal(await system.innerText(), 'Koordinātas: LKS-92');
        const map = structuredClone(example);
        map.online.grid.type = 'mgrs';
        const older = online({ s: 25000, m: map, h: sha256(JSON.stringify(map)) });
        const old = await start(await publishTask(browser, dir, { cfg: { limit: 0 }, patch: older }), PC);
        await mapReady(old.page);
        assert.equal(await old.page.locator('#rwm-system').innerText(), 'Režģis kartē: MGRS. Atbildes kartītē: LKS-92');
        await old.page.locator('[data-rwm=grid]').click();
        assert.equal(await old.page.locator('#rwm-system').innerText(), 'Koordinātas: LKS-92');
        await old.context.close();
        const live = await screen.innerText();
        assert.ok(await label.evaluate(e => parseFloat(getComputedStyle(e).fontSize)) > await screen.evaluate(e => parseFloat(getComputedStyle(e).fontSize)), 'the scale of the task stands out');
        if (await real(page)) {
            await page.locator('#rwm-canvas .leaflet-control-zoom-in').click();
            await page.waitForFunction(was => document.getElementById('rwm-screen-scale').innerText !== was, live);
            assert.match(await screen.innerText(), /^Ekrānā ap 1:\d/);
        }
        assert.equal(await text(), 'Kartes mērogs: 1:25 000', 'zooming does not change it');
        await page.locator('#rwm-layer').selectOption({ index: 0 });
        assert.equal(await text(), 'Kartes mērogs: 1:25 000', 'nor does the map type');
        // Zoomed in as far as the finest map goes, then another map type: its own limit holds and the map does not vanish.
        const finest = await page.evaluate(() => mapEngine.layers().filter(l => l.kind === 'base' && l.maxZoom).sort((a, b) => b.maxZoom - a.maxZoom));
        if (finest.length) {
            const zoomIn = page.locator('#rwm-canvas .leaflet-control-zoom-in'), top = async max => page.waitForFunction(m => JSON.parse(Object.entries(sessionStorage).find(([k]) => k.includes('map-ui'))[1]).map.zoom === m && document.querySelector('#rwm-canvas .leaflet-tile-loaded'), max);
            await page.locator('#rwm-layer').selectOption(finest[0].id);
            // Clicked in the page: on a slow computer the button may reach its limit, and switch off, between the question and the click.
            for (let i = 0; i < 40 && !await zoomIn.evaluate(e => e.classList.contains('leaflet-disabled')); i++) { await zoomIn.evaluate(e => e.click()); await page.waitForTimeout(330); }
            await top(finest[0].maxZoom);
            await page.locator('#rwm-layer').selectOption(finest.at(-1).id);
            await top(finest.at(-1).maxZoom);
            await page.reload(); await ready(page); await mapReady(page);
            await top(finest.at(-1).maxZoom);
            await page.locator('[data-rwm=fit]').click();
        }
        // The handle: easy to catch, pulsing, still while it is dragged.
        const grip = page.locator('#rwm-divider'), pulse = () => grip.evaluate(e => getComputedStyle(e, '::after').animationName);
        const drag = async to => { const box = await grip.boundingBox(); await page.mouse.move(box.x + box.width / 2, 400); await page.mouse.down(); await page.mouse.move(to, 400, { steps: 3 }); };
        assert.ok((await grip.boundingBox()).width >= 30);
        assert.equal(await pulse(), 'rwm-pulse');
        await drag(600); assert.equal(await pulse(), 'none', 'still while dragged');
        await page.mouse.up(); assert.equal(await pulse(), 'rwm-pulse', 'pulses again');
        await page.emulateMedia({ reducedMotion: 'reduce' }); assert.equal(await pulse(), 'none', 'reduced motion');
        await page.emulateMedia({ reducedMotion: null });
        // The middle of every row of the footer is the middle of the card panel.
        const footer = async where => {
            const off = await page.evaluate(() => {
                const foot = document.getElementById('foot'), r = foot.getBoundingClientRect();
                return { page: document.documentElement.scrollWidth - innerWidth, rows: [...foot.querySelectorAll('.dev-logo, .foot-meta')].map(e => { const all = [...e.children].map(c => c.getBoundingClientRect()).filter(c => c.width);
                    const rows = Object.values(Object.groupBy(all, c => Math.round((c.top + c.bottom) / 20)));
                    return Math.max(...rows.map(row => Math.abs((Math.min(...row.map(c => c.left)) + Math.max(...row.map(c => c.right)) - r.left - r.right) / 2))); }) };
            });
            assert.ok(off.page <= 0 && off.rows.length === 2 && off.rows.every(x => x <= 2), where + ': ' + JSON.stringify(off));
            assert.match(await page.locator('#foot').innerText(), /RouteWrite V\d/);
        };
        for (const to of [300, 480, 683, 900, 1010]) { await drag(to); await page.mouse.up(); await footer('divider at ' + to); }
        await go(page, 'card');
        assert.ok(await page.evaluate(() => { const r = document.getElementById('foot').getBoundingClientRect(); return r.left === 0 && r.right === document.documentElement.clientWidth; }), 'the whole width without the map');
        await go(page, 'split'); await go(page, 'map'); assert.equal(await text(), 'Kartes mērogs: 1:25 000');
        await go(page, 'split'); await footer('back beside the map');
        const device = await context.newCDPSession(page);
        for (const width of [360, 375, 390, 820]) { await device.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false }); await page.waitForFunction(w => innerWidth === w, width); if (width === 360) await go(page, 'card'); await footer('phone ' + width); await go(page, 'map'); assert.ok(await label.isVisible()); await go(page, 'card'); }
        await context.close();
        console.log('frame: OK');
    };

    // The compass opens small enough for the map panel, with its dial turned away; only the participant orients it.
    const orient = async () => {
        const task = await publishTask(browser, dir, { cfg: { limit: 0 }, patch: online({ t: ['compass'] }) });
        for (const [name, screen] of [['computer', PC], ['phone 360', { ...PHONE, viewport: { width: 360, height: 800 } }]]) {
            const { page, context } = await start(task, screen);
            if (screen !== PC) await go(page, 'map');
            await mapReady(page);
            if (!await page.evaluate(() => typeof mapEngine.createInstruments === 'function')) { console.log('orient: skipped, the engine has no instruments'); return context.close(); }
            const tool = page.locator('[data-rwm="tool:compass"]'), state = async () => (await saved(page)).tools.compass;
            // The compass takes its size from the map as it was; its own controls may then add a row to the tool bar.
            const before = await page.locator('#rwm-canvas').boundingBox(), short = Math.min(before.width, before.height);
            await tool.click();
            const first = await state(), box = await page.locator('.vci-compass .vci-body').boundingBox(), area = await page.locator('#rwm-canvas').boundingBox();
            if (first.dial === undefined || !first.screen) { console.log('orient: skipped, the engine has no start position'); return context.close(); }
            assert.ok(box.width <= Math.max(302, short * .56) && box.width >= Math.min(290, short * .8), name + ': size ' + box.width + ' on ' + short);
            assert.ok(box.x >= area.x && box.x + box.width <= area.x + area.width && box.y >= area.y && box.y + box.height <= area.y + area.height, name + ': the whole compass is on the map');
            const away = d => { const x = ((d % 90) + 90) % 90; return Math.min(x, 90 - x); };
            assert.ok(away(first.dial) >= 16, name + ': the dial is turned away: ' + first.dial);
            // Closing and opening, the scale of the map, zooming and a reload do not orient it.
            await tool.click(); await tool.click();
            assert.equal((await state()).dial, first.dial, 'opened again');
            await page.locator('#rwm-canvas .leaflet-control-zoom-in').click(); await page.waitForTimeout(500);
            await page.locator('[data-rwm="look"]').click(); await page.locator('#rwm-look [aria-label="Sākuma izmērs"], #rwm-look [aria-label="Starting size"]').click(); await page.locator('#rwm-tools [data-rwm="look"]').click();
            assert.equal((await state()).dial, first.dial, 'in its usual size');
            await page.reload(); await ready(page); await mapReady(page);
            assert.equal((await state()).dial, first.dial, 'after a reload');
            assert.ok(!/ziemeļ|orientē|azimut/i.test(await page.locator('#rwm-pane').innerText()), 'no hint of the right position');
            await context.close();
        }
        console.log('orient: OK');
    };

    // Each of the twelve choices of the instructor in RouteCards, switched off alone: that one is gone and the rest stays.
    const permissions = async () => {
        const published = structuredClone(require('../docs/routemap/examples/published-instructor.json'));
        published.snapshot.source.layerId = published.snapshot.layers[0].id = 'topo50';
        const ALL = { tools: ['compass', 'coordinateScale', 'ruler', 'protractor'], controls: ['zoom', 'pan', 'grid', 'layers'], show: ['points', 'names', 'route', 'grid'] };
        const check = async off => {
            const on = (group, key) => off !== group + ':' + key, list = group => Object.fromEntries(ALL[group].map(key => [key, on(group, key)]));
            const show = list('show');
            const { data, text } = participant.from(published, { show, routeId: published.snapshot.routes[0].id });
            const patch = { mp: { id: data.id, h: sha256(text), t: ALL.tools.filter(id => on('tools', id)), c: list('controls'), m: data } };
            const { page, context } = await start(await publishTask(browser, dir, { cfg: { limit: 0 }, patch }), PC), at = 'without ' + off + ': ';
            await mapReady(page).catch(async e => { throw Error(at + await page.locator('#rwm-message').innerText(), { cause: e }); });
            const count = selector => page.locator(selector).count();
            // The stand-in engine has no instruments, so there RouteWrite offers none of them.
            const instruments = await page.evaluate(() => typeof mapEngine.createInstruments === 'function');
            assert.ok(instruments || !await real(page), 'the real engine has instruments');
            for (const id of ALL.tools) {
                assert.equal(await count(`[data-rwm="tool:${id}"]`), +(instruments && on('tools', id)), at + id);
                if (!on('tools', id)) assert.equal(await count('.vci-' + id), 0, at + 'not on the page at all');
            }
            assert.equal(await count('[data-rwm=grid]'), +(on('controls', 'grid') && show.grid), at + 'grid switch');
            assert.equal(await count('#rwm-layer'), +on('controls', 'layers'), at + 'map type');
            assert.equal(data.points.length > 0, show.points, at + 'points');
            assert.equal(data.points.some(p => p.name), show.points && show.names, at + 'names');
            assert.equal(data.routes.length > 0, show.route, at + 'route');
            assert.equal(data.online.grid.type !== 'none', show.grid, at + 'grid');
            if (await real(page)) {
                const markers = await page.locator('#rwm-canvas .leaflet-marker-pane').innerText();
                assert.equal(/KP1/.test(markers), show.points && show.names, at + 'names on the map');
                const box = await page.locator('#rwm-canvas').boundingBox(), centre = [box.x + box.width / 2, box.y + box.height / 2];
                const now = async () => { await page.waitForTimeout(450); return page.evaluate(() => { const [k, v] = Object.entries(sessionStorage).find(([k]) => k.includes('map-ui')) || []; return { scale: document.getElementById('rwm-screen-scale').innerText, map: k && JSON.parse(v).map }; }); };
                // What must change is waited for, because a busy machine shows it later; what must not change gets its full time first.
                const settled = async (changed, allowed) => { let seen = await now(); for (let i = 0; allowed && !changed(seen) && i < 14; i++) seen = await now(); return seen; };
                // Every way to zoom and to move: buttons, wheel, double click, keys, dragging, "Visa karte" after another panel width.
                assert.equal(await count('#rwm-canvas .leaflet-control-zoom-in'), +on('controls', 'zoom'), at + 'zoom buttons');
                const first = await now();
                await page.mouse.move(...centre); await page.mouse.wheel(0, -500);
                await page.waitForTimeout(300); await page.mouse.dblclick(centre[0] + 60, centre[1] + 40);
                await page.locator('#rwm-canvas').press('+').catch(() => { });
                const zoomed = await settled(seen => seen.scale !== first.scale, on('controls', 'zoom'));
                assert.equal(zoomed.scale !== first.scale, on('controls', 'zoom'), at + 'zooming');
                if (!on('controls', 'zoom')) {
                    for (let i = 0; i < 6; i++) await page.locator('#rwm-divider').press('ArrowLeft');
                    await page.locator('[data-rwm=fit]').click();
                    assert.equal((await now()).scale, first.scale, at + 'the button for the whole map does not zoom either');
                }
                const before = await now();
                await page.mouse.move(...centre); await page.mouse.down(); await page.mouse.move(centre[0] - 90, centre[1] - 70, { steps: 5 }); await page.waitForTimeout(120); await page.mouse.up();
                await page.locator('#rwm-canvas').press('ArrowRight').catch(() => { });
                const after = await settled(seen => JSON.stringify(seen.map?.center) !== JSON.stringify(before.map?.center), on('controls', 'pan'));
                if (on('controls', 'zoom')) assert.equal(JSON.stringify(after.map?.center) !== JSON.stringify(before.map?.center), on('controls', 'pan'), at + 'moving');
            }
            // A changed note in the browser's own storage opens nothing that is not in the task.
            await page.evaluate(() => { const key = Object.keys(sessionStorage).find(k => k.includes('map-ui')); if (!key) return; const ui = JSON.parse(sessionStorage.getItem(key)); ui.layer = 'no-such-map';
                sessionStorage.setItem(key, JSON.stringify(ui)); });
            await page.reload(); await ready(page); await mapReady(page);
            for (const id of ALL.tools) if (!on('tools', id)) assert.equal(await count('.vci-' + id), 0, at + 'after a reload');
            await context.close();
        };
        const cases = ['nothing', ...Object.entries(ALL).flatMap(([group, keys]) => keys.map(key => group + ':' + key))];
        // Hidden points always hide the line too (RouteCards does the same), so that pair is one case.
        await Promise.all([0, 1, 2].map(async k => { for (let i = k; i < cases.length; i += 3) await check(cases[i]); }));
        console.log('permissions: OK');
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
        for (const id of ['compass', 'coordinateScale', 'ruler']) { await press(page, id); assert.ok(await pressed(id), id); }
        // The compass has no scale of distance, so nothing on it or about it may look like one.
        assert.doesNotMatch(await page.locator('.vci-compass').evaluate(e => e.textContent), /25 ?000|cm/);
        assert.doesNotMatch(await page.locator('body').innerText(), /Kompasa malas|Kompass kartes mērogā/);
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
        assert.match(await page.locator('#rwm-task-scale').innerText(), /1:50 000/);
        const wide = await drawn(page), other = await start(await publishTask(browser, dir, { cfg: { limit: 0 }, patch: online({ t: ['coordinateScale', 'ruler'] }) }), PHONE);
        await go(other.page, 'map'); await mapReady(other.page);
        for (const id of ['coordinateScale', 'ruler']) await press(other.page, id);
        const usual = await drawn(other.page);
        assert.ok(Math.abs(wide / usual - 2) < .02, `ruler 1 : 50 000 against 1 : 25 000: ${wide / usual}`);
        await other.context.close();
        await press(page, 'coordinateScale');
        assert.equal(await pressed('coordinateScale'), false);
        const box = await page.locator('#rwm-canvas').boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 50, box.y + box.height / 2 + 70, { steps: 6 }); await page.mouse.up();
        // An enlarged compass goes back to its usual size; what two fingers turn is kept over a reload.
        const compass = () => page.evaluate(() => document.querySelector('.vci-compass').getBoundingClientRect && [...document.querySelectorAll('.vci-compass-base')].reduce((w, e) => Math.max(w, e.getBoundingClientRect().width), 0));
        const usualSize = await compass();
        await page.evaluate(() => { const c = document.querySelector('.vci-compass .vci-body'), b = document.getElementById('rwm-canvas').getBoundingClientRect(), y = b.y + b.height / 2, x = b.x + b.width / 2;
            const send = (type, id, dx) => c.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 11, button: 0, buttons: 1, clientX: x + dx, clientY: y, bubbles: true, cancelable: true }));
            const capture = Element.prototype.setPointerCapture; Element.prototype.setPointerCapture = () => {};
            send('pointerdown', 11, -30); send('pointerdown', 12, 30); send('pointermove', 11, -55); send('pointermove', 12, 55); send('pointerup', 11, -55); send('pointerup', 12, 55); Element.prototype.setPointerCapture = capture; });
        assert.ok(await compass() > usualSize * 1.2, 'two fingers enlarge the compass');
        await page.locator('[data-rwm="look"]').click(); await page.locator('#rwm-look [aria-label="Sākuma izmērs"], #rwm-look [aria-label="Starting size"]').click(); await page.locator('#rwm-tools [data-rwm="look"]').click();
        assert.ok(Math.abs(await compass() / usualSize - 1) < .02, 'back to the usual size');
        const twist = await page.locator('#rwm-twist').count();
        if (twist) await page.locator('#rwm-twist').selectOption('base');
        // A locked part stays locked over a reload; what two fingers turn is asked only while turning is free.
        const lock = await page.locator('#rwm-lock').count();
        if (lock) {
            await page.locator('#rwm-lock').selectOption('base');
            assert.deepEqual([await page.locator('#rwm-twist').count(), await page.locator('.vci-compass .vci-grip-body:visible').count(), await page.locator('.vci-compass .vci-grip-dial').isVisible()], [0, 0, true]);
            await page.reload(); await ready(page); await mapReady(page);
            assert.equal(await page.locator('#rwm-lock').inputValue(), 'base');
            await page.locator('#rwm-lock').selectOption('free');
            // Every corner that is on the map has a grip, and the dial has one.
            assert.equal(await page.locator('.vci-compass .vci-grip-dial:visible').count(), 1); assert.ok(await page.locator('.vci-compass .vci-grip-body:visible').count() >= 1);
        }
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

    // The map area changes while the map is still moving: enlarging, the divider and turning the phone must not shift the map.
    const glide = async () => {
        const task = await publishTask(browser, dir, { cfg: { limit: 0 }, patch: online() });
        // Where the first point stands from the middle of the map, in screen pixels, once nothing moves any more.
        const settled = page => page.evaluate(async () => {
            const read = () => { const p = document.querySelector('#rwm-canvas .leaflet-marker-pane').firstElementChild.getBoundingClientRect(), c = document.getElementById('rwm-canvas').getBoundingClientRect();
                return [p.x + p.width / 2 - c.x - c.width / 2, p.y + p.height / 2 - c.y - c.height / 2]; };
            let last = '', since = performance.now();
            for (const stop = since + 8000; performance.now() - since < 500;) {
                if (performance.now() > stop) throw Error('the map does not stop');
                await new Promise(done => setTimeout(done, 25));
                const now = JSON.stringify(read());
                if (now !== last) { last = now; since = performance.now(); }
            }
            return read();
        });
        const near = (a, b, what) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 4, `${what}: ${a.map(Math.round)} instead of ${b.map(Math.round)}`);
        // An arrow key moves the map by a fixed step with a short glide; `change` runs in the middle of it.
        const step = async (page, change) => {
            const from = await settled(page);
            const moving = await page.evaluate(async run => {
                const canvas = document.querySelector('#rwm-canvas.leaflet-container, #rwm-canvas .leaflet-container'), marker = document.querySelector('#rwm-canvas .leaflet-marker-pane').firstElementChild;
                canvas.focus({ preventScroll: true });
                canvas.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 39, bubbles: true }));
                await new Promise(done => setTimeout(done, 60));
                if (run) document.querySelector(run).click();
                const a = marker.getBoundingClientRect().x; await new Promise(done => setTimeout(done, 40));
                return marker.getBoundingClientRect().x !== a;
            }, typeof change === 'string' ? change : null);
            if (typeof change === 'function') await change();
            const to = await settled(page);
            return { by: [to[0] - from[0], to[1] - from[1]], moving };
        };
        const zoom = async page => { for (let i = 0; i < 2; i++) { await page.locator('#rwm-canvas .leaflet-control-zoom-in').click(); await settled(page); } };
        {
            const { page, context } = await start(task, PC);
            await mapReady(page);
            if (!await real(page)) { console.log('glide: skipped, the stand-in engine does not move'); return context.close(); }
            await zoom(page);
            const still = await step(page);
            assert.ok(Math.abs(still.by[0]) > 40, 'the arrow key moves the map');
            for (const [name, button] of [['enlarging', '[data-rwm="view:map"]'], ['back to both', '[data-rwm="view:split"]']]) {
                const result = await step(page, '#rwm-views ' + button);
                assert.ok(result.moving, name + ': the map was still moving');
                near(result.by, still.by, name);
            }
            near((await step(page, async () => { const g = await page.locator('#rwm-divider').boundingBox(); await page.mouse.move(g.x + g.width / 2, 400); await page.mouse.down(); await page.mouse.move(g.x - 120, 400, { steps: 4 }); await page.mouse.up(); })).by, still.by, 'divider');
            await context.close();
        }
        const { page, context } = await start(task, PHONE);
        await go(page, 'map'); await mapReady(page); await zoom(page);
        // A real flick with a finger: it runs on sideways only, and turning the phone meanwhile must not move the map up or down.
        const device = await context.newCDPSession(page), turn = (width, height) => device.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
        const touch = (type, x, y) => device.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y, id: 0 }] });
        const flick = async (y, way, during) => {
            const from = await settled(page);
            const x = way < 0 ? 250 : 130;
            await touch('touchStart', x, y);
            for (let d = 15; d <= 120; d += 15) { await touch('touchMove', x + way * d, y); await page.waitForTimeout(8); }
            await touch('touchEnd');
            if (during) await during();
            const to = await settled(page);
            return [to[0] - from[0], to[1] - from[1]];
        };
        // To and fro, so that the map stays away from the edge of its area, where it would stop by itself.
        for (const [y, way, during, name] of [[500, -1, null, 'flick'], [500, 1, () => turn(844, 390), 'turned to landscape'], [240, -1, () => turn(390, 844), 'turned back']]) {
            const by = await flick(y, way, during);
            assert.ok(by[0] * way > 80 && Math.abs(by[1]) < 4, `${name}: moved by ${by.map(Math.round)}`);
        }
        await context.close();
        console.log('glide: OK');
    };

    // An instrument turns with two fingers also when the first one is on the map; the map stays, and the card does not notice.
    const fingers = async () => {
        const task = await publishTask(browser, dir, { cfg: { limit: 0, strict: true }, patch: online() });
        const { page, context } = await start(task, PHONE);
        await go(page, 'map'); await mapReady(page);
        if (!await real(page)) { console.log('fingers: skipped, the stand-in engine has no instruments'); return context.close(); }
        const device = await context.newCDPSession(page), touch = (type, points) => device.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
        // The free place nearest to the middle of the map: on the instrument, or on the map beside it.
        const spot = (id, inside) => page.evaluate(([name, on]) => {
            const box = document.getElementById('rwm-canvas').getBoundingClientRect(), tool = document.querySelector('.vci-' + name), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
            let best = null;
            for (let x = box.x + 6; x < box.right - 6; x += 6) for (let y = box.y + 6; y < box.bottom - 6; y += 6) {
                const hit = document.elementFromPoint(x, y), d = Math.hypot(x - cx, y - cy);
                if ((on ? tool.contains(hit) && !hit.closest('.vci-grip') : document.getElementById('rwm-canvas').contains(hit) && !hit.closest('.vci, .leaflet-control')) && (!best || d < best.d)) best = { d, at: [x, y] };
            }
            return best?.at;
        }, [id, inside]);
        const rotation = async id => (await saved(page)).tools[id].rotation, before = await work(page);
        for (const id of ['compass', 'coordinateScale', 'ruler', 'protractor']) {
            await press(page, id);
            const beside = await spot(id, false), hold = await spot(id, true), place = await map(page), was = await rotation(id);
            assert.ok(beside && hold, id + ': there is room for both fingers');
            const at = deg => { const a = deg * Math.PI / 180, x = beside[0] - hold[0], y = beside[1] - hold[1]; return [hold[0] + x * Math.cos(a) - y * Math.sin(a), hold[1] + x * Math.sin(a) + y * Math.cos(a)]; };
            await touch('touchStart', [beside]); await touch('touchStart', [beside, hold]);
            for (let deg = 5; deg <= 30; deg += 5) await touch('touchMove', [at(deg), hold]);
            await touch('touchEnd', []);
            await page.waitForTimeout(400);
            const by = await rotation(id) - was;
            assert.ok(Math.abs(by - 30) < 1, `${id}: turned by ${by}`);
            assert.deepEqual(await map(page), place, id + ': the map stays');
            await press(page, id);
        }
        assert.deepEqual(await work(page), before, 'the work is untouched and no incident is counted');
        await context.close();
        console.log('fingers: OK');
    };

    // The coordinate scale asks how it will be used, with an example of each way, as Virtual Compass V1 did.
    const methods = async () => {
        const task = await publishTask(browser, dir, { cfg: { limit: 0, strict: true }, patch: online() });
        for (const [name, screen] of [['computer', PC], ['phone', PHONE], ['phone on its side', { ...PHONE, viewport: { width: 844, height: 390 } }]]) {
            const { page, context } = await start(task, screen);
            if (screen !== PC) await go(page, 'map');
            await mapReady(page);
            if (!await page.evaluate(() => Array.isArray(mapEngine.coordinateMethods))) { console.log('methods: skipped, the engine has none'); return context.close(); }
            const tool = page.locator('[data-rwm="tool:coordinateScale"]'), menu = page.locator('#rwm-methods'), before = await work(page);
            const shown = () => page.locator('.vci-coordinateScale').isVisible(), kept = async () => (await saved(page)).tools?.coordinateScale;
            await tool.click();
            assert.ok(await menu.isVisible(), name + ': the button opens the choice');
            assert.ok(!await shown(), 'nothing is on the map before the choice');
            assert.equal(await menu.locator('.rwm-method').count(), 2, 'two methods');
            const [views, texts] = await page.evaluate(() => [mapEngine.coordinateMethods.map(m => (m.views || m.ways || [m]).map(w => w.text)), mapEngine.coordinateMethods.map(m => m.title)]);
            assert.equal(await menu.locator('.rwm-method img').count(), views.flat().length, 'a picture for every way of use');
            for (const text of [...texts, ...views.map(v => v[0])]) assert.ok(await menu.getByText(text).first().isVisible(), text);
            // The second method shows one picture with its text at a time; it moves on by itself until the participant takes over.
            const slide = i => menu.getByText(views[1][i], { exact: false }), size = () => menu.evaluate(m => m.scrollHeight), tall = await size();
            for (let i = 1; i < views[1].length; i++) assert.ok(!await slide(i).isVisible(), 'one at a time');
            assert.ok(await menu.locator('.rwm-method').evaluateAll(all => all.every(m => m.getBoundingClientRect().width <= 280 || m.getBoundingClientRect().height <= 330)), name + ': small');
            await slide(1).waitFor({ timeout: 25000 });
            for (let i = 0; i < views[1].length; i++) {
                await menu.locator('.vci-slides-dot').nth(i).click();
                assert.ok(await slide(i).isVisible() && await menu.locator('.vci-slide.is-shown').count() === 1);
                assert.equal(await size(), tall, 'the window does not jump');
            }
            assert.ok(await menu.locator('.vci-slides-bar button').evaluateAll(all => all.every(b => b.offsetHeight >= 44)));
            await menu.locator('.vci-slides-arrow').nth(1).click();
            assert.ok(await slide(0).isVisible(), 'after the last picture comes the first');
            assert.match(await menu.locator('.vci-slides-play').getAttribute('aria-label'), /pēc kārtas/, 'paused by hand');
            assert.equal(await menu.locator('[data-rwm="method:free"]').count(), 0, 'only the two exact positions are offered');
            assert.ok(await menu.locator('img').evaluateAll(all => all.every(i => i.complete && i.naturalWidth > 0)), 'the examples are drawn');
            const inside = await page.evaluate(() => { const m = document.getElementById('rwm-methods'), a = m.getBoundingClientRect(), b = document.getElementById('rwm-canvas').getBoundingClientRect(); return a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom && m.scrollWidth <= m.clientWidth; });
            assert.ok(inside, name + ': the choice fits on the map');
            if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/methods-${name.replaceAll(' ', '-')}.png` });
            await page.keyboard.press('Escape');
            assert.ok(!await menu.isVisible() && !await shown(), 'Esc leaves everything as it was');
            const exact = {};
            for (const id of ['point', 'corner']) {
                if (await shown()) await page.locator('[data-rwm="methods"]:not(#rwm-methods *)').click(); else await tool.click();
                await menu.locator(`[data-rwm="method:${id}"]`).click();
                assert.ok(await shown() && !await menu.isVisible(), id);
                assert.equal((await kept()).method, id);
                exact[id] = (await kept()).rotation;
                if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/method-${id}-${name.replaceAll(' ', '-')}.png` });
            }
            await page.reload(); await ready(page); await mapReady(page);
            // This task counts leaving the page, a reload too, and that warning brings a phone from the map to the card.
            if (screen !== PC) await go(page, 'map');
            assert.ok(await shown() && (await kept()).method === 'corner', name + ': kept over a reload');
            await page.locator('[data-rwm="methods"]:not(#rwm-methods *)').click();
            assert.equal(await menu.locator('[aria-pressed=true]').getAttribute('data-rwm'), 'method:corner', 'the choice shows the present way');
            await menu.locator('[data-rwm="method:free"]').click();
            assert.ok(!(await kept()).method, 'unlocked, so it can be turned by hand');
            assert.ok(Math.abs(Math.abs(exact.point - exact.corner) % 360 - 180) < 1e-5, 'the two positions are half a turn apart');
            // Turned by hand and chosen again: back in the exact position.
            const at = await page.locator('.vci-coordinateScale .vci-grip:visible').first().boundingBox(), body = await page.locator('.vci-coordinateScale .vci-body').boundingBox();
            await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2); await page.mouse.down(); await page.mouse.move(body.x + body.width / 2, body.y + 4, { steps: 5 }); await page.mouse.up();
            assert.notEqual((await kept()).rotation, exact.corner, 'turned by hand');
            await page.locator('[data-rwm="methods"]:not(#rwm-methods *)').click();
            await menu.locator('[data-rwm="method:corner"]').click();
            // The saved angle is counted from geographic north at the instrument, so a pixel elsewhere changes its last digits.
            assert.ok(Math.abs((await kept()).rotation - exact.corner) < 1e-5, name + ': exact again');
            await tool.click();
            assert.ok(!await shown() && !await menu.isVisible(), 'the button puts the scale away');
            assert.deepEqual((({ answers, violations }) => ({ answers, violations }))(await work(page)), (({ answers, violations }) => ({ answers, violations }))(before));
            await context.close();
        }
        console.log('methods: OK');
    };

    // A slow or silent map server: the engine shows it, once, with a way to try again. The printed grid of a map is explained,
    // the digits of the grid stay at every zoom.
    const loading = async () => {
        const map = structuredClone(example); map.online.layerId = 'topo50';
        const task = await publishTask(browser, dir, { cfg: { limit: 0 }, patch: online({ m: map, h: sha256(JSON.stringify(map)) }) });
        for (const view of [PC, PHONE]) {
            const { page, context } = await start(task, view);
            await mapReady(page);
            if (!await real(page)) { console.log('loading: skipped, the stand-in engine loads no tiles'); return context.close(); }
            let mode = 'slow'; const held = [];
            await context.route(url => url.origin !== new URL(BASE).origin, route => mode === 'slow' ? void held.push(route) : mode === 'fail' ? route.abort() : route.fallback());
            if (view === PHONE) await go(page, 'map');
            const status = page.locator('.vce-status'), own = page.locator('#rwm-note');
            await page.locator('#rwm-layer').selectOption('ortho');
            await status.filter({ hasText: 'Ielādē karti' }).waitFor();
            mode = 'fail'; for (const route of held.splice(0)) await route.abort();
            await page.locator('.vce-status.is-failed').waitFor();
            assert.equal(await own.isVisible(), false, 'one message, not two');
            mode = 'slow'; await status.getByRole('button', { name: 'Mēģināt vēlreiz' }).click();
            await status.filter({ hasText: 'Ielādē karti' }).waitFor();
            mode = 'ok'; for (const route of held.splice(0)) await route.fallback();
            await status.waitFor({ state: 'hidden' });
            // The printed grid: said when the drawn grid is hidden on such a map, gone when it no longer matters.
            await page.locator('#rwm-layer').selectOption('topo50');
            await page.locator('[data-rwm=grid]').click();
            await own.filter({ hasText: 'iedrukāts LKS-92' }).waitFor();
            await page.locator('#rwm-layer').selectOption('ortho');
            assert.equal(await own.isVisible(), false, 'this map has no printed grid');
            await page.locator('[data-rwm=grid]').click();
            for (let i = 0; i < 16; i++) {
                await page.waitForTimeout(350);
                const digits = await page.locator('.vce-grid-labels').allInnerTexts();
                assert.match(digits.join(' '), /\d/, 'digits at ' + await page.locator('#rwm-screen-scale').innerText());
                if (await page.evaluate(() => document.querySelector('.leaflet-control-zoom-in').classList.contains('leaflet-disabled'))) break;
                await page.evaluate(() => document.querySelector('.leaflet-control-zoom-in').click());
            }
            await context.close();
        }
        console.log('loading: OK');
    };

    // A simulated training grid: the map, the instruments and the task say the same scale, and data that do not match are refused.
    const simulated = async () => {
        const map = structuredClone(require('../docs/routemap/examples/published-participant-simulated.json')), sim = { scale: 25000, realScale: 5000 };
        map.online.layerId = 'ortho';
        const other = structuredClone(map); other.online.grid.simulation.realScale = 10000;
        const plain = structuredClone(example); plain.online.layerId = map.online.layerId;
        const patch = (m, extra) => ({ ...online({ s: 25000, m, id: m.id, h: sha256(JSON.stringify(m)) }), ...extra });
        // Keeps the map the panel made and offers one more map type with the real grid printed in it.
        const spy = (context, old) => context.addInitScript(old => {
            let engine; Object.defineProperty(window, 'mapEngine', { configurable: true, get: () => engine, set(value) {
                engine = { ...value, ...(old && { simulations: undefined }), layers: () => [...value.layers(), { ...value.layers()[0], id: 'printed', title: 'Ar iedrukātu režģi', printedGrid: { type: 'lks92' } }],
                    createMap(element, options) { return window.made = value.createMap(element, options); } };
            } });
        }, old);
        const begin = async (m, extra, view = PC, old = false) => {
            const task = await publishTask(browser, dir, { cfg: { limit: 0 }, patch: patch(m, extra) }), { context } = await serve(browser, dir, view);
            await spy(context, old); const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message));
            await page.goto(BASE + 'routewrite/' + task.link.slice(task.link.indexOf('#'))); await ready(page); await finishTutorial(page); await fillPerson(page);
            return { page, context };
        };
        for (const view of [PC, PHONE]) {
            const { page, context } = await begin(map, { sim }, view);
            if (view === PHONE) await go(page, 'map');
            await mapReady(page);
            assert.equal((await page.locator('#rwm-system').innerText()).replace(/\s+/g, ' '), 'Simulēts mācību režģis 1:25 000 1 km kartē = 200 m dabā');
            const grid = () => page.evaluate(() => made.project().grid), known = !await real(page); // only the stand-in tells what it was given
            if (known) assert.deepEqual(await grid(), map.online.grid);
            await page.locator('[data-rwm=grid]').click();
            if (known) assert.deepEqual(await grid(), { type: 'none', simulation: map.online.grid.simulation }, 'the instruments keep their scale without the drawn grid');
            await page.locator('[data-rwm=grid]').click();
            if (known) assert.deepEqual(await grid(), map.online.grid);
            assert.equal(await page.locator('#rwm-layer option[value=printed]').count(), 0, 'no map with the real grid printed in it');
            if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/simmap-' + (view === PC ? 'pc' : 'ph') + '.png' });
            await context.close();
        }
        // With the real engine: invented numbers, and every instrument belongs to the simulated kilometre (200 m of ground).
        const check = await begin(map, { sim }); await mapReady(check.page);
        if (await real(check.page)) {
            const same = structuredClone(map); same.v = 1; same.online.grid = { type: 'lks92', stepM: 1000 };
            const normal = await begin(same, {}); await mapReady(normal.page);
            const measured = async page => {
                for (const id of ['compass', 'ruler', 'coordinateScale']) await press(page, id);
                // A quick second press can be lost while the map still moves, so every step is waited for.
                const at = () => page.locator('#rwm-screen-scale').innerText();
                for (let i = 0; i < 3; i++) { const was = await at(); await page.locator('#rwm-canvas .leaflet-control-zoom-in').click(); await page.waitForFunction(was => document.getElementById('rwm-screen-scale').innerText !== was && !document.querySelector('.leaflet-zoom-anim'), was); await page.waitForTimeout(400); }
                return page.evaluate(() => {
                    const box = q => document.querySelector(q).getBoundingClientRect(), points = [...document.querySelectorAll('#rwm-canvas .leaflet-marker-pane > *')].map(e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
                    const lines = side => [...document.querySelectorAll('.vce-grid-labels .' + side + ':not([data-arrow])')].map(e => [+e.textContent, parseFloat(side === 'is-east' ? e.style.left : e.style.top)]);
                    const top = box('.vce-grid-labels').y;
                    return { from: points[0][1] - top, apart: Math.hypot(points[0][0] - points[5][0], points[0][1] - points[5][1]), compass: box('.vci-compass-base').width, ruler: box('.vci-ruler .vci-body').width, scale: box('.vci-coordinateScale .vci-image').width, east: lines('is-east'), north: lines('is-north') };
                });
            };
            const drawn = await measured(check.page), usual = await measured(normal.page);
            // The first view can differ by a quarter of a zoom step, so sizes are taken against the distance between two points.
            for (const id of ['ruler', 'scale']) assert.ok(Math.abs(usual[id] / usual.apart / (drawn[id] / drawn.apart) - 5) < .02, id + ': ' + [usual[id], usual.apart, drawn[id], drawn.apart]);
            // The line of 312 km north is called 20 and that of 506 km east is called 10; every number is 200 m further.
            const metres = await check.page.evaluate(m => { const project = routeMapParticipant.toProject(m), points = project.points.map(p => mapEngine.placeToGrid(project, p.pos, 'lks92')); return Math.hypot(points[0].e - points[5].e, points[0].n - points[5].n); }, map);
            for (const side of ['east', 'north']) {
                const [a, b] = drawn[side]; assert.ok(b, side + ' numbers: ' + JSON.stringify(drawn[side]));
                assert.ok(Math.abs(Math.abs((b[1] - a[1]) / (b[0] - a[0])) / (200 * drawn.apart / metres) - 1) < .01, side + ': one simulated kilometre is 200 m');
            }
            const line313 = usual.north.find(([n]) => n === 313), line25 = drawn.north.find(([n]) => n === 25);
            assert.ok(line313 && line25 && Math.abs((line313[1] - usual.from) / usual.apart - (line25[1] - drawn.from) / drawn.apart) < .002, '313 km north is called 25');
            assert.equal(await check.page.locator('.vce-simulated:visible').count(), 0, 'one mark, not two');
            if (process.env.SHOTS) await check.page.screenshot({ path: process.env.SHOTS + '/simmap-tools.png' });
            await normal.context.close();
        }
        await check.context.close();
        // An engine that knows no simulation would draw the real numbers: the map is refused.
        const old = await begin(map, { sim }, PC, true);
        await old.page.locator('#rwm-message', { hasText: 'jaunāku programmas versiju' }).waitFor(); await old.context.close();
        // The same map without a simulation still has every map type.
        const usual = await begin(plain, {}); await mapReady(usual.page);
        assert.equal(await usual.page.locator('#rwm-layer option[value=printed]').count(), 1);
        await usual.context.close();
        for (const [m, extra, at] of [[map, {}, 'only the map'], [plain, { sim }, 'only the task'], [other, { sim }, 'another scale']]) {
            const { page, context } = await begin(m, extra);
            await page.locator('#rwm-message', { hasText: 'neatbilst šim uzdevumam' }).waitFor();
            assert.equal(await page.evaluate(() => typeof made), 'undefined', at + ': nothing is drawn');
            await context.close();
        }
        console.log('simulated: OK');
    };

    // Who chooses the scale of the coordinate reader: mp.r. A wrong choice is drawn and measures as chosen; nothing is corrected.
    const reader = async () => {
        const ALL = ['coordinateScale'], open = async (r, screen = PC) => {
            const task = await publishTask(browser, dir, { cfg: { limit: 0, strict: true }, patch: online({ t: ALL, s: 25000, ...(r && { r }) }) }), { page, context } = await start(task, screen);
            if (screen !== PC) await go(page, 'map');
            await mapReady(page);
            return { page, context };
        };
        const first = await open(null);
        if (!await real(first.page) || !await first.page.evaluate(() => !!mapEngine.scales)) { console.log('reader: skipped, the engine has none'); return first.context.close(); }
        const pick = page => page.locator('#rwm-reader'), tool = page => page.locator('[data-rwm="tool:coordinateScale"]'), note = page => page.locator('#rwm-note');
        // Edge of the drawn reader in metres on the ground, from its place on the map; the drawing itself says which reader it is.
        const drawn = page => page.evaluate(() => { const el = document.querySelector('.vci-coordinateScale'); return el && getComputedStyle(el).display !== 'none' && el.getClientRects().length ? { width: el.getBoundingClientRect().width, text: el.textContent.replace(/\s+/g, ' ') } : null; });
        const show = async page => { await tool(page).click(); await page.locator('[data-rwm="method:corner"]').click(); await page.waitForTimeout(150); return drawn(page); };
        // The tasks do not depend on each other, so they are opened side by side.
        const [fixed, list, once, typed, phone] = await Promise.all([open({ m: 'fixed', a: [50000] }), open({ m: 'list', a: [25000, 100000, { id: 'mine', name: 'Mans', scale: 40000, rangeM: 1000, divisionM: 50 }] }),
            open({ m: 'list', a: [25000, 50000], x: 0 }), open({ m: 'manual', w: 1 }), open({ m: 'manual' }, PHONE)]);
        // A task without a rule: no choice, the reader fits the kilometre square as before.
        assert.equal(await pick(first.page).count(), 0);
        const plain = await show(first.page);
        await first.context.close();
        // Set by the instructor, also when it does not fit: twice the scale, twice the edge.
        assert.equal(await pick(fixed.page).count(), 0);
        assert.match(await fixed.page.locator('#rwm-reader-fixed').innerText(), /1:50 000/);
        const big = await show(fixed.page);
        assert.match(big.text, /1:50 000/);
        assert.ok(Math.abs(big.width / plain.width - 2) < 0.02 || Math.abs(big.width / plain.width - 1) < 0.02, JSON.stringify([plain, big]));
        await fixed.context.close();
        // From a list: closed until chosen, the wrong one stays wrong and nothing is said; a value outside the list from the tab's memory does not count.
        const before = await work(list.page);
        assert.deepEqual(await pick(list.page).locator('option:not([disabled])').allInnerTexts(), ['1:25 000', '1:100 000', 'Mans · 1:40 000']);
        await tool(list.page).click();
        assert.match(await note(list.page).innerText(), /Vispirms/);
        assert.equal(await drawn(list.page), null);
        await pick(list.page).selectOption({ index: 2 });
        const wrong = await show(list.page);
        assert.match(wrong.text, /1:100 000/);
        if (process.env.SHOTS) await list.page.screenshot({ path: process.env.SHOTS + '/reader-pc.png' });
        assert.ok(!await note(list.page).isVisible(), 'no hint about a wrong choice');
        await pick(list.page).selectOption({ index: 1 });
        const right = await drawn(list.page);
        assert.match(right.text, /1:25 000/);
        assert.deepEqual(await work(list.page), before, 'the choice is not an incident and changes no answer');
        // Written before the page starts: a save of the page being closed could otherwise put the old choice back.
        await list.page.addInitScript(key => { const k = Object.keys(sessionStorage).find(x => x.startsWith(key)), ui = k && JSON.parse(sessionStorage.getItem(k)); if (ui) { ui.reader = 'r50000'; sessionStorage.setItem(k, JSON.stringify(ui)); } }, SAVED);
        await list.page.reload(); await ready(list.page); await mapReady(list.page);
        assert.equal(await pick(list.page).inputValue(), '', 'not on the list');
        assert.equal(await drawn(list.page), null, 'closed until chosen again');
        await list.context.close();
        // Chosen once: after the reader was opened the scale is locked, also after a reload.
        await pick(once.page).selectOption({ index: 2 }); await pick(once.page).selectOption({ index: 1 });
        await show(once.page);
        assert.equal(await pick(once.page).count(), 0);
        assert.match(await once.page.locator('#rwm-reader-fixed').innerText(), /1:25 000/);
        await once.page.reload(); await ready(once.page); await mapReady(once.page);
        assert.equal(await pick(once.page).count(), 0);
        await once.context.close();
        // Typed by the participant, with help: the note does not name the right scale.
        const type = async text => { await pick(typed.page).fill(text); await pick(typed.page).press('Enter'); await pick(typed.page).blur(); };
        await type('abc');
        assert.match(await note(typed.page).innerText(), /veselu skaitli/);
        await type('1:70 000');
        assert.match(await note(typed.page).innerText(), /neatbilst/);
        assert.doesNotMatch(await note(typed.page).innerText(), /\d/);
        assert.match((await show(typed.page)).text, /1:70 000/);
        await typed.context.close();
        assert.ok(await pick(phone.page).isVisible() && await phone.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await pick(phone.page).fill('25000'); await pick(phone.page).blur();
        assert.match((await show(phone.page)).text, /1:25 000/);
        if (process.env.SHOTS) await phone.page.screenshot({ path: process.env.SHOTS + '/reader-phone.png' });
        await phone.context.close();
        console.log('reader: OK');
    };

    // The look of the reader and the ruler is the participant's own: colours and transparency, never the size. It stays on the device.
    const look = async () => {
        const task = await publishTask(browser, dir, { cfg: { limit: 0, strict: true }, patch: online() });
        for (const [name, screen] of [['computer', PC], ['phone', PHONE]]) {
            const { page, context } = await start(task, screen);
            if (screen !== PC) await go(page, 'map');
            await mapReady(page);
            if (!await page.evaluate(() => !!mapEngine.createLookPanel)) { console.log('look: skipped, the engine has none'); return context.close(); }
            const open = page.locator('[data-rwm="look"]').first(), box = page.locator('#rwm-look'), before = await work(page);
            assert.equal(await open.count(), 0, 'nothing to change before an instrument is open');
            await press(page, 'coordinateScale');
            const seen = id => page.evaluate(id => { const el = document.querySelector('.vci-' + id), css = q => getComputedStyle(el.querySelector(q)); const r = el.querySelector('.vci-body').getBoundingClientRect(); return { fill: css('.vci-look-body').fill, ink: css('.vci-look-ink').fill, edge: css('.vci-look-ink').stroke, axis: css('.vci-look-axis').stroke, ticks: css('.vci-look-ticks').stroke, size: [r.x, r.y, r.width, r.height] }; }, id);
            const usual = await seen('coordinateScale');
            assert.deepEqual([usual.fill, usual.ink, usual.ticks, usual.axis], ['rgba(14, 22, 28, 0.26)', 'rgb(255, 255, 255)', 'rgb(255, 255, 255)', 'rgb(255, 59, 48)']);
            await open.click();
            assert.ok(await box.isVisible() && await box.evaluate(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }), name);
            await box.locator('input[type=range]').fill('50');
            await box.getByRole('group', { name: 'Ciparu un iedaļu krāsa' }).getByRole('button', { name: 'Dzeltena' }).click();
            if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/look-' + name + '.png' });
            await box.getByRole('group', { name: 'Kontūras krāsa' }).locator('input[type=color]').fill('#ffe066');
            assert.match(await box.locator('.vci-look-note[role=status]').innerText(), /grūti izlasīt/);
            await box.getByRole('group', { name: 'Kontūras krāsa' }).locator('input[type=color]').fill('#102a43');
            assert.equal(await box.locator('.vci-look-note[role=status]').innerText(), '');
            const mine = await seen('coordinateScale');
            assert.deepEqual([mine.fill, mine.ink, mine.ticks, mine.edge, mine.axis], ['rgba(14, 22, 28, 0.5)', 'rgb(255, 212, 59)', 'rgb(255, 212, 59)', 'rgb(16, 42, 67)', 'rgb(255, 59, 48)']);
            assert.deepEqual(mine.size, usual.size, 'the size and the place stay');
            await box.getByRole('button', { name: 'Aizvērt' }).click();
            // The ruler has a look of its own.
            await press(page, 'ruler');
            assert.equal((await seen('ruler')).ink, 'rgb(255, 255, 255)');
            await open.click(); await box.getByRole('button', { name: 'Lineāls' }).click();
            await box.getByRole('group', { name: 'Ciparu un iedaļu krāsa' }).getByRole('button', { name: 'Zaļgana' }).click();
            await page.keyboard.press('Escape'); assert.ok(!await box.isVisible());
            assert.deepEqual([(await seen('ruler')).ink, (await seen('coordinateScale')).ink], ['rgb(99, 230, 190)', 'rgb(255, 212, 59)']);
            assert.deepEqual(await work(page), before, 'no incident, no changed answer');
            // After a reload it is as it was left; the usual look comes back with one button.
            await page.reload(); await ready(page); await mapReady(page);
            assert.deepEqual([(await seen('ruler')).ink, (await seen('coordinateScale')).fill], ['rgb(99, 230, 190)', 'rgba(14, 22, 28, 0.5)']);
            await open.click(); await box.getByRole('button', { name: 'Atjaunot parasto izskatu' }).click();
            assert.deepEqual((await seen('coordinateScale')).fill, usual.fill);
            // The compass: the kind of the dial, the unit and how often there is a number; it stays where it was turned.
            await box.getByRole('button', { name: 'Aizvērt' }).click();
            for (const id of ['coordinateScale', 'ruler']) await press(page, id);
            await press(page, 'compass');
            const dial = () => page.evaluate(() => ({ texts: [...document.querySelectorAll('.vci-compass .vci-compass-digits text')].map(e => e.textContent), ring: document.querySelector('.vci-compass .vci-compass-ring').getAttribute('stroke'), north: document.querySelector('.vci-compass .vci-compass-north path:last-child').getAttribute('stroke') }));
            const placed = async () => { const { rotation, dial, size, at } = (await saved(page)).tools.compass; return { rotation, dial, size, at }; }, was = await placed(), first = await dial();
            assert.deepEqual([first.texts.length, first.texts[1], first.ring, first.north], [18, '20', '#0e161c', '#e8130c']);
            await open.click();
            assert.ok(await box.evaluate(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && b.scrollWidth <= b.clientWidth; }), name + ': compass panel');
            if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/look-compass-' + name + '.png' });
            await box.getByRole('button', { name: 'Gaišs gredzens' }).click();
            await box.getByRole('button', { name: 'Milēmas (6400)' }).click();
            await box.getByRole('button', { name: '800', exact: true }).click();
            await box.getByRole('group', { name: 'Bultu krāsa' }).getByRole('button', { name: 'Melna' }).click();
            const own = await dial();
            assert.deepEqual([own.texts, own.ring, own.north], [['0', '800', '1600', '2400', '3200', '4000', '4800', '5600'], '#ffffff', '#0e161c']);
            if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/look-compass-own-' + name + '.png' });
            assert.deepEqual(await placed(), was, 'the compass stays where it was');
            await page.reload(); await ready(page); await mapReady(page);
            assert.deepEqual(await dial(), own, 'after a reload');
            await open.click(); await box.getByRole('button', { name: 'Atjaunot parasto izskatu' }).click();
            assert.deepEqual(await dial(), first);
            await box.getByRole('button', { name: 'Aizvērt' }).click();
            // The needle belongs to the grid: it points to grid north however the base and the dial are turned.
            const needle = () => page.evaluate(() => { const m = new DOMMatrix(getComputedStyle(document.querySelector('.vci-compass-needle')).transform); return Math.round(Math.atan2(m.b, m.a) * 1800 / Math.PI) / 10; });
            const turned = () => page.evaluate(() => document.querySelector('.vci-compass-inner').style.transform), north = await needle(), unturned = await turned();
            await page.locator('.vci-compass .vci-body').focus(); for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
            assert.notEqual(await turned(), unturned); assert.equal(await needle(), north, 'the needle stays on the north of the grid');
            await press(page, 'compass');
            // The protractor has the same panel and a colour of its own for the cross.
            await press(page, 'protractor'); await open.click();
            await box.getByRole('group', { name: 'Krusta un bultas krāsa' }).getByRole('button', { name: 'Melna' }).click();
            await box.getByRole('group', { name: 'Ciparu un iedaļu krāsa' }).getByRole('button', { name: 'Dzeltena' }).click();
            assert.deepEqual(await page.evaluate(() => ['.vci-look-line', '.vci-look-ticks'].map(q => getComputedStyle(document.querySelector('.vci-protractor ' + q)).stroke)), ['rgb(14, 22, 28)', 'rgb(255, 212, 59)']);
            if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/look-protractor-' + name + '.png' });
            await context.close();
        }
        console.log('look: OK');
    };

    const parts = { look, reader, simulated, loading, frame, orient, permissions, methods, glide, fingers, instruments, computer, phone, limited, file, offline }, wanted = process.argv.slice(3);
    try {
        const run = list => Promise.allSettled(list.map(([name, part]) => part().catch(e => { console.error(name + ': FAILED', e); throw e; })));
        const chosen = Object.entries(parts).filter(([name]) => !wanted.length || wanted.includes(name));
        // `glide` looks at the middle of a quarter-second movement, so it runs after the others, not beside eleven browsers.
        const done = [...await run(chosen.filter(([name]) => name !== 'glide')), ...await run(chosen.filter(([name]) => name === 'glide'))];
        assert.ok(done.every(r => r.status === 'fulfilled'));
        assert.deepEqual(errors, []);
        console.log('write-map-panel: OK');
    } finally { await browser.close(); }
}
main(process.argv[2]).catch(error => { console.error(error.message); process.exit(1); });
