'use strict';
// Kopīgā dzinēja saderība (docs/ENGINE.md), sagatavota RoutePlay zarā (PR 98): vajadzīgās funkcijas, vienāda matemātika, atļautie instrumenti un vecs instrumentu stāvoklis.
//   node tests/engine-contract.cjs <jaunais engine.js> [<pašreizējais engine.js>]
// Ar pašreizējo salīdzina rezultātus. Izdomāta karte un vietas.
const assert = require('node:assert/strict'), path = require('node:path');
const NEEDS = {
    engine: ['createMap', 'createInstruments', 'placeToGrid', 'placeToLatLng', 'toGrid', 'toMgrs', 'measureRoute', 'simulations', 'placeToSimulated', 'checkInstruments', 'layers', 'planPrint', 'coordinateMethods', 'version'],
    map: ['on', 'update', 'fit', 'resize', 'showPoint', 'destroy'],
    tools: ['show', 'hide', 'isVisible', 'setMethod', 'method', 'getState', 'setState', 'on', 'destroy']
};
// Instrumenti, ar kuriem jau izdoti uzdevumi un distances; jaunu dzinējā drīkst pielikt, šos noņemt ne.
const TOOLS = ['compass', 'coordinateScale', 'ruler', 'protractor'], TOLERANCE = { m: 1e-3, deg: 1e-6 };

// Izpilda lapā: viss, ko moduļi no dzinēja prasa, un skaitļi salīdzināšanai.
async function probe({ TOOLS, needs, before }) {
    const e = window.mapEngine, lacks = needs.engine.filter(k => !(k in e)), out = { version: e.version, lacks, numbers: {}, tools: {} };
    if (lacks.length) return out;
    const pairs = [[0, 0], [1000, 0], [0, 800], [1000, 800]].map(([x, y]) => ({ x, y, e: 506000 + x, n: 313000 - y }));
    const point = (id, x, y) => ({ id, name: id, role: 'control', symbol: 'circle', legend: '', code: '', notes: '', pos: { space: 'image', x, y } });
    const base = { schema: 'map.project', v: 1, id: 'saderiba', name: 'Izdomāta karte', source: { kind: 'image', assetId: 'a1', sha256: '0'.repeat(64), fileName: 'x.png', page: null, widthPx: 1000, heightPx: 800, georef: 'calibrated', rights: { display: 'unknown', print: 'unknown', export: 'unknown', attribution: '' }, calibration: { grid: 'lks92', pairs } },
        grid: { type: 'lks92', stepM: 100 }, points: [point('p1', 100, 100), point('p2', 640, 220), point('p3', 420, 700)], routes: [{ id: 'r1', name: 'r', pointIds: ['p1', 'p2', 'p3'] }] };
    for (const [name, at] of Object.entries({ riga: { lat: 56.9365, lng: 24.0835 }, east: { lat: 56.5, lng: 27.3 }, west: { lat: 56.6, lng: 21.1 } })) {
        const g = e.toGrid(at, 'lks92'); out.numbers['grid ' + name] = ['m', g.e, g.n]; out.numbers['mgrs ' + name] = ['text', JSON.stringify(e.toMgrs(at))];
    }
    for (const p of base.points) { const g = e.placeToGrid(base, p.pos, 'lks92'), l = e.placeToLatLng(base, p.pos); out.numbers['place ' + p.id] = ['m', g.e, g.n]; out.numbers['latlng ' + p.id] = ['deg', l.lat, l.lng]; }
    const m = e.measureRoute(base, 'r1'); m.legs.forEach((l, i) => { out.numbers['angle ' + i] = ['deg', l.angle]; out.numbers['distance ' + i] = ['m', l.distance]; });
    for (const s of [10000, 25000, 50000]) { const c = e.checkInstruments({ medium: 'screen', scale: s, stepM: 1000, instruments: TOOLS }); out.numbers['check 1:' + s] = ['info', JSON.stringify(c)]; }

    const canvas = document.createElement('canvas'); canvas.width = 1000; canvas.height = 800; const image = await new Promise(done => canvas.toBlob(done));
    const box = document.createElement('div'); box.style.cssText = 'width:390px;height:500px'; document.body.append(box);
    const map = e.createMap(box, { project: base, readOnly: true, assets: { a1: image }, lang: 'lv' });
    out.mapLacks = needs.map.filter(k => typeof map[k] !== 'function');
    await new Promise(done => setTimeout(done, 600));
    const all = e.createInstruments(map, { scale: 25000 }); out.toolLacks = needs.tools.filter(k => typeof all[k] !== 'function');
    if (out.mapLacks.length || out.toolLacks.length) return out;
    out.openAtStart = TOOLS.filter(id => all.isVisible(id)); all.destroy();
    for (const id of TOOLS) {
        const one = e.createInstruments(map, { allowed: [id], scale: 25000, compassStart: { dialDeg: 0, size: 'panel' } }), refused = [];
        for (const other of [...TOOLS, 'jauns-instruments']) if (other !== id) { try { one.show(other); refused.push(false); } catch { refused.push(true); } }
        one.setState(Object.fromEntries(TOOLS.map(t => [t, { visible: true, at: { x: 1, y: 1 }, rotation: 0, dial: 0, fitted: false, size: .5 }])));
        one.show(id); out.tools[id] = { refused: refused.every(Boolean), shown: one.isVisible(id), only: Object.keys(one.getState()).every(k => k === id) }; one.destroy();
    }
    // Iesākta distance: instrumentu stāvoklis, ko saglabājusi pašreizējā versija.
    const kept = e.createInstruments(map, { allowed: TOOLS, scale: 25000, compassStart: { dialDeg: 0, size: 'panel' } });
    if (before) kept.setState(before); else { TOOLS.forEach(id => kept.show(id)); kept.setMethod('coordinateScale', e.coordinateMethods[0].id); kept.hide('ruler'); }
    out.state = kept.getState(); out.methods = e.coordinateMethods.map(m => m.id);
    map.update({ track: { line: [], spot: [56.9365, 24.0835] } }); map.showPoint('p2'); map.fit(); map.resize(); kept.destroy(); map.destroy(); box.remove();
    return out;
}

