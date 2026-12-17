// Sinhronizācija starp ierīcēm (6.24). Nodarbību vadītājs pieslēdzas ar savu Google kontu, un RouteCheck glabā
// darba vides šifrētu kopiju viņa paša Google Drive slēptajā lietotnes mapē (appDataFolder). Šifrē pārlūkā ar
// sinhronizācijas paroli (PBKDF2 → AES-GCM 256) — ne Google, ne rīka autors saturu izlasīt nevar.
// Bez Google klienta ID (js/core/cloud-config.js) sinhronizācija nav pieejama, un nekas netiek sūtīts.
const CLOUD_CFG = (typeof window !== 'undefined' && window.ROUTECHECK_CONFIG) || {};
const CLOUD_ON = /\.apps\.googleusercontent\.com$/.test(String(CLOUD_CFG.googleClientId || ''));
const CLOUD_META_KEY = 'routemaster:test-instructor:v1:cloud', CLOUD_TOKEN_KEY = 'routemaster:test-instructor:v1:cloud-session';
const CLOUD_KEY = workspaceStorageKey(CLOUD_META_KEY), CLOUD_FILE = 'routecheck-workspace.rcsync', CLOUD_ITER = 310000;
const CLOUD_SESSION_KEY = workspaceStorageKey(CLOUD_TOKEN_KEY);
const CLOUD_SCOPES = 'openid email profile https://www.googleapis.com/auth/drive.appdata';
const CLOUD_DRIVE = 'https://www.googleapis.com/drive/v3', CLOUD_UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
let cloud = cloudLoad(), cloudTok = '', cloudExp = 0, cloudClient = null, cloudState = cloud.key ? 'auth' : 'off', cloudMsg = '';
let cloudSetupOnLoad = false, cloudBusy = false, cloudAgain = false, cloudTimer = 0, cloudPass = null, cloudUploaded = '', cloudConfirm = '';
function cloudLoad(account = workspaceAccount) {
    if (!account) return {};
    try {
        const x = JSON.parse(localStorage.getItem(workspaceStorageKey(CLOUD_META_KEY, account)) || 'null');
        return x?.sub === account.sub ? x : {};
    } catch { return {}; }
}
function cloudSave() { if (workspaceAccount) try { localStorage.setItem(CLOUD_KEY, JSON.stringify(cloud)); } catch { } }
const cloudLinked = () => !!(workspaceAccount && cloud.key && cloud.sub === workspaceAccount.sub);
const cloudTokenOk = () => !!workspaceAccount && !!cloudTok && Date.now() < cloudExp;
function cloudClearSession() {
    cloudTok = ''; cloudExp = 0;
    try { sessionStorage.removeItem(CLOUD_SESSION_KEY); } catch { }
}
function cloudRestoreSession() {
    if (!CLOUD_ON || !workspaceAccount || cloud.sub !== workspaceAccount.sub) return;
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(CLOUD_SESSION_KEY) || 'null'); } catch { return; }
    if (!saved || saved.sub !== workspaceAccount.sub || typeof saved.token !== 'string' || !saved.token ||
        !Number.isFinite(saved.expires) || saved.expires <= Date.now()) return cloudClearSession();
    cloudTok = saved.token; cloudExp = saved.expires;
    cloudSetupOnLoad = saved.setup === true;
}
function cloudRememberSession() {
    if (!cloudTokenOk()) return;
    try { sessionStorage.setItem(CLOUD_SESSION_KEY, JSON.stringify({ sub: workspaceAccount.sub, token: cloudTok, expires: cloudExp })); } catch { }
}
cloudRestoreSession();

