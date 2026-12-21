// Neiestatīts limits atstāj attiecīgo darbību bez ierobežojuma.
const fieldLimit = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
let fieldUsage = {};

function answerLocation(k, j, t) {
    return k === 'pt' ? pointField(j, t) : [k, j];
}
function answerUsageKey(k, j, t) {
    const [field, leg] = answerLocation(k, j, t);
    return isCoordinateField(field)
        ? 'point:' + ptNames(t.n, t.pts)[leg + Number(field === 'to')]
        : field + ':' + leg;
}
const fieldSeconds = value => fieldLimit(value) !== null && value <= 60 ? value : null;
const fieldVisibilityMs = (key, t = task()) => (fieldSeconds(t[key]) ?? 2) * 1000;
const hasFieldLimits = t => fieldLimit(t.revealLimit) !== null || fieldLimit(t.editLimit) !== null ||
    fieldSeconds(t.fieldTypingSeconds) !== null || fieldSeconds(t.fieldRevealSeconds) !== null;
function limitedAnswer(k, j, t = task()) {
    const [field] = answerLocation(k, j, t);
    return !t.given[field] && hasFieldLimits(t);
}
function answerAllowance(k, j, t = task()) {
    const key = answerUsageKey(k, j, t);
    const { reveals = 0, edits = 0, approved = false, restricted = false, rejected = '' } = fieldUsage[key] || {};
    const remaining = (limit, used) => fieldLimit(limit) === null ? Infinity : Math.max(0, limit - used);
    const filled = String(cellGet(k, j, t)).trim() !== '';
    return { key, filled, reveals, edits, approved, rejected, mayReveal: remaining(t.revealLimit, reveals),
        mayEdit: approved ? 1 : restricted || rejected ? 0 : filled || edits ? remaining(t.editLimit, edits) : Infinity };
}
function adoptFieldUsage(saved) {
    for (const [key, usage] of Object.entries(saved || {})) {
        const previous = fieldUsage[key];
        const revision = fieldLimit(usage?.revision) ?? 0;
        if (previous && ((previous.revision ?? 0) > revision || (revision && previous.revision === revision))) continue;
        fieldUsage[key] = {
            revision,
            reveals: Math.max(fieldLimit(usage?.reveals) ?? 0, previous?.reveals ?? 0),
            edits: Math.max(fieldLimit(usage?.edits) ?? 0, previous?.edits ?? 0),
            approved: usage?.approved === true,
            restricted: usage?.restricted === true,
            permit: typeof usage?.permit === 'string' ? usage.permit : '',
            rejected: typeof usage?.rejected === 'string' ? usage.rejected : ''
        };
    }
}
function updateFieldUsage(key, changes) {
    const old = fieldUsage[key];
    fieldUsage[key] = { ...old, ...changes, revision: (old?.revision ?? 0) + 1 };
}
function grantFieldEdit(key, incidentId) {
    if (typeof key === 'string' && key && fieldUsage[key]?.permit !== incidentId) {
        updateFieldUsage(key, { approved: true, permit: incidentId });
    }
}
function syncFieldUsage() {
    if (!standalone || previewMode) return;
    try {
        const saved = JSON.parse(routeStudentStorage.getItem(draftKey()) || 'null');
        if (saved?.attempt !== attempt || receiptRevision(saved.returnRevision) < returnRevision) return;
        // Iegūst jaunāko vērtību un skaitītājus arī tad, ja storage notikums vēl nav pienācis.
        if (Array.isArray(saved.answers) && saved.answers.length === task().n) answers = saved.answers;
        adoptFieldUsage(saved.fieldUsage);
    } catch { }
}
function withFieldAction(action) {
    const currentAttempt = attempt, taskId = task().id;
    const run = () => {
        if (attempt !== currentAttempt || page !== 'student' || task().id !== taskId ||
            !['form', 'preview'].includes(subview) || lockedUntil > Date.now() ||
            studentReviewDue() || submitting || (standalone && !previewMode && (readCompletion(taskId) || activeStudentLock(taskId)))) return;
        syncFieldUsage();
        return action();
    };
    return standalone && !previewMode && navigator.locks?.request
        ? navigator.locks.request('routemaster:routewrite:v1:fields:' + currentAttempt, run)
        : run();
}
const answerRevealDuration = t => hasFieldLimits(t) ? fieldVisibilityMs('fieldRevealSeconds', t) : 3000;
function consumeReveal(k, j) {
    const t = task();
    if (t.given[answerLocation(k, j, t)[0]]) return;
    const { key, filled, reveals, mayReveal } = answerAllowance(k, j, t);
    if (!filled || !mayReveal || !answerRevealDuration(t)) return;
    if (Number.isFinite(mayReveal)) {
        updateFieldUsage(key, { reveals: reveals + 1 });
        refreshResume(true);
    }
    return { value: cellGet(k, j, t), remaining: Number.isFinite(mayReveal) ? mayReveal - 1 : Infinity };
}
function comparableAnswer(field, value) {
    const text = value.normalize().trim().replace(/\s+/g, ' ');
    if (field === 'angle' || field === 'distance') {
        const number = Number(text.replace(',', '.'));
        return field === 'angle' ? number % 360 : number;
    }
    return text.toLocaleLowerCase('lv');
}
function commitLimitedAnswer(k, j, raw) {
    const t = task();
    if (!limitedAnswer(k, j, t) || subview !== 'form' || timeUp()) return;
    const { key, filled, edits, approved, rejected, mayEdit } = answerAllowance(k, j, t);
    if (!mayEdit) return { locked: true };
    const [field, leg] = answerLocation(k, j, t);
    const value = sanitizeField(field, raw);
    if (!value.trim()) return;
    const error = fieldError(field, value, t);
    if (error) return { error };
    const previous = rejected || String(cellGet(k, j, t));
    if (previous && comparableAnswer(field, value) === comparableAnswer(field, previous)) {
        if (t.blockSameField === false) return { saved: true };
        cellSet(k, j, '');
        updateFieldUsage(key, { rejected: previous, restricted: true, approved: false });
        events.push({ time: dt(), type: 'Atkārtota tā pati lauka vērtība', pos: seg(leg, t.n, t.pts) });
        refreshResume(true);
        return { rejected: true };
    }
    cellSet(k, j, value);
    noteFieldEdit();
    if (approved || filled && Number.isFinite(mayEdit)) {
        updateFieldUsage(key, { edits: edits + 1, approved: false, rejected: '' });
    }
    refreshResume(true);
    return { saved: true };
}

