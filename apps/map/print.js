// RouteMap drukas studija. Lapas ģeometriju, priekšskatījumu un PDF veido dzinējs; šeit ir profila iestatījumi.
// Mērogu nekad nemaina klusām: ja teritorija neietilpst, vadītājam piedāvā variantus, kas tiešām der.
const routeMapPrint = (() => {
    const SCALES = [5000, 10000, 25000, 50000, 100000], WIDTHS = [0.1, 0.2, 0.3, 0.5], MIN_SCALE = 1000, MAX_SCALE = 1000000;
    // V1 vēsturē apstiprinātie režģa soļi. 1:5000, 1:25 000 un 1:50 000 kvadrāts ir 40 mm.
    const GRID = { color: '#1E5F96', widthMm: 0.2, labels: true };
    const STEPS = [100, 200, 500, 1000, 2000, 5000, 10000];
    // Tās pašas robežas kā dzinējam (`gridStepForScale`), lai arī savam mērogam solis būtu samērīgs.
    const stepFor = scale => scale <= 2500 ? 100 : scale <= 7500 ? 200 : scale <= 15000 ? 500 : scale <= 30000 ? 1000 : scale <= 60000 ? 2000 : scale <= 120000 ? 5000 : 10000;
    // Zonas pēc noklusējuma ir tikai vadītāja lapā; dalībniekam tās rāda, ja vadītājs to izvēlas.
    const zonesShown = p => p.zones ?? p.audience === 'instructor';
    const optionsFor = (engine, project, id) => ({ ...OPTIONS, areas: engine.planAreas && zonesShown(project.printProfiles.find(p => p.id === id)) ? engine.planAreas(project) : [] });
    const OPTIONS = { brand: 'RouteMaster · RouteMap Studio · cadet.lv' };
    // Simulēts mācību režģis: lapa ir īstajā mērogā, bet numurus un instrumentus skaita simulētajos metros. Reizinātājs vienmēr ir no datiem.
    function simulationOf({ grid }) {
        if (!grid.simulation) return null;
        const { realScale, scale } = grid.simulation, factor = scale / realScale;
        return { realScale, scale, factor, stepM: grid.stepM ?? stepFor(scale) / factor };
    }
    function profile(project, audience, id, name) {
        const geo = project.source.georef !== 'none', placed = project.source.georef !== 'scaled' && geo, learner = audience === 'participant', sim = simulationOf(project);
        const printed = sim && project.grid.type === 'none' && project.source.kind !== 'online'; // režģis jau ir pašā kartē
        const scale = sim?.realScale || project.view?.taskScale || 25000; // uzdevuma mērogs, ja vadītājs to izvēlējies
        return {
            id, name, audience, page: { size: 'A4', orientation: 'landscape', marginsMm: [10, 10, 10, 10] },
            extent: { area: 'route', ...(!project.points.length && project.view?.center && { viewCenter: { ...project.view.center } }), paddingM: 200, mode: geo ? 'fixed' : 'fit', scale: geo ? scale : null, rotationDeg: 0 },
            layers: null, // tie paši, kas redaktorā; savus slāņus vadītājs izvēlas apzināti
            map: { opacity: 1 }, // kartes košums tikai šai drukai
            grid: placed && !printed ? { type: project.grid.type === 'mgrs' ? 'mgrs' : 'lks92', stepM: sim?.stepM ?? stepFor(scale), ...GRID } : { type: 'none' },
            points: { show: 'all', ids: [], names: true, symbolMm: 6 },
            routes: { ids: learner ? [] : project.routes.slice(0, 1).map(r => r.id), widthMm: 0.6 },
            frame: { coordinates: placed && !printed }, legend: { north: placed || !geo, scaleText: geo, scaleBar: geo, attribution: true },
            text: { title: learner ? 'Orientēšanās uzdevums' : project.name, note: '', date: '', fields: [] }, control: { segmentMm: 100 }, output: { format: 'pdf', minDpi: 300 }
        };
    }
    const squareMm = (scale, stepM) => stepM * 1000 / scale;
    const stepOf = grid => grid.type === 'none' ? 0 : grid.stepM;
    // Vai kartītes atbildes dalībnieks tiešām var nomērīt ar izsniegto karti. Instrumentu likumus zina dzinējs
    // (`checkInstruments`); šeit neko nemaina, tikai savāc nesaderības.
    function mismatches(project, rules, checkInstruments) {
        const found = [], { fields, digits, printScale: scale } = rules, sim = simulationOf(project);
        // Simulētā projektā kartītei ir simulētais mērogs, bet lapai jābūt īstajā.
        const wanted = !sim ? scale : scale === sim.scale ? sim.realScale : null;
        const sheets = project.printProfiles.filter(p => p.audience === 'participant' && p.extent.scale), sheet = sheets.find(p => p.extent.scale === wanted);
        if (!sheets.length && project.source.georef !== 'none' && project.printProfiles.some(p => p.audience === 'participant')) found.push({ code: 'fit' });
        if (sheets.length && !sheet) found.push({ code: 'scale', scale, printed: sheets[0].extent.scale, ...(sim && { needed: sim.realScale }) });
        // Atbildes ir LKS-92; ar MGRS režģi ne koordinātas, ne leņķi nesakritīs.
        if (['from', 'to', 'angle'].some(k => fields[k] === 'grade')) {
            if (sheets.some(p => p.grid.type === 'mgrs')) found.push({ code: 'mgrs', on: 'paper' });
            if (project.participantView.grid && project.grid.type === 'mgrs') found.push({ code: 'mgrs', on: 'screen' });
        }
        if (fields.from !== 'grade' && fields.to !== 'grade') return found;
        const reader = options => checkInstruments({ ...options, instruments: ['coordinateScale'] })[0];
        const paper = reader({ medium: 'paper', scale, stepM: !sheet ? stepFor(scale) : sim && stepOf(sheet.grid) !== 0 ? sim.stepM * sim.factor : stepOf(sheet.grid) });
        if (sheet && paper.status !== 'ok') found.push({ code: 'paper', message: paper.message });
        // Pusi no mazākās iedaļas ar aci vēl var novērtēt, mazāk ne.
        const precision = digits === 12 ? 1 : 10 ** (5 - digits / 2);
        if (paper.divisionM && precision < paper.divisionM / 2) found.push({ code: 'digits', precision, division: paper.divisionM });
        const screen = reader({ medium: 'screen', stepM: project.participantView.grid ? stepOf(project.grid) * (sim?.factor ?? 1) : 0 });
        if (screen.status !== 'ok') found.push({ code: 'screen', message: screen.message });
        return found;
    }
    function setScale(p, scale) { Object.assign(p.extent, { mode: 'fixed', scale }); if (p.grid.type !== 'none') p.grid.stepM = stepFor(scale); }
    // Simulētajam režģim der tikai viens lapas mērogs un solis.
    function setSimulated(p, project) {
        const sim = simulationOf(project);
        Object.assign(p.extent, { mode: 'fixed', scale: sim.realScale });
        if (p.grid.type !== 'none') Object.assign(p.grid, { type: 'lks92', stepM: sim.stepM });
    }
    // Ietilpināta lapa: mērogu un režģa soli aprēķina dzinējs. Vajag teritoriju ar izmēru, nevis tikai vidu.
    function setFit(p, project) {
        Object.assign(p.extent, { mode: 'fit', scale: null });
        if (!['route', 'points'].includes(p.extent.area)) p.extent.area = project.routes.length ? 'route' : 'points';
        if (p.grid.type !== 'none') p.grid.stepM = null;
    }
    // Dzinējs slāņu secību un caurspīdību ņem no projekta. Šai kopijai pieliek drukai izvēlētos, bet redaktorā izslēgtos slāņus,
    // un visus liek pilnā košumā: redaktora košums ir tikai ekrānam, drukai ir savs (`map.opacity`).
    function printable(project, id) {
        const wanted = project.printProfiles.find(p => p.id === id)?.layers, known = new Map(project.layers.map(l => [l.id, l]));
        const layers = wanted ? wanted.map(x => known.get(x) || { id: x, visible: true }) : project.layers;
        return { ...project, layers: layers.map(l => ({ ...l, opacity: 1 })) };
    }
    const MAX_FIELDS = 8, isDay = v => /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
    // Lapas teksti. Vecākos iestatījumos piezīme un datums ir atsevišķi lauki; datums, kas nav īsts datums, kļūst par brīvu tekstu.
    function fieldsOf(p) {
        const { note, date, fields = [] } = p.text, [, d, m, y] = /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\.?$/.exec(date || '') || [];
        const day = y ? [y, m.padStart(2, '0'), d.padStart(2, '0')].join('-') : '';
        return [...(date ? [isDay(day) ? { id: 'date', kind: 'date', value: day, at: 'top-right', shown: true } : { id: 'date', kind: 'text', value: date, at: 'top-right', shown: true }] : []),
            ...(note ? [{ id: 'note', kind: 'text', value: note, at: 'below', shown: true }] : []), ...fields];
    }
    function setFields(p, work) { const fields = JSON.parse(JSON.stringify(fieldsOf(p))); p.text = { title: p.text.title, note: '', date: '', fields: work(fields) || fields }; }
    // Ar roku pārvietota teritorija atceras, no kuras izvēles sākta, lai uz to varētu atgriezties.
    function setCenter(p, { e, n }) { const { area, from } = p.extent; Object.assign(p.extent, { area: 'center', from: area === 'center' ? from : area, center: { e: Math.round(e), n: Math.round(n) } }); }
    function setArea(p, area, project) {
        delete p.extent.from; delete p.extent.center;
        p.extent.area = area;
        // Izdotajā versijā redaktora skata nav, tāpēc tā vidu glabā arī šeit.
        if (area === 'view' && project.view?.center) p.extent.viewCenter = { ...project.view.center };
    }
    const resetArea = (p, project) => setArea(p, p.extent.from || (project.routes.length ? 'route' : 'points'), project);
    // Tikai starts un finišs ir gatava izvēle; citādi vadītājs atzīmē punktus pats.
    const ends = project => project.points.filter(q => q.role !== 'control').map(q => q.id);
    function shownPoints(p, project) {
        const list = ends(project);
        return p.points.show === 'selected' && list.length > 0 && p.points.ids.length === list.length && list.every(id => p.points.ids.includes(id)) ? 'ends' : p.points.show;
    }
    const PAGES = [['A4', 'portrait'], ['A4', 'landscape'], ['A3', 'portrait'], ['A3', 'landscape']];
    // Varianti, kuros karte ietilpst: vispirms tā pati lapa citādi, tad lielāka lapa, tad sīkāks mērogs.
    function alternatives(engine, project, id) {
        const now = project.printProfiles.find(x => x.id === id), found = [];
        const tryOut = change => {
            const copy = JSON.parse(JSON.stringify(project)), p = copy.printProfiles.find(x => x.id === id);
            change(p);
            if (engine.planPrint(printable(copy, id), id, OPTIONS).ok) found.push({ size: p.page.size, orientation: p.page.orientation, scale: p.extent.scale, rotationDeg: p.extent.rotationDeg || 0 });
        };
        for (const [size, orientation] of PAGES) if (size !== now.page.size || orientation !== now.page.orientation) tryOut(p => Object.assign(p.page, { size, orientation }));
        if (now.extent.rotationDeg) tryOut(p => { p.extent.rotationDeg = 0; });
        for (const scale of SCALES) if (scale > now.extent.scale && now.extent.mode === 'fixed') tryOut(p => setScale(p, scale));
        return found.slice(0, 5);
    }
    // Kuras iestatījumu grupas atvērtas: paliek arī pēc pārzīmēšanas un citā kartē.
    const opened = { page: typeof innerWidth === 'undefined' || innerWidth > 900 };
    function open(ctx) {
        const { h, t, button, field, commit, ask, say, engine } = ctx, project = () => ctx.project(), readOnly = ctx.readOnly();
        const box = h('div', { class: 'map-print' }), sheet = h('div', { class: 'map-sheet' }), verdict = h('div', {}), out = h('div', { class: 'map-done' }), notice = h('div', { class: 'map-outside', role: 'status', hidden: true });
        let files = { source: project().source, assets: {} };
        let own = null, id = project().printProfiles[0]?.id, closed = false, busy = false, turn = 0, movable = null, grip = null, finger = false, plan = null, draft = null, timer = 0, saving = 0, outside = '', dismissed = '';
        // Karti lapā var pavilkt: mērogs paliek, mainās tikai lapas vidus (vienmēr LKS-92 metros, arī pagrieztai vai MGRS lapai).
        sheet.addEventListener('pointerdown', e => {
            const page = sheet.firstElementChild;
            if (!movable || busy || grip || e.button || !page || e.pointerType === 'touch' && !finger) return; // pirksts lapu ritina, līdz ieslēdz vilkšanu
            grip = { page, plan: movable, id: e.pointerId, x: e.clientX, y: e.clientY, mm: movable.page.widthMm / page.getBoundingClientRect().width };
            sheet.setPointerCapture(e.pointerId);
            e.preventDefault();
        });
        sheet.addEventListener('pointermove', e => { if (grip?.id === e.pointerId) grip.page.style.transform = 'translate(' + (e.clientX - grip.x) + 'px,' + (e.clientY - grip.y) + 'px)'; });
        sheet.addEventListener('pointercancel', () => { if (grip) grip.page.style.transform = ''; grip = null; });
        sheet.addEventListener('pointerup', e => {
            if (grip?.id !== e.pointerId) return;
            const { page, plan, x, y, mm } = grip, dx = e.clientX - x, dy = e.clientY - y;
            grip = null; page.style.transform = '';
            if (Math.hypot(dx, dy) < 4) return;
            move(plan, dx * mm, dy * mm);
        });
        // Karti lapā pabīda par dotajiem milimetriem (pa labi, uz leju).
        function move(plan, dx, dy) {
            const { frame } = plan, place = engine.pagePlace(plan)({ x: frame.x + frame.w / 2 - dx, y: frame.y + frame.h / 2 - dy });
            const at = ['lks92', 'local'].includes(plan.plane) ? place : engine.geo.toPlane(engine.geo.fromPlane(place, plan.plane), 'lks92');
            change(p => setCenter(p, at));
        }
        // Telefonā un ar tastatūru: katrs solis pārvieto drukājamo laukumu par 20 mm lapā.
        const nudge = h('div', { class: 'row map-nudge', hidden: true, role: 'group', 'aria-label': t('Pārvietot kartes laukumu', 'Move the map area') }, h('span', { class: 'muted' }, t('Pārvietot laukumu', 'Move area')),
            [['←', t('pa kreisi', 'left'), 20, 0], ['↑', t('uz augšu', 'up'), 0, 20], ['↓', t('uz leju', 'down'), 0, -20], ['→', t('pa labi', 'right'), -20, 0]].map(([sign, name, dx, dy]) => {
                const b = button(sign, () => { if (movable && !busy) { move(movable, dx, dy); b.focus(); } }, 'iconbtn', { 'aria-label': t('Pārvietot laukumu ', 'Move the area ') + name });
                return b;
            }), navigator.maxTouchPoints > 0 && button(t('Vilkt ar pirkstu', 'Drag with a finger'), e => {
                finger = !finger;
                sheet.classList.toggle('finger', finger);
                e.currentTarget.classList.toggle('on', finger);
                e.currentTarget.setAttribute('aria-pressed', String(finger));
            }, '', { 'aria-pressed': 'false' }));
        // Datorā lapa ietilpst loga augstumā; sīkumu apskatei to var parādīt visā platumā.
        const zoomText = () => sheet.classList.contains('wide') ? '⤡ ' + t('Samazināt lapu', 'Shrink the page') : '⤢ ' + t('Palielināt lapu', 'Enlarge the page');
        const zoom = button(zoomText(), () => { sheet.classList.toggle('wide'); zoom.textContent = zoomText(); }, 'sm map-zoom');
        // Atjauno tikai vietu lapā; mērogs, lapa, teksti, simboli un režģis paliek.
        const reset = button('↺ ' + t('Atiestatīt novietojumu', 'Reset the position'), () => change((p, d) => resetArea(p, d)), 'sm', { hidden: true });
        const make = button(t('Izveidot PDF', 'Create PDF'), makePdf, 'primary');
        // Printera pārbaude ir pieejama vienmēr, arī kamēr drukas iestatījumu vēl nav.
        const tester = () => typeof routeMapPrinter !== 'undefined' && routeMapPrinter.available(engine) && button(t('Printera testa lapas', 'Printer test pages'), () => routeMapPrinter.open({ h, t, button, field, engine, english: ctx.english, fileName: ctx.fileName, page: current()?.page }));
        const actions = h('div', { class: 'row map-print-do' }, make, tester(), zoom, reset, nudge), stage = h('div', { class: 'map-stage' }, notice, sheet, out);
        const current = () => project().printProfiles.find(x => x.id === id);
        const metres = m => m >= 1000 ? String(m / 1000).replace('.', ',') + ' km' : String(+m.toFixed(1)).replace('.', ',') + ' m';
        const scaleText = s => '1:' + s.toLocaleString('lv-LV');
        const pageText = p => p.size + ' ' + (p.orientation === 'portrait' ? t('stāvus', 'portrait') : t('guļus', 'landscape'));
        // Vēl nesaglabāto ievadi ieraksta kopā ar nākamo izmaiņu, lai tā nepazūd.
        function change(work) {
            const pending = draft;
            draft = null;
            commit(d => { const p = d.printProfiles.find(x => x.id === id); pending?.(p, d); work(p, d); });
            paint();
        }
        // Rakstot maina tikai priekšskatījumu; saglabā, kad ievade apstājas vai lauku atstāj. Laukus nepārzīmē, tāpēc kursors paliek vietā.
        function live(work) {
            draft = work;
            clearTimeout(timer); clearTimeout(saving);
            timer = setTimeout(preview, 80); saving = setTimeout(keep, 900);
        }
        function keep() {
            clearTimeout(timer); clearTimeout(saving);
            if (closed || !draft) return;
            const work = draft;
            draft = null;
            if (!commit(d => work(d.printProfiles.find(x => x.id === id), d))) paint(); else preview();
        }
        const choose = (label, value, options, set) => { const s = h('select', { disabled: readOnly, onchange: () => change((p, d) => set(p, s.value, d)) }, options.map(([v, x]) => h('option', { value: v, selected: String(v) === String(value) }, x))); return field(label, s); };
        const tick = (label, value, set) => { const c = h('input', { type: 'checkbox', checked: value, disabled: readOnly, onchange: () => change(p => set(p, c.checked)) }); return h('label', {}, c, label); };
        const write = (label, value, max, set) => { const i = h('input', { type: 'text', maxlength: max, value, disabled: readOnly, oninput: () => live(p => set(p, i.value.trim())), onchange: keep }); return field(label, i); };
        // Režīmi ir skaidri atšķirti: gatavs vai savs 1:N, vai mērogs, ko aprēķina, lai teritorija ietilptu.
        function scaleChoice(p, fit, custom) {
            const sim = simulationOf(project());
            if (sim) return choose(t('Mērogs', 'Scale'), fit ? 'fit' : p.extent.scale, [[sim.realScale, scaleText(sim.realScale)], ...(fit ? [['fit', t('Ietilpināts lapā', 'Fitted to page')]] : p.extent.scale !== sim.realScale ? [[p.extent.scale, scaleText(p.extent.scale)]] : [])], (x, v, d) => { if (+v === sim.realScale) setSimulated(x, d); });
            const s = h('select', { disabled: readOnly, onchange: () => {
                own = s.value === 'own' ? id : null;
                if (s.value === 'own' && !fit) { paint(); return; }
                change((x, d) => s.value === 'fit' ? setFit(x, d) : setScale(x, s.value === 'own' ? 25000 : +s.value));
            } }, [...SCALES.map(v => [v, scaleText(v)]), ['own', t('Savs mērogs', 'Custom scale')], ['fit', t('Ietilpināt lapā', 'Fit to page')]].map(([v, x]) => h('option', { value: v, selected: v === (fit ? 'fit' : custom ? 'own' : p.extent.scale) }, x)));
            return field(t('Mērogs', 'Scale'), s);
        }
        function ownScale(p) {
            const i = h('input', { type: 'text', inputmode: 'numeric', maxlength: 9, value: String(p.extent.scale), disabled: readOnly, onchange: () => {
                const scale = +i.value.replace(/^\s*1\s*:/, '').replace(/\s/g, '');
                if (!(Number.isInteger(scale) && scale >= MIN_SCALE && scale <= MAX_SCALE)) { say(t('Mērogam ieraksti veselu skaitli no 1000 līdz 1 000 000.', 'Enter the scale as a whole number from 1000 to 1,000,000.'), true); i.value = String(p.extent.scale); return; }
                change(x => setScale(x, scale));
            } });
            return field(t('Savs 1:N', 'Custom 1:N'), i);
        }
        function gridColor(p) {
            const i = h('input', { type: 'color', value: p.grid.color, disabled: readOnly, onchange: () => change(x => { x.grid.color = i.value; }) });
            return field(t('Režģa krāsa', 'Grid colour'), i);
        }
        const section = (key, name, ...content) => h('details', { class: 'card map-section', open: !!opened[key], ontoggle: e => { opened[key] = e.currentTarget.open; } }, h('summary', {}, h('h2', {}, name)), content);
        // Ja drukai ir savi slāņi, kas atšķiras no redaktora, tas ir redzams virs lapas, nevis tikai aizvērtā iestatījumu grupā.
        function ownLayers(p) {
            const { source, layers } = project(), used = layers.filter(l => l.visible).map(l => l.id);
            if (source.kind !== 'online' || !p.layers || p.layers.length === used.length && used.every(x => p.layers.includes(x))) return null;
            const all = engine.layers(), names = ids => ids.map(x => all.find(l => l.id === x)?.title || x).join(' + ') || t('nav', 'none');
            return h('div', { class: 'map-warn map-own-layers' }, h('b', {}, t('Šai drukai ir savi kartes slāņi: ', 'This printout has its own map layers: ') + names(p.layers) + '. '), t('Redaktorā ir: ', 'The editor shows: ') + names(used) + '.',
                !readOnly && h('div', { class: 'map-gap' }, button(t('Lietot redaktora slāņus', 'Use the editor’s layers'), () => change(x => { x.layers = null; }), 'sm')));
        }
        // Drukai var būt citi slāņi nekā vadītāja ekrānā. Lokālai kartei slāņu nav.
        function layerCard(p) {
            const { source, layers } = project();
            const strong = p.map?.opacity ?? 1, shade = h('input', { type: 'range', min: .3, max: 1, step: .1, value: strong, disabled: readOnly, onchange: keep, oninput: () => {
                percent.textContent = Math.round(shade.value * 100) + ' %';
                live(x => { x.map = { opacity: +shade.value }; });
            } }), percent = h('b', {}, Math.round(strong * 100) + ' %');
            const slider = [h('label', { class: 'look-slider' }, h('span', {}, t('Kartes košums drukā', 'Map strength in print')), shade, percent), h('p', { class: 'muted map-gap' }, t('Attiecas tikai uz šo drukas iestatījumu. Redaktora košums drukā nepāriet.', 'Applies to this print setup only. The editor’s map strength does not carry over to print.'))];
            if (source.kind !== 'online') return section('layers', t('Karte drukā', 'Map in print'), ...slider);
            const all = engine.layers(), on = p.layers || layers.filter(l => l.visible).map(l => l.id), overlays = all.filter(l => l.kind === 'overlay');
            const base = all.filter(l => l.kind === 'base').map(l => [l.id, l.title]), now = on.find(x => !overlays.some(l => l.id === x)) || source.layerId;
            if (!base.some(([x]) => x === now)) base.unshift([now, t('Nepieejams slānis', 'Unavailable layer')]);
            const same = h('input', { type: 'checkbox', checked: !p.layers, disabled: readOnly, onchange: () => change(x => { x.layers = same.checked ? null : [now, ...on.filter(l => l !== now)]; }) });
            return section('layers', t('Karte un slāņi drukā', 'Map and layers in print'), ...slider, h('div', { class: 'map-checks' }, h('label', {}, same, t('Tie paši, kas redaktorā', 'Same as in the editor'))),
                h('p', { class: 'muted map-gap' }, p.layers ? t('Drukai ir savi slāņi. Ja redaktorā nomaini karti, druka nemainās.', 'This printout has its own layers. Changing the map in the editor does not change it.') : t('Ja redaktorā nomaini karti, mainās arī druka. Lai drukai izvēlētos citu karti, izņem ķeksi.', 'Changing the map in the editor changes the printout too. Clear the box to choose another map for print.')),
                p.layers && h('div', { class: 'map-rules' }, choose(t('Pamatkarte drukai', 'Base map for print'), now, base, (x, v) => { x.layers = [v, ...x.layers.filter(l => l !== now && l !== v)]; })),
                p.layers && overlays.length > 0 && h('div', { class: 'map-checks' }, overlays.map(l => tick(l.title, p.layers.includes(l.id), (x, v) => { x.layers = x.layers.filter(q => q !== l.id); if (v) x.layers.push(l.id); }))));
        }
        function pointPicks(p) {
            const { points, groups } = project();
            return h('div', { class: 'map-picked' }, !readOnly && groups.length > 0 && h('div', { class: 'row map-gap' }, groups.map(g => button(t('Tikai grupa ', 'Only group ') + g.name, () => change(x => { x.points.ids = [...g.pointIds]; }), 'sm'))),
                h('div', { class: 'map-checks', role: 'group', 'aria-label': t('Punkti drukā', 'Points in print') }, points.map(q => tick(q.name, p.points.ids.includes(q.id), (x, v) => { x.points.ids = x.points.ids.filter(z => z !== q.id); if (v) x.points.ids.push(q.id); }))));
        }
        // Pagriež tikai karti: uzraksti un kontrolnogrieznis paliek taisni, un pagriezienu dzinējs uzraksta lapā.
        function rotation(p) {
            const i = h('input', { type: 'number', min: -180, max: 180, step: 'any', value: p.extent.rotationDeg || 0, disabled: readOnly, onchange: () => {
                const deg = i.value.trim() === '' ? 0 : +i.value;
                if (!(Math.abs(deg) <= 180)) { say(t('Pagriezienam ieraksti skaitli no −180 līdz 180 grādiem.', 'Enter a rotation from −180 to 180 degrees.'), true); i.value = p.extent.rotationDeg || 0; return; }
                change(x => { x.extent.rotationDeg = deg; });
            } });
            return field(t('Pagrieziens pa labi, grādi', 'Rotation clockwise, degrees'), i);
        }
        // Dzinēja vērtējums koordinātu noteicējam. Soli vai mērogu maina tikai vadītājs.
        function readerNote(p) {
            const sim = simulationOf(project());
            if (sim) {
                const near = metres(1000 / sim.factor), reader = engine.checkInstruments({ medium: 'paper', scale: sim.scale, stepM: sim.stepM * sim.factor, instruments: ['coordinateScale'] })[0];
                return h('p', { class: reader.status === 'ok' ? 'muted map-gap' : 'map-warn' }, t('Simulēts mācību režģis ', 'Simulated training grid ') + scaleText(sim.scale) + t('. Lapa ir īstajā mērogā ', '. The page is at the real scale ') + scaleText(sim.realScale) + t(', un 1 km kartē ir ', ', and 1 km on the map is ') + near + t(' dabā. ', ' on the ground. ') + (reader.status !== 'ok' && ctx.english() ? 'The coordinate reader does not fit this grid.' : ctx.english() ? 'The coordinate reader fits.' : reader.message));
            }
            const { status, message, suggestedStepM: step } = engine.checkInstruments({ medium: 'paper', scale: p.extent.scale, stepM: p.grid.stepM, instruments: ['coordinateScale'] })[0];
            if (status === 'ok') return h('p', { class: 'muted map-gap' }, ctx.english() ? 'The coordinate reader fits this grid.' : message);
            const byStep = stepFor(p.extent.scale) === step;
            return h('div', { class: 'map-warn' }, ctx.english() ? 'The coordinate reader does not fit: the grid square must be 40 mm.' : message, !readOnly && h('div', { class: 'map-gap' }, byStep
                ? button(t('Iestatīt soli ', 'Set step to ') + step.toLocaleString('lv-LV') + ' m', () => change(x => { x.grid.stepM = step; }))
                : button(t('Iestatīt mērogu ', 'Set scale to ') + scaleText(25000), () => change(x => setScale(x, 25000)))));
        }
        function create(audience) {
            const name = audience === 'participant' ? t('Dalībnieka karte', 'Participant map') : t('Vadītāja karte', 'Instructor map');
            let n = project().printProfiles.length + 1;
            while (project().printProfiles.some(x => x.id === 'pp-' + n)) n++;
            if (commit(d => { d.printProfiles.push(profile(d, audience, 'pp-' + n, name)); })) { id = 'pp-' + n; paint(); }
        }
        const AREAS = {
            // Bez punktiem lapu novieto pēc pašas kartes (dzinējs), un to var pārvietot ar roku.
            empty: () => project().source.kind === 'online' ? t('Kartē nav punktu, tāpēc lapas vidū ir pēdējais skats. Lapu vari pārvietot ar roku.', 'The map has no points, so the page is centred on the last view. You can move the page by hand.') : t('Kartē nav punktu, tāpēc lapas vidū ir kartes vidus. Lapu vari pārvietot ar roku.', 'The map has no points, so the page is centred on the middle of the map. You can move the page by hand.'),
            route: () => t('Lapas vidū ir izvēlētā maršruta punkti.', 'The page is centred on the points of the chosen route.'),
            points: () => t('Lapas vidū ir visi projekta punkti, arī tie, kas nav maršrutā.', 'The page is centred on all points of the project, including those outside the route.'),
            view: () => t('Lapas vidū ir vieta, kas pēdējā bija redzama kartes redaktora vidū.', 'The page is centred on the place last seen in the middle of the map editor.'),
            center: () => t('Teritorija ir pārvietota ar roku. «Atiestatīt novietojumu» atjauno iepriekšējo izvēli.', 'The area was moved by hand. “Reset the position” brings back the earlier choice.')
        };
        function areaChoice(p, fit) {
            const { routes } = project(), wanted = p.extent.routeIds?.find(x => routes.some(r => r.id === x)) || '';
            return [choose(t('Teritorija', 'Area'), p.extent.area, [...(project().points.length ? [['route', t('Maršruts', 'Route')], ['points', t('Visi punkti', 'All points')]] : [[p.extent.area === 'points' ? 'points' : 'route', t('Kartes vidus', 'Middle of the map')]]), ...(fit ? [] : [['view', t('Pēdējais skats', 'Last view')]]), ...(p.extent.area === 'center' ? [['center', t('Pārvietota ar roku', 'Moved by hand')]] : [])], (x, v) => { if (v !== 'center') setArea(x, v, project()); }),
                p.extent.area === 'route' && routes.length > 1 && choose(t('Teritorijas maršruts', 'Route for the area'), wanted, [['', t('Kā redzamās līnijas vai visi', 'As the visible lines, or all')], ...routes.map(r => [r.id, r.name])], (x, v) => { if (v) x.extent.routeIds = [v]; else delete x.extent.routeIds; })];
        }
        // Viens paziņojums virs lapas. To atjaunina uz vietas, un lapu tas nepabīda.
        function warnOutside(ids) {
            const key = ids.join(' ');
            if (!key) dismissed = '';
            notice.hidden = !key || key === dismissed;
            if (key === outside) return;
            outside = key;
            const list = ids.map(x => project().points.find(q => q.id === x)).filter(Boolean), n = list.length, one = n % 10 === 1 && n % 100 !== 11;
            const open = notice.querySelector('details')?.open;
            const canMove = !readOnly && project().source.georef !== 'none' && current().extent.mode === 'fixed';
            notice.replaceChildren(h('div', { class: 'row' }, h('b', {}, t('Ārpus lapas ir ' + n + (one ? ' punkts' : ' punkti'), n + (n === 1 ? ' point is' : ' points are') + ' off the page')), h('span', { class: 'spacer' }),
                button('×', () => { dismissed = outside; notice.hidden = true; }, 'iconbtn', { 'aria-label': t('Paslēpt paziņojumu', 'Hide the message') })),
                h('details', { open: !!open }, h('summary', {}, t('Rādīt punktus', 'Show the points')), h('div', { class: 'row' }, list.map(q => canMove
                    ? button(q.name, () => change(p => setCenter(p, engine.placeToGrid(project(), q.pos, project().source.georef === 'scaled' ? 'local' : 'lks92'))), 'sm', { title: t('Pārvietot lapu pie šī punkta', 'Move the page to this point') })
                    : h('span', { class: 'chip' }, q.name)))));
        }
        function shown() {
            if (!draft) return project();
            const copy = { ...project(), printProfiles: JSON.parse(JSON.stringify(project().printProfiles)) };
            draft(copy.printProfiles.find(x => x.id === id), copy);
            return copy;
        }
        function middleOf(d) {
            const at = d.points.map(q => engine.placeToGrid(d, q.pos, 'lks92')), mid = key => (Math.min(...at.map(x => x[key])) + Math.max(...at.map(x => x[key]))) / 2;
            return { e: mid('e'), n: mid('n') };
        }
        function refuse(...content) {
            turn++; plan = null; movable = null;
            make.hidden = zoom.hidden = reset.hidden = nudge.hidden = true;
            sheet.classList.remove('movable'); sheet.replaceChildren(); warnOutside([]);
            verdict.replaceChildren(...content);
        }
        // Līdz jaunā lapa ir gatava, redzama paliek iepriekšējā. Nemainītos kartes attēlus dzinējs lieto atkārtoti.
        function preview() {
            const p = current();
            out.replaceChildren();
            reset.disabled = p.extent.area !== 'center'; // poga paliek savā vietā, lai lapa nelec
            let result;
            try { result = engine.planPrint(printable(shown(), id), id, optionsFor(engine, shown(), id)); }
            catch (e) { if (!e.code) throw e; refuse(h('p', { class: 'map-warn' }, ctx.explain(e))); return; }
            if (!result.ok) {
                const sim = simulationOf(project());
                if (result.reason === 'simulation-scale' || result.reason === 'simulation-mgrs') {
                    refuse(h('div', { class: 'card' }, h('h2', {}, t('Simulētajam režģim vajag citus iestatījumus', 'The simulated grid needs other settings')), h('p', { class: 'muted' }, t('Lapai jābūt mērogā ', 'The page must be at ') + scaleText(sim.realScale) + t(' ar simulēto režģi, lai kvadrāts derētu koordinātu noteicējam ', ' with the simulated grid, so that the square fits the coordinate reader ') + scaleText(sim.scale) + '.'),
                        !readOnly && h('div', { class: 'row map-actions' }, button(t('Sakārtot lapu', 'Fix the page'), () => change((x, d) => setSimulated(x, d)), 'primary'))));
                    return;
                }
                if (result.reason !== 'does-not-fit') { refuse(h('p', { class: 'map-warn' }, !ctx.english() && result.message || t('Šo karti ar šiem iestatījumiem nevar izdrukāt.', 'This map cannot be printed with these settings.'))); return; }
                const options = readOnly ? [] : alternatives(engine, project(), id);
                refuse(h('div', { class: 'card' }, h('h2', {}, t('Karte neietilpst lapā', 'The map does not fit the page')), h('p', { class: 'muted' }, t('Mērogs nav mainīts. ', 'The scale was not changed. ') + (options.length ? t('Izvēlies, ko mainīt:', 'Choose what to change:') : sim ? t('Simulētajam režģim mērogu mainīt nevar. Novieto lapu ar roku vai izdali vairākas lapas.', 'The simulated grid has one scale. Place the page by hand or hand out several pages.') : t('Samazini teritoriju vai izvēlies sīkāku mērogu.', 'Reduce the area or choose a smaller scale.'))),
                    h('div', { class: 'row map-actions' }, sim && !readOnly && button(t('Novietot ar roku', 'Place by hand'), () => change((x, d) => setCenter(x, middleOf(d)))), options.map(o => button(o.scale !== p.extent.scale ? scaleText(o.scale) : o.rotationDeg !== (p.extent.rotationDeg || 0) ? t('Bez pagrieziena', 'No rotation') : pageText(o), () => change(x => { Object.assign(x.page, { size: o.size, orientation: o.orientation }); x.extent.rotationDeg = o.rotationDeg; if (o.scale !== x.extent.scale) setScale(x, o.scale); }))))));
                return;
            }
            const mine = ++turn;
            plan = result.plan;
            sheet.style.setProperty('--page-ratio', plan.page.widthMm / plan.page.heightMm);
            Promise.resolve(engine.renderPreview(plan, sheet, files)).catch(e => { console.error(e); if (!closed && mine === turn) say(t('Priekšskatījumu neizdevās parādīt.', 'The preview could not be shown.'), true); });
            movable = !readOnly && plan.scale && plan.center && p.extent.mode === 'fixed' ? plan : null;
            sheet.classList.toggle('movable', !!movable);
            make.hidden = zoom.hidden = false; nudge.hidden = reset.hidden = !movable;
            const warnings = plan.warnings || [], fitted = plan.scale && p.extent.mode === 'fit' ? plan.scale : 0;
            warnOutside(warnings.filter(w => w.code === 'point-outside').flatMap(w => w.ids || []));
            // Drukas tiesības un maršruta līniju studija jau parāda pati.
            const strong = { 'simulation-printed-grid': 'This map image has the real LKS-92 grid printed in it, so real numbers will show too. Choose LVM OSM or the orthophoto.', 'simulation-negative': 'Some simulated coordinates on this page are below zero. Choose larger starting numbers.' };
            const loud = warnings.filter(w => strong[w.code]).map(w => ctx.english() ? strong[w.code] : w.message);
            const notes = ctx.english() ? [] : [...new Set(warnings.filter(w => !strong[w.code] && !['rights-unknown', 'route-visible', 'fit-scale', 'point-outside'].includes(w.code)).map(w => w.message))];
            verdict.replaceChildren(...(fitted ? [h('div', { class: 'map-warn' }, t('Lai teritorija ietilptu lapā, mērogs ir ', 'To fit the area on the page, the scale is ') + scaleText(fitted) + t('. Koordinātu noteicējs šim mērogam var nederēt.', '. The coordinate reader may not fit this scale.'),
                !readOnly && h('div', { class: 'map-gap' }, button(t('Nofiksēt mērogu ', 'Fix the scale ') + scaleText(fitted), () => change(x => setScale(x, fitted)))))] : []), ...loud.map(text => h('p', { class: 'map-warn' }, text)), ...notes.map(text => h('p', { class: 'muted' }, text)));
        }
        const report = (...content) => out.replaceChildren(h('div', {}, content), button('×', () => out.replaceChildren(), 'iconbtn', { 'aria-label': t('Paslēpt paziņojumu', 'Hide the message') }));
        async function makePdf() {
            if (draft) keep(); // PDF ir tieši tas, kas ir ievadīts
            if (busy || !plan) return;
            busy = true; make.disabled = true;
            const bar = h('p', { role: 'status' }, t('Gatavo PDF…', 'Preparing PDF…'));
            out.replaceChildren(bar);
            try {
                const { pdf } = await engine.renderPdf(plan, { ...files, onMissingTile: 'fail', onProgress: ({ done, total }) => { bar.textContent = t('Gatavo PDF… ', 'Preparing PDF… ') + Math.round(done / total * 100) + ' %'; } });
                if (closed) return;
                const url = URL.createObjectURL(pdf instanceof Blob ? pdf : new Blob([pdf], { type: 'application/pdf' }));
                const link = h('a', { href: url, download: ctx.fileName(project().name + ' ' + current().name) + '.pdf' }, t('Ja lejupielāde nesākās, atver failu šeit.', 'If the download did not start, open the file here.'));
                // Fails lejupielādējas pats; saite ir tikai pārlūkiem, kas to neļauj.
                report(h('p', {}, h('b', {}, t('PDF ir gatavs. ', 'The PDF is ready. ')), t('Drukājot izvēlies «Faktiskais izmērs» jeb 100 %. Pēc drukas ar lineālu izmēri kontroles nogriezni: tam jābūt tieši 100 mm.', 'Print at “Actual size” or 100 %. Then measure the control line with a ruler: it must be exactly 100 mm.')), h('p', {}, link));
                link.click();
            } catch (e) {
                if (closed) return;
                if (e.code !== 'missing-tile') console.error(e);
                report(h('p', { class: 'map-warn' }, e.code === 'missing-tile' ? t('Daļa kartes attēla neielādējās, tāpēc PDF nav izveidots. Pārbaudi internetu un mēģini vēlreiz.', 'Part of the map did not load, so no PDF was made. Check the connection and try again.') : t('PDF neizdevās izveidot.', 'The PDF could not be created.')));
            } finally { busy = false; make.disabled = false; }
        }
        const SPOTS = [['top-left', t('Augšā pa kreisi', 'Top left')], ['top-right', t('Augšā pa labi', 'Top right')], ['under-title', t('Zem virsraksta', 'Under the title')], ['below', t('Zem kartes', 'Below the map')]];
        function textFields(p) {
            const list = fieldsOf(p), edit = (key, work) => x => setFields(x, all => { work(all.find(f => f.id === key)); });
            const add = kind => {
                let n = 1;
                while (list.some(f => f.id === 'f' + n)) n++;
                const now = new Date(), today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
                change(x => setFields(x, all => [...all, { id: 'f' + n, kind, value: kind === 'date' ? today : '', at: kind === 'date' ? 'top-right' : 'below', shown: true }]));
                box.querySelector('[data-field="f' + n + '"] input')?.focus();
            };
            return [write(t('Virsraksts', 'Title'), p.text.title, 80, (x, v) => { x.text.title = v; }),
                ...list.map((f, i) => {
                    const name = f.kind === 'date' ? t('Datums', 'Date') : t('Teksts ', 'Text ') + (list.slice(0, i).filter(x => x.kind !== 'date').length + 1);
                    const value = h('input', { type: f.kind === 'date' ? 'date' : 'text', maxlength: f.kind === 'date' ? null : 160, value: f.value, disabled: readOnly, oninput: () => live(edit(f.id, x => { x.value = value.value.trim(); })), onchange: keep });
                    return h('div', { class: 'map-text' + (f.kind === 'date' ? ' date' : ''), 'data-field': f.id, role: 'group', 'aria-label': name }, field(name, value),
                        choose(t('Vieta', 'Place'), f.at, SPOTS, (x, v) => edit(f.id, q => { q.at = v; })(x)),
                        h('div', { class: 'row map-checks' }, tick(t('Rādīt lapā', 'Show on the page'), f.shown !== false, (x, v) => edit(f.id, q => { q.shown = v; })(x)), h('span', { class: 'spacer' }),
                            !readOnly && button(t('Izņemt', 'Remove'), () => change(x => setFields(x, all => all.filter(q => q.id !== f.id))), 'sm', { 'aria-label': t('Izņemt: ', 'Remove: ') + name })));
                }),
                !readOnly && list.length < MAX_FIELDS && h('div', { class: 'row' }, button(t('Pievienot tekstu', 'Add text'), () => add('text'), 'sm'), button(t('Pievienot datumu', 'Add a date'), () => add('date'), 'sm'))];
        }
        const controls = () => [...box.querySelectorAll('.map-print-side :is(input,select,button,summary)')];
        function paint() {
            const list = project().printProfiles, p = current() || list[0];
            const focus = controls().indexOf(document.activeElement), tag = document.activeElement?.tagName, top = box.querySelector('.map-print-side')?.scrollTop;
            const add = !readOnly && !ctx.fixed && h('div', { class: 'row' }, button(t('Jauna dalībnieka karte', 'New participant map'), () => create('participant'), 'sm'), button(t('Jauna vadītāja karte', 'New instructor map'), () => create('instructor'), 'sm'));
            if (!p) { box.replaceChildren(h('div', { class: 'card quiet' }, h('h2', {}, t('Vēl nav drukas iestatījumu', 'No print setup yet')), h('p', { class: 'muted map-gap' }, t('Dalībnieka kartē maršruta līnija pēc noklusējuma nav redzama.', 'The route line is hidden on the participant map by default.')), add, tester() && h('div', { class: 'map-gap' }, tester()))); return; }
            id = p.id;
            draft = null; clearTimeout(timer); clearTimeout(saving);
            const fit = p.extent.mode === 'fit', custom = !fit && (own === id || !SCALES.includes(p.extent.scale));
            const sim = simulationOf(project()), geo = project().source.georef !== 'none', placed = geo && project().source.georef !== 'scaled', gridOn = p.grid.type !== 'none', side = h('div', { class: 'map-print-side' },
                h('div', { class: 'card' }, choosePlain(t('Drukas iestatījums', 'Print setup'), id, list.map(x => [x.id, x.name]), v => { id = v; paint(); }), h('div', { class: 'row map-actions' }, add,
                    !readOnly && !ctx.fixed && button(t('Pārdēvēt', 'Rename'), () => ask({ title: t('Nosaukums', 'Name'), value: p.name, ok: t('Saglabāt', 'Save'), run: name => change(x => { x.name = name; }) }), 'sm'),
                    !readOnly && !ctx.fixed && button(t('Dzēst', 'Delete'), () => { if (commit(d => { d.printProfiles = d.printProfiles.filter(x => x.id !== id); })) { id = null; paint(); } }, 'sm danger')),
                    ctx.fixed && h('p', { class: 'muted map-gap' }, t('Izmaiņas šeit attiecas tikai uz šo izdruku. Izdotā karte nemainās.', 'Changes here apply to this printout only. The issued map stays as it is.'))),
                section('page', t('Lapa un mērogs', 'Page and scale'), h('div', { class: 'map-rules' },
                    choose(t('Lapa', 'Page'), p.page.size + ' ' + p.page.orientation, PAGES.map(([size, orientation]) => [size + ' ' + orientation, pageText({ size, orientation })]), (x, v) => { [x.page.size, x.page.orientation] = v.split(' '); }),
                    geo && scaleChoice(p, fit, custom),
                    geo && custom && !sim && ownScale(p),
areaChoice(p, fit),
                    rotation(p)),
                    geo && h('p', { class: 'muted map-gap' }, AREAS[!project().points.length && ['route', 'points'].includes(p.extent.area) ? 'empty' : p.extent.area]?.()),
                    geo && !fit && !readOnly && h('p', { class: 'muted map-gap' }, t('Karti priekšskatījumā var pavilkt ar peli vai pārvietot ar bultiņām. Mērogs nemainās.', 'You can drag the map in the preview with a mouse or move it with the arrows. The scale does not change.')),
                    geo && (sim || gridOn && !fit) && readerNote(p)),
                layerCard(p),
                section('shows', t('Kas redzams kartē', 'What the map shows'), h('div', { class: 'map-rules' },
                    choose(t('Punkti', 'Points'), shownPoints(p, project()), [['all', t('Visi', 'All')], ['ends', t('Tikai starts un finišs', 'Start and finish only')], ['selected', t('Izvēlētie', 'Chosen')], ['none', t('Nerādīt', 'None')]], (x, v) => {
                        x.points.ids = v === 'ends' ? ends(project()) : v === 'selected' ? project().points.map(q => q.id) : [];
                        x.points.show = v === 'ends' ? 'selected' : v;
                    }),
                    placed && choose(t('Režģis', 'Grid'), p.grid.type, [['none', t('Bez režģa', 'No grid')], ['lks92', sim ? t('Simulēts ', 'Simulated ') + scaleText(sim.scale) : 'LKS-92'], ...(!sim || p.grid.type === 'mgrs' ? [['mgrs', 'MGRS']] : [])], (x, v) => {
                        x.frame.coordinates = v !== 'none' && (!gridOn || x.frame.coordinates);
                        x.grid = v === 'none' ? { type: v } : { stepM: sim ? sim.stepM : x.extent.mode === 'fit' ? null : stepFor(x.extent.scale), ...GRID, ...(gridOn ? x.grid : {}), type: v };
                    }),
                    geo && gridOn && !sim && choose(t('Režģa solis', 'Grid step'), p.grid.stepM ?? 'auto', [...(fit || p.grid.stepM === null ? [['auto', t('Automātiski', 'Automatic')]] : []), ...[...new Set([...STEPS, ...(p.grid.stepM ? [p.grid.stepM] : [])])].sort((a, b) => a - b).map(s => [s, s.toLocaleString('lv-LV') + ' m' + (p.extent.scale ? ' · ' + String(+squareMm(p.extent.scale, s).toFixed(1)).replace('.', ',') + ' mm' : '')])], (x, v) => { x.grid.stepM = v === 'auto' ? null : +v; }),
                    geo && gridOn && choose(t('Režģa biezums', 'Grid line width'), p.grid.widthMm, [...new Set([...WIDTHS, p.grid.widthMm])].sort((a, b) => a - b).map(w => [w, String(w).replace('.', ',') + ' mm']), (x, v) => { x.grid.widthMm = +v; }),
                    geo && gridOn && gridColor(p)),
                    p.points.show === 'selected' && pointPicks(p),
                    p.audience === 'participant' && p.grid.type === 'mgrs' && h('p', { class: 'map-warn' }, t('Kartītes atbildes ir LKS-92 režģī. Ar MGRS karti dalībnieka koordinātas un leņķi ar tām nesakritīs.', 'Card answers are in LKS-92. With an MGRS map the participant’s coordinates and bearings will not match them.')),
                    h('div', { class: 'map-checks' }, tick(t('Punktu nosaukumi', 'Point names'), p.points.names, (x, v) => { x.points.names = v; }),
                        project().routes.map(r => tick(t('Līnija: ', 'Line: ') + r.name, p.routes.ids.includes(r.id), (x, v) => { x.routes.ids = x.routes.ids.filter(q => q !== r.id); if (v) x.routes.ids.push(r.id); })),
                        gridOn && tick(t('Koordinātas rāmī', 'Coordinates on the frame'), p.frame.coordinates, (x, v) => { x.frame.coordinates = v; }), (placed || !geo) && tick(t('Ziemeļu bulta', 'North arrow'), p.legend.north, (x, v) => { x.legend.north = v; }),
                        geo && tick(t('Mēroga josla', 'Scale bar'), p.legend.scaleBar, (x, v) => { x.legend.scaleBar = v; }),
                        !!engine.planAreas && project().plan?.zones.length > 0 && tick(t('Zonas', 'Zones'), zonesShown(p), (x, v) => { x.zones = v; })),
                    p.audience === 'participant' && p.routes.ids.length > 0 && h('p', { class: 'map-warn' }, t('Dalībnieks redzēs maršruta līniju.', 'The participant will see the route line.'))),
                section('texts', t('Teksti', 'Texts'), h('div', { class: 'fields' }, textFields(p))));
            box.replaceChildren(h('div', { class: 'map-print-main' }, ctx.newer, project().source.rights.print !== 'allowed' && h('p', { class: 'map-warn' }, t('Šīs kartes drukas tiesības nav apstiprinātas. Pirms izdales pārbaudi kartes lietošanas noteikumus.', 'Print rights for this map are not confirmed. Check its terms before handing it out.')), ownLayers(p), actions, verdict, stage), side);
            const next = controls()[focus];
            side.scrollTop = top || 0;
            if (focus >= 0 && next?.tagName === tag) next.focus({ preventScroll: true });
            preview();
        }
        const choosePlain = (label, value, options, set) => { const s = h('select', { onchange: () => set(s.value) }, options.map(([v, x]) => h('option', { value: v, selected: v === value }, x))); return field(label, s); };
        // «Pēdējais skats» seko redaktoram; tā vidu saglabā, lai tieši to pašu lapu izdrukātu arī no izdotās versijas.
        const seen = project().view?.center, stale = p => p.extent.area === 'view' && seen && JSON.stringify(p.extent.viewCenter) !== JSON.stringify(seen);
        if (!readOnly && !ctx.fixed && project().printProfiles.some(stale)) commit(d => d.printProfiles.filter(stale).forEach(p => setArea(p, 'view', d)));
        paint();
        // Lokālai kartei lapa vajag failu no ierīces; līdz tas ir nolasīts, redzams viss pārējais.
        const assetId = project().source.assetId;
        if (assetId) (async () => {
            const blob = await ctx.assets.get(assetId);
            if (closed) return;
            if (!blob) { say(t('Kartes fails šajā ierīcē nav atrasts, tāpēc PDF nevar izveidot.', 'The map file is not on this device, so no PDF can be made.'), true); return; }
            files = { source: project().source, assets: { [assetId]: blob } };
            keep();
            paint();
        })().catch(e => { console.error(e); if (!closed) say(t('Kartes failu neizdevās nolasīt.', 'The map file could not be read.'), true); });
        return { node: box, close() { closed = true; turn++; clearTimeout(timer); clearTimeout(saving); } };
    }
    return { open, profile, fieldsOf, setFields, setCenter, setArea, resetArea, setScale, setFit, setSimulated, simulationOf, stepFor, printable, shownPoints, alternatives, mismatches };
})();
if (typeof module !== 'undefined') module.exports = routeMapPrint;
