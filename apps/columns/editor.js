// RouteCards: the card editor's columns — names, order, kind, status and tolerance — and reusable card templates.
const columnPicked = { menu: null };
let columnPanelOpen = false;
const columnTypeName = type => ({ coord: columnTr('Koordinātes', 'Coordinates'), angle: columnTr('Leņķis (grādi)', 'Angle (degrees)'), distance: columnTr('Attālums (metri)', 'Distance (metres)'), number: columnTr('Skaitlis', 'Number'), time: columnTr('Laiks (HH:MM)', 'Time (HH:MM)'), text: columnTr('Teksts', 'Text') })[type];
const COLUMN_TOL = { coord: 2, angle: 2, distance: 25, number: 0, time: 5, text: 0 };

// A published task never changes. A group's session keeps the card's structure; its statuses can change until it is published.
const columnsLocked = () => !!publicTask || standalone || previewMode;
const columnStructureLocked = () => columnsLocked() || !!activeRecord()?.cardId;
const columnList = () => cp(cleanColumns(cfg.columns) || STANDARD_IDS.map(id => ({ id })));
const columnName = id => fields.find(([k]) => k === id)?.[1] || id;
function columnNotice(text, tone = '') { notice = text; noticeTone = tone; }

function commitColumns(list) {
    const clean = cleanColumns(list);
    if (clean) cfg.columns = clean; else delete cfg.columns;
    const ids = new Set(fields.map(([k]) => k));
    // A removed column leaves nothing behind: a hidden value would otherwise still be graded or sent.
    for (const k of new Set([...Object.keys(given), ...Object.keys(graded), ...refs.flatMap(Object.keys)])) {
        if (ids.has(k) || !(isStandardColumn(k) || COLUMN_ID.test(k))) continue;
        for (const r of refs) if (isStandardColumn(k)) r[k] = ''; else delete r[k];
        if (isStandardColumn(k)) given[k] = graded[k] = false; else { delete given[k]; delete graded[k]; }
        if (cfg.gradeOff) delete cfg.gradeOff[k];
        if (cfg.points && !isStandardColumn(k)) delete cfg.points[k];
    }
    autoGraded(); answers = empty(); saveWorkspace();
}
// Returns '' or the reason why the status cannot be used.
function setColumnMode(k, mode) {
    if (columnsLocked()) return columnTr('Uzdevums ir publicēts, tāpēc kolonnu statusi ir fiksēti. Izveido jaunu versiju.', 'The task is published, so the column statuses are fixed. Create a new version.');
    if (mode === 'given' && !columnHasValue(k)) return columnTr(`Statusu „dots” vēl nevar izvēlēties: kolonnā „${columnName(k)}” nav nevienas vērtības. Vispirms ievadi vērtību vismaz vienā rindā.`, `“Given” cannot be chosen yet: the column “${columnName(k)}” has no value. Enter a value in at least one row first.`);
    given[k] = mode === 'given';
    cfg.gradeOff = { ...(cfg.gradeOff || {}), [k]: mode === 'off' };
    if (mode !== 'off') delete cfg.gradeOff[k];
    autoGraded(); answers = empty(); saveWorkspace();
    return '';
}

