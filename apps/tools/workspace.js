const toolCards = document.documentElement.dataset.tool === 'cards';
const toolContext = routeSuite.context();
const toolContextInvalid = !toolContext && ['activity','group'].some(key => new URLSearchParams(location.search).has(key));
const toolViews = new Set([
    'home', 'transfer', 'data', 'move', 'about', 'prefs', 'privacy', 'menu', 'workspace',
    ...(toolCards ? ['tasks', 'editor', 'settings', 'qr', 'incidents', 'permissions', 'student', 'retake'] : ['review', 'feedbackPresent'])
]);
const toolSpecificActions = {
    cards: new Set(['csv', 'pickGo', 'openScannedResult', 'fbShow', 'fbPreview', 'detail', 'reviewEvidence']),
    check: new Set(['publish', 'unpublish', 'startSession', 'newTask', 'newGroup', 'nextGroup', 'grpEnd', 'showQr', 'openStudent', 'add', 'remove', 'clearCard', 'wipeCard', 'issueCode', 'issueReturnPermission', 'retakeCreate'])
};

function toolForwardLearnerLink(hash) {
    if (!/^#(?:task=|result=|unlock=|receipt=|scan-task$|student$)/.test(hash)) return false;
    const url = new URL('../routewrite/', location.href);
    url.hash = hash;
    location.replace(url.href);
    return true;
}

function toolAllowsAction(action, value) {
    if (standalone || previewMode) return true;
    if (toolContextInvalid) return action === 'page' && ['about','prefs','data'].includes(value);
    return action === 'page' ? toolViews.has(value) || value === 'account' : !toolSpecificActions[toolCards ? 'cards' : 'check'].has(action);
}

function toolNavigation(groups) {
    const labels = new Map(groups.flatMap(([, items]) => items).map(item => [item[0], item]));
    const items = ids => ids.map(id => id === 'transfer' && toolCards
        ? ['transfer', 'scan', uiLanguage === 'en' ? 'Scan requests' : 'Skenēt pieprasījumus']
        : labels.get(id)).filter(Boolean);
    // V5.9.0: one menu for the instructor workspace — RouteMaster sections and the companion module are always one click away.
    const ctx = new URLSearchParams(location.search), keep = new URLSearchParams();
    for (const key of ['activity', 'group', 'task']) if (ctx.get(key)) keep.set(key, ctx.get(key));
    if (workspace?.activeId && !keep.get('task') && keep.get('activity')) keep.set('task', workspace.activeId);
    const en = uiLanguage === 'en', q = keep.toString();
    const master = [['href:../#overview', 'home', en ? 'Overview' : 'Pārskats'], ['href:../#activities', 'list', en ? 'Activities' : 'Aktivitātes'],
        ['href:../#results', 'results', en ? 'Results' : 'Rezultāti'], ['href:../#people', 'user', en ? 'Participants' : 'Dalībnieki'],
        toolCards ? ['href:../routecheck/?' + (q ? q + '&' : '') + 'view=review&return=overview', 'results', 'RouteCheck · ' + (en ? 'Results review' : 'Rezultātu pārskats')]
            : ['href:../routecards/?' + (q ? q + '&' : '') + 'view=' + (q ? 'qr' : 'tasks') + '&return=overview', 'route', 'RouteCards · ' + (en ? 'Card and QR' : 'Kartīte un QR')]];
    return [
        ...(standalone || previewMode ? [] : [['RouteMaster', master]]),
        [APP.name, items(toolCards ? ['home', 'tasks', 'editor', 'settings', 'qr', 'student', 'transfer', 'incidents', 'permissions'] : ['home', 'transfer', 'review'])],
        [uiText('Vispārīgi'), [...items(['data', 'move', 'prefs']), ...(standalone || previewMode ? [] : [['href:../#guide', 'book', en ? 'Guide' : 'Ceļvedis']]), ...items(['about'])]]
    ];
}

function toolTabs() {
    return toolCards
        ? [['home', 'home', uiText('Pārskats')], ['editor', 'route', uiText('Kartīte')], ['qr', 'qr', 'QR'], ['incidents', 'flag', uiText('Pārkāpumi')], ['menu', 'menu', uiText('Vairāk')]]
        : [['home', 'home', uiText('Pārskats')], ['transfer', 'scan', uiText('Saņemt')], ['review', 'results', uiText('Rezultāti')], ['menu', 'menu', uiText('Vairāk')]];
}

function toolEnforcePage() {
    if (!standalone && !previewMode && page !== 'account' && !toolViews.has(page)) page = 'home';
}

function toolHome() {
    const description = uiLanguage === 'en'
        ? toolCards ? 'Prepare a card and publish it for a group.' : 'Receive submissions, assess them and share feedback.'
        : toolCards ? 'Sagatavo kartīti un publicē to grupai.' : 'Saņem un pārbaudi iesniegumus un izsniedz rezultātus.';
    const actions = toolCards
        ? btn(uiText('Rediģēt kartīti'), 'page', 'editor', 'primary') + btn(uiText('Visi uzdevumi'), 'page', 'tasks') + btn(uiText('Uzdevuma QR'), 'page', 'qr') +
            `<a class="button" href="../#results">${icon('results')}${uiLanguage === 'en' ? 'Results in RouteMaster' : 'Rezultāti RouteMaster'}</a>`
        : btn(uiText('Saņemt darbus'), 'page', 'transfer', 'primary') + btn(uiText('Rezultāti'), 'page', 'review') + btn(uiText('Ielādēt kopiju'), 'page', 'data');
    const records = sortedTasks();
    const stats = toolCards
        ? [[cardFamilies().length, uiLanguage === 'en' ? 'Cards' : 'Kartītes'],
            [records.filter(groupActive).length, uiLanguage === 'en' ? 'Active sessions' : 'Aktīvas nodarbības'],
            [records.flatMap(record => record.permissions || []).filter(record => !record.issuedAt && record.until > Date.now()).length, uiLanguage === 'en' ? 'Pending requests' : 'Gaida atļauju']]
        : [[records.filter(record => record.published).length, uiLanguage === 'en' ? 'Available assignments' : 'Pieejami uzdevumi'],
            [records.reduce((count, record) => count + (record.subs?.length || 0), 0), uiLanguage === 'en' ? 'Submissions' : 'Saņemti darbi'],
            [pendingList().length, uiLanguage === 'en' ? 'Awaiting decryption' : 'Gaida atšifrēšanu']];
    const summary = '<div class="stats">' + stats.map(([count, label]) => `<div class="stat"><div class="v">${count}</div><div class="l">${label}</div></div>`).join('') + '</div>';
    const recent = toolCards
        // Each group session leads to its results: RouteCheck review when linked to Master, otherwise the link step.
        ? groupSessions(cardRootId(activeRecord())).slice(0, 8).map(record => {
            // V5.12.14: the works received for the session (RouteCheck/Master copy too), one button «Darbi · N».
            const n = typeof routeWorkCount === 'function' ? routeWorkCount(record) : record.subs?.length || 0, ctx = record.routeContext;
            const link = ctx && routeSuite.isRegistered(ctx)
                ? `<a class="button sm${n ? ' primary' : ''}" href="../routecheck/?${E(new URLSearchParams({activity:ctx.activity,group:ctx.group,task:record.id,view:'review',return:'overview'}).toString())}">${uiLanguage === 'en' ? 'Works' : 'Darbi'} · ${n}</a>`
                : n ? `<a class="button sm" href="?view=data">${uiLanguage === 'en' ? 'Link to see works' : 'Sasaistīt, lai redzētu darbus'} · ${n}</a>` : '';
            return `<li class="row between"><span>${E(sessionLabel(record))} · ${sessionStatus(record)}</span>${link}</li>`;
        })
        // Each recent result opens that work in the detailed review (same deep link as Master tables).
        : subs.slice(-8).reverse().map(record => {
            const href = new URL(location.href);
            href.hash = '';
            href.searchParams.set('view', 'review');
            href.searchParams.set('work', record.id);
            const pct = assess(record).pct, mark = typeof markText === 'function' && showMarkHome() ? markText(pct) : '';
            return `<li><a class="session-link" href="${E(href.pathname + href.search)}"><span><b>${E(record.name)}</b><small>${E([record.group, record.sent].filter(Boolean).join(' · '))}</small></span><span class="session-score"><b>${pct}%</b>${mark ? `<small>${E(mark)}</small>` : ''}</span></a></li>`;
        });
    function showMarkHome() { try { return typeof gradingUsesLevels === 'function' ? gradingUsesLevels() : true; } catch { return false; } }
    const recentTitle = toolCards ? (uiLanguage === 'en' ? 'Groups for this card' : 'Šīs kartītes grupas')
        : (uiLanguage === 'en' ? 'Recent results for this assignment' : 'Uzdevuma jaunākie rezultāti');
    const empty = toolCards ? (uiLanguage === 'en' ? 'No groups added to this card yet.' : 'Šai kartītei vēl nav pievienotu grupu.')
        : (uiLanguage === 'en' ? 'No submissions for this assignment yet.' : 'Šim uzdevumam vēl nav iesniegumu.');
    return header(APP.name, description) + summary + `<section class="card"><h2>${E(title)}</h2><div class="row mt">${actions}</div></section>` +
        `<section class="card"><h2>${recentTitle}</h2>${recent.length ? '<ul class="session-list">' + recent.join('') + '</ul>' : '<p class="muted">' + empty + '</p>'}</section>`;
}

function toolContextBar() {
    if (standalone || previewMode || presentWin || presentMode || page === 'feedbackPresent') return '';
    if (toolCards && page === 'data') return legacyPanel();
    const back = toolContext ? routeFamily.url('RouteMaster', toolContext, workspace.activeId) : '';
    const master = back ? routeSuite.read('master') : null;
    const contextLabel = master ? [master.activities.find(item => item.id === toolContext.activity)?.name,
        master.groups.find(item => item.id === toolContext.group)?.name].filter(Boolean).join(' · ') : '';
    const returnLink = contextLabel ? `<span><strong>${E(contextLabel)}</strong></span>` : '';
    const packetActions = toolCards && publicTask && ['home', 'editor', 'qr', 'settings', 'transfer', 'incidents', 'permissions'].includes(page)
        ? (toolContext
            ? `<a class="button" href="${E(routeFamily.url('RouteCheck', toolContext, workspace.activeId))}">${uiLanguage === 'en' ? 'Receive and review submissions' : 'Saņemt un pārbaudīt darbus'} ${icon('arrow')}</a>`
            : btn(uiLanguage === 'en' ? 'Open in RouteCheck' : 'Nodot RouteCheck', 'toolReview', '', 'primary')) +
            btn(uiLanguage === 'en' ? 'Download review file' : 'Lejupielādēt pārbaudes failu', 'toolReviewFile') +
            (typeof ROUTE_MAP !== 'undefined' && publicTask.mp && !publicTask.mp.m ? btn(uiLanguage === 'en' ? 'Map file for participants' : 'Kartes fails dalībniekiem', 'toolMapFile') : '')
        : '';
    const cardActions = !toolCards && toolContext && publicTask && ['home','transfer','review'].includes(page)
        ? `<a class="button" href="${E(routeFamily.url('RouteCards', toolContext, workspace.activeId))}&view=qr">${uiLanguage === 'en' ? 'Assignment and QR' : 'Uzdevums un QR'}</a><a class="button" href="${E(routeFamily.url('RouteCards', toolContext, workspace.activeId))}&view=transfer">${uiLanguage === 'en' ? 'Incidents and permissions' : 'Incidenti un atļaujas'}</a>`
        : '';
    return returnLink || packetActions || cardActions
        ? `<div class="card row no-print">${returnLink}${packetActions}${cardActions}</div>`
        : '';
}

function toolReviewRecord() {
    if (!toolCards || !publicTask || !encPrivate) throw Error(uiText('Uzdevumam nav publiskās atslēgas.'));
    captureActive();
    const record = cp(activeRecord());
    if (!record?.published) throw Error(uiText('Vispirms publicē uzdevumu.'));
    // Reviewing needs the decryption key and grading data. Signing and existing private work stay with their owners.
    record.keys = { encPriv: record.keys.encPriv, encPub: record.keys.encPub };
    record.subs = [];
    record.incidents = [];
    record.permissions = [];
    return record;
}

function toolExportReview() {
    const record = toolReviewRecord();
    downloadFile('routecheck-parbaude.json', JSON.stringify({
        format: 'routecheck-backup', v: 4, workspace: { tasks: { [record.id]: record } }
    }), 'application/json');
}

function toolOfferReview() {
    const record = toolReviewRecord(), key = crypto.randomUUID();
    routeSuite.write('handoff:' + key, { record, context: toolContext, expires: Date.now() + 30 * 60000 });
    const target = new URL('../routecheck/', location.href);
    if (toolContext) target.search = new URLSearchParams(toolContext);
    if (routeFamily.returnView()) target.searchParams.set('return', routeFamily.returnView());
    target.searchParams.set('review', key);
    location.assign(target);
}

// V5.12.11: a card session or assignment that belongs to another group of RouteMaster opens with that group — the page
// follows the work (URL and context), instead of refusing it with «Atver šai kartītei piesaistīto aktivitātes grupu».
function toolAdoptContext(next) {
    if (!toolContext || !next || !routeSuite.isRegistered(next) || routeSuite.suffix(next) === routeSuite.suffix(toolContext)) return false;
    Object.assign(toolContext, { activity: next.activity, group: next.group });
    try {
        const url = new URL(location.href);
        url.searchParams.set('activity', next.activity); url.searchParams.set('group', next.group);
        history.replaceState(history.state, '', url.href);
    } catch { }
    window.dispatchEvent(new CustomEvent('route-context-changed', { detail: { ...toolContext } }));
    return true;
}
// How a session is done (in person or remotely) and its settings belong to its own activity. The page can be opened without
// `activity` and `group` in the address (menu, search, «Visi uzdevumi»), so the session's own link always comes first.
const toolActivityContext = (record = activeRecord()) => routeSuite.isRegistered(record?.routeContext) ? record.routeContext
    : toolContext && routeSuite.isRegistered(toolContext) ? toolContext : null;
const toolActivity = (record = activeRecord()) => {
    const context = toolActivityContext(record);
    return context ? routeSuite.read('master')?.activities?.find(a => a.id === context.activity) || null : null;
};

// The registered group that holds this assignment (RouteCheck), newest publication first.
function toolContextOfTask(taskId) {
    if (!taskId) return null;
    const prefix = 'route-suite:v1:assignment:', found = [];
    try {
        for (const name of Object.keys(localStorage)) {
            if (!name.startsWith(prefix) || !name.endsWith(':' + taskId)) continue;
            const [activity, group] = name.slice(prefix.length).split(':');
            const entry = routeSuite.read(name.slice('route-suite:v1:'.length));
            if (routeSuite.isRegistered({ activity, group })) found.push({ activity, group, at: +(entry?.publication?.at || entry?.updated || 0) });
        }
    } catch { }
    found.sort((a, b) => b.at - a.at);
    return found[0] ? { activity: found[0].activity, group: found[0].group } : null;
}

function toolPrepareManagedPublication() {
    if (!toolCards || !toolContext || previewMode || presentWin || standalone) return;
    if (!routeSuite.isRegistered(toolContext)) throw Error(uiText('Aktivitāte vai grupa nav pieejama.'));
    const record = activeRecord();
    const bound = record.routeContext;
    if (bound && routeSuite.suffix(bound) !== routeSuite.suffix(toolContext)) toolAdoptContext(bound);
    if (bound && routeSuite.suffix(bound) !== routeSuite.suffix(toolContext)) {
        throw Error(uiLanguage === 'en' ? 'This session belongs to a group that is no longer in RouteMaster (deleted or archived). Go back to RouteMaster and choose the activity group you need.' : 'Šī nodarbība pieder grupai, kuras RouteMaster vairs nav (dzēsta vai arhivēta). Atgriezieties RouteMaster un izvēlieties vajadzīgo aktivitātes grupu.');
    }
    const groupName = routeSuite.read('master').groups.find(item => item.id === toolContext.group)?.name;
    if (!groupName) throw Error(uiLanguage === 'en' ? 'Group unavailable.' : 'Grupa nav pieejama.');
    if (publicTask && !bound && publicTask.group !== groupName.slice(0, 60)) {
        throw Error(uiLanguage === 'en' ? 'This group has no session of this card yet. In RouteMaster, give the card to the group («Use this card»).' : 'Šai grupai vēl nav šīs kartītes nodarbības. RouteMaster grupā izvēlieties kartīti («Izmantot šo kartīti»).');
    }
    if (!publicTask) group = groupName.slice(0, 60);
    record.routeContext = toolContext;
}

// The latest private review snapshot stays available for reopening/recovery in the
// same browser. Only Cards writes it; Check never gets the signing key.
// V5.9.5: only grading inputs change the review revision. Ending a session, renaming, group/school or timing
// changes update the review copy but never hide results already received in RouteMaster.
function toolGradingContent(record) {
    const { refs, given, graded, cfg } = record;
    const { limit, prep, plan, ...grading } = cfg || {};
    // The name of a column is only shown; its id, kind and tolerance decide the result.
    if (grading.columns) grading.columns = grading.columns.map(({ label, ...column }) => column);
    return JSON.stringify({ refs, given, graded, cfg: grading });
}
function toolReviewContent(record) {
    // `mapLink` (docs/MAP-INTEGRATION.md) refreshes the review copy, but it is not a grading input: the revision stays.
    const { title, group, school, refs, cfg, given, graded, published, retake, cardId, closed, mapLink, mapUse } = record;
    return JSON.stringify({ title, group, school, refs, cfg, given, graded, published, retake, cardId, closed, mapLink, mapUse });
}

// The map of a card stays on the record, never in `refs` or the published task: refs go to the grading server and the
// task goes to the participant. Group sessions and retakes keep the map version of the card they were made from.
{
    const baseCopy = copyCardSettings, baseDuplicate = duplicateTask;
    copyCardSettings = (source, record) => {
        const copy = baseCopy(source, record);
        for (const key of ['mapLink', 'mapUse']) if (source[key]) copy[key] = cp(source[key]);
        return copy;
    };
    duplicateTask = async (taskId, options) => {
        const { mapLink, mapUse } = workspace.tasks[taskId] || {};
        await baseDuplicate(taskId, options);
        if (mapLink || mapUse) { Object.assign(activeRecord(), cp({ ...(mapLink ? { mapLink } : {}), ...(mapUse ? { mapUse } : {}) })); saveWorkspace(); }
    };
}

// Digital map (mapUse.mode === 'digital'): the published task gets `mp`, the participant's part of the card's map version.
// RouteMap builds that part from a list of permitted fields, so no answers, control marks or project data are in it.
// The numbers of a card are always LKS-92, so the participant gets that grid also when the map was published with MGRS.
const toolMapChoice = (record, { route = true, answers = true } = {}) => ({ show: record.mapUse.show,
    ...(route && record.mapLink?.routeId ? { routeId: record.mapLink.routeId } : {}), ...(answers ? { answers: 'lks92' } : {}) });
async function toolTaskMap(record, kind) {
    const use = record?.mapUse;
    if (use?.mode !== 'digital') return null;
    const en = uiLanguage === 'en', id = routeSuite.id(record.mapLink?.publishedMapId), published = id && routeSuite.read('map-pub:' + id);
    if (!id) throw Error(en ? 'This card has no published map. Publish the map in RouteMap and send the route again, or choose a paper map.' : 'Šai kartītei nav publicētas kartes. Publicē karti RouteMap un nodod maršrutu vēlreiz vai izvēlies fizisku karti.');
    if (!published) throw Error(en ? 'The published map is not on this device. Sync or restore the data, or choose a paper map.' : 'Publicētā karte nav šajā ierīcē. Sinhronizē vai atjauno datus, vai izvēlies fizisku karti.');
    // Only the route of this card: a map can hold the routes of other groups too.
    const { data, text } = routeMapParticipant.from(published, toolMapChoice(record, kind));
    // Participants get a local map as a file, so its picture must be on this device before the task is given out.
    if (data.image && !await toolMapImage(data)) throw Error(en ? 'The map picture is not on this device. Open the map in RouteMap and add the file again, or choose a paper map.' : 'Kartes attēls nav šajā ierīcē. Atver karti RouteMap un pievieno failu vēlreiz vai izvēlies fizisku karti.');
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
    // The scale the card is graded at, so that the ruler on the map matches it.
    const scale = Number.isSafeInteger(+cfg.scale) && +cfg.scale > 0 ? +cfg.scale : 0;
    return { id, h: [...hash].map(b => b.toString(16).padStart(2, '0')).join(''), t: cp(use.tools || []), c: cp(use.controls || {}), ...toolReaderRule(use), ...(['grid', 'geographic'].includes(use.north) ? { n: use.north } : {}), ...(scale ? { s: scale } : {}), ...(data.online ? { m: data } : {}) };
}
// The coordinate reader of a digital task: mp.r = { m, a, x, w }. Left out when it follows the map by itself, so such tasks stay as they were.
// It is a copy: what the leader changes later does not touch a task that is already out.
function toolReaderRule(use) {
    const { mode, allowed = [], change = true, help = false } = use.reader || {};
    if (!use.tools?.includes('coordinateScale') || !['fixed', 'list', 'manual'].includes(mode)) return {};
    if (mode !== 'manual' && !allowed.length) throw Error(uiLanguage === 'en' ? 'Choose at least one scale for the coordinate reader.' : 'Izvēlies vismaz vienu koordinātu noteicēja mērogu.');
    return { r: { m: mode, ...(mode === 'manual' ? {} : { a: cp(mode === 'fixed' ? allowed.slice(0, 1) : allowed) }), ...(change === false && mode !== 'fixed' ? { x: 0 } : {}), ...(help && mode !== 'fixed' ? { w: 1 } : {}) } };
}
async function toolMapImage(data) {
    try { return await routeMapAssets.get(data.image.assetId); } catch { return null; }
}
// The same participant map the task was published with: its checksum is in the task, so a later change is refused here, not at the participant.
async function toolMapFile(mp = publicTask.mp) {
    const { data, image } = await toolIssuedMap(activeRecord(), mp);
    downloadFile(fileSafe(title) + ' karte.json', await routeMapParticipant.packFile(data, image), 'application/json');
}
async function toolIssuedMap(record, mp) {
    const en = uiLanguage === 'en';
    // Earlier tasks hold the checksum of a map with its own grid, and before that of a map with all routes.
    let map, kind;
    for (kind of [{}, { answers: false }, { route: false, answers: false }]) { map = await toolTaskMap(record, kind); if (map?.h === mp.h) break; }
    if (map?.h !== mp.h) throw Error(en ? 'The map settings were changed after publishing. This task needs the map it was published with.' : 'Kartes iestatījumi pēc publicēšanas ir mainīti. Šim uzdevumam vajag karti, ar kuru tas publicēts.');
    const { data } = routeMapParticipant.from(routeSuite.read('map-pub:' + map.id), toolMapChoice(record, kind));
    return { data, image: data.image ? await toolMapImage(data) : null };
}
// «Izglītojamā skats»: the simulated page is this page with ?preview=1, so it gets the map of the card here, the way the published task gets
// it in RouteWrite. Only this window changes; nothing is published or saved. A local map opens by itself, because its file is on this device.
async function toolPreviewMap() {
    const baseDraft = draftTask, record = activeRecord(), sim = toolCardSim(record);
    let map = null;
    // The reason a map cannot be shown stands beside the simulated device (toolSimulationMapNote).
    if (typeof ROUTE_MAP !== 'undefined') try { map = await toolTaskMap(record); } catch { }
    draftTask = (...args) => ({ ...baseDraft(...args), ...(sim ? { sim } : {}), ...(map ? { mp: map } : {}) });
    if (map) publicTask ||= draftTask();
    if (typeof routeTaskMap === 'undefined') return;
    const load = routeTaskMap.load;
    routeTaskMap.load = async task => !task.mp.m && await toolIssuedMap(record, task.mp).catch(() => null) || load(task);
}
// What the leader has to know about the map in the simulation. An error comes a moment later: it needs the map itself.
function toolSimulationMapNote() {
    if (typeof ROUTE_MAP === 'undefined') return '';
    const tr = (lv, en) => uiLanguage === 'en' ? en : lv, record = activeRecord();
    const kind = publicTask ? publicTask.mp ? 'digital' : 'paper' : toolMapKind(record);
    const text = kind === 'digital' ? tr('Karte: <b>interaktīva</b>. Tā atveras, kad dalībnieks sāk darbu: datorā blakus kartītei, telefonā ar pogu «Karte».', 'Map: <b>interactive</b>. It opens when the participant starts the work: beside the card on a computer, with the “Map” button on a phone.')
        : kind === 'paper' ? tr('Karte: <b>fiziska</b>. Simulācijā interaktīvas kartes nav.', 'Map: <b>paper</b>. There is no interactive map in the simulation.')
        : tr('Kartes veids <b>nav izvēlēts</b>. Lai simulācijā redzētu interaktīvo karti, izvēlies to lapā «Vērtēšana un laiks».', 'The map <b>is not chosen</b>. To see the interactive map in the simulation, choose it on the “Grading and time” page.');
    if (kind === 'digital') (publicTask ? toolIssuedMap(record, publicTask.mp) : toolTaskMap(record)).then(map => {
        if (publicTask ? publicTask.mp.m : map.m) return;
        const note = document.getElementById('simMap');
        if (note) note.append(' ' + tr('Īstajā darbā dalībnieks vispirms izvēlas kartes failu, ko saņēma no tevis.', 'In the real work the participant first chooses the map file you gave them.'));
    }, error => {
        const note = document.getElementById('simMap');
        if (note) { note.className = 'notice warn'; note.textContent = error.message; }
    });
    return `<p class="sim-mode muted" id="simMap" role="status">${text}</p>`;
}
let toolLinkMap = null;     // the map in the simulation link made last
if (toolCards && typeof ROUTE_MAP !== 'undefined') addEventListener('DOMContentLoaded', () => {
    if (previewMode) return;
    const basePublish = publish, baseDraft = draftTask, baseLink = phoneSimulationLink;
    let map = null;
    phoneSimulationLink = async () => {
        map = toolLinkMap = await toolTaskMap(activeRecord());
        try { return await baseLink(); } finally { map = null; }
    };
    draftTask = (...args) => map ? { ...baseDraft(...args), mp: map } : baseDraft(...args);
    publish = async (...args) => {
        if (!publicTask && !toolMapKind(activeRecord())) throw Error(uiLanguage === 'en' ? 'First choose the map for the participant: paper or interactive.' : 'Vispirms izvēlies dalībnieka kartes veidu: fiziska vai interaktīva karte.');
        if (!publicTask) map = await toolTaskMap(activeRecord());
        try { return await basePublish(...args); } finally { map = null; }
    };
});

// Simulated training grid (docs/MAP-INTEGRATION.md): the card has it from RouteMap, the task gets only the two scales, also with a
// paper map, and the result repeats them. An issued task keeps what it was published with.
const toolCardSim = record => record?.mapLink?.calc?.grid === 'simulated' ? routeSuite.sim(record.mapLink.calc.simulation) : null;
function toolSimOf(record) {
    const task = record && record.id === workspace.activeId ? publicTask : record?.published;
    return task ? routeSuite.sim(task.sim) : toolCardSim(record);
}
addEventListener('DOMContentLoaded', () => {
    if (standalone || previewMode) return;
    if (toolCards) {
        const base = draftTask;
        draftTask = (...args) => { const sim = toolCardSim(activeRecord()); return { ...base(...args), ...(sim ? { sim } : {}) }; };
        const basePresent = presentView;
        presentView = (...args) => {
            const text = routeSuite.simText(toolSimOf(activeRecord()), uiLanguage === 'en');
            return text ? basePresent(...args).replace('</h1>', () => `</h1><p class="pv-group pv-sim">${text.mark}</p>`) : basePresent(...args);
        };
    } else {
        // The CSV of an ordinary task keeps its columns.
        const baseResults = resultsCSV, baseCSV = toCSV;
        let column = null;
        toCSV = rows => baseCSV(column ? rows.map((row, i) => [...row, i ? column : uiLanguage === 'en' ? 'Grid' : 'Režģis']) : rows);
        resultsCSV = (...args) => {
            const text = routeSuite.simText(toolSimOf(activeRecord()), uiLanguage === 'en');
            column = text && `${text.mark}; ${text.unit}`;
            try { return baseResults(...args); } finally { column = null; }
        };
    }
    const pages = toolCards ? ['editor', 'settings', 'qr'] : ['transfer', 'review'];
    const paint = () => {
        const old = document.getElementById('simNote'), record = activeRecord();
        const text = !presentMode && !presentWin && pages.includes(page) ? routeSuite.simText(toolSimOf(record), uiLanguage === 'en') : null;
        if (!text) return old?.remove();
        const en = uiLanguage === 'en', sim = toolSimOf(record);
        const other = toolCards && +cfg.scale !== sim.scale ? (en ? ' The card scale is different, so the distance tolerance does not match this grid.' : ' Kartītei ir cits mērogs, tāpēc attāluma pielaide neatbilst šim režģim.') : '';
        const html = `<b>${text.mark}.</b> ${text.unit}. ${en ? 'All coordinates and distances of this task are simulated, not real.' : 'Visas šī uzdevuma koordinātas un attālumi ir simulēti, nevis īsti.'}${other ? `<strong>${other}</strong>` : ''}`;
        if (old?.dataset.was === html) return;
        old?.remove();
        const note = Object.assign(document.createElement('p'), { id: 'simNote', className: 'sim-grid-note', innerHTML: html });
        note.dataset.was = html;
        document.querySelector('#main .page-head')?.after(note);
    };
    const baseRender = render;
    render = function () { const result = baseRender.apply(this, arguments); paint(); return result; };
    document.addEventListener('change', event => { if (event.target.id === 'scaleSel' || event.target.dataset?.cfg === 'scale') setTimeout(paint); });
    paint();
});

// A route prepared in RouteMap (?map=<nonce>) becomes a new unpublished card. It never changes an existing card.
// Off unless the build has ROUTE_MAP=1; the envelope check and conversion belong to RouteMap (apps/map/handoff.js).
async function toolReceiveMap(url) {
    const nonce = url.searchParams.get('map');
    if (nonce === null) return false;
    url.searchParams.delete('map');
    history.replaceState(null, '', url.href);
    const failed = uiLanguage === 'en' ? 'The route was not received. Open RouteMap and send it to RouteCards again.'
        : 'Maršruts nav saņemts. Atver RouteMap un nodod to RouteCards vēlreiz.';
    if (!routeSuite.id(nonce)) throw Error(failed);
    const key = 'route-suite:v1:map-handoff:' + nonce;
    let handoff = null;
    try { handoff = JSON.parse(sessionStorage.getItem(key)); } catch { }
    sessionStorage.removeItem(key);
    if (!handoff || !(handoff.expires >= Date.now())) throw Error(failed);
    const card = routeMapHandoff.toCard(routeMapHandoff.check(handoff.envelope));
    // RouteWrite opens tasks with 1-30 legs (validateStudentTask).
    if (card.refs.length > 30) throw Error(uiLanguage === 'en' ? 'A card can have up to 30 legs. Split the route in RouteMap.' : 'Kartītē var būt līdz 30 posmiem. Sadali maršrutu RouteMap.');
    const before = workspace.activeId;
    // Opened from a group in RouteMaster, the map gives that group its card, the same way as «Jauna kartīte» there (new=1).
    await createTask(false, !toolContext);
    const created = workspace.activeId;
    try {
        title = availableCardTitle(card.title);
        refs = cp(card.refs);
        given = { ...defaultGiven(), ...card.given };
        // RouteMap marks the legend as given even when no point has one. Without a value there is nothing to give: the column
        // stays for the participant to fill in instead of disappearing.
        for (const [k] of fields) if (given[k] && !columnHasValue(k)) given[k] = false;
        cfg = { ...cfg, ...card.cfg };
        activeRecord().mapLink = cp(card.mapLink);
        validateRefs();
        if (toolContext) toolPrepareManagedPublication();
        saveWorkspace();
        if (storageError) throw Error(storageError);
    } catch (error) {
        await activate(before);
        delete workspace.tasks[created];
        saveWorkspace();
        throw error;
    }
    page = 'editor';
    if (toolContext) {
        routeSuite.write('managed-draft:' + routeSuite.suffix(toolContext), created);
        url.searchParams.set('task', created);
        url.searchParams.set('view', page);
        history.replaceState(null, '', url.href);
        notice = uiLanguage === 'en' ? 'A new card was created from the map for the group “' + group + '”. Check the answers, then start the task.'
            : 'No kartes izveidota jauna kartīte grupai «' + group + '». Pārbaudi atbildes, tad sāc uzdevumu.';
        return true;
    }
    notice = uiLanguage === 'en' ? 'A new card was created from the map. Check the answers before giving it to a group.'
        : 'No kartes izveidota jauna kartīte. Pārbaudi atbildes, pirms dod to grupai.';
    return true;
}

function toolAfterSave() {
    if (toolContextInvalid || storageError) return;
    const record = activeRecord();
    if (!record) return;
    const managed = record.routeContext;
    if (!routeSuite.isRegistered(managed)) return;
    if (toolContext && routeSuite.suffix(managed) !== routeSuite.suffix(toolContext)) return;
    const context = routeSuite.suffix(managed), suffix = context + ':' + record.id;
    if (!toolCards) { toolSendResults(); return; }
    const previous = routeSuite.read('assignment:' + suffix);
    const summaryKey = 'incidents:' + suffix;
    const summary = { count: Array.isArray(record.incidents) ? record.incidents.length : 0 };
    if (JSON.stringify(routeSuite.read(summaryKey)) !== JSON.stringify(summary)) routeSuite.write(summaryKey, summary);
    if (!publicTask) {
        const { learner, ...history } = previous || {};
        routeSuite.remove('managed-review:' + suffix);
        const draft = { ...history, task: record.id, title: record.title, inactive: !!previous?.publication, draft: !previous?.publication };
        if (JSON.stringify(previous) !== JSON.stringify(draft)) routeSuite.write('assignment:' + suffix, draft);
        return;
    }
    if (!record.keys?.encPriv) return;
    const learner = assignmentLink ? new URL(assignmentLink, location.href).hash : previous?.learner;
    const reviewKey = 'managed-review:' + suffix;
    const snapshot = toolReviewRecord(), oldSnapshot = routeSuite.read(reviewKey);
    const changed = !oldSnapshot || toolReviewContent(oldSnapshot) !== toolReviewContent(snapshot);
    const gradingChanged = !oldSnapshot || toolGradingContent(oldSnapshot) !== toolGradingContent(snapshot);
    const revision = gradingChanged ? Math.max(previous?.reviewRevision || 0, oldSnapshot?.routeReviewRevision || 0) + 1
        : oldSnapshot.routeReviewRevision || previous?.reviewRevision || 1;
    snapshot.routeReviewRevision = revision;
    if (changed || !oldSnapshot.routeReviewRevision) routeSuite.write(reviewKey, snapshot);
    const assignment = { task: record.id, title: record.title, publication: publicTask.id, reviewRevision: revision,
        ...(routeSuite.id(record.mapLink?.publishedMapId) ? { map: record.mapLink.publishedMapId } : {}),
        ...(/^#task=[\w-]+$/.test(learner || '') ? { learner } : {}) };
    if (JSON.stringify(previous) !== JSON.stringify(assignment)) routeSuite.write('assignment:' + suffix, assignment);
}

async function toolLoadManagedReview(taskId) {
    const context = routeSuite.suffix(toolContext);
    if (toolCards || !routeSuite.isRegistered(toolContext)) return false;
    const assignment = routeSuite.read('assignment:' + context + ':' + taskId);
    // A withdrawn card keeps its received work: review is read-only from the saved review copy.
    const archived = !!(assignment?.inactive && !assignment.publication && assignment.reviewRevision);
    // V5.8.0: received work must always open. When the normal check fails but Master links this task to this group,
    // open the saved RouteCheck copy (or take it from RouteCards) instead of asking to publish.
    const fail = async reason => {
        if (assignment?.task === taskId && await toolRecoverReview(taskId)) { routeDev.log('I', 'RouteCheck pārskats atvērts no saglabātās kopijas (' + reason + ')'); return true; }
        window.toolReviewReason = reason; routeDev.log('W', 'RouteCheck pārskats nav atvērts: ' + reason + ' (' + taskId + ')'); return false;
    };
    if (assignment?.task !== taskId) return await fail('nav uzdevuma šajā aktivitātes grupā');
    if (!archived && (!assignment.publication || assignment.inactive)) return await fail('uzdevums nav publicēts');
    if (localStorage.getItem(WS_KEY) !== lastSaved) await loadWorkspace();
    const saved = workspace.tasks[taskId];
    if (archived) {
        if (!saved) return await fail('arhivētās kartītes pārbaudes kopija nav šajā pārlūkā');
        if (routeSuite.suffix(saved.routeContext) !== context) return await fail('arhivētā kartīte piesaistīta citai grupai');
        if (!Array.isArray(saved.subs) || !saved.keys?.encPriv) return await fail('arhivētajai kartītei nav darbu vai atšifrēšanas atslēgas');
        return true;
    }
    const record = routeSuite.read('managed-review:' + context + ':' + taskId);
    // Backward compatibility: previously consumed snapshot, saved copy can still be opened.
    if (!record) return !!(saved?.published?.id === assignment.publication && (await encKeyFor(saved))?.enc && !assignment.reviewRevision) || await fail('nav pārbaudes momentuzņēmuma');
    if (record.id !== taskId || record.published?.id !== assignment.publication ||
        routeSuite.suffix(record.routeContext) !== context || !(await importTaskKeys(record.keys, record.published))?.enc) return await fail('pārbaudes momentuzņēmums neatbilst');
    if (saved?.published && (saved.published.id !== record.published.id || saved.published.ek !== record.published.ek)) {
        throw Error(uiLanguage === 'en' ? 'The task key differs from the saved copy.' : 'Uzdevuma atslēga atšķiras no saglabātās kopijas.');
    }
    if (saved && saved.routeReviewRevision === record.routeReviewRevision && record.routeReviewRevision && (await encKeyFor(saved))?.enc) return true;
    if (!saved) await mergeTasks({ [taskId]: record });
    else {
        // capture globals first; overwrite only the Cards-owned definition, never results.
        captureActive();
        for (const field of ['title','group','school','refs','cfg','given','graded','published','keys','routeContext','routeReviewRevision','retake','cardId','closed','mapLink','mapUse']) {
            if (Object.hasOwn(record, field)) saved[field] = cp(record[field]);
            else delete saved[field];
        }
        keyCache.delete(taskId);
        if (workspace.activeId === taskId) {
            workspace.activeId = '';
            await activate(taskId);
        } else saveWorkspace();
    }
    if (storageError) throw Error(storageError);
    return true;
}

async function toolRecoverReview(taskId) {
    let saved = workspace.tasks[taskId];
    if (!saved || !Array.isArray(saved.subs) || !saved.keys?.encPriv) {
        let card = null;
        try { card = JSON.parse(localStorage.getItem('routemaster:routecards:v1:v4:workspace') || 'null')?.tasks?.[taskId]; } catch { }
        if (!card?.keys?.encPriv || !Array.isArray(card.subs) || !card.subs.length) return false;
        const copy = {...card, keys:{encPriv:card.keys.encPriv, encPub:card.keys.encPub}, incidents:[], permissions:[], routeReviewRevision:1, routeContext:{activity:toolContext.activity, group:toolContext.group}};
        if (saved) { captureActive(); workspace.tasks[taskId] = {...saved, ...copy, subs: saved.subs?.length ? saved.subs : copy.subs}; keyCache.delete(taskId); saveWorkspace(); }
        else await mergeTasks({ [taskId]: copy });
        saved = workspace.tasks[taskId];
    }
    if (!saved?.keys?.encPriv || !Array.isArray(saved.subs)) return false;
    // A copy linked to a group without an assignment (old relink) is moved to this group.
    const own = saved.routeContext && routeSuite.read('assignment:' + routeSuite.suffix(saved.routeContext) + ':' + taskId);
    if (!own) { saved.routeContext = {activity:toolContext.activity, group:toolContext.group}; saveWorkspace(); }
    return true;
}

function toolOfferRetake() {
    if (toolCards || page !== 'review') return;
    captureActive();
    const record = cp(activeRecord());
    delete record.keys;
    record.incidents = [];
    record.permissions = [];
    const key = crypto.randomUUID();
    routeSuite.write('retake:' + key, { record, context: toolContext, expires: Date.now() + 30 * 60000 });
    const target = new URL('../routecards/', location.href);
    if (toolContext) target.search = new URLSearchParams(toolContext);
    if (routeFamily.returnView()) target.searchParams.set('return', routeFamily.returnView());
    target.searchParams.set('retake', key);
    location.assign(target);
}

// The question before a new card, once the first picture of the page is gone.
let toolAsking = 0;
function toolAskCard() {
    clearTimeout(toolAsking);
    const splash = document.querySelector('#startup:not([hidden]), .startup:not([hidden])');
    if (splash?.checkVisibility?.()) return void (toolAsking = setTimeout(toolAskCard, 150));
    if (!document.querySelector('dialog.route-licence')) routeLicence.may('card.new');
}

async function toolStart() {
    if (previewMode && toolCards) await toolPreviewMap();
    if (previewMode || presentWin || feedbackPresent) return;
    if (toolContextInvalid) throw Error(uiLanguage === 'en' ? 'Activity or group unavailable. Return to RouteMaster.' : 'Aktivitāte vai grupa nav pieejama. Atgriezies RouteMaster.');
    await toolRepairOwnSessions();
    const url = new URL(location.href);
    if (typeof ROUTE_MAP !== 'undefined' && toolCards && await toolReceiveMap(url)) return;
    const requestedView = url.searchParams.get('view');
    if (!toolContext && ['data','prefs','transfer','tasks','review','editor','settings','incidents','permissions','qr','student','move'].includes(requestedView)
        && toolViews.has(requestedView)) page = requestedView;
    // «Jauna kartīte» is an address, not a press, so it asks the licence here: without one there is the list of own cards and the question.
    const mayCard = () => !toolCards || !window.routeLicence || routeLicence.allows('card.new');
    if (!mayCard() && requestedView === 'editor' && !url.searchParams.get('task') && !url.searchParams.get('card')) { page = 'tasks'; toolAskCard(); }
    const action = toolCards ? 'retake' : 'review';
    const offer = routeSuite.id(url.searchParams.get(action));
    if (offer) {
        const key = (toolCards ? 'retake:' : 'handoff:') + offer;
        const handoff = routeSuite.read(key);
        if (!handoff || handoff.expires < Date.now() || routeSuite.suffix(handoff.context) !== routeSuite.suffix(toolContext)) {
            if (handoff?.expires < Date.now()) routeSuite.remove(key);
            throw Error(uiLanguage === 'en' ? 'Open the published card in RouteCards and send it again.' : 'Atver publicēto kartīti RouteCards un nodod to vēlreiz.');
        }
        const { record } = handoff;
        if (!routeSuite.id(record?.id) || !record.published || !Array.isArray(record.refs)) throw Error(uiText('Nederīgs uzdevuma kods.'));
        if (!workspace.tasks[record.id]) {
            await mergeTasks({ [record.id]: record });
        } else {
            const saved = workspace.tasks[record.id];
            if (saved.published?.id !== record.published.id || saved.published?.ek !== record.published.ek) {
                throw Error(uiLanguage === 'en' ? 'The task key differs from the saved copy.' : 'Uzdevuma atslēga atšķiras no saglabātās kopijas.');
            }
            await mergeTasks({ [record.id]: record });
        }
        await activate(record.id);
        if (storageError) throw Error(storageError);
        routeSuite.remove(key);
        url.searchParams.delete(action);
        url.searchParams.set('task', record.id);
        if (toolCards) url.searchParams.set('view', 'retake');
        history.replaceState(null, '', url.href);
        if (toolCards) {
            retakeSelected = new Set();
            retakeExtra = [];
            page = 'retake';
        } else page = 'transfer';
        return;
    }
    let taskId = routeSuite.id(url.searchParams.get('task'));
    // V5.9.2 activity flow: Master gives a group a card from the library (card=<id>) or a new card (new=1).
    // The library card stays reusable; the group gets its own session with its own publication and results.
    const libraryCard = routeSuite.id(url.searchParams.get('card'));
    if (toolCards && toolContext && !taskId && (libraryCard || url.searchParams.get('new') === '1')) {
        const groupName = routeSuite.read('master')?.groups?.find(item => item.id === toolContext.group)?.name;
        if (!groupName) throw Error(uiLanguage === 'en' ? 'Group unavailable.' : 'Grupa nav pieejama.');
        const refuseCard = () => { if (!mayCard()) throw Error(routeLicence.words().join('. ')); };
        if (libraryCard) {
            const source = workspace.tasks[libraryCard];
            if (!source || source.retake) throw Error(uiLanguage === 'en' ? 'Card not found in RouteCards.' : 'Kartīte nav atrasta RouteCards.');
            // Already given to this group? Reuse that session instead of creating a duplicate.
            const template = source.cardTemplate ? source.id : source.cardId || '';
            const here = r => r && !r.retake && routeSuite.suffix(r.routeContext) === routeSuite.suffix(toolContext);
            // V5.11.3: a group can have several sessions of the card (started again); open the newest one that has not ended.
            const sessions = Object.values(workspace.tasks).filter(r => here(r) && template && r.cardId === template);
            const live = sessions.filter(r => typeof groupPhase !== 'function' || groupPhase(r) !== 'ended');
            const existing = here(source) ? source : (live.at(-1) || sessions.at(-1));
            if (existing) taskId = existing.id;
            else {
                refuseCard();
                const record = await createGroupSession(source.id, groupName.slice(0, 60), source.school || '');
                toolPrepareManagedPublication();
                saveWorkspace();
                taskId = record.id;
            }
            page = 'qr';
        } else {
            refuseCard();
            await createTask();
            toolPrepareManagedPublication();
            saveWorkspace();
            taskId = workspace.activeId;
            page = 'editor';
        }
        routeSuite.write('managed-draft:' + routeSuite.suffix(toolContext), taskId);
        url.searchParams.delete('card'); url.searchParams.delete('new');
        url.searchParams.set('task', taskId);
        if (!url.searchParams.get('view')) url.searchParams.set('view', page);
        history.replaceState(null, '', url.href);
    }
    if (toolContext && !taskId) {
        taskId = toolCards
            ? routeSuite.read('managed-draft:' + routeSuite.suffix(toolContext))
            : routeSuite.assignments(toolContext).filter(entry => entry.publication && !entry.inactive).at(-1)?.task;
    }
    if (!toolCards && toolContext && taskId &&
        !routeSuite.read('assignment:' + routeSuite.suffix(toolContext) + ':' + taskId)) toolAdoptContext(toolContextOfTask(taskId));
    if (!toolCards && toolContext && taskId &&
        !routeSuite.read('assignment:' + routeSuite.suffix(toolContext) + ':' + taskId)) {
        throw Error(uiLanguage === 'en' ? 'This assignment was not given to any group of this activity in RouteMaster (or the group was deleted). Open it from RouteMaster → Activities → the group.' : 'Šis uzdevums nav dots nevienai šīs aktivitātes grupai RouteMaster (vai grupa dzēsta). Atveriet to no RouteMaster → «Aktivitātes» → vajadzīgā grupa.');
    }
    if (toolContext && toolCards && !workspace.tasks[taskId] && !url.searchParams.has('task')) {
        if (!mayCard()) throw Error(routeLicence.words().join('. '));
        await createTask();
        toolPrepareManagedPublication();
        saveWorkspace();
        taskId = workspace.activeId;
        routeSuite.write('managed-draft:' + routeSuite.suffix(toolContext), taskId);
        url.searchParams.set('task', taskId);
        history.replaceState(null, '', url.href);
        page = 'editor';
    }
    if (taskId && !toolCards && toolContext) {
        if (!await toolLoadManagedReview(taskId)) {
            const reason = window.toolReviewReason || '';
            throw Error(uiLanguage === 'en' ? 'Review data unavailable (' + reason + '). Publish the assignment in RouteCards, or link cards in RouteCards → Data.'
                : /arhivēt/.test(reason) ? 'Pārbaudes dati nav pieejami: ' + reason + '. Atver RouteCards → «Dati un kopija» → «Sasaistīt», lai atjaunotu saiti.'
                : 'Pārbaudes dati nav pieejami: ' + reason + '. Vispirms publicē uzdevumu RouteCards.');
        }
        page = 'transfer';
    }
    if (taskId && toolCards && toolContext && workspace.tasks[taskId]?.routeContext) toolAdoptContext(workspace.tasks[taskId].routeContext);
    if (taskId && toolCards && toolContext && (!workspace.tasks[taskId] ||
        routeSuite.suffix(workspace.tasks[taskId].routeContext) !== routeSuite.suffix(toolContext))) {
        throw Error(uiLanguage === 'en' ? 'This card session is not in any group of RouteMaster (or the group was deleted). Open the card from RouteMaster → Activities → the group.' : 'Šī kartītes nodarbība nav nevienā RouteMaster grupā (vai grupa dzēsta). Atveriet kartīti no RouteMaster → «Aktivitātes» → vajadzīgā grupa.');
    }
    if (taskId && workspace.tasks[taskId]) {
        await activate(taskId);
        if (toolCards && toolContext && publicTask &&
            routeSuite.read('assignment:' + routeSuite.suffix(toolContext) + ':' + taskId)?.task === taskId) {
            toolPrepareManagedPublication();
            assignmentLink = link('task', await packObj(publicTask));
            saveWorkspace();
            toolAfterSave();
        }
        if (toolCards && ['retake', 'student', 'transfer', 'incidents','permissions','qr','editor','settings'].includes(url.searchParams.get('view'))) page = url.searchParams.get('view');
        else if (toolCards && toolContext) page = publicTask ? 'qr' : 'editor';
        if (!toolCards && url.searchParams.get('view') === 'review') {
            page = 'review';
            // Deep link from Master tables: open this participant's work in the detailed review.
            const work = url.searchParams.get('work');
            const index = work ? subs.findIndex(sub => sub.id === work) : -1;
            if (index >= 0) { rf = { g: '', s: '', i: '', l: '', q: '' }; active = index; window.toolFocusWork = true; }
            // V5.12.10: «Rezultāta kods» from the Master results table — prepare the short result code for this work.
            if (index >= 0 && url.searchParams.get('do') === 'resultcode') window.toolResultCodeAuto = work;
            // V5.8.0: “Retake” from RouteMaster opens the old RouteCheck retake setup directly.
            if (url.searchParams.get('do') === 'retake' && subs.length && publicTask) { toolOfferRetake(); return; }
        }
    }
}

if (!toolCards && toolContext) addEventListener('storage', event => {
    const prefix = 'route-suite:v1:assignment:' + routeSuite.suffix(toolContext) + ':';
    const taskId = event.key?.startsWith(prefix) && routeSuite.id(event.key.slice(prefix.length));
    if (!taskId || !event.newValue || typeof appReady === 'undefined' || previewMode || presentWin || feedbackPresent) return;
    const update = submissionQueue.then(async () => {
        await appReady;
        if (!await toolLoadManagedReview(taskId)) return;
        if (!publicTask && page === 'home') await activate(taskId);
        if (!scanOv && ['home','transfer','review'].includes(page)) render();
    });
    submissionQueue = update.catch(() => {});
});

function toolReviewReturn() {
    const url = new URL('../routecheck/', location.href);
    if (toolContext) url.search = new URLSearchParams(toolContext);
    if (routeFamily.returnView()) url.searchParams.set('return', routeFamily.returnView());
    url.searchParams.set('task', workspace.activeId);
    url.searchParams.set('view', 'review');
    return `<a href="${E(url.href)}">${uiText('Atpakaļ uz rezultātiem')}</a>`;
}

function toolSendResults() {
    if (toolCards) return;
    const context = activeRecord()?.routeContext;
    if (!routeSuite.isRegistered(context)) return;
    const suffix = routeSuite.suffix(context);
    const assignment = routeSuite.read('assignment:' + suffix + ':' + workspace.activeId);
    if (!assignment || assignment.task !== workspace.activeId || (assignment.publication || null) !== (publicTask?.id || null) ||
        (assignment.reviewRevision && activeRecord().routeReviewRevision !== assignment.reviewRevision)) return;
    const key = 'results:' + suffix + ':' + assignment.task;
    const previous = routeSuite.read(key);
    const results = subs.map(submission => {
        const value = assess(submission);
        const candidate = { id: submission.id, name: submission.name, points: value.points, maximum: value.total, percent: value.pct,
            submissionRevision: receiptRevision(submission.returnRevision), updated: submission.updated || 0,
            reviewRevision: assignment.reviewRevision || 0, ...(submission.remoteTrust ? {trustState:submission.remoteTrust.state} : {}) };
        const old = previous?.results?.find(item => item.id === candidate.id);
        const unchanged = old && Object.keys(candidate).every(field => candidate[field] === old[field]);
        // V5.8.0: details for the Master results table. They never change the revision (approvals stay valid).
        return { ...candidate, revision: unchanged ? old.revision : Math.max(old?.revision ?? -1, candidate.submissionRevision - 1) + 1,
            detail: toolResultDetail(submission, value) };
    });
    const delivery = { task: assignment.task, reviewRevision: assignment.reviewRevision || 0, results };
    if (!subs.length && previous?.results?.length && !toolResultsWritten.has(key)) return;
    if (JSON.stringify(previous) !== JSON.stringify(delivery)) routeSuite.write(key, delivery);
    toolResultsWritten.add(key);
}

const toolResultsWritten = new Set();

// The state of the final grade at the moment a result is shown or given: `fin` 0 — no approval in this activity, 1 — waits
// for the instructor, 2 — approved (`fp` percent). Approvals live in RouteMaster (`final`), for one revision of the work.
function toolFinalState(submission) {
    try {
        const c = activeRecord()?.routeContext, master = c && routeSuite.read('master'), activity = master?.activities?.find(a => a.id === c.activity);
        if (!activity || !submission?.id) return {};
        if (activity.finalApproval === false) return { fin: 0 };
        const work = routeData.delivery(c.activity, c.group, activeRecord().id).results.find(r => r.id === submission.id);
        const done = work && master.final?.[[c.activity, c.group, activeRecord().id, work.id, work.revision].join(':')];
        return done ? { fin: 2, fp: done.percent } : { fin: 1 };
    } catch { return {}; }
}
// V5.12.13: the in-person result summary (the same data as the result QR — codes per field, no correct answers) so
// RouteMaster can issue a result short code right in its results table (routeResultText encrypts it for the participant).
function toolResultPayload(submission) {
    if (submission.remote || typeof feedbackData !== 'function' || typeof feedbackTaskId !== 'function') return {};
    try { const t = feedbackTaskId(submission); return t && submission.id ? { fb: { t, a: submission.id, d: { ...feedbackData(submission), fin: undefined, fp: undefined } } } : {}; } catch { return {}; }
}
// V5.12.10: imprecise and empty fields (both are inside assess().bad) so every view can show the same five groups.
function toolTallyExtra(value) {
    let imp = 0, empty = 0;
    value.rows.forEach((row, i) => fields.forEach(([k]) => { const c = row[k]; if (!c || c.score === null || c.s !== 'bad') return;
        if (!String(c.v ?? '').trim()) empty++; else if (typeof cellTone === 'function' && cellTone(i, k, c) === 'imp') imp++; }));
    return { imp, empty };
}
// Compact per-work summary for RouteMaster: who, when, how long, fair-play incidents and every graded field per leg.
// A stopped work the participant handed in without being allowed to continue carries this entry in its log.
// It says how the work ended and is not one more incident (scripts/build-test-site.mjs adds it to `isInfo`).
const toolStoppedEvent = e => /^(?:Apturēts darbs iesniegts bez turpināšanas|Stopped work submitted without continuing)/.test(e?.type || '');
function toolResultDetail(submission, value) {
    const info = typeof isInfo === 'function' ? isInfo : () => false;
    const legs = value.rows.map((row, i) => ({
        l: typeof seg === 'function' ? seg(i) : String(i + 1),
        c: fields.filter(([k]) => row[k] && row[k].score !== null).map(([k, label]) => [label, String(row[k].v ?? '').slice(0, 40), row[k].s, row[k].pts, row[k].max,
            ...(typeof cellTone === 'function' && cellTone(i, k, row[k]) === 'imp' ? ['imp'] : [])])
    }));
    return { group: String(submission.group || '').slice(0, 80), school: String(submission.school || '').slice(0, 100), ins: String(submission.ins || '').slice(0, 80),
        sent: String(submission.sent || '').slice(0, 40), dur: Number.isFinite(+submission.dur) && submission.dur !== null ? +submission.dur : null,
        viol: (submission.events || []).filter(e => !info(e)).length, ...((submission.events || []).some(toolStoppedEvent) ? { stopped: 1 } : {}), ok: value.ok, near: value.near, bad: value.bad, ...toolTallyExtra(value), legs,
        ...(routeSuite.sim(publicTask?.sim) ? { sim: routeSuite.sim(publicTask.sim) } : {}),
        ...(submission.remote ? { remote: 1 } : {}), ...(submission.remoteTrust ? {trust:submission.remoteTrust} : {}), ...(submission.receipt ? { receipt: String(submission.receipt).slice(0, 12) } : {}),
        ...(/^[A-Z2-9]{5}$/.test(submission.pid || '') ? { pid: submission.pid } : {}), ...(submission.issued ? { issued: submission.issued } : {}),
        ...toolResultPayload(submission) };
}

// V5.11.6 participant ID (`pid`, made in RouteWrite when the name is entered): RouteCheck's importer keeps only known fields,
// so the ID seen in a valid decrypted work is attached to that work when it is saved.
const routePidSeen = new Map();
let routeMasterImporter = null;
addEventListener('DOMContentLoaded', () => {
    // V5.11.6: the result for the participant says whether the work was done remotely or in person.
    if (typeof feedbackData === 'function') { const base = feedbackData; feedbackData = (s, ...rest) => ({ ...base(s, ...rest), rm: s?.remote || publicTask?.rm === 1 ? 1 : 0, ...toolFinalState(s), ...(routeSuite.sim(publicTask?.sim) ? { sim: routeSuite.sim(publicTask.sim) } : {}) }); }
    if (typeof validSubmissionShape === 'function') {
        const base = validSubmissionShape;
        validSubmissionShape = (payload, legs) => { const ok = base(payload, legs); if (ok && /^[A-Z2-9]{5}$/.test(payload?.pid || '')) routePidSeen.set(String(payload.id), payload.pid); return ok; };
    }
    if (!toolCards && typeof importSubmission === 'function') {
        routeMasterImporter = importSubmission;
        importSubmission = async (value, opts) => {
            const hit = await findPacketTask(extract(value, 'submit'));
            const record = hit && workspace.tasks[hit.id];
            const activity = record?.routeContext?.activity;
            const remote = record?.published?.rm === 1 || (activity && routeSuite.read('master')?.activities?.find(a => a.id === activity)?.remote === true);
            if (remote && !['incident','receipt_return'].includes(hit.o.kind))
                throw Error(uiLanguage === 'en' ? 'Remote work must arrive via its verified server session in RouteMaster.' : 'Attālināts darbs jāsaņem RouteMaster no apstiprinātās servera sesijas.');
            return routeMasterImporter(value, opts);
        };
    }
    if (typeof saveWorkspace === 'function') {
        const base = saveWorkspace;
        saveWorkspace = (...args) => {
            if (routePidSeen.size && Array.isArray(subs)) for (const sub of subs) { const pid = routePidSeen.get(sub.id); if (pid && sub.pid !== pid) sub.pid = pid; }
            return base(...args);
        };
    }
});

// V5.8.0: RouteMaster asks RouteCheck to refresh result details of every linked task once (?refresh=results).
if (!toolCards && new URLSearchParams(location.search).get('refresh') === 'results') addEventListener('load', async () => {
    try {
        await appReady;
        const start = workspace.activeId;
        for (const [id, record] of Object.entries(workspace.tasks)) {
            if (!routeSuite.isRegistered(record?.routeContext) || !record.subs?.length) continue;
            await activate(id);
            toolSendResults();
        }
        if (workspace.tasks[start]) await activate(start);
        routeDev.log('I', 'RouteCheck rezultātu detaļas atjaunotas RouteMaster');
    } catch (error) { routeDev.log('E', 'Rezultātu detaļu atjaunošana: ' + (error?.message || error)); }
    location.replace('../#results');
});

// An individual scan may belong to the companion tool. Never interrupt a bulk
// import or retry loop. Only the encrypted packet travels in the current tab.
function toolOfferPacket(packet, taskId, token, interactive) {
    const context = workspace.tasks[taskId]?.routeContext;
    if (toolContextInvalid || (toolContext && (!routeSuite.read('assignment:' + routeSuite.suffix(toolContext) + ':' + taskId) ||
        routeSuite.suffix(context) !== routeSuite.suffix(toolContext)))) {
        throw Error(uiLanguage === 'en' ? 'This QR belongs to another activity group.' : 'Šis QR pieder citai aktivitātes grupai.');
    }
    const request = packet.kind === 'incident' || packet.kind === 'receipt_return';
    if (request === toolCards) return false;
    const target = request ? 'RouteCards' : 'RouteCheck';
    if (interactive && toolContext && !previewMode && !standalone && !presentWin &&
        confirm(uiLanguage === 'en' ? 'Open this QR in ' + target + ' without scanning again?' :
            'Atvērt šo QR rīkā ' + target + ' bez atkārtotas skenēšanas?')) {
        routeFamily.sendPacket(target,toolContext,taskId,token);
        return true;
    }
    throw Error(uiLanguage === 'en' ? 'Open this QR in ' + target + '.' : 'Atver šo QR rīkā ' + target + '.');
}

async function toolReceivePacket() {
    const url = new URL(location.href), id = url.searchParams.get('receive');
    if (!id || !toolContext || toolContextInvalid || previewMode || standalone || presentWin) return;
    url.searchParams.delete('receive');
    history.replaceState(null,'',url.href);
    const key = 'route-suite:v1:receive';
    const item = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (!item || item.id !== id || item.taskId !== workspace.activeId || item.target !== APP.name ||
        item.group !== routeSuite.suffix(toolContext) || !(item.expires > Date.now())) {
        if (item?.expires <= Date.now()) sessionStorage.removeItem(key);
        throw Error(uiLanguage === 'en' ? 'Scan the QR again.' : 'Noskenē QR atkārtoti.');
    }
    sessionStorage.removeItem(key);
    await importSubmission('submit=' + item.token, {forwardedTask:item.taskId});
}

// Same-origin Master calls this only inside a dedicated, short-lived tool frame.
// Keep the original importer responsible for validation, grading and persistence.
// V5.12.4: verify the actual decrypted packet BEFORE it can replace an existing work.
async function remotePacketTrust(packet, grade, publication) {
    if (!grade) return {state:'unverified', reasons:['servera sesija']};
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(packet.a))));
    const ah = [...digest].map(b => b.toString(16).padStart(2, '0')).join('');
    const reasons = [
        !/^[a-f0-9]{64}$/.test(grade.ah || '') || ah !== grade.ah ? 'atbildes' : '',
        !grade.att || grade.att !== packet.id ? 'mēģinājums' : '',
        !/^[A-Z2-9]{5}$/.test(grade.pid || '') || grade.pid !== packet.pid ? 'ID' : '',
        !grade.task || grade.task !== publication || packet.task !== publication ? 'uzdevums' : ''
    ].filter(Boolean);
    return {state:reasons.length ? 'mismatch' : 'verified', reasons};
}
async function receiveFromMaster(token,taskId,publication,revision,acceptOther,remote) {
    await appReady;
    const suffix = routeSuite.suffix(toolContext) + ':' + taskId;
    const assignment = routeSuite.read('assignment:' + suffix);
    if (window.parent === window || !toolContext || toolContextInvalid || !routeSuite.isRegistered(toolContext) ||
        standalone || previewMode || presentWin || storageError || workspace.activeId !== taskId ||
        publicTask?.id !== publication || assignment?.publication !== publication || assignment.inactive ||
        assignment.reviewRevision !== revision || (!toolCards && activeRecord().routeReviewRevision !== revision) ||
        routeSuite.suffix(activeRecord().routeContext) !== routeSuite.suffix(toolContext) ||
        localStorage.getItem(WS_KEY) !== lastSaved) throw Error();
    let trust = null, packet = null;
    if (!toolCards) {
        const hit = await findPacketTask(token);
        if (!hit || hit.id !== taskId) throw Error();
        packet = hit.o;
        const ancillary = ['incident','receipt_return'].includes(packet.kind);
        if (remote?.grade && ancillary) return {kind:'quarantine', taskId, name:String(packet.name || ''), trust:{state:'mismatch',reasons:['iesnieguma veids']}};
        if (!ancillary && (remote || publicTask?.rm === 1)) {
            if (!validSubmissionShape(packet, refs.length)) throw Error();
            trust = await remotePacketTrust(packet, remote?.grade, publication);
            // Keep questionable packets out of normal results and on the server for investigation.
            // A manual QR for a remote task has no server receipt either.
            if (trust.state !== 'verified') {
                // V5.12.7: the same packet again (e.g. its short code typed in Master after the server delivery) is a
                // duplicate of the work already saved here, not a new suspicious entry. Only an identical copy of a saved
                // work qualifies — other answers, another revision or a graded server entry still go to quarantine.
                const same = trust.state === 'unverified' && !remote?.grade ? subs.find(s => s.id === String(packet.id)) : null;
                const answers = same && typeof fields !== 'undefined' ? packet.a.map(a => Object.fromEntries(fields.map(([k], i) => [k, a[i]]))) : null;
                const copy = !!answers && receiptRevision(same.returnRevision) === receiptRevision(packet.returnRevision) && JSON.stringify(same.answers) === JSON.stringify(answers);
                if (!copy) return {kind:'quarantine', taskId, name:String(packet.name || ''), trust};
                trust = {state:'duplicate', reasons:[]};
            }
        }
    }
    const seen = new Set([...incidents,...permissions].map(item => item.incidentId));
    const importer = typeof routeMasterImporter === 'function' ? routeMasterImporter : importSubmission;
    const result = await importer('submit=' + token, {quiet:true,forwardedTask:taskId,acceptOther});
    if (storageError || !['incident','permission','submission','update','dup','otherIns'].includes(result?.kind)) throw Error();
    if (trust?.state === 'duplicate' && result.kind !== 'dup') throw Error();
    if (result.kind === 'otherIns') return result;
    if (result.taskId !== taskId) throw Error();
    if (!toolCards) {
        if (result.submissionId) {
            const sub = subs.find(item => item.id === result.submissionId);
            if (!sub) throw Error();
            if (trust?.state === 'verified') {
                // Older retransmissions must not change the newer saved revision or its trust.
                if (receiptRevision(sub.returnRevision) === receiptRevision(packet.returnRevision)) {
                    sub.remote = 1;
                    sub.pid = packet.pid;
                    sub.remoteTrust = trust;
                    const receipt = /^[A-Za-z0-9_-]{8,}$/.test(remote.sha || '') ? remote.sha.slice(0, 8) : '';
                    if (receipt) sub.receipt = receipt;
                    const g = remote.grade;
                    if (!g.late && Number.isFinite(+g.pct)) sub.issued = {pct:+g.pct,lv:String(g.lv || '').slice(0,2),gr:String(g.gr ?? '').slice(0,2)};
                    saveWorkspace();
                    if (storageError) throw Error();
                }
            }
        }
        toolSendResults();
        const value = routeSuite.read('results:' + suffix);
        if (result.submissionId && (value?.reviewRevision !== revision || !value.results.some(row => row.id === result.submissionId))) throw Error();
    }
    return {...result, duplicate:result.kind === 'dup' || seen.has(result.incidentId || result.permissionId)};
}

