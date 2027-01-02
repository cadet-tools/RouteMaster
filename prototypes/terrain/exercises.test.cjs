// node prototypes/terrain/exercises.test.cjs : melnraksta ģeneratori tajā pašā bibliotēkā, ko lieto RouteDemo un RouteLab.
const assert = require('node:assert/strict'), X = require('../../apps/learning-content/exercises.js');
require('../../apps/learning-content/practical.js'); const more = require('./exercises.cjs')(X); X.extend(more);
let count = 0;
for (const id of Object.keys(more)) for (let seed = 1; seed <= 400; seed++) for (const params of [null, { level: 1 }, { level: 2 }, { level: 3 }]) {
    const a = X.create(id, seed, { params }), b = X.create(id, seed, { params }); assert.deepEqual(a, b); assert.ok(!('answer' in a));
    const right = X.answer(a); assert.ok(Number.isFinite(right), id); assert.equal(X.check(a, right).state, 'right', id);
    if (a.given && more[id].input === 'choice') { const list = X.options(a); assert.ok(right >= 0 && right < list.length); assert.equal(X.explain(a).filter(x => x.includes('✓')).length, 1, 'tieši viena pareizā'); }
    else assert.equal(X.check(a, right + 10 * ((X.key(a).tolerance || 1) + 1)).state, 'wrong', id);
    for (const en of [false, true]) for (const text of [X.prompt(a, en), X.hint(a, en), ...X.explain(a, en)]) assert.ok(text && !/undefined|NaN|null/.test(text), `${id}: ${text}`);
    count++;
}
// Ar roku pārrēķināti paraugi
const at = (id, given) => more[id].answer(given);
assert.equal(at('height-difference', { from: 95, to: 80 }), -15); assert.equal(at('height-between', { low: 100, step: 10, gapMm: 20, fromLowMm: 5 }), 102.5);
assert.ok(Math.abs(at('slope-degrees', { rise: 100, metres: 100 }) - 45) < 1e-9); assert.equal(at('slope-length', { rise: 30, metres: 400 }).toFixed(2), '401.12');
assert.equal(at('area-rectangle', { width: 100, height: 100 }), 1); assert.equal(at('area-map', { scaleDenominator: 25000, widthMm: 40, heightMm: 40 }), 100);
console.log(`terrain exercises: ok (${count})`);
for (const id of Object.keys(more)) { const e = X.create(id, 7); console.log('-', X.prompt(e), '→', X.answer(e), '|', X.explain(e).join(' ')); }
