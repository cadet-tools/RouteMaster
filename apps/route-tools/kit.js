// RouteTools instrumentu komplekts uz jebkuras dzinēja kartes. Zīmējumus, izmērus un griešanu dara `mapEngine`; šeit ir tikai
// pogas, bloķēšana, paziņojumi un mērīšanas līnija. Saskarne citiem moduļiem: docs/ROUTEDEMO-ROUTETOOLS.md, 3. sadaļa.
//
//   const kit = routeTools.mount({ rail, options, canvas, map, engine, project, refresh, allowed, scale, demo, saved, changed });
//   kit.decorate(project)   projekts ar mērījuma līniju, ko dod kartei
//   kit.state()             vienkāršs JSON; to pašu pieņem `saved`
//   kit.destroy()           pirms map.destroy()
//
// `demo: true` ieslēdz nolasījumus (azimutu, attālumu). Bez tā komplekts nerāda nevienu izmērītu vērtību, tāpēc uzdevumos to neieslēdz.
const routeTools = (() => {
    const { t, h, icon, button } = routeModule;
    const NOTICE = 7000, SCALE = 25000, LINE = 'rtool-line', DOT = 'rtool-dot-';
    // Sarakstu, nosaukumus un ikonas dod dzinēja reģistrs. Uzdevumā bez `allowed` ir tikai četri parastie: jaunu atļauj vadītājs.
    const USUAL = ['compass', 'coordinateScale', 'ruler', 'protractor'], registry = () => typeof mapEngine === 'undefined' ? [] : mapEngine.instrumentRegistry;
    const about = id => registry().find(item => item.id === id), name = id => { const { lv, en } = about(id)?.name || { lv: id, en: id }; return t(lv, en); };
    const ratio = value => '1:' + String(value).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
    const FREE = { base: false, scale: false, size: false, all: false };

    function mount({ rail, options, canvas, map, engine, project, refresh = () => {}, allowed = USUAL, scale = SCALE, scaleChanged = null, reader = null, demo = false, saved = null, changed = () => {}, calculators = null, compassStart }) {
        // Rāda tikai atļauto; ja tajā ir jauns reģistra instruments, tas strādā bez izmaiņām šeit.
        allowed = allowed.filter(id => engine.instruments.includes(id));
        const looks = allowed.filter(id => engine.lookIds.includes(id)), can = (id, control) => about(id)?.controls.includes(control);
        let tools = engine.createInstruments(map, { allowed, scale, compassStart }), offChange = null;
        const hasScale = () => project().source.georef !== 'none', hasGrid = () => !['none', 'scaled'].includes(project().source.georef);
        const locks = Object.fromEntries(allowed.map(id => [id, { ...FREE, ...(saved?.locks?.[id] || {}) }]));
        let unit = saved?.unit === 'mil' ? 'mil' : 'deg', reading = saved?.reading !== false, twist = saved?.twist || 'both';
        let current = scale, measuring = false, points = [], sizes = {}, dead = false, menu = null, notice = null, timer = 0, dragging = null;
        if (saved?.instruments) try { tools.setState(saved.instruments); } catch { /* bojāts ieraksts: sāk no jauna */ }
        const open = id => allowed.includes(id) && tools.isVisible(id);
        const state = () => ({ v: 1, instruments: tools.getState(), locks: JSON.parse(JSON.stringify(locks)), unit, reading, twist, ...(chosen && { reader: engine.scales.storedReader(chosen) }) });
        const angle = degrees => unit === 'mil' ? Math.round(routeCalc.toMils(degrees)) % 6400 + ' mil' : routeCalc.format(Math.round(degrees * 10) / 10 % 360, { digits: 1, en: routeModule.english }) + '°';

        // ---------- Bloķēšana ----------
        // Griešanu bloķē dzinējs. Izmēru un «visu» tas nepazīst, tāpēc tos notur šeit: izmēru atjauno uzreiz pēc žesta soļa,
        // bet pilnīgi bloķēts instruments peli un pirkstus nesaņem, un karte zem tā ir lietojama.
        const own = id => canvas.querySelector('.vci-' + id);
        const sizeOf = id => { const now = tools.getState()[id]; return now && { fitted: now.fitted, size: now.size, screen: !!now.screen }; };
        function applyLock(id) {
            const lock = locks[id];
            if (lock.all || lock.base || lock.scale || tools.getState()[id]) tools.setLock(id, { base: lock.all || lock.base, scale: lock.all || lock.scale });
            const element = own(id);
            element?.classList.toggle('rtool-held', lock.all);
            if (lock.all && element?.contains(document.activeElement)) document.activeElement.blur();
            if (element) element.querySelector('.vci-body').tabIndex = lock.all ? -1 : 0;
            sizes[id] = lock.all || lock.size ? sizes[id] || sizeOf(id) : null;
            if (id === 'compass') tools.setTwistTarget(lock.base || lock.scale ? 'both' : twist);
        }
        function setLock(id, change) {
            const lock = locks[id];
            if ('all' in change) Object.assign(lock, change.all ? { base: true, scale: id === 'compass', size: true, all: true } : FREE);
            else { Object.assign(lock, change); lock.all = false; }
            sizes[id] = null;
            applyLock(id); paint(); changed();
        }
        const lockedAny = id => { const { base, scale: dial, size, all } = locks[id]; return base || dial || size || all; };
        function holdSize() {
            for (const id of allowed) {
                const kept = sizes[id], now = kept && tools.getState()[id];
                if (!now || now.fitted === kept.fitted && now.size === kept.size) continue;
                const { screen, ...rest } = now;
                tools.setState({ [id]: { ...rest, fitted: kept.fitted, size: kept.size, ...(kept.screen && { screen: true }) } });
            }
        }
        const blockWheel = event => {
            const id = allowed.find(x => own(x)?.contains(event.target));
            if (id && locks[id].size && !event.shiftKey && !event.ctrlKey) { event.preventDefault(); event.stopImmediatePropagation(); tell(t('Izmērs ir bloķēts.', 'The size is locked.')); }
        };
        canvas.addEventListener('wheel', blockWheel, { capture: true, passive: false });
        addEventListener('pointermove', holdSize);

        // Mazā slēdzene uz kompasa: aug un griežas līdzi, bet pati paliek stāvus un ir vismaz pirksta lielumā.
        const badge = allowed.includes('compass') ? h('button', { type: 'button', class: 'rtool-badge', onclick: () => lockMenu('compass', badge) }) : null;
        if (badge) canvas.append(badge);
        function placeBadge() {
            const body = own('compass')?.querySelector('.vci-body');
            if (!badge) return;
            badge.hidden = !open('compass') || !body;
            if (badge.hidden) return;
            const box = canvas.getBoundingClientRect(), dial = body.querySelector('.vci-compass-scale').getBoundingClientRect(), base = body.querySelector('.vci-compass-base');
            // Stāvokļa leņķis ir pret ģeogrāfiskajiem ziemeļiem, bet kartes augša var būt režģa ziemeļi, tāpēc leņķi ekrānā nolasa no zīmējuma.
            const drawn = new DOMMatrix(body.style.transform), turn = Math.atan2(drawn.b, drawn.a), k = body.getBoundingClientRect().width / body.offsetWidth;
            // Vieta uz pamatnes zem zīmes, kur nav ne bultu, ne rokturu; attālums no skalas vidus pamatnes platuma daļās.
            const width = base.offsetWidth * k, dx = -0.44 * width, dy = 0.17 * width;
            badge.style.left = dial.left + dial.width / 2 - box.left + dx * Math.cos(turn) - dy * Math.sin(turn) + 'px';
            badge.style.top = dial.top + dial.height / 2 - box.top + dx * Math.sin(turn) + dy * Math.cos(turn) + 'px';
            badge.style.setProperty('--rtool-size', Math.max(20, Math.min(40, width * 0.075)) + 'px');
        }
        const follow = new MutationObserver(() => { placeBadge(); paintReading(); });
        function watch() {
            const body = own('compass')?.querySelector('.vci-body');
            if (body && !body.rtWatched) { body.rtWatched = true; follow.observe(body, { attributes: true, attributeFilter: ['style'], subtree: true }); }
        }

        // ---------- Izvēlnes ----------
        function closeMenu() { menu?.remove(); menu = null; }
        const outside = event => { if (menu && !menu.contains(event.target) && !event.target.closest('.rtool-badge,[data-rtool-lock]')) closeMenu(); };
        const escape = event => { if (event.key === 'Escape') { closeMenu(); if (measuring) setMeasuring(false); } };
        document.addEventListener('pointerdown', outside, true);
        document.addEventListener('keydown', escape);
        function lockMenu(id, anchor) {
            if (menu) return closeMenu();
            const rows = [['base', id === 'compass' ? t('Pamatnes griešana', 'Base turning') : t('Griešana', 'Turning')], id === 'compass' && ['scale', t('Skalas griešana', 'Dial turning')],
                ['size', t('Izmērs', 'Size')], ['all', t('Viss, arī vieta', 'Everything, also the place')]].filter(Boolean);
            const box = ([key, label]) => h('label', { class: 'check' }, h('input', { type: 'checkbox', 'data-lock': key, checked: locks[id][key], onchange: event => { setLock(id, { [key]: event.target.checked }); sync(); } }), label);
            const sync = () => menu?.querySelectorAll('[data-lock]').forEach(input => { input.checked = locks[id][input.dataset.lock]; });
            const both = id === 'compass' && h('button', { type: 'button', class: 'sm', 'data-lock-both': true, onclick: () => { const on = !(locks[id].base && locks[id].scale); setLock(id, { base: on, scale: on }); sync(); } }, t('Abas griešanas', 'Both turnings'));
            menu = h('div', { class: 'rtool-menu', role: 'dialog', 'aria-label': t('Bloķēt: ', 'Lock: ') + name(id) }, h('b', {}, t('Ko bloķēt', 'What to lock')), rows.map(box),
                h('div', { class: 'row' }, both, h('button', { type: 'button', class: 'sm', 'data-unlock': true, onclick: () => { setLock(id, { all: false }); sync(); } }, t('Atbloķēt visu', 'Unlock everything'))));
            canvas.parentElement.append(menu);
            const at = anchor.getBoundingClientRect(), box2 = canvas.parentElement.getBoundingClientRect();
            menu.style.left = Math.max(8, Math.min(at.left - box2.left, box2.width - menu.offsetWidth - 8)) + 'px';
            menu.style.top = Math.max(8, Math.min(at.bottom - box2.top + 6, box2.height - menu.offsetHeight - 8)) + 'px';
            menu.querySelector('input').focus({ preventScroll: true });
        }
        function methods(id) {
            const slides = [], now = tools.method(id), words = item => routeModule.english && item.en || item;
            const choose = method => { if (locks[id].all) setLock(id, { all: false }); tools.show(id); tools.setMethod(id, method); dialog.close(); after(); };
            const dialog = h('dialog', { class: 'rm-dialog rtool-methods', 'aria-label': t('Koordinātu noteikšanas metode', 'Coordinate reading method') },
                h('div', { class: 'rm-dialog-head' }, h('h2', {}, t('Kā noteikt koordinātas', 'How to read coordinates')), button('close', t('Aizvērt', 'Close'), () => dialog.close(), { class: 'ghost rtool-close' })),
                h('div', { class: 'rtool-method-list' }, engine.coordinateMethods.map((method, i) => {
                    const views = method.views || [];
                    const slide = views.length > 1 ? engine.createMethodSlides(views, { lang: routeModule.lang }) : null;
                    if (slide) slides.push(slide);
                    return h('section', { class: now === method.id ? 'on' : null }, h('h3', {}, i + 1 + '. ' + words(method).title),
                        slide ? slide.element : [h('img', { src: method.image, alt: '' }), h('p', {}, words(method).text)],
                        h('button', { type: 'button', class: now === method.id ? null : 'primary', 'data-method': method.id, onclick: () => choose(method.id) }, now === method.id ? t('Izvēlēta', 'Chosen') : t('Izvēlēties', 'Choose')));
                })),
                now && h('button', { type: 'button', 'data-method': 'free', onclick: () => choose(null) }, t('Atbloķēt griešanu', 'Unlock turning')));
            dialog.addEventListener('close', () => { slides.forEach(slide => slide.destroy()); dialog.remove(); });
            document.body.append(dialog); dialog.showModal();
        }

        // Izskata panelis un krāsas ir dzinēja; te ir tikai logs un šīs ierīces izvēle. Uzdevumā, saitē vai rezultātā to neliek.
        const LOOKS = 'tools:look', readLooks = () => { const kept = routeModule.store.read(LOOKS); return kept && typeof kept === 'object' ? kept : {}; };
        function loadLooks() { const kept = readLooks(); for (const id of looks) if (kept[id]) tools.setLook(id, kept[id]); }
        function saveLook(id) {
            if (!looks.includes(id)) return;
            const kept = readLooks(), look = tools.look(id);
            if (JSON.stringify(kept[id] || null) !== JSON.stringify(look)) routeModule.store.write(LOOKS, { ...kept, [id]: look });
        }
        // Dzinēja panelim: tās pašas darbības, bet caur komplekta bloķējumiem, mērogu un noteicēju.
        const lookers = new Set(), sizeLocked = id => { if (!locks[id].size) return false; tell(t('Izmērs ir bloķēts.', 'The size is locked.')); return true; };
        const panelTools = {
            get allowed() { return allowed; }, on: (event, fn) => { lookers.add(fn); return () => lookers.delete(fn); },
            look: id => tools.look(id), setLook: (id, look) => tools.setLook(id, look), size: id => tools.size(id),
            resize: (id, factor) => { if (!sizeLocked(id)) tools.resize(id, factor); }, resetSize: id => { if (!sizeLocked(id)) tools.resetSize(id); },
            lock: id => ({ base: locks[id].base, scale: locks[id].scale }), setLock: (id, { base, scale: dial }) => { setLock(id, { base, scale: dial }); lookers.forEach(fn => fn({ id })); },
            get reader() { return chosen; }, setReader: value => { chooseReader(value); lookers.forEach(fn => fn({ id: 'coordinateScale' })); },
            get rulerScale() { return project().grid?.simulation?.scale || current; }, setScale(value) { setScale(value); scaleChanged?.(value); lookers.forEach(fn => fn({ id: 'ruler' })); }
        };
        function lookDialog(id) {
            // Brīvā lietošanā panelī ir arī mērogs un bloķēšana. Uzdevumā tos nosaka vadītājs, tāpēc to rindu nav.
            const panel = engine.createLookPanel(panelTools, id, { lang: routeModule.lang, full: demo });
            const dialog = h('dialog', { class: 'rm-dialog rtool-look', 'aria-label': t('Izskats: ', 'Look: ') + name(id) },
                h('div', { class: 'rm-dialog-head' }, h('h2', {}, t('Izskats: ', 'Look: ') + name(id)), button('close', t('Aizvērt', 'Close'), () => dialog.close(), { class: 'ghost rtool-close' })), panel.element);
            dialog.addEventListener('close', () => { panel.destroy(); dialog.remove(); });
            document.body.append(dialog); dialog.showModal();
        }

        // ---------- Paziņojumi ----------
        function tell(text, wait = NOTICE) {
            clearTimeout(timer); notice?.remove();
            notice = h('div', { class: 'rm-note', role: 'status' }, text);
            const box = canvas.getBoundingClientRect();
            notice.style.top = Math.round(box.top) + 10 + 'px'; notice.style.left = Math.round(box.left + box.width / 2) + 'px';
            document.body.append(notice);
            timer = setTimeout(() => { notice?.remove(); notice = null; }, wait);
        }

        // ---------- Mērīšanas līnija ----------
        function decorate(source) {
            if (!points.length) return source;
            const dots = points.map((pos, i) => ({ id: DOT + i, name: String(i + 1), role: 'control', symbol: 'circle', legend: '', code: '', notes: '', pos }));
            return { ...source, points: [...source.points, ...dots], routes: points.length > 1 ? [...source.routes, { id: LINE, name: t('Mērījums', 'Measurement'), pointIds: dots.map(dot => dot.id) }] : source.routes };
        }
        const convergence = pos => routeCalc.convergence(engine.toGrid, engine.placeToLatLng(project(), pos), 'lks92');
        function measured() {
            if (points.length < 2) return [];
            const whole = decorate(project()), real = engine.measureRoute(whole, LINE), sim = whole.grid.simulation && engine.simulateRoute(whole, LINE);
            return (sim || real).legs.map((leg, i) => ({ distance: leg.distance, grid: leg.angle, true: leg.angle === null || sim ? null : routeCalc.turn(leg.angle + convergence(points[i])) }));
        }
        const metres = value => value >= 10000 ? routeCalc.format(value / 1000, { digits: 2, en: routeModule.english }) + ' km' : routeCalc.format(value, { digits: 0 }) + ' m';
        function setMeasuring(on) {
            if (on && !hasScale()) return tell(t('Šai kartei mērogs nav zināms, tāpēc attālumu dabā izmērīt nevar. Vispirms nosakiet mērogu.', 'This map has no known scale, so ground distance cannot be measured. Set the scale first.'));
            measuring = on;
            canvas.classList.toggle('rtool-measuring', on);
            if (!on && points.length < 2) points = [];
            refresh(); paint();
        }
        const offClick = map.on('click', ({ pos }) => { if (!measuring || points.length >= 50) return; points = [...points, pos]; refresh(); paint(); });
        const offMoved = map.on('pointMoved', ({ id, pos }) => { if (!id.startsWith(DOT)) return; points = points.map((old, i) => DOT + i === id ? pos : old); refresh(); paint(); });

        // ---------- Pogas ----------
        function after() { allowed.forEach(applyLock); watch(); placeBadge(); paint(); changed(); }
        function toggle(id) {
            if (id === 'coordinateScale' && !open(id) && !hasScale()) tell(t('Šai kartei mērogs nav zināms: noteicēju var apskatīt un pagriezt, bet koordinātas ar to noteikt nevar.', 'This map has no known scale: you can look at the coordinate scale, but it cannot give coordinates.'));
            tools[open(id) ? 'hide' : 'show'](id);
            after();
        }
        function reset(id) { setLock(id, { all: false }); if (tools.method?.(id)) tools.setMethod(id, null); tools.reset(id); after(); }
        // ---------- Koordinātu noteicējs ----------
        // Noteicēju sarakstu, kartei piemēroto un saderību dod dzinējs. `reader: 'auto'`: kamēr lietotājs neizvēlas pats, noteicējs seko kartei.
        // Bez tā komplekts noteicēju neaiztiek, un modulis to nosaka ar `kit.tools.setReader`.
        const task = () => { const { grid } = project(), sim = grid.simulation; return { scale: sim?.scale || current, stepM: !hasGrid() || grid.type === 'none' ? 0 : sim ? grid.stepM * sim.scale / sim.realScale : grid.stepM ?? null }; };
        let chosen = reader === 'auto' ? engine.scales.readerFrom(saved?.reader) : null;
        function fitReader() {
            if (reader !== 'auto' || !allowed.includes('coordinateScale')) return;
            const { scale, stepM } = task(), next = chosen || (hasScale() ? engine.scales.screenReader({ scale, stepM: stepM || 1000 }) : null), now = tools.reader;
            if (next?.id !== now?.id || next?.scale !== now?.scale) tools.setReader(next);
        }
        function chooseReader(value) { chosen = value ? engine.scales.readerFrom(value) : null; fitReader(); paint(); changed(); }
        function warnings() {
            const out = [];
            if (open('ruler') && !hasScale()) out.push(t('Mērogs nav zināms: lineāls rāda tikai savus milimetrus, ne attālumu dabā.', 'The scale is not known: the ruler shows only its own millimetres, not ground distance.'));
            if (open('coordinateScale') && hasScale()) {
                const { scale, stepM } = task();
                if (stepM === null) out.push(t('Režģa solis mainās līdz ar tuvinājumu. Izvēlieties noteiktu režģa soli.', 'The grid step changes with zoom. Choose a fixed grid step.'));
                else {
                    const now = tools.reader || engine.scales.screenReader({ scale, stepM: 1000 }), check = engine.scales.checkReader({ reader: now, scale, stepM });
                    if (check.code === 'no-grid') out.push(t('Koordinātu noteicējam vajag režģi.', 'The coordinate reader needs a grid.'));
                    else if (now.scale !== scale) out.push(t('Šis noteicējs ir kartei ', 'This reader is for a map at ') + ratio(now.scale) + t(', bet karte ir ', ', but the map is ') + ratio(scale) + t('. Tā skaitļi šeit neder.', '. Its numbers are wrong here.'));
                    else if (check.code === 'square-larger') out.push(t('Režģa kvadrāts noteicējam ir par lielu. Vajag soli ne lielāku par ', 'The grid square is too large for the reader. Use a step of no more than ') + metres(check.reachM) + '.');
                }
            }
            return out;
        }
        const reads = h('p', { class: 'rtool-reading', role: 'status', hidden: true });
        canvas.parentElement.append(reads);
        function paintReading() {
            if (!demo || dead) return;
            const lines = [];
            if (open('compass') && reading) {
                // Skalas iedaļa zem pamatnes bultas: nepagrieztai pamatnei bulta rāda pa kreisi, tāpēc 270°.
                const { rotation, dial } = tools.getState().compass, at = map.getView().center, grid = hasGrid() && at ? convergence(at) : 0, off = Math.min(routeCalc.difference(dial, 0), routeCalc.difference(dial, grid)); // der gan ģeogrāfiskie, gan režģa ziemeļi
                lines.push(t('Zem bultas: ', 'Under the arrow: ') + angle(routeCalc.turn(270 + rotation - dial)) + (off > 3 ? t(' · skala nav pagriezta pret ziemeļiem', ' · the dial is not turned to north') : ''));
            }
            if (points.length > 1 && hasScale()) {
                const legs = measured();
                legs.forEach((leg, i) => lines.push(`${i + 1}–${i + 2}: ${metres(leg.distance)}` + (leg.grid === null ? '' : t(' · direkcijas leņķis ', ' · grid bearing ') + angle(leg.grid)) + (leg.true === null ? '' : t(' · īstais azimuts ', ' · true azimuth ') + angle(leg.true))));
                if (legs.length > 1) lines.push(t('Kopā: ', 'Total: ') + metres(legs.reduce((sum, leg) => sum + leg.distance, 0)));
            } else if (measuring) lines.push(t('Klikšķiniet kartē, lai liktu punktus. Punktus var pārvilkt.', 'Click on the map to place points. The points can be dragged.'));
            const text = lines.join('\n');
            if (reads.textContent !== text) reads.textContent = text;
            reads.hidden = !text;
        }
        // Kā `routeModule.button`, bet ar dzinēja ikonu.
        const tool = (id, attributes) => { const item = button('close', name(id), () => toggle(id), attributes), face = document.createElement('template'); face.innerHTML = about(id)?.icon || ''; if (face.content.firstElementChild) item.querySelector('svg').replaceWith(face.content.firstElementChild); return item; };
        function paint() {
            if (dead) return;
            fitReader();
            rail.replaceChildren(...allowed.map(id => tool(id, { class: 'rtool-tool' + (open(id) ? ' on' : ''), 'data-tool': id, 'aria-pressed': String(open(id)) })),
                ...(demo ? [button('measure', t('Mērīt', 'Measure'), () => setMeasuring(!measuring), { class: 'rtool-tool' + (measuring ? ' on' : ''), 'data-tool': 'measure', 'aria-pressed': String(measuring) })] : []),
                ...(calculators ? [button('calculator', t('Kalkulatori', 'Calculators'), calculators, { class: 'rtool-tool', 'data-tool': 'calculators' })] : []));
            const group = (id, ...items) => h('div', { class: 'rtool-group', role: 'group', 'aria-label': name(id) }, h('b', {}, name(id)), items);
            const lockButton = id => button(lockedAny(id) ? 'lock' : 'unlock', lockedAny(id) ? t('Bloķēts', 'Locked') : t('Bloķēt', 'Lock'), event => lockMenu(id, event.currentTarget), { class: 'sm' + (lockedAny(id) ? ' on' : ''), 'data-rtool-lock': id, 'aria-haspopup': 'dialog' });
            const resetButton = id => button('reset', t('Atiestatīt', 'Reset'), () => reset(id), { class: 'sm', 'data-reset': id });
            const methodButton = id => hasGrid() && button('method', t('Metode', 'Method'), () => methods(id), { class: 'sm' + (tools.method(id) ? ' on' : ''), 'data-methods': id });
            const lookButton = id => looks.includes(id) && button('eye', t('Izskats', 'Look'), () => lookDialog(id), { class: 'sm', 'data-look': id });
            const readerPick = () => reader === 'auto' && hasScale() && h('label', { class: 'rtool-pick' }, t('Noteicējs', 'Reader'), h('select', { id: 'rtool-reader', onchange: event => chooseReader(event.target.value) },
                h('option', { value: '', selected: !chosen }, t('Pēc kartes', 'Same as the map')), [...engine.scales.listReaders(), ...(chosen?.custom ? [chosen] : [])].sort((a, b) => a.scale - b.scale).map(item => h('option', { value: item.id, selected: item.id === chosen?.id }, ratio(item.scale)))));
            const coarse = matchMedia('(any-pointer: coarse)').matches, list = [];
            if (open('compass')) list.push(group('compass',
                button('fit', t('Parastais izmērs', 'Usual size'), () => { tools.resetSize('compass'); sizes.compass = null; after(); }, { class: 'sm', 'data-fit': 'compass' }),
                lookButton('compass'), lockButton('compass'),
                coarse && !locks.compass.base && !locks.compass.scale && h('label', { class: 'rtool-pick' }, t('Divi pirksti griež', 'Two fingers turn'), h('select', { 'data-twist': true, onchange: event => { twist = event.target.value; after(); } },
                    [['both', t('visu', 'everything')], ['base', t('tikai pamatni', 'only the base')], ['scale', t('tikai skalu', 'only the dial')]].map(([id, label]) => h('option', { value: id, selected: id === twist }, label)))),
                demo && button('eye', t('Nolasījums', 'Reading'), () => { reading = !reading; paint(); changed(); }, { class: 'sm' + (reading ? ' on' : ''), 'aria-pressed': String(reading), 'data-reading': true }), resetButton('compass')));
            if (open('coordinateScale')) list.push(group('coordinateScale', readerPick(), methodButton('coordinateScale'), lookButton('coordinateScale'), lockButton('coordinateScale'), resetButton('coordinateScale')));
            if (open('ruler')) list.push(group('ruler', hasScale() && h('span', { class: 'rtool-fact' }, '1 cm = ' + metres((project().grid?.simulation?.scale || current) / 100)), lookButton('ruler'), lockButton('ruler'), resetButton('ruler')));
            for (const id of allowed) if (!['compass', 'coordinateScale', 'ruler'].includes(id) && open(id)) list.push(group(id, can(id, 'method') && methodButton(id), lookButton(id), lockButton(id), resetButton(id)));
            if (demo && (measuring || points.length)) list.push(h('div', { class: 'rtool-group' }, h('b', {}, t('Mērījums', 'Measurement')),
                button('reset', t('Notīrīt', 'Clear'), () => { points = []; refresh(); paint(); }, { class: 'sm', 'data-clear': true, disabled: !points.length })));
            // Mērot josla nedrīkst mainīt augstumu, citādi karte zem peles pabīdītos.
            if (demo && (measuring || points.length || open('compass') || open('protractor'))) list.push(h('label', { class: 'rtool-pick' }, t('Leņķi', 'Angles'), h('select', { 'data-unit': true, onchange: event => { unit = event.target.value; paint(); changed(); } },
                h('option', { value: 'deg', selected: unit === 'deg' }, t('grādi', 'degrees')), h('option', { value: 'mil', selected: unit === 'mil' }, 'mil 6400'))));
            options.replaceChildren(...list, ...warnings().map(text => h('p', { class: 'rtool-warn' }, text)));
            options.classList.toggle('empty', !list.length);
            if (badge) {
                const locked = lockedAny('compass'), label = locked ? t('Kompass bloķēts. Mainīt', 'Compass locked. Change') : t('Bloķēt kompasu', 'Lock the compass');
                badge.replaceChildren(icon(locked ? 'lock' : 'unlock')); badge.classList.toggle('on', locked); badge.setAttribute('aria-label', label); badge.title = label;
            }
            placeBadge(); paintReading();
        }
        const listen = () => { offChange = tools.on('change', ({ id } = {}) => { if (dead) return; saveLook(id); holdSize(); watch(); paint(); changed(); lookers.forEach(fn => fn({ id })); }); };
        loadLooks(); listen();
        // Lineāla mērogu dzinējs pieņem tikai izveidojot instrumentus, tāpēc tos izveido no jauna tajā pašā stāvoklī.
        function setScale(value) {
            if (value === current) return;
            const kept = tools.getState(), held = tools.reader;
            offChange?.(); tools.destroy();
            current = value; tools = engine.createInstruments(map, { allowed, scale: value, compassStart, reader: held });
            tools.setState(kept); loadLooks(); listen(); after();
        }
        const offView = map.on('viewChanged', placeBadge);
        const resize = new ResizeObserver(placeBadge); resize.observe(canvas);
        after();
        return {
            get tools() { return tools; }, state, decorate, paint,
            show: id => { if (!open(id)) toggle(id); }, hide: id => { if (open(id)) toggle(id); }, isOpen: open,
            lock: id => ({ ...locks[id] }), setLock, measured, notice: tell,
            setScale,
            destroy() {
                dead = true; closeMenu(); clearTimeout(timer); notice?.remove(); badge?.remove(); reads.remove(); follow.disconnect(); resize.disconnect();
                [offClick, offMoved, offChange, offView].forEach(off => typeof off === 'function' && off());
                canvas.removeEventListener('wheel', blockWheel, true); removeEventListener('pointermove', holdSize);
                document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', escape);
                canvas.classList.remove('rtool-measuring'); tools.destroy(); rail.replaceChildren(); options.replaceChildren();
            }
        };
    }
    return { mount, get ids() { return registry().map(item => item.id); }, name, ratio };
})();