async function check({ browser, file, current }) {
    const run = async (engine, before) => {
        const page = await (await browser.newContext()).newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
        await page.route('**/*', r => r.request().url() === 'http://dzinejs.test/' ? r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body>' }) : r.abort());
        await page.goto('http://dzinejs.test/'); await page.addScriptTag({ path: path.resolve(engine) });
        const out = await page.evaluate(probe, { TOOLS, needs: NEEDS, before }); await page.context().close(); return { ...out, errors };
    };
    const old = current && await run(current), now = await run(file, old?.state), notes = [];
    assert.deepEqual(now.lacks, [], 'dzinējā trūkst funkciju'); assert.deepEqual(now.mapLacks, [], 'kartei trūkst funkciju'); assert.deepEqual(now.toolLacks, [], 'instrumentiem trūkst funkciju');
    assert.deepEqual(now.openAtStart, [], 'instruments atveras pats, bez izvēles');
    for (const [id, t] of Object.entries(now.tools)) assert.deepEqual(t, { refused: true, shown: true, only: true }, id + ': rāda tikai atļauto');
    if (old) {
        for (const [key, [kind, ...values]] of Object.entries(old.numbers)) {
            const mine = now.numbers[key].slice(1);
            if (kind === 'info') { if (mine[0] !== values[0]) notes.push(key + ': paskaidrojums par instrumentiem ir mainījies'); }
            else if (kind === 'text') assert.deepEqual(mine, values, key);
            else values.forEach((v, i) => assert.ok(Math.abs(v - mine[i]) <= TOLERANCE[kind], key + ': ' + v + ' → ' + mine[i]));
        }
        for (const id of old.methods) assert.ok(now.methods.includes(id), 'pazudis noteicēja novietojums ' + id);
        for (const [id, was] of Object.entries(old.state)) for (const k of ['visible', 'rotation', 'dial', 'method']) assert.deepEqual(now.state[id]?.[k], was[k], 'iesāktas distances instruments ' + id + '.' + k);
    }
    assert.deepEqual(now.errors, [], 'kļūdas lapā');
    return { version: now.version, was: old?.version || null, notes };
}
module.exports = { check };
if (require.main === module) (async () => {
    const { chromium } = require('playwright'), browser = await chromium.launch({ executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') });
    try { const out = await check({ browser, file: process.argv[2], current: process.argv[3] }); for (const n of out.notes) console.log('  ' + n); console.log('engine-contract: OK (' + (out.was ? out.was + ' → ' : '') + out.version + ')'); } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
