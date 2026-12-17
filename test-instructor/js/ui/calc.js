// Kalkulators visā ekrānā — izglītojamajam un nodarbību vadītājam, lai nav jāiziet no lapas (iziešana izglītojamajam būtu incidents).
// Divas cilnes: parastais kalkulators un mēroga pārrēķins (mm/cm kartē ↔ m dabā). Vēsture saglabājas šajā ierīcē.
const CALC_KEY = 'routemaster:test-instructor:v1:calc';
let calc = { open: false, tab: 'calc', expr: '', last: null, err: '', mm: '', m: '', unit: 'mm', scale: 0, custom: '' };
// Mēroga pārrēķins ir tikai nodarbību vadītājam — izglītojamajiem attālumi jāprot izrēķināt pašiem.
const calcScaleAllowed = () => !standalone && !previewMode;
const SCALE_KEY = 'routemaster:test-instructor:v1:scales', BASE_SCALES = [10000, 25000, 50000, 100000];
function savedScales() { try { const a = JSON.parse(localStorage.getItem(SCALE_KEY) || '[]'); return Array.isArray(a) ? a.map(Number).filter(n => n > 0 && !BASE_SCALES.includes(n)) : []; } catch { return []; } }
function setSavedScales(a) { try { localStorage.setItem(SCALE_KEY, JSON.stringify([...new Set(a)].sort((x, y) => x - y).slice(0, 20))); } catch { } }
const scaleLabel = v => '1:' + (+v).toLocaleString('lv-LV').replace(/\u00a0/g, ' ');
function calcHistory() { try { const h = JSON.parse(localStorage.getItem(CALC_KEY) || '[]'); return Array.isArray(h) ? h : []; } catch { return []; } }
function calcSaveHistory(h) { try { localStorage.setItem(CALC_KEY, JSON.stringify(h.slice(0, 50))); } catch { } }
function calcPush(line, value) { const h = calcHistory(); if (h[0]?.line === line) return; h.unshift({ line, value, at: Date.now() }); calcSaveHistory(h); }

// ---------- Izteiksmes aprēķins (bez eval): + − × ÷ %, iekavas, decimālkomats ----------
function calcTokens(s) {
    const out = [], src = String(s).replace(/,/g, '.').replace(/\s+/g, '');
    for (let i = 0; i < src.length;) {
        const c = src[i];
        if (/[0-9.]/.test(c)) { let j = i; while (j < src.length && /[0-9.]/.test(src[j])) j++; const n = src.slice(i, j); if ((n.match(/\./g) || []).length > 1) throw Error('Skaitlī ir divi komati'); out.push({ n: +n }); i = j; continue; }
        if ('+-*/×÷−()%'.includes(c)) { out.push({ o: { '×': '*', '÷': '/', '−': '-' }[c] || c }); i++; continue; }
        throw Error('Neatpazīts simbols');
    }
    return out;
}
function calcEval(s) {
    const t = calcTokens(s); let p = 0;
    const peek = () => t[p], take = () => t[p++];
    const primary = () => {
        const x = take(); if (!x) throw Error('Nepabeigta izteiksme');
        if (x.o === '-') return -primary();
        if (x.o === '+') return primary();
        if (x.o === '(') { const v = expr(); if (take()?.o !== ')') throw Error('Trūkst aizverošās iekavas'); return post(v); }
        if ('n' in x) return post(x.n);
        throw Error('Nepabeigta izteiksme');
    };
    const post = v => { while (peek()?.o === '%') { take(); v = v / 100; } return v; };
    const term = () => { let v = primary(); while (peek() && (peek().o === '*' || peek().o === '/')) { const o = take().o, r = primary(); if (o === '/' && r === 0) throw Error('Dalīt ar nulli nevar'); v = o === '*' ? v * r : v / r; } return v; };
    const expr = () => { let v = term(); while (peek() && (peek().o === '+' || peek().o === '-')) { const o = take().o, r = term(); v = o === '+' ? v + r : v - r; } return v; };
    const v = expr(); if (p < t.length) throw Error('Pārbaudi iekavas');
    if (!Number.isFinite(v)) throw Error('Rezultāts nav skaitlis');
    return Math.round(v * 1e10) / 1e10;
}
const calcFmt = v => Number.isFinite(+v) ? (+v).toLocaleString('lv-LV', { maximumFractionDigits: 8, useGrouping: true }).replace(/ /g, ' ') : '';
const calcShow = s => String(s).replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−').replace(/\./g, ',');
function calcPreview() { if (!calc.expr || /^-?[0-9.]+$/.test(calc.expr)) return ''; try { return calcFmt(calcEval(calc.expr)); } catch { return ''; } }