// RouteCheck review inside the family layout: attention panel starts collapsed (the instructor opens it),
// and the result actions are repeated next to the score so phones need no long scroll.
(() => {
    if (toolCards) return;
    let userOpened = false;
    document.addEventListener('toggle', event => {
        if (event.target.matches?.('.simil details') && event.isTrusted !== false && event.target.dataset.auto !== '1') userOpened = event.target.open;
        if (event.target.dataset) delete event.target.dataset.auto;
    }, true);
    const enhance = () => {
        const detail = window.toolFocusWork && document.getElementById('subDetail');
        if (detail) { window.toolFocusWork = false; requestAnimationFrame(() => detail.scrollIntoView({block:'start'})); }
        const panel = document.querySelector('#main .simil details[open]');
        if (panel && !userOpened && !panel.dataset.seen) { panel.dataset.seen = '1'; panel.dataset.auto = '1'; panel.open = false; }
        const head = document.querySelector('#main .rs-det .rs-head');
        const show = document.querySelector('#main .rs-det .rs-result-show'), preview = document.querySelector('#main .rs-det .rs-result-preview');
        if (head && show && !head.parentElement.querySelector('.rs-top-actions')) {
            const bar = document.createElement('div');
            bar.className = 'rs-top-actions no-print';
            for (const source of [show, preview].filter(Boolean)) {
                const copy = source.cloneNode(true);
                copy.classList.remove('rs-result-show', 'rs-result-preview');
                bar.append(copy);
            }
            head.after(bar);
        }
    };
    new MutationObserver(enhance).observe(document.documentElement, {childList:true, subtree:true});
    // Choosing another work (list, previous/next) shows it from its top: name, score, actions.
    document.addEventListener('click', event => {
        if (!event.target.closest?.('[data-a="pick"]')) return;
        setTimeout(() => requestAnimationFrame(() => {
            const detail = document.getElementById('subDetail');
            if (!detail) return;
            const head = (document.getElementById('top')?.getBoundingClientRect().bottom || 0) + 8;
            const top = detail.getBoundingClientRect().top;
            if (top < head || top > innerHeight * .6) detail.scrollIntoView({block:'start'});
        }), 0);
    });
})();

