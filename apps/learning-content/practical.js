// Papildu ģeneratori: praktiskie uzdevumi kartē ar instrumentiem un jaunās tēmas. Pievienojas exercises.js; RouteDemo tos šobrīd neielādē.
// Vieta `from`, `to`, `point` ir metros no lapas kreisā apakšējā stūra. `area` [E, N, platums, augstums] ir Studio kartes apgabals; bez tā lapa ir izdomātais apvidus. `sim` ir dzinēja `grid.simulation` (īstais un mācību mērogs, enkurs).
// Jauno tēmu metodika un pielaides ir priekšlikums, ko pārbauda īpašnieks (docs/ROUTELAB-STATUS.md).
(() => {
    const X = typeof routeExercises !== 'undefined' ? routeExercises : require('./exercises.js'), C = typeof routeCalc !== 'undefined' ? routeCalc : require('../route-tools/calc.js');
    const { pick, whole, n, say } = X.tools, MAPS = [10000, 25000, 50000], W = 5000, H = 4000;
    // Kartes mērogs un, ja režģis ir simulēts, tā dati. Simulācijas mērogu lieto lineālam un noteicējam.
    const sheet = (random, p) => p.area ? { mapScale: p.sim ? p.sim.realScale : p.area.mapScale, area: [p.area.e, p.area.n, p.area.w, p.area.h], ...(p.sim && { sim: p.sim }) } : p.sim ? { mapScale: p.sim.realScale, sim: p.sim } : { mapScale: pick(random, (p.scales || [25000]).filter(s => MAPS.includes(s)).concat((p.scales || []).some(s => MAPS.includes(s)) ? [] : [25000])) };
    const factor = g => g.sim ? g.sim.scale / g.sim.realScale : 1, taskScale = g => g.sim ? g.sim.scale : g.mapScale;
    const grid = (g, [x, y]) => { const e = (g.area ? g.area[0] : X.ORIGIN.e) + x, north = (g.area ? g.area[1] : X.ORIGIN.n) + y, s = g.sim; return s ? { e: s.as.e + (e - s.anchor.e) * s.scale / s.realScale, n: s.as.n + (north - s.anchor.n) * s.scale / s.realScale } : { e, n: north }; };
    const millimetre = g => taskScale(g) / 1000; // 1 mm uz papīra uzdevuma mērogā, metros
    // Divi punkti ar attālumu 25–110 mm uz papīra, bet ne garāku, nekā ietilpst lapā.
    function pair(random, g) { const [w, high2] = g.area ? g.area.slice(2) : [W, H], edge = g.area ? Math.round(w / 1000) * 100 : 500, low = 25 * g.mapScale / 1000, high = Math.min(110 * g.mapScale / 1000, g.area ? w * .7 : 3600, 3600), step = g.mapScale <= 5000 ? 5 : 25, at = () => [whole(random, edge, w - edge, step), whole(random, edge, high2 - edge, step)]; for (;;) { const from = at(), to = at(), far = Math.hypot(to[0] - from[0], to[1] - from[1]); if (far >= low && far <= high) return { from, to }; } }
    // Punkts nav uz režģa līnijas un nav lapas malā.
    function spot(random, g, level) { const step = g.mapScale <= 5000 ? (level === 1 ? 20 : 5) : level === 1 ? 100 : level === 3 ? 10 : 25;
        // Studio kartē režģa līnijas nesākas lapas malā, tāpēc vieta der tikai tad, ja redzams sava kvadrāta kreisais apakšējais stūris un punkts nav uz līnijas.
        if (g.area) { const [, , w, h] = g.area, edge = Math.ceil(w / 20 / step) * step, far = step / 2; for (;;) { const at = [whole(random, edge, w - edge, step), whole(random, edge, h - edge, step)], a = grid(g, at), left = [a.e % 1000, a.n % 1000].map(v => v / factor(g)); if (left.every((v, i) => v <= at[i] - edge / 2 && v >= far && v <= 1000 / factor(g) - far)) return at; } }
        return [whole(random, 1100, W - 1100, step), whole(random, 1100, H - 1100, step)]; }
    const steps = (g, en, metres) => { const mm = metres * 1000 / taskScale(g); return [say(en, `Kartē attālums ir ${n(mm / 10, en)} cm. Mērogā 1:${n(taskScale(g))} viens centimetrs ir ${n(taskScale(g) / 100)} m.`, `On the map the distance is ${n(mm / 10, en)} cm. At 1:${n(taskScale(g))} one centimetre is ${n(taskScale(g) / 100)} m.`), `${n(mm / 10, en)} × ${n(taskScale(g) / 100)} m ≈ ${n(metres, en, 0)} m.`]; };
    const about = (g, en) => g.sim ? say(en, ` Lietojiet mācību režģi 1:${n(g.sim.scale)}.`, ` Use the training grid 1:${n(g.sim.scale)}.`) : say(en, ` Kartes mērogs ir 1:${n(g.mapScale)}.`, ` The map scale is 1:${n(g.mapScale)}.`);
    const within = (value, unit, en) => say(en, `Atbilde der ar kļūdu līdz ${n(value, en)}${unit === '°' ? '' : ' '}${unit}.`, `An error of up to ${n(value, en)}${unit === '°' ? '' : ' '}${unit} is accepted.`);
    const split = (value, step) => [Math.floor(value / step) * step, value - Math.floor(value / step) * step];
    const inside = (a, g, en, tolerance) => { const step = 1000, [e, de] = split(a.e, step), [north, dn] = split(a.n, step); return [`E: ${n(e)} + ${n(de, en, 0)} = ${n(a.e, en, 0)} m.`, `N: ${n(north)} + ${n(dn, en, 0)} = ${n(a.n, en, 0)} m.`, within(tolerance, 'm', en)]; };

    const squareOf = g => { const at = g.point.map((v, i) => [501, 302][i] + Math.floor(v / 1000)); return g.choices.findIndex(c => c[0] === at[0] && c[1] === at[1]); };

    X.extend({
        'map-distance': { topic: 'scale', version: 1, practical: true, input: 'number', unit: 'm', tolerance: millimetre, by: 'map', tools: ['ruler'], title: ['Attāluma mērīšana kartē', 'Measuring a distance on the map'],
            make(random, p) { const g = sheet(random, p); return { ...g, ...pair(random, g) }; },
            answer: g => Math.hypot(g.to[0] - g.from[0], g.to[1] - g.from[1]) * factor(g),
            prompt: (g, en) => say(en, 'Ar lineālu izmēriet attālumu no A līdz B. Cik metru tas ir dabā?', 'Measure the distance from A to B with the ruler. How many metres is that on the ground?') + about(g, en),
            hint: (g, en) => say(en, `Lineāla nulli lieciet uz A un malu pagrieziet pret B. Centimetrus reiziniet ar ${n(taskScale(g) / 100)} m.`, `Put the zero of the ruler on A and turn its edge to B. Multiply the centimetres by ${n(taskScale(g) / 100)} m.`),
            explain: (g, en, tolerance) => [...steps(g, en, Math.hypot(g.to[0] - g.from[0], g.to[1] - g.from[1]) * factor(g)), within(tolerance, 'm', en)] },
        'map-bearing': { topic: 'grid-bearing', version: 1, practical: true, input: 'number', unit: '°', tolerance: 2, circular: true, by: 'angle', tools: ['protractor', 'compass'], title: ['Direkcijas leņķis ar instrumentu', 'Grid bearing with an instrument'],
            make(random, p) { const g = sheet(random, p); return { ...g, ...pair(random, g) }; }, answer: X.bearing,
            prompt: (g, en) => say(en, 'Ar transportieri vai kompasu izmēriet direkcijas leņķi no A uz B.', 'Measure the grid bearing from A to B with the protractor or the compass.'),
            hint: (g, en) => say(en, 'Transportiera centru lieciet uz A, nulli uz augšu pa režģa vertikāli. Kompasam malu lieciet pa līniju no A uz B un skalas līnijas pagrieziet paralēli režģa vertikālēm.', 'Put the protractor centre on A with zero up along the vertical grid lines. With the compass, lay its edge along the line from A to B and turn the dial lines parallel to the vertical grid lines.'),
            explain: (g, en, tolerance) => [say(en, `Leņķis no režģa ziemeļiem pulksteņrādītāja virzienā ir ${n(X.bearing(g), en, 1)}°.`, `The angle clockwise from grid north is ${n(X.bearing(g), en, 1)}°.`), within(tolerance, '°', en)] },
        'map-coordinates': { topic: 'coordinates', version: 1, practical: true, input: 'coordinates', unit: 'm', tolerance: millimetre, by: 'map', tools: ['coordinateScale'], title: ['Koordinātas ar noteicēju', 'Coordinates with the coordinate scale'],
            make(random, p) { const g = sheet(random, p); return { ...g, point: spot(random, g, p.level) }; }, answer: g => grid(g, g.point),
            prompt: (g, en) => say(en, 'Ar koordinātu noteicēju nosakiet punkta A koordinātas metros.', 'Find the coordinates of point A in metres with the coordinate scale.') + about(g, en),
            hint: (g, en) => say(en, `Noteicējam jābūt mērogam 1:${n(taskScale(g))}. Tā stūri lieciet kvadrāta kreisajā apakšējā stūrī un nolasiet metrus līdz punktam pa labi un uz augšu.`, `The coordinate scale must be 1:${n(taskScale(g))}. Put its corner on the lower left corner of the square and read the metres to the point to the right and up.`),
            explain: (g, en, tolerance) => inside(grid(g, g.point), g, en, tolerance) },
        'map-plot': { topic: 'coordinates', version: 1, practical: true, input: 'place', unit: 'm', tolerance: g => 1.5 * g.mapScale / 1000, by: 'map', tools: ['coordinateScale'], title: ['Punkta uzlikšana pēc koordinātām', 'Plotting a point from coordinates'],
            make(random, p) { const g = sheet(random, p); return { ...g, point: spot(random, g, p.level) }; }, answer: g => ({ x: g.point[0], y: g.point[1] }),
            prompt(g, en) { const a = grid(g, g.point); return say(en, `Uzlieciet kartē punktu ar koordinātām E ${n(a.e, en, 0)}, N ${n(a.n, en, 0)}.`, `Plot the point E ${n(a.e, en, 0)}, N ${n(a.n, en, 0)} on the map.`) + about(g, en); },
            hint: (g, en) => say(en, 'Vispirms atrodiet kvadrātu pēc kilometriem, tad ar noteicēju atlieciet metrus pa labi un uz augšu un klikšķiniet tajā vietā.', 'First find the square by its kilometres, then set off the metres to the right and up with the coordinate scale and click there.'),
            explain(g, en, tolerance) { const a = grid(g, g.point), [e, de] = split(a.e, 1000), [north, dn] = split(a.n, 1000); return [say(en, `Kvadrāts sākas līnijās E ${n(e)} un N ${n(north)}.`, `The square starts at the lines E ${n(e)} and N ${n(north)}.`), say(en, `No tām ${n(de, en, 0)} m pa labi un ${n(dn, en, 0)} m uz augšu.`, `From them ${n(de, en, 0)} m to the right and ${n(dn, en, 0)} m up.`), say(en, `Punkts der, ja tas ir ne tālāk par ${n(tolerance / g.mapScale * 1000, en, 1)} mm kartē.`, `The point may be off by up to ${n(tolerance / g.mapScale * 1000, en, 1)} mm on the map.`)]; } },
        'grid-square': { topic: 'topo-maps', version: 1, input: 'choice', tools: [], title: ['Kurā režģa kvadrātā', 'In which grid square'],
            // Punkts ir vismaz 120 m no līnijām, tāpēc kvadrāts ir skaidrs; nepareizie varianti ir blakus kvadrāti un samainīts E un N.
            make(random) { const point = [whole(random, 1, 3), whole(random, 1, 2)].map(square => square * 1000 + whole(random, 120, 880, 20)), [e, north] = point.map((v, i) => [501, 302][i] + Math.floor(v / 1000)); return { point, choices: X.tools.shuffle(random, [[e, north], [e + 1, north], [e, north + 1], [e - 1, north]]) }; },
            answer: g => squareOf(g),
            options: g => g.choices.map(([e, north]) => `E ${e}, N ${north}`),
            prompt: (g, en) => say(en, 'Kurā kilometru kvadrātā ir punkts A?', 'In which kilometre square is point A?'),
            hint: (g, en) => say(en, 'Kvadrātu sauc pēc tā kreisās (E) un apakšējās (N) līnijas.', 'A square is named by its left (E) and lower (N) line.'),
            explain(g, en) { const [e, north] = g.choices[squareOf(g)]; return [say(en, `Pa kreisi no A ir līnija ${e}, zem A ir līnija ${north}.`, `The line to the left of A is ${e}, the line below A is ${north}.`), `E ${e}, N ${north}.`]; } },
        'slope-percent': { topic: 'relief', version: 1, input: 'number', unit: '%', tolerance: 1, tools: ['calculator'], title: ['Nogāzes slīpums', 'Slope of a hillside'],
            make(random, p) { const step = pick(random, [2, 5, 10]); return { step, lines: whole(random, 2, 8), metres: whole(random, 100, 600, p.level === 1 ? 100 : 20) }; },
            answer: g => 100 * g.step * g.lines / g.metres,
            prompt: (g, en) => say(en, `Nogāzē no apakšas līdz augšai ir ${g.lines} horizontāļu atstarpes, solis ir ${g.step} m. Attālums dabā pa horizontāli ir ${g.metres} m. Cik procentu ir vidējais slīpums?`, `From the bottom to the top of a slope there are ${g.lines} contour intervals of ${g.step} m each. The horizontal ground distance is ${g.metres} m. What is the average slope in per cent?`),
            hint: (g, en) => say(en, 'Augstuma starpību daliet ar horizontālo attālumu un reiziniet ar 100.', 'Divide the height difference by the horizontal distance and multiply by 100.'),
            explain: (g, en) => [say(en, `Augstuma starpība: ${g.lines} × ${g.step} m = ${g.lines * g.step} m.`, `Height difference: ${g.lines} × ${g.step} m = ${g.lines * g.step} m.`), `${g.lines * g.step} ÷ ${g.metres} × 100 = ${n(100 * g.step * g.lines / g.metres, en, 1)} %.`] },
        'pace-count': { topic: 'movement', version: 1, input: 'number', unit: 'paces', tolerance: 1, tools: ['calculator'], title: ['Attālums pārsoļos', 'Distance in double paces'],
            make: (random, p) => ({ metres: whole(random, 100, 1500, p.level === 1 ? 100 : 25), per100: whole(random, 55, 75, p.level === 1 ? 5 : 1) }), answer: g => g.metres * g.per100 / 100,
            prompt: (g, en) => say(en, `Jums 100 m ir ${g.per100} pārsoļi. Cik pārsoļu ir ${g.metres} m?`, `You take ${g.per100} double paces per 100 m. How many double paces is ${g.metres} m?`),
            hint: (g, en) => say(en, 'Attālumu daliet ar 100 un reiziniet ar pārsoļu skaitu 100 metros.', 'Divide the distance by 100 and multiply by your paces per 100 m.'),
            explain: (g, en) => [`${g.metres} ÷ 100 × ${g.per100} = ${n(g.metres * g.per100 / 100, en, 1)}.`] },
        'march-time': { topic: 'movement', version: 1, input: 'number', unit: 'min', tolerance: 1, tools: ['calculator'], title: ['Kustības laiks', 'Movement time'],
            make: (random, p) => ({ metres: whole(random, 1000, 9000, p.level === 1 ? 1000 : 250), speedKmh: pick(random, p.level === 1 ? [4, 5, 6] : [3, 3.5, 4, 4.5, 5, 6]) }), answer: g => C.seconds({ metres: g.metres, speedKmh: g.speedKmh }) / 60,
            prompt: (g, en) => say(en, `Cik minūtēs veiksiet ${n(g.metres)} m ar ātrumu ${n(g.speedKmh, en)} km/h?`, `How many minutes does it take to cover ${n(g.metres)} m at ${n(g.speedKmh, en)} km/h?`),
            hint: (g, en) => say(en, 'Attālumu kilometros daliet ar ātrumu un reiziniet ar 60.', 'Divide the distance in kilometres by the speed and multiply by 60.'),
            explain: (g, en) => [`${n(g.metres / 1000, en)} km ÷ ${n(g.speedKmh, en)} km/h × 60 = ${n(g.metres * .06 / g.speedKmh, en, 1)} min.`] }
    });
    Object.assign(X, { taskScale });
})();
if (typeof module !== 'undefined') module.exports = require('./exercises.js');
