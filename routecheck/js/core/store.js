// Nodarbību vadītāja darba vide: vairāki uzdevumi, katram savas atslēgas, iesniegumi un incidenti.
// Glabājas tikai šajā pārlūkā (localStorage). Rezerves kopija — JSON fails, ko nodarbību vadītājs lejupielādē.
const WS_KEY = workspaceStorageKey(LOCAL_WS_KEY);
let workspace = { v: 4, activeId: '', tasks: {}, base: '' }, activeKeys = null, lastSaved = '', storageError = '';
const keyCache = new Map();

function newRecord(sample = false) {
    return { id: id(), title: sample ? uiText('Parauga maršruts') : uiText('Jauna maršruta kartīte'), group: '', school: '', refs: sample ? sampleRefs() : [blankLeg(), blankLeg(), blankLeg()], cfg: { ...defaultCfg(), instructors: [...(workspace.insDefault || [])] }, given: defaultGiven(), graded: defaultGraded(), published: null, keys: null, subs: [], incidents: [], permissions: [], created: Date.now() };
}
// 6.16.20 glabāja iesnieguma labošanas pieprasījumus incidentu sarakstā.
function mergePermission(list, record) {
    const saved = list.find(entry => entry.incidentId === record.incidentId);
    if (!saved) list.push(record);
    else if ((record.issuedAt || 0) > (saved.issuedAt || 0)) saved.issuedAt = record.issuedAt;
}
function migratePermissions(record) {
    record.permissions = Array.isArray(record.permissions) ? record.permissions : [];
    record.incidents = (record.incidents || []).filter(entry => {
        if (entry?.kind !== 'receipt_return' && !entry?.returnToken) return true;
        mergePermission(record.permissions, entry);
        return false;
    });
}
function activeRecord() { return workspace.tasks[workspace.activeId]; }
function cardRootId(record) {
    const group = retakeGroup(record);
    return typeof group?.cardId === 'string' && diagnosticId.test(group.cardId) ? group.cardId : group?.id;
}
const groupSessions = cardId => sortedTasks().filter(record => record.cardId === cardId && retakeGroup(record) === record);
// Grupas nodarbības stāvoklis (6.17): draft — QR vēl nav; before — QR rāda, darbs vēl nav sācies; running — laiks iet;
// open — QR rāda, laika limita nav; ended — laiks beidzies vai nodarbība beigta ar pogu „Beigt nodarbību”.
function groupPhase(r) {
    if (!r) return 'draft';
    const p = r.id === workspace.activeId && !standalone && !previewMode ? publicTask : r.published;
    if (!p) return 'draft';
    if (r.closed) return 'ended';
    const ph = phaseOf(p);
    return ph === 'open' ? 'open' : ph;
}
const groupActive = r => ['before', 'running', 'open'].includes(groupPhase(r));
function cardFamilies() {
    const families = new Map();
    for (const record of sortedTasks()) {
        if (retakeGroup(record) !== record) continue;
        const cardId = cardRootId(record);
        if (!families.has(cardId)) families.set(cardId, { id: cardId, card: Object.hasOwn(workspace.tasks, cardId) ? workspace.tasks[cardId] : record, sessions: [] });
        if (record.cardId) families.get(cardId).sessions.push(record);
    }
    return [...families.values()];
}
const cardTitleKey = value => String(value ?? '').normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('lv');
function availableCardTitle(value, used = new Set(cardFamilies().map(({ card }) => cardTitleKey(card.title)))) {
    const base = (String(value ?? '').trim() || uiText('Jauna maršruta kartīte')).slice(0, 120);
    let name = base;
    for (let n = 2; used.has(cardTitleKey(name)); n++) {
        const suffix = ` (${n})`;
        name = base.slice(0, 120 - suffix.length).trimEnd() + suffix;
    }
    return name;
}
function ensureUniqueCardTitles(existing = new Set()) {
    const families = cardFamilies();
    const used = new Set(families.map(({ card }) => cardTitleKey(card.title)));
    const seen = new Set();
    const ordered = [...families.filter(({ id }) => existing.has(id)), ...families.filter(({ id }) => !existing.has(id))];
    for (const { card } of ordered) {
        const key = cardTitleKey(card.title);
        if (key && !seen.has(key)) {
            seen.add(key);
            continue;
        }
        card.title = availableCardTitle(card.title, used);
        used.add(cardTitleKey(card.title));
    }
}
function copyCardSettings(source, record) {
    Object.assign(record, { title: source.title, refs: cp(source.refs), cfg: cp(source.cfg), given: cp(source.given), graded: cp(source.graded) });
    return record;
}
function ensureCardTemplate(source) {
    if (source.cardTemplate) return source;
    if (source.cardId && workspace.tasks[source.cardId]?.cardTemplate) return workspace.tasks[source.cardId];
    if (!source.cardId && !source.group && !source.published && !source.keys && !source.subs?.length && !source.incidents?.length && !source.retake) {
        source.cardTemplate = true;
        return source;
    }
    const card = copyCardSettings(source, newRecord());
    if (source.cardId && !Object.hasOwn(workspace.tasks, source.cardId)) card.id = source.cardId;
    card.cardTemplate = true;
    workspace.tasks[card.id] = card;
    source.cardId = card.id;
    return card;
}
// Jauna grupa kartītei, nepārslēdzot atvērto nodarbību (6.17: grupas pievieno iepriekš, nodarbībā spiež „Sākt”).
function addGroupSession(cardId, groupName, schoolName, overrides = {}) {
    const g = String(groupName || '').trim().slice(0, 60);
    if (!g) throw Error(uiText('Norādi grupu.'));
    captureActive();
    const source = workspace.tasks[cardId];
    if (!source) throw Error(uiText('Uzdevums nav atrasts.'));
    const card = ensureCardTemplate(source), record = copyCardSettings(card, newRecord());
    Object.assign(record, { group: g, school: String(schoolName || '').trim().slice(0, 100), cardId: card.id });
    delete record.cfg.plan;
    Object.assign(record.cfg, overrides);
    workspace.tasks[record.id] = record;
    logCardDiagnostic('task', 'group_created', record, { sourceCardId: card.id });
    saveWorkspace();
    return record;
}
// 6.7–6.16 „Sagatavotās grupas” glabāja kartītes cfg.plan. No 6.17 katra neizmantota rinda kļūst par grupas nodarbību
// (bez QR), izmantotās rindas jau ir nodarbības. cfg.plan pēc tam tiek dzēsts.
function migratePlans() {
    for (const r of Object.values(workspace.tasks)) {
        const plan = r?.cfg?.plan;
        if (!Array.isArray(plan)) continue;
        const rows = plan.filter(p => p && !p.used && String(p.g || '').trim());
        if (rows.length) {
            const card = ensureCardTemplate(r);
            for (const p of rows) {
                const record = copyCardSettings(card, newRecord());
                Object.assign(record, { group: String(p.g).trim().slice(0, 60), school: String(p.school || '').trim().slice(0, 100), cardId: card.id });
                delete record.cfg.plan;
                record.cfg.prep = Math.max(0, Math.min(60, Math.round(+p.prep || 0)));
                record.cfg.limit = Math.max(0, Math.min(600, Math.round(+p.limit || 0)));
                workspace.tasks[record.id] = record;
            }
        }
        delete r.cfg.plan;
        const card = r.cardId && workspace.tasks[r.cardId]; if (card?.cfg) delete card.cfg.plan;
    }
}
function groupOldCopies() {
    for (const event of readDiagnostics()) {
        if (event.event !== 'copy' || event.outcome !== 'created') continue;
        const copy = workspace.tasks[event.cardId], source = workspace.tasks[event.sourceCardId];
        // Vecā poga „Nākamā grupa” kopijai deva tieši to pašu nosaukumu un saglabāja grupu.
        if (!source || !copy || source === copy || copy.cardId || copy.cardTemplate || copy.retake ||
            !copy.group || copy.title !== source.title) continue;
        copy.cardId = ensureCardTemplate(source).id;
    }
}
async function createGroupSession(taskId, group, school, overrides = {}) {
    captureActive();
    const source = workspace.tasks[taskId];
    if (!source) throw Error(uiText('Uzdevums nav atrasts.'));
    const card = ensureCardTemplate(source), record = copyCardSettings(card, newRecord());
    Object.assign(record, { group, school, cardId: card.id });
    delete record.cfg.plan;
    Object.assign(record.cfg, overrides);
    workspace.tasks[record.id] = record;
    await activate(record.id);
    logCardDiagnostic('task', 'group_created', record, { sourceCardId: card.id });
    return record;
}
function recordTaskOpened() {
    logCardDiagnostic('task', 'opened', activeRecord(), { keys: diagnosticKeyState({ enc: encPrivate, sign: signPrivate }) });
}
function captureActive() {
    const r = activeRecord(); if (!r) return;
    Object.assign(r, { title, group, school, refs: cp(refs), cfg: cp(cfg), given: cp(given), graded: cp(graded), published: publicTask ? cp(publicTask) : null, keys: activeKeys, subs: cp(subs), incidents: cp(incidents), permissions: cp(permissions) });
}
// Ieraksta izmaiņu laiks (mt) sinhronizācijai: mainīts ieraksts saņem jaunu laiku, jauns ieraksts — izveides laiku.
// Darbi, incidenti un atļaujas laiku nemaina — tos sinhronizācija apvieno no visām ierīcēm.
const recordStamps = new Map();
const stampOf = r => JSON.stringify({ ...r, mt: 0, subs: 0, incidents: 0, permissions: 0 });
function stampRecords() {
    for (const [id, r] of Object.entries(workspace.tasks)) {
        const s = stampOf(r);
        if (!recordStamps.has(id)) { if (!r.mt && recordStamps.size) r.mt = Date.now(); }
        else if (recordStamps.get(id) !== s) r.mt = Date.now();
        recordStamps.set(id, s);
    }
}
function resetRecordStamps() { recordStamps.clear(); for (const [id, r] of Object.entries(workspace.tasks)) recordStamps.set(id, stampOf(r)); }
function saveWorkspace() {
    if (standalone || previewMode || presentWin || !workspace.activeId) return;
    captureActive(); workspace.base = base; stampRecords();
    const s = JSON.stringify(workspace);
    if (s === lastSaved) return;
    if (lastSaved && typeof cloudSoon === 'function') cloudSoon();
    try { localStorage.setItem(WS_KEY, s); lastSaved = s; storageError = ''; }
    catch {
        storageError = uiText('Neizdevās saglabāt datus šajā pārlūkā (pilna atmiņa vai privātais režīms). Lejupielādē rezerves kopiju!');
        logCardDiagnostic('storage', 'save_failed');
    }
    try { toolAfterSave(); } catch { lastSaved = ''; storageError = uiLanguage === 'en' ? 'Could not save the activity handoff.' : 'Neizdevās saglabāt aktivitātes datu nodošanu.'; }
    if (typeof scheduleCardSyncStatus === 'function') scheduleCardSyncStatus();
}
async function encKeyFor(r) {
    if (!r?.keys) return null;
    if (!keyCache.has(r.id)) keyCache.set(r.id, await importTaskKeys(r.keys, r.published));
    return keyCache.get(r.id);
}
// Padara uzdevumu par aktīvo un ielādē tā stāvokli globālajos mainīgajos.
async function activate(taskId) {
    captureActive();
    const r = workspace.tasks[taskId]; if (!r) throw Error('Uzdevums nav atrasts.');
    workspace.activeId = taskId;
    title = r.title; group = r.group; school = String(r.school ?? r.published?.school ?? '').trim().slice(0, 100); refs = cp(r.refs); cfg = migrateDist({ ...defaultCfg(), ...r.cfg }); given = { ...defaultGiven(), ...r.given }; graded = { ...defaultGraded(), ...r.graded };
    publicTask = r.published ? cp(r.published) : null; activeKeys = r.keys || null; subs = cp(r.subs || []); incidents = cp(r.incidents || []); permissions = cp(r.permissions || []);
    const k = await encKeyFor(r); encPrivate = k?.enc || null; signPrivate = k?.sign || null;
    assignmentLink = ''; selectedIncident = null; unlockToken = ''; selectedPermission = null; permissionToken = ''; active = Math.max(0, subs.length - 1); rowIndex = 0; confirmAction = '';
    attempt = ''; answers = empty(); subview = 'form'; packetLink = ''; incident = null; incidentLink = ''; lockedUntil = 0; events = [];
    saveWorkspace();
}
async function loadWorkspace() {
    let x = null;
    try { x = JSON.parse(localStorage.getItem(WS_KEY) || 'null'); } catch { }
    if (x && x.v === 4 && x.tasks && typeof x.tasks === 'object') workspace = { v: 4, activeId: x.activeId, tasks: x.tasks, base: x.base || '', lastBackup: Number.isSafeInteger(x.lastBackup) && x.lastBackup > 0 && x.lastBackup <= Date.now() ? x.lastBackup : 0, pending: Array.isArray(x.pending) ? x.pending : [], insDefault: Array.isArray(x.insDefault) ? x.insDefault : [], profile: x.profile && typeof x.profile === 'object' ? { name: String(x.profile.name || '').slice(0, 60), check: x.profile.check !== false, sound: x.profile.sound !== false, mt: Number.isSafeInteger(x.profile.mt) ? x.profile.mt : 0 } : { name: '', check: true, sound: true }, tomb: x.tomb && typeof x.tomb === 'object' ? x.tomb : {} };
    Object.values(workspace.tasks).forEach(migratePermissions);
    groupOldCopies();
    migratePlans();
    ensureUniqueCardTitles();
    if (workspace.base && !base) base = workspace.base;
    if (!Object.keys(workspace.tasks).length) { const r = newRecord(); workspace.tasks[r.id] = r; workspace.activeId = r.id; }
    if (!workspace.tasks[workspace.activeId]) workspace.activeId = Object.keys(workspace.tasks)[0];
    resetRecordStamps();
    const id0 = workspace.activeId; workspace.activeId = '';
    await activate(id0);
    if (publicTask) recordTaskOpened();
}
async function createTask(sample = false, cardTemplate = false) {
    const r = newRecord(sample);
    r.title = availableCardTitle(r.title);
    if (cardTemplate) r.cardTemplate = true;
    workspace.tasks[r.id] = r;
    await activate(r.id);
    logCardDiagnostic('task', 'created', r);
}
async function duplicateTask(taskId, { title, group = '', school = '', keepPlan = false } = {}) {
    captureActive(); const s = workspace.tasks[taskId], r = newRecord();
    Object.assign(r, { title: availableCardTitle(title ?? s.title.slice(0, 112) + uiText(' (kopija)')), group, school, refs: cp(s.refs), cfg: cp(s.cfg), given: cp(s.given), graded: cp(s.graded) });
    if (!keepPlan) delete r.cfg.plan;
    workspace.tasks[r.id] = r; await activate(r.id); logCardDiagnostic('copy', 'created', r, { sourceCardId: s.id });
}
async function deleteTask(taskId) {
    captureActive();
    const r = workspace.tasks[taskId];
    if (!r) return;
    if (hasRetakes(r)) throw Error(uiText('Vispirms dzēs grupas pārkārtojumus.'));
    if (r.cardTemplate && groupSessions(r.id).length) throw Error(uiText('Vispirms dzēs kartītes nodarbības.'));
    delete workspace.tasks[taskId]; keyCache.delete(taskId); (workspace.tomb ||= {})[taskId] = Date.now(); recordStamps.delete(taskId);
    logCardDiagnostic('task', 'deleted', r);
    if (workspace.activeId === taskId) { workspace.activeId = ''; const rest = sortedTasks(); if (rest.length) await activate(rest[0].id); else await createTask(); }
    else saveWorkspace();
}
function hasSubmission(taskId, subId) {
    const list = taskId === workspace.activeId ? subs : workspace.tasks[taskId]?.subs;
    return !!list?.some(s => s.id === subId);
}
function hasIncident(taskId, incidentId) {
    const list = taskId === workspace.activeId ? incidents : workspace.tasks[taskId]?.incidents;
    return !!list?.some(record => record.incidentId === incidentId);
}
function findPermission(taskId, permissionId) {
    const list = taskId === workspace.activeId ? permissions : workspace.tasks[taskId]?.permissions;
    return list?.find(record => record.incidentId === permissionId);
}
function removeSubmission(taskId, subId) {
    if (!hasSubmission(taskId, subId)) return false;
    const record = workspace.tasks[taskId];
    const previous = (taskId === workspace.activeId ? subs : record.subs).find(s => s.id === subId);
    if (taskId === workspace.activeId) {
        const selected = subs[active]?.id;
        subs = subs.filter(s => s.id !== subId);
        const index = subs.findIndex(s => s.id === selected);
        active = index >= 0 ? index : Math.max(0, Math.min(active, subs.length - 1));
    } else {
        const r = workspace.tasks[taskId];
        r.subs = r.subs.filter(s => s.id !== subId);
    }
    saveWorkspace();
    logCardDiagnostic('submission', 'deleted', record, { taskId: previous.task || record.published?.id });
    return true;
}
function sortedTasks() { return Object.values(workspace.tasks).sort((a, b) => (b.created || 0) - (a.created || 0)); }

