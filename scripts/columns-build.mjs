// Card columns (docs/CARD-COLUMNS.md): connects apps/columns/ to a copy of the frozen RouteCheck source.
// Every anchor must be found exactly as often as stated; a changed source stops the build.
export function swap(code, from, to, count = 1) {
    if (code.split(from).length !== count + 1) throw Error('Column anchor changed (' + (code.split(from).length - 1) + '×): ' + from.slice(0, 120));
    return code.replaceAll(from, () => to);
}
const all = (code, pairs) => pairs.reduce((text, [from, to, count]) => swap(text, from, to, count), code);

// Used for the Apps Script server too (scripts/server-grading.mjs), so both sides grade added columns the same way.
export const gradingEdits = {
    'js/core/state.js': code => swap(code, "const isCoordinateField = key => key === 'from' || key === 'to';", "const isCoordinateField = key => columnKind(key) === 'coord';"),
    'js/core/grading.js': code => all(code, [
        ["p = String(r[k] ?? ''), t = toler(r); if (given[k]", "p = String(r[k] ?? ''), t = columnToler(k, toler(r)), kind = columnKind(k); if (given[k]"],
        ["why: given[k] ? uiText('Dots uzdevumā')", "why: given[k] && p.trim() ? uiText('Dots uzdevumā')"],
        ["let exact = false, ok = false, why = ''; if (isCoordinateField(k)) {", "if (kind === 'number' || kind === 'time') return evaluateMeasure(kind, k, v, p); let exact = false, ok = false, why = ''; if (isCoordinateField(k)) {"],
        ["else if (k === 'angle' || k === 'distance') {", "else if (kind === 'angle' || kind === 'distance') {"],
        ["(k === 'angle' && (vN > 360 || pN > 360))", "(kind === 'angle' && (vN > 360 || pN > 360))"],
        ["    if (k === 'angle')\n        d = ", "    if (kind === 'angle')\n        d = "],
        ["const lim = k === 'angle' ? t.angle", "const lim = kind === 'angle' ? t.angle"],
        ["${k === 'angle' ? '°' : ' m'} · ±${lim}${k === 'angle' ? '°' : ' m'}", "${kind === 'angle' ? '°' : ' m'} · ±${lim}${kind === 'angle' ? '°' : ' m'}"]
    ]),
    'js/core/feedback.js': code => all(code, [
        ["const fbKind = k => k === 'from' || k === 'to' ? 'coord' : k === 'angle' || k === 'distance' ? k : '';", "const fbKind = k => { const kind = columnKind(k); return kind === 'text' ? '' : kind; };"],
        ["    const kind = fbKind(k);\n    if (!kind) return 9;", "    const kind = fbKind(k);\n    if (!kind) return 9;\n    t = columnToler(k, t);\n    if (kind === 'number' || kind === 'time') return measureCode(kind, k, v, p);"],
        ["const other = String(row?.[k === 'from' ? 'to' : 'from']?.p ?? '').trim();", "const other = isStandardColumn(k) ? String(row?.[k === 'from' ? 'to' : 'from']?.p ?? '').trim() : '';"]
    ])
};

