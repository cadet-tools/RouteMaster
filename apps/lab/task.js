// Viena uzdevuma skats: attēls vai darba karte ar instrumentiem un atbildes lauks. Vērtē tikai model.js.
const labTask = (() => {
    const { t, h, icon, button, english } = routeModule, X = routeExercises, L = routeLab, P = routePictures, n = P.n;
    const UNITS = { paces: t('pārsoļi', 'double paces') }, unit = id => UNITS[id] || id || '';
    const value = (v, item) => v === null || v === undefined ? '' : item.input === 'choice' ? item.options?.[v] ?? '' : item.input === 'coordinates' ? `E ${n(v.e, 0)}, N ${n(v.n, 0)}` : item.input === 'place' ? t('punkts kartē', 'a point on the map') : n(v, 2) + (item.unit === '°' || item.unit === '%' ? (item.unit === '%' ? ' ' : '') + item.unit : item.unit ? ' ' + unit(item.unit) : '');
    // Viens apraksts atklātam uzdevumam un kontrolētai lapai, lai pārējais kods tos nešķirotu.
    function look(item) {
        if (item.sheet) return { strict: true, topic: item.sheet.topic, input: item.spec.input, unit: item.sheet.unit, prompt: item.sheet.prompt[english ? 1 : 0], options: item.sheet.options?.[english ? 1 : 0], tools: item.sheet.tools, map: item.sheet.picture?.map ? item.sheet.picture : null, picture: item.sheet.picture };
        const e = item.exercise, g = X.generators[e.generator];
        return { topic: L.topicOf(e.generator), input: g.input, unit: g.unit, title: g.title[english ? 1 : 0], prompt: X.prompt(e, english), options: X.options(e, english), tools: g.practical ? g.tools : [], map: g.practical ? e.given : null, exercise: e };
    }
    const right = item => { const e = item.exercise, l = look(item), a = X.answer(e); return value(a, l); };
    const offText = (item, off) => { const l = look(item); if (off === null || off === undefined) return ''; const mm = l.map && l.unit === 'm' && l.map.mapScale ? off * 1000 / (l.input === 'place' ? l.map.mapScale : X.taskScale(l.map)) : null; return t('Kļūda: ', 'Error: ') + n(off, l.unit === '°' ? 1 : 1) + (l.unit === '°' || l.unit === '%' ? l.unit : ' ' + unit(l.unit)) + (mm !== null ? t(' (kartē ', ' (on the map ') + n(mm, 1) + ' mm)' : '') + '.'; };

    // Atbildes lauks. `read()` atdod vērtību vai null; `set` liek kartē izvēlēto vietu.
    function field(l, old) {
        const input = (id, label, was) => h('label', { class: 'learn-field' }, h('span', {}, label), h('input', { id, type: 'text', inputmode: l.unit === '°' || l.input === 'number' ? 'decimal' : 'decimal', autocomplete: 'off', value: was === undefined || was === null ? '' : String(was).replace('.', english ? '.' : ',') }));
        if (l.input === 'choice') { const node = h('div', { class: 'learn-choices', role: 'radiogroup', 'aria-label': t('Atbilde', 'Answer') }, l.options.map((text, i) => h('label', {}, h('input', { type: 'radio', name: 'lab-choice', value: String(i), checked: old === i }), h('span', {}, text)))); return { node, read: () => { const on = node.querySelector('input:checked'); return on ? +on.value : null; } }; }
        if (l.input === 'coordinates') { const node = h('div', { class: 'learn-fields' }, input('lab-e', 'E, m', old?.e), input('lab-n', 'N, m', old?.n)); return { node, read: () => { const [e, north] = [...node.querySelectorAll('input')].map(x => routeCalc.read(x.value, english)); return { e, n: north }; } }; }
        if (l.input === 'place') { let at = old || null; const text = h('p', { class: 'lab-place', role: 'status' }), paint = () => { text.textContent = at ? t('Punkts ir uzlikts. To var pārvilkt.', 'The point is placed. You can drag it.') : t('Klikšķiniet kartē, kur ir punkts.', 'Click on the map where the point is.'); }; paint(); return { node: text, read: () => at, set(next) { at = next; paint(); } }; }
        const node = input('lab-value', t('Atbilde', 'Answer') + (l.unit ? ', ' + unit(l.unit) : ''), old); return { node, read: () => { const v = routeCalc.read(node.querySelector('input').value, english); return Number.isFinite(v) ? v : null; } };
    }

    // ---------- Darba karte ----------
    const sheets = new Map();
    // Izdomātā lapa konkrētajā mērogā: zīmju biezums atbilst mērogam, ģeogrāfija vienmēr ir tā pati.
    async function terrain(scale) {
        if (!sheets.has(scale)) sheets.set(scale, routeTerrain.sheet(600, scale).then(file => mapEngine.openFile(file, { page: 1 })));
        const { source, blob } = await sheets.get(scale), rights = { display: 'unknown', print: 'unknown', export: 'unknown', attribution: '' }, w = source.widthPx, high = source.heightPx, O = X.ORIGIN;
        const at = (x, y) => ({ x, y, e: O.e + x / w * routeTerrain.width, n: O.n + (high - y) / high * routeTerrain.height });
        const placed = mapEngine.calibrate({ ...source, rights }, [at(0, 0), at(w, 0), at(w, high), at(0, high)]).source, made = mapEngine.createProject({ name: t('Mācību lapa', 'Training sheet'), source: placed });
        return { project: JSON.parse(JSON.stringify(made)), assets: { [source.assetId]: blob }, w, h: high, perM: w / routeTerrain.width };
    }
    // Studio kartes apgabals: uzdevumam līdzi atnākušais attēls ar zināmiem stūriem LKS-92.
    async function areaMap({ id, e, n, w: wide, h: tall, name, credit }) {
        const blob = await labPictures.load('idb:area:' + id), { source } = await mapEngine.openFile(new File([blob], 'karte.' + blob.type.split('/')[1], { type: blob.type }), { page: 1 }), w = source.widthPx, high = source.heightPx, rights = { display: 'unknown', print: 'unknown', export: 'unknown', attribution: credit };
        const at = (x, y) => ({ x, y, e: e + x / w * wide, n: n + (high - y) / high * tall }), placed = mapEngine.calibrate({ ...source, rights }, [at(0, 0), at(w, 0), at(w, high), at(0, high)]).source;
        return { project: JSON.parse(JSON.stringify(mapEngine.createProject({ name: name || t('Karte', 'Map'), source: placed }))), assets: { [source.assetId]: blob }, w, h: high, perM: w / wide };
    }
    // Kontrolēta lapa: attēls ar režģi un punktiem jau iekšā; zināms tikai mērogs, tāpēc koordinātu kartes datos nav.
    async function image(picture) {
        const blob = await labPictures.load(picture.src), file = new File([blob], 'lapa.' + (blob.type.split('/')[1] || 'png'), { type: blob.type }), opened = await mapEngine.openFile(file, { page: 1 }), w = opened.source.widthPx, high = opened.source.heightPx, rights = { display: 'unknown', print: 'unknown', export: 'unknown', attribution: '' };
        const { source } = mapEngine.calibrateScale({ ...opened.source, rights }, [{ a: { x: 0, y: 0 }, b: { x: w, y: 0 }, lengthM: picture.widthM }]), made = JSON.parse(JSON.stringify(mapEngine.createProject({ name: t('Mācību lapa', 'Training sheet'), source: { ...opened.source, rights } })));
        return { project: { ...made, v: Math.max(made.v, 5), source }, assets: { [source.assetId]: opened.blob }, w, h: high, perM: w / picture.widthM };
    }
    const dot = (id, name, pos) => ({ id, name, role: 'control', symbol: 'circle', legend: '', code: '', notes: '', pos });

    /**
     * Karte ar instrumentiem. `rules` nosaka, ko drīkst; `reader` ir iepriekš izvēlētais noteicēja mērogs.
     * Nepareizi izvēlēts mērogs paliek nepareizs: noteicējs kartē ir par lielu vai par mazu, un to nelabo.
     */
    function workbench(root, { l, rules, place = null, reader = null, used = () => {}, readerChanged = () => {} }) {
        const scale = X.taskScale(l.map) || 25000, rail = h('div', { class: 'rtool-rail', role: 'toolbar', 'aria-label': t('Instrumenti', 'Instruments') }), options = h('div', { class: 'rtool-options' + (rules.changeTools ? '' : ' lab-fixed') }), canvas = h('div', { class: 'rtool-canvas' }), wait = h('p', { class: 'lab-wait', role: 'status' }, t('Atver karti…', 'Opening the map…'));
        const allowed = L.TOOLS.filter(id => rules.tools.includes(id)), choose = rules.reader === 'choose' && allowed.includes('coordinateScale'); let map = null, kit = null, dead = false, base = null, own = reader, placed = place, project = null, follow = null, settled = false; const credit = l.map.src ? l.map.credit : l.map.area ? rules.area?.credit : '';
        const pick = choose && h('div', { class: 'lab-reader' });
        root.replaceChildren(h('div', { class: 'rtool lab-bench' + (l.map.src ? ' lab-raster' : '') }, rail, h('div', { class: 'rtool-stage' }, pick, options, h('div', { class: 'rtool-area' }, canvas, wait), credit && h('small', { class: 'lab-credit' }, credit))));
        function paintPick() {
            if (!pick) return;
            // Mērogu sarakstu dod dzinējs; bez `scales` (0.32.0) paliek mācību mērogi.
            const readers = mapEngine.scales?.listReaders?.(), scales = readers ? [...new Set(readers.map(r => r.scale))].sort((a, b) => a - b) : L.SCALES;
            const known = scales.includes(own), select = h('select', { id: 'lab-reader', disabled: !!reader && !rules.changeTools, onchange: event => { const v = event.target.value; if (v === 'own') { other.hidden = false; other.querySelector('input').focus(); } else choose2(+v || null); } }, h('option', { value: '', selected: !own }, t('Izvēlieties mērogu', 'Choose a scale')), scales.map(s => h('option', { value: String(s), selected: s === own }, routeTools.ratio(s))), h('option', { value: 'own', selected: !!own && !known }, t('Cits mērogs…', 'Another scale…')));
            const other = h('label', { class: 'rtool-pick', hidden: !own || known }, '1:', h('input', { id: 'lab-reader-own', inputmode: 'numeric', autocomplete: 'off', value: own && !known ? String(own) : '', onchange: event => { const v = routeCalc.readScale(event.target.value); if (v >= 1000 && v <= 250000) choose2(v); else event.target.value = ''; } }));
            pick.replaceChildren(h('label', { class: 'rtool-pick' }, t('Noteicēja mērogs', 'Coordinate scale is for'), select), other);
        }
        function choose2(next) { own = next; paintPick(); readerChanged(own); if (own && kit && !kit.isOpen('coordinateScale')) kit.show('coordinateScale'); resize(); }
        // Izvēlēto noteicēju zīmē dzinējs (`setReader`); šeit ir tikai izvēle. Kamēr mērogs nav izvēlēts, noteicēju nerāda.
        function resize() {
            if (!choose || !kit) return;
            canvas.classList.toggle('lab-no-reader', !own);
            if (typeof kit.tools.setReader !== 'function') return stretch();
            if (own && kit.tools.reader?.scale !== own) kit.tools.setReader(mapEngine.scales.readerForScale(own));
        }
        // Tikai dzinējam bez `setReader` (0.32.0): zīmējumu ap nulles punktu mērogo ar CSS. Pēc koordinētās pārejas šo funkciju izdzēš.
        function stretch() {
            const drawing = canvas.querySelector('.vci-coordinateScale .vci-body > :first-child'); if (!drawing || !own) return;
            const want = scale / own === 1 ? '' : 'scale(' + scale / own + ')';
            // Dzinējs stilu var uzlikt no jauna, tāpēc salīdzina ar īsto stilu, nevis ar atcerētu.
            if (drawing.style.transform !== want) { drawing.style.transformBox = 'border-box'; drawing.style.transformOrigin = 189 / 1080 * 100 + '% ' + 896 / 1080 * 100 + '%'; drawing.style.transform = want; }
        }
        const shown = () => { const points = [...project.points]; if (placed) points.push(dot('own', '1', { space: 'image', x: placed.x * base.perM, y: base.h - placed.y * base.perM })); const now = { ...project, points }; return kit ? kit.decorate(now) : now; };
        const put = pos => { if (l.input !== 'place' || dead || root.dataset.closed) return; placed = { x: Math.min(Math.max(pos.x, 0), base.w) / base.perM, y: (base.h - Math.min(Math.max(pos.y, 0), base.h)) / base.perM }; map.update({ project: shown() }); root.dispatchEvent(new CustomEvent('place', { detail: placed })); };
        (async () => {
            const given = l.map; base = given.src ? await image(given) : given.area ? await areaMap(rules.area) : await terrain(given.mapScale); if (dead) return;
            project = base.project; const at = ([x, y]) => ({ space: 'image', x: x * base.perM, y: base.h - y * base.perM });
            if (!given.src) {
                if (given.sim) { const { realScale, scale: task } = given.sim, step = mapEngine.simulations().find(p => p.realScale === realScale && p.scale === task)?.stepM; project = { ...project, v: Math.max(project.v, 4), grid: { type: 'lks92', stepM: step, simulation: given.sim } }; }
                else project = { ...project, grid: { type: 'lks92', stepM: 1000 } };
                const points = given.from ? [dot('a', 'A', at(given.from)), dot('b', 'B', at(given.to))] : l.input === 'place' ? [] : [dot('a', 'A', at(given.point))];
                project = { ...project, points, routes: given.from ? [{ id: 'line', name: 'A–B', pointIds: ['a', 'b'] }] : [] };
            }
            wait.remove();
            map = mapEngine.createMap(canvas, { project: shown(), assets: base.assets, scaleBar: false, lang: routeModule.lang, mode: 'select' });
            const manual = rules.compass === 'manual';
            kit = routeTools.mount({ rail, options, canvas, map, engine: mapEngine, allowed, scale, demo: false, project: () => project, refresh: () => kit && map.update({ project: shown() }),
                ...(manual && { compassStart: { dialDeg: 15 + Math.floor(Math.random() * 330), size: 'panel' } }), changed: () => { const open = L.TOOLS.filter(id => kit?.isOpen(id)); if (open.length) used(open); resize(); } });
            map.on('click', ({ pos }) => put(pos)); map.on('pointMoved', ({ id, pos }) => { if (id === 'own') put(pos); else map.update({ project: shown() }); });
            follow = new MutationObserver(resize); follow.observe(canvas, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
            if (given.from || given.point) focus(given, at);
            paintPick(); settled = true; root.dataset.ready = '1';
        })().catch(error => { console.error(error); wait.textContent = t('Karti neizdevās atvērt. Pārlādējiet lapu; jau dotās atbildes ir saglabātas.', 'The map could not be opened. Reload the page; the answers given so far are saved.'); });
        // Sākuma skats: mazāka mēroga lapu neapgriež, lielā rāda vietu ap punktiem. Uzlikšanas uzdevumā rāda visu lapu, lai vieta nav uzvedināta.
        function focus(given, at) { if (l.input === 'place' || given.mapScale >= 50000) return; const list = given.from ? [given.from, given.to] : [given.point], mid = at([list.reduce((s, p) => s + p[0], 0) / list.length, list.reduce((s, p) => s + p[1], 0) / list.length]); const zoom = map.getView()?.zoom; if (zoom !== undefined) map.setView?.({ center: mid, zoom: zoom + (given.from ? .6 : 1.4) }); }
        const size = new ResizeObserver(() => map?.resize()); size.observe(canvas);
        return { get ready() { return settled; }, reader: () => choose ? own : null, needsReader: () => choose && kit?.isOpen('coordinateScale') && !own, open: () => allowed.filter(id => kit?.isOpen(id)), close() { root.dataset.closed = '1'; },
            // Pēc atbildes, ja tas atļauts, kartē parāda pareizo vietu.
            reveal(spot) { if (!map || !base) return; project = { ...project, points: [...project.points, dot('right', t('Pareizi', 'Right'), { space: 'image', x: spot.x * base.perM, y: base.h - spot.y * base.perM })] }; map.update({ project: shown() }); },
            destroy() { dead = true; follow?.disconnect(); size.disconnect(); kit?.destroy(); map?.destroy(); root.replaceChildren(); } };
    }
    return { look, field, workbench, right, offText, value, unit };
})();
