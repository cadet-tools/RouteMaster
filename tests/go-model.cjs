'use strict';
// RouteGo datu līgums, atzīmes, vērtējums, kopija un apvienošana bez pārlūka. Izdomāti dati.
const assert = require('node:assert/strict');
const m = require('../apps/go/model.js'), stores = require('../apps/go/store.js'), { merge } = require('../apps/master/merge.js');
const memory = () => { const d = new Map(); return { get length() { return d.size; }, key: i => [...d.keys()][i], getItem: k => d.get(k) ?? null, setItem: (k, v) => d.set(k, v), removeItem: k => d.delete(k), d }; };
const point = (id, name, lat, lng) => ({ id, name, role: 'control', symbol: 'circle', legend: 'Apraksts ' + name, code: 'SLEPENS-' + name, notes: 'Piezīme ' + name, pos: { space: 'wgs84', lat, lng } });
const published = { id: 'pub-1', projectId: 'map-1', snapshot: { source: { kind: 'online', layerId: 'osm', georef: 'georeferenced' }, groups: [], points: [point('a', 'S', 56.95, 24.1), point('b', '31', 56.951, 24.101), point('c', '32', 56.952, 24.102), point('d', 'F', 56.953, 24.103), point('x', '99', 56.96, 24.2)],
    routes: [{ id: 'r', name: 'R', pointIds: ['a', 'b', 'c', 'd'] }, { id: 'loop', name: 'L', pointIds: ['a', 'b', 'c', 'b', 'a'] }] } };
