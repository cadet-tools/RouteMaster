// Only the local RouteCards instructor screen loads this importer.
// A v4 backup is a private instructor file, never a participant link.
function legacyPanel() {
    if (page !== 'data' || toolContext || standalone || previewMode || WS_KEY !== LOCAL_WS_KEY) return '';
    setTimeout(() => legacyDrive.preload(), 0);
    const en = uiLanguage === 'en';
    const loose = unlinkedCards(), looseWorks = loose.reduce((n, r) => n + (Array.isArray(r.subs) ? r.subs.length : 0), 0);
    const linkBlock = loose.length ? `<section class="card" id="link-cards"><h2>${en ? 'Link cards to RouteMaster' : 'Sasaistīt kartītes ar RouteMaster'}</h2>
        <p>${en ? `${loose.length} cards with ${looseWorks} submissions are in RouteCards but not linked to a RouteMaster activity, so RouteMaster shows no results for them.`
            : `RouteCards ir ${loose.length} kartītes ar ${looseWorks} darbiem, kas nav sasaistītas ar RouteMaster aktivitāti, tāpēc RouteMaster rezultātos tās neredz.`}</p>
        <p class="muted">${en ? 'Creates the in-person activity “Linked from RouteCards” with groups by the card group name, assignments and results. Cards and submissions stay unchanged.'
            : 'Izveido klātienes aktivitāti «Sasaistīts no RouteCards» ar grupām pēc kartītes grupas nosaukuma, uzdevumiem un rezultātiem. Kartītes un darbi netiek mainīti.'}</p>
        <button type="button" class="primary" id="link-cards-run">${en ? 'Link and show results' : 'Sasaistīt un rādīt rezultātus'}</button>
        <p id="link-status" role="status"></p></section>` : '';
    return linkBlock + `<section class="card"><h2>${en ? 'Move from RouteCheck' : 'Pārcelšana no RouteCheck'}</h2>
        <p>${en ? 'Use your own full v4 JSON backup. Close other instructor tabs first. Existing tasks are never replaced. A review file alone cannot restore signing keys.' :
        'Izmanto savu pilno v4 JSON rezerves kopiju. Vispirms aizver citas vadītāja cilnes. Esošos uzdevumus nepārraksta. Pārbaudes failā nav parakstīšanas atslēgu.'}</p>
        <label>${en ? 'Original RouteCheck backup' : 'Sākotnējā RouteCheck kopija'}<input type="file" id="legacy-file" accept=".json,application/json"></label>
        <h3 class="mt">${en ? 'From the old RouteCheck Google Drive copy' : 'No vecās RouteCheck Google Drive kopijas'}</h3>
        <p class="muted">${en ? 'Sign in with the Google account used in RouteCheck and enter the old RouteCheck sync password. The copy is read and decrypted in this browser; it is not changed in Drive.' :
        'Pieslēdzies ar Google kontu, ko lietoji RouteCheck, un ievadi veco RouteCheck sinhronizācijas paroli. Kopiju nolasa un atšifrē šajā pārlūkā; Drive tā netiek mainīta.'}</p>
        ${ROUTE_DRIVE_SPACE ? `<p class="notice">${en ? 'Off in this test environment: that copy holds real data.' : 'Šajā testa vidē izslēgts: tajā kopijā ir īstie dati.'}</p>` : `<label>${en ? 'Old RouteCheck sync password' : 'Vecā RouteCheck sinhronizācijas parole'}<input type="password" id="legacy-drive-password" autocomplete="off"></label>
        <button type="button" class="primary" id="legacy-drive">${en ? 'Load from Google Drive' : 'Ielādēt no Google Drive'}</button>`}
        <p id="legacy-status" role="status"></p></section>`;
}

