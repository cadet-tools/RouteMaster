'use strict';
// Simulētais mācību režģis: datu forma, nodošana un dalībnieka karte. Tikai sintētiski dati, bez pārlūka.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const model = require('../apps/map/model.js');
const handoffs = require('../apps/map/handoff.js');
const maps = require('../apps/map/participant.js');

const json = name => JSON.parse(fs.readFileSync(path.join(__dirname, '../docs/routemap/examples', name + '.json'), 'utf8'));
const code = (fn, expected) => assert.throws(fn, e => e.code === expected || assert.fail(expected + ' ≠ ' + (e.code || e.stack)));
const project = json('project-simulated'), handoff = json('handoff-simulated'), { simulation } = project.grid, real = json('handoff').payload;

// 1. Nodošanā ir tikai simulētie skaitļi; attālums ir reizināts, leņķis nemainās.
handoffs.check(handoff);
const p = handoff.payload, text = JSON.stringify(handoff);
assert.deepEqual([p.calc.grid, p.calc.printScale, p.calc.simulation], ['simulated', 25000, simulation]);
p.exact.forEach((leg, i) => { assert.ok(Math.abs(leg.angle - real.exact[i].angle) < 1e-6); assert.ok(Math.abs(leg.distance / real.exact[i].distance - 5) < 1e-9); });
assert.deepEqual([p.planar[0].e, p.planar[0].n, p.legs[0].from], [12655, 25395, '12652539']);
for (const q of real.planar) assert.ok(!text.includes(String(q.e)) && !text.includes(String(q.n)), 'īsto koordinātu nav');
const card = handoffs.toCard(handoff);
assert.deepEqual([card.cfg.scale, card.mapLink.calc.simulation, card.mapLink.calc.grid], [25000, simulation, 'simulated']);

// 2. Īstie un simulētie skaitļi nesajaucas nevienā virzienā.
const measure = { engine: 'x', grid: 'simulated', planar: p.planar, legs: p.exact }, build = (q, m) => () => model.buildHandoff(q, 'rt-1', m, { printScale: 25000 });
assert.equal(build(project, measure)().payload.calc.printScale, 25000);
code(build(project, { ...measure, grid: 'lks92' }), 'grid-mismatch');
code(build(json('project'), measure), 'grid-mismatch');
code(build(project, { ...measure, planar: measure.planar.map(q => ({ ...q, e: q.e - 20000 })) }), 'simulation-range');
const change = set => { const x = model.copy(handoff); set(x.payload); return () => handoffs.check(x); };
code(change(x => { delete x.calc.simulation; }), 'invalid');
code(change(x => { x.calc.grid = 'lks92'; }), 'invalid');
code(change(x => { x.calc.printScale = 5000; }), 'invalid');

// 3. Dalībnieka karte: simulācija paliek arī bez zīmēta režģa, un projekts dzinējam ir derīgs.
const issued = model.publishedFrom(project, { id: 'pub-1', number: 1, now: project.updated }), shown = maps.from(issued, { answers: 'lks92' }), bare = maps.from(issued, { answers: 'lks92', show: { grid: false } });
assert.deepEqual(shown.data.online, json('published-participant-simulated').online);
assert.deepEqual([shown.data.v, shown.data.online.grid, bare.data.online.grid], [4, { type: 'lks92', stepM: 200, simulation }, { type: 'none', simulation }]);
for (const { data } of [shown, bare]) assert.deepEqual(model.validateProject(maps.toProject(data)).grid, data.online.grid);
code(() => maps.validate({ ...shown.data, v: 1 }), 'invalid');
code(() => maps.validate({ ...json('published-participant'), v: 4 }), 'invalid');

// 4. Noformējums un simulācija ir neatkarīgi: v4 der ar `look`, ar mērogojamiem simboliem un bez tā.
const styled = model.copy(project); styled.look = { base: null, points: {}, symbols: [], scaleWithMap: true }; model.tidy(styled);
const sent = maps.from(model.publishedFrom(styled, { id: 'pub-2', number: 1, now: project.updated })).data;
assert.deepEqual([styled.v, sent.v, sent.look.scaleWithMap, model.validateProject(maps.toProject(sent)).v], [4, 4, true, 4]);
const off = model.copy(styled); delete off.grid.simulation; assert.equal(model.tidy(off).v, 3); delete off.look; assert.equal(model.tidy(off).v, 1);

// 5. Cita mērogu kombinācija: mainās tikai dati, nevis kods.
const other = model.copy(project); Object.assign(other.grid, { stepM: 400 }); other.grid.simulation.realScale = 10000;
assert.equal(maps.toProject(maps.from(model.publishedFrom(model.validateProject(other), { id: 'pub-3', number: 1, now: project.updated })).data).grid.simulation.realScale, 10000);
assert.equal(build(other, measure)().payload.calc.simulation.realScale, 10000);

// 6. Druka: lapa ir īstajā mērogā, kartītei ir simulētais, un nolasāmību skaita simulētajos metros.
const print = (require('./routemap-engine-stub.js'), require('../apps/map/print.js')), check = ({ medium, scale, stepM }) => {
    const need = medium === 'paper' ? 40 * scale / 1000 : 1000, ok = medium === 'paper' ? stepM === need : stepM > 0 && stepM <= need;
    return [{ status: ok ? 'ok' : 'unusable', message: '', divisionM: ok ? need / 50 : null }];
};
for (const [base, step] of [[project, 200], [other, 400]]) {
    const x = model.copy(base); x.view.taskScale = 25000;
    const sheet = print.profile(x, 'participant', 'pp-1', 'D'), codes = (set = () => {}, rules = {}) => { const y = model.copy(x); y.printProfiles = [model.copy(sheet)]; set(y.printProfiles[0], y); return print.mismatches(y, { ...model.copy(model.DEFAULTS), printScale: 25000, ...rules }, check); };
    assert.deepEqual([sheet.extent.scale, sheet.grid.stepM], [base.grid.simulation.realScale, step]);
    assert.deepEqual(codes(), [], 'noklusējumi ir savstarpēji saderīgi');
    assert.deepEqual(codes(q => print.setScale(q, 50000)), [{ code: 'scale', scale: 25000, printed: 50000, needed: base.grid.simulation.realScale }]);
    assert.deepEqual(codes(() => {}, { digits: 10 }).map(m => [m.code, m.division]), [['digits', 20]], 'iedaļa ir simulētā mēroga metros');
    assert.deepEqual(codes(q => { q.grid = { type: 'none' }; }).map(m => m.code), ['paper']);
    assert.deepEqual(codes((q, y) => { y.participantView.grid = false; }).map(m => m.code), ['screen']);
    const q = model.copy(sheet); print.setScale(q, 25000); print.setSimulated(q, x);
    assert.deepEqual([q.extent.scale, q.grid.stepM], [base.grid.simulation.realScale, step]);
}
console.log('map-simulated: OK');
