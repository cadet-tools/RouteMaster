// RouteGo datu modelis (docs/ROUTE-DATA-CONTRACTS.md, 2. sadaļa): distance, izdotā versija, dalībnieka uzdevums, atzīmes un vērtējums.
// Bez DOM un glabātuves, tāpēc to pašu kodu lieto RouteGo, dalībnieka lapa, RouteMaster un Node testi.
// Pārņemts no MISIJA v47 (`d0d0b34`): handleKp, registerKp, nextKP, kpCode, score, offlineCheck un GPS nosacījumi, pārrakstīti uz pieturām.
const routeGoModel = (() => {
    const VERSION = 2, MAX_STOPS = 100, MAX_EVENTS = 200;
    // Bez viegli sajaucamām zīmēm, kā pārējos Route kodos.
    const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const MODES = ['order', 'free', 'score'], CHECKS = ['qr', 'gps', 'any'], ROLES = ['start', 'control', 'finish'], METHODS = ['qr', 'code', 'gps', 'button'];
    const TOOLS = ['compass', 'coordinateScale', 'ruler', 'protractor'];
    // Saglabātā vai uzdevumā izlaista lauka nozīme. Šīs vērtības nemaina nekad, citādi mainītos jau izdotas distances.
    const BASE = {
        mode: 'order', check: 'qr', radiusM: 30, accuracyM: 35, durationMin: 60, limitMin: 0, penalty: 1, dqMin: 0, who: 'person',
        startBy: 'button', finishBy: 'code', map: 'paper', tools: [], showNames: true, showLegend: true, showRoute: true, showPosition: false,
        codeOk: true, wrongOrder: 'block', orderPenalty: 0, earlyFinish: true, attempts: 0, openFrom: 0, openTo: 0, graceMin: 0, penaltyEach: 1, missPenalty: 0, dqMissing: 0,
        showPoints: true, showClock: true, showResult: 'full', rank: 'points'
    };
    // `v` 2 (kopīgs ar RoutePlay, docs/ROUTE-DATA-CONTRACTS.md): lauks, ko raksta tikai tad, ja vadītājs to lieto. Bez tā ieraksts paliek `v` 1 un
    // tieši tāds pats kā agrāk; iepriekšējā programma jauno godīgi atpazīst kā jaunāku. Arī šo vērtību nemaina nekad.
    const BASE2 = { autoGps: false };
    Object.assign(BASE, BASE2);
    // Jaunas distances sākuma vērtības (īpašnieka lēmums 2026-12-28): 30 m, 15 m, 1 punkts minūtē. Vadītājs maina katrai distancei.
    const DEFAULTS = { ...BASE, accuracyM: 15 };
    const STOP = { check: '', radiusM: 0, must: false };
    const MESSAGES = {
        invalid: ['Distances dati ir bojāti vai nepilnīgi.', 'The course data is damaged or incomplete.'],
        newer: ['Distance veidota jaunākā programmas versijā. Atjauno lapu un mēģini vēlreiz.', 'The course was made in a newer version. Reload the page and try again.'],
        missing: ['Distance šajā ierīcē nav atrasta.', 'The course was not found on this device.'],
        conflict: ['Distance pa šo laiku mainīta citā cilnē. Atver to vēlreiz.', 'The course was changed in another tab. Open it again.'],
        'storage-full': ['Ierīces krātuvē nepietiek vietas. Izmaiņas nav saglabātas.', 'Not enough storage on this device. The changes were not saved.'],
        'no-route': ['Kartē vēl nav maršruta. Izveido to RouteMap Studio.', 'The map has no route yet. Create one in RouteMap Studio.'],
        'no-map': ['Distances karte šajā ierīcē nav atrasta. Sinhronizē datus vai izvēlies karti vēlreiz.', 'The map of this course is not on this device. Sync the data or choose the map again.'],
        'few-stops': ['Distancei vajag startu, finišu un vismaz vienu kontrolpunktu.', 'A course needs a start, a finish and at least one control.'],
        'many-stops': ['Distancē var būt ne vairāk kā 100 pieturu.', 'A course can have at most 100 stops.'],
        'lost-points': ['Dažu kontrolpunktu jaunajā kartes versijā vairs nav. Izņem šīs pieturas vai atjauno punktus Studio.', 'Some controls are no longer in the new map version. Remove these stops or restore the points in Studio.'],
        'gps-map': ['GPS atzīmēm vajag karti ar īstu ģeogrāfisko piesaisti. Kalibrē karti RouteMap Studio vai izvēlies QR kodus.', 'GPS marking needs a map tied to real places. Calibrate it in RouteMap Studio or use QR codes.'],
        limit: ['Atļautajam laikam jābūt vismaz tikpat garam kā paredzētajam.', 'The allowed time must be at least as long as the planned time.'],
        window: ['Starta beigām jābūt pēc starta sākuma un vēl nākotnē.', 'The end of the start window must be after its beginning and still ahead.'],
        'dq-missing': ['Diskvalifikācijai norādīts vairāk trūkstošu KP, nekā distancē ir.', 'Disqualification asks for more missing controls than the course has.'],
        published: ['Izdota versija nemainās. Izdod jaunu.', 'An issued version does not change. Issue a new one.'],
        'has-results': ['Distancei ir saņemti rezultāti, tāpēc to nevar dzēst. Arhivē to.', 'The course has results, so it cannot be deleted. Archive it.']
    };
    class GoError extends Error {
        constructor(code, detail = '') { super((MESSAGES[code] || MESSAGES.invalid)[0]); this.code = code; this.detail = detail; }
    }
    const fail = (code, detail) => { throw new GoError(code, detail); };
    const need = (ok, detail) => { if (!ok) fail('invalid', detail); };
    const explain = (error, en = false) => error?.code && MESSAGES[error.code] ? MESSAGES[error.code][en ? 1 : 0] : error?.message || MESSAGES.invalid[en ? 1 : 0];
    const copy = value => JSON.parse(JSON.stringify(value));
    const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
    const isId = v => typeof v === 'string' && /^[\w-]{1,100}$/.test(v) && v !== '__proto__';
    const text = (v, max) => typeof v === 'string' && v.length <= max;
    const whole = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
    const within = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
    // Viena `v` ir viena lauku kopa: nezināms lauks ir kļūda, nevis klusi pazaudēti dati.
    function shape(value, keys, at, optional = []) {
        need(isObject(value), at);
        for (const key of Object.keys(value)) if (!keys.includes(key) && !optional.includes(key)) throw Object.assign(new GoError('invalid', at + '.' + key), { unknown: true });
        for (const key of keys) need(key in value, at + '.' + key);
    }
    function version(value, schema) {
        need(isObject(value) && value.schema === schema && whole(value.v, 1, 1e6), 'schema');
        if (value.v > VERSION) fail('newer', String(value.v));
    }
    // Citi `v` 2 lauki pieder jaunākai programmai (RoutePlay): ieraksts nav bojāts, tikai šeit vēl nav lasāms.
    const honest = check => x => { const v = x?.v; try { return check(x); } catch (e) { if (e.unknown && v > 1) fail('newer', e.detail); throw e; } };
    const isNew = rules => Object.keys(BASE2).some(k => rules[k] !== BASE2[k]);
    const strip = rules => Object.fromEntries(Object.entries(rules).filter(([k]) => !(k in BASE2)));
    // Glabāšanai: bez jaunajiem laukiem ieraksts ir tāds pats kā iepriekšējā versijā.
    function seal(x) {
        if (x.schema === 'go.issue') return { ...x, v: isNew(x.course.rules) ? 2 : 1, course: seal(x.course), task: sealTask(x.task) };
        if (x.schema === 'go.results') return { ...x, v: x.results.some(r => [r.result, ...r.other.map(o => o.result)].some(y => y.v > 1)) ? 2 : 1 };
        if (x.schema === 'go.task') return sealTask(x);
        if (x.schema !== 'go.course' && x.schema !== 'go.preset') return x;
        return isNew(x.rules) ? { ...x, v: 2 } : { ...x, v: 1, rules: strip(x.rules) };
    }
    const sealTask = t => isNew(t.r) ? { ...t, v: 2 } : { ...t, v: 1, r: strip(t.r) };
    const random = n => [...crypto.getRandomValues(new Uint8Array(n))];
    const newId = kind => kind + '-' + random(10).map(b => b.toString(16).padStart(2, '0')).join('');
    const newCode = n => random(n).map(b => ALPHABET[b % ALPHABET.length]).join('');
    // Zīmes kods pie KP: garš QR kodam un īss rakstīšanai, ja kods nav nolasāms. Paliek tas pats visās distances versijās.
    const newSecret = () => ({ token: newCode(14), code: newCode(6) });

    // ---- Distance
    const RULES = Object.keys(DEFAULTS);
    function checkRules(r, at = 'rules') {
        shape(r, RULES, at);
        need(MODES.includes(r.mode) && CHECKS.includes(r.check) && ['person', 'team'].includes(r.who) && ['button', 'code'].includes(r.startBy) && ['button', 'code'].includes(r.finishBy) && ['paper', 'digital', 'none'].includes(r.map), at);
        need(['block', 'penalty'].includes(r.wrongOrder) && ['full', 'time', 'none'].includes(r.showResult) && ['points', 'controls'].includes(r.rank), at);
        need(whole(r.orderPenalty, 0, 1000) && whole(r.missPenalty, 0, 1000) && whole(r.graceMin, 0, 2880) && whole(r.penaltyEach, 1, 1440) && whole(r.dqMissing, 0, MAX_STOPS) && whole(r.attempts, 0, 20) && whole(r.openFrom, 0, 1e14) && whole(r.openTo, 0, 1e14), at);
        need(within(r.radiusM, 5, 500) && within(r.accuracyM, 5, 500) && whole(r.durationMin, 1, 2880) && whole(r.limitMin, 0, 2880) && whole(r.dqMin, 0, 2880) && whole(r.penalty, 0, 1000), at);
        need(Array.isArray(r.tools) && r.tools.length <= TOOLS.length && r.tools.every((x, i) => TOOLS.includes(x) && r.tools.indexOf(x) === i), at + '.tools');
        for (const key of ['showNames', 'showLegend', 'showRoute', 'showPosition', 'codeOk', 'earlyFinish', 'showPoints', 'showClock', 'autoGps']) need(typeof r[key] === 'boolean', at + '.' + key);
    }
    function checkStops(stops) {
        need(Array.isArray(stops) && stops.length <= MAX_STOPS, 'stops');
        const ids = new Set();
        for (const s of stops) {
            shape(s, ['stopId', 'pointId', 'role', 'points', 'note', 'action', ...Object.keys(STOP)], 'stops');
            need((s.check === '' || CHECKS.includes(s.check)) && (s.radiusM === 0 || within(s.radiusM, 5, 500)) && typeof s.must === 'boolean', 'stops');
            need(isId(s.stopId) && !ids.has(s.stopId) && isId(s.pointId) && ROLES.includes(s.role) && whole(s.points, 0, 1000) && text(s.note, 200), 'stops');
            // `action` ir sagatavota atsauce uz RouteAction uzdevumu; pašlaik vienmēr null.
            need(s.action === null || isObject(s.action) && isId(s.action.id) && whole(s.action.revision, 1, 1e9), 'stops.action');
            ids.add(s.stopId);
        }
        need(stops.every((s, i) => s.role === (i === 0 ? 'start' : i === stops.length - 1 ? 'finish' : 'control')), 'stops.role');
    }
    function checkSecrets(secrets, stops) {
        need(isObject(secrets), 'secrets');
        for (const [id, s] of Object.entries(secrets)) { need(isId(id), 'secrets'); shape(s, ['token', 'code'], 'secrets'); need(/^[A-Z2-9]{14}$/.test(s.token) && /^[A-Z2-9]{6}$/.test(s.code), 'secrets'); }
        need(stops.every(s => Object.hasOwn(secrets, s.pointId)), 'secrets');
    }
    function checkMap(m) {
        shape(m, ['projectId', 'publishedMapId', 'routeId'], 'map');
        need(isId(m.projectId) && isId(m.publishedMapId) && isId(m.routeId), 'map');
    }
    function validateCourse(c) {
        version(c, 'go.course');
        shape(c, ['schema', 'v', 'id', 'name', 'note', 'status', 'revision', 'created', 'updated', 'copiedFrom', 'map', 'rules', 'stops', 'secrets'], 'course');
        need(isId(c.id) && text(c.name, 120) && c.name.trim() && text(c.note, 1000) && ['active', 'archived'].includes(c.status) && whole(c.revision, 1, 1e9), 'course');
        need(Number.isFinite(Date.parse(c.created)) && Number.isFinite(Date.parse(c.updated)) && (c.copiedFrom === null || isId(c.copiedFrom)), 'course');
        need(isObject(c.rules) && Array.isArray(c.stops) && c.stops.every(isObject), 'course');
        c.rules = { ...BASE, ...c.rules }; c.stops = c.stops.map(s => ({ ...STOP, ...s }));
        checkMap(c.map); checkRules(c.rules); checkStops(c.stops); checkSecrets(c.secrets, c.stops);
        c.v = isNew(c.rules) ? 2 : 1;
        return c;
    }
    // Pieturas no Studio maršruta. Pirmais un pēdējais punkts ir starts un finišs; tas pats KP drīkst būt vairākas pieturas.
    function stopsFromRoute(snapshot, routeId) {
        const route = snapshot.routes.find(r => r.id === routeId);
        if (!route || route.pointIds.length < 3) fail(route ? 'few-stops' : 'no-route');
        if (route.pointIds.length > MAX_STOPS) fail('many-stops');
        return route.pointIds.map((pointId, i, all) => ({ stopId: 's' + (i + 1), pointId, role: i === 0 ? 'start' : i === all.length - 1 ? 'finish' : 'control', points: i === 0 || i === all.length - 1 ? 0 : 1, note: '', action: null, ...STOP }));
    }
    // Pieturai var būt savs atzīmēšanās veids un rādiuss; tukšs nozīmē distances kopējo.
    const checkOf = (rules, stop) => stop.check || rules.check, radiusOf = (rules, stop) => stop.radiusM || rules.radiusM;
    const usesGps = course => course.stops.some(s => checkOf(course.rules, s) !== 'qr');
    const nextStopId = stops => 's' + (Math.max(0, ...stops.map(s => +/^s(\d+)$/.exec(s.stopId)?.[1] || 0)) + 1);
    // Katram izmantotajam KP ir kods; jau izdrukātos nemaina un neizdzēš.
    function withSecrets(course) {
        for (const s of course.stops) course.secrets[s.pointId] ||= newSecret();
        return course;
    }
    function newCourse({ id = newId('go'), name, published, routeId, now, rules = {} }) {
        const stops = stopsFromRoute(published.snapshot, routeId);
        return validateCourse(withSecrets({ schema: 'go.course', v: VERSION, id, name: name.trim(), note: '', status: 'active', revision: 1, created: now, updated: now, copiedFrom: null,
            map: { projectId: published.projectId, publishedMapId: published.id, routeId }, rules: { ...copy(DEFAULTS), ...rules }, stops, secrets: {} }));
    }
    const lostStops = (course, snapshot) => course.stops.filter(s => !snapshot.points.some(p => p.id === s.pointId));
    // Pirmā pietura ir starts, pēdējā finišs; pārējās kontrolpunkti. Pēc secības maiņas lomas vienmēr izriet no vietas.
    const setRoles = stops => stops.map((s, i) => {
        const role = i === 0 ? 'start' : i === stops.length - 1 ? 'finish' : 'control';
        return { ...s, role, points: role === 'control' ? s.role === 'control' ? s.points : s.points || 1 : 0 };
    });
    // Jauna kartes versija. `resync` paņem secību no Studio maršruta, bet pazīstamām pieturām patur punktus un piezīmes.
    function useMap(course, published, routeId, resync) {
        const out = copy(course), rest = copy(course.stops);
        out.map = { projectId: published.projectId, publishedMapId: published.id, routeId };
        if (resync) out.stops = setRoles(stopsFromRoute(published.snapshot, routeId).map(s => {
            const i = rest.findIndex(x => x.pointId === s.pointId), known = i < 0 ? null : rest.splice(i, 1)[0];
            return { ...s, stopId: known?.stopId || '', ...(known && { role: known.role, points: known.points, note: known.note, action: known.action, check: known.check, radiusM: known.radiusM, must: known.must }) };
        })).map((s, i, all) => { if (!s.stopId) s.stopId = nextStopId([...course.stops, ...all]); return s; });
        return withSecrets(out);
    }
    // Kas traucē izdot. Tukšs saraksts nozīmē, ka distance ir gatava.
    function problems(course, snapshot) {
        const out = [], { stops, rules } = course;
        if (!snapshot) return ['no-map'];
        if (stops.length < 3) out.push('few-stops');
        if (lostStops(course, snapshot).length) out.push('lost-points');
        if ((usesGps(course) || rules.showPosition) && !['georeferenced', 'calibrated'].includes(snapshot.source.georef)) out.push('gps-map');
        if (rules.limitMin && rules.limitMin < rules.durationMin) out.push('limit');
        if (rules.openTo && (rules.openTo <= rules.openFrom || rules.openTo <= Date.now())) out.push('window');
        if (rules.dqMissing > stops.filter(s => s.role === 'control').length) out.push('dq-missing');
        return out;
    }
    // Tikai distances punkti un tās secība: pārējie kartes punkti dalībniekam nav jāredz.
    function courseMap(published, course) {
        const ids = new Set(course.stops.map(s => s.pointId)), out = copy(published), s = out.snapshot;
        s.points = s.points.filter(p => ids.has(p.id));
        s.groups = [];
        s.routes = [{ id: 'go', name: course.name.slice(0, 120), pointIds: course.stops.map(x => x.pointId) }];
        if (s.look) for (const id of Object.keys(s.look.points)) if (!ids.has(id)) delete s.look.points[id];
        return out;
    }

    // ---- Kodi pie KP
    const encoder = new TextEncoder(), b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    // Dalībnieka uzdevumā ir tikai kodu nospiedumi. Īso kodu nospiedums ir lēns, lai tos nevarētu ātri izmēģināt.
    const tokenHash = async (courseId, token) => b64((await crypto.subtle.digest('SHA-256', encoder.encode('route-go|' + courseId + '|' + token))).slice(0, 9));
    async function codeHash(courseId, code) {
        const key = await crypto.subtle.importKey('raw', encoder.encode(code), 'PBKDF2', false, ['deriveBits']);
        return b64((await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode('route-go|' + courseId), iterations: 150000 }, key, 256)).slice(0, 9));
    }
    const signText = (base, courseId, token) => base + '#kp=' + courseId + '.' + token;
    // No QR nolasa tikai kodu; svešu adresi nekad neatver.
    function readSign(value) {
        const m = /(?:^|#)kp=([\w-]{1,100})\.([A-Z2-9]{14})$/.exec(String(value || '').trim());
        return m ? { courseId: m[1], token: m[2] } : null;
    }
    const cleanCode = value => String(value || '').toUpperCase().replace(/[\s-]/g, '');

    // ---- Dalībnieka uzdevums: tikai nosaukti lauki. Kodu, piezīmju, marķējuma dabā un kartes identifikatoru te nav.
    async function buildTask({ issue, snapshot, places = null, map = null }) {
        const { course } = issue, r = course.rules, ids = [...new Set(course.stops.map(s => s.pointId))];
        const points = await Promise.all(ids.map(async id => {
            const p = snapshot.points.find(x => x.id === id), secret = course.secrets[id], gps = course.stops.some(s => s.pointId === id && checkOf(r, s) !== 'qr'), at = gps ? places?.[id] : null;
            if (!p) fail('lost-points');
            if (gps && !(within(at?.lat, -90, 90) && within(at?.lng, -180, 180))) fail('gps-map');
            return { n: r.showNames ? p.name : '', l: r.showLegend ? p.legend : '', q: await tokenHash(course.id, secret.token), c: await codeHash(course.id, secret.code), ...(gps && { g: [+at.lat.toFixed(6), +at.lng.toFixed(6)] }) };
        }));
        const { tools, showNames, showLegend, showRoute, showPoints, rank, ...rules } = r;
        return checkTask({ schema: 'go.task', v: VERSION, id: issue.id, cid: course.id, n: course.name, d: course.note, r: rules, p: points,
            s: course.stops.map(s => [s.stopId, ids.indexOf(s.pointId), ROLES.indexOf(s.role), s.points, s.check, s.radiusM, +s.must]), ek: issue.keys.encPub, ...(issue.inbox && { ib: issue.inbox }), ...(map && { mp: { ...map, t: tools } }) });
    }
    // Izvietotāja pakete: KP apraksts, vadītāja piezīmes un marķējums dabā, bet ne atbildes vai kodu teksts. To dod tikai izvietotājam.
    async function buildPlacing({ issue, snapshot, map = null }) {
        const { course } = issue, ids = [...new Set(course.stops.map(s => s.pointId))];
        return checkPlacing({ schema: 'go.place', v: 1, id: issue.id, cid: course.id, n: course.name, ek: issue.keys.encPub, ...(issue.inbox && { ib: issue.inbox }), ...(map && { mp: map }),
            p: await Promise.all(ids.map(async id => {
                const p = snapshot.points.find(x => x.id === id) || fail('lost-points');
                return { id, n: p.name, l: p.legend, c: p.code.slice(0, 120), d: [p.notes, ...course.stops.filter(s => s.pointId === id).map(s => s.note)].filter(Boolean).join('\n').slice(0, 500), q: await tokenHash(course.id, course.secrets[id].token) };
            })) });
    }
    function checkPlacing(x) {
        version(x, 'go.place');
        shape(x, ['schema', 'v', 'id', 'cid', 'n', 'ek', 'p'], 'place', ['ib', 'mp']);
        need(isId(x.id) && isId(x.cid) && text(x.n, 120) && /^[\w-]{80,100}$/.test(x.ek) && (!('ib' in x) || /^[a-f0-9]{20}$/.test(x.ib)), 'place');
        need(Array.isArray(x.p) && x.p.length >= 1 && x.p.length <= MAX_STOPS && x.p.every(p => isObject(p) && isId(p.id) && text(p.n, 10) && text(p.l, 120) && text(p.c, 120) && text(p.d, 500) && /^[\w-]{12}$/.test(p.q)), 'place.p');
        return x;
    }
    function validatePlaced(x) {
        version(x, 'go.placed');
        shape(x, ['schema', 'v', 'task', 'courseId', 'placed'], 'placed');
        need(isId(x.task) && isId(x.courseId) && isObject(x.placed) && Object.entries(x.placed).length <= MAX_STOPS && Object.entries(x.placed).every(([id, p]) => isId(id) && whole(p?.at, 1, 1e14) && typeof p.checked === 'boolean'), 'placed');
        return x;
    }
    const TASK_RULES = RULES.filter(k => !['tools', 'showNames', 'showLegend', 'showRoute', 'showPoints', 'rank'].includes(k)), TASK_BASE = Object.fromEntries(TASK_RULES.map(k => [k, BASE[k]]));
    // Saitē un QR ir tikai tas, kas atšķiras no `BASE`; `checkTask` pārējo ieliek atpakaļ.
    const compactTask = t => ({ ...sealTask(t), r: Object.fromEntries(Object.entries(t.r).filter(([k, v]) => v !== BASE[k])), s: t.s.map(s => s[4] || s[5] || s[6] ? s : s.slice(0, 4)) });
    const taskCheck = (t, s) => s[4] || t.r.check, taskGps = t => t.s.some(s => taskCheck(t, s) !== 'qr');
    function checkTask(t) {
        version(t, 'go.task');
        shape(t, ['schema', 'v', 'id', 'cid', 'n', 'd', 'r', 'p', 's', 'ek'], 'task', ['ib', 'mp']);
        need(isId(t.id) && isId(t.cid) && text(t.n, 120) && t.n && text(t.d, 1000) && /^[\w-]{80,100}$/.test(t.ek), 'task');
        need(isObject(t.r) && Array.isArray(t.s) && t.s.every(Array.isArray), 'task');
        t.r = { ...TASK_BASE, ...t.r }; t.s = t.s.map(s => s.length === 4 ? [...s, '', 0, 0] : s);
        shape(t.r, TASK_RULES, 'task.r');
        checkRules({ ...BASE, ...t.r }, 'task.r');
        need(Array.isArray(t.p) && t.p.length >= 1 && t.p.length <= MAX_STOPS && Array.isArray(t.s) && t.s.length >= 3 && t.s.length <= MAX_STOPS, 'task.s');
        t.p.forEach((p, i) => {
            shape(p, ['n', 'l', 'q', 'c'], 'task.p', ['g']);
            need(text(p.n, 10) && text(p.l, 120) && /^[\w-]{12}$/.test(p.q) && /^[\w-]{12}$/.test(p.c), 'task.p');
            need(!t.s.some(s => s[1] === i && taskCheck(t, s) !== 'qr') ? !('g' in p) : Array.isArray(p.g) && p.g.length === 2 && within(p.g[0], -90, 90) && within(p.g[1], -180, 180), 'task.p.g');
        });
        const ids = new Set();
        t.s.forEach((s, i) => { need(Array.isArray(s) && s.length === 7 && isId(s[0]) && !ids.has(s[0]) && whole(s[1], 0, t.p.length - 1) && s[2] === (i === 0 ? 0 : i === t.s.length - 1 ? 2 : 1) && whole(s[3], 0, 1000) && (s[4] === '' || CHECKS.includes(s[4])) && (s[5] === 0 || within(s[5], 5, 500)) && [0, 1].includes(s[6]), 'task.s'); ids.add(s[0]); });
        need(!('ib' in t) || /^[a-f0-9]{20}$/.test(t.ib), 'task.ib');
        need(!('mp' in t) || isObject(t.mp) && text(t.mp.id, 100) && /^[a-f0-9]{64}$/.test(t.mp.h) && Array.isArray(t.mp.t) && t.mp.t.every(x => TOOLS.includes(x)), 'task.mp');
        t.v = isNew(t.r) ? 2 : 1;
        return t;
    }
    const stopName = (task, index) => { const [, point, role] = task.s[index]; return task.p[point].n || (role === 0 ? 'S' : role === 2 ? 'F' : 'KP' + index); };

    // ---- Izpilde. `run` ir ierīcē saglabātais mēģinājums; `mark` neko nesaglabā, tikai pasaka, kas notika.
    const newRun = (task, who, now) => ({ schema: 'go.run', v: 1, task: task.id, attempt: newId('try'), pid: newCode(5), name: who.name.trim().slice(0, 60), members: (who.members || []).map(x => x.trim().slice(0, 60)).filter(Boolean).slice(0, 20),
        started: 0, finishSec: null, status: 'ready', visits: [], events: [], created: now, sent: null });
    const seconds = (run, now) => Math.max(0, Math.round((now - run.started) / 1000));
    const visited = run => new Set(run.visits.map(v => v.stopId));
    // Nākamā pietura noteiktā secībā; brīvā secībā tādas nav.
    function nextIndex(task, run) {
        if (task.r.mode !== 'order') return -1;
        const seen = visited(run);
        return task.s.findIndex(s => !seen.has(s[0]));
    }
    const missing = (task, run) => { const seen = visited(run); return task.s.map((s, i) => i).filter(i => task.s[i][2] === 1 && !seen.has(task.s[i][0])); };
    // Kas noteikti vajadzīgs: rogainingā tikai obligātie, citos veidos visi.
    const required = (task, run) => missing(task, run).filter(i => task.r.mode !== 'score' || task.s[i][6]);
    function log(run, now, k, point) { if (run.events.length < MAX_EVENTS) run.events.push({ t: run.started ? seconds(run, now) : 0, k, ...(point >= 0 && { p: point }) }); }
    /**
     * Atzīme punktā `point` (indekss `task.p`). Atbilde: { ok, code, index }.
     * `auto`: ieskaitīts pēc GPS bez pogas (tikai, ja vadītājs to atļāvis).
     * code: start, visit, finish | not-started, over, duplicate, order, not-open, closed (ārpus starta laika), no-code, required, early (finišs ar neapmeklētiem KP; atkārto ar `confirmed`).
     */
    function mark(task, run, point, { method, proof = '', now, distance, accuracy, confirmed = false, auto = false }) {
        const answer = (ok, code, index = -1) => ({ ok, code, index });
        const starts = task.s[0][1] === point, started = run.status === 'running';
        if (run.status === 'done') return answer(false, 'over');
        if (method === 'code' && !task.r.codeOk) return answer(false, 'no-code');
        const add = i => {
            const visit = { stopId: task.s[i][0], elapsedSec: seconds(run, now), method, ...(proof && { proof }), ...(method === 'gps' && { distanceM: Math.round(distance), accuracyM: Math.round(accuracy), ...(auto && { auto: true }) }) };
            run.visits.push(visit);
        };
        if (!started) {
            if (!starts) return answer(false, 'not-started');
            if (now < task.r.openFrom) return answer(false, 'not-open');
            if (task.r.openTo && now > task.r.openTo) return answer(false, 'closed');
            run.started = now; run.status = 'running'; add(0);
            return answer(true, 'start', 0);
        }
        const seen = visited(run), last = run.visits.at(-1), lastIndex = task.s.findIndex(s => s[0] === last?.stopId), finish = task.s.length - 1;
        const open = task.s.map((s, i) => i).filter(i => task.s[i][1] === point && !seen.has(task.s[i][0]));
        // Tā pati zīme divreiz pēc kārtas ir viena ierašanās, arī ja šim KP paredzētas vairākas pieturas.
        if (lastIndex >= 0 && task.s[lastIndex][1] === point && !(open.length === 1 && open[0] === finish && nextIndex(task, run) === finish && finish - lastIndex > 1)) { log(run, now, 'duplicate', point); return answer(false, 'duplicate', lastIndex); }
        if (!open.length) { log(run, now, 'duplicate', point); return answer(false, 'duplicate', task.s.findIndex(s => s[1] === point)); }
        const next = nextIndex(task, run), left = missing(task, run);
        let index = open[0];
        if (task.r.mode === 'order' && open.includes(next)) index = next;
        if (index === finish) {
            if (!task.r.earlyFinish && required(task, run).length) return answer(false, 'required', required(task, run)[0]);
            if (left.length && !confirmed) return answer(false, 'early', finish);
            add(finish); run.finishSec = run.visits.at(-1).elapsedSec; run.status = 'done';
            return answer(true, 'finish', finish);
        }
        if (task.r.mode === 'order' && index !== next && task.r.wrongOrder === 'block') { log(run, now, 'order', point); return answer(false, 'order', next); }
        add(index);
        return answer(true, 'visit', index);
    }
    // Beigt bez finiša zīmes: ar pogu, ja tā atļauts, vai izstājoties.
    function stop(task, run, now, retired) {
        if (run.status !== 'running') return;
        if (retired) log(run, now, 'retired'); else run.visits.push({ stopId: task.s.at(-1)[0], elapsedSec: seconds(run, now), method: 'button' });
        run.finishSec = seconds(run, now); run.status = 'done';
    }
    async function pointOf(task, { token, code }) {
        const key = token ? 'q' : 'c', hash = token ? await tokenHash(task.cid, token) : await codeHash(task.cid, code);
        return task.p.findIndex(p => p[key] === hash);
    }
    // MISIJA un VK2: attālums pa zemes virsmu metros.
    function distance([a, b], [c, d]) {
        const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
        return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(x)));
    }
    /** Vai GPS mērījums ļauj piedāvāt atzīmi. Neko neieskaita: to apstiprina dalībnieks. code: ok, weak, far. */
    function near(task, run, fix, only = () => true) {
        if (!(fix?.accuracy <= task.r.accuracyM)) return { code: 'weak', accuracy: fix?.accuracy ?? null };
        const seen = visited(run), next = nextIndex(task, run);
        const all = task.s.map((s, i) => i).filter(i => run.status === 'running' ? !seen.has(task.s[i][0]) && (next < 0 || i === next || task.s[i][2] === 2 || task.r.wrongOrder === 'penalty') : i === 0).filter(i => taskCheck(task, task.s[i]) !== 'qr' && only(i))
            .map(index => ({ index, point: task.s[index][1], distance: distance([fix.lat, fix.lng], task.p[task.s[index][1]].g) })).sort((a, b) => a.distance - b.distance || a.index - b.index);
        const hit = all.find(x => x.distance <= (task.s[x.index][5] || task.r.radiusM));
        return hit ? { code: 'ok', ...hit, accuracy: fix.accuracy } : { code: 'far', accuracy: fix.accuracy };
    }

    /**
     * Automātiskā GPS atzīme (`autoGps`): trīs derīgi mērījumi pēc kārtas vismaz 6 sekundēs pie viena KP. Startu un finišu vienmēr apstiprina dalībnieks.
     * Noteiktā secībā skaita tikai nākamo KP: garāmejot citam, sods nedrīkst rasties pats. `dwell` ir iepriekšējā atbilde; `hit` ir tad, kad jāatzīmē.
     */
    function arrive(task, run, fix, dwell, now) {
        if (!task.r.autoGps || run.status !== 'running') return { dwell: null, hit: null };
        const next = nextIndex(task, run), here = task.s.find(s => s[0] === run.visits.at(-1)?.stopId)?.[1];
        const hit = near(task, run, fix, i => task.s[i][2] === 1 && task.s[i][1] !== here && (next < 0 || i === next));
        if (hit.code !== 'ok') return { dwell: null, hit: null };
        const stay = dwell?.index === hit.index ? { ...dwell, n: dwell.n + 1 } : { index: hit.index, n: 1, from: now };
        return stay.n >= 3 && now - stay.from >= 6000 ? { dwell: null, hit } : { dwell: stay, hit: null };
    }

    // ---- Rezultāts
    const resultOf = (task, run, now) => ({ schema: 'go.result', v: run.visits.some(v => v.auto) ? 2 : 1, task: task.id, courseId: task.cid, attempt: run.attempt, pid: run.pid, name: run.name, members: run.members, started: run.started, finishSec: run.finishSec,
        visits: run.visits, actions: run.actions || [], events: run.events.map(e => ({ ...e })), closed: run.closed || now });
    function validateResult(x) {
        version(x, 'go.result');
        shape(x, ['schema', 'v', 'task', 'courseId', 'attempt', 'pid', 'name', 'members', 'started', 'finishSec', 'visits', 'actions', 'events', 'closed'], 'result');
        need(isId(x.task) && isId(x.courseId) && isId(x.attempt) && /^[A-Z2-9]{5}$/.test(x.pid) && text(x.name, 60) && Array.isArray(x.members) && x.members.length <= 20 && x.members.every(m => text(m, 60)), 'result');
        need(whole(x.started, 1, 1e14) && whole(x.closed, 1, 1e14) && whole(x.finishSec, 0, 1e7) && Array.isArray(x.actions) && x.actions.length <= MAX_STOPS, 'result');
        need(Array.isArray(x.visits) && x.visits.length <= MAX_STOPS && Array.isArray(x.events) && x.events.length <= MAX_EVENTS, 'visits');
        for (const v of x.visits) {
            shape(v, ['stopId', 'elapsedSec', 'method'], 'visits', ['proof', 'distanceM', 'accuracyM', ...(x.v > 1 ? ['auto'] : [])]);
            need(!('auto' in v) || v.auto === true && v.method === 'gps', 'visits');
            need(isId(v.stopId) && whole(v.elapsedSec, 0, 1e7) && METHODS.includes(v.method) && (!('proof' in v) || /^[A-Z2-9]{6,14}$/.test(v.proof)) && ['distanceM', 'accuracyM'].every(k => !(k in v) || whole(v[k], 0, 1e6)), 'visits');
        }
        // Vieta RouteAction atbildēm (docs/ROUTEGO-ROUTELAB.md, 4. sadaļa). Pašlaik saraksts vienmēr ir tukšs, un `score` to neskaita pie KP.
        for (const a of x.actions) {
            shape(a, ['stopId', 'id', 'revision', 'try', 'elapsedSec', 'status', 'answer'], 'actions');
            need(isId(a.stopId) && isId(a.id) && whole(a.revision, 1, 1e9) && whole(a.try, 1, 99) && whole(a.elapsedSec, 0, 1e7) && ['open', 'answered', 'skipped'].includes(a.status) && text(a.answer, 500), 'actions');
        }
        for (const e of x.events) { shape(e, ['t', 'k'], 'events', ['p']); need(whole(e.t, 0, 1e7) && text(e.k, 20) && (!('p' in e) || whole(e.p, 0, MAX_STOPS)), 'events'); }
        return x;
    }
    // Vai atzīme tiešām ir no šīs zīmes. Kodus zina tikai vadītāja ierīce.
    function proven(course, stop, visit) {
        const { rules } = course, secret = course.secrets[stop.pointId];
        if (visit.method === 'qr') return visit.proof === secret?.token;
        if (visit.method === 'code') return rules.codeOk && visit.proof === secret?.code;
        if (visit.method === 'gps') return checkOf(rules, stop) !== 'qr' && visit.distanceM <= radiusOf(rules, stop) && visit.accuracyM <= rules.accuracyM && (!visit.auto || rules.autoGps && stop.role === 'control');
        return stop.role === 'start' ? rules.startBy === 'button' : stop.role === 'finish' && rules.finishBy === 'button';
    }
    /** Vērtējums vadītāja pusē (MISIJA `score`). Dalībnieka iesūtītos punktus neņem, jo tādu nav: tikai atzīmes. */
    function score(course, result) {
        const { rules, stops } = course, rows = stops.map(stop => ({ stop, visit: null, state: 'missing' })), soft = rules.wrongOrder === 'penalty';
        let place = -1, clock = 0, suspicious = 0;
        for (const visit of result.visits) {
            const index = stops.findIndex(s => s.stopId === visit.stopId), row = rows[index];
            if (!row || row.visit) { suspicious++; continue; }
            row.visit = visit;
            const ordered = rules.mode !== 'order' || index > place && (soft || stops[index].role === 'finish' || rows.slice(0, index).every(r => r.visit));
            row.state = !proven(course, row.stop, visit) || visit.elapsedSec < clock ? 'unproven' : ordered ? 'ok' : 'order';
            if (row.state !== 'ok' && !(soft && row.state === 'order')) suspicious++;
            clock = Math.max(clock, visit.elapsedSec); place = Math.max(place, index);
        }
        const controls = rows.filter(r => r.stop.role === 'control'), good = controls.filter(r => r.state === 'ok' || soft && r.state === 'order'), missed = controls.length - good.length;
        const swaps = controls.filter(r => soft && r.state === 'order').length;
        if (rules.openFrom && result.started < rules.openFrom || rules.openTo && result.started > rules.openTo) suspicious++;
        const raw = good.reduce((n, r) => n + r.stop.points, 0), max = controls.reduce((n, r) => n + r.stop.points, 0);
        const limit = rules.limitMin || rules.durationMin, overMin = Math.max(0, Math.ceil(result.finishSec / 60 - limit - 1e-9));
        // Sodi: kavējums pēc brīvajām minūtēm, neapmeklētie KP un nepareizā secība.
        const late = Math.ceil(Math.max(0, overMin - rules.graceMin) / rules.penaltyEach) * rules.penalty, penalty = late + missed * rules.missPenalty + swaps * rules.orderPenalty;
        const dq = rules.dqMin > 0 && overMin > rules.dqMin || rules.dqMissing > 0 && missed >= rules.dqMissing, total = dq ? 0 : Math.max(0, raw - penalty);
        const finished = rows.at(-1).state === 'ok', retired = result.events.some(e => e.k === 'retired');
        const status = dq ? 'dq' : retired ? 'retired' : !finished ? 'unfinished' : controls.some(r => !good.includes(r) && (rules.mode !== 'score' || r.stop.must)) ? 'incomplete' : overMin ? 'late' : 'ok';
        return { rows, visited: good.length, controls: controls.length, raw, max, overMin, late, missed, swaps, penalty, total, percent: max ? Math.round(total / max * 100) : 0, status, suspicious, elapsedSec: result.finishSec };
    }
    const STATUS = { ok: ['Pabeigts', 'Finished'], late: ['Pabeigts ar kavējumu', 'Finished late'], incomplete: ['Trūkst kontrolpunktu', 'Controls missing'], unfinished: ['Bez finiša atzīmes', 'No finish mark'], retired: ['Izstājās', 'Retired'], dq: ['Diskvalificēts', 'Disqualified'] };
    const METHOD = { qr: ['QR', 'QR'], code: ['Rakstīts kods', 'Typed code'], gps: ['GPS', 'GPS'], button: ['Poga', 'Button'] };
    const MODE = { order: ['Noteikta secība', 'Set order'], free: ['Brīva secība', 'Free order'], score: ['Rogainings', 'Rogaining'] };
    const time = s => { const p = n => String(n).padStart(2, '0'); return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + p(Math.floor(s / 60) % 60) + ':' + p(s % 60); };
    async function digest(value) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(typeof value === 'string' ? value : JSON.stringify(value))))].map(b => b.toString(16).padStart(2, '0')).join(''); }

    // Sagatave: tikai noteikumi, bez starta laika, kas pieder konkrētai dienai.
    const reusable = rules => ({ ...copy(rules), openFrom: 0, openTo: 0 });
    function validatePreset(x) {
        version(x, 'go.preset');
        shape(x, ['schema', 'v', 'id', 'name', 'updated', 'rules'], 'preset');
        need(isId(x.id) && text(x.name, 120) && x.name.trim() && Number.isFinite(Date.parse(x.updated)) && isObject(x.rules), 'preset');
        x.rules = { ...BASE, ...x.rules }; checkRules(x.rules); x.v = isNew(x.rules) ? 2 : 1;
        return x;
    }

    return { VERSION, seal, honest, arrive, STOP, checkOf, usesGps, taskGps, taskCheck, compactTask, required, reusable, validatePreset: honest(validatePreset), DEFAULTS, MODES, CHECKS, TOOLS, STATUS, METHOD, MODE, MAX_STOPS, GoError, fail, explain, copy, isId, newId, newCode, isObject, version, shape, need, whole, text, validateCourse: honest(validateCourse), stopsFromRoute, nextStopId, withSecrets, newCourse, lostStops, setRoles, useMap, problems, buildPlacing, checkPlacing, validatePlaced, courseMap,
        signText, readSign, cleanCode, tokenHash, buildTask, checkTask: honest(checkTask), stopName, newRun, nextIndex, missing, mark, stop, pointOf, distance, near, resultOf, validateResult: honest(validateResult), score, time, digest };
})();
if (typeof module !== 'undefined') module.exports = routeGoModel;
