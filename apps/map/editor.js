// RouteMap kartes redaktors: karte, punkti, slāņi, režģis un aprēķinātie posmi. Karti zīmē un aprēķinus veic dzinējs
// (`engine`); šeit ir tikai projekta izmaiņas un paneļi. Dzinējs projektu nekad nemaina pats.
const routeMapEdits = (() => {
    const SYMBOLS = { start: 'triangle', control: 'circle', finish: 'double' };
    const MAX_ROUTE = 61;
    const uniqueId = (list, prefix) => { let n = list.length + 1; while (list.some(x => x.id === prefix + n)) n++; return prefix + n; };
    function nextName(points) {
        if (!points.length) return 'S';
        const used = new Set(points.map(p => p.name));
        let n = 1;
        while (used.has('KP' + n)) n++;
        return 'KP' + n;
    }
    // Visas funkcijas maina iedoto melnraksta kopiju un atgriež jaunā elementa id, ja tāds rodas.
    function addPoint(d, pos, routeId) {
        const id = uniqueId(d.points, 'pt-'), role = d.points.length ? 'control' : 'start';
        d.points.push({ id, name: nextName(d.points), role, symbol: SYMBOLS[role], legend: '', code: '', notes: '', pos });
        if (routeId !== undefined) {
            let route = d.routes.find(r => r.id === routeId);
            if (!route) { addRoute(d, 'Maršruts'); route = d.routes.at(-1); }
            const last = d.points.find(p => p.id === route.pointIds.at(-1));
            if (route.pointIds.length < MAX_ROUTE) route.pointIds.splice(route.pointIds.length - (last?.role === 'finish' && route.pointIds.length > 1 ? 1 : 0), 0, id);
        }
        return id;
    }
    const point = (d, id) => d.points.find(p => p.id === id);
    function movePoint(d, id, pos) { point(d, id).pos = pos; }
    function setRole(d, id, role) { Object.assign(point(d, id), { role, symbol: SYMBOLS[role] }); }
    function removePoint(d, id) {
        d.points = d.points.filter(p => p.id !== id);
        for (const list of [d.routes, d.groups]) for (const item of list) item.pointIds = item.pointIds.filter(x => x !== id);
        for (const profile of d.printProfiles) if (Array.isArray(profile.points?.ids)) profile.points.ids = profile.points.ids.filter(x => x !== id);
    }
    function addRoute(d, name, pointIds = []) {
        const id = uniqueId(d.routes, 'rt-');
        d.routes.push({ id, name, pointIds });
        return id;
    }
    function removeRoute(d, id) {
        d.routes = d.routes.filter(r => r.id !== id);
        for (const profile of d.printProfiles) if (Array.isArray(profile.routes?.ids)) profile.routes.ids = profile.routes.ids.filter(x => x !== id);
    }
    function setBase(d, layerId) {
        const old = d.source.layerId, overlays = d.layers.filter(l => l.id !== old && l.id !== layerId);
        d.source.layerId = layerId;
        d.layers = [{ id: layerId, visible: true, opacity: 1 }, ...overlays];
    }
    function setOverlay(d, layerId, on) {
        d.layers = d.layers.filter(l => l.id !== layerId);
        if (on) d.layers.push({ id: layerId, visible: true, opacity: 1 });
    }
    return { addPoint, movePoint, setRole, removePoint, addRoute, removeRoute, setBase, setOverlay };
})();