// RouteCards (V5.7.5): a group session is a locked copy of its card. When answers are missing, lead to the card.
(() => {
    if (!toolCards) return;
    const en = () => uiLanguage === 'en';
    const parentOf = () => { const r = activeRecord(); return r?.cardId && workspace.tasks?.[r.cardId] ? r.cardId : ''; };
    const button = () => `<button type="button" class="primary sm" data-route-open-card="1">${en() ? 'Open the card and enter answers' : 'Atvērt kartīti un ievadīt atbildes'}</button>`;
    const enhance = () => {
        const parent = parentOf();
        if (!parent) return;
        const title = E(workspace.tasks[parent].title || '');
        const legs = [...document.querySelectorAll('#main .section-title h2')].find(h => /^(Posmi|Route legs)/.test(h.textContent));
        if (page === 'editor' && legs && !toolCorrectable() && !document.querySelector('#main .route-card-hint')) {
            const note = document.createElement('div');
            note.className = 'notice route-card-hint';
            note.innerHTML = `<span>${en() ? `Correct answers are entered in the card «${title}». This group session uses them.` : `Pareizās atbildes ievada kartītē «${title}». Šī grupas nodarbība tās izmanto.`}</span>${button()}`;
            legs.closest('section')?.before(note);
        }
        for (const notice of document.querySelectorAll('#main .notice')) {
            if (notice.querySelector('[data-route-open-card]') || !/pareizo atbildi|correct answer/i.test(notice.textContent)) continue;
            notice.insertAdjacentHTML('beforeend', button());
        }
    };
    new MutationObserver(enhance).observe(document.documentElement, {childList:true, subtree:true});
    document.addEventListener('click', async event => {
        if (!event.target.closest('[data-route-open-card]')) return;
        const parent = parentOf();
        if (!parent) return;
        await activate(parent);
        page = 'editor';
        render();
        routeFamily.scrollTo(0, 0);
    });
})();

