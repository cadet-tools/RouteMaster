'use strict';
// The merge rules of Drive synchronisation without a browser: node tests/sync-merge.cjs
const assert = require('node:assert/strict');
const { merge } = require('../apps/master/merge.js');
const P = 'route-suite:v1:', CARDS = 'routemaster:routecards:v1:v4:workspace', CHECK = 'routemaster:routecheck:v1:v4:workspace';
const copy = x => JSON.parse(JSON.stringify(x));
const raw = o => Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)]).sort(([a], [b]) => a < b ? -1 : 1);
const read = out => Object.fromEntries(out.entries.map(([k, v]) => [k, JSON.parse(v)]));
const leg = { from: '1', to: '2', angle: '10', distance: '100' };
const R = P + 'results:act:grp:task1', S = P + 'starts:act:grp:task1', A = P + 'assignment:act:grp:task1', M = P + 'managed-review:act:grp:task1', I = P + 'incidents:act:grp:task1';
const context = { activity: 'act', group: 'grp' };
const card = (id, more) => ({ id, title: 'Kartīte ' + id, refs: [leg], cfg: { tol: 1 }, subs: [], incidents: [], permissions: [], mt: 1, ...more });
const base = {
    [P + 'master']: { groups: [{ id: 'grp', name: 'Pirmā' }], people: [], activities: [{ id: 'act', name: 'Aktivitāte', groups: ['grp'], finalApproval: true }], final: {} },
    [CARDS]: { v: 4, activeId: 'task1', base: '', pending: [], insDefault: [], profile: {}, tasks: { task1: card('task1', { routeContext: context }), own: card('own') } },
    [CHECK]: { v: 4, activeId: 'task1', base: '', pending: [], insDefault: [], profile: {}, tasks: { task1: card('task1', { routeContext: context, routeReviewRevision: 1, subs: [{ id: 'w1', name: 'Anna' }] }) } },
    [A]: { task: 'task1', title: 'Kartīte task1', publication: 'p', reviewRevision: 1 }, [M]: card('task1', { routeContext: context, routeReviewRevision: 1 }),
    [R]: { task: 'task1', reviewRevision: 1, results: [{ id: 'w1', name: 'Anna', percent: 50, received: 1 }] }, [I]: { count: 0 },
    [P + 'inbox']: { boxes: [{ id: 'a', key: 'k', expires: 1 }] }
};
// Runs both ways: whichever device merges, nothing may depend on it (only the order in lists may).
const sorted = x => Array.isArray(x) ? x.map(sorted).sort((a, b) => JSON.stringify(a) < JSON.stringify(b) ? -1 : 1) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== 'activeId').sort().map(([k, v]) => [k, sorted(v)])) : x;
function both(change1, change2, side) {
    const [a, b] = [copy(base), copy(base)]; change1(a); change2(b);
    const one = merge(raw(base), raw(a), raw(b), side), two = merge(raw(base), raw(b), raw(a), side && { mine: 'theirs', theirs: 'mine' }[side]);
    assert.deepEqual(one.conflicts.map(c => c.kind + c.id).sort(), two.conflicts.map(c => c.kind + c.id).sort());
    if (!one.conflicts.length || side) assert.deepEqual(sorted(read(one)), sorted(read(two)), 'the same result on both devices');
    return { ...one, data: read(one) };
}
const names = x => x.data[P + 'master'].groups.map(g => g.name).sort();
const work = (id, more) => ({ id, name: 'Darbs ' + id, percent: 70, ...more });
const receive = id => o => { o[R].results.push(work(id)); o[CHECK].tasks.task1.subs.push(work(id)); (o[S] ||= []).push({ id: 's' + id, at: 5 }); };
const drop = o => { for (const k of [R, A, M, I]) delete o[k]; delete o[CHECK].tasks.task1; const c = o[CARDS].tasks.task1; delete c.routeContext; c.routeDetached = true; o[P + 'master'].activities = []; };
let n = 0; const ok = text => { n++; console.log(text + ': ok'); };

let x = both(o => o[P + 'master'].groups.push({ id: 'g12', name: '12' }), o => o[P + 'master'].groups.push({ id: 'g32', name: '32' }));
assert.deepEqual([names(x), x.conflicts], [['12', '32', 'Pirmā'], []]); ok('Groups 12 and 32 made at the same time');

x = both(o => { o[P + 'master'].groups.push({ id: 'g1', name: 'Jauna' }); o[P + 'master'].activities[0].groups.push('g1'); }, o => { o[P + 'master'].groups.push({ id: 'g2', name: 'jauna ' }); o[P + 'master'].people.push({ id: 'p', name: 'Anna', group: 'g2' }); });
assert.equal(x.data[P + 'master'].groups.length, 2); assert.equal(x.data[P + 'master'].people[0].group, x.data[P + 'master'].groups.at(-1).id); assert.ok(x.data[P + 'master'].activities[0].groups.includes(x.data[P + 'master'].people[0].group)); ok('The same new group on both devices is one group');