// ---------- Mērogs ----------
function calcScale() { return +calc.scale || +cfg?.scale || 25000; }
function scaleResult() {
    const sc = calcScale(), mm = +String(calc.mm).replace(',', '.'), m = +String(calc.m).replace(',', '.');
    const toM = calc.mm !== '' && Number.isFinite(mm) ? (calc.unit === 'cm' ? mm * 10 : mm) * sc / 1000 : null;
    const toMm = calc.m !== '' && Number.isFinite(m) ? m * 1000 / sc : null;
    return { sc, toM, toMm };
}

// ---------- Skats ----------
function calcView() {
    if (!calcScaleAllowed()) calc.tab = 'calc';
    const h = calcHistory(), tabs = (calcScaleAllowed() ? [['calc', uiText('Kalkulators')], ['scale', uiText('Mērogs')]] : [['calc', uiText('Kalkulators')]]).map(([k, l]) => `<button type="button" class="calc-tab ${calc.tab === k ? 'on' : ''}" data-calc="tab" data-v="${k}" aria-pressed="${calc.tab === k}">${l}</button>`).join('');
    const hist = uiText`<div class="calc-hist" aria-label="Vēsture">${h.length ? h.map((x, i) => uiText`<button type="button" class="calc-hrow" data-calc="hist" data-v="${i}" data-tooltip="Ielikt rezultātu"><span>${E(x.line)}</span><b>${E(calcFmt(x.value))}</b></button>`).join('') : uiText('<p class="muted calc-empty">Šeit parādīsies aprēķini. Pieskaries rindai, lai izmantotu rezultātu vēlreiz.</p>')}</div>${h.length ? uiText`<div class="calc-hfoot"><button type="button" class="calc-link" data-calc="clearHist">Notīrīt vēsturi</button></div>` : ''}`;
    let body;
    if (calc.tab === 'scale') {
        const r = scaleResult(), mine = savedScales();
        body = uiText`<div class="calc-scale"><label>Kartes mērogs</label><div class="calc-scalesel">${BASE_SCALES.map(v => `<button type="button" class="${r.sc === v ? 'on' : ''}" data-calc="scale" data-v="${v}">${scaleLabel(v)}</button>`).join('')}</div>` +
            (mine.length ? `<div class="calc-mine">${mine.map(v => uiText`<div class="calc-chip ${r.sc === v ? 'on' : ''}"><button type="button" data-calc="scale" data-v="${v}" aria-pressed="${r.sc === v}">${scaleLabel(v)}</button><button type="button" class="x" data-calc="delScale" data-v="${v}" aria-label="Dzēst mērogu ${scaleLabel(v)}">${icon('x')}</button></div>`).join('')}</div>` : '') +
            uiText`<div class="calc-add"><label for="calcCustom">Pielāgots mērogs</label><div class="calc-scale-input"><span aria-hidden="true">1:</span><input id="calcCustom" inputmode="numeric" ${LEARNER_ENTRY_ATTR} maxlength="8" placeholder="20 000" value="${E(calc.custom)}"></div><button type="button" data-calc="addScale">Saglabāt</button></div>` +
            `<p class="calc-note">${scaleLabel(r.sc)}: ${scaleText(r.sc)}</p>` +
            uiText`<div class="calc-conv"><label for="calcMm">Kartē <span class="calc-unit">${['mm', 'cm'].map(u => `<button type="button" class="${calc.unit === u ? 'on' : ''}" data-calc="unit" data-v="${u}">${u}</button>`).join('')}</span></label><input id="calcMm" inputmode="decimal" ${LEARNER_ENTRY_ATTR} value="${E(calc.mm)}" placeholder="piem., 12,5"><div class="calc-out">${r.toM != null ? uiText`= <b>${calcFmt(r.toM)} m</b> dabā` : uiText('m dabā')}</div></div>` +
            uiText`<div class="calc-conv"><label for="calcM">Dabā (m)</label><input id="calcM" inputmode="decimal" ${LEARNER_ENTRY_ATTR} value="${E(calc.m)}" placeholder="piem., 300"><div class="calc-out">${r.toMm != null ? uiText`= <b>${calcFmt(r.toMm)} mm</b> kartē (${calcFmt(r.toMm / 10)} cm)` : uiText('mm kartē')}</div></div>` +
            uiText`<button type="button" class="calc-save" data-calc="saveScale">Saglabāt vēsturē</button></div>`;
    } else {
        const keys = [['C', 'clear', 'fn'], ['(', '(', 'fn'], [')', ')', 'fn'], ['÷', '/', 'op'], ['7', '7'], ['8', '8'], ['9', '9'], ['×', '*', 'op'], ['4', '4'], ['5', '5'], ['6', '6'], ['−', '-', 'op'], ['1', '1'], ['2', '2'], ['3', '3'], ['+', '+', 'op'], ['%', '%', 'fn'], ['0', '0'], [',', '.'], ['⌫', 'back', 'fn']];
        body = `<div class="calc-display" aria-live="polite"><div class="calc-expr">${E(calcShow(calc.expr)) || '<span class="muted">0</span>'}</div><div class="calc-prev ${calc.err ? 'err' : ''}">${calc.err ? E(calc.err) : calcPreview() ? '= ' + E(calcPreview()) : '&nbsp;'}</div></div>` +
            uiText`<div class="calc-keys">${keys.map(([l, v, c = '']) => `<button type="button" class="calc-key ${c}" data-calc="key" data-v="${E(v)}" aria-label="${E(l)}">${l}</button>`).join('')}<button type="button" class="calc-key eq" data-calc="key" data-v="=" aria-label="Vienāds">=</button></div>`;
    }
    return uiText`<div class="calc-sheet" role="dialog" aria-modal="${calcMode() === 'full'}" aria-label="Kalkulators"><div class="calc-head" ${calcMode() === 'float' ? 'data-tooltip="Velc, lai pārvietotu"' : ''}>${calcMode() === 'float' ? `<span class="calc-grip" aria-hidden="true">${icon('grip')}</span>` : ''}${calcMode() !== 'full' ? uiText('<b class="calc-wintitle">Kalkulators</b>') : calcScaleAllowed() ? `<div class="calc-tabs">${tabs}</div>` : uiText('<h2 class="calc-title">Kalkulators</h2>')}${calcFloatAllowed() ? `<button type="button" class="calc-mode" data-calc="mode" data-v="${calcMode() === 'dock' ? 'float' : 'dock'}" data-tooltip="${calcMode() === 'dock' ? uiText('Atdalīt kā logu') : uiText('Piestiprināt sānā')}" aria-label="${calcMode() === 'dock' ? uiText('Atdalīt kā logu') : uiText('Piestiprināt sānā')}">${icon(calcMode() === 'dock' ? 'undock' : 'dock')}</button>` : ''}<button type="button" class="calc-close" data-calc="close">${icon('x')}<span>${calcMode() === 'full' ? uiText('Iziet') : uiText('Aizvērt')}</span></button></div>${calcMode() !== 'full' && calcScaleAllowed() ? `<div class="calc-tabs calc-tabs-row">${tabs}</div>` : ''}<div class="calc-main"><div class="calc-pad">${body}</div><aside class="calc-side"><h3>Vēsture</h3>${hist}</aside></div></div>`;
}
// Nodarbību vadītājam datorā kalkulators ir pārvietojams logs vai piestiprināts sānā, lai var strādāt ar kartīti vienlaikus.
// Izglītojamajam datorā kalkulators ir sānā, bet tālrunī aizņem pilnu ekrānu.
const calcWide = () => typeof innerWidth !== 'undefined' && innerWidth >= 760;
const calcFloatAllowed = () => !standalone && !previewMode && calcWide();
// 6.11: jauna atslēga — iepriekš saglabātā „logs” izvēle (vecais noklusējums) vairs neietekmē; noklusējums ir sānu panelis.
try { localStorage.removeItem('routemaster:test-instructor:v1:calcmode'); } catch { }
function calcMode() {
    if (standalone || previewMode) return learnerDesktopLayout() ? 'dock' : 'full';
    if (!calcWide()) return 'full';
    try { return localStorage.getItem('routemaster:test-instructor:v1:calcmode2') === 'float' ? 'float' : 'dock'; }
    catch { return 'dock'; }
}
function calcPos() { try { const p = JSON.parse(localStorage.getItem('routemaster:test-instructor:v1:calcpos') || 'null'); if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p; } catch { } return { x: innerWidth - 400, y: 84 }; }
function calcClamp(p, el) { const w = el?.offsetWidth || 370, h = el?.offsetHeight || 500; return { x: Math.max(8, Math.min(innerWidth - w - 8, p.x)), y: Math.max(8, Math.min(innerHeight - 60, p.y)) }; }
function calcRender() {
    const el = document.getElementById('calc'); if (!el) return;
    const mode = calcMode();
    el.hidden = !calc.open; el.innerHTML = calc.open ? '<div class="calc-connection" aria-hidden="true"></div>' + calcView() : '';
    el.classList.toggle('float', calc.open && mode === 'float'); el.classList.toggle('dock', calc.open && mode === 'dock');
    document.body.classList.toggle('calc-open', calc.open && mode === 'full');
    document.body.classList.toggle('calc-docked', calc.open && mode === 'dock');
    if (calc.open && mode === 'float') { const p = calcClamp(calcPos(), el); el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; } else { el.style.left = el.style.top = ''; }
    if (typeof fitDevice === 'function') fitDevice();
}
const calculatorAvailable = () => !(standalone || previewMode) ||
    (!completionView && page === 'student' && !submitting && !studentReviewDue() && studentCalculatorAllowed());
