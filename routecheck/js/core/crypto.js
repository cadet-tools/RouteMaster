// ROUTECHECK 4 kodējums un šifrēšana.
// Iesniegums: ECDH P-256 (vienreizēja izglītojamā atslēga) + HKDF-SHA-256 + AES-GCM-256, saturs saspiests ar deflate-raw.
// Atbloķēšana: ECDSA P-256 paraksts. Publiskās atslēgas QR kodā glabā kā 65 baitu "raw" formātu.
function b64(bytes) { let s = ''; for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unb64(s) { let b = atob(String(s).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); }
const enc = new TextEncoder(), dec = new TextDecoder();
const PACKET_VERSION = 2, HKDF_INFO = enc.encode('routecheck-v4-submit');

async function streamBytes(bytes, stream) { const s = new Blob([bytes]).stream().pipeThrough(stream); return new Uint8Array(await new Response(s).arrayBuffer()); }
const canZip = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
async function zip(bytes) { return canZip() ? streamBytes(bytes, new CompressionStream('deflate-raw')) : null; }
async function unzip(bytes) { if (typeof DecompressionStream !== 'function') throw Error('Pārlūks neatbalsta saspiestu datu atvēršanu. Atjaunini pārlūku.'); return streamBytes(bytes, new DecompressionStream('deflate-raw')); }

// Objekts → URL drošs teksts. "z" prefikss = saspiests JSON; bez prefiksa = vecais nesaspiestais JSON (3.4 saderība).
const encodeObj = o => b64(enc.encode(JSON.stringify(o)));
function decodeObj(s) { return JSON.parse(dec.decode(unb64(s))); }
async function packObj(o) { const raw = enc.encode(JSON.stringify(o)), z = await zip(raw); return z && z.length < raw.length ? 'z' + b64(z) : b64(raw); }
async function unpackObj(s) { s = String(s); return s[0] === 'z' ? JSON.parse(dec.decode(await unzip(unb64(s.slice(1))))) : decodeObj(s); }

const EC = { name: 'ECDH', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', namedCurve: 'P-256' };
// Ģenerē jaunas uzdevuma atslēgas un saglabā tās JWK formātā darba vides ierakstam.
async function newTaskKeys() {
    const e = await crypto.subtle.generateKey(EC, true, ['deriveBits']);
    const s = await crypto.subtle.generateKey(SIG, true, ['sign', 'verify']);
    return {
        encPriv: await crypto.subtle.exportKey('jwk', e.privateKey), encPub: b64(await crypto.subtle.exportKey('raw', e.publicKey)),
        signPriv: await crypto.subtle.exportKey('jwk', s.privateKey), signPub: b64(await crypto.subtle.exportKey('raw', s.publicKey))
    };
}
async function checkPrivateKey(jwk, expected, algorithm, usage) {
    if (jwk == null) return { status: 'missing' };
    if (typeof jwk.d !== 'string' || !jwk.d) return { status: 'invalid' };
    try {
        const x = unb64(jwk.x), y = unb64(jwk.y);
        if (x.length !== 32 || y.length !== 32) return { status: 'invalid' };
        const publicKey = b64(new Uint8Array([4, ...x, ...y]));
        if (expected && expected !== publicKey) return { status: 'mismatch', publicKey };
        const key = await crypto.subtle.importKey('jwk', jwk, algorithm, false, [usage]);
        return { status: 'usable', key, publicKey };
    } catch { return { status: 'invalid' }; }
}
async function checkTaskKeys(keys, published) {
    const [decrypt, sign] = await Promise.all([
        checkPrivateKey(keys?.encPriv, published?.ek || keys?.encPub, EC, 'deriveBits'),
        checkPrivateKey(keys?.signPriv, published?.vk || keys?.signPub, SIG, 'sign')
    ]);
    return { decrypt, sign };
}
async function importTaskKeys(keys, published) {
    const { decrypt, sign } = await checkTaskKeys(keys, published);
    return { enc: decrypt.key || null, sign: sign.key || null };
}
// salt = izglītojamā vienreizējā publiskā atslēga (abās pusēs vienāda).
async function aesFromShared(priv, pubRaw, salt) {
    const pub = await crypto.subtle.importKey('raw', pubRaw, EC, false, []);
    const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, priv, 256);
    const hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: HKDF_INFO }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
// Šifrē datus konkrētā uzdevuma nodarbību vadītājam. Rezultāts: saite vai "submit=…" kods.
async function encryptPacket(data) {
    const t = task();
    if (!t.ek) throw Error('Uzdevumam nav nodarbību vadītāja publiskās atslēgas.');
    const eph = await crypto.subtle.generateKey(EC, true, ['deriveBits']);
    const ephRaw = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
    const key = await aesFromShared(eph.privateKey, unb64(t.ek), ephRaw);
    const raw = enc.encode(JSON.stringify(data)), z = await zip(raw), useZip = !!z && z.length < raw.length;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, useZip ? z : raw));
    const out = new Uint8Array(2 + ephRaw.length + iv.length + cipher.length);
    out.set([PACKET_VERSION, useZip ? 1 : 0]); out.set(ephRaw, 2); out.set(iv, 2 + ephRaw.length); out.set(cipher, 2 + ephRaw.length + iv.length);
    return link('submit', b64(out));
}
// Mēģina atšifrēt ar konkrētu uzdevuma privāto atslēgu. Nepareiza atslēga → izņēmums.
async function decryptPacket(token, encPrivKey) {
    if (token.includes('.')) throw Error('Šis kods ir no ROUTECHECK 3.4. Lūdz izglītojamo atvērt jauno uzdevuma QR.');
    const b = unb64(token);
    if (b[0] !== PACKET_VERSION || b.length < 2 + 65 + 12 + 16) throw Error('Nederīgs vai bojāts iesnieguma kods.');
    const ephRaw = b.slice(2, 67), iv = b.slice(67, 79), cipher = b.slice(79);
    const key = await aesFromShared(encPrivKey, ephRaw, ephRaw);
    let plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher));
    if (b[1] & 1) plain = await unzip(plain);
    return JSON.parse(dec.decode(plain));
}
function link(kind, token) {
    const destination = base && ['task', 'result', 'unlock'].includes(kind)
        ? new URL('../routewrite/', base).href : base;
    return destination ? destination + '#' + kind + '=' + token : kind + '=' + token;
}
function extract(value, kind) { let s = String(value).trim(), p = s.indexOf(kind + '='); if (p < 0) throw Error('Nepareizs ' + kind + ' kods.'); return s.slice(p + kind.length + 1).split(/[&\s]/)[0]; }