// V5.8.0: clearer card for codes this device cannot decrypt (old title “Gaida apstrādi”): what they are, and which one action to take.
function routePendingCard() {
    const n = pendingList().length; if (!n) return '';
    const en = uiLanguage === 'en';
    const option = (title, text, control) => `<div class="pend-option"><div><b>${title}</b><p class="muted small">${text}</p></div>${control}</div>`;
    return `<details class="card pend" open><summary>${en ? 'Works this device cannot open' : 'Darbi, ko šī ierīce nevar atvērt'}: <span id="pendCount">${n}</span></summary>
        <p class="mt-s">${en ? 'These participant QR codes were scanned, but this device does not have the task key (the task was created on another device or browser). The works are safe — they are stored encrypted. Choose one:'
            : 'Šie dalībnieku QR ir noskenēti, bet šai ierīcei nav uzdevuma atslēgas (uzdevums izveidots citā ierīcē vai pārlūkā). Darbi nav pazuduši — tie glabājas šifrēti. Izvēlies vienu:'}</p>
        <div class="pend-options mt">
        ${option(en ? '1. Send to the computer with the task' : '1. Pārsūtīt uz datoru, kurā ir uzdevums', en ? 'Most common: the task was made on the computer. On the computer open “Receive work” → “Start scanning” and point this screen at the camera.' : 'Biežākais gadījums: uzdevums izveidots datorā. Datorā atver «Saņemt darbus» → «Sākt skenēšanu» un pavērs šo ekrānu pret kameru.', btn(icon('qr') + (en ? 'Show as QR' : 'Rādīt kā QR'), 'relayStart', '', 'primary'))}
        ${option(en ? '2. Load the task backup here' : '2. Ielādēt uzdevuma kopiju šeit', en ? 'If you have the task backup file (with keys), load it — the works open here.' : 'Ja tev ir uzdevuma kopijas fails (ar atslēgām), ielādē to — darbi atvērsies šeit.', fileDrop('backupFile', '.json,application/json', en ? 'Load backup' : 'Ielādēt kopiju', 'restore', ''))}
        ${option(en ? '3. Try again here' : '3. Mēģināt vēlreiz šeit', en ? 'If you just loaded the key or the task in another way.' : 'Ja atslēgu vai uzdevumu tikko ielādēji citā veidā.', btn(en ? 'Try again' : 'Mēģināt vēlreiz', 'pendRetry', ''))}
        </div>
        <details class="mt"><summary>${en ? 'Other ways and cleanup' : 'Citi veidi un notīrīšana'}</summary><div class="row mt">${btn(en ? 'Send file' : 'Sūtīt failu', 'pendShare', '')}${btn(en ? 'Copy all codes' : 'Kopēt visus kodus', 'pendCopy', '')}${confirmBtn(en ? 'Clear transferred' : 'Notīrīt pārsūtītos', 'pendClear', '', en ? 'Yes, the computer has them' : 'Jā, dators tos jau saņēma')}</div></details></details>`;
}
addEventListener('DOMContentLoaded', () => { if (typeof pendingCard === 'function') pendingCard = routePendingCard; });

// ---------- V5.9.0 (stage B) ----------
// 1) The delete dialog first says exactly what is deleted (card, group, school, dates, results in RouteMaster).
function routeDeleteFacts(r) {
    const en = uiLanguage === 'en', card = r.cardId ? workspace.tasks[r.cardId] : null, works = r.id === workspace.activeId ? subs : (r.subs || []);
    const last = works.reduce((t, s) => Math.max(t, +s.updated || 0), 0), date = t => t ? new Date(t).toLocaleString(en ? 'en-GB' : 'lv-LV') : '–';
    let delivered = 0;
    try { if (r.routeContext) delivered = routeSuite.read('results:' + routeSuite.suffix(r.routeContext) + ':' + r.id)?.results?.length || 0; } catch { }
    return [
        (en ? 'Card: ' : 'Kartīte: ') + (card?.title || r.title || '–'),
        r.retake ? (en ? 'Retake of group: ' : 'Grupas pārkārtojums: ') + (r.group || '–') : r.cardId || !r.cardTemplate ? (en ? 'Group: ' : 'Grupa: ') + (r.group || '–') + (r.school || r.published?.school ? ' · ' + (r.school || r.published.school) : '') : '',
        (en ? 'Created: ' : 'Izveidots: ') + date(r.created) + (last ? ' · ' + (en ? 'last work: ' : 'pēdējais darbs: ') + date(last) : ''),
        delivered ? (en ? `Results in RouteMaster: ${delivered} (also removed from RouteMaster)` : `Rezultāti RouteMaster: ${delivered} (tiks dzēsti arī RouteMaster)`) : ''
    ].filter(Boolean);
}
// 2) Several groups, retakes or cards can be selected and deleted with one confirmation (old RouteCheck had it).
const routeSelected = new Set();
function routeDependents(r) { return r.cardTemplate ? groupSessions(r.id) : groupRetakes(r); }
function routeMultiPlan(ids) {
    const ok = [], skipped = [], chosen = new Set(ids);
    for (const id of ids) {
        const r = workspace.tasks[id]; if (!r) continue;
        try { routeBaseDanger(id); ok.push(r); }
        catch (error) {
            const deps = routeDependents(r), allDeps = list => list.every(d => chosen.has(d.id) && !groupActive(d) && routeDependents(d).every(x => chosen.has(x.id)));
            if (/Vispirms dzēs|first delete/i.test(error.message) && !groupActive(r) && allDeps(deps)) ok.push(r);
            else skipped.push([r, error.message]);
        }
    }
    const depth = r => r.retake ? 0 : r.cardId ? 1 : 2;
    return { ok: ok.sort((a, b) => depth(a) - depth(b)), skipped };
}
let routeBaseDanger = null;
addEventListener('DOMContentLoaded', () => {
    if (!toolCards || typeof dangerFor !== 'function') return;
    routeBaseDanger = dangerFor;
    dangerFor = v => {
        if (String(v).startsWith('multi:')) {
            const en = uiLanguage === 'en', plan = routeMultiPlan(String(v).slice(6).split(',').filter(Boolean));
            if (!plan.ok.length) throw Error((en ? 'Nothing can be deleted: ' : 'Neko nevar dzēst: ') + plan.skipped.map(([r, m]) => (r.group || r.title) + ' — ' + m).join('; '));
            const works = plan.ok.reduce((n, r) => n + ((r.id === workspace.activeId ? subs : r.subs || []).length), 0);
            return { action: 'delMany', v: plan.ok.map(r => r.id).join(','), title: en ? `Delete ${plan.ok.length} selected?` : `Dzēst ${plan.ok.length} atzīmētos?`,
                items: [...plan.ok.map(r => (r.retake ? (en ? 'Retake: ' : 'Pārkārtojums: ') : r.cardTemplate ? (en ? 'Card: ' : 'Kartīte: ') : (en ? 'Group: ' : 'Grupa: ')) + (r.cardTemplate ? r.title : (r.group || r.title)) + ' · ' + ((r.id === workspace.activeId ? subs : r.subs || []).length) + (en ? ' works' : ' darbi')),
                    (en ? 'Works in total: ' : 'Darbi kopā: ') + works, en ? 'Keys of these groups — their submissions can no longer be received or decrypted' : 'Šo grupu atslēgas — to iesniegumus vairs nevarēs saņemt vai atšifrēt',
                    ...plan.skipped.map(([r, m]) => (en ? 'Not deleted: ' : 'Netiks dzēsts: ') + (r.group || r.title) + ' — ' + m)] };
        }
        const d = routeBaseDanger(v);
        const r = workspace.tasks[v];
        if (r && d.action === 'delTask') d.items = [...routeDeleteFacts(r), ...d.items];
        return d;
    };
    // The multi delete runs on the same confirmation button, after the slider and the code.
    document.addEventListener('click', async event => {
        const go = event.target.closest('#dangerDialog [data-a="dangerGo"]');
        if (!go || dangerReq?.action !== 'delMany' || !dangerReady()) return;
        event.preventDefault(); event.stopImmediatePropagation();
        const ids = dangerReq.v.split(','); closeDanger();
        let done = 0;
        try { for (const id of ids) { if (workspace.tasks[id]) { await deleteTask(id); done++; } } notice = uiLanguage === 'en' ? `Deleted: ${done}.` : `Dzēsti: ${done}.`; }
        catch (error) { notice = (uiLanguage === 'en' ? `Deleted ${done}; stopped: ` : `Dzēsti ${done}; apturēts: `) + error.message; }
        routeSelected.clear(); render();
    }, true);
    // Selection boxes on every card, group session and retake row (tasks list and QR page).
    const idOf = row => row.dataset.retakeRow || [...row.querySelectorAll(':scope > .row [data-v], :scope > div > [data-v], :scope [data-a="askDelete"]')].map(b => b.dataset.v).find(v => workspace.tasks[v]) || '';
    const decorate = () => {
        if (!['tasks', 'qr'].includes(page)) return;
        const rows = [...document.querySelectorAll('#main .taskrow, #main .session-row, #main .retake-row, #main .grp-row')];
        let any = false;
        for (const row of rows) {
            const id = idOf(row); if (!id || !workspace.tasks[id]) continue;
            any = true;
            const existing = row.querySelector(':scope > .route-pick input');
            if (existing) { if (existing.checked !== routeSelected.has(id)) existing.checked = routeSelected.has(id); continue; }
            const label = document.createElement('label'); label.className = 'route-pick';
            label.innerHTML = `<input type="checkbox" data-route-pick="${E(id)}" ${routeSelected.has(id) ? 'checked' : ''} aria-label="${uiLanguage === 'en' ? 'Select' : 'Atzīmēt'}">`;
            row.prepend(label); row.classList.add('has-pick');
        }
        let bar = document.querySelector('#main .route-pickbar');
        if (!any || !routeSelected.size) { if (bar) bar.remove(); return; }
        if (!bar) { bar = document.createElement('div'); bar.className = 'route-pickbar'; document.querySelector('#main')?.prepend(bar); }
        const en = uiLanguage === 'en';
        const html = `<b>${en ? 'Selected' : 'Atzīmēti'}: ${routeSelected.size}</b><button type="button" class="danger sm" data-route-pick-delete>${en ? 'Delete selected…' : 'Dzēst atzīmētos…'}</button><button type="button" class="ghost sm" data-route-pick-clear>${en ? 'Clear' : 'Notīrīt atlasi'}</button>`;
        if (bar.dataset.html !== html) { bar.innerHTML = html; bar.dataset.html = html; }
    };
    new MutationObserver(() => requestAnimationFrame(decorate)).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('change', event => {
        const box = event.target.closest('[data-route-pick]'); if (!box) return;
        box.checked ? routeSelected.add(box.dataset.routePick) : routeSelected.delete(box.dataset.routePick);
        decorate();
    });
    document.addEventListener('click', event => {
        if (event.target.closest('[data-route-pick-clear]')) { routeSelected.clear(); document.querySelectorAll('[data-route-pick]').forEach(b => { b.checked = false; }); decorate(); }
        else if (event.target.closest('[data-route-pick-delete]')) { try { openDanger('multi:' + [...routeSelected].join(',')); } catch (error) { notice = error.message; render(); } }
    });
});

// Menu items that lead to another Route page are links (RouteMaster sections, companion module).
addEventListener('DOMContentLoaded', () => {
    if (typeof navButton !== 'function') return;
    const base = navButton;
    navButton = item => String(item[0]).startsWith('href:')
        ? `<a class="nav-item nav-link" href="${E(item[0].slice(5))}" data-tooltip="${E(item[2])}">${/^Route(?:Cards|Check) · /.test(item[2]) ? routeFamily.brandIcon(item[2].split(' · ')[0]) : routeFamily.icon(item[1])}<span>${E(item[2])}</span></a>`
        : base(item);
    if (typeof renderNav === 'function' && document.getElementById('nav')) try { renderNav(); } catch { }
});

// V5.9.2: the single-card QR view (a card given to a Master group) had no short-code button, unlike group QR panels.
// Add RouteCheck's own shortCodeGive('task') under that QR; the baseline click handler (shortGive) does the rest.
addEventListener('DOMContentLoaded', () => {
    if (typeof shortCodeGive !== 'function') return;
    const add = () => {
        if (typeof page === 'undefined' || page !== 'qr' || typeof publicTask === 'undefined' || !publicTask) return;
        for (const qr of document.querySelectorAll('#main section.card > .qr')) {
            if (qr.closest('.grp-qr') || qr.parentElement.querySelector('.short-give, .short-code')) continue;
            qr.insertAdjacentHTML('afterend', shortCodeGive('task'));
        }
    };
    new MutationObserver(add).observe(document.documentElement, {childList: true, subtree: true});
});

// V5.9.3: task short codes are valid ~12 h for the whole group (server rule); RouteCheck's generic text said 30 min, once.
addEventListener('DOMContentLoaded', () => {
    if (typeof shortCodeGive !== 'function') return;
    const base = shortCodeGive;
    shortCodeGive = kind => {
        const html = base(kind);
        if (kind !== 'task') return html;
        return html.replace('Ievadi to otrā ierīcē. Derīgs 30 min, vienu reizi.', 'Dalībnieki to ievada RouteWrite. Derīgs ~12 h visai grupai.')
            .replace('Enter it on the other device. Valid for 30 min, once.', 'Participants enter it in RouteWrite. Valid ~12 h for the whole group.');
    };
});

// V5.9.5 remote submission: a new publication in RouteCards gets the workspace inbox id (`ib`). The inbox is created
// only by RouteCards (in the background when it opens, never by Master or RouteCheck) and synced like other instructor data;
// several devices may each create one — Master reads all of them (up to 6).
// Without server or internet nothing changes: the task is published without `ib` and works by QR, link and code.
addEventListener('DOMContentLoaded', () => {
    if (!toolCards || typeof publish !== 'function' || typeof draftTask !== 'function' || typeof routeInbox === 'undefined') return;
    const basePublish = publish, baseDraft = draftTask;
    let publishing = false;   // only real publications carry `ib` (not simulations or previews)
    // Publishing never waits for the network (the instructor may leave the page right after it, e.g. after a retake):
    // the inbox is prepared in the background when RouteCards opens and a publication uses it if it is ready.
    // Only for a RouteMaster activity group (Master receives the work); a plain or freshly wiped RouteCards creates nothing.
    // V5.9.6: remote submission is the instructor's choice per activity («Atļaut attālināto iesniegšanu»).
    const activityOf = () => toolActivity();
    const remoteAllowed = () => activityOf()?.remote === true;
    // «Sākt» can publish a session that was not open before, so any prepared session of a remote activity needs the inbox.
    const remotePlanned = () => remoteAllowed() || Object.values(workspace?.tasks || {}).some(r => r && !r.published && !r.closed && routeSuite.isRegistered(r.routeContext) && toolActivity(r)?.remote === true);
    let asking = null;   // one request at a time: two at once would create two inboxes
    const prepare = () => {
        if (previewMode || standalone || navigator.onLine === false || routeInbox.current() || !remotePlanned()) return;
        asking = asking || routeInbox.ensure().catch(() => {}).finally(() => { asking = null; });
    };
    addEventListener('storage', e => { if (e.key === 'route-suite:v1:master') prepare(); });
    prepare();
    appReady?.then?.(prepare);
    addEventListener('online', prepare);
    // The link is packed asynchronously. When another save lands meanwhile, the task is stored without its link, and the save after
    // it finds the cards unchanged and stops; RouteMaster then shows the task as not published. So the link is always stored once more.
    const storeLink = () => { lastSaved = ''; saveWorkspace(); };
    publish = async (...args) => {
        // Added columns need server V11 for remote work. An older server would refuse the task after the participants got the link.
        if (!publicTask && remoteAllowed() && cleanColumns(cfg.columns)?.some(c => !isStandardColumn(c.id))) {
            const version = await routeShortcode.version();
            if (version && version < 11) throw Error(uiLanguage === 'en' ? 'Remote work with added columns needs the Apps Script server V11 (now V' + version + '). Update the server, remove the added columns, or use the card in person.' : 'Attālinātam darbam ar papildu kolonnām vajag Apps Script serveri V11 (tagad ir V' + version + '). Atjaunini serveri, noņem papildu kolonnas vai izmanto kartīti klātienē.');
        }
        publishing = true;
        try {
            const out = await basePublish(...args);
            storeLink();
            if (toolOwnToCard(activeRecord())) { saveWorkspace(); if (!args[0]) render(); }
            return out;
        } finally { publishing = false; setTimeout(routeGradeKeyUpload, 0); }
    };
    // Every remote participant has their own time; a common start for the group is only for work in person.
    const baseStart = startSession;
    startSession = async () => {
        if (publicTask?.rm === 1 || !publicTask && remoteAllowed()) { await publish(true); throw Error(uiLanguage === 'en' ? 'This group works remotely: each participant’s time starts when they begin. Send them the message below.' : 'Šī grupa strādā attālināti: katram dalībniekam laiks sākas, kad viņš sāk darbu. Nosūti dalībniekiem zemāk redzamo ziņu.'); }
        const out = await baseStart(); storeLink();
        return out;
    };
    // V5.11.6 (server V5): the card's grading data go to the server for this group's inbox, so the server can give a remote
    // participant the summary right after submitting (codes and numbers only, never the answers). Sent again when the criteria change.
    // V5.12.0 (server V7): with the grading data go the rules of this remote group — seats (shared link) or one-time codes,
    // the work time, the link deadline and when the detailed summary opens. The codes stay in this record; the server gets hashes.
    const hex256 = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
    const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', registrations = new Map();
    function routeAccessCodes() {
        const r = activeRecord(), t = publicTask;
        if (t?.am !== 'codes' || !r || !t.id) return null;
        const n = t.as;
        if (!Number.isInteger(n) || n < 1 || n > 300) return null;
        if (r.accessCodes?.pub !== t.id || !Array.isArray(r.accessCodes.list)) r.accessCodes = { pub: t.id, list: [] };
        let added = false;
        while (r.accessCodes.list.length < n) {
            const c = Array.from(crypto.getRandomValues(new Uint8Array(8)), x => CODE_ABC[x % CODE_ABC.length]).join('');
            if (!r.accessCodes.list.includes(c)) { r.accessCodes.list.push(c); added = true; }
        }
        if (added) saveWorkspace();
        return r.accessCodes.list.length === n ? r.accessCodes.list.slice() : null;
    }
    window.routeAccessCodes = routeAccessCodes;
    window.routeGradeRegistration = id => registrations.get(id)?.status || '';
    window.routeGradeServerVersion = id => registrations.get(id)?.version || 0;
    async function routeGradeKeyUpload() {
        const t = publicTask;
        if (previewMode || standalone || !t?.id || t.rm !== 1 || !['shared', 'codes'].includes(t.am)) return;
        const id = t.id, before = registrations.get(id);
        if (before?.status === 'pending') return;
        const changed = () => window.dispatchEvent(new Event('route-grade-key'));
        const fail = err => { registrations.set(id, { status: 'error' }); routeDev.log('W', 'Attālinātā uzdevuma piekļuves reģistrācija: ' + err); changed(); };
        try {
            if (!/^[a-f0-9]{20}$/.test(t.ib || '') || navigator.onLine === false || !routeInbox.ready()) return fail('no-inbox');
            const box = routeInbox.live().find(b => b.id === t.ib); if (!box) return fail('no-inbox');
            const pick = ['coordDigits', 'x', 'y', 'angle', 'scale', 'mm', 'dmode', 'meters', 'gradeOff', 'grades', 'gradeMode', 'levels', 'points', 'nearCredit', 'columns'];
            const codes = t.am === 'codes' ? routeAccessCodes() : [];
            if (!codes || !Number.isInteger(t.as) || t.as < 1 || t.as > 300 || (t.am === 'codes' && codes.length !== t.as)) return fail('bad-access');
            // Capture the complete publication before any await. The active group can change while hashing or uploading.
            const meta = { access: t.am, seats: t.as, limit: Math.max(0, +t.limit || 0), dl: +t.dl || 0,
                feedback: ['now', 'approve', 'all'].includes(t.af) ? t.af : 'end' };
            const spec = { fields: fields.map(([k]) => k), refs: JSON.parse(JSON.stringify(refs)), cfg: Object.fromEntries(pick.filter(k => cfg[k] !== undefined).map(k => [k, cfg[k]])), given: { ...given }, ...(t.pts ? { pp: t.pts } : {}), meta };
            const snapshot = JSON.stringify([spec, codes]);
            const captured = JSON.parse(snapshot)[0];
            if (before?.status === 'ready' && before.snapshot === snapshot) return;
            registrations.set(id, { status: 'pending' }); changed();
            captured.meta.codes = await Promise.all(codes.map(c => hex256('code|' + c)));
            const out = await routeShortcode.call({ action: 'grade.key', inbox: box.id, key: box.key, task: id, spec: captured });
            if (out?.ok && out.version >= 9 && out.access === meta.access && out.codeCount === codes.length && out.seats === meta.seats) {
                registrations.set(id, { status: 'ready', snapshot, version: out.version });
                // Keep the historical marker for diagnostics/tests, never trust it as a server acknowledgement.
                try { localStorage.setItem('route-suite:v1:grade-key:' + id, 'v9:' + meta.access + ':' + meta.seats); } catch { }
                changed();
            } else fail(out?.error || 'v9-required');
        } catch { fail('network'); }
    }
    window.routeGradeKeyUpload = routeGradeKeyUpload;
    appReady?.then?.(() => setTimeout(routeGradeKeyUpload, 500));
    addEventListener('online', () => routeGradeKeyUpload());
    if (typeof saveWorkspace === 'function') { const baseSave = saveWorkspace; let t = 0; saveWorkspace = (...a) => { const r = baseSave(...a); clearTimeout(t); t = setTimeout(routeGradeKeyUpload, 1500); return r; }; }
    draftTask = (...args) => {
        const task = baseDraft(...args), remote = publishing && remoteAllowed(), box = remote ? routeInbox.current() : null;
        // V5.10.0 remote mode: `rm` marks the task as done remotely (no QR / short code for the participant);
        // `ch` says where the participant sends the message to the instructor. Without the server inbox the work goes by link in that message.
        if (!remote) return task;
        const ch = routeRemote.channel(activityOf()), dl = routeRemote.untilOf(activityOf());
        // V5.11.0 `dl` — the deadline the instructor chose (end of that day); RouteWrite warns after it.
        // V5.11.7: the activity may switch off fair-play incidents and correction requests for remote work.
        const act = activityOf(), off = act?.noIncidents === true ? { strict: false, alarm: 0, leaves: 0 } : {};
        // `fa`: does the instructor approve the final grade (the participant is told what the automatic summary is).
        return { ...task, ...off, rm: 1, fa: act?.finalApproval === false ? 0 : 1, am: act?.access === 'codes' ? 'codes' : 'shared', as: Math.max(1, Math.min(300, Math.trunc(+act?.seats || 30))), af: ['now', 'approve', 'all'].includes(act?.feedback) ? act.feedback : 'end', ...(act?.noReturn === true ? { nr: 1 } : {}), ...(ch ? { ch } : {}), ...(dl ? { dl } : {}), ...(box ? { ib: box.id } : {}) };
    };
});

