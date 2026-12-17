const toolCards = document.documentElement.dataset.tool === 'cards';
const toolContext = routeSuite.context();
const toolViews = new Set([
    'home', 'transfer', 'data', 'move', 'about', 'prefs', 'privacy', 'help', 'menu', 'workspace',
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
    return action === 'page' ? toolViews.has(value) || value === 'account' : !toolSpecificActions[toolCards ? 'cards' : 'check'].has(action);
}

function toolNavigation(groups) {
    const labels = new Map(groups.flatMap(([, items]) => items).map(item => [item[0], item]));
    const items = ids => ids.map(id => id === 'transfer' && toolCards
        ? ['transfer', 'scan', uiLanguage === 'en' ? 'Scan requests' : 'Skenēt pieprasījumus']
        : labels.get(id)).filter(Boolean);
    return [
        [APP.name, items(toolCards ? ['home', 'tasks', 'editor', 'settings', 'qr', 'student', 'transfer', 'incidents', 'permissions'] : ['home', 'transfer', 'review'])],
        [uiText('Vispārīgi'), items(['data', 'move', 'prefs', 'help', 'about'])]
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
        ? btn(uiText('Rediģēt kartīti'), 'page', 'editor', 'primary') + btn(uiText('Visi uzdevumi'), 'page', 'tasks') + btn(uiText('Uzdevuma QR'), 'page', 'qr')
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
        ? groupSessions(cardRootId(activeRecord())).slice(0, 5).map(record => `<li>${E(sessionLabel(record))} · ${sessionStatus(record)}</li>`)
        : subs.slice(-5).reverse().map(record => `<li>${E(record.name)} · ${assess(record).pct}%</li>`);
    const recentTitle = toolCards ? (uiLanguage === 'en' ? 'Groups for this card' : 'Šīs kartītes grupas')
        : (uiLanguage === 'en' ? 'Recent results for this assignment' : 'Uzdevuma jaunākie rezultāti');
    const empty = toolCards ? (uiLanguage === 'en' ? 'No groups added to this card yet.' : 'Šai kartītei vēl nav pievienotu grupu.')
        : (uiLanguage === 'en' ? 'No submissions for this assignment yet.' : 'Šim uzdevumam vēl nav iesniegumu.');
    return header(APP.name, description) + summary + `<section class="card"><h2>${E(title)}</h2><div class="row mt">${actions}</div></section>` +
        `<section class="card"><h2>${recentTitle}</h2>${recent.length ? '<ul>' + recent.join('') + '</ul>' : '<p class="muted">' + empty + '</p>'}</section>`;
}

function toolContextBar() {
    if (standalone || previewMode || presentWin || presentMode || page === 'feedbackPresent') return '';
    const back = toolContext ? routeFamily.url('RouteMaster', toolContext, workspace.activeId) : '';
    const master = back ? routeSuite.read('master') : null;
    const contextLabel = master ? [master.activities.find(item => item.id === toolContext.activity)?.name,
        master.groups.find(item => item.id === toolContext.group)?.name].filter(Boolean).join(' · ') : '';
    const returnLink = contextLabel ? `<span><strong>${E(contextLabel)}</strong></span>` : '';
    const packetActions = toolCards && publicTask && ['home', 'qr', 'settings'].includes(page)
        ? (toolContext
            ? `<a class="button" href="${E(routeFamily.url('RouteCheck', toolContext, workspace.activeId))}">RouteCheck ${icon('arrow')}</a>`
            : btn(uiLanguage === 'en' ? 'Open in RouteCheck' : 'Nodot RouteCheck', 'toolReview', '', 'primary')) +
            btn(uiLanguage === 'en' ? 'Download review file' : 'Lejupielādēt pārbaudes failu', 'toolReviewFile')
        : '';
    return returnLink || packetActions
        ? `<div class="card row no-print">${returnLink}${packetActions}</div>`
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
    if (toolContext) routeSuite.write('assignment:' + routeSuite.suffix(toolContext) + ':' + record.id, { task: record.id, title: record.title });
    const target = new URL('../routecheck/', location.href);
    if (toolContext) target.search = new URLSearchParams(toolContext);
    if (routeFamily.returnView()) target.searchParams.set('return', routeFamily.returnView());
    target.searchParams.set('review', key);
    location.assign(target);
}

function toolPrepareManagedPublication() {
    if (!toolCards || !toolContext || previewMode || presentWin || standalone) return;
    if (!routeSuite.isRegistered(toolContext)) throw Error(uiText('Aktivitāte vai grupa nav pieejama.'));
    const record = activeRecord();
    const bound = record.routeContext;
    if (bound && routeSuite.suffix(bound) !== routeSuite.suffix(toolContext)) {
        throw Error(uiLanguage === 'en' ? 'Open the group assigned to this card.' : 'Atver šai kartītei piesaistīto aktivitātes grupu.');
    }
    const groupName = routeSuite.read('master').groups.find(item => item.id === toolContext.group)?.name;
    if (!groupName) throw Error(uiLanguage === 'en' ? 'Group unavailable.' : 'Grupa nav pieejama.');
    if (publicTask && !bound && publicTask.group !== groupName.slice(0, 60)) {
        throw Error(uiLanguage === 'en' ? 'Create a group session for this card first.' : 'Vispirms izveido kartītei šīs grupas nodarbību.');
    }
    if (!publicTask) group = groupName.slice(0, 60);
    record.routeContext = toolContext;
}

function toolAfterSave() {
    if (!toolContext || storageError || !routeSuite.isRegistered(toolContext)) return;
    const context = routeSuite.suffix(toolContext), record = activeRecord();
    if (!record) return;
    const suffix = context + ':' + record.id;
    if (!toolCards) {
        toolSendResults();
        return;
    }
    if (routeSuite.suffix(record.routeContext) !== context) return;
    const previous = routeSuite.read('assignment:' + suffix);
    if (previous || publicTask) {
        const summary = { count: Array.isArray(record.incidents) ? record.incidents.length : 0 };
        const summaryKey = 'incidents:' + suffix;
        if (JSON.stringify(routeSuite.read(summaryKey)) !== JSON.stringify(summary)) routeSuite.write(summaryKey, summary);
    }
    if (!publicTask) {
        if (previous && !previous.inactive) {
            const { learner, ...history } = previous;
            routeSuite.remove('managed-review:' + suffix);
            routeSuite.write('assignment:' + suffix, { ...history, inactive: true });
        }
        return;
    }
    if (!record.keys?.encPriv) return;
    const learner = assignmentLink ? new URL(assignmentLink, location.href).hash : previous?.learner;
    const assignment = { task: record.id, title: record.title, publication: publicTask.id,
        ...(/^#task=[\w-]+$/.test(learner || '') ? { learner } : {}) };
    const reviewKey = 'managed-review:' + suffix;
    if (previous?.publication !== assignment.publication ||
        (previous.learner !== assignment.learner && routeSuite.read(reviewKey))) {
        routeSuite.write(reviewKey, toolReviewRecord());
    }
    if (JSON.stringify(previous) !== JSON.stringify(assignment)) routeSuite.write('assignment:' + suffix, assignment);
}

async function toolLoadManagedReview(taskId) {
    const context = routeSuite.suffix(toolContext);
    if (toolCards || !routeSuite.isRegistered(toolContext)) return false;
    const assignment = routeSuite.read('assignment:' + context + ':' + taskId);
    if (assignment?.task !== taskId || !assignment.publication || assignment.inactive) return false;
    if (localStorage.getItem(WS_KEY) !== lastSaved) await loadWorkspace();
    const saved = workspace.tasks[taskId];
    const key = 'managed-review:' + context + ':' + taskId;
    if (saved?.published?.id === assignment.publication && (await encKeyFor(saved))?.enc) {
        routeSuite.remove(key);
        return true;
    }
    const record = routeSuite.read(key);
    if (record?.id !== taskId || record.published?.id !== assignment.publication ||
        routeSuite.suffix(record.routeContext) !== context || !(await importTaskKeys(record.keys, record.published))?.enc) return false;
    if (saved?.published && (saved.published.id !== record.published.id || saved.published.ek !== record.published.ek)) {
        throw Error(uiLanguage === 'en' ? 'The task key differs from the saved copy.' : 'Uzdevuma atslēga atšķiras no saglabātās kopijas.');
    }
    await mergeTasks({ [taskId]: record });
    if (storageError) throw Error(storageError);
    routeSuite.remove(key);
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

async function toolStart() {
    if (previewMode || presentWin || feedbackPresent) return;
    const url = new URL(location.href);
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
    if (toolContext && !taskId) {
        taskId = toolCards
            ? routeSuite.read('managed-draft:' + routeSuite.suffix(toolContext))
            : routeSuite.assignments(toolContext).at(-1)?.task;
    }
    if (!toolCards && toolContext && taskId &&
        !routeSuite.read('assignment:' + routeSuite.suffix(toolContext) + ':' + taskId)) {
        throw Error(uiLanguage === 'en' ? 'This assignment is not linked to the selected activity group.' : 'Uzdevums nav piesaistīts atvērtajai aktivitātes grupai.');
    }
    if (toolContext && toolCards && !workspace.tasks[taskId] && !url.searchParams.has('task')) {
        await createTask();
        toolPrepareManagedPublication();
        saveWorkspace();
        taskId = workspace.activeId;
        routeSuite.write('managed-draft:' + routeSuite.suffix(toolContext), taskId);
        url.searchParams.set('task', taskId);
        history.replaceState(null, '', url.href);
        page = 'editor';
    }
    if (taskId && !toolCards && toolContext && await toolLoadManagedReview(taskId)) page = 'transfer';
    if (taskId && workspace.tasks[taskId]) {
        await activate(taskId);
        if (toolCards && toolContext && publicTask &&
            routeSuite.read('assignment:' + routeSuite.suffix(toolContext) + ':' + taskId)?.task === taskId) {
            toolPrepareManagedPublication();
            saveWorkspace();
        }
        if (toolCards && ['retake', 'student', 'transfer', 'incidents'].includes(url.searchParams.get('view'))) page = url.searchParams.get('view');
        if (!toolCards && url.searchParams.get('view') === 'review') page = 'review';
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
        if (!scanOv && (page === 'home' || page === 'transfer')) render();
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
    if (toolCards || !toolContext) return;
    const suffix = routeSuite.suffix(toolContext);
    const assignment = routeSuite.read('assignment:' + suffix + ':' + workspace.activeId);
    if (!assignment || assignment.task !== workspace.activeId || assignment.publication !== publicTask?.id) return;
    const results = subs.map(submission => {
        const value = assess(submission);
        return { id: submission.id, revision: receiptRevision(submission.returnRevision), name: submission.name, points: value.points, maximum: value.total, percent: value.pct };
    });
    const key = 'results:' + suffix + ':' + assignment.task;
    const delivery = { task: assignment.task, results };
    const previous = routeSuite.read(key);
    if (!subs.length && previous?.results?.length && !toolResultsWritten.has(key)) return;
    if (JSON.stringify(previous) !== JSON.stringify(delivery)) routeSuite.write(key, delivery);
    toolResultsWritten.add(key);
}

const toolResultsWritten = new Set();

function toolPacketAllowed(packet) {
    const request = packet.kind === 'incident' || packet.kind === 'receipt_return';
    if (request === toolCards) return;
    const target = request ? 'RouteCards' : 'RouteCheck';
    throw Error(uiLanguage === 'en' ? 'Open this QR in ' + target + '.' : 'Atver šo QR rīkā ' + target + '.');
}
