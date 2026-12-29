// RouteMap: kartes projekta forma, publicētās versijas un nodošana RouteCards (docs/ROUTEMAP-MODEL.md).
// Šeit nav kartes ģeometrijas: koordinātas, leņķus un attālumus vienmēr iedod kartes dzinējs (`measure`).
// Ielādē pēc handoff.js.
const routeMapModel = (handoff => {
    // Darba noklusējumi, nevis īpašnieka lēmumi. Maina tikai šeit.
    const DEFAULTS = Object.freeze({
        grid: 'lks92', digits: 8, coordinateRounding: 'truncate', angleStepDeg: 0.1, distanceStepM: 1,
        fields: Object.freeze({ from: 'grade', to: 'grade', angle: 'grade', distance: 'grade', legend: 'given', notes: 'off', mark: 'off' })
    });
    const { MapError, fail, need, copy, isObject, isId, text, count, within, time, sha, shape, list, parse, checkSimulation, MAX_LEGS, MAX_JSON, DIGITS } = handoff.kit;
    const VERSION = 9, MAX_POINTS = 500, GRIDS = ['none', 'lks92', 'mgrs'];

    function checkSource(source) {
        need(isObject(source) && ['online', 'image', 'pdf'].includes(source.kind), 'source.kind');
        if (source.kind === 'online') {
            shape(source, ['kind', 'layerId', 'georef', 'rights'], 'source');
            need(isId(source.layerId), 'source.layerId');
            need(source.georef === 'georeferenced', 'source.georef');
        } else {
            shape(source, ['kind', 'assetId', 'sha256', 'fileName', 'page', 'widthPx', 'heightPx', 'georef', 'calibration', 'rights'], 'source');
            need(isId(source.assetId), 'source.assetId');
            need(sha(source.sha256), 'source.sha256');
            need(text(source.fileName, 255), 'source.fileName');
            need(source.kind === 'pdf' ? count(source.page) : source.page === null, 'source.page');
            need(count(source.widthPx) && count(source.heightPx), 'source.widthPx');
            need(['none', 'scaled', 'calibrated', 'georeferenced'].includes(source.georef), 'source.georef');
            need(['calibrated', 'scaled'].includes(source.georef) ? isObject(source.calibration) : source.calibration === null, 'source.calibration');
        }
        shape(source.rights, ['display', 'print', 'export', 'attribution'], 'source.rights');
        for (const use of ['display', 'print', 'export']) need(['unknown', 'allowed', 'denied'].includes(source.rights[use]), 'source.rights.' + use);
        need(text(source.rights.attribution, 300), 'source.rights.attribution');
    }
    // Punktu noformējums `look` ir tikai v2: projekts bez tā paliek v1, tāpēc vecās kartes un izdotās versijas nemainās.
    // `look.scaleWithMap` (v3) ir vai nu true, vai tā nav: simboli ekrānā aug un sarūk līdzi kartei. Drukā izmērs paliek milimetros.
    // Stila vērtība null nozīmē nākamo līmeni: punkts → visi punkti (`base`) → dzinēja noklusējums.
    const STYLE = ['color', 'labelColor', 'labelOutline', 'sizeMm', 'lineMm'], hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
    const LOOK = Object.freeze({ symbols: 20, strokes: 20, dots: 300, area: 36, sizeMm: [3, 20], lineMm: [0.1, 2] });
    function checkStyle(style, at) {
        shape(style, STYLE, at);
        for (const key of ['color', 'labelColor', 'labelOutline']) need(style[key] === null || hex(style[key]), at + '.' + key);
        for (const key of ['sizeMm', 'lineMm']) need(style[key] === null || within(style[key], ...LOOK[key]), at + '.' + key);
    }
    function checkLook(look, points) {
        shape(look, ['base', 'points', 'symbols', ...['scaleWithMap', 'scaleAt', 'gridColor'].filter(key => key in look)], 'look');
        need(!('scaleAt' in look) || look.scaleWithMap === true && within(look.scaleAt, 10, 1e7), 'look.scaleAt'); // v8: mērogs, kurā simboli ekrānā ir savā izmērā
        need(!('gridColor' in look) || hex(look.gridColor), 'look.gridColor'); // v7: režģa krāsa kartē
        need(!('scaleWithMap' in look) || look.scaleWithMap === true, 'look.scaleWithMap');
        if (look.base !== null) checkStyle(look.base, 'look.base');
        need(isObject(look.points), 'look.points');
        for (const [id, style] of Object.entries(look.points)) { need(points.has(id), 'look.points.' + id); checkStyle(style, 'look.points.' + id); }
        list(look.symbols, LOOK.symbols, 'look.symbols');
        look.symbols.forEach((symbol, i) => {
            const at = 'look.symbols[' + i + ']';
            shape(symbol, ['id', 'name', 'strokes'], at);
            need(/^own-\d{1,6}$/.test(symbol.id), at + '.id');
            need(text(symbol.name, 40) && symbol.name.trim(), at + '.name');
            need(Array.isArray(symbol.strokes) && symbol.strokes.length >= 1 && symbol.strokes.length <= LOOK.strokes, at + '.strokes');
            let dots = 0;
            for (const stroke of symbol.strokes) {
                shape(stroke, ['color', 'width', 'points'], at + '.strokes');
                need((stroke.color === null || hex(stroke.color)) && within(stroke.width, 0.1, 12) && Array.isArray(stroke.points) && stroke.points.length >= 1, at + '.strokes');
                for (const dot of stroke.points) { shape(dot, ['x', 'y'], at + '.strokes'); need(within(dot.x, 0, LOOK.area) && within(dot.y, 0, LOOK.area), at + '.strokes'); }
                dots += stroke.points.length;
            }
            need(dots <= LOOK.dots, at + '.strokes');
        });
    }
    // Karte tikai ar mērogu (`scaled`, v5) zina attālumus, bet ne koordinātas, režģi un ziemeļus.
    const placed = source => !['none', 'scaled'].includes(source.georef);
    // Laika plāns un zonas `plan` (v6) ir vadītāja darba dati; dalībnieka kartē tie nenonāk. Robežas ir tās pašas, kas dzinējā.
    const PLAN = Object.freeze({
        modes: ['walk', 'hike', 'orienteering', 'game', 'instructor', 'car', 'custom'], types: ['restricted', 'risk', 'task'],
        speedKmh: [0.1, 300], pauseMin: [0, 1440], stepM: [0.2, 2], zones: 200, corners: 500, zoneName: 80,
        kinds: ['air', 'walk', 'bike', 'car'], line: 2000, steps: 600, heights: 200
    });
    const TIMING = Object.freeze({ mode: 'walk', speedKmh: 4, pauseMin: 0, stepM: 0.75, start: '', deadline: '' });
    // Ceļš, pa kuru iet maršruts (v7): `places` ir punktu vietas, kurām tas aprēķināts, `legs` – metri un sekundes, `steps` – pagriezieni.
    const spot = v => Array.isArray(v) && v.length === 2 && within(v[0], -90, 90) && within(v[1], -180, 180), length = v => within(v, 0, 1e8);
    function checkPaths(paths, routes, raw) {
        need(!raw && Array.isArray(paths) && paths.length >= 1 && paths.length <= 50, 'plan.paths');
        const seen = new Set();
        paths.forEach((x, i) => {
            const at = 'plan.paths[' + i + ']';
            shape(x, ['routeId', 'kind', 'places', 'line', 'legs', 'steps', 'heights'], at);
            need(routes.some(r => r.id === x.routeId) && !seen.has(x.routeId), at + '.routeId');
            seen.add(x.routeId);
            need(PLAN.kinds.includes(x.kind), at + '.kind');
            need(Array.isArray(x.places) && x.places.length >= 2 && x.places.length <= 61 && x.places.every(spot), at + '.places');
            need(Array.isArray(x.line) && x.line.length >= 2 && x.line.length <= PLAN.line && x.line.every(spot), at + '.line');
            need(Array.isArray(x.legs) && x.legs.length === x.places.length - 1 && x.legs.every(l => Array.isArray(l) && l.length === 2 && length(l[0]) && (l[1] === null || length(l[1]))), at + '.legs');
            need(Array.isArray(x.steps) && x.steps.length <= PLAN.steps && x.steps.every(s => Array.isArray(s) && s.length === 5 && Number.isInteger(s[0]) && within(s[0], 0, x.legs.length - 1)
                && /^[a-z-]{1,40}$/.test(s[1]) && text(s[2], 80) && length(s[3]) && spot(s[4])), at + '.steps');
            need(x.heights === null || Array.isArray(x.heights) && x.heights.length >= 2 && x.heights.length <= PLAN.heights && x.heights.every(v => within(v, -10000, 10000)), at + '.heights');
        });
    }
    function checkPlan({ plan, routes, source }, raw) {
        shape(plan, ['timings', 'zones', ...('paths' in plan ? ['paths'] : [])], 'plan');
        if ('paths' in plan) checkPaths(plan.paths, routes, raw);
        need(Array.isArray(plan.timings) && plan.timings.length <= 50, 'plan.timings');
        const seen = new Set();
        plan.timings.forEach((x, i) => {
            const at = 'plan.timings[' + i + ']';
            shape(x, ['routeId', ...Object.keys(TIMING)], at);
            need(routes.some(r => r.id === x.routeId) && !seen.has(x.routeId), at + '.routeId');
            seen.add(x.routeId);
            need(PLAN.modes.includes(x.mode), at + '.mode');
            for (const key of ['speedKmh', 'pauseMin', 'stepM']) need(within(x[key], ...PLAN[key]), at + '.' + key);
            need(x.start === '' || /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(x.start) && time(x.start), at + '.start');
            need(x.deadline === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(x.deadline), at + '.deadline');
        });
        list(plan.zones, PLAN.zones, 'plan.zones');
        plan.zones.forEach((x, i) => {
            const at = 'plan.zones[' + i + ']';
            shape(x, ['id', 'name', 'type', 'points'], at);
            need(text(x.name, PLAN.zoneName) && x.name.trim(), at + '.name');
            need(PLAN.types.includes(x.type), at + '.type');
            need(Array.isArray(x.points) && x.points.length >= 3 && x.points.length <= PLAN.corners, at + '.points');
            for (const pos of x.points) {
                need(isObject(pos), at + '.points');
                // Zona drīkst iziet ārpus kartes attēla.
                if (pos.space === 'wgs84') { shape(pos, ['space', 'lat', 'lng'], at + '.points'); need(!raw && within(pos.lat, -90, 90) && within(pos.lng, -180, 180), at + '.points'); }
                else { shape(pos, ['space', 'x', 'y'], at + '.points'); need(pos.space === 'image' && source.kind !== 'online' && within(pos.x, -1e6, 1e6) && within(pos.y, -1e6, 1e6), at + '.points'); }
            }
        });
    }
    // Apzīmējumu slāņi `overlay` (v9, docs/MAP-SYMBOLS.md). Robežas ir tās pašas, kas dzinējā (cartography/overlay.js).
    const MARKS = Object.freeze({
        layers: 20, items: 500, corners: 200, allCorners: 8000, name: 60, label: 80, text: 200, title: 80, factor: [.5, 4], sizeMm: [.5, 60], textMm: [1, 30], widthMm: [.1, 10],
        dashes: ['solid', 'dash', 'dot', 'dash-dot'], arrows: ['none', 'end', 'both'], heads: ['solid', 'open', 'wide'], columns: ['C', 'D', 'E', 'F', 'G', 'H']
    });
    const MARK_KEYS = { symbol: ['set', 'code', 'at', 'sizeMm', 'turnDeg', 'color', 'label'], line: ['set', 'code', 'points', 'color', 'widthMm', 'dash', 'arrow', 'head', 'curved', 'label'], area: ['set', 'code', 'points', 'color', 'widthMm', 'dash', 'opacity', 'curved', 'label'], text: ['at', 'text', 'sizeMm', 'color', 'bold'] };
    const blankOverlay = () => ({ factor: 1, layers: [], items: [], legend: { title: '', names: {}, hidden: [] }, descriptions: { title: '', course: '', lengthM: null, climbM: null, rows: {} } });
    function checkOverlay({ overlay, points, source }, raw) {
        shape(overlay, ['factor', 'layers', 'items', 'legend', 'descriptions'], 'overlay');
        const { layers, items, legend, descriptions } = overlay, code = v => typeof v === 'string' && /^[\w.-]{1,40}$/.test(v), key = v => v.length <= 120 && v !== '__proto__';
        const place = (pos, at) => {
            need(isObject(pos), at);
            if (pos.space === 'wgs84') { shape(pos, ['space', 'lat', 'lng'], at); need(!raw && within(pos.lat, -90, 90) && within(pos.lng, -180, 180), at); }
            else { shape(pos, ['space', 'x', 'y'], at); need(pos.space === 'image' && source.kind !== 'online' && within(pos.x, -1e6, 1e6) && within(pos.y, -1e6, 1e6), at); }
        };
        need(within(overlay.factor, ...MARKS.factor), 'overlay.factor');
        const known = list(layers, MARKS.layers, 'overlay.layers');
        layers.forEach((x, i) => {
            const at = 'overlay.layers[' + i + ']';
            shape(x, ['id', 'name', 'visible', 'print', 'participant'], at);
            need(text(x.name, MARKS.name) && x.name.trim(), at + '.name');
            for (const flag of ['visible', 'print', 'participant']) need(typeof x[flag] === 'boolean', at + '.' + flag);
        });
        list(items, MARKS.items, 'overlay.items');
        need(items.reduce((n, x) => n + (x.points?.length ?? 1), 0) <= MARKS.allCorners, 'overlay.items');
        items.forEach((x, i) => {
            const at = 'overlay.items[' + i + ']';
            need(Object.hasOwn(MARK_KEYS, x.type), at + '.type');
            shape(x, ['id', 'layerId', 'type', ...MARK_KEYS[x.type]], at);
            need(known.has(x.layerId), at + '.layerId');
            if ('at' in x) place(x.at, at + '.at');
            if ('points' in x) { need(Array.isArray(x.points) && x.points.length >= (x.type === 'area' ? 3 : 2) && x.points.length <= MARKS.corners, at + '.points'); x.points.forEach(pos => place(pos, at + '.points')); }
            if ('code' in x) need(x.type !== 'symbol' && x.set === null && x.code === null || code(x.set) && code(x.code), at + '.code');
            if ('label' in x) need(text(x.label, MARKS.label), at + '.label');
            need(x.color === null && x.type !== 'text' || hex(x.color), at + '.color');
            if (x.type === 'text') { need(text(x.text, MARKS.text) && x.text.trim(), at + '.text'); need(within(x.sizeMm, ...MARKS.textMm), at + '.sizeMm'); need(typeof x.bold === 'boolean', at + '.bold'); }
            else if (x.type === 'symbol') { need(x.sizeMm === null || within(x.sizeMm, ...MARKS.sizeMm), at + '.sizeMm'); need(within(x.turnDeg, -360, 360), at + '.turnDeg'); }
            else {
                need(x.widthMm === null || within(x.widthMm, ...MARKS.widthMm), at + '.widthMm');
                need(MARKS.dashes.includes(x.dash), at + '.dash');
                need(typeof x.curved === 'boolean', at + '.curved');
                if (x.type === 'line') need(MARKS.arrows.includes(x.arrow) && MARKS.heads.includes(x.head), at + '.arrow'); else need(within(x.opacity, 0, 1), at + '.opacity');
            }
        });
        shape(legend, ['title', 'names', 'hidden'], 'overlay.legend');
        need(text(legend.title, MARKS.title), 'overlay.legend.title');
        need(isObject(legend.names) && Object.keys(legend.names).length <= 200 && Object.entries(legend.names).every(([k, v]) => key(k) && text(v, MARKS.label)), 'overlay.legend.names');
        need(Array.isArray(legend.hidden) && legend.hidden.length <= 200 && legend.hidden.every(k => typeof k === 'string' && key(k)), 'overlay.legend.hidden');
        shape(descriptions, ['title', 'course', 'lengthM', 'climbM', 'rows'], 'overlay.descriptions');
        for (const k of ['title', 'course']) need(text(descriptions[k], MARKS.title), 'overlay.descriptions.' + k);
        for (const k of ['lengthM', 'climbM']) need(descriptions[k] === null || within(descriptions[k], 0, 1e6), 'overlay.descriptions.' + k);
        need(isObject(descriptions.rows), 'overlay.descriptions.rows');
        for (const [id, row] of Object.entries(descriptions.rows)) {
            const at = 'overlay.descriptions.rows.' + id;
            need(points.some(x => x.id === id), at);
            shape(row, [...MARKS.columns, 'size', 'after'], at);
            for (const k of [...MARKS.columns, 'after']) need(row[k] === null || code(row[k]), at + '.' + k);
            need(text(row.size, 12), at + '.size');
        }
    }
    // Kopīgā daļa projektam un publicētās versijas momentuzņēmumam.
    function checkContent(p) {
        need(text(p.name, 120) && p.name.trim(), 'name');
        checkSource(p.source);
        need(isObject(p.grid) && GRIDS.includes(p.grid.type), 'grid.type');
        // `grid.simulation` (v4): simulētais mācību režģis. Tas paliek arī bez zīmēta režģa, jo pēc tā mēra instrumenti.
        const simulated = 'simulation' in p.grid, raw = !placed(p.source);
        shape(p.grid, [...(p.grid.type === 'none' ? ['type'] : ['type', 'stepM']), ...(simulated ? ['simulation'] : [])], 'grid');
        if (p.grid.type !== 'none') need(!raw && within(p.grid.stepM, 1, 100000), 'grid.stepM');
        if (simulated) { need(!raw && p.grid.type !== 'mgrs', 'grid.simulation'); checkSimulation(p.grid.simulation, p.grid.stepM ?? null, 'grid.simulation'); }
        list(p.layers, 50, 'layers');
        const points = list(p.points, MAX_POINTS, 'points');
        p.points.forEach((point, i) => {
            const at = 'points[' + i + ']';
            shape(point, ['id', 'name', 'role', 'symbol', 'legend', 'code', 'notes', 'pos'], at);
            need(text(point.name, 10) && point.name.trim() && !/[,;\r\n]/.test(point.name), at + '.name');
            need(['start', 'control', 'finish'].includes(point.role), at + '.role');
            need(text(point.symbol, 20) && point.symbol, at + '.symbol');
            need(text(point.legend, 120), at + '.legend');
            need(text(point.code, 20), at + '.code');
            need(text(point.notes, 200), at + '.notes');
            need(isObject(point.pos), at + '.pos');
            if (point.pos.space === 'wgs84') {
                shape(point.pos, ['space', 'lat', 'lng'], at + '.pos');
                need(!raw && within(point.pos.lat, -90, 90) && within(point.pos.lng, -180, 180), at + '.pos');
            } else {
                shape(point.pos, ['space', 'x', 'y'], at + '.pos');
                need(point.pos.space === 'image' && p.source.kind !== 'online' && within(point.pos.x, 0, p.source.widthPx) && within(point.pos.y, 0, p.source.heightPx), at + '.pos');
            }
        });
        for (const [name, max, length] of [['groups', 100, MAX_POINTS], ['routes', 50, 61]]) {
            list(p[name], max, name);
            p[name].forEach((item, i) => {
                const at = name + '[' + i + ']';
                shape(item, ['id', 'name', 'pointIds'], at);
                need(text(item.name, 120) && item.name.trim(), at + '.name');
                need(Array.isArray(item.pointIds) && item.pointIds.length <= length && item.pointIds.every(id => points.has(id)), at + '.pointIds');
            });
        }
        shape(p.participantView, ['points', 'names', 'route', 'grid', 'instruments'], 'participantView');
        for (const key of ['points', 'names', 'route', 'grid']) need(typeof p.participantView[key] === 'boolean', 'participantView.' + key);
        need(!(raw && p.participantView.grid), 'participantView.grid');
        need(Array.isArray(p.participantView.instruments) && p.participantView.instruments.length <= 10 && p.participantView.instruments.every(x => ['compass', 'protractor', 'ruler'].includes(x)), 'participantView.instruments');
        if ('look' in p) checkLook(p.look, points);
        if ('plan' in p) checkPlan(p, raw);
        if ('overlay' in p) checkOverlay(p, raw);
        // Drukas profila saturu nosaka drukas dzinējs; šeit pārbauda tikai to, kas vajadzīgs sarakstam.
        list(p.printProfiles, 30, 'printProfiles');
        p.printProfiles.forEach((x, i) => need(text(x.name, 120) && ['instructor', 'participant'].includes(x.audience), 'printProfiles[' + i + ']'));
    }
    const CONTENT = ['name', 'source', 'grid', 'layers', 'points', 'groups', 'routes', 'participantView', 'printProfiles'];
    const contentKeys = p => [...CONTENT, ...['look', 'plan', 'overlay'].filter(key => key in p)];
    // No v4 noformējums drīkst būt vai nebūt; v2 un v3 to nozīmē. v6 nozīmē plānu un pieļauj arī simulāciju un karti tikai ar mērogu.
    const versionOf = p => p.overlay ? 9 : p.look?.scaleAt ? 8 : p.look?.gridColor || p.plan?.paths ? 7 : p.plan ? 6 : p.source.georef === 'scaled' ? 5 : p.grid.simulation ? 4 : p.look?.scaleWithMap ? 3 : 'look' in p ? 2 : 1;
    const lookIn = (v, p) => v > 3 ? 'look' in p : v > 1;
    const planIn = (v, p) => v > 6 ? 'plan' in p : v === 6;
    const overlayIn = (v, p) => v > 9 ? 'overlay' in p : v === 9;
    function header(value, schema) {
        need(isObject(value) && value.schema === schema, 'schema');
        need(count(value.v), 'v');
        if (value.v > VERSION) fail('newer', String(value.v));
    }
    function validateProject(p) {
        header(p, 'map.project');
        shape(p, ['schema', 'v', 'id', 'status', 'revision', 'created', 'updated', 'copiedFrom', 'view', ...CONTENT, ...(lookIn(p.v, p) ? ['look'] : []), ...(planIn(p.v, p) ? ['plan'] : []), ...(overlayIn(p.v, p) ? ['overlay'] : [])], 'project');
        need(isId(p.id), 'id');
        need(['active', 'archived'].includes(p.status), 'status');
        need(count(p.revision), 'revision');
        need(time(p.created) && time(p.updated), 'updated');
        need(p.copiedFrom === null || isId(p.copiedFrom), 'copiedFrom');
        need(p.view === null || isObject(p.view), 'view');
        checkContent(p);
        need(p.v === versionOf(p), 'v');
        need(JSON.stringify(p).length <= MAX_JSON, 'size');
        return p;
    }
    function validatePublished(p) {
        header(p, 'map.published');
        shape(p, ['schema', 'v', 'id', 'projectId', 'projectRevision', 'number', 'publishedAt', 'engine', 'snapshot', 'participantSha256'], 'published');
        need(isId(p.id) && isId(p.projectId), 'id');
        need(count(p.projectRevision) && count(p.number), 'number');
        need(time(p.publishedAt), 'publishedAt');
        need(p.engine === null || text(p.engine, 60), 'engine');
        need(isObject(p.snapshot), 'snapshot');
        shape(p.snapshot, [...CONTENT, ...(lookIn(p.v, p.snapshot) ? ['look'] : []), ...(planIn(p.v, p.snapshot) ? ['plan'] : []), ...(overlayIn(p.v, p.snapshot) ? ['overlay'] : [])], 'snapshot');
        checkContent(p.snapshot);
        need(p.v === versionOf(p.snapshot), 'v');
        need(p.participantSha256 === null || sha(p.participantSha256), 'participantSha256');
        need(JSON.stringify(p).length <= MAX_JSON, 'size');
        return p;
    }

    const content = p => Object.fromEntries(contentKeys(p).map(key => [key, p[key]]));
    // Projekts ar citu saturu (atsaukšana, atgriešanās pie versijas): tukšu noformējumu izņem, un `v` atbilst laukiem.
    function withContent(project, source) {
        const next = { ...copy(project), ...copy(content(source)) };
        for (const key of ['look', 'plan', 'overlay']) if (!(key in source)) delete next[key];
        return tidy(next);
    }
    function tidy(p) {
        if (p.look && p.look.base && STYLE.every(key => p.look.base[key] === null)) p.look.base = null;
        for (const [id, style] of Object.entries(p.look?.points || {})) if (STYLE.every(key => style[key] === null) || !p.points.some(x => x.id === id)) delete p.look.points[id];
        if (p.look && !p.look.base && !Object.keys(p.look.points).length && !p.look.symbols.length && !p.look.scaleWithMap && !p.look.gridColor) delete p.look;
        if (p.plan) p.plan.timings = p.plan.timings.filter(x => p.routes.some(r => r.id === x.routeId));
        if (p.plan?.paths) p.plan.paths = p.plan.paths.filter(x => placed(p.source) && p.routes.some(r => r.id === x.routeId));
        if (p.plan?.paths && !p.plan.paths.length) delete p.plan.paths;
        if (p.plan && !p.plan.timings.length && !p.plan.zones.length && !p.plan.paths) delete p.plan;
        if (p.overlay) {
            // Aprakstu rinda bez neviena simbola un leģendas ieraksti bez zīmes nav jāglabā
            const { overlay: o } = p, rows = o.descriptions.rows;
            for (const [id, row] of Object.entries(rows)) if (!p.points.some(x => x.id === id) || Object.values(row).every(v => !v)) delete rows[id];
            if (!o.layers.length && !o.items.length && !Object.keys(rows).length && !o.descriptions.title && !o.descriptions.course && o.descriptions.lengthM === null && o.descriptions.climbM === null) delete p.overlay;
        }
        p.v = versionOf(p);
        return p;
    }
    const sameContent = (a, b) => JSON.stringify(content(a)) === JSON.stringify(content(b));

    // Vai izdrukā būtu cita karte: drukas iestatījumi, dalībnieka skats un nosaukums karti nemaina.
    function sameMap(a, b) {
        const map = p => { const { name, participantView, printProfiles, plan, ...rest } = content(p); return JSON.stringify([rest, plan?.zones || []]); };
        return map(a) === map(b);
    }

    function blankProject({ id, name, source, now }) {
        const geo = placed(source);
        return validateProject({
            schema: 'map.project', v: 1, id, name: name.trim(), status: 'active', revision: 1, created: now, updated: now, copiedFrom: null,
            source: copy(source), grid: geo ? { type: DEFAULTS.grid, stepM: 1000 } : { type: 'none' }, layers: source.kind === 'online' ? [{ id: source.layerId, visible: true, opacity: 1 }] : [],
            points: [], groups: [], routes: [], view: null,
            participantView: { points: true, names: true, route: false, grid: geo, instruments: [] }, printProfiles: []
        });
    }
    function publishedFrom(project, { id, number, now, engine = null, participantSha256 = null }) {
        return validatePublished({
            schema: 'map.published', v: versionOf(project), id, projectId: project.id, projectRevision: project.revision, number, publishedAt: now,
            engine, snapshot: copy(content(project)), participantSha256
        });
    }
    // Plaknes koordinātas → kartītes cipari. Vispirms noapaļo līdz milimetram, lai aprēķina troksnis
    // (506529,9999999) nepārlec uz blakus kvadrātu.
    function gridDigits(e, n, digits) {
        need(DIGITS.includes(digits), 'digits');
        const half = digits / 2;
        return [e, n].map(v => {
            const m = Math.floor(Math.round(v * 1000) / 1000);
            need(m >= 0 && m <= 999999, 'planar');
            return half === 6 ? String(m).padStart(6, '0') : String(Math.floor(m / 10 ** (5 - half)) % 10 ** half).padStart(half, '0');
        }).join('');
    }
    const step = (value, by) => Math.round(value / by) * by;
    const plain = value => String(+value.toFixed(3));
    // `measure` no dzinēja: { engine, grid, planar: [{id,e,n}], legs: [{angle, distance}] } maršruta secībā.
    function buildHandoff(project, routeId, measure, options = {}) {
        validateProject(project);
        const route = project.routes.find(r => r.id === routeId);
        if (!route) fail('no-route');
        if (!placed(project.source)) fail(project.source.georef === 'scaled' ? 'scale-only' : 'uncalibrated');
        const total = route.pointIds.length - 1;
        if (total < 1) fail('short-route');
        if (total > MAX_LEGS) fail('long-route', String(total));
        const rules = { ...DEFAULTS, ...options, fields: { ...DEFAULTS.fields, ...options.fields } };
        if (rules.coordinateRounding !== 'truncate') fail('invalid', 'coordinateRounding');
        // Simulētā projektā der tikai simulētie skaitļi un otrādi: īstie un simulētie nekad nesajaucas.
        const simulation = project.grid.simulation;
        if (simulation) {
            if (measure.grid !== 'simulated') fail('grid-mismatch', 'simulated/' + measure.grid);
            rules.grid = 'simulated'; rules.printScale = simulation.scale;
            if (measure.planar.some(p => [p.e, p.n].some(v => !within(Math.round(v * 1000) / 1000, 0, 999999.999)))) fail('simulation-range');
        } else if (measure.grid !== rules.grid || ![rules.grid, 'mgrs'].includes(project.grid.type)) fail('grid-mismatch', project.grid.type + '/' + measure.grid);
        need(rules.angleStepDeg > 0 && rules.distanceStepM > 0 && count(rules.printScale), 'rules');
        need(measure.planar.length === total + 1 && measure.legs.length === total && measure.planar.every((p, i) => p.id === route.pointIds[i]), 'measure');
        const points = route.pointIds.map(id => project.points.find(p => p.id === id));
        // Marķējumu vērtē, ja vadītājs to ievadījis vismaz vienam sasniedzamam punktam; mainīt var RouteCards.
        const fields = options.fields?.mark || !points.slice(1).some(p => p.code) ? rules.fields : { ...rules.fields, mark: 'grade' };
        const digits = measure.planar.map(p => gridDigits(p.e, p.n, rules.digits));
        return handoff.check({
            schema: 'route-exchange', version: 1, kind: 'map.route',
            payload: {
                title: project.name,
                map: { projectId: project.id, projectRevision: project.revision, routeId, publishedMapId: options.publishedMapId || null },
                calc: {
                    engine: measure.engine, grid: rules.grid, angleFrom: 'gridNorth', distance: 'gridPlane', digits: rules.digits,
                    coordinateRounding: rules.coordinateRounding, angleStepDeg: rules.angleStepDeg, distanceStepM: rules.distanceStepM, printScale: rules.printScale, ...(simulation && { simulation: copy(simulation) })
                },
                fields, pointNames: points.map(p => p.name),
                planar: measure.planar.map(({ id, e, n }) => ({ id, e, n })),
                exact: measure.legs.map(({ angle, distance }) => ({ angle, distance })),
                legs: measure.legs.map((leg, i) => {
                    need(within(leg.angle, 0, 360) && within(leg.distance, 0, 1e6), 'measure.legs[' + i + ']');
                    const to = points[i + 1];
                    return {
                        fromPoint: points[i].id, toPoint: to.id, from: digits[i], to: digits[i + 1],
                        angle: plain(step(leg.angle, rules.angleStepDeg) % 360), distance: plain(step(leg.distance, rules.distanceStepM)),
                        legend: to.legend, notes: to.notes, mark: to.code
                    };
                })
            }
        });
    }
    // MGRS ir tikai kartes režģis: leņķus, attālumus un atbildes vienmēr rēķina LKS-92.
    const answerGrid = project => project.grid.type === 'mgrs' ? { ...project, grid: { ...project.grid, type: DEFAULTS.grid } } : project;
    // Simulētā projektā Studio un kartīte rāda dzinēja simulētos skaitļus; `measureRoute` vienmēr paliek īstais.
    const measured = (engine, project, routeId) => project.grid.simulation ? engine.simulateRoute(project, routeId) : engine.measureRoute(answerGrid(project), routeId);
    // Piesaistes precizitāte vārdos. To katrreiz rēķina dzinējs no punktiem; null, ja karte nav piesaistīta pēc punktiem vai dzinējs to neprot.
    function accuracy(engine, source, english = false) {
        if (source.georef !== 'calibrated' || !engine.calibrationAccuracy) return null;
        const x = engine.calibrationAccuracy(source), m = v => (v < 10 ? v.toFixed(1).replace('.', english ? '.' : ',') : Math.round(v)) + ' m';
        const errors = (max, rms) => max === null ? (english ? 'error unknown' : 'kļūda nav zināma') : english ? 'largest error ' + m(max) + ', RMSE ' + m(rms) : 'lielākā kļūda ' + m(max) + ', RMSE ' + m(rms);
        return { state: x.accuracy, title: engine.accuracyVerdict(x.accuracy, english ? 'en' : 'lv'), limit: m(x.targetM),
            checks: x.checkResiduals.length ? errors(x.checkMaxM, x.checkRmsM) : null, pairs: errors(x.residualM, x.rmsM) };
    }
    // Pastāvīgā zīme visur, kur redzami simulētie skaitļi.
    function simulationText({ scale, realScale }, english = false) {
        const n = v => v.toLocaleString('lv-LV');
        return english ? { mark: 'Simulated training grid 1:' + n(scale), note: '1 km on the map = ' + n(1000 * realScale / scale) + ' m on the ground', real: 'Real map scale 1:' + n(realScale) }
            : { mark: 'Simulēts mācību režģis 1:' + n(scale), note: '1 km kartē = ' + n(1000 * realScale / scale) + ' m dabā', real: 'Īstais kartes mērogs 1:' + n(realScale) };
    }
    return { MARKS, blankOverlay, accuracy, placed, measured, simulationText, answerGrid, withContent, tidy, versionOf, STYLE, LOOK, PLAN, TIMING, DEFAULTS, VERSION, DIGITS, MapError, fail, content, parse, copy, isId, validateProject, validatePublished, sameContent, sameMap, blankProject, publishedFrom, gridDigits, buildHandoff };
})(typeof module !== 'undefined' ? require('./handoff.js') : routeMapHandoff);
if (typeof module !== 'undefined') module.exports = routeMapModel;
