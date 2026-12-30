// Īstā RouteMap lapa RouteMaster vietnē: vadītāja dati localStorage un kartītes nodošana RouteCards tajā pašā cilnē.
document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('main'), key = 'route-suite:v1:ui-language', language = document.getElementById('language');
    // Valoda ir kopīga visiem vadītāja rīkiem.
    const english = localStorage.getItem(key) === 'en';
    document.documentElement.lang = english ? 'en' : 'lv';
    language.textContent = english ? 'EN' : 'LV';
    language.setAttribute('aria-label', english ? 'Change language' : 'Mainīt valodu');
    language.addEventListener('click', () => { localStorage.setItem(key, english ? 'lv' : 'en'); location.reload(); });
    // RouteMaster atver RouteMap konkrētai grupai: ?activity=<id>&group=<id>. Vaicājums paliek visu laiku, jo RouteMap pārvietojas aiz #.
    const params = new URLSearchParams(location.search), asked = params.has('activity') || params.has('group');
    const context = asked && typeof routeSuite !== 'undefined' ? routeSuite.context(params) : null, // RouteGo atver karti labošanai no savas distances: ?go=<distance>. Atpakaļceļš ved uz to pašu distanci.
        course = /^[\w-]{1,100}$/.test(params.get('go') || '') ? params.get('go') : '', courses = '../routego/' + (context ? '?' + new URLSearchParams(context) : ''),
        home = course ? courses + '#' + course : context ? '../#activities/' + context.activity + '/' + context.group : '../';
    const named = (list, id) => routeSuite.read('master')[list]?.find(x => x.id === id)?.name || '';
    const group = context ? { activity: named('activities', context.activity), group: named('groups', context.group) } : null;
    const fresh = params.has('new');
    if (fresh) { params.delete('new'); history.replaceState(null, '', location.pathname + (params.size ? '?' + params : '') + location.hash); }
    const back = document.createElement('a');
    back.className = 'map-back map-return'; back.href = home; back.title = course ? english ? 'Back to the course in RouteGo' : 'Atpakaļ uz distanci RouteGo' : english ? 'Back to RouteMaster' : 'Atpakaļ uz RouteMaster';
    back.setAttribute('aria-label', back.title); back.append(routeMapIcon('return'), course ? 'RouteGo' : 'RouteMaster');
    document.querySelector('.top').prepend(back);
    // Tā pati kājene, kas pārējiem Route rīkiem; tekstu būvē no apps/family/family.js.
    const ua = navigator.userAgent, browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : english ? 'Unknown browser' : 'Pārlūks nav noteikts';
    const foot = document.createElement('footer');
    foot.className = 'foot'; foot.id = 'foot';
    foot.innerHTML = routeMapFooter.footer('RouteMap V' + routeMapFooter.version, english, browser, '<a href="../#about">' + (english ? 'About' : 'Par rīku') + '</a><a class="privacy-trigger" href="../#privacy">' + (english ? 'Privacy policy' : 'Privātuma politika') + '</a>');
    root.after(foot);
    if (typeof mapEngine === 'undefined') { root.textContent = english ? 'The map engine is missing.' : 'Kartes dzinējs nav pieejams.'; return; }
    const source = { kind: 'online', layerId: mapEngine.layers().find(l => l.kind === 'base').id, georef: 'georeferenced', rights: { display: 'unknown', print: 'unknown', export: 'unknown', attribution: '' } };
    routeMapUI.start({
        root, model: routeMapModel, store: routeMapStore.create({ storage: localStorage }), engine: mapEngine, assets: routeMapAssets, source, home, group, groupLost: asked && !context, openNew: fresh, courseLink: (project, route) => courses + '#new/' + project + (route ? '/' + route : ''), lang: english ? 'en' : 'lv',
        handOver(envelope) {
            const nonce = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
            sessionStorage.setItem('route-suite:v1:map-handoff:' + nonce, JSON.stringify({ expires: Date.now() + 60000, envelope }));
            location.href = '../routecards/?' + new URLSearchParams({ map: nonce, ...context });
        }
    });
});
