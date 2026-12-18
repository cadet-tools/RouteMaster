function isNum(v, max = Infinity) { v = String(v ?? '').trim(); if (!/^\d+(?:[.,]\d+)?$/.test(v)) return false; const n = Number(v.replace(',', '.')); return Number.isFinite(n) && n >= 0 && n <= max; }
// Pārbauda nodarbību vadītāja pareizās atbildes pirms publicēšanas.
function validateRefs() {
    autoGraded();
    if (!fields.some(([k]) => graded[k])) throw Error('Ievadi vismaz vienu pareizo atbildi — vērtē tikai tos laukus, kas aizpildīti.');
    const digits = coordinateDigits(cfg.coordDigits);
    const has = v => String(v ?? '').trim() !== '';
    refs.forEach((r, i) => {
        const row = `${i + 1}. posms (${seg(i)}): `;
        for (const k of ['from', 'to']) if (has(r[k]) && !validCoordinate(String(r[k]), digits)) throw Error(row + uiText`koordinātēm jābūt tieši ${digits} cipariem.`);
        if (has(r.angle) && !isNum(r.angle, 360)) throw Error(row + 'direkcijas leņķim jābūt skaitlim 0–360.');
        if (has(r.distance) && !isNum(r.distance)) throw Error(row + 'attālumam jābūt skaitlim metros.');
    });
}
// Publicē aktīvo uzdevumu. Atkārtoti izsaucot, izmanto to pašu uzdevuma ID un atslēgas (jau izdalītie QR paliek derīgi).
// Publicēta uzdevuma iestatījumus (godīga izpilde, signāls, atkārtojums, iziešanas, laiks) var mainīt, kamēr nav sākts laiks un nav saņemts neviens darbs.
const publishedGroup = () => !!publicTask && !!activeRecord()?.cardId && !standalone && !previewMode;
const settingsLocked = () => !!publicTask && (publishedGroup() || subs.length > 0 || !!publicTask.start);
function syncPublic() {
    if (!publicTask || settingsLocked()) return;
    const d = draftTask(); Object.assign(publicTask, { sc: d.sc, ins: d.ins, graded: d.graded, strict: d.strict, rev: d.rev, calc: d.calc, paper: d.paper, revealLimit: d.revealLimit, editLimit: d.editLimit, fieldTypingSeconds: d.fieldTypingSeconds, fieldRevealSeconds: d.fieldRevealSeconds, blockSameField: d.blockSameField, alarm: d.alarm, leaves: d.leaves, limit: d.limit, title: d.title, group: d.group, school: d.school });
    assignmentLink = '';
}
async function publish(silent = false) {
    toolPrepareManagedPublication();
    if (activeRecord()?.cardTemplate) throw Error(uiText('Vispirms izveido grupas nodarbību.'));
    if (!crypto.subtle) throw Error('Šifrēšanai nepieciešams HTTPS savienojums.');
    const newPublication = !publicTask;
    if (newPublication && activeRecord()?.cardId && !group.trim()) throw Error(uiText('Norādi grupu.'));
    if (!publicTask) {
        validateRefs();
        if (!activeKeys) { activeKeys = await newTaskKeys(); keyCache.delete(workspace.activeId); }
        const k = await importTaskKeys(activeKeys);
        if (!k.enc || !k.sign || !activeKeys.encPub || !activeKeys.signPub) {
            logCardDiagnostic('task', 'publish_blocked', activeRecord(), { keys: diagnosticKeyState(k) });
            throw Error(uiText('Uzdevuma atslēgas ir nepilnīgas. Ielādē sākotnējo rezerves kopiju.'));
        }
        encPrivate = k.enc; signPrivate = k.sign;
        publicTask = { ...draftTask(), id: id(), ek: activeKeys.encPub, vk: activeKeys.signPub, published: Date.now() };
    }
    assignmentLink = link('task', await packObj(publicTask)); qrRender = true;
    saveWorkspace();
    if (newPublication) logCardDiagnostic('task', 'published', activeRecord(), { keys: 'both' });
    if (!silent) { page = 'qr'; render(); }
}
// Darba laiks sekundēs (bez bloķējuma laika) un nokavējums pēc limita.
function timing(t) {
    if (!startedAt) return {};
    const w = windowOf(t), from = w ? Math.max(startedAt, w.start) : startedAt;
    const sentAt = w ? now() : Date.now();
    const end = w ? w.end + timeExtra : t.limit ? from + t.limit * 60000 + timeExtra : sentAt;
    const dur = Math.max(0, Math.round((Math.min(sentAt, end) - from - timeExtra) / 1000));
    return { dur, limit: t.limit || 0, over: Math.max(0, Math.round((sentAt - end) / 1000)) };
}
// Sāk kopīgo laiku grupai: sākums — apaļā minūtē pēc sagatavošanās laika, beigas — pēc darba laika (pasaules pulkstenis).
async function startSession() {
    if (publishedGroup() && publicTask.start) throw Error(uiText('Šai nodarbībai laiks jau ir iestatīts.'));
    if (!publicTask) await publish(true);
    const lim = Math.max(0, Math.min(600, Math.round(+cfg.limit || 0)));
    if (!lim) throw Error('Vispirms iestati darba laiku (minūtes).');
    if (subs.length) throw Error('Šim uzdevumam jau ir saņemti darbi. Izmanto „Nākamā grupa”.');
    await syncClock();
    const prep = Math.max(0, Math.min(60, +cfg.prep || 0)) * 60000, start = Math.ceil((now() + prep) / 60000) * 60000;
    Object.assign(publicTask, { limit: lim, start, end: start + lim * 60000 });
    assignmentLink = link('task', await packObj(publicTask)); saveWorkspace();
    logCardDiagnostic('task', 'session_scheduled');
}
// Noņem QR (publicēšanu un laiku): kartīti var labot un publicēt no jauna. Saņemtie darbi paliek.
function unpublish() {
    if (!publicTask) return;
    if (publishedGroup()) throw Error(uiText('Publicētai nodarbībai QR nevar noņemt.'));
    const taskId = publicTask.id;
    publicTask = null; assignmentLink = ''; qrText = ''; qrRender = false; presentMode = false;
    saveWorkspace();
    logCardDiagnostic('task', 'unpublished', activeRecord(), { taskId });
}
// Sagatavotās grupas poga „Sākt” izveido un publicē nodarbību ar ieplānoto laiku.
async function planStart(i) {
    const template = workspace.tasks[cardRootId(activeRecord())];
    if (template?.cardTemplate && template.id !== workspace.activeId) await activate(template.id);
    const p = cfg.plan?.[i]; if (!p) return;
    if (!String(p.g || '').trim()) throw Error(uiText('Norādi grupu.'));
    validateRefs();
    const limits = {
        prep: Math.max(0, Math.min(60, Math.round(+p.prep || 0))),
        limit: Math.max(0, Math.min(600, Math.round(+p.limit || 0)))
    };
    const record = await createGroupSession(workspace.activeId, p.g.trim().slice(0, 60), String(p.school || '').trim().slice(0, 100), limits);
    const planned = workspace.tasks[record.cardId].cfg.plan?.[i];
    if (planned) planned.used = Date.now();
    if (limits.limit) await startSession(); else await publish(true);
    page = 'qr';
    notice = publicTask.start ? uiText('Laiks sākts. Darbs sāksies ') + clockTime(publicTask.start) + '.' : uiText('Nodarbības QR ir gatavs.');
}
async function nextGroup(groupName, schoolName = school, taskId = workspace.activeId) {
    const gname = String(groupName || '').trim().slice(0, 60);
    if (!gname) throw Error(uiText('Norādi grupu.'));
    await createGroupSession(taskId, gname, String(schoolName || '').trim().slice(0, 100));
    page = 'settings';
    notice = uiText('Nodarbība sagatavota. Pārbaudi iestatījumus un publicē QR.');
}
async function submit() {
    if (submitting || (standalone && !previewMode && (completionView || readCompletion(task().id)))) return;
    if (whoError()) throw Error(whoError());
    if (canSkipPractice) {
        name ||= uiText('Testa Izglītojamais'); studentGroup ||= uiText('Testa grupa'); studentSchool ||= uiText('Testa skola'); studentIns ||= uiText('Testa nodarbību vadītājs');
    }
    // Nodarbību vadītāja testa skats nepublicētam uzdevumam: uzreiz parāda testa rezultātu, uzdevumu nepublicē.
    if (!task().ek && !sampleSubmission()) { if (standalone) throw Error('Uzdevumam nav publiskās atslēgas.'); subview = 'testResult'; render(); return; }
    if (hasFieldLimits(task())) syncFieldUsage();
    let t = task(), data = { id: attempt, task: t.id, name: name.trim().slice(0, 120), group: studentGroup.trim().slice(0, 60), school: studentSchool.trim().slice(0, 100), ins: studentIns.trim().slice(0, 60), sent: dt(), ...(returnRevision ? { returnRevision } : {}), ...timing(t), leaves: leaveCount, a: answers.map(a => fields.map(([k]) => String(a[k] || '').slice(0, 200))), events, act: actPack(answers.length) };
    let packet, returnInfo;
    const draft = standalone && !previewMode && taskHash.startsWith('#task=') ? cp(studentDraftSnapshot()) : null;
    const expiresAt = Date.now() + STUDENT_QR_MS;
    submitting = true;
    if (standalone && !previewMode) render();
    try {
        packet = sampleSubmission() ? link('simwork', attempt) : await encryptPacket(data);
        if (draft) returnInfo = await prepareReceiptReturn(t, draft, expiresAt);
    }
    catch (e) { logWorkDiagnostic('submission_error', t); throw e; }
    finally { submitting = false; }
    if (lockedUntil > Date.now() || attempt !== data.id || task().id !== t.id) return;
    if (standalone && !previewMode) {
        if (receiptRevision(data.returnRevision) !== returnRevision || hasNewerStudentDraft()) return;
        if (activeStudentLock(t.id)) { restoreLock(); render(); return; }
        finaliseStudentSubmission(t, data.id, packet, returnInfo, expiresAt);
        render();
        logWorkDiagnostic('submission_ready', t, { ref: await diagnosticRef(extract(packet, 'submit')) });
        return;
    }
    packetLink = packet; qrText = packetLink; qrRender = true; subview = 'sent'; page = 'student';
    if (resumedAttempt === attempt) { try { localStorage.removeItem(lockKey()); } catch { } resumedAttempt = ''; }
    saveDraft(); render();
}
const cleanEvents = ev => (Array.isArray(ev) ? ev : []).slice(0, 200).map(e => ({ time: String(e?.time ?? '').slice(0, 40), type: String(e?.type ?? '').slice(0, 160) }));
// Importē iesniegumu vai incidentu. quiet=true: nepārslēdz lapu (sērijveida skenēšanai), atgriež rezultātu.
let submissionQueue = Promise.resolve();
function importSubmission(value, opts) {
    const result = submissionQueue.then(() => readSubmission(value, opts));
    submissionQueue = result.catch(() => {});
    return result;
}
function validSubmissionShape(payload, legs) {
    return typeof payload.id === 'string' && !!payload.id && Array.isArray(payload.a) &&
        payload.a.length === legs && payload.a.every(row =>
            Array.isArray(row) && row.length === fields.length && row.every(value => typeof value === 'string'));
}
function validIncidentShape(payload) {
    return typeof payload.incidentId === 'string' && typeof payload.id === 'string' &&
        typeof payload.type === 'string' && Number.isFinite(payload.until);
}
async function readSubmission(value, { quiet = false, acceptOther = false, scan = false, forwardedTask } = {}) {
    let token, hit, ref;
    try {
        token = extract(value, 'submit');
        if (looksLikePacket(token)) ref = await diagnosticRef(token);
        hit = await findPacketTask(token);
    } catch (e) { logDiagnostic('submission', 'read_error', { ref }); throw e; }
    if (forwardedTask && hit?.id !== forwardedTask) throw Error(uiText('Nederīgs uzdevuma kods.'));
    if (!hit) {
        if (!looksLikePacket(token)) {
            logDiagnostic('submission', 'invalid');
            throw Error('Šis kods ir bojāts vai nepilnīgs. Lūdz izglītojamajam parādīt QR vēlreiz.');
        }
        const added = keepPending(token);
        logDiagnostic('submission', added ? 'pending' : 'pending_duplicate', { ref });
        if (quiet) return { kind: added ? 'pending' : 'pendingDup' };
        notice = added ? uiText('Šajā ierīcē nav šī uzdevuma atslēgu. Kods saglabāts šifrēts pārsūtīšanai.') : uiText('Šis kods jau gaida pārsūtīšanu. Lai to apstrādātu šeit, ielādē uzdevumu ar atslēgām un noskenē vēlreiz.'); page = 'transfer'; render(); return;
    }
    const o = hit.o;
    if (toolOfferPacket(o, hit.id, token, !forwardedTask && (scan || !quiet))) return {kind:'forwarded'};
    if (hit.id !== workspace.activeId) await activate(hit.id);
    const audit = outcome => logDiagnostic('submission', outcome, { ref, cardId: hit.id, taskId: o.task });
    if (o.kind === 'receipt_return') {
        if (!validIncidentShape(o) || !validReceiptRequest(o)) {
            audit('invalid'); throw Error(uiText('Nederīgs labošanas pieprasījums.'));
        }
        let record = findPermission(hit.id, o.incidentId);
        logDiagnostic('permission', record ? 'duplicate' : 'received', { ref, cardId: hit.id, taskId: o.task });
        if (!record) {
            const { returnKey, returnPub, ...request } = o;
            record = { ...request, returnToken: token, received: dt() };
            permissions.push(record);
        }
        selectedPermission = record; permissionToken = ''; removePending(token); saveWorkspace();
        if (quiet) return { kind: 'permission', name: String(o.name || '—'), taskId: hit.id, permissionId: o.incidentId };
        notice = uiText('Labošanas atļaujas pieprasījums saņemts.'); page = 'permissions'; render(); return;
    }
    if (o.kind === 'incident') {
        if (!validIncidentShape(o)) {
            audit('invalid'); throw Error('Nederīgs incidenta ieraksts.');
        }
        let old = incidents.find(x => x.incidentId === o.incidentId);
        audit(old ? 'incident_duplicate' : 'incident_received');
        if (!old) { incidents.push({ ...o, received: dt() }); old = incidents.at(-1); }
        selectedIncident = old; unlockToken = ''; removePending(token); saveWorkspace();
        if (quiet) return { kind: 'incident', name: String(o.name || '—'), reason: o.type, taskId: hit.id, incidentId: o.incidentId };
        notice = uiText('Incidenta ziņojums saņemts.'); page = 'incidents'; render(); return;
    }
    if (!validSubmissionShape(o, refs.length)) {
        audit('invalid'); throw Error('Nederīga iesnieguma struktūra.');
    }
    const revision = receiptRevision(o.returnRevision);
    const fresh = { id: String(o.id), ...(revision ? { returnRevision: revision } : {}), task: o.task, name: String(o.name).slice(0, 120), group: String(o.group).slice(0, 60), school: typeof o.school === 'string' ? o.school.trim().slice(0, 100) : '', ins: String(o.ins || '').slice(0, 60), sent: String(o.sent || ''), received: dt(), dur: Number.isFinite(o.dur) ? o.dur : null, leaves: Number.isFinite(o.leaves) ? o.leaves : 0, over: Number.isFinite(o.over) ? o.over : 0, answers: o.a.map(a => Object.fromEntries(fields.map(([k], i) => [k, a[i]]))), events: cleanEvents(o.events), ...(cleanAct(o.act) ? { act: cleanAct(o.act) } : {}) };
    const old = subs.findIndex(s => s.id === o.id), resultRef = { taskId: hit.id, submissionId: fresh.id };
    try { checkRetakeSubmission(fresh, old); } catch (e) { audit('invalid'); throw e; }
    // Izglītojamais izvēlējies citu nodarbību vadītāju: nesaglabā, kamēr nodarbību vadītājs nav izlēmis (pieņemt vai atcelt).
    if (old >= 0 && receiptRevision(subs[old].returnRevision) > revision) {
        audit('duplicate');
        if (removePending(token)) saveWorkspace();
        if (quiet) return { kind: 'dup', name: fresh.name, ...resultRef };
        throw Error(uiText('Jau saņemta jaunāka šī darba versija.'));
    }
    if (wrongInstructor(fresh.ins)) {
        const known = old >= 0 && subs[old].otherIns;
        if (!acceptOther && !known && !(old >= 0 && JSON.stringify(subs[old].answers) === JSON.stringify(fresh.answers))) {
            audit('other_instructor');
            if (quiet) return { kind: 'otherIns', name: fresh.name, ins: fresh.ins };
            queueOther(value, fresh); notice = uiText`${fresh.name} izvēlējās nodarbību vadītāju „${fresh.ins}”, nevis tevi. Izlem — pieņemt vai atcelt.`; noticeTone = 'warn'; page = 'transfer'; render(); return;
        }
        fresh.otherIns = profileName();
    }
    const removedPending = removePending(token);
    if (old >= 0) {
        // Tas pats izglītojamā darbs vēlreiz: ja atbildes nav mainījušās — dublikāts; ja mainījušās — jaunākā versija aizstāj veco.
        if (receiptRevision(subs[old].returnRevision) === revision && JSON.stringify(subs[old].answers) === JSON.stringify(fresh.answers)) {
            audit('duplicate');
            const existing = subs[old];
            if (!existing.task || (!existing.school && fresh.school)) {
                existing.task ||= fresh.task; existing.school ||= fresh.school; saveWorkspace();
            } else if (removedPending) saveWorkspace();
            if (quiet) return { kind: 'dup', name: fresh.name, ...resultRef };
            throw Error('Šis iesniegums jau ir saņemts.');
        }
        subs[old] = { ...fresh, updated: (subs[old].updated || 0) + 1 }; active = old; saveWorkspace();
        audit(fresh.otherIns && acceptOther ? 'other_accepted' : 'updated');
        if (quiet) return { kind: 'update', name: fresh.name, pct: assess(subs[old]).pct, ...resultRef };
        notice = uiText('Izglītojamais iesniedza labotu darbu — saglabāta jaunākā versija.'); page = 'review'; render(); return;
    }
    subs.push(fresh);
    active = subs.length - 1; saveWorkspace();
    audit(fresh.otherIns && acceptOther ? 'other_accepted' : 'received');
    if (quiet) return { kind: 'submission', name: fresh.name, pct: assess(fresh).pct, ...resultRef };
    notice = uiText('Iesniegums atšifrēts, saņemts un pārbaudīts.'); page = 'review'; render();
}

