// Card columns: what the leader's table and the participant's form show (docs/CARD-COLUMNS.md).

/* ---------- Status of a column (leader) ---------- */
const COLUMN_MODES = () => ({
    grade: [columnTr('vērtē', 'graded'), columnTr('Dalībnieks aizpilda, un atbilde ietekmē rezultātu.', 'The participant fills it in and it counts.')],
    off: [columnTr('nevērtē', 'not graded'), columnTr('Dalībnieks aizpilda, bet rezultātu tas neietekmē.', 'The participant fills it in, but it does not count.')],
    given: [columnTr('dots', 'given'), columnTr('Dalībnieks redz ievadītās vērtības. Rindas bez vērtības viņš aizpilda pats, un tās nevērtē.', 'The participant sees the entered values. Rows without a value stay open and are not graded.')]
});
const columnMode = k => given[k] ? 'given' : cfg.gradeOff?.[k] ? 'off' : 'grade';
function columnModeTag(k, wide = false) {
    const mode = columnMode(k), has = columnHasValue(k), lock = !!publicTask || standalone || previewMode, label = COLUMN_MODES()[mode][0];
    const tone = mode === 'given' ? 'given' + (has ? '' : ' bad') : mode === 'off' ? 'off' : has ? 'on' : 'wait';
    const tip = lock ? columnTr('Uzdevums ir publicēts, statusu mainīt nevar', 'The task is published, the status cannot change')
        : mode === 'given' && !has ? columnTr('Kolonnā nav nevienas vērtības. Pieskaries, lai izvēlētos citu statusu', 'The column has no value. Tap to choose another status')
            : mode === 'grade' && !has ? columnTr('Vērtēs, kad ievadīsi pareizās atbildes. Pieskaries, lai mainītu statusu', 'Counts once you enter the correct answers. Tap to change the status')
                : columnTr('Pieskaries, lai mainītu statusu', 'Tap to change the status');
    // Only the chip of the table is redrawn while the leader types (data-gcol).
    return `<button type="button" class="gtag col-mode ${tone}${wide ? ' wide' : ''}" data-col-mode="${k}" ${wide ? '' : `data-gcol="${k}"`} aria-haspopup="menu" aria-label="${E(columnTr('Statuss', 'Status') + ': ' + label)}" data-tooltip="${E(tip)}" ${lock ? 'disabled' : ''}><span class="gdot"></span><span class="gtx">${E(label)}</span>${lock ? '' : '<i class="col-caret" aria-hidden="true"></i>'}</button>`;
}

/* ---------- The leader's table ---------- */
function columnHead(k, digits) {
    const c = columnDef(k), kind = columnKind(k);
    const small = kind === 'coord' ? digitLabel(digits) : { angle: columnTr('grādi', 'degrees'), distance: columnTr('metri', 'metres'), number: c?.unit || columnTr('skaitlis', 'number'), time: 'HH:MM', text: '' }[kind];
    if (c?.label) return E(columnText(c.label, 40)) + `<small>${E(small)}</small>`;
    const hint = { legend: ['objekts', 'feature'], notes: ['orientieris', 'landmark'], mark: ['kods', 'code'] }[k];
    if (hint) return SHORT_LABEL[k].replace(/<small>.*<\/small>/, `<small>${columnTr(...hint)}</small>`);
    return k === 'from' ? uiText('No') + `<small>${E(small)}</small>` : k === 'to' ? uiText('Uz') + `<small>${E(small)}</small>` : SHORT_LABEL[k] || E(k);
}
// The least widths in pixels: a column is never narrower than its status chip or its entry. The standard card fits a 1280 px screen.
const COLUMN_WIDTH = { coord: 112, angle: 93, distance: 93, number: 93, time: 93, text: 93 };
const columnWidth = k => COLUMN_WIDTH[columnKind(k)] + (columnKind(k) === 'coord' ? Math.max(0, coordinateDigits(cfg.coordDigits) - 8) * 10 : 0);
const columnTableWidth = locked => 98 + fields.reduce((sum, [k]) => sum + columnWidth(k), 0) + (locked ? 0 : 112);
// Text columns have no width of their own: on a wide screen they take the space that is left.
function columnGroup(locked) {
    const col = px => `<col style="width:${px}px">`;
    return `<colgroup>${col(98)}${fields.map(([k]) => columnKind(k) === 'text' ? '<col>' : col(columnWidth(k))).join('')}${locked ? '' : col(112)}</colgroup>`;
}

