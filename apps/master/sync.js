// One encrypted snapshot per browser. Only its owner updates that file.
// Vector clocks make concurrent offline changes distinguishable from stale copies.
const routeDrive = (() => {
    const master = document.documentElement.dataset.familyRoot === './';
    const metaKey = 'route-suite:drive:v1', sessionKey = metaKey + ':session', rememberKey = metaKey + ':remember';
    const api = 'https://www.googleapis.com', prefix = 'RouteMaster-v1-';
    const bytes = s => new TextEncoder().encode(s);
    const encode = a => btoa(String.fromCharCode(...new Uint8Array(a)));
    const decode = s => Uint8Array.from(atob(s),c => c.charCodeAt(0));
    const hash = async s => encode(await crypto.subtle.digest('SHA-256',bytes(s)));
    const meta = () => JSON.parse(localStorage.getItem(metaKey) || 'null');
    const capture = () => JSON.stringify(instructorBackup.keys().sort().map(k => [k,localStorage.getItem(k)]));
    const session = () => JSON.parse(sessionStorage.getItem(sessionKey) || 'null');
    // V5.9.7 «Remember me on this device»: the derived sync key stays in this browser profile (like the local
    // instructor data itself), so a new tab or an expired Google token needs one Google click, not the password.
    // It is bound to the linked account and the Drive salt; disconnect, wipe or a wrong key forget it.
    const remembered = () => {
        try {
            const r = JSON.parse(localStorage.getItem(rememberKey) || 'null'), m = meta();
            return r && m && r.owner === m.owner && typeof r.key === 'string' && typeof r.salt === 'string' ? r : null;
        } catch { return null; }
    };
    const forget = () => localStorage.removeItem(rememberKey);
    const messages = {
        queued:['Izmaiņas vēl nav nosūtītas','Changes not yet sent'],
        tabs:['Aizver citas RouteCards un RouteCheck cilnes, lai saņemtu izmaiņas.','Close other RouteCards and RouteCheck tabs to receive changes.'],
        local:['Lokāli','Local'], login:['Pieslēdzies Google','Sign in to Google'],
        ready:['Turpini ar Google','Continue with Google'],
        unlock:['Ievadi sinhronizācijas paroli.','Enter the sync password.'],
        create:['Izveido RouteMaster sinhronizācijas paroli. Saglabā to droši. To nevar atjaunot. Ja tev bija vecā RouteCheck Google kopija, to pārcel sadaļā Dati un kopija → Pārcelt RouteCheck kopiju.','Create a RouteMaster sync password. Keep it safe. It cannot be recovered. If you had an old RouteCheck Google copy, import it under Data and backup → Import RouteCheck backup.'],
        busy:['Sinhronizē…','Syncing…'], ok:['Sinhronizēts','Synced'],
        offline:['Bezsaistē. Izmaiņas ir šajā ierīcē.','Offline. Changes are on this device.'],
        wait:['Atver RouteMaster un pabeidz rediģēšanu vai skenēšanu, lai saņemtu izmaiņas.','Open RouteMaster and finish editing or scanning to receive changes.'],
        wrong:['Nepareiza parole vai bojāta kopija.','Incorrect password or damaged copy.'],
        account:['Šī vide jau piesaistīta citam kontam. Izmanto atsevišķu pārlūka profilu.','This workspace belongs to another account. Use a separate browser profile.'],
        conflict:['Atšķirīgas darba vides. Sinhronizācija apturēta. Saglabā pilnu kopiju katrā ierīcē pirms versijas izvēles.','Different workspaces. Sync paused. Back up each device before selecting a version.'],
        auth:['Neizdevās pieslēgties. Atļauj Google uznirstošo logu un piekļuvi lietotnes datiem.','Sign-in failed. Allow the Google popup and app data permission.'],
        test:['Testa vidē Google konts ir izslēgts, lai testa dati nesajauktos ar īstajiem. Izmanto vietējo darba vidi.','Google accounts are off in the test environment, so test data stays apart from real data. Use the local workspace.'],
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
        const google = live(s);
        const badge = document.querySelector('.profile-workspace');
        if (badge && (m || master)) {
            badge.textContent = google ? 'Google' : tr('Lokāli','Local');
            const button = badge.parentElement, name = master ? (routeSuite.read('master-profile') || tr('Iestatījumi','Settings')) : '';
            const full = google ? 'Google · ' + s.email : tr('Vietējā darba vide','Local workspace');
            if (master) { button.setAttribute('aria-label',name + ' · ' + full); button.setAttribute('data-tooltip',name + ' · ' + full); }
            const av = button.querySelector('.av');
            const pic = google && /^https:\/\/[\w.-]+\.googleusercontent\.com\//.test(s.pic || '') ? s.pic : '';
            const img = av?.querySelector('.av-img');
            if (av && pic && img?.getAttribute('src') !== pic) {
                img?.remove();
                const el = document.createElement('img');
                Object.assign(el,{className:'av-img',src:pic,alt:'',loading:'lazy',referrerPolicy:'no-referrer'});
                el.onerror = () => el.remove();
                av.append(el); av.classList.remove('empty');
            } else if (!pic) img?.remove();
        }
        indicator(m,google,label);
        // Footer states where the instructor data is right now.
        const where = google ? (state === 'offline' ? tr('Bezsaistē · izmaiņas šajā ierīcē','Offline · changes on this device') : tr('Sinhronizē ar Google Drive','Synced with Google Drive'))
            : m ? tr('Google Drive · jāpieslēdzas','Google Drive · sign in needed') : tr('Dati paliek tavā ierīcē','Data stays on your device');
        for (const el of document.querySelectorAll('.foot-storage')) if (el.textContent !== where) el.textContent = where;
        for (const el of document.querySelectorAll('[data-drive-status]:not(.top)')) {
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
        show('remember-row',!!pending);
        show('now',live(s));
        show('off',!!pending || live(s));
        show('choose',state === 'conflict' && !!conflicts);
        for (const b of box.querySelectorAll('button')) b.disabled = busy;
        box.querySelector('#drive-remote').disabled = busy || !conflicts?.newest;
        if (!pending) for (const input of box.querySelectorAll('input')) input.value = '';
    }
    // RouteCheck header pattern: cloud button with a coloured dot and a coloured line under the header.
    const tone = {ok:'ok',queued:'busy',busy:'busy',wait:'busy',tabs:'busy',offline:'offline',login:'auth',ready:'auth',unlock:'pass',create:'pass',local:''};
    const bar = {busy:'busy',auth:'auth',pass:'pass',offline:'offline',error:'error'};
    const cloudIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 17.8 9 4.75 4.75 0 0 1 17.25 18.5H7Z"/></svg>';
    function indicator(m,google,label) {
        const top = document.querySelector(master ? 'header.top' : '#top');
        if (!top) return;
        const instructor = master ? !document.body.classList.contains('choosing-workspace')
            : document.body.classList.contains('instructor') && !['standalone','present','preview','choosing-workspace'].some(c => document.body.classList.contains(c));
        let button = top.querySelector('.route-cloud');
        const level = !m ? '' : (Object.hasOwn(tone,state) ? tone[state] : 'error');
        gate(instructor);
        // V5.7.5: every instructor tool shows the cloud state, also when working locally.
        if (!instructor) {
            button?.remove();
            if (!master && !m) return;
        } else {
            if (!button) {
                button = document.createElement('button');
                button.type = 'button';
                button.innerHTML = cloudIcon + '<span class="cloud-dot" aria-hidden="true"></span>';
                const before = top.querySelector(master ? '#language' : '[data-a="languageDialog"], .profbtn');
                before ? before.before(button) : top.append(button);
            }
            const text = m ? 'Google Drive · ' + label + (remembered() && !google ? ' · ' + tr('pieslēgties ar vienu klikšķi','one click to reconnect') : '') : tr('Lokāli. Pieslēgt Google Drive sinhronizāciju','Local. Connect Google Drive sync');
            button.className = 'iconbtn ghost cloud-ind route-cloud ' + level;
            if (button.getAttribute('aria-label') !== text) { button.setAttribute('aria-label',text); button.setAttribute('data-tooltip',text); }
        }
        if (m && bar[level]) top.dataset.driveStatus = bar[level];
        else delete top.dataset.driveStatus;
        if (master) top.classList.toggle('connection-offline',!navigator.onLine);
        dispatchEvent(new CustomEvent('route-drive-state',{detail:{state,google}}));
    }
    // V5.12.11: the header cloud opens a small Google Drive panel right there (state, sync now, reconnect, which
    // version to keep, disconnect) — the same controls as in Settings, which stay unchanged.
    function cloudClose() {
        const pop = document.querySelector('.route-cloud-pop');
        if (!pop) return;
        pop.remove();
        document.querySelector('.route-cloud')?.setAttribute('aria-expanded','false');
    }
    function cloudPlace(pop,button) {
        const r = button.getBoundingClientRect(), w = Math.min(380,innerWidth - 16);
        pop.style.width = w + 'px';
        pop.style.top = Math.round(r.bottom + 8) + 'px';
        pop.style.left = Math.round(Math.max(8,Math.min(innerWidth - w - 8,r.right - w))) + 'px';
        pop.style.maxHeight = Math.max(200,innerHeight - r.bottom - 24) + 'px';
    }
    function cloudClick() {
        const button = document.querySelector('.route-cloud');
        if (document.querySelector('.route-cloud-pop')) return cloudClose();
        // Settings already on screen: its panel is the one to use (one #drive on the page).
        if (document.querySelector('#drive')) { document.querySelector('#drive').scrollIntoView({block:'center'}); return; }
        if (!button) return;
        preload();
        // V5.9.7 kept: a remembered device reconnects with this one click (no password); the panel shows the progress.
        if (!live(session()) && remembered() && !pending && state !== 'conflict' && window.google?.accounts?.oauth2) run('connect');
        const settings = (master ? '' : (document.documentElement.dataset.familyRoot || '../')) + '#settings';
        const pop = document.createElement('div');
        pop.className = 'route-cloud-pop';
        pop.setAttribute('role','dialog');
        pop.setAttribute('aria-label','Google Drive');
        pop.innerHTML = `<div class="route-cloud-head"><b>Google Drive</b><button type="button" class="iconbtn ghost" data-cloud-close aria-label="${tr('Aizvērt','Close')}">✕</button></div>` +
            panel(tr) + `<p class="route-cloud-more"><a href="${settings}" data-cloud-settings>${tr('Visi sinhronizācijas iestatījumi','All sync settings')}</a></p>`;
        document.body.append(pop);
        button.setAttribute('aria-expanded','true');
        cloudPlace(pop,button);
        paint();
        (pop.querySelector('#drive button:not([style*="none"])') || pop.querySelector('[data-cloud-close]'))?.focus();
    }
    document.addEventListener('click',e => {
        const pop = document.querySelector('.route-cloud-pop');
        if (!pop) return;
        if (e.target.closest('[data-cloud-close]')) return cloudClose();
        if (e.target.closest('[data-cloud-settings]')) { cloudClose(); if (master) setTimeout(() => document.querySelector('#drive')?.scrollIntoView({block:'center'}),80); return; }
        if (!e.target.isConnected || e.target.closest('.route-cloud-pop, .route-cloud')) return;
        cloudClose();
    });
    document.addEventListener('keydown',e => { if (e.key === 'Escape' && document.querySelector('.route-cloud-pop')) { cloudClose(); document.querySelector('.route-cloud')?.focus(); } });
    addEventListener('resize',() => { const pop = document.querySelector('.route-cloud-pop'), b = document.querySelector('.route-cloud'); if (pop && b) cloudPlace(pop,b); });
    addEventListener('hashchange',cloudClose);
    // Workspace entry choice (RouteCheck pattern) shared by Master, RouteCards and RouteCheck in this tab.
    const entryKey = 'route-suite:entry';
    function entryChoice() {
        const parse = store => { try { const v = JSON.parse(store.getItem(entryKey) || 'null'); return ['google','local'].includes(v?.mode) ? v : null; } catch { return null; } };
        return parse(sessionStorage) || (parse(localStorage)?.remember ? parse(localStorage) : null);
    }
    function chooseEntry(mode,remember) {
        const value = JSON.stringify({mode,remember:!!remember});
        sessionStorage.setItem(entryKey,value);
        if (remember) localStorage.setItem(entryKey,value); else localStorage.removeItem(entryKey);
    }
    function clearEntry() { sessionStorage.removeItem(entryKey); localStorage.removeItem(entryKey); }
    const entered = () => !!entryChoice() || live(session());
    let gated = false;
    // Instructor tools opened directly ask for the workspace first; participant views never do.
    function gate(instructor) {
        if (master || gated || !instructor || entered()) return;
        gated = true;
        const root = new URL(document.documentElement.dataset.familyRoot || '../',location.href);
        root.searchParams.set('return',location.href.slice(root.href.length));
        root.hash = '#account';
        location.replace(root.href);
    }
    // Only a sibling instructor tool of this RouteMaster installation may be a return target.
    function returnTarget() {
        const value = new URLSearchParams(location.search).get('return') || '';
        if (!/^route(cards|check)\//.test(value)) return '';
        const base = new URL('./',location.href).href, target = new URL(value,base);
        return target.origin === location.origin && target.href.startsWith(base + value.slice(0,value.indexOf('/')+1)) ? target.href : '';
    }
    function account() {
        const s = session(), m = meta();
        return {linked:!!m, live:live(s), email:live(s) ? s.email : m?.email || '', name:live(s) ? s.name || '' : ''};
    }
    function preload() {
        if (window.google?.accounts?.oauth2 || document.querySelector('script[data-gsi]')) return;
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.dataset.gsi = '';
        script.onload = () => paint();
        document.head.append(script);
    }
    function panel(t) {
        return `<div id="drive"><p>${t('Savieno savas ierīces ar vienu Google kontu. RouteMaster, Cards un Check vadītāja dati un atslēgas tiks šifrēti un glabāti tavā Drive. Dalībnieku melnraksti paliek ierīcēs.','Use one Google account across devices. Master, Cards and Check instructor data and keys are encrypted in your Drive. Participant drafts stay on their devices.')}</p>
        <strong></strong><output aria-live="polite"></output>
        <button id="drive-connect" type="button" class="primary">Google Drive</button>
        <div id="drive-password"><label>${t('Sinhronizācijas parole (vismaz 12 rakstzīmes)','Sync password (12 characters minimum)')}<input type="password" autocomplete="new-password" id="drive-secret" name="route-sync-secret"></label>
        <label id="drive-repeat">${t('Atkārto paroli','Repeat password')}<input type="password" autocomplete="new-password" id="drive-confirm" name="route-sync-confirm"></label>
        <label class="check" id="drive-remember-row"><input type="checkbox" id="drive-remember">${t('Atcerēties mani šajā ierīcē — paroli vairs neprasīs (tikai personīgai ierīcei)','Remember me on this device — no password next time (personal devices only)')}</label>
        <button type="button" class="primary" id="drive-unlock">${t('Sākt sinhronizāciju','Start sync')}</button></div>
        <div id="drive-choose"><button type="button" id="drive-local">${t('Izmantot šo ierīci visur','Use this device everywhere')}</button>
        <button type="button" id="drive-remote">${t('Ielādēt Drive versiju','Load Drive version')}</button></div>
        <button type="button" id="drive-now">${t('Sinhronizēt tagad','Sync now')}</button>
        <button type="button" id="drive-off">${t('Atvienot','Disconnect')}</button>
        <p class="muted">${t('Lieto personīgā pārlūka profilā. Atvienojot vietējie dati paliek. Pirms ierīces maiņas sagaidi “Sinhronizēts”. Pēc sesijas beigām pieslēdzies vēlreiz (ja ierīce atcerēta — tikai ar Google, bez paroles). Atvienojot ierīce aizmirst paroli.','Use a private browser profile. Disconnecting keeps local data. Wait for “Synced” before switching devices. Reconnect after session expiry (on a remembered device with Google only, no password). Disconnecting forgets the password on this device.')}</p></div>`;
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
    // Notices are partly written by the program itself: every device counts what it has already seen. So two devices can
    // differ without anybody having changed anything. When at most one of them changed the real work since the last
    // sync, the notices are joined and nothing is lost; when both did, or one review record differs, the leader decides.
    const noticeKey = 'route-suite:v1:notices';
    const work = entries => JSON.stringify(entries.filter(([k]) => k !== noticeKey));
    const noticesOf = entries => entries.find(([k]) => k === noticeKey)?.[1];
    function joinNotices(mine,theirs) {
        if (!mine || !theirs || mine === theirs) return mine || theirs || '';
        const a = JSON.parse(mine), b = JSON.parse(theirs), cases = {...b.cases};
        for (const [id,c] of Object.entries(a.cases || {})) {
            if (cases[id] && JSON.stringify(cases[id]) !== JSON.stringify(c)) return null;
            cases[id] = c;
        }
        // A notice deleted on one device stays deleted, unless its content has changed since (family.js, signature).
        const gone = (v,x) => {
            if (!v.dismissed?.[x.id] || v.items.some(y => y.id === x.id)) return false;
            try { const [,group,title,detail,href] = JSON.parse(v.dismissed[x.id]); return JSON.stringify([group,title,detail,href]) === JSON.stringify([x.group || '',x.title,x.detail,x.href]); }
            catch { return false; }
        };
        const items = new Map();
        for (const x of [...a.items,...b.items]) {
            if (gone(a,x) || gone(b,x)) continue;
            const y = items.get(x.id), last = !y || x.at > y.at ? x : y;
            items.set(x.id,y && y.at === x.at ? {...last,read:!!(x.read || y.read)} : last);
        }
        const seen = {...b.seen};
        for (const [k,v] of Object.entries(a.seen || {})) seen[k] = {i:Math.max(v.i,seen[k]?.i || 0),r:Math.max(v.r,seen[k]?.r || 0)};
        return JSON.stringify({...b,...a,cases,seen,dismissed:{...b.dismissed,...a.dismissed},items:[...items.values()].sort((x,y) => y.at-x.at).slice(0,200)});
    }
    async function join(m,local,newest) {
        const mine = work(local), theirs = work(newest);
        if (!m.work || (mine !== theirs && await hash(mine) !== m.work && await hash(theirs) !== m.work)) return null;
        const notices = joinNotices(noticesOf(local),noticesOf(newest));
        if (notices === null) return null;
        const entries = (await hash(mine) !== m.work ? local : newest).filter(([k]) => k !== noticeKey);
        if (notices) entries.push([noticeKey,notices]);
        entries.sort(([a],[b]) => a < b ? -1 : 1);
        check(entries);
        return entries;
    }
    // Remote work reaches every open device by itself, so two devices can hold different new works, starts or requests
    // although nobody edited anything. These records are only ever added: they are taken out here and joined by id. What
    // is left (`rest`) is the leader's own work, where at most one device may have changed something since the last sync.
    const checkKey = 'routemaster:routecheck:v1:v4:workspace', lists = {subs:'id',incidents:'incidentId',permissions:'incidentId'};
    const arrivalKey = /^route-suite:v1:(starts|results):/;
    const checkRest = w => ({base:w?.base || '',pending:w?.pending || [],insDefault:w?.insDefault || [],tomb:w?.tomb || {},
        profile:{name:w?.profile?.name || '',check:w?.profile?.check !== false,sound:w?.profile?.sound !== false}});
    const blank = r => !r.published && !r.routeContext && Object.keys(lists).every(k => !r[k]?.length) && (r.refs || []).every(x => !x.from && !x.to && !x.angle && !x.distance);
    function split(entries) {
        const all = new Map(entries), saved = JSON.parse(all.get(checkKey) || 'null'), ids = [];
        for (const [key,raw] of entries) if (arrivalKey.test(key)) {
            const value = JSON.parse(raw), task = key.split(':').pop();
            for (const x of Array.isArray(value) ? value : value.results) ids.push((Array.isArray(value) ? 'starts:' : 'results:')+task+':'+x.id);
        }
        for (const r of Object.values(saved?.tasks || {})) {
            if (!blank(r)) ids.push('task:'+r.id);
            for (const [list,id] of Object.entries(lists)) for (const x of r[list] || []) ids.push(list+':'+r.id+':'+x[id]);
        }
        const rest = entries.filter(([k]) => k !== noticeKey && k !== checkKey && !arrivalKey.test(k));
        return {all,saved,ids,rest,text:JSON.stringify([rest,checkRest(saved)])};
    }
    // The records known at each own upload (`ids`: record → own clock) tell a new record from one deleted elsewhere.
    async function remember(m,clock,entries) {
        const now = clock[m.device] || 0, {ids,text} = split(entries), known = {};
        for (const id of ids) known[id] = m.ids?.[id] ?? now;
        const gone = Object.keys(m.ids || {}).some(id => !(id in known)) ? now : m.gone || 0;
        // What the leader's own work was at each of the latest own uploads: the copy says which of them it has seen.
        const rests = [...(m.rests || []).filter(([n]) => n !== now),[now,await hash(text)]].slice(-20);
        return {rests,ids:known,gone};
    }
    const without = (x,...names) => JSON.stringify(Object.fromEntries(Object.entries(x).filter(([k]) => !names.includes(k))));
    // The same record with a different content is not joined: null, and the leader decides.
    function union(a = [],b = [],id = 'id') {
        const out = [...a];
        for (const y of b) {
            const i = out.findIndex(x => x[id] === y[id]);
            if (i < 0) out.push(y);
            // Every device notes the moment of reception by its own clock.
            else if (without(out[i],'received') !== without(y,'received')) return null;
        }
        return out;
    }
    async function joinArrivals(m,local,copy) {
        if (!m.ids) return null;
        const mine = split(local), theirs = split(copy.entries), seen = copy.clock[m.device] || 0;
        if ((m.gone || 0) > seen) return null;
        const here = new Set(mine.ids), there = new Set(theirs.ids);
        if (Object.entries(m.ids).some(([id,n]) => n <= seen && (!here.has(id) || !there.has(id)))) return null;
        let base = theirs;
        if (mine.text !== theirs.text) {
            const before = m.rests?.find(([n]) => n === seen)?.[1];
            if (await hash(theirs.text) === before) base = mine;
            else if (await hash(mine.text) !== before) return null;
        }
        const entries = [...base.rest];
        for (const key of new Set([...theirs.all.keys(),...mine.all.keys()])) if (arrivalKey.test(key)) {
            const [a,b] = [theirs,mine].map(x => JSON.parse(x.all.get(key) || 'null'));
            if (!a || !b) { entries.push([key,JSON.stringify(a || b)]); continue; }
            const list = Array.isArray(a) ? union(a,b) : a.reviewRevision === b.reviewRevision && union(a.results,b.results);
            if (!list) return null;
            entries.push([key,JSON.stringify(Array.isArray(a) ? list : {...a,results:list})]);
        }
        if (theirs.saved || mine.saved) {
            const tasks = {...theirs.saved?.tasks};
            for (const [id,r] of Object.entries(mine.saved?.tasks || {})) {
                const old = tasks[id];
                // Opening RouteCheck makes an empty card on each device; one is enough.
                if (!old) { if (!theirs.saved || !blank(r)) tasks[id] = r; continue; }
                if (without(old,'mt',...Object.keys(lists)) !== without(r,'mt',...Object.keys(lists))) return null;
                const joined = {...old,mt:Math.max(old.mt || 0,r.mt || 0)};
                for (const [list,key] of Object.entries(lists)) {
                    const items = union(old[list],r[list],key);
                    if (!items) return null;
                    joined[list] = items;
                }
                tasks[id] = joined;
            }
            const from = theirs.saved || mine.saved;
            entries.push([checkKey,JSON.stringify({...from,...checkRest(base.saved),profile:{...from.profile,...checkRest(base.saved).profile},tasks,activeId:tasks[from.activeId] ? from.activeId : Object.keys(tasks)[0]})]);
        }
        const notices = joinNotices(noticesOf(local),noticesOf(copy.entries));
        if (notices === null) return null;
        if (notices) entries.push([noticeKey,notices]);
        entries.sort(([a],[b]) => a < b ? -1 : 1);
        check(entries);
        return entries;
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
        const differs = changed && !!newest && dirty && raw !== JSON.stringify(newest.entries) && !choice;
        // Both devices saved at the same moment: neither copy knows the other one.
        const ahead = copies.filter(c => !covers(m.clock,c.clock)), apart = changed && !newest && !choice && ahead.length === 1 ? ahead[0] : null;
        const joined = apart ? await joinArrivals(m,local,apart) : differs ? await join(m,local,newest.entries) || await joinArrivals(m,local,newest) : null;
        if (changed && !joined && (!newest || differs) && !choice) {
            conflicts = {raw,signature,newest};
            fail('conflict');
        }
        let final = raw, pulled = false, own = false;
        if (changed && choice !== 'local') {
            if (!(newest || joined) || !canPull()) fail('wait');
            final = JSON.stringify(joined || newest.entries);
            pulled = true;
            // The other device gets the joined notices (and this device's work) too.
            own = !!joined && (!!apart || final !== JSON.stringify(newest.entries));
            if (own) clock[m.device] = (clock[m.device] || 0)+1;
        } else if (dirty || !files.length || choice === 'local') {
            clock[m.device] = (clock[m.device] || 0)+1;
            await upload(s,m,files,clock,local);
        }
        const updated = {...m,clock,digest:await hash(final),work:await hash(work(JSON.parse(final))),...await remember(m,clock,JSON.parse(final)),time:Date.now()};
        if (!live(s) || JSON.stringify(meta()) !== JSON.stringify(m)) fail('wait');
        if (pulled) {
            await navigator.locks.request(metaKey+':editor',{ifAvailable:true},async lock => {
                if (!lock) fail('tabs');
                if (own) await upload(s,m,files,clock,joined);
                if (!live(s) || capture() !== raw || !canPull()) fail('wait');
                apply(JSON.parse(final),updated);
            });
        } else localStorage.setItem(metaKey,JSON.stringify(updated));
        conflicts = null;
        lastCapture = final;
        lastList = (pulled && !own) || (!dirty && files.length && !choice) ? signature : null;
        if (capture() !== final) fail('wait');
    }
    async function connect() {
        if (!ROUTE_GOOGLE_ID) fail('test');
        if (!window.google?.accounts?.oauth2) {
            await new Promise((resolve,reject) => {
                document.querySelector('script[data-gsi]')?.remove();
                const script = document.createElement('script');
                script.src = 'https://accounts.google.com/gsi/client';
                script.dataset.gsi = '';
                script.onload = resolve;
                script.onerror = () => reject(Error('auth'));
                document.head.append(script);
            });
            return 'ready';
        }
        const result = await new Promise((resolve,reject) => {
            const error = () => reject(Error('auth'));
            google.accounts.oauth2.initTokenClient({
                client_id: ROUTE_GOOGLE_ID, scope:'openid email profile https://www.googleapis.com/auth/drive.appdata',
                callback:r => r.access_token ? resolve(r) : error(),error_callback:error
            }).requestAccessToken(meta()?.email ? {prompt:'',login_hint:meta().email} : {prompt:'select_account'});
        });
        const s = {token:result.access_token,exp:Date.now()+(Number(result.expires_in)-60)*1000};
        const user = await (await request(s,'/oauth2/v3/userinfo')).json();
        if (!user.sub || !user.email) fail('auth');
        s.owner = await hash(user.sub);
        s.email = user.email;
        // Name and picture stay in this tab session; they are never written to the synced workspace.
        s.name = typeof user.name === 'string' ? user.name.trim().slice(0,60) : '';
        s.pic = typeof user.picture === 'string' ? user.picture.slice(0,500) : '';
        if (meta() && meta().owner !== s.owner) fail('account');
        const files = await list(s);
        if (!files.length && meta()?.digest) fail('error');
        s.create = !files.length;
        s.salt = encode(s.create ? crypto.getRandomValues(new Uint8Array(16)) : (await read(s,files[0])).slice(0,16));
        pending = s;
        const r = remembered();
        if (!s.create && r && r.owner === s.owner && r.salt === s.salt) {
            s.key = r.key;
            try { await open(s,files[0]); return 'remembered'; }
            catch { forget(); delete s.key; }
        }
        return s.create ? 'create' : 'unlock';
    }
    async function unlock() {
        const s = pending, input = document.querySelector('#drive-secret'), repeat = document.querySelector('#drive-confirm');
        if (input.value.length < 12 || (s.create && input.value !== repeat.value)) fail('wrong');
        const keep = !!document.querySelector('#drive-remember')?.checked;
        const material = await crypto.subtle.importKey('raw',bytes(input.value),'PBKDF2',false,['deriveBits']);
        input.value = repeat.value = '';
        s.key = encode(await crypto.subtle.deriveBits({name:'PBKDF2',salt:decode(s.salt),iterations:600000,hash:'SHA-256'},material,256));
        const files = await list(s);
        if (files.length) await open(s,files[0]);
        else if (!s.create) fail('error');
        await finish(s,keep);
    }
    async function finish(s,keep) {
        const m = meta() || {owner:s.owner,device:crypto.randomUUID().replaceAll('-',''),clock:{},epoch:crypto.randomUUID()};
        if (m.owner !== s.owner) fail('account');
        s.epoch = m.epoch;
        m.email = s.email;
        localStorage.setItem(metaKey,JSON.stringify(m));
        sessionStorage.setItem(sessionKey,JSON.stringify(s));
        if (keep === true) {
            localStorage.setItem(rememberKey,JSON.stringify({owner:s.owner,salt:s.salt,key:s.key,email:s.email}));
            // A remembered device also keeps the Google workspace choice, so new tabs skip the entry step.
            if (!entryChoice() || entryChoice().mode === 'google') chooseEntry('google',true);
        } else if (keep === false) forget();
        pending = null;
        lastList = null;
        await sync();
        if (master && s.name && !routeSuite.read('master-profile')) {
            routeSuite.write('master-profile',s.name);
            window.dispatchEvent(new Event('route-drive-change'));
        }
    }
    let logged = '';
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
            if (action === 'connect') {
                next = await connect();
                if (next === 'remembered') {
                    const s = pending;
                    if (navigator.locks) await navigator.locks.request(metaKey,() => finish(s));
                    else fail('error');
                    next = 'ok';
                }
            } else if (action === 'off') {
                pending = conflicts = null;
                forget();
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
            if (next === 'account') forget();
        } finally {
            busy = false;
            if (next !== logged) { logged = next; routeDev.log(['ok','local'].includes(next) ? 'I' : 'W', 'Sinhronizācija: ' + (next === 'ok' ? 'izdevās' : next)); }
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
        addEventListener('online',()=>paint());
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
            if (e.target.closest('.route-cloud')) cloudClick();
        });
        const tick = () => run('now',true);
        addEventListener('online',tick);
        addEventListener('offline',()=>paint(meta() ? 'offline' : state));
        document.addEventListener('visibilitychange',tick);
        addEventListener('pageshow',tick);
        addEventListener('focus',tick);
        // Tools render their header before this runs; paint once so the cloud and the sign-in gate apply.
        if (!master) { paint(); setTimeout(()=>paint(),300); }
        // A remembered device loads Google sign-in early, so one click reconnects (popups need the click itself).
        if (remembered() && !live(session())) preload();
        setInterval(tick,20000);
        setInterval(()=>{ if (!document.hidden && live(session()) && capture() !== lastCapture && state !== 'conflict') tick(); },4000);
        tick();
    }
    // Local wipe support: what Drive holds for this browser, and an explicit erase of the cloud copies.
    function cloudState() {
        const m = meta(), s = session();
        return {connected:!!m, live:!!(m && live(s)), email:m?.email || ''};
    }
    // Deletes every RouteMaster copy in this account's app folder (all devices). Only after an explicit choice.
    async function eraseCloud() {
        const s = session();
        if (!live(s)) fail('login');
        if (!navigator.onLine) fail('offline');
        const run = async () => {
            const files = await list(s);
            for (const f of files) await request(s,'/drive/v3/files/'+encodeURIComponent(f.id),{method:'DELETE'});
            if ((await list(s)).length) fail('error');
            return files.length;
        };
        return navigator.locks ? navigator.locks.request(metaKey,run) : run();
    }
    return {start,panel,paint,run,account,preload,entryChoice,chooseEntry,clearEntry,entered,returnTarget,cloudState,eraseCloud,forget};
})();
