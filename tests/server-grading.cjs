'use strict';
// V5.11.6: the server summary (Code.gs routeGrade) equals RouteCheck feedbackData for the same card and answers,
// and the generated grading block in Code.gs is up to date with the baseline.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

module.exports = async () => {
    execFileSync(process.execPath, [path.join(root, 'scripts/server-grading.mjs'), '--check'], { stdio: 'pipe' });
    const server = vm.createContext({});
    vm.runInContext(read('server/apps-script/Code.gs'), server);

    // V11: which columns the server accepts; tests/card-columns.cjs compares the grades of added columns.
    const std = ['from', 'to', 'angle', 'distance', 'legend', 'notes', 'mark'], own = { id: 'cabc1', label: 'Laiks', type: 'time' };
    const fits = (fields, columns) => server.gradeFields({ fields, cfg: columns === undefined ? {} : { columns } });
    assert.ok(fits(std) && fits(['to', 'from']) && fits(['from', 'cabc1'], [{ id: 'from', label: 'Sākums' }, own]));
    for (const [fields, columns] of [[['cabc1']], [['from', 'from']], [['cabc1'], [{ ...own, type: 'code' }]], [['cabc1'], [{ ...own, label: 'x'.repeat(41) }]], [['__proto__'], [{ id: '__proto__', type: 'text' }]],
        [['cabc1', 'from'], [{ id: 'from' }, own]], [['cabc1'], [own, { id: 'from' }]], [['cabc1'], [null]], [['cabc1'], 'x']]) assert.equal(!!fits(fields, columns), false, JSON.stringify([fields, columns]));

    // Baseline side: the real files with the few globals they need.
    const base = vm.createContext({ console });
    vm.runInContext(`var uiText = (s, ...v) => Array.isArray(s) ? s.reduce((a, x, i) => a + x + (i < v.length ? v[i] : ''), '') : s;
        var cfg = {}, refs = [], given = {}, graded = {}, publicTask = null; var now = () => 0;`, base);
    const { block } = await import(path.join(root, 'scripts/server-grading.mjs'));
    void block;
    const state = read('baseline/routecheck/js/core/state.js');
    const line = name => state.split('\n').find(l => l.startsWith('const ' + name + ' '));
    vm.runInContext(['defaultGrades', 'COORD_DIGITS', 'coordinateDigits', 'isCoordinateField', 'validCoordinate', 'fields', 'signed'].map(line).join('\n'), base);
    vm.runInContext(read('baseline/routecheck/js/core/submissions.js').split('\n')[0], base);
    vm.runInContext(read('baseline/routecheck/js/core/grading.js').replace(/^const GRADE_MODES[\s\S]*?^const LEVELS.*$/m, ''), base);
    const fb = read('baseline/routecheck/js/core/feedback.js');
    vm.runInContext(fb.slice(0, fb.indexOf('async function fbKey')).replace(/^const FB_BANDS = \{[\s\S]*?^\};/m, 'const FB_BANDS = {};') + '\n' +
        fb.slice(fb.indexOf('function feedbackData'), fb.indexOf('// Arhīva rezultātu')), base);

    let seed = 7;
    const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    const digitsOf = n => Array.from({ length: n }, () => rnd(10)).join('');
    const keys = ['from', 'to', 'angle', 'distance', 'legend', 'notes', 'mark'];
    let cases = 0;
    for (let c = 0; c < 400; c++) {
        const digits = [4, 6, 8, 10][rnd(4)];
        const legs = 1 + rnd(4);
        const refs = Array.from({ length: legs }, () => ({ from: digitsOf(digits), to: digitsOf(digits), angle: String(rnd(360)), distance: String(50 + rnd(5000)),
            legend: rnd(2) ? 'mežs' : '', notes: '', mark: rnd(3) ? '' : 'A1', ...(rnd(5) ? {} : { over: { x: 5, angle: 6 } }) }));
        const cfg = { coordDigits: digits, x: rnd(4), y: rnd(4), angle: 1 + rnd(5), scale: [10000, 25000, 50000][rnd(3)], mm: 1 + rnd(2), dmode: rnd(6) ? 'scale' : 'meters', meters: 30,
            gradeMode: ['apguve', 'balles', 'abi', 'procenti'][rnd(4)], levels: { ap: 80, da: 50 }, nearCredit: [100, 50, 0][rnd(3)], points: rnd(2) ? { from: 2, to: 2, angle: 1, distance: 1, legend: 1, notes: 1, mark: 3 } : undefined,
            gradeOff: rnd(4) ? {} : { distance: true } };
        const given = rnd(4) ? {} : { legend: true };
        const near = (v, d) => String(Math.max(0, +v + d - rnd(2 * d + 1))).padStart(v.length, '0').slice(-v.length);
        const answers = refs.map(r => keys.map(k => {
            const p = r[k], pick = rnd(6);
            if (pick === 0) return '';
            if (pick === 1) return p;
            if (k === 'from' || k === 'to') { const h = digits / 2; return pick === 2 ? p.slice(h) + p.slice(0, h) : near(p.slice(0, h), 3) + near(p.slice(h), 3); }
            if (k === 'angle') return String((+p + [180, 90, 3, 270][rnd(4)]) % 360);
            if (k === 'distance') return String([+p * 10, Math.round(+p * 1.05), +p * 2, 3][rnd(4)]);
            return pick === 2 ? p.toUpperCase() : 'cits';
        }));
        base.cfg = cfg; base.refs = refs; base.given = given; base.graded = {};
        vm.runInContext('cfg = this.cfg; refs = this.refs; given = this.given; graded = {};', base);
        const expected = vm.runInContext(`feedbackData({ name: '', answers: ${JSON.stringify(answers)}.map(row => Object.fromEntries(fields.map(([k], i) => [k, row[i]]))) })`, base);
        const actual = server.routeGrade({ fields: keys, refs, cfg, given }, answers);
        const strip = o => { const { exp, name, ...rest } = JSON.parse(JSON.stringify(o)); return rest; };
        assert.deepEqual(strip(actual), strip(expected), 'case ' + c);
        cases++;
    }
    console.log(`Passed: server grading equals RouteCheck feedbackData (${cases} random cards and answers; generated block up to date).`);
};

if (require.main === module) module.exports().catch(error => { console.error(error); process.exit(1); });
