// RouteGo dalībnieka un izvietotāja lapa. Vadītāja koda te nav. Viss notiek šajā ierīcē; tīklu vajag tikai rezultāta nosūtīšanai.
//   routemaster:routego:v1:run:<uzdevums>    { v, task, run, ready, done: [iepriekšējie mēģinājumi] }
//   routemaster:routego:v1:place:<uzdevums>  { v, place, placed, sent }
document.addEventListener('DOMContentLoaded', () => {
    const { h, t, en, button, link, chip, field, ask } = routeGoUI, model = routeGoModel, PREFIX = 'routemaster:routego:v1:';
    routeGoUI.header(PREFIX + 'language');
    const root = document.getElementById('main'), status = h('p', { class: 'go-status', role: 'status' });
    const foot = h('footer', { class: 'foot', id: 'foot' });
    foot.innerHTML = routeGoKit.footer('RouteGo V' + routeGoKit.version, en(), routeGoUI.browser(), '', true);
    foot.append(button(t('Par datiem', 'About the data'), privacy, 'ghost sm'));
    root.after(status, foot);
    const say = (text, bad = false) => { status.textContent = text; status.classList.toggle('bad', bad); clearTimeout(say.timer); if (text) say.timer = setTimeout(() => { status.textContent = ''; }, bad ? 9000 : 5000); };
    const explain = e => e?.code ? model.explain(e, en()) === model.explain({ code: 'invalid' }, en()) && e.code !== 'invalid' ? e.message : model.explain(e, en()) : e?.message || String(e);
    const words = pair => t(...pair), base = location.href.split(/[?#]/)[0];
    let current = null, message = null, view = null, tick = 0, camera = null, watch = null, fix = null, gpsError = '', wake = null, mapState = null, gear = null, offline = null, mapOpen = false, dwell = null, asking = false;

    // ---- Glabāšana. Atzīmi ieraksta tūlīt; ja ierīce to nepieņem, dalībnieks to uzzina uzreiz.
    const read = key => { try { return JSON.parse(localStorage.getItem(PREFIX + key) || 'null'); } catch { return null; } };
    function write(key, value) {
        try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true; }
        catch { say(t('Telefonā nepietiek vietas, tāpēc atzīmi neizdevās saglabāt. Atbrīvojiet vietu un neaizveriet šo lapu.', 'There is not enough space on the phone, so the mark was not saved. Free some space and do not close this page.'), true); return false; }
    }
    const keep = () => write('run:' + current.task.id, { ...current, task: model.seal(current.task) });
    function open(id) {
        const saved = read('run:' + id);
        if (!saved) return null;
        model.checkTask(saved.task);
        return saved;
    }
    const all = kind => Object.keys(localStorage).filter(k => k.startsWith(PREFIX + kind + ':')).map(k => read(k.slice(PREFIX.length))).filter(Boolean);
    navigator.storage?.persist?.().catch?.(() => {});

    // ---- Karte
    const engineReady = () => typeof mapEngine !== 'undefined';
    let engineLoading = null;
    const loadEngine = () => engineReady() ? Promise.resolve() : engineLoading ||= new Promise((done, bad) => {
        const s = h('script', { src: routeGoKit.engine }); s.onload = done; s.onerror = () => { engineLoading = null; s.remove(); bad(Error(t('Karti neizdevās ielādēt. Pārbaudiet savienojumu un mēģiniet vēlreiz.', 'The map could not be loaded. Check the connection and try again.'))); };
        document.head.append(s);
    });
    async function getMap(task, file) { return file ? routeTaskMap.accept(task, file) : routeTaskMap.load(task); }
    const closeMap = () => { gear?.destroy?.(); gear = null; view?.destroy?.(); view = null; };
    // Atļautie instrumenti: poga katram, koordinātu noteicējam arī dzinēja precīzie novietojumi. Nolasījumu dara pats dalībnieks.
    const TOOL = { compass: ['Kompass', 'Compass'], coordinateScale: ['Koordinātu noteicējs', 'Coordinate reader'], ruler: ['Lineāls', 'Ruler'], protractor: ['Transportieris', 'Protractor'] };
    function toolBar(bar, tools, kept) {
        const paint = () => {
            const reader = tools.includes('coordinateScale') && gear.isVisible('coordinateScale') && mapEngine.coordinateMethods;
            bar.replaceChildren(...tools.map(id => button(words(TOOL[id]), () => { gear[gear.isVisible(id) ? 'hide' : 'show'](id); keepTools(); }, '', { 'aria-pressed': String(gear.isVisible(id)), 'data-tool': id })),
                ...(reader ? [h('select', { 'aria-label': t('Koordinātu noteicēja novietojums', 'Position of the coordinate reader'), 'data-tool': 'method', onchange: e => { gear.setMethod('coordinateScale', e.target.value || null); keepTools(); } }, h('option', { value: '' }, t('Griezt brīvi', 'Turn freely')), reader.map(m => h('option', { value: m.id, selected: gear.method('coordinateScale') === m.id }, (en() && m.en || m).title)))] : []));
        };
        const keepTools = () => { kept.tools = gear.getState(); paint(); };
        if (kept.tools) try { gear.setState(kept.tools); } catch { kept.tools = null; }
        gear.on('change', () => { kept.tools = gear.getState(); }); paint();
    }
    async function showMap(box, task, { bar = null, focus = '' } = {}) {
        try {
            const { data, image } = await getMap(task);
            await loadEngine();
            if (!box.isConnected) return;
            closeMap();
            // Atzīme pārzīmē lapu; karte un instrumenti paliek tur, kur dalībnieks tos nolika.
            const kept = !bar ? {} : mapState?.task === task.id ? mapState : mapState = { task: task.id, view: null, tools: null };
            const project = routeMapParticipant.toProject(data); if (kept.view) project.view = kept.view;
            view = mapEngine.createMap(box, { project, readOnly: true, assets: image ? { [data.image.assetId]: image } : {}, lang: en() ? 'en' : 'lv', ...(data.online && { bounds: data.online.bounds }) });
            if (bar) view.on('viewChanged', e => { kept.view = e.view; });
            if (bar && task.mp.t.length) { gear = mapEngine.createInstruments(view, { allowed: task.mp.t, scale: task.mp.s || 25000, compassStart: { dialDeg: 0, size: 'panel' } }); toolBar(bar, task.mp.t, kept); }
            if (focus) { const p = project.points.find(x => x.name === focus); if (p) view.showPoint(p.id); }
            showSpot();
        } catch (e) { if (box.isConnected) box.replaceChildren(h('p', { class: 'muted' }, explain(e))); }
    }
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
    async function check(task) {
        const out = { app: await worker(task.mp ? 'route-go:engine' : 'route-go:check'), store: false, map: 'none' };
        try { localStorage.setItem(PREFIX + 'test', '1'); out.store = localStorage.getItem(PREFIX + 'test') === '1'; localStorage.removeItem(PREFIX + 'test'); } catch { }
        if (task.mp) try { const { data } = await getMap(task); out.map = data.online ? 'online' : 'ready'; } catch (e) { out.map = e.code === 'missing' ? 'missing' : 'bad'; }
        return out;
    }

    // ---- Kodi un atzīmes
    const kitError = () => t('Kods nav atpazīts. Skenējiet RouteGo kodu, ko iedeva vadītājs.', 'The code was not recognised. Scan the RouteGo code from your instructor.');
    // No koda paņem tikai saturu; svešu adresi nekad neatver.
    async function take(value) {
        value = String(value || '').trim();
        const sign = model.readSign(value);
        if (sign) return takeSign(sign);
        const task = /(?:^|#)go=1&task=([\w-]{20,60000})$/.exec(value)?.[1], place = /(?:^|#)go=1&place=([\w-]{20,60000})$/.exec(value)?.[1], code = /(?:^|#)code=([A-HJ-NP-Z2-9]{5})$/.exec(value)?.[1] || (/^[A-HJ-NP-Z2-9]{5}$/.test(model.cleanCode(value)) ? model.cleanCode(value) : '');
        if (task) return receive(await routeGoKit.unpackObj(task));
        if (place) return receivePlace(await routeGoKit.unpackObj(place));
        if (code) {
            const text = await routeShortcode.provider.get(code);
            if (!/#go=1&(task|place)=/.test(text || '')) throw Error(t('Starta kods nav atrasts vai tā derīgums ir beidzies. Palūdziet vadītājam jaunu.', 'The start code was not found or has expired. Ask your instructor for a new one.'));
            return take(text);
        }
        throw Error(kitError());
    }
    function receive(task) {
        model.checkTask(task);
        current = open(task.id) || { v: 1, task, run: null, done: [] };
        offline = null; keep(); goTo('run/' + task.id);
    }
    function receivePlace(place) {
        model.checkPlacing(place);
        if (!read('place:' + place.id)) write('place:' + place.id, { v: 1, place, placed: {}, sent: 0 });
        goTo('place/' + place.id);
    }
    async function takeSign({ courseId, token }) {
        const [kind, id] = location.hash.slice(1).split('/'), box = kind === 'place' ? read('place:' + id) : null;
        if (box?.place.cid === courseId) return placeSign(box, token);
        const runs = all('run').filter(x => x.task.cid === courseId), found = current?.task.cid === courseId ? current : runs.find(x => x.run?.status === 'running') || runs.find(x => x.run?.status === 'ready') || runs[0];
        if (!found) {
            const placing = all('place').find(x => x.place.cid === courseId);
            if (placing) return placeSign(placing, token);
            throw Error(t('Šī zīme ir no distances, kas šajā telefonā nav atvērta. Vispirms noskenējiet starta kodu, ko iedeva vadītājs.', 'This sign belongs to a course that is not open on this phone. First scan the start code from your instructor.'));
        }
        current = open(found.task.id);
        history.replaceState(null, '', '#run/' + current.task.id); // Citādi pārzīmēšana šajā brīdī atvērtu sākumlapu.
        await register({ token }, 'qr', token);
        goTo('run/' + current.task.id);
    }
    const dateTime = at => new Intl.DateTimeFormat(en() ? 'en-GB' : 'lv-LV', { dateStyle: 'medium', timeStyle: 'short' }).format(at);
    const NAME = i => i < 0 ? '' : model.stopName(current.task, i);
    async function register(key, method, proof, extra = {}) {
        // Kamēr kodu pārbauda, lapa var pārzīmēties un `current` nomainīties, tāpēc skrējienu paņem tikai pēc tam.
        const { id } = current.task, point = key.point ?? await model.pointOf(current.task, key);
        // Starta poga bez kartes ir izslēgta; zīme, rakstīts kods un GPS nedrīkst to apiet, jo pēc starta karti vairs nevar pievienot.
        let noMap = null; if (current?.run?.status === 'ready' && current.task.mp) try { await getMap(current.task); } catch (e) { noMap = e; }
        if (current?.task.id !== id) current = open(id);
        const { task, run } = current;
        if (!run) { message = ['warn', t('Vispirms ievadiet vārdu un sagatavojieties startam.', 'First enter your name and get ready for the start.')]; return false; }
        if (noMap && run.status === 'ready') { message = ['warn', noMap.code === 'missing' ? t('Vispirms izvēlieties kartes failu, ko nosūtīja vadītājs. Tad atzīmējiet startu vēlreiz.', 'First choose the map file from your instructor. Then mark the start again.') : t('Karti neizdevās atvērt. Pasakiet vadītājam.', 'The map could not be opened. Tell your instructor.')]; return false; }
        if (point < 0) {
            if (run.status === 'running' && run.events.length < 200) { run.events.push({ t: Math.round((Date.now() - run.started) / 1000), k: 'unknown' }); keep(); }
            message = ['bad', t('Šis kods nav no Jūsu distances. Atzīme nav pievienota.', 'This code is not from your course. No mark was added.')]; return false;
        }
        const due = model.nextIndex(task, run), out = model.mark(task, run, point, { method, proof, now: Date.now(), ...extra });
        if (out.code === 'early') {
            const left = model.missing(task, run).length;
            ask({ title: t('Beigt distanci?', 'Finish the course?'), text: t('Vēl nav apmeklēti kontrolpunkti: ', 'Controls not visited yet: ') + left + '. ' + t('Pēc finiša tos vairs nevar pievienot.', 'They cannot be added after the finish.'), ok: t('Beigt', 'Finish'), cancel: t('Turpināt distanci', 'Continue the course'), run: async () => { await register(key, method, proof, { ...extra, confirmed: true }); await draw(); } });
            return false;
        }
        if (run.status === 'done') run.closed = Date.now();
        const saved = keep();
        message = { start: ['ok', t('Starts atzīmēts. Laiks iet.', 'Start marked. The clock is running.')], visit: ['ok', NAME(out.index) + ' ' + t('ir atzīmēts.', 'is marked.') + (due >= 0 && out.index !== due ? ' ' + t('Secība nav pareiza, tāpēc būs sods. Neapmeklēts palika ', 'The order is wrong, so there will be a penalty. Still to visit: ') + NAME(due) + '.' : '')], finish: ['ok', t('Finišs atzīmēts.', 'Finish marked.')],
            'not-started': ['warn', t('Distance vēl nav sākta. Vispirms atzīmējiet startu.', 'The course has not started yet. Mark the start first.')], over: ['warn', t('Distance jau ir pabeigta.', 'The course is already finished.')],
            'not-open': ['warn', t('Startēt varēs no ', 'You can start from ') + dateTime(task.r.openFrom) + '.'], closed: ['bad', t('Starta laiks beidzās ', 'The start time ended at ') + dateTime(task.r.openTo) + t('. Sazinieties ar vadītāju.', '. Contact your instructor.')],
            'no-code': ['warn', t('Šajā distancē rakstīto kodu nevar lietot.', 'Typed codes cannot be used on this course.')], required: ['warn', t('Finišēt varēs, kad būs apmeklēti visi vajadzīgie punkti. Trūkst ', 'You can finish when all required controls are visited. Missing: ') + NAME(out.index) + '.'],
            duplicate: ['warn', t('Šis punkts jau ir atzīmēts. Otrreiz to nepieskaita.', 'This control is already marked. It is not counted twice.')],
            order: ['warn', t('Šis nav nākamais punkts. Tagad jāatrod ', 'This is not the next control. Now find ') + NAME(out.index) + '.'] }[out.code];
        if (!saved) message = ['bad', status.textContent];
        try { navigator.vibrate?.(out.ok ? 80 : [60, 60, 60]); } catch { }
        if (out.code === 'finish') { stopGps(); send(); }
        return out.ok;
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
        watch = navigator.geolocation.watchPosition(located, e => { gpsError = e.code === 1 ? 'denied' : 'lost'; paintGps(); }, { enableHighAccuracy: true, maximumAge: 3000, timeout: 30000 });
    }
    function located(p) { asking = false; if (watch === null) return; fix = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy, at: Date.now() }; gpsError = ''; paintGps(); showSpot(); arriveByGps(); }
    // Stāvot uz vietas, telefons jaunus mērījumus var vairs nesūtīt; kamēr gaida automātisko atzīmi, tos palūdz pats.
    function askAgain() { if (!dwell || asking || !fix || Date.now() - fix.at < 2500) return; asking = true; navigator.geolocation.getCurrentPosition(located, () => { asking = false; }, { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }); }
    function stopGps() { if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; fix = null; dwell = null; asking = false; gpsError = ''; }
    const fresh = () => fix && Date.now() - fix.at < 20000 ? fix : null;
    // Automātiska atzīme tikai tad, ja vadītājs to atļāvis; pats noteikums ir `model.arrive`. Poga paliek, ja dalībnieks negrib gaidīt.
    async function arriveByGps() {
        if (!current?.run || !fix) return;
        const out = model.arrive(current.task, current.run, fix, dwell, Date.now()); dwell = out.dwell;
        if (!out.hit) return;
        await register({ point: out.hit.point }, 'gps', '', { distance: out.hit.distance, accuracy: out.hit.accuracy, auto: true });
        try { navigator.vibrate?.([200, 100, 200]); } catch { }
        draw();
    }
    function paintGps() {
        const box = document.getElementById('gps'); if (!box || !current?.run) return;
        const { task, run } = current, now = fresh(), near = now && model.near(task, run, now), next = run.status === 'running' ? model.nextIndex(task, run) : 0;
        const away = now && next >= 0 && task.p[task.s[next][1]].g ? Math.round(model.distance([now.lat, now.lng], task.p[task.s[next][1]].g)) : null;
        const state = JSON.stringify([gpsError, near?.code, near?.index, away, now && Math.round(now.accuracy), !!dwell]);
        if (box.dataset.state === state) return;
        if (near?.code === 'ok' && box.dataset.near !== String(near.index)) { box.dataset.near = near.index; try { navigator.vibrate?.(200); } catch { } } else if (near?.code !== 'ok') delete box.dataset.near;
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
        }, 'primary lg', { 'data-run': 'gps' }) : '');
    }

    // ---- Nodošana
    const submitText = async (data, ek) => base.replace(/routego\/run\/(index\.html)?$/, '') + '#go=1&submit=' + await routeGoKit.encryptPacket(data, { ek });
    async function packed() {
        const { run, task } = current;
        // Šifrētais teksts mainās katru reizi, tāpēc to izveido vienreiz: atkārtots sūtījums serverim ir tas pats.
        if (!run.text) { run.text = await submitText(model.resultOf(task, run, Date.now()), task.ek); keep(); }
        return run.text;
    }
    const itemId = async text => routeGoKit.b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))).slice(0, 32);
    let sending = false;
    async function send() {
        const mine = current;
        if (!mine?.task.ib || mine.run?.status !== 'done' || mine.run.sent?.done || sending || !routeShortcode.url || navigator.onLine === false) return;
        sending = true;
        try {
            const text = await packed(), id = await itemId(text);
            const out = mine.run.sent ? await routeShortcode.call({ action: 'inbox.status', inbox: mine.task.ib, id }) : await routeShortcode.call({ action: 'inbox.put', inbox: mine.task.ib, id, text, hint: 'work' });
            if (!out?.ok) throw Error(out?.error);
            // Ja serverī rezultāta vairs nav un vadītājs to nav saņēmis, nākamajā reizē to sūta no jauna.
            const lost = mine.run.sent && !out.stored && !out.delivered;
            mine.run.sent = lost ? null : { at: mine.run.sent?.at || Date.now(), done: out.delivered === true }; mine.run.sendError = '';
        } catch (e) { mine.run.sendError = /^(gone|not-found|bad-inbox)$/.test(e.message) ? 'closed' : 'later'; }
        finally { sending = false; }
        write('run:' + mine.task.id, mine);
        if (current === mine) draw();
    }
    addEventListener('online', () => { send(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { lockScreen(); send(); } });
    async function lockScreen() { if (current?.run?.status === 'running' && !wake) try { wake = await navigator.wakeLock?.request('screen'); wake?.addEventListener('release', () => { wake = null; }); } catch { } }

    // ---- Skati
    function privacy() {
        ask({ title: t('Par datiem', 'About the data'), ok: t('Sapratu', 'OK'), cancel: t('Aizvērt', 'Close'), run: () => {}, text: t('Vārds, atzīmes un laiks glabājas šajā telefonā. Vadītājam tos nododat Jūs ar QR kodu, īso kodu vai pogu «Nosūtīt»; saturu var atvērt tikai vadītājs. Kamera un GPS darbojas tikai tad, kad tos lietojat. Jūsu ceļu neieraksta: pie GPS atzīmes saglabā tikai attālumu līdz punktam un mērījuma precizitāti.',
            'Your name, marks and time are kept on this phone. You hand them to the instructor with a QR code, a short code or the “Send” button; only the instructor can open them. The camera and GPS work only while you use them. Your track is not recorded: a GPS mark keeps only the distance to the control and the accuracy.') });
    }
    function homeView() {
        const saved = all('run'), placing = all('place'), input = h('input', { type: 'text', autocapitalize: 'characters', autocomplete: 'off', 'aria-label': t('Starta kods vai saite', 'Start code or link'), 'data-run': 'open', placeholder: t('Starta kods vai saite', 'Start code or link') });
        return [h('h1', {}, t('Orientēšanās distance', 'Orienteering course')), h('section', { class: 'card' }, h('p', {}, t('Noskenējiet starta kodu, ko iedeva vadītājs.', 'Scan the start code from your instructor.')), button(t('Skenēt starta kodu', 'Scan the start code'), () => scan(take), 'primary lg'),
            h('form', { class: 'row go-actions', onsubmit: async e => { e.preventDefault(); try { await take(input.value); } catch (problem) { say(explain(problem), true); } } }, input, h('button', { type: 'submit' }, t('Atvērt', 'Open')))),
            saved.length > 0 && h('section', { class: 'card' }, h('h2', {}, t('Šajā telefonā', 'On this phone')), h('ul', { class: 'go-rows' }, saved.map(x => h('li', {}, h('div', {}, h('b', {}, x.task.n), h('span', { class: 'muted' }, x.run?.name ? ' · ' + x.run.name : '')), chip(!x.run ? t('Nav sākta', 'Not started') : { ready: t('Gatava startam', 'Ready to start'), running: t('Iesākta', 'In progress'), done: t('Pabeigta', 'Finished') }[x.run.status], x.run?.status === 'running' ? 'warn' : ''), link(x.run?.status === 'running' ? t('Turpināt', 'Continue') : t('Atvērt', 'Open'), '#run/' + x.task.id))))),
            placing.length > 0 && h('section', { class: 'card' }, h('h2', {}, t('Izvietošana', 'Placing')), h('ul', { class: 'go-rows' }, placing.map(x => h('li', {}, h('b', {}, x.place.n), link(t('Atvērt', 'Open'), '#place/' + x.place.id)))))];
    }
    const note = () => message && h('div', { class: 'notice go-message ' + message[0], role: 'alert' }, h('p', {}, message[1]));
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
            r.autoGps && model.taskGps(task) && t('GPS atzīmi pievieno automātiski, kad dažas sekundes esat pie punkta. Startu un finišu apstiprināt Jūs. Turiet telefona ekrānu ieslēgtu.', 'GPS marks are added automatically after a few seconds at a control. You confirm the start and the finish. Keep the phone screen on.'),
            r.check === 'qr' ? r.codeOk ? t('Pie katra punkta noskenējiet QR kodu vai ierakstiet kodu, kas ir zem tā.', 'At each control scan the QR code or type the code under it.') : t('Pie katra punkta noskenējiet QR kodu.', 'At each control scan the QR code.') : r.check === 'gps' ? (r.autoGps ? t('Atzīmējieties ar GPS. Punktu ieskaita ', 'Mark with GPS. A control can be marked within ') : t('Atzīmējieties ar GPS: tuvumā parādīsies poga, ko nospiežat Jūs. Punktu ieskaita ', 'Mark with GPS: a button appears nearby and you press it. A control can be marked within ')) + r.radiusM + ' m.' + (r.codeOk ? ' ' + t('Ja GPS nedarbojas, lietojiet rakstīto kodu.', 'If GPS does not work, use the typed code.') : '') : t('Atzīmējieties ar QR kodu vai GPS, kas ērtāk. GPS attālums: ', 'Mark with the QR code or GPS, whichever is easier. GPS distance: ') + r.radiusM + ' m.',
            task.s.some(s => s[4] && s[4] !== r.check) && t('Atsevišķos punktos atzīmējas citādi: ', 'Some controls are marked differently: ') + task.s.map((s, i) => s[4] && s[4] !== r.check ? model.stopName(task, i) + ' (' + { qr: 'QR', gps: 'GPS', any: t('QR vai GPS', 'QR or GPS') }[s[4]] + ')' : '').filter(Boolean).join(', ') + '.',
            r.map === 'none' ? t('Kartes nav. Vadieties pēc aprakstiem.', 'There is no map. Use the descriptions.') : r.map === 'paper' ? t('Karti saņemat izdrukātu.', 'You get a printed map.') : task.mp?.m ? t('Karti skatāties šajā telefonā, un tā nāk no interneta.', 'You view the map on this phone, and it comes from the internet.') : t('Karti skatāties šajā telefonā. Tā ir failā, ko nosūta vadītājs.', 'You view the map on this phone. It is in the file your instructor sends.')].filter(Boolean).map(x => h('li', {}, x)));
    }
    function joinView() {
        const { task } = current, team = task.r.who === 'team', name = h('input', { type: 'text', maxlength: 60, autocomplete: 'off', value: current.name || '', required: true, 'data-run': 'name' }), members = team && h('textarea', { rows: 3, maxlength: 1200, 'data-run': 'members' });
        const error = h('p', { class: 'field-err', role: 'alert' });
        return [h('h1', {}, task.n), note(), task.d && h('section', { class: 'card go-note' }, h('p', {}, task.d)), h('section', { class: 'card' }, h('h2', {}, t('Noteikumi', 'Rules')), facts(task)),
            h('form', { class: 'card', onsubmit: e => {
                e.preventDefault();
                if (!name.value.trim()) { error.textContent = t('Ierakstiet vārdu.', 'Enter a name.'); return; }
                current.run = model.newRun(task, { name: name.value, members: members ? members.value.split(/[\n,;]/) : [] }, Date.now());
                message = null; if (keep()) draw(); else current.run = null;
            } }, h('div', { class: 'go-form' }, field(team ? t('Komandas nosaukums', 'Team name') : t('Vārds un uzvārds', 'Name'), name), team && field(t('Dalībnieki, katrs savā rindā', 'Members, one per line'), members)), error, h('button', { type: 'submit', class: 'primary lg' }, t('Tālāk', 'Next')))];
    }
    function readyView() {
        const { task, run } = current, list = h('ul', { class: 'go-ready', 'aria-live': 'polite' }), file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { try { await getMap(task, file.files[0]); offline = null; draw(); } catch (e) { say(explain(e), true); } } });
        const line = (ok, text) => h('li', { class: ok === true ? 'ok' : ok === null ? 'wait' : 'bad' }, text);
        const paint = () => {
            if (!offline) { list.replaceChildren(line(null, t('Pārbauda, vai viss vajadzīgais ir telefonā…', 'Checking that everything is on the phone…'))); return; }
            list.replaceChildren(line(offline.app && offline.store, offline.app && offline.store ? t('Programma un distance ir telefonā. Atzīmēties varēs arī bez interneta.', 'The app and the course are on the phone. You can mark without internet.') : t('Programmu neizdevās sagatavot darbam bez interneta. Neaizveriet šo lapu distances laikā.', 'The app could not be prepared for work without internet. Do not close this page during the course.')),
                ...(offline.map === 'ready' ? [line(true, t('Karte ir telefonā.', 'The map is on the phone.'))] : offline.map === 'online' ? [line(false, t('Karte nāk no interneta. Vietās bez sakariem tā nerādīsies, tāpēc ņemiet līdzi izdrukātu karti.', 'The map comes from the internet. It will not show without a connection, so take a printed map.'))] : offline.map === 'missing' ? [line(false, t('Vajag kartes failu, ko nosūtīja vadītājs.', 'The map file from your instructor is needed.'))] : offline.map === 'bad' ? [line(false, t('Karti neizdevās atvērt. Pasakiet vadītājam.', 'The map could not be opened. Tell your instructor.'))] : []));
            begin.disabled = offline.map === 'missing' || offline.map === 'bad';
        };
        const byCode = task.r.startBy === 'code';
        const begin = button(byCode ? t('Skenēt starta zīmi', 'Scan the start sign') : t('Sākt distanci', 'Start the course'), () => byCode ? scan(async v => { await take(v); draw(); }) : register({ point: task.s[0][1] }, 'button', '').then(draw), 'primary lg', { disabled: true, 'data-run': 'start' });
        paint();
        if (!offline) check(task).then(x => { if (current?.task.id === task.id) { offline = x; if (list.isConnected) draw(); } });
        if (model.taskGps(task) || task.r.showPosition) startGps();
        return [h('h1', {}, task.n), h('p', { class: 'muted' }, run.name + ' · ' + run.pid), note(), h('section', { class: 'card' }, h('h2', {}, t('Gatavība', 'Readiness')), list, file, offline?.map === 'missing' && button(t('Izvēlēties kartes failu', 'Choose the map file'), () => file.click(), 'primary'),
            model.taskGps(task) && h('div', { id: 'gps', class: 'notice' })), h('section', { class: 'card' }, h('h2', {}, t('Noteikumi', 'Rules')), facts(task), h('p', { class: 'muted' }, t('Laiks sākas tikai tad, kad atzīmējat startu.', 'The clock starts only when you mark the start.')), begin,
                byCode && task.r.codeOk && button(t('Ierakstīt starta kodu', 'Type the start code'), () => typeCode(async code => { await register({ code }, 'code', code); draw(); })), button(t('Mainīt vārdu', 'Change the name'), () => { current.name = run.name; current.run = null; draw(); }, 'ghost'))];
    }
    function stopRows() {
        const { task, run } = current, seen = new Map(run.visits.map(v => [v.stopId, v]));
        return h('ol', { class: 'go-progress' }, task.s.map(([id, point, role, points], i) => { const v = seen.get(id); return h('li', { class: v ? 'done' : '' }, h('b', {}, model.stopName(task, i)), h('span', {}, role === 2 && task.s[0][1] === point ? t('Finišs', 'Finish') : task.p[point].l), valued(task) && role === 1 && h('span', { class: 'muted' }, points + ' p.'), h('span', { class: 'go-when' }, v ? model.time(v.elapsedSec) + ' · ' + words(model.METHOD[v.method]) : '')); }));
    }
    function runView() {
        const { task, run } = current, next = model.nextIndex(task, run), left = model.missing(task, run).length, total = task.s.filter(s => s[2] === 1).length, points = task.s.filter(s => s[2] === 1 && run.visits.some(v => v.stopId === s[0])).reduce((n, s) => n + s[3], 0);
        const limit = (task.r.limitMin || task.r.durationMin) * 60, clock = h('strong', { class: 'go-clock', role: 'timer', hidden: !task.r.showClock }), rest = h('span', { class: 'muted', hidden: !task.r.showClock });
        const paint = () => { const s = Math.max(0, Math.floor((Date.now() - run.started) / 1000)), late = s > limit; clock.textContent = model.time(s); rest.textContent = late ? t('Atļautais laiks pārsniegts par ', 'Over the allowed time by ') + model.time(s - limit) : t('Atlicis ', 'Left ') + model.time(limit - s); clock.classList.toggle('late', late); };
        paint(); tick = setInterval(() => { paint(); if (model.taskGps(task)) { paintGps(); askAgain(); } }, 1000);
        if (model.taskGps(task) || task.r.showPosition) startGps();
        lockScreen();
        const canvas = h('div', { class: 'go-map' }), bar = h('div', { class: 'row go-tools' });
        if (task.mp && mapOpen) requestAnimationFrame(() => showMap(canvas, task, { bar }));
        const finishByButton = task.r.finishBy === 'button' && (next < 0 || next === task.s.length - 1) && (task.r.earlyFinish || !model.required(task, run).length);
        const finish = () => ask({ title: t('Beigt distanci?', 'Finish the course?'), text: left ? t('Vēl nav apmeklēti kontrolpunkti: ', 'Controls not visited yet: ') + left + '.' : '', ok: t('Beigt', 'Finish'), cancel: t('Turpināt distanci', 'Continue the course'), run: () => end(false) });
        return [h('section', { class: 'card go-now' }, h('div', { class: 'row' }, clock, h('div', { class: 'spacer' }), h('span', { class: 'go-count' }, (total - left) + ' / ' + total + ' KP' + (valued(task) ? ' · ' + points + ' p.' : ''))), rest,
                next >= 0 ? h('div', { class: 'go-next' }, h('small', {}, t('Nākamais', 'Next')), h('b', {}, model.stopName(task, next)), h('span', {}, task.p[task.s[next][1]].l)) : h('p', { class: 'go-next' }, left ? t('Izvēlieties nākamo punktu paši.', 'Choose the next control yourself.') : t('Visi punkti apmeklēti. Dodieties uz finišu.', 'All controls visited. Go to the finish.'))), note(),
            model.taskGps(task) && h('div', { id: 'gps', class: 'notice' }),
            h('div', { class: 'go-do' }, task.s.some(s => model.taskCheck(task, s) !== 'gps') && button(t('Skenēt punkta kodu', 'Scan the control code'), () => scan(async v => { await take(v); draw(); }), 'primary lg', { 'data-run': 'scan' }), task.r.codeOk && button(t('Ierakstīt kodu', 'Type the code'), () => typeCode(async code => { await register({ code }, 'code', code); draw(); }), task.r.check === 'gps' ? '' : 'lg', { 'data-run': 'code' }),
                finishByButton && button(t('Finišēt', 'Finish'), finish, 'primary lg', { 'data-run': 'finish' }), task.mp && button(mapOpen ? t('Aizvērt karti', 'Close the map') : t('Atvērt karti', 'Open the map'), () => { mapOpen = !mapOpen; draw(); }, 'lg')),
            task.mp && mapOpen && [bar, canvas], h('section', { class: 'card' }, h('h2', {}, t('Punkti', 'Controls')), stopRows()),
            h('p', { class: 'go-center' }, button(t('Beigt agrāk', 'Stop early'), () => ask({ title: t('Beigt distanci agrāk?', 'Stop the course early?'), text: t('Rezultātā būs redzams, ka distance nav pabeigta. Turpināt vairs nevarēs.', 'The result will show that the course was not finished. You cannot continue afterwards.'), ok: t('Beigt agrāk', 'Stop early'), cancel: t('Turpināt distanci', 'Continue the course'), run: () => end(true) }), 'ghost', { 'data-run': 'retire' }))];
    }
    function end(retired) { model.stop(current.task, current.run, Date.now(), retired); current.run.closed = Date.now(); keep(); stopGps(); message = null; draw(); send(); }
    async function doneView() {
        const { task, run } = current, text = await packed(), total = task.s.filter(s => s[2] === 1).length, left = model.missing(task, run).length, { sent } = run, shortBox = h('div', {});
        const again = () => ask({ title: t('Sākt jaunu mēģinājumu?', 'Start a new attempt?'), text: (sent ? '' : t('Pārliecinieties, ka vadītājs rezultātu ir saņēmis. ', 'Make sure the instructor has received the result. ')) + t('Iepriekšējais mēģinājums paliek šajā telefonā.', 'The previous attempt stays on this phone.'), ok: t('Jauns mēģinājums', 'New attempt'), run: () => { current.done = [...current.done, run].slice(-20); current.run = null; message = null; offline = null; keep(); draw(); } });
        const short = button(t('Rādīt īso kodu', 'Show a short code'), async () => { short.disabled = true; try { shortBox.replaceChildren(h('p', { class: 'go-code' }, await routeShortcode.provider.put(text, { kind: 'submission' })), h('p', { class: 'muted' }, t('Nosauciet kodu vadītājam. Derīgs 30 minūtes, vienu reizi.', 'Tell the code to your instructor. Valid for 30 minutes, once.'))); } catch (e) { say(e.message, true); } short.disabled = false; });
        return [h('h1', {}, run.events.some(e => e.k === 'retired') ? t('Distance beigta agrāk', 'Course stopped early') : t('Distance pabeigta', 'Course finished')), h('p', { class: 'muted' }, task.n + ' · ' + run.name + ' · ' + run.pid), note(),
            h('section', { class: 'card go-now' }, task.r.showResult !== 'none' && h('strong', { class: 'go-clock' }, model.time(run.finishSec)), task.r.showResult !== 'none' && h('p', {}, t('Apmeklēti kontrolpunkti: ', 'Controls visited: ') + (total - left) + ' / ' + total), h('p', { class: 'muted' }, t('Galīgo rezultātu apstiprina vadītājs.', 'The instructor confirms the final result.'))),
            h('section', { class: 'card' }, h('h2', {}, t('Nododiet rezultātu', 'Hand over the result')), task.ib && h('div', { class: 'notice ' + (sent ? 'ok' : 'warn'), 'data-run': 'sent' }, h('p', {}, sent?.done ? t('Vadītājs rezultātu ir saņēmis.', 'The instructor has received the result.') : sent ? t('Rezultāts nosūtīts. Gaida, kad vadītājs to saņems.', 'The result is sent. Waiting for the instructor to receive it.') : run.sendError === 'closed' ? t('Internetā šo rezultātu vairs nepieņem. Parādiet QR kodu vadītājam.', 'This result is no longer accepted online. Show the QR code to your instructor.') : t('Rezultāts vēl nav nosūtīts. Tas tiks nosūtīts, tiklīdz būs internets, vai parādiet QR kodu.', 'The result is not sent yet. It will be sent when there is internet, or show the QR code.')),
                    !sent?.done && button(sent ? t('Pārbaudīt', 'Check') : t('Nosūtīt', 'Send'), () => { if (navigator.onLine === false) say(t('Nav interneta. Parādiet QR kodu.', 'No internet. Show the QR code.'), true); else send(); })),
                h('p', {}, t('Parādiet šo kodu vadītājam. Tas darbojas arī bez interneta.', 'Show this code to your instructor. It works without internet.')), routeGoUI.movingQr(text, t('Rezultāta QR kods', 'Result QR code')),
                h('div', { class: 'row go-actions' }, button(t('Kopēt rezultāta kodu', 'Copy the result code'), async () => say(await routeGoUI.copyText(text) ? t('Nokopēts. Nosūtiet to vadītājam ziņā.', 'Copied. Send it to your instructor in a message.') : t('Neizdevās nokopēt.', 'Could not copy.')), '', { 'data-run': 'copy', 'data-link': text }), routeShortcode.url && short), shortBox),
            task.r.showResult === 'full' && h('section', { class: 'card' }, h('h2', {}, t('Punkti', 'Controls')), stopRows()), (!task.r.attempts || current.done.length + 1 < task.r.attempts) && h('p', { class: 'go-center' }, button(t('Jauns mēģinājums', 'New attempt'), again, 'ghost', { 'data-run': 'again' }))];
    }

    // ---- Izvietotājs
    async function placeSign(box, token) {
        const hash = await model.tokenHash(box.place.cid, token), p = box.place.p.find(x => x.q === hash);
        if (!p) throw Error(t('Šī zīme nav no šīs distances.', 'This sign is not from this course.'));
        box.placed[p.id] = { at: Date.now(), checked: true };
        message = ['ok', (p.n || 'KP') + t(' ir izvietots, kods pārbaudīts.', ' is placed and its code checked.')];
        write('place:' + box.place.id, box); goTo('place/' + box.place.id);
    }
    let shown = '';
    function placeView(id) {
        const box = read('place:' + id); if (!box) return homeView();
        const { place, placed } = box; model.checkPlacing(place);
        const change = (p, value) => { if (value) placed[p.id] = { at: Date.now(), checked: false }; else delete placed[p.id]; write('place:' + id, box); draw(); }, count = place.p.filter(p => placed[p.id]).length, report = h('div', {});
        const canvas = h('div', { class: 'go-map' });
        if (place.mp && shown) requestAnimationFrame(() => showMap(canvas, place, { focus: shown }));
        const pack = () => submitText({ schema: 'go.placed', v: 1, task: place.id, courseId: place.cid, placed }, place.ek);
        return [h('h1', {}, place.n), h('p', { class: 'muted' }, t('Zīmju izvietošana. Šajā lapā ir visi punkti, tāpēc nerādiet to dalībniekiem.', 'Placing the signs. This page has all points, so do not show it to participants.')), note(),
            h('section', { class: 'card go-now' }, h('strong', { class: 'go-clock' }, count + ' / ' + place.p.length), h('p', {}, t('zīmes izvietotas', 'signs placed')), button(t('Pārbaudīt zīmi ar kameru', 'Check a sign with the camera'), () => scan(take), 'primary lg')),
            place.mp && shown && canvas,
            place.p.map(p => h('section', { class: 'card go-place', 'data-point': p.n }, h('div', { class: 'row' }, h('h2', {}, p.n || 'KP'), h('div', { class: 'spacer' }), placed[p.id] ? chip(placed[p.id].checked ? t('Izvietots un pārbaudīts', 'Placed and checked') : t('Izvietots', 'Placed'), 'ok') : chip(t('Nav izvietots', 'Not placed'), 'warn')), p.l && h('p', {}, p.l), p.c && h('p', {}, t('Marķējums: ', 'Marking: ') + p.c), p.d && h('p', { class: 'muted go-note' }, p.d),
                h('div', { class: 'row go-actions' }, button(placed[p.id] ? t('Atcelt', 'Undo') : t('Atzīmēt kā izvietotu', 'Mark as placed'), () => change(p, !placed[p.id]), placed[p.id] ? 'ghost' : 'primary'), place.mp && button(t('Vieta kartē', 'Place on the map'), () => { shown = p.n; draw().then(() => document.querySelector('.go-map')?.scrollIntoView({ block: 'center' })); })))),
            h('section', { class: 'card' }, h('h2', {}, t('Ziņot vadītājam', 'Report to the instructor')), h('div', { class: 'row go-actions' }, button(t('Rādīt QR', 'Show the QR'), async () => report.replaceChildren(routeGoUI.movingQr(await pack(), t('Izvietošanas QR kods', 'Placing QR code'))), 'primary', { disabled: !count }),
                button(t('Kopēt kodu', 'Copy the code'), async e => { const text = await pack(); e.target.dataset.link = text; say(await routeGoUI.copyText(text) ? t('Nokopēts.', 'Copied.') : t('Neizdevās nokopēt.', 'Could not copy.')); }, '', { disabled: !count, 'data-run': 'placed' }),
                place.ib && routeShortcode.url && button(t('Nosūtīt', 'Send'), async () => { try { const text = await pack(), out = await routeShortcode.call({ action: 'inbox.put', inbox: place.ib, id: await itemId(text), text, hint: 'work' }); if (!out?.ok) throw Error(t('Neizdevās nosūtīt. Izmantojiet QR.', 'Could not send. Use the QR.')); say(t('Nosūtīts.', 'Sent.')); } catch (e) { say(e.message, true); } }, '', { disabled: !count })), report)];
    }

    let turn = 0;
    const goTo = hash => { const next = '#' + hash; if (location.hash === next) draw(); else { history.replaceState(null, '', next); draw(); } };
    // Adresē vēl ir neapstrādāts kods: lapu zīmēs tas, kas to apstrādā.
    const CODE = /^#(go=1&|kp=|code=)/;
    async function draw() {
        if (CODE.test(location.hash)) return;
        const mine = ++turn, [kind, id] = location.hash.slice(1).split('/');
        clearInterval(tick); closeMap();
        let body;
        try {
            if (kind === 'run' && id) {
                if (current?.task.id !== id) { current = open(id); offline = null; }
                body = !current ? homeView() : !current.run ? joinView() : current.run.status === 'ready' ? readyView() : current.run.status === 'running' ? runView() : await doneView();
            } else { current = null; stopGps(); body = kind === 'place' && id ? placeView(id) : homeView(); }
        } catch (e) { if (!e?.code) console.error(e); body = [h('section', { class: 'card' }, h('h1', {}, t('Neizdevās atvērt', 'Could not open')), h('p', {}, explain(e)), link(t('Sākumlapa', 'Home'), '#'))]; }
        if (mine !== turn) return;
        root.replaceChildren(...body.flat(3).filter(Boolean));
        paintGps();
    }
    // Starta vai KP kods adresē: to izmanto un adresi notīra, lai atkārtota atvēršana neko nepieliktu.
    async function arrive() {
        message = null;
        if (CODE.test(location.hash)) {
            const value = location.hash;
            history.replaceState(null, '', current ? '#run/' + current.task.id : '#');
            try { await take(value); } catch (e) { message = ['bad', explain(e)]; goTo(''); root.prepend(note()); }
        } else await draw();
    }
    // Divas cilnes ar vienu distanci: otras cilnes atzīmes nedrīkst pārrakstīt.
    addEventListener('storage', e => { if (current && e.key === PREFIX + 'run:' + current.task.id && e.newValue) { current = open(current.task.id); draw(); } });
    addEventListener('hashchange', arrive);
    worker('route-go:check');
    arrive().then(() => { if (current?.run?.status === 'done') send(); });
});