// ---------- Šifrēšana ----------
async function cloudDerive(pass, salt) {
    const base = await crypto.subtle.importKey('raw', enc.encode(String(pass).normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
    return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: CLOUD_ITER }, base, 256));
}
async function cloudAes(key) { return crypto.subtle.importKey('raw', unb64(key), 'AES-GCM', false, ['encrypt', 'decrypt']); }
async function cloudSeal(obj, key, salt) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), raw = enc.encode(JSON.stringify(obj)), z = await zip(raw).catch(() => null);
    const body = z && z.length < raw.length ? z : raw;
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cloudAes(key), body);
    return JSON.stringify({ format: 'routecheck-cloud', v: 1, kdf: 'PBKDF2-SHA256', iter: CLOUD_ITER, salt, iv: b64(iv), z: body === z ? 1 : 0, data: b64(ct), at: Date.now() });
}
async function cloudOpen(text, key) {
    let f; try { f = typeof text === 'string' ? JSON.parse(text) : text; } catch { throw Error(uiText('Mākoņa fails ir bojāts.')); }
    if (f?.format !== 'routecheck-cloud' || f.v !== 1) throw Error(uiText('Mākoņa fails nav RouteCheck sinhronizācijas fails.'));
    let plain;
    try { plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(f.iv) }, await cloudAes(key), unb64(f.data))); }
    catch { throw Object.assign(Error(uiText('Nepareiza sinhronizācijas parole.')), { badPass: true }); }
    return JSON.parse(dec.decode(f.z ? await unzip(plain) : plain));
}

