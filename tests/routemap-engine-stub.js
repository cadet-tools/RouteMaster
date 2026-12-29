// Kartes dzinēja imitācija testiem: tā pati saskarne, bet izdomāta, taisnleņķa «ģeometrija». Īstiem aprēķiniem neder.
globalThis.mapEngine = (() => {
    const SCALE_X = 60800, SCALE_Y = 111300, E0 = 506531, N0 = 313079, LAT0 = 56.96126261, LNG0 = 24.10739839;
    const toGrid = ({ lat, lng }) => ({ e: E0 + (lng - LNG0) * SCALE_X, n: N0 + (lat - LAT0) * SCALE_Y });
    const open = new Set();
    return {
        version: 'stub', open, toGrid,
        printedGridNote: (id, grid) => id === 'base-b' && grid !== 'lks92' ? 'Šajā kartē ir iedrukāts LKS-92 režģis (' + grid + ').' : null,
        layers: () => [{ id: 'base-a', title: 'Parauga karte', kind: 'base', attribution: '' }, { id: 'base-b', title: 'Otra karte', kind: 'base', attribution: '' }, { id: 'over-1', title: 'Takas', kind: 'overlay', attribution: '' }],
        measureRoute(project, routeId) {
            if (project.source.georef === 'none') throw Object.assign(Error('Karte nav kalibrēta, tāpēc leņķus un attālumus nevar aprēķināt.'), { code: 'uncalibrated' });
            const planar = project.routes.find(r => r.id === routeId).pointIds.map(id => ({ id, ...window.mapEngine.placeToGrid(project, project.points.find(p => p.id === id).pos) }));
            return { engine: 'stub', grid: 'lks92', planar, legs: planar.slice(1).map((b, i) => ({ angle: (Math.atan2(b.e - planar[i].e, b.n - planar[i].n) * 180 / Math.PI + 360) % 360, distance: Math.hypot(b.e - planar[i].e, b.n - planar[i].n) })) };
        },
        // Simulētais režģis: tikai tests; formula ir kā konceptā.
        simulations: () => window.stubPairs || [{ realScale: 5000, scale: 25000, stepM: 200 }],
        placeToSimulated(project, pos) { const { anchor, as, scale, realScale } = project.grid.simulation, g = window.mapEngine.placeToGrid(project, pos), k = scale / realScale; return { e: (g.e - anchor.e) * k + as.e, n: (g.n - anchor.n) * k + as.n }; },
        simulateRoute(project, routeId) {
            const real = window.mapEngine.measureRoute(project, routeId), { scale, realScale } = project.grid.simulation;
            return { ...real, grid: 'simulated', planar: real.planar.map(({ id }) => ({ id, ...window.mapEngine.placeToSimulated(project, project.points.find(p => p.id === id).pos) })), legs: real.legs.map(l => ({ angle: l.angle, distance: l.distance * scale / realScale })) };
        },
        checkInstruments: ({ medium, scale, stepM }) => {
            const need = medium === 'paper' ? 40 * scale / 1000 : 1000, ok = medium === 'paper' ? stepM === need : stepM > 0 && stepM <= need;
            return [{ id: 'coordinateScale', status: ok ? 'ok' : 'unusable', code: ok ? null : stepM ? 'square-size' : 'no-grid', message: ok ? 'Koordinātu noteicējs der.' : 'Koordinātu noteicējs neder.', divisionM: ok ? need / 50 : null, suggestedStepM: ok ? null : need }];
        },
        planPrint(project, id) {
            const p = project.printProfiles.find(x => x.id === id), [w, h] = { A4: [210, 297], A3: [297, 420] }[p.page.size], size = p.page.orientation === 'portrait' ? [w, h] : [h, w];
            const pts = project.points.map(x => project.source.georef === 'none' ? { e: 0, n: 0 } : toGrid(x.pos));
            if (!pts.length) throw Object.assign(Error('Kartē nav punktu.'), { code: 'no-points' });
            const span = k => p.extent.scale && p.extent.area !== 'center' ? (Math.max(...pts.map(x => x[k])) - Math.min(...pts.map(x => x[k])) + 2 * p.extent.paddingM) * 1000 / p.extent.scale : 0;
            if (p.extent.mode === 'fit' && project.source.georef !== 'none') return { ok: true, plan: { size, title: p.text.title, page: { widthMm: size[0], heightMm: size[1] }, scale: 13700, plane: 'lks92', rotationDeg: 0, frame: { x: 12, y: 21, w: size[0] - 24, h: size[1] - 50 }, center: { e: 507000, n: 313000 }, warnings: [{ code: 'fit-scale', message: 'Mērogs ir aprēķināts.' }] } };
            const needed = { widthMm: span('e') + 20, heightMm: span('n') + 20 };
            return needed.widthMm <= size[0] && needed.heightMm <= size[1] ? { ok: true, plan: { size, title: p.text.title, page: { widthMm: size[0], heightMm: size[1] }, scale: p.extent.scale, plane: 'lks92', rotationDeg: p.extent.rotationDeg || 0, frame: { x: 12, y: 21, w: size[0] - 24, h: size[1] - 50 }, center: p.extent.area === 'center' ? p.extent.center : { e: 507000, n: 313000 } } } : { ok: false, reason: 'does-not-fit', needed };
        },
        // Kā dzinējā: lapas vieta (mm) → plakne; karte lapā ir pagriezta pulksteņrādītāja virzienā.
        pagePlace: ({ center, scale, frame, rotationDeg }) => ({ x, y }) => {
            const right = (x - frame.x - frame.w / 2) * scale / 1000, up = (frame.y + frame.h / 2 - y) * scale / 1000, a = rotationDeg * Math.PI / 180;
            return { e: center.e + right * Math.cos(a) - up * Math.sin(a), n: center.n + right * Math.sin(a) + up * Math.cos(a) };
        },
        symbols: [['circle', 'Aplis'], ['square', 'Kvadrāts'], ['diamond', 'Rombs'], ['triangle', 'Trīsstūris'], ['cross', 'Krusts'], ['double', 'Dubultaplis']].map(([id, name]) => ({ id, name })),
        symbolSvg: (id, { style, strokes } = {}) => '<svg viewBox="0 0 36 36" data-symbol="' + id + '" data-strokes="' + (strokes?.length || 0) + '"><circle cx="18" cy="18" r="12" fill="none" stroke="' + (style?.color || '#ff3b3b') + '" stroke-width="3"/></svg>',
        findPlace: text => { const m = text.match(/^(\d{6}) (\d{6})$/); return m ? { space: 'wgs84', lat: LAT0 + (m[2] - N0) / SCALE_Y, lng: LNG0 + (m[1] - E0) / SCALE_X } : null; },
        async searchAddress(text) { window.stubAsked = (window.stubAsked || 0) + 1; if (window.stubNoNetwork) throw Error('network'); return text === 'nekas' ? [] : ['Meža iela 1', 'Meža iela 2'].map((title, i) => ({ title, pos: { space: 'wgs84', lat: LAT0 + .002 * i, lng: LNG0 + .01 } })); },
        toMgrs: () => '35V LD 00000 00000',
        renderPreview(plan, host) { host.innerHTML = '<div class="stub-sheet" style="background:#fff;color:#000;border:1px solid;width:' + plan.size[0] + 'px;height:' + plan.size[1] + 'px"></div>'; host.firstChild.textContent = plan.title; },
        async renderPdf(plan, { onProgress }) { onProgress({ done: 1, total: 2 }); if (window.stubMissingTile) throw Object.assign(Error('tile'), { code: 'missing-tile' }); return { pdf: new Blob(['%PDF-1.4 imitācija'], { type: 'application/pdf' }), report: {} }; },
        gridStep: true,
        placeToGrid: (project, pos) => pos.space === 'image' ? { e: project.source.calibration.pairs[0].e + (pos.x - project.source.calibration.pairs[0].x) * 10, n: project.source.calibration.pairs[0].n - (pos.y - project.source.calibration.pairs[0].y) * 10 } : toGrid(pos),
        calibrate(source, pairs) {
            if (pairs[0].e === pairs[1].e && pairs[0].n === pairs[1].n) throw Object.assign(Error('Punkti nesader kopā.'), { code: 'bad-calibration' });
            return { source: { ...source, georef: 'calibrated', calibration: { grid: 'lks92', pairs, residualM: pairs.length > 2 ? 1.5 : null } }, residualM: pairs.length > 2 ? 1.5 : null, residuals: [] };
        },
        async openFile(file, { page } = {}) {
            if (file.type === 'application/pdf') return { source: { kind: 'pdf', widthPx: 3000, heightPx: 2000 }, blob: file, pageCount: 3 };
            const image = await createImageBitmap(file);
            return { source: { kind: 'image', widthPx: image.width, heightPx: image.height }, blob: file, pageCount: 1 };
        },
        createMap(host, options) {
            const on = {}, image = options.project.source.kind !== 'online', emit = (name, data) => on[name]?.(data);
            let state = { ...options }, scale = 25000;
            const size = () => host.getBoundingClientRect(), W = image ? options.project.source.widthPx : 0.05, H = image ? options.project.source.heightPx : 0.02;
            const place = pos => image ? [pos.x / W, pos.y / H] : [(pos.lng - LNG0) / W + 0.2, 0.6 - (pos.lat - LAT0) / H];
            const locate = (fx, fy) => image ? { space: 'image', x: fx * W, y: fy * H } : { space: 'wgs84', lat: LAT0 + (0.6 - fy) * H, lng: LNG0 + (fx - 0.2) * W };
            const fraction = e => { const b = size(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
            function draw() {
                host.replaceChildren(...state.project.points.map(p => {
                    const [x, y] = place(p.pos), dot = document.createElement('div');
                    const look = state.project.look, style = { ...look?.base }; for (const [k, v] of Object.entries(look?.points[p.id] || {})) if (v !== null) style[k] = v;
                    dot.className = 'stub-point'; dot.dataset.id = p.id; dot.dataset.look = p.symbol + ' ' + (style.color || '-') + ' ' + (style.sizeMm || '-'); dot.textContent = p.name;
                    dot.style.cssText = 'position:absolute;transform:translate(-50%,-50%);padding:4px;border-radius:9px;background:' + (p.id === state.selectedId ? '#fc3' : '#fff') + ';color:#000;left:' + x * 100 + '%;top:' + y * 100 + '%';
                    dot.addEventListener('pointerdown', down => { down.stopPropagation(); let moved = false; const move = e => { moved = true; [dot.style.left, dot.style.top] = fraction(e).map(v => v * 100 + '%'); }, up = e => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); if (moved) emit('pointMoved', { id: p.id, pos: locate(...fraction(e)) }); else emit('pointSelected', { id: p.id }); }; addEventListener('pointermove', move); addEventListener('pointerup', up); });
                    dot.addEventListener('click', e => e.stopPropagation());
                    return dot;
                }));
            }
            const click = e => emit('click', { pos: locate(...fraction(e)) });
            host.addEventListener('click', click);
            const map = { on: (name, fn) => { on[name] = fn; }, update(next) { state = { ...state, ...next }; draw(); }, fit() {}, resize() {}, getView: () => state.project?.view ?? { center: { lat: LAT0, lng: LNG0 }, zoom: 12 }, setView(view) { state = { ...state, project: { ...state.project, view } }; draw(); }, destroy() { host.removeEventListener('click', click); open.delete(map); }, emit };
            open.add(map);
            draw();
            // Otrajai kartei robeža ir tālāk, kā īstajiem avotiem.
            const limits = () => ({ min: state.project.source.layerId === 'base-b' ? 20000 : 2000, max: 5e6 });
            Object.assign(map, { project: () => state.project, getScale: () => scale, getScaleLimits: limits, setScale(n) { scale = Math.min(Math.max(n, limits().min), limits().max); }, showPlace(place) { map.shown = place; }, showPoint(id) { map.visited = id; }, showRoute(id) { map.visited = id; } });
            return map;
        }
    };
})();

