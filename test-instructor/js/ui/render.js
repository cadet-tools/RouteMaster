// Apvalks: augšējā josla, sānu izvēlne (dators), apakšējā josla (telefons), kājene, ūdenszīme.
const NAV = () => routeMasterNavigation([
    [uiText('Nodarbība'), [['home', 'home', uiText('Pārskats')], ['qr', 'qr', uiText('Uzdevuma QR')], ['transfer', 'scan', uiText('Saņemt darbus')], ['review', 'results', uiText('Rezultāti'), subs.length], ['incidents', 'flag', uiText('Pārkāpumi'), incidents.length, incidents.length > 0], ['permissions', 'key', uiText('Atļaujas'), permissions.length]]],
    [uiText('Uzdevums'), [['editor', 'route', uiText('Maršruta kartīte')], ['settings', 'sliders', uiText('Vērtēšana un laiks')], ['student', 'phone', uiText('Izglītojamā skats')]]],
    [uiText('Vispārīgi'), [['tasks', 'list', uiText('Visi uzdevumi'), cardFamilies().length], ['move', 'share', uiText('Pārsūtīšana')], ['workspace', 'cloud', uiText('Darba vide')], ['data', 'data', uiText('Dati un kopija')], ['prefs', 'user', uiText('Iestatījumi')], ['help', 'book', 'Instrukcija'], ['about', 'info', uiText('Par rīku')]]],
]);
const TABS = [['home', 'home', uiText('Pārskats')], ['editor', 'route', uiText('Kartīte')], ['transfer', 'scan', uiText('Saņemt')], ['review', 'results', uiText('Rezultāti')], ['menu', 'menu', uiText('Vairāk')]];
let navCollapsed = false;
const navToggleLabel = () => navCollapsed ? uiText('Atvērt sānu navigāciju') : uiText('Sakļaut sānu navigāciju');
function toggleDesktopNav(button) {
    navCollapsed = !navCollapsed;
    $('layout').classList.toggle('nav-collapsed', navCollapsed);
    button.setAttribute('aria-expanded', String(!navCollapsed));
    button.setAttribute('aria-label', navToggleLabel());
    button.setAttribute('data-tooltip', navToggleLabel());
}
function navButton([p, ic, l, count, alert]) { return `<button class="nav-item ${page === p ? 'active' : ''}" data-tooltip="${E(l)}" data-a="page" data-v="${p}" ${page === p ? 'aria-current="page"' : ''}>${icon(ic)}<span>${l}</span>${count !== undefined ? `<span class="count ${alert ? 'alert' : ''}">${count}</span>` : ''}</button>`; }
const showingWorkspaceEntry = () => !standalone && !previewMode && page === 'account';
function renderNav() {
    const entry = showingWorkspaceEntry();
    $('navControls').innerHTML = standalone || previewMode || entry || presentWin ? '' :
        uiText`<h2 class="nav-heading">Izvēlne</h2><button type="button" class="iconbtn ghost nav-toggle" data-a="toggleDesktopNav" aria-controls="nav" aria-expanded="${!navCollapsed}" aria-label="${navToggleLabel()}" data-tooltip="${navToggleLabel()}">${icon('sidebar')}</button>`;
    $('nav').innerHTML = standalone || previewMode || entry ? '' : NAV().map(([g, items]) => `<div class="nav-title">${g}</div>` + items.map(navButton).join('')).join('');
    const tb = $('tabbar'); if (tb) tb.innerHTML = standalone || previewMode || entry ? '' : TABS.map(([p, ic, l]) => `<button class="${page === p || (p === 'menu' && !TABS.some(t => t[0] === page)) ? 'active' : ''}" data-a="page" data-v="${p}">${icon(ic)}<span>${l}</span></button>`).join('');
}
function sessionLabel(record) {
    return [record.group, record.school || record.published?.school].filter(Boolean).join(' · ') || uiText('Grupa nav norādīta');
}
function sessionCategory(record) {
    return !record.published ? 'draft' : record.closed || phaseOf(record.published) === 'ended' ? 'ended' : 'published';
}
function sessionStatus(record) {
    return { draft: uiText('Melnraksts'), ended: uiText('Laiks beidzies'), published: uiText('Publicēts') }[sessionCategory(record)];
}
function cardCategory(family) {
    const categories = family.sessions.map(sessionCategory);
    if (!categories.length) return sessionCategory(family.card);
    return categories.includes('published') ? 'published' : categories.includes('draft') ? 'draft' : 'ended';
}
function groupedTaskOptions(items, category, option) {
    const groups = { published: [], draft: [], ended: [] };
    for (const item of items) groups[category(item)].push(option(item));
    return [
        ['published', uiText('Publicētie uzdevumi')],
        ['draft', uiText('Melnraksti un kopijas')],
        ['ended', uiText('Noslēgtās nodarbības')],
    ].filter(([key]) => groups[key].length)
        .map(([key, label]) => `<optgroup label="${E(label)}">${groups[key].join('')}</optgroup>`).join('');
}
function cardOptionLabel(record) {
    return record.title + (record.group && !record.cardTemplate ? ' (' + sessionLabel(record) + ')' : '');
}
function taskSwitcher() {
    const current = cardRootId(activeRecord()), families = cardFamilies();
    const select = uiText`<select class="taskswitch" id="cardSwitch" aria-label="Maršruta kartīte">${groupedTaskOptions(families, cardCategory, family =>
        `<option value="${E(family.card.id)}" ${family.id === current ? 'selected' : ''}>${E(cardOptionLabel(family.card))}</option>`)}</select>`;
    return select;
}
// Grupas izvēle (6.17.3): lapās, kuru dati ir katrai grupai savi (Pārskats, Rezultāti, Pārkāpumi, Atļaujas, Vērtēšana un laiks).
// Galvenē paliek tikai kartītes izvēle.
const GROUP_PICKER_PAGES = ['home', 'review', 'incidents', 'permissions', 'settings'];
// Pārējās lapās, kur svarīgi zināt, kuras grupas datos strādā, redzama atvērtā grupa (bez izvēles).
const GROUP_CONTEXT_PAGES = ['editor', 'student', 'retake', 'transfer'];
function groupContext() {
    const rec = activeRecord(), current = cardRootId(rec), family = cardFamilies().find(item => item.id === current);
    if (!family?.sessions.length) return '';
    const what = retakeGroup(rec)?.cardId ? uiText`Atvērta grupa: <b>${E(sessionLabel(retakeGroup(rec)))}</b> · ${E(groupStatus(rec))}` : uiText('Atvērti kartītes iestatījumi (bez grupas)');
    const extra = page === 'transfer' ? uiText(' · saņemtie darbi tiek piešķirti savai grupai automātiski') : page === 'editor' && rec?.cardId ? uiText(' · izmaiņas attiecas tikai uz šo grupu') : '';
    return `<p class="grp-context">${what}${extra} ${btn(uiText('Grupas'), 'page', 'qr', 'sm ghost')}</p>`;
}
let pageGroupPicker = '';
function groupPicker() {
    const current = cardRootId(activeRecord()), family = cardFamilies().find(item => item.id === current);
    if (!family?.sessions.length) return '';
    const currentRecord = activeRecord();
    const retake = currentRecord?.retake && retakeGroup(currentRecord) !== currentRecord
        ? uiText`<option value="${E(currentRecord.id)}" selected>${E(sessionLabel(retakeGroup(currentRecord)))} · Pārkārtojums</option>` : '';
    const opt = r => `<option value="${E(r.id)}" ${r.id === workspace.activeId ? 'selected' : ''}>${E(sessionLabel(r))}</option>`;
    const parts = [['active', uiText('Aktīvās grupas'), r => groupActive(r)], ['draft', uiText('Vēl nav sāktas'), r => groupPhase(r) === 'draft'], ['ended', uiText('Beigušās'), r => groupPhase(r) === 'ended']]
        .map(([, label, test]) => [label, family.sessions.filter(test)]).filter(([, list]) => list.length)
        .map(([label, list]) => `<optgroup label="${E(label)}">${list.map(opt).join('')}</optgroup>`).join('');
    const tpl = family.card.cardTemplate ? uiText`<option value="${E(family.card.id)}" ${workspace.activeId === family.card.id ? 'selected' : ''}>Bez grupas — kartītes iestatījumi</option>` : '';
    return uiText`<div class="grp-picker"><label for="taskSwitch">Grupa</label><select class="taskswitch" id="taskSwitch" aria-label="Grupa">${tpl}${retake}${parts}</select></div>`;
}
const instructorHistory = [];
let instructorView = null;
let returningInstructorView = false;
function rememberInstructorView() {
    if (standalone || previewMode || presentWin || presentMode || page === 'feedbackPresent') return;
    if (instructorView && !returningInstructorView &&
        (instructorView.page !== page || instructorView.taskId !== workspace.activeId)) {
        instructorHistory.push({ ...instructorView, scroll: window.scrollY || 0,
            tableScroll: document.querySelector('.editor-scroll')?.scrollLeft || 0 });
        if (instructorHistory.length > 40) instructorHistory.shift();
    }
    instructorView = { page, taskId: workspace.activeId, rowIndex, resultId: subs[active]?.id };
}
function canGoBackInstructor() {
    return !standalone && !previewMode && !presentWin && !presentMode && page !== 'feedbackPresent' &&
        !returningInstructorView && instructorHistory.some(view => workspace.tasks[view.taskId]);
}
async function goBackInstructor() {
    if (!canGoBackInstructor()) return;
    let view;
    do { view = instructorHistory.pop(); } while (!workspace.tasks[view.taskId]);
    returningInstructorView = true;
    try {
        stopUnlockCamera();
        if (view.taskId !== workspace.activeId) await activate(view.taskId);
        page = view.page;
        rowIndex = Math.min(view.rowIndex, Math.max(0, refs.length - 1));
        if (view.resultId && page === 'review') active = subs.findIndex(result => result.id === view.resultId);
        if (page === 'qr' && publicTask) await publish(true);
        if (page === 'student' && !attempt) resetStudent();
    } finally { returningInstructorView = false; }
    instructorView = null;
    render();
    const table = document.querySelector('.editor-scroll');
    if (table) table.scrollLeft = view.tableScroll;
    const back = $('instructorBack');
    if (back) back.focus?.({ preventScroll: true });
    else document.querySelector('.brand-reload')?.focus({ preventScroll: true });
    window.scrollTo?.({ top: view.scroll, behavior: 'instant' });
}
bindHorizontalSwipe(document, direction => {
    if (direction !== 1 || !canGoBackInstructor()) return false;
    $('instructorBack')?.click();
    return true;
}, event => {
    const x = event.touches[0].clientX;
    if (x < 16 || x > 56 || !canGoBackInstructor() || openSelectMenu || calc.open || scanOv ||
        document.querySelector('dialog[open], #createMenu[open]')) return false;
    const target = event.target;
    return !!target.closest?.('#main') && !target.closest('input, textarea, select, button, a, [contenteditable], [role="region"]') &&
        !event.composedPath().some(node => node.clientWidth > 0 && node.scrollWidth > node.clientWidth &&
            /auto|scroll/.test(getComputedStyle(node).overflowX));
});
function renderTop() {
    const entry = showingWorkspaceEntry();
    const tp = themePref();
    const themeBtn = uiText`<button class="iconbtn ghost" data-a="theme" data-tooltip="Stils: ${E(STYLES.find(x => x[0] === tp)?.[1] || '')}" aria-label="Mainīt stilu">${icon(tp === 'auto' ? 'auto' : document.documentElement.dataset.theme === 'light' ? 'sun' : 'moon')}</button>`;
    const calcBtn = entry || !calculatorAvailable() ? '' : (standalone || previewMode) && page === 'student'
        ? uiText`<button class="calc-top${tutorialNeedsCalc() ? ` calc-prompt${tutorialError ? ' missed' : ''}` : calcNudgeTimer && canNudgeCalc() ? ' calc-nudge' : ''}" data-calc-open="1" data-tooltip="Kalkulators" aria-label="Atvērt kalkulatoru">${icon('calc')}</button>`
        : uiText`<button class="iconbtn ghost calc-open-btn" data-calc-open="1" data-tooltip="Kalkulators" aria-label="Atvērt kalkulatoru">${icon('calc')}</button>`;
    const studentBrand = (standalone || previewMode) && ['student', 'result', 'studentStart'].includes(page);
    const infoBtn = studentBrand ? uiText`<button type="button" class="iconbtn ghost student-info" data-a="studentAbout" aria-label="Par rīku" aria-haspopup="dialog" aria-controls="studentAbout" data-tooltip="Par rīku">${icon('info')}</button>` : '';
    const showLanguage = studentBrand ? canChangeStudentLanguage() : !standalone && !previewMode && !presentWin;
    const languageBtn = showLanguage ? uiText`<button type="button" class="iconbtn ghost ${studentBrand ? 'student-language' : ''}" data-a="languageDialog" aria-label="Mainīt valodu" aria-haspopup="dialog" aria-controls="languageDialog" data-tooltip="Mainīt valodu">${uiLanguage.toUpperCase()}</button>` : '';
    const brand = routeFamily.brand(studentBrand ? "RouteWrite" : "RouteMaster", uiLanguage === "en");
    const brandControl = studentBrand && page === 'student'
        ? uiText`<button type="button" class="brand brand-kb" data-kb-close aria-label="Aizvērt tastatūru (RouteWrite logo)">${brand}</button>`
        : standalone || previewMode || presentWin || entry
        ? `<div class="brand">${brand}</div>`
        : uiText`<button type="button" class="brand brand-reload" data-a="reloadInstructor" aria-label="${uiLanguage === 'en' ? 'Reload RouteMaster' : 'Pārlādēt RouteMaster'}">${brand}</button>`;
    const controls = $('instructorControls');
    const backBtn = !entry && canGoBackInstructor() ? uiText`<button id="instructorBack" type="button" class="iconbtn ghost instructor-back" data-a="instructorBack" aria-label="Atpakaļ" data-tooltip="Atpakaļ">${icon('arrow')}</button>` : '';
    const cloudBtn = !entry && !standalone && !previewMode && !presentWin && (cloudLinked() || cloudPass) ? `<button type="button" id="cloudInd" class="iconbtn ghost cloud-ind ${cloudState}" data-a="${cloudPass ? 'page' : 'cloudSyncNow'}"${cloudPass ? ' data-v="workspace"' : ''} data-tooltip="${E(cloudIndicatorLabel())}" aria-label="${E(cloudIndicatorLabel())}">${icon('cloud')}<span class="cloud-dot" aria-hidden="true"></span></button>` : '';
    $('top').innerHTML = `${backBtn}${brandControl}<div class="spacer"></div><div id="desktopInstructorControls"></div>${cloudBtn}${calcBtn}${infoBtn}${(!standalone && !previewMode && !presentWin && !presentMode && page !== "feedbackPresent") ? routeFamily.menu("RouteMaster", uiLanguage === "en", null, null) : ""}${languageBtn}${themeBtn}${(standalone || previewMode || entry) ? '' : uiText`<button class="profbtn" data-a="page" data-v="prefs" data-tooltip="${E(profileButtonLabel())}" aria-label="${E(profileButtonLabel())}">${profileButtonContents()}</button>`}`;
    controls.innerHTML = standalone || previewMode || presentWin || entry ? '' : uiText`${taskSwitcher()}
        <details class="create-menu" id="createMenu">
            <summary class="iconbtn ghost" aria-label="Izveidot" data-tooltip="Izveidot">${icon('createCard')}</summary>
            <div class="create-actions">
                ${btn(uiText('Jauna kartīte'), 'newTask', '', 'ghost')}
                ${btn(uiText('Jauna grupas nodarbība'), 'newGroup', '', 'ghost')}
            </div>
        </details>`;
    placeInstructorControls(controls);
    updateConnectionStatus();
}
const mobileInstructorLayout = window.matchMedia?.('(max-width:900px)');
function placeInstructorControls(controls) {
    const mobileNav = $('mobileInstructorNav'), desktop = $('desktopInstructorControls');
    const parent = mobileInstructorLayout?.matches ? mobileNav : desktop;
    if (controls.parentElement === parent) return;
    closeSelectMenu();
    parent?.prepend?.(controls);
}
mobileInstructorLayout?.addEventListener('change', () => placeInstructorControls($('instructorControls')));
function dismissOutsideCreateMenu(event) {
    const menu = $('createMenu');
    if (menu?.open && !event.composedPath().includes(menu)) menu.open = false;
}
for (const event of ['pointerdown', 'touchstart', 'click', 'focusin']) {
    document.addEventListener(event, dismissOutsideCreateMenu, { capture: true, passive: true });
}
document.addEventListener('keydown', e => {
    const menu = $('createMenu');
    if (e.key !== 'Escape' || !menu?.open || !menu.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    menu.open = false;
    menu.querySelector('summary').focus();
});
const privacyControl = () => uiText`<button type="button" class="privacy-trigger" data-a="privacy"${standalone || previewMode || showingWorkspaceEntry() ? ' aria-haspopup="dialog" aria-controls="studentPrivacy"' : ''}>Privātuma politika</button>`;
function languageOptions() {
    return uiText`<div class="row language-options" role="group" aria-label="Saskarnes valoda">
        <button type="button" class="${uiLanguage === 'lv' ? 'primary' : ''}" data-a="language" data-v="lv" lang="lv" aria-pressed="${uiLanguage === 'lv'}">Latviešu</button>
        <button type="button" class="${uiLanguage === 'en' ? 'primary' : ''}" data-a="language" data-v="en" lang="en" aria-pressed="${uiLanguage === 'en'}">English</button>
    </div>`;
}
function showLanguageDialog() {
    if (presentWin || ((standalone || previewMode) && !canChangeStudentLanguage())) return;
    const dialog = $('languageDialog');
    if (dialog.open) return;
    dialog.innerHTML = uiText`<div class="section-title"><h2 id="languageDialogTitle">Saskarnes valoda</h2><form method="dialog"><button class="iconbtn ghost" aria-label="Aizvērt">${icon('x')}</button></form></div>${languageOptions()}`;
    dialog.showModal();
}
function privacyPage() {
    return header(uiText('Privātuma politika'), uiLanguage === 'en' ? 'RouteCheck and RouteWrite' : 'RouteCheck un RouteWrite') + uiText('<article class="card privacy-policy" id="privacyPageBody" tabindex="-1" aria-label="Privātuma politikas teksts"></article>');
}
let privacySource;
function readPrivacyPolicy() {
    privacySource ||= fetch(uiLanguage === 'en' ? 'privacy-en.html' : 'privatums.html').then(async response => {
        if (!response.ok) throw Error();
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        const article = doc.querySelector('.privacy-policy');
        if (!article) throw Error();
        return article;
    }).catch(error => { privacySource = null; throw error; });
    return privacySource;
}
async function loadPrivacyBody(container, studentView = false) {
    container.innerHTML = uiText('<p class="muted" role="status">Ielādē privātuma politiku…</p>');
    try {
        const copy = (await readPrivacyPolicy()).cloneNode(true);
        for (const link of copy.querySelectorAll('a')) {
            if (studentView) link.replaceWith(link.textContent);
            else { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
        }
        container.replaceChildren(...copy.childNodes);
    } catch {
        container.innerHTML = uiText('<p role="status">Privātuma politiku neizdevās ielādēt.</p>') + btn(uiText('Mēģināt vēlreiz'), 'privacyRetry', '', 'sm mt');
    }
}
function showStudentPrivacy(studentView = true) {
    const dialog = $('studentPrivacy');
    if (dialog.open) return;
    dialog.showModal();
    loadPrivacyBody($('studentPrivacyBody'), studentView);
}
function showStudentAbout() {
    if (!(standalone || previewMode) || !['student', 'studentStart', 'result'].includes(page)) return;
    const dialog = $('studentAbout');
    if (dialog.open) return;
    dialog.innerHTML = uiText`<div class="section-title"><h2 id="studentAboutTitle">Par rīku</h2><form method="dialog"><button class="iconbtn ghost" aria-label="Aizvērt" autofocus>${icon('x')}</button></form></div>
        <p><b>RouteWrite</b> ir RouteMaster izglītojamā darba vide.</p>
        <h3>Kā pildīt un iesniegt</h3>
        <ol class="guide mt-s">
            <li>Noskenē nodarbību vadītāja uzdevuma QR vai ielīmē saiti RouteWrite sākuma ekrānā. Izpildi pamācību un norādi vārdu, uzvārdu, grupu vai kursu un skolu. Izvēlies vai ieraksti nodarbību vadītāju.</li>
            <li>Ievadi tik ciparu, cik norādīts koordinātu laukā. Raksti X un tad Y vienā laukā bez atstarpēm.</li>
            <li>Aizpildītā laukā acs ikona atklāj atbildi, zīmulis sāk labošanu.</li>
            <li>Ja maršrutā atkārtojas punkta nosaukums, ievadītās koordinātes aizpildās arī citos šā punkta laukos. Pārskati atbildes ar <b>Pārskatīt kartīti</b>. Datorā vari arī uzreiz spiest <b>Iesniegt darbu</b> zem tabulas.</li>
            <li>Ja kartītei ir lauku limiti, ievade tiek saglabāta, pārejot citā laukā vai nospiežot Enter. Rakstzīmes pēc noteiktā laika tiek paslēptas. Bloķētam laukam vari lūgt labošanas atļauju ar atslēgas pogu.</li>
            <li>Papīra kartītes skats un kalkulators ir pieejami, ja nodarbību vadītājs tos atļāvis šajā uzdevumā.</li>
            <li>Parādi nodarbību vadītājam iesnieguma QR. Ja lapa aizveras, atver RouteWrite tajā pašā pārlūkā, lai atgrieztos pie sava darba vai vēl pieejamā iesnieguma QR.</li>
            <li>Iesnieguma skatā vari lūgt atļauju labot darbu, kamēr iesnieguma QR vēl ir derīgs.</li>
            <li>Pēc iesniegšanas ar „Lūgt labot iesniegumu” parādi atļaujas pieprasījuma QR. Pēc nodarbību vadītāja atļaujas nolasīšanas tev ir 3 minūtes labošanai.</li>
        </ol>
        <h3>Kā apskatīt vērtējumu</h3>
        <p>Iesnieguma skatā spied <b>Skenēt rezultāta QR</b> un noskenē tieši tev parādīto kodu tajā pašā telefonā un pārlūkā. Redzēsi punktus, procentus un nodarbību vadītāja izvēlēto vērtējumu, kā arī to, kuros laukos kļūdījies.</p>
        <p>Kopsavilkums ir pieejams desmit minūtes no pirmās saņemšanas tajā pašā pārlūkā.</p>
        <h3>Interneta savienojums</h3><p>${connectionHelp}</p>
        <p>${privacyControl()}</p>
        <p class="muted">RouteCheck ${VERSION} · Izstrādātājs ${E(APP.developer)}</p>`;
    dialog.showModal();
}
function installedApp() {
    return navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true;
}
function browserLabel() {
    const ua = navigator.userAgent || '';
    if (installedApp()) return uiText('Tīmekļa lietotne');
    if (/Edg(?:A|iOS)?\//.test(ua)) return 'Edge';
    if (/FxiOS|Firefox\//.test(ua)) return 'Firefox';
    if (/SamsungBrowser/.test(ua)) return 'Samsung Internet';
    if (/; wv\)|Instagram|FBAN|FBAV|MicroMessenger|Line\//i.test(ua)) return uiText('Iebūvēts pārlūks');
    if (/CriOS|Chrome\//.test(ua)) return 'Chrome';
    if (/Version\/.+Safari\//.test(ua)) return 'Safari';
    if (/iPad|iPhone|iPod/.test(ua)) return uiText('Iebūvēts pārlūks');
    return uiText('Pārlūks nav noteikts');
}
// Kājene ar izstrādātāja logo (arī izglītojamā skatā).
function renderFoot() {
    const f = $('foot');
    // Datorā: „Izstrādātājs: cadet.lv” + logo; telefonā (CSS): logo centrā, zem tā „© cadet.lv”.
    const credit = uiText`<span class="dev-text"><span class="dev-full">Izstrādātājs: ${APP.developer}</span><span class="dev-copy">© ${APP.developer}</span></span><i class="cadet-mark" role="img" aria-hidden="true"></i>`;
    const brand = standalone || previewMode
        ? `<span class="dev-logo">${credit}</span>`
        : uiText`<a class="dev-logo" href="${APP.url}" target="_blank" rel="noopener" aria-label="Izstrādātājs: ${APP.developer}">${credit}</a>`;
    f.innerHTML = uiText`${brand}<span class="foot-meta"><span>RouteMaster ${VERSION}</span><span>Dati paliek tavā ierīcē</span><span>${browserLabel()}</span>${privacyControl()}</span>`;
}
// Ūdenszīme: izglītojamā vārds, darba kods un laiks pāri visam darbam — ekrānuzņēmumu var izsekot līdz konkrētam darbam.
function renderWatermark() {
    const el = $('wm'); if (!el) return;
    const on = page === 'student' && task().strict && tutorialDone && !['tutorial', 'testResult', 'sent'].includes(subview) && lockedUntil <= Date.now();
    el.hidden = !on; if (!on || !el.style) return;
    const t = new Date(), stamp = t.toLocaleDateString('lv-LV') + ' ' + t.toLocaleTimeString('lv-LV', { hour: '2-digit', minute: '2-digit' });
    const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
    const l1 = esc((name.trim() || uiText('Vārds nav ievadīts')) + (studentGroup.trim() ? ' · ' + studentGroup.trim() : '')), l2 = esc(uiText('Darbs ') + attempt.slice(0, 6) + ' · ' + stamp);
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='420' height='260'><g transform='rotate(-24 210 130)' fill='rgba(128,128,128,0.15)' font-family='Barlow,system-ui,sans-serif' font-weight='700' text-anchor='middle'><text x='210' y='126' font-size='18'>${l1}</text><text x='210' y='150' font-size='14'>${l2}</text></g></svg>`;
    el.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
let presentationQrObserver;
// Teksts, ko pašlaik rāda QR (to pašu var nodot arī ar īso kodu).
function currentQrText() {
    const isStudent = page === 'student';
    return relay.on && (page === 'transfer' || page === 'move') ? relayLink() : page === 'incidents' ? link('unlock', unlockToken) : page === 'permissions' ? link('unlock', permissionToken) : isStudent ? (lockedUntil > Date.now() ? incidentLink : receiptReturnOpen ? completionView?.returnInfo?.request : packetLink) : page === 'feedbackPresent' ? fbShow?.code : assignmentLink;
}
function render() {
    const login = showingWorkspaceEntry(), entry = $('workspaceLogin');
    document.body.classList.toggle('choosing-workspace', login);
    $('layout').hidden = login;
    entry.hidden = !login;
    if (login) {
        document.title = uiLanguage === 'en' ? 'Sign in · RouteMaster' : 'Pieteikšanās RouteMaster';
        renderTop();
        renderFoot();
        entry.innerHTML = workspaceEntryPage();
        return;
    }
    refreshStudentCompletion();
    const menuFocus = document.activeElement?.classList.contains('app-menu-trigger') ? document.activeElement.id : '';
    closeSelectMenu();
    presentationQrObserver?.disconnect();
    if (!scanOv) stopScan();
    if (alarmTimer !== null && !alarmAllowed()) stopAlarm();
    if (page !== 'student') autoGraded();
    const isStudent = page === 'student';
    if (isStudent) {
        finishExpiredStudentWork();
        if (subview === 'preview') startStudentReview();
        logStartedWork();
    }
    document.body.classList.toggle('student-protected', isStudent && task().strict);
    const asStudent = standalone || previewMode;
    document.body.classList.toggle('standalone', asStudent);
    document.body.classList.toggle('student-home', page === 'studentStart');
    document.body.classList.toggle('instructor', !asStudent);
    document.body.classList.toggle('preview', previewMode);
    document.body.classList.toggle('present', (presentMode && page === 'qr') || page === 'feedbackPresent');
    document.body.classList.toggle('hide-ans', !showAnswers && !asStudent);
    if (page !== 'editor' && showAnswers) { showAnswers = false; clearTimeout(showAnsTimer); }
    $('main').classList.toggle('protected', isStudent && task().strict);
    if (calc.open && !calculatorAvailable()) closeCalc();
    rememberInstructorView();
    renderTop(); renderNav(); renderFoot();
    const warn = !standalone && storageError ? `<div class="notice bad">${E(storageError)}</div>` : '';
    const editorScroll = page === 'editor' && editorTable ? document.querySelector('.editor-scroll')?.scrollLeft : 0;
    pageGroupPicker = standalone || previewMode ? '' : GROUP_PICKER_PAGES.includes(page) ? groupPicker() : GROUP_CONTEXT_PAGES.includes(page) ? groupContext() : '';
    $('main').innerHTML = routeMasterAreaBar() + warn + (notice ? `<div class="notice ${noticeTone}" role="${noticeTone ? 'alert' : 'status'}">${E(uiMessage(notice))}</div>` : '') + ({ home, tasks: tasksPage, editor, settings, review, retake: retakeSetupPage, transfer: transferPage, incidents: incidentsPage, permissions: permissionsPage, student: () => previewMode || standalone ? storageWarning() + student() : devicePage(), qr: qrPage, data: dataPage, about: aboutPage, help: helpPage, privacy: privacyPage, menu: menuPage, unlockError: unlockErrorPage, invalidLink: () => header(uiText('Šo QR nevar atvērt'), uiText('Palūdz nodarbību vadītājam uzdevuma vai sava rezultāta QR.')), studentStart: studentStartPage, result: feedbackPage, feedbackPresent: feedbackPresentationPage, prefs: prefsPage, workspace: workspacePage, shareOpen: shareOpenPage, move: movePage }[page] || home)();
    if (page === 'privacy') loadPrivacyBody($('privacyPageBody'));
    if (editorScroll) document.querySelector('.editor-scroll').scrollLeft = editorScroll;
    enhanceSelectMenus();
    if (menuFocus) $(menuFocus)?.focus({ preventScroll: true });
    if ($('qrcanvas')) {
        let data = currentQrText();
        if (data) {
            const canvas = $('qrcanvas');
            try {
                if (isStudent) drawStudentQR(data, canvas); else drawQR(data, canvas);
                if ((presentMode || page === 'feedbackPresent') && typeof ResizeObserver !== 'undefined') {
                    // Moduļus zīmē veselos pikseļos — arī pēc loga izmēra maiņas.
                    presentationQrObserver = new ResizeObserver(([entry]) => {
                        const size = Math.round(entry.contentRect.width * devicePixelRatio);
                        if (size > 0 && size !== canvas.width) drawQR(data, canvas, size);
                    });
                    presentationQrObserver.observe(canvas);
                }
            } catch { canvas.replaceWith(document.createTextNode(uiText('QR kodu neizdevās izveidot. Izmanto saites kopēšanu.'))); }
        }
    }
    $('devFrame')?.addEventListener?.('load', syncPreviewConnection, { once: true });
    renderWatermark(); tickTimer(); fitCourse(); fitDevice(); if (page === 'student' && fillMode === 'card' && subview === 'form') scrollCardCol();
    { const sl = document.querySelector?.('.rs-list .pp.sel'), L = sl?.parentElement; if (L && 'scrollTop' in L && (sl.offsetTop < L.scrollTop || sl.offsetTop + sl.offsetHeight > L.scrollTop + L.clientHeight)) L.scrollTop = sl.offsetTop - 8; }
    if (isStudent) { keepAwake(); armBackGuard(); if (standalone && !render.persisted) { render.persisted = true; askPersist(); } }
    saveWorkspace(); saveDraft();
}

// Telefona instruktora apakšējā josla ir fiksēta ekrāna apakšā; lapai apakšā atstāj tieši tik daudz vietas, cik josla aizņem
// (arī instalētā tīmekļa lietotnē ar iPhone apakšējo joslu), lai kājene neslēptos aiz pogām.
(function trackMobileNav() {
    if (typeof document === 'undefined' || typeof ResizeObserver === 'undefined') return;
    const el = document.getElementById('mobileInstructorNav'); if (!el) return;
    const set = () => document.documentElement.style.setProperty('--mnav-h', Math.ceil(el.getBoundingClientRect().height) + 'px');
    try { new ResizeObserver(set).observe(el); } catch { } set();
})();
// iPhone: kad atveras klaviatūra vai izvēles ritenis, fiksētā apakšējā josla „uzkāpj” ekrāna vidū un pēc aizvēršanas
// dažreiz tur paliek (iOS kļūda). Rakstot joslu paslēpj, pēc aizvēršanas piespiež pārlūku to novietot no jauna.
(function mobileNavViewport() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const el = document.getElementById('mobileInstructorNav'), vv = window.visualViewport; if (!el || !vv) return;
    let wasOpen = false;
    const typing = () => { const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !['checkbox', 'radio', 'range', 'button', 'submit'].includes(a.type); };
    const sync = () => {
        const open = innerHeight - vv.height > 120 && typing();
        document.body.classList.toggle('mnav-hide', open);
        if (wasOpen && !open) {
            el.style.transform = 'translateZ(0)'; void el.offsetHeight; el.style.transform = '';
            try { window.scrollTo(window.scrollX, window.scrollY); } catch { }
        }
        wasOpen = open;
    };
    vv.addEventListener('resize', sync); vv.addEventListener('scroll', sync);
    document.addEventListener('focusin', () => setTimeout(sync, 50));
    document.addEventListener('focusout', () => setTimeout(sync, 350));
    window.addEventListener('orientationchange', () => setTimeout(sync, 400));
    window.addEventListener('pageshow', sync);
})();
