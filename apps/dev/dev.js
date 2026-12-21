/* Route family developer panel (V5.7.5). Reads only this browser's own data; sends nothing anywhere. */
(() => {
    const $ = id => document.getElementById(id);
    const E = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const main = $('dv-main');
    const state = { tab: 'log', levels: { E: true, W: true, I: true, D: false }, src: '', q: '', live: true };
    const time = at => { const d = new Date(at); return d.toLocaleDateString('lv-LV', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('lv-LV', { hour12: false }); };
    const size = bytes => bytes < 1024 ? bytes + ' B' : bytes < 1048576 ? (bytes / 1024).toFixed(1) + ' KB' : (bytes / 1048576).toFixed(2) + ' MB';
    const kv = rows => '<dl class="dv-kv">' + rows.map(([k, v]) => '<dt>' + E(k) + '</dt><dd>' + v + '</dd>').join('') + '</dl>';
    const card = (title, body) => '<section class="dv-card"><h2>' + E(title) + '</h2>' + body + '</section>';
    const yes = (ok, a = 'jā', b = 'nē') => ok ? '<span class="dv-ok">' + a + '</span>' : '<span class="dv-bad">' + b + '</span>';
    const download = (name, text) => {
        const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
        const a = Object.assign(document.createElement('a'), { href: url, download: name });
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    const today = () => new Date().toISOString().slice(0, 10);

    /* ---------- Notification diagnostics (local, read-only snapshot) ---------- */
    function notificationExport() {
        const exportedAt = new Date().toISOString();
        const text = v => typeof v === 'string' ? v.slice(0, 4000) : '';
        const token = v => typeof v === 'string' && /^[\w:-]{1,250}$/.test(v) ? v : '';
        // Only instructor navigation routes; participant access codes and arbitrary query/hash data are excluded.
        function href(value) {
            if (typeof value !== 'string' || value.length > 2000) return '';
            try {
                const base = new URL('../', location.href), u = new URL(value, value.startsWith('../') ? location.href : base);
                if (u.origin !== base.origin || u.username || u.password) return '';
                const path = u.pathname.slice(base.pathname.length);
                if (!u.pathname.startsWith(base.pathname) || !['', 'routecards/', 'routecheck/'].includes(path)) return '';
                if (u.hash && !/^#(?:inbox|activities|results|incidents|settings|overview|groups|people|assignments|about|data|help|privacy|tools|simulations)(?:\/[\w:%-]{1,300}){0,3}$/.test(u.hash)) return '';
                const params = new URLSearchParams();
                for (const [k,v] of u.searchParams) {
                    if (['activity','group','task','work','return','view','card'].includes(k) && token(v)) params.append(k,v);
                }
                // Preserve safe relative links exactly so broken navigation can be reproduced.
                return u.searchParams.toString() === params.toString() ? value : path + (params.size ? '?' + params : '') + u.hash;
            } catch { return ''; }
        }
        // V5.12.7: the highlight target and the remote item a notice belongs to, so navigation can be reproduced.
        const item = x => ({id:token(x?.id), kind:token(x?.kind), category:token(x?.category), group:text(x?.group),
            title:text(x?.title), detail:text(x?.detail), href:href(x?.href), target:token(x?.target), ref:token(x?.ref), at:Number.isFinite(x?.at) ? x.at : null, read:x?.read === true});
        // Review records: the known facts (no answers, keys or tokens), the last check and the event history.
        const facts = m => { const o = obj(m), out = {};
            for (const k of ['name','pid','activity','group','card','receipt','status','problem','action','code','hint']) if (typeof o[k] === 'string' && o[k]) out[k] = o[k].slice(0, 600);
            for (const k of ['sentAt']) if (Number.isFinite(o[k])) out[k] = o[k];
            for (const k of ['graded','late']) if (typeof o[k] === 'boolean') out[k] = o[k];
            return out; };
        const review = x => ({id:token(x?.id), ref:token(x?.ref), type:token(x?.type), group:text(x?.group), title:text(x?.title), detail:text(x?.detail),
            at:Number.isFinite(x?.at) ? x.at : null, archived:x?.archived === true, caseHref:token(x?.id) ? '#inbox/' + encodeURIComponent(x.id) : '',
            facts:facts(x?.meta), lastCheck:x?.lastCheck && typeof x.lastCheck === 'object' ? {at:Number.isFinite(x.lastCheck.at) ? x.lastCheck.at : null, status:token(x.lastCheck.status), text:text(x.lastCheck.text)} : null,
            history:(Array.isArray(x?.history) ? x.history : []).slice(-40).map(h => ({at:Number.isFinite(h?.at) ? h.at : null, type:token(h?.type), title:text(h?.title), detail:text(h?.detail)}))});
        const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
        let raw, status = 'ok';
        try {
            const saved = localStorage.getItem('route-suite:v1:notices');
            raw = saved ? JSON.parse(saved) : {};
            if (saved && !Array.isArray(raw?.items)) status = 'invalid-format';
            else if (!saved) status = 'empty';
        } catch { status = 'unreadable'; }
        raw = obj(raw);
        const items = (Array.isArray(raw.items) ? raw.items : []).filter(x => x && typeof x === 'object').map(item);
        const cases = Object.values(obj(raw.cases)).filter(x => x && typeof x === 'object').map(review);
        // Dismissed signatures are existing metadata, not a complete deletion history.
        const dismissed = Object.entries(obj(raw.dismissed)).map(([id, signature]) => {
            try {
                const [category,group,title,detail,link] = JSON.parse(signature);
                return {id:token(id), category:token(category), group:text(group), title:text(title), detail:text(detail), href:href(link)};
            } catch { return {id:token(id), unreadable:true}; }
        });
        return {format:'route-notification-diagnostics', v:1, version:ROUTE_FAMILY_VERSION, exportedAt, status,
            counts:{items:items.length, unread:items.filter(x=>!x.read).length, cases:cases.length, archived:cases.filter(x=>x.archived).length, dismissed:dismissed.length},
            items, cases, dismissed};
    }

    function notificationRows() {
        const snapshot = notificationExport();
        const lines = [
            ...snapshot.items.map(x => ({...x, status:x.read ? 'Lasīts' : 'Nelasīts'})),
            ...snapshot.cases.map(x => ({...x, href:x.caseHref, status:x.archived ? 'Arhivēts' : 'Izskatīšanas ieraksts'})),
            ...snapshot.dismissed.map(x => ({...x, status:'Dzēsta paziņojuma metadati'}))
        ].sort((a,b) => (b.at || 0) - (a.at || 0));
        return lines.length ? '<div style="overflow:auto"><table class="dv-table"><thead><tr><th>Notikums / ID</th><th>Statuss / laiks</th><th>Ceļš (href)</th></tr></thead><tbody>' +
            lines.map(x => '<tr><td><strong>' + E(x.title || '—') + '</strong><div>' + E(x.detail) + '</div><small>' + E([x.category || x.type || x.kind,x.group,x.id].filter(Boolean).join(' · ')) +
                '</small></td><td>' + E(x.status) + (x.at !== null && Number.isFinite(x.at) ? '<br><small>' + E(time(x.at)) + '</small>' : '') +
                '</td><td><code style="overflow-wrap:anywhere;white-space:normal">' + E(x.href || 'Nav droša navigācijas ceļa') + '</code></td></tr>').join('') + '</tbody></table></div>' :
            '<p class="dv-note">' + (snapshot.status === 'unreadable' || snapshot.status === 'invalid-format' ? 'Paziņojumu krātuvi neizdevās nolasīt.' : 'Nav saglabātu paziņojumu.') + '</p>';
    }
    function refreshNotificationRows() {
        const box = $('dv-notice-rows');
        if (box && $('dv-notice-details')?.open) box.innerHTML = notificationRows();
    }

    /* ---------- Log ---------- */
    function diagnostics() {
        const out = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (!/routecheck:diagnostics:v1/.test(key)) continue;
            try {
                for (const x of JSON.parse(localStorage.getItem(key)) || []) {
                    if (!x || !Number.isFinite(x.at)) continue;
                    const level = /error|invalid|failed|blocked|unavailable|expired/.test(x.outcome) ? 'W' : 'I';
                    const extra = ['cardId', 'taskId', 'mode', 'keys'].filter(k => x[k]).map(k => k + '=' + x[k]).join(' ');
                    out.push({ at: x.at, level, src: 'RouteCheck/Cards', msg: x.event + ' · ' + x.outcome, where: extra });
                }
            } catch { }
        }
        return out;
    }
    const entries = () => [...routeDev.read(), ...diagnostics()].sort((a, b) => b.at - a.at);
    function filtered() {
        const q = state.q.toLowerCase();
        return entries().filter(x => state.levels[x.level] && (!state.src || x.src === state.src) &&
            (!q || (x.msg + ' ' + (x.where || '') + ' ' + x.src).toLowerCase().includes(q)));
    }
    function logRows() {
        const list = filtered();
        return list.length ? list.slice(0, 800).map(x => '<div class="dv-row ' + x.level + '"><span class="t">' + time(x.at) + '</span><span class="lv">' + x.level +
            '</span><span class="s">' + E(x.src) + '</span><span class="m">' + E(x.msg) + (x.n > 1 ? ' <small>×' + x.n + '</small>' : '') +
            (x.where ? ' <small>' + E(x.where) + '</small>' : '') + '</span></div>').join('')
            : '<div class="dv-empty">Žurnālā nav ierakstu ar šiem filtriem.</div>';
    }
    function logPage() {
        const all = entries(), day = Date.now() - 864e5;
        const errors = all.filter(x => x.level === 'E' && x.at > day).length, warns = all.filter(x => x.level === 'W' && x.at > day).length;
        const sources = [...new Set(all.map(x => x.src))].sort();
        const chip = (level, label) => '<button type="button" class="dv-chip" data-level="' + level + '" aria-pressed="' + state.levels[level] + '">' + label + '</button>';
        return '<div class="dv-bar"><strong>' + all.length + ' ieraksti</strong><span class="dv-note" style="margin:0">Pēdējās 24 h: ' +
            (errors ? '<span class="dv-bad">' + errors + ' kļūdas</span>' : '0 kļūdu') + ' · ' + warns + ' brīdinājumi</span></div>' +
            '<div class="dv-bar">' + chip('E', 'Kļūdas') + chip('W', 'Brīdinājumi') + chip('I', 'Informācija') + chip('D', 'Navigācija') +
            '<select id="dv-src" aria-label="Avots"><option value="">Visi avoti</option>' + sources.map(s => '<option' + (s === state.src ? ' selected' : '') + '>' + E(s) + '</option>').join('') + '</select>' +
            '<input type="search" id="dv-q" placeholder="Meklēt žurnālā" value="' + E(state.q) + '" aria-label="Meklēt žurnālā">' +
            '<label class="dv-chip" style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="dv-live"' + (state.live ? ' checked' : '') + '> Tiešraide</label></div>' +
            '<div class="dv-bar"><button type="button" class="primary" id="dv-export">Lejupielādēt žurnālu</button><button type="button" id="dv-notices">Lejupielādēt paziņojumus</button><button type="button" id="dv-copy">Kopēt tekstu</button>' +
            '<button type="button" id="dv-test">Testa ieraksts</button><button type="button" class="danger" id="dv-clear">Notīrīt žurnālu</button></div>' +
            '<details class="dv-card" id="dv-notice-details"><summary>Paziņojumu diagnostika — teksts, ID, statuss un navigācijas ceļš</summary><div id="dv-notice-rows">' + notificationRows() + '</div></details>' +
            '<div class="dv-log" id="dv-log" role="log" aria-live="off">' + logRows() + '</div>' +
            '<p class="dv-note">Paziņojumu atskaite satur šajā ierīcē saglabātos paziņojumus, izskatīšanas ierakstus un pieejamo dzēsto paziņojumu metainformāciju. Var saturēt dalībnieku vārdus; kopīgo tikai ar uzticamu personu. Eksports neko nedzēš.</p>' +
            '<p class="dv-note">Žurnālā ir līdz ' + routeDev.limit + ' pēdējiem ierakstiem no visiem Route rīkiem šajā pārlūkā un RouteCheck/RouteCards darbību diagnostika. E-pasti un garas atslēgas tiek aizstātas; failu saturs un paroles netiek ierakstītas.</p>';
    }

    /* ---------- Device ---------- */
    async function devicePage() {
        const n = navigator, mm = q => matchMedia(q).matches;
        let cameras = '—';
        try { cameras = String((await n.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput').length); } catch { }
        let est = null; try { est = await n.storage?.estimate(); } catch { }
        const ua = n.userAgentData;
        return '<div class="dv-grid">' +
            card('Pārlūks un sistēma', kv([
                ['Pārlūks', E(ua?.brands?.filter(b => !/Not/.test(b.brand)).map(b => b.brand + ' ' + b.version).join(', ') || n.userAgent.split(') ').pop())],
                ['Platforma', E(ua?.platform || n.platform || '—') + (ua?.mobile ? ' · mobilā' : '')],
                ['Valoda', E(n.language)], ['Laika josla', E(Intl.DateTimeFormat().resolvedOptions().timeZone)],
                ['Tīkls', yes(n.onLine, 'tiešsaistē', 'bezsaistē') + (n.connection?.effectiveType ? ' · ' + E(n.connection.effectiveType) : '')],
                ['Atmiņa / kodoli', (n.deviceMemory ? n.deviceMemory + ' GB' : '—') + ' / ' + (n.hardwareConcurrency || '—')],
                ['User agent', '<small>' + E(n.userAgent) + '</small>']])) +
            card('Ekrāns', kv([
                ['Skats', innerWidth + ' × ' + innerHeight], ['Ekrāns', screen.width + ' × ' + screen.height], ['Pikseļu blīvums', String(devicePixelRatio)],
                ['Izkārtojums', innerWidth <= 600 ? 'telefons' : innerWidth <= 900 ? 'planšete' : innerWidth < 1800 ? 'dators' : 'platekrāns'],
                ['Skārienpunkti', String(n.maxTouchPoints || 0)], ['Tēma', mm('(prefers-color-scheme: dark)') ? 'tumša' : 'gaiša'],
                ['Mazāk kustību', yes(mm('(prefers-reduced-motion: reduce)'))], ['Instalēta lietotne', yes(mm('(display-mode: standalone)'))]])) +
            card('Iespējas', kv([
                ['Droša vide (HTTPS)', yes(isSecureContext)], ['Kameras', E(cameras)], ['QR atpazīšana pārlūkā', yes('BarcodeDetector' in window, 'BarcodeDetector', 'jsQR rezerve')],
                ['Ekrāna nomodā turēšana', yes('wakeLock' in n)], ['Šifrēšana (WebCrypto)', yes(!!crypto?.subtle)], ['Kompresija', yes('CompressionStream' in window)],
                ['Servisa darbinieks', yes('serviceWorker' in n)], ['Vibrācija', yes('vibrate' in n)], ['Ģeolokācija', yes('geolocation' in n)],
                ['Kompass (orientācija)', yes('DeviceOrientationEvent' in window)], ['Kopīgošana', yes('share' in n)],
                ['Krātuve', est ? size(est.usage || 0) + ' no ' + size(est.quota || 0) : '—']])) + '</div>';
    }

    /* ---------- Storage ---------- */
    const groupOf = key => key.startsWith('route-suite:devlog') || key.startsWith('route-suite:dev:') ? 'Izstrāde'
        : key.startsWith('route-suite:') ? 'RouteMaster' : key.startsWith('routemaster:routecards') ? 'RouteCards'
        : key.startsWith('routemaster:routecheck') ? 'RouteCheck' : key.startsWith('routemaster:routewrite') ? 'RouteWrite'
        : key.startsWith('routecheck') ? 'Vecais RouteCheck' : 'Cits';
    function shape(raw) {
        try {
            const v = JSON.parse(raw);
            if (Array.isArray(v)) return 'saraksts · ' + v.length;
            if (v && typeof v === 'object') return 'objekts · ' + Object.keys(v).length + ' lauki';
            return typeof v;
        } catch { return raw.length > 40 ? 'teksts / šifrēts' : 'teksts'; }
    }
    function check() {
        const issues = [], keys = Object.keys(localStorage);
        let assignments = 0, results = 0, works = 0;
        for (const key of keys) {
            const raw = localStorage.getItem(key);
            if (/^(route-suite:v1:|routemaster:)/.test(key) && /^[[{]/.test(raw)) { try { JSON.parse(raw); } catch { issues.push(['Bojāts JSON', key]); } }
            const m = key.match(/^route-suite:v1:(assignment|results):(.+)$/);
            if (!m) continue;
            if (m[1] === 'assignment') assignments++;
            else {
                results++;
                try { works += Object.keys(JSON.parse(raw)?.subs || JSON.parse(raw) || {}).length; } catch { }
                if (!keys.includes('route-suite:v1:assignment:' + m[2])) issues.push(['Rezultāti bez uzdevuma', key]);
            }
        }
        return { issues, assignments, results, works };
    }
    async function storagePage() {
        const rows = Object.keys(localStorage).map(key => ({ key, group: groupOf(key), bytes: (key.length + (localStorage.getItem(key) || '').length) * 2, shape: shape(localStorage.getItem(key) || '') }));
        const groups = {};
        for (const r of rows) (groups[r.group] ||= []).push(r);
        const total = rows.reduce((s, r) => s + r.bytes, 0);
        let est = null, persisted = false;
        try { est = await navigator.storage?.estimate(); persisted = await navigator.storage?.persisted?.(); } catch { }
        const c = check();
        const session = Object.keys(sessionStorage).map(k => '<tr><td><code>' + E(k) + '</code></td><td>' + (/drive|token|session/.test(k) ? 'slēpts' : E(shape(sessionStorage.getItem(k) || ''))) + '</td></tr>').join('');
        return '<div class="dv-grid">' +
            card('Kopsavilkums', kv([['localStorage', size(total) + ' · ' + rows.length + ' atslēgas'], ['Pārlūka krātuve', est ? size(est.usage || 0) + ' no ' + size(est.quota || 0) : '—'],
                ['Pastāvīga krātuve', yes(persisted, 'jā', 'nē — pārlūks var dzēst, ja trūkst vietas')],
                ['Uzdevumi / rezultātu kopas', c.assignments + ' / ' + c.results], ['Saglabātie darbi', String(c.works)]]) +
                '<div class="dv-bar" style="margin-top:12px">' + (persisted ? '' : '<button type="button" id="dv-persist">Lūgt pastāvīgu krātuvi</button>') +
                '<button type="button" id="dv-structure">Lejupielādēt struktūras atskaiti</button></div><p class="dv-note">Atskaitē ir tikai atslēgu nosaukumi, izmēri un struktūra — bez dalībnieku datiem.</p>') +
            card('Datu pārbaude', c.issues.length ? '<table class="dv-table"><tr><th>Problēma</th><th>Atslēga</th></tr>' + c.issues.map(([a, b]) => '<tr><td class="dv-bad">' + E(a) + '</td><td><code>' + E(b) + '</code></td></tr>').join('') + '</table>'
                : '<p class="dv-ok">Bojātu ierakstu vai rezultātu bez uzdevuma nav.</p>') +
            card('Sesijas krātuve (šī cilne)', session ? '<table class="dv-table">' + session + '</table>' : '<p class="dv-note">Tukša.</p>') + '</div>' +
            Object.entries(groups).sort((a, b) => b[1].reduce((s, r) => s + r.bytes, 0) - a[1].reduce((s, r) => s + r.bytes, 0)).map(([group, list]) =>
                '<section class="dv-card" style="margin-top:16px"><h2>' + E(group) + ' · ' + size(list.reduce((s, r) => s + r.bytes, 0)) + '</h2><div style="overflow:auto"><table class="dv-table"><tr><th>Atslēga</th><th>Struktūra</th><th class="n">Izmērs</th></tr>' +
                list.sort((a, b) => b.bytes - a.bytes).map(r => '<tr><td><code>' + E(r.key) + '</code></td><td>' + E(r.shape) + '</td><td class="n">' + size(r.bytes) + '</td></tr>').join('') + '</table></div></section>').join('');
    }

    /* ---------- Display aids (Android developer options) ---------- */
    function displayPage() {
        const f = routeDev.flags();
        const toggle = (id, title, text) => '<label class="dv-toggle"><span><b>' + title + '</b><small>' + text + '</small></span><input type="checkbox" data-flag="' + id + '"' + (f[id] ? ' checked' : '') + '></label>';
        return '<div class="dv-grid">' + card('Rādīšanas palīgi visos Route rīkos',
            toggle('bounds', 'Rādīt izkārtojuma robežas', 'Katram elementam sarkana kontūra — redzams, kas iziet ārpus ekrāna vai nav vienā līnijā.') +
            toggle('taps', 'Rādīt pieskārienus', 'Aplis vietā, kur pieskaras vai noklikšķina — noder ekrāna ierakstam un demonstrācijai.') +
            toggle('size', 'Rādīt ekrāna izmēru', 'Stūrī redzams skata izmērs, izkārtojums (telefons–platekrāns) un pikseļu blīvums.') +
            toggle('noanim', 'Izslēgt animācijas', 'Pārejas un animācijas notiek uzreiz — vieglāk pārbaudīt un ņemt ekrānuzņēmumus.') +
            '<p class="dv-note">Iestatījumi uzreiz darbojas visās atvērtajās RouteMaster, RouteCards, RouteCheck un RouteWrite cilnēs šajā pārlūkā. Izslēdzot izstrādātāja režīmu, tie tiek noņemti.</p>') +
            card('Ātra pārbaude ekrāna izmēros', '<p class="dv-note" style="margin-top:0">Atver rīku jaunā logā noteiktā izmērā (darbojas datorā).</p><div class="dv-bar">' +
                [['Telefons', 390, 844], ['Planšete', 820, 1180], ['Dators', 1366, 820], ['Platekrāns', 2560, 1300]].map(([l, w, h]) => '<button type="button" data-size="' + w + 'x' + h + '">' + l + ' ' + w + '×' + h + '</button>').join('') + '</div>' +
                '<div class="dv-bar"><select id="dv-size-tool" aria-label="Rīks"><option value="./#overview">RouteMaster</option><option value="routecards/">RouteCards</option><option value="routecheck/">RouteCheck</option><option value="routewrite/">RouteWrite</option></select></div>') + '</div>';
    }

    /* ---------- App ---------- */
    async function appPage() {
        let meta = {}, entry = null;
        try { meta = JSON.parse(localStorage.getItem('route-suite:drive:v1') || '{}') || {}; } catch { }
        try { entry = JSON.parse(sessionStorage.getItem('route-suite:entry') || localStorage.getItem('route-suite:entry') || 'null'); } catch { }
        let regs = [], caches_ = [];
        try { regs = await navigator.serviceWorker?.getRegistrations() || []; } catch { }
        try { caches_ = await caches.keys(); } catch { }
        const mask = email => email ? email.replace(/^(.).*(@.*)$/, '$1•••$2') : '—';
        return '<div class="dv-grid">' +
            card('Route saime', kv([['Versija', 'V' + E(ROUTE_FAMILY_VERSION)], ['Darba vide', entry?.mode === 'google' ? 'Google' : entry?.mode === 'local' ? 'Lokāli' : 'nav izvēlēta'],
                ['Google Drive', meta.file || meta.fileId ? 'pieslēgts · ' + E(mask(meta.email)) : 'nav pieslēgts'],
                ['Pēdējā sinhronizācija', meta.synced || meta.at ? time(meta.synced || meta.at) : '—'], ['Adrese', '<small>' + E(new URL('../', location.href).href) + '</small>']]) +
                '<div class="dv-bar" style="margin-top:12px">' + ['./#overview', 'routecards/', 'routecheck/', 'routewrite/'].map((p, i) => '<a class="button sm" target="_blank" rel="noopener" href="../' + p + '">' + ['RouteMaster', 'RouteCards', 'RouteCheck', 'RouteWrite'][i] + '</a>').join('') + '</div>') +
            card('Kešatmiņa un servisa darbinieki', kv([['Servisa darbinieki', regs.length ? regs.map(r => E(new URL(r.scope).pathname) + ' · ' + E(r.active?.state || 'gaida')).join('<br>') : 'nav'],
                ['Kešatmiņas', caches_.length ? caches_.map(E).join('<br>') : 'nav']]) +
                '<div class="dv-bar" style="margin-top:12px"><button type="button" id="dv-cache">Notīrīt kešatmiņu</button></div><p class="dv-note">Noder, ja pēc jaunas versijas publicēšanas ielādējas vecā. Dati netiek dzēsti; pēc tam pārlādē rīku cilnes.</p>') +
            card('Īsā koda serveris (Apps Script)', kv([['Darbojas ar', routeShortcode.url ? '<small>' + E(routeShortcode.url) + '</small>' : 'nav pieslēgts']]) +
                '<label class="mt" style="display:block">Testa adrese (tikai izstrādātāja režīmā)<input id="dv-sc-url" placeholder="https://script.google.com/macros/s/…/exec" value="' + E(localStorage.getItem('route-suite:dev:shortcode-url') || '') + '"></label>' +
                '<div class="dv-bar" style="margin-top:8px"><button type="button" id="dv-sc-save">Saglabāt</button><button type="button" id="dv-sc-test">Pārbaudīt savienojumu</button><button type="button" class="primary" id="dv-sc-suite">Pilna servera pārbaude</button></div><p class="dv-note" id="dv-sc-out">Pārbaude izveido un uzreiz nolasa vienreizēju testa kodu.</p><ol class="dv-suite" id="dv-sc-list"></ol>') +
            card('Izstrādātāja režīms', '<p>Panelis un rādīšanas palīgi ir pieejami, kamēr režīms ir ieslēgts. Atkārtoti atvērt: sadaļa «Par rīku» vai 5 ātri pieskārieni navigācijas pogai «Par rīku».</p><div class="dv-bar"><button type="button" class="danger" id="dv-off">Izslēgt izstrādātāja režīmu</button></div>') + '</div>';
    }

    async function render() {
        document.querySelectorAll('.dv-tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === state.tab)));
        const pages = { log: logPage, device: devicePage, storage: storagePage, display: displayPage, app: appPage };
        main.innerHTML = await pages[state.tab]();
    }
    const refreshLog = () => { const box = $('dv-log'); if (box && state.tab === 'log' && state.live && !document.hidden) box.innerHTML = logRows(); };

    document.addEventListener('click', async event => {
        const t = event.target.closest('button, [data-tab]');
        if (!t) return;
        if (t.dataset.tab) { state.tab = t.dataset.tab; render(); return; }
        if (t.dataset.level) { state.levels[t.dataset.level] = !state.levels[t.dataset.level]; render(); return; }
        if (t.dataset.size) {
            const [w, h] = t.dataset.size.split('x');
            window.open(new URL('../' + $('dv-size-tool').value, location.href).href, 'route-size-' + w, 'popup=yes,width=' + w + ',height=' + h); return;
        }
        switch (t.id) {
            case 'dv-close': window.close(); if (!window.closed) location.assign('../#about'); return;
            case 'dv-export': download('route-izstrade-' + today() + '.json', JSON.stringify({ format: 'route-devlog', v: 1, version: ROUTE_FAMILY_VERSION, exportedAt: new Date().toISOString(),
                device: { ua: navigator.userAgent, viewport: innerWidth + 'x' + innerHeight, dpr: devicePixelRatio, lang: navigator.language, online: navigator.onLine },
                entries: entries().map(({ at, ...x }) => ({ time: new Date(at).toISOString(), ...x })) }, null, 2)); return;
            case 'dv-notices': download('route-pazinojumi-' + today() + '.json', JSON.stringify(notificationExport(), null, 2)); return;
            case 'dv-copy': try { await navigator.clipboard.writeText(filtered().map(x => new Date(x.at).toISOString() + ' ' + x.level + ' ' + x.src + ': ' + x.msg + (x.where ? ' (' + x.where + ')' : '')).join('\n')); t.textContent = 'Nokopēts'; } catch { t.textContent = 'Neizdevās nokopēt'; } return;
            case 'dv-test': routeDev.log('E', 'Testa kļūda no izstrādātāja paneļa'); render(); return;
            case 'dv-clear': if (confirm('Notīrīt visu Route izstrādātāja žurnālu šajā pārlūkā? RouteCheck darbību diagnostika paliek.')) { routeDev.clear(); render(); } return;
            case 'dv-persist': try { await navigator.storage.persist(); } catch { } render(); return;
            case 'dv-structure': download('route-kratuve-' + today() + '.json', JSON.stringify({ format: 'route-storage-structure', v: 1, version: ROUTE_FAMILY_VERSION, exportedAt: new Date().toISOString(),
                keys: Object.keys(localStorage).sort().map(key => ({ key: key.replace(/:google:[^:]+$/, ':google:…'), group: groupOf(key), bytes: (key.length + localStorage.getItem(key).length) * 2, shape: shape(localStorage.getItem(key)) })), check: check().issues }, null, 2)); return;
            case 'dv-cache': try { for (const k of await caches.keys()) await caches.delete(k); for (const r of await navigator.serviceWorker.getRegistrations()) await r.update(); } catch { } routeDev.log('I', 'Kešatmiņa notīrīta'); render(); return;
            case 'dv-sc-save': { const v = $('dv-sc-url').value.trim(); if (v && !routeShortcode.rule.test(v)) { $('dv-sc-out').textContent = 'Adresei jābūt https://script.google.com/macros/s/…/exec'; return; } v ? localStorage.setItem('route-suite:dev:shortcode-url', v) : localStorage.removeItem('route-suite:dev:shortcode-url'); location.reload(); return; }
            case 'dv-sc-test': {
                const out = $('dv-sc-out'); out.textContent = 'Pārbauda…';
                try {
                    if (!routeShortcode.url) throw Error('adrese nav iestatīta');
                    const t0 = performance.now(), text = 'unlock=dev-test-' + Date.now();
                    const code = await routeShortcode.provider.put(text, { kind:'unlock' });
                    const back = await routeShortcode.provider.get(code);
                    out.textContent = back === text ? 'Darbojas: kods ' + code + ' · ' + Math.round(performance.now() - t0) + ' ms' : 'Atbilde neatbilst nosūtītajam.';
                    routeDev.log(back === text ? 'I' : 'W', 'Apps Script pārbaude: ' + out.textContent);
                } catch (error) { out.textContent = 'Neizdevās: ' + error.message; routeDev.log('E', 'Apps Script pārbaude: ' + error.message); }
                return;
            }
            case 'dv-sc-suite': {
                // Real checks against the deployed Apps Script (test texts only, no personal data).
                const list = $('dv-sc-list'), out = $('dv-sc-out'), raw = routeShortcode.call, tag = 'devsuite-' + Date.now().toString(36);
                list.innerHTML = ''; out.textContent = 'Pārbauda pret ' + (routeShortcode.url ? 'īsto serveri' : '—') + '…';
                let passed = 0, failed = 0;
                const step = async (name, run) => {
                    const li = document.createElement('li'); li.textContent = '… ' + name; list.append(li);
                    const t0 = performance.now();
                    try { const note = await run(); li.innerHTML = '<span class="dv-ok">✓</span> ' + E(name) + (note ? ' — ' + E(note) : '') + ' <small>' + Math.round(performance.now() - t0) + ' ms</small>'; passed++; }
                    catch (error) { li.innerHTML = '<span class="dv-bad">✗</span> ' + E(name) + ' — ' + E(error.message) + ' <small>' + Math.round(performance.now() - t0) + ' ms</small>'; failed++; }
                };
                const near = (value, ms) => Math.abs(value - Date.now() - ms) < 10 * 60e3;
                if (!routeShortcode.url) { out.textContent = 'Adrese nav iestatīta.'; return; }
                let A, B;
                const task = 'task=' + tag + 'A';
                await step('Serveris atbild (GET)', async () => { const r = await fetch(routeShortcode.url, {cache:'no-store'}); const j = await r.json(); if (!j.ok) throw Error('nav ok'); return j.service + ' v' + j.version; });
                await step('Uzdevuma kods izveidots, derīgs ~12 h', async () => { const r = await raw({action:'put', kind:'task', text:task}); if (!r.ok) throw Error(r.error); A = r.code; if (!near(r.expires, 12 * 3600e3)) throw Error('termiņš ' + new Date(r.expires).toISOString()); return A; });
                await step('Tas pats uzdevums → tas pats kods', async () => { const r = await raw({action:'put', kind:'task', text:task}); if (r.code !== A) throw Error(r.code + ' ≠ ' + A); });
                await step('Uzdevuma kodu var nolasīt vairākas reizes', async () => { for (let i = 0; i < 3; i++) { const r = await raw({action:'get', code:A}); if (r.text !== task) throw Error('nolasījums ' + (i + 1)); } return '3×'; });
                await step('Kods pieņem mazos burtus un atstarpes', async () => { const r = await raw({action:'get', code:A.slice(0, 2).toLowerCase() + ' ' + A.slice(2)}); if (r.text !== task) throw Error('nav atrasts'); });
                await step('Iesnieguma kods izveidots, derīgs ~30 min', async () => { const r = await raw({action:'put', kind:'submission', text:'submit=' + tag + 'B'}); if (!r.ok) throw Error(r.error); B = r.code; if (!near(r.expires, 30 * 60e3)) throw Error('termiņš'); return B; });
                await step('Iesnieguma kods nolasāms vienu reizi', async () => { const a = await raw({action:'get', code:B}); const b = await raw({action:'get', code:B}); if (a.text !== 'submit=' + tag + 'B') throw Error('1. nolasījums'); if (b.ok || b.error !== 'not-found') throw Error('2. nolasījums atdeva datus'); });
                await step('Nezināms kods → «nav atrasts»', async () => { const r = await raw({action:'get', code:'ZZZZ2'}); if (r.ok || r.error !== 'not-found') throw Error(JSON.stringify(r)); });
                await step('Nederīgs kods → noraidīts', async () => { const r = await raw({action:'get', code:'O0O0O'}); if (r.error !== 'bad-code') throw Error(JSON.stringify(r)); });
                await step('Ne-Route teksts → noraidīts', async () => { const r = await raw({action:'put', kind:'task', text:'https://example.com/phish'}); if (r.error !== 'bad-text') throw Error(JSON.stringify(r)); });
                await step('Nezināms veids → noraidīts', async () => { const r = await raw({action:'put', kind:'note', text:'task=x'}); if (r.error !== 'bad-kind') throw Error(JSON.stringify(r)); });
                await step('RouteCheck līgums (put/get caur rīku)', async () => { const code = await routeShortcode.provider.put('unlock=' + tag + 'C', {kind:'unlock'}); const text = await routeShortcode.provider.get(code); if (text !== 'unlock=' + tag + 'C') throw Error('neatbilst'); return code; });
                // V5.9.6 remote submission inbox (V2): a throw-away test inbox, never the workspace inbox; no keys are logged.
                let IB = null, IT = '';
                await step('Iesūtne izveidota (V2)', async () => { const r = await raw({action:'inbox.create'}); if (!r.ok) throw Error(r.error || 'nav atbildes'); IB = r; return 'derīga ' + Math.round((r.expires - Date.now()) / 864e5) + ' d'; });
                await step('Darbs nosūtīts ar kvīti', async () => { IT = (tag + 'itemidentifier0000000000').slice(0, 32).replace(/[^\w-]/g, 'x'); const r = await raw({action:'inbox.put', inbox:IB.inbox, id:IT, text:'submit=' + tag + 'D'}); if (!r.ok || !r.receipt) throw Error(r.error || 'nav kvīts'); return 'kvīts ' + String(r.receipt.sha || '').slice(0, 8); });
                await step('Atkārtota sūtīšana → tā pati kvīts', async () => { const r = await raw({action:'inbox.put', inbox:IB.inbox, id:IT, text:'submit=' + tag + 'D'}); if (!r.ok || !r.repeated) throw Error(JSON.stringify(r)); });
                await step('Vadītājs nolasa darbu ar atslēgu', async () => { const r = await raw({action:'inbox.take', inbox:IB.inbox, key:IB.key}); if (!r.ok) throw Error(r.error); if (!r.items.some(x => x.id === IT && x.text === 'submit=' + tag + 'D')) throw Error('darbs nav sarakstā'); return r.items.length + ' darbi'; });
                await step('Nepareiza atslēga → noraidīts', async () => { const r = await raw({action:'inbox.take', inbox:IB.inbox, key:'0'.repeat(32)}); if (r.ok) throw Error('atdeva datus'); return r.error; });
                await step('Apstiprināšana → darbs pazūd no servera', async () => { const r = await raw({action:'inbox.ack', inbox:IB.inbox, key:IB.key, ids:[IT]}); if (!r.ok) throw Error(r.error); const t = await raw({action:'inbox.take', inbox:IB.inbox, key:IB.key}); if (t.items?.some(x => x.id === IT)) throw Error('vēl ir serverī'); });
                await step('Dalībnieks redz «saņemts»', async () => { const r = await raw({action:'inbox.status', inbox:IB.inbox, id:IT}); if (!r.ok || !r.delivered) throw Error(JSON.stringify(r)); });
                out.textContent = failed ? `Neizdevās ${failed} no ${passed + failed}.` : `Viss kārtībā: ${passed} pārbaudes.`;
                routeDev.log(failed ? 'E' : 'I', 'Apps Script pilnā pārbaude: ' + out.textContent);
                return;
            }
            case 'dv-off': routeDev.setOn(false); routeDev.log('I', 'Izstrādātāja režīms izslēgts'); window.close(); if (!window.closed) location.assign('../#about'); return;
        }
    });
    document.addEventListener('change', event => {
        const t = event.target;
        if (t.dataset.flag) routeDev.setFlag(t.dataset.flag, t.checked);
        else if (t.id === 'dv-src') { state.src = t.value; refreshLogFull(); }
        else if (t.id === 'dv-live') state.live = t.checked;
    });
    const refreshLogFull = () => { const box = $('dv-log'); if (box) box.innerHTML = logRows(); };
    document.addEventListener('input', event => { if (event.target.id === 'dv-q') { state.q = event.target.value; refreshLogFull(); } });
    document.addEventListener('toggle', event => { if (event.target.id === 'dv-notice-details') refreshNotificationRows(); }, true);
    addEventListener('storage', event => { if (event.key === routeDev.logKey || /diagnostics/.test(event.key || '')) refreshLog(); if (event.key === 'route-suite:v1:notices') refreshNotificationRows(); });
    setInterval(refreshLog, 3000);
    setInterval(refreshNotificationRows, 3000);

    addEventListener('DOMContentLoaded', () => {
        if (!routeDev.on()) routeDev.setOn(true);
        $('dv-brand').innerHTML = routeFamily.logo;
        $('dv-ver').textContent = 'Route V' + ROUTE_FAMILY_VERSION;
        render();
    });
})();
