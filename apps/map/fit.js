// Izvēle drukai, ja sava karte lapā neietilpst vai režģis neder koordinātu noteicējam: katrs variants ir īsta lapa ar lietotāja karti,
// un uz tās noliktais 4 × 4 cm kvadrāts rāda, vai režģis sakrīt ar noteicēju. Variantus sagatavo print.js, šeit tikai rāda.
const routeMapFit = (() => {
    const NS = 'http://www.w3.org/2000/svg'; // noteicēja kvadrāts milimetros ir katra varianta `edgeMm`
    // No plaknes metriem uz vietu lapā: apgriež to, ko dod dzinēja `pagePlace`.
    function toPage(engine, plan) {
        const place = engine.pagePlace(plan), o = place({ x: 0, y: 0 }), i = place({ x: 1, y: 0 }), j = place({ x: 0, y: 1 }), [a, c, b, d] = [i.e - o.e, i.n - o.n, j.e - o.e, j.n - o.n], det = a * d - b * c;
        return ({ e, n }) => ({ x: (d * (e - o.e) - b * (n - o.n)) / det, y: (a * (n - o.n) - c * (e - o.e)) / det });
    }
    // Shēma: tā pati lapa bez sīkumiem. Karte, režģis un punkti ir īstajās vietās un izmēros, tikai kartes saturs ir nosacīts.
    function diagram(engine, { plan, project }) {
        const make = (tag, attributes, ...inside) => { const node = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attributes)) node.setAttribute(k, v); node.append(...inside); return node; };
        const { page, frame } = plan, put = toPage(engine, plan), seen = engine.visibleMapOf(project.source), at = (x, y) => put(engine.placeToGrid(project, { space: 'image', x: seen.x + x * seen.w, y: seen.y + y * seen.h }, 'lks92')), id = 'fit-' + Math.random().toString(36).slice(2);
        const line = points => points.map(q => q.x.toFixed(2) + ',' + q.y.toFixed(2)).join(' '), round = r => Array.from({ length: 28 }, (_, i) => [Math.cos(i / 14 * Math.PI) * r, Math.sin(i / 14 * Math.PI) * r]);
        const hills = [[.25, .36], [.72, .7], [.8, .24]].flatMap(([x, y]) => [.15, .1, .05].map(r => make('polygon', { class: 'fit-hill', points: line(round(r).map(([dx, dy]) => at(x + dx, y + dy))) })));
        const place = pos => put(engine.placeToGrid(project, pos, 'lks92')), route = project.routes[0]?.pointIds.map(x => project.points.find(q => q.id === x)).filter(Boolean) || [];
        return make('svg', { viewBox: `0 0 ${page.widthMm} ${page.heightMm}`, 'aria-hidden': 'true' }, make('clipPath', { id }, make('rect', { x: frame.x, y: frame.y, width: frame.w, height: frame.h })),
            make('g', { 'clip-path': `url(#${id})` }, make('polygon', { class: 'fit-land', points: line([at(0, 0), at(1, 0), at(1, 1), at(0, 1)]) }), ...hills,
                ...plan.items.filter(x => x.kind === 'grid-line').map(x => make('path', { class: 'fit-grid', d: `M${x.x1} ${x.y1}L${x.x2} ${x.y2}` })),
                route.length > 1 ? make('polyline', { class: 'fit-route', points: line(route.map(q => place(q.pos))) }) : '', ...project.points.map(q => { const { x, y } = place(q.pos); return make('circle', { class: 'fit-point', cx: x, cy: y, r: 3.6 }); })),
            make('rect', { class: 'fit-frame', x: frame.x, y: frame.y, width: frame.w, height: frame.h }));
    }
    // Tuvākais režģa krustpunkts lapas vidum: no tā kvadrāts iet pa režģa līnijām pa labi un uz augšu.
    function corner(engine, plan, base, READER = 40) {
        const { frame, stepM } = plan, mid = { x: frame.x + frame.w / 2 - READER / 2, y: frame.y + frame.h / 2 + READER / 2 }, place = engine.pagePlace(plan), at = place(mid), right = place({ x: mid.x + 1, y: mid.y }), down = place({ x: mid.x, y: mid.y + 1 });
        const [a, c, b, d] = [right.e - at.e, right.n - at.n, down.e - at.e, down.n - at.n], det = a * d - b * c;
        const near = (v, from) => from + Math.round((v - from) / stepM) * stepM, e = near(at.e, base.e) - at.e, n = near(at.n, base.n) - at.n;
        return { x: mid.x + (d * e - b * n) / det, y: mid.y + (a * n - c * e) / det, deg: Math.atan2(-c, a) * -180 / Math.PI };
    }
    function reader(engine, plan, base, fits, READER) {
        const make = (tag, attributes, ...inside) => { const node = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attributes)) node.setAttribute(k, v); node.append(...inside); return node; };
        const { x, y, deg } = corner(engine, plan, base, READER), ticks = [];
        for (let i = 1; i < 10; i++) { const long = (i === 5 ? 5 : 3) * Math.max(.4, READER / 40), k = i * READER / 10; ticks.push(make('path', { d: `M${k} 0v${-long}M0 ${-k}h${long}` })); }
        return make('svg', { class: 'fit-reader' + (fits ? '' : ' is-off'), viewBox: `0 0 ${plan.page.widthMm} ${plan.page.heightMm}`, 'aria-hidden': 'true' },
            make('g', { transform: `translate(${x} ${y}) rotate(${deg})` }, make('rect', { x: 0, y: -READER, width: READER, height: READER }), ...ticks));
    }
    // `variants`: { title, plan, base, fits, best, facts: [[labi, teksts]], note, run }
    function open({ h, t, button, engine, files, variants, square, crop, edges: found, reader: chosen = 25000, readers = [], scaleText = String, onReader }) {
        const inCm = mm => String(+(mm / 10).toFixed(2)).replace('.', t(',', '.')), cm = inCm(readers.find(([x]) => x === chosen)?.[1] ?? 40);
        const cards = variants.map(v => {
            const page = h('div', { class: 'fit-page fit-real' }), size = v.plan.page.widthMm + ' / ' + v.plan.page.heightMm;
            // Slaidrāde: tā pati lapa kā shēma un ar īsto karti. Bultas, pogas ar nosaukumiem vai pavilkt ar pirkstu.
            const slides = [[t('Shēma', 'Diagram'), h('div', { class: 'fit-page fit-diagram' }, diagram(engine, v))], [t('Tava karte', 'Your map'), page]], sheet = h('div', { class: 'fit-sheet' }, slides.map(x => x[1]), reader(engine, v.plan, v.base, v.fits, v.edgeMm));
            sheet.style.aspectRatio = size; sheet.style.setProperty('--ratio', v.plan.page.widthMm / v.plan.page.heightMm);
            let at = 0, from = null;
            const names = slides.map(([name], i) => button(name, () => go(i), 'fit-name')), go = i => { at = (i + slides.length) % slides.length; slides.forEach(([, x], n) => { x.hidden = n !== at; }); names.forEach((x, n) => { x.classList.toggle('on', n === at); x.setAttribute('aria-pressed', String(n === at)); }); };
            const views = h('div', { class: 'fit-views' }, sheet, h('div', { class: 'fit-names', role: 'group', 'aria-label': t('Ko rādīt', 'What to show') }, button('‹', () => go(at - 1), 'fit-arrow', { 'aria-label': t('Iepriekšējais attēls', 'Previous picture') }), names, button('›', () => go(at + 1), 'fit-arrow', { 'aria-label': t('Nākamais attēls', 'Next picture') })));
            sheet.addEventListener('pointerdown', e => { from = e.clientX; });
            sheet.addEventListener('pointerup', e => { if (from !== null && Math.abs(e.clientX - from) > 40) go(at + (e.clientX < from ? 1 : -1)); from = null; });
            go(0);
            // Kamēr lielu karti atver, lapā ir teksts, nevis tukšs režģis.
            const { assetId } = files.source || {}, tell = text => page.replaceChildren(h('p', { class: 'fit-wait', role: 'status' }, text)), lost = () => tell(t('Karti neizdevās parādīt. Aizver logu un pārbaudi, vai karte redzama sadaļā «Karte».', 'The map could not be shown. Close this window and check that the map opens under “Map”.'));
            tell(t('Ielādē tavu karti…', 'Loading your map…'));
            if (assetId && !files.assets[assetId]) lost(); else Promise.resolve().then(() => engine.renderPreview(v.plan, page, files)).catch(e => { console.error(e); lost(); });
            return h('section', { class: 'fit-card' + (v.best ? ' is-best' : ''), 'data-variant': v.id }, h('h3', {}, v.title, v.now && h('span', { class: 'fit-now' }, t('Tagad lapā', 'On the page now')), v.best && h('span', { class: 'chip' }, t('Iesakām', 'Recommended'))), views,
                h('ul', {}, v.facts.map(([good, text]) => h('li', { class: good ? 'is-good' : 'is-bad' }, h('span', { 'aria-hidden': 'true' }, good ? '✓' : '✗'), h('span', {}, h('span', { class: 'fit-hidden' }, good ? t('Der: ', 'Good: ') : t('Neder: ', 'Not good: ')), text)))),
                h('p', { class: 'muted' }, v.note), button(t('Izvēlēties šo', 'Choose this'), () => { box.close(); v.run(); }, v.best ? 'primary' : ''));
        });
        // Tukšas malas ap karti: bez tām tā pati karte lapā ir lielāka, un dažreiz ietilpst viss.
        const edges = h('div', { class: 'fit-crop' + (found ? ' is-found' : '') }, h('span', {}, found ? [h('b', {}, t('Tavai kartei ir tukšas malas. ', 'Your map has empty edges. ')), t('Variantos ar visu karti tās jau ir paslēptas, lai karte būtu lielāka. Fails un punkti nemainās. Ja vajag citādi, pavelc malas pats.', 'In the whole-map options they are already hidden to make the map larger. The file and the points do not change. To set them yourself, drag the edges.')] : t('Ja kartei apkārt ir kaut kas lieks, vispirms to apgriez: karte lapā būs lielāka.', 'If there is anything extra around the map, crop it first: the map will be larger on the page.')), button(t('Apgriezt karti', 'Crop the map'), () => { box.close(); crop(); }, 'sm', { name: 'fit-crop' }));
        const title = t('Kā izdrukāt tavu karti?', 'How should your map be printed?');
        const box = h('dialog', { class: 'map-dialog fit-dialog', 'aria-label': title, onclose: () => box.remove() }, h('div', { class: 'row fit-head' }, h('h2', {}, title), h('span', { class: 'spacer' }), button('×', () => box.close(), 'iconbtn', { 'aria-label': t('Aizvērt', 'Close') })),
            h('p', {}, h('b', {}, t('Karte ir laba, un to var lietot. ', 'The map is fine and can be used. ')), square),
            h('p', { class: 'fit-key' }, h('i', { 'aria-hidden': 'true' }), t('Krāsainais kvadrāts ir koordinātu noteicējs: uz papīra šai skalai tas ir ', 'The coloured square is the coordinate reader: on paper this scale is ') + cm + ' × ' + cm + t(' cm. Zaļš sakrīt ar režģi, sarkans nesakrīt.', ' cm. Green matches the grid, red does not.')),
            readers.length > 1 && h('div', { class: 'fit-scales' }, h('b', {}, t('Ar kuru noteicēja skalu mērīsi?', 'Which reader scale will you use?')), h('div', { class: 'seg', role: 'group', 'aria-label': t('Noteicēja skala', 'Reader scale') },
                readers.map(([x, mm, scale = x]) => button(scaleText(scale) + ' · ' + inCm(mm) + ' cm', () => { if (x === chosen) return; box.close(); onReader(x); }, x === chosen ? 'on' : '', { 'aria-pressed': String(x === chosen), 'data-reader': x })))),
            edges, h('div', { class: 'fit-cards' }, cards),
            h('details', {}, h('summary', {}, t('Kāpēc tā ir un ko nozīmē koordinātas?', 'Why is that, and what do the coordinates mean?')),
                h('p', {}, t('Koordinātu noteicēja skalai 1:25 000 režģa kvadrāts uz papīra ir 4 cm, skalai 1:50 000 tas ir 2 cm, skalai 1:100 000 tas ir 1 cm; citām skalām izmērs ir pie izvēles augšā. Ja karti samazina, lai tā ietilptu lapā, kopā ar to sarūk arī kvadrāts, un iedaļas vairs nesakrīt.', 'For the reader scale 1:25,000 the grid square is 4 cm on paper, for 1:50,000 it is 2 cm and for 1:100,000 it is 1 cm; for other scales the size is shown with the choice above. When the map is made smaller to fit the page, the square shrinks with it and the reader no longer matches.')),
                h('p', {}, t('Mācību režģa numuri ir izdomāti: GPS tos nerādīs, un attālums uzdevumā nav attālums dabā. Leņķi atbilst dabai. Mērīšanas mācībām tas der. Iešanai ar GPS izvēlies variantu ar īstajām koordinātām.', 'Training grid numbers are made up: a GPS will not show them, and a distance in the task is not the distance on the ground. Bearings match the ground. This is fine for learning to measure. For walking with a GPS choose an option with real coordinates.')),
                h('p', {}, t('Karti un punktus neviens variants nepārvieto. Izvēli vari mainīt jebkurā brīdī: virs lapas ir poga «Pielāgot karti lapai».', 'No choice moves the map or the points. You can change your choice at any time with “Fit the map to the page” above the page.'))));
        box.style.setProperty('--count', Math.max(1.6, cards.length));
        document.body.append(box);
        box.showModal();
        return box;
    }
    return { open, corner };
})();
