// RouteMap drukas studija. Lapas ģeometriju, priekšskatījumu un PDF veido dzinējs; šeit ir profila iestatījumi.
// Mērogu nekad nemaina klusām: ja teritorija neietilpst, vadītājam piedāvā variantus, kas tiešām der.
const routeMapPrint = (() => {
    const USUAL = [5000, 10000, 25000, 50000, 100000]; // ko piedāvā, ja karte lapā neietilpst
    const maths = () => globalThis.mapEngine.scales; // mērogu, režģu un noteicēju matemātika visiem moduļiem ir dzinējā
    const WIDTHS = [0.1, 0.2, 0.3, 0.5];
    // Tālummaiņa iet pa apaļiem mērogiem, lai lapā nekad nebūtu nejauša skaitļa, piemēram, 1:17 342.
    const ZOOMS = [1000, 1500, 2000, 2500, 3000, 4000, 5000, 7500, 10000, 12500, 15000, 20000, 25000, 30000, 40000, 50000, 75000, 100000, 150000, 200000, 250000, 300000, 400000, 500000, 750000, 1000000];
    // Nākamais mērogs: plus tuvina, mīnus attālina.
    function zoomed(scale, steps) {
        for (; steps > 0; steps--) scale = ZOOMS.findLast(x => x < scale) ?? scale;
        for (; steps < 0; steps++) scale = ZOOMS.find(x => x > scale) ?? scale;
        return scale;
    }
    const GRID = { color: '#1E5F96', widthMm: 0.2, labels: true };
    const STEPS = [100, 200, 500, 1000, 2000, 5000, 10000];
    // Lapas noteicējs. Bez izvēles tas ir 1:25 000, kā līdz šim. `known`: tie, kas vadītājam ir: trīs ātrās izvēles un pašu pievienotie.
    const readerOf = p => maths().readerFrom(p?.grid?.reader) || maths().readerFrom(25000), known = () => [25000, 50000, 100000, ...(typeof routeMapSetups === 'undefined' ? [] : routeMapSetups.readers())];
    // Glabā skaitli ātrajām izvēlēm (tā var lasīt arī vecāka versija) un pašu aprakstu pārējām.
    const keepReader = (p, reader) => { if (reader.id !== 'r25000' || p.grid.reader) p.grid.reader = maths().storedReader(reader); };
    const stepFor = (scale, reader) => maths().stepForReader({ scale, reader: maths().readerFrom(reader) || 25000 });
    // Zonas drukā ir visās lapās, kamēr vadītājs tās neizslēdz: aizliegta vai riska vieta jāzina arī dalībniekam.
    const zonesShown = p => p.zones ?? true;
    // Ceļš, kas aprēķināts pa ceļiem un takām, pēc noklusējuma ir tikai vadītāja lapā, jo tas ir atbilde.
    const pathShown = p => p.path ?? p.audience === 'instructor';
    // Apzīmējumu slāņi (project.overlay): lapā ir, kamēr tos neizslēdz; leģendas un aprakstu vieta ir lapas izvēle.
    const marksShown = p => p.symbols ?? true, legsOf = (engine, project, id) => { try { return engine.measureRoute(project, id).legs; } catch (e) { if (!e.code) throw e; return []; } };
    const pathsOf = (engine, project) => typeof routeMapPath === 'undefined' || !engine.placeToLatLng ? [] : routeMapPath.valid(engine, project);
    const optionsFor = (engine, project, id) => {
        const p = project.printProfiles.find(x => x.id === id);
        return { ...marks(), areas: engine.planAreas && zonesShown(p) ? engine.planAreas(project) : [], tracks: pathShown(p) ? pathsOf(engine, project).map(x => ({ line: x.line, color: '#1565c0', widthMm: 0.9 })) : [],
            ...(engine.cartography && project.overlay && { overlay: { audience: marksShown(p) ? p.audience === 'participant' ? 'participant' : 'print' : 'none', legend: marksShown(p) ? p.legendAt || 'none' : 'none', sheet: p.sheetAt || 'none', routeId: sheetRoute(project, p)?.id, legs: p.sheetAt && p.sheetAt !== 'none' && sheetRoute(project, p) ? legsOf(engine, project, sheetRoute(project, p).id) : [], lang: document.documentElement.lang === 'en' ? 'en' : 'lv' } }) };
    };
    const sheetRoute = (project, p) => project.routes.find(r => r.id === p.sheetRoute) || project.routes.find(r => r.pointIds.length > 1);
    const marks = () => routeMapParticipant.marks(); // logo un avota uzraksti; tos nosaka vienā vietā visām kartēm
    // Simulēts mācību režģis: numurus un instrumentus skaita simulētajos metros. Reizinātājs vienmēr ir no datiem,
    // tāpēc citā lapas mērogā mainās arī simulētais mērogs: 1:5 000 kā 1:25 000 ir tas pats, kas 1:10 000 kā 1:50 000.
    function simulationOf({ grid }) {
        if (!grid.simulation) return null;
        const { realScale, scale } = grid.simulation, factor = scale / realScale;
        return { realScale, scale, factor, stepM: grid.stepM ?? stepFor(scale) / factor };
    }
    // Režģa solis lapas mērogam, īstajos metros.
    function stepOn(project, scale, reader) {
        const sim = simulationOf(project);
        return !sim ? stepFor(scale, reader) : scale === sim.realScale ? sim.stepM : stepFor(scale * sim.factor, reader) / sim.factor;
    }
    // Noteicēja skala, kuras kvadrāts šajā mērogā iznāk precīzi. Vispirms tā, kas ir tieši kartes mērogā; `keep`: tad vadītāja līdzšinējā.
    function readerFor(project, scale, keep = 0) {
        const factor = simulationOf(project)?.factor ?? 1, as = Math.round(scale * factor), list = known().map(maths().readerFrom), kept = keep && maths().readerFrom(keep);
        return [...list.filter(r => r.scale === as), ...(kept ? [kept] : []), ...list].find(r => maths().checkReader({ reader: r, scale: as, stepM: Math.round(stepOn(project, scale, r) * factor * 1e6) / 1e6 }).status === 'ok') || null;
    }
    // Lapas skala un solis pēc tās mēroga. Ja neviena skala neder, paliek, kā bija, un lapa to pasaka.
    // `grid.manual`: soli un noteicēju nosaka vadītājs; tad tos maina tikai viņa nospiesta poga (`asked`).
    function matchReader(p, project, keep = false, asked = false) {
        if (p.grid.type === 'none' || p.extent.mode !== 'fixed' || p.grid.manual && !asked) return;
        const found = readerFor(project, p.extent.scale, keep ? readerOf(p) : 0);
        if (!found) return;
        keepReader(p, found);
        p.grid.stepM = stepOn(project, p.extent.scale, found);
    }
    function profile(project, audience, id, name) {
        const geo = project.source.georef !== 'none', placed = project.source.georef !== 'scaled' && geo, learner = audience === 'participant', sim = simulationOf(project), before = project.printProfiles?.find(p => p.grid?.reader)?.grid.reader;
        const printed = sim && project.grid.type === 'none' && project.source.kind !== 'online'; // režģis jau ir pašā kartē
        const tall = project.source.heightPx > project.source.widthPx; // sava karte uzreiz stāv lapā pareizi
        const scale = sim?.realScale || project.view?.taskScale || 25000; // uzdevuma mērogs, ja vadītājs to izvēlējies
        const fit = geo && readerFor(project, scale, before), found = fit ? maths().storedReader(fit) : before, reader = found === 25000 && !before ? undefined : found;
        return {
            id, name, audience, page: { size: 'A4', orientation: tall ? 'portrait' : 'landscape', marginsMm: [10, 10, 10, 10] },
            extent: { area: 'route', ...(!project.points.length && project.view?.center && { viewCenter: { ...project.view.center } }), paddingM: 200, mode: geo ? 'fixed' : 'fit', scale: geo ? scale : null, rotationDeg: 0 },
            layers: null, // tie paši, kas redaktorā; savus slāņus vadītājs izvēlas apzināti
            map: { opacity: 1 }, // kartes košums tikai šai drukai
            grid: placed && !printed ? { type: project.grid.type === 'mgrs' ? 'mgrs' : 'lks92', stepM: sim?.stepM ?? stepFor(scale, reader), ...GRID, ...(reader && { reader }), ...(project.look?.gridColor && { color: project.look.gridColor }) } : { type: 'none' },
            points: { show: 'all', ids: [], names: true, symbolMm: 6 },
            routes: { ids: learner ? [] : project.routes.slice(0, 1).map(r => r.id), widthMm: 0.6 },
            frame: { coordinates: placed && !printed }, legend: { north: placed || !geo, scaleText: geo, scaleBar: geo, attribution: true },
            text: { title: learner ? 'Orientēšanās uzdevums' : project.name, note: '', date: '', fields: [] }, control: { segmentMm: 100 }, output: { format: 'pdf', minDpi: 300 }
        };
    }
    const squareMm = (scale, stepM) => maths().squareMm(scale, stepM);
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
        const free = readerFor(project, sim ? sim.realScale : scale) || maths().readerFrom(25000); // lapas vēl nav: tāda būtu jaunā
        const paper = reader({ medium: 'paper', scale, stepM: !sheet ? stepOn(project, sim ? sim.realScale : scale, free) * (sim?.factor ?? 1) : sim && stepOf(sheet.grid) !== 0 ? sim.stepM * sim.factor : stepOf(sheet.grid), readerScale: maths().storedReader(sheet ? readerOf(sheet) : free) });
        if (sheet && paper.status !== 'ok') found.push({ code: 'paper', message: paper.message });
        // Pusi no mazākās iedaļas ar aci vēl var novērtēt, mazāk ne.
        const precision = digits === 12 ? 1 : 10 ** (5 - digits / 2);
        if (paper.divisionM && precision < paper.divisionM / 2) found.push({ code: 'digits', precision, division: paper.divisionM });
        const seen = project.participantView.grid ? Math.round(stepOf(project.grid) * (sim?.factor ?? 1) * 1e6) / 1e6 : 0, screen = reader({ medium: 'screen', stepM: seen, screenReader: maths().screenReader({ scale, stepM: seen }) });
        if (screen.status !== 'ok') found.push({ code: 'screen', message: screen.message });
        return found;
    }
    function setScale(p, scale, project = null) { delete p.extent.fromScale; Object.assign(p.extent, { mode: 'fixed', scale }); if (p.grid.type !== 'none' && !(p.grid.manual && p.grid.stepM)) p.grid.stepM = project ? stepOn(project, scale, readerOf(p)) : stepFor(scale, readerOf(p)); }
    // Mērogs un solis, kas izvēlēts simulētajam režģim: ar tiem kartītes koordinātu noteicējs der tieši.
    function setSimulated(p, project) {
        const sim = simulationOf(project);
        Object.assign(p.extent, { mode: 'fixed', scale: sim.realScale });
        if (p.grid.type !== 'none') Object.assign(p.grid, { type: 'lks92', stepM: sim.stepM });
        matchReader(p, project, true);
    }
    // Ietilpināta lapa: mērogu un režģa soli aprēķina dzinējs. Vajag teritoriju ar izmēru, nevis tikai vidu.
    function setFit(p, project) {
        delete p.extent.fromScale;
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
    // Tuvinot ar roku, atceras arī mērogu, no kura sākts.
    function zoomTo(p, scale, project = null) {
        const { mode, scale: was, fromScale = { mode, scale: was } } = p.extent;
        setScale(p, scale, project);
        if (project) matchReader(p, project, true);
        p.extent.fromScale = fromScale;
    }
    function setArea(p, area, project) {
        delete p.extent.from; delete p.extent.center;
        p.extent.area = area;
        // Izdotajā versijā redaktora skata nav, tāpēc tā vidu glabā arī šeit.
        if (area === 'view' && project.view?.center) p.extent.viewCenter = { ...project.view.center };
    }
    function resetArea(p, project) {
        const back = p.extent.fromScale;
        setArea(p, p.extent.from || (project.routes.length ? 'route' : 'points'), project);
        if (back) back.mode === 'fit' ? setFit(p, project) : (setScale(p, back.scale, project), matchReader(p, project, true));
    }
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
            p.extent.paddingM = 0; // brīvo malu lapa vajadzības gadījumā samazina pati
            if (engine.planPrint(printable(copy, id), id, marks()).ok) found.push({ size: p.page.size, orientation: p.page.orientation, scale: p.extent.scale, rotationDeg: p.extent.rotationDeg || 0 });
        };
        for (const [size, orientation] of PAGES) if (size !== now.page.size || orientation !== now.page.orientation) tryOut(p => Object.assign(p.page, { size, orientation }));
        if (now.extent.rotationDeg) tryOut(p => { p.extent.rotationDeg = 0; });
        for (const scale of USUAL) if (scale > now.extent.scale && now.extent.mode === 'fixed') tryOut(p => setScale(p, scale, project));
        return found.slice(0, 5);
    }
    // Kuras iestatījumu grupas atvērtas: paliek arī pēc pārzīmēšanas un citā kartē.
    const opened = { page: typeof innerWidth === 'undefined' || innerWidth > 900 };
    // Ar roku pārvietota vai tuvināta karte der tikai šai izdrukai, līdz vadītājs to saglabā. Paliek, pārejot uz citu sadaļu, bet ne pēc pārlādes.
    let handles = 'map'; // ko kustina rullītis, vilkšana un pogas: karti lapā vai visu lapu
    const pulled = new Set(); // kartes, kuras lietotājs lapā jau ir pakustinājis
    const trials = new Map(), copyOf = x => JSON.parse(JSON.stringify(x));
    function open(ctx) {
        const { h, t, button, field, commit, ask, say, engine } = ctx, project = () => ctx.project(), readOnly = ctx.readOnly();
        const box = h('div', { class: 'map-print' }), sheet = h('div', { class: 'map-sheet' }), verdict = h('div', {}), facts = h('p', { class: 'map-facts', role: 'status', hidden: true }), out = h('div', { class: 'map-done' }), notice = h('div', { class: 'map-outside', role: 'status', hidden: true });
        let files = { source: project().source, assets: {} }, reading = !!project().source.assetId, fileRead = null;
        let own = null, id = project().printProfiles[0]?.id, closed = false, busy = false, turn = 0, movable = null, zoomable = null, grip = null, finger = false, plan = null, draft = null, timer = 0, saving = 0, outside = '', dismissed = '';
        // Lapa stāv uz vietas: velkot un tālummainot kustas tikai karte rāmī. Kamēr kustas, zīmē ātro priekšskatījumu (`hand`),
        // projektā ieraksta vienreiz, kad kustība beigusies. Lapas vidus vienmēr ir LKS-92 metros, arī pagrieztai vai MGRS lapai.
        // Lapas palielinājums ir tikai ekrānam: izdruku tas nemaina. 1 nozīmē, ka lapa ietilpst logā.
        let near = 1, free = false;
        const inWindow = () => getComputedStyle(sheet).position === 'absolute';
        // Pirmoreiz kustinot, ap lapu rodas brīva vieta, lai to varētu pabīdīt arī nepalielinātu; uz ekrāna lapa tobrīd nepārvietojas.
        function loosen() {
            const page = sheet.firstElementChild;
            if (free || !page || !inWindow()) return;
            const was = page.getBoundingClientRect();
            free = true; sheet.classList.add('free');
            const now = page.getBoundingClientRect();
            sheet.scrollLeft += now.left - was.left; sheet.scrollTop += now.top - was.top;
        }
        function fitPage() {
            near = 1; free = false;
            sheet.style.setProperty('--page-near', 1);
            sheet.classList.remove('near', 'free');
            sheet.scrollLeft = sheet.scrollTop = 0;
            paintScaler();
        }
        function shiftPage(dx, dy) { loosen(); sheet.scrollLeft -= dx; sheet.scrollTop -= dy; paintScaler(); }
        const byPage = () => handles === 'page' || !zoomable;
        function magnify(next, x, y) {
            const page = sheet.firstElementChild, was = near;
            if (!page) return;
            loosen();
            near = Math.max(1, Math.min(8, next));
            if (near < 1.02) near = 1;
            const r = page.getBoundingClientRect(), s = sheet.getBoundingClientRect();
            x ??= s.left + s.width / 2; y ??= s.top + s.height / 2;
            const fx = (x - r.left) / r.width, fy = (y - r.top) / r.height;
            sheet.style.setProperty('--page-near', near);
            sheet.classList.toggle('near', near > 1);
            const now = page.getBoundingClientRect();
            sheet.scrollLeft += now.left + fx * now.width - x; sheet.scrollTop += now.top + fy * now.height - y;
            if (was !== near) paintScaler();
        }
        // Palielinātu lapu ar peli pārbīda skatā; pirksts to ritina pats.
        function grabPage(e) {
            if (e.button || e.pointerType === 'touch' || !inWindow() && near === 1) return;
            loosen();
            const from = { x: e.clientX + sheet.scrollLeft, y: e.clientY + sheet.scrollTop }, go = m => { sheet.scrollLeft = from.x - m.clientX; sheet.scrollTop = from.y - m.clientY; };
            sheet.setPointerCapture(e.pointerId);
            e.preventDefault();
            sheet.addEventListener('pointermove', go);
            const stop = () => { sheet.removeEventListener('pointermove', go); sheet.removeEventListener('pointerup', stop); sheet.removeEventListener('pointercancel', stop); paintScaler(); };
            sheet.addEventListener('pointerup', stop); sheet.addEventListener('pointercancel', stop);
        }
        const fingers = new Map();
        let hand = null, frameId = 0, handTimer = 0, wheel = 0;
        const base = () => hand?.plan || movable || zoomable;
        // Vieta lapā milimetros zem peles vai pirksta.
        function paperAt(x, y) {
            const r = sheet.firstElementChild.getBoundingClientRect(), k = base().page.widthMm / r.width;
            return { x: (x - r.left) * k, y: (y - r.top) * k };
        }
        const inFrame = ({ x, y }) => { const f = base().frame; return x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h; };
        // Karti novieto tā, lai vieta `place` ir lapas punktā `at`.
        function put(plan, place, at, scale) {
            const off = engine.pagePlace({ ...plan, center: { e: 0, n: 0 }, scale })(at), center = { e: place.e - off.e, n: place.n - off.n };
            hand = { plan: { ...plan, center, scale }, from: hand?.from || plan };
            pulled.add(project().id); demoUntil = 0; paintPull();
            frameId ||= requestAnimationFrame(() => { frameId = 0; if (hand && !closed) glide(); });
        }
        const lks = plan => ['lks92', 'local'].includes(plan.plane) ? plan.center : engine.geo.toPlane(engine.geo.fromPlane(plan.center, plan.plane), 'lks92');
        const byHand = ({ plan, from }) => p => { if (plan.scale !== from.scale || p.extent.mode === 'fit') zoomTo(p, plan.scale, project()); setCenter(p, lks(plan)); };
        function glide() {
            const d = shown(byHand(hand)), result = engine.planPrint(printable(d, id), id, optionsFor(engine, d, id));
            paintScaler();
            if (result.ok) Promise.resolve(engine.renderPreview(result.plan, sheet, { ...files, moving: true })).catch(console.error);
        }
        function settle() {
            clearTimeout(handTimer); cancelAnimationFrame(frameId); frameId = 0; wheel = 0;
            if (!hand) return;
            const work = byHand(hand);
            hand = null;
            tryOut(work);
        }
        // Ar roku mainīts novietojums vispirms ir tikai izmēģinājums.
        function tryOut(work) {
            if (ctx.fixed) { change(work); return; }
            if (draft) keep();
            const p = current();
            work(p, project());
            setTrial(p);
            paint();
        }
        const settleSoon = () => { clearTimeout(handTimer); handTimer = setTimeout(() => { if (!closed && !grip) settle(); }, 350); };
        // Tālummaiņa: `at` ir lapas vieta, kas paliek nekustīga; bez tās – kartes vidus.
        function zoomBy(steps, at) {
            const plan = base();
            if (!plan || busy) return;
            const { frame } = plan, spot = at || { x: frame.x + frame.w / 2, y: frame.y + frame.h / 2 }, scale = zoomed(plan.scale, steps);
            if (scale !== plan.scale) put(plan, engine.pagePlace(plan)(spot), spot, scale);
        }
        const spread = () => { const [a, b] = [...fingers.values()]; return { size: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
        function hold(x, y) {
            const plan = base(), at = paperAt(x, y);
            grip = { plan, x, y, place: engine.pagePlace(plan)(at), moved: !!hand, size: fingers.size > 1 ? Math.max(spread().size, 1) : 0 };
        }
        sheet.addEventListener('pointerdown', e => {
            if (byPage()) { grabPage(e); return; }
            if (!movable || busy || e.button || !sheet.firstElementChild || e.pointerType === 'touch' && !finger || fingers.size > 1) return; // pirksts lapu ritina, līdz ieslēdz vilkšanu
            if (!fingers.size && !inFrame(paperAt(e.clientX, e.clientY))) return;
            clearTimeout(handTimer);
            fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            sheet.setPointerCapture(e.pointerId);
            e.preventDefault();
            if (fingers.size > 1) { const s = spread(); hold(s.x, s.y); } else hold(e.clientX, e.clientY);
        });
        sheet.addEventListener('pointermove', e => {
            if (!grip || !fingers.has(e.pointerId)) return;
            fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            const s = fingers.size > 1 ? spread() : { x: e.clientX, y: e.clientY };
            if (!grip.moved && !grip.size && Math.hypot(s.x - grip.x, s.y - grip.y) < 4) return;
            grip.moved = true;
            let { scale } = grip.plan;
            if (grip.size && s.size) {
                const wanted = scale * grip.size / s.size;
                scale = [...ZOOMS, scale].reduce((a, b) => Math.abs(Math.log(b / wanted)) < Math.abs(Math.log(a / wanted)) ? b : a);
            }
            put(grip.plan, grip.place, paperAt(s.x, s.y), scale);
        });
        const release = e => {
            if (!fingers.delete(e.pointerId)) return;
            if (fingers.size) { const [f] = fingers.values(); hold(f.x, f.y); return; } // viens pirksts turpina vilkt
            grip = null;
            settle();
        };
        sheet.addEventListener('pointerup', release);
        sheet.addEventListener('pointercancel', release);
        // Rullītis virs kartes tuvina ap peli. Ārpus kartes rāmja tas ritina kā parasti. Telefona izkārtojumā lapa ritinās, tāpēc tur vajag Ctrl + rullīti.
        sheet.addEventListener('wheel', e => {
            if (!e.deltaY || !sheet.firstElementChild) return;
            if (byPage()) {
                if (!e.ctrlKey && !inWindow()) return;
                e.preventDefault();
                magnify(near * Math.exp(-Math.max(-150, Math.min(150, (e.deltaMode ? e.deltaY * 40 : e.deltaY) * (e.ctrlKey && Math.abs(e.deltaY) < 40 ? 5 : 1))) * .0018), e.clientX, e.clientY);
                return;
            }
            if (!base() || readOnly || busy) return;
            const at = paperAt(e.clientX, e.clientY);
            if (!inFrame(at) || !e.ctrlKey && !inWindow()) return;
            e.preventDefault();
            if (grip) return;
            const size = e.deltaMode ? e.deltaY * 40 : e.ctrlKey && Math.abs(e.deltaY) < 40 ? e.deltaY * 6 : e.deltaY;
            if (wheel * size < 0) wheel = 0;
            wheel += size;
            const steps = Math.trunc(wheel / 80);
            if (steps) { wheel -= steps * 80; zoomBy(Math.max(-1, Math.min(1, -steps)), at); }
            if (hand) settleSoon();
        }, { passive: false });
        sheet.addEventListener('pointerleave', () => { if (!grip) settle(); });
        // Karti lapā pabīda par dotajiem milimetriem (pa labi, uz leju).
        function move(plan, dx, dy) {
            const { frame } = plan, at = { x: frame.x + frame.w / 2, y: frame.y + frame.h / 2 };
            put(plan, engine.pagePlace(plan)(at), { x: at.x + dx, y: at.y + dy }, plan.scale);
            settle();
        }
        // Telefonā un ar tastatūru: katrs solis pārvieto drukājamo laukumu par 20 mm lapā.
        const arrows = [], nudgeWord = h('span', { class: 'muted' }, t('Pārvietot laukumu', 'Move area'));
        const nudge = h('div', { class: 'tool-set map-nudge', hidden: true, role: 'group', 'aria-label': t('Pārvietot kartes laukumu', 'Move the map area') }, nudgeWord, h('div', { class: 'tool-line' }, h('div', { class: 'seg' },
            [['←', t('pa kreisi', 'left'), 20, 0], ['↑', t('uz augšu', 'up'), 0, 20], ['↓', t('uz leju', 'down'), 0, -20], ['→', t('pa labi', 'right'), -20, 0]].map(([sign, name, dx, dy]) => {
                const b = button(sign, () => { if (byPage()) shiftPage(-dx * 4, dy * 4 * -1); else if (movable && !busy) move(movable, dx, dy); b.focus(); }, 'iconbtn', { 'aria-label': t('Pārvietot laukumu ', 'Move the area ') + name });
                arrows.push([b, name]);
                return b;
            })), navigator.maxTouchPoints > 0 && button(t('Vilkt ar pirkstu', 'Drag with a finger'), e => {
                finger = !finger;
                sheet.classList.toggle('finger', finger);
                e.currentTarget.classList.toggle('on', finger);
                e.currentTarget.setAttribute('aria-pressed', String(finger));
            }, 'map-finger', { 'aria-pressed': 'false' })));
        const scaleNow = h('b', { class: 'map-scale-now', 'aria-live': 'polite' });
        const zoomer = (sign, steps) => { const b = button(sign, () => { if (byPage()) magnify(near * (steps > 0 ? 1.25 : .8)); else { zoomBy(steps); if (hand) settle(); } b.focus(); }, 'iconbtn'); return b; };
        const less = zoomer('−', -1), more = zoomer('+', 1), scaleWord = h('span', { class: 'muted' });
        const modes = [['map', t('Karti', 'Map'), t('Rullītis, vilkšana un pogas maina karti lapā', 'The wheel, dragging and buttons change the map on the page')], ['page', t('Lapu', 'Page'), t('Rullītis, vilkšana un pogas palielina visu lapu tikai ekrānā; izdruka nemainās', 'The wheel, dragging and buttons enlarge the whole page on screen only; the printout does not change')]]
            .map(([key, label, title]) => { const b = button(label, () => { settle(); handles = key; paintScaler(); }, 'sm', { title }); b.dataset.mode = key; return b; });
        const fitted = button(t('Ietilpināt', 'Fit'), fitPage, 'map-reset map-fit', { hidden: true, 'aria-label': t('Ietilpināt lapu logā', 'Fit the page in the window'), title: t('Ietilpināt lapu logā', 'Fit the page in the window') });
        const switcher = h('div', { class: 'tool-set map-modes', role: 'group', 'aria-label': t('Ko kustināt', 'What to move') }, h('span', { class: 'muted' }, t('Kustināt', 'Move')), h('div', { class: 'seg' }, modes));
        function paintScaler() {
            const whole = byPage();
            switcher.hidden = !zoomable;
            for (const b of modes) { const on = b.dataset.mode === (whole ? 'page' : 'map'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
            scaleWord.textContent = whole ? t('Lapa ekrānā', 'Page on screen') : t('Mērogs', 'Scale');
            scaleNow.textContent = whole ? Math.round(near * 100) + ' %' : scaleText((hand?.plan || zoomable).scale);
            for (const [b, name] of [[less, whole ? t('Attālināt lapu', 'Zoom the page out') : t('Attālināt karti lapā', 'Zoom the map out')], [more, whole ? t('Tuvināt lapu', 'Zoom the page in') : t('Tuvināt karti lapā', 'Zoom the map in')]]) { b.setAttribute('aria-label', name); b.title = name; }
            sheet.classList.toggle('movable', !whole && !!movable);
            sheet.classList.toggle('paged', whole);
            fitted.hidden = !whole || !free && near === 1;
            paintPull();
            for (const [b, name] of arrows) b.setAttribute('aria-label', (whole ? t('Pārvietot lapu ', 'Move the page ') : t('Pārvietot laukumu ', 'Move the area ')) + name);
            nudgeWord.textContent = whole ? t('Pārvietot lapu', 'Move page') : t('Pārvietot laukumu', 'Move area');
        }
        const scaler = h('div', { class: 'tool-set map-scaler', hidden: true, role: 'group', 'aria-label': t('Tālummaiņa', 'Zoom') }, scaleWord, h('div', { class: 'tool-line' }, h('div', { class: 'seg' }, less, scaleNow, more)));
        // Atjauno tikai vietu lapā; mērogs, lapa, teksti, simboli un režģis paliek.
        const reset = button('↺ ' + t('Atiestatīt', 'Reset'), () => { if (trial()) { trials.delete(trialKey()); paint(); } else change((p, d) => resetArea(p, d)); }, 'map-reset', { hidden: true, 'aria-label': '↺ ' + t('Atiestatīt novietojumu', 'Reset the position'), title: t('Atiestatīt novietojumu', 'Reset the position') });
        const make = button(t('Izveidot PDF', 'Create PDF'), makePdf, 'primary');
        // Printera pārbaude ir pieejama vienmēr, arī kamēr drukas iestatījumu vēl nav.
        const tester = () => typeof routeMapPrinter !== 'undefined' && routeMapPrinter.available(engine) && button(t('Printera testa lapas', 'Printer test pages'), () => routeMapPrinter.open({ h, t, button, field, engine, english: ctx.english, fileName: ctx.fileName, page: current()?.page }));
        // Variantu logu vienmēr var atvērt no jauna; kad to aizver, poga uz brīdi izceļas, lai redzētu, kur tas palika.
        const fitOpen = button(t('Pielāgot karti lapai', 'Fit the map to the page'), () => compare(), '', { name: 'compare-fit-side' });
        // Paskaidrojumi jaunam lietotājam ir vienuviet aiz pogas, nevis izmētāti pa lapu. Kas attiecas uz šo karti, ir pirmais, un poga to parāda ar punktu.
        let hints = [], demoUntil = 0;
        // Padoms ne tikai stāsta: uzspiežot tas parāda vietu vai kustību pašā lapā.
        function point(...all) {
            showTips(false);
            const found = all.filter(Boolean);
            for (const x of found) { const part = x.closest('details'); if (part) part.open = true; x.classList.remove('is-here'); void x.offsetWidth; x.classList.add('is-here'); setTimeout(() => x.classList.remove('is-here'), 6000); }
            found[0]?.scrollIntoView({ block: 'nearest' }); (found[0]?.matches('button,select,input') ? found[0] : found[0]?.querySelector('button,select,input'))?.focus({ preventScroll: true });
        }
        const TRY = {
            move() { box.querySelector('.map-modes button')?.click(); demoUntil = Date.now() + 9000; setTimeout(() => { if (!closed) paintPull(); }, 9100); point(box.querySelector('.map-modes'), scaler, nudge); stage.scrollIntoView({ block: 'nearest' }); paintPull(); },
            save: () => point(reset),
            middle: () => point([...box.querySelectorAll('[data-key=page] label')].find(x => x.firstChild?.textContent.trim() === t('Teritorija', 'Area')) || box.querySelector('[data-key=page]')),
            reader() { showTips(false); compare(); },
            pdf: () => point(make),
            layers: () => point(box.querySelector('.look-slider') || box.querySelector('[data-key=layers]'))
        };
        const tips = h('div', { class: 'map-tips', hidden: true, role: 'region', 'aria-label': t('Padomi', 'Tips') }), tipsButton = button([h('i', { 'aria-hidden': 'true' }, 'i'), h('span', {}, t('Padomi', 'Tips'))], () => showTips(tips.hidden), 'map-tips-open', { name: 'print-tips', 'aria-expanded': 'false' });
        function showTips(on) { tips.hidden = !on; tipsButton.setAttribute('aria-expanded', String(on)); tipsButton.classList.toggle('on', on); if (on) paintTips(); }
        const TIPS_LOOK = 'route-suite:v1:print-tips-look';
        let tipsLook = 'columns'; try { if (localStorage.getItem(TIPS_LOOK) === 'list') tipsLook = 'list'; } catch { /* paliek kolonnas */ }
        function paintTips() {
            tips.classList.toggle('is-list', tipsLook === 'list');
            fitOpen.hidden = !mayChoose();
            tipsButton.classList.toggle('has-note', hints.length > 0);
            const p = current(); if (tips.hidden || !p) return;
            const geo = project().source.georef !== 'none', own = project().source.kind !== 'online', item = (name, act, ...text) => h('li', {}, act ? h('button', { type: 'button', class: 'map-tip', onclick: TRY[act] }, h('b', {}, name), text.map(x => h('span', {}, x)), h('span', { class: 'map-tip-go' }, act === 'move' ? t('Parādīt kustībā', 'Show it moving') : act === 'reader' ? t('Atvērt variantus', 'Open the options') : t('Parādīt, kur tas ir', 'Show where it is'), ' ›')) : [h('b', {}, name), ...text.map(x => h('p', {}, x))]);
            tips.replaceChildren(h('div', { class: 'row' }, h('h2', {}, t('Padomi drukai', 'Print tips')), h('span', { class: 'spacer' }), h('div', { class: 'seg map-tips-look', role: 'group', 'aria-label': t('Padomu izkārtojums', 'Tips layout') }, [['columns', t('Kolonnas', 'Columns')], ['list', t('Saraksts', 'List')]].map(([key, name]) => button(name, () => { tipsLook = key; try { localStorage.setItem(TIPS_LOOK, key); } catch { /* izvēle paliek līdz lapas aizvēršanai */ } paintTips(); tips.querySelector('.map-tips-look .on')?.focus(); }, tipsLook === key ? 'on' : '', { 'aria-pressed': String(tipsLook === key) }))), button('×', () => { showTips(false); tipsButton.focus(); }, 'iconbtn', { 'aria-label': t('Aizvērt padomus', 'Close the tips') })), h('ol', {}, [
                hints.length > 0 && item(t('Par šo karti', 'About this map'), null, ...hints),
                geo && !readOnly && item(t('Kustini karti vai lapu', 'Move the map or the page'), 'move', t('«Karti»: velc karti lapā, ar rullīti vai − / + maini mērogu. «Lapu»: tikai palielini skatu ekrānā, izdruka nemainās.', '“Map”: drag the map on the page and change the scale with the wheel or − / +. “Page”: only enlarges the view, the printout stays the same.')),
                geo && !ctx.fixed && !readOnly && item(t('Vai izmaiņas saglabājas?', 'Are changes saved?'), 'save', t('Pavilkta vai tuvināta karte attiecas tikai uz šo izdruku, līdz izvēlies «Saglabāt». «Atiestatīt» atgriež iepriekšējo.', 'A dragged or zoomed map applies to this printout only until you choose to save. “Reset” brings back the earlier one.')),
                geo && item(t('Kas ir lapas vidū', 'What is in the middle of the page'), 'middle', AREAS[!project().points.length && ['route', 'points'].includes(p.extent.area) ? 'empty' : p.extent.area]?.() || ''),
                geo && item(t('Mērogs un koordinātu noteicējs', 'Scale and coordinate reader'), mayChoose() && own ? 'reader' : null, t('Noteicējs der, ja režģa kvadrāts uz papīra ir tikpat liels kā tā skala: 1:25 000 ir 4 cm, 1:50 000 ir 2 cm, 1:100 000 ir 1 cm.', 'The reader fits when the grid square on paper is as large as its scale: 1:25,000 is 4 cm, 1:50,000 is 2 cm, 1:100,000 is 1 cm.') + (mayChoose() && own ? t(' «Pielāgot karti lapai» parāda, kā to panākt ar tavu karti.', ' “Fit the map to the page” shows how to get that with your map.') : '')),
                item(t('Kā drukāt', 'How to print'), 'pdf', t('Nospied «Izveidot PDF» un drukas logā izvēlies «Faktiskais izmērs» jeb 100 %. Tad ar lineālu izmēri kontroles nogriezni lapas apakšā: tam jābūt tieši 100 mm.', 'Press “Create PDF” and choose “Actual size” or 100 % in the print window. Then measure the control line at the bottom with a ruler: it must be exactly 100 mm.')),
                item(t('Karte un slāņi', 'Map and layers'), 'layers', t('Kartes košums un izvēles labajā pusē attiecas tikai uz šo drukas iestatījumu.', 'Map strength and the choices on the right apply to this print setup only.') + (own ? '' : ' ' + (p.layers ? t('Drukai ir savi slāņi. Ja redaktorā nomaini karti, druka nemainās.', 'This printout has its own layers. Changing the map in the editor does not change it.') : t('Ja redaktorā nomaini karti, mainās arī druka.', 'Changing the map in the editor changes the printout too.'))))
            ].filter(Boolean)));
        }
        const actions = h('div', { class: 'map-print-do', onkeydown: e => { if (e.key === 'Escape' && !tips.hidden) { showTips(false); tipsButton.focus(); } } }, h('div', { class: 'tool-set map-files', role: 'group', 'aria-label': t('Izdruka', 'Printout') }, h('span', { class: 'muted' }, t('Izdruka', 'Printout')), h('div', { class: 'tool-line' }, make, tester())), switcher, scaler, nudge, reset, fitted, h('div', { class: 'map-help' }, fitOpen, tipsButton), tips), stage = h('div', { class: 'map-stage' }, notice, sheet, out);
        // Kustīgas bultiņas ap karti rāda, ka to var pavilkt. Tās pazūd, tiklīdz lietotājs karti pakustina.
        const nudgeHint = h('div', { class: 'map-pull', hidden: true, 'aria-hidden': 'true' }, ['up', 'right', 'down', 'left'].map(way => h('i', { class: way })), h('span', {}, navigator.maxTouchPoints > 0 && innerWidth <= 900 ? t('Karti var pārvietot ar bultiņām virs lapas', 'Move the map with the arrows above the page') : t('Pavelc karti, lai to pārvietotu', 'Drag the map to move it')));
        stage.append(nudgeHint);
        const placedHere = new Set(); // jaunu izdruku lapā nolika rīks, nevis lietotājs
        function paintPull() {
            const page = sheet.firstElementChild, on = !!page && !!movable && !byPage() && !hand && (Date.now() < demoUntil || !pulled.has(project().id) && !trial() && (current()?.extent.area !== 'center' || placedHere.has(trialKey())));
            nudgeHint.hidden = !on;
            if (!on) return;
            const r = page.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = r.width / movable.page.widthMm, { x, y, w, h: tall } = movable.frame;
            Object.assign(nudgeHint.style, { left: r.left - s.left + stage.scrollLeft + x * k + 'px', top: r.top - s.top + stage.scrollTop + y * k + 'px', width: w * k + 'px', height: tall * k + 'px' });
        }
        const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { if (!closed) paintPull(); });
        watch?.observe(stage); watch?.observe(sheet);
        const trialKey = () => project().id + ' ' + id, saved = () => project().printProfiles.find(x => x.id === id);
        function trial() {
            const x = trials.get(trialKey());
            return x && !ctx.fixed && x.source === JSON.stringify(project().source) ? x : null; // citai kartei vai kalibrēšanai vieta vairs neder
        }
        function withTrial(p) {
            const x = trial();
            if (!x) return p;
            p.extent = copyOf(x.extent);
            if (p.grid.type !== 'none') { p.grid.stepM = x.stepM; if (x.reader) p.grid.reader = x.reader; else delete p.grid.reader; }
            return p;
        }
        function setTrial({ extent, grid }) {
            const quiet = trial()?.quiet;
            if (JSON.stringify(extent) === JSON.stringify(saved().extent)) trials.delete(trialKey());
            else trials.set(trialKey(), { extent: copyOf(extent), stepM: grid.stepM, reader: grid.reader, quiet, source: JSON.stringify(project().source) });
        }
        // Drukas iestatījums tā, kā to redz lapā.
        const current = () => { const p = saved(); return p && withTrial(copyOf(p)); };
        // Rinda vienmēr aizņem to pašu vietu, lai lapa zem tās nelec.
        const keeper = h('div', { class: 'row map-keep', role: 'status' });
        function paintKeeper() {
            const x = trial();
            keeper.hidden = !zoomable || ctx.fixed;
            keeper.replaceChildren(...(!x ? []
                : [h(x.quiet ? 'span' : 'b', {}, x.quiet ? t('Tikai šai izdrukai; karte nav mainīta.', 'For this printout only; the map is unchanged.') : t('Vai šo vietu un mērogu saglabāt arī kartē?', 'Save this place and scale to the map too?')),
                    button(t('Saglabāt kartē', 'Save to the map'), keepTrial, x.quiet ? 'sm' : 'sm primary'),
                    !x.quiet && button(t('Nē, tikai šai izdrukai', 'No, this printout only'), () => { x.quiet = true; paintKeeper(); }, 'sm')].filter(Boolean)));
        }
        function keepTrial() {
            settle();
            if (draft) keep();
            const plan = zoomable;
            if (!trial() || !plan) return;
            if (!commit(d => withTrial(d.printProfiles.find(x => x.id === id)))) return;
            trials.delete(trialKey());
            ctx.showPrinted?.(lks(plan), plan.scale, saved().audience === 'participant');
            say(t('Saglabāts. Sadaļā «Karte» tagad ir tā pati vieta un mērogs.', 'Saved. The Map section now shows the same place and scale.'));
            paint();
        }
        // Kamēr novietojums nav saglabāts, citu iestatījumu maiņa to nesaglabā netīšām: vieta un mērogs paliek izmēģinājumā, pārējais iet projektā.
        function around(work) {
            const x = trial();
            if (!x) return work;
            return (p, d) => {
                const q = withTrial(copyOf(p)), { extent, grid } = p;
                work(q, d);
                const step = grid.type === 'none' ? extent.mode === 'fit' ? null : stepOn(d, extent.scale, readerOf(q)) : q.grid.stepM !== x.stepM && q.extent.scale === x.extent.scale ? q.grid.stepM : grid.stepM;
                around.next = copyOf(q);
                Object.assign(p, q, { extent });
                if (q.grid.type !== 'none') p.grid = { ...q.grid, stepM: step };
                // Skala pieder pie mēroga: izmēģinājuma mērogam tā var būt cita nekā saglabātajai lapai.
                if (grid.type !== 'none' && q.grid.type !== 'none' && q.extent.scale !== extent.scale) { if (grid.reader) p.grid.reader = grid.reader; else delete p.grid.reader; }
            };
        }
        const metres = m => m >= 1000 ? String(m / 1000).replace('.', ',') + ' km' : String(+m.toFixed(1)).replace('.', ',') + ' m';
        const scaleText = s => '1:' + s.toLocaleString('lv-LV'), cmText = mm => (mm / 10).toLocaleString(ctx.english() ? 'en' : 'lv-LV', { maximumFractionDigits: 2 }) + ' cm';
        const pageText = p => p.size + ' ' + (p.orientation === 'portrait' ? t('stāvus', 'portrait') : t('guļus', 'landscape'));
        // Vēl nesaglabāto ievadi ieraksta kopā ar nākamo izmaiņu, lai tā nepazūd.
        function change(work) {
            const pending = draft;
            draft = null;
            const all = around(work), run = d => { const p = d.printProfiles.find(x => x.id === id); pending?.(p, d); all(p, d); };
            around.next = null;
            if (all === work) commit(run);
            else {
                const copy = copyOf(project());
                run(copy);
                const next = around.next;
                if (JSON.stringify(copy) === JSON.stringify(project()) || commit(run)) setTrial(next);
            }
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
            const sim = simulationOf(project()), name = v => scaleText(v) + (sim ? t(' (kā ', ' (as ') + scaleText(Math.round(v * sim.factor)) + ')' : '');
            const s = h('select', { name: 'scale', disabled: readOnly, onchange: () => {
                own = s.value === 'own' ? id : null;
                if (s.value === 'own' && !fit) { paint(); return; }
                change((x, d) => { if (s.value === 'fit') setFit(x, d); else { setScale(x, s.value === 'own' ? sim?.realScale || 25000 : +s.value, d); matchReader(x, d); } });
            } }, [...maths().MAP_SCALES.map(v => [v, name(v)]), ['own', t('Savs mērogs', 'Custom scale')], ['fit', t('Ietilpināt lapā', 'Fit to page')]].map(([v, x]) => h('option', { value: v, selected: v === (fit ? 'fit' : custom ? 'own' : p.extent.scale) }, x)));
            return field(t('Mērogs', 'Scale'), s);
        }
        function ownScale(p) {
            const i = h('input', { type: 'text', name: 'own-scale', inputmode: 'numeric', maxlength: 9, value: String(p.extent.scale), disabled: readOnly, onchange: () => {
                const scale = +i.value.replace(/^\s*1\s*:/, '').replace(/\s/g, '');
                if (!maths().isMapScale(scale)) { say(t('Mērogam ieraksti veselu skaitli no 1000 līdz 1 000 000.', 'Enter the scale as a whole number from 1000 to 1,000,000.'), true); i.value = String(p.extent.scale); return; }
                change((x, d) => { setScale(x, scale, d); matchReader(x, d); });
            } });
            return field(t('Savs 1:N', 'Custom 1:N'), i);
        }
        function gridColor(p) {
            const i = h('input', { type: 'color', value: p.grid.color, disabled: readOnly, onchange: () => change(x => { x.grid.color = i.value; }) });
            return field(t('Režģa krāsa', 'Grid colour'), i);
        }
        // Noteicēja izvēle režģi un mērogu nemaina: ja tie nesakrīt, lapa to pasaka un piedāvā risinājumus.
        function readerChoice(p) {
            const now = readerOf(p), set = r => { asked.add(id); change(x => { x.grid.reader = maths().storedReader(r); }); }; // risinājumi ir pogās pie lapas, tāpēc variantu logs pats nelec priekšā
            const s = h('select', { name: 'reader', disabled: readOnly, onchange: () => { if (s.value !== 'own') { set(routeMapSetups.byValue(s.value, now)); return; } s.value = routeMapSetups.valueOf(now); routeMapSetups.askReader(ctx, now, set); } }, routeMapSetups.options(ctx, now));
            return field(t('Noteicēja skala', 'Reader scale'), s);
        }
        // Lapas skaitļi vienā rindā virs priekšskatījuma: ko lasa kartē, ko mēra ar noteicēju un cik liels ir kvadrāts uz papīra.
        function paintFacts(p) {
            const simulation = project().grid.simulation;
            if (!plan?.scale) { facts.hidden = true; return; }
            const n = maths().sheetNumbers({ scale: plan.scale, stepM: p.grid.type === 'none' ? 0 : plan.stepM, reader: readerOf(p), simulation }), fact = (name, value, bad) => h('span', { class: bad ? 'is-bad' : '' }, name + ' ', h('b', {}, value));
            const mm = n.squareMm.toLocaleString(ctx.english() ? 'en' : 'lv-LV', { maximumFractionDigits: 1 }) + ' mm', wrong = n.check && n.check.status !== 'ok';
            facts.hidden = false;
            facts.replaceChildren(...[fact(t('Kartes mērogs', 'Map scale'), scaleText(n.printScale)), n.simulated && fact(t('Uzdevumā kā', 'In the task as'), scaleText(Math.round(n.taskScale))),
                n.stepM > 0 && fact(t('Režģis', 'Grid'), metres(n.taskStepM) + (n.simulated ? t(' (dabā ', ' (on the ground ') + metres(n.stepM) + ')' : '')), n.stepM > 0 && fact(t('Kvadrāts uz papīra', 'Square on paper'), mm),
                n.stepM > 0 && p.grid.type === 'lks92' && fact(t('Noteicējs', 'Reader'), scaleText(n.reader.scale) + (wrong ? t(', vajag ', ', needs ') + +n.reader.edgeMm.toFixed(1) + ' mm' : ' ✓'), wrong)].filter(Boolean));
        }
        // Paplašinātie iestatījumi: kas nosaka soli un noteicēju, gatavie un pašu profili, malas un printeris.
        function advanced(p, { geo, gridOn, sim }) {
            const own = routeMapSetups.read(), std = maths().STANDARD_PRESETS, pick = h('select', { name: 'preset', disabled: readOnly, onchange: () => { const x = std.find(q => q.id === pick.value) || own.presets.find(q => q.id === pick.value); if (x) usePreset(x); } },
                h('option', { value: '' }, t('Izvēlies…', 'Choose…')), geo && gridOn && !sim && h('optgroup', { label: t('Gatavi profili', 'Ready-made') }, std.map(x => h('option', { value: x.id }, scaleText(x.scale) + ' · ' + metres(x.stepM) + ' · ' + t('noteicējs ', 'reader ') + scaleText(maths().readerFrom(x.reader).scale)))),
                own.presets.length > 0 && h('optgroup', { label: t('Mani profili', 'My profiles') }, own.presets.map(x => h('option', { value: x.id }, x.name))));
            const numeric = (name, label, value, set, min, max) => { const i = h('input', { type: 'text', inputmode: 'decimal', maxlength: 8, name, value: String(value).replace('.', ','), disabled: readOnly, onchange: () => { const v = routeMapSetups.number(i.value); if (!(i.value.trim() && v >= min && v <= max)) { say(label + ': ' + min.toLocaleString('lv-LV') + '–' + max.toLocaleString('lv-LV') + '.', true); i.value = String(value).replace('.', ','); return; } change(x => set(x, v)); } }); return field(label, i); };
            const row = (name, kind, id) => h('li', {}, h('span', {}, name), !readOnly && button(t('Dzēst', 'Delete'), () => { routeMapSetups.remove(kind, id); paint(); }, 'sm', { 'aria-label': t('Dzēst: ', 'Delete: ') + name }));
            return section('advanced', t('Paplašināti iestatījumi', 'Advanced settings'), h('div', { class: 'map-rules' },
                geo && gridOn && !isFitted(p) && choose(t('Režģa solis un noteicējs', 'Grid step and reader'), p.grid.manual ? 'manual' : 'auto', [['auto', t('Automātiski pēc mēroga', 'Automatic, by the scale')], ['manual', t('Nosaku pats', 'I set them')]], (x, v, d) => { if (v === 'manual') x.grid.manual = true; else { delete x.grid.manual; setScale(x, x.extent.scale, d); matchReader(x, d); } }),
                field(t('Profils', 'Profile'), pick),
                geo && gridOn && !sim && !isFitted(p) && numeric('own-step', t('Savs režģa solis, m', 'My own grid step, m'), p.grid.stepM, (x, v) => { asked.add(id); x.grid.stepM = v; x.grid.manual = true; }, 1, 100000)),
                p.grid.manual && h('p', { class: 'muted' }, t('Mainot mērogu, solis un noteicējs paliek, kā esi iestatījis. Ja tie vairs nesakrīt, to redzēsi virs lapas.', 'When the scale changes, the step and the reader stay as you set them. If they no longer match, it is shown above the page.')),
                h('b', {}, t('Lapas malas, mm', 'Page margins, mm')), h('div', { class: 'map-rules map-edges' }, [[t('Augša', 'Top')], [t('Labā', 'Right')], [t('Apakša', 'Bottom')], [t('Kreisā', 'Left')]].map(([name], i) => numeric('margin-' + i, name, p.page.marginsMm[i], (x, v) => { x.page.marginsMm = x.page.marginsMm.map((was, n) => n === i ? v : was); }, 0, 50))),
                h('div', { class: 'map-rules' }, numeric('print-percent', t('Mērogs drukas logā šim printerim, %', 'Scale in the print window for this printer, %'), p.page.printPercent ?? 100, (x, v) => { if (v === 100) delete x.page.printPercent; else x.page.printPercent = v; }, 90, 110)),
                h('p', { class: 'muted' }, t('Parasti 100 %. Citu skaitli ieraksti tikai tad, ja to parādīja printera testa lapas.', 'Usually 100%. Enter another number only if the printer test pages showed it.')),
                !readOnly && h('div', { class: 'row' }, button(t('Saglabāt kā profilu', 'Save as a profile'), () => savePreset(p, { geo, gridOn, sim }), 'sm', { name: 'save-preset' }), button(t('Pievienot noteicēju', 'Add a reader'), () => routeMapSetups.askReader(ctx, readerOf(p), paint), 'sm', { name: 'add-reader' })),
                (own.presets.length > 0 || own.readers.length > 0) && h('ul', { class: 'map-setups' }, own.presets.map(x => row(x.name, 'presets', x.id)), own.readers.map(x => row(routeMapSetups.label(x, ctx), 'readers', x.id))),
                h('p', { class: 'muted' }, t('Profili un noteicēji glabājas šajā ierīcē.', 'Profiles and readers are kept on this device.')));
        }
        const isFitted = p => p.extent.mode === 'fit';
        // Pieliek tikai tās daļas, kas profilā ir. Īsto režģi par simulētu profils nekad nepārvērš.
        function usePreset(x) {
            const { scale, grid, reader, printer } = x.parts || { scale: { scale: x.scale }, grid: { type: 'lks92', stepM: x.stepM }, reader: x.reader }, wasSim = !!project().grid.simulation;
            asked.add(id);
            change((p, d) => {
                const geo = d.source.georef !== 'none', on = p.grid.type !== 'none', s = d.grid.simulation;
                if (geo && scale) {
                    if (s && scale.taskScale && d.grid.type !== 'none') { const made = maths().trainingGrid({ realScale: scale.scale, scale: scale.taskScale }), as = { ...s.as }, step = made.ok && made.taskStepM; if (made.ok) { routeMapEdits.setSimulation(d, made.pair, s.anchor); if (Object.values(as).every(v => v % step === 0)) d.grid.simulation.as = as; } }
                    setScale(p, scale.scale, d);
                }
                if (geo && on && grid) { const { stepM, type, ...look } = grid; Object.assign(p.grid, look); if (!d.grid.simulation) { p.grid.type = type; if (p.extent.mode === 'fixed') p.grid.stepM = stepM; } }
                if (geo && on && reader) p.grid.reader = maths().storedReader(reader);
                if (d.grid.simulation && geo && on && p.extent.mode === 'fixed') p.grid.stepM = stepOn(d, p.extent.scale, readerOf(p));
                if (printer) { const { percent, ...page } = printer; Object.assign(p.page, { ...page, marginsMm: [...page.marginsMm] }); if (percent && percent !== 100) p.page.printPercent = percent; else delete p.page.printPercent; }
            });
            if (scale?.taskScale && !wasSim) say(t('Profilā ir mācību režģis, bet šai kartei tas ir izslēgts. Ieslēdz to sadaļā «Karte», pogā «Režģis», un izvēlies profilu vēlreiz.', 'The profile has a training grid, but it is off for this map. Turn it on under “Map”, button “Grid”, and choose the profile again.'), true);
        }
        function savePreset(p, { geo, gridOn, sim }) {
            const name = h('input', { type: 'text', name: 'preset-name', maxlength: 60 }), box = (key, label, on) => on && [key, h('input', { type: 'checkbox', name: 'part-' + key, checked: true }), label], fixed = p.extent.mode === 'fixed';
            const parts = [box('scale', sim ? t('Mērogs un mācību režģa mērogs', 'Scale and training grid scale') : t('Mērogs', 'Scale'), geo && fixed && maths().isMapScale(p.extent.scale)), box('grid', t('Režģis', 'Grid'), geo && gridOn && !!p.grid.stepM), box('reader', t('Noteicējs', 'Reader'), geo && gridOn), box('printer', t('Lapa, malas un printeris', 'Page, margins and printer'), true)].filter(Boolean);
            const value = { scale: () => ({ scale: p.extent.scale, ...(sim && p.extent.scale === sim.realScale && { taskScale: sim.scale }) }), grid: () => ({ type: p.grid.type, stepM: p.grid.stepM, widthMm: p.grid.widthMm, color: p.grid.color }), reader: () => maths().storedReader(readerOf(p)),
                printer: () => ({ size: p.page.size, orientation: p.page.orientation, marginsMm: p.page.marginsMm, ...(p.page.printPercent && { percent: p.page.printPercent }) }) };
            routeMapSetups.dialog(ctx, t('Saglabāt kā profilu', 'Save as a profile'), [field(t('Nosaukums', 'Name'), name), h('div', { class: 'map-checks' }, parts.map(([, tickBox, label]) => h('label', {}, tickBox, label)))], () => {
                const chosen = parts.filter(([, x]) => x.checked);
                if (!name.value.trim()) return t('Ieraksti nosaukumu.', 'Enter a name.');
                if (!chosen.length) return t('Atzīmē, ko saglabāt.', 'Choose what to save.');
                if (!routeMapSetups.addPreset(name.value, Object.fromEntries(chosen.map(([key]) => [key, value[key]()])))) return t('Neizdevās saglabāt šajā ierīcē.', 'Could not save on this device.');
                say(t('Profils saglabāts.', 'Profile saved.')); paint();
            });
        }
        // Apzīmējumi lapā: zīmes no slāņiem, leģenda un IOF kontrolpunktu apraksti ar vietu lapas stūrī.
        const CORNERS = [['none', t('Nedrukāt', 'Do not print')], ['top-left', t('Augšā pa kreisi', 'Top left')], ['top-right', t('Augšā pa labi', 'Top right')], ['bottom-left', t('Apakšā pa kreisi', 'Bottom left')], ['bottom-right', t('Apakšā pa labi', 'Bottom right')]];
        function marksSection(p) {
            const { overlay } = project(), learner = p.audience === 'participant', routes = project().routes.filter(r => r.pointIds.length > 1), open = overlay.layers.some(l => l[learner ? 'participant' : 'print'] && overlay.items.some(x => x.layerId === l.id)), sheet = p.sheetAt && p.sheetAt !== 'none';
            return section('marks', t('Apzīmējumi un leģenda', 'Symbols and legend'),
                h('div', { class: 'map-checks' }, tick(t('Apzīmējumi kartē', 'Symbols on the map'), marksShown(p), (x, v) => { x.symbols = v; })),
                overlay.items.length > 0 && marksShown(p) && !open && h('p', { class: 'map-warn' }, learner ? t('Nevienam slānim nav atzīmes «Dalībniekam», tāpēc šajā lapā apzīmējumu nav.', 'No layer is marked “For participant”, so this page has no symbols.') : t('Nevienam slānim nav atzīmes «Vadītāja drukā», tāpēc šajā lapā apzīmējumu nav.', 'No layer is marked “Instructor print”, so this page has no symbols.')),
                h('div', { class: 'fields' }, choose(t('Leģenda', 'Legend'), p.legendAt || 'none', CORNERS, (x, v) => { x.legendAt = v; if (v !== 'none' && x.sheetAt === v) x.sheetAt = 'none'; }),
                    choose(t('Kontrolpunktu apraksti', 'Control descriptions'), p.sheetAt || 'none', CORNERS, (x, v) => { x.sheetAt = v; if (v !== 'none' && x.legendAt === v) x.legendAt = 'none'; }),
                    sheet && routes.length > 1 && choose(t('Aprakstu maršruts', 'Route for descriptions'), sheetRoute(project(), p)?.id, routes.map(r => [r.id, r.name]), (x, v) => { x.sheetRoute = v; })),
                sheet && !routes.length && h('p', { class: 'map-warn' }, t('Aprakstiem vajag maršrutu ar kontrolpunktiem.', 'Descriptions need a route with control points.')),
                h('p', { class: 'muted' }, t('Slāņus, leģendas tekstus un aprakstus maina sadaļā «Apzīmējumi».', 'Change layers, legend texts and descriptions in “Symbols”.')));
        }
        const section = (key, name, ...content) => h('details', { class: 'card map-section', 'data-key': key, open: !!opened[key], ontoggle: e => { opened[key] = e.currentTarget.open; } }, h('summary', {}, h('h2', {}, name)), content);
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
            const slider = [h('label', { class: 'look-slider' }, h('span', {}, t('Kartes košums drukā', 'Map strength in print')), shade, percent)];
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
        // Šim mērogam der cita noteicēja skala: viena poga, un kvadrāts ir pareizs. `null`, ja nav ko piedāvāt.
        function otherReader(p) {
            if (readOnly || p.grid.type === 'none' || p.extent.mode !== 'fixed') return null;
            const sim = simulationOf(project()), factor = sim?.factor ?? 1, mine = readerOf(p), as = Math.round(p.extent.scale * factor);
            const step = (sim ? stepOn(project(), p.extent.scale, mine) : p.grid.stepM) * factor;
            if (maths().checkReader({ reader: mine, scale: as, stepM: Math.round((step || 0) * 1e6) / 1e6 }).status === 'ok') return null;
            const found = readerFor(project(), p.extent.scale);
            if (found) { const next = stepOn(project(), p.extent.scale, found); return { ...found, stepM: !sim && next !== p.grid.stepM ? next : 0, use: () => change((x, d) => matchReader(x, d, false, true)) }; }
            // Simulētā kartē soli nosaka pati karte: agrāk izvēlētam 1:100 000 režģim tas bija 5 km un nederēja nevienai skalai.
            const own = sim && p.extent.scale === sim.realScale && known().map(maths().readerFrom).find(r => r.scale === as), stepM = own ? own.rangeM / factor : 0;
            return own ? { ...own, stepM: 0, use: () => change((x, d) => { d.grid.stepM = stepM; keepReader(x, own); x.grid.stepM = stepM; }) } : null;
        }
        const useReader = found => button(t('Lietot noteicēja skalu ', 'Use the reader scale ') + scaleText(found.scale) + (found.stepM ? t(' un soli ', ' and a step of ') + metres(found.stepM) : ''), found.use, 'sm primary', { name: 'use-reader' });
        const TASK_LEFT = 'routemap-task-scale-left';
        // Kartē izvēlēts mērogs vai režģis un esoša drukas lapa: pajautā, nevis klusi maina vai klusi atstāj.
        function matchNote(p) {
            if (readOnly || ctx.fixed || trial() || p.extent.mode !== 'fixed' || project().source.georef === 'none') return null;
            const sim = simulationOf(project()), task = !sim && project().view?.taskScale, page = p.extent.scale;
            if (task && task !== page) {
                const key = [project().id, id, task, page].join(' ');
                let left = ''; try { left = localStorage.getItem(TASK_LEFT) || ''; } catch { /* tad pajautā vēlreiz */ }
                if (!left.split('|').includes(key)) return h('div', { class: 'map-hidden-note map-match-note' }, h('span', {}, h('b', {}, t('Kartē uzdevuma mērogs ir ', 'The task scale on the map is ') + scaleText(task) + t(', bet šī lapa ir ', ', but this page is ') + scaleText(page) + '. '), t('Kuru lietot?', 'Which one should be used?')),
                    button(t('Lapai ', 'Page: ') + scaleText(task), () => change((x, d) => { setScale(x, task, d); matchReader(x, d); }), 'sm primary', { name: 'page-as-map' }),
                    ctx.setTaskScale && button(t('Uzdevumam ', 'Task: ') + scaleText(page), () => { ctx.setTaskScale(page); paint(); }, 'sm', { name: 'map-as-page' }),
                    button(t('Atstāt abus', 'Keep both'), () => { try { localStorage.setItem(TASK_LEFT, [...left.split('|').filter(Boolean).slice(-49), key].join('|')); } catch { /* līdz nākamajai reizei */ } paint(); }, 'sm', { name: 'keep-both' }));
            }
            const found = !(sim && page !== sim.realScale) && !mayChoose() && otherReader(p);
            return found ? h('div', { class: 'map-hidden-note map-match-note' }, h('span', {}, h('b', {}, t('Koordinātu noteicējs šai lapai vēl neder. ', 'The coordinate reader does not fit this page yet. ')), t('Šim mērogam der cita noteicēja skala, un režģa kvadrāts būs ', 'Another reader scale fits this map scale, and the grid square will be ') + cmText(found.edgeMm) + '.'), useReader(found)) : null;
        }
        function readerNote(p) {
            const sim = simulationOf(project()), mine = readerOf(p), need = cmText(mine.edgeMm);
            if (sim) {
                const page = p.extent.scale || plan?.scale || sim.realScale, as = Math.round(page * sim.factor), exact = page === sim.realScale;
                const fits = maths().checkReader({ reader: mine, scale: as, stepM: Math.round(stepOn(project(), page, mine) * sim.factor) }).status === 'ok';
                const square = (100000 / as).toLocaleString(ctx.english() ? 'en' : 'lv-LV', { maximumFractionDigits: 1 }) + ' cm', ground = metres(1000 / sim.factor) + t(' dabā.', ' on the ground.');
                if (exact && fits) return h('div', { class: 'muted map-gap' }, t('Gatavs mērīšanai: ', 'Ready for measuring: ') + howToRead(as, mine, true) + t('. 1 km kartē uz papīra ir ', '. 1 km on the map is ') + square + t(' un ', ' on paper and ') + ground);
                return h('div', { class: 'map-warn' }, h('b', {}, fits ? t('Šai lapai: ', 'For this page: ') + howToRead(as, mine, true) + '. ' : t('Karti var lietot, bet koordinātu noteicējs tai vēl neder. ', 'The map can be used, but the coordinate reader does not fit it yet. ')),
                    fits ? t('Kartītē būs rakstīts ', 'The card will say ') + scaleText(sim.scale) + '. ' : t('1 km kvadrāts uz papīra ir ', 'A 1 km square is ') + square + t(', bet noteicēja skalai ', ' on paper, but the reader scale ') + scaleText(mine.scale) + t(' vajag ', ' needs ') + need + t('. Leņķi ir pareizi jau tagad. ', '. Bearings are already right. '),
                    !readOnly && h('div', { class: 'row map-gap' }, !fits && otherReader(p) && useReader(otherReader(p)), compareButton(), !exact && button(t('Iestatīt mērogu ', 'Set scale to ') + scaleText(sim.realScale), () => change((x, d) => setSimulated(x, d)))));
            }
            const { status } = maths().checkReader({ reader: mine, scale: p.extent.scale, stepM: p.grid.stepM || 0 }), { message } = engine.checkInstruments({ medium: 'paper', readerScale: maths().storedReader(mine), scale: p.extent.scale, stepM: p.grid.stepM, instruments: ['coordinateScale'] })[0];
            if (status === 'ok') return h('p', { class: 'muted map-gap' }, (ctx.english() ? 'The coordinate reader fits this grid.' : message) + ' ' + t('Šai lapai: ', 'For this page: ') + howToRead(p.extent.scale, mine, true) + '.');
            // Neko nemaina pats: katrs risinājums ir poga. Vispirms tas, kas jau ir vadītājam, tad citi noteicēji, solis un mērogs.
            const other = otherReader(p), all = readOnly ? [] : maths().gridSolutions({ scale: p.extent.scale, stepM: p.grid.stepM, reader: mine, readers: known() }), way = kind => all.find(x => x.change === kind), reader = !other && way('reader'), step = way('step'), scale = way('scale');
            const usual = !other && !step && !(mayChoose() && wholeMap() && filled(project(), 25000) < SMALL);
            return h('div', { class: 'map-warn' }, ctx.english() ? 'The coordinate reader does not fit: the grid square must be ' + mine.edgeMm.toFixed(1).replace('.0', '') + ' mm.' : message, !readOnly && h('div', { class: 'row map-gap' }, other && useReader(other),
                reader && button(t('Lietot noteicēju ', 'Use the reader ') + scaleText(reader.reader.scale) + ' · ' + cmText(reader.reader.edgeMm), () => change(x => keepReader(x, reader.reader)), 'sm', { name: 'use-listed-reader' }),
                step && button(t('Iestatīt soli ', 'Set step to ') + step.stepM.toLocaleString('lv-LV') + ' m', () => change(x => { x.grid.stepM = step.stepM; }), other ? 'sm' : '', { name: 'use-step' }),
                usual ? button(t('Iestatīt mērogu ', 'Set scale to ') + scaleText(25000), () => change((x, d) => { setScale(x, 25000, d); matchReader(x, d, false, true); }))
                    : scale && !mayChoose() && button(t('Iestatīt mērogu ', 'Set scale to ') + scaleText(scale.scale) + (scale.stepM !== p.grid.stepM ? t(' un soli ', ' and a step of ') + metres(scale.stepM) : ''), () => change((x, d) => { setScale(x, scale.scale, d); x.grid.stepM = scale.stepM; }), 'sm', { name: 'use-scale' })), mayChoose() && h('div', { class: 'map-gap' }, compareButton()));
        }
        function create(audience) {
            const name = audience === 'participant' ? t('Dalībnieka karte', 'Participant map') : t('Vadītāja karte', 'Instructor map');
            let n = project().printProfiles.length + 1;
            while (project().printProfiles.some(x => x.id === 'pp-' + n)) n++;
            const fresh = d => {
                const p = profile(d, audience, 'pp-' + n, name);
                d.printProfiles.push(p);
                // Neliela sava karte 1:25 000 būtu sīka: ja uzdevuma mērogs nav izvēlēts, sāk ar mērogu, kurā karte ir liela un noteicējs der.
                const was = id; id = p.id;
                try { if (mayChoose() && wholeMap() && !d.grid.simulation && !d.view?.taskScale && d.printProfiles.length === 1 && p.grid.type === 'lks92' && filled(d, p.extent.scale) < SMALL) { realGrid(p, d, true); if (d.points.length) placedHere.add(trialKey()); else home(p); } } finally { id = was; }
            };
            if (commit(fresh)) { id = 'pp-' + n; trials.delete(trialKey()); paint(); }
        }
        // Savai kartei režģis iet pa visu lapu; ja laukums ir sašaurināts, te to redz un var mainīt.
        function gridPlace(p) {
            const { source } = project();
            if (readOnly || ctx.fixed || !engine.setGridArea || source.georef !== 'calibrated' || source.kind === 'online' || p.grid.type === 'none') return null;
            const box = !!engine.gridAreaOf(source), now = p.grid.within === 'map' ? 'map' : p.grid.within === 'area' && box ? 'area' : 'page';
            return choose(t('Režģis ir', 'The grid is'), now, [['page', t('Visā lapā', 'On the whole page')], ['map', t('Tikai uz kartes', 'Only on the map')], ...(box ? [['area', t('Tikai tavā režģa laukumā (sarkanā kaste)', 'Only in your grid area (red box)')]] : [])], (x, v) => { if (v === 'page') delete x.grid.within; else x.grid.within = v; });
        }
        const AREAS = {
            // Bez punktiem lapu novieto pēc pašas kartes (dzinējs), un to var pārvietot ar roku.
            empty: () => project().source.kind === 'online' ? t('Kartē nav punktu, tāpēc lapas vidū ir pēdējais skats. Lapu vari pārvietot ar roku.', 'The map has no points, so the page is centred on the last view. You can move the page by hand.') : t('Kartē nav punktu, tāpēc lapas vidū ir kartes vidus. Lapu vari pārvietot ar roku.', 'The map has no points, so the page is centred on the middle of the map. You can move the page by hand.'),
            route: () => t('Lapas vidū ir izvēlētā maršruta punkti.', 'The page is centred on the points of the chosen route.'),
            points: () => t('Lapas vidū ir visi projekta punkti, arī tie, kas nav maršrutā.', 'The page is centred on all points of the project, including those outside the route.'),
            view: () => t('Lapas vidū ir vieta, kas pēdējā bija redzama kartes redaktora vidū.', 'The page is centred on the place last seen in the middle of the map editor.'),
            center: () => t('Teritorija ir pārvietota ar roku. «Atiestatīt» atjauno iepriekšējo izvēli.', 'The area was moved by hand. “Reset” brings back the earlier choice.')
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
                    ? button(q.name, () => tryOut(p => setCenter(p, engine.placeToGrid(project(), q.pos, project().source.georef === 'scaled' ? 'local' : 'lks92'))), 'sm', { title: t('Pārvietot lapu pie šī punkta', 'Move the page to this point') })
                    : h('span', { class: 'chip' }, q.name)))));
        }
        function shown(also) {
            if (!draft && !also && !trial()) return project();
            const copy = { ...project(), printProfiles: JSON.parse(JSON.stringify(project().printProfiles)) };
            const p = copy.printProfiles.find(x => x.id === id);
            draft?.(p, copy); withTrial(p); also?.(p, copy);
            return copy;
        }
        // Lapa ir redzama vienmēr. Ja ap maršrutu nesanāk parastā brīvā mala, to samazina; ja neietilpst pats maršruts, lapu liek tā vidū un pasaka, kas palicis ārpusē.
        // Mērogu te nekad nemaina.
        function planned(d) {
            const options = optionsFor(engine, d, id), run = work => { const copy = { ...d, printProfiles: copyOf(d.printProfiles) }; work(copy.printProfiles.find(x => x.id === id), copy); return engine.planPrint(printable(copy, id), id, options); };
            const result = run(() => {});
            if (result.ok || result.reason !== 'does-not-fit') return { result };
            const { paddingM = 0 } = d.printProfiles.find(x => x.id === id).extent;
            for (const less of [100, 50, 20, 0]) if (less < paddingM) { const closer = run(p => { p.extent.paddingM = less; }); if (closer.ok) return { result: closer }; }
            const centred = run((p, copy) => setCenter(p, middleOf(copy, p)));
            return centred.ok ? { result: centred, tight: true } : { result };
        }
        const seenMap = source => engine.visibleMapOf?.(source) || { x: 0, y: 0, w: source.widthPx, h: source.heightPx }; // apgrieztai kartei tikai redzamā daļa
        // Sava karte veselā: lapa pagriežas tāpat kā karte, un mērogs ir lielākais, kurā redzamas visas četras malas.
        const wholeMap = () => !readOnly && ['calibrated', 'scaled'].includes(project().source.georef) && project().source.widthPx > 0;
        function setWholeMap(p, d) {
            const { x: x0, y: y0, w, h: ht } = seenMap(d.source), { georef } = d.source, plane = georef === 'scaled' ? 'local' : 'lks92', turn = (p.extent.rotationDeg || 0) * Math.PI / 180;
            const at = (x, y) => engine.placeToGrid(d, { space: 'image', x: x0 + x, y: y0 + y }, plane), corners = [at(0, 0), at(w, 0), at(w, ht), at(0, ht)], mid = at(w / 2, ht / 2);
            const size = work => { const all = corners.map(work); return Math.max(...all) - Math.min(...all); };
            const wide = size(q => q.e * Math.cos(turn) + q.n * Math.sin(turn)), tall = size(q => q.n * Math.cos(turn) - q.e * Math.sin(turn));
            p.page.orientation = wide >= tall ? 'landscape' : 'portrait';
            setCenter(p, mid);
            const { plan: page } = engine.planPrint(printable(d, p.id), p.id, optionsFor(engine, d, p.id));
            if (page?.frame) setScale(p, Math.max(100, Math.ceil(Math.max(wide / page.frame.w, tall / page.frame.h) * 10) * 100), d);
        }
        // Mērinstrumenti der, ja režģa kvadrāts uz papīra ir 4 cm. Tāpēc režģi pielāgo lapai: karte paliek, kāda ir, un tās režģis kļūst mācību režģis ar 4 cm kvadrātiem.
        // Citas skalas noteicējam uzdevuma mērogs ir pati skala: tad to nolasa tieši, bez rēķināšanas.
        const lessonScale = (page, reader = maths().readerFrom(25000)) => { const now = project().grid.simulation?.scale, all = maths().scalesForReader(reader).filter(x => x >= reader.scale).slice(0, 2); return [reader.id === 'r25000' && now, ...all].find(x => all.includes(x) && x > page); };
        const ownGridPrinted = () => project().grid.type === 'none' && !!project().grid.simulation;
        const canFitGrid = page => !readOnly && !ctx.fixed && !ownGridPrinted() && project().source.georef === 'calibrated' && page > 0 && !!lessonScale(page);
        // Režģi uzzīmē lapas mērogam: kvadrāts kļūst 4 cm, numurus skaita no punktiem, un kartītes atbildes seko līdzi.
        function fitGrid(p, d) {
            const was = d.grid.simulation, first = d.grid, reader = readerOf(p), lesson = page => lessonScale(page, reader);
            setWholeMap(p, d);
            // Lapai ar mācību režģi rāmis ir zemāks (virs tā ir uzraksts), tāpēc mērogu nosaka tad, kad režģis jau ir mācību.
            if (!was && lesson(p.extent.scale)) { const now = p.extent.scale; routeMapEdits.setSimulation(d, { realScale: now, scale: lesson(now), stepM: stepFor(lesson(now), reader) * now / lesson(now) }, { e: 0, n: 0 }); setWholeMap(p, d); d.grid = first; }
            const real = p.extent.scale, scale = lesson(real);
            if (!scale) return false;
            const seen = seenMap(d.source), stepM = stepFor(scale, reader) * real / scale, places = d.points.length ? d.points.map(q => q.pos) : [{ space: 'image', x: seen.x, y: seen.y + seen.h }], at = places.map(pos => engine.placeToGrid(d, pos, 'lks92'));
            routeMapEdits.setSimulation(d, { realScale: real, scale, stepM }, { e: Math.min(...at.map(q => q.e)), n: Math.min(...at.map(q => q.n)) });
            if (was && Object.values(was.as).every(v => v % stepFor(scale, reader) === 0)) d.grid.simulation.as = was.as;
            setSimulated(p, d);
            if (p.grid.type === 'none') p.grid = { type: 'lks92', stepM, ...GRID };
            p.frame.coordinates = true;
            return true;
        }
        // Īstais LKS-92 režģis mērogos, kuros tā kvadrāts ir 4 cm. Līnijas ir biežāk nekā ik pēc kilometra, tāpēc to numuriem ir trīs cipari.
        function realGrid(p, d, whole) {
            const trained = !!d.grid.simulation, reader = readerOf(p), REAL = maths().scalesForReader(reader);
            if (trained) d.grid = { type: 'lks92', stepM: 1000 };
            let scale = 0;
            if (!whole) {
                // «Tuvāk» ir nākamais lielākais mērogs pēc tā, kurā redzama visa karte.
                const all = copyOf(d), q = all.printProfiles.find(x => x.id === p.id);
                if (!realGrid(q, all, true)) return false;
                scale = REAL.filter(x => x < q.extent.scale).at(-1); home(p);
            } else {
                // Ja līdz lielākam mērogam pietrūkst pavisam maz, der šaurāka augša un apakša vai daži milimetri kartes malās, bet ne kāds punkts. Sānos malu nesašaurina: tur ir režģa numuri, un printeris tos nogrieztu.
                const { x: x0, y: y0, w, h: ht } = seenMap(d.source), edge = .05, deep = d.points.every(({ pos: q }) => q.space === 'image' && q.x > x0 + w * edge && q.x < x0 + w * (1 - edge) && q.y > y0 + ht * edge && q.y < y0 + ht * (1 - edge));
                const sizes = [], usual = p.page.marginsMm, thin = usual.map((x, i) => i % 2 ? x : Math.min(x, 6));
                for (const margins of [usual, thin]) { p.page.marginsMm = margins; setWholeMap(p, d); for (const spare of [1, deep ? .955 : 1]) sizes.push([REAL.find(x => x >= p.extent.scale * spare), margins]); }
                const [best, margins] = sizes.reduce((a, b) => b[0] < a[0] ? b : a);
                p.page.marginsMm = margins; scale = best;
            }
            if (!scale) return false;
            if (trained) d.grid.stepM = stepFor(scale);
            if (d.view?.taskScale) d.view.taskScale = scale;
            setScale(p, scale, d);
            p.grid = { ...GRID, ...p.grid, type: 'lks92', stepM: stepFor(scale, reader) };
            p.frame.coordinates = true;
            return true;
        }
        function home(p) { delete p.extent.center; if (p.extent.from) { p.extent.area = p.extent.from; delete p.extent.from; } }
        // Lapas, no kurām izvēlēties. Katru aprēķina pa īstam, tāpēc attēls un teksts ir par šo karti.
        const times = (scale, { scale: reader }) => +(Math.max(scale, reader) / Math.min(scale, reader)).toFixed(2), howToRead = (scale, { scale: reader }, full) => scale === reader ? t('mēri ar ', 'measure with the ') + (full ? t('koordinātu ', 'coordinate ') : '') + t('noteicēja skalu ', 'reader scale ') + scaleText(reader) : t('mēri ar ', 'measure with the ') + (full ? t('koordinātu ', 'coordinate ') : '') + t('noteicēja skalu ', 'reader scale ') + scaleText(reader) + (scale < reader ? t(' un nolasījumu dali ar ', ' and divide the reading by ') : t(' un nolasījumu reizini ar ', ' and multiply the reading by ')) + times(scale, { scale: reader });
        // Cik liela lapas daļa ir kartei: 1 ir no malas līdz malai. Sīku karti negrib neviens, pat ja noteicējs der.
        const SMALL = .6;
        function filled(d, scale) {
            const p = copyOf(d.printProfiles.find(x => x.id === id)), copy = { ...copyOf(d), printProfiles: [p] };
            setWholeMap(p, copy);
            return p.extent.scale / scale;
        }
        // `edges`: atrastā karte bez tukšajām malām. Variantos ar visu karti malas jau ir paslēptas; ja aiz tām būtu punkts, malas paliek.
        function variants(edges = null, reader = readerOf(current())) {
            const EDGE = reader.edgeMm / 10;
            const safe = edges && project().points.every(({ pos: q }) => q.space !== 'image' || q.x >= edges.x && q.y >= edges.y && q.x <= edges.x + edges.w && q.y <= edges.y + edges.h);
            const tidy = work => !safe ? work : (p, d) => { d.source = engine.setMapCrop(d.source, edges); return work(p, d); };
            const sim = simulationOf(project()), cm = v => v.toLocaleString(ctx.english() ? 'en' : 'lv-LV', { maximumFractionDigits: 1 }) + ' cm', all = project().points.length;
            const made = [
                { id: 'fitted', title: t('Visa karte, režģis pielāgots lapai', 'Whole map, grid fitted to the page'), work: tidy(fitGrid), note: sim ? t('Mainās režģa līnijas un numuri, tāpēc kartītes koordinātas un attālumi pārrēķināsies. Jau izdotās kartītes nemainās.', 'The grid lines and numbers change, so the coordinates and distances on the card are recalculated. Cards already handed out do not change.')
                    : t('Īstā režģa vietā būs mācību režģis ar izdomātiem numuriem: GPS tos nerādīs. Īsto režģi vari ieslēgt atpakaļ ar pogu «Režģis».', 'The real grid is replaced by a training grid with made-up numbers: a GPS will not show them. You can turn the real grid back on with “Grid”.') },
                { id: 'real', title: t('Visa karte, īstās koordinātas', 'Whole map, real coordinates'), work: tidy((p, d) => realGrid(p, d, true)), note: sim ? t('Mācību režģa vietā būs īstais LKS-92 režģis, un kartītes atbildes pārrēķināsies īstajos metros. Jau izdotās kartītes nemainās.', 'The training grid is replaced by the real LKS-92 grid, and the card answers are recalculated in real metres. Cards already handed out do not change.') : t('Režģis un atbildes paliek īstas; mainās tikai lapas mērogs.', 'The grid and answers stay real; only the page scale changes.') },
                sim && { id: 'close', title: t('Tuvāk, īstās koordinātas', 'Closer, real coordinates'), work: tidy((p, d) => realGrid(p, d, false)), note: t('Mācību režģa vietā būs īstais LKS-92 režģis. Lapu vari pārbīdīt vai izvēlēties A3.', 'The training grid is replaced by the real LKS-92 grid. You can move the page or choose A3.') },
                sim ? { id: 'part', title: t('Mācību režģis kā tagad', 'Training grid as it is now'), work: (p, d) => { home(p); setSimulated(p, d); return true; }, note: t('Režģis un atbildes nemainās. Lapu vari pārbīdīt vai izvēlēties A3.', 'The grid and answers do not change. You can move the page or choose A3.') }
                    : { id: 'part', title: t('Tuvāk, īstās koordinātas', 'Closer, real coordinates'), work: tidy((p, d) => realGrid(p, d, false)), note: t('Režģis un atbildes paliek īstas. Lapu vari pārbīdīt vai izvēlēties A3.', 'The grid and answers stay real. You can move the page or choose A3.') },
                sim && { id: 'whole', title: t('Visa karte, mācību režģis kā tagad', 'Whole map, training grid as it is now'), work: tidy((p, d) => { setWholeMap(p, d); return true; }), note: t('Der, ja koordinātas ar noteicēju nemēra. Atbildes nemainās.', 'Fine if nobody measures coordinates with the reader. The answers do not change.') }
            ].filter(Boolean);
            for (const v of made) {
                const d = copyOf(project()), p = d.printProfiles.find(x => x.id === id), work = v.work;
                // Izvēlētā skala paliek šai izdrukai, un to uzraksta arī lapā.
                v.work = (p, d) => { const kept = maths().storedReader(reader); if (p.grid.type !== 'none') p.grid.reader = kept; else p.grid = { type: 'none', reader: kept }; if (!work(p, d)) return false; if (p.grid.type !== 'none') p.grid.reader = kept; else p.grid = { type: 'none' }; return true; };
                if (!v.work(p, d)) continue;
                if (p.grid.type !== 'none') Object.assign(p.grid, { widthMm: 0.6, color: '#1E5F96' }); // mazā attēlā plānas līnijas pazustu
                const { result } = planned(d);
                if (!result.ok || !result.plan.stepM) continue;
                const { plan: page } = result, s = simulationOf(d), as = Math.round(page.scale * (s?.factor ?? 1)), side = page.stepM * 100 / page.scale, out = (page.warnings || []).filter(w => w.code === 'point-outside').flatMap(w => w.ids || []).length;
                const { frame } = page, at = engine.pagePlace(page), seen = [at({ x: frame.x, y: frame.y }), at({ x: frame.x + frame.w, y: frame.y }), at({ x: frame.x + frame.w, y: frame.y + frame.h }), at({ x: frame.x, y: frame.y + frame.h })];
                const spare = page.scale * .007, inside = pos => { const q = engine.placeToGrid(d, pos, 'lks92'); return seen.every((c, i) => { const n = seen[(i + 1) % 4]; return ((n.e - c.e) * (q.n - c.n) - (n.n - c.n) * (q.e - c.e)) / Math.hypot(n.e - c.e, n.n - c.n) <= spare; }); }; // līdz 7 mm
                const { x: x0, y: y0, w, h: ht } = seenMap(d.source), whole = [[0, 0], [w, 0], [w, ht], [0, ht]].every(([x, y]) => inside({ space: 'image', x: x0 + x, y: y0 + y }));
                v.share = filled(d, page.scale);
                v.edgeMm = reader.edgeMm;
                v.fits = Math.abs(side - EDGE) < .05 && maths().checkReader({ reader, scale: as, stepM: Math.round(page.stepM * (s?.factor ?? 1)) }).status === 'ok';
                Object.assign(v, { project: d, plan: page, whole: whole && !out, scale: page.scale, base: s ? d.grid.simulation.anchor : { e: 0, n: 0 }, facts: [
                    v.share < SMALL && [false, t('Karte uz papīra ir sīka, lapa paliek pustukša', 'The map is tiny on paper and the page stays half empty')],
                    [whole && !out, whole ? v.share > 1 ? t('Lapā ir gandrīz visa karte: gar malām nogriežas līdz ', 'Nearly the whole map is on the page: up to ') + Math.ceil((v.share - 1) * Math.max(frame.w, frame.h) / 2) + t(' mm', ' mm is cut along the edges') : t('Lapā ir visa karte', 'The whole map is on the page') : out ? t('Lapā ir tikai daļa kartes, ārpusē ', 'Only part of the map is on the page, off the page ') + out + t(' no ', ' of ') + all + t(' punktiem', ' points') : (all ? t('Lapā ir daļa kartes, visi punkti redzami', 'Part of the map is on the page, all points are visible') : t('Lapā ir daļa kartes', 'Part of the map is on the page'))],
                    [v.fits, t('Režģa kvadrāts uz papīra ir ', 'The grid square on paper is ') + cm(side) + (v.fits ? ': ' + howToRead(as, reader) : t(', bet noteicēja skalai ', ', but the reader scale ') + scaleText(reader.scale) + t(' vajag ', ' needs ') + cm(EDGE))],
                    [true, t('Leņķi atbilst dabai', 'Bearings match the ground')],
                    s ? [false, t('Koordinātas ir izdomātas, 1 km uzdevumā ir ', 'Coordinates are made up, 1 km in the task is ') + metres(1000 / s.factor) + t(' dabā', ' on the ground')] : [true, t('Koordinātas un attālumi atbilst dabai un GPS', 'Coordinates and distances match the ground and a GPS') + (page.stepM % 1000 ? t('. Līniju numuriem ir 3 cipari: 065 ir 6,5 km', '. Line numbers have 3 digits: 065 is 6.5 km') : '')]
                ].filter(Boolean), run: () => { trials.delete(trialKey()); change(v.work); say(v.id === 'fitted' ? t('Režģis ir pielāgots lapai, kartītes atbildes pārrēķinātas.', 'The grid now fits the page and the card answers are recalculated.') : t('Saglabāts.', 'Saved.')); } });
            }
            // Rāda visus variantus. Izlaiž tikai mācību režģa «kā tagad», ja tas ir tieši tā pati lapa, kas jau redzama citā variantā.
            const possible = made.filter(v => v.plan), same = (a, b) => a && b && Math.abs(a.scale / b.scale - 1) < .03 && Math.abs(a.stepM / b.stepM - 1) < .03 && !a.simulation === !b.simulation;
            const ready = possible.filter((v, i) => !(sim && ['part', 'whole'].includes(v.id) && possible.slice(0, i).some(x => same(x.plan, v.plan)))), shown = planned(project()).result;
            for (const v of ready) v.now = !!shown.ok && same(v.plan, shown.plan) && Math.abs(v.plan.scale / shown.plan.scale - 1) < .002;
            const best = (sim ? ['part', 'fitted', 'real'] : ['part', 'real', 'fitted']).map(x => ready.find(v => v.id === x)).find(v => v?.whole && v.fits && v.share >= SMALL); // pustukšu lapu neiesaka
            if (best) best.best = true;
            return ready;
        }
        // Parādās pats vienu reizi katram drukas iestatījumam; vēlāk to atver ar pogu.
        const asked = new Set(), looked = new Set(), mayChoose = () => typeof routeMapFit !== 'undefined' && !!engine.visibleMapOf && canFitGrid(1000);
        let comparing = false, waiting = 0;
        const guided = () => { const at = typeof routeGuide !== 'undefined' && routeGuide.at(); return !!at && !at.hide; };
        async function compare(byHand = true, reader = readerOf(current())) {
            if (comparing) return;
            comparing = true;
            await fileRead; // bez faila logs rādītu tikai režģi
            const image = files.assets[project().source.assetId], edges = image && !engine.mapCropOf?.(project().source) ? await routeMapCrop.find(engine, image, project().source).catch(() => null) : null;
            comparing = false;
            if (closed || document.querySelector('dialog[open]')) return;
            const list = variants(edges, reader), p = current(), good = list.some(v => v.now && v.fits && v.whole && v.share >= SMALL), size = small(p) ? filled(project(), p.extent.scale) : 0;
            if (!list.length) { if (byHand) say(t('Šai kartei šobrīd nav cita varianta. Pārbaudi mērogu un lapas izmēru sadaļā «Lapa un mērogs».', 'There is no other option for this map right now. Check the scale and the paper size under “Page and scale”.')); return; }
            if (list.length < 2 && !byHand && !size) return;
            asked.add(id);
            routeMapFit.open({ reader: routeMapSetups.valueOf(reader), readers: [...new Map([...known().map(maths().readerFrom), reader].map(r => [r.id, r])).values()].map(r => [routeMapSetups.valueOf(r), r.edgeMm, r.scale]), scaleText, onReader: x => compare(true, routeMapSetups.byValue(x, reader)), h, t, button, engine, files, variants: list, crop: cropMap, edges: !!edges, square: size ? t('Šajā mērogā karte aizņem tikai mazu daļu lapas, tāpēc uz papīra tā būtu sīka. Izvēlies, kā to palielināt.', 'At this scale the map takes only a small part of the page, so it would be tiny on paper. Choose how to make it larger.') : good ? t('Arī lapa jau ir laba: redzama visa karte, un noteicējs sakrīt. Ja vajag citādi, izvēlies citu variantu.', 'The page is good too: the whole map is shown and the reader matches. If you need something else, choose another option.') : t('Šajā mērogā vai nu lapā nav visa maršruta, vai režģa kvadrāts neatbilst koordinātu noteicējam. Izvēlies, kas tev ir svarīgāk.', 'At this scale either the page does not hold the whole route or the grid square does not match the coordinate reader. Choose what matters more to you.') });
            document.querySelector('.fit-dialog')?.addEventListener('close', () => { fitOpen.classList.add('is-here'); setTimeout(() => fitOpen.classList.remove('is-here'), 6000); });
        }
        const canCrop = () => !readOnly && !ctx.fixed && ['calibrated', 'scaled'].includes(project().source.georef) && !!engine.setMapCrop, cropMap = () => routeMapCrop.ask(project().id);
        const small = p => mayChoose() && wholeMap() && p.extent.mode === 'fixed' && filled(project(), p.extent.scale) < SMALL;
        const compareButton = () => mayChoose() && button(t('Pielāgot karti lapai', 'Fit the map to the page'), compare, 'primary', { name: 'compare-fit' });
        function middleOf(d, { extent, routes }) {
            const picked = ids => d.routes.filter(r => ids?.includes(r.id)), used = extent.area === 'route' ? [picked(extent.routeIds), picked(routes.ids), d.routes].find(x => x.length) || [] : [];
            const ids = new Set(used.flatMap(r => r.pointIds)), local = d.source.georef === 'scaled' ? 'local' : 'lks92';
            const at = d.points.filter(q => !ids.size || ids.has(q.id)).map(q => engine.placeToGrid(d, q.pos, local)), mid = key => (Math.min(...at.map(x => x[key])) + Math.max(...at.map(x => x[key]))) / 2;
            return { e: mid('e'), n: mid('n') };
        }
        function refuse(...content) {
            turn++; plan = null; movable = zoomable = null; paintPull();
            make.hidden = reset.hidden = nudge.hidden = scaler.hidden = switcher.hidden = keeper.hidden = true;
            sheet.classList.remove('movable'); sheet.replaceChildren(); warnOutside([]);
            verdict.replaceChildren(...content);
        }
        // Līdz jaunā lapa ir gatava, redzama paliek iepriekšējā. Nemainītos kartes attēlus dzinējs lieto atkārtoti.
        function preview() {
            const p = current();
            out.replaceChildren();
            reset.disabled = !trial() && p.extent.area !== 'center'; // poga paliek savā vietā, lai lapa nelec
            let result, tight;
            try { ({ result, tight } = planned(shown())); }
            catch (e) { if (!e.code) throw e; refuse(h('p', { class: 'map-warn' }, ctx.explain(e))); return; }
            if (!result.ok) {
                if (result.reason === 'simulation-mgrs') {
                    refuse(h('div', { class: 'card' }, h('h2', {}, t('Simulētajam režģim vajag citus iestatījumus', 'The simulated grid needs other settings')), h('p', { class: 'muted' }, t('Simulētais režģis ir LKS-92 numuros, tāpēc MGRS režģi kopā ar to nedrukā.', 'The simulated grid uses LKS-92 numbers, so an MGRS grid is not printed with it.')),
                        !readOnly && h('div', { class: 'row map-actions' }, button(t('Sakārtot lapu', 'Fix the page'), () => change((x, d) => setSimulated(x, d)), 'primary'))));
                    return;
                }
                if (result.reason !== 'does-not-fit') { refuse(h('p', { class: 'map-warn' }, !ctx.english() && result.message || t('Šo karti ar šiem iestatījumiem nevar izdrukāt.', 'This map cannot be printed with these settings.'))); return; }
                refuse(h('p', { class: 'map-warn' }, t('Šo karti ar šiem iestatījumiem nevar izdrukāt.', 'This map cannot be printed with these settings.')));
                return;
            }
            const mine = ++turn;
            plan = result.plan;
            sheet.style.setProperty('--page-ratio', plan.page.widthMm / plan.page.heightMm);
            Promise.resolve(engine.renderPreview(plan, sheet, files)).then(() => { if (!closed && mine === turn) paintPull(); }).catch(e => { console.error(e); if (!closed && mine === turn) say(t('Priekšskatījumu neizdevās parādīt.', 'The preview could not be shown.'), true); });
            movable = !readOnly && plan.scale && plan.center && p.extent.mode === 'fixed' ? plan : null;
            zoomable = !readOnly && plan.scale && plan.center ? plan : null;
            scaler.hidden = false;
            paintKeeper();
            paintScaler();
            make.hidden = false; nudge.hidden = reset.hidden = !movable && !trial();
            const warnings = plan.warnings || [], fitted = plan.scale && p.extent.mode === 'fit' ? plan.scale : 0;
            // Ja virs lapas jau rakstīts, ka viss neietilpst, otrs paziņojums tikai aizsegtu karti.
            warnOutside(tight ? [] : warnings.filter(w => w.code === 'point-outside').flatMap(w => w.ids || []));
            // Drukas tiesības un maršruta līniju studija jau parāda pati.
            const strong = { 'simulation-printed-grid': 'This map image has the real LKS-92 grid printed in it, so real numbers will show too. Choose LVM OSM or the orthophoto.', 'simulation-negative': 'Some simulated coordinates on this page are below zero. Choose larger starting numbers.' };
            const loud = warnings.filter(w => strong[w.code]).map(w => ctx.english() ? strong[w.code] : w.message);
            const notes = ctx.english() ? [] : [...new Set(warnings.filter(w => !strong[w.code] && !['rights-unknown', 'route-visible', 'fit-scale', 'point-outside'].includes(w.code)).map(w => w.message))];
            // Simulētajā režģī citā mērogā lapa der apskatei, bet ne kartītes mērīšanai: to saka pie lapas, ne tikai iestatījumos.
            const sim = simulationOf(project()), other = sim && !fitted && plan.scale !== sim.realScale;
            // Kas ir kartē, bet šajā lapā izslēgts: to pasaka pie lapas, lai nav jāmeklē iestatījumos.
            const hidden = readOnly ? [] : [
                !!engine.cartography && project().overlay?.items.length > 0 && !marksShown(p) && [t('Rādīt apzīmējumus', 'Show symbols'), x => { x.symbols = true; }],
                !!engine.planAreas && project().plan?.zones.length > 0 && !zonesShown(p) && [t('Rādīt zonas', 'Show zones'), x => { x.zones = true; }],
                pathsOf(engine, project()).length > 0 && !pathShown(p) && [t('Rādīt ceļu', 'Show the path'), x => { x.path = true; }]].filter(Boolean);
            const hiddenNote = hidden.length > 0 && h('div', { class: 'map-hidden-note' }, h('span', {}, h('b', {}, t('Kartē ir, bet šajā lapā paslēpts. ', 'On the map, but hidden on this page. ')), p.audience === 'participant' && !pathShown(p) && pathsOf(engine, project()).length > 0 && t('Ceļš dalībniekam parādītu maršrutu.', 'The path would show the route to the participant.')), hidden.map(([name, show]) => button(name, () => change(show), 'sm')));
            const match = matchNote(p);
            const options = tight && !readOnly ? alternatives(engine, shown(), id) : [];
            const outsideNote = tight && h('div', { class: 'map-warn map-tight' }, h('b', {}, t('Viss maršruts lapā neietilpst. ', 'The whole route does not fit the page. ')), t('Mērogs nav mainīts, un lapa ir maršruta vidū.', 'The scale was not changed, and the page is centred on the route.') + (options.length ? t(' Viss ietilpst šādi:', ' Everything fits like this:') : ''),
                (options.length > 0 || wholeMap()) && h('div', { class: 'row map-gap' }, mayChoose() ? compareButton() : wholeMap() && button(t('Visa karte lapā', 'Whole map on the page'), () => change((x, d) => setWholeMap(x, d)), 'sm primary'), options.map(o => button(o.scale !== p.extent.scale ? scaleText(o.scale) : o.rotationDeg !== (p.extent.rotationDeg || 0) ? t('Bez pagrieziena', 'No rotation') : pageText(o), () => change(x => { Object.assign(x.page, { size: o.size, orientation: o.orientation }); x.extent.rotationDeg = o.rotationDeg; if (o.scale !== x.extent.scale) setScale(x, o.scale, project()); }), 'sm'))));
            verdict.replaceChildren(...(outsideNote ? [outsideNote] : []), ...(match ? [match] : []), ...(hiddenNote ? [hiddenNote] : []), ...(other ? [readerNote(p)] : []), ...(fitted ? [h('div', { class: 'map-warn' }, t('Lai teritorija ietilptu lapā, mērogs ir ', 'To fit the area on the page, the scale is ') + scaleText(fitted) + t('. Koordinātu noteicējs šim mērogam var nederēt.', '. The coordinate reader may not fit this scale.'),
                !readOnly && h('div', { class: 'map-gap' }, button(t('Nofiksēt mērogu ', 'Fix the scale ') + scaleText(fitted), () => change((x, d) => { setScale(x, fitted, d); matchReader(x, d); }))))] : []), ...loud.map(text => h('p', { class: 'map-warn' }, text)));
            hints = notes; paintTips(); paintFacts(p);
            askOnce(p, tight);
        }
        // Lapa ir gatava un karte nolasīta: ja vajag izvēlēties, to pajautā uzreiz, nevis tikai uzraksta.
        // Logs atveras katru reizi, kad ieiet drukā un karte lapai neder; tajā pašā apmeklējumā aizvērts tas pats vairs neatveras.
        function askOnce(p, tight) {
            if (files.assets[project().source.assetId] && mayChoose() && routeMapCrop.isDone(project().id)) { compare(false); return; }
            if (reading) return; // fails vēl tiek lasīts; pēc tam lapu pārzīmē un pārbauda vēlreiz
            const first = files.source && !looked.has(id);
            // Paslēpts ceļvedis («Ceļvedis Atvērt» stūrī) netraucē. Atvērtu ceļvedi vai citu logu nepārtrauc: pajautā, kad tas ir aizvērts.
            if (first && mayChoose() && (document.querySelector('dialog[open]') || guided())) { clearTimeout(waiting); waiting = setTimeout(() => { if (!closed && current()) askOnce(current(), tight); }, 700); return; }
            if (first) looked.add(id);
            if (!files.source || trial() && !first || draft || hand || p.extent.mode === 'fit' || p.grid.type === 'none' || !mayChoose() || asked.has(id) ) return;
            const s = simulationOf(project());
            if (tight || small(p) || maths().checkReader({ reader: readerOf(p), scale: Math.round(p.extent.scale * (s?.factor ?? 1)), stepM: Math.round(p.grid.stepM * (s?.factor ?? 1)) }).status !== 'ok') compare(false);
        }
        const report = (...content) => out.replaceChildren(h('div', {}, content), button('×', () => out.replaceChildren(), 'iconbtn', { 'aria-label': t('Paslēpt paziņojumu', 'Hide the message') }));
        async function makePdf() {
            settle();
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
                report(h('p', {}, h('b', {}, t('PDF ir gatavs. ', 'The PDF is ready. ')), (tuned => (tuned ? t('Šim printerim drukas logā iestati mērogu ', 'For this printer set the scale in the print window to ') + String(tuned).replace('.', ',') + ' %. ' : t('Drukājot izvēlies «Faktiskais izmērs» jeb 100 %. ', 'Print at “Actual size” or 100 %. ')))(current().page.printPercent) + t('Pēc drukas ar lineālu izmēri kontroles nogriezni: tam jābūt tieši 100 mm.', 'Then measure the control line with a ruler: it must be exactly 100 mm.')), h('p', {}, link));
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
            const list = project().printProfiles;
            id = saved()?.id ?? list[0]?.id;
            const p = current();
            const focus = controls().indexOf(document.activeElement), tag = document.activeElement?.tagName, top = box.querySelector('.map-print-side')?.scrollTop;
            const add = !readOnly && !ctx.fixed && h('div', { class: 'row' }, button(t('Jauna dalībnieka karte', 'New participant map'), () => create('participant'), 'sm'), button(t('Jauna vadītāja karte', 'New instructor map'), () => create('instructor'), 'sm'));
            if (!p) { box.replaceChildren(h('div', { class: 'card quiet' }, h('h2', {}, t('Vēl nav drukas iestatījumu', 'No print setup yet')), h('p', { class: 'muted map-gap' }, t('Dalībnieka kartē maršruta līnija pēc noklusējuma nav redzama.', 'The route line is hidden on the participant map by default.')), add, tester() && h('div', { class: 'map-gap' }, tester()))); return; }
            for (const d of box.querySelectorAll('.map-section')) opened[d.dataset.key] = d.open; // «toggle» notikums var atnākt tikai pēc pārzīmēšanas
            draft = null; clearTimeout(timer); clearTimeout(saving);
            const fit = p.extent.mode === 'fit', custom = !fit && (own === id || !maths().MAP_SCALES.includes(p.extent.scale));
            const sim = simulationOf(project()), geo = project().source.georef !== 'none', placed = geo && project().source.georef !== 'scaled', gridOn = p.grid.type !== 'none', side = h('div', { class: 'map-print-side' },
                h('div', { class: 'card' }, choosePlain(t('Drukas iestatījums', 'Print setup'), id, list.map(x => [x.id, x.name]), v => { id = v; paint(); }), h('div', { class: 'row map-actions' }, add,
                    !readOnly && !ctx.fixed && button(t('Pārdēvēt', 'Rename'), () => ask({ title: t('Nosaukums', 'Name'), value: p.name, ok: t('Saglabāt', 'Save'), run: name => change(x => { x.name = name; }) }), 'sm'),
                    !readOnly && !ctx.fixed && button(t('Dzēst', 'Delete'), () => { if (commit(d => { d.printProfiles = d.printProfiles.filter(x => x.id !== id); })) { id = null; paint(); } }, 'sm danger')),
                    ctx.fixed && h('p', { class: 'muted map-gap' }, t('Izmaiņas šeit attiecas tikai uz šo izdruku. Izdotā karte nemainās.', 'Changes here apply to this printout only. The issued map stays as it is.'))),
                section('page', t('Lapa un mērogs', 'Page and scale'), h('div', { class: 'map-rules' },
                    choose(t('Lapa', 'Page'), p.page.size + ' ' + p.page.orientation, PAGES.map(([size, orientation]) => [size + ' ' + orientation, pageText({ size, orientation })]), (x, v) => { [x.page.size, x.page.orientation] = v.split(' '); }),
                    geo && scaleChoice(p, fit, custom),
                    geo && custom && ownScale(p),
areaChoice(p, fit), wholeMap() && button(t('Visa karte lapā', 'Whole map on the page'), () => mayChoose() ? compare() : change((x, d) => setWholeMap(x, d)), 'sm', { name: 'whole-map' }), gridPlace(p), canCrop() && button(engine.mapCropOf?.(project().source) ? t('Mainīt kartes apgriezumu', 'Change the map crop') : t('Apgriezt karti', 'Crop the map'), cropMap, 'sm', { name: 'crop-map' }),
                    rotation(p)),
                    geo && (sim ? fit || p.extent.scale === sim.realScale : gridOn && !fit) && readerNote(p)),
                layerCard(p),
                section('shows', t('Kas redzams kartē', 'What the map shows'), h('div', { class: 'map-rules' },
                    choose(t('Punkti', 'Points'), shownPoints(p, project()), [['all', t('Visi', 'All')], ['ends', t('Tikai starts un finišs', 'Start and finish only')], ['selected', t('Izvēlētie', 'Chosen')], ['none', t('Nerādīt', 'None')]], (x, v) => {
                        x.points.ids = v === 'ends' ? ends(project()) : v === 'selected' ? project().points.map(q => q.id) : [];
                        x.points.show = v === 'ends' ? 'selected' : v;
                    }),
                    placed && choose(t('Režģis', 'Grid'), p.grid.type, [['none', t('Bez režģa', 'No grid')], ['lks92', sim ? t('Simulēts ', 'Simulated ') + scaleText(Math.round((p.extent.scale || plan?.scale || sim.realScale) * sim.factor)) : 'LKS-92'], ...(!sim || p.grid.type === 'mgrs' ? [['mgrs', 'MGRS']] : [])], (x, v) => {
                        x.frame.coordinates = v !== 'none' && (!gridOn || x.frame.coordinates);
                        x.grid = v === 'none' ? { type: v } : { stepM: x.extent.mode === 'fit' ? null : stepOn(project(), x.extent.scale, readerOf(x)), ...GRID, ...(project().look?.gridColor && { color: project().look.gridColor }), ...(gridOn ? x.grid : {}), type: v };
                    }),
                    geo && gridOn && !sim && choose(t('Režģa solis', 'Grid step'), p.grid.stepM ?? 'auto', [...(fit || p.grid.stepM === null ? [['auto', t('Automātiski', 'Automatic')]] : []), ...maths().gridSteps(p.extent.scale || plan?.scale || 25000, [...STEPS, p.grid.stepM]).map(s => [s, s.toLocaleString('lv-LV') + ' m' + (p.extent.scale ? ' · ' + String(+squareMm(p.extent.scale, s).toFixed(1)).replace('.', ',') + ' mm' : '')])], (x, v) => { x.grid.stepM = v === 'auto' ? null : +v; }),
                    geo && gridOn && p.grid.type === 'lks92' && readerChoice(p),
                    geo && gridOn && choose(t('Režģa biezums', 'Grid line width'), p.grid.widthMm, [...new Set([...WIDTHS, p.grid.widthMm])].sort((a, b) => a - b).map(w => [w, String(w).replace('.', ',') + ' mm']), (x, v) => { x.grid.widthMm = +v; }),
                    geo && gridOn && gridColor(p)),
                    p.points.show === 'selected' && pointPicks(p),
                    p.audience === 'participant' && p.grid.type === 'mgrs' && h('p', { class: 'map-warn' }, t('Kartītes atbildes ir LKS-92 režģī. Ar MGRS karti dalībnieka koordinātas un leņķi ar tām nesakritīs.', 'Card answers are in LKS-92. With an MGRS map the participant’s coordinates and bearings will not match them.')),
                    h('div', { class: 'map-checks' }, tick(t('Punktu nosaukumi', 'Point names'), p.points.names, (x, v) => { x.points.names = v; }),
                        project().routes.map(r => tick(t('Līnija: ', 'Line: ') + r.name, p.routes.ids.includes(r.id), (x, v) => { x.routes.ids = x.routes.ids.filter(q => q !== r.id); if (v) x.routes.ids.push(r.id); })),
                        gridOn && tick(t('Koordinātas rāmī', 'Coordinates on the frame'), p.frame.coordinates, (x, v) => { x.frame.coordinates = v; }), (placed || !geo) && tick(t('Ziemeļu bulta', 'North arrow'), p.legend.north, (x, v) => { x.legend.north = v; }),
                        geo && tick(t('Mēroga josla', 'Scale bar'), p.legend.scaleBar, (x, v) => { x.legend.scaleBar = v; }),
                        !!engine.planAreas && project().plan?.zones.length > 0 && tick(t('Zonas', 'Zones'), zonesShown(p), (x, v) => { x.zones = v; }),
                        pathsOf(engine, project()).length > 0 && tick(t('Ceļš pa ceļiem un takām', 'Path along roads and trails'), pathShown(p), (x, v) => { x.path = v; })),
                    p.audience === 'participant' && p.routes.ids.length > 0 && h('p', { class: 'map-warn' }, t('Dalībnieks redzēs maršruta līniju.', 'The participant will see the route line.'))),
                !!ctx.engine.cartography && project().overlay && marksSection(p),
                section('texts', t('Teksti', 'Texts'), h('div', { class: 'fields' }, textFields(p))),
                advanced(p, { geo: placed, gridOn, sim }));
            const seenAt = [sheet.scrollLeft, sheet.scrollTop], mainTop = box.querySelector('.map-print-main')?.scrollTop || 0;
            box.replaceChildren(h('div', { class: 'map-print-main' }, ctx.newer, ownLayers(p), actions, verdict, facts, stage, h('div', { class: 'map-keep-dock' }, keeper)), side, ctx.divider(side));
            const next = controls()[focus];
            side.scrollTop = top || 0;
            box.querySelector('.map-print-main').scrollTop = mainTop;
            [sheet.scrollLeft, sheet.scrollTop] = seenAt; // lapa skatā paliek, kur bija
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
        if (assetId) fileRead = (async () => {
            const blob = await ctx.assets.get(assetId).finally(() => { reading = false; });
            if (closed) return;
            if (!blob) { say(t('Kartes fails šajā ierīcē nav atrasts, tāpēc PDF nevar izveidot.', 'The map file is not on this device, so no PDF can be made.'), true); return; }
            files = { source: project().source, assets: { [assetId]: blob } };
            keep();
            paint();
        })().catch(e => { console.error(e); if (!closed) say(t('Kartes failu neizdevās nolasīt.', 'The map file could not be read.'), true); });
        return { node: box, close() {
            if (hand && !ctx.fixed && saved()) { const p = current(); byHand(hand)(p); setTrial(p); }
            closed = true; turn++; clearTimeout(waiting); watch?.disconnect(); clearTimeout(handTimer); cancelAnimationFrame(frameId); clearTimeout(timer); clearTimeout(saving); } };
    }
    return { open, profile, fieldsOf, setFields, setCenter, setArea, resetArea, setScale, setFit, setSimulated, simulationOf, stepFor, stepOn, readerFor, matchReader, printable, shownPoints, alternatives, mismatches, optionsFor };
})();
if (typeof module !== 'undefined') module.exports = routeMapPrint;