x = both(o => { o[P + 'master'].activities[0].groups.push('g1'); o[P + 'master'].activities[0].name = 'Cits nosaukums'; }, o => { o[P + 'master'].activities[0].groups.push('g2'); o[P + 'master'].activities[0].finalApproval = false; });
assert.deepEqual([x.data[P + 'master'].activities[0].groups.sort(), x.data[P + 'master'].activities[0].name, x.data[P + 'master'].activities[0].finalApproval, x.conflicts], [['g1', 'g2', 'grp'], 'Cits nosaukums', false, []]); ok('Different fields and groups of one activity');

x = both(o => { o[CARDS].tasks.task1.refs = [leg, leg]; o[CARDS].tasks.task1.mt = 9; o[CARDS].tasks.jauna = card('jauna'); }, o => { receive('w2')(o); receive('w3')(o); });
assert.deepEqual(x.conflicts, []); assert.equal(x.data[CARDS].tasks.task1.refs.length, 2); assert.ok(x.data[CARDS].tasks.jauna); assert.deepEqual(x.data[R].results.map(r => r.id), ['w1', 'w2', 'w3']); assert.equal(x.data[CHECK].tasks.task1.subs.length, 3); ok('The computer edits a card while the phone receives works');

x = both(o => { o[CARDS].tasks.task1.cfg.tol = 2; o[M].cfg.tol = 2; o[M].routeReviewRevision = o[A].reviewRevision = o[R].reviewRevision = o[CHECK].tasks.task1.routeReviewRevision = 2; o[CHECK].tasks.task1.cfg.tol = 2; o[R].results[0].percent = 60; }, receive('w2'));
assert.deepEqual([x.conflicts, x.data[R].results.map(r => r.percent), x.data[R].reviewRevision, x.data[A].reviewRevision, x.data[CHECK].tasks.task1.cfg.tol], [[], [60, 70], 1, 2, 2]); ok('New grading and a new work: both kept, marked for recalculation');

x = both(receive('w2'), o => { receive('w2')(o); o[R].results[1].received = 7; });
assert.deepEqual([x.conflicts, x.data[R].results.length, x.data[R].results[1].received, x.data[S].length], [[], 2, 7, 1]); ok('The same work received by both devices is not doubled');

x = both(o => { o[P + 'master'].groups[0].name = 'Dators'; }, o => { o[P + 'master'].groups[0].name = 'Telefons'; o[P + 'master'].groups.push({ id: 'g32', name: '32' }); });
assert.deepEqual(x.conflicts, [{ kind: 'group', id: 'grp', name: 'Dators» / «Telefons', deleted: false }]);
assert.deepEqual(names(both(o => { o[P + 'master'].groups[0].name = 'Dators'; }, o => { o[P + 'master'].groups[0].name = 'Telefons'; o[P + 'master'].groups.push({ id: 'g32', name: '32' }); }, 'mine')), ['32', 'Dators']); ok('One group renamed on both devices: asked, the rest is kept');

x = both(o => { o[R].results = []; o[CHECK].tasks.task1.subs = []; }, receive('w2'));
assert.deepEqual([x.conflicts, x.data[R].results.map(r => r.id), x.data[CHECK].tasks.task1.subs.map(r => r.id)], [[], ['w2'], ['w2']]); ok('A deleted work does not come back with a new one');

x = both(drop, o => o[P + 'master'].groups.push({ id: 'g32', name: '32' }));
assert.deepEqual([x.conflicts, x.data[P + 'master'].activities, x.data[R], names(x)], [[], [], undefined, ['32', 'Pirmā']]); ok('A deleted activity does not come back');

x = both(drop, receive('w2'));
assert.ok(x.conflicts.length && x.conflicts.every(c => c.deleted));
x = both(drop, receive('w2'), 'mine'); assert.deepEqual([x.data[P + 'master'].activities, x.data[R], x.data[CHECK].tasks.task1], [[], undefined, undefined]);
x = both(drop, receive('w2'), 'theirs');
assert.equal(x.data[P + 'master'].activities.length, 1); assert.equal(x.data[R].results.length, 2); assert.ok(x.data[A] && x.data[M] && x.data[CHECK].tasks.task1); ok('An activity deleted while a work arrives: asked, whole either way');

x = both(o => { o[P + 'master'].final.k = { percent: 50, time: 1 }; o[P + 'appearance'] = 'x'; }, o => { o[P + 'master'].final.k = { percent: 50, time: 3 }; o[P + 'appearance'] = 'y'; });
assert.deepEqual([x.conflicts, x.data[P + 'master'].final.k.time], [[], 3]); ok('The same approval and a device setting are no conflict');