/* ---------- Status menu ---------- */
function closeColumnMenu(focus = false) {
    const open = columnPicked.menu;
    if (!open) return;
    columnPicked.menu = null;
    open.el.remove();
    document.querySelector(`[data-col-mode="${open.k}"][aria-expanded]`)?.removeAttribute('aria-expanded');
    if (focus) document.querySelector(open.wide ? `.gtag.wide[data-col-mode="${open.k}"]` : `[data-col-mode="${open.k}"]`)?.focus({ preventScroll: true });
}
function openColumnMenu(button) {
    const k = button.dataset.colMode, again = columnPicked.menu?.button === button;
    closeColumnMenu();
    if (again) return;
    const mode = columnMode(k), el = document.createElement('div');
    el.className = 'col-menu'; el.setAttribute('role', 'menu'); el.setAttribute('aria-label', columnTr('Kolonnas statuss: ', 'Column status: ') + columnName(k));
    el.innerHTML = Object.entries(COLUMN_MODES()).map(([id, [label, help]]) => `<button type="button" role="menuitemradio" aria-checked="${id === mode}" data-col-set="${id}"><span class="gdot is-${id}"></span><span><b>${label}</b><small>${help}</small></span></button>`).join('') + '<p class="col-menu-error" role="alert" hidden></p>';
    document.body.append(el);
    button.setAttribute('aria-expanded', 'true');
    columnPicked.menu = { el, k, button, wide: button.classList.contains('wide') };
    placeColumnMenu();
    el.querySelector('[aria-checked=true]')?.focus({ preventScroll: true });
}
function placeColumnMenu() {
    const open = columnPicked.menu;
    if (!open) return;
    const at = open.button.getBoundingClientRect(), box = open.el.getBoundingClientRect(), gap = 6, w = document.documentElement.clientWidth, h = innerHeight;
    open.el.style.left = Math.max(8, Math.min(at.left, w - box.width - 8)) + 'px';
    open.el.style.top = Math.max(8, at.bottom + gap + box.height > h - 8 && at.top - gap - box.height > 8 ? at.top - gap - box.height : Math.min(at.bottom + gap, h - box.height - 8)) + 'px';
}
addEventListener('resize', () => closeColumnMenu());
// The menu follows its chip and closes when the chip is scrolled away.
document.addEventListener('scroll', e => {
    const open = columnPicked.menu;
    if (!open || open.el.contains(e.target)) return;
    const at = open.button.getBoundingClientRect();
    if (at.bottom < 0 || at.top > innerHeight || at.right < 0 || at.left > innerWidth) closeColumnMenu(); else placeColumnMenu();
}, true);
document.addEventListener('keydown', e => {
    const open = columnPicked.menu;
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); closeColumnMenu(true); return; }
    if (e.key === 'Tab') { closeColumnMenu(true); return; }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const items = [...open.el.querySelectorAll('[data-col-set]')];
    items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
}, true);

