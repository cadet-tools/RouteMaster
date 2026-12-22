'use strict';
// RouteMap modelis, bibliotēka, versijas un nodošana (apps/map). Tikai sintētiski dati, bez pārlūka un tīkla.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const model = require('../apps/map/model.js');
const handoffs = require('../apps/map/handoff.js');
const routeMapStore = require('../apps/map/store.js');

const dir = path.join(__dirname, '../docs/routemap');
const json = name => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
const code = (fn, expected) => assert.throws(fn, e => e.code === expected || assert.fail(expected + ' ≠ ' + (e.code || e.stack)));

// 1. Kopīgie pārbaudes gadījumi, ko var izmantot arī dzinēja projekta slānis.
const at = (root, dotted) => { const p = dotted.split('.'), last = p.pop(); return [p.reduce((o, k) => o[k], root), last]; };
const { cases } = json('conformance.json');
for (const c of cases) {
    const value = json('examples/' + c.base);
    for (const [key, v] of Object.entries(c.set || {})) { const [o, k] = at(value, key); o[k] = v; }
    for (const key of c.remove || []) { const [o, k] = at(value, key); delete o[k]; }
    if (c.expect === 'ok') assert.doesNotThrow(() => model.validateProject(value), c.name);
    else assert.throws(() => model.validateProject(value), e => e.code === c.expect, c.name);
}
model.validatePublished(json('examples/published-instructor.json'));
code(() => model.parse('{"__proto__":{"x":1}}'), 'invalid');

// Glabātuves imitācija ar localStorage saskarni.
function memory(limit = Infinity) {
    const map = new Map();
    return { get length() { return map.size; }, key: i => [...map.keys()][i] ?? null, getItem: k => map.has(k) ? map.get(k) : null,
        setItem(k, v) { if (String(v).length > limit) throw Error('QuotaExceededError'); map.set(k, String(v)); }, removeItem: k => map.delete(k), map };
}
let tick = 0, serial = 0;
const make = storage => routeMapStore.create({ storage, now: () => new Date(Date.UTC(2026, 11, 22) + ++tick * 1000).toISOString(), newId: kind => kind + '-' + ++serial });
const storage = memory(), store = make(storage), example = json('examples/project.json');

// 2. Izveide, saglabāšana, redakcija.
let p = store.create({ name: ' Mežs ', source: example.source });
assert.equal(p.name, 'Mežs');
p = store.save({ ...p, points: example.points, routes: example.routes });
assert.equal(p.revision, 2);
assert.equal(store.save(p).revision, 2, 'bez izmaiņām redakcija nepieaug');
const moved = store.save({ ...p, view: { zoom: 12 } });
assert.equal(moved.revision, 2, 'skats nav satura izmaiņa');
assert.deepEqual(store.get(p.id).view, { zoom: 12 });

// 3. Divas cilnes: vecāka redakcija nepārraksta jaunāku.
const stale = model.copy(moved), fresh = store.save({ ...moved, name: 'Mežs 2' });
code(() => store.save({ ...stale, name: 'Vecs' }), 'conflict');
assert.equal(store.get(p.id).name, 'Mežs 2');
code(() => store.save({ ...fresh, name: '' }), 'invalid');

// 4. Publicētā versija nemainās, kad maina projektu.
const v1 = store.publish(p.id), frozen = storage.getItem('route-suite:v1:map-pub:' + v1.id);
code(() => store.publish(p.id), 'unchanged');
const edited = model.copy(fresh);
edited.points[1].pos.lat += 0.001;
store.save(edited);
assert.equal(storage.getItem('route-suite:v1:map-pub:' + v1.id), frozen);
const v2 = store.publish(p.id);
assert.deepEqual(store.versions(p.id).map(v => v.number), [2, 1]);
assert.notDeepEqual(v2.snapshot.points, v1.snapshot.points);
const back = store.fromVersion(v1.id, 'No 1. versijas');
assert.deepEqual(back.points, fresh.points);
assert.equal(back.copiedFrom, p.id);
assert.equal(back.revision, 1);

// 5. Dublēšana, arhīvs, dzēšana.
const twin = store.duplicate(p.id, 'Kopija');
assert.equal(twin.copiedFrom, p.id);
assert.equal(store.versions(twin.id).length, 0);
code(() => store.remove(twin.id), 'not-archived');
const before = store.get(twin.id).revision;
assert.equal(store.setStatus(twin.id, 'archived').revision, before);
code(() => store.publish(twin.id), 'archived');
store.remove(twin.id);
code(() => store.get(twin.id), 'missing');
store.setStatus(p.id, 'archived');
code(() => store.remove(p.id), 'has-versions');
store.setStatus(p.id, 'active');

// 6. Bojāts un jaunākas programmas ieraksts ir redzams, bet netiek aiztikts.
const newer = JSON.stringify({ ...example, id: 'map-new', v: 2, future: true });
storage.setItem('route-suite:v1:map:map-new', newer);
storage.setItem('route-suite:v1:map:map-bad', '{nav json');
storage.setItem('route-suite:v1:master', '{}');
const states = Object.fromEntries(store.list().map(e => [e.id, e.state]));
assert.equal(states['map-new'], 'newer');
assert.equal(states['map-bad'], 'damaged');
assert.equal(Object.keys(states).length, 4);
code(() => store.save({ ...example, id: 'map-new' }), 'newer');
code(() => store.setStatus('map-bad', 'archived'), 'damaged');
assert.equal(storage.getItem('route-suite:v1:map:map-new'), newer);
code(() => store.get('../master'), 'missing');

