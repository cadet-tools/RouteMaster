function toler(r) { return { ...cfg, ...r.over }; }
// Attāluma pielaide metros dabā: attālumu mēra ar lineālu kartē (mm), tāpēc pielaide ir mm kartē × mērogs.
// Piem., 1:25 000 → 1 mm kartē = 25 m dabā. Vecie uzdevumi ar „metri dabā” režīmu tiek nolasīti kā līdz šim.
function distTol(t) { return t.dmode === 'meters' ? +t.meters : Math.round(+t.scale * +t.mm / 1000 * 100) / 100; }
const fmtNum = n => (+n).toLocaleString('lv-LV', { maximumFractionDigits: 2 });
// „1 cm kartē = 250 m dabā · 1 mm = 25 m” — mēroga skaidrojums cilvēkam.
function scaleText(sc) { sc = +sc || 0; if (!sc) return ''; const cm = sc / 100, mm = sc / 1000; return uiText`1 cm kartē = ${fmtNum(cm)} m dabā · 1 mm kartē = ${fmtNum(mm)} m dabā`; }
// Vecais „metri dabā” režīms → mm kartē (lai visur būtu viens princips).
function migrateDist(c) { if (c && c.dmode === 'meters' && +c.scale > 0) { c.mm = Math.round(+c.meters / +c.scale * 1000 * 100) / 100; c.dmode = 'scale'; } return c; }
// Vērtē tikai tos laukus, kuriem nodarbību vadītājs ievadījis pareizo atbildi; tukša pareizās atbildes šūna netiek vērtēta.
function autoGraded() { const off = cfg.gradeOff || {}, g = Object.fromEntries(fields.map(([k]) => [k, !given[k] && !off[k] && refs.some(r => String(r?.[k] ?? '').trim() !== '')])), changed = fields.some(([k]) => !!graded[k] !== g[k]); Object.assign(graded, g); return changed; }
function evaluate(r, a, k) { const v = String(a[k] ?? ''), p = String(r[k] ?? ''), t = toler(r); if (given[k] || !graded[k] || !p.trim())
    return { s: 'off', p, v, why: given[k] ? uiText('Dots uzdevumā') : uiText('Nevērtē'), score: null }; if (!v.trim())
    return { s: 'bad', p, v, why: uiText('Nav atbildes'), score: 0 }; let exact = false, ok = false, why = ''; if (isCoordinateField(k)) {
    const digits = coordinateDigits(cfg.coordDigits), half = digits / 2;
    if (!validCoordinate(v, digits) || !validCoordinate(p, digits))
        return { s: 'bad', p, v, why: uiText`Nepieciešami ${digits} cipari`, score: 0 };
    const x = +v.slice(0, half) - +p.slice(0, half), y = +v.slice(half) - +p.slice(half);
    exact = x === 0 && y === 0;
    ok = Math.abs(x) <= t.x && Math.abs(y) <= t.y;
    why = `X ${signed(x)} / Y ${signed(y)} · ±${t.x}/±${t.y}`;
}
else if (k === 'angle' || k === 'distance') {
    const vN = Number(v.replace(',', '.')), pN = Number(p.replace(',', '.'));
    if (!/^\d+(?:[.,]\d+)?$/.test(v.trim()) || !/^\d+(?:[.,]\d+)?$/.test(p.trim()) || !Number.isFinite(vN) || !Number.isFinite(pN) || vN < 0 || pN < 0 || (k === 'angle' && (vN > 360 || pN > 360)))
        return { s: 'bad', p, v, why: uiText('Nederīga vērtība'), score: 0 };
    let d = vN - pN;
    if (k === 'angle')
        d = ((d + 540) % 360) - 180;
    const lim = k === 'angle' ? t.angle : distTol(t);
    exact = d === 0;
    ok = Math.abs(d) <= lim + 1e-9;
    why = `Δ ${signed(Math.round(d * 100) / 100)}${k === 'angle' ? '°' : ' m'} · ±${lim}${k === 'angle' ? '°' : ' m'}`;
}
else {
    exact = ok = v.trim().toLocaleLowerCase('lv') === p.trim().toLocaleLowerCase('lv');
    why = ok ? uiText('Sakrīt') : uiText('Atšķirīgs teksts');
} return { s: exact ? 'ok' : ok ? 'near' : 'bad', p, v, why: exact ? uiText('Precīzi') : why, score: ok ? 1 : 0 }; }
// Punkti: katram laukam nodarbību vadītāja noteikts punktu skaits; atbilde pielaidē saņem nearCredit % no punktiem.
const defaultPoints = () => Object.fromEntries(fields.map(([k]) => [k, 1]));
const round2 = n => Math.round(n * 100) / 100;
function weigh(c, k) { const w = Math.max(0, +((cfg.points || defaultPoints())[k] ?? 1) || 0), credit = Math.max(0, Math.min(100, +(cfg.nearCredit ?? 100))) / 100; c.max = w; c.pts = c.score === null ? null : c.s === 'ok' ? w : c.s === 'near' ? round2(w * credit) : 0; return c; }
function assess(s) {
    autoGraded();
    const rows = refs.map((r, i) => Object.fromEntries(fields.map(([k]) => [k, weigh(evaluate(r, s.answers[i] || {}, k), k)])));
    const a = rows.flatMap(Object.values).filter(c => c.score !== null), points = round2(a.reduce((n, c) => n + c.pts, 0)), total = round2(a.reduce((n, c) => n + c.max, 0));
    return { rows, points, total, pct: total ? Math.round(points / total * 100) : 0, ok: a.filter(c => c.s === 'ok').length, near: a.filter(c => c.s === 'near').length, bad: a.filter(c => c.s === 'bad').length };
}

