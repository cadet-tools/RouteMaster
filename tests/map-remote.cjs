'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { run } = require('./map-flow.cjs');

// The whole remote path (tests/remote-flow.cjs, imitated server) with a digital online map, and the task QR with that map.
// The site must be built with ROUTE_MAP=1 and an engine.
const published = JSON.parse(fs.readFileSync(path.join(__dirname, '../docs/routemap/examples/published-instructor.json'), 'utf8'));

module.exports = async ({ browser, site }) => {
    let opened = false;
    await require('./remote-flow.cjs')({ browser, site, extra: {
        async card(page) {
            await page.evaluate(map => {
                routeSuite.write('map-pub:' + map.id, map);
                activeRecord().mapLink = { projectId: map.projectId, projectRevision: map.projectRevision, routeId: map.snapshot.routes[0].id, publishedMapId: map.id, calc: null };
                activeRecord().mapUse = { mode: 'digital', tools: ['compass'], controls: { zoom: true, pan: true }, show: { points: true, names: true, route: true, grid: true } };
                saveWorkspace(); render();
            }, published);
        },
        async work(learner) {
            await learner.evaluate(() => { name = 'Rūta Bērziņa'; studentGroup = 'Plūsma B'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; saveDraft(true); render(); });
            await learner.locator('#rwm-tabs [data-rwm="view:map"]').click();
            await learner.locator('#rwm-canvas :visible').first().waitFor();
            assert.equal(await learner.locator('#rwm-message').isVisible(), false);
            await learner.locator('#rwm-tabs [data-rwm="view:card"]').click();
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
    console.log('map-remote: OK');
};
if (require.main === module) run(module.exports);
