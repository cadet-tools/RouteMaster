// RouteMap kartes redaktors: karte, punkti, slāņi, režģis un aprēķinātie posmi. Karti zīmē un aprēķinus veic dzinējs
// (`engine`); šeit ir tikai projekta izmaiņas un paneļi. Dzinējs projektu nekad nemaina pats.
const routeMapEdits = (() => {
    const SYMBOLS = { start: 'triangle', control: 'circle', finish: 'double' };
    const MAX_ROUTE = 61;
    const uniqueId = (list, prefix) => { let n = list.length + 1; while (list.some(x => x.id === prefix + n)) n++; return prefix + n; };
    const nextRole = points => points.length ? 'control' : 'start';
    function nextName(points, role = nextRole(points)) {
        const used = new Set(points.map(p => p.name)), letter = { start: 'S', finish: 'F' }[role];
        let n = 1;
        if (letter) { while (used.has(letter + (n > 1 ? n : ''))) n++; return letter + (n > 1 ? n : ''); }
        while (used.has('KP' + n)) n++;
        return 'KP' + n;
    }
    // Visas funkcijas maina iedoto melnraksta kopiju un atgriež jaunā elementa id, ja tāds rodas.
    // `role` null: pirmais punkts ir starts, pārējie kontrolpunkti.
    function addPoint(d, pos, routeId, role = null) {
        const id = uniqueId(d.points, 'pt-');
        role ||= nextRole(d.points);
        d.points.push({ id, name: nextName(d.points, role), role, symbol: SYMBOLS[role], legend: '', code: '', notes: '', pos });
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
    // Vadītāja izvēlētu simbolu veida maiņa nepārraksta; veida paša simbols mainās līdzi.
    function setRole(d, id, role) { const x = point(d, id); if (x.symbol === SYMBOLS[x.role]) x.symbol = SYMBOLS[role]; x.role = role; }
    function addGroup(d, name, pointIds = []) {
        const id = uniqueId(d.groups, 'gr-');
        d.groups.push({ id, name, pointIds });
        return id;
    }
    function inGroup(d, groupId, id, on) {
        const g = d.groups.find(x => x.id === groupId);
        g.pointIds = g.pointIds.filter(x => x !== id);
        if (on) g.pointIds.push(id);
    }
    const ENGLISH = { circle: 'Circle', square: 'Square', diamond: 'Diamond', triangle: 'Triangle', cross: 'Cross', double: 'Double circle' };
    // Izvēles saraksts; nezināms simbols no cita faila paliek izvēlēts.
    function symbolOptions(engine, english, now) {
        const list = engine.symbols.map(s => [s.id, english && ENGLISH[s.id] || s.name]);
        return list.some(([id]) => id === now) ? list : [[now, now], ...list];
    }
    // Nosaukumi pēc maršruta secības kā Virtual Compass V2: S, KP1…, F vai burti. Punktus ārpus maršruta nosauc pēc tam.
    const letters = n => { let s = ''; for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
    function rename(d, order, { style = 'numbers', prefix = 'KP' } = {}) {
        const ids = [...new Set([...order, ...d.points.map(p => p.id)])], count = { start: 0, control: 0, finish: 0 };
        for (const id of ids) {
            const p = point(d, id), n = ++count[p.role];
            p.name = p.role === 'control' ? prefix + (style === 'letters' ? letters(n) : n) : { start: 'S', finish: 'F' }[p.role] + (n > 1 ? n : '');
        }
    }
    function removePoint(d, id) {
        delete d.look?.points[id];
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
    // Savā kartē simulētais režģis jau ir iedrukāts: to nezīmē, bet visus skaitļus rēķina pēc tā. `real` ir īstā vieta, kur krustojas līnijas `as`.
    function setPrinted(d, { realScale, scale }, real, as) {
        d.grid = { type: 'none', simulation: { realScale, scale, anchor: { e: Math.round(real.e), n: Math.round(real.n) }, as: { ...as } } };
        d.participantView.grid = false;
        for (const x of d.printProfiles) { x.grid = { type: 'none' }; x.frame.coordinates = false; if (x.extent.mode === 'fixed') x.extent.scale = realScale; }
    }
    // Simulētais mācību režģis: `corner` ir īstā LKS-92 vieta, no kuras uz austrumiem un ziemeļiem sākas izdomātie numuri.
    const START = { e: 10000, n: 20000 };
    function setSimulation(d, pair, corner) {
        if (!pair) { d.grid = d.grid.type === 'none' ? { type: 'none' } : { type: 'lks92', stepM: 1000 }; return; }
        const { realScale, scale, stepM } = pair, down = v => Number.isInteger(stepM) ? Math.floor(v / stepM) * stepM : Math.floor(v); // krustpunkts vienmēr ir veselos metros
        d.grid = { type: 'lks92', stepM, simulation: { realScale, scale, anchor: { e: down(corner.e), n: down(corner.n) }, as: { ...START } } };
        d.participantView.grid = true;
    }
    return { SYMBOLS, setSimulation, setPrinted, MAX_ROUTE, nextRole, nextName, rename, addPoint, movePoint, setRole, addGroup, inGroup, symbolOptions, removePoint, addRoute, removeRoute, setBase, setOverlay };
})();

// Vienas krāsas līniju ikonas, zīmētas 24 × 24 laukumā.
const routeMapIcon = (() => {
    const PATHS = {
        sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19', moon: 'M20 14.500A8.500 8.500 0 119.500 4a7 7 0 0010.500 10.500z',
        replace: 'M4 8h13l-3-3M20 16H7l3 3',
        select: 'M5 3l6 17 2.5-7L20 10.500z', add: 'M12 21s-7-6.200-7-11.500a7 7 0 0114 0C19 14.800 12 21 12 21zM12 6.500v6M9 9.500h6', calibrate: 'M12 3v18M3 12h18M12 7a5 5 0 100 10 5 5 0 000-10z', zone: 'M5 8l8-4 7 6-3 9-10 1z', undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 016 6', fit: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', full: 'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7',
        layers: 'M12 3l9 5-9 5-9-5zM3 12.500l9 5 9-5M3 17l9 5 9-5', grid: 'M4 9h16M4 15h16M9 4v16M15 4v16', crop: 'M7 2v15h15M2 7h15v15', search: 'M10.500 4a6.500 6.500 0 100 13 6.500 6.500 0 000-13zM15.500 15.500L21 21', find: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 8a4 4 0 100 8 4 4 0 000-8z', route: 'M6 19a2 2 0 100-4 2 2 0 000 4zM18 9a2 2 0 100-4 2 2 0 000 4zM8 17h7a3 3 0 000-6H9a3 3 0 010-6h7', scale: 'M3 15.500L15.500 3 21 8.500 8.500 21zM7 11.500l2 2M10 8.500l3 3M13 5.500l2 2', panel: 'M4 5h16v14H4zM14.500 5v14', close: 'M6 6l12 12M18 6L6 18', back: 'M15 5l-7 7 7 7', return: 'M19 12H5M11 6l-6 6 6 6', table: 'M4 5h16v14H4zM4 10h16M10 10v9', style: 'M4 20c3 0 4-1.500 4-3.500a2.500 2.500 0 015 0C13 19 10 21 4 20zM12 14L20 4l1 1-7 11', link: 'M5 19l5-9 4 5 5-10'
    };
    return name => { const box = document.createElement('span'); box.className = 'icon'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + PATHS[name] + '"/></svg>'; return box; };
})();

// Studijas karte: rīkjosla, meklētājs, slāņi un režģis uz kartes, kontekstuāls panelis. Viena karte paliek atvērta
// darba režīmos «Karte», «Maršruts» un «Noformējums»; mainās tikai paneļa saturs.
const routeMapEditor = (() => {
    const scaleNumber = v => +String(v).replace(/^\s*1\s*:/, '').replace(/\s/g, '');
    const SCALES = [5000, 10000, 25000, 50000, 75000, 100000];
    // Uzdevuma mērogs: ctx.taskScale(), ctx.taskScales(), ctx.setTaskScale(n); izdotas versijas skatā to nav.
    // ctx: { h, t, button, field, edit, commit, undo, canUndo, say, explain, engine, assets, tab, go, routePanel, project(), route(), readOnly() }
    let panel = null, styleTarget = 'all', marksState = null; // panelis paliek, kā atstāts, arī pārejot starp režīmiem
    function open(ctx) {
        const { h, t, button, field, edit, commit, say, engine } = ctx, edits = routeMapEdits, icon = routeMapIcon;
        const p = () => ctx.project(), readOnly = ctx.readOnly();
        let view = ctx.tab, mode = 'select', byHand = false, panelBefore = false, selected = null, inRoute = true, cross = null, gridBox = null, cropBox = null, cropBack = false, map = null, closed = false, pairs = [], target = 10, mounted = '', draft = null, clicked = 0, role = null, popup = '', placed = 0, under = null, spotAt = null, busyPath = '', markDraft = null, markName = '', markId = null;
        panel ??= innerWidth > 900;
        const marks = routeMapMarks, marking = () => !!engine.cartography && view === 'symbols';
        marksState ??= marks.fresh();
        const markView = () => ({ overlayEdit: marking() && mode === 'select' && !readOnly, overlaySelected: markId, overlayDraft: markDraft, ...(ctx.taskScale && { overlayScale: ctx.taskScale() }) });
        const sourceKey = () => { const { gridArea, mapCrop, ...tie } = p().source.calibration || {}; return JSON.stringify([p().source.assetId, p().source.page, p().source.georef, tie]); };
        const canvas = h('div', { class: 'map-canvas', role: 'application', 'aria-label': t('Karte', 'Map') });
        const tools = h('div', { class: 'studio-rail', role: 'toolbar', 'aria-label': t('Kartes rīki', 'Map tools') }), readout = h('p', { class: 'map-readout mono' }), scale = h('p', { class: 'studio-task' }), mark = h('p', { class: 'map-sim studio-sim', hidden: true });
        const hint = h('div', { class: 'studio-hint', role: 'status', hidden: true }), quick = h('div', { class: 'studio-quick' }), pop = h('div', { class: 'studio-pop', hidden: true }), search = h('form', { class: 'studio-search', role: 'search' });
        const side = h('div', { class: 'studio-panel map-side' }), title = h('h2', {}), body = h('div', { class: 'studio-panel-body' });
        const km = n => n.toLocaleString('lv-LV'), whole = v => engine.wholeMetres ? engine.wholeMetres(v) : Math.floor(v); // nogriež kā MGRS, visos moduļos vienādi
        const geo = () => routeMapModel.placed(p().source), scaled = () => p().source.georef === 'scaled', online = () => p().source.kind === 'online';

        function setMode(next) {
            if (next === 'calibrate' && mode !== next) { selected = null; byHand = !engine.matchCalibration; const c = p().source.calibration, extras = engine.calibrationExtras?.(c); target = extras?.targetM ?? 10; pairs = rowsOf({ pairs: c?.pairs || [], ...extras }, String); }
            if (next === 'add' && mode !== next) { placed = 0; role = null; }
            if (next !== 'select' && popup) { popup = ''; paintQuick(); } // atvērts logs aizsegtu vietu, kur klikšķināt
            // Izvēles kartīte paneli paslēpj tikai uz laiku.
            const chose = choosing();
            mode = next;
            if (chose && !choosing()) togglePanel(panelBefore);
            else if (!chose && choosing()) panelBefore = panel;
            cross = null;
            gridBox = next === 'gridarea' ? engine.gridAreaOf(p().source) || wholeMap() : null;
            cropBox = next === 'mapcrop' ? engine.mapCropOf(p().source) || cropBox || wholeMap() : null;
            if (['gridarea', 'mapcrop'].includes(next) && innerWidth <= 900) togglePanel(false);
            if (next !== 'mark') markDraft = null;
            draft = next === 'zone' ? { type: draft?.type || 'restricted', points: [] } : null;
            if (next === 'calibrate') togglePanel(!choosing());
            // Telefonā panelis aizsedz karti, tāpēc zīmējot zonu tas pazūd.
            if (['zone', 'mark'].includes(next) && innerWidth <= 900) togglePanel(false);
            canvas.classList.toggle('adding', placing());
            map?.update({ project: shown(), mode: placing() ? 'add' : 'select', selectedId: selected, zoneDraft: draft, under: underMap(), gridFrame: gridBox, cropFrame: cropBox, track: track(), ...markView() });
            paint();
        }
        const placing = () => ['add', 'zone', 'mark', 'printed'].includes(mode) || (mode === 'calibrate' && byHand);
        // Vēl nav neviena kalibrēšanas punkta: veidu izvēlas lielā kartītē kartes vidū, un panelis netraucē.
        const choosing = () => mode === 'calibrate' && !byHand && !pairs.length;
        const setDraft = next => { draft = next; map?.update({ zoneDraft: draft }); paintHint(); };
        function addCorner(pos) {
            // Dubultklikšķa pirmais klikšķis stūri jau ir ielicis, otrais zonu pabeidz.
            const again = performance.now() - clicked < 350;
            clicked = performance.now();
            if (again && draft.points.length > 2) finishZone();
            else if (!again && draft.points.length < routeMapModel.PLAN.corners) setDraft({ ...draft, points: [...draft.points, pos] });
        }
        // ---- Apzīmējumi: zīmi vai tekstu liek ar vienu klikšķi, līniju un laukumu – stūri pa stūrim.
        const markLayer = () => p().overlay?.layers.some(x => x.id === marksState.layer) ? marksState.layer : p().overlay?.layers.at(-1)?.id ?? null;
        function startMark(item, name) {
            markDraft = item; markName = name; markId = null; placed = 0;
            const kept = item; setMode('mark'); markDraft = kept;
            map?.update(markView()); paintHint();
        }
        const setMarkDraft = next => { markDraft = next; map?.update({ overlayDraft: next }); paintHint(); };
        function markAt(pos) {
            if (!markDraft.points) {
                const { points, ...item } = markDraft;
                if (change(d => marks.addItem(d, { ...item, at: pos }, markLayer(), t('Apzīmējumi', 'Symbols')))) { placed++; paintHint(); }
                return;
            }
            const again = performance.now() - clicked < 350;
            clicked = performance.now();
            if (again && marks.ready(markDraft)) finishMark();
            else if (!again && markDraft.points.length < routeMapModel.MARKS.corners) setMarkDraft({ ...markDraft, points: [...markDraft.points, pos] });
        }
        function finishMark() {
            if (!markDraft?.points || !marks.ready(markDraft)) return;
            let id;
            if (!change(d => { id = marks.addItem(d, markDraft, markLayer(), t('Apzīmējumi', 'Symbols')); })) return;
            setMode('select');
            if (innerWidth <= 900) togglePanel(true);
            selectMark(id);
        }
        function selectMark(id) { markId = id; if (id && selected) select(null); map?.update({ overlaySelected: id }); body.scrollTop = 0; paintPanel(); if (id) body.scrollTop = 0; }
        function removeMark(id) { markId = null; if (change(d => marks.removeItem(d, id))) say(t('Objekts izdzēsts. To var atsaukt.', 'Object deleted. You can undo this.')); }
        const symbolPanel = () => marks.panel({ h, t, button, field, engine, english: ctx.english(), project: p, route: ctx.route, readOnly, fixed: ctx.fixed, change, say, state: marksState, repaint: paintPanel, draft: startMark, layer: markLayer, selected: markId, select: selectMark, remove: removeMark,
            show: id => { if (innerWidth <= 900) togglePanel(false); map?.showItem?.(id); selectMark(id); },
            duplicate: x => {
                // Kopija ir nedaudz blakus, citādi to neredz
                const { id: _, layerId, ...item } = JSON.parse(JSON.stringify(x)), move = pos => pos.space === 'image' ? { ...pos, x: pos.x + p().source.widthPx / 60, y: pos.y + p().source.widthPx / 60 } : { ...pos, lat: pos.lat - .0012, lng: pos.lng + .002 };
                if (item.at) item.at = move(item.at); else item.points = item.points.map(move);
                let id; if (change(d => { id = marks.addItem(d, item, layerId, ''); })) selectMark(id);
            } });
        function finishZone() {
            const zone = draft;
            if (zone.points.length < 3) return;
            if (change(d => routeMapPlan.addZone(d, zone, t('Zona ', 'Zone ')))) setMode('select');
        }
        const rowsOf = ({ pairs = [], checks = [], excluded = [] }, text = v => String(+v.toFixed(1))) => [...pairs.map(x => [x, false, false]), ...checks.map(x => [x, true, false]), ...excluded.map(x => [x, !!x.check, true])]
            .map(([{ x, y, e, n }, check, off]) => ({ x, y, e: text(e), n: text(n), check, off }));
        // Kalibrēšanas laikā kartē redzami tikai kalibrēšanas krusti (pārbaudes punktiem trijstūri); projektā tos neraksta.
        function shown(all) {
            // Uzdevuma mērogs projekta skatā ir Studio pašas atzīme; dzinējam nodod tikai skatu.
            const { taskScale, under: below, ...seen } = p().view || {}, project = { ...p(), view: seen.center ? seen : null };
            if (mode === 'printed') return { ...project, v: project.v, grid: { type: 'none' }, routes: [], groups: [], plan: undefined, look: undefined, overlay: undefined, points: cross ? [{ id: 'cross', name: '', role: 'control', symbol: 'cross', legend: '', code: '', notes: '', pos: cross.pos }] : [] };
            // Kad ceļš ir atrasts, taisnes starp punktiem kartē rāda tikai tad, ja vadītājs tās ieslēdz; izslēgt tās var vienmēr.
            const found = foundPath()?.routeId, hidden = x => !all && !ctx.fixed && mode !== 'link' && !routeMapPath.lineShown('straight', x.id === found);
            if (mode !== 'calibrate') return project.routes.some(hidden) ? { ...project, routes: project.routes.map(x => hidden(x) ? { ...x, pointIds: [] } : x) } : project;
            const { look, plan, overlay, ...rest } = project, { simulation, ...grid } = rest.grid;
            if (scaled()) rest.source = bare();
            return { ...rest, grid, v: 1, routes: [], groups: [], points: pairs.map((x, i) => ({ id: 'cal-' + i, name: String(i + 1), role: 'control', symbol: x.check ? 'triangle' : 'cross', legend: '', code: '', notes: '', pos: { space: 'image', x: x.x, y: x.y } })) };
        }
        // Režģa krustpunktam kartes malā ir tikai kilometri: 506 un 312.
        const metres = v => /^\d{3}$/.test(v = v.replace(/\s/g, '')) ? v * 1000 : /^\d{6}([.,]\d+)?$/.test(v) ? +v.replace(',', '.') : NaN;
        const tied = () => pairs.map(x => ({ ...x, e: metres(x.e), n: metres(x.n) }));
        const bare = () => ({ ...p().source, georef: 'none', calibration: null });
        const numeric = v => Number(String(v).trim().replace(',', '.'));
        const known = x => x.e && x.n;
        // Kalibrēšanas punkti karti piesaista, pārbaudes punkti tikai parāda kļūdu, izslēgtie paliek sarakstā.
        function solve(rows) {
            const used = rows.filter(x => !x.check && !x.off), checks = rows.filter(x => x.check && !x.off), clean = ({ x, y, e, n }) => ({ x, y, e, n });
            const result = engine.calibrate(bare(), used.map(clean), { checks: checks.map(clean), excluded: rows.filter(x => x.off).map(x => ({ ...clean(x), check: !!x.check })), targetM: target });
            // Ar diviem punktiem atlikums vienmēr ir nulle, tāpēc kļūda nav zināma.
            const errors = rows.map(x => x.off ? null : x.check ? result.checkResiduals?.[checks.indexOf(x)] : result.residualM === null ? null : result.residuals[used.indexOf(x)]);
            return { ...result, errors };
        }
        const m = v => (v < 10 ? v.toFixed(1).replace('.', ctx.english() ? '.' : ',') : Math.round(v)) + ' m';
        const summary = () => body.querySelector('.map-tie-sum');
        function tieErrors() {
            const rows = tied(), cells = [...body.querySelectorAll('.map-tie-error')];
            let result = null;
            if (rows.every(known) && rows.filter(x => !x.check && !x.off).length > 1) try { result = solve(rows); } catch (e) { if (!e.code) throw e; }
            cells.forEach((cell, i) => { const v = result?.errors[i]; cell.textContent = typeof v === 'number' ? m(v) : ''; cell.classList.toggle('most', typeof v === 'number' && v > target); });
            if (!summary()) return;
            const text = result && routeMapModel.accuracy(engine, result.source, ctx.english());
            summary().hidden = !text;
            summary().dataset.state = text?.state || '';
            if (text) summary().replaceChildren(h('b', {}, text.title), h('span', {}, t('Pārbaudes punkti: ', 'Check points: ') + (text.checks || t('nav', 'none'))), h('span', {}, t('Kalibrēšanas punkti: ', 'Calibration points: ') + text.pairs));
        }
        const theme = () => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
        async function mapFile() {
            const blob = await ctx.assets.get(p().source.assetId);
            if (!blob) say(t('Kartes fails šajā ierīcē nav atrasts.', 'The map file is not on this device.'), true);
            return blob;
        }
        // Kalibrēšanas veidu var mainīt jebkurā brīdī; jau saliktie punkti pāriet līdzi, arī tie, kuriem koordinātas vēl nav.
        function setByHand(value) {
            byHand = value;
            togglePanel(true);
            canvas.classList.toggle('adding', placing());
            map?.update({ project: shown(), mode: placing() ? 'add' : 'select' });
            paintPanel(); paintHint();
        }
        async function matchOnline(method) {
            const id = p().id, blob = await mapFile();
            if (!blob) return;
            const all = tied(), rows = all.filter(known), pick = test => rows.filter(test).map(({ x, y, e, n }) => ({ x, y, e, n }));
            const found = await engine.matchCalibration({ source: bare(), blob, pairs: pick(x => !x.check && !x.off), checks: pick(x => x.check && !x.off), excluded: rows.filter(x => x.off).map(({ x, y, e, n, check }) => ({ x, y, e, n, check: !!check })), targetM: target,
                method, layerId: underNow().layerId || 'lvm-osm', manual: true, waiting: all.filter(x => !known(x)).map(({ x, y, check }) => ({ x, y, check: !!check })), lang: ctx.english() ? 'en' : 'lv', theme: theme() });
            if (!found || closed || mode !== 'calibrate' || p().id !== id) return;
            if (choosing()) togglePanel(panelBefore);
            pairs = [...rowsOf(found), ...(found.waiting || []).map(({ x, y, check }) => ({ x, y, e: '', n: '', check, off: false }))];
            target = found.targetM;
            if (found.layerId) under = { ...underNow(), layerId: found.layerId };
            if (found.next === 'coordinates') { setByHand(true); return; }
            map?.update({ project: shown() });
            paintPanel();
            if (found.pairs.length > 1) calibrate();
        }
        function calibrate() {
            const ready = tied();
            if (ready.some(x => Number.isNaN(x.e) || Number.isNaN(x.n))) { say(t('Katram punktam ieraksti pilnu LKS-92 koordinātu: 6 cipari X un 6 cipari Y. Režģa krustpunktam pietiek ar 3 un 3 cipariem.', 'Enter a full LKS-92 coordinate for every point: 6 digits for X and 6 for Y. For a grid crossing, 3 and 3 digits are enough.'), true); return; }
            let result;
            try { result = solve(ready); }
            catch (e) { if (!e.code) throw e; say(ctx.explain(e), true); return; }
            const first = !geo();
            const cut = engine.gridAreaOf?.(p().source), crop = engine.mapCropOf?.(p().source);
            if (!change(d => { d.source = cut ? engine.setGridArea(result.source, cut) : result.source; if (crop) d.source = engine.setMapCrop(d.source, crop); if (first) { d.grid = { type: 'lks92', stepM: 1000 }; d.participantView.grid = true; } })) return;
            // Uzreiz redzams, cik labi karte sakrīt: tiešsaistes karte ieslēgta, un slāņu logs ar redzamību atvērts.
            setUnder({ on: true });
            setMode('select');
            if (popup !== 'layers') openPop('layers');
            const text = routeMapModel.accuracy(engine, result.source, ctx.english());
            const detail = !text ? t('Lielākā kļūda: ', 'Largest error: ') + m(result.residualM ?? 0) : text.title + '. ' + (text.checks ? t('Pārbaudes punkti: ', 'Check points: ') + text.checks : t('Kalibrēšanas punkti: ', 'Calibration points: ') + text.pairs);
            say(t('Karte ir kalibrēta. ', 'The map is calibrated. ') + (result.residualM === null && !text?.checks ? t('Ar diviem punktiem kļūdu nevar noteikt; drošāk ir pievienot trešo un pārbaudes punktus.', 'Two points cannot show the error; a third and check points are safer.') : detail + '.'), text?.state === 'outside');
        }
        // Tikai mērogs: attālumi un druka mērogā bez koordinātām. Esošu piesaisti tas aizstāj, un to var atsaukt.
        async function scaleOnly() {
            const id = p().id, blob = await mapFile();
            if (!blob) return;
            const lines = await engine.measureScale({ source: bare(), blob, lines: p().source.calibration?.lines || [], lang: ctx.english() ? 'en' : 'lv', theme: theme() });
            if (!lines || closed || p().id !== id) return;
            let result;
            try { result = engine.calibrateScale(bare(), lines); } catch (e) { if (!e.code) throw e; say(ctx.explain(e), true); return; }
            const had = geo(), old = p();
            const done = change(d => {
                // Punkts, kas likts pēc koordinātām, paliek savā vietā attēlā.
                for (const x of d.points) if (x.pos.space !== 'image') x.pos = engine.placeToImage(old, x.pos);
                for (const x of d.plan?.zones || []) x.points = x.points.map(pos => pos.space === 'image' ? pos : engine.placeToImage(old, pos));
                for (const x of d.overlay?.items || []) if (x.at) x.at = x.at.space === 'image' ? x.at : engine.placeToImage(old, x.at); else x.points = x.points.map(pos => pos.space === 'image' ? pos : engine.placeToImage(old, pos));
                const crop = engine.mapCropOf?.(d.source);
                d.source = crop ? engine.setMapCrop(result.source, crop) : result.source; d.grid = { type: 'none' }; d.participantView.grid = false;
                for (const x of d.printProfiles) { x.grid = { type: 'none' }; x.frame.coordinates = false; x.legend.north = false; delete x.extent.center; if (x.extent.area === 'center') x.extent.area = 'route'; }
            });
            if (!done) return;
            setMode('select');
            say(t('Kartes mērogs ir noteikts. Attālumi un druka mērogā darbojas; koordinātu un režģa šai kartei nav.', 'The map scale is set. Distances and printing to scale work; this map has no coordinates or grid.') + (had ? t(' Agrākā piesaiste noņemta; to var atsaukt.', ' The earlier reference was removed; you can undo this.') : ''));
        }
        function select(id) { selected = id; if (view === 'style' && id) styleTarget = 'id:' + id; map?.update({ selectedId: id }); paintPanel(); paintReadout(); }
        const foundPath = () => { const path = !ctx.fixed && engine.placeToLatLng && routeMapPath.pathOf(p(), ctx.route()?.id); return path && geo() && routeMapPath.fresh(engine, p(), path) ? path : null; };
        // Maršrutu ietilpina skatā arī tad, ja tā taisnes ir paslēptas.
        function fitRoute(id) { map?.update({ project: shown(true) }); map?.showRoute(id); map?.update({ project: shown() }); }
        // Atrastais ceļš redzams visās Studio sadaļās; `spotAt` ir vieta, ko rāda grafiks vai pagriezienu saraksts.
        function track() {
            if (mode === 'calibrate' || mode === 'printed' || !engine.placeToLatLng) return null;
            const path = foundPath();
            return path && routeMapPath.lineShown('path') ? { line: path.line, spot: spotAt } : null;
        }
        function showSpot(at, open) {
            spotAt = at;
            if (open) { if (innerWidth <= 900) togglePanel(false); fitRoute(ctx.route().id); }
            map?.update({ track: track() });
        }
        function sync() {
            spotAt = null;
            if (selected && !p().points.some(x => x.id === selected)) selected = null;
            if (map && mounted !== sourceKey()) { map.destroy(); map = null; remount(); }
            if (markId && !marks.itemOf(p(), markId)) markId = null;
            if (map && mounted === sourceKey()) map.update({ project: shown(), selectedId: selected, track: track(), ...markView() });
            paintTools(); paintHint(); paintQuick(); paintReadout(); paintTask(); paintSearch(); panelSoon();
            if (engine.placeToLatLng) routeMapPath.follow(pathCtx());
        }
        const change = work => commit(work); // pēc saglabāšanas saskarne pati izsauc sync()
        const undo = () => { if (ctx.undo()) sync(); };

        // ---- Rīkjosla
        const tool = (name, label, run, { on, disabled } = {}) => button([icon(name), h('span', {}, label)], run, 'studio-tool tool-' + name + (on ? ' on' : ''), { disabled, ...(on !== undefined && { 'aria-pressed': String(on) }) });
        function paintTools() {
            const last = document.activeElement?.closest?.('.studio-rail') ? [...tools.querySelectorAll('button')].indexOf(document.activeElement) : -1;
            tools.replaceChildren(...[
                ...(readOnly ? [] : [
                    tool('select', t('Izvēlēties', 'Select'), () => setMode('select'), { on: mode === 'select' }),
                    tool('add', t('Likt punktus', 'Place points'), () => setMode(mode === 'add' ? 'select' : 'add'), { on: mode === 'add' }),
                    view === 'route' && tool('link', t('Savienot', 'Connect'), () => setMode(mode === 'link' ? 'select' : 'link'), { on: mode === 'link', disabled: p().points.length < 2 }),
                    engine.calibrate && !online() && tool('calibrate', t('Kalibrēt', 'Calibrate'), () => setMode(mode === 'calibrate' ? 'select' : 'calibrate'), { on: mode === 'calibrate' }),
                    canReplace() && tool('replace', t('Mainīt karti', 'Change map'), () => { if (mode !== 'select') setMode('select'); ctx.replaceMap(); }),
                    canCrop() && tool('crop', t('Apgriezt karti', 'Crop map'), () => mode === 'mapcrop' ? leaveCrop() : startCrop(), { on: mode === 'mapcrop' }),
                    h('span', { class: 'studio-rule' }), tool('undo', t('Atsaukt', 'Undo'), undo, { disabled: !ctx.canUndo() })]),
                tool('fit', t('Rādīt visu', 'Show all'), () => map?.fit(), { disabled: !p().points.length }),
                tool('route', t('Rādīt maršrutu', 'Show route'), showRoute, { disabled: !routes().length }),
                document.fullscreenEnabled && tool('full', t('Pilnekrāns', 'Full screen'), () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => say(t('Pilnekrānu neizdevās atvērt.', 'Full screen could not be opened.'), true))),
                h('span', { class: 'spacer' }), tool('panel', t('Panelis', 'Panel'), () => togglePanel(!panel), { on: panel })].filter(Boolean));
            if (last >= 0) tools.querySelectorAll('button')[last]?.focus({ preventScroll: true });
        }
        // Maršruts skatā: ja to ir vairāki, vispirms izvēlas, kuru rādīt.
        const routes = () => p().routes.filter(r => r.pointIds.length);
        function showRoute() { const list = routes(); if (list.length > 1) openPop('routes'); else fitRoute(list[0].id); }
        const routesPop = () => [h('div', { class: 'studio-routes' }, routes().map(r => button(r.name, () => { openPop('routes'); fitRoute(r.id); }, 'sm')))];
        function togglePanel(next) { panel = next; side.classList.toggle('shut', !panel); paintTools(); }

        // ---- Punktu likšana: josla uz kartes visu laiku pasaka, kas notiks un kā pabeigt
        function paintHint() {
            hint.classList.toggle('choose', choosing());
            hint.classList.toggle('printed', mode === 'printed');
            hint.classList.toggle('gridarea', mode === 'gridarea');
            if (mode === 'add') {
                const next = role || edits.nextRole(p().points), full = p().points.length >= 500;
                const pick = (key, label) => button(label, () => { role = key; paintHint(); }, next === key ? 'on' : '', { 'aria-pressed': String(next === key) });
                hint.replaceChildren(h('b', {}, placed ? t('Pievienoti: ', 'Added: ') + placed + '. ' : '', full ? t('Kartē jau ir 500 punktu.', 'The map already has 500 points.') : t('Klikšķini kartē: nākamais ir ', 'Click the map: next is ') + edits.nextName(p().points, next)),
                    h('div', { class: 'seg', role: 'group', 'aria-label': t('Nākamā punkta veids', 'Type of the next point') }, pick('start', t('Starts', 'Start')), pick('control', 'KP'), pick('finish', t('Finišs', 'Finish'))),
                    button(t('Pabeigt', 'Done'), () => setMode('select'), 'primary'));
            } else if (mode === 'mark') {
                const n = markDraft?.points?.length, line = markDraft?.type === 'line', least = line ? 2 : 3;
                hint.replaceChildren(h('b', {}, markName + ': ' + (n === undefined ? (placed ? t('ielikti ', 'placed ') + placed + '. ' : '') + t('klikšķini kartē, kur to likt.', 'click the map where it goes.') : line && !n ? t('klikšķini sākumu.', 'click the start.') : line ? t('klikšķini nākamo vietu. Punkti: ', 'click the next place. Points: ') + n + '.' : t('klikšķini laukuma stūrus. Ir ', 'click the corners of the area. Now ') + n + '.')),
                    n === undefined ? button(t('Pabeigt', 'Done'), () => { setMode('select'); if (innerWidth <= 900) togglePanel(true); }, 'primary') : button(t('Pabeigt', 'Done'), finishMark, 'primary', { disabled: n < least }),
                    ...(n === undefined ? [] : [button(t('Noņemt pēdējo', 'Remove last'), () => setMarkDraft({ ...markDraft, points: markDraft.points.slice(0, -1) }), '', { disabled: !n }), button(t('Atcelt', 'Cancel'), () => { setMode('select'); if (innerWidth <= 900) togglePanel(true); })]));
            } else if (mode === 'link') hint.replaceChildren(h('b', {}, t('Klikšķini uz punktiem tādā secībā, kādā tie jāapmeklē.', 'Click the points in the order they are visited.')), button(t('Pabeigt', 'Done'), () => setMode('select'), 'primary'));
            else if (mode === 'zone') {
                const n = draft.points.length, names = routeMapPlan.zoneNames(ctx.english());
                hint.replaceChildren(h('b', {}, t('Klikšķini zonas stūrus. ', 'Click the corners of the zone. ') + (n < 3 ? t('Vajag vismaz trīs, ir ', 'At least three are needed, now ') + n + '.' : t('Stūri: ', 'Corners: ') + n + '.')),
                    h('div', { class: 'seg', role: 'group', 'aria-label': t('Zonas veids', 'Zone type') }, routeMapModel.PLAN.types.map(key => button(names[key], () => setDraft({ ...draft, type: key }), key === draft.type ? 'on' : '', { 'aria-pressed': String(key === draft.type) }))),
                    button(t('Pabeigt', 'Done'), finishZone, 'primary', { disabled: n < 3 }), button(t('Noņemt stūri', 'Remove corner'), () => setDraft({ ...draft, points: draft.points.slice(0, -1) }), '', { disabled: !n }), button(t('Atcelt', 'Cancel'), () => setMode('select')));
            }
            else if (mode === 'printed') hint.replaceChildren(...printedHint());
            else if (mode === 'gridarea') hint.replaceChildren(h('b', {}, t('Pavelc sarkanās kastes malas līdz kartes malām. Ārpus kastes režģa nebūs.', 'Drag the sides of the red box to the edges of the map. There is no grid outside the box.')),
                button(t('Saglabāt', 'Save'), saveGridBox, 'primary'), button(t('Visa lapa', 'Whole sheet'), () => { gridBox = wholeMap(); map?.update({ gridFrame: gridBox }); }), button(t('Atcelt', 'Cancel'), () => setMode('select')));
            else if (mode === 'mapcrop') hint.replaceChildren(h('b', {}, t('Oranžā kaste: kas paliek ārpusē, to karte vairs nerādīs. Failu tas nemaina.', 'Orange box: the map will no longer show what is outside it. The file is not changed.')),
                button(t('Apgriezt', 'Crop'), saveCrop, 'primary', { name: 'crop-save' }), button(t('Atrast tukšās malas', 'Find empty edges'), findEdges), button(t('Rādīt visu karti', 'Show the whole map'), () => { cropBox = wholeMap(); map?.update({ cropFrame: cropBox }); }), button(t('Atcelt', 'Cancel'), () => leaveCrop()));
            else if (choosing()) hint.replaceChildren(...chooser());
            else if (mode === 'calibrate' && !byHand) hint.replaceChildren(h('b', {}, t('Punktu pievieno, izvēloties veidu panelī.', 'To add a point, choose a method in the panel.')), button(t('Atcelt', 'Cancel'), () => setMode('select')));
            else if (mode === 'calibrate') hint.replaceChildren(h('b', {}, t('Klikšķini vietās, kurām zini koordinātu.', 'Click places whose coordinates you know.')), button(t('Atcelt', 'Cancel'), () => setMode('select')));
            else if (!p().points.length && !readOnly && !marking()) {
                // Tikko ielikta karte: vispirms piesaiste, bet punktus var likt arī bez tās.
                const loose = !!engine.calibrate && !geo() && !scaled();
                hint.replaceChildren(...[h('b', {}, loose ? t('Karte vēl nav kalibrēta.', 'The map is not calibrated yet.') : t('Kartē vēl nav punktu.', 'The map has no points yet.')), loose && button(t('Kalibrēt karti', 'Calibrate the map'), () => setMode('calibrate'), 'primary'), button(t('Sākt likt punktus', 'Start placing points'), () => setMode('add'), loose ? '' : 'primary')].filter(Boolean));
            }
            else { hint.hidden = true; return; }
            hint.hidden = false;
        }

        // ---- Slāņi un režģis uz kartes
        function openPop(name) { popup = popup === name ? '' : name; if (popup && innerWidth <= 900 && panel) togglePanel(false); /* telefonā abiem reizē vietas nav */ paintQuick(); if (popup) pop.querySelector('input,select,button')?.focus({ preventScroll: true }); }
        function paintQuick() {
            const badge = ownGrid() ? t('iedrukāts', 'printed') : p().grid.simulation ? t('simulēts', 'simulated') : { none: t('izsl.', 'off'), lks92: 'LKS-92', mgrs: 'MGRS' }[p().grid.type], b = (name, label) => button([icon(name), h('span', {}, label)], () => openPop(name), popup === name ? 'on' : '', { 'aria-expanded': String(popup === name), 'aria-haspopup': 'true' });
            quick.replaceChildren(...[(online() || canUnder() || canReplace()) && b('layers', t('Slāņi', 'Layers')), geo() && b('grid', t('Režģis: ', 'Grid: ') + badge),
                near() && button([icon('scale'), h('span', {}, t('Skata mērogs', 'View scale')), h('b', {}, '1:' + km(near()))], () => openPop('scale'), 'quick-scale' + (popup === 'scale' ? ' on' : ''), { 'aria-expanded': String(popup === 'scale'), 'aria-haspopup': 'true' })].filter(Boolean));
            paintPop();
        }
        function paintPop() {
            const views = { routes: [t('Kuru maršrutu rādīt?', 'Which route to show?'), routesPop], layers: [t('Kartes slāņi', 'Map layers'), online() ? layersPop : underPop], grid: [t('Režģis', 'Grid'), gridPop], scale: [t('Kartes skata mērogs', 'Map view scale'), scalePop] };
            const at = [...pop.querySelectorAll('button,input,select')].indexOf(document.activeElement);
            pop.hidden = !popup;
            pop.replaceChildren(...(popup ? [h('div', { class: 'row' }, h('h2', {}, views[popup][0]), h('span', { class: 'spacer' }), button(icon('close'), () => openPop(popup), 'iconbtn ghost', { 'aria-label': t('Aizvērt', 'Close') })), ...views[popup][1]()] : []).filter(Boolean));
            if (at >= 0) pop.querySelectorAll('button,input,select')[at]?.focus({ preventScroll: true });
        }
        // Tiešsaistes karte zem savas kalibrētas kartes: tikai skats Studio, tāpēc to glabā kopā ar skatu un redakciju neveido.
        const canUnder = () => !online() && geo() && !!engine.matchCalibration;
        const canReplace = () => !online() && !readOnly && !!ctx.replaceMap;
        const underNow = () => ({ on: false, opacity: 1, ...(under ||= p().view?.under) });
        const underMap = () => { const u = underNow(); return canUnder() && u.on && mode !== 'calibrate' && u.layerId ? { layers: [{ id: u.layerId, opacity: 1 }], opacity: u.opacity } : null; };
        function setUnder(change) {
            under = { ...underNow(), layerId: underNow().layerId || 'lvm-osm', ...change };
            if (!readOnly) ctx.saveUnder?.(under);
            map?.update({ under: underMap() });
        }
        function underPop() {
            const u = underNow(), shade = h('output', {}, Math.round(u.opacity * 100) + ' %');
            const mine = [h('p', { class: 'muted map-mine' }, t('Mana karte: ', 'My map: ') + p().source.fileName), canReplace() && button(t('Nomainīt karti', 'Change the map'), () => { openPop(''); ctx.replaceMap(); }, 'sm'), cropButton()];
            if (!canUnder()) return [...mine, h('p', { class: 'muted' }, t('Tiešsaistes karti zem savas varēs ieslēgt pēc kalibrēšanas.', 'The online map can go under yours once it is calibrated.'))];
            return [...mine, h('label', { class: 'sim-switch' }, h('input', { type: 'checkbox', name: 'map-under', checked: u.on, onchange: e => { setUnder({ on: e.target.checked }); paintPop(); } }), h('b', {}, t('Rādīt tiešsaistes karti', 'Show the online map'))),
                !u.on && h('p', { class: 'muted' }, t('Tā būs zem tavas kartes, precīzi savā vietā.', 'It goes under your map, exactly in place.')),
                u.on && h('label', { class: 'look-slider' }, h('span', {}, t('Savas kartes redzamība', 'Your map visibility'), h('span', { class: 'spacer' }), shade), h('input', { type: 'range', name: 'under-opacity', min: 0, max: 1, step: .05, value: u.opacity, oninput: e => { setUnder({ opacity: +e.target.value }); shade.textContent = Math.round(e.target.value * 100) + ' %'; } })),
                !readOnly && !ownGrid() && engine.simulations && h('div', { class: 'scale-task' }, h('p', {}, t('Vai tavā kartē jau ir iedrukāts mācību režģis?', 'Does your map already have a training grid printed on it?')), button(t('Izslēgt īstās koordinātas', 'Turn off real coordinates'), () => setMode('printed'), 'sm')),
                u.on && h('div', { class: 'pop-list', role: 'radiogroup', 'aria-label': t('Tiešsaistes karte', 'Online map') }, engine.layers().filter(l => l.kind === 'base').map(l => h('label', {}, h('input', { type: 'radio', name: 'map-under-base', value: l.id, checked: l.id === u.layerId, onchange: () => setUnder({ layerId: l.id }) }), l.title))),
                u.on && h('p', { class: 'muted' }, t('To redzi tikai tu Studio. Dalībnieka kartē un drukā ir tikai tava karte.', 'Only you see it, in Studio. The participant map and prints have only your map.'))];
        }
        // Režģa laukums savā kartē: režģis, īstais vai simulētais, neiet pāri kartes malām ne ekrānā, ne drukā.
        const canCut = () => !online() && geo() && !readOnly && p().grid.type !== 'none' && !!engine.setGridArea;
        const wholeMap = () => ({ x: 0, y: 0, w: p().source.widthPx, h: p().source.heightPx });
        function startGridBox() {
            if (popup) openPop('');
            setMode('gridarea');
            // Visām malām jābūt satveramām: ne zem meklētāja, ne zem šīs joslas.
            const box = canvas.getBoundingClientRect(), bar = hint.getBoundingClientRect(), over = search.getBoundingClientRect();
            map?.resize?.();
            map?.fitMap?.({ top: Math.max(0, over.bottom - box.top), bottom: Math.max(0, box.bottom - bar.top) });
        }
        function saveGridBox() {
            const box = gridBox;
            if (!change(d => { d.source = engine.setGridArea(d.source, box); })) return;
            setMode('select');
            say(engine.gridAreaOf(p().source) ? t('Režģis kartē tagad ir tikai kastē. Drukā tas iet līdz lapas rāmim; to maina «Druka» → «Režģis ir».', 'On the map the grid now stays inside the box. In print it reaches the page frame; change that under “Print” → “The grid is”.') : t('Režģis iet līdz lapas malām.', 'The grid reaches the edges of the sheet.'));
        }
        // Pašas kartes apgriešana: cita kaste un cits iestatījums nekā režģim. Režģa laukums no tā nemainās, un otrādi.
        const canCrop = () => !online() && (geo() || scaled()) && !readOnly && !!engine.setMapCrop;
        async function findEdges() {
            const blob = await ctx.assets.get(p().source.assetId), found = blob && await routeMapCrop.find(engine, blob, p().source).catch(e => { console.error(e); return null; });
            if (closed || mode !== 'mapcrop') return;
            if (!found) { say(t('Tukšas malas nav atrastas. Pavelc kasti ar roku.', 'No empty edges found. Drag the box by hand.')); return; }
            cropBox = found; map?.update({ cropFrame: found });
            say(t('Kaste ir ap karti. Ja vajag, pavelc malas.', 'The box is around the map. Drag the sides if needed.'));
        }
        function startCrop(back = false) {
            if (popup) openPop('');
            cropBack = back === true;
            const had = engine.mapCropOf(p().source);
            setMode('mapcrop');
            const box = canvas.getBoundingClientRect(), bar = hint.getBoundingClientRect(), over = search.getBoundingClientRect();
            map?.resize?.();
            map?.fitMap?.({ top: Math.max(0, over.bottom - box.top), bottom: Math.max(0, box.bottom - bar.top) });
            if (!had) findEdges();
        }
        function leaveCrop() {
            const back = cropBack;
            cropBack = false;
            setMode('select');
            if (back) location.hash = '#' + p().id + '/print'; else map?.fitMap?.();
        }
        function saveCrop() {
            const box = cropBox, out = p().points.filter(x => x.pos.space === 'image' && (x.pos.x < box.x || x.pos.y < box.y || x.pos.x > box.x + box.w || x.pos.y > box.y + box.h)).map(x => x.name);
            if (out.length) { say(t('Ārpus kastes būtu punkti: ', 'These points would be outside the box: ') + out.join(', ') + t('. Pavelc malu tālāk.', '. Move the side further out.'), true); return; }
            if (!change(d => { d.source = engine.setMapCrop(d.source, box); })) return;
            const cropped = !!engine.mapCropOf(p().source);
            if (cropBack) routeMapCrop.done(p().id);
            leaveCrop();
            say(cropped ? t('Karte ir apgriezta šeit, drukā un dalībniekam. Pilno karti vari atjaunot jebkurā brīdī.', 'The map is cropped here, in print and for participants. You can bring the whole map back at any time.') : t('Redzama visa karte.', 'The whole map is shown.'));
        }
        const cropButton = () => canCrop() && button(engine.mapCropOf(p().source) ? t('Mainīt kartes apgriezumu', 'Change the map crop') : t('Apgriezt karti', 'Crop the map'), () => startCrop(), 'sm', { name: 'crop-map' });
        const cutBox = () => canCut() && h('div', { class: 'scale-task' }, h('p', {}, h('b', {}, t('Vai režģis iet pāri kartes malām?', 'Does the grid run past the map edges?'))), button(engine.gridAreaOf(p().source) ? t('Mainīt režģa laukumu', 'Change the grid area') : t('Nogriezt lieko režģi', 'Trim the grid'), startGridBox, 'sm'));
        // Savā kartē iedrukāts simulēts režģis: dzinējs neko nezīmē virsū, un īstās koordinātas Studio nerāda.
        const ownGrid = () => !online() && p().grid.type === 'none' && !!sim();
        const crossPair = () => cross.pair || sim() || engine.simulations()[0];
        function printedHint() {
            const cancel = button(t('Atcelt', 'Cancel'), () => setMode('select'));
            if (!cross) return [h('b', {}, t('Pietuvini un klikšķini uz vienas tavā kartē iedrukātā režģa krustpunkta.', 'Zoom in and click one crossing of the grid printed on your map.')), cancel];
            const box = key => h('input', { type: 'text', inputmode: 'numeric', maxlength: 3, value: cross[key], name: 'cross-' + key, oninput: e => { cross[key] = e.target.value; }, onkeydown: e => { if (e.key === 'Enter') finishPrinted(); } });
            return [h('b', {}, t('Kādi numuri ir šīm līnijām kartē?', 'What numbers do these lines have on the map?')), field(t('X numurs', 'X number'), box('e')), field(t('Y numurs', 'Y number'), box('n')), pairScales(crossPair(), x => { cross.pair = x; paintHint(); }), button(t('Pabeigt', 'Done'), finishPrinted, 'primary'), cancel];
        }
        function finishPrinted() {
            const [e, n] = [cross.e, cross.n].map(v => /^\d{1,3}$/.test(v.trim()) ? +v * 1000 : NaN), pair = crossPair();
            if (!(e >= 0 && n >= 0)) { say(t('Ieraksti abu līniju numurus, kā tie ir kartē, piemēram, 25 un 41.', 'Enter the numbers of both lines as on the map, such as 25 and 41.'), true); return; }
            const real = engine.placeToGrid(p(), cross.pos, 'lks92');
            if (!change(d => edits.setPrinted(d, pair, real, { e, n }))) return;
            setMode('select');
            say(t('Īstās koordinātas ir izslēgtas. Punktus rēķina pēc tavas kartes numuriem; pārbaudi, ieliekot punktu uz cita krustpunkta.', 'Real coordinates are off. Points use the numbers on your map; check by placing a point on another crossing.'));
        }
        const radio = (name, value, label, on, set) => { const box = h('input', { type: 'radio', name, value, checked: on, disabled: readOnly, onchange: () => { if (!change(d => set(d))) paintQuick(); } }); return h('label', {}, box, label); };
        function layersPop() {
            const layers = engine.layers(), base = layers.filter(l => l.kind === 'base').map(l => [l.id, l.title]), now = p().source.layerId;
            if (!base.some(([id]) => id === now)) base.unshift([now, t('Nepieejams slānis', 'Unavailable layer')]);
            const overlays = layers.filter(l => l.kind === 'overlay'), shade = p().layers.find(l => l.id === now)?.opacity ?? 1;
            return [h('div', { class: 'pop-list', role: 'radiogroup', 'aria-label': t('Pamatkarte', 'Base map') }, base.map(([id, name]) => { const x = radio('map-base', id, name, id === now, d => edits.setBase(d, id)); if (sim() && id !== now && printed(id)) x.firstChild.disabled = true; return x; })),
                sim() && base.some(([id]) => printed(id)) && h('p', { class: 'muted' }, t('Kartes ar iedrukātu īsto režģi nevar izvēlēties, kamēr ir ieslēgts simulētais režģis.', 'Maps with a printed real grid cannot be chosen while the simulated grid is on.')),
                printedGrid(),
                overlays.length > 0 && h('h3', {}, t('Papildslāņi', 'Overlays')),
                overlays.length > 0 && h('div', { class: 'pop-list' }, overlays.map(l => { const box = h('input', { type: 'checkbox', disabled: readOnly, checked: p().layers.some(x => x.id === l.id && x.visible), onchange: () => { if (!change(d => edits.setOverlay(d, l.id, box.checked))) box.checked = !box.checked; } }); return h('label', {}, box, l.title); })),
                h('label', { class: 'look-slider' }, h('span', {}, t('Pamatkartes košums', 'Base map strength')), h('input', { type: 'range', min: .3, max: 1, step: .1, value: shade, disabled: readOnly, onchange: e => { const v = +e.target.value; change(d => { for (const l of d.layers) if (l.id === d.source.layerId) l.opacity = v; }); } }))];
        }
        // Dažu pamatkaršu attēlā režģis ir iedrukāts: to nevar izslēgt, un ar citu izvēlēto režģi redzami divi.
        function printedGrid() {
            const type = p().grid.type, note = online() && engine.printedGridNote?.(p().source.layerId, type);
            return note && h('p', { class: 'map-warn' }, !ctx.english() ? note : type === 'mgrs' ? 'This map has an LKS-92 kilometre grid printed in its image, so two grids are visible and they do not match. Maps without a printed grid: LVM OSM or Ortofoto.'
                : 'This map has an LKS-92 kilometre grid printed in its image and it cannot be switched off. Maps without a printed grid: LVM OSM or Ortofoto.');
        }
        const sim = () => p().grid.simulation, printed = id => engine.hasPrintedGrid ? engine.hasPrintedGrid(id) : !!engine.printedGridNote?.(id, 'mgrs');
        // Abi mērogi atsevišķi: kādā drukā karti un kā kādu to lieto uzdevumā. Dzinējs zina, kuri pāri iespējami.
        function pairScales(s, set) {
            // Der jebkurš īstais mērogs, kas ir lielāks par uzdevuma mērogu. Nomainot īsto, uzdevuma mērogs paliek, ja vien tas joprojām der.
            const { MAP_SCALES } = engine.scales, usual = [25000, 50000, 100000], scales = (from, now) => [...new Set([...MAP_SCALES.filter(from), now])].sort((a, b) => a - b);
            const use = (realScale, scale) => { const made = engine.scales.trainingGrid({ realScale, scale }); if (made.ok) set(made.pair); return made.ok; };
            const above = real => real < s.scale ? s.scale : usual.find(x => x > real) || MAP_SCALES.find(x => x > real);
            const own = (title, text, now, done) => ctx.ask({ title, text, value: String(now), ok: t('Lietot', 'Use'), run: v => { const n = scaleNumber(v); if (!done(n)) throw Error(t('Ieraksti veselu skaitli no 1000 līdz 1 000 000. Uzdevuma mēroga skaitlim jābūt lielākam par īstā mēroga skaitli.', 'Enter a whole number from 1000 to 1,000,000. The task scale number must be larger than the real scale number.')); } });
            const pick = (name, label, list, now, done, title, text) => field(label, h('select', { name, disabled: readOnly, onchange: e => { if (e.target.value !== 'own') { done(+e.target.value); return; } e.target.value = now; own(title, text, now, done); } }, list.map(v => h('option', { value: v, selected: v === now }, '1:' + km(v))), h('option', { value: 'own' }, t('Savs mērogs…', 'Custom scale…'))));
            return h('div', { class: 'sim-start' }, pick('sim-real', t('Īstais mērogs', 'Real scale'), scales(x => x < 1e6, s.realScale), s.realScale, v => !!above(v) && use(v, above(v)), t('Īstais mērogs 1:', 'Real scale 1:'), t('Mērogs, kādā karti drukā un mēra dabā.', 'The scale at which the map is printed and matches the ground.')),
                pick('sim-scale', t('Uzdevumā kā', 'In the task as'), scales(x => x > s.realScale, s.scale), s.scale, v => use(s.realScale, v), t('Uzdevumā kā 1:', 'In the task as 1:'), t('Mērogs, kādā karti lasa uzdevumā.', 'The scale at which the map is read in the task.')));
        }
        // Numuri sākas no teritorijas dienvidrietumu stūra: punktiem, ja tie ir, citādi no kartes vidus.
        function corner() {
            const places = p().points.map(x => lks(x)), view = map?.getView?.()?.center;
            if (!places.length) places.push(...(online() ? [engine.toGrid({ lat: view.lat, lng: view.lng }, 'lks92')] : p().source.calibration?.pairs || [lks({ pos: { space: 'image', x: 0, y: p().source.heightPx } })]));
            return { e: Math.min(...places.map(x => x.e)), n: Math.min(...places.map(x => x.n)) };
        }
        const outside = () => p().points.some(x => { const { e, n } = engine.placeToSimulated(p(), x.pos); return Math.min(e, n) < 0 || Math.max(e, n) >= 1e6; });
        // Izslēgts pēc noklusējuma. Īstie dati projektā nemainās; mainās tikai režģa numuri un kartītes skaitļi.
        function simulationBox() {
            const pairs = engine.simulations?.() || [], s = sim(), blocked = !s && online() && printed(p().source.layerId);
            if (!s && !pairs.length) return null;
            const text = s && routeMapModel.simulationText(s, ctx.english());
            const box = h('input', { type: 'checkbox', name: 'map-simulation', checked: !!s, disabled: readOnly || blocked, onchange: () => { const on = box.checked, from = on && corner(); if (!change(d => edits.setSimulation(d, on ? pairs[0] : null, from))) box.checked = !on; } });
            // Numurs ir uz režģa līnijas. Līdz 5.19.508 izvēlētam 1:50 000 režģim līnija ir katrs otrais kilometrs, 1:100 000 katrs piektais.
            const pair = s && pairs.find(x => x.scale === s.scale && x.realScale === s.realScale), lines = s && (p().grid.stepM || pair?.stepM), every = Math.max(1, Math.round(lines ? lines * s.scale / s.realScale / 1000 : 1));
            const start = (key, label) => field(label, h('input', { type: 'number', name: 'sim-' + key, min: 0, max: 99, step: every, value: s.as[key] / 1000, disabled: readOnly, onchange: e => {
                const v = +e.target.value;
                if (!e.target.value || !Number.isInteger(v) || v < 0 || v > 99) { say(t('Numuram jābūt no 0 līdz 99.', 'The number must be from 0 to 99.'), true); e.target.value = s.as[key] / 1000; return; }
                if (v % every) { say(t('Šajā mērogā režģa līnijas ir ik pēc ', 'At this scale the grid lines are every ') + every + t(' km, tāpēc numuram jādalās ar ', ' km, so the number must be a multiple of ') + every + '.', true); e.target.value = s.as[key] / 1000; return; }
                change(d => { d.grid.simulation.as[key] = v * 1000; });
            } }));
            return h('div', { class: 'scale-task sim-box' }, h('label', { class: 'sim-switch' }, box, h('b', {}, t('Simulēts mācību režģis', 'Simulated training grid'))),
                blocked && h('p', { class: 'muted' }, t('Šīs kartes attēlā ir iedrukāts īstais režģis, tāpēc simulēto ieslēgt nevar. Izvēlies karti bez iedrukāta režģa, piemēram, LVM OSM vai Ortofoto.', 'This map has a real grid printed in its image, so the simulated one cannot be turned on. Choose a map without a printed grid, such as LVM OSM or Ortofoto.')),
                !s && !blocked && h('p', { class: 'muted' }, t('Mācībām nelielā teritorijā: karte ir ', 'For training in a small area: the map is ') + '1:' + km(pairs[0].realScale) + t(', bet režģis, koordinātas un attālumi uzdevumā ir kā ', ', but the grid, coordinates and distances in the task are as on ') + '1:' + km(pairs[0].scale) + '.'),
                s && [pairScales(s, x => { const from = corner(); change(d => { const { as } = d.grid.simulation; edits.setSimulation(d, x, from); const step = engine.scales.taskStep(x.stepM, x); if (Object.values(as).every(v => v % step === 0)) d.grid.simulation.as = as; }); }),
                    h('p', {}, text.note + '. ' + text.real + '.'),
                    h('div', { class: 'sim-start' }, start('e', t('Sākuma numurs X', 'First number X')), start('n', t('Sākuma numurs Y', 'First number Y'))),
                    outside() && h('div', { class: 'map-warn' }, t('Kāds punkts ir ārpus simulētajiem numuriem, tāpēc kartīti nevarēs nodot.', 'A point is outside the simulated numbers, so the card cannot be sent.'), !readOnly && h('div', { class: 'map-gap' }, button(t('Pielāgot numurus punktiem', 'Fit the numbers to the points'), () => { const from = corner(); change(d => { const { as, ...pair } = d.grid.simulation, type = d.grid.type; edits.setSimulation(d, { ...pair, stepM: d.grid.stepM || 1000 * pair.realScale / pair.scale }, from); d.grid.simulation.as = as; if (type === 'none') { d.grid = { type, simulation: d.grid.simulation }; d.participantView.grid = false; } }); }))),
                    h('p', { class: 'muted' }, t('Numuri ir izdomāti un dabā neder. Mērīšanai karti drukā mērogā 1:', 'The numbers are made up and do not work on the ground. For measuring, print the map at 1:') + km(s.realScale) + t('; drukā var izvēlēties arī citu mērogu.', '; print also allows other scales.'))]);
        }
        function gridPop() {
            if (ownGrid()) return [h('p', {}, h('b', {}, t('Režģis ir iedrukāts tavā kartē', 'The grid is printed on your map'))), h('p', { class: 'muted' }, t('Īstās koordinātas ir izslēgtas. Koordinātas un attālumus rēķina pēc kartes numuriem: ', 'Real coordinates are off. Coordinates and distances use the numbers on the map: ') + '1:' + km(sim().realScale) + t(' kā 1:', ' as 1:') + km(sim().scale) + '.'),
                !readOnly && pairScales(sim(), x => change(d => { Object.assign(d.grid.simulation, { realScale: x.realScale, scale: x.scale }); for (const y of d.printProfiles) if (y.extent.mode === 'fixed') y.extent.scale = x.realScale; })),
                !readOnly && h('div', { class: 'map-form' }, button(t('Norādīt krustpunktu vēlreiz', 'Mark the crossing again'), () => setMode('printed'), 'sm'), button(t('Ieslēgt īstās koordinātas', 'Turn on real coordinates'), () => change(d => { d.grid = { type: 'lks92', stepM: 1000 }; d.participantView.grid = true; }), 'sm'))];
            const { type, stepM } = p().grid, kinds = [['lks92', 'LKS-92'], ['mgrs', 'MGRS'], ['none', t('Bez režģa', 'No grid')]];
            return [h('div', { class: 'pop-list', role: 'radiogroup', 'aria-label': t('Režģis', 'Grid') }, kinds.map(([id, name]) => {
                const x = radio('map-grid', id, name, id === type, d => { const { simulation: s } = d.grid; d.grid = { type: id, ...(id !== 'none' && { stepM: d.grid.stepM || (s ? 1000 * s.realScale / s.scale : 1000) }), ...(s && { simulation: s }) }; if (id === 'none') d.participantView.grid = false; else if (type === 'none') d.participantView.grid = true; });
                if (sim() && id === 'mgrs') x.firstChild.disabled = true;
                return x;
            })),
                cutBox(),
                !online() && geo() && !readOnly && engine.simulations && h('div', { class: 'scale-task' }, h('p', {}, h('b', {}, t('Kartē jau ir iedrukāts mācību režģis?', 'Is a training grid already printed on the map?'))), button(t('Izslēgt īstās koordinātas', 'Turn off real coordinates'), () => setMode('printed'), 'sm')),
                simulationBox(),
                printedGrid(),
                engine.gridStep && type !== 'none' && !sim() && field(t('Režģa solis', 'Grid step'), h('select', { disabled: readOnly, onchange: e => {
                    const set = v => change(d => { d.grid.stepM = v; });
                    if (e.target.value !== 'own') { set(+e.target.value); return; }
                    e.target.value = stepM;
                    ctx.ask({ title: t('Savs režģa solis, metros', 'Custom grid step, metres'), value: String(stepM), ok: t('Lietot', 'Use'), run: v => { const n = scaleNumber(v); if (!(Number.isInteger(n) && n >= 1 && n <= 100000)) throw Error(t('Ieraksti veselu skaitli no 1 līdz 100 000.', 'Enter a whole number from 1 to 100,000.')); set(n); } });
                } }, [...new Set([...engine.scales.ROUND_STEPS.filter(s => s >= 50), stepM])].sort((a, b) => a - b).map(s => h('option', { value: s, selected: s === stepM }, km(s) + ' m')), h('option', { value: 'own' }, t('Savs solis…', 'Custom step…')))),
                type !== 'none' && h('p', { class: 'muted' }, t('Tālā skatā līnijas ir retākas, lai karte paliktu salasāma.', 'When zoomed out, lines are sparser so the map stays readable.')),
                type !== 'none' && !sim() && screenNote(),
                !sim() && h('div', { class: 'scale-task' }, h('b', {}, t('Uzdevuma koordinātu sistēma: LKS-92', 'Task coordinate system: LKS-92')),
                    h('p', { class: 'muted' }, type === 'mgrs' ? t('MGRS šeit ir tikai kartes slānis tev. Koordinātas, leņķus un attālumus kartītē rēķina un vērtē LKS-92, un dalībnieks interaktīvajā kartē redz LKS-92 režģi.', 'MGRS here is only a map layer for you. The card’s coordinates, bearings and distances are calculated and graded in LKS-92, and the participant sees the LKS-92 grid on the interactive map.')
                        : t('Režģa izvēle to nemaina.', 'The choice of grid does not change it.')))];
        }
        function screenNote() {
            const { status, message, suggestedStepM: step } = engine.checkInstruments({ medium: 'screen', stepM: p().grid.stepM, screenReader: engine.scales.screenReader({ scale: ctx.taskScale?.() || 25000, stepM: p().grid.stepM }), instruments: ['coordinateScale'] })[0];
            return status !== 'ok' && h('div', { class: 'map-warn' }, ctx.english() ? 'The coordinate reader needs a grid of 1 km or less.' : message, !readOnly && h('div', { class: 'map-gap' }, button(t('Iestatīt ', 'Set ') + km(step) + ' m', () => change(d => { d.grid.stepM = step; }))));
        }

        // ---- Meklētājs: koordinātas nolasa uz vietas, adresi sūta tikai pēc «Meklēt».
        // Funkcijas: rakstot uzreiz piedāvā rīka pogas, piemēram, «apgriezt režģi» vai «augstums».
        const query = h('input', { type: 'search', name: 'q', autocomplete: 'off' }), found = h('div', { class: 'studio-found', 'aria-live': 'polite' });
        const fold = v => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), wordsOf = v => fold(v).split(/[^a-z0-9]+/).filter(Boolean);
        function functions() {
            const tab = (id, then) => () => { location.hash = '#' + p().id + (id ? '/' + id : ''); if (then) setTimeout(() => { if (!closed) then(); }); }, own = !readOnly, live = !ctx.fixed;
            const to = (css, open) => () => { togglePanel(true); const x = side.querySelector(css); if (open && x?.closest('details')) x.closest('details').open = true; x?.scrollIntoView({ block: 'start' }); x?.focus?.({ preventScroll: true }); };
            const grid = () => { if (popup !== 'grid') openPop('grid'); }, layers = () => { if (popup !== 'layers') openPop('layers'); };
            return [
                canCrop() && [t('Apgriezt karti', 'Crop the map'), 'apgriezt karti kartes malas tukšas tukšumi baltas lapa nogriezt crop map edges margins empty blank', () => startCrop()],
                canCut() && [t('Nogriezt lieko režģi', 'Trim the grid'), 'režģis režģa režģi apgriezt nogriezt apgriešana griezt laukums malas robeža lieko kaste trim cut crop grid area edges', startGridBox],
                live && geo() && !ownGrid() && p().grid.type !== 'none' && [t('Režģa krāsa', 'Grid colour'), 'režģis režģa krāsa līniju tumšāks grid color colour', tab('style', to('.grid-color'))],
                geo() && [t('Režģis: veids un solis', 'Grid: type and step'), 'režģis režģi režģa solis lks mgrs koordinātas ieslēgt izslēgt grid step coordinates', grid],
                geo() && own && !ownGrid() && engine.simulations && [t('Simulēts mācību režģis un mērogi', 'Simulated training grid and scales'), 'simulēts simulācija mācību režģis mērogs mērogi izdomāts koordinātas simulated training grid scale', grid],
                own && !online() && geo() && !ownGrid() && engine.simulations && [t('Režģis jau ir iedrukāts manā kartē', 'My map already has a printed grid'), 'iedrukāts režģis izslēgt īstās koordinātas printed grid turn off real coordinates', () => setMode('printed')],
                own && [t('Likt punktus', 'Place points'), 'punkts punkti likt pievienot kontrolpunkts starts finišs add place points control', () => setMode('add')],
                own && !online() && engine.calibrate && [t('Kalibrēt karti', 'Calibrate the map'), 'kalibrēt kalibrēšana piesaistīt piesaiste koordinātas calibrate georeference', () => setMode('calibrate')],
                own && !online() && engine.measureScale && !geo() && [t('Noteikt tikai mērogu', 'Set the scale only'), 'mērogs noteikt attālums nogrieznis scale', scaleOnly],
                canReplace() && [t('Mainīt karti', 'Change map'), 'mainīt nomainīt karte karti attēls pdf fails change replace map image file', () => ctx.replaceMap()],
                (online() || canUnder()) && [t('Kartes slāņi', 'Map layers'), 'slāņi slānis pamatkarte ortofoto tiešsaistes caurspīdīgums redzamība layers base map orthophoto opacity', layers],
                near() && [t('Kartes skata mērogs', 'Map view scale'), 'mērogs skata tuvināt tālināt scale zoom', () => { if (popup !== 'scale') openPop('scale'); }],
                live && engine.placeToLatLng && geo() && [t('Ceļš un augstuma grafiks', 'Path and elevation chart'), 'ceļš ceļi taka augstums augstumlīkne grafiks reljefs kāpums kritums pagriezieni kājām auto velosipēds path road trail elevation height chart climb turns', tab('route', to('#path-title'))],
                live && engine.planRoute && [t('Laika plāns', 'Time plan'), 'laiks laika plāns ātrums soļi pauze ierašanās excel gpx time plan speed steps arrival', tab('route', to('[name=plan-mode]'))],
                live && engine.planRoute && own && [t('Zonas', 'Zones'), 'zona zonas aizliegta riska uzdevuma teritorija zone zones restricted risk', tab('route', to('[name=zone-type]'))],
                live && [t('Maršruts un punktu secība', 'Route and point order'), 'maršruts secība posmi leņķis attālums savienot route order legs bearing distance connect', tab('route', to('.map-side h3'))],
                live && routes().length > 0 && [t('Maršruta līnijas: rādīt vai paslēpt', 'Route lines: show or hide'), 'līnija līnijas taisne taisnes maršruts maršrutu noņemt paslēpt izslēgt ieslēgt raustīta sarkana hide show lines remove straight dashed', tab('style', to('.map-line-choice'))],
                live && [t('Punktu forma, krāsa un izmērs', 'Point shape, colour and size'), 'noformējums simbols simboli krāsa forma izmērs punkti style symbol shape colour size', tab('style', to('.map-side h3'))],
                ...(live && engine.cartography ? [
                    [t('Apzīmējumu bibliotēka', 'Symbol library'), 'apzīmējumi apzīmējums simboli zīme zīmes lģia iof nato taktiskie militārie bibliotēka likt symbols symbol library military tactical', () => { marksState.tab = 'add'; tab('symbols', to('[name=mark-search]'))(); }],
                    [t('Bultas, līnijas, laukumi un teksts kartē', 'Arrows, lines, areas and text on the map'), 'bulta bultas zīmēt līnija laukums teksts piezīme anotācija uzraksts draw arrow line area text note annotation', () => { marksState.tab = 'add'; tab('symbols', to('[name=mark-arrow]'))(); }],
                    [t('Apzīmējumu slāņi', 'Symbol layers'), 'slānis slāņi apzīmējumu redzams dalībniekam layers visible participant', () => { marksState.tab = 'layers'; tab('symbols')(); }],
                    [t('Kartes leģenda', 'Map legend'), 'leģenda apzīmējumi nozīme legend key', () => { marksState.tab = 'legend'; tab('symbols')(); }],
                    [t('IOF kontrolpunktu apraksti', 'IOF control descriptions'), 'kontrolpunktu apraksti leģenda iof distance orientēšanās simboli control descriptions orienteering course', () => { marksState.tab = 'cards'; tab('symbols')(); }]] : []),
                live && engine.planPrint && [t('Drukāt karti', 'Print the map'), 'druka drukāt pdf lapa izdruka mērogs a4 a3 print page', tab('print')],
                live && [t('Punktu tabula un grupas', 'Point table and groups'), 'tabula saraksts grupas punkti table list groups', tab('points')],
                live && [t('Versijas un dalībnieka skats', 'Versions and participant view'), 'versija publicēt dalībnieks redz version publish participant', tab('versions')],
                live && [t('Nodot RouteCards', 'Send to RouteCards'), 'nodot kartīte routecards uzdevums send card task', tab('cards')],
                typeof setStyle === 'function' && [t('Tumšs vai gaišs izskats', 'Dark or light theme'), 'tēma tumšs tumšais gaišs gaišais krāsas izskats stils theme dark light', () => setStyle(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')],
                own && [t('Atsaukt pēdējo izmaiņu', 'Undo the last change'), 'atsaukt atpakaļ undo', undo],
                routes().length > 0 && [t('Rādīt maršrutu', 'Show route'), 'rādīt maršruts skats fit show route', showRoute]
            ].filter(Boolean);
        }
        // Visiem ierakstītajiem vārdiem jāsakrīt ar funkcijas vārdu sākumu; galotnes drīkst atšķirties.
        function matching(text) {
            const asked = wordsOf(text).filter(w => w.length > 1), like = (w, x) => x.startsWith(w) || w.length > 4 && x.length > 3 && x.startsWith(w.slice(0, Math.max(4, w.length - 3))) ;
            if (!asked.length || /^\d/.test(asked[0])) return [];
            return functions().map(f => { const own = wordsOf(f[0]), more = wordsOf(f[1]), hits = asked.map(w => own.some(x => like(w, x)) ? 3 : more.some(x => like(w, x)) ? 2 : 0); return [f, hits.filter(Boolean).length * 2 > asked.length ? hits.reduce((x, y) => x + y) : 0]; })
                .filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0]);
        }
        const offered = () => matching(query.value).map(([name, , run]) => button([icon('find'), h('span', {}, name)], () => { clearSearch(); run(); }, 'studio-hit studio-function'));
        query.addEventListener('input', () => { asked++; found.replaceChildren(...offered()); });
        let asked = 0, asAddress = '';
        function visit(pos, name) {
            const inside = map?.showPlace?.({ pos, title: name, hint: t('Noklikšķini uz marķiera, lai to paslēptu', 'Click the marker to hide it') }) !== false; // kalibrētam attēlam vieta var būt ārpus tā
            found.replaceChildren(h('div', { class: 'studio-visit' }, h('span', { class: 'studio-place' }, name), button(icon('close'), clearSearch, 'iconbtn ghost', { 'aria-label': t('Aizvērt', 'Close') })),
                ...(inside ? readOnly ? [] : [button(t('Likt punktu šeit', 'Place a point here'), () => { place(pos); clearSearch(); }, 'sm')] : [h('p', {}, t('Šī vieta ir ārpus kartes.', 'This place is outside the map.'))]));
        }
        function clearSearch() { asked++; query.value = ''; found.replaceChildren(); map?.showPlace?.(null); }
        search.addEventListener('submit', async e => {
            e.preventDefault();
            const text = query.value.trim(), mine = ++asked;
            if (!text) return;
            const pos = geo() && engine.findPlace?.(text);
            if (pos) { visit(pos, text); return; }
            const none = t('Nekas netika atrasts. Koordinātas raksti, piemēram, 506399 311781 vai 35V LD 23939 15504.', 'Nothing was found. Write coordinates like 506399 311781 or 35V LD 23939 15504.');
            const able = offered();
            if (!engine.searchAddress || !geo()) { found.replaceChildren(...(able.length ? able : [h('p', {}, geo() ? none : t('Tādas funkcijas neatradu. Vietas varēs meklēt pēc kalibrēšanas.', 'No such function was found. Places can be searched after calibration.'))])); return; }
            // Funkcijas nosaukumu adrešu serverim nesūta, ja vien to nepaprasa.
            if (able.length && asAddress !== text) { found.replaceChildren(...able, button([icon('search'), h('span', {}, t('Meklēt adresi: ', 'Find the address: ') + text)], () => { asAddress = text; search.requestSubmit(); }, 'studio-hit')); return; }
            found.replaceChildren(h('p', {}, t('Meklē…', 'Searching…')));
            try {
                const list = await engine.searchAddress(text);
                if (closed || mine !== asked) return;
                if (list.length === 1) visit(list[0].pos, list[0].title);
                else found.replaceChildren(...(list.length ? list.map(x => button(x.title, () => visit(x.pos, x.title), 'studio-hit')) : [h('p', {}, none)]));
            } catch { if (!closed && mine === asked) found.replaceChildren(h('p', {}, t('Adrešu meklēšana neatbild. Koordinātas var meklēt arī bez tās.', 'Address search does not respond. Coordinates still work.'))); }
        });
        search.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') clearSearch(); });
        search.append(h('div', { class: 'studio-query' }, query, h('button', { type: 'submit', class: 'iconbtn', 'aria-label': t('Meklēt', 'Search') }, icon('search'))), found);
        const paintSearch = () => { const name = geo() && engine.findPlace ? engine.searchAddress ? t('Funkcija, adrese vai koordinātas', 'Function, address or coordinates') : t('Funkcija vai koordinātas', 'Function or coordinates') : t('Meklēt funkciju', 'Find a function'); query.placeholder = innerWidth <= 900 ? t('Meklēt kartē un rīkā', 'Search map and tool') : name; query.setAttribute('aria-label', t('Meklēt funkciju vai vietu', 'Find a function or place')); };
        paintSearch();

        // ---- Panelis
        const place = (pos, by = role) => { let id; if (change(d => { id = edits.addPoint(d, pos, inRoute ? ctx.route()?.id ?? null : undefined, by); })) { placed++; role = null; select(id); paintHint(); } };
        // Lauks saglabājas, kad fokuss iet tālāk. Paneli pārzīmē tikai pēc tam, citādi pazustu nākamais lauks vai poga, ko tobrīd spiež.
        let pressing = false, waiting = 0;
        const panelSoon = () => { clearTimeout(waiting); waiting = setTimeout(() => { if (closed || pressing) return; waiting = 0; paintPanel(); }); };
        const press = e => { pressing = e.type === 'pointerdown' && body.contains(e.target); if (!pressing && waiting) panelSoon(); };
        for (const type of ['pointerdown', 'pointerup', 'pointercancel']) document.addEventListener(type, press, true);
        const controls = () => [...body.querySelectorAll('input,select,button,a,summary')];
        function paintPanel() {
            clearTimeout(waiting); waiting = 0;
            const focus = controls().indexOf(document.activeElement), tag = document.activeElement?.tagName;
            const views = { '': [t('Punkti', 'Points') + ' (' + p().points.length + ')', pointPanel], route: [t('Maršruts', 'Route'), routePanel], style: [t('Noformējums', 'Style'), stylePanel], symbols: [t('Apzīmējumi', 'Symbols'), symbolPanel] };
            const [name, draw] = mode === 'calibrate' ? [t('Kalibrēšana', 'Calibration'), tiePanel] : views[view], top = body.scrollTop;
            const open = [...body.querySelectorAll('details')].map(d => d.open);
            title.textContent = name;
            body.replaceChildren(...[draw()].flat(2).filter(Boolean));
            body.querySelectorAll('details').forEach((d, i) => { if (open[i]) d.open = true; });
            body.scrollTop = body.dataset.view === view + mode + selected ? top : 0;
            const same = body.dataset.view === view + mode + selected, next = controls()[focus];
            if (focus >= 0 && same && next?.tagName === tag) next.focus({ preventScroll: true });
            body.dataset.view = view + mode + selected;
        }
        const stylePanel = () => [mapStyle(), linesPanel(), ...routeMapLook.panel({ viewScale: near, h, t, button, field, engine, english: ctx.english(), project: p, readOnly, change, say, target: () => styleTarget, setTarget: key => { styleTarget = key; selected = key.startsWith('id:') ? key.slice(3) : null; map?.update({ selectedId: selected }); paintPanel(); paintReadout(); } })];
        const linesPanel = () => !ctx.fixed && routes().length > 0 && h('div', { class: 'studio-mapstyle map-line-choice' }, h('h3', {}, t('Līnijas kartē', 'Lines on the map')), routeMapPath.lineChecks({ h, t, hasPath: !!foundPath(), onLines: paintLines }),
            h('p', { class: 'muted' }, t('Maršruts un punktu secība paliek. Ko drukāt, izvēlies sadaļā «Druka».', 'The route and the point order stay. Choose what to print in “Print”.')));
        // Režģis un slāņi ir tie paši, kas kartes augšā; noformējot tos meklē šeit, un punktus tam nevajag.
        const mapStyle = () => (geo() || online()) && h('div', { class: 'studio-mapstyle' }, h('h3', {}, t('Karte un režģis', 'Map and grid')), h('div', { class: 'row' }, geo() && button([icon('grid'), h('span', {}, t('Režģis', 'Grid'))], () => openPop('grid'), 'sm'), canCut() && button(t('Režģa laukums', 'Grid area'), startGridBox, 'sm'), canCrop() && button([icon('crop'), h('span', {}, t('Apgriezt karti', 'Crop the map'))], () => startCrop(), 'sm', { name: 'crop-style' }), (online() || canUnder() || canReplace()) && button([icon('layers'), h('span', {}, t('Slāņi', 'Layers'))], () => openPop('layers'), 'sm')),
            geo() && !ownGrid() && p().grid.type !== 'none' && routeMapLook.gridPanel({ h, t, button, project: p, readOnly, change }));
        // Ceļš un grafiki ir uzreiz zem maršruta izvēles, lai tie nebūtu jāmeklē aiz garā punktu saraksta.
        const routePanel = () => { const [first, ...rest] = ctx.routePanel({ select, selected }); return ctx.route() ? [first, pathPanel(), ...rest, legs(), planPanel()] : [first, ...rest, pathPanel(), planPanel()]; };
        const pathCtx = () => ({ h, t, button, field, engine, english: ctx.english(), project: p, route: ctx.route, readOnly, change, say, fileName: ctx.fileName, spot: showSpot, redraw: () => { if (!closed) paintPanel(); },
            busy: () => busyPath, setBusy: text => { busyPath = text; if (!closed) paintPanel(); }, closed: () => closed, onLines: paintLines });
        const paintLines = () => { map?.update({ project: shown(), track: track() }); paintPanel(); };
        const pathPanel = () => !!engine.placeToLatLng && routeMapPath.panel(pathCtx());
        const planPanel = () => !!engine.planRoute && routeMapPlan.panel({ h, t, button, field, engine, english: ctx.english(), project: p, route: ctx.route, path: foundPath(), readOnly, change, say, explain: ctx.explain, fileName: ctx.fileName,
            drawing: mode === 'zone', draw: type => { draft = { type }; setMode('zone'); }, showZone: id => { if (innerWidth <= 900) togglePanel(false); map?.showZone?.(id); }, take: ctx.take });
        // Trīs kalibrēšanas veidi: sākumā lieli ar aprakstu, vēlāk šaura rinda panelī, lai pārslēgtu jebkurā brīdī.
        function calibrationWays(large) {
            if (!engine.matchCalibration) return null;
            const way = (title, about, run, on, main) => button([h('b', {}, title), large && h('span', {}, about)].filter(Boolean), run, 'map-way' + (on ? ' on' : main ? ' primary' : ''), { 'aria-pressed': String(on), 'aria-label': title });
            return h('div', { class: 'map-ways' + (large ? '' : ' small'), role: 'group', 'aria-label': t('Kalibrēšanas veids', 'Calibration method') },
                way(t('Abas kartes blakus', 'Maps side by side'), t('Dalīts ekrāns: vienu un to pašu vietu atzīmē savā un tiešsaistes kartē.', 'Split screen: mark the same place on your map and on the online map.'), () => matchOnline('split'), false, large),
                way(t('Pa vienai kartei', 'One map at a time'), t('Vispirms visi punkti savā kartē, tad tie paši tiešsaistes kartē.', 'First all points on your map, then the same ones on the online map.'), () => matchOnline('steps'), false, false),
                way(t('Ar koordinātām', 'By coordinates'), t('Manuāli: klikšķini savā kartē un ieraksti koordinātas.', 'Manual: click your map and type the coordinates.'), () => setByHand(true), byHand, false));
        }
        const chooser = () => [h('h2', {}, t('Kā kalibrēt karti?', 'How to calibrate the map?')), h('p', { class: 'muted' }, t('Tad būs koordinātas, režģis, leņķi un attālumi. Veidu varēsi mainīt jebkurā brīdī.', 'It gives coordinates, a grid, bearings and distances. You can change the method at any time.')),
            calibrationWays(true),
            h('div', { class: 'choose-else' }, engine.measureScale && button(scaled() ? t('Labot mērogu', 'Correct the scale') : t('Noteikt tikai mērogu', 'Set the scale only'), scaleOnly, 'sm', { title: t('Kartei, kuras vietu nezini vai kas nav īsta: būs attālumi un druka mērogā, bet ne koordinātas un režģis.', 'For a map whose place you do not know, or one that is not real: distances and printing to scale, but no coordinates or grid.') }), button(t('Vēlāk', 'Later'), () => setMode('select'), 'sm'))];
        function tiePanel() {
            const input = (x, key, label) => {
                const i = h('input', { type: 'text', inputmode: key === 'n' ? 'decimal' : 'text', maxlength: 40, value: x[key], 'aria-label': label, oninput: () => { x[key] = i.value; tieErrors(); }, onchange: () => {
                    // Vienā lauciņā var ielīmēt visu vietu: MGRS, WGS-84 vai abas LKS-92 koordinātas.
                    const place = Number.isNaN(metres(i.value)) && engine.readKnownPlace?.(i.value);
                    if (!place) return;
                    Object.assign(x, { e: String(+place.e.toFixed(1)), n: String(+place.n.toFixed(1)) });
                    i.closest('tr').querySelectorAll('input').forEach((box, k) => { box.value = x[k ? 'n' : 'e']; });
                    tieErrors();
                } });
                return i;
            };
            queueMicrotask(tieErrors);
            const kinds = [['pair', t('Kalibrēšanas punkts', 'Calibration point')], ['check', t('Pārbaudes punkts', 'Check point')], ['off', t('Izslēgts', 'Off')]], kindOf = x => x.off ? 'off' : x.check ? 'check' : 'pair', graded = !!engine.calibrationAccuracy;
            const kind = (x, i) => h('select', { class: 'map-tie-kind', 'aria-label': (i + 1) + t('. punkta veids', '. point type'), onchange: e => { const v = e.target.value; x.off = v === 'off'; if (!x.off) x.check = v === 'check'; map?.update({ project: shown() }); tieErrors(); } }, kinds.map(([id, name]) => h('option', { value: id, selected: id === kindOf(x) }, name)));
            const limit = h('input', { type: 'text', inputmode: 'decimal', name: 'tie-limit', value: String(target).replace('.', ctx.english() ? '.' : ','), onchange: () => { const v = numeric(limit.value); if (v >= .1 && v <= 1000) target = v; else { say(t('Robežai jābūt no 0,1 līdz 1000 m.', 'The limit must be from 0.1 to 1000 m.'), true); limit.value = String(target).replace('.', ctx.english() ? '.' : ','); } tieErrors(); } });
            // Kad punkti jau ir, skaidrojumi pazūd: telefonā karti un sarakstu vajag redzēt vienlaikus.
            const fresh = !pairs.length;
            if (choosing()) return [h('p', { class: 'muted' }, t('Izvēlies kartes vidū, kā karti kalibrēt.', 'Choose in the middle of the map how to calibrate it.'))];
            const ways = calibrationWays(false), table = byHand || !fresh;
            return [fresh && h('h3', {}, t('Piesaistīt īstajai kartei', 'Tie to the real map')), fresh && h('p', { class: 'muted' }, t('Būs koordinātas, režģis, leņķi un attālumi; karti varēs nodot kartītei.', 'Gives coordinates, a grid, bearings and distances; the map can be sent to a card.')),
                ways,
                byHand && h('p', { class: 'muted map-gap' }, t('Klikšķini kartē vietās, kurām zini koordinātu, piemēram, režģa krustpunktos. Vislabāk der četri punkti pie kartes stūriem.', 'Click places on the map whose coordinates you know, such as grid crossings. Four points near the corners work best.')),
                engine.readKnownPlace && byHand && pairs.length > 0 && h('p', { class: 'muted' }, t('LKS-92 metri vai kilometri (506 un 312). MGRS vai WGS-84 raksti X lauciņā.', 'LKS-92 metres or kilometres (506 and 312). Write MGRS or WGS-84 in the X box.')),
                pairs.length > 0 && h('table', { class: 'map-tie' }, h('thead', {}, h('tr', {}, h('th', {}, '#'), h('th', {}, 'X'), h('th', {}, 'Y'), h('th', {}, t('Kļūda', 'Error')), h('th', {}, ''))), h('tbody', {}, pairs.flatMap((x, i) => [h('tr', {}, h('th', { scope: 'row' }, String(i + 1)), h('td', {}, input(x, 'e', (i + 1) + '. X')), h('td', {}, input(x, 'n', (i + 1) + '. Y')), h('td', { class: 'map-tie-error mono' }),
                    h('td', {}, button('×', () => { pairs.splice(i, 1); map?.update({ project: shown() }); paintPanel(); }, 'iconbtn ghost', { 'aria-label': t('Izņemt ', 'Remove ') + (i + 1) }))),
                    graded && h('tr', { class: 'map-tie-more' }, h('td', {}), h('td', { colspan: 4 }, kind(x, i)))].filter(Boolean)))),
                graded && pairs.length > 1 && [h('div', { class: 'map-tie-sum', role: 'status', hidden: true }), h('label', { class: 'map-tie-limit' }, t('Robeža katram pārbaudes punktam, m', 'Limit for every check point, m'), limit),
                    h('p', { class: 'muted' }, t('Pārbaudes punkts karti nepiesaista, bet parāda, cik precīza tā ir citur. Pietiek ar 4 kalibrēšanas un 2 pārbaudes punktiem. Karti var saglabāt arī tad, ja robeža ir pārsniegta.', 'A check point does not tie the map; it shows how accurate it is elsewhere. 4 calibration and 2 check points are enough. The map can be saved even over the limit.'))],
                h('div', { class: 'row map-gap' }, table && button(t('Saglabāt kalibrēšanu', 'Save calibration'), calibrate, 'primary', { disabled: pairs.length < 2 }), button(t('Atcelt', 'Cancel'), () => setMode('select'))),
                engine.measureScale && fresh && (!byHand || !engine.matchCalibration) && h('div', { class: 'map-tie-scale' }, h('h3', {}, t('Tikai mērogs', 'Scale only')), h('p', { class: 'muted' }, t('Kartei, kuras vietu nezini vai kas nav īsta: atzīmē nogriezni ar zināmu garumu, piemēram, 1 km. Būs attālumi un druka mērogā, bet ne koordinātas un režģis.', 'For a map whose place you do not know, or one that is not real: mark a line of known length, such as 1 km. Gives distances and printing to scale, but no coordinates or grid.')),
                    button(scaled() ? t('Labot mērogu', 'Correct the scale') : t('Noteikt tikai mērogu', 'Set the scale only'), scaleOnly))];
        }
        function pointPanel() {
            const order = ctx.route()?.pointIds || [], x = p().points.find(y => y.id === selected);
            if (x) return pointForm(x);
            const exact = routeMapModel.accuracy(engine, p().source, ctx.english());
            return [exact && h('p', { class: exact.state === 'outside' ? 'map-warn' : 'muted' }, exact.title + (exact.checks ? ': ' + exact.checks + t(', robeža ', ', limit ') + exact.limit : t('. Kalibrēšanā pievieno pārbaudes punktus.', '. Add check points in calibration.'))),
                scaled() && h('p', { class: 'muted' }, t('Kartei ir tikai mērogs: attālumi un druka mērogā darbojas, bet koordinātu, leņķu un režģa nav.', 'The map has only a scale: distances and printing to scale work, but there are no coordinates, bearings or grid.')),
                !geo() && !scaled() && h('p', { class: 'map-warn' }, t('Karte nav kalibrēta. Punktus var likt un drukāt, bet koordinātas, leņķi un attālumi nav pieejami.', 'The map is not calibrated. Points can be placed and printed, but coordinates, bearings and distances are not available.') + (engine.calibrate && !readOnly ? t(' Izvēlies «Kalibrēt».', ' Choose “Calibrate”.') : '')),
                p().points.length ? h('ul', { class: 'map-picks' }, p().points.map(y => h('li', {}, button([h('b', {}, y.name), h('span', { class: 'muted' }, order.includes(y.id) ? y.legend : t('nav maršrutā', 'not in the route'))], () => select(y.id)))))
                    : h('p', { class: 'muted' }, readOnly ? t('Kartē nav punktu.', 'The map has no points.') : t('Izvēlies «Likt punktus» un klikšķini kartē. Punktu vēlāk var pārvilkt.', 'Choose “Place points” and click the map. You can drag a point later.')),
                !readOnly && h('div', { class: 'map-checks' }, (() => { const box = h('input', { type: 'checkbox', checked: inRoute, name: 'in-route', onchange: () => { inRoute = box.checked; } }); return h('label', {}, box, t('Jaunus punktus pievienot maršrutam', 'Add new points to the route')); })()),
                !ctx.fixed && (p().points.length > 0 || (!readOnly && !!ctx.take)) && h('div', { class: 'row' }, p().points.length > 0 && h('a', { class: 'btn sm', href: '#' + p().id + '/points' }, t('Tabula un punktu grupas', 'Table and point groups')), !readOnly && ctx.take && button(t('Ņemt no faila vai citas kartes', 'Take from a file or another map'), ctx.take, 'sm'))];
        }
        function pointForm(x) {
            const at = y => y.points.find(z => z.id === x.id) || {}, roles = [['start', t('Starts', 'Start')], ['control', t('Kontrolpunkts', 'Control')], ['finish', t('Finišs', 'Finish')]];
            const text = (label, key, maxlength, extra) => field(label, edit({ type: 'text', maxlength, ...extra }, y => at(y)[key] ?? '', (d, v) => { at(d)[key] = v; }));
            const list = p().points, i = list.indexOf(x), own = p().look?.symbols || [], names = edits.symbolOptions(engine, ctx.english(), x.symbol).map(([id, name]) => [id, own.find(s => s.id === id)?.name || name]);
            return [h('div', { class: 'row' }, button(icon('back'), () => select(list[i - 1]?.id), 'iconbtn', { disabled: i < 1, 'aria-label': t('Iepriekšējais punkts', 'Previous point') }), h('b', { class: 'studio-name' }, x.name), button(icon('back'), () => select(list[i + 1]?.id), 'iconbtn flip', { disabled: i > list.length - 2, 'aria-label': t('Nākamais punkts', 'Next point') }), h('span', { class: 'spacer' }), button(t('Visi punkti', 'All points'), () => select(null), 'sm')),
                h('div', { class: 'map-form' }, h('div', { class: 'map-pair' }, text(t('Nosaukums', 'Name'), 'name', 10, { named: 'point' }), field(t('Veids', 'Type'), edit({ options: roles }, y => at(y).role, (d, v) => edits.setRole(d, x.id, v)))),
                    text(t('Leģenda', 'Description'), 'legend', 120), text(t('Marķējums dabā', 'Marking on site'), 'code', 20), text(t('Piezīmes vadītājam', 'Notes for the instructor'), 'notes', 200),
                    field(t('Simbols', 'Symbol'), edit({ options: [...names, ...own.filter(s => s.id !== x.symbol).map(s => [s.id, s.name])] }, y => at(y).symbol, (d, v) => { at(d).symbol = v; })),
                    h('div', { class: 'row' }, button([icon('find'), t('Rādīt kartē', 'Show on map')], () => map?.showPoint(x.id), 'sm'), !ctx.fixed && h('a', { class: 'btn sm', href: '#' + p().id + '/style', onclick: () => { styleTarget = 'id:' + x.id; } }, t('Krāsa un izmērs', 'Colour and size')),
                        !readOnly && button(t('Izņemt punktu', 'Remove point'), () => remove(x.id), 'sm danger')),
                    places(x))];
        }
        function remove(id) { if (change(d => edits.removePoint(d, id))) say(t('Punkts izņemts. To var atsaukt.', 'Point removed. You can undo this.')); }
        const lks = x => engine.placeToGrid ? engine.placeToGrid(p(), x.pos, 'lks92') : engine.toGrid(x.pos, 'lks92');
        const wgs = (x, g) => x.pos.space === 'image' ? engine.geo?.fromPlane(g, 'lks92') : x.pos;
        function places(x) {
            if (!geo()) return null;
            const g = lks(x), w = wgs(x, g), s = sim() && engine.placeToSimulated(p(), x.pos), mine = ownGrid(), rows = [s && [mine ? t('Kartes režģis', 'Map grid') : t('Simulētais', 'Simulated'), km(whole(s.e)) + ' / ' + km(whole(s.n))], !mine && [s ? t('Īstais LKS-92', 'Real LKS-92') : 'LKS-92', String(whole(g.e)).padStart(6, '0') + ' ' + String(whole(g.n)).padStart(6, '0')], !mine && w && engine.toMgrs && ['MGRS', engine.toMgrs(w, 5)], !mine && w && ['WGS-84', w.lat.toFixed(6) + ', ' + w.lng.toFixed(6)]].filter(Boolean);
            return h('div', { class: 'studio-places' }, rows.map(([name, v]) => h('div', { class: 'row' }, h('span', { class: 'muted' }, name), h('span', { class: 'mono' }, v), h('span', { class: 'spacer' }), button(t('Kopēt', 'Copy'), () => navigator.clipboard.writeText(v).then(() => say(t('Nokopēts.', 'Copied.')), () => say(t('Neizdevās nokopēt.', 'Could not copy.'), true)), 'sm ghost', { 'aria-label': t('Kopēt ', 'Copy ') + name }))));
        }
        function legs() {
            const route = ctx.route(), names = Object.fromEntries(p().points.map(x => [x.id, x.name]));
            let content;
            if (!route || route.pointIds.length < 2) content = h('p', { class: 'muted' }, t('Posmi parādīsies, kad maršrutā būs vismaz divi punkti.', 'Legs appear once the route has two points.'));
            else {
                try {
                    const m = routeMapModel.measured(engine, p(), route.id), total = m.legs.reduce((sum, l) => sum + l.distance, 0);
                    content = [h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, t('Posms', 'Leg')), h('th', {}, t('Leņķis', 'Bearing')), h('th', {}, t('Attālums', 'Distance')))),
                        h('tbody', {}, m.legs.map((l, i) => h('tr', {}, h('th', { scope: 'row' }, names[route.pointIds[i]] + ' → ' + names[route.pointIds[i + 1]]), h('td', { class: 'mono' }, l.angle === null ? '–' : (Math.round(l.angle * 10) / 10 % 360).toFixed(1).replace('.', ',') + '°'), h('td', { class: 'mono' }, km(Math.round(l.distance)) + ' m'))))),
                        h('p', { class: 'muted map-gap' }, t('Kopā ', 'Total ') + km(Math.round(total)) + ' m. ' + (scaled() ? t('Leņķu nav, jo karte nav piesaistīta.', 'There are no bearings, because the map is not tied to a place.') : t('Leņķi ir no LKS-92 režģa ziemeļiem.', 'Bearings are from LKS-92 grid north.'))),
                        sim() && h('p', { class: 'map-sim' }, t('Attālumi ir simulētie: ', 'Distances are simulated: ') + routeMapModel.simulationText(sim(), ctx.english()).note + '.')];
                } catch (e) { if (!e.code) throw e; content = h('p', { class: 'muted' }, ctx.explain(e)); }
            }
            return h('div', { class: 'studio-legs' }, h('h3', {}, t('Aprēķinātie posmi', 'Calculated legs')), ...[content].flat());
        }
        function paintReadout() {
            const x = p().points.find(y => y.id === selected);
            scale.classList.toggle('yield', !!x); // telefonā vietu vajag punkta koordinātām
            if (!x) { readout.textContent = geo() ? p().points.length + t(' punkti · režģis ', ' points · grid ') + (ownGrid() ? t('iedrukāts kartē', 'printed on the map') : sim() && p().grid.type !== 'none' ? t('simulēts', 'simulated') : p().grid.type === 'none' ? t('izslēgts', 'off') : { lks92: 'LKS-92', mgrs: 'MGRS' }[p().grid.type]) : scaled() ? p().points.length + t(' punkti · tikai mērogs', ' points · scale only') : t('Karte nav kalibrēta', 'The map is not calibrated'); return; }
            if (!geo()) { readout.textContent = x.name + ' · ' + (scaled() ? t('tikai mērogs, koordinātu nav', 'scale only, no coordinates') : t('karte nav kalibrēta', 'the map is not calibrated')); return; }
            if (sim()) { const s = engine.placeToSimulated(p(), x.pos); readout.textContent = x.name + (ownGrid() ? ' · X ' : t(' · simulēts X ', ' · simulated X ')) + km(whole(s.e)) + ' Y ' + km(whole(s.n)); return; }
            const g = lks(x);
            readout.textContent = x.name + ' · LKS-92 X ' + km(whole(g.e)) + ' Y ' + km(whole(g.n)) + (p().grid.type === 'mgrs' && engine.toMgrs ? ' · MGRS ' + engine.toMgrs(wgs(x, g), 5) : '');
        }
        // Skata mērogs ir tikai šim ekrānam. Uzdevuma mērogu nosaka vadītājs, un tuvināšana to nekad nemaina.
        const near = () => { const now = map?.getScale?.(); return now ? +now.toPrecision(3) : null; };
        function paintScale() {
            const now = near(), button = quick.querySelector('.quick-scale');
            if (!!now !== !!button) { paintQuick(); return; }
            if (button) button.querySelector('b').textContent = '1:' + km(now);
            if (popup === 'scale') paintPop();
            if (view === 'style' && p().look?.scaleWithMap && !side.contains(document.activeElement?.closest?.('[name=seen-size]'))) paintPanel();
        }
        function scalePop() {
            // Robežas zina dzinējs: katram kartes avotam tās ir citas.
            const now = near(), limits = map?.getScaleLimits?.(), closer = s => limits && s < limits.min * .995, farther = s => limits && s > limits.max * 1.005, task = ctx.taskScale?.();
            return [h('p', { class: 'muted' }, t('Tagad 1:', 'Now 1:') + km(now) + t('. Maina tikai to, cik tuvu karti redzi tu. Ekrānā mērogs ir aptuvens.', '. Changes only how close you see the map. On a screen the scale is approximate.')),
                h('div', { class: 'scale-list', role: 'group', 'aria-label': t('Standarta mērogi', 'Standard scales') }, SCALES.map(s => button('1:' + km(s), () => { map.setScale(s); paintScale(); }, 'sm' + (s === now ? ' on' : ''), { 'aria-pressed': String(s === now), disabled: !!(closer(s) || farther(s)) }))),
                SCALES.some(closer) && h('p', { class: 'muted' }, t('Šo pamatkarti tuvāk par 1:', 'This base map is not available closer than 1:') + km(+limits.min.toPrecision(2)) + t(' parādīt nevar.', '.')),
                task && h('div', { class: 'scale-task' }, field(t('Uzdevuma mērogs', 'Task scale'), h('select', { disabled: readOnly || !!sim(), onchange: e => { if (e.target.value === 'own') { e.target.value = task; ctx.ownTaskScale(paintTask); return; } ctx.setTaskScale(+e.target.value); paintTask(); } }, ctx.taskScales().map(s => h('option', { value: s, selected: s === task }, '1:' + km(s))), h('option', { value: 'own' }, t('Savs mērogs…', 'Custom scale…')))),
                    h('p', { class: 'muted' }, t('Pēc tā dalībnieks mēra attālumus. Kartes tuvināšana to nemaina.', 'The participant measures distances by it. Zooming the map does not change it.')))];
        }
        function paintTask() { const task = ctx.taskScale?.(); scale.textContent = task && geo() ? t('Uzdevuma mērogs 1:', 'Task scale 1:') + km(task) : ''; paintMark(); }
        function paintMark() { const s = sim(), x = s && routeMapModel.simulationText(s, ctx.english()); mark.hidden = !s; mark.replaceChildren(...(s ? [h('b', {}, x.mark), ' · ', h('span', {}, x.note)] : [])); }
        function paint() { paintTools(); paintHint(); paintQuick(); paintPanel(); paintReadout(); paintTask(); }

        // ---- Karti veido tikai tad, kad tās vieta jau ir lapā un tai ir izmērs.
        async function mount() {
            let assets = {};
            if (!online()) {
                const blob = await ctx.assets.get(p().source.assetId);
                if (closed) return;
                if (!blob) { canvas.replaceChildren(h('div', { class: 'map-lost' }, h('p', {}, t('Kartes fails šajā ierīcē nav atrasts: ', 'The map file is not on this device: ') + p().source.fileName), h('p', { class: 'muted' }, t('Punkti un maršruts ir saglabāti.', 'Points and the route are kept.')), ctx.relink && button(t('Pievienot failu vēlreiz', 'Attach the file again'), ctx.relink, 'primary'))); return; }
                assets = { [p().source.assetId]: blob };
            }
            mounted = sourceKey();
            map = engine.createMap(canvas, { project: shown(), mode: placing() ? 'add' : 'select', zoneDraft: draft, selectedId: selected, readOnly, assets, under: underMap(), track: track(), gridFrame: gridBox, cropFrame: cropBox, scaleBar: geo() || scaled(), ...markView(), ...routeMapParticipant.marks(), lang: ctx.english() ? 'en' : 'lv' });
            map.on('click', ({ pos }) => {
                if (popup) openPop('');
                if (mode === 'calibrate') { if (!byHand) return; if (pairs.length < 20) { pairs.push({ x: pos.x, y: pos.y, e: '', n: '', check: false, off: false }); map.update({ project: shown() }); paintPanel(); if (!touched) [...body.querySelectorAll('.map-tie tr:has(.map-tie-error) td:nth-child(2) input')].at(-1)?.focus({ preventScroll: true }); } return; }
                if (mode === 'zone') { addCorner(pos); return; }
                if (mode === 'mark') { markAt(pos); return; }
                if (markId) selectMark(null);
                if (mode === 'printed') { cross = { e: '', n: '', ...cross, pos }; map.update({ project: shown() }); paintHint(); const spot = canvas.querySelector('.vce-point-icon')?.getBoundingClientRect(), bar = hint.getBoundingClientRect(); if (spot && spot.bottom > bar.top && spot.right > bar.left && spot.left < bar.right) map.showPoint('cross'); if (!touched) hint.querySelector('input')?.focus({ preventScroll: true }); return; }
                if (readOnly || mode !== 'add') { if (selected) select(null); return; }
                place(pos);
            });
            if (engine.cartography) {
                map.on('itemSelected', ({ id }) => { selectMark(id); togglePanel(true); });
                map.on('itemMoved', ({ id, ...place }) => { if (!change(d => Object.assign(marks.itemOf(d, id), place))) map.update({ project: shown() }); });
            }
            map.on('gridFrameChanged', ({ area }) => { gridBox = area; });
            map.on('cropFrameChanged', ({ area }) => { cropBox = area; });
            if (routeMapCrop.asked(p().id) && canCrop()) startCrop(true);
            map.on('pointMoved', ({ id, pos }) => { if (mode === 'printed') { cross.pos = pos; map.update({ project: shown() }); return; } if (mode === 'calibrate') { Object.assign(pairs[+id.slice(4)], { x: pos.x, y: pos.y }); map.update({ project: shown() }); tieErrors(); return; } if (readOnly || !change(d => edits.movePoint(d, id, pos))) map.update({ project: shown() }); else select(id); });
            map.on('pointSelected', ({ id }) => {
                if (['calibrate', 'printed', 'gridarea', 'mapcrop'].includes(mode)) return;
                if (mode === 'zone') { addCorner(p().points.find(x => x.id === id).pos); return; }
                if (mode === 'mark') { markAt(p().points.find(x => x.id === id).pos); return; }
                markId = null;
                if (mode !== 'link') { select(id); if (view !== 'route') togglePanel(true); return; }
                const route = ctx.route();
                if (route?.pointIds.at(-1) === id) return;
                if (route && route.pointIds.length >= edits.MAX_ROUTE) { say(t('Maršrutā var būt ne vairāk kā 60 posmu.', 'A route can have at most 60 legs.'), true); return; }
                change(d => { if (!route) edits.addRoute(d, t('Maršruts', 'Route'), [id]); else d.routes.find(r => r.id === route.id).pointIds.push(id); });
            });
            map.on('placeHidden', () => { asked++; query.value = ''; found.replaceChildren(); });
            map.on('viewChanged', ({ view: now }) => { if (!readOnly) ctx.saveView(now); paintScale(); });
            map.on('layerError', ({ layerId, error }) => {
                // Slānis dzinējā vairs nav: gaidīt vai pārlādēt nepalīdz, tāpēc uzreiz atver kartes izvēli.
                // Par pamatkartes ielādi un kļūdām karte ziņo pati; šeit paliek tikai papildslāņi.
                if (error?.code !== 'layer-removed') { if (layerId !== p().source.layerId) lost(layerId); return; }
                if (popup !== 'layers') openPop('layers');
                say(ctx.english() ? 'This map is no longer available. Choose another base map.' : error.message, true);
            });
            const lost = layerId => say(t('Daļa kartes neielādējās: ', 'Part of the map did not load: ') + (engine.layers().find(l => l.id === layerId)?.title || layerId), true);
            paintScale();
        }
        // Pēc pieskāriena lauku nefokusē: WebKit aizritinātu lapu prom no kartes un telefons atvērtu tastatūru, un nākamo vietu nevarētu atzīmēt.
        let touched = false;
        canvas.addEventListener('pointerdown', e => { touched = e.pointerType === 'touch'; }, true);
        const remount = () => requestAnimationFrame(() => { if (!closed && !map) mount().catch(e => { console.error(e); if (!closed) say(t('Karti neizdevās parādīt.', 'The map could not be shown.'), true); }); });
        const key = e => {
            if (e.defaultPrevented || document.querySelector('dialog[open]') || (e.target.closest?.('input,select,textarea') && !(e.key === 'Escape' && pop.contains(e.target)))) return;
            if (e.key === 'Escape') { if (popup) openPop(''); else if (mode !== 'select') setMode('select'); else if (markId) selectMark(null); else if (selected) select(null); }
            else if (mode === 'zone' && e.key === 'Enter' && !e.target.closest?.('button')) finishZone();
            else if (mode === 'mark' && e.key === 'Enter' && !e.target.closest?.('button')) finishMark();
            else if (!readOnly && e.key === 'Delete' && markId && mode === 'select') removeMark(markId);
            else if (!readOnly && (e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
            else if (!readOnly && e.key === 'Delete' && selected && mode !== 'calibrate') remove(selected);
        };
        document.addEventListener('keydown', key);
        side.append(h('div', { class: 'studio-panel-head' }, title, h('span', { class: 'spacer' }), button(icon('close'), () => togglePanel(false), 'iconbtn ghost', { 'aria-label': t('Paslēpt paneli', 'Hide panel') })), body, ctx.divider());
        paint();
        togglePanel(panel);
        // Tikko ielikta sava karte bez piesaistes: uzreiz piedāvā kalibrēšanas veidu.
        if (!readOnly && !view && engine.matchCalibration && !online() && !geo() && !scaled() && !p().points.length) setMode('calibrate');
        remount();
        // Paneli paslēpjot vai logu mainot, karte aizņem atbrīvoto vietu.
        const watch = new ResizeObserver(() => map?.resize?.());
        watch.observe(canvas);
        return {
            node: h('div', { class: 'studio map-editor' }, tools, h('div', { class: 'studio-stage' }, canvas, search, quick, pop, hint, mark, h('div', { class: 'studio-foot' }, readout, scale)), side),
            sync,
            fit: () => map?.fit(),
            show(next) { if (next !== view) { view = next; popup = ''; markId = null; if (mode !== 'select') setMode('select'); if (innerWidth <= 900) panel = next !== ''; togglePanel(panel); } if (view === 'style') styleTarget = selected ? 'id:' + selected : styleTarget.startsWith('id:') ? 'all' : styleTarget; sync(); },
            // Cita karte: skats un kalibrēšanas rindas sākas no jauna; nekalibrētai uzreiz piedāvā kalibrēšanu.
            replaced() { under = null; pairs = []; popup = ''; setMode(!online() && p().source.georef === 'none' && engine.calibrate ? 'calibrate' : 'select'); if (map) map.fit?.(); paintQuick(); },
            close() { closed = true; watch.disconnect(); document.removeEventListener('keydown', key); for (const type of ['pointerdown', 'pointerup', 'pointercancel']) document.removeEventListener(type, press, true); map?.destroy(); map = null; }
        };
    }
    return { open };
})();
if (typeof module !== 'undefined') module.exports = { routeMapEdits, routeMapEditor };
