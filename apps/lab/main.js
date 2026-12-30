// RouteLab dalībnieka lapa: tēmas, mācīšanās, treniņš, pašpārbaude, uzdotie darbi un progress. Vadītāja darbību šeit nav (tās ir routelab-lead/).
document.addEventListener('DOMContentLoaded', () => {
    const { t, h, icon, button, english } = routeModule, L = routeLab, X = routeExercises, A = routeAccess, S = labStore, n = routePictures.n, root = document.getElementById('main');
    routeModule.start('RouteLab');
    const topicName = id => routeTopics[id].title[english ? 1 : 0], genName = id => X.generators[id].title[english ? 1 : 0], topicOf = id => L.TOPICS.find(topic => topic.id === id), date = at => new Date(at).toLocaleString(english ? 'en-GB' : 'lv-LV', { dateStyle: 'medium', timeStyle: 'short' });
    const LEVELS = [[1, t('Viegls', 'Easy')], [2, t('Vidējs', 'Medium')], [3, t('Grūts', 'Hard')]], STATES = { new: [t('Nav sākts', 'Not started'), ''], learning: [t('Mācās', 'Learning'), 'warn'], repeat: [t('Jāatkārto', 'Needs repeating'), 'bad'], learned: [t('Apgūts', 'Learned'), 'ok'] };
    const chip = state => h('span', { class: 'chip ' + STATES[state][1] }, STATES[state][0]);
    const NAV = [['home', t('Sākums', 'Home'), 'whole'], ['topics', t('Tēmas', 'Topics'), 'book'], ['train', t('Treniņš', 'Training'), 'play'], ['tasks', t('Uzdots', 'Assigned'), 'board'], ['progress', t('Progress', 'Progress'), 'measure']];
    const nav = h('nav', { class: 'lab-nav', 'aria-label': t('RouteLab sadaļas', 'RouteLab sections') }), body = h('div', { class: 'lab-body', id: 'lab-body', tabindex: -1 });
    root.append(h('div', { class: 'lab' }, nav, body));
    let stop = null, note = null;
    const who = document.getElementById('lab-who'), person = () => S.person(), mine = () => S.sessions().filter(s => s.person === person().id);
    const paintWho = () => { who.replaceChildren(icon('board'), h('span', {}, person().name || t('Dalībnieks', 'Participant'))); who.title = t('Kurš mācās šajā ierīcē', 'Who is learning on this device'); };
    who.addEventListener('click', people);
    // Dalībnieka ceļvedis. Vadītāja ceļvedis šajā lapā netiek ielādēts.
    const help = document.getElementById('lab-help'); help.append(icon('book')); help.title = t('Ceļvedis', 'Guide'); help.setAttribute('aria-label', help.title);
    help.addEventListener('click', () => {
        const steps = [['topics', t('Izvēlieties tēmu', 'Choose a topic'), t('Izlasiet teoriju, izmēģiniet demonstrāciju un atbildiet uz pieciem uzdevumiem ar skaidrojumu.', 'Read the theory, try the demonstration and answer five tasks with explanations.')], ['topic=coordinates&part=tools', t('Strādājiet ar instrumentiem', 'Work with instruments'), t('Kartē atveriet instrumentu, pievelciet to punktam un nolasiet pats. Ja jāizvēlas noteicēja mērogs, tam jāsakrīt ar kartes mērogu.', 'On the map open an instrument, drag it to the point and read it yourself. If you have to choose the scale of the coordinate scale, it must match the map.')], ['train', t('Trenējieties un pārbaudiet sevi', 'Practise and check yourself'), t('Treniņā redzat kļūdu uzreiz un varat prasīt padomu. Pašpārbaudē viss ir beigās.', 'In training you see the mistake at once and can ask for a hint. In a self-check everything comes at the end.')], ['tasks', t('Izpildiet uzdoto darbu', 'Do the assigned work'), t('Atveriet vadītāja saiti vai datni, izpildiet un nododiet ar QR kodu, tekstu vai datni.', 'Open the link or file from the leader, do the work and hand it in with a QR code, a text or a file.')], ['progress', t('Skatieties progresu', 'Look at your progress'), t('Rezultāti paliek šajā ierīcē. Iesākto varat turpināt arī pēc lapas aizvēršanas un bez interneta.', 'Results stay on this device. You can continue unfinished work after closing the page and without internet.')]];
        const box = h('dialog', { class: 'rm-dialog', 'data-help': true }, h('h2', {}, t('Kā strādāt ar RouteLab', 'How to use RouteLab')), h('ol', { class: 'lab-help' }, steps.map(([to, title, text]) => h('li', {}, h('a', { href: '#' + to, onclick: () => box.close() }, title), h('p', {}, text)))), h('div', { class: 'row' }, button(null, t('Aizvērt', 'Close'), () => box.close(), { class: 'primary' })));
        box.addEventListener('close', () => box.remove()); document.body.append(box); box.showModal();
    });
    const go = hash => { if (location.hash === '#' + hash) route(); else location.hash = hash; };
    const page = (...children) => { const box = h('div', { class: 'lab-page-body' }, note && h('p', { class: 'notice ' + (note.tone || ''), role: 'status' }, note.text), ...children); note = null; body.className = 'lab-body'; body.replaceChildren(box); body.scrollTop = 0; };
    const heading = (title, ...rest) => h('div', { class: 'lab-heading' }, h('h1', {}, title), ...rest);
    const say = (text, tone = '') => { note = { text, tone }; };

    // ---------- Norises ----------
    // Mācību režģis nāk no dzinēja, lai enkurs un solis ir tieši tādi paši kā Studio un RouteTools.
    const simulation = sim => { if (!sim) return null; const pair = mapEngine.simulations().find(p => p.realScale === sim.realScale && p.scale === sim.scale); return pair ? mapEngine.simulatedGridFor(pair, { e: X.ORIGIN.e + 2500, n: X.ORIGIN.n + 2000 }).simulation : null; };
    function begin(mode, rules, extra = {}) {
        let session;
        try { session = L.start({ mode, rules: { ...rules, ...(mode !== 'assigned' && L.MODES[mode]), ...(rules?.count && { count: rules.count }) }, person: person().id, at: Date.now(), simulation: simulation(rules?.sim), ...extra }); }
        catch (error) { if (error.code !== 'empty') throw error; say(t('Šādiem iestatījumiem nav uzdevumu. Atļaujiet vajadzīgo instrumentu vai izvēlieties citu tēmu.', 'There are no tasks for these settings. Allow the instrument needed or choose another topic.'), 'warn'); return route(); }
        if (!S.saveSession(session)) { say(t('Ierīces krātuve ir pilna. Izdzēsiet vecos treniņus sadaļā «Progress».', 'The storage of this device is full. Delete old sessions under Progress.'), 'bad'); return go('progress'); }
        go('run=' + session.id);
    }
    const sessionTitle = s => s.task?.title || [...new Set(s.items.map(item => item.sheet ? item.sheet.topic : L.topicOf(item.exercise.generator)))].slice(0, 2).map(topicName).join(', ') + (new Set(s.items.map(item => item.sheet ? item.sheet.topic : L.topicOf(item.exercise.generator))).size > 2 ? '…' : '');
    function run(id) {
        const session = S.session(id); if (!session || session.finishedAt) return go(session ? 'done=' + id : 'home');
        nav.hidden = true; body.className = 'lab-body lab-running';
        stop = labRun.mount(body, session, { title: sessionTitle(session), save: S.saveSession, leave: () => go(session.task ? 'tasks' : 'home'), done: () => { stop?.(); stop = null; location.replace('#done=' + id); } });
    }
    function done(id) {
        const session = S.session(id); if (!session) return go('home');
        const wrong = [...new Set(session.items.filter(item => item.exercise && item.state !== 'right').map(item => item.exercise.generator))];
        page(heading(sessionTitle(session), h('small', { class: 'muted' }, labRun.modeName(session.mode) + ' · ' + date(session.startedAt))), session.task ? send(session) : '', session.task ? formal(S.task(session.task.id)?.task) : '', ...labRun.report(session),
            session.task ? '' : h('div', { class: 'row' }, wrong.length ? button('reset', t('Trenēt kļūdas', 'Practise the mistakes'), () => begin('train', { ...session.rules, generators: wrong, count: Math.min(10, wrong.length * 3) }), { class: 'primary', 'data-again-wrong': true }) : '',
                button('play', t('Vēl viens tāds pats treniņš', 'Another session like this'), () => begin(session.mode, session.rules), { 'data-again': true }), button('reset', t('Tieši tie paši uzdevumi', 'Exactly the same tasks'), () => begin(session.mode, session.rules, { seeds: session.items.map(item => item.exercise.seed) }), { 'data-same': true }), button('measure', t('Mans progress', 'My progress'), () => go('progress'))));
    }

    // ---------- Sākums un tēmas ----------
    const state = () => L.progress(S.sessions(), person().id);
    const openSessions = () => mine().filter(s => !s.finishedAt).sort((a, b) => b.startedAt - a.startedAt);
    const resume = s => h('button', { type: 'button', class: 'lab-row', 'data-resume': s.id, onclick: () => go('run=' + s.id) }, icon('play'), h('span', {}, h('b', {}, sessionTitle(s)), h('small', {}, labRun.modeName(s.mode) + ' · ' + s.items.filter(item => item.state !== 'open').length + ' / ' + s.items.length + ' · ' + date(s.startedAt))));
    function card(id, all) { const p = all[id]; return h('button', { type: 'button', class: 'lab-card', 'data-topic': id, onclick: () => go('topic=' + id) }, h('span', { class: 'lab-card-icon' }, icon(routeTopics[id].icon)), h('b', {}, topicName(id)), h('span', { class: 'lab-card-foot' }, chip(p.state), p.last ? h('small', {}, t('pēdējais ', 'last ') + p.last.pct + ' %') : '')); }
    function home() {
        const all = state(), open = openSessions(), waiting = S.tasks().filter(x => x.person === person().id && L.mayStart(x.task, attempts(x.task.id), Date.now()) === 'yes' && !mine().some(s => s.task?.id === x.task.id && s.finishedAt)), weak = L.TOPICS.filter(topic => all[topic.id].state === 'repeat'), next = L.TOPICS.find(topic => all[topic.id].state === 'new') || L.TOPICS.find(topic => all[topic.id].state !== 'learned') || L.TOPICS[0];
        page(heading(t('Mācieties strādāt ar karti', 'Learn to work with a map')),
            open.length ? h('section', {}, h('h2', {}, t('Turpināt iesākto', 'Continue')), open.slice(0, 3).map(resume)) : '',
            waiting.length ? h('section', {}, h('h2', {}, t('Vadītāja uzdots', 'Set by the leader')), waiting.map(taskRow)) : '',
            weak.length ? h('section', {}, h('h2', {}, t('Atkārtot', 'Repeat')), weak.map(topic => h('button', { type: 'button', class: 'lab-row', onclick: () => begin('train', { topics: [topic.id], level: 1 }) }, icon('reset'), h('span', {}, h('b', {}, topicName(topic.id)), h('small', {}, t('Uzreiz pareizi ', 'Right at once ') + all[topic.id].score + ' %'))))) : '',
            h('section', {}, h('h2', {}, t('Ko darīt tālāk', 'What next')), h('div', { class: 'row' }, button('book', topicName(next.id), () => go('topic=' + next.id), { class: 'primary', 'data-next-topic': next.id }), button('play', t('Savs treniņš', 'Own training'), () => go('train')), button('lock', t('Piekļuves kods', 'Access code'), () => go('access')))),
            h('section', {}, h('h2', {}, t('Tēmas', 'Topics')), h('div', { class: 'lab-cards' }, L.TOPICS.map(topic => card(topic.id, all)))));
    }
    const topics = () => { const all = state(); page(heading(t('Tēmas', 'Topics')), h('div', { class: 'lab-cards' }, L.TOPICS.map(topic => card(topic.id, all)))); };
    const PARTS = [['theory', t('Teorija', 'Theory'), 'book'], ['demo', t('Izmēģināt', 'Try it'), 'eye'], ['tools', t('Ar instrumentiem', 'With instruments'), 'compass'], ['train', t('Treniņš', 'Training'), 'play'], ['test', t('Pašpārbaude', 'Self-check'), 'calculator']];
    function topic(id, part = 'theory') {
        const own = topicOf(id); if (!own) return go('topics');
        const parts = PARTS.filter(([key]) => key !== 'tools' || own.practical.length), box = h('div', { class: 'learn-' + part }), at = parts.some(([key]) => key === part) ? part : 'theory';
        page(h('div', { class: 'lab-heading' }, button('back', t('Tēmas', 'Topics'), () => go('topics'), { class: 'ghost sm' }), h('h1', {}, topicName(id)), routeTopics[id].review ? h('small', { class: 'muted' }, t('Tēmas metodiku vēl pārbauda.', 'The methodology of this topic is under review.')) : ''),
            h('div', { class: 'learn-parts', role: 'group', 'aria-label': t('Tēmas daļas', 'Parts of the topic') }, parts.map(([key, label, sign]) => h('button', { type: 'button', class: 'sm' + (key === at ? ' on' : ''), 'aria-pressed': String(key === at), 'data-part': key, onclick: () => go('topic=' + id + '&part=' + key) }, icon(sign), h('span', {}, label)))), box);
        const offer = (text, ...actions) => box.append(h('div', { class: 'learn-card lab-offer' }, h('p', {}, text), h('div', { class: 'row' }, actions)));
        const last = state()[id], level = last.state === 'learned' ? 3 : last.state === 'repeat' ? 1 : 2;
        if (at === 'theory') { box.append(...routeTopics[id].theory().filter(Boolean)); box.after(h('div', { class: 'row lab-after' }, button('eye', t('Tālāk: izmēģināt', 'Next: try it'), () => go('topic=' + id + '&part=demo'), { class: 'primary' }), button('play', t('Uzdevumi ar skaidrojumu', 'Tasks with explanations'), () => begin('learn', { topics: [id], practical: false, level: 1 }), { 'data-start': 'learn' }))); }
        else if (at === 'demo') stop = routeTopics[id].demo(box);
        else if (at === 'tools') offer(t('Strādājiet uz kartes ar īstiem digitālajiem instrumentiem: pārvietojiet, pagrieziet un nolasiet pats. Skaitļus karte priekšā nesaka.', 'Work on the map with real digital instruments: move, turn and read them yourself. The map does not tell you the numbers.'), ...own.practical.map(g => button('compass', genName(g), () => begin('train', { generators: [g], topics: [id], count: 5, level }), { class: 'primary', 'data-start': g })));
        else if (at === 'train') offer(t('Desmit uzdevumi. Pēc katras atbildes redzat kļūdas lielumu, varat prasīt padomu, mēģināt vēlreiz un apskatīt risinājumu.', 'Ten tasks. After every answer you see the size of the error, can ask for a hint, try again and look at the solution.'), ...LEVELS.map(([v, label]) => button('play', label, () => begin('train', { topics: [id], level: v }), { class: v === level ? 'primary' : '', 'data-start': 'train-' + v })));
        else offer(t('Desmit uzdevumi bez padomiem. Pareizās atbildes un kļūdu apskats ir beigās.', 'Ten tasks without hints. The right answers and the review of mistakes come at the end.'), ...LEVELS.map(([v, label]) => button('calculator', label, () => begin('test', { topics: [id], level: v }), { class: v === level ? 'primary' : '', 'data-start': 'test-' + v })));
    }

    // ---------- Savs treniņš ----------
    function train() {
        const ui = S.ui(), c = L.config(ui.train || { topics: ['scale'], scales: [25000] }), mode = ui.trainMode === 'test' ? 'test' : 'train';
        const form = labForm.training(c, { mode, changed: () => { const next = form.read(); S.saveUi({ ...S.ui(), train: next.rules, trainMode: next.mode }); } });
        page(heading(t('Savs treniņš', 'Own training')), form.node, h('div', { class: 'row lab-after' }, button('play', t('Sākt', 'Start'), () => { const { rules, mode } = form.read(); S.saveUi({ ...S.ui(), train: rules, trainMode: mode }); begin(mode, rules); }, { class: 'primary', 'data-start': 'own' })));
    }

    // ---------- Uzdotie darbi ----------
    const attempts = id => mine().filter(s => s.task?.id === id).length;
    const WHY = { early: t('Vēl nav sācies', 'Not open yet'), late: t('Termiņš ir beidzies', 'The deadline has passed'), attempts: t('Mēģinājumi ir izmantoti', 'No attempts left') };
    function taskRow(x) {
        const { task } = x, own = mine().filter(s => s.task?.id === task.id), open = own.find(s => !s.finishedAt), may = L.mayStart(task, own.length, Date.now()), c = task.rules;
        const facts = [c.count + t(' uzdevumi', ' tasks'), c.limitMin && c.limitMin + ' min', task.until && t('līdz ', 'until ') + date(task.until), c.attempts && t('mēģinājumi ', 'attempts ') + own.length + ' / ' + c.attempts, c.control === 'strict' && t('kontrolēts darbs', 'controlled work')].filter(Boolean).join(' · ');
        const grant = task.access && S.access(), allowed = !task.access ? 'yes' : !grant || grant.id !== task.access ? 'none' : A.may(grant, { started: !!open }, Date.now());
        return h('div', { class: 'lab-task', 'data-task': task.id }, h('b', {}, task.title || t('Uzdots darbs', 'Assigned work')), h('small', {}, facts), h('div', { class: 'row' },
            allowed !== 'yes' ? button('lock', t('Vajag derīgu piekļuves kodu', 'Needs a valid access code'), () => go('access'), {}) : open ? button('play', t('Turpināt', 'Continue'), () => go('run=' + open.id), { class: 'primary' }) : may === 'yes' ? button('play', own.length ? t('Mēģināt vēlreiz', 'Try again') : t('Sākt', 'Start'), () => startTask(x), { class: 'primary', 'data-begin': true }) : h('span', { class: 'chip warn' }, WHY[may]),
            own.filter(s => s.finishedAt).map(s => button(s.sentAt ? 'eye' : 'next', t('Mēģinājums ', 'Attempt ') + s.attempt + (s.sentAt ? '' : t(' · nodot', ' · hand in')), () => go('done=' + s.id), { class: s.sentAt ? '' : 'primary' }))), x.summaries?.length ? x.summaries.map(summaryBox) : '', own.some(s => s.finishedAt) ? formal(task) : '');
    }
    // Formālā pārbaude ir cits darbs RouteWrite. Treniņa rezultāts tur neskaitās, un tās rezultāts neparādās šeit.
    const formal = task => L.formal(task?.next) ? h('section', { class: 'learn-card lab-formal' }, h('h2', {}, t('Formālā pārbaude', 'Formal check')), h('p', {}, t('Vadītājs ir sagatavojis pārbaudi RouteWrite. Tā ir atsevišķs darbs ar savu vērtējumu; šī treniņa rezultātu tajā neieskaita.', 'The leader has prepared a check in RouteWrite. It is separate work with its own grade; the result of this training is not counted in it.')), h('div', { class: 'row' }, h('a', { class: 'button primary', href: '../routewrite/' + task.next, 'data-formal': true }, t('Atvērt pārbaudi RouteWrite', 'Open the check in RouteWrite')))) : '';
    const summaryBox = r => h('p', { class: 'lab-summary' }, t('Vadītāja kopsavilkums, mēģinājums ', 'Summary from the leader, attempt ') + r.attempt + ': ' + t('pareizi ', 'right ') + r.right + ' / ' + r.count + ' · ' + n(r.points) + ' / ' + n(r.max) + t(' punkti', ' points'), r.items ? h('span', { class: 'lab-mini' }, r.items.map(item => h('span', { class: 'chip ' + labRun.tone(item.state) }, String(item.n + 1)))) : '');
    function startTask(x) { if (!person().name) { people(null, () => startTask(x)); return; } begin('assigned', x.task.rules, { task: x.task, attempt: attempts(x.task.id) + 1 }); }
    function tasks() {
        const input = h('textarea', { id: 'lab-open', rows: 2, 'aria-label': t('Saite vai kods', 'Link or code') }), file = h('input', { type: 'file', accept: '.routelab,application/json', hidden: true, id: 'lab-file', onchange: async () => { const chosen = file.files[0]; file.value = ''; if (chosen) await take(async () => JSON.parse(await chosen.text())); } }), list = S.tasks().filter(x => x.person === person().id).sort((a, b) => b.addedAt - a.addedAt);
        page(heading(t('Uzdotie darbi', 'Assigned work')), list.length ? h('div', { class: 'lab-list' }, list.map(taskRow)) : h('p', { class: 'muted' }, t('Vēl nekas nav uzdots. Atveriet vadītāja saiti vai uzdevuma datni.', 'Nothing has been assigned yet. Open the link or the task file from the leader.')),
            h('section', {}, h('h2', {}, t('Atvērt uzdevumu', 'Open a task')), h('div', { class: 'lab-open' }, input, h('div', { class: 'row' }, button('next', t('Atvērt saiti', 'Open the link'), () => take(() => L_read(input.value)), { class: 'primary', 'data-open-link': true }), button('book', t('Atvērt datni', 'Open a file'), () => file.click()), file))));
    }
    const L_read = async text => await labPackets.read(text, 'lab') || await labPackets.read(text, 'summary') || await labPackets.read(text, 'access');
    const PROBLEM = { newer: t('Uzdevums veidots jaunākā RouteLab versijā. Atjauniniet lapu.', 'The task was made in a newer RouteLab. Update the page.'), changed: t('Uzdevuma noteikumi nesakrīt ar izsniegtajiem. Lūdziet vadītājam uzdevumu vēlreiz.', 'The rules of the task do not match those issued. Ask the leader for the task again.') };
    // Saņem uzdevumu, kopsavilkumu vai piekļuvi no saites vai datnes. Esošu uzdevumu ar tādu pašu ID nepārraksta.
    async function take(source) {
        try {
            const value = await source();
            if (value?.kind === 'lab.access') { S.saveAccess(A.merge(S.access(), A.open(A.read(value), Date.now()))); say(t('Piekļuve ir saglabāta šajā ierīcē.', 'The access is saved on this device.')); return go('access'); }
            if (value?.kind === 'lab.summary') { const x = S.task(value.task); if (!x || value.person !== x.person) throw Error('other'); S.saveTask({ ...x, ...(L.formal(value.next) && { task: { ...x.task, next: value.next } }), summaries: [...(x.summaries || []).filter(r => r.attempt !== value.attempt), value] }); say(t('Kopsavilkums ir saņemts.', 'The summary has been received.')); return go('tasks'); }
            const task = L.readTask(value), old = S.task(task.id);
            if (old && old.task.revision >= task.revision) { if (task.area || task.sheets) await labPictures.take(task); if (task.next && task.next !== old.task.next) S.saveTask({ ...old, task: { ...old.task, next: task.next } }); say(t('Šis uzdevums jau ir šajā ierīcē.', 'This task is already on this device.')); } else if (!S.saveTask({ v: 1, task: await labPictures.take(task), person: person().id, addedAt: Date.now() })) say(t('Ierīces krātuve ir pilna, uzdevums nav saglabāts.', 'The storage of this device is full, the task was not saved.'), 'bad'); else say(t('Uzdevums ir saņemts.', 'The task has been received.'));
        } catch (error) { say(PROBLEM[error?.code] || t('Šo saiti vai datni neizdevās nolasīt. Pārbaudiet, vai tā ir pilna un no RouteLab.', 'This link or file could not be read. Check that it is complete and from RouteLab.'), 'bad'); }
        go('tasks');
    }
    // Nodošana: šifrēts rezultāts kā QR, teksts vai datne. Atkārtota nodošana vadītājam nerada otru ierakstu.
    function send(session) {
        const box = h('section', { class: 'learn-card lab-send' }, h('h2', {}, t('Nododiet darbu vadītājam', 'Hand the work in to the leader')), h('p', {}, t('Rādiet QR kodu, nosūtiet tekstu vai saglabājiet datni. Atbildes var izlasīt tikai vadītājs.', 'Show the QR code, send the text or save the file. Only the leader can read the answers.')));
        labPackets.seal(L.result(session, person().name), session.task.ek).then(text => {
            const canvas = h('canvas', { class: 'lab-qr', 'aria-label': t('Rezultāta QR kods', 'QR code of the result') }), frames = text.length <= 8000 ? qrFrames(text) : []; let at = 0, timer = 0;
            const count = h('small', { class: 'muted' }), paint = () => { if (!canvas.isConnected && at) return clearInterval(timer); drawQR(frames[at % frames.length], canvas); count.textContent = frames.length > 1 ? t('Kods mainās pats: ', 'The code changes by itself: ') + (at % frames.length + 1) + ' / ' + frames.length : ''; at += 1; };
            const mark = () => { session.sentAt = Date.now(); S.saveSession(session); status.textContent = t('Atzīmēts kā nodots. Vajadzības gadījumā varat nodot vēlreiz.', 'Marked as handed in. You can hand it in again if needed.'); }, status = h('p', { role: 'status', class: 'muted' }, session.sentAt ? t('Nodots ', 'Handed in ') + date(session.sentAt) : '');
            box.append(...(frames.length ? [canvas, count] : []), h('div', { class: 'row' }, button('book', t('Kopēt tekstu', 'Copy the text'), async () => { try { await navigator.clipboard.writeText(text); mark(); } catch { area.hidden = false; area.select(); } }, { 'data-copy-result': true }), button('next', t('Saglabāt datni', 'Save the file'), () => { labForm.save(text, 'routelab-rezultats.txt', 'text/plain'); mark(); }), button('eye', t('Vadītājs nolasīja', 'The leader has read it'), mark, { class: 'primary', 'data-sent': true })), status);
            if (session.task.ib && routeInbox.ready()) box.querySelector('.row').prepend(remote(session, text, mark, status));
            const area = h('textarea', { rows: 3, readonly: true, hidden: true, id: 'lab-result-text' }, text); area.value = text; box.append(area);
            if (frames.length) { paint(); if (frames.length > 1) timer = setInterval(paint, 800); }
        }).catch(() => box.append(h('p', { class: 'rtool-warn' }, t('Rezultātu neizdevās sagatavot. Darbs ir saglabāts šajā ierīcē, mēģiniet vēlreiz.', 'The result could not be prepared. The work is saved on this device, try again.'))));
        return box;
    }

    // Attālināta nodošana: tas pats šifrētais teksts RouteMaster iesūtnē. Atkārtota sūtīšana dublikātu nerada, un QR vienmēr paliek kā rezerve.
    function remote(session, text, mark, status) {
        const time = at => date(at), b = button('next', session.receipt ? t('Pārbaudīt, vai saņemts', 'Check whether it was received') : t('Nosūtīt vadītājam', 'Send to the leader'), async () => {
            b.disabled = true;
            try {
                if (session.receipt) { const got = await routeInbox.status(session.task.ib, session.receipt.id); status.textContent = got?.delivered ? t('Vadītājs darbu ir saņēmis.', 'The leader has received the work.') : t('Darbs ir serverī un gaida vadītāju.', 'The work is on the server and waits for the leader.'); }
                else { const got = await routeInbox.put(session.task.ib, text, { hint: 'work' }); if (!got?.ok) throw Error(got?.error); session.receipt = { id: got.id, at: got.receipt.at }; mark(); status.textContent = t('Nosūtīts. Serveris darbu saņēma ', 'Sent. The server received the work ') + time(got.receipt.at) + '.'; b.lastChild.textContent = t('Pārbaudīt, vai saņemts', 'Check whether it was received'); }
            } catch (error) { console.warn(error); status.textContent = error?.message === 'not-found' ? t('Vadītāja iesūtne vairs nav atvērta. Nododiet darbu ar QR kodu, tekstu vai datni.', 'The leader’s inbox is no longer open. Hand in with the QR code, the text or the file.') : t('Nosūtīt neizdevās. Darbs ir saglabāts; mēģiniet vēlreiz vai nododiet ar QR kodu, tekstu vai datni.', 'Sending failed. The work is saved; try again or hand it in with the QR code, the text or the file.'); }
            b.disabled = false;
        }, { class: 'primary', 'data-remote': true }); return b;
    }

    // ---------- Progress ----------
    function progress() {
        const all = state(), list = mine().sort((a, b) => b.startedAt - a.startedAt), minutes = ms => n(ms / 60000, 0) + ' min';
        const line = p => { if (p.series.length < 2) return ''; const last = p.series.slice(-12), w = 160, x = i => 6 + (w - 12) * i / (last.length - 1), y = v => 38 - v * .32; return routePictures.s('svg', { viewBox: `0 0 ${w} 44`, class: 'lab-line', role: 'img', 'aria-label': t('Pareizo atbilžu daļa pa treniņiem: ', 'Share of right answers by session: ') + last.map(v => v.pct + ' %').join(', ') }, routePictures.s('path', { d: 'M' + last.map((v, i) => x(i) + ' ' + y(v.pct)).join('L') }), last.map((v, i) => routePictures.s('circle', { cx: x(i), cy: y(v.pct), r: 2.6 }))); };
        const row = topic => { const p = all[topic.id]; return h('details', { class: 'lab-item', 'data-progress': topic.id }, h('summary', {}, chip(p.state), ' ', h('b', {}, topicName(topic.id)), h('small', {}, p.items ? p.right + ' / ' + p.items + t(' pareizi', ' right') : ''), line(p)),
            p.items ? h('div', {}, h('ul', {}, h('li', {}, t('Uzreiz pareizi pēdējos ', 'Right at once in the last ') + Math.min(L.RULE.last, p.recent.length) + ': ' + p.score + ' %'), p.last && h('li', {}, t('Pēdējais rezultāts: ', 'Last result: ') + p.last.right + ' / ' + p.last.count), p.best && h('li', {}, t('Labākais rezultāts: ', 'Best result: ') + p.best.right + ' / ' + p.best.count), h('li', {}, t('Mēģinājumi: ', 'Tries: ') + p.tries + ' · ' + t('laiks: ', 'time: ') + minutes(p.ms)),
                Object.entries(p.errors).map(([id, e]) => h('li', {}, genName(id) + ': ' + t('vidējā kļūda ', 'mean error ') + n(e.mean, 1) + ' ' + labTask.unit(X.generators[id].unit) + t(', pēdējā ', ', last ') + n(e.last, 1)))), h('div', { class: 'row' }, button('play', t('Trenēt', 'Practise'), () => begin('train', { topics: [topic.id], level: p.state === 'learned' ? 3 : 1 }), { class: 'sm' }))) : h('p', { class: 'muted' }, t('Vēl nav rezultātu.', 'No results yet.'))); };
        page(heading(t('Progress', 'Progress')), h('p', { class: 'muted' }, t('«Apgūts» nozīmē: no pēdējiem 10 uzdevumiem vismaz 8 pareizi uzreiz un bez padoma. Treniņu rezultāti paliek tikai šajā ierīcē.', '“Learned” means: at least 8 of the last 10 tasks right at once and without a hint. Training results stay on this device only.')), h('div', { class: 'lab-list' }, L.TOPICS.map(row)),
            h('section', {}, h('h2', {}, t('Visi treniņi', 'All sessions')), list.length ? h('div', { class: 'lab-list' }, list.map(s => { const sum = L.summary(s); return h('div', { class: 'lab-history' }, s.finishedAt ? h('button', { type: 'button', class: 'lab-row', 'data-done': s.id, onclick: () => go('done=' + s.id) }, icon('eye'), h('span', {}, h('b', {}, sessionTitle(s)), h('small', {}, labRun.modeName(s.mode) + ' · ' + date(s.startedAt) + (s.items[0]?.sheet || s.task && s.rules.summary === 'none' ? '' : ' · ' + sum.right + ' / ' + sum.count)))) : resume(s),
                button('close', t('Dzēst', 'Delete'), () => remove(s), { class: 'ghost sm', 'data-delete': s.id })); })) : h('p', { class: 'muted' }, t('Vēl nav treniņu.', 'No sessions yet.'))),
            h('div', { class: 'row lab-after' }, button('next', t('Lejupielādēt manus datus', 'Download my data'), () => labForm.save(JSON.stringify({ kind: 'lab.backup', version: 1, at: Date.now(), person: person(), sessions: mine() }), 'routelab-progress.json', 'application/json'))));
    }
    function remove(s) {
        const box = h('dialog', { class: 'rm-dialog' }, h('h2', {}, t('Dzēst šo treniņu?', 'Delete this session?')), h('p', {}, sessionTitle(s) + ' · ' + date(s.startedAt) + '. ' + (s.task && !s.sentAt ? t('Šis uzdotais darbs vēl nav nodots vadītājam. ', 'This assigned work has not been handed in yet. ') : '') + t('To nevar atjaunot, un tas pazudīs arī no progresa.', 'It cannot be restored and it disappears from the progress too.')), h('div', { class: 'row' }, button(null, t('Dzēst', 'Delete'), () => { S.dropSession(s.id); box.close(); route(); }, { class: 'danger', 'data-delete-yes': true }), button(null, t('Atcelt', 'Cancel'), () => box.close())));
        box.addEventListener('close', () => box.remove()); document.body.append(box); box.showModal();
    }

    // ---------- Piekļuves kods (demonstrācija) ----------
    const ACCESS = { active: [t('Aktīva', 'Active'), 'ok'], unopened: [t('Vēl nav atvērta', 'Not opened yet'), ''], waiting: [t('Vēl nav sākusies', 'Not started yet'), 'warn'], expired: [t('Termiņš beidzies', 'Expired'), 'bad'], revoked: [t('Atsaukta', 'Revoked'), 'bad'] };
    function access() {
        const grant = S.access(), now = Date.now(), input = h('input', { id: 'lab-code', autocomplete: 'off', placeholder: 'ABCD-2345', 'aria-label': t('Piekļuves kods vai saite', 'Access code or link') });
        const enter = async () => {
            const text = input.value.trim(); if (/access=/.test(text)) return take(() => labPackets.read(text, 'access'));
            try { const store = routeModule.store, got = A.redeem(A.desk(store.read('lab-lead:desk')), text, Date.now()); store.write('lab-lead:desk', got.desk); S.saveAccess(A.merge(S.access(), got.grant)); say(t('Kods ir pieņemts.', 'The code is accepted.')); }
            catch { say(t('Kods nav atrasts. Šajā paraugā kods darbojas tikai tajā pašā pārlūkā, kur to izveidoja; citā ierīcē atveriet piekļuves saiti.', 'The code was not found. In this prototype a code works only in the browser where it was made; on another device open the access link.'), 'warn'); }
            route();
        };
        const status = grant && A.status(grant, now);
        page(heading(t('Piekļuves kods', 'Access code')), h('p', { class: 'notice warn' }, t('Demonstrācija: termiņu pārbauda tikai šī ierīce. Brīvais treniņš ir atvērts visiem, maksas ierobežojumu nav.', 'Demonstration: only this device checks the term. Free training is open to everybody and there are no paid limits.')),
            grant ? h('section', { class: 'learn-card', 'data-grant': status }, h('h2', {}, grant.name || t('Vadītāja piešķirta piekļuve', 'Access given by the leader'), ' ', h('span', { class: 'chip ' + ACCESS[status][1] }, ACCESS[status][0])), h('ul', {}, h('li', {}, t('Tēmas: ', 'Topics: ') + grant.topics.map(topicName).join(', ')), grant.from ? h('li', {}, t('No ', 'From ') + date(grant.from) + t(' līdz ', ' to ') + date(grant.until)) : h('li', {}, grant.days + t(' dienas', ' days'))),
                status === 'active' ? h('div', { class: 'row' }, grant.topics.map(id => button('book', topicName(id), () => go('topic=' + id), { class: 'sm' }))) : h('p', {}, t('Jaunu darbu ar šo piekļuvi sākt nevar. Jūsu rezultāti un progress paliek šajā ierīcē. Pagarināt var vadītājs.', 'No new work can be started with this access. Your results and progress stay on this device. The leader can extend it.'))) : '',
            h('section', {}, h('h2', {}, t('Ievadīt kodu', 'Enter a code')), h('form', { class: 'lab-code', onsubmit: event => { event.preventDefault(); enter(); } }, input, h('button', { type: 'submit', class: 'primary', 'data-redeem': true }, t('Pieslēgties', 'Connect')))));
    }
    // Vairāki dalībnieki vienā ierīcē: vārds paliek ierīcē un nonāk tikai nodotajā, šifrētajā rezultātā.
    function people(event, after) {
        const all = S.people(), input = h('input', { id: 'lab-name', autocomplete: 'name', maxlength: 80, value: person().name }), box = h('dialog', { class: 'rm-dialog' }, h('form', { onsubmit: e => { e.preventDefault(); const now = S.people(); S.savePeople({ ...now, list: now.list.map(x => x.id === now.current ? { ...x, name: input.value.trim() } : x) }); if (input.value.trim()) { box.close(); paintWho(); after ? after() : route(); } } },
            h('h2', {}, t('Kas Jūs esat?', 'Who are you?')), h('p', { class: 'muted' }, t('Vārdu redz tikai šajā ierīcē un vadītājs nodotajā darbā.', 'The name is seen only on this device and by the leader in work you hand in.')), h('label', { for: 'lab-name' }, t('Vārds vai segvārds', 'Name or nickname')), input,
            all.list.length > 1 ? h('div', { class: 'row' }, all.list.filter(x => x.id !== all.current).map(x => button('board', x.name || t('Dalībnieks', 'Participant'), () => { S.savePeople({ ...S.people(), current: x.id }); box.close(); paintWho(); route(); }, { class: 'sm' }))) : '',
            h('div', { class: 'row' }, h('button', { type: 'submit', class: 'primary', 'data-name-ok': true }, t('Saglabāt', 'Save')), button(null, t('Cits dalībnieks', 'Another participant'), () => { const id = L.newId('p'), now = S.people(); S.savePeople({ ...now, current: id, list: [...now.list, { id, name: '' }] }); box.close(); paintWho(); people(null, after); }), button(null, t('Atcelt', 'Cancel'), () => box.close()))));
        box.addEventListener('close', () => box.remove()); document.body.append(box); box.showModal(); input.focus();
    }

    function route() {
        stop?.(); stop = null; document.querySelectorAll('dialog[open]').forEach(x => x.close());
        const raw = location.hash.slice(1); if (/^(lab|summary|access)=[\w-]{8,}/.test(raw)) { history.replaceState(null, '', location.pathname); take(() => L_read('#' + raw)); return; }
        const at = new URLSearchParams(raw), first = raw.split(/[=&]/)[0] || 'home', section = { topic: 'topics', done: 'progress', access: 'home' }[first] || first;
        nav.hidden = false; nav.replaceChildren(...NAV.map(([id, label, sign]) => h('a', { href: '#' + id, class: id === section ? 'on' : '', 'aria-current': id === section ? 'page' : null, 'data-nav': id }, icon(sign), h('span', {}, label))));
        document.title = (NAV.find(([id]) => id === section)?.[1] || '') + ' · RouteLab';
        ({ home, topics, train, tasks, progress, access, topic: () => topic(at.get('topic'), at.get('part') || 'theory'), run: () => run(at.get('run')), done: () => done(at.get('done')) }[first] || home)();
    }
    addEventListener('hashchange', route); addEventListener('pagehide', () => stop?.());
    paintWho(); route();
});