// The old RouteCheck copy lives in the same Google project app folder. Read only; never write or delete it.
const legacyDrive = (() => {
    const scope = 'openid email https://www.googleapis.com/auth/drive.appdata', api = 'https://www.googleapis.com';
    function preload() {
        if (ROUTE_DRIVE_SPACE) return;
        if (window.google?.accounts?.oauth2 || document.querySelector('script[data-gsi]')) return;
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.dataset.gsi = '';
        document.head.append(script);
    }
    function sessionToken() {
        try {
            const s = JSON.parse(sessionStorage.getItem('route-suite:drive:v1:session') || 'null');
            return s?.token && s.exp > Date.now() ? s.token : '';
        } catch { return ''; }
    }
    // Must start inside the click: popups opened later are blocked.
    function requestToken() {
        const en = uiLanguage === 'en';
        if (!window.google?.accounts?.oauth2) { preload(); throw Error(en ? 'Google sign-in is still loading. Press the button again.' : 'Google pieteikšanās vēl ielādējas. Spied pogu vēlreiz.'); }
        return new Promise((resolve,reject) => {
            const error = () => reject(Error(en ? 'Sign-in failed. Allow the Google popup and app data permission.' : 'Neizdevās pieslēgties. Atļauj Google uznirstošo logu un piekļuvi lietotnes datiem.'));
            google.accounts.oauth2.initTokenClient({client_id:ROUTE_GOOGLE_ID,scope,
                callback:r => r.access_token ? resolve(r.access_token) : error(), error_callback:error
            }).requestAccessToken({prompt:'select_account'});
        });
    }
    async function get(token,path) {
        const res = await fetch(api + path,{cache:'no-store',headers:{Authorization:'Bearer ' + token},signal:AbortSignal.timeout(30000)});
        if (!res.ok) throw Error(uiLanguage === 'en' ? 'Google Drive could not be read. Sign in again.' : 'Neizdevās nolasīt Google Drive. Pieslēdzies vēlreiz.');
        return res;
    }
    async function load(token,password) {
        const en = uiLanguage === 'en';
        const q = new URLSearchParams({spaces:'appDataFolder',q:"name = 'routecheck-workspace.rcsync' and trashed = false",fields:'files(id,modifiedTime)',pageSize:'10'});
        const files = (await (await get(token,'/drive/v3/files?' + q)).json()).files || [];
        if (!files.length) throw Error(en ? 'No old RouteCheck copy in this Google account. Choose the account used in RouteCheck.' : 'Šajā Google kontā nav vecās RouteCheck kopijas. Izvēlies kontu, ko lietoji RouteCheck.');
        files.sort((a,b) => String(b.modifiedTime).localeCompare(String(a.modifiedTime)));
        const text = await (await get(token,'/drive/v3/files/' + encodeURIComponent(files[0].id) + '?alt=media')).text();
        let sealed;
        try { sealed = JSON.parse(text); } catch { sealed = null; }
        if (sealed?.format !== 'routecheck-cloud' || sealed.v !== 1 || typeof sealed.salt !== 'string') throw Error(en ? 'The Drive file is not a RouteCheck sync copy.' : 'Drive fails nav RouteCheck sinhronizācijas kopija.');
        let plain;
        try { plain = await cloudOpen(sealed, await cloudDerive(password, sealed.salt)); }
        catch { throw Error(en ? 'Incorrect old sync password.' : 'Nepareiza vecā sinhronizācijas parole.'); }
        const workspace = plain?.workspace;
        if (!workspace?.tasks || typeof workspace.tasks !== 'object') throw Error(en ? 'The copy is empty or damaged.' : 'Kopija ir tukša vai bojāta.');
        workspace.v ??= 4;
        if (!workspace.profile && plain.from) workspace.profile = {name:String(plain.from).slice(0,60)};
        return JSON.stringify({format:'routecheck-backup',v:4,workspace});
    }
    return {preload,sessionToken,requestToken,load};
})();

// Reuse the exact scoring routines. No asynchronous work while scoring globals are bound.
function legacyResults(record) {
    const saved = [refs, cfg, given, graded];
    try {
        refs = record.refs;
        cfg = migrateDist({ ...defaultCfg(), ...record.cfg });
        given = { ...defaultGiven(), ...record.given };
        graded = { ...defaultGraded(), ...record.graded };
        return record.subs.map(sub => {
            const value = assess(sub);
            if (!Number.isFinite(value.pct)) throw Error();
            const revision = receiptRevision(sub.returnRevision);
            return { id:sub.id, name:sub.name, points:value.points, maximum:value.total, percent:value.pct,
                submissionRevision:revision, updated:sub.updated || 0, reviewRevision:1, revision };
        });
    } finally { [refs,cfg,given,graded] = saved; }
}

