// RouteLab noteikumi bez lapas un bez pārlūka: treniņa iestatījumi, norise, progress, piešķirts uzdevums, rezultāts un vērtēšana.
// To pašu lieto dalībnieka lapa, vadītāja lapa un RouteMaster. Datu apraksts: docs/ROUTELAB-STATUS.md.
const routeLab = (() => {
    const X = typeof routeExercises !== 'undefined' ? routeExercises : (require('../learning-content/practical.js'), require('../learning-content/symbols-train.js')), SIGNS = typeof routeSymbols !== 'undefined' ? routeSymbols : require('../learning-content/symbols.js');
    // Tēmas mācīšanās secībā. `practical` ir uzdevumi kartē ar instrumentiem.
    const TOPICS = [
        ['topo-maps', ['grid-square']], ['topo-symbols', ['symbol-name', 'symbol-pick', 'symbol-category', 'symbol-colour']], ['relief', ['contour-height', 'slope-percent']], ['scale', ['scale-length'], ['map-distance']],
        ['azimuth', ['azimuth-object', 'azimuth-find']], ['grid-bearing', ['grid-bearing-measure'], ['map-bearing']], ['norths', ['north-convert']],
        ['coordinates', ['coordinates-read'], ['map-coordinates', 'map-plot']], ['movement', ['pace-count', 'march-time']]
    ].map(([id, generators, practical = []]) => ({ id, generators, practical }));
    const GENERATORS = TOPICS.flatMap(topic => [...topic.generators, ...topic.practical]), topicOf = generator => TOPICS.find(topic => [...topic.generators, ...topic.practical].includes(generator))?.id;
    // Instrumentu sarakstu dod kopīgais dzinējs; bez tā (RouteMaster vērtēšana, dzinējs līdz 0.39) ir parastie četri.
    const USUAL = ['compass', 'coordinateScale', 'ruler', 'protractor'], REGISTRY = typeof mapEngine !== 'undefined' && mapEngine.instrumentRegistry || [], TOOLS = REGISTRY.length ? REGISTRY.map(x => x.id) : USUAL, SCALES = [5000, 10000, 25000, 50000, 100000], MAP_SCALES = [10000, 25000, 50000], REAL_SCALES = [5000, 10000, 25000];
    // Panorāmai vajag pašu azimutu, tāpēc kontrolētā darbā šos divus neizsniedz.
    const REVEALING = ['azimuth-object', 'azimuth-find'], ANGLE = ['azimuth-object', 'grid-bearing-measure', 'map-bearing'], MAP = ['coordinates-read', 'map-distance', 'map-coordinates', 'map-plot'];

    // Noklusējumā ir tieši šie četri: ja dzinējā nāk klāt jauns, dalībnieks to saņem tikai tad, kad vadītājs to atzīmē.
    const DEFAULTS = {
        v: 1, topics: ['scale'], practical: true, count: 10, level: 2, scales: [25000], sim: null, tools: [...USUAL], required: [], reader: 'auto', compass: 'auto', changeTools: true,
        calculator: true, hints: true, showErrors: true, solution: 'each', tries: 3, attempts: 0, limitMin: 0, tolerance: { angle: null, mapMm: null }, points: 1, progress: true, summary: 'detail', control: 'open', same: false
    };
    // Trīs režīmi pašam dalībniekam. Ceturto, piešķirto darbu, nosaka vadītājs.
    const MODES = {
        learn: { count: 5, hints: true, showErrors: true, solution: 'each', tries: 5 },
        train: { count: 10, hints: true, showErrors: true, solution: 'each', tries: 3 },
        test: { count: 10, hints: false, showErrors: false, solution: 'end', tries: 1 }
    };
    // Gatavi vadītāja profili; pēc izvēles visu var mainīt un saglabāt kā savu.
    const PROFILES = [
        { id: 'practice', name: ['Mācību darbs ar palīdzību', 'Learning work with help'], rules: { ...MODES.train } },
        { id: 'self', name: ['Pārbaude bez palīdzības', 'Check without help'], rules: { ...MODES.test, calculator: false, attempts: 1, summary: 'score' } },
        { id: 'tools', name: ['Patstāvīga instrumentu izvēle', 'Own choice of instruments'], rules: { ...MODES.train, topics: ['coordinates'], reader: 'choose', compass: 'manual', scales: [10000, 25000, 50000], tries: 2 } },
        { id: 'strict', name: ['Kontrolēts vērtējams darbs', 'Controlled graded work'], rules: { control: 'strict', attempts: 1, summary: 'score', limitMin: 30, calculator: false } }
    ];

    const num = (value, low, high, otherwise) => Number.isFinite(+value) && value !== '' && value !== null ? Math.min(high, Math.max(low, +value)) : otherwise;
    const some = (value, allowed, otherwise) => { const list = Array.isArray(value) ? allowed.filter(x => value.includes(x)) : []; return list.length ? list : otherwise; };
    const flag = (value, otherwise) => typeof value === 'boolean' ? value : otherwise;
    // Pielaide atsevišķam uzdevumu veidam: kartes uzdevumiem mm kartē, pārējiem atbildes vienībās. Tukšs lauks nozīmē noklusējumu.
    const own = raw => { const out = {}; for (const id of GENERATORS) { const v = X.generators[id].input === 'choice' ? null : num(raw?.[id], 0, 1000, null); if (v !== null) out[id] = v; } return Object.keys(out).length ? { own: out } : {}; };
    // Apzīmējumu sistēma vienmēr ar konkrētu izdevumu, lai jauna versija jau izdotu darbu nemaina. `categories: null` ir visas grupas.
    function signs(raw) {
        const all = SIGNS.systems(), system = all.find(x => x.id === raw?.system && x.version === raw.version) || all.find(x => x.id === SIGNS.DEFAULT.system && x.version === SIGNS.latest(SIGNS.DEFAULT.system)), ids = system.categories.map(c => c.id), list = some(raw?.categories, ids, ids);
        const mark = markOf(system); return { system: system.id, version: system.version, categories: list.length === ids.length ? null : list, ...(mark && { mark }) };
    }
    // Studio komplektu uztur dzinējs, un tas var augt tajā pašā izdevumā. Uzdevumu rada no sēklas, tāpēc cits saturs dotu citu uzdevumu: kontrolzīme to atklāj.
    // Iesaldētajai lgia-topo50@3 kontrolzīmes nav, jo to nemaina.
    const catalogue = ({ system, version }) => { const own = SIGNS.systems().find(x => x.id === system && x.version === version); return own?.studio ? { ...own, items: SIGNS.list({ system, version }).map(({ id, title, kind, category, colour, alike }) => ({ id, title, kind, category, colour, alike })) } : null; };
    const markOf = ({ id, version, studio }) => studio ? digest([SIGNS.systems().find(x => x.id === id && x.version === version).categories.map(c => c.id), SIGNS.list({ system: id, version }).map(x => [x.id, x.title[0], x.category, x.colour, x.alike])]) : '';
    const sameSigns = set => { const own = SIGNS.systems().find(x => x.id === set.system && x.version === set.version); return !!own && markOf(own) === (set.mark || ''); };
    // Jebkurus iestatījumus pārvērš derīgos. Nezināmos laukus atmet, tāpēc svešs fails neko lieku neienes.
    function config(raw = {}) {
        const c = raw && typeof raw === 'object' ? raw : {}, d = DEFAULTS, strict = c.control === 'strict';
        const out = {
            v: 1, topics: some(c.topics, TOPICS.map(topic => topic.id), d.topics), practical: flag(c.practical, d.practical), count: Math.round(num(c.count, 1, 50, d.count)), level: Math.round(num(c.level, 1, 3, d.level)), scales: some(c.scales, MAP_SCALES, d.scales),
            sim: c.sim && REAL_SCALES.includes(c.sim.realScale) && SCALES.includes(c.sim.scale) && c.sim.scale > c.sim.realScale ? { realScale: c.sim.realScale, scale: c.sim.scale } : null,
            symbols: signs(c.symbols), tools: Array.isArray(c.tools) ? TOOLS.filter(id => c.tools.includes(id)) : [...d.tools], required: [], reader: c.reader === 'choose' ? 'choose' : 'auto', compass: c.compass === 'manual' ? 'manual' : 'auto', changeTools: flag(c.changeTools, d.changeTools),
            calculator: flag(c.calculator, d.calculator), hints: !strict && flag(c.hints, d.hints), showErrors: !strict && flag(c.showErrors, d.showErrors), solution: strict ? 'never' : ['never', 'each', 'end'].includes(c.solution) ? c.solution : d.solution,
            tries: Math.round(num(c.tries, 1, 10, d.tries)), attempts: Math.round(num(c.attempts, 0, 20, d.attempts)), limitMin: Math.round(num(c.limitMin, 0, 480, d.limitMin)),
            tolerance: { angle: num(c.tolerance?.angle, .1, 30, null), mapMm: num(c.tolerance?.mapMm, .1, 10, null), ...own(c.tolerance?.own) }, points: num(c.points, .5, 100, d.points), progress: flag(c.progress, d.progress), summary: ['none', 'score', 'detail'].includes(c.summary) ? c.summary : d.summary, control: strict ? 'strict' : 'open', same: strict || flag(c.same, d.same)
        };
        const own2 = area(c.area); if (own2) { out.area = own2; if (out.sim && out.sim.realScale !== own2.mapScale) out.sim = null; }
        // Kas ir kartes augšpusē: laukam jābūt tikai tad, ja vadītājs to noteicis, citādi izvēlas dalībnieks un ieraksts ir tāds pats kā agrāk.
        if (['grid', 'geographic'].includes(c.north)) out.north = c.north;
        out.required = out.tools.filter(id => Array.isArray(c.required) && c.required.includes(id));
        if (!out.showErrors) out.tries = 1; // bez kļūdas paziņojuma otrs mēģinājums pats pateiktu, ka pirmais nebija pareizs
        if (Array.isArray(c.generators)) { const own = GENERATORS.filter(id => c.generators.includes(id)); if (own.length) out.generators = own; }
        return out;
    }
    // Studio kartes apgabals (area.js): vieta LKS-92 metros, mērogs un attēla kontrolsumma `id`. Pats attēls ir blakus noteikumiem, `task.area.src`.
    // Uzdevumā ir sava attēla kopija, tāpēc vēlākas izmaiņas Studio izdotu darbu neskar.
    const areaFits = ({ w, h, mapScale }) => w >= 1500 && w <= 20000 && h >= w * .6 && h <= w && w * .6 >= mapScale * .025; // mazākā ietilpst 25 mm posms un viena režģa līnija
    function area(raw) {
        const whole = (v, low, high) => Number.isInteger(v) && v >= low && v <= high, text = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
        return raw && /^[0-9a-f]{64}$/.test(raw.id) && whole(raw.e, 1, 1e6) && whole(raw.n, 1, 1e6) && whole(raw.w, 1, 20000) && whole(raw.h, 1, 20000) && [...REAL_SCALES, ...MAP_SCALES].includes(raw.mapScale) && areaFits(raw) ? { id: raw.id, e: raw.e, n: raw.n, w: raw.w, h: raw.h, mapScale: raw.mapScale, name: text(raw.name, 120), credit: text(raw.credit, 300) } : null;
    }
    // Bibliotēka vajadzīga tikai apzīmējumu uzdevumiem; citu darbu izpilda un vērtē arī tad, ja ierīcē šī komplekta nav.
    const usesSigns = c => c.generators ? c.generators.some(id => topicOf(id) === 'topo-symbols') : c.topics.includes('topo-symbols');
    function generatorsOf(c) {
        const list = c.generators || TOPICS.filter(topic => c.topics.includes(topic.id)).flatMap(topic => [...topic.generators, ...(c.practical ? topic.practical : [])]);
        // Uzdevumu ar instrumentu nedod, ja neviens tam derīgs instruments nav atļauts.
        const signs = usesSigns({ ...c, generators: list }) && c.symbols && SIGNS.list({ system: c.symbols.system, version: c.symbols.version }), few = key => signs && new Set(signs.map(x => x[key])).size < 3; // sistēmā ar vienu grupu vai krāsu nav, ko jautāt
        return list.filter(id => !(id === 'symbol-category' && few('category') || id === 'symbol-colour' && few('colour'))).filter(id => (c.control !== 'strict' || !REVEALING.includes(id)) && (!X.generators[id].practical || X.generators[id].tools.some(tool => c.tools.includes(tool))));
    }
    // Pielaide dilst no konkrētā uz vispārīgo: šis uzdevumu veids, tad leņķi vai karte kopā, tad bibliotēkas noklusējums (`null`).
    // mm kartē pārvērš metros pēc uzdevuma mēroga, tāpēc viens skaitlis der visiem mērogiem.
    function toleranceFor(c, { generator, given }) {
        const v = c.tolerance.own?.[generator] ?? (ANGLE.includes(generator) ? c.tolerance.angle : MAP.includes(generator) ? c.tolerance.mapMm : null);
        return v === null || !MAP.includes(generator) ? v : v * (generator === 'coordinates-read' ? 25000 : generator === 'map-plot' ? given.mapScale : X.taskScale(given)) / 1000;
    }

    // Noklusējums tajās pašās vienībās, kādās vadītājs to maina: kartes uzdevumiem mm kartē.
    const defaultTolerance = id => { const e = X.create(id, 1, { params: { level: 2, scales: [25000] } }), v = X.key(e).tolerance; return MAP.includes(id) ? v / 25 : v; };

    // Vienkārša īsa kontrolsumma dublikātu atpazīšanai un sēklām. Tā nav drošības līdzeklis.
    function hash(text) { let a = 0x811c9dc5, b = 0x1000193; for (const ch of String(text)) { const code = ch.codePointAt(0); a = Math.imul(a ^ code, 16777619); b = Math.imul(b + code, 0x5bd1e995) ^ b >>> 13; } return [a >>> 0, b >>> 0]; }
    const digest = value => hash(stable(value)).map(x => x.toString(36)).join('');
    const stable = value => Array.isArray(value) ? '[' + value.map(stable).join() + ']' : value && typeof value === 'object' ? '{' + Object.keys(value).filter(k => value[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stable(value[k])).join() + '}' : JSON.stringify(value) ?? 'null';
    const newId = (prefix = '') => prefix + Array.from(crypto.getRandomValues(new Uint8Array(9)), x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');

    // ---------- Norise ----------
    function make(c, n, seed, mode) {
        const list = generatorsOf(c); if (!list.length) throw Object.assign(Error('empty'), { code: 'empty' });
        const generator = list[n % list.length], params = { level: c.level, scales: c.scales, ...(c.simulation && { sim: c.simulation }), ...(c.area && X.generators[generator].practical && { area: { e: c.area.e, n: c.area.n, w: c.area.w, h: c.area.h, mapScale: c.area.mapScale } }), ...(topicOf(generator) === 'topo-symbols' && { system: c.symbols.system, version: c.symbols.version, ...(c.symbols.categories && { categories: c.symbols.categories }) }) };
        const exercise = X.create(generator, seed, { mode, params }), { right, ...spec } = X.key(exercise, { tolerance: toleranceFor(c, exercise) });
        return { exercise, spec };
    }
    // `simulation` ir dzinēja izveidotais mācību režģis (`simulatedGridFor(...).simulation`); mēroga pāris vien ir `config.sim`.
    const resolved = (raw, simulation) => { const c = config(raw); return { ...c, ...(c.sim && simulation && { simulation }) }; };
    const seedFor = (task, person, attempt, n) => hash([task.id, task.revision, task.rules.same ? '' : person, task.rules.same ? '' : attempt, n].join('|'))[0];
    const blank = extra => ({ ...extra, tries: [], hints: 0, state: 'open', ms: 0, tools: [], reader: null });
    // Pilnu uzdevumu saglabā norisē, tāpēc vēlāka ģeneratora versija jau iesākto un pabeigto nemaina.
    function start({ id = newId('s'), mode, rules, person, at, task = null, attempt = 1, seeds = null, simulation = null }) {
        const c = task ? task.rules : resolved(rules, simulation), session = { kind: 'lab.session', version: 1, id, mode, rules: c, person, startedAt: at, endsAt: 0, index: 0, finishedAt: 0, timedOut: false, items: [] };
        if (task) Object.assign(session, { task: { id: task.id, revision: task.revision, rulesId: task.rulesId, title: task.title, activity: task.activity, group: task.group, ek: task.ek, ...(task.ib && { ib: task.ib }) }, attempt });
        const limit = c.limitMin ? at + c.limitMin * 60000 : 0; session.endsAt = task?.until && (!limit || task.until < limit) ? task.until : limit;
        session.items = task?.sheets ? task.sheets.map(sheet => blank({ sheet, spec: sheet.spec }))
            : Array.from({ length: c.count }, (_, n) => blank(make(c, n, seeds ? seeds[n] : task ? seedFor(task, person, attempt, n) : crypto.getRandomValues(new Uint32Array(1))[0], mode)));
        return session;
    }
    const over = (session, now) => session.finishedAt > 0 || session.endsAt > 0 && now >= session.endsAt;
    // Uzdevumā prasītie instrumenti, kas šim uzdevumam vispār der un vēl nav lietoti.
    const missingTools = (session, item, used = item.tools) => { const own = item.sheet ? item.sheet.tools : X.generators[item.exercise.generator].practical ? X.generators[item.exercise.generator].tools : []; return session.rules.required.filter(id => own.includes(id) && !used.includes(id)); };
    function answer(session, n, value, { at, ms = 0, tools = [], reader = null }) {
        const item = session.items[n], c = session.rules;
        if (over(session, at)) return { state: 'closed' };
        if (item.state !== 'open') return { state: 'done' };
        item.tools = [...new Set([...item.tools, ...tools])];
        const missing = missingTools(session, item); if (missing.length) return { state: 'tools', missing };
        const strict = !!item.sheet, got = strict ? { state: X.judge({ ...item.spec, right: item.spec.input === 'coordinates' ? { e: 0, n: 0 } : item.spec.input === 'place' ? { x: 0, y: 0 } : 0 }, value).state === 'empty' ? 'empty' : 'sent', off: null } : X.check(item.exercise, value, { tolerance: item.spec.tolerance });
        if (got.state === 'empty') return got;
        item.ms += Math.max(0, Math.round(ms)); if (reader) item.reader = reader;
        item.tries.push({ value, at, ms: Math.max(0, Math.round(ms)), ...(reader && { reader }), ...(!strict && { state: got.state, off: got.off }) });
        if (strict || got.state === 'right' || item.tries.length >= c.tries) item.state = got.state;
        return { ...got, final: item.state !== 'open', left: c.tries - item.tries.length };
    }
    const hint = (session, n) => { if (!session.rules.hints || session.items[n].state !== 'open') return false; session.items[n].hints += 1; return true; };
    // Dalībnieks atsakās no uzdevuma un skatās risinājumu; tas nav pareizi atbildēts.
    function giveUp(session, n) { const item = session.items[n]; if (item.state === 'open') item.state = 'shown'; return item; }
    function finish(session, at, timedOut = false) { if (!session.finishedAt) { session.finishedAt = Math.max(at, session.startedAt); session.timedOut = timedOut; } return session; }
    // Ko dalībniekam drīkst parādīt par šo uzdevumu. Kontrolētā darbā ierīcē nav, ko rādīt.
    function visible(session, item) {
        const c = session.rules, done = session.finishedAt > 0, closed = item.state !== 'open' || done;
        if (item.sheet) return { verdict: false, solution: false };
        return { verdict: closed ? c.showErrors || done && (session.mode !== 'assigned' || c.summary === 'detail') : c.showErrors, solution: closed && (c.solution === 'each' || c.solution === 'end' && done) };
    }
    const FIRST = item => item.state === 'right' && item.tries.length === 1 && !item.hints;
    function summary(session) {
        const items = session.items, right = items.filter(item => item.state === 'right'), points = session.rules.points;
        return { count: items.length, answered: items.filter(item => item.tries.length).length, right: right.length, first: items.filter(FIRST).length, wrong: items.filter(item => item.tries.length && ['wrong', 'open', 'shown'].includes(item.state)).length, empty: items.filter(item => !item.tries.length).length,
            points: right.length * points, max: items.length * points, tries: items.reduce((sum, item) => sum + item.tries.length, 0), ms: items.reduce((sum, item) => sum + item.ms, 0) };
    }

    // ---------- Progress ----------
    const RULE = { last: 10, learned: 80, repeat: 60, least: 5 }; // priekšlikums: apgūts, ja no pēdējiem 10 uzdevumiem 80 % pareizi uzreiz un bez padoma
    // Skaitļi tikai no īstām atbildēm. Kontrolētu darbu ierīce nevar novērtēt, tāpēc tas progresā neskaitās.
    function progress(sessions, person) {
        const own = sessions.filter(s => s.person === person).sort((a, b) => a.startedAt - b.startedAt), out = {};
        for (const { id } of TOPICS) out[id] = { topic: id, sessions: 0, items: 0, right: 0, first: 0, tries: 0, ms: 0, series: [], errors: {}, recent: [], state: 'new', score: null, last: null, best: null };
        for (const session of own) {
            const part = {}, open = session.items.filter(item => item.exercise && (item.tries.length || item.state !== 'open'));
            // Pabeigtā pārbaudē neatbildēts uzdevums ir neatbildēts, nevis neesošs.
            for (const item of session.finishedAt && session.mode === 'test' ? session.items.filter(item => item.exercise) : open) {
                const topic = out[topicOf(item.exercise.generator)]; if (!topic) continue;
                topic.items += 1; topic.right += item.state === 'right'; topic.first += FIRST(item); topic.tries += item.tries.length; topic.ms += item.ms; topic.recent.push(FIRST(item));
                const last = item.tries.findLast(x => x.off !== null && x.off !== undefined);
                if (last) { const e = topic.errors[item.exercise.generator] ||= { sum: 0, count: 0, last: 0 }; e.sum += last.off; e.count += 1; e.last = last.off; }
                const p = part[topic.topic] ||= { at: session.startedAt, id: session.id, mode: session.mode, count: 0, right: 0 }; p.count += 1; p.right += item.state === 'right';
            }
            for (const [id, p] of Object.entries(part)) { out[id].sessions += 1; if (session.finishedAt) out[id].series.push({ ...p, pct: Math.round(100 * p.right / p.count) }); }
        }
        for (const topic of Object.values(out)) {
            const recent = topic.recent.slice(-RULE.last), pct = recent.length ? Math.round(100 * recent.filter(Boolean).length / recent.length) : null;
            topic.score = pct; topic.last = topic.series.at(-1) || null; topic.best = topic.series.reduce((best, x) => !best || x.pct > best.pct || x.pct === best.pct && x.count > best.count ? x : best, null);
            topic.state = !topic.items ? 'new' : recent.length >= RULE.last && pct >= RULE.learned ? 'learned' : recent.length >= RULE.least && pct < RULE.repeat ? 'repeat' : 'learning';
            for (const e of Object.values(topic.errors)) e.mean = e.sum / e.count;
        }
        return out;
    }

    // ---------- Piešķirts darbs ----------
    // `lab.task` ir viss, ko saņem dalībnieks. `record` paliek vadītājam: atslēgas un, kontrolētam darbam, atbildes.
    // `ib` ir RouteMaster iesūtnes publiskais numurs (docs/APPS-SCRIPT.md); tās atslēga paliek vadītājam.
    const INBOX = /^[a-f0-9]{20}$/;
    function issue({ id = newId('t'), title, rules, activity = '', group = '', from = 0, until = 0, at, ek, simulation = null, access = '', ib = '' }) {
        const c = resolved(rules, simulation); if (!generatorsOf(c).length) throw Object.assign(Error('empty'), { code: 'empty' });
        const task = { kind: 'lab.task', version: 1, id, revision: 1, title: String(title || '').trim().slice(0, 120), rules: c, rulesId: digest(c), activity, group, from, until, ek, issuedAt: at, ...(access && { access }), ...(INBOX.test(ib) && { ib }) };
        const record = { v: 1, task, answers: null };
        // RouteMaster vērtē bez kartes dzinēja, tāpēc komplekta saraksts (bez zīmējumiem) paliek vadītāja ierakstā.
        if (c.control !== 'strict' && usesSigns(c)) { const kept = catalogue(c.symbols); if (kept) record.signs = kept; }
        if (c.control === 'strict') { const items = Array.from({ length: c.count }, (_, n) => make(c, n, crypto.getRandomValues(new Uint32Array(1))[0], 'assigned')); record.exercises = items.map(item => item.exercise); record.crops = items.map(({ exercise }) => X.generators[exercise.generator].practical ? crop(exercise) : null);
            // Punkta vietu dalībnieka ierīce zina tikai izgriezuma metros, tāpēc arī atbilde ir tajos.
            record.answers = items.map(({ exercise }, n) => { const key = X.key(exercise, { tolerance: toleranceFor(c, exercise) }), cut = record.crops[n]; return { ...key, ...(key.input === 'place' && { right: { x: (key.right.x - cut.from[0]) * cut.factor, y: (key.right.y - cut.from[1]) * cut.factor }, tolerance: key.tolerance * cut.factor }), generator: exercise.generator }; }); }
        return record;
    }
    // Kontrolēta kartes uzdevuma izgriezums: metri no lapas stūra. Uzlikšanas uzdevumā logs nav ap punktu, lai vieta nav uzvedināta.
    function crop(exercise) {
        const g = exercise.given, sheet = g.area ? g.area.slice(2) : [5000, 4000], wide = Math.min(g.mapScale <= 5000 ? 1250 : g.mapScale <= 10000 ? 2500 : 5000, sheet[0], sheet[1] / .8), size = [wide, wide * .8], points = g.from ? [g.from, g.to] : [g.point], factor = g.sim ? g.sim.scale / g.sim.realScale : 1, chance = crypto.getRandomValues(new Uint32Array(2));
        const from = [0, 1].map(i => { const all = sheet[i], edge = size[i] * .08, low = Math.max(0, Math.max(...points.map(p => p[i])) + edge - size[i]), high = Math.min(all - size[i], Math.min(...points.map(p => p[i])) - edge); return Math.round(low + (Math.max(low, high) - low) * chance[i] / 2 ** 32); });
        return { from, size, factor };
    }
    // Kontrolēta uzdevuma lapa: tikai teksts, varianti un attēls, ko sagatavo vadītāja lapa (`picture`). Sēklas, `given` un ģeneratora nosaukuma nav.
    function sheetOf(exercise, answerKey, picture = null) {
        const g = X.generators[exercise.generator], both = make => [make(false), make(true)], options = X.options(exercise);
        return { topic: topicOf(exercise.generator), prompt: both(en => X.prompt(exercise, en)), ...(options && { options: both(en => X.options(exercise, en)) }), unit: g.unit, tools: g.practical ? g.tools : [], spec: { input: answerKey.input, circular: answerKey.circular }, ...(picture && { picture }) };
    }
    // Kontrolētā darbā dalībnieks saņem tikai norises noteikumus. Tēmas, grūtība, pielaides, punkti, kartes vieta un mācību režģis paliek vadītājam.
    const PUBLIC = ['count', 'tools', 'required', 'reader', 'compass', 'north', 'changeTools', 'calculator', 'tries', 'attempts', 'limitMin', 'progress', 'summary', 'control'];
    const publicRules = c => { const out = config(Object.fromEntries(PUBLIC.map(key => [key, c[key]]))); return { ...out, symbols: { system: 'lgia-topo50', version: '3', categories: null } }; };
    // Pāreja uz formālo pārbaudi: tikai RouteWrite uzdevuma daļa no saites (`#task=`, `#c=`, `?c=`), nekad pilna adrese, tāpēc uz citu vietni tā aizvest nevar.
    // Pārbaude ir atsevišķs RouteWrite darbs ar savu rezultātu; treniņa punktus tajā neieskaita.
    const formal = value => typeof value === 'string' && value.length <= 60000 && /^(?:#task=[\w.~-]+|[#?]c=[\w-]{3,40})$/.test(value) ? value : '';
    const READY = 80; // priekšlikums, tāds pats kā treniņa «Apgūts»
    // Kurš treniņu ir apguvis: katram dalībniekam labākais mēģinājums. Tas ir ieteikums vadītājam, nevis pielaide pārbaudei.
    function readiness(record, entries) { const best = new Map(); for (const { result } of entries) { const g = grade(record, result), pct = g.max ? Math.round(100 * g.points / g.max) : 0, old = best.get(result.person.id); if (!old || pct > old.pct) best.set(result.person.id, { id: result.person.id, name: result.person.name, pct, ready: pct >= READY }); } return [...best.values()].sort((a, b) => a.pct - b.pct); }
    // Tieši tas, ko nodod dalībniekam: `sheets` kontrolētam darbam, `picture` (attēla adrese) darbam Studio kartē.
    function deliver({ task: own, next }, { sheets = null, picture = null } = {}) {
        const task = { ...own, ...(formal(next) && { next }) }; if (task.rules.control !== 'strict') return { ...task, ...(task.rules.area && { area: { src: picture } }) };
        const rules = publicRules(task.rules); return { ...task, rules, rulesId: digest(rules), sheets };
    }
    const TASK_ID = /^[\w-]{1,60}$/;
    function readTask(value) {
        const bad = code => { throw Object.assign(Error(code), { code }); };
        if (value?.kind !== 'lab.task') bad('not-task'); if (value.version !== 1) bad('newer'); if (!TASK_ID.test(value.id || '') || !value.rules || typeof value.ek !== 'string') bad('not-task');
        const set = value.rules.symbols; if (set && (typeof set.system !== 'string' || typeof set.version !== 'string')) bad('not-task');
        if (Array.isArray(value.rules.tools) && value.rules.tools.some(id => !TOOLS.includes(id))) bad('newer'); // instruments, ko šī lietotnes versija nepazīst
        const rules = resolved({ ...value.rules, symbols: undefined }, value.rules.simulation); if (set) rules.symbols = set; // izdoto komplektu neaizstāj ar citu
        if (set && rules.control !== 'strict' && usesSigns(rules) && !sameSigns(set)) bad('newer');
        if (value.rulesId !== digest(value.rules) || digest(rules) !== value.rulesId) bad('changed');
        if (rules.control === 'strict' && !(Array.isArray(value.sheets) && value.sheets.length === rules.count)) bad('not-task');
        if (rules.area && !(typeof value.area?.src === 'string' && /^data:image\/(?:webp|jpeg|png);base64,/.test(value.area.src))) bad('not-task');
        const { next, ib, ...rest } = value; return { ...rest, ...(formal(next) && { next }), ...(INBOX.test(ib) && { ib }), rules, title: String(value.title || '').slice(0, 120) };
    }
    const mayStart = (task, done, now) => task.from && now < task.from ? 'early' : task.until && now >= task.until ? 'late' : task.rules.attempts && done >= task.rules.attempts ? 'attempts' : 'yes';

    // ---------- Rezultāts un vērtēšana ----------
    // `lab.result`: atbildes, nevis dalībnieka ierīces vērtējums. Atklātam darbam klāt ir pats ģenerētais uzdevums.
    function result(session, name) {
        return { kind: 'lab.result', version: 1, id: session.id, task: session.task.id, revision: session.task.revision, rulesId: session.task.rulesId, activity: session.task.activity, group: session.task.group, person: { id: session.person, name: String(name || '').slice(0, 80) }, attempt: session.attempt,
            startedAt: session.startedAt, finishedAt: session.finishedAt, timedOut: session.timedOut,
            answers: session.items.map((item, n) => ({ n, ...(item.exercise && { exercise: item.exercise }), tries: item.tries.map(({ value, at, ms, reader }) => ({ value, at, ms, ...(reader && { reader }) })), unit: item.sheet ? item.sheet.unit : item.exercise.expectedUnit, hints: item.hints, shown: item.state === 'shown', ms: item.ms, tools: item.tools, reader: item.reader })) };
    }
    // Vērtē vadītāja ierīce pēc izdotajiem noteikumiem. Atklātam darbam uzdevumu rada no jauna un salīdzina ar atsūtīto.
    // `serverAt` ir laiks, kad darbu saņēma serveris. Tas ir vienīgais pulkstenis, ko dalībnieks nevar pagriezt; bez tā zināms ir tikai ierīces laiks.
    function grade(record, sent, { serverAt = 0 } = {}) {
        const { task } = record, c = task.rules, flags = []; if (record.signs) SIGNS.connect([record.signs]); const signsOk = !c.symbols || sameSigns(c.symbols);
        if (sent?.kind !== 'lab.result' || sent.version !== 1 || sent.task !== task.id || !Array.isArray(sent.answers)) throw Object.assign(Error('not-result'), { code: 'not-result' });
        if (sent.revision !== task.revision || sent.rulesId !== task.rulesId && !(c.control === 'strict' && sent.rulesId === digest(publicRules(c)))) flags.push('rules');
        if (c.attempts && sent.attempt > c.attempts) flags.push('attempts');
        if (task.until && sent.finishedAt > task.until + 60000) flags.push('late');
        if (c.limitMin && sent.finishedAt - sent.startedAt > c.limitMin * 60000 + 60000) flags.push('time');
        if (serverAt && task.until && serverAt > task.until + 60000) flags.push('serverLate');
        if (serverAt && sent.finishedAt > serverAt + 120000) flags.push('clock');
        const items = Array.from({ length: c.count }, (_, n) => {
            const got = sent.answers.find(x => x?.n === n), tries = Array.isArray(got?.tries) ? got.tries.slice(0, c.tries) : []; let key, exercise = null, altered = false;
            try {
                if (record.answers) { key = record.answers[n]; exercise = record.exercises?.[n] || null; }
                else {
                    if (!signsOk && topicOf(generatorsOf(c)[n % generatorsOf(c).length]) === 'topo-symbols') throw Error('symbols'); // godīgāk «nevar novērtēt» nekā kļūda dalībniekam
                    const own = make(c, n, seedFor(task, sent.person?.id, sent.attempt, n), 'assigned').exercise; exercise = got?.exercise || own;
                    const older = exercise.generatorVersion !== own.generatorVersion; altered = !older && (exercise.generator !== own.generator || stable(exercise.given) !== stable(own.given)); if (altered) exercise = own;
                    key = X.key(exercise, { tolerance: toleranceFor(c, exercise) });
                }
            } catch { return { n, state: 'unknown', off: null, points: 0, tries: tries.length, first: false, generator: got?.exercise?.generator || '', ms: +got?.ms || 0 }; }
            const seen = tries.map(x => X.judge(key, x?.value)), hit = seen.findIndex(x => x.state === 'right'), last = hit >= 0 ? seen[hit] : seen.at(-1), state = hit >= 0 && !altered ? 'right' : seen.some(x => x.state !== 'empty') ? 'wrong' : 'empty';
            return { n, generator: exercise?.generator || key.generator, state, off: last?.off ?? null, points: state === 'right' ? c.points : 0, tries: tries.length, first: state === 'right' && hit === 0 && !got.hints, hints: +got?.hints || 0, value: tries.at(hit >= 0 ? hit : -1)?.value ?? null, right: key.right, ms: +got?.ms || 0, tools: got?.tools || [], reader: got?.reader || null, ...(altered && { altered }) };
        });
        if (items.some(item => item.altered)) flags.push('altered');
        const count = state => items.filter(item => item.state === state).length;
        return { count: items.length, right: count('right'), wrong: count('wrong'), empty: count('empty'), unknown: count('unknown'), first: items.filter(item => item.first).length, points: items.reduce((sum, item) => sum + item.points, 0), max: items.length * c.points, ms: items.reduce((sum, item) => sum + item.ms, 0), flags, items };
    }
    // Tas pats rezultāts otrreiz nerada jaunu ierakstu. Tas pats mēģinājums ar citu saturu paliek blakus un gaida vadītāja lēmumu.
    function receive(list, sent, at, serverAt = 0) {
        const mark = digest(sent), same = list.find(x => x.digest === mark); if (same) return { kind: 'duplicate', list, entry: same };
        const clash = list.some(x => x.result.person.id === sent.person.id && x.result.attempt === sent.attempt), entry = { digest: mark, receivedAt: at, ...(serverAt && { serverAt }), result: sent, ...(clash && { conflict: true }) };
        return { kind: clash ? 'conflict' : 'new', list: [...list, entry], entry };
    }
    // Kopsavilkums dalībniekam: tikai tas, ko vadītājs atļāva. Pareizās atbildes tajā nav nekad.
    function reply(record, sent, graded) {
        const mode = record.task.rules.summary; if (mode === 'none') return null;
        return { kind: 'lab.summary', version: 1, task: record.task.id, title: record.task.title, person: sent.person.id, attempt: sent.attempt, count: graded.count, right: graded.right, empty: graded.empty, points: graded.points, max: graded.max, ...(formal(record.next) && { next: record.next }), ...(mode === 'detail' && { items: graded.items.map(({ n, state, off }) => ({ n, state, off })) }) };
    }
    // Vadītāja skats: tēmu apguve grupā un ko atkārtot.
    function compare(record, entries) {
        const out = {};
        for (const entry of entries) for (const item of grade(record, entry.result).items) { const id = topicOf(item.generator); if (!id) continue; const t = out[id] ||= { topic: id, count: 0, right: 0, people: {} }, p = t.people[entry.result.person.id] ||= { count: 0, right: 0 }; t.count += 1; p.count += 1; t.right += item.state === 'right'; p.right += item.state === 'right'; }
        return Object.values(out).map(t => ({ ...t, pct: Math.round(100 * t.right / t.count) }));
    }
    return { TOPICS, GENERATORS, TOOLS, REGISTRY, SCALES, MAP_SCALES, REAL_SCALES, REVEALING, MAP, defaultTolerance, DEFAULTS, MODES, PROFILES, RULE, topicOf, config, generatorsOf, resolved, digest, newId, start, over, answer, hint, giveUp, finish, visible, summary, missingTools, progress, issue, sheetOf, deliver, areaFits, formal, readiness, READY, readTask, mayStart, result, grade, receive, reply, compare };
})();
if (typeof module !== 'undefined') module.exports = routeLab;
