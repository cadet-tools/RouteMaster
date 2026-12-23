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
            layer: saved?.layer || null, twist: ['base', 'scale'].includes(saved?.twist) ? saved.twist : null, grid: saved?.grid !== false,
            // How far the compass dial is turned away at first: the participant orients it. One number for the whole attempt, so opening it again gives nothing away.
            dial: Number.isInteger(saved?.dial) ? saved.dial : 40 + Math.floor(Math.random() * 281) };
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
            own.data = got.data; own.image = got.image; own.project = routeMapParticipant.toProject(got.data); own.status = 'ready';
        } catch (error) {
            if (session !== own) return;
            own.status = file || error?.code === 'missing' ? 'file' : 'error';
            own.error = file || error?.code !== 'missing' ? error?.message || tr('Karti neizdevās atvērt.', 'The map could not be opened.') : '';
        }
        sync();
    }

    function shownProject() {
        const { project, ui } = session, out = { ...project };
        if (control('layers') && mapEngine.layers().some(l => l.id === ui.layer)) out.layers = [{ id: ui.layer, visible: true, opacity: 1 }, ...project.layers.slice(1)];
        if (control('grid') && !ui.grid) out.grid = { type: 'none' };
        return out;
    }
    function createMap() {
        const own = session, canvas = $id('rwm-canvas'), { data, image, ui } = own;
        dropMap();
        const start = ui.map || (data.online ? startView(data.online, canvas) : null);
        own.map = mapEngine.createMap(canvas, { project: { ...shownProject(), view: start }, readOnly: true, assets: image ? { [data.image.assetId]: image } : {},
            controls: { zoom: control('zoom'), pan: control('pan') }, ...(data.online ? { bounds: data.online.bounds } : {}) });
        own.map.on('viewChanged', ({ view }) => { ui.map = view; saveUi(); paintScreenScale(); });
        own.map.on('layerError', ({ error }) => mapNote(error?.code === 'tile-failed'
            ? tr('Daļa kartes neielādējās. Pārbaudiet internetu.', 'Part of the map did not load. Check the connection.') : error?.message || ''));
        const tools = allowed();
        if (tools.length && typeof mapEngine.createInstruments === 'function') {
            // `scale` is the scale of the card: one centimetre of the ruler is then the same distance as on a printed map.
            // The participant reads the drawn scale; the engine gives no measured value on screen or in events.
            own.tools = mapEngine.createInstruments(own.map, { allowed: tools, scale: +own.mp.s || BASE_SCALE, compassStart: { dialDeg: ui.dial, size: 'panel' } });
            if (ui.tools) try { own.tools.setState(ui.tools); } catch { ui.tools = null; }
            if (ui.twist && own.tools.setTwistTarget) own.tools.setTwistTarget(ui.twist);
            own.tools.on('change', () => { ui.tools = own.tools.getState(); saveUi(); paintTools(); });
        }
    }
    function dropMap() {
        closeMethods();
        session?.tools?.destroy?.();
        session?.map?.destroy();
        if (session) session.tools = session.map = null;
    }
    let noteTimer = 0;
    function mapNote(text) {
        const note = $id('rwm-note');
        if (!note || !text) return;
        note.textContent = text; note.hidden = false;
        clearTimeout(noteTimer); noteTimer = setTimeout(() => { note.hidden = true; }, 8000);
    }

    function mount() {
        if (pane) return;
        pane = document.createElement('section');
        pane.id = 'rwm-pane';
        pane.innerHTML = '<div class="rwm-bar"><div class="rwm-tools" id="rwm-tools"></div><p id="rwm-task-scale" hidden></p><span id="rwm-time" class="timer" aria-hidden="true" hidden></span><div class="rwm-views" id="rwm-views"></div></div>' +
            '<div class="rwm-body"><div id="rwm-canvas"></div><div class="rwm-notes"><p id="rwm-screen-scale" hidden></p><p id="rwm-scale" hidden></p></div><p id="rwm-note" role="status" hidden></p><div id="rwm-methods" role="dialog" aria-labelledby="rwm-methods-title" hidden></div><div id="rwm-message" hidden></div></div>' +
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
        swipeSlides($id('rwm-methods'));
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
    function openMethods() {
        const menu = $id('rwm-methods'), now = isOpen('coordinateScale') ? session.tools.method('coordinateScale') : null;
        const picture = view => '<span class="rwm-view"><img src="' + E(view.image) + '" alt="" draggable="false"><span>' + (words(view).title ? '<strong>' + E(words(view).title) + '</strong> ' : '') + E(words(view).text) + '</span></span>';
        fill(menu, '<div class="rwm-methods-head"><h2 id="rwm-methods-title">' + tr('Kā noteiksiet koordinātas?', 'How will you read the coordinates?') + '</h2>' +
            '<button type="button" class="rwm-btn" data-rwm="methods" aria-label="' + tr('Aizvērt', 'Close') + '">' + glyph('M6 6l12 12M18 6L6 18') + '</button></div><div class="rwm-methods-list">' +
            // Names, explanations and pictures come from the engine, so that Virtual Compass and RouteWrite say the same.
            mapEngine.coordinateMethods.map((method, i) => {
                const views = method.views || method.ways || [{ image: method.image, text: words(method).text }], id = 'rwm-method-' + i;
                return '<section class="rwm-method' + (now === method.id ? ' is-chosen' : '') + '" aria-labelledby="' + id + '"><h3 id="' + id + '">' + (i + 1) + '. ' + E(words(method).title) + '</h3>' +
                    '<button type="button" class="rwm-choose" data-rwm="method:' + E(method.id) + '" aria-pressed="' + (now === method.id) + '" aria-describedby="' + id + '">' + (now === method.id ? tr('Izvēlēta', 'Chosen') : tr('Izvēlēties', 'Choose')) + '</button>' +
                    (views.length > 1 ? slider(views, picture) : picture(views[0])) + '</section>';
            }).join('') + '</div>' +
            // The two exact positions are the standard. As in V1, only a chosen position can be unlocked for turning by hand.
            (now ? '<button type="button" class="rwm-method-free" data-rwm="method:free">' + tr('Atbloķēt griešanu', 'Unlock turning') + '</button>' : ''));
        menu.hidden = false;
        paintTools();
        slide = 0; turnSlides(!matchMedia('(prefers-reduced-motion: reduce)').matches);
        menu.querySelector('.rwm-choose[aria-pressed=true], .rwm-choose')?.focus({ preventScroll: true });
    }

    // One picture of a method at a time. The pictures follow by themselves until the participant takes over.
    let slide = 0, slideTimer = 0;
    const slides = () => [...$id('rwm-methods').querySelectorAll('.rwm-slides .rwm-view')];
    const slider = (views, picture) => '<div class="rwm-slider"><div class="rwm-slides">' + views.map(picture).join('') + '</div><div class="rwm-slider-bar">' +
        '<button type="button" class="rwm-step" data-rwm="slide:back" aria-label="' + tr('Iepriekšējais attēls', 'Previous picture') + '">' + glyph('M15 5l-7 7 7 7') + '</button>' +
        views.map((_, i) => '<button type="button" class="rwm-dot" data-rwm="slide:' + i + '" aria-label="' + tr('Attēls ', 'Picture ') + (i + 1) + tr(' no ', ' of ') + views.length + '"></button>').join('') +
        '<button type="button" class="rwm-step" data-rwm="slide:next" aria-label="' + tr('Nākamais attēls', 'Next picture') + '">' + glyph('M9 5l7 7-7 7') + '</button>' +
        '<button type="button" class="rwm-step" data-rwm="slide:play"></button></div></div>';
    // Time to look at the picture and to read the text under it.
    const readingTime = view => 3500 + 70 * view.textContent.length;
    function turnSlides(auto) {
        clearTimeout(slideTimer); slideTimer = 0;
        const all = slides();
        if (!all.length) return;
        slide = (slide + all.length) % all.length;
        all.forEach((view, i) => view.classList.toggle('is-shown', i === slide));
        $id('rwm-methods').querySelectorAll('.rwm-dot').forEach((dot, i) => dot.setAttribute('aria-current', i === slide));
        const play = $id('rwm-methods').querySelector('[data-rwm="slide:play"]');
        play.setAttribute('aria-label', auto ? tr('Apturēt attēlu maiņu', 'Pause the pictures') : tr('Mainīt attēlus automātiski', 'Play the pictures'));
        fill(play, auto ? glyph('M9 6v12M15 6v12') : glyph('M8 5l11 7-11 7z'));
        if (auto) slideTimer = setTimeout(() => { slide++; turnSlides(true); }, readingTime(all[slide]));
    }
    function onSlide(value) {
        if (value === 'play') return turnSlides(!slideTimer);
        slide = value === 'next' ? slide + 1 : value === 'back' ? slide - 1 : +value;
        turnSlides(false);
    }
    function swipeSlides(menu) {
        let from = null;
        menu.addEventListener('pointerdown', event => { from = event.target.closest('.rwm-slides') && event.isPrimary ? event.clientX : null; });
        menu.addEventListener('pointerup', event => {
            const by = from === null ? 0 : event.clientX - from;
            from = null;
            if (Math.abs(by) > 30) onSlide(by < 0 ? 'next' : 'back');
        });
    }
    function closeMethods(focus) {
        const menu = $id('rwm-methods');
        if (!menu || menu.hidden) return;
        menu.hidden = true;
        clearTimeout(slideTimer); slideTimer = 0;
        if (session?.map) paintTools();
        if (focus) $id('rwm-tools').querySelector('[data-rwm="tool:coordinateScale"]')?.focus({ preventScroll: true });
    }
    function onClick(event) {
        const button = event.target.closest('[data-rwm]');
        if (!button || !session) return;
        const [action, value] = button.dataset.rwm.split(':');
        if (action === 'view') setView(value);
        else if (action === 'fit') wholeMap();
        else if (action === 'grid') { session.ui.grid = !session.ui.grid; saveUi(); session.map.update({ project: shownProject() }); paintTools(); }
        else if (action === 'compass-fit') { session.tools.fit('compass'); session.ui.tools = session.tools.getState(); saveUi(); }
        else if (action === 'retry') load();
        else if (action === 'methods') { if ($id('rwm-methods').hidden) openMethods(); else closeMethods(true); }
        else if (action === 'slide') onSlide(value);
        else if (action === 'method' && session.tools) {
            session.tools.setMethod('coordinateScale', value === 'free' ? null : value);
            session.tools.show('coordinateScale');
            session.ui.tools = session.tools.getState(); saveUi(); closeMethods(true);
        }
        else if (action === 'tool' && value === 'coordinateScale' && hasMethods() && !isOpen(value)) { if ($id('rwm-methods').hidden) openMethods(); else closeMethods(true); }
        else if (action === 'tool' && session.tools) { session.tools[isOpen(value) ? 'hide' : 'show'](value); session.ui.tools = session.tools.getState(); saveUi(); paintTools(); }
    }
    function onChange(event) {
        if (!session) return;
        if (event.target.matches('[data-rwm-file]')) { const file = event.target.files[0]; if (file) load(file); }
        else if (event.target.id === 'rwm-twist') { session.ui.twist = event.target.value; session.tools.setTwistTarget(session.ui.twist); saveUi(); }
        else if (event.target.id === 'rwm-layer') { session.ui.layer = event.target.value; saveUi(); session.map.update({ project: shownProject() }); }
    }
    const isOpen = id => !!session.tools?.isVisible(id);

    // Writes only when the text differs: RouteWrite has observers on the whole page.
    const fill = (element, html) => { if (element.rwmHtml !== html) { element.rwmHtml = html; element.innerHTML = html; } };
    const button = (action, label, icon, pressed) => '<button type="button" class="rwm-btn" data-rwm="' + action + '" title="' + E(label) + '" aria-label="' + E(label) + '"' +
        (pressed === undefined ? '' : ' aria-pressed="' + pressed + '"') + '>' + icon + '<span>' + E(label) + '</span></button>';
    function paintTools() {
        const { map, tools, data, ui } = session;
        let html = '';
        if (map) {
            if (tools) for (const id of allowed()) html += button('tool:' + id, tr(TOOLS[id][0], TOOLS[id][1]), glyph(TOOLS[id][2]), isOpen(id));
            if (isOpen('coordinateScale') && hasMethods()) html += button('methods', tr('Noteikšanas metode', 'Reading method'), glyph('M4 4h7v7H4zM13 13h7v7h-7zM13 4h7v7h-7M4 13h7v7H4z'), !$id('rwm-methods').hidden);
            if (isOpen('compass')) {
                // Two fingers may enlarge the compass; this brings it back to the size that fits the map.
                if (session.project.source.georef !== 'none') html += button('compass-fit', tr('Kompass kartes mērogā', 'Compass to map scale'), glyph('M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3M12 5v14'));
                if (touch() && tools.setTwistTarget) html += '<label class="rwm-layer"><span>' + tr('Divi pirksti griež', 'Two fingers turn') + '</span><select id="rwm-twist">' + [['both', 'visu kompasu', 'the whole compass'], ['base', 'tikai bāzi', 'only the base'], ['scale', 'tikai skalu', 'only the dial']]
                    .map(([id, lv, en]) => '<option value="' + id + '"' + (id === tools.twistTarget ? ' selected' : '') + '>' + tr(lv, en) + '</option>').join('') + '</select></label>';
            }
            if (control('grid') && session.project.grid.type !== 'none') html += button('grid', tr('Režģis', 'Grid'), glyph('M4 4h16v16H4zM4 9.3h16M4 14.7h16M9.3 4v16M14.7 4v16'), ui.grid);
            if (control('pan') || control('zoom')) html += button('fit', control('zoom') ? tr('Visa karte', 'Whole map') : tr('Kartes sākuma vieta', 'Starting place'), glyph('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'));
            if (control('layers') && data.online) {
                const current = ui.layer || data.online.layerId;
                html += '<label class="rwm-layer"><span>' + tr('Kartes veids', 'Map type') + '</span><select id="rwm-layer">' + mapEngine.layers().filter(l => l.kind === 'base')
                    .map(l => '<option value="' + E(l.id) + '"' + (l.id === current ? ' selected' : '') + '>' + E(l.title) + '</option>').join('') + '</select></label>';
            }
        }
        fill($id('rwm-tools'), html);
        // The ruler follows the scale of the task, which always stands above the map. The compass edge is always 1 : 25 000.
        const note = $id('rwm-scale'), geographic = !!map && session.project.source.georef !== 'none', scale = +session.mp.s || BASE_SCALE;
        const line = geographic ? isOpen('compass') && scale !== BASE_SCALE && tr('Kompasa malas mērogs ', 'Compass edge scale ') + ratio(BASE_SCALE)
            : (isOpen('ruler') || isOpen('compass')) && tr('Šai kartei nav mēroga: lineāls attālumu dabā nerāda', 'This map has no scale: the ruler does not show ground distance');
        note.hidden = !line;
        fill(note, line || '');
        paintTaskScale(!!map, geographic);
        paintScreenScale();
    }
    const ratio = value => '1:' + String(value).replace(/\B(?=(\d{3})+$)/g, ' ');
    // The scale of the published task: it comes with the task, so zooming or changing the map type never changes it.
    function paintTaskScale(ready, geographic) {
        const label = $id('rwm-task-scale'), scale = +session.mp.s;
        label.hidden = !ready || !scale;
        fill(label, label.hidden ? '' : '<span>' + tr('Kartes mērogs:', 'Map scale:') + '</span> <b>' + (geographic ? ratio(scale) : tr('nav noteikts', 'not set')) + '</b>');
    }
    // How large the map is on this screen right now. It is only information: distances belong to the scale of the task.
    function paintScreenScale() {
        const label = $id('rwm-screen-scale'), now = session?.map?.getScale?.();
        if (!label) return;
        label.hidden = !now;
        if (!now) return;
        const step = 10 ** Math.max(0, Math.floor(Math.log10(now)) - 1);
        fill(label, tr('Ekrānā ap ', 'On screen about ') + ratio(Math.round(now / step) * step));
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
        if (now === 'off' || now === 'card') closeMethods();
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
        message.hidden = status === 'ready';
        fill(message, status === 'loading' ? '<p role="status">' + tr('Ielādē karti…', 'Loading the map…') + '</p>' : status === 'file' ? askFile() : status === 'error'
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
