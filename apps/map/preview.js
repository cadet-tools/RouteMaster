// Tikai izstrādes priekšskatījums ar izdomātiem datiem. Raksta atsevišķā sesijas glabātuvē un neaiztiek vadītāja datus.
// Izmēģinājuma datnē (`scripts/build-routemap-trial.mjs`) tas pats saglabājas pārlūkā arī pēc aizvēršanas.
// Vajag dzinēja būvi `apps/map/engine.js`; to repozitorijā neglabā (git to ignorē).
(() => {
    const trial = window.routeMapTrial;
    if (typeof mapEngine === 'undefined') { document.getElementById('main').textContent = 'Nav atrasts kartes dzinējs: apps/map/engine.js'; return; }
    const place = { 'pt-s': [56.96126261, 24.10739839], 'pt-1': [56.9620731, 24.11527777], 'pt-2': [56.95837552, 24.12990075], 'pt-3': [56.95917934, 24.13434329], 'pt-4': [56.96429547, 24.13847314], 'pt-5': [56.96161287, 24.12670532], 'pt-f': [56.95839553, 24.1089358] };
    const sample = [['pt-s', 'S', 'start', 'triangle', 'Ceļa līkums', ''], ['pt-1', 'KP1', 'control', 'circle', 'Ceļa un takas krustojums', 'RC1'], ['pt-2', 'KP2', 'control', 'circle', 'Meža stūris', 'RC2'], ['pt-3', 'KP3', 'control', 'circle', 'Takas līkums', 'RC3'], ['pt-4', 'KP4', 'control', 'circle', 'Paugura virsotne', 'RC4'], ['pt-5', 'KP5', 'control', 'circle', 'Ezera krasts', 'RC5'], ['pt-f', 'F', 'finish', 'double', 'Uzkalns', '']];
    const source = { kind: 'online', layerId: trial?.layerId || mapEngine.layers()[0].id, georef: 'georeferenced', rights: { display: 'unknown', print: 'unknown', export: 'unknown', attribution: '' } };
    const memory = new Map();
    let storage;
    try { storage = trial ? window.localStorage : window.sessionStorage; storage.setItem('route-map-preview:test', '1'); storage.removeItem('route-map-preview:test'); }
    catch { storage = { get length() { return memory.size; }, key: i => [...memory.keys()][i] ?? null, getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k) }; }
    const store = routeMapStore.create({ storage, prefix: 'route-map-preview:' });
    if (!store.list().length) {
        const demo = store.create({ name: 'Meža aplis, 6 posmi', source });
        store.save({ ...demo, points: sample.map(([id, name, role, symbol, legend, code]) => ({ id, name, role, symbol, legend, code, notes: '', pos: { space: 'wgs84', lat: place[id][0], lng: place[id][1] } })), routes: [{ id: 'rt-1', name: 'Pamata maršruts', pointIds: sample.map(p => p[0]) }] });
    }
    let lang = 'lv';
    const ui = routeMapUI.start({ root: document.getElementById('main'), model: routeMapModel, store, engine: mapEngine, assets: routeMapAssets, source, lang, simulated: true,
        handOver: envelope => { const card = routeMapHandoff.toCard(envelope); return lang === 'en' ? 'Preview: a card with ' + card.refs.length + ' legs would be created. Nothing was sent.' : 'Priekšskatījums: taptu kartīte «' + card.title + '», posmi: ' + card.refs.length + '. Nekas nav nosūtīts.'; } });
    const language = document.getElementById('language'), note = document.getElementById('preview-note');
    language.addEventListener('click', () => {
        lang = lang === 'lv' ? 'en' : 'lv';
        document.documentElement.lang = lang;
        language.textContent = lang.toUpperCase();
        language.setAttribute('aria-label', lang === 'lv' ? 'Mainīt valodu' : 'Change language');
        note.textContent = trial ? (lang === 'lv' ? 'Izmēģinājums. Kartes saglabājas tikai šajā pārlūkā, un ar RouteMaster tās nav saistītas.' : 'Trial. Maps are kept only in this browser and are not linked to RouteMaster.') : lang === 'lv' ? 'Izstrādes priekšskatījums ar izdomātiem datiem. Aizverot cilni, izmaiņas pazūd.' : 'Development preview with made-up data. Changes are lost when you close the tab.';
        ui.setLanguage(lang);
    });
})();
