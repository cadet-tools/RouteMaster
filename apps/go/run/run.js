// RouteGo dalībnieka un izvietotāja lapa. Vadītāja koda te nav. Viss notiek šajā ierīcē; tīklu vajag tikai rezultāta nosūtīšanai.
// Izpilde (glabāšana, kodi, atzīmes, GPS, karte, nodošana) ir `session.js`, ko lieto arī RoutePlay; te ir RouteGo skati un izvietotājs.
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
    const base = location.href.split(/[?#]/)[0];
    let tick = 0, mapOpen = false, loading = false;
    const S = routeGoSession({ app: 'go', base, submitBase: base.replace(/routego\/run\/(index\.html)?$/, ''), say, draw: () => draw(), goTo: hash => goTo(hash), placeSign: findPlace, placing: receivePlace });
    function receivePlace(place) {
        model.checkPlacing(place);
        if (!S.read('place:' + place.id)) S.write('place:' + place.id, { v: 1, place, placed: {}, sent: 0 });
        goTo('place/' + place.id);
    }
    // `here`: atvērta tieši šīs distances izvietošana. Citādi izvietotāja darbu meklē tikai tad, ja dalībnieka distances šajā telefonā nav.
    async function findPlace(courseId, token, here) {
        const [kind, id] = location.hash.slice(1).split('/'), box = here ? kind === 'place' ? S.read('place:' + id) : null : S.all('place').find(x => x.place.cid === courseId);
        if (box?.place.cid !== courseId) return false;
        await placeSign(box, token); return true;
    }

    // ---- Skati
    function privacy() {
        ask({ title: t('Par datiem', 'About the data'), ok: t('Sapratu', 'OK'), cancel: t('Aizvērt', 'Close'), run: () => {}, text: t('Vārds, atzīmes un laiks glabājas šajā telefonā. Vadītājam tos nododat Jūs ar QR kodu, īso kodu vai pogu «Nosūtīt»; saturu var atvērt tikai vadītājs. Kamera un GPS darbojas tikai tad, kad tos lietojat. Jūsu ceļu neieraksta: pie GPS atzīmes saglabā tikai attālumu līdz punktam un mērījuma precizitāti.',
            'Your name, marks and time are kept on this phone. You hand them to the instructor with a QR code, a short code or the “Send” button; only the instructor can open them. The camera and GPS work only while you use them. Your track is not recorded: a GPS mark keeps only the distance to the control and the accuracy.') });
    }
    function homeView() {
        const saved = S.all('run'), placing = S.all('place'), input = h('input', { type: 'text', autocapitalize: 'characters', autocomplete: 'off', 'aria-label': t('Starta kods vai saite', 'Start code or link'), 'data-run': 'open', placeholder: t('Starta kods vai saite', 'Start code or link') });
        return [h('h1', {}, t('Orientēšanās distance', 'Orienteering course')), S.note(), h('section', { class: 'card' }, h('p', {}, t('Noskenējiet starta kodu, ko iedeva vadītājs.', 'Scan the start code from your instructor.')), button(t('Skenēt starta kodu', 'Scan the start code'), () => S.scan(S.take), 'primary lg'),
            h('form', { class: 'row go-actions', onsubmit: async e => { e.preventDefault(); try { await S.take(input.value); } catch (problem) { say(S.explain(problem), true); } } }, input, h('button', { type: 'submit' }, t('Atvērt', 'Open')))),
            saved.length > 0 && h('section', { class: 'card' }, h('h2', {}, t('Šajā telefonā', 'On this phone')), h('ul', { class: 'go-rows' }, saved.map(x => h('li', {}, h('div', {}, h('b', {}, x.task.n), h('span', { class: 'muted' }, x.run?.name ? ' · ' + x.run.name : '')), chip(!x.run ? t('Nav sākta', 'Not started') : { ready: t('Gatava startam', 'Ready to start'), running: t('Iesākta', 'In progress'), done: t('Pabeigta', 'Finished') }[x.run.status], x.run?.status === 'running' ? 'warn' : ''), link(x.run?.status === 'running' ? t('Turpināt', 'Continue') : t('Atvērt', 'Open'), '#run/' + x.task.id))))),
            placing.length > 0 && h('section', { class: 'card' }, h('h2', {}, t('Izvietošana', 'Placing')), h('ul', { class: 'go-rows' }, placing.map(x => h('li', {}, h('b', {}, x.place.n), link(t('Atvērt', 'Open'), '#place/' + x.place.id)))))];
    }
    function joinView() {
        const { task } = S.current, team = task.r.who === 'team', name = h('input', { type: 'text', maxlength: 60, autocomplete: 'off', value: S.current.name || '', required: true, 'data-run': 'name' }), members = team && h('textarea', { rows: 3, maxlength: 1200, 'data-run': 'members' });
        const error = h('p', { class: 'field-err', role: 'alert' });
        return [h('h1', {}, task.n), S.note(), task.d && h('section', { class: 'card go-note' }, h('p', {}, task.d)), h('section', { class: 'card' }, h('h2', {}, t('Noteikumi', 'Rules')), S.facts(task)),
            h('form', { class: 'card', onsubmit: e => {
                e.preventDefault();
                if (!name.value.trim()) { error.textContent = t('Ierakstiet vārdu.', 'Enter a name.'); return; }
                S.current.run = model.newRun(task, { name: name.value, members: members ? members.value.split(/[\n,;]/) : [] }, Date.now());
                S.message = null; if (S.keep()) draw(); else S.current.run = null;
            } }, h('div', { class: 'go-form' }, field(team ? t('Komandas nosaukums', 'Team name') : t('Vārds un uzvārds', 'Name'), name), team && field(t('Dalībnieki, katrs savā rindā', 'Members, one per line'), members)), error, h('button', { type: 'submit', class: 'primary lg' }, t('Tālāk', 'Next')))];
    }
    function readyView() {
        const { task, run } = S.current, list = h('ul', { class: 'go-ready', 'aria-live': 'polite' }), file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { try { await S.getMap(task, file.files[0]); S.offline = null; draw(); } catch (e) { say(S.explain(e), true); } } });
        const line = (ok, text) => h('li', { class: ok === true ? 'ok' : ok === null ? 'wait' : 'bad' }, text);
        const paint = () => {
            if (!S.offline) { list.replaceChildren(line(null, t('Pārbauda, vai viss vajadzīgais ir telefonā…', 'Checking that everything is on the phone…'))); return; }
            list.replaceChildren(line(S.offline.app && S.offline.store, S.offline.app && S.offline.store ? t('Programma un distance ir telefonā. Atzīmēties varēs arī bez interneta.', 'The app and the course are on the phone. You can mark without internet.') : t('Programmu neizdevās sagatavot darbam bez interneta. Neaizveriet šo lapu distances laikā.', 'The app could not be prepared for work without internet. Do not close this page during the course.')),
                ...(S.offline.store ? [] : [line(false, t('Telefonā gandrīz nav vietas. Atbrīvojiet to pirms starta, citādi atzīmes nesaglabāsies.', 'The phone is almost out of space. Free some before the start, otherwise marks will not be saved.'))]),
                ...(S.offline.map === 'ready' ? [line(true, t('Karte ir telefonā.', 'The map is on the phone.'))] : S.offline.map === 'online' ? [line(false, t('Karte nāk no interneta. Vietās bez sakariem tā nerādīsies, tāpēc ņemiet līdzi izdrukātu karti.', 'The map comes from the internet. It will not show without a connection, so take a printed map.'))] : S.offline.map === 'missing' ? [line(false, from ? t('Karte vēl nav telefonā. Lejupielādējiet to tagad, kamēr ir internets.', 'The map is not on the phone yet. Download it now while there is internet.') : t('Vajag kartes failu, ko nosūtīja vadītājs.', 'The map file from your instructor is needed.'))] : S.offline.map === 'engine' ? [line(false, t('Karte nav ielādēta, un bez interneta tā neatvērsies. Pārbaudiet savienojumu un pārlādējiet lapu.', 'The map is not loaded and will not open without a connection. Check the connection and reload the page.'))]: S.offline.map === 'bad' ? [line(false, t('Karti neizdevās atvērt. Pasakiet vadītājam.', 'The map could not be opened. Tell your instructor.'))] : []));
            begin.disabled = S.offline.map === 'missing' || S.offline.map === 'bad';
        };
        const byCode = task.r.startBy === 'code', from = S.linked(), progress = h('p', { class: 'muted', role: 'status', 'data-run': 'map-progress' });
        const fetchMap = async () => { if (loading) return; loading = true; await S.fetchMap(text => { progress.textContent = text; }); loading = false; draw(); };
        const begin = button(byCode ? t('Skenēt starta zīmi', 'Scan the start sign') : t('Sākt distanci', 'Start the course'), () => byCode ? S.scan(async v => { await S.take(v); draw(); }) : S.register({ point: task.s[0][1] }, 'button', '').then(draw), 'primary lg', { disabled: true, 'data-run': 'start' });
        paint();
        if (!S.offline) S.check(task).then(x => { if (S.current?.task.id === task.id) { S.offline = x; if (list.isConnected) draw(); } });
        if (model.taskGps(task) || task.r.showPosition) S.startGps();
        return [h('h1', {}, task.n), h('p', { class: 'muted' }, run.name + ' · ' + run.pid), S.note(), h('section', { class: 'card' }, h('h2', {}, t('Gatavība', 'Readiness')), list, file, S.offline?.map === 'missing' && [progress, h('div', { class: 'row go-actions' }, from && button(t('Lejupielādēt karti', 'Download the map'), fetchMap, 'primary', { 'data-run': 'mapget' }), button(t('Izvēlēties kartes failu', 'Choose the map file'), () => file.click(), from ? 'ghost' : 'primary'))],
            model.taskGps(task) && h('div', { id: 'gps', class: 'notice' })), h('section', { class: 'card' }, h('h2', {}, t('Noteikumi', 'Rules')), S.facts(task), h('p', { class: 'muted' }, t('Laiks sākas tikai tad, kad atzīmējat startu.', 'The clock starts only when you mark the start.')), begin,
                byCode && task.r.codeOk && button(t('Ierakstīt starta kodu', 'Type the start code'), () => S.typeCode(async code => { await S.register({ code }, 'code', code); draw(); })), button(t('Mainīt vārdu', 'Change the name'), () => { S.current.name = run.name; S.current.run = null; draw(); }, 'ghost'))];
    }
    function runView() {
        const { task, run } = S.current, next = model.nextIndex(task, run), left = model.missing(task, run).length, total = task.s.filter(s => s[2] === 1).length, points = task.s.filter(s => s[2] === 1 && run.visits.some(v => v.stopId === s[0])).reduce((n, s) => n + s[3], 0);
        const limit = (task.r.limitMin || task.r.durationMin) * 60, clock = h('strong', { class: 'go-clock', role: 'timer', hidden: !task.r.showClock }), rest = h('span', { class: 'muted', hidden: !task.r.showClock }), calm = h('p', { class: 'notice ok', hidden: true, role: 'status', 'data-run': 'neutral' }), by = next >= 0 ? model.taskLimit(task, 'lt')(task.s[next][0]) : 0;
        // Neitrālo laiku no pulksteņa atņem; dalībnieks redz to pašu neto laiku, pēc kura vērtē vadītājs.
        const paint = () => {
            const c = model.clock(task, run, Date.now()), late = c.net > limit; clock.textContent = model.time(c.net); clock.classList.toggle('late', late);
            rest.textContent = (late ? t('Atļautais laiks pārsniegts par ', 'Over the allowed time by ') + model.time(c.net - limit) : t('Atlicis ', 'Left ') + model.time(limit - c.net)) + (c.neutral ? ' · ' + t('kopā ar neitrālo ', 'with neutral time ') + model.time(c.gross) : '');
            calm.hidden = !c.left; if (c.left) calm.textContent = t('Neitrālais laiks: pulkstenis stāv vēl ', 'Neutral time: the clock is stopped for ') + model.time(c.left);
        };
        paint(); tick = setInterval(() => { paint(); if (model.taskGps(task)) S.paintGps(); }, 1000);
        if (model.taskGps(task) || task.r.showPosition) S.startGps();
        S.lockScreen();
        const canvas = h('div', { class: 'go-map' }), bar = h('div', { class: 'row go-tools' });
        if (task.mp && mapOpen) requestAnimationFrame(() => S.showMap(canvas, task, { bar }));
        const finishByButton = task.r.finishBy === 'button' && (next < 0 || next === task.s.length - 1) && (task.r.earlyFinish || !model.required(task, run).length);
        const finish = () => ask({ title: t('Beigt distanci?', 'Finish the course?'), text: left ? t('Vēl nav apmeklēti kontrolpunkti: ', 'Controls not visited yet: ') + left + '.' : '', ok: t('Beigt', 'Finish'), cancel: t('Turpināt distanci', 'Continue the course'), run: () => S.finish(false) });
        return [h('section', { class: 'card go-now' }, h('div', { class: 'row' }, clock, h('div', { class: 'spacer' }), h('span', { class: 'go-count' }, (total - left) + ' / ' + total + ' KP' + (S.valued(task) ? ' · ' + points + ' p.' : ''))), rest, calm,
                next >= 0 ? h('div', { class: 'go-next' }, h('small', {}, t('Nākamais', 'Next')), h('b', {}, model.stopName(task, next)), h('span', {}, task.p[task.s[next][1]].l), by > 0 && h('small', {}, t('Jāatzīmē līdz ', 'Mark within ') + S.minutes(by) + t(' no starta', ' from the start'))) : h('p', { class: 'go-next' }, left ? t('Izvēlieties nākamo punktu paši.', 'Choose the next control yourself.') : t('Visi punkti apmeklēti. Dodieties uz finišu.', 'All controls visited. Go to the finish.'))), S.note(),
            model.taskGps(task) && h('div', { id: 'gps', class: 'notice' }),
            h('div', { class: 'go-do' }, task.s.some(s => model.taskCheck(task, s) !== 'gps') && button(t('Skenēt punkta kodu', 'Scan the control code'), () => S.scan(async v => { await S.take(v); draw(); }), 'primary lg', { 'data-run': 'scan' }), task.r.codeOk && button(t('Ierakstīt kodu', 'Type the code'), () => S.typeCode(async code => { await S.register({ code }, 'code', code); draw(); }), task.r.check === 'gps' ? '' : 'lg', { 'data-run': 'code' }),
                finishByButton && button(t('Finišēt', 'Finish'), finish, 'primary lg', { 'data-run': 'finish' }), task.mp && button(mapOpen ? t('Aizvērt karti', 'Close the map') : t('Atvērt karti', 'Open the map'), () => { mapOpen = !mapOpen; draw(); }, 'lg')),
            task.mp && mapOpen && [bar, canvas], h('section', { class: 'card' }, h('h2', {}, t('Punkti', 'Controls')), S.stopRows()),
            h('p', { class: 'go-center' }, button(t('Beigt agrāk', 'Stop early'), () => ask({ title: t('Beigt distanci agrāk?', 'Stop the course early?'), text: t('Rezultātā būs redzams, ka distance nav pabeigta. Turpināt vairs nevarēs.', 'The result will show that the course was not finished. You cannot continue afterwards.'), ok: t('Beigt agrāk', 'Stop early'), cancel: t('Turpināt distanci', 'Continue the course'), run: () => S.finish(true) }), 'ghost', { 'data-run': 'retire' }))];
    }
    async function doneView() {
        const { task, run } = S.current, text = await S.packed(), total = task.s.filter(s => s[2] === 1).length, left = model.missing(task, run).length, { sent } = run, shortBox = h('div', {});
        const again = () => ask({ title: t('Sākt jaunu mēģinājumu?', 'Start a new attempt?'), text: (sent ? '' : t('Pārliecinieties, ka vadītājs rezultātu ir saņēmis. ', 'Make sure the instructor has received the result. ')) + t('Iepriekšējais mēģinājums paliek šajā telefonā.', 'The previous attempt stays on this phone.'), ok: t('Jauns mēģinājums', 'New attempt'), run: () => { S.current.done = [...S.current.done, run].slice(-20); S.current.run = null; S.message = null; S.offline = null; S.keep(); draw(); } });
        const short = button(t('Rādīt īso kodu', 'Show a short code'), async () => { short.disabled = true; try { shortBox.replaceChildren(h('p', { class: 'go-code' }, await routeShortcode.provider.put(text, { kind: 'submission' })), h('p', { class: 'muted' }, t('Nosauciet kodu vadītājam. Derīgs 30 minūtes, vienu reizi.', 'Tell the code to your instructor. Valid for 30 minutes, once.'))); } catch (e) { say(e.message, true); } short.disabled = false; });
        return [h('h1', {}, run.events.some(e => e.k === 'retired') ? t('Distance beigta agrāk', 'Course stopped early') : t('Distance pabeigta', 'Course finished')), h('p', { class: 'muted' }, task.n + ' · ' + run.name + ' · ' + run.pid), S.note(),
            h('section', { class: 'card go-now' }, task.r.showResult !== 'none' && h('strong', { class: 'go-clock' }, model.time(model.clock(task, run, 0).net)), task.r.showResult !== 'none' && model.clock(task, run, 0).neutral > 0 && h('p', { class: 'muted' }, t('Kopā ar neitrālo laiku: ', 'With neutral time: ') + model.time(run.finishSec)), task.r.showResult !== 'none' && h('p', {}, t('Apmeklēti kontrolpunkti: ', 'Controls visited: ') + (total - left) + ' / ' + total), h('p', { class: 'muted' }, t('Galīgo rezultātu apstiprina vadītājs.', 'The instructor confirms the final result.'))),
            h('section', { class: 'card' }, h('h2', {}, t('Nododiet rezultātu', 'Hand over the result')), task.ib && h('div', { class: 'notice ' + (sent ? 'ok' : 'warn'), 'data-run': 'sent' }, h('p', {}, sent?.done ? t('Vadītājs rezultātu ir saņēmis.', 'The instructor has received the result.') : sent ? t('Rezultāts nosūtīts. Gaida, kad vadītājs to saņems.', 'The result is sent. Waiting for the instructor to receive it.') : run.sendError === 'closed' ? t('Internetā šo rezultātu vairs nepieņem. Parādiet QR kodu vadītājam.', 'This result is no longer accepted online. Show the QR code to your instructor.') : t('Rezultāts vēl nav nosūtīts. Tas tiks nosūtīts, tiklīdz būs internets, vai parādiet QR kodu.', 'The result is not sent yet. It will be sent when there is internet, or show the QR code.')),
                    !sent?.done && button(sent ? t('Pārbaudīt', 'Check') : t('Nosūtīt', 'Send'), () => { if (navigator.onLine === false) say(t('Nav interneta. Parādiet QR kodu.', 'No internet. Show the QR code.'), true); else S.send(true); })),
                h('p', {}, t('Parādiet šo kodu vadītājam. Tas darbojas arī bez interneta.', 'Show this code to your instructor. It works without internet.')), routeGoUI.movingQr(text, t('Rezultāta QR kods', 'Result QR code')),
                h('div', { class: 'row go-actions' }, button(t('Kopēt rezultāta kodu', 'Copy the result code'), async () => say(await routeGoUI.copyText(text) ? t('Nokopēts. Nosūtiet to vadītājam ziņā.', 'Copied. Send it to your instructor in a message.') : t('Neizdevās nokopēt.', 'Could not copy.')), '', { 'data-run': 'copy', 'data-link': text }), routeShortcode.url && short), shortBox),
            task.r.showResult === 'full' && h('section', { class: 'card' }, h('h2', {}, t('Punkti', 'Controls')), S.stopRows()), (!task.r.attempts || S.current.done.length + 1 < task.r.attempts) && h('p', { class: 'go-center' }, button(t('Jauns mēģinājums', 'New attempt'), again, 'ghost', { 'data-run': 'again' }))];
    }

    // ---- Izvietotājs
    async function placeSign(box, token) {
        const hash = await model.tokenHash(box.place.cid, token), p = box.place.p.find(x => x.q === hash);
        if (!p) throw Error(t('Šī zīme nav no šīs distances.', 'This sign is not from this course.'));
        box.placed[p.id] = { at: Date.now(), checked: true };
        S.message = ['ok', (p.n || 'KP') + t(' ir izvietots, kods pārbaudīts.', ' is placed and its code checked.')];
        S.write('place:' + box.place.id, box); goTo('place/' + box.place.id);
    }
    let shown = '';
    function placeView(id) {
        const box = S.read('place:' + id); if (!box) return homeView();
        const { place, placed } = box; model.checkPlacing(place);
        const change = (p, value) => { if (value) placed[p.id] = { at: Date.now(), checked: false }; else delete placed[p.id]; S.write('place:' + id, box); draw(); }, count = place.p.filter(p => placed[p.id]).length, report = h('div', {});
        const canvas = h('div', { class: 'go-map' });
        if (place.mp && shown) requestAnimationFrame(() => S.showMap(canvas, place, { focus: shown }));
        const pack = () => S.submitText({ schema: 'go.placed', v: 1, task: place.id, courseId: place.cid, placed }, place.ek);
        return [h('h1', {}, place.n), h('p', { class: 'muted' }, t('Zīmju izvietošana. Šajā lapā ir visi punkti, tāpēc nerādiet to dalībniekiem.', 'Placing the signs. This page has all points, so do not show it to participants.')), S.note(),
            h('section', { class: 'card go-now' }, h('strong', { class: 'go-clock' }, count + ' / ' + place.p.length), h('p', {}, t('zīmes izvietotas', 'signs placed') + (place.p.some(p => placed[p.id]?.got) ? ' · ' + t('savāktas ', 'collected ') + place.p.filter(p => placed[p.id]?.got).length : '')), button(t('Pārbaudīt zīmi ar kameru', 'Check a sign with the camera'), () => S.scan(S.take), 'primary lg')),
            place.mp && shown && canvas,
            place.p.map(p => h('section', { class: 'card go-place', 'data-point': p.n }, h('div', { class: 'row' }, h('h2', {}, p.n || 'KP'), h('div', { class: 'spacer' }), placed[p.id] ? chip(placed[p.id].checked ? t('Izvietots un pārbaudīts', 'Placed and checked') : t('Izvietots', 'Placed'), 'ok') : chip(t('Nav izvietots', 'Not placed'), 'warn')), p.l && h('p', {}, p.l), p.c && h('p', {}, t('Marķējums: ', 'Marking: ') + p.c), p.d && h('p', { class: 'muted go-note' }, p.d),
                placed[p.id]?.got && h('p', {}, chip(t('Savākts', 'Collected'), 'ok')),
                h('div', { class: 'row go-actions' }, placed[p.id] && button(placed[p.id].got ? t('Vēl nav savākts', 'Not collected yet') : t('Savākts', 'Collected'), () => { const q = placed[p.id]; if (q.got) delete q.got; else q.got = Date.now(); S.write('place:' + id, box); draw(); }, 'ghost', { 'data-place': 'got' }), button(placed[p.id] ? t('Atcelt', 'Undo') : t('Atzīmēt kā izvietotu', 'Mark as placed'), () => change(p, !placed[p.id]), placed[p.id] ? 'ghost' : 'primary'), place.mp && button(t('Vieta kartē', 'Place on the map'), () => { shown = p.n; draw().then(() => document.querySelector('.go-map')?.scrollIntoView({ block: 'center' })); })))),
            h('section', { class: 'card' }, h('h2', {}, t('Ziņot vadītājam', 'Report to the instructor')), h('div', { class: 'row go-actions' }, button(t('Rādīt QR', 'Show the QR'), async () => report.replaceChildren(routeGoUI.movingQr(await pack(), t('Izvietošanas QR kods', 'Placing QR code'))), 'primary', { disabled: !count }),
                button(t('Kopēt kodu', 'Copy the code'), async e => { const text = await pack(); e.target.dataset.link = text; say(await routeGoUI.copyText(text) ? t('Nokopēts.', 'Copied.') : t('Neizdevās nokopēt.', 'Could not copy.')); }, '', { disabled: !count, 'data-run': 'placed' }),
                place.ib && routeShortcode.url && button(t('Nosūtīt', 'Send'), async () => { try { const text = await pack(), out = await routeShortcode.call({ action: 'inbox.put', inbox: place.ib, id: await S.itemId(text), text, hint: 'work' }); if (!out?.ok) throw Error(t('Neizdevās nosūtīt. Izmantojiet QR.', 'Could not send. Use the QR.')); say(t('Nosūtīts.', 'Sent.')); } catch (e) { say(e.message, true); } }, '', { disabled: !count })), report)];
    }

    let turn = 0;
    const goTo = hash => { const next = '#' + hash; if (location.hash === next) draw(); else { history.replaceState(null, '', next); draw(); } };
    async function draw() {
        if (S.pending()) return;
        const mine = ++turn, [kind, id] = location.hash.slice(1).split('/');
        clearInterval(tick); S.closeMap();
        let body;
        try {
            if (kind === 'run' && id) {
                if (S.current?.task.id !== id) { S.current = S.open(id); S.offline = null; }
                body = !S.current ? homeView() : !S.current.run ? joinView() : S.current.run.status === 'ready' ? readyView() : S.current.run.status === 'running' ? runView() : await doneView();
            } else { S.current = null; S.stopGps(); body = kind === 'place' && id ? placeView(id) : homeView(); }
        } catch (e) { if (!e?.code) console.error(e); body = [h('section', { class: 'card' }, h('h1', {}, t('Neizdevās atvērt', 'Could not open')), h('p', {}, S.explain(e)), link(t('Sākumlapa', 'Home'), '#'))]; }
        if (mine !== turn) return;
        root.replaceChildren(...body.flat(3).filter(Boolean));
        S.paintGps();
    }
    S.start();
});