const PAIRS = `<div class="pair">\${fieldHtml('from')}\${fieldHtml('to')}</div><div class="pair">\${fieldHtml('angle')}\${fieldHtml('distance')}</div>\${fieldHtml('legend')}\${fieldHtml('notes')}\${fieldHtml('mark')}`;
const uiEdits = {
    'js/core/state.js': code => all(gradingEdits['js/core/state.js'](code), [
        ["const fields = [['from',", "const fields = columnFields([['from',"],
        ["['mark', uiText('Marķējums punktā')]];", "['mark', uiText('Marķējums punktā')]]);"]
    ]),
    'js/core/grading.js': gradingEdits['js/core/grading.js'],
    'js/core/feedback.js': code => all(gradingEdits['js/core/feedback.js'](code), [
        ["    distance: [uiText('novirze līdz 10 %')", "    number: Array(4).fill(columnTr('cita vērtība', 'another value')), time: Array(4).fill(columnTr('cits laiks', 'another time')),\n    distance: [uiText('novirze līdz 10 %')"],
        ["function fbText(code, k, limits, digits = 8) {\n    const kind = fbKind(k), tolerance = k === 'angle' ?", "function fbText(code, k, limits, digits = 8) {\n    limits = limits && columnLimits(k, limits);\n    const kind = fbKind(k), tolerance = kind === 'angle' ?"],
        ["(kind === 'angle' || kind === 'distance') && Number.isFinite(tolerance)", "['angle', 'distance', 'number', 'time'].includes(kind) && Number.isFinite(tolerance)"],
        ["        const unit = kind === 'angle' ? '°' : ' m';\n        return uiText`Ārpus pielaides ±${fmtNum(tolerance)}${unit} (", "        const unit = columnUnit(k);\n        if (code === 5 && (kind === 'number' || kind === 'time')) return columnTr('Neliela novirze, ārpus pielaides ±', 'Slightly outside the tolerance ±') + fmtNum(tolerance) + unit;\n        return uiText`Ārpus pielaides ±${fmtNum(tolerance)}${unit} ("],
        // The result names its own columns: the participant opens it later, without the card.
        [", f: fields.map(([k]) => k), ...(pp ?", ", f: fields.map(([k]) => k), ...(columnSource() ? { cl: cp(columnSource()) } : {}), ...(pp ?"],
        ["function feedbackBody(o) {", "function feedbackBody(o) { return withColumns(resultColumns(o), () => feedbackContent(o)); }\nfunction resultColumns(o) {\n    try { return cleanColumns(o.cl) || (!previewMode && standalone ? savedTaskColumns(completionView?.id) : null); } catch { return null; }\n}\nfunction feedbackContent(o) {"],
        ["const lbl = k => k === 'angle' ? uiText('Direkcijas leņķis') : (fields", "const lbl = k => k === 'angle' && !columnDef(k)?.label ? uiText('Direkcijas leņķis') : (fields"],
        ["grid.flat().filter(([, c]) => fbImprecise(c)).length;\n    const n", "grid.flat().filter(([, c]) => fbImprecise(c)).length;\n    const n"]
    ]),
    'js/core/tasks.js': code => all(code, [
        ["a[0].from = a[0].from.replace", "a[0].from = String(a[0].from ?? '').replace"],
        ["graded: cp(graded), given: cp(given), strict", "graded: columnFlags(graded), given: columnFlags(given), strict"],
        ["...(coordinateDigits(cfg.coordDigits) !== 8 ?", "...(cleanColumns(cfg.columns) ? { cols: taskColumns(cleanColumns(cfg.columns)) } : {}), ...(coordinateDigits(cfg.coordDigits) !== 8 ?"]
    ]),
    'js/core/validate.js': code => all(code, [
        ["    if (k === 'angle') return cleanNumber(v, 6);\n    if (k === 'distance') return cleanNumber(v, 8);", "    const kind = columnKind(k);\n    if (kind === 'angle') return cleanNumber(v, 6);\n    if (kind === 'distance') return cleanNumber(v, 8);\n    if (kind === 'number' || kind === 'time') return columnSanitize(kind, v);"],
        ["slice(0, TEXT_MAX[k] || 200)", "slice(0, columnMax(k) || 200)"],
        // A row without a given value is open for the participant and its entry is checked like any other.
        ["    if (t.given[k]) return '';\n    v = ", "    if (t.given[k] && (t.values || []).some(row => String(row?.[k] ?? '') === String(v ?? ''))) return '';\n    const kind = columnKind(k);\n    v = "],
        ["    if (k === 'angle') return isNum(v, 360)", "    if (kind === 'number' || kind === 'time') return columnFieldError(kind, v);\n    if (kind === 'angle') return isNum(v, 360)"],
        ["    if (k === 'distance') return isNum(v, 100000)", "    if (kind === 'distance') return isNum(v, 100000)"],
        ["if (TEXT_MAX[k] && v.length > TEXT_MAX[k]) return uiText`Ne vairāk kā ${TEXT_MAX[k]} zīmes`;", "if (columnMax(k) && v.length > columnMax(k)) return uiText`Ne vairāk kā ${columnMax(k)} zīmes`;"]
    ]),
    'js/core/field-limits.js': code => all(code, [
        ["    const [field] = answerLocation(k, j, t);\n    return !t.given[field] && hasFieldLimits(t);", "    const [field, leg] = answerLocation(k, j, t);\n    return !cellGiven(t, field, leg) && hasFieldLimits(t);"],
        ["if (t.given[answerLocation(k, j, t)[0]]) return;", "if (cellGiven(t, ...answerLocation(k, j, t))) return;"],
        ["        const number = Number(text.replace(',', '.'));", "        const number = Number(text.replace(',', '.'));"],
        ["    if (field === 'angle' || field === 'distance') {", "    const kind = columnKind(field);\n    if (kind === 'number') return numberValue(text);\n    if (kind === 'time') return timeValue(text);\n    if (kind === 'angle' || kind === 'distance') {"],
        ["return field === 'angle' ? number % 360", "return kind === 'angle' ? number % 360"],
        // Points share one counter («point:S»); an added coordinate column is not a route point.
        ["    return isCoordinateField(field)\n", "    return (field === 'from' || field === 'to')\n"]
    ]),
    'js/core/security.js': code => all(code, [
        ["d.answers.some(a => fields.some(([k]) => !t.given?.[k] && String(a?.[k] ?? '').trim()))", "d.answers.some((a, i) => withColumns(t.cols, () => fields.some(([k]) => !cellGiven(t, k, i) && String(a?.[k] ?? '').trim())))"]
    ]),
    'js/core/submissions.js': code => all(code, [
        ["    const digits = coordinateDigits(cfg.coordDigits);\n    const has", "    validateColumns();\n    const digits = coordinateDigits(cfg.coordDigits);\n    const has"],
        ["slice(0, 200))), events, act:", "slice(0, 200))), ...columnKeys(), events, act:"],
        ["payload.a.length === legs && payload.a.every(", "payload.a.length === legs && columnKeysMatch(payload) && payload.a.every("]
    ]),
    'js/core/insights.js': code => swap(code, "x.k === 'distance'", "columnKind(x.k) === 'distance'"),
    'js/ui/common.js': code => all(code, [
        [": k === 'angle' || k === 'distance' ? 'inputmode=\"decimal\" enterkeyhint=\"next\"'", ": ['angle', 'distance'].includes(columnKind(k)) || (columnKind(k) === 'number' && !columnDef(k)?.neg) ? 'inputmode=\"decimal\" enterkeyhint=\"next\"' : columnKind(k) === 'time' ? 'inputmode=\"numeric\" enterkeyhint=\"next\"'"],
        ['<colgroup><col style="width:5%"><col style="width:15%"><col style="width:15%"><col style="width:11%"><col style="width:11%"><col style="width:15%"><col style="width:14%"><col style="width:14%"></colgroup>', '${columnSource() ? \'\' : \'<colgroup><col style="width:5%"><col style="width:15%"><col style="width:15%"><col style="width:11%"><col style="width:11%"><col style="width:15%"><col style="width:14%"><col style="width:14%"></colgroup>\'}']
    ]),
    'js/ui/student.js': code => all(code, [
        // «Given» is decided per row; the value of a given row is shown everywhere the column is shown.
        ["const need = t.given[k] ?", "const isGiven = cellGiven(t, k, step), need = isGiven ?"],
        ["const max = TEXT_MAX[k] ? `maxlength=\"${TEXT_MAX[k]}\"` : k === 'angle' ? 'maxlength=\"6\"' : k === 'distance' ? 'maxlength=\"8\"' : '';", "const max = columnMax(k) ? `maxlength=\"${columnMax(k)}\"` : '';"],
        ["const lab = k === 'distance' && t.sc ?", "const lab = k === 'distance' && t.sc && !columnDef(k)?.label ?"],
        ["k === 'distance' && !t.given[k] && !ro", "k === 'distance' && !isGiven && !ro"],
        ["k === 'angle' ? uiText('grādi, piem. 126') : k === 'distance' ? uiText('metri, piem. 350') : '';", "k === 'angle' ? uiText('grādi, piem. 126') : k === 'distance' ? uiText('metri, piem. 350') : columnPlaceholder(k, digits);"],
        ["        const control = t.given[k]\n", "        const control = isGiven\n"],
        [PAIRS, "${columnLegFields(fieldHtml)}"],
        ["    if (t.given.from || (!t.given.to", "    const fromGiven = cellGiven(t, 'from', j), toGiven = cellGiven(t, 'to', j - 1);\n    if (fromGiven !== toGiven) return fromGiven ? ['to', j - 1] : ['from', j];\n    if (!fromGiven && (!answers[j]?.from"],
        [" && !answers[j]?.from && answers[j - 1]?.to)) return ['to', j - 1];", " && answers[j - 1]?.to)) return ['to', j - 1];"],
        ["if (!row || t.given[field]) return;", "if (!row || cellGiven(t, field, leg)) return;"],
        ["if (!row || t.given[field] || (leg === i", "if (!row || cellGiven(t, field, leg) || (leg === i"],
        ["['angle', 'distance'].includes(k) ? seg(j, n)", "!isStandardColumn(k) || ['angle', 'distance', 'from', 'to'].includes(k) ? seg(j, n)"],
        ["f = k === 'pt' ? pointField(j, t)[0] : k, coord = f === 'from' || f === 'to', ro = timeUp() || t.given[f] ?", "[f, leg] = k === 'pt' ? pointField(j, t) : [k, j], coord = isCoordinateField(f), isGiven = cellGiven(t, f, leg), ro = timeUp() || isGiven ?"],
        ["const max = TEXT_MAX[f] ? `maxlength=\"${TEXT_MAX[f]}\"` : f === 'angle' ? 'maxlength=\"6\"' : f === 'distance' ? 'maxlength=\"8\"' : '';", "const max = columnMax(f) ? `maxlength=\"${columnMax(f)}\"` : '';"],
        ["`${k === 'from' ? uiText('Koordinātes no') : uiText('Koordinātes uz')}, ${seg(j, t.n, t.pts)}`", "`${fields.find(([id]) => id === k)?.[1]}, ${seg(j, t.n, t.pts)}`"],
        [": f === 'angle' ? uiText('grādi') : f === 'distance' ? uiText('metri') : '';\n    const control = t.given[f]\n", ": columnPlaceholder(f, digits);\n    const control = isGiven\n"],
        ["readonly`, placeholder, digits)\n        : answerInput(k, j, f,", "readonly data-given-cell`, placeholder, digits)\n        : answerInput(k, j, f,"],
        ["<span>${E(COL_SHORT[c.k])}</span>", "<span>${E(columnShort(c))}</span>"],
        ["<th scope=\"col\">${E(label)}${t.given[k] ? `<small>${E(uiText('Dots uzdevumā'))}</small>` : ''}</th>", "<th scope=\"col\">${E(label)}${columnGivenNote(t, k)}</th>"],
        ["`<td>${t.given[k] ? `<span class=\"muted\">${E(row[k] ?? '')}</span>` : cellInput(k, i)}</td>`", "`<td>${cellGiven(t, k, i) ? `<span class=\"cell-given\">${E(row[k] ?? '')}</span>` : cellInput(k, i)}</td>`"],
        ["<table class=\"cf-table\">", "<table class=\"cf-table\" style=\"min-width:${columnFormWidth(t)}px\">${columnFormGroup(t)}"],
        ["<span class=\"muted\">${E(c.hint)}</span></div>${Array", "<span class=\"muted\">${E(c.hint)}</span>${columnGivenNote(t, c.k)}</div>${Array"],
        ["    if (t.given[k]) return E(value);", "    if (cellGiven(t, ...answerLocation(k, j, t))) return E(value);"]
    ]).replace(/function cardCols\(t = task\(\)\) \{[\s\S]*?\n\}\n/, () => 'const cardCols = (t = task()) => columnCardCols(t);\n'),
    'js/ui/review.js': code => all(code, [
        ["if (key === 'angle') {", "if (columnKind(key) === 'angle') {"],
        ["if (key === 'distance' && pN > 0) {", "if (columnKind(key) === 'distance' && pN > 0) {"],
        ["<th>Posms</th>${fields.map(([k, l]) => `<th>${l}</th>`)", "<th>Posms</th>${fields.map(([k, l]) => `<th>${E(l)}</th>`)"]
    ]),
    'js/ui/instructor.js': code => all(code, [
        ["<colgroup><col style=\"width:10%\"><col style=\"width:14%\"><col style=\"width:14%\"><col style=\"width:9%\"><col style=\"width:9%\"><col style=\"width:16%\"><col style=\"width:11%\"><col style=\"width:10%\">${L ? '' : '<col style=\"width:112px\">'}</colgroup>", "${columnGroup(L)}"],
        ["`<th><span class=\"eh-l\">${k === 'from' ? uiText`No<small>${digitLabel(digits)}</small>` : k === 'to' ? uiText`Uz<small>${digitLabel(digits)}</small>` : SHORT_LABEL[k]}</span>${gtag(k)}</th>`", "`<th><span class=\"eh-l\">${columnHead(k, digits)}</span>${gtag(k)}</th>`"],
        ["isCoordinateField(k) ? digitLabel(digits) : '', digits)}</td>`", "isCoordinateField(k) ? digitLabel(digits) : columnKind(k) === 'time' ? 'HH:MM' : '', digits)}</td>`"],
        ["<table class=\"editor${editorTable ? ' editor-table' : ''}\">", "<table class=\"editor${editorTable ? ' editor-table' : ''}\" style=\"--columns-width:${columnTableWidth(L)}px\">"],
        ["${layout}<div class=\"scroll editor-scroll\"", "${columnPanel()}${layout}<div class=\"scroll editor-scroll\""],
        ["Ar „vērtē” / „nevērtē” vari ieslēgt vai izslēgt attiecīgā lauka vērtēšanu. Tukšas šūnas netiek vērtētas.", "Pie kolonnas nosaukuma izvēlies „vērtē”, „nevērtē” vai „dots”. Dotajā kolonnā dalībnieks redz ievadītās vērtības, bet tukšās rindas aizpilda pats. Tukšas šūnas netiek vērtētas."],
        ["<th>Lauks</th><th>Vērtē</th><th>Dot izglītojamajam aizpildītu</th>", "<th>Lauks</th><th>Statuss</th>"],
        ["<td>${gtag(k, true)}</td><td><input type=\"checkbox\" data-given=\"${k}\" ${given[k] ? 'checked' : ''} ${isLocked() ? 'disabled' : ''} aria-label=\"Dot: ${E(l)}\"></td></tr>", "<td>${gtag(k, true)}</td></tr>"],
        ["Dotais lauks tiek ievietots uzdevuma QR, un izglītojamais to redz jau aizpildītu.</p>", "Dotā lauka vērtības izglītojamais redz jau aizpildītas; rindas bez vērtības viņš aizpilda pats. Kolonnas pievieno, pārdēvē un pārkārto sadaļā „Maršruta kartīte”.</p>${btn(columnTr('Kolonnas un veidnes', 'Columns and templates'), 'columnsOpen', '', 'sm mt-s')}"]
    ]).replace(/function gtag\(k, wide = false\) \{[\s\S]*?\n\}\n/, () => 'const gtag = (k, wide = false) => columnModeTag(k, wide);\n'),
    'js/app.js': code => all(code, [
        ["if (isCoordinateField(d.k)) t.value = sanitizeField(d.k, t.value, coordinateDigits(cfg.coordDigits));", "if (isCoordinateField(d.k) || ['number', 'time'].includes(columnKind(d.k))) t.value = sanitizeField(d.k, t.value, coordinateDigits(cfg.coordDigits));"],
        ["    if (t.pts !== undefined) t.pts =", "    try { const cols = cleanColumns(t.cols); if (cols) t.cols = cols; else delete t.cols; rememberTaskColumns(t); }\n    catch { throw Error(uiText('Nederīgs uzdevuma kods.')); }\n    if (t.pts !== undefined) t.pts ="],
        ["    given = { ...defaultGiven(), ...t.given };\n    cfg.coordDigits", "    if (t.cols) cfg.columns = cp(t.cols); else delete cfg.columns;\n    given = { ...defaultGiven(), ...t.given };\n    cfg.coordDigits"],
        ["({ ...examples[i % examples.length], ...(t.values[i] || {}) })", "({ ...examples[i % examples.length], ...columnExamples(i), ...(t.values[i] || {}) })"]
    ])
};

