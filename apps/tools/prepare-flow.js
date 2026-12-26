// RouteCards: the way from a card to its publication (docs/CARD-PREPARE.md).
// 1. The step bar: card → grading → start → activity and group → publishing.
// 2. Grading approval before the first publication: record.gradingChecked = a short key of the grading settings. A card whose
//    settings have not changed since the approval, or that was already published with them, is not asked again.
// 3. The buttons between the card page, «Vērtēšana un laiks» and «Uzdevumu sākšana», above and below the page.
// 4. Before «Sākt» every group row says how it works and which map it uses. A card from RouteMap can be used both ways, so
//    nothing is published until the leader has chosen the map (map-choice.js); it is never taken as a paper map unasked.
const prepareText = (lv, en) => uiLanguage === 'en' ? en : lv;
const prepareOn = () => !standalone && !previewMode && !presentWin && !presentMode;
const prepareOpen = record => record?.id === workspace.activeId;

// What decides a grade or the rules of the work. Not the answers, the time (each group confirms its own) or column names.
function toolGradingKey(record) {
    const source = prepareOpen(record) ? { refs, given, cfg } : record, legs = source.refs || [];
    const { limit, prep, plan, instructors, ptMode, ptCustom, ...rules } = { ...defaultCfg(), ...source.cfg };
    if (rules.columns) rules.columns = rules.columns.map(({ label, ...column }) => column);
    // `graded` follows the answers and is recounted when a page is drawn, so the state of each field is taken from its sources.
    const state = {};
    for (const key of new Set([...Object.keys(source.given || {}), ...legs.flatMap(Object.keys)])) {
        if (key !== 'over' && legs.some(leg => String(leg[key] ?? '').trim())) state[key] = source.given?.[key] ? 'given' : rules.gradeOff?.[key] ? 'off' : 'graded';
    }
    delete rules.gradeOff;
    const over = legs.map((leg, i) => [i, leg.over || {}]).filter(([, own]) => Object.values(own).some(v => v !== '' && v != null));
    const sorted = value => value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.keys(value).sort().map(k => [k, sorted(value[k])])) : Array.isArray(value) ? value.map(sorted) : value;
    const text = JSON.stringify(sorted({ rules, state, over }));
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
const preparePublished = record => !!(prepareOpen(record) ? publicTask : record?.published);
// May this card or session be given to a group?
function toolCardReady(record = activeRecord()) {
    if (!record || record.retake || preparePublished(record)) return true;
    const key = toolGradingKey(record), root = record.cardId || record.id;
    return Object.values(workspace.tasks).some(r => (r.id === root || r.cardId === root) && !r.retake &&
        (r.gradingChecked === key || preparePublished(r) && toolGradingKey(r) === key));
}
function toolConfirmGrading(record = activeRecord()) {
    captureActive();
    const key = record.gradingChecked = toolGradingKey(record), card = workspace.tasks[record.cardId];
    if (card && toolGradingKey(card) === key) card.gradingChecked = key;
    saveWorkspace();
}
// 'digital', 'paper' or '' = the leader has not chosen yet. Without a map from RouteMap only a paper map is possible, and what
// was published or retaken without the field was a paper task.
const toolMapKind = record => ['digital', 'paper'].includes(record?.mapUse?.mode) ? record.mapUse.mode
    : typeof ROUTE_MAP !== 'undefined' && record?.mapLink && !record.retake && !preparePublished(record) ? '' : 'paper';

const prepareTop = () => { try { routeFamily.scrollTo({ top: 0, behavior: 'instant' }); } catch { scrollTo(0, 0); } };
function prepareGo(target, message = '', tone = '') {
    captureActive(); saveWorkspace();
    page = target; notice = message; noticeTone = tone; confirmAction = '';
    render(); prepareTop();
}
// true when the card is ready; otherwise the grading page opens with the reason.
async function toolRequireGrading(record = activeRecord()) {
    if (toolCardReady(record)) return true;
    if (!prepareOpen(record)) await activate(record.id);
    prepareGo('settings', prepareText('Pirms pirmās publicēšanas pārskati vērtēšanas iestatījumus un lapas beigās apstiprini tos.', 'Before the first publication review the grading settings and approve them at the end of the page.'), 'warn');
    return false;
}

