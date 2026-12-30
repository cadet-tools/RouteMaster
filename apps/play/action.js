// Praktiskās darbības skats pie kontrolpunkta. Šī ir RouteAction saskarne RoutePlay pusē (docs/ROUTEPLAY-STATUS.md, «Darbības saskarne»):
//   avots `source.find(id, revision)` dod `action.task` bez pareizajām atbildēm; RoutePlay dod vietu un saņem { status, answer }.
// Pašlaik vienīgais avots ir demonstrācijas uzdevumi. Kad būs RouteAction, mainās tikai `source`.
const routePlayAction = (source => {
    const { h, t, en, button, chip } = routeGoUI, pick = pair => pair[en() ? 1 : 0];
    /** `entry` ir atvērtais ieraksts (`run.actions`), `draft(answer)` glabā nepabeigtu atbildi, `done(status, answer)` to nodod. */
    function view({ entry, must, draft, done, later }) {
        const task = source.find(entry.id, entry.revision);
        if (!task) return h('section', { class: 'card' }, h('h2', {}, t('Uzdevumu neizdevās atvērt', 'The task could not be opened')), h('p', {}, t('Šis uzdevums programmā nav atrasts. Ierašanās ir saglabāta; pasakiet to vadītājam.', 'This task was not found in the app. Your arrival is saved; tell your instructor.')), button(t('Turpināt distanci', 'Continue the course'), () => done('skipped', ''), 'primary lg', { 'data-action': 'skip' }));
        const error = h('p', { class: 'field-err', role: 'alert' });
        let value = entry.answer, body, order;
        const set = x => { value = x; draft(x); };
        if (task.type === 'number') body = h('label', { class: 'go-field' }, h('span', {}, t('Atbilde', 'Answer') + (task.unit ? ', ' + task.unit : '')), h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', maxlength: 20, value, 'data-action': 'answer', oninput: e => set(e.target.value) }));
        else if (task.type === 'text') body = h('label', { class: 'go-field' }, h('span', {}, t('Atbilde', 'Answer')), h('textarea', { rows: 3, maxlength: 500, value, 'data-action': 'answer', oninput: e => set(e.target.value) }));
        else if (task.type === 'choice') body = h('div', { class: 'play-options', role: 'radiogroup', 'aria-label': pick(task.title) }, task.options.map((o, i) => h('label', {}, h('input', { type: 'radio', name: 'action', value: String(i), checked: value === String(i), onchange: () => set(String(i)) }), h('span', {}, pick(o)))));
        else if (task.type === 'sequence') {
            order = /^\d+(,\d+)*$/.test(value) ? value.split(',').map(Number) : task.options.map((_, i) => i); value = order.join();
            body = h('ol', { class: 'play-order' });
            const paint = () => body.replaceChildren(...order.map((o, i) => h('li', {}, h('span', {}, pick(task.options[o])), button('↑', () => move(i, -1), 'iconbtn', { disabled: !i, 'aria-label': t('Pārvietot augstāk: ', 'Move up: ') + pick(task.options[o]) }), button('↓', () => move(i, 1), 'iconbtn', { disabled: i === order.length - 1, 'aria-label': t('Pārvietot zemāk: ', 'Move down: ') + pick(task.options[o]) }))));
            const move = (i, by) => { order.splice(i + by, 0, order.splice(i, 1)[0]); set(order.join()); paint(); };
            paint();
        } else body = h('p', { class: 'muted' }, task.type === 'inspect' ? t('Izpildi novērtēs vadītājs. Nospiediet pogu, kad esat to parādījis vai pabeidzis.', 'The instructor will assess it. Press the button when you have shown or finished it.') : t('Nospiediet pogu, kad darbība ir izpildīta.', 'Press the button when the action is done.'));
        const send = () => {
            let answer = String(value).trim();
            if (task.type === 'number') { answer = answer.replace(/\s/g, '').replace(',', '.'); if (!/^-?\d+(\.\d+)?$/.test(answer)) { error.textContent = t('Ierakstiet skaitli.', 'Enter a number.'); return; } }
            else if (task.type === 'choice' && answer === '') { error.textContent = t('Izvēlieties vienu atbildi.', 'Choose one answer.'); return; }
            else if (task.type === 'text' && !answer) { error.textContent = t('Ierakstiet atbildi.', 'Enter an answer.'); return; }
            done('answered', task.type === 'confirm' || task.type === 'inspect' ? '' : answer);
        };
        return h('section', { class: 'card play-action' }, h('div', { class: 'row' }, h('h2', {}, pick(task.title)), h('div', { class: 'spacer' }), task.demo && chip(t('Demonstrācijas uzdevums', 'Demonstration task'), 'warn'), must && chip(t('Obligāts', 'Mandatory'), 'warn')),
            h('p', { class: 'play-prompt' }, pick(task.prompt)), task.limitSec > 0 && h('p', { class: 'play-limit', 'data-limit': task.limitSec, 'data-from': entry.startedSec }), task.maxAttempts > 1 && h('p', { class: 'muted' }, t('Mēģinājums ', 'Attempt ') + entry.try + t(' no ', ' of ') + task.maxAttempts), body, error,
            button(task.type === 'confirm' ? t('Izpildīts', 'Done') : task.type === 'inspect' ? t('Izpildīts, lai vērtē vadītājs', 'Done, for the instructor to assess') : t('Iesniegt atbildi', 'Submit the answer'), send, 'primary lg', { 'data-action': 'done' }),
            h('div', { class: 'row go-actions' }, button(t('Atlikt uz vēlāku', 'Do it later'), later, '', { 'data-action': 'later' }), !must && button(t('Izlaist uzdevumu', 'Skip the task'), () => done('skipped', ''), 'ghost', { 'data-action': 'skip' })));
    }
    const title = (id, revision) => { const x = source.find(id, revision); return x ? pick(x.title) : t('Praktiskais uzdevums', 'Practical task'); };
    const triesLeft = (id, revision, used) => (source.find(id, revision)?.maxAttempts || 1) - used;
    return { view, title, triesLeft };
})(routeActionDemo);
