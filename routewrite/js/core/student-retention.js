// Pēc iesniegšanas pārlūkā paliek šifrētais QR. Slēgta uzdevuma atzīmei nav darba satura.
const STUDENT_REVIEW_MS = 3 * 60000, STUDENT_QR_MS = 10 * 60000;
const COMPLETION_PREFIX = 'routemaster:routewrite:v1:completion:';
const completionKey = id => COMPLETION_PREFIX + id;
const unsavedCompletions = new Map();
let completionView = null, reviewUntil = 0, returnEditWindow = false, returnRevision = 0, receiptReturnOpen = false, submitting = false, autoSubmitFailed = false, reviewSealed = false;

function writeCompletion(record) {
    try {
        routeStudentStorage.setItem(completionKey(record.id), JSON.stringify(record));
        unsavedCompletions.delete(record.id);
    } catch { unsavedCompletions.set(record.id, record); }
}
function readCompletion(id) {
    if (!id) return null;
    let record = unsavedCompletions.get(id);
    if (!record) try { record = JSON.parse(routeStudentStorage.getItem(completionKey(id)) || 'null'); } catch { }
    if (record?.id !== id) return null;
    if (record.closed) return record;
    if (!Number.isFinite(record.expiresAt) || record.expiresAt <= Date.now()) {
        const wasResult = !!record.resultHash;
        record = { id, closed: true };
        writeCompletion(record);
        logDiagnostic(wasResult ? 'result' : 'work', wasResult ? 'expired' : 'receipt_expired', { taskId: id });
    }
    return record;
}
function completionIds() {
    const ids = new Set(unsavedCompletions.keys());
    try {
        for (let i = 0; i < routeStudentStorage.length; i++) {
            const key = routeStudentStorage.key(i);
            if (key?.startsWith(COMPLETION_PREFIX)) ids.add(key.slice(COMPLETION_PREFIX.length));
        }
    } catch { }
    return [...ids];
}
function storedStudentLock(id) {
    try { return JSON.parse(routeStudentStorage.getItem('routemaster:routewrite:v1:lock:' + id) || 'null'); } catch { return null; }
}
function activeStudentLock(id) {
    const lock = storedStudentLock(id);
    return !!lock?.incident && lock.lockedUntil > Date.now();
}
function deleteCompletedDraft(id) {
    try {
        routeStudentStorage.removeItem('routemaster:routewrite:v1:draft:' + id);
        if (!activeStudentLock(id)) routeStudentStorage.removeItem('routemaster:routewrite:v1:lock:' + id);
    } catch { }
}
function rememberCompletion(id) {
    try { routeStudentStorage.setItem(LAST_STUDENT_TASK, completionKey(id)); } catch { }
}
function lastStudentCompletion() {
    try {
        const last = routeStudentStorage.getItem(LAST_STUDENT_TASK);
        if (last?.startsWith(COMPLETION_PREFIX)) return readCompletion(last.slice(COMPLETION_PREFIX.length));
    } catch { }
    return null;
}
function migrateStudentCompletions() {
    const keys = [];
    try {
        for (let i = 0; i < routeStudentStorage.length; i++) {
            const key = routeStudentStorage.key(i);
            if (key?.startsWith('routemaster:routewrite:v1:draft:')) keys.push(key);
        }
        for (const key of keys) {
            const id = key.slice('routemaster:routewrite:v1:draft:'.length);
            if (activeStudentLock(id)) continue;
            if (!readCompletion(id)) {
                let draft;
                try { draft = JSON.parse(routeStudentStorage.getItem(key) || 'null'); } catch { continue; }
                if (!draft?.packetLink) continue;
                const expiresAt = Math.min(Date.now(), +draft.saved || +draft.at || 0) + STUDENT_QR_MS;
                writeCompletion(expiresAt > Date.now() ? { id, attempt: draft.attempt, packetLink: draft.packetLink, expiresAt } : { id, closed: true });
            }
            if (routeStudentStorage.getItem(LAST_STUDENT_TASK) === key) rememberCompletion(id);
            deleteCompletedDraft(id);
        }
    } catch { }
}
function clearStudentWorkMemory() {
    answers = []; fieldUsage = {}; events = []; actReset(); attempt = ''; taskHash = ''; publicTask = null; packetLink = ''; qrText = '';
    name = ''; studentGroup = ''; studentSchool = ''; studentIns = ''; insOther = false;
    startedAt = 0; timeExtra = 0; resumedAttempt = ''; lastStartedAttempt = ''; leaveCount = 0;
    if (lockedUntil <= Date.now()) {
        lockedUntil = 0; lockStart = 0; incident = null; incidentLink = ''; unlockCode = '';
        violationCount = 0; stopAlarm();
    }
    reviewUntil = 0; returnEditWindow = false; returnRevision = 0; receiptReturnOpen = false; autoSubmitFailed = false; reviewSealed = false; submitAsk = false; whoOpen = false;
    tutorialDone = false; tutorialHelp = false; tutorialCoord = ''; tutorialAngle = ''; tutorialDistance = '';
    touched.clear(); visited.clear();
    clearCalcNudge();
    Object.assign(calc, { expr: '', last: null, err: '', mm: '', m: '', open: false });
    try { if (!instructorDevice()) routeStudentStorage.removeItem(CALC_KEY); } catch { }
    calcRender();
}
function showStudentReceipt(record) {
    deleteCompletedDraft(record.id);
    clearStudentWorkMemory();
    completionView = record;
    fbView = null; fbRouteHash = '';
    page = 'student'; standalone = true; subview = 'sent'; packetLink = record.packetLink;
    replaceRoute('#receipt=' + record.id);
}
function showEndedStudentTask() {
    clearStudentWorkMemory();
    closeScanOverlay(false);
    $('studentTransition')?.close?.();
    openStudentStart();
    notice = uiText('Šis uzdevums ir pabeigts. Atver jaunu uzdevumu.');
    noticeTone = '';
}
async function openStudentCompletion(record) {
    if (record.closed) showEndedStudentTask();
    else if (record.resultHash) {
        await openFeedback(record.resultHash);
        page = 'result'; standalone = true;
        replaceRoute(record.resultHash);
    } else showStudentReceipt(record);
}
function refreshStudentCompletion() {
    if (!standalone || previewMode || lockedUntil > Date.now()) return false;
    if (completionView && (page === 'student' || page === 'result')) {
        const record = readCompletion(completionView.id);
        if (!record || record.closed || (page === 'student' && record.resultHash)) {
            showEndedStudentTask();
            return true;
        }
    } else if (page === 'student' && publicTask?.id) {
        const record = readCompletion(publicTask.id);
        if (!record) return false;
        if (record.closed || record.resultHash) showEndedStudentTask();
        else showStudentReceipt(record);
        return true;
    }
    return false;
}
function finaliseStudentSubmission(t, submittedAttempt, encrypted, returnInfo, expiresAt = Date.now() + STUDENT_QR_MS) {
    const record = readCompletion(t.id) || { id: t.id, attempt: submittedAttempt, packetLink: encrypted, expiresAt, ...(returnRevision ? { returnRevision } : {}),
        ...(returnInfo ? { returnInfo } : {}) };
    writeCompletion(record);
    rememberCompletion(t.id);
    deleteCompletedDraft(t.id);
    if (unsavedCompletions.has(t.id)) writeCompletion(record);
    if (record.closed || record.resultHash) showEndedStudentTask();
    else showStudentReceipt(record);
}
function expiredStudentResult() {
    const error = Error(uiText('Kopsavilkuma piekļuves laiks ir beidzies.'));
    error.name = 'ExpiredStudentResult';
    return error;
}
function retainStudentFeedback(receipt, hash) {
    const current = readCompletion(receipt.id);
    if (!current || current.closed || current.attempt !== receipt.attempt || receiptRevision(current.returnRevision) !== receiptRevision(receipt.returnRevision) || (!current.resultHash && current.packetLink !== receipt.packetLink)) {
        throw expiredStudentResult();
    }
    const record = { id: current.id, attempt: current.attempt, resultHash: hash, ...(current.returnRevision ? { returnRevision: current.returnRevision } : {}),
        expiresAt: current.resultHash ? current.expiresAt : Date.now() + STUDENT_QR_MS };
    writeCompletion(record);
    rememberCompletion(record.id);
    deleteCompletedDraft(record.id);
    clearStudentWorkMemory();
    completionView = record;
    standalone = true;
    page = 'result';
}
function startStudentReview() {
    if (standalone && !previewMode && !reviewUntil && lockedUntil <= Date.now()) {
        reviewSealed = false;
        reviewUntil = Date.now() + STUDENT_REVIEW_MS;
        try {
            const draft = JSON.parse(routeStudentStorage.getItem(draftKey()) || 'null');
            if (draft?.attempt === attempt && draft.reviewUntil > 0) reviewUntil = Math.min(reviewUntil, draft.reviewUntil);
        } catch { }
    }
}
const studentReviewDue = () => standalone && !previewMode && reviewUntil > 0 && Date.now() >= reviewUntil;
function tickStudentReview() {
    if (!studentReviewDue() || subview === 'sent' || lockedUntil > Date.now() || submitting || autoSubmitFailed) return;
    subview = 'preview';
    if (whoError()) {
        if (!reviewSealed) { reviewSealed = true; render(); }
        return;
    }
    reviewSealed = true;
    return submit().catch(err => {
        autoSubmitFailed = true;
        notice = err.message; noticeTone = 'bad';
        render();
    });
}
function retentionTimer(id, expiresAt) {
    return `<span class="timer" id="${id}" role="timer" aria-live="off">${fmtTime((expiresAt - Date.now()) / 1000)}</span>`;
}
function updateRetentionTimers() {
    for (const [id, deadline] of [['reviewTimer', reviewUntil], ['receiptTimer', completionView?.expiresAt], ['resultTimer', completionView?.expiresAt]]) {
        const node = $(id);
        if (deadline && node) node.textContent = fmtTime((deadline - Date.now()) / 1000);
    }
}

