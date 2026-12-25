// Results in five groups everywhere: exact, within tolerance, imprecise, errors, empty. A field that was not filled in still
// gives no points, but it is not a wrong answer: it has its own count and its own grey colour. Grading itself is unchanged.
// The frozen RouteCheck baseline is untouched; this runs after the added columns (scripts/columns-build.mjs).
import { swap } from './columns-build.mjs';

const all = (code, pairs) => pairs.reduce((text, [from, to]) => swap(text, from, to), code);
const edits = {
    'js/core/feedback.js': [
        // Code 3 is «no answer».
        ["const fbTone = code => code === 1 ? 'ok' : code === 2 ? 'near' : fbImprecise(code) ? 'imp' : code ? 'bad' : 'off';",
            "const fbEmpty = code => code === 3;\nconst fbWrong = code => code > 3 && !fbImprecise(code);\nconst fbTone = code => code === 1 ? 'ok' : code === 2 ? 'near' : fbImprecise(code) ? 'imp' : fbEmpty(code) ? 'empty' : code ? 'bad' : 'off';"],
        ["bad: cs.filter(c => c > 2 && !fbImprecise(c)).length }; })", "bad: cs.filter(fbWrong).length, empty: cs.filter(fbEmpty).length }; })"],
        ["${x.bad} kļūdas no ${x.n}\">", "${x.bad} kļūdas, ${x.empty} ${columnTr('neaizpildīti', 'empty')} no ${x.n}\">"],
        ["<i class=\"bad\" style=\"flex:${x.bad}\"></i></div></div>`", "<i class=\"bad\" style=\"flex:${x.bad}\"></i><i class=\"empty\" style=\"flex:${x.empty}\"></i></div></div>`"],
        ["const bad = miss.filter(([, c]) => c > 2 && !fbImprecise(c)).length, imp = miss.filter(([, c]) => fbImprecise(c)).length, tone = bad ? 'bad' : imp ? 'imp' : 'near';",
            "const count = test => miss.filter(([, c]) => test(c)).length, bad = count(fbWrong), imp = count(fbImprecise), near = count(c => c === 2), empty = count(fbEmpty), tone = bad ? 'bad' : imp ? 'imp' : near ? 'near' : 'empty';"],
        ["(!bad && !imp ? `<span class=\"fbx-tag near\">${uiText('pielaidē')}</span>` : '');",
            "(!bad && !imp && near ? `<span class=\"fbx-tag near\">${uiText('pielaidē')}</span>` : '') + (empty ? `<span class=\"fbx-tag empty\">${empty} ${empty === 1 ? columnTr('neaizpildīts', 'empty') : columnTr('neaizpildīti', 'empty')}</span>` : '');"],
        ["Posmi, kuros ir kļūda vai pielaide. Pārējie", "Posmi, kuros ir kļūda, pielaide vai neaizpildīts lauks. Pārējie"],
        ["tile(empty, uiText('tukši'), 'empty')", "tile(empty, columnTr('neaizpildīti', 'empty'), 'empty')"],
        ["<dt><i class=\"empty\"></i>Tukšs</dt>", "<dt><i class=\"empty\"></i>Neaizpildīts</dt>"],
        ["    const imp = fbImprecise(code);\n    return { type: imp ? 'imp' : 'bad', label: imp ? uiText('Neprecīzi') : uiText('Kļūda'), title:",
            "    const imp = fbImprecise(code);\n    if (fbEmpty(code)) return { type: 'empty', label: columnTr('Neaizpildīts', 'Empty'), title: d[0], body: d[1] };\n    return { type: imp ? 'imp' : 'bad', label: imp ? uiText('Neprecīzi') : uiText('Kļūda'), title:"]
    ],
    'js/ui/review.js': [
        ["const cellTone = (i, key, c) => c.s === 'bad' && fbImprecise(cellCode(i, key, c)) ? 'imp' : c.s;",
            "const cellTone = (i, key, c) => c.s !== 'bad' ? c.s : fbTone(cellCode(i, key, c));\n" +
            "// `assess().bad` holds everything without points; here it is split into imprecise, wrong and empty.\n" +
            "function resultSplit(result) {\n    const n = { imp: 0, bad: 0, empty: 0 };\n    result.rows.forEach((row, i) => fields.forEach(([k]) => { const tone = cellTone(i, k, row[k]); if (tone in n) n[tone]++; }));\n    return n;\n}"],
        ["    const imp = tones.flat().filter(x => x === 'imp').length;\n", "    const split = resultSplit(r);\n"],
        ["${imp} neprecīzi</span><span class=\"chip bad\">${r.bad - imp} kļūdas</span></div>`", "${split.imp} neprecīzi</span><span class=\"chip bad\">${split.bad} kļūdas</span><span class=\"chip empty\">${split.empty} ${columnTr('neaizpildīti', 'empty')}</span></div>`"],
        ["<th>Kļūdas</th>${hasTime ?", "<th>Neprecīzi</th><th>Kļūdas</th><th>${columnTr('Neaizpildīti', 'Empty')}</th>${hasTime ?"],
        ["const x = subs[i], a = all[i]; return `<tr><td>${n + 1}</td>", "const x = subs[i], a = all[i], parts = resultSplit(a); return `<tr><td>${n + 1}</td>"],
        ["<td>${a.bad}</td>${hasTime", "<td>${parts.imp}</td><td>${parts.bad}</td><td>${parts.empty}</td>${hasTime"],
        ["bad: uiText('kļūda'), off: uiText('nevērtē') };", "imp: uiText('neprecīzi'), bad: uiText('kļūda'), empty: columnTr('neaizpildīts', 'empty'), off: uiText('nevērtē') };"],
        ["c.v, c.p, st[c.s], c.pts ?? ''", "c.v, c.p, st[cellTone(i, k, c)], c.pts ?? ''"],
        ["uiText('Pielaidē'), uiText('Kļūdas'), uiText('Darba laiks')", "uiText('Pielaidē'), uiText('Neprecīzi'), uiText('Kļūdas'), columnTr('Neaizpildīti', 'Empty'), uiText('Darba laiks')"],
        ["const a = assess(s), r = [i + 1,", "const a = assess(s), parts = resultSplit(a), r = [i + 1,"],
        ["r.push(a.ok, a.near, a.bad, s.dur", "r.push(a.ok, a.near, parts.imp, parts.bad, parts.empty, s.dur"]
    ],
    'js/ui/student.js': [
        ["filter(c => c.score !== null && !String(c.v || '').trim()).length;\n        const cell = c => { const v = String(c.v || '').trim(), st = !v ? 'empty' : c.s;",
            "filter(c => c.score !== null && !String(c.v || '').trim()).length, split = resultSplit(r);\n        const cell = (c, i, k) => { const v = String(c.v || '').trim(), st = !v ? 'empty' : cellTone(i, k, c);"],
        [": cell(row[k])).join('')}</tr>`).join('');", ": cell(row[k], i, k)).join('')}</tr>`).join('');"],
        ["${tile(r.bad - empty, uiText('kļūdas'), 'bad')}${tile(empty, uiText('tukši'), 'empty')}", "${tile(split.imp, uiText('neprecīzi'), 'imp')}${tile(split.bad, uiText('kļūdas'), 'bad')}${tile(empty, columnTr('neaizpildīti', 'empty'), 'empty')}"],
        ["<span class=\"tr-key bad\"></span>kļūda <span class=\"tr-key empty\"></span>tukšs —", "<span class=\"tr-key imp\"></span>neprecīzi <span class=\"tr-key bad\"></span>kļūda <span class=\"tr-key empty\"></span>neaizpildīts —"]
    ],
    'js/locales/en.js': [
        ['"Posmi, kuros ir kļūda vai pielaide. Pārējie lauki šajos posmos — precīzi.": "Legs with errors or answers within tolerance.', '"Posmi, kuros ir kļūda, pielaide vai neaizpildīts lauks. Pārējie lauki šajos posmos — precīzi.": "Legs with errors, answers within tolerance or empty fields.'],
        ['    "Tukšs": "Blank",', '    "Tukšs": "Blank",\n    "Neaizpildīts": "Empty",\n    "neaizpildīts — zem vērtības pareizā atbilde.": "empty — the correct answer is under the value.",']
    ]
};

