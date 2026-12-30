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

// 1a. Apzīmējumu slāņi (v9): tukšs slānis pazūd un karte paliek vecajā versijā; kļūdaini dati netiek saglabāti; dalībniekam slāni nenodod.
{
    const marks = require('../apps/map/marks.js'), copy = v => JSON.parse(JSON.stringify(v)), base = copy(example), spot = base.points[0].pos;
    const d = copy(base), id = marks.addItem(d, { ...marks.DRAFTS.arrow(), points: [spot, base.points[1].pos] }, null, 'Mācība');
    marks.addItem(d, { ...marks.draftOf({ set: 'lgia-topo50', code: '6.24', kind: 'point' }), at: spot }, null, 'Mācība');
    marks.addItem(d, { ...marks.DRAFTS.text('Pulcēšanās'), at: spot }, null, 'Mācība');
    marks.setRow(d, base.points[1].id, 'D', '1.1');
    const saved = model.validateProject(model.tidy(copy(d)));
    assert.deepEqual([saved.v, saved.overlay.layers.length, saved.overlay.items.length], [9, 1, 3]);
    assert.equal(saved.overlay.layers[0].participant, false, 'dalībniekam slānis sākumā nav redzams');
    const bad = [o => { o.items[0].points.length = 1; }, o => { o.items[1].layerId = 'cits'; }, o => { o.items[2].color = 'red'; }, o => { o.items[0].html = '<b>'; }, o => { o.descriptions.rows.nav = o.descriptions.rows[base.points[1].id]; }, o => { o.layers[0].print = 1; }, o => { o.factor = 9; }];
    for (const work of bad) { const x = copy(saved); work(x.overlay); code(() => model.validateProject(x), 'invalid'); }
    const published = model.publishedFrom(saved, { id: 'pub-9', number: 1, now: '2026-12-29T00:00:00.000Z' });
    model.validatePublished(published);
    assert.equal(published.v, 9);
    global.routeMapModel ??= model;
    const participant = require('../apps/map/participant.js'), sent = JSON.stringify(participant.from(published));
    assert.ok(!('overlay' in participant.from(published).data) && !sent.includes('Mācība') && !sent.includes('Pulcēšanās') && !sent.includes('lgia'), 'dalībnieka datos apzīmējumu nav');
    marks.removeItem(d, id); marks.removeLayer(d, d.overlay.layers[0].id); d.overlay.descriptions.rows = {};
    const empty = model.validateProject(model.tidy(d));
    assert.deepEqual(['overlay' in empty, empty.v], [false, base.v]);
}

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
const newer = JSON.stringify({ ...example, id: 'map-new', v: 10, future: true });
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
assert.deepEqual([model.DEFAULTS.angleStepDeg, model.DEFAULTS.distanceStepM], [0.1, 1]);
assert.deepEqual(model.buildHandoff(example, 'rt-1', measure, { printScale: 10000, angleStepDeg: 1, distanceStepM: 10 }), handoff);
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
    const print = (require('./routemap-engine-stub.js'), require('../apps/map/print.js')), rules = change => ({ ...model.copy(model.DEFAULTS), printScale: 25000, ...change }), p = model.copy(example);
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
    // Savs mērogs, ietilpināšana un drukas slāņi.
    const sheet = change => { const x = model.copy(p); change(x.printProfiles[0], x); return x; };
    assert.deepEqual([2000, 5000, 12500, 25000, 50000, 100000, 250000].map(print.stepFor), [100, 200, 500, 1000, 2000, 5000, 10000]);
    const fitted = sheet((q, x) => { q.extent.area = 'center'; print.setFit(q, x); }), q = fitted.printProfiles[0];
    assert.deepEqual([q.extent.mode, q.extent.scale, q.extent.area, q.grid.stepM], ['fit', null, 'route', null]);
    assert.deepEqual(print.mismatches(fitted, rules(), check).map(m => m.code), ['fit']);
    print.setScale(q, 12500);
    assert.deepEqual([q.extent.mode, q.extent.scale, q.grid.stepM], ['fixed', 12500, 500]);
    const layered = sheet((x, d) => { d.layers = [{ id: 'a', visible: true, opacity: .5 }, { id: 'b', visible: true, opacity: 1 }]; x.layers = ['c', 'a']; });
    assert.deepEqual(print.printable(layered, 'pp-1').layers, [{ id: 'c', visible: true, opacity: 1 }, { id: 'a', visible: true, opacity: 1 }], 'redaktora košums drukā nepāriet');
    assert.deepEqual(layered.layers.map(l => l.id), ['a', 'b'], 'redaktora slāņi nemainās');
    assert.deepEqual(print.printable(p, 'pp-1'), p);
    const ends = sheet((x, d) => { x.points = { ...x.points, show: 'selected', ids: d.points.filter(y => y.role !== 'control').map(y => y.id) }; });
    assert.equal(print.shownPoints(ends.printProfiles[0], ends), 'ends');
    ends.printProfiles[0].points.ids.pop();
    assert.equal(print.shownPoints(ends.printProfiles[0], ends), 'selected');
    // MGRS karte ar LKS-92 atbildēm: brīdina, kamēr vērtē koordinātas vai leņķi.
    const mgrs = x => { x.grid.type = 'mgrs'; x.printProfiles = [print.profile(x, 'participant', 'pp-1', 'D')]; };
    assert.deepEqual(codes({}, mgrs), ['mgrs', 'mgrs']);
    assert.deepEqual(codes({ fields: { ...model.DEFAULTS.fields, from: 'given', to: 'given', angle: 'given' } }, mgrs), []);
    const m = model.copy(p); mgrs(m);
    assert.deepEqual([m.printProfiles[0].grid.type, model.answerGrid(m).grid, m.grid.type], ['mgrs', { type: 'lks92', stepM: 1000 }, 'mgrs']);
    assert.equal(model.answerGrid(p), p);
    assert.deepEqual(model.buildHandoff({ ...example, grid: { type: 'mgrs', stepM: 1000 } }, 'rt-1', measure, { printScale: 10000, angleStepDeg: 1, distanceStepM: 10 }), handoff, 'MGRS karte atbildes nemaina');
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
// Bez marķējuma pie sasniedzamiem punktiem lauks ir izslēgts; starta marķējums neskaitās.
assert.equal(model.buildHandoff({ ...example, points: example.points.map((p, i) => ({ ...p, code: i ? '' : 'S1' })) }, 'rt-1', measure, { printScale: 10000 }).payload.fields.mark, 'off');
assert.equal(model.buildHandoff(example, 'rt-1', turned, { printScale: 10000, angleStepDeg: 1 }).payload.legs[0].angle, '0');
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
// Slēptu punktu malējās koordinātas no robežām nevar atgūt: nobīdot visus punktus par 200 m, robežas nemainās.
{
    const at = shift => maps.from(given({ points: false }, p => p.points.forEach(x => { x.pos.lat += shift; x.pos.lng += shift; }))).data;
    assert.deepEqual(at(0).online.bounds, at(0.002).online.bounds);
    const b = at(0).online.bounds;
    for (const v of [b.south, b.north]) assert.ok(Math.abs(v / .02 - Math.round(v / .02)) < 1e-6);
    assert.ok(secret.points.every(x => x.pos.lat > b.south && x.pos.lat < b.north && x.pos.lng > b.west && x.pos.lng < b.east));
}
// Dalībnieks saņem tikai savas kartītes maršrutu; bez `routeId` rezultāts ir tāds pats kā agrāk izsniegtajiem uzdevumiem.
{
    const two = given({ route: true }, p => p.routes.push({ ...p.routes[0], id: 'rt-2', pointIds: p.routes[0].pointIds.slice(0, 3).reverse() }));
    const all = maps.from(two), one = maps.from(two, { routeId: 'rt-2' });
    assert.equal(all.data.routes.length, 2);
    assert.deepEqual(one.data.routes, [all.data.routes[1]]);
    assert.deepEqual(one.data.online.bounds, all.data.online.bounds);
    code(() => maps.from(two, { routeId: 'rt-9' }), 'no-route');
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
code(() => maps.validate({ ...shown, v: 6 }), 'newer');
maps.validate(JSON.parse(fs.readFileSync(path.join(__dirname, '../docs/routemap/examples/published-participant.json'), 'utf8')));
const fileChecks = (async () => {
    // Attēla metadati: GPS, ierīce un pieliktais otrais foto pazūd, pagrieziens un attēla dati paliek.
    const { clean } = require('../apps/map/assets.js').routeMapFile, bytesOf = async x => Buffer.from(await (await clean(new Blob([x]))).arrayBuffer());
    const segment = (marker, body) => { const x = Buffer.alloc(4); x[0] = 255; x[1] = marker; x.writeUInt16BE(body.length + 2, 2); return Buffer.concat([x, body]); };
    const exif = Buffer.concat([Buffer.from('Exif\0\0II*\0\x08\0\0\0\x01\0', 'latin1'), Buffer.from([0x12, 1, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0]), Buffer.from('GPS-SLEPENS')]);
    const scan = Buffer.concat([segment(0xda, Buffer.from([1, 1, 0])), Buffer.from([1, 0xff, 0, 2, 0xff, 0xd0, 3])]), jpeg = Buffer.concat([Buffer.from([255, 0xd8]), segment(0xe0, Buffer.from('JFIF\0')), segment(0xe1, exif), segment(0xe2, Buffer.from('MPF\0SLEPENS')), segment(0xfe, Buffer.from('SLEPENS')), segment(0xdb, Buffer.from('tabula')), scan, Buffer.from([255, 0xd9]), Buffer.from('SLEPENS')]);
    const plain = await bytesOf(jpeg), end = jpeg.length - 'SLEPENS'.length;
    // Parasts foto beidzas tieši ar beigu atzīmi, aprauts – bez tās.
    assert.deepEqual(await bytesOf(jpeg.subarray(0, end)), plain);
    assert.ok(!(await bytesOf(jpeg.subarray(0, end - 2))).includes('SLEPENS'));
    assert.ok(!plain.includes('SLEPENS') && plain.includes('JFIF') && plain.includes('tabula') && plain.includes(scan));
    assert.equal(plain[plain.indexOf('Exif') + 25], 6, 'pagrieziens paliek');
    assert.deepEqual(await bytesOf(plain), plain, 'otrreiz attīrot nekas nemainās');
    // Lieki baiti starp daļām neaptur attīrīšanu; failu, kuru nevar saprast, atsaka.
    assert.deepEqual(await bytesOf(Buffer.concat([jpeg.subarray(0, 2), Buffer.from([7, 7]), jpeg.subarray(2)])), plain);
    for (const bad of [Buffer.from('GIF89a SLEPENS'), jpeg.subarray(0, 40), Buffer.concat([jpeg.subarray(0, 2), Buffer.from([255, 0xe1, 255, 255]), Buffer.from('SLEPENS')])]) await assert.rejects(clean(new Blob([bad])), /image-not-clean/);
    const chunk = (kind, body) => { const n = Buffer.alloc(4); n.writeUInt32BE(body.length); return Buffer.concat([n, Buffer.from(kind), Buffer.from(body), Buffer.alloc(4)]); };
    const png = await bytesOf(Buffer.concat([Buffer.from([0x89, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', 'galva'), chunk('tEXt', 'SLEPENS'), chunk('eXIf', 'SLEPENS'), chunk('IDAT', 'dati'), chunk('IEND', '')]));
    assert.ok(!png.includes('SLEPENS') && png.includes('galva') && png.includes('dati') && png.includes('IEND'));
    const riff = (kind, body) => { const n = Buffer.alloc(4); n.writeUInt32LE(body.length); return Buffer.concat([Buffer.from(kind), n, Buffer.from(body), Buffer.alloc(body.length % 2)]); };
    const webp = await bytesOf(Buffer.concat([Buffer.from('RIFF\0\0\0\0WEBP'), riff('VP8X', Buffer.from([0x0c, 0, 0, 0, 0, 0, 0, 0, 0, 0])), riff('VP8 ', 'dati'), riff('EXIF', 'SLEPENS')]));
    assert.ok(!webp.includes('SLEPENS') && webp.includes('dati') && webp[20] === 0 && webp.readUInt32LE(4) === webp.length - 8);
    assert.deepEqual(await bytesOf(Buffer.from('%PDF-1.4')), Buffer.from('%PDF-1.4'));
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

// Punktu noformējums (`look`): saglabājas, atsaucas, nonāk versijā un dalībnieka kartē; bez tā dati paliek 1. shēmā.
globalThis.routeMapEdits = require('../apps/map/editor.js').routeMapEdits;
{
    const looks = require('../apps/map/look.js'), s = make(memory()), first = s.create({ name: 'Izskats', source: example.source });
    let q = s.save({ ...first, points: model.copy(example.points), routes: model.copy(example.routes) });
    assert.equal(q.v, 1);
    const plainMap = q, draft = model.copy(q), [a, b] = q.points.map(x => x.id);
    looks.setStyle(draft, [a, b], 'color', '#0070c0'); looks.setStyle(draft, [a], 'sizeMm', 9);
    const long = Array.from({ length: 900 }, (_, i) => ({ x: i / 25, y: 18 + 15 * Math.sin(i / 9) })), own = looks.saveSymbol(draft, { name: 'Tornis', strokes: looks.tidyStrokes([{ color: null, width: 2, points: long }, { color: '#c00000', width: 4, points: [{ x: 1, y: 1 }] }]) });
    assert.equal(own, 'own-1');
    looks.setSymbol(draft, [b], own);
    q = s.save(draft);
    assert.deepEqual([q.v, looks.styleOf(q, a).sizeMm, looks.styleOf(q, b).color, q.points[1].symbol], [2, 9, '#0070c0', 'own-1']);
    assert.deepEqual(s.get(q.id), q, 'pārlādēts projekts ir tas pats');
    const given = maps.from(s.publish(q.id)), opened = maps.toProject(JSON.parse(given.text)), byName = (p, name) => p.points.find(x => x.name === name);
    model.validateProject(opened);
    assert.ok(given.text.length <= maps.MAX_TEXT);
    assert.deepEqual(looks.styleOf(opened, byName(opened, q.points[0].name).id), looks.styleOf(q, a));
    assert.deepEqual(looks.strokesOf(opened, byName(opened, q.points[1].name).symbol), looks.strokesOf(q, 'own-1'));
    assert.ok(!given.text.includes('Tornis') && !given.text.includes(a) && !given.text.includes(b), 'simbola nosaukums un punktu id dalībniekam nenonāk');
    const hidden = maps.from(s.versions(q.id)[0], { show: { points: false, route: false } });
    assert.ok(!hidden.text.includes('look') && !hidden.text.includes('own-'), 'slēptu punktu noformējums nenonāk');
    // Izvēle «visiem» iedarbojas arī uz atsevišķi noformētiem punktiem; izņemta punkta noformējums nepaliek.
    const all = model.copy(q); looks.setStyle(all, null, 'color', '#000000'); routeMapEdits.removePoint(all, a);
    q = s.save(all);
    assert.deepEqual([looks.styleOf(q, b).color, a in q.look.points], ['#000000', false]);
    const gone = model.copy(q); looks.removeSymbol(gone, own); assert.equal(gone.points[0].symbol, routeMapEdits.SYMBOLS[gone.points[0].role]);
    // Simboli, kas mērogojas līdzi kartei: atsevišķa shēmas versija, kas nonāk arī dalībnieka kartē; izslēdzot nekas nepaliek.
    {
        const bare = s.save({ ...s.create({ name: 'Mērogs', source: example.source }), points: model.copy(example.points), routes: model.copy(example.routes) }), on = model.copy(bare);
        looks.setScaling(on, true);
        const scaled = s.save(on), sent = maps.from(s.publish(scaled.id)), seen = maps.toProject(JSON.parse(sent.text));
        assert.deepEqual([scaled.v, sent.data.v, seen.v, seen.look.scaleWithMap], [3, 3, 3, true]);
        model.validateProject(seen);
        assert.throws(() => model.validateProject({ ...scaled, v: 2 }), e => e.code === 'invalid', 'versija atbilst laukiem');
        const off = model.copy(scaled); looks.setScaling(off, false);
        const back = s.save(off);
        assert.deepEqual([back.v, 'look' in back], [1, false]);
        // MGRS ir vadītāja kartes slānis: uzdevumā dalībnieks redz režģi, kurā viņu vērtē. Agrāk izdoto uzdevumu dati nemainās.
        const mgrs = s.save({ ...back, grid: { type: 'mgrs', stepM: 500 }, participantView: { ...back.participantView, grid: true } }), issued = s.publish(mgrs.id);
        assert.deepEqual([maps.from(issued).data.online.grid, maps.from(issued, { answers: 'lks92' }).data.online.grid], [{ type: 'mgrs', stepM: 500 }, { type: 'lks92', stepM: 500 }]);
        assert.deepEqual(maps.from(issued, { answers: 'lks92', show: { grid: false } }).data.online.grid, { type: 'none' });
    }
    // Atsaukšana līdz stāvoklim bez noformējuma un karte no versijas.
    q = s.save(model.withContent(q, plainMap));
    assert.deepEqual([q.v, 'look' in q], [1, false]);
    const [version] = s.versions(q.id), again = s.fromVersion(version.id, 'No versijas');
    assert.deepEqual([again.v, again.look.symbols.length, s.version(version.id).number], [2, 1, 1]);
    code(() => s.version('pub-nav'), 'missing');
    // Nosaukumi pēc maršruta secības, kā Virtual Compass V2.
    const named = model.copy(again), order = [...again.routes[0].pointIds].reverse();
    routeMapEdits.rename(named, order, { style: 'letters', prefix: '' });
    assert.deepEqual(new Set(named.points.map(x => x.name)).size, named.points.length);
    assert.ok(named.points.some(x => x.name === 'A') && named.points.some(x => x.name === 'S'));
}

fileChecks.then(() => console.log('routemap-store: OK (' + cases.length + ' kopīgie gadījumi)'), e => { console.error(e); process.exit(1); });
