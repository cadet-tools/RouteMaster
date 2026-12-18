// Only the local RouteCards instructor screen loads this importer.
// A v4 backup is a private instructor file, never a participant link.
function legacyPanel() {
    if (page !== 'data' || toolContext || standalone || previewMode || WS_KEY !== LOCAL_WS_KEY) return '';
    const en = uiLanguage === 'en';
    return `<section class="card"><h2>${en ? 'Move from RouteCheck' : 'Pārcelšana no RouteCheck'}</h2>
        <p>${en ? 'Use your own full v4 JSON backup. Close other instructor tabs first. Existing tasks are never replaced. A review file alone cannot restore signing keys.' :
        'Izmanto savu pilno v4 JSON rezerves kopiju. Vispirms aizver citas vadītāja cilnes. Esošos uzdevumus nepārraksta. Pārbaudes failā nav parakstīšanas atslēgu.'}</p>
        <label>${en ? 'Original RouteCheck backup' : 'Sākotnējā RouteCheck kopija'}<input type="file" id="legacy-file" accept=".json,application/json"></label>
        <p id="legacy-status" role="status"></p></section>`;
}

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
    const cards = read(LOCAL_WS_KEY, null);
    const check = read(checkKey, {v:4,activeId:'',tasks:{},base:''});
    if (before.get(LOCAL_WS_KEY) !== lastSaved || cards?.v !== 4 || check.v !== 4) invalid();
    const activity = {id:crypto.randomUUID(),name:en ? 'RouteCheck import' : 'Pārcelts no RouteCheck',groups:[],tool:'RouteCards',finalApproval:true};
    const groups = new Map();
    let count = 0, works = 0, skipped = 0;
    for (const [id,r] of Object.entries(old.tasks)) {
        if (!routeSuite.id(id) || id in Object.prototype || id !== r?.id || !Array.isArray(r.refs) ||
            !r.refs.every(row => row && typeof row === 'object') || typeof r.title !== 'string' ||
            !Array.isArray(r.subs) || !Array.isArray(r.incidents) ||
            !r.subs.every(sub => typeof sub?.id === 'string' && typeof sub.name === 'string' && Array.isArray(sub.answers))) invalid();
        if (cards.tasks[id] || check.tasks[id] || cards.tomb?.[id] || check.tomb?.[id]) { skipped++; continue; }
        delete r.routeContext;
        delete r.routeReviewRevision;
        migratePermissions(r);
        cards.tasks[id] = r;
        count++;
        if (r.cardTemplate && !r.published && !r.subs.length) continue;
        const label = String(r.group || r.published?.group || '').trim().slice(0,60);
        const key = JSON.stringify([String(r.school || ''),label || id]);
        if (!groups.has(key)) {
            const group = {id:crypto.randomUUID(), name:label || (en ? 'No group' : 'Bez grupas') + ' · ' + r.title.slice(0,60)};
            groups.set(key,group);
            master.groups.push(group);
            activity.groups.push(group.id);
        }
        r.routeContext = {activity:activity.id,group:groups.get(key).id};
        const suffix = routeSuite.suffix(r.routeContext) + ':' + id;
        const assignment = {task:id,title:r.title};
        if (r.published) {
            const keys = await importTaskKeys(r.keys,r.published);
            if (!keys.sign || !keys.enc || !routeSuite.id(r.published.id) || !r.published.ek || !r.published.vk) invalid();
            // Recreate only the public link. Never import an old host or instructor URL.
            Object.assign(assignment,{publication:r.published.id,reviewRevision:1,learner:'#task=' + await packObj(r.published)});
            const review = {...r,keys:{encPriv:r.keys.encPriv,encPub:r.keys.encPub},
                incidents:[],permissions:[],routeReviewRevision:1};
            check.tasks[id] = review;
            check.activeId ||= id;
            stage(shared('managed-review:' + suffix), {...review,subs:[]});
            stage(shared('results:' + suffix), {task:id,reviewRevision:1,results:legacyResults(r)});
            works += r.subs.length;
        } else {
            if (r.subs.length) invalid();
            assignment.draft = true;
        }
        stage(shared('assignment:' + suffix), assignment);
        stage(shared('incidents:' + suffix), {count:r.incidents.length});
    }
    if (!count) return en ? 'All tasks already exist or were deleted.' : 'Visi uzdevumi jau ir pārcelti vai iepriekš dzēsti.';
    if (!confirm(en ? `Import ${count} records and ${works} submissions? Skipped: ${skipped}.` :
        `Pārcelt ${count} ierakstus un ${works} iesniegumus? Izlaisti esošie vai dzēstie ieraksti — ${skipped}.`)) return '';
    if (groups.size) master.activities.push(activity);
    if (!cards.insDefault?.length && Array.isArray(old.insDefault)) cards.insDefault = old.insDefault.filter(x => typeof x === 'string').map(x => x.slice(0,60));
    for (const [key,value] of [['master-profile',String(old.profile?.name || '').slice(0,60)],['instructor-check',old.profile?.check],['instructor-sound',old.profile?.sound]]) {
        if ((typeof value === 'boolean' || (key === 'master-profile' && value)) && read(shared(key),null) === null) stage(shared(key),value);
    }
    // Undecrypted QR retain their encrypted form in the intake queue.
    const pending = check.pending ||= [];
    for (const entry of Array.isArray(old.pending) ? old.pending : []) {
        if (typeof entry?.t !== 'string' || !looksLikePacket(entry.t)) invalid();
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
    location.replace('../' + (groups.size ? '#activities/' + activity.id : 'routecards/'));
    return '';
}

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
