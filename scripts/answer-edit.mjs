// The pencil of an answered field opens the earlier value, so that single digits can be corrected.
// The frozen RouteCheck baseline is untouched.
//
// The rules of the hidden answers stay: opening shows the value for the time and the number of times the instructor allows
// for revealing, then every digit becomes a dot again. When no reveal is left, the digits are dots from the start.
export const answerEditFiles = ['js/ui/student.js', 'js/ui/coordentry.js', 'js/ui/tutorial.js', 'js/locales/en.js'];

function replaceOne(code, from, to) {
    if (code.split(from).length !== 2) throw Error('Answer editing anchor changed: ' + from);
    return code.replace(from, () => to);
}

const OPEN = `// Atver iepriekšējo vērtību labošanai. Aizsegtā laukā to redz tikpat ilgi un tikpat reižu, cik ar acs pogu; pēc tam paliek punkti.
async function openAnswerCorrection(entry) {
    const [k, j] = entry.dataset.fieldEntry.split(':'), field = entry.closest('[data-answer-field]');
    delete entry._earlier;
    entry._corrected = false;
    await withFieldAction(() => {
        // Lietotājs pa to laiku var būt aizgājis no lauka vai jau sācis rakstīt.
        if (!entry.isConnected || document.activeElement !== entry || entry.value) return;
        const allowance = answerAllowance(k, +j), value = String(cellGet(k, +j));
        if (!allowance.filled || !allowance.mayEdit) return;
        const reveal = consumeReveal(k, +j), symbols = Array.from(value);
        if (reveal) {
            noteReveal(allowance.key, field.dataset.fieldLabel || seg(answerLocation(k, +j, task())[1], task().n, task().pts));
            showRevealsLeft(allowance.key, reveal.remaining);
        }
        maskTyping();
        entry.value = entry._cePrev = entry._earlier = value;
        activeTyping = { entry, symbols, until: symbols.map(() => reveal ? Date.now() + answerRevealDuration(task()) : 0) };
        paintTyping(activeTyping);
        entry.setSelectionRange(value.length, value.length);
    });
}
function showRevealsLeft(key, remaining) {
    document.querySelectorAll('[data-field-reveal]').forEach(button => {
        if (button.dataset.usageKey !== key) return;
        const text = limitLabel(uiText('Atklāt'), remaining);
        button.querySelector('span').textContent = Number.isFinite(remaining) ? remaining : '';
        button.setAttribute('aria-label', text + (button.dataset.fieldLabel ? ', ' + button.dataset.fieldLabel : ''));
        button.disabled = remaining === 0;
    });
}
`;

const DIGITS = `
// Labojot jau ievadītu koordināti, katrs cipars paliek savā vietā: dzēstā vietā ir „_”, jauns cipars aizstāj to, pie kura ir kursors.
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('beforeinput', e => {
    const el = e.target;
    if (el?.tagName !== 'INPUT' || el.readOnly || !el._earlier || !el.classList.contains('mono') || !el.dataset.fieldEntry) return;
    const digits = coordinateDigits(task().digits), old = el.value;
    if (old.length !== digits) return;
    const chars = old.split('');
    let from = el.selectionStart, to = el.selectionEnd, at;
    if (/^insert/.test(e.inputType)) {
        const added = String(e.data ?? e.dataTransfer?.getData?.('text') ?? '').replace(/\\D/g, '');
        if (added.length === digits) { chars.splice(0, digits, ...added); at = digits; }
        else {
            for (let i = from; i < to; i++) chars[i] = '_';
            at = from;
            for (const digit of added) {
                // Lauka beigās raksta pirmajā tukšajā vietā.
                if (at >= digits) at = chars.indexOf('_');
                if (at < 0) { at = digits; break; }
                chars[at++] = digit;
            }
        }
    } else if (/^delete/.test(e.inputType)) {
        if (from === to) {
            if (e.inputType.endsWith('Forward')) to++; else from--;
        }
        for (let i = Math.max(from, 0); i < Math.min(to, digits); i++) chars[i] = '_';
        at = Math.max(from, 0);
    } else return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const next = chars.join('');
    if (next !== old) {
        el.value = el._cePrev = next;
        el._ceSynthetic = true;
        try { el.dispatchEvent(new Event('input', { bubbles: true })); } finally { el._ceSynthetic = false; }
    }
    at = Math.min(at, el.value.length);
    el.setSelectionRange(at, at);
}, true);
`;

const KEEP = 'Zīmulis atver iepriekš ievadīto vērtību. Ja to nemaini, atbilde paliek, kāda bija.';

export function editAnswers(path, code) {
    if (path === 'js/ui/student.js') {
        code = replaceOne(code, "document.addEventListener('click', async e => {\n    const target = e.target.closest?.('[data-field-reveal], [data-field-edit], [data-field-unlock]');",
            OPEN + "document.addEventListener('click', async e => {\n    const target = e.target.closest?.('[data-field-reveal], [data-field-edit], [data-field-unlock]');");
        code = replaceOne(code, "        entry.value = cellGet(k, +j);\n    }\n    answerFieldMode(field.querySelector('.field-box'), 'edit');\n    entry.focus();",
            "        entry.value = entry._earlier = String(cellGet(k, +j));\n    }\n    answerFieldMode(field.querySelector('.field-box'), 'edit');\n    // Fokuss uzreiz pieskārienā, citādi telefonā neatveras tastatūra.\n    entry.focus();\n    if (entry.hasAttribute('data-field-masked')) await openAnswerCorrection(entry);\n    else entry.setSelectionRange(entry.value.length, entry.value.length);");
        // Corrections are saved on leaving the field or with Enter: the timer would end them after the first corrected digit.
        code = replaceOne(code, "    if (isCoordinateField(field) && validCoordinate(entry.value, coordinateDigits(t.digits))) {\n        edit.commitTimer",
            "    entry._corrected = true;\n    if (!entry._earlier && isCoordinateField(field) && validCoordinate(entry.value, coordinateDigits(t.digits))) {\n        edit.commitTimer");
        // Opened and left as it was: nothing is saved, counted or taken for a repeated value.
        code = replaceOne(code, "if (!entry.hasAttribute('data-field-masked') || !raw.trim()) {",
            "if (!entry.hasAttribute('data-field-masked') || !raw.trim() || /^_+$/.test(raw) || (entry._earlier && !entry._corrected)) {");
        return replaceOne(code, "        entry.value = '';\n        if (entry.nextElementSibling)",
            "        entry.value = '';\n        delete entry._earlier;\n        if (entry.nextElementSibling)");
    }
    if (path === 'js/ui/coordentry.js') return code + DIGITS;
    if (path === 'js/ui/tutorial.js') return replaceOne(code, "        ${t.blockSameField !== false ? uiText`<p class=\"mt-s\">Labojot ievadi citu vērtību.",
        "        <p class=\"mt-s\">" + KEEP + "</p>\n        ${t.blockSameField !== false ? uiText`<p class=\"mt-s\">Labojot ievadi citu vērtību.");
    if (path === 'js/locales/en.js') return replaceOne(code, '    "Ievadītās rakstzīmes nodziest pēc": ', '    ' + JSON.stringify(KEEP) + ': "The pencil opens the value you entered. If you do not change it, the answer stays as it was.",\n    "Ievadītās rakstzīmes nodziest pēc": ');
    return code;
}