// ---------- Google pieteikšanās un Drive ----------
function cloudScript() {
    if (window.google?.accounts?.oauth2) return Promise.resolve();
    return new Promise((resolve, reject) => {
        const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
        s.onload = () => resolve(); s.onerror = () => reject(Error(uiText('Neizdevās sazināties ar Google. Pārbaudi interneta savienojumu.')));
        document.head.append(s);
    });
}
let cloudAuthorizing = false;
async function authorizeGoogleWorkspace(expected) {
    if (!CLOUD_ON) throw Error(uiText('Sinhronizācija šajā RouteCheck versijā vēl nav iestatīta (nav Google klienta ID).'));
    if (connectionUnavailable()) throw Error(uiText('Neizdevās sazināties ar Google. Pārbaudi interneta savienojumu.'));
    if (cloudAuthorizing) throw Error(uiText('Google pierakstīšanās jau notiek.'));
    cloudAuthorizing = true;
    try {
        await cloudScript();
        const session = await new Promise((resolve, reject) => {
            const oauth = window.google.accounts.oauth2;
            cloudClient ||= oauth.initTokenClient({ client_id: CLOUD_CFG.googleClientId, scope: CLOUD_SCOPES, callback: () => { } });
            cloudClient.callback = r => {
                if (r.error) return reject(Error(r.error === 'access_denied' ? uiText('Pieslēgšanās atcelta.') : String(r.error_description || r.error)));
                if (!r.access_token || !oauth.hasGrantedAllScopes(r, 'https://www.googleapis.com/auth/drive.appdata'))
                    return reject(Error(uiText('Netika atļauta piekļuve Google Drive lietotnes datiem. Pieslēdzies vēlreiz un atstāj šo atļauju atzīmētu — tur glabāsies tikai RouteCheck šifrētā kopija.')));
                resolve(r);
            };
            cloudClient.error_callback = e => reject(Error(e?.type === 'popup_failed_to_open' ? uiText('Pārlūks bloķēja Google logu — atļauj uznirstošos logus šai lapai.') : uiText('Google logs tika aizvērts. Mēģini vēlreiz.')));
            cloudClient.requestAccessToken({ prompt: expected ? '' : 'select_account', login_hint: expected?.email || undefined });
        });
        const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: 'Bearer ' + session.access_token },
        });
        if (!response.ok) throw Error(uiText('Neizdevās pārbaudīt Google kontu. Pieslēdzies vēlreiz.'));
        const identity = await response.json();
        const account = googleWorkspaceAccount(identity);
        if (!account) throw Error(uiText('Neizdevās pārbaudīt Google kontu. Pieslēdzies vēlreiz.'));
        if (expected && account.sub !== expected.sub)
            throw Error(uiText('Pieslēdzies ar to Google kontu, kas jau savienots ar šo ierīci.'));
        return { account, identity, token: session.access_token, expires: Date.now() + ((+session.expires_in || 3600) - 120) * 1000 };
    } finally { cloudAuthorizing = false; }
}
function googleCloudProfile(identity, account) {
    return { sub: account.sub, email: account.email, name: String(identity.name || '').trim().slice(0, 60), pic: cloudPic(identity.picture), who: Date.now() };
}
async function cloudSignIn() {
    if (!workspaceAccount) throw Error(uiText('Vispirms atver Google konta darba vidi.'));
    const currentCloud = cloud;
    const session = await authorizeGoogleWorkspace({ ...workspaceAccount, email: cloud.email || workspaceAccount.email });
    if (cloud !== currentCloud) throw Error(uiText('Pieslēgšanās atcelta.'));
    Object.assign(cloud, googleCloudProfile(session.identity, session.account));
    cloudSave();
    cloudTok = session.token; cloudExp = session.expires;
    cloudRememberSession();
}
async function openGoogleWorkspace(remember) {
    const session = await authorizeGoogleWorkspace();
    if (standalone || previewMode || presentWin || page !== 'account') return;
    saveWorkspace();
    if (storageError) throw Error(storageError);
    const { account, identity, token, expires } = session;
    const saved = cloudLoad(account);
    // Visas rakstīšanas ir jaunā konta atslēgās; esošās darba vides nemaina.
    localStorage.setItem(workspaceStorageKey(CLOUD_META_KEY, account), JSON.stringify({ ...saved, ...googleCloudProfile(identity, account) }));
    sessionStorage.setItem(workspaceStorageKey(CLOUD_TOKEN_KEY, account), JSON.stringify({ sub: account.sub, token, expires, setup: true }));
    chooseWorkspace(account, remember);
    location.replace(workspaceEntryUrl(false));
}
async function cloudFetch(url, opt = {}) {
    if (!cloudTokenOk()) throw Object.assign(Error('auth'), { auth: true });
    const r = await fetch(url, { ...opt, headers: { ...(opt.headers || {}), Authorization: 'Bearer ' + cloudTok } });
    if (r.status === 401) { cloudClearSession(); throw Object.assign(Error('auth'), { auth: true }); }
    if (!r.ok) throw Error(r.status === 403 || r.status === 429 ? uiText('Google Drive īslaicīgi ierobežo pieprasījumus. Mēģinās vēlreiz pēc brīža.') : uiText`Google Drive kļūda (${r.status}).`);
    return r;
}
async function cloudFind() {
    const q = encodeURIComponent(`name='${CLOUD_FILE}' and trashed=false`);
    const r = await (await cloudFetch(`${CLOUD_DRIVE}/files?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime)&pageSize=10`)).json();
    return r.files?.[0] || null;
}
async function cloudRead(id) { return (await cloudFetch(`${CLOUD_DRIVE}/files/${id}?alt=media`)).text(); }
async function cloudWrite(text, id) {
    const meta = id ? {} : { name: CLOUD_FILE, parents: ['appDataFolder'], mimeType: 'application/json' }, b = 'rc' + Math.random().toString(36).slice(2);
    const body = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${text}\r\n--${b}--`;
    const url = id ? `${CLOUD_UPLOAD}/files/${id}?uploadType=multipart&fields=id,modifiedTime` : `${CLOUD_UPLOAD}/files?uploadType=multipart&fields=id,modifiedTime`;
    return (await cloudFetch(url, { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body })).json();
}

// ---------- Apvienošana ----------
// Ieraksts ar jaunāku izmaiņu laiku (mt) uzvar; darbi, incidenti un atļaujas tiek apvienoti no abām pusēm; dzēstie (tomb) netiek atjaunoti.
function cloudUnion(a = [], b = [], key, pick = x => x) {
    const out = (a || []).map(x => x), at = new Map(out.map((x, i) => [x?.[key], i]));
    for (const y of b || []) { const i = at.get(y?.[key]); if (i === undefined) { at.set(y?.[key], out.length); out.push(y); } else out[i] = pick(out[i], y); }
    return out;
}
function cloudMerge(remote) {
    captureActive();
    const L = workspace, R = remote || {}, tomb = { ...(R.tomb || {}) };
    for (const [k, t] of Object.entries(L.tomb || {})) tomb[k] = Math.max(+t || 0, +tomb[k] || 0);
    let changed = false;
    for (const [rid, r] of Object.entries(R.tasks || {})) {
        if (!r || typeof r.id !== 'string' || r.id !== rid || !Array.isArray(r.refs)) continue;
        if (tomb[rid] && tomb[rid] >= (r.mt || 0)) continue;
        const cur = L.tasks[rid];
        if (!cur) { L.tasks[rid] = r; changed = true; continue; }
        const newer = (r.mt || 0) > (cur.mt || 0), base = newer ? r : cur, other = newer ? cur : r;
        const subs2 = cloudUnion(base.subs, other.subs, 'id', (x, y) => receiptRevision(y.returnRevision) > receiptRevision(x.returnRevision) ? y : x);
        const inc2 = cloudUnion(base.incidents, other.incidents, 'incidentId');
        const perm2 = (base.permissions || []).map(p => p); for (const p of other.permissions || []) mergePermission(perm2, p);
        const grew = subs2.length !== (cur.subs || []).length || inc2.length !== (cur.incidents || []).length || perm2.length !== (cur.permissions || []).length;
        if (newer || grew) { L.tasks[rid] = { ...base, subs: subs2, incidents: inc2, permissions: perm2, mt: Math.max(cur.mt || 0, r.mt || 0) }; changed = true; }
    }
    for (const id of Object.keys(L.tasks)) if (tomb[id] && tomb[id] >= (L.tasks[id].mt || 0)) { delete L.tasks[id]; changed = true; }
    L.tomb = tomb;
    const seen = new Set((L.pending || []).map(x => x.t));
    for (const p of R.pending || []) if (p?.t && !seen.has(p.t)) { (L.pending ||= []).push(p); seen.add(p.t); changed = true; }
    if (!(L.insDefault || []).length && (R.insDefault || []).length) { L.insDefault = R.insDefault; changed = true; }
    const lp = L.profile || {}, rp = R.profile || {};
    if (rp.name && (!lp.name || (+rp.mt || 0) > (+lp.mt || 0)) && (rp.name !== lp.name || rp.check !== lp.check || rp.sound !== lp.sound)) { L.profile = { ...lp, name: String(rp.name).slice(0, 60), check: rp.check !== false, sound: rp.sound !== false, mt: +rp.mt || 0 }; changed = true; }
    return changed;
}
// Pēc apvienošanas ielādē aktīvā ieraksta datus, nemainot atvērto lapu un izvēli.
async function cloudReloadActive() {
    keyCache.clear(); groupOldCopies(); migratePlans();
    if (!workspace.tasks[workspace.activeId]) { const first = sortedTasks()[0]; workspace.activeId = ''; if (first) await activate(first.id); else await createTask(); }
    else {
        const r = workspace.tasks[workspace.activeId];
        title = r.title; group = r.group; school = String(r.school ?? r.published?.school ?? '').trim().slice(0, 100); refs = cp(r.refs);
        cfg = migrateDist({ ...defaultCfg(), ...r.cfg }); given = { ...defaultGiven(), ...r.given }; graded = { ...defaultGraded(), ...r.graded };
        const pubChanged = (publicTask?.id || '') !== (r.published?.id || '');
        publicTask = r.published ? cp(r.published) : null; activeKeys = r.keys || null;
        subs = cp(r.subs || []); incidents = cp(r.incidents || []); permissions = cp(r.permissions || []);
        const k = await encKeyFor(r); encPrivate = k?.enc || null; signPrivate = k?.sign || null;
        if (pubChanged) assignmentLink = '';
        active = Math.min(Math.max(0, active), Math.max(0, subs.length - 1));
    }
    resetRecordStamps(); saveWorkspace();
}

// ---------- Sinhronizācija ----------
const cardFingerprints = new Map();
function cloudCardFingerprint(record) {
    const serialized = JSON.stringify(record);
    let known = cardFingerprints.get(record.id);
    if (known?.serialized === serialized) return known;
    known = { serialized, value: '' };
    known.ready = crypto.subtle.digest('SHA-256', enc.encode(serialized)).then(bytes => {
        known.value = b64(new Uint8Array(bytes));
        if (typeof scheduleCardSyncStatus === 'function') scheduleCardSyncStatus();
        return known.value;
    }).catch(() => '');
    cardFingerprints.set(record.id, known);
    return known;
}
function cardSyncedToDrive(record) {
    const confirmed = globalThis.crypto?.subtle && cloudLinked() && cloud.cardVersions?.[record.id];
    return !!confirmed && cloudCardFingerprint(record).value === confirmed;
}
async function cloudCardVersions(tasks) {
    const pairs = await Promise.all(Object.values(tasks).map(async record => [record.id, await cloudCardFingerprint(record).ready]));
    for (const id of cardFingerprints.keys()) if (!workspace.tasks[id]) cardFingerprints.delete(id);
    return Object.fromEntries(pairs.filter(([, digest]) => digest));
}
function cloudSet(state, msg = '') { cloudState = state; cloudMsg = msg; if (typeof renderCloudIndicator === 'function') renderCloudIndicator(); }
function cloudSoon(ms = 4000) {
    if (!cloudLinked() || standalone || previewMode || presentWin) return;
    clearTimeout(cloudTimer); cloudTimer = setTimeout(() => cloudSync(), ms);
}
async function cloudSync(manual = false) {
    if (!cloudLinked() || standalone || previewMode || presentWin) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return cloudSet('offline');
    if (!cloudTokenOk()) { cloudClearSession(); if (!manual) return cloudSet('auth'); try { await cloudSignIn(); } catch (e) { return cloudSet('auth', e.message); } }
    if (cloudBusy) { cloudAgain = true; return; }
    cloudBusy = true; cloudSet('busy');
    try {
        if (!cloud.who || Date.now() - cloud.who > 7 * 864e5) { try { await cloudWho(); } catch (e) { if (e.auth) throw e; } }
        const file = await cloudFind();
        if (cloud.cardVersions && (!file || file.id !== cloud.fileId || file.modifiedTime !== cloud.remoteMod)) {
            delete cloud.cardVersions; cloudSave();
            if (typeof scheduleCardSyncStatus === 'function') scheduleCardSyncStatus();
        }
        if (file && file.modifiedTime !== cloud.remoteMod) {
            const remote = await cloudOpen(await cloudRead(file.id), cloud.key);
            if (cloudMerge(remote?.workspace)) { await cloudReloadActive(); if (typeof render === 'function') render(); }
        }
        captureActive();
        const snapshot = JSON.stringify({ tasks: workspace.tasks, tomb: workspace.tomb || {}, pending: workspace.pending || [], insDefault: workspace.insDefault || [], profile: workspace.profile || null });
        if (!file || snapshot !== cloudUploaded || file.modifiedTime !== cloud.remoteMod) {
            const copy = JSON.parse(snapshot), target = cloud, key = cloud.key;
            const sealed = await cloudSeal({ workspace: copy, from: profileName() || '', device: String(navigator.userAgent || '').slice(0, 80) }, key, cloud.salt);
            if (cloud !== target || cloud.key !== key) return;
            const out = await cloudWrite(sealed, file?.id);
            const versions = await cloudCardVersions(copy.tasks);
            if (cloud !== target || cloud.key !== key) return;
            cloud.cardVersions = versions;
            cloud.fileId = out.id; cloud.remoteMod = out.modifiedTime; cloudUploaded = snapshot;
        }
        cloud.lastSync = Date.now(); cloudSave(); cloudRememberSession(); cloudSet('ok');
    } catch (e) {
        if (e.auth) cloudSet('auth');
        else if (e.badPass) { cloudClearSession(); cloud.key = ''; cloudSave(); cloudPass = { mode: 'enter' }; cloudSet('pass', e.message); }
        else cloudSet(navigator.onLine === false ? 'offline' : 'error', e.message);
    } finally { cloudBusy = false; if (cloudAgain) { cloudAgain = false; cloudSoon(1000); } }
}
// Google konta vārds un bilde: aizpilda tukšu profilu; bildi rāda tikai šajā ierīcē (netiek likta darba vidē).
const cloudPic = u => /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\/[^\s"'<>()]+$/i.test(String(u || '')) ? String(u).slice(0, 500) : '';
async function cloudWho() {
    const who = await (await cloudFetch('https://www.googleapis.com/oauth2/v3/userinfo')).json();
    const account = googleWorkspaceAccount(who);
    if (!account || account.sub !== workspaceAccount?.sub) {
        cloudClearSession();
        throw Object.assign(Error(uiText('Pieslēdzies ar to Google kontu, kas jau savienots ar šo ierīci.')), { auth: true });
    }
    Object.assign(cloud, googleCloudProfile(who, account));
    if (!profileName() && cloud.name) { setProfileName(cloud.name); profileSuggest = ''; }
    cloudSave();
}
async function cloudConnect() {
    if (!workspaceAccount) throw Error(uiText('Vispirms atver Google konta darba vidi.'));
    if (!cloudTokenOk()) await cloudSignIn();
    const file = await cloudFind();
    cloudPass = file ? { mode: 'enter', fileId: file.id } : { mode: 'new' };
    cloudSet('pass');
}
async function cloudPassword(p1, p2, reset = false) {
    p1 = String(p1 || '');
    if (reset && p1 !== String(p2 || '')) throw Error(uiText('Paroles nesakrīt.'));
    if (p1.length < 8) throw Error(uiText('Sinhronizācijas parolei jābūt vismaz 8 simbolus garai.'));
    if (!cloudTokenOk()) await cloudSignIn();
    const file = await cloudFind();
    if (file && !reset) {
        const f = JSON.parse(await cloudRead(file.id));
        const key = await cloudDerive(p1, f.salt);
        const remote = await cloudOpen(f, key);
        Object.assign(cloud, { key, salt: f.salt, fileId: file.id, remoteMod: '' }); cloudSave(); cloudPass = null;
        if (cloudMerge(remote?.workspace)) await cloudReloadActive();
    } else {
        if (p1 !== String(p2 || '')) throw Error(uiText('Paroles nesakrīt.'));
        const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
        Object.assign(cloud, { key: await cloudDerive(p1, salt), salt, fileId: file?.id || '', remoteMod: file ? '!' : '' });
        delete cloud.cardVersions; cloudSave(); cloudPass = null; cloudUploaded = '';
        if (file && reset) { const out = await cloudWrite(await cloudSeal({ workspace: { tasks: {}, tomb: {} } }, cloud.key, salt), file.id); cloud.remoteMod = out.modifiedTime; cloudSave(); }
    }
    await cloudSync(true);
}
function cloudDisconnect() { clearTimeout(cloudTimer); cloud = workspaceAccount ? { sub: workspaceAccount.sub, email: cloud.email || workspaceAccount.email } : {}; cloudSave(); cloudClearSession(); cloudSetupOnLoad = false; cloudPass = null; cloudUploaded = ''; cloudSet('off'); }

if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') cloudSoon(500); });
    window.addEventListener('online', () => cloudSoon(500));
    setInterval(() => { if (document.visibilityState === 'visible') cloudSoon(0); }, 15000);
}
