'use strict';
// RouteLab: noteikumi bez pārlūka, tad dalībnieka, vadītāja un RouteMaster lapas ar īsto dzinēju (ROUTE_MAP_ENGINE=<engine.js>).
// Vienu daļu atkārto ar ROUTE_LAB_ONLY=cycle,strict.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const X = require('../apps/learning-content/practical.js'), L = require('../apps/lab/model.js'), A = require('../apps/lab/access.js'), S = require('../apps/learning-content/symbols.js');
const { withSite, installable } = require('./route-tools.cjs');
const NOW = 1767000000000, at = n => ({ at: NOW + n });
const wrong = (exercise, k = X.key(exercise), count = k.input === 'choice' && X.options(exercise).length) => { return k.input === 'choice' ? (k.right + 1) % count : k.input === 'coordinates' ? { e: k.right.e + 9000, n: k.right.n } : k.input === 'place' ? { x: k.right.x + 9000, y: k.right.y } : k.right + (k.circular ? 90 : 9000); };

function generators() {
    assert.equal(L.GENERATORS.length, 19); assert.equal(new Set(L.GENERATORS).size, 19);
    for (const id of L.GENERATORS) for (const level of [1, 2, 3]) for (let seed = 1; seed <= 40; seed++) {
        const params = { level, scales: [10000, 25000, 50000] }, one = X.create(id, seed, { params });
        assert.deepEqual(one, X.create(id, seed, { params }), id + ': tā pati sēkla, versija un parametri dod to pašu uzdevumu');
        assert.equal(X.check(one, X.answer(one)).state, 'right', id); assert.equal(X.check(one, wrong(one)).state, 'wrong', id);
        for (const en of [false, true]) assert.doesNotMatch([X.prompt(one, en), X.hint(one, en), ...X.explain(one, en)].join(' '), /undefined|NaN|\bnull\b/, id);
        assert.ok(!('right' in one) && !('answer' in one));
    }
    // Uzdevums ar vecāku ģeneratora versiju netiek klusi pārrēķināts.
    assert.throws(() => X.check({ ...X.create('scale-length', 1), generatorVersion: 99 }, 1), { code: 'version' });
    // Apzīmējumi: tikai izvēlētās grupas, viena pareiza atbilde, neatšķiramas zīmes kopā nav, sistēma un versija ir uzdevumā.
    for (const id of L.GENERATORS.filter(id => id.startsWith('symbol'))) for (let seed = 1; seed <= 300; seed++) {
        const { given: g } = X.create(id, seed, { params: { level: 1 + seed % 3, categories: ['water', 'transport'] } }), sign = x => S.get(x, { system: g.system, version: g.systemVersion });
        assert.ok(['water', 'transport'].includes(sign(g.symbol).category)); assert.equal(g.systemVersion, '3'); assert.equal(new Set(g.choices).size, g.choices.length); assert.ok(g.choices.length >= 3);
        if (id === 'symbol-pick') for (const a of g.choices) for (const b of g.choices) assert.ok(a === b || !sign(a).alike.includes(b), a + ' ' + b);
    }
    // Izdotie uzdevumi paliek derīgi: vērtējot tos rada no jauna no sēklas, tāpēc izdota izdevuma ID, secību, grupu, krāsu un `alike` nemaina.
    assert.equal(L.digest(S.list({ system: 'lgia-topo50', version: '3' }).map(x => [x.id, x.category, x.colour, x.alike])), 'e2jofn1khvh40');
    // Leņķa kļūda ir pa īsāko loku, arī pāri nullei.
    const north = { input: 'number', circular: true, tolerance: 2, right: 359 }; assert.deepEqual(X.judge(north, 1), { state: 'right', off: 2 }); assert.equal(X.judge(north, 2).off, 3); assert.equal(X.judge(north, 361).off, 2);
    for (const empty of [null, undefined, NaN, '']) assert.equal(X.judge({ ...north, circular: false }, empty === '' ? NaN : empty).state, 'empty');
}
function rules() {
    // Apzīmējumu izvēle: izdevums ir noteikumos; nezināmu sistēmu izdotā darbā neaizstāj klusi.
    assert.deepEqual(L.config().symbols, { system: 'lgia-topo50', version: '3', categories: null }); assert.deepEqual(L.config({ symbols: { system: 'nav', categories: ['relief'] } }).symbols, { system: 'lgia-topo50', version: '3', categories: ['relief'] });
    { const { task } = L.issue({ rules: { topics: ['topo-symbols'], symbols: { system: 'lgia-topo50', version: '3', categories: ['relief'] } }, at: NOW, ek: 'k' }); assert.ok(L.start({ mode: 'assigned', person: 'p', at: NOW, task }).items.every(x => S.get(x.exercise.given.symbol).category === 'relief')); assert.throws(() => L.readTask({ ...task, rules: { ...task.rules, symbols: { system: 'cita', version: '1' } } }), { code: 'newer' }); }
    assert.deepEqual(L.config(), L.config(L.config())); assert.deepEqual(L.config({ topics: ['nav'], count: 999, evil: 1 }).topics, ['scale']); assert.equal(L.config({ count: 999 }).count, 50); assert.ok(!('evil' in L.config({ evil: 1 })));
    // Stingrs darbs nekad neatver atbildes, arī ja iestatījumos prasa.
    const strict = L.config({ control: 'strict', hints: true, showErrors: true, solution: 'each', tries: 5 }); assert.deepEqual([strict.hints, strict.showErrors, strict.solution, strict.tries], [false, false, 'never', 1]);
    assert.ok(!L.generatorsOf(L.config({ control: 'strict', topics: ['azimuth', 'scale'] })).some(id => L.REVEALING.includes(id)));
    // Aizliegts instruments izņem uzdevumus, ko bez tā nevar izpildīt.
    assert.ok(!L.generatorsOf(L.config({ topics: ['scale'], tools: ['compass'] })).includes('map-distance'));
    // Pielaides: noklusējums, leņķi kopā, karte mm pēc mēroga, atsevišķs uzdevumu veids ir stiprāks.
    const tol = (tolerance, generator, scales = [25000]) => { const s = L.start({ mode: 'train', rules: { topics: [L.topicOf(generator)], generators: [generator], count: 1, scales, tolerance }, person: 'p', at: NOW, seeds: [5] }); return s.items[0].spec.tolerance; };
    assert.equal(tol({}, 'map-bearing'), 2); assert.equal(tol({ angle: 5 }, 'map-bearing'), 5); assert.equal(tol({ angle: 5, own: { 'map-bearing': 1 } }, 'map-bearing'), 1);
    assert.equal(tol({ mapMm: 2 }, 'map-distance', [10000]), 20); assert.equal(tol({ mapMm: 2 }, 'map-distance', [50000]), 100); assert.equal(tol({ own: { 'map-distance': 3 } }, 'map-distance', [50000]), 150);
    assert.equal(tol({ own: { 'scale-length': 7 } }, 'scale-length'), 7); assert.equal(tol({ angle: 9, mapMm: 9 }, 'north-convert'), .05); assert.ok(!('own' in L.config({ tolerance: { own: { 'symbol-name': 3 } } }).tolerance));
}
function flow() {
    const s = L.start({ mode: 'train', rules: { ...L.MODES.train, topics: ['scale'], practical: false, count: 3 }, person: 'p', at: NOW, seeds: [1, 2, 3] }), right = i => X.answer(s.items[i].exercise);
    assert.equal(L.answer(s, 0, null, at(1)).state, 'empty'); assert.equal(s.items[0].tries.length, 0);
    assert.deepEqual([L.answer(s, 0, 1, at(1)).left, L.answer(s, 0, right(0), at(2)).final], [2, true]); assert.equal(L.answer(s, 0, 1, at(3)).state, 'done');
    for (let i = 0; i < 3; i++) L.answer(s, 1, 1, at(4 + i)); assert.equal(s.items[1].state, 'wrong');
    L.hint(s, 2); L.answer(s, 2, right(2), at(9)); L.finish(s, NOW + 10); const sum = L.summary(s); assert.deepEqual([sum.right, sum.first, sum.wrong, sum.tries], [2, 0, 1, 6]);
    const p = L.progress([JSON.parse(JSON.stringify(s))], 'p').scale; assert.deepEqual([p.items, p.right, p.first, p.last.right, p.best.right, p.state], [3, 2, 0, 2, 2, 'learning']); assert.equal(L.progress([s], 'other').scale.state, 'new');
    // «Apgūts» tikai pēc desmit īstām atbildēm.
    const ten = n => { const q = L.start({ mode: 'test', rules: { ...L.MODES.test, topics: ['scale'], practical: false, count: 10 }, person: 'p', at: NOW }); q.items.forEach((x, i) => L.answer(q, i, i < n ? X.answer(x.exercise) : 1, at(i))); return L.progress([L.finish(q, NOW + 99)], 'p').scale.state; };
    assert.deepEqual([ten(8), ten(7), ten(5)], ['learned', 'learning', 'repeat']);
    // Pašpārbaudē līdz beigām neko neatklāj; obligāts instruments; laiks.
    const t = L.start({ mode: 'test', rules: { ...L.MODES.test, topics: ['coordinates'], generators: ['map-coordinates'], count: 2, required: ['coordinateScale'], limitMin: 1 }, person: 'p', at: NOW });
    assert.deepEqual(L.answer(t, 0, X.answer(t.items[0].exercise), at(1)).missing, ['coordinateScale']); assert.equal(L.answer(t, 0, X.answer(t.items[0].exercise), { ...at(1), tools: ['coordinateScale'], reader: 10000 }).state, 'right');
    assert.equal(t.items[0].reader, 10000, 'izvēlēto mērogu saglabā, nevis izlabo'); assert.deepEqual(L.visible(t, t.items[0]), { verdict: false, solution: false }); assert.equal(L.answer(t, 1, 1, at(60001)).state, 'closed'); L.finish(t, NOW + 60000, true); assert.equal(L.visible(t, t.items[0]).solution, true);
}
// Studio komplekts (izdomāts paraugs): vadītāja ierīce izdod ar dzinēju, RouteMaster vērtē bez tā; mainītu saturu nevērtē kā kļūdu.
function studio() {
    // Katrai «ierīcei» sava moduļu kopija, kā atsevišķās lapās.
    const device = sets => { const dir = path.join(__dirname, '../apps'), drop = () => Object.keys(require.cache).filter(k => k.startsWith(dir + path.sep)).forEach(k => delete require.cache[k]), kept = Object.entries(require.cache).filter(([k]) => k.startsWith(dir + path.sep));
        drop(); const S = require('../apps/learning-content/symbols.js'); if (sets) S.connect([sets], { system: sets.id, version: sets.version }); const X = require('../apps/learning-content/practical.js'), L = require('../apps/lab/model.js'); drop(); for (const [k, v] of kept) require.cache[k] = v; return { S, X, L }; };
    const set = extra => ({ id: 'paraugs', version: '1', studio: true, title: ['P', 'P'], scales: [50000], kind: 'topographic', confirmed: false, note: ['', ''], source: { title: ['P', 'P'] }, categories: ['1', '2', '3'].map(id => ({ id, title: ['G' + id, 'G' + id] })),
        items: Array.from({ length: 24 + extra }, (_, i) => ({ id: 'z' + i, title: ['Zīme ' + i % 22, 'Sign ' + i % 22], kind: 'point', category: String(1 + i % 3), colour: ['red', 'black', 'yellow', 'blue'][i % 4], alike: [], svg: () => '<svg/>' })) });
    const lead = device(set(0)), same = device(set(0)), other = device(set(1)), master = device(null), rules = { ...lead.L.MODES.train, topics: ['topo-symbols'], count: 40 };
    const record = JSON.parse(JSON.stringify(lead.L.issue({ title: 'Darbs', rules, at: NOW, ek: 'k' }))); assert.equal(record.task.rules.symbols.system, 'paraugs'); assert.ok(record.task.rules.symbols.mark); assert.equal(record.signs.items.length, 24); assert.ok(!('signs' in record.task) && !JSON.stringify(record.signs).includes('svg'));
    for (const wrong of [other, master]) assert.throws(() => wrong.L.readTask(record.task), { code: 'newer' });
    const s = same.L.start({ mode: 'assigned', person: 'p', at: NOW, task: same.L.readTask(record.task) }); s.items.forEach((x, i) => same.L.answer(s, i, same.X.answer(x.exercise), at(i))); same.L.finish(s, NOW + 99); const sent = JSON.parse(JSON.stringify(same.L.result(s, 'Anna')));
    for (const { exercise } of s.items) if (exercise.generator === 'symbol-pick') { const names = exercise.given.choices.map(id => same.S.get(id, { system: 'paraugs', version: '1' }).title[0]); assert.equal(new Set(names).size, names.length, 'viens nosaukums variantos tikai reizi'); }
    assert.deepEqual([lead, master].map(d => d.L.grade(record, sent).right), [40, 40]); const lost = other.L.grade(record, sent); assert.deepEqual([lost.unknown, lost.wrong], [40, 0]);
    // Darbam bez apzīmējumiem un kontrolētam darbam komplekts dalībnieka un RouteMaster ierīcē nav vajadzīgs.
    const plain = lead.L.issue({ title: 'Darbs', rules: { ...lead.L.MODES.train, topics: ['scale'], practical: false, count: 3 }, at: NOW, ek: 'k' }); assert.ok(!('signs' in plain));
    const p = master.L.start({ mode: 'assigned', person: 'p', at: NOW, task: master.L.readTask(plain.task) }); p.items.forEach((x, i) => master.L.answer(p, i, master.X.answer(x.exercise), at(i))); master.L.finish(p, NOW + 9); assert.equal(device(null).L.grade(plain, master.L.result(p, 'Anna')).right, 3);
    assert.ok(!('mark' in L.config().symbols)); assert.ok(!('signs' in issued({ topics: ['topo-symbols'] })));
}
const issued = (rules, more = {}) => L.issue({ title: 'Darbs', rules, at: NOW, ek: 'k', activity: 'a', group: 'g', ...more });
function assigned() {
    const record = issued({ ...L.MODES.train, topics: ['scale', 'norths'], practical: false, count: 4, attempts: 1 }), task = L.readTask(JSON.parse(JSON.stringify(record.task)));
    assert.deepEqual(task, record.task); assert.throws(() => L.readTask({ ...task, rules: { ...task.rules, tries: 9 } }), { code: 'changed' }); assert.throws(() => L.readTask({ ...task, version: 2 }), { code: 'newer' }); assert.throws(() => L.readTask({ ...task, rules: { ...task.rules, tools: ['compass', 'jauns'] } }), { code: 'newer' });
    assert.equal(L.mayStart(task, 1, NOW), 'attempts'); assert.equal(L.mayStart({ ...task, until: NOW }, 0, NOW), 'late'); assert.equal(L.mayStart({ ...task, from: NOW + 1 }, 0, NOW), 'early');
    const s = L.start({ mode: 'assigned', person: 'p1', at: NOW, task }); s.items.forEach((x, i) => L.answer(s, i, i ? X.answer(x.exercise) : 1, at(i))); L.finish(s, NOW + 9);
    const sent = JSON.parse(JSON.stringify(L.result(s, 'Anna'))), g = L.grade(record, sent); assert.deepEqual([g.right, g.wrong, g.points, g.max, g.flags], [3, 1, 3, 4, []]); assert.deepEqual([sent.task, sent.revision, sent.activity, sent.group, sent.attempt], [task.id, 1, 'a', 'g', 1]);
    assert.ok(!JSON.stringify(sent).includes('"state"'), 'dalībnieka ierīces vērtējumu vadītājam nesūta');
    // Atvieglots uzdevums, mainīti noteikumi, par daudz mēģinājumu.
    const easy = JSON.parse(JSON.stringify(sent)); easy.answers[1].exercise.given.lengthMm = 1; easy.answers[1].exercise.given.value = 1; assert.deepEqual([L.grade(record, easy).flags, L.grade(record, easy).right], [['altered'], 2]);
    assert.deepEqual(L.grade(record, { ...sent, rulesId: 'x', attempt: 2 }).flags.slice(0, 2), ['rules', 'attempts']); assert.throws(() => L.grade(record, { ...sent, task: 'cits' }), { code: 'not-result' });
    // Atkārtots rezultāts nedubultojas; tas pats mēģinājums ar citu saturu gaida lēmumu.
    let box = L.receive([], sent, NOW); assert.equal(box.kind, 'new'); assert.equal(L.receive(box.list, JSON.parse(JSON.stringify(sent)), NOW + 5).list.length, 1); box = L.receive(box.list, easy, NOW); assert.deepEqual([box.kind, box.list.length], ['conflict', 2]);
    const reply = L.reply(record, sent, g); assert.ok(!/"right":\{|exercise|given/.test(JSON.stringify(reply))); assert.equal(L.reply({ task: { ...record.task, rules: { ...record.task.rules, summary: 'none' } } }, sent, g), null); assert.equal(L.compare(record, [{ result: sent }]).reduce((n, x) => n + x.count, 0), 4);
}
// Pāreja uz RouteWrite: saite nekad neved uz citu vietni, un treniņa rezultāts pārbaudē nenonāk.
function formal() {
    for (const bad of ['https://x.lv/#task=a', '//x.lv', '#task=', 'javascript:1', '#task=a b', '?c=a&view=x', '../#task=a', null]) assert.equal(L.formal(bad), '', String(bad)); for (const good of ['#task=aB-_1', '#c=ABC123', '?c=ABC123']) assert.equal(L.formal(good), good);
    const record = { ...issued({ topics: ['norths'], practical: false, count: 5 }), next: '#task=abc' }, task = L.readTask(JSON.parse(JSON.stringify(L.deliver(record)))); assert.equal(task.next, '#task=abc'); assert.ok(!('next' in L.readTask({ ...task, next: 'https://x.lv' })));
    const run = (id, right, attempt) => { const s = L.start({ mode: 'assigned', person: id, at: NOW, task, attempt }); s.items.forEach((x, i) => L.answer(s, i, X.answer(x.exercise) + (i < right ? 0 : 90), at(i))); L.finish(s, NOW + 9); const result = L.result(s, id); assert.ok(!JSON.stringify(result).includes('#task')); return { result }; };
    const entries = [run('anna', 2, 1), run('anna', 4, 2), run('janis', 3, 1)]; assert.deepEqual(L.readiness(record, entries).map(x => [x.name, x.pct, x.ready]), [['janis', 60, false], ['anna', 80, true]]); assert.equal(L.reply(record, entries[0].result, L.grade(record, entries[0].result)).next, '#task=abc');
}
// Servera saņemšanas laiks: ierīces pulkstenis var melot, servera nevar. Divās ierīcēs saņemts viens un tas pats darbs nav konflikts.
async function clock() {
    const record = L.issue({ rules: { topics: ['norths'], practical: false, count: 1 }, at: NOW, ek: 'k', until: NOW + 1000, ib: 'a'.repeat(20) }), task = L.readTask(JSON.parse(JSON.stringify(L.deliver(record)))), s = L.start({ mode: 'assigned', person: 'p', at: NOW, task }); assert.equal(s.task.ib, 'a'.repeat(20)); assert.ok(!('ib' in L.readTask({ ...task, ib: 'slikts' }))); L.finish(s, NOW + 500); const sent = L.result(s, 'A');
    assert.deepEqual([{}, { serverAt: NOW + 900 }, { serverAt: NOW + 9e5 }, { serverAt: NOW - 9e5 }].map(x => L.grade(record, sent, x).flags), [[], [], ['serverLate'], ['clock']]); assert.equal(L.receive([], sent, NOW, NOW + 7).entry.serverAt, NOW + 7);
    const { patch } = await import('../scripts/lab-build.mjs'), made = new Module('merge'); made._compile(patch.merge(readFileSync(path.join(__dirname, '../apps/master/merge.js'), 'utf8')), path.join(__dirname, 'merge-lab.cjs')); const K = 'route-suite:v1:lab-lead:results:t1', box = entry => [[K, JSON.stringify({ v: 1, task: 't1', entries: entry ? [{ digest: 'a', result: { person: { id: 'p' } }, ...entry }] : [] })]], out = made.exports.merge(box(), box({ receivedAt: 5, serverAt: 3 }), box({ receivedAt: 9 })); assert.deepEqual(out.conflicts, []); const [one, ...more] = JSON.parse(out.entries[0][1]).entries; assert.deepEqual([one.receivedAt, one.serverAt, more.length], [5, 3, 0]);
}
function secret() {
    const topics = L.TOPICS.map(topic => topic.id), record = issued({ control: 'strict', topics, count: 32, scales: [10000, 25000, 50000], level: 3, points: 7, tolerance: { angle: 4, mapMm: 3, own: { 'scale-length': 11 } } });
    const given = L.deliver(record, { sheets: record.exercises.map((exercise, n) => L.sheetOf(exercise, record.answers[n], { src: 'x' })) }), packet = JSON.stringify(given);
    // Dalībnieka datnē nav arī pielaižu, punktu, grūtības, tēmu izvēles un režģa: tie ir vadītāja vērtēšanas dati.
    assert.deepEqual([given.rules.tolerance, given.rules.points, given.rules.level, given.rules.topics], [{ angle: null, mapMm: null }, 1, 2, ['scale']]); assert.ok(given.sheets.every(x => !('tolerance' in x.spec)));
    for (const word of ['"given"', '"seed"', '"right"', '"exercise"', '"answers"', '"generator"', '"crops"', 'encPriv']) assert.ok(!packet.includes(word), word);
    const s = L.start({ mode: 'assigned', person: 'p', at: NOW, task: L.readTask(JSON.parse(packet)) });
    s.items.forEach((item, n) => { const got = L.answer(s, n, record.answers[n].right, at(n)); assert.deepEqual([got.state, got.off, item.state], ['sent', null, 'sent']); assert.deepEqual(L.visible(s, item), { verdict: false, solution: false }); });
    const g = L.grade(record, L.result(L.finish(s, NOW + 99), 'A')); assert.deepEqual([g.right, g.points, g.flags], [32, 224, []]);
    for (const [n, cut] of record.crops.entries()) if (cut) { const e = record.exercises[n].given; for (const p of e.from ? [e.from, e.to] : [e.point]) assert.ok(p.every((v, i) => v > cut.from[i] && v < cut.from[i] + cut.size[i]), 'punkts ir izgriezumā'); }
}
function access() {
    let { desk, grant } = A.issue(A.desk(null), { id: 'g1', topics: ['scale'], days: 5 }, NOW); const day = n => NOW + n * A.DAY;
    assert.equal(A.status(grant, day(30)), 'unopened'); let got = A.redeem(desk, grant.code.toLowerCase().replace('-', ' '), day(2)); desk = got.desk; assert.equal(got.grant.until, day(7));
    assert.equal(A.redeem(desk, grant.code, day(6)).grant.until, day(7), 'atkārtota ieeja termiņu nesāk no jauna'); assert.equal(A.status(got.grant, day(7)), 'expired'); assert.equal(A.may(got.grant, { topic: 'scale' }, day(3)), 'yes'); assert.equal(A.may(got.grant, { topic: 'azimuth' }, day(3)), 'topic');
    assert.deepEqual([A.may(got.grant, {}, day(8)), A.may(got.grant, { started: true }, day(8))], ['expired', 'yes']); desk = A.extend(desk, 'g1', 5, day(8)); assert.equal(A.status(desk.grants[0], day(12)), 'active');
    desk = A.revoke(desk, 'g1', day(9)); assert.equal(A.may(desk.grants[0], { started: true }, day(9)), 'revoked'); assert.equal(A.merge(desk.grants[0], got.grant).revokedAt, day(9), 'vecāka saite atsaukumu neatceļ'); assert.throws(() => A.redeem(desk, 'NAV', NOW), { code: 'unknown' });
}
// Integrācijas ielāps: sinhronizācija un kopijas pārbaude ar īstajiem RouteMaster failiem.
async function master() {
    const { patch } = await import('../scripts/lab-build.mjs'), code = file => readFileSync(path.join(__dirname, '../apps', file), 'utf8'), made = new Module('merge'); made._compile(patch.merge(code('master/merge.js')), path.join(__dirname, 'merge-lab.cjs'));
    const P = 'route-suite:v1:lab-lead:', raw = o => Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)]), entry = (digest, id) => ({ digest, receivedAt: 1, result: { kind: 'lab.result', person: { id }, answers: [] } });
    const base = { [P + 'task:t1']: { task: { id: 't1' } }, [P + 'results:t1']: { v: 1, task: 't1', entries: [entry('a', 'p1')] }, [P + 'profiles']: [{ id: 'r1', name: 'A', rules: {} }], [P + 'desk']: { v: 1, grants: [{ id: 'g1', code: 'A' }] } }, one = JSON.parse(JSON.stringify(base)), two = JSON.parse(JSON.stringify(base));
    one[P + 'results:t1'].entries.push(entry('b', 'p2')); two[P + 'results:t1'].entries.push(entry('c', 'p3')); one[P + 'profiles'].push({ id: 'r2', name: 'B', rules: {} }); two[P + 'desk'].grants.push({ id: 'g2', code: 'B' }); two[P + 'task:t2'] = { task: { id: 't2' } };
    const out = made.exports.merge(raw(base), raw(one), raw(two)), all = Object.fromEntries(out.entries.map(([k, v]) => [k, JSON.parse(v)])); assert.deepEqual(out.conflicts, []);
    assert.deepEqual([all[P + 'results:t1'].entries.map(x => x.digest).sort(), all[P + 'profiles'].length, all[P + 'desk'].grants.length, !!all[P + 'task:t2']], [['a', 'b', 'c'], 2, 2, true]);
    const R = require('../apps/lab-lead/records.js'); patch.backup(code('master/backup.js'), code('lab-lead/records.js')); patch.intake(code('master/intake.js')); patch.entry(code('master/entry.js'));
    const record = { ...issued({ topics: ['scale'] }, { id: 't1' }), keys: { encPriv: { d: 'x' } } }; R.validate('lab-lead:task:t1', record, 10); R.validate('lab-lead:results:t1', base[P + 'results:t1'], 10); R.validate('lab-lead:profiles', base[P + 'profiles'], 10); R.validate('lab-lead:desk', base[P + 'desk'], 10);
    assert.ok(R.test('lab-lead:task:t1') && !R.test('lab:session:s1') && !R.test('lab-lead:cits')); for (const bad of [['lab-lead:task:t2', record], ['lab-lead:results:t1', { task: 't1' }], ['lab-lead:desk', []]]) assert.throws(() => R.validate(...bad, 10));
}