/* ---------- Panel ---------- */
function columnTolerance(c) {
    const kind = columnKind(c.id), lock = columnsLocked() ? 'disabled' : '';
    const box = (attrs, value, unit, label) => `<span class="col-tol">± <input type="number" inputmode="decimal" min="0" step="any" ${attrs} value="${E(value)}" aria-label="${E(columnName(c.id) + ': ' + label)}" ${lock}><i>${unit}</i></span>`;
    if (kind === 'text') return `<span class="muted small">${columnTr('jāsakrīt tekstam', 'the text must match')}</span>`;
    if (!isStandardColumn(c.id)) return box(`data-col-tol="${c.id}"`, c.tol || 0, E({ coord: columnTr('vien.', 'units'), angle: '°', distance: 'm', number: c.unit || '', time: 'min' }[kind]), columnTr('pielaide', 'tolerance'));
    if (kind === 'coord') return box(`data-col-cfg="x"`, cfg.x, 'X', columnTr('X pielaide', 'X tolerance')) + box(`data-col-cfg="y"`, cfg.y, 'Y', columnTr('Y pielaide', 'Y tolerance'));
    return kind === 'angle' ? box(`data-col-cfg="angle"`, cfg.angle, '°', columnTr('pielaide', 'tolerance')) : box(`data-col-cfg="mm"`, cfg.mm, columnTr('mm kartē', 'mm on the map'), columnTr('pielaide', 'tolerance'));
}
function columnRow(c, i, n) {
    const own = !isStandardColumn(c.id), lock = columnStructureLocked(), off = lock ? 'disabled' : '', name = E(columnName(c.id));
    const standardName = own ? '' : withColumns([{ id: c.id }], () => columnName(c.id));
    const act = (action, glyph, label, dead) => `<button type="button" class="iconbtn ghost" data-col-act="${action}" data-col="${c.id}" aria-label="${E(label)}: ${name}" data-tooltip="${E(label)}" ${dead || lock ? 'disabled' : ''}>${glyph}</button>`;
    return `<li class="col-row" data-col-row="${c.id}">
        <div class="col-order">${act('up', '↑', columnTr('Pārvietot uz priekšu', 'Move earlier'), !i)}${act('down', '↓', columnTr('Pārvietot tālāk', 'Move later'), i === n - 1)}</div>
        <label class="col-name"><span>${columnTr('Nosaukums', 'Name')}</span><input data-col-label="${c.id}" value="${E(c.label || '')}" maxlength="40" placeholder="${E(standardName)}" autocomplete="off" ${off}></label>
        <label class="col-type"><span>${columnTr('Informācijas veids', 'Kind of information')}</span>${own ? `<select data-col-type="${c.id}" aria-label="${E(columnTr('Informācijas veids', 'Kind of information'))}: ${name}" ${off}>${COLUMN_TYPES.map(type => `<option value="${type}" ${c.type === type ? 'selected' : ''}>${columnTypeName(type)}</option>`).join('')}</select>` : `<span class="col-fixed" data-tooltip="${E(columnTr('Standarta kolonnas nozīme ir fiksēta, lai aprēķini strādātu arī pēc pārdēvēšanas.', 'The meaning of a standard column is fixed, so calculations work after renaming.'))}">${columnTypeName(STANDARD_COLUMNS[c.id])}</span>`}</label>
        <div class="col-status"><span>${columnTr('Statuss', 'Status')}</span>${columnModeTag(c.id, true)}</div>
        <div class="col-limit"><span>${columnTr('Pieļaujamā kļūda', 'Tolerance')}</span><div>${columnTolerance(c)}</div></div>
        ${own && c.type === 'number' ? `<div class="col-extra"><label><span>${columnTr('Mērvienība', 'Unit')}</span><input data-col-unit="${c.id}" value="${E(c.unit || '')}" maxlength="8" placeholder="${E(columnTr('piem., m', 'e.g. m'))}" autocomplete="off" ${off}></label><label class="check"><input type="checkbox" data-col-neg="${c.id}" ${c.neg ? 'checked' : ''} ${off}><span>${columnTr('var būt negatīvs', 'can be negative')}</span></label></div>` : ''}
        <div class="col-remove">${act('remove', icon('x'), columnTr('Noņemt kolonnu', 'Remove column'), n < 2)}</div></li>`;
}
function columnPanel() {
    if (standalone || previewMode) return '';
    const list = columnList(), removed = STANDARD_IDS.filter(id => !list.some(c => c.id === id)), lock = columnStructureLocked(), templates = typeof routeSuite === 'undefined' ? null : cardTemplates();
    const note = columnsLocked() ? `<div class="notice"><span>${columnTr('Uzdevums ir publicēts, un tā kolonnas vairs nemainās. Labojumiem izveido jaunu kartītes versiju; izdotais uzdevums un tā rezultāti paliek, kā bija.', 'The task is published and its columns no longer change. To edit, create a new version of the card; the issued task and its results stay as they were.')}</span><button type="button" class="sm primary" data-col-act="version">${columnTr('Izveidot jaunu versiju', 'Create a new version')}</button></div>`
        : lock ? `<div class="notice"><span>${columnTr('Šī ir grupas nodarbība. Statusu un pielaides vari mainīt līdz publicēšanai, bet kolonnas maini pašā kartītē.', 'This is a group session. Statuses and tolerances can change until it is published; edit the columns on the card itself.')}</span></div>` : '';
    const saved = !templates ? '' : `<div class="col-templates"><h3>${columnTr('Kartīšu veidnes', 'Card templates')}</h3><p class="hint">${columnTr('Veidnē saglabājas kolonnas, statusi, pielaides, punkti un vērtējuma veids, bet ne posmi un atbildes.', 'A template keeps the columns, statuses, tolerances, points and grading, but not the legs and answers.')}</p>
        <ul class="col-template-list"><li><b>${columnTr('Standarta kartīte', 'Standard card')}</b><button type="button" class="sm" data-col-act="standard" ${lock || !cfg.columns ? 'disabled' : ''}>${columnTr('Lietot', 'Use')}</button></li>${templates.map(t => `<li><b>${E(t.name)}</b><small>${E(templateColumns(t).join(' · '))}</small><span class="row"><button type="button" class="sm" data-col-act="apply" data-col="${E(t.id)}" ${lock ? 'disabled' : ''}>${columnTr('Lietot šeit', 'Use here')}</button><button type="button" class="sm" data-col-act="create" data-col="${E(t.id)}">${columnTr('Jauna kartīte', 'New card')}</button><button type="button" class="sm ghost" data-col-act="forget" data-col="${E(t.id)}">${uiText('Dzēst')}</button></span></li>`).join('')}</ul>
        <form class="col-save" data-col-save><label for="colTemplateName">${columnTr('Saglabāt šo kartīti kā veidni', 'Save this card as a template')}</label><div><input id="colTemplateName" maxlength="60" autocomplete="off" placeholder="${E(columnTr('Veidnes nosaukums', 'Template name'))}"><button type="submit">${columnTr('Saglabāt veidni', 'Save template')}</button></div></form></div>`;
    return `<details class="col-panel" id="columnPanel" ${columnPanelOpen ? 'open' : ''}><summary><b>${columnTr('Kolonnas un veidnes', 'Columns and templates')}</b><span class="muted">${list.length} ${columnTr(list.length === 1 ? 'kolonna' : 'kolonnas', list.length === 1 ? 'column' : 'columns')}</span></summary><div class="col-body">${note}
        <ul class="col-list">${list.map((c, i) => columnRow(c, i, list.length)).join('')}</ul>
        <div class="row col-add"><button type="button" class="sm add-btn" data-col-act="add" ${lock || list.length >= MAX_COLUMNS ? 'disabled' : ''}>${icon('plus')}${columnTr('Pievienot kolonnu', 'Add a column')}</button>${removed.map(id => `<button type="button" class="sm ghost" data-col-act="restore" data-col="${id}" ${lock || list.length >= MAX_COLUMNS ? 'disabled' : ''}>${icon('plus')}${E(withColumns([{ id }], () => columnName(id)))}</button>`).join('')}</div>${saved}</div></details>`;
}