// 6.18: lauku atvēršana pēc kārtas bez labošanas (iespējami ekrānuzņēmumi). Ieslēdz nodarbību vadītājs (QR `rw: 1`).
// Ja vienas minūtes laikā tiek atvērti REVEAL_RUN dažādi lauki un starplaikā nekas netiek labots, žurnālā tiek pierakstīts pārkāpums.
const REVEAL_RUN = 3, REVEAL_WINDOW_MS = 60000;
let revealRun = [];
function noteReveal(key, pos, t = task()) {
    // Gala kartītes pārskatā pirms iesniegšanas lauku pārbaudīšana pēc kārtas ir godīga — tur neuzskaita.
    if (t?.rw !== 1 || subview === 'preview') return false;
    const n = Date.now();
    revealRun = revealRun.filter(x => n - x.at <= REVEAL_WINDOW_MS && x.key !== key);
    revealRun.push({ key, at: n, pos });
    if (revealRun.length < REVEAL_RUN) return false;
    events.push({ time: dt(), type: 'Lauki atvērti pēc kārtas bez labošanas (iespējams ekrānuzņēmums) — ' + revealRun.map(x => x.pos).join(', ') });
    revealRun = [];
    try { saveDraft(); } catch { }
    return true;
}
function noteFieldEdit() { revealRun = []; }

