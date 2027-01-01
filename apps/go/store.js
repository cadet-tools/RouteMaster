// Ielādē pēc model.js. RouteGo vadītāja dati: distances, izdotās versijas un saņemtie rezultāti. Glabātuvi iedod no ārpuses.
//   route-suite:v1:go-course:<id>    maināma distance ar KP kodiem
//   route-suite:v1:go-issue:<id>     izdota, nemainīga versija ar atslēgu un dalībnieka uzdevumu; maina tikai `closed`
//   route-suite:v1:go-preset:<id>    nosaukta noteikumu sagatave citām distancēm
//   route-suite:v1:go-results:<id>   šīs versijas rezultāti un izvietošanas stāvoklis
const routeGoStore = (model => {
    const PREFIX = 'route-suite:v1:', { fail, need, isId, copy } = model;
    const parse = raw => {
        need(typeof raw === 'string' && raw.length <= 4e6, 'json');
        try { return JSON.parse(raw, (key, value) => { if (['__proto__', 'constructor', 'prototype'].includes(key)) throw Error(); return value; }); }
        catch { return fail('invalid', 'json'); }
    };
    function validateIssue(x) {
        model.version(x, 'go.issue');
        model.shape(x, ['schema', 'v', 'id', 'number', 'context', 'created', 'closed', 'keys', 'inbox', 'course', 'points', 'task'], 'issue', ['link']);
        need(isId(x.id) && model.whole(x.number, 1, 1e6) && typeof x.closed === 'boolean' && Number.isFinite(Date.parse(x.created)) && (x.context === null || isId(x.context?.activity) && isId(x.context?.group)), 'issue');
        need(model.isObject(x.keys) && model.isObject(x.keys.encPriv) && model.text(x.keys.encPub, 100) && (x.inbox === null || /^[a-f0-9]{20}$/.test(x.inbox)), 'issue.keys');
        model.validateCourse(x.course);
        need(model.isObject(x.points) && x.course.stops.every(s => model.text(x.points[s.pointId]?.name, 10) && model.text(x.points[s.pointId]?.legend, 120)), 'issue.points');
        model.checkTask(x.task);
        // Kartes faila vieta internetā un tā šifra atslēga (apps/play/map-link.js); to pieliek pēc izdošanas, distanci tas nemaina. Tukša adrese: fails sagatavots, bet vēl nav ielikts krātuvē.
        need(!('link' in x) || model.isObject(x.link) && (x.link.url === '' || /^https:\/\/\S{4,1500}$/.test(x.link.url)) && /^[\w-]{43}$/.test(x.link.key), 'issue.link');
        x.v = model.seal(x).v;
        need(x.task.id === x.id && x.task.cid === x.course.id, 'issue.task');
        return x;
    }
    function validateResults(x) {
        model.version(x, 'go.results');
        model.shape(x, ['schema', 'v', 'id', 'results', 'placed'], 'results');
        need(isId(x.id) && Array.isArray(x.results) && x.results.length <= 1000 && model.isObject(x.placed), 'results');
        const ids = new Set();
        for (const r of x.results) {
            model.shape(r, ['id', 'revision', 'received', 'percent', 'result', 'other'], 'results', ['review']);
            // Vadītāja vērtējums darbībām, ko nevar pārbaudīt automātiski: pietura → punkti.
            need(!('review' in r) || model.isObject(r.review) && Object.entries(r.review).every(([id, n]) => isId(id) && model.whole(n, 0, 1000)), 'results.review');
            need(isId(r.id) && !ids.has(r.id) && /^[a-f0-9]{16}$/.test(r.revision) && model.whole(r.received, 1, 1e14) && model.whole(r.percent, 0, 100) && Array.isArray(r.other) && r.other.length <= 10, 'results');
            model.validateResult(r.result); r.other.forEach(o => model.validateResult(o.result)); ids.add(r.id);
        }
        for (const [id, p] of Object.entries(x.placed)) need(isId(id) && model.whole(p?.at, 1, 1e14) && typeof p.checked === 'boolean' && (!('got' in p) || model.whole(p.got, 1, 1e14)), 'results.placed');
        return x;
    }
    const RULES = { 'go-course': model.validateCourse, 'go-issue': model.honest(validateIssue), 'go-results': model.honest(validateResults), 'go-preset': model.validatePreset };
    // Rezerves kopijai un Drive. Jaunākas programmas ierakstu pielaiž, lai viens ieraksts neapturētu visu kopiju.
    function validate(key, raw) {
        const [, kind, id] = /^route-suite:v1:(go-course|go-issue|go-results|go-preset):([\w-]{1,100})$/.exec(key) || fail('invalid', 'key');
        const value = parse(raw);
        need(value?.id === id, 'id');
        try { RULES[kind](value); } catch (e) { if (e.code !== 'newer') throw e; }
    }
    // Pārlūki localStorage dod ap 5,2 miljoniem zīmju visai adresei kopā; karšu attēli ir IndexedDB un te neskaitās.
    const LIMIT = 5242880, full = e => e?.name === 'QuotaExceededError' || e?.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e?.code === 22;
    /** Cik vietas aizņemts: kopā un pa veidiem (kartes, distances, rezultāti, pārējais). */
    function usage(storage) {
        const out = { used: 0, limit: LIMIT, maps: 0, courses: 0, results: 0, other: 0 };
        for (let i = 0; i < storage.length; i++) {
            const key = storage.key(i), size = key.length + (storage.getItem(key)?.length || 0), kind = key.startsWith(PREFIX) ? key.slice(PREFIX.length).split(':')[0] : '';
            out.used += size; out[['map', 'map-pub'].includes(kind) ? 'maps' : ['go-course', 'go-issue', 'go-preset'].includes(kind) ? 'courses' : kind === 'go-results' ? 'results' : 'other'] += size;
        }
        return out;
    }
    /**
     * Vairāki ieraksti kā viens: vai nu saglabājas visi, vai neviens. `work(view)` (arī async) saņem krātuvi ar to pašu saskarni, bet raksta tikai atmiņā;
     * īstajā krātuvē viss nonāk beigās vienā sinhronā piegājienā, tāpēc kļūda vai aizvērta cilne pa vidu neko nemaina.
     * Kļūdas: `storage-full`, ja nepietiek vietas, un `conflict`, ja kādu no mainītajiem ierakstiem pa to laiku mainījusi cita cilne.
     */
    async function atomic(storage, work) {
        const before = new Map(), next = new Map(), at = key => { if (!before.has(key)) before.set(key, storage.getItem(key)); return before.get(key); };
        let list = null;
        const keys = () => list ||= [...new Set([...Array.from({ length: storage.length }, (_, i) => storage.key(i)), ...next.keys()])].filter(k => next.get(k) !== null);
        const view = { get length() { return keys().length; }, key: i => keys()[i] ?? null, getItem: k => next.has(k = String(k)) ? next.get(k) : at(k), setItem(k, v) { at(k = String(k)); next.set(k, String(v)); list = null; }, removeItem(k) { at(k = String(k)); next.set(k, null); list = null; } };
        const value = await work(view), size = v => v === null ? -1 : v.length;
        const changes = [...next].filter(([k, v]) => v !== before.get(k));
        if (changes.some(([k]) => storage.getItem(k) !== before.get(k))) fail('conflict');
        const put = ([k, v]) => v === null ? storage.removeItem(k) : storage.setItem(k, v);
        // Vispirms tas, kas vietu atbrīvo. Atceļot tāpat, tāpēc iepriekšējam stāvoklim vietas vienmēr pietiek.
        const order = (list, now) => list.sort((a, b) => size(a[1]) - size(now(a[0])) - (size(b[1]) - size(now(b[0]))));
        try { order(changes, k => before.get(k)).forEach(put); }
        catch (e) { order(changes.map(([k]) => [k, before.get(k)]), k => storage.getItem(k)).forEach(put); if (full(e)) fail('storage-full'); throw e; }
        return value;
    }
    function create(storage, now = () => new Date().toISOString()) {
        const read = (kind, id) => {
            const raw = isId(id) ? storage.getItem(PREFIX + kind + ':' + id) : null;
            if (raw === null) fail('missing');
            const value = RULES[kind](parse(raw));
            need(value.id === id, 'id');
            return value;
        };
        const write = (kind, value) => { RULES[kind](value); try { storage.setItem(PREFIX + kind + ':' + value.id, JSON.stringify(model.seal(value))); } catch { fail('storage-full'); } return value; };
        const ids = kind => Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(k => k.startsWith(PREFIX + kind + ':')).map(k => k.slice((PREFIX + kind + ':').length));
        // Bojātu vai jaunāku ierakstu parāda ar kļūdu, bet neizdzēš un nepārraksta.
        const all = kind => ids(kind).map(id => { try { return { id, value: read(kind, id) }; } catch (error) { return { id, value: null, error }; } });
        const course = id => read('go-course', id), issue = id => read('go-issue', id);
        const courses = () => all('go-course').sort((a, b) => (b.value?.updated || '').localeCompare(a.value?.updated || ''));
        const issues = courseId => all('go-issue').filter(e => e.value && (!courseId || e.value.course.id === courseId)).map(e => e.value).sort((a, b) => b.created.localeCompare(a.created) || b.number - a.number);
        const results = id => ids('go-results').includes(id) ? read('go-results', id) : { schema: 'go.results', v: 1, id, results: [], placed: {} };
        // Saglabā tikai virs tās redakcijas, no kuras sākta rediģēšana. Cita ierīce var būt izveidojusi to pašu numuru ar citu saturu, tāpēc skatās arī laiku.
        function save(next) {
            const stored = course(next.id);
            if (stored.revision !== next.revision || stored.updated !== next.updated) fail('conflict');
            if (JSON.stringify(stored) === JSON.stringify(next)) return stored;
            return write('go-course', { ...model.withSecrets(copy(next)), revision: stored.revision + 1, updated: now() });
        }
        const add = value => write('go-course', value);
        // Kopija ir jauna distance ar saviem kodiem: vecās zīmes tai neder, un tas ir apzināti.
        function duplicate(id, name) {
            const from = course(id), at = now();
            return add(model.withSecrets({ ...copy(from), id: model.newId('go'), name: name.trim().slice(0, 120), status: 'active', revision: 1, created: at, updated: at, copiedFrom: id, secrets: {} }));
        }
        const presets = () => all('go-preset').filter(e => e.value).map(e => e.value).sort((a, b) => a.name.localeCompare(b.name, 'lv'));
        // Tas pats nosaukums aizstāj iepriekšējo sagatavi.
        const savePreset = (name, rules) => write('go-preset', { schema: 'go.preset', v: 1, id: presets().find(p => p.name === name.trim())?.id || model.newId('gs'), name: name.trim().slice(0, 120), updated: now(), rules: model.reusable(rules) });
        const removePreset = id => storage.removeItem(PREFIX + 'go-preset:' + id);
        async function newIssue(id, { snapshot, context = null, inbox = null, places = null, map = null }) {
            const from = course(id), stops = model.problems(from, snapshot);
            if (stops.length) fail(stops[0]);
            const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
            const encPub = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
            const used = new Set(from.stops.map(s => s.pointId));
            const value = { schema: 'go.issue', v: 1, id: model.newId('gi'), number: Math.max(0, ...issues(id).map(x => x.number)) + 1, context, created: now(), closed: false, keys: { encPriv: await crypto.subtle.exportKey('jwk', pair.privateKey), encPub }, inbox, course: from,
                points: Object.fromEntries(snapshot.points.filter(p => used.has(p.id)).map(p => [p.id, { name: p.name, legend: p.legend }])) };
            value.task = await model.buildTask({ issue: value, snapshot, places, map });
            return write('go-issue', value);
        }
        function close(id, closed) { const value = issue(id); return write('go-issue', { ...value, closed }); }
        function setLink(id, link) { const { link: old, ...value } = issue(id); return write('go-issue', link ? { ...value, link } : value); }
        function review(issueId, resultId, stopId, points) {
            const box = copy(results(issueId)), entry = box.results.find(r => r.id === resultId) || fail('missing');
            entry.review = { ...entry.review, [stopId]: points };
            return write('go-results', box);
        }
        /** Saglabā rezultātu. Tas pats vēlreiz neko nemaina; tas pats mēģinājums ar citu saturu paliek vadītāja izskatīšanai. */
        async function accept(issueId, result) {
            const from = issue(issueId);
            model.validateResult(result);
            need(result.task === from.id && result.courseId === from.course.id, 'task');
            const revision = (await model.digest(result)).slice(0, 16), box = copy(results(issueId)), found = box.results.find(r => r.id === result.attempt), percent = model.score(from.course, result).percent;
            const known = found && (found.revision === revision || found.other.some(o => o.revision === revision));
            if (!known) {
                const entry = { id: result.attempt, revision, received: Date.now(), percent, result, other: [] };
                if (!found) box.results.push(entry);
                else if (found.other.length < 10) found.other.push({ revision, received: entry.received, result });
                else fail('conflict');
                write('go-results', box);
            }
            return { duplicate: !!known, conflict: !known && !!found, percent, revision, score: model.score(from.course, result) };
        }
        function place(issueId, placed) {
            const from = issue(issueId), box = copy(results(issueId)), known = new Set(from.course.stops.map(s => s.pointId));
            for (const [id, p] of Object.entries(placed)) if (known.has(id)) {
                const old = box.placed[id], next = old?.at >= p.at ? { ...old } : { at: p.at, checked: p.checked === true, ...(old?.got && { got: old.got }) };
                if (p.got && !(next.got >= p.got)) next.got = p.got;
                box.placed[id] = next;
            }
            write('go-results', box);
        }
        const setStatus = (id, status) => write('go-course', { ...course(id), status, updated: now() });
        function remove(id) {
            if (issues(id).some(x => results(x.id).results.length)) fail('has-results');
            for (const x of issues(id)) for (const kind of ['go-issue', 'go-results']) storage.removeItem(PREFIX + kind + ':' + x.id);
            storage.removeItem(PREFIX + 'go-course:' + id);
        }
        // Aktivitātes dzēšana RouteMaster: pazūd tās grupu izdotās versijas un rezultāti, distance paliek bibliotēkā.
        const forActivity = activity => issues().filter(x => x.context?.activity === activity);
        const removeActivity = activity => { for (const x of forActivity(activity)) for (const kind of ['go-issue', 'go-results']) storage.removeItem(PREFIX + kind + ':' + x.id); };
        return { presets, savePreset, removePreset, course, courses, issue, issues, results, save, add, duplicate, newIssue, close, setLink, review, accept, place, setStatus, remove, forActivity, removeActivity };
    }
    return { PREFIX, create, validate, atomic, usage };
})(typeof routeGoModel !== 'undefined' ? routeGoModel : require('./model.js'));
if (typeof module !== 'undefined') module.exports = routeGoStore;
