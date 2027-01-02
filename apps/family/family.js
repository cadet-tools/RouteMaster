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
    logo: ROUTE_BRAND_ICONS.RouteMaster,
    brandIcon(name) {
        return Object.hasOwn(ROUTE_BRAND_ICONS, name) ? ROUTE_BRAND_ICONS[name] : ROUTE_BRAND_ICONS.RouteMaster;
    },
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
        return this.brandIcon(tool[0]) + '<span class="' + (entry ? 'entry-wordmark' : 'family-wordmark') + '"><b>Route<span>' +
            tool[0].slice(5) + '</span></b><small class="' + (entry ? 'entry-attribution' : 'family-attribution') + '">' + description + '</small></span>';
    },
    footer(name, en, browser, privacy, learner = false) {
        const developer = en ? 'Developer: cadet.lv' : 'Izstrādātājs: cadet.lv';
        const credit = '<span class="dev-text"><span class="dev-full">' + developer + '</span><span class="dev-copy">© cadet.lv</span></span><i class="cadet-mark" aria-hidden="true"></i>';
        const brand = learner ? '<span class="dev-logo">' + credit + '</span>'
            : '<a class="dev-logo" href="https://cadet.lv/" target="_blank" rel="noopener" aria-label="' + developer + '">' + credit + '</a>';
        return brand + '<span class="foot-meta"><span>' + name + '</span><span>' +
            '<span class="foot-storage">' + (en ? 'Data stays on your device' : /\/routewrite\//.test(location.pathname) ? 'Dati paliek Jūsu ierīcē' : 'Dati paliek tavā ierīcē') + '</span>' + '</span><span>' + browser + '</span>' + privacy + '</span>';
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
                    ? '<span class="family-tool-pending" aria-disabled="true">' + this.brandIcon(name) + '<span>' + name + '</span><small>' + (en ? 'In development' : 'Izstrādē') + '</small></span>'
                    : '<a href="' + this.url(name, context, task).replaceAll('&', '&amp;') + '"' +
                        (current === name ? ' aria-current="page"' : '') + '>' + this.brandIcon(name) + '<span>' + name + '</span></a>'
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
    // V5.10.1: Latvian endings are tolerated («kopijas» finds «kopija») and small linking words are skipped.
    stop: new Set(['un', 'ar', 'par', 'no', 'uz', 'pie', 'vai', 'the', 'and', 'of']),
    stem: word => word.length >= 5 ? word.replace(/(iem|am|em|im|um|os|as|es|is|us|ai|ei|a|e|i|u|s|o)$/, '') : word,
    match(text, query) {
        const words = routeSearch.fold(query).split(/[\s,.;:]+/).filter(w => w && !routeSearch.stop.has(w));
        if (!words.length) return true;
        const hay = routeSearch.fold(text);
        return words.every(word => hay.includes(word) || hay.includes(routeSearch.stem(word)));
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
        // V5.12.7: folded groups of rows (e.g. received work by activity) hide when none of their rows match.
        // V5.12.9: while searching, a folded group with matches opens (e.g. completed activities).
        const searching = [...document.querySelectorAll(`[data-filter="${CSS.escape(target)}"]`)].some(c => c.value);
        for (const group of box.querySelectorAll('details[data-filter-group]')) { group.hidden = !group.querySelector('[data-search]:not([hidden])'); if (searching && !group.hidden) group.open = true; }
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
        // Folding the side menu changes the width without a window resize. Only the width counts: a stack changes the height.
        let width = 0;
        if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (main.clientWidth !== width) { width = main.clientWidth; queue(); } }).observe(main);
        queue();
    });
})();

/* V5.8.0: short codes through the Route Apps Script server (docs/APPS-SCRIPT.md). It fills RouteCheck's own
   SHORT_CODE.provider contract: put(text, {kind}) → code, get(code) → text. Only the QR text travels. */