/* ---------- Templates ---------- */
const TEMPLATE_CFG = ['coordDigits', 'x', 'y', 'angle', 'scale', 'mm', 'gradeMode', 'levels', 'grades', 'points', 'nearCredit'];
function cardTemplates() {
    const list = routeSuite.read('card-templates');
    return (Array.isArray(list) ? list : []).filter(t => { try { cleanColumns(t?.columns); return typeof t.id === 'string' && typeof t.name === 'string' && t.cfg && t.modes; } catch { return false; } });
}
const templateColumns = t => withColumns(cleanColumns(t.columns) || STANDARD_IDS.map(id => ({ id })), () => fields.map(([, label]) => label));
function saveTemplate(name) {
    const list = cardTemplates(), key = name.toLocaleLowerCase('lv'), old = list.find(t => t.name.toLocaleLowerCase('lv') === key);
    const item = { id: old?.id || id(), name, at: Date.now(), columns: cleanColumns(cfg.columns), modes: Object.fromEntries(fields.map(([k]) => [k, columnMode(k)])), cfg: cp(Object.fromEntries(TEMPLATE_CFG.filter(k => cfg[k] !== undefined).map(k => [k, cfg[k]]))) };
    routeSuite.write('card-templates', old ? list.map(t => t === old ? item : t) : [...list, item].slice(-40));
}
function applyTemplate(t) {
    Object.assign(cfg, cp(Object.fromEntries(TEMPLATE_CFG.filter(k => t.cfg[k] !== undefined).map(k => [k, t.cfg[k]]))));
    commitColumns(cleanColumns(t.columns) || STANDARD_IDS.map(id => ({ id })));
    // «Given» needs a value: such columns stay graded and are named, so that the leader sets them after entering the values.
    const waiting = [];
    for (const [k, label] of fields) { const mode = ['grade', 'off', 'given'].includes(t.modes[k]) ? t.modes[k] : 'grade'; if (setColumnMode(k, mode)) { setColumnMode(k, 'grade'); waiting.push(label); } }
    columnNotice(columnTr(`Veidne „${t.name}” lietota.`, `Template “${t.name}” applied.`) + (waiting.length ? columnTr(` Pēc vērtību ievadīšanas izvēlies statusu „dots”: ${waiting.join(', ')}.`, ` After entering the values choose “given” for: ${waiting.join(', ')}.`) : ''));
}
// Values that would disappear with their columns are named before anything is changed.
async function columnsMayGo(nextIds) {
    const lost = fields.filter(([k]) => !nextIds.includes(k) && columnHasValue(k)).map(([, label]) => label);
    return !lost.length || routeConfirm({ title: columnTr('Noņemt kolonnu ar vērtībām?', 'Remove a column with values?'), text: columnTr('Kartītē tiks dzēstas ievadītās vērtības: ', 'These values will be deleted from the card: ') + lost.join(', ') + '.', ok: columnTr('Noņemt', 'Remove'), cancel: uiText('Atcelt') });
}
async function newCardVersion() {
    const record = activeRecord(), source = workspace.tasks[record.cardId] || record;
    const name = title.replace(/ · v\d+$/, '').slice(0, 110), used = new Set(Object.values(workspace.tasks).map(r => cardTitleKey(r.title)));
    let n = 2;
    while (used.has(cardTitleKey(name + ' · v' + n))) n++;
    // The new version starts from the published session, because its settings may differ from the card it came from.
    await duplicateTask(record.id, { title: name + ' · v' + n });
    activeRecord().cardTemplate = true;
    if (source.versionOf || record.id) activeRecord().versionOf = source.versionOf || source.id;
    saveWorkspace();
    page = 'editor'; columnPanelOpen = true;
    columnNotice(columnTr(`Izveidota jauna versija „${title}”. Iepriekšējais uzdevums nav mainīts. Kad kartīte gatava, iedod to grupai.`, `New version “${title}” created. The earlier task was not changed. When the card is ready, give it to a group.`));
}

