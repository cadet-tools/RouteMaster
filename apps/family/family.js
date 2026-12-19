ROUTE_FAMILY_ICONS.map ||= 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16';
const routeFamily = {
    tools: [
        ['RouteMaster', '', 'home', 'Route pārvaldības centrs', 'Route suite management'],
        ['RouteCards', 'routecards/', 'table', 'Sagatavo kartītes un publicē uzdevumus', 'Prepare cards and publish assignments'],
        ['RouteWrite', 'routewrite/', 'edit', 'Aizpilda un iesniedz uzdevumus', 'Complete and submit assignments'],
        ['RouteCheck', 'routecheck/', 'scan', 'Pārbauda iesniegumus un izsniedz rezultātus', 'Assess submissions and return results'],
        ['RouteGo', null, 'route', 'Orientēšanās aktivitātes', 'Orienteering activities'],
        ['RouteMap', null, 'map', 'Kartes un maršrutu plānošana', 'Maps and route planning'],
        ['RouteLab', null, 'sliders', 'Digitāli vingrinājumi', 'Digital exercises']
    ],
    logo: ROUTE_FAMILY_LOGO,
    stylePicker(en) {
        const selected = themePref(), bg = customBg() || '#0F1A2B';
        const text = (lv, english) => en ? english : lv;
        const styles = [
            ['auto',text('Pēc ierīces','System'),text('Gaišs vai tumšs','Light or dark'),NEUTRAL_LIGHT],
            ['light',text('Kartes papīrs','Paper'),text('Gaišs','Light'),NEUTRAL_LIGHT],
            ['dark',text('Grafīts','Graphite'),text('Tumši zils','Dark blue'),NEUTRAL_DARK],
            ['true',text('Neitrāli tumšs','Neutral dark'),text('Pelēks','Grey'),'#121212'],
            ['oled',text('OLED melns','OLED black'),text('Melns fons','Black background'),'#000000'],
            ['custom',text('Pielāgots','Custom'),text('Sava fona krāsa','Your background'),bg]
        ];
        const cards = styles.map(([id,label,description,color]) => {
            const palette = paletteFrom(id === 'auto' ? NEUTRAL_DARK : color, id === 'custom' ? undefined : NEUTRAL_HUE).vars;
            return `<button type="button" class="sty ${selected === id ? 'on' : ''}" data-a="setTheme" data-v="${id}" aria-pressed="${selected === id}">
                <span class="sty-prev" style="background:${color}"><i style="background:${palette.surface}"><em style="background:${palette.accent}"></em><u style="background:${palette.ink}"></u></i></span>
                <b>${label}</b><span>${description}</span></button>`;
        });
        const colors = ['#0F1A2B','#0E1A14','#1D1217','#1A1D23','#F3EEE2','#EEF3F9','#F4F0F7'];
        const names = en ? ['Night','Forest','Bordeaux','Slate','Sand','Sky','Lavender'] : ['Nakts zils','Mežs','Bordo','Šīferis','Smilts','Debesis','Lavanda'];
        return `<div class="sty-grid mt-s" role="group" aria-label="${text('Stils','Style')}">${cards.join('')}</div>
            <div class="sty-custom mt"><label for="bgPick">${text('Pielāgotā fona krāsa','Custom background')}</label>
            <div class="row mt-s"><input type="color" id="bgPick" value="${bg}">
            ${colors.map((c,i) => `<button type="button" class="sw" data-a="pickBg" data-v="${c}" aria-label="${names[i]}" title="${names[i]}" style="background:${c}"></button>`).join('')}</div></div>`;
    },
    icon(name) {
        const path = ROUTE_FAMILY_ICONS[name] || ROUTE_FAMILY_ICONS.info;
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
    },
    brand(name, en, entry = false) {
        const tool = this.tools.find(item => item[0] === name) || this.tools[0];
        const description = name === 'RouteMaster' ? tool[en ? 4 : 3] : en ? 'Powered by RouteMaster' : 'Darbina RouteMaster';
        return this.logo + '<span class="' + (entry ? 'entry-wordmark' : 'family-wordmark') + '"><b>Route<span>' +
            tool[0].slice(5) + '</span></b><small class="' + (entry ? 'entry-attribution' : 'family-attribution') + '">' + description + '</small></span>';
    },
    footer(name, en, browser, privacy, learner = false) {
        const developer = en ? 'Developer: cadet.lv' : 'Izstrādātājs: cadet.lv';
        const credit = '<span class="dev-text"><span class="dev-full">' + developer + '</span><span class="dev-copy">© cadet.lv</span></span><i class="cadet-mark" aria-hidden="true"></i>';
        const brand = learner ? '<span class="dev-logo">' + credit + '</span>'
            : '<a class="dev-logo" href="https://cadet.lv/" target="_blank" rel="noopener" aria-label="' + developer + '">' + credit + '</a>';
        return brand + '<span class="foot-meta"><span>' + name + '</span><span>' +
            '<span class="foot-storage">' + (en ? 'Data stays on your device' : 'Dati paliek tavā ierīcē') + '</span>' + '</span><span>' + browser + '</span>' + privacy + '</span>';
    },
    usesPanels() {
        return matchMedia('(min-width:901px)').matches &&
            (document.body.classList.contains('route-master') ||
                (document.documentElement.hasAttribute('data-tool') && document.body.classList.contains('instructor') &&
                    !['present','preview','standalone','choosing-workspace'].some(name => document.body.classList.contains(name))));
    },
    scrollTop() {
        return this.usesPanels() ? document.querySelector('#main')?.scrollTop || 0 : window.scrollY || 0;
    },
    scrollTo(...args) {
        const panel = this.usesPanels() && document.querySelector('#main');
        if (panel) panel.scrollTo(...args);
        else window.scrollTo(...args);
    },
    sendPacket(target,context,taskId,token,origin) {
        if (!['RouteCards','RouteCheck'].includes(target) || !routeSuite.isRegistered(context)) throw Error();
        const url = new URL(this.url(target,context,taskId),location.href);
        const id = crypto.randomUUID();
        sessionStorage.setItem('route-suite:v1:receive', JSON.stringify({id,taskId,target,token,
            group:routeSuite.suffix(context),expires:Date.now()+60000}));
        url.searchParams.set('receive',id);
        url.searchParams.set('view','transfer');
        if (origin) url.searchParams.set('return',origin);
        location.assign(url.href);
    },
    returnView() {
        const view = new URLSearchParams(location.search).get('return');
        return ['overview', 'data', 'tools', 'assignments', 'inbox', 'results', 'incidents', 'simulations'].includes(view) ? view : '';
    },
    backLink(en, context, task) {
        const origin = this.returnView();
        const label = context && !origin
            ? (en ? 'Back to activity in RouteMaster' : 'Atpakaļ uz aktivitāti RouteMaster')
            : (en ? 'Back to RouteMaster' : 'Atpakaļ uz RouteMaster');
        const href = this.url('RouteMaster', context, task).replaceAll('&', '&amp;');
        return '<a class="family-back iconbtn ghost instructor-back" href="' + href + '" aria-label="' + label + '" title="' + label + '">' +
            this.icon('arrow') + '</a>';
    },
    url(name, context, task) {
        const tool = this.tools.find(item => item[0] === name);
        if (!tool || tool[1] === null) return '';
        const root = new URL(document.documentElement.dataset.familyRoot || './', location.href);
        const url = new URL(tool[1], root);
        const managed = /^[\w-]{1,100}$/.test(context?.activity || '') && /^[\w-]{1,100}$/.test(context?.group || '');
        if (managed && name === 'RouteMaster') {
            const assignedTask = /^[\w-]{1,100}$/.test(task || '') && typeof routeSuite !== 'undefined' && !!routeSuite.read('assignment:' + routeSuite.suffix(context) + ':' + task)?.publication;
            url.hash = 'activities/' + context.activity + '/' + context.group + (assignedTask ? '/' + task : '');
        } else if (managed && name === 'RouteWrite' && typeof routeSuite !== 'undefined') {
            const learner = routeSuite.read('assignment:' + routeSuite.suffix(context) + ':' + task)?.learner;
            if (/^#task=[\w-]+$/.test(learner || '')) url.hash = learner;
        } else if (managed && (name === 'RouteCards' || name === 'RouteCheck')) {
            url.search = new URLSearchParams(context);
            if (/^[\w-]{1,100}$/.test(task || '')) url.searchParams.set('task', task);
        }
        const origin = this.returnView();
        if (name === 'RouteMaster') {
            if (origin && (managed || ['overview','data','tools'].includes(origin))) url.hash = origin;
            else if (!managed) url.hash = 'overview';
        } else if (['RouteCards','RouteCheck'].includes(name) && origin && (managed || ['overview','data','tools'].includes(origin))) {
            url.searchParams.set('return', origin);
        }
        // Course access is granted by the published learner link, never by the instructor context.
        return url.pathname + url.search + url.hash;
    },
    menu(current, en, context, task) {
        const label = en ? 'Route tools' : 'Route rīki';
        return '<details class="family-switch"><summary class="iconbtn ghost" aria-label="' + label + '" title="' + label + '">' +
            this.icon('menu') + '</summary><nav aria-label="' + label + '">' + this.tools.map(
                ([name, path, icon]) => path === null
                    ? '<span class="family-tool-pending" aria-disabled="true">' + this.icon(icon) + '<span>' + name + '</span><small>' + (en ? 'In development' : 'Izstrādē') + '</small></span>'
                    : '<a href="' + this.url(name, context, task).replaceAll('&', '&amp;') + '"' +
                        (current === name ? ' aria-current="page"' : '') + '>' + this.icon(icon) + '<span>' + name + '</span></a>'
            ).join('') + '</nav></details>';
    }
};
document.addEventListener('click', event => {
    const menu = document.querySelector('.family-switch[open]');
    if (menu && (!menu.contains(event.target) || event.target.closest('a'))) menu.open = false;
});
document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const menu = document.querySelector('.family-switch[open]');
    if (menu) {
        menu.open = false;
        menu.querySelector('summary').focus();
    }
});

