// RouteCards: the instructor chooses a paper or a digital map for a card and what the participant may use on it.
// Writes only record.mapUse = { mode, tools, controls, show } (docs/MAP-INTEGRATION.md). A card without it works as before.
addEventListener('DOMContentLoaded', () => {
    const TOOLS = [['compass', 'Kompass', 'Compass'], ['coordinateScale', 'Koordinātu noteicējs', 'Coordinate scale'], ['ruler', 'Lineāls', 'Ruler'], ['protractor', 'Transportieris', 'Protractor']];
    const CONTROLS = [['zoom', 'Tuvināt un tālināt', 'Zoom'], ['pan', 'Pārvietot karti', 'Move the map'], ['grid', 'Ieslēgt un izslēgt režģi', 'Turn the grid on and off'], ['layers', 'Mainīt kartes veidu', 'Change the map type']];
    const SHOW = [['points', 'Kontrolpunktus', 'Control points'], ['names', 'Punktu nosaukumus', 'Point names'], ['route', 'Maršruta līniju', 'Route line'], ['grid', 'Koordinātu režģi', 'Coordinate grid']];
    const COMPASS_SCALE = 25000;
    const tr = (lv, en) => uiLanguage === 'en' ? en : lv;
    const mapOf = record => { const id = routeSuite.id(record?.mapLink?.publishedMapId); return id ? routeSuite.read('map-pub:' + id) : null; };
    const fresh = map => ({ mode: 'digital', tools: TOOLS.map(([id]) => id), controls: { zoom: true, pan: true, grid: true, layers: false },
        show: Object.fromEntries(SHOW.map(([key]) => [key, map.snapshot.participantView[key] === true && (key !== 'route' || map.snapshot.participantView.points === true)])) });

    // Fields left out in the record mean what RouteWrite and the publisher take them for: zoom and move on, the rest as set in RouteMap.
    const settled = (use, map) => { const base = fresh(map); return { ...use, tools: use.tools || base.tools, controls: { zoom: true, pan: true, grid: false, layers: false, ...use.controls }, show: { ...base.show, ...use.show } }; };

    // Why a digital map cannot be chosen for this card, or ''.
    function obstacle(record, map) {
        if (!record.mapLink) return tr('Digitālajai kartei maršruts jāsagatavo RouteMap un jānodod RouteCards.', 'For a digital map, prepare the route in RouteMap and send it to RouteCards.');
        if (!routeSuite.id(record.mapLink.publishedMapId)) return tr('Šī maršruta karte nav publicēta. Publicē to RouteMap un nodod maršrutu vēlreiz.', 'The map of this route is not published. Publish it in RouteMap and send the route again.');
        if (!map) return tr('Publicētā karte nav šajā ierīcē. Sinhronizē vai atjauno datus.', 'The published map is not on this device. Sync or restore the data.');
        if (map.snapshot.source.kind === 'pdf') return tr('PDF karti digitāli nodot nevar. Izmanto attēlu, tiešsaistes karti vai izdruku.', 'A PDF map cannot be given digitally. Use an image, an online map or a printout.');
        return '';
    }
    const locked = () => settingsLocked() || !!publicTask;
    const checks = (group, list, on, off) => list.map(([key, lv, en]) => '<label class="check" style="padding:7px 0"><input type="checkbox" data-map-use="' + group + ':' + key + '"' + (on(key) ? ' checked' : '') + (off?.(key) ? ' disabled' : '') + '><span>' + tr(lv, en) + '</span></label>').join('');
    function warnings(use, map) {
        const out = [], coordinates = ['from', 'to'].some(k => !given[k] && refs.some(r => String(r[k] || '').trim()));
        if (use.show.points) out.push(tr('Redzama punkta vietu var izmērīt arī ar citiem rīkiem ārpus RouteWrite.', 'The place of a visible point can also be measured with other tools outside RouteWrite.'));
        else if (use.show.route) out.push(tr('Maršruta līnija parāda arī slēpto punktu vietas. Ja punktiem jāpaliek slēptiem, izslēdz līniju.', 'The route line also shows the places of the hidden points. To keep them hidden, turn the line off.'));
        else out.push(tr('Punkti kartē nebūs redzami. Pārliecinies, ka dalībnieks tos var atrast pēc dotajām koordinātām vai apraksta.', 'Points will not be visible. Make sure the participant can find them from the given coordinates or description.'));
        if ((coordinates || use.tools.includes('coordinateScale')) && !(use.show.grid && map.snapshot.grid.type !== 'none')) out.push(tr('Režģis kartē nebūs redzams, tāpēc koordinātas nolasīt nevar un koordinātu noteicējs neder.', 'The grid will not be visible, so coordinates cannot be read and the coordinate scale does not work.'));
        // Scale, grid step and instruments have to fit together: the ruler follows the card scale, the compass edge is 1 : 25 000, the coordinate scale covers one kilometre square.
        // On a simulated grid the step between two lines is worth more: 200 m of a real 1:5 000 map stand for 1000 m.
        const grid = map.snapshot.grid, sim = routeSuite.sim(grid.simulation), gridStep = sim ? grid.stepM * sim.scale / sim.realScale : grid.stepM;
        const measures = use.tools.includes('ruler') || use.tools.includes('compass'), scale = +cfg.scale || 0;
        if (map.snapshot.source.georef === 'none') { if (measures || use.tools.includes('coordinateScale')) out.push(tr('Karte nav kalibrēta: attālumu un koordinātas ar instrumentiem noteikt nevar.', 'The map is not calibrated: distance and coordinates cannot be measured with the instruments.')); }
        else {
            if (use.tools.includes('compass') && graded.distance && !given.distance && scale !== COMPASS_SCALE) out.push(tr('Lineāls atbilst kartītes mērogam 1 : ', 'The ruler follows the card scale 1 : ') + fmtNum(scale) + tr('. Kompasa malas centimetri der tikai mērogam 1 : 25 000, tāpēc attālumu lai mēra ar lineālu.', '. The centimetres on the compass edge fit only 1 : 25 000, so distance should be measured with the ruler.'));
            if (use.tools.includes('coordinateScale') && use.show.grid && gridStep > 1000) out.push(tr('Koordinātu noteicējs der kilometra kvadrātam, bet režģa solis ir ', 'The coordinate scale fits a kilometre square, but the grid step is ') + fmtNum(gridStep) + tr(' m. RouteMap izvēlies 1000 m vai mazāku soli.', ' m. In RouteMap choose a step of 1000 m or less.'));
        }
        // The participant sees the scale of the card as the scale of the map, so it should be the one set in RouteMap.
        const planned = +activeRecord().mapLink?.calc?.printScale || 0;
        if (planned && scale && planned !== scale) out.push(tr('RouteMap šai kartei norādīts mērogs 1 : ', 'RouteMap has the scale 1 : ') + fmtNum(planned) + tr(', bet kartītei ir 1 : ', ' for this map, but the card has 1 : ') + fmtNum(scale) + tr('. Dalībnieks redzēs kartītes mērogu, un pēc tā vērtē attālumu.', '. The participant sees the scale of the card, and distance is graded by it.'));
        if (use.show.route) out.push(tr('Maršruta līnija parāda punktu secību.', 'The route line shows the order of the points.'));
        if (map.snapshot.source.kind === 'image') out.push(tr('Šai kartei dalībniekam vajag arī kartes failu. Pēc publicēšanas to lejupielādē tepat pie uzdevuma QR.', 'The participant also needs the map file. After publishing, download it here next to the task QR.'));
        return out.map(text => '<p class="hint">' + E(text) + '</p>').join('');
    }
    function section() {
        const record = activeRecord(), map = mapOf(record), digital = record.mapUse?.mode === 'digital', blocked = obstacle(record, map), off = locked();
        const use = digital && map ? settled(record.mapUse, map) : null;
        const choice = (mode, label, hint, disabled) => '<label class="check" style="padding:7px 0"><input type="radio" name="mapMode" data-map-use="mode:' + mode + '"' + ((mode === 'digital') === digital ? ' checked' : '') + (disabled ? ' disabled' : '') + '><span>' + label + '<small class="hint" style="display:block">' + E(hint) + '</small></span></label>';
        return '<section class="card" id="mapChoice"><h2>' + tr('Karte dalībniekam', 'Map for the participant') + '</h2><fieldset class="session-settings"' + (off ? ' disabled' : '') + '>' +
            choice('paper', tr('Fiziska karte', 'Paper map'), tr('Dalībnieks strādā ar izdrukātu karti un savā ierīcē aizpilda tikai kartīti.', 'The participant works with a printed map and fills in only the card on the device.')) +
            choice('digital', tr('Interaktīva digitālā karte', 'Interactive digital map'), blocked || tr('Karte ar instrumentiem atveras blakus kartītei. Dalībnieks mēra pats, atbildes netiek rādītas.', 'The map with instruments opens beside the card. The participant measures; no answers are shown.'), !!blocked && !digital) +
            (digital && !blocked ? '<div class="grid3 mt"><div><h3>' + tr('Instrumenti', 'Instruments') + '</h3>' + checks('tools', TOOLS, id => use.tools.includes(id)) +
                '</div><div><h3>' + tr('Kartes vadība', 'Map controls') + '</h3>' + checks('controls', CONTROLS, key => use.controls[key], key => key === 'grid' && !use.show.grid || key === 'layers' && map.snapshot.source.kind !== 'online') +
                '</div><div><h3>' + tr('Kartē rādīt', 'Show on the map') + '</h3>' + checks('show', SHOW, key => use.show[key], key => key === 'names' && !use.show.points || key === 'route' && !use.show.points && !use.show.route || key === 'grid' && map.snapshot.grid.type === 'none') + '</div></div>' + warnings(use, map) : '') +
            '</fieldset>' + (off ? '<p class="hint">' + tr('Uzdevums jau ir publicēts, tāpēc kartes izvēli mainīt vairs nevar. Izveido kopiju vai jaunu grupas nodarbību.', 'The task is already published, so the map choice cannot be changed. Make a copy or a new group session.') + '</p>' : '') + '</section>';
    }
    function change(target) {
        const [group, key] = target.dataset.mapUse.split(':'), record = activeRecord(), map = mapOf(record);
        if (locked()) return;
        if (group === 'mode') {
            if (key === 'digital' && obstacle(record, map)) return;
            // The earlier digital settings stay with the card, so switching back does not lose them.
            record.mapUse = key === 'digital' ? { ...(record.mapUse?.tools ? record.mapUse : fresh(map)), mode: 'digital' } : { ...record.mapUse, mode: 'paper' };
        } else if (record.mapUse?.mode === 'digital') {
            if (!map) return;
            const use = record.mapUse = settled(cp(record.mapUse), map);
            if (group === 'tools') use.tools = TOOLS.map(([id]) => id).filter(id => id === key ? target.checked : use.tools.includes(id));
            else use[group][key] = target.checked;
            // The line goes through every point, so hidden points with a visible line would give their places away.
            if (group === 'show' && key === 'points' && !target.checked) use.show.route = false;
        } else return;
        saveWorkspace();
        const name = target.dataset.mapUse;
        document.getElementById('mapChoice').outerHTML = section();
        document.querySelector('[data-map-use="' + name + '"]')?.focus({ preventScroll: true });
    }
    function paint() {
        if (standalone || previewMode || presentWin) return;
        const record = activeRecord();
        const main = document.getElementById('main');
        if (record?.mapLink && ['editor', 'settings', 'qr'].includes(page) && !presentMode && !main.querySelector('.map-links')) {
            const links = routeSuite.mapLinks(record.mapLink, { en: uiLanguage === 'en', open: page !== 'qr' });
            if (links) main.querySelector('section.card')?.insertAdjacentHTML('beforebegin', '<section class="card no-present no-print" id="mapLinks">' + links + '</section>');
        }
        if (!record || document.getElementById('mapChoice') || document.getElementById('mapChoiceNote')) return;
        if (page === 'settings') {
            const tools = main.querySelector('[data-cfg=allowCalculator]')?.closest('section');
            tools?.insertAdjacentHTML('beforebegin', section());
        } else if (page === 'editor' && record.mapLink) {
            const digital = record.mapUse?.mode === 'digital';
            main.querySelector('section.card')?.insertAdjacentHTML('beforebegin', '<p class="hint row" id="mapChoiceNote"><span>' + tr('Karte dalībniekam', 'Map for the participant') + ': <b>' + (digital ? tr('interaktīva digitālā karte', 'interactive digital map') : tr('fiziska karte', 'paper map')) + '</b></span>' + btn(tr('Mainīt', 'Change'), 'page', 'settings', 'sm ghost') + '</p>');
        }
    }
    document.addEventListener('change', event => { if (event.target.dataset?.mapUse) change(event.target); });
    // The notes depend on the scale and tolerance set further down the same page.
    document.addEventListener('change', event => {
        if (event.target.id !== 'scaleSel' && !['scale', 'mm'].includes(event.target.dataset?.cfg)) return;
        setTimeout(() => { const old = document.getElementById('mapChoice'); if (old) old.outerHTML = section(); });
    });
    const baseRender = render;
    render = function () { const result = baseRender.apply(this, arguments); paint(); return result; };
    // The page was already drawn once before this wrapper, for example right after a card arrived from RouteMap.
    paint();
});