// V5.12.10 one tally for every view (RouteWrite, RouteCheck, RouteMaster): from the result code the participant gets
// (feedbackData: c = [ok, near, wrong incl. imprecise, empty], r = codes per leg) — precise, within tolerance, imprecise,
// errors and empty are counted the same way everywhere. Grading itself is unchanged.
function routeTally(o) {
    if (!o || !Array.isArray(o.c)) return null;
    let imp = 0;
    if (Array.isArray(o.r) && Array.isArray(o.f) && typeof fbDecode === 'function' && typeof fbImprecise === 'function')
        for (const row of o.r) for (let j = 0; j < o.f.length; j++) if (fbImprecise(fbDecode(o, row[j]))) imp++;
    const empty = +o.c[3] || 0;
    return {ok:+o.c[0] || 0, near:+o.c[1] || 0, imp, bad:Math.max(0, (+o.c[2] || 0) - imp), empty};
}
// Master/RouteCheck result detail (ok/near/bad from RouteCheck assess; bad includes imprecise and empty, V5.12.10 adds imp/empty).
function routeTallyDetail(d) {
    if (!d || d.ok === undefined) return null;
    // Results saved before V5.12.10 have no separate counts; the empty fields can still be read from the legs.
    const imp = +d.imp || 0, empty = +(d.empty ?? (d.legs || []).flatMap(leg => leg.c || []).filter(c => c[2] === 'bad' && !String(c[1] || '').trim()).length) || 0;
    return {ok:+d.ok || 0, near:+d.near || 0, imp, bad:Math.max(0, (+d.bad || 0) - imp - empty), empty};
}
function routeTallyText(t, tr) {
    if (!t) return '';
    return [[t.ok, tr('precīzi', 'exact')], [t.near, tr('pielaidē', 'within tolerance')], [t.imp, tr('neprecīzi', 'imprecise')], [t.bad, tr('kļūdas', 'errors')], [t.empty, tr('neaizpildīti', 'empty')]]
        .filter(([n], i) => i < 2 || n).map(([n, l]) => n + ' ' + l).join(' · ');
}
const routeShortcode = (() => {
    const rule = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{10,}\/exec$/;
    let override = '';
    try { override = routeDev.on() ? localStorage.getItem('route-suite:dev:shortcode-url') || '' : ''; } catch { }
    // The test environment always uses its own server, so test work can never reach the public one.
    const url = typeof ROUTE_TEST_SITE !== 'undefined' ? ROUTE_SHORTCODE_URL : rule.test(override) ? override : typeof ROUTE_SHORTCODE_URL === 'string' && rule.test(ROUTE_SHORTCODE_URL) ? ROUTE_SHORTCODE_URL : '';
    const offline = 'Nav savienojuma ar īso kodu serveri. QR un saite darbojas arī bez interneta — izmanto tos.';
    // Every call has a time limit: a missing network must never block the QR, the link or the work.
    const call = async body => {
        if (navigator.onLine === false) throw Error(offline);
        // New work is issued with a permission of the licence server (apps/licence/licence.js); participant pages have neither.
        if (['put', 'inbox.create'].includes(body.action) && window.routeLicence?.permit) { const ticket = await window.routeLicence.permit(); if (ticket) body = { ...body, ticket }; }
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
    const message = error => ({ busy:'Īsā koda serveris pašlaik aizņemts. Mēģini pēc minūtes vai izmanto QR.', 'bad-text':'Šo saturu nevar nodot ar īso kodu. Izmanto QR vai saiti.', 'no-licence':'Īso kodu jaunam uzdevumam izsniedz ar derīgu licenci. Pārbaudi licenci iestatījumos; QR un saite darbojas.', full:'Īsā koda serveris ir pilns. Izmanto QR vai saiti.' })[error] || 'Īsā koda serveris neatbild. Izmanto QR vai saiti.';
    const used = new Map();
    const provider = {
        async put(text, { kind } = {}) {
            const out = await call({ action:'put', kind, text });
            if (!out?.ok) { routeDev.log('W', 'Īsais kods netika izveidots: ' + (out?.error || 'nav atbildes')); throw Error(message(out?.error)); }
            return out.code;
        },
        async get(code) {
            const out = await call({ action:'get', code });
            // A one-time code is gone from the server after the first reading. If using its content failed, the same page can
            // try the same code again (an unlock, a permission, a result); nothing is read from the server twice.
            if (out?.ok) { used.set(code, out.text); return out.text; }
            if (out?.error === 'not-found') return used.get(code) || '';
            routeDev.log('W', 'Īsais kods netika nolasīts: ' + (out?.error || 'nav atbildes'));
            throw Error(message(out?.error));
        }
    };
    if (url) addEventListener('DOMContentLoaded', () => { if (typeof SHORT_CODE !== 'undefined') SHORT_CODE.provider = provider; });
    // V5.11.0 remote task link (server V3 kind 'rtask'): valid until the date the instructor chose (≤ 30 days).
    async function remoteLink(text, until) {
        const ttlMs = Math.max(3600e3, Math.min(30 * 864e5, (until || Date.now() + 14 * 864e5) - Date.now()));
        const out = await call({ action: 'put', kind: 'rtask', text, ttlMs });
        if (!out?.ok) throw Error(out?.error || 'no-response');
        return { code: out.code, expires: out.expires };
    }
    // V5.13.0: the deployed server version (doGet), cached for the page; 0 when unknown/offline.
    let versionAsk = null;
    const version = () => versionAsk || (versionAsk = (async () => {
        if (!url || navigator.onLine === false) return 0;
        try { const r = await fetch(url, { cache: 'no-store', redirect: 'follow' }); const j = await r.json(); return Number(j?.version) || 0; }
        catch { versionAsk = null; return 0; }
    })());
    return { url, provider, call, rule, remoteLink, version };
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

// V5.9.5: in RouteWrite the short code appears by itself next to a submission / incident / request QR when the
// server is reachable (no extra tap), and the text says who it is for. Without internet the QR works as before.
(() => {
    if (!/\/routewrite\//.test(location.pathname)) return;
    const asked = new Set();
    addEventListener('DOMContentLoaded', () => {
        if (typeof shortCodeGive === 'function') {
            const base = shortCodeGive;
            shortCodeGive = kind => base(kind)
                .replace('Ievadi to otrā ierīcē. Derīgs 30 min, vienu reizi.', 'Nosauciet vai parādiet šo kodu nodarbību vadītājam — viņš to ievada RouteMaster. Derīgs 30 min, vienu reizi.')
                .replace('Enter it on the other device. Valid for 30 min, once.', 'Tell or show this code to the instructor — they enter it in RouteMaster. Valid 30 min, once.');
        }
        const auto = () => {
            const button = document.querySelector('#main .short-give [data-a=shortGive]');
            if (!button || !navigator.onLine || !(typeof routeShortcode !== 'undefined' && routeShortcode.url) || typeof currentQrText !== 'function') return;
            // V5.10.0: a remote task sends the work through the server inbox — no short code for the instructor.
            if (document.body.classList.contains('route-remote')) return;
            const key = button.dataset.v + '|' + currentQrText();
            if (!currentQrText() || asked.has(key)) return;
            asked.add(key);
            button.click();
        };
        new MutationObserver(() => requestAnimationFrame(auto)).observe(document.body, {childList: true, subtree: true});
    });
})();

// V5.9.5 shared data layer (MODULE-MERGE step 5): one read model over the existing storage keys for Master and the
// instructor tools. Keys, formats and owners stay the same (Master: route-suite:v1:*, RouteCards/RouteCheck: their
// workspaces); every view that counts works, participants or results reads them here, so the numbers agree.
const routeData = (() => {
    const prefix = 'route-suite:v1:';
    const json = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
    const master = () => json(prefix + 'master') || { activities: [], groups: [], people: [], final: {} };
    const groupName = id => master().groups.find(g => g.id === id)?.name || '';
    const activityName = id => master().activities.find(a => a.id === id)?.name || '';
    const key = (activity, group, task) => [activity, group, task].join(':');
    const assignment = (activity, group, task) => json(prefix + 'assignment:' + key(activity, group, task));
    // Results of an assignment are always the delivery for that task; `current` is false when grading changed since.
    function delivery(activity, group, task) {
        const value = json(prefix + 'results:' + key(activity, group, task)), item = assignment(activity, group, task);
        if (!value || value.task !== task || !Array.isArray(value.results)) return { results: [], current: true, exists: false };
        return { results: value.results, current: !item?.reviewRevision || value.reviewRevision === item.reviewRevision, exists: true, raw: value };
    }
    function deliveries() {
        const out = [];
        for (const k of Object.keys(localStorage)) {
            if (!k.startsWith(prefix + 'results:')) continue;
            const [activity, group, task] = k.slice((prefix + 'results:').length).split(':');
            const d = delivery(activity, group, task);
            if (d.exists) out.push({ activity, group, task, assignment: assignment(activity, group, task), ...d });
        }
        return out;
    }
    const works = () => deliveries().flatMap(d => d.results.map(work => ({ ...work, activity: d.activity, group: d.group, task: d.task, title: d.assignment?.title || '', current: d.current })));
    const workCount = (context, task) => context ? delivery(context.activity, context.group, task).results.length : 0;
    const cards = () => Object.values((json('routemaster:routecards:v1:v4:workspace') || {}).tasks || {}).filter(r => r?.id);
    return { master, groupName, activityName, assignment, delivery, deliveries, works, workCount, cards };
})();

// V5.9.5 remote submission (Apps Script V2 inbox). The instructor workspace owns inboxes {id,key,expires}
// (key never leaves instructor devices; synced only inside the encrypted Drive copy and backup). A published task
// carries only the inbox id (`ib`). The participant puts the same encrypted #submit= link that the QR holds, with a
// content-derived id: resending is idempotent and returns the same receipt. The instructor takes (non-destructive),
// saves, then acks — only then the item leaves the server and the participant sees "received by instructor".
const routeInbox = (() => {
    const storeKey = 'route-suite:v1:inbox', renewBefore = 3 * 864e5;
    const read = () => {
        try { const v = JSON.parse(localStorage.getItem(storeKey) || 'null'); return v && Array.isArray(v.boxes) ? v : { boxes: [] }; }
        catch { return { boxes: [] }; }
    };
    const live = () => read().boxes.filter(b => b.expires > Date.now());
    const current = () => live().filter(b => b.expires > Date.now() + renewBefore).at(-1) || null;
    const ready = () => !!(typeof routeShortcode !== 'undefined' && routeShortcode.url);
    async function ensure() {
        const found = current();
        if (found || !ready() || navigator.onLine === false) return found;
        const out = await routeShortcode.call({ action: 'inbox.create' });
        if (!out?.ok || !/^[a-f0-9]{20}$/.test(out.inbox)) { routeDev.log('W', 'Iesūtni neizdevās izveidot: ' + (out?.error || 'nav atbildes')); return null; }
        const box = { id: out.inbox, key: out.key, expires: out.expires };
        const data = read();
        data.boxes = [...data.boxes.filter(b => b.expires > Date.now()), box].slice(-6);
        if (!data.mail && mail()) data.mail = { email: mail(), secret: secret() };
        localStorage.setItem(storeKey, JSON.stringify(data));
        routeDev.log('I', 'Izveidota attālināto darbu iesūtne');
        // A new inbox gets the instructor's e-mail address too (V3); an older server simply refuses — nothing breaks.
        if (mail()) routeShortcode.call({ action: 'inbox.mail', inbox: box.id, key: box.key, email: mail(), secret: secret() }).catch(() => {});
        return box;
    }
    async function itemId(text) {
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
        return btoa(String.fromCharCode(...digest)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, 32);
    }
    // V5.11.0: `hint` (work|incident|request|start) only shapes the instructor's e-mail; `reply` is the participant's reply inbox id.
    async function put(inbox, text, extra = {}) {
        const id = await itemId(text);
        const body = { action: 'inbox.put', inbox, id, text };
        if (['work', 'incident', 'request', 'start'].includes(extra.hint)) body.hint = extra.hint;
        if (/^[a-f0-9]{20}$/.test(extra.reply || '')) body.reply = extra.reply;
        const out = await routeShortcode.call(body);
        return { ...out, id };
    }
    // V5.11.0 e-mail notices for the inbox owner (server V3). The address is set on every live inbox of this workspace.
    const mailKey = 'route-suite:v1:mail';
    // The confirmed pair is kept with the inboxes, so an inbox made on another device gets the address too. The two separate
    // keys are the earlier place (this device only) and still hold a pair that is not confirmed yet.
    const mail = () => { const saved = read().mail; if (saved) return saved.email; try { return localStorage.getItem(mailKey) || ''; } catch { return ''; } };
    // V5.11.2 (server V4): the address is confirmed with a code the server e-mails. The confirmed pair is
    // e-mail + this workspace's random secret (synced with the instructor data; the server keeps only a hash).
    const secretKey = 'route-suite:v1:mail-secret';
    const secret = () => {
        try {
            let v = read().mail?.secret || localStorage.getItem(secretKey) || '';
            if (!/^[a-f0-9]{32}$/.test(v)) { v = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem(secretKey, v); }
            return v;
        } catch { return ''; }
    };
    const pendingKey = 'route-suite:v1:mail-pending';
    const pending = () => { try { const v = JSON.parse(localStorage.getItem(pendingKey) || 'null'); return v && v.expires > Date.now() ? v : null; } catch { return null; } };
    // 'verified' | 'pending' | 'v3' (server without confirmation) | error code
    async function mailStart(email) {
        let out; try { out = await routeShortcode.call({ action: 'mail.start', email, secret: secret() }); } catch { out = { ok: false, error: 'network' }; }
        if (out?.ok && out.verified) return 'verified';
        if (out?.ok && out.pending) { try { localStorage.setItem(pendingKey, JSON.stringify({ email, expires: out.expires || Date.now() + 15 * 60e3 })); } catch { } return 'pending'; }
        if (out?.error === 'unknown-action') return 'v3';
        return out?.error || 'no-response';
    }
    async function mailVerify(code) {
        const p = pending(); if (!p) return 'no-code';
        let out; try { out = await routeShortcode.call({ action: 'mail.verify', email: p.email, secret: secret(), code: String(code || '').replace(/\s/g, '') }); } catch { out = { ok: false, error: 'network' }; }
        if (!out?.ok) return out?.error || 'no-response';
        try { localStorage.removeItem(pendingKey); } catch { }
        await setMail(p.email);
        return 'verified';
    }
    async function setMail(email) {
        const results = [];
        for (const box of live()) {
            let out; try { out = await routeShortcode.call({ action: 'inbox.mail', inbox: box.id, key: box.key, email, secret: secret() }); } catch { out = { ok: false, error: 'network' }; }
            results.push(out?.ok ? 'ok' : out?.error || 'no-response');
        }
        // Saved on this device also before an inbox exists (it is added to inboxes RouteCards creates later).
        if (results.includes('ok') || !email || !results.length) { try { localStorage.setItem(storeKey, JSON.stringify({ ...read(), mail: { email, secret: secret() } })); email ? localStorage.setItem(mailKey, email) : localStorage.removeItem(mailKey); } catch { } }
        if (!email) { try { localStorage.removeItem(pendingKey); } catch { } }
        return results;
    }
    const status = (inbox, id) => routeShortcode.call({ action: 'inbox.status', inbox, id });
    async function take() {
        const items = [], errors = [], incidents = [], failed = [];
        for (const box of live()) {
            let out;
            try { out = await routeShortcode.call({ action: 'inbox.take', inbox: box.id, key: box.key }); }
            catch (e) { out = { ok: false, error: 'network' }; }
            if (out?.ok && Array.isArray(out.items)) items.push(...out.items.map(item => ({ ...item, box })));
            // V5.12.0 (server V7): the server's own incident records for this inbox (kept also while Master was closed).
            if (out?.ok && Array.isArray(out.incidents)) incidents.push(...out.incidents.map(x => ({ ...x, box })));
            // V5.12.7: only a failed read is an error (older servers simply have no incident list); failed inboxes are named.
            if (!out?.ok) { errors.push(out?.error || 'no-response'); failed.push(box.id); }
        }
        // Never log ids or keys — only the error kind.
        if (errors.length) routeDev.log('W', 'Iesūtnes nolasīšana neizdevās: ' + [...new Set(errors)].join(', '));
        items.errors = errors; items.incidents = incidents; items.failedBoxes = failed;
        return items;
    }
    const ack = (box, ids, incidents = []) => routeShortcode.call({ action: 'inbox.ack', inbox: box.id, key: box.key, ids, ...(incidents.length ? { incidents } : {}) });
    // V5.12.0 instructor actions on a participant's server session (server V7): correction permission, revoke, open details.
    const boxOf = id => live().find(b => b.id === id) || null;
    async function session(action, inbox, task, attempt) {
        const box = boxOf(inbox); if (!box) return { ok: false, error: 'no-inbox' };
        try { return await routeShortcode.call({ action, inbox: box.id, key: box.key, task, ...(attempt ? { attempt } : {}) }); } catch { return { ok: false, error: 'network' }; }
    }
    return { read, live, current, ensure, put, status, take, ack, itemId, ready, mail, setMail, mailStart, mailVerify, pending, secret, session, boxOf };
})();

// V9: bind a personal code to this exact task-link hash in this tab, never use a global cached code.
const routePersonalCode = (() => {
    const prefix = 'routemaster:routewrite:v2:k:';
    const from = search => {
        const k = new URLSearchParams(search).get('k') || '';
        return /^[A-Za-z2-9]{8}$/.test(k) ? k.toUpperCase() : '';
    };
    const remember = (hash, code) => { try { sessionStorage.setItem(prefix + hash, code || ''); } catch { } };
    const get = (hash = location.hash) => { try { return sessionStorage.getItem(prefix + hash) || ''; } catch { return ''; } };
    if (/\/routewrite\//.test(location.pathname) && /^#task=/.test(location.hash) && new URLSearchParams(location.search).has('k')) remember(location.hash, from(location.search));
    return { from, remember, get };
})();

// V5.11.6 participant ID: made when the participant enters a name (5 characters, per attempt, only on this phone).
// It goes into the encrypted work (`pid`) and to the server with the answers (no name), and is shown next to the name.
// Learner-only mode/inbox data follows the local personal slot; other tools retain their original storage.
const routeLearnerStorage = typeof routeStudentStorage !== 'undefined' ? routeStudentStorage : localStorage;
const routePid = (() => {
    const P = 'routemaster:routewrite:v1:', A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const get = k => { try { return JSON.parse(localStorage.getItem(P + k) || 'null'); } catch { return null; } };
    const set = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch { } };
    function of(att, create) {
        if (!/^[\w-]{4,40}$/.test(att || '')) return '';
        let v = get('pid:' + att);
        if (!/^[A-Z2-9]{5}$/.test(v || '') && create) { v = Array.from(crypto.getRandomValues(new Uint8Array(5)), n => A[n % A.length]).join(''); set('pid:' + att, v); }
        return /^[A-Z2-9]{5}$/.test(v || '') ? v : '';
    }
    return { of, source: att => att ? get('gsrc:' + att) : null, remember: (att, v) => set('gsrc:' + att, v),
        session: att => att ? get('sess:' + att) : null, keepSession: (att, v) => set('sess:' + att, v),
        summary: att => att ? get('summary:' + att) : null, keep: (att, v) => set('summary:' + att, v) };
})();

// V5.9.5 RouteWrite: "send remotely" next to the submission QR when the task has an inbox (`ib`) and the server is
// reachable. A receipt is kept on the phone; the participant can see when the instructor has received and saved it.
(() => {
    if (!/\/routewrite\//.test(location.pathname)) return;
    const en = () => document.documentElement.lang === 'en';
    const tr = (lv, english) => en() ? english : lv;
    const keyOf = id => 'routemaster:routewrite:v1:remote:' + id;
    const load = id => { try { return JSON.parse(localStorage.getItem(keyOf(id)) || 'null'); } catch { return null; } };
    const save = (id, value) => { try { localStorage.setItem(keyOf(id), JSON.stringify(value)); } catch { } };
    let current = null, timer = 0;
    // V5.10.0 remote mode: the task's `rm`/`ch` are kept per task id (the draft keeps only known task fields).
    const modeKey = id => 'routemaster:routewrite:v1:mode:' + id;
    const modeOf = id => { try { return JSON.parse(routeLearnerStorage.getItem(modeKey(id)) || 'null'); } catch { return null; } };
    const participant = () => ({ name: typeof name === 'string' ? name : '', group: typeof studentGroup === 'string' ? studentGroup : '',
        school: typeof studentSchool === 'string' ? studentSchool : '', title: (typeof publicTask !== 'undefined' && publicTask?.title) || (typeof task === 'function' ? task()?.title : '') || '' });
    function messageBox() {
        if (!current?.remote) return '';
        const st = current.state, failed = !st && (current.error || !current.inbox);
        const text = routeRemote.participantMessage({ ...(current.who || participant()), receipt: st ? st.sha.slice(0, 8) : '', link: failed ? current.text : '' });
        const where = routeRemote.label(current.ch);
        return `<div class="remote-msg"><h3>${tr('Ziņa vadītājam', 'Message to the instructor')}</h3>
            <p class="muted">${failed ? tr('Darbu neizdevās nosūtīt caur serveri. Nokopējiet šo ziņu ar darba saiti un nosūtiet to vadītājam', 'The work could not be sent through the server. Copy this message with the work link and send it to the instructor')
                : tr('Ja vadītājs to lūdzis, nosūtiet arī šo ziņu', 'If the instructor asked for it, also send this message')}${where ? ' — ' + esc(where) : ''}.</p>
            <textarea readonly rows="${failed ? 9 : 7}" aria-label="${tr('Ziņa vadītājam', 'Message to the instructor')}">${esc(text)}</textarea>
            <button type="button" class="${failed ? 'primary' : ''}" data-remote-copy>${tr('Kopēt ziņu', 'Copy message')}</button></div>`;
    }
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
    const time = at => new Date(at).toLocaleTimeString(en() ? 'en-GB' : 'lv-LV', { hour: '2-digit', minute: '2-digit' });
    function paint(box) {
        const st = current?.state;
        const head = `<h3>${current?.remote ? tr('Attālināta iesniegšana', 'Remote submission') : tr('Iesniegt attālināti', 'Submit remotely')}</h3>`;
        let body;
        if (!st && current?.remote && current.inbox && !current.error) body = `<p class="muted"><span class="sc-spin" aria-hidden="true"></span> ${tr('Darbs tiek nosūtīts vadītājam…', 'Sending the work to the instructor…')}</p>`;
        else if (!st && current?.remote && !current.inbox) body = '';
        else if (!st) body = `<p class="muted">${tr('Ja nevarat parādīt QR, nosūtiet darbu nodarbību vadītājam caur serveri. Darbs ir šifrēts; to var atvērt tikai vadītājs.', 'If you cannot show the QR, send the work to the instructor through the server. It is encrypted; only the instructor can open it.')}</p>
            <button type="button" class="primary" data-remote-send>${tr('Nosūtīt darbu attālināti', 'Send work remotely')}</button>`;
        else if (st.delivered) body = `<p class="remote-ok">✓ ${tr('Nodarbību vadītājs darbu saņēma un saglabāja.', 'The instructor received and saved your work.')}</p>
            <p class="muted">${tr('Kvīts', 'Receipt')} ${st.sha.slice(0, 8)} · ${tr('nosūtīts', 'sent')} ${time(st.at)}</p>${routePid.session(attemptNow()) && !current.late && !routePid.summary(attemptNow())?.detail ? `<button type="button" data-remote-check${current.checking ? ' disabled' : ''}>${tr('Pārbaudīt kopsavilkumu', 'Check the summary')}</button>` : ''}`;
        else body = `<p class="remote-ok">✓ ${tr('Darbs nosūtīts un saglabāts serverī', 'Work sent and stored on the server')} ${time(st.at)}.</p>
            <p class="muted">${tr('Kvīts', 'Receipt')} ${st.sha.slice(0, 8)}. ${tr('Gaida, kad nodarbību vadītājs to saņems.', 'Waiting for the instructor to receive it.')}</p>
            <button type="button" data-remote-check${current.checking ? ' disabled' : ''}>${tr('Pārbaudīt saņemšanu', 'Check receipt')}</button>`;
        box.innerHTML = head + body + (current?.error ? `<p class="remote-err" role="alert">${current.error}</p>` : '') + (st && current?.note ? `<p class="remote-note" role="status">${current.note}</p>` : '') + summaryBox() + messageBox();
    }
    // V5.11.6 (server V5): the summary the server gives right after the work is in the inbox — codes and numbers only,
    // shown with the participant's name (kept on this phone) and ID. The instructor's message stays only as a fallback.
    const attemptNow = () => (typeof completionView !== 'undefined' && completionView?.attempt) || (typeof attempt === 'string' ? attempt : '');
    const taskNow = () => (typeof completionView !== 'undefined' && completionView?.id) || (typeof publicTask !== 'undefined' && publicTask?.id) || '';
    // V5.12.0 (server V7): the work is submitted in the participant's server session; the server grades exactly this
    // submission once and returns totals at once — the detailed summary by stage when the instructor's rule allows it.
    const sessionOf = att => routePid.session(att);
    const lvName = lv => ({ AP: tr('apgūts', 'mastered'), DA: tr('daļēji apgūts', 'partly mastered'), NA: tr('neapgūts', 'not mastered') }[lv] || '');
    function summaryBox() {
        if (!current?.remote || !current.state) return '';
        const att = attemptNow(), sum = routePid.summary(att), src = routePid.source(att);
        const pidNow = sum?.pid || src?.pid || routePid.of(att, false);
        if (current.late) return `<div class="remote-summary"><h3>${tr('Kopsavilkums', 'Summary')}</h3><p class="muted">${tr('Darbs iesniegts pēc darba laika beigām: tas ir saglabāts un vadītājs to redzēs, bet automātisko kopsavilkumu serveris nesagatavo.', 'The work was submitted after the work time: it is saved and the instructor will see it, but the server gives no automatic summary.')}</p></div>`;
        // V5.13.1 the participant's wording follows the release mode of this activity (kept with the remote mode).
        const af = modeOf(taskNow())?.af || 'end';
        if (current.state.pending && !sum) return `<div class="remote-summary"><h3>${tr('Kopsavilkums', 'Summary')}</h3><p>${af === 'all' ? tr('Darbs ir saglabāts. Punkti, procenti un līmenis būs pieejami automātiski, kad visi dalībnieki iesniegs darbus, vai pēc grupas darba beigām. Lapa to pārbauda pati — nekas nav jāspiež.', 'Your work is saved. Points, percentage and level will be available automatically when all participants have submitted, or after the group ends. This page checks by itself — nothing to press.') : tr('Darbs ir saglabāts. Punkti, procenti un līmenis būs pieejami automātiski pēc grupas darba beigām.', 'Your work is saved. Points, percentage and level will be available automatically after the group ends.')}</p>${current.state.availableAt ? `<p class="remote-summary-pct"><b data-summary-countdown>${countdown()}</b></p><p class="muted small">${tr('Atvērsies pēc norādītā laika vai agrāk, ja vadītājs beigs nodarbību.', 'Available after the indicated time, or earlier if the instructor ends the group.')}</p>` : `<p class="muted">${tr('Precīzs beigu laiks nav noteikts. Gaida, kad vadītājs beigs nodarbību.', 'No exact end time is set. Waiting for the instructor to end the group.')}</p>`}</div>`;
        if (!sum) return !sessionOf(att) ? '' : `<div class="remote-summary"><h3>${tr('Kopsavilkums', 'Summary')}</h3><p class="muted"><span class="sc-spin" aria-hidden="true"></span> ${tr('Gatavo kopsavilkumu…', 'Preparing the summary…')}</p></div>`;
        const who = (current.who?.name || src?.name || '') + (pidNow ? ' · ID ' + pidNow : '');
        const lv = sum.lv ? ` <span class="lvl lvl-${esc(sum.lv)}">${esc(sum.lv)}</span><span class="lvl-sub">${esc(lvName(sum.lv))}</span>` : '', gr = sum.gr !== '' && sum.gr != null ? ` <span class="grade">${esc(sum.gr)}</span>` : '';
        const d = sum.detail;
        return `<div class="remote-summary"><h3>${tr('Kopsavilkums', 'Summary')}</h3><p><b>${esc(who)}</b></p>
            <p class="remote-summary-pct"><b>${esc(sum.pct)}%</b>${lv}${gr}</p>
            <p class="muted">${esc(sum.pt?.[0])} / ${esc(sum.pt?.[1])} ${tr('punkti', 'points')}${d ? ' · ' + esc(routeTallyText(routeTally(d), tr)) : ''}</p>
            ${d ? `<button type="button" class="primary" data-remote-summary>${tr('Skatīt kopsavilkumu pa posmiem', 'View the summary by stage')}</button>`
                : `<p class="muted small">${af === 'all' ? tr('Detalizētais kopsavilkums pa posmiem būs pieejams automātiski, kad visi dalībnieki iesniegs darbus, vai pēc saites termiņa beigām. Lapa to pārbauda pati — nekas nav jāspiež.', 'The detailed summary by stage will be available automatically when all participants have submitted, or after the link expires. This page checks by itself — nothing to press.')
                    : af === 'approve' ? tr('Detalizētais kopsavilkums pa posmiem būs pieejams pēc vadītāja atļaujas. Lapa to pārbauda pati.', 'The detailed summary by stage will be available after the instructor allows it. This page checks by itself.')
                    : tr('Detalizētais kopsavilkums pa posmiem būs pieejams automātiski pēc grupas darba beigām vai saites termiņa beigām. Lapa to pārbauda pati.', 'The detailed summary by stage will be available automatically after the group ends or the link expires. This page checks by itself.')}</p>`}
            <p class="muted small">${tr('Kopsavilkumu sagatavoja serveris tieši šim iesniegumam; pareizās atbildes tajā nav.', 'The server prepared the summary for exactly this submission; it contains no correct answers.')}</p>${routeFinalState.html(routeFinalState.remote(sum, modeOf(taskNow())))}</div>`;
    }
    function countdown() {
        const ms = Math.max(0, (current?.state?.availableAt || 0) - Date.now() - (current?.state?.serverOffset || 0));
        if (!ms) return tr('Pārbauda kopsavilkumu…', 'Checking the summary…');
        const total = Math.ceil(ms / 1000), days = Math.floor(total / 86400), h = Math.floor(total / 3600) % 24, m = Math.floor(total / 60) % 60, sec = total % 60;
        return (days ? days + ' d · ' : '') + [h, m, sec].map(x => String(x).padStart(2, '0')).join(':');
    }
    function keepResult(att, out) {
        if (current?.state && out?.pending) {
            current.state.pending = true;
            current.state.availableAt = Number(out.availableAt) || 0;
            current.state.serverOffset = Number(out.now) ? Number(out.now) - Date.now() : 0;
        }
        // V5.13.0 (audit): the summary belongs to one accepted work (receipt id). A newer accepted work — a permitted
        // correction — replaces it; a summary of an older work is never shown for the newer one.
        const rid = out?.receipt?.id || '';
        if (out?.summary) {
            if (current?.state) current.state.pending = false;
            routePid.keep(att, { ...out.summary, pid: out.pid, ...(rid ? { rid } : {}), ...(out.detail ? { detail: out.detail } : {}), ...(out.final !== undefined ? { final: out.final } : {}) });
        } else if (rid && routePid.summary(att)?.rid !== rid && routePid.summary(att)) routePid.keep(att, null);
        if (current?.state) save(current.key, current.state);
    }
    setInterval(() => {
        const node = document.querySelector('[data-summary-countdown]');
        if (node) { const txt = countdown(); if (node.textContent !== txt) node.textContent = txt; }
    }, 1000);
    async function openSummary() {
        const att = attemptNow(), sum = routePid.summary(att), src = routePid.source(att), id = taskNow();
        if (!sum?.detail || !id || typeof encodeFeedback !== 'function') return;
        // V5.13.0 (audit): only the summary of the newest accepted work, marked with this work's correction number (rev) —
        // otherwise the result view refuses it as «another version of the work» after a correction.
        if (sum.rid && current?.state?.id && sum.rid !== current.state.id) { const box = document.querySelector('#remote-send'); if (box) check(box, false); return; }
        let rev = 0; try { const rec = typeof readCompletion === 'function' ? readCompletion(id) : null; if (rec?.attempt === att) rev = +rec.returnRevision || 0; } catch { }
        const name = ((current?.who?.name || src?.name || '') + ' · ID ' + (sum.pid || src?.pid || '')).slice(0, 60);
        // The server does not know the simulated grid of the task: it was kept on this device with the mode of the task.
        const { sim } = modeOf(id) || {};
        const url = new URL(await encodeFeedback(id, att, { ...sum.detail, ...(sim ? { sim } : {}), ...(rev ? { rev } : {}), name, rm: 1, exp: Date.now() + 30 * 864e5 }), location.href);
        const query = new URLSearchParams(location.search); query.delete('c');
        history.replaceState(null, '', url.pathname + (query.size ? '?' + query : '') + url.hash);
        location.reload();
    }
    window.routeRemoteSummaryOpen = openSummary;   // test hook (the same action as «Atvērt detalizēto kopsavilkumu»)
    const sendError = error => error === 'not-found' ? tr('Šim uzdevumam attālinātā iesniegšana vairs nav pieejama.', 'Remote submission is no longer available for this task.')
        : error === 'conflict' ? tr('Ar šo darbu jau nosūtīts cits saturs.', 'Different content was already sent for this work.')
        : error === 'already-submitted' ? tr('Darbs jau ir iesniegts. Atkārtotu vai mainītu iesniegumu serveris nepieņem; labot var tikai ar vadītāja atļauju.', 'The work has already been submitted. The server does not accept another or changed submission; corrections need the instructor’s permission.')
        : error === 'busy' ? tr('Serveris aizņemts. Mēģiniet pēc minūtes.', 'Server busy. Try in a minute.')
        : tr('Neizdevās nosūtīt. Pārbaudiet interneta savienojumu — darbs paliek šajā ierīcē un tiks nosūtīts vēlreiz.', 'Could not send. Check the internet connection — the work stays on this device and will be sent again.');
    // Asking for the summary is not sending: the work is already on the server, and the text says so.
    const checkError = error => tr('Darbs ir iesniegts un saglabāts serverī.', 'The work is submitted and stored on the server.') + ' ' + (error === 'network' ? tr('Kopsavilkumu šobrīd neizdevās pārbaudīt, jo nav savienojuma ar serveri. Lapa pārbaudīs vēlreiz pati.', 'The summary could not be checked now, because the server cannot be reached. This page will check again by itself.')
        : error === 'busy' ? tr('Serveris ir aizņemts, tāpēc kopsavilkums vēl nav pārbaudīts. Lapa pārbaudīs vēlreiz pati.', 'The server is busy, so the summary is not checked yet. This page will check again by itself.')
        : tr('Kopsavilkumu serveris šai ierīcei nevar izsniegt. Jautājiet vadītājam.', 'The server cannot give the summary to this device. Ask the instructor.'));
    const checked = () => {
        const sum = routePid.summary(attemptNow()), at = tr('Pārbaudīts', 'Checked at') + ' ' + time(Date.now()) + ': ';
        if (current.late || sum?.detail) return '';
        if (!sessionOf(attemptNow())) return current.state.delivered ? '' : at + tr('vadītājs darbu vēl nav saņēmis.', 'the instructor has not received the work yet.');
        return at + (sum ? tr('detalizētais kopsavilkums vēl nav pieejams.', 'the detailed summary is not available yet.') : tr('kopsavilkums vēl nav pieejams.', 'the summary is not available yet.'));
    };
    async function send(box) {
        if (current.sending || current.state) return;
        current.sending = true;
        const mine = current;
        try { await sendWork(box); } finally { mine.sending = false; }
    }
    async function sendWork(box) {
        current.error = '';
        const att = attemptNow(), sess = sessionOf(att), src = routePid.source(att);
        try {
            let out;
            if (sess?.token && src?.a) {
                out = await routeShortcode.call({ action: 'work.submit', inbox: current.inbox, token: sess.token, id: current.key || await routeInbox.itemId(current.text), text: current.text, a: src.a });
                // The work must never be lost: a session the server does not know (revoked, expired) still delivers the work, without a summary.
                if (!out?.ok && ['bad-session', 'revoked', 'no-key', 'unknown-action'].includes(out?.error)) out = await routeInbox.put(current.inbox, current.text, { hint: 'work' });
            } else out = await routeInbox.put(current.inbox, current.text, { hint: 'work' });
            if (out?.ok) {
                const id = out.receipt?.id || out.id || current.key;
                current.state = { id, sha: out.receipt.sha || '', at: out.receipt.at, delivered: !!out.delivered }; save(current.key, current.state);
                current.late = !!out.late; keepResult(att, out);
            } else current.error = sendError(out?.error);
        } catch { current.error = sendError('network'); }
        paint(box);
    }
    async function check(box, quiet) {
        if (!current?.state) return;
        // A press while the page is checking by itself makes that check answer the participant.
        if (current.checking) { if (!quiet) { current.asked = true; current.note = tr('Pārbauda…', 'Checking…'); paint(box); } return; }
        const mine = current, att = attemptNow(), sess = sessionOf(att);
        mine.checking = true; mine.asked = !quiet;
        if (!quiet) { mine.note = tr('Pārbauda…', 'Checking…'); paint(box); }
        try {
            if (sess?.token) {
                const out = await routeShortcode.call({ action: 'work.result', token: sess.token });
                if (out?.ok) { keepResult(att, out); if (out.delivered) current.state.delivered = true; current.late = !!out.late; save(current.key, current.state); mine.error = ''; mine.note = mine.asked ? checked() : ''; }
                else if (mine.asked) mine.note = checkError(out?.error);
            } else if (!current.state.delivered) {
                const out = await routeInbox.status(current.inbox, current.state.id);
                if (out?.ok && out.delivered) { current.state.delivered = true; save(current.key, current.state); }
                if (out?.ok) { mine.error = mine.asked && !out.delivered && !out.stored ? tr('Serverī darbs vairs nav atrasts.', 'The work is no longer on the server.') : ''; mine.note = !mine.asked || mine.error ? '' : checked(); }
                else if (mine.asked) mine.note = checkError(out?.error);
            } else mine.note = '';
        } catch { if (mine.asked) mine.note = checkError('network'); }
        mine.checking = false;
        paint(box);
    }
    addEventListener('DOMContentLoaded', () => {
        const attach = async () => {
            // The draft keeps only known task fields: remember the inbox id per task as soon as it is seen.
            const task = typeof publicTask !== 'undefined' ? publicTask : null;
            if (task?.id && /^[a-f0-9]{20}$/.test(task.ib || '')) { try { routeLearnerStorage.setItem('routemaster:routewrite:v1:inbox:' + task.id, task.ib); } catch { } }
            // Name, group, school and title are kept with the mode (only on this phone): after submitting RouteCheck clears them.
            if (task?.id && task.rm === 1 && (typeof subview === 'undefined' || subview !== 'sent')) {
                const who = participant(), old = modeOf(task.id);
                const value = JSON.stringify({ rm: 1, ...(routeSimulation(task.sim) ? { sim: { scale: task.sim.scale, realScale: task.sim.realScale } } : {}), ...(routeRemote.fromTask(task.ch) ? { ch: routeRemote.fromTask(task.ch) } : {}), ...(task.nr === 1 ? { nr: 1 } : {}), ...(['now', 'approve', 'all'].includes(task.af) ? { af: task.af } : {}), ...(task.am === 'codes' ? { am: 'codes' } : {}), ...([0, 1].includes(task.fa) ? { fa: task.fa } : {}), who: who.name ? who : old?.who || who });
                if (routeLearnerStorage.getItem(modeKey(task.id)) !== value) { try { routeLearnerStorage.setItem(modeKey(task.id), value); } catch { } }
            }
            const modeId = task?.id || (typeof completionView !== 'undefined' ? completionView?.id : '') || '';
            document.body.classList.toggle('route-remote', !!modeOf(modeId)?.rm);
            // V5.11.7: the instructor switched off correction requests for this remote activity.
            document.body.classList.toggle('route-noreturn', !!modeOf(modeId)?.rm && (modeOf(modeId)?.nr === 1 || task?.nr === 1));
            if (typeof subview === 'undefined' || subview !== 'sent' || typeof packetLink !== 'string' || !packetLink) return;
            let inbox = task?.ib || '';
            const taskId = task?.id || (typeof completionView !== 'undefined' ? completionView?.id : '') || '';
            if (!inbox && taskId) { try { inbox = routeLearnerStorage.getItem('routemaster:routewrite:v1:inbox:' + taskId) || ''; } catch { } }
            const mode = modeOf(taskId), remote = !!mode?.rm;
            if (!/^[a-f0-9]{20}$/.test(inbox)) inbox = '';
            const serverOk = typeof routeInbox !== 'undefined' && routeInbox.ready();
            if (!remote && (!inbox || !serverOk)) return;
            if (remote && !serverOk) inbox = '';
            const card = document.querySelector('#main .student section.card'); if (!card) return;
            // The page may change while the id is computed, and this runs once per change: only what is true afterwards counts,
            // otherwise two passes each add the block (and send the work) — always in Firefox and WebKit.
            const text = packetLink, key = current?.text === text ? current.key : typeof routeInbox !== 'undefined' ? await routeInbox.itemId(text) : '';
            if (packetLink !== text || !card.isConnected) return attach();
            let box = card.querySelector('#remote-send');
            if (current?.text !== text) current = { text, inbox, key, state: null, error: '', remote, ch: mode?.ch || null, who: mode?.who || null, auto: false };
            if (!current.state) current.state = load(current.key);
            if (!box) {
                box = document.createElement('div'); box.id = 'remote-send'; box.className = 'remote-send no-print';
                const anchor = card.querySelector('.short-code, .short-give') || card.querySelector('.qr');
                if (remote) (card.querySelector('.done-mark') || card.firstElementChild).after(box);
                else (anchor || card.lastElementChild).after(box);
                box.addEventListener('click', e => {
                    if (e.target.closest('[data-remote-copy]')) routeRemote.copy(box.querySelector('.remote-msg textarea').value, e.target.closest('button'));
                    if (e.target.closest('[data-remote-send]')) { e.target.disabled = true; send(box); }
                    if (e.target.closest('[data-remote-check]')) check(box, false);
                    if (e.target.closest('[data-remote-summary]')) openSummary();
                });
                paint(box);
                // Remote mode: the work is sent by itself right after submitting (no button, no QR).
                if (current.remote && current.inbox && !current.state && !current.auto) { current.auto = true; send(box); }
                else if (current.remote && current.state) check(box, true);
                clearInterval(timer);
                // V5.13.1 the summary and its detail appear by themselves: checked every 15 s while awaited, and on return to the page.
                const waiting = () => { const sum = routePid.summary(attemptNow()); return !sum || !sum.detail; };
                let last = 0;
                const tick = force => { const b = document.querySelector('#remote-send'); if (!b || document.hidden) return; if (current?.remote && current.inbox && !current.state) { send(b); return; }
                    if (current?.late || (!force && !waiting() && Date.now() - last < 30000)) return; last = Date.now(); check(b, true); };
                timer = setInterval(() => tick(false), 15000);
                if (!window.routeRemoteVisible) { window.routeRemoteVisible = true; document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(true); }); }
            }
        };
        new MutationObserver(() => requestAnimationFrame(attach)).observe(document.body, { childList: true, subtree: true });
    });
})();

// V5.9.5 global search for instructors (Master, RouteCards, RouteCheck — never in RouteWrite): participants and
// their works, cards and their settings, activities, groups, assignments and pages, each leading to its place.
const routeFind = (() => {
    if (/\/(routewrite|dev)\//.test(location.pathname) || document.documentElement.dataset.familyRoot === undefined) return null;
    const root = document.documentElement.dataset.familyRoot || './';
    const en = () => document.documentElement.lang === 'en';
    const tr = (lv, english) => en() ? english : lv;
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
    const json = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
    const q = o => new URLSearchParams(o).toString();
    function collect() {
        const items = [];
        const master = routeData.master(), groupName = routeData.groupName, activityName = routeData.activityName;
        for (const d of routeData.deliveries()) {
            const {activity, group, task, assignment} = d;
            for (const work of d.results) {
                const pct = Number.isFinite(+work.percent) ? Math.round(+work.percent) + '%' : '';
                items.push({type: tr('Darbs', 'Work'), title: work.name || tr('Bez vārda', 'No name'),
                    sub: [assignment?.title, groupName(group), activityName(activity), pct].filter(Boolean).join(' · '),
                    search: [work.name, work.group, work.school, assignment?.title, groupName(group), activityName(activity), work.detail?.receipt ? 'kvīts receipt ' + work.detail.receipt : '', work.detail?.pid ? 'ID ' + work.detail.pid : '', work.id ? 'darbs kods work code ' + String(work.id) + ' ' + String(work.id).slice(0, 6) : ''].join(' '),
                    href: root + 'routecheck/?' + q({activity, group, task, return: 'results', view: 'review', work: work.id})});
            }
        }
        for (const k of Object.keys(localStorage)) {
            if (!k.startsWith('route-suite:v1:assignment:')) continue;
            const [activity, group, task] = k.slice('route-suite:v1:assignment:'.length).split(':'), assignment = json(k);
            if (assignment?.title) items.push({type: tr('Uzdevums', 'Assignment'), title: assignment.title, sub: [groupName(group), activityName(activity)].filter(Boolean).join(' · '),
                search: [assignment.title, groupName(group), activityName(activity)].join(' '), href: root + '#activities/' + activity + '/' + group});
        }
        for (const r of routeData.cards()) {
            if (r.retake) continue;
            const kind = r.cardId ? tr('Grupas nodarbība', 'Group session') : tr('Kartīte', 'Card');
            items.push({type: kind, title: r.title || tr('Bez nosaukuma', 'Untitled'), sub: [r.group, r.school, (r.refs || []).length + ' ' + tr('posmi', 'stages')].filter(Boolean).join(' · '),
                search: [r.title, r.group, r.school].join(' '), href: root + 'routecards/?' + q({task: r.id, view: 'editor'})});
            if (!r.cardId) items.push({type: tr('Iestatījumi', 'Settings'), title: (r.title || '') + ' — ' + tr('vērtēšana un laiks', 'grading and time'),
                sub: tr('pielaides, AP/DA/NA līmeņi, darba laiks', 'tolerances, AP/DA/NA levels, time'),
                search: [r.title, 'vērtēšana laiks pielaides līmeņi iestatījumi grading settings'].join(' '), href: root + 'routecards/?' + q({task: r.id, view: 'settings'})});
        }
        for (const a of master.activities || []) items.push({type: tr('Aktivitāte', 'Activity'), title: a.name, sub: (a.groups || []).map(groupName).join(', ') + (a.archived ? ' · ' + tr('arhivēta', 'archived') : ''),
            search: [a.name, ...(a.groups || []).map(groupName)].join(' '), href: root + '#activities/' + a.id});
        for (const g of master.groups || []) items.push({type: tr('Grupa', 'Group'), title: g.name, sub: master.activities.filter(a => a.groups.includes(g.id)).map(a => a.name).join(', '),
            search: g.name, href: root + '#groups'});
        const pages = [
            ['#overview', 'Pārskats', 'Overview', 'sākums darba pārskats'], ['#activities', 'Aktivitātes', 'Activities', 'jauna aktivitāte arhīvs'],
            ['#assignments', 'Uzdevumi', 'Assignments', 'publicētie saites'], ['#inbox', 'Iesniegumi', 'Submissions', 'saņemt skenēt īsais kods attālināti'],
            ['#results', 'Rezultāti', 'Results', 'apstiprināt csv tabula posmi'], ['#incidents', 'Incidenti', 'Incidents', 'pārkāpumi atļaujas'],
            ['#people', 'Dalībnieki', 'Participants', 'personas vārdi'], ['#groups', 'Grupas', 'Groups', 'klases'],
            ['#data', 'Dati un kopija', 'Data and backup', 'rezerves kopija atjaunot notīrīt dzēst'], ['#settings', 'Iestatījumi', 'Settings', 'google drive sinhronizācija profils skaņa stils'],
            ['routecards/?view=tasks', 'RouteCards · Visi uzdevumi', 'RouteCards · All tasks', 'kartītes bibliotēka'],
            ['routecards/?view=editor', 'RouteCards · Maršruta kartīte', 'RouteCards · Route card', 'posmi atbildes redaktors'],
            ['routecards/?view=settings', 'RouteCards · Vērtēšana un laiks', 'RouteCards · Grading and time', 'pielaides līmeņi laiks'],
            ['routecards/?view=qr', 'RouteCards · Uzdevuma QR', 'RouteCards · Task QR', 'īsais kods prezentācija sākt'],
            ['routecheck/?view=review', 'RouteCheck · Rezultātu pārskats', 'RouteCheck · Results review', 'pārbaude darbi'],
            ['routecards/?view=incidents', 'RouteCards · Pārkāpumi', 'RouteCards · Incidents', 'incidenti atbloķēt atļaut turpināt'],
            ['routecards/?view=permissions', 'RouteCards · Atļaujas', 'RouteCards · Permissions', 'labošanas pieprasījums lauka atļauja'],
            ['routecards/?view=data', 'RouteCards · Dati', 'RouteCards · Data', 'pārcelt routecheck kopija imports google drive'],
            ['routecheck/?view=transfer', 'RouteCheck · Saņemt darbus', 'RouteCheck · Receive work', 'skenēt iesniegumi kamera'],
            ['#guide', 'Ceļvedis', 'Guide', 'palīdzība instrukcija pamācība help instructions kā'], ['#about', 'Par rīku', 'About', 'versija izstrādātājs'], ['#privacy', 'Privātuma politika', 'Privacy policy', 'dati privātums']];
        // Where there are accounts, Google Drive is on «Mans konts», not in the settings.
        const accounts = window.routeLicence && !window.ROUTE_DEMO; if (accounts) { pages.find(x => x[0] === '#settings')[3] = 'profils skaņa stils'; pages.push(['#account', 'Mans konts un licence', 'My account and licence', 'google drive sinhronizācija aktivizācijas kods izmēģinājums beta izrakstīties']); }
        for (const [href, lv, english, words] of pages) items.push({type: tr('Lapa', 'Page'), title: tr(lv, english), sub: '', search: [lv, english, words].join(' '), href: root + href});
        // Sections inside pages (settings, data and backup) — the instructor looks for them by their own names.
        const sections = [
            ['#settings', 'Iestatījumi', 'Google Drive sinhronizācija', 'Google Drive sync', 'parole atcerēties ierīce mākonis savienot atvienot'],
            ['#settings', 'Iestatījumi', 'Vadītāja profils', 'Instructor profile', 'vārds uzvārds'],
            ['#settings', 'Iestatījumi', 'Paziņojumi datorā', 'Notifications on this computer', 'windows chrome sistēmas paziņojumi zvaniņš'],
            ['#settings', 'Iestatījumi', 'Izskats un valoda', 'Appearance and language', 'tēma tumšā gaišā stils krāsa latviešu english'],
            ['#settings', 'Iestatījumi', 'RouteCards un RouteCheck', 'RouteCards and RouteCheck', 'skaņa vadītāja pārbaude'],
            ['#data', 'Dati un kopija', 'Pilnā šifrētā kopija', 'Full encrypted backup', 'rezerves kopija lejupielādēt atjaunot parole'],
            ['#data', 'Dati un kopija', 'Pārcelšana no RouteCheck', 'Move from RouteCheck', 'imports vecā kopija'],
            ['#data', 'Dati un kopija', 'RouteMaster kopsavilkums (JSON)', 'RouteMaster summary (JSON)', 'apvienot kopija lejupielādēt'],
            ['#data', 'Dati un kopija', 'Notīrīt visus datus', 'Clear all data', 'dzēst izdzēst viss'],
            ['#activities', 'Aktivitātes', 'Izpildes veids: klātienē / attālināti', 'Mode: in person / remote', 'attālināta izpilde kanāls e-klase mykoob e-pasts tālrunis nosacījumi']];
        if (accounts) sections[0].splice(0, 2, '#account', 'Mans konts');
        for (const [href, page, lv, english, words] of sections) items.push({type: tr('Sadaļa', 'Section'), title: tr(lv, english), sub: page,
            search: [lv, english, page, words].join(' '), href: root + href});
        return items;
    }
    let dialog;
    function open() {
        if (!dialog) {
            dialog = document.createElement('dialog');
            dialog.className = 'route-find';
            dialog.innerHTML = `<form method="dialog" class="route-find-box"><div class="route-find-row"><input type="search" id="route-find-q" autocomplete="off" spellcheck="false"><button type="submit" class="ghost" value="close"></button></div><div id="route-find-list" role="listbox"></div><p class="route-find-hint"></p></form>`;
            document.body.append(dialog);
            const input = dialog.querySelector('#route-find-q');
            input.addEventListener('input', () => paint(input.value));
            input.addEventListener('keydown', e => {
                const links = [...dialog.querySelectorAll('#route-find-list a')];
                const i = links.indexOf(document.activeElement);
                if (e.key === 'ArrowDown' && links.length) { e.preventDefault(); links[0].focus(); }
                if (e.key === 'Enter' && links.length) { e.preventDefault(); location.href = links[0].href; }
                if (i >= 0) e.stopPropagation();
            });
            dialog.addEventListener('keydown', e => {
                const links = [...dialog.querySelectorAll('#route-find-list a')], i = links.indexOf(document.activeElement);
                if (i < 0) return;
                if (e.key === 'ArrowDown') { e.preventDefault(); (links[i + 1] || links[i]).focus(); }
                if (e.key === 'ArrowUp') { e.preventDefault(); (links[i - 1] || input).focus(); }
            });
            dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); if (e.target.closest('#route-find-list a')) dialog.close(); });
        }
        const input = dialog.querySelector('#route-find-q');
        input.placeholder = tr('Meklē personu, darbu, kartīti, iestatījumu…', 'Search a person, work, card, setting…');
        input.setAttribute('aria-label', tr('Meklēt visā RouteMaster', 'Search all of RouteMaster'));
        dialog.querySelector('button[value=close]').textContent = tr('Aizvērt', 'Close');
        dialog.querySelector('.route-find-hint').textContent = tr('Var rakstīt vārda daļu, bez garumzīmēm. ↑↓ un Enter — atvērt.', 'Part of a word works, accents optional. ↑↓ and Enter to open.');
        dialog.showModal();
        input.value = '';
        paint('');
        input.focus();
    }
    function paint(query) {
        const list = dialog.querySelector('#route-find-list');
        if (!query.trim()) { list.innerHTML = `<p class="muted">${tr('Sāc rakstīt, piem., vārdu, kartītes nosaukumu vai «pielaides».', 'Start typing, e.g. a name, card title or “tolerances”.')}</p>`; return; }
        const order = [tr('Lapa', 'Page'), tr('Sadaļa', 'Section')];
        const found = collect().filter(item => routeSearch.match(item.search + ' ' + item.title, query))
            .sort((a, b) => (order.includes(b.type) - order.includes(a.type)));
        const groups = new Map();
        for (const item of found) { if (!groups.has(item.type)) groups.set(item.type, []); groups.get(item.type).push(item); }
        list.innerHTML = found.length ? [...groups].map(([type, rows]) => `<section><h3>${esc(type)} · ${rows.length}</h3>${rows.slice(0, 8).map(item =>
            `<a href="${esc(item.href)}" role="option"><b>${esc(item.title)}</b>${item.sub ? `<small>${esc(item.sub)}</small>` : ''}</a>`).join('')}</section>`).join('')
            : `<p class="muted">${tr('Nekas nav atrasts.', 'Nothing found.')}</p>`;
    }
    function button() {
        const before = document.querySelector('#language, header [data-a="languageDialog"]');
        if (!before || document.querySelector('.route-find-btn')) return;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'iconbtn ghost route-find-btn';
        b.setAttribute('aria-label', tr('Meklēt (Ctrl+K)', 'Search (Ctrl+K)')); b.title = b.getAttribute('aria-label');
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>';
        b.addEventListener('click', open);
        before.before(b);
    }
    addEventListener('DOMContentLoaded', () => {
        button();
        new MutationObserver(button).observe(document.body, {childList: true, subtree: true});
    });
    addEventListener('keydown', e => {
        const typing = e.target.closest?.('input, textarea, select, [contenteditable]');
        if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); open(); }
    });
    return {open, collect};
})();