/* Developer mode (V5.7.5): one log and one panel for the whole Route family.
   The log keeps only short technical messages: no file contents, tokens or e-mails. */
const routeDev = {
    logKey: 'route-suite:devlog:v1', onKey: 'route-suite:dev:on', flagsKey: 'route-suite:dev:flags', limit: 600,
    source() {
        const tool = document.documentElement.dataset.tool;
        if (tool === 'cards') return 'RouteCards';
        if (tool === 'check') return 'RouteCheck';
        if (/\/routewrite\//.test(location.pathname)) return 'RouteWrite';
        if (/\/dev\//.test(location.pathname)) return 'DevPanel';
        return 'RouteMaster';
    },
    scrub(text) {
        return String(text ?? '').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[e-pasts]')
            .replace(/[A-Za-z0-9_\-+/=]{28,}/g, '[…]').replace(/\s+/g, ' ').trim().slice(0, 300);
    },
    read() {
        try { const list = JSON.parse(localStorage.getItem(this.logKey) || '[]'); return Array.isArray(list) ? list : []; } catch { return []; }
    },
    log(level, message, detail) {
        if (!['E','W','I','D'].includes(level)) level = 'I';
        const entry = { at: Date.now(), level, src: this.source(), msg: this.scrub(message) };
        if (detail) entry.where = this.scrub(detail).slice(0, 160);
        try {
            const list = this.read(), last = list.at(-1);
            if (last && last.msg === entry.msg && last.level === level && entry.at - last.at < 2000) { last.n = (last.n || 1) + 1; }
            else list.push(entry);
            localStorage.setItem(this.logKey, JSON.stringify(list.slice(-this.limit)));
        } catch { }
    },
    clear() { try { localStorage.removeItem(this.logKey); } catch { } },
    on() { try { return localStorage.getItem(this.onKey) === '1'; } catch { return false; } },
    setOn(value) {
        try {
            if (value) { localStorage.setItem(this.onKey, '1'); localStorage.setItem('routecheck:developer-mode', '1'); }
            else { localStorage.removeItem(this.onKey); localStorage.removeItem('routecheck:developer-mode'); localStorage.removeItem(this.flagsKey); }
        } catch { }
        this.applyFlags();
    },
    flags() { try { return JSON.parse(localStorage.getItem(this.flagsKey) || '{}') || {}; } catch { return {}; } },
    setFlag(name, value) {
        const flags = this.flags(); flags[name] = !!value;
        try { localStorage.setItem(this.flagsKey, JSON.stringify(flags)); } catch { }
        this.applyFlags();
    },
    panelUrl() { return new URL('dev/', new URL(document.documentElement.dataset.familyRoot || './', location.href)).href; },
    open() {
        this.setOn(true);
        this.log('I', 'Izstrādātāja panelis atvērts');
        dispatchEvent(new Event('route-dev'));
        const win = window.open(this.panelUrl(), 'route-dev-panel', 'popup=yes,width=1280,height=860');
        if (!win) location.assign(this.panelUrl()); else try { win.focus(); } catch { }
    },
    applyFlags() {
        const flags = this.on() ? this.flags() : {}, root = document.documentElement;
        root.classList.toggle('dev-bounds', !!flags.bounds);
        root.classList.toggle('dev-noanim', !!flags.noanim);
        root.classList.toggle('dev-taps', !!flags.taps);
        let badge = document.querySelector('.dev-size');
        if (flags.size && document.body) {
            if (!badge) { badge = document.createElement('div'); badge.className = 'dev-size'; document.body.append(badge); }
            badge.textContent = innerWidth + '×' + innerHeight + ' · ' + (innerWidth <= 600 ? 'telefons' : innerWidth <= 900 ? 'planšete' : innerWidth < 1800 ? 'dators' : 'platekrāns') + ' · DPR ' + devicePixelRatio;
        } else badge?.remove();
    }
};
(() => {
    if (/\/dev\//.test(location.pathname)) return;
    addEventListener('error', event => routeDev.log('E', event.message || 'Resursa kļūda: ' + (event.target?.tagName || ''),
        event.filename ? event.filename.split('/').slice(-2).join('/') + ':' + event.lineno : ''), true);
    addEventListener('unhandledrejection', event => routeDev.log('E', 'Neapstrādāts solījums: ' + (event.reason?.message || event.reason)));
    for (const [method, level] of [['error','E'], ['warn','W']]) {
        const original = console[method].bind(console);
        console[method] = (...args) => { try { routeDev.log(level, args.map(a => a?.message || (typeof a === 'string' ? a : '')).join(' ')); } catch { } original(...args); };
    }
    const view = () => location.pathname.split('/').filter(Boolean).slice(-1)[0] + (new URLSearchParams(location.search).get('view') ? '?view=' + new URLSearchParams(location.search).get('view') : '') + (location.hash.split('/')[0] || '');
    routeDev.log('D', 'Atvērts: ' + view());
    addEventListener('hashchange', () => routeDev.log('D', 'Skats: ' + view()));
    addEventListener('online', () => routeDev.log('I', 'Tīkls: tiešsaistē'));
    addEventListener('offline', () => routeDev.log('W', 'Tīkls: bezsaistē'));
    addEventListener('storage', event => { if ([routeDev.onKey, routeDev.flagsKey].includes(event.key)) routeDev.applyFlags(); });
    addEventListener('resize', () => routeDev.flags().size && routeDev.applyFlags());
    addEventListener('DOMContentLoaded', () => routeDev.applyFlags());
    let taps = [];
    document.addEventListener('pointerdown', event => {
        if (!document.documentElement.classList.contains('dev-taps')) return;
        const dot = document.createElement('i'); dot.className = 'dev-tap';
        dot.style.left = event.clientX + 'px'; dot.style.top = event.clientY + 'px';
        document.body.append(dot); setTimeout(() => dot.remove(), 600);
    }, true);
    // Hidden: five quick taps on the "About" navigation item or the About page title open the panel.
    document.addEventListener('click', event => {
        const about = event.target.closest('#nav a[href="#about"], .nav-item[data-v="about"], [data-a="page"][data-v="about"], #aboutTrigger, .about-trigger') ||
            (location.hash === '#about' && event.target.closest('#main h1'));
        if (!about || document.body.classList.contains('standalone')) return;
        const now = Date.now();
        taps = [...taps.filter(time => now - time < 4000), now];
        if (taps.length >= 5) { taps = []; routeDev.open(); }
    }, true);
})();

/* Search for the whole family (V5.8.0): every word of the query must appear anywhere in the text,
   without case or diacritics ("kalns" finds "Grīziņkalns", "ceklec" finds "Čekļecovs"). */
const routeSearch = {
    fold: text => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(),
    match(text, query) {
        const words = routeSearch.fold(query).split(/\s+/).filter(Boolean);
        if (!words.length) return true;
        const hay = routeSearch.fold(text);
        return words.every(word => hay.includes(word));
    }
};
// Generic list filter: <input data-filter="#target"> and optional <select data-filter="#target" data-filter-key="group">;
// rows inside the target carry data-search="…" and data-f-<key>="value". Rows that do not match are hidden.
(() => {
    const apply = target => {
        const box = document.querySelector(target);
        if (!box) return;
        const controls = [...document.querySelectorAll(`[data-filter="${CSS.escape(target)}"]`)];
        const query = controls.filter(c => !c.dataset.filterKey).map(c => c.value).join(' ');
        const selects = controls.filter(c => c.dataset.filterKey && c.value);
        let shown = 0;
        for (const row of box.querySelectorAll('[data-search]')) {
            const ok = routeSearch.match(row.dataset.search, query) && selects.every(s => (row.dataset['f' + s.dataset.filterKey[0].toUpperCase() + s.dataset.filterKey.slice(1)] || '') === s.value);
            row.hidden = !ok;
            if (ok) shown++;
        }
        const count = document.querySelector(`[data-filter-count="${CSS.escape(target)}"]`);
        if (count) count.textContent = String(shown);
        const empty = box.querySelector('.filter-empty');
        if (empty) empty.hidden = shown > 0;
    };
    const handle = event => { const target = event.target.closest?.('[data-filter]')?.dataset.filter; if (target) apply(target); };
    document.addEventListener('input', handle);
    document.addEventListener('change', handle);
    window.routeFilterApply = apply;
})();

/* V5.8.0: a row of buttons that does not fit on one line becomes a stack of full-width buttons (all tools). */
(() => {
    if (/\/dev\//.test(location.pathname)) return;
    const isButton = el => el.matches('button, a.button, a.btn, .btn, label.btn, label.button, .file-drop');
    let queued = false;
    const check = () => {
        queued = false;
        for (const box of document.querySelectorAll('#main :is(.tools, .row, .actions, .danger-actions, .rs-top-actions, .mod-links)')) {
            if (box.closest('.mark, .chips, .segmented, table') || box.matches('.mod-links')) continue;
            const items = [...box.children].filter(el => el.offsetParent !== null && !el.hidden);
            if (items.length < 2 || !items.every(isButton)) { box.classList.remove('btn-stack'); continue; }
            box.classList.remove('btn-stack');
            const tops = new Set(items.map(el => Math.round(el.getBoundingClientRect().top)));
            if (tops.size > 1) box.classList.add('btn-stack');
        }
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
    addEventListener('resize', queue);
    addEventListener('DOMContentLoaded', () => {
        const main = document.querySelector('#main') || document.body;
        new MutationObserver(queue).observe(main, {childList:true, subtree:true});
        queue();
    });
})();

/* V5.8.0: short codes through the Route Apps Script server (docs/APPS-SCRIPT.md). It fills RouteCheck's own
   SHORT_CODE.provider contract: put(text, {kind}) → code, get(code) → text. Only the QR text travels. */
const routeShortcode = (() => {
    const rule = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{10,}\/exec$/;
    let override = '';
    try { override = routeDev.on() ? localStorage.getItem('route-suite:dev:shortcode-url') || '' : ''; } catch { }
    const url = rule.test(override) ? override : typeof ROUTE_SHORTCODE_URL === 'string' && rule.test(ROUTE_SHORTCODE_URL) ? ROUTE_SHORTCODE_URL : '';
    const offline = 'Nav savienojuma ar īso kodu serveri. QR un saite darbojas arī bez interneta — izmanto tos.';
    // Every call has a time limit: a missing network must never block the QR, the link or the work.
    const call = async body => {
        if (navigator.onLine === false) throw Error(offline);
        const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 12000);
        try {
            const response = await fetch(url, { method:'POST', headers:{ 'Content-Type':'text/plain;charset=utf-8' }, body:JSON.stringify(body), cache:'no-store', redirect:'follow', signal:controller.signal });
            if (!response.ok) throw Error('HTTP ' + response.status);
            return await response.json();
        } catch (error) {
            routeDev.log('W', 'Īso kodu serveris nav sasniedzams: ' + (error?.name === 'AbortError' ? 'taimauts 12 s' : error?.message || error));
            throw Error(offline);
        } finally { clearTimeout(timer); }
    };
    const message = error => ({ busy:'Īsā koda serveris pašlaik aizņemts. Mēģini pēc minūtes vai izmanto QR.', 'bad-text':'Šo saturu nevar nodot ar īso kodu. Izmanto QR vai saiti.', full:'Īsā koda serveris ir pilns. Izmanto QR vai saiti.' })[error] || 'Īsā koda serveris neatbild. Izmanto QR vai saiti.';
    const provider = {
        async put(text, { kind } = {}) {
            const out = await call({ action:'put', kind, text });
            if (!out?.ok) { routeDev.log('W', 'Īsais kods netika izveidots: ' + (out?.error || 'nav atbildes')); throw Error(message(out?.error)); }
            return out.code;
        },
        async get(code) {
            const out = await call({ action:'get', code });
            if (out?.ok) return out.text;
            if (out?.error === 'not-found') return '';
            routeDev.log('W', 'Īsais kods netika nolasīts: ' + (out?.error || 'nav atbildes'));
            throw Error(message(out?.error));
        }
    };
    if (url) addEventListener('DOMContentLoaded', () => { if (typeof SHORT_CODE !== 'undefined') SHORT_CODE.provider = provider; });
    return { url, provider, call, rule };
})();

/* V5.9.0: a new tool notice is repeated as a short toast at the bottom (instructor tools only). */
(() => {
    if (/\/(dev|routewrite)\//.test(location.pathname) || !document.documentElement.dataset.tool) return;
    let last = '', timer = 0;
    const show = (text, bad) => {
        document.querySelector('.route-toast')?.remove();
        // Text comes from an attribute (CSS) so the page has one copy of the message; the original notice keeps its role.
        const el = document.createElement('div'); el.className = 'route-toast' + (bad ? ' bad' : ''); el.setAttribute('aria-hidden', 'true'); el.dataset.text = text;
        document.body.append(el); clearTimeout(timer); timer = setTimeout(() => el.remove(), 4500);
    };
    const check = () => {
        const note = document.querySelector('#main > .notice:not(.route-card-hint), #main > div > .notice:not(.route-card-hint)');
        const text = note?.textContent.trim() || '';
        // Only when the notice itself is not visible (scrolled away); a visible notice is not repeated.
        const r = note?.getBoundingClientRect(), header = document.querySelector('.top')?.getBoundingClientRect().bottom || 0;
        const visible = r && r.bottom > header && r.top < innerHeight;
        if (text && text !== last && !visible && !document.body.classList.contains('standalone')) show(text.slice(0, 240), note.matches('.bad, [role=alert]'));
        last = text;
    };
    addEventListener('DOMContentLoaded', () => { const main = document.querySelector('#main'); if (main) new MutationObserver(() => requestAnimationFrame(check)).observe(main, { childList: true }); });
})();

// A full data wipe in one tab reloads every other open instructor tab (Master, RouteCards, RouteCheck),
// so none of them can write its old in-memory state back. Participant pages (RouteWrite) are left alone.
(() => {
    if (/\/routewrite\//.test(location.pathname)) return;
    addEventListener('storage', event => {
        if (event.key !== 'route-suite:wiped' || !event.newValue) return;
        // Until the reload completes this tab must not write its old state back.
        const set = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) { if (/^(route-suite:|routemaster:)/.test(key)) return; return set.call(this, key, value); };
        location.reload();
    });
})();