async function migrateLegacyBackup(text) {
    const en = uiLanguage === 'en';
    const invalid = () => { throw Error(en ? 'Invalid or incomplete v4 backup. Nothing imported.' : 'Nederīga vai nepilnīga v4 kopija. Nekas nav pārcelts.'); };
    if (!toolCards || toolContext || toolContextInvalid || standalone || previewMode || WS_KEY !== LOCAL_WS_KEY || storageError) invalid();
    const file = JSON.parse(text, (key, value) => {
        if (['__proto__','constructor','prototype'].includes(key)) invalid();
        return value;
    });
    const old = file?.workspace;
    if (file?.format !== 'routecheck-backup' || file.v !== 4 || old?.v !== 4 || !old.tasks ||
        typeof old.tasks !== 'object' || Array.isArray(old.tasks) || !Object.keys(old.tasks).length) invalid();
    return linkToMaster(old, false);
}

// Cards already in RouteCards (restored from a RouteCheck file) but not linked to any Master activity.
function unlinkedCards(tasks = workspace?.tasks || {}) {
    return Object.values(tasks).filter(r => r && !r.routeContext && !r.routeDetached && !(r.cardTemplate && !r.published) &&
        ((Array.isArray(r.subs) && r.subs.length) || r.published));
}
async function linkExistingCards() {
    const en = uiLanguage === 'en';
    if (!toolCards || toolContext || toolContextInvalid || standalone || previewMode || WS_KEY !== LOCAL_WS_KEY || storageError)
        throw Error(en ? 'Open RouteCards from RouteMaster data first.' : 'Atver RouteCards no RouteMaster sadaļas Dati un kopija.');
    captureActive();
    saveWorkspace();
    return linkToMaster(null, true);
}

// RouteMaster calls this in a hidden frame when a received work belongs to a session started without an activity
// (apps/master/intake.js). Only that session is linked: to the activity the leader chose, or to a new one named after it.
async function linkCardFromMaster(task, activity) {
    await appReady;
    if (window.parent === window || !toolCards || toolContext || toolContextInvalid || standalone || previewMode || WS_KEY !== LOCAL_WS_KEY || storageError) throw Error();
    return linkToMaster(null, true, {task, activity});
}

