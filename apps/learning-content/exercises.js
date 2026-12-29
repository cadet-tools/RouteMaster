// Kopīgie uzdevumu ģeneratori: RouteDemo rāda ar atklājamu atbildi, RouteLab tos pašus lietos treniņam (docs/ROUTE-DATA-CONTRACTS.md).
// Bez lapas un bez pārlūka: no sēklas vienmēr sanāk tas pats uzdevums. Pareizo atbildi uzdevuma ierakstā neglabā, to aprēķina.
const routeExercises = (() => {
    const C = typeof routeCalc !== 'undefined' ? routeCalc : require('../route-tools/calc.js');
    const terrain = typeof routeTerrain !== 'undefined' ? routeTerrain : require('./terrain.js');
    const S = typeof routeSymbols !== 'undefined' ? routeSymbols : require('./symbols.js'), sign = (g, id) => S.get(id, { system: g.system, version: g.systemVersion });
    // Izdomātās lapas kreisais apakšējais stūris LKS-92; tāds pats kā RouteTools demonstrācijas lapai.
    const ORIGIN = { e: 501000, n: 302000 };
    const pick = (random, list) => list[Math.floor(random() * list.length)];
    const whole = (random, from, to, step = 1) => from + step * Math.floor(random() * (Math.floor((to - from) / step) + 1));
    const shuffle = (random, list) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
    function generator(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    const n = (value, en, digits = 2) => C.format(value, { digits, en }), say = (en, lv, english) => en ? english : lv;

    const NORTHS = { grid: ['direkcijas leņķis', 'grid bearing'], true: ['īstais azimuts', 'true azimuth'], magnetic: ['magnētiskais azimuts', 'magnetic azimuth'] };
    const bearing = ({ from, to }) => C.turn(Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / Math.PI);

    const GENERATORS = {
        'scale-length': { topic: 'scale', version: 1, input: 'number', unit: 'm', tolerance: 0.1, tools: ['ruler'], title: ['Attālums dabā pēc kartes', 'Ground distance from a map'],
            make(random, p) { const scaleDenominator = pick(random, p.scales || [10000, 25000, 50000, 75000]), shownIn = pick(random, ['cm', 'mm']); return { scaleDenominator, lengthMm: whole(random, 10, 200, p.level === 1 ? 10 : 1), shownIn }; },
            answer: g => C.ground({ scale: g.scaleDenominator, mapMm: g.lengthMm }),
            prompt: (g, en) => { const length = g.shownIn === 'mm' ? n(g.lengthMm, en) + ' mm' : n(g.lengthMm / 10, en) + ' cm'; return say(en, `Kartē ar mērogu 1:${n(g.scaleDenominator)} attālums starp punktiem ir ${length}. Cik metru tas ir dabā?`, `On a 1:${n(g.scaleDenominator)} map the points are ${length} apart. How many metres is that on the ground?`); },
            explain: (g, en) => { const cm = g.lengthMm / 10, each = g.scaleDenominator / 100; return [say(en, `1 cm kartē = ${n(g.scaleDenominator)} cm = ${n(each)} m dabā.`, `1 cm on the map = ${n(g.scaleDenominator)} cm = ${n(each)} m on the ground.`), ...(g.shownIn === 'mm' ? [`${n(g.lengthMm, en)} mm = ${n(cm, en)} cm.`] : []), `${n(cm, en)} × ${n(each)} m = ${n(cm * each, en)} m.`]; } },
        'azimuth-object': { topic: 'azimuth', version: 1, input: 'number', unit: '°', tolerance: 3, circular: true, tools: ['compass'], title: ['Azimuts uz objektu', 'Azimuth to an object'],
            make: random => ({ azimuth: whole(random, 0, 359), object: pick(random, ['church', 'tower', 'house', 'tree']) }),
            answer: g => g.azimuth,
            prompt: (g, en) => say(en, `Nosakiet azimutu uz mērķi: ${OBJECTS[g.object][0]}.`, `Find the azimuth to the target: ${OBJECTS[g.object][1]}.`),
            hint: (g, en) => say(en, 'Vispirms pagriezieties tā, lai mērķis ir uz vidus līnijas. Tad grieziet skalu, līdz ziemeļu bultiņa skalā ir zem adatas sarkanā gala.', 'First turn until the target is on the centre line. Then turn the dial until its north arrow lies under the red end of the needle.'),
            explain: (g, en, tolerance) => [say(en, `Mērķis ir ${g.azimuth}° virzienā, skaitot no ziemeļiem pulksteņrādītāja virzienā.`, `The target is at ${g.azimuth}°, counted clockwise from north.`), say(en, `Atbilde der, ja kļūda pa īsāko loku nav lielāka par ${n(tolerance, en)}°.`, `The answer is accepted when the error over the shorter arc is not more than ${n(tolerance, en)}°.`)] },
        'azimuth-find': { topic: 'azimuth', version: 1, input: 'choice', tools: ['compass'], title: ['Objekts pēc azimuta', 'Object from an azimuth'],
            make(random, p) { const start = whole(random, 0, 359), gaps = p.level === 3 ? [0, whole(random, 25, 45), whole(random, 60, 90)] : [0, whole(random, 70, 130), whole(random, 200, 270)], targets = shuffle(random, gaps.map(gap => (start + gap) % 360)); return { targets, azimuth: targets[Math.floor(random() * 3)] }; },
            answer: g => g.targets.indexOf(g.azimuth), options: (g, en) => g.targets.map((_, i) => say(en, 'Mērķis ', 'Target ') + (i + 1)),
            prompt: (g, en) => say(en, `Kurš mērķis ir azimutā ${g.azimuth}°?`, `Which target is at azimuth ${g.azimuth}°?`),
            hint: (g, en) => say(en, `Iestatiet skalā ${g.azimuth}° pret rādītāju un griezieties, līdz adata sakrīt ar ziemeļu bultiņu.`, `Set ${g.azimuth}° on the dial at the index mark and turn until the needle matches the north arrow.`),
            explain: (g, en) => g.targets.map((a, i) => say(en, `Mērķis ${i + 1}: `, `Target ${i + 1}: `) + a + '°' + (a === g.azimuth ? ' ✓' : '')) },
        'grid-bearing-measure': { topic: 'grid-bearing', version: 1, input: 'number', unit: '°', tolerance: 2, circular: true, tools: ['protractor'], title: ['Direkcijas leņķis kartē', 'Grid bearing on a map'],
            make(random, p) { const at = () => [whole(random, 600, 4400, 50), whole(random, 600, 3400, 50)], near = p.level === 1 ? 1500 : 900; let from, to; do { from = at(); to = at(); } while (Math.hypot(to[0] - from[0], to[1] - from[1]) < near || Math.hypot(to[0] - from[0], to[1] - from[1]) > 2400); return { from, to }; },
            answer: bearing,
            prompt: (g, en) => say(en, 'Izmēriet direkcijas leņķi no punkta A uz punktu B.', 'Measure the grid bearing from point A to point B.'),
            hint: (g, en) => say(en, 'Transportiera centrs ir uz A, nulle ir uz augšu pa režģa vertikālo līniju. Skaitiet pulksteņrādītāja virzienā.', 'The centre of the protractor is on A and zero points up along the vertical grid line. Count clockwise.'),
            explain: (g, en, tolerance) => [say(en, `Uz austrumiem ${n(g.to[0] - g.from[0])} m, uz ziemeļiem ${n(g.to[1] - g.from[1])} m.`, `${n(g.to[0] - g.from[0])} m east, ${n(g.to[1] - g.from[1])} m north.`), say(en, `Leņķis no režģa ziemeļiem pulksteņrādītāja virzienā ir ${n(bearing(g), en, 1)}°. Atbilde der ar kļūdu līdz ${n(tolerance, en)}°.`, `The angle clockwise from grid north is ${n(bearing(g), en, 1)}°. An error of up to ${n(tolerance, en)}° is accepted.`)] },
        'north-convert': { topic: 'grid-bearing', version: 1, input: 'number', unit: '°', tolerance: 0.05, circular: true, tools: ['calculator'], title: ['Pāreja starp virzieniem', 'Converting directions'],
            make(random, p) { const [from, to] = shuffle(random, p.level === 1 ? ['true', pick(random, ['grid', 'magnetic'])] : ['grid', 'true', 'magnetic']); return { value: whole(random, 0, 359), from, to, convergence: whole(random, -15, 15) / 10, declination: whole(random, 60, 110) / 10 }; },
            answer: g => C.directions(g)[g.to],
            prompt: (g, en) => say(en, `${cap(NORTHS[g.from][0])} ir ${g.value}°. Meridiānu konverģence ir ${signed(g.convergence, en)}°, magnētiskā deklinācija ${signed(g.declination, en)}° (plus ir uz austrumiem). Cik liels ir ${NORTHS[g.to][0]}?`, `The ${NORTHS[g.from][1]} is ${g.value}°. Grid convergence is ${signed(g.convergence, en)}°, magnetic declination ${signed(g.declination, en)}° (plus is east). What is the ${NORTHS[g.to][1]}?`),
            hint: (g, en) => say(en, 'Vispirms pārejiet uz īsto azimutu: tam direkcijas leņķim pieskaita konverģenci, magnētiskajam azimutam pieskaita deklināciju.', 'Go through the true azimuth first: add convergence to a grid bearing, add declination to a magnetic azimuth.'),
            explain(g, en) { const real = C.directions(g).true, steps = []; if (g.from !== 'true') steps.push(`${cap(NORTHS.true[en ? 1 : 0])}: ${n(g.value, en)}° + (${signed(g.from === 'grid' ? g.convergence : g.declination, en)}°) = ${n(real, en, 1)}°.`); if (g.to !== 'true') steps.push(`${cap(NORTHS[g.to][en ? 1 : 0])}: ${n(real, en, 1)}° − (${signed(g.to === 'grid' ? g.convergence : g.declination, en)}°) = ${n(C.directions(g)[g.to], en, 1)}°.`); return steps; } },
        'coordinates-read': { topic: 'coordinates', version: 1, input: 'coordinates', unit: 'm', tolerance: 25, tools: ['coordinateScale'], title: ['Punkta koordinātas', 'Coordinates of a point'],
            make: (random, p) => ({ point: [1100, 1100].map((low, i) => whole(random, low, [3900, 2900][i], p.level === 1 ? 100 : p.level === 3 ? 10 : 25)) }),
            answer: g => ({ e: ORIGIN.e + g.point[0], n: ORIGIN.n + g.point[1] }),
            prompt: (g, en) => say(en, 'Nosakiet punkta A LKS-92 koordinātas metros.', 'Find the LKS-92 coordinates of point A in metres.'),
            hint: (g, en) => say(en, 'Vispirms nolasiet kreiso režģa līniju (E) un apakšējo režģa līniju (N), tad pieskaitiet metrus kvadrāta iekšienē.', 'First read the grid line on the left (E) and the grid line below (N), then add the metres inside the square.'),
            explain(g, en, tolerance) { const a = GENERATORS['coordinates-read'].answer(g), line = v => Math.floor(v / 1000) * 1000; return [`E: ${n(line(a.e))} + ${n(a.e - line(a.e))} = ${n(a.e)} m.`, `N: ${n(line(a.n))} + ${n(a.n - line(a.n))} = ${n(a.n)} m.`, say(en, `Atbilde der, ja katra koordināta kļūdās ne vairāk par ${n(tolerance, en)} m: kartē 1:25 000 tas ir ${n(tolerance / 25, en)} mm.`, `Each coordinate may be off by up to ${n(tolerance, en)} m: that is ${n(tolerance / 25, en)} mm on a 1:25 000 map.`)]; } },
        // Zīmes ir no kopīgās apzīmējumu bibliotēkas (symbols.js). Uzdevumā ir sistēma un tās versija, tāpēc vecs uzdevums rāda to pašu zīmi.
        'symbol-name': { topic: 'topo-symbols', version: 3, input: 'choice', tools: [], title: ['Ko nozīmē zīme', 'What a symbol means'],
            make(random, p) {
                const system = p.system || S.DEFAULT.system, systemVersion = p.version || S.latest(system), all = S.list({ system, version: systemVersion }), pool = all.filter(x => !p.categories || p.categories.includes(x.category));
                if (!pool.length) throw Object.assign(Error('symbol-category'), { code: 'symbol-category' });
                // Vienu pašu bez salīdzinājuma neatšķir zīmes, kas atšķiras tikai ar platumu vai svītras garumu, tāpēc tās kopā variantos neliek.
                const symbol = pick(random, pool), fits = x => x.id !== symbol.id && !symbol.alike.includes(x.id), near = shuffle(random, pool.filter(fits)), close = p.level === 3 ? near.filter(x => x.category === symbol.category) : near;
                // Vienam nosaukumam komplektā var būt punkta un laukuma zīme; variantos nosaukums ir tikai vienreiz.
                const names = new Set([symbol.title[0]]), others = [...close, ...near, ...shuffle(random, all.filter(fits))].filter(x => !names.has(x.title[0]) && names.add(x.title[0])).map(x => x.id).slice(0, p.level === 1 ? 2 : p.level === 3 ? 5 : 3);
                return { system, systemVersion, symbol: symbol.id, choices: shuffle(random, [symbol.id, ...others]) };
            },
            answer: g => g.choices.indexOf(g.symbol), options: (g, en) => g.choices.map(id => sign(g, id).title[en ? 1 : 0]),
            prompt: (g, en) => say(en, 'Ko nozīmē šī zīme?', 'What does this symbol mean?'),
            explain(g, en) { const at = sign(g, g.symbol), system = S.systems().find(x => x.id === g.system && x.version === g.systemVersion), k = en ? 1 : 0; return [`${at.title[k]}. ${at.explain[k]}`, `${system.title[k]}, ${say(en, 'grupa', 'group')} «${system.categories.find(c => c.id === at.category).title[k]}».`]; } },
        'contour-height': { topic: 'topo-maps', version: 2, input: 'number', unit: 'm', tolerance: 0, tools: [], title: ['Augstums pēc horizontālēm', 'Height from contour lines'],
            // Parakstītā horizontāle ir galvenā (resnā), tātad tās augstums dalās ar pieciem soļiem.
            make(random, p) { const step = pick(random, p.level === 1 ? [5, 10] : [2, 5, 10]); return { label: whole(random, 50, 200, step * 5), step, lines: whole(random, p.level === 3 ? 3 : 1, p.level === 1 ? 2 : 4), kind: pick(random, ['hill', 'hollow']) }; },
            answer: g => g.label + (g.kind === 'hill' ? 1 : -1) * g.step * g.lines,
            prompt: (g, en) => say(en, `Horizontāļu solis ir ${g.step} m. Cik augstu ir punkts A, kas atrodas uz horizontāles?`, `The contour interval is ${g.step} m. How high is point A, which lies on a contour line?`),
            hint: (g, en) => say(en, 'Īsās svītriņas (berģstrihi) rāda lejup. Saskaitiet, cik horizontāles ir no parakstītās līdz punktam.', 'The short ticks point downhill. Count the contour lines from the labelled one to the point.'),
            explain: (g, en) => [g.kind === 'hill' ? say(en, 'Svītriņas rāda uz āru, tātad tas ir paugurs un uz iekšu kļūst augstāk.', 'The ticks point outwards, so this is a hill and it gets higher inwards.') : say(en, 'Svītriņas rāda uz iekšu, tātad tā ir ieplaka un uz iekšu kļūst zemāk.', 'The ticks point inwards, so this is a hollow and it gets lower inwards.'), `${g.label} ${g.kind === 'hill' ? '+' : '−'} ${g.lines} × ${g.step} = ${GENERATORS['contour-height'].answer(g)} m.`] }
    };
    const OBJECTS = { church: ['baznīca', 'church'], tower: ['tornis', 'tower'], house: ['māja', 'house'], tree: ['vientuļš koks', 'lone tree'] };
    const cap = text => text[0].toUpperCase() + text.slice(1);
    const signed = (value, en) => (value > 0 ? '+' : '') + n(value, en, 1);

    const of = exercise => { const g = GENERATORS[exercise?.generator]; if (!g) throw Object.assign(Error('generator'), { code: 'generator' }); if (exercise.generatorVersion !== g.version) throw Object.assign(Error('version'), { code: 'version' }); return g; };
    // Uzdevuma ieraksts `lab.exercise`: ar to pašu ierakstu uzdevumu var atkārtot un pārbaudīt vēlāk. Atbildes tajā nav.
    // `params` ir neobligāti (grūtība, mērogi, režģis); bez tiem uzdevums ir tieši tāds pats kā RouteDemo. Ar tiem tos ieraksta uzdevumā,
    // jo tikai sēkla, ģeneratora versija un parametri kopā dod to pašu uzdevumu.
    function create(id, seed = Math.floor(Math.random() * 2 ** 32), { mode = 'demo', params = null, tolerance = null } = {}) {
        const g = GENERATORS[id];
        if (!g) throw Object.assign(Error('generator'), { code: 'generator' });
        if (tolerance !== null) usable(tolerance);
        return { kind: 'lab.exercise', version: 1, id: id + '-' + (seed >>> 0).toString(36), revision: 1, topic: g.topic, generator: id, generatorVersion: g.version, seed: seed >>> 0, given: g.make(generator(seed), params || {}), expectedUnit: g.unit || null, tools: g.tools, mode, ...(params && { params }), ...(tolerance !== null && { tolerance }) };
    }
    // `off` ir kļūda atbildes vienībās; tukša vai nesaprotama atbilde nav kļūda, bet `empty`.
    const check = (exercise, answer, options) => judge(key(exercise, options), answer);
    // Pareizā atbilde ar visu, kas vajadzīgs vērtēšanai. Kontrolētā darbā to glabā tikai vadītāja ierīcē.
    function key(exercise, { tolerance = null } = {}) { const g = of(exercise); return { input: g.input, circular: !!g.circular, tolerance: allowed(g, exercise, tolerance), right: g.answer(exercise.given) }; }
    // Ģeneratora pielaide ir tikai sākotnējais noklusējums. Secība: padotā vērtība, uzdevumā ierakstītā, noklusējums (tas drīkst būt atkarīgs no kartes mēroga).
    const usable = value => { if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw Object.assign(Error('tolerance'), { code: 'tolerance' }); return value; };
    const allowed = (g, { given, tolerance }, own) => { const set = own ?? tolerance ?? null; return set !== null ? usable(set) : typeof g.tolerance === 'function' ? g.tolerance(given) : g.tolerance ?? null; };
    function judge({ input, circular, tolerance, right }, answer) {
        if (input === 'choice') return Number.isInteger(answer) ? { state: answer === right ? 'right' : 'wrong', off: null } : { state: 'empty', off: null };
        const off = input === 'coordinates' ? Math.max(Math.abs(answer?.e - right.e), Math.abs(answer?.n - right.n)) : input === 'place' ? Math.hypot(answer?.x - right.x, answer?.y - right.y) : circular ? (Number.isFinite(answer) ? C.difference(answer, right) : NaN) : Math.abs(answer - right);
        if (!Number.isFinite(off) || answer === null) return { state: 'empty', off: null };
        return { state: off <= tolerance + 1e-9 ? 'right' : 'wrong', off };
    }
    // Papildu ģeneratori šai pašai bibliotēkai (practical.js). Esošu pārrakstīt nevar.
    function extend(more) { for (const [id, g] of Object.entries(more)) { if (GENERATORS[id]) throw Error('generator ' + id); GENERATORS[id] = g; api.generators[id] = info(id, g); } }
    const info = (id, g) => ({ id, topic: g.topic, version: g.version, title: g.title, input: g.input, unit: g.unit || null, tolerance: g.tolerance ?? null, tools: g.tools, ...(g.practical && { practical: true }) });
    const api = {
        extend, key, judge, tools: { pick, whole, shuffle, n, say }, ORIGIN, OBJECTS, NORTHS, generators: Object.fromEntries(Object.entries(GENERATORS).map(([id, g]) => [id, info(id, g)])), create, check, bearing, terrain,
        answer: exercise => of(exercise).answer(exercise.given), prompt: (exercise, en = false) => of(exercise).prompt(exercise.given, en), hint: (exercise, en = false) => of(exercise).hint?.(exercise.given, en) || '',
        explain: (exercise, en = false, { tolerance = null } = {}) => of(exercise).explain(exercise.given, en, allowed(of(exercise), exercise, tolerance)), options: (exercise, en = false) => of(exercise).options?.(exercise.given, en) || null
    };
    return api;
})();
if (typeof module !== 'undefined') module.exports = routeExercises;
