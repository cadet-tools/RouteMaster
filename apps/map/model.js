// RouteMap: kartes projekta forma, publicētās versijas un nodošana RouteCards (docs/ROUTEMAP-MODEL.md).
// Šeit nav kartes ģeometrijas: koordinātas, leņķus un attālumus vienmēr iedod kartes dzinējs (`measure`).
// Ielādē pēc handoff.js.
const routeMapModel = (handoff => {
    // Darba noklusējumi, nevis īpašnieka lēmumi. Maina tikai šeit.
    const DEFAULTS = Object.freeze({
        grid: 'lks92', digits: 8, coordinateRounding: 'truncate', angleStepDeg: 1, distanceStepM: 10,
        participantMap: 'print',
        fields: Object.freeze({ from: 'grade', to: 'grade', angle: 'grade', distance: 'grade', legend: 'given', notes: 'off', mark: 'off' })
    });
    const { MapError, fail, need, copy, isObject, isId, text, count, within, time, sha, shape, list, parse, MAX_LEGS, MAX_JSON, DIGITS } = handoff.kit;
    const VERSION = 1, MAX_POINTS = 500, GRIDS = ['none', 'lks92', 'mgrs'];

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
            need(['none', 'calibrated', 'georeferenced'].includes(source.georef), 'source.georef');
            need(source.georef === 'calibrated' ? isObject(source.calibration) : source.calibration === null, 'source.calibration');
        }
        shape(source.rights, ['display', 'print', 'export', 'attribution'], 'source.rights');
        for (const use of ['display', 'print', 'export']) need(['unknown', 'allowed', 'denied'].includes(source.rights[use]), 'source.rights.' + use);
        need(text(source.rights.attribution, 300), 'source.rights.attribution');
    }
    // Kopīgā daļa projektam un publicētās versijas momentuzņēmumam.
    function checkContent(p) {
        need(text(p.name, 120) && p.name.trim(), 'name');
        checkSource(p.source);
        need(isObject(p.grid) && GRIDS.includes(p.grid.type), 'grid.type');
        shape(p.grid, p.grid.type === 'none' ? ['type'] : ['type', 'stepM'], 'grid');
        const raw = p.source.georef === 'none';
        if (p.grid.type !== 'none') need(!raw && within(p.grid.stepM, 1, 100000), 'grid.stepM');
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
        for (const [name, max, length] of [['groups', 100, MAX_POINTS], ['routes', 50, MAX_LEGS + 1]]) {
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
        // Drukas profila saturu nosaka drukas dzinējs; šeit pārbauda tikai to, kas vajadzīgs sarakstam.
        list(p.printProfiles, 30, 'printProfiles');
        p.printProfiles.forEach((x, i) => need(text(x.name, 120) && ['instructor', 'participant'].includes(x.audience), 'printProfiles[' + i + ']'));
    }
    const CONTENT = ['name', 'source', 'grid', 'layers', 'points', 'groups', 'routes', 'participantView', 'printProfiles'];
    function header(value, schema) {
        need(isObject(value) && value.schema === schema, 'schema');
        need(count(value.v), 'v');
        if (value.v > VERSION) fail('newer', String(value.v));
    }
    function validateProject(p) {
        header(p, 'map.project');
        shape(p, ['schema', 'v', 'id', 'status', 'revision', 'created', 'updated', 'copiedFrom', 'view', ...CONTENT], 'project');
        need(isId(p.id), 'id');
        need(['active', 'archived'].includes(p.status), 'status');
        need(count(p.revision), 'revision');
        need(time(p.created) && time(p.updated), 'updated');
        need(p.copiedFrom === null || isId(p.copiedFrom), 'copiedFrom');
        need(p.view === null || isObject(p.view), 'view');
        checkContent(p);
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
        shape(p.snapshot, CONTENT, 'snapshot');
        checkContent(p.snapshot);
        need(p.participantSha256 === null || sha(p.participantSha256), 'participantSha256');
        need(JSON.stringify(p).length <= MAX_JSON, 'size');
        return p;
    }

    const content = p => Object.fromEntries(CONTENT.map(key => [key, p[key]]));
    const sameContent = (a, b) => JSON.stringify(content(a)) === JSON.stringify(content(b));

    function blankProject({ id, name, source, now }) {
        const geo = source.georef !== 'none';
        return validateProject({
            schema: 'map.project', v: VERSION, id, name: name.trim(), status: 'active', revision: 1, created: now, updated: now, copiedFrom: null,
            source: copy(source), grid: geo ? { type: DEFAULTS.grid, stepM: 1000 } : { type: 'none' }, layers: source.kind === 'online' ? [{ id: source.layerId, visible: true, opacity: 1 }] : [],
            points: [], groups: [], routes: [], view: null,
            participantView: { points: true, names: true, route: false, grid: geo, instruments: [] }, printProfiles: []
        });
    }
    function publishedFrom(project, { id, number, now, engine = null, participantSha256 = null }) {
        return validatePublished({
            schema: 'map.published', v: VERSION, id, projectId: project.id, projectRevision: project.revision, number, publishedAt: now,
            engine, snapshot: copy(content(project)), participantSha256
        });
    }
    // Dalībnieka daļa: tikai atļautie lauki, katrs nosaukts. `render` iedod dzinējs: attēlu un punktu vietas tajā (0–1).
    function participantMap(published, render) {
        const { snapshot: s } = published, view = s.participantView;
        const place = id => {
            const p = render.places[id];
            need(isObject(p) && within(p.x, 0, 1) && within(p.y, 0, 1), 'render.places.' + id);
            return { x: p.x, y: p.y };
        };
        const { assetId, sha256, widthPx, heightPx } = render.image;
        need(isId(assetId) && sha(sha256) && count(widthPx) && count(heightPx), 'render.image');
        need(!!render.gridDrawn === view.grid, 'render.gridDrawn');
        return {
            schema: 'map.participant', v: VERSION, id: published.id, image: { assetId, sha256, widthPx, heightPx },
            scale: s.source.georef === 'none' ? null : render.scale, gridDrawn: view.grid,
            points: view.points ? s.points.map(p => ({ name: view.names ? p.name : '', symbol: p.symbol, ...place(p.id) })) : [],
            routes: view.route ? s.routes.map(r => r.pointIds.map(place)) : [],
            instruments: [...view.instruments], attribution: s.source.rights.attribution
        };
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
        if (project.source.georef === 'none') fail('uncalibrated');
        const total = route.pointIds.length - 1;
        if (total < 1) fail('short-route');
        const rules = { ...DEFAULTS, ...options, fields: { ...DEFAULTS.fields, ...options.fields } };
        if (rules.coordinateRounding !== 'truncate') fail('invalid', 'coordinateRounding');
        if (measure.grid !== rules.grid || project.grid.type !== rules.grid) fail('grid-mismatch', project.grid.type + '/' + measure.grid);
        need(rules.angleStepDeg > 0 && rules.distanceStepM > 0 && count(rules.printScale), 'rules');
        need(measure.planar.length === total + 1 && measure.legs.length === total && measure.planar.every((p, i) => p.id === route.pointIds[i]), 'measure');
        const points = route.pointIds.map(id => project.points.find(p => p.id === id));
        const digits = measure.planar.map(p => gridDigits(p.e, p.n, rules.digits));
        return handoff.check({
            schema: 'route-exchange', version: 1, kind: 'map.route',
            payload: {
                title: project.name,
                map: { projectId: project.id, projectRevision: project.revision, routeId, publishedMapId: options.publishedMapId || null },
                calc: {
                    engine: measure.engine, grid: rules.grid, angleFrom: 'gridNorth', distance: 'gridPlane', digits: rules.digits,
                    coordinateRounding: rules.coordinateRounding, angleStepDeg: rules.angleStepDeg, distanceStepM: rules.distanceStepM, printScale: rules.printScale
                },
                fields: rules.fields, pointNames: points.map(p => p.name),
                planar: measure.planar.map(({ id, e, n }) => ({ id, e, n })),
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
    return { DEFAULTS, VERSION, DIGITS, MapError, fail, content, parse, copy, isId, validateProject, validatePublished, sameContent, blankProject, publishedFrom, participantMap, gridDigits, buildHandoff };
})(typeof module !== 'undefined' ? require('./handoff.js') : routeMapHandoff);
if (typeof module !== 'undefined') module.exports = routeMapModel;
