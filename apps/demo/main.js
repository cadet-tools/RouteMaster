// RouteDemo: vadītāja tāfele. Pati tāfele ir Virtual Compass V2 būve rāmī `board/` (docs/ROUTEDEMO-ROUTETOOLS.md); šī lapa tai dod
// Studio kartes, savus failus, kalkulatorus, mācību tēmas, valodu, tēmu un ceļvedi, un pēc pārlādes atver to pašu karti.
document.addEventListener('DOMContentLoaded', async () => {
    const { t, h, icon, button, store } = routeModule, root = document.getElementById('main'), actions = document.getElementById('rdemo-actions');
    routeModule.start('RouteDemo');
    const KEY = 'demo:ui', saved = store.read(KEY), SIZES = [.8, 1, 1.25, 1.5, 1.75, 2, 2.5];
    // map: { kind: 'sheet' } | { kind: 'studio', id, version } | { kind: 'file', page } | null; `online` ir tiešsaistes karte virs tās.
    const ui = { v: 1, map: { kind: 'sheet' }, online: false, calculator: 'ground', ...(saved?.v === 1 ? saved : {}) };
    const save = () => store.write(KEY, ui);
    // Ja iestatījumi ir izdzēsti (RouteMaster «Dzēst datus»), aiziet arī atvērtais fails.
    if (!saved) await routeDemoFile.clear();
    save();

    let board = null, noteTimer = 0;
    const note = h('div', { class: 'rm-note', role: 'status', hidden: true });
    function say(text, ms = 6000) { note.textContent = text; note.hidden = !text; clearTimeout(noteTimer); if (text) noteTimer = setTimeout(() => { note.hidden = true; }, ms); }

    // ---------- Tāfele ----------
    const shared = /[#&]karte=/.test(location.hash);
    window.routeDemoHost = {
        theme: () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
        topicUrl: id => new URL('../learning/?embed=1&topic=' + id, location.href).href,
        pageUrl: () => location.href.split(/[?#]/)[0],
        help: () => typeof routeGuide !== 'undefined' && routeGuide?.open(),
        ready: async next => {
            board = next;
            board.on('map', now => { ui.online = now.mode === 'online'; save(); });
            board.on('file', async now => {
                ui.map = now ? { kind: 'file', page: now.page } : null; save();
                if (!now) await routeDemoFile.clear();
                else if (!await routeDemoFile.put(now.file)) say(t('Šajā ierīcē failam nepietiek vietas. Pēc lapas pārlādes karte būs jāatver vēlreiz.', 'There is not enough space for the file on this device. Open the map again after the page reloads.'));
            });
            paintSize();
            await restore();
            root.dataset.ready = '';
        }
    };
    const frame = h('iframe', { id: 'rdemo-board', title: t('Tāfele', 'Board'), allow: 'fullscreen; camera; clipboard-write', src: 'board/index.html' + (shared ? location.hash : '') });

    async function show(map, options = {}) {
        if (map.kind === 'file') {
            const file = map.file || await routeDemoFile.get();
            if (!file) throw Error('file-missing');
            return board.openFile(file, { page: map.page || 1, ...options });
        }
        const { project, assets } = map.kind === 'studio' ? await routeSurfaces.studio(map.id, map.version) : await routeSurfaces.demoSheet(mapEngine, true);
        return board.openProject(project, Object.fromEntries(Object.entries(assets)), options);
    }
    async function restore() {
        if (shared) return; // saite ir svarīgāka par iepriekšējo reizi
        const online = ui.online;
        try { if (ui.map) await show(ui.map, { restore: !!saved }); }
        catch (error) { console.warn(error); ui.map = null; say(t('Iepriekšējā karte šajā ierīcē vairs nav pieejama.', 'The previous map is no longer available on this device.')); }
        if (online) board.showOnline(true);
        ui.online = online; save();
    }
    async function choose(map, options) {
        dialog.close();
        try {
            await show(map, options);
            if (map.kind === 'file') await routeDemoFile.put(map.file); else await routeDemoFile.clear();
            const { file, ...kept } = map; ui.map = kept; save();
            frame.focus();
        } catch (error) {
            console.warn(error);
            say(error?.code === 'file-missing' ? t('Šīs kartes fails nav šajā ierīcē. Atver to RouteMap Studio.', 'The file of this map is not on this device. Open it in RouteMap Studio.') : t('Karti neizdevās atvērt.', 'The map could not be opened.'), 9000);
        }
    }

    // ---------- Kartes izvēle ----------
    const list = h('div', { class: 'rdemo-maps' }), search = h('input', { type: 'search', id: 'rdemo-search', placeholder: t('Meklēt pēc nosaukuma', 'Search by name'), 'aria-label': t('Meklēt karti', 'Search maps'), oninput: () => paintMaps() });
    const picker = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,application/pdf', hidden: true, id: 'rdemo-file', onchange: () => { const file = picker.files[0]; picker.value = ''; if (file) choose({ kind: 'file', file, page: 1 }); } });
    const dialog = h('dialog', { class: 'rm-dialog', 'aria-labelledby': 'rdemo-maps-title', onclick: event => { if (event.target === dialog) dialog.close(); } },
        h('div', { class: 'rm-dialog-head' }, h('h2', { id: 'rdemo-maps-title' }, t('Atvērt karti tāfelē', 'Open a map on the board')), h('button', { type: 'button', class: 'iconbtn ghost', 'aria-label': t('Aizvērt', 'Close'), onclick: () => dialog.close() }, icon('close'))),
        h('div', { class: 'rdemo-quick' }, button('map', t('Demonstrācijas lapa', 'Demonstration sheet'), () => choose({ kind: 'sheet' })), button('whole', t('Savs attēls vai PDF', 'Own image or PDF'), () => picker.click())), picker,
        h('h3', {}, t('Kartes no RouteMap Studio', 'Maps from RouteMap Studio')),
        h('p', { class: 'muted' }, t('Tāfelē atveras kartes kopija: RouteMap Studio karte nemainās. «Ar punktiem» aizstāj punktus, kas šai kartei tāfelē jau ir.', 'The board opens a copy: the map in RouteMap Studio does not change. “With points” replaces the points this map already has on the board.')), search, list);
    const about = ({ kind, scaled, points }) => [kind === 'online' ? t('tiešsaistes karte', 'online map') : scaled === 'calibrated' ? t('kalibrēta', 'calibrated') : scaled === 'scaled' ? t('zināms mērogs', 'known scale') : t('bez mēroga', 'no scale'), points ? t('punkti: ', 'points: ') + points : ''].filter(Boolean).join(' · ');
    function row(item, version = null) {
        const open = points => choose({ kind: 'studio', id: item.id, version: version?.id || null }, { points }), count = (version || item).points;
        return h('li', {}, h('div', {}, h('b', {}, item.name + (version ? t(' · versija ', ' · version ') + version.number : '')), h('small', {}, about({ ...item, ...version }))),
            h('div', { class: 'row' }, count > 0 && button('', t('Ar punktiem', 'With points'), () => open(true), { class: 'sm primary' }), button('', count > 0 ? t('Tikai karti', 'Map only') : t('Atvērt', 'Open'), () => open(false), { class: 'sm' + (count > 0 ? '' : ' primary') })));
    }
    const plain = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    function paintMaps() {
        const all = routeSurfaces.studioList(), found = all.filter(item => plain(item.name).includes(plain(search.value.trim())));
        search.hidden = all.length < 6;
        list.replaceChildren(!all.length ? h('p', {}, t('Šajā ierīcē RouteMap Studio karšu vēl nav. ', 'There are no RouteMap Studio maps on this device yet. '), h('a', { href: '../routemap/' }, t('Atvērt RouteMap Studio', 'Open RouteMap Studio')))
            : !found.length ? h('p', {}, t('Nekas netika atrasts.', 'Nothing was found.'))
                : h('ul', {}, found.flatMap(item => [row(item), ...item.versions.map(version => row(item, version))])));
    }

    // ---------- Kalkulatori un izmērs ----------
    const calculator = h('div', { class: 'rtool-side-body' }), side = h('aside', { class: 'rtool-side rdemo-side', id: 'rdemo-side', hidden: true, 'aria-label': t('Kalkulatori', 'Calculators') },
        h('div', { class: 'rm-dialog-head' }, h('h2', {}, t('Kalkulatori', 'Calculators')), h('button', { type: 'button', class: 'iconbtn ghost', 'aria-label': t('Aizvērt', 'Close'), onclick: () => calculators(false) }, icon('close'))), calculator);
    const calcButton = button('calculator', t('Kalkulatori', 'Calculators'), () => calculators(side.hidden), { id: 'rdemo-calc', 'aria-expanded': 'false', 'aria-controls': 'rdemo-side' });
    function calculators(on) { side.hidden = !on; calcButton.setAttribute('aria-expanded', String(on)); if (!on) calcButton.focus(); }
    routeCalculators.mount(calculator, { engine: mapEngine, chosen: ui.calculator, changed: id => { ui.calculator = id; save(); } });

    const sizeText = h('output', { class: 'rdemo-size-now', id: 'rdemo-size' });
    new ResizeObserver(() => board && requestAnimationFrame(paintSize)).observe(frame); // šaurākā logā izmērs mainās pats
    function paintSize() { sizeText.textContent = Math.round(board.uiScale() * 100) + '%'; }
    function size(step) {
        if (!board) return;
        const now = board.uiScale(), next = step > 0 ? SIZES.find(s => s > now + .01) : SIZES.findLast(s => s < now - .01);
        if (next) board.setUiScale(next);
        paintSize();
    }
    const small = (sign, label, step) => h('button', { type: 'button', class: 'iconbtn ghost', title: label, 'aria-label': label, onclick: () => size(step) }, sign);
    actions.append(button('map', t('Kartes', 'Maps'), () => { search.value = ''; paintMaps(); dialog.showModal(); }, { id: 'rdemo-maps' }), calcButton,
        h('div', { class: 'rdemo-size', role: 'group', 'aria-label': t('Pogu un tekstu izmērs', 'Size of buttons and text') }, small('−', t('Mazākas pogas', 'Smaller buttons'), -1), sizeText, small('+', t('Lielākas pogas', 'Larger buttons'), 1)));

    root.append(h('div', { class: 'rdemo' }, frame, side), note, dialog);
    new MutationObserver(() => board?.setTheme(window.routeDemoHost.theme())).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    // Mācību tēmas ir atsevišķa lapa ar savu krātuvi. To sagatavo jau tagad, lai tāfelē tēmas atvērtos arī bez interneta.
    navigator.serviceWorker?.ready.then(() => navigator.serviceWorker.register('../learning/sw.js')).catch(() => { });
    // `#topic=scale` atver mācību tēmu: saites no ceļveža.
    const topic = new URLSearchParams(location.hash.slice(1)).get('topic');
    if (topic) { const wait = setInterval(() => { if (!('ready' in root.dataset)) return; clearInterval(wait); board.openTopic(topic); }, 100); }
});