// One path for file, Google Drive and existing cards. Records become Master activity/group assignments,
// RouteCheck reviews and delivered results. Writes are staged and rolled back together.
async function linkToMaster(old, fromCards, pick = null) {
    const en = uiLanguage === 'en';
    const invalid = () => { throw Error(en ? 'Invalid or incomplete v4 backup. Nothing imported.' : 'Nederīga vai nepilnīga v4 kopija. Nekas nav pārcelts.'); };
    const skip = {deleted:0, damaged:0, keys:0, works:0};
    const usable = r => typeof r?.id === 'string' && Array.isArray(r.refs) && r.refs.every(row => row && typeof row === 'object') && typeof r.title === 'string';
    const checkKey = 'routemaster:routecheck:v1:v4:workspace';
    const shared = key => 'route-suite:v1:' + key;
    const changes = new Map(), before = new Map();
    function read(key, fallback) {
        const raw = localStorage.getItem(key);
        before.set(key, raw);
        return raw === null ? fallback : JSON.parse(raw);
    }
    function stage(key, value) {
        if (!before.has(key) && read(key, null) !== null) invalid();
        changes.set(key, JSON.stringify(value));
    }
    const master = read(shared('master'), {activities:[],groups:[],people:[],final:{}});
    master.groups ||= []; master.activities ||= [];
    const cards = read(LOCAL_WS_KEY, null);
    const check = read(checkKey, {v:4,activeId:'',tasks:{},base:''});
    check.tasks ||= {};
    if (before.get(LOCAL_WS_KEY) !== lastSaved || cards?.v !== 4 || check.v !== 4)
        throw Error(en ? 'Close other RouteCards and RouteCheck tabs, reload this page and try again.' : 'Aizver citas RouteCards un RouteCheck cilnes, pārlādē šo lapu un mēģini vēlreiz.');
    const source = fromCards ? Object.fromEntries(unlinkedCards(cards.tasks).filter(r => !pick || r.id === pick.task).map(r => [r.id, r])) : old.tasks;
    // A Google Drive copy also carries deleted tasks (tomb) and older records; skip those instead of failing all.
    const tomb = !fromCards && old.tomb && typeof old.tomb === 'object' ? old.tomb : {};
    const chosen = pick?.activity ? master.activities.find(a => a.id === pick.activity && !a.archived && a.remote !== true) : null;
    if (pick?.activity && !chosen) throw Error(en ? 'The activity is not available.' : 'Aktivitāte vairs nav pieejama.');
    const activity = chosen || {id:crypto.randomUUID(),...(pick ? {created:Date.now()} : {}),name:pick ? String(Object.values(source)[0]?.title || '').trim().slice(0,120) || (en ? 'In person' : 'Klātiene') : fromCards ? (en ? 'Linked from RouteCards' : 'Sasaistīts no RouteCards') : en ? 'RouteCheck import' : 'Pārcelts no RouteCheck',groups:[],tool:'RouteCards',finalApproval:true};
    const groups = new Map();
    const union = (a, b, key) => { const out = [...(a || [])], seen = new Set(out.map(x => x?.[key])); for (const x of b || []) if (x && !seen.has(x[key])) { out.push(x); seen.add(x[key]); } return out; };
    let count = 0, works = 0, skipped = 0, linked = 0, repaired = 0;
    for (const [id,incoming] of Object.entries(source)) {
        if (!routeSuite.id(id) || id in Object.prototype || id !== incoming?.id || !usable(incoming)) { skip.damaged++; continue; }
        if (tomb[id] && +tomb[id] >= (+incoming.mt || 0)) { skip.deleted++; continue; }
        if (cards.tomb?.[id] || check.tomb?.[id]) { skipped++; continue; }
        const existing = cards.tasks[id];
        // Already linked to Master: nothing to do. An unlinked copy in RouteCards is adopted and merged.
        if (existing && existing.routeContext) { skipped++; continue; }
        const reviewed = check.tasks[id];
        if (reviewed) {
            const ctx = reviewed.routeContext;
            const assigned = ctx && routeSuite.id(ctx.activity) && routeSuite.id(ctx.group) &&
                read(shared('assignment:' + routeSuite.suffix(ctx) + ':' + id), null);
            // RouteCheck already holds the Master link: restore it on the RouteCards side (V5.7.5).
            if (assigned && existing) { existing.routeContext = {activity:ctx.activity,group:ctx.group}; repaired++; continue; }
            if (assigned || !existing) { skipped++; continue; }
            incoming.subs = union(incoming.subs, reviewed.subs, 'id');
        }
        let r = incoming;
        if (existing && existing !== incoming) {
            r = existing;
            r.subs = union(r.subs, incoming.subs, 'id');
            r.incidents = union(r.incidents, incoming.incidents, 'incidentId');
            r.keys = r.keys?.encPriv ? r.keys : incoming.keys;
            r.published ||= incoming.published;
        }
        r.incidents = Array.isArray(r.incidents) ? r.incidents : [];
        r.permissions = Array.isArray(r.permissions) ? r.permissions : [];
        const subs = Array.isArray(r.subs) ? r.subs : [];
        r.subs = subs.filter(sub => typeof sub?.id === 'string' && typeof sub.name === 'string' && Array.isArray(sub.answers));
        skip.works += subs.length - r.subs.length;
        let results = [], published = false;
        if (r.published) {
            try {
                const keys = await importTaskKeys(r.keys,r.published);
                published = !!(keys.sign && keys.enc && routeSuite.id(r.published.id) && r.published.ek && r.published.vk);
            } catch { published = false; }
            if (!published) { skip.keys++; continue; }
        }
        // Submissions are kept even when the card is no longer published; grading needs only the stored answers.
        if (r.subs.length) {
            if (!r.keys?.encPriv) { skip.keys++; continue; }
            try { results = legacyResults(r); } catch { skip.damaged++; continue; }
        }
        delete r.routeContext;
        delete r.routeReviewRevision;
        migratePermissions(r);
        cards.tasks[id] = r;
        existing ? linked++ : count++;
        if (r.cardTemplate && !r.published && !r.subs.length) continue;
        const label = String(r.group || r.published?.group || '').trim().slice(0,60);
        const name = label || (en ? 'No group' : 'Bez grupas') + ' · ' + r.title.slice(0,60);
        const key = JSON.stringify([String(r.school || ''),label || id]);
        if (!groups.has(key)) {
            // Reuse a Master group with the same name so repeated imports do not duplicate groups.
            let group = master.groups.find(g => g?.name === name);
            if (!group) { group = {id:crypto.randomUUID(), name}; master.groups.push(group); }
            groups.set(key,group);
            if (!activity.groups.includes(group.id)) activity.groups.push(group.id);
        }
        r.routeContext = {activity:activity.id,group:groups.get(key).id};
        const suffix = routeSuite.suffix(r.routeContext) + ':' + id;
        const assignment = {task:id,title:r.title};
        if (published) {
            // Recreate only the public link. Never import an old host or instructor URL.
            Object.assign(assignment,{publication:r.published.id,reviewRevision:1,learner:'#task=' + await packObj(r.published)});
        } else if (r.subs.length) Object.assign(assignment,{reviewRevision:1,inactive:true});
        else assignment.draft = true;
        if (published || r.subs.length) {
            const review = {...r,keys:{encPriv:r.keys.encPriv,encPub:r.keys.encPub},
                incidents:[],permissions:[],routeReviewRevision:1};
            check.tasks[id] = review;
            check.activeId ||= id;
            stage(shared('managed-review:' + suffix), {...review,subs:[]});
            stage(shared('results:' + suffix), {task:id,reviewRevision:1,results});
            works += r.subs.length;
        }
        stage(shared('assignment:' + suffix), assignment);
        stage(shared('incidents:' + suffix), {count:r.incidents.length});
    }
    const notes = (en ? [['deleted in RouteCheck',skip.deleted],['without valid keys',skip.keys],['damaged',skip.damaged],['damaged submissions',skip.works]]
        : [['RouteCheck dzēsti',skip.deleted],['bez derīgām atslēgām',skip.keys],['bojāti',skip.damaged],['bojāti iesniegumi',skip.works]])
        .filter(([,n]) => n).map(([label,n]) => label + ': ' + n).join(', ');
    const total = count + linked + repaired;
    if (pick && !total) throw Error(notes || (en ? 'The task is not in RouteCards.' : 'Uzdevuma RouteCards vairs nav.'));
    if (!total) return (fromCards ? (en ? 'All RouteCards cards are already linked to RouteMaster.' : 'Visas RouteCards kartītes jau ir sasaistītas ar RouteMaster.')
        : (en ? 'Nothing new to import. Already imported or deleted: ' : 'Nav jaunu ierakstu. Jau pārcelti vai dzēsti: ') + skipped) + (notes ? ' ' + notes + '.' : fromCards ? '' : '.');
    const what = en ? [count && `import ${count} new records`, linked && `link ${linked} existing cards`, repaired && `restore the link of ${repaired} cards`].filter(Boolean).join(' and ')
        : [count && `pārcelt ${count} jaunus ierakstus`, linked && `sasaistīt ${linked} esošās kartītes`, repaired && `atjaunot saiti ${repaired} kartītēm`].filter(Boolean).join(' un ');
    if (!pick && !confirm(en ? `RouteMaster will ${what} with ${works} submissions and results. Already linked: ${skipped}.${notes ? ' Skipped: ' + notes + '.' : ''}` :
        `RouteMaster ${what} ar ${works} iesniegumiem un rezultātiem. Jau sasaistīti — ${skipped}.${notes ? ' Izlaisti: ' + notes + '.' : ''}`)) return '';
    if (activity.groups.length && !chosen) master.activities.push(activity);
    if (!fromCards) {
        if (!cards.insDefault?.length && Array.isArray(old.insDefault)) cards.insDefault = old.insDefault.filter(x => typeof x === 'string').map(x => x.slice(0,60));
        for (const [key,value] of [['master-profile',String(old.profile?.name || '').slice(0,60)],['instructor-check',old.profile?.check],['instructor-sound',old.profile?.sound]]) {
            if ((typeof value === 'boolean' || (key === 'master-profile' && value)) && read(shared(key),null) === null) stage(shared(key),value);
        }
    }
    // Undecrypted QR retain their encrypted form in the intake queue.
    const pending = check.pending ||= [];
    for (const entry of [...(fromCards ? cards.pending || [] : Array.isArray(old.pending) ? old.pending : [])]) {
        if (typeof entry?.t !== 'string' || !looksLikePacket(entry.t)) continue;
        if (!pending.some(item => item.t === entry.t)) pending.push({t:entry.t,at:String(entry.at || dt())});
    }
    stage(LOCAL_WS_KEY,cards);
    if (check.activeId || pending.length) stage(checkKey,check);
    stage(shared('master'),master);
    for (const [key,raw] of before) if (localStorage.getItem(key) !== raw) throw Error(en ? 'Data changed. Retry.' : 'Dati mainījās. Mēģini vēlreiz.');
    const written = [];
    try {
        for (const [key,value] of changes) { localStorage.setItem(key,value); written.push(key); }
    } catch (error) {
        for (const key of written.reverse()) {
            const raw = before.get(key);
            if (raw === null) localStorage.removeItem(key);
            else localStorage.setItem(key,raw);
        }
        throw error;
    }
    if (pick) return true;
    // Work that waits on this device for the link (apps/master/intake.js) is received next.
    location.replace('../' + (fromCards && /"state":"waiting"/.test(localStorage.getItem('route-suite:v1:intake-kept') || '') ? '#inbox' : activity.groups.length || repaired ? '#results' : 'routecards/'));
    return '';
}