// V5.9.5: works received for a group session = the larger of this tool's own copy and the results saved in
// RouteMaster for that activity group and assignment (submissions are saved by RouteCheck / Master, not RouteCards).
function routeWorkCount(r) {
    const own = r?.subs?.length || 0;
    if (!r?.routeContext || typeof routeSuite === 'undefined') return own;
    return Math.max(own, typeof routeData !== 'undefined' ? routeData.workCount(r.routeContext, r.id) : 0);
}

// V5.12.15 the real state behind the results availability statuses of a group session.
const availMsg = new Map();
// V5.13.0 «when everybody submitted» (Apps Script V10): the server's own count and release time, asked at most every
// 30 s while the group block is open. The release itself never depends on this page.
const gradeStatusCache = new Map();
function toolGradeStatus(t, repaint) {
    const id = t?.id; if (!id) return null;
    const hit = gradeStatusCache.get(id) || {};
    const fresh = Date.now() - (hit.at || 0) < 30000;
    if (!fresh && !hit.busy && (window.routeGradeServerVersion?.(id) || 0) >= 10 && navigator.onLine !== false && typeof routeInbox !== 'undefined') {
        const box = routeInbox.live?.().find(b => b.id === t.ib);
        if (box) {
            hit.busy = true; gradeStatusCache.set(id, hit);
            routeShortcode.call({ action: 'grade.status', inbox: box.id, key: box.key, task: id }).then(out => {
                const was = hit.value;
                if (out?.ok) {
                    hit.value = out;
                    if (out.released && was && !was.released) {
                        const at = new Date(out.releasedAt || Date.now()).toLocaleString(uiLanguage === 'en' ? 'en-GB' : 'lv-LV');
                        const lv = 'Detalizētais kopsavilkums izsniegts automātiski (' + (out.reason === 'all-submitted' ? 'visi ' + out.seats + ' dalībnieki iesnieguši' : out.reason === 'deadline' ? 'saites termiņš' : out.reason) + ') · ' + at;
                        try { routeNotices.add({ kind: 'summary', id: 'auto-release:' + id, title: uiLanguage === 'en' ? 'Detailed summary given out' : 'Detalizētais kopsavilkums izsniegts', detail: (t.title || '') + ' · ' + (t.group || '') + ' · ' + lv, href: location.href }); } catch { }
                        routeDev.log('I', 'V10 automātiskā izsniegšana: ' + id + ' · ' + out.reason + ' · ' + out.submitted + '/' + out.seats + ' · ' + at);
                    }
                }
            }).catch(() => { }).finally(() => { hit.busy = false; hit.at = Date.now(); repaint?.(); });
        }
    }
    return hit.value || null;
}
function toolAvailState(taskId, deadline = 0, released = false) {
    const record = workspace?.tasks?.[taskId] || (typeof activeRecord === 'function' ? activeRecord() : null);
    const ctx = record?.routeContext;
    let ended = false, works = 0, finalPending = 0;
    try { ended = typeof groupPhase === 'function' && groupPhase(record) === 'ended' || (+deadline > 0 && Date.now() > +deadline); } catch { }
    try { works = routeWorkCount(record); } catch { }
    try {
        if (ctx && routeSuite.isRegistered(ctx)) {
            const master = routeSuite.read('master') || {}, activity = master.activities?.find(a => a.id === ctx.activity);
            if (activity && activity.finalApproval !== false) {
                const suffix = routeSuite.suffix(ctx) + ':' + taskId;
                finalPending = routeData.delivery(ctx.activity, ctx.group, taskId).results.filter(r => !master.final?.[suffix + ':' + r.id + ':' + r.revision]).length;
            }
        }
    } catch { }
    return { works, ended: !!ended, released: !!released, finalPending };
}

// V5.10.0 remote mode in RouteCards: the group's task page shows the message for participants (link + conditions +
// where to reply) instead of the QR, short code and presentation. In-person groups are unchanged.
addEventListener('DOMContentLoaded', () => {
    if (!toolCards || typeof routeRemote === 'undefined') return;
    const en = () => uiLanguage === 'en';
    const tr = (lv, english) => en() ? english : lv;
    const short = new Map();
    const paint = () => {
        const main = document.querySelector('#main');
        const on = !!main && typeof page !== 'undefined' && page === 'qr' && !presentMode && !!publicTask?.rm && !!assignmentLink;
        document.body.classList.toggle('route-remote', on);
        let box = document.querySelector('#remote-give');
        if (!on) { box?.remove(); return; }
        const activity = toolActivity();
        const until = publicTask.dl || routeRemote.untilOf(activity) || 0;
        // V5.11.0 short link …/routewrite/#c=CODE (server V3), valid until the chosen date; without V3 the long link is used.
        const key = assignmentLink + '|' + until;
        if (!short.has(key) && routeShortcode.url && navigator.onLine !== false) {
            short.set(key, { pending: true });
            routeShortcode.remoteLink(assignmentLink, until || 0).then(r => { short.set(key, { url: (window.routeShare || String)(new URL('../routewrite/?c=' + r.code, location.href).href), expires: r.expires }); paint(); })
                .catch(error => { short.set(key, { error: String(error.message || error) }); paint(); });
        }
        const link = short.get(key)?.url || assignmentLink;
        // V5.12.0: individual one-time links — the message gets a placeholder; each participant gets the message with own link.
        const codes = publicTask.am === 'codes' && typeof window.routeAccessCodes === 'function' ? window.routeAccessCodes() : null;
        const policy = ['codes', 'shared'].includes(publicTask.am);
        const registration = policy ? window.routeGradeRegistration?.(publicTask.id) || '' : 'legacy';
        if (policy && !registration) window.routeGradeKeyUpload?.();
        const ready = registration === 'ready' && (publicTask.am === 'shared' || codes?.length === publicTask.as);
        const personal = code => { try { const u = new URL(link); u.searchParams.set('k', code); return u.href; } catch { return link; } };
        const message = l => routeRemote.instructorMessage({ title: publicTask.title || title, group: publicTask.group || group, link: l,
            limit: publicTask.limit, terms: activity?.terms, ch: publicTask.ch, ins: routeSuite.read('master-profile'), until });
        const text = message(codes ? tr('[personīgā saite]', '[personal link]') : link);
        const state = short.get(key) || {};
        const feedback = ['now', 'approve', 'all'].includes(publicTask.af) ? publicTask.af : 'end';
        const releasedKey = 'route-suite:v1:released:' + publicTask.id, isReleased = feedback === 'now' || !!localStorage.getItem(releasedKey);
        // V5.12.15 results availability block (conditions, real status, the one V9 action) at the top of the group block.
        const availRules = routeAvailability.rules({ remote: true, access: publicTask.am, feedback });
        const availState = { ...toolAvailState(publicTask.id, until, !!localStorage.getItem(releasedKey)),
            server: feedback === 'all' ? toolGradeStatus(publicTask, paint) : null, serverVersion: window.routeGradeServerVersion?.(publicTask.id) || 0 };
        const availResult = availMsg.get(publicTask.id) || '';
        // V5.13.1 the participant actually has the short summary (individual link: at submission; shared link: after the
        // group ended or the server released it) — RouteMaster shows «Dalībniekam izsniegts» only then.
        const openKey = 'route-suite:v1:summary-open:' + publicTask.id;
        if ((availRules.mode === 'codes' || availState.ended || availState.server?.released) && !localStorage.getItem(openKey)) { try { localStorage.setItem(openKey, String(Date.now())); } catch { } }
        const linkNote = state.url ? tr('Īsā saite derīga līdz', 'Short link valid until') + ' ' + routeRemote.day(state.expires) + '.'
            : state.pending ? tr('Veido īso saiti…', 'Creating the short link…')
            : state.error ? (/bad-kind/.test(state.error) && routeDev.on() ? tr('Īsā saite būs pieejama, kad serveris būs atjaunots uz V3 — pagaidām ziņā ir pilnā saite.', 'The short link will be available after the server update to V3 — the full link is used for now.')
                : tr('Īso saiti neizdevās izveidot — ziņā ir pilnā saite.', 'The short link could not be made — the full link is used.')) : '';
        const sig = JSON.stringify(availState) + availResult + '|' + text + '|' + linkNote + '|' + (codes ? codes.length + link : '') + '|' + isReleased + '|' + !!state.pending + '|' + registration + '|' + ready;
        if (box && box.dataset.sig === sig) return;
        const holder = main.querySelector('.grp-qr') || main.querySelector('section.card > .qr')?.parentElement;
        if (!holder) { box?.remove(); return; }
        const anchor = holder.firstElementChild;
        if (box && box.parentElement !== holder) { box.remove(); box = null; }
        if (!box) {
            box = document.createElement('section');
            box.id = 'remote-give'; box.className = 'remote-give';
            box.addEventListener('click', e => {
                if (e.target.closest('[data-grade-retry]')) { window.routeGradeKeyUpload?.(); return; }
                if (e.target.closest('[data-remote-copy]')) routeRemote.copy(box.querySelector('textarea').value, e.target.closest('button'));
                if (e.target.closest('[data-remote-link]')) routeRemote.copy(box.dataset.link || assignmentLink, e.target.closest('button'));
                const one = e.target.closest('[data-code-copy]');
                if (one) routeRemote.copy(box._message(box._personal(one.dataset.codeCopy)), one);
                if (e.target.closest('[data-codes-all]')) routeRemote.copy((box._codes || []).map((c, i) => (i + 1) + '. ' + box._personal(c)).join('\n'), e.target.closest('button'));
                const rel = e.target.closest('[data-avail-action="release"]');
                if (rel) {
                    const r = routeAvailability.rules({ remote: true, access: publicTask.am, feedback: ['now', 'approve', 'all'].includes(publicTask.af) ? publicTask.af : 'end' });
                    routeConfirm({ title: rel.textContent, text: routeAvailability.confirmText(r), ok: rel.textContent, cancel: tr('Atcelt', 'Cancel') }).then(yes => {
                        if (!yes) return;
                        rel.disabled = true;
                        const y = scrollY, id = publicTask.id;
                        routeInbox.session('grade.release', publicTask.ib, id).then(out => {
                            if (out?.ok) { localStorage.setItem('route-suite:v1:released:' + id, String(Date.now()));
                                availMsg.set(id, r.mode === 'shared' ? tr('Atļauja dota: detalizētais kopsavilkums būs pieejams pēc grupas beigām.', 'Allowed: the detailed summary becomes available after the group ends.') : tr('Detalizētais kopsavilkums izsniegts dalībniekiem.', 'The detailed summary is given out to participants.')); }
                            else availMsg.set(id, '!' + tr('Neizdevās: serveris nav pieejams. Mēģiniet vēlreiz.', 'Failed: the server is unavailable. Try again.'));
                        }).catch(() => availMsg.set(id, '!' + tr('Neizdevās: nav savienojuma. Mēģiniet vēlreiz.', 'Failed: no connection. Try again.')))
                          .finally(() => { box.dataset.sig = ''; paint(); scrollTo({ top: y }); });
                    });
                }
            });
            anchor ? anchor.before(box) : holder.prepend(box);
        }
        box.dataset.text = text;
        box.dataset.note = linkNote;
        box.dataset.link = link;
        box.dataset.sig = sig;
        box._codes = codes; box._personal = personal; box._message = message;
        if (!ready) {
            // No copy buttons, personal codes or full/shared link until this exact publication is acknowledged by V9.
            box._codes = null; box.dataset.link = ''; box.dataset.text = '';
            const legacy = registration === 'legacy', error = registration === 'error';
            box.innerHTML = `<h2>${tr('Attālināta izpilde · ziņa dalībniekiem', 'Remote work · message for participants')}</h2>
                <p class="notice ${legacy || error ? 'bad' : 'muted'}" role="status">${legacy ? tr('Šis ir vecas versijas uzdevums. Sāciet jaunu uzdevumu, lai reģistrētu piekļuvi V9 serverī.', 'This is an older publication. Start a new assignment to register access with V9.') : error ? tr('Serveris nav apstiprinājis piekļuvi. Saites vēl nevar izsniegt. Pārbaudiet Apps Script V9 un savienojumu; ja vajag, sāciet jaunu uzdevumu.', 'The server has not confirmed access. Links are unavailable. Check Apps Script V9 and the connection; start a new assignment if needed.') : tr('Notiek saišu reģistrēšana serverī… Lūdzu, uzgaidiet.', 'Registering participant access on the server… Please wait.')}</p>
                ${error ? '<button type="button" class="sm" data-grade-retry>' + tr('Mēģināt vēlreiz', 'Retry') + '</button>' : ''}`;
            return;
        }
        if (state.pending) {
            // The message is shown only when its short link is ready (no long link first, then a jump).
            box.innerHTML = `<h2>${tr('Attālināta izpilde · ziņa dalībniekiem', 'Remote work · message for participants')}</h2>
                <div class="remote-loading" role="status"><div class="remote-bar"><i></i></div><p class="muted">${tr('Sagatavo ziņu ar īso saiti…', 'Preparing the message with the short link…')}</p></div>`;
            return;
        }
        const codeBlock = !codes ? '' : `<details class="remote-codes" open><summary>${tr('Individuālās vienreizējās saites', 'Individual one-time links')} (${codes.length})</summary>
            <p class="muted small">${tr('Katram dalībniekam nosūtiet ziņu ar viņa saiti («Kopēt ziņu»). Katru saiti var izmantot vienreiz; kopīgā saite bez koda darbu nesāk.', 'Send each participant the message with their own link (“Copy message”). Each link works once; the shared link without a code does not start the work.')}</p>
            <ol>${codes.map(c => `<li><code>${E(personal(c))}</code><button type="button" class="sm" data-code-copy="${E(c)}">${tr('Kopēt ziņu', 'Copy message')}</button></li>`).join('')}</ol>
            <button type="button" class="sm" data-codes-all>${tr('Kopēt visas saites', 'Copy all links')}</button></details>`;
        const releaseBlock = `<section class="route-avail" data-avail="${availRules.mode}">${routeAvailability.block(availRules, availState, availResult)}</section>`;

        const confirmation = codes ? tr(`${codes.length} no ${publicTask.as} individuālajām saitēm apstiprinātas.`, `${codes.length} of ${publicTask.as} individual links confirmed.`)
            : tr(`Kopīgā saite apstiprināta (${publicTask.as} vietas).`, `Shared link confirmed (${publicTask.as} seats).`);
        box.innerHTML = `<h2>${tr('Attālināta izpilde · ziņa dalībniekiem', 'Remote work · message for participants')}</h2>
            <p class="notice ok" role="status" data-access-confirmed><b>✓ ${E(confirmation)}</b> ${tr('Uzdevums gatavs nosūtīšanai dalībniekiem.', 'The assignment is ready to send to participants.')}</p>
            ${releaseBlock}
            <p class="muted">${tr('Nosūtiet šo ziņu dalībniekiem (e-pastā, e-klasē, Mykoob vai tālrunī).', 'Send this message to participants (email, e-klase, Mykoob or phone).')}</p>
            <textarea readonly rows="12" aria-label="${tr('Ziņa dalībniekiem', 'Message for participants')}">${E(text)}</textarea>
            ${codes ? '' : `<div class="row mt"><button type="button" class="primary" data-remote-copy>${tr('Kopēt ziņu', 'Copy message')}</button><button type="button" data-remote-link>${tr('Kopēt tikai saiti', 'Copy link only')}</button></div>`}
            ${codeBlock}
            <p class="muted small mt" data-link-note>${E(linkNote)}</p>
            <p class="muted small">${publicTask.ib ? tr('Iesniegtie darbi nonāks RouteMaster automātiski.', 'Submitted work reaches RouteMaster automatically.')
                : tr('Serveris publicēšanas brīdī nebija pieejams: dalībnieki darba saiti atsūtīs ziņā; atver to RouteMaster → Iesniegumi.', 'The server was not available when publishing: participants will send the work link in their message; open it in RouteMaster → Submissions.')}</p>`;
    };
    addEventListener('route-grade-key', () => requestAnimationFrame(paint));
    new MutationObserver(() => requestAnimationFrame(paint)).observe(document.body, { childList: true, subtree: true });
    setInterval(() => { if (document.querySelector('#remote-give [data-avail="shared"], #remote-give [data-avail="codes"]')) requestAnimationFrame(paint); }, 30000);
});

// ---------- V5.11.2 ----------
// RouteCards group rows: (1) works received = RouteMaster results too (they are saved by RouteCheck / Master, so
// the row said «0 darbi»); (2) a remote group (activity «Attālināti» or a remote publication) shows the message,
// not a QR: «Rādīt ziņu» / «Paslēpt ziņu», no presentation, and an «Attālināti» chip.
const routeGroupRemote = r => {
    const on = r?.id === workspace.activeId, task = on ? publicTask : r?.published;
    if (task) return task.rm === 1;
    return !!r?.routeContext && toolActivity(r)?.remote === true;
};
addEventListener('DOMContentLoaded', () => {
    if (!toolCards || typeof groupRow !== 'function') return;
    const baseRow = groupRow;
    groupRow = r => {
        let html = baseRow(r);
        const own = r.id === workspace.activeId ? subs.length : r.subs?.length || 0, n = routeWorkCount({ ...r, subs: { length: own } });
        if (n > own) {
            html = html.replace(new RegExp(`(?<=>|· )${own} (darbi|works)(?=<| ·|$)`), `${n} $1`)
                .replace(new RegExp(`((?:Rezultāti|Results) \\()${own}(\\))`, 'g'), `$1${n}$2`);
        }
        if (routeGroupRemote(r)) {
            const en = uiLanguage === 'en', p = r.id === workspace.activeId ? publicTask : r.published;
            const rc = r.id === workspace.activeId ? cfg : (r.cfg || {});
            const prep = Math.max(0, +(rc.prep ?? 3) || 0), configured = Math.max(0, +rc.limit || 0);
            const limit = p ? Math.max(0, +p.limit || 0) : configured;
            const oldTiming = configured ? uiText`Sagatavošanās ${prep} min · darbs ${configured} min` : uiText('Bez laika limita');
            const personalTiming = limit ? (en ? `Each participant: ${limit} min from start` : `Katram: ${limit} min no darba sākuma`)
                : (en ? 'Individual work: no time limit' : 'Katram: darbs bez laika limita');
            const deadline = +p?.dl || 0;
            const deadlineLabel = deadline > 0 ? routeRemote.day(deadline) : '';
            const groupLabel = deadlineLabel ? (en ? 'Open until ' : 'Atvērta līdz ') + deadlineLabel
                : (en ? 'Open · end manually' : 'Atvērta · līdz nodarbības beigām');
            html = html.replace(E(oldTiming), E(personalTiming))
                .replace(/(<span class="grp-badge open">)[^<]*(<\/span>)/, (_, a, b) => a + E(groupLabel) + b);
            html = html.replace(/(<button class="[^"]*" data-a="grpQr" data-v="[^"]*">)[\s\S]*?<\/button>/, `$1${icon('qr').replace(/^/, '')}${en ? 'Show message' : 'Rādīt ziņu'}</button>`)
                .replace(/(<button class="[^"]*" data-a="grpQrClose" data-v="[^"]*">)[\s\S]*?<\/button>/, `$1${en ? 'Hide message' : 'Paslēpt ziņu'}</button>`)
                .replace(/<button class="[^"]*" data-a="grpPresent" data-v="[^"]*">[\s\S]*?<\/button>/, '')
                .replace(/(<div class="grp-name"><h3>[\s\S]*?<\/h3>)/, `$1<span class="chip remote-chip">${en ? 'Remote' : 'Attālināti'}</span>`);
        }
        return html;
    };
});

