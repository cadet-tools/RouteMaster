// RouteGo vadītāja lapa: distanču bibliotēka, noteikumi, KP zīmes, izdošana un vienas izdotās versijas rezultāti.
// Kartes, punktus un maršrutus veido tikai RouteMap Studio; te no publicētas versijas izvēlas pieturas un nosacījumus.
document.addEventListener('DOMContentLoaded', () => {
    const { h, t, en, button, link, chip, field, ask } = routeGoUI, model = routeGoModel, LANG = 'route-suite:v1:ui-language';
    routeGoUI.header(LANG);
    const root = document.getElementById('main'), store = routeGoStore.create(localStorage), maps = routeMapStore.create({ storage: localStorage });
    const params = new URLSearchParams(location.search), context = routeSuite.context(params), query = context ? '?' + new URLSearchParams(context) : '';
    const home = context ? '../#activities/' + context.activity + '/' + context.group : '../';
    const back = h('a', { class: 'go-back', href: home, title: t('Atpakaļ uz RouteMaster', 'Back to RouteMaster') }, routeGoUI.icon('back'), 'RouteMaster');
    document.querySelector('.top').prepend(back);
    const foot = h('footer', { class: 'foot', id: 'foot' });
    foot.innerHTML = routeGoKit.footer('RouteGo V' + routeGoKit.version, en(), routeGoUI.browser(), '<a href="../#about">' + t('Par rīku', 'About') + '</a><a class="privacy-trigger" href="../#privacy">' + t('Privātuma politika', 'Privacy policy') + '</a>');
    const status = h('p', { class: 'go-status', role: 'status' });
    root.after(status, foot);
    let hide = 0, archived = false, draft = null, view = null, layout = 4;
    const say = (text, bad = false) => { clearTimeout(hide); status.textContent = text; status.classList.toggle('bad', bad); if (text && !bad) hide = setTimeout(() => { status.textContent = ''; }, 6000); };
    // Kartes kļūdām ir savs teksts; rādām to, nevis savu vispārīgo.
    const explain = e => e?.code ? model.explain(e, en()) === model.explain({ code: 'invalid' }, en()) && e.code !== 'invalid' ? e.message : model.explain(e, en()) : e?.message || String(e);
    const attempt = async (work, done = '') => { try { const value = await work(); if (done) say(done); return { value }; } catch (e) { if (!e?.code) console.error(e); say(explain(e), true); return null; } };
    const go = hash => { const next = '#' + hash; if (location.hash === next) draw(); else location.hash = next; };
    const when = value => new Intl.DateTimeFormat(en() ? 'en-GB' : 'lv-LV', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
    const words = pair => t(...pair), master = () => routeSuite.read('master') || {};
    const groupName = c => c ? [master().activities?.find(x => x.id === c.activity)?.name, master().groups?.find(x => x.id === c.group)?.name].filter(Boolean).join(' · ') : t('Bez grupas', 'No group');
    const runUrl = new URL('run/', location.href).href.split(/[?#]/)[0];
    const plural = (n, one, many, english) => n + ' ' + (en() ? english + (n === 1 ? '' : 's') : n % 10 === 1 && n % 100 !== 11 ? one : many);
    const controls = c => plural(c.stops.filter(s => s.role === 'control').length, 'kontrolpunkts', 'kontrolpunkti', 'control');
    const published = id => { try { return maps.version(id); } catch { return null; } };
    const studio = (course, hash = '') => '../routemap/?' + new URLSearchParams({ go: course.id, ...context }) + '#' + course.map.projectId + hash;
    const save = next => attempt(() => { const saved = store.save(next); draft = null; return saved; });

    // ---- Bibliotēka
    function library() {
        const all = store.courses(), shown = all.filter(e => !e.value || (e.value.status === 'archived') === archived), hidden = all.filter(e => e.value?.status === 'archived').length;
        return [
            h('div', { class: 'row go-head' }, h('div', {}, h('h1', {}, archived ? t('Distanču arhīvs', 'Archived courses') : t('Distances', 'Courses')), h('p', { class: 'muted' }, context ? t('Grupa: ', 'Group: ') + groupName(context) : t('Distances glabājas šajā ierīcē un tavā datu kopijā.', 'Courses are kept on this device and in your data copy.'))),
                h('div', { class: 'spacer' }), (hidden > 0 || archived) && button(archived ? t('Atpakaļ uz distancēm', 'Back to courses') : t('Arhīvs', 'Archive') + ' (' + hidden + ')', () => { archived = !archived; draw(); }),
                !archived && link(t('Izvēlēties karti un maršrutu', 'Choose a map and route'), '#new', 'btn primary', { 'data-go': 'new' })),
            shown.length ? h('div', { class: 'go-list' }, shown.map(e => e.value ? courseCard(e.value) : h('section', { class: 'card' }, h('h2', {}, t('Distanci nevar atvērt', 'The course cannot be opened')), h('p', { class: 'muted' }, explain(e.error)))))
                : h('section', { class: 'card quiet' }, h('h2', {}, archived ? t('Arhīvs ir tukšs', 'The archive is empty') : t('Vēl nav nevienas distances', 'No courses yet')),
                    !archived && h('p', { class: 'muted' }, t('Izveido karti ar maršrutu RouteMap Studio un izvēlies to šeit. Vienu karti var lietot vairākās distancēs.', 'Create a map with a route in RouteMap Studio and choose it here. One map can be used in several courses.')))
        ];
    }
    function courseCard(c) {
        const issues = store.issues(c.id), results = issues.reduce((n, x) => n + store.results(x.id).results.length, 0);
        const remove = () => ask({ title: t('Dzēst distanci?', 'Delete the course?'), text: t('Pazudīs distance, tās KP kodi un izdotās versijas. Izdrukātās zīmes vairs nederēs. To nevar atsaukt.', 'The course, its control codes and issued versions will be gone. Printed signs will no longer work. This cannot be undone.'), ok: t('Dzēst', 'Delete'), danger: true, run: () => { store.remove(c.id); draw(); } });
        return h('section', { class: 'card go-course', 'data-course': c.id }, h('h2', {}, h('a', { href: '#' + c.id }, c.name)),
            h('div', { class: 'row' }, chip(words(model.MODE[c.rules.mode])), chip(controls(c)), chip(t('Izdota: ', 'Issued: ') + issues.length), results > 0 && chip(t('Rezultāti: ', 'Results: ') + results, 'ok')),
            h('div', { class: 'row go-actions' }, archived ? [button(t('Atjaunot', 'Restore'), () => { store.setStatus(c.id, 'active'); draw(); }), button(t('Dzēst', 'Delete'), remove, 'ghost', { disabled: results > 0, title: results ? model.explain({ code: 'has-results' }, en()) : '' })]
                : [link(t('Atvērt', 'Open'), '#' + c.id, 'btn primary'), button(t('Kopēt', 'Copy'), () => ask({ title: t('Distances kopija', 'Copy of the course'), text: t('Kopijai būs savi KP kodi, tāpēc tai jādrukā savas zīmes.', 'The copy gets its own control codes, so it needs its own printed signs.'), value: (c.name + t(' (kopija)', ' (copy)')).slice(0, 120), ok: t('Kopēt', 'Copy'), run: name => go(store.duplicate(c.id, name).id) })),
                    button(t('Arhivēt', 'Archive'), () => { store.setStatus(c.id, 'archived'); draw(); say(t('Distance ir arhīvā.', 'The course is in the archive.')); }, 'ghost')]));
    }

    // ---- Karte un maršruts no Studio. Nepublicētu kartes stāvokli publicē, jo distance vienmēr norāda uz nemainīgu versiju.
    const publishedNow = project => maps.versions(project.id).find(v => v.projectRevision === project.revision) || maps.publish(project.id);
    function choose([projectId, routeId]) {
        const all = maps.list().filter(e => e.state === 'ok' && e.value.status === 'active').map(e => e.value).filter(p => !projectId || p.id === projectId);
        const create = (project, route) => ask({ title: t('Jauna distance', 'New course'), value: route.name && !/^(Maršruts|Route) \d+$/.test(route.name) ? route.name : project.name, ok: t('Izveidot', 'Create'),
            run: name => { const course = model.newCourse({ name, published: publishedNow(project), routeId: route.id, now: new Date().toISOString() }); store.add(course); go(course.id); } });
        const rows = all.map(p => h('section', { class: 'card' }, h('div', { class: 'row' }, h('h2', {}, p.name), h('div', { class: 'spacer' }), link(t('Rediģēt karti RouteMap Studio', 'Edit the map in RouteMap Studio'), '../routemap/' + query + '#' + p.id, 'btn sm')),
            p.routes.length ? h('ul', { class: 'go-rows' }, p.routes.filter(r => !routeId || r.id === routeId).map(r => h('li', {}, h('div', {}, h('b', {}, r.name), h('span', { class: 'muted' }, ' · ' + plural(r.pointIds.length, 'punkts', 'punkti', 'point') + ' · ' + r.pointIds.slice(0, 12).map(id => p.points.find(x => x.id === id)?.name || '–').join(' → ') + (r.pointIds.length > 12 ? ' …' : ''))),
                r.pointIds.length < 3 ? h('span', { class: 'muted' }, model.explain({ code: 'few-stops' }, en())) : button(t('Izveidot distanci', 'Create a course'), () => create(p, r), 'primary', { 'data-route': r.id }))))
                : h('p', { class: 'muted' }, model.explain({ code: 'no-route' }, en()))));
        return [link(t('← Distances', '← Courses'), '#', 'go-up'), h('h1', {}, t('Izvēlies karti un maršrutu', 'Choose a map and route')),
            projectId && h('p', {}, link(t('Rādīt visas kartes', 'Show all maps'), '#new', '')),
            rows.length ? rows : h('section', { class: 'card quiet' }, h('h2', {}, t('Nav nevienas kartes ar maršrutu', 'No map with a route')), h('p', {}, link(t('Atvērt RouteMap Studio', 'Open RouteMap Studio'), '../routemap/' + query, 'btn primary')))];
    }

    // ---- Karte ekrānā: tieši tas, ko varētu redzēt dalībnieks (`map.participant`)
    const participantOf = (map, course, show) => routeMapParticipant.from(model.courseMap(map, course), { show: { points: true, names: true, route: true, ...show }, routeId: 'go' });
    async function mapImage(map) { return map.snapshot.source.kind === 'online' ? null : routeMapAssets.get(map.snapshot.source.assetId); }
    async function paintMap(box, map, course) {
        try {
            const { data } = participantOf(map, course, { route: course.rules.mode === 'order' }), image = await mapImage(map);
            if (!box.isConnected) return;
            if (data.image && !image) { box.replaceWith(h('p', { class: 'muted' }, t('Kartes attēls nav šajā ierīcē. Atver karti Studio un pievieno failu.', 'The map image is not on this device. Open the map in Studio and add the file.'))); return; }
            view = mapEngine.createMap(box, { project: routeMapParticipant.toProject(data), readOnly: true, assets: image ? { [data.image.assetId]: image } : {}, lang: en() ? 'en' : 'lv' });
        } catch (e) { box.replaceWith(h('p', { class: 'muted' }, explain(e))); }
    }

    // ---- Distance
    const TABS = [['', 'Distance', 'Course'], ['signs', 'KP zīmes', 'Control signs'], ['issue', 'Izdošana', 'Issue']];
    const head = (c, tab) => [link(t('← Distances', '← Courses'), '#', 'go-up'), h('div', { class: 'row go-head' }, h('h1', {}, c.name), c.status === 'archived' && chip(t('Arhīvā', 'Archived'), 'warn')),
        h('nav', { class: 'go-tabs', 'aria-label': t('Distances sadaļas', 'Course sections') }, TABS.map(([id, ...label]) => h('a', { href: '#' + c.id + (id ? '/' + id : ''), 'aria-current': id === tab && 'page' }, words(label))))];
    const select = (value, options, set, extra = {}) => h('select', { onchange: e => set(e.target.value), ...extra }, options.map(([v, label]) => h('option', { value: v, selected: String(v) === String(value) }, label)));
    function edit(c) {
        if (draft?.id !== c.id || draft.revision !== c.revision) draft = model.copy(c);
        const map = published(c.map.publishedMapId), d = draft, r = d.rules, points = map?.snapshot.points || [], nameOf = id => points.find(p => p.id === id)?.name || '?';
        const gps = model.usesGps(d), CHECK = [['qr', t('QR kods pie KP', 'QR code at the control')], ['gps', t('GPS vieta', 'GPS position')], ['any', t('QR kods vai GPS', 'QR code or GPS')]];
        const group = (title, fields, ticks = [], hint = '') => h('div', { class: 'go-group' }, h('h3', {}, title), h('div', { class: 'go-form two' }, fields), ticks.length > 0 && h('div', { class: 'go-checks' }, ticks), hint && h('p', { class: 'muted' }, hint));
        const dirty = () => JSON.stringify(d) !== JSON.stringify(c), bar = h('div', { class: 'go-save', hidden: true });
        const changed = (redraw = false) => { if (redraw) { const y = scrollY; draw(); scrollTo(0, y); } else paintBar(); };
        const paintBar = () => {
            const wrong = model.problems(d, map?.snapshot);
            bar.hidden = !dirty();
            bar.replaceChildren(h('span', {}, t('Izmaiņas nav saglabātas', 'Unsaved changes')), h('span', { class: 'spacer' }), button(t('Atmest', 'Discard'), () => { draft = null; draw(); }), button(t('Saglabāt', 'Save'), async () => { if (await save(d)) { draw(); say(t('Saglabāts. Jau izdotās versijas nemainās.', 'Saved. Versions already issued do not change.')); } }, 'primary', { 'data-go': 'save' }));
            list.replaceChildren(...wrong.map(code => h('p', { class: 'notice bad' }, model.explain({ code }, en()))));
        };
        const list = h('div', {}), input = (value, set, extra = {}) => h('input', { type: 'text', value, oninput: e => { set(e.target.value); changed(); }, ...extra });
        // Nederīgu skaitli nepieņem klusi: ieliek tuvāko derīgo un pasaka robežas.
        const whole = (from, min, max, set, extra) => h('input', { type: 'number', inputmode: 'numeric', min, max, value: from, onchange: e => {
            const v = e.target.value.trim() === '' ? NaN : Math.round(+e.target.value), good = Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : from;
            if (good !== v) say(t('Derīgs ir vesels skaitlis no ', 'Enter a whole number from ') + min + t(' līdz ', ' to ') + max + t('. Iestatīts ', '. Set to ') + good + '.', true);
            from = good; e.target.value = good; set(good); changed(); }, ...extra });
        const number = (key, min, max) => whole(r[key], min, max, v => { r[key] = v; }, { 'data-rule': key });
        const moment = key => h('input', { type: 'datetime-local', value: r[key] ? new Date(r[key] - new Date(r[key]).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '', onchange: e => { r[key] = new Date(e.target.value).getTime() || 0; changed(); }, 'data-rule': key });
        const pick = (key, options, redraw = true) => select(r[key], options, v => { r[key] = v; changed(redraw); }, { 'data-rule': key });
        const tick = (key, label) => h('label', { class: 'go-check' }, h('input', { type: 'checkbox', checked: r[key], onchange: e => { r[key] = e.target.checked; changed(); }, 'data-rule': key }), label);
        const setStops = next => { d.stops = model.setRoles(next); model.withSecrets(d); changed(true); };
        const move = (i, by) => { const next = [...d.stops]; next.splice(i + by, 0, next.splice(i, 1)[0]); setStops(next); };
        const add = h('select', { 'aria-label': t('Pievienot punktu', 'Add a point') }, points.map(p => h('option', { value: p.id }, p.name + (p.legend ? ' · ' + p.legend : ''))));
        const stops = d.stops.map((s, i) => h('li', { class: 'go-stop', 'data-stop': s.stopId },
            h('b', { class: 'go-no' }, s.role === 'start' ? t('Starts', 'Start') : s.role === 'finish' ? t('Finišs', 'Finish') : i), h('div', { class: 'go-stop-main' }, h('b', {}, nameOf(s.pointId)), h('span', { class: 'muted' }, points.find(p => p.id === s.pointId)?.legend || '')),
            s.role === 'control' && whole(s.points, 0, 1000, v => { s.points = v; }, { 'aria-label': t('Punkti par ', 'Points for ') + nameOf(s.pointId), title: t('Punkti', 'Points') }),
            input(s.note, v => { s.note = v; }, { maxlength: 200, placeholder: t('Piezīme izvietotājam', 'Note for the placer'), 'aria-label': t('Piezīme izvietotājam: ', 'Note for the placer: ') + nameOf(s.pointId) }),
            h('div', { class: 'go-stop-tools' }, button('↑', () => move(i, -1), 'iconbtn', { disabled: !i, 'aria-label': t('Pārvietot augstāk: ', 'Move up: ') + nameOf(s.pointId) }), button('↓', () => move(i, 1), 'iconbtn', { disabled: i === d.stops.length - 1, 'aria-label': t('Pārvietot zemāk: ', 'Move down: ') + nameOf(s.pointId) }),
                button('×', () => setStops(d.stops.filter(x => x !== s)), 'iconbtn', { disabled: d.stops.length <= 3, 'aria-label': t('Izņemt no distances: ', 'Remove from the course: ') + nameOf(s.pointId) })),
            h('details', { class: 'go-own', open: !!(s.check || s.radiusM || s.must) }, h('summary', {}, t('Šīs pieturas iestatījumi', 'Settings of this stop')), h('div', { class: 'go-form two' },
                field(t('Atzīmēšanās', 'Marking'), select(s.check, [['', t('Kā distancei', 'Same as the course')], ...CHECK], v => { s.check = v; changed(true); }, { 'data-stop-check': s.pointId })),
                model.checkOf(r, s) !== 'qr' && field(t('GPS attālums, m', 'GPS distance, m'), whole(s.radiusM || r.radiusM, 5, 500, v => { s.radiusM = v === r.radiusM ? 0 : v; }, { 'data-stop-radius': s.pointId })),
                r.mode === 'score' && s.role === 'control' && h('label', { class: 'go-check' }, h('input', { type: 'checkbox', checked: s.must, onchange: e => { s.must = e.target.checked; changed(); }, 'data-stop-must': s.pointId }), t('Obligāts KP', 'Mandatory control'))))));
        const project = (() => { try { return maps.get(c.map.projectId); } catch { return null; } })(), newer = project && map && project.revision !== map.projectRevision;
        const canvas = h('div', { class: 'go-map' });
        const update = resync => attempt(() => { const next = publishedNow(maps.get(c.map.projectId)); if (!next.snapshot.routes.some(x => x.id === c.map.routeId) && resync) model.fail('no-route'); draft = model.useMap(d, next, c.map.routeId, resync); }).then(ok => { if (ok) { draw(); say(t('Karte atjaunota. Pārskati pieturas un saglabā.', 'The map is updated. Check the stops and save.')); } });
        requestAnimationFrame(() => { if (canvas.isConnected && map) paintMap(canvas, map, d); });
        paintBar();
        return [...head(c, ''), list,
            h('section', { class: 'card' }, h('h2', {}, t('Pamatdati', 'Basics')), h('div', { class: 'go-form' },
                field(t('Nosaukums', 'Name'), input(d.name, v => { if (v.trim()) d.name = v; }, { maxlength: 120, 'data-course-name': true })),
                field(t('Apraksts dalībniekam', 'Description for the participant'), h('textarea', { rows: 3, maxlength: 1000, value: d.note, oninput: e => { d.note = e.target.value; changed(); } }), t('Drošības norādes, sākuma vieta, ko ņemt līdzi.', 'Safety notes, where to start, what to bring.')))),
            presetBox(d, () => changed(true)),
            h('section', { class: 'card' }, h('h2', {}, t('Izpildes noteikumi', 'Rules')),
                group(t('Izpilde', 'Course'), [
                    field(t('Distances veids', 'Course type'), pick('mode', model.MODES.map(m => [m, words(model.MODE[m])])), r.mode === 'order' ? t('Kontrolpunkti jāapmeklē norādītajā secībā.', 'Controls are visited in the given order.') : r.mode === 'free' ? t('Jāapmeklē visi, secību izvēlas dalībnieks.', 'All must be visited, in any order.') : t('Katram punktam sava vērtība, jāsavāc pēc iespējas vairāk.', 'Each control has a value; collect as many as you can.')),
                    field(t('Kas izpilda', 'Who does it'), pick('who', [['person', t('Katrs pats', 'Individually')], ['team', t('Komanda ar vienu telefonu', 'A team with one phone')]], false)),
                    r.mode === 'order' && field(t('Nepareiza secība', 'Wrong order'), pick('wrongOrder', [['block', t('Neļaut atzīmēt', 'Do not allow the mark')], ['penalty', t('Ieskaitīt ar sodu', 'Count with a penalty')]])),
                    field(t('Starts', 'Start'), pick('startBy', [['button', t('Ar pogu telefonā', 'Button on the phone')], ['code', t('Ar starta zīmes kodu', 'Code on the start sign')]], false)),
                    field(t('Finišs', 'Finish'), pick('finishBy', [['code', t('Ar finiša zīmes kodu', 'Code on the finish sign')], ['button', t('Ar pogu telefonā', 'Button on the phone')]], false)),
                    field(t('Mēģinājumi vienā telefonā', 'Attempts on one phone'), number('attempts', 0, 20), t('0: cik grib.', '0: no limit.'))],
                    [tick('earlyFinish', r.mode === 'score' ? t('Atļaut finišēt bez obligātajiem KP', 'Allow finishing without the mandatory controls') : t('Atļaut finišēt, ja trūkst KP', 'Allow finishing with controls missing'))]),
                group(t('Kontrolpunkti un GPS', 'Controls and GPS'), [
                    field(t('Atzīmēšanās', 'Marking'), pick('check', CHECK), t('Atsevišķam KP to var mainīt pie pieturas.', 'A single control can differ; set it at the stop.')),
                    gps && field(t('GPS attālums līdz KP, m', 'GPS distance to the control, m'), number('radiusM', 5, 500), t('Cik tuvu jābūt, lai varētu atzīmēties.', 'How close you must be to mark.')),
                    gps && field(t('Mazākā GPS precizitāte, m', 'Worst accepted GPS accuracy, m'), number('accuracyM', 5, 500), t('Sliktāku mērījumu neņem vērā. Mežā telefons bieži rāda 10 līdz 30 m.', 'A worse reading is ignored. In a forest phones often show 10 to 30 m.'))],
                    [tick('codeOk', t('Atļaut rakstīto kodu, ja QR vai GPS nestrādā', 'Allow the typed code when QR or GPS does not work')), gps && tick('autoGps', t('GPS atzīmi pievienot automātiski, bez pogas', 'Add the GPS mark automatically, without a button'))],
                    gps && t('Bez ķekša dalībnieks pie KP pats nospiež pogu. Ar ķeksi KP atzīmē pēc dažām sekundēm norādītajā attālumā un precizitātē; startu un finišu dalībnieks vienmēr apstiprina pats. Telefona ekrānam jābūt ieslēgtam.', 'Without the tick the participant presses a button at the control. With it the control is marked after a few seconds within the set distance and accuracy; the participant always confirms the start and the finish. The phone screen must stay on.')),
                group(t('Laiks', 'Time'), [
                    field(t('Paredzētais laiks, min', 'Planned time, min'), number('durationMin', 1, 2880)),
                    field(t('Atļautais laiks, min', 'Allowed time, min'), number('limitMin', 0, 2880), t('0: tāds pats kā paredzētais.', '0: same as planned.')),
                    field(t('Startēt var no', 'Start allowed from'), moment('openFrom'), t('Tukšs: jebkurā laikā.', 'Empty: any time.')),
                    field(t('Startēt var līdz', 'Start allowed until'), moment('openTo'))],
                    [tick('showClock', t('Dalībnieks redz laiku distances gaitā', 'The participant sees the time during the course'))]),
                group(t('Punkti un sodi', 'Points and penalties'), [
                    field(t('Sods par kavējumu, punkti', 'Penalty for being late, points'), number('penalty', 0, 1000)),
                    field(t('Par katrām kavējuma minūtēm', 'For every late minutes'), number('penaltyEach', 1, 1440), t('1: par katru iesāktu minūti.', '1: for every started minute.')),
                    field(t('Kavējums bez soda, min', 'Late minutes without a penalty'), number('graceMin', 0, 2880)),
                    field(t('Sods par katru neapmeklētu KP', 'Penalty per missed control'), number('missPenalty', 0, 1000)),
                    r.mode === 'order' && r.wrongOrder === 'penalty' && field(t('Sods par KP nepareizā secībā', 'Penalty per control in wrong order'), number('orderPenalty', 0, 1000))], [],
                    t('Punktus par katru KP iestata pie pieturām. Sods punktus nesamazina zem 0.', 'Points of each control are set at the stops. Penalties never go below 0.')),
                group(t('Diskvalifikācija', 'Disqualification'), [
                    field(t('Ja kavējums lielāks par, min', 'When late by more than, min'), number('dqMin', 0, 2880), t('0: nediskvalificē.', '0: never.')),
                    field(t('Ja neapmeklēto KP ir vismaz', 'When missed controls are at least'), number('dqMissing', 0, model.MAX_STOPS), t('0: nediskvalificē.', '0: never.'))])),
            h('section', { class: 'card' }, h('h2', {}, t('Karte, instrumenti un rezultāts', 'Map, instruments and result')), h('div', { class: 'go-form two' },
                field(t('Karte', 'Map'), pick('map', [['paper', t('Izdrukāta karte', 'Printed map')], ['digital', t('Karte telefonā', 'Map on the phone')], ['none', t('Bez kartes, tikai apraksti', 'No map, descriptions only')]])),
                field(t('Ko dalībnieks redz pēc finiša', 'What the participant sees after the finish'), pick('showResult', [['full', t('Laiku un visas atzīmes', 'Time and all marks')], ['time', t('Tikai laiku un KP skaitu', 'Only time and number of controls')], ['none', t('Tikai to, ka darbs nodots', 'Only that the work is handed over')]], false)),
                field(t('Vietas nosaka pēc', 'Ranking by'), pick('rank', [['points', t('Punktiem, tad laika', 'Points, then time')], ['controls', t('KP skaita, tad laika', 'Number of controls, then time')]], false)),
                r.map === 'digital' && field(t('Instrumenti telefonā', 'Instruments on the phone'), h('div', { class: 'go-checks' }, [['compass', t('Kompass', 'Compass')], ['coordinateScale', t('Koordinātu noteicējs', 'Coordinate reader')], ['ruler', t('Lineāls', 'Ruler')], ['protractor', t('Transportieris', 'Protractor')]].map(([id, label]) =>
                    h('label', { class: 'go-check' }, h('input', { type: 'checkbox', checked: r.tools.includes(id), onchange: e => { r.tools = model.TOOLS.filter(x => x === id ? e.target.checked : r.tools.includes(x)); changed(); } }), label))))),
                h('div', { class: 'go-checks' }, tick('showNames', t('KP nosaukumi', 'Control names')), tick('showLegend', t('KP apraksti', 'Control descriptions')), r.map === 'digital' && tick('showPoints', t('KP kartē', 'Controls on the map')), r.map === 'digital' && r.mode === 'order' && tick('showRoute', t('Maršruta līnija kartē', 'Route line on the map')), r.map === 'digital' && tick('showPosition', t('Dalībnieka vieta kartē', 'Own position on the map'))),
                r.map === 'digital' && map?.snapshot.source.kind === 'online' && h('p', { class: 'muted' }, t('Interneta karte bez savienojuma nerādās. Ja trasē nav drošu sakaru, izsniedz arī izdrukātu karti vai lieto kartes attēlu.', 'An online map does not show without a connection. If coverage is uncertain, also hand out a printed map or use a map image.'))),
            h('section', { class: 'card' }, h('div', { class: 'row' }, h('h2', {}, t('Pieturas', 'Stops') + ' (' + d.stops.length + ')'), h('div', { class: 'spacer' }), link(t('Rediģēt karti RouteMap Studio', 'Edit the map in RouteMap Studio'), studio(c), 'btn sm', { 'data-go': 'studio' })),
                newer && h('div', { class: 'notice warn' }, h('p', {}, t('Karte Studio ir mainīta pēc šīs versijas.', 'The map was changed in Studio after this version.')), h('div', { class: 'row' }, button(t('Paņemt karti, paturēt pieturas', 'Take the map, keep the stops'), () => update(false)), button(t('Paņemt karti un maršruta secību', 'Take the map and the route order'), () => update(true)))),
                map ? canvas : null, h('ol', { class: 'go-stops' }, stops),
                points.length > 0 && d.stops.length < model.MAX_STOPS && h('div', { class: 'row' }, add, button(t('Pievienot pirms finiša', 'Add before the finish'), () => setStops([...d.stops.slice(0, -1), { stopId: model.nextStopId([...c.stops, ...d.stops]), pointId: add.value, role: 'control', points: 1, note: '', action: null, ...model.STOP }, d.stops.at(-1)]))),
                h('p', { class: 'muted' }, t('Skaitlis pie KP ir tā punkti. To pašu punktu drīkst apmeklēt vairākas reizes. Jaunus punktus pievieno Studio.', 'The number at a control is its points. The same point can be visited several times. New points are added in Studio.'))), bar];
    }

    // Noteikumu sagataves un citu distanču noteikumi. Paņemtais nonāk melnrakstā, un to vēl jāsaglabā; starta laiku nepārņem.
    function presetBox(d, done) {
        const mine = store.presets(), others = store.courses().filter(e => e.value && e.value.id !== d.id).map(e => e.value), all = [['', t('Sākuma vērtības', 'Default values')], ...mine.map(p => ['p:' + p.id, t('Sagatave: ', 'Preset: ') + p.name]), ...others.map(c => ['c:' + c.id, t('Distance: ', 'Course: ') + c.name])];
        let chosen = '';
        const remove = button(t('Dzēst sagatavi', 'Delete the preset'), () => ask({ title: t('Dzēst sagatavi?', 'Delete the preset?'), text: t('Distances, kurās tā izmantota, nemainās.', 'Courses that used it do not change.'), ok: t('Dzēst', 'Delete'), run: () => { store.removePreset(chosen.slice(2)); done(); } }), 'ghost', { hidden: true, 'data-go': 'preset-delete' });
        const take = () => {
            const id = chosen.slice(2), from = !chosen ? model.DEFAULTS : chosen[0] === 'p' ? mine.find(x => x.id === id).rules : others.find(x => x.id === id).rules;
            Object.assign(d.rules, model.reusable(from), { openFrom: d.rules.openFrom, openTo: d.rules.openTo });
            done(); say(t('Iestatījumi paņemti. Pārskati un saglabā.', 'Settings taken. Check and save.'));
        };
        return h('section', { class: 'card' }, h('h2', {}, t('Iestatījumu sagataves', 'Settings presets')), h('p', { class: 'muted' }, t('Paņem visus noteikumus no sagataves vai citas distances. Pieturas, punkti un starta laiks nemainās.', 'Take all rules from a preset or another course. Stops, points and the start time do not change.')),
            h('div', { class: 'row go-actions' }, select(chosen, all, v => { chosen = v; remove.hidden = v[0] !== 'p'; }, { 'data-go': 'preset', 'aria-label': t('No kurienes paņemt iestatījumus', 'Where to take the settings from') }), button(t('Paņemt', 'Take'), take, '', { 'data-go': 'preset-take' }),
                button(t('Saglabāt kā sagatavi', 'Save as a preset'), () => ask({ title: t('Jauna sagatave', 'New preset'), text: t('Sagatave ar tādu pašu nosaukumu tiks aizstāta.', 'A preset with the same name will be replaced.'), value: d.name, ok: t('Saglabāt', 'Save'), run: name => { store.savePreset(name, d.rules); done(); say(t('Sagatave saglabāta.', 'Preset saved.')); } }), '', { 'data-go': 'preset-save' }), remove));
    }

    // ---- KP zīmes
    function signs(c) {
        const map = published(c.map.publishedMapId), points = map?.snapshot.points || [], ids = [...new Set(c.stops.map(s => s.pointId))];
        const sheet = h('div', { class: 'go-signs per-' + layout }, ids.map(id => {
            const p = points.find(x => x.id === id), s = c.secrets[id], role = c.stops.filter(x => x.pointId === id).map(x => x.role);
            return h('article', { class: 'go-sign' }, h('header', {}, h('b', {}, role.includes('start') ? role.includes('finish') ? t('Starts un finišs', 'Start and finish') : t('Starts', 'Start') : role.includes('finish') ? t('Finišs', 'Finish') : 'KP'), h('strong', {}, p?.name || '?')),
                routeGoUI.qr(model.signText(runUrl, c.id, s.token), t('Kods punktam ', 'Code for point ') + (p?.name || '')), h('p', { class: 'go-code' }, s.code.replace(/(...)(...)/, '$1 $2')), h('footer', {}, h('span', {}, c.name), h('span', {}, 'RouteGo')));
        }));
        return [...head(c, 'signs'), h('section', { class: 'card go-noprint' }, h('p', {}, t('Katru zīmi novieto pie sava punkta. Zem QR ir rakstīts kods, ko lieto, ja kameru nevar izmantot. Zīmes der visām šīs distances versijām un grupām.', 'Place each sign at its point. The written code under the QR is for when the camera cannot be used. The signs work for every version and group of this course.')),
            h('div', { class: 'row' }, field(t('Zīmes lapā', 'Signs per page'), select(layout, [[1, 1], [2, 2], [4, 4], [8, 8]], v => { layout = +v; sheet.className = 'go-signs per-' + v; })), h('div', { class: 'spacer' }), button(t('Drukāt', 'Print'), () => print(), 'primary', { 'data-go': 'print' }))), sheet];
    }

    // ---- Izdošana
    function contexts() {
        const m = master(), out = [];
        for (const a of m.activities || []) for (const g of a.groups || []) out.push({ activity: a.id, group: g });
        return out;
    }
    function issuing(c) {
        const map = published(c.map.publishedMapId), wrong = model.problems(c, map?.snapshot), all = contexts();
        let chosen = context ? context.activity + '/' + context.group : '', remote = routeInbox.ready();
        const make = button(t('Izdot jaunu versiju', 'Issue a new version'), async () => {
            make.disabled = true;
            const done = await attempt(async () => {
                const [activity, group] = chosen.split('/'), places = !model.usesGps(c) ? null : Object.fromEntries(map.snapshot.points.filter(p => c.stops.some(s => s.pointId === p.id)).map(p => [p.id, mapEngine.placeToLatLng(map.snapshot, p.pos)]));
                const box = remote ? await routeInbox.ensure().catch(() => null) : null;
                return store.newIssue(c.id, { snapshot: map.snapshot, context: chosen ? { activity, group } : null, inbox: box?.id || null, places, map: c.rules.map === 'digital' ? await taskMap(map, c) : null });
            });
            make.disabled = false;
            if (done) go('issue/' + done.value.id);
        }, 'primary', { disabled: wrong.length > 0 || c.status === 'archived', 'data-go': 'issue' });
        const list = store.issues(c.id);
        return [...head(c, 'issue'), wrong.map(code => h('p', { class: 'notice bad' }, model.explain({ code }, en()))),
            h('section', { class: 'card' }, h('h2', {}, t('Izdot distanci', 'Issue the course')), h('p', { class: 'muted' }, t('Izdotā versija vairs nemainās. Ja vēlāk labo distanci, izdod jaunu versiju; iesāktie darbi paliek pie savas.', 'An issued version no longer changes. If you edit the course later, issue a new version; started work keeps its own.')),
                h('div', { class: 'go-form two' }, field(t('Grupa', 'Group'), select(chosen, [['', t('Bez grupas', 'No group')], ...all.map(x => [x.activity + '/' + x.group, groupName(x)])], v => { chosen = v; }, { 'data-go': 'context' }), t('Ar grupu rezultāti būs arī RouteMaster aktivitātē.', 'With a group, the results also appear in the RouteMaster activity.')),
                    h('label', { class: 'go-check' }, h('input', { type: 'checkbox', checked: remote, disabled: !routeInbox.ready(), onchange: e => { remote = e.target.checked; } }), t('Dalībnieks var nosūtīt rezultātu arī internetā', 'The participant can also send the result online'))), h('div', { class: 'row go-end' }, make)),
            list.length > 0 && h('section', { class: 'card' }, h('h2', {}, t('Izdotās versijas', 'Issued versions')), h('ul', { class: 'go-rows' }, list.map(x => h('li', {}, h('div', {}, h('b', {}, x.number + '. ' + t('versija', 'version')), h('span', { class: 'muted' }, ' · ' + groupName(x.context) + ' · ' + when(x.created))),
                x.closed && chip(t('Slēgta', 'Closed'), 'warn'), chip(t('Rezultāti: ', 'Results: ') + store.results(x.id).results.length), link(t('Atvērt', 'Open'), '#issue/' + x.id, 'btn sm')))))];
    }
    async function taskMap(map, course) {
        const { data, text } = participantOf(map, course, { points: course.rules.showPoints, names: course.rules.showNames, route: course.rules.showRoute && course.rules.mode === 'order', grid: map.snapshot.participantView.grid });
        return { id: data.id, h: await model.digest(text), c: ['zoom', 'pan'], s: 25000, ...(data.online && { m: data }) };
    }

    // ---- Viena izdotā versija: starta kods, izvietotājs, rezultāti
    async function startBox(issue) {
        const token = await routeGoKit.packObj(model.compactTask(issue.task)), url = runUrl + '#go=1&task=' + token, box = h('section', { class: 'card' }, h('h2', {}, t('Starta kods dalībniekiem', 'Start code for participants')));
        // Garāku saiti telefona kamera no ekrāna vairs droši nenolasa.
        const short = h('div', {}), fits = url.length <= 1800;
        if (fits) box.append(routeGoUI.qr(url, t('Starta QR kods', 'Start QR code')));
        else box.append(h('p', { class: 'notice warn' }, t('Distance ir par garu vienam QR kodam. Izveido īso starta kodu vai nosūti saiti.', 'The course is too long for one QR code. Create a short start code or send the link.')));
        const code = button(t('Izveidot īso starta kodu', 'Create a short start code'), async () => {
            code.disabled = true;
            const done = await attempt(() => routeShortcode.remoteLink(url)); code.disabled = false;
            if (done) { const address = runUrl + '#code=' + done.value.code; short.replaceChildren(routeGoUI.qr(address, t('Īsais starta QR kods', 'Short start QR code')), h('p', { class: 'go-code' }, done.value.code), h('p', { class: 'muted' }, t('Vajag internetu, kamēr dalībnieks to atver. Derīgs līdz ', 'Needs internet while the participant opens it. Valid until ') + when(done.value.expires || Date.now() + 14 * 864e5))); }
        }, '', { disabled: !routeShortcode.url });
        box.append(h('div', { class: 'row go-actions' }, button(t('Kopēt saiti', 'Copy link'), async () => say(await routeGoUI.copyText(url) ? t('Saite nokopēta.', 'Link copied.') : t('Neizdevās nokopēt.', 'Could not copy.')), fits ? 'primary' : '', { 'data-go': 'copy', 'data-link': url }), code, link(t('Izmēģināt šajā ierīcē', 'Try on this device'), url, 'btn', { target: '_blank', rel: 'noopener' })), short);
        const { mp } = issue.task;
        if (mp && !mp.m) box.append(h('p', { class: 'notice warn' }, t('Šai distancei karte ir atsevišķs fails. Nosūti to dalībniekiem kopā ar saiti.', 'The map of this course is a separate file. Send it to the participants together with the link.')), button(t('Lejupielādēt kartes failu', 'Download the map file'), () => attempt(async () => {
            const map = maps.version(issue.course.map.publishedMapId), { data } = participantOf(map, issue.course, { points: issue.course.rules.showPoints, names: issue.course.rules.showNames, route: issue.course.rules.showRoute && issue.course.rules.mode === 'order', grid: map.snapshot.participantView.grid });
            const image = await mapImage(map); if (!image || await model.digest(JSON.stringify(data)) !== mp.h) model.fail('no-map');
            routeGoUI.download(await routeMapParticipant.packFile(data, image), t('karte', 'map') + '-' + issue.number + '.routemap.json');
        }), '', { 'data-go': 'mapfile' }));
        return box;
    }
    async function placingBox(issue) {
        const box = h('section', { class: 'card' }, h('h2', {}, t('Izvietošana', 'Placing the signs'))), map = published(issue.course.map.publishedMapId), placed = store.results(issue.id).placed, ids = [...new Set(issue.course.stops.map(s => s.pointId))];
        box.append(h('p', { class: 'muted' }, t('Izvietots: ', 'Placed: ') + ids.filter(id => placed[id]).length + ' / ' + ids.length + '. ' + t('Izvietotāja saitē ir visu punktu apraksti un tavas piezīmes, tāpēc nedod to dalībniekiem.', 'The placer link has every point description and your notes, so do not give it to participants.')));
        if (!map) { box.append(h('p', { class: 'muted' }, model.explain({ code: 'no-map' }, en()))); return box; }
        let mp = null;
        try { const { data, text } = participantOf(map, issue.course, { route: false }); if (data.online) mp = { id: data.id, h: await model.digest(text), m: data }; } catch { }
        const url = runUrl + '#go=1&place=' + await routeGoKit.packObj(await model.buildPlacing({ issue, snapshot: map.snapshot, map: mp })), show = h('div', {});
        box.append(h('div', { class: 'row go-actions' }, button(t('Kopēt izvietotāja saiti', 'Copy the placer link'), async () => say(await routeGoUI.copyText(url) ? t('Saite nokopēta.', 'Link copied.') : t('Neizdevās nokopēt.', 'Could not copy.')), '', { 'data-go': 'placer', 'data-link': url }),
            url.length <= 1800 && button(t('Rādīt izvietotāja QR', 'Show the placer QR'), () => show.replaceChildren(routeGoUI.qr(url, t('Izvietotāja QR kods', 'Placer QR code')))), link(t('Drukāt KP zīmes', 'Print the control signs'), '#' + issue.course.id + '/signs')), show);
        return box;
    }
    const statusChip = s => chip(words(model.STATUS[s.status]), s.status === 'ok' ? 'ok' : 'warn');
    function resultsBox(issue, open) {
        const { results } = store.results(issue.id), rows = results.map(r => ({ r, s: model.score(issue.course, r.result) }));
        const rank = x => ['dq', 'retired', 'unfinished'].includes(x.s.status) ? 1 : 0;
        rows.sort((a, b) => rank(a) - rank(b) || (issue.course.rules.rank === 'points' ? b.s.total - a.s.total : b.s.visited - a.s.visited) || a.s.elapsedSec - b.s.elapsedSec);
        const picked = rows.find(x => x.r.id === open);
        return h('section', { class: 'card', id: 'results' }, h('h2', {}, t('Rezultāti', 'Results') + ' (' + rows.length + ')'),
            !rows.length && h('p', { class: 'muted' }, t('Vēl nav neviena rezultāta. Dalībnieka kodu skenē RouteMaster lapā «Iesniegumi».', 'No results yet. Scan the participant’s code in RouteMaster under “Submissions”.')), !rows.length && link(t('Saņemt rezultātu', 'Receive a result'), '../#intake', 'btn'),
            rows.length > 0 && h('div', { class: 'go-scroll' }, h('table', {}, h('thead', {}, h('tr', {}, ['#', t('Dalībnieks', 'Participant'), 'KP', t('Punkti', 'Points'), t('Laiks', 'Time'), t('Statuss', 'Status'), ''].filter(x => x !== false).map(x => h('th', {}, x)))),
                h('tbody', {}, rows.map(({ r, s }, i) => h('tr', { 'data-result': r.id }, h('td', {}, rank({ s }) ? '–' : String(i + 1)), h('td', {}, h('b', {}, r.result.name || r.result.pid), h('small', { class: 'muted' }, ' ' + r.result.pid)), h('td', {}, s.visited + '/' + s.controls), h('td', {}, s.total + '/' + s.max), h('td', {}, model.time(s.elapsedSec)),
                    h('td', {}, statusChip(s), (s.suspicious > 0 || r.other.length > 0) && chip(t('Pārbaudi', 'Check'), 'bad')), h('td', {}, link(t('Skatīt', 'View'), '#issue/' + issue.id + '/' + r.id, 'btn sm'))))))),
            picked && detail(issue, picked));
    }
    function detail(issue, { r, s }) {
        const STATE = { ok: [t('Ieskaitīts', 'Counted'), 'ok'], order: [t('Nepareizā secībā', 'Wrong order'), 'warn'], unproven: [t('Kods nesakrīt', 'Code does not match'), 'bad'], missing: [t('Nav apmeklēts', 'Not visited'), ''] };
        const EVENT = { order: t('nepareiza secība', 'wrong order'), duplicate: t('atkārtota atzīme', 'repeated mark'), retired: t('beidza agrāk', 'stopped early'), unknown: t('svešs kods', 'unknown code') }, points = [...new Set(issue.course.stops.map(x => x.pointId))];
        return h('div', { class: 'go-detail', id: 'detail' }, h('h3', {}, r.result.name || r.result.pid), r.result.members.length > 0 && h('p', {}, t('Komanda: ', 'Team: ') + r.result.members.join(', ')),
            r.other.length > 0 && h('p', { class: 'notice bad' }, t('Par šo mēģinājumu saņemts arī cits rezultāts ar atšķirīgu saturu. Vērtē pirmo; pārrunā to ar dalībnieku.', 'Another result with different content was received for this attempt. The first one is scored; discuss it with the participant.')),
            h('p', {}, t('Punkti: ', 'Points: ') + [s.raw, s.late > 0 && '− ' + s.late + t(' par kavējumu ', ' for being late ') + '(' + s.overMin + ' min)', s.missed * issue.course.rules.missPenalty > 0 && '− ' + s.missed * issue.course.rules.missPenalty + t(' par neapmeklētiem KP', ' for missed controls'), s.swaps * issue.course.rules.orderPenalty > 0 && '− ' + s.swaps * issue.course.rules.orderPenalty + t(' par secību', ' for the order')].filter(x => x !== false).join(' ') + ' = ' + s.total + ' / ' + s.max),
            h('div', { class: 'go-scroll' }, h('table', {}, h('thead', {}, h('tr', {}, ['KP', t('Laiks', 'Time'), t('Kā atzīmēts', 'Marked by'), t('Vērtējums', 'Check')].map(x => h('th', {}, x)))), h('tbody', {}, s.rows.map(({ stop, visit, state }) => h('tr', {}, h('td', {}, issue.points[stop.pointId].name), h('td', {}, visit ? model.time(visit.elapsedSec) : '–'),
                h('td', {}, visit ? words(model.METHOD[visit.method]) + (visit.method === 'gps' ? ' · ' + visit.distanceM + ' m (±' + visit.accuracyM + ' m)' + (visit.auto ? t(' · automātiski', ' · automatic') : '') : '') : '–'), h('td', {}, chip(...STATE[state]))))))),
            r.result.events.length > 0 && h('details', {}, h('summary', {}, t('Notikumi', 'Events') + ' (' + r.result.events.length + ')'), h('ul', {}, r.result.events.map(e => h('li', {}, model.time(e.t) + ' · ' + (EVENT[e.k] || e.k) + (e.p >= 0 && points[e.p] ? ' · ' + issue.points[points[e.p]].name : ''))))),
            h('p', { class: 'muted' }, t('Laiku un GPS vietu paziņo dalībnieka telefons. QR un rakstīto kodu pārbauda pret šīs distances zīmēm.', 'Time and GPS position are reported by the participant’s phone. QR and typed codes are checked against the signs of this course.')));
    }
    async function issueView([id, open]) {
        const issue = store.issue(id);
        const boxes = await Promise.all([startBox(issue), placingBox(issue)]);
        return [link('← ' + issue.course.name, '#' + issue.course.id + '/issue', 'go-up'), h('div', { class: 'row go-head' }, h('h1', {}, issue.course.name), chip(issue.number + '. ' + t('versija', 'version')), chip(groupName(issue.context)), issue.closed && chip(t('Slēgta', 'Closed'), 'warn'), h('div', { class: 'spacer' }),
            button(issue.closed ? t('Atvērt atkal', 'Reopen') : t('Slēgt', 'Close'), () => { store.close(id, !issue.closed); draw(); }, 'ghost', { title: t('Slēgtu versiju arhivē; vēlu atnākušus rezultātus tā joprojām saņem.', 'A closed version is filed away; late results are still received.') })),
            ...(open ? [resultsBox(issue, open), ...boxes] : [...boxes, resultsBox(issue)])];
    }

    let turn = 0;
    async function draw() {
        const mine = ++turn, [id, ...rest] = location.hash.slice(1).split('/').map(decodeURIComponent);
        view?.destroy?.(); view = null;
        let body;
        try {
            if (!id) body = library();
            else if (id === 'new') body = choose(rest);
            else if (id === 'issue') body = await issueView(rest);
            else { const c = store.course(id); body = rest[0] === 'signs' ? signs(c) : rest[0] === 'issue' ? issuing(c) : edit(c); }
        } catch (e) {
            if (!e?.code) console.error(e);
            body = [link(t('← Distances', '← Courses'), '#', 'go-up'), h('section', { class: 'card' }, h('h1', {}, t('Neizdevās atvērt', 'Could not open')), h('p', {}, explain(e)))];
        }
        if (mine !== turn) return;
        root.replaceChildren(...[body].flat(3).filter(Boolean));
        document.getElementById('detail')?.scrollIntoView({ block: 'nearest' });
    }
    // Saņemts rezultāts vai sinhronizēta distance citā cilnē uzreiz redzama, ja netiek rediģēts.
    addEventListener('storage', e => { if (/^route-suite:v1:(go-|master$)/.test(e.key || '') && !(draft && !document.querySelector('.go-save')?.hidden)) draw(); });
    addEventListener('hashchange', () => { say(''); draw(); scrollTo(0, 0); });
    addEventListener('beforeunload', e => { if (document.querySelector('.go-save') && !document.querySelector('.go-save').hidden) e.preventDefault(); });
    draw();
});
