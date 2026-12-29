// Izdomāts apvidus mācībām: karte, kuru zīmē programma, tāpēc tai nav svešu autortiesību un visas atbildes ir zināmas.
// Vieta ir metros no kartes kreisā apakšējā stūra. To lieto RouteTools demonstrācijas lapa un mācību tēmas.
const routeTerrain = (() => {
    const W = 5000, H = 4000;
    const HILLS = [[1250, 2900, 62, 620, 480], [1720, 2480, 34, 420, 380], [3900, 3050, 48, 560, 640], [3300, 900, 26, 700, 420], [600, 900, 22, 520, 520], [4600, 1500, 18, 400, 500]];
    const HOLLOWS = [[2700, 2050, 16, 640, 900], [2300, 3500, 10, 500, 300]];
    const height = (x, y) => 40 + HILLS.reduce((sum, [cx, cy, up, sx, sy]) => sum + up * Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2) / 2), 0)
        - HOLLOWS.reduce((sum, [cx, cy, down, sx, sy]) => sum + down * Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2) / 2), 0);
    const FORESTS = [[[120, 2250], [420, 3700], [1500, 3860], [2050, 3300], [1900, 2700], [1350, 2150], [700, 2050]], [[3350, 2350], [3250, 3300], [3700, 3850], [4750, 3750], [4880, 2700], [4300, 2280]], [[2700, 280], [2650, 900], [3150, 1240], [3850, 1120], [4000, 480], [3400, 180]]];
    const LAKE = [[2520, 1650], [2380, 1900], [2460, 2200], [2700, 2330], [2920, 2180], [2940, 1880], [2780, 1660]];
    const MARSH = [[2080, 1250], [1980, 1560], [2260, 1640], [2460, 1480], [2380, 1240]];
    const RIVER = [[2760, 4000], [2640, 3500], [2780, 3000], [2660, 2640], [2700, 2330]], STREAM = [[2640, 1660], [2560, 1200], [2300, 800], [2360, 380], [2200, 0]];
    const ROAD = [[0, 1500], [900, 1420], [1700, 1080], [2500, 1010], [3350, 1420], [4100, 1880], [5000, 2020]];
    const TRACK = [[1700, 1080], [1620, 1800], [1880, 2300], [2660, 2640], [3300, 2150], [4100, 1880]], PATH = [[1880, 2300], [1480, 2660], [1250, 2900]];
    const POWER = [[300, 0], [1200, 700], [2300, 640], [4000, 1500], [5000, 1300]];
    // Punkti ar zināmu vietu; nosaukumi ir latviski un angliski.
    const PLACES = [
        { id: 'summit', at: [1250, 2900], name: ['Paugura virsotne', 'Hill top'] }, { id: 'junction', at: [1700, 1080], name: ['Ceļu krustojums', 'Road junction'] },
        { id: 'bridge', at: [2660, 2640], name: ['Tilts pār upi', 'Bridge over the river'] }, { id: 'church', at: [3350, 1560], name: ['Baznīca', 'Church'] },
        { id: 'tower', at: [3900, 3050], name: ['Novērošanas tornis', 'Observation tower'] }, { id: 'bend', at: [1880, 2300], name: ['Meža ceļa un takas sazarojums', 'Forest track and path fork'] }
    ];
    const VILLAGE = [[3180, 1500], [3260, 1610], [3480, 1660], [3560, 1580], [3420, 1300], [3260, 1260], [3640, 1720]];

    // Horizontāles: katrā režģa šūnā atrod, kur līmenis šķērso malas.
    function contour(level, step = 40) {
        const out = [], mix = (a, b, va, vb) => { const k = (level - va) / (vb - va); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
        for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
            const c = [[x, y], [x + step, y], [x + step, y + step], [x, y + step]], v = c.map(([a, b]) => height(a, b)), cuts = [];
            for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if ((v[i] < level) !== (v[j] < level)) cuts.push(mix(c[i], c[j], v[i], v[j])); }
            for (let i = 0; i + 1 < cuts.length; i += 2) out.push([cuts[i], cuts[i + 1]]);
        }
        return out;
    }
    let lines = null;
    const contours = () => lines ||= Array.from({ length: 24 }, (_, i) => 20 + i * 5).map(level => ({ level, major: level % 25 === 0, parts: contour(level) })).filter(line => line.parts.length);

    /**
     * Zīmē apvidu uz canvas. `scale` ir pikseļi uz metru, `mm` ir pikseļi vienā papīra milimetrā (līniju biezumam).
     * `show` izvēlas slāņus: relief, water, forest, roads, objects.
     */
    function draw(ctx, { scale, mm = 6, show = ['forest', 'water', 'relief', 'roads', 'objects'], from = [0, 0] }) {
        const at = ([x, y]) => [(x - from[0]) * scale, ctx.canvas.height - (y - from[1]) * scale], has = name => show.includes(name);
        const trace = (list, closed) => { ctx.beginPath(); list.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...at(p))); if (closed) ctx.closePath(); };
        const smooth = (list, closed) => {
            const pts = list.map(at), n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            ctx.beginPath();
            if (closed) { ctx.moveTo(...mid(pts[n - 1], pts[0])); pts.forEach((p, i) => ctx.quadraticCurveTo(...p, ...mid(p, pts[(i + 1) % n]))); ctx.closePath(); return; }
            ctx.moveTo(...pts[0]);
            for (let i = 1; i < n; i++) { // līnija iet tieši cauri punktiem, jo tie ir atbildes
                const a = pts[Math.max(i - 2, 0)], b = pts[i - 1], c = pts[i], d = pts[Math.min(i + 1, n - 1)];
                ctx.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, ...c);
            }
        };
        const stroke = (color, width, dash = []) => { ctx.strokeStyle = color; ctx.lineWidth = width * mm; ctx.setLineDash(dash.map(d => d * mm)); ctx.stroke(); ctx.setLineDash([]); };
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.fillStyle = '#fbfaf4'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        if (has('forest')) for (const forest of FORESTS) { smooth(forest, true); ctx.fillStyle = '#cfe5bd'; ctx.fill(); stroke('#7aa663', 0.15, [0.6, 0.6]); }
        if (has('relief')) for (const { level, major, parts } of contours()) {
            ctx.beginPath(); for (const [a, b] of parts) { ctx.moveTo(...at(a)); ctx.lineTo(...at(b)); }
            stroke('#b57a45', major ? 0.32 : 0.14);
            if (major && parts.length > 20) {
                const [x, y] = at(parts[Math.floor(parts.length * .6)][0]);
                ctx.font = `600 ${2 * mm}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.lineWidth = .7 * mm; ctx.strokeStyle = '#fbfaf4'; ctx.strokeText(level, x, y); ctx.fillStyle = '#8f5a2b'; ctx.fillText(level, x, y);
            }
        }
        if (has('water')) {
            smooth(MARSH, true); ctx.save(); ctx.clip(); ctx.beginPath();
            for (let y = 1200; y < 1700; y += 45) for (let x = 1950 + y % 90; x < 2500; x += 150) { ctx.moveTo(...at([x, y])); ctx.lineTo(...at([x + 95, y])); }
            stroke('#4b9fd0', 0.18); ctx.restore();
            smooth(RIVER); stroke('#4b9fd0', 0.75); smooth(STREAM); stroke('#4b9fd0', 0.3);
            smooth(LAKE, true); ctx.fillStyle = '#bfe0f2'; ctx.fill(); stroke('#4b9fd0', 0.25);
        }
        if (has('roads')) {
            trace(POWER); stroke('#444', 0.12);
            for (let i = 0; i < POWER.length; i++) { const [x, y] = at(POWER[i]); ctx.fillStyle = '#444'; ctx.fillRect(x - .4 * mm, y - .4 * mm, .8 * mm, .8 * mm); }
            smooth(PATH); stroke('#222', 0.22, [0.9, 0.9]); smooth(TRACK); stroke('#222', 0.28, [2.4, 0.9]);
            smooth(ROAD); stroke('#222', 1.15); smooth(ROAD); stroke('#f2a541', 0.8);
        }
        if (has('objects')) {
            ctx.fillStyle = '#222';
            for (const p of VILLAGE) { const [x, y] = at(p); ctx.fillRect(x - .7 * mm, y - .5 * mm, 1.4 * mm, 1 * mm); }
            const line = (...moves) => { ctx.beginPath(); for (const [x1, y1, x2, y2] of moves) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); } stroke('#111', 0.3); };
            let [x, y] = at(PLACES[3].at); // baznīca
            ctx.beginPath(); ctx.arc(x, y, .8 * mm, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); stroke('#111', 0.3); line([x, y - .8 * mm, x, y - 2.8 * mm], [x - .7 * mm, y - 2.1 * mm, x + .7 * mm, y - 2.1 * mm]);
            [x, y] = at(PLACES[4].at); // tornis
            ctx.beginPath(); ctx.moveTo(x - 1 * mm, y + .9 * mm); ctx.lineTo(x, y - 1.6 * mm); ctx.lineTo(x + 1 * mm, y + .9 * mm); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); stroke('#111', 0.3); ctx.beginPath(); ctx.arc(x, y, .25 * mm, 0, 7); ctx.fillStyle = '#111'; ctx.fill();
            [x, y] = at(PLACES[2].at); // tilts
            ctx.beginPath(); ctx.arc(x, y, 1.1 * mm, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(); line([x - 1.2 * mm, y - .5 * mm, x + 1.2 * mm, y - .9 * mm], [x - 1.2 * mm, y + .7 * mm, x + 1.2 * mm, y + .3 * mm]);
            [x, y] = at(PLACES[0].at); // virsotnes augstums
            ctx.beginPath(); ctx.arc(x, y, .35 * mm, 0, 7); ctx.fillStyle = '#111'; ctx.fill(); ctx.font = `600 ${2.3 * mm}px system-ui,sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.lineWidth = .7 * mm; ctx.strokeStyle = '#fbfaf4'; const top = height(...PLACES[0].at).toFixed(1).replace('.', ','); ctx.strokeText(top, x + mm, y); ctx.fillText(top, x + mm, y);
        }
    }
    // Attēls kā fails. `px` ir pikseļi uz kilometru; `scale` nosaka tikai zīmju biezumu (1:25 000: 1 km ir 40 mm).
    function sheet(px = 600, scale = 25000) {
        const canvas = document.createElement('canvas');
        canvas.width = W / 1000 * px; canvas.height = H / 1000 * px;
        draw(canvas.getContext('2d'), { scale: px / 1000, mm: px * scale / 1e6 });
        return new Promise((done, fail) => canvas.toBlob(blob => blob ? done(new File([blob], 'demonstracija.png', { type: 'image/png' })) : fail(Error('canvas')), 'image/png'));
    }
    return { width: W, height: H, places: PLACES, elevation: height, draw, sheet, contourStep: 5 };
})();
if (typeof module !== 'undefined') module.exports = routeTerrain;
