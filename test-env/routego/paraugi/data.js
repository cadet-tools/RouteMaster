// RouteGo testa vides paraugi (docs/ROUTEGO-STATUS.md, 11. sadaļa). Tikai testa adresē; RouteGo pašā to nav.
// Paraugus veido ar tām pašām RouteMap un RouteGo funkcijām, ko lieto vadītājs, tāpēc tie ir īsti ieraksti, kurus var mainīt un izdot no jauna.
const routeGoDemo = (() => {
    const KEY = 'routego-tests:demo', ACTIVITY = 'demo-activity', GROUPS = [['demo-group-1', '1. grupa (paraugs)'], ['demo-group-2', '2. grupa (paraugs)']];
    const PARK = { lat: 56.9365, lng: 24.0835 }, model = routeGoModel;
    // Metri uz austrumiem un ziemeļiem no vidus. Blakus punkti ir tālāk par diviem GPS rādiusiem, viss ietilpst 125 m.
    const PLACES = { S: [0, 0, 'Starta vieta'], 31: [70, 40, 'Celiņu krustojums'], 32: [120, -20, 'Koku grupa'], 33: [60, -90, 'Pauguriņš'], 34: [-50, -70, 'Soliņš'], 35: [-90, 30, 'Krūmu stūris'], F: [-40, 65, 'Finiša vieta'] };
    const COURSES = [
        { kind: 'qr', name: '1. Noteikta secība ar QR', group: 0, stops: 'S 31 32 33 F', shows: 'Pamata distance: secība, QR un rakstītie kodi, darbs bez interneta.',
            rules: { map: 'digital', durationMin: 30 }, note: 'Paraugs. Punkti jāatrod pēc kārtas.' },
        { kind: 'gps', name: '2. GPS dabā', group: 0, stops: 'S 31 32 F', shows: 'Atzīmes ar GPS: 30 m attālums, 15 m precizitāte, vieta kartē.',
            rules: { check: 'gps', map: 'digital', durationMin: 30, showPosition: true }, note: 'Paraugs. Poga parādās tikai pie punkta; nospiediet to paši.' },
        { kind: 'auto', name: '2A. GPS automātiski', group: 0, stops: 'S 31 32 F', shows: 'KP atzīme pievienojas pati pēc dažām sekundēm pie punkta. Startu un finišu apstiprina dalībnieks.',
            rules: { check: 'gps', autoGps: true, map: 'digital', durationMin: 30, showPosition: true }, note: 'Paraugs. Pie punkta uzgaidiet dažas sekundes ar ieslēgtu ekrānu.' },
        { kind: 'free', name: '3. Brīva secība, QR vai GPS', group: 0, stops: 'S 34 35 31 F', shows: 'Visi punkti jebkurā secībā, atzīmējas ar to, kas ērtāk.',
            rules: { mode: 'free', check: 'any', map: 'digital', durationMin: 30, showPosition: true }, note: 'Paraugs.' },
        { kind: 'score', name: '4. Rogainings komandai', group: 1, stops: 'S 31 32 33 34 35 F', shows: 'Punktu vērtības, obligāts KP 33, atļautais laiks, vietas. Te jau ir seši izdomāti rezultāti.',
            rules: { mode: 'score', who: 'team', check: 'any', map: 'digital', durationMin: 15, limitMin: 20, penalty: 5, dqMin: 10, showPosition: true }, points: { 31: 10, 32: 20, 33: 30, 34: 20, 35: 10 }, must: ['33'], note: 'Paraugs. Obligāts ir 33.' },
        { kind: 'time', name: '5. Laiks, sodi un diskvalifikācija', group: 0, stops: 'S 31 32 F', shows: 'Laiks ir 1 minūte. Sods: 1 punkts par kavējuma minūti, 2 par neapmeklētu KP, 1 par nepareizu secību; pēc 5 minūtēm diskvalificē.',
            rules: { map: 'digital', durationMin: 1, penalty: 1, missPenalty: 2, wrongOrder: 'penalty', orderPenalty: 1, dqMin: 5 }, points: { 31: 5, 32: 5 }, note: 'Paraugs ar tīšām īsu laiku.' },
        { kind: 'calm', name: '5A. Neitrālais laiks un KP termiņš', group: 0, stops: 'S 31 32 F', shows: 'Pēc 31 pulkstenis stāv līdz nākamajai atzīmei, bet ne ilgāk par 5 minūtēm. 32 jāatzīmē 3 minūtēs; vēlāk ieskaita ar 1 punkta sodu.',
            rules: { map: 'digital', durationMin: 30 }, points: { 31: 5, 32: 5 }, neutral: { 31: 5 }, by: { 32: 3 }, note: 'Paraugs. Pie 31 ir pārtraukums.' },
        { kind: 'file', name: '6. Karte no attēla, bez interneta', group: 1, stops: 'S 34 35 F', image: true, shows: 'Kartes fails paliek telefonā un strādā lidmašīnas režīmā. Četri instrumenti mērogā 1 : 5000; koordinātu noteicēja mērogu izvēlas dalībnieks.',
            rules: { check: 'any', map: 'digital', durationMin: 30, showPosition: true, tools: ['compass', 'coordinateScale', 'ruler', 'protractor'], reader: 'list:5000,10000,25000' }, note: 'Paraugs. Kartes zīmējums ir izdomāts.' }
    ];
    // `box` ir krātuve, kurā raksta: sagatavošanas laikā atmiņa (`routeGoStore.atomic`), citādi pati pārlūka krātuve.
    let box = localStorage;
    const live = { get length() { return box.length; }, key: i => box.key(i), getItem: k => box.getItem(k), setItem: (k, v) => box.setItem(k, v), removeItem: k => box.removeItem(k) };
    const store = routeGoStore.create(live), maps = routeMapStore.create({ storage: live });
    const read = () => { try { const x = JSON.parse(live.getItem(KEY)); return x && Array.isArray(x.sets) ? x : { sets: [], checks: {} }; } catch { return { sets: [], checks: {} }; } };
    const write = value => live.setItem(KEY, JSON.stringify(value));
    const place = (center, [east, north]) => ({ lat: +(center.lat + north / 111320).toFixed(7), lng: +(center.lng + east / (111320 * Math.cos(center.lat * Math.PI / 180))).toFixed(7) });
    const runUrl = new URL('../run/', location.href).href.split(/[?#]/)[0];

    // Aktivitāti un grupas pieliek esošajiem datiem, neko nemainot.
    function activity() {
        const key = 'route-suite:v1:master', m = JSON.parse(live.getItem(key) || 'null') || { version: 1, activities: [], groups: [], people: [], final: {} };
        for (const [id, name] of GROUPS) if (!m.groups.some(g => g.id === id)) m.groups.push({ id, name });
        if (!m.activities.some(a => a.id === ACTIVITY)) m.activities.push({ id: ACTIVITY, name: 'RouteGo paraugi', groups: GROUPS.map(g => g[0]), tool: 'RouteCards', finalApproval: true, created: Date.now() });
        live.setItem(key, JSON.stringify(m));
    }
    // Izdomāta karte 1000 × 800 m; 1 pikselis ir 1 metrs.
    function drawing() {
        const c = document.createElement('canvas'); c.width = 1000; c.height = 800;
        const x = c.getContext('2d'), line = (color, width, dash, points) => { x.strokeStyle = color; x.lineWidth = width; x.setLineDash(dash); x.beginPath(); points.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); x.setLineDash([]); };
        x.fillStyle = '#fbf6e3'; x.fillRect(0, 0, 1000, 800);
        x.fillStyle = '#cfe3c1'; for (const [a, b, r, s] of [[240, 180, 210, 130], [780, 560, 190, 170], [420, 660, 160, 90], [860, 160, 120, 90]]) { x.beginPath(); x.ellipse(a, b, r, s, .4, 0, 7); x.fill(); }
        x.fillStyle = '#9cc9e6'; x.beginPath(); x.ellipse(140, 600, 90, 50, -.3, 0, 7); x.fill();
        x.strokeStyle = '#c08a50'; x.lineWidth = 1.5; for (let r = 20; r < 120; r += 22) { x.beginPath(); x.ellipse(560, 490, r * 1.4, r, .2, 0, 7); x.stroke(); }
        line('#6b5b45', 5, [], [[0, 430], [280, 410], [500, 400], [570, 360], [760, 330], [1000, 300]]); line('#333', 2.5, [14, 8], [[500, 400], [450, 470], [330, 560], [300, 800]]); line('#333', 2.5, [14, 8], [[500, 400], [410, 370], [460, 335], [430, 160], [520, 0]]); line('#333', 2.5, [14, 8], [[570, 360], [620, 420], [560, 490], [640, 800]]);
        x.fillStyle = '#7a4a2a'; x.font = '700 22px sans-serif'; x.fillText('PARAUGS · izdomāta karte', 660, 30);
        return new Promise(done => c.toBlob(done, 'image/png'));
    }
    const rights = { display: 'unknown', print: 'unknown', export: 'unknown' };
    async function map(stamp, center, picture) {
        const now = new Date().toISOString(), courses = COURSES.filter(c => !!c.image === picture);
        let source = { kind: 'online', layerId: 'osm', georef: 'georeferenced', rights: { ...rights, attribution: '© OpenStreetMap contributors' } };
        if (picture) {
            const blob = await drawing(), { sha256, assetId } = await routeMapAssets.identify(blob); await routeMapAssets.put(assetId, blob);
            const mid = mapEngine.toGrid(center, 'lks92'), at = (x, y) => ({ x, y, e: +(mid.e - 500 + x).toFixed(2), n: +(mid.n + 400 - y).toFixed(2) });
            source = { kind: 'image', assetId, sha256, fileName: 'paraugs.png', page: null, widthPx: 1000, heightPx: 800, georef: 'calibrated', rights: { ...rights, attribution: 'RouteGo paraugs' }, calibration: { grid: 'lks92', pairs: [at(0, 0), at(1000, 0), at(1000, 800), at(0, 800)], checks: [], residualM: 0 } };
        }
        const p = routeMapModel.blankProject({ id: 'demo-map-' + (picture ? 'file' : 'net') + '-' + stamp, name: picture ? 'Paraugs: karte no attēla' : 'Paraugs: karte ar GPS vietām', source, now });
        if (picture) { p.grid = { type: 'lks92', stepM: 100 }; p.view = { ...p.view, taskScale: 5000 }; }
        const used = new Set(courses.flatMap(c => c.stops.split(' ')));
        p.points = Object.entries(PLACES).filter(([name]) => used.has(name)).map(([name, spot]) => ({ id: 'p' + name, name, role: name === 'S' ? 'start' : name === 'F' ? 'finish' : 'control', symbol: name === 'S' ? 'triangle' : name === 'F' ? 'double' : 'circle', legend: spot[2], code: '', notes: 'Izdomāta vieta',
            pos: picture ? { space: 'image', x: 500 + spot[0], y: 400 - spot[1] } : { space: 'wgs84', ...place(center, spot) } }));
        p.routes = courses.map(c => ({ id: 'rt-' + c.kind, name: c.name, pointIds: c.stops.split(' ').map(n => 'p' + n) }));
        live.setItem('route-suite:v1:map:' + p.id, JSON.stringify(routeMapModel.validateProject(p)));
        return maps.publish(p.id);
    }
    // Tas pats, ko dara poga «Izdot jaunu versiju» (apps/go/leader.js, `issuing` un `taskMap`).
    async function issue(course, version, group, inbox) {
        const snapshot = version.snapshot, r = course.rules;
        const places = Object.fromEntries(snapshot.points.filter(p => course.stops.some(s => s.pointId === p.id)).map(p => [p.id, mapEngine.placeToLatLng(snapshot, p.pos)]));
        const { data, text } = routeMapParticipant.from(model.courseMap(version, course), { show: { points: r.showPoints, names: r.showNames, route: r.showRoute && r.mode === 'order', grid: snapshot.participantView.grid }, routeId: 'go' });
        return store.newIssue(course.id, { snapshot, context: { activity: ACTIVITY, group: GROUPS[group][0] }, inbox, places: model.usesGps(course) ? places : null, map: { id: data.id, h: await model.digest(text), c: ['zoom', 'pan'], s: maps.get(version.projectId).view?.taskScale || 25000, ...(data.online && { m: data }) } });
    }
    // Izdomāti rezultāti rogainingam, izgājuši cauri tai pašai atzīmju un vērtēšanas loģikai. Laiki minūtēs.
    async function results(item) {
        const { task, course } = item, index = name => { const at = course.stops.findIndex(s => s.pointId === 'p' + name); return task.s[at][1]; };
        const teams = [['Paraugs Lūši', '31 32 33 34 35', 14], ['Paraugs Bebri', '33 32 31 34', 22], ['Paraugs Stirnas', '31 32 34', 17], ['Paraugs Vāveres', '31 32 33 34 35', 41], ['Paraugs Caunas', '33 34 35', 12, 'nepareizs kods'], ['Paraugs Zaķi', '31 33', 9, 'izstājās']];
        for (const [i, [name, stops, minutes, odd]] of teams.entries()) {
            const start = Date.now() - (90 - i * 5) * 60000, list = stops.split(' '), run = model.newRun(task, { name, members: ['Pirmais Dalībnieks', 'Otrais Dalībnieks'] }, start), secret = n => course.secrets['p' + n].token;
            model.mark(task, run, index('S'), { method: 'button', now: start });
            list.forEach((n, k) => model.mark(task, run, index(n), { method: 'qr', proof: odd === 'nepareizs kods' && k === 1 ? 'ABCDEFGHJKLMNP' : secret(n), now: start + minutes * 60000 * (k + 1) / (list.length + 1) }));
            const end = start + minutes * 60000;
            if (odd === 'izstājās') model.stop(task, run, end, true); else model.mark(task, run, index('F'), { method: 'qr', proof: secret('F'), now: end, confirmed: true });
            await store.accept(item.id, model.resultOf(task, run, end));
        }
    }
    /** Viss komplekts vai nekas: ja vietas nepietiek vai lapu aizver, iepriekšējie paraugi paliek neskarti. */
    const prepare = (center, label) => routeGoStore.atomic(localStorage, async view => { box = view; try { return await build(center, label); } finally { box = localStorage; } });
    async function build(center, label) {
        const stamp = Date.now().toString(36), state = read(), set = { id: stamp, at: Date.now(), label, center, courses: [] };
        activity();
        const versions = [await map(stamp, center, false), await map(stamp, center, true)], inbox = await routeInbox.ensure().catch(() => null);
        for (const c of COURSES) {
            const version = versions[+!!c.image], course = model.newCourse({ id: 'demo-' + c.kind + '-' + stamp, name: c.name, published: version, routeId: 'rt-' + c.kind, now: new Date(Date.now() - COURSES.indexOf(c) * 1000).toISOString(), rules: c.rules });
            course.note = c.note;
            for (const s of course.stops) { const n = s.pointId.slice(1); if (c.points?.[n]) s.points = c.points[n]; s.must = !!c.must?.includes(n); s.neutralMin = c.neutral?.[n] || 0; s.byMin = c.by?.[n] || 0; }
            store.add(course);
            const item = await issue(store.course(course.id), version, c.group, inbox?.id || null);
            if (c.kind === 'score') await results(item);
            set.courses.push({ kind: c.kind, course: course.id, issue: item.id });
        }
        // Iepriekšējais komplekts paliek arhīvā ar visiem rezultātiem.
        for (const old of state.sets) for (const x of old.courses) try { store.setStatus(x.course, 'archived'); } catch { }
        state.sets.push(set); write(state);
        return set;
    }
    // Izņem tikai paraugu ierakstus; vadītāja paša distances, kartes un grupas paliek.
    function clear() {
        const state = read(), at = state.sets.map(s => s.id);
        const mine = key => at.some(id => key.endsWith('-' + id)) && /^route-suite:v1:(go-course|map):demo-/.test(key), keys = Object.keys(localStorage);
        for (const k of keys) {
            const [, , kind] = k.split(':'), value = /^route-suite:v1:(go-issue|map-pub):/.test(k) ? JSON.parse(localStorage.getItem(k)) : null;
            if (kind === 'go-issue' && value.course.id.startsWith('demo-')) { localStorage.removeItem(k); localStorage.removeItem('route-suite:v1:go-results:' + value.id); }
            if (kind === 'map-pub' && value.projectId.startsWith('demo-map-') || mine(k)) localStorage.removeItem(k);
        }
        const key = 'route-suite:v1:master', m = JSON.parse(localStorage.getItem(key) || 'null');
        if (m && !store.forActivity(ACTIVITY).length) {
            m.activities = m.activities.filter(a => a.id !== ACTIVITY); m.groups = m.groups.filter(g => !GROUPS.some(x => x[0] === g.id) || m.activities.some(a => a.groups.includes(g.id)));
            for (const k of Object.keys(m.final || {})) if (k.startsWith(ACTIVITY + ':')) delete m.final[k];
            localStorage.setItem(key, JSON.stringify(m));
        }
        write({ sets: [], checks: state.checks });
    }
    const startUrl = async item => runUrl + '#go=1&task=' + await routeGoKit.packObj(model.compactTask(item.task));
    return { PARK, COURSES, ACTIVITY, GROUPS, store, read, write, prepare, clear, startUrl, runUrl };
})();
