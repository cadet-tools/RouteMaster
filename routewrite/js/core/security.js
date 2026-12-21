async function openUnlockLink() { try {
    const raw = extract(location.hash, 'unlock'), [p, sig] = raw.split('.');
    if (!p || !sig) {
        logDiagnostic('unlock', 'invalid_code');
        throw Error('Nederīgs atbloķēšanas QR.');
    }
    const data = decodeObj(p);
    if (data.reopen) {
        const receipt = readCompletion(data.task);
        if (!receipt?.returnInfo) throw Error(uiText('Šis iesniegums vairs nav atverams labošanai.'));
        await reopenReceipt(raw, receipt);
        render();
        return;
    }
    if (!incident || !publicTask || publicTask.id !== data.task) {
        const x = JSON.parse(routeStudentStorage.getItem('routemaster:routewrite:v1:lock:' + data.task) || 'null');
        if (!x || !x.publicTask || x.publicTask.id !== data.task || !x.incident || x.lockedUntil <= Date.now()) {
            logDiagnostic('unlock', 'no_saved_lock');
            throw Error('Šajā pārlūkā nav atbilstoša bloķēta darba.');
        }
        publicTask = x.publicTask;
        standalone = true;
        page = 'student';
        restoreLock();
    }
    if (!standalone) {
        standalone = true;
        page = 'student';
    }
    await verifyUnlock(raw);
    taskHash = '#task=' + encodeObj(publicTask);
    routeStudentStorage.remember(taskHash, routeStudentStorage.scope());
    replaceRoute(taskHash);
    saveDraft(true);
    render();
}
catch (e) {
    notice = e.message;
    if (completionView?.packetLink) { replaceRoute('#receipt=' + completionView.id); noticeTone = 'bad'; render(); return; }
    if (!incident) {
        standalone = true;
        page = 'unlockError';
    }
    render();
} }
window.addEventListener('storage', async (e) => { if (standalone && page === 'student' && incident && lockedUntil > Date.now() && routeStudentStorage.eventKey(e.key) === lockKey() && e.newValue) {
    try {
        const x = JSON.parse(e.newValue);
        if (x.resumed && x.attempt === attempt && x.unlockProof) {
            await verifyUnlock(x.unlockProof, { persist: false });
            render();
        }
    }
    catch { }
} });
function lockKey() { return 'routemaster:routewrite:v1:lock:' + task().id; }
function persistLock() { if (previewMode || (standalone && readCompletion(task().id) && !activeStudentLock(task().id))) return; try {
    if (hasFieldLimits(task())) syncFieldUsage();
    routeStudentStorage.setItem(lockKey(), JSON.stringify({ lockedUntil, incident, incidentLink, name, studentGroup, studentSchool, studentIns, insOther, attempt, answers, step, events, tutorialDone, subview, startedAt, timeExtra, lockStart, timeUpLogged, leaveCount, hiddenAt, reviewUntil, returnEditWindow, returnRevision, fieldUsage, activity, publicTask: task().ek ? task() : null }));
}
catch { } }
function persistResume(token) { if (standalone && readCompletion(task().id)) return; try {
    let key = lockKey(), old = JSON.parse(routeStudentStorage.getItem(key) || '{}');
    routeStudentStorage.setItem(key, JSON.stringify({ lockedUntil: 0, incident: null, incidentLink: '', name, studentGroup, studentSchool, studentIns, insOther, attempt, answers, step, events, tutorialDone, subview, startedAt, timeExtra, lockStart, timeUpLogged, leaveCount, hiddenAt, reviewUntil, returnEditWindow, returnRevision, fieldUsage, activity, publicTask: task(), resumed: true, unlockProof: token || old.unlockProof || '' }));
}
catch { } }
function refreshResume(fieldChanged = false) {
    saveDraft(fieldChanged);
    if (standalone && resumedAttempt === attempt && attempt && lockedUntil === 0 && subview !== 'sent') persistResume();
}
// Izglītojamā melnraksts: atbildes pārdzīvo lapas pārlādi vai nejaušu aizvēršanu.
let draftSavedAt = 0, adoptingDraft = false;
const draftKey = () => 'routemaster:routewrite:v1:draft:' + task().id;
const LAST_STUDENT_TASK = 'routemaster:routewrite:v1:student-task';
function rememberStudentTask() { if (!previewMode) try { routeStudentStorage.setItem(LAST_STUDENT_TASK, draftKey()); } catch { } }
function latestStudentDraft() {
    try {
        const key = routeStudentStorage.getItem(LAST_STUDENT_TASK);
        const draft = key?.startsWith('routemaster:routewrite:v1:draft:') && JSON.parse(routeStudentStorage.getItem(key) || 'null');
        if (draft?.th && draft.attempt) return draft;
    } catch { }
    return studentDrafts()[0];
}
function studentDraftSnapshot() {
    const tut = tutorialDone ? null : {
        step: tutorialStep, ex: coordEx, g: game.stage + Number(game.busy), got: game.got || 0,
        agree: tutorialAgree, calcOpened: tutorialCalcOpened, angle: tutorialAngle, distance: tutorialDistance,
        coord: tutorialCoord, choice: tutorialChoice, found: game.found, inX: game.inX, inY: game.inY, pt: game.pt
    };
    return {
        attempt, name, studentGroup, studentSchool, studentIns, insOther, answers, step, fillMode, colIdx,
        th: taskHash, at: Date.now(), events, tutorialDone, subview: subview === 'tutorial' ? tutorialReturn : subview,
        packetLink, startedAt, timeExtra, lockStart, timeUpLogged, leaveCount, hiddenAt, tut, saved: Date.now(),
        workStarted: lastStartedAttempt === attempt, reviewUntil, returnEditWindow, returnRevision, fieldUsage, activity
    };
}
function hasNewerStudentDraft() {
    try {
        const saved = JSON.parse(routeStudentStorage.getItem(draftKey()) || 'null');
        return saved?.attempt === attempt && receiptRevision(saved.returnRevision) > returnRevision;
    } catch { return false; }
}
function saveDraft(fieldChanged = false) { if (adoptingDraft || previewMode || !standalone || page !== 'student' || !attempt || !task().ek ||
    (lockedUntil <= Date.now() && readCompletion(task().id)) || hasNewerStudentDraft()) return; try {
    if (!fieldChanged && hasFieldLimits(task())) syncFieldUsage();
    routeStudentStorage.setItem(draftKey(), JSON.stringify(studentDraftSnapshot())); draftSavedAt = Date.now();
    return true;
} catch { logDiagnostic('storage', 'save_failed', { taskId: publicTask?.id }); } }
function loadDraft() { if (!standalone) return; try {
    const x = JSON.parse(routeStudentStorage.getItem(draftKey()) || 'null');
    if (!x || !Array.isArray(x.answers) || x.answers.length !== task().n || typeof x.attempt !== 'string') return;
    logWorkDiagnostic('resumed');
    ({ attempt, answers } = x); fieldUsage = {}; adoptFieldUsage(x.fieldUsage); actAdopt(x.activity); name = String(x.name || ''); studentGroup = String(x.studentGroup ?? task().group ?? ''); step = Math.max(0, Math.min(task().n - 1, +x.step || 0));
    if (x.workStarted === true) lastStartedAttempt = attempt;
    reviewUntil = Number.isFinite(x.reviewUntil) ? x.reviewUntil : 0;
    returnEditWindow = x.returnEditWindow === true;
    returnRevision = receiptRevision(x.returnRevision);
    fillMode = x.fillMode === 'legs' ? 'legs' : 'card'; colIdx = Math.max(0, +x.colIdx || 0); studentSchool = String(x.studentSchool ?? task().school ?? '').trim().slice(0, 100); studentIns = String(x.studentIns || ''); insOther = !!x.insOther; startedAt = +x.startedAt || 0; timeExtra = +x.timeExtra || 0; lockStart = +x.lockStart || 0; timeUpLogged = !!x.timeUpLogged; leaveCount = +x.leaveCount || 0; hiddenAt = +x.hiddenAt || 0; events = Array.isArray(x.events) ? x.events : []; packetLink = typeof x.packetLink === 'string' ? x.packetLink : '';
    if (packetLink) { subview = 'sent'; tutorialDone = !!x.tutorialDone; }
    else if (x.tutorialDone) { tutorialDone = true; tutorialHelp = false; subview = x.subview === 'preview' ? 'preview' : 'form'; events.push({ time: dt(), type: 'Darbs atvērts no jauna; atbildes atjaunotas no ierīces' }); }
    // Pamācības vieta: izglītojamajam nav jāsāk no sākuma.
    if (!tutorialDone && Number.isInteger(x.tut?.step)) restoreTutorialDraft(x.tut);
    const filled = name || answers.some(a => Object.values(a).some(v => String(v || '').trim()));
    if (subview !== 'sent' && (filled || tutorialStep > 0)) { notice = uiText('Tavs darbs atjaunots šajā telefonā — turpini, kur paliki.'); noticeTone = ''; }
    // Vecajās versijās iziešanu ieskaitīja tikai pēc atgriešanās.
    if (hiddenAt && tutorialDone && subview !== 'sent') {
        hiddenAt = 0;
        const restoredAttempt = attempt;
        setTimeout(() => { if (attempt === restoredAttempt) countLeave(); }, 0);
    }
} catch { } }
function restoreTutorialDraft(tut) {
    tutorialStep = Math.max(0, Math.min(tutorialSteps().length - 1, tut.step));
    if (tut.ex && Number.isFinite(tut.ex.sx)) coordEx = tut.ex;
    resetGame();
    if (tut.g >= 1 && tut.g <= 4) {
        game.stage = tut.g; game.got = +tut.got || 0;
        game.found = !!tut.found && game.stage < 4;
        game.inX = String(tut.inX ?? '').slice(0, 3); game.inY = String(tut.inY ?? '').slice(0, 3);
    }
    if (Array.isArray(tut.pt) && tut.pt.length === 2 && tut.pt.every(Number.isFinite)) game.pt = tut.pt;
    tutorialAgree = !!tut.agree; tutorialCalcOpened = !!tut.calcOpened;
    tutorialAngle = String(tut.angle ?? '').slice(0, 16); tutorialDistance = String(tut.distance ?? '').slice(0, 16);
    tutorialCoord = String(tut.coord ?? '').slice(0, 8); tutorialChoice = String(tut.choice ?? '').slice(0, 16);
}
// Ja tas pats darbs atvērts vairākās cilnēs (piem., QR noskenēts vēlreiz), cilnes sinhronizējas,
// lai vecā cilne nepārraksta jaunākās atbildes.
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('storage', e => {
    if (!standalone || page !== 'student' || routeStudentStorage.eventKey(e.key) !== draftKey() || !e.newValue) return;
    try { const x = JSON.parse(e.newValue); if (x.attempt !== attempt || receiptRevision(x.returnRevision) < returnRevision || subview === 'sent' || !Array.isArray(x.answers) || x.answers.length !== task().n) return;
        ({ name, studentGroup, answers, step } = x); adoptFieldUsage(x.fieldUsage); studentSchool = String(x.studentSchool ?? task().school ?? '').trim().slice(0, 100); studentIns = String(x.studentIns || ''); insOther = !!x.insOther;
        if (receiptRevision(x.returnRevision) > returnRevision) {
            returnRevision = receiptRevision(x.returnRevision);
            returnEditWindow = x.returnEditWindow === true;
            reviewUntil = x.reviewUntil;
            autoSubmitFailed = false; reviewSealed = false; submitAsk = false;
            subview = x.subview === 'preview' ? 'preview' : 'form';
        }
        if (x.reviewUntil > 0) reviewUntil = reviewUntil ? Math.min(reviewUntil, x.reviewUntil) : x.reviewUntil;
        if (x.tutorialDone && !tutorialDone) { tutorialDone = true; subview = 'form'; } adoptingDraft = true; try { render(); } finally { adoptingDraft = false; } } catch { }
});
// Vai šis pārlūks ļauj saglabāt (privātais režīms vai iebūvēts lietotnes pārlūks var neļaut vai dzēst).
let storageOkCache;
function storageOk() { if (storageOkCache !== undefined) return storageOkCache; try { routeStudentStorage.setItem('routemaster:routewrite:v1:storage-test', '1'); routeStudentStorage.removeItem('routemaster:routewrite:v1:storage-test'); storageOkCache = true; } catch { storageOkCache = false; } return storageOkCache; }
const inAppBrowser = () => /FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok|Telegram|MicroMessenger|; wv\)/i.test(navigator.userAgent || '');
function askPersist() { try { navigator.storage?.persist?.().catch(() => { }); } catch { } }
function restoreLock() { if (previewMode) return; try {
    const raw = routeStudentStorage.getItem(lockKey());
    if (!raw)
        return;
    const x = JSON.parse(raw);
    if (x.lockedUntil <= Date.now() && !x.resumed) {
        routeStudentStorage.removeItem(lockKey());
        return;
    }
    ({ lockedUntil, incident, incidentLink, name, studentGroup, studentIns, insOther, attempt, answers, step, events, tutorialDone, subview } = x); studentIns = String(studentIns || ''); insOther = !!insOther; startedAt = +x.startedAt || startedAt; timeExtra = +x.timeExtra || 0; lockStart = +x.lockStart || 0; timeUpLogged = !!x.timeUpLogged; leaveCount = +x.leaveCount || leaveCount;
    studentSchool = String(x.studentSchool ?? studentSchool);
    if (x.activity) actAdopt(x.activity);
    if (Number.isFinite(x.reviewUntil)) reviewUntil = x.reviewUntil;
    returnEditWindow = x.returnEditWindow === true;
    returnRevision = receiptRevision(x.returnRevision);
    adoptFieldUsage(x.fieldUsage);
    if (x.resumed) {
        resumedAttempt = attempt;
        violationCount = 0;
        return;
    }
    violationCount = 1; setTimeout(startAlarm, 0);
    if (!incidentLink && incident && task().ek)
        encryptPacket(incident).then(l => { incidentLink = l; persistLock(); render(); }).catch(() => { });
}
catch { } }
function resetStudent() { if (lockedUntil > Date.now())
    return; completionView = null; fieldUsage = {}; reviewUntil = 0; returnEditWindow = false; returnRevision = 0; autoSubmitFailed = false; reviewSealed = false; resumedAttempt = ''; name = ''; studentGroup = String(task().group || '').slice(0, 60); studentSchool = String(task().school || '').slice(0, 100); studentIns = ''; insOther = false; attempt = id(); answers = empty(); step = 0; events = []; actReset(); violationCount = 0; lockedUntil = 0; unlockCode = ''; incident = null; incidentLink = ''; tutorialDone = false; subview = 'form'; packetLink = ''; startedAt = 0; timeExtra = 0; lockStart = 0; timeUpLogged = false; leaveCount = 0; hiddenAt = 0; workAway = false; touched = new Set(); visited = new Set(); startTutorial(); loadDraft(); restoreLock(); }
