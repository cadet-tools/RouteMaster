// Distances izpilde dalībnieka telefonā: glabāšana, gatavība, kodi, atzīmes, GPS, karte un nodošana. Viena realizācija abām dalībnieka lapām:
// RouteGo (`apps/go/run/run.js`) un RoutePlay (`apps/play/play.js`). Lapa zīmē skatus; atzīmju, laika un GPS noteikumi ir `model.js`.
//   routemaster:routego:v1:run:<uzdevums>    { v, task, run, ready, done: [iepriekšējie mēģinājumi], ui: 'play', n: cik reižu rakstīts }
// Tas pats ieraksts ir arī IndexedDB `route-go-run`: localStorage pārlūks diskā raksta ar aizturi, un pēdējā atzīme pazustu, ja telefons izslēdzas.
// Glabātuve abām lapām ir viena, tāpēc vienu mēģinājumu nevar iesākt divreiz un tas nerada divus rezultātus.
function routeGoSession({ app, base, submitBase, say, draw, goTo, placeSign = () => false, placing = () => null }) {
    const { h, t, en, button, ask } = routeGoUI, model = routeGoModel, PREFIX = 'routemaster:routego:v1:';
    const explain = e => e?.code ? model.explain(e, en()) === model.explain({ code: 'invalid' }, en()) && e.code !== 'invalid' ? e.message : model.explain(e, en()) : e?.message || String(e);
    const words = pair => t(...pair);
    let current = null, message = null, view = null, camera = null, watch = null, fix = null, gpsError = '', wake = null, mapState = null, gear = null, offline = null, dwell = null, asking = false, marks = null;

    // ---- Glabāšana. Atzīmi ieraksta tūlīt; ja ierīce to nepieņem, dalībnieks to uzzina uzreiz.
    // Ja telefonā nav vietas, gājiens un izvietošana paliek atmiņā (`held`): lapas lasa to, nevis veco ierakstu, un saglabā, tiklīdz vieta atbrīvojas.
    const held = new Map(), sealed = (key, x) => key.startsWith('run:') ? { ...x, task: model.seal(x.task) } : x;
    const read = key => { if (held.has(key)) return held.get(key); try { return JSON.parse(localStorage.getItem(PREFIX + key) || 'null'); } catch { return null; } };
    const KEPT = /^(run|place):/;
    function write(key, value) {
        if (KEPT.test(key)) { value.n = (value.n || 0) + 1; mirror(key, JSON.stringify(sealed(key, value))); }
        try { localStorage.setItem(PREFIX + key, JSON.stringify(sealed(key, value))); held.delete(key); return true; }
        catch {
            if (KEPT.test(key)) held.set(key, value);
            say(t('Telefonā nepietiek vietas, tāpēc dati nav saglabāti. Atbrīvojiet vietu un neaizveriet šo lapu.', 'There is not enough space on the phone, so the data was not saved. Free some space and do not close this page.'), true); return false;
        }
    }
    const keep = (x = current) => write('run:' + x.task.id, x);
    const COPY = 'route-go-run';
    async function copies(mode, work) {
        const db = await new Promise((done, bad) => { const q = indexedDB.open(COPY, 1); q.onupgradeneeded = () => q.result.createObjectStore('runs'); q.onsuccess = () => done(q.result); q.onerror = q.onblocked = () => bad(q.error); });
        db.onversionchange = () => db.close();
        try { return await new Promise((done, bad) => { const tx = db.transaction('runs', mode, { durability: 'strict' }), q = work(tx.objectStore('runs')); tx.oncomplete = () => done(q?.result); tx.onerror = tx.onabort = () => bad(tx.error); }); } finally { db.close(); }
    }
    // Kopijas raksta pēc kārtas. Ja pārlūks tās nepieņem (piemēram, privātais logs), paliek parastā glabāšana.
    let copying = Promise.resolve();
    const mirror = (key, text) => { copying = copying.then(() => copies('readwrite', s => s.put(text, key))).catch(() => {}); };
    /** Atverot lapu: ja kopijā ir jaunāks ieraksts nekā parastajā glabātuvē, turpina no tā. */
    async function restore() {
        const found = [];
        const reading = copies('readonly', s => { const q = s.openCursor(); q.onsuccess = () => { const c = q.result; if (c) { found.push([c.key, c.value]); c.continue(); } }; return null; }).then(() => found, () => []);
        for (const [key, text] of await Promise.race([reading, new Promise(done => setTimeout(done, 3000, []))])) try {
            const value = JSON.parse(text), saved = read(key);
            if (!KEPT.test(key) || saved && !((saved.n || 0) < value.n)) continue;
            try { localStorage.setItem(PREFIX + key, text); } catch { held.set(key, value); }
        } catch { }
    }
    /** Cita cilne var būt tikusi tālāk, bet pārlūks šai to nav pateicis (apturēta cilne, atgriešanās ar «Atpakaļ»): turpina no jaunākā ieraksta. */
    function sync() {
        if (!current || held.has('run:' + current.task.id)) return current;
        const saved = read('run:' + current.task.id);
        return (saved?.n || 0) > (current.n || 0) ? current = open(current.task.id) : current;
    }
    const latest = id => current?.task.id === id ? sync() : open(id);
    /** Saglabā visu, kam iepriekš nepietika vietas. */
    function retry() {
        if (!held.size) return true;
        if (![...held].map(([key, value]) => write(key, value)).every(Boolean)) return false;
        message = ['ok', t('Saglabāts telefonā.', 'Saved on the phone.')]; say(''); draw(); return true;
    }
    function open(id) {
        const saved = read('run:' + id);
        if (!saved) return null;
        model.checkTask(saved.task);
        if (app === 'play' && saved.ui !== 'play') { saved.ui = 'play'; keep(saved); }
        return saved;
    }
    const all = kind => [...new Set([...Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).map(k => k.slice(PREFIX.length)), ...held.keys()])].filter(k => k.startsWith(kind + ':')).map(read).filter(Boolean);
    navigator.storage?.persist?.().catch?.(() => {});

    // ---- Karte
    const engineReady = () => typeof mapEngine !== 'undefined';
    let engineLoading = null;
    const loadEngine = () => engineReady() ? Promise.resolve() : engineLoading ||= new Promise((done, bad) => {
        const s = h('script', { src: routeGoKit.engine }); s.onload = done; s.onerror = () => { engineLoading = null; s.remove(); bad(Error(t('Karti neizdevās ielādēt. Pārbaudiet savienojumu un mēģiniet vēlreiz.', 'The map could not be loaded. Check the connection and try again.'))); };
        document.head.append(s);
    });
    async function getMap(task, file) {
        if (!file) return routeTaskMap.load(task);
        // `accept` karti atdod arī tad, ja to neizdevās saglabāt; distancei tā vajadzīga arī pēc lapas pārlādes, tāpēc pārbauda ierakstu.
        const map = await routeTaskMap.accept(task, file);
        try { await routeTaskMap.load(task); } catch (e) { throw e.code === 'missing' ? Error(t('Karti neizdevās saglabāt, jo telefonā nepietiek vietas. Atbrīvojiet vietu un mēģiniet vēlreiz.', 'The map was not saved because the phone is out of space. Free some space and try again.')) : e; }
        return map;
    }
    const noMap = e => e.code === 'missing' ? t('Kartes nav šajā telefonā. Izvēlieties kartes failu, ko nosūtīja vadītājs.', 'The map is not on this phone. Choose the map file from your instructor.') : t('Karti neizdevās atvērt. Pasakiet vadītājam.', 'The map could not be opened. Tell your instructor.');
    const mapError = async task => { if (task.mp) try { await getMap(task); } catch (e) { return e.code === 'missing' ? t('Vispirms izvēlieties kartes failu, ko nosūtīja vadītājs. Tad atzīmējiet startu vēlreiz.', 'First choose the map file from your instructor. Then mark the start again.') : noMap(e); } return ''; };
    // Karte pazudusi distances laikā (piemēram, pārlūks to izdzēsis): failu var izvēlēties turpat. `more` ir lapas papildu ceļš, piemēram, lejupielāde.
    function mapLost(task, e, more) {
        const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { try { await getMap(task, file.files[0]); offline = null; draw(); } catch (e) { say(explain(e), true); } } });
        return h('div', { class: 'go-lost' }, h('p', {}, noMap(e)), more, button(t('Izvēlēties kartes failu', 'Choose the map file'), () => file.click(), 'primary', { 'data-run': 'maplost' }), file);
    }
    // Kartes fails no saites starta kodā (`map-link.js`). `progress` saņem tekstu; pareizību pārbauda tas pats `routeTaskMap.accept`.
    const linked = () => current?.link && typeof routeGoMapLink !== 'undefined' ? routeGoMapLink.unpack(current.link) : null;
    async function fetchMap(progress = () => {}) {
        const { task } = current, mb = n => (n / 1e6).toFixed(1);
        try {
            const file = await routeGoMapLink.download(linked(), (n, total) => progress(t('Lejupielādē: ', 'Downloading: ') + mb(n) + (total ? t(' no ', ' of ') + mb(total) : '') + ' MB'));
            await getMap(task, file); offline = null; say(t('Karte ir telefonā.', 'The map is on the phone.')); return true;
        } catch (e) { say(typeof routeGoMapLink !== 'undefined' && routeGoMapLink.explain(e, en()) || explain(e), true); return false; }
    }
    const closeMap = () => { gear?.destroy?.(); gear = null; view?.destroy?.(); view = null; };
    // Atļautie instrumenti (`mp.t`): nosaukumu, zīmi, izskatu un novietojumus dod dzinējs. Instrumentu, ko vadītājs nav ieslēdzis, te nav. Nolasījumu dara pats dalībnieks.
    const LOOKS = 'instrument-look';
    const toolList = tools => { const all = mapEngine.instrumentRegistry || mapEngine.instruments.map(id => ({ id, name: { lv: id, en: id }, icon: '' })); return all.filter(x => tools.includes(x.id)); };
    // Dzinēja ikonas ir tikai SVG no paša dzinēja.
    const glyph = svg => { const span = h('span', { class: 'go-glyph' }); span.innerHTML = svg; return span; };
    // Kurš noteicējs der: vadītāja noteikts (`mp.r`) vai pats pēc uzdevuma mēroga un režģa. Izvēlētu noteicēju nelabo: ar nepareizu arī nolasījums ir nepareizs.
    function readerOf(task, project, kept) {
        const { scales } = mapEngine, rule = task.mp.r, { grid, source } = project, sim = grid.simulation;
        if (!scales) return null;
        if (rule) return scales.readerForScale(rule.m === 'fixed' ? rule.a[0] : rule.m === 'list' && !rule.a.includes(kept.reader) ? null : kept.reader) || null;
        return source.georef === 'none' ? null : scales.screenReader({ scale: task.mp.s || 25000, stepM: grid.type === 'none' ? 0 : Math.round(grid.stepM * (sim ? sim.scale / sim.realScale : 1) * 1e6) / 1e6 });
    }
    function toolBar(bar, task, project, kept) {
        const list = toolList(task.mp.t), rule = task.mp.r, ratio = n => '1 : ' + n.toLocaleString(en() ? 'en-GB' : 'lv-LV'), looks = read(LOOKS) || {};
        const setReader = () => { if (list.some(x => x.id === 'coordinateScale')) gear.setReader?.(readerOf(task, project, kept)); }, waits = () => !!rule && !readerOf(task, project, kept);
        let panel = null, panelOf = '';
        const closeLook = () => { panel?.destroy(); panel = null; panelOf = ''; };
        const paint = () => {
            const open = list.filter(x => gear.isVisible(x.id)), reader = open.some(x => x.id === 'coordinateScale') && mapEngine.coordinateMethods, look = open.filter(x => mapEngine.createLookPanel && mapEngine.lookIds.includes(x.id));
            if (panelOf && !look.some(x => x.id === panelOf)) closeLook();
            const choose = value => { const n = rule.m === 'manual' ? +String(value).replace(/^\s*1\s*:/, '').replace(/[\s.]/g, '') : +value; if (!model.isScale(n)) { say(t('Ierakstiet mērogu kā veselu skaitli, piemēram, 25000.', 'Enter the scale as a whole number, such as 25000.'), true); return; } kept.reader = n; setReader(); keepTools(); };
            bar.replaceChildren(...[...list.map(x => button([glyph(x.icon), t(x.name.lv, x.name.en)], () => {
                if (x.id === 'coordinateScale' && waits()) { say(t('Vispirms izvēlieties koordinātu noteicēja mērogu.', 'First choose the scale of the coordinate reader.')); bar.querySelector('[data-tool=reader]')?.focus(); return; }
                gear[gear.isVisible(x.id) ? 'hide' : 'show'](x.id); keepTools();
            }, '', { 'aria-pressed': String(gear.isVisible(x.id)), 'data-tool': x.id })),
                list.some(x => x.id === 'coordinateScale') && (rule?.m === 'list' ? h('select', { 'aria-label': t('Noteicēja mērogs', 'Reader scale'), 'data-tool': 'reader', onchange: e => choose(e.target.value) }, h('option', { value: '', disabled: true, selected: !kept.reader }, t('Noteicēja mērogs…', 'Reader scale…')), rule.a.map(n => h('option', { value: n, selected: kept.reader === n }, ratio(n))))
                    : rule?.m === 'manual' ? h('input', { type: 'text', inputmode: 'numeric', maxlength: 12, value: kept.reader ? '1:' + kept.reader : '', placeholder: t('Noteicēja mērogs 1:', 'Reader scale 1:'), 'aria-label': t('Noteicēja mērogs', 'Reader scale'), 'data-tool': 'reader', onchange: e => choose(e.target.value) }) : rule?.m === 'fixed' && h('span', { class: 'chip', 'data-tool': 'reader' }, t('Noteicējs ', 'Reader ') + ratio(rule.a[0]))),
                reader && h('select', { 'aria-label': t('Koordinātu noteicēja novietojums', 'Position of the coordinate reader'), 'data-tool': 'method', onchange: e => { gear.setMethod('coordinateScale', e.target.value || null); keepTools(); } }, h('option', { value: '' }, t('Griezt brīvi', 'Turn freely')), reader.map(m => h('option', { value: m.id, selected: gear.method('coordinateScale') === m.id }, (en() && m.en || m).title))),
                ...look.map(x => button(t('Izskats: ', 'Look: ') + t(x.name.lv, x.name.en).toLowerCase(), () => { if (panelOf === x.id) closeLook(); else { closeLook(); panel = mapEngine.createLookPanel(gear, x.id, { lang: en() ? 'en' : 'lv' }); panelOf = x.id; } paint(); }, 'ghost sm', { 'aria-expanded': String(panelOf === x.id), 'data-look': x.id })),
                panel && h('div', { class: 'go-look' }, panel.element)].filter(Boolean));
        };
        const keepTools = () => { kept.tools = gear.getState(); paint(); };
        setReader(); for (const x of list) if (looks[x.id] && gear.setLook) try { gear.setLook(x.id, looks[x.id]); } catch { }
        if (kept.tools) try { gear.setState(kept.tools); } catch { kept.tools = null; }
        if (waits()) gear.hide('coordinateScale');
        // Izskats ir dalībnieka paša izvēle šajā telefonā, vienāda visām distancēm; vadītāja atļaujas tas nemaina.
        gear.on('change', ({ id } = {}) => {
            kept.tools = gear.getState();
            if (id && gear.look && mapEngine.lookIds?.includes(id)) { const now = gear.look(id); if (JSON.stringify(looks[id] || null) !== JSON.stringify(now)) { looks[id] = now; write(LOOKS, looks); } }
        });
        paint();
    }
    async function showMap(box, task, { bar = null, focus = '', lost = () => null } = {}) {
        let found; try { found = await getMap(task); } catch (e) { if (box.isConnected) box.replaceChildren(mapLost(task, e, lost())); return; }
        try {
            const { data, image } = found;
            await loadEngine();
            if (!box.isConnected) return;
            closeMap();
            // Atzīme pārzīmē lapu; karte un instrumenti paliek tur, kur dalībnieks tos nolika.
            const kept = !bar ? {} : mapState?.task === task.id ? mapState : mapState = { task: task.id, view: null, tools: null, reader: null };
            const project = routeMapParticipant.toProject(data); if (kept.view) project.view = kept.view;
            view = mapEngine.createMap(box, { project, readOnly: true, assets: image ? { [data.image.assetId]: image } : {}, ...routeMapParticipant.marks(), lang: en() ? 'en' : 'lv', ...(task.r?.north && { north: task.r.north }), ...(data.online && { bounds: data.online.bounds }) });
            if (bar) view.on('viewChanged', e => { kept.view = e.view; });
            if (bar && toolList(task.mp.t).length) { gear = mapEngine.createInstruments(view, { allowed: toolList(task.mp.t).map(x => x.id), scale: task.mp.s || 25000, compassStart: { dialDeg: 0, size: 'panel' } }); toolBar(bar, task, project, kept); }
            marks = bar && task.mp.i ? project : null; paintMarks();
            if (focus) { const p = project.points.find(x => x.name === focus); if (p) view.showPoint(p.id); }
            showSpot();
        } catch (e) { if (box.isConnected) box.replaceChildren(h('p', { class: 'muted' }, explain(e))); }
    }
    // Apmeklētie un nākamais punkts kartē, ja vadītājs to atļāvis: `mp.i` pasaka, kurš kartes punkts ir kurš distances punkts.
    function paintMarks() {
        if (!marks || !view || !current?.run) return;
        const { task, run } = current, next = run.status === 'running' ? model.nextIndex(task, run) : 0, seen = new Set(run.visits.map(v => v.stopId)), look = marks.look ? { ...marks.look, points: { ...marks.look.points } } : { base: null, points: {}, symbols: [] };
        const paint = (point, color, more) => { const at = task.mp.i[point]; if (at >= 0) look.points['p-' + (at + 1)] = { color: null, labelColor: null, labelOutline: null, sizeMm: null, lineMm: null, ...look.points['p-' + (at + 1)], color, labelColor: color, ...more }; };
        if (task.r.showVisited) task.p.forEach((p, i) => { const mine = task.s.filter(s => s[1] === i); if (mine.length && mine.every(s => seen.has(s[0]))) paint(i, '#1f7a3f'); });
        if (task.r.showNext && next >= 0) paint(task.s[next][1], '#c2185b', { sizeMm: 9, lineMm: 1.2 });
        if (!Object.keys(look.points).length && !marks.look) return;
        try { view.update({ project: { ...marks, v: Math.max(2, marks.v), look } }); } catch (e) { console.warn(e.message); }
    }
    // Karte: visa distance, nākamais punkts vai paša vieta. Dod tikai to, ko vadītājs ļauj redzēt.
    const mapNow = () => ({ view, marks, next: current?.run?.status === 'running' ? model.nextIndex(current.task, current.run) : 0 });
    function showNextPoint() { const { next } = mapNow(), at = next >= 0 ? current.task.mp?.i?.[current.task.s[next][1]] : -1; if (view && at >= 0) view.showPoint('p-' + (at + 1)); }
    const showSpot = () => { if (view && fix && current?.task.r.showPosition) try { view.update({ track: { line: [], spot: [fix.lat, fix.lng] } }); } catch { } };

    // ---- Gatavība darbam bez interneta: pasaka tikai to, kas tiešām ir ierīcē.
    async function worker(ask) {
        if (!('serviceWorker' in navigator)) return false;
        try {
            await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
            const reg = await Promise.race([navigator.serviceWorker.ready, new Promise(done => setTimeout(done, 20000))]);
            if (!reg?.active) return false;
            return await new Promise(done => { const line = new MessageChannel(); line.port1.onmessage = e => done(e.data === true); setTimeout(() => done(false), 60000); reg.active.postMessage(ask, [line.port2]); });
        } catch { return false; }
    }
    const needsEngine = task => !!(task.mp || task.r.sensorCompass || task.r.calc?.includes('place'));
    // Vieta visam gājienam: līdz 200 notikumiem, atzīmes, atbildes un šifrēts rezultāts.
    const ROOM = 40000;
    async function check(task) {
        const out = { app: await worker(needsEngine(task) ? 'route-go:engine' : 'route-go:check'), store: false, map: 'none' };
        try { localStorage.setItem(PREFIX + 'test', '1'.repeat(ROOM)); out.store = localStorage.getItem(PREFIX + 'test')?.length === ROOM; } catch { }
        localStorage.removeItem(PREFIX + 'test');
        if (task.mp) try { const { data } = await getMap(task); out.map = data.online ? 'online' : 'ready'; } catch (e) { out.map = e.code === 'missing' ? 'missing' : 'bad'; }
        // Pārlūks programmu bezsaistei neglabā (privātais logs, citas lietotnes iebūvētais pārlūks): karti un kompasu ielādē uzreiz, lai atvērtā lapā tie strādā arī bez interneta.
        if (!out.app && needsEngine(task)) try { await loadEngine(); } catch { if (out.map === 'ready' || out.map === 'online') out.map = 'engine'; }
        return out;
    }

    // ---- Kodi un atzīmes
    const kitError = () => t('Kods nav atpazīts. Skenējiet distances kodu, ko iedeva vadītājs.', 'The code was not recognised. Scan the course code from your instructor.');
    // No koda paņem tikai saturu; svešu adresi nekad neatver.
    async function take(value) {
        value = String(value || '').trim();
        const sign = model.readSign(value);
        if (sign) return takeSign(sign);
        const task = /(?:^|#)go=1&task=([\w-]{20,60000})(?:&map=([\w-]{40,3000}))?$/.exec(value), place = /(?:^|#)go=1&place=([\w-]{20,60000})$/.exec(value)?.[1], code = /(?:^|#)code=([A-HJ-NP-Z2-9]{5})$/.exec(value)?.[1] || (/^[A-HJ-NP-Z2-9]{5}$/.test(model.cleanCode(value)) ? model.cleanCode(value) : '');
        if (task) return receive(await routeGoKit.unpackObj(task[1]), task[0], task[2]);
        if (place) return placing(await routeGoKit.unpackObj(place));
        if (code) {
            const text = await routeShortcode.provider.get(code);
            if (!/#go=1&(task|place)=/.test(text || '')) throw Error(t('Starta kods nav atrasts vai tā derīgums ir beidzies. Palūdziet vadītājam jaunu.', 'The start code was not found or has expired. Ask your instructor for a new one.'));
            return take(text);
        }
        throw Error(kitError());
    }
    function receive(task, hash, link) {
        model.checkTask(task);
        const saved = read('run:' + task.id);
        if (app === 'go' && (task.v > 1 || saved?.ui === 'play' || link) && routeGoKit.play) return leave(hash);
        current = open(task.id) || { v: 1, task, run: null, done: [], ...(app === 'play' && { ui: 'play' }) };
        if (link) current.link = link;
        offline = null; keep(); goTo('run/' + task.id);
    }
    // Distance, ko izpilda RoutePlay, arī no RouteGo adreses (drukāta zīme, vecs starta kods) turpinās tur.
    const leave = hash => location.replace(routeGoKit.play + '#' + hash.replace(/^#/, ''));
    async function takeSign({ courseId, token }) {
        if (await placeSign(courseId, token, true)) return;
        const runs = all('run').filter(x => x.task.cid === courseId), found = current?.task.cid === courseId ? current : runs.find(x => x.run?.status === 'running') || runs.find(x => x.run?.status === 'ready') || runs[0];
        if (!found) {
            if (await placeSign(courseId, token, false)) return;
            throw Error(t('Šī zīme ir no distances, kas šajā telefonā nav atvērta. Vispirms noskenējiet starta kodu, ko iedeva vadītājs.', 'This sign belongs to a course that is not open on this phone. First scan the start code from your instructor.'));
        }
        if (app === 'go' && found.ui === 'play' && routeGoKit.play) return leave('kp=' + courseId + '.' + token);
        current = open(found.task.id);
        history.replaceState(null, '', '#run/' + current.task.id); // Citādi pārzīmēšana šajā brīdī atvērtu sākumlapu.
        await register({ token }, 'qr', token);
        goTo('run/' + current.task.id);
    }
    const dateTime = at => new Intl.DateTimeFormat(en() ? 'en-GB' : 'lv-LV', { dateStyle: 'medium', timeStyle: 'short' }).format(at);
    const NAME = i => i < 0 ? '' : model.stopName(current.task, i);
    // Divi pieskārieni pēc kārtas ir viena atzīme, kamēr pirmo vēl apstrādā.
    const doing = new Set();
    async function register(key, method, proof, extra = {}) {
        const mark = method + JSON.stringify(key);
        if (doing.has(mark)) return false;
        doing.add(mark);
        try { return await registerOne(key, method, proof, extra); } finally { doing.delete(mark); }
    }
    async function registerOne(key, method, proof, extra) {
        // Kamēr kodu pārbauda, lapa var pārzīmēties un `current` nomainīties, tāpēc skrējienu paņem tikai pēc tam.
        const { id } = current.task, point = key.point ?? await model.pointOf(current.task, key);
        // Karte vajadzīga jebkuram starta veidam: pogai, zīmei, kodam un GPS.
        const mapless = current?.task.id === id && current.run?.status === 'ready' && point >= 0 && await mapError(current.task);
        current = latest(id);
        const { task, run } = current;
        if (!run) { message = ['warn', t('Vispirms ievadiet vārdu un sagatavojieties startam.', 'First enter your name and get ready for the start.')]; return false; }
        if (point < 0) {
            if (run.status === 'running') { model.log(run, Date.now(), 'unknown'); keep(); }
            message = ['bad', t('Šis kods nav no Jūsu distances. Atzīme nav pievienota.', 'This code is not from your course. No mark was added.')]; return false;
        }
        if (mapless && run.status === 'ready') { message = ['warn', mapless]; signal('bad'); return false; }
        const due = model.nextIndex(task, run), out = model.mark(task, run, point, { method, proof, now: Date.now(), ...extra });
        if (out.code === 'early') {
            const left = model.missing(task, run).length;
            ask({ title: t('Beigt distanci?', 'Finish the course?'), text: t('Vēl nav apmeklēti kontrolpunkti: ', 'Controls not visited yet: ') + left + '. ' + t('Pēc finiša tos vairs nevar pievienot.', 'They cannot be added after the finish.'), ok: t('Beigt', 'Finish'), cancel: t('Turpināt distanci', 'Continue the course'), run: async () => { await register(key, method, proof, { ...extra, confirmed: true }); await draw(); } });
            return false;
        }
        if (run.status === 'done') { run.closed = Date.now(); if (app === 'play') await timeCheck(2500); }
        const saved = keep();
        if (!saved) say(''); // To pašu pasaka paliekošais brīdinājums ar pogu.
        message = { start: ['ok', t('Starts atzīmēts. Laiks iet.', 'Start marked. The clock is running.')], visit: ['ok', NAME(out.index) + ' ' + t('ir atzīmēts.', 'is marked.') + (due >= 0 && out.index !== due ? ' ' + t('Secība nav pareiza, tāpēc būs sods. Neapmeklēts palika ', 'The order is wrong, so there will be a penalty. Still to visit: ') + NAME(due) + '.' : '')], finish: ['ok', t('Finišs atzīmēts.', 'Finish marked.')],
            'not-started': ['warn', t('Distance vēl nav sākta. Vispirms atzīmējiet startu.', 'The course has not started yet. Mark the start first.')], over: ['warn', t('Distance jau ir pabeigta.', 'The course is already finished.')],
            'not-open': ['warn', t('Startēt varēs no ', 'You can start from ') + dateTime(task.r.openFrom) + '.'], closed: ['bad', t('Starta laiks beidzās ', 'The start time ended at ') + dateTime(task.r.openTo) + t('. Sazinieties ar vadītāju.', '. Contact your instructor.')],
            'no-code': ['warn', t('Šajā distancē rakstīto kodu nevar lietot.', 'Typed codes cannot be used on this course.')], required: ['warn', t('Finišēt varēs, kad būs apmeklēti visi vajadzīgie punkti. Trūkst ', 'You can finish when all required controls are visited. Missing: ') + NAME(out.index) + '.'],
            action: ['warn', t('Finišēt varēs, kad būs izpildīts obligātais uzdevums punktā ', 'You can finish when the mandatory task is done at ') + NAME(out.index) + '.'],
            duplicate: ['warn', t('Šis punkts jau ir atzīmēts. Otrreiz to nepieskaita.', 'This control is already marked. It is not counted twice.')],
            order: ['warn', t('Šis nav nākamais punkts. Tagad jāatrod ', 'This is not the next control. Now find ') + NAME(out.index) + '.'] }[out.code];
        signal(out.ok && saved ? 'ok' : 'bad'); dwell = null;
        if (out.code === 'start' && app === 'play') timeCheck();
        paintMarks();
        if (out.code === 'finish') { stopGps(); send(); }
        return out.ok;
    }
    // Skaņa un vibrācija pēc distances noteikumiem.
    let audio = null;
    function signal(kind) {
        const { r } = current.task;
        if (r.vibrate) try { navigator.vibrate?.({ ok: 80, bad: [60, 60, 60], near: 200 }[kind]); } catch { }
        if (!r.sound) return;
        try {
            audio ||= new AudioContext(); audio.resume?.();
            const tone = (hz, at, long) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = hz; g.gain.value = .25; o.connect(g).connect(audio.destination); o.start(audio.currentTime + at); o.stop(audio.currentTime + at + long); };
            if (kind === 'ok') { tone(880, 0, .12); tone(1320, .14, .18); } else if (kind === 'near') { tone(660, 0, .15); tone(660, .25, .15); } else tone(220, 0, .35);
        } catch { }
    }
    // Servera laiks no parastas atbildes galvenes: distances un vārda pieprasījumā nav. Bez interneta laiks paliek nepārbaudīts, un vadītājs to redz.
    async function timeCheck(wait = 8000) {
        const mine = current;
        if (!mine?.run || navigator.onLine === false) return;
        const { attempt } = mine.run;
        try {
            const from = Date.now(), r = await fetch(base, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(wait) }), to = Date.now(), at = Date.parse(r.headers.get('date'));
            const x = latest(mine.task.id);
            if (!Number.isFinite(at) || to - from > 4000 || x?.run?.attempt !== attempt || x.run.text) return;
            model.noteClock(x.run, to, (at + 500 - (from + to) / 2) / 1000); keep(x);
        } catch { }
    }
    async function scan(onValue) {
        const box = h('div', { class: 'go-camera' }), note = h('p', { role: 'status' }, t('Pavērsiet kameru pret QR kodu.', 'Point the camera at the QR code.')), stop = new AbortController();
        const typed = h('input', { type: 'file', accept: 'image/*', hidden: true });
        const dialog = h('dialog', { class: 'go-dialog go-scan', 'aria-label': t('Koda skenēšana', 'Scan a code'), onclose: () => { stop.abort(); camera = null; dialog.remove(); } }, h('h2', {}, t('Skenēt kodu', 'Scan a code')), box, note, typed, h('div', { class: 'row go-end' }, button(t('Aizvērt', 'Close'), () => dialog.close())));
        document.body.append(dialog); dialog.showModal(); camera = dialog;
        let busy = false;
        try {
            await routeGoKit.startScanner(box, async value => {
                if (busy) return; busy = true;
                try {
                    const part = routeGoKit.takeSplitPart(value);
                    if (part && !part.done) { note.textContent = part.bad ? kitError() : part.dup ? note.textContent : t('Daļa ', 'Part ') + part.got + t(' no ', ' of ') + part.n; return; }
                    await onValue(part ? part.value : value); dialog.close();
                } catch (e) { note.textContent = explain(e); } finally { busy = false; }
            }, { signal: stop.signal, onEnd: () => { note.textContent = t('Kamera tika pārtraukta. Aizveriet logu un mēģiniet vēlreiz.', 'The camera was interrupted. Close this window and try again.'); } });
        } catch (e) { note.textContent = explain(e) + ' ' + t('Varat lietot rakstīto kodu zem QR.', 'You can use the written code under the QR.'); }
    }
    function typeCode(onCode) {
        const input = h('input', { type: 'text', autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', maxlength: 9, class: 'go-code-input', 'aria-label': t('Kods no zīmes', 'Code on the sign') }), error = h('p', { class: 'field-err', role: 'alert' });
        const dialog = h('dialog', { class: 'go-dialog', onclose: () => dialog.remove() }, h('form', { onsubmit: async e => {
            e.preventDefault();
            const code = model.cleanCode(input.value);
            if (!/^[A-Z2-9]{6}$/.test(code)) { error.textContent = t('Kodā ir 6 burti un cipari.', 'The code has 6 letters and digits.'); return; }
            dialog.close(); await onCode(code);
        } }, h('h2', {}, t('Kods no zīmes', 'Code on the sign')), h('p', { class: 'muted' }, t('Ierakstiet kodu, kas uzdrukāts zem QR.', 'Type the code printed under the QR.')), input, error, h('div', { class: 'row go-end' }, button(t('Atcelt', 'Cancel'), () => dialog.close()), h('button', { type: 'submit', class: 'primary' }, t('Atzīmēt', 'Mark')))));
        document.body.append(dialog); dialog.showModal(); input.focus();
    }

    // ---- GPS: ieslēdzas tikai skrējiena laikā un tikai, ja vadītājs to izvēlējies. Ceļu neglabā.
    function startGps() {
        if (watch !== null) return;
        if (!navigator.geolocation) { gpsError = 'none'; return; }
        watch = navigator.geolocation.watchPosition(located, gpsFailed, { enableHighAccuracy: true, maximumAge: 3000, timeout: 30000 });
    }
    // Pēc liegtas piekļuves pārlūks mērīšanu pats neatsāk, tāpēc to sāk no jauna ar pogu vai tad, kad dalībnieks atgriežas no iestatījumiem.
    function gpsFailed(e) { gpsError = e.code === 1 ? 'denied' : 'lost'; if (e.code === 1) { if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; dwell = null; asking = false; } paintGps(); }
    function gpsAgain() { if (gpsError !== 'denied') return; gpsError = ''; startGps(); paintGps(); }
    function located(p) { asking = false; if (watch === null || ![p.coords.latitude, p.coords.longitude, p.coords.accuracy].every(Number.isFinite) || p.coords.accuracy < 0) return; fix = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy, at: Date.now() }; gpsError = ''; paintGps(); showSpot(); arriveByGps(); }
    // Stāvot uz vietas, telefons (īpaši Safari) jaunus mērījumus var vairs nesūtīt, un pēc 20 sekundēm poga pie KP pazustu, tāpēc tos palūdz pats.
    function askAgain() { if (watch === null || asking || !fix || Date.now() - fix.at < (dwell ? 2500 : 10000)) return; asking = true; navigator.geolocation.getCurrentPosition(located, () => { asking = false; }, { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }); }
    function stopGps() { if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; fix = null; dwell = null; asking = false; gpsError = ''; }
    const fresh = () => fix && Math.abs(Date.now() - fix.at) < 20000 ? fix : null;
    // Automātiska atzīme tikai tad, ja vadītājs to atļāvis; pats noteikums ir `model.arrive`. Poga paliek, ja dalībnieks negrib gaidīt.
    async function arriveByGps() {
        if (!current?.run || !fix) return;
        const out = model.arrive(current.task, current.run, fix, dwell, Date.now()); dwell = out.dwell;
        if (!out.hit) return;
        await register({ point: out.hit.point }, 'gps', '', { distance: out.hit.distance, accuracy: out.hit.accuracy, auto: true }); draw();
    }
    function paintGps() {
        askAgain();
        const box = document.getElementById('gps'); if (!box || !current?.run) return;
        const { task, run } = current, now = fresh(), near = now && model.near(task, run, now), next = run.status === 'running' ? model.nextIndex(task, run) : 0;
        const away = now && next >= 0 && task.p[task.s[next][1]].g ? Math.round(model.distance([now.lat, now.lng], task.p[task.s[next][1]].g)) : null;
        const state = JSON.stringify([gpsError, near?.code, near?.index, away, now && Math.round(now.accuracy), !!dwell]);
        if (box.dataset.state === state) return;
        if (near?.code === 'ok' && box.dataset.near !== String(near.index)) { box.dataset.near = near.index; signal('near'); } else if (near?.code !== 'ok') delete box.dataset.near;
        box.dataset.state = state;
        const other = task.r.codeOk ? t('Lietojiet rakstīto kodu uz zīmes.', 'Use the written code on the sign.') : t('Ja tas nepāriet, sazinieties ar vadītāju.', 'If this continues, contact your instructor.');
        const text = gpsError === 'denied' ? t('Telefons nedod piekļuvi vietai. Atļaujiet to pārlūka iestatījumos. ', 'The phone does not allow access to the location. Allow it in the browser settings. ') + other
            : gpsError === 'none' ? t('Šim pārlūkam GPS nav pieejams. ', 'GPS is not available in this browser. ') + other
            : !now ? t('Meklē GPS signālu. Izejiet atklātā vietā. ', 'Looking for GPS. Move to an open place. ') + (gpsError ? other : '')
            : near.code === 'weak' ? t('GPS signāls ir vājš: precizitāte ', 'GPS is weak: accuracy ') + Math.round(now.accuracy) + ' m, ' + t('vajag ', 'needed ') + task.r.accuracyM + t(' m vai labāku. Uzgaidiet atklātā vietā. ', ' m or better. Wait in an open place. ') + other
            : near.code === 'ok' ? t('Jūs esat pie punkta ', 'You are at ') + model.stopName(task, near.index) + ' (' + Math.round(near.distance) + ' m, ±' + Math.round(now.accuracy) + ' m). ' + (dwell ? t('Uzgaidiet dažas sekundes, atzīme pievienosies pati, vai nospiediet pogu.', 'Wait a few seconds and the mark is added automatically, or press the button.') : t('Apstipriniet atzīmi.', 'Confirm the mark.'))
            : (away !== null ? t('Līdz punktam ', 'Distance to ') + model.stopName(task, next) + ': ' + away + ' m' : t('Neviena neapmeklēta punkta tuvumā nav', 'No unvisited control nearby')) + ' (±' + Math.round(now.accuracy) + ' m).';
        box.className = 'notice ' + (near?.code === 'ok' ? 'ok' : near?.code === 'weak' || gpsError ? 'warn' : '');
        box.replaceChildren(h('p', {}, text), near?.code === 'ok' ? button(t('Atzīmēt ', 'Mark ') + model.stopName(task, near.index), async () => {
            // Vieta var būt mainījusies, kopš poga parādījās.
            const again = fresh() && model.near(task, run, fresh());
            if (again?.code !== 'ok') { paintGps(); return; }
            await register({ point: again.point }, 'gps', '', { distance: again.distance, accuracy: again.accuracy }); draw();
        }, 'primary lg', { 'data-run': 'gps' }) : gpsError === 'denied' ? button(t('Mēģināt vēlreiz', 'Try again'), gpsAgain, '', { 'data-run': 'gps-retry' }) : '');
    }

    // ---- Nodošana
    const submitText = async (data, ek) => submitBase + '#go=1&submit=' + await routeGoKit.encryptPacket(data, { ek });
    const attemptOf = (id, attempt) => { const x = latest(id), run = x && [x.run, ...x.done || []].find(r => r?.attempt === attempt); return run ? { x, run } : null; };
    // Šifrētais teksts mainās katru reizi, tāpēc to izveido vienreiz: atkārtots sūtījums serverim ir tas pats.
    async function packRun(id, attempt) {
        const { x, run } = attemptOf(id, attempt);
        if (run.text) return run.text;
        const text = await submitText(model.resultOf(x.task, run, Date.now()), x.task.ek), now = attemptOf(id, attempt);
        if (!now.run.text) { now.run.text = text; keep(now.x); }
        return now.run.text;
    }
    const packed = () => packRun(current.task.id, current.run.attempt);
    const itemId = async text => routeGoKit.b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))).slice(0, 32);
    // Kas vēl jānosūta: atvērtais rezultāts, iepriekšējie mēģinājumi un citas distances šajā telefonā, arī tad, ja lapa tobrīd bija aizvērta.
    const unsent = () => [current, ...all('run').filter(x => x.task?.id !== current?.task.id)].filter(x => x?.task?.ib && (x === current || (x.ui === 'play') === (app === 'play')))
        .flatMap(x => [x.run, ...x.done || []].filter(r => r?.status === 'done' && !r.sent?.done && (x === current && r === x.run || !r.sent && r.sendError !== 'closed')).map(r => [x.task.id, r.attempt]));
    // Mežā tīkls bieži ir, bet serveris neatbild; tad «online» notikuma nav, tāpēc mēģina vēlreiz pats, katru reizi retāk.
    const FIRST = 15000, LAST = 240000;
    let sending = false, again = 0, pause = FIRST;
    async function send(asked = false) {
        if (sending || !routeShortcode.url || navigator.onLine === false) return;
        clearTimeout(again); sending = true;
        let later = false;
        try { for (const [id, attempt] of unsent()) if (await sendOne(id, attempt) === 'later') { later = true; break; } } finally { sending = false; }
        if (later) { again = setTimeout(send, pause); pause = Math.min(LAST, pause * 2); } else pause = FIRST;
        if (later && asked) say(t('Neizdevās nosūtīt. Telefons mēģinās vēlreiz pats. Varat arī parādīt QR kodu.', 'Could not send. The phone will try again by itself. You can also show the QR code.'), true);
    }
    async function sendOne(id, attempt) {
        let sent, error = '', { x, run } = attemptOf(id, attempt);
        const { ib } = x.task, was = JSON.stringify([!!run.sent, !!run.sent?.done, run.sendError === 'closed']);
        try {
            const text = await packRun(id, attempt), item = await itemId(text);
            const out = run.sent ? await routeShortcode.call({ action: 'inbox.status', inbox: ib, id: item }) : await routeShortcode.call({ action: 'inbox.put', inbox: ib, id: item, text, hint: 'work' });
            if (!out?.ok) throw Error(out?.error);
            // Ja serverī rezultāta vairs nav un vadītājs to nav saņēmis, nākamajā reizē to sūta no jauna.
            sent = run.sent && !out.stored && !out.delivered ? null : { at: run.sent?.at || Date.now(), done: out.delivered === true };
        } catch (e) { error = /^(gone|not-found|bad-inbox)$/.test(e.message) ? 'closed' : 'later'; }
        const now = attemptOf(id, attempt); if (!now) return '';
        ({ x, run } = now); if (sent !== undefined) run.sent = sent; run.sendError = error; const full = held.size > 0; keep(x);
        if (full && !held.size) { message = ['ok', t('Saglabāts telefonā.', 'Saved on the phone.')]; draw(); }
        else if (current === x && x.run === run && was !== JSON.stringify([!!run.sent, !!run.sent?.done, error === 'closed'])) draw();
        return error;
    }
    addEventListener('online', () => { pause = FIRST; send(); });
    // Lapa atkal redzama vai atjaunota ar «Atpakaļ»: cita cilne pa to laiku var būt tikusi tālāk.
    const back = () => { const was = current; if (was && sync() !== was || location.hash.startsWith('#place/')) draw(); };
    addEventListener('pageshow', e => { if (e.persisted) { back(); send(); } });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { back(); retry(); lockScreen(); gpsAgain(); send(); } });
    addEventListener('beforeunload', e => { if (!retry()) e.preventDefault(); });
    addEventListener('online', () => { if (app === 'play' && current?.run?.status === 'running') timeCheck(); });
    async function lockScreen() { if (current?.run?.status === 'running' && !wake) try { wake = await navigator.wakeLock?.request('screen'); wake?.addEventListener('release', () => { wake = null; }); } catch { } }

    const minutes = n => n + ' min', valued = task => task.r.mode === 'score' || task.s.some(s => s[2] === 1 && s[3] !== 1);
    function facts(task) {
        const { r } = task, points = task.s.reduce((n, s) => n + s[3], 0), limit = r.limitMin || r.durationMin;
        return h('ul', { class: 'go-facts' }, [
            r.mode === 'order' ? t('Kontrolpunkti jāapmeklē norādītajā secībā.', 'Visit the controls in the given order.') : r.mode === 'free' ? t('Jāapmeklē visi kontrolpunkti, secību izvēlaties Jūs.', 'Visit all controls in any order you choose.') : t('Savāciet pēc iespējas vairāk punktu, secību izvēlaties Jūs. Kopā iespējami ', 'Collect as many points as you can, in any order. The maximum is ') + points + '.',
            t('Kontrolpunkti: ', 'Controls: ') + task.s.filter(s => s[2] === 1).length + '. ' + t('Paredzētais laiks: ', 'Planned time: ') + minutes(r.durationMin) + (limit !== r.durationMin ? t(', atļautais: ', ', allowed: ') + minutes(limit) : '') + '.',
            r.mode !== 'score' && valued(task) && t('Kopā iespējami punkti: ', 'Maximum points: ') + points + '.',
            r.penalty > 0 && t('Kavējuma sods punktos: ', 'Points lost for being late: ') + r.penalty + (r.penaltyEach === 1 ? t(' par katru minūti', ' per minute') : t(' par katrām ', ' per ') + minutes(r.penaltyEach)) + (r.graceMin ? t(', pirmās ', ', the first ') + minutes(r.graceMin) + t(' bez soda', ' are free') : '') + '.',
            r.missPenalty > 0 && t('Par katru neapmeklētu punktu noņem: ', 'Points lost per missed control: ') + r.missPenalty + '.', r.mode === 'order' && r.wrongOrder === 'penalty' && t('Punktu nepareizā secībā ieskaita ar sodu: ', 'A control in the wrong order counts with a penalty of ') + r.orderPenalty + '.',
            r.mode === 'score' && task.s.some(s => s[6]) && t('Obligātie punkti: ', 'Mandatory controls: ') + task.s.map((s, i) => s[6] ? model.stopName(task, i) : '').filter(Boolean).join(', ') + '.', !r.earlyFinish && t('Finišēt var tikai tad, kad apmeklēti visi vajadzīgie punkti.', 'You can finish only when all required controls are visited.'),
            r.dqMissing > 0 && t('Rezultātu neieskaita, ja neapmeklēto punktu ir vismaz ', 'The result does not count when missed controls are at least ') + r.dqMissing + '.', r.openFrom > 0 && t('Startēt var no ', 'You can start from ') + dateTime(r.openFrom) + '.', r.openTo > 0 && t('Startēt var līdz ', 'You can start until ') + dateTime(r.openTo) + '.', r.attempts > 0 && t('Mēģinājumi: ', 'Attempts: ') + r.attempts + '.', r.dqMin > 0 && t('Rezultātu neieskaita, ja kavējums pārsniedz ', 'The result does not count when late by more than ') + minutes(r.dqMin) + '.',
            r.check === 'qr' ? r.codeOk ? t('Pie katra punkta noskenējiet QR kodu vai ierakstiet kodu, kas ir zem tā.', 'At each control scan the QR code or type the code under it.') : t('Pie katra punkta noskenējiet QR kodu.', 'At each control scan the QR code.') : r.check === 'gps' ? (r.autoGps ? t('Atzīmējieties ar GPS. Punktu ieskaita ', 'Mark with GPS. A control can be marked within ') : t('Atzīmējieties ar GPS: tuvumā parādīsies poga, ko nospiežat Jūs. Punktu ieskaita ', 'Mark with GPS: a button appears nearby and you press it. A control can be marked within ')) + r.radiusM + ' m.' + (r.codeOk ? ' ' + t('Ja GPS nedarbojas, lietojiet rakstīto kodu.', 'If GPS does not work, use the typed code.') : '') : t('Atzīmējieties ar QR kodu vai GPS, kas ērtāk. GPS attālums: ', 'Mark with the QR code or GPS, whichever is easier. GPS distance: ') + r.radiusM + ' m.',
            task.s.some(s => s[4] && s[4] !== r.check) && t('Atsevišķos punktos atzīmējas citādi: ', 'Some controls are marked differently: ') + task.s.map((s, i) => s[4] && s[4] !== r.check ? model.stopName(task, i) + ' (' + { qr: 'QR', gps: 'GPS', any: t('QR vai GPS', 'QR or GPS') }[s[4]] + ')' : '').filter(Boolean).join(', ') + '.',
            Object.keys(task.lt || {}).length > 0 && t('Punkti ar termiņu no starta: ', 'Controls with a deadline from the start: ') + Object.entries(task.lt).map(([i, m]) => model.stopName(task, +i) + ' (' + minutes(m) + ')').join(', ') + (r.latePenalty ? t('. Par nokavētu noņem: ', '. Points lost when late: ') + r.latePenalty : '') + '.',
            Object.keys(task.nt || {}).length > 0 && t('Neitrālais laiks, ko neskaita: pēc ', 'Neutral time that is not counted: after ') + Object.entries(task.nt).map(([i, m]) => model.stopName(task, +i) + t(' līdz ', ' up to ') + minutes(m)).join(', ') + t('. Tas beidzas ar nākamo atzīmi.', '. It ends with the next mark.'),
            Object.keys(task.ac || {}).length > 0 && t('Praktiskie uzdevumi punktos: ', 'Practical tasks at: ') + Object.entries(task.ac).map(([i, a]) => model.stopName(task, +i) + (a[2] ? t(' (obligāts)', ' (mandatory)') : '')).join(', ') + '.',
            r.autoGps && model.taskGps(task) && t('GPS atzīmi pievieno automātiski, kad dažas sekundes esat pie punkta. Startu un finišu apstiprināt Jūs. Turiet telefona ekrānu ieslēgtu.', 'GPS marks are added automatically after a few seconds at a control. You confirm the start and the finish. Keep the phone screen on.'),
            r.map === 'none' ? t('Kartes nav. Vadieties pēc aprakstiem.', 'There is no map. Use the descriptions.') : r.map === 'paper' ? t('Karti saņemat izdrukātu.', 'You get a printed map.') : task.mp?.m ? t('Karti skatāties šajā telefonā, un tā nāk no interneta.', 'You view the map on this phone, and it comes from the internet.') : current?.link ? t('Karti skatāties šajā telefonā. To pirms starta lejupielādē no saites starta kodā.', 'You view the map on this phone. It is downloaded before the start from the link in the start code.') : t('Karti skatāties šajā telefonā. Tā ir failā, ko nosūta vadītājs.', 'You view the map on this phone. It is in the file your instructor sends.'),
            task.mp?.s > 0 && task.mp.t.length > 0 && t('Uzdevuma mērogs instrumentiem: ', 'Task scale for the instruments: ') + '1 : ' + task.mp.s.toLocaleString(en() ? 'en-GB' : 'lv-LV') + '.'].filter(Boolean).map(x => h('li', {}, x)));
    }
    function stopRows() {
        const { task, run } = current, seen = new Map(run.visits.map(v => [v.stopId, v]));
        return h('ol', { class: 'go-progress' }, task.s.map(([id, point, role, points], i) => { const v = seen.get(id); return h('li', { class: v ? 'done' : '' }, h('b', {}, model.stopName(task, i)), h('span', {}, role === 2 && task.s[0][1] === point ? t('Finišs', 'Finish') : task.p[point].l), valued(task) && role === 1 && h('span', { class: 'muted' }, points + ' p.'), h('span', { class: 'go-when' }, v ? model.time(v.elapsedSec) + ' · ' + words(model.METHOD[v.method]) : '')); }));
    }
    // Starta vai KP kods adresē: to izmanto un adresi notīra, lai atkārtota atvēršana neko nepieliktu.
    // Kodus izmanto pa vienam un pēc pašas adreses: ja divas zīmes nolasa tūlīt pēc kārtas, otrā nedrīkst pazust, kamēr pirmo vēl saglabā.
    let queue = Promise.resolve();
    // Adresē vēl ir neapstrādāts kods: lapu zīmēs tas, kas to apstrādā. Citādi pārzīmēšana aizmirstu atvērto distanci un atzīme nonāktu citā.
    const CODE = /^#(go=1&|kp=|code=)/, pending = () => CODE.test(location.hash);
    const arrive = (hash = location.hash) => queue = queue.then(() => arriveAt(hash)).catch(e => console.error(e));
    async function arriveAt(value) {
        message = null;
        if (CODE.test(value)) {
            if (location.hash === value) history.replaceState(null, '', current ? '#run/' + current.task.id : '#');
            try { await take(value); } catch (e) { message = ['bad', explain(e)]; goTo(''); }
        } else await draw();
    }
    function finish(retired) { const { task, run } = current; model.stop(task, run, Date.now(), retired); run.closed = Date.now(); keep(); stopGps(); message = null; return (app === 'play' ? timeCheck(2500) : Promise.resolve()).then(() => { draw(); send(); }); }
    function start() {
        // Divas cilnes ar vienu distanci: otras cilnes atzīmes nedrīkst pārrakstīt.
        addEventListener('storage', e => { if (!e.newValue) return; if (current && e.key === PREFIX + 'run:' + current.task.id) { current = open(current.task.id); draw(); } else if (e.key === PREFIX + location.hash.slice(1).replace('/', ':')) draw(); });
        addEventListener('hashchange', e => arrive(new URL(e.newURL).hash));
        worker('route-go:check');
        // KP zīmes ved uz RouteGo adresi. Lai telefona kameras nolasīta zīme atvērtos arī bez interneta, sagatavo arī to lapu; tā pāradresē uz šejieni.
        if (app === 'play') navigator.serviceWorker?.register(submitBase + 'routego/run/sw.js', { updateViaCache: 'none' }).catch(() => {});
        queue = restore();
        return arrive().then(() => { send(); if (current?.run?.status === 'running' && needsEngine(current.task)) worker('route-go:engine'); });
    }
    const unsavedNote = () => h('div', { class: 'notice go-message bad', role: 'alert', 'data-run': 'unsaved' }, h('p', {}, t('Telefonā nav vietas, tāpēc pēdējās izmaiņas ir tikai šajā lapā. Neaizveriet to. Atbrīvojiet vietu telefonā un nospiediet «Saglabāt vēlreiz».', 'The phone is out of space, so the latest changes are only on this page. Do not close it. Free some space on the phone and press “Save again”.')), button(t('Saglabāt vēlreiz', 'Save again'), retry, 'primary', { 'data-run': 'save-again' }));
    const note = () => [message && h('div', { class: 'notice go-message ' + message[0], role: 'alert' }, h('p', {}, message[1])), held.size > 0 && unsavedNote()].filter(Boolean);
    return {
        get current() { return current; }, set current(x) { current = x; }, get message() { return message; }, set message(x) { message = x; }, get unsaved() { return held.size > 0; }, get offline() { return offline; }, set offline(x) { offline = x; }, get view() { return view; }, get fix() { return fresh(); }, get gpsError() { return gpsError; },
        read, write, keep, retry, open, all, loadEngine, getMap, linked, fetchMap, showMap, closeMap, showNextPoint, check, take, takeSign, register, scan, typeCode, startGps, stopGps, paintGps, submitText, packed, itemId, send, lockScreen, facts, stopRows, minutes, valued, dateTime, explain, words, signal, note, arrive, pending, finish, start
    };
}
