// node prototypes/terrain/demo.mjs <virtual-compass-v2/engine> [mape attēliem]
// Parāda punkta augstumu, A–B, profilu, horizontāles, ēnojumu, slīpuma klases un laukumus ar īstiem Latvijas datiem (samples/).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { contours, degreeGrid, measureArea, planeGrid, profile, rectangle, shadeAt, slopeAt, surfaceArea } from './terrain.mjs';
import { loadGeo } from './engine.mjs';

const [engine, out] = process.argv.slice(2), geo = await loadGeo(engine), read = name => JSON.parse(readFileSync(new URL('samples/' + name, import.meta.url), 'utf8'));
const r1 = v => Math.round(v * 10) / 10, plane = at => geo.toPlane(at, 'lks92'), report = {};

// Slīpuma klases procentos: priekšlikums, ne standarts (docs/TERRAIN-LEARNING.md).
export const SLOPES = [[5, 'līdz 5 %', null], [10, '5–10 %', [255, 237, 160]], [20, '10–20 %', [254, 178, 76]], [35, '20–35 %', [240, 90, 50]], [Infinity, 'virs 35 %', [160, 20, 60]]];

function area(name, { center, size, step, interval, height, source }) {
    const mid = plane(center), cells = Math.round(size / step), origin = { e: Math.round(mid.e / step) * step - size / 2, n: Math.round(mid.n / step) * step + size / 2, step, cols: cells + 1, rows: cells + 1 };
    const grid = planeGrid(origin, height), lines = contours(grid, interval), values = [...grid.values].filter(Number.isFinite), share = SLOPES.map(() => 0); let counted = 0, steepest = 0;
    for (let r = 1; r < grid.rows - 1; r++) for (let c = 1; c < grid.cols - 1; c++) { const s = slopeAt(grid, c, r); if (!s) continue; counted++; steepest = Math.max(steepest, s.percent); share[SLOPES.findIndex(([to]) => s.percent <= to)]++; }
    report[name] = { source, step, interval, low: r1(Math.min(...values)), high: r1(Math.max(...values)), contourLevels: lines.length, contourLines: lines.reduce((sum, x) => sum + x.lines.length, 0), shortLines: lines.reduce((sum, x) => sum + x.lines.filter(l => l.length < 8).length, 0), steepestPercent: r1(steepest), slopeShare: Object.fromEntries(SLOPES.map(([, label], i) => [label, r1(share[i] / counted * 100) + ' %'])) };
    if (out) { mkdirSync(out, { recursive: true }); writeFileSync(`${out}/${name}.svg`, picture(grid, lines)); writeFileSync(`${out}/${name}-slope.svg`, picture(grid, lines, true)); }
    return grid;
}

