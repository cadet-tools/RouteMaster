// Terrain & Planning izpētes prototips (docs/TERRAIN-PLANNING.md). Nav būvē un nav dzinējā: ieviešanu kopīgajā dzinējā veic Studio.
// Projekcijas te nav. `geo` ir dzinēja `createGeo`, un visa ģeometrija notiek tā LKS-92 plaknē.

/** Augstuma režģis ģeogrāfiskās koordinātās (Copernicus GLO-30). `at` dod null ārpus datiem: augstumu neizdomā. */
export function degreeGrid({ west, north, dLng, dLat, cols, rows, heights, noData = null }) {
    return { at: ({ lat, lng }) => bilinear((lng - west) / dLng - .5, (north - lat) / dLat - .5, cols, rows, (c, r) => heights[r * cols + c], noData) };
}

function bilinear(x, y, cols, rows, value, noData) {
    const c = Math.min(Math.floor(x), cols - 2), r = Math.min(Math.floor(y), rows - 2), u = x - c, v = y - r;
    if (!(x >= 0 && y >= 0 && x <= cols - 1 && y <= rows - 1)) return null;
    const four = [value(c, r), value(c + 1, r), value(c, r + 1), value(c + 1, r + 1)];
    if (four.some(h => !Number.isFinite(h) || h === noData)) return null;
    return (four[0] * (1 - u) + four[1] * u) * (1 - v) + (four[2] * (1 - u) + four[3] * u) * v;
}

/** Plaknes režģis: rinda 0 ir ziemeļos, solis metros. `height(e, n)` var būt jebkurš avots. */
export function planeGrid({ e, n, step, cols, rows }, height) {
    const values = new Float64Array(cols * rows).fill(NaN);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const h = height(e + c * step, n - r * step); if (h !== null) values[r * cols + c] = h; }
    const value = (c, r) => values[r * cols + c];
    return { e, n, step, cols, rows, values, value, at: point => bilinear((point.e - e) / step, (n - point.n) / step, cols, rows, value) };
}

/** Slīpums un kritiena virziens no 3 × 3 šūnām (Horna metode, kā GDAL). Virziens ir no režģa ziemeļiem; līdzenumā null. */
export function slopeAt(grid, c, r) {
    if (c < 1 || r < 1 || c > grid.cols - 2 || r > grid.rows - 2) return null;
    const z = (dc, dr) => grid.value(c + dc, r + dr);
    const east = (z(1, -1) + 2 * z(1, 0) + z(1, 1) - z(-1, -1) - 2 * z(-1, 0) - z(-1, 1)) / (8 * grid.step);
    const north = (z(-1, -1) + 2 * z(0, -1) + z(1, -1) - z(-1, 1) - 2 * z(0, 1) - z(1, 1)) / (8 * grid.step);
    const rise = Math.hypot(east, north);
    if (!Number.isFinite(rise)) return null;
    return { percent: rise * 100, degrees: Math.atan(rise) * 180 / Math.PI, downhill: rise < 1e-9 ? null : (Math.atan2(-east, -north) * 180 / Math.PI + 360) % 360, east, north };
}

/** Ēnojums 0–1. Gaisma no ziemeļrietumiem ir kartogrāfijas paradums; `exaggeration` maina tikai attēlu, ne mērījumus. */
export function shadeAt(grid, c, r, { azimuth = 315, altitude = 45, exaggeration = 1 } = {}) {
    const s = slopeAt(grid, c, r);
    if (!s) return null;
    const a = azimuth * Math.PI / 180, up = altitude * Math.PI / 180, x = s.east * exaggeration, y = s.north * exaggeration;
    return Math.max(0, (Math.sin(up) - Math.cos(up) * (x * Math.sin(a) + y * Math.cos(a))) / Math.hypot(1, x, y));
}

/** Horizontāles kā lauztas līnijas: `{ level, major, lines: [[{e, n}, …]] }`. Šūnā bez datiem līnija pārtrūkst. */
export function contours(grid, interval, majorEvery = 5) {
    let low = Infinity, high = -Infinity;
    for (const v of grid.values) if (Number.isFinite(v)) { low = Math.min(low, v); high = Math.max(high, v); }
    const out = [];
    for (let k = Math.ceil(low / interval); k * interval <= high; k++) {
        const level = k * interval, lines = trace(grid, level);
        if (lines.length) out.push({ level, major: k % majorEvery === 0, lines });
    }
    return out;
}

