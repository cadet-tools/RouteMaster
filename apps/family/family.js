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
            (!learner && localStorage.getItem('route-suite:drive:v1') ? 'Google Drive · RouteMaster' : en ? 'Data stays on your device' : 'Dati paliek tavā ierīcē') + '</span><span>' + browser + '</span>' + privacy + '</span>';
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