// Pēc atkārtotas publicēšanas kartītei ir jauns uzdevuma ID, bet tā pati atslēga.
async function findPacketTask(token) {
    captureActive();
    const list = [activeRecord(), ...sortedTasks().filter(r => r.id !== workspace.activeId)].filter(r => r?.keys);
    return (await resolvePacketTask(token, list, async record => (await encKeyFor(record))?.enc)).hit;
}
// Diagnostikas pārskats izmanto to pašu maršrutēšanu, nemainot aktīvo kartīti un QR rindu.
async function resolvePacketTask(token, list, keyFor) {
    const matched = [];
    let lastErr = null;
    for (const r of list) {
        try {
            const key = await keyFor(r);
            if (!key) continue;
            const o = await decryptPacket(token, key);
            if (typeof o?.task !== 'string' || !o.task) throw Error('Nederīgs vai bojāts iesnieguma kods.');
            const hit = { id: r.id, o };
            if (o.task === r.published?.id) return { hit, status: 'matched' };
            const known = r.subs?.some(s => s.task === o.task) || r.incidents?.some(i => i.task === o.task) || r.permissions?.some(p => p.task === o.task);
            matched.push({ hit, known });
        }
        catch (e) { if (/3\.4|bojāts|atjaunini/i.test(e.message)) lastErr = e; }
    }
    if (matched.length === 1) return { hit: matched[0].hit, status: 'matched' };
    if (matched.length > 1) {
        const known = matched.filter(item => item.known);
        if (known.length === 1) return { hit: known[0].hit, status: 'matched' };
    }
    if (lastErr) throw lastErr;
    return { hit: null, status: matched.length ? 'ambiguous' : 'no_decrypting_key' };
}

