// RouteMap apzīmējumi: slāņi, zīmes, bultas, laukumi, teksti, leģenda un IOF kontrolpunktu apraksti (docs/MAP-SYMBOLS.md).
// Bibliotēku, zīmēšanu un leģendu dod dzinējs (`engine.cartography`); šeit ir tikai projekta izmaiņas un panelis.
const routeMapMarks = (() => {
    const model = typeof module !== 'undefined' ? require('./model.js') : routeMapModel, { MARKS } = model;
    const at = d => d.overlay ||= model.blankOverlay();
    const nextId = (list, prefix) => { let n = list.length + 1; while (list.some(x => x.id === prefix + n)) n++; return prefix + n; };
    const PLAIN = { set: null, code: null, color: '#b0006e', widthMm: .8, dash: 'solid', curved: false, label: '' };
    // Jauna objekta sākums; vietu pieliek karte. Zīmei no komplekta krāsa un izmērs ir standartā, tāpēc null.
    const DRAFTS = {
        arrow: () => ({ type: 'line', ...PLAIN, arrow: 'end', head: 'solid', curved: true, points: [] }),
        line: () => ({ type: 'line', ...PLAIN, arrow: 'none', head: 'solid', points: [] }),
        area: () => ({ type: 'area', ...PLAIN, widthMm: .5, opacity: .3, points: [] }),
        text: text => ({ type: 'text', text, sizeMm: 3.5, color: '#000000', bold: true })
    };
    function draftOf(symbol) {
        const { set, code } = symbol, base = { set, code, color: null, label: '' };
        return symbol.kind === 'point' ? { type: 'symbol', ...base, sizeMm: null, turnDeg: 0 }
            : symbol.kind === 'line' ? { type: 'line', ...base, widthMm: null, dash: 'solid', arrow: 'none', head: 'solid', curved: false, points: [] }
                : { type: 'area', ...base, widthMm: null, dash: 'solid', opacity: .7, curved: false, points: [] }; // karte zem laukuma paliek redzama
    }
    function addLayer(d, name) {
        const { layers } = at(d);
        if (layers.length >= MARKS.layers) return null;
        let n = 1;
        while (layers.some(x => x.name === name + (n > 1 ? ' ' + n : ''))) n++;
        const id = nextId(layers, 'ly-');
        layers.push({ id, name: name + (n > 1 ? ' ' + n : ''), visible: true, print: true, participant: false });
        return id;
    }
    function addItem(d, item, layerId, layerName) {
        const o = at(d);
        if (o.items.length >= MARKS.items) return null;
        const layer = o.layers.find(x => x.id === layerId)?.id || o.layers[0]?.id || addLayer(d, layerName), id = nextId(o.items, 'mk-');
        o.layers.find(x => x.id === layer).visible = true; // tikko likto objektu vienmēr redz
        o.items.push({ id, layerId: layer, ...item });
        return id;
    }
    const itemOf = (d, id) => d.overlay?.items.find(x => x.id === id);
    const removeItem = (d, id) => { at(d).items = at(d).items.filter(x => x.id !== id); };
    const removeLayer = (d, id) => { const o = at(d); o.layers = o.layers.filter(x => x.id !== id); o.items = o.items.filter(x => x.layerId !== id); };
    const ready = item => item.points.length >= (item.type === 'area' ? 3 : 2);
    function setRow(d, pointId, key, value) {
        const { rows } = at(d).descriptions;
        rows[pointId] = { C: null, D: null, E: null, F: null, G: null, H: null, size: '', after: null, ...rows[pointId], [key]: value };
    }

    // ctx: { h, t, button, field, engine, english, project(), route(), readOnly, change, say, state, repaint, draft(item), selected, select(id), show(id), scale() }
    // `state` dzīvo, kamēr Studio ir vaļā: sadaļa, meklēšana un izvēles.
    const fresh = () => ({ tab: 'add', text: '', set: '', kind: '', all: false, identity: '3', echelon: '00', layer: null, cell: null, find: '' });
    function panel(ctx) {
        const { h, t, button, field, engine, english, readOnly, change, say, state, repaint } = ctx, C = engine.cartography, project = ctx.project(), lang = english ? 'en' : 'lv';
        const o = project.overlay || model.blankOverlay(), sets = C.symbolSets().filter(x => x.placed), decimal = v => String(v).replace('.', english ? '.' : ',');
        const picture = (html, className = 'mark-pic') => { const box = h('span', { class: className }); box.innerHTML = html; return box; };
        // Punktu zīme kastīti aizpilda, lai to var pazīt; īstais izmērs ir kartē un leģendā.
        const sample = (symbol, color = null) => {
            const point = symbol.kind === 'point', size = point ? Math.max(1.5, C.standardSizeMm(symbol) || 3) : 0, hgt = point ? size * 1.45 : symbol.kind === 'line' ? 6 : 9, w = point ? hgt * 1.8 : 16;
            return C.symbolPicture(C.sampleMarks(symbol, w * .9, hgt * .8, { color }), w, hgt);
        };
        const itemPicture = (item, w = 16, hgt = 9) => { const s = item.code && C.findSymbol(item.set, item.code); return s ? sample(s, item.color) : item.type === 'text' ? '<b>T</b>' : item.code ? '<b>?</b>' : C.symbolPicture(C.freeSample(item, w - 2, hgt - 3), w, hgt); };
        const nameOf = item => item.type === 'text' ? item.text.split('\n')[0] : item.label || C.findSymbol(item.set, item.code)?.name[lang] || (item.code ? t('Nepazīstama zīme', 'Unknown symbol') : item.type === 'area' ? t('Laukums', 'Area') : item.arrow === 'none' ? t('Līnija', 'Line') : t('Bulta', 'Arrow'));
        const seg = (options, now, set, label) => h('div', { class: 'seg', role: 'group', 'aria-label': label }, options.map(([id, name]) => button(name, () => set(id), id === now ? 'on' : '', { 'aria-pressed': String(id === now) })));
        const pick = (options, now, set, props = {}) => { const s = h('select', { disabled: readOnly && !props.free, ...props, free: undefined, onchange: () => set(s.value) }, options.map(([v, x]) => h('option', { value: v, selected: v === now }, x))); return s; };
        const edit = (id, work) => change(d => { const x = itemOf(d, id); if (x) work(x); });

        function library() {
            const found = C.searchSymbols({ text: state.text, sets: state.set ? [state.set] : sets.map(x => x.id), ...(state.kind && { kinds: [state.kind] }) })
                .filter(s => s.set !== 'app6d' || s.code[3] === state.identity)
                .map(s => s.set === 'app6d' && state.echelon !== '00' ? C.findSymbol('app6d', s.code.slice(0, 8) + state.echelon + s.code.slice(10)) : s);
            const most = 60, list = state.all ? found : found.slice(0, most), rows = [];
            for (const s of list) {
                const head = state.text ? '' : s.set === 'app6d' ? sets.find(x => x.id === s.set).name[lang] : s.group[lang];
                if (rows.at(-1)?.head !== head) rows.push({ head, items: [] });
                rows.at(-1).items.push(s);
            }
            return [...rows.map(r => [r.head && h('h4', {}, r.head), h('div', { class: 'mark-grid' }, r.items.map(s => button([picture(sample(s)), h('span', {}, s.name[lang])], () => ctx.draft(draftOf(s), s.name[lang]), 'mark-pick', { title: (s.set === 'app6d' ? '' : s.code + ' · ') + s.name[lang], 'data-symbol': s.set + ':' + s.code })))]),
                !found.length && h('p', { class: 'muted' }, t('Nekas netika atrasts. Pamēģini īsāku vārdu.', 'Nothing was found. Try a shorter word.')),
                found.length > list.length && button(t('Rādīt visus: ', 'Show all: ') + found.length, () => { state.all = true; repaint(); }, 'sm')].flat(2).filter(Boolean);
        }
        function add() {
            const results = h('div', { class: 'mark-results' }, library()), refresh = () => results.replaceChildren(...library());
            const search = h('input', { type: 'search', name: 'mark-search', value: state.text, autocomplete: 'off', placeholder: t('Piemēram, baznīca, tilts, 6.24', 'For example church, bridge, 6.24'), 'aria-label': t('Meklēt apzīmējumu', 'Find a symbol'), onfocus: () => { if (innerWidth <= 900) search.scrollIntoView({ block: 'start' }); }, oninput: () => { state.text = search.value; state.all = false; refresh(); } });
            const military = state.set === 'app6d', free = (id, label, item) => button([picture(C.symbolPicture(C.freeSample(item, 14, 7), 16, 9)), h('span', {}, label)], () => ctx.draft(item, label), 'mark-free', { name: 'mark-' + id }), set = sets.find(x => x.id === state.set);
            const text = h('textarea', { name: 'mark-text', rows: 2, maxlength: MARKS.text, placeholder: t('Teksts kartē', 'Text on the map'), 'aria-label': t('Teksts kartē', 'Text on the map') });
            return [o.layers.length > 1 && field(t('Likt slānī', 'Put in layer'), pick(o.layers.map(x => [x.id, x.name]), ctx.layer(), v => { state.layer = v; }, { name: 'mark-layer' })),
                h('h3', {}, t('Zīmēt brīvi', 'Draw freely')),
                h('div', { class: 'mark-frees' }, free('arrow', t('Bulta', 'Arrow'), DRAFTS.arrow()), free('line', t('Līnija', 'Line'), DRAFTS.line()), free('area', t('Laukums', 'Area'), DRAFTS.area())),
                h('div', { class: 'mark-textrow' }, text, button(t('Likt tekstu', 'Place text'), () => { const v = text.value.trim(); if (!v) { say(t('Vispirms ieraksti tekstu.', 'Type the text first.'), true); text.focus(); return; } ctx.draft(DRAFTS.text(v), v.split('\n')[0]); }, 'sm')),
                h('h3', {}, t('Apzīmējumu bibliotēka', 'Symbol library')), search,
                h('div', { class: 'plan-pair' }, pick([['', t('Visi komplekti', 'All sets')], ...sets.map(x => [x.id, x.name[lang]])], state.set, v => { state.set = v; state.all = false; repaint(); }, { name: 'mark-set', 'aria-label': t('Komplekts', 'Set') }),
                    pick([['', t('Visi veidi', 'All kinds')], ['point', t('Punkti', 'Points')], ['line', t('Līnijas', 'Lines')], ['area', t('Laukumi', 'Areas')]], state.kind, v => { state.kind = v; state.all = false; refresh(); }, { name: 'mark-kind', 'aria-label': t('Veids', 'Kind') })),
                military && nato((k, v) => { state[k] = v; repaint(); }, state.identity, state.echelon),
                set && h('p', { class: 'muted' }, set.standard.publisher + ', ' + set.standard.year + '. ' + (set.scale ? t('Izmēri ir kartei 1:', 'Sizes are for a 1:') + set.scale.toLocaleString('lv-LV') + t('.', ' map.') : t('Tikai mācību situācijām.', 'For training situations only.'))),
                results];
        }
        const nato = (set, identity, echelon) => { const { options } = sets.find(x => x.id === 'app6d'), i = english ? 0 : 1, title = v => v[0].toUpperCase() + v.slice(1);
            return h('div', { class: 'plan-pair' }, pick(['3', '6', '4', '1'].map(id => [id, options.identity[id][i]]), identity, v => set('identity', v), { name: 'mark-identity', 'aria-label': t('Piederība', 'Identity') }),
                pick(Object.entries({ '00': '', ...options.echelon }).sort((a, b) => a[0] - b[0]).map(([id, v]) => [id, v ? title(v[i]) : t('Bez lieluma', 'No size')]), echelon, v => set('echelon', v), { name: 'mark-echelon', 'aria-label': t('Vienības lielums', 'Unit size') })); };

        const COLORS = ['#b0006e', '#c62828', '#1565c0', '#1b7f3b', '#ef6c00', '#000000'];
        function chosen(x) {
            const symbol = x.code && C.findSymbol(x.set, x.code), set = work => edit(x.id, work);
            const amount = (key, label, [min, max], step, fallback) => { const box = h('input', { type: 'number', min, max, step, name: 'mark-' + key, value: x[key] ?? fallback, disabled: readOnly, onchange: () => { const v = +box.value; if (!box.value || !(v >= min && v <= max)) { say(label + ': ' + decimal(min) + '–' + decimal(max), true); box.value = x[key] ?? fallback; return; } set(y => { y[key] = v; }); } }); return field(label, box); };
            const own = h('input', { type: 'color', value: x.color || '#000000', disabled: readOnly, 'aria-label': t('Cita krāsa', 'Other colour'), onchange: () => set(y => { y.color = own.value; }) });
            const color = h('div', { class: 'mark-colors', role: 'group', 'aria-label': t('Krāsa', 'Colour') }, symbol && button(t('Standarta', 'Standard'), () => set(y => { y.color = null; }), 'sm' + (x.color ? '' : ' on')), COLORS.map(c => button('', () => set(y => { y.color = c; }), 'look-swatch' + (c === x.color ? ' on' : ''), { style: 'background:' + c, title: c, 'aria-label': t('Krāsa ', 'Colour ') + c, disabled: readOnly })), own);
            const label = h('input', { type: 'text', maxlength: MARKS.label, name: 'mark-label', value: x.label ?? '', disabled: readOnly, onchange: () => set(y => { y.label = label.value.trim(); }) });
            const words = x.type === 'text' && h('textarea', { rows: 2, maxlength: MARKS.text, name: 'mark-words', value: x.text, disabled: readOnly, onchange: () => { if (words.value.trim()) set(y => { y.text = words.value.trim(); }); else words.value = x.text; } }, x.text);
            const tick = (name, key) => h('label', { class: 'map-check' }, h('input', { type: 'checkbox', checked: x[key], disabled: readOnly, onchange: e => set(y => { y[key] = e.target.checked; }) }), name);
            const dash = [['solid', t('Vienlaidu', 'Solid')], ['dash', t('Raustīta', 'Dashed')], ['dot', t('Punktēta', 'Dotted')], ['dash-dot', t('Svītra un punkts', 'Dash and dot')]], standard = symbol?.kind === 'point' && C.standardSizeMm(symbol);
            return h('div', { class: 'mark-chosen' }, h('div', { class: 'row' }, picture(itemPicture(x)), h('b', {}, nameOf(x)), h('span', { class: 'spacer' }), button(t('Gatavs', 'Done'), () => ctx.select(null), 'sm')),
                h('p', { class: 'muted' }, x.points ? t('Kartē velc visu objektu vai tā stūrus. Mazais aplis pieliek stūri, dubultklikšķis to noņem.', 'On the map drag the whole object or its corners. A small circle adds a corner, a double click removes one.') : t('Kartē to var pavilkt uz citu vietu.', 'Drag it on the map to move it.')),
                x.type === 'text' ? field(t('Teksts', 'Text'), words) : field(t('Uzraksts pie objekta', 'Label'), label), h('div', { class: 'mark-line' }, h('span', { class: 'muted' }, t('Krāsa', 'Colour')), color),
                symbol && x.set === 'app6d' && nato((k, v) => set(y => { y.code = k === 'identity' ? '100' + v + y.code.slice(4) : y.code.slice(0, 8) + v + y.code.slice(10); }), x.code[3], x.code.slice(8, 10)),
                x.type === 'symbol' && h('div', { class: 'plan-pair' }, amount('sizeMm', t('Izmērs, mm', 'Size, mm'), MARKS.sizeMm, 'any', standard || 5), symbol && !symbol.upright && amount('turnDeg', t('Pagrieziens, °', 'Rotation, °'), [-360, 360], 1, 0)),
                x.type === 'symbol' && x.sizeMm !== null && button(t('Standarta izmērs: ', 'Standard size: ') + decimal(standard) + ' mm', () => set(y => { y.sizeMm = null; }), 'sm'),
                x.type === 'text' && h('div', { class: 'plan-pair' }, amount('sizeMm', t('Burtu augstums, mm', 'Letter height, mm'), MARKS.textMm, .5, 3.5), tick(t('Trekns', 'Bold'), 'bold')),
                x.type === 'line' && !symbol && [h('div', { class: 'plan-pair' }, amount('widthMm', t('Biezums, mm', 'Width, mm'), MARKS.widthMm, .1, .8), field(t('Līnija', 'Line'), pick(dash, x.dash, v => set(y => { y.dash = v; })))),
                    h('div', { class: 'plan-pair' }, field(t('Bultas', 'Arrows'), pick([['none', t('Bez bultas', 'None')], ['end', t('Galā', 'At the end')], ['both', t('Abos galos', 'Both ends')]], x.arrow, v => set(y => { y.arrow = v; }), { name: 'mark-arrow' })),
                        x.arrow !== 'none' && field(t('Bultas forma', 'Arrow shape'), pick([['solid', t('Pilna', 'Solid')], ['open', t('Vaļēja', 'Open')], ['wide', t('Plata, tukša vidū', 'Wide, hollow')]], x.head, v => set(y => { y.head = v; }), { name: 'mark-head' })))],
                x.type === 'area' && [!symbol && h('div', { class: 'plan-pair' }, amount('widthMm', t('Mala, mm', 'Edge, mm'), MARKS.widthMm, .1, .5), field(t('Malas līnija', 'Edge line'), pick(dash, x.dash, v => set(y => { y.dash = v; })))), opacity(x, set)],
                x.points && tick(t('Liekta', 'Curved'), 'curved'),
                o.layers.length > 1 && field(t('Slānis', 'Layer'), pick(o.layers.map(l => [l.id, l.name]), x.layerId, v => set(y => { y.layerId = v; }), { name: 'mark-move' })),
                !readOnly && h('div', { class: 'row' }, button(t('Dublēt', 'Duplicate'), () => ctx.duplicate(x), 'sm'), button(t('Dzēst', 'Delete'), () => ctx.remove(x.id), 'sm danger')));
        }
        function opacity(x, set) { const box = h('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(x.opacity * 100), disabled: readOnly, name: 'mark-opacity', onchange: () => set(y => { y.opacity = box.value / 100; }) }); return field(t('Krāsojuma blīvums', 'Fill density'), box); }
        function layers() {
            const setLayer = (id, work) => change(d => work(d.overlay.layers.find(x => x.id === id)));
            const factor = h('select', { name: 'mark-factor', disabled: readOnly, onchange: () => change(d => { at(d).factor = +factor.value; }) }, [...new Set([.5, .75, 1, 1.5, 2, 3, 4, o.factor])].sort((a, b) => a - b).map(v => h('option', { value: v, selected: v === o.factor }, v === 1 ? t('Kā standartā', 'As in the standard') : Math.round(v * 100) + ' %')));
            return [o.items.length > 0 && field(t('Visu zīmju lielums', 'Size of all symbols'), factor),
                !o.items.length && h('p', { class: 'muted' }, t('Kartē vēl nav neviena apzīmējuma.', 'There are no symbols on the map yet.')),
                ...o.layers.map(l => {
                    const name = h('input', { type: 'text', maxlength: MARKS.name, value: l.name, disabled: readOnly, 'aria-label': t('Slāņa nosaukums', 'Layer name'), onchange: () => { const v = name.value.trim(); if (v) setLayer(l.id, x => { x.name = v; }); else name.value = l.name; } });
                    const tick = (key, label) => h('label', { class: 'map-check' }, h('input', { type: 'checkbox', checked: l[key], disabled: readOnly, 'data-layer-flag': key, 'aria-label': l.name + ': ' + label, onchange: e => setLayer(l.id, x => { x[key] = e.target.checked; }) }), label), items = o.items.filter(x => x.layerId === l.id);
                    return h('section', { class: 'mark-layer' }, name, h('div', { class: 'mark-flags' }, tick('visible', t('Redzams Studio', 'Visible in Studio')), tick('print', t('Vadītāja drukā', 'Instructor print')), tick('participant', t('Dalībniekam', 'For participant'))),
                        h('ul', {}, items.map(x => h('li', {}, button([picture(itemPicture(x)), h('span', {}, nameOf(x))], () => ctx.show(x.id), 'mark-item' + (x.id === ctx.selected ? ' on' : ''))))),
                        !readOnly && h('div', { class: 'row' }, h('span', { class: 'muted' }, t('Objekti: ', 'Objects: ') + items.length), h('span', { class: 'spacer' }), button(t('Dzēst slāni', 'Delete layer'), () => { if (change(d => removeLayer(d, l.id))) say(t('Slānis izdzēsts. To var atsaukt.', 'Layer deleted. You can undo this.')); }, 'sm danger')));
                }),
                !readOnly && o.layers.length < MARKS.layers && button(t('+ Jauns slānis', '+ New layer'), () => { let id; if (change(d => { id = addLayer(d, t('Slānis', 'Layer')); })) state.layer = id; }, 'sm', { name: 'mark-new-layer' }),
                o.layers.length > 0 && h('p', { class: 'muted' }, t('Dalībnieka lapā drukā tikai slāņus ar atzīmi «Dalībniekam». RouteWrite kartē apzīmējumu pagaidām nav.', 'The participant page prints only layers marked “For participant”. The RouteWrite map does not show symbols yet.'))];
        }
        const chosenItem = () => o.items.find(x => x.id === ctx.selected);
        function legend() {
            const entries = C.legendEntries(o, C.shownItems(o, 'screen')), title = h('input', { type: 'text', maxlength: MARKS.title, name: 'legend-title', value: o.legend.title, placeholder: t('Apzīmējumi', 'Legend'), disabled: readOnly, onchange: () => change(d => { at(d).legend.title = title.value.trim(); }) });
            if (!entries.length) return [h('p', { class: 'muted' }, t('Leģenda izveidojas pati no apzīmējumiem, kas ir kartē. Pievieno pirmo.', 'The legend builds itself from the symbols on the map. Add the first one.'))];
            return [field(t('Leģendas virsraksts', 'Legend title'), title),
                h('ul', { class: 'mark-legend' }, entries.map(e => {
                    const name = h('input', { type: 'text', maxlength: MARKS.label, value: o.legend.names[e.key] || '', placeholder: e.name[lang], disabled: readOnly, 'aria-label': t('Nosaukums leģendā: ', 'Name in the legend: ') + e.name[lang], onchange: () => change(d => { const v = name.value.trim(); if (v) at(d).legend.names[e.key] = v; else delete at(d).legend.names[e.key]; }) });
                    return h('li', {}, h('input', { type: 'checkbox', checked: !e.hidden, disabled: readOnly, 'aria-label': t('Rādīt leģendā: ', 'Show in the legend: ') + e.name[lang], onchange: () => change(d => { const { legend: l } = at(d); l.hidden = l.hidden.filter(k => k !== e.key); if (!e.hidden) l.hidden.push(e.key); }) }), picture(itemPicture(e.item)), name, e.count > 1 && h('span', { class: 'muted' }, '×' + e.count));
                })),
                h('p', { class: 'muted' }, t('Vietu lapā izvēlies sadaļā «Druka» → «Leģenda». Dalībnieka lapā leģendā ir tikai viņam atļautie slāņi.', 'Choose the place on the page in “Print” → “Legend”. On the participant page it lists only the layers allowed for them.')),
                !ctx.fixed && h('a', { class: 'btn sm', href: '#' + project.id + '/print' }, t('Atvērt druku', 'Open print'))];
        }

        const COLUMNS = { C: t('Kurš no līdzīgiem', 'Which of similar'), D: t('Objekts', 'Feature'), E: t('Izskats vai otrs objekts', 'Appearance or second feature'), F: t('Izmēri vai savienojums', 'Dimensions or combination'), G: t('Karoga vieta', 'Location of the flag'), H: t('Cita informācija', 'Other information'), after: t('Īpaša norāde pēc punkta', 'Special instruction after the control') };
        function descriptions() {
            const route = ctx.route(), rows = route ? C.descriptionRows(project, route.id) : [], d = o.descriptions, controls = rows.filter(r => r.kind === 'control');
            if (!controls.length) return [h('p', { class: 'muted' }, t('Vispirms izveido maršrutu ar kontrolpunktiem. Apraksti seko tā secībai.', 'First make a route with control points. The descriptions follow its order.'))];
            const text = (key, label, max) => { const i = h('input', { type: 'text', maxlength: max, name: 'desc-' + key, value: d[key], disabled: readOnly, onchange: () => change(x => { at(x).descriptions[key] = i.value.trim(); }) }); return field(label, i); };
            const metres = (key, label, hint) => { const i = h('input', { type: 'number', min: 0, max: 1e6, name: 'desc-' + key, value: d[key] ?? '', placeholder: hint, disabled: readOnly, onchange: () => change(x => { at(x).descriptions[key] = i.value === '' ? null : Math.min(1e6, Math.max(0, +i.value || 0)); }) }); return field(label, i); };
            const symbol = code => { const s = code && C.findSymbol('iscd-2024', code); return s ? picture(C.symbolPicture(C.sampleMarks(s, 6, 6), 6, 6), 'desc-pic') : ''; }, { cell } = state;
            const open = (id, column) => { state.cell = cell?.id === id && cell.column === column ? null : { id, column }; state.find = ''; repaint(); };
            const code = r => { const i = h('input', { type: 'text', maxlength: 20, value: r.code, disabled: readOnly, 'aria-label': r.name + ': ' + t('kods uz kontrolpunkta', 'control code'), onchange: () => change(x => { x.points.find(p => p.id === r.id).code = i.value.trim(); }) }); return i; };
            const table = h('table', { class: 'desc-table' }, h('thead', {}, h('tr', {}, ['A', 'B', ...MARKS.columns].map(x => h('th', { title: COLUMNS[x] || (x === 'A' ? t('Kārtas numurs', 'Control number') : t('Kods dabā', 'Control code')) }, x)))),
                h('tbody', {}, rows.filter(r => r.kind !== 'finish').flatMap(r => [h('tr', { 'data-row': r.name }, h('th', { scope: 'row' }, r.number ?? '△'), h('td', {}, r.kind === 'control' ? code(r) : ''),
                    MARKS.columns.map(c => h('td', {}, button(c === 'F' && r.row.size ? r.row.size : symbol(r.row[c]), () => open(r.id, c), 'desc-cell' + (cell?.id === r.id && cell.column === c ? ' on' : ''), { disabled: readOnly, 'data-cell': r.name + ':' + c, 'aria-label': r.name + ', ' + c + ': ' + COLUMNS[c] + ' – ' + (c === 'F' && r.row.size ? r.row.size : C.findSymbol('iscd-2024', r.row[c] || '')?.name[lang] || t('tukšs', 'empty')) })))),
                    r.row.after && h('tr', {}, h('td', { colspan: 8 }, C.findSymbol('iscd-2024', r.row.after)?.name[lang]))].filter(Boolean))));
            const picker = () => {
                const row = rows.find(r => r.id === cell?.id);
                if (!row) { state.cell = null; return null; }
                const { column } = cell, set = (key, value) => change(x => setRow(x, row.id, key, value)), box = h('div', { class: 'mark-grid desc-grid' });
                const fill = () => box.replaceChildren(...C.columnSymbols(column === 'after' ? 'line' : column, state.find).filter(s => column !== 'after' || !s.code.startsWith('16')).map(s => button([picture(C.symbolPicture(C.sampleMarks(s, column === 'after' ? 40 : 6, 6), column === 'after' ? 48 : 7, 7)), h('span', {}, s.name[lang])], () => { state.cell = null; set(column, s.code); }, 'mark-pick' + (row.row[column] === s.code ? ' on' : ''), { title: s.code + ' · ' + s.name[lang], 'data-symbol': s.code })));
                const search = h('input', { type: 'search', name: 'desc-search', value: state.find, placeholder: t('Meklēt simbolu', 'Find a symbol'), 'aria-label': t('Meklēt simbolu', 'Find a symbol'), oninput: () => { state.find = search.value; fill(); } });
                const size = h('input', { type: 'text', maxlength: 12, name: 'desc-size', value: row.row.size, placeholder: '1,5 · 2x3 · 0,5/2', onchange: () => { state.cell = null; set('size', size.value.trim()); } });
                fill();
                return h('div', { class: 'mark-chosen desc-picker' }, h('div', { class: 'row' }, h('b', {}, row.name + ' · ' + COLUMNS[column]), h('span', { class: 'spacer' }), (row.row[column] || column === 'F' && row.row.size) && button(t('Notīrīt', 'Clear'), () => { state.cell = null; change(x => { setRow(x, row.id, column, null); if (column === 'F') setRow(x, row.id, 'size', ''); }); }, 'sm'), button(t('Aizvērt', 'Close'), () => { state.cell = null; repaint(); }, 'sm')),
                    column === 'F' && field(t('Izmērs metros vai izvēlies simbolu', 'Size in metres, or choose a symbol'), size), search, box,
                    column !== 'after' && row.kind === 'control' && button(t('Pielikt norādi pēc šī punkta', 'Add an instruction after this control'), () => open(row.id, 'after'), 'sm'));
            };
            return [text('title', t('Virsraksts', 'Heading'), MARKS.title), h('div', { class: 'plan-pair' }, text('course', t('Distance vai klase', 'Course or class'), MARKS.title), metres('climbM', t('Kāpums, m', 'Climb, m'), '')), metres('lengthM', t('Distances garums, m', 'Course length, m'), t('aprēķina pats', 'calculated')),
                h('p', { class: 'muted' }, t('Nospied rūtiņu un izvēlies simbolu. B ailē ir kods, kas uzrakstīts uz kontrolpunkta dabā.', 'Press a box and choose a symbol. Column B is the code written on the control on site.')), table, picker(),
                h('details', {}, h('summary', {}, t('Apraksti vārdos', 'Descriptions in words')), h('ol', { class: 'desc-words' }, C.descriptionText(rows, lang).filter(r => r.kind === 'control').map(r => h('li', {}, [r.code, r.text || '–'].filter(Boolean).join(' · '))))),
                h('p', { class: 'muted' }, t('Standarts: IOF ISCD 2024. Latviskie nosaukumi ir darba tulkojums. Vietu lapā izvēlies sadaļā «Druka» → «Kontrolpunktu apraksti».', 'Standard: IOF ISCD 2024. Choose the place on the page in “Print” → “Control descriptions”.')),
                !ctx.fixed && h('a', { class: 'btn sm', href: '#' + project.id + '/print' }, t('Atvērt druku', 'Open print'))];
        }
        const item = chosenItem(), tabs = [...(readOnly ? [] : [['add', t('Pievienot', 'Add')]]), ['layers', t('Slāņi', 'Layers')], ['legend', t('Leģenda', 'Legend')], ['cards', t('Apraksti', 'Descriptions')]];
        if (readOnly && state.tab === 'add') state.tab = 'layers';
        const views = { add, layers, legend, cards: descriptions };
        const parts = seg(tabs, state.tab, id => { state.tab = id; repaint(); }, t('Apzīmējumu sadaļas', 'Symbol sections'));
        parts.classList.add('mark-parts');
        return [item && chosen(item), parts, h('div', { class: 'mark-panel plan-panel', 'data-marks': state.tab }, views[state.tab]())].flat(3).filter(Boolean);
    }
    return { DRAFTS, draftOf, addLayer, addItem, itemOf, removeItem, removeLayer, ready, setRow, fresh, panel };
})();
if (typeof module !== 'undefined') module.exports = routeMapMarks;
