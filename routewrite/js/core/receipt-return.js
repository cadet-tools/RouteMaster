const receiptRevision = value => Number.isSafeInteger(value) && value > 0 ? value : 0;
// Iesnieguma labošanas rezerves kopiju var atvērt tikai ar vadītāja izsniegtu atslēgu.
async function sealReceiptBytes(key, bytes) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes));
    const combined = new Uint8Array(iv.length + cipher.length);
    combined.set(iv);
    combined.set(cipher, iv.length);
    return b64(combined);
}
async function openReceiptBytes(key, value) {
    const bytes = unb64(value);
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12)));
}
const receiptDataKey = bytes => crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);

async function prepareReceiptReturn(t, draft, expiresAt) {
    const secret = crypto.getRandomValues(new Uint8Array(32)), requestId = id();
    const responseKeys = await crypto.subtle.generateKey(EC, true, ['deriveBits']);
    const returnPub = b64(await crypto.subtle.exportKey('raw', responseKeys.publicKey));
    const capsule = await sealReceiptBytes(await receiptDataKey(secret), enc.encode(JSON.stringify(draft)));
    const request = await encryptPacket({
        kind: 'receipt_return', task: t.id, id: draft.attempt, incidentId: requestId, until: expiresAt, time: dt(),
        type: 'Pieprasīta iesniegtā darba labošana', name: draft.name.trim().slice(0, 120),
        group: draft.studentGroup.trim().slice(0, 60), school: draft.studentSchool.trim().slice(0, 100),
        returnKey: b64(secret), returnPub
    });
    return { requestId, request, capsule, returnPub, privateKey: await crypto.subtle.exportKey('jwk', responseKeys.privateKey),
        ek: t.ek, vk: t.vk };
}
function validReceiptRequest(request) {
    return request.kind === 'receipt_return' && typeof request.returnKey === 'string' && /^[A-Za-z0-9_-]{43}$/.test(request.returnKey) &&
        typeof request.returnPub === 'string' && /^[A-Za-z0-9_-]{87}$/.test(request.returnPub) &&
        !request.fieldKey;
}
async function makeReceiptGrant(record) {
    if (!encPrivate || record.until <= Date.now()) throw Error(uiText('Šis iesniegums vairs nav atverams labošanai.'));
    const request = await decryptPacket(record.returnToken, encPrivate);
    if (!validReceiptRequest(request) || request.task !== record.task || request.id !== record.id ||
        request.incidentId !== record.incidentId || request.until !== record.until) {
        throw Error(uiText('Nederīgs labošanas pieprasījums.'));
    }
    const pub = unb64(request.returnPub);
    const key = await aesFromShared(encPrivate, pub, pub);
    return sealReceiptBytes(key, unb64(request.returnKey));
}

async function reopenReceipt(raw, receipt = completionView) {
    const data = receipt?.returnInfo;
    if (!data || lockedUntil > Date.now()) throw Error(uiText('Šis iesniegums vairs nav atverams labošanai.'));
    const [payload, signature] = raw.split('.');
    const { o, signatureValid } = await readSignedUnlock(payload, signature, data.vk);
    if (!signatureValid || !o?.reopen || o.task !== receipt.id || o.id !== receipt.attempt ||
        o.incidentId !== data.requestId || o.expires !== receipt.expiresAt || o.expires <= Date.now()) {
        throw Error(uiText('Nederīgs vai beidzies atbloķēšanas kods.'));
    }
    const priv = await crypto.subtle.importKey('jwk', data.privateKey, EC, false, ['deriveBits']);
    const replyKey = await aesFromShared(priv, unb64(data.ek), unb64(data.returnPub));
    const key = await receiptDataKey(await openReceiptBytes(replyKey, o.reopen));
    const draft = JSON.parse(dec.decode(await openReceiptBytes(key, data.capsule)));
    const t = await readTaskLink(draft.th);
    if (draft.attempt !== receipt.attempt || t.id !== receipt.id || t.ek !== data.ek || t.vk !== data.vk ||
        draft.answers.length !== t.n) throw Error(uiText('Nederīgs labošanas pieprasījums.'));

    const restore = () => {
        const current = readCompletion(receipt.id);
        if (current?.returnInfo?.requestId !== data.requestId || activeStudentLock(receipt.id) || lockedUntil > Date.now()) {
            throw Error(uiText('Šis iesniegums vairs nav atverams labošanai.'));
        }
        const now = Date.now(), key = 'routemaster:routewrite:v1:draft:' + t.id;
        Object.assign(draft, { subview: 'form', packetLink: '', tutorialDone: true, reviewUntil: now + STUDENT_REVIEW_MS,
            returnEditWindow: true, returnRevision: receiptRevision(draft.returnRevision) + 1, hiddenAt: 0, lockStart: 0, timeUpLogged: false, saved: now });
        draft.events.push({ time: dt(), type: 'Nodarbību vadītājs atļāva iesniegtā darba labošanu' });
        // Vispirms saglabā darbu. Ja to nevar saglabāt, iesnieguma QR paliek pieejams.
        routeStudentStorage.setItem(key, JSON.stringify(draft));
        try { routeStudentStorage.removeItem(completionKey(t.id)); }
        catch (error) { routeStudentStorage.removeItem(key); throw error; }
        unsavedCompletions.delete(t.id);
        clearStudentWorkMemory();
        completionView = null;
        taskHash = draft.th; routeStudentStorage.remember(taskHash, routeStudentStorage.scope()); publicTask = t; standalone = true; page = 'student';
        resetStudent();
        rememberStudentTask();
        replaceRoute(taskHash);
        stopUnlockCamera();
        logWorkDiagnostic('reopened_for_edit', t);
        notice = uiText('Kartīte atvērta labošanai uz 3 minūtēm.');
    };
    return navigator.locks?.request ? navigator.locks.request('routemaster:routewrite:v1:receipt:' + t.id, restore) : restore();
}

