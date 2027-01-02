// RoutePlay: dalībnieka praktiskās izpildes vide. Vadītāja koda te nav. Atzīmes, laiku, GPS, glabāšanu un nodošanu dara RouteGo kopīgais
// `session.js` un `model.js`; te ir tikai skati: karte, kompass, praktiskā darbība un finišs.
document.addEventListener('DOMContentLoaded', () => {
    const { h, t, en, button, link, chip, field, ask } = routeGoUI, model = routeGoModel, link2 = routeGoMapLink;
    routeGoUI.header('routemaster:routego:v1:language');
    const root = document.getElementById('main'), status = h('p', { class: 'go-status', role: 'status' }), dock = h('div', { class: 'play-dock', hidden: true }), foot = h('footer', { class: 'foot', id: 'foot' });
    foot.innerHTML = routeGoKit.footer('RoutePlay V' + routeGoKit.version, en(), routeGoUI.browser(), '', true);
    foot.append(button(t('Par datiem', 'About the data'), privacy, 'ghost sm'));
    root.after(status, foot, dock);
    const say = (text, bad = false) => { status.textContent = text; status.classList.toggle('bad', bad); clearTimeout(say.timer); if (text) say.timer = setTimeout(() => { status.textContent = ''; }, bad ? 9000 : 5000); };
    const base = location.href.split(/[?#]/)[0];
    let tick = 0, tab = 'course', full = false, turned = false, doing = '', install = null, permissions = {}, loading = null;
    const S = routeGoSession({ app: 'play', base, submitBase: routeGoKit.home, say, draw: () => draw(), goTo: hash => goTo(hash), placing: () => { throw Error(t('Šī saite ir zīmju izvietotājam. Atveriet to RouteGo lapā.', 'This link is for the person placing the signs. Open it in RouteGo.')); } });
    const compass = routePlayCompass.create(() => paintCompass());
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; if (!S.current) draw(); });
    addEventListener('online', () => paintNet()); addEventListener('offline', () => paintNet());

    function privacy() {
        ask({ title: t('Par datiem', 'About the data'), ok: t('Sapratu', 'OK'), cancel: t('Aizvērt', 'Close'), run: () => {}, text: t('Vārds, atzīmes, laiks un atbildes glabājas šajā telefonā. Vadītājam tos nododat Jūs ar QR kodu, īso kodu vai pogu «Nosūtīt»; saturu var atvērt tikai vadītājs. Kamera, GPS un kompass darbojas tikai tad, kad tos lietojat. Jūsu ceļu neieraksta: pie GPS atzīmes saglabā tikai attālumu līdz punktam un mērījuma precizitāti. Ja ir internets, telefona pulksteni salīdzina ar servera laiku.',
            'Your name, marks, time and answers are kept on this phone. You hand them to the instructor with a QR code, a short code or the “Send” button; only the instructor can open them. The camera, GPS and compass work only while you use them. Your track is not recorded: a GPS mark keeps only the distance to the control and the accuracy. When there is internet, the phone clock is compared with the server time.') });
    }
    const progress = x => !x.run ? t('Nav sākta', 'Not started') : { ready: t('Gatava startam', 'Ready to start'), running: t('Iesākta', 'In progress'), done: x.run.sent?.done ? t('Nodota', 'Handed over') : t('Pabeigta', 'Finished') }[x.run.status];
    function homeView() {
        const saved = S.all('run'), input = h('input', { type: 'text', autocapitalize: 'characters', autocomplete: 'off', 'aria-label': t('Starta kods vai saite', 'Start code or link'), 'data-run': 'open', placeholder: t('Starta kods vai saite', 'Start code or link') });
        return [h('h1', {}, t('Praktiskā distance', 'Practical course')), S.note(), h('section', { class: 'card' }, h('p', {}, t('Noskenējiet starta kodu, ko iedeva vadītājs. Konts nav vajadzīgs.', 'Scan the start code from your instructor. No account is needed.')), button(t('Skenēt starta kodu', 'Scan the start code'), () => S.scan(S.take), 'primary lg'),
            h('form', { class: 'row go-actions', onsubmit: async e => { e.preventDefault(); try { await S.take(input.value); } catch (problem) { say(S.explain(problem), true); } } }, input, h('button', { type: 'submit' }, t('Atvērt', 'Open')))),
            saved.length > 0 && h('section', { class: 'card' }, h('h2', {}, t('Šajā telefonā', 'On this phone')), h('ul', { class: 'go-rows' }, saved.map(x => h('li', {}, h('div', {}, h('b', {}, x.task.n), h('span', { class: 'muted' }, x.run?.name ? ' · ' + x.run.name : '')), chip(progress(x), x.run?.status === 'running' ? 'warn' : ''), link(x.run?.status === 'running' ? t('Turpināt', 'Continue') : t('Atvērt', 'Open'), '#run/' + x.task.id))))),
            install && h('section', { class: 'card' }, h('p', {}, t('RoutePlay var pievienot telefona sākuma ekrānam.', 'RoutePlay can be added to the home screen.')), button(t('Pievienot', 'Add'), () => { install.prompt(); install = null; draw(); }))];
    }
    function joinView() {
        const { task } = S.current, team = task.r.who === 'team', name = h('input', { type: 'text', maxlength: 60, autocomplete: 'off', value: S.current.name || '', required: true, 'data-run': 'name' }), members = team && h('textarea', { rows: 3, maxlength: 1200, 'data-run': 'members' }), error = h('p', { class: 'field-err', role: 'alert' });
        return [h('h1', {}, task.n), S.note(), task.d && h('section', { class: 'card go-note' }, h('p', {}, task.d)), h('section', { class: 'card' }, h('h2', {}, t('Noteikumi', 'Rules')), S.facts(task)),
            h('form', { class: 'card', onsubmit: e => {
                e.preventDefault();
                if (!name.value.trim()) { error.textContent = t('Ierakstiet vārdu.', 'Enter a name.'); return; }
                S.current.run = model.newRun(task, { name: name.value, members: members ? members.value.split(/[\n,;]/) : [] }, Date.now());
                S.message = null; if (S.keep()) draw(); else S.current.run = null;
            } }, h('div', { class: 'go-form' }, field(team ? t('Komandas nosaukums', 'Team name') : t('Vārds un uzvārds', 'Name'), name), team && field(t('Dalībnieki, katrs savā rindā', 'Members, one per line'), members)), error, h('button', { type: 'submit', class: 'primary lg' }, t('Tālāk', 'Next')))];
    }

    // ---- Gatavība: programma, krātuve, karte, kamera, GPS un kompass. Raksta tikai to, kas pārbaudīts.
    const needsCamera = task => task.r.startBy === 'code' || task.r.finishBy === 'code' || task.s.some(s => model.taskCheck(task, s) !== 'gps'), needsGps = task => model.taskGps(task) || task.r.showPosition;
    async function askCamera() {
        try { const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); media.getTracks().forEach(x => x.stop()); permissions.camera = 'ok'; }
        catch (e) { permissions.camera = e.name === 'NotAllowedError' ? 'denied' : 'none'; }
        draw();
    }
    async function fetchMap(from) {
        const { task } = S.current, note = document.getElementById('map-progress'); loading = true;
        try {
            const file = await link2.download(from, (n, total) => { if (note) note.textContent = t('Lejupielādē: ', 'Downloading: ') + (n / 1e6).toFixed(1) + (total ? t(' no ', ' of ') + (total / 1e6).toFixed(1) : '') + ' MB'; });
            await S.getMap(task, file); S.offline = null; say(t('Karte ir telefonā.', 'The map is on the phone.'));
        } catch (e) { say(link2.explain(e, en()) || S.explain(e), true); } finally { loading = null; draw(); }
    }
    function readyView() {
        const { task, run } = S.current, o = S.offline, file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { try { await S.getMap(task, file.files[0]); S.offline = null; draw(); } catch (e) { say(S.explain(e), true); } } });
        const line = (state, text, ...more) => h('li', { class: { ok: 'ok', wait: 'wait', bad: 'bad' }[state] }, text, ...more), from = S.current.link && link2.unpack(S.current.link), byCode = task.r.startBy === 'code';
        const begin = button(byCode ? t('Skenēt starta zīmi', 'Scan the start sign') : t('Sākt distanci', 'Start the course'), () => byCode ? S.scan(async v => { await S.take(v); draw(); }) : S.register({ point: task.s[0][1] }, 'button', '').then(draw), 'primary lg', { disabled: !o || ['missing', 'bad', 'engine'].includes(o.map), 'data-run': 'start' });
        if (!o) S.check(task).then(x => { if (S.current?.task.id === task.id) { S.offline = x; draw(); } });
        if (needsGps(task)) S.startGps();
        const camera = permissions.camera;
        return [h('h1', {}, task.n), h('p', { class: 'muted' }, run.name + ' · ' + run.pid), S.note(), h('section', { class: 'card' }, h('h2', {}, t('Gatavība', 'Readiness')), h('ul', { class: 'go-ready', 'aria-live': 'polite' },
            !o ? line('wait', t('Pārbauda, vai viss vajadzīgais ir telefonā…', 'Checking that everything is on the phone…')) : [
                line(o.app ? 'ok' : 'bad', o.app ? t('Programma un distance ir telefonā. Atzīmēties varēs arī bez interneta.', 'The app and the course are on the phone. You can mark without internet.') : t('Programmu neizdevās sagatavot darbam bez interneta. Neaizveriet šo lapu distances laikā.', 'The app could not be prepared for work without internet. Do not close this page during the course.')),
                line(o.store ? 'ok' : 'bad', o.store ? t('Atzīmes glabāsies šajā telefonā.', 'Your marks will be kept on this phone.') : t('Telefonā nepietiek vietas atzīmēm, vai arī tas neļauj saglabāt datus. Atbrīvojiet vietu vai aizveriet privāto logu un pārbaudiet vēlreiz. ', 'The phone has too little space for your marks or does not allow data to be saved. Free some space or leave the private window and check again. '), !o.store && button(t('Pārbaudīt vēlreiz', 'Check again'), () => { S.offline = null; draw(); }, 'sm', { 'data-run': 'recheck' })),
                o.map === 'ready' && line('ok', t('Karte ir telefonā.', 'The map is on the phone.')), o.map === 'online' && line('bad', t('Karte nāk no interneta. Vietās bez sakariem tā nerādīsies, tāpēc ņemiet līdzi izdrukātu karti.', 'The map comes from the internet. It will not show without a connection, so take a printed map.')),
                o.map === 'engine' && line('bad', t('Karte ir telefonā, bet to vēl nevar parādīt. Vajag internetu. ', 'The map is on the phone but cannot be shown yet. Internet is needed. '), button(t('Pārbaudīt vēlreiz', 'Check again'), () => { S.offline = null; draw(); }, 'sm', { 'data-run': 'recheck-map' })),
                o.map === 'missing' && line('bad', from ? t('Karte vēl nav telefonā. Lejupielādējiet to, kamēr ir internets.', 'The map is not on the phone yet. Download it while there is internet.') : t('Vajag kartes failu, ko nosūtīja vadītājs.', 'The map file from your instructor is needed.')), o.map === 'bad' && line('bad', t('Karti neizdevās atvērt. Pasakiet vadītājam.', 'The map could not be opened. Tell your instructor.'))],
            needsCamera(task) && (camera === 'ok' ? line('ok', t('Kamera strādā.', 'The camera works.')) : line(camera ? 'bad' : 'wait', camera ? t('Kamera nav pieejama. ', 'The camera is not available. ') + (task.r.codeOk ? t('Varēsiet lietot rakstīto kodu zem QR.', 'You can use the written code under the QR.') : t('Atļaujiet to pārlūka iestatījumos.', 'Allow it in the browser settings.')) : t('Kamera vēl nav pārbaudīta. ', 'The camera has not been checked yet. '), button(t('Pārbaudīt kameru', 'Check the camera'), askCamera, 'sm', { 'data-run': 'camera' })))),
            file, o?.map === 'missing' && h('div', { class: 'go-actions' }, from && h('p', { class: 'muted' }, t('Karti ņems no ', 'The map comes from ') + link2.host(from.url) + t('. Šī vietne redzēs Jūsu interneta adresi.', '. That site will see your internet address.')), from && button(t('Lejupielādēt karti', 'Download the map'), () => fetchMap(from), 'primary lg', { disabled: !!loading, 'data-run': 'mapload' }), h('p', { id: 'map-progress', class: 'muted', role: 'status' }), button(t('Izvēlēties kartes failu', 'Choose the map file'), () => file.click(), from ? 'ghost' : 'primary lg', { 'data-run': 'mapfile' })),
            needsGps(task) && h('div', { id: 'gps', class: 'notice' })),
            h('section', { class: 'card' }, h('h2', {}, t('Noteikumi', 'Rules')), S.facts(task), h('p', { class: 'muted' }, t('Laiks sākas tikai tad, kad atzīmējat startu.', 'The clock starts only when you mark the start.')), begin, byCode && task.r.codeOk && button(t('Ierakstīt starta kodu', 'Type the start code'), () => S.typeCode(async code => { await S.register({ code }, 'code', code); draw(); })),
                button(t('Mainīt vārdu', 'Change the name'), () => { S.current.name = run.name; S.current.run = null; draw(); }, 'ghost'))];
    }

    // ---- Distance
    const hasMap = task => !!task.mp, hasCompass = task => task.r.sensorCompass, hasCalc = task => !!task.r.calc?.length;
    function openTasks() { const { task, run } = S.current; return model.openActions(task, run); }
    function clockCard() {
        const { task, run } = S.current, limit = (task.r.limitMin || task.r.durationMin) * 60, clock = h('strong', { class: 'go-clock', role: 'timer', hidden: !task.r.showClock }), rest = h('span', { class: 'muted', hidden: !task.r.showClock }), calm = h('p', { class: 'play-neutral', hidden: true, role: 'status' }), net = h('span', { class: 'chip', id: 'net' });
        const total = task.s.filter(s => s[2] === 1).length, left = model.missing(task, run).length, points = task.s.filter(s => s[2] === 1 && run.visits.some(v => v.stopId === s[0])).reduce((n, s) => n + s[3], 0);
        const paint = () => {
            const c = model.clock(task, run, Date.now()), late = c.net > limit;
            clock.textContent = model.time(c.net); clock.classList.toggle('late', late); rest.textContent = (late ? t('Atļautais laiks pārsniegts par ', 'Over the allowed time by ') + model.time(c.net - limit) : t('Atlicis ', 'Left ') + model.time(limit - c.net)) + (c.neutral ? ' · ' + t('kopā ar neitrālo ', 'with neutral time ') + model.time(c.gross) : '');
            calm.hidden = !c.left; if (c.left) calm.textContent = t('Neitrālais laiks: pulkstenis stāv vēl ', 'Neutral time: the clock is stopped for ') + model.time(c.left);
            for (const x of document.querySelectorAll('[data-limit]')) { const sec = +x.dataset.limit - (Math.round((Date.now() - run.started) / 1000) - +x.dataset.from); x.textContent = sec >= 0 ? t('Uzdevumam atlicis ', 'Time left for the task: ') + model.time(sec) : t('Uzdevuma laiks pārsniegts. Atbildi vēl var iesniegt.', 'The task time is over. You can still submit the answer.'); }
        };
        requestAnimationFrame(paint); paint(); tick = setInterval(() => { paint(); if (needsGps(task)) S.paintGps(); }, 1000);
        return h('section', { class: 'card go-now play-now' }, h('div', { class: 'row' }, clock, h('div', { class: 'spacer' }), net, h('span', { class: 'go-count' }, (total - left) + ' / ' + total + ' KP' + (S.valued(task) ? ' · ' + points + ' p.' : ''))), rest, calm, S.unsaved && h('div', { class: 'play-unsaved' }, h('span', {}, t('Pēdējā atzīme vēl nav saglabāta.', 'The last mark is not saved yet.')), button(t('Saglabāt vēlreiz', 'Save again'), () => S.retry(), 'sm', { 'data-run': 'save-now' })));
    }
    function paintNet() { const x = document.getElementById('net'); if (x) { const on = navigator.onLine !== false; x.textContent = on ? t('Ir internets', 'Online') : t('Bez interneta', 'Offline'); x.title = t('Atzīmes glabājas telefonā.', 'Marks are kept on the phone.'); } }
    function nextCard() {
        const { task, run } = S.current, next = model.nextIndex(task, run), left = model.missing(task, run).length;
        return h('section', { class: 'card play-next' }, next >= 0 ? h('div', { class: 'go-next' }, h('small', {}, t('Nākamais', 'Next')), h('b', {}, model.stopName(task, next)), h('span', {}, task.p[task.s[next][1]].l)) : h('p', { class: 'go-next' }, left ? t('Izvēlieties nākamo punktu paši.', 'Choose the next control yourself.') : t('Visi punkti apmeklēti. Dodieties uz finišu.', 'All controls visited. Go to the finish.')));
    }
    function begin(action) { const { run } = S.current; model.beginAction(run, action, Date.now()); S.keep(); doing = action.stopId; S.message = null; draw(); scrollTo(0, 0); }
    function tasksCard() {
        const { task, run } = S.current, open = openTasks(), closed = task.s.map((s, i) => model.actionAt(task, i)).filter(a => a && !open.some(o => o.stopId === a.stopId) && model.triesOf(run, a.stopId).length);
        if (!open.length && !closed.length) return null;
        return h('section', { class: 'card' }, h('h2', {}, t('Praktiskie uzdevumi', 'Practical tasks')), h('ul', { class: 'go-rows' }, open.map(a => h('li', {}, h('div', {}, h('b', {}, model.stopName(task, a.index)), ' · ' + routePlayAction.title(a.id, a.revision)), a.must && chip(t('Obligāts', 'Mandatory'), 'warn'), button(model.triesOf(run, a.stopId).length ? t('Turpināt', 'Continue') : t('Sākt uzdevumu', 'Start the task'), () => begin(a), 'primary', { 'data-action': 'open', 'data-stop': a.stopId }))),
            closed.map(a => { const mine = model.triesOf(run, a.stopId), last = mine.at(-1); return h('li', {}, h('div', {}, h('b', {}, model.stopName(task, a.index)), ' · ' + routePlayAction.title(a.id, a.revision)), chip(last.status === 'skipped' ? t('Izlaists', 'Skipped') : t('Iesniegts', 'Submitted'), last.status === 'skipped' ? '' : 'ok'), last.status === 'answered' && routePlayAction.triesLeft(a.id, a.revision, mine.length) > 0 && button(t('Mēģināt vēlreiz', 'Try again'), () => begin(a), '', { 'data-action': 'again' })); })));
    }
    function actionView() {
        const { task, run } = S.current, action = task.s.map((s, i) => model.actionAt(task, i)).find(a => a?.stopId === doing), entry = action && model.triesOf(run, doing).find(a => a.status === 'open');
        if (!entry) { doing = ''; return null; }
        return [h('h1', {}, model.stopName(task, action.index)), clockCard(), routePlayAction.view({ entry, must: action.must,
            draft: answer => { entry.answer = String(answer).slice(0, 500); S.keep(); }, later: () => { doing = ''; draw(); },
            done: (state, answer) => { if (!model.closeAction(run, action, { status: state, answer }, Date.now())) return; doing = ''; S.message = ['ok', state === 'skipped' ? t('Uzdevums izlaists.', 'The task is skipped.') : t('Uzdevums iesniegts. Turpiniet distanci.', 'The task is submitted. Continue the course.')]; S.keep(); S.signal('ok'); draw(); } })];
    }
    function mapPanel() {
        const { task, run } = S.current, canvas = h('div', { class: 'go-map' }), bar = h('div', { class: 'row go-tools' }), box = h('div', { class: 'play-map' + (full ? ' full' : '') + (turned ? ' turned' : '') });
        const again = () => { requestAnimationFrame(() => S.view?.resize()); };
        const point = model.nextIndex(task, run), known = task.r.showNext && point >= 0 && task.mp.i?.[task.s[point][1]] >= 0;
        box.append(...[h('div', { class: 'row play-mapbar' }, button(full ? t('Samazināt', 'Smaller') : t('Pa visu ekrānu', 'Full screen'), () => { full = !full; draw(); }, '', { 'data-map': 'full' }), button(t('Visa karte', 'Whole map'), () => S.view?.fit(), '', { 'data-map': 'fit' }), known && button(t('Nākamais KP', 'Next control'), S.showNextPoint, '', { 'data-map': 'next' }),
            task.r.mapTurn && button(turned ? t('Ziemeļi augšā', 'North up') : t('Pagriezt pēc virziena', 'Turn by direction'), async () => { turned = !turned; if (turned) await compass.start(); draw(); }, '', { 'aria-pressed': String(turned), 'data-map': 'turn' })), turned && h('p', { class: 'muted', id: 'turn-note' }), h('div', { class: 'play-frame' }, canvas), !turned && bar].filter(Boolean));
        const from = S.current.link && link2.unpack(S.current.link), lost = () => from && h('div', {}, button(t('Lejupielādēt karti', 'Download the map'), () => fetchMap(from), 'primary', { 'data-run': 'mapload' }), h('p', { id: 'map-progress', class: 'muted', role: 'status' }));
        requestAnimationFrame(() => S.showMap(canvas, task, { bar, lost }).then(again));
        return box;
    }
    const NORTH = () => S.current.task.r.declination;
    // Direkcijas leņķis no kartes režģa ziemeļiem. Koordinātas dod dzinējs, leņķi starp ziemeļiem RouteTools; vajag zināmu vietu un vadītāja deklināciju.
    function gridNorth(real) {
        const at = S.fix || S.current.task.p.map(p => p.g).filter(Boolean).map(([lat, lng]) => ({ lat, lng }))[0]; if (!at || typeof mapEngine === 'undefined') return '';
        const by = routeCalc.convergence(mapEngine.toGrid, at, 'lks92');
        return t(' No kartes režģa ziemeļiem: ', ' From grid north: ') + (real === false ? '–' : Math.round(routePlayCompass.turn(real - by)) % 360 + '°') + '.';
    }
    function compassPanel() {
        const rose = h('div', { class: 'play-rose', 'data-rose': '' }), face = h('div', { class: 'play-face', 'aria-hidden': 'true', hidden: true }, rose, h('i', { class: 'play-sight' }));
        // Ripa ir dzinēja zīmējums. Ja dzinēju nevar ielādēt, paliek virziens skaitlī.
        S.loadEngine().then(() => { rose.innerHTML = mapEngine.compassDial(); face.hidden = false; }).catch(() => {});
        const manual = S.current.task.mp?.t.includes('compass');
        return h('section', { class: 'card play-compass' }, face, h('strong', { class: 'play-heading', id: 'heading' }), h('p', { id: 'compass-note', class: 'notice', role: 'status' }), h('p', { class: 'muted', id: 'compass-north' }),
            button(t('Ieslēgt kompasu', 'Turn on the compass'), () => compass.start(), 'primary lg', { id: 'compass-start', 'data-run': 'compass' }), manual && button(t('Manuālais kompass kartē', 'Manual compass on the map'), () => { tab = 'map'; draw(); }, '', { 'data-run': 'manual' }));
    }
    function paintCompass() {
        const { state, deg, accuracy } = compass, live = deg !== null && ['ok', 'weak', 'tilted'].includes(state), manual = S.current?.task.mp?.t.includes('compass') ? t(' Varat lietot manuālo kompasu kartē.', ' You can use the manual compass on the map.') : t(' Lietojiet īstu kompasu.', ' Use a real compass.');
        const canvas = document.querySelector('.play-map.turned .go-map'), note = document.getElementById('turn-note');
        // Kartes augša ir ģeogrāfiskie ziemeļi vai režģa ziemeļi; `up` ir tās īstais azimuts.
        if (canvas) canvas.style.transform = live ? `rotate(${-routePlayCompass.turn(deg + NORTH() - (S.view?.getNorth?.().up || 0))}deg)` : '';
        const text = { off: t('Kompass ir izslēgts.', 'The compass is off.'), asking: t('Telefons prasa atļauju lietot kustības sensorus.', 'The phone asks for permission to use the motion sensors.'), waiting: t('Gaida sensora datus…', 'Waiting for the sensor…'), ok: t('Sensors strādā. Turiet telefonu līmeniski, prom no metāla.', 'The sensor works. Hold the phone level, away from metal.') + (accuracy !== null ? ' ±' + Math.round(accuracy) + '°' : ''),
            weak: t('Rādījums nav drošs. Pakustiniet telefonu astotnieka veidā un turiet to prom no metāla.', 'The reading is not reliable. Move the phone in a figure eight and keep it away from metal.') + (accuracy !== null ? ' ±' + Math.round(accuracy) + '°' : ''), tilted: t('Turiet telefonu līmeniski, citādi virziens ir nepareizs.', 'Hold the phone level, otherwise the direction is wrong.'), lost: t('Sensors vairs nesūta datus, tāpēc virzienu nerāda.', 'The sensor stopped sending data, so no direction is shown.') + manual, denied: t('Telefons neatļauj lietot kustības sensorus.', 'The phone does not allow the motion sensors.') + manual, none: t('Šajā telefonā vai pārlūkā kompasa sensora nav.', 'This phone or browser has no compass sensor.') + manual }[state];
        if (note) note.textContent = live ? t('Karte griežas līdzi telefonam. Lai to bīdītu, izvēlieties «Ziemeļi augšā».', 'The map turns with the phone. Choose “North up” to move it.') + (state === 'ok' ? '' : ' ' + text) : text;
        const heading = document.getElementById('heading'); if (!heading) return;
        const magnetic = live ? Math.round(deg) % 360 : 0, north = NORTH();
        heading.textContent = live ? magnetic + '°' : '–'; heading.parentElement.classList.toggle('dead', !live);
        document.querySelector('[data-rose]').style.transform = `rotate(${live ? -deg : 0}deg)`;
        const box = document.getElementById('compass-note'); if (box.textContent !== text) box.textContent = text; box.className = 'notice ' + ({ ok: 'ok', weak: 'warn', tilted: 'warn', lost: 'bad', denied: 'bad', none: 'bad' }[state] || '');
        document.getElementById('compass-north').textContent = t('Azimuts no magnētiskajiem ziemeļiem.', 'Azimuth from magnetic north.') + (north ? ' ' + t('No ģeogrāfiskajiem ziemeļiem: ', 'From true north: ') + (live ? Math.round(routePlayCompass.turn(deg + north)) % 360 + '°' : '–') + t(' (deklinācija ', ' (declination ') + (north > 0 ? '+' : '') + north + '°).' + gridNorth(live && deg + north) : t(' Ģeogrāfiskie un kartes režģa ziemeļi Latvijā atšķiras par vairākiem grādiem.', ' True and grid north differ by several degrees in Latvia.'));
        document.getElementById('compass-start').hidden = !['off', 'denied', 'none', 'lost'].includes(state);
    }
    // Atzīme pārzīmē lapu, bet iesāktais aprēķins paliek.
    let calc = null, chosen = '';
    function calcPanel() {
        const { task, run } = S.current, key = task.id + run.attempt;
        if (calc?.key !== key) calc = { key, node: routePlayCalc.mount({ allowed: task.r.calc, chosen, changed: id => { chosen = id; }, start: { scale: task.mp?.s, declination: task.r.declination }, engine: async () => { await S.loadEngine(); return mapEngine; } }) };
        return calc.node;
    }
    function runView() {
        const { task, run } = S.current, next = model.nextIndex(task, run), left = model.missing(task, run).length;
        if (needsGps(task)) S.startGps();
        S.lockScreen();
        if (doing) { const body = actionView(); if (body) return body; }
        const tabs = [['course', t('Distance', 'Course')], hasMap(task) && ['map', t('Karte', 'Map')], hasCompass(task) && ['compass', t('Kompass', 'Compass')], hasCalc(task) && ['calc', t('Kalkulators', 'Calculator')]].filter(Boolean); if (!tabs.some(x => x[0] === tab)) tab = 'course';
        const end = () => ask({ title: t('Beigt distanci?', 'Finish the course?'), text: left ? t('Vēl nav apmeklēti kontrolpunkti: ', 'Controls not visited yet: ') + left + '.' : '', ok: t('Beigt', 'Finish'), cancel: t('Turpināt distanci', 'Continue the course'), run: () => S.finish(false) });
        const byButton = task.r.finishBy === 'button' && (next < 0 || next === task.s.length - 1) && (task.r.earlyFinish || !model.required(task, run).length) && !openTasks().some(a => a.must);
        dock.replaceChildren(...[task.s.some(s => model.taskCheck(task, s) !== 'gps') || task.r.finishBy === 'code' ? button(t('Skenēt', 'Scan'), () => S.scan(async v => { await S.take(v); draw(); }), 'primary lg', { 'data-run': 'scan' }) : null, task.r.codeOk ? button(t('Ierakstīt kodu', 'Type the code'), () => S.typeCode(async code => { await S.register({ code }, 'code', code); draw(); }), 'lg', { 'data-run': 'code' }) : null, byButton ? button(t('Finišēt', 'Finish'), end, 'primary lg', { 'data-run': 'finish' }) : null].filter(Boolean));
        dock.hidden = !dock.children.length;
        return [clockCard(), tabs.length > 1 && h('div', { class: 'play-tabs', role: 'tablist' }, tabs.map(([id, label]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(id === tab), 'data-tab': id, onclick: () => { if (S.message?.[0] === 'ok') S.message = null; tab = id; full = false; if (id !== 'compass' && !turned) compass.stop(); Promise.resolve(draw()).then(toTabs); } }, label))), S.note(), needsGps(task) && h('div', { id: 'gps', class: 'notice' }),
            tab === 'map' ? mapPanel() : tab === 'compass' ? compassPanel() : tab === 'calc' ? calcPanel() : [nextCard(), tasksCard(), h('section', { class: 'card' }, h('h2', {}, t('Punkti', 'Controls')), S.stopRows()),
                h('p', { class: 'go-center' }, button(t('Beigt agrāk', 'Stop early'), () => ask({ title: t('Beigt distanci agrāk?', 'Stop the course early?'), text: t('Rezultātā būs redzams, ka distance nav pabeigta. Turpināt vairs nevarēs.', 'The result will show that the course was not finished. You cannot continue afterwards.'), ok: t('Beigt agrāk', 'Stop early'), cancel: t('Turpināt distanci', 'Continue the course'), run: () => S.finish(true) }), 'ghost', { 'data-run': 'retire' }))]];
    }

    // ---- Finišs: tikai tas, ko vadītājs ļauj redzēt, un nodošana
    function splitsTable() {
        const { task, run } = S.current, at = id => task.s.findIndex(s => s[0] === id), list = model.legs(run.visits, model.taskLimit(task, 'nt'));
        return h('div', { class: 'go-scroll' }, h('table', { class: 'play-splits' }, h('thead', {}, h('tr', {}, ['KP', t('Posms', 'Leg'), t('No starta', 'From the start'), t('Kā atzīmēts', 'Marked by')].map(x => h('th', {}, x)))), h('tbody', {}, list.map(x => h('tr', {}, h('td', {}, h('b', {}, model.stopName(task, at(x.stopId)))), h('td', {}, x.leg || x.at ? model.time(x.leg - x.neutral) : '–', x.neutral > 0 && h('small', { class: 'muted' }, ' + ' + model.time(x.neutral) + t(' neitrāls', ' neutral'))), h('td', {}, model.time(x.net)), h('td', {}, S.words(model.METHOD[x.visit.method])))))));
    }
    async function doneView() {
        const { task, run } = S.current, text = await S.packed(), total = task.s.filter(s => s[2] === 1).length, left = model.missing(task, run).length, { sent } = run, shortBox = h('div', {}), c = model.clock(task, run, 0), acts = Object.keys(task.ac || {}).length, answered = new Set((run.actions || []).filter(a => a.status === 'answered').map(a => a.stopId)).size;
        const again = () => ask({ title: t('Sākt jaunu mēģinājumu?', 'Start a new attempt?'), text: (sent ? '' : t('Pārliecinieties, ka vadītājs rezultātu ir saņēmis. ', 'Make sure the instructor has received the result. ')) + t('Iepriekšējais mēģinājums paliek šajā telefonā.', 'The previous attempt stays on this phone.'), ok: t('Jauns mēģinājums', 'New attempt'), run: () => { S.current.done = [...S.current.done, run].slice(-20); S.current.run = null; S.message = null; S.offline = null; S.keep(); draw(); } });
        const short = button(t('Rādīt īso kodu', 'Show a short code'), async () => { short.disabled = true; try { shortBox.replaceChildren(h('p', { class: 'go-code' }, await routeShortcode.provider.put(text, { kind: 'submission' })), h('p', { class: 'muted' }, t('Nosauciet kodu vadītājam. Derīgs 30 minūtes, vienu reizi.', 'Tell the code to your instructor. Valid for 30 minutes, once.'))); } catch (e) { say(e.message, true); } short.disabled = false; });
        return [h('h1', {}, run.events.some(e => e.k === 'retired') ? t('Distance beigta agrāk', 'Course stopped early') : t('Distance pabeigta', 'Course finished')), h('p', { class: 'muted' }, task.n + ' · ' + run.name + ' · ' + run.pid), S.note(),
            h('section', { class: 'card go-now' }, task.r.showResult !== 'none' && [h('strong', { class: 'go-clock' }, model.time(c.net)), c.neutral > 0 && h('p', { class: 'muted' }, t('Kopā ar neitrālo laiku: ', 'With neutral time: ') + model.time(c.gross)), h('p', {}, t('Apmeklēti kontrolpunkti: ', 'Controls visited: ') + (total - left) + ' / ' + total), acts > 0 && h('p', {}, t('Iesniegti praktiskie uzdevumi: ', 'Practical tasks submitted: ') + answered + ' / ' + acts)], h('p', { class: 'muted' }, t('Galīgo rezultātu apstiprina vadītājs.', 'The instructor confirms the final result.'))),
            h('section', { class: 'card' }, h('h2', {}, t('Nododiet rezultātu', 'Hand over the result')), task.ib && h('div', { class: 'notice ' + (sent ? 'ok' : 'warn'), 'data-run': 'sent' }, h('p', {}, sent?.done ? t('Vadītājs rezultātu ir saņēmis.', 'The instructor has received the result.') : sent ? t('Rezultāts nosūtīts. Gaida, kad vadītājs to saņems.', 'The result is sent. Waiting for the instructor to receive it.') : run.sendError === 'closed' ? t('Internetā šo rezultātu vairs nepieņem. Parādiet QR kodu vadītājam.', 'This result is no longer accepted online. Show the QR code to your instructor.') : t('Rezultāts vēl nav nosūtīts. Tas tiks nosūtīts, tiklīdz būs internets, vai parādiet QR kodu.', 'The result is not sent yet. It will be sent when there is internet, or show the QR code.')),
                !sent?.done && button(sent ? t('Pārbaudīt', 'Check') : t('Nosūtīt', 'Send'), () => { if (navigator.onLine === false) say(t('Nav interneta. Parādiet QR kodu.', 'No internet. Show the QR code.'), true); else S.send(); })),
                h('p', {}, t('Parādiet šo kodu vadītājam. Tas darbojas arī bez interneta.', 'Show this code to your instructor. It works without internet.')), routeGoUI.movingQr(text, t('Rezultāta QR kods', 'Result QR code')),
                h('div', { class: 'row go-actions' }, button(t('Kopēt rezultāta kodu', 'Copy the result code'), async () => say(await routeGoUI.copyText(text) ? t('Nokopēts. Nosūtiet to vadītājam ziņā.', 'Copied. Send it to your instructor in a message.') : t('Neizdevās nokopēt.', 'Could not copy.')), '', { 'data-run': 'copy', 'data-link': text }), routeShortcode.url && short), shortBox),
            task.r.showResult === 'full' && h('section', { class: 'card' }, h('h2', {}, t('Laiki', 'Times')), splitsTable(), left > 0 && h('p', { class: 'muted' }, t('Nav apmeklēti: ', 'Not visited: ') + model.missing(task, run).map(i => model.stopName(task, i)).join(', '))), (!task.r.attempts || S.current.done.length + 1 < task.r.attempts) && h('p', { class: 'go-center' }, button(t('Jauns mēģinājums', 'New attempt'), again, 'ghost', { 'data-run': 'again' }))];
    }

    let turn = 0;
    const goTo = hash => { const next = '#' + hash; if (location.hash === next) draw(); else { history.replaceState(null, '', next); draw(); } };
    // Tikko apmeklētā punkta uzdevums atveras uzreiz; ierašanās jau ir saglabāta.
    let known = null;
    function offerTask() {
        const { task, run } = S.current; if (run?.status !== 'running') { known = null; return; }
        const n = task.id + run.attempt + run.visits.length;
        if (known && known !== n) { const at = task.s.findIndex(s => s[0] === run.visits.at(-1)?.stopId), action = model.actionAt(task, at); if (action && !model.triesOf(run, action.stopId).length) { model.beginAction(run, action, Date.now()); S.keep(); doing = action.stopId; } }
        known = n;
    }
    let seen = {};
    // Mazā ekrānā pulkstenis un paziņojumi aizņem visu augstumu: izvēlētā cilne sākas zem galvenes.
    function toTabs() {
        const tabs = document.querySelector('.play-tabs'); if (!tabs || innerHeight > 700 || document.body.classList.contains('play-full')) return;
        scrollTo({ top: tab === 'course' ? 0 : scrollY + tabs.getBoundingClientRect().top - (document.querySelector('.play-now')?.offsetHeight || 0) - 12, behavior: 'instant' });
    }
    async function draw() {
        if (S.pending()) return;
        const mine = ++turn, [kind, id] = location.hash.slice(1).split('/');
        clearInterval(tick); S.closeMap(); dock.hidden = true;
        let body;
        try {
            if (kind === 'run' && id) {
                if (S.current?.task.id !== id) { S.current = S.open(id); S.offline = null; doing = ''; known = null; }
                if (S.current) { known ??= S.current.run ? S.current.task.id + S.current.run.attempt + '0' : null; offerTask(); }
                const { run } = S.current || {}; if (run?.status !== 'running') { compass.stop(); turned = full = false; }
                body = !S.current ? homeView() : !run ? joinView() : run.status === 'ready' ? readyView() : run.status === 'running' ? runView() : await doneView();
            } else { S.current = null; S.stopGps(); compass.stop(); body = homeView(); }
        } catch (e) { if (!e?.code) console.error(e); body = [h('section', { class: 'card' }, h('h1', {}, t('Neizdevās atvērt', 'Could not open')), h('p', {}, S.explain(e)), link(t('Sākumlapa', 'Home'), '#'))]; }
        if (mine !== turn) return;
        document.body.classList.toggle('play-running', !dock.hidden); document.body.classList.toggle('play-full', full && tab === 'map' && !dock.hidden);
        root.replaceChildren(...body.flat(4).filter(Boolean));
        S.paintGps(); paintNet(); paintCompass();
        // Jauns skats un jauns paziņojums sākas augšā: pēc «Sākt distanci» vai atzīmes lapa citādi paliek ritināta pie kājenes un nākamo KP neredz. Karti vietā notur.
        const view = [kind, id, S.current?.run?.status, S.current?.run?.attempt].join();
        if (view !== seen.view || S.message && S.message !== seen.message && !(tab === 'map' && !dock.hidden)) scrollTo({ top: 0, behavior: 'instant' });
        seen = { view, message: S.message };
    }
    S.start();
});