// RouteCards «Izglītojamā skats» for a remote group: the simulation shows the remote participant (no QR to show,
// work goes to the instructor automatically) and says which mode is simulated. Phone simulation link carries it too.
addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(location.search);
    if (previewMode && params.get('rm') === '1') {
        document.body.classList.add('route-remote', 'route-remote-sim');
        if (typeof setSimulationTask === 'function') { const base = setSimulationTask; setSimulationTask = t => base({ ...t, rm: 1 }); }
        // V5.11.3: the simulated participant screen uses the remote wording (no submission QR to show).
        if (typeof uiText === 'function' && typeof ROUTE_REMOTE_TEXT !== 'undefined') {
            const baseText = uiText;
            try { uiText = (value, ...parts) => { let out = baseText(value, ...parts); if (typeof out === 'string' && uiLanguage !== 'en') for (const [a, b] of ROUTE_REMOTE_TEXT) out = out.split(a).join(b); return out; }; } catch { }
        }
        appReady?.then?.(() => { if (publicTask && publicTask.rm !== 1) { publicTask = { ...publicTask, rm: 1 }; render(); } });
        return;
    }
    if (!toolCards || typeof devicePage !== 'function') return;
    const remote = () => routeGroupRemote(activeRecord()) || toolActivity()?.remote === true;
    const baseDevice = devicePage;
    devicePage = () => {
        const html = baseDevice(), en = uiLanguage === 'en', rm = remote();
        const note = rm ? (en ? 'Simulating a <b>remote</b> group: participants open the link from the message; no QR is shown, the work goes to the instructor automatically.'
            : 'Simulē <b>attālinātu</b> grupu: dalībnieks atver saiti no ziņas, QR netiek rādīts, darbs aiziet vadītājam automātiski.')
            : (en ? 'Simulating an <b>in-person</b> group: participants scan the QR and show the submission QR.' : 'Simulē <b>klātienes</b> grupu: dalībnieks noskenē QR un parāda iesnieguma QR.');
        return (rm ? html.replace(/\?preview=1&/, '?preview=1&rm=1&') : html).replace(/(<div class="sim )/, () => `<p class="sim-mode muted">${note}</p>${toolSimulationMapNote()}<div class="sim `);
    };
    if (typeof phoneSimulationLink === 'function') {
        const baseLink = phoneSimulationLink;
        phoneSimulationLink = async () => { const url = new URL(await baseLink()); if (remote()) url.searchParams.set('rm', '1'); return url.href; };
    }
});

// V5.11.2 RouteCheck: the result for a remote participant. A long-lived result link (opens only on the participant's
// own device, like the result QR) is shortened to …/routewrite/#c=CODE and put into a message with the receipt.
addEventListener('DOMContentLoaded', () => {
    if (toolCards || typeof encodeFeedback !== 'function' || typeof routeShortcode === 'undefined') return;
    const en = () => uiLanguage === 'en', tr = (lv, english) => en() ? english : lv;
    const made = new Map();   // submission id + revision → {url, expires} | {pending} | {error}
    const activity = () => toolActivity();
    const remoteSub = s => !!s && (s.remote === 1 || s.remote === true || activity()?.remote === true);
    async function make(s, key) {
        made.set(key, { pending: true }); paint();
        try {
            const days = 30, exp = Date.now() + days * 864e5;
            const long = await encodeFeedback(feedbackTaskId(s), s.id, { ...feedbackData(s), exp });
            let url = long, expires = exp;
            if (routeShortcode.url && navigator.onLine !== false) {
                try { const r = await routeShortcode.remoteLink(long, exp); url = (window.routeShare || String)(new URL('../routewrite/?c=' + r.code, location.href).href); expires = r.expires; } catch { }
            }
            made.set(key, { url, expires, long: url === long });
        } catch (e) { made.set(key, { error: String(e?.message || e) }); }
        paint();
    }
    const message = (s, st) => {
        const ins = routeSuite.read('master-profile') || '', title = publicTask?.title || '';
        return en()
            ? `Hello${s.name ? ', ' + s.name : ''}!\n\nYour work${title ? ' «' + title + '»' : ''} has been reviewed. Open your result here:\n${st.url}\n\nOpen the link on the same device and browser you used for the work.${s.receipt ? ' Receipt: ' + s.receipt + '.' : ''}\nThe link is valid until ${routeRemote.day(st.expires)}.${ins ? '\n\n' + ins : ''}`
            : `Sveiki${s.name ? ', ' + s.name : ''}!\n\nJūsu darbs${title ? ' «' + title + '»' : ''} ir novērtēts. Rezultātu varat apskatīt šeit:\n${st.url}\n\nAtveriet saiti tajā pašā ierīcē un pārlūkā, kurā pildījāt darbu.${s.receipt ? ' Kvīts: ' + s.receipt + '.' : ''}\nSaite derīga līdz ${routeRemote.day(st.expires)}.${ins ? '\n\n' + ins : ''}`;
    };
    function paint() {
        const holder = typeof page !== 'undefined' && page === 'review' ? document.querySelector('#subDetail .rs-detail-actions') : null;
        let box = document.querySelector('#remote-result');
        const s = holder ? subs[active] : null;
        if (!s || !remoteSub(s) || !feedbackTaskId(s)) { box?.remove(); return; }
        const key = s.id + ':' + (s.returnRevision || 0), st = made.get(key) || {};
        const html = `<h3>${tr('Rezultāts dalībniekam attālināti', 'Result for a remote participant')}</h3>` + (st.url
            ? `<textarea readonly rows="9" aria-label="${tr('Ziņa dalībniekam', 'Message for the participant')}">${E(message(s, st))}</textarea>
               <div class="row mt-s"><button type="button" class="primary" data-rr-copy>${tr('Kopēt ziņu', 'Copy message')}</button><button type="button" data-rr-link>${tr('Kopēt saiti', 'Copy link')}</button></div>
               <p class="muted small">${tr('Nosūtiet to dalībniekam tajā pašā kanālā, kur uzdevumu.', 'Send it to the participant in the same channel as the task.')}${st.long ? ' ' + tr('Īsā saite nebija pieejama — ziņā ir pilnā saite.', 'The short link was not available — the full link is used.') : ''}</p>`
            : st.pending ? `<p class="muted">${tr('Sagatavo saiti…', 'Preparing the link…')}</p>`
            : `<p class="muted">${tr('Sagatavojiet saiti ar rezultātu un nosūtiet to dalībniekam ziņā. Saiti var atvērt tikai dalībnieka ierīcē, kurā darbs pildīts.', 'Prepare a link with the result and send it to the participant. It opens only on the device where the work was done.')}</p>
               <div class="row mt-s"><button type="button" class="primary" data-rr-make>${tr('Sagatavot ziņu ar rezultātu', 'Prepare the result message')}</button></div>${st.error ? `<p class="bad small">${E(st.error)}</p>` : ''}`);
        if (box && box.dataset.key === key && box.dataset.html === html) return;
        if (!box) {
            box = document.createElement('section'); box.id = 'remote-result'; box.className = 'remote-give remote-result mt no-print';
            box.addEventListener('click', e => {
                const cur = subs[active], k = cur ? cur.id + ':' + (cur.returnRevision || 0) : '', now = made.get(k);
                if (e.target.closest('[data-rr-make]') && cur) make(cur, k);
                if (e.target.closest('[data-rr-copy]')) routeRemote.copy(box.querySelector('textarea').value, e.target.closest('button'));
                if (e.target.closest('[data-rr-link]') && now?.url) routeRemote.copy(now.url, e.target.closest('button'));
            });
        }
        if (box.previousElementSibling !== holder) holder.after(box);
        box.dataset.key = key; box.dataset.html = html; box.innerHTML = html;
    }
    new MutationObserver(() => requestAnimationFrame(paint)).observe(document.body, { childList: true, subtree: true });
});

// V5.11.2 RouteCards: a card has no work time — time is set for each group when the group is added (as in the old
// RouteCheck). The card's «Vērtēšana un laiks» page shows no «Laiks» block; new groups start without a limit.
// (The page functions are referenced by the router, so the page is adjusted after it is drawn.)
addEventListener('DOMContentLoaded', () => {
    if (!toolCards) return;
    const isCard = () => !!activeRecord()?.cardTemplate && !activeRecord()?.cardId;
    const fix = () => {
        if (typeof page === 'undefined') return;
        const en = uiLanguage === 'en';
        if (page === 'settings' && isCard()) {
            const sec = [...document.querySelectorAll('#main section.card')].find(el => /^(Laiks|Time)$/.test(el.querySelector('h2')?.textContent.trim() || '') && !el.classList.contains('card-time-note'));
            if (sec) {
                sec.classList.add('card-time-note');
                sec.innerHTML = `<h2>${en ? 'Time' : 'Laiks'}</h2><p class="muted">${en ? 'Work time is set for each group when you add it (Starting assignments → the row of the group).' : 'Darba laiku iestata katrai grupai, «Uzdevumu sākšana» grupas rindā.'}</p>`;
                const sub = document.querySelector('#main .page-head .sub');
                if (sub) sub.textContent = en ? 'Tolerances, points and grades' : 'Pielaides, punkti un vērtējums';
            }
        }
        for (const id of ['grpLimit', 'grpPrep']) {
            const input = document.getElementById(id);
            if (input && !input.dataset.v5112) { input.dataset.v5112 = '1'; input.value = id === 'grpLimit' ? '' : '3'; }
        }
    };
    new MutationObserver(fix).observe(document.body, { childList: true, subtree: true });
});

// ---------- V5.11.3 ----------
// Wrappers above are installed on DOMContentLoaded; the first page may be drawn before that, so draw it once more.
addEventListener('DOMContentLoaded', () => {
    if (previewMode || presentWin || typeof appReady === 'undefined') return;
    appReady.then(() => setTimeout(() => { try { if (!standalone && ['qr', 'student', 'settings'].includes(page)) render(); } catch { } }, 0));
});

// RouteCards «Uzdevumu sākšana»: (1) a group that has not started yet can get its time before «Sākt»;
// (2) an ended group can be started again — a new session of the same card for the same group (results of the
// earlier session stay where they are); RouteMaster then opens the newest session of that group.
addEventListener('DOMContentLoaded', () => {
    if (!toolCards || typeof groupRow !== 'function') return;
    const en = () => uiLanguage === 'en', tr = (lv, english) => en() ? english : lv;
    let editing = '';
    const timeOf = r => { const c = r.id === workspace.activeId ? cfg : r.cfg || {}; return { prep: Math.max(0, +(c.prep ?? 3) || 0), limit: Math.max(0, +c.limit || 0) }; };
    const baseRow = groupRow;
    groupRow = r => {
        let html = baseRow(r);
        const ph = groupPhase(r);
        if (ph === 'draft') {
            // V5.11.6: the time is shown right in the row (not behind a button); «Sākt» works only after the time is confirmed.
            const t = timeOf(r), remote = typeof routeGroupRemote === 'function' && routeGroupRemote(r), ok = !!r.timeChecked;
            const form = `<form class="grp-time${ok ? ' ok' : ''}" data-route-time-form="${E(r.id)}"><b class="grp-time-h">${ok ? '✓ ' : ''}${tr('Laiks', 'Time')}</b>` +
                (remote ? '' : `<label>${tr('Sagatavošanās, min', 'Preparation, min')}<input name="prep" type="number" min="0" max="60" value="${t.prep}"></label>`) +
                `<label>${remote ? tr('Darba laiks katram, min', 'Work time for each, min') : tr('Darba laiks, min', 'Work time, min')}<input name="limit" type="number" min="0" max="600" value="${t.limit || ''}" placeholder="${tr('bez limita', 'no limit')}"></label>` +
                `<button class="${ok ? '' : 'primary'}" type="submit">${ok ? tr('Saglabāt izmaiņas', 'Save changes') : tr('Apstiprināt laiku', 'Confirm time')}</button>` +
                `<small class="muted">${ok ? (remote ? tr('Laiks katram sākas, kad dalībnieks spiež «Esmu gatavs».', 'Each person’s time starts when they press “I am ready”.') : tr('Laiks apstiprināts — var spiest «Sākt».', 'Time confirmed — you can press Start.')) : tr('Pārbaudiet laiku un apstipriniet to — tikai tad var sākt.', 'Check the time and confirm it — only then can you start.')}</small></form>`;
            html = html.replace(/(<div class="grp-actions">[\s\S]*?<\/div>)/, `${form}$1`);
            if (!ok) html = html.replace(/(<button class="[^"]*")( data-a="grpStart")/, `$1 disabled aria-disabled="true" title="${tr('Vispirms apstipriniet laiku', 'Confirm the time first')}"$2`);
        }
        if (ph === 'ended' && r.cardId && workspace.tasks[r.cardId]) {
            html = html.replace(/(<div class="grp-actions">)/, `$1<button class="primary" data-route-rerun="${E(r.id)}">${icon('play')}${tr('Sākt vēlreiz', 'Start again')}</button>`);
        }
        return html;
    };
    document.addEventListener('click', async e => {
        const rerun = e.target.closest('[data-route-rerun]'), start = e.target.closest('[data-a=grpStart]');
        // «Sākt» before the time is confirmed: nothing starts; the time block of that group is shown instead.
        if (start && !standalone && !previewMode) {
            const r = workspace.tasks[start.dataset.v];
            if (r && groupPhase(r) === 'draft' && !r.timeChecked) {
                e.preventDefault(); e.stopImmediatePropagation();
                notice = tr('Vispirms pārbaudiet un apstipriniet grupas laiku (poga «Apstiprināt laiku»), tad spiediet «Sākt».', 'First check and confirm the group time (Confirm time), then press Start.'); noticeTone = 'warn';
                page = 'qr'; render();
                const f = document.querySelector(`[data-route-time-form="${CSS.escape(r.id)}"]`); f?.scrollIntoView({ block: 'center' }); f?.querySelector('input')?.focus();
                return;
            }
        }
        if (!rerun) return;
        e.preventDefault(); e.stopPropagation();
        try {
            const old = workspace.tasks[rerun.dataset.routeRerun];
            if (!old) return;
            const t = timeOf(old);
            const record = await createGroupSession(old.cardId, old.group, old.school || '', { prep: t.prep, limit: t.limit });
            if (old.routeContext) {
                record.routeContext = old.routeContext;
                if (toolContext && routeSuite.suffix(toolContext) === routeSuite.suffix(old.routeContext)) { toolPrepareManagedPublication(); routeSuite.write('managed-draft:' + routeSuite.suffix(toolContext), record.id); }
            }
            saveWorkspace();
            const url = new URL(location.href); url.searchParams.set('task', record.id); url.searchParams.set('view', 'qr'); history.replaceState(null, '', url.href);
            page = 'qr'; notice = tr('Jauna grupas nodarbība izveidota. Pārbaudiet un apstipriniet laiku, tad spiediet «Sākt».', 'A new group session was created. Check and confirm the time, then press Start.'); noticeTone = 'ok';
            editing = record.id; render(); window.scrollTo(0, 0);
        } catch (err) { notice = String(err?.message || err); noticeTone = 'bad'; render(); }
    }, true);
    document.addEventListener('submit', e => {
        const form = e.target.closest('[data-route-time-form]'); if (!form) return;
        e.preventDefault();
        const id = form.dataset.routeTimeForm, r = workspace.tasks[id]; if (!r) return;
        const prep = form.prep ? Math.max(0, Math.min(60, Math.round(+form.prep.value || 0))) : timeOf(r).prep, limit = Math.max(0, Math.min(600, Math.round(+form.limit.value || 0)));
        if (id === workspace.activeId) { cfg.prep = prep; cfg.limit = limit; }
        r.cfg = { ...(r.cfg || {}), prep, limit }; r.timeChecked = Date.now();
        saveWorkspace(); editing = '';
        notice = limit ? tr(`Laiks saglabāts: sagatavošanās ${prep} min, darbs ${limit} min.`, `Time saved: preparation ${prep} min, work ${limit} min.`) : tr('Laiks saglabāts: bez laika limita.', 'Time saved: no time limit.');
        noticeTone = 'ok'; render();
    }, true);
});
// RouteCards: RouteMaster opens the newest session of a group for a library card (an ended one only when it is the
// only one), so «Sākt vēlreiz» is not hidden behind the earlier session.
// (see the libraryCard branch: `existing` prefers a session that has not ended)

// Wording for a remote group: no QR in notices of the starting page.
addEventListener('DOMContentLoaded', () => {
    if (!toolCards || typeof uiText !== 'function') return;
    const remote = () => { try { return routeGroupRemote(activeRecord()); } catch { return false; } };
    const swaps = [
        ['Grupas QR ir gatavs. Laika limita nav — beidz ar „Beigt nodarbību”.', 'Uzdevuma saites un piekļuves statuss redzams zemāk.',
         'The group QR is ready. There is no time limit — end with End session.', 'Assignment links and access status are shown below.'],
        ['QR noņemts. Kartīti var labot un publicēt no jauna', 'Uzdevums apturēts. Kartīti var labot un sākt no jauna', 'QR removed. The card can be edited and published again', 'The assignment was stopped. The card can be edited and started again'],
        ['Noņemt šo QR', 'Apturēt uzdevumu', 'Remove this QR', 'Stop the assignment']
    ];
    const base = uiText;
    try {
        uiText = (value, ...parts) => {
            let out = base(value, ...parts);
            if (typeof out === 'string' && remote()) for (const [lv, lv2, english, en2] of swaps) { if (out.includes(lv)) out = out.split(lv).join(lv2); if (out.includes(english)) out = out.split(english).join(en2); }
            return out;
        };
    } catch { }
});

// «Simulācija fiziskā ierīcē»: choose the phone (QR) or this device (a new window with the participant screen).
// Pressed on a phone, «this device» first asks whether to continue with the phone view.
addEventListener('DOMContentLoaded', () => {
    if (!toolCards || typeof showPhoneSimulationQR !== 'function') return;
    const en = () => uiLanguage === 'en', tr = (lv, english) => en() ? english : lv;
    const phoneLike = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, innerWidth) < 760;
    showPhoneSimulationQR = async () => {
        const url = await phoneSimulationLink(), dialog = $('phoneSimulationQR');
        const real = previewRules === 'real';
        dialog.innerHTML = `<div class="section-title"><h2 id="phoneSimulationTitle">${tr('Simulācija fiziskā ierīcē', 'Simulation on a real device')}</h2><form method="dialog"><button class="iconbtn ghost" aria-label="${tr('Aizvērt', 'Close')}" autofocus>${icon('x')}</button></form></div>
            <p class="muted">${real ? tr('Izmēģiniet aktīvo kartīti ar īstā uzdevuma pārbaudēm; iesniegums būs testa darbs.', 'Try the active card with the real checks; the submission is a test work.') : tr('Simulācijas vide: nekas netiek publicēts un saglabāts. Izvēlieties ierīci.', 'Simulation: nothing is published or saved. Choose the device.')}</p>
            <div class="sim-choice"><button type="button" class="primary" data-sim-pick="phone">${icon('qr')}${tr('Telefonā (QR)', 'On a phone (QR)')}</button><button type="button" data-sim-pick="here">${icon('present')}${tr('Šajā ierīcē', 'On this device')}</button></div>
            ${toolLinkMap && !toolLinkMap.m ? `<div class="notice"><p>${tr('Kartītei ir vietēja karte. Arī simulācijā dalībnieks vispirms izvēlas tās failu, tāpēc paņem to uz ierīci, kurā atvērsi simulāciju.', 'The card has a local map. In the simulation too the participant first chooses its file, so take it to the device where you open the simulation.')}</p><button type="button" class="mt" data-sim-file>${tr('Saglabāt kartes failu', 'Save the map file')}</button></div>` : ''}
            <div class="sim-pane" data-sim-pane="phone" hidden><p>${tr('Noskenējiet kodu ar telefona kameru — simulācija atvērsies Jūsu fiziskajā telefonā tā, kā to redzēs dalībnieks.', 'Scan the code with your phone camera — the simulation opens on your real phone as the participant will see it.')}</p><div class="qr"><canvas aria-label="${tr('Simulācijas QR kods', 'Simulation QR code')}"></canvas></div></div>
            <div class="sim-pane" data-sim-pane="ask" hidden><p class="notice warn">${tr('Jūs izmantojat viedtālruni. Vai turpināt ar viedtālruņa skatu?', 'You are using a smartphone. Continue with the smartphone view?')}</p><div class="row"><button type="button" class="primary" data-sim-go>${tr('Turpināt', 'Continue')}</button><button type="button" data-sim-cancel>${tr('Atcelt', 'Cancel')}</button></div></div>`;
        const open = () => { const w = window.open(url, '_blank', phoneLike() ? '' : 'popup=yes,width=1280,height=860'); if (!w) location.href = url; dialog.close(); };
        dialog.onclick = e => {
            const pick = e.target.closest('[data-sim-pick]')?.dataset.simPick;
            const pane = name => dialog.querySelectorAll('[data-sim-pane]').forEach(el => { el.hidden = el.dataset.simPane !== name; });
            if (pick === 'phone') {
                pane('phone');
                const canvas = dialog.querySelector('canvas');
                if (canvas) { try { drawQR(url, canvas, 360); } catch { canvas.replaceWith(document.createTextNode(tr('Kartīte ir par lielu vienam QR — izvēlieties «Šajā ierīcē».', 'The card is too large for one QR — choose “On this device”.'))); } }
            }
            if (pick === 'here') { if (phoneLike()) pane('ask'); else open(); }
            if (e.target.closest('[data-sim-go]')) open();
            if (e.target.closest('[data-sim-file]')) toolMapFile(toolLinkMap).catch(error => { e.target.closest('.notice').textContent = error.message; });
            if (e.target.closest('[data-sim-cancel]')) pane('');
        };
        dialog.showModal();
    };
});

// Simulator scenes for a remote group: what the participant sees and what the instructor does differ from the
// in-person session (message with a link, personal start, work and incidents arriving in RouteMaster).
addEventListener('DOMContentLoaded', () => {
    if (!toolCards || typeof SCENES !== 'object' || typeof devicePage !== 'function') return;
    const original = Object.fromEntries(Object.entries(SCENES).map(([k, v]) => [k, v.slice()]));
    const lv = {
        wait: ['Saņem ziņu ar saiti', 'Ziņu (e-klasē, Mykoob, e-pastā vai tālrunī) ar saiti. Atverot saiti, redz uzdevumu, termiņu un pogas «Esmu gatavs» / «Sākšu vēlāk».', 'Nosūtiet ziņu grupai: «Uzdevumu sākšana» → «Rādīt ziņu» → «Kopēt ziņu».', 'Kad grupai sākts uzdevums.'],
        start: ['Pamācība un vārds', 'Īsu pamācību, tad vārdu, grupu un «Esmu gatavs» — tad sākas personīgais darba laiks.', 'Nekas nav jādara. Kad dalībnieks sāk, RouteMaster saņem paziņojumu par darba sākumu.', 'Kad dalībnieks atver saiti un spiež «Esmu gatavs».'],
        work: [null, null, 'Nekas nav jādara.', 'Personīgā darba laika garumā.'],
        incident: ['Iziet no lapas → aptur', 'Sarkanu «!» un «Darbs apturēts»; incidents automātiski aiziet vadītājam.', 'RouteMaster «Iesniegumi» parādās incidents — izlemiet, vai atļaut turpināt; atļaujas īso kodu nosūtiet dalībniekam ziņā.', 'Ja dalībnieks darba laikā aiziet no lapas, kopē vai ielīmē.'],
        foreign: [null, null, 'Incidents pienāk RouteMaster automātiski; noskaidrojiet iemeslu un atļaujiet turpināt tikai ar savu īso kodu.', null],
        ended: ['Laiks vai termiņš beidzies', 'Ziņu, ka laiks beidzies; aizpildīto var iesniegt — darbs aiziet vadītājam automātiski.', 'Darbi pienāk RouteMaster automātiski. Ja vajag — pagariniet termiņu aktivitātes iestatījumos un nosūtiet jaunu ziņu.', 'Kad beidzas personīgais darba laiks vai saites termiņš.'],
        sent: ['Iesniegts', 'Apstiprinājumu, ka darbs nosūtīts vadītājam, un kvīts kodu.', 'Nekas nav jādara — darbs pienāk RouteMaster «Iesniegumi» automātiski (un e-pasta paziņojums, ja ieslēgts).', 'Pēc «Iesniegt».'],
        feedback: ['Rezultāta saite', 'Savu rezultātu pēc saites no vadītāja ziņas (tajā pašā ierīcē, kur pildīja darbu); pareizās atbildes netiek rādītas. Saite derīga 30 dienas.', 'RouteCheck darba skatā «Sagatavot ziņu ar rezultātu» un nosūtiet to dalībniekam.', 'Pēc vērtēšanas.'],
        foreignAfter: [null, null, null, 'Pēc iesniegšanas vai citā dienā.']
    };
    const english = {
        wait: ['Gets a message with the link', 'A message (e-klase, Mykoob, e-mail or phone) with the link. Opening it shows the task, the deadline and “I am ready” / “Start later”.', 'Send the message to the group: Starting assignments → Show message → Copy message.', 'When the assignment is started for the group.'],
        start: ['Tutorial and name', 'A short tutorial, then name, group and “I am ready” — then the personal work time starts.', 'Nothing to do. When a participant starts, RouteMaster gets a start notice.', 'When the participant opens the link and presses “I am ready”.'],
        work: [null, null, 'Nothing to do.', 'During the personal work time.'],
        incident: ['Leaves the page → stops', 'A red “!” and “Work stopped”; the incident goes to the instructor automatically.', 'The incident appears in RouteMaster Submissions — decide whether to allow continuing; send the permission short code in a message.', 'If the participant leaves the page, copies or pastes during the work.'],
        foreign: [null, null, 'The incident arrives in RouteMaster automatically; find out why and allow continuing only with your own short code.', null],
        ended: ['Time or deadline over', 'A note that time is over; what was filled in can be submitted — it goes to the instructor automatically.', 'Work arrives in RouteMaster automatically. If needed, extend the deadline in the activity settings and send a new message.', 'When the personal work time or the link deadline ends.'],
        sent: ['Submitted', 'A confirmation that the work was sent to the instructor, and the receipt code.', 'Nothing to do — the work arrives in RouteMaster Submissions automatically (and an e-mail notice if enabled).', 'After “Submit”.'],
        feedback: ['Result link', 'Their result from the link in the instructor’s message (on the same device as the work); correct answers are not shown. Valid for 30 days.', 'In the RouteCheck work view, “Prepare the result message” and send it to the participant.', 'After grading.'],
        foreignAfter: [null, null, null, 'After submitting or another day.']
    };
    const remote = () => { try { return routeGroupRemote(activeRecord()) || toolActivity()?.remote === true; } catch { return false; } };
    const apply = rm => {
        const texts = uiLanguage === 'en' ? english : lv;
        for (const [k, v] of Object.entries(original)) {
            const next = v.slice();
            if (rm && texts[k]) { const [label, sees, does, when] = texts[k]; if (label) next[1] = label; if (sees) next[4] = sees; if (does) next[5] = does; if (when) next[6] = when; }
            SCENES[k] = next;
        }
    };
    const baseDevice = devicePage;
    devicePage = () => { apply(remote()); return baseDevice(); };
});

// V5.11.3 remote group «Sākt»: no common start for the whole group — the task is published with the work time,
// and each participant's personal time starts when they press «Esmu gatavs» in RouteWrite.
addEventListener('DOMContentLoaded', () => {
    if (!toolCards) return;
    document.addEventListener('click', async e => {
        const b = e.target.closest('[data-a=grpStart]');
        if (!b || standalone || previewMode) return;
        const r = workspace.tasks[b.dataset.v];
        if (!r || !routeGroupRemote(r)) return;
        e.preventDefault(); e.stopImmediatePropagation();
        try {
            if (b.dataset.v !== workspace.activeId) await activate(b.dataset.v);
            await publish(true);
            saveWorkspace(); page = 'qr'; presentMode = false; qrCollapsed = false;
            // The remote-give panel reports live registration state, without a stale toast.
            notice = ''; noticeTone = '';
        } catch (err) { notice = String(err?.message || err); noticeTone = 'bad'; }
        render(); window.scrollTo(0, 0);
    }, true);
});

// V5.11.3 RouteCards «Pārkāpumi» / «Atļaujas» for a remote task: the QR cannot be shown to the participant — the short
// code is sent in a message and typed into RouteWrite.
addEventListener('DOMContentLoaded', () => {
    if (!toolCards) return;
    new MutationObserver(() => {
        const on = typeof page !== 'undefined' && ['incidents', 'permissions'].includes(page) && publicTask?.rm === 1;
        const box = document.querySelector('#remote-unlock-note');
        if (!on) { box?.remove(); return; }
        const head = document.querySelector('#main .page-head');
        if (!head || box) return;
        head.insertAdjacentHTML('afterend', `<p id="remote-unlock-note" class="notice ok" role="status">${uiLanguage === 'en'
            ? 'Remote work: after allowing, press “Show short code” and send the code to the participant in a message — they type it in RouteWrite (no QR is needed).'
            : 'Attālināts darbs: pēc atļaušanas spiediet «Rādīt īso kodu» un nosūtiet kodu dalībniekam ziņā — viņš to ieraksta RouteWrite (QR nav vajadzīgs).'}</p>`);
    }).observe(document.body, { childList: true, subtree: true });
});

// V5.11.6 RouteCards «Pārkāpumi» and «Atļaujas»: several records can be selected; every deletion (one or many) goes
// through the danger dialog with the slider and the code, instead of a one-click confirmation.
addEventListener('DOMContentLoaded', () => {
    if (typeof incidentsPage !== 'function' || typeof dangerFor !== 'function' || typeof openDanger !== 'function') return;
    const en = () => uiLanguage === 'en', tr = (lv, english) => en() ? english : lv;
    const sel = { inc: new Set(), perm: new Set() };
    const kindOfPage = () => page === 'incidents' ? 'inc' : page === 'permissions' ? 'perm' : '';
    const listOf = kind => kind === 'inc' ? incidents : permissions;
    const swap = (html, action, kind) => html.replace(new RegExp(`data-a="ask" data-v="${action}:([^"]+)"`, 'g'), `data-a="askDelete" data-v="${kind}:$1"`);
    // The participant may have handed the stopped work in already: then there is nothing left to allow.
    const handedIn = o => {
        const ctx = activeRecord()?.routeContext;
        return !!o && !!ctx && routeData.delivery(ctx.activity, ctx.group, activeRecord().id).results.some(w => w.id === o.id && w.detail?.stopped);
    };
    const outcome = html => {
        if (!selectedIncident) return html;
        const done = handedIn(selectedIncident);
        const note = `<p class="notice ${done ? 'ok' : ''} mt-s" data-incident-outcome>${done
            ? tr('Dalībnieks šo darbu jau ir iesniedzis bez turpināšanas. Atļauja vairs nav vajadzīga; darbs ir sadaļā «Rezultāti».', 'The participant has already submitted this work without continuing. No permission is needed; the work is in Results.')
            : tr('Ja neatļausiet turpināt, dalībnieks savā ierīcē var spiest «Iesniegt darbu». Tad saņemsiet jau aizpildīto daļu kopā ar pārkāpuma ierakstu.', 'If you do not allow continuing, the participant can press “Submit the work” on their device. You then receive what is filled in, with the incident on record.')}</p>`;
        return html.replace(/<div class="row mt">(?=<button[^>]*data-a="issueCode")/, note + '$&');
    };
    const baseInc = incidentsPage; incidentsPage = () => outcome(swap(baseInc(), 'delIncident', 'inc'));
    if (typeof permissionsPage === 'function') { const basePerm = permissionsPage; permissionsPage = () => swap(basePerm(), 'delPermission', 'perm'); }
    const baseDanger = dangerFor;
    dangerFor = v => {
        const m = /^(inc|perm):(.+)$/.exec(String(v));
        if (!m) return baseDanger(v);
        if (standalone || previewMode) throw Error(tr('Šeit dzēst nevar.', 'Cannot delete here.'));
        const ids = m[2].split(','), list = listOf(m[1]).filter(x => ids.includes(x.incidentId));
        if (!list.length) throw Error(tr('Ieraksts nav atrasts.', 'Record not found.'));
        const what = m[1] === 'inc' ? tr('Pārkāpums', 'Incident') : tr('Atļaujas ieraksts', 'Permission record');
        return { action: m[1] === 'inc' ? 'delInc' : 'delPerm', v: list.map(x => x.incidentId).join(','),
            title: list.length === 1 ? (m[1] === 'inc' ? tr('Dzēst pārkāpumu?', 'Delete the incident?') : tr('Dzēst atļaujas ierakstu?', 'Delete the permission record?')) : (m[1] === 'inc' ? tr(`Dzēst ${list.length} pārkāpumus?`, `Delete ${list.length} incidents?`) : tr(`Dzēst ${list.length} atļauju ierakstus?`, `Delete ${list.length} permission records?`)),
            items: [...list.slice(0, 10).map(x => `${what}: ${x.name || tr('vārds nav ievadīts', 'no name')}${x.type ? ' · ' + x.type : ''}${x.time || x.received ? ' · ' + (x.time || x.received) : ''}`),
                ...(list.length > 10 ? [tr(`un vēl ${list.length - 10}`, `and ${list.length - 10} more`)] : []), tr('Dalībnieka darbs un rezultāts paliek', 'The participant’s work and result stay')] };
    };
    document.addEventListener('click', event => {
        const go = event.target.closest('#dangerDialog [data-a="dangerGo"]');
        if (!go || !['delInc', 'delPerm'].includes(dangerReq?.action) || !dangerReady()) return;
        event.preventDefault(); event.stopImmediatePropagation();
        const d = dangerReq, ids = new Set(d.v.split(',')); closeDanger();
        if (d.action === 'delInc') {
            const before = incidents.length;
            for (let i = incidents.length - 1; i >= 0; i--) if (ids.has(incidents[i].incidentId)) { logCardDiagnostic('submission', 'incident_deleted', activeRecord(), { taskId: incidents[i].task || publicTask?.id }); incidents.splice(i, 1); }
            if (selectedIncident && ids.has(selectedIncident.incidentId)) { selectedIncident = null; unlockToken = unlockCode = ''; }
            notice = tr(`Dzēsti pārkāpumi: ${before - incidents.length}.`, `Incidents deleted: ${before - incidents.length}.`);
            ids.forEach(id => sel.inc.delete(id));
        } else {
            const before = permissions.length;
            permissions = permissions.filter(item => !ids.has(item.incidentId));
            if (selectedPermission && ids.has(selectedPermission.incidentId)) { selectedPermission = null; permissionToken = ''; }
            logCardDiagnostic('permission', 'deleted', activeRecord(), {});
            notice = tr(`Dzēsti atļauju ieraksti: ${before - permissions.length}.`, `Permission records deleted: ${before - permissions.length}.`);
            ids.forEach(id => sel.perm.delete(id));
        }
        noticeTone = 'ok'; saveWorkspace(); render();
    }, true);
    const decorate = () => {
        const kind = kindOfPage(); if (!kind) return;
        const rows = [...document.querySelectorAll('#main .taskrow')];
        const present = new Set(listOf(kind).map(x => x.incidentId));
        for (const id of [...sel[kind]]) if (!present.has(id)) sel[kind].delete(id);
        let any = 0;
        for (const row of rows) {
            const id = row.querySelector(`[data-a="askDelete"][data-v^="${kind}:"]`)?.dataset.v.slice(kind.length + 1);
            if (!id || id.includes(',')) continue;
            any++;
            const existing = row.querySelector(':scope > .route-pick input');
            if (existing) { if (existing.checked !== sel[kind].has(id)) existing.checked = sel[kind].has(id); continue; }
            const label = document.createElement('label'); label.className = 'route-pick';
            label.innerHTML = `<input type="checkbox" data-inc-pick="${E(id)}" ${sel[kind].has(id) ? 'checked' : ''} aria-label="${tr('Atzīmēt', 'Select')}">`;
            row.prepend(label); row.classList.add('has-pick');
        }
        let bar = document.querySelector('#main .inc-bar');
        if (any < 1) { if (bar) bar.remove(); return; }
        if (!bar) { bar = document.createElement('div'); bar.className = 'route-pickbar inc-bar'; document.querySelector('#main .taskrow')?.closest('section')?.before(bar); }
        const n = sel[kind].size, all = n && n === any;
        const html = `<label class="route-pick-all"><input type="checkbox" data-inc-all ${all ? 'checked' : ''}> ${tr('Atzīmēt visus', 'Select all')}</label><b>${tr('Atzīmēti', 'Selected')}: ${n}</b><button type="button" class="danger sm" data-inc-delete ${n ? '' : 'disabled'}>${tr('Dzēst atzīmētos…', 'Delete selected…')}</button>`;
        if (bar.dataset.html !== html) { bar.innerHTML = html; bar.dataset.html = html; }
        // Nothing selected: the bar scrolls away with the page and never covers the unlock or permission QR below.
        bar.classList.toggle('quiet', !n);
    };
    new MutationObserver(() => requestAnimationFrame(decorate)).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('change', event => {
        const kind = kindOfPage(); if (!kind) return;
        const box = event.target.closest('[data-inc-pick]');
        if (box) { box.checked ? sel[kind].add(box.dataset.incPick) : sel[kind].delete(box.dataset.incPick); decorate(); return; }
        if (event.target.closest('[data-inc-all]')) {
            const on = event.target.checked;
            document.querySelectorAll('#main [data-inc-pick]').forEach(b => { b.checked = on; on ? sel[kind].add(b.dataset.incPick) : sel[kind].delete(b.dataset.incPick); });
            decorate();
        }
    });
    document.addEventListener('click', event => {
        const kind = kindOfPage();
        if (!kind || !event.target.closest('[data-inc-delete]') || !sel[kind].size) return;
        try { openDanger(kind + ':' + [...sel[kind]].join(',')); } catch (error) { notice = error.message; noticeTone = 'bad'; render(); }
    });
});

