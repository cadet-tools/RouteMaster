// Saglabā tikai atļautos notikumu kodus un tehniskās atsauces, atsevišķi no rezerves kopijām.
const DIAGNOSTIC_LOG_KEY = workspaceStorageKey('routemaster:test-instructor:v1:diagnostics:v1');
const DEVELOPER_MODE_KEY = 'routemaster:test-instructor:v1:developer-mode';
const DIAGNOSTIC_LIMIT = 1000;
const DIAGNOSTIC_OUTCOMES = {
    task: ['created', 'group_created', 'opened', 'published', 'publish_blocked', 'unpublished', 'session_scheduled', 'edited', 'card_cleared', 'answers_cleared', 'leg_added', 'leg_deleted', 'deleted'],
    work: ['opened', 'open_error', 'resumed', 'tutorial_completed', 'started', 'time_ended', 'preview_opened', 'incident_locked', 'incident_ready', 'incident_error', 'submission_ready', 'submission_error', 'receipt_expired', 'reopened_for_edit', 'new_task_requested'],
    copy: ['created', 'backup_exported', 'backup_imported', 'backup_error', 'record_added', 'record_merged', 'keys_restored'],
    share: ['card_created', 'session_created', 'card_opened', 'session_opened', 'session_merged', 'session_timing_unchanged', 'open_error'],
    transfer: ['device_created', 'results_created', 'device_opened', 'device_merged', 'results_opened', 'expired', 'open_error'],
    submission: ['received', 'updated', 'duplicate', 'pending', 'pending_duplicate', 'pending_retry', 'pending_exported', 'other_instructor', 'other_accepted', 'other_declined', 'incident_received', 'incident_duplicate', 'invalid', 'read_error', 'deleted', 'incident_deleted'],
    scanner: ['opened', 'started', 'closed', 'interrupted', 'image_error', 'already_seen', 'already_declined', 'other_declined', 'camera_unavailable'],
    result: ['presentation_opened', 'opened', 'open_error', 'expired', 'csv_exported'],
    storage: ['workspace_cleared', 'pending_cleared', 'save_failed'],
    permission: ['received', 'duplicate', 'issued', 'deleted'],
    unlock: ['signed', 'no_signing_key', 'no_active_lock', 'no_saved_lock', 'invalid_code', 'invalid_signature', 'wrong_task', 'wrong_attempt', 'wrong_incident', 'expired', 'unlocked', 'camera_unavailable']
};
const diagnosticId = /^[A-Za-z0-9_-]{12}$/;
const diagnosticRefPattern = /^[A-Za-z0-9_-]{16}$/;
const diagnosticRepeats = new Set(['pending', 'pending_duplicate', 'already_seen', 'already_declined', 'camera_unavailable', 'save_failed']);
function diagnosticDetails({ cardId, sourceCardId, taskId, ref, keys, mode, version } = {}) {
    const clean = {};
    if (typeof cardId === 'string' && diagnosticId.test(cardId)) clean.cardId = cardId;
    if (typeof sourceCardId === 'string' && diagnosticId.test(sourceCardId)) clean.sourceCardId = sourceCardId;
    if (typeof taskId === 'string' && diagnosticId.test(taskId)) clean.taskId = taskId;
    if (typeof ref === 'string' && diagnosticRefPattern.test(ref)) clean.ref = ref;
    if (['both', 'decrypt_only', 'sign_only', 'none'].includes(keys)) clean.keys = keys;
    if (['instructor', 'task', 'unlock', 'result'].includes(mode)) clean.mode = mode;
    if (typeof version === 'string' && /^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(version)) clean.version = version;
    return clean;
}
async function diagnosticRef(encrypted) {
    if (typeof encrypted !== 'string' || !encrypted) return;
    try {
        const digest = await crypto.subtle.digest('SHA-256', enc.encode(encrypted));
        return b64(new Uint8Array(digest, 0, 12));
    } catch { }
}
function diagnosticKeyState({ enc, sign }) {
    return enc ? (sign ? 'both' : 'decrypt_only') : sign ? 'sign_only' : 'none';
}
function logCardDiagnostic(event, outcome, record = activeRecord(), details) {
    logDiagnostic(event, outcome, { cardId: record?.id, taskId: record?.published?.id, ...details });
}
function logWorkDiagnostic(outcome, t = publicTask, details) {
    if (standalone) logDiagnostic('work', outcome, { taskId: t?.id, ...details });
}

let developerMode = false, aboutTaps = 0;
let diagnosticEntries = [], diagnosticMemoryOnly = false;
try { developerMode = localStorage.getItem(DEVELOPER_MODE_KEY) === '1'; } catch { }

function setDeveloperMode(enabled) {
    developerMode = enabled;
    aboutTaps = 0;
    try {
        if (enabled) localStorage.setItem(DEVELOPER_MODE_KEY, '1');
        else localStorage.removeItem(DEVELOPER_MODE_KEY);
    } catch { }
}
function tapAbout() {
    if (developerMode || ++aboutTaps < 5) return false;
    setDeveloperMode(true);
    return true;
}
function knownDiagnostic(event, outcome) {
    return typeof event === 'string' && Object.hasOwn(DIAGNOSTIC_OUTCOMES, event) &&
        DIAGNOSTIC_OUTCOMES[event].includes(outcome);
}
function readDiagnostics() {
    if (diagnosticMemoryOnly) return diagnosticEntries;
    let raw;
    try { raw = localStorage.getItem(DIAGNOSTIC_LOG_KEY); } catch { diagnosticMemoryOnly = true; return diagnosticEntries; }
    let entries;
    try { entries = JSON.parse(raw); } catch { return []; }
    if (!Array.isArray(entries)) return [];
    return entries.slice(-DIAGNOSTIC_LIMIT).filter(x => x && knownDiagnostic(x.event, x.outcome) &&
        Number.isSafeInteger(x.at) && x.at >= 0 && x.at <= 8.64e15)
        .map(({ at, event, outcome, ...details }) => ({ at, event, outcome, ...diagnosticDetails(details) }));
}
function logDiagnostic(event, outcome, details) {
    if (previewMode || presentWin || !knownDiagnostic(event, outcome)) return;
    const fields = diagnosticDetails({ ...details, version: VERSION });
    const entries = readDiagnostics(), at = Date.now(), last = entries.at(-1);
    // Vienu un to pašu skenera ziņojumu kamera var atkārtot vairākos kadros.
    if (diagnosticRepeats.has(outcome) && last?.event === event && last.outcome === outcome &&
        at >= last.at && at - last.at < 5000 && JSON.stringify(diagnosticDetails(last)) === JSON.stringify(fields)) return;
    diagnosticEntries = [...entries, { at, event, outcome, ...fields }].slice(-DIAGNOSTIC_LIMIT);
    if (!diagnosticMemoryOnly) {
        try { localStorage.setItem(DIAGNOSTIC_LOG_KEY, JSON.stringify(diagnosticEntries)); }
        catch { diagnosticMemoryOnly = true; }
    }
}
function diagnosticsJSON(snapshot) {
    return JSON.stringify({
        format: 'routecheck-diagnostics',
        v: snapshot ? 3 : 2,
        appVersion: VERSION,
        exportedAt: new Date().toISOString(),
        ...(snapshot && { snapshot }),
        events: readDiagnostics().map(({ at, ...entry }) => ({ time: new Date(at).toISOString(), ...entry }))
    }, null, 2);
}