function openCalc(tab) {
    if (!calculatorAvailable()) return;
    clearCalcNudge();
    if (tutorialNeedsCalc()) {
        tutorialCalcOpened = true;
        tutorialError = '';
        saveDraft();
        render();
    }
    calc.open = true; if (tab) calc.tab = tab; calc.err = ''; calcRender();
}
function closeCalc() { calc.open = false; calcRender(); }
function calcKey(v) {
    calc.err = '';
    if (v === 'clear') calc.expr = '';
    else if (v === 'back') calc.expr = calc.expr.slice(0, -1);
    else if (v === '=') {
        if (!calc.expr) return;
        // Tikai skaitlis (piem., atkārtots „=” pēc rezultāta) — nav darbības, vēsturē neliek.
        if (/^-?[\d.]+%?$/.test(calc.expr.replace(/\s/g, '')) && !/%/.test(calc.expr)) return;
        try { const r = calcEval(calc.expr); calcPush(calcShow(calc.expr), r); calc.last = r; calc.expr = String(r); } catch (e) { calc.err = uiMessage(e.message); }
    } else {
        if (calc.expr.length >= 80) return;
        // Pēc rezultāta jauns cipars sāk jaunu aprēķinu, operators turpina ar rezultātu.
        if (calc.last != null && calc.expr === String(calc.last) && /[0-9.]/.test(v)) calc.expr = '';
        calc.last = null; calc.expr += v;
    }
    calcRender();
}
if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('click', e => {
        const b = e.target.closest?.('[data-calc]'); if (!b) return;
        const a = b.dataset.calc, v = b.dataset.v;
        if (typeof actButton === 'function' && (a !== 'key' || v === '=')) actButton('calc:' + (a === 'key' ? '=' : a));
        if (a === 'close') closeCalc();
        else if (a === 'mode') { try { localStorage.setItem('routemaster:test-instructor:v1:calcmode2', v === 'dock' ? 'dock' : 'float'); } catch { } calcRender(); }
        else if (a === 'tab') { calc.tab = v; calcRender(); }
        else if (a === 'key') calcKey(v);
        else if (a === 'hist') { const x = calcHistory()[+v]; if (x) { calc.tab = 'calc'; calc.expr = (calc.expr && /[+\-*/(]$/.test(calc.expr) ? calc.expr : '') + String(x.value); calc.last = null; calcRender(); } }
        else if (a === 'clearHist') { calcSaveHistory([]); calcRender(); }
        else if (a === 'scale') { calc.scale = +v; calcRender(); }
        else if (a === 'addScale') { const v2 = Math.round(+String(calc.custom).replace(/\D/g, '')); if (v2 >= 100 && v2 <= 10000000) { if (!BASE_SCALES.includes(v2)) setSavedScales([...savedScales(), v2]); calc.scale = v2; calc.custom = ''; } calcRender(); }
        else if (a === 'delScale') { setSavedScales(savedScales().filter(x => x !== +v)); if (calc.scale === +v) calc.scale = 0; calcRender(); }
        else if (a === 'unit') { calc.unit = v; calcRender(); }
        else if (a === 'saveScale') { const r = scaleResult(), s = `1:${r.sc.toLocaleString('lv-LV')}`; if (r.toM != null) calcPush(uiText`${calcShow(calc.mm)} ${calc.unit} kartē (${s}) → m`, r.toM); if (r.toMm != null) calcPush(uiText`${calcShow(calc.m)} m dabā (${s}) → mm`, r.toMm); calcRender(); }
    });
    document.addEventListener('input', e => {
        const t = e.target; if (t.id === 'calcCustom') { t.value = t.value.replace(/\D/g, '').slice(0, 8); calc.custom = t.value; return; }
        if (t.id !== 'calcMm' && t.id !== 'calcM') return;
        t.value = t.value.replace(/[^0-9.,]/g, '').slice(0, 12); calc[t.id === 'calcMm' ? 'mm' : 'm'] = t.value;
        const r = scaleResult(), box = t.parentElement?.querySelector('.calc-out');
        if (box) box.innerHTML = t.id === 'calcMm' ? (r.toM != null ? uiText`= <b>${calcFmt(r.toM)} m</b> dabā` : uiText('m dabā')) : (r.toMm != null ? uiText`= <b>${calcFmt(r.toMm)} mm</b> kartē (${calcFmt(r.toMm / 10)} cm)` : uiText('mm kartē'));
    });
    // Tastatūra datorā: cipari, + − * /, Enter, Backspace, Esc.
    document.addEventListener('keydown', e => {
        if (!calc.open) return;
        if (e.key === 'Escape') { if (calcMode() !== 'full' && !e.target.closest?.('#calc')) return; e.preventDefault(); e.stopPropagation(); closeCalc(); return; }
        // Logā vai sānā cipari iet kalkulatorā tikai tad, ja fokuss ir kalkulatorā (citādi tie ir kartītes laukiem).
        if (calcMode() !== 'full' && !e.target.closest?.('#calc') && e.target !== document.body) return;
        if (e.key === 'Enter' && e.target.id === 'calcCustom') { e.preventDefault(); document.querySelector('[data-calc=addScale]')?.click(); return; }
        if (calc.tab !== 'calc' || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
        const k = e.key, map = { Enter: '=', '=': '=', Backspace: 'back', Delete: 'clear', ',': '.', x: '*', X: '*' };
        const v = map[k] ?? (/^[0-9.+\-*/()%]$/.test(k) ? k : null);
        if (v != null) { e.preventDefault(); e.stopPropagation(); calcKey(v); }
    }, true);
}

// Īsi izceļ kalkulatoru, kamēr izglītojamais strādā ar leņķi vai attālumu.
let calcNudgeTimer = null;
const canNudgeCalc = () => (standalone || previewMode) && page === 'student' && subview === 'form' &&
    lockedUntil <= Date.now() && !timeUp() && !calc.open && studentCalculatorAllowed();
function clearCalcNudge() {
    clearTimeout(calcNudgeTimer);
    calcNudgeTimer = null;
    document.querySelector('.calc-top.calc-nudge')?.classList.remove('calc-nudge');
}
function nudgeCalculator() {
    if (!canNudgeCalc()) return;
    document.querySelector('.calc-top')?.classList.add('calc-nudge');
    clearTimeout(calcNudgeTimer);
    calcNudgeTimer = setTimeout(clearCalcNudge, 2800);
}
document.addEventListener('focusin', e => {
    const t = e.target, d = t.dataset;
    if (!t.readOnly && (d?.answer === 'distance' || d?.cell?.startsWith('distance:'))) nudgeCalculator();
});

// Loga pārvietošana aiz virsraksta joslas.
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('pointerdown', e => {
    const head = e.target.closest?.('#calc.float .calc-head'); if (!head || e.target.closest('button')) return;
    const el = document.getElementById('calc'), r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    e.preventDefault(); el.classList.add('dragging');
    const move = ev => { const p = calcClamp({ x: ev.clientX - dx, y: ev.clientY - dy }, el); el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; };
    const up = () => { el.classList.remove('dragging'); removeEventListener('pointermove', move); removeEventListener('pointerup', up); try { localStorage.setItem('routemaster:test-instructor:v1:calcpos', JSON.stringify({ x: parseFloat(el.style.left), y: parseFloat(el.style.top) })); } catch { } };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
});
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', () => { if (calc.open) calcRender(); });