document.addEventListener('click', async event => {
    const button = event.target.closest?.('#link-cards-run');
    if (!button) return;
    const status = document.getElementById('link-status');
    button.disabled = true;
    try { status.textContent = await linkExistingCards(); }
    catch (error) { status.textContent = error instanceof SyntaxError || error instanceof DOMException ? (uiLanguage === 'en' ? 'Check available browser storage.' : 'Pārbaudi brīvo vietu pārlūkā.') : error.message; }
    finally { button.disabled = false; }
});

document.addEventListener('click', async event => {
    const button = event.target.closest?.('#legacy-drive');
    if (!button) return;
    const status = document.getElementById('legacy-status'), input = document.getElementById('legacy-drive-password');
    const en = uiLanguage === 'en', password = input.value;
    if (!password) { status.textContent = en ? 'Enter the old RouteCheck sync password.' : 'Ievadi veco RouteCheck sinhronizācijas paroli.'; return input.focus(); }
    button.disabled = true;
    try {
        const pendingToken = legacyDrive.sessionToken() || legacyDrive.requestToken();
        status.textContent = en ? 'Reading the old copy…' : 'Nolasa veco kopiju…';
        const backup = await legacyDrive.load(await pendingToken, password);
        input.value = '';
        status.textContent = await migrateLegacyBackup(backup);
    } catch (error) {
        status.textContent = error instanceof SyntaxError || error instanceof DOMException ?
            (en ? 'Check the connection and available browser storage.' : 'Pārbaudi savienojumu un brīvo vietu pārlūkā.') : error.message;
    } finally { button.disabled = false; }
});

document.addEventListener('change', async event => {
    const input = event.target;
    if (input.id !== 'legacy-file' || !input.files?.length) return;
    const status = document.getElementById('legacy-status');
    input.disabled = true;
    try { status.textContent = await migrateLegacyBackup(await input.files[0].text()); }
    catch (error) {
        status.textContent = error instanceof SyntaxError || error instanceof DOMException ?
            (uiLanguage === 'en' ? 'Check the backup format and available browser storage.' : 'Pārbaudi kopijas formātu un brīvo vietu pārlūkā.') : error.message;
    } finally { input.value = ''; input.disabled = false; }
});