// Pēc atslēgu ielādes var apstrādāt arī iepriekš noskenētos kodus.
async function retryPendingOnReceive() {
    const activeId = workspace.activeId;
    if (pendingList().length) logDiagnostic('submission', 'pending_retry');
    for (const { t } of [...pendingList()]) {
        try {
            const result = await importSubmission('submit=' + t, { quiet: true });
            if (['submission', 'update'].includes(result.kind)) logScan(uiText`${result.name}: atjaunots iesniegums, ${result.pct}% · ${title}`, true, result);
            else if (result.kind === 'incident') logScan(uiText`${result.name}: atjaunots incidents · ${title}`, true, result);
            else if (result.kind === 'permission') logScan(uiText`${result.name}: atjaunots atļaujas pieprasījums · ${title}`, true, result);
            else if (result.kind === 'otherIns') queueOther('submit=' + t, result);
        } catch { /* Kodu var pārbaudīt sadaļā „Gaida apstrādi”. */ }
    }
    if (activeId !== workspace.activeId && workspace.tasks[activeId]) await activate(activeId);
}

// Vairāki iesniegumi vienā tekstā vai failā (no telefona pārsūtīti): importē visus pēc kārtas.
async function importMany(text) {
    const toks = [...new Set([...String(text).matchAll(/submit=([A-Za-z0-9_-]{40,})/g)].map(m => m[1]))];
    if (!toks.length) throw Error('Tekstā vai failā nav atrasts neviens iesnieguma kods.');
    const c = { submission: 0, update: 0, dup: 0, incident: 0, pending: 0, pendingDup: 0, otherIns: 0, bad: 0 };
    for (const t of toks) { try { const r = await importSubmission('submit=' + t, { quiet: true }); c[r.kind] = (c[r.kind] || 0) + 1; if (r.kind === 'otherIns') queueOther('submit=' + t, r); } catch { c.bad++; } }
    const parts = [c.submission && `${c.submission} jauni darbi`, c.update && `${c.update} laboti`, c.dup && uiText`${c.dup} jau saņemti`, c.incident && `${c.incident} incidenti`, c.permission && uiText`${c.permission} atļauju pieprasījumi`, (c.pending + c.pendingDup) && uiText`${c.pending + c.pendingDup} gaida uzdevuma atslēgas`, c.otherIns && uiText`${c.otherIns} izvēlējušies citu nodarbību vadītāju — izlem zemāk`, c.bad && uiText`${c.bad} bojāti`].filter(Boolean);
    notice = uiText('Importēts: ') + parts.join(', ') + '.'; page = (c.submission || c.update) && !c.otherIns ? 'review' : 'transfer'; render();
    return c;
}
