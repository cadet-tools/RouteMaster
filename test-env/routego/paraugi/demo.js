// RouteGo testa vides paraugu lapa: sagatavo distances, rāda starta kodus un KP zīmes ekrānā, pieraksta aprobācijas atzīmes.
document.addEventListener('DOMContentLoaded', () => {
    const { h, button, link, chip, ask } = routeGoUI, model = routeGoModel, demo = routeGoDemo, SIM = 'routego-tests:sim';
    routeGoUI.header('routego-tests:language');
    const root = document.getElementById('main'), status = h('p', { class: 'go-status', role: 'status' }); root.after(status);
    const say = (text, bad = false) => { status.textContent = text; status.classList.toggle('bad', bad); clearTimeout(say.timer); say.timer = setTimeout(() => { status.textContent = ''; }, bad ? 9000 : 5000); };
    const simulated = () => { try { return JSON.parse(localStorage.getItem(SIM))?.on === true; } catch { return false; } };
    const where = (activity, group) => '?' + new URLSearchParams({ activity, group });
    // Dalībnieka lapai ir viena cilne, tāpēc «Noskenēt šajā ierīcē» nonāk tajā pašā distancē.
    const RUN = 'routego-paraugs', plural = n => n % 10 === 1 && n % 100 !== 11 ? ' rezultāts' : ' rezultāti';
    let busy = false;
    async function prepare(center, label) {
        if (busy) return; busy = true; draw();
        try { await demo.prepare(center, label); say('Paraugi ir gatavi.'); } catch (e) { console.error(e); say(model.explain(e), true); }
        busy = false; draw();
    }
    function here() {
        if (!navigator.geolocation) return say('Šim pārlūkam GPS nav pieejams.', true);
        say('Nosaka vietu…');
        navigator.geolocation.getCurrentPosition(p => {
            const run = () => prepare({ lat: p.coords.latitude, lng: p.coords.longitude }, 'ap manu vietu'), rough = Math.round(p.coords.accuracy);
            if (rough <= 30) return run();
            status.textContent = '';
            ask({ title: 'Vieta ir neprecīza', text: 'Telefons vietu zina tikai ar ' + rough + ' m precizitāti, tāpēc visi punkti var būt nobīdīti. Labāk pagaidi atklātā vietā un mēģini vēlreiz.', ok: 'Sagatavot tāpat', cancel: 'Pagaidīt', run });
        }, e => say(e.code === 1 ? 'Pārlūkam nav atļauts lietot atrašanās vietu. Atļauj to vietnes iestatījumos.' : 'Vietu neizdevās noteikt. Mēģini atklātā vietā.', true), { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 });
    }
    function signs(issue, panel) {
        const { course } = issue, ids = [...new Set(course.stops.map(s => s.pointId))]; let at = 0;
        const show = () => {
            const id = ids[at], secret = course.secrets[id], text = model.signText(demo.runUrl, course.id, secret.token);
            panel.replaceChildren(h('div', { class: 'demo-sign', 'data-sign': issue.points[id].name }, h('h3', {}, issue.points[id].name), h('span', { class: 'muted' }, issue.points[id].legend), routeGoUI.qr(text, 'Kods punktam ' + issue.points[id].name), h('p', { class: 'go-code' }, secret.code.replace(/(...)(...)/, '$1 $2')),
                h('div', { class: 'row go-actions' }, button('Iepriekšējā', () => { at = (at + ids.length - 1) % ids.length; show(); }), link('Noskenēt šajā ierīcē', text, 'btn primary', { target: RUN, 'data-demo': 'here' }), button('Nākamā', () => { at = (at + 1) % ids.length; show(); }, '', { 'data-demo': 'next' }))));
        };
        show();
    }
    async function card(entry) {
        const about = demo.COURSES.find(c => c.kind === entry.kind); let issue, course;
        try { issue = demo.store.issue(entry.issue); course = demo.store.course(entry.course); } catch { return h('section', { class: 'card demo-course' }, h('h2', {}, about.name), h('p', { class: 'muted' }, 'Šī parauga vairs nav. Sagatavo paraugus no jauna.')); }
        const url = await demo.startUrl(issue), query = where(issue.context.activity, issue.context.group), panel = h('div', { class: 'demo-panel' }), count = demo.store.results(issue.id).results.length;
        const toggle = (name, fill) => { if (panel.dataset.open === name) { panel.dataset.open = ''; panel.replaceChildren(); } else { panel.dataset.open = name; fill(); } };
        return h('section', { class: 'card demo-course', 'data-demo-course': entry.kind }, h('div', { class: 'row' }, h('h2', {}, course.name), h('div', { class: 'spacer' }), count > 0 && chip(count + plural(count), 'ok')), h('p', {}, about.shows),
            h('div', { class: 'row go-actions' }, link('Sākt šajā ierīcē', url, 'btn primary', { target: RUN, 'data-demo': 'start' }),
                button('Starta kods telefonam', () => toggle('start', () => panel.replaceChildren(url.length <= 1800 ? routeGoUI.qr(url, 'Starta QR kods') : h('p', { class: 'muted' }, 'Kods ir par garu ekrānam. Kopē saiti vai «Vadītāja skatā» izveido īso kodu.'), h('div', { class: 'row go-end' }, button('Kopēt saiti', async () => say(await routeGoUI.copyText(url) ? 'Saite nokopēta.' : 'Neizdevās nokopēt.'))))), '', { 'data-demo': 'qr' }),
                button('KP zīmes', () => toggle('signs', () => signs(issue, panel)), '', { 'data-demo': 'signs' }),
                link('Vadītāja skats', '../' + query + '#issue/' + issue.id, 'btn', { target: '_blank', 'data-demo': 'leader' }), link('Iestatījumi', '../' + query + '#' + course.id, 'btn', { target: '_blank', 'data-demo': 'settings' })), panel);
    }
    function approval() {
        const state = demo.read(), checks = state.checks || {}, count = h('span', { class: 'muted' }), all = routeGoSteps.flatMap(g => g.steps);
        const save = (id, change) => { const now = demo.read(); now.checks = { ...now.checks, [id]: { ...now.checks?.[id], ...change } }; Object.assign(checks, now.checks); demo.write(now); paint(); };
        const paint = () => { count.textContent = 'Pārbaudīti ' + all.filter(([id]) => checks[id]?.mark).length + ' no ' + all.length; };
        const report = () => ['RouteGo aprobācija, ' + document.documentElement.dataset.build, ...routeGoSteps.flatMap(g => ['', g.title, ...g.steps.map(([id, does]) => ({ ok: 'STRĀDĀ', bad: 'NESTRĀDĀ' }[checks[id]?.mark] || 'nav pārbaudīts') + ' · ' + id + (checks[id]?.note ? ' · ' + checks[id].note : ''))]), '', navigator.userAgent].join('\n');
        paint();
        return [h('section', { class: 'card', id: 'soli' }, h('div', { class: 'row' }, h('h2', {}, 'Aprobācijas soļi'), h('div', { class: 'spacer' }), count), h('p', { class: 'muted' }, 'Atzīmes un piezīmes glabājas tikai šajā ierīcē. Beigās nokopē atzinumu un ielīmē sarunā ar Claude.'),
            routeGoSteps.map(g => h('details', { open: g === routeGoSteps[0] }, h('summary', {}, h('b', {}, g.title), h('span', { class: 'muted' }, ' · ' + g.time)), h('ol', { class: 'demo-steps' }, g.steps.map(([id, does, expect]) => h('li', { 'data-step': id }, h('p', {}, h('b', {}, all.findIndex(s => s[0] === id) + 1 + '. '), does), h('p', { class: 'muted' }, 'Jānotiek: ' + expect),
                h('div', { class: 'demo-mark' }, [['ok', 'Strādā'], ['bad', 'Nestrādā']].map(([v, label]) => h('label', { class: 'go-check' }, h('input', { type: 'radio', name: 'mark-' + id, checked: checks[id]?.mark === v, onchange: () => save(id, { mark: v }) }), label))), h('input', { type: 'text', maxlength: 500, value: checks[id]?.note || '', placeholder: 'Piezīme', 'aria-label': 'Piezīme par soli ' + id, oninput: e => save(id, { note: e.target.value }) })))))),
            h('div', { class: 'row go-end' }, button('Kopēt atzinumu', async () => say(await routeGoUI.copyText(report()) ? 'Atzinums nokopēts.' : 'Neizdevās nokopēt.'), 'primary', { 'data-demo': 'report' })))];
    }
    let turn = 0;
    async function draw() {
        const mine = ++turn, state = demo.read(), set = state.sets.at(-1), cards = busy || !set ? [] : await Promise.all(set.courses.map(card));
        if (mine !== turn) return;
        const sim = h('label', { class: 'go-check' }, h('input', { type: 'checkbox', checked: simulated(), 'data-demo': 'sim', onchange: e => { if (e.target.checked) localStorage.setItem(SIM, '{"on":true,"accuracy":5}'); else localStorage.removeItem(SIM); say(e.target.checked ? 'Dalībnieka lapā šajā ierīcē GPS būs simulēts.' : 'Šī ierīce atkal lieto īsto GPS.'); } }), 'Simulēt GPS šajā ierīcē (pārbaudei pie galda)');
        const remove = () => ask({ title: 'Izņemt paraugus?', text: 'Pazudīs visas paraugu distances, kartes un to rezultāti šajā ierīcē. Tavas pašas distances un aprobācijas atzīmes paliek.', ok: 'Izņemt', run: () => { demo.clear(); draw(); } });
        root.replaceChildren(h('h1', {}, 'RouteGo paraugi un aprobācija'), h('p', { class: 'muted' }, 'Gatavas kartes, maršruti, kontrolpunkti un distances, lai RouteGo pārbaudītu bez sagatavošanās Studio. Viss ir izdomāts un paliek šajā testa vidē.'),
            h('section', { class: 'card' }, h('h2', {}, set ? 'Paraugi ir gatavi' : 'Sagatavo paraugus'), h('p', {}, set ? 'Vieta: ' + set.label + '. Izveidoti ' + new Date(set.at).toLocaleString('lv-LV', { dateStyle: 'short', timeStyle: 'short' }) + '.' : 'Pie galda pietiek ar parastajiem paraugiem. Ja pārbaudi ārā, sagatavo tos ap vietu, kur stāvi.'), set && h('p', { class: 'muted' }, 'Sagatavojot no jauna, iepriekšējie paliek arhīvā kopā ar rezultātiem.'),
                h('div', { class: 'row go-actions' }, button(busy ? 'Sagatavo…' : 'Sagatavot paraugus', () => prepare(demo.PARK, 'Rīga, Uzvaras parks'), set ? '' : 'primary', { disabled: busy, 'data-demo': 'prepare' }), button('Sagatavot ap manu vietu', here, '', { disabled: busy, 'data-demo': 'around' }), set && button('Izņemt paraugus', remove, 'ghost', { disabled: busy, 'data-demo': 'clear' })),
                sim, set && h('div', { class: 'row go-actions' }, link('Rezultāti RouteMaster', '../../#results', 'btn', { target: '_blank', 'data-demo': 'results' }), link('Iesniegumi RouteMaster', '../../#inbox', 'btn', { target: '_blank' }), link('Visas distances', '../', 'btn', { target: '_blank' }))),
            ...cards, ...approval());
    }
    // Vadītājs vai dalībnieks strādā blakus cilnē: skaitļi atjaunojas, bet atvērts QR kods paliek.
    addEventListener('storage', e => { if (/:go-(results|course):/.test(e.key || '') && !document.querySelector('.demo-panel[data-open]:not([data-open=""])')) draw(); });
    draw();
});
