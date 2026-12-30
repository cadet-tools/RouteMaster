'use strict';
// A new instrument of the shared engine: the instructor sees it in RouteCards by itself, but it is switched off. A participant gets it only
// after the instructor has ticked it, and cards made before it existed stay as they were (docs/ENGINE.md).
// node tests/instrument-registry.cjs <build with ROUTE_MAP=1 and the engine 0.40.0 or newer>
const assert = require('node:assert/strict');
const { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { BASE, serve, ready, launch } = require('./write-map-lib.cjs');
const example = require('../docs/routemap/examples/published-instructor.json');

(async () => {
    const temp = mkdtempSync(join(tmpdir(), 'instrument-')), dir = join(temp, 'RouteMaster'), usual = ['compass', 'coordinateScale', 'ruler', 'protractor'];
    const browser = await launch();
    try {
        cpSync(process.argv[2], dir, { recursive: true });
        for (const name of ['routecards/js/ui/route-tool.js', 'routewrite/js/ui/write-map.js']) {
            const file = join(dir, name), code = readFileSync(file, 'utf8');
            const next = code.replace(/const ROUTE_INSTRUMENTS = (\[.*\]);\n/, (_, list) => 'const ROUTE_INSTRUMENTS = ' + JSON.stringify([{ id: 'trial', lv: 'Izmēģinājums', en: 'Trial', icon: '<svg viewBox="0 0 24 24"></svg>' }, ...JSON.parse(list)]) + ';\n');
            if (next === code) { console.log('instrument-registry: skipped, this engine has no list of instruments'); return; }
            writeFileSync(file, next);
        }
        const { context } = await serve(browser, dir, { viewport: { width: 1280, height: 900 } }), errors = [], page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(BASE + 'routecards/'); await ready(page);
        const at = name => page.locator(`[data-map-use="${name}"]`), use = () => page.evaluate(() => activeRecord().mapUse), given = () => page.evaluate(async () => (await toolTaskMap(activeRecord())).t);
        const published = structuredClone(example);
        published.snapshot.source.layerId = published.snapshot.layers[0].id = 'topo50';
        const card = () => page.evaluate(async map => {
            routeSuite.write('map-pub:' + map.id, map);
            await createTask(false, true); title = 'Meža aplis'; refs = sampleRefs(8).slice(0, 5);
            activeRecord().mapLink = { publishedMapId: map.id, projectRevision: map.projectRevision ?? 1 }; saveWorkspace(); page = 'settings'; render();
        }, published);
        await card();
        await at('mode:digital').check();
        assert.deepEqual((await use()).tools, usual, 'a new digital map has the usual four');
        assert.ok(await at('tools:trial').isVisible() && !await at('tools:trial').isChecked(), 'the new instrument is offered, switched off');
        assert.match(await page.locator('#mapChoice').innerText(), /Izmēģinājums/);
        // Other choices of the instructor do not bring it in.
        await at('tools:ruler').uncheck();
        assert.deepEqual((await use()).tools, ['compass', 'coordinateScale', 'protractor']);
        await at('tools:trial').check();
        assert.deepEqual(await given(), ['trial', 'compass', 'coordinateScale', 'protractor'], 'allowed only when ticked');
        await at('tools:trial').uncheck();
        assert.deepEqual((await use()).tools, ['compass', 'coordinateScale', 'protractor']);
        assert.deepEqual(await given(), ['compass', 'coordinateScale', 'protractor'], 'the task for the participant does not have it');
        // A card from before, saved with its own list.
        await page.evaluate(() => { activeRecord().mapUse.tools = ['compass', 'ruler']; saveWorkspace(); render(); });
        assert.ok(!await at('tools:trial').isChecked());
        assert.deepEqual((await use()).tools, ['compass', 'ruler']);
        assert.deepEqual(errors, []);
        console.log('instrument-registry: OK');
    } finally { await browser.close(); rmSync(temp, { recursive: true, force: true }); }
})().catch(error => { console.error(error); process.exit(1); });