async function signWorkPermission(record, reopen = null) {
    if (!record || !signPrivate) {
        logCardDiagnostic('unlock', 'no_signing_key', activeRecord(), {
            taskId: record?.task || publicTask?.id,
            keys: diagnosticKeyState({ enc: encPrivate, sign: signPrivate })
        });
        throw Error('Šim incidentam nav atbilstošā uzdevuma atslēgu. Atver uzdevumu, kurā tas saņemts.');
    }
    const payload = encodeObj({ task: record.task, id: record.id, incidentId: record.incidentId,
        ...(record.fieldKey ? { fieldKey: record.fieldKey } : {}), ...(reopen ? { reopen } : {}),
        expires: reopen ? record.until : Date.now() + 15 * 60000 });
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, signPrivate, enc.encode(payload));
    return payload + '.' + b64(sig);
}
async function makeUnlock() {
    unlockToken = await signWorkPermission(selectedIncident);
    unlockCode = unlockToken;
    logCardDiagnostic('unlock', 'signed', activeRecord(), { taskId: selectedIncident.task });
}
async function issueReturnPermission() {
    const record = selectedPermission, recordId = workspace.activeId;
    if (!record) return;
    const reopen = await makeReceiptGrant(record);
    const token = await signWorkPermission(record, reopen);
    if (workspace.activeId !== recordId || selectedPermission !== record) return;
    permissionToken = token;
    record.issuedAt = Date.now();
    saveWorkspace();
    logCardDiagnostic('permission', 'issued', activeRecord(), { taskId: record.task });
}
async function readSignedUnlock(payload, signature, signingPublicKey) {
    try {
        if (!payload || !signature) throw Error('Nederīgs kods.');
        const o = decodeObj(payload);
        const key = await crypto.subtle.importKey('raw', unb64(signingPublicKey), SIG, false, ['verify']);
        const signatureValid = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, unb64(signature), enc.encode(payload));
        return { o, signatureValid };
    } catch (e) { logDiagnostic('unlock', 'invalid_code'); throw e; }
}
async function verifyUnlock(code, { persist = true } = {}) {
    if (!incident || lockedUntil <= Date.now() || !task().vk) {
        logDiagnostic('unlock', 'no_active_lock', { taskId: publicTask?.id });
        throw Error('Nav aktīva incidenta.');
    }
    const raw = String(code).includes('unlock=') ? extract(code, 'unlock') : String(code).trim();
    const [p, sig] = raw.split('.');
    const { o, signatureValid } = await readSignedUnlock(p, sig, task().vk);
    const failure = !signatureValid ? 'invalid_signature'
        : o?.task !== task().id ? 'wrong_task'
        : o.id !== attempt ? 'wrong_attempt'
        : (o.reopen || o.incidentId !== incident.incidentId || o.fieldKey !== incident.fieldKey) ? 'wrong_incident'
        : !Number.isFinite(o.expires) || o.expires < Date.now() ? 'expired' : null;
    if (failure) {
        logDiagnostic('unlock', failure, { taskId: publicTask?.id });
        throw Error('Nederīgs vai beidzies atbloķēšanas kods.');
    }
    if (incident.fieldKey) { syncFieldUsage(); grantFieldEdit(incident.fieldKey, incident.incidentId); }
    lockedUntil = 0; violationCount = 0; stopAlarm();
    if (lockStart) {
        const paused = Math.max(0, Date.now() - lockStart);
        timeExtra += paused;
        if (reviewUntil) reviewUntil += paused;
        lockStart = 0;
    }
    events.push({ time: dt(), type: 'Nodarbību vadītājs atbloķēja darbu' });
    incident = null; incidentLink = ''; unlockCode = ''; resumedAttempt = attempt; stopUnlockCamera();
    if (persist && standalone) persistResume(raw);
    else if (persist) { try { localStorage.removeItem(lockKey()); } catch { } }
    saveDraft(!!o.fieldKey);
    logDiagnostic('unlock', 'unlocked', { taskId: publicTask?.id });
    notice = o.fieldKey ? uiText('Atļauts viens labojums pieprasītajā laukā.') : uiText('Darbs atbloķēts. Atbildes saglabātas.');
}

// Darba vides pārnešana uz citu ierīci: saturs šifrēts ar vienreizēju 6 ciparu kodu (PBKDF2-SHA-256 → AES-GCM).
async function pinKey(pin, salt) { const base = await crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
async function sealWithPin(obj, pin) {
    const raw = enc.encode(JSON.stringify(obj)), z = await zip(raw), body = z && z.length < raw.length ? z : raw;
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await pinKey(pin, salt), body));
    const out = new Uint8Array(2 + 16 + 12 + c.length); out.set([1, body === z ? 1 : 0]); out.set(salt, 2); out.set(iv, 18); out.set(c, 30); return b64(out);
}
async function openWithPin(s, pin) {
    const b = unb64(String(s).trim()); if (b.length < 40 || b[0] !== 1) throw Error('Pārneses dati ir bojāti.');
    let p; try { p = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(18, 30) }, await pinKey(pin, b.slice(2, 18)), b.slice(30))); } catch { throw Error('Nepareizs kods. Ieraksti 6 ciparus, kas redzami datora ekrānā.'); }
    return JSON.parse(dec.decode(b[1] ? await unzip(p) : p));
}
