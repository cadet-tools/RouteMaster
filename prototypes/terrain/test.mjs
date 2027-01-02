// node prototypes/terrain/test.mjs <virtual-compass-v2/engine> : zināmas formas ar zināmām atbildēm un tie paši īstie paraugi.
import assert from 'node:assert/strict';
import { contours, measureArea, planeGrid, profile, rectangle, shadeAt, slopeAt, surfaceArea } from './terrain.mjs';
import { loadGeo } from './engine.mjs';

const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} ≠ ${b} ± ${by}`);
const frame = { e: 500000, n: 300000, step: 10, cols: 61, rows: 61 };

// Plakne: 10 % kāpj uz austrumiem, tātad lejup ir uz rietumiem.
const tilt = planeGrid(frame, e => 100 + (e - 500000) * .1);
near(slopeAt(tilt, 30, 30).percent, 10, 1e-9, 'slīpums %'); near(slopeAt(tilt, 30, 30).degrees, 5.710593, 1e-5, 'slīpums °'); near(slopeAt(tilt, 30, 30).downhill, 270, 1e-9, 'virziens');
near(slopeAt(planeGrid(frame, (e, n) => 100 + (n - 300000) * .1), 30, 30).downhill, 180, 1e-9, 'virziens uz dienvidiem');
assert.ok(shadeAt(planeGrid(frame, e => (e - 5e5) * .3), 30, 30) > shadeAt(planeGrid(frame, e => (5e5 - e) * .3), 30, 30), 'rietumu nogāze ir gaišāka, ja gaisma ir no ZR');
for (const { level, lines } of contours(tilt, 5)) { assert.equal(lines.length, 1); for (const p of lines[0]) near(p.e, 500000 + (level - 100) * 10, 1e-6, 'taisna horizontāle'); }

// Konuss: horizontāle ir aplis ar zināmu rādiusu, noslēgta; platība π r².
const cone = planeGrid(frame, (e, n) => 200 - Math.hypot(e - 500300, n - 299700) * .2), ring = contours(cone, 20).find(x => x.level === 160).lines;
assert.equal(ring.length, 1); assert.deepEqual(ring[0][0], ring[0].at(-1)); near(measureArea(ring[0].slice(0, -1)).areaM2, Math.PI * 200 ** 2, 300, 'apļa platība');
// Sedls: divi pauguri; zem sedla viena kopīga līnija, virs tā divas.
const hill = (e, n, x) => 50 * Math.exp(-((e - x) ** 2 + (n - 299700) ** 2) / 2 / 80 ** 2), saddle = planeGrid(frame, (e, n) => hill(e, n, 500180) + hill(e, n, 500420));
assert.equal(contours(saddle, 10).find(x => x.level === 20).lines.length, 1); assert.equal(contours(saddle, 10).find(x => x.level === 40).lines.length, 2);
// Bez datiem: nekas netiek izdomāts.
const hole = planeGrid(frame, e => e > 500300 ? null : 100); assert.equal(hole.at({ e: 500400, n: 299700 }), null); assert.equal(slopeAt(hole, 40, 30), null);
assert.equal(profile(hole.at, { e: 500100, n: 299700 }, { e: 500500, n: 299700 }).complete, false);
const p = profile(tilt.at, { e: 500050, n: 299700 }, { e: 500450, n: 299700 }); near(p.difference, 40, 1e-9, 'starpība'); near(p.percent, 10, 1e-9, 'profila slīpums');

// Laukumi
for (const turn of [0, 30, 217]) { const m = measureArea(rectangle({ e: 612345, n: 287654 }, 120, 80, turn)); near(m.areaM2, 9600, 1e-6, 'taisnstūris'); near(m.perimeterM, 400, 1e-6, 'perimetrs'); near(m.sides[0], 120, 1e-9, 'mala'); }
const corner = rectangle({ e: 0, n: 0 }, 2, 2, 90)[0]; near(corner.e, 1, 1e-9, 'pagriešana e'); near(corner.n, 1, 1e-9, 'pagriešana n');
assert.equal(measureArea([{ e: 0, n: 0 }, { e: 10, n: 10 }, { e: 10, n: 0 }, { e: 0, n: 10 }]).valid, false);
near(surfaceArea(10000, 100), 14142.14, .01, 'virsma');

// Dzinēja plakne turp un atpakaļ
if (process.argv[2]) { const geo = await loadGeo(process.argv[2]), at = { lat: 56.870833, lng: 25.958333 }, back = geo.fromPlane(geo.toPlane(at, 'lks92'), 'lks92'); near(back.lat, at.lat, 1e-9, 'lat'); near(back.lng, at.lng, 1e-9, 'lng'); }
console.log('terrain: ok' + (process.argv[2] ? '' : ' (bez dzinēja daļas)'));
