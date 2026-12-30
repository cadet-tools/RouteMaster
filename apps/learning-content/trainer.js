// Uzdevumu rādītājs visām tēmām: demonstrācija ar atklājamu atbildi, treniņš ar padomu un pašpārbaude ar progresu.
// Demonstrācijas un treniņa atbildes nekur neglabā. Pašpārbaudei šajā ierīcē paliek tikai labākais un pēdējais punktu skaits.
const routeTrainer = (() => {
    const { t, h, icon, button, store, english } = routeModule, X = routeExercises, P = routePictures, COUNT = 10, KEY = 'learning:progress';
    const progress = () => { const v = store.read(KEY); return v?.v === 1 && v.topics && typeof v.topics === 'object' ? v : { v: 1, topics: {} }; };

    // Attēls uzdevumam; `solved` drīkst parādīt atbildi. `destroy` atlaiž panorāmu.
    const VIEWS = {
        'grid-bearing-measure'(g, solved) {
            // Izgriezums ap abiem punktiem, lai transportiera skaitļus var nolasīt; līnija līdz B vienmēr šķērso skalu.
            const R = Math.hypot(g.to[0] - g.from[0], g.to[1] - g.from[1]) * .93, low = [0, 1].map(i => Math.min(g.from[i] - R - 60, g.to[i] - 250)), high = [0, 1].map(i => Math.max(g.from[i] + R + 60, g.to[i] + 250)), wide = Math.max(high[0] - low[0], (high[1] - low[1]) * 1.25), size = [wide, wide * .8];
            const m = P.map({ from: size.map((v, i) => (low[i] + high[i] - v) / 2), size, grid: 1000 }), [ax, ay] = m.at(g.from), [bx, by] = m.at(g.to), tool = P.protractor(m, g.from, R);
            m.svg.append(P.s('line', { x1: ax, y1: ay, x2: bx, y2: by, class: 'learn-line', 'stroke-width': m.unit * .35 }), tool, P.point(m, g.from, 'A'), P.point(m, g.to, 'B'));
            if (solved) m.svg.append(P.text(ax, ay + R * .4, P.n(X.bearing(g), 1) + '°', { class: 'learn-answer-text', 'font-size': m.unit * 4 }));
            return { node: figure(m.svg) };
        },
        'coordinates-read'(g, solved) {
            const west = Math.floor(g.point[0] / 1000) * 1000, south = Math.floor(g.point[1] / 1000) * 1000, m = P.map({ from: [west - 400, south - 400], size: [1800, 1800], grid: 1000, mm: 14 });
            m.svg.append(P.coordinateScale(m, [west, south]));
            if (solved) { const [x, y] = m.at(g.point), [x0] = m.at([west, 0]), [, y0] = m.at([0, south]); m.svg.append(P.s('path', { d: `M${x} ${y0}V${y}H${x0}`, class: 'learn-helper', 'stroke-width': 6 })); }
            m.svg.append(P.point(m, g.point, 'A'));
            return { node: figure(m.svg, t('Noteicēja nulle ir kvadrāta kreisajā apakšējā stūrī; šim instrumentam viena iedaļa ir ', 'The zero of the scale is in the lower left corner of the square; on this instrument one division is ') + P.division() + ' m.') };
        },
        'symbol-name': g => ({ node: figure(P.symbol(g.symbol, { named: false, system: g.system, version: g.systemVersion })) }),
        'contour-height': g => ({ node: figure(P.contours(g)) }),
        'azimuth-object': g => sight([{ object: g.object, azimuth: g.azimuth }], C0(g.azimuth)),
        'azimuth-find': g => sight(g.targets.map((azimuth, i) => ({ object: ['church', 'tower', 'house'][i], azimuth })), 0, true)
    };
    const C0 = azimuth => routeCalc.turn(azimuth + 90 + azimuth % 90); // sākumā mērķis nav redzams
    const figure = (picture, note) => h('figure', { class: 'learn-fig' }, picture, note && h('figcaption', {}, note));
    // Panorāma ar kompasu: griež skatu un skalu, skaitli nolasa pats.
    function sight(targets, heading, numbers) {
        const compass = P.compass(), pano = P.panorama({ targets, heading, numbers, changed: at => compass.look(at) });
        compass.look(pano.heading);
        return { node: h('div', { class: 'learn-sight' }, pano.box, h('div', { class: 'learn-instruments' }, compass.svg, h('div', { class: 'learn-lens-box' }, compass.lens, h('small', {}, t('Palielināts rādītājs', 'Magnified index'))))), destroy: () => pano.destroy() };
    }

    // `mode`: demo | practice | test. `generators` ir viens vai vairāki ID; uzdevumi iet pārmaiņus.
    function mount(root, { topic, generators, mode }) {
        let index = 0, right = 0, exercise = null, view = null, tries = 0;
        const stop = () => { view?.destroy?.(); view = null; };
        const bar = h('progress', { class: 'learn-progress', max: COUNT, value: 0, 'aria-label': t('Pašpārbaudes gaita', 'Self-test progress') }), body = h('div', { class: 'learn-task' });
        root.replaceChildren(...(mode === 'test' ? [bar] : []), body);
        function field() {
            const spec = X.generators[exercise.generator], input = (id, label) => h('label', { class: 'learn-field' }, h('span', {}, label), h('input', { id, type: 'text', inputmode: 'decimal', autocomplete: 'off' }));
            if (spec.input === 'choice') { const name = 'learn-choice'; return { node: h('div', { class: 'learn-choices', role: 'radiogroup', 'aria-label': t('Atbilde', 'Answer') }, X.options(exercise, english).map((text, i) => h('label', {}, h('input', { type: 'radio', name, value: String(i) }), h('span', {}, text)))), read: () => { const on = body.querySelector('input[name=' + name + ']:checked'); return on ? +on.value : null; } }; }
            if (spec.input === 'coordinates') return { node: h('div', { class: 'learn-fields' }, input('learn-e', 'E, m'), input('learn-n', 'N, m')), read: () => ({ e: routeCalc.read(body.querySelector('#learn-e').value, english), n: routeCalc.read(body.querySelector('#learn-n').value, english) }) };
            return { node: input('learn-value', t('Atbilde', 'Answer') + (spec.unit ? ', ' + spec.unit : '')), read: () => routeCalc.read(body.querySelector('#learn-value').value, english) };
        }
        const shown = () => { const right = X.answer(exercise), options = X.options(exercise, english), spec = X.generators[exercise.generator]; return options ? options[right] : spec.input === 'coordinates' ? `E ${P.n(right.e)}, N ${P.n(right.n)}` : P.n(right, spec.unit === '°' ? 1 : 1) + (spec.unit === '°' ? '°' : ' ' + spec.unit); };
        const solution = () => h('div', { class: 'learn-solution' }, h('b', {}, t('Atbilde: ', 'Answer: ') + shown()), h('ol', {}, X.explain(exercise, english).map(line => h('li', {}, line))));
        function draw(solved) { stop(); view = VIEWS[exercise.generator]?.(exercise.given, solved) || null; return view?.node; }
        function next() {
            if (mode === 'test' && index >= COUNT) return finish();
            exercise = X.create(generators[index % generators.length], undefined, { mode: mode === 'demo' ? 'demo' : 'practice' }); index += 1; tries = 0;
            const picture = h('div', { class: 'learn-picture' }), result = h('div', { class: 'learn-result', 'aria-live': 'polite' }), row = h('div', { class: 'row learn-row' }), prompt = h('p', { class: 'learn-prompt' }, X.prompt(exercise, english));
            const node = draw(false); if (node) picture.append(node); else picture.hidden = true;
            const again = primary => button('next', mode === 'demo' ? t('Nākamais piemērs', 'Next example') : mode === 'test' && index >= COUNT ? t('Rezultāts', 'Result') : t('Nākamais', 'Next'), next, { class: primary ? 'primary' : '', 'data-next': true });
            if (mode === 'demo') {
                const reveal = button('eye', t('Parādīt atbildi', 'Show the answer'), () => { result.replaceChildren(solution()); const solved = X.generators[exercise.generator].input !== 'choice' && ['grid-bearing-measure', 'coordinates-read'].includes(exercise.generator) && draw(true); if (solved) picture.replaceChildren(solved); reveal.hidden = true; row.querySelector('[data-next]').classList.add('primary'); }, { class: 'primary', 'data-reveal': true });
                row.append(reveal, again(false));
                body.replaceChildren(h('div', { class: 'learn-text' }, prompt, result, row), picture); return;
            }
            const answer = field(), form = h('form', { class: 'learn-form', novalidate: true, onsubmit: event => { event.preventDefault(); judge(); } }, answer.node, row);
            const send = h('button', { type: 'submit', class: 'primary', 'data-check': true }, t('Pārbaudīt', 'Check'));
            row.append(send);
            const close = () => { form.querySelectorAll('input').forEach(input => { input.disabled = true; }); row.replaceChildren(again(true)); row.firstChild.focus(); };
            function judge() {
                const { state } = X.check(exercise, answer.read());
                if (state === 'empty') { result.replaceChildren(h('p', { class: 'learn-note' }, t('Ierakstiet vai izvēlieties atbildi.', 'Write or choose an answer.'))); return; }
                tries += 1;
                const good = state === 'right', hint = X.hint(exercise, english);
                if (!good && mode === 'practice' && tries < 3 && X.generators[exercise.generator].input !== 'choice') { result.replaceChildren(h('p', { class: 'learn-wrong' }, t('Vēl nav pareizi. ', 'Not right yet. '), hint || t('Pārbaudiet aprēķinu un mērvienības.', 'Check the calculation and the units.')), button('eye', t('Parādīt atbildi', 'Show the answer'), () => { result.replaceChildren(solution()); close(); }, { class: 'sm' })); return; }
                if (good) right += 1;
                result.replaceChildren(h('p', { class: good ? 'learn-right' : 'learn-wrong' }, good ? t('Pareizi.', 'Right.') : t('Nav pareizi.', 'Not right.')), solution());
                if (mode === 'test') bar.value = index;
                close();
            }
            body.replaceChildren(h('div', { class: 'learn-text' }, mode === 'test' && h('small', { class: 'learn-count' }, t('Jautājums ', 'Question ') + index + t(' no ', ' of ') + COUNT), prompt, form, result), picture);
        }
        function finish() {
            stop(); exercise = null;
            const kept = progress(), before = kept.topics[topic]; kept.topics[topic] = { best: Math.max(right, before?.best || 0), last: right, count: COUNT, at: new Date().toISOString().slice(0, 10) }; store.write(KEY, kept);
            body.replaceChildren(h('div', { class: 'learn-text learn-finish' }, h('h3', {}, t('Pareizi: ', 'Right: ') + right + t(' no ', ' of ') + COUNT), h('p', {}, right === COUNT ? t('Viss pareizi.', 'All right.') : right >= 7 ? t('Labi. Kļūdu skaidrojumus var atkārtot treniņā.', 'Good. Go over the explanations again in the practice part.') : t('Vēlreiz izlasiet teoriju un izmēģiniet treniņu.', 'Read the theory again and try the practice part.')),
                h('p', { class: 'muted' }, t('Labākais šajā ierīcē: ', 'Best on this device: ') + kept.topics[topic].best + '. ' + t('Rezultāts nekur netiek nosūtīts.', 'The result is not sent anywhere.')), button('reset', t('Sākt vēlreiz', 'Start again'), () => { index = right = 0; bar.value = 0; next(); }, { class: 'primary' })));
        }
        next();
        return stop;
    }
    return { mount, progress, sight, figure, views: VIEWS };
})();