async function violation(kind, { forced = false, fieldKey } = {}) { if (lockedUntil > Date.now() || (standalone && readCompletion(task().id)) || (!forced && (page !== 'student' || !task().strict || subview === 'sent' || !tutorialDone)))
    return; events.push({ time: dt(), type: kind }); violationCount = 1; lockedUntil = Date.now() + 86400000; lockStart = Date.now(); unlockCode = ''; incidentLink = ''; incident = { kind: 'incident', incidentId: id(), id: attempt, task: task().id, name: name.trim(), group: studentGroup.trim(), ...(studentSchool.trim() ? { school: studentSchool.trim() } : {}), type: kind, time: dt(), until: lockedUntil, pos: seg(step, task().n), view: subview, ...(fieldKey ? { fieldKey } : {}) }; notice = ''; persistLock(); startAlarm(); render(); try {
    logWorkDiagnostic('incident_locked');
    // Nodarbību vadītāja testa skats nepublicētam uzdevumam: bloķējums bez QR (atbloķē ar pogu „Atbloķēt testu”).
    if (!task().ek) { if (standalone) throw Error('Nav uzdevuma atslēgas.'); return; }
    incidentLink = await encryptPacket(incident);
    persistLock();
    saveDraft();
    render();
    if (standalone && !previewMode) logWorkDiagnostic('incident_ready', task(), { ref: await diagnosticRef(extract(incidentLink, 'submit')) });
}
catch (err) {
    logWorkDiagnostic('incident_error');
    noticeTone = 'bad'; notice = uiText('Incidenta QR neizdevās izveidot. Spied „Izveidot QR vēlreiz” vai vērsies pie nodarbību vadītāja.');
    render();
} }
for (const event of ['copy', 'cut', 'paste', 'contextmenu', 'dragstart'])
    document.addEventListener(event, e => { if (page === 'student' && task().strict && subview !== 'sent') {
        e.preventDefault();
        if (['copy', 'cut', 'paste'].includes(event))
            violation('Bloķēts ' + ({ copy: 'kopēšanas', cut: 'izgriešanas', paste: 'ielīmēšanas' }[event]) + ' mēģinājums');
    } }, true);