// Vērtējums. Nodarbību vadītājs izvēlas veidu: apguves līmenis (AP/DA/NA), 10 ballu skala, abi vai tikai procenti.
const GRADE_MODES = [['apguve', uiText('Apguves līmenis (AP / DA / NA)')], [uiText('balles'), uiText('10 ballu skala')], ['abi', uiText('Apguves līmenis un balles')], ['procenti', uiText('Tikai procenti')]];
const gradeModeLabel = () => GRADE_MODES.find(([mode]) => mode === cfg.gradeMode)?.[1] || GRADE_MODES[0][1];
const gradingUsesLevels = () => ['apguve', 'abi'].includes(cfg.gradeMode || 'apguve');
const gradingUsesGrades = () => [uiText('balles'), 'abi'].includes(cfg.gradeMode);
const LEVELS = { AP: uiText('apgūts'), DA: uiText('daļēji apgūts'), NA: uiText('neapgūts') };
function gradeOf(pct, g = cfg.grades || defaultGrades()) { let r = 1; for (let i = 0; i < 10; i++) if (pct >= +g[i]) r = i + 1; return r; }
function levelOf(pct, l = cfg.levels || { ap: 80, da: 50 }) { return pct >= +l.ap ? 'AP' : pct >= +l.da ? 'DA' : 'NA'; }
// Vērtējuma teksts tabulām un CSV atbilstoši nodarbību vadītāja izvēlei.
function markOf(pct) {
    const m = cfg.gradeMode || 'apguve';
    return { level: m === 'apguve' || m === 'abi' ? levelOf(pct) : '', grade: m === 'balles' || m === 'abi' ? gradeOf(pct) : '' };
}
function markHtml(pct) {
    const { level, grade } = markOf(pct);
    return [level ? `<span class="lvl lvl-${level}" data-tooltip="${LEVELS[level]}">${level}</span>` : '', grade !== '' ? `<span class="grade ${grade >= 8 ? 'hi' : grade <= 3 ? 'lo' : ''}">${grade}</span>` : ''].join(' ');
}