x = both(o => { o[P + 'inbox'].boxes.push(...'bcd'.split('').map((id, i) => ({ id, key: 'k', expires: i + 2 }))); }, o => { o[P + 'inbox'].boxes.push(...'efg'.split('').map((id, i) => ({ id, key: 'k', expires: i + 5 }))); });
assert.deepEqual(x.data[P + 'inbox'].boxes.map(b => b.id).sort(), ['b', 'c', 'd', 'e', 'f', 'g']); ok('Inboxes of both devices, at most six');

// Own readers and print profiles (RouteMap Studio). Older versions gave the first profile on every device the number p1.
{
    const SET = P + 'map-setups', setup = (...presets) => ({ v: 1, readers: [{ id: 'r25000-1000-20' }], presets }), p = (id, name) => ({ id, name, parts: { scale: 25000 } });
    x = both(o => { o[SET] = setup(p('p1', 'Mežs'), p('p2', 'Vienāds')); }, o => { o[SET] = setup(p('p1', 'Pilsēta'), p('p2', 'Vienāds')); });
    assert.deepEqual([x.conflicts, x.data[SET].presets.map(v => v.name).sort(), new Set(x.data[SET].presets.map(v => v.id)).size, x.data[SET].readers.length], [[], ['Mežs', 'Pilsēta', 'Vienāds'], 3, 1]);
    const start = { ...copy(base), [SET]: setup(p('p1', 'Mežs'), p('p2', 'Lieks')) }, one = copy(start), two = copy(start); one[SET].presets.pop(); two[SET].presets.push(p('p-9', 'Jauns'));
    assert.deepEqual(read(merge(raw(start), raw(one), raw(two)))[SET].presets.map(v => v.name), ['Mežs', 'Jauns']);
    two[SET].presets[0].name = 'Mežs A'; one[SET].presets[0].name = 'Mežs B'; const asked = merge(raw(start), raw(one), raw(two)); assert.deepEqual(asked.conflicts.map(c => [c.kind, c.name]), [['setting', 'Mežs B» / «Mežs A']]);
} ok('Own readers and print profiles');

const blank = id => ({ id, title: 'Jauna maršruta kartīte', refs: [{ from: '', to: '' }], subs: [] });
x = both(o => { o[CARDS].tasks.b1 = blank('b1'); }, o => { o[CARDS].tasks.b2 = blank('b2'); o[CARDS].tasks.b2.title = 'Sava'; }); assert.equal(Object.keys(x.data[CARDS].tasks).length, 4);
{ const a = copy(base), b = copy(base); a[CARDS].tasks.b1 = blank('b1'); b[CARDS].tasks.b2 = blank('b2'); assert.equal(Object.keys(read(merge(raw(base), raw(a), raw(b)))[CARDS].tasks).length, 3); } ok('One empty card, a named one is kept');

// Random independent changes: nothing is lost, nothing deleted returns, nothing is doubled.
let seed = 7; const rnd = k => (seed = seed * 16807 % 2147483647) % k;
for (let round = 0; round < 400; round++) {
    const start = copy(base); for (let i = 0; i < 6; i++) { start[P + 'master'].groups.push({ id: 'old' + i, name: 'V' + i }); start[R].results.push(work('old' + i)); start[CARDS].tasks['old' + i] = card('old' + i); }
    const a = copy(start), b = copy(start), added = [], removed = new Set();
    [a, b].forEach((o, d) => { for (let i = 0; i < 4; i++) {
        const id = 'n' + d + i, old = 'old' + (d * 3 + rnd(3)), kind = rnd(3);
        if (rnd(2)) { added.push([kind, id]); [() => o[P + 'master'].groups.push({ id, name: id }), () => o[R].results.push(work(id)), () => { o[CARDS].tasks[id] = card(id); }][kind](); }
        else { removed.add(kind + old); [() => { o[P + 'master'].groups = o[P + 'master'].groups.filter(g => g.id !== old); }, () => { o[R].results = o[R].results.filter(g => g.id !== old); }, () => { delete o[CARDS].tasks[old]; }][kind](); }
    } });
    const out = merge(raw(start), raw(a), raw(b)), d = read(out), has = [d[P + 'master'].groups.map(g => g.id), d[R].results.map(g => g.id), Object.keys(d[CARDS].tasks)];
    assert.deepEqual(out.conflicts, []);
    for (const [kind, id] of added) assert.equal(has[kind].filter(v => v === id).length, 1);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) assert.equal(has[k].includes('old' + i), !removed.has(k + 'old' + i));
}
ok('400 random rounds'); console.log('Passed: ' + n + ' merge checks.');