/* ---------- The participant's form ---------- */
// A coordinate column has room for every digit and is not shared out evenly: beside the map the last digit was cut off.
const columnFormCoordinate = t => 40 + coordinateDigits(t.digits) * 11;
const columnFormWidth = t => 136 + fields.reduce((sum, [k]) => sum + (columnKind(k) === 'coord' ? columnFormCoordinate(t) : 104), 0);
const columnFormGroup = t => `<colgroup><col style="width:136px">${fields.map(([k]) => columnKind(k) === 'coord' ? `<col style="width:${columnFormCoordinate(t)}px">` : '<col>').join('')}</colgroup>`;
// Short fields stand in pairs, as on the standard card; text takes the whole line.
function columnLegFields(fieldHtml) {
    const out = [], short = k => columnKind(k) !== 'text';
    for (let i = 0; i < fields.length; i++) {
        const k = fields[i][0], next = fields[i + 1]?.[0];
        if (next && short(k) && short(next) && (columnKind(k) === 'coord') === (columnKind(next) === 'coord')) { out.push(`<div class="pair">${fieldHtml(k)}${fieldHtml(next)}</div>`); i++; }
        else out.push(fieldHtml(k));
    }
    return out.join('');
}
// The phone card shows every column. A given column stays visible too: its values are part of the task.
function columnCardCols(t = task()) {
    const digits = digitLabel(coordinateDigits(t.digits)), ids = fields.map(([k]) => k);
    const names = { from: uiText('Koordinātes no'), to: uiText('Koordinātes uz'), angle: uiText('Direkcijas leņķis'), distance: uiText('Attālums'), legend: uiText('Leģenda'), notes: uiText('Piezīmes'), mark: uiText('Marķējums') };
    const hints = { angle: uiText('grādi, 0–360'), distance: uiText('metri dabā'), legend: uiText('par nākamo punktu'), notes: uiText('par nākamo punktu'), mark: uiText('kods nākamajā punktā') };
    // On a phone the two coordinate columns are one list of points, unless the leader named them.
    const points = !learnerDesktopLayout() && ids.includes('from') && ids.includes('to') && !columnDef('from')?.label && !columnDef('to')?.label;
    const out = [];
    for (const [k, label] of fields) {
        const kind = columnKind(k), own = columnDef(k)?.label;
        if (points && (k === 'from' || k === 'to')) {
            if (!out.some(c => c.k === 'pt')) out.push({ k: 'pt', label: uiText('Koordinātes'), hint: digits });
        } else out.push({ k, label: own ? label : names[k] || label, hint: kind === 'coord' ? digits : own ? { angle: hints.angle, distance: hints.distance }[kind] || (kind === 'time' ? 'HH:MM' : '') : hints[k] || '' });
    }
    return out;
}
const columnShort = c => c.k !== 'pt' && columnDef(c.k)?.label ? (label => label.length > 12 ? label.slice(0, 11).trimEnd() + '…' : label)(columnDef(c.k).label) : COL_SHORT[c.k] || c.label;
function columnGivenNote(t, k) {
    const ids = k === 'pt' ? ['from', 'to'] : [k], cells = ids.flatMap(id => Array.from({ length: t.n }, (_, i) => cellGiven(t, id, i)));
    if (!cells.some(Boolean)) return '';
    return `<small class="col-note">${E(cells.every(Boolean) ? uiText('Dots uzdevumā') : columnTr('Daļa dota, pārējo aizpildiet', 'Partly given, fill in the rest'))}</small>`;
}

/* ---------- Trial and results ---------- */
// The leader's trial of the participant's view needs an answer in every added column.
const columnExamples = i => Object.fromEntries((columnSource() || []).filter(c => !isStandardColumn(c.id)).map(c => [c.id,
    { coord: sampleRefs(cfg.coordDigits)[i % 8]?.from || '', angle: String(40 + i * 15), distance: String(200 + i * 50), number: String(5 + i), time: `10:${String((i * 5) % 60).padStart(2, '0')}`, text: columnTr('paraugs', 'sample') }[c.type]]));
// A result opened later, without the task, still names its columns. Only the newest thirty tasks are kept.
const TASK_COLUMNS_KEY = 'routemaster:routewrite:v1:task-columns';
function readTaskColumns() { try { const list = JSON.parse(localStorage.getItem(TASK_COLUMNS_KEY)); return Array.isArray(list) ? list : []; } catch { return []; } }
function rememberTaskColumns(t) {
    if (!t?.cols || !t.id || previewMode || !standalone) return;
    try { localStorage.setItem(TASK_COLUMNS_KEY, JSON.stringify([...readTaskColumns().filter(x => x?.id !== t.id), { id: t.id, cols: t.cols }].slice(-30))); } catch { }
}
function savedTaskColumns(id) { try { return cleanColumns(readTaskColumns().find(x => x?.id === id)?.cols); } catch { return null; } }
