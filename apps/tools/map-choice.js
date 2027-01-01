// RouteCards: the instructor chooses a paper or a digital map for a card and what the participant may use on it.
// Writes only record.mapUse = { mode, tools, controls, show, reader, north } (docs/MAP-INTEGRATION.md). A card from RouteMap without a mode has
// no chosen map yet (toolMapKind in prepare-flow.js): the choice is on «Vērtēšana un laiks» and beside every group before «Sākt».
addEventListener('DOMContentLoaded', () => {
    // Names come from the engine (ROUTE_INSTRUMENTS, scripts/map-engine.mjs). The four below are what a new digital map has at first; an instrument added to the
    // engine later is offered, but the leader has to switch it on.
    const USUAL = [['compass', 'Kompass', 'Compass'], ['coordinateScale', 'Koordinātu noteicējs', 'Coordinate scale'], ['ruler', 'Lineāls', 'Ruler'], ['protractor', 'Transportieris', 'Protractor']];
    const TOOLS = typeof ROUTE_INSTRUMENTS === 'undefined' ? USUAL : ROUTE_INSTRUMENTS.map(({ id, lv, en }) => [id, lv, en]);
    const CONTROLS = [['zoom', 'Tuvināt un tālināt', 'Zoom'], ['pan', 'Pārvietot karti', 'Move the map'], ['grid', 'Ieslēgt un izslēgt režģi', 'Turn the grid on and off'], ['layers', 'Mainīt kartes veidu', 'Change the map type']];
    const SHOW = [['points', 'Kontrolpunktus', 'Control points'], ['names', 'Punktu nosaukumus', 'Point names'], ['route', 'Maršruta līniju', 'Route line'], ['grid', 'Koordinātu režģi', 'Coordinate grid']];
    const COMPASS_SCALE = 25000;
    const tr = (lv, en) => uiLanguage === 'en' ? en : lv;
    const mapOf = record => { const id = routeSuite.id(record?.mapLink?.publishedMapId); return id ? routeSuite.read('map-pub:' + id) : null; };
    const fresh = map => ({ mode: 'digital', tools: USUAL.map(([id]) => id), controls: { zoom: true, pan: true, grid: true, layers: false },
        show: Object.fromEntries(SHOW.map(([key]) => [key, map.snapshot.participantView[key] === true && (key !== 'route' || map.snapshot.participantView.points === true)])) });

    // Fields left out in the record mean what RouteWrite and the publisher take them for: zoom and move on, the rest as set in RouteMap.
    const settled = (use, map) => { const base = fresh(map); return { ...use, tools: use.tools || base.tools, controls: { zoom: true, pan: true, grid: false, layers: false, ...use.controls }, show: { ...base.show, ...use.show } }; };

    // Whose choice the scale of the coordinate reader is. Without `reader` it fits the map by itself, as always. Here are only numbers and texts:
    // what a scale means is worked out by the map engine on the participant's device. Readers the leader described in RouteMap are offered too.
    const READER = [['auto', 'Automātiski, atbilstoši kartei', 'Automatic, to fit the map'], ['fixed', 'Nosaka vadītājs', 'Set by the instructor'], ['list', 'Dalībnieks izvēlas no saraksta', 'The participant chooses from a list'], ['manual', 'Dalībnieks pats ieraksta mērogu', 'The participant enters the scale']];
    // What is at the top of the map. Without `north` the participant chooses; the map engine draws it and keeps the participant from changing what the leader set.
    const NORTH = [['', 'Dalībnieks izvēlas pats', 'The participant chooses'], ['grid', 'Režģa ziemeļi, kā drukātā kartē', 'Grid north, as on a printed map'], ['geographic', 'Ģeogrāfiskie ziemeļi, kā tiešsaistes kartēs', 'Geographic north, as on web maps']];
    const northBox = use => '<label class="mt-s" style="display:block">' + tr('Kartes augšpusē', 'At the top of the map') + '<select data-map-use="north:rule">' +
        NORTH.map(([id, lv, en]) => '<option value="' + id + '"' + (id === (use.north || '') ? ' selected' : '') + '>' + tr(lv, en) + '</option>').join('') + '</select></label>';
    const QUICK = [25000, 50000, 100000], readerKey = v => typeof v === 'object' ? v.id : String(v);
    function readerList(chosen) {
        const own = (() => { const list = routeSuite.read('map-setups')?.readers; return Array.isArray(list) ? list.filter(r => typeof r?.id === 'string' && r.scale > 0) : []; })();
        return [...new Map([...QUICK, ...own, ...chosen].map(v => [readerKey(v), v])).values()];
    }
    function readerBox(use) {
        if (!use.tools.includes('coordinateScale')) return '';
        const { mode = 'auto', allowed = [], change = true, help = false } = use.reader || {}, one = mode === 'fixed';
        const name = v => typeof v === 'object' ? (v.name ? v.name + ' · ' : '') + '1 : ' + fmtNum(v.scale) : '1 : ' + fmtNum(v), has = v => allowed.some(x => readerKey(x) === readerKey(v));
        const tick = (key, label, on) => '<label class="check" style="padding:7px 0"><input type="checkbox" data-map-use="reader:' + key + '"' + (on ? ' checked' : '') + '><span>' + label + '</span></label>';
        return '<details class="mt" id="mapReader"' + (mode !== 'auto' || readerOpen ? ' open' : '') + '><summary>' + tr('Koordinātu noteicēja mērogs', 'Coordinate reader scale') + '</summary><label class="mt-s" style="display:block">' + tr('Kas izvēlas mērogu', 'Who chooses the scale') +
            '<select data-map-use="reader:mode">' + READER.map(([id, lv, en]) => '<option value="' + id + '"' + (id === mode ? ' selected' : '') + '>' + tr(lv, en) + '</option>').join('') + '</select></label>' +
            (one || mode === 'list' ? '<div class="mt-s" role="group" aria-label="' + tr('Atļautie mērogi', 'Permitted scales') + '">' + readerList(allowed).map(v => '<label class="check" style="padding:7px 0"><input type="' + (one ? 'radio' : 'checkbox') + '" name="mapReaderScale" data-map-use="reader:scale" value="' + E(readerKey(v)) + '"' + (has(v) && (!one || readerKey(allowed[0]) === readerKey(v)) ? ' checked' : '') + '><span>' + E(name(v)) + '</span></label>').join('') + '</div>' +
                '<label class="mt-s" style="display:block">' + tr('Cits mērogs, 1 :', 'Another scale, 1 :') + '<input type="text" inputmode="numeric" maxlength="10" data-map-use="reader:add" placeholder="250000"></label>' : '') +
            (mode === 'list' || mode === 'manual' ? tick('change', tr('Mērogu drīkst mainīt arī pēc noteicēja atvēršanas', 'The scale may be changed after the reader was opened'), change) + tick('help', tr('Brīdināt, ja noteicējs neatbilst režģim', 'Warn if the reader does not match the grid'), help) : '') +
            (mode === 'auto' ? '' : '<p class="hint">' + (one ? tr('Noteicējs kartē būs tieši šajā mērogā arī tad, ja kartei tas neder.', 'The reader on the map has exactly this scale, even if it does not fit the map.')
                : tr('Ja dalībnieks izvēlas nepareizu mērogu, arī nolasījums būs nepareizs. Rīks kļūdu nelabo.', 'If the participant chooses a wrong scale, the reading is wrong too. The tool does not correct it.') + (help ? ' ' + tr('Brīdinājums pareizo mērogu nenosauc.', 'The warning does not name the right scale.') : '')) + '</p>') + '</details>';
    }
    let readerOpen = false;
    function changeReader(use, key, target) {
        const now = { mode: 'auto', allowed: [], ...use.reader };
        if (key === 'mode') now.mode = target.value;
        else if (key === 'change' || key === 'help') now[key] = target.checked;
        else {
            const list = readerList(now.allowed), typed = +target.value.replace(/^\s*1\s*:/, '').replace(/[\s.]/g, '');
            if (key === 'add' && !(Number.isInteger(typed) && typed >= 100 && typed <= 5000000)) return;
            const value = key === 'add' ? typed : list.find(v => readerKey(v) === target.value), rest = now.allowed.filter(v => readerKey(v) !== readerKey(value));
            now.allowed = now.mode === 'fixed' ? [value] : key === 'add' || target.checked ? [...rest, value] : rest;
        }
        if (now.mode === 'fixed') now.allowed = now.allowed.slice(0, 1);
        if (now.mode === 'list' && key === 'mode' && now.allowed.length < 2) now.allowed = [...QUICK];
        if (now.mode === 'fixed' && !now.allowed.length) now.allowed = [QUICK.includes(+cfg.scale) ? +cfg.scale : 25000];
        if (now.mode === 'auto') delete use.reader; else use.reader = now;
        readerOpen = true;
    }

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
        if (coordinates && !use.tools.includes('coordinateScale') && !(use.show.grid && map.snapshot.grid.type !== 'none')) out.push(tr('Režģis kartē nebūs redzams, tāpēc koordinātas nolasīt nevar.', 'The grid will not be visible, so coordinates cannot be read.'));
        // Scale, grid step and instruments have to fit together: the ruler follows the card scale, the compass edge is 1 : 25 000, the coordinate scale covers one kilometre square.
        // On a simulated grid the step between two lines is worth more: 200 m of a real 1:5 000 map stand for 1000 m.
        const grid = map.snapshot.grid, sim = routeSuite.sim(grid.simulation), gridStep = sim ? grid.stepM * sim.scale / sim.realScale : grid.stepM;
        const measures = use.tools.includes('ruler') || use.tools.includes('compass'), scale = +cfg.scale || 0;
        if (map.snapshot.source.georef === 'none') { if (measures || use.tools.includes('coordinateScale')) out.push(tr('Karte nav kalibrēta: attālumu un koordinātas ar instrumentiem noteikt nevar.', 'The map is not calibrated: distance and coordinates cannot be measured with the instruments.')); }
        else {
            if (use.tools.includes('compass') && graded.distance && !given.distance && scale !== COMPASS_SCALE) out.push(tr('Lineāls atbilst kartītes mērogam 1 : ', 'The ruler follows the card scale 1 : ') + fmtNum(scale) + tr('. Kompasa malas centimetri der tikai mērogam 1 : 25 000, tāpēc attālumu lai mēra ar lineālu.', '. The centimetres on the compass edge fit only 1 : 25 000, so distance should be measured with the ruler.'));
            if (use.tools.includes('coordinateScale') && use.show.grid && !use.reader && gridStep > 1000 && gridStep < 10000 && scale < 200000) out.push(tr('Koordinātu noteicējs der kilometra kvadrātam, bet režģa solis ir ', 'The coordinate scale fits a kilometre square, but the grid step is ') + fmtNum(gridStep) + tr(' m. RouteMap izvēlies 1000 m vai mazāku soli.', ' m. In RouteMap choose a step of 1000 m or less.'));
        }
        // The participant sees the scale of the card as the scale of the map, so it should be the one set in RouteMap.
        const planned = +activeRecord().mapLink?.calc?.printScale || 0;
        if (planned && scale && planned !== scale) out.push(tr('RouteMap šai kartei norādīts mērogs 1 : ', 'RouteMap has the scale 1 : ') + fmtNum(planned) + tr(', bet kartītei ir 1 : ', ' for this map, but the card has 1 : ') + fmtNum(scale) + tr('. Dalībnieks redzēs kartītes mērogu, un pēc tā vērtē attālumu.', '. The participant sees the scale of the card, and distance is graded by it.'));
        if (use.show.route) out.push(tr('Maršruta līnija parāda punktu secību.', 'The route line shows the order of the points.'));
        if (map.snapshot.source.kind === 'image') out.push(tr('Šai kartei dalībniekam vajag arī kartes failu. Pēc publicēšanas to lejupielādē tepat pie uzdevuma QR.', 'The participant also needs the map file. After publishing, download it here next to the task QR.'));
        return out.map(text => '<p class="hint">' + E(text) + '</p>').join('');
    }
    // The coordinate scale without a grid: which setting it comes from, and how to turn the grid on.
    function gridNote(record, map) {
        if (record.mapUse?.mode !== 'digital' || !map || ['none', 'scaled'].includes(map.snapshot.source.georef)) return '';
        const use = settled(record.mapUse, map), none = map.snapshot.grid.type === 'none';
        if (!use.tools.includes('coordinateScale') || use.show.grid && !none) return '';
        return '<p class="route-map-warn" data-map-grid-note>' + (none ? tr('Šajā kartes versijā nav režģa, tāpēc koordinātas nolasīt nevar un koordinātu noteicējs neder. Ieslēdz režģi RouteMap un nodod karti vēlreiz.', 'This map version has no grid, so coordinates cannot be read and the coordinate scale does not work. Turn the grid on in RouteMap and send the map again.')
            : tr('Kartei ir režģis, bet dalībniekam tas ir paslēpts, tāpēc koordinātas nolasīt nevar un koordinātu noteicējs neder. ', 'The map has a grid, but it is hidden from the participant, so coordinates cannot be read and the coordinate scale does not work. ') +
                '<button type="button" class="sm" data-map-grid-on="' + E(record.id) + '">' + tr('Rādīt režģi dalībniekam', 'Show the grid to the participant') + '</button>') + '</p>';
    }
    // The short choice beside a group or a card that is about to be given out. `toolMapKind` says if one was made.
    const waits = record => !!record?.mapLink && !record.retake && !preparePublished(record);
    function kindChoice(record) {
        const kind = toolMapKind(record), map = mapOf(record), blocked = obstacle(record, map), note = gridNote(record, map);
        const card = (mode, name, hint, off) => '<label class="mode-card' + (kind === mode ? ' on' : '') + '"><input type="radio" name="mapKind-' + E(record.id) + '" value="' + mode + '" data-map-kind="' + E(record.id) + '"' + (kind === mode ? ' checked' : '') + (off ? ' disabled' : '') + '><span><b>' + name + '</b><small>' + E(hint) + '</small></span></label>';
        return '<fieldset class="route-map-kind' + (kind && !note ? ' ok' : '') + '" data-map-kind-of="' + E(record.id) + '"><legend>' + (kind ? '✓ ' : '') + tr('Kartes veids', 'Map') + '</legend><div class="mode-pick">' +
            card('paper', tr('Fiziska karte', 'Paper map'), tr('Dalībnieks strādā ar izdrukātu karti.', 'The participant works with a printed map.')) +
            card('digital', tr('Interaktīva karte', 'Interactive map'), blocked || tr('Karte ar instrumentiem atveras blakus kartītei.', 'The map with instruments opens beside the card.'), !!blocked && kind !== 'digital') + '</div>' +
            '<small class="muted">' + (kind ? tr('Līdz publicēšanai izvēli var mainīt. Tā nav atkarīga no izpildes veida.', 'It can be changed until the task is published. It does not depend on the execution mode.')
                : tr('Izvēlies kartes veidu. Tikai tad uzdevumu var publicēt. Izvēle nav atkarīga no izpildes veida.', 'Choose the map. Only then can the task be published. It does not depend on the execution mode.')) + '</small>' + note + '</fieldset>';
    }
    function setKind(record, mode) {
        const map = mapOf(record);
        if (mode === 'digital' && obstacle(record, map)) return false;
        // The earlier digital settings stay with the card, so switching back does not lose them.
        record.mapUse = mode === 'digital' ? { ...(record.mapUse?.tools ? record.mapUse : fresh(map)), mode } : { ...record.mapUse, mode: 'paper' };
        return true;
    }
    // The first choice also fills what is still open: a card's choice its waiting groups, a group's choice the card for the next groups.
    function chooseKind(record, mode) {
        if (!waits(record) || !setKind(record, mode)) return;
        const related = record.cardId ? [workspace.tasks[record.cardId]] : Object.values(workspace.tasks).filter(r => r.cardId === record.id);
        for (const other of related) if (waits(other) && !toolMapKind(other) && other.mapLink.publishedMapId === record.mapLink.publishedMapId) other.mapUse = cp(record.mapUse);
    }
    // «Sākt» without a chosen map: nothing starts, the choice is shown instead.
    window.toolAskMapKind = record => {
        notice = tr('Vispirms izvēlies kartes veidu: fiziska vai interaktīva karte. Tad spied «Sākt» vēlreiz.', 'First choose the map: paper or interactive. Then press Start again.'); noticeTone = 'warn';
        page = 'qr'; render();
        const box = document.querySelector('[data-map-kind-of="' + CSS.escape(record.id) + '"]');
        box?.scrollIntoView({ block: 'center' }); box?.querySelector('input:not(:disabled)')?.focus({ preventScroll: true });
    };
    function section() {
        const record = activeRecord(), map = mapOf(record), kind = toolMapKind(record), digital = kind === 'digital', blocked = obstacle(record, map), off = locked();
        const use = digital && map ? settled(record.mapUse, map) : null;
        const choice = (mode, label, hint, disabled) => '<label class="check" style="padding:7px 0"><input type="radio" name="mapMode" data-map-use="mode:' + mode + '"' + (mode === kind ? ' checked' : '') + (disabled ? ' disabled' : '') + '><span>' + label + '<small class="hint" style="display:block">' + E(hint) + '</small></span></label>';
        return '<section class="card" id="mapChoice"><h2>' + tr('Karte dalībniekam', 'Map for the participant') + '</h2><fieldset class="session-settings"' + (off ? ' disabled' : '') + '>' + (kind ? '' : '<p class="route-map-warn">' + tr('Kartes veids vēl nav izvēlēts. Bez tā uzdevumu nevar publicēt.', 'The map is not chosen yet. The task cannot be published without it.') + '</p>') +
            choice('paper', tr('Fiziska karte', 'Paper map'), tr('Dalībnieks strādā ar izdrukātu karti un savā ierīcē aizpilda tikai kartīti.', 'The participant works with a printed map and fills in only the card on the device.')) +
            choice('digital', tr('Interaktīva digitālā karte', 'Interactive digital map'), blocked || tr('Karte ar instrumentiem atveras blakus kartītei. Dalībnieks mēra pats, atbildes netiek rādītas.', 'The map with instruments opens beside the card. The participant measures; no answers are shown.'), !!blocked && !digital) +
            (digital && !blocked ? '<div class="grid3 mt"><div><h3>' + tr('Instrumenti', 'Instruments') + '</h3>' + checks('tools', TOOLS, id => use.tools.includes(id)) + readerBox(use) +
                '</div><div><h3>' + tr('Kartes vadība', 'Map controls') + '</h3>' + checks('controls', CONTROLS, key => use.controls[key], key => key === 'grid' && !use.show.grid || key === 'layers' && map.snapshot.source.kind !== 'online') + (map.snapshot.source.georef === 'none' ? '' : northBox(use)) +
                '</div><div><h3>' + tr('Kartē rādīt', 'Show on the map') + '</h3>' + checks('show', SHOW, key => use.show[key], key => key === 'names' && !use.show.points || key === 'route' && !use.show.points && !use.show.route || key === 'grid' && map.snapshot.grid.type === 'none') + '</div></div>' + gridNote(record, map) + warnings(use, map) : '') +
            '</fieldset>' + (off ? '<p class="hint">' + tr('Uzdevums jau ir publicēts, tāpēc kartes izvēli mainīt vairs nevar. Izveido kopiju vai jaunu grupas nodarbību.', 'The task is already published, so the map choice cannot be changed. Make a copy or a new group session.') + '</p>' : '') + '</section>';
    }
    function change(target) {
        const [group, key] = target.dataset.mapUse.split(':'), record = activeRecord(), map = mapOf(record);
        if (locked()) return;
        if (group === 'mode') {
            if (key === 'digital' && obstacle(record, map)) return;
            if (waits(record)) chooseKind(record, key); else setKind(record, key);
        } else if (record.mapUse?.mode === 'digital') {
            if (!map) return;
            const use = record.mapUse = settled(cp(record.mapUse), map);
            if (group === 'tools') use.tools = TOOLS.map(([id]) => id).filter(id => id === key ? target.checked : use.tools.includes(id));
            else if (group === 'reader') changeReader(use, key, target);
            else if (group === 'north') { if (target.value) use.north = target.value; else delete use.north; }
            else use[group][key] = target.checked;
            // The line goes through every point, so hidden points with a visible line would give their places away.
            if (group === 'show' && key === 'points' && !target.checked) use.show.route = false;
        } else return;
        saveWorkspace();
        const name = target.dataset.mapUse;
        document.getElementById('mapChoice').outerHTML = section();
        const same = [...document.querySelectorAll('[data-map-use="' + name + '"]')];
        (same.find(el => el.name === 'mapReaderScale' && el.value === target.value) || same[0])?.focus({ preventScroll: true });
    }
    function paint() {
        if (standalone || previewMode || presentWin) return;
        const record = activeRecord();
        const main = document.getElementById('main');
        if (record?.mapLink && ['editor', 'settings', 'qr'].includes(page) && !presentMode && !main.querySelector('.map-links')) {
            const links = routeSuite.mapLinks(record.mapLink, { en: uiLanguage === 'en', open: page !== 'qr' });
            if (links) main.querySelector('section.card')?.insertAdjacentHTML('beforebegin', '<section class="card no-present no-print" id="mapLinks">' + links + '</section>');
        }
        // A card that is published by itself has no group row; its choice stands above the groups.
        if (page === 'qr' && waits(record) && !main.querySelector('[data-map-kind-of]')) [...main.querySelectorAll('section.card')].find(s => s.id !== 'mapLinks')?.insertAdjacentHTML('beforebegin', '<section class="card no-present no-print">' + kindChoice(record) + '</section>');
        if (!record || document.getElementById('mapChoice') || document.getElementById('mapChoiceNote')) return;
        if (page === 'settings') {
            const tools = main.querySelector('[data-cfg=allowCalculator]')?.closest('section');
            tools?.insertAdjacentHTML('beforebegin', section());
        } else if (page === 'editor' && record.mapLink) {
            const kind = toolMapKind(record);
            main.querySelector('section.card')?.insertAdjacentHTML('beforebegin', '<p class="hint row" id="mapChoiceNote"><span>' + tr('Karte dalībniekam', 'Map for the participant') + ': <b>' + (kind === 'digital' ? tr('interaktīva digitālā karte', 'interactive digital map') : kind ? tr('fiziska karte', 'paper map') : tr('nav izvēlēta', 'not chosen')) + '</b></span>' + btn(kind ? tr('Mainīt', 'Change') : tr('Izvēlēties', 'Choose'), 'page', 'settings', 'sm ghost') + '</p>');
        }
    }
    const baseRow = groupRow;
    groupRow = record => {
        const html = baseRow(record);
        return !standalone && !previewMode && waits(record) && groupPhase(record) === 'draft' ? html.replace(/<form class="grp-time/, form => kindChoice(record) + form) : html;
    };
    document.addEventListener('change', event => {
        if (event.target.dataset?.mapUse) return change(event.target);
        const id = event.target.dataset?.mapKind;
        if (!id || !workspace.tasks[id]) return;
        chooseKind(workspace.tasks[id], event.target.value);
        saveWorkspace(); render();
        document.querySelector('[data-map-kind="' + CSS.escape(id) + '"]:checked')?.focus({ preventScroll: true });
    });
    document.addEventListener('click', event => {
        const record = workspace.tasks?.[event.target.closest?.('[data-map-grid-on]')?.dataset.mapGridOn], map = record && mapOf(record);
        if (!map || preparePublished(record) || record.mapUse?.mode !== 'digital') return;
        record.mapUse = settled(cp(record.mapUse), map); record.mapUse.show.grid = true;
        saveWorkspace(); render();
        document.querySelector(page === 'qr' ? '[data-map-kind="' + CSS.escape(record.id) + '"]:checked' : '[data-map-use="show:grid"]')?.focus({ preventScroll: true });
    });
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