// Attēls: viens rastra pikselis ir viena režģa šūna, horizontāles ir vektors virsū.
function png(w, h, rgba) {
    const rows = Buffer.alloc(h * (w * 4 + 1)); for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, y * w * 4, w * 4).copy(rows, y * (w * 4 + 1) + 1);
    const chunk = (type, data) => { const body = Buffer.concat([Buffer.from(type), data]), b = Buffer.alloc(body.length + 8); b.writeUInt32BE(data.length); body.copy(b, 4); b.writeUInt32BE(crc32(body), body.length + 4); return b; };
    const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 6], 8);
    return 'data:image/png;base64,' + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]).toString('base64');
}
function picture(grid, lines, slopes = false) {
    const { cols, rows, step } = grid, rgba = new Uint8Array(cols * rows * 4), w = (cols - 1) * step, h = (rows - 1) * step, k = w / 1000;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const shade = shadeAt(grid, c, r, { exaggeration: 2 }), s = slopeAt(grid, c, r); if (shade === null) continue;
        const g = Math.round(90 + 165 * shade), tint = slopes && SLOPES.find(([to]) => s.percent <= to)[2];
        rgba.set([...(tint ? tint.map(v => Math.round(v * .65 + g * .35)) : [g, g, g]), 255], (r * cols + c) * 4);
    }
    const at = p => `${(p.e - grid.e).toFixed(1)} ${(grid.n - p.n).toFixed(1)}`, path = l => 'M' + l.map(at).join('L'), labels = [];
    for (const { level, major, lines: all } of lines) if (major) { const long = all.reduce((a, b) => b.length > a.length ? b : a); if (long.length > 12) { const p = long[Math.floor(long.length * .4)]; labels.push(`<text x="${(p.e - grid.e).toFixed(0)}" y="${(grid.n - p.n).toFixed(0)}">${level}</text>`); } }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="800" height="800"><image width="${w + step}" height="${h + step}" x="${-step / 2}" y="${-step / 2}" href="${png(cols, rows, rgba)}"/><g fill="none" stroke="#8a4b1f" stroke-linejoin="round">${lines.map(({ major, lines: all }) => `<path stroke-width="${(major ? 3 : 1.2) * k}" d="${all.map(path).join('')}"/>`).join('')}</g><g font-family="sans-serif" font-size="${22 * k}" font-weight="600" text-anchor="middle" fill="#6b3410" stroke="#fff" stroke-width="${5 * k}" paint-order="stroke">${labels.join('')}</g></svg>`;
}

const fromDegrees = data => { const grid = degreeGrid(data); return (e, n) => grid.at(geo.fromPlane({ e, n }, 'lks92')); };
const glo = 'Copernicus GLO-30 (virsmas modelis, EGM2008)';
const gaizins = area('gaizinkalns-glo30', { center: geo.fromPlane({ e: 619500, n: 304500 }, 'lks92'), size: 2000, step: 20, interval: 5, height: fromDegrees(read('gaizinkalns-glo30.json')), source: glo });
const sigulda = area('sigulda-glo30', { center: geo.fromPlane({ e: 551500, n: 335500 }, 'lks92'), size: 2000, step: 20, interval: 5, height: fromDegrees(read('sigulda-glo30.json')), source: glo });

// Oficiālie LĢIA reljefa dati: 20 m režģis (atvērtais DTM) un lāzerskenēšanas zemes punkti 5 m šūnās.
const fromPlane = data => { const grid = { e: data.e, n: data.n, step: data.step, cols: data.cols, rows: data.rows }, full = planeGrid(grid, (e, n) => data.heights[Math.round((data.n - n) / data.step) * data.cols + Math.round((e - data.e) / data.step)]); return (e, n) => full.at({ e, n }); };
const official = {};
// Plaknes platība → platība dabā. Koeficientu dod dzinējs: tas pats posms plaknē un uz elipsoīda.
function groundFactor(points) { const e = points.reduce((a, p) => a + p.e, 0) / points.length, n = points.reduce((a, p) => a + p.n, 0) / points.length, leg = geo.legBetween(geo.fromPlane({ e: e - 500, n }, 'lks92'), geo.fromPlane({ e: e + 500, n }, 'lks92'), 'lks92'); return (leg.groundDistanceM / leg.distanceM) ** 2; }
for (const [name, center] of [['gaizinkalns', { lat: 56.8706, lng: 25.9583 }], ['sigulda', { lat: 57.1565, lng: 24.852 }]]) {
    const dtm = read(name + '-dtm20.json'), lidar = read(name + '-lidar5.json'), dtmAt = fromPlane(dtm), lidarAt = fromPlane(lidar), gloAt = fromDegrees(read(name + '-glo30.json')), mid = geo.fromPlane({ e: lidar.e + 497.5, n: lidar.n - 497.5 }, 'lks92');
    official[name] = area(name + '-dtm20', { center: mid, size: 2000, step: 20, interval: 5, height: dtmAt, source: dtm.source });
    area(name + '-lidar5', { center: mid, size: 980, step: 5, interval: 2, height: lidarAt, source: lidar.source });
    // Salīdzina tajās 5 m šūnās, kur lāzers sasniedza zemi; mežs ir šūna, kurā virs 30 % punktu ir augstā augu segā.
    const errors = { 'DTM 20 m': { open: [], forest: [] }, 'GLO-30': { open: [], forest: [] } };
    lidar.heights.forEach((h, i) => { if (h === null) return; const e = lidar.e + i % lidar.cols * lidar.step, n = lidar.n - Math.floor(i / lidar.cols) * lidar.step, where = lidar.forest[i] === '1' ? 'forest' : 'open'; for (const [id, at] of [['DTM 20 m', dtmAt], ['GLO-30', gloAt]]) { const v = at(e, n); if (v !== null) errors[id][where].push(v - h); } });
    const sum = list => { const sorted = list.map(Math.abs).sort((a, b) => a - b); return { cells: list.length, meanM: +(list.reduce((a, b) => a + b, 0) / list.length).toFixed(2), rmseM: +Math.sqrt(list.reduce((a, b) => a + b * b, 0) / list.length).toFixed(2), within90M: +sorted[Math.floor(sorted.length * .9)].toFixed(2) }; };
    (report.againstLidar ||= {})[name] = Object.fromEntries(Object.entries(errors).map(([id, by]) => [id, { open: sum(by.open), forest: sum(by.forest) }]));
    const top = lidar.heights.reduce((best, h, i) => h !== null && h > lidar.heights[best] ? i : best, lidar.heights.findIndex(h => h !== null)), at = { e: lidar.e + top % lidar.cols * lidar.step, n: lidar.n - Math.floor(top / lidar.cols) * lidar.step };
    (report.top ||= {})[name] = { lidar5: lidar.heights[top], dtm20: r1(dtmAt(at.e, at.n)), glo30: r1(gloAt(at.e, at.n)), emptyCellsPercent: r1(lidar.heights.filter(h => h === null).length / lidar.heights.length * 100) };
    // Kadastrs ir LKS-2020 plaknē; formas platību 7–12 cm nobīde nemaina.
    (report.cadastre ||= {})[name] = read(name + '-kadastrs.json').areas.map(({ layer, statedM2, ring }) => { const at = ring.map(([e, n]) => ({ e, n })), m = measureArea(at); return { layer, statedM2, planeM2: +m.areaM2.toFixed(2), groundM2: +(m.areaM2 * groundFactor(at)).toFixed(2), perimeterM: r1(m.perimeterM), corners: ring.length, valid: m.valid }; });
}

const TOP = { e: 619432.5, n: 304627.5 }; // augstākā 5 m šūna lāzera datos
const line = (grid, from, to) => { const [a, b] = [from, to].map(x => x.e ? x : plane(x)), p = profile(grid.at, a, b); return !p.complete ? { complete: false } : { fromHeight: r1(p.points[0].height), toHeight: r1(p.points.at(-1).height), differenceM: r1(p.difference), distanceM: r1(p.distance), percent: r1(p.percent), upM: r1(p.up), downM: r1(p.down), low: r1(p.low), high: r1(p.high) }; };
report.profiles = { 'Gaiziņkalns: virsotne → 700 m uz dienvidiem': line(official.gaizinkalns, TOP, { e: TOP.e, n: TOP.n - 700 }), 'Sigulda: pāri Gaujas ielejai': line(official.sigulda, { lat: 57.1545, lng: 24.845 }, { lat: 57.1665, lng: 24.845 }) };
report.profilesSurfaceModel = { 'Gaiziņkalns: virsotne → 700 m uz dienvidiem': line(gaizins, TOP, { e: TOP.e, n: TOP.n - 700 }), 'Sigulda: pāri Gaujas ielejai': line(sigulda, { lat: 57.1545, lng: 24.845 }, { lat: 57.1665, lng: 24.845 }) };

// Gaiziņkalns: kur lāzera virsotne, kur virsmas modeļa «virsotne».
{ const d = read('gaizinkalns-lidar5.json'), glo = fromDegrees(read('gaizinkalns-glo30.json')), lidar = fromPlane(d); let best = { h: -1 }, real = { h: -1 }; for (let i = 0; i < d.heights.length; i++) { const e = d.e + i % d.cols * d.step, n = d.n - Math.floor(i / d.cols) * d.step, g = glo(e, n), l = d.heights[i]; if (g > best.h) best = { e, n, h: g }; if (l !== null && l > real.h) real = { e, n, h: l }; }
  report.peaks = { realTop: real, surfaceModelTop: { ...best, h: r1(best.h), groundThere: lidar(best.e, best.n) }, apartM: r1(Math.hypot(best.e - real.e, best.n - real.n)), surfaceModelAtRealTop: r1(glo(real.e, real.n)) }; }

// Laukumi: dzinēja LKS-92 plakne pret neatkarīgu aprēķinu uz elipsoīda (pyproj) un pret kļūdu, ko dotu tīmekļa Merkators.
report.areas = read('sigulda-osm.geojson').features.filter(f => f.geometry.type === 'Polygon').map(({ properties: p, geometry }) => {
    const ring = geometry.coordinates[0].slice(0, -1).map(([lng, lat]) => ({ lat, lng })), m = measureArea(ring.map(plane)), R = 6378137, rad = Math.PI / 180, web = measureArea(ring.map(({ lat, lng }) => ({ e: R * lng * rad, n: R * Math.log(Math.tan(Math.PI / 4 + lat * rad / 2)) })));
    return { layer: p.layer, class: p.class, lks92M2: r1(m.areaM2), ellipsoidM2: p.geodAreaM2, differencePercent: +((m.areaM2 / p.geodAreaM2 - 1) * 100).toFixed(3), perimeterM: r1(m.perimeterM), corners: ring.length, webMercatorM2: r1(web.areaM2), valid: m.valid };
});
const field = measureArea(rectangle(plane({ lat: 57.16, lng: 24.85 }), 105, 68, 30));
report.rectangle = { size: '105 × 68 m, pagriezts 30°', areaM2: r1(field.areaM2), hectares: +field.hectares.toFixed(4), perimeterM: r1(field.perimeterM), sides: field.sides.map(r1), surfaceAt20PercentM2: r1(surfaceArea(field.areaM2, 20)) };
if (out) writeFileSync(out + '/results.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
