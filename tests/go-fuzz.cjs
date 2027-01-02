'use strict';
// RouteGo noturība bez pārlūka: nejaušas distances, noteikumi un dalībnieku gājieni. Vērtējumu salīdzina ar testa paša aprēķinu no noteikumu apraksta
// (docs/ROUTEGO-STATUS.md), nevis ar modeļa funkcijām. Otrā daļa: pārbīdīts telefona pulkstenis, slikti GPS mērījumi un sabojāti rezultāti. Izdomāti dati.
//   node tests/go-fuzz.cjs [sēkla] [distanču skaits]
const assert = require('node:assert/strict');
const m = require('../apps/go/model.js'), stores = require('../apps/go/store.js');
let seed = +process.argv[2] || 20270102; const COURSES = +process.argv[3] || 36;
const random = () => { seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
const int = (a, b) => a + Math.floor(random() * (b - a + 1)), one = list => list[int(0, list.length - 1)], maybe = p => random() < p;
const memory = () => { const d = new Map(); return { get length() { return d.size; }, key: i => [...d.keys()][i], getItem: k => d.get(k) ?? null, setItem: (k, v) => d.set(k, v), removeItem: k => d.delete(k) }; };
const now = '2027-01-02T10:00:00.000Z', T = Date.parse(now), GPS = [56.95, 24.1];
const points = Array.from({ length: 7 }, (_, i) => ({ id: 'p' + i, name: 'N' + i, role: 'control', symbol: 'circle', legend: 'Vieta ' + i, code: '', notes: '', pos: { space: 'wgs84', lat: GPS[0] + i * .002, lng: GPS[1] } }));
const places = Object.fromEntries(points.map(p => [p.id, p.pos]));

// Testa paša vērtējums no pieturu saraksta un atzīmju secības: [pieturas numurs, sekundes].
function expected(course, visits, finishSec, retired) {
    const r = course.rules, last = course.stops.length - 1, at = new Map(visits), controls = course.stops.map((s, i) => [s, i]).filter(([s]) => s.role === 'control');
    const pause = until => visits.reduce((sum, [i, sec], k) => { const end = Math.min(until, k + 1 < visits.length ? visits[k + 1][1] : finishSec), allowed = (course.stops[i].neutralMin || 0) * 60; return sum + (end > sec ? Math.min(allowed, end - sec) : 0); }, 0);
    const net = finishSec - pause(finishSec), got = controls.filter(([, i]) => at.has(i)), missed = controls.length - got.length;
    let far = -1, swaps = 0; for (const [i] of visits) { if (r.mode === 'order' && i < far && i !== last) swaps++; far = Math.max(far, i); }
    const tardy = visits.filter(([i, sec], k) => course.stops[i].byMin && sec - visits.slice(0, k).reduce((sum, [j, from], n) => sum + Math.min((course.stops[j].neutralMin || 0) * 60, visits[n + 1][1] - from), 0) > course.stops[i].byMin * 60).length;
    const over = Math.max(0, Math.ceil((net - (r.limitMin || r.durationMin) * 60) / 60)), late = Math.ceil(Math.max(0, over - r.graceMin) / r.penaltyEach) * r.penalty;
    const raw = got.reduce((n, [s]) => n + s.points, 0), dq = r.dqMin > 0 && over > r.dqMin || r.dqMissing > 0 && missed >= r.dqMissing;
    const need = controls.some(([s, i]) => !at.has(i) && (r.mode !== 'score' || s.must));
    return { raw, missed, swaps, tardy, overMin: over, elapsedSec: net, total: dq ? 0 : Math.max(0, raw - late - missed * r.missPenalty - swaps * r.orderPenalty - tardy * r.latePenalty), status: dq ? 'dq' : retired ? 'retired' : !at.has(last) ? 'unfinished' : need ? 'incomplete' : over ? 'late' : 'ok' };
}
(async () => {
    const seen = {}, count = k => { seen[k] = (seen[k] || 0) + 1; };
    for (let n = 0; n < COURSES; n++) {
        const loop = maybe(.4), ids = Array.from({ length: int(2, 6) }, (_, i) => 'p' + (i + 1)).sort(() => random() - .5); if (ids.length > 3 && maybe(.3)) ids.push(ids[0]);
        const published = { id: 'pub', projectId: 'map', snapshot: { source: { kind: 'online', layerId: 'osm', georef: 'georeferenced' }, groups: [], points, routes: [{ id: 'r', name: 'R', pointIds: ['p0', ...ids, loop ? 'p0' : 'p6'].filter((id, i, all) => id !== all[i - 1]) }] } };
        if (!loop && ids.includes('p6')) published.snapshot.routes[0].pointIds = ['p0', ...ids.filter(x => x !== 'p6'), 'p6'];
        const mode = one(['order', 'free', 'score']);
        const course = m.newCourse({ name: 'Nejauša ' + n, published, routeId: 'r', now, rules: { mode, check: one(['qr', 'gps', 'any']), wrongOrder: one(['block', 'penalty']), earlyFinish: maybe(.7), startBy: 'button', finishBy: 'button', durationMin: int(5, 60), limitMin: maybe(.3) ? int(5, 60) : 0,
            graceMin: one([0, 0, 3]), penalty: int(0, 4), penaltyEach: one([1, 1, 5]), missPenalty: one([0, 2]), orderPenalty: one([0, 3]), latePenalty: one([0, 1, 4]), dqMin: one([0, 0, 20]), dqMissing: one([0, 0, 2]), radiusM: int(10, 60), accuracyM: int(5, 40) } });
        if (course.rules.limitMin && course.rules.limitMin < course.rules.durationMin) course.rules.durationMin = course.rules.limitMin;
        for (const s of course.stops.slice(0, -1)) { if (s.role === 'control') { s.points = int(0, 30); s.must = mode === 'score' && maybe(.3); } if (maybe(.25)) s.neutralMin = int(1, 10); if (s.role === 'control' && maybe(.25)) s.byMin = int(5, 40); }
        const storage = memory(), store = stores.create(storage, () => now), saved = store.add(m.validateCourse(m.withSecrets(course))), { task } = await store.newIssue(saved.id, { snapshot: published.snapshot, places });
        const where = [...new Set(saved.stops.map(s => s.pointId))], { rules } = saved;
        for (let k = 0; k < 14; k++) {
            const run = m.newRun(task, { name: 'Dalībnieks ' + k }, T), truth = []; let clock = 0, retired = false;
            const mark = (point, confirmed) => {
                const secret = saved.secrets[where[point]], free = maybe(.5) && task.p[point].g;
                // Mērījums netālu no punkta; der tikai tas, ko `near` ļauj.
                if (free && rules.check !== 'qr') {
                    const fix = { lat: free[0] + (random() - .5) * .0008, lng: free[1], accuracy: random() * 50 }, hit = m.near(task, run, fix);
                    if (hit.code !== 'ok' || hit.point !== point) return null;
                    return m.mark(task, run, point, { method: 'gps', now: T + clock * 1000, distance: hit.distance, accuracy: hit.accuracy, confirmed });
                }
                return m.mark(task, run, point, { ...(rules.codeOk && maybe(.5) ? { method: 'code', proof: secret.code } : { method: 'qr', proof: secret.token }), now: T + clock * 1000, confirmed });
            };
            for (let step = 0; step < 40 && run.status !== 'done'; step++) {
                if (run.status === 'ready') { assert.equal(m.mark(task, run, 0, { method: 'button', now: T }).code, 'start'); truth.push([0, 0]); continue; }
                clock += int(1, 400);
                const next = m.nextIndex(task, run), point = maybe(.6) && next > 0 ? task.s[next][1] : int(0, where.length - 1), before = run.visits.length, out = mark(point, maybe(.25));
                if (out?.ok) { truth.push([out.index, clock]); assert.equal(run.visits.length, before + 1); count(out.code); } else { assert.equal(run.visits.length, before, 'noraidīta atzīme neko nepievieno'); if (out) count(out.code); }
                if (out?.ok && rules.mode === 'order' && rules.wrongOrder === 'block' && out.code === 'visit') assert.equal(out.index, next, 'stingrā secībā tikai nākamais');
                if (run.status === 'running' && maybe(.02)) { m.stop(task, run, T + clock * 1000, true); retired = true; }
            }
            if (run.status !== 'done') { clock += 5; m.stop(task, run, T + clock * 1000, true); retired = true; }
            const result = JSON.parse(JSON.stringify(m.resultOf(task, run, T + clock * 1000 + 1000))), out = await store.accept(task.id, result), got = out.score, want = expected(saved, truth, run.finishSec, retired), info = JSON.stringify({ seed: process.argv[2], n, k, rules, truth, want });
            for (const key of Object.keys(want)) assert.deepEqual(got[key === 'tardy' ? 'tardy' : key], want[key], key + ' ' + info);
            assert.equal(got.suspicious, 0, 'godīgam dalībniekam nav aizdomu ' + info); assert.ok(got.total >= 0 && got.percent >= 0 && got.percent <= 100);
            assert.equal((await store.accept(task.id, result)).duplicate, true); count(got.status);

            // Sabojāts rezultāts: vai nu skaidra atteice, vai vērtējums bez NaN. Citu kļūdu nav.
            for (let x = 0; x < 6; x++) {
                const bad = m.copy(result), target = one([bad, ...bad.visits, ...bad.events, bad.visits, bad.events]), keys = Object.keys(target), key = one(keys.length ? keys : ['x']); target[key] = one([null, -1, NaN, 1e300, 'x', {}, [], undefined, '', 0.5, true, 7]);
                const again = JSON.parse(JSON.stringify(bad));
                try { m.validateResult(again); } catch (e) { assert.ok(e.code, 'atteicei ir iemesls: ' + e.stack); count('atteikts'); continue; }
                const s = m.score(saved, again); assert.ok([s.total, s.percent, s.elapsedSec, s.raw].every(Number.isFinite), info); count('bojāts, bet derīgs');
            }
        }
        assert.equal(store.results(task.id).results.length, 14);

        // Telefona pulkstenis distances laikā pārlec: rezultāts vienmēr ir saņemams, un vadītājs redz, ka pulkstenis griezts atpakaļ.
        for (let k = 0; k < 6; k++) {
            const run = m.newRun(task, { name: 'Pulkstenis' }, T); let at = T, back = false, max = 0;
            m.mark(task, run, 0, { method: 'button', now: at });
            for (let step = 0; step < 25 && run.status !== 'done'; step++) {
                at += int(1, 300) * 1000; if (maybe(.2)) at += one([-7200e3, -40 * 365 * 864e5, 30 * 365 * 864e5, 3600e3, -30e3]);
                if (maybe(.2)) m.log(run, at, 'unknown');
                const point = int(0, where.length - 1), secs = Math.round((at - run.started) / 1000), ok = m.mark(task, run, point, { method: 'qr', proof: saved.secrets[where[point]].token, now: at, confirmed: maybe(.3) }).ok; if (ok) { if (secs < max - 1) back = true; max = Math.max(max, Math.min(1e7, secs)); }
            }
            if (run.status !== 'done') { if ((at - run.started) / 1000 < max) back = true; m.stop(task, run, at, true); }
            const result = m.validateResult(JSON.parse(JSON.stringify(m.resultOf(task, run, Math.max(1, at))))), s = m.score(saved, result);
            assert.ok(result.visits.every((v, i) => !i || v.elapsedSec >= result.visits[i - 1].elapsedSec), 'laiks neiet atpakaļ');
            if (back && Math.round((at - run.started) / 1000) < max) assert.ok(s.time.back && s.suspicious > 0, 'vadītājs redz pulksteņa maiņu'); if (s.time.back) count('pulkstenis atpakaļ');
            assert.ok(Number.isFinite(s.total));
        }
    }

    // GPS: nederīgi mērījumi neko nepiedāvā, arī ļoti brīvos noteikumos.
    const published = { id: 'pub', projectId: 'map', snapshot: { source: { kind: 'online', layerId: 'osm', georef: 'georeferenced' }, groups: [], points, routes: [{ id: 'r', name: 'R', pointIds: ['p0', 'p1', 'p2'] }] } };
    const store = stores.create(memory(), () => now), auto = store.add(m.newCourse({ name: 'GPS', published, routeId: 'r', now, rules: { check: 'gps', autoGps: true, radiusM: 30, accuracyM: 15, startBy: 'button' } })), { task } = await store.newIssue(auto.id, { snapshot: published.snapshot, places });
    const fresh = () => { const run = m.newRun(task, { name: 'G' }, T); m.mark(task, run, 0, { method: 'button', now: T }); return run; }, one1 = { lat: GPS[0] + .002, lng: GPS[1] };
    for (const accuracy of [-1, NaN, Infinity, undefined, null, 15.01, 400]) assert.equal(m.near(task, fresh(), { ...one1, accuracy }).code, 'weak', 'precizitāte ' + accuracy);
    for (const fix of [{ lat: NaN, lng: 24.1 }, { lat: undefined, lng: 24.1 }, { lat: 56.95, lng: Infinity }]) assert.equal(m.near(task, fresh(), { ...fix, accuracy: 5 }).code, 'weak');
    const walk = fixes => { const run = fresh(); let dwell = null, hits = 0; for (const [sec, off, accuracy] of fixes) { const out = m.arrive(task, run, { lat: one1.lat + off / 111195, lng: one1.lng, accuracy }, dwell, T + sec * 1000); dwell = out.dwell; if (out.hit) { hits++; m.mark(task, run, out.hit.point, { method: 'gps', now: T + sec * 1000, distance: out.hit.distance, accuracy: out.hit.accuracy, auto: true }); } } return hits; };
    assert.equal(walk([[0, 3, 5], [3, 8, 9], [6, 2, 5]]), 1, 'trīs mērījumi 6 sekundēs');
    assert.equal(walk([[0, 3, 5], [3, 200, 5], [6, 2, 5], [9, 4, 5]]), 0, 'lēciens prom sāk no jauna');
    assert.equal(walk([[0, 3, 5], [3, 5, 60], [6, 2, 5], [9, 4, 5]]), 0, 'vājš mērījums sāk no jauna');
    assert.equal(walk([[0, 3, 5], [600, 3, 5], [600.2, 3, 5]]), 0, 'pēc izslēgta ekrāna vecais mērījums neskaitās');
    assert.equal(walk([[0, 3, 5], [-3600, 3, 5], [-3597, 3, 5], [-3594, 3, 5]]), 1, 'arī ar pulksteni atpakaļ atzīme pievienojas');
    assert.equal(walk(Array.from({ length: 12 }, (_, i) => [i * 2, i % 2 ? 29 : 45, 5])), 0, 'uz robežas lēkājošs signāls neatzīmē');
    assert.equal(walk([[0, 29.8, 14.9], [4, 29.9, 15], [8, 29.7, 14.6]]), 1, 'tieši pie robežas'); // un vadītājs to ieskaita:
    { const run = fresh(); m.mark(task, run, 1, { method: 'gps', now: T + 9e3, distance: 29.9, accuracy: 14.9, auto: true }); m.stop(task, run, T + 20e3, true); assert.equal(m.score(auto, m.validateResult(m.resultOf(task, run, T + 21e3))).rows[1].state, 'ok'); }

    // Pilns notikumu saraksts: izstāšanās joprojām redzama; darbība pēc pagriezta pulksteņa nesabojā rezultātu.
    { const run = fresh(); for (let i = 0; i < 300; i++) m.log(run, T + i * 1000, 'unknown'); m.stop(task, run, T + 400e3, true); const s = m.score(auto, m.validateResult(m.resultOf(task, run, T + 401e3))); assert.equal(s.status, 'retired'); }
    { const run = fresh(), action = { index: 0, stopId: 's0', id: 'a', revision: 1 }; m.beginAction(run, action, T + 60e3); m.closeAction(run, action, { status: 'answered', answer: '5' }, T - 60e3); m.stop(task, run, T + 90e3, true); m.validateResult(m.resultOf(task, run, T + 91e3)); }
    for (const k of ['start', 'visit', 'finish', 'order', 'duplicate', 'early', 'required', 'ok', 'late', 'incomplete', 'retired', 'dq', 'atteikts', 'pulkstenis atpakaļ']) if (k !== 'start') assert.ok(seen[k], 'nejaušajos gājienos bija arī: ' + k);
    console.log('go-fuzz: ok · ' + Object.entries(seen).map(([k, n]) => k + ' ' + n).join(', '));
})().catch(e => { console.error(e); process.exit(1); });