// Mazs PNG no funkcijas: balts fons, kur `on` ir patiess, tur sarkanviolets.
const tilePng = (w, h, on) => { const zlib = require('node:zlib'), chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8); out.writeUInt32BE(data.length); body.copy(out, 4); out.writeUInt32BE(zlib.crc32(body), body.length + 4); return out; }, raw = Buffer.alloc((w * 3 + 1) * h, 255), head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8); for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) if (on(x, y)) raw[y * (w * 3 + 1) + 2 + x * 3] = 0; } return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]); };
const learnerDone = page => page.waitForSelector('#lab-result-text', { state: 'attached' }).then(async () => { await page.waitForFunction(() => document.getElementById('lab-result-text').value); return page.inputValue('#lab-result-text'); });
const noOverflow = page => page.evaluate(() => { const w = document.documentElement.clientWidth; return document.documentElement.scrollWidth <= w && [...document.querySelectorAll('#main button,#main input,#main select,#main a')].filter(x => x.offsetParent && !x.closest('.lab-dots,.learn-parts,.lab-nav,.rtool-rail,.rtool-options,.lead-table')).every(x => { const r = x.getBoundingClientRect(); return r.right <= w + 1 && r.left >= -1; }); });
// Latviskie teksti, kas palikuši redzami angļu saskarnē.
const latvian = page => page.evaluate(() => { const found = [], walk = document.createTreeWalker(document.querySelector('#main'), NodeFilter.SHOW_TEXT); while (walk.nextNode()) { const text = walk.currentNode.data.trim(); if (/[āčēģīķļņšūž]/i.test(text) && walk.currentNode.parentElement.checkVisibility()) found.push(text.slice(0, 80)); } return found; });
async function pages({ open, outside }) {
    // Visi 19 ģeneratori vadītā treniņā: kļūda, padoms, pareiza atbilde, pārlāde pa vidu.
    const training = async () => {
        const { page } = await open('routelab/'); assert.equal(await page.locator('[data-topic]').count(), 9);
        await page.evaluate(() => { const s = routeLab.start({ mode: 'train', rules: { topics: routeLab.TOPICS.map(x => x.id), count: 19, tries: 2 }, person: labStore.person().id, at: Date.now() }); labStore.saveSession(s); location.hash = 'run=' + s.id; });
        for (let n = 0; n < 19; n++) {
            await page.waitForSelector('[data-check]'); const { exercise, key, count } = await page.evaluate(n => { const { exercise } = labStore.sessions()[0].items[n]; return { exercise, key: routeExercises.key(exercise), count: routeExercises.options(exercise)?.length }; }, n), right = key.right, map = L.TOPICS.some(x => x.practical.includes(exercise.generator));
            if (map) await page.waitForSelector('.lab-map[data-ready]');
            const put = async v => { const { input } = key; if (input === 'choice') await page.locator('.learn-choices label').nth(v).click(); else if (input === 'coordinates') { await page.fill('#lab-e', String(v.e)); await page.fill('#lab-n', String(v.n)); } else if (input === 'place') await page.evaluate(v => document.querySelector('.lab-map').dispatchEvent(new CustomEvent('place', { detail: v })), v); else await page.fill('#lab-value', String(v).replace('.', ',')); await page.click('[data-check]'); };
            await put(wrong(exercise, key, count)); assert.match(await page.locator('.learn-result').innerText(), /Vēl nav pareizi/, exercise.generator);
            if (n === 4) { await page.reload(); await page.waitForSelector('[data-check]'); assert.equal(await page.evaluate(() => labStore.sessions()[0].items[4].tries.length), 1); }
            await put(right); await page.waitForSelector('.learn-solution'); assert.match(await page.locator('.learn-result').innerText(), /^Pareizi/, exercise.generator); await page.click('[data-next]');
        }
        await page.waitForSelector('[data-again]'); await page.goto(page.url().split('#')[0] + '#progress'); assert.match(await page.locator('[data-progress=scale]').innerText(), /2 \/ 2 pareizi/);
    };
    // Nepareizi izvēlēts noteicēja mērogs: zīmējums ir nepareizā izmērā, to nelabo, un kļūdā to pasaka.
    const reader = async () => {
        const { page } = await open('routelab/'); await page.evaluate(() => { const s = routeLab.start({ mode: 'train', rules: { topics: ['coordinates'], generators: ['map-coordinates'], scales: [50000], reader: 'choose', compass: 'manual', tools: ['compass', 'coordinateScale', 'jauns-instruments'], count: 1 }, person: labStore.person().id, at: Date.now() }); labStore.saveSession(s); location.hash = 'run=' + s.id; });
        await page.waitForSelector('.lab-map[data-ready]'); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.rtool-rail [data-tool]')].map(x => x.dataset.tool)), ['compass', 'coordinateScale'], 'tikai atļautie instrumenti, arī ja dzinējā ir vairāk');
        await page.click('[data-tool=coordinateScale]'); assert.equal(await page.locator('.vci-coordinateScale').isVisible(), false); await page.fill('#lab-e', '1'); await page.fill('#lab-n', '1'); await page.click('[data-check]'); assert.match(await page.locator('.learn-result').innerText(), /izvēlieties noteicēja mērogu/);
        const width = async v => { await page.selectOption('#lab-reader', v); await page.waitForTimeout(400); return page.evaluate(() => document.querySelector('.vci-coordinateScale .vci-body > :first-child').getBoundingClientRect().width); }, own = await width('50000'); assert.ok(Math.abs(await width('25000') / own - 2) < .02);
        await page.click('[data-check]'); assert.match(await page.locator('.learn-result').innerText(), /Noteicējs bija mērogam 1:25\s000, bet uzdevumam vajag 1:50\s000/); assert.equal(await page.inputValue('#lab-reader'), '25000');
        await page.click('[data-tool=compass]'); await page.waitForSelector('.vci-compass');
    };
    // Vadītājs izdod, dalībnieks izpilda, RouteMaster saņem; atkārtojums neko nepievieno.
    const cycle = async () => {
        const { page: lead } = await open(''); if (!await lead.evaluate(() => sessionStorage.getItem('route-suite:entry'))) await lead.click('#entry-local'); /* run-test.cjs vidi jau ir izvēlējies */ const site = lead.url().split('#')[0]; await lead.goto(site + 'routelab-lead/#new'); await lead.fill('[name=title]', 'Mēroga darbs'); await lead.uncheck('[name=practical]'); await lead.fill('[name=count]', '2'); await lead.click('.lab-exact summary'); await lead.fill('[name=own-scale-length]', '5'); await lead.click('[data-issue]'); const link = await lead.inputValue('[data-link]');
        const { page } = await open(link.split('/RouteMaster/')[1]); await page.click('[data-begin]'); await page.fill('#lab-name', 'Anna Paraugs'); await page.click('[data-name-ok]');
        for (let n = 0; n < 2; n++) { await page.waitForSelector('[data-check]'); const e = await page.evaluate(n => labStore.sessions()[0].items[n].exercise, n); await page.fill('#lab-value', String(X.answer(e) + 4).replace('.', ',')); await page.click('[data-check]'); await page.click('[data-next]'); }
        const text = await learnerDone(page); assert.ok(!text.includes('Anna'));
        for (const [value, reply] of [[text, /Saņemts/], [text, /Jau saņemts/], ['lab=1&submit=AAAA', /nav atrasts/]]) { await lead.goto(site + '#overview'); await lead.goto(site + '#inbox'); await lead.fill('[name=code]', value); await lead.press('[name=code]', 'Enter'); await lead.getByText(reply).first().waitFor(); }
        assert.equal(await lead.evaluate(() => routeLabMaster.results(routeLabMaster.tasks()[0].task.id).length), 1); await lead.goto(site + '#results'); assert.match(await lead.locator('#lab-results').innerText(), /Mēroga darbs · 1 rezultāti · vidēji 100%/);
        await lead.goto(site + 'routelab-lead/'); await lead.click('[data-task]'); assert.match(await lead.locator('[data-ready]').innerText(), /sasnieguši 1 no 1/);
        for (const [link, reply] of [['https://example.com/routewrite/#task=abc', /Šī nav RouteWrite/], [site + 'routewrite/#task=abc_DEF-1', /Saite ir saglabāta/]]) { await lead.fill('#lead-formal', link); await lead.click('[data-save-formal]'); await lead.getByText(reply).waitFor(); }
        await lead.click('[data-review]'); await lead.waitForSelector('[data-copy-summary]'); const summary = await lead.inputValue('[data-link]'); await page.goto('about:blank'); await page.goto(summary); assert.match(await page.locator('.lab-summary').innerText(), /pareizi 2 \/ 2/); assert.equal(await page.locator('[data-formal]').evaluate(a => a.href), site + 'routewrite/#task=abc_DEF-1');
        await lead.goto(site + 'routelab-lead/#access'); await lead.click('[data-grant-new]'); await lead.click('[data-grant-link]'); await page.goto('about:blank'); await page.goto(await lead.inputValue('[data-link]')); await page.waitForSelector('[data-grant=active]');
    };
    // Kontrolēts darbs: datnē nav atbilžu, dalībnieks tās neredz, instrumenti darbojas uz attēla.
    const strict = async () => {
        const { page: lead } = await open('routelab-lead/#new', { acceptDownloads: true }); await lead.selectOption('#lead-profile', 'strict'); for (const box of await lead.locator('[name=topics]').all()) await box.check(); await lead.fill('[name=count]', '17'); await lead.click('[data-issue]'); const [file] = await Promise.all([lead.waitForEvent('download'), lead.click('[data-file]')]), text = readFileSync(await file.path(), 'utf8'), record = await lead.evaluate(() => routeLabMaster.tasks()[0]);
        assert.ok(text.length < 2.5e6, 'datne ' + text.length); assert.doesNotMatch(text, /"(given|seed|right|exercise|answers|generator)"/); assert.ok(JSON.parse(text).sheets.filter(x => x.picture?.map).length >= 4);
        const { page } = await open('routelab/#tasks'); await page.setInputFiles('#lab-file', { name: 'a.routelab', mimeType: 'application/json', buffer: Buffer.from(text) }); await page.click('[data-begin]'); await page.fill('#lab-name', 'Jānis Paraugs'); await page.click('[data-name-ok]');
        for (const a of record.answers) { await page.waitForSelector('[data-check]'); const r = a.right; if (a.input === 'choice') await page.locator('.learn-choices label').nth(r).click(); else if (a.input === 'coordinates') { await page.fill('#lab-e', String(r.e)); await page.fill('#lab-n', String(r.n)); } else if (a.input === 'place') { await page.waitForSelector('.lab-map[data-ready]'); await page.evaluate(r => document.querySelector('.lab-map').dispatchEvent(new CustomEvent('place', { detail: r })), r); } else await page.fill('#lab-value', String(r).replace('.', ',')); if (a.generator === 'map-distance') { await page.waitForSelector('.lab-map[data-ready]'); await page.click('[data-tool=ruler]'); await page.waitForSelector('.vci-ruler'); } await page.click('[data-check]'); assert.match(await page.locator('.learn-result').innerText(), /Atbilde ir saglabāta/); await page.click('[data-next]'); }
        const result = await learnerDone(page); assert.ok(await page.evaluate(() => JSON.stringify(labStore.sessions()).length) < 60000); await lead.goto(lead.url().split('#')[0] + '#receive'); await lead.fill('#lead-result', result); await lead.click('[data-take]'); assert.match(await lead.locator('[data-result]').innerText(), /17 \/ 17/);
    };
    // Studio karte uzdevumos: pagriezta un kalibrēta karte, ietvars pareizā vietā, oriģināls neskarts, izdots darbs no Studio vairs nav atkarīgs.
    const maps = async () => {
        const { page: lead } = await open('routelab-lead/#tasks', { acceptDownloads: true }), MARK = { e: 503400, n: 304200 };
        const before = await lead.evaluate(async MARK => {
            const c = Object.assign(document.createElement('canvas'), { width: 3000, height: 2400 }), x = c.getContext('2d'), turn = 7 * Math.PI / 180, O = { e: 501000, n: 302000 }, W = 6000, H = 4800; // 2 m uz pikseli, karte pagriezta par 7°
            const grid = (px, py) => { const right = px * 2, up = (2400 - py) * 2; return { x: px, y: py, e: O.e + right * Math.cos(turn) - up * Math.sin(turn), n: O.n + right * Math.sin(turn) + up * Math.cos(turn) }; };
            x.fillStyle = '#dfeccb'; x.fillRect(0, 0, 3000, 2400); const de = MARK.e - O.e, dn = MARK.n - O.n, right = de * Math.cos(turn) + dn * Math.sin(turn), up = dn * Math.cos(turn) - de * Math.sin(turn); x.fillStyle = '#ff00ff'; x.beginPath(); x.arc(right / 2, 2400 - up / 2, 20, 0, 7); x.fill();
            const file = new File([await new Promise(done => c.toBlob(done, 'image/png'))], 'karte.png', { type: 'image/png' }), opened = await mapEngine.openFile(file, { page: 1 }), { source } = mapEngine.calibrate({ ...opened.source, rights: { display: 'unknown', print: 'unknown', export: 'unknown', attribution: 'Testa karte, izdomāta' } }, [grid(0, 0), grid(3000, 0), grid(3000, 2400), grid(0, 2400)]);
            await routeMapAssets.put(source.assetId, opened.blob); const store = routeMapStore.create({ storage: localStorage }), p = store.create({ name: 'Rīta karte', source }); store.publish(p.id);
            store.create({ name: 'Liegtā karte', source: { ...source, rights: { ...source.rights, export: 'denied' } } }); return JSON.stringify(Object.entries(localStorage).filter(([k]) => /v1:map/.test(k)).sort());
        }, MARK);
        const studioState = () => lead.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /v1:map/.test(k)).sort())), pickMap = async text => lead.selectOption('[name=areaMap]', await lead.evaluate(text => [...document.querySelectorAll('[name=areaMap] option')].find(o => o.textContent.includes(text)).value, text));
        async function issue(profile) {
            await lead.goto(lead.url().split('#')[0] + '#new'); if (profile) await lead.selectOption('#lead-profile', profile); await lead.check('[name=topics][value=coordinates]'); await lead.uncheck('[name=topics][value=scale]').catch(() => { }); await lead.fill('[name=count]', '9');
            await pickMap('Liegtā'); await lead.locator('[data-area-status]').getByText('neatļauj').waitFor(); await pickMap('versija 1'); await lead.locator('[data-area-status]').getByText('5 × 4 km').waitFor().catch(async () => assert.match(await lead.locator('[data-area-status]').innerText(), /3 × 2,4 km|5 × 4 km/));
            await lead.waitForSelector('.lead-area-map svg, .lead-area-map canvas'); await lead.click('[data-issue]'); const [file] = await Promise.all([lead.waitForEvent('download'), lead.click('[data-file]')]); return { text: readFileSync(await file.path(), 'utf8'), record: await lead.evaluate(() => routeLabMaster.tasks()[0]) };
        }
        const { text, record } = await issue(), { area } = record.task.rules, sent = JSON.parse(text); assert.equal(area.credit, 'Testa karte, izdomāta'); assert.match(area.name, /Rīta karte, versija 1/); assert.ok(!JSON.stringify(record).includes('base64'));
        const colour = await lead.evaluate(async ({ src, area, MARK }) => { const i = new Image(); i.src = src; await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.naturalWidth, height: i.naturalHeight }), x = c.getContext('2d'); x.drawImage(i, 0, 0); const at = (e, n) => [...x.getImageData(Math.round((e - area.e) / area.w * c.width), Math.round((area.n + area.h - n) / area.h * c.height), 1, 1).data].slice(0, 3); return [at(MARK.e, MARK.n), at(MARK.e + 28, MARK.n), at(MARK.e, MARK.n - 28), at(MARK.e + 60, MARK.n), at(MARK.e, MARK.n + 60)]; }, { src: sent.area.src, area, MARK });
        for (const [i, [r, g]] of colour.entries()) assert.ok(i < 3 ? r > 200 && g < 90 : g > 180, 'vieta kartē ' + i + ' ' + colour[i]);
        assert.equal(await studioState(), before, 'Studio ieraksti nav mainīti');
        // Bojāts vai nomainīts attēls neder; pēc izdošanas Studio karti var dzēst, un darbs tik un tā strādā.
        const { page } = await open('routelab/#tasks'), give = (value) => page.setInputFiles('#lab-file', { name: 'a.routelab', mimeType: 'application/json', buffer: Buffer.from(value) }); await give(JSON.stringify({ ...sent, area: { src: 'data:image/webp;base64,AAAA' } })); await page.getByText('noteikumi nesakrīt').waitFor(); await give(text); await page.click('[data-begin]'); await page.fill('#lab-name', 'Anna Paraugs'); await page.click('[data-name-ok]');
        for (let n = 0; n < 9; n++) {
            await page.waitForSelector('[data-check]'); const e = await page.evaluate(n => labStore.sessions()[0].items[n].exercise, n), r = X.answer(e), map = !!e.given.area; if (map) { await page.waitForSelector('.lab-map[data-ready]'); assert.match(await page.locator('.lab-credit').innerText(), /Testa karte/); if (n === 1) { await page.reload(); await page.waitForSelector('.lab-map[data-ready]'); } }
            if (e.generator === 'map-plot') await page.evaluate(r => document.querySelector('.lab-map').dispatchEvent(new CustomEvent('place', { detail: r })), r); else { await page.fill('#lab-e', String(r.e)); await page.fill('#lab-n', String(r.n)); if (map) assert.ok(r.e > area.e && r.e < area.e + area.w && r.n > area.n && r.n < area.n + area.h); } await page.click('[data-check]'); await page.click('[data-next]');
        }
        const result = await learnerDone(page); await lead.goto(lead.url().split('#')[0] + '#receive'); await lead.fill('#lead-result', result); await lead.click('[data-take]'); assert.match(await lead.locator('[data-result]').innerText(), /9 \/ 9/);
        // Tiešsaistes karte: servera vietā atbild tests, kas zīmi zīmē pēc pieprasītā apgabala, tāpēc redzams, vai gabali salikti pareizi.
        await lead.route(/geoserver\.lvmgeo\.lv/, route => { const q = new URL(route.request().url()).searchParams, get = k => q.get(k) || q.get(k.toUpperCase()), b = get('bbox').split(',').map(Number), w = +get('width'), high = +get('height'); return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'image/png', body: tilePng(w, high, (x, y) => { const p = [b[0] + (x + .5) / w * (b[2] - b[0]), b[3] - (y + .5) / high * (b[3] - b[1])]; return [[506000, 312000], [312000, 506000]].some(m => Math.hypot(p[0] - m[0], p[1] - m[1]) < 60); }) }); });
        const online = await lead.evaluate(async () => { const project = { ...JSON.parse(JSON.stringify(mapEngine.createProject({ name: 'T', source: { kind: 'online', layerId: 'lvm-osm', georef: 'georeferenced', rights: { display: 'unknown', print: 'unknown', export: 'unknown', attribution: '' } } }))) }, area = { e: 503000, n: 309000, w: 5000, h: 4000 }, blob = await labArea.render({ project, assets: {} }, area), i = await createImageBitmap(blob), c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }), x = c.getContext('2d'); x.drawImage(i, 0, 0); const at = (e, n) => x.getImageData(Math.round((e - area.e) / area.w * c.width), Math.round((area.n + area.h - n) / area.h * c.height), 1, 1).data[1]; return [[0, 0], [40, 0], [0, -40], [90, 0], [0, 90], [-2900, -2900], [1900, 900]].map(([de, dn]) => at(506000 + de, 312000 + dn) < 128); }); assert.deepEqual(online, [true, true, true, false, false, false, false]);
        const strict2 = await issue('strict'); assert.doesNotMatch(strict2.text, /"(given|seed|right|exercise|answers|generator|area|tolerance":\{"angle":\d)"/); assert.ok(!strict2.text.includes(String(strict2.record.task.rules.area.e)) && JSON.parse(strict2.text).sheets.some(x => x.picture?.credit)); await page.goto(page.url().split('#')[0] + '#tasks'); await give(strict2.text); await page.click('[data-begin]'); await page.waitForSelector('[data-check]'); assert.ok(await page.evaluate(() => JSON.stringify(localStorage).length) < 200000, 'attēli nav localStorage');
        const at = strict2.record.answers.findIndex(a => /^map-/.test(a.generator)); await page.locator('.lab-dot').nth(at).click(); await page.waitForSelector('.lab-map[data-ready]'); assert.match(await page.locator('.lab-credit').innerText(), /Testa karte/);
        // «Notīrīt visus datus» dzēš šī konta attēlus, bet ne tos, kas vajadzīgi šajā pārlūkā noglabātam cita konta darbam (route-suite-accounts).
        const keys = () => lead.evaluate(() => new Promise(done => { const r = indexedDB.open('route-lab', 1); r.onupgradeneeded = () => r.result.createObjectStore('pictures'); r.onsuccess = () => { const q = r.result.transaction('pictures').objectStore('pictures').getAllKeys(); q.onsuccess = () => { r.result.close(); done(q.result); }; }; })), kept = 'area:' + record.task.rules.area.id;
        await lead.evaluate(async ([area, entry]) => { await labPictures.put('area:mans', new Blob(['x'], { type: 'image/png' })); await new Promise(done => { const r = indexedDB.open('route-suite-accounts', 1); r.onupgradeneeded = () => r.result.createObjectStore('work', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => { const tx = r.result.transaction('work', 'readwrite'); tx.objectStore('work').add({ owner: { id: 'cits', who: '' }, at: 1, entries: [entry], states: [] }); tx.oncomplete = () => { r.result.close(); done(); }; }; }); }, [kept, ['route-suite:v1:lab-lead:task:cits', JSON.stringify(record)]]);
        assert.ok((await keys()).includes('area:mans')); await lead.evaluate(() => sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}')); await lead.goto(lead.url().split('routelab-lead/')[0] + '#data'); await lead.locator('#wipe-all').click(); await lead.locator('#wipe-ok').check(); await lead.locator('#wipe-code').fill(await lead.locator('dialog .danger-code').textContent()); await lead.locator('dialog #wipe-go').click(); await lead.waitForTimeout(2500); assert.deepEqual(await keys(), [kept]);
    };
    // Telefons, abas valodas un tēmas: nekas nelien ārpus ekrāna.
    const small = async () => {
        for (const [lang, theme] of [['lv', 'light'], ['en', 'dark']]) { const { page } = await open('routelab/', { viewport: { width: 360, height: 740 }, hasTouch: true, colorScheme: theme }); await page.evaluate(lang => localStorage.setItem('route-suite:v1:ui-language', lang), lang); await page.reload(); await page.waitForSelector('.lab-page-body');
            for (const a of ['routelab/#home', 'routelab/#topic=scale&part=train', 'routelab/#train', 'routelab/#tasks', 'routelab/#progress', 'routelab/#access', 'routelab-lead/#tasks', 'routelab-lead/#new', 'routelab-lead/#receive', 'routelab-lead/#access']) { await page.goto(page.url().split('/RouteMaster/')[0] + '/RouteMaster/' + a); await page.waitForSelector('.lab-page-body'); assert.equal(await page.evaluate(() => document.documentElement.lang), lang); assert.ok(await noOverflow(page), lang + ' ' + a); if (lang === 'en') assert.deepEqual(await latvian(page), [], 'nav iztulkots: ' + a); }
            // Tūkstošu komats: angliski «503,825» un «1,600» ir veseli skaitļi, latviski komats ir decimāldaļa.
            await page.goto(page.url().split('/RouteMaster/')[0] + '/RouteMaster/routelab/'); await page.waitForSelector('[data-topic]'); await page.evaluate(() => { const s = routeLab.start({ mode: 'train', rules: { topics: ['coordinates', 'scale'], generators: ['coordinates-read', 'scale-length'], count: 2, tries: 1 }, person: labStore.person().id, at: Date.now() }); labStore.saveSession(s); location.hash = 'run=' + s.id; });
            for (let n = 0; n < 2; n++) { await page.waitForSelector('[data-check]'); const r = await page.evaluate(n => { const k = routeExercises.key(labStore.sessions()[0].items[n].exercise); return k.right; }, n), show = v => lang === 'en' ? v.toLocaleString('en-US') : v >= 1000 ? String(v).replace(/(\d{3})$/, ' $1') : String(v); if (typeof r === 'object') { await page.fill('#lab-e', show(r.e)); await page.fill('#lab-n', show(r.n)); } else await page.fill('#lab-value', show(r)); await page.click('[data-check]'); await page.waitForSelector('.learn-solution'); assert.equal(await page.evaluate(n => labStore.sessions()[0].items[n].state, n), 'right', lang + ' ' + JSON.stringify(r)); await page.click('[data-next]'); } }
    };
    // Bez interneta: lapa, teorija, jauns treniņš ar karti un progress.
    const offline = async () => {
        await installable(open, 'routelab/', 'RouteLab');
        const { page, context } = await open('routelab/'); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(async () => (await caches.keys()).length > 0); await page.waitForTimeout(1500); await context.setOffline(true); await page.reload(); await page.waitForSelector('[data-topic]');
        await page.goto(page.url().split('#')[0] + '#topic=scale&part=tools'); await page.click('[data-start=map-distance]'); await page.waitForSelector('.lab-map[data-ready]'); await page.fill('#lab-value', '1'); await page.click('[data-check]'); await page.reload(); await page.waitForSelector('[data-check]'); assert.equal(await page.evaluate(() => labStore.sessions()[0].items[0].tries.length), 1);
    };
    const failed = (await Promise.all(Object.entries({ training, reader, cycle, strict, maps, small, offline }).filter(([name]) => !process.env.ROUTE_LAB_ONLY || process.env.ROUTE_LAB_ONLY.split(',').includes(name)).map(async ([name, run]) => { try { await run(); console.log('RouteLab ' + name + ': ok'); } catch (error) { console.log('RouteLab ' + name + ': KĻŪDA'); return error; } }))).filter(Boolean); if (failed.length) throw failed.length > 1 ? new AggregateError(failed) : failed[0];
    assert.deepEqual(outside.filter(host => host !== 'accounts.google.com'), []); // Google poga ir tikai RouteMaster ieejas lapā
}
// Attālināta nodošana ar īsto servera kodu (vietējā pārbaudē atmiņā, testa adresē tās iebūvētais serveris). Servera kods nav mainīts.
const SERVER = 'https://script.google.com/macros/s/TESTTESTTEST/exec';
const online = local => async ({ open }) => {
    const server = local && require('./remote-server.cjs').createServer(), enter = async address => { const got = await open('routelab/' + (address || '')); if (server) await server.mock(got.context); return got; };
    const { page: lead } = await enter('#home'), base = lead.url().split('routelab/')[0]; await lead.evaluate(() => sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'));
    await lead.goto(base + 'routelab-lead/#new'); await lead.fill('[name=title]', 'Attālināts darbs'); await lead.uncheck('[name=practical]'); await lead.fill('[name=count]', '1'); await lead.check('[name=remote]'); await lead.click('[data-issue]'); const link = await lead.inputValue('[data-link]'), key = await lead.evaluate(() => routeInbox.current().key), task = await lead.evaluate(() => routeLabMaster.tasks()[0].task);
    const { page } = await enter(link.split('/routelab/')[1]); assert.ok(await page.evaluate(({ key, ib }) => { const all = JSON.stringify(localStorage); return all.includes(ib) && !all.includes(key); }, { key, ib: task.ib }), 'dalībniekam ir tikai iesūtnes numurs'); await page.click('[data-begin]'); await page.fill('#lab-name', 'Anna Paraugs'); await page.click('[data-name-ok]'); await page.waitForSelector('[data-check]');
    const e = await page.evaluate(() => labStore.sessions()[0].items[0].exercise); await page.fill('#lab-value', String(X.answer(e)).replace('.', ',')); await page.click('[data-check]'); await page.click('[data-next]'); await page.locator('[data-remote]').waitFor();
    // Bez interneta nosūtīt nevar, un to pasaka; darbs paliek, QR un teksts strādā.
    await page.context().setOffline(true); await page.click('[data-remote]'); await page.getByText('Nosūtīt neizdevās').waitFor(); assert.ok(await page.inputValue('#lab-result-text')); await page.context().setOffline(false);
    await page.click('[data-remote]'); await page.getByText('Serveris darbu saņēma').waitFor(); await page.click('[data-remote]'); await page.getByText('gaida vadītāju').waitFor(); if (server) assert.ok(!JSON.stringify(server.requests).includes('Anna'), 'serveris neredz vārdu');
    await lead.goto(base + '#inbox'); await lead.waitForFunction(() => routeLabMaster.results(routeLabMaster.tasks()[0].task.id).length === 1); const entry = await lead.evaluate(() => routeLabMaster.results(routeLabMaster.tasks()[0].task.id)[0]); assert.ok(Math.abs(entry.serverAt - Date.now()) < 120000);
    await page.waitForFunction(async () => { document.querySelector('[data-remote]').click(); await new Promise(done => setTimeout(done, 500)); return /ir saņēmis/.test(document.querySelector('.lab-send').innerText); }); console.log('RouteLab remote: ok');
};
async function run() {
    generators(); rules(); flow(); assigned(); formal(); studio(); secret(); access(); await clock(); await master(); console.log('RouteLab rules: ok');
    const only = process.env.ROUTE_LAB_ONLY?.split(','), parts = [(!only || only.some(x => x !== 'remote')) && withSite(pages, { ROUTE_LAB: '1' }), (!only || only.includes('remote')) && withSite(online(true), { ROUTE_LAB: '1', ROUTE_SHORTCODE_URL: SERVER })].filter(Boolean);
    if ((await Promise.all(parts)).every(Boolean)) console.log('RouteLab: ok');
}
// test-env/run-test.cjs lieto lapu pārbaudes izvietotai adresei.
module.exports = async remote => await withSite(pages, {}, remote) && withSite(online(false), {}, remote);
if (require.main === module) run().catch(error => { console.error(error); process.exitCode = 1; });