const guarding = () => !languageReloading && !canSkipPractice && page === 'student' && task().strict && subview !== 'sent' &&
    tutorialDone && !submitting && lockedUntil <= Date.now() && phaseOf(task()) !== 'before' && !timeUp() && !studentReviewDue() &&
    !(standalone && readCompletion(task().id));
let lastBlurLog = 0;
const infoEvent = type => { if (Date.now() - lastBlurLog < 15000) return; lastBlurLog = Date.now(); events.push({ time: dt(), type }); saveDraft(); };
document.addEventListener('keydown', e => {
    if (page === 'student' && task().strict && subview !== 'sent' && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') { e.preventDefault(); violation('Drukāšanas īsceļš'); }
    // Datora ekrānuzņēmuma īsceļi (Windows: Win+Shift+S, macOS: Cmd+Shift+3/4/5). Ne visos datoros pārlūks tos saņem.
    if (guarding() && e.shiftKey && e.metaKey && ['s', '3', '4', '5'].includes(e.key.toLowerCase())) { $('blackout').hidden = false; violation('Ekrānuzņēmuma īsceļš'); }
    if (e.key === 'Enter' && e.target.dataset?.a === 'detail') e.target.click();
});
document.addEventListener('keyup', e => { if (guarding() && e.key === 'PrintScreen') { $('blackout').hidden = false; violation('Ekrānuzņēmuma taustiņš'); } });
// Saskaita vienu iziešanu, ja pārlūks par to ziņo ar vairākiem notikumiem.
const leaveLimit = () => task().leaves || 0;
let workAway = false;
function countLeave() {
    if (!guarding()) return;
    const lim = leaveLimit();
    if (!lim) { infoEvent('Darba lapa vairs nav aktīva (informatīvi)'); return; }
    leaveCount++;
    if (leaveCount >= lim) { violation(`Izgāja no darba lapas ${leaveCount} reizes`); return; }
    events.push({ time: dt(), type: `Izgāja no darba lapas (${leaveCount}. reize no ${lim})` });
    noticeTone = 'warn'; notice = uiText`Tu izgāji no darba lapas: ${leaveCount}. reize no ${lim}. Pēc ${lim}. reizes darbs tiks apturēts.`;
    saveDraft(); render();
}
function markWorkAway() {
    if (page !== 'student' || !task().strict || subview === 'sent') return;
    $('blackout').hidden = false;
    if (workAway || !guarding()) return;
    workAway = true;
    countLeave();
}
function markWorkReturned() {
    if (document.hidden || document.hasFocus?.() === false) return;
    workAway = false;
    $('blackout').hidden = true;
    keepAwake();
}
document.addEventListener('visibilitychange', () => {
    if (document.hidden) { markWorkAway(); saveDraft(); }
    else markWorkReturned();
});
window.addEventListener('pagehide', () => { markWorkAway(); saveDraft(); });
window.addEventListener('pageshow', markWorkReturned);
// Ekrāns darba laikā paliek ieslēgts, lai automātiska ekrāna izslēgšanās netiktu ieskaitīta kā iziešana.
let wakeLock = null;
function keepAwake() { try { if (guarding() && navigator.wakeLock && !wakeLock) navigator.wakeLock.request('screen').then(l => { wakeLock = l; l.addEventListener?.('release', () => { wakeLock = null; }); }).catch(() => { }); } catch { } }
// iPhone/Android „atpakaļ” žests darba laikā neizved no lapas.
let backGuard = false;
function armBackGuard() { if (backGuard || !standalone || !guarding()) return; try { history.pushState({ rc: 1 }, ''); backGuard = true; } catch { } }
window.addEventListener('popstate', () => {
    if (!backGuard) return; backGuard = false;
    if (guarding()) { armBackGuard(); noticeTone = 'warn'; notice = uiText('Darba laikā atpakaļ iet nevar. Ja vajag, izmanto pogas „Iepriekšējais” un „Pārskatīt kartīti”.'); render(); }
});
function confirmWorkExit(e) {
    if (languageReloading || !standalone || page !== 'student' || !tutorialDone || subview === 'sent' ||
        phaseOf(task()) === 'before' || timeUp()) return;
    saveDraft();
    e.preventDefault();
    e.returnValue = true;
}
window.addEventListener('beforeunload', confirmWorkExit);
window.addEventListener('blur', () => {
    hideFieldValues();
    if (guarding()) markWorkAway();
});
// Darbu nevar turpināt, līdz lapa atkal ir redzama un logam ir fokuss.
document.addEventListener('beforeinput', event => {
    if (guarding() && (workAway || document.hidden || document.hasFocus?.() === false)) event.preventDefault();
}, true);
window.addEventListener('focus', markWorkReturned);
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && guarding()) infoEvent('Iziets no pilnekrāna (informatīvi)'); });
window.addEventListener('beforeprint', () => { if (page === 'student' && task().strict) { $('blackout').hidden = false; violation('Drukāšanas mēģinājums'); } });
window.addEventListener('afterprint', () => $('blackout').hidden = true);