// V5.11.7 RouteCheck results list: every participant has a chip «Klātienē» / «Attālināti» (and the participant ID).
addEventListener('DOMContentLoaded', () => {
    if (toolCards || typeof subs === 'undefined') return;
    const tr = (lv, english) => uiLanguage === 'en' ? english : lv;
    const remoteOf = x => !!x?.remote || (() => { try { const a = activeRecord()?.routeContext?.activity; return !!a && routeSuite.read('master')?.activities?.find(v => v.id === a)?.remote === true; } catch { return false; } })();
    const decorate = () => {
        if (page !== 'review') return;
        for (const el of document.querySelectorAll('#main .pp[data-a="pick"]')) {
            const x = subs[+el.dataset.v]; const main = el.querySelector('.pp-main > b'); if (!x || !main) continue;
            const rm = remoteOf(x), html = `<span class="chip mode-chip${rm ? ' remote-chip' : ''}">${rm ? tr('Attālināti', 'Remote') : tr('Klātienē', 'In person')}</span>${/^[A-Z2-9]{5}$/.test(x.pid || '') ? `<span class="chip pid-chip">ID ${x.pid}</span>` : ''}${rm && x.remoteTrust?.state !== 'verified' ? `<span class="chip" role="status">${tr('Nav servera apstiprinājuma','Not server verified')}</span>` : ''}`;
            let box = el.querySelector('.pp-main > .route-mode');
            if (!box) { box = document.createElement('span'); box.className = 'route-mode'; box.innerHTML = '<span class="route-mode-own"></span>'; main.after(box); }
            const own = box.querySelector('.route-mode-own');
            if (own.innerHTML !== html) own.innerHTML = html;
            // V5.12.10: status chips («labots», «uzmanību», «cits vadītājs»…) share one wrapping line with the mode chip
            // instead of a row each.
            const loose = [...el.querySelectorAll('.pp-main > .chip')];
            if (loose.length) box.append(...loose);
        }
    };
    new MutationObserver(() => requestAnimationFrame(decorate)).observe(document.body, { childList: true, subtree: true });
});

// V5.12.0 (server V7) RouteCards: the instructor's decisions reach the participant's server session —
// a correction permission allows exactly one new submission; ending a remote group opens the detailed summary
// when the activity says «after the group ends».
addEventListener('DOMContentLoaded', () => {
    if (!toolCards || typeof issueReturnPermission !== 'function' || typeof routeInbox === 'undefined') return;
    const base = issueReturnPermission;
    issueReturnPermission = async (...args) => {
        const record = selectedPermission, pub = publicTask;
        const out = await base(...args);
        try { if (pub?.rm === 1 && pub.ib && record?.id) routeInbox.session('session.allow', pub.ib, pub.id, record.id); } catch { }
        return out;
    };
    const endQueueKey = 'route-suite:v1:group-end-queue';
    const endQueue = () => { try { return JSON.parse(localStorage.getItem(endQueueKey) || '{}'); } catch { return {}; } };
    let endBusy = false;
    async function flushGroupEnds() {
        if (endBusy || navigator.onLine === false) return;
        endBusy = true;
        try {
            for (const [k, job] of Object.entries(endQueue())) {
                const out = await routeInbox.session('group.end', job.inbox, job.task);
                if (out?.ok) {
                    const q = endQueue(); delete q[k]; localStorage.setItem(endQueueKey, JSON.stringify(q));
                    if (job.feedback !== 'approve') localStorage.setItem('route-suite:v1:released:' + job.task, String(Date.now()));
                }
            }
        } finally { endBusy = false; }
    }
    addEventListener('online', flushGroupEnds);
    setInterval(flushGroupEnds, 30000);
    flushGroupEnds();
    document.addEventListener('click', e => {
        const end = e.target.closest('[data-a=grpEnd]');
        if (!end || standalone || previewMode) return;
        const r = workspace.tasks[end.dataset.v], pub = r?.id === workspace.activeId ? publicTask : r?.published;
        const act = r?.routeContext ? routeSuite.read('master')?.activities?.find(a => a.id === r.routeContext.activity) : null;
        if (!pub?.ib || pub.rm !== 1 || typeof confirmAction === 'undefined' || confirmAction !== 'grpEnd:' + end.dataset.v) return;
        const k = pub.ib + ':' + pub.id, q = endQueue();
        q[k] = { inbox: pub.ib, task: pub.id, feedback: act?.feedback || 'end' };
        localStorage.setItem(endQueueKey, JSON.stringify(q));
        flushGroupEnds().then(() => {
            if (endQueue()[k]) {
                notice = tr('Grupas beigu paziņojumu serverim nosūtīs atkārtoti, tiklīdz savienojums būs pieejams.', 'The group-end notice will be retried when the server is available.');
                noticeTone = 'bad'; render();
            }
        });
    }, true);
});

// V5.12.8 «the result appears where the action was» (as in the original RouteCheck): after «Sākt», «Sākt laiku», «Rādīt QR»
// and issuing an unlock / correction permission, the QR, participant links and message stay in that group's block — the
// page scrolls there and highlights it; the status line goes into that block instead of a second notice at the top.
// Link registration shows its loading state in the same place (#remote-give inside the group's .grp-qr).
addEventListener('DOMContentLoaded', () => {
    if (!toolCards || standalone || previewMode) return;
    // The group's QR block; a page with a single group shows the QR in its own card instead of a group row.
    const groupBlock = v => document.querySelector(`[data-grp-row="${CSS.escape(v)}"] .grp-qr`) ||
        (!document.querySelector(`[data-grp-row="${CSS.escape(v)}"]`) && (document.querySelector('#main section.card > .qr')?.parentElement || document.querySelector('#main section.card:has(#remote-give)')));
    const $q = sel => () => document.querySelector(sel);
    const where = {
        grpStart: v => () => groupBlock(v),
        grpQr: v => () => groupBlock(v),
        publish: () => () => document.querySelector('.grp-row.on .grp-qr') || document.querySelector('#main section.card > .qr')?.parentElement || document.querySelector('#main section.card:has(#remote-give)'),
        startSession: () => () => document.querySelector('.grp-row.on .grp-qr') || document.querySelector('#main section.card > .qr')?.parentElement,
        issueCode: () => $q('#main .unlock-card'),
        issueReturnPermission: () => $q('#main .unlock-card')
    };
    let job = 0;
    // On window (capture): the tools' own start handlers stop the event on document.
    addEventListener('click', e => {
        const b = e.target.closest?.('[data-a]');
        const make = b && where[b.dataset.a];
        if (!make || b.disabled) return;
        const locate = make(b.dataset.v || ''), run = ++job, started = Date.now();
        const step = () => {
            if (run !== job || Date.now() - started > 15000) return;
            const target = locate();
            const busy = document.querySelector('#startup:not([hidden])')?.checkVisibility?.();
            if (!target || busy) return void setTimeout(step, 120);
            // The top notice of this action moves into the block (no duplicate status at the top of the page).
            const top = document.querySelector('#main > .notice');
            if (top && !target.querySelector(':scope > .notice') && typeof notice !== 'undefined' && notice) {
                const moved = top.cloneNode(true); moved.classList.add('route-here');
                top.remove(); notice = ''; noticeTone = '';
                target.prepend(moved);
            }
            const mark = window.routeFocus?.mark;
            if (mark) mark(target);
            else target.scrollIntoView({block:'start', behavior:'smooth'});
        };
        // After the tool's own handler (which renders and may scroll to the top).
        setTimeout(step, 60);
    }, true);
});

