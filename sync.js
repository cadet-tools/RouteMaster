const ROUTE_GOOGLE_ID = "675664221954-jcgt3djpgr5v559ubkd5i60sm7mm516h.apps.googleusercontent.com";
// One encrypted snapshot per browser. Only its owner updates that file.
// Vector clocks make concurrent offline changes distinguishable from stale copies.
const routeDrive = (() => {
    const master = document.documentElement.dataset.familyRoot === './';
    const metaKey = 'route-suite:drive:v1', sessionKey = metaKey + ':session';
    const api = 'https://www.googleapis.com', prefix = 'RouteMaster-v1-';
    const bytes = s => new TextEncoder().encode(s);
    const encode = a => btoa(String.fromCharCode(...new Uint8Array(a)));
    const decode = s => Uint8Array.from(atob(s),c => c.charCodeAt(0));
    const hash = async s => encode(await crypto.subtle.digest('SHA-256',bytes(s)));
    const meta = () => JSON.parse(localStorage.getItem(metaKey) || 'null');
    const capture = () => JSON.stringify(instructorBackup.keys().sort().map(k => [k,localStorage.getItem(k)]));
    const session = () => JSON.parse(sessionStorage.getItem(sessionKey) || 'null');
    const messages = {
        queued:['Izmaiņas vēl nav nosūtītas','Changes not yet sent'],
        tabs:['Aizver citas RouteCards un RouteCheck cilnes, lai saņemtu izmaiņas.','Close other RouteCards and RouteCheck tabs to receive changes.'],
        local:['Lokāli','Local'], login:['Pieslēdzies Google','Sign in to Google'],
        ready:['Turpini ar Google','Continue with Google'],
        unlock:['Ievadi sinhronizācijas paroli.','Enter the sync password.'],
        create:['Izveido sinhronizācijas paroli. Saglabā to droši. To nevar atjaunot.','Create a sync password. Keep it safe. It cannot be recovered.'],
        busy:['Sinhronizē…','Syncing…'], ok:['Sinhronizēts','Synced'],
        offline:['Bezsaistē. Izmaiņas ir šajā ierīcē.','Offline. Changes are on this device.'],
        wait:['Atver RouteMaster un pabeidz rediģēšanu vai skenēšanu, lai saņemtu izmaiņas.','Open RouteMaster and finish editing or scanning to receive changes.'],
        wrong:['Nepareiza parole vai bojāta kopija.','Incorrect password or damaged copy.'],
        account:['Šī vide jau piesaistīta citam kontam. Izmanto atsevišķu pārlūka profilu.','This workspace belongs to another account. Use a separate browser profile.'],
        conflict:['Atšķirīgas darba vides. Sinhronizācija apturēta. Saglabā pilnu kopiju katrā ierīcē pirms versijas izvēles.','Different workspaces. Sync paused. Back up each device before selecting a version.'],
        auth:['Neizdevās pieslēgties. Atļauj Google uznirstošo logu un piekļuvi lietotnes datiem.','Sign-in failed. Allow the Google popup and app data permission.'],
        error:['Sinhronizācija neizdevās. Pārbaudi savienojumu un brīvo vietu.','Sync failed. Check your connection and free space.']
    };
    let pending, busy = false, state = 'local', lastList, lastCapture, conflicts;
    const fail = code => { throw Error(code); };
    const en = () => document.documentElement.lang === 'en';
    const tr = (lv,english) => en() ? english : lv;
    const live = s => s && s.epoch === meta()?.epoch && s.exp > Date.now();
    function paint(next = state) {
        state = next;
        const s = session(), m = meta();
        if (state === 'ok' && lastCapture !== capture()) state = 'queued';
        const label = messages[state][+en()] + (state === 'ok' && m?.time ? ' · ' + new Date(m.time).toLocaleTimeString() : '');
        const badge = document.querySelector('.profile-workspace');
        if (badge && (m || master)) {
            badge.textContent = !m ? tr('Lokāli','Local') : state === 'ok' ? 'Drive ✓' : state === 'busy' ? 'Drive…' : 'Drive !';
            badge.parentElement.title = label;
        }
        for (const el of document.querySelectorAll('[data-drive-status]')) {
            el.textContent = m ? 'Google Drive · ' + label : '';
            el.hidden = !m;
        }
        const box = document.querySelector('#drive');
        if (!box) return;
        box.querySelector('output').textContent = label;
        box.querySelector('strong').textContent = pending?.email || (live(s) ? s.email : '');
        const show = (id,on) => { box.querySelector('#drive-'+id).style.display = on ? '' : 'none'; };
        show('connect',!pending && !live(s));
        box.querySelector('#drive-connect').textContent = window.google?.accounts?.oauth2 ? tr('Turpināt ar Google','Continue with Google') : tr('Pieslēgt Google Drive','Connect Google Drive');
        show('password',!!pending);
        show('repeat',!!pending?.create);
        show('now',live(s));
        show('off',!!pending || live(s));
        show('choose',state === 'conflict' && !!conflicts);
        for (const b of box.querySelectorAll('button')) b.disabled = busy;
        box.querySelector('#drive-remote').disabled = busy || !conflicts?.newest;
        if (!pending) for (const input of box.querySelectorAll('input')) input.value = '';
    }
    function panel(t) {
        return `<div id="drive"><p>${t('Savieno savas ierīces ar vienu Google kontu. RouteMaster, Cards un Check vadītāja dati un atslēgas tiks šifrēti un glabāti tavā Drive. Dalībnieku melnraksti paliek ierīcēs.','Use one Google account across devices. Master, Cards and Check instructor data and keys are encrypted in your Drive. Participant drafts stay on their devices.')}</p>
        <strong></strong><output aria-live="polite"></output>
        <button id="drive-connect" type="button" class="primary">Google Drive</button>
        <div id="drive-password"><label>${t('Sinhronizācijas parole (vismaz 12 rakstzīmes)','Sync password (12 characters minimum)')}<input type="password" autocomplete="off" id="drive-secret"></label>
        <label id="drive-repeat">${t('Atkārto paroli','Repeat password')}<input type="password" autocomplete="off" id="drive-confirm"></label>
        <button type="button" class="primary" id="drive-unlock">${t('Sākt sinhronizāciju','Start sync')}</button></div>
        <div id="drive-choose"><button type="button" id="drive-local">${t('Izmantot šo ierīci visur','Use this device everywhere')}</button>
        <button type="button" id="drive-remote">${t('Ielādēt Drive versiju','Load Drive version')}</button></div>
        <button type="button" id="drive-now">${t('Sinhronizēt tagad','Sync now')}</button>
        <button type="button" id="drive-off">${t('Atvienot','Disconnect')}</button>
        <p class="muted">${t('Lieto personīgā pārlūka profilā. Atvienojot vietējie dati paliek. Pirms ierīces maiņas sagaidi “Sinhronizēts”. Pēc sesijas beigām pieslēdzies vēlreiz.','Use a private browser profile. Disconnecting keeps local data. Wait for “Synced” before switching devices. Reconnect after session expiry.')}</p></div>`;
    }
    async function request(s,path,options = {}) {
        if (s.exp <= Date.now()) fail('login');
        const res = await fetch(api+path,{...options,cache:'no-store',headers:{Authorization:'Bearer '+s.token,...options.headers},signal:AbortSignal.timeout(30000)});
        if (res.status === 401) fail('login');
        if (!res.ok) fail('error');
        return res;
    }
    async function list(s) {
        const files = [];
        let pageToken;
        do {
            const query = new URLSearchParams({spaces:'appDataFolder',q:"trashed = false and name contains '"+prefix+"'",fields:'nextPageToken,incompleteSearch,files(id,name,version)',pageSize:'100'});
            if (pageToken) query.set('pageToken',pageToken);
            const page = await (await request(s,'/drive/v3/files?'+query)).json();
            if (page.incompleteSearch || !Array.isArray(page.files)) fail('error');
            files.push(...page.files.filter(f => /^RouteMaster-v1-[a-f0-9]{32}$/.test(f.name)));
            pageToken = page.nextPageToken;
        } while (pageToken);
        return files.sort((a,b) => a.id.localeCompare(b.id));
    }
    const read = async (s,f) => new Uint8Array(await (await request(s,'/drive/v3/files/'+encodeURIComponent(f.id)+'?alt=media')).arrayBuffer());
    const aes = s => crypto.subtle.importKey('raw',decode(s.key),'AES-GCM',false,['encrypt','decrypt']);
    const params = (s,name,iv) => ({name:'AES-GCM',iv,additionalData:bytes(s.owner+':'+name)});
    async function open(s,f) {
        const a = await read(s,f);
        try {
            if (encode(a.slice(0,16)) !== s.salt) fail('wrong');
            const plain = await crypto.subtle.decrypt(params(s,f.name,a.slice(16,28)),await aes(s),a.slice(28));
            const obj = JSON.parse(new TextDecoder().decode(plain));
            if (!obj.clock[f.name.slice(prefix.length)] || !Object.entries(obj.clock).every(([k,n]) => /^[a-f0-9]{32}$/.test(k) && Number.isSafeInteger(n) && n>0)) fail('wrong');
            check(obj.entries);
            return obj;
        } catch { fail('wrong'); }
    }
    function check(entries) {
        if (!Array.isArray(entries) || new Set(entries.map(([k])=>k)).size !== entries.length) fail('error');
        for (const [k,v] of entries) instructorBackup.validate(k,v);
    }
    async function upload(s,m,files,clock,entries) {
        const name = prefix+m.device, iv = crypto.getRandomValues(new Uint8Array(12));
        const cipher = await crypto.subtle.encrypt(params(s,name,iv),await aes(s),bytes(JSON.stringify({clock,entries})));
        const payload = new Blob([decode(s.salt),iv,cipher],{type:'application/octet-stream'});
        const own = files.filter(f=>f.name===name);
        if (!live(s) || own.length>1) fail('error');
        if (own.length) {
            await request(s,'/upload/drive/v3/files/'+encodeURIComponent(own[0].id)+'?uploadType=media',{method:'PATCH',body:payload});
        } else {
            const b = 'rm'+crypto.randomUUID().replaceAll('-','');
            const body = new Blob(['--'+b+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify({name,parents:['appDataFolder']}),'\r\n--'+b+'\r\nContent-Type: application/octet-stream\r\n\r\n',payload,'\r\n--'+b+'--\r\n'],{type:'multipart/related; boundary='+b});
            await request(s,'/upload/drive/v3/files?uploadType=multipart',{method:'POST',body});
        }
    }
    const covers = (a,b) => Object.entries(b).every(([k,n]) => (a[k] || 0)>=n);
    function apply(entries,m) {
        const previous = JSON.parse(capture());
        const replace = items => {
            for (const key of instructorBackup.keys()) localStorage.removeItem(key);
            for (const [k,v] of items) localStorage.setItem(k,v);
        };
        try {
            replace(entries);
            localStorage.setItem(metaKey,JSON.stringify(m));
        } catch (e) { replace(previous); throw e; }
        window.dispatchEvent(new Event('route-drive-change'));
    }
    const canPull = () => master && !masterIntake.active() && !document.querySelector('#main form:focus-within, #main form[data-editing]');
    async function sync(choice) {
        const s = session(), m = meta();
        if (!live(s)) fail('login');
        if (!navigator.onLine) fail('offline');
        const raw = capture(), digest = await hash(raw), files = await list(s);
        const signature = JSON.stringify(files);
        if (!choice && lastList === signature && lastCapture === raw && digest === m.digest) return;
        const copies = [];
        for (const f of files) copies.push(await open(s,f));
        if (!live(s) || capture() !== raw || JSON.stringify(meta()) !== JSON.stringify(m)) fail('wait');
        const clock = {...m.clock};
        for (const c of copies) for (const [k,v] of Object.entries(c.clock)) clock[k] = Math.max(clock[k] || 0,v);
        const newest = copies.find(c => covers(c.clock,clock));
        const changed = !covers(m.clock,clock);
        const local = JSON.parse(raw);
        check(local);
        const dirty = m.digest ? digest !== m.digest : instructorBackup.hasWork();
        if (m.digest && !copies.some(c=>covers(c.clock,m.clock))) fail('error');
        if (choice && (conflicts?.raw !== raw || conflicts?.signature !== signature)) fail('wait');
        if (changed && (!newest || (dirty && raw !== JSON.stringify(newest.entries))) && !choice) {
            conflicts = {raw,signature,newest};
            fail('conflict');
        }
        let final = raw, pulled = false;
        if (changed && choice !== 'local') {
            if (!newest || !canPull()) fail('wait');
            final = JSON.stringify(newest.entries);
            pulled = true;
        } else if (dirty || !files.length || choice === 'local') {
            clock[m.device] = (clock[m.device] || 0)+1;
            await upload(s,m,files,clock,local);
        }
        const updated = {...m,clock,digest:await hash(final),time:Date.now()};
        if (!live(s) || JSON.stringify(meta()) !== JSON.stringify(m)) fail('wait');
        if (pulled) {
            await navigator.locks.request(metaKey+':editor',{ifAvailable:true},lock => {
                if (!lock) fail('tabs');
                if (!live(s) || capture() !== raw || !canPull()) fail('wait');
                apply(newest.entries,updated);
            });
        } else localStorage.setItem(metaKey,JSON.stringify(updated));
        conflicts = null;
        lastCapture = final;
        lastList = pulled || (!dirty && files.length && !choice) ? signature : null;
        if (capture() !== final) fail('wait');
    }
    async function connect() {
        if (!window.google?.accounts?.oauth2) {
            await new Promise((resolve,reject) => {
                const script = document.createElement('script');
                script.src = 'https://accounts.google.com/gsi/client';
                script.onload = resolve;
                script.onerror = () => reject(Error('auth'));
                document.head.append(script);
            });
            return 'ready';
        }
        const result = await new Promise((resolve,reject) => {
            const error = () => reject(Error('auth'));
            google.accounts.oauth2.initTokenClient({
                client_id: ROUTE_GOOGLE_ID, scope:'openid email https://www.googleapis.com/auth/drive.appdata',
                callback:r => r.access_token ? resolve(r) : error(),error_callback:error
            }).requestAccessToken({prompt:'select_account'});
        });
        const s = {token:result.access_token,exp:Date.now()+(Number(result.expires_in)-60)*1000};
        const user = await (await request(s,'/oauth2/v3/userinfo')).json();
        if (!user.sub || !user.email) fail('auth');
        s.owner = await hash(user.sub);
        s.email = user.email;
        if (meta() && meta().owner !== s.owner) fail('account');
        const files = await list(s);
        if (!files.length && meta()?.digest) fail('error');
        s.create = !files.length;
        s.salt = encode(s.create ? crypto.getRandomValues(new Uint8Array(16)) : (await read(s,files[0])).slice(0,16));
        pending = s;
        return s.create ? 'create' : 'unlock';
    }
    async function unlock() {
        const s = pending, input = document.querySelector('#drive-secret'), repeat = document.querySelector('#drive-confirm');
        if (input.value.length < 12 || (s.create && input.value !== repeat.value)) fail('wrong');
        const material = await crypto.subtle.importKey('raw',bytes(input.value),'PBKDF2',false,['deriveBits']);
        input.value = repeat.value = '';
        s.key = encode(await crypto.subtle.deriveBits({name:'PBKDF2',salt:decode(s.salt),iterations:600000,hash:'SHA-256'},material,256));
        const files = await list(s);
        if (files.length) await open(s,files[0]);
        else if (!s.create) fail('error');
        const m = meta() || {owner:s.owner,device:crypto.randomUUID().replaceAll('-',''),clock:{},epoch:crypto.randomUUID()};
        if (m.owner !== s.owner) fail('account');
        s.epoch = m.epoch;
        localStorage.setItem(metaKey,JSON.stringify(m));
        sessionStorage.setItem(sessionKey,JSON.stringify(s));
        pending = null;
        lastList = null;
        await sync();
    }
    async function run(action = 'now',auto = false) {
        if (busy || window.top !== window || (auto && (document.hidden || pending || !meta()))) return;
        if (auto && !live(session())) {
            sessionStorage.removeItem(sessionKey);
            return paint('login');
        }
        if (auto && !navigator.onLine) return paint('offline');
        if (auto && state === 'conflict') return;
        busy = true;
        if (!auto || capture() !== lastCapture) paint('busy');
        let next = 'ok';
        try {
            if (action === 'connect') next = await connect();
            else if (action === 'off') {
                pending = conflicts = null;
                sessionStorage.removeItem(sessionKey);
                if (meta()) localStorage.setItem(metaKey,JSON.stringify({...meta(),epoch:crypto.randomUUID()}));
                next = meta() ? 'login' : 'local';
            } else {
                const choice = ['local','remote'].includes(action) ? action : '';
                if (choice && !confirm(tr('Vai saglabāji pilnas kopijas? Izvēlētā versija aizstās pārējos datus.','Did you save full backups? The selected version will replace other data.'))) fail('conflict');
                const job = () => action === 'unlock' ? unlock() : sync(choice);
                if (navigator.locks) await navigator.locks.request(metaKey,job);
                else fail('error');
            }
        } catch (e) {
            next = Object.hasOwn(messages,e.message) ? e.message : 'error';
            if (next === 'login') { pending = null; sessionStorage.removeItem(sessionKey); }
        } finally {
            busy = false;
            paint(next);
            
        }
    }
    function start() {
        if (window.top !== window) return;
        // Never replace an active editor's backing store from a different tab.
        if (!master && navigator.locks) {
            const hold = () => navigator.locks.request(metaKey+':editor',{mode:'shared'},
                () => new Promise(resolve => addEventListener('pagehide',()=>resolve(),{once:true})));
            hold();
            addEventListener('pageshow',event=>{ if (event.persisted) location.reload(); });
            const top = document.querySelector('#top');
            if (top) new MutationObserver(()=>paint()).observe(top,{childList:true});
        }
        document.addEventListener('input',e => {
            if (e.target.form && e.target.form.id !== 'intake') e.target.form.dataset.editing = 'true';
        });
        document.addEventListener('submit',e => { delete e.target.dataset.editing; },true);
        addEventListener('route-drive-receipt',()=>{
            if (!live(session()) || state === 'conflict') return;
            paint(navigator.onLine ? 'queued' : 'offline');
            setTimeout(tick,500);
        });
        document.addEventListener('click',e => {
            const button = e.target.closest('#drive button');
            if (button) run(button.id.slice(6));
        });
        const tick = () => run('now',true);
        addEventListener('online',tick);
        addEventListener('offline',()=>{ if (meta()) paint('offline'); });
        document.addEventListener('visibilitychange',tick);
        addEventListener('pageshow',tick);
        addEventListener('focus',tick);
        setInterval(tick,20000);
        setInterval(()=>{ if (!document.hidden && live(session()) && capture() !== lastCapture && state !== 'conflict') tick(); },4000);
        tick();
    }
    return {start,panel,paint};
})();