// Darbi citam uzdevumam (izveidots citā ierīcē, piem., datorā): šī ierīce tos nevar atšifrēt,
// tāpēc tos glabā šifrētus un pārsūta uz datoru (QR virkne, fails vai starpliktuve). Nekas netiek atklāts.
function pendingList() { if (!Array.isArray(workspace.pending)) workspace.pending = []; return workspace.pending; }
function looksLikePacket(token) { try { const b = unb64(token); return b.length > 90 && b[0] === PACKET_VERSION; } catch { return false; } }
function keepPending(token) { const l = pendingList(); if (l.some(x => x.t === token)) return false; l.push({ t: token, at: dt() }); saveWorkspace(); return true; }
function removePending(token) {
    const list = pendingList(), i = list.findIndex(x => x.t === token);
    if (i < 0) return false;
    list.splice(i, 1);
    return true;
}
function pendingFile() { return JSON.stringify({ format: 'routecheck-packets', v: 1, exported: new Date().toISOString(), packets: pendingList().map(x => link('submit', x.t)) }, null, 1); }
function backupJSON() { captureActive(); return JSON.stringify({ format: 'routecheck-backup', v: 4, exported: new Date().toISOString(), workspace }, null, 1); }
function downloadFile(name, text, type) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
const today = () => new Date().toISOString().slice(0, 10);
function usesAppleMobileBackup() {
    const ua = navigator.userAgent || '';
    return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}
