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
// Atbilde ir noapaļota, bet nenoapaļotās vērtības paliek pie kartītes, un vērtējamos laukos tās nenonāk.
{
    const card = handoffs.toCard(handoff), { exact } = card.mapLink.calc;
    assert.deepEqual(exact.legs, measure.legs);
    assert.deepEqual(exact.points, measure.planar.map(({ e, n }) => ({ e, n })));
    assert.ok(!JSON.stringify(card.refs).includes(String(measure.legs[0].distance)));
    assert.ok(card.refs.every((r, i) => Math.abs(r.distance - exact.legs[i].distance) <= 5));
}
// Mērogs, režģa solis un instrumenti.
{
    const check = ({ medium, scale, stepM }) => { const need = medium === 'paper' ? 40 * scale / 1000 : 1000, ok = medium === 'paper' ? stepM === need : stepM > 0 && stepM <= need; return [{ status: ok ? 'ok' : 'unusable', message: '', divisionM: ok ? need / 50 : null }]; };
    const print = require('../apps/map/print.js'), rules = change => ({ ...model.copy(model.DEFAULTS), printScale: 25000, ...change }), p = model.copy(example);
    p.grid = { type: 'lks92', stepM: 1000 }; p.participantView.grid = true; p.printProfiles = [print.profile(p, 'participant', 'pp-1', 'D')];
    const codes = (r, change = () => {}) => { const x = model.copy(p); change(x); return print.mismatches(x, rules(r), check).map(m => m.code); };
    assert.deepEqual(codes(), [], 'noklusējumi ir savstarpēji saderīgi');
    assert.deepEqual(codes({ printScale: 10000 }), ['scale']);
    assert.deepEqual(codes({ digits: 10 }), ['digits']);
    assert.deepEqual(codes({ printScale: 50000 }, x => { print.setScale(x.printProfiles[0], 50000); }), ['digits'], '10 m pie iedaļas 40 m nolasīt nevar');
    assert.deepEqual(codes({}, x => { x.printProfiles[0].grid.stepM = 500; }), ['paper']);
    assert.deepEqual(codes({}, x => { x.printProfiles[0].grid = { type: 'none' }; }), ['paper']);
    assert.deepEqual(codes({}, x => { x.participantView.grid = false; }), ['screen']);
    assert.deepEqual(codes({}, x => { x.grid.stepM = 2000; }), ['screen']);
    assert.deepEqual(codes({ fields: { ...model.DEFAULTS.fields, from: 'given', to: 'given' } }, x => { x.participantView.grid = false; }), [], 'bez vērtējamām koordinātām režģis nav obligāts');
}
// Izdotā versija: pēc nodošanas karti var pārtaisīt vai arhivēt, bet versija un dalībnieka karte nemainās ne par zīmi.
{
    const cell = memory(), s = make(cell), live = s.create({ name: 'Izdota', source: example.source });
    s.save({ ...live, points: example.points, routes: example.routes, grid: example.grid });
    const version = s.publish(live.id), key = 'route-suite:v1:map-pub:' + version.id, maps = require('../apps/map/participant.js');
    const raw = cell.getItem(key), sent = maps.from(s.versions(live.id)[0]).text;
    const next = s.get(live.id); next.points[1].pos.lat += .01; next.points[2].name = 'CITS'; next.routes[0].pointIds.reverse(); next.grid = { type: 'none' }; next.participantView.grid = false; next.name = 'Cita';
    s.save(next); s.publish(live.id); s.setStatus(live.id, 'archived');
    assert.equal(cell.getItem(key), raw);
    assert.equal(maps.from(s.versions(live.id).find(v => v.id === version.id)).text, sent);
    assert.equal(s.versions(live.id).length, 2);
    code(() => s.remove(live.id), 'has-versions');
}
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

{
    // 30 posmi der, 31 vairs ne: tik daudz atver RouteWrite.
    const long = n => { const p = model.copy(example); p.points = Array.from({ length: n + 1 }, (_, i) => ({ ...p.points[0], id: 'q' + i, name: 'P' + i })); p.groups = []; p.routes = [{ id: 'rt-1', name: 'Garais', pointIds: p.points.map(x => x.id) }];
        return () => model.buildHandoff(p, 'rt-1', { engine: 't', grid: 'lks92', planar: p.points.map((x, i) => ({ id: x.id, e: 506000 + i * 100, n: 313000 })), legs: Array.from({ length: n }, () => ({ angle: 90, distance: 100 })) }, { printScale: 10000 }); };
    assert.equal(long(30)().payload.legs.length, 30);
    code(long(31), 'long-route');
}

