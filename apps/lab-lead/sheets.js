// Kontrolēta darba lapas attēli. Vadītāja ierīce visu pārvērš parastā attēlā, tāpēc dalībnieks nesaņem koordinātas, sēklu vai zīmes nosaukumu.
const labSheets = (() => {
    const X = routeExercises, css = () => [...document.styleSheets].filter(sheet => /learning\.css/.test(sheet.href || '')).flatMap(sheet => [...sheet.cssRules]).map(rule => rule.cssText).filter(text => /learn-/.test(text) && !/^@media|data-theme/.test(text)).join('\n');
    const load = src => new Promise((done, fail) => { const image = new Image(); image.onload = () => done(image); image.onerror = () => fail(Error('image')); image.src = src; });
    const small = canvas => { const webp = canvas.toDataURL('image/webp', .82); return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', .85); };
    async function drawing(svg, width) {
        const [, , w, high] = svg.getAttribute('viewBox').split(' ').map(Number), copy = svg.cloneNode(true), style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
        // Kartes un zīmes vienmēr ir gaišas, tāpēc attēlā der gaišās krāsas neatkarīgi no vadītāja tēmas.
        style.textContent = ':root{--surface:#fff;--ink:#18211C;--line:#ccc;--line-strong:#999;--muted:#555}svg{color:#18211C;font-family:system-ui,sans-serif}' + css(); copy.prepend(style); copy.setAttribute('width', width); copy.setAttribute('height', Math.round(width * high / w)); copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        const image = await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy))), canvas = document.createElement('canvas'); canvas.width = width; canvas.height = Math.round(width * high / w);
        const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(image, 0, 0, canvas.width, canvas.height); return small(canvas);
    }
    // Apvidus izgriezums ar režģi, punktiem un līniju. `widthM` ir uzdevuma metri (simulācijā mācību režģa metri).
    function map(exercise, cut, base = null, credit = '', px = 1500) {
        const g = exercise.given, O = g.area ? { e: g.area[0], n: g.area[1] } : X.ORIGIN, k = px / cut.size[0], canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'); canvas.width = px; canvas.height = Math.round(cut.size[1] * k);
        const at = ([x, y]) => [(x - cut.from[0]) * k, canvas.height - (y - cut.from[1]) * k], mm = k * g.mapScale / 1000, S = g.sim, unit = px / 1500;
        if (g.area) { const per = base.naturalWidth / g.area[2]; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(base, cut.from[0] * per, base.naturalHeight - (cut.from[1] + cut.size[1]) * per, cut.size[0] * per, cut.size[1] * per, 0, 0, canvas.width, canvas.height); }
        else routeTerrain.draw(ctx, { scale: k, mm, from: cut.from });
        const step = 1000 / cut.factor, lines = [0, 1].map(axis => { const own = v => S ? [S.as.e, S.as.n][axis] + (v + [O.e, O.n][axis] - [S.anchor.e, S.anchor.n][axis]) * cut.factor : v + [O.e, O.n][axis], back = v => S ? (v - [S.as.e, S.as.n][axis]) / cut.factor + [S.anchor.e, S.anchor.n][axis] - [O.e, O.n][axis] : v - [O.e, O.n][axis]; const out = []; for (let v = Math.ceil(own(cut.from[axis]) / 1000) * 1000; back(v) < cut.from[axis] + cut.size[axis]; v += 1000) out.push([back(v), v / 1000]); return out; });
        const label = (text, x, y) => { ctx.font = `700 ${22 * unit}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 7 * unit; ctx.strokeStyle = '#fbfaf4'; ctx.strokeText(text, x, y); ctx.fillStyle = '#1c4e80'; ctx.fillText(text, x, y); };
        ctx.strokeStyle = '#1c4e80'; ctx.lineWidth = 1.6 * unit;
        for (const [axis, list] of lines.entries()) for (const [v] of list) { const [x, y] = at(axis ? [0, v] : [v, 0]); ctx.beginPath(); if (axis) { ctx.moveTo(0, y); ctx.lineTo(px, y); } else { ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); } ctx.stroke(); }
        for (const [v, text] of lines[0]) { const x = at([v, 0])[0]; if (x > 60 * unit && x < px - 30 * unit) label(text, x, 20 * unit); } for (const [v, text] of lines[1]) { const y = at([0, v])[1]; if (y > 45 * unit && y < canvas.height - 18 * unit) label(text, 34 * unit, y); }
        const dot = (place, name) => { const [x, y] = at(place); ctx.strokeStyle = '#b3261e'; ctx.lineWidth = 3 * unit; ctx.beginPath(); ctx.arc(x, y, 13 * unit, 0, 7); ctx.stroke(); ctx.fillStyle = '#b3261e'; ctx.beginPath(); ctx.arc(x, y, 2.6 * unit, 0, 7); ctx.fill(); ctx.font = `700 ${32 * unit}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 8 * unit; ctx.strokeStyle = '#fbfaf4'; ctx.strokeText(name, x + 26 * unit, y - 24 * unit); ctx.fillText(name, x + 26 * unit, y - 24 * unit); };
        if (g.from) { const [a, b] = [at(g.from), at(g.to)]; ctx.strokeStyle = '#b3261e'; ctx.lineWidth = 3 * unit; ctx.setLineDash([16 * unit, 10 * unit]); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); ctx.setLineDash([]); dot(g.from, 'A'); dot(g.to, 'B'); }
        else if (exercise.generator !== 'map-plot') dot(g.point, 'A');
        return { map: true, src: small(canvas), widthM: cut.size[0] * cut.factor, mapScale: X.taskScale(g), ...(credit && { credit }) };
    }
    async function make(record) {
        const out = [], own = record.task.rules.area, source = own && record.crops.some(Boolean) ? URL.createObjectURL(await labPictures.load('idb:area:' + own.id)) : '', base = source ? await load(source) : null;
        for (const [n, exercise] of record.exercises.entries()) {
            let picture = null;
            if (record.crops[n]) picture = map(exercise, record.crops[n], base, own?.credit);
            else { const view = routeTrainer.views[exercise.generator]?.(exercise.given, false), svg = view?.node.querySelector('svg'); if (svg) picture = { src: await drawing(svg, ['symbol-name', 'symbol-category'].includes(exercise.generator) ? 480 : exercise.generator === 'symbol-pick' ? 900 : exercise.generator === 'contour-height' ? 760 : 1200) }; view?.destroy?.(); }
            out.push(routeLab.sheetOf(exercise, record.answers[n], picture));
        }
        if (source) URL.revokeObjectURL(source);
        return out;
    }
    return { make };
})();