async function exportBackup() {
    const text = backupJSON();
    const name = 'routecheck-rezerves-kopija-' + today() + '.json';
    const type = 'application/json';
    const useShareSheet = usesAppleMobileBackup();
    if (useShareSheet) {
        const unavailable = uiText('Šis pārlūks nevar atvērt faila saglabāšanas izvēlni. Atver RouteCheck pārlūkā Safari vai izveido kopiju datorā.');
        if (typeof File !== 'function' || typeof navigator.share !== 'function') throw Error(unavailable);
        const files = [new File([text], name, { type })];
        if (!navigator.canShare?.({ files })) throw Error(unavailable);
        // Failu nodod sistēmas izvēlnei tieši no pogas klikšķa, neveidojot pārlūka navigāciju.
        try { await navigator.share({ files }); }
        catch (error) {
            if (error?.name === 'AbortError') return uiText('Rezerves kopijas saglabāšana atcelta.');
            throw Error(uiText('Rezerves kopijas saglabāšanas izvēlni neizdevās atvērt. Mēģini vēlreiz.'));
        }
    } else {
        downloadFile(name, text, type);
    }
    workspace.lastBackup = Date.now(); saveWorkspace();
    logDiagnostic('copy', 'backup_exported', { ref: await diagnosticRef(text) });
    return useShareSheet ? uiText('Rezerves kopija nodota saglabāšanai. Pārbaudi to lietotnē Faili, ja izvēlējies tur saglabāt.')
        : uiText('Rezerves kopija lejupielādēta.');
}
// Apvieno rezerves kopiju ar esošo darba vidi: jauni uzdevumi tiek pievienoti, esošajiem apvieno iesniegumus/incidentus.
async function importBackup(text) {
    let x; try { x = JSON.parse(text); } catch { throw Error('Fails nav derīga rezerves kopija.'); }
    const tasks = x?.format === 'routecheck-backup' && x.workspace?.tasks;
    if (!tasks || typeof tasks !== 'object') throw Error('Fails nav ROUTECHECK 4 rezerves kopija.');
    const { added, merged } = await mergeTasks(tasks);
    const pending = pendingList(), seen = new Set(pending.map(entry => entry.t));
    const initialPending = pending.length;
    for (const entry of Array.isArray(x.workspace.pending) ? x.workspace.pending : []) {
        const token = entry?.t;
        if (typeof token !== 'string' || seen.has(token) || !looksLikePacket(token)) continue;
        pending.push({ t: token, at: typeof entry.at === 'string' ? entry.at : dt() });
        seen.add(token);
    }
    const restoredPending = pending.length - initialPending;
    if (Array.isArray(x.workspace.insDefault) && !workspace.insDefault?.length) workspace.insDefault = x.workspace.insDefault.filter(value => typeof value === 'string').map(value => value.slice(0, 60));
    if (x.workspace.profile?.name && !workspace.profile?.name) workspace.profile = { ...x.workspace.profile, name: String(x.workspace.profile.name).slice(0, 60) };
    saveWorkspace();
    logDiagnostic('copy', 'backup_imported', { ref: await diagnosticRef(text) });
    return uiText`Rezerves kopija ielādēta: ${added} jauni uzdevumi, ${merged} apvienoti.` +
        (restoredPending ? uiText` Atjaunoti šifrētie kodi: ${restoredPending}.` : '');
}
// Apvieno uzdevumus no citas ierīces: jauns uzdevums tiek pievienots, esošajam pievieno trūkstošos darbus un incidentus.
async function mergeTasks(tasks) {
    for (const record of Object.values(tasks)) {
        if (record?.keys) record.keys = { encPriv: record.keys.encPriv, encPub: record.keys.encPub };
    }
    captureActive(); let added = 0, merged = 0;
    const existingCards = new Set(cardFamilies().map(({ id }) => id));
    for (const r of Object.values(tasks)) {
        if (!r || typeof r.id !== 'string' || !Array.isArray(r.refs)) continue;
        migratePermissions(r);
        const cur = workspace.tasks[r.id];
        if (!cur) {
            workspace.tasks[r.id] = r;
            added++;
            logCardDiagnostic('copy', 'record_added', r, { keys: diagnosticKeyState(await importTaskKeys(r.keys, r.published)) });
            continue;
        }
        if (!cur.retake && r.retake) cur.retake = r.retake;
        if (!cur.cardId && !cur.cardTemplate && r.cardId) cur.cardId = r.cardId;
        if (!cur.cardId && r.cardTemplate && !cur.published && !cur.keys && !cur.subs?.length && !cur.incidents?.length) cur.cardTemplate = true;
        if (r.keys) {
            const existing = await importTaskKeys(cur.keys, cur.published);
            if (!existing?.enc || !existing?.sign) {
                const published = cur.published || r.published;
                const recovered = await importTaskKeys(r.keys, published);
                if ((!existing.enc && recovered.enc) || (!existing.sign && recovered.sign)) {
                    cur.keys = { ...cur.keys };
                    if (!existing?.enc && recovered.enc) {
                        cur.keys.encPriv = r.keys.encPriv;
                        cur.keys.encPub = published?.ek || r.keys.encPub;
                    }
                    if (!existing?.sign && recovered.sign) {
                        cur.keys.signPriv = r.keys.signPriv;
                        cur.keys.signPub = published?.vk || r.keys.signPub;
                    }
                    if (!cur.published && !existing?.enc && !existing?.sign) cur.published = r.published;
                    logCardDiagnostic('copy', 'keys_restored', cur, {
                        keys: diagnosticKeyState({ enc: existing.enc || recovered.enc, sign: existing.sign || recovered.sign })
                    });
                }
            }
        }
        // Ja kolēģis saņēma šo pašu QR pirms nodarbības sākuma, pārņem tā pirmo laika logu.
        const existing = cur.published, incoming = r.published;
        if (existing && incoming && existing.id === incoming.id && existing.ek === incoming.ek &&
            existing.vk === incoming.vk && !existing.start && Number.isFinite(incoming.start) &&
            incoming.start > 0 && Number.isFinite(incoming.end) && incoming.end > incoming.start && incoming.limit > 0) {
            Object.assign(existing, { start: incoming.start, end: incoming.end, limit: incoming.limit });
        }
        for (const s of r.subs || []) {
            const saved = cur.subs.find(y => y.id === s.id);
            if (!saved) cur.subs.push(s);
            else if (receiptRevision(s.returnRevision) > receiptRevision(saved.returnRevision)) Object.assign(saved, s);
            else if (!saved.task && s.task) saved.task = s.task;
        }
        for (const s of r.incidents || []) if (!cur.incidents.some(y => y.incidentId === s.incidentId)) cur.incidents.push(s);
        for (const permission of r.permissions) mergePermission(cur.permissions ||= [], permission);
        merged++;
        logCardDiagnostic('copy', 'record_merged', cur, { keys: diagnosticKeyState(await importTaskKeys(cur.keys, cur.published)) });
    }
    groupOldCopies();
    migratePlans();
    ensureUniqueCardTitles(existingCards);
    keyCache.clear(); const cur = workspace.activeId; workspace.activeId = ''; await activate(workspace.tasks[cur] ? cur : sortedTasks()[0].id);
    return { added, merged };
}
function localWorkspaceCopy() {
    try {
        const raw = JSON.parse(localStorage.getItem(LOCAL_WS_KEY) || 'null');
        return raw?.v === 4 && raw.tasks && typeof raw.tasks === 'object' && !Array.isArray(raw.tasks) ? raw : null;
    } catch { return null; }
}
async function importLocalWorkspace() {
    const source = localWorkspaceCopy();
    if (!workspaceAccount || !source) throw Error(uiText('Šajā pārlūkā nav pieejama vietējā darba vide.'));
    // Izmanto to pašu pārbaudi un apvienošanu, ko pilnas rezerves kopijas ielādē.
    return importBackup(JSON.stringify({ format: 'routecheck-backup', v: 4, workspace: source }));
}
function storageSize() { try { return Math.round((localStorage.getItem(WS_KEY) || '').length / 1024); } catch { return 0; } }

