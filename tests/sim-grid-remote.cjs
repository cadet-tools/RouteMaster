'use strict';
// The remote path with a digital map and a simulated training grid. The server is the real Code.gs in memory (tests/remote-server.cjs)
// and stays as it is. The site must be built with ROUTE_MAP=1 and an engine.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const model = require('../apps/map/model.js');
const { run } = require('./map-flow.cjs');
const project = JSON.parse(fs.readFileSync(path.join(__dirname, '../docs/routemap/examples/project-simulated.json'), 'utf8'));
const { simulation } = project.grid, scales = { scale: simulation.scale, realScale: simulation.realScale };

module.exports = async ({ browser, site }) => {
    const map = model.publishedFrom(project, { id: 'pub-sim-remote', number: 1, now: project.updated }), seen = [];
    await require('./remote-flow.cjs')({ browser, site, extra: {
        async card(page) {
            await page.evaluate(([map, simulation]) => {
                routeSuite.write('map-pub:' + map.id, map);
                activeRecord().mapLink = { projectId: map.projectId, projectRevision: map.projectRevision, routeId: map.snapshot.routes[0].id, publishedMapId: map.id, calc: { grid: 'simulated', digits: 8, printScale: simulation.scale, simulation } };
                activeRecord().mapUse = { mode: 'digital', tools: ['compass', 'coordinateScale'], controls: { zoom: true, pan: true }, show: { points: true, names: true, route: true, grid: true } };
                // A session started again is made from the card, so the card has the same map.
                const card = workspace.tasks[activeRecord().cardId]; if (card) Object.assign(card, { mapLink: cp(activeRecord().mapLink), mapUse: cp(activeRecord().mapUse) });
                saveWorkspace(); render();
            }, [map, simulation]);
        },
        async work(learner) {
            const task = await learner.evaluate(() => publicTask);
            assert.deepEqual(task.sim, scales);
            assert.deepEqual(task.mp.m.online.grid.simulation, simulation, 'the map and the task speak of the same simulation');
            seen.push('work');
        },
        async done(teacher) {
            const out = await teacher.evaluate(() => ({
                results: Object.keys(localStorage).filter(k => k.startsWith('route-suite:v1:results:')).flatMap(k => JSON.parse(localStorage.getItem(k)).results).map(r => r.detail),
                sessions: Object.values(workspace.tasks).filter(r => r.group === 'Plūsma B' && !r.cardTemplate).map(toolSimOf) }));
            assert.ok(out.results.length);
            for (const detail of out.results) assert.deepEqual([detail.remote, detail.sim], [1, scales]);
            assert.deepEqual(out.sessions, out.sessions.map(() => scales), 'a session started again keeps the mode');
            seen.push('done');
        }
    } });
    assert.deepEqual(seen, ['work', 'done']);
    console.log('sim-grid-remote: OK');
};
if (require.main === module) run(module.exports);
