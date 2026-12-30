// Kartes maršruta nodošana RouteCards (docs/ROUTEMAP-MODEL.md, 4. sadaļa). Bez DOM un glabātuves,
// tāpēc RouteCards var ielādēt tikai šo datni. Kļūdas teksts ir latviski un paredzēts lietotājam.
const routeMapHandoff = (() => {
    // RouteWrite neatver uzdevumu ar vairāk nekā 30 posmiem (validateStudentTask), lai gan serveris pieņem 60.
    const MAX_LEGS = 30, MAX_JSON = 1e6, DIGITS = [4, 6, 8, 10, 12];
    const FIELDS = ['from', 'to', 'angle', 'distance', 'legend', 'notes', 'mark'], MODES = ['grade', 'given', 'off'];
    // Teksts cilvēkam; `code` un `detail` paliek programmai un izstrādātājam.
    const MESSAGES = {
        invalid: 'Kartes dati ir bojāti vai nepilnīgi.',
        newer: 'Karte veidota jaunākā programmas versijā. Atjauno lapu un mēģini vēlreiz.',
        damaged: 'Šis kartes ieraksts ir bojāts, un to nevar atvērt.',
        missing: 'Karte šajā ierīcē nav atrasta.',
        exists: 'Karte ar šādu identifikatoru jau ir.',
        conflict: 'Karte pa šo laiku mainīta citā cilnē. Atver to vēlreiz, lai nepazaudētu jaunākās izmaiņas.',
        'storage-full': 'Ierīces krātuvē nepietiek vietas. Izmaiņas nav saglabātas.',
        'asset-store': 'Kartes failu šajā pārlūkā neizdevās saglabāt. Atver RouteMap parastā, nevis privātā logā un mēģini vēlreiz.',
        'many-points': 'Kartē būtu vairāk par 500 punktiem, tāpēc nekas nav pievienots.',
        'many-routes': 'Kartē būtu vairāk par 50 maršrutiem, tāpēc nekas nav pievienots.',
        'many-zones': 'Kartē būtu vairāk par 200 zonām, tāpēc nekas nav pievienots.',
        archived: 'Karte ir arhīvā. Vispirms atjauno to.',
        'not-archived': 'Dzēst var tikai arhivētu karti.',
        'has-versions': 'Kartei ir publicētas versijas, tāpēc to nevar dzēst.',
        unchanged: 'Kopš pēdējās publicētās versijas nekas nav mainīts.',
        'no-route': 'Maršruts kartē nav atrasts.',
        'short-route': 'Maršrutā vajag vismaz divus punktus.',
        'long-route': 'Kartītē var būt ne vairāk kā 30 posmu. Sadali maršrutu divās daļās.',
        uncalibrated: 'Karte nav kalibrēta, tāpēc leņķus un attālumus nevar aprēķināt.',
        'scale-only': 'Kartei ir tikai mērogs, tāpēc koordinātu un leņķu tai nav un kartīti izveidot nevar. Karti var drukāt un mērīt tajā attālumus. Kartītei piesaisti karti tiešsaistes kartei vai zināmām koordinātām.',
        'grid-mismatch': 'Kartes režģis nesakrīt ar aprēķina režģi.',
        'simulation-range': 'Kāds maršruta punkts ir ārpus simulētā režģa numuriem. Maini sākuma numurus režģa iestatījumos.',
        'not-map-file': 'Šis nav RouteMap kartes fails.',
        'file-damaged': 'Kartes fails ir bojāts vai nepilnīgs.',
        'file-too-large': 'Kartes fails ir par lielu.',
        'nothing-graded': 'Izvēlies vismaz vienu vērtējamu lauku.'
    };
    class MapError extends Error {
        constructor(code, detail = '') { super(MESSAGES[code] || MESSAGES.invalid); this.code = code; this.detail = detail; }
    }
    const fail = (code, detail) => { throw new MapError(code, detail); };
    const need = (ok, detail) => { if (!ok) fail('invalid', detail); };
    const copy = value => JSON.parse(JSON.stringify(value));
    const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
    const isId = v => typeof v === 'string' && /^[\w-]{1,100}$/.test(v) && v !== '__proto__';
    const text = (v, max) => typeof v === 'string' && v.length <= max;
    const count = v => Number.isSafeInteger(v) && v >= 1;
    const within = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
    const time = v => text(v, 40) && Number.isFinite(Date.parse(v));
    const sha = v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
    // Viena `v` nozīmē vienu lauku kopu: nezināms lauks ir kļūda, nevis klusi pazaudēti dati.
    function shape(value, keys, at) {
        need(isObject(value), at);
        for (const key of Object.keys(value)) need(keys.includes(key), at + '.' + key);
        for (const key of keys) need(key in value, at + '.' + key);
    }
    // Simulētais mācību režģis: īsta `realScale` karte ar `scale` numuriem. Reizinātāju vienmēr rēķina no abiem mērogiem.
    // `anchor` ir īstais LKS-92 krustpunkts, `as` ir tā simulētie numuri; `stepM` ir īstais solis (null, ja režģi nezīmē).
    // Ja īstais solis nav veselos metros (1:7 333 kā 1:25 000), līnijas skaita no `anchor`, tāpēc tam pietiek ar veselu metru.
    function checkSimulation(s, stepM, at) {
        shape(s, ['realScale', 'scale', 'anchor', 'as'], at);
        need(count(s.realScale) && count(s.scale) && s.scale > s.realScale && s.scale <= 1e6, at + '.scale');
        for (const key of ['anchor', 'as']) { shape(s[key], ['e', 'n'], at + '.' + key); need(['e', 'n'].every(k => Number.isSafeInteger(s[key][k]) && within(s[key][k], 0, 999999)), at + '.' + key); }
        if (stepM === null) return;
        const step = stepM * s.scale / s.realScale, on = (v, by) => Math.abs(v / by - Math.round(v / by)) < 1e-9;
        need(Math.abs(step - Math.round(step)) < 1e-9 && ['e', 'n'].every(k => (!Number.isInteger(stepM) || on(s.anchor[k], stepM)) && on(s.as[k], step)), at + '.stepM');
    }
    function list(value, max, at) {
        need(Array.isArray(value) && value.length <= max, at);
        const ids = new Set();
        value.forEach((item, i) => { need(isObject(item) && isId(item.id) && !ids.has(item.id), at + '[' + i + '].id'); ids.add(item.id); });
        return ids;
    }
    function parse(raw) {
        need(typeof raw === 'string' && raw.length <= MAX_JSON, 'json');
        try {
            return JSON.parse(raw, (key, value) => { if (['__proto__', 'constructor', 'prototype'].includes(key)) throw Error(); return value; });
        } catch { fail('invalid', 'json'); }
    }

    function check(x) {
        shape(x, ['schema', 'version', 'kind', 'payload'], 'handoff');
        need(x.schema === 'route-exchange' && x.kind === 'map.route', 'schema');
        if (x.version !== 1) fail('newer', String(x.version));
        const p = x.payload;
        shape(p, ['title', 'map', 'calc', 'fields', 'pointNames', 'planar', 'exact', 'legs'], 'payload');
        need(text(p.title, 120) && p.title.trim(), 'title');
        shape(p.map, ['projectId', 'projectRevision', 'routeId', 'publishedMapId'], 'map');
        need(isId(p.map.projectId) && isId(p.map.routeId) && count(p.map.projectRevision) && (p.map.publishedMapId === null || isId(p.map.publishedMapId)), 'map');
        shape(p.calc, ['engine', 'grid', 'angleFrom', 'distance', 'digits', 'coordinateRounding', 'angleStepDeg', 'distanceStepM', 'printScale', ...(p.calc?.grid === 'simulated' ? ['simulation'] : [])], 'calc');
        need(text(p.calc.engine, 60) && p.calc.engine && ['lks92', 'mgrs', 'simulated'].includes(p.calc.grid) && p.calc.angleFrom === 'gridNorth' && p.calc.distance === 'gridPlane'
            && DIGITS.includes(p.calc.digits) && p.calc.coordinateRounding === 'truncate' && p.calc.angleStepDeg > 0 && p.calc.distanceStepM > 0 && count(p.calc.printScale), 'calc');
        // Simulētā kartītē visi skaitļi (cipari, planar, exact, posmi) ir simulētie; īstos nesūta.
        if (p.calc.grid === 'simulated') { checkSimulation(p.calc.simulation, null, 'calc.simulation'); need(p.calc.printScale === p.calc.simulation.scale, 'calc.printScale'); }
        shape(p.fields, FIELDS, 'fields');
        need(FIELDS.every(k => MODES.includes(p.fields[k])), 'fields');
        if (!FIELDS.some(k => p.fields[k] === 'grade')) fail('nothing-graded');
        need(Array.isArray(p.legs) && p.legs.length >= 1, 'legs');
        if (p.legs.length > MAX_LEGS) fail('long-route', String(p.legs.length));
        need(Array.isArray(p.pointNames) && p.pointNames.length === p.legs.length + 1 && p.pointNames.every(n => text(n, 10) && n.trim() && !/[,;\r\n]/.test(n)), 'pointNames');
        need(Array.isArray(p.planar) && p.planar.length === p.legs.length + 1 && p.planar.every(q => isObject(q) && isId(q.id) && Number.isFinite(q.e) && Number.isFinite(q.n)), 'planar');
        // Dzinēja nenoapaļotie posmi: atbilde ir noapaļota, bet sākotnējā precizitāte nepazūd.
        need(Array.isArray(p.exact) && p.exact.length === p.legs.length, 'exact');
        p.exact.forEach((x, i) => { shape(x, ['angle', 'distance'], 'exact[' + i + ']'); need(within(x.angle, 0, 360) && within(x.distance, 0, 1e6), 'exact[' + i + ']'); });
        const coordinate = new RegExp('^\\d{' + p.calc.digits + '}$');
        p.legs.forEach((leg, i) => {
            const at = 'legs[' + i + ']';
            shape(leg, ['fromPoint', 'toPoint', ...FIELDS], at);
            need(leg.fromPoint === p.planar[i].id && leg.toPoint === p.planar[i + 1].id, at);
            need(coordinate.test(leg.from) && coordinate.test(leg.to), at + '.from');
            need(/^\d+(\.\d+)?$/.test(leg.angle) && +leg.angle < 360, at + '.angle');
            need(/^\d+(\.\d+)?$/.test(leg.distance), at + '.distance');
            need(text(leg.legend, 120) && text(leg.notes, 200) && text(leg.mark, 20), at + '.legend');
        });
        return x;
    }
    // Aploksne → lauki jaunai RouteCards kartītei. Ierakstu, pielaides un publicēšanu veido RouteCards.
    function toCard(handoff) {
        const { payload: p } = check(handoff);
        return {
            title: p.title,
            refs: p.legs.map(leg => ({ ...Object.fromEntries(FIELDS.map(k => [k, p.fields[k] === 'off' ? '' : leg[k]])), over: {} })),
            given: Object.fromEntries(FIELDS.map(k => [k, p.fields[k] === 'given'])),
            cfg: { coordDigits: p.calc.digits, scale: p.calc.printScale, ptMode: 'custom', ptCustom: p.pointNames.join(',') },
            // Pie ieraksta, nevis posmos: posmi ietilpst vērtēšanas redakcijā un aiziet serverim.
            mapLink: { ...p.map, calc: { ...p.calc, exact: { points: p.planar.map(({ e, n }) => ({ e, n })), legs: copy(p.exact) } } }
        };
    }
    return { check, toCard, FIELDS, MODES, kit: { MapError, fail, need, copy, isObject, isId, text, count, within, time, sha, shape, list, parse, checkSimulation, MAX_LEGS, MAX_JSON, DIGITS } };
})();
if (typeof module !== 'undefined') module.exports = routeMapHandoff;