// ---------- Pārnešana uz telefonu (vai citu ierīci) ----------
// Dators izveido vienreizēju 6 ciparu kodu un šifrē aktīvo uzdevumu (ar atslēgām, darbiem un incidentiem).
// Šifrētais teksts tiek sadalīts QR daļās „RCH1:<sesija>:<nr>:<kopā>:<dati>”, ko telefons noskenē; kodu ieraksta ar roku.
const HAND_CHUNK = 650, HAND_TTL = 30 * 60000;
let handOut = null, handIn = { sid: '', n: 0, parts: [], pin: '' };
// ids — tikai šo personu darbi citam nodarbību vadītājam (bez atslēgām un incidentiem); bez ids — viss uzdevums savai citai ierīcei.
async function makeHandover({ ids = null } = {}) {
    captureActive();
    const r0 = activeRecord(); if (!r0) throw Error('Nav atvērta uzdevuma.');
    const r = cp(r0), kind = ids ? 'results' : 'device';
    if (ids) { r.subs = (r.subs || []).filter(s => ids.includes(s.id)); if (!r.subs.length) throw Error('Atzīmē vismaz vienu personu.'); r.keys = null; r.incidents = []; r.permissions = []; delete r.retake; }
    const pin = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
    const tasks = { [r.id]: r };
    const card = r.cardId && workspace.tasks[r.cardId];
    if (!ids && card?.cardTemplate) tasks[card.id] = cp(card);
    const sealed = await sealWithPin({ format: 'routecheck-handover', v: 1, exp: Date.now() + HAND_TTL, tasks, activeId: r.id, insDefault: ids ? [] : workspace.insDefault || [], from: profileName(), kind }, pin);
    const sid = id().slice(0, 6), n = Math.ceil(sealed.length / HAND_CHUNK);
    handOut = { pin, sealed, kind, ids, count: r.subs?.length || 0, title: r.title, frames: Array.from({ length: n }, (_, i) => `RCH1:${sid}:${i + 1}:${n}:${sealed.slice(i * HAND_CHUNK, (i + 1) * HAND_CHUNK)}`), exp: Date.now() + HAND_TTL };
    const ref = await diagnosticRef(sealed);
    const keys = diagnosticKeyState(await importTaskKeys(r.keys, r.published));
    logCardDiagnostic('transfer', ids ? 'results_created' : 'device_created', r, { ref, keys });
    return handOut;
}
// Telefons: viena QR daļa. Atgriež {got, n, done}.
function takeHandPart(v) {
    const m = /^RCH1:([A-Za-z0-9_-]+):(\d+):(\d+):(.+)$/s.exec(String(v).trim()); if (!m) return null;
    const [, sid, i, n, data] = m;
    if (handIn.sid !== sid) handIn = { sid, n: +n, parts: Array(+n).fill(''), pin: '' };
    handIn.parts[+i - 1] = data;
    const got = handIn.parts.filter(Boolean).length; return { got, n: handIn.n, done: got === handIn.n };
}
async function openHandover(sealed, pin) {
    pin = String(pin).replace(/\s/g, '');
    const ref = await diagnosticRef(sealed);
    if (!/^\d{6}$/.test(pin)) {
        logDiagnostic('transfer', 'open_error', { ref });
        throw Error('Ieraksti 6 ciparu kodu no datora ekrāna.');
    }
    let x;
    try {
        x = await openWithPin(sealed, pin);
        if (x?.format !== 'routecheck-handover' || !x.tasks) throw Error('Tie nav RouteCheck pārneses dati.');
    } catch (e) { logDiagnostic('transfer', 'open_error', { ref }); throw e; }
    if (Date.now() > x.exp) {
        logDiagnostic('transfer', 'expired', { ref });
        throw Error('Pārneses kods ir novecojis (derīgs 30 minūtes). Datorā izveido jaunu.');
    }
    if (Array.isArray(x.insDefault) && !workspace.insDefault?.length) workspace.insDefault = x.insDefault;
    if (x.kind === 'results') {
        const r = x.tasks[x.activeId] || Object.values(x.tasks)[0], had = workspace.tasks[r?.id], before = had ? had.subs.length : 0;
        (r.subs || []).forEach(s => { s.via = String(x.from || '').slice(0, 60); });
        await mergeTasks(x.tasks); if (r?.id && workspace.tasks[r.id]) await activate(r.id);
        handIn = { sid: '', n: 0, parts: [], pin: '' };
        const got = (workspace.tasks[r.id]?.subs.length || 0) - before;
        logCardDiagnostic('transfer', 'results_opened', activeRecord(), { ref, keys: diagnosticKeyState({ enc: encPrivate, sign: signPrivate }) });
        return uiText`Saņemti ${got} darbi${x.from ? uiText(' no ') + x.from : ''} uzdevumam „${r.title}”${got < (r.subs || []).length ? ` (${(r.subs || []).length - got} jau bija)` : ''}.${had?.keys ? '' : uiText(' Šajā ierīcē uzdevumam nav atslēgu — jaunus darbus te saņemt nevar, bet rezultātus var skatīt.')}`;
    }
    // Profils: ja šajā ierīcē vārds vēl nav norādīts, piedāvā sūtītāja vārdu (savam telefonam), bet ļauj ierakstīt citu.
    if (!profileName()) profileSuggest = String(x.from || '').slice(0, 60);
    const r = x.tasks[x.activeId] || Object.values(x.tasks)[0], res = await mergeTasks(x.tasks);
    if (r?.id && workspace.tasks[r.id]) await activate(r.id);
    handIn = { sid: '', n: 0, parts: [], pin: '' };
    logCardDiagnostic('transfer', res.merged ? 'device_merged' : 'device_opened', activeRecord(), { ref, keys: diagnosticKeyState({ enc: encPrivate, sign: signPrivate }) });
    return uiText`Uzdevums „${r?.title || ''}” pārnests uz šo ierīci${res.merged ? uiText(' (apvienots ar esošo)') : ''}. Tagad šeit var saņemt, vērtēt darbus un atbloķēt.`;
}