function trace({ e, n, step, cols, rows, value }, level) {
    // Mala ir atslēga, tāpēc blakus šūnu gali sakrīt precīzi un posmus var savienot.
    const points = new Map(), links = new Map(), high = v => v >= level;
    const edge = (c1, r1, c2, r2) => {
        const key = `${c1},${r1},${c2},${r2}`, a = value(c1, r1), b = value(c2, r2), k = (level - a) / (b - a);
        points.set(key, { e: e + (c1 + (c2 - c1) * k) * step, n: n - (r1 + (r2 - r1) * k) * step });
        return key;
    };
    const join = (a, b) => { for (const [x, y] of [[a, b], [b, a]]) { if (!links.has(x)) links.set(x, []); links.get(x).push(y); } };
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
        const q = [value(c, r), value(c + 1, r), value(c + 1, r + 1), value(c, r + 1)];
        if (q.some(v => !Number.isFinite(v))) continue;
        const sides = [[c, r, c + 1, r], [c + 1, r, c + 1, r + 1], [c, r + 1, c + 1, r + 1], [c, r, c, r + 1]];
        const cut = [0, 1, 2, 3].filter(i => high(q[i]) !== high(q[(i + 1) % 4])).map(i => edge(...sides[i]));
        if (cut.length === 2) join(...cut);
        // Sedls: kuras divas malas savienot, izšķir vidējais augstums.
        if (cut.length === 4) { const same = high((q[0] + q[1] + q[2] + q[3]) / 4) === high(q[0]); join(cut[same ? 0 : 3], cut[same ? 1 : 0]); join(cut[same ? 2 : 1], cut[same ? 3 : 2]); }
    }
    const lines = [], walk = start => {
        const line = [points.get(start)];
        for (let at = start, next; (next = links.get(at)?.pop());) { const back = links.get(next); back.splice(back.indexOf(at), 1); line.push(points.get(next)); at = next; }
        return line;
    };
    for (const [key, to] of links) if (to.length === 1) lines.push(walk(key));
    for (const [key, to] of links) if (to.length) lines.push(walk(key));
    return lines.filter(line => line.length > 1);
}

/** Griezums starp diviem plaknes punktiem; kāpumu skaita tikai, ja tas pārsniedz `noise` metrus (tā dara arī Studio). */
export function profile(heightOf, from, to, { samples = 101, noise = 3 } = {}) {
    const distance = Math.hypot(to.e - from.e, to.n - from.n), points = [];
    for (let i = 0; i < samples; i++) { const k = i / (samples - 1); points.push({ at: distance * k, height: heightOf({ e: from.e + (to.e - from.e) * k, n: from.n + (to.n - from.n) * k }) }); }
    if (points.some(p => p.height === null)) return { distance, points, complete: false };
    let up = 0, down = 0, mark = points[0].height;
    for (const { height } of points) { const d = height - mark; if (Math.abs(d) >= noise) { if (d > 0) up += d; else down -= d; mark = height; } }
    const difference = points.at(-1).height - points[0].height, list = points.map(p => p.height);
    return { distance, points, complete: true, difference, percent: difference / distance * 100, up, down, low: Math.min(...list), high: Math.max(...list) };
}

/** Laukums plaknē: platība, perimetrs un malas. Krustotām malām platība nav definēta, tāpēc `valid: false`. */
export function measureArea(points) {
    const count = points.length, sides = points.map((p, i) => { const q = points[(i + 1) % count]; return Math.hypot(q.e - p.e, q.n - p.n); });
    const [o] = points; // skaita no pirmā stūra, lai miljonu koordinātās nezūd precizitāte
    const twice = points.reduce((sum, p, i) => { const q = points[(i + 1) % count]; return sum + (p.e - o.e) * (q.n - o.n) - (q.e - o.e) * (p.n - o.n); }, 0);
    return { valid: count > 2 && !crosses(points), areaM2: Math.abs(twice) / 2, hectares: Math.abs(twice) / 20000, perimeterM: sides.reduce((a, b) => a + b, 0), sides };
}
function crosses(p) {
    const side = (a, b, c) => Math.sign((b.e - a.e) * (c.n - a.n) - (b.n - a.n) * (c.e - a.e)), count = p.length;
    for (let i = 0; i < count; i++) for (let j = i + 2; j < count; j++) {
        if (i === 0 && j === count - 1) continue;
        const [a, b, c, d] = [p[i], p[i + 1], p[j], p[(j + 1) % count]];
        if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
    }
    return false;
}

/** Taisnstūris pēc izmēra metros; `turn` ir grādi no režģa ziemeļiem pulksteņrādītāja virzienā. */
export function rectangle(center, width, height, turn = 0) {
    const a = turn * Math.PI / 180, [cos, sin] = [Math.cos(a), Math.sin(a)];
    return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => { const [u, v] = [x * width / 2, y * height / 2]; return { e: center.e + u * cos + v * sin, n: center.n - u * sin + v * cos }; });
}
/** Pamatplatība un virsmas platība: nogāzē reālā virsma ir lielāka par karti. */
export const surfaceArea = (planM2, slopePercent) => planM2 * Math.hypot(1, slopePercent / 100);
