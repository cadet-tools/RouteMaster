// RouteMap punktu noformējums: forma, krāsas, izmērs, līnija un pašu zīmēti simboli (docs/ROUTEMAP-MODEL.md, `look`).
// Zīmē dzinējs gan ekrānā, gan PDF failā; šeit ir tikai projekta izmaiņas un panelis. Iespējas pārņemtas no Virtual Compass V2.
const routeMapLook = (() => {
    const NONE = Object.freeze({ color: null, labelColor: null, labelOutline: null, sizeMm: null, lineMm: null });
    // Ko rāda vadīklās, kamēr nekas nav izvēlēts: tas pats, ko dzinējs zīmē bez noformējuma.
    const SHOWN = Object.freeze({ color: '#ff3b3b', labelColor: '#000000', labelOutline: '#ffffff', sizeMm: 6, lineMm: 0.45 });
    const PALETTE = ['#000000', '#595959', '#a6a6a6', '#ffffff', '#c00000', '#ff3b3b', '#b0006e', '#ffc000', '#ffff00', '#92d050', '#00b050', '#00b0f0', '#0070c0', '#002060', '#7030a0', '#7a5c00'];
    const AREA = 36, MAX_SYMBOLS = 20, MAX_STROKES = 20, MAX_DOTS = 300;
    const at = d => d.look ||= { base: null, points: {}, symbols: [] };
    // `ids` null: visi punkti. Tad atsevišķo punktu vērtība šajā laukā pazūd, citādi izvēle «visiem» uz tiem neiedarbotos.
    function setStyle(d, ids, key, value) {
        const look = at(d);
        if (ids) for (const id of ids) look.points[id] = { ...NONE, ...look.points[id], [key]: value };
        else { look.base = { ...NONE, ...look.base, [key]: value }; for (const id of Object.keys(look.points)) look.points[id][key] = null; }
    }
    function setSymbol(d, ids, symbol) { for (const p of d.points) if (!ids || ids.includes(p.id)) p.symbol = symbol; }
    function clear(d, ids) {
        const look = at(d);
        if (ids) for (const id of ids) delete look.points[id];
        else { look.base = null; look.points = {}; }
    }
    // Ieslēdzot simboli paliek tik lieli, kādi tie ir pašlaik (`scale` ir skata mērogs); no tā brīža tie aug un sarūk līdzi kartei.
    const scaleOf = scale => Math.min(1e7, Math.max(10, Math.round(scale)));
    function setScaling(d, on, scale) { if (on) Object.assign(at(d), { scaleWithMap: true, ...(scale && { scaleAt: scaleOf(scale * (d.look?.base?.sizeMm ? 1 : 1.3)) }) }); /* bez izvēlēta izmēra simbols ekrānā ir ap 8 mm */ else if (d.look) { delete d.look.scaleWithMap; delete d.look.scaleAt; } }
    // Cik liels simbols kartē ir tagad, milimetros; izdrukas izmēru (`sizeMm`) tas nemaina.
    const seenMm = (look, sizeMm, scale) => sizeMm * (look.scaleAt || 25000) / scale;
    function setSeen(d, sizeMm, scale, mm) { at(d).scaleAt = scaleOf(mm / sizeMm * scale); }
    // Režģa krāsa kartē. Drukas lapas, kurām nav savas krāsas, mainās līdzi; null atjauno parasto.
    const GRID_COLOR = '#1E5F96'; // tā pati, ko drukā lieto pēc noklusējuma (print.js)
    function setGridColor(d, value) {
        const old = (d.look?.gridColor || GRID_COLOR).toLowerCase();
        for (const x of d.printProfiles) if (x.grid.type !== 'none' && x.grid.color?.toLowerCase() === old) x.grid.color = value || GRID_COLOR;
        if (value) at(d).gridColor = value; else if (d.look) delete d.look.gridColor;
    }
    function gridPanel({ h, t, button, project, readOnly, change }) {
        const now = project().look?.gridColor || null, shown = now || GRID_COLOR, set = v => change(d => setGridColor(d, v));
        const own = h('input', { type: 'color', name: 'grid-color', value: shown, disabled: readOnly, 'aria-label': t('Režģa krāsa', 'Grid colour'), onchange: () => set(own.value) });
        return h('div', { class: 'grid-color' }, h('div', { class: 'row' }, h('span', { class: 'look-dot', style: 'background:' + shown }), h('b', {}, t('Režģa krāsa', 'Grid colour')), h('span', { class: 'spacer' }), !readOnly && now && button(t('Parastā', 'Default'), () => set(null), 'sm')),
            h('div', { class: 'look-palette' }, PALETTE.filter(c => c !== '#ffffff').map(c => button('', () => set(c), 'look-swatch' + (c === now ? ' on' : ''), { style: 'background:' + c, 'aria-label': t('Režģa krāsa ', 'Grid colour ') + c, title: c, disabled: readOnly })), h('label', { class: 'look-custom' }, own, t('Cita', 'Other'))));
    }
    const styleOf = (p, id) => Object.fromEntries(Object.keys(NONE).map(key => [key, (id && p.look?.points[id]?.[key]) ?? p.look?.base?.[key] ?? null]));
    function saveSymbol(d, { id = null, name, strokes }) {
        const list = at(d).symbols, own = list.find(s => s.id === id);
        if (own) { Object.assign(own, { name, strokes }); return id; }
        let n = 1;
        while (list.some(s => s.id === 'own-' + n)) n++;
        list.push({ id: 'own-' + n, name, strokes });
        return 'own-' + n;
    }
    function removeSymbol(d, id) {
        at(d).symbols = at(d).symbols.filter(s => s.id !== id);
        for (const p of d.points) if (p.symbol === id) p.symbol = routeMapEdits.SYMBOLS[p.role];
    }
    // Pirksta vilkumā ir simtiem punktu; izmet tos, kas formu nemaina (Duglasa un Pekera metode).
    function simplify(dots, slack) {
        if (dots.length < 3) return dots;
        const [a, b] = [dots[0], dots.at(-1)], length = Math.hypot(b.x - a.x, b.y - a.y);
        let far = 0, index = 0;
        for (let i = 1; i < dots.length - 1; i++) {
            const p = dots[i], gap = length ? Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / length : Math.hypot(p.x - a.x, p.y - a.y);
            if (gap > far) { far = gap; index = i; }
        }
        return far <= slack ? [a, b] : [...simplify(dots.slice(0, index + 1), slack).slice(0, -1), ...simplify(dots.slice(index), slack)];
    }
    const round = v => Math.round(Math.min(AREA, Math.max(0, v)) * 10) / 10;
    function tidyStrokes(strokes) {
        for (let slack = .25; ; slack *= 1.5) {
            const out = strokes.map(s => ({ ...s, points: simplify(s.points, slack).map(({ x, y }) => ({ x: round(x), y: round(y) })) }));
            if (out.reduce((n, s) => n + s.points.length, 0) <= MAX_DOTS) return out;
        }
    }
    const ring = r => Array.from({ length: 25 }, (_, i) => ({ x: round(18 + r * Math.sin(i * Math.PI / 12)), y: round(18 - r * Math.cos(i * Math.PI / 12)) }));
    // Gatavās formas kā vilkumi: tās var pārveidot par savu simbolu.
    const SHAPES = {
        circle: [ring(12)], double: [ring(13), ring(8)], square: [[[6, 6], [30, 6], [30, 30], [6, 30], [6, 6]]], diamond: [[[18, 5], [31, 18], [18, 31], [5, 18], [18, 5]]],
        triangle: [[[18, 5], [30, 28], [6, 28], [18, 5]]], cross: [[[18, 5], [18, 31]], [[5, 18], [31, 18]]]
    };
    const strokesOf = (p, symbol) => p.look?.symbols.find(s => s.id === symbol)?.strokes || (SHAPES[symbol] || []).map(points => ({ color: null, width: 2.5, points: points.map(v => Array.isArray(v) ? { x: v[0], y: v[1] } : v) }));

    // Punktu izvēle, uz ko attiecas noformējums.
    function targets(p, t) {
        const role = (key, name) => { const ids = p.points.filter(x => x.role === key).map(x => x.id); return ids.length ? [[key, name, ids]] : []; };
        return [['all', t('Visi punkti', 'All points'), null], ...role('start', t('Starts', 'Start')), ...role('control', t('Kontrolpunkti', 'Controls')), ...role('finish', t('Finišs', 'Finish')), ...p.points.map(x => ['id:' + x.id, x.name, [x.id]])];
    }
    function panel({ h, t, button, field, engine, english, project, readOnly, change, say, target, setTarget, viewScale = () => null }) {
        const p = project(), list = targets(p, t), chosen = list.find(([key]) => key === target()) || list[0], ids = chosen[2];
        const style = styleOf(p, ids && ids[0]);
        const same = ids ? p.points.filter(x => ids.includes(x.id)) : p.points, symbol = same.length && same.every(x => x.symbol === same[0].symbol) ? same[0].symbol : null;
        // Krāsas un izmēru var izvēlēties jau pirms pirmā punkta; forma pieder konkrētam punktam.
        const none = !p.points.length;
        const picture = id => { const box = h('span', { class: 'look-pic', 'aria-hidden': 'true' }); box.innerHTML = engine.symbolSvg ? engine.symbolSvg(id, { style: { ...NONE, color: style.color }, strokes: p.look?.symbols.find(s => s.id === id)?.strokes }) : ''; return box; };
        const own = p.look?.symbols || [];
        const shape = (id, name) => button(engine.symbolSvg ? picture(id) : name, () => change(d => setSymbol(d, ids, id)), 'look-shape' + (symbol === id ? ' on' : ''), { 'aria-label': name, title: name, 'aria-pressed': String(symbol === id), disabled: readOnly });
        const names = routeMapEdits.symbolOptions(engine, english, engine.symbols[0].id);
        const color = (key, label) => {
            const now = style[key] || SHOWN[key], set = v => change(d => setStyle(d, ids, key, v));
            const input = h('input', { type: 'color', value: now, disabled: readOnly, 'aria-label': label, onchange: () => set(input.value) });
            return h('details', { class: 'look-color' }, h('summary', {}, h('span', { class: 'look-dot', style: 'background:' + now }), h('span', {}, label), h('span', { class: 'spacer' }), h('span', { class: 'mono muted' }, style[key] || t('noklusējums', 'default'))),
                h('div', { class: 'look-palette' }, PALETTE.map(c => button('', () => set(c), 'look-swatch' + (c === now ? ' on' : ''), { style: 'background:' + c, 'aria-label': c, title: c, disabled: readOnly })), h('label', { class: 'look-custom' }, input, t('Cita', 'Other'))));
        };
        const slider = (key, label, min, max, step) => {
            const now = style[key] ?? SHOWN[key], text = v => String(+(+v).toFixed(2)).replace('.', ',') + ' mm', out = h('span', { class: 'mono' }, text(now));
            const input = h('input', { type: 'range', min, max, step, value: now, disabled: readOnly, 'aria-label': label, oninput: () => { out.textContent = text(input.value); }, onchange: () => change(d => setStyle(d, ids, key, +(+input.value).toFixed(2))) });
            return h('label', { class: 'look-slider' }, h('span', {}, label, h('span', { class: 'spacer' }), out), input);
        };
        // Izmērs kartē ir pie paša ķeksīša: «Izmērs izdrukā» zemāk ekrāna izmēru šajā režīmā nenosaka tieši.
        const now = p.look?.scaleWithMap && viewScale(), paper = style.sizeMm ?? SHOWN.sizeMm, inUse = now && seenMm(p.look, paper, now), mm = v => v.toLocaleString(english ? 'en' : 'lv-LV', { maximumFractionDigits: 1 }) + ' mm';
        const seenOut = h('span', { class: 'mono' }, now ? mm(inUse) : ''), seen = now && h('input', { type: 'range', name: 'seen-size', min: 1, max: 30, step: .5, value: Math.min(30, Math.max(1, inUse)), disabled: readOnly, 'aria-label': t('Izmērs kartē', 'Size on the map'), oninput: () => { seenOut.textContent = mm(+seen.value); }, onchange: () => change(d => setSeen(d, paper, viewScale() || now, +seen.value)) });
        const styled = ids ? ids.some(id => p.look?.points[id]) : p.look?.base || Object.keys(p.look?.points || {}).length;
        const flat = p.source.georef === 'none', scaling = h('input', { type: 'checkbox', checked: !!p.look?.scaleWithMap, disabled: readOnly || flat, onchange: () => { if (!change(d => setScaling(d, scaling.checked, viewScale()))) scaling.checked = !scaling.checked; } });
        return [
            h('h3', {}, t('Punkti', 'Points')),
            h('div', { class: 'map-checks' }, h('label', {}, scaling, t('Kontrolpunktu simboli mērogojas kopā ar karti', 'Point symbols scale with the map'))),
            h('p', { class: 'muted' }, flat ? t('Vispirms kalibrē karti: bez mēroga simboli tai līdzi nemainās.', 'Calibrate the map first: without a scale the symbols cannot follow it.')
                : p.look?.scaleWithMap ? t('Tuvinot simboli aug, tālinot sarūk. Ar slīdni izvēlies, cik lieli tie ir tagad redzamajā tuvinājumā. Izdruku tas nemaina.', 'Symbols grow as you zoom in and shrink as you zoom out. Use the slider to choose their size at the zoom you see now. Prints do not change.')
                    : t('Simboli ekrānā vienmēr ir vienā izmērā. Izdruku slēdzis nemaina.', 'Symbols keep one size on the screen. The switch does not change prints.')),
            ...(now ? [h('label', { class: 'look-slider' }, h('span', {}, t('Izmērs kartē', 'Size on the map'), h('span', { class: 'spacer' }), seenOut), seen), slider('lineMm', t('Līnijas biezums', 'Line width'), .1, 2, .05)] : []),
            none ? h('p', { class: 'muted' }, t('Kartē vēl nav punktu. Krāsas un izmērs būs visiem punktiem, ko liksi; formu varēs mainīt, kad punkti būs.', 'The map has no points yet. The colours and size will apply to all points you place; the shape can be changed once there are points.')) : field(t('Ko noformēt', 'What to style'), h('select', { onchange: e => setTarget(e.target.value) }, list.map(([key, name]) => h('option', { value: key, selected: key === chosen[0] }, name)))),
            !none && h('h3', {}, t('Forma', 'Shape')),
            !none && h('div', { class: 'look-shapes', role: 'group', 'aria-label': t('Forma', 'Shape') }, names.map(([id, name]) => shape(id, name))),
            !none && engine.symbolSvg && h('h3', {}, t('Savi simboli', 'Own symbols')),
            !none && engine.symbolSvg && h('div', { class: 'look-shapes', role: 'group', 'aria-label': t('Savi simboli', 'Own symbols') }, own.map(s => shape(s.id, s.name)),
                !readOnly && button('+', () => draw({ h, t, button, field, project: p, start: symbol, save: s => change(d => { const id = saveSymbol(d, s); setSymbol(d, ids, id); }) }), 'look-shape', { 'aria-label': t('Zīmēt jaunu simbolu', 'Draw a new symbol'), title: t('Zīmēt jaunu simbolu', 'Draw a new symbol'), disabled: own.length >= MAX_SYMBOLS })),
            own.some(s => s.id === symbol) && !readOnly && h('div', { class: 'row' }, button(t('Labot simbolu', 'Edit symbol'), () => draw({ h, t, button, field, project: p, edit: own.find(s => s.id === symbol), save: s => change(d => saveSymbol(d, s)) }), 'sm'),
                button(t('Dzēst simbolu', 'Delete symbol'), () => { if (change(d => removeSymbol(d, symbol))) say(t('Simbols dzēsts. To var atsaukt.', 'Symbol deleted. You can undo this.')); }, 'sm danger')),
            ...(engine.symbolSvg ? [h('h3', {}, t('Krāsas', 'Colours')), color('color', t('Simbols', 'Symbol')), color('labelColor', t('Nosaukums', 'Name')), color('labelOutline', t('Nosaukuma kontūra', 'Name outline')),
                h('h3', {}, now ? t('Izmērs izdrukā', 'Size in print') : t('Izmērs', 'Size')), slider('sizeMm', t('Simbola izmērs', 'Symbol size'), 3, 20, .5), !now && slider('lineMm', t('Līnijas biezums', 'Line width'), .1, 2, .05),
                !readOnly && h('div', {}, button(t('Atjaunot noklusējumu', 'Restore the default'), () => change(d => clear(d, ids)), 'sm', { disabled: !styled })),
                h('p', { class: 'muted' }, p.look?.scaleWithMap ? t('Milimetri uz papīra.', 'Millimetres on paper.') : t('Izmērs ir milimetros uz papīra. Tāds pats izskats būs ekrānā un PDF kartē.', 'Sizes are millimetres on paper. The screen and the PDF map look the same.'))] : []),
        ];
    }
    // Zīmēšanas logs: vilkumi 36 × 36 laukumā, kura vidus ir punkta vieta.
    function draw({ h, t, button, field, project, start, edit = null, save }) {
        let strokes = structuredClone(edit?.strokes || strokesOf(project, start)), now = null;
        const size = 288, canvas = h('canvas', { class: 'look-canvas', width: size, height: size, role: 'img', 'aria-label': t('Zīmēšanas laukums', 'Drawing area') }), pen = canvas.getContext('2d');
        const name = h('input', { type: 'text', maxlength: 40, value: edit?.name || t('Mans simbols', 'My symbol') }), width = h('input', { type: 'range', min: 1, max: 8, step: .5, value: 2.5 }), color = h('input', { type: 'color', value: SHOWN.color });
        const point = h('input', { type: 'checkbox', checked: true }), error = h('p', { class: 'field-err', role: 'alert' });
        function paint() {
            const k = size / AREA;
            pen.fillStyle = '#fff'; pen.fillRect(0, 0, size, size);
            pen.strokeStyle = '#d5dbe3'; pen.lineWidth = 1; pen.beginPath(); pen.moveTo(size / 2, 0); pen.lineTo(size / 2, size); pen.moveTo(0, size / 2); pen.lineTo(size, size / 2); pen.stroke();
            pen.lineCap = pen.lineJoin = 'round';
            for (const s of strokes) { pen.strokeStyle = s.color || styleOf(project, null).color || SHOWN.color; pen.lineWidth = s.width * k; pen.beginPath(); s.points.forEach(({ x, y }, i) => pen[i ? 'lineTo' : 'moveTo'](x * k, y * k)); if (s.points.length === 1) pen.lineTo(s.points[0].x * k + .1, s.points[0].y * k); pen.stroke(); }
        }
        const place = e => { const b = canvas.getBoundingClientRect(); return { x: Math.min(AREA, Math.max(0, (e.clientX - b.left) / b.width * AREA)), y: Math.min(AREA, Math.max(0, (e.clientY - b.top) / b.height * AREA)) }; };
        canvas.addEventListener('pointerdown', e => {
            if (now || e.button) return;
            if (strokes.length >= MAX_STROKES) { error.textContent = t('Simbolā var būt ne vairāk kā 20 vilkumu.', 'A symbol can have at most 20 strokes.'); return; }
            now = { color: point.checked ? null : color.value, width: +width.value, points: [place(e)] }; strokes.push(now); canvas.setPointerCapture(e.pointerId); e.preventDefault(); paint();
        });
        canvas.addEventListener('pointermove', e => { if (now) { now.points.push(place(e)); paint(); } });
        for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { now = null; });
        color.addEventListener('input', () => { point.checked = false; });
        const box = h('dialog', { class: 'map-dialog', 'aria-label': t('Zīmēt simbolu', 'Draw a symbol'), onclose: () => box.remove() }, h('form', { onsubmit: e => {
            e.preventDefault();
            if (!name.value.trim()) { error.textContent = t('Ieraksti nosaukumu.', 'Enter a name.'); return; }
            if (!strokes.length) { error.textContent = t('Vispirms uzzīmē simbolu.', 'Draw the symbol first.'); return; }
            if (save({ id: edit?.id, name: name.value.trim(), strokes: tidyStrokes(strokes) })) box.close();
        } }, h('h2', {}, edit ? t('Labot simbolu', 'Edit symbol') : t('Jauns simbols', 'New symbol')), h('p', { class: 'muted' }, t('Zīmē ar peli vai pirkstu. Krustpunkts vidū ir punkta vieta kartē.', 'Draw with the mouse or a finger. The crossing in the middle is the place on the map.')), canvas,
            h('div', { class: 'row' }, button(t('Atsaukt vilkumu', 'Undo stroke'), () => { strokes.pop(); paint(); }, 'sm'), button(t('Notīrīt', 'Clear'), () => { strokes = []; paint(); }, 'sm')),
            h('label', { class: 'look-slider' }, h('span', {}, t('Līnijas biezums', 'Line width')), width),
            h('div', { class: 'row' }, h('label', { class: 'look-check' }, point, t('Punkta krāsā', 'In the point colour')), h('label', { class: 'look-custom' }, color, t('Cita krāsa', 'Other colour'))),
            field(t('Nosaukums', 'Name'), name), error, h('div', { class: 'row map-actions' }, button(t('Atcelt', 'Cancel'), () => box.close()), h('button', { type: 'submit', class: 'primary' }, t('Saglabāt simbolu', 'Save symbol')))));
        document.body.append(box);
        paint();
        box.showModal();
    }
    return { setGridColor, gridPanel, NONE, setStyle, setSymbol, setScaling, clear, styleOf, saveSymbol, removeSymbol, tidyStrokes, strokesOf, panel };
})();
if (typeof module !== 'undefined') module.exports = routeMapLook;
