'use strict';
// RoutePlay loģika bez pārlūka: datu versijas, neitrālais laiks, posmi, vietas, CSV, darbības, pulkstenis, kompass un kartes saite. Izdomāti dati.
const assert = require('node:assert/strict'), { webcrypto } = require('node:crypto');
globalThis.crypto ??= webcrypto;
const model = require('../apps/go/model.js'), analysis = require('../apps/go/analysis.js'), compass = require('../apps/play/compass.js'), link = require('../apps/play/map-link.js'), answers = require('../apps/action-demo/answers.js'), demo = require('../apps/action-demo/tasks.js');
const names = ['S', '31', '32', '33', 'F'];
const snapshot = { points: names.map((n, i) => ({ id: 'p' + n, name: n, legend: '', notes: '', code: '', pos: { space: 'wgs84', lat: 56.95 + i / 1000, lng: 24.1 } })), routes: [{ id: 'rt', name: 'A', pointIds: names.map(n => 'p' + n) }], source: { georef: 'georeferenced' } };
const make = (rules = {}, stops = {}) => { const c = model.newCourse({ name: 'Paraugs', published: { projectId: 'm', id: 'v', snapshot }, routeId: 'rt', now: '2030-01-01T10:00:00.000Z', rules }); for (const s of c.stops) Object.assign(s, stops[s.pointId.slice(1)]); return model.validateCourse(c); };
const issueOf = course => ({ id: 'gi-1', course, keys: { encPub: 'A'.repeat(87) } });
const T0 = Date.parse('2030-01-01T10:00:00Z');
async function walk(course, order, end) {
    const task = await model.buildTask({ issue: issueOf(course), snapshot }), run = model.newRun(task, { name: '=Lūsis' }, T0), at = n => task.s[course.stops.findIndex(s => s.pointId === 'p' + n)][1];
    model.mark(task, run, at('S'), { method: 'button', now: T0 });
    for (const [n, sec] of order) model.mark(task, run, at(n), { method: 'qr', proof: course.secrets['p' + n].token, now: T0 + sec * 1000 });
    if (end) model.mark(task, run, at('F'), { method: 'qr', proof: course.secrets.pF.token, now: T0 + end * 1000, confirmed: true });
    return { task, run, result: () => model.validateResult(JSON.parse(JSON.stringify(model.resultOf(task, run, T0 + (end || 9999) * 1000)))) };
}
(async () => {
    // Datu versijas: bez jaunajām iespējām ieraksts ir tieši vecā formāta.
    const plain = make(), sealed = model.seal(plain);
    assert.equal(sealed.v, 1); for (const k of Object.keys(model.BASE2)) assert.ok(!(k in sealed.rules), k); assert.ok(sealed.stops.every(s => !('neutralMin' in s) && !('byMin' in s)));
    assert.deepEqual(model.validateCourse(JSON.parse(JSON.stringify(sealed))), plain);
    const old = model.compactTask(await model.buildTask({ issue: issueOf(plain), snapshot })); assert.equal(old.v, 1); assert.ok(!['nt', 'lt', 'ac'].some(k => k in old));
    assert.equal(model.seal(make({ showNext: true })).v, 2); assert.equal(model.seal(make({}, { 31: { neutralMin: 1 } })).v, 2);
    const secret = JSON.stringify(await model.buildTask({ issue: issueOf(make({}, { 31: { action: { id: 'demo-scale', revision: 1, must: true }, note: 'slepena piezīme' } })), snapshot }));
    assert.ok(!/slepena/.test(secret) && !secret.includes(plain.secrets.p31.token), 'dalībnieka uzdevumā nav atbilžu un piezīmju');
    assert.throws(() => model.validateCourse({ ...JSON.parse(JSON.stringify(sealed)), jauns: 1 }), e => e.code === 'invalid'); assert.throws(() => model.validateCourse({ ...sealed, v: 9 }), e => e.code === 'newer');

    // Neitrālais laiks: neskaita līdz nākamajai atzīmei, bet ne vairāk par atļauto.
    const calm = make({ durationMin: 10 }, { 31: { neutralMin: 2 }, 33: { byMin: 5 } });
    const a = await walk(calm, [['31', 100], ['32', 400], ['33', 500]], 700), s = model.score(calm, a.result());
    assert.deepEqual([s.grossSec, s.neutralSec, s.elapsedSec, s.overMin], [700, 120, 580, 0]); assert.equal(s.tardy, 1, '33 pēc neto 380 s, termiņš 300 s'); assert.equal(s.total, 3 - 1);
    const short = await walk(calm, [['31', 100], ['32', 160]], 300); assert.equal(model.score(calm, short.result()).neutralSec, 60, 'īsāku pāreju neskaita tikai tik, cik tā ilga');
    const live = await walk(calm, [['31', 100]]); assert.deepEqual(model.clock(live.task, live.run, T0 + 150e3), { gross: 150, neutral: 50, net: 100, left: 70 }); assert.deepEqual(model.clock(live.task, live.run, T0 + 300e3), { gross: 300, neutral: 120, net: 180, left: 0 });
    assert.deepEqual(analysis.splits(calm, a.result()).map(x => [x.stopId, x.leg, x.neutral, x.net]), [['s1', 0, 0, 0], ['s2', 100, 0, 100], ['s3', 300, 120, 280], ['s4', 100, 0, 380], ['s5', 200, 0, 580]]);

    const calmLeg = analysis.legs(calm, [{ id: 'a', result: a.result(), s }]).find(l => l.from === 's2'); assert.deepEqual([calmLeg.calm, calmLeg.best], [true, null], 'neitrālā posmā labākā nav');

    // Brīva secība: citāds ceļš ir cits posms, un to nesalīdzina.
    const free = make({ mode: 'free' }), entry = (id, x) => ({ id, course: free, result: x.result(), r: { id, result: x.result(), other: [] }, s: model.score(free, x.result()) });
    const e = [entry('a', await walk(free, [['31', 60], ['32', 150], ['33', 200]], 300)), entry('b', await walk(free, [['33', 50], ['31', 100], ['32', 180]], 260)), entry('c', await walk(free, [['31', 60], ['32', 150], ['33', 200]], 300))];
    const legs = analysis.legs(free, e), leg = (x, y) => legs.find(l => l.from === x && l.to === y);
    assert.deepEqual(leg('s2', 's3').times, { a: 90, b: 80, c: 90 }); assert.equal(leg('s2', 's3').best, 80); assert.equal(leg('s4', 's2').count, 1); assert.equal(leg('s1', 's4').count, 1);
    const forged = e[0].result; forged.visits[1].proof = 'ABCDEFGHJKLMNP'; const bad = analysis.legs(free, [{ id: 'x', result: forged, s: model.score(free, forged) }]); assert.ok(!bad.some(l => l.from === 's2' || l.to === 's2'), 'nepierādīta atzīme posmu neveido');
    const placed = analysis.rank(free, [entry('a', await walk(free, [['31', 60], ['32', 150], ['33', 200]], 300)), e[1], e[2]]); assert.deepEqual(placed.map(x => [x.id, x.place]), [['b', 1], ['a', 2], ['c', 2]]);
    const retired = await walk(free, [['31', 60]]); model.stop(retired.task, retired.run, T0 + 90e3, true); assert.equal(analysis.rank(free, [e[1], entry('r', retired)])[1].place, null);
    const file = analysis.csv(analysis.table(free, placed, { t: x => x, name: x => x, moment: String })); assert.ok(file.startsWith('\ufeff') && file.includes("'=Lūsis") && !/;=/.test(file)); assert.equal(new Set(file.trim().split('\r\n').map(r => r.split(';').length)).size, 1);
    assert.ok(!analysis.csv(analysis.table(free, placed, { t: x => x, name: x => x, moment: String, names: false })).includes('Lūsis'));

    // Pulkstenis: pārbaudīts tikai, ja salīdzināts abos galos; pārbīdi pamana.
    const timed = async shift => { const x = await walk(plain, [['31', 60], ['32', 90], ['33', 120]], 900); x.run.events = [{ t: 2, k: 'time', d: 40 }]; if (shift !== null) x.run.events.push({ t: 899, k: 'time', d: 40 + shift }); return model.score(plain, x.result()); };
    assert.deepEqual((await timed(null)).time, { checked: false, shifted: 0 }); assert.deepEqual((await timed(1)).time, { checked: true, shifted: 0 }); const moved = await timed(-300); assert.equal(moved.time.shifted, -300); assert.equal(moved.suspicious, 1);

    // Praktiskā darbība: ierašanās paliek, obligātā aiztur finišu, punkti stāv atsevišķi.
    const acts = make({}, { 31: { action: { id: 'demo-scale', revision: 1, must: true } } }), w = await walk(acts, [['31', 60], ['32', 90], ['33', 120]]), act = model.actionAt(w.task, 1);
    assert.equal(model.mark(w.task, w.run, w.task.s[4][1], { method: 'button', now: T0 + 130e3 }).code, 'action'); model.beginAction(w.run, act, T0 + 140e3); model.closeAction(w.run, act, { status: 'answered', answer: '895' }, T0 + 200e3);
    assert.equal(model.mark(w.task, w.run, w.task.s[4][1], { method: 'qr', proof: acts.secrets.pF.token, now: T0 + 210e3 }).code, 'finish'); const done = w.result(); assert.deepEqual([done.v, done.actions[0].startedSec, done.actions[0].elapsedSec], [2, 140, 200]); assert.equal(model.score(acts, done).max, 3);
    const grade = (id, answer, review, status = 'answered') => { const g = answers.grade([{ id: 'demo-' + id, revision: 1, status, answer, elapsedSec: 9 }], review); return [g.state, g.points]; };
    assert.deepEqual(grade('scale', '895'), ['ok', 5]); assert.deepEqual(grade('scale', '36'), ['wrong', 0]); assert.deepEqual(grade('north', '1'), ['ok', 3]); assert.deepEqual(grade('first-aid', '0,1,2'), ['wrong', 0]); assert.deepEqual(grade('knot', ''), ['review', 0]); assert.deepEqual(grade('knot', '', 4), ['ok', 4]); assert.deepEqual(grade('orient', ''), ['done', 1]); assert.deepEqual(grade('scale', '900', undefined, 'skipped'), ['skipped', 0]);
    assert.ok(demo.list.every(x => Object.keys(x).every(k => ['kind', 'version', 'id', 'revision', 'demo', 'type', 'points', 'title', 'prompt', 'maxAttempts', 'limitSec', 'gradeAt', 'unit', 'options'].includes(k))), 'dalībnieka uzdevumos nav atbilžu lauku');

    // Kompass: neabsolūtu leņķi par ziemeļiem neuzskata.
    assert.equal(compass.read({ alpha: 90, absolute: false }), null); assert.equal(compass.read({ alpha: 90, absolute: true }).deg, 270); assert.equal(compass.read({ webkitCompassHeading: 350, webkitCompassAccuracy: 10 }, 90).deg, 80); assert.equal(compass.read({ webkitCompassHeading: 10, webkitCompassAccuracy: -1 }), null);
    assert.equal(Math.round(compass.mean([350, 10]).deg) % 360, 0); assert.equal(compass.gap(350, 10), 20);

    // Kartes saite: tikai publiska https adrese, un svešu vai mainītu failu neatver.
    for (const wrong of ['http://a.lv/x', 'https://localhost/x', 'https://192.168.1.1/x', 'https://u:p@a.lv/x', 'https://a.lv:8443/x', 'https://[::1]/x', 'javascript:alert(1)', 'x']) assert.throws(() => link.safe(wrong), e => e.code === 'link-address', wrong);
    assert.match(link.direct('https://drive.google.com/file/d/ABCDEFGH1234/view?usp=sharing'), /^https:\/\/drive\.usercontent\.google\.com\/download\?.*id=ABCDEFGH1234$/);
    const key = link.newKey(), box = await link.seal(new Blob(['karte']), key); assert.deepEqual(link.unpack(link.pack({ url: 'https://a.lv/x', key })), { url: 'https://a.lv/x', key }); assert.equal(link.unpack('zzz'), null);
    const real = globalThis.fetch, answer = body => { globalThis.fetch = async () => new Response(body); }; answer(await box.arrayBuffer()); assert.equal(await (await link.download({ url: 'https://a.lv/x', key })).text(), 'karte');
    const spoiled = new Uint8Array(await box.arrayBuffer()); spoiled[20] ^= 1; answer(spoiled); await assert.rejects(link.download({ url: 'https://a.lv/x', key }), e => e.code === 'link-damaged'); globalThis.fetch = async () => { throw TypeError(); }; await assert.rejects(link.download({ url: 'https://a.lv/x', key }), e => e.code === 'link-blocked'); globalThis.fetch = real;
    console.log('play-model: ok');
})().catch(error => { console.error(error); process.exit(1); });
