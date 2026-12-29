// RouteMap: ceļš, pa kuru iet maršruts – pa ceļiem un takām vai taisnē –, pagriezieni un augstuma grafiks (V1 kompasa iespējas).
// Ceļu meklē FOSSGIS serveris ar OpenStreetMap datiem, augstumu dod Open-Meteo. Punktu vietas tiem nosūta tikai pēc veida izvēles.
// Rezultāts ir vadītāja dati `plan.paths` (docs/ROUTEMAP-MODEL.md, v7): kartītes atbildes paliek taisnē starp punktiem.
const routeMapPath = (() => {
    const ROUTER = 'https://routing.openstreetmap.de/routed-', HEIGHTS = 'https://api.open-meteo.com/v1/elevation';
    const PROFILE = { walk: ['foot', 'foot'], bike: ['bike', 'bike'], car: ['car', 'driving'] }, KINDS = ['walk', 'bike', 'car', 'air'];
    const SAMPLES = 100, MAX_LINE = 2000, MAX_STEPS = 600, WAIT = 25000, FLAT_M = 3;
    const fix = v => Math.round(v * 1e6) / 1e6;
    const problem = code => Object.assign(Error(code), { code });

    // Attālums dabā starp divām vietām [platums, garums], metros.
    function gap(a, b) {
        const r = Math.PI / 180, s = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2;
        return 2 * 6371008.8 * Math.asin(Math.min(1, Math.sqrt(s)));
    }
    const lengths = line => line.reduce((all, at, i) => (all.push(i ? all[i - 1] + gap(line[i - 1], at) : 0), all), []);
    // Vieta uz līnijas pēc nogājuma metros.
    function along(line, sums, metres) {
        let i = 1;
        while (i < sums.length - 1 && sums[i] < metres) i++;
        const part = sums[i] - sums[i - 1], k = part ? Math.min(1, Math.max(0, (metres - sums[i - 1]) / part)) : 0;
        return line[i].map((v, n) => fix(line[i - 1][n] + (v - line[i - 1][n]) * k));
    }
    function placesOf(engine, project, routeId) {
        const route = project.routes.find(r => r.id === routeId), points = new Map(project.points.map(p => [p.id, p]));
        return (route?.pointIds || []).map(id => { const { lat, lng } = engine.placeToLatLng(project, points.get(id).pos); return [fix(lat), fix(lng)]; });
    }
    const same = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x[0] - b[i][0]) < 2e-6 && Math.abs(x[1] - b[i][1]) < 2e-6);
    const pathOf = (project, routeId) => project.plan?.paths?.find(x => x.routeId === routeId) || null;
    // Ja kāds punkts pārvietots vai maršruts mainīts, vecais ceļš vairs neder.
    const fresh = (engine, project, path) => !!path && same(path.places, placesOf(engine, project, path.routeId));
    const valid = (engine, project) => ['none', 'scaled'].includes(project.source.georef) ? [] : (project.plan?.paths || []).filter(x => fresh(engine, project, x));

    async function read(url) {
        const stop = new AbortController(), timer = setTimeout(() => stop.abort(), WAIT);
        try {
            const reply = await fetch(url, { signal: stop.signal, referrerPolicy: 'no-referrer', credentials: 'omit' });
            const data = await reply.json().catch(() => null);
            if (data?.code && data.code !== 'Ok') throw problem(['NoRoute', 'NoSegment'].includes(data.code) ? 'no-path' : 'service');
            if (!reply.ok || !data) throw problem(reply.status === 429 ? 'busy' : 'service');
            return data;
        } catch (e) { throw e.code && typeof e.code === 'string' ? e : problem('offline'); } finally { clearTimeout(timer); }
    }
    // Vienmērīgi izretina: pagriezienus saraksts glabā atsevišķi, tāpēc kartes līnijai pietiek ar formu.
    function thin(line) {
        const clean = line.filter((at, i) => !i || at[0] !== line[i - 1][0] || at[1] !== line[i - 1][1]);
        if (clean.length < 2) return [line[0], line.at(-1)];
        const every = (clean.length - 1) / (MAX_LINE - 1);
        return every <= 1 ? clean : Array.from({ length: MAX_LINE }, (_, i) => clean[Math.round(i * every)]);
    }
    const number = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
    function parseRoute(data, places) {
        const route = data?.routes?.[0], swap = at => { if (!Array.isArray(at) || !Number.isFinite(at[0]) || !Number.isFinite(at[1])) throw problem('service'); return [fix(at[1]), fix(at[0])]; };
        if (!Array.isArray(route?.geometry?.coordinates) || route.geometry.coordinates.length < 2 || !Array.isArray(route.legs) || route.legs.length !== places.length - 1) throw problem('service');
        if (!route.legs.every(l => number(l.distance) && number(l.duration))) throw problem('service');
        const steps = route.legs.flatMap((leg, i) => (leg.steps || []).map(s => {
            const code = [s.maneuver?.type, s.maneuver?.modifier].filter(Boolean).join('-').toLowerCase().replace(/[^a-z]+/g, '-').slice(0, 40) || 'continue';
            return [i, code, String(s.name || s.ref || '').slice(0, 80), number(s.distance) ? Math.round(s.distance) : 0, swap(s.maneuver?.location)];
        }));
        return { line: thin(route.geometry.coordinates.map(swap)), legs: route.legs.map(l => [Math.round(l.distance), Math.round(l.duration)]), steps: steps.slice(0, MAX_STEPS) };
    }
    async function findPath(kind, places) {
        // Divi vienādi punkti pēc kārtas vai taisne: serveris nav vajadzīgs.
        if (kind === 'air') return { line: places, legs: places.slice(1).map((at, i) => [Math.round(gap(places[i], at)), null]), steps: [] };
        const [server, profile] = PROFILE[kind];
        return parseRoute(await read(ROUTER + server + '/route/v1/' + profile + '/' + places.map(([lat, lng]) => lng + ',' + lat).join(';') + '?overview=full&geometries=geojson&steps=true'), places);
    }
    async function findHeights(line) {
        const sums = lengths(line), at = Array.from({ length: SAMPLES }, (_, i) => along(line, sums, sums.at(-1) * i / (SAMPLES - 1)));
        const data = await read(HEIGHTS + '?latitude=' + at.map(x => x[0].toFixed(5)).join(',') + '&longitude=' + at.map(x => x[1].toFixed(5)).join(','));
        if (!Array.isArray(data.elevation) || data.elevation.length !== SAMPLES || !data.elevation.every(v => typeof v === 'number' && Number.isFinite(v))) throw problem('service');
        return data.elevation.map(v => Math.round(v * 10) / 10);
    }
    // Kāpumi un kritumi: svārstības līdz 3 m ir augstuma datu troksnis, nevis kalns.
    function climbs(heights) {
        let up = 0, down = 0, from = heights[0], top = from, way = 0;
        const add = v => { if (v > 0) up += v; else down -= v; };
        for (const v of heights) {
            if (!way) { if (Math.abs(v - from) >= FLAT_M) { way = Math.sign(v - from); top = v; } }
            else if ((v - top) * way > 0) top = v;
            else if ((top - v) * way >= FLAT_M) { add(top - from); from = top; top = v; way = -way; }
        }
        add(top - from);
        return { up: Math.round(up), down: Math.round(down), min: Math.round(Math.min(...heights)), max: Math.round(Math.max(...heights)) };
    }
    const total = path => path.legs.reduce((sum, l) => sum + l[0], 0);
    // Kājām un ar riteni pēc laika plāna ātruma; gājējam par katriem 100 m kāpuma klāt 10 minūtes.
    function seconds(path, timing, up = 0) {
        const own = path.kind === 'walk' || path.kind === 'air', moving = own ? total(path) / (timing.speedKmh / 3.6) : path.legs.reduce((sum, l) => sum + l[1], 0);
        return { moving, climb: path.kind === 'walk' ? up * 6 : 0, own };
    }
    function store(d, path) {
        const plan = d.plan ||= { timings: [], zones: [] }, rest = (plan.paths || []).filter(x => x.routeId !== path.routeId);
        plan.paths = [...rest, path];
    }
    function remove(d, routeId) {
        if (!d.plan?.paths) return;
        d.plan.paths = d.plan.paths.filter(x => x.routeId !== routeId);
        if (!d.plan.paths.length) delete d.plan.paths;
    }
    const xml = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function toGpx(path, name) {
        const sums = lengths(path.line), h = path.heights, high = i => h ? '<ele>' + (() => { const x = sums.at(-1) ? sums[i] / sums.at(-1) * (h.length - 1) : 0, a = Math.floor(x), b = Math.min(h.length - 1, a + 1); return (h[a] + (h[b] - h[a]) * (x - a)).toFixed(1); })() + '</ele>' : '';
        return '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="RouteMap Studio" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>' + xml(name) + '</name><trkseg>\n'
            + path.line.map((at, i) => '<trkpt lat="' + at[0] + '" lon="' + at[1] + '">' + high(i) + '</trkpt>').join('\n') + '\n</trkseg></trk></gpx>\n';
    }

    // ---------- Pagriezienu teksti
    const SIDE = { 'sharp-left': ['asi pa kreisi', 'sharp left'], 'sharp-right': ['asi pa labi', 'sharp right'], 'slight-left': ['nedaudz pa kreisi', 'slightly left'], 'slight-right': ['nedaudz pa labi', 'slightly right'], left: ['pa kreisi', 'left'], right: ['pa labi', 'right'], uturn: ['apgriezies', 'turn back'], straight: ['taisni', 'straight on'] };
    function stepText([, code, street], next, english) {
        const n = english ? 1 : 0, key = Object.keys(SIDE).find(x => code === x || code.endsWith('-' + x)), on = street ? (english ? ' · ' : ' · ') + street : '';
        if (code.startsWith('depart')) return (english ? 'Set off' : 'Dodies ceļā') + on;
        if (code.startsWith('arrive')) return (english ? 'Arrive at ' : 'Esi punktā ') + next;
        if (/^(roundabout|rotary|exit-r)/.test(code)) return (english ? 'Roundabout' : 'Brauc pa apli') + on;
        if (key === 'uturn') return (english ? 'Turn back' : 'Apgriezies') + on;
        if (!key || key === 'straight') return (english ? 'Go straight on' : 'Turpini taisni') + on;
        return (english ? /^fork/.test(code) ? 'Keep ' : 'Turn ' : /^fork/.test(code) ? 'Turies ' : 'Griezies ') + SIDE[key][n] + on;
    }
    const WHY = {
        offline: ['Ceļu serveris neatbild. Pārbaudi internetu un mēģini vēlreiz.', 'The path service does not respond. Check the connection and try again.'],
        busy: ['Ceļu serveris šobrīd ir aizņemts. Pēc minūtes mēģini vēlreiz.', 'The path service is busy. Try again in a minute.'],
        service: ['Ceļu serveris atbildi nesagatavoja. Mēģini vēlreiz.', 'The path service gave no usable answer. Try again.'],
        'no-path': ['Starp šiem punktiem ceļu neatradu. Izvēlies «Taisnē» vai pārbīdi punktu tuvāk ceļam vai takai.', 'No path was found between these points. Choose “Straight” or move a point closer to a road or trail.']
    };

    // ---------- Augstuma grafiks kā V1 kompasā: rāmis, gluda līnija, laukums ar krāsas pāreju un kopsavilkums apakšā.
    // Visas krāsas ir kopējās tēmas mainīgie (theme.js), tāpēc grafiks mainās līdzi arī pielāgotai tēmai.
    const NS = 'http://www.w3.org/2000/svg';
    let charts = 0;
    // Gluda līnija caur visiem punktiem, kas nekur nepārsniedz datus (monotonā kubiskā interpolācija).
    function curve(dots) {
        const n = dots.length, slope = dots.slice(1).map((d, i) => (d[1] - dots[i][1]) / (d[0] - dots[i][0]));
        const lean = dots.map((_, i) => !i ? slope[0] : i === n - 1 ? slope[n - 2] : slope[i - 1] * slope[i] <= 0 ? 0 : 2 * slope[i - 1] * slope[i] / (slope[i - 1] + slope[i]));
        const f = v => v.toFixed(1);
        return dots.map(([x, y], i) => { if (!i) return 'M' + f(x) + ' ' + f(y); const [x0, y0] = dots[i - 1], d = (x - x0) / 3; return 'C' + [x0 + d, y0 + lean[i - 1] * d, x - d, y - lean[i] * d, x, y].map(f).join(' '); }).join('');
    }
    // Grafiku zīmē tik platu, cik paneļa: pavelkot rokturi, tas aizņem visu vietu, bet burti un augstums paliek lasāmi.
    function chart(options) {
        const box = plot(options, 320);
        if (typeof ResizeObserver === 'undefined') return box;
        let drawn = 320;
        new ResizeObserver(([entry]) => {
            const W = Math.max(320, Math.round(entry.contentRect.width / 1.25));
            if (!entry.contentRect.width || Math.abs(W - drawn) < 4) return;
            drawn = W;
            const old = box.querySelector('.path-chart'), next = plot(options, W).querySelector('.path-chart'), focus = document.activeElement === old;
            old.replaceWith(next);
            if (focus) next.focus({ preventScroll: true });
        }).observe(box);
        return box;
    }
    function plot({ h, t, english, path, names, view = 'height', spot }, W) {
        const s = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };
        const H = 186, L = 34, R = 14, T = 38, B = 26, fill = 'path-fill-' + ++charts, length = total(path) || 1, slope = view === 'slope', heights = slope ? slopes(path.heights, length) : path.heights, info = climbs(path.heights), unit = slope ? ' %' : ' m';
        const top = Math.max(...heights), bottom = Math.min(...heights), steps = [2, 5, 10, 20, 50, 100, 200, 500, 1000].slice(slope ? 0 : 1), span = Math.max(slope ? 4 : 10, top - bottom), step = steps.find(x => span / x <= 4) || 2000;
        const low = Math.floor((slope ? Math.min(0, bottom) : bottom) / step) * step, high = Math.max(low + step, Math.ceil((slope ? Math.max(0, top) : top) / step) * step), floor = slope ? 0 : low;
        const x = k => L + k * (W - L - R), y = v => T + (high - v) / (high - low) * (H - T - B), km = m => (m / 1000).toLocaleString(english ? 'en' : 'lv-LV', { maximumFractionDigits: length < 3000 ? 2 : 1 }) + ' km';
        const dots = heights.map((v, i) => [x(i / (heights.length - 1)), y(v)]), line = curve(dots);
        const heightAt = k => { const i = k * (heights.length - 1), a = Math.floor(i), b = Math.min(heights.length - 1, a + 1); return heights[a] + (heights[b] - heights[a]) * (i - a); };
        const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'path-chart', role: 'slider', tabindex: 0, 'aria-label': slope ? t('Stāvuma grafiks: ar bultiņām pārvietojies pa ceļu', 'Steepness chart: use the arrow keys to move along the path') : t('Augstuma grafiks: ar bultiņām pārvietojies pa ceļu', 'Elevation chart: use the arrow keys to move along the path'), 'aria-valuemin': 0, 'aria-valuemax': Math.round(length), 'aria-valuenow': 0 });
        const shade = s('linearGradient', { id: fill, x1: 0, x2: 0, y1: 0, y2: 1 });
        shade.append(s('stop', { offset: 0, class: 'fill-top' }), s('stop', { offset: 1, class: 'fill-end' }));
        svg.append(shade);
        for (let v = low; v <= high; v += step) svg.append(s('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: slope && !v ? 'grid zero' : 'grid' }), s('text', { x: L - 7, y: y(v) + 4, 'text-anchor': 'end' }, v));
        svg.append(s('text', { x: L, y: H - 8 }, '0'), s('text', { x: (L + W - R) / 2, y: H - 8, 'text-anchor': 'middle' }, km(length / 2)), s('text', { x: W - R, y: H - 8, 'text-anchor': 'end' }, km(length)),
            s('path', { d: line + `L${W - R} ${y(floor)}L${L} ${y(floor)}Z`, fill: `url(#${fill})` }), s('path', { d: line, class: 'glow' }), s('path', { d: line, class: 'line' }));
        // Maršruta punkti uz līnijas; ja tie ir pārāk tuvu, nosaukumu raksta tikai pirmajam un pēdējam.
        const labels = s('g', { class: 'names' });
        let at = 0, free = -1;
        [0, ...path.legs.map(l => l[0])].forEach((m, i, all) => {
            at += m;
            const k = at / length, px = x(k), py = y(heightAt(k)), last = i === all.length - 1, width = names[i].length * 7.5 + 4, start = Math.min(Math.max(px - width / 2, 0), W - width);
            svg.append(s('line', { x1: px, x2: px, y1: T - 14, y2: py, class: 'stem' }), s('circle', { cx: px, cy: py, r: 4, class: 'stop' }));
            if (start > free && (last || start + width < W - names.at(-1).length * 7.5 - 10)) { labels.append(s('text', { x: start + width / 2, y: T - 20, 'text-anchor': 'middle', class: 'name' }, names[i])); free = start + width; }
        });
        // Kursors un peldošā zīme ar attālumu un augstumu.
        const cross = s('line', { y1: T - 12, y2: H - B, class: 'cross' }), halo = s('circle', { r: 10, class: 'halo' }), dot = s('circle', { r: 5, class: 'dot' }), tag = s('g', { class: 'tag' }), text = s('text', { class: 'path-tell', y: 19, 'text-anchor': 'middle' }), plate = s('rect', { y: 3, height: 23, rx: 11.5 });
        tag.append(plate, text);
        const cursor = s('g', { class: 'cursor', visibility: 'hidden' });
        cursor.append(cross, halo, dot, tag); svg.append(labels, cursor);
        const sums = lengths(path.line);
        let now = -1;
        function pick(i) {
            now = i;
            const on = i >= 0;
            cursor.setAttribute('visibility', on ? 'visible' : 'hidden'); labels.classList.toggle('dim', on);
            if (!on) { spot(null); return; }
            const [px, py] = dots[i], k = i / (heights.length - 1), words = km(k * length) + ' · ' + (slope ? (heights[i] > 0 ? '+' : heights[i] < 0 ? '−' : '') + Math.abs(heights[i]).toLocaleString(english ? 'en' : 'lv-LV', { maximumFractionDigits: 1 }) : Math.round(heights[i])) + unit, width = words.length * 6.8 + 22, mid = Math.min(Math.max(px, width / 2 + 1), W - width / 2 - 1);
            for (const [n, a, v] of [[cross, 'x1', px], [cross, 'x2', px], [halo, 'cx', px], [halo, 'cy', py], [dot, 'cx', px], [dot, 'cy', py], [text, 'x', mid], [plate, 'x', mid - width / 2], [plate, 'width', width]]) n.setAttribute(a, v);
            text.textContent = words;
            svg.setAttribute('aria-valuenow', Math.round(k * length)); svg.setAttribute('aria-valuetext', words);
            spot(along(path.line, sums, sums.at(-1) * k));
        }
        const over = e => { const box = svg.getBoundingClientRect(), k = ((e.clientX - box.left) / box.width * W - L) / (W - L - R); pick(Math.round(Math.min(1, Math.max(0, k)) * (heights.length - 1))); };
        svg.addEventListener('pointermove', over); svg.addEventListener('pointerdown', over);
        svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') pick(-1); });
        svg.addEventListener('blur', () => pick(-1));
        svg.addEventListener('keydown', e => {
            const move = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key], to = e.key === 'Home' ? 0 : e.key === 'End' ? heights.length - 1 : move ? Math.min(heights.length - 1, Math.max(0, now + move)) : null;
            if (to === null) return;
            e.preventDefault(); e.stopPropagation(); pick(to);
        });
        const part = (name, value) => h('div', {}, h('span', {}, name), h('b', {}, value));
        const near = v => Math.abs(Math.round(v)) + ' %', steep = heights.filter(v => Math.abs(v) >= 10).length / heights.length * length;
        if (slope) return h('div', { class: 'path-heights' }, svg, h('div', { class: 'path-foot three' }, part(t('Stāvākais kāpums', 'Steepest climb'), near(Math.max(0, top))), part(t('Stāvākais kritums', 'Steepest descent'), near(Math.min(0, bottom))), part(t('Stāvāks par 10 %', 'Steeper than 10 %'), Math.round(steep) + ' m')));
        return h('div', { class: 'path-heights' }, svg, h('div', { class: 'path-foot' }, part(t('Zemākā', 'Lowest'), info.min + ' m'), part(t('Augstākā', 'Highest'), info.max + ' m'), part(t('Kāpums', 'Climb'), '+' + info.up + ' m'), part(t('Kritums', 'Descent'), '−' + info.down + ' m')));
    }

    // Stāvums procentos no tiem pašiem augstumiem: ņem 5 mērījumu posmu, lai augstuma datu troksnis neizskatītos pēc kraujas.
    function slopes(heights, length) {
        const part = length / (heights.length - 1), n = heights.length - 1;
        return heights.map((_, i) => { const a = Math.max(0, i - 2), b = Math.min(n, i + 2), way = (b - a) * part; return way ? Math.round((heights[b] - heights[a]) / way * 1000) / 10 : 0; });
    }

    // ctx: { h, t, button, field, engine, english, project(), route(), readOnly, change, say, fileName, spot(at, open), busy, setBusy(text), closed() }
    const chosen = new Map(); // veids, ko lietotājs tikko izvēlējās, līdz ceļš ir aprēķināts
    const views = new Map(); // atvērtais grafiks katram maršrutam
    const got = new Map(); // šajā apmeklējumā jau saņemtie ceļi: veidu mainot, serverim to pašu neprasa vēlreiz
    const tried = new Set(); // ko rīks jau atjaunoja pats: pēc «Atsaukt» tas nesāk no jauna
    // Līnijas uz ekrāna: `straight` ir taisnes starp punktiem, `path` ir atrastais ceļš. Kamēr nekas nav izvēlēts, taisnes redzamas tikai bez ceļa.
    // Izvēle paliek šajā ierīcē; ko drukā, to izvēlas drukas sadaļā.
    const LINES = { straight: 'route-suite:v1:map-straight', path: 'route-suite:v1:map-path-line' };
    const chosenLine = (kind, on) => { try { if (on !== undefined) localStorage.setItem(LINES[kind], on ? '1' : '0'); return { 1: true, 0: false }[localStorage.getItem(LINES[kind])] ?? null; } catch { return on ?? null; } };
    const lineShown = (kind, hasPath) => kind === 'path' ? chosenLine('path') !== false : chosenLine('straight') ?? !(hasPath && lineShown('path'));
    function lineChecks({ h, t, hasPath, onLines }) {
        const tick = (kind, text) => { const box = h('input', { type: 'checkbox', name: 'line-' + kind, checked: lineShown(kind, hasPath), onchange: () => { chosenLine(kind, box.checked); onLines(); } }); return h('label', { class: 'look-check' }, box, h('span', {}, text)); };
        return h('div', { class: 'map-lines' }, tick('straight', t('Taisnes starp punktiem', 'Straight lines between points')), hasPath && tick('path', t('Ceļš pa ceļiem un takām', 'Path along roads and trails')));
    }
    const keyOf = (project, route) => project.id + ' ' + route.id;
    async function find(ctx, next, again) {
        const { t, engine, english, change, say } = ctx, project = ctx.project(), route = ctx.route();
        if (ctx.busy()) return;
        const places = placesOf(engine, project, route.id), key = keyOf(project, route), known = next + JSON.stringify(places);
        chosen.set(key, next);
        let found = again ? null : got.get(known), high = '';
        try {
            if (!found) { ctx.setBusy(t('Meklē ceļu…', 'Finding the path…')); found = { ...await findPath(next, places), heights: null }; }
            if (!found.heights) {
                ctx.setBusy(t('Nolasa augstumus…', 'Reading heights…'));
                try { found.heights = await findHeights(found.line); } catch (e) { if (!WHY[e.code]) throw e; high = e.code; }
            }
        } catch (e) { if (!WHY[e.code]) { console.error(e); e.code = 'service'; } ctx.setBusy(''); if (!ctx.closed()) say(WHY[e.code][english ? 1 : 0], true); return; }
        if (got.size > 40) got.clear();
        got.set(known, found);
        ctx.setBusy('');
        if (ctx.closed()) return;
        const now = ctx.project();
        if (now?.id !== project.id || !now.routes.some(r => r.id === route.id) || !same(places, placesOf(engine, now, route.id))) { follow(ctx); return; }
        chosen.delete(key);
        if (change(d => store(d, { routeId: route.id, kind: next, places, ...structuredClone(found) })) && high) say(t('Ceļš ir atrasts, bet augstuma serveris neatbildēja. Augstuma grafikam vēlāk nospied «Aprēķināt vēlreiz».', 'The path was found, but the elevation service did not answer. For the elevation chart press “Find again” later.'), true);
    }
    // Ja maršrutam ceļš jau bija un punkti ir mainīti, to atjauno pats: citādi kartē paliktu tikai taisnes.
    let later = 0;
    function follow(ctx) {
        clearTimeout(later);
        const project = ctx.project(), route = ctx.route();
        if (ctx.readOnly || !route || route.pointIds.length < 2 || ['none', 'scaled'].includes(project.source.georef)) return;
        const path = pathOf(project, route.id), sign = () => keyOf(ctx.project(), ctx.route()) + JSON.stringify(placesOf(ctx.engine, ctx.project(), ctx.route().id));
        if (!path || fresh(ctx.engine, project, path)) return;
        const mine = sign();
        if (tried.has(mine)) return;
        later = setTimeout(() => {
            if (ctx.closed() || !ctx.project() || !ctx.route() || sign() !== mine || ctx.busy()) return;
            tried.add(mine);
            find(ctx, path.kind);
        }, 900);
    }

    // Posmi blakus: kurš ir garākais un cik laika paņem.
    function legBars({ h, names, legs, values, words }) {
        const most = Math.max(...values, 1);
        return h('div', { class: 'path-bars' }, legs.map((_, i) => h('div', {}, h('b', {}, names[i] + ' → ' + names[i + 1]), h('span', { class: 'mono' }, words[i]), h('i', {}, h('i', { style: 'width:' + Math.max(1, values[i] / most * 100).toFixed(1) + '%' })))));
    }
    function panel(ctx) {
        const { h, t, button, field, engine, english, readOnly, change, say } = ctx, project = ctx.project(), route = ctx.route();
        const head = h('h3', { id: 'path-title' }, t('Ceļš un augstums', 'Path and elevation'));
        if (['none', 'scaled'].includes(project.source.georef)) return h('div', { class: 'path-panel' }, head, h('p', { class: 'muted' }, t('Lai rīks atrastu ceļu un augstumu, karti vispirms kalibrē.', 'Calibrate the map first so the tool can find the path and heights.')));
        if (!route || route.pointIds.length < 2) return h('div', { class: 'path-panel' }, head, h('p', { class: 'muted' }, t('Ceļu un augstuma grafiku aprēķina, kad maršrutā ir vismaz divi punkti.', 'The path and elevation chart appear once the route has two points.')));
        const path = pathOf(project, route.id), ok = fresh(engine, project, path), key = keyOf(project, route), m = v => Math.round(v).toLocaleString('lv-LV') + ' m';
        const names = route.pointIds.map(id => project.points.find(p => p.id === id)?.name || ''), KIND = { walk: t('Kājām', 'On foot'), bike: t('Ar velosipēdu', 'By bicycle'), car: t('Ar auto', 'By car'), air: t('Taisnē', 'Straight') };
        const kind = chosen.get(key) || path?.kind || (routeMapPlan.timingOf(project, route.id).mode === 'car' ? 'car' : 'walk');
        const busy = ctx.busy(), kinds = h('div', { class: 'seg path-kinds', role: 'group', 'aria-label': t('Pārvietošanās veids', 'Way of travel') }, KINDS.map(id => button(KIND[id], () => { if (!(ok && id === path.kind)) find(ctx, id); }, id === kind ? 'on' : '', { 'aria-pressed': String(id === kind), disabled: !!busy })));
        const actions = !readOnly && h('div', { class: 'row map-gap' }, button(busy || (ok && kind === path.kind ? t('Aprēķināt vēlreiz', 'Find again') : t('Atrast ceļu', 'Find the path')), () => find(ctx, kind, true), ok && kind === path.kind ? 'sm path-run' : 'primary path-run', { disabled: !!busy }),
            path && button(t('Noņemt ceļu', 'Remove the path'), () => { change(d => remove(d, route.id)); }, 'sm', { disabled: !!busy }));
        const sends = !readOnly && h('p', { class: 'muted' }, t('Izvēloties veidu, maršruta punktu vietas (bez nosaukumiem) nosūta kartes serveriem routing.openstreetmap.de un open-meteo.com. Ja punktus pārvieto, ceļu atjauno pats.', 'When you choose the way of travel, the places of the route points (without names) are sent to the map services routing.openstreetmap.de and open-meteo.com. If you move the points, the path is updated by itself.'));
        if (!path || !ok) return h('div', { class: 'path-panel' }, head, h('p', { class: path ? 'map-warn' : 'muted' }, path ? t('Maršruts ir mainīts, tāpēc iepriekšējais ceļš vairs neder. Aprēķini to vēlreiz.', 'The route has changed, so the earlier path no longer fits. Find it again.')
            : t('Izvēlies, kā pārvietosies: kartē parādīsies ceļš pa ielām un takām, un šeit būs augstuma, stāvuma un posmu grafiki.', 'Choose how you will travel: the map shows the way along streets and trails, and the elevation, steepness and leg charts appear here.')), !readOnly && kinds, actions, sends);
        const info = path.heights && climbs(path.heights), timing = routeMapPlan.timingOf(project, route.id), time = seconds(path, timing, info?.up), all = total(path), direct = placesOf(engine, project, route.id).reduce((sum, at, i, list) => sum + (i ? gap(list[i - 1], at) : 0), 0);
        const stat = (name, value) => h('div', {}, h('span', { class: 'muted' }, name), h('b', {}, value)), show = time.moving + time.climb;
        const share = l => time.own ? l[0] / (timing.speedKmh / 3.6) : l[1];
        // Kāpums katrā posmā no tā paša grafika.
        let from = 0;
        const rises = path.legs.map(l => { const a = from / (all || 1), b = (from += l[0]) / (all || 1); if (!info) return null; const cut = path.heights.slice(Math.round(a * (path.heights.length - 1)), Math.round(b * (path.heights.length - 1)) + 1); return cut.length ? climbs(cut) : { up: 0, down: 0 }; });
        const legSeconds = path.legs.map((l, i) => share(l) + (path.kind === 'walk' && rises[i] ? rises[i].up * 6 : 0));
        const VIEWS = [info && ['height', t('Augstums', 'Elevation')], info && ['slope', t('Stāvums', 'Steepness')], ['legs', t('Posmi', 'Legs')]].filter(Boolean), view = VIEWS.some(([id]) => id === views.get(key)) ? views.get(key) : VIEWS[0][0];
        const graph = () => view === 'legs' ? [legBars({ h, names, legs: path.legs, values: path.legs.map(l => l[0]), words: path.legs.map((l, i) => m(l[0]) + ' · ' + routeMapPlan.duration(legSeconds[i])) }),
            h('div', { class: 'plan-scroll' }, h('table', { class: 'plan-times path-legs' }, h('thead', {}, h('tr', {}, [t('Posms', 'Leg'), t('Garums', 'Length'), t('Laiks', 'Time'), info && '↑ m', info && '↓ m'].filter(Boolean).map(x => h('th', {}, x)))),
                h('tbody', {}, path.legs.map((l, i) => h('tr', {}, h('th', { scope: 'row' }, names[i] + ' → ' + names[i + 1]), h('td', { class: 'mono' }, m(l[0])), h('td', { class: 'mono' }, routeMapPlan.duration(share(l) + (path.kind === 'walk' && rises[i] ? rises[i].up * 6 : 0))), info && h('td', { class: 'mono' }, String(rises[i].up)), info && h('td', { class: 'mono' }, String(rises[i].down)))))))]
            : [chart({ h, t, english, path, names, view, spot: at => ctx.spot(at) }), h('p', { class: 'muted' }, t('Pārvelc pāri grafikam, lai redzētu to pašu vietu kartē.', 'Move over the chart to see the same place on the map.'))];
        const charts = () => [!info && h('p', { class: 'map-warn' }, t('Augstuma datu nav: augstuma serveris neatbildēja. Vēlāk nospied «Aprēķināt vēlreiz».', 'There are no height data: the elevation service did not answer. Press “Find again” later.')),
            h('div', { class: 'seg path-views', role: 'group', 'aria-label': t('Grafiks', 'Chart') }, VIEWS.map(([id, name]) => button(name, () => { views.set(key, id); ctx.redraw(); }, id === view ? 'on' : '', { 'aria-pressed': String(id === view) }))), ...graph()];
        return h('div', { class: 'path-panel' }, head, !readOnly && kinds, busy && h('p', { class: 'muted', role: 'status' }, busy),
            h('div', { class: 'path-stats' }, stat(KIND[path.kind], m(all)), stat(t('Laiks', 'Time'), routeMapPlan.duration(show))),
            h('p', { class: 'muted' }, (path.kind !== 'air' ? t('Taisnē būtu ', 'Straight it would be ') + m(direct) + '. ' : '') + (time.own ? t('Laiks ir ar laika plāna ātrumu ', 'Time uses the time plan speed ') + String(timing.speedKmh).replace('.', english ? '.' : ',') + ' km/h' + (time.climb >= 60 ? t(' un ietver kāpumam ', ' and includes for the climb ') + routeMapPlan.duration(time.climb) : '') + '.' : t('Laiku aprēķināja ceļu serveris.', 'The time comes from the path service.'))
                + (project.grid.simulation ? t(' Attālumi ir īstie, dabā, nevis simulētie.', ' Distances are real, on the ground, not simulated.') : '')),
            lineChecks({ h, t, hasPath: true, onLines: ctx.onLines }),
            ...charts(),
            path.steps.length > 0 && h('details', { class: 'path-steps' }, h('summary', {}, t('Pagriezieni', 'Turns') + ' (' + path.steps.length + ')'), h('ol', {}, path.steps.map(x => h('li', {}, button([h('span', {}, stepText(x, names[x[0] + 1], english)), x[3] > 0 && h('span', { class: 'mono muted' }, m(x[3]))].filter(Boolean), () => ctx.spot(x[4], true), 'path-step', { title: t('Rādīt vietu kartē', 'Show the place on the map'), onpointerenter: e => { if (e.pointerType === 'mouse') ctx.spot(x[4]); } }))))),
            actions,
            h('div', { class: 'row map-gap' }, button(t('Saglabāt ceļu GPX', 'Save the path as GPX'), () => { const link = h('a', { href: URL.createObjectURL(new Blob([toGpx(path, project.name + ' · ' + route.name)], { type: 'application/gpx+xml' })), download: ctx.fileName(project.name + ' ' + t('ceļš', 'path')) + '.gpx' }); link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 60000); say(t('Fails sagatavots.', 'The file is ready.')); }, 'sm')),
            h('p', { class: 'muted path-source' }, (path.kind === 'air' ? '' : t('Ceļš: ', 'Path: ') + '© OpenStreetMap contributors, FOSSGIS. ') + (info ? t('Augstums: ', 'Elevation: ') + 'Open-Meteo, Copernicus DEM. ' : '') + t('Kartītes atbildes paliek taisnē starp punktiem. Pirms izejas ceļu pārbaudi dabā.', 'Card answers stay straight lines between points. Check the path on the ground before you go.')), sends);
    }
    return { KINDS, valid, fresh, pathOf, placesOf, parseRoute, findPath, findHeights, climbs, seconds, lengths, along, slopes, store, remove, stepText, toGpx, total, panel, follow, lineShown, lineChecks };
})();
if (typeof module !== 'undefined') module.exports = routeMapPath;
