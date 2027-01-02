// Ģeneratoru melnraksts tēmām «Reljefs», «Platība» un «Teritorijas plānošana» (docs/TERRAIN-LEARNING.md). Līgums ir tāds pats kā
// apps/learning-content/practical.js, tāpēc pēc metodikas apstiprināšanas to pārņem ar `X.extend(...)`. Moduļi šo failu neielādē.
module.exports = X => {
    const { pick, whole, n, say } = X.tools, deg = Math.PI / 180;
    const ha = m2 => m2 / 10000, SCALES = [5000, 10000, 25000, 50000];
    return {
        'height-difference': { topic: 'relief', version: 1, input: 'number', unit: 'm', tolerance: 0, tools: [], title: ['Augstuma starpība', 'Height difference'],
            make(random, p) { const step = pick(random, p.level === 1 ? [5, 10] : [2, 5, 10]), base = whole(random, 4, 30) * 5 * step, a = whole(random, -4, 4), b = whole(random, 1, p.level === 3 ? 9 : 5) * pick(random, [-1, 1]); return { step, from: base + a * step, to: base + (a + b) * step }; },
            answer: g => g.to - g.from,
            prompt: (g, en) => say(en, `Punkts A ir uz ${g.from} m horizontāles, punkts B uz ${g.to} m horizontāles. Par cik metriem B ir augstāk nekā A? Ja B ir zemāk, rakstiet mīnusu.`, `Point A is on the ${g.from} m contour, point B on the ${g.to} m contour. How many metres higher is B than A? Write a minus if B is lower.`),
            hint: (g, en) => say(en, 'No galamērķa augstuma atņemiet sākuma augstumu.', 'Subtract the starting height from the height of the destination.'),
            explain: (g, en) => [`${g.to} − ${g.from} = ${n(g.to - g.from, en, 0)} m.`, g.to > g.from ? say(en, 'No A uz B ir jākāpj.', 'From A to B you climb.') : say(en, 'No A uz B ir jāiet lejup.', 'From A to B you descend.')] },
        'height-between': { topic: 'relief', version: 1, input: 'number', unit: 'm', tolerance: 1, tools: ['ruler', 'calculator'], title: ['Augstums starp horizontālēm', 'Height between contour lines'],
            make(random, p) { const step = pick(random, [5, 10]), gapMm = whole(random, 5, 20), part = p.level === 1 ? .5 : whole(random, 1, 4) / 5; return { step, low: whole(random, 8, 40) * step, gapMm: p.level === 1 ? gapMm * 2 : gapMm * 5 / 5, fromLowMm: p.level === 1 ? gapMm : Math.round(gapMm * part * 10) / 10 }; },
            answer: g => g.low + g.step * g.fromLowMm / g.gapMm,
            prompt: (g, en) => say(en, `Punkts ir starp ${g.low} m un ${g.low + g.step} m horizontāli. Attālums starp tām kartē ir ${n(g.gapMm, en)} mm, no zemākās līdz punktam ${n(g.fromLowMm, en)} mm. Cik augstu aptuveni ir punkts?`, `The point lies between the ${g.low} m and ${g.low + g.step} m contours. They are ${n(g.gapMm, en)} mm apart on the map, and the point is ${n(g.fromLowMm, en)} mm from the lower one. About how high is the point?`),
            hint: (g, en) => say(en, 'Kāda daļa no attāluma starp horizontālēm ir noieta? Tāda pati daļa ir no soļa.', 'What share of the gap between the contours has been covered? Take the same share of the interval.'),
            explain: (g, en) => [`${n(g.fromLowMm, en)} ÷ ${n(g.gapMm, en)} × ${g.step} m = ${n(g.step * g.fromLowMm / g.gapMm, en, 1)} m.`, `${g.low} + ${n(g.step * g.fromLowMm / g.gapMm, en, 1)} = ${n(g.low + g.step * g.fromLowMm / g.gapMm, en, 1)} m.`, say(en, 'Tas ir tuvinājums: starp horizontālēm nogāze var nebūt vienmērīga.', 'This is an estimate: the slope between contours may not be even.')] },
        'slope-degrees': { topic: 'relief', version: 1, input: 'number', unit: '°', tolerance: .5, tools: ['calculator'], title: ['Slīpums grādos', 'Slope in degrees'],
            make: (random, p) => ({ rise: whole(random, 5, 60, 5), metres: whole(random, 100, 400, p.level === 1 ? 100 : 20) }),
            answer: g => Math.atan(g.rise / g.metres) / deg,
            prompt: (g, en) => say(en, `Augstuma starpība ir ${g.rise} m, horizontālais attālums ${g.metres} m. Cik grādu ir nogāzes slīpums?`, `The height difference is ${g.rise} m and the horizontal distance ${g.metres} m. What is the slope in degrees?`),
            hint: (g, en) => say(en, 'Slīpums grādos ir arktangenss no augstuma starpības, dalītas ar horizontālo attālumu.', 'The slope in degrees is the arctangent of the height difference divided by the horizontal distance.'),
            explain: (g, en) => [`arctan(${g.rise} ÷ ${g.metres}) = ${n(Math.atan(g.rise / g.metres) / deg, en, 1)}°.`, say(en, `Tas pats procentos: ${n(100 * g.rise / g.metres, en, 1)} %. 45° ir 100 %, nevis 50 %.`, `The same in per cent: ${n(100 * g.rise / g.metres, en, 1)} %. 45° is 100 %, not 50 %.`)] },
        'slope-length': { topic: 'relief', version: 1, input: 'number', unit: 'm', tolerance: 1, tools: ['calculator'], title: ['Ceļa garums nogāzē', 'Distance along the slope'],
            make: (random, p) => ({ rise: whole(random, 20, 120, 10), metres: whole(random, 200, 800, p.level === 1 ? 100 : 20) }),
            answer: g => Math.hypot(g.rise, g.metres),
            prompt: (g, en) => say(en, `Kartē izmērīts attālums ir ${g.metres} m, augstuma starpība ${g.rise} m. Cik garš ir ceļš pa vienmērīgu nogāzi?`, `The distance measured on the map is ${g.metres} m and the height difference ${g.rise} m. How long is the way along an even slope?`),
            hint: (g, en) => say(en, 'Kartes attālums un augstuma starpība ir taisnleņķa trijstūra katetes.', 'The map distance and the height difference are the legs of a right triangle.'),
            explain: (g, en) => [`√(${g.metres}² + ${g.rise}²) = ${n(Math.hypot(g.rise, g.metres), en, 1)} m.`, say(en, `Starpība ar karti ir ${n(Math.hypot(g.rise, g.metres) - g.metres, en, 1)} m.`, `The difference from the map is ${n(Math.hypot(g.rise, g.metres) - g.metres, en, 1)} m.`)] },
        'area-rectangle': { topic: 'area', version: 1, input: 'number', unit: 'ha', tolerance: .01, tools: ['calculator'], title: ['Laukuma platība hektāros', 'Area in hectares'],
            make: (random, p) => ({ width: whole(random, 20, 400, p.level === 1 ? 20 : 5), height: whole(random, 20, 400, p.level === 1 ? 50 : 5) }),
            answer: g => ha(g.width * g.height),
            prompt: (g, en) => say(en, `Taisnstūra laukums ir ${g.width} m × ${g.height} m. Cik hektāru tas ir?`, `A rectangular area is ${g.width} m × ${g.height} m. How many hectares is it?`),
            hint: (g, en) => say(en, 'Sareiziniet malas un daliet ar 10 000: 1 ha ir 100 m × 100 m.', 'Multiply the sides and divide by 10 000: 1 ha is 100 m × 100 m.'),
            explain: (g, en) => [`${g.width} × ${g.height} = ${n(g.width * g.height)} m².`, `${n(g.width * g.height)} ÷ ${n(10000)} = ${n(ha(g.width * g.height), en, 2)} ha.`] },
        'area-map': { topic: 'area', version: 1, input: 'number', unit: 'ha', tolerance: g => Math.max(.01, Math.round(.02 * ha(g.widthMm * g.heightMm * (g.scaleDenominator / 1000) ** 2) * 100) / 100), tools: ['ruler', 'calculator'], title: ['Platība pēc kartes', 'Area from a map'],
            make: (random, p) => ({ scaleDenominator: pick(random, p.scales?.length ? p.scales : SCALES), widthMm: whole(random, 10, 80, p.level === 1 ? 10 : 1), heightMm: whole(random, 10, 80, p.level === 1 ? 10 : 1) }),
            answer: g => ha(g.widthMm * g.heightMm * (g.scaleDenominator / 1000) ** 2),
            prompt: (g, en) => say(en, `Kartē 1:${n(g.scaleDenominator)} taisnstūra lauks ir ${g.widthMm} mm × ${g.heightMm} mm. Cik hektāru tas ir dabā?`, `On a 1:${n(g.scaleDenominator)} map a rectangular field is ${g.widthMm} mm × ${g.heightMm} mm. How many hectares is it on the ground?`),
            hint: (g, en) => say(en, 'Vispirms katru malu pārvērtiet metros, tikai tad reiziniet.', 'First turn each side into metres, only then multiply.'),
            explain(g, en) { const m = g.scaleDenominator / 1000, [a, b] = [g.widthMm * m, g.heightMm * m]; return [say(en, `1 mm kartē ir ${n(m)} m dabā: malas ir ${n(a)} m un ${n(b)} m.`, `1 mm on the map is ${n(m)} m on the ground: the sides are ${n(a)} m and ${n(b)} m.`), `${n(a)} × ${n(b)} ÷ ${n(10000)} = ${n(ha(a * b), en, 2)} ha.`, say(en, 'Platība mainās ar mēroga kvadrātu: divreiz sīkākā mērogā tas pats laukums kartē dabā ir četrreiz lielāks.', 'Area changes with the square of the scale: at half the scale the same patch on the map is four times larger on the ground.')]; } },
        'perimeter': { topic: 'area', version: 1, input: 'number', unit: 'm', tolerance: 0, tools: ['calculator'], title: ['Perimetrs', 'Perimeter'],
            make: (random, p) => ({ sides: Array.from({ length: p.level === 1 ? 4 : pick(random, [4, 5, 6]) }, () => 0), base: whole(random, 40, 200, 10), seed: whole(random, 1, 5) }),
            answer: g => perimeter(g).reduce((a, b) => a + b, 0),
            prompt: (g, en) => say(en, `Nometnes laukuma malas ir ${perimeter(g).join(' m, ')} m. Cik metru lentes vajag, lai to norobežotu?`, `The sides of a camp area are ${perimeter(g).join(' m, ')} m. How many metres of tape are needed to mark it off?`),
            hint: (g, en) => say(en, 'Perimetrs ir visu malu summa.', 'The perimeter is the sum of all sides.'),
            explain: (g, en) => [`${perimeter(g).join(' + ')} = ${n(perimeter(g).reduce((a, b) => a + b, 0), en, 0)} m.`] },
        'site-choice': { topic: 'terrain-planning', version: 1, input: 'choice', tools: ['calculator'], title: ['Vietas izvēle', 'Choosing a site'],
            // Tieši viena vieta izpilda abus nosacījumus; pārējās kļūdās katra citā.
            make(random, p) { const needHa = whole(random, 4, 12) / 10, maxSlope = pick(random, [5, 8, 10]), side = k => Math.ceil(Math.sqrt(needHa * k * 10000) / 5) * 5, flat = () => whole(random, 1, maxSlope - 2), steep = () => whole(random, maxSlope + 3, maxSlope + 12);
                const site = (size, slope) => ({ width: side(size) + 10, height: side(size), rise: Math.round(slope * side(size)) / 100 });
                const list = [site(1.25, flat()), site(.6, flat()), site(1.5, steep()), ...(p.level === 3 ? [site(.7, steep())] : [])]; return { needHa, maxSlope, sites: X.tools.shuffle(random, list) }; },
            answer: g => g.sites.findIndex(s => fits(s, g)), options: (g, en) => g.sites.map((s, i) => `${say(en, 'Vieta', 'Site')} ${i + 1}: ${s.width} × ${s.height} m, ${say(en, 'kritums pa īsāko malu', 'fall along the shorter side')} ${n(s.rise, en, 1)} m`),
            prompt: (g, en) => say(en, `Nometnei vajag vismaz ${n(g.needHa, en)} ha un slīpumu ne lielāku par ${g.maxSlope} %. Kura vieta der?`, `A camp needs at least ${n(g.needHa, en)} ha and a slope of no more than ${g.maxSlope} %. Which site is suitable?`),
            hint: (g, en) => say(en, 'Katrai vietai aprēķiniet platību hektāros un slīpumu procentos.', 'For each site work out the area in hectares and the slope in per cent.'),
            explain: (g, en) => g.sites.map((s, i) => `${say(en, 'Vieta', 'Site')} ${i + 1}: ${n(ha(s.width * s.height), en, 2)} ha, ${n(100 * s.rise / s.height, en, 1)} %${fits(s, g) ? ' ✓' : ''}`) }
    };
    function fits(s, g) { return ha(s.width * s.height) >= g.needHa && 100 * s.rise / s.height <= g.maxSlope; }
    function perimeter({ sides, base, seed }) { return sides.map((_, i) => base + (i * seed * 7 + i * i * 5) % 60); }
};
