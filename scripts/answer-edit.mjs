// The pencil of an answered field opens the earlier value, so that single digits can be corrected.
// The frozen RouteCheck baseline is untouched.
//
// The rules of the hidden answers stay: opening shows the value for the time and the number of times the instructor allows
// for revealing, then every digit becomes a dot again. When no reveal is left, the digits are dots from the start.
//
// Approved on 23.12.2026: saving the same value keeps the answer and is no correction, no violation and no used attempt.
// That replaces the setting "Bloķēt lauku, ja labojot ievada to pašu vērtību", so its box and its warning are gone. The key
// `blockSameField` in older cards and links is still accepted and has no effect.
export const answerEditFiles = ['js/core/field-limits.js', 'js/ui/instructor.js', 'css/main.css', 'js/ui/student.js', 'js/ui/coordentry.js', 'js/ui/tutorial.js', 'js/locales/en.js'];

function replaceOne(code, from, to) {
    if (code.split(from).length !== 2) throw Error('Answer editing anchor changed: ' + from);
    return code.replace(from, () => to);
}

const OPEN = `// Safari pilnā laukā ievadīto ciparu apstrādātājam vispār nenodod, un „_” dzēstā vietā arī aizņem vietu, tāpēc labojot
// koordinātu, laukā ir brīva vieta. Ciparu skaitu ierobežo apstrādātājs.
function roomForDigit(entry, value) {
    if (!entry.classList.contains('mono') || entry.maxLength < 1) return;
    entry._maxLength ||= entry.maxLength;
    entry.maxLength = Math.max(entry._maxLength, value.length + 2);
}
// Atver iepriekšējo vērtību labošanai. Aizsegtā laukā to redz tikpat ilgi un tikpat reižu, cik ar acs pogu; pēc tam paliek punkti.
async function openAnswerCorrection(entry) {
    const [k, j] = entry.dataset.fieldEntry.split(':');
    delete entry._earlier;
    entry._corrected = false;
    await withFieldAction(() => {
        // Lietotājs pa to laiku var būt aizgājis no lauka vai jau sācis rakstīt.
        if (!entry.isConnected || document.activeElement !== entry || entry.value) return;
        const allowance = answerAllowance(k, +j), value = String(cellGet(k, +j));
        if (!allowance.filled || !allowance.mayEdit) return;
        const reveal = consumeReveal(k, +j), symbols = Array.from(value);
        if (reveal) showRevealsLeft(allowance.key, reveal.remaining);
        maskTyping();
        roomForDigit(entry, value);
        entry.value = entry._cePrev = entry._earlier = value;
        activeTyping = { entry, symbols, until: symbols.map(() => reveal ? Date.now() + answerRevealDuration(task()) : 0) };
        paintTyping(activeTyping);
        entry.setSelectionRange(value.length, value.length);
    });
}
// Atceļ labošanu: sākotnējā vērtība paliek, arī ja lauks to saglabā pēc katra cipara.
function cancelAnswerCorrection(entry) {
    if (entry._earlier && entry.value !== entry._earlier) {
        entry.value = entry._cePrev = entry._earlier;
        if (!entry.hasAttribute('data-field-masked')) entry.dispatchEvent(new Event('input', { bubbles: true }));
    }
    entry._corrected = false;
    entry.blur();
}
document.addEventListener('pointerdown', e => { if (e.target.closest?.('[data-field-cancel]')) e.preventDefault(); });
document.addEventListener('click', e => {
    const button = e.target.closest?.('[data-field-cancel]');
    if (button) cancelAnswerCorrection(button.closest('[data-answer-field]').querySelector('[data-field-entry]'));
});
document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !e.target._earlier || !e.target.dataset?.fieldEntry) return;
    e.preventDefault();
    e.stopPropagation();
    cancelAnswerCorrection(e.target);
}, true);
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

const KEEP = 'Zīmulis atver iepriekš ievadīto vērtību. Ja to nemaini vai atcel labošanu, atbilde paliek un labojums neskaitās. Ar atslēgas pogu vari lūgt nodarbību vadītājam vienu papildu labojumu.';
const SAME = 'Ja labojot saglabā to pašu vērtību, atbilde paliek un labojums neskaitās.';

export function editAnswers(path, code) {
    if (path === 'js/ui/student.js') {
        code = replaceOne(code, "document.addEventListener('click', async e => {\n    const target = e.target.closest?.('[data-field-reveal], [data-field-edit], [data-field-unlock]');",
            OPEN + "document.addEventListener('click', async e => {\n    const target = e.target.closest?.('[data-field-reveal], [data-field-edit], [data-field-unlock]');");
        code = replaceOne(code, "        entry.value = cellGet(k, +j);\n    }\n    answerFieldMode(field.querySelector('.field-box'), 'edit');\n    entry.focus();",
            "        entry.value = entry._earlier = String(cellGet(k, +j));\n        roomForDigit(entry, entry.value);\n    }\n    answerFieldMode(field.querySelector('.field-box'), 'edit');\n    // Fokuss uzreiz pieskārienā, citādi telefonā neatveras tastatūra.\n    entry.focus();\n    if (entry.hasAttribute('data-field-masked')) await openAnswerCorrection(entry);\n    else entry.setSelectionRange(entry.value.length, entry.value.length);");
        // Corrections are saved on leaving the field or with Enter: the timer would end them after the first corrected digit.
        code = replaceOne(code, "    if (isCoordinateField(field) && validCoordinate(entry.value, coordinateDigits(t.digits))) {\n        edit.commitTimer",
            "    entry._corrected = true;\n    if (!entry._earlier && isCoordinateField(field) && validCoordinate(entry.value, coordinateDigits(t.digits))) {\n        edit.commitTimer");
        // Opened and left as it was: nothing is saved, counted or taken for a repeated value.
        code = replaceOne(code, "if (!entry.hasAttribute('data-field-masked') || !raw.trim()) {",
            "if (!entry.hasAttribute('data-field-masked') || !raw.trim() || /^_+$/.test(raw) || (entry._earlier && !entry._corrected)) {");
        code = replaceOne(code, "        entry.value = '';\n        if (entry.nextElementSibling)",
            "        entry.value = '';\n        delete entry._earlier;\n        if (entry._maxLength) entry.maxLength = entry._maxLength;\n        field.classList.remove('correcting');\n        if (entry.nextElementSibling)");
        code = replaceOne(code, "    answerFieldMode(field.querySelector('.field-box'), 'edit');\n", "    answerFieldMode(field.querySelector('.field-box'), 'edit');\n    field.classList.add('correcting');\n");
        return replaceOne(code, "            ${fieldReadOnly(field, label)}\n        </div>\n        <p class=\"field-err\" data-field-error",
            "            ${fieldReadOnly(field, label)}\n            <button type=\"button\" class=\"field-cancel\" data-field-cancel tabindex=\"-1\" title=\"Esc\">${E(uiText('Atcelt'))}</button>\n        </div>\n        <p class=\"field-err\" data-field-error");
    }
    if (path === 'js/core/field-limits.js') {
        const from = code.indexOf("        if (t.blockSameField === false) return { saved: true };"), to = code.indexOf('        return { rejected: true };\n', from);
        if (from < 0 || to < 0) throw Error('Answer editing anchor changed: the same value');
        // A field refused under the old rule and opened again by the instructor takes the value back.
        return code.slice(0, from) + "        if (!rejected) return { saved: true };\n" + code.slice(to + '        return { rejected: true };\n'.length);
    }
    if (path === 'js/ui/instructor.js') return replaceOne(code, `<label class="check mt-s"><input type="checkbox" data-cfg="blockSameField" \${cfg.blockSameField !== false ? 'checked' : ''} \${settingsLocked() ? 'disabled' : ''}><span>Bloķēt lauku, ja labojot ievada to pašu vērtību</span></label>`,
        '<p class="hint">' + SAME + '</p>');
    if (path === 'css/main.css') return code + `
