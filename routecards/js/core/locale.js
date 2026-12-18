// Saglabātās atbildes, QR protokola lauki un notikumu kodi paliek neatkarīgi no saskarnes valodas.
const UI_LANG_KEY = 'route-suite:v1:ui-language';
const uiLanguage = (() => {
    const fixed = document.documentElement.dataset?.locale;
    if (fixed) return fixed;
    try { return (localStorage.getItem(UI_LANG_KEY) || JSON.parse(localStorage.getItem('route-suite:v1:language') || 'null') || localStorage.getItem('routemaster:routecards:v1:language')) === 'en' ? 'en' : 'lv'; }
    catch { return 'lv'; }
})();
document.documentElement.lang = uiLanguage;

function uiPhrase(text) {
    return text.replace(/^(\s*)(.*?)(\s*)$/s, (original, before, key, after) =>
        Object.hasOwn(EN_TEXT, key) ? before + EN_TEXT[key] + after : original);
}

function uiFragment(text) {
    const translate = value => value.split('\u0001').map(uiPhrase).join('\u0001');
    const renderAttrs = tag => tag.replace(/\b(aria-label|alt|placeholder|data-tooltip|title)="([^"]*)"/g,
        (attr, name, value) => {
            const translated = translate(value);
            return translated === value ? attr : name + '="' + translated.replace(/"/g, '&quot;') + '"';
        });
    if (/<\/?[a-z]/i.test(text))
        return text.replace(/<[^<>]*>|[^<]+/g, token => token[0] === '<' ? renderAttrs(token) : translate(token));
    return /\b(?:aria-label|placeholder|data-tooltip|title)=/.test(text) ? renderAttrs(text) : translate(text);
}

// Atzīmētā veidnē tulko tikai autora tekstu. Ievadītos nosaukumus un vērtības ieliek pēc tulkošanas.
function uiText(value, ...parts) {
    if (typeof value === 'string') return uiLanguage === 'en' ? uiFragment(value) : value;
    if (uiLanguage !== 'en') return value.reduce((out, piece, i) => out + piece + (i < parts.length ? String(parts[i]) : ''), '');
    let i = 0;
    return uiFragment(value.join('\u0001')).replaceAll('\u0001', () => String(parts[i++]));
}

function uiMessage(text) {
    const value = String(text ?? '').replace(/^Instruktors atbloķēja darbu$/, 'Nodarbību vadītājs atbloķēja darbu');
    if (uiLanguage !== 'en') return value;
    const translated = uiText(value);
    if (translated !== value) return translated;
    const prefix = Object.keys(EN_TEXT).find(key => key.length >= 15 && value.startsWith(key + ' '));
    return prefix ? EN_TEXT[prefix] + value.slice(prefix.length) : value;
}

let languageReloading = false;
function canChangeStudentLanguage() {
    return page === 'studentStart' || (page === 'student' && (!previewMode || !tutorialDone)) ||
        (page === 'result' && standalone && !!fbRouteHash && !!fbView);
}
function changeLanguage(language) {
    if (languageReloading || !['lv', 'en'].includes(language)) return;
    if ((standalone || previewMode) && !canChangeStudentLanguage()) return;
    if (language === uiLanguage) {
        $('languageDialog')?.close?.();
        return;
    }
    try {
        if (standalone && !previewMode && page === 'student' && !saveDraft()) {
            throw Error('Draft save failed');
        }
        localStorage.setItem(UI_LANG_KEY, language);
    }
    catch {
        notice = uiText('Valodu neizdevās mainīt. Pārbaudi, vai pārlūks var saglabāt datus.');
        noticeTone = 'warn';
        $('languageDialog')?.close?.();
        render();
        return;
    }
    saveWorkspace();
    if (standalone && page === 'result') replaceRoute(fbRouteHash);
    languageReloading = true;
    window.location.reload();
}
