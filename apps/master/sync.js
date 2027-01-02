// One encrypted snapshot per browser. Only its owner updates that file.
// Vector clocks make concurrent offline changes distinguishable from stale copies.
const routeDrive = (() => {
    const master = document.documentElement.dataset.familyRoot === './';
    const metaKey = 'route-suite:drive:v1', sessionKey = metaKey + ':session', rememberKey = metaKey + ':remember';
    // A test address with ROUTE_DRIVE_SPACE keeps its copies apart inside the same Google account (docs/GOOGLE-SYNC.md): its own folder and file names.
    // The public version looks for its exact file names only, so neither side can list, open, replace or delete the other's copies.
    const api = 'https://www.googleapis.com', space = ROUTE_DRIVE_SPACE && 'RouteMasterTest-' + ROUTE_DRIVE_SPACE + '-';
    const prefix = (space || 'RouteMaster-') + 'v1-', folder = space + 'folder', ours = name => name.startsWith(prefix) && /^[a-f0-9]{32}$/.test(name.slice(prefix.length));
    let folders = []; // Ids of the test folder; two devices that start together may each make one, both are read.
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
        newer:['Otrā ierīcē ir jaunāka RouteMaster versija. Atjaunini šo lapu, lai turpinātu. Dati abās ierīcēs ir saglabāti.','The other device has a newer RouteMaster version. Update this page to continue. Data on both devices is kept.'],
        licence:['Licencei šajā ierīcē izmantots cits Google konts. Savieno Drive ar to pašu kontu vai nomaini kontu sadaļā «Licence».','The licence on this device uses another Google account. Connect Drive with the same account, or change the account under “Licence”.'],
        account:['Šī vide jau piesaistīta citam kontam. Izmanto atsevišķu pārlūka profilu.','This workspace belongs to another account. Use a separate browser profile.'],
        conflict:['Vajadzīga tava izvēle. Izmaiņas abās ierīcēs ir saglabātas.','Your choice is needed. Changes on both devices are kept.'],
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
        const label = (state === 'local' && window.routeLicence && !window.ROUTE_DEMO ? tr('Nav savienots','Not connected') : messages[state][+en()]) + (state === 'ok' && m?.time ? ' · ' + new Date(m.time).toLocaleTimeString() : '');
        const google = live(s);
        const badge = document.querySelector('.profile-workspace'), who = window.routeLicence && !window.ROUTE_DEMO ? routeLicence.account() : null;
        if (badge && (m || who || master)) {
            badge.textContent = google ? 'Google' : who ? tr('Konts','Account') : tr('Lokāli','Local');
            const button = badge.parentElement, name = master ? (routeSuite.read('master-profile') || tr('Iestatījumi','Settings')) : '';
            const full = google ? 'Google · ' + s.email : who ? who.email : tr('Vietējā darba vide','Local workspace');
            if (master && !who && !window.ROUTE_BETA) { button.setAttribute('aria-label',name + ' · ' + full); button.setAttribute('data-tooltip',name + ' · ' + full); }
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
        if (state === 'conflict' && conflicts) explain(box);
        if (!pending) for (const input of box.querySelectorAll('input')) input.value = '';
    }
    // What exactly differs, in the leader's words.
    function explain(box) {
        const kinds = {group:['Grupa','Group'],activity:['Aktivitāte','Activity'],person:['Dalībnieks','Participant'],course:['Distance','Course'],card:['Kartīte','Card'],work:['Darbs','Work'],incident:['Incidents','Incident'],
            start:['Darba sākums','Start'],grade:['Gala vērtējums','Final grade'],map:['Karte','Map'],template:['Kartītes veidne','Card template'],profile:['Vadītāja profils','Instructor profile']};
        const rows = conflicts.list.map(c => (kinds[c.kind] || ['Iestatījums','Setting'])[+en()] + (c.name ? ' «' + c.name + '»' : '') + (c.deleted ? ' — ' + tr('vienā ierīcē dzēsts, otrā mainīts','deleted on one device, changed on the other') : ''));
        const lines = [...new Set(rows)], shown = lines.slice(0,6), list = document.createElement('ul'), intro = document.createElement('p');
        intro.textContent = !lines.length ? tr('Šai ierīcei un Drive nav zināma kopīga sākuma stāvokļa. Apvienojot paliks abu ierīču ieraksti; agrāk dzēstie var atgriezties.','This device and Drive have no known common starting point. Merging keeps the records of both devices; records deleted earlier may return.')
            : tr('Šis mainīts abās ierīcēs. Izvēlies, kuru variantu paturēt. Pārējās izmaiņas no abām ierīcēm paliks.','This was changed on both devices. Choose which variant to keep. All other changes from both devices stay.');
        if (lines.length > shown.length) shown.push(tr(`un vēl ${lines.length-shown.length}`,`and ${lines.length-shown.length} more`));
        for (const text of shown) { const li = document.createElement('li'); li.textContent = text; list.append(li); }
        box.querySelector('#drive-conflicts').replaceChildren(intro,list);
        box.querySelector('#drive-keepmine').textContent = lines.length ? tr('Paturēt šīs ierīces variantu','Keep this device’s variant') : tr('Apvienot abas ierīces','Merge both devices');
        box.querySelector('#drive-keeptheirs').style.display = lines.length ? '' : 'none';
    }
    // Workspaces that a choice changed, saved on this device before the change.
    async function versions() {
        const list = await states('copy').catch(() => []), box = document.querySelector('#drive-versions > div');
        if (!box) return;
        const note = document.createElement('p');
        note.className = 'muted';
        note.textContent = list.length ? tr('Saglabātas tikai šajā ierīcē. Atjaunojot saglabājas arī pašreizējā versija.','Saved only on this device. Restoring saves the current version too.') : tr('Vēl nav. Versiju saglabā, pirms tava izvēle aizstāj datus.','None yet. A version is saved before your choice replaces data.');
        box.replaceChildren(note,...list.map(x => {
            const data = new Map(JSON.parse(x.raw)), master = JSON.parse(data.get('route-suite:v1:master') || '{}'), row = document.createElement('p'), button = document.createElement('button');
            const works = [...data].filter(([k]) => k.startsWith('route-suite:v1:results:')).reduce((n,[,v]) => n + JSON.parse(v).results.length,0);
            row.textContent = new Date(x.at).toLocaleString(en() ? 'en-GB' : 'lv-LV') + ' · ' + (x.from === 'here' ? tr('šī ierīce','this device') : tr('otra ierīce','the other device')) +
                ' · ' + tr('grupas','groups') + ' ' + (master.groups?.length || 0) + ', ' + tr('aktivitātes','activities') + ' ' + (master.activities?.length || 0) + ', ' + tr('darbi','works') + ' ' + works + ' ';
            button.type = 'button'; button.dataset.version = x.id; button.disabled = !canPull(); button.textContent = tr('Atjaunot','Restore');
            row.append(button);
            return row;
        }));
    }
    async function back(id) {
        if (busy || !canPull()) return;
        const state = (await states('copy')).find(x => x.id === id);
        if (!state || !await routeConfirm({title:tr('Atjaunot šo versiju?','Restore this version?'),
            text:tr('Tā aizstās pašreizējos datus šajā ierīcē un pēc sinhronizācijas arī citās. Vēlāk izveidotais un saņemtais no darba vides pazudīs, bet pašreizējo versiju saglabās šajā pašā sarakstā.','It replaces the current data on this device and, after sync, on the others. What was created or received later disappears from the workspace, but the current version is saved in this same list.'),
            ok:tr('Atjaunot','Restore')})) return;
        busy = true;
        let next = meta() ? 'queued' : 'local';
        try {
            const entries = JSON.parse(state.raw);
            check(entries);
            await navigator.locks.request(metaKey,() => navigator.locks.request(metaKey+':editor',{ifAvailable:true},async lock => {
                if (!lock) fail('tabs');
                await keepCopy('here',capture());
                apply(entries,meta());
            }));
        } catch (e) { next = Object.hasOwn(messages,e.message) ? e.message : 'error'; }
        finally { busy = false; conflicts = null; paint(next); versions(); }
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
        const settings = (master ? '' : (document.documentElement.dataset.familyRoot || '../')) + (window.routeLicence && !window.ROUTE_DEMO ? '#account' : '#settings');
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
    // Where licences are used, a choice alone is not enough: the account on this device must be allowed in and the work here must be its own (apps/licence/licence.js).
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
    // A beta tester has already signed in at the door of the test environment, also in the days for taking the data after the end.
    const entered = () => (!window.routeLicence || routeLicence.inside()) && (!!entryChoice() || live(session()) || !!window.ROUTE_BETA);
    let gated = false;
    // Instructor tools opened directly ask for the workspace first; participant views never do.
    function gate(instructor) {
        if (master || gated || !instructor || entered()) return;
        gated = true;
        // Until the door opens this page writes nothing: whoever has no licence leaves no card behind (the tools prepare an empty one).
        if (window.routeLicence) { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (key, value) { if (!/^(route-suite:v1:|routemaster:)/.test(key)) set.call(this,key,value); }; }
        const root = new URL(document.documentElement.dataset.familyRoot || '../',location.href);
        root.searchParams.set('return',location.href.slice(root.href.length));
        root.hash = '#account';
        location.replace(root.href);
    }
    // Only a sibling instructor tool of this RouteMaster installation may be a return target.
    function returnTarget() {
        const value = new URLSearchParams(location.search).get('return') || '';
        if (!(window.routeLicence ? /^route(cards|check|map|go|lab-lead)\// : /^route(cards|check)\//).test(value)) return '';
        const base = new URL('./',location.href).href, target = new URL(value,base);
        return target.origin === location.origin && target.href.startsWith(base + value.slice(0,value.indexOf('/')+1)) ? target.href : '';
    }
    function account() {
        const s = session(), m = meta();
        return {linked:!!m, owner:m?.owner || '', live:live(s), email:live(s) ? s.email : m?.email || '', name:live(s) ? s.name || '' : ''};
    }
    function preload() {
        if (window.google?.accounts?.oauth2 || document.querySelector('script[data-gsi]')) return;
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.dataset.gsi = '';
        script.onload = () => paint();
        document.head.append(script);
    }
    const about = t => t('Savieno savas ierīces ar vienu Google kontu. Visu moduļu vadītāja dati un atslēgas tiks šifrēti un glabāti tavā Drive. Dalībnieku melnraksti paliek ierīcēs.','Use one Google account across devices. The instructor data and keys of all modules are encrypted in your Drive. Participant drafts stay on their devices.');
    // `short`: the explanations wait behind «Kā tas strādā» (the account page).
    function panel(t,short) {
        const more = text => short ? `<details class="drive-more"><summary>${t('Kā tas strādā','How it works')}</summary>${text}</details>` : text;
        return `<div id="drive">${short ? '' : '<p>' + about(t) + '</p>'}
        ${space && `<p class="${short ? 'muted' : 'notice'}" id="drive-space">${short ? t('Testa videi ir sava Drive kopija.','The test environment has its own Drive copy.') : t('Testa vide: šeit ir sava Drive kopija. Ar publisko RouteMaster tā nesajaucas arī tajā pašā Google kontā.','Test environment: it has its own Drive copy. It never mixes with the public RouteMaster, even in the same Google account.')}</p>`}
        <strong></strong><output aria-live="polite"></output>
        <button id="drive-connect" type="button" class="primary">Google Drive</button>
        <div id="drive-password"><label>${t('Sinhronizācijas parole (vismaz 12 rakstzīmes)','Sync password (12 characters minimum)')}<input type="password" autocomplete="new-password" id="drive-secret" name="route-sync-secret"></label>
        <label id="drive-repeat">${t('Atkārto paroli','Repeat password')}<input type="password" autocomplete="new-password" id="drive-confirm" name="route-sync-confirm"></label>
        <label class="check" id="drive-remember-row"><input type="checkbox" id="drive-remember">${t('Atcerēties mani šajā ierīcē — paroli vairs neprasīs (tikai personīgai ierīcei)','Remember me on this device — no password next time (personal devices only)')}</label>
        <button type="button" class="primary" id="drive-unlock">${t('Sākt sinhronizāciju','Start sync')}</button></div>
        <div id="drive-choose"><div id="drive-conflicts"></div>
        <button type="button" class="primary" id="drive-keepmine"></button>
        <button type="button" id="drive-keeptheirs">${t('Paturēt otras ierīces variantu','Keep the other device’s variant')}</button>
        <details><summary>${t('Aizstāt visu darba vidi','Replace the whole workspace')}</summary>
        <button type="button" id="drive-local">${t('Izmantot šo ierīci visur','Use this device everywhere')}</button>
        <button type="button" id="drive-remote">${t('Ielādēt Drive versiju','Load Drive version')}</button></details></div>
        <button type="button" id="drive-now">${t('Sinhronizēt tagad','Sync now')}</button>
        <button type="button" id="drive-off">${t('Atvienot','Disconnect')}</button>
        <details id="drive-versions"><summary>${t('Iepriekšējās versijas','Previous versions')}</summary><div></div></details>
        ${more((short ? '<p>' + about(t) + '</p>' : '') + `<p class="muted">${t('Lieto personīgā pārlūka profilā. Atvienojot vietējie dati paliek. Pirms ierīces maiņas sagaidi “Sinhronizēts”. Pēc sesijas beigām pieslēdzies vēlreiz (ja ierīce atcerēta — tikai ar Google, bez paroles). Atvienojot ierīce aizmirst paroli.','Use a private browser profile. Disconnecting keeps local data. Wait for “Synced” before switching devices. Reconnect after session expiry (on a remembered device with Google only, no password). Disconnecting forgets the password on this device.')}</p>`)}</div>`;
    }
    async function request(s,path,options = {}) {
        if (s.exp <= Date.now()) fail('login');
        const res = await fetch(api+path,{...options,cache:'no-store',headers:{Authorization:'Bearer '+s.token,...options.headers},signal:AbortSignal.timeout(30000)});
        if (res.status === 401) fail('login');
        // Google refuses the app itself, not the connection: the permission was not ticked or the Drive API is off in the Google project.
        if (res.status === 403) {
            const reason = (await res.text()).match(/insufficient\w*|ACCESS_TOKEN_SCOPE_INSUFFICIENT|accessNotConfigured|SERVICE_DISABLED/i)?.[0];
            if (reason) { routeDev.log('W','Sinhronizācija: Google atteica (' + reason + ')'); fail('auth'); }
        }
        if (!res.ok) fail('error');
        return res;
    }
    async function list(s) {
        const found = [];
        let pageToken;
        do {
            const query = new URLSearchParams({spaces:'appDataFolder',q:"trashed = false and name contains '"+(space || prefix)+"'",fields:'nextPageToken,incompleteSearch,files(id,name,version'+(space && ',parents')+')',pageSize:'100'});
            if (pageToken) query.set('pageToken',pageToken);
            const page = await (await request(s,'/drive/v3/files?'+query)).json();
            if (page.incompleteSearch || !Array.isArray(page.files)) fail('error');
            found.push(...page.files);
            pageToken = page.nextPageToken;
        } while (pageToken);
        folders = space ? found.filter(f => f.name === folder).map(f => f.id).sort() : [];
        const files = found.filter(f => ours(f.name) && (!space || f.parents?.some(id => folders.includes(id)))).map(({id,name,version}) => ({id,name,version}));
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
            // The copy is genuine (it was decrypted): a record that this version does not know comes from a newer one.
            if (Array.isArray(obj.entries) && obj.entries.some(([k]) => !instructorBackup.permitted(k))) fail('newer');
            check(obj.entries);
            return obj;
        } catch (e) { fail(e?.message === 'newer' ? 'newer' : 'wrong'); }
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
            if (space && !folders.length) folders = [(await (await request(s,'/drive/v3/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},
                body:JSON.stringify({name:folder,mimeType:'application/vnd.google-apps.folder',parents:['appDataFolder']})})).json()).id];
            if (space && !folders[0]) fail('error');
            const b = 'rm'+crypto.randomUUID().replaceAll('-','');
            const body = new Blob(['--'+b+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify({name,parents:[space ? folders[0] : 'appDataFolder']}),'\r\n--'+b+'\r\nContent-Type: application/octet-stream\r\n\r\n',payload,'\r\n--'+b+'--\r\n'],{type:'multipart/related; boundary='+b});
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
            if (m) localStorage.setItem(metaKey,JSON.stringify(m));
        } catch (e) { replace(previous); throw e; }
        window.dispatchEvent(new Event('route-drive-change'));
    }
    // The last states this device had in common with Drive (`base`) and the workspaces that a choice replaced (`copy`).
    // They stay on this device; without a matching base nothing is merged without asking.
    const vaultName = 'route-suite-sync';
    async function vault(job) {
        const db = await new Promise((done,no) => {
            const r = indexedDB.open(vaultName,1);
            r.onupgradeneeded = () => r.result.createObjectStore('states',{keyPath:'id',autoIncrement:true});
            r.onsuccess = () => done(r.result); r.onerror = r.onblocked = () => no(r.error);
        });
        try {
            return await new Promise((done,no) => {
                const tx = db.transaction('states','readwrite'), out = {};
                job(tx.objectStore('states'),out);
                tx.oncomplete = () => done(out.value); tx.onerror = tx.onabort = () => no(tx.error);
            });
        } finally { db.close(); }
    }
    const states = kind => vault((store,out) => { store.getAll().onsuccess = e => { out.value = e.target.result.filter(x => x.kind === kind).reverse(); }; });
    const keepState = (state,limit) => vault(store => {
        store.add({...state,at:Date.now()});
        store.getAll().onsuccess = e => { for (const x of e.target.result.filter(x => x.kind === state.kind).slice(0,-limit)) store.delete(x.id); };
    });
    async function keepBase(m,clock,raw) {
        try {
            const last = (await states('base'))[0];
            if (last?.device !== m.device || last.raw !== raw || JSON.stringify(last.clock) !== JSON.stringify(clock)) await keepState({kind:'base',device:m.device,clock,raw},8);
        } catch (e) { routeDev.log('W','Sinhronizācija: kopīgais stāvoklis nav saglabāts (' + (e?.name || 'kļūda') + ')'); }
    }
    async function baseFor(m,copy) {
        try { return (await states('base')).find(x => x.device === m.device && covers(copy.clock,x.clock)) || null; }
        catch { return null; }
    }
    // A workspace is replaced only after its copy is saved: no copy, no replacement.
    async function keepCopy(from,raw) {
        if (raw === '[]' || (await states('copy'))[0]?.raw === raw) return;
        await keepState({kind:'copy',from,raw},6);
    }
    async function join(m,local,copies,side) {
        let entries = local, unknown = false;
        const list = [];
        for (const copy of copies) {
            const base = await baseFor(m,copy);
            unknown ||= !base;
            const out = routeMerge.merge(base ? JSON.parse(base.raw) : [],entries,copy.entries,side);
            entries = out.entries;
            for (const c of out.conflicts) if (!list.some(x => x.kind === c.kind && x.id === c.id)) list.push(c);
        }
        check(entries);
        return {entries,unknown,list};
    }
    const canPull = () => master && !masterIntake.active() && !document.querySelector('#main form:focus-within, #main form[data-editing]');
    async function sync(choice) {
        const s = session(), m = meta();
        if (!live(s)) fail('login');
        if (!navigator.onLine) fail('offline');
        const raw = capture(), digest = await hash(raw), files = await list(s);
        const signature = JSON.stringify(files);
        if (!choice && conflicts?.signature === signature && conflicts.raw === raw) fail('conflict');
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
        const replace = ['local','remote'].includes(choice), side = {keepmine:'mine',keeptheirs:'theirs'}[choice];
        if (replace && (conflicts?.raw !== raw || conflicts?.signature !== signature)) fail('wait');
        // Both devices have something new: what each of them changed since their last common state is put together.
        const ahead = copies.filter(c => !covers(m.clock,c.clock));
        const tips = ahead.filter((c,i) => !ahead.some((d,k) => k !== i && covers(d.clock,c.clock) && (k < i || !covers(c.clock,d.clock))));
        let joined = null;
        if (changed && !replace && (!newest || (dirty && raw !== JSON.stringify(newest.entries)))) {
            const out = await join(m,local,tips,side), id = c => c.kind+':'+c.id;
            // A choice covers only what the leader was shown.
            const asked = side && conflicts && (conflicts.unknown || !out.unknown) && out.list.every(c => conflicts.list.some(x => id(x) === id(c)));
            if ((out.unknown || out.list.length) && !asked) {
                conflicts = {raw,signature,newest,list:out.list,unknown:out.unknown};
                fail('conflict');
            }
            joined = out.entries;
        }
        if (choice !== 'local' && (replace || side) && changed && !canPull()) fail('wait');
        if (replace) { await keepCopy('here',raw); for (const c of ahead) await keepCopy('drive',JSON.stringify(c.entries)); }
        else if (side && joined) { await keepCopy('here',raw); for (const c of tips) await keepCopy('drive',JSON.stringify(c.entries)); }
        let final = raw, pulled = false, own = false;
        if (changed && choice !== 'local') {
            if (!(newest || joined) || !canPull()) fail('wait');
            final = JSON.stringify(joined || newest.entries);
            pulled = true;
            // The other device gets the joined work too.
            own = !!joined && (!newest || final !== JSON.stringify(newest.entries));
            if (own) clock[m.device] = (clock[m.device] || 0)+1;
        } else if (dirty || !files.length || choice === 'local') {
            clock[m.device] = (clock[m.device] || 0)+1;
            await upload(s,m,files,clock,local);
        }
        const updated = {...m,clock,digest:await hash(final),time:Date.now()};
        for (const old of ['work','ids','rests','gone']) delete updated[old];
        if (!live(s) || JSON.stringify(meta()) !== JSON.stringify(m)) fail('wait');
        if (pulled) {
            await navigator.locks.request(metaKey+':editor',{ifAvailable:true},async lock => {
                if (!lock) fail('tabs');
                if (capture() !== raw || !canPull()) fail('wait');
                if (own) await upload(s,m,files,clock,joined);
                if (!live(s) || capture() !== raw || !canPull()) fail('wait');
                apply(JSON.parse(final),updated);
            });
        } else localStorage.setItem(metaKey,JSON.stringify(updated));
        await keepBase(m,clock,final);
        conflicts = null;
        lastCapture = final;
        lastList = (pulled && !own) || (!dirty && files.length && !choice) ? signature : null;
        if (capture() !== final) fail('wait');
    }
    async function connect() {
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
        // One leader, one Google account: the licence account is offered first. Without a licence sign-in Drive works as before.
        const own = typeof routeLicence === 'undefined' ? null : routeLicence.account(), hint = meta()?.email || own?.email;
        const result = await new Promise((resolve,reject) => {
            const error = () => reject(Error('auth'));
            google.accounts.oauth2.initTokenClient({
                client_id: ROUTE_GOOGLE_ID, scope:'openid email profile https://www.googleapis.com/auth/drive.appdata',
                callback:r => r.access_token ? resolve(r) : error(),error_callback:error
            }).requestAccessToken(hint ? {prompt:'',login_hint:hint} : {prompt:'select_account'});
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
        // A device that was linked before keeps its data and its Drive; the licence card tells about the difference.
        if (!meta() && own?.who && own.who !== s.owner) fail('licence');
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
        busy = true;
        if (!auto || (state !== 'conflict' && capture() !== lastCapture)) paint('busy');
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
                const choice = ['local','remote','keepmine','keeptheirs'].includes(action) ? action : '';
                if (['local','remote'].includes(choice) && !await routeConfirm({
                    title:choice === 'local' ? tr('Aizstāt otras ierīces darba vidi?','Replace the other device’s workspace?') : tr('Aizstāt šīs ierīces darba vidi?','Replace this device’s workspace?'),
                    text:(choice === 'local' ? tr('Visur paliks tikai šīs ierīces dati. Tas, kas izveidots vai saņemts otrā ierīcē, no darba vides pazudīs.','Only this device’s data will stay everywhere. What was created or received on the other device disappears from the workspace.')
                        : tr('Šeit paliks tikai Drive versija. Tas, kas izveidots vai saņemts tikai šajā ierīcē, no darba vides pazudīs.','Only the Drive version will stay here. What was created or received only on this device disappears from the workspace.')) +
                        '\n' + tr('Pirms aizstāšanas abas versijas saglabās šajā ierīcē sadaļā «Iepriekšējās versijas».','Both versions are saved on this device under “Previous versions” first.'),
                    ok:tr('Aizstāt','Replace')})) fail('conflict');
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
            if (document.querySelector('#drive-versions[open]')) versions();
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
        document.addEventListener('toggle',e => { if (e.target.id === 'drive-versions' && e.target.open) versions(); },true);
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
            if (button?.dataset.version) back(+button.dataset.version);
            else if (button) run(button.id.slice(6));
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