.field-box{position:relative}
.field-cancel{display:none;position:absolute;z-index:4;right:0;bottom:calc(100% + 3px);min-height:32px;padding:2px 12px;border-radius:9px;font-size:14px;font-weight:600;background:var(--surface);box-shadow:0 2px 8px rgb(0 0 0 / .18)}
.answer-field.correcting{position:relative;z-index:6}
.cf-table td:has(.answer-field.correcting){overflow:visible}
.answer-field.correcting .field-cancel{display:inline-flex}
`;
    if (path === 'js/ui/coordentry.js') return code + DIGITS;
    if (path === 'js/ui/tutorial.js') return code.replace(/^        \$\{t\.blockSameField !== false \? uiText`.*$/m, line => {
        if (!line.includes('Labojot ievadi citu vērtību.')) throw Error('Answer editing anchor changed: the warning');
        return '        <p class="mt-s">' + KEEP + '</p>';
    });
    if (path === 'js/locales/en.js') return replaceOne(code, '    "Ievadītās rakstzīmes nodziest pēc": ', '    ' + JSON.stringify(KEEP) + ': "The pencil opens the value you entered. If you do not change it or cancel, the answer stays and no edit is counted. Use the key button to ask the session leader for one extra edit.",\n    ' + JSON.stringify(SAME) + ': "Saving the same value keeps the answer and does not count as an edit.",\n    "Ievadītās rakstzīmes nodziest pēc": ');
    return code;
}
