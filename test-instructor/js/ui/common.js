// Kopīgie UI elementi.
const connectionHelp = uiText('Plānā līnija zem augšējās joslas rāda savienojuma stāvokli. Zaļa līnija nozīmē, ka rīks ir tiešsaistē. Sarkana līnija nozīmē, ka rīks darbojas bezsaistē. Ja savienojums pazūd darba laikā, vari turpināt darbu.');
const ICONS = {
    cloud: 'M7 18.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 17.8 9 4.75 4.75 0 0 1 17.25 18.5H7Z',
    key: 'M15 14a5 5 0 1 0-5-5 5 5 0 0 0 5 5ZM11.5 12.5 3 21v-4h3v-3h3',
    bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16M10 20a2 2 0 0 0 4 0',
    home: 'M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5',
    route: 'M5 19a2 2 0 1 0 0-.01M19 5a2 2 0 1 0 0-.01M7 18c6 0 4-6 8-7s4-4 4-4',
    sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4',
    arrow: 'M5 12h14M13 6l6 6-6 6',
    chevDown: 'M6 9l6 6 6-6',
    play: 'M8 5l11 7-11 7z',
    present: 'M3 5h18v11H3zM8 20h8M12 16v4',
    qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2M14 18h2v2h4',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0',
    share: 'M18 8a3 3 0 1 0-3-3M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
    search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20',
    scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16',
    results: 'M5 20V10M12 20V4M19 20v-7',
    flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
    phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
    createCard: 'M10 17l-2 2-5 2 2-5L16.75 4.25a2.83 2.83 0 0 1 4 4L18 11M14.75 6.25l4 4M5 16l3 3M22 17.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM15.5 17.5h4M17.5 15.5v4',
    edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
    table: 'M3 5h18v14H3zM3 10h18M3 15h18M9 5v14',
    list: 'M8 6h12M8 12h12M8 18h12M4 6h0M4 12h0M4 18h0',
    phone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
    monitor: 'M3 4h18v12H3zM8 20h8M12 16v4',
    refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
    grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
    dock: 'M3 4h18v16H3zM15 4v16',
    undock: 'M4 8h12v12H4zM8 4h12v12',
    calc: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM7 6h10v4H7zM8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01',
    data: 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h0',
    menu: 'M4 7h16M4 12h16M4 17h16',
    sidebar: 'M3 5h18v14H3zM9 5v14',
    airplane: 'M12 2c1.1 0 2 1 2 2.2V9l7 5v2l-7-2v4l2 2v2l-4-1-4 1v-2l2-2v-4l-7 2v-2l7-5V4.2C10 3 10.9 2 12 2Z',
    sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
    auto: 'M12 3a9 9 0 1 0 0 18V3z M12 3a9 9 0 0 1 0 18',
    plus: 'M12 5v14M5 12h14',
    x: 'M6 6l12 12M18 6 6 18',
    book: 'M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h6',
    eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
    eyeoff: 'M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.4-1M9.9 9.9a3 3 0 0 0 4.2 4.2',
};
// Saglabā vertikālo ritināšanu un reaģē tikai uz izteiktu horizontālu vilcienu.
function bindHorizontalSwipe(element, action, canStart = () => true) {
    let start;
    element.addEventListener('touchstart', event => {
        start = event.touches.length === 1 && canStart(event) ? event.touches[0] : null;
    }, { passive: true });
    element.addEventListener('touchcancel', () => { start = null; });
    element.addEventListener('touchend', event => {
        const first = start;
        start = null;
        if (!first || event.touches.length) return;
        const end = [...event.changedTouches].find(touch => touch.identifier === first.identifier);
        if (!end) return;
        const dx = end.clientX - first.clientX, dy = end.clientY - first.clientY;
        if (Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy) * 1.6 && action(Math.sign(dx)) && event.cancelable) {
            event.preventDefault();
        }
    }, { passive: false });
}
function icon(n) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[n] || ''}"/></svg>`; }
const LOGO = `<svg viewBox="0 0 34 34" aria-hidden="true"><rect x="1" y="1" width="32" height="32" rx="9" fill="var(--accent)"/><path d="M8 25 13 16l5 5 8-12" fill="none" stroke="var(--accent-ink)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="26" cy="9" r="3" fill="none" stroke="var(--accent-ink)" stroke-width="2"/><path d="M5.5 25.5 8 21l2.5 4.5z" fill="var(--accent-ink)"/></svg>`;
function entryBrand(student) {
    const attribution = student ? uiText`<small class="entry-attribution">Darbina <span>Route<span>Check</span></span></small>` : '';
    return `<div class="brand entry-brand">${LOGO}<div class="entry-wordmark"><b>Route<span>${student ? 'Write' : 'Check'}</span></b>${attribution}</div></div>`;
}
function presentationBrand() { return `<div class="pv-brand"><i class="cadet-mark" role="img" aria-label="${APP.developer}"></i><span class="brand">${LOGO}<b>Route<span>Check</span></b></span></div>`; }
function btn(s, a, v = '', c = '') { return `<button class="${c}" data-a="${a}" data-v="${E(v)}">${uiText(s)}</button>`; }
function fileDrop(id, accept, label, action, buttonClass = '') {
    return uiText`<div class="file-drop" data-file-drop="${id}">${btn(label, action, '', buttonClass)}<span class="file-drop-hint">vai ievelc failu šeit</span><input id="${id}" type="file" accept="${accept}" hidden></div>`;
}
// RouteWrite neprasa pieteikšanās datus. Atspējo ievades vēsturi un biežāko paroļu pārvaldnieku ieteikumus.
const LEARNER_ENTRY_ATTR = 'autocomplete="off" data-form-type="other" data-1p-ignore data-lpignore="true" data-bwignore="true"';
function input(k, v, attr = '', ph = '', digits = 8) { const c = isCoordinateField(k); return `<input class="${c ? 'mono' : ''}" value="${E(v)}" placeholder="${E(ph)}" ${c ? `maxlength="${digits + (String(v).includes('_') || (typeof coordEntryMode === 'function' && digits >= 6 && coordEntryMode() === 'square') ? 2 : 0)}" inputmode="numeric" pattern="[0-9]{${digits}}" enterkeyhint="next"` : k === 'angle' || k === 'distance' ? 'inputmode="decimal" enterkeyhint="next"' : 'enterkeyhint="next"'} autocapitalize="off" autocorrect="off" spellcheck="false" ${attr}>`; }
// Lapas virsraksts ar apakšvirsrakstu un darbībām labajā pusē.
function header(t, s = '', action = '') { const pick = typeof pageGroupPicker === 'string' ? pageGroupPicker : ''; if (pick) pageGroupPicker = ''; return `<div class="page-head"><div><h1>${t}</h1>${s ? `<p class="sub">${s}</p>` : ''}${pick}</div>${action ? `<div class="actions">${action}</div>` : ''}</div>`; }
function sheet() { const n = task().n; return uiText`<div class="sheet-wrap"><div class="sheet"><h2>Maršruta kartīņa</h2><div class="who-line">Vārds, uzvārds, kurss, grupa: ${E(name)}, ${E(studentGroup)}${studentSchool.trim() ? ', ' + E(studentSchool) : ''}${studentIns.trim() ? uiText`<br>Nodarbību vadītājs: ${E(studentIns)}` : ''}</div><table><colgroup><col style="width:5%"><col style="width:15%"><col style="width:15%"><col style="width:11%"><col style="width:11%"><col style="width:15%"><col style="width:14%"><col style="width:14%"></colgroup><thead><tr><th>N.<br>P.<br>K.</th>${fields.map(([k, l]) => `<th>${l}</th>`).join('')}</tr></thead><tbody>${answers.map((a, i) => `<tr><td>${i + 1}.</td>${fields.map(([k]) => `<td>${k === 'from' ? `<span class="tiny">${E(ptShort(ptNames(n)[i]))}</span>` : k === 'to' ? `<span class="tiny">${E(ptShort(ptNames(n)[i + 1]))}</span>` : ''}${String(a[k] ?? '').trim() || (limitedAnswer(k, i) && answerAllowance(k, i).rejected) ? `<span class="hw">${reviewValue(k, i, a[k])}</span>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table><div class="watermark"><span>${E(name)} · ${E(attempt.slice(0, 6))} · PRIEKŠSKATĪJUMS</span></div></div></div>`; }
const fmtTime = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };

// Tēma un stils: js/core/theme.js.
