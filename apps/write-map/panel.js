// RouteWrite: Virtual Compass map as an extra panel beside the unchanged work page (docs/ROUTEWRITE-MAP.md).
// Loaded just before js/app.js and only in a build with maps. Without `mp` in the task it touches nothing on the page.
// The page itself stays laid out in every view; the map only covers it, so neither side loses its state.
(() => {
    const SPLIT_MIN = 900, MAP_MIN = 300, CARD_MIN = 360, STEP = 0.04, BASE_SCALE = 25000;
    const TOOLS = {
        compass: ['Kompass', 'Compass', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z'],
        coordinateScale: ['Koordinātu noteicējs', 'Coordinate scale', 'M5 4v15h15M5 8h3M5 12h3M9 19v-3M13 19v-3'],
        ruler: ['Lineāls', 'Ruler', 'M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3'],
        protractor: ['Transportieris', 'Protractor', 'M3 17a9 9 0 0 1 18 0zM12 17v-3M7 12l1.5 1.5M17 12l-1.5 1.5']
    };
    const tr = (lv, en) => uiLanguage === 'en' ? en : lv;
    const glyph = path => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
    const $id = id => document.getElementById(id);

    let session = null;     // { id, mp, status, error, data, image, project, map, tools, ui }
    let pane = null, seen = '';

    const taskWithMap = () => typeof publicTask !== 'undefined' && publicTask?.mp && typeof publicTask.mp === 'object' && standalone && page === 'student' ? publicTask : null;
    // The map is part of the work: it is hidden whenever the card is hidden (before the start, stopped, time over, sent).
    const working = task => tutorialDone && ['form', 'preview'].includes(subview) && lockedUntil <= Date.now() && !foreignWarn &&
        phaseOf(task) !== 'before' && !timeUp() && !whoError() && !submitting && !studentReviewDue();
    const touch = () => matchMedia('(any-pointer: coarse)').matches;
    const wide = () => innerWidth >= SPLIT_MIN;
    const allowed = () => (Array.isArray(session.mp.t) ? session.mp.t : []).filter(id => Object.hasOwn(TOOLS, id));
    const control = name => (session.mp.c || {})[name] ?? ['zoom', 'pan'].includes(name);

    // View, divider, map position and instrument positions of this attempt; the tab keeps them over a reload.
    const uiKey = () => 'routemaster:routewrite:v1:map-ui:' + session.id;
    function loadUi() {
        let saved = null;
        try { saved = JSON.parse(sessionStorage.getItem(uiKey())); } catch { }
        if (saved?.attempt !== attempt) saved = null;
        return { attempt, view: ['split', 'map', 'card'].includes(saved?.view) ? saved.view : wide() ? 'split' : 'card',
            ratio: saved?.ratio > 0 && saved.ratio < 1 ? saved.ratio : 0.5, map: saved?.map || null, tools: saved?.tools || null,
            layer: saved?.layer || null, reader: saved?.reader ?? null, readerUsed: saved?.readerUsed === true, twist: ['base', 'scale'].includes(saved?.twist) ? saved.twist : null, grid: saved?.grid !== false,
            // How far the compass dial is turned away at first: the participant orients it. One number for the whole attempt, so opening it again gives nothing away.
            // Never near a right angle: turning the base by 90° together with the coordinate method would then orient the dial by chance.
            dial: Number.isInteger(saved?.dial) ? saved.dial : 90 * Math.floor(Math.random() * 4) + 20 + Math.floor(Math.random() * 51) };
    }
    function saveUi() { try { sessionStorage.setItem(uiKey(), JSON.stringify(session.ui)); } catch { } }
    const view = () => session.ui.view === 'split' && !wide() ? 'card' : session.ui.view;

    let enginePromise = null;
    function loadEngine() {
        if (typeof mapEngine !== 'undefined') return Promise.resolve();
        return enginePromise ||= new Promise((done, fail) => {
            const script = document.createElement('script');
            script.src = 'js/vendor/map-engine.js?v=' + VERSION;
            script.onload = () => done();
            script.onerror = () => { script.remove(); enginePromise = null; fail(Error(tr('Karti neizdevās ielādēt. Pārbaudiet internetu un mēģiniet vēlreiz.', 'The map did not load. Check the connection and try again.'))); };
            document.head.append(script);
        });
    }

    const yOf = lat => { const s = Math.sin(lat * Math.PI / 180); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
    const latOf = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI;
    const mercatorBox = b => ({ left: (b.west + 180) / 360, right: (b.east + 180) / 360, top: yOf(b.north), bottom: yOf(b.south) });
    // First view: the whole area the leader published.
    function startView(online, element) {
        const box = mercatorBox(online.bounds), w = Math.max(element.clientWidth, 100), h = Math.max(element.clientHeight, 100);
        const zoom = Math.floor(4 * Math.log2(Math.min(w / (box.right - box.left), h / (box.bottom - box.top)) / 256)) / 4;
        return { center: { space: 'wgs84', lat: latOf((box.top + box.bottom) / 2), lng: (box.left + box.right) * 180 - 180 }, zoom: Math.max(2, Math.min(20, zoom)), rotationDeg: 0 };
    }

    async function load(file) {
        const own = session, task = publicTask;
        own.status = 'loading'; own.error = ''; paint();
        try {
            const [got] = await Promise.all([file ? routeTaskMap.accept(task, file) : routeTaskMap.load(task), loadEngine()]);
            if (session !== own) return;
            const project = routeMapParticipant.toProject(got.data), pair = sim => { const known = routeSimulation(sim); return known ? known.scale + '/' + known.realScale : ''; };
            // Real and simulated data never mix: the map and the task have to say the same.
            if (pair(project.grid.simulation) !== pair(task.sim)) throw Error(tr('Kartes režģis neatbilst šim uzdevumam. Pasakiet to vadītājam.', 'The grid of the map does not match this task. Tell the instructor.'));
            // An engine without simulated grids would draw the real numbers and say nothing.
            if (pair(task.sim) && typeof mapEngine.simulations !== 'function') throw Error(tr('Šai kartei vajag jaunāku programmas versiju. Atjaunojiet lapu un mēģiniet vēlreiz.', 'This map needs a newer version of the program. Reload the page and try again.'));
            own.data = got.data; own.image = got.image; own.project = project; own.status = 'ready';
        } catch (error) {
            if (session !== own) return;
            own.status = file || error?.code === 'missing' ? 'file' : 'error';
            own.error = file || error?.code !== 'missing' ? error?.message || tr('Karti neizdevās atvērt.', 'The map could not be opened.') : '';
        }
        sync();
    }

    // The simulated training grid of the map (map.participant v 4). It stays with the project when the grid is not drawn, because
    // the instruments take their scale from it.
    const simulation = () => routeSimulation(session.project?.grid.simulation);
    // A map with the real grid printed in its picture does not go together with a simulated one.
    const layerChoice = () => mapEngine.layers().filter(l => l.kind === 'base' && !(simulation() && l.printedGrid));
    function shownProject() {
        const { project, ui } = session, out = { ...project };
        if (control('layers') && layerChoice().some(l => l.id === ui.layer)) out.layers = [{ id: ui.layer, visible: true, opacity: 1 }, ...project.layers.slice(1)];
        if (control('grid') && !ui.grid) out.grid = { type: 'none', ...(simulation() && { simulation: project.grid.simulation }) };
        return out;
    }
    function createMap() {
        const own = session, canvas = $id('rwm-canvas'), { data, image, ui } = own;
        dropMap();
        const start = ui.map || (data.online ? startView(data.online, canvas) : null);
        own.map = mapEngine.createMap(canvas, { project: { ...shownProject(), view: start }, readOnly: true, assets: image ? { [data.image.assetId]: image } : {},
            controls: { zoom: control('zoom'), pan: control('pan') }, ...routeMapParticipant.marks(), lang: uiLanguage === 'en' ? 'en' : 'lv', ...(data.online ? { bounds: data.online.bounds } : {}) });
        own.map.on('viewChanged', ({ view }) => { ui.map = view; saveUi(); paintScreenScale(); });
        // The engine itself shows that the map is loading, that the server does not answer, and «Mēģināt vēlreiz».
        own.map.on('layerError', ({ error }) => { if (error?.code !== 'tile-failed') mapNote(error?.message || ''); });
        printedGrid();
        const tools = allowed();
        if (tools.length && typeof mapEngine.createInstruments === 'function') {
            // `scale` is the scale of the card: one centimetre of the ruler is then the same distance as on a printed map.
            // The participant reads the drawn scale; the engine gives no measured value on screen or in events.
            own.tools = mapEngine.createInstruments(own.map, { allowed: tools, scale: +own.mp.s || BASE_SCALE, compassStart: { dialDeg: ui.dial, size: 'panel' } });
            applyReader(); loadLooks();
            if (ui.tools) try { own.tools.setState(ui.tools); } catch { ui.tools = null; }
            if (!readerReady()) own.tools.hide('coordinateScale');
            applyTwist();
            own.tools.on('change', ({ id } = {}) => { saveLook(id); ui.tools = own.tools.getState(); saveUi(); paintTools(); });
        }
        waitForMap(own);
    }
    // How see-through the coordinate reader and the ruler are and in which colours: the participant's own choice for this device, the same in every
    // task. It changes no size, so it has nothing to do with the leader's permissions. The panel itself is the engine's, one for all modules.
    const LOOKS = 'routemaster:routewrite:v1:instrument-look';
    let lookPanel = null, lookOf = '';
    const canLook = id => typeof mapEngine.createLookPanel === 'function' && mapEngine.lookIds.includes(id) && allowed().includes(id);
    const readLooks = () => { try { const saved = JSON.parse(localStorage.getItem(LOOKS)); return saved && typeof saved === 'object' ? saved : {}; } catch { return {}; } };
    function loadLooks() { const saved = readLooks(); for (const id of Object.keys(TOOLS)) if (canLook(id) && saved[id]) session.tools.setLook(id, saved[id]); }
    function saveLook(id) {
        if (!id || !canLook(id)) return;
        const saved = readLooks(), look = session.tools.look(id);
        if (JSON.stringify(saved[id] || null) === JSON.stringify(look)) return;
        try { localStorage.setItem(LOOKS, JSON.stringify({ ...saved, [id]: look })); } catch { }
    }
    function openLook(id = Object.keys(TOOLS).find(x => canLook(x) && isOpen(x))) {
        if (!id) return;
        closeMethods(); closeLook();
        const box = $id('rwm-look'), open = Object.keys(TOOLS).filter(x => canLook(x) && isOpen(x));
        fill(box, '<div class="rwm-methods-head"><h2 id="rwm-look-title">' + tr('Instrumenta izskats', 'Look of the instrument') + '</h2><button type="button" class="rwm-btn" data-rwm="look" aria-label="' + tr('Aizvērt', 'Close') + '">' + glyph('M6 6l12 12M18 6L6 18') + '</button></div>' +
            (open.length > 1 ? '<div class="rwm-look-tabs" role="group">' + open.map(x => '<button type="button" class="rwm-btn" data-rwm="look-of:' + x + '" aria-pressed="' + (x === id) + '">' + tr(TOOLS[x][0], TOOLS[x][1]) + '</button>').join('') + '</div>' : '<p>' + tr(TOOLS[id][0], TOOLS[id][1]) + '</p>') + '<div class="rwm-look-body"></div>');
        lookPanel = mapEngine.createLookPanel(session.tools, id, { lang: uiLanguage === 'en' ? 'en' : 'lv' }); lookOf = id;
        box.querySelector('.rwm-look-body').append(lookPanel.element);
        box.hidden = false;
        paintTools();
        box.querySelector('input')?.focus({ preventScroll: true });
    }
    function closeLook(focus) {
        const box = $id('rwm-look');
        if (!box || box.hidden) return;
        box.hidden = true; lookPanel?.destroy(); lookPanel = null; lookOf = '';
        fill(box, '');
        if (session?.map) paintTools();
        if (focus) $id('rwm-tools').querySelector('[data-rwm="look"]')?.focus({ preventScroll: true });
    }
    // Which coordinate reader the participant works with: mp.r = { m, a, x, w } (docs/MAP-INTEGRATION.md), set by the leader. Without it the
    // reader fits the map by itself, as before. A chosen reader is never corrected: drawn at the scale of its own, a wrong one also measures wrong.
    // Only what the leader permits counts, also for a value the tab kept.
    const readerRule = () => { const rule = session?.mp.r; return allowed().includes('coordinateScale') && ['fixed', 'list', 'manual'].includes(rule?.m) && mapEngine.scales ? rule : null; };
    const readerOffer = rule => (Array.isArray(rule.a) ? rule.a : []).map(v => mapEngine.scales.readerFrom(v) || mapEngine.scales.readerForScale(v)).filter(Boolean);
    function reader() {
        const rule = readerRule(), { ui } = session;
        if (!rule) return null;
        return (rule.m === 'fixed' ? readerOffer(rule)[0] : rule.m === 'list' ? readerOffer(rule).find(r => r.id === ui.reader) : mapEngine.scales.readerForScale(ui.reader)) || null;
    }
    const readerReady = () => !readerRule() || !!reader();
    const readerFixed = () => { const rule = readerRule(); return !!rule && (rule.m === 'fixed' || rule.x === 0 && session.ui.readerUsed && !!reader()); };
    // The scale of the task and the grid step as the participant reads it; with a simulated grid that is the simulated one.
    function taskGrid() {
        const { grid } = session.project, sim = simulation();
        return { scale: +session.mp.s || BASE_SCALE, stepM: grid.type === 'none' ? 0 : Math.round(grid.stepM * (sim ? sim.scale / sim.realScale : 1) * 1e6) / 1e6 };
    }
    function applyReader() {
        if (!session.tools?.setReader || !allowed().includes('coordinateScale') || !mapEngine.scales) return;
        // By itself the reader has the scale of the task, which is written on it. A map without a scale has none to show.
        session.tools.setReader(reader() || (session.project.source.georef === 'none' ? null : mapEngine.scales.screenReader(taskGrid())));
    }
    function chooseReader(value) {
        const rule = readerRule();
        if (!rule || readerFixed()) return;
        const { ui } = session, was = ui.reader;
        ui.reader = rule.m === 'manual' ? +String(value).replace(/^\s*1\s*:/, '').replace(/[\s.]/g, '') : value;
        if (!reader()) { ui.reader = was; mapNote(tr('Ierakstiet noteicēja mērogu kā veselu skaitli, piemēram, 25000.', 'Enter the scale of the reader as a whole number, such as 25000.')); paintTools(); return; }
        applyReader(); saveUi(); fill($id('rwm-tools'), ''); paintTools(); $id('rwm-note').hidden = true; readerHelp();
        $id('rwm-reader')?.focus({ preventScroll: true });
    }
    // Only when the leader turned help on. It says that something does not match, never which reader would.
    function readerHelp() {
        const rule = readerRule(), chosen = rule?.w && rule.m !== 'fixed' && reader();
        if (chosen && mapEngine.scales.checkReader({ reader: chosen, ...taskGrid() }).status !== 'ok') mapNote(tr('Šis noteicējs neatbilst kartes režģa kvadrātam. Pārbaudiet savu izvēli.', 'This reader does not match the grid square of the map. Check your choice.'));
    }
    function askForReader() {
        mapNote(tr('Vispirms izvēlieties koordinātu noteicēja mērogu.', 'First choose the scale of the coordinate reader.'));
        $id('rwm-reader')?.focus();
    }
    function readerField() {
        const rule = readerRule();
        if (!rule) return '';
        const now = reader(), name = r => (r.name ? r.name + ' · ' : '') + ratio(r.scale), title = tr('Noteicēja mērogs', 'Reader scale');
        if (readerFixed()) return '<span class="rwm-layer rwm-reader is-locked" id="rwm-reader-fixed"><span>' + title + '</span> <b>' + E(now ? name(now) : '') + '</b></span>';
        const hint = rule.x === 0 ? ' title="' + tr('Kad noteicējs ir atvērts, mērogu vairs nevar mainīt.', 'Once the reader is open, its scale cannot be changed.') + '"' : '';
        return '<label class="rwm-layer rwm-reader"' + hint + '><span>' + title + '</span>' + (rule.m === 'manual' ? '<input id="rwm-reader" type="text" inputmode="numeric" maxlength="12" size="9" placeholder="1:" value="' + (now ? ratio(now.scale) : '') + '">'
            : '<select id="rwm-reader"><option value=""' + (now ? '' : ' selected') + ' disabled>' + tr('Izvēlieties…', 'Choose…') + '</option>' + readerOffer(rule).map(r => '<option value="' + E(r.id) + '"' + (r.id === now?.id ? ' selected' : '') + '>' + E(name(r)) + '</option>').join('') + '</select>') + '</label>';
    }
    // The map and the instruments are shown together, once the first view is drawn. A slow or dead server does not hold
    // the work back: after a while, or when the engine says that the map does not load, the engine's own notice is shown.
    const MAP_WAIT = 5000;
    function waitForMap(own) {
        const started = Date.now(), canvas = $id('rwm-canvas');
        const drawn = () => {
            const problem = canvas.querySelector('.vce-status:not(.is-loading)');
            if (!own.data.online || problem || !canvas.querySelector('.leaflet-tile-pane')) return true;
            const tiles = [...canvas.querySelectorAll('.leaflet-tile')];
            return tiles.length > 0 && tiles.every(tile => tile.classList.contains('leaflet-tile-loaded'));
        };
        const step = () => {
            if (session !== own || !own.map) return;
            if (!drawn() && Date.now() - started < MAP_WAIT) return setTimeout(step, 100);
            own.shown = true; paint();
        };
        setTimeout(step, 100);
    }
    // For the boot screen at the start of the work (family.js): nothing half-made is left behind it.
    window.routeWorkReady = () => !session || !working(publicTask) || !(session.status === 'loading' || session.status === 'ready' && !session.shown);
    function dropMap() {
        closeMethods(); closeLook(); hideCompassNotice();
        session?.tools?.destroy?.();
        session?.map?.destroy();
        if (session) { session.tools = session.map = null; session.shown = false; }
    }
    // What two fingers turn matters only while turning is free; a locked part stays still and they turn the other one.
    function applyTwist() {
        const { tools, ui } = session, lock = tools.lock?.('compass');
        tools.setTwistTarget?.(lock?.base || lock?.scale ? 'both' : ui.twist || 'both');
    }
    // What the compass edge measures, said for 7 seconds every time the compass is opened. It lies over the page and takes no presses.
    const COMPASS_NOTICE = 7000;
    let compassTimer = 0;
    function compassText() {
        if (session.project.source.georef === 'none') return tr('Šai kartei nav mēroga: lineāls attālumu dabā nerāda', 'This map has no scale: the ruler does not show ground distance');
        // A compass that is larger or smaller than the map's scale turns true bearings, but its centimetres and its coordinate corner measure nothing.
        return session.tools.getState().compass.fitted === false ? tr('Kompasa malas mēri der tikai kartes mērogā. Lai ar tiem mērītu, nospiediet «Kompass kartes mērogā».', 'The compass edge measures only in the map scale. To use it, press “Compass to map scale”.')
            : tr('Kompasa malas mērogs ', 'Compass edge scale ') + ratio(BASE_SCALE);
    }
    function showCompassNotice() {
        hideCompassNotice();
        const notice = document.createElement('div');
        notice.id = 'rwm-compass-notice'; notice.className = 'route-toast'; notice.setAttribute('role', 'status');
        notice.style.top = Math.round(pane.querySelector('.rwm-body').getBoundingClientRect().top) + 10 + 'px';
        document.body.append(notice);
        notice.textContent = compassText();
        compassTimer = setTimeout(hideCompassNotice, COMPASS_NOTICE);
    }
    function hideCompassNotice() { clearTimeout(compassTimer); $id('rwm-compass-notice')?.remove(); }
    let noteTimer = 0;
    function mapNote(text) {
        const note = $id('rwm-note');
        if (!note || !text) return;
        note.textContent = text; note.hidden = false;
        clearTimeout(noteTimer); noteTimer = setTimeout(() => { note.hidden = true; }, 8000);
    }
    // Some maps have their own grid in the picture. Without a word a hidden grid, or another one over it, looks like a fault.
    function printedGrid() {
        const { grid, layers } = shownProject(), printed = !!session.data.online && !!mapEngine.printedGridNote?.(layers[0]?.id, grid.type);
        if (printed) mapNote(grid.type === 'mgrs' ? tr('Šajā kartē ir iedrukāts arī LKS-92 kilometru režģis, tāpēc redzami divi režģi.', 'This map also has a printed LKS-92 kilometre grid, so two grids are visible.')
            : tr('Šajā kartē ir iedrukāts LKS-92 kilometru režģis, to izslēgt nevar.', 'This map has a printed LKS-92 kilometre grid, and it cannot be turned off.'));
        else $id('rwm-note').hidden = true;
    }

    function mount() {
        if (pane) return;
        pane = document.createElement('section');
        pane.id = 'rwm-pane';
        pane.innerHTML = '<div class="rwm-bar"><div class="rwm-tools" id="rwm-tools"></div><p id="rwm-task-scale" hidden></p><span id="rwm-time" class="timer" aria-hidden="true" hidden></span><div class="rwm-views" id="rwm-views"></div></div>' +
            '<div class="rwm-body"><div id="rwm-canvas"></div><div class="rwm-notes" data-vce-cover><p id="rwm-system" hidden></p><p id="rwm-screen-scale" hidden></p><p id="rwm-scale" hidden></p></div><p id="rwm-note" role="status" hidden></p><div id="rwm-methods" role="dialog" aria-labelledby="rwm-methods-title" hidden></div><div id="rwm-look" role="dialog" aria-labelledby="rwm-look-title" hidden></div><div id="rwm-message" hidden></div></div>' +
            '<div id="rwm-divider" role="separator" tabindex="0" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100"></div>';
        const tabs = document.createElement('div');
        tabs.id = 'rwm-tabs';
        const file = document.createElement('section');
        file.id = 'rwm-file'; file.className = 'card'; file.hidden = true;
        $id('layout').before(file);
        const credits = document.createElement('p');
        credits.id = 'rwm-credits'; credits.className = 'hint'; credits.hidden = true;
        $id('layout').after(credits);
        $id('layout').after(pane, tabs);
        for (const element of [pane, tabs, file]) {
            element.addEventListener('click', onClick);
            element.addEventListener('change', onChange);
        }
        // Map credits link to other sites; following one would leave the work page.
        pane.addEventListener('click', event => { if (event.target.closest('a[href]:not([href="#"])')) event.preventDefault(); }, true);
        // The choice closes with Esc or a press beside it, and the instrument stays as it was.
        $id('rwm-methods').addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); closeMethods(true); } });
        $id('rwm-look').addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); closeLook(true); } });
        document.addEventListener('pointerdown', event => {
            if (!$id('rwm-methods').hidden && !event.target.closest('#rwm-methods, [data-rwm="tool:coordinateScale"], [data-rwm="methods"]')) closeMethods();
        }, true);
        const divider = $id('rwm-divider');
        divider.addEventListener('pointerdown', event => { event.preventDefault(); divider.setPointerCapture(event.pointerId); divider.classList.add('is-dragged'); });
        divider.addEventListener('pointermove', event => { if (divider.hasPointerCapture(event.pointerId)) setRatio(event.clientX / areaWidth()); });
        divider.addEventListener('lostpointercapture', () => { divider.classList.remove('is-dragged'); saveUi(); });
        divider.addEventListener('keydown', event => {
            const by = { ArrowLeft: -STEP, ArrowRight: STEP }[event.key];
            if (by) { event.preventDefault(); setRatio(session.ui.ratio + by); saveUi(); }
        });
        new ResizeObserver(() => session?.map?.resize()).observe($id('rwm-canvas'));
    }
    const areaWidth = () => innerWidth - (document.body.classList.contains('calc-docked') ? Math.min(380, innerWidth * 0.42) : 0);
    function setRatio(value) {
        const width = areaWidth();
        session.ui.ratio = Math.max(MAP_MIN / width, Math.min(1 - CARD_MIN / width, value));
        paintSize();
    }
    function paintSize() {
        const root = document.documentElement.style;
        root.setProperty('--rwm-ratio', session.ui.ratio.toFixed(4));
        root.setProperty('--rwm-top', Math.round($id('top').getBoundingClientRect().height) + 'px');
        $id('rwm-divider').setAttribute('aria-valuenow', String(Math.round(session.ui.ratio * 100)));
    }

    // Without the permission to zoom only the place goes back to the start.
    function wholeMap() {
        const { map, data } = session, { zoom } = map.getView();
        if (data.online) map.setView({ ...startView(data.online, $id('rwm-canvas')), ...(control('zoom') ? {} : { zoom }) });
        else { map.fit(); if (!control('zoom')) map.setView({ ...map.getView(), zoom }); }
    }

    function setView(next) {
        session.ui.view = next; saveUi(); paint();
        if (next !== 'map') return;
        $id('rwm-tabs').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
    }
    const hasMethods = () => typeof session.tools?.setMethod === 'function' && Array.isArray(mapEngine.coordinateMethods);
    const words = item => uiLanguage === 'en' && item.en || item;
    let slides = [];        // the engine's slider of a method with several views
    function openMethods() {
        closeLook();
        const menu = $id('rwm-methods'), now = isOpen('coordinateScale') ? session.tools.method('coordinateScale') : null;
        const views = method => method.views || method.ways || [{ image: method.image, text: words(method).text }], sliding = list => list.length > 1 && typeof mapEngine.createMethodSlides === 'function';
        const picture = view => '<span class="rwm-view"><img src="' + E(view.image) + '" alt=""><span>' + (words(view).title ? '<strong>' + E(words(view).title) + '</strong> ' : '') + E(words(view).text) + '</span></span>';
        fill(menu, '<div class="rwm-methods-head"><h2 id="rwm-methods-title">' + tr('Kā noteiksiet koordinātas?', 'How will you read the coordinates?') + '</h2>' +
            '<button type="button" class="rwm-btn" data-rwm="methods" aria-label="' + tr('Aizvērt', 'Close') + '">' + glyph('M6 6l12 12M18 6L6 18') + '</button></div><div class="rwm-methods-list">' +
            // Names, explanations and pictures come from the engine, so that Virtual Compass and RouteWrite say the same.
            mapEngine.coordinateMethods.map((method, i) => {
                const id = 'rwm-method-' + i;
                return '<section class="rwm-method' + (now === method.id ? ' is-chosen' : '') + '" aria-labelledby="' + id + '"><h3 id="' + id + '">' + (i + 1) + '. ' + E(words(method).title) + '</h3>' +
                    '<button type="button" class="rwm-choose" data-rwm="method:' + E(method.id) + '" aria-pressed="' + (now === method.id) + '" aria-describedby="' + id + '">' + (now === method.id ? tr('Izvēlēta', 'Chosen') : tr('Izvēlēties', 'Choose')) + '</button>' +
                    (sliding(views(method)) ? '<div class="rwm-slides"></div>' : views(method).map(picture).join('')) + '</section>';
            }).join('') + '</div>' +
            // The two exact positions are the standard. As in V1, only a chosen position can be unlocked for turning by hand.
            (now ? '<button type="button" class="rwm-method-free" data-rwm="method:free">' + tr('Atbloķēt griešanu', 'Unlock turning') + '</button>' : ''));
        slides = mapEngine.coordinateMethods.map(views).filter(sliding).map(list => mapEngine.createMethodSlides(list, { lang: uiLanguage === 'en' ? 'en' : 'lv' }));
        menu.querySelectorAll('.rwm-slides').forEach((place, i) => place.append(slides[i].element));
        menu.hidden = false;
        paintTools();
        menu.querySelector('.rwm-choose[aria-pressed=true], .rwm-choose')?.focus({ preventScroll: true });
    }

    function closeMethods(focus) {
        const menu = $id('rwm-methods');
        if (!menu || menu.hidden) return;
        menu.hidden = true;
        for (const slider of slides) slider.destroy();
        slides = [];
        fill(menu, '');
        if (session?.map) paintTools();
        if (focus) $id('rwm-tools').querySelector('[data-rwm="tool:coordinateScale"]')?.focus({ preventScroll: true });
    }
    function onClick(event) {
        const button = event.target.closest('[data-rwm]');
        if (!button || !session) return;
        const [action, value] = button.dataset.rwm.split(':');
        if (action === 'view') setView(value);
        else if (action === 'look') { if ($id('rwm-look').hidden) openLook(); else closeLook(true); }
        else if (action === 'look-of') openLook(value);
        else if (action === 'fit') wholeMap();
        else if (action === 'grid') { session.ui.grid = !session.ui.grid; saveUi(); session.map.update({ project: shownProject() }); printedGrid(); paintTools(); }
        else if (action === 'compass-fit') { session.tools.fit('compass'); hideCompassNotice(); session.ui.tools = session.tools.getState(); saveUi(); paintTools(); }
        else if (action === 'retry') load();
        else if ((action === 'methods' || action === 'method' || action === 'tool' && value === 'coordinateScale') && !readerReady()) askForReader();
        else if (action === 'method' && session.tools) {
            session.ui.readerUsed = true;
            session.tools.setMethod('coordinateScale', value === 'free' ? null : value);
            session.tools.show('coordinateScale');
            session.ui.tools = session.tools.getState(); saveUi(); closeMethods(true);
        }
        else if (action === 'methods') { if ($id('rwm-methods').hidden) openMethods(); else closeMethods(true); }
        else if (action === 'tool' && value === 'coordinateScale' && hasMethods() && !isOpen(value)) { if ($id('rwm-methods').hidden) openMethods(); else closeMethods(true); }
        else if (action === 'tool' && session.tools) { if (value === 'coordinateScale') session.ui.readerUsed = true; session.tools[isOpen(value) ? 'hide' : 'show'](value); session.ui.tools = session.tools.getState(); saveUi(); paintTools(); if (value === 'compass') isOpen(value) ? showCompassNotice() : hideCompassNotice(); }
    }
    function onChange(event) {
        if (!session) return;
        if (event.target.matches('[data-rwm-file]')) { const file = event.target.files[0]; if (file) load(file); }
        else if (event.target.id === 'rwm-reader') chooseReader(event.target.value);
        else if (event.target.id === 'rwm-twist') { session.ui.twist = event.target.value; applyTwist(); saveUi(); }
        else if (event.target.id === 'rwm-lock') {
            const { value } = event.target;
            session.tools.setLock('compass', { base: ['base', 'all'].includes(value), scale: ['scale', 'all'].includes(value) });
            applyTwist(); session.ui.tools = session.tools.getState(); saveUi(); paintTools();
            $id('rwm-lock')?.focus({ preventScroll: true });
        }
        else if (event.target.id === 'rwm-layer') { session.ui.layer = event.target.value; saveUi(); session.map.update({ project: shownProject() }); printedGrid(); }
    }
    const isOpen = id => !!session.tools?.isVisible(id);

    // Writes only when the text differs: RouteWrite has observers on the whole page.
    const fill = (element, html) => { if (element.rwmHtml !== html) { element.rwmHtml = html; element.innerHTML = html; } };
    const button = (action, label, icon, pressed) => '<button type="button" class="rwm-btn" data-rwm="' + action + '" title="' + E(label) + '" aria-label="' + E(label) + '"' +
        (pressed === undefined ? '' : ' aria-pressed="' + pressed + '"') + '>' + icon + '<span>' + E(label) + '</span></button>';
    function paintTools() {
        const { map, tools, data, ui, shown } = session;
        let html = '';
        if (map && shown) {
            if (tools) for (const id of allowed()) html += button('tool:' + id, tr(TOOLS[id][0], TOOLS[id][1]), glyph(TOOLS[id][2]), isOpen(id)) + (id === 'coordinateScale' ? readerField() : '');
            if (isOpen('coordinateScale') && hasMethods()) html += button('methods', tr('Noteikšanas metode', 'Reading method'), glyph('M4 4h7v7H4zM13 13h7v7h-7zM13 4h7v7h-7M4 13h7v7H4z'), !$id('rwm-methods').hidden);
            if (lookOf && !isOpen(lookOf)) setTimeout(closeLook);
            if (Object.keys(TOOLS).some(id => canLook(id) && isOpen(id))) html += button('look', tr('Izskats', 'Look'), glyph('M4 7h9M17 7h3M4 17h3M11 17h9M15 9.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4zM9 19.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z'), !$id('rwm-look').hidden);
            if (isOpen('compass')) {
                // Two fingers may enlarge the compass; this brings it back to the size that fits the map.
                if (session.project.source.georef !== 'none') html += button('compass-fit', tr('Kompass kartes mērogā', 'Compass to map scale'), glyph('M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3M12 5v14'));
                const held = tools.lock?.('compass'), lock = held?.base ? held.scale ? 'all' : 'base' : held?.scale ? 'scale' : 'free';
                if (held) html += '<label class="rwm-layer' + (lock === 'free' ? '' : ' is-locked') + '"><span>' + tr('Kompasa griešana', 'Compass turning') + '</span><select id="rwm-lock">' +
                    [['free', 'Griešana brīva', 'Turning free'], ['base', 'Bāze bloķēta', 'Base locked'], ['scale', 'Skala bloķēta', 'Dial locked'], ['all', 'Griešana bloķēta', 'Turning locked']]
                        .map(([id, lv, en]) => '<option value="' + id + '"' + (id === lock ? ' selected' : '') + '>' + tr(lv, en) + '</option>').join('') + '</select></label>';
                if (lock === 'free' && touch() && tools.setTwistTarget) html += '<label class="rwm-layer"><span>' + tr('Divi pirksti griež', 'Two fingers turn') + '</span><select id="rwm-twist">' + [['both', 'visu kompasu', 'the whole compass'], ['base', 'tikai bāzi', 'only the base'], ['scale', 'tikai skalu', 'only the dial']]
                    .map(([id, lv, en]) => '<option value="' + id + '"' + (id === tools.twistTarget ? ' selected' : '') + '>' + tr(lv, en) + '</option>').join('') + '</select></label>';
            }
            if (control('grid') && session.project.grid.type !== 'none') html += button('grid', tr('Režģis', 'Grid'), glyph('M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16'), ui.grid);
            if (control('pan') || control('zoom')) html += button('fit', control('zoom') ? tr('Visa karte', 'Whole map') : tr('Kartes sākuma vieta', 'Starting place'), glyph('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'));
            if (control('layers') && data.online) {
                const current = ui.layer || data.online.layerId;
                html += '<label class="rwm-layer"><span>' + tr('Kartes veids', 'Map type') + '</span><select id="rwm-layer">' + layerChoice()
                    .map(l => '<option value="' + E(l.id) + '"' + (l.id === current ? ' selected' : '') + '>' + E(l.title) + '</option>').join('') + '</select></label>';
            }
        }
        fill($id('rwm-tools'), html);
        // The ruler follows the scale of the task, which always stands above the map.
        const note = $id('rwm-scale'), geographic = !!map && session.project.source.georef !== 'none';
        const line = !geographic && isOpen('ruler') && tr('Šai kartei nav mēroga: lineāls attālumu dabā nerāda', 'This map has no scale: the ruler does not show ground distance');
        note.hidden = !line;
        fill(note, line || '');
        paintTaskScale(!!map && shown, geographic);
        paintSystem(geographic);
        paintScreenScale();
        // The messages on the map, the engine's own about loading too, stand below the lines in the corner.
        const notes = $id('rwm-canvas').nextElementSibling;
        if (notes.offsetHeight) notes.parentElement.style.setProperty('--vce-status-top', notes.offsetHeight + 18 + 'px');
    }
    const ratio = value => '1:' + String(value).replace(/\B(?=(\d{3})+$)/g, ' ');
    // The scale of the published task: it comes with the task, so zooming or changing the map type never changes it.
    function paintTaskScale(ready, geographic) {
        const label = $id('rwm-task-scale'), scale = +session.mp.s;
        label.hidden = !ready || !scale;
        fill(label, label.hidden ? '' : '<span>' + tr('Kartes mērogs:', 'Map scale:') + '</span> <b>' + (geographic ? ratio(scale) : tr('nav noteikts', 'not set')) + '</b>');
    }
    // The answers of a card are always LKS-92, whatever grid is drawn. A task published earlier may still have an MGRS grid: then both are named.
    function paintSystem(geographic) {
        const label = $id('rwm-system');
        label.hidden = !geographic;
        const sim = simulation();
        fill(label, !geographic ? '' : sim ? E(sim.title) + '<br>' + E(sim.text) : session.project.grid.type === 'mgrs' && session.ui.grid ? tr('Režģis kartē: MGRS. Atbildes kartītē: LKS-92', 'Grid on the map: MGRS. Answers on the card: LKS-92')
            : tr('Koordinātas: LKS-92', 'Coordinates: LKS-92'));
    }
    // How large the map is on this screen right now. It is only information: distances belong to the scale of the task.
    function paintScreenScale() {
        const label = $id('rwm-screen-scale'), now = session?.map?.getScale?.();
        if (!label) return;
        label.hidden = !now;
        if (!now) return;
        // With a simulated grid every scale the participant sees belongs to the simulated one.
        const sim = simulation(), seen = sim ? now * sim.scale / sim.realScale : now;
        const step = 10 ** Math.max(0, Math.floor(Math.log10(seen)) - 1);
        fill(label, tr('Ekrānā ap ', 'On screen about ') + ratio(Math.round(seen / step) * step));
    }
    const askFile = () => '<h2>' + tr('Šim uzdevumam vajag kartes failu', 'This task needs a map file') + '</h2><p class="muted mt-s">' +
        tr('Izvēlieties failu, ko saņēmāt no vadītāja.', 'Choose the file you received from the instructor.') +
        (working(publicTask) && publicTask.strict ? ' ' + tr('Darbs jau ir sākts: faila izvēli rīks var ieskaitīt kā iziešanu no darba lapas. Brīdiniet vadītāju.', 'The work has started: choosing a file may count as leaving the page. Tell the instructor first.') : '') + '</p>' +
        (session.error ? '<p class="field-err" role="alert">' + E(session.error) + '</p>' : '') +
        '<label class="rwm-pick mt"><span>' + tr('Kartes fails', 'Map file') + '</span><input type="file" data-rwm-file></label>';
    function paint() {
        const task = publicTask, on = working(task), now = on ? view() : 'off', body = document.body.classList;
        for (const name of ['split', 'map', 'card']) body.toggle('rwm-' + name, now === name);
        body.toggle('rwm-narrow', on && !wide());
        if (now === 'off' || now === 'card') { closeMethods(); closeLook(); hideCompassNotice(); }
        const covered = now === 'map';
        for (const id of ['main', 'foot']) $id(id).inert = covered;
        // Pre-start is the safe moment to choose a file: fair-work supervision is not counting yet.
        const file = $id('rwm-file'), early = !on && session.status === 'file' && subview !== 'sent' && lockedUntil <= Date.now();
        file.hidden = !early;
        fill(file, early ? askFile() : '');
        if (!on) return;
        paintSize();
        pane.setAttribute('aria-label', tr('Karte', 'Map'));
        $id('rwm-divider').setAttribute('aria-label', tr('Kartes un kartītes platums', 'Map and card width'));
        const message = $id('rwm-message'), { status } = session;
        message.hidden = status === 'ready' && session.shown;
        fill(message, status === 'loading' || status === 'ready' ? '<p role="status">' + tr('Ielādē karti…', 'Loading the map…') + '</p>' : status === 'file' ? askFile() : status === 'error'
            ? '<p role="alert">' + E(session.error) + '</p><p class="muted mt-s">' + tr('Kartītes atbildes ir saglabātas, darbu var turpināt.', 'Your answers are saved and you can go on with the card.') + '</p><button type="button" class="mt" data-rwm="retry">' + tr('Mēģināt vēlreiz', 'Try again') + '</button>' : '');
        if (status === 'ready' && !session.map) {
            try { createMap(); } catch (error) { console.error(error); session.status = 'error'; session.error = tr('Karti neizdevās atvērt.', 'The map could not be opened.'); return paint(); }
        }
        paintTools();
        const mapFull = tr('Paplašināt karti', 'Enlarge the map'), cardFull = tr('Paplašināt kartīti', 'Enlarge the card'), both = tr('Rādīt abus', 'Show both');
        const grow = glyph('M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7'), halves = glyph('M3 5h18v14H3zM12 5v14');
        fill($id('rwm-views'), !wide() ? '' : now === 'map' ? button('view:split', both, halves) : button('view:card', cardFull, glyph('M3 5h18v14H3zM8 5v14M16 9l-3 3 3 3')) + button('view:map', mapFull, grow));
        const tab = (name, label, icon) => '<button type="button" data-rwm="view:' + name + '" aria-pressed="' + (now === name) + '">' + icon + '<span>' + label + '</span></button>';
        const mapIcon = glyph('M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14');
        fill($id('rwm-tabs'), wide() ? (now === 'card' ? tab('split', tr('Karte', 'Map'), mapIcon) : '')
            : tab('map', tr('Karte', 'Map'), mapIcon) + tab('card', tr('Kartīte', 'Card'), glyph('M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14')));
        $id('rwm-tabs').setAttribute('role', 'group');
        $id('rwm-tabs').setAttribute('aria-label', tr('Karte vai kartīte', 'Map or card'));
        paintTime();
    }
    // The card's own timer is covered while the map fills the screen.
    function paintTime() {
        const time = $id('rwm-time');
        if (!time || !session) return;
        const source = document.body.classList.contains('rwm-map') ? $id('timer') : null;
        time.hidden = !source;
        if (source && time.textContent !== source.textContent) { time.textContent = source.textContent; time.className = source.className; }
    }

    // During the work the credits on the map are plain text; the licence link opens once the work is sent.
    // RouteWrite clears the task by then, so the page remembers whether its map could show OpenStreetMap data.
    let osm = false;
    function paintCredits() {
        const credits = $id('rwm-credits');
        if (!credits) return;
        const { data } = session || {};
        if (data) osm = !!data.online && mapEngine.layers().some(l => (l.id === data.online.layerId || data.online.overlays.includes(l.id) || control('layers')) && /OpenStreetMap/.test(l.attribution));
        else if (publicTask) osm = false;
        const sent = osm && standalone && page === 'student' && subview === 'sent';
        credits.hidden = !sent;
        fill(credits, sent ? tr('Kartes dati: ', 'Map data: ') + '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a>' : '');
    }
    function sync() {
        paintCredits();
        const task = taskWithMap();
        if (session && (!task || session.id !== task.id || session.ui.attempt !== attempt)) {
            dropMap(); session = null; seen = '';
            for (const name of ['split', 'map', 'card', 'narrow']) document.body.classList.remove('rwm-' + name);
            for (const id of ['main', 'foot']) $id(id).inert = false;
            $id('rwm-file').hidden = true;
        }
        if (!task || !attempt) return;
        if (!session) {
            session = { id: task.id, mp: task.mp, status: '', error: '', map: null, tools: null };
            session.ui = loadUi();
            mount();
            load();
            return;
        }
        // A warning or another step of the work must not stay hidden behind the map.
        const state = subview + '|' + (noticeTone ? notice : '');
        if (seen && state !== seen && session.ui.view === 'map') session.ui.view = wide() ? 'split' : 'card';
        seen = state;
        paint();
    }

    const baseRender = render;
    render = function () { const result = baseRender.apply(this, arguments); sync(); return result; };
    addEventListener('resize', () => { if (session) paint(); });
    setInterval(paintTime, 500);
    if (typeof appReady !== 'undefined') Promise.resolve(appReady).then(sync, () => { });
})();