const EN_CHANGED = [
    ['Ar „vērtē” / „nevērtē” vari ieslēgt vai izslēgt attiecīgā lauka vērtēšanu. Tukšas šūnas netiek vērtētas.', 'Pie kolonnas nosaukuma izvēlies „vērtē”, „nevērtē” vai „dots”. Dotajā kolonnā dalībnieks redz ievadītās vērtības, bet tukšās rindas aizpilda pats. Tukšas šūnas netiek vērtētas.'],
    ['Use the grading buttons to select which fields count.', 'Choose “graded”, “not graded” or “given” next to the column name. In a given column the participant sees the entered values and fills in the empty rows.'],
    ['Dotais lauks tiek ievietots uzdevuma QR, un izglītojamais to redz jau aizpildītu.', 'Dotā lauka vērtības izglītojamais redz jau aizpildītas; rindas bez vērtības viņš aizpilda pats. Kolonnas pievieno, pārdēvē un pārkārto sadaļā „Maršruta kartīte”.'],
    ['Pre-filled fields are included in the task QR and shown to the learner.', 'The participant sees the values of a given field and fills in the rows without a value. Add, rename and reorder columns on the “Route card” page.']
];
uiEdits['js/locales/en.js'] = code => all(code, EN_CHANGED);

export async function addColumns(edit, copy, dir, { version, instructor }) {
    for (const [file, change] of Object.entries(uiEdits)) await edit(dir, file, change);
    await copy('apps/columns/columns.js', 'js/core/columns.js');
    await copy('apps/columns/view.js', 'js/ui/columns-view.js');
    await copy('apps/columns/columns.css', 'css/columns.css');
    if (instructor) await copy('apps/columns/editor.js', 'js/ui/columns-editor.js');
    await edit(dir, 'index.html', html => {
        const tag = file => '<script src="' + file + '?v=' + version + '"></script>';
        const place = (file, make) => { const found = html.match(new RegExp('<script src="' + file + '[^"]*"></script>', 'g')); if (found?.length !== 1) throw Error('Column script anchor changed: ' + file); html = html.replace(found[0], () => make(found[0])); };
        place('js/core/state.js', old => tag('js/core/columns.js') + '\n' + old);
        place('js/ui/student.js', old => old + '\n' + tag('js/ui/columns-view.js') + (instructor ? '\n' + tag('js/ui/columns-editor.js') : ''));
        return swap(html, '</head>', '<link rel="stylesheet" href="css/columns.css?v=' + version + '"></head>');
    });
}