// 7. Pilna glabātuve: kļūda ir skaidra, iepriekšējais ieraksts paliek.
const small = memory(1200), tight = make(small), tiny = tight.create({ name: 'Mazs', source: example.source });
code(() => tight.save({ ...tiny, points: example.points }), 'storage-full');
assert.deepEqual(tight.get(tiny.id), tiny);

// 8. Nodošana: noapaļošana un tas pats rezultāts kā dokumentētajā piemērā.
const handoff = json('examples/handoff.json');
const measure = { engine: 'prototype', grid: 'lks92', planar: handoff.payload.planar, legs: handoff.payload.planar.slice(1).map((b, i) => {
    const a = handoff.payload.planar[i], angle = (Math.atan2(b.e - a.e, b.n - a.n) * 180 / Math.PI + 360) % 360;
    return { angle, distance: Math.hypot(b.e - a.e, b.n - a.n) };
}) };
assert.deepEqual(model.buildHandoff(example, 'rt-1', measure, { printScale: 10000 }), handoff);
assert.equal(model.gridDigits(506529.99999999, 313079, 8), '06531307', 'aprēķina troksnis nemaina kvadrātu');
assert.equal(model.gridDigits(506529.99, 313079, 8), '06521307', 'nogriež, nevis noapaļo');
const turned = model.copy(measure);
turned.legs[0].angle = 359.7;
assert.equal(model.buildHandoff(example, 'rt-1', turned, { printScale: 10000 }).payload.legs[0].angle, '0');
const fine = model.buildHandoff(example, 'rt-1', measure, { printScale: 10000, angleStepDeg: 0.1, distanceStepM: 1, digits: 10 }).payload;
assert.equal(fine.legs[0].angle, '79.2');
assert.equal(fine.legs[0].from.length, 10);
code(() => model.buildHandoff(example, 'rt-1', { ...measure, grid: 'mgrs' }, { printScale: 10000 }), 'grid-mismatch');
code(() => model.buildHandoff(json('examples/project-uncalibrated.json'), 'rt-1', measure, { printScale: 10000 }), 'uncalibrated');
code(() => model.buildHandoff({ ...example, routes: [{ ...example.routes[0], pointIds: ['pt-s'] }] }, 'rt-1', measure, { printScale: 10000 }), 'short-route');
for (const change of [h => { h.payload.legs[0].from = '1'; }, h => { h.payload.legs[0].angle = '360'; }, h => { h.payload.extra = 1; }, h => { h.payload.legs[0].toPoint = 'pt-9'; }]) {
    const bad = model.copy(handoff); change(bad); code(() => handoffs.toCard(bad), 'invalid');
}
code(() => handoffs.check({ ...handoff, version: 2 }), 'newer');

// 9. Dalībnieka daļa: tikai atļautais, arī ja vadītāja datos ir marķējumi un piezīmes.
const secret = model.copy(example);
secret.points.forEach((x, i) => { x.code = 'KODS' + i; x.notes = 'SLEPENS'; x.legend = 'LEGENDA'; });
const published = model.publishedFrom(secret, { id: 'pub-x', number: 1, now: example.updated });
const render = { image: { assetId: 'a', sha256: '0'.repeat(64), widthPx: 10, heightPx: 10, path: 'C:/privats' }, scale: 10000, gridDrawn: true,
    places: Object.fromEntries(secret.points.map((x, i) => [x.id, { x: i / 10, y: 0.5, e: 506531 }])) };
const shown = model.participantMap(published, render), raw = JSON.stringify(shown);
assert.ok(!/KODS|SLEPENS|LEGENDA|lat|lng|506531|privats|map-demo|pt-/.test(raw));
assert.equal(shown.routes.length, 0);
secret.participantView = { ...secret.participantView, points: false, names: false, route: true };
const line = model.participantMap(model.publishedFrom(secret, { id: 'pub-y', number: 1, now: example.updated }), render);
assert.equal(line.points.length, 0);
assert.equal(line.routes[0].length, 7);
code(() => model.participantMap(published, { ...render, gridDrawn: false }), 'invalid');

// 10. Rezerves kopijas pārbaude: jaunāku versiju pielaiž, bojātu un svešu noraida.
for (const [key, value] of storage.map) {
    if (/map-bad$|:master$/.test(key)) code(() => routeMapStore.validate(key, value), 'invalid');
    else routeMapStore.validate(key, value);
}
code(() => routeMapStore.validate('route-suite:v1:map:cits', storage.getItem('route-suite:v1:map:' + p.id)), 'invalid');
code(() => routeMapStore.validate('route-suite:v1:map-handoff:abc', '{}'), 'invalid');
assert.throws(() => handoffs.check({}), /^Error: Kartes dati ir bojāti/);

// 11. RouteMaster rīki ielādē parastus skriptus: globālie nosaukumi un RouteCards tikai ar vienu datni.
const vm = require('node:vm');
const load = files => { const c = vm.createContext({ crypto }); for (const f of files) vm.runInContext(fs.readFileSync(path.join(__dirname, '../apps/map', f), 'utf8'), c); return c; };
const cards = load(['handoff.js']);
cards.text = JSON.stringify(handoff);
assert.deepEqual(Object.keys(vm.runInContext('routeMapHandoff.toCard(routeMapHandoff.check(JSON.parse(text)))', cards)), ['title', 'refs', 'given', 'cfg', 'mapLink']);
assert.equal(vm.runInContext('typeof routeMapStore.validate + typeof routeMapStore.create', load(['handoff.js', 'model.js', 'store.js'])), 'functionfunction');

console.log('routemap-store: OK (' + cases.length + ' kopīgie gadījumi)');
