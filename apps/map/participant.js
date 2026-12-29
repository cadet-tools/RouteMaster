// Dalībnieka karte `map.participant` (docs/ROUTEMAP-MODEL.md, 5. sadaļa). Ielādē viena pati, arī RouteWrite pusē:
// bez DOM, bez glabātuves un bez citām RouteMap datnēm.
// Karte ir vai nu `online` (kopīgā dzinēja slānis noteiktās robežās), vai `image` (pievienots attēls).
// Punkta vieta ir daļa 0–1 no kreisās un augšējās malas; tiešsaistes kartē to mēra Web Mercator plaknē.
const routeMapParticipant = (() => {
    const VERSION = 5, MAX_TEXT = 1500, FILE_LIMIT = 40e6, NAMELESS = '·';
    const MESSAGES = {
        invalid: 'Uzdevuma karte ir bojāta vai nepilnīga.',
        newer: 'Uzdevuma karte veidota jaunākā programmas versijā. Atjauno lapu un mēģini vēlreiz.',
        'participant-too-large': 'Kartē ir pārāk daudz punktu, lai to nodotu ar uzdevuma saiti. Paslēp punktu nosaukumus vai maršruta līniju, vai samazini punktu skaitu.',
        'look-too-large': 'Pašu zīmētie simboli ir par lielu, lai tos nodotu ar uzdevuma saiti. Izmanto gatavās formas vai uzzīmē vienkāršāku simbolu.',
        'no-points': 'Kartē vēl nav punktu.',
        'no-route': 'Maršruts kartē nav atrasts.',
        'participant-pdf': 'PDF karti interaktīvi dalībniekam pagaidām nevar nodot, jo failā var būt arī citas lapas. Izmanto attēlu vai izdrukātu karti.',
        'file-damaged': 'Kartes fails ir bojāts vai nepilnīgs.',
        'file-too-large': 'Kartes fails ir par lielu.',
        'not-map-file': 'Šis nav uzdevuma kartes fails.',
        'wrong-map': 'Šis kartes fails ir no cita uzdevuma.'
    };
    class ParticipantMapError extends Error { constructor(code, detail = '') { super(MESSAGES[code]); this.code = code; this.detail = detail; } }
    const fail = (code, detail) => { throw new ParticipantMapError(code, detail); };
    const need = (ok, where) => { if (!ok) fail('invalid', where); };
    const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
    const shape = (v, keys, where) => need(isObject(v) && Object.keys(v).sort().join() === [...keys].sort().join(), where);
    const isId = v => typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/.test(v) && !['__proto__', 'prototype', 'constructor'].includes(v);
    const within = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
    const count = v => Number.isSafeInteger(v) && v >= 1;
    const text = (v, max) => typeof v === 'string' && v.length <= max;

    // v4 pievieno `simulation` (simulētais mācību režģis) un to vienmēr satur. Tā paliek arī tad, ja režģi nerāda: pēc tās mēra instrumenti.
    function checkGrid(grid, where, v) {
        need(isObject(grid) && ['none', 'lks92', 'mgrs'].includes(grid.type), where);
        shape(grid, [...(grid.type === 'none' ? ['type'] : ['type', 'stepM']), ...(v === 4 ? ['simulation'] : [])], where);
        need(grid.type === 'none' || within(grid.stepM, 1, 100000), where);
        if (v !== 4) return;
        const s = grid.simulation, at = where + '.simulation';
        shape(s, ['realScale', 'scale', 'anchor', 'as'], at);
        need(grid.type !== 'mgrs' && count(s.realScale) && count(s.scale) && s.scale > s.realScale && s.scale <= 1e6, at);
        for (const key of ['anchor', 'as']) { shape(s[key], ['e', 'n'], at); need(['e', 'n'].every(k => Number.isSafeInteger(s[key][k]) && within(s[key][k], 0, 999999)), at); }
        if (grid.type === 'none') return;
        const step = grid.stepM * s.scale / s.realScale, on = (x, by) => Math.abs(x / by - Math.round(x / by)) < 1e-9;
        need(on(step, 1) && ['e', 'n'].every(k => (!Number.isInteger(grid.stepM) || on(s.anchor[k], grid.stepM)) && on(s.as[k], step)), at);
    }
    // Noformējums (tikai v2): stili pēc punkta kārtas numura sarakstā; vilkumi īsā pierakstā [krāsa, biezums, [x, y, x, y …]].
    const STYLE = ['color', 'labelColor', 'labelOutline', 'sizeMm', 'lineMm'], hex = v => v === null || typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
    const checkStyle = s => need(Array.isArray(s) && s.length === 5 && s.slice(0, 3).every(hex) && (s[3] === null || within(s[3], 3, 20)) && (s[4] === null || within(s[4], .1, 2)), 'look');
    // v3 pievieno `scaleWithMap: true`: simboli ekrānā aug un sarūk līdzi kartei.
    function checkLook(look, points, v) {
        shape(look, ['base', 'points', 'symbols', ...(v === 3 || v > 3 && 'scaleWithMap' in look ? ['scaleWithMap'] : []), ...('scaleAt' in look ? ['scaleAt'] : [])], 'look');
        need(!('scaleAt' in look) || look.scaleWithMap === true && within(look.scaleAt, 10, 1e7), 'look.scaleAt');
        need(!('scaleWithMap' in look) || look.scaleWithMap === true, 'look.scaleWithMap');
        if (look.base !== null) checkStyle(look.base);
        need(Array.isArray(look.points) && look.points.every(x => Array.isArray(x) && x.length === 2 && Number.isSafeInteger(x[0]) && x[0] >= 0 && x[0] < points), 'look.points');
        for (const [, style] of look.points) checkStyle(style);
        need(Array.isArray(look.symbols) && look.symbols.length <= 20, 'look.symbols');
        for (const s of look.symbols) {
            shape(s, ['id', 'strokes'], 'look.symbols');
            need(/^own-\d{1,6}$/.test(s.id) && Array.isArray(s.strokes) && s.strokes.length >= 1 && s.strokes.length <= 20, 'look.symbols');
            for (const x of s.strokes) need(Array.isArray(x) && x.length === 3 && hex(x[0]) && within(x[1], .1, 12) && Array.isArray(x[2]) && x[2].length >= 2 && x[2].length % 2 === 0 && x[2].length <= 600 && x[2].every(v => within(v, 0, 36)), 'look.symbols');
        }
    }
    const packStyle = s => STYLE.map(key => s[key]), openStyle = s => Object.fromEntries(STYLE.map((key, i) => [key, s[i]]));
    // Dalībniekam nodod tikai to noformējumu, ko viņa kartē tiešām izmanto.
    function packLook(look, points) {
        const used = new Set(points.map(p => p.symbol));
        const out = { base: look.base && packStyle(look.base), points: points.flatMap((p, i) => look.points[p.id] ? [[i, packStyle(look.points[p.id])]] : []),
            symbols: look.symbols.filter(s => used.has(s.id)).map(({ id, strokes }) => ({ id, strokes: strokes.map(x => [x.color, x.width, x.points.flatMap(({ x: a, y: b }) => [a, b])]) })), ...(look.scaleWithMap && { scaleWithMap: true, ...(look.scaleAt && { scaleAt: look.scaleAt }) }) };
        return out.base || out.points.length || out.symbols.length || out.scaleWithMap ? out : null;
    }
    const openLook = look => ({ ...(look.scaleWithMap && { scaleWithMap: true, ...(look.scaleAt && { scaleAt: look.scaleAt }) }), base: look.base && openStyle(look.base), points: Object.fromEntries(look.points.map(([i, s]) => ['p-' + (i + 1), openStyle(s)])),
        symbols: look.symbols.map(({ id, strokes }) => ({ id, name: id, strokes: strokes.map(([color, width, v]) => ({ color, width, points: v.flatMap((x, i) => i % 2 ? [] : [{ x, y: v[i + 1] }]) })) })) });
    const hasLook = data => data.v > 3 ? 'look' in data : data.v > 1;
    function validate(data) {
        need(isObject(data) && data.schema === 'map.participant' && count(data.v), 'schema');
        if (data.v > VERSION) fail('newer', String(data.v));
        const online = 'online' in data;
        need(!online || data.v !== 5, 'v');
        shape(data, ['schema', 'v', 'id', online ? 'online' : 'image', 'points', 'routes', 'attribution', ...(hasLook(data) ? ['look'] : [])], 'participant');
        need(isId(data.id), 'id');
        if (online) {
            const { layerId, overlays, bounds, grid } = data.online || {};
            shape(data.online, ['layerId', 'overlays', 'bounds', 'grid'], 'online');
            need(isId(layerId) && Array.isArray(overlays) && overlays.length <= 10 && overlays.every(isId), 'online.layerId');
            shape(bounds, ['south', 'west', 'north', 'east'], 'online.bounds');
            need(within(bounds.south, -85, 85) && within(bounds.north, -85, 85) && within(bounds.west, -180, 180) && within(bounds.east, -180, 180) && bounds.south < bounds.north && bounds.west < bounds.east, 'online.bounds');
            checkGrid(grid, 'online.grid', data.v);
        } else {
            const { image } = data;
            shape(image, ['assetId', 'sha256', 'widthPx', 'heightPx', 'calibration', 'grid'], 'image');
            need(isId(image.assetId) && /^[0-9a-f]{64}$/.test(image.sha256) && count(image.widthPx) && count(image.heightPx), 'image');
            const c = image.calibration, scaled = data.v === 5;
            // v5: karte tikai ar mērogu. Nogriežņi ir attēla vietas un garumi, koordinātu tur nav.
            if (scaled) {
                shape(c, ['lines', ...('mapCrop' in c ? ['mapCrop'] : [])], 'image.calibration');
                need(Array.isArray(c.lines) && c.lines.length >= 1 && c.lines.length <= 2 && image.grid?.type === 'none', 'image.calibration');
                for (const x of c.lines) { shape(x, ['a', 'b', 'lengthM'], 'image.calibration'); need(within(x.lengthM, .001, 1e7), 'image.calibration'); for (const end of [x.a, x.b]) { shape(end, ['x', 'y'], 'image.calibration'); need(Object.values(end).every(v => within(v, -1e7, 1e7)), 'image.calibration'); } }
            } else if (c !== null) {
                shape(c, ['grid', 'pairs', 'residualM', ...('fit' in c ? ['fit'] : []), ...('gridArea' in c ? ['gridArea'] : []), ...('mapCrop' in c ? ['mapCrop'] : [])], 'image.calibration');
                need(!('fit' in c) || c.fit === 'straight', 'image.calibration');
                need(c.grid === 'lks92' && (c.residualM === null || within(c.residualM, 0, 1e6)) && Array.isArray(c.pairs) && c.pairs.length >= 2 && c.pairs.length <= 20, 'image.calibration');
                for (const x of c.pairs) { shape(x, ['x', 'y', 'e', 'n'], 'image.calibration'); need(Object.values(x).every(v => within(v, -1e7, 1e7)), 'image.calibration'); }
            }
            // Laukums, ārpus kura nerāda režģi, un laukums, ārpus kura nerāda karti.
            for (const key of ['gridArea', 'mapCrop']) if (c && key in c) { const a = c[key]; shape(a, ['x', 'y', 'w', 'h'], 'image.calibration'); need(within(a.x, 0, image.widthPx) && within(a.y, 0, image.heightPx) && within(a.w, 1, image.widthPx) && within(a.h, 1, image.heightPx), 'image.calibration'); }
            checkGrid(image.grid, 'image.grid', data.v);
            need(c !== null || image.grid.type === 'none', 'image.grid');
        }
        need(Array.isArray(data.points) && data.points.length <= 500, 'points');
        for (const p of data.points) { shape(p, ['name', 'symbol', 'x', 'y'], 'points'); need(text(p.name, 10) && text(p.symbol, 20) && p.symbol && within(p.x, 0, 1) && within(p.y, 0, 1), 'points'); }
        need(Array.isArray(data.routes) && data.routes.length <= 50 && data.routes.every(r => Array.isArray(r) && r.length <= 61 && r.every(at => Array.isArray(at) && at.length === 2 && at.every(v => within(v, 0, 1)))), 'routes');
        need(text(data.attribution, 300), 'attribution');
        if (hasLook(data)) checkLook(data.look, data.points.length, data.v);
        return data;
    }

    const mercator = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
    // Piecas zīmes aiz komata: 10 km platā kartē tas ir 10 cm, tāpēc noapaļošana nemaina ne koordinātu, ne leņķi.
    const short = v => Math.round(v * 1e5) / 1e5;
    function toFraction({ lat, lng }, b) {
        const top = mercator(b.north);
        return { x: short((lng - b.west) / (b.east - b.west)), y: short((top - mercator(lat)) / (top - mercator(b.south))) };
    }
    function fromFraction([x, y], b) {
        const top = mercator(b.north), m = top - y * (top - mercator(b.south));
        return { space: 'wgs84', lat: (Math.atan(Math.exp(m)) - Math.PI / 4) * 360 / Math.PI, lng: b.west + x * (b.east - b.west) };
    }

    // Pārbaudes punkti, izslēgtie punkti un robeža ir vadītāja darba dati, tāpēc nodod tikai to, no kā rodas kartes vieta.
    function calibrationOf({ georef, calibration: c }) {
        if (georef !== 'calibrated' && georef !== 'scaled') return null;
        const { grid, pairs, residualM, lines, fit, gridArea, mapCrop } = JSON.parse(JSON.stringify(c));
        return georef === 'scaled' ? { lines, ...(mapCrop && { mapCrop }) } : { grid, pairs, residualM, ...(fit && { fit }), ...(gridArea && { gridArea }), ...(mapCrop && { mapCrop }) };
    }

    // Vadītāja pusē no publicētās versijas: tikai atļautie lauki, katrs nosaukts. Koordinātas neraksta, tikai vietu kartē.
    // `show` aizstāj projekta `participantView`, jo gala izvēli vadītājs izdara RouteCards. `text` ir tieši tas, ko sūta un kam rēķina kontrolsummu.
    // `routeId`: kartītes maršruts. Tad citu grupu maršrutus dalībniekam nedod. Bez tā dod visus, kā agrāk izsniegtajos uzdevumos.
    // `answers`: koordinātu sistēma, kurā ir kartītes dotie un vērtētie skaitļi. MGRS ir tikai vadītāja kartes slānis,
    // tāpēc uzdevumā dalībnieks redz to režģi, kurā viņu vērtē. Bez šīs izvēles režģis paliek kā versijā (agrāk izdotiem uzdevumiem).
    function from(published, { show = {}, routeId = null, answers = null } = {}) {
        need(isObject(published) && published.schema === 'map.published' && [1, 2, 3, 4, 5, 6, 7, 8, 9].includes(published.v), 'published');
        const { snapshot: s } = published, view = { ...s.participantView, ...show }, { source } = s, online = source.kind === 'online';
        for (const key of ['points', 'names', 'route', 'grid']) need(typeof view[key] === 'boolean', 'show.' + key);
        // PDF failā var būt arī citas lapas, tāpēc oriģinālu dalībniekam nedod.
        if (source.kind === 'pdf') fail('participant-pdf');
        if (!s.points.length) fail('no-points');
        const routes = routeId === null ? s.routes : s.routes.filter(r => r.id === routeId);
        if (routeId !== null && !routes.length) fail('no-route', routeId);
        let place, bounds;
        if (online) {
            const lat = s.points.map(p => p.pos.lat), lng = s.points.map(p => p.pos.lng);
            const south = Math.min(...lat), north = Math.max(...lat), west = Math.min(...lng), east = Math.max(...lng);
            const up = Math.max((north - south) * .2, .005), side = Math.max((east - west) * .2, .009);
            // Robežas noapaļo uz āru līdz rupjam tīklam (ap 2 km): citādi no zināmas atkāpes varētu izrēķināt slēpto malējo punktu koordinātas.
            const out = (v, step, way) => short(Math[way](v / step) * step);
            bounds = { south: out(south - up, .02, 'floor'), west: out(west - side, .03, 'floor'), north: out(north + up, .02, 'ceil'), east: out(east + side, .03, 'ceil') };
            place = p => toFraction(p.pos, bounds);
        } else place = p => ({ x: short(p.pos.x / source.widthPx), y: short(p.pos.y / source.heightPx) });
        // Pēc vietas, nevis pēc maršruta: citādi slēpta maršruta secību varētu nolasīt no saraksta.
        const placed = view.points ? s.points.map(p => ({ id: p.id, name: view.names ? p.name : '', symbol: p.symbol, ...place(p) })).sort((a, b) => a.x - b.x || a.y - b.y) : [];
        const points = placed.map(({ id, ...p }) => p), look = s.look && points.length ? packLook(s.look, placed) : null;
        need(answers === null || answers === 'lks92', 'answers');
        const scaled = source.georef === 'scaled', grid = view.grid && source.georef !== 'none' && !scaled ? { ...s.grid, ...(answers && s.grid.type === 'mgrs' && { type: answers }) } : { type: 'none', ...(s.grid.simulation && { simulation: s.grid.simulation }) };
        const data = validate({
            schema: 'map.participant', v: scaled ? 5 : s.grid.simulation ? 4 : look?.scaleWithMap ? 3 : look ? 2 : 1, id: published.id,
            ...(online
                ? { online: { layerId: source.layerId, overlays: s.layers.filter(l => l.visible && l.id !== source.layerId).map(l => l.id), bounds, grid } }
                : { image: { assetId: source.assetId, sha256: source.sha256, widthPx: source.widthPx, heightPx: source.heightPx, calibration: calibrationOf(source), grid } }),
            points, routes: view.route ? routes.map(r => r.pointIds.map(id => { const { x, y } = place(s.points.find(p => p.id === id)); return [x, y]; })) : [],
            attribution: source.rights.attribution, ...(look && { look })
        });
        const text = JSON.stringify(data);
        if (online && text.length > MAX_TEXT) fail(look?.symbols.length && text.length - JSON.stringify(look.symbols).length <= MAX_TEXT ? 'look-too-large' : 'participant-too-large', String(text.length));
        return { data, text };
    }

    // Projekts atmiņā tieši dzinējam: createMap(el, { project, readOnly: true, assets }). To neglabā un nesūta.
    function toProject(data) {
        validate(data);
        const { online, image } = data, rights = { display: 'unknown', print: 'unknown', export: 'unknown', attribution: data.attribution };
        const place = at => online ? fromFraction(at, online.bounds) : { space: 'image', x: at[0] * image.widthPx, y: at[1] * image.heightPx };
        const role = { triangle: 'start', double: 'finish' }, at = new Map(), points = [];
        const add = (name, symbol, xy) => { const id = 'p-' + (points.length + 1); points.push({ id, name: name || NAMELESS, role: role[symbol] || 'control', symbol, legend: '', code: '', notes: '', pos: place(xy) }); at.set(xy.join(), id); return id; };
        for (const p of data.points) add(p.name, p.symbol, [p.x, p.y]);
        const routes = data.routes.map((r, i) => ({ id: 'r-' + (i + 1), name: 'Maršruts ' + (i + 1), pointIds: r.map(xy => at.get(xy.join()) || add('', 'circle', xy)) }));
        const grid = { ...(online || image).grid }, now = '2000-01-01T00:00:00.000Z';
        return {
            schema: 'map.project', v: data.look?.scaleAt ? 8 : data.v, id: data.id, name: 'Uzdevuma karte', status: 'active', revision: 1, created: now, updated: now, copiedFrom: null,
            source: online ? { kind: 'online', layerId: online.layerId, georef: 'georeferenced', rights } : { kind: 'image', assetId: image.assetId, sha256: image.sha256, fileName: 'karte', page: null, widthPx: image.widthPx, heightPx: image.heightPx, georef: data.v === 5 ? 'scaled' : image.calibration ? 'calibrated' : 'none', calibration: image.calibration, rights },
            grid, layers: online ? [online.layerId, ...online.overlays].map(id => ({ id, visible: true, opacity: 1 })) : [],
            points, groups: [], routes, view: null,
            participantView: { points: points.length > 0, names: true, route: routes.length > 0, grid: grid.type !== 'none', instruments: [] }, printProfiles: [], ...(hasLook(data) && { look: openLook(data.look) })
        };
    }

    const digest = async bytes => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
    // Kartes fails dalībniekam (attēla kartei). Tajā ir tikai `map.participant` un attēls.
    async function packFile(data, blob) {
        validate(data);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        if (!data.image || await digest(bytes) !== data.image.sha256) fail('file-damaged');
        let raw = '';
        for (let i = 0; i < bytes.length; i += 32768) raw += String.fromCharCode(...bytes.subarray(i, i + 32768));
        return new Blob([JSON.stringify({ schema: 'map.participant-file', v: 1, data, image: btoa(raw) })], { type: 'application/json' });
    }
    // `expectedId`: publicētās kartes id no uzdevuma, lai neatvērtu cita uzdevuma karti.
    async function openFile(source, expectedId = null) {
        if (source.size > FILE_LIMIT) fail('file-too-large');
        let file;
        try { file = JSON.parse(await source.text()); } catch { fail('not-map-file'); }
        if (file?.schema !== 'map.participant-file') fail('not-map-file');
        if (file.v !== 1) fail('newer', String(file.v));
        shape(file, ['schema', 'v', 'data', 'image'], 'file');
        const data = validate(file.data);
        if (expectedId && data.id !== expectedId) fail('wrong-map');
        let bytes;
        try { bytes = Uint8Array.from(atob(file.image), c => c.charCodeAt(0)); } catch { fail('file-damaged'); }
        if (!data.image || await digest(bytes) !== data.image.sha256) fail('file-damaged');
        const type = bytes[0] === 0x89 && bytes[1] === 0x50 ? 'image/png' : bytes[0] === 0xff && bytes[1] === 0xd8 ? 'image/jpeg' : bytes[0] === 0x52 && bytes[8] === 0x57 ? 'image/webp' : fail('file-damaged');
        return { data, blob: new Blob([bytes], { type }) };
    }
    // Avota zīmes visās kartēs, ekrānā un drukā: vienīgā vieta, kur tās nosaka. Logo un nosaukums lapas apakšā paliek vienmēr;
    // mazos uzrakstus pa karti varēs izslēgt ar abonementu Premium+ (docs/ACCOUNTS-LICENSING.md). Kamēr abonementu nav, tie ir visiem.
    const marks = ({ texts = true } = {}) => ({ brand: 'RouteMaster · RouteMap Studio · cadet.lv', brandTexts: texts, logo: 'routemap' });
    return { VERSION, MAX_TEXT, ParticipantMapError, marks, from, validate, toProject, packFile, openFile };
})();
if (typeof module !== 'undefined') module.exports = routeMapParticipant;