// Grey for «not filled in», taken from the muted text colour, so it follows the light and the dark theme.
const css = `
/* RouteMaster: imprecise and empty results are not shown as errors. */
.cell.empty,.fbx-row em.empty,.fbx-tag.empty,.chip.empty{background:color-mix(in srgb,var(--muted) 16%,var(--surface));color:var(--muted)}
.rs-compare-status.empty,.rs-reason-short.empty{color:var(--muted)}
.fbx-bar i.empty,.fbx-help i.empty{background:color-mix(in srgb,var(--muted) 45%,var(--surface));border:0}
.fbx-why.empty{border-left-color:var(--muted)}
.tr-tiles{grid-template-columns:repeat(5,minmax(76px,1fr));max-width:640px}
.tr-tile.imp b{color:var(--imp)}
.trt td.tr-imp{background:color-mix(in srgb,var(--imp) 10%,transparent)}.trt td.tr-imp .tr-v,.trt td.tr-imp small{color:var(--imp)}
.tr-key.imp{background:color-mix(in srgb,var(--imp) 40%,transparent)}
@media(max-width:600px){.tr-tiles{grid-template-columns:repeat(2,1fr)}}
`;

export async function addResultGroups(edit, dir) {
    for (const [file, pairs] of Object.entries(edits)) await edit(dir, file, code => all(code, pairs));
    await edit(dir, 'css/main.css', code => code + css);
}
