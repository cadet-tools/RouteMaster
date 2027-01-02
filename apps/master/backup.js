// Password protected instructor archive. Never copy participant drafts, temporary
// handoffs, cookies or data belonging to the original RouteCheck installation.
const instructorBackup = (() => {
    const prefix = 'route-suite:v1:';
    const preferences = /^(master-profile|instructor-(check|sound)|language|ui-language|appearance(-bg)?)$/;
    const records = /^(assignment|results|managed-review|incidents|starts):[\w-]{1,100}:[\w-]{1,100}:[\w-]{1,100}$/;
    const workspace = /^routemaster:route(cards|check):v1:v4:workspace$/;
    // RouteMap projects and published map versions (docs/MAP-INTEGRATION.md). Map images are not here: they are too large.
    const maps = /^(map|map-pub):[\w-]{1,100}$/;
    // RouteGo courses with the codes of the controls, issued versions and results (docs/ROUTE-DATA-CONTRACTS.md).
    const courses = /^go-(course|issue|results|preset):[\w-]{1,100}$/;
    // Own coordinate readers and print profiles of RouteMap Studio (apps/map/setups.js); the engine cleans every item again when they are read.
    const setups = item => item && Number.isSafeInteger(item.v) && item.v > 0 && [item.readers,item.presets].every(list => Array.isArray(list) && list.length <= 200 && list.every(x => x && typeof x === 'object' && /^[\w-]{1,60}$/.test(x.id)));
    const encoder = new TextEncoder(), ownerMark = 'route-suite:license:owner';
    const marker = encoder.encode('RouteMaster-instructors-v1\n');
    const permitted = key => {
        if (workspace.test(key)) return true;
        if (!key.startsWith(prefix)) return false;
        const id = key.slice(prefix.length);
        return id === 'master' || id === 'inbox' || id === 'notices' || id === 'card-templates' || id === 'map-setups' || preferences.test(id) || records.test(id) || maps.test(id) || courses.test(id) || /^managed-draft:[\w-]{1,100}:[\w-]{1,100}$/.test(id);
    };
    const keys = () => Object.keys(localStorage).filter(permitted);
    const hasWork = () => keys().some(key => { const id = key.slice(prefix.length); return !preferences.test(id) && id !== 'inbox' && id !== 'notices'; });
    function validate(key,raw) {
        if (!permitted(key) || typeof raw !== 'string') throw Error();
        const id = key.slice(prefix.length);
        if (id === 'appearance') { if (!STYLES.some(([value]) => value === raw)) throw Error(); return; }
        if (id === 'appearance-bg') { if (!/^#[a-f0-9]{6}$/i.test(raw)) throw Error(); return; }
        if (id === 'ui-language') { if (!['lv','en'].includes(raw)) throw Error(); return; }
        const item = JSON.parse(raw,(key,value) => {
            if (['__proto__','constructor','prototype'].includes(key)) throw Error();
            return value;
        });
        if (workspace.test(key)) {
            if (item.v !== 4 || !item.tasks || Array.isArray(item.tasks) || typeof item.tasks !== 'object') throw Error();
            for (const [task,r] of Object.entries(item.tasks)) {
                if (!routeSuite.id(task) || task in Object.prototype || task !== r?.id || !Array.isArray(r.refs) || !Array.isArray(r.subs)) throw Error();
            }
        } else if (id === 'master') {
            for (const list of [item.groups,item.activities,item.people]) {
                if (!Array.isArray(list) || list.some(x => !routeSuite.id(x?.id) || typeof x.name !== 'string')) throw Error();
            }
            if (!item.final || item.activities.some(x => !Array.isArray(x.groups) || x.groups.some(g => !routeSuite.id(g)))) throw Error();
        } else if (maps.test(id)) {
            // A newer `v` is accepted: one map from a newer version must not block the whole backup or Drive copy.
            const [type,map] = id.split(':');
            if (item?.schema !== (type === 'map' ? 'map.project' : 'map.published') || item.id !== map || !Number.isSafeInteger(item.v) || item.v < 1 || raw.length > 2e6) throw Error();
            if (typeof routeMapStore !== 'undefined') routeMapStore.validate(key,raw);
        } else if (courses.test(id)) {
            const [type,course] = id.split(':');
            if (item?.schema !== type.replace('-','.') || item.id !== course || !Number.isSafeInteger(item.v) || item.v < 1 || raw.length > 4e6) throw Error();
            if (typeof routeGoStore !== 'undefined') routeGoStore.validate(key,raw);
        } else if (id === 'inbox') {
            // Remote submission inboxes: ids and keys, and the leader's own confirmed
            // address for e-mail notices (no participant data).
            if (!Array.isArray(item.boxes) || item.boxes.length > 6 || item.boxes.some(b => !/^[a-f0-9]{20}$/.test(b?.id) || !/^[a-f0-9]{32}$/.test(b?.key) || !Number.isSafeInteger(b?.expires)) ||
                (item.mail !== undefined && (typeof item.mail?.email !== 'string' || item.mail.email.length > 254 || !/^[a-f0-9]{32}$/.test(item.mail.secret)))) throw Error();
        } else if (id === 'card-templates') {
            // RouteCards templates: column definitions and grading settings, no legs, answers or participants.
            if (!Array.isArray(item) || item.length > 40 || item.some(x => !routeSuite.id(x?.id) || typeof x.name !== 'string' || x.name.length > 60 || !x.cfg || !x.modes || (x.columns !== null && !Array.isArray(x.columns))) || raw.length > 5e5) throw Error();
        } else if (id === 'map-setups') {
            if (!setups(item) || raw.length > 2e5) throw Error();
        } else if (id === 'notices') {
            // V5.12.7: notifications and review records (with their history) - metadata only, no work content or keys.
            // Restoring them never contacts the server or re-sends anything; deleted notices stay deleted (dismissed list).
            const str = (v, n) => v === undefined || (typeof v === 'string' && v.length <= n);
            if (!Array.isArray(item.items) || item.items.length > 200 || item.items.some(x => !x || typeof x !== 'object' || !str(x.id, 400) || !x.id || !str(x.title, 1000) || !str(x.detail, 4000) || !str(x.href, 2000) || !Number.isFinite(x.at))) throw Error();
            const obj = v => v === undefined || (v && typeof v === 'object' && !Array.isArray(v));
            if (!obj(item.cases) || !obj(item.dismissed) || !obj(item.seen)) throw Error();
            if (Object.values(item.cases || {}).some(c => !c || typeof c !== 'object' || !str(c.id, 400) || !c.id || !['held','failed','quarantine','security'].includes(c.type) || (c.history !== undefined && (!Array.isArray(c.history) || c.history.length > 40)))) throw Error();
            if (JSON.stringify(item).length > 2e6) throw Error();
        } else if (records.test(id)) {
            const [type,,,task] = id.split(':');
            if (type === 'incidents') { if (!Number.isSafeInteger(item.count)) throw Error(); }
            else if (type === 'starts') { if (!Array.isArray(item) || item.length > 500 || item.some(x => !x || typeof x !== 'object' || typeof x.id !== 'string' || !Number.isFinite(+x.at))) throw Error(); }
            else if (type === 'managed-review') { if (item.id !== task || item.keys?.signPriv) throw Error(); }
            else if (item.task !== task || (type === 'results' ? !Array.isArray(item.results) : typeof item.title !== 'string')) throw Error();
        } else if (id.startsWith('instructor-') ? typeof item !== 'boolean' : typeof item !== 'string') throw Error();
    }
    async function keyFor(password,salt) {
        const key = await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);
        return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},key,
            {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    }
    async function download(password) {
        const entries = keys().map(key => [key,localStorage.getItem(key)]);
        for (const [key,raw] of entries) validate(key,raw);
        // Where there are accounts, the copy says whose it is (docs/ACCOUNTS-LICENSING.md, section 5).
        if (window.routeLicence?.me()) entries.push([ownerMark,JSON.stringify(routeLicence.me())]);
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await keyFor(password,salt);
        const sealed = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:marker},key,encoder.encode(JSON.stringify(entries)));
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([marker,salt,iv,sealed],{type:'application/octet-stream'}));
        link.download = 'RouteMaster-' + new Date().toISOString().slice(0,10) + '.routebackup';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href),30000);
    }
    async function restore(file,password) {
        if (file.size > 64*1024*1024) throw Error();
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (!marker.every((v,i) => bytes[i] === v)) throw Error();
        const data = bytes.subarray(marker.length);
        const key = await keyFor(password,data.slice(0,16));
        const plain = await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(16,28),additionalData:marker},key,data.slice(28));
        const entries = JSON.parse(new TextDecoder().decode(plain));
        if (!Array.isArray(entries) || !entries.length) throw Error();
        const mark = entries.findIndex(x => x?.[0] === ownerMark);
        if (mark >= 0) { const [,from] = entries.splice(mark,1)[0]; if (window.routeLicence && !routeLicence.same(JSON.parse(from),routeLicence.me())) throw Error('other'); }
        for (const [key,raw] of entries) validate(key,raw);
        if (hasWork()) throw Error('occupied');
        const undo = new Map();
        try {
            for (const [key,value] of entries) {
                if (undo.has(key)) throw Error();
                undo.set(key,localStorage.getItem(key));
                localStorage.setItem(key,value);
            }
        } catch (error) {
            for (const [key,raw] of [...undo].reverse()) {
                if (raw === null) localStorage.removeItem(key);
                else localStorage.setItem(key,raw);
            }
            throw error;
        }
    }
    return {download,restore,hasWork,keys,validate,permitted};
})();
