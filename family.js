const ROUTE_FAMILY_VERSION = "5.9.3";
const ROUTE_SHORTCODE_URL = "https://script.google.com/macros/s/AKfycbxg7Xjq7dOzH-OA72i6HV2nWgt0VKrLnxPMtCZ77lPuIZTqe5KNLxJ-D8BIC0XupiMF/exec";
const ROUTE_FAMILY_ICONS = {
    cloud: 'M7 18.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 17.8 9 4.75 4.75 0 0 1 17.25 18.5H7Z',
    key: 'M15 14a5 5 0 1 0-5-5 5 5 0 0 0 5 5ZM11.5 12.5 3 21v-4h3v-3h3',
    bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16M10 20a2 2 0 0 0 4 0',
    home: 'M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5',
    route: 'M5 19a2 2 0 1 0 0-.01M19 5a2 2 0 1 0 0-.01M7 18c6 0 4-6 8-7s4-4 4-4',
    sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4',
    arrow: 'M5 12h14M13 6l6 6-6 6',
    chevDown: 'M6 9l6 6 6-6',
    play: 'M8 5l11 7-11 7z',
    present: 'M3 5h18v11H3zM8 20h8M12 16v4',
    qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2M14 18h2v2h4',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0',
    share: 'M18 8a3 3 0 1 0-3-3M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
    search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20',
    scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16',
    results: 'M5 20V10M12 20V4M19 20v-7',
    flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
    phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
    createCard: 'M10 17l-2 2-5 2 2-5L16.75 4.25a2.83 2.83 0 0 1 4 4L18 11M14.75 6.25l4 4M5 16l3 3M22 17.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM15.5 17.5h4M17.5 15.5v4',
    edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
    table: 'M3 5h18v14H3zM3 10h18M3 15h18M9 5v14',
    list: 'M8 6h12M8 12h12M8 18h12M4 6h0M4 12h0M4 18h0',
    phone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
    monitor: 'M3 4h18v12H3zM8 20h8M12 16v4',
    refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
    grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
    dock: 'M3 4h18v16H3zM15 4v16',
    undock: 'M4 8h12v12H4zM8 4h12v12',
    calc: 'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM7 6h10v4H7zM8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01',
    data: 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h0',
    menu: 'M4 7h16M4 12h16M4 17h16',
    sidebar: 'M3 5h18v14H3zM9 5v14',
    airplane: 'M12 2c1.1 0 2 1 2 2.2V9l7 5v2l-7-2v4l2 2v2l-4-1-4 1v-2l2-2v-4l-7 2v-2l7-5V4.2C10 3 10.9 2 12 2Z',
    sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
    auto: 'M12 3a9 9 0 1 0 0 18V3z M12 3a9 9 0 0 1 0 18',
    plus: 'M12 5v14M5 12h14',
    x: 'M6 6l12 12M18 6 6 18',
    book: 'M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h6',
    eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
    eyeoff: 'M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.4-1M9.9 9.9a3 3 0 0 0 4.2 4.2',
};
const ROUTE_FAMILY_LOGO = `<svg viewBox="0 0 34 34" aria-hidden="true"><rect x="1" y="1" width="32" height="32" rx="9" fill="var(--accent)"/><path d="M8 25 13 16l5 5 8-12" fill="none" stroke="var(--accent-ink)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="26" cy="9" r="3" fill="none" stroke="var(--accent-ink)" stroke-width="2"/><path d="M5.5 25.5 8 21l2.5 4.5z" fill="var(--accent-ink)"/></svg>`;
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
