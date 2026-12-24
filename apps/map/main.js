// Īstā RouteMap lapa RouteMaster vietnē: vadītāja dati localStorage un kartītes nodošana RouteCards tajā pašā cilnē.
document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('main'), key = 'route-suite:v1:ui-language', language = document.getElementById('language');
    // Valoda ir kopīga visiem vadītāja rīkiem.
    const english = localStorage.getItem(key) === 'en';
    document.documentElement.lang = english ? 'en' : 'lv';
    language.textContent = english ? 'EN' : 'LV';
    language.setAttribute('aria-label', english ? 'Change language' : 'Mainīt valodu');
    language.addEventListener('click', () => { localStorage.setItem(key, english ? 'lv' : 'en'); location.reload(); });
    const back = document.createElement('a');
    back.className = 'map-back map-return'; back.href = '../'; back.title = english ? 'Back to RouteMaster' : 'Atpakaļ uz RouteMaster';
    back.setAttribute('aria-label', back.title); back.append(routeMapIcon('return'), 'RouteMaster');
    document.querySelector('.top').prepend(back);
    if (typeof mapEngine === 'undefined') { root.textContent = english ? 'The map engine is missing.' : 'Kartes dzinējs nav pieejams.'; return; }
    const source = { kind: 'online', layerId: mapEngine.layers().find(l => l.kind === 'base').id, georef: 'georeferenced', rights: { display: 'unknown', print: 'unknown', export: 'unknown', attribution: '' } };
    routeMapUI.start({
        root, model: routeMapModel, store: routeMapStore.create({ storage: localStorage }), engine: mapEngine, assets: routeMapAssets, source, home: '../', lang: english ? 'en' : 'lv',
        handOver(envelope) {
            const nonce = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
            sessionStorage.setItem('route-suite:v1:map-handoff:' + nonce, JSON.stringify({ expires: Date.now() + 60000, envelope }));
            location.href = '../routecards/?map=' + nonce;
        }
    });
});
