// RouteMap drukas studija. Lapas ģeometriju, priekšskatījumu un PDF veido dzinējs; šeit ir profila iestatījumi.
// Mērogu nekad nemaina klusām: ja teritorija neietilpst, vadītājam piedāvā variantus, kas tiešām der.
const routeMapPrint = (() => {
    const SCALES = [5000, 10000, 25000, 50000, 100000], WIDTHS = [0.1, 0.2, 0.3, 0.5], MIN_SCALE = 1000, MAX_SCALE = 1000000;
    // V1 vēsturē apstiprinātie režģa soļi. 1:5000, 1:25 000 un 1:50 000 kvadrāts ir 40 mm.
    const GRID = { color: '#1E5F96', widthMm: 0.2, labels: true };
    const STEPS = [100, 200, 500, 1000, 2000, 5000, 10000];
    // Tās pašas robežas kā dzinējam (`gridStepForScale`), lai arī savam mērogam solis būtu samērīgs.
    const stepFor = scale => scale <= 2500 ? 100 : scale <= 7500 ? 200 : scale <= 15000 ? 500 : scale <= 30000 ? 1000 : scale <= 60000 ? 2000 : scale <= 120000 ? 5000 : 10000;
    const OPTIONS = { brand: 'RouteMaster · RouteMap Studio · cadet.lv' };
    function profile(project, audience, id, name) {
        const geo = project.source.georef !== 'none', learner = audience === 'participant', scale = project.view?.taskScale || 25000; // uzdevuma mērogs, ja vadītājs to izvēlējies
        return {
            id, name, audience, page: { size: 'A4', orientation: 'portrait', marginsMm: [10, 10, 10, 10] },
            extent: { area: 'route', paddingM: 200, mode: geo ? 'fixed' : 'fit', scale: geo ? scale : null, rotationDeg: 0 },
            layers: null, // null: tie paši, kas redaktorā; citādi savs saraksts
            grid: geo ? { type: project.grid.type === 'mgrs' ? 'mgrs' : 'lks92', stepM: stepFor(scale), ...GRID } : { type: 'none' },
            points: { show: 'all', ids: [], names: true, symbolMm: 6 },
            routes: { ids: learner ? [] : project.routes.slice(0, 1).map(r => r.id), widthMm: 0.6 },
            frame: { coordinates: geo }, legend: { north: true, scaleText: geo, scaleBar: geo, attribution: true },
            text: { title: learner ? 'Orientēšanās uzdevums' : project.name, note: '', date: '' }, control: { segmentMm: 100 }, output: { format: 'pdf', minDpi: 300 }
        };
    }
    const squareMm = (scale, stepM) => stepM * 1000 / scale;
    const stepOf = grid => grid.type === 'none' ? 0 : grid.stepM;
    // Vai kartītes atbildes dalībnieks tiešām var nomērīt ar izsniegto karti. Instrumentu likumus zina dzinējs
    // (`checkInstruments`); šeit neko nemaina, tikai savāc nesaderības.
    function mismatches(project, rules, checkInstruments) {
        const found = [], { fields, digits, printScale: scale } = rules;
        const sheets = project.printProfiles.filter(p => p.audience === 'participant' && p.extent.scale), sheet = sheets.find(p => p.extent.scale === scale);
        if (!sheets.length && project.source.georef !== 'none' && project.printProfiles.some(p => p.audience === 'participant')) found.push({ code: 'fit' });
        if (sheets.length && !sheet) found.push({ code: 'scale', scale, printed: sheets[0].extent.scale });
        // Atbildes ir LKS-92; ar MGRS režģi ne koordinātas, ne leņķi nesakritīs.
        if (['from', 'to', 'angle'].some(k => fields[k] === 'grade')) {
            if (sheets.some(p => p.grid.type === 'mgrs')) found.push({ code: 'mgrs', on: 'paper' });
            if (project.participantView.grid && project.grid.type === 'mgrs') found.push({ code: 'mgrs', on: 'screen' });
        }
        if (fields.from !== 'grade' && fields.to !== 'grade') return found;
        const reader = options => checkInstruments({ ...options, instruments: ['coordinateScale'] })[0];
        const paper = reader({ medium: 'paper', scale, stepM: sheet ? stepOf(sheet.grid) : stepFor(scale) });
        if (sheet && paper.status !== 'ok') found.push({ code: 'paper', message: paper.message });
        // Pusi no mazākās iedaļas ar aci vēl var novērtēt, mazāk ne.
        const precision = digits === 12 ? 1 : 10 ** (5 - digits / 2);
        if (paper.divisionM && precision < paper.divisionM / 2) found.push({ code: 'digits', precision, division: paper.divisionM });
        const screen = reader({ medium: 'screen', stepM: project.participantView.grid ? stepOf(project.grid) : 0 });
        if (screen.status !== 'ok') found.push({ code: 'screen', message: screen.message });
        return found;
    }
    function setScale(p, scale) { Object.assign(p.extent, { mode: 'fixed', scale }); if (p.grid.type !== 'none') p.grid.stepM = stepFor(scale); }
    // Ietilpināta lapa: mērogu un režģa soli aprēķina dzinējs. Vajag teritoriju ar izmēru, nevis tikai vidu.
    function setFit(p, project) {
        Object.assign(p.extent, { mode: 'fit', scale: null });
        if (!['route', 'points'].includes(p.extent.area)) p.extent.area = project.routes.length ? 'route' : 'points';
        if (p.grid.type !== 'none') p.grid.stepM = null;
    }
    // Dzinējs slāņu secību un caurspīdību ņem no projekta, tāpēc drukai izvēlētos, bet redaktorā izslēgtos pieliek tikai šai kopijai.
    function printable(project, id) {
        const wanted = project.printProfiles.find(p => p.id === id)?.layers;
        if (!wanted) return project;
        const known = new Map(project.layers.map(l => [l.id, l]));
        return { ...project, layers: wanted.map(x => known.get(x) || { id: x, visible: true, opacity: 1 }) };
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
        const box = h('div', { class: 'map-print' }), sheet = h('div', { class: 'map-sheet' }), verdict = h('div', {}), out = h('div', {});
        let files = { source: project().source, assets: {} };
        let own = null, id = project().printProfiles[0]?.id, closed = false, busy = false, turn = 0, movable = null, grip = null, finger = false;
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
            const { e: east, n: north } = plan.plane === 'lks92' ? place : engine.geo.toPlane(engine.geo.fromPlane(place, plan.plane), 'lks92');
            change(p => { p.extent.area = 'center'; p.extent.center = { e: Math.round(east), n: Math.round(north) }; });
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
        const zoom = button(t('Palielināt lapu', 'Enlarge the page'), () => zoom.setAttribute('aria-pressed', String(sheet.classList.toggle('wide'))), 'sm map-zoom', { 'aria-pressed': 'false' });
        const current = () => project().printProfiles.find(x => x.id === id);
        const scaleText = s => '1:' + s.toLocaleString('lv-LV');
        const pageText = p => p.size + ' ' + (p.orientation === 'portrait' ? t('stāvus', 'portrait') : t('guļus', 'landscape'));
        function change(work) { if (!commit(d => work(d.printProfiles.find(x => x.id === id), d))) { paint(); return; } paint(); }
        const choose = (label, value, options, set) => { const s = h('select', { disabled: readOnly, onchange: () => change(p => set(p, s.value)) }, options.map(([v, x]) => h('option', { value: v, selected: String(v) === String(value) }, x))); return field(label, s); };
        const tick = (label, value, set) => { const c = h('input', { type: 'checkbox', checked: value, disabled: readOnly, onchange: () => change(p => set(p, c.checked)) }); return h('label', {}, c, label); };
        const write = (label, value, max, set) => { const i = h('input', { type: 'text', maxlength: max, value, disabled: readOnly, onchange: () => change(p => set(p, i.value.trim())) }); return field(label, i); };
        // Režīmi ir skaidri atšķirti: gatavs vai savs 1:N, vai mērogs, ko aprēķina, lai teritorija ietilptu.
        function scaleChoice(p, fit, custom) {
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
        // Drukai var būt citi slāņi nekā vadītāja ekrānā. Lokālai kartei slāņu nav.
        function layerCard(p) {
            const { source, layers } = project();
            if (source.kind !== 'online') return null;
            const all = engine.layers(), on = p.layers || layers.filter(l => l.visible).map(l => l.id), overlays = all.filter(l => l.kind === 'overlay');
            const base = all.filter(l => l.kind === 'base').map(l => [l.id, l.title]), now = on.find(x => !overlays.some(l => l.id === x)) || source.layerId;
            if (!base.some(([x]) => x === now)) base.unshift([now, t('Nepieejams slānis', 'Unavailable layer')]);
            const same = h('input', { type: 'checkbox', checked: !p.layers, disabled: readOnly, onchange: () => change(x => { x.layers = same.checked ? null : [now, ...on.filter(l => l !== now)]; }) });
            return section('layers', t('Drukas slāņi', 'Print layers'), h('div', { class: 'map-checks' }, h('label', {}, same, t('Tie paši, kas redaktorā', 'Same as in the editor'))),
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
        function preview() {
            const mine = ++turn;
            // Kamēr jaunā lapa zīmējas, vieta paliek (izmēru nolasa, pirms kaut ko paslēpj), citādi telefonā lapa aizlec uz augšu.
            const height = sheet.offsetHeight;
            movable = null; nudge.hidden = true; sheet.classList.remove('movable');
            sheet.style.minHeight = '';
            sheet.replaceChildren(); verdict.replaceChildren(); out.replaceChildren();
            let result;
            try { result = engine.planPrint(printable(project(), id), id, OPTIONS); }
            catch (e) { if (!e.code) throw e; verdict.replaceChildren(h('p', { class: 'map-warn' }, ctx.explain(e))); return; }
            if (!result.ok) {
                if (result.reason !== 'does-not-fit') { verdict.replaceChildren(h('p', { class: 'map-warn' }, !ctx.english() && result.message || t('Šo karti ar šiem iestatījumiem nevar izdrukāt.', 'This map cannot be printed with these settings.'))); return; }
                const options = readOnly ? [] : alternatives(engine, project(), id), p = current();
                verdict.replaceChildren(h('div', { class: 'card' }, h('h2', {}, t('Karte neietilpst lapā', 'The map does not fit the page')), h('p', { class: 'muted' }, t('Mērogs nav mainīts. ', 'The scale was not changed. ') + (options.length ? t('Izvēlies, ko mainīt:', 'Choose what to change:') : t('Samazini teritoriju vai izvēlies sīkāku mērogu.', 'Reduce the area or choose a smaller scale.'))),
                    h('div', { class: 'row map-actions' }, options.map(o => button(o.scale !== p.extent.scale ? scaleText(o.scale) : o.rotationDeg !== (p.extent.rotationDeg || 0) ? t('Bez pagrieziena', 'No rotation') : pageText(o), () => change(x => { Object.assign(x.page, { size: o.size, orientation: o.orientation }); x.extent.rotationDeg = o.rotationDeg; if (o.scale !== x.extent.scale) setScale(x, o.scale); }))))));
                return;
            }
            sheet.style.minHeight = height + 'px';
            sheet.style.setProperty('--page-ratio', result.plan.page.widthMm / result.plan.page.heightMm);
            Promise.resolve(engine.renderPreview(result.plan, sheet, files)).catch(e => { console.error(e); if (!closed && mine === turn) say(t('Priekšskatījumu neizdevās parādīt.', 'The preview could not be shown.'), true); }).finally(() => { if (mine === turn) sheet.style.minHeight = ''; });
            if (!readOnly && result.plan.scale && result.plan.center && current().extent.mode === 'fixed') { movable = result.plan; nudge.hidden = false; sheet.classList.add('movable'); }
            const make = button(t('Izveidot PDF', 'Create PDF'), async () => {
                if (busy) return;
                busy = true; make.disabled = true;
                const bar = h('p', { class: 'muted', role: 'status' }, t('Gatavo PDF…', 'Preparing PDF…'));
                out.replaceChildren(bar);
                try {
                    const { pdf } = await engine.renderPdf(result.plan, { ...files, onMissingTile: 'fail', onProgress: ({ done, total }) => { bar.textContent = t('Gatavo PDF… ', 'Preparing PDF… ') + Math.round(done / total * 100) + ' %'; } });
                    if (closed) return;
                    const url = URL.createObjectURL(pdf instanceof Blob ? pdf : new Blob([pdf], { type: 'application/pdf' }));
                    const link = h('a', { href: url, download: ctx.fileName(project().name + ' ' + current().name) + '.pdf', class: 'btn' }, t('Lejupielādēt PDF', 'Download PDF'));
                    out.replaceChildren(link, h('p', { class: 'muted map-gap' }, t('Drukājot izvēlies «Faktiskais izmērs» jeb 100 %. Pēc drukas ar lineālu izmēri kontroles nogriezni: tam jābūt tieši 100 mm.', 'Print at “Actual size” or 100 %. Then measure the control line with a ruler: it must be exactly 100 mm.')));
                    link.click();
                } catch (e) {
                    if (closed) return;
                    if (e.code !== 'missing-tile') console.error(e);
                    out.replaceChildren(h('p', { class: 'map-warn' }, e.code === 'missing-tile' ? t('Daļa kartes attēla neielādējās, tāpēc PDF nav izveidots. Pārbaudi internetu un mēģini vēlreiz.', 'Part of the map did not load, so no PDF was made. Check the connection and try again.') : t('PDF neizdevās izveidot.', 'The PDF could not be created.')));
                } finally { busy = false; make.disabled = false; }
            }, 'primary');
            // Drukas tiesības un maršruta līniju studija jau parāda pati.
            const notes = ctx.english() ? [] : (result.plan.warnings || []).filter(w => !['rights-unknown', 'route-visible', 'fit-scale'].includes(w.code)), fitted = result.plan.scale && current().extent.mode === 'fit' ? result.plan.scale : 0;
            verdict.replaceChildren(h('div', { class: 'row map-print-do' }, make, zoom, nudge), ...(fitted ? [h('div', { class: 'map-warn' }, t('Lai teritorija ietilptu lapā, mērogs ir ', 'To fit the area on the page, the scale is ') + scaleText(fitted) + t('. Koordinātu noteicējs šim mērogam var nederēt.', '. The coordinate reader may not fit this scale.'),
                !readOnly && h('div', { class: 'map-gap' }, button(t('Nofiksēt mērogu ', 'Fix the scale ') + scaleText(fitted), () => change(x => setScale(x, fitted)))))] : []), ...notes.map(w => h('p', { class: 'muted' }, w.message)));
        }
        const controls = () => [...box.querySelectorAll('.map-print-side :is(input,select,button,summary)')];
        function paint() {
            const list = project().printProfiles, p = current() || list[0];
            const focus = controls().indexOf(document.activeElement), tag = document.activeElement?.tagName, top = box.querySelector('.map-print-side')?.scrollTop;
            const add = !readOnly && !ctx.fixed && h('div', { class: 'row' }, button(t('Jauna dalībnieka karte', 'New participant map'), () => create('participant'), 'sm'), button(t('Jauna vadītāja karte', 'New instructor map'), () => create('instructor'), 'sm'));
            if (!p) { box.replaceChildren(h('div', { class: 'card quiet' }, h('h2', {}, t('Vēl nav drukas iestatījumu', 'No print setup yet')), h('p', { class: 'muted map-gap' }, t('Dalībnieka kartē maršruta līnija pēc noklusējuma nav redzama.', 'The route line is hidden on the participant map by default.')), add)); return; }
            id = p.id;
            const fit = p.extent.mode === 'fit', custom = !fit && (own === id || !SCALES.includes(p.extent.scale));
            const geo = project().source.georef !== 'none', gridOn = p.grid.type !== 'none', side = h('div', { class: 'map-print-side' },
                h('div', { class: 'card' }, choosePlain(t('Drukas iestatījums', 'Print setup'), id, list.map(x => [x.id, x.name]), v => { id = v; paint(); }), h('div', { class: 'row map-actions' }, add,
                    !readOnly && !ctx.fixed && button(t('Pārdēvēt', 'Rename'), () => ask({ title: t('Nosaukums', 'Name'), value: p.name, ok: t('Saglabāt', 'Save'), run: name => change(x => { x.name = name; }) }), 'sm'),
                    !readOnly && !ctx.fixed && button(t('Dzēst', 'Delete'), () => { if (commit(d => { d.printProfiles = d.printProfiles.filter(x => x.id !== id); })) { id = null; paint(); } }, 'sm danger')),
                    ctx.fixed && h('p', { class: 'muted map-gap' }, t('Izmaiņas šeit attiecas tikai uz šo izdruku. Izdotā karte nemainās.', 'Changes here apply to this printout only. The issued map stays as it is.'))),
                section('page', t('Lapa un mērogs', 'Page and scale'), h('div', { class: 'map-rules' },
                    choose(t('Lapa', 'Page'), p.page.size + ' ' + p.page.orientation, PAGES.map(([size, orientation]) => [size + ' ' + orientation, pageText({ size, orientation })]), (x, v) => { [x.page.size, x.page.orientation] = v.split(' '); }),
                    geo && scaleChoice(p, fit, custom),
                    geo && custom && ownScale(p),
                    choose(t('Teritorija', 'Area'), p.extent.area, [['route', t('Maršruts', 'Route')], ['points', t('Visi punkti', 'All points')], ...(fit ? [] : [['view', t('Pēdējais skats', 'Last view')]]), ...(p.extent.area === 'center' ? [['center', t('Pavilkta ar roku', 'Moved by hand')]] : [])], (x, v) => { x.extent.area = v; }),
                    rotation(p)),
                    geo && !fit && !readOnly && h('p', { class: 'muted map-gap' }, t('Karti priekšskatījumā var pavilkt ar peli vai pārvietot ar bultiņām. Mērogs nemainās.', 'You can drag the map in the preview with a mouse or move it with the arrows. The scale does not change.')),
                    geo && gridOn && !fit && readerNote(p)),
                layerCard(p),
                section('shows', t('Kas redzams kartē', 'What the map shows'), h('div', { class: 'map-rules' },
                    choose(t('Punkti', 'Points'), shownPoints(p, project()), [['all', t('Visi', 'All')], ['ends', t('Tikai starts un finišs', 'Start and finish only')], ['selected', t('Izvēlētie', 'Chosen')], ['none', t('Nerādīt', 'None')]], (x, v) => {
                        x.points.ids = v === 'ends' ? ends(project()) : v === 'selected' ? project().points.map(q => q.id) : [];
                        x.points.show = v === 'ends' ? 'selected' : v;
                    }),
                    geo && choose(t('Režģis', 'Grid'), p.grid.type, [['none', t('Bez režģa', 'No grid')], ['lks92', 'LKS-92'], ['mgrs', 'MGRS']], (x, v) => {
                        x.frame.coordinates = v !== 'none' && (!gridOn || x.frame.coordinates);
                        x.grid = v === 'none' ? { type: v } : { stepM: x.extent.mode === 'fit' ? null : stepFor(x.extent.scale), ...GRID, ...(gridOn ? x.grid : {}), type: v };
                    }),
                    geo && gridOn && choose(t('Režģa solis', 'Grid step'), p.grid.stepM ?? 'auto', [...(fit || p.grid.stepM === null ? [['auto', t('Automātiski', 'Automatic')]] : []), ...[...new Set([...STEPS, ...(p.grid.stepM ? [p.grid.stepM] : [])])].sort((a, b) => a - b).map(s => [s, s.toLocaleString('lv-LV') + ' m' + (p.extent.scale ? ' · ' + String(+squareMm(p.extent.scale, s).toFixed(1)).replace('.', ',') + ' mm' : '')])], (x, v) => { x.grid.stepM = v === 'auto' ? null : +v; }),
                    geo && gridOn && choose(t('Režģa biezums', 'Grid line width'), p.grid.widthMm, [...new Set([...WIDTHS, p.grid.widthMm])].sort((a, b) => a - b).map(w => [w, String(w).replace('.', ',') + ' mm']), (x, v) => { x.grid.widthMm = +v; }),
                    geo && gridOn && gridColor(p)),
                    p.points.show === 'selected' && pointPicks(p),
                    p.audience === 'participant' && p.grid.type === 'mgrs' && h('p', { class: 'map-warn' }, t('Kartītes atbildes ir LKS-92 režģī. Ar MGRS karti dalībnieka koordinātas un leņķi ar tām nesakritīs.', 'Card answers are in LKS-92. With an MGRS map the participant’s coordinates and bearings will not match them.')),
                    h('div', { class: 'map-checks' }, tick(t('Punktu nosaukumi', 'Point names'), p.points.names, (x, v) => { x.points.names = v; }),
                        project().routes.map(r => tick(t('Līnija: ', 'Line: ') + r.name, p.routes.ids.includes(r.id), (x, v) => { x.routes.ids = x.routes.ids.filter(q => q !== r.id); if (v) x.routes.ids.push(r.id); })),
                        gridOn && tick(t('Koordinātas rāmī', 'Coordinates on the frame'), p.frame.coordinates, (x, v) => { x.frame.coordinates = v; }), tick(t('Ziemeļu bulta', 'North arrow'), p.legend.north, (x, v) => { x.legend.north = v; }),
                        geo && tick(t('Mēroga josla', 'Scale bar'), p.legend.scaleBar, (x, v) => { x.legend.scaleBar = v; })),
                    p.audience === 'participant' && p.routes.ids.length > 0 && h('p', { class: 'map-warn' }, t('Dalībnieks redzēs maršruta līniju.', 'The participant will see the route line.'))),
                section('texts', t('Teksti', 'Texts'), h('div', { class: 'fields' }, write(t('Virsraksts', 'Title'), p.text.title, 80, (x, v) => { x.text.title = v; }), write(t('Piezīme', 'Note'), p.text.note, 160, (x, v) => { x.text.note = v; }), write(t('Datums', 'Date'), p.text.date, 30, (x, v) => { x.text.date = v; }))));
            box.replaceChildren(h('div', { class: 'map-print-main' }, ctx.newer, project().source.rights.print !== 'allowed' && h('p', { class: 'map-warn' }, t('Šīs kartes drukas tiesības nav apstiprinātas. Pirms izdales pārbaudi kartes lietošanas noteikumus.', 'Print rights for this map are not confirmed. Check its terms before handing it out.')), verdict, out, sheet), side);
            const next = controls()[focus];
            side.scrollTop = top || 0;
            if (focus >= 0 && next?.tagName === tag) next.focus({ preventScroll: true });
            preview();
        }
        const choosePlain = (label, value, options, set) => { const s = h('select', { onchange: () => set(s.value) }, options.map(([v, x]) => h('option', { value: v, selected: v === value }, x))); return field(label, s); };
        paint();
        // Lokālai kartei lapa vajag failu no ierīces; līdz tas ir nolasīts, redzams viss pārējais.
        const assetId = project().source.assetId;
        if (assetId) (async () => {
            const blob = await ctx.assets.get(assetId);
            if (closed) return;
            if (!blob) { say(t('Kartes fails šajā ierīcē nav atrasts, tāpēc PDF nevar izveidot.', 'The map file is not on this device, so no PDF can be made.'), true); return; }
            files = { source: project().source, assets: { [assetId]: blob } };
            paint();
        })().catch(e => { console.error(e); if (!closed) say(t('Kartes failu neizdevās nolasīt.', 'The map file could not be read.'), true); });
        return { node: box, close() { closed = true; turn++; } };
    }
    return { open, profile, setScale, setFit, stepFor, printable, shownPoints, alternatives, mismatches };
})();
if (typeof module !== 'undefined') module.exports = routeMapPrint;
