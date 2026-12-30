// Norises ekrāns visiem četriem režīmiem: uzdevums, atbilde, palīdzība, laiks un kļūdu apskats beigās.
const labRun = (() => {
    const { t, h, button, icon, english } = routeModule, L = routeLab, X = routeExercises, P = routePictures, n = P.n;
    const MODE = { learn: ['Mācīšanās', 'Learning'], train: ['Vadīts treniņš', 'Guided training'], test: ['Pašpārbaude', 'Self-check'], assigned: ['Uzdots darbs', 'Assigned work'] };
    const modeName = id => t(...MODE[id]);
    const clock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const STATE = { right: ['Pareizi', 'Right'], wrong: ['Nepareizi', 'Wrong'], shown: ['Skatīts risinājums', 'Solution shown'], open: ['Nav atbildēts', 'Not answered'], sent: ['Atbildēts', 'Answered'], empty: ['Nav atbildēts', 'Not answered'], unknown: ['Nevar novērtēt', 'Cannot be graded'] }, stateName = id => t(...STATE[id]);
    const tone = id => id === 'right' ? 'ok' : id === 'wrong' ? 'bad' : '';

    const solution = item => { const lines = X.explain(item.exercise, english, { tolerance: item.spec.tolerance }); return h('div', { class: 'learn-solution' }, h('b', {}, t('Pareizā atbilde: ', 'Right answer: ') + labTask.right(item)), h('ol', {}, lines.map(line => h('li', {}, line)))); };
    // Kļūdas iemesls, ja izvēlēts cita mēroga noteicējs. Mērogu pats nemaina, tikai pasaka.
    const readerNote = item => { const l = labTask.look(item), last = item.tries.at(-1); if (!last?.reader || !l.map || l.strict) return null; const need = X.taskScale(l.map); return last.reader === need ? null : h('p', {}, t(`Noteicējs bija mērogam ${routeTools.ratio(last.reader)}, bet uzdevumam vajag ${routeTools.ratio(need)}.`, `The coordinate scale was for ${routeTools.ratio(last.reader)}, but the task needs ${routeTools.ratio(need)}.`)); };

    // `save` atdod false, ja krātuve ir pilna. `done` izsauc pēc pabeigšanas, `leave` — izejot ar saglabātu darbu.
    function mount(root, session, { save, done, leave, title }) {
        const c = session.rules, strict = !!session.items[0]?.sheet; let index = Math.min(session.index, session.items.length - 1), bench = null, view = null, began = 0, tools = [], timer = 0, answerField = null, dialog = null, dead = false;
        const head = h('div', { class: 'lab-run-head' }), dots = h('ol', { class: 'lab-dots', 'aria-label': t('Uzdevumi', 'Tasks') }), stage = h('div', { class: 'lab-stage' }), time = h('span', { class: 'lab-time', role: 'timer' }), full = h('p', { class: 'rtool-warn', hidden: true, role: 'alert' }, t('Ierīces krātuve ir pilna, atbildes netiek saglabātas. Sadaļā «Progress» lejupielādējiet datus un izdzēsiet vecos treniņus.', 'The storage of this device is full, answers are not being saved. Under Progress download your data and delete old sessions.'));
        root.replaceChildren(h('div', { class: 'lab-run' }, head, full, stage));
        const keep = () => { session.index = index; full.hidden = save(session) !== false; };
        const stop = () => { bench?.destroy(); view?.destroy?.(); bench = view = null; dialog?.close(); };
        // Laiku skaita tikai, kamēr uzdevums ir redzams.
        const spent = () => { const ms = began && !document.hidden ? Date.now() - began : 0; began = Date.now(); return Math.min(ms, 3600000); };
        let carried = 0; const pause = () => { if (document.hidden) { carried += began ? Date.now() - began : 0; began = 0; keep(); } else began = Date.now(); };
        document.addEventListener('visibilitychange', pause);
        function tick() { if (dead) return; if (session.endsAt && !session.finishedAt) { const left = session.endsAt - Date.now(); time.textContent = clock(left); time.classList.toggle('low', left < 60000); if (left <= 0) { L.finish(session, session.endsAt, true); keep(); end(); return; } } }
        function paintHead() {
            const item = session.items[index], showState = c.showErrors && !strict;
            dots.replaceChildren(...session.items.map((x, i) => h('li', {}, h('button', { type: 'button', class: 'lab-dot ' + (showState || session.finishedAt ? tone(x.state) : x.tries.length ? 'sent' : '') + (i === index ? ' now' : ''), 'aria-current': i === index ? 'step' : null, 'aria-label': (i + 1) + (x.tries.length || x.state !== 'open' ? ', ' + (showState ? stateName(x.state === 'open' ? 'wrong' : x.state) : stateName('sent')) : ''), onclick: () => go(i) }, String(i + 1)))));
            head.replaceChildren(h('div', { class: 'lab-run-title' }, h('b', {}, title), h('small', {}, modeName(session.mode) + ' · ' + (index + 1) + ' / ' + session.items.length)), c.progress || session.mode !== 'assigned' ? dots : '', session.endsAt ? time : '', button('close', t('Iziet, darbs paliek saglabāts', 'Leave, the work stays saved'), () => { item.ms += 0; keep(); leave(); }, { class: 'ghost lab-leave', 'data-leave': true }));
            dots.querySelector('.now')?.scrollIntoView?.({ block: 'nearest', inline: 'center' }); tick();
        }
        function go(next) { if (next === index) return; index = Math.min(Math.max(next, 0), session.items.length - 1); keep(); draw(); }
        const unanswered = () => session.items.findIndex(item => item.state === 'open');
        function draw() {
            stop(); began = Date.now(); carried = 0; tools = []; complete.sure = false;
            const item = session.items[index], l = labTask.look(item), result = h('div', { class: 'learn-result', 'aria-live': 'polite' }), row = h('div', { class: 'row learn-row' }), panel = h('div', { class: 'lab-panel' }), visual = h('div', { class: l.map ? 'lab-map' : 'learn-picture' });
            answerField = labTask.field(l, item.tries.at(-1)?.value); if (l.input !== 'place') answerField.node.addEventListener('keydown', event => { if (event.key === 'Enter' && event.target.type === 'radio') { event.preventDefault(); judge(); } });
            const form = h('form', { class: 'learn-form', novalidate: true, onsubmit: event => { event.preventDefault(); judge(); } }, answerField.node, row);
            panel.append(l.title ? h('small', { class: 'learn-count' }, l.title) : '', h('p', { class: 'learn-prompt' }, l.prompt), form, result);
            stage.className = 'lab-stage' + (l.map ? ' with-map' : ''); stage.replaceChildren(...(l.map ? [visual, panel] : [h('div', { class: 'learn-task' }, panel, visual)]));
            if (l.map) {
                visual.addEventListener('place', event => answerField.set?.(event.detail));
                bench = labTask.workbench(visual, { l, rules: c, place: l.input === 'place' ? item.tries.at(-1)?.value : null, reader: item.reader, used: list => { tools = [...new Set([...tools, ...list])]; }, readerChanged: v => { item.reader = v; keep(); } });
            } else if (l.picture?.src) { const image = h('img', { class: 'learn-map', alt: t('Uzdevuma attēls', 'Picture of the task') }); labPictures.url(l.picture.src).then(src => { image.src = src; }, error => { console.error(error); image.replaceWith(h('p', { class: 'rtool-warn' }, t('Attēls šajā ierīcē nav atrasts. Atveriet uzdevuma datni vēlreiz.', 'The picture was not found on this device. Open the task file again.'))); }); visual.append(h('figure', { class: 'learn-fig' }, image)); }
            else if (!l.strict && routeTrainer.views[item.exercise.generator]) { view = routeTrainer.views[item.exercise.generator](item.exercise.given, false); visual.append(view.node); } else visual.hidden = true;
            const next = primary => { const open = unanswered(), last = open < 0; return button('next', last ? t('Pabeigt', 'Finish') : t('Nākamais', 'Next'), () => last ? complete() : go(session.items.findIndex((x, i) => i > index && x.state === 'open') >= 0 ? session.items.findIndex((x, i) => i > index && x.state === 'open') : open), { class: primary ? 'primary' : '', 'data-next': true }); };
            const calculator = c.calculator && button('calculator', t('Kalkulatori', 'Calculators'), calculators, { class: 'sm', 'data-calculators': true });
            const close = () => { form.querySelectorAll('input').forEach(input => { input.disabled = true; }); bench?.close(); row.replaceChildren(next(true), ...(calculator ? [calculator] : [])); };
            function feedback(got) {
                const see = L.visible(session, item), out = [];
                if (see.verdict && item.state !== 'shown') out.push(h('p', { class: item.state === 'right' ? 'learn-right' : 'learn-wrong' }, item.state === 'right' ? t('Pareizi.', 'Right.') : t('Nav pareizi.', 'Not right.'), ' ', labTask.offText(item, got?.off ?? item.tries.at(-1)?.off)), item.state !== 'right' && readerNote(item) || '');
                else if (item.state !== 'shown') out.push(h('p', { class: 'learn-note' }, t('Atbilde ir saglabāta.', 'The answer is saved.'), ' ', labTask.value(item.tries.at(-1)?.value, l)));
                if (see.solution) { out.push(solution(item)); if (l.map && l.input === 'place' && item.state !== 'right') bench.reveal(X.answer(item.exercise)); }
                result.replaceChildren(...out);
            }
            function judge() {
                if (bench?.needsReader()) { result.replaceChildren(h('p', { class: 'learn-wrong' }, t('Vispirms izvēlieties noteicēja mērogu.', 'First choose what scale the coordinate scale is for.'))); return; }
                if (bench) tools = [...new Set([...tools, ...bench.open()])];
                const got = L.answer(session, index, answerField.read(), { at: Date.now(), ms: spent() + carried, tools, reader: tools.includes('coordinateScale') ? bench?.reader() ?? null : null }); carried = 0;
                if (got.state === 'closed') { L.finish(session, session.endsAt || Date.now(), true); keep(); end(); return; }
                if (got.state === 'empty') { result.replaceChildren(h('p', { class: 'learn-note' }, l.input === 'place' ? t('Vispirms uzlieciet punktu kartē.', 'Place the point on the map first.') : t('Ierakstiet vai izvēlieties atbildi.', 'Write or choose an answer.'))); return; }
                if (got.state === 'tools') { result.replaceChildren(h('p', { class: 'learn-wrong' }, t('Šim uzdevumam jālieto: ', 'This task must be done with: ') + got.missing.map(routeTools.name).join(', ').toLowerCase() + '.')); return; }
                keep(); paintHead();
                if (got.final) { feedback(got); close(); row.firstChild.focus({ preventScroll: true }); panel.scrollTop = panel.scrollHeight; return; }
                result.replaceChildren(h('p', { class: 'learn-wrong' }, t('Vēl nav pareizi. ', 'Not right yet. '), labTask.offText(item, got.off), ' ', t('Atlikuši mēģinājumi: ', 'Tries left: ') + got.left + '.'), readerNote(item) || '');
            }
            const hintText = !l.strict && X.hint(item.exercise, english);
            row.append(h('button', { type: 'submit', class: 'primary', 'data-check': true }, c.showErrors && !strict ? t('Pārbaudīt', 'Check') : t('Saglabāt atbildi', 'Save the answer')),
                ...(c.hints && hintText ? [button('book', t('Padoms', 'Hint'), () => { if (L.hint(session, index)) { keep(); result.replaceChildren(h('p', { class: 'learn-note', 'data-hint': true }, hintText)); } }, { class: 'sm' })] : []),
                ...(c.solution === 'each' && c.showErrors ? [button('eye', t('Parādīt risinājumu', 'Show the solution'), () => { item.ms += spent(); L.giveUp(session, index); keep(); paintHead(); feedback(); close(); }, { class: 'sm', 'data-give-up': true })] : []),
                ...(calculator ? [calculator] : []), ...(session.items.length > 1 ? [button(null, t('Izlaist pagaidām', 'Skip for now'), () => go((index + 1) % session.items.length), { class: 'sm ghost', 'data-skip': true })] : []),
                ...(unanswered() >= 0 && !c.showErrors ? [button(null, t('Pabeigt darbu', 'Finish the work'), complete, { class: 'sm ghost', 'data-finish': true })] : []));
            if (item.state !== 'open') { feedback(); close(); }
            paintHead();
        }
        function calculators() {
            const box = h('div', {}); dialog = h('dialog', { class: 'rm-dialog lab-calculators', 'aria-label': t('Kalkulatori', 'Calculators') }, h('div', { class: 'rm-dialog-head' }, h('h2', {}, t('Kalkulatori', 'Calculators')), button('close', t('Aizvērt', 'Close'), () => dialog.close(), { class: 'ghost' })), box);
            routeCalculators.mount(box, {}); dialog.addEventListener('close', () => { dialog?.remove(); dialog = null; }); document.body.append(dialog); dialog.showModal();
        }
        function complete() {
            const left = session.items.filter(item => item.state === 'open').length;
            if (left && !complete.sure) { complete.sure = true; const box = stage.querySelector('.learn-result'); box.replaceChildren(h('p', { class: 'learn-wrong' }, t('Vēl nav atbildēti uzdevumi: ', 'Tasks not answered yet: ') + left + '. ' + t('Pēc pabeigšanas atbildes mainīt nevar.', 'After finishing the answers cannot be changed.')), h('div', { class: 'row' }, button(null, t('Tomēr pabeigt', 'Finish anyway'), complete, { class: 'primary', 'data-finish-anyway': true }), button(null, t('Turpināt', 'Continue'), () => { complete.sure = false; box.replaceChildren(); }))); return; }
            L.finish(session, Date.now()); keep(); end();
        }
        function end() { clearInterval(timer); stop(); done(session); }
        complete.sure = false; timer = setInterval(tick, 500);
        if (L.over(session, Date.now()) && !session.finishedAt) { L.finish(session, session.endsAt, true); keep(); queueMicrotask(end); } else draw();
        return () => { dead = true; clearInterval(timer); document.removeEventListener('visibilitychange', pause); stop(); };
    }

    // Beigu lapa: skaitļi un kļūdu apskats pēc noteikumiem.
    function report(session) {
        const s = L.summary(session), strict = !!session.items[0]?.sheet, hidden = strict || session.mode === 'assigned' && session.rules.summary === 'none', detail = !hidden && (session.mode !== 'assigned' || session.rules.summary === 'detail'), minutes = ms => ms < 60000 ? Math.round(ms / 1000) + ' s' : n(ms / 60000, 1) + ' min';
        const fact = (label, text) => h('div', { class: 'lab-fact' }, h('b', {}, text), h('small', {}, label));
        return [session.timedOut && h('p', { class: 'rtool-warn' }, t('Laiks beidzās, tāpēc darbs pabeigts automātiski.', 'Time ran out, so the work was finished automatically.')),
            h('div', { class: 'lab-facts' }, hidden ? fact(t('atbildēti', 'answered'), s.answered + ' / ' + s.count) : [fact(t('pareizi', 'right'), s.right + ' / ' + s.count), fact(t('ar pirmo reizi', 'at the first try'), String(s.first)), fact(t('neatbildēti', 'not answered'), String(s.empty)), session.mode === 'assigned' && fact(t('punkti', 'points'), n(s.points) + ' / ' + n(s.max))], fact(t('laiks', 'time'), minutes(s.ms))),
            hidden && h('p', { class: 'muted' }, t('Vērtējumu paziņo vadītājs.', 'The leader announces the grade.')),
            detail && h('div', { class: 'lab-review' }, h('h3', {}, t('Uzdevumi', 'Tasks')), session.items.map((item, i) => { const l = labTask.look(item), see = L.visible(session, item), last = item.tries.at(-1); return h('details', { class: 'lab-item' }, h('summary', {}, h('span', { class: 'chip ' + tone(item.state) }, stateName(item.state)), ' ', (i + 1) + '. ' + l.title), h('p', {}, l.prompt), item.tries.length ? h('ol', { class: 'lab-tries' }, item.tries.map(x => h('li', {}, labTask.value(x.value, l) + ' ', h('small', { class: 'muted' }, labTask.offText(item, x.off), x.reader ? ' ' + t('Noteicējs ', 'Coordinate scale ') + routeTools.ratio(x.reader) + '.' : '')))) : '', last && item.state === 'wrong' ? readerNote(item) || '' : '', see.solution ? solution(item) : ''); }))].filter(Boolean);
    }
    return { mount, report, modeName, stateName, clock, tone };
})();
