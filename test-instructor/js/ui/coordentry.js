// Koordinātu ievades secība (6.17).
// „Secīgi”: 12345678. „Vispirms kvadrāts”: vispirms katras puses pirmie 2 cipari (12__56__), tad pārējie (__34__78).
// 6 cipariem: 12_45_ un tad _3__6. Nodarbību vadītājs var noteikt vienu veidu visiem (QR lauks `ce`), citādi izvēlas izglītojamais.
const COORD_ENTRY_KEY = 'routemaster:test-instructor:v1:coordEntry';
function coordEntryFixed(t = task()) { return ['seq', 'square'].includes(t?.ce) ? t.ce : ''; }
function coordEntryMode(t = task()) {
    if (coordinateDigits(t?.digits) < 6) return 'seq';
    const fixed = coordEntryFixed(t); if (fixed) return fixed;
    try { return localStorage.getItem(COORD_ENTRY_KEY) === 'square' ? 'square' : 'seq'; } catch { return 'seq'; }
}
function setCoordEntry(mode) { try { localStorage.setItem(COORD_ENTRY_KEY, mode === 'square' ? 'square' : 'seq'); } catch { } }
// Pozīciju secība, kādā aizpilda ciparus.
function coordOrder(digits, mode) {
    const all = Array.from({ length: digits }, (_, i) => i);
    if (mode !== 'square' || digits < 6) return all;
    const half = digits / 2, big = [0, 1, half, half + 1];
    return [...big, ...all.filter(i => !big.includes(i))];
}
// Ievieto ciparus nākamajās tukšajās vietās; dzēšot noņem pēdējo pēc secības ievadīto ciparu.
function coordPlace(value, add, digits, mode) {
    const arr = String(value || '').replace(/[^\d_]/g, '').padEnd(digits, '_').slice(0, digits).split(''), order = coordOrder(digits, mode);
    for (const d of add) { const p = order.find(i => arr[i] === '_'); if (p === undefined) break; arr[p] = d; }
    const out = arr.join(''); return /^_*$/.test(out) ? '' : out.replace(/_+$/, m => mode === 'square' || out.slice(0, -m.length).includes('_') ? m : '');
}
function coordRemove(value, digits, mode) {
    const arr = String(value || '').replace(/[^\d_]/g, '').padEnd(digits, '_').slice(0, digits).split(''), order = coordOrder(digits, mode);
    for (let i = order.length - 1; i >= 0; i--) if (arr[order[i]] !== '_') { arr[order[i]] = '_'; break; }
    const out = arr.join(''); return /^_*$/.test(out) ? '' : out.replace(/_+$/, m => mode === 'square' || out.slice(0, -m.length).includes('_') ? m : '');
}
// Izvēlne izglītojamā darba skatā.
function coordEntryMenu(t = task()) {
    const digits = coordinateDigits(t.digits); if (digits < 6) return '';
    const mode = coordEntryMode(t), half = digits / 2;
    const sample = m => { const s = '1234567890ab'.slice(0, digits); return m === 'square' ? (s.slice(0, 2) + '_'.repeat(half - 2) + s.slice(half, half + 2) + '_'.repeat(half - 2)) + ' → ' + s : s; };
    const label = m => m === 'square' ? uiText('Vispirms kvadrāts') : uiText('Secīgi');
    if (coordEntryFixed(t)) return uiText`<p class="ce-fixed">Koordinātes ievada: <b>${label(mode)}</b> <span class="mono">${sample(mode)}</span></p>`;
    const opt = m => `<button type="button" role="menuitemradio" aria-checked="${mode === m}" class="ce-opt ${mode === m ? 'on' : ''}" data-a="coordEntry" data-v="${m}"><b>${label(m)}</b><span class="mono">${sample(m)}</span></button>`;
    return uiText`<details class="ce-menu"><summary><span>Koordinātu ievade:</span> <b>${label(mode)}</b></summary><div class="ce-pop" role="menu">${opt('seq')}${opt('square')}<p class="hint">Vispirms kvadrāts: ieraksti katras puses pirmos 2 ciparus, tad pārējos — tie nostājas savās vietās.</p></div></details>`;
}
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('beforeinput', e => {
    const el = e.target;
    if (!el || el.tagName !== 'INPUT' || el.readOnly || !el.classList?.contains('mono')) return;
    if (!el.matches?.('[data-answer],[data-cell],[data-field-entry]')) return;
    const t = task(), digits = coordinateDigits(t.digits), mode = coordEntryMode(t), val = el.value || '';
    if (mode !== 'square' && !val.includes('_')) return;
    let next;
    if (/^insert/.test(e.inputType)) {
        const ds = String(e.data ?? e.dataTransfer?.getData?.('text') ?? '').replace(/\D/g, '');
        if (e.inputType === 'insertFromPaste' && ds.length === digits) next = ds;
        else next = ds ? coordPlace(val, ds, digits, mode) : val;
    } else if (e.inputType === 'deleteContentBackward' || e.inputType === 'deleteWordBackward') next = coordRemove(val, digits, mode);
    else return;
    e.preventDefault();
    if (next === val) return;
    el.value = next; el._cePrev = next; el._ceSynthetic = true;
    try { el.dispatchEvent(new Event('input', { bubbles: true })); } finally { el._ceSynthetic = false; }
    try { el.setSelectionRange(el.value.length, el.value.length); } catch { }
});

// Aizsegtā laukā atlase nedrīkst atklāt ciparus (atlasītam tekstam pārlūks rāda krāsu) — atlasi vienmēr sakļauj.
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('select', e => {
    const el = e.target;
    if (el?.tagName !== 'INPUT' || !el.hasAttribute?.('data-field-masked')) return;
    const end = el.value.length;
    if (el.selectionStart !== el.selectionEnd) try { el.setSelectionRange(end, end); } catch { }
}, true);

// Rezerves ceļš tastatūrām, kas „beforeinput” neļauj atcelt (dažas Android tastatūras): pēc tam, kad pārlūks jau ievietojis
// ciparus parastā secībā, tos pārvieto pareizajās vietās. Darbojas pirms pārējiem ievades apstrādātājiem (capture).
function coordEntryFix(el) {
    if (!el || el.tagName !== 'INPUT' || el.readOnly || !el.classList?.contains('mono') || el._ceSynthetic) return;
    if (!el.matches?.('[data-answer],[data-cell],[data-field-entry]')) return;
    const t = task(), digits = coordinateDigits(t.digits), mode = coordEntryMode(t);
    const prev = el._cePrev ?? '', raw = el.value || '';
    if (mode !== 'square' && !prev.includes('_')) { el._cePrev = raw; return; }
    let next = raw;
    if (raw.length > prev.length && raw.startsWith(prev)) next = coordPlace(prev, raw.slice(prev.length).replace(/\D/g, ''), digits, mode);
    else if (raw.length < prev.length && prev.startsWith(raw)) { next = prev; for (let i = raw.length; i < prev.length; i++) next = coordRemove(next, digits, mode); }
    else if (/^\d+$/.test(raw) && raw.length === digits) next = raw;
    if (next !== raw) { el.value = next; try { el.setSelectionRange(next.length, next.length); } catch { } }
    el._cePrev = el.value;
}
if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('input', e => coordEntryFix(e.target), true);
    document.addEventListener('focusin', e => { const el = e.target; if (el?.tagName === 'INPUT' && el.classList?.contains('mono')) el._cePrev = el.value || ''; }, true);
}