const now = '2026-12-28T10:00:00.000Z', T = Date.parse(now);
const course = (routeId, rules) => m.newCourse({ name: 'Tests', published, routeId, now, rules });
(async () => {
    const storage = memory(), store = stores.create(storage, () => now);
    const base = store.add(course('r'));
    const places = Object.fromEntries(published.snapshot.points.map(p => [p.id, p.pos]));
    const issue = await store.newIssue(base.id, { snapshot: published.snapshot }), task = issue.task;

    // Dalībnieks nesaņem kodus, piezīmes, marķējumu, kartes ID vai vietas.
    const text = JSON.stringify(task);
    for (const s of Object.values(base.secrets)) assert.ok(!text.includes(s.token) && !text.includes(s.code));
    assert.ok(!/SLEPENS|Piezīme|map-1|pub-1|encPriv|56\.95/.test(text));
    assert.deepEqual(Object.keys(m.courseMap(published, base).snapshot.points).length, 4);

    // S → KP1 → KP2 → F; nepareiza secība, atkārtojums un priekšlaicīgs finišs.
    const sign = id => base.secrets[id], run = m.newRun(task, { name: 'Testa Dalībnieks' }, T);
    const at = async (id, sec, more = {}) => m.mark(task, run, await m.pointOf(task, { token: sign(id).token }), { method: 'qr', proof: sign(id).token, now: T + sec * 1000, ...more });
    assert.equal(m.readSign('https://x.test/run/#kp=' + base.id + '.' + sign('b').token).token, sign('b').token);
    assert.equal(m.readSign('https://x.test/run/#kp=../../evil'), null);
    assert.equal(await m.pointOf(task, { token: 'A'.repeat(14) }), -1);
    assert.equal((await at('b', 1)).code, 'not-started');
    assert.equal((await at('a', 0)).code, 'start');
    assert.equal((await at('c', 60)).code, 'order');
    assert.equal((await at('b', 120)).code, 'visit');
    assert.equal((await at('b', 125)).code, 'duplicate');
    assert.equal((await at('d', 130)).code, 'early');
    const k = sign('c'), typed = await m.pointOf(task, { code: k.code });
    assert.equal(m.mark(task, run, typed, { method: 'code', proof: k.code, now: T + 300e3 }).code, 'visit');
    assert.equal((await at('d', 400)).code, 'finish');
    assert.equal((await at('d', 401)).code, 'over');
    assert.deepEqual(run.visits.map(v => v.method), ['qr', 'qr', 'code', 'qr']);

    // Saņemšana: atkārtojums nedublējas, cits saturs paliek izskatīšanai.
    const result = m.resultOf(task, run, T + 401e3);
    const first = await store.accept(issue.id, result);
    assert.deepEqual([first.duplicate, first.percent, first.score.status, first.score.visited], [false, 100, 'ok', 2]);
    assert.equal((await store.accept(issue.id, result)).duplicate, true);
    const changed = m.copy(result); changed.finishSec = 100;
    assert.equal((await store.accept(issue.id, changed)).conflict, true);
    assert.equal((await store.accept(issue.id, changed)).duplicate, true);
    assert.deepEqual([store.results(issue.id).results.length, store.results(issue.id).results[0].other.length, store.results(issue.id).results[0].result.finishSec], [1, 1, 400]);

    // Viltota atzīme, nepierādīta poga un izmainīta secība netiek ieskaitīta.
    const forged = m.copy(result); forged.visits[1].proof = 'Z'.repeat(14);
    assert.equal(m.score(base, forged).rows[1].state, 'unproven');
    const pressed = m.copy(result); pressed.visits[2] = { stopId: 's3', elapsedSec: 300, method: 'button' };
    assert.equal(m.score(base, pressed).rows[2].state, 'unproven');
    const swapped = m.copy(result); [swapped.visits[1], swapped.visits[2]] = [swapped.visits[2], swapped.visits[1]];
    assert.ok(m.score(base, swapped).visited < 2);
    assert.throws(() => m.validateResult({ ...result, extra: 1 }));
    await assert.rejects(store.accept(issue.id, { ...result, task: 'cits' }));

    // Viens KP divas reizes; starts un finišs tajā pašā vietā.
    const loop = store.add(course('loop')), li = await store.newIssue(loop.id, { snapshot: published.snapshot }), lr = m.newRun(li.task, { name: 'A' }, T);
    assert.equal(li.task.p.length, 3);
    const go = (id, sec) => m.pointOf(li.task, { token: loop.secrets[id].token }).then(p => m.mark(li.task, lr, p, { method: 'qr', proof: loop.secrets[id].token, now: T + sec * 1000 }).code);
    assert.deepEqual([await go('a', 0), await go('a', 1), await go('b', 10), await go('b', 11), await go('c', 20), await go('b', 30), await go('a', 40)], ['start', 'duplicate', 'visit', 'duplicate', 'visit', 'visit', 'finish']);
    assert.equal(m.score(loop, m.resultOf(li.task, lr, T)).status, 'ok');

    // Rogainings: punktu vērtības, sods, diskvalifikācija.
    const rog = course('r', { mode: 'score', durationMin: 5, penalty: 2, dqMin: 10 }); rog.stops[1].points = 3; rog.stops[2].points = 7;
    const late = m.copy(result); late.finishSec = 6 * 60 + 1; late.visits[2].method = 'qr'; late.visits.forEach((v, i) => { v.proof = rog.secrets[rog.stops[i].pointId].token; v.elapsedSec = i; });
    [late.visits[1], late.visits[2]] = [late.visits[2], late.visits[1]]; late.visits.forEach((v, i) => { v.elapsedSec = i; });
    assert.deepEqual((({ raw, max, overMin, penalty, total, percent, status }) => [raw, max, overMin, penalty, total, percent, status])(m.score(rog, late)), [10, 10, 2, 4, 6, 60, 'late']);
    late.finishSec = 3600; assert.equal(m.score(rog, late).status, 'dq');

    // GPS: vājš signāls un attālums neļauj; tuvums tikai piedāvā; simulēta vai nepiesaistīta karte neder.
    const gps = store.add(course('r', { check: 'gps' }));
    assert.deepEqual(m.problems(gps, { ...published.snapshot, source: { georef: 'none' } }), ['gps-map']);
    const gi = await store.newIssue(gps.id, { snapshot: published.snapshot, places }), gr = m.newRun(gi.task, { name: 'A' }, T);
    m.mark(gi.task, gr, 0, { method: 'button', now: T });
    const before = JSON.stringify(gr);
    assert.equal(m.near(gi.task, gr, { lat: 56.951, lng: 24.101, accuracy: 80 }).code, 'weak');
    assert.equal(m.near(gi.task, gr, { lat: 56.9515, lng: 24.101, accuracy: 5 }).code, 'far');
    assert.equal(m.near(gi.task, gr, { lat: 56.952, lng: 24.102, accuracy: 5 }).code, 'far', 'nākamais ir KP 31');
    const hit = m.near(gi.task, gr, { lat: 56.9511, lng: 24.101, accuracy: 5 });
    assert.equal(hit.code, 'ok'); assert.ok(Math.abs(hit.distance - 11.1) < .2);
    assert.equal(JSON.stringify(gr), before, 'tuvums neko neieskaita');
    assert.deepEqual(m.arrive(gi.task, gr, { lat: 56.951, lng: 24.101, accuracy: 5 }, { index: 1, n: 9, from: 0 }, T), { dwell: null, hit: null }, 'bez vadītāja atļaujas pati neatzīmē');

    // Automātiska GPS atzīme: trīs derīgi mērījumi pēc kārtas vismaz 6 sekundēs; tikai nākamais KP, nekad starts vai finišs.
    const walk = (task, run, fixes) => { let dwell = null; return fixes.map(([lat, lng, accuracy, sec]) => { const out = m.arrive(task, run, { lat, lng, accuracy }, dwell, T + sec * 1000); dwell = out.dwell; if (out.hit) m.mark(task, run, out.hit.point, { method: 'gps', now: T + sec * 1000, distance: out.hit.distance, accuracy: out.hit.accuracy, auto: true }); return out.hit ? out.hit.index : 0; }); };
    const auto = store.add(course('r', { check: 'gps', autoGps: true, wrongOrder: 'penalty' })), ai = await store.newIssue(auto.id, { snapshot: published.snapshot, places }), auT = ai.task, ar = m.newRun(auT, { name: 'A' }, T), near31 = [56.951, 24.101], near32 = [56.952, 24.102];
    const begin = places[auto.stops[0].pointId]; assert.deepEqual(walk(auT, ar, [0, 5, 9].map(sec => [begin.lat, begin.lng, 5, sec])), [0, 0, 0], 'startu apstiprina dalībnieks');
    m.mark(auT, ar, 0, { method: 'button', now: T });
    assert.deepEqual(walk(auT, ar, [[...near32, 5, 10], [...near32, 5, 14], [...near32, 5, 18]]), [0, 0, 0], 'garāmejot citam KP, sods nerodas pats');
    assert.deepEqual(walk(auT, ar, [[...near31, 5, 20], [...near31, 5, 23], [...near31, 80, 25], [...near31, 5, 26], [...near31, 5, 29], [...near31, 5, 31], [...near31, 5, 32], [...near31, 5, 40]]), [0, 0, 0, 0, 0, 0, 1, 0], 'vājš mērījums sāk skaitīt no jauna, un vienu ierašanos skaita vienreiz');
    assert.deepEqual(walk(auT, ar, [[...near32, 5, 50], [...near32, 5, 53], [...near32, 5, 56]]), [0, 0, 2]);
    const end = places[auto.stops.at(-1).pointId]; assert.deepEqual(walk(auT, ar, [[end.lat, end.lng, 5, 60], [end.lat, end.lng, 5, 64], [end.lat, end.lng, 5, 70]]), [0, 0, 0], 'finišu apstiprina dalībnieks');
    const done = m.near(auT, ar, { ...end, accuracy: 5 }); m.mark(auT, ar, done.point, { method: 'gps', now: T + 80e3, distance: done.distance, accuracy: 5 });
    const autoResult = m.validateResult(m.resultOf(auT, ar, T + 80e3)); assert.deepEqual([autoResult.v, autoResult.visits.map(v => v.auto || false)], [2, [false, true, true, false]]);
    assert.equal(m.score(ai.course, autoResult).status, 'ok'); assert.ok(m.score({ ...ai.course, rules: { ...ai.course.rules, autoGps: false } }, autoResult).suspicious > 0, 'ja vadītājs neatļāva, atzīme nav pierādīta');
    // `v` 2 tikai tad, ja noteikumu lieto; citādi ieraksts ir tāds pats kā agrāk. Citi `v` 2 lauki pieder jaunākai programmai.
    const raw = id => JSON.parse(storage.getItem('route-suite:v1:go-course:' + id)); assert.deepEqual([raw(gps.id).v, 'autoGps' in raw(gps.id).rules, raw(auto.id).v, raw(auto.id).rules.autoGps], [1, false, 2, true]);
    assert.deepEqual([m.compactTask(gi.task).v, m.compactTask(auT).v, m.compactTask(auT).r.autoGps, m.resultOf(gi.task, { ...gr, finishSec: 1 }, T).v], [1, 2, true, 1]);
    for (const v of [1, 2]) assert.throws(() => m.validateCourse({ ...raw(auto.id), v, rules: { ...raw(auto.id).rules, velJaunaks: true } }), e => e.code === (v > 1 ? 'newer' : 'invalid'));

    // Izdotā versija nemainās, kods paliek, kopijai ir savi kodi.
    const edited = m.copy(base); edited.name = 'Cits'; edited.stops[1].points = 5;
    const saved = store.save(edited);
    assert.equal(store.issue(issue.id).course.name, 'Tests'); assert.deepEqual(saved.secrets, base.secrets);
    assert.throws(() => store.save(edited), e => e.code === 'conflict');
    assert.notEqual(store.duplicate(base.id, 'Kopija').secrets.a.token, base.secrets.a.token);
    assert.equal((await store.newIssue(base.id, { snapshot: published.snapshot })).number, 2);
    assert.throws(() => store.remove(base.id), e => e.code === 'has-results');

    // Kartes maiņa Studio: pazīstamās pieturas patur punktus, jauna saņem kodu, lomas izriet no vietas.
    const nextMap = { ...published, id: 'pub-2', snapshot: m.copy(published.snapshot) }, route = nextMap.snapshot.routes.find(r => r.id === saved.map.routeId), kept = saved.stops[1];
    nextMap.snapshot.points.push({ ...nextMap.snapshot.points[0], id: 'jauns', name: 'J' }); route.pointIds.splice(1, 0, 'jauns');
    const moved = m.useMap(saved, nextMap, route.id, true);
    m.validateCourse(moved);
    assert.equal(moved.stops[1].pointId, 'jauns'); assert.ok(moved.secrets.jauns); assert.equal(moved.stops.find(s => s.stopId === kept.stopId).points, 5);
    assert.equal(moved.map.publishedMapId, 'pub-2'); assert.notEqual(saved.map.publishedMapId, 'pub-2');
    // RouteAction vieta rezultātā: atbilde nemaina KP punktus, nezināms lauks ir kļūda.
    const answered = { ...m.copy(result), actions: [{ stopId: result.visits[0].stopId, id: 'a1', revision: 1, try: 1, elapsedSec: 5, status: 'answered', answer: '4' }] };
    assert.equal(m.score(issue.course, m.validateResult(answered)).total, m.score(issue.course, result).total);
    assert.throws(() => m.validateResult({ ...answered, actions: [{ ...answered.actions[0], correct: true }] }));

    // Iestatījumi. Agrāka ieraksta trūkstošie lauki nozīmē to pašu, ko toreiz; jaunai distancei ir īpašnieka sākuma vērtības.
    assert.deepEqual([m.DEFAULTS.radiusM, m.DEFAULTS.accuracyM, m.DEFAULTS.penalty, m.DEFAULTS.penaltyEach], [30, 15, 1, 1]);
    const older = m.copy(base); delete older.rules.codeOk; delete older.rules.graceMin; delete older.stops[1].check;
    m.validateCourse(older); assert.deepEqual([older.rules.codeOk, older.rules.graceMin, older.stops[1].check], [true, 0, '']);
    for (const [key, bad] of [['radiusM', 4], ['accuracyM', 501], ['penalty', -1], ['penaltyEach', 0], ['graceMin', 1.5], ['attempts', 21], ['rank', 'x'], ['showResult', ''], ['openTo', NaN]]) assert.throws(() => course('r', { [key]: bad }), key);
    // Uzdevuma saitē ir tikai atšķirības, un no tās atjaunojas tas pats.
    const wire = m.compactTask(task); assert.deepEqual(wire.r, { accuracyM: 15 }); assert.equal(wire.s[1].length, 4); assert.deepEqual(m.checkTask(m.copy(wire)), task);
    const later = Date.now() + 864e5, codes = [];
    assert.ok(m.problems(course('r', { openTo: 1 }), published.snapshot).includes('window') && m.problems(course('r', { dqMissing: 3 }), published.snapshot).includes('dq-missing'));
    // Viens KP ar GPS pārējā QR distancē: koordinātas ir tikai tam.
    const mixed = course('r', { wrongOrder: 'penalty', orderPenalty: 2, missPenalty: 3, graceMin: 5, penaltyEach: 10, penalty: 4, codeOk: false, earlyFinish: false, openTo: later });
    mixed.stops[1].check = 'gps'; mixed.stops[1].radiusM = 50; mixed.stops[1].points = 10; mixed.stops[2].points = 20; store.add(mixed);
    const mi = await store.newIssue(mixed.id, { snapshot: published.snapshot, places }), mt = mi.task, mr = m.newRun(mt, { name: 'M' }, T);
    assert.deepEqual(mt.p.map(p => 'g' in p), [false, true, false, false]);
    assert.equal(m.mark(m.checkTask({ ...m.copy(mt), r: { ...mt.r, openFrom: T + 1 } }), m.newRun(mt, { name: 'M' }, T), 0, { method: 'button', now: T }).code, 'not-open');
    assert.equal(m.mark(m.checkTask({ ...m.copy(mt), r: { ...mt.r, openTo: T - 1 } }), m.newRun(mt, { name: 'M' }, T), 0, { method: 'button', now: T }).code, 'closed');
    m.mark(mt, mr, 0, { method: 'button', now: T });
    const qr = id => ({ method: 'qr', proof: mixed.secrets[id].token });
    assert.equal(m.mark(mt, mr, 2, { method: 'code', proof: mixed.secrets.c.code, now: T + 1e3 }).code, 'no-code');
    assert.equal(m.mark(mt, mr, 2, { ...qr('c'), now: T + 60e3 }).code, 'visit', 'nepareizu secību ieskaita ar sodu');
    assert.equal(m.mark(mt, mr, 3, { ...qr('d'), now: T + 61e3 }).code, 'required');
    const spot = m.near(mt, mr, { lat: 56.95135, lng: 24.101, accuracy: 5 }); assert.deepEqual([spot.code, spot.index], ['ok', 1], 'savs rādiuss 50 m');
    assert.equal(m.mark(mt, mr, 1, { method: 'gps', distance: spot.distance, accuracy: 5, now: T + 120e3 }).code, 'visit');
    assert.equal(m.mark(mt, mr, 3, { ...qr('d'), now: T + 76 * 60e3 }).code, 'finish');
    const ms = m.score(mi.course, m.resultOf(mt, mr, T + 76 * 60e3)); // 16 min kavējums, 5 brīvas, 11 → divas daļas × 4; viena secības kļūda × 2
    assert.deepEqual([ms.raw, ms.late, ms.swaps, ms.penalty, ms.total, ms.visited, ms.suspicious, ms.status], [30, 8, 1, 10, 20, 2, 0, 'late']);
    const gap = m.resultOf(mt, mr, T + 1); gap.visits = gap.visits.filter(v => v.stopId !== 's2'); gap.finishSec = 60;
    assert.deepEqual((x => [x.missed, x.penalty, x.status])(m.score(mi.course, gap)), [1, 3, 'incomplete']);
    assert.equal(m.score({ ...mi.course, rules: { ...mi.course.rules, dqMissing: 1 } }, gap).status, 'dq');
    const rogain = m.copy(mi.course); rogain.rules.mode = 'score'; assert.notEqual(m.score(rogain, gap).status, 'incomplete'); rogain.stops[1].must = true; assert.equal(m.score(rogain, gap).status, 'incomplete');
    // Sagatave neskar distanci un neņem līdzi starta laiku.
    const preset = store.savePreset('Mežs', mixed.rules); assert.equal(preset.rules.openTo, 0); assert.equal(preset.rules.orderPenalty, 2);
    assert.equal(store.savePreset('Mežs', m.DEFAULTS).id, preset.id); assert.equal(store.presets().length, 1); assert.equal(store.course(mixed.id).rules.orderPenalty, 2);

    // Rezerves kopija un divu ierīču apvienošana.
    for (const [key, raw] of storage.d) stores.validate(key, raw);
    assert.throws(() => stores.validate('route-suite:v1:go-course:cits', storage.getItem('route-suite:v1:go-course:' + base.id)));
    const key = 'route-suite:v1:go-results:' + issue.id, other = m.copy(result); other.attempt = 'try-2';
    const old = [[key, storage.getItem(key)]], mineBox = JSON.parse(old[0][1]), theirBox = m.copy(mineBox);
    mineBox.results.push({ ...m.copy(mineBox.results[0]), id: 'try-2', result: other }); mineBox.placed.a = { at: 5, checked: true };
    theirBox.results.push({ ...m.copy(theirBox.results[0]), id: 'try-3', result: { ...other, attempt: 'try-3' } }); theirBox.placed.b = { at: 6, checked: false };
    const joined = merge(old, [[key, JSON.stringify(mineBox)]], [[key, JSON.stringify(theirBox)]], 'mine');
    assert.equal(joined.conflicts.length, 0);
    const box = JSON.parse(joined.entries[0][1]);
    assert.deepEqual([box.results.map(r => r.id).filter(id => /^try-\d$/.test(id)).sort(), Object.keys(box.placed).sort()], [['try-2', 'try-3'], ['a', 'b']]);
    stores.validate(key, joined.entries[0][1]);
    const ck = 'route-suite:v1:go-course:' + base.id, cv = n => [[ck, JSON.stringify({ ...saved, name: n })]];
    assert.equal(merge(cv('A'), cv('B'), cv('C'), 'mine').conflicts[0].kind, 'course');
    // Vairāki ieraksti kā viens: kļūda, pilna krātuve vai citas cilnes izmaiņa neatstāj daļu ierakstu.
    const quota = (room, start) => { const x = memory(); for (const [k, v] of start) x.setItem(k, v); const used = () => [...x.d].reduce((n, [k, v]) => n + k.length + v.length, 0); const raw = x.setItem; x.setItem = (k, v) => { const was = x.d.get(k); if (used() - (was === undefined ? 0 : k.length + was.length) + k.length + v.length > room) throw Object.assign(Error('full'), { name: 'QuotaExceededError' }); raw(k, v); }; return x; };
    const filled = [['a', '1'.repeat(40)], ['b', '2'.repeat(10)], ['c', '3'.repeat(30)]], same = x => assert.deepEqual([...x.d].sort(), filled);
    for (let room = 83; room < 200; room++) {
        const box = quota(room, filled), done = await stores.atomic(box, async v => { v.removeItem('a'); v.setItem('b', 'x'.repeat(50)); v.setItem('c', ''); v.setItem('new', 'y'.repeat(60)); assert.deepEqual([v.getItem('a'), v.length, [0, 1, 2].map(v.key).sort().join()], [null, 3, 'b,c,new']); same(box); return 7; }).catch(e => e.code);
        if (room < 115) { assert.equal(done, 'storage-full'); same(box); } else { assert.equal(done, 7); assert.equal(box.getItem('a'), null); assert.equal(box.getItem('new').length, 60); }
    }
    const halfway = quota(500, filled); await assert.rejects(stores.atomic(halfway, async v => { v.setItem('a', 'z'); throw Error('apstājās'); }), /apstājās/); same(halfway);
    await assert.rejects(stores.atomic(halfway, async v => { v.setItem('a', 'z'); v.setItem('b', 'z'); halfway.setItem('b', 'cita cilne'); }), e => e.code === 'conflict'); assert.deepEqual([halfway.getItem('a'), halfway.getItem('b')], [filled[0][1], 'cita cilne']);
    const sized = stores.usage(quota(500, [['route-suite:v1:map:x', '12'], ['route-suite:v1:go-issue:x', '123'], ['route-suite:v1:go-results:x', '1'], ['z', '4567']])); assert.deepEqual([sized.maps, sized.courses, sized.results, sized.other, sized.used], [22, 28, 28, 5, 83]);
    // Ar iepriekšējo versiju izdota distance, iesākts gājiens un nodots rezultāts paliek lasāmi, un vērtējums nemainās.
    const v1 = require('./fixtures/go-v1.json'), was = m.validateCourse(m.copy(v1.course)), oldTask = await m.checkTask(m.copy(v1.task)), oldResult = m.validateResult(m.copy(v1.result)), again = m.score(was, oldResult);
    for (const k of ['visited', 'raw', 'max', 'overMin', 'penalty', 'total', 'percent', 'status', 'suspicious', 'elapsedSec']) assert.deepEqual(again[k], v1.score[k], 'v1 ' + k);
    const going = m.copy(v1.started), step = await m.pointOf(oldTask, { token: v1.course.secrets.b.token });
    assert.equal(m.mark(oldTask, going, step, { method: 'qr', proof: v1.course.secrets.b.token, now: going.started + 60e3 }).code, 'visit');
    console.log('go-model: ok');
})().catch(e => { console.error(e); process.exit(1); });