addEventListener('DOMContentLoaded', () => {
    if (!toolCards) return;
    const tr = prepareText;
    ICONS.back ||= 'M19 12H5M11 6l-6 6 6 6'; ICONS.check ||= 'M5 12.5l4.5 4.5L19 7.5';

    // A copy keeps the settings, so it keeps their approval too.
    const baseDuplicate = duplicateTask;
    duplicateTask = async (taskId, options) => {
        const ready = toolCardReady(workspace.tasks[taskId]), copy = await baseDuplicate(taskId, options), record = activeRecord();
        if (ready && record && record.id !== taskId) { record.gradingChecked = toolGradingKey(record); saveWorkspace(); }
        return copy;
    };

    function groupOf(record) {
        const context = record?.routeContext;
        if (!routeSuite.isRegistered(context)) return null;
        const master = routeSuite.read('master'), activity = master?.activities?.find(a => a.id === context.activity);
        return { remote: activity?.remote === true, name: [activity?.name, master?.groups?.find(g => g.id === context.group)?.name].filter(Boolean).join(' · ') };
    }
    const mapName = record => {
        const sim = routeSuite.simText(toolSimOf(record), uiLanguage === 'en');
        return (({ digital: tr('interaktīva digitālā karte', 'interactive digital map'), paper: tr('fiziska karte', 'paper map') })[toolMapKind(record)] || tr('nav izvēlēta', 'not chosen')) + (sim ? ` · ${sim.mark}` : '');
    };
    const modeName = remote => remote ? tr('attālināti', 'remote') : tr('klātienē', 'in person');

    const baseRow = groupRow;
    groupRow = record => {
        const html = baseRow(record);
        if (!prepareOn() || groupPhase(record) === 'ended') return html;
        const group = groupOf(record);
        const facts = `<p class="grp-facts" data-grp-facts><span>${tr('Izpilde', 'Mode')}: <b>${modeName(group?.remote)}</b></span><span>${tr('Karte', 'Map')}: <b>${mapName(record)}</b></span>` +
            `<span>RouteMaster: <b>${group ? E(group.name) : tr('nav sasaistīta', 'not linked')}</b></span></p>`;
        return html.replace(/(<div class="grp-main">[\s\S]*?<div class="meta">[\s\S]*?<\/div>)/, (_, main) => main + facts);
    };

    // Where the leader is: [current step 0–4, steps done, what is still to be done].
    function stage(record) {
        const ready = toolCardReady(record), filled = refs.some(leg => fields.some(([key]) => String(leg[key] || '').trim()));
        const waiting = record.cardTemplate ? Object.values(workspace.tasks).filter(r => r.cardId === record.id && !r.retake && groupPhase(r) === 'draft') : [record];
        const linked = waiting.some(r => groupOf(r)), session = !record.cardTemplate && !!record.cardId, chosen = linked || session || record.cardTemplate && waiting.length > 0;
        const done = [filled, ready, ready && (page === 'qr' || chosen), linked, false];
        if (page === 'editor') return [0, done, !filled ? tr('ievadi posmus un pareizās atbildes.', 'enter the legs and the correct answers.')
            : ready ? tr('pārbaudi atbildes. Vērtēšana jau ir apstiprināta un nav mainīta, tāpēc vari doties uz uzdevumu sākšanu.', 'check the answers. The grading is approved and unchanged, so you can go to the start.')
                : tr('pārbaudi atbildes, tad pārskati vērtēšanas iestatījumus.', 'check the answers, then review the grading settings.')];
        if (page === 'settings' || !ready) return [1, done, ready ? tr('vērtēšana ir apstiprināta. Ja kaut ko maini, apstiprini to no jauna.', 'the grading is approved. If you change something, approve it again.')
            : tr('pārskati vērtēšanu un apstiprini to. Bez tā uzdevumu nevar publicēt.', 'review the grading and approve it. The task cannot be published without it.')];
        if (!chosen) return [3, done, tr('izvēlies izpildes veidu, RouteMaster aktivitāti un grupu.', 'choose the execution mode, the RouteMaster activity and the group.')];
        if (waiting.some(r => !toolMapKind(r))) return [4, done, tr('izvēlies kartes veidu: fiziska vai interaktīva karte. Bez tā uzdevumu nevar publicēt.', 'choose the map: paper or interactive. The task cannot be published without it.')];
        return [4, done, linked ? tr('apstiprini grupas laiku un spied «Sākt».', 'confirm the group time and press Start.')
            : tr('grupa nav sasaistīta ar RouteMaster. Apstiprini laiku un spied «Sākt» vai izvēlies aktivitātes grupu zemāk.', 'the group is not linked to RouteMaster. Confirm the time and press Start, or choose an activity group below.')];
    }
    function steps(record) {
        const [now, done, todo] = stage(record);
        const names = [tr('Maršruta kartīte', 'Route card'), tr('Vērtēšana un laiks', 'Grading and time'), tr('Uzdevumu sākšana', 'Starting assignments'), tr('Aktivitāte un grupa', 'Activity and group'), tr('Publicēšana', 'Publishing')];
        const go = ['editor', 'settings', 'qr'];
        return `<nav class="prep-steps no-print" id="prepSteps" aria-label="${tr('Sagatavošanas soļi', 'Preparation steps')}"><ol>` + names.map((name, i) => {
            const state = i === now ? 'now' : done[i] ? 'done' : 'todo', inside = `<i aria-hidden="true">${done[i] && i !== now ? '✓' : i + 1}</i><span>${name}</span>`;
            const label = `${i + 1}. ${name}${done[i] ? tr(', izdarīts', ', done') : ''}`;
            return `<li class="${state}"${i === now ? ' aria-current="step"' : ''}>${go[i] && page !== go[i] ? `<button type="button" class="ghost" data-prep-go="${go[i]}" aria-label="${label}">${inside}</button>` : `<div aria-label="${label}">${inside}</div>`}</li>`;
        }).join('') + `</ol><p><b>${tr(`${now + 1}. solis no 5: ${names[now]}.`, `Step ${now + 1} of 5: ${names[now]}.`)}</b> ${tr('Vēl jādara', 'To do')}: ${todo}</p></nav>`;
    }

    const toCard = () => btn(icon('back') + tr('Atpakaļ uz maršruta kartīti', 'Back to the route card'), 'page', 'editor');
    const toStart = (label = '', primary = true) => btn(icon('qr') + (label || tr('Uz uzdevumu sākšanu', 'Go to starting assignments')), 'showQr', '', primary ? 'primary' : '');
    const toGrading = primary => `<button type="button" class="${primary ? 'primary' : ''}" data-prep-go="settings">${icon('sliders')}${tr('Vērtēšanas iestatījumi', 'Grading settings')}</button>`;
    const answersButton = () => btn(icon(showAnswers ? 'eyeoff' : 'eye') + (showAnswers ? uiText('Slēpt atbildes') : uiText('Rādīt atbildes')), 'ansToggle', '', 'ans-toggle');

    function summary() {
        const name = ([, label]) => E(String(label).replace(/ \((?:metri|metres)\)$/, '').toLowerCase());
        const list = test => fields.filter(test).map(name).join(', ') || '–', used = key => refs.some(leg => String(leg[key] || '').trim());
        const yes = value => value ? tr('ieslēgts', 'on') : tr('izslēgts', 'off'), points = maxPoints();
        return [[tr('Vērtējums', 'Grade'), E(GRADE_MODES.find(([key]) => key === (cfg.gradeMode || 'apguve'))?.[1] || '') + tr(`, kopā ${points} punkti`, `, ${points} points in total`)],
            [tr('Vērtē', 'Graded'), list(([key]) => graded[key] && !given[key] && used(key))],
            [tr('Dots dalībniekam', 'Given to the participant'), list(([key]) => given[key] && used(key))],
            [tr('Pielaides', 'Tolerances'), `X ±${fmtNum(cfg.x)}, Y ±${fmtNum(cfg.y)}; ±${fmtNum(cfg.angle)}°; ±${fmtNum(distTol(cfg))} m (1 : ${fmtNum(cfg.scale)})`],
            [tr('Kalkulators', 'Calculator'), yes(cfg.allowCalculator !== false)],
            [tr('Godīgas izpildes uzraudzība', 'Fair-play supervision'), yes(cfg.strict)],
            [tr('Karte dalībniekam', 'Map for the participant'), mapName(activeRecord())]].map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('');
    }
    function approval() {
        const ready = toolCardReady();
        return `<section class="card prep-approve${ready ? ' ok' : ''} no-print" id="gradingApprove" tabindex="-1"><h2>${ready ? tr('Vērtēšana ir apstiprināta', 'The grading is approved') : tr('Pārskati un apstiprini vērtēšanu', 'Review and approve the grading')}</h2><dl>${summary()}</dl>
            <p class="hint">${ready ? tr('Kamēr šie iestatījumi nemainās, nākamajām grupām apstiprināt vairs nevajag.', 'As long as these settings stay the same, the next groups need no new approval.')
                : tr('Apstiprinājums vajadzīgs vienu reizi. Atkārtoti to prasīs tikai tad, ja vērtēšanas iestatījumi mainīsies. Darba laiku apstiprina katrai grupai atsevišķi.', 'The approval is needed once. It is asked again only if the grading settings change. The working time is confirmed for each group separately.')}</p>
            <div class="prep-nav">${toCard()}${ready ? toStart() : `<button type="button" class="primary" data-prep-approve>${icon('check')}${tr('Apstiprināt un doties uz uzdevumu sākšanu', 'Approve and go to starting assignments')}</button>`}</div></section>`;
    }

    // Replaced only when something changed: a button must not disappear between pressing and releasing it.
    function put(id, html, insert) {
        const old = document.getElementById(id);
        if (!old) insert(html); else if (old.dataset.was !== html) old.outerHTML = html;
        const element = document.getElementById(id); if (element) element.dataset.was = html;
    }
    function paint() {
        const record = activeRecord(), main = document.getElementById('main'), head = main?.querySelector('.page-head');
        if (!prepareOn() || !record || !head || !['editor', 'settings', 'qr'].includes(page)) return;
        if (!preparePublished(record) && !record.closed && !record.retake) put('prepSteps', steps(record), html => head.insertAdjacentHTML('afterend', html));
        if (page === 'editor') {
            const ready = toolCardReady(record), start = head.querySelector('[data-a=showQr]');
            if (start && !head.querySelector('[data-prep-go]')) { start.classList.toggle('primary', ready); start.insertAdjacentHTML('beforebegin', toGrading(!ready)); }
            put('prepNavEnd', `<div class="prep-nav no-print" id="prepNavEnd">${answersButton()}${toGrading(!ready)}${toStart('', ready)}</div>`, html => main.insertAdjacentHTML('beforeend', html));
        }
        if (page === 'settings') {
            put('prepNavTop', `<div class="actions" id="prepNavTop">${toCard()}${toStart('', toolCardReady(record))}</div>`, html => head.insertAdjacentHTML('beforeend', html));
            put('gradingApprove', approval(), html => main.insertAdjacentHTML('beforeend', html));
        }
    }
    const baseRender = render;
    render = function () { const result = baseRender.apply(this, arguments); paint(); return result; };
    // Changing a grading field takes the approval back at once, without drawing the page again.
    for (const type of ['input', 'change']) document.addEventListener(type, () => { if (page === 'settings') setTimeout(paint); });

    // Before any other handler: nothing is given to a group or published until the grading is approved, and «Uz uzdevumu
    // sākšanu» only opens the page. It used to publish a session at once, before its execution mode could be seen.
    addEventListener('click', event => {
        const target = event.target.closest?.('[data-a], [data-prep-go], [data-prep-approve], [data-grp-give-run], [data-grp-give-new]');
        if (!target || target.disabled || !prepareOn()) return;
        const action = target.dataset.a, stop = () => { event.preventDefault(); event.stopImmediatePropagation(); };
        const guard = (record, publishes) => {
            if (!record || toolCardReady(record) && (!publishes || toolMapKind(record))) return;
            stop();
            if (toolCardReady(record)) return toolAskMapKind(record);
            toolRequireGrading(record).catch(error => { notice = error.message; noticeTone = 'bad'; render(); });
        };
        if (target.dataset.prepGo) {
            stop();
            if (target.dataset.prepGo === 'qr') return prepareGo('qr');
            return prepareGo(target.dataset.prepGo);
        }
        if ('prepApprove' in target.dataset) {
            stop(); toolConfirmGrading();
            return prepareGo('qr', tr('Vērtēšana apstiprināta.', 'The grading is approved.'), 'ok');
        }
        if (action === 'showQr') {
            const record = activeRecord();
            if (!record || preparePublished(record)) return;
            if (toolCardReady(record)) { stop(); return prepareGo('qr'); }
            if (page !== 'settings') return guard(record);
            stop();
            const box = document.getElementById('gradingApprove');
            box?.scrollIntoView({ block: 'center' }); box?.querySelector('[data-prep-approve]')?.focus({ preventScroll: true });
        } else if (action === 'grpStart') guard(workspace.tasks[target.dataset.v], true);
        else if (action === 'publish' || action === 'startSession') guard(activeRecord(), true);
        else if (!action) guard(workspace.tasks[target.closest('[data-grp-give]')?.dataset.grpGive]);
    }, true);
    if (page === 'qr' && prepareOn()) render(); else paint();
});