/* ---------- Actions ---------- */
async function columnAction(action, k) {
    const list = columnList(), at = list.findIndex(c => c.id === k), fresh = () => { let made; do made = 'c' + Math.random().toString(36).slice(2, 7).padEnd(5, '0'); while (list.some(c => c.id === made)); return made; };
    let focus = '';
    if (action === 'version') await newCardVersion();
    else if (action === 'forget') {
        const t = cardTemplates().find(x => x.id === k);
        if (!t || !await routeConfirm({ title: columnTr('Dzēst veidni?', 'Delete the template?'), text: columnTr(`„${t.name}”. Kartītes, kas no tās izveidotas, paliek.`, `“${t.name}”. Cards made from it stay.`), ok: uiText('Dzēst'), cancel: uiText('Atcelt') })) return;
        routeSuite.write('card-templates', cardTemplates().filter(x => x.id !== k));
    } else if (action === 'create') {
        const t = cardTemplates().find(x => x.id === k);
        if (!t) return;
        await createTask(false, true); page = 'editor';
        applyTemplate(t);
    } else if (columnStructureLocked()) return;
    else if (action === 'up' || action === 'down') {
        const to = at + (action === 'up' ? -1 : 1);
        if (at < 0 || to < 0 || to >= list.length) return;
        list.splice(to, 0, ...list.splice(at, 1)); commitColumns(list); focus = `[data-col-act="${action}"][data-col="${k}"]`;
    } else if (action === 'remove') {
        if (list.length < 2 || !await columnsMayGo(list.filter(c => c.id !== k).map(c => c.id))) return;
        commitColumns(list.filter(c => c.id !== k));
    } else if (action === 'restore') { if (at < 0 && isStandardColumn(k)) commitColumns([...list, { id: k }]); }
    else if (action === 'add') {
        const names = new Set(fields.map(([, label]) => label)), base = columnTr('Jauna kolonna', 'New column');
        let label = base, made = fresh();
        for (let n = 2; names.has(label); n++) label = base + ' ' + n;
        commitColumns([...list, { id: made, label, type: 'text' }]); focus = `[data-col-label="${made}"]`;
    } else if (action === 'standard' || action === 'apply') {
        const t = action === 'apply' ? cardTemplates().find(x => x.id === k) : null, next = t && cleanColumns(t.columns);
        if (action === 'apply' && !t || !await columnsMayGo(next ? next.map(c => c.id) : [...STANDARD_IDS])) return;
        if (t) applyTemplate(t); else { commitColumns(null); columnNotice(columnTr('Atjaunots standarta kolonnu paraugs.', 'The standard columns are back.')); }
    }
    render();
    if (focus) { const el = document.querySelector(focus); el?.focus({ preventScroll: true }); el?.select?.(); }
}
document.addEventListener('click', e => {
    const target = e.target.closest?.('[data-col-mode],[data-col-set],[data-col-act],[data-a="columnsOpen"]');
    if (!target) { if (columnPicked.menu && !columnPicked.menu.el.contains(e.target)) closeColumnMenu(); return; }
    if (target.disabled) return;
    if (target.dataset.colMode) { openColumnMenu(target); return; }
    if (target.dataset.colSet) {
        const { k, el } = columnPicked.menu, why = setColumnMode(k, target.dataset.colSet), error = el.querySelector('.col-menu-error');
        if (why) { error.textContent = why; error.hidden = false; placeColumnMenu(); return; }
        const wide = columnPicked.menu.wide;
        closeColumnMenu(); render();
        document.querySelector(`.gtag${wide ? '.wide' : ':not(.wide)'}[data-col-mode="${k}"]`)?.focus({ preventScroll: true });
        return;
    }
    if (target.dataset.a === 'columnsOpen') { columnPanelOpen = true; page = 'editor'; render(); document.getElementById('columnPanel')?.scrollIntoView({ block: 'start' }); return; }
    columnAction(target.dataset.colAct, target.dataset.col).catch(error => { columnNotice(error.message, 'bad'); render(); });
});
document.addEventListener('toggle', e => { if (e.target?.id === 'columnPanel') columnPanelOpen = e.target.open; }, true);
document.addEventListener('change', e => {
    const t = e.target, d = t.dataset || {}, k = d.colLabel || d.colType || d.colTol || d.colUnit || d.colNeg;
    if (d.colCfg) {
        const n = Number(t.value);
        if (columnsLocked()) return;
        if (t.value.trim() && Number.isFinite(n) && n >= 0) { cfg[d.colCfg] = n; saveWorkspace(); }
        render(); return;
    }
    if (!k || (d.colTol ? columnsLocked() : columnStructureLocked())) return;
    const list = columnList(), c = list.find(x => x.id === k);
    if (!c) return;
    if (d.colLabel) {
        const label = columnText(t.value, 40), same = label && fields.some(([other, name]) => other !== k && name.toLocaleLowerCase('lv') === label.toLocaleLowerCase('lv'));
        if (same) columnNotice(columnTr(`Kolonna „${label}” kartītē jau ir. Izvēlies citu nosaukumu.`, `The card already has a column “${label}”. Choose another name.`), 'warn');
        else if (label) c.label = label;
        else if (isStandardColumn(k)) delete c.label;
        else columnNotice(columnTr('Kolonnai vajag nosaukumu.', 'The column needs a name.'), 'warn');
    } else if (d.colType) { c.type = t.value; c.tol = COLUMN_TOL[t.value]; }
    else if (d.colTol) c.tol = Math.max(0, Number(t.value) || 0);
    else if (d.colUnit) c.unit = t.value;
    else c.neg = t.checked;
    // The click that ended the typing must still reach its button, so the page is drawn after it.
    commitColumns(list);
    setTimeout(render, d.colLabel || d.colUnit || d.colTol ? 150 : 0);
});
document.addEventListener('submit', async e => {
    if (!e.target.matches?.('[data-col-save]')) return;
    e.preventDefault();
    const name = columnText(document.getElementById('colTemplateName').value, 60);
    if (!name) { columnNotice(columnTr('Ieraksti veidnes nosaukumu.', 'Enter a name for the template.'), 'warn'); render(); return; }
    if (cardTemplates().some(t => t.name.toLocaleLowerCase('lv') === name.toLocaleLowerCase('lv')) &&
        !await routeConfirm({ title: columnTr('Aizstāt veidni?', 'Replace the template?'), text: columnTr(`Veidne „${name}” jau ir. Tās saturs tiks aizstāts ar šīs kartītes iestatījumiem.`, `The template “${name}” exists. It will be replaced with the settings of this card.`), ok: columnTr('Aizstāt', 'Replace'), cancel: uiText('Atcelt') })) return;
    try { saveTemplate(name); columnNotice(columnTr(`Veidne „${name}” saglabāta.`, `Template “${name}” saved.`)); }
    catch { columnNotice(columnTr('Veidni neizdevās saglabāt šajā pārlūkā.', 'The template could not be saved in this browser.'), 'bad'); }
    render();
});
