// Kopīgā karšu apzīmējumu bibliotēka visai Route saimei (docs/LEARNING-SYMBOLS.md). Dati ir bez lapas un strādā arī Node; zīmē tikai `draw`.
// Noteikums: zīmi ieliek tikai pēc oficiāla avota. Kas avotā nav salasāms, to neizdomā, bet ieraksta trūkstošajos dokumentos.
// ID un sistēmas versija ir uzdevumu ierakstos: izdotu ID nemaina, jauna izdevuma zīmes ir jauna versija blakus vecajai.
const routeSymbols = (() => {
    const INK = '#231f20', EDGE = '#8d8888', ROAD = '#ae433d', WATER = '#36a9e1', POOL = '#b3e7fb', EARTH = '#c0504d', DEEP = '#99d64b', LIGHT = '#ccea9e', GRASS = '#f3f9d9', LEAF = '#3f9f68', BOX = [10, 14, 100, 52];
    const line = (d, stroke = INK, width = 2, more = {}) => ['path', { d, fill: 'none', stroke, 'stroke-width': width, ...more }];
    const fill = (d, color = INK, more = {}) => ['path', { d, fill: color, ...more }], dot = (cx, cy, r, color = INK, more = {}) => ['circle', { cx, cy, r, fill: color, ...more }], ring = (cx, cy, r, stroke = LEAF, width = 1.8) => dot(cx, cy, r, 'none', { stroke, 'stroke-width': width });
    const area = (color, more = {}) => ['rect', { x: BOX[0], y: BOX[1], width: BOX[2], height: BOX[3], fill: color, ...more }], box = (x, y, width, height, color = INK, more = {}) => ['rect', { x, y, width, height, fill: color, ...more }];
    const words = (text, x, y, size, color = INK) => ['text', { x, y, 'font-size': size, 'font-family': 'Arial,Helvetica,sans-serif', 'text-anchor': 'middle', fill: color }, text];
    const FULL = 'M4 40H116', scatter = (make, spots = [[26, 26], [60, 26], [94, 26], [43, 50], [77, 50]]) => spots.flatMap(([x, y]) => make(x, y)), rows = make => [24, 40, 56].flatMap((y, i) => [20, 33, 46, 59, 72, 85, 98].flatMap(x => make(x, y, i)));
    const rays = (r, R, color) => [0, 45, 90, 135, 180, 225, 270, 315].map(a => { const c = Math.cos(a * Math.PI / 180), v = Math.sin(a * Math.PI / 180); return line(`M${(60 + r * c).toFixed(1)} ${(40 + r * v).toFixed(1)}L${(60 + R * c).toFixed(1)} ${(40 + R * v).toFixed(1)}`, color, 2); });
    const road = (width, core = true) => [line(FULL, '#4a4546', width + 2.4), line(FULL, core ? ROAD : '#fff', width)], loose = width => [...road(width, false), line(FULL, ROAD, width, { 'stroke-dasharray': '18 9' })];
    const wet = (x, y) => [[4, -5], [0, 0], [-4, 5]].map(([dx, dy]) => line(`M${x - 9 + dx} ${y + dy}h17`, '#7cc8ee', 2.4)), tree = (x, y) => [ring(x, y, 3.4), line(`M${x + 1} ${y + 3.4}h5`, LEAF, 1.6)], bush = (x, y) => [ring(x, y, 2.6), dot(x, y - 6, 1.6, LEAF), dot(x - 6, y + 4, 1.6, LEAF), dot(x + 6, y + 4, 1.6, LEAF)], reed = (x, y) => [line(`M${x - 5} ${y - 4}L${x} ${y + 3}L${x + 5} ${y - 4}M${x} ${y - 6}V${y + 3}`, LEAF, 1.5)];
    const heath = (x, y) => [line(`M${x - 8} ${y + 3}l9-8M${x - 1} ${y + 7}l9-8`, '#f4a57a', 2.4)];
    const oval = (width, more) => [['ellipse', { cx: 60, cy: 40, rx: 44, ry: 22, fill: 'none', stroke: EARTH, 'stroke-width': width, ...more }], line('M60 18v7M60 62v-7M16 40h7M104 40h-7', EARTH, width)];
    const tower = (body, top) => [body ? dot(60, 54, 8) : ring(60, 54, 7, INK, 2.4), ...top];

    // [id, latviski (vārdi leģendā), angliski (mūsu tulkojums), kategorija, veids, krāsa, zīmējums, vienotrs neatšķiramās]
    const HARD = ['road-3', 'road-2', 'road-1'], SOFT = ['gravel-3', 'gravel-2'], STREAMS = ['water-5', 'water-3', 'water-0'];
    const TOPO50 = [
        ['road-dual', 'Autoceļš ar sadalošo joslu vai nožogojumu', 'Dual carriageway or fenced road', 'transport', 'line', 'red', () => [...road(15), line(FULL, INK, 1.4)]],
        ['road-3', 'Trīs joslu ceļš, ciets segums (7,5 m un platāks)', 'Three-lane road, hard surface (7.5 m or wider)', 'transport', 'line', 'red', () => road(11), HARD],
        ['road-2', 'Divu joslu ceļš, ciets segums (5–7,5 m)', 'Two-lane road, hard surface (5–7.5 m)', 'transport', 'line', 'red', () => road(7), HARD],
        ['road-1', 'Vienas joslas ceļš, ciets segums (šaurāks par 5 m)', 'One-lane road, hard surface (under 5 m)', 'transport', 'line', 'red', () => road(4), HARD],
        ['gravel-3', 'Trīs joslu ceļš, viegls vai irdens segums', 'Three-lane road, light or loose surface', 'transport', 'line', 'red', () => loose(10), SOFT],
        ['gravel-2', 'Divu joslu ceļš, viegls vai irdens segums', 'Two-lane road, light or loose surface', 'transport', 'line', 'red', () => loose(6), SOFT],
        ['gravel-1', 'Vienas joslas ceļš, viegls vai irdens segums', 'One-lane road, light or loose surface', 'transport', 'line', 'red', () => [line(FULL, '#4a4546', 1.6), line(FULL, ROAD, 6, { 'stroke-dasharray': '16 11' })]],
        ['street', 'Iela', 'Street', 'transport', 'line', 'black', () => [line('M4 36H116M4 44H116', '#4a4546', 1.4)]],
        ['earth-road', 'Zemesceļš', 'Earth road', 'transport', 'line', 'black', () => [line(FULL, INK, 1.6)]],
        ['track', 'Iebraukts ceļš', 'Vehicle track', 'transport', 'line', 'black', () => [line(FULL, INK, 1.6, { 'stroke-dasharray': '24 6' })]],
        ['rail-1', 'Platsliežu dzelzceļš, viensliežu', 'Broad-gauge railway, single track', 'transport', 'line', 'black', () => [line(FULL, INK, 6), line('M60 29v22', INK, 2.2)]],
        ['rail-2', 'Platsliežu dzelzceļš, divsliežu', 'Broad-gauge railway, double track', 'transport', 'line', 'black', () => [line(FULL, INK, 6), line('M56 29v22M64 29v22', INK, 2.2)]],
        ['rail-narrow', 'Šaursliežu dzelzceļš', 'Narrow-gauge railway', 'transport', 'line', 'black', () => [line(FULL, INK, 2.8), line('M34 32v16M86 32v16', INK, 1.8)]],
        ['built-dense', 'Dzīvojamā vai multifunkcionālā apbūve, blīva', 'Residential or mixed built-up area, dense', 'culture', 'area', 'red', () => [box(10, 14, 62, 23, '#cc6c58', { stroke: EDGE }), box(78, 14, 32, 23, '#cc6c58', { stroke: EDGE }), box(10, 43, 32, 23, '#cc6c58', { stroke: EDGE }), box(48, 43, 62, 23, '#cc6c58', { stroke: EDGE })]],
        ['built-sparse', 'Dzīvojamā vai multifunkcionālā apbūve, reta vai vidēji blīva', 'Residential or mixed built-up area, sparse or medium', 'culture', 'area', 'orange', () => [box(10, 14, 100, 14, '#fab25f', { stroke: EDGE }), box(10, 34, 20, 32, '#fab25f', { stroke: EDGE }), box(36, 34, 74, 32, '#fab25f', { stroke: EDGE })]],
        ['built-industrial', 'Industriālā apbūve', 'Industrial area', 'culture', 'area', 'grey', () => [area('#bdbcbc', { stroke: EDGE })]],
        ['building', 'Ēka', 'Building', 'culture', 'point', 'black', () => [box(49, 34, 22, 12)]],
        ['homestead', 'Viensēta', 'Homestead', 'culture', 'point', 'orange', () => [box(44, 24, 32, 32, '#e48a3a', { stroke: INK, 'stroke-width': 1.4 }), box(53, 34, 14, 12)]],
        ['building-notable', 'Nozīmīga ēka', 'Notable building', 'culture', 'point', 'black', () => [box(42, 27, 36, 26, '#fff', { stroke: INK, 'stroke-width': 1.6 }), box(52, 34, 16, 12)]],
        ['hospital', 'Slimnīca', 'Hospital', 'culture', 'point', 'black', () => [box(42, 24, 36, 32), fill('M56 29h8v7h7v8h-7v7h-8v-7h-7v-8h7z', '#fff')]],
        ['church', 'Baznīca', 'Church', 'culture', 'point', 'black', () => [line('M60 18v44M38 40h44', INK, 4), line('M54 19h12M54 61h12M39 34v12M81 34v12', INK, 3)]],
        ['mast', 'Sakaru tornis', 'Communication tower', 'culture', 'point', 'black', () => tower(true, [line('M60 46V18M50 18h20M53 25h14', INK, 2.6)])],
        ['tower', 'Nekomunikāciju tornis', 'Tower, not for communication', 'culture', 'point', 'black', () => tower(false, [line('M55 48L60 20l5 28', INK, 2.2)])],
        ['water-tower', 'Ūdenstornis', 'Water tower', 'culture', 'point', 'black', () => tower(true, [line('M54 48L60 20l6 28', INK, 2.2)])],
        ['tower-control', 'Kontroles vai vadības tornis', 'Control tower', 'culture', 'point', 'black', () => [ring(60, 40, 12, INK, 2.2), dot(60, 40, 4), line('M60 28v-9M60 52v9M48 40h-9M72 40h9', INK, 2.2)]],
        ['radar', 'Radars', 'Radar', 'culture', 'point', 'black', () => [ring(60, 40, 18, INK, 2), ring(60, 40, 11, INK, 2), dot(60, 40, 3), line('M60 40V24', INK, 2)]],
        ['dish', 'Paraboliskā antena', 'Satellite dish', 'culture', 'point', 'black', () => [fill('M50 60l11-20 11 20z'), line('M44 34a16 16 0 0 1 14-10M40 28a22 22 0 0 1 17-11M47 40a10 10 0 0 1 11-9', INK, 2)]],
        ['chimney', 'Dūmenis', 'Chimney', 'culture', 'point', 'black', () => [fill('M56 60L58 18h4l2 42z'), line('M44 60h32', INK, 2.4)]],
        ['geodetic', 'Ģeodēziskais punkts', 'Geodetic point', 'culture', 'point', 'black', () => [line('M60 20L82 58H38z', INK, 2.4), dot(60, 46, 2.6)]],
        ['monument', 'Piemineklis', 'Monument', 'culture', 'point', 'black', () => [line('M42 58h36M51 58V32a9 9 0 0 1 18 0v26', INK, 2.4)]],
        ['tank', 'Tvertne', 'Tank', 'culture', 'point', 'black', () => [ring(60, 40, 11, INK, 2), line('M52 47l15-15M56 50l13-13', INK, 2)]],
        ['wind-turbine', 'Vēja ģenerators', 'Wind turbine', 'culture', 'point', 'black', () => [line('M60 30v30h15M44 24l32 13M76 24L44 37', INK, 2.2)]],
        ['cemetery', 'Kapsēta', 'Cemetery', 'culture', 'point', 'black', () => [box(40, 26, 40, 28, '#fff', { stroke: INK, 'stroke-width': 2 }), line('M60 32v16M52 40h16', INK, 2)]],
        ['quarry', 'Karjers', 'Quarry', 'culture', 'point', 'black', () => [line('M49 20l17 34M71 20L54 54', INK, 2.2), line('M66 50l5 8M54 50l-5 8', INK, 7)]],
        ['chapel', 'Kapliča', 'Chapel', 'culture', 'point', 'black', () => [box(49, 38, 22, 20), line('M60 38V18M51 26h18', INK, 2.4)]],
        ['ruins', 'Drupas', 'Ruins', 'culture', 'point', 'black', () => [0, 1, 2, 3].flatMap(i => [0, 1, 2, 3].filter(j => i % 3 === 0 || j % 3 === 0).map(j => box(46 + i * 8, 26 + j * 8, 4, 4)))],
        ['helipad', 'Helikopteru nosēšanās laukums', 'Helicopter landing site', 'culture', 'point', 'black', () => [ring(60, 40, 22, INK, 2.2), line('M51 28v24M69 28v24M51 40h18', INK, 4)]],
        ['windmill', 'Vējdzirnavas', 'Windmill', 'culture', 'point', 'black', () => [line('M52 62l6-28h4l6 28z', INK, 2.2), line('M46 20l28 22M74 20L46 42', INK, 2.2)]],
        ['watermill', 'Ūdensdzirnavas', 'Watermill', 'culture', 'point', 'black', () => [ring(60, 40, 10, INK, 2.2), ...rays(12, 20, INK)]],
        ['power', 'Elektropārvades līnija', 'Power line', 'culture', 'line', 'black', () => [line(FULL, INK, 1.4), box(18, 34, 5, 12), fill('M53 40l11-5v10z'), box(97, 34, 5, 12)]],
        ['water-25', 'Ūdenstece, 25 m un platāka', 'Watercourse, 25 m or wider', 'water', 'area', 'blue', () => [fill('M6 24L114 31V49L6 56z', POOL, { stroke: WATER, 'stroke-width': 2 })]],
        ['water-5', 'Ūdenstece, 5–25 m', 'Watercourse, 5–25 m', 'water', 'line', 'blue', () => [line(FULL, WATER, 6)], STREAMS],
        ['water-3', 'Ūdenstece, 3–5 m', 'Watercourse, 3–5 m', 'water', 'line', 'blue', () => [line(FULL, WATER, 3.6)], STREAMS],
        ['water-0', 'Ūdenstece, šaurāka par 3 m', 'Watercourse, under 3 m', 'water', 'line', 'blue', () => [line(FULL, WATER, 1.6)], STREAMS],
        ['shore', 'Krasta līnija', 'Shoreline', 'water', 'line', 'blue', () => [fill('M4 34C34 26 52 44 80 38S108 34 116 38V70H4z', POOL), line('M4 34C34 26 52 44 80 38S108 34 116 38', WATER, 2)]],
        ['bridge-road', 'Autoceļa tilts', 'Road bridge', 'water', 'point', 'black', () => [line('M18 22l10 8h64l10-8M18 58l10-8h64l10 8', INK, 2.4)]],
        ['bridge-rail', 'Dzelzceļa tilts', 'Railway bridge', 'water', 'point', 'black', () => [line('M18 26l10 8h64l10-8M18 54l10-8h64l10 8', INK, 2.4), line('M28 40h64', INK, 5)]],
        ['bridge-foot', 'Gājēju tilts', 'Footbridge', 'water', 'point', 'black', () => [line('M20 29l11 11-11 11M100 29L89 40l11 11M31 40h58', INK, 2.2)]],
        ['height', 'Augstumatzīme', 'Spot height', 'relief', 'point', 'black', () => [words('82.4', 60, 40, 24), dot(60, 54, 3.4)]],
        ['contour-index', 'Uzsvērtā horizontāle', 'Index contour', 'relief', 'line', 'brown', () => [line('M4 48C34 24 78 24 116 44', EARTH, 3.4)], ['contour']],
        ['contour', 'Pamathorizontāle', 'Contour', 'relief', 'line', 'brown', () => [line('M4 48C34 24 78 24 116 44', EARTH, 1.4)], ['contour-index']],
        ['contour-half', 'Pushorizontāle', 'Intermediate contour', 'relief', 'line', 'brown', () => [line('M4 48C34 24 78 24 116 44', EARTH, 1.4, { 'stroke-dasharray': '26 7' })]],
        ['hollow-index', 'Iedobuma uzsvērtā horizontāle', 'Index contour of a hollow', 'relief', 'line', 'brown', () => oval(3.4), ['hollow']],
        ['hollow', 'Iedobuma pamathorizontāle', 'Contour of a hollow', 'relief', 'line', 'brown', () => oval(1.4), ['hollow-index']],
        ['hollow-half', 'Iedobuma pushorizontāle', 'Intermediate contour of a hollow', 'relief', 'line', 'brown', () => oval(1.4, { 'stroke-dasharray': '46 9' })],
        ['cave', 'Alas atvere vai ieeja', 'Cave entrance', 'relief', 'point', 'black', () => [line('M42 48h10V42a8 8 0 0 1 16 0v6h10', INK, 2.4)]],
        ['cutting', 'Ierakums', 'Cutting', 'relief', 'line', 'brown', () => [line('M8 24H112M8 56H112', EARTH, 2.2), line(Array.from({ length: 7 }, (_, i) => `M${14 + i * 15} 24v9M${21 + i * 15} 56v-9`).join(''), EARTH, 2)]],
        ['knoll', 'Uzkalns', 'Knoll', 'relief', 'point', 'brown', () => [ring(60, 40, 10, EARTH, 2.2), ...rays(11, 17, EARTH)]],
        ['cliff', 'Krauja', 'Steep bank', 'relief', 'line', 'brown', () => [line('M6 36H114', EARTH, 2.4), line(Array.from({ length: 14 }, (_, i) => `M${8 + i * 8} 36v11`).join(''), EARTH, 1.8)]],
        ['embankment', 'Dambis, aizsargvalnis', 'Embankment, dyke', 'relief', 'line', 'brown', () => [line(FULL, EARTH, 2.4), line(Array.from({ length: 8 }, (_, i) => `M${11 + i * 14} 30v20`).join(''), EARTH, 2)]],
        ['forest', 'Mežs, blīvs', 'Forest, dense', 'vegetation', 'area', 'green', () => [area(DEEP)]],
        ['forest-open', 'Mežs, rets', 'Forest, open', 'vegetation', 'area', 'green', () => [area(LIGHT), ...scatter(tree)], ['forest-young']],
        ['clearing', 'Izcirtums', 'Clearing', 'vegetation', 'area', 'green', () => [area(LIGHT), ...scatter((x, y) => [line(`M${x + 4} ${y - 7}L${x - 3} ${y + 6}h7`, LEAF, 1.6)])]],
        ['forest-young', 'Jaunaudze', 'Young forest', 'vegetation', 'area', 'green', () => [area(LIGHT), ...scatter((x, y) => [ring(x, y, 3.4)])], ['forest-open']],
        ['shrubs', 'Krūmājs', 'Shrubs', 'vegetation', 'area', 'green', () => [area(LIGHT), ...scatter(bush, [[38, 40], [82, 40]])]],
        ['park', 'Parks', 'Park', 'vegetation', 'area', 'green', () => [area(LIGHT), ...rows((x, y, i) => [dot(x + (i % 2 ? 6 : 0), y, 1.7, LEAF)])]],
        ['orchard', 'Augļu dārzs', 'Orchard', 'vegetation', 'area', 'green', () => [area('#fff', { stroke: EDGE, 'stroke-width': 1.6, 'stroke-dasharray': '16 5' }), ...rows((x, y) => [ring(x, y, 3, LEAF, 1.6)])]],
        ['berries', 'Ogulājs', 'Berry plantation', 'vegetation', 'area', 'green', () => [area('#fff', { stroke: EDGE, 'stroke-width': 1.6, 'stroke-dasharray': '16 5' }), ...rows((x, y) => [dot(x, y, 2, LEAF)])]],
        ['allotments', 'Mazdārziņi', 'Allotment gardens', 'vegetation', 'area', 'green', () => [area('#a6dea1', { stroke: EDGE, 'stroke-width': 1.6, 'stroke-dasharray': '16 5' })]],
        ['grass', 'Zālājs', 'Grassland', 'vegetation', 'area', 'yellow', () => [area(GRASS)]],
        ['grass-trees', 'Zālājs ar kokiem', 'Grassland with trees', 'vegetation', 'area', 'yellow', () => [area(GRASS), ...scatter((x, y) => [ring(x, y, 3.4)], [[32, 26], [88, 26], [60, 52]])]],
        ['bog', 'Augstais purvs', 'Raised bog', 'vegetation', 'area', 'blue', () => scatter(wet)],
        ['fen', 'Zemais purvs', 'Fen', 'vegetation', 'area', 'blue', () => [...scatter(wet, [[26, 26], [94, 26], [60, 52]]), ...scatter(reed, [[60, 26], [28, 54], [92, 54]])]],
        ['forest-wet', 'Meža purvs', 'Forest swamp', 'vegetation', 'area', 'green', () => [area(DEEP), ...scatter(wet, [[32, 28], [88, 28], [60, 52]])]],
        ['heath', 'Virsājs', 'Heath', 'vegetation', 'area', 'orange', () => scatter(heath)],
        ['heath-trees', 'Virsājs ar kokiem', 'Heath with trees', 'vegetation', 'area', 'orange', () => [...scatter(heath), ...scatter((x, y) => [ring(x, y, 3.4)], [[43, 26], [77, 26], [60, 50]])]],
        ['tree-lone', 'Atsevišķs koks ar orientiera nozīmi', 'Lone tree used as a landmark', 'vegetation', 'point', 'green', () => [line('M60 18L51 48h18zM60 18v42h12', LEAF, 2.4)]],
        ['tree-group', 'Koku puduris', 'Group of trees', 'vegetation', 'point', 'green', () => [ring(54, 40, 9, LEAF, 2.2), ring(73, 40, 4.6, LEAF, 2.2)]],
        ['tree-row', 'Koku rinda', 'Row of trees', 'vegetation', 'line', 'green', () => [18, 46, 74, 102].map(x => ring(x, 40, 4.4, LEAF, 2.4))],
        ['shelterbelt', 'Koku aizsargjosla', 'Shelterbelt', 'vegetation', 'line', 'green', () => [line(FULL, DEEP, 9)]],
        ['border-state', 'Valsts robeža', 'State border', 'borders', 'line', 'purple', () => [box(4, 24, 112, 32, '#d6acdb'), line(FULL, INK, 5, { 'stroke-dasharray': '26 6 5 6 5 6' })]],
        ['border-region', '1. līmeņa administratīvā robeža', 'First-level administrative boundary', 'borders', 'line', 'black', () => [line(FULL, INK, 2.6, { 'stroke-dasharray': '24 6 5 6' })]],
        ['border-reserve', 'Dabas rezervāta robeža', 'Nature reserve boundary', 'borders', 'line', 'green', () => [line(FULL, LEAF, 3, { 'stroke-dasharray': '24 6 5 6' })], ['border-park']],
        ['border-park', 'Nacionālā parka robeža', 'National park boundary', 'borders', 'line', 'green', () => [line(FULL, LEAF, 3, { 'stroke-dasharray': '32 6 5 6 5 6' })], ['border-reserve']],
        ['border-range', 'Militārā poligona robeža', 'Military training area boundary', 'borders', 'line', 'orange', () => [line('M6 46H114M7 46V35M42 46V35M78 46V35M113 46V35', '#f3914c', 3)]]
    ];
    const KINDS = { area: ['Laukuma zīme: robeža un platība ir kartes mērogā.', 'Area symbol: outline and extent are to scale.'], line: ['Līnijas zīme: garums ir mērogā, platums ne.', 'Line symbol: the length is to scale, the width is not.'], point: ['Punkta zīme: tā ir lielāka par objektu kartes mērogā.', 'Point symbol: it is larger than the object at map scale.'], description: ['Kontrolpunkta apraksta zīme: tā ir leģendā, nevis kartē.', 'Control description symbol: it is in the description sheet, not on the map.'] };
    const SYSTEMS = [{
        id: 'lgia-topo50', version: '3', title: ['LĢIA topogrāfiskā karte 1:50 000, 3. izdevums', 'LGIA topographic map 1:50 000, 3rd edition'], scales: [50000], kind: 'topographic',
        // Uz īpašnieka atsūtītā leģendas attēla izdevuma nav; 3. izdevums un mērogs nolasīts no tā paša attēla faila nosaukuma V2 repozitorijā (topo503izd).
        confirmed: false, note: ['Izdevums vēl jāapstiprina.', 'The edition is still to be confirmed.'],
        source: { title: ['Latvijas Ģeotelpiskās informācijas aģentūra, kartes leģenda', 'Latvian Geospatial Information Agency, map legend'], url: 'https://www.lgia.gov.lv/lv/topografiskas-kartes-m-150-000' }, terms: ['Izmantošanas nosacījumi jāprecizē LĢIA.', 'Terms of use are to be confirmed with LGIA.'],
        categories: [['transport', 'Transporta tīkls', 'Transport'], ['culture', 'Kultūrvides objekti', 'Built features'], ['water', 'Hidrogrāfija', 'Water'], ['relief', 'Reljefs', 'Relief'], ['vegetation', 'Veģetācija', 'Vegetation'], ['borders', 'Robežas', 'Boundaries']].map(([id, ...title]) => ({ id, title })),
        items: TOPO50.map(([id, lv, en, category, kind, colour, shapes, alike = []]) => ({ id, title: [lv, en], explain: KINDS[kind], category, kind, colour, alike: alike.filter(other => other !== id), photo: null, fragment: null, shapes }))
    }];
    const DEFAULT = { system: 'lgia-topo50', version: '3' };

    const fail = code => Object.assign(Error(code), { code });
    // Bez versijas dod jaunāko; uzdevumā vienmēr ieraksta konkrēto.
    function find({ system = DEFAULT.system, version = null } = {}) { const found = SYSTEMS.filter(item => item.id === system && (version === null || item.version === version)).at(-1); if (!found) throw fail('symbol-system'); return found; }
    const latest = system => find({ system }).version;
    // Pieslēdz Studio komplektus (symbols-studio.js). Esošu versiju nepārraksta, tāpēc izdotie uzdevumi rāda to pašu zīmi.
    function connect(more, main) { for (const system of more) if (!SYSTEMS.some(x => x.id === system.id && x.version === system.version)) SYSTEMS.push({ ...system, items: system.items.map(x => ({ explain: KINDS[x.kind], ...x })) }); if (main) { find(main); Object.assign(DEFAULT, main); } }
    const open = ({ items, ...rest }) => JSON.parse(JSON.stringify(rest));
    const item = (id, where) => { const found = find(where).items.find(x => x.id === id); if (!found) throw fail('symbol'); return found; };
    const plain = ({ shapes, svg, ...rest }) => JSON.parse(JSON.stringify(rest));
    const list = ({ scale = null, categories = null, ...where } = {}) => { const system = find(where); return scale && !system.scales.includes(scale) ? [] : system.items.filter(x => !categories || categories.includes(x.category)).map(plain); };
    const escape = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    // Zīmējumā nav nosaukuma vai ID, lai kontrolētā darbā to varētu pārvērst attēlā un atbilde neaizietu līdzi.
    const markup = (id, where) => item(id, where).svg ? item(id, where).svg().replace(' aria-hidden="true"', '').replace(/viewBox="(\S+) (\S+) (\S+) (\S+)"[^>]*>/, (all, x, y, w, h) => `${all}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ffffff"/>`) : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"><rect width="120" height="80" fill="#ffffff"/>' + item(id, where).shapes().map(([tag, attributes, text = '']) => `<${tag}${Object.entries(attributes).map(([k, v]) => ` ${k}="${escape(v)}"`).join('')}>${escape(text)}</${tag}>`).join('') + '</svg>';
    const draw = (id, where) => document.importNode(new DOMParser().parseFromString(markup(id, where), 'image/svg+xml').documentElement, true);
    return { DEFAULT, KINDS, latest, connect, systems: () => SYSTEMS.map(open), list, get: (id, where) => plain(item(id, where)), draw, markup };
})();
if (typeof module !== 'undefined') module.exports = routeSymbols;