// 9. Dalībnieka daļa: tikai atļautais, arī ja vadītāja datos ir marķējumi un piezīmes.
const secret = model.copy(example);
secret.points.forEach((x, i) => { x.code = 'KODS' + i; x.notes = 'SLEPENS'; x.legend = 'LEGENDA'; });
const published = model.publishedFrom(secret, { id: 'pub-x', number: 1, now: example.updated });
const maps = require('../apps/map/participant.js'), given = (view, change = () => {}) => { const p = model.copy(secret); p.participantView = { points: true, names: true, route: false, grid: true, instruments: [], ...view }; change(p); return model.publishedFrom(p, { id: 'pub-x', number: 1, now: example.updated }); };
secret.source.rights.attribution = 'Avots';
const { data: shown, text: sent } = maps.from(given({}));
assert.equal(sent, JSON.stringify(shown));
assert.ok(sent.length < 1000, 'ietilpst uzdevuma saitē: ' + sent.length);
assert.ok(!/KODS|SLEPENS|LEGENDA|"lat|"lng|map-demo|pt-|rt-|Meža/.test(sent));
assert.deepEqual([shown.routes, shown.points.length, shown.attribution], [[], 7, 'Avots']);
assert.deepEqual(shown.points.map(x => x.x), shown.points.map(x => x.x).sort((a, b) => a - b), 'kārtība pēc vietas, ne pēc maršruta');
// Atpakaļ dzinējam: derīgs projekts, un punkti ir savās vietās ar kļūdu zem 0,1 m.
const returned = model.validateProject(maps.toProject(shown));
for (const x of secret.points) {
    const y = returned.points.find(q => q.name === x.name);
    assert.ok(Math.abs(x.pos.lat - y.pos.lat) * 111300 < 0.1 && Math.abs(x.pos.lng - y.pos.lng) * 60800 < 0.1, x.name);
}
const hidden = maps.from(given({}), { show: { points: false, grid: false } }).data;
assert.deepEqual([hidden.points, hidden.online.grid], [[], { type: 'none' }], 'show aizstāj projekta izvēli');
const line = maps.from(given({ points: false, route: true })).data, drawn = model.validateProject(maps.toProject(line));
assert.deepEqual([line.points.length, line.routes[0].length, drawn.routes[0].pointIds.length], [0, 7, 7]);
assert.ok(drawn.points.every(x => x.name === '·' && x.role === 'control'));
assert.equal(maps.toProject(maps.from(given({ route: true })).data).points.length, 7, 'maršruts lieto tos pašus punktus');
code(() => maps.from(given({}, p => { p.points = Array.from({ length: 60 }, (_, i) => ({ ...p.points[0], id: 'q' + i, name: 'P' + i })); p.routes = []; p.groups = []; })), 'participant-too-large');
code(() => maps.from(given({}, p => { p.points = []; p.routes = []; p.groups = []; })), 'no-points');
code(() => maps.validate({ ...shown, answers: [] }), 'invalid');
code(() => maps.validate({ ...shown, image: {} }), 'invalid');
code(() => maps.validate({ ...shown, v: 2 }), 'newer');
maps.validate(JSON.parse(fs.readFileSync(path.join(__dirname, '../docs/routemap/examples/published-participant.json'), 'utf8')));
const fileChecks = (async () => {
    const bytes = Buffer.from([0x89, 0x50, 1, 2, 3]), sha256 = require('node:crypto').createHash('sha256').update(bytes).digest('hex');
    const local = maps.from(given({ grid: false }, p => {
        p.source = { kind: 'image', assetId: 'asset-1', sha256, fileName: 'Slepens nosaukums.png', page: null, widthPx: 1000, heightPx: 500, georef: 'none', calibration: null, rights: p.source.rights };
        p.grid = { type: 'none' }; p.layers = []; p.points.forEach((x, i) => { x.pos = { space: 'image', x: i * 100, y: 250 }; });
    })).data;
    assert.ok(!/Slepens/.test(JSON.stringify(local)));
    assert.equal(model.validateProject(maps.toProject(local)).points[1].pos.x, 100);
    const pairs = [{ x: 0, y: 0, e: 506000, n: 313000 }, { x: 1000, y: 500, e: 507000, n: 312500 }];
    const scaled = maps.from(given({}, p => {
        p.source = { kind: 'image', assetId: 'asset-1', sha256, fileName: 'a.png', page: null, widthPx: 1000, heightPx: 500, georef: 'calibrated', calibration: { grid: 'lks92', pairs, residualM: null }, rights: p.source.rights };
        p.layers = []; p.points.forEach((x, i) => { x.pos = { space: 'image', x: i * 100, y: 250 }; });
    })).data, project = model.validateProject(maps.toProject(scaled));
    assert.deepEqual([project.source.georef, project.source.calibration.pairs, project.grid.type], ['calibrated', pairs, 'lks92']);
    code(() => maps.validate({ ...local, image: { ...local.image, grid: { type: 'lks92', stepM: 100 } } }), 'invalid');
    const packed = await maps.packFile(local, new Blob([bytes])), opened = await maps.openFile(packed, 'pub-x');
    assert.deepEqual(opened.data, local);
    assert.deepEqual(Buffer.from(await opened.blob.arrayBuffer()), bytes);
    await assert.rejects(maps.openFile(packed, 'cits'), { code: 'wrong-map' });
    await assert.rejects(maps.packFile(local, new Blob(['cits'])), { code: 'file-damaged' });
    await assert.rejects(maps.openFile(new Blob(['{}'])), { code: 'not-map-file' });
})();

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
assert.equal(vm.runInContext('typeof routeMapStore.validate + typeof routeMapStore.create', load(['handoff.js', 'participant.js', 'model.js', 'store.js'])), 'functionfunction');

assert.equal(vm.runInContext('typeof routeMapParticipant.toProject', load(['participant.js'])), 'function');

fileChecks.then(() => console.log('routemap-store: OK (' + cases.length + ' kopīgie gadījumi)'), e => { console.error(e); process.exit(1); });
