// RoutePlay paraugi: gatavas distances izmēģinājumam (docs/ROUTEPLAY-STATUS.md). Tikai būvē ar ROUTE_PLAY_DEMO=1; parastā būvē to nav.
// Ierakstus veido ar tām pašām RouteMap un RouteGo funkcijām, ko lieto vadītājs. Karte, vietas un vārdi ir izdomāti.
const routePlayDemo = (() => {
    const ACTIVITY = 'go-demo-play', GROUPS = [['go-demo-play-1', '1. grupa (RoutePlay paraugs)'], ['go-demo-play-2', '2. grupa (RoutePlay paraugs)']], CENTER = { lat: 56.9365, lng: 24.0835 }, model = routeGoModel;
    const PLACES = { S: [0, 0, 'Starta vieta'], 31: [70, 40, 'Celiņu krustojums'], 32: [120, -20, 'Koku grupa'], 33: [60, -90, 'Pauguriņš'], 34: [-50, -70, 'Soliņš'], 35: [-90, 30, 'Krūmu stūris'], F: [-40, 65, 'Finiša vieta'] };
    const task = (id, must) => ({ id: 'demo-' + id, revision: 1, ...(must && { must: true }) });
    const COURSES = [
        { kind: 'full', group: 0, name: ['1. Pilnā distance', '1. Full course'], stops: 'S 31 32 33 34 35 F', shows: ['Noteikta secība ar QR vai GPS, karte no faila, neitrālais laiks pēc 32, termiņš pie 34, praktiskie uzdevumi pie 33 un 35, kompass un nākamais KP kartē. Vadītājam jau ir četri izdomāti rezultāti.', 'Set order with QR or GPS, a map file, neutral time after 32, a deadline at 34, practical tasks at 33 and 35, the compass and the next control on the map. The instructor already has four invented results.'],
            rules: { check: 'any', map: 'digital', durationMin: 40, limitMin: 50, showPosition: true, showNext: true, showVisited: true, mapTurn: true, sensorCompass: true, declination: 9, sound: true, calc: ['ground', 'paces', 'directions', 'place'], tools: ['compass', 'coordinateScale', 'ruler', 'protractor'] }, stop: { 32: { neutralMin: 5 }, 33: { action: task('scale', true) }, 34: { byMin: 30 }, 35: { action: task('knot') } } },
        { kind: 'score', group: 1, name: ['2. Rogainings komandai', '2. Team rogaining'], stops: 'S 31 32 33 34 35 F', shows: ['Punktu vērtības, brīva secība, automātiska GPS atzīme un trīs praktiskie uzdevumi.', 'Point values, free order, automatic GPS marks and three practical tasks.'],
            rules: { mode: 'score', who: 'team', check: 'any', map: 'digital', durationMin: 30, penalty: 5, showPosition: true, showVisited: true, autoGps: true }, stop: { 31: { points: 10, action: task('north') }, 32: { points: 20 }, 33: { points: 30, must: true, action: task('first-aid') }, 34: { points: 20, action: task('describe') }, 35: { points: 10 } } },
        { kind: 'old', group: 0, name: ['3. Agrākā RouteGo distance', '3. Earlier RouteGo course'], stops: 'S 31 32 F', shows: ['Bez jaunajām iespējām. Tā pati saite strādā gan RouteGo lapā, gan RoutePlay.', 'Without the new features. The same course works both in RouteGo and in RoutePlay.'], rules: { map: 'paper', durationMin: 30 }, stop: {} }
    ];
    const store = routeGoStore.create(localStorage), maps = routeMapStore.create({ storage: localStorage });
    const url = path => new URL(path, location.href).href.split(/[?#]/)[0];
    function activity(storage) {
        const key = 'route-suite:v1:master', m = JSON.parse(storage.getItem(key) || 'null') || { version: 1, activities: [], groups: [], people: [], final: {} };
        for (const [id, name] of GROUPS) if (!m.groups.some(g => g.id === id)) m.groups.push({ id, name });
        if (!m.activities.some(a => a.id === ACTIVITY)) m.activities.push({ id: ACTIVITY, name: 'RoutePlay paraugi', groups: GROUPS.map(g => g[0]), tool: 'RouteCards', finalApproval: true, created: Date.now() });
        storage.setItem(key, JSON.stringify(m));
    }
    // Izdomāta karte 1000 × 800 m; 1 pikselis ir 1 metrs.
    function drawing() {
        const c = document.createElement('canvas'); c.width = 1000; c.height = 800;
        const x = c.getContext('2d'), path = (color, width, dash, ...points) => { x.strokeStyle = color; x.lineWidth = width; x.setLineDash(dash); x.beginPath(); points.forEach(p => x.lineTo(...p)); x.stroke(); }, blob = (color, ...shapes) => { x.fillStyle = color; for (const s of shapes) { x.beginPath(); x.ellipse(...s, 0, 7); x.fill(); } };
        x.fillStyle = '#fbf6e3'; x.fillRect(0, 0, 1000, 800);
        blob('#cfe3c1', [260, 200, 220, 130, .3], [760, 570, 200, 160, .5], [400, 640, 150, 100, 0], [850, 170, 120, 90, .2]); blob('#9cc9e6', [160, 580, 90, 55, -.3]);
        x.setLineDash([]); x.strokeStyle = '#c08a50'; x.lineWidth = 1.5; for (let r = 20; r < 120; r += 22) { x.beginPath(); x.ellipse(560, 490, r * 1.4, r, .2, 0, 7); x.stroke(); }
        path('#6b5b45', 5, [], [0, 430], [280, 410], [500, 400], [570, 360], [760, 330], [1000, 300]); path('#333', 2.5, [14, 8], [500, 400], [450, 470], [330, 560], [300, 800]); path('#333', 2.5, [14, 8], [500, 400], [410, 370], [460, 335], [430, 160], [520, 0]); path('#333', 2.5, [14, 8], [570, 360], [620, 420], [560, 490], [640, 800]);
        x.fillStyle = '#7a4a2a'; x.font = '700 22px sans-serif'; x.fillText('PARAUGS · izdomāta karte', 660, 30);
        return new Promise(done => c.toBlob(done, 'image/png'));
    }
    async function map(stamp, storage, { sha256, assetId }) {
        const mid = mapEngine.toGrid(CENTER, 'lks92'), at = (x, y) => ({ x, y, e: +(mid.e - 500 + x).toFixed(2), n: +(mid.n + 400 - y).toFixed(2) });
        const p = routeMapModel.blankProject({ id: 'go-demo-play-map-' + stamp, name: 'RoutePlay paraugs: izdomāta karte', now: new Date().toISOString(),
            source: { kind: 'image', assetId, sha256, fileName: 'paraugs.png', page: null, widthPx: 1000, heightPx: 800, georef: 'calibrated', rights: { display: 'unknown', print: 'unknown', export: 'unknown', attribution: 'RoutePlay paraugs' }, calibration: { grid: 'lks92', pairs: [at(0, 0), at(1000, 0), at(1000, 800), at(0, 800)], checks: [], residualM: 0 } } });
        p.grid = { type: 'lks92', stepM: 100 };
        p.points = Object.entries(PLACES).map(([name, [e, n, legend]]) => ({ id: 'p' + name, name, role: name === 'S' ? 'start' : name === 'F' ? 'finish' : 'control', symbol: name === 'S' ? 'triangle' : name === 'F' ? 'double' : 'circle', legend, code: '', notes: 'Izdomāta vieta', pos: { space: 'image', x: 500 + e, y: 400 - n } }));
        p.routes = COURSES.map(c => ({ id: 'rt-' + c.kind, name: c.name[0], pointIds: c.stops.split(' ').map(n => 'p' + n) }));
        const maps = routeMapStore.create({ storage }); maps.importProject(p);
        return maps.publish(p.id);
    }
    // Izdomāti rezultāti iet cauri tai pašai atzīmju, darbību un vērtēšanas loģikai. Laiki sekundēs no starta.
    async function results(item, store) {
        const { task: t, course } = item, at = name => course.stops.findIndex(s => s.pointId === 'p' + name), secret = n => course.secrets['p' + n].token;
        const people = [['Paraugs Lūsis', [300, 640, 1100, 1500, 1820, 2100], '900', 0], ['Paraugs Bebrs', [340, 600, 1240, 1560, 1900, 2260], '880', 0], ['Paraugs Stirna', [280, 700, 990, 2050, 2480, 2700], '905', 0], ['Paraugs Zaķis', [310, 655, 1130, 1490, 1800, 2040], '90', 240]];
        for (const [i, [name, times, answer, shift]] of people.entries()) {
            const start = Date.now() - (300 - i * 50) * 60000, now = s => start + s * 1000, run = model.newRun(t, { name, members: [] }, start);
            model.mark(t, run, t.s[0][1], { method: 'button', now: start }); model.noteClock(run, now(2), 0);
            ['31', '32', '33', '34', '35'].forEach((n, k) => {
                model.mark(t, run, t.s[at(n)][1], { method: 'qr', proof: secret(n), now: now(times[k]) });
                const action = model.actionAt(t, at(n)); if (!action) return;
                model.beginAction(run, action, now(times[k] + 5)); model.closeAction(run, action, { status: 'answered', answer: n === '33' ? answer : '' }, now(times[k] + 60));
            });
            model.mark(t, run, t.s.at(-1)[1], { method: 'qr', proof: secret('F'), now: now(times[5]), confirmed: true }); model.noteClock(run, now(times[5]), shift);
            await store.accept(item.id, model.resultOf(t, run, now(times[5])));
        }
    }
    function pointOrder(version, course) {
        const ids = [...new Set(course.stops.map(s => s.pointId))], copy = model.copy(version); for (const p of copy.snapshot.points) p.name = String(ids.indexOf(p.id));
        const { data } = routeMapParticipant.from(model.courseMap(copy, course), { show: { points: true, names: true, route: false }, routeId: 'go' });
        return ids.map((id, k) => data.points.findIndex(p => p.name === String(k)));
    }
    const shown = (version, course) => routeMapParticipant.from(model.courseMap(version, course), { show: { points: course.rules.showPoints, names: course.rules.showNames, route: course.rules.showRoute && course.rules.mode === 'order', grid: version.snapshot.participantView.grid }, routeId: 'go' });
    // Karšu attēls ir IndexedDB, ieraksti localStorage. Attēlu ieliek vispirms, ierakstus visus reizē beigās: ja kaut kas neizdodas, iepriekšējie paraugi
    // un viss pārējais paliek kā bijis, un jaunieliktu attēlu izņem.
    async function prepare() {
        const box = await routeInbox.ensure().catch(() => null), blob = await drawing(), asset = await routeMapAssets.identify(blob), had = (await routeMapAssets.keys()).includes(asset.assetId);
        try {
            if (!had) await routeMapAssets.put(asset.assetId, blob);
            await routeGoStore.atomic(localStorage, storage => fill(storage, asset, box));
        } catch (e) { if (!had) await routeMapAssets.remove(asset.assetId).catch(() => {}); throw e; }
    }
    async function fill(storage, asset, box) {
        clear(storage); activity(storage);
        const store = routeGoStore.create(storage), stamp = Date.now().toString(36), version = await map(stamp, storage, asset), { snapshot } = version;
        for (const [i, c] of COURSES.entries()) {
            const course = model.newCourse({ id: 'go-demo-play-' + c.kind + '-' + stamp, name: c.name[0], published: version, routeId: 'rt-' + c.kind, now: new Date(Date.now() - i * 1000).toISOString(), rules: c.rules });
            course.note = 'Paraugs izmēģinājumam.'; for (const s of course.stops) Object.assign(s, c.stop[s.pointId.slice(1)]);
            store.add(course);
            const places = Object.fromEntries(snapshot.points.map(p => [p.id, mapEngine.placeToLatLng(snapshot, p.pos)])), { data, text } = shown(version, course), r = course.rules;
            const item = await store.newIssue(course.id, { snapshot, context: { activity: ACTIVITY, group: GROUPS[c.group][0] }, inbox: box?.id || null, places: model.usesGps(course) ? places : null,
                map: r.map === 'digital' ? { id: data.id, h: await model.digest(text), c: ['zoom', 'pan'], s: 25000, ...((r.showNext || r.showVisited) && { i: pointOrder(version, course) }) } : null });
            if (c.kind === 'full') await results(item, store);
        }
    }
    const items = () => COURSES.map(c => ({ ...c, issue: store.issues().find(x => x.course.id.startsWith('go-demo-play-' + c.kind + '-')) })).filter(x => x.issue);
    async function mapFile(issue) {
        const version = maps.version(issue.course.map.publishedMapId), { data } = shown(version, issue.course);
        return routeMapParticipant.packFile(data, await routeMapAssets.get(version.snapshot.source.assetId));
    }
    // Izņem tikai šīs lapas ierakstus.
    const broken = raw => { try { return JSON.parse(raw) || {}; } catch { return {}; } }; // Bojātu svešu ierakstu neaiztiek.
    function clear(storage) {
        const store = routeGoStore.create(storage);
        for (const x of store.issues().filter(x => x.course.id.startsWith('go-demo-play-'))) for (const kind of ['go-issue', 'go-results']) storage.removeItem('route-suite:v1:' + kind + ':' + x.id);
        for (const k of Array.from({ length: storage.length }, (_, i) => storage.key(i))) if (/^route-suite:v1:(go-course|map):go-demo-play-/.test(k) || /^route-suite:v1:map-pub:/.test(k) && broken(storage.getItem(k)).projectId?.startsWith('go-demo-play-') || k.startsWith('routemaster:routego:v1:run:') && broken(storage.getItem(k)).task?.cid?.startsWith('go-demo-play-')) storage.removeItem(k);
        const key = 'route-suite:v1:master', m = JSON.parse(storage.getItem(key) || 'null');
        if (!m) return;
        m.activities = m.activities.filter(a => a.id !== ACTIVITY); m.groups = m.groups.filter(g => !GROUPS.some(x => x[0] === g.id) || m.activities.some(a => a.groups.includes(g.id)));
        for (const k of Object.keys(m.final || {})) if (k.startsWith(ACTIVITY + ':')) delete m.final[k];
        storage.setItem(key, JSON.stringify(m));
    }
    const remove = () => routeGoStore.atomic(localStorage, clear);
    // Kas šajā adresē aizņem vietu. Robeža ap 5 miljoniem zīmju ir kopīga visiem moduļiem.
    function usage() {
        const names = [[/^route-suite:v1:lab/, 'RouteLab'], [/^(route-suite:v1:go-|routemaster:routego)/, 'RouteGo, RoutePlay'], [/^route-suite:v1:map/, 'RouteMap Studio'], [/^(route-suite:v1:(results|assignment|managed)|routemaster:route(cards|check|write))/, 'RouteCards, RouteWrite, RouteCheck']], sum = {};
        for (const k of Object.keys(localStorage)) { const name = names.find(([test]) => test.test(k))?.[1] || ''; sum[name] = (sum[name] || 0) + k.length + localStorage.getItem(k).length; }
        return Object.entries(sum).sort((a, b) => b[1] - a[1]);
    }
    // Kopīgajā testa adresē saitei līdzi ir atļauja (`routeShare`, test-env/pass.mjs): dalībniekam neprasa ne frāzi, ne kontu.
    const start = async (issue, page = '../') => (window.routeShare || String)(url(page)) + '#go=1&task=' + await routeGoKit.packObj(model.compactTask(issue.task));
    const sign = (issue, pointId) => model.signText(url('../../routego/run/'), issue.course.id, issue.course.secrets[pointId].token);
    return { prepare, remove, usage, items, mapFile, start, sign, leader: issue => url('../../routego/') + '?' + new URLSearchParams(issue.context) + '#issue/' + issue.id };
})();
