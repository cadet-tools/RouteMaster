// Kopīgais abām RouteGo lapām (vadītāja un dalībnieka): elementi, valoda, tēma, QR un dialogi. Datu un vadītāja koda te nav.
const routeGoUI = (() => {
    function h(tag, props = {}, ...children) {
        const node = document.createElement(tag);
        for (const [key, value] of Object.entries(props || {})) {
            if (value === undefined || value === false || value === null) continue;
            if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
            else if (['value', 'checked', 'disabled', 'selected', 'readOnly'].includes(key)) node[key] = value;
            else node.setAttribute(key, value === true ? '' : value);
        }
        node.append(...children.flat(3).filter(c => c !== null && c !== undefined && c !== false && c !== ''));
        return node;
    }
    const en = () => document.documentElement.lang === 'en', t = (lv, english) => en() ? english : lv;
    const button = (label, onclick, cls = '', extra = {}) => h('button', { type: 'button', class: cls, onclick, ...extra }, label);
    const link = (label, href, cls = 'btn', extra = {}) => h('a', { class: cls, href, ...extra }, label);
    const chip = (label, cls = '') => h('span', { class: 'chip ' + cls }, label);
    const field = (label, control, hint = '') => h('label', { class: 'go-field' }, h('span', {}, label), control, hint && h('small', { class: 'muted' }, hint));
    // Izvēles rūtiņu grupa. Katrai rūtiņai ir savs `label`; ja arī grupa būtu `label`, pirmā rūtiņa saņemtu visu grupas tekstu un klikšķus uz virsraksta.
    let groups = 0;
    const choices = (label, items, hint = '') => {
        const id = 'go-choices-' + ++groups;
        return h('div', { class: 'go-field go-choices', role: 'group', 'aria-labelledby': id, ...(hint && { 'aria-describedby': id + '-hint' }) }, h('span', { id }, label), h('div', { class: 'go-checks' }, items), hint && h('small', { class: 'muted', id: id + '-hint' }, hint));
    };
    const icon = name => {
        const d = { sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', moon: 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z', back: 'M15 5l-7 7 7 7' }[name];
        const box = document.createElement('span');
        box.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
        return box.firstChild;
    };
    // Galvene: valoda paliek norādītajā atslēgā, tēma ir kopīga visai Route saimei.
    function header(key) {
        const language = document.getElementById('language'), theme = document.getElementById('theme');
        const english = localStorage.getItem(key) === 'en';
        document.documentElement.lang = english ? 'en' : 'lv';
        language.textContent = english ? 'EN' : 'LV'; language.setAttribute('aria-label', t('Mainīt valodu', 'Change language'));
        language.addEventListener('click', () => { localStorage.setItem(key, english ? 'lv' : 'en'); location.reload(); });
        const paint = () => {
            const dark = document.documentElement.dataset.theme === 'dark', name = dark ? t('Ieslēgt gaišo izskatu', 'Turn on the light theme') : t('Ieslēgt tumšo izskatu', 'Turn on the dark theme');
            theme.replaceChildren(icon(dark ? 'sun' : 'moon')); theme.setAttribute('aria-label', name); theme.title = name;
        };
        theme.addEventListener('click', () => setStyle(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
        new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        paint();
    }
    function qr(text, label, size = 0) {
        const canvas = h('canvas', { 'aria-label': label, role: 'img' });
        drawQR(text, canvas, size);
        return h('div', { class: 'go-qr' }, canvas);
    }
    // Garu kodu rāda pa daļām, kas mainās pašas (kopīgais formāts RCS1).
    function movingQr(text, label) {
        const frames = qrFrames(text), canvas = h('canvas', { 'aria-label': label, role: 'img' }), note = h('p', { class: 'muted' });
        let i = 0;
        const show = () => { drawQR(frames[i], canvas); note.textContent = frames.length > 1 ? t('Daļa ', 'Part ') + (i + 1) + t(' no ', ' of ') + frames.length : ''; };
        show();
        if (frames.length > 1) { const timer = setInterval(() => { if (!canvas.isConnected) return clearInterval(timer); i = (i + 1) % frames.length; show(); }, 800); }
        return h('div', { class: 'go-qr' }, canvas, frames.length > 1 && note);
    }
    // Apstiprinājums vai nosaukuma ievade. `run` var mest kļūdu ar lietotājam saprotamu tekstu.
    function ask({ title, text, value, ok, cancel, danger, run }) {
        const input = value === undefined ? null : h('input', { type: 'text', maxlength: 120, value, 'aria-label': title }), error = h('p', { class: 'field-err', role: 'alert' });
        const yes = h('button', { type: 'submit', class: danger ? 'danger' : 'primary', disabled: danger }, ok), secret = danger && routeGoModel.newCode(5);
        // Dzēšana kā pārējos Route rīkos: slīdnis līdz galam un tad kods.
        const typed = danger && h('label', { class: 'go-field', hidden: true }, h('span', {}, t('Ieraksti kodu ', 'Type the code ') + secret), h('input', { type: 'text', maxlength: 5, autocomplete: 'off', autocapitalize: 'characters', oninput: e => { yes.disabled = e.target.value.trim().toUpperCase() !== secret; } }));
        const slide = danger && h('label', { class: 'go-field' }, h('span', {}, t('Pavelc slīdni līdz galam', 'Slide to the end')), h('input', { type: 'range', min: 0, max: 100, value: 0, oninput: e => { if (+e.target.value >= 100) { e.target.disabled = true; typed.hidden = false; typed.lastChild.focus(); } } }));
        const box = h('dialog', { class: 'go-dialog', 'aria-label': title, onclose: () => box.remove() }, h('form', { onsubmit: async e => {
            e.preventDefault();
            if (input && !input.value.trim()) { error.textContent = t('Ieraksti nosaukumu.', 'Enter a name.'); input.focus(); return; }
            try { await run(input?.value.trim()); box.close(); } catch (problem) { error.textContent = routeGoModel.explain(problem, en()); }
        } }, h('h2', {}, title), text && h('p', {}, text), input, slide, typed, error,
        h('div', { class: 'row go-end' }, button(cancel || t('Atcelt', 'Cancel'), () => box.close()), yes)));
        document.body.append(box); box.showModal(); input?.select();
        return box;
    }
    async function copyText(text) {
        try { await navigator.clipboard.writeText(text); return true; } catch { }
        const area = h('textarea', { readOnly: true, value: text, class: 'go-copy' });
        (document.querySelector('dialog[open]') || document.body).append(area); area.select();
        try { return document.execCommand('copy'); } catch { return false; } finally { area.remove(); }
    }
    const browser = () => { const ua = navigator.userAgent; return /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : t('Pārlūks nav noteikts', 'Unknown browser'); };
    function download(blob, name) { const a = h('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    return { h, en, t, button, link, chip, field, choices, icon, header, qr, movingQr, ask, copyText, browser, download };
})();
