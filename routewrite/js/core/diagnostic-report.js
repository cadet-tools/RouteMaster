// Izvērstajā pārskatā eksportē skaidri nosauktus tehniskos laukus, nevis darba vides kopiju.
const reportTime = value => Number.isSafeInteger(value) && value > 0 && value <= 8.64e15
    ? new Date(value).toISOString() : null;
const reportList = value => Array.isArray(value) ? value : [];
const reportNumber = value => Number.isFinite(value) ? value : null;

function reportBrowser() {
    const ua = navigator.userAgent || '';
    const branded = ua.match(/\b(?:Edg(?:A|iOS)?|SamsungBrowser|FxiOS|Firefox|CriOS)\/([\d.]{1,20})/);
    const browser = branded || ua.match(/\b(?:Chrome|Version)\/([\d.]{1,20})/);
    const platform = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
        ? 'iOS/iPadOS' : ua.match(/Android|Windows|Macintosh|Linux/)?.[0] || 'unknown';
    return {
        browser: browserLabel(), browserVersion: browser?.[1] || null, platform,
        installedApp: installedApp(), language: uiLanguage, online: navigator.onLine ?? null,
        offlineShell: openedFromCache, secureContext: globalThis.isSecureContext ?? null,
        serviceWorkerControlled: !!navigator.serviceWorker?.controller,
        cameraAPI: typeof navigator.mediaDevices?.getUserMedia === 'function',
        nativeQRReader: 'BarcodeDetector' in window,
        compression: canZip(), clockSource, clockOffsetMs: clockOffset
    };
}
async function reportCameraPermission() {
    try {
        const probe = await navigator.permissions?.query({ name: 'camera' });
        if (['granted', 'denied', 'prompt'].includes(probe?.state)) return probe.state;
    } catch { }
    return 'unknown';
}
function reportStorage() {
    try {
        const raw = localStorage.getItem(WS_KEY), stored = raw ? JSON.parse(raw) : null;
        return {
            available: storageOk(), workspaceStatus: !raw ? 'empty' : stored?.v === 4 && stored.tasks ? 'readable' : 'invalid',
            workspaceBytes: raw ? enc.encode(raw).length : 0, diagnosticsInMemoryOnly: diagnosticMemoryOnly,
            lastSaveFailed: !!storageError, savedActiveCardId: diagnosticDetails({ cardId: stored?.activeId }).cardId,
            savedCardCount: Object.keys(stored?.tasks || {}).length, savedPendingCount: reportList(stored?.pending).length,
            persistedWorkspace: stored
        };
    } catch { return { available: storageOk(), workspaceStatus: 'unreadable', diagnosticsInMemoryOnly: diagnosticMemoryOnly, lastSaveFailed: !!storageError }; }
}
function reportTaskSettings(record) {
    const config = record.cfg || {};
    const numbers = ['coordDigits', 'limit', 'prep', 'leaveLimit', 'scale', 'x', 'y', 'angle', 'mm', 'meters', 'nearCredit'];
    const switches = ['strict', 'alarm', 'coordReview', 'allowCalculator', 'showPaperCard'];
    return {
        ...Object.fromEntries(numbers.map(field => [field, reportNumber(config[field])])),
        ...Object.fromEntries(switches.map(field => [field, typeof config[field] === 'boolean' ? config[field] : null])),
        gradingMode: ['apguve', 'balles', 'abi', 'procenti'].includes(config.gradeMode) ? config.gradeMode : null,
        distanceMode: ['scale', 'meters'].includes(config.dmode) ? config.dmode : null,
        points: Object.fromEntries(fields.map(([field]) => [field, reportNumber(config.points?.[field])])),
        thresholds: { ap: reportNumber(config.levels?.ap), da: reportNumber(config.levels?.da), grades: reportList(config.grades).slice(0, 10).map(reportNumber) },
        gradedFields: fields.filter(([field]) => record.graded?.[field]).map(([field]) => field),
        givenFields: fields.filter(([field]) => record.given?.[field]).map(([field]) => field),
        plannedGroups: reportList(config.plan).length
    };
}
async function reportKeyStatus(result, publishedKey, storedPublicKey) {
    return {
        status: result.status,
        publishedRef: await diagnosticRef(publishedKey),
        storedPublicRef: await diagnosticRef(storedPublicKey),
        privatePublicRef: await diagnosticRef(result.publicKey)
    };
}
async function reportCard(record, diskRecord, keys) {
    const published = record.published;
    const saved = await checkTaskKeys(diskRecord?.keys, diskRecord?.published);
    const results = reportList(record.subs), incidents = reportList(record.incidents), permissions = reportList(record.permissions);
    const recordedTaskIds = [...new Set([...results, ...incidents, ...permissions].map(r => r?.task)
        .filter(id => typeof id === 'string' && diagnosticId.test(id)))];
    return {
        ...diagnosticDetails({ cardId: record.id, taskId: published?.id }),
        createdAt: reportTime(record.created), publishedAt: reportTime(published?.published),
        startsAt: reportTime(published?.start), endsAt: reportTime(published?.end),
        phase: published ? phaseOf(published) : 'unpublished',
        legs: reportList(record.refs).length, publishedLegs: reportNumber(published?.n),
        settings: reportTaskSettings(record), records: { submissions: results.length, incidents: incidents.length, permissions: permissions.length, recordedTaskIds },
        persisted: !!diskRecord,
        persistedTaskId: diagnosticDetails({ taskId: diskRecord?.published?.id }).taskId,
        persistedKeys: { decrypt: saved.decrypt.status, sign: saved.sign.status },
        keys: {
            decrypt: await reportKeyStatus(keys.decrypt, published?.ek, record.keys?.encPub),
            sign: await reportKeyStatus(keys.sign, published?.vk, record.keys?.signPub)
        }
    };
}
async function reportPending(entry, records, keysByRecord) {
    const token = entry?.t;
    if (typeof token !== 'string' || !looksLikePacket(token)) return { status: 'invalid_packet' };
    const queuedAt = typeof entry.at === 'string' && /^(?:\d{1,2}\.\d{1,2}\.\d{4}\.?,? \d{1,2}:\d{2}:\d{2}|\d{4}-\d{2}-\d{2}T[\d:.]+Z)$/.test(entry.at) ? entry.at : null;
    const details = { ref: await diagnosticRef(token), queuedAt, packetBytes: unb64(token).length };
    try {
        const { hit, status } = await resolvePacketTask(token, records, record => keysByRecord.get(record).decrypt.key);
        if (!hit) return { ...details, status };
        const payload = hit.o;
        const kind = payload.kind === 'receipt_return' ? 'permission' : payload.kind === 'incident' ? 'incident' : 'submission';
        const shape = kind !== 'submission'
            ? validIncidentShape(payload) && (kind === 'incident' || validReceiptRequest(payload))
            : validSubmissionShape(payload, records.find(record => record.id === hit.id).refs.length);
        return { ...details, ...diagnosticDetails({ cardId: hit.id, taskId: payload.task }), kind,
            status: shape ? 'decryptable' : 'invalid_payload' };
    } catch { return { ...details, status: 'read_error' }; }
}
async function collectDiagnosticReport() {
    const capturedAt = new Date().toISOString();
    const environment = reportBrowser();
    const cameraPermission = reportCameraPermission();
    const { persistedWorkspace, ...storage } = reportStorage();
    const records = sortedTasks().map(record => cp(record.id === workspace.activeId
        ? { ...record, refs, cfg, given, graded, published: publicTask, keys: activeKeys, subs, incidents, permissions }
        : record));
    const activeCardId = workspace.activeId;
    const queue = reportList(workspace.pending).slice();
    const keysByRecord = new Map(), cards = [];
    for (const record of records) {
        const keys = await checkTaskKeys(record.keys, record.published);
        keysByRecord.set(record, keys);
        cards.push(await reportCard(record, persistedWorkspace?.tasks?.[record.id], keys));
    }
    const byPriority = records.filter(record => keysByRecord.get(record).decrypt.key);
    const activeIndex = byPriority.findIndex(record => record.id === activeCardId);
    if (activeIndex > 0) byPriority.unshift(...byPriority.splice(activeIndex, 1));
    const pending = [];
    for (const entry of queue) pending.push(await reportPending(entry, byPriority, keysByRecord));
    environment.cameraPermission = await cameraPermission;
    return { capturedAt, environment, storage, activeCardId: diagnosticDetails({ cardId: activeCardId }).cardId, cards, pending };
}