const routeMapEditor = (() => {
    const STEPS = [100, 200, 500, 1000, 2000, 5000, 10000];
    // ctx: { h, t, button, field, edit, commit, undo, canUndo, say, explain, engine, assets, project(), route(), readOnly() }
    function open(ctx) {
        const { h, t, button, field, edit, commit, say, engine } = ctx, edits = routeMapEdits;
        const p = () => ctx.project(), readOnly = ctx.readOnly();
        let mode = 'select', selected = null, inRoute = true, map = null, closed = false;
        const canvas = h('div', { class: 'map-canvas', role: 'application', 'aria-label': t('Karte', 'Map') });
        const tools = h('div', { class: 'row map-tools' }), readout = h('p', { class: 'map-readout mono' }, '\u00a0');
        const list = h('div', { class: 'map-side-list' }), form = h('div', {}), legs = h('div', {}), setup = h('details', { class: 'card map-setup' });

        const km = n => n.toLocaleString('lv-LV');
        function setMode(next) { mode = next; canvas.classList.toggle('adding', mode === 'add'); map?.update({ mode }); paintTools(); }
        function select(id) { selected = id; map?.update({ selectedId: id }); paintList(); paintForm(); }
        function sync() {
            if (selected && !p().points.some(x => x.id === selected)) { selected = null; paintForm(); }
            map?.update({ project: p(), selectedId: selected });
            paintTools(); paintList(); paintLegs(); paintReadout();
        }
        function change(work) { const ok = commit(work); if (ok) sync(); return ok; }

        function paintTools() {
            tools.replaceChildren(...(readOnly ? [] : [
                h('div', { class: 'seg', role: 'group', 'aria-label': t('Kartes režīms', 'Map mode') },
                    button(t('Izvēlēties', 'Select'), () => setMode('select'), mode === 'select' ? 'on' : '', { 'aria-pressed': String(mode === 'select') }),
                    button(t('Likt punktus', 'Place points'), () => setMode('add'), mode === 'add' ? 'on' : '', { 'aria-pressed': String(mode === 'add') })),
                button(t('Atsaukt', 'Undo'), () => { if (ctx.undo()) { sync(); paintForm(); paintSetup(); } }, '', { disabled: !ctx.canUndo() })]),
                button(t('Rādīt visu', 'Show all'), () => map?.fit(), '', { disabled: !p().points.length }));
        }
        function paintList() {
            const order = ctx.route()?.pointIds || [];
            list.replaceChildren(h('h2', {}, t('Punkti', 'Points') + ' (' + p().points.length + ')'), p().points.length
                ? h('ul', { class: 'map-picks' }, p().points.map(x => h('li', {}, button([h('b', {}, x.name), h('span', { class: 'muted' }, order.includes(x.id) ? x.legend : t('nav maršrutā', 'not in the route'))], () => select(x.id), x.id === selected ? 'on' : '', { 'aria-pressed': String(x.id === selected) }))))
                : h('p', { class: 'muted' }, readOnly ? t('Kartē nav punktu.', 'The map has no points.') : t('Izvēlies «Likt punktus» un klikšķini kartē.', 'Choose “Place points” and click the map.')));
        }
        function paintForm() {
            const i = p().points.findIndex(x => x.id === selected);
            if (i < 0) { form.replaceChildren(); return; }
            const at = x => x.points.find(y => y.id === selected) || {};
            const roles = [['start', t('Starts', 'Start')], ['control', t('Kontrolpunkts', 'Control')], ['finish', t('Finišs', 'Finish')]];
            const text = (label, key, maxlength, extra) => field(label, edit({ type: 'text', maxlength, ...extra }, x => at(x)[key] ?? '', (d, v) => { at(d)[key] = v; }));
            form.replaceChildren(h('div', { class: 'card map-form' }, h('div', { class: 'row' }, h('h2', {}, t('Izvēlētais punkts', 'Selected point')), h('span', { class: 'spacer' }), button('×', () => select(null), 'iconbtn ghost', { 'aria-label': t('Aizvērt', 'Close') })),
                h('div', { class: 'map-pair' }, text(t('Nosaukums', 'Name'), 'name', 10, { named: 'point' }), field(t('Veids', 'Type'), edit({ options: roles }, x => at(x).role, (d, v) => edits.setRole(d, selected, v)))),
                text(t('Leģenda', 'Description'), 'legend', 120), text(t('Marķējums dabā', 'Marking on site'), 'code', 20), text(t('Piezīmes vadītājam', 'Notes for the instructor'), 'notes', 200),
                !readOnly && button(t('Izņemt punktu', 'Remove point'), () => { const id = selected; if (change(d => edits.removePoint(d, id))) { paintForm(); say(t('Punkts izņemts. To var atsaukt.', 'Point removed. You can undo this.')); } }, 'sm danger')));
        }
        function paintLegs() {
            const route = ctx.route(), names = Object.fromEntries(p().points.map(x => [x.id, x.name]));
            let body;
            if (!route || route.pointIds.length < 2) body = h('p', { class: 'muted' }, t('Posmi parādīsies, kad maršrutā būs vismaz divi punkti.', 'Legs appear once the route has two points.'));
            else {
                try {
                    const m = engine.measureRoute(p(), route.id), total = m.legs.reduce((sum, l) => sum + l.distance, 0);
                    body = [h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, t('Posms', 'Leg')), h('th', {}, t('Leņķis', 'Bearing')), h('th', {}, t('Attālums', 'Distance')))),
                        h('tbody', {}, m.legs.map((l, i) => h('tr', {}, h('th', { scope: 'row' }, names[route.pointIds[i]] + ' → ' + names[route.pointIds[i + 1]]), h('td', { class: 'mono' }, (Math.round(l.angle * 10) / 10 % 360).toFixed(1).replace('.', ',') + '°'), h('td', { class: 'mono' }, km(Math.round(l.distance)) + ' m'))))),
                        h('p', { class: 'muted map-gap' }, t('Kopā ', 'Total ') + km(Math.round(total)) + ' m. ' + t('Leņķi ir no LKS-92 režģa ziemeļiem.', 'Bearings are from LKS-92 grid north.'))];
                } catch (e) { if (!e.code) throw e; body = h('p', { class: 'muted' }, ctx.explain(e)); }
            }
            legs.replaceChildren(h('div', { class: 'card' }, h('h2', {}, route ? route.name : t('Maršruts', 'Route')), ...[body].flat()));
        }
        function paintReadout() {
            const x = p().points.find(y => y.id === selected);
            if (!x) { readout.textContent = '\u00a0'; return; }
            if (x.pos.space !== 'wgs84') { readout.textContent = x.name + ' · ' + t('karte nav kalibrēta', 'the map is not calibrated'); return; }
            const g = engine.toGrid(x.pos, 'lks92');
            readout.textContent = x.name + ' · LKS-92 X ' + km(Math.floor(g.e)) + ' Y ' + km(Math.floor(g.n));
        }
        function paintSetup() {
            const layers = engine.layers(), online = p().source.kind === 'online', geo = p().source.georef !== 'none', wasOpen = setup.open;
            const choose = (label, value, options, set) => { const s = h('select', { disabled: readOnly, onchange: () => { if (!change(d => set(d, s.value))) paintSetup(); } }, options.map(([v, x]) => h('option', { value: v, selected: String(v) === String(value) }, x))); return field(label, s); };
            const known = layers.filter(l => l.kind === 'base').map(l => [l.id, l.title]);
            if (online && !known.some(([id]) => id === p().source.layerId)) known.unshift([p().source.layerId, t('Nepieejams slānis', 'Unavailable layer')]);
            setup.replaceChildren(...[h('summary', {}, t('Kartes slāņi un režģis', 'Map layers and grid')), h('div', { class: 'map-rules' },
                online && choose(t('Pamatkarte', 'Base map'), p().source.layerId, known, (d, v) => edits.setBase(d, v)),
                geo && choose(t('Režģis', 'Grid'), p().grid.type, [['none', t('Bez režģa', 'No grid')], ['lks92', 'LKS-92']], (d, v) => { d.grid = v === 'none' ? { type: v } : { type: v, stepM: d.grid.stepM || 1000 }; if (v === 'none') d.participantView.grid = false; setTimeout(paintSetup); }),
                engine.gridStep && geo && p().grid.type !== 'none' && choose(t('Režģa solis', 'Grid step'), p().grid.stepM, [...new Set([...STEPS, p().grid.stepM])].sort((a, b) => a - b).map(s => [s, km(s) + ' m']), (d, v) => { d.grid.stepM = +v; })),
                online && layers.some(l => l.kind === 'overlay') && h('div', { class: 'map-checks' }, layers.filter(l => l.kind === 'overlay').map(l => { const box = h('input', { type: 'checkbox', disabled: readOnly, checked: p().layers.some(x => x.id === l.id && x.visible), onchange: () => { if (!change(d => edits.setOverlay(d, l.id, box.checked))) box.checked = !box.checked; } }); return h('label', {}, box, l.title); })),
                !readOnly && h('div', { class: 'map-checks' }, (() => { const box = h('input', { type: 'checkbox', checked: inRoute, onchange: () => { inRoute = box.checked; } }); return h('label', {}, box, t('Jaunus punktus pievienot maršrutam', 'Add new points to the route')); })()),
                !geo && h('p', { class: 'muted map-gap' }, t('Karte nav kalibrēta. Punktus var likt un drukāt, bet koordinātas, leņķi un attālumi nav pieejami.', 'The map is not calibrated. Points can be placed and printed, but coordinates, bearings and distances are not available.'))].filter(Boolean));
            setup.open = wasOpen;
        }
        // Karti veido tikai tad, kad tās vieta jau ir lapā un tai ir izmērs.
        async function mount() {
            let assets = {};
            if (p().source.kind !== 'online') {
                const blob = await ctx.assets.get(p().source.assetId);
                if (closed) return;
                if (!blob) { canvas.replaceChildren(h('div', { class: 'map-lost' }, h('p', {}, t('Kartes fails šajā ierīcē nav atrasts: ', 'The map file is not on this device: ') + p().source.fileName), h('p', { class: 'muted' }, t('Punkti un maršruts ir saglabāti.', 'Points and the route are kept.')), ctx.relink && button(t('Pievienot failu vēlreiz', 'Attach the file again'), ctx.relink, 'primary'))); return; }
                assets = { [p().source.assetId]: blob };
            }
            map = engine.createMap(canvas, { project: p(), mode, selectedId: null, readOnly, assets });
            map.on('click', ({ pos }) => {
                if (readOnly || mode !== 'add') { if (selected) select(null); return; }
                let id;
                if (change(d => { id = edits.addPoint(d, pos, inRoute ? ctx.route()?.id ?? null : undefined); })) select(id);
            });
            map.on('pointMoved', ({ id, pos }) => { if (readOnly || !change(d => edits.movePoint(d, id, pos))) map.update({ project: p() }); else select(id); });
            map.on('pointSelected', ({ id }) => select(id));
            map.on('viewChanged', ({ view }) => { if (!readOnly) ctx.saveView(view); });
            map.on('layerError', ({ layerId }) => say(t('Daļa kartes neielādējās: ', 'Part of the map did not load: ') + (engine.layers().find(l => l.id === layerId)?.title || layerId), true));
        }
        paintTools(); paintList(); paintLegs(); paintReadout(); paintSetup();
        requestAnimationFrame(() => { if (!closed) mount().catch(e => { console.error(e); if (!closed) say(t('Karti neizdevās parādīt.', 'The map could not be shown.'), true); }); });
        return {
            node: h('div', { class: 'map-editor' }, h('div', { class: 'map-main' }, tools, canvas, readout, setup), h('div', { class: 'map-side' }, form, h('div', { class: 'card' }, list), legs)),
            sync, close() { closed = true; map?.destroy(); map = null; }
        };
    }
    return { open };
})();
if (typeof module !== 'undefined') module.exports = { routeMapEdits, routeMapEditor };