// ---------- Cita izglītojamā iesnieguma QR izglītojamā ierīcē (6.10) ----------
// Ja šajā pārlūkā ir izglītojamā darbs (melnraksts) un nav nodarbību vadītāja darba vides ar atslēgām, iesnieguma saite (#submit=)
// nozīmē, ka izglītojamais atvēra cita (vai sava) darba QR. Darba laikā (6.11) — incidents: ierīce bloķēta, atbloķē tikai nodarbību vadītāja QR.
// Ārpus darba laika (iesniegts, laiks beidzies, cita diena) — tikai brīdinājums, nekas netiek bloķēts.
let taskHash = '', foreignWarn = false;
const SESSION_OPEN_MS = 3 * 3600000;
function hasStudentWork(d, t) {
    return !!(d.tutorialDone && d.startedAt) ||
        (Array.isArray(d.answers) && d.answers.some(a => fields.some(([k]) => !t.given?.[k] && String(a?.[k] ?? '').trim())));
}
// Vai šis melnraksts ir notiekošs darbs: nav iesniegts un uzdevuma laiks nav beidzies (bez laika — 3 h no sākuma/pēdējās darbības).
function draftActive(d, t, at = now()) {
    if (!d || d.packetLink || d.subview === 'sent') return false;
    const w = windowOf(t); if (w) return at < w.end + (+d.timeExtra || 0);
    const from = Math.max(+d.startedAt || 0, +d.at || 0); return !!from && at - from < SESSION_OPEN_MS;
}
function studentDrafts() {
    const out = []; try { for (let i = 0; i < routeStudentStorage.length; i++) { const k = routeStudentStorage.key(i); if (!k?.startsWith('routemaster:routewrite:v1:draft:')) continue; try { const x = JSON.parse(routeStudentStorage.getItem(k)); if (x?.th && x.attempt) out.push(x); } catch { } } } catch { }
    return out.sort((a, b) => (b.at || 0) - (a.at || 0));
}
function instructorDevice() { try { const w = JSON.parse(routeStudentStorage.getItem(WS_KEY) || 'null'); return !!w && Object.values(w.tasks || {}).some(r => r?.keys); } catch { return false; } }
// Atgriež true, ja šī ir izglītojamā ierīce un iesniegums apstrādāts (bloķēts vai paziņots).
async function foreignSubmission(value) {
    if (instructorDevice()) return false;
    const tok = String(value).match(/submit=([A-Za-z0-9_-]+)/)?.[1] || '';
    const d = latestStudentDraft();
    if (!d) {
        const receipt = lastStudentCompletion();
        if (!receipt) return false;
        if (tok && receipt.packetLink && extract(receipt.packetLink, 'submit') === tok) showStudentReceipt(receipt);
        else showEndedStudentTask();
        return true;
    }
    let t; try { t = await unpackObj(extract(d.th, 'task')); } catch { return false; }
    publicTask = t; standalone = true; page = 'student'; taskHash = d.th;
    try { history.replaceState(null, '', location.pathname + location.search + d.th); } catch { }
    loadDraft(); restoreLock();
    if (tok && String(d.packetLink || '').includes(tok)) { subview = 'sent'; notice = uiText('Tas ir tavs iesniegums — parādi QR nodarbību vadītājam.'); return true; }
    if (!draftActive(d, t)) { foreignWarn = true; return true; }
    await violation('Atvērts cita izglītojamā iesnieguma QR kods (darba laikā)', { forced: true });
    return true;
}

