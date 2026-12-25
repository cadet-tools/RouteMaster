// Card columns (docs/CARD-COLUMNS.md). A column has three separate parts:
//   id    — the key in refs/answers/given/graded/points; it never changes, so renaming cannot break saved data;
//   type  — the mathematical meaning (how the value is entered, checked and graded);
//   label — only what people read.
// A card without `cfg.columns` (and a task without `cols`) has the seven standard columns and works as before.
const STANDARD_COLUMNS = Object.freeze({ from: 'coord', to: 'coord', angle: 'angle', distance: 'distance', legend: 'text', notes: 'text', mark: 'text' });
const STANDARD_IDS = Object.freeze(Object.keys(STANDARD_COLUMNS));
const COLUMN_TYPES = ['coord', 'angle', 'distance', 'number', 'time', 'text'];
const COLUMN_ID = /^c[a-z0-9]{3,10}$/, MAX_COLUMNS = 14;
// Labels are put into HTML, attributes and CSV: characters with a meaning there are replaced by look-alikes.
const columnText = (value, max) => String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/</g, '‹').replace(/>/g, '›').replace(/&/g, '＆').replace(/"/g, '”').replace(/\s+/g, ' ').trim().slice(0, max);
const columnTr = (lv, en) => uiLanguage === 'en' ? en : lv;
const isStandardColumn = id => Object.hasOwn(STANDARD_COLUMNS, id);

// Returns the checked list; null = the standard seven; throws on anything else.
function cleanColumns(list) {
    if (list === undefined || list === null) return null;
    if (!Array.isArray(list) || !list.length || list.length > MAX_COLUMNS) throw Error('columns');
    const seen = new Set(), out = list.map(item => {
        const id = item?.id, own = typeof id === 'string' && isStandardColumn(id);
        if (typeof id !== 'string' || seen.has(id) || !(own || COLUMN_ID.test(id))) throw Error('columns');
        seen.add(id);
        const label = columnText(item.label, 40);
        if (own) return { id, ...(label ? { label } : {}) };
        if (!label || !COLUMN_TYPES.includes(item.type)) throw Error('columns');
        const tol = Number(item.tol), unit = item.type === 'number' ? columnText(item.unit, 8) : '';
        return { id, label, type: item.type, ...(item.type !== 'text' && Number.isFinite(tol) && tol > 0 ? { tol: Math.min(tol, 1e6) } : {}),
            ...(unit ? { unit } : {}), ...(item.type === 'number' && item.neg ? { neg: 1 } : {}) };
    });
    return out.length === STANDARD_IDS.length && out.every((c, i) => c.id === STANDARD_IDS[i] && !c.label) ? null : out;
}
// The participant's task gets the columns without the tolerances.
const taskColumns = list => list.map(({ tol, ...column }) => column);

// Result views name the columns of that result, not of the card open at the moment.
let columnOverride;
function withColumns(list, action) {
    const before = columnOverride;
    columnOverride = Array.isArray(list) ? list : before;
    try { return action(); } finally { columnOverride = before; }
}
function columnSource() {
    if (columnOverride) return columnOverride;
    // While the scripts are loading the state variables do not exist yet: the standard columns are used.
    try {
        const list = (standalone || previewMode) && publicTask ? publicTask.cols : cfg.columns;
        return Array.isArray(list) && list.length ? list : null;
    } catch { return null; }
}
const columnDef = id => columnSource()?.find(c => c.id === id) || null;
const columnKind = id => STANDARD_COLUMNS[id] || columnDef(id)?.type || 'text';
const columnUnit = id => { const c = columnDef(id), kind = columnKind(id); return kind === 'angle' ? '°' : kind === 'distance' ? ' m' : kind === 'time' ? ' min' : c?.unit ? ' ' + c.unit : ''; };

// `fields` stays the [id, label] list all modules use; it always describes the open card or task.
const columnFieldCache = new WeakMap();
function columnFields(standard) {
    const names = Object.fromEntries(standard);
    const list = () => {
        const own = columnSource();
        if (!own) return standard;
        let made = columnFieldCache.get(own);
        if (!made) columnFieldCache.set(own, made = own.map(c => [c.id, columnText(c.label, 40) + (c.unit ? ` (${columnText(c.unit, 8)})` : '') || names[c.id] || c.id]));
        return made;
    };
    return new Proxy(standard, { get: (_, key) => { const now = list(), value = now[key]; return typeof value === 'function' ? value.bind(now) : value; }, set: () => false });
}

// Tolerances: standard columns use the card's settings, an added column has its own.
function columnToler(k, t) {
    if (!t || STANDARD_COLUMNS[k]) return t;
    const tol = Math.max(0, +columnDef(k)?.tol || 0);
    return { ...t, x: tol, y: tol, angle: tol, dmode: 'meters', meters: tol };
}
const columnLimits = (k, limits) => { if (STANDARD_COLUMNS[k] || !columnDef(k)) return limits; const tol = columnDef(k).tol || 0; return [tol, tol, tol, tol]; };

const NUMBER_RULE = /^[-−+]?\d+(?:[.,]\d+)?$/;
const numberValue = v => { const s = String(v ?? '').trim(); return NUMBER_RULE.test(s) ? Number(s.replace('−', '-').replace(',', '.')) : NaN; };
const timeValue = v => { const m = String(v ?? '').trim().match(/^(\d{1,2}):?(\d{2})$/); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : NaN; };
// Difference of two values of a number or time column (a clock wraps at midnight); NaN if either cannot be read.
function columnDelta(kind, v, p) {
    if (kind === 'number') return Math.round((numberValue(v) - numberValue(p)) * 1e6) / 1e6;
    const d = timeValue(v) - timeValue(p);
    return ((d + 2160) % 1440) - 720;
}
function evaluateMeasure(kind, k, v, p) {
    const d = columnDelta(kind, v, p), lim = Math.max(0, +columnDef(k)?.tol || 0), unit = columnUnit(k);
    if (!Number.isFinite(d)) return { s: 'bad', p, v, why: uiText('Nederīga vērtība'), score: 0 };
    const ok = Math.abs(d) <= lim + 1e-9;
    return { s: d === 0 ? 'ok' : ok ? 'near' : 'bad', p, v, why: d === 0 ? uiText('Precīzi') : `Δ ${signed(d)}${unit} · ±${lim}${unit}`, score: ok ? 1 : 0 };
}
// Result codes of number and time columns: 4 unreadable, 5 slightly outside the tolerance (imprecise), 8 far off.
function measureCode(kind, k, v, p) {
    const d = Math.abs(columnDelta(kind, v, p)), tol = Math.max(0, +columnDef(k)?.tol || 0);
    return !Number.isFinite(d) ? 4 : tol && d <= 3 * tol ? 5 : 8;
}

// «Given» belongs to a cell: the column is marked, and this row has a value. Rows without a value stay open for the participant.
const cellGiven = (t, k, i) => !!t?.given?.[k] && String(t.values?.[i]?.[k] ?? '').trim() !== '';
const columnGivenAll = (t, k) => !!t?.given?.[k] && Array.from({ length: t.n }, (_, i) => cellGiven(t, k, i)).every(Boolean);
const columnFlags = flags => columnSource() ? Object.fromEntries(fields.map(([k]) => [k, !!flags[k]])) : cp(flags);
const columnHasValue = k => refs.some(r => String(r?.[k] ?? '').trim() !== '');

// Entry rules for added kinds; undefined = the rules of RouteCheck apply.
function columnSanitize(kind, v) {
    const text = String(v);
    if (kind === 'number') {
        const sign = /^\s*[-−]/.test(text) ? '-' : '';
        return sign + cleanNumber(text, 10);
    }
    if (kind === 'time') {
        const s = text.replace(/[.,]/g, ':').replace(/[^\d:]/g, '');
        if (!s.includes(':')) return s.length > 3 ? s.slice(0, 2) + ':' + s.slice(2, 4) : s;
        const [h, ...rest] = s.split(':');
        return h.slice(-2) + ':' + rest.join('').slice(0, 2);
    }
}
function columnFieldError(kind, v) {
    if (kind === 'number') return Number.isFinite(numberValue(v)) ? '' : columnTr('Ievadi skaitli', 'Enter a number');
    if (kind === 'time') return Number.isFinite(timeValue(v)) ? '' : columnTr('Ievadi laiku kā stundas:minūtes, piem. 14:30', 'Enter the time as hours:minutes, e.g. 14:30');
}
const columnPlaceholder = (k, digits) => ({ coord: () => digitLabel(digits), angle: () => columnTr('grādi', 'degrees'), distance: () => columnTr('metri', 'metres'), number: () => columnDef(k)?.unit || columnTr('skaitlis', 'number'), time: () => 'HH:MM', text: () => '' })[columnKind(k)]();
const columnMax = k => { const kind = columnKind(k); return { angle: 6, distance: 8, number: 11, time: 5 }[kind] || (kind === 'text' ? TEXT_MAX[k] || 120 : 0); };

// Publishing: every correct answer has the form of its column, and a «given» column has at least one value.
function validateColumns() {
    for (const [k, label] of fields) if (given[k] && !columnHasValue(k)) throw Error(columnTr(`Kolonnai „${label}” ir statuss „dots”, bet tajā nav nevienas vērtības. Ievadi vismaz vienu vērtību vai izvēlies „vērtē” vai „nevērtē”.`, `The column “${label}” is “given” but has no value. Enter at least one value or choose “graded” or “not graded”.`));
    const digits = coordinateDigits(cfg.coordDigits);
    refs.forEach((r, i) => fields.forEach(([k, label]) => {
        const v = String(r[k] ?? '').trim(), kind = columnKind(k);
        if (isStandardColumn(k) || !v) return;
        const bad = kind === 'coord' ? !validCoordinate(v, digits) : kind === 'angle' ? !isNum(v, 360) : kind === 'distance' ? !isNum(v) : !!columnFieldError(kind, v);
        if (bad) throw Error(columnTr(`${i + 1}. posms (${seg(i)}): kolonnā „${label}” vērtība „${columnText(v, 40)}” neatbilst kolonnas veidam.`, `Leg ${i + 1} (${seg(i)}): the value “${columnText(v, 40)}” in the column “${label}” does not fit its kind.`));
    }));
}
// A participant with an older RouteWrite would send the columns in another order: the work names its columns, and they must match.
const columnKeys = () => columnSource() ? { cf: fields.map(([k]) => k) } : {};
const columnKeysMatch = payload => !columnSource() ? payload.cf === undefined : Array.isArray(payload.cf) && payload.cf.length === fields.length && fields.every(([k], i) => payload.cf[i] === k);
