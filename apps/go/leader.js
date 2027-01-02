// RouteGo vadītāja lapa: distanču bibliotēka, noteikumi, KP zīmes, izdošana un vienas izdotās versijas rezultāti.
// Kartes, punktus un maršrutus veido tikai RouteMap Studio; te no publicētas versijas izvēlas pieturas un nosacījumus.
document.addEventListener('DOMContentLoaded', () => {
    const { h, t, en, button, link, chip, field, choices, ask } = routeGoUI, model = routeGoModel, LANG = 'route-suite:v1:ui-language';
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
    let place = 'go', only = '', named = true, hide = 0, archived = false, draft = null, view = null, layout = 4;
    const say = (text, bad = false) => { clearTimeout(hide); status.textContent = text; status.classList.toggle('bad', bad); if (text && !bad) hide = setTimeout(() => { status.textContent = ''; }, 6000); };
    // Kartes kļūdām ir savs teksts; rādām to, nevis savu vispārīgo.
    const explain = e => e?.code ? model.explain(e, en()) === model.explain({ code: 'invalid' }, en()) && e.code !== 'invalid' ? e.message : model.explain(e, en()) : e?.message || String(e);
    const attempt = async (work, done = '') => { try { const value = await work(); if (done) say(done); return { value }; } catch (e) { if (!e?.code) console.error(e); say(explain(e), true); return null; } };
    const go = hash => { const next = '#' + hash; if (location.hash === next) draw(); else location.hash = next; };
    const when = value => new Intl.DateTimeFormat(en() ? 'en-GB' : 'lv-LV', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
    const words = pair => t(...pair), master = () => routeSuite.read('master') || {};
    const groupName = c => c ? [master().activities?.find(x => x.id === c.activity)?.name, master().groups?.find(x => x.id === c.group)?.name].filter(Boolean).join(' · ') : t('Bez grupas', 'No group');
    const runUrl = new URL('run/', location.href).href.split(/[?#]/)[0], playUrl = (routeGoKit.play || '').split(/[?#]/)[0], analysis = routeGoAnalysis, mapLink = routeGoMapLink;
    // RoutePlay un demonstrācijas uzdevumi ir tikai būvē, kurā tie ir; bez tiem visu izpilda RouteGo lapa.
    const demo = playUrl && typeof routeActionDemo !== 'undefined' ? routeActionDemo : null;
    const plural = (n, one, many, english) => n + ' ' + (en() ? english + (n === 1 ? '' : 's') : n % 10 === 1 && n % 100 !== 11 ? one : many);
    const controls = c => plural(c.stops.filter(s => s.role === 'control').length, 'kontrolpunkts', 'kontrolpunkti', 'control');
    const published = id => { try { return maps.version(id); } catch { return null; } };
    const studio = (course, hash = '') => '../routemap/?' + new URLSearchParams({ go: course.id, ...context }) + '#' + course.map.projectId + hash;
    const save = next => attempt(() => { const saved = store.save(next); draft = null; return saved; });

    // Krātuve ir viena visiem RouteMaster moduļiem šajā adresē. Brīdina, kamēr vēl var strādāt, un pasaka, kur vietu atbrīvot.
    function storageCard() {
        const u = routeGoStore.usage(localStorage), part = n => Math.round(n / u.limit * 100) + ' %';
        if (u.used < u.limit * .8) return null;
        return h('section', { class: 'card', 'data-go': 'storage' }, h('h2', {}, u.used > u.limit * .99 ? t('Krātuve ir pilna', 'Storage is full') : t('Krātuve ir gandrīz pilna: ', 'Storage is almost full: ') + part(u.used)),
            h('p', {}, t('Kad vietas vairs nebūs, jaunas distances un rezultātus nevarēs saglabāt. Saņemtie rezultāti nepazūd.', 'When it is full, new courses and results cannot be saved. Received results are not lost.')),
            h('p', { class: 'muted' }, [[t('Kartes', 'Maps'), u.maps], [t('Distances', 'Courses'), u.courses], [t('Distanču rezultāti', 'Course results'), u.results], [t('Pārējie RouteMaster dati', 'Other RouteMaster data'), u.other]].map(([name, n]) => name + ' ' + part(n)).join(' · ')),
            h('p', { class: 'muted' }, t('Vispirms izveido datu kopiju RouteMaster. Tad izdzēs arhīvā nevajadzīgās distances, kartes un aktivitātes.', 'First make a data copy in RouteMaster. Then delete archived courses, maps and activities you no longer need.')));
    }

    // ---- Bibliotēka
    function library() {
        const all = store.courses(), shown = all.filter(e => !e.value || (e.value.status === 'archived') === archived), hidden = all.filter(e => e.value?.status === 'archived').length;
        return [
            h('div', { class: 'row go-head' }, h('div', {}, h('h1', {}, archived ? t('Distanču arhīvs', 'Archived courses') : t('Distances', 'Courses')), h('p', { class: 'muted' }, context ? t('Grupa: ', 'Group: ') + groupName(context) : t('Distances glabājas šajā ierīcē un tavā datu kopijā.', 'Courses are kept on this device and in your data copy.'))),
                h('div', { class: 'spacer' }), (hidden > 0 || archived) && button(archived ? t('Atpakaļ uz distancēm', 'Back to courses') : t('Arhīvs', 'Archive') + ' (' + hidden + ')', () => { archived = !archived; draw(); }),
                !archived && link(t('Izvēlēties karti un maršrutu', 'Choose a map and route'), '#new', 'btn primary', { 'data-go': 'new' })),
            storageCard(),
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
    const publishedNow = (project, from = maps) => from.versions(project.id).find(v => v.projectRevision === project.revision) || from.publish(project.id);
    function choose([projectId, routeId]) {
        const all = maps.list().filter(e => e.state === 'ok' && e.value.status === 'active').map(e => e.value).filter(p => !projectId || p.id === projectId);
        const create = (project, route) => ask({ title: t('Jauna distance', 'New course'), value: route.name && !/^(Maršruts|Route) \d+$/.test(route.name) ? route.name : project.name, ok: t('Izveidot', 'Create'),
            run: async name => {
                // Kartes versija un distance kopā: ja vietas pietiek tikai vienai, nepaliek neviena.
                const course = await routeGoStore.atomic(localStorage, view => routeGoStore.create(view).add(model.newCourse({ name, published: publishedNow(project, routeMapStore.create({ storage: view })), routeId: route.id, now: new Date().toISOString() })));
                go(course.id);
            } });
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
    const TABS = [['', 'Distance', 'Course'], ['signs', 'KP zīmes', 'Control signs'], ['issue', 'Izdošana', 'Issue'], ['results', 'Rezultāti', 'Results']];
    const head = (c, tab) => [link(t('← Distances', '← Courses'), '#', 'go-up'), h('div', { class: 'row go-head' }, h('h1', {}, c.name), c.status === 'archived' && chip(t('Arhīvā', 'Archived'), 'warn')),
        h('nav', { class: 'go-tabs', 'aria-label': t('Distances sadaļas', 'Course sections') }, TABS.map(([id, ...label]) => h('a', { href: '#' + c.id + (id ? '/' + id : ''), 'aria-current': id === tab && 'page' }, words(label))))];
    const select = (value, options, set, extra = {}) => h('select', { onchange: e => set(e.target.value), ...extra }, options.map(([v, label]) => h('option', { value: v, selected: String(v) === String(value) }, label)));
    function edit(c) {
        if (draft?.id !== c.id || draft.revision !== c.revision) draft = model.copy(c);
        const map = published(c.map.publishedMapId), d = draft, r = d.rules, points = map?.snapshot.points || [], nameOf = id => points.find(p => p.id === id)?.name || '?';
        const gps = model.usesGps(d), CHECK = [['qr', t('QR kods pie KP', 'QR code at the control')], ['gps', t('GPS vieta', 'GPS position')], ['any', t('QR kods vai GPS', 'QR code or GPS')]];
        const group = (title, fields, ticks = [], hint = '') => h('div', { class: 'go-group' }, h('h3', {}, title), h('div', { class: 'go-form two' }, fields), ticks.length > 0 && h('div', { class: 'go-checks' }, ticks), hint && h('p', { class: 'muted' }, hint));
        const dirty = () => JSON.stringify(d) !== JSON.stringify(c), bar = h('div', { class: 'go-save', hidden: true });
        // Pārzīmējot fokuss paliek pie tā paša lauka, citādi ar tastatūru jāsāk no lapas augšas.
        const changed = (redraw = false) => {
            if (!redraw) return paintBar();
            const y = scrollY, mark = [...document.activeElement?.attributes || []].find(a => a.name.startsWith('data-'));
            draw(); if (mark) document.querySelector(`[${mark.name}="${CSS.escape(mark.value)}"]`)?.focus({ preventScroll: true }); scrollTo(0, y);
        };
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
        const ratio = n => '1 : ' + n.toLocaleString(en() ? 'en-GB' : 'lv-LV'), registry = mapEngine.instrumentRegistry || model.TOOLS.map(id => ({ id, name: { lv: id, en: id } }));
        const TOOLS = registry.map(x => [x.id, t(x.name.lv, x.name.en)]), READER = [['', t('Automātiski, atbilstoši kartei', 'Automatic, to fit the map')], ['fixed', t('Nosaka vadītājs', 'Set by the instructor')], ['list', t('Dalībnieks izvēlas no saraksta', 'The participant chooses from a list')], ['manual', t('Dalībnieks pats ieraksta', 'The participant enters it')]];
        const CALCS = [['ground', 'Attālums dabā no kartes', 'Ground distance from the map'], ['onmap', 'Attālums kartē', 'Distance on the map'], ['scale', 'Kartes mērogs', 'Map scale'], ['pace', 'Soļa garums', 'Pace length'], ['paces', 'Soļu skaits', 'Number of paces'], ['paced', 'Noietais attālums pēc soļiem', 'Distance from paces'], ['time', 'Laiks un ātrums', 'Time and speed'], ['units', 'Mērvienības', 'Units'], ['back', 'Pretējais azimuts', 'Back azimuth'], ['directions', 'Virzienu pārrēķins', 'Direction conversion'], ['place', 'Vietas noteikšana', 'Finding a position']];
        const scaleInput = () => h('input', { type: 'text', inputmode: 'numeric', maxlength: 12, value: r.mapScale || '', placeholder: ratio(studioScale(map, c.map.projectId)), 'data-rule': 'mapScale', disabled: !!map?.snapshot.grid.simulation, onchange: e => {
            const n = +e.target.value.replace(/^\s*1\s*:/, '').replace(/[\s.]/g, '');
            if (n === 0 || model.isScale(n)) r.mapScale = n; else say(t('Mērogs ir vesels skaitlis no 100 līdz 5 000 000.', 'The scale is a whole number from 100 to 5,000,000.'), true);
            e.target.value = r.mapScale || ''; changed();
        } });
        const tenth = (key, min, max) => h('input', { type: 'number', inputmode: 'decimal', step: .1, min, max, value: r[key], onchange: e => { const v = Math.round(+e.target.value * 10) / 10; r[key] = Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : 0; e.target.value = r[key]; changed(); }, 'data-rule': key });
        const pick = (key, options, redraw = true) => select(r[key], options, v => { r[key] = v; changed(redraw); }, { 'data-rule': key });
        const tick = (key, label) => h('label', { class: 'go-check' }, h('input', { type: 'checkbox', checked: r[key], onchange: e => { r[key] = e.target.checked; changed(key === 'showPoints'); }, 'data-rule': key }), label);
        const setStops = next => { d.stops = model.setRoles(next); model.withSecrets(d); changed(true); };
        const move = (i, by) => { const next = [...d.stops]; next.splice(i + by, 0, next.splice(i, 1)[0]); setStops(next); };
        const add = h('select', { 'aria-label': t('Pievienot punktu', 'Add a point') }, points.map(p => h('option', { value: p.id }, p.name + (p.legend ? ' · ' + p.legend : ''))));
        const stops = d.stops.map((s, i) => h('li', { class: 'go-stop', 'data-stop': s.stopId },
            h('b', { class: 'go-no' }, s.role === 'start' ? t('Starts', 'Start') : s.role === 'finish' ? t('Finišs', 'Finish') : i), h('div', { class: 'go-stop-main' }, h('b', {}, nameOf(s.pointId)), h('span', { class: 'muted' }, points.find(p => p.id === s.pointId)?.legend || '')),
            s.role === 'control' && whole(s.points, 0, 1000, v => { s.points = v; }, { 'aria-label': t('Punkti par ', 'Points for ') + nameOf(s.pointId), title: t('Punkti', 'Points') }),
            input(s.note, v => { s.note = v; }, { maxlength: 200, placeholder: t('Piezīme izvietotājam', 'Note for the placer'), 'aria-label': t('Piezīme izvietotājam: ', 'Note for the placer: ') + nameOf(s.pointId) }),
            h('div', { class: 'go-stop-tools' }, button('↑', () => move(i, -1), 'iconbtn', { disabled: !i, 'aria-label': t('Pārvietot augstāk: ', 'Move up: ') + nameOf(s.pointId) }), button('↓', () => move(i, 1), 'iconbtn', { disabled: i === d.stops.length - 1, 'aria-label': t('Pārvietot zemāk: ', 'Move down: ') + nameOf(s.pointId) }),
                button('×', () => setStops(d.stops.filter(x => x !== s)), 'iconbtn', { disabled: d.stops.length <= 3, 'aria-label': t('Izņemt no distances: ', 'Remove from the course: ') + nameOf(s.pointId) })),
            h('details', { class: 'go-own', open: !!(s.check || s.radiusM || s.must || s.neutralMin || s.byMin || demo && s.action) }, h('summary', {}, t('Šīs pieturas iestatījumi', 'Settings of this stop')), h('div', { class: 'go-form two' },
                field(t('Atzīmēšanās', 'Marking'), select(s.check, [['', t('Kā distancei', 'Same as the course')], ...CHECK], v => { s.check = v; changed(true); }, { 'data-stop-check': s.pointId })),
                s.role !== 'finish' && field(t('Neitrālais laiks pēc šī punkta, min', 'Neutral time after this point, min'), whole(s.neutralMin, 0, 1440, v => { s.neutralMin = v; }, { 'data-stop-neutral': s.stopId }), t('Laiku līdz nākamajai atzīmei neskaita, bet ne vairāk par šo. 0: skaita visu.', 'The time until the next mark is not counted, up to this limit. 0: all time counts.')),
                s.role !== 'start' && field(t('Jāatzīmē līdz, min no starta', 'Mark within, min from the start'), whole(s.byMin, 0, 2880, v => { s.byMin = v; }, { 'data-stop-by': s.stopId }), t('Vēlāk ieskaita ar sodu. 0: bez termiņa.', 'Later marks count with a penalty. 0: no deadline.')),
                demo && s.role !== 'finish' && field(t('Praktiskais uzdevums (demonstrācija)', 'Practical task (demonstration)'), select(s.action ? s.action.id + '/' + s.action.revision : '', [['', t('Nav', 'None')], ...(s.action && !demo.find(s.action.id, s.action.revision) ? [[s.action.id + '/' + s.action.revision, t('Nezināms uzdevums', 'Unknown task')]] : []), ...demo.list.map(x => [x.id + '/' + x.revision, words(x.title) + ' · ' + x.points + ' p.'])], v => { const [id, revision] = v.split('/'); s.action = v ? { id, revision: +revision, ...(s.action?.must && { must: true }) } : null; changed(true); }, { 'data-stop-action': s.stopId })),
                demo && s.action && h('label', { class: 'go-check' }, h('input', { type: 'checkbox', checked: s.action.must === true, onchange: e => { s.action = { id: s.action.id, revision: s.action.revision, ...(e.target.checked && { must: true }) }; changed(); }, 'data-stop-action-must': s.stopId }), t('Bez šī uzdevuma nevar finišēt', 'Cannot finish without this task')),
                model.checkOf(r, s) !== 'qr' && field(t('GPS attālums, m', 'GPS distance, m'), whole(s.radiusM || r.radiusM, 5, 500, v => { s.radiusM = v === r.radiusM ? 0 : v; }, { 'data-stop-radius': s.pointId })),
                r.mode === 'score' && s.role === 'control' && h('label', { class: 'go-check' }, h('input', { type: 'checkbox', checked: s.must, onchange: e => { s.must = e.target.checked; changed(); }, 'data-stop-must': s.pointId }), t('Obligāts KP', 'Mandatory control'))))));
        const project = (() => { try { return maps.get(c.map.projectId); } catch { return null; } })(), newer = project && map && project.revision !== map.projectRevision;
        const canvas = h('div', { class: 'go-map' });
        const update = resync => attempt(() => { const next = publishedNow(maps.get(c.map.projectId)); if (!next.snapshot.routes.some(x => x.id === c.map.routeId) && resync) model.fail('no-route'); draft = model.useMap(d, next, c.map.routeId, resync); }).then(ok => { if (ok) { draw(); say(t('Karte atjaunota. Pārskati pieturas un saglabā.', 'The map is updated. Check the stops and save.')); } });
        requestAnimationFrame(() => { if (canvas.isConnected && map) paintMap(canvas, map, d); });
        paintBar();
        return [...head(c, ''), list, playUrl && model.isNew(r, d.stops) && h('p', { class: 'notice', 'data-go': 'play-only' }, t('Šī distance lieto jaunās iespējas, tāpēc dalībniekam tā atvērsies RoutePlay.', 'This course uses new features, so it opens in RoutePlay for the participant.')),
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
                    r.mode === 'order' && r.wrongOrder === 'penalty' && field(t('Sods par KP nepareizā secībā', 'Penalty per control in wrong order'), number('orderPenalty', 0, 1000)),
                    field(t('Sods par KP pēc tā termiņa', 'Penalty per control after its deadline'), number('latePenalty', 0, 1000), t('Termiņu iestata pie pieturas.', 'The deadline is set at the stop.'))], [],
                    t('Punktus par katru KP iestata pie pieturām. Sods punktus nesamazina zem 0.', 'Points of each control are set at the stops. Penalties never go below 0.')),
                group(t('Diskvalifikācija', 'Disqualification'), [
                    field(t('Ja kavējums lielāks par, min', 'When late by more than, min'), number('dqMin', 0, 2880), t('0: nediskvalificē.', '0: never.')),
                    field(t('Ja neapmeklēto KP ir vismaz', 'When missed controls are at least'), number('dqMissing', 0, model.MAX_STOPS), t('0: nediskvalificē.', '0: never.'))]),
                group(t('Signāli telefonā', 'Signals on the phone'), [], [tick('vibrate', t('Vibrācija pie atzīmes', 'Vibration at a mark')), tick('sound', t('Skaņa pie atzīmes', 'Sound at a mark'))])),
            h('section', { class: 'card' }, h('h2', {}, t('Karte, instrumenti un rezultāts', 'Map, instruments and result')), h('div', { class: 'go-form two' },
                field(t('Karte', 'Map'), pick('map', [['paper', t('Izdrukāta karte', 'Printed map')], ['digital', t('Karte telefonā', 'Map on the phone')], ['none', t('Bez kartes, tikai apraksti', 'No map, descriptions only')]])),
                field(t('Ko dalībnieks redz pēc finiša', 'What the participant sees after the finish'), pick('showResult', [['full', t('Laiku un visas atzīmes', 'Time and all marks')], ['time', t('Tikai laiku un KP skaitu', 'Only time and number of controls')], ['none', t('Tikai to, ka darbs nodots', 'Only that the work is handed over')]], false)),
                field(t('Vietas nosaka pēc', 'Ranking by'), pick('rank', [['points', t('Punktiem, tad laika', 'Points, then time')], ['controls', t('KP skaita, tad laika', 'Number of controls, then time')]], false)),
                r.map === 'digital' && choices(t('Instrumenti telefonā', 'Instruments on the phone'), TOOLS.map(([id, label]) =>
                    h('label', { class: 'go-check' }, h('input', { type: 'checkbox', checked: r.tools.includes(id), 'data-tool-on': id, onchange: e => { r.tools = TOOLS.map(([x]) => x).filter(x => x === id ? e.target.checked : r.tools.includes(x)); changed(id === 'coordinateScale'); } }), label)), t('Dalībnieks redz tikai ieslēgtos.', 'The participant sees only the ones turned on.')),
                r.map === 'digital' && field(t('Uzdevuma mērogs', 'Task scale'), scaleInput(), t('Tukšs: kā RouteMap Studio kartei, tagad ', 'Empty: the same as the map in RouteMap Studio, now ') + ratio(studioScale(map, c.map.projectId)) + t('. Pēc tā mēra instrumenti.', '. The instruments measure by it.')),
                r.map === 'digital' && field(t('Kartes augšpusē', 'At the top of the map'), pick('north', [['', t('Dalībnieks izvēlas pats', 'The participant chooses')], ['grid', t('Režģa ziemeļi, kā drukātā kartē', 'Grid north, as on a printed map')], ['geographic', t('Ģeogrāfiskie ziemeļi, kā tiešsaistes kartēs', 'Geographic north, as on web maps')]], false), t('Ja izvēlaties konkrētus ziemeļus, dalībnieks tos nemaina.', 'If you choose one, the participant cannot change it.')),
                r.map === 'digital' && r.tools.includes('coordinateScale') && field(t('Koordinātu noteicēja mērogs', 'Coordinate reader scale'), select(r.reader.split(':')[0], READER, v => { r.reader = v === 'fixed' ? 'fixed:' + scaleNow(d, map) : v === 'list' ? 'list:25000,50000,100000' : v; changed(true); }, { 'data-rule': 'reader' })),
                r.map === 'digital' && r.tools.includes('coordinateScale') && r.reader.includes(':') && field(r.reader.startsWith('fixed') ? t('Noteicēja mērogs, 1 :', 'Reader scale, 1 :') : t('Atļautie mērogi, atdalīti ar komatu', 'Permitted scales, separated by commas'), h('input', { type: 'text', value: r.reader.split(':')[1].replace(/,/g, ', '), 'data-go': 'reader-scales', onchange: e => {
                    const kind = r.reader.split(':')[0], next = kind + ':' + [...new Set(e.target.value.split(/[,;]/).map(x => +x.replace(/^\s*1\s*:/, '').replace(/[\s.]/g, '')).filter(Boolean))].join(',');
                    if (model.readerRule(next)) { r.reader = next; changed(true); } else { e.target.value = r.reader.split(':')[1].replace(/,/g, ', '); say(t('Mērogi ir veseli skaitļi, piemēram, 25000. Sarakstā vajag vismaz divus.', 'Scales are whole numbers, such as 25000. A list needs at least two.'), true); }
                } }), t('Ja izvēlas nepareizu mērogu, arī nolasījums ir nepareizs; rīks kļūdu nelabo.', 'With a wrong scale the reading is wrong too; the tool does not correct it.'))),
                h('div', { class: 'go-checks' }, tick('showNames', t('KP nosaukumi', 'Control names')), tick('showLegend', t('KP apraksti', 'Control descriptions')), r.map === 'digital' && tick('showPoints', t('KP kartē', 'Controls on the map')), r.map === 'digital' && r.mode === 'order' && tick('showRoute', t('Maršruta līnija kartē', 'Route line on the map')), r.map === 'digital' && tick('showPosition', t('Dalībnieka vieta kartē', 'Own position on the map')),
                    r.map === 'digital' && r.showPoints && r.mode === 'order' && tick('showNext', t('Izcelt nākamo KP', 'Highlight the next control')), r.map === 'digital' && r.showPoints && tick('showVisited', t('Iekrāsot apmeklētos KP', 'Colour the visited controls')), playUrl && r.map === 'digital' && tick('mapTurn', t('Karti drīkst pagriezt pēc telefona virziena', 'The map may turn with the phone')), playUrl && tick('sensorCompass', t('Azimuts no telefona sensora', 'Azimuth from the phone sensor'))),
                playUrl && choices(t('Kalkulatori telefonā', 'Calculators on the phone'), CALCS.map(([id, ...label]) => h('label', { class: 'go-check' }, h('input', { type: 'checkbox', checked: r.calc.includes(id), 'data-calc': id, onchange: e => { r.calc = model.CALCS.filter(x => x === id ? e.target.checked : r.calc.includes(x)); changed(); } }), words(label)))),
                playUrl && h('div', { class: 'go-form two' }, field(t('Magnētiskā deklinācija, grādi', 'Magnetic declination, degrees'), tenth('declination', -60, 60), t('Uz austrumiem ar plusu. 0: rāda tikai magnētisko azimutu.', 'East is positive. 0: only the magnetic azimuth is shown.'))),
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
        const i = data.points.length && (course.rules.showNext && course.rules.mode === 'order' || course.rules.showVisited) ? pointOrder(map, course) : null;
        return { id: data.id, h: await model.digest(text), c: ['zoom', 'pan'], s: scaleNow(course, map), ...(i && { i }), ...(data.online && { m: data }) };
    }
    // Kartē punkti ir sakārtoti pēc vietas. Kurš ir kurš, uzzina, vienu reizi nosaucot tos pēc kārtas numura distancē.
    function pointOrder(map, course) {
        const ids = [...new Set(course.stops.map(s => s.pointId))], copy = model.copy(map); delete copy.snapshot.look;
        for (const p of copy.snapshot.points) p.name = String(ids.indexOf(p.id));
        const { data } = participantOf(copy, course, { route: false });
        return ids.map((id, k) => data.points.findIndex(p => p.name === String(k)));
    }

    // Uzdevuma mērogs: ko vadītājs norādījis distancei, citādi tas pats, ko RouteMap Studio rāda šai kartei (simulētam režģim tikai tā paša mērogs).
    // Izdotajā versijā mērogs ir ierakstīts uzdevumā, tāpēc vēlāka maiņa Studio to neskar.
    function studioScale(map, projectId) {
        const own = map?.snapshot, project = (() => { try { return maps.get(projectId); } catch { return null; } })();
        return own?.grid.simulation?.scale || project?.view?.taskScale || own?.printProfiles?.find(p => p.audience === 'participant' && p.extent.scale)?.extent.scale || 25000;
    }
    const scaleNow = (course, map) => map?.snapshot.grid.simulation?.scale || course.rules.mapScale || studioScale(map, course.map.projectId);

    // ---- Viena izdotā versija: starta kods, izvietotājs, rezultāti
    // Serveris atbild ar īsu kļūdas vārdu; vadītājam vajag zināt, kas noticis un ko darīt. QR, vairāki QR kodi un saite strādā bez servera.
    const noCode = error => ({
        'no-licence': t('Īso kodu izveido tikai ar derīgu licenci; pārbaudi to RouteMaster iestatījumos. Jau izdoto distanci vari dot ar QR kodu vai saiti.', 'A short code needs a valid licence; check it in the RouteMaster settings. You can give the issued course with the QR code or the link.'),
        busy: t('Serveris pašlaik ir aizņemts. Mēģini pēc minūtes vai izmanto QR kodu vai saiti.', 'The server is busy. Try again in a minute, or use the QR code or the link.')
    })[error] || t('Īso kodu neizdevās izveidot. Izmanto QR kodu vai saiti.', 'The short code could not be created. Use the QR code or the link.');
    async function startBox(issue) {
        // Jaunās iespējas un kartes saite ir tikai RoutePlay; pārējās distances vadītājs var dot jebkurā no abām lapām.
        const only = !!playUrl && (issue.task.v > 1 || !!issue.link?.url), play = only || !!playUrl && place === 'play', base = play ? playUrl : runUrl;
        const token = await routeGoKit.packObj(model.compactTask(issue.task)), url = base + '#go=1&task=' + token + (issue.link?.url ? '&map=' + mapLink.pack(issue.link) : ''), box = h('section', { class: 'card' }, h('h2', {}, t('Starta kods dalībniekiem', 'Start code for participants')));
        if (playUrl) box.append(only ? h('p', { class: 'muted', 'data-go': 'place-only' }, t('Distance atveras dalībnieka vidē RoutePlay.', 'The course opens in RoutePlay, the participant environment.'))
            : field(t('Kur dalībnieks izpilda distanci', 'Where the participant does the course'), select(place, [['go', t('RouteGo lapa', 'RouteGo page')], ['play', 'RoutePlay']], v => { place = v; draw(); }, { 'data-go': 'place' })));
        // Garāku saiti telefona kamera no ekrāna vairs droši nenolasa.
        const short = h('div', {}), fits = url.length <= 1800;
        if (fits) box.append(routeGoUI.qr(url, t('Starta QR kods', 'Start QR code')));
        else box.append(h('p', { class: 'notice warn' }, t('Distance ir par garu vienam QR kodam. Izveido īso starta kodu vai nosūti saiti.', 'The course is too long for one QR code. Create a short start code or send the link.')), h('details', { 'data-go': 'parts' }, h('summary', {}, t('Rādīt vairākos QR kodos (bez interneta)', 'Show as several QR codes (without internet)')), h('p', { class: 'muted' }, t('Dalībnieks tos skenē lapā, ko atver šī adrese: ', 'The participant scans them on the page at this address: ') + base), routeGoUI.movingQr(url, t('Starta QR kods', 'Start QR code'))));
        const code = button(t('Izveidot īso starta kodu', 'Create a short start code'), async () => {
            code.disabled = true;
            const done = await attempt(() => routeShortcode.remoteLink(url).catch(e => { throw Error(noCode(e.message)); })); code.disabled = false;
            if (done) { const address = base + '#code=' + done.value.code; short.replaceChildren(routeGoUI.qr(address, t('Īsais starta QR kods', 'Short start QR code')), h('p', { class: 'go-code' }, done.value.code), h('p', { class: 'muted' }, t('Vajag internetu, kamēr dalībnieks to atver. Derīgs līdz ', 'Needs internet while the participant opens it. Valid until ') + when(done.value.expires || Date.now() + 14 * 864e5))); }
        }, '', { disabled: !routeShortcode.url });
        if (!issue.inbox) box.append(h('p', { class: 'notice warn', 'data-go': 'no-inbox' }, t('Šajā versijā dalībnieks rezultātu nenosūta internetā, bet parāda ar QR kodu vai atsūta kā tekstu. Ja vajag nosūtīšanu, izdod jaunu versiju, kad ir internets un serveris atbild.', 'In this version the participant does not send the result online but shows it as a QR code or sends it as text. If you need sending, issue a new version when you are online and the server answers.')));
        box.append(h('div', { class: 'row go-actions' }, button(t('Kopēt saiti', 'Copy link'), async () => say(await routeGoUI.copyText(url) ? t('Saite nokopēta.', 'Link copied.') : t('Neizdevās nokopēt.', 'Could not copy.')), fits ? 'primary' : '', { 'data-go': 'copy', 'data-link': url }), code, link(t('Izmēģināt šajā ierīcē', 'Try on this device'), url, 'btn', { target: '_blank', rel: 'noopener' })), short);
        const { mp } = issue.task;
        const mapFile = async () => {
            const map = maps.version(issue.course.map.publishedMapId), { data } = participantOf(map, issue.course, { points: issue.course.rules.showPoints, names: issue.course.rules.showNames, route: issue.course.rules.showRoute && issue.course.rules.mode === 'order', grid: map.snapshot.participantView.grid });
            const image = await mapImage(map); if (!image || await model.digest(JSON.stringify(data)) !== mp.h) model.fail('no-map');
            return routeMapParticipant.packFile(data, image);
        };
        if (mp && !mp.m) box.append(h('p', { class: 'notice ' + (issue.link?.url ? 'ok' : 'warn') }, issue.link?.url ? t('Karti dalībnieks lejupielādē ar starta kodu no ', 'The participant downloads the map with the start code from ') + mapLink.host(issue.link.url) + '.' : t('Šai distancei karte ir atsevišķs fails. Nosūti to dalībniekiem kopā ar saiti.', 'The map of this course is a separate file. Send it to the participants together with the link.')), button(t('Lejupielādēt kartes failu', 'Download the map file'), () => attempt(async () => routeGoUI.download(await mapFile(), t('karte', 'map') + '-' + issue.number + '.routemap.json')), '', { 'data-go': 'mapfile' }), linkBox(issue, mapFile));
        return box;
    }
    // Kartes fails vadītāja paša krātuvē. Fails ir šifrēts; atslēga ir tikai starta kodā. Saiti pieņem tikai tad, ja fails no tās tiešām ir nolasāms un pareizs.
    function linkBox(issue, mapFile) {
        const input = h('input', { type: 'url', value: issue.link?.url || '', placeholder: 'https://', 'data-go': 'maplink', 'aria-label': t('Kopīgotā saite uz šifrēto failu', 'Shared link to the encrypted file') }), note = h('p', { class: 'muted', role: 'status', 'data-go': 'maplink-note' });
        const make = () => attempt(async () => {
            const key = issue.link?.key || mapLink.newKey(), blob = await mapLink.seal(await mapFile(), key);
            store.setLink(issue.id, { url: issue.link?.url || '', key }); issue.link = { url: issue.link?.url || '', key };
            routeGoUI.download(blob, t('karte', 'map') + '-' + issue.number + '.routemap.enc');
        });
        const check = button(t('Pārbaudīt un saglabāt saiti', 'Check and save the link'), async () => {
            if (!issue.link) { note.textContent = t('Vispirms lejupielādē šifrēto failu un ieliec to savā krātuvē.', 'First download the encrypted file and put it in your storage.'); return; }
            check.disabled = true; note.textContent = t('Pārbauda…', 'Checking…');
            try {
                const url = mapLink.safe(input.value).href, file = await mapLink.download({ url, key: issue.link.key }), { data } = await routeMapParticipant.openFile(file, issue.task.mp.id);
                if (await model.digest(JSON.stringify(data)) !== issue.task.mp.h) throw Object.assign(Error(), { code: 'link-damaged' });
                store.setLink(issue.id, { url, key: issue.link.key }); await draw(); say(t('Saite strādā un ir starta kodā.', 'The link works and is in the start code.'));
            } catch (e) { note.textContent = mapLink.explain(e, en()) || explain(e); }
            check.disabled = false;
        }, '', { 'data-go': 'maplink-check' });
        return h('details', { class: 'go-link', open: !!issue.link }, h('summary', {}, t('Nodot karti ar saiti', 'Hand over the map with a link')), h('ol', {}, h('li', {}, t('Lejupielādē šifrēto kartes failu. ', 'Download the encrypted map file. '), button(t('Šifrētais fails', 'Encrypted file'), make, 'sm', { 'data-go': 'maplink-file' })),
            h('li', {}, t('Ieliec to savā Google Drive vai citā krātuvē un kopīgo ar ikvienu, kam ir saite.', 'Put it in your Google Drive or another storage and share it with anyone who has the link.')), h('li', {}, t('Ielīmē saiti šeit.', 'Paste the link here.'))), h('div', { class: 'row go-actions' }, input, check, issue.link?.url && button(t('Noņemt saiti', 'Remove the link'), () => { store.setLink(issue.id, null); draw(); }, 'ghost')), note,
            h('p', { class: 'muted' }, t('Krātuve redz tikai šifrētu failu. Karti var atvērt ikviens, kam ir starta kods.', 'The storage sees only an encrypted file. Anyone with the start code can open the map.')));
    }
    async function placingBox(issue) {
        const box = h('section', { class: 'card' }, h('h2', {}, t('Izvietošana', 'Placing the signs'))), map = published(issue.course.map.publishedMapId), placed = store.results(issue.id).placed, ids = [...new Set(issue.course.stops.map(s => s.pointId))];
        box.append(h('p', { class: 'muted' }, t('Izvietots: ', 'Placed: ') + ids.filter(id => placed[id]).length + ' / ' + ids.length + '. ' + (ids.some(id => placed[id]?.got) ? t('Savākts: ', 'Collected: ') + ids.filter(id => placed[id]?.got).length + ' / ' + ids.length + '. ' : '') + t('Izvietotāja saitē ir visu punktu apraksti un tavas piezīmes, tāpēc nedod to dalībniekiem.', 'The placer link has every point description and your notes, so do not give it to participants.')));
        if (!map) { box.append(h('p', { class: 'muted' }, model.explain({ code: 'no-map' }, en()))); return box; }
        let mp = null;
        try { const { data, text } = participantOf(map, issue.course, { route: false }); if (data.online) mp = { id: data.id, h: await model.digest(text), m: data }; } catch { }
        const url = runUrl + '#go=1&place=' + await routeGoKit.packObj(await model.buildPlacing({ issue, snapshot: map.snapshot, map: mp })), show = h('div', {});
        box.append(h('div', { class: 'row go-actions' }, button(t('Kopēt izvietotāja saiti', 'Copy the placer link'), async () => say(await routeGoUI.copyText(url) ? t('Saite nokopēta.', 'Link copied.') : t('Neizdevās nokopēt.', 'Could not copy.')), '', { 'data-go': 'placer', 'data-link': url }),
            url.length <= 1800 && button(t('Rādīt izvietotāja QR', 'Show the placer QR'), () => show.replaceChildren(routeGoUI.qr(url, t('Izvietotāja QR kods', 'Placer QR code')))), link(t('Drukāt KP zīmes', 'Print the control signs'), '#' + issue.course.id + '/signs')), show);
        return box;
    }
    const statusChip = s => chip(words(model.STATUS[s.status]), s.status === 'ok' ? 'ok' : 'warn');
    const entriesOf = issue => store.results(issue.id).results.map(r => ({ id: r.id, issue, course: issue.course, r, result: r.result, s: model.score(issue.course, r.result) }));
    const FROZEN = x => x.issue.context && [x.issue.context.activity, x.issue.context.group, x.issue.id, x.r.id, x.r.revision].join(':');
    const approved = x => x.issue.context ? !!master().final?.[FROZEN(x)] : null;
    // Praktisko uzdevumu punkti stāv atsevišķi no KP punktiem.
    function tasksOf({ course, r }) {
        const list = !demo ? [] : course.stops.filter(x => x.action).map(stop => ({ stop, mine: (r.result.actions || []).filter(a => a.stopId === stop.stopId), g: routeActionAnswers.grade((r.result.actions || []).filter(a => a.stopId === stop.stopId), r.review?.[stop.stopId]) }));
        return list.length ? { list, points: list.reduce((n, x) => n + x.g.points, 0), max: list.reduce((n, x) => n + (demo.find(x.stop.action.id, x.stop.action.revision)?.points || 0), 0), wait: list.filter(x => x.g.state === 'review').length } : null;
    }
    const pointName = (x, stopId) => { const stop = x.course.stops.find(y => y.stopId === stopId); return stop && x.issue.points[stop.pointId]?.name || '?'; };
    function resultsBox(issue, open) {
        const rows = analysis.rank(issue.course, entriesOf(issue)), picked = rows.find(x => x.r.id === open);
        return h('section', { class: 'card', id: 'results' }, h('h2', {}, t('Rezultāti', 'Results') + ' (' + rows.length + ')'),
            !rows.length && h('p', { class: 'muted' }, t('Vēl nav neviena rezultāta. Dalībnieka kodu skenē RouteMaster lapā «Iesniegumi».', 'No results yet. Scan the participant’s code in RouteMaster under “Submissions”.')), !rows.length && link(t('Saņemt rezultātu', 'Receive a result'), '../#inbox', 'btn'),
            rows.length > 0 && [board(rows), tools(rows, issue.course.name + ' ' + issue.number)], picked && detail(issue, picked), rows.length > 1 && compare(rows));
    }
    function board(rows, groups = false) {
        const calm = rows.some(x => x.s.neutralSec), acts = rows.some(x => tasksOf(x));
        return h('div', { class: 'go-scroll go-board' }, h('table', {}, h('thead', {}, h('tr', {}, ['#', t('Dalībnieks', 'Participant'), groups && t('Grupa', 'Group'), 'KP', t('Punkti', 'Points'), acts && t('Uzdevumi', 'Tasks'), calm ? t('Neto laiks', 'Net time') : t('Laiks', 'Time'), calm && t('Kopējais laiks', 'Gross time'), t('Statuss', 'Status'), ''].filter(x => x !== false).map(x => h('th', {}, x)))),
            h('tbody', {}, rows.map(x => { const { r, s } = x, a = tasksOf(x), who = r.result.name || r.result.pid; return h('tr', { 'data-result': r.id }, h('td', {}, x.place === null ? '–' : String(x.place)), h('td', {}, h('b', {}, named ? who : r.result.pid), named && h('small', { class: 'muted' }, ' ' + r.result.pid)), groups && h('td', { class: 'go-wrap' }, groupName(x.issue.context)), h('td', {}, s.visited + '/' + s.controls), h('td', {}, s.total + '/' + s.max), acts && h('td', {}, a ? a.points + '/' + a.max : '–'), h('td', {}, model.time(s.elapsedSec)), calm && h('td', {}, model.time(s.grossSec)),
                h('td', {}, statusChip(s), (s.suspicious > 0 || r.other.length > 0) && chip(t('Pārbaudi', 'Check'), 'bad'), a?.wait > 0 && chip(t('Jāvērtē uzdevums', 'Task to assess'), 'warn')), h('td', { class: 'go-noprint' }, link(t('Skatīt', 'View'), '#issue/' + x.issue.id + '/' + r.id, 'btn sm'))); }))));
    }
    // CSV un druka. Vietas nevienam nenosūta automātiski: vadītājs pats izlemj, ko drukāt vai kopīgot, un vai tur ir vārdi.
    function tools(rows, title) {
        const save = () => {
            const first = rows[0], same = x => signature(x.course) === signature(first.course), at = new Intl.DateTimeFormat(en() ? 'en-GB' : 'lv-LV', { dateStyle: 'short', timeStyle: 'medium' });
            const table = analysis.table(first.course, rows, { t, moment: ms => at.format(ms), name: id => pointName(first, id), names: named, same, group: x => groupName(x.issue.context), approved, actions: tasksOf });
            routeGoUI.download(new Blob([analysis.csv(table)], { type: 'text/csv;charset=utf-8' }), title.replace(/[^\p{L}\p{N}]+/gu, '-') + '.csv');
        };
        return h('div', { class: 'row go-actions go-noprint' }, h('label', { class: 'go-check' }, h('input', { type: 'checkbox', checked: named, onchange: e => { named = e.target.checked; draw(); }, 'data-go': 'named' }), t('Rādīt vārdus', 'Show names')), h('div', { class: 'spacer' }), button(t('Drukāt rezultātus', 'Print the results'), () => { document.body.classList.add('go-print-results'); addEventListener('afterprint', () => document.body.classList.remove('go-print-results'), { once: true }); print(); }, '', { 'data-go': 'print-results' }), button(t('Lejupielādēt CSV', 'Download CSV'), save, '', { 'data-go': 'csv' }));
    }
    // Posmus salīdzina tikai rezultātiem, kuriem distancē ir tās pašas pieturas un tas pats neitrālais laiks.
    const signature = course => JSON.stringify(course.stops.map(s => [s.stopId, s.pointId, s.neutralMin]));
    function compare(rows) {
        const first = rows[0], fits = rows.filter(x => signature(x.course) === signature(first.course)), all = analysis.legs(first.course, fits), shared = all.filter(x => x.count > 1), alone = all.length - shared.length, free = first.course.rules.mode !== 'order';
        if (fits.length < 2) return null;
        return h('section', { class: 'go-legs', 'data-go': 'legs' }, h('h3', {}, t('Posmu salīdzinājums', 'Leg comparison')), h('p', { class: 'muted' }, t('Laiks starp divām atzīmēm bez neitrālā laika. ', 'Time between two marks without neutral time. ') + (free ? t('Secība bija brīva, tāpēc salīdzināti tikai tie posmi, ko tieši tāpat veica vismaz divi.', 'The order was free, so only legs that at least two did in exactly the same way are compared.') : '')),
            shared.length ? h('div', { class: 'go-scroll' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, t('Dalībnieks', 'Participant')), shared.map(x => h('th', {}, pointName(first, x.from) + ' → ' + pointName(first, x.to), x.calm && h('small', { class: 'muted' }, t(' ar neitrālo laiku', ' with neutral time')))))), h('tbody', {}, fits.map(x => h('tr', {}, h('td', {}, named ? x.r.result.name || x.r.result.pid : x.r.result.pid), shared.map(l => { const v = l.times[x.id]; return h('td', { class: v !== undefined && v === l.best ? 'go-best' : '' }, v === undefined ? '–' : model.time(v), l.best !== null && v > l.best && h('small', { class: 'muted' }, ' +' + model.time(v - l.best))); })))))) : h('p', {}, t('Nav neviena posma, ko būtu veikuši vismaz divi dalībnieki.', 'No leg was done by at least two participants.')),
            alone > 0 && h('p', { class: 'muted' }, t('Posmi, ko veica tikai viens un kas nav salīdzināmi: ', 'Legs done by only one participant, not comparable: ') + alone + '.'), rows.length > fits.length && h('p', { class: 'muted' }, t('Rezultāti no versijām ar citām pieturām te nav salīdzināti: ', 'Results from versions with other stops are not compared here: ') + (rows.length - fits.length) + '.'));
    }
    // Visas distances rezultāti pa versijām un grupām.
    function courseResults(c, version) {
        const issues = store.issues(c.id), groups = [...new Map(issues.map(x => [x.context ? x.context.activity + '/' + x.context.group : '-', groupName(x.context)]))], use = issues.filter(x => (!version || x.id === version) && (!only || only === (x.context ? x.context.activity + '/' + x.context.group : '-')));
        const rows = analysis.rank(c, use.flatMap(entriesOf));
        return [...head(c, 'results'), h('section', { class: 'card go-noprint' }, h('div', { class: 'go-form two' }, field(t('Distance', 'Course'), select(c.id, store.courses().filter(e => e.value && store.issues(e.id).length || e.id === c.id).map(e => [e.id, e.value.name]), v => go(v + '/results'), { 'data-go': 'filter-course' })),
            field(t('Grupa', 'Group'), select(only, [['', t('Visas grupas', 'All groups')], ...groups], v => { only = v; draw(); }, { 'data-go': 'filter-group' })), field(t('Izdotā versija', 'Issued version'), select(version || '', [['', t('Visas versijas', 'All versions')], ...issues.map(x => [x.id, x.number + '. · ' + groupName(x.context)])], v => go(c.id + '/results' + (v ? '/' + v : '')), { 'data-go': 'filter-version' })))),
            h('section', { class: 'card', id: 'results' }, h('h2', {}, t('Rezultāti', 'Results') + ' (' + rows.length + ')'), rows.length ? [board(rows, true), tools(rows, c.name), rows.length > 1 && compare(rows)] : h('p', { class: 'muted' }, t('Šai izvēlei rezultātu vēl nav.', 'No results for this choice yet.')))];
    }
    function detail(issue, { r, s }) {
        const STATE = { ok: [t('Ieskaitīts', 'Counted'), 'ok'], order: [t('Nepareizā secībā', 'Wrong order'), 'warn'], unproven: [t('Kods nesakrīt', 'Code does not match'), 'bad'], missing: [t('Nav apmeklēts', 'Not visited'), ''] };
        const EVENT = { order: t('nepareiza secība', 'wrong order'), duplicate: t('atkārtota atzīme', 'repeated mark'), retired: t('beidza agrāk', 'stopped early'), unknown: t('svešs kods', 'unknown code'), clock: t('telefona pulkstenis pagriezts atpakaļ', 'the phone clock was set back'), time: t('laiks salīdzināts ar serveri', 'time compared with the server') }, points = [...new Set(issue.course.stops.map(x => x.pointId))];
        const list = analysis.splits(issue.course, r.result, s), late = new Set(s.rows.filter(x => x.tardy).map(x => x.stop.stopId)), free = issue.course.rules.mode !== 'order';
        const legOf = id => { const i = list.findIndex(x => x.stopId === id), x = list[i]; return i < 1 ? '–' : [model.time(x.leg - x.neutral), x.neutral > 0 && h('small', { class: 'muted' }, ' + ' + model.time(x.neutral) + t(' neitrāls', ' neutral')), free && h('small', { class: 'muted' }, t(' no ', ' from ') + pointName({ course: issue.course, issue }, list[i - 1].stopId))]; };
        return h('div', { class: 'go-detail', id: 'detail' }, h('h3', {}, r.result.name || r.result.pid), r.result.members.length > 0 && h('p', {}, t('Komanda: ', 'Team: ') + r.result.members.join(', ')),
            r.other.length > 0 && h('p', { class: 'notice bad' }, t('Par šo mēģinājumu saņemts arī cits rezultāts ar atšķirīgu saturu. Vērtē pirmo; pārrunā to ar dalībnieku.', 'Another result with different content was received for this attempt. The first one is scored; discuss it with the participant.')),
            h('p', {}, t('Punkti: ', 'Points: ') + [s.raw, s.late > 0 && '− ' + s.late + t(' par kavējumu ', ' for being late ') + '(' + s.overMin + ' min)', s.missed * issue.course.rules.missPenalty > 0 && '− ' + s.missed * issue.course.rules.missPenalty + t(' par neapmeklētiem KP', ' for missed controls'), s.swaps * issue.course.rules.orderPenalty > 0 && '− ' + s.swaps * issue.course.rules.orderPenalty + t(' par secību', ' for the order'), s.tardy * issue.course.rules.latePenalty > 0 && '− ' + s.tardy * issue.course.rules.latePenalty + t(' par KP pēc termiņa', ' for controls after the deadline')].filter(x => x !== false).join(' ') + ' = ' + s.total + ' / ' + s.max),
            h('p', { 'data-go': 'times' }, t('Starts: ', 'Start: ') + when(r.result.started) + '. ' + t('Kopējais laiks: ', 'Gross time: ') + model.time(s.grossSec) + (s.neutralSec ? t(', neitrālais: ', ', neutral: ') + model.time(s.neutralSec) : '') + t(', neto: ', ', net: ') + model.time(s.elapsedSec) + '.'),
            h('p', { class: 'notice ' + (s.time.shifted || s.time.back ? 'bad' : s.time.checked ? 'ok' : 'warn'), 'data-go': 'timecheck' }, s.time.shifted ? t('Distances laikā telefona pulkstenis pārbīdījies par ', 'During the course the phone clock shifted by ') + model.time(Math.abs(s.time.shifted)) + t('. Laiku pārrunā ar dalībnieku.', '. Discuss the time with the participant.') : s.time.back ? t('Distances laikā telefona pulkstenis pagriezts atpakaļ, tāpēc laiks var būt īsāks par īsto. Laiku pārrunā ar dalībnieku.', 'During the course the phone clock was set back, so the time may be shorter than it was. Discuss the time with the participant.') : s.time.checked ? t('Laiks starta un finiša tuvumā salīdzināts ar serveri un sakrīt.', 'The time was compared with the server near the start and the finish and matches.') : t('Laiks nav pārbaudīts ar serveri. To zina tikai dalībnieka telefons.', 'The time was not checked with the server. Only the participant’s phone knows it.')),
            h('div', { class: 'go-scroll' }, h('table', {}, h('thead', {}, h('tr', {}, ['KP', t('Laiks', 'Time'), t('Posms', 'Leg'), t('Kā atzīmēts', 'Marked by'), t('Vērtējums', 'Check')].map(x => h('th', {}, x)))), h('tbody', {}, s.rows.map(({ stop, visit, state }) => h('tr', {}, h('td', {}, issue.points[stop.pointId].name), h('td', {}, visit ? model.time(visit.elapsedSec) : '–'), h('td', {}, legOf(stop.stopId)),
                h('td', {}, visit ? words(model.METHOD[visit.method]) + (visit.method === 'gps' ? ' · ' + visit.distanceM + ' m (±' + visit.accuracyM + ' m)' + (visit.auto ? t(' · automātiski', ' · automatic') : '') : '') : '–'), h('td', {}, chip(...STATE[state]), late.has(stop.stopId) && chip(t('Pēc termiņa', 'After the deadline'), 'warn'))))))),
            taskList(issue, r), r.result.events.length > 0 && h('details', {}, h('summary', {}, t('Notikumi', 'Events') + ' (' + r.result.events.length + ')'), h('ul', {}, r.result.events.map(e => h('li', {}, model.time(e.t) + ' · ' + (EVENT[e.k] || e.k) + (e.k === 'time' ? ' (' + (e.d > 0 ? '+' : '') + e.d + ' s)' : '') + (e.p >= 0 && points[e.p] ? ' · ' + issue.points[points[e.p]].name : ''))))),
            h('p', { class: 'muted' }, t('Laiku un GPS vietu paziņo dalībnieka telefons. QR un rakstīto kodu pārbauda pret šīs distances zīmēm.', 'Time and GPS position are reported by the participant’s phone. QR and typed codes are checked against the signs of this course.')));
    }
    function taskList(issue, r) {
        const all = tasksOf({ course: issue.course, r }); if (!all) return null;
        const STATE = { ok: [t('Pareizi', 'Correct'), 'ok'], wrong: [t('Nepareizi', 'Wrong'), 'bad'], review: [t('Jāvērtē', 'To assess'), 'warn'], done: [t('Dalībnieks apstiprināja', 'Confirmed by the participant'), 'ok'], open: [t('Nav izpildīts', 'Not done'), ''], skipped: [t('Izlaists', 'Skipped'), ''], unknown: [t('Uzdevums nav atrasts', 'Task not found'), 'bad'] };
        return h('div', { 'data-go': 'tasks' }, h('h4', {}, t('Praktiskie uzdevumi: ', 'Practical tasks: ') + all.points + ' / ' + all.max), h('ul', { class: 'go-rows' }, all.list.map(({ stop, mine, g }) => {
            const byHand = g.task && ['text', 'inspect'].includes(g.task.type) && g.last?.status === 'answered', given = r.review?.[stop.stopId], input = byHand && h('input', { type: 'number', min: 0, max: g.max, value: given ?? '', 'aria-label': t('Punkti par uzdevumu ', 'Points for the task ') + words(g.task.title), 'data-review': stop.stopId });
            return h('li', {}, h('div', {}, h('b', {}, issue.points[stop.pointId].name), ' · ' + (g.task ? words(g.task.title) : stop.action.id), g.last?.answer && h('div', {}, t('Atbilde: ', 'Answer: ') + (g.task ? routeActionAnswers.show(g.task, g.last.answer, en()) : g.last.answer)), g.last?.startedSec !== undefined && h('div', { class: 'muted' }, t('Izpildes laiks ', 'Time spent ') + model.time(g.last.elapsedSec - g.last.startedSec) + (g.late ? t(', ilgāk par atļauto', ', longer than allowed') : '') + (mine.length > 1 ? t(', mēģinājumi: ', ', attempts: ') + mine.length : ''))),
                chip(...STATE[g.state]), h('span', {}, g.points + ' / ' + g.max), input, byHand && button(t('Saglabāt vērtējumu', 'Save the assessment'), () => { const n = Math.round(+input.value); if (input.value === '' || !(n >= 0 && n <= g.max)) return say(t('Derīgi ir punkti no 0 līdz ', 'Enter points from 0 to ') + g.max + '.', true); store.review(issue.id, r.id, stop.stopId, n); draw(); }, 'sm', { 'data-review-save': stop.stopId }));
        })), h('p', { class: 'muted' }, t('Uzdevumu punktus KP punktiem nepieskaita.', 'Task points are not added to the control points.')));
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
            else { const c = store.course(id); body = rest[0] === 'signs' ? signs(c) : rest[0] === 'issue' ? issuing(c) : rest[0] === 'results' ? courseResults(c, rest[1]) : edit(c); }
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
