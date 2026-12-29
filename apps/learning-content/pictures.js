// Mācību tēmu attēli un kustīgās demonstrācijas. Viss ir zīmēts ar programmu, svešu attēlu te nav.
const routePictures = (() => {
    const { t, h } = routeModule, C = routeCalc, X = routeExercises, english = routeModule.english, n = (value, digits = 2) => C.format(value, { digits, en: english });
    const RAD = Math.PI / 180;
    function s(tag, attributes = {}, ...children) {
        const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const [key, value] of Object.entries(attributes)) if (value !== undefined && value !== null && value !== false) element.setAttribute(key, value);
        element.append(...children.flat(Infinity).filter(child => child !== null && child !== undefined && child !== false));
        return element;
    }
    const text = (x, y, value, extra = {}) => s('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central', ...extra }, String(value));
    const polar = (cx, cy, r, degrees) => [cx + r * Math.sin(degrees * RAD), cy - r * Math.cos(degrees * RAD)];
    // Vietu zīmējuma vienībās nolasa no paša SVG, tāpēc der jebkurš lapas mērogs un pagrieziens.
    const spot = (svg, event) => { const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [at.x, at.y]; };
    function drag(element, svg, move) {
        element.addEventListener('pointerdown', event => { event.preventDefault(); element.setPointerCapture(event.pointerId); element.dataset.drag = ''; move(spot(svg, event)); });
        element.addEventListener('pointermove', event => { if ('drag' in element.dataset) move(spot(svg, event)); });
        for (const name of ['pointerup', 'pointercancel']) element.addEventListener(name, () => delete element.dataset.drag);
    }
    // Bultiņas groza vērtību arī bez peles; Shift dod smalko soli.
    const keys = (element, step) => element.addEventListener('keydown', event => { const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key]; if (!by) return; event.preventDefault(); step(...by, event.shiftKey); });

    // ---------- Izdomātā karte: viens attēls ar zīmējumu virsū; vienība ir metrs dabā ----------
    function map({ from = [0, 0], size = [5000, 4000], show, grid = 0, label = t('Izdomāta karte', 'Made-up map'), px = 1500, mm } = {}) {
        const canvas = document.createElement('canvas'), scale = px / size[0];
        canvas.width = px; canvas.height = Math.round(size[1] * scale);
        routeTerrain.draw(canvas.getContext('2d'), { scale, mm: mm ?? px / (size[0] / 25), from, ...(show && { show }) });
        const svg = s('svg', { viewBox: `0 0 ${size[0]} ${size[1]}`, class: 'learn-map', role: 'img', 'aria-label': label }), at = ([x, y]) => [x - from[0], size[1] - (y - from[1])], back = ([x, y]) => [x + from[0], size[1] - y + from[1]];
        svg.append(s('image', { href: canvas.toDataURL('image/png'), width: size[0], height: size[1] }));
        const unit = size[0] / 100; // 1 % no platuma: līnijām un burtiem
        if (grid) for (let v = 0; v <= 5000; v += grid) {
            const [x] = at([v, 0]), [, y] = at([0, v]);
            if (x > 0 && x < size[0]) svg.append(s('line', { x1: x, x2: x, y1: 0, y2: size[1], class: 'learn-grid', 'stroke-width': unit * .18 }), text(x, unit * 2.2, String((X.ORIGIN.e + v) / 1000), { class: 'learn-grid-text', 'font-size': unit * 2.6 }));
            if (y > 0 && y < size[1]) svg.append(s('line', { y1: y, y2: y, x1: 0, x2: size[0], class: 'learn-grid', 'stroke-width': unit * .18 }), text(unit * 3.4, y, String((X.ORIGIN.n + v) / 1000), { class: 'learn-grid-text', 'font-size': unit * 2.6 }));
        }
        const paint = show => { routeTerrain.draw(canvas.getContext('2d'), { scale, mm: mm ?? px / (size[0] / 25), from, show }); svg.querySelector('image').setAttribute('href', canvas.toDataURL('image/png')); };
        return { svg, at, back, unit, size, paint };
    }
    const point = (m, place, name) => { const [x, y] = m.at(place), u = m.unit; return s('g', { class: 'learn-point' }, s('circle', { cx: x, cy: y, r: u * 1.1, 'stroke-width': u * .4 }), s('circle', { cx: x, cy: y, r: u * .22, class: 'learn-dot' }), text(x + u * 2.6, y - u * 2.2, name, { 'font-size': u * 3.6, 'stroke-width': u * .7 })); };

    // ---------- Transportieris un koordinātu noteicējs izdomātajā kartē ----------
    function protractor(m, center, radius) {
        const [cx, cy] = m.at(center), lines = [];
        for (let a = 0; a < 360; a += 2) { const major = a % 10 === 0; lines.push(s('line', { x1: polar(cx, cy, radius, a)[0], y1: polar(cx, cy, radius, a)[1], x2: polar(cx, cy, radius * (major ? .9 : .95), a)[0], y2: polar(cx, cy, radius * (major ? .9 : .95), a)[1], 'stroke-width': m.unit * (major ? .16 : .08) })); }
        for (let a = 0; a < 360; a += 30) { const [x, y] = polar(cx, cy, radius * .8, a); lines.push(text(x, y, a, { 'font-size': m.unit * 2.4 })); }
        return s('g', { class: 'learn-protractor' }, s('circle', { cx, cy, r: radius, 'stroke-width': m.unit * .15 }), s('line', { x1: cx, y1: cy - radius * .72, x2: cx, y2: cy + radius, 'stroke-width': m.unit * .1 }), lines);
    }
    // Iedaļas ir tādas, kādas šim mērogam ir dzinēja noteicējam; skaitli te neieraksta, lai attēls nemelotu, kad instruments mainās.
    function division(scale = 25000) {
        try { const [check] = mapEngine.checkInstruments({ medium: 'paper', scale, stepM: 1000, instruments: ['coordinateScale'] }); if (check?.divisionM > 0) return check.divisionM; } catch { /* dzinēja nav vai tas šo mērogu neatbalsta */ }
        return 20;
    }
    function coordinateScale(m, corner, side = 1000) {
        const [x, y] = m.at(corner), u = m.unit, marks = [], step = division();
        for (let v = 0; v <= side; v += step) {
            const long = v % 100 === 0 ? u * 1.8 : u * .8;
            marks.push(s('line', { x1: x + v, y1: y, x2: x + v, y2: y + long, 'stroke-width': u * .12 }), s('line', { x1: x, y1: y - v, x2: x - long, y2: y - v, 'stroke-width': u * .12 }));
            if (v % 100 === 0 && v) marks.push(text(x + v, y + u * 3, v / 100, { 'font-size': u * 2 }), text(x - u * 3, y - v, v / 100, { 'font-size': u * 2 }));
        }
        return s('g', { class: 'learn-scale' }, s('path', { d: `M${x} ${y - side}V${y}H${x + side}V${y + u * 4.4}H${x - u * 4.4}V${y - side}z`, 'stroke-width': u * .15 }), marks, text(x - u * 2.2, y + u * 2.2, '0', { 'font-size': u * 2 }));
    }

    // ---------- Kartes zīme no kopīgās bibliotēkas ----------
    const EARTH = '#c0504d';
    function symbol(id, { named = true, system, version } = {}) {
        const where = { system, version }, svg = routeSymbols.draw(id, where);
        svg.setAttribute('class', 'learn-symbol'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', named ? routeSymbols.get(id, where).title[english ? 1 : 0] : t('Kartes zīme', 'Map symbol'));
        return svg;
    }

    // ---------- Horizontāles: uzdevuma attēls ----------
    function contours({ label, lines, kind }) {
        const svg = s('svg', { viewBox: '0 0 400 280', class: 'learn-figure learn-paper', role: 'img', 'aria-label': t('Horizontāles ar vienu parakstītu augstumu un punktu A', 'Contour lines with one labelled height and point A') }, s('rect', { width: 400, height: 280, fill: '#fff' }));
        const ring = i => { const k = 1 - i / (lines + 1.6); return { rx: 180 * k, ry: 122 * k }; };
        for (let i = 0; i <= lines; i++) {
            const { rx, ry } = ring(i);
            svg.append(s('ellipse', { cx: 200, cy: 140, rx, ry, fill: 'none', stroke: EARTH, 'stroke-width': i ? 1.6 : 2.8 }));
            for (const a of [90, 270]) { const [x, y] = [200 + rx * Math.sin(a * RAD), 140 - ry * Math.cos(a * RAD)], way = (a === 90 ? 1 : -1) * (kind === 'hill' ? 1 : -1); svg.append(s('line', { x1: x, y1: y, x2: x + way * 9, y2: y, stroke: EARTH, 'stroke-width': 1.8 })); }
        }
        const { ry } = ring(lines);
        svg.append(text(200, 262, label, { 'font-size': 18, 'font-weight': 700, fill: '#a33f3c', stroke: '#fff', 'stroke-width': 6, 'paint-order': 'stroke' }), s('circle', { cx: 200, cy: 140 - ry, r: 5, fill: '#b3261e' }), text(218, 140 - ry - 10, 'A', { 'font-size': 20, 'font-weight': 700, fill: '#b3261e', stroke: '#fff', 'stroke-width': 4, 'paint-order': 'stroke' }));
        return svg;
    }

    // ---------- Trīs ziemeļi ----------
    // `state`: value (direkcijas leņķis), convergence, declination. Leņķi starp ziemeļiem zīmēti lielāki, nekā ir, un tas ir pateikts.
    function norths({ value, convergence, declination }) {
        const svg = s('svg', { viewBox: '0 0 420 330', class: 'learn-figure', role: 'img', 'aria-label': t('Režģa, īstie un magnētiskie ziemeļi un virziens uz mērķi', 'Grid, true and magnetic north and the direction to the target') }), [cx, cy] = [210, 215], LOOK = 2.5;
        const grid = 0, trueN = -convergence * LOOK, magnetic = trueN + declination * LOOK, target = value;
        const arrow = (a, r, name, cls) => { const [x, y] = polar(cx, cy, r, a), [tx, ty] = polar(cx, cy, r + 16, a); return s('g', { class: cls }, s('line', { x1: cx, y1: cy, x2: x, y2: y }), text(tx, ty, name, { 'font-size': 14, 'font-weight': 700 })); };
        const arc = (from, to, r, cls) => { const span = ((to - from) % 360 + 360) % 360, [x1, y1] = polar(cx, cy, r, from), [x2, y2] = polar(cx, cy, r, from + span); return s('path', { d: `M${x1} ${y1}A${r} ${r} 0 ${span > 180 ? 1 : 0} 1 ${x2} ${y2}`, class: cls, fill: 'none' }); };
        svg.append(arc(grid, target, 58, 'learn-n-grid'), arc(trueN, target, 74, 'learn-n-true'), arc(magnetic, target, 90, 'learn-n-magnetic'),
            arrow(grid, 160, t('režģa', 'grid'), 'learn-n-grid'), arrow(trueN, 128, '★', 'learn-n-true'), arrow(magnetic, 176, t('adata', 'needle'), 'learn-n-magnetic'), arrow(target, 104, t('mērķis', 'target'), 'learn-n-target'), s('circle', { cx, cy, r: 5 }));
        const all = C.directions({ value, from: 'grid', convergence, declination });
        return { svg, all };
    }

    // ---------- LKS-92 un MGRS režģa ziemeļi Latvijā ----------
    // Konverģence projekcijas zonai ar vidusmeridiānu `central`: plus nozīmē, ka režģa ziemeļi ir uz austrumiem no īstajiem.
    const convergence = (lon, lat, central) => Math.atan(Math.tan((lon - central) * RAD) * Math.sin(lat * RAD)) / RAD, zone = lon => lon < 24 ? { zone: 34, central: 21 } : { zone: 35, central: 27 };
    const TOWNS = [['Liepāja', 21.01, 56.51], ['Ventspils', 21.56, 57.39], ['Rīga', 24.11, 56.95], ['Valmiera', 25.42, 57.54], ['Rēzekne', 27.33, 56.51]];
    const gridNorths = (lon, lat) => ({ lks: convergence(lon, lat, 24), mgrs: convergence(lon, lat, zone(lon).central), zone: zone(lon).zone });
    const NORTH_LOOK = 6;
    const fan = (x, y, size, { lks, mgrs }) => s('g', { class: 'learn-fan' }, [[0, size, 'learn-n-true'], [lks, size * .92, 'learn-n-grid'], [mgrs, size * .92, 'learn-n-mgrs']].map(([a, r, cls]) => { const [x2, y2] = polar(x, y, r, a * NORTH_LOOK); return s('g', { class: cls }, s('line', { x1: x, y1: y, x2, y2 }), s('circle', { cx: x2, cy: y2, r: 3.2 })); }), s('circle', { cx: x, cy: y, r: 3 }));
    // Shēma pa garuma grādiem: kur ir abu režģu vidusmeridiāni un kā tur stāv režģa ziemeļi.
    function gridNorthMap() {
        const X0 = lon => 30 + (lon - 20.6) / 8 * 640, svg = s('svg', { viewBox: '0 0 700 330', class: 'learn-figure learn-norths', role: 'img', 'aria-label': t('LKS-92 un MGRS režģa ziemeļi piecās Latvijas pilsētās', 'LKS-92 and MGRS grid north in five towns of Latvia') });
        svg.append(s('rect', { x: X0(24), y: 34, width: 670 - X0(24), height: 226, class: 'learn-zone' }), ...[[21, 'MGRS 34', 'learn-n-mgrs'], [24, 'LKS-92', 'learn-n-grid'], [27, 'MGRS 35', 'learn-n-mgrs']].map(([lon, name, cls]) => s('g', { class: cls + ' learn-meridian' }, s('line', { x1: X0(lon), x2: X0(lon), y1: 34, y2: 260 }), text(Math.max(48, X0(lon)), 278, lon + '°', { 'font-size': 15, 'font-weight': 700 }), text(Math.max(48, X0(lon)), 296, name, { 'font-size': 14, 'font-weight': 700 }))),
            text((X0(20.6) + X0(24)) / 2, 20, t('34. zona', 'zone 34'), { 'font-size': 14 }), text((X0(24) + 670) / 2, 20, t('35. zona', 'zone 35'), { 'font-size': 14 }), text(350, 320, t('austrumu garums; leņķi palielināti ', 'longitude east; angles enlarged ') + NORTH_LOOK + t(' reizes', ' times'), { 'font-size': 13 }),
            ...TOWNS.map(([name, lon, lat], i) => { const y = 225 - (lat - 56.4) * 55 - (i % 2 ? 24 : 0); return s('g', {}, fan(X0(lon), y, 105, gridNorths(lon, lat)), text(Math.max(62, X0(lon)), y + 16, name, { 'font-size': 14, 'font-weight': 700 })); }));
        return svg;
    }
    function gridNorthFan(lon, lat = 57) { const value = gridNorths(lon, lat); return { svg: s('svg', { viewBox: '0 0 300 250', class: 'learn-figure learn-norths', role: 'img', 'aria-label': t('Īstie ziemeļi un abu režģu ziemeļi šajā garumā', 'True north and both grid norths at this longitude') }, fan(150, 225, 195, value)), ...value }; }

    // ---------- Kompass ar griežamu skalu ----------
    // `heading` ir virziens, kurā skatās; `dial` ir skaitlis pie rādītāja. Adata vienmēr rāda uz magnētiskajiem ziemeļiem.
    function compass({ dial = 0, changed = () => { } } = {}) {
        const ring = s('g', {}), needle = s('g', { class: 'learn-needle' }, s('path', { d: 'M150 78l9 72h-18z', class: 'learn-needle-n' }), s('path', { d: 'M150 222l9-72h-18z', class: 'learn-needle-s' }), s('circle', { cx: 150, cy: 150, r: 5 }));
        for (let a = 0; a < 360; a += 2) { const long = a % 10 === 0 ? 14 : 8, [x1, y1] = polar(150, 150, 118, a), [x2, y2] = polar(150, 150, 118 - long, a); ring.append(s('line', { x1, y1, x2, y2, 'stroke-width': a % 10 === 0 ? 1.8 : 1 })); }
        for (let a = 0; a < 360; a += 30) { const [x, y] = polar(150, 150, 92, a); ring.append(text(x, y, a === 0 ? t('Z', 'N') : a, { 'font-size': a === 0 ? 20 : 13, 'font-weight': 700, transform: `rotate(${a} ${x} ${y})`, class: a === 0 ? 'learn-north' : '' })); }
        ring.append(s('path', { d: 'M150 84l8 16h-5v98h-6v-98h-5z', class: 'learn-gate' }));
        const near = ring.cloneNode(true); // palielinātājam; skaitļus tur raksta atsevišķi
        near.querySelectorAll('text').forEach(label => label.remove());
        const svg = s('svg', { viewBox: '0 0 300 300', class: 'learn-compass', tabindex: 0, role: 'slider', 'aria-label': t('Kompasa skala', 'Compass dial'), 'aria-valuemin': 0, 'aria-valuemax': 359 },
            s('rect', { x: 14, y: 4, width: 272, height: 292, rx: 18, class: 'learn-plate' }), s('circle', { cx: 150, cy: 150, r: 122, class: 'learn-ring' }), ring, needle, s('path', { d: 'M150 6l9 20h-18z', class: 'learn-index' }), s('line', { x1: 150, y1: 26, x2: 150, y2: 44, class: 'learn-index' }));
        // Palielinātājs: tā pati skala pie rādītāja, trīsreiz lielāka.
        const lens = s('svg', { viewBox: '118 22 64 36', class: 'learn-lens', 'aria-hidden': 'true' }, s('rect', { x: 100, y: 0, width: 100, height: 80, class: 'learn-ring' }), near, s('path', { d: 'M150 31l-3-9h6z', class: 'learn-index' }));
        const numbers = s('g', {}); lens.append(numbers);
        let heading = 0, value = C.turn(dial), grip = null;
        function paint() {
            for (const dial of [ring, near]) dial.setAttribute('transform', `rotate(${-value} 150 150)`); needle.setAttribute('transform', `rotate(${-heading} 150 150)`);
            numbers.replaceChildren(...[-10, 0, 10].map(by => { const at = C.turn(Math.round(value / 10) * 10 + by), [x, y] = polar(150, 150, 98.5, at - value); return text(x, y, at, { 'font-size': 6, 'font-weight': 700 }); }));
            svg.setAttribute('aria-valuenow', Math.round(value) % 360);
        }
        const set = next => { value = C.turn(next); paint(); changed(value); };
        const angle = event => { const [x, y] = spot(svg, event); return Math.atan2(x - 150, 150 - y) / RAD; };
        svg.addEventListener('pointerdown', event => { event.preventDefault(); svg.focus({ preventScroll: true }); svg.setPointerCapture(event.pointerId); grip = angle(event); });
        svg.addEventListener('pointermove', event => { if (grip === null) return; const now = angle(event); set(value - (now - grip)); grip = now; });
        for (const name of ['pointerup', 'pointercancel']) svg.addEventListener(name, () => { grip = null; });
        keys(svg, (x, y, fine) => set((fine ? value : Math.round(value)) + (x || y) * (fine ? .2 : 1)));
        paint();
        return { svg, lens, get value() { return value; }, set, look(next) { heading = next; paint(); }, matched: () => C.difference(value, heading) };
    }

    // ---------- 360° panorāma ----------
    const PLACES = [{ object: 'church', azimuth: 40 }, { object: 'tower', azimuth: 128 }, { object: 'tree', azimuth: 214 }, { object: 'house', azimuth: 305 }];
    const VIEW = 64; // redzes lauks grādos
    function panorama({ targets = PLACES, heading = 0, changed = () => { }, numbers = false } = {}) {
        const canvas = h('canvas', { class: 'learn-pano', tabindex: 0, role: 'img', 'aria-label': t('Panorāma. Velciet pa kreisi vai pa labi, vai spiediet bultiņas.', 'Panorama. Drag left or right, or press the arrow keys.') }), video = h('video', { class: 'learn-camera', playsinline: true, muted: true, hidden: true }), box = h('div', { class: 'learn-view' }, video, canvas), ctx = canvas.getContext('2d');
        let stream = null, frame = 0, grip = null, look = C.turn(heading), alive = true;
        const wave = (a, k) => Math.sin(a * RAD * 3 + k) * .5 + Math.sin(a * RAD * 7 + k * 2.1) * .3 + Math.sin(a * RAD * 13 + k * 3.7) * .2;
        const place = (a, w) => { let by = C.turn(a - look); if (by > 180) by -= 360; return w / 2 + by / VIEW * w; };
        const DRAW = {
            church(x, y, u) { ctx.fillStyle = '#f3efe4'; ctx.fillRect(x - u * .5, y - u * .8, u, u * .8); ctx.fillRect(x - u * .16, y - u * 1.5, u * .32, u * .8); ctx.fillStyle = '#8d3b2f'; ctx.beginPath(); ctx.moveTo(x - u * .2, y - u * 1.5); ctx.lineTo(x, y - u * 2.2); ctx.lineTo(x + u * .2, y - u * 1.5); ctx.moveTo(x - u * .56, y - u * .78); ctx.lineTo(x - u * .16, y - u * 1.15); ctx.lineTo(x + u * .16, y - u * 1.15); ctx.lineTo(x + u * .56, y - u * .78); ctx.fill(); },
            tower(x, y, u) { ctx.strokeStyle = '#3c4650'; ctx.lineWidth = u * .07; ctx.beginPath(); ctx.moveTo(x - u * .34, y); ctx.lineTo(x - u * .12, y - u * 2); ctx.moveTo(x + u * .34, y); ctx.lineTo(x + u * .12, y - u * 2); for (let i = 0; i < 5; i++) { const a = .34 - i * .044, b = a - .044, y1 = y - u * i * .4, y2 = y1 - u * .4; ctx.moveTo(x - u * a, y1); ctx.lineTo(x + u * b, y2); ctx.moveTo(x + u * a, y1); ctx.lineTo(x - u * b, y2); } ctx.stroke(); ctx.fillStyle = '#5b6875'; ctx.fillRect(x - u * .24, y - u * 2.3, u * .48, u * .3); },
            house(x, y, u) { ctx.fillStyle = '#d9a35c'; ctx.fillRect(x - u * .6, y - u * .62, u * 1.2, u * .62); ctx.fillStyle = '#6d3b2a'; ctx.beginPath(); ctx.moveTo(x - u * .72, y - u * .6); ctx.lineTo(x, y - u * 1.15); ctx.lineTo(x + u * .72, y - u * .6); ctx.fill(); ctx.fillStyle = '#39424c'; ctx.fillRect(x - u * .12, y - u * .4, u * .24, u * .4); },
            tree(x, y, u) { ctx.fillStyle = '#5d4632'; ctx.fillRect(x - u * .08, y - u * .8, u * .16, u * .8); ctx.fillStyle = '#2f6b3a'; for (const [dx, dy, r] of [[0, -1.5, .5], [-.34, -1.15, .4], [.34, -1.15, .4]]) { ctx.beginPath(); ctx.arc(x + dx * u, y + dy * u, r * u, 0, 7); ctx.fill(); } }
        };
        function paint() {
            frame = 0;
            const box = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2), w = Math.max(2, Math.round(canvas.clientWidth * dpr)), hgt = Math.max(2, Math.round(canvas.clientHeight * dpr));
            if (!box.width) return;
            if (canvas.width !== w || canvas.height !== hgt) { canvas.width = w; canvas.height = hgt; }
            const line = hgt * .62, u = hgt * .15;
            ctx.clearRect(0, 0, w, hgt);
            if (!stream) {
                const sky = ctx.createLinearGradient(0, 0, 0, line); sky.addColorStop(0, '#7db4e0'); sky.addColorStop(1, '#e3f0f8'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, line);
                for (const [k, base, high, color] of [[1.3, .02, .09, '#9db9a8'], [4.1, 0, .05, '#7fa284']]) { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, line); for (let x = 0; x <= w; x += 6 * dpr) ctx.lineTo(x, line - hgt * (base + high * (.6 + wave(look + (x / w - .5) * VIEW, k)))); ctx.lineTo(w, line); ctx.fill(); }
                const ground = ctx.createLinearGradient(0, line, 0, hgt); ground.addColorStop(0, '#a9c585'); ground.addColorStop(1, '#6f9355'); ctx.fillStyle = ground; ctx.fillRect(0, line, w, hgt - line);
                for (let a = 0; a < 360; a += 9) { const x = place(a + wave(a, 2) * 3, w); if (x < -u || x > w + u) continue; const small = u * (.22 + .1 * wave(a, 5)); ctx.fillStyle = '#4d7f4c'; ctx.beginPath(); ctx.moveTo(x - small, line + small * .4); ctx.lineTo(x, line - small * 2); ctx.lineTo(x + small, line + small * .4); ctx.fill(); }
            }
            targets.forEach((target, i) => {
                const x = place(target.azimuth, w);
                if (x < -u * 1.5 || x > w + u * 1.5) return;
                DRAW[target.object || 'tower'](x, line + u * .5, u);
                if (numbers) { ctx.fillStyle = '#b3261e'; ctx.beginPath(); ctx.arc(x, line - u * 2.4, u * .34, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 ${u * .42}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(i + 1, x, line - u * 2.38); }
            });
            ctx.strokeStyle = 'rgb(179 38 30/.85)'; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, hgt); ctx.stroke();
        }
        const ask = () => { if (alive && !frame) frame = requestAnimationFrame(paint); };
        const set = next => { look = C.turn(next); ask(); changed(look); };
        canvas.addEventListener('pointerdown', event => { event.preventDefault(); canvas.focus({ preventScroll: true }); canvas.setPointerCapture(event.pointerId); grip = event.clientX; });
        canvas.addEventListener('pointermove', event => { if (grip === null) return; set(look - (event.clientX - grip) / canvas.getBoundingClientRect().width * VIEW); grip = event.clientX; });
        for (const name of ['pointerup', 'pointercancel']) canvas.addEventListener(name, () => { grip = null; });
        keys(canvas, (x, y, fine) => set(look + (x || y) * (fine ? .5 : 3)));
        const size = new ResizeObserver(ask); size.observe(canvas); ask();
        // Kameru ieslēdz tikai pēc pogas un vienmēr atlaiž: aizverot skatu, paslēpjot lapu vai pārejot citur.
        const stop = () => { stream?.getTracks().forEach(track => track.stop()); stream = null; video.srcObject = null; video.hidden = true; ask(); };
        async function camera(on) {
            stop();
            if (!on) return false;
            const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
            if (!alive) { got.getTracks().forEach(track => track.stop()); return false; }
            stream = got; video.srcObject = got; video.hidden = false; await video.play().catch(() => { }); ask();
            return true;
        }
        return { box, set, camera, get heading() { return look; }, get filming() { return !!stream; }, destroy() { alive = false; cancelAnimationFrame(frame); size.disconnect(); stop(); } };
    }
    // Skats no augšas: kur skatās un kur ir mērķi.
    function radar(targets, heading) {
        const [x1, y1] = polar(60, 60, 50, heading - VIEW / 2), [x2, y2] = polar(60, 60, 50, heading + VIEW / 2);
        return s('svg', { viewBox: '0 0 120 120', class: 'learn-radar', role: 'img', 'aria-label': t('Skats no augšas', 'View from above') }, s('circle', { cx: 60, cy: 60, r: 50, class: 'learn-ring' }), s('path', { d: `M60 60L${x1} ${y1}A50 50 0 0 1 ${x2} ${y2}z`, class: 'learn-cone' }), text(60, 18, t('Z', 'N'), { 'font-size': 12, 'font-weight': 700, class: 'learn-north' }), targets.map(({ azimuth }, i) => { const [x, y] = polar(60, 60, 38, azimuth); return s('g', { class: 'learn-blip' }, s('circle', { cx: x, cy: y, r: 7 }), text(x, y, i + 1, { 'font-size': 9, 'font-weight': 700 })); }), s('circle', { cx: 60, cy: 60, r: 3 }));
    }
    return { s, text, polar, spot, drag, keys, map, point, protractor, coordinateScale, division, symbol, contours, norths, gridNorths, gridNorthMap, gridNorthFan, TOWNS, compass, panorama, radar, PLACES, n };
})();
