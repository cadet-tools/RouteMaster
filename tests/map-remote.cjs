'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { run } = require('./map-flow.cjs');

// The whole remote path (tests/remote-flow.cjs, imitated server) with a digital online map, and the task QR with that map.
// The site must be built with ROUTE_MAP=1 and an engine.
const published = JSON.parse(fs.readFileSync(path.join(__dirname, '../docs/routemap/examples/published-instructor.json'), 'utf8'));
const project = JSON.parse(fs.readFileSync(path.join(__dirname, '../docs/routemap/examples/project.json'), 'utf8'));

// A second route on the same map belongs to another group and must not reach this group's participants.
published.snapshot.routes.push({ ...published.snapshot.routes[0], id: 'rt-other', name: 'Citas grupas maršruts', pointIds: published.snapshot.routes[0].pointIds.slice(0, 3).reverse() });

module.exports = async ({ browser, site }) => {
    let opened = false;
    const sent = [], watch = page => page.context().on('request', r => { if (!r.url().startsWith(site)) sent.push(r.url() + (r.postData() || '')); });
    await require('./remote-flow.cjs')({ browser, site, extra: {
        async card(page) {
            watch(page);
            await page.evaluate(map => {
                routeSuite.write('map-pub:' + map.id, map);
                activeRecord().mapLink = { projectId: map.projectId, projectRevision: map.projectRevision, routeId: map.snapshot.routes[0].id, publishedMapId: map.id, calc: { grid: 'lks92', digits: 8, exact: { points: [{ id: 'p1', e: 506531.7654321, n: 313071.7654321 }], legs: [{ angle: 79.7654321, distance: 490.7654321 }] } } };
                activeRecord().mapUse = { mode: 'digital', tools: ['compass'], controls: { zoom: true, pan: true }, show: { points: true, names: true, route: true, grid: true } };
                saveWorkspace(); render();
            }, published);
        },
        async work(learner, teacher, shortUrl) {
            // The exact values stay on the leader's device: not in the task, not on the participant's device.
            assert.ok(await teacher.evaluate(() => JSON.stringify(activeRecord().mapLink).includes('7654321')));
            const held = await learner.evaluate(() => JSON.stringify([publicTask, { ...localStorage }, { ...sessionStorage }]) + location.href);
            assert.ok(!/7654321|mapLink|"exact"/.test(held));
            assert.equal(await learner.evaluate(() => publicTask.mp.m.routes.length), 1, 'only the route of this card');
            watch(learner);
            await learner.evaluate(() => { name = 'Rūta Bērziņa'; studentGroup = 'Plūsma B'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; saveDraft(true); render(); });
            await learner.locator('#rwm-tabs [data-rwm="view:map"]').click();
            await learner.locator('#rwm-canvas :visible').first().waitFor();
            assert.equal(await learner.locator('#rwm-message').isVisible(), false);
            await learner.locator('#rwm-tabs [data-rwm="view:card"]').click();
            // The leader moves the points and publishes the next version while the remote work goes on.
            const second = await teacher.evaluate(([project, id]) => {
                const store = routeMapStore.create({ storage: localStorage }), before = localStorage.getItem('route-suite:v1:map-pub:' + id);
                store.importProject(project);
                const changed = store.get(project.id);
                for (const point of changed.points) point.pos.lat += .002;
                store.save(changed);
                const next = store.publish(project.id);
                return { id: next.id, number: next.number, same: localStorage.getItem('route-suite:v1:map-pub:' + id) === before };
            }, [project, published.id]);
            assert.ok(second.number > published.number && second.id !== published.id && second.same);
            // Another participant with the same short link still gets the first version, and so does this one after a reload.
            const given = await learner.evaluate(() => JSON.stringify(publicTask.mp));
            const late = await learner.context().newPage();
            await late.goto(shortUrl);
            await late.waitForFunction(() => typeof publicTask !== 'undefined' && !!publicTask?.mp, null, { timeout: 30000 });
            assert.equal(await late.evaluate(() => JSON.stringify(publicTask.mp)), given);
            assert.deepEqual(await late.evaluate(async () => { const { data } = await routeTaskMap.load(publicTask); return data.id; }), published.id);
            await late.close();
            // The QR of this task is read back by the reader RouteWrite itself uses, also from a small blurred picture.
            const link = await learner.evaluate(() => location.href);
            await learner.addScriptTag({ url: site + 'routewrite/js/vendor/jsQR.js' });
            const read = await learner.evaluate(text => {
                const code = document.createElement('canvas'); drawQR(text, code);
                const q = new QRlib.QRCode(-1, QRlib.L); q.addData(text); q.make();
                const at = perModule => {
                    const small = document.createElement('canvas'), side = Math.round((q.getModuleCount() + 8) * perModule);
                    small.width = small.height = side;
                    const c = small.getContext('2d'); c.imageSmoothingQuality = 'high'; c.filter = 'blur(.6px)'; c.drawImage(code, 0, 0, side, side);
                    return jsQR(c.getImageData(0, 0, side, side).data, side, side)?.data === text;
                };
                return { modules: q.getModuleCount(), full: at(4), small: at(3) };
            }, link);
            console.log('task QR with the map: ' + link.length + ' characters, ' + read.modules + ' modules');
            assert.deepEqual([read.full, read.small], [true, true]);
            opened = true;
        }
    } });
    assert.ok(opened);
    // Nor is it sent to any server while the task is registered, given out, done and received.
    assert.ok(sent.some(text => text.startsWith('https://script.google.com/')), 'the server was used');
    assert.ok(!sent.some(text => /7654321|mapLink|"exact"/.test(text)));
    console.log('map-remote: OK');
};
if (require.main === module) run(module.exports);
