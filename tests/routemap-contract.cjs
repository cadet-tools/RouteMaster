'use strict';
// RouteMap datu modeļa (docs/ROUTEMAP-MODEL.md) saderība ar esošo kartīšu kodu. Tikai sintētiski dati, bez pārlūka un tīkla.
// Šis nav RouteMap kods: toCard() ir līguma paraugs, ko īstā realizācija aizstās.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const example = name => JSON.parse(read('docs/routemap/examples/' + name + '.json'));

// Īstais RouteCheck kods: pareizo atbilžu pārbaude, publiskais uzdevums un vērtēšana.
const base = vm.createContext({ console });
vm.runInContext(`var location = { protocol: 'about:', href: '', search: '' }, uiLanguage = 'lv', uiText = (s, ...v) => Array.isArray(s) ? s.reduce((a, x, i) => a + x + (i < v.length ? v[i] : ''), '') : s;`, base);
for (const file of ['state', 'field-limits', 'grading', 'tasks']) vm.runInContext(read(`baseline/routecheck/js/core/${file}.js`), base, { filename: file });
const submissions = read('baseline/routecheck/js/core/submissions.js');
vm.runInContext(submissions.slice(0, submissions.indexOf('// Publicē aktīvo uzdevumu.')), base);

function toCard(handoff) {
    const { payload: p } = handoff, field = k => p.fields[k];
    assert.equal(handoff.schema, 'route-exchange');
    assert.equal(p.calc.angleFrom, 'gridNorth');
    assert.ok(p.legs.length >= 1 && p.legs.length <= 60, 'serveris pieņem 1–60 posmus');
    assert.ok(p.pointNames.every(n => n.length <= 10 && !/[,;\n]/.test(n)), 'punktu nosaukumi der ptCustom sarakstam');
    const keys = Object.keys(p.fields);
    return {
        title: p.title.slice(0, 120),
        refs: p.legs.map(leg => ({ ...Object.fromEntries(keys.map(k => [k, field(k) === 'off' ? '' : leg[k]])), over: {} })),
        given: Object.fromEntries(keys.map(k => [k, field(k) === 'given'])),
        cfg: { coordDigits: p.calc.digits, scale: p.calc.printScale, ptMode: 'custom', ptCustom: p.pointNames.join(',') },
        // Saite uz karti ir pie ieraksta, nevis posmos: posmi aiziet vērtēšanas kontrolsummā un serverim.
        mapLink: { ...p.map, calc: p.calc }
    };
}
function load(card) {
    base.card = card;
    vm.runInContext('title = card.title; refs = cp(card.refs); given = { ...defaultGiven(), ...card.given }; cfg = { ...defaultCfg(), ...card.cfg }; graded = defaultGraded();', base);
}
const run = code => vm.runInContext(code, base);
const gridDigits = (e, n, digits) => {
    const half = digits / 2;
    if (half === 6) return String(Math.floor(e)).padStart(6, '0') + String(Math.floor(n)).padStart(6, '0');
    return [e, n].map(v => String(Math.floor(v / 10 ** (5 - half)) % 10 ** half).padStart(half, '0')).join('');
};

const handoff = example('handoff'), project = example('project'), card = toCard(handoff);
load(card);

// 1. Posmi atbilst punktiem un noapaļošanas noteikumam.
const { planar, legs } = handoff.payload;
legs.forEach((leg, i) => {
    const a = planar[i], b = planar[i + 1], angle = (Math.atan2(b.e - a.e, b.n - a.n) * 180 / Math.PI + 360) % 360;
    assert.equal(leg.from, gridDigits(a.e, a.n, 8));
    assert.equal(leg.to, gridDigits(b.e, b.n, 8));
    assert.ok(Math.abs(angle - leg.angle) <= 0.5);
    assert.ok(Math.abs(Math.hypot(b.e - a.e, b.n - a.n) - leg.distance) <= 5);
});
assert.deepEqual(project.routes[0].pointIds, planar.map(p => p.id));
assert.deepEqual([4, 6, 8, 10, 12].map(d => gridDigits(506531, 313079, d)), ['0613', '065130', '06531307', '0653113079', '506531313079']);

// 2. Esošais kods pieņem kartīti un pareizām atbildēm dod 100 %.
run('validateRefs()');
assert.equal(run('assess({ answers: refs }).pct'), 100);
assert.equal(run('assess({ answers: refs.map(() => ({})) }).pct'), 0);
assert.equal(run('seg(0)'), 'S → KP1');

// 3. Cits režģis nav sīkums: 2,5° nobīde pārsniedz noklusējuma pielaidi (2°) visos posmos.
assert.ok(run('assess({ answers: refs.map(r => ({ ...r, angle: String((+r.angle + 2.5) % 360) })) }).rows.every(r => r.angle.s === "bad")'));

// 4. Dalībnieka uzdevumā nav vērtējamo atbilžu un saites uz karti.
const task = run('JSON.stringify(draftTask())');
for (const leg of legs) {
    assert.ok(!task.includes(leg.from) && !task.includes(leg.to));
    if (leg.mark) assert.ok(!task.includes(leg.mark));
    assert.ok(task.includes(leg.legend), 'dotais lauks ir uzdevumā');
}
assert.ok(JSON.parse(task).values.every(v => !('angle' in v) && !('distance' in v)));
assert.ok(!/mapLink|projectId|map-demo/.test(task));

// 5. Dalībnieka karte: tikai atļautie lauki, bez koordinātām, marķējuma un projekta datiem.
const participantRaw = read('docs/routemap/examples/published-participant.json'), participant = JSON.parse(participantRaw);
assert.deepEqual(Object.keys(participant).sort(), ['attribution', 'gridDrawn', 'id', 'image', 'instruments', 'points', 'routes', 'scale', 'schema', 'v']);
for (const p of participant.points) {
    assert.deepEqual(Object.keys(p), ['name', 'symbol', 'x', 'y']);
    assert.ok(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1);
}
assert.ok(project.points.every(p => !p.code || !participantRaw.includes('"' + p.code + '"')));
assert.ok(!/lat|lng|legend|projectId/.test(participantRaw));

// 6. Publicētā versija ir momentuzņēmums ar pārbaudāmu dalībnieka daļu.
const published = example('published-instructor');
assert.equal(published.projectRevision, project.revision);
assert.deepEqual(published.snapshot.points, project.points);
assert.equal(published.participantSha256, crypto.createHash('sha256').update(participantRaw).digest('hex'));

// 7. Nekalibrētai kartei nav režģa, ģeogrāfisku koordinātu un drukas mēroga.
const local = example('project-uncalibrated');
assert.equal(local.source.georef, 'none');
assert.equal(local.source.calibration, null);
assert.equal(local.grid.type, 'none');
assert.ok(local.points.every(p => p.pos.space === 'image' && !('lat' in p.pos)));

// 8. Kartes projekts ir patstāvīgs: Virtual Compass to var atvērt bez RouteMaster aktivitātes, konta un servera.
for (const p of [project, local]) assert.ok(!/activityId|groupId|taskId|account|inbox/.test(JSON.stringify(p)));

console.log('routemap-contract: OK');