// V5.12.8: the «Grupa» picker always names the group of the work that is open. A work opened from a notification
// (activity + group + task in the link) belongs to a record that is not always one of the card's listed sessions (e.g.
// the first group's record is the card itself); the browser then showed the first listed group (AUDITS 15.1 for AUDITS 15).
addEventListener('DOMContentLoaded', () => {
    if (typeof groupPicker !== 'function' || standalone) return;
    const base = groupPicker;
    groupPicker = () => {
        const html = base();
        const id = typeof workspace === 'object' ? workspace.activeId : '';
        if (!html || !id || new RegExp('value="' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"[^>]*selected').test(html)) return html;
        const context = toolActivityContext();
        const name = context && routeSuite.read('master')?.groups?.find(g => g.id === context.group)?.name || activeRecord()?.group || '';
        const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
        return html.replace(/(<select[^>]*id="taskSwitch"[^>]*>)/, `$1<option value="${esc(id)}" selected>${esc(name || (uiLanguage === 'en' ? 'Open group' : 'Atvērtā grupa'))}</option>`);
    };
});

// A session made directly for an activity group (new card from the activity): the record has no separate library card.
const toolOwnSession = r => !!r && !r.cardTemplate && !r.cardId && !r.retake && routeSuite.isRegistered(r.routeContext);
// While it waits, the card and the session are one record, so the card can still be edited in one place. Once published, it has
// to be a session of a library card like every other: the lists, the group row, the message with the link and «Sākt vēlreiz»
// go by `cardId`. The published record, its id, keys, link and works stay as they are; only the library card is added.
// The id of the card follows from the session (the same 12 characters backwards), so two synced devices make the same one.
const toolOwnCardId = record => [...record.id].reverse().join('');
// Its grading and correct answers can still be corrected after publishing (scripts/own-session.mjs).
function toolCorrectable() { const r = activeRecord(); return !!r?.cardId && r.cardId === toolOwnCardId(r) && publishedGroup(); }
function toolOwnToCard(record) {
    if (!toolCards || !toolOwnSession(record) || toolSessionWaits(record)) return false;
    const id = toolOwnCardId(record);
    if (workspace.tasks[id] && !workspace.tasks[id].cardTemplate) return false;
    record.cardId = id;
    const isNew = !workspace.tasks[id], card = ensureCardTemplate(record);
    if (isNew) {
        for (const key of ['created', 'mt', 'gradingChecked']) if (record[key]) card[key] = record[key];
        // A choice of this card in RouteMaster for another group stays a choice of the same card.
        for (const key of Object.keys(localStorage).filter(k => k.startsWith('route-suite:v1:chosen-card:'))) {
            const name = key.slice('route-suite:v1:'.length);
            if (routeSuite.read(name) === record.id) routeSuite.write(name, id);
        }
    }
    return true;
}
// Sessions published before this rule. The in-person screen they opened could also set a common start time on a remote task;
// a remote participant's time is personal, so that start is taken off again.
async function toolRepairOwnSessions() {
    if (!toolCards || standalone || previewMode || storageError) return;
    let changed = false;
    captureActive();
    for (const record of Object.values(workspace.tasks)) {
        if (toolOwnToCard(record)) changed = true;
        if (record.published?.rm === 1 && record.published.start && record.cardId === toolOwnCardId(record)) {
            delete record.published.start; delete record.published.end; changed = true;
            if (record.id === workspace.activeId) publicTask = cp(record.published);
        }
    }
    if (!changed) return;
    if (publicTask) assignmentLink = link('task', await packObj(publicTask));
    saveWorkspace();
}
const toolSessionWaits = r => !r.closed && !(r.id === workspace.activeId ? publicTask : r.published);
// How a group gets a card. First the execution mode, in words the leader chooses themselves; then an activity group of that
// mode or a new activity (which keeps the mode). A quick in-person group without an activity stays, folded and only under
// «Klātienē»: it is never remote and RouteMaster does not show it until it is linked.
let toolGiveMode = '';
function toolGivePanel(html, cardId) {
    const card = workspace.tasks[cardId], at = html.indexOf('<div class="grp-add mt">'), end = html.lastIndexOf('</section>');
    if (standalone || previewMode || !card || at < 0 || end < at) return html;
    const tr = (lv, english) => uiLanguage === 'en' ? english : lv;
    const master = routeSuite.read('master'), here = toolActivityContext(), hereActivity = here && master?.activities?.find(a => a.id === here.activity);
    const mode = toolGiveMode || (hereActivity ? hereActivity.remote === true ? 'remote' : 'person' : ''), remote = mode === 'remote';
    const pick = (value, title, hint) => `<label class="mode-card${mode === value ? ' on' : ''}"><input type="radio" name="grpMode" value="${value}" data-grp-mode${mode === value ? ' checked' : ''}><span><b>${title}</b><small>${hint}</small></span></label>`;
    let next = '';
    if (mode) {
        const options = (master?.activities || []).filter(a => !a.archived && (a.remote === true) === remote)
            .flatMap(a => (a.groups || []).map(id => [a, master.groups?.find(g => g.id === id)]).filter(([, g]) => g))
            .map(([a, g]) => `<option value="${E(a.id + ':' + g.id)}">${E(a.name + ' · ' + g.name)}</option>`).join('');
        const same = hereActivity && !hereActivity.archived && (hereActivity.remote === true) === remote;
        const label = same ? tr('Jauna grupa šajā aktivitātē', 'New group in this activity') : remote ? tr('Jauna attālināta aktivitāte', 'New remote activity') : tr('Jauna klātienes aktivitāte', 'New in-person activity');
        next = `<h3 class="mt">${tr('RouteMaster aktivitāte un grupa', 'RouteMaster activity and group')}</h3>
            <p class="muted">${options ? tr('Izvēlies grupu vai izveido jaunu. Kartīte un tās iestatījumi saglabājas, darbi un rezultāti nonāk RouteMaster.', 'Choose a group or create a new one. The card and its settings are kept; work and results reach RouteMaster.')
                : tr('Šāda veida aktivitātes ar grupu vēl nav. Izveido to RouteMaster: kartīte un tās iestatījumi saglabājas.', 'There is no activity of this kind with a group yet. Create it in RouteMaster: the card and its settings are kept.')}</p>
            <div class="row">${options ? `<label class="grp-give-pick">${tr('Aktivitāte un grupa', 'Activity and group')}<select id="grpGive">${options}</select></label><button type="button" class="primary" data-grp-give-run>${tr('Dot šai grupai', 'Give to this group')}</button>` : ''}
            <a class="button${options ? '' : ' primary'}" href="../?card=${encodeURIComponent(cardId)}&mode=${mode}#activities${same ? '/' + E(here.activity) : ''}" data-grp-give-new>${icon('plus')}${label}</a></div>`;
        if (!remote) {
            const loose = !toolContext && cardId === workspace.activeId && !card.cardTemplate && !card.cardId && !publicTask;
            next += `<details class="grp-quick"><summary>${tr('Ātra klātienes grupa bez RouteMaster aktivitātes', 'Quick in-person group without a RouteMaster activity')}</summary>
                <p class="muted">${tr('Šāda grupa strādā tikai klātienē ar QR. Tās darbi RouteMaster nav redzami, līdz grupu ar roku sasaista.', 'Such a group works only in person with a QR. RouteMaster does not show its work until the group is linked by hand.')}</p>` +
                (toolContext ? `<p><a href="?view=qr&task=${encodeURIComponent(cardId)}" data-grp-quick>${tr('Atvērt kartīti ārpus šīs aktivitātes', 'Open the card outside this activity')}</a></p>`
                    : html.slice(at, end).replace(/<h3>[^<]*<\/h3>/, '') + (loose ? `<p class="mt">${btn(tr('Publicēt klātienei bez grupas', 'Publish in person without a group'), 'publish', '', 'ghost')}</p>` : '')) + '</details>';
        }
    }
    return html.slice(0, at) + `<div class="grp-give mt" data-grp-give="${E(cardId)}"><h3>${tr('Izpildes veids jaunai grupai', 'How the new group will work')}</h3>
        <p class="muted">${tr('Izpildes veids nav atkarīgs no kartes veida: abi der gan fiziskai, gan interaktīvai kartei.', 'It does not depend on the map: both ways work with a paper map and with an interactive map.')}</p>
        <div class="mode-pick" role="radiogroup" aria-label="${tr('Izpildes veids', 'Execution mode')}">` +
        pick('person', tr('Klātienē', 'In person'), tr('Nodarbībā rādi QR vai īso kodu', 'Show a QR or a short code in the session')) +
        pick('remote', tr('Attālināti', 'Remote'), tr('Dalībnieki saņem kopīgu vai individuālu saiti', 'Participants get a shared or an individual link')) + `</div>${next}</div>` + html.slice(end);
}
addEventListener('change', e => {
    if (!e.target.matches?.('[data-grp-mode]')) return;
    toolGiveMode = e.target.value; render();
    document.querySelector('[data-grp-mode]:checked')?.focus({ preventScroll: true });
});
addEventListener('DOMContentLoaded', () => {
    if (!toolCards || typeof qrPage !== 'function') return;
    const tr = (lv, english) => uiLanguage === 'en' ? english : lv, base = qrPage;
    qrPage = () => {
        const r = activeRecord();
        // Not started yet: the group's own row has the time, the mode and «Sākt».
        if (!standalone && !previewMode && toolOwnSession(r) && toolSessionWaits(r)) return header(uiText('Uzdevuma QR'), E(title) + (r.group || group ? ', ' + E(r.group || group) : '')) + groupsPanel(r.id) +
            uiText`<p class="note">QR satur uzdevuma struktūru, laiku un tavu publisko atslēgu, bet ne pareizās atbildes.</p>`;
        // Without an activity this button silently made an unlinked in-person session; it is now under «Klātienē» in the panel below.
        const html = base(), label = uiText('Publicēt bez grupas') + '</button>';
        if (standalone || previewMode || !html.includes(label)) return html;
        const activity = toolContext && toolActivity(r);
        return activity ? html.replace(label, (activity.remote === true ? tr('Publicēt attālināti šai grupai', 'Publish remotely for this group') : tr('Publicēt klātienē šai grupai', 'Publish in person for this group')) + '</button>')
            : html.replace(/<button(?:(?!<button)[\s\S])*?data-a="publish"[\s\S]*?<\/button>/, '')
                .replace(uiText('Pievieno grupu zemāk un spied „Sākt” — katrai grupai būs savs QR un rezultāti. Publicējot rīks pārbauda pareizās atbildes.'), tr('Izvēlies zemāk, vai grupa strādās klātienē vai attālināti. Publicējot rīks pārbauda pareizās atbildes.', 'Choose below whether the group works in person or remotely. Publishing checks the correct answers.'));
    };
    document.addEventListener('click', e => {
        if (!e.target.closest('[data-grp-give-run]')) return;
        const [activity, group] = String(document.getElementById('grpGive')?.value || '').split(':'), card = e.target.closest('[data-grp-give]').dataset.grpGive;
        if (!routeSuite.isRegistered({ activity, group })) return;
        captureActive(); saveWorkspace();
        location.assign('?' + new URLSearchParams({ activity, group, card, view: 'qr' }));
    });
});

// V5.12.9 «Uzdevumu sākšana»: sessions in two blocks — in person and remote. In each, the active and ready ones are shown
// (newest first, by creation time); the ended ones are folded (with their count), newest end first. Folding never
// archives, deletes or closes anything; a session opened from elsewhere unfolds its block (routeFocus reveal).
// Old records without times keep a stable order (the order the tool already had).
addEventListener('DOMContentLoaded', () => {
    if (!toolCards || typeof groupsPanel !== 'function') return;
    const tr = (lv, english) => uiLanguage === 'en' ? english : lv;
    const base = groupsPanel;
    const created = r => +r.created || +r.published?.at || +r.published?.start || 0;
    const ended = r => typeof r.closed === 'number' ? r.closed : (() => { const p = r.id === workspace.activeId && !standalone ? publicTask : r.published; const w = p && windowOf(p); return w?.end || +p?.at || created(r); })();
    const stable = (list, key) => list.map((r, i) => [r, i]).sort((a, b) => (key(b[0]) - key(a[0])) || (a[1] - b[1])).map(([r]) => r);
    groupsPanel = cardId => {
        const rows = [], real = groupRow;
        let html;
        try { groupRow = r => { rows.push(r); return `<!--route-row:${rows.length - 1}-->`; }; html = base(cardId); } finally { groupRow = real; }
        // A card made inside an activity is that group's session itself: it is shown as the group, not as «no groups yet».
        const own = workspace.tasks[cardId];
        if (!rows.length && toolOwnSession(own)) {
            if (toolSessionWaits(own)) rows.push(own);
            html = html.replace(/<p class="muted mt">(?:(?!<\/p>)[\s\S])*<\/p>(?=\s*(?:<section|<div class="grp-add))/, rows.length ? '<div class="grp-list mt"></div>'
                : `<p class="muted mt">${tr('Šī nodarbība ir augstāk. Citu grupu šai kartītei vēl nav.', 'This session is shown above. The card has no other groups yet.')}</p>`);
        }
        html = toolGivePanel(html, cardId);
        if (!rows.length) return html;
        const remote = r => typeof routeGroupRemote === 'function' && !!routeGroupRemote(r);
        // V5.12.14: active/ready sessions by kind; all ended ones in one archive → «Klātienes» / «Attālinātās» → list.
        const isEnded = r => groupPhase(r) === 'ended';
        const block = (title, list, kind) => {
            const open = stable(list.filter(r => !isEnded(r)), created);
            if (!list.length) return '';
            return `<div class="grp-block" data-grp-kind="${kind}"><h3 class="grp-block-h">${title} <span class="muted">· ${open.length}</span></h3>` +
                (open.length ? open.map(r => real(r)).join('') : `<p class="muted">${tr('Nav aktīvu vai sagatavotu nodarbību.', 'No active or prepared sessions.')}</p>`) + `</div>`;
        };
        const person = rows.filter(r => !remote(r)), far = rows.filter(remote);
        const archived = (title, list, kind) => {
            const done = stable(list.filter(isEnded), ended);
            if (!done.length) return '';
            return `<details class="grp-ended grp-ended-kind" data-filter-group data-grp-kind="${kind}"${done.some(r => r.id === workspace.activeId) ? ' open' : ''}><summary>${title} · ${done.length}</summary>${done.map(r => real(r)).join('')}</details>`;
        };
        const allDone = rows.filter(isEnded);
        const archive = allDone.length ? `<details class="grp-ended grp-archive" data-filter-group${allDone.some(r => r.id === workspace.activeId) ? ' open' : ''}><summary>${tr('Beigušās nodarbības (arhīvs)', 'Ended sessions (archive)')} · ${allDone.length}</summary>` +
            `<div class="grp-archive-body">${archived(tr('Klātienes nodarbības', 'In-person sessions'), person, 'person')}${archived(tr('Attālinātās nodarbības', 'Remote sessions'), far, 'remote')}</div></details>` : '';
        const lists = `<div class="grp-list mt">` + block(tr('Klātienes nodarbības', 'In-person sessions'), person, 'person') +
            block(tr('Attālinātās nodarbības', 'Remote sessions'), far, 'remote') + archive + `</div>`;
        return html.replace(/<div class="grp-list mt">(?:<!--route-row:\d+-->)*<\/div>/, lists);
    };
});

// V5.12.9: the assignment page opened from RouteMaster for an activity's group shows that group's session (unfolded if
// it has ended) with its top under the header — no manual scrolling to find it.
addEventListener('DOMContentLoaded', () => {
    if (!toolCards || !toolContext || new URLSearchParams(location.search).get('view') !== 'qr') return;
    let tries = 0;
    const find = () => {
        const id = workspace?.activeId, row = id && document.querySelector(`[data-grp-row="${CSS.escape(id)}"]`);
        if (row && !document.querySelector('#startup:not([hidden])')?.checkVisibility?.()) return window.routeFocus?.mark ? window.routeFocus.mark(row, true) : row.scrollIntoView({block:'start'});
        if (++tries < 60) setTimeout(find, 100);
    };
    setTimeout(find, 0);
});

// V5.12.10 results: one tally (precise / within tolerance / imprecise / errors / empty) in the RouteCheck review, and a
// 5-character result code next to every result QR. The code carries exactly the result QR text (encrypted for the
// participant's own device, server kind 'result': 30 min, read once), so entering it shows the same summary as scanning.
addEventListener('DOMContentLoaded', () => {
    if (toolCards || typeof encodeFeedback !== 'function') return;
    const en = () => uiLanguage === 'en', tr = (lv, english) => en() ? english : lv;
    const made = new Map();   // submission id + revision → {code, expires} | {pending} | {error}
    const activity = () => toolActivity();
    const remoteSub = s => !!s && (s.remote === 1 || s.remote === true || activity()?.remote === true);
    const keyOf = s => s.id + ':' + (s.returnRevision || 0);
    async function make(s, focus = false) {
        const key = keyOf(s);
        made.set(key, { pending: true }); paint();
        try {
            const text = await encodeFeedback(feedbackTaskId(s), s.id, { ...feedbackData(s), exp: now() + FB_MINUTES * 60000 });
            const code = await shortCodePut(text, 'result');
            made.set(key, { code, expires: Date.now() + Math.min(FB_MINUTES * 60000, SHORT_CODE.ttlMs) });
        } catch (e) { made.set(key, { error: String(e?.message || e) }); }
        paint();
        if (focus) requestAnimationFrame(() => { const el = document.querySelector('#route-rcode'); if (el) window.routeFocus?.mark ? window.routeFocus.mark(el, true) : el.scrollIntoView({ block: 'center' }); });
    }
    const time = ms => new Date(ms).toLocaleTimeString(en() ? 'en-GB' : 'lv-LV', { hour: '2-digit', minute: '2-digit' });
    function tally(holder, s) {
        const box = holder.querySelector('.tally');
        if (!box || typeof assess !== 'function') return;
        const r = assess(s), x = toolTallyExtra(r), bad = Math.max(0, r.bad - x.imp - x.empty);
        const html = `<span class="chip ok">${r.ok} ${tr('precīzi', 'exact')}</span><span class="chip warn">${r.near} ${tr('pielaidē', 'within tolerance')}</span>` +
            `<span class="chip imp" data-tooltip="${tr('Ārpus pielaides', 'Outside tolerance')}">${x.imp} ${tr('neprecīzi', 'imprecise')}</span><span class="chip bad">${bad} ${tr('kļūdas', 'errors')}</span>` +
            `<span class="chip empty">${x.empty} ${tr('neaizpildīti', 'empty')}</span>`;
        if (box.dataset.v51210 !== html) { box.dataset.v51210 = html; box.innerHTML = html; }
    }
    function paint() {
        if (typeof page === 'undefined') return;
        // Result presentation: the short code button right under the QR (the baseline «shortGive» action makes it).
        if (page === 'feedbackPresent') {
            const qr = document.querySelector('.pv-feedback .pv-info .pv-feedback-hint')?.parentElement;
            const want = fbShow?.code && typeof shortCodeGive === 'function' ? shortCodeGive('result') : '';
            let slot = qr?.querySelector('.route-rcode');
            if (qr && want) {
                if (!slot) { slot = document.createElement('div'); slot.className = 'route-rcode'; qr.querySelector('.pv-feedback-hint').after(slot); }
                if (slot.dataset.html !== want) { slot.dataset.html = want; slot.innerHTML = want; }
            } else slot?.remove();
            return;
        }
        const detail = page === 'review' ? document.querySelector('#subDetail') : null;
        const s = detail ? subs[active] : null;
        let box = document.querySelector('#route-rcode');
        if (!s) { box?.remove(); return; }
        tally(detail, s);
        if (remoteSub(s) || !feedbackTaskId(s)) { box?.remove(); return; }
        const holder = detail.querySelector('.rs-detail-actions') || detail.querySelector('.tally');
        if (!holder) { box?.remove(); return; }
        if (window.toolResultCodeAuto && window.toolResultCodeAuto === s.id) { window.toolResultCodeAuto = ''; if (!made.get(keyOf(s))) { make(s, true); return; } }
        const st = made.get(keyOf(s)) || {}, live = st.code && st.expires > Date.now();
        const html = `<h3>${tr('Rezultāta kods', 'Result code')}</h3>` + (live
            ? `<div class="short-code" aria-live="polite"><span class="muted">${tr('Īsais kods', 'Short code')}</span><b class="mono">${E(st.code)}</b><span class="muted">${tr(`Dalībnieks to ievada savā ierīcē: «Ievadīt rezultāta kodu». Derīgs līdz ${time(st.expires)}, vienu reizi.`, `The participant enters it on their device: “Enter result code”. Valid until ${time(st.expires)}, once.`)}</span></div>
               <div class="row mt-s"><button type="button" class="sm ghost" data-rcode-make>${tr('Jauns kods', 'New code')}</button></div>`
            : st.pending ? `<p class="muted">${tr('Sagatavo kodu…', 'Preparing the code…')}</p>`
            : `<p class="muted">${tr('Ja QR nevar noskenēt, izveidojiet 5 zīmju kodu. Dalībnieks to ievada tajā pašā ierīcē, kurā pildīja darbu, un redz tādu pašu kopsavilkumu kā pēc rezultāta QR.', 'If the QR cannot be scanned, create a 5-character code. The participant enters it on the device used for the work and sees the same summary as with the result QR.')}</p>
               <div class="row mt-s"><button type="button" data-rcode-make>${tr('Izveidot rezultāta kodu', 'Create result code')}</button></div>${st.error ? `<p class="bad small">${E(st.error)}</p>` : ''}`);
        if (!box) {
            box = document.createElement('section'); box.id = 'route-rcode'; box.className = 'remote-give route-rcode-box mt no-print';
            box.addEventListener('click', e => { if (e.target.closest('[data-rcode-make]') && page === 'review' && subs[active]) make(subs[active]); });
        }
        if (box.previousElementSibling !== holder) holder.after(box);
        if (box.dataset.key !== keyOf(s) || box.dataset.html !== html) { box.dataset.key = keyOf(s); box.dataset.html = html; box.innerHTML = html; }
    }
    new MutationObserver(() => requestAnimationFrame(paint)).observe(document.body, { childList: true, subtree: true });
    setInterval(() => { if (typeof page !== 'undefined' && page === 'review') paint(); }, 30000);
});

// V5.12.15 in-person group block: the same «Rezultātu pieejamība dalībniekiem» block (no server action: the result is
// given with the QR or a short code; the end of the session time does not give it out).
addEventListener('DOMContentLoaded', () => {
    if (!toolCards || typeof routeAvailability === 'undefined') return;
    const paint = () => {
        const main = document.querySelector('#main');
        const on = !!main && typeof page !== 'undefined' && page === 'qr' && !presentMode && !!publicTask && !publicTask.rm && !!assignmentLink;
        let box = document.querySelector('#route-avail-person');
        const holder = on ? main.querySelector('.grp-qr') || main.querySelector('section.card > .qr')?.parentElement : null;
        if (!holder) { box?.remove(); return; }
        const html = routeAvailability.block(routeAvailability.rules({ remote: false }), toolAvailState(publicTask.id));
        if (!box) { box = document.createElement('section'); box.id = 'route-avail-person'; box.className = 'route-avail'; box.dataset.avail = 'person'; }
        if (box.parentElement !== holder) holder.append(box);
        if (box.dataset.html !== html) { box.dataset.html = html; box.innerHTML = html; }
    };
    new MutationObserver(() => requestAnimationFrame(paint)).observe(document.body, { childList: true, subtree: true });
});

// The licence (apps/licence/licence.js): a new card, a new session and a first publication ask it. An already issued task, its time,
// received work, grading and copies never do. The last wrapper, so the question comes before anything is prepared or sent.
addEventListener('DOMContentLoaded', () => setTimeout(() => {
    if (!toolCards || !window.routeLicence || typeof publish !== 'function') return;
    const refused = () => Error(routeLicence.words()[1]), basePublish = publish, baseStart = startSession, baseRender = render;
    // RouteCards always keeps one empty card ready. Filling it in is a new card too, so without a licence its editor does not open.
    const bare = list => JSON.stringify(list.map(leg => ({ ...leg, id: '' }))), untouched = r => !!r && !r.cardTemplate && !r.routeContext && !r.publicTask && bare(r.refs) === bare([blankLeg(), blankLeg(), blankLeg()]);
    render = (...args) => {
        if (['editor', 'settings'].includes(page) && !publicTask && !previewMode && !routeLicence.allows('card.new') && untouched(activeRecord())) { page = 'tasks'; toolAskCard(); }
        return baseRender(...args);
    };
    publish = async (...args) => { if (!publicTask && !previewMode && !routeLicence.may('card.issue')) throw refused(); return await basePublish(...args); };
    startSession = async (...args) => { if (!publicTask && !routeLicence.may('card.issue')) throw refused(); return await baseStart(...args); };
}));
if (toolCards) document.addEventListener('click', event => {
    const target = event.target.closest?.('[data-a="newTask"],[data-a="dupTask"],[data-a="newGroup"],[data-a="nextGroup"]');
    if (target && window.routeLicence && !routeLicence.may('card.new')) { event.preventDefault(); event.stopImmediatePropagation(); }
}, true);
