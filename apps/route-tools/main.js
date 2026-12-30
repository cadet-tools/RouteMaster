// RouteTools lapa: instrumenti un kalkulatori bez aktivitātes, grupas un konta.
document.addEventListener('DOMContentLoaded', () => {
    const { t, h, icon, button, store, lang } = routeModule, root = document.getElementById('main');
    routeModule.start('RouteTools');
    if (typeof mapEngine === 'undefined') { root.append(h('p', { class: 'rtool-warn' }, t('Kartes dzinējs nav pieejams.', 'The map engine is missing.'))); return; }
    const KEY = 'tools:ui', saved = store.read(KEY), { MAP_SCALES, autoGrid, gridSteps, LIMITS } = mapEngine.scales;
    // Glabā tikai šīs ierīces skatu: virsmu, slāni, režģi, instrumentus un izvēlēto kalkulatoru. Savus failus neglabā.
    const ui = { v: 1, surface: 'sheet', layer: null, grid: 'lks92', step: null, scale: 25000, calculator: 'ground', panel: innerWidth >= 1100, kits: {}, views: {}, studio: null, ...(saved?.v === 1 ? saved : {}) };
    if (!Number.isInteger(ui.scale) || ui.scale < 100 || ui.scale > 5000000) ui.scale = 25000;
    // Režģa soli kartes mērogam iesaka dzinējs; `ui.step` ir lietotāja paša izvēle.
    const usualStep = () => autoGrid({ scale: Math.min(LIMITS.maxScale, Math.max(LIMITS.minScale, ui.scale)) }).stepM, stepNow = () => ui.step || usualStep();
    let current = null, map = null, kit = null, run = 0;
    const save = () => store.write(KEY, ui);

    const rail = h('div', { class: 'rtool-rail', id: 'rtool-rail', role: 'toolbar', 'aria-label': t('Instrumenti', 'Instruments') }), options = h('div', { class: 'rtool-options', id: 'rtool-options' }), canvas = h('div', { class: 'rtool-canvas', id: 'rtool-canvas' });
    const bar = h('div', { class: 'rtool-bar', id: 'rtool-bar' }), message = h('div', { class: 'rtool-message', hidden: true, role: 'status' });
    const calculator = h('div', { class: 'rtool-side-body' }), side = h('aside', { class: 'rtool-side', id: 'rtool-side', 'aria-label': t('Kalkulatori', 'Calculators') },
        h('div', { class: 'rm-dialog-head' }, h('h2', {}, t('Kalkulatori', 'Calculators')), h('button', { type: 'button', class: 'iconbtn ghost', 'aria-label': t('Aizvērt', 'Close'), onclick: () => panel(false) }, icon('close'))), calculator);
    root.append(h('div', { class: 'rtool' }, rail, h('div', { class: 'rtool-stage' }, bar, options, h('div', { class: 'rtool-area' }, canvas, message)), side));
    const picker = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,application/pdf', hidden: true, id: 'rtool-file', onchange: () => { const file = picker.files[0]; picker.value = ''; if (file) show('file', file); } });
    root.append(picker);

    function panel(on) { ui.panel = on; side.hidden = !on; save(); requestAnimationFrame(() => map?.resize()); }
    routeCalculators.mount(calculator, { engine: mapEngine, chosen: ui.calculator, changed: id => { ui.calculator = id; save(); } });

    const known = () => current.project.source.georef !== 'none', placed = () => !['none', 'scaled'].includes(current.project.source.georef);
    const pairs = mapEngine.simulations?.() || [];
    function shown() {
        const project = { ...current.project };
        if (current.kind === 'online' && ui.layer) project.layers = [{ id: ui.layer, visible: true, opacity: 1 }];
        if (current.kind !== 'studio' && placed()) {
            const sim = /^sim-(\d+)-(\d+)$/.exec(ui.grid);
            if (sim) {
                const pair = pairs.find(p => p.realScale === +sim[1] && p.scale === +sim[2]);
                current.near ||= mapEngine.placeToGrid(project, (map?.getView() || project.view)?.center || { space: 'image', x: project.source.widthPx / 2, y: project.source.heightPx / 2 }, 'lks92');
                if (pair) return kit ? kit.decorate({ ...project, v: Math.max(project.v, 4), grid: mapEngine.simulatedGridFor(pair, current.near) }) : { ...project, v: Math.max(project.v, 4), grid: mapEngine.simulatedGridFor(pair, current.near) };
            }
            project.grid = ui.grid === 'none' || sim ? { type: 'none' } : { type: ui.grid, stepM: stepNow() };
        }
        return kit ? kit.decorate(project) : project;
    }
    const undecorated = () => { const own = kit; kit = null; const project = shown(); kit = own; return project; };
    const metres = value => value < 1000 ? value + ' m' : routeCalc.format(value / 1000, { digits: 1, en: routeModule.english }) + ' km';
    function say(text, ...actions) { message.replaceChildren(...(text ? [h('p', {}, text), h('div', { class: 'row' }, actions)] : [])); message.hidden = !text; }
    function drop() { kit?.destroy(); map?.destroy(); kit = map = null; }

    async function show(kind, value) {
        const own = ++run;
        say(t('Atver virsmu…', 'Opening the surface…'));
        let next;
        try {
            next = kind === 'online' ? routeSurfaces.online(mapEngine, ui.layer) : kind === 'studio' ? await routeSurfaces.studio(value.id, value.version) : kind === 'file' ? await routeSurfaces.file(mapEngine, value.file || value, value.page) : await routeSurfaces.demoSheet(mapEngine, kind !== 'blank');
        } catch (error) {
            console.error(error);
            if (own !== run) return;
            say(error?.code === 'file-missing' ? t('Šīs kartes fails nav šajā ierīcē. Atveriet to RouteMap Studio.', 'The file of this map is not on this device. Open it in RouteMap Studio.') : t('Neizdevās atvērt. Izvēlieties PNG, JPG, WebP vai PDF failu.', 'It could not be opened. Choose a PNG, JPG, WebP or PDF file.'),
                h('button', { type: 'button', onclick: () => show('sheet') }, t('Atvērt demonstrācijas lapu', 'Open the demonstration sheet')));
            return;
        }
        if (own !== run) return;
        drop();
        current = { ...next, kind };
        if (kind !== 'file') { ui.surface = kind; ui.studio = kind === 'studio' ? value : null; }
        open(kind === 'file' ? null : ui.kits[key()], ui.views[key()]);
        say('');
        if (kind === 'blank' || kind === 'file' && !known()) limits();
        save();
    }
    const key = () => current.kind + (current.kind === 'studio' ? ':' + ui.studio.id : '');
    // Ja mēroga nav, lapa pasaka, kas vēl der un kas ne.
    function limits() {
        say(t('Šai lapai mērogs nav zināms. Leņķus var mērīt, bet attālumu dabā un koordinātas noteikt nevar.', 'The scale of this sheet is not known. Angles can be measured, but ground distance and coordinates cannot.'),
            typeof mapEngine.measureScale === 'function' && h('button', { type: 'button', class: 'primary', 'data-scale-it': true, onclick: scaleIt }, t('Noteikt mērogu', 'Set the scale')), h('button', { type: 'button', onclick: () => say('') }, t('Turpināt bez mēroga', 'Continue without a scale')));
    }
    async function scaleIt() {
        const { source } = current.project, lines = await mapEngine.measureScale({ source, blob: current.assets[source.assetId], lines: [], lang, theme: document.documentElement.dataset.theme });
        if (!lines) return;
        const { source: scaled } = mapEngine.calibrateScale(source, lines);
        drop(); current = { ...current, project: { ...current.project, v: Math.max(current.project.v, 5), source: scaled }, kind: 'file' };
        open(); say('');
    }
    function open(state = null, view = null) {
        const project = undecorated();
        if (view) project.view = view;
        map = mapEngine.createMap(canvas, { project, assets: current.assets, scaleBar: true, lang, mode: 'select' });
        kit = routeTools.mount({ rail, options, canvas, map, engine: mapEngine, scale: ui.scale, scaleChanged: value => { rescale(value); paintBar(); }, reader: 'auto', allowed: routeTools.ids, demo: true, saved: state, project: undecorated, refresh: () => kit && map.update({ project: shown() }),
            changed: () => { if (!kit || current.kind === 'file') return; ui.kits[key()] = kit.state(); save(); }, calculators: () => panel(side.hidden) });
        map.on('viewChanged', ({ view: at }) => { if (current.kind !== 'file') { ui.views[key()] = at; save(); } paintScale(); });
        let lost = 0; // viena trūkstoša daļa ir kartes mala; četras nozīmē, ka karte neatveras
        map.on('layerError', ({ error }) => {
            if (error?.code !== 'tile-failed') { if (error?.message) kit.notice(error.message); }
            else if (++lost === 4) kit.notice(navigator.onLine === false ? t('Nav interneta, tāpēc tiešsaistes karte neielādējas. Demonstrācijas lapa un savs fails strādā arī bez interneta.', 'There is no internet, so the online map cannot load. The demonstration sheet and your own file work offline.') : t('Kartes serveris neatbild. Izvēlieties citu karti vai mēģiniet vēlāk.', 'The map server is not responding. Choose another map or try again later.'));
        });
        paintBar();
    }
    const rescale = value => { ui.scale = value; ui.step = null; save(); map.update({ project: shown() }); kit.paint(); };
    const scaleNow = h('span', { class: 'rtool-fact', id: 'rtool-scale-now' });
    function paintScale() {
        const now = map?.getScale?.();
        scaleNow.textContent = now ? t('Ekrānā ap ', 'On screen about ') + routeTools.ratio(Number(now.toPrecision(2))) : t('Mērogs nav zināms', 'Scale not known');
    }
    function paintBar() {
        const list = routeSurfaces.studioList(), choose = (label, id, value, items, change) => h('label', { class: 'rtool-pick' }, h('span', {}, label), h('select', { id, onchange: event => change(event.target.value) }, items.map(([v, text]) => h('option', { value: v, selected: v === value }, text))));
        const where = current.kind === 'studio' ? 'studio:' + ui.studio.id + (ui.studio.version ? ':' + ui.studio.version : '') : current.kind;
        const surfaces = [['sheet', t('Demonstrācijas lapa 1:25 000', 'Demonstration sheet 1:25 000')], ['blank', t('Lapa bez mēroga', 'Sheet without a scale')], ['online', t('Tiešsaistes karte', 'Online map')],
            ...list.flatMap(item => [['studio:' + item.id, item.name], ...item.versions.map(v => ['studio:' + item.id + ':' + v.id, item.name + t(' · versija ', ' · version ') + v.number])]), ['file', t('Savs attēls vai PDF…', 'Own image or PDF…')]];
        const grids = [['none', t('Bez režģa', 'No grid')], ['lks92', 'LKS-92'], ['mgrs', 'MGRS'], ...pairs.slice(0, 40).map(p => ['sim-' + p.realScale + '-' + p.scale, t('Simulēts ', 'Simulated ') + routeTools.ratio(p.scale) + t(' kartē ', ' on a map ') + routeTools.ratio(p.realScale)])];
        const layers = mapEngine.layers().filter(layer => layer.kind === 'base');
        bar.replaceChildren(choose(t('Darba virsma', 'Surface'), 'rtool-surface', where, surfaces, value => {
            if (value === 'file') { paintBar(); picker.click(); return; }
            const [kind, id, version] = value.split(':'); show(kind, id && { id, version });
        }),
        ...(current.kind === 'online' ? [choose(t('Karte', 'Map'), 'rtool-layer', ui.layer || layers[0].id, layers.map(l => [l.id, l.title]), value => { ui.layer = value; save(); map.update({ project: shown() }); })] : []),
        ...(current.pageCount > 1 ? [choose(t('Lapa', 'Page'), 'rtool-page-no', String(current.page), Array.from({ length: current.pageCount }, (_, i) => [String(i + 1), String(i + 1)]), value => show('file', { file: current.file, page: +value }))] : []),
        ...(placed() && current.kind !== 'studio' ? [choose(t('Režģis', 'Grid'), 'rtool-grid', ui.grid, grids, value => { ui.grid = value; current.near = null; save(); map.update({ project: shown() }); kit.paint(); paintBar(); })] : []),
        ...(placed() && current.kind !== 'studio' && ['lks92', 'mgrs'].includes(ui.grid) ? [choose(t('Režģa solis', 'Grid step'), 'rtool-step', String(ui.step || ''), [['', t('Pēc mēroga: ', 'By scale: ') + metres(usualStep())], ...gridSteps(ui.scale, [ui.step]).map(step => [String(step), metres(step)])], value => { ui.step = +value || null; save(); map.update({ project: shown() }); kit.paint(); })] : []),
        // Simulētajam režģim mērogs ir jau režģa izvēlē.
        ...(known() && !(placed() && current.kind !== 'studio' && ui.grid.startsWith('sim-')) ? [choose(t('Kartes mērogs', 'Map scale'), 'rtool-scale', String(ui.scale), [...new Set([...MAP_SCALES, ui.scale])].sort((a, b) => a - b).map(s => [String(s), routeTools.ratio(s)]), value => { kit.setScale(+value); rescale(+value); paintBar(); })] : []),
        button('whole', t('Visa lapa', 'Whole sheet'), () => map.fit(), { class: 'sm', id: 'rtool-whole' }), scaleNow);
        paintScale();
    }
    new ResizeObserver(() => map?.resize()).observe(canvas);
    side.hidden = !ui.panel || innerWidth < 1100;
    // `#calc=pace` atver kalkulatoru, `#tool=compass` instrumentu: saites no ceļveža un citiem moduļiem.
    const asked = new URLSearchParams(location.hash.slice(1));
    if (asked.get('calc')) { side.hidden = false; routeCalculators.mount(calculator, { engine: mapEngine, chosen: asked.get('calc'), changed: id => { ui.calculator = id; save(); } }); }
    show(ui.surface, ui.studio).then(() => { if (!map) return; const id = asked.get('tool'); if (routeTools.ids.includes(id)) kit.show(id); });
});
