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
    return header(APP.name, description) + `<section class="card"><h2>${E(title)}</h2><div class="row mt">${actions}</div></section>`;
}

function toolContextBar() {
    if (standalone || previewMode || presentWin || presentMode || page === 'feedbackPresent') return '';
    const back = toolContext ? '../#activities/' + toolContext.activity + '/' + toolContext.group : '';
    const master = back ? routeSuite.read('master') : null;
    const contextLabel = master ? [master.activities.find(item => item.id === toolContext.activity)?.name,
        master.groups.find(item => item.id === toolContext.group)?.name].filter(Boolean).join(' · ') : '';
    const returnLink = back ? `<span><strong>${E(contextLabel)}</strong> <a href="${back}">${uiLanguage === 'en' ? 'Back to activity in RouteMaster' : 'Atpakaļ uz aktivitāti RouteMaster'}</a></span>` : '';
    const packetActions = toolCards && publicTask && ['home', 'qr', 'settings'].includes(page)
        ? btn(uiLanguage === 'en' ? 'Open in RouteCheck' : 'Nodot RouteCheck', 'toolReview', '', 'primary') +
            btn(uiLanguage === 'en' ? 'Download review file' : 'Lejupielādēt pārbaudes failu', 'toolReviewFile')
        : '';
    const resultsAction = !toolCards && toolContext && page === 'review' && subs.length
        ? btn(uiLanguage === 'en' ? 'Send results to activity' : 'Nosūtīt rezultātus aktivitātei', 'toolResults', '', 'primary')
        : '';
    return returnLink || packetActions || resultsAction
        ? `<div class="card row no-print">${returnLink}${packetActions}${resultsAction}</div>`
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
    target.searchParams.set('review', key);
    location.assign(target);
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
    const taskId = routeSuite.id(url.searchParams.get('task'));
    if (taskId && workspace.tasks[taskId]) {
        await activate(taskId);
        if (toolCards && url.searchParams.get('view') === 'retake') page = 'retake';
        if (!toolCards && url.searchParams.get('view') === 'review') page = 'review';
    }
}

function toolReviewReturn() {
    const url = new URL('../routecheck/', location.href);
    if (toolContext) url.search = new URLSearchParams(toolContext);
    url.searchParams.set('task', workspace.activeId);
    url.searchParams.set('view', 'review');
    return `<a href="${E(url.href)}">${uiText('Atpakaļ uz rezultātiem')}</a>`;
}

function toolSendResults() {
    if (toolCards || !toolContext) return;
    const suffix = routeSuite.suffix(toolContext);
    const assignment = routeSuite.read('assignment:' + suffix + ':' + workspace.activeId);
    if (!assignment || assignment.task !== workspace.activeId) {
        throw Error(uiLanguage === 'en' ? 'Open the assigned card from this activity.' : 'Atver šai aktivitātei piesaistīto kartīti.');
    }
    const results = subs.map(submission => {
        const value = assess(submission);
        return { id: submission.id, revision: receiptRevision(submission.returnRevision), name: submission.name, points: value.points, maximum: value.total, percent: value.pct };
    });
    routeSuite.write('results:' + suffix + ':' + assignment.task, { task: assignment.task, results });
    notice = uiLanguage === 'en' ? 'Results sent to RouteMaster.' : 'Rezultāti nosūtīti uz RouteMaster.';
}

function toolPacketAllowed(packet) {
    const request = packet.kind === 'incident' || packet.kind === 'receipt_return';
    if (request === toolCards) return;
    const target = request ? 'RouteCards' : 'RouteCheck';
    throw Error(uiLanguage === 'en' ? 'Open this QR in ' + target + '.' : 'Atver šo QR rīkā ' + target + '.');
}