// V5.9.6 notifications for instructors (bell in the header of RouteMaster, RouteCards and RouteCheck — never RouteWrite):
// work received remotely, remote work waiting on the server, new incidents and work that arrived from another device.
// Kept only on this device (`route-suite:v1:notices`, not in backups or Drive); max 200 entries.
const routeNotices = (() => {
    if (/\/(routewrite|dev)\//.test(location.pathname) || document.documentElement.dataset.familyRoot === undefined) return null;
    const key = 'route-suite:v1:notices', root = document.documentElement.dataset.familyRoot || './';
    const en = () => document.documentElement.lang === 'en';
    const tr = (lv, english) => en() ? english : lv;
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
    const isMaster = () => typeof masterIntake !== 'undefined';
    // V5.12.7: a review record (case) belongs to one remote item («box:id» = ref). Related events of that item
    // (reception error, quarantine, decision, server suspicion) are one case with a history, never separate cards.
    const refOf = id => (String(id || '').match(/^(?:failed|quarantine|held):(.+)$/) || [])[1] || '';
    const caseFor = (cases, id) => cases[id] || Object.values(cases).find(c => c.ref && (c.ref === refOf(id) || (/^suspicious:/.test(id) && c.ref.endsWith(':' + id.slice(11)))));
    const read = () => {
        try { const v = JSON.parse(localStorage.getItem(key) || 'null'); if (v && Array.isArray(v.items)) {
            const cases = {};
            for (const [id, c] of Object.entries(v.cases || {})) if (c && typeof c === 'object') cases[id] = {...c, ref:c.ref || refOf(id), history:Array.isArray(c.history) ? c.history : [{at:c.at, type:c.type, title:c.title, detail:c.detail}]};
            const items = v.items.map(x => {
                if (!/^(srv:|quarantine:|held:|failed:|suspicious:)/.test(x.id || '')) return x;
                let c = caseFor(cases, x.id);
                if (!c && /^suspicious:/.test(x.id)) return x;
                if (!c) c = cases[x.id] = {id:x.id,ref:refOf(x.id),title:x.title,detail:x.detail,group:x.group,type:x.id.startsWith('held:') ? 'held' : x.id.startsWith('quarantine:') ? 'quarantine' : x.id.startsWith('failed:') ? 'failed' : 'security',at:x.at,archived:false,history:[{at:x.at,type:'event',title:x.title,detail:x.detail}]};
                else if (c.id !== x.id && !c.history.some(h => h.at === x.at && h.title === x.title)) c.history = [...c.history, {at:x.at, type:'event', title:x.title, detail:x.detail}].sort((a, b) => a.at - b.at).slice(-40);
                return {...x, ref:x.ref || c.ref, href:'#inbox/' + encodeURIComponent(c.id), target:'case:' + c.id};
            });
            // One notice per item and kind of trouble: the newest stays (older duplicates are history in the case).
            const kept = new Set(), unique = items.slice().sort((a, b) => b.at - a.at).filter(x => {
                if (!x.ref || !/^(security|error|review)$/.test(category(x))) return true;
                const k = x.ref + '|' + category(x); if (kept.has(k)) return false; kept.add(k); return true;
            });
            return {seen: {}, ...v, items:unique, cases};
        } } catch { }
        return {items: [], seen: {}};
    };
    const write = v => { try { localStorage.setItem(key, JSON.stringify({...v, items: v.items.slice().sort((a,b) => b.at - a.at).slice(0, 200)})); } catch { return false; } paint(); return true; };
    const types = {
        security: ['Drošības brīdinājumi','Security warnings'], incident: ['Izpildes incidenti','Fair-play incidents'],
        review: ['Pieprasījumi un lēmumi','Requests and decisions'], submission: ['Iesniegtie darbi','Submitted work'],
        start: ['Darba sākšana','Work starts'], error: ['Kļūdas','Errors'], sync: ['Sinhronizācija','Sync'], other: ['Citi','Other']
    };
    function category(x) {
        if (Object.hasOwn(types, x.category || '')) return x.category;
        const title = String(x.title || '');
        if (/^(srv:|mismatch:|unverified:|quarantine:|suspicious:)/.test(x.id || '') || /aizdomīg|suspicious|atkārtots darba sākums|repeated start/i.test(title)) return 'security';
        if (/labošanas pieprasījums|correction request|gaida tavu lēmumu|waits for your decision/i.test(title)) return 'review';
        if (/sāka darbu|^started:/i.test(title)) return 'start';
        if (x.kind === 'error') return 'error';
        if (x.kind === 'incident') return 'incident';
        if (x.kind === 'work' || x.kind === 'sync') return 'sync';
        if (x.kind === 'remote') return 'submission';
        return 'other';
    }
    const signature = x => JSON.stringify([category(x), x.group || '', x.title, x.detail, x.href]);
    // Dismissed stable notices are hidden until their content changes (e.g. a new incident count).
    function dismiss(predicate) {
        const v = read(), dismissed = {...v.dismissed};
        for (const x of v.items.filter(predicate)) dismissed[x.id] = signature(x);
        v.dismissed = Object.fromEntries(Object.entries(dismissed).slice(-400));
        v.items = v.items.filter(x => !predicate(x));
        write(v);
    }
    // Review records are separate from deletable notifications, but remain device-local.
    const severity = {security:4, quarantine:3, failed:2, held:1};
    // Returns the id of the case that holds the event (an existing case of the same item, or a new one), or false.
    function recordCase({id, title, detail = '', group = '', type = 'security', at = Date.now(), ref = '', meta = null}) {
        const v = read(), cases = {...v.cases};
        ref = ref || refOf(id);
        const old = cases[id] || (ref ? Object.values(cases).find(c => c.ref === ref) : null);
        const caseId = old?.id || id;
        const merged = {...(old?.meta || {}), ...Object.fromEntries(Object.entries(meta || {}).filter(([, x]) => x !== '' && x !== undefined && x !== null))};
        const changed = !old || old.detail !== detail || old.title !== title || old.type !== type || JSON.stringify(merged) !== JSON.stringify(old.meta || {});
        if (!changed) return caseId;
        const history = [...(old?.history || []), {at, type:'event', title, detail}].slice(-40);
        // A more serious event decides the type; a reception error never turns a quarantine back into a plain error.
        const kind = old && (severity[old.type] || 0) > (severity[type] || 0) ? old.type : type;
        cases[caseId] = {...(old || {}), id:caseId, ref, title, detail, group:group || old?.group || '', type:kind, at, archived:false, meta:merged, history};
        return write({...v, cases}) ? caseId : false;
    }
    // The outcome of «Pārbaudīt vēlreiz»: kept with the case (last check + history); received work closes the case.
    function checkCase(id, {status, text, ok = false, at = Date.now()}) {
        const v = read(), c = v.cases?.[id];
        if (!c) return false;
        const history = [...(c.history || []), {at, type:'check', title:text, detail:status}].slice(-40);
        return write({...v, cases:{...v.cases, [id]:{...c, lastCheck:{at, status, text}, history, ...(ok ? {archived:true, closed:status} : {})}}});
    }
    const cases = () => Object.values(read().cases || {}).sort((a,b) => b.at - a.at);
    function archiveCase(id, archived = true) {
        const v = read();
        if (!Object.hasOwn(v.cases || {}, id)) return false;
        return write({...v, cases:{...v.cases, [id]:{...v.cases[id], archived}}});
    }
    function add({kind = 'info', id = '', title, detail = '', href = '', category: eventType = '', group = '', at = Date.now(), target = '', ref = '', quiet = false}) {
        const v = read();
        const item = {id: id || kind + ':' + at + ':' + Math.random().toString(36).slice(2, 7), kind, category:eventType, group:String(group || ''), title, detail, href, at, read: false,
            ...(target ? {target:String(target)} : {}), ...(ref ? {ref:String(ref)} : {})};
        if (id && (v.dismissed?.[id] === signature(item) || v.items.some(x => x.id === id && signature(x) === signature(item)))) return item;
        // V5.12.7: one notice per remote item and kind of trouble (the case keeps the full history).
        const same = x => item.ref && x.ref === item.ref && /^(security|error|review)$/.test(category(x)) && category(x) === category(item);
        v.items = [item, ...v.items.filter(x => (!id || x.id !== id) && !same(x))];
        if (!write(v)) return null;
        if (!quiet) { toast(item); desktop(item); }
        return item;
    }
    // V5.10.0: optional system notifications (Windows / macOS / Chrome) while a RouteMaster tab or installed app is open.
    // Only the title and the short detail line — never participants' answers. The choice is per device (not in backups).
    const desktopKey = 'route-suite:v1:desktop-notices';
    const desktopState = () => !('Notification' in window) ? 'unsupported' : Notification.permission === 'denied' ? 'denied'
        : Notification.permission === 'granted' && localStorage.getItem(desktopKey) === '1' ? 'on' : 'off';
    function desktop(item) {
        if (desktopState() !== 'on' || item.kind === 'error') return;
        try {
            const n = new Notification(item.title, {body: item.detail || '', tag: item.id, icon: root + 'assets/icon-192.png?v=' + ROUTE_FAMILY_VERSION, lang: document.documentElement.lang});
            n.onclick = () => { try { window.focus(); go(item); } catch { } n.close(); };
        } catch { }
    }
    async function desktopSet(on) {
        if (!on) { localStorage.removeItem(desktopKey); return desktopState(); }
        if (!('Notification' in window)) return 'unsupported';
        const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
        if (permission === 'granted') localStorage.setItem(desktopKey, '1');
        return desktopState();
    }
    const remove = id => { const v = read(); const n = v.items.filter(x => x.id !== id); if (n.length !== v.items.length) { v.items = n; write(v); } };
    // V5.12.8: change an existing notice in place (e.g. the count of waiting entries) without making it new again.
    const update = (id, fields) => { const v = read(), i = v.items.findIndex(x => x.id === id); if (i < 0) return false;
        const next = {...v.items[i], ...fields}; if (JSON.stringify(next) === JSON.stringify(v.items[i])) return true; v.items[i] = next; return write(v); };
    const unread = () => read().items.filter(x => !x.read).length;
    const resolve = href => !href ? '' : /^#/.test(href) ? root + href : href;
    const when = at => { const d = new Date(at), today = new Date().toDateString() === d.toDateString();
        return (today ? '' : d.toLocaleDateString(en() ? 'en-GB' : 'lv-LV') + ' ') + d.toLocaleTimeString(en() ? 'en-GB' : 'lv-LV', {hour: '2-digit', minute: '2-digit'}); };
    const BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>';
    function paint() {
        const n = unread();
        for (const b of document.querySelectorAll('.route-bell-btn')) {
            const label = tr('Paziņojumi', 'Notifications') + (n ? ' · ' + n + ' ' + tr('jauni', 'new') : '');
            b.setAttribute('aria-label', label); b.title = label;
            let badge = b.querySelector('.route-bell-n');
            if (n && !badge) { badge = document.createElement('span'); badge.className = 'route-bell-n'; b.append(badge); }
            if (badge) { if (n) badge.textContent = n > 9 ? '9+' : n; else badge.remove(); }
        }
        if (dialog?.open) list();
    }
    let dialog, filterType = '', filterGroup = '';
    function list() {
        const items = read().items, box = dialog.querySelector('.route-bell-list');
        const groups = [...new Set(items.map(x => x.group).filter(Boolean))].sort((a,b) => a.localeCompare(b));
        if (filterGroup && !groups.includes(filterGroup)) filterGroup = '';
        const selects = dialog.querySelectorAll('select');
        selects[0].innerHTML = '<option value="">' + tr('Visi notikumu veidi','All event types') + '</option>' +
            Object.entries(types).map(([k, v]) => `<option value="${k}">${tr(...v)} (${items.filter(x => category(x) === k).length})</option>`).join('');
        selects[0].value = filterType;
        selects[1].innerHTML = '<option value="">' + tr('Visas grupas','All groups') + '</option>' +
            groups.map(g => `<option value="${esc(g)}">${esc(g)}</option>`).join('');
        selects[1].value = filterGroup;
        const visible = items.filter(x => (!filterType || category(x) === filterType) && (!filterGroup || x.group === filterGroup)).sort((a,b) => b.at - a.at);
        box.innerHTML = visible.length ? (filterType ? `<div class="route-bell-section-head"><b>${tr(...types[filterType])} · ${visible.length}</b><button type="button" class="ghost sm" data-bell-group="${filterType}">${tr('Dzēst sadaļu','Clear section')}</button></div>` : '') +
            visible.map(x => `<div class="route-bell-row"><a class="route-bell-item ${x.read ? '' : 'new'} k-${esc(x.kind)}" href="${esc(resolve(x.href) || '#')}" data-id="${esc(x.id)}"><small>${tr(...types[category(x)])}</small><b>${esc(x.title)}</b>${x.detail ? `<small>${esc(x.detail)}</small>` : ''}<time>${esc(when(x.at))}</time></a><button type="button" class="ghost sm route-bell-delete" data-bell-delete="${esc(x.id)}" aria-label="${tr('Dzēst paziņojumu','Delete notification')}" title="${tr('Dzēst paziņojumu','Delete notification')}">×</button></div>`).join('')
            : `<p class="muted">${tr('Šajā skatā paziņojumu nav.','No notifications in this view.')}</p>`;
    }
    function open() {
        if (!dialog) {
            dialog = document.createElement('dialog');
            dialog.className = 'route-bell';
            dialog.innerHTML = `<div class="route-bell-box"><div class="route-bell-head"><h2></h2><button type="button" class="ghost sm" data-bell="clear"></button><button type="button" class="ghost sm" data-bell="close"></button></div><div class="route-bell-filters"><select aria-label="${tr('Notikumu veids','Event type')}"></select><select aria-label="${tr('Grupa','Group')}"></select></div><small class="muted">${tr('Dzēš tikai paziņojumus šajā ierīcē, nevis darbus vai servera ierakstus.','Clears notices on this device only, not work or server records.')}</small><div class="route-bell-list"></div></div>`;
            document.body.append(dialog);
            dialog.addEventListener('change', e => {
                const [type, group] = dialog.querySelectorAll('select');
                filterType = type.value; filterGroup = group.value; list();
            });
            dialog.addEventListener('click', e => {
                if (e.target === dialog || e.target.closest('[data-bell=close]')) return dialog.close();
                if (e.target.closest('[data-bell=clear]')) return dismiss(() => true);
                const del = e.target.closest('[data-bell-delete]');
                if (del) return dismiss(x => x.id === del.dataset.bellDelete);
                const section = e.target.closest('[data-bell-group]');
                if (section) return dismiss(x => category(x) === section.dataset.bellGroup && (!filterGroup || x.group === filterGroup));
                const a = e.target.closest('.route-bell-item');
                if (!a) return;
                e.preventDefault();
                const item = read().items.find(x => x.id === a.dataset.id);
                dialog.close();
                if (item) go(item);
            });
        }
        dialog.querySelector('h2').textContent = tr('Paziņojumi', 'Notifications');
        dialog.querySelector('[data-bell=clear]').textContent = tr('Dzēst visus', 'Clear all');
        dialog.querySelector('[data-bell=close]').textContent = tr('Aizvērt', 'Close');
        filterType = ''; filterGroup = '';
        list();
        dialog.showModal();
        // Never write a stale snapshot later: it can restore notices the user has just deleted.
        const v = read();
        if (v.items.some(x => !x.read)) { v.items = v.items.map(x => ({...x, read: true})); write(v); }
    }
    let toastTimer = 0;
    function toast(item) {
        if (document.hidden) return;
        let el = document.querySelector('.route-bell-toast');
        if (!el) { el = document.createElement('a'); el.className = 'route-bell-toast'; el.setAttribute('role', 'status'); document.body.append(el);
            el.addEventListener('click', e => { const x = read().items.find(n => n.id === el.dataset.id); e.preventDefault(); el.classList.remove('on'); if (x) go(x); }); }
        el.href = resolve(item.href) || '#';
        el.dataset.id = item.id;
        el.innerHTML = BELL + `<span><b>${esc(item.title)}</b>${item.detail ? `<small>${esc(item.detail)}</small>` : ''}</span>`;
        el.classList.add('on');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('on'), 6000);
    }
    function button() {
        const search = document.querySelector('.route-find-btn');
        if (!search || document.querySelector('.route-bell-btn')) return;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'iconbtn ghost route-bell-btn';
        b.innerHTML = BELL;
        b.addEventListener('click', open);
        search.after(b);
        paint();
    }
    // New incidents and work that arrived from another device (Drive sync) — compared with what this device saw.
    function scan({announce = true} = {}) {
        if (typeof routeData === 'undefined' || !routeData.master()) return;
        const v = read(), seen = v.seen || {}, fresh = [];
        let changed = false;
        for (const d of routeData.deliveries()) {
            const suffix = [d.activity, d.group, d.task].join(':');
            const inc = (typeof routeSuite !== 'undefined' && routeSuite.read('incidents:' + suffix)?.count) || 0;
            const res = d.results.length;
            const old = seen[suffix];
            // The device that received a work has written its notice, which arrives together with the work.
            const more = old ? d.results.slice(old.r).filter(x => !v.items.some(n => n.target === 'work:' + x.id)).length : 0;
            if (old && announce) {
                if (inc > old.i) fresh.push({kind: 'incident', category:'incident', group:routeData.groupName(d.group), id: 'incident:' + suffix + ':' + inc, title: tr('Jauns incidents', 'New incident') + (inc - old.i > 1 ? ' · ' + (inc - old.i) : ''),
                    detail: [d.assignment?.title, routeData.groupName(d.group), routeData.activityName(d.activity)].filter(Boolean).join(' · '),
                    href: routeFamily.url('RouteCards', {activity: d.activity, group: d.group}, d.task) + '&view=incidents'});
                if (more && drivePulled) fresh.push({kind: 'work', category:'sync', group:routeData.groupName(d.group), id: 'work:' + suffix + ':' + res, title: tr('Jauni darbi no citas ierīces', 'New work from another device') + ': ' + more,
                    detail: [d.assignment?.title, routeData.groupName(d.group)].filter(Boolean).join(' · '), href: '#results'});
            }
            if (!old || old.i !== inc || old.r !== res) { seen[suffix] = {i: inc, r: res}; changed = true; }
        }
        if (changed) { v.seen = seen; try { localStorage.setItem(key, JSON.stringify(v)); } catch { } }
        drivePulled = false;
        for (const item of fresh) add(item);
    }
    let drivePulled = false;
    addEventListener('route-drive-change', () => { drivePulled = true; setTimeout(scan, 300); });
    // Tools without the Master receiver: tell the instructor that remote work is waiting (Master saves it).
    // V5.12.7: items that already have a review record are not counted again; the notice says what is waiting
    // (work, start, incident, request) and opens the «waiting on the server» list in Master «Iesniegumi».
    async function pending() {
        if (isMaster() || document.hidden || typeof routeInbox === 'undefined' || !routeInbox.live().length || navigator.onLine === false || !routeInbox.ready()) return;
        try {
            const known = new Set(Object.values(read().cases || {}).filter(c => c.ref && !c.archived).map(c => c.ref));
            const waiting = (await routeInbox.take()).filter(item => !known.has(item.box.id + ':' + item.id));
            if (!waiting.length) return remove('remote-pending');
            const kinds = {work:['darbi','work'], start:['sākumi','starts'], incident:['incidenti','incidents'], request:['pieprasījumi','requests']};
            const counts = {};
            for (const item of waiting) { const k = kinds[item.hint] ? item.hint : 'work'; counts[k] = (counts[k] || 0) + 1; }
            const oldest = Math.min(...waiting.map(x => +x.at || Date.now()));
            // V5.12.8: only work starts waiting are not «submitted work»; the notice is updated in place, with the check time.
            const fields = {category:Object.keys(counts).every(k => k === 'start') ? 'start' : 'submission', title: tr('Attālināti ieraksti gaida saņemšanu', 'Remote entries waiting') + ': ' + waiting.length,
                detail: Object.entries(counts).map(([k, n]) => tr(...kinds[k]) + ' ' + n).join(' · ') + ' · ' + tr('vecākais', 'oldest') + ' ' + when(oldest) + ' · ' + tr('pārbaudīts', 'checked') + ' ' + when(Date.now()) + ' · ' +
                    tr('Atver RouteMaster — tie tiks saglabāti automātiski.', 'Open RouteMaster — they are saved automatically.')};
            const prev = read().items.find(x => x.id === 'remote-pending');
            if (prev && prev.title === fields.title) update('remote-pending', fields);
            else add({kind: 'remote', id: 'remote-pending', ...fields, href: '#inbox', target:'section:pending'});
        } catch { }
    }
    // V5.12.7 notification navigation: where a notice leads, whether its object still exists, and the request to
    // highlight that object once the page has loaded (routeFocus, below).
    function targetOf(item) {
        if (item.target) return item.target;
        const href = String(item.href || '');
        if (/^#inbox\//.test(href)) { try { return 'case:' + decodeURIComponent(href.slice(7)); } catch { return ''; } }
        if (href === '#inbox') return 'section:pending';
        try { const u = new URL(href, location.href); if (u.searchParams.get('work')) return 'work:' + u.searchParams.get('work');
            if (u.searchParams.get('view') === 'incidents') return 'view:incidents'; if (u.searchParams.get('view') === 'permissions') return 'view:permissions'; } catch { }
        return '';
    }
    // Why a notice cannot open its object any more (null = it can). Never restores anything.
    function staleReason(item) {
        const href = String(item.href || '');
        if (typeof routeSuite === 'undefined') return null;
        if (/^#inbox\//.test(href)) {
            let id = ''; try { id = decodeURIComponent(href.slice(7)); } catch { }
            return read().cases?.[id] ? null : tr('Šis izskatīšanas ieraksts šajā ierīcē vairs nav (iespējams, dzēsts vai ielādēta cita rezerves kopija).', 'This review record is no longer on this device (deleted, or another backup was loaded).');
        }
        let activity = '', group = '', task = '', work = '';
        const m = href.match(/^#activities\/([\w-]+)(?:\/([\w-]+))?/);
        if (m) [activity, group] = [m[1], m[2] || ''];
        else { try { const u = new URL(href, location.href); if (!/\/(routecheck|routecards)\//.test(u.pathname)) return null;
            activity = u.searchParams.get('activity') || ''; group = u.searchParams.get('group') || ''; task = u.searchParams.get('task') || ''; work = u.searchParams.get('work') || ''; } catch { return null; } }
        if (!activity) return null;
        const master = routeSuite.read('master'), act = master?.activities?.find(a => a.id === activity);
        if (!master) return null;
        if (!act) return tr('Aktivitāte šajā ierīcē vairs nav (dzēsta vai vēl nav sinhronizēta).', 'The activity is no longer on this device (deleted or not synced yet).');
        if (group && !act.groups?.includes(group)) return tr('Grupa vairs nav šajā aktivitātē.', 'The group is no longer in this activity.');
        if (task && group && !routeSuite.read('assignment:' + routeSuite.suffix({activity, group}) + ':' + task))
            return tr('Šai grupai uzdevums vairs nav piesaistīts (nodarbība dzēsta vai aizstāta ar jaunu). Darbs, kas tika saņemts šim uzdevumam, šajā ierīcē nav pieejams.', 'The assignment is no longer linked to this group (the session was deleted or replaced). Work received for it is not available on this device.');
        if (work && task && group) {
            const saved = routeSuite.read('results:' + routeSuite.suffix({activity, group}) + ':' + task);
            if (!saved?.results?.some(r => r.id === work)) return tr('Darbs šajā ierīcē nav saglabāts rezultātos (iespējams, dzēsts, uzdevums atjaunots vai saglabāts citā ierīcē, kas vēl nav sinhronizēta).', 'The work is not saved in results on this device (deleted, the assignment was reset, or it was saved on another device that has not synced yet).');
        }
        return null;
    }
    async function go(item) {
        const target = targetOf(item), href = resolve(item.href);
        const short = String(item.id || '').slice(0, 24);
        const why = staleReason(item);
        if (why) {
            routeDev.log('W', 'Paziņojums ' + short + ': mērķis nav atrasts pirms navigācijas', (target || '-').slice(0, 60) + ' · ' + why.slice(0, 80));
            if (await routeConfirm({title: tr('Paziņojuma objekts nav pieejams', 'The notice\'s object is not available'), text: item.title + '\n\n' + why, ok: tr('Atpakaļ uz paziņojumiem', 'Back to notifications'), cancel: tr('Aizvērt', 'Close')})) open();
            return;
        }
        if (!href) return;
        try { sessionStorage.setItem('route-suite:focus', JSON.stringify({id:item.id, target, href:new URL(href, location.href).href, at:Date.now(), click:Date.now()})); } catch { }
        routeDev.log('I', 'Paziņojums ' + short + ' atvērts', 'ceļš ' + String(item.href).replace(/[?#].*/, m => m.slice(0, 1) + '…').slice(0, 50) + ' · mērķis ' + (target || '-').slice(0, 60));
        const next = new URL(href, location.href);
        if (next.href === location.href) window.routeFocus?.apply();
        else location.href = next.href;
    }
    addEventListener('DOMContentLoaded', () => {
        button();
        new MutationObserver(button).observe(document.body, {childList: true, subtree: true});
        setTimeout(() => scan({announce: false}), 800);
        setInterval(scan, 15000);
        setInterval(pending, 60000);
        setTimeout(pending, 5000);
    });
    addEventListener('storage', e => {
        if (e.key === key) paint();
        else if (/^route-suite:v1:(incidents|results):/.test(e.key || '')) setTimeout(scan, 200);
    });
    return {add, remove, update, open, unread, scan, read, category, dismiss, recordCase, checkCase, cases, archiveCase, desktopState, desktopSet, go, targetOf, staleReason};
})();

// V5.9.6 short code: visible progress while the server makes the code (no repeated taps), and in RouteCards /
// RouteCheck presentation the short code + RouteWrite address for participants whose camera does not work.
(() => {
    const en = () => document.documentElement.lang === 'en';
    const tr = (lv, english) => en() ? english : lv;
    document.addEventListener('click', e => {
        const b = e.target.closest?.('[data-a=shortGive]');
        if (!b) return;
        if (b.dataset.busy) { e.preventDefault(); e.stopImmediatePropagation(); return; }
        b.dataset.busy = '1';
        b.setAttribute('aria-busy', 'true');
        b.classList.add('sc-busy');
        b.innerHTML = '<span class="sc-spin" aria-hidden="true"></span>' + tr('Veido īso kodu…', 'Creating short code…');
        // The tool re-renders when the code arrives; if the server never answers, allow another try.
        setTimeout(() => { if (b.isConnected && b.dataset.busy) { delete b.dataset.busy; b.removeAttribute('aria-busy'); b.classList.remove('sc-busy'); b.textContent = tr('Mēģināt vēlreiz', 'Try again'); } }, 20000);
    }, true);
    addEventListener('DOMContentLoaded', () => {
        if (typeof presentView !== 'function' || typeof currentQrText !== 'function' || /\/routewrite\//.test(location.pathname)) return;
        const codes = new Map(), asking = new Set();
        const address = () => { try { const u = new URL((document.documentElement.dataset.familyRoot || '../') + 'routewrite/', location.href); return (u.host + u.pathname).replace(/\/$/, ''); } catch { return ''; } };
        const base = presentView;
        presentView = st => {
            const html = base(st), text = currentQrText();
            if (!text || (st && st.k === 'ended')) return html;
            let code = codes.get(text) || (typeof shortShown !== 'undefined' && shortShown?.kind === 'task' && shortShown.text === text ? shortShown.code : '');
            if (code) codes.set(text, code);
            if (!code && !asking.has(text) && navigator.onLine !== false && typeof shortCodeReady === 'function' && shortCodeReady()) {
                asking.add(text);
                shortCodePut(text, 'task').then(c => { codes.set(text, c); if (typeof presentMode !== 'undefined' && presentMode && typeof render === 'function') render(); }).catch(() => {});
            }
            const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
            const box = `<div class="pv-code"><p class="pv-code-k">${tr('Nedarbojas kamera? Atver', 'Camera not working? Open')}</p><p class="pv-code-url">${esc(address())}</p>` +
                `<p class="pv-code-k">${tr('un ievadi kodu', 'and enter the code')}</p><p class="pv-code-v">${code ? esc(code.replace(/^(.{3})/, '$1 ')) : `<span class="sc-spin" aria-hidden="true"></span>`}</p></div>`;
            // Under the three steps on the left, so the QR keeps its full size.
            return html.includes('</ol>') ? html.replace('</ol>', '</ol>' + box) : html + box;
        };
    });
})();

// V5.12.7 notification target: after a notice opens a page, the object it is about (a work, a case, an incident,
// a start, the waiting list) is found by its data-focus key, revealed (folded sections opened, list filters cleared),
// scrolled into view and highlighted — a few gentle pulses, then a steady mark while it is being reviewed.
// Elements of RouteCheck/RouteCards that the baseline draws are tagged here; Master writes data-focus itself.
const routeFocus = (() => {
    if (/\/(routewrite|dev)\//.test(location.pathname) || typeof routeNotices === 'undefined' || !routeNotices) return null;
    const key = 'route-suite:focus';
    const en = () => document.documentElement.lang === 'en';
    const tr = (lv, english) => en() ? english : lv;
    let running = 0;
    const pending = () => { try { const f = JSON.parse(sessionStorage.getItem(key) || 'null'); return f && Date.now() - f.at < 90000 ? f : null; } catch { return null; } };
    const here = f => { try { const u = new URL(f.href); return u.pathname === location.pathname && (!u.hash || u.hash === location.hash) &&
        ['activity','group','task','work','view'].every(k => !u.searchParams.get(k) || u.searchParams.get(k) === new URLSearchParams(location.search).get(k)); } catch { return false; } };
    function tag() {
        for (const b of document.querySelectorAll('[data-a=selectIncident][data-v], [data-a=selectPermission][data-v]')) {
            const row = b.closest('.taskrow'); if (row && !row.dataset.focus) row.dataset.focus = (b.dataset.a === 'selectIncident' ? 'incident:' : 'permission:') + b.dataset.v;
        }
        // RouteCheck review: the opened work and its row in the list.
        const work = new URLSearchParams(location.search).get('work');
        if (work) for (const el of document.querySelectorAll('#subDetail')) el.dataset.focus = 'work:' + work;
        if (typeof subs !== 'undefined' && Array.isArray(subs)) for (const row of document.querySelectorAll('.rs-list [data-a=pick][data-v]')) {
            const sub = subs[+row.dataset.v]; if (sub?.id) row.dataset.focusRow = 'work:' + sub.id;
        }
    }
    const find = target => target && document.querySelector(`[data-focus="${CSS.escape(target)}"]`);
    function reveal(el) {
        for (let d = el.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true;
        // A list filter (search / selects) that hides the object is cleared.
        const row = el.closest('[data-search]');
        if (row?.hidden) {
            const box = row.parentElement?.closest('[id]');
            if (box) { for (const c of document.querySelectorAll(`[data-filter="#${CSS.escape(box.id)}"]`)) c.value = ''; window.routeFilterApply?.('#' + box.id); }
        }
    }
    // V5.12.9: the top of the object goes just under the fixed header (window or an inner scrolling area).
    function scrollUnder(el, smooth) {
        const header = document.querySelector('header.top, .top');
        const bottom = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
        let box = el.parentElement;
        while (box && box !== document.body && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
        const inner = box && box !== document.body;
        const offset = (inner ? Math.max(0, bottom - box.getBoundingClientRect().top) : bottom) + 10;
        el.style.scrollMarginTop = offset + 'px';
        el.scrollIntoView({block:'start', behavior:smooth ? 'smooth' : 'auto'});
    }
    function mark(el, quiet = false) {
        clear();
        reveal(el);
        if (!quiet) { el.classList.add('route-focus'); el.setAttribute('data-focused', ''); }
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        scrollUnder(el, !reduce);
        // V5.12.9: content drawn above it a moment later (QR, other blocks) must not push it away again — re-align for a
        // short while unless the user has started scrolling or typing.
        // A re-drawn list replaces the element: find it again by its key and keep the highlight.
        const goal = parseFloat(el.style.scrollMarginTop) || 0;
        const key = el.dataset.focus ? `[data-focus="${CSS.escape(el.dataset.focus)}"]` : el.dataset.grpRow ? `[data-grp-row="${CSS.escape(el.dataset.grpRow)}"]` : '';
        const current = () => el.isConnected ? el : key ? document.querySelector(key) : null;
        let touched = false; const stop = () => { touched = true; };
        for (const ev of ['wheel', 'touchstart', 'keydown', 'mousedown']) addEventListener(ev, stop, {once:true, passive:true, capture:true});
        for (const ms of [450, 900, 1500, 2500]) setTimeout(() => {
            const now = current(); if (touched || !now) return;
            if (!quiet && now !== el && !now.classList.contains('route-focus')) now.classList.add('route-focus');
            if (Math.abs(now.getBoundingClientRect().top - goal) > 6) { reveal(now); scrollUnder(now, false); }
        }, ms);
        if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
        try { el.focus({preventScroll:true}); } catch { }
    }
    function clear() { for (const el of document.querySelectorAll('.route-focus')) el.classList.remove('route-focus'); document.querySelector('.route-focus-missing')?.remove(); }
    function missing(f) {
        const main = document.querySelector('#main'); if (!main) return;
        const box = document.createElement('div');
        box.className = 'notice bad route-focus-missing'; box.setAttribute('role', 'status');
        const text = document.createElement('span');
        text.textContent = tr('Paziņojuma objekts šajā lapā nav atrasts — tas var būt dzēsts, arhivēts vai saglabāts citā ierīcē. Nekas netika atjaunots.', 'The object of the notice is not on this page — it may be deleted, archived or saved on another device. Nothing was restored.') + ' ';
        const b = document.createElement('button'); b.type = 'button'; b.className = 'sm'; b.textContent = tr('Atpakaļ uz paziņojumiem', 'Back to notifications');
        b.onclick = () => { box.remove(); routeNotices.open(); };
        box.append(text, b);
        main.prepend(box);
    }
    async function apply() {
        const f = pending();
        if (!f || !here(f)) return;
        const run = ++running, start = Date.now();
        // V5.12.9: only a visible start screen blocks; Master's «starting» class stayed for a fixed 1 s even when the
        // start screen was not shown (navigation inside the family), which delayed every highlight.
        const ready = () => !document.querySelector('#startup:not([hidden]), .startup:not([hidden])')?.checkVisibility?.();
        let el = null;
        // V5.12.8: react as soon as the object is drawn (DOM changes), not on a slow timer.
        let wake = null;
        const observer = new MutationObserver(() => wake?.());
        observer.observe(document.documentElement, {childList:true, subtree:true, attributes:true, attributeFilter:['hidden','class']});
        try {
            while (run === running && Date.now() - start < 12000) {
                if (ready()) { tag(); el = find(f.target); if (el) break; }
                await new Promise(r => { wake = r; setTimeout(r, 80); });
            }
        } finally { observer.disconnect(); wake = null; }
        if (run !== running) return;
        try { sessionStorage.removeItem(key); } catch { }
        const id = String(f.id || '').slice(0, 24);
        // Timing of the whole path (developer log): click → page shown → object drawn → highlighted.
        const now = Date.now(), nav = performance.getEntriesByType?.('navigation')?.[0];
        const shown = nav && f.click && performance.timeOrigin ? Math.round(performance.timeOrigin + nav.domContentLoadedEventEnd - f.click) : null;
        const timing = f.click ? ' · ' + (shown !== null && shown > 0 && shown < now - f.click ? 'lapa ' + shown + ' ms, ' : '') + 'objekts ' + (now - f.click) + ' ms pēc klikšķa' + ' · gaidīts lapā ' + (now - start) + ' ms' : '';
        if (el && f.quiet) { mark(el, true); return; }
        if (el) { mark(el); routeDev.log('I', 'Izcēlums sākts' + timing, (f.target || '').slice(0, 60)); if (el.id === 'subDetail') document.querySelector(`[data-focus-row="${CSS.escape(f.target)}"]`)?.classList.add('route-focus'); routeDev.log('I', 'Paziņojuma mērķis atrasts un izcelts: ' + id, (f.target || '').slice(0, 60)); }
        else if (!f.quiet) { missing(f); routeDev.log('W', 'Paziņojuma mērķis lapā nav atrasts: ' + id, (f.target || '-').slice(0, 60)); }
    }
    addEventListener('DOMContentLoaded', () => apply());
    addEventListener('hashchange', () => { clear(); apply(); });
    // The highlight stays while the object is reviewed; a click elsewhere in the list removes it.
    document.addEventListener('click', e => { if (!e.target.closest?.('.route-focus, .route-focus-missing, .route-bell, .route-bell-toast')) for (const el of document.querySelectorAll('.route-focus')) el.classList.remove('route-focus'); }, true);
    return {apply, tag, mark, find};
})();
if (routeFocus) window.routeFocus = routeFocus;

// V5.9.6 RouteWrite: the notice «Šis uzdevums ir pabeigts» belongs to the finished task only — opening a new
// task (QR, link or short code) must not carry it over.
(() => {
    if (!/\/routewrite\//.test(location.pathname)) return;
    addEventListener('DOMContentLoaded', () => {
        if (typeof openStudentTask !== 'function') return;
        const base = openStudentTask;
        openStudentTask = async (...args) => {
            const ended = [uiText('Šis uzdevums ir pabeigts. Atver jaunu uzdevumu.'), 'Šis uzdevums ir pabeigts. Atver jaunu uzdevumu.'];
            const result = await base(...args);
            if (ended.includes(notice) && publicTask && page === 'student') { notice = ''; noticeTone = ''; }
            return result;
        };
    });
})();

// V5.9.8 RouteWrite on phones: moving to the next column starts at the column heading and does not open the
// keyboard by itself (RouteCheck focused the first empty cell, which on iOS opened the keyboard and pushed the
// page up so the heading went under the sticky task bar). With a mouse/keyboard the first empty cell is focused as before.
(() => {
    if (!/\/routewrite\//.test(location.pathname)) return;
    const touch = () => matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    addEventListener('DOMContentLoaded', () => {
        if (typeof scrollCardCol !== 'function') return;
        const base = scrollCardCol;
        const toTop = () => {
            const card = document.querySelector('.cf'), bar = document.querySelector('.stu-top');
            if (!card) return;
            // The bar's stuck position (CSS top + height), not where it happens to be now.
            const stuck = bar ? (parseFloat(getComputedStyle(bar).top) || 0) + bar.getBoundingClientRect().height : 0;
            window.scrollTo({ top: Math.max(0, window.scrollY + card.getBoundingClientRect().top - stuck - 8), behavior: 'instant' });
        };
        scrollCardCol = (focus = false) => {
            if (!focus || !touch()) return base(focus);
            document.activeElement?.blur?.();
            const s = $('cfSlides');
            if (s?.scrollTo) s.scrollTo({ left: colIdx * s.clientWidth, behavior: 'instant' });
            toTop();
            requestAnimationFrame(toTop);
        };
    });
})();

// V5.10.0 remote mode (attālinātā izpilde): where the participant sends messages to the instructor and the
// message templates. Instructor: «task activated» message with the link instead of a QR. Participant: «I have done
// the task» message after submitting (with the work link when the server could not take it).
const routeRemote = (() => {
    const kinds = { phone: ['tālrunis', 'phone'], email: ['e-pasts', 'email'], eklase: ['e-klase', 'e-klase'], mykoob: ['Mykoob', 'Mykoob'], other: ['cits kanāls', 'other channel'] };
    const clean = (value, max) => String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
    const en = () => document.documentElement.lang === 'en';
    const tr = (lv, english) => en() ? english : lv;
    // Activity setting {kind,to} → compact task field {k,to}; anything unknown is dropped.
    function channel(activity) {
        const c = activity?.contact;
        return c && Object.hasOwn(kinds, c.kind) ? { k: c.kind, ...(clean(c.to, 80) ? { to: clean(c.to, 80) } : {}) } : null;
    }
    const fromTask = ch => ch && Object.hasOwn(kinds, ch.k) ? { k: ch.k, ...(clean(ch.to, 80) ? { to: clean(ch.to, 80) } : {}) } : null;
    const label = ch => { const c = fromTask(ch); return c ? kinds[c.k][+en()] + (c.to ? ': ' + c.to : '') : ''; };
    const day = at => new Date(at).toLocaleDateString(en() ? 'en-GB' : 'lv-LV', { day: '2-digit', month: '2-digit', year: 'numeric' });
    function instructorMessage({ title, group, link, limit, terms, ch, ins, until }) {
        const lines = [tr('Sveicināti!', 'Hello!'), '',
            tr('Jums ir aktivizēts uzdevums izpildei', 'A task has been activated for you') + ': «' + clean(title, 120) + '»' + (clean(group, 60) ? ' (' + clean(group, 60) + ')' : '') + '.',
            tr('Atveriet saiti telefonā vai datorā', 'Open the link on a phone or computer') + ':', link, '',
            tr('Nosacījumi', 'Conditions') + ':',
            ...(until ? ['• ' + tr('saite derīga līdz', 'the link is valid until') + ' ' + day(until) + ' ' + tr('(ieskaitot)', '(inclusive)') + ';'] : []),
            '• ' + (+limit > 0 ? tr('darba laiks', 'time for the work') + ' ' + (+limit) + ' min ' + tr('no brīža, kad spiežat «Esmu gatavs» (to var izdarīt vēlāk, līdz saites termiņam); sākto darbu apturēt nevar', 'from the moment you press “I am ready” (you may do it later, until the link expires); a started work cannot be paused') : tr('laika ierobežojuma nav', 'no time limit')) + ';',
            '• ' + tr('darbu var sākt tikai vienreiz', 'the work can be started only once') + ';',
            '• ' + tr('darbs jāizpilda patstāvīgi; atbildes saglabājas Jūsu ierīcē', 'work on your own; answers are saved on your device') + ';',
            '• ' + tr('pēc iesniegšanas darbs tiek nosūtīts vadītājam automātiski', 'after submitting, the work is sent to the instructor automatically') + '.'];
        if (clean(terms, 300)) lines.push('• ' + clean(terms, 300));
        if (label(ch)) lines.push('', tr('Ziņu vadītājam sūtiet', 'Send your message to the instructor via') + ' — ' + label(ch) + '.');
        lines.push('', tr('Veiksmi!', 'Good luck!') + (clean(ins, 80) ? '\n' + clean(ins, 80) : ''));
        return lines.join('\n');
    }
    function participantMessage({ name, group, school, title, receipt, link }) {
        const who = [clean(group, 60), clean(school, 100)].filter(Boolean).join(', ');
        const lines = [tr('Sveicināti!', 'Hello!'), '',
            tr('Es', 'I,') + ' ' + (clean(name, 80) || tr('(vārds, uzvārds)', '(name)')) + (who ? ' (' + who + ')' : '') + ', ' +
            tr('esmu izpildījis(-usi) uzdoto darbu', 'have completed the assignment') + ' «' + clean(title, 120) + '». ' + tr('Lūdzu to izskatīt.', 'Please review it.')];
        if (receipt) lines.push('', tr('Darbs nosūtīts caur RouteMaster; kvīts', 'The work was sent through RouteMaster; receipt') + ' ' + clean(receipt, 12) + '.');
        else if (link) lines.push('', tr('Darba saite (atver RouteMaster → Iesniegumi)', 'Work link (open in RouteMaster → Submissions)') + ':', link);
        lines.push('', tr('Ar cieņu', 'Kind regards') + ',', clean(name, 80));
        return lines.join('\n');
    }
    async function copy(text, button) {
        let ok = false;
        try { await navigator.clipboard.writeText(text); ok = true; } catch { }
        if (!ok) { try { const area = document.createElement('textarea'); area.value = text; document.body.append(area); area.select(); ok = document.execCommand('copy'); area.remove(); } catch { } }
        if (button) { const was = button.dataset.label || button.textContent; button.dataset.label = was; button.textContent = ok ? tr('Nokopēts ✓', 'Copied ✓') : tr('Atzīmē tekstu un kopē', 'Select the text and copy'); setTimeout(() => { button.textContent = was; }, 1800); }
        return ok;
    }
    // Activity «valid until» (YYYY-MM-DD) → end of that day, local time.
    const untilOf = activity => { const m = String(activity?.until || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59).getTime() : 0; };
    return { kinds, channel, fromTask, label, instructorMessage, participantMessage, copy, clean, untilOf, day };
})();

// V5.10.1 RouteWrite (participants): formal address «Jūs» in Latvian, device-neutral wording, remote-mode tutorial
// texts. Only the author text of uiText templates is changed — participant values (names, titles) are untouched.
// Wording of RouteWrite for remote work (no QR to show); also used by the RouteCards simulation of a remote group.
const ROUTE_REMOTE_TEXT = [
        ['Pēc tam rīks sagatavos iesnieguma QR, ja esi aizpildījis savus datus.', 'Pēc iesniegšanas darbs automātiski tiks nosūtīts vadītājam, ja esi aizpildījis savus datus.'],
        ['Parādu iesnieguma QR kodu nodarbību vadītājam', 'Iesniedzu darbu — tas automātiski aiziet vadītājam'],
        ['Sagaidi nodarbību vadītāja apstiprinājumu, ka darbs ir saņemts.', 'Pēc iesniegšanas redzēsi apstiprinājumu, kad vadītājs darbu saņēmis.'],
        ['Izvēlies, kā nodarbību vadītājs saņem darbu. Mēģini vēlreiz.', 'Izvēlies, kā darbs nonāk pie vadītāja. Mēģini vēlreiz.'],
        // V5.11.3
        [' Darba laiks sākas pēc pamācības pabeigšanas.', ' Darba laiks sākas, kad pamācības beigās apstiprināsiet «Esmu gatavs»; to nevar apturēt. Darbu var sākt tikai vienreiz.'],
        ['Pēc iesniegšanas kartīti var atvērt tikai ar nodarbību vadītāja atļauju, kamēr ir derīgs iesnieguma QR.', 'Pēc iesniegšanas kartīti var atvērt labošanai tikai ar vadītāja atļauju (poga «Lūgt labot»).'],
        ['Parādi iesnieguma QR 10 minūšu laikā. Kopsavilkumu vari skatīt 10 minūtes pēc tā saņemšanas.', 'Pēc iesniegšanas darbs automātiski aiziet vadītājam. Kopsavilkums būs pieejams šajā ierīcē atbilstoši nodarbības iestatījumiem.'],
        ['Lūdz nodarbību vadītājam jaunu QR kodu.', 'Sazinieties ar vadītāju.'],
        ['Parādi šo labošanas atļaujas pieprasījuma QR nodarbību vadītājam. Pēc tam šajā ierīcē noskenē viņa izsniegto atļaujas QR.', 'Pieprasījums tiek nosūtīts vadītājam automātiski. Kad vadītājs atļaus labot, viņš atsūtīs īso kodu — ierakstiet to zemāk.'],
        ['Atpakaļ uz iesnieguma QR', 'Atpakaļ'],
        ['Parādi incidenta QR nodarbību vadītājam.', 'Incidents tiek nosūtīts vadītājam automātiski.']];
const routeFormal = (() => {
    // V5.11.7: also the simulated participant (instructor tools with ?preview=1), so the simulation reads like RouteWrite.
    if (!(/\/routewrite\//.test(location.pathname) || /[?&]preview=1(&|$)/.test(location.search)) || typeof uiText !== 'function') return null;
    const L = '\\p{L}';
    const word = (from, to) => [new RegExp(`(?<![${L}])${from}(?![${L}])`, 'gu'), to];
    // Imperatives (2nd person singular → plural). Lowercase too where the form is unambiguous in RouteWrite.
    const both = { Atver: 'Atveriet', Noskenē: 'Noskenējiet', Parādi: 'Parādiet', Ievadi: 'Ievadiet', Ieraksti: 'Ierakstiet', Pieskaries: 'Pieskarieties',
        Izvēlies: 'Izvēlieties', Spied: 'Spiediet', Nospied: 'Nospiediet', Pārskati: 'Pārskatiet', Iesniedz: 'Iesniedziet', Turpini: 'Turpiniet', Atgriezies: 'Atgriezieties',
        Sagaidi: 'Sagaidiet', Aizver: 'Aizveriet', Nokopē: 'Nokopējiet', Nosūti: 'Nosūtiet', Nosauc: 'Nosauciet', Palielini: 'Palieliniet', Mēģini: 'Mēģiniet',
        Izej: 'Izejiet', Izpildi: 'Izpildiet', Aizpildi: 'Aizpildiet', Pārbaudi: 'Pārbaudiet', Turi: 'Turiet', Sāc: 'Sāciet', Velc: 'Velciet', Ritini: 'Ritiniet',
        Neizej: 'Neizejiet', Neaizver: 'Neaizveriet', Izmēģini: 'Izmēģiniet', Iepazīsties: 'Iepazīstieties', Nolasi: 'Nolasiet', Mēri: 'Mēriet', Aprēķini: 'Aprēķiniet',
        Salīdzini: 'Salīdziniet', Skaties: 'Skatieties', Vērsies: 'Vērsieties', Rādi: 'Rādiet', Izlem: 'Izlemiet', Uzgaidi: 'Uzgaidiet', Pagaidi: 'Pagaidiet',
        Norādi: 'Norādiet', Ielīmē: 'Ielīmējiet', Pildi: 'Pildiet', Nemaini: 'Nemainiet', Maini: 'Mainiet', Uzmanies: 'Uzmanieties', Paņem: 'Paņemiet', Atrodi: 'Atrodiet', Nosaki: 'Nosakiet', Pārliecinies: 'Pārliecinieties', Ievēro: 'Ievērojiet', Atceries: 'Atcerieties', Uzraksti: 'Uzrakstiet', Redzēsi: 'Redzēsiet', Varēsi: 'Varēsiet', Saņemsi: 'Saņemsiet', Būsi: 'Būsiet', Nokļūsi: 'Nokļūsiet' };
    const capOnly = { Sagatavo: 'Sagatavojiet', Skenē: 'Skenējiet', Saglabā: 'Saglabājiet', Lieto: 'Lietojiet', Izmanto: 'Izmantojiet', Pievieno: 'Pievienojiet', Lūdz: 'Lūdziet', 
        Raksti: 'Rakstiet', Ieslēdz: 'Ieslēdziet', Atzīmē: 'Atzīmējiet', Iestati: 'Iestatiet', Labo: 'Labojiet', Gaidi: 'Gaidiet' };
    const rules = [];
    for (const [a, b] of Object.entries(both)) { rules.push(word(a, b)); rules.push(word(a.toLowerCase(), b.toLowerCase())); }
    for (const [a, b] of Object.entries(capOnly)) rules.push(word(a, b));
    // Verbs used with «tu», then pronouns.
    for (const [a, b] of Object.entries({ esi: 'esat', neesi: 'neesat', vari: 'varat', nevari: 'nevarat', izgāji: 'izgājāt', paliki: 'palikāt', aizpildīji: 'aizpildījāt',
        iesniedzi: 'iesniedzāt', noskenēji: 'noskenējāt', atvēri: 'atvērāt', redzi: 'redzat', zini: 'zināt', gribi: 'gribat', vēlies: 'vēlaties' })) {
        rules.push(word(a, b)); rules.push(word(a[0].toUpperCase() + a.slice(1), b[0].toUpperCase() + b.slice(1)));
    }
    for (const [a, b] of Object.entries({ tu: 'Jūs', Tu: 'Jūs', tev: 'Jums', Tev: 'Jums', tevi: 'Jūs', Tevi: 'Jūs' })) rules.push(word(a, b));
    for (const w of ['tavs', 'tava', 'tavu', 'tavas', 'tavi', 'tavā', 'tavām', 'tavos', 'tavai', 'tavam', 'tavējais', 'tavējo'])
        { rules.push(word(w, 'Jūsu')); rules.push(word(w[0].toUpperCase() + w.slice(1), 'Jūsu')); }
    rules.push(word('Esmu iepazinies', 'Esmu iepazinies(-usies)'));
    rules.push(word('šajā telefonā', 'šajā ierīcē'), word('Šajā telefonā', 'Šajā ierīcē'));
    rules.push([/Ērtākam darbam pievieno RouteWrite/g, 'Ērtākam darbam pievienojiet RouteWrite']);
    // V5.11.3: an unknown or damaged link (e.g. changed by a message system) — say what to do.
    rules.push([/Šis QR neatver izglītojamā uzdevumu vai rezultātu\./g, 'Saite vai QR ir nepilnīgs vai bojāts. Atveriet saiti vēlreiz no ziņas vai ierakstiet īso kodu (5 zīmes) laukā zemāk.']);
    const remote = () => (typeof publicTask !== 'undefined' && publicTask?.rm === 1) || !!document.body?.classList.contains('route-remote');
    const remoteText = ROUTE_REMOTE_TEXT;
    const formal = text => {
        let out = String(text);
        if (remote()) for (const [a, b] of remoteText) out = out.split(a).join(b);
        for (const [re, to] of rules) out = out.replace(re, to);
        return out;
    };
    const base = uiText;
    uiText = (value, ...parts) => {
        if (uiLanguage === 'en') return base(value, ...parts);
        if (typeof value === 'string') return formal(value);
        return value.reduce((out, piece, i) => out + formal(piece) + (i < parts.length ? String(parts[i]) : ''), '');
    };
    addEventListener('DOMContentLoaded', () => {
        const black = document.getElementById('blackout');
        if (black && uiLanguage !== 'en') black.textContent = 'Saturs paslēpts. Atgriezieties darbā.';
        // Notices set without uiText (plain strings) are formalised when shown.
        new MutationObserver(() => {
            for (const el of document.querySelectorAll('#main .notice, .notice')) { if (el.dataset.formal === el.textContent) continue; const t = formal(el.textContent); if (t !== el.textContent && !el.children.length) el.textContent = t; el.dataset.formal = el.textContent; }
        }).observe(document.body, { childList: true, subtree: true });
    });
    return { formal };
})();

// V5.11.2 instructor tools: plain wording for users. Technical explanations (QR contents, keys, server clock) are
// shown only in developer mode (route-suite:dev:on); the rest are replaced by short, task-oriented sentences.
const routePlain = (() => {
    if (/\/routewrite\//.test(location.pathname) || !document.documentElement.dataset.tool || typeof uiText !== 'function') return null;
    const pairs = [
        ['Katrai grupai ir savs QR, laiks un rezultāti. Pievieno grupas iepriekš, nodarbībā spied „Sākt” — QR parādās uzreiz. Grupa ir aktīva no „Sākt” līdz darba laika beigām vai pogai „Beigt nodarbību”; aktīvu grupu nevar dzēst.',
         'Katrai grupai ir savs laiks un rezultāti. Pievienojiet grupu un nodarbībā spiediet «Sākt».',
         'Each group has its own QR, time and results. Add groups in advance and press Start during the session — the QR appears at once. A group is active from Start until the work time ends or you press End session; an active group can\'t be deleted.',
         'Each group has its own time and results. Add a group and press Start during the session.'],
        ['„Beigt nodarbību” paslēpj grupas QR un atzīmē grupu kā beigtu tavā ierīcē. Izglītojamo telefonos laiks netiek apturēts — tie, kam QR jau ir, vēl var iesniegt.', '',
         'End session hides the group QR and marks the group as ended on your device. Learner timers are not stopped — learners who already have the QR can still submit.', ''],
        ['QR satur uzdevuma struktūru, laiku un tavu publisko atslēgu, bet ne pareizās atbildes.', '', 'The QR contains the task structure, time and your public key, but not the correct answers.', ''],
        ['QR satur uzdevuma struktūru un tavu publisko atslēgu, bet ne pareizās atbildes.', '', 'The QR contains the task structure and your public key, but not the correct answers.', ''],
        [' Laiku ņem no servera pulksteņa.', '', ' Time comes from the server clock.', ''],
    ];
    // V5.11.3: names of buttons and pages are the same for everyone (also in developer mode); only the technical
    // explanations above stay visible in developer mode.
    const labels = [
        ['Simulācijas QR telefonam', 'Simulācija fiziskā ierīcē', 'Simulation QR for phone', 'Simulation on a real device'],
        ['Grupu un skolu vari norādīt uzdevuma QR vai atstāt šos laukus tukšus.', 'Grupu un skolu var norādīt uzdevumu sākšanā vai atstāt tukšas.', 'You can set the group and school in the task QR or leave these fields empty.', 'The group and school can be set when starting the assignment or left empty.'],
        ['Rādīt uzdevuma QR', 'Uz uzdevumu sākšanu', 'Show assignment QR', 'Go to starting assignments']
    ];
    const whole = { 'Uzdevuma QR': 'Uzdevumu sākšana', 'Assignment QR': 'Starting assignments' };
    const plain = text => {
        let out = String(text);
        if (Object.hasOwn(whole, out)) return whole[out];
        for (const [lv, lv2, en, en2] of labels) { if (out.includes(lv)) out = out.split(lv).join(lv2); if (out.includes(en)) out = out.split(en).join(en2); }
        let dev = false; try { dev = routeDev.on(); } catch { }
        if (dev) return out;
        for (const [lv, lv2, en, en2] of pairs) { if (out.includes(lv)) out = out.split(lv).join(lv2); if (out.includes(en)) out = out.split(en).join(en2); }
        return out;
    };
    const base = uiText;
    try { uiText = (value, ...parts) => plain(base(value, ...parts)); } catch { return null; }
    return { plain, pairs };
})();

// V5.10.1 RouteWrite: why a field is red — the message under the invalid cell (it was only coloured).
(() => {
    if (!/\/routewrite\//.test(location.pathname)) return;
    let tip = null, owner = null;
    const message = el => {
        const m = el?.id?.match(/^c-(\w+)-(\d+)$/);
        if (!m || el.getAttribute('aria-invalid') !== 'true' || typeof cellErr !== 'function') return '';
        try { return String(cellErr(m[1], +m[2]) || ''); } catch { return ''; }
    };
    // V5.10.2: centred in the header (it covered the logo in the top-left corner when the field had no position yet).
    const place = () => { if (!tip || !owner?.isConnected) hide(); };
    function hide() { tip?.remove(); tip = null; owner = null; }
    function show(el) {
        const text = message(el);
        if (!text) { if (!el || el === owner) hide(); return; }
        if (!tip) { tip = document.createElement('div'); tip.className = 'cell-err-tip'; tip.setAttribute('role', 'alert'); document.body.append(tip); }
        owner = el; tip.textContent = routeFormal ? routeFormal.formal(text) : text; place();
    }
    addEventListener('DOMContentLoaded', () => {
        document.addEventListener('focusin', e => show(e.target));
        document.addEventListener('input', e => requestAnimationFrame(() => show(e.target)));
        document.addEventListener('mouseover', e => { if (e.target?.getAttribute?.('aria-invalid') === 'true') show(e.target); });
        addEventListener('scroll', place, true); addEventListener('resize', place);
        new MutationObserver(list => { for (const m of list) if (m.target.getAttribute('aria-invalid') === 'true') show(m.target); else if (m.target === owner) hide(); })
            .observe(document.body, { attributes: true, attributeFilter: ['aria-invalid'], subtree: true });
    });
})();

// V5.10.1 all tools: «Par rīku», «Privātuma politika» and the language dialog close with a click outside them.
addEventListener('click', e => {
    const d = e.target;
    if (!(d instanceof HTMLDialogElement) || !d.open || !['studentAbout', 'studentPrivacy', 'languageDialog'].includes(d.id)) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
});

// V5.10.1 RouteWrite, stopped work (incident): RouteCheck ignores most actions while the work is locked, also «Rādīt
// īso kodu» — the code was never made («Mēģināt vēlreiz»). Here it is made directly. And the instructor's unlock / permission
// short code can be typed in (before, only scanning the instructor's QR worked).
(() => {
    if (!/\/routewrite\//.test(location.pathname)) return;
    const en = () => document.documentElement.lang === 'en';
    const tr = (lv, english) => en() ? english : lv;
    document.addEventListener('click', async e => {
        const b = e.target.closest?.('[data-a=shortGive]');
        if (!b || typeof lockedUntil === 'undefined' || !(lockedUntil > Date.now()) || typeof currentQrText !== 'function') return;
        const text = currentQrText(), kind = b.dataset.v || 'incident';
        if (!text) return;
        try { shortShown = { kind, text, code: shortCodeReady() ? await shortCodePut(text, kind) : '' }; render(); }
        catch (error) { b.removeAttribute('data-busy'); delete b.dataset.busy; b.classList.remove('sc-busy'); b.textContent = tr('Mēģināt vēlreiz', 'Try again'); b.title = error.message; }
    });
    const form = () => `<form class="unlock-code no-print" data-unlock-code><label>${tr('Vai ievadiet vadītāja īso kodu', 'Or enter the instructor’s short code')}
        <span class="unlock-code-row"><input name="code" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC 12" inputmode="text"><button type="submit">${tr('Ievadīt', 'Enter')}</button></span></label>
        <p class="unlock-code-msg" role="alert" hidden></p></form>`;
    // A page drawn anew gets the same form back, not an empty one: the typed code, a message and a code being checked stay.
    let own = null, cursor = null;
    const typing = e => own?.contains(e.target) && e.target.name === 'code';
    const keepCursor = e => { if (typing(e)) cursor = [e.target.selectionStart, e.target.selectionEnd]; };
    for (const name of ['input', 'focusin', 'keyup', 'pointerup']) document.addEventListener(name, keepCursor);
    // Left on purpose, not because the page took the field away: that one is back a moment later, with its cursor.
    document.addEventListener('focusout', e => { if (typing(e)) setTimeout(() => { if (e.target.isConnected && document.activeElement !== e.target) cursor = null; }); });
    addEventListener('DOMContentLoaded', () => {
        new MutationObserver(() => {
            if (typeof shortCodeReady !== 'function' || !shortCodeReady()) return;
            const scans = document.querySelectorAll('#main [data-a=scanUnlock]');
            if (!scans.length) { own = cursor = null; return; }
            for (const scan of scans) {
                const holder = scan.closest('.unlock-actions') || scan.parentElement;
                if (holder.nextElementSibling?.matches?.('[data-unlock-code]')) continue;
                if (!own || own.isConnected) { const box = document.createElement('div'); box.innerHTML = form(); own = box.firstElementChild; cursor = null; }
                const at = cursor;
                holder.after(own);
                if (at) { own.elements.code.focus({ preventScroll: true }); own.elements.code.setSelectionRange(...at); }
            }
        }).observe(document.body, { childList: true, subtree: true });
        document.addEventListener('submit', async e => {
            const f = e.target.closest?.('[data-unlock-code]');
            if (!f) return;
            e.preventDefault();
            const msg = f.querySelector('.unlock-code-msg'), button = f.querySelector('button');
            msg.hidden = true; button.disabled = true;
            try {
                const text = await shortCodeGet(f.elements.code.value);
                const receipt = typeof receiptReturnOpen !== 'undefined' && receiptReturnOpen && subview === 'sent' ? completionView : null;
                const code = extract(text, 'unlock');
                if (receipt) await reopenReceipt(code, receipt); else await verifyUnlock(code);
                f.reset(); cursor = null;
                render();
            } catch (error) {
                msg.textContent = error?.message || tr('Kodu neizdevās izmantot.', 'The code could not be used.');
                msg.hidden = false;
            } finally { button.disabled = false; }
        });
    });
})();


// V5.10.2 styled confirmation (same look as the danger dialog, centred) instead of the browser's confirm().
const routeConfirm = ({ title = '', text = '', ok = 'OK', cancel = '', onYes = null } = {}) => new Promise(resolve => {
    const d = document.createElement('dialog');
    d.className = 'route-confirm';
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
    const en = document.documentElement.lang === 'en';
    d.innerHTML = `<form method="dialog" class="route-confirm-box"><h2>${esc(title)}</h2>${text ? `<p>${esc(text).replace(/\n/g, '<br>')}</p>` : ''}
        <div class="route-confirm-actions"><button value="no" type="submit">${esc(cancel || (en ? 'Cancel' : 'Atcelt'))}</button><button value="yes" type="submit" class="primary" autofocus>${esc(ok)}</button></div></form>`;
    document.body.append(d);
    // Before the dialog goes away, so that the page under it is not seen for a moment.
    if (onYes) d.addEventListener('submit', e => { if (e.submitter?.value === 'yes') onYes(); });
    d.addEventListener('close', () => { resolve(d.returnValue === 'yes'); d.remove(); }, { once: true });
    d.addEventListener('click', e => { if (e.target === d) d.close('no'); });
    d.showModal();
});

// V5.10.2 RouteWrite privacy policy: the server used for short codes and remote submission is described, and a remote
// task gets its own section instead of the QR / camera texts that do not apply to it.
(() => {
    if (!/\/routewrite\//.test(location.pathname)) return;
    addEventListener('DOMContentLoaded', () => {
        if (typeof loadPrivacyBody !== 'function') return;
        const base = loadPrivacyBody;
        loadPrivacyBody = async (container, ...rest) => {
            await base(container, ...rest);
            if (!container?.querySelector?.('h2, h3, p') || container.querySelector('[data-route-server]')) return;
            const en = document.documentElement.lang === 'en';
            const remote = typeof publicTask !== 'undefined' && publicTask?.rm === 1;
            const server = document.createElement('section');
            server.dataset.routeServer = '';
            server.innerHTML = en
                ? `<h2>Server: short codes and remote submission</h2><p>If you use a short code or remote submission, the tool sends the CADET.LV server (Google Apps Script) the same encrypted text that would otherwise be in a QR code. Only the instructor can decrypt work and incidents; the server cannot read them. The server keeps only the code, its type, times and the encrypted text — no accounts, readable names or IP addresses. Short codes are valid up to 30 minutes (a task code about 12 hours); remotely sent work is kept until the instructor receives it, at most 14 days, and is then deleted. Your receipt stays on this device.</p>`
                : `<h2>Serveris: īsie kodi un attālinātā iesniegšana</h2><p>Ja izmantojat īso kodu vai attālināto iesniegšanu, rīks nosūta CADET.LV serverim (Google Apps Script) to pašu šifrēto tekstu, kas citādi būtu QR kodā. Darbu un incidentus var atšifrēt tikai nodarbību vadītājs; serveris tos nevar izlasīt. Serveris glabā tikai kodu, veidu, laikus un šifrēto tekstu — bez kontiem, atklātiem vārdiem un IP adresēm. Īsie kodi derīgi līdz 30 minūtēm (uzdevuma kods aptuveni 12 stundas); attālināti nosūtīts darbs glabājas, līdz vadītājs to saņem, ne ilgāk par 14 dienām, un tad tiek dzēsts. Jūsu kvīts glabājas šajā ierīcē.</p>`;
            if (remote) {
                // QR, camera and «show to the instructor» texts do not apply to a remote task.
                for (const h of [...container.querySelectorAll('h2, h3')]) if (/QR|kamer|camera/i.test(h.textContent)) {
                    let el = h.nextElementSibling; h.remove();
                    while (el && !/^H[23]$/.test(el.tagName)) { const next = el.nextElementSibling; el.remove(); el = next; }
                }
                for (const el of [...container.querySelectorAll('p, li')]) if (/QR/.test(el.textContent)) el.remove();
                const box = document.createElement('section');
                box.dataset.routeRemote = '';
                box.innerHTML = en
                    ? `<h2>Remote work</h2><p>This task is done remotely: no QR codes are used. After you submit, the work is sent encrypted to the instructor through the server and received in RouteMaster. Your name, group, school and answers are inside the encrypted work. A message to the instructor is sent by you through the channel you choose (email, e-klase, Mykoob, phone); that service’s own privacy policy applies to it.</p><p>Summary: right after the work is in the server inbox, this device also sends the server your answers with your participant ID (5 characters, no name, group or school). The server checks them against the card the instructor gave it and returns the summary (percent, level and a code per field, no correct answers) only for this work; the instructor sees the same summary. These records are deleted after 30 days.</p>`
                    : `<h2>Attālinātā izpilde</h2><p>Šis uzdevums tiek pildīts attālināti: QR kodi netiek izmantoti. Pēc iesniegšanas darbs šifrētā veidā tiek nosūtīts nodarbību vadītājam caur serveri, un vadītājs to saņem RouteMaster. Jūsu vārds, grupa, skola un atbildes ir šifrētajā darbā. Ziņu vadītājam Jūs nosūtāt paši izvēlētajā kanālā (e-pasts, e-klase, Mykoob, tālrunis); tās apstrādi nosaka attiecīgā pakalpojuma privātuma politika.</p><p>Kopsavilkums: tiklīdz darbs ir servera iesūtnē, šī ierīce nosūta serverim arī Jūsu atbildes ar Jūsu dalībnieka ID (5 zīmes, bez vārda, grupas un skolas). Serveris tās salīdzina ar vadītāja serverim nodoto kartīti un atdod kopsavilkumu (procenti, līmenis un katra lauka kods, bez pareizajām atbildēm) tikai šim darbam; to pašu kopsavilkumu redz vadītājs. Šie ieraksti tiek dzēsti pēc 30 dienām.</p>`;
                container.prepend(box);
            }
            const first = container.querySelector('h2');
            first ? first.before(server) : container.append(server);
            if (remote) container.querySelector('[data-route-remote]').after(server);
        };
    });
})();


// V5.11.0 RouteWrite remote work: the short link …/routewrite/#c=CODE opens the task; after the instructor's deadline
// the participant is told; a stopped remote work sends its incident to the instructor by itself (no QR to show).
(() => {
    if (!/\/routewrite\//.test(location.pathname)) return;
    const en = () => document.documentElement.lang === 'en';
    const tr = (lv, english) => en() ? english : lv;
    // V5.11.3: the code is read from …/routewrite/?c=CODE (the form in new messages — kept by e-klase/Mykoob and mail
    // apps that drop or encode the «#» part) and from …/routewrite/#c=CODE, also when the message system encoded it
    // (#c%3DCODE), changed the case or added characters after the code.
    const shortOf = () => {
        let hash = location.hash || '';
        try { hash = decodeURIComponent(hash); } catch { }
        const fromHash = (hash.match(/^#\s*c\s*=\s*([A-Za-z0-9]{5})(?![A-Za-z0-9])/i) || [])[1];
        const fromQuery = (new URLSearchParams(location.search).get('c') || '').trim().match(/^([A-Za-z0-9]{5})(?![A-Za-z0-9])/)?.[1];
        return (fromHash || (!/^#(task|result|receipt|sim|unlock)=/.test(location.hash) && fromQuery) || '').toUpperCase();
    };
    // A short link opened in a tab where RouteWrite is already open changes only the hash: load it properly.
    addEventListener('hashchange', () => { if (shortOf()) location.reload(); }, true);
    const code = shortOf();
    if (code) {
        // V5.11.1: the boot logo stays while the server is asked (never a blank page), until the task opens.
        const boot = document.createElement('div');
        boot.id = 'route-boot'; boot.className = 'route-boot'; boot.setAttribute('role', 'status');
        boot.innerHTML = `<div class="route-boot-box"><img src="assets/logo.svg?v=${ROUTE_FAMILY_VERSION}" alt="" width="72" height="72"><b>Route<span>Write</span></b><small>${tr('Darbina RouteMaster', 'Powered by RouteMaster')}</small><p><span class="sc-spin" aria-hidden="true"></span> ${tr('Atver uzdevumu…', 'Opening the task…')}</p></div>`;
        (document.body || document.documentElement).append(boot);
        addEventListener('DOMContentLoaded', async () => {
            let text = '';
            try { text = await routeShortcode.provider.get(code.toUpperCase()); } catch { }
            // V5.11.2: the short link also carries a remote result (#result=…) the instructor sent back.
            const target = text && /#(task|result)=[\w.-]+/.test(text) ? new URL(text, location.href) : null;
            if (target && target.origin === location.origin && target.pathname === location.pathname) {
                const personal = /^#task=/.test(target.hash) ? routePersonalCode.from(location.search) : '';
                if (/^#task=/.test(target.hash)) {
                    routePersonalCode.remember(target.hash, personal);
                    if (typeof routeStudentStorage !== 'undefined') routeStudentStorage.remember(target.hash, '');
                }
                history.replaceState(null, "", target.pathname + (personal ? '?k=' + encodeURIComponent(personal) : '') + target.hash);
                location.reload(); return;
            }
            document.getElementById('route-boot')?.remove();
            history.replaceState(null, '', location.pathname);
            setTimeout(() => { try { notice = text ? tr('Šī saite nav RouteWrite uzdevums.', 'This link is not a RouteWrite task.') : tr('Saite vairs nav derīga (beidzies termiņš) vai serveris nav sasniedzams. Lūdziet vadītājam jaunu saiti.', 'The link is no longer valid (expired) or the server cannot be reached. Ask the instructor for a new link.'); noticeTone = 'bad'; render(); } catch { } }, 300);
        });
    }
    const sent = new Set();
    addEventListener('DOMContentLoaded', () => {
        new MutationObserver(() => {
            const task = typeof publicTask !== 'undefined' ? publicTask : null;
            // Deadline
            if (task?.rm === 1 && +task.dl > 0 && Date.now() > +task.dl && typeof page !== 'undefined' && page === 'student' && !document.querySelector('#route-deadline')) {
                const main = document.querySelector('#main .student'); if (!main) return;
                main.insertAdjacentHTML('afterbegin', `<div id="route-deadline" class="notice bad" role="alert">${tr('Uzdevuma termiņš beidzās', 'The deadline was')} ${routeRemote.day(+task.dl)}. ${tr('Sazinieties ar vadītāju.', 'Contact the instructor.')}</div>`);
            }
            // Stopped remote work: send the incident (encrypted, like the QR) to the instructor's inbox once.
            if (task?.rm === 1 && typeof lockedUntil !== 'undefined' && lockedUntil > Date.now() && typeof incidentLink === 'string' && incidentLink && !sent.has(incidentLink)
                && /^[a-f0-9]{20}$/.test(task.ib || '') && typeof routeInbox !== 'undefined' && routeInbox.ready()) {
                sent.add(incidentLink);
                const link = incidentLink;
                routeInbox.put(task.ib, link, { hint: 'incident' }).then(out => {
                    const box = document.querySelector('#route-incident-sent');
                    const text = out?.ok ? tr('Incidents automātiski nosūtīts vadītājam', 'The incident was sent to the instructor automatically') + ' (' + tr('kvīts', 'receipt') + ' ' + String(out.receipt?.sha || '').slice(0, 8) + '). ' + tr('Gaidiet vadītāja atļauju vai ievadiet viņa īso kodu.', 'Wait for the instructor’s permission or enter their short code.')
                        : tr('Incidentu neizdevās nosūtīt automātiski — parādiet QR vai īso kodu vadītājam.', 'The incident could not be sent automatically — show the QR or short code to the instructor.');
                    try { localStorage.setItem('routemaster:routewrite:v1:incident-sent:' + task.id, JSON.stringify({ ok: !!out?.ok, at: Date.now(), sha: out?.receipt?.sha || '' })); } catch { }
                    if (box) box.textContent = text; else show(text, out?.ok);
                }).catch(() => { sent.delete(link); });
            }
            if (task?.rm === 1 && typeof lockedUntil !== 'undefined' && lockedUntil > Date.now() && !document.querySelector('#route-incident-sent')) {
                let st = null; try { st = JSON.parse(localStorage.getItem('routemaster:routewrite:v1:incident-sent:' + task.id) || 'null'); } catch { }
                if (st) show(st.ok ? tr('Incidents automātiski nosūtīts vadītājam', 'The incident was sent to the instructor automatically') + ' (' + tr('kvīts', 'receipt') + ' ' + String(st.sha).slice(0, 8) + '). ' + tr('Gaidiet vadītāja atļauju vai ievadiet viņa īso kodu.', 'Wait for the instructor’s permission or enter their short code.')
                    : tr('Incidentu neizdevās nosūtīt automātiski — parādiet QR vai īso kodu vadītājam.', 'The incident could not be sent automatically — show the QR or short code to the instructor.'), st.ok);
            }
        }).observe(document.body, { childList: true, subtree: true });
    });
    function show(text, ok) {
        const anchor = document.querySelector('#main .locked-mark')?.parentElement?.querySelector('h1');
        if (!anchor || document.querySelector('#route-incident-sent')) return;
        anchor.insertAdjacentHTML('afterend', `<p id="route-incident-sent" class="notice ${ok ? 'ok' : 'warn'} mt-s" role="status"></p>`);
        document.querySelector('#route-incident-sent').textContent = text;
    }
})();

// V5.11.2 RouteWrite remote work: the submitted work stays on the device for 30 days (not 10 minutes), so the result
// link the instructor sends later (…/routewrite/#c=CODE → #result=…) can still be opened on the same device.
addEventListener('DOMContentLoaded', () => {
    if (!/\/routewrite\//.test(location.pathname) || typeof writeCompletion !== 'function') return;
    const KEEP = 30 * 864e5, base = writeCompletion;
    const remoteNow = id => typeof publicTask !== 'undefined' && publicTask?.rm === 1 && (!id || publicTask.id === id);
    // V5.11.3: the same long time is used for the correction request (receipt return) and the completion record, so
    // «Lūgt labot» works remotely: the instructor's permission must match the record's expiry exactly.
    let lastExp = 0;
    if (typeof prepareReceiptReturn === 'function') { const b = prepareReceiptReturn; prepareReceiptReturn = (t, draft, expiresAt) => { if (!remoteNow(t?.id)) return b(t, draft, expiresAt); lastExp = Date.now() + KEEP; return b(t, draft, lastExp); }; }
    if (typeof finaliseStudentSubmission === 'function') {
        const b = finaliseStudentSubmission;
        finaliseStudentSubmission = (t, attemptId, packet, returnInfo, expiresAt) => {
            const exp = remoteNow(t?.id) ? (returnInfo && lastExp > Date.now() ? lastExp : Date.now() + KEEP) : expiresAt;
            lastExp = 0; return b(t, attemptId, packet, returnInfo, exp);
        };
    }
    writeCompletion = record => {
        const remote = record && !record.closed && (record.rm === 1 || remoteNow(record.id));
        if (!remote) return base(record);
        const keep = +record.keep || (+record.expiresAt > Date.now() + 864e5 ? +record.expiresAt : Date.now() + KEEP);
        return base({ ...record, rm: 1, keep, expiresAt: Math.max(+record.expiresAt || 0, keep) });
    };
});

// V5.11.1 RouteWrite start screen: a pasted short link …/routewrite/#c=CODE is accepted like the 5-character code.
document.addEventListener('submit', e => {
    if (e.target?.id !== 'assignmentEntry' || !/\/routewrite\//.test(location.pathname)) return;
    const input = e.target.querySelector('#assignmentEntryValue'), m = String(input?.value || '').match(/(?:#|%23|[?&])c(?:=|%3D)([A-Za-z0-9]{5})(?![A-Za-z0-9])/i);
    // Same path as opening the short link itself: boot logo, server lookup, task (or a clear notice).
    if (m) { e.preventDefault(); e.stopImmediatePropagation(); const k = String(input?.value || '').match(/[?&]k=([A-Za-z2-9]{8})(?![A-Za-z0-9])/i)?.[1]; history.replaceState(null, '', location.pathname + '?c=' + m[1].toUpperCase() + (k ? '&k=' + k.toUpperCase() : '')); location.reload(); }
}, true);

// V5.11.3 RouteWrite remote work, to the end:
// • «Esmu gatavs / Sākšu vēlāk» before the personal work time starts (it cannot be paused; the work starts once);
// • a start notice to the instructor (encrypted like a submission) when the participant has started and named;
// • a stopped work can be submitted as it is (the incident stays in the work);
// • «Lūgt labot» sends the correction request to the instructor automatically; the permission comes as a short code.
(() => {
    if (!/\/routewrite\//.test(location.pathname)) return;
    const en = () => document.documentElement.lang === 'en';
    const tr = (lv, english) => en() ? english : lv;
    const remote = () => typeof publicTask !== 'undefined' && publicTask?.rm === 1;
    const inboxOf = id => { let ib = typeof publicTask !== 'undefined' && publicTask?.id === id ? publicTask.ib || '' : ''; if (!ib) { try { ib = routeLearnerStorage.getItem('routemaster:routewrite:v1:inbox:' + id) || ''; } catch { } } return /^[a-f0-9]{20}$/.test(ib) ? ib : ''; };
    const flag = (key, value) => { try { if (value === undefined) return localStorage.getItem('routemaster:routewrite:v1:' + key); localStorage.setItem('routemaster:routewrite:v1:' + key, value); } catch { } return null; };
    // Boot screen between the confirmed start and the work: it stays while the server opens the work and until the first map
    // view is drawn, so no page in between and no half-made map is seen. It only covers the page: the start time is still
    // written once, by tutorialNext, and fair-work supervision sees nothing new.
    const BOOT_MIN = 900, BOOT_MAX = 6000;
    let bootRun = 0;
    function showBoot() {
        if (document.getElementById('route-work-boot')) return;
        const boot = document.createElement('div');
        boot.id = 'route-work-boot'; boot.className = 'startup'; boot.setAttribute('role', 'status');
        boot.innerHTML = `<div class="startup-content">${entryBrand(true)}<i class="cadet-mark" aria-hidden="true"></i><p class="route-work-boot-text"><span class="sc-spin" aria-hidden="true"></span> ${tr('Sagatavo darba vidi…', 'Preparing the work…')}</p></div>`;
        document.body.append(boot);
        document.activeElement?.blur?.();
    }
    function hideBoot() { bootRun++; document.getElementById('route-work-boot')?.remove(); }
    function finishBoot() {
        const run = ++bootRun, started = Date.now();
        const step = () => {
            if (run !== bootRun) return;
            const passed = Date.now() - started, ready = typeof routeWorkReady !== 'function' || routeWorkReady();
            if (passed < BOOT_MIN || !ready && passed < BOOT_MAX) return setTimeout(step, 100);
            hideBoot();
        };
        step();
    }
    addEventListener('DOMContentLoaded', () => {
        if (typeof tutorialNext !== 'function' || typeof entryBrand !== 'function') return;
        const base = tutorialNext;
        tutorialNext = (...args) => {
            const before = tutorialDone, out = base(...args);
            if (!before && tutorialDone) { showBoot(); finishBoot(); }
            return out;
        };
    });
    // «Esmu gatavs»
    document.addEventListener('click', async e => {
        const b = e.target.closest?.('[data-a=tutorialNext]');
        if (!b || !remote() || typeof tutorialSteps !== 'function' || typeof startedAt === 'undefined' || startedAt) return;
        if ((typeof tutorialHelp !== 'undefined' && tutorialHelp) || tutorialStep < tutorialSteps().length - 1) return;
        if (!tutorialAgree || (typeof tutorialNeedsCalc === 'function' && tutorialNeedsCalc())) return;   // the base shows what is missing
        e.preventDefault(); e.stopImmediatePropagation();
        const t = publicTask, lim = +t.limit || 0, dl = +t.dl || 0;
        const ok = await routeConfirm({ title: tr('Vai esat gatavs sākt darbu?', 'Are you ready to start?'),
            text: (lim ? tr(`Darba laiks ${lim} min sāksies uzreiz un to nevar apturēt.`, `The ${lim}-minute work time starts at once and cannot be paused.`) : tr('Darbs sāksies uzreiz.', 'The work starts at once.')) + ' ' +
                tr('Darbu var sākt tikai vienreiz.', 'The work can be started only once.') + (dl ? ' ' + tr('Saite derīga līdz', 'The link is valid until') + ' ' + routeRemote.day(dl) + '.' : ''),
            ok: tr('Esmu gatavs — sākt', 'I am ready — start'), cancel: tr('Sākšu vēlāk', 'Start later'), onYes: showBoot });
        if (!ok) {
            notice = tr('Darbs nav sākts. Atveriet šo pašu saiti vēlreiz, kad būsiet gatavs', 'The work has not started. Open the same link again when you are ready') + (dl ? ' (' + tr('līdz', 'until') + ' ' + routeRemote.day(dl) + ')' : '') + '.';
            noticeTone = 'ok'; render(); return;
        }
        // V5.12.0 (server V7): the work starts only with a server session (seats / one-time code, server time and deadline).
        // Without internet a remote work cannot start; an older server or a task without grading data starts as before (no summary).
        let opened = false;
        try { opened = await openSession(t); } finally { if (!opened) hideBoot(); }
        if (!opened) return;
        try { tutorialNext(); try { saveDraft(); } catch { } render(); window.scrollTo(0, 0); } catch (err) { hideBoot(); notice = String(err?.message || err); render(); }
    }, true);
    async function openSession(t) {
        const ib = inboxOf(t.id), att = typeof attempt === 'string' ? attempt : '';
        const fail = text => { notice = text; noticeTone = 'bad'; render(); return false; };
        if (typeof previewMode !== 'undefined' && previewMode) return true;
        if (!ib || !att || typeof routeShortcode === 'undefined' || !routeShortcode.url) return fail(tr('Uzdevuma servera piekļuve nav sagatavota. Lūdziet vadītājam jaunu saiti.', 'Server access for this assignment is not ready. Ask the instructor for a new link.'));
        const existing = routePid.session(att);
        if (existing?.token) return existing.task === t.id && (!existing.slot || existing.slot === routeStudentStorage.scope()) ? true : fail(tr('Saglabātā sesija neatbilst šai saitei. Sazinieties ar vadītāju.', 'The saved session does not match this link. Contact the instructor.'));
        const pid = routePid.of(att, true);
        const code = routePersonalCode.get(typeof taskHash === 'string' ? taskHash : location.hash);
        if (navigator.onLine === false) return fail(tr('Lai sāktu attālināto darbu, vajag interneta savienojumu. Pārbaudiet savienojumu un mēģiniet vēlreiz — pēc sākšanas darbs saglabājas arī bez interneta.', 'Starting remote work needs an internet connection. Check it and try again — after the start the work is kept also without internet.'));
        let out;
        try { out = await routeShortcode.call({ action: 'session.open', inbox: ib, task: t.id, attempt: att, pid, ...(code ? { code } : {}) }); }
        catch { out = { ok: false, error: 'network' }; }
        if (out?.ok && out.version >= 9 && out.access === (code ? 'codes' : 'shared') && /^[a-f0-9]{64}$/.test(out.token || '')) {
            routePid.keepSession(att, { token: out.token, startedAt: out.startedAt, deadline: out.deadline, task: t.id, slot: routeStudentStorage.scope() });
            return true;
        }
        return fail({ 'no-key': tr('Uzdevums vēl nav reģistrēts serverī. Sazinieties ar vadītāju.', 'The assignment is not registered on the server yet. Contact the instructor.'),
            'access-not-ready': tr('Uzdevuma piekļuve nav reģistrēta jaunajā serverī. Lūdziet vadītājam jaunu saiti.', 'Assignment access is not registered on the new server. Ask the instructor for a new link.'),
            'access-mode': tr('Šī personīgā saite neatbilst uzdevuma piekļuves veidam. Lūdziet vadītājam pareizo saiti.', 'This personal link does not match the assignment access mode. Ask the instructor for the correct link.'),
            'unknown-action': tr('Vadītājam jāatjaunina uzdevuma serveris.', 'The instructor needs to update the assignment server.'),
            'seats-full': tr('Šim uzdevumam visas vietas jau aizņemtas. Sazinieties ar vadītāju.', 'All seats for this task are taken. Contact the instructor.'),
            'pid-used': tr('Šis dalībnieka ID jau aizņemts. Sazinieties ar vadītāju.', 'This participant ID is already in use. Contact the instructor.'),
            'code-required': tr('Šim darbam vajag Jūsu personīgo saiti. Atveriet saiti, ko vadītājs nosūtīja tieši Jums.', 'This work needs your personal link. Open the link the instructor sent to you.'),
            'bad-code': tr('Personīgā saite nav derīga. Atveriet saiti vēlreiz no vadītāja ziņas.', 'The personal link is not valid. Open it again from the instructor’s message.'),
            'code-used': tr('Šī personīgā saite jau izmantota. Sazinieties ar vadītāju.', 'This personal link has already been used. Contact the instructor.'),
            deadline: tr('Saites termiņš beidzies — darbu vairs nevar sākt.', 'The link has expired — the work can no longer be started.'),
            exists: tr('Šis darbs šajā ierīcē jau sākts. Sazinieties ar vadītāju.', 'This work has already been started on this device. Contact the instructor.'),
            busy: tr('Serveris aizņemts. Mēģiniet pēc minūtes.', 'Server busy. Try in a minute.') }[out?.error]
            || tr('Darbu neizdevās sākt — serveris neatbild. Pārbaudiet interneta savienojumu un mēģiniet vēlreiz.', 'The work could not be started — the server does not answer. Check the internet connection and try again.'));
    }
    // Start notice, stopped-work submission and correction request
    const sending = new Set();
    async function sendStart() {
        if (!remote() || typeof startedAt === 'undefined' || !startedAt || typeof attempt === 'undefined' || !attempt) return;
        if (typeof whoError === 'function' && whoError()) return;
        if (typeof lockedUntil !== 'undefined' && lockedUntil > Date.now() && !String(name || '').trim()) return;
        const key = 'start-sent:' + attempt, ib = inboxOf(publicTask.id);
        if (!ib || !publicTask.ek || flag(key) || sending.has(key) || typeof routeInbox === 'undefined' || !routeInbox.ready()) return;
        sending.add(key);
        try {
            const packet = await encryptPacket({ kind: 'start', task: publicTask.id, id: attempt, name: String(name || '').trim().slice(0, 120), group: String(studentGroup || '').trim().slice(0, 60), at: startedAt, limit: +publicTask.limit || 0, dl: +publicTask.dl || 0 });
            const out = await routeInbox.put(ib, packet, { hint: 'start' });
            if (out?.ok) flag(key, String(Date.now()));
        } catch { } finally { sending.delete(key); }
    }
    async function sendRequest() {
        const cv = typeof completionView !== 'undefined' ? completionView : null;
        if (!cv?.returnInfo?.request || typeof receiptReturnOpen === 'undefined' || !receiptReturnOpen) return;
        const key = 'request-sent:' + cv.returnInfo.requestId, ib = inboxOf(cv.id);
        let mode = null; try { mode = JSON.parse(routeLearnerStorage.getItem('routemaster:routewrite:v1:mode:' + cv.id) || 'null'); } catch { }
        if (!mode?.rm || !ib || sending.has(key) || typeof routeInbox === 'undefined' || !routeInbox.ready()) return;
        const box = document.querySelector('#main .student');
        const say = (text, ok) => { let p = document.querySelector('#route-request-sent'); if (!p && box) { box.insertAdjacentHTML('afterbegin', '<p id="route-request-sent" class="notice mt-s" role="status"></p>'); p = document.querySelector('#route-request-sent'); } if (p && p.textContent !== text) p.textContent = text; const cls = 'notice mt-s ' + (ok ? 'ok' : 'warn'); if (p && p.className !== cls) p.className = cls; };
        const done = flag(key);
        if (done) { say(tr('Pieprasījums nosūtīts vadītājam. Kad vadītājs atļaus, viņš atsūtīs īso kodu — ierakstiet to zemāk.', 'The request was sent to the instructor. When they allow it, they will send a short code — enter it below.'), true); return; }
        sending.add(key);
        try {
            const out = await routeInbox.put(ib, cv.returnInfo.request, { hint: 'request' });
            if (out?.ok) { flag(key, String(Date.now())); say(tr('Pieprasījums nosūtīts vadītājam. Kad vadītājs atļaus, viņš atsūtīs īso kodu — ierakstiet to zemāk.', 'The request was sent to the instructor. When they allow it, they will send a short code — enter it below.'), true); }
            else say(tr('Pieprasījumu neizdevās nosūtīt. Pārbaudiet internetu un mēģiniet vēlreiz.', 'The request could not be sent. Check the internet and try again.'), false);
        } catch { say(tr('Pieprasījumu neizdevās nosūtīt. Pārbaudiet internetu un mēģiniet vēlreiz.', 'The request could not be sent. Check the internet and try again.'), false); }
        finally { sending.delete(key); }
    }
    // Stopped work can be handed in without going on, in person as a QR and remotely through the server (the person's trial, 24.12.2026, point 21).
    function stoppedButton() {
        if (typeof publicTask === 'undefined' || !publicTask?.ek || !standalone || page !== 'student' || !(lockedUntil > Date.now()) || !tutorialDone || document.querySelector('[data-route-submit-stopped]')) return;
        const anchor = document.querySelector('#main [data-unlock-code]') || document.querySelector('#main .locked-mark')?.parentElement?.querySelector('h1');
        if (!anchor) return;
        anchor.insertAdjacentHTML('afterend', `<div class="route-stopped-submit no-print"><p class="muted">${tr('Ja vadītājs neatļauj turpināt, darbu var iesniegt tādu, kāds tas ir. Incidents paliek darbā.', 'If the instructor does not allow continuing, you can submit the work as it is. The incident stays in the work.')}</p><button type="button" class="primary" data-route-submit-stopped>${tr('Iesniegt darbu', 'Submit the work')}</button></div>`);
    }
    document.addEventListener('click', async e => {
        if (!e.target.closest?.('[data-route-submit-stopped]')) return;
        e.preventDefault();
        const ok = await routeConfirm({ title: tr('Iesniegt apturēto darbu?', 'Submit the stopped work?'), text: tr('Darbs tiks pabeigts, un to vairs nevarēs ne turpināt, ne labot. Tiks iesniegts tas, kas jau aizpildīts, un vadītājs redzēs incidentu.', 'The work will be finished, and you will not be able to continue or change it. What is filled in will be submitted, and the instructor will see the incident.'), ok: tr('Iesniegt', 'Submit'), cancel: tr('Atcelt', 'Cancel') });
        // The instructor may have allowed it, or another tab may have submitted it, while the question was open.
        if (!ok || !(lockedUntil > Date.now())) return;
        try {
            // RouteMaster recognises the submission by exactly this text, in every language.
            events.push({ time: dt(), type: 'Apturēts darbs iesniegts bez turpināšanas' });
            // The stopped time is not working time, the same as after the instructor's permission.
            if (lockStart) timeExtra += Math.max(0, Date.now() - lockStart);
            // A review time that is over closes the answers for good, also after a reload, and the work is submitted by itself then.
            reviewUntil = 1;
            lockedUntil = 0; lockStart = 0; violationCount = 0; try { stopAlarm(); } catch { }
            subview = 'preview'; saveDraft(); persistLock(); render();
            await askSubmit(true); render();
        } catch (err) { notice = String(err?.message || err); noticeTone = 'bad'; render(); }
    });
    addEventListener('DOMContentLoaded', () => {
        new MutationObserver(() => { sendStart(); sendRequest(); stoppedButton(); }).observe(document.body, { childList: true, subtree: true });
        setInterval(() => { sendStart(); }, 15000);
    });
})();

// V5.11.6 RouteWrite: participant ID next to the name; the work carries it (`pid`) and, in remote mode, the answers are kept
// on this phone (with the ID, without the name for the server) until the server summary arrives.
(() => {
    if (!/\/routewrite\//.test(location.pathname)) return;
    const tr = (lv, english) => document.documentElement.lang === 'en' ? english : lv;
    addEventListener('DOMContentLoaded', () => {
        if (typeof encryptPacket === 'function') {
            const base = encryptPacket;
            encryptPacket = async data => {
                if (data && !data.kind && typeof data.id === 'string' && Array.isArray(data.a) && data.task) {
                    const pid = routePid.of(data.id, true);
                    if (pid) {
                        data = { ...data, pid };
                        let rm = false; try { rm = !!JSON.parse(routeLearnerStorage.getItem('routemaster:routewrite:v1:mode:' + data.task) || 'null')?.rm; } catch { }
                        if (rm) routePid.remember(data.id, { task: data.task, a: data.a, pid, name: String(data.name || '').slice(0, 120), at: Date.now() });
                    }
                }
                return base(data);
            };
        }
        // The ID appears as soon as a name is entered (and stays the same for this attempt).
        const paint = () => {
            const input = document.querySelector('#main input#name');
            const att = typeof attempt === 'string' ? attempt : '';
            const old = document.querySelector('#route-pid');
            if (!input || !att || String(input.value || '').trim().length < 3) { if (old) old.remove(); return; }
            const pid = routePid.of(att, true); if (!pid) return;
            const html = `${tr('Jūsu ID', 'Your ID')}: <b>${pid}</b> · ${tr('tas būs redzams pie Jūsu vārda kopsavilkumā un vadītājam', 'it is shown next to your name in the summary and to the instructor')}`;
            let p = old;
            if (!p) { p = document.createElement('p'); p.id = 'route-pid'; p.className = 'route-pid'; (input.parentElement.querySelector('.field-err') || input).after(p); }
            if (p.innerHTML !== html) p.innerHTML = html;
        };
        document.addEventListener('input', e => { if (e.target?.id === 'name') paint(); });
        new MutationObserver(() => requestAnimationFrame(paint)).observe(document.body, { childList: true, subtree: true });
    });
})();

// The automatic summary and the final grade are two things. The participant sees which of the three is true: the automatic
// summary is prepared, the final grade still waits for the instructor, or it is approved. Without approval in the activity
// nothing is awaited. A server before V12 cannot tell whether the grade is approved, and then the text does not claim it.
const routeFinalState = (() => {
    const tr = (lv, en) => document.documentElement.lang === 'en' ? en : lv;
    function remote(sum, mode) {
        if (!sum) return null;
        if (sum.final) return { id: 'approved', pct: sum.final.pct };
        if (mode?.fa === 0) return { id: 'none' };
        return mode?.fa === 1 && sum.final === null ? { id: 'pending' } : { id: 'unknown' };
    }
    function html(state) {
        if (!state) return '';
        const pct = Number.isFinite(+state.pct) ? Math.round(+state.pct * 100) / 100 : null;
        const auto = tr('Automātiskais kopsavilkums ir sagatavots.', 'The automatic summary is prepared.');
        const text = { none: auto,
            pending: auto + ' <b>' + tr('Gala vērtējums vēl gaida vadītāja apstiprinājumu.', 'The final grade still waits for the instructor’s approval.') + '</b>' + (state.given ? ' <small>' + tr('Tāds bija stāvoklis, kad vadītājs izsniedza šo rezultātu.', 'This was the state when the instructor gave this result.') + '</small>' : ''),
            approved: '<b>' + tr('Gala vērtējums ir apstiprināts', 'The final grade is approved') + (pct === null ? '' : ': ' + pct + '%') + '.</b>',
            unknown: auto + ' ' + tr('Tas nav vadītāja apstiprināts gala vērtējums.', 'It is not the final grade approved by the instructor.') }[state.id];
        return `<p class="fbx-final ${state.id}" data-final="${state.id}" role="status">${text}</p>`;
    }
    return { remote, html };
})();

// V5.11.6: the participant's summary says how the work was done (remotely / in person). `rm` comes with the result;
// older results in RouteWrite fall back to the mode kept on this phone for the task.
addEventListener('DOMContentLoaded', () => {
    if (typeof feedbackBody !== 'function') return;
    const base = feedbackBody, write = /\/routewrite\//.test(location.pathname);
    feedbackBody = o => {
        let rm = o?.rm;
        if (rm === undefined && write) {
            const id = (typeof completionView !== 'undefined' && completionView?.id) || (typeof publicTask !== 'undefined' && publicTask?.id) || '';
            try { rm = JSON.parse(routeLearnerStorage.getItem('routemaster:routewrite:v1:mode:' + id) || 'null')?.rm ? 1 : 0; } catch { rm = 0; }
        }
        const en = document.documentElement.lang === 'en';
        const line = rm === undefined ? '' : `<p class="fbx-mode"><span class="chip ${rm ? 'remote-chip' : ''}">${rm ? (en ? 'Done remotely' : 'Izpildīts attālināti') : (en ? 'Done in person' : 'Izpildīts klātienē')}</span></p>`;
        const sim = routeSimulation(o?.sim);
        return line + (sim ? `<p class="route-sim"><b>${sim.title}</b> <span>${sim.text}</span></p>` : '') + routeFinalState.html(finalOf(o, rm)) + base(o);
    };
    // Remote work in RouteWrite: the server's answer kept on this phone; in person: the state when the result was given.
    const attemptOf = () => (typeof completionView !== 'undefined' && completionView?.attempt) || '';
    const modeNow = () => { try { return JSON.parse(routeLearnerStorage.getItem('routemaster:routewrite:v1:mode:' + completionView?.id) || 'null'); } catch { return null; } };
    const finalOf = (o, rm) => {
        const sum = write && rm ? routePid.summary(attemptOf()) : null;
        return sum ? routeFinalState.remote(sum, modeNow()) : o?.fin === 2 ? { id: 'approved', pct: o.fp } : o?.fin === 1 ? { id: 'pending', given: !rm } : o?.fin === 0 ? { id: 'none' } : null;
    };
    if (!write) return;
    // The open detailed summary learns about the approval by itself: asked rarely, only while it is awaited and visible.
    // A summary kept from a server before V12 has no `final`: it is asked for too, until the server shows that it is still an old one.
    let busy = false, before12 = false;
    async function ask() {
        const node = document.querySelector('.fbx-final:is([data-final=pending], [data-final=unknown])'), att = attemptOf(), token = routePid.session(att)?.token, sum = routePid.summary(att);
        if (!node || !token || !sum || (sum.final === undefined && before12) || busy || document.hidden || navigator.onLine === false || document.querySelector('#remote-send')) return;
        busy = true;
        try {
            const out = await routeShortcode.call({ action: 'work.result', token });
            if (!out?.ok || (sum.rid && out.receipt?.id !== sum.rid)) return;
            if (out.final === undefined) { before12 = true; return; }
            if (!out.final && sum.final === null) return;
            routePid.keep(att, { ...sum, final: out.final });
            const now = document.querySelector('.fbx-final'); if (now) now.outerHTML = routeFinalState.html(routeFinalState.remote(routePid.summary(att), modeNow()));
        } catch { } finally { busy = false; }
    }
    setTimeout(ask, 5000); setInterval(ask, 90000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); });
});


// Simulated training grid (concept agreed 24.12.2026): the task carries `sim: { scale, realScale }`, for a paper map too, and its
// coordinates and distances belong to the simulated scale. The participant sees it on every page of the work. The numbers
// always come from the task, because other pairs of scales will follow. A task without `sim` is shown exactly as before.
const routeSimulation = sim => {
    const { scale, realScale } = sim || {};
    if (![scale, realScale].every(n => Number.isInteger(n) && n > 0) || scale === realScale) return null;
    const en = document.documentElement.lang === 'en', ratio = '1:' + String(scale).replace(/\B(?=(\d{3})+$)/g, ' ');
    const metres = String(Math.round(1e5 * realScale / scale) / 100).replace('.', en ? '.' : ',');
    return { scale, realScale, title: (en ? 'Simulated training grid ' : 'Simulēts mācību režģis ') + ratio,
        text: en ? `1 km on the map = ${metres} m on the ground` : `1 km kartē = ${metres} m dabā` };
};
addEventListener('DOMContentLoaded', () => {
    if (!(/\/routewrite\//.test(location.pathname) || /[?&]preview=1(&|$)/.test(location.search))) return;
    new MutationObserver(() => {
        const main = document.getElementById('main'), shown = main?.querySelector('.route-sim[data-task]'); // the result has a line of its own
        const sim = typeof publicTask !== 'undefined' && typeof page !== 'undefined' && page === 'student' ? routeSimulation(publicTask?.sim) : null;
        if (!sim) { shown?.remove(); return; }
        if (shown || !main?.firstElementChild) return;
        // During the work it stands in the bar that stays in sight, on other pages above the content.
        const line = `<p class="route-sim" data-task><b>${sim.title}</b> <span>${sim.text}</span></p>`, bar = main.querySelector('.stu-top');
        if (bar) bar.insertAdjacentHTML('beforeend', line); else main.insertAdjacentHTML('afterbegin', line);
    }).observe(document.body, { childList: true, subtree: true });
});

// V5.12.10 RouteWrite (and the participant simulation): «Ievadīt rezultāta kodu» next to «Skenēt rezultāta QR». The code
// returns exactly the result QR text, which only this device's own work can decrypt — so it shows the same summary
// as scanning, and another participant's code does not open here.
addEventListener('DOMContentLoaded', () => {
    if (!(/\/routewrite\//.test(location.pathname) || /[?&]preview=1(&|$)/.test(location.search))) return;
    if (typeof openFeedback !== 'function' || typeof shortCodeGet !== 'function') return;
    const en = () => typeof uiLanguage !== 'undefined' && uiLanguage === 'en', tr = (lv, english) => en() ? english : lv;
    // `cursor` is set while the participant is in the field: a page drawn anew gives the place back.
    const state = { open: false, value: '', busy: false, error: '', cursor: null };
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    async function go() {
        const code = shortCodeParse(state.value);
        if (!code) { state.error = tr('Kodam jābūt 5 zīmēm.', 'The code must have 5 characters.'); paint(true); return; }
        state.busy = true; state.error = ''; paint(true);
        try {
            const text = await shortCodeGet(code);
            if (!/(^|[#?&\/])result=/.test(text)) throw Error(tr('Šis nav rezultāta kods.', 'This is not a result code.'));
            await openFeedback(text, { fromScanner: true });
            Object.assign(state, { open: false, value: '', busy: false, error: '', cursor: null });
            page = 'result'; notice = ''; noticeTone = '';
            if (standalone && !previewMode) replaceRoute(fbRouteHash);
            render(); scrollTo(0, 0);
        } catch (e) { state.busy = false; state.error = String(e?.message || e); paint(true); }
    }
    function paint(force) {
        const scan = document.querySelector('[data-a="scanFeedback"]');
        if (!scan) return;
        if (!scan.nextElementSibling?.matches('[data-route-rcode-open]'))
            scan.insertAdjacentHTML('afterend', `<button type="button" data-route-rcode-open>${tr('Ievadīt rezultāta kodu', 'Enter result code')}</button>`);
        const row = scan.parentElement;
        let form = row.parentElement.querySelector('.route-rcode-form');
        if (!state.open) { state.cursor = null; form?.remove(); return; }
        const html = `<label for="route-rcode-input">${tr('Rezultāta kods (5 zīmes), ko parāda vadītājs', 'Result code (5 characters) shown by the instructor')}</label>
            <div class="row"><input id="route-rcode-input" class="mono" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="7" inputmode="text" ${state.busy ? 'disabled' : ''}>
            <button type="button" class="primary" data-route-rcode-go ${state.busy ? 'disabled' : ''}>${state.busy ? tr('Atver…', 'Opening…') : tr('Atvērt rezultātu', 'Open result')}</button></div>
            ${state.error ? `<p class="bad small" role="alert">${esc(state.error)}</p>` : `<p class="muted small">${tr('Ievadiet to tajā pašā ierīcē un pārlūkā, kurā pildījāt darbu. Kods derīgs vienu reizi.', 'Enter it on the same device and browser used for the work. The code works once.')}</p>`}`;
        if (!form) { form = document.createElement('div'); form.className = 'route-rcode-form notice mt'; row.after(form); force = true; }
        // The typed code is not part of the comparison: the page changes every second (the timer above), and a field drawn again
        // under the participant's finger loses the cursor and closes the keyboard of the phone.
        if (!force && form.dataset.html === html) return;
        const input = () => form.querySelector('#route-rcode-input');
        if (document.activeElement && document.activeElement === input()) state.cursor = [input().selectionStart, input().selectionEnd];
        form.dataset.html = html; form.innerHTML = html;
        input().value = state.value;
        const at = state.cursor;
        if (at && !state.busy) { input().focus({ preventScroll: true }); input().setSelectionRange(...at); }
    }
    document.addEventListener('click', e => {
        if (e.target.closest('[data-route-rcode-open]')) { state.open = !state.open; state.error = ''; paint(true); if (state.open) document.getElementById('route-rcode-input')?.focus(); }
        if (e.target.closest('[data-route-rcode-go]')) go();
    });
    const cursor = e => { if (e.target.id === 'route-rcode-input') state.cursor = [e.target.selectionStart, e.target.selectionEnd]; };
    document.addEventListener('input', e => { if (e.target.id === 'route-rcode-input') { state.value = e.target.value; cursor(e); } });
    document.addEventListener('focusin', cursor); document.addEventListener('keyup', cursor); document.addEventListener('pointerup', cursor);
    // Left on purpose (another field, the button), not because the page took the field away: that one is gone a moment later.
    document.addEventListener('focusout', e => { if (e.target.id === 'route-rcode-input') setTimeout(() => { if (e.target.isConnected && document.activeElement !== e.target) state.cursor = null; }); });
    document.addEventListener('keydown', e => { if (e.target.id === 'route-rcode-input' && e.key === 'Enter') { e.preventDefault(); go(); } });
    new MutationObserver(() => paint(false)).observe(document.body, { childList: true, subtree: true });
});

// V5.12.10 The tutorial's private-browsing notice is a general rule, not a detection (the page cannot reliably tell a
// private window apart): it is worded as a condition and shown as information, not as a warning of a violation.
addEventListener('DOMContentLoaded', () => {
    const from = ['Privātais režīms nav atļauts.', 'Private browsing is not allowed.'];
    const fix = () => {
        for (const strong of document.querySelectorAll('.notice.warn > strong')) {
            const i = from.indexOf(strong.textContent.trim());
            if (i < 0) continue;
            strong.textContent = i ? 'Use a normal browser window, not private browsing.' : 'Darbu pilda parastā pārlūka logā, nevis privātajā (inkognito) režīmā.';
            strong.parentElement.classList.remove('warn');
            strong.parentElement.classList.add('route-private-note');
        }
        // Same five words everywhere: the result tile «tukši» is «neaizpildīti» (as in RouteCheck and RouteMaster).
        for (const label of document.querySelectorAll('.fbx-tile.empty > span')) if (label.textContent === 'tukši') label.textContent = 'neaizpildīti';
    };
    new MutationObserver(fix).observe(document.body, { childList: true, subtree: true });
});

// V5.12.13 RouteMaster: the result QR text from the summary RouteCheck stored with the work (detail.fb), encrypted for
// the participant's own work exactly as RouteCheck encodeFeedback does (key from task + attempt, AES-GCM, deflate).
async function routeResultText(fb, minutes = 20) {
    if (!fb?.t || !fb?.a || !fb?.d) throw Error('no-result');
    const te = new TextEncoder(), raw = te.encode(JSON.stringify({ ...fb.d, exp: Date.now() + minutes * 60000 }));
    let body = new Uint8Array([0, ...raw]);
    if (typeof CompressionStream === 'function') {
        try {
            const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
            if (z.length < raw.length) body = new Uint8Array([1, ...z]);
        } catch { }
    }
    const hash = await crypto.subtle.digest('SHA-256', te.encode('routecheck-fb1|' + fb.t + '|' + fb.a));
    const key = await crypto.subtle.importKey('raw', hash, 'AES-GCM', false, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, body));
    let bin = ''; for (const b of [...iv, ...ct]) bin += String.fromCharCode(b);
    const token = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const root = new URL(document.documentElement.dataset.familyRoot || './', location.href);
    return (window.routeShare || String)(new URL('routewrite/', root).href) + '#result=' + fb.t + '.' + token;
}

// V5.12.13 search and filter fields are never filled by the browser's saved sign-in (an e-mail appeared in «Meklēt» when
// the Drive panel showed a password field). The Drive password fields themselves are «new-password».
addEventListener('DOMContentLoaded', () => {
    const fix = () => { for (const el of document.querySelectorAll('input[type="search"]:not([autocomplete])')) el.setAttribute('autocomplete', 'off'); };
    fix(); new MutationObserver(fix).observe(document.body, { childList: true, subtree: true });
    // If the browser still autofills a search field (a saved sign-in), drop it before any filter reacts.
    const autofilled = el => { try { return el.matches(':autofill'); } catch { try { return el.matches(':-webkit-autofill'); } catch { return false; } } };
    const drop = e => {
        const el = e.target;
        if (!(el instanceof HTMLInputElement) || el.type !== 'search' || !el.value) return;
        if (autofilled(el) || (!(e instanceof InputEvent) && e.type === 'input' && /@/.test(el.value) && !el.dataset.routeTyped)) {
            e.stopImmediatePropagation(); el.value = ''; el.dispatchEvent(new InputEvent('input', { bubbles: true }));
        }
    };
    document.addEventListener('keydown', e => { if (e.target instanceof HTMLInputElement && e.target.type === 'search') e.target.dataset.routeTyped = '1'; }, true);
    document.addEventListener('paste', e => { if (e.target instanceof HTMLInputElement && e.target.type === 'search') e.target.dataset.routeTyped = '1'; }, true);
    document.addEventListener('input', drop, true);
    document.addEventListener('change', drop, true);
});

// V5.12.15 Results availability for participants — one wording for RouteMaster settings and the RouteCards group block.
// Short summary = points, percentage, level; detailed summary = assessment by stage and criterion; final grade = the
// instructor-approved grade (a separate thing). Follows Apps Script V9: shared link never gives scores before the group
// ends; «end» opens the detail at group end or link deadline; «approve» needs the instructor's release (V9 cannot hide it
// again); individual links give the short summary right after a valid submission.
const routeAvailability = (() => {
    const tr = (lv, en) => (typeof uiLanguage !== 'undefined' && uiLanguage === 'en') || (document.documentElement.lang || '').startsWith('en') ? en : lv;
    // V5.13.0 four release modes for remote work: «end», «all» (V10), «now» (individual links only), «approve».
    const ALL = () => tr('Automātiski, kad visi dalībnieki iesnieguši derīgus darbus, vai pēc saites termiņa beigām.', 'Automatically when all participants have submitted valid work, or after the link expires.');
    function rules({ remote, access, feedback }) {
        const shared = access !== 'codes', fb = ['now', 'approve', 'all'].includes(feedback) && !(shared && feedback === 'now') ? feedback : 'end';
        if (!remote) return { mode: 'person', fb,
            short: tr('Pēc rezultāta izsniegšanas ar QR vai īso kodu.', 'After the result is given with the QR or a short code.'),
            detail: tr('Kopā ar īso kopsavilkumu, izsniedzot rezultātu ar QR vai īso kodu.', 'Together with the short summary, when the result is given with the QR or a short code.'),
            note: tr('Nodarbības laika beigas rezultātu automātiski neizsniedz — vadītājs to izsniedz RouteCheck vai RouteMaster («Kods»).', 'The end of the session time does not give out the result — the instructor gives it in RouteCheck or RouteMaster (“Code”).') };
        const serverNote = fb === 'all' ? tr(' Lēmumu pieņem serveris — vadītājam nav jāatrodas pie datora.', ' The server decides — the instructor does not need to be at the computer.') : '';
        if (shared) return { mode: 'shared', fb,
            short: fb === 'all' ? tr('Kad visi dalībnieki iesnieguši darbus, vai pēc grupas beigām (vadītājs beidz nodarbību vai beidzas saites termiņš).', 'When all participants have submitted, or after the group ends (the instructor ends the session or the link expires).')
                : tr('Pēc grupas beigām (vadītājs beidz nodarbību vai beidzas saites termiņš).', 'After the group ends (the instructor ends the session or the link expires).'),
            detail: fb === 'approve' ? tr('Pēc grupas beigām un manuāli pēc vadītāja atļaujas.', 'After the group ends and manually after the instructor allows it.')
                : fb === 'all' ? ALL() : tr('Automātiski pēc grupas beigām vai saites termiņa beigām.', 'Automatically after the group ends or the link expires.'),
            note: tr('Kopīgajā saitē dalībnieki kopsavilkumus saņem tikai pēc grupas beigām; tūlītēja izsniegšana nav pieejama.', 'With a shared link participants get summaries only after the group ends; immediate release is not available.') + serverNote };
        return { mode: 'codes', fb,
            short: tr('Uzreiz pēc derīga darba iesniegšanas.', 'Right after a valid submission.'),
            detail: fb === 'now' ? tr('Automātiski pēc darba iesniegšanas.', 'Automatically after submitting.') : fb === 'approve' ? tr('Manuāli pēc vadītāja atļaujas.', 'Manually after the instructor allows it.')
                : fb === 'all' ? ALL() : tr('Automātiski pēc grupas beigām vai saites termiņa beigām (ieteicams).', 'Automatically after the group ends or the link expires (recommended).'),
            note: serverNote.trim() };
    }
    const when = ms => { try { return new Date(ms).toLocaleString(tr('lv-LV', 'en-GB'), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
    const why = reason => ({ 'all-submitted': tr('visi dalībnieki iesnieguši darbus', 'all participants submitted'), deadline: tr('beidzies saites termiņš', 'the link expired'),
        'group-end': tr('vadītājs beidza nodarbību', 'the instructor ended the session'), instructor: tr('vadītāja atļauja', 'the instructor allowed it') })[reason] || '';
    // Statuses from the actual state: works received, group ended (or deadline passed), detail released, final grades pending;
    // «all» uses the server's own count (grade.status, V10).
    function status(r, { works = 0, ended = false, released = false, finalPending = 0, server = null } = {}) {
        const out = [];
        if (r.mode !== 'person' && r.fb === 'all' && server?.version >= 10) {
            if (server.released) {
                out.push(['ok', tr('Īsais kopsavilkums pieejams', 'Short summary available')]);
                out.push(['ok', tr('Detalizētais kopsavilkums pieejams', 'Detailed summary available') + (server.releasedAt ? ' · ' + when(server.releasedAt) : '') + (why(server.reason) ? ' · ' + why(server.reason) : '')]);
            } else {
                out.push(['wait', tr(`Iesnieguši ${server.submitted} no ${server.seats} dalībniekiem · atlikuši ${server.remaining}. Kopsavilkums tiks izsniegts automātiski pēc pēdējā derīgā iesnieguma.`, `${server.submitted} of ${server.seats} participants have submitted · ${server.remaining} left. The summary is given out automatically after the last valid submission.`)]);
                if (r.mode === 'codes' && server.submitted) out.push(['ok', tr('Īsais kopsavilkums pieejams', 'Short summary available')]);
            }
            if (finalPending) out.push(['warn', tr('Gala vērtējums gaida apstiprināšanu', 'Final grade awaits approval') + ' · ' + finalPending]);
            return out;
        }
        if (!works) out.push(['wait', tr('Gaida darba iesniegšanu', 'Waiting for submissions')]);
        else if (r.mode === 'person') out.push(['info', tr('Rezultātu izsniedz ar QR vai īso kodu', 'Give the result with the QR or a short code')]);
        else {
            if (r.mode === 'shared' && !ended) out.push(['wait', tr('Gaida grupas beigas', 'Waiting for the group to end')]);
            else out.push(['ok', tr('Īsais kopsavilkums pieejams', 'Short summary available')]);
            const detailOpen = r.fb === 'now' ? r.mode === 'codes' : r.fb === 'approve' ? released && (r.mode === 'codes' || ended) : ended || released && r.mode === 'codes';
            if (detailOpen) out.push(['ok', tr('Detalizētais kopsavilkums pieejams', 'Detailed summary available')]);
            else if (r.fb === 'approve' && !released) out.push(['wait', tr('Gaida vadītāja atļauju', 'Waiting for the instructor\'s permission')]);
            else if (!(r.mode === 'shared' && !ended)) out.push(['wait', tr('Detalizētais — gaida grupas beigas', 'Detailed — waiting for the group to end')]);
        }
        if (finalPending) out.push(['warn', tr('Gala vērtējums gaida apstiprināšanu', 'Final grade awaits approval') + ' · ' + finalPending]);
        return out;
    }
    // The one instructor action V9/V10 offers for this mode (or none).
    function action(r, { released = false, ended = false, server = null } = {}) {
        if (server?.released) return null;
        if (r.mode === 'codes' && r.fb !== 'now' && !released && !(['end', 'all'].includes(r.fb) && ended)) return { id: 'release', label: tr('Izsniegt detalizēto kopsavilkumu tagad', 'Give out the detailed summary now') };
        if (r.mode === 'shared' && r.fb === 'approve' && !released) return { id: 'release', label: tr('Atļaut detalizētā kopsavilkuma izsniegšanu', 'Allow the detailed summary') };
        return null;
    }
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    // Block: conditions, current status, action button (data-avail-action) and the result of the last action.
    function block(r, state = {}, result = '', heading = true) {
        const act = state.works === undefined ? null : action(r, state);
        return `${heading ? `<h3>${tr('Rezultātu pieejamība dalībniekiem', 'Results availability for participants')}</h3>` : ''}
            <dl class="avail-rows"><div><dt>${tr('Īsais kopsavilkums', 'Short summary')}</dt><dd>${esc(r.short)}<small class="muted">${tr('punkti, procenti un sasniegtais līmenis', 'points, percentage and level')}</small></dd></div>
            <div><dt>${tr('Detalizētais kopsavilkums', 'Detailed summary')}</dt><dd>${esc(r.detail)}<small class="muted">${tr('pilns atbilžu izvērtējums pa maršruta posmiem un kritērijiem: kā veidojas vērtējums, kur zaudēti punkti un kas jāpilnveido; tiek izsniegts visos režīmos — iestatījums nosaka tikai izsniegšanas brīdi', 'full assessment of answers by route stage and criterion: how the grade is formed, where points were lost and what to improve; given in every mode — the setting only decides when')}</small></dd></div>
            <div><dt>${tr('Gala vērtējums', 'Final grade')}</dt><dd>${tr('Vadītāja apstiprināts vērtējums RouteMaster «Rezultāti»; kopsavilkuma pieejamība to neapstiprina.', 'The grade the instructor approves in RouteMaster “Results”; summary availability does not approve it.')}</dd></div></dl>
            ${r.note ? `<p class="muted small">${esc(r.note)}</p>` : ''}
            ${r.fb === 'all' && state.serverVersion > 0 && state.serverVersion < 10 ? `<p class="notice bad small" data-avail-v9>${esc(tr('Serveris V' + state.serverVersion + ' neatbalsta režīmu «kad visi iesnieguši»: kopsavilkums tiks izsniegts pēc grupas beigām vai saites termiņa. Atjauniniet Apps Script uz V10.', 'Server V' + state.serverVersion + ' does not support «when everybody submitted»: the summary is given after the group ends or the link expires. Update Apps Script to V10.'))}</p>` : ''}
            ${state.works === undefined ? '' : `<div class="avail-status" role="status">${status(r, state).map(([k, s]) => `<span class="chip avail-${k}">${esc(s)}</span>`).join('')}</div>`}
            ${act ? `<div class="row mt-s"><button type="button" class="sm" data-avail-action="${act.id}">${esc(act.label)}</button>${r.mode === 'shared' ? `<small class="muted">${tr('Dalībnieki to saņems tikai pēc grupas beigām.', 'Participants get it only after the group ends.')}</small>` : ''}</div>` : ''}
            ${result ? `<p class="notice ${/^!/.test(result) ? 'bad' : 'ok'} mt-s" role="status" data-avail-result>${esc(result.replace(/^!/, ''))}</p>` : ''}`;
    }
    const confirmText = r => r.mode === 'shared'
        ? tr('Detalizētais kopsavilkums dalībniekiem kļūs pieejams pēc grupas beigām. Serveris V9 neļauj jau atļautu kopsavilkumu atkal paslēpt.', 'The detailed summary becomes available to participants after the group ends. Server V9 cannot hide an allowed summary again.')
        : tr('Dalībnieki, kuri iesnieguši darbu, varēs atvērt detalizēto kopsavilkumu tūlīt — arī pirms grupas beigām. Serveris V9 neļauj jau atvērtu kopsavilkumu atkal paslēpt.', 'Participants who submitted can open the detailed summary right away — also before the group ends. Server V9 cannot hide an opened summary again.');
    return { rules, status, action, block, confirmText, tr };
})();

// The approved final grade goes to the participant through the server (Apps Script V12 `grade.final`, inbox key, no names):
// only for remote works, repeated until the server has it. An approval that is no longer valid (the work was graded again)
// is taken back. An older server has no such action — then nothing is sent and the participant sees no approval state.
const routeFinalSync = (() => {
    const sentKey = w => 'route-suite:v1:final-sent:' + [w.activity, w.group, w.task, w.id].join(':');
    const boxOf = new Map(), asked = new Map();
    let busy = false, again = false, timer = 0;
    async function push(w, publication, percent) {
        const boxes = routeInbox.live(), first = boxOf.get(publication);
        for (const box of [...boxes].sort((a, b) => (b.id === first) - (a.id === first))) {
            const out = await routeShortcode.call({ action: 'grade.final', inbox: box.id, key: box.key, task: publication, attempt: w.id, percent,
                ...(w.detail?.receipt ? { receipt: String(w.detail.receipt).slice(0, 8) } : {}) }).catch(() => null);
            if (out?.ok) { boxOf.set(publication, box.id); return true; }
            // The participant has already sent a newer version: this approval is not for it.
            if (out?.error === 'stale') return true;
            if (!['no-result', 'not-found'].includes(out?.error)) return false;
        }
        return false;
    }
    async function run() {
        if (busy) { again = true; return; }
        if (navigator.onLine === false || !routeShortcode.url || !routeInbox.live().length) return;
        busy = true;
        try {
            const master = routeData.master(), acts = new Map((master.activities || []).map(a => [a.id, a]));
            const todo = routeData.works().filter(w => w.detail?.remote).map(w => {
                const done = acts.get(w.activity)?.finalApproval !== false ? master.final?.[[w.activity, w.group, w.task, w.id, w.revision].join(':')] : null;
                return { w, percent: done ? done.percent : null, mark: done ? w.revision + ':' + done.percent : '' };
            }).filter(({ w, mark }) => (localStorage.getItem(sentKey(w)) || '') !== mark);
            if (!todo.length || await routeShortcode.version() < 12) return;
            for (const { w, percent, mark } of todo) {
                const id = sentKey(w) + mark, publication = routeData.assignment(w.activity, w.group, w.task)?.publication;
                if (!publication || Date.now() - (asked.get(id) || 0) < 10 * 60000) continue;
                asked.set(id, Date.now());
                if (await push(w, publication, percent)) localStorage.setItem(sentKey(w), mark);
            }
        } catch { } finally { busy = false; }
        if (again) { again = false; run(); }
    }
    function start() { if (timer) return; setTimeout(run, 3000); timer = setInterval(() => { if (!document.hidden) run(); }, 60000); }
    return { start, run };
})();

// V5.13.2 RouteMaster keeps «Dalībniekam izsniegts» in step with the server by itself (Apps Script V10 `grade.status`),
// without the RouteCards group page: for shared-link works whose summary is not yet known to be open, it asks the server
// (inbox key stays on this device) whether the group ended, the link expired or everybody submitted. V9 servers have no
// grade.status — then nothing changes (RouteCards still records it). Asked at most once a minute per publication.
const routeSummarySync = (() => {
    const openKey = pub => 'route-suite:v1:summary-open:' + pub;
    const isOpen = pub => { try { return !!(localStorage.getItem(openKey(pub)) || localStorage.getItem('route-suite:v1:released:' + pub)); } catch { return true; } };
    const asked = new Map(), boxOf = new Map();
    let timer = 0, busy = false;
    async function statusOf(pub) {
        const boxes = routeInbox.live(), first = boxOf.get(pub);
        const order = first ? [boxes.find(b => b.id === first), ...boxes.filter(b => b.id !== first)].filter(Boolean) : boxes;
        for (const box of order) {
            const out = await routeShortcode.call({ action: 'grade.status', inbox: box.id, key: box.key, task: pub }).catch(() => null);
            if (out?.ok) { boxOf.set(pub, box.id); return out; }
            if (out?.error === 'unknown-action') return { old: true };
            if (out?.error === 'busy' || !out) return null;
        }
        return null;
    }
    async function run(onChange) {
        if (busy || document.hidden || navigator.onLine === false || typeof routeShortcode === 'undefined' || !routeShortcode.url) return false;
        if ((await routeShortcode.version()) < 10) return false;
        busy = true;
        let changed = false;
        try {
            const master = routeSuite.read('master') || {}, acts = new Map((master.activities || []).map(a => [a.id, a]));
            const pubs = [...new Set(routeData.works().filter(w => { const a = acts.get(w.activity); return a?.remote === true && a.access !== 'codes' && w.detail?.issued; })
                .map(w => routeData.assignment(w.activity, w.group, w.task)?.publication).filter(pub => /^[\w-]{4,60}$/.test(pub || '') && !isOpen(pub)))];
            for (const pub of pubs) {
                if (Date.now() - (asked.get(pub) || 0) < 60000) continue;
                asked.set(pub, Date.now());
                const out = await statusOf(pub);
                if (out?.old) break;
                // A shared link's short summary is open once the group ended, the link expired or everybody submitted.
                if (out?.ok && ['group-end', 'deadline', 'all-submitted'].includes(out.reason)) {
                    try { localStorage.setItem(openKey(pub), String(out.releasedAt || Date.now())); } catch { }
                    if (out.released) { try { if (!localStorage.getItem('route-suite:v1:released:' + pub)) localStorage.setItem('route-suite:v1:released:' + pub, String(out.releasedAt || Date.now())); } catch { } }
                    try { routeDev.log('I', 'Kopsavilkuma statuss no servera: ' + pub + ' · ' + out.reason); } catch { }
                    changed = true;
                }
            }
        } finally { busy = false; }
        if (changed) onChange?.();
        return changed;
    }
    function start(onChange) {
        if (timer) return;
        const tick = () => run(onChange).catch(() => { busy = false; });
        setTimeout(tick, 1500);
        timer = setInterval(tick, 60000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
    }
    return { start, run, isOpen };
})();
