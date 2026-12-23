// V5.11.6: the grading part of the Apps Script server is copied word for word from the RouteCheck baseline,
// so the summary the server gives a remote participant is computed exactly as RouteCheck computes it.
// `node scripts/server-grading.mjs` rewrites the block in server/apps-script/Code.gs;
// `node scripts/server-grading.mjs --check` fails if the block is out of date (used by tests/server-grading.cjs).
import { readFile, writeFile } from 'node:fs/promises';
import { gradingEdits } from './columns-build.mjs';

const root = new URL('../', import.meta.url);
const pick = {
    'apps/columns/columns.js': ['STANDARD_COLUMNS', 'isStandardColumn', 'columnDef', 'columnKind', 'columnUnit', 'columnToler', 'NUMBER_RULE', 'numberValue', 'timeValue', 'columnDelta', 'evaluateMeasure', 'measureCode'],
    'baseline/routecheck/js/core/state.js': ['defaultGrades', 'COORD_DIGITS', 'coordinateDigits', 'isCoordinateField', 'validCoordinate', 'signed'],
    'baseline/routecheck/js/core/grading.js': ['toler', 'distTol', 'evaluate', 'defaultPoints', 'round2', 'weigh', 'assess', 'gradeOf', 'levelOf', 'markOf'],
    'baseline/routecheck/js/core/submissions.js': ['isNum'],
    'baseline/routecheck/js/core/feedback.js': ['fbKind', 'band', 'fbCode']
};
const BEGIN = '/* ---------- V5 vērtēšana (ģenerēts no RouteCheck: scripts/server-grading.mjs; nelabot ar roku) ---------- */';
const END = '/* ---------- V5 vērtēšanas beigas ---------- */';

function extract(src, name, file) {
    const re = new RegExp(`^(?:function ${name}\\(|const ${name} = )`, 'm');
    const m = re.exec(src);
    if (!m) throw Error(`${name} nav atrasts ${file}`);
    let i = m.index, depth = 0, quote = '', end = -1;
    for (let j = i; j < src.length; j++) {
        const c = src[j];
        if (quote) { if (c === '\\') { j++; continue; } if (c === quote) quote = ''; continue; }
        if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
        if (c === '{' || c === '(' || c === '[') depth++;
        else if (c === '}' || c === ')' || c === ']') depth--;
        else if ((c === '\n' || c === ';') && depth === 0 && j > m.index + m[0].length) {
            // `function x() {…}` ends at its closing brace; `const x = …;` at the semicolon or line end.
            end = c === ';' ? j + 1 : j; break;
        }
        if (depth === 0 && c === '}' && m[0].startsWith('function')) { end = j + 1; break; }
    }
    if (end < 0) end = src.length;
    return src.slice(i, end).trim();
}

export async function block() {
    const parts = [];
    for (const [file, names] of Object.entries(pick)) {
        const change = gradingEdits[file.replace('baseline/routecheck/', '')] || (code => code);
        const src = change(await readFile(new URL(file, root), 'utf8'));
        for (const name of names) parts.push(extract(src, name, file));
    }
    return [BEGIN,
        '// Viena vērtēšana vienā izsaukumā: kartītes iestatījumi (cfg), posmi ar pareizajām atbildēm (refs) un lauki.',
        '// Teksti (uiText) šeit netiek tulkoti; kopsavilkumā nonāk tikai kodi un skaitļi, nevis pareizās atbildes.',
        'function routeGrade(spec, answers) {',
        '  var uiText = function (s) { if (Array.isArray(s)) { var out = s[0]; for (var i = 1; i < s.length; i++) out += String(arguments[i]) + s[i]; return out; } return s; };',
        '  var cfg = spec.cfg || {}, refs = spec.refs || [], fields = spec.fields.map(function (k) { return [k, k]; }), given = spec.given || {}, graded = {};',
        '  var columnSource = function () { return cfg.columns || null; };',
        '  function autoGraded() { var off = cfg.gradeOff || {}; fields.forEach(function (f) { var k = f[0]; graded[k] = !given[k] && !off[k] && refs.some(function (r) { return String((r && r[k]) == null ? \'\' : r[k]).trim() !== \'\'; }); }); }',
        ...parts,
        '  var s = { answers: answers.map(function (row) { var o = {}; fields.forEach(function (f, i) { o[f[0]] = String(row[i] == null ? \'\' : row[i]); }); return o; }) };',
        '  var digits = coordinateDigits(cfg.coordDigits), r = assess(s), mk = markOf(r.pct);',
        '  var codes = r.rows.map(function (row, i) { return fields.map(function (f) { return fbCode(row[f[0]], f[0], digits, row, refs[i] ? toler(refs[i]) : null); }); });',
        '  var empty = codes.reduce(function (n, row) { return n + row.filter(function (c) { return c === 3; }).length; }, 0);',
        '  var limits = refs.map(function (ref) { var t = toler(ref); return [+t.x, +t.y, +t.angle, distTol(t)]; });',
        '  var out = { v: 2, tl: limits, pct: r.pct, lv: mk.level, gr: mk.grade, pt: [r.points, r.total], c: [r.ok, r.near, r.bad - empty, empty],',
        '    nc: Math.max(0, Math.min(100, +(cfg.nearCredit == null ? 100 : cfg.nearCredit))), f: fields.map(function (f) { return f[0]; }),',
        '    r: codes.map(function (row) { return row.map(function (c) { return c.toString(36); }).join(\'\'); }) };',
        '  if (digits !== 8) out.digits = digits;',
        '  if (spec.pp) out.pp = spec.pp;',
        '  if (columnSource()) out.cl = columnSource();',
        '  return out;',
        '}',
        END].join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
    const file = new URL('server/apps-script/Code.gs', root);
    const code = await readFile(file, 'utf8'), a = code.indexOf(BEGIN), b = code.indexOf(END);
    if (a < 0 || b < 0) throw Error('Code.gs nav vērtēšanas bloka marķieru');
    const next = code.slice(0, a) + await block() + code.slice(b + END.length);
    if (process.argv.includes('--check')) { if (next !== code) { console.error('Code.gs vērtēšanas bloks nav aktuāls: palaid node scripts/server-grading.mjs'); process.exit(1); } console.log('Code.gs vērtēšanas bloks aktuāls'); }
    else { await writeFile(file, next); console.log('Code.gs vērtēšanas bloks atjaunots'); }
}
