'use strict';
// RouteWrite: the boot screen between the confirmed start and the work, the compass notice and the keyboard-only focus frame.
// node tests/write-start-boot.cjs <build with ROUTE_MAP=1 and an engine>   Synthetic data only.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { BASE, serve, ready, publishTask, fillPerson, launch } = require('./write-map-lib.cjs');
const example = structuredClone(require('../docs/routemap/examples/published-participant.json'));
example.online.layerId = 'topo50';

const SIZES = { computer: { viewport: { width: 1366, height: 768 } }, tablet: { viewport: { width: 820, height: 1180 }, hasTouch: true }, phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } };

async function main(dir) {
    const browser = await launch(), errors = [], shots = process.env.SHOTS;
    try {
        const hash = crypto.createHash('sha256').update(JSON.stringify(example)).digest('hex');
        const mp = { id: example.id, h: hash, t: ['compass', 'coordinateScale', 'ruler', 'protractor'], c: { zoom: true, pan: true, grid: true }, s: 25000, m: example };
        const task = await publishTask(browser, dir, { cfg: { limit: 30, strict: true }, patch: { mp, alarm: 0 } });
        const plain = await publishTask(browser, dir, { cfg: { limit: 30, strict: true }, patch: { alarm: 0 } });
        const open = async (task, options) => {
            const { context } = await serve(browser, dir, options), page = await context.newPage();
            page.on('pageerror', e => errors.push(e.message));
            // Everything that is painted from the start on: is the boot screen up, and what is seen when it goes.
            await page.goto(BASE + 'routewrite/' + task.link.slice(task.link.indexOf('#'))); await ready(page);
            await page.evaluate(() => {
                for (let s = 0; s < 30 && tutorialStep < tutorialSteps().length - 1; s++) { tutorialSolve(); tutorialNext(); }
                tutorialAgree = true; tutorialCalcOpened = true; render();
                window.seen = [];
                const look = () => {
                    const boot = !!document.getElementById('route-work-boot')?.checkVisibility(), canvas = document.getElementById('rwm-canvas');
                    const tiles = [...canvas?.querySelectorAll('.leaflet-tile') || []], covered = !!document.querySelector('#rwm-message:not([hidden])');
                    const map = !!canvas?.checkVisibility({ visibilityProperty: true }) && !covered;
                    seen.push({ boot, tutorial: !tutorialDone, half: !boot && map && window.mapEngine?.version !== 'stub' && (!tiles.length || tiles.some(t => !t.classList.contains('leaflet-tile-loaded'))), early: !boot && covered && !!document.querySelector('#rwm-tools .rwm-btn') });
                    window.looking = requestAnimationFrame(look);
                };
                look();
            });
            return { page, context };
        };
        const begin = page => page.locator('[data-a=tutorialNext]').click();
        const gone = page => page.waitForFunction(() => tutorialDone && !document.getElementById('route-work-boot'));
        for (const [name, options] of Object.entries(SIZES)) {
            // Slow tiles: the map must still come up in one piece.
            const { page, context } = await open(task, { ...options, colorScheme: name === 'tablet' ? 'dark' : 'light' });
            await context.route(url => new URL(url).origin !== new URL(BASE).origin, async route => { await new Promise(done => setTimeout(done, 700)); await route.fallback(); });
            await page.evaluate(() => { name = 'Anna Testa'; studentGroup = 'Grupa A'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; });
            await begin(page);
            await page.locator('#route-work-boot').waitFor();
            if (shots) { await page.waitForTimeout(500); await page.screenshot({ path: `${shots}/boot-${name}.png` }); }
            const startedFirst = await page.evaluate(() => startedAt);
            await gone(page);
            const frames = await page.evaluate(() => { cancelAnimationFrame(looking); return seen; }), first = frames.findIndex(f => f.boot);
            assert.ok(frames.slice(0, first).every(f => f.tutorial), name + ': nothing between the tutorial and the boot screen');
            assert.ok(!frames.some(f => f.half || f.early), name + ': no half-made map or tools');
            assert.equal(frames.slice(first).filter((f, i, all) => i && f.boot && !all[i - 1].boot).length, 0, name + ': the boot screen does not flicker');
            const after = await page.evaluate(() => ({ startedAt, done: events.filter(e => /Pamācība izpildīta/.test(e.type)).length, violationCount, leaveCount, locked: lockedUntil > Date.now() }));
            assert.deepEqual([after.startedAt, after.done, after.violationCount, after.leaveCount, after.locked], [startedFirst, 1, 0, 0, false], name + ': started once and no incident');

            // The stand-in engine of the CI build draws no tiles and has no instruments: the rest needs the real engine.
            if (await page.evaluate(() => mapEngine.version === 'stub')) { await context.close(); console.log(name + ': start OK; compass skipped, the stand-in engine has no instruments'); continue; }

            // The compass notice: every time, at the top in the middle, 7 seconds, and presses go through it.
            if (name !== 'computer') await page.locator('[data-rwm="view:map"]:visible').first().click();
            const compass = page.locator('[data-rwm="tool:compass"]'), notice = page.locator('#rwm-compass-notice');
            for (let time = 0; time < 2; time++) {
                await compass.click(); await notice.waitFor();
                const at = Date.now();
                await page.waitForTimeout(400); // it slides in
                const place = await page.evaluate(() => {
                    const r = document.getElementById('rwm-compass-notice').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
                    return { off: Math.abs(x - innerWidth / 2), top: r.top / innerHeight, inside: r.left >= 0 && r.right <= innerWidth, through: !document.elementFromPoint(x, y).closest('#rwm-compass-notice'),
                        tools: document.getElementById('rwm-tools').getBoundingClientRect().bottom <= r.top, old: document.getElementById('rwm-scale').checkVisibility(), text: document.getElementById('rwm-compass-notice').textContent };
                });
                assert.ok(place.off < 2 && place.top < .3 && place.inside && place.through && place.tools && !place.old, name + ': ' + JSON.stringify(place));
                assert.match(place.text, /^Kompasa malas mēri der tikai kartes mērogā\./);
                if (shots && !time) { await page.waitForTimeout(300); await page.screenshot({ path: `${shots}/notice-${name}.png` }); }
                if (!time) { await page.waitForTimeout(Math.max(0, 6300 - (Date.now() - at))); assert.equal(await notice.count(), 1, 'still there after 6.3 s'); await notice.waitFor({ state: 'detached', timeout: 2000 }); }
                await compass.click();
                assert.equal(await notice.count(), 0, 'closing the compass takes the notice away');
            }
            // The blue frame: after typing an answer the compass is taken with the mouse and has no frame; from the keyboard it has one.
            if (name === 'computer') {
                await compass.click();
                await page.locator('#main input[data-field-entry]:visible').first().pressSequentially('0653');
                const spot = await page.evaluate(() => { const r = document.querySelector('.vci-compass-base').getBoundingClientRect(); for (let y = r.bottom - 8; y > r.top; y -= 6) for (let x = r.left + 8; x < r.right; x += 6) if (document.elementFromPoint(x, y)?.matches('.vci-compass-base')) return [x, y]; });
                const frame = () => page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
                await page.mouse.move(...spot); await page.mouse.down(); await page.mouse.move(spot[0] + 20, spot[1] - 20, { steps: 4 });
                assert.equal(await frame(), 'none'); await page.mouse.up(); assert.equal(await frame(), 'none');
                if (shots) await page.screenshot({ path: `${shots}/frame.png` });
                // The same for the map itself.
                await page.locator('#main input[data-field-entry]:visible').first().pressSequentially('2');
                const box = await page.locator('#rwm-canvas').boundingBox();
                await page.mouse.click(box.x + 14, box.y + box.height - 60);
                assert.ok(await page.evaluate(() => document.activeElement === document.body || getComputedStyle(document.activeElement).outlineStyle === 'none'), 'no frame around the map');
                await page.keyboard.press('Tab');
                assert.notEqual(await frame(), 'none', 'the keyboard still shows where it is');
            }
            await context.close();
            console.log(name + ': OK');
        }
        { // A task without a map has the same short boot screen; without a name the name comes after it.
            const { page, context } = await open(plain, SIZES.phone), at = Date.now();
            await begin(page); await page.locator('#route-work-boot').waitFor(); await gone(page);
            assert.ok(Date.now() - at < 4000);
            assert.ok(await page.evaluate(() => startedAt > 0 && !!whoError()));
            await context.close(); console.log('without a map: OK');
        }
        { // A dead map server does not hold the work back.
            const { page, context } = await open(task, SIZES.computer);
            await context.route(url => new URL(url).origin !== new URL(BASE).origin, () => {});
            await begin(page); await gone(page); await fillPerson(page);
            const at = Date.now();
            await page.locator('#rwm-tools .rwm-btn').first().waitFor();
            assert.ok(Date.now() - at < 7000);
            await context.close(); console.log('dead server: OK');
        }
        assert.deepEqual(errors, []);
        console.log('write-start-boot: OK');
    } finally { await browser.close(); }
}
main(process.argv[2]).catch(error => { console.error(error); process.exit(1); });