// Dzinēja `scales` aizvietotājs publiskajām pārbaudēm, kurās īstā dzinēja nav. Tikai tas, ko studija izsauc, un tikai testu mērogiem;
// īsto matemātiku pārbauda dzinēja repozitorijā un ar īsto dzinēju tests/map-scales.cjs.
(() => {
    const SCALES = [1000, 2000, 2500, 5000, 7500, 10000, 12500, 15000, 20000, 25000, 50000, 75000, 100000, 125000, 200000, 250000, 500000, 1000000];
    const STEPS = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000], LIST = [[25000, 1000, 20, true], [50000, 1000, 50, true], [100000, 1000, 100, true], [15000, 1000, 20], [250000, 10000, 200]];
    const full = (id, scale, rangeM, divisionM, quick = false, name) => ({ id, scale, rangeM, divisionM, edgeMm: rangeM * 1000 / scale, divisions: rangeM / divisionM, quick, custom: !LIST.some(x => 'r' + x[0] === id), ...(name && { name }) });
    const list = () => LIST.map(([scale, ...rest]) => full('r' + scale, scale, ...rest)), same = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(a, b);
    const cleanReader = x => x?.scale >= 100 && x.rangeM > 0 && x.divisionM > 0 && x.divisionM <= x.rangeM ? { ok: true, reader: full(x.id || 'own-' + x.scale + '-' + x.rangeM + '-' + x.divisionM, x.scale, x.rangeM, x.divisionM, false, x.name) } : { ok: false, issues: [{ field: 'scale', code: 'scale-range' }] };
    const readerFrom = v => v && typeof v === 'object' ? list().find(r => r.id === v.id && !v.name) || cleanReader(v).reader || null : list().find(r => r.id === v || r.scale === v) || null;
    const storedReader = v => { const r = readerFrom(v); return !r ? null : r.quick ? r.scale : { id: r.id, scale: r.scale, rangeM: r.rangeM, divisionM: r.divisionM, ...(r.name && { name: r.name }) }; };
    const squareMm = (scale, stepM) => stepM * 1000 / scale, near = (r, scale) => r.rangeM * scale / r.scale;
    const checkReader = ({ reader, scale, stepM }) => { const r = readerFrom(reader), need = near(r, scale); return { status: same(stepM, need) ? 'ok' : stepM && stepM < need ? 'warning' : 'unusable', squareMm: squareMm(scale, stepM), edgeMm: r.edgeMm, suggestedStepM: need }; };
    const stepForReader = ({ scale, reader }) => { const r = readerFrom(reader); return r.id === 'r25000' ? scale <= 2500 ? 100 : scale <= 7500 ? 200 : scale <= 15000 ? 500 : scale <= 30000 ? 1000 : scale <= 60000 ? 2000 : scale <= 120000 ? 5000 : 10000 : STEPS.reduce((a, b) => Math.abs(Math.log(b / near(r, scale))) < Math.abs(Math.log(a / near(r, scale))) ? b : a); };
    const scales = {
        MAP_SCALES: SCALES, ROUND_STEPS: STEPS, STANDARD_PRESETS: [{ id: 'std-25000', scale: 25000, stepM: 1000, reader: 25000 }], squareMm, cleanReader, readerFrom, storedReader, checkReader, stepForReader, listReaders: list,
        isMapScale: v => Number.isInteger(v) && v >= 1000 && v <= 1000000, cleanPreset: x => x?.name && x.parts ? x : null,
        gridSteps: (scale, extra = []) => [...new Set([...STEPS.filter(s => squareMm(scale, s) >= 5 && squareMm(scale, s) <= 200), ...extra.filter(Boolean)])].sort((a, b) => a - b),
        scalesForReader: v => SCALES.filter(s => { const step = near(readerFrom(v), s); return step >= 50 && step <= 10000 && STEPS.includes(step) && !/^25/.test(step); }),
        gridSolutions: ({ scale, stepM, reader }) => checkReader({ reader, scale, stepM }).status !== 'ok' && STEPS.includes(near(readerFrom(reader), scale)) ? [{ change: 'step', scale, stepM: near(readerFrom(reader), scale), reader }] : [],
        taskStep: (stepM, { realScale, scale }) => Math.round(stepM * scale / realScale), screenReader: ({ scale }) => full('auto-1000', scale, 1000, 20),
        trainingGrid: ({ realScale, scale }) => scale > realScale ? { ok: true, taskStepM: 1000, pair: { realScale, scale, stepM: 1000 * realScale / scale } } : { ok: false },
        sheetNumbers({ scale, stepM, reader, simulation }) { const factor = simulation ? simulation.scale / simulation.realScale : 1, r = readerFrom(reader); return { printScale: scale, taskScale: scale * factor, simulated: !!simulation, factor, stepM, taskStepM: stepM * factor, squareMm: squareMm(scale, stepM), reader: r, check: checkReader({ reader: r, scale: scale * factor, stepM: stepM * factor }) }; }
    };
    globalThis.mapEngine.scales = scales;
})();
