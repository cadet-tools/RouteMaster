// Studio karte uzdevumos: vadītājs izvēlas karti un vietu, šī ierīce no tās izveido atsevišķu attēlu. Studio projektu tikai nolasa.
// Vietu un kartes attēlus nosaka dzinēja drukas plāns (`planPrint`), tāpēc savas karšu matemātikas te nav.
const labArea = (() => {
    const { t, h } = routeModule, L = routeLab, PX = 2400, SIZES = [10000, 5000, 3000, 2500, 2000, 1500];
    const fail = code => { throw Object.assign(Error(code), { code }); }, plain = html => String(html || '').replace(/<[^>]*>/g, '').replace(/&copy;/g, '©').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    const TEXT = {
        outside: t('Apgabals šeit neietilpst kartē. Klikšķiniet tuvāk kartes vidum vai izvēlieties lielāku mērogu.', 'The area does not fit on the map here. Click nearer the middle of the map or choose a larger scale.'),
        tiles: t('Daļu kartes neizdevās lejupielādēt. Pārbaudiet internetu un mēģiniet vēlreiz.', 'A part of the map could not be downloaded. Check the internet connection and try again.'),
        'file-missing': t('Šīs kartes attēls nav šajā ierīcē. Atveriet to RouteMap Studio un pievienojiet failu vēlreiz.', 'The picture of this map is not on this device. Open it in RouteMap Studio and add the file again.'),
        denied: t('Šīs kartes noteikumi neatļauj to nodot citiem.', 'The terms of this map do not allow passing it on.')
    };
    const message = error => TEXT[error?.code] || t('Karti neizdevās sagatavot. Mēģiniet citu vietu vai karti.', 'The map could not be prepared. Try another place or map.');
    // Uzdevumiem vajag vietu dabā. Kartes bez koordinātām (`none`, `scaled`) sarakstā nav.
    const list = () => routeSurfaces.studioList().filter(x => ['calibrated', 'georeferenced'].includes(x.scaled)).flatMap(x => [...x.versions.slice().sort((a, b) => b.number - a.number).map(v => ({ key: x.id + '|' + v.id, name: x.name + t(', versija ', ', version ') + v.number })), { key: x.id + '|', name: x.name + t(', pašreizējais projekts', ', current project') }]);
    const place = ({ e, n }) => ({ space: 'wgs84', ...mapEngine.geo.fromPlane({ e, n }, 'lks92') });
    const box = ({ e, n }, w) => { const high = w * .8, snap = v => Math.round(v / 100) * 100; return { e: snap(e - w / 2), n: snap(n - high / 2), w, h: high }; };
    const corners = a => [[0, 0], [a.w, 0], [a.w, a.h], [0, a.h]].map(([x, y]) => ({ e: a.e + x, n: a.n + y }));
    // Lielākais apgabals ap izvēlēto vietu, kas viss ir kartē un kurā ietilpst uzdevumi šajā mērogā.
    function fit(project, center, mapScale) {
        const { source } = project, seen = source.kind === 'online' ? null : mapEngine.visibleMapOf?.(source) || { x: 0, y: 0, w: source.widthPx, h: source.heightPx }, want = Math.max(3000, mapScale * .2);
        for (const w of SIZES) { if (w > want || !L.areaFits({ w, h: w * .8, mapScale })) continue; const a = box(center, w); if (!seen || corners(a).every(p => { const { x, y } = mapEngine.placeToImage(project, place(p)); return x >= seen.x - 1 && y >= seen.y - 1 && x <= seen.x + seen.w + 1 && y <= seen.y + seen.h + 1; })) return a; }
        return null;
    }
    const picture = src => new Promise((done, bad) => { const image = new Image(); image.onload = () => done(image); image.onerror = () => bad(Error('image')); image.src = src; });
    async function tile(url, project, assets) {
        if (url.startsWith('asset:')) { const own = await mapEngine.renderAsset(assets[project.source.assetId], project.source); try { return await picture(own); } finally { URL.revokeObjectURL(own); } }
        for (let attempt = 0; ; attempt++) try { const r = await fetch(url, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw Error(r.status); return await createImageBitmap(await r.blob()); } catch (error) { if (attempt === 2) { console.error(error); fail('tiles'); } await new Promise(done => setTimeout(done, 500)); }
    }
    // Tikai karte: vadītāja punkti, maršruti, režģis un apzīmējumi attēlā nenonāk.
    async function render({ project, assets }, a) {
        const bare = { ...project, points: [], routes: [], grid: { type: 'none' }, overlay: undefined }, profile = scale => ({ page: { size: 'A3', orientation: 'landscape' }, extent: { area: 'center', center: { e: a.e + a.w / 2, n: a.n + a.h / 2 }, widthM: a.w, heightM: a.h, mode: 'fixed', scale, rotationDeg: 0 }, grid: { type: 'none' }, points: { show: 'none' }, output: { minDpi: Math.min(300, PX / (a.w * 1000 / scale / 25.4)) } });
        const plan = scale => { const made = mapEngine.planPrint(bare, profile(scale), {}); if (!made.ok) throw Object.assign(Error(made.message), { code: made.reason, needed: made.needed }); return made.plan; };
        let made; try { made = plan(a.w * 1000 / 380); } catch (error) { if (!error.needed) throw error; made = plan(error.needed.scale); }
        const mm = 1000 / made.scale, k = PX / (a.w * mm), canvas = Object.assign(document.createElement('canvas'), { width: PX, height: Math.round(a.h * mm * k) }), ctx = canvas.getContext('2d'), mid = { x: made.frame.x + made.frame.w / 2, y: made.frame.y + made.frame.h / 2 };
        const at = p => [(p.x - mid.x) * k + canvas.width / 2, (p.y - mid.y) * k + canvas.height / 2], images = made.items.filter(item => item.kind === 'image'), ready = new Map(), queue = images.slice();
        await Promise.all(Array.from({ length: 6 }, async () => { for (let item; (item = queue.shift());) ready.set(item, await tile(item.url, project, assets)); }));
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.imageSmoothingQuality = 'high';
        for (const item of images) {
            const [tl, tr, , bl] = item.corners.map(at), u = [tr[0] - tl[0], tr[1] - tl[1]], v = [bl[0] - tl[0], bl[1] - tl[1]], cut = item.clip?.part, bleed = item.url.startsWith('asset:') ? 0 : .5, bx = bleed / Math.hypot(...u), by = bleed / Math.hypot(...v);
            ctx.save(); ctx.globalAlpha = item.opacity; ctx.setTransform(...u, ...v, ...tl); if (cut) { ctx.beginPath(); ctx.rect(cut.x, cut.y, cut.w, cut.h); ctx.clip(); } ctx.drawImage(ready.get(item), -bx, -by, 1 + 2 * bx, 1 + 2 * by); ctx.restore();
        }
        const webp = await new Promise(done => canvas.toBlob(done, 'image/webp', .85)); return webp?.type === 'image/webp' ? webp : new Promise(done => canvas.toBlob(done, 'image/jpeg', .88));
    }
    const credit = ({ source, layers }) => [...new Set([source.rights?.attribution, ...(source.kind === 'online' ? mapEngine.layers().filter(l => (layers || []).some(x => x.id === l.id && x.visible !== false)).map(l => l.attribution) : [])].map(plain).filter(Boolean))].join(' · ');
    const dot = (id, pos) => ({ id, name: '', role: 'control', symbol: 'circle', legend: '', code: '', notes: '', pos });

    // Izvēle formā. Mezgls dzīvo ilgāk par formu, tāpēc karte nepazūd, kad vadītājs maina citus iestatījumus.
    function chooser(kept = null) {
        let studio = null, map = null, center = null, area = null, turn = 0;
        const maps = list(), status = h('p', { class: 'muted', role: 'status', 'data-area-status': true }), canvas = h('div', { class: 'lead-area-map', hidden: true }), size = new ResizeObserver(() => map?.resize());
        const which = h('select', { name: 'areaMap', onchange: () => pick() }, h('option', { value: '' }, t('Mācību lapa (izdomāts apvidus)', 'Training sheet (invented terrain)')), kept && h('option', { value: 'kept', selected: true }, t('Tā pati karte: ', 'The same map: ') + kept.name), maps.map(x => h('option', { value: x.key }, x.name)));
        const scale = h('select', { name: 'areaScale', onchange: () => paint() }, L.MAP_SCALES.map(v => h('option', { value: String(v), selected: v === 25000 }, routeTools.ratio(v)))), scaleBox = h('label', { class: 'lab-field', hidden: true }, h('span', {}, t('Uzdevumu mērogs', 'Scale of the tasks')), scale);
        const node = h('fieldset', { class: 'lab-group lead-area' }, h('legend', {}, t('Karte uzdevumiem ar instrumentiem', 'Map for tasks with instruments')), h('div', { class: 'lab-fields' }, h('label', { class: 'lab-field' }, h('span', {}, t('Karte', 'Map')), which), scaleBox), canvas, status);
        const idle = () => { status.textContent = which.value === 'kept' ? kept.name + ' · ' + routeTools.ratio(kept.mapScale) : maps.length ? '' : t('Lai lietotu savu karti, vispirms pievienojiet to RouteMap Studio un kalibrējiet.', 'To use your own map, first add it in RouteMap Studio and calibrate it.'); };
        function paint() {
            if (!studio) return; area = center && fit(studio.project, center, +scale.value);
            const marks = area ? corners(area).map((p, i) => dot('k' + i, place(p))) : [], shown = { ...studio.project, points: marks, routes: area ? [{ id: 'area', name: '', pointIds: ['k0', 'k1', 'k2', 'k3', 'k0'] }] : [], overlay: undefined };
            if (map) map.update({ project: shown });
            const km = v => String(v / 1000).replace('.', routeModule.english ? '.' : ',');
            status.textContent = area ? t(`Uzdevumi būs ietvarā: ${km(area.w)} × ${km(area.h)} km. Klikšķiniet kartē, lai to pārvietotu. `, `The tasks will be inside the frame: ${km(area.w)} × ${km(area.h)} km. Click on the map to move it. `) + (studio.project.source.rights?.export === 'allowed' ? '' : t('Pārliecinieties, ka šo karti drīkst nodot dalībniekiem.', 'Make sure you are allowed to pass this map on to the participants.')) : TEXT.outside; status.classList.toggle('rtool-warn', !area);
            return shown;
        }
        async function pick() {
            const own = ++turn; map?.destroy(); map = null; studio = null; area = null; canvas.hidden = scaleBox.hidden = true; status.classList.remove('rtool-warn'); idle(); if (!which.value || which.value === 'kept') return;
            try {
                const [id, version] = which.value.split('|'), got = await routeSurfaces.studio(id, version || null); if (own !== turn) return;
                const { project } = got, { source } = project; if ([source.rights?.export, source.rights?.display].includes('denied')) fail('denied');
                const middle = project.points?.length ? project.points.map(p => mapEngine.placeToGrid(project, p.pos, 'lks92')) : source.kind === 'online' ? [mapEngine.geo.toPlane(project.view?.center || { lat: 56.95, lng: 24.1 }, 'lks92')] : [mapEngine.placeToGrid(project, { space: 'image', x: source.widthPx / 2, y: source.heightPx / 2 }, 'lks92')], mean = key => middle.reduce((sum, p) => sum + p[key], 0) / middle.length;
                studio = got; center = { e: mean('e'), n: mean('n') };
                if (!fit(project, center, +scale.value) && source.kind !== 'online') center = mapEngine.placeToGrid(project, { space: 'image', x: source.widthPx / 2, y: source.heightPx / 2 }, 'lks92');
                canvas.hidden = scaleBox.hidden = false; map = mapEngine.createMap(canvas, { project: { ...paint(), view: null }, assets: got.assets, scaleBar: true, lang: routeModule.lang, mode: 'select' });
                map.on('click', ({ pos }) => { center = mapEngine.placeToGrid(project, pos, 'lks92'); paint(); }); size.observe(canvas);
            } catch (error) { if (own !== turn) return; if (!error.code) console.error(error); canvas.hidden = scaleBox.hidden = true; studio = null; status.textContent = message(error); status.classList.add('rtool-warn'); }
        }
        idle();
        return { node, get active() { return !!which.value; },
            // Sagatavo attēlu un tā aprakstu. Kontrolsumma sasaista noteikumus ar tieši šo attēlu.
            async make(sim = null) {
                if (which.value === 'kept') return { area: kept, blob: null }; if (!studio) fail('map');
                const mapScale = sim ? sim.realScale : +scale.value, a = center && fit(studio.project, center, mapScale); if (!a) fail('outside');
                status.textContent = t('Sagatavo kartes attēlu…', 'Preparing the map picture…'); const blob = await render(studio, a); return { area: { id: await labPictures.hash(blob), ...a, mapScale, name: which.selectedOptions[0].textContent, credit: credit(studio.project) }, blob };
            },
            destroy() { turn++; size.disconnect(); map?.destroy(); map = null; } };
    }
    return { chooser, render, fit, message };
})();
