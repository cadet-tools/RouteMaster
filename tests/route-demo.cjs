'use strict';
// RouteDemo un mācību bibliotēka. Ģeneratori ir bez pārlūka; mācību lapai vajag ROUTE_MAP_ENGINE=<engine.js>, tāfelei arī ROUTE_DEMO_PACK=<mape>.
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { readFile } = require('node:fs/promises');
const X = require('../apps/learning-content/exercises.js');
const S = require('../apps/learning-content/symbols.js');
const { withSite, installable, headerFits } = require('./route-tools.cjs');

function generators() {
    const topics = new Set(Object.values(X.generators).map(g => g.topic));
    assert.deepEqual([...topics].sort(), ['azimuth', 'coordinates', 'grid-bearing', 'scale', 'topo-maps', 'topo-symbols']);
    const make = (generator, given) => ({ kind: 'lab.exercise', version: 1, generator, generatorVersion: X.generators[generator].version, given });
    for (const id of Object.keys(X.generators)) for (let seed = 0; seed < 300; seed++) {
        const exercise = X.create(id, seed), again = X.create(id, seed), right = X.answer(exercise);
        assert.deepEqual(exercise, again, id + ': tā pati sēkla dod to pašu uzdevumu');
        assert.deepEqual(JSON.parse(JSON.stringify(exercise)), exercise); assert.equal(X.check(exercise, right).state, 'right', id + ' ' + seed);
        assert.ok(!('answer' in exercise) && !('expected' in exercise), 'atbilde nav uzdevuma ierakstā');
        for (const en of [false, true]) { assert.ok(X.prompt(exercise, en)); assert.ok(X.explain(exercise, en).every(Boolean)); assert.doesNotMatch(X.prompt(exercise, en) + X.explain(exercise, en).join(), /undefined|NaN/); }
        assert.doesNotMatch(X.prompt(exercise, true) + X.explain(exercise, true).join() + (X.options(exercise, true) || []).join(), /[āčēģīķļņšūž]/i, id);
        if (id === 'contour-height') { const { label, step } = exercise.given; assert.equal(label % (step * 5), 0, 'parakstītā horizontāle ir galvenā: ' + JSON.stringify(exercise.given)); }
        if (id === 'symbol-name') { const { system, systemVersion: version, symbol, choices } = exercise.given, { alike } = S.get(symbol, { system, version }); assert.ok(!choices.some(other => alike.includes(other)), 'variantos ir zīmes, ko bez salīdzinājuma neatšķirt'); }
        if (X.options(exercise)) { assert.equal(new Set(X.options(exercise)).size, X.options(exercise).length); assert.equal(X.check(exercise, (right + 1) % X.options(exercise).length).state, 'wrong'); }
        assert.equal(X.check(exercise, id === 'coordinates-read' ? { e: NaN, n: 1 } : id === 'azimuth-find' || id === 'symbol-name' ? null : NaN).state, 'empty');
    }
    // Skaitļi, kas izrēķināti ar roku.
    assert.equal(X.answer(make('scale-length', { scaleDenominator: 25000, lengthMm: 36 })), 900);
    const wide = make('azimuth-object', { azimuth: 1, object: 'tower' });
    assert.equal(X.check(wide, 359).state, 'right'); assert.equal(X.check(wide, 358).state, 'right'); assert.equal(X.check(wide, 357).state, 'wrong');
    assert.equal(X.answer(make('grid-bearing-measure', { from: [1000, 1000], to: [2000, 1000] })), 90); assert.equal(X.answer(make('grid-bearing-measure', { from: [1000, 1000], to: [0, 0] })), 225);
    assert.equal(X.answer(make('north-convert', { value: 80, from: 'grid', to: 'magnetic', convergence: 1, declination: 9 })), 72);
    assert.deepEqual(X.answer(make('coordinates-read', { point: [1850, 1350] })), { e: 502850, n: 303350 });
    assert.equal(X.check(make('coordinates-read', { point: [1850, 1350] }), { e: 502875, n: 303325 }).state, 'right'); assert.equal(X.check(make('coordinates-read', { point: [1850, 1350] }), { e: 502876, n: 303350 }).state, 'wrong');
    assert.equal(X.answer(make('contour-height', { label: 60, step: 5, lines: 3, kind: 'hollow' })), 45);
    assert.throws(() => X.answer({ ...make('scale-length', {}), generatorVersion: 2 }), { code: 'version' });
    // Pielaide: padotā vērtība, tad uzdevumā ierakstītā, tad noklusējums.
    const own = X.create('azimuth-object', 7, { tolerance: 10 }), off = X.answer(own) + 8;
    assert.equal(X.check(own, off).state, 'right'); assert.equal(X.check(own, off, { tolerance: 5 }).state, 'wrong'); assert.equal(X.check(X.create('azimuth-object', 7), off).state, 'wrong');
    assert.match(X.explain(own).join(), /10°/); assert.equal(X.generators['azimuth-object'].tolerance, 3); assert.ok(!('tolerance' in X.create('azimuth-object', 7)));
    for (const tolerance of [-1, NaN, '5']) assert.throws(() => X.create('azimuth-object', 7, { tolerance }), { code: 'tolerance' });
    // Vadītājs izvēlas zīmju grupu.
    for (let seed = 0; seed < 50; seed++) { const { symbol, choices } = X.create('symbol-name', seed, { params: { categories: ['borders'], level: 3 } }).given; assert.equal(S.get(symbol).category, 'borders'); assert.ok(choices.length >= 4); }
    assert.throws(() => X.create('symbol-name', 1, { params: { categories: ['nav'] } }), { code: 'symbol-category' });
}

function symbols() {
    for (const system of S.systems()) {
        const where = { system: system.id, version: system.version }, all = S.list(where), ids = new Set(all.map(x => x.id)), categories = new Set(system.categories.map(c => c.id));
        assert.equal(ids.size, all.length, 'ID ir unikāli'); assert.ok(system.source.url.startsWith('https://') && system.scales.length);
        assert.equal(new Set(all.map(x => x.title[0])).size, all.length); assert.equal(new Set(all.map(x => S.markup(x.id, where))).size, all.length, 'divas zīmes ir vienādas');
        for (const x of all) {
            assert.ok(x.title.every(Boolean) && x.explain.every(Boolean) && categories.has(x.category), x.id);
            for (const other of x.alike) assert.ok(S.get(other, where).alike.includes(x.id), x.id + ' ' + other);
            const svg = S.markup(x.id, where); assert.doesNotMatch(svg, /NaN|undefined/); assert.ok(x.title.every(name => !svg.includes(name)) && !/<title|<desc|data-|\bid=/.test(svg), 'zīmējums neatklāj atbildi');
        }
        assert.equal(S.list({ ...where, scale: 1 }).length, 0);
    }
    assert.throws(() => S.get('nav'), { code: 'symbol' }); assert.throws(() => S.list({ system: 'nav' }), { code: 'symbol-system' });
}

// Studio bibliotēka kā sistēmas. Zīmējumi te ir izdomāti: īstie nāk tikai no dzinēja, LĢIA grafiku publiskajā repozitorijā neliek.
function studio() {
    const T = require('../apps/learning-content/symbols-studio.js'), where = { system: 'lgia-topo50', version: '3' };
    const frozen = () => require('crypto').createHash('sha256').update(JSON.stringify(S.list(where).map(x => [x.id, x.title, x.category, x.colour, x.alike, S.markup(x.id, where)]))).digest('hex').slice(0, 12);
    const tasks = () => JSON.stringify(Array.from({ length: 300 }, (_, i) => X.create('symbol-name', i, { params: { ...where, level: 1 + i % 3 } })));
    assert.equal(frozen(), '464e81b5e136', '3. versiju nemaina: no tās atjauno izdotus uzdevumus'); const before = tasks(), current = { ...S.DEFAULT };
    assert.equal(T.connect(S, undefined), false); assert.deepEqual({ ...S.DEFAULT }, current, 'bez Studio bibliotēkas nekas nemainās');
    // Katra vecā zīme ir vai nu kartēta, vai trūkstošo sarakstā, bet ne abās.
    for (const { id } of S.list(where)) assert.equal(!!T.match(id), !T.missing.includes(id), id);
    assert.deepEqual([S.list(where).length, Object.keys(T.same).length, Object.keys(T.near).length, T.missing.length], [85, 51, 17, 17]); assert.equal(T.match('constructor'), null);
    const colours = ['#000000', '#aa262a', '#00a0e0', '#40b040', '#e02020'], codes = [...new Set([...Object.values(T.same), ...Object.values(T.near)])];
    const set = (id, licence, translation) => ({ id, field: 'topography', name: { lv: 'Izdomāts ' + id, en: 'Made-up ' + id }, scale: 50000, translation, version: id === 'cits' ? '1' : '2007', standard: { title: 'Paraugs', publisher: 'Tests', year: 2024, url: 'https://example.org/' }, geometry: { licence, notice: 'Tests' } });
    const sets = [set('lgia-topo50', 'unclear', { lv: 'official', en: 'official' }), set('cits', 'MIT', { lv: 'working' })];
    const data = Object.fromEntries(sets.map(({ id }) => [id, codes.map((code, i) => ({ set: id, code, kind: 'point', name: { lv: 'Zīme ' + code, en: 'Symbol ' + code }, group: { id: 'g' }, at: i }))]));
    const fake = {
        symbolSets: () => sets, searchSymbols: ({ sets: [id] }) => data[id], symbolGroups: () => [{ id: 'g', lv: 'Grupa', en: 'Group' }], standardSizeMm: () => 2,
        sampleMarks: symbol => [{ fill: colours[symbol.at % 5], r: symbol.at + 1 }], symbolPicture: ([m], w, h) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" aria-hidden="true"><circle r="${m.r}" fill="${m.fill}"/></svg>`
    };
    try {
        assert.equal(T.connect(S, fake), true); assert.deepEqual({ ...S.DEFAULT }, T.NEW); assert.equal(S.systems().length, 3);
        assert.equal(frozen(), '464e81b5e136'); assert.equal(tasks(), before, 'izdotie uzdevumi nemainās');
        for (const { id } of S.list(where)) { const to = T.match(id); if (to) assert.equal(S.get(to.id, to).id, to.id); }
        const now = S.list(T.NEW); assert.deepEqual([...new Set(now.map(x => x.colour))].sort(), ['black', 'blue', 'brown', 'green', 'red']);
        for (const x of now) { assert.ok(!('svg' in x)); for (const other of x.alike) assert.ok(S.get(other, T.NEW).alike.includes(x.id)); const svg = S.markup(x.id, T.NEW); assert.ok(!svg.includes(x.title[0]) && !/aria-hidden|\bid=|href/.test(svg)); }
        assert.equal(S.systems().find(x => x.id === 'cits').confirmed, true); assert.equal(S.systems().find(x => x.version === '2007').confirmed, false);
        const e = X.create('symbol-name', 5); assert.equal(e.given.systemVersion, '2007'); X.answer(e);
        T.connect(S, fake); assert.equal(S.systems().length, 3, 'atkārtota pieslēgšana neko nedublē');
    } finally { S.connect([], current); }
}

async function learning({ open }) {
    const LATVIAN = /[āčēģīķļņšūž]/i, english = page => page.addInitScript(() => localStorage.setItem('route-suite:v1:ui-language', 'en'));
    const { page, context } = await open('learning/?topic=scale&part=demo');
    // Lineāls: 6,4 cm × 250 m, cits mērogs un ierakstīts garums.
    assert.match(await page.locator('.learn-big').innerText(), /6,4 cm × 250 m = 1\s600 m/);
    await page.selectOption('#learn-scale', '50000'); await page.fill('#learn-mm', '36'); await page.press('#learn-mm', 'Tab');
    assert.match(await page.locator('.learn-big').innerText(), /3,6 cm × 500 m = 1\s800 m/);
    // Režģa ziemeļi pret neatkarīgi (pyproj) aprēķinātu konverģenci; noteicēja iedaļa zīmējumā ir dzinēja iedaļa.
    const norths = await page.evaluate(() => [[21.01, 56.51], [24.11, 56.95], [27.33, 56.51]].map(at => { const g = routePictures.gridNorths(...at); return [g.zone, +g.lks.toFixed(2), +g.mgrs.toFixed(2)]; }));
    assert.deepEqual(norths, [[34, -2.49, .01], [35, .09, -2.42], [35, 2.78, .28]]); assert.equal(await page.evaluate(() => routePictures.division()), 20);
    // Demonstrācijas piemērs neko neglabā.
    await page.click('[data-part="examples"]'); await page.click('[data-reveal]'); assert.match(await page.locator('.learn-solution').innerText(), /Atbilde: /); await page.click('[data-next]'); assert.equal(await page.locator('.learn-solution').count(), 0);
    assert.equal(await page.evaluate(() => localStorage.getItem('route-suite:v1:learning:progress')), null);
    // Pašpārbaude: 10 jautājumi, viena kļūda, pēc tam progress.
    await page.click('[data-part="test"]');
    for (let i = 0; i < 10; i++) {
        const text = await page.locator('.learn-prompt').innerText(), [, scale, length, unit] = text.match(/1:([\d\s]+?) attālums.* ir ([\d,]+) (cm|mm)/);
        const metres = Number(scale.replace(/\s/g, '')) / 1000 * Number(length.replace(',', '.')) * (unit === 'cm' ? 10 : 1);
        await page.fill('#learn-value', String(i ? metres : metres + 1).replace('.', ',')); await page.press('#learn-value', 'Enter');
        assert.equal(await page.locator(i ? '.learn-right' : '.learn-wrong').count(), 1, text); await page.click('[data-next]');
    }
    assert.match(await page.locator('.learn-finish').innerText(), /Pareizi: 9 no 10/);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('route-suite:v1:learning:progress')).topics.scale.best), 9);
    // Bez interneta pēc pirmās atvēršanas.
    await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => navigator.serviceWorker.controller); await context.setOffline(true);
    await page.goto(page.url().replace(/\?.*/, '?topic=coordinates&part=theory')); assert.ok(await page.locator('.learn-methods section').count() === 2); await context.setOffline(false); await context.close();

    // Azimuts: skatu un skalu griež ar tastatūru, kamera bez atļaujas neko nesabojā.
    const sight = await open('learning/?topic=azimuth&part=demo');
    await sight.page.fill('#learn-degrees', '40'); await sight.page.press('#learn-degrees', 'Enter'); assert.match(await sight.page.locator('.learn-azimuth, .learn-demo').innerText(), /Skatās: 40°/);
    await sight.page.focus('.learn-compass'); for (let i = 0; i < 5; i++) await sight.page.keyboard.press('ArrowRight'); assert.match(await sight.page.locator('.learn-demo').innerText(), /skalā: 5°/);
    await sight.context.close();

    // Kamera (izdomāta straume): ieslēdzas tikai pēc pogas un izslēdzas ar pogu, pārejot citur un paslēpjot lapu.
    const film = await open('learning/?topic=azimuth&part=demo');
    await film.page.evaluate(() => { window.tracks = []; navigator.mediaDevices.getUserMedia = async () => { const stream = Object.assign(document.createElement('canvas'), { width: 64, height: 48 }).captureStream(5); window.tracks.push(...stream.getTracks()); return stream; }; });
    const lens = film.page.locator('.learn-demo button', { hasText: /kamer/i }), live = () => film.page.evaluate(() => window.tracks.map(track => track.readyState)); assert.deepEqual(await live(), []);
    await lens.click(); await film.page.waitForFunction(() => window.tracks.length === 1); await film.page.waitForTimeout(100); assert.deepEqual(await live(), ['live']); await lens.click(); await film.page.waitForTimeout(100); assert.deepEqual(await live(), ['ended']);
    await lens.click(); await film.page.waitForFunction(() => window.tracks.length === 2); await film.page.waitForTimeout(100); await film.page.click('[data-part="theory"]'); await film.page.waitForTimeout(100); assert.deepEqual(await live(), ['ended', 'ended'], 'pārejot citur, kamera ir atlaista');
    await film.page.click('[data-part="demo"]'); await lens.click(); await film.page.waitForFunction(() => window.tracks.length === 3); await film.page.waitForTimeout(100);
    await film.page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); assert.deepEqual(await live(), ['ended', 'ended', 'ended'], 'paslēptā lapā kamera ir atlaista'); await film.context.close();

    // Ar īsto dzinēju: Studio oficiālās zīmes ir noklusējums, vecā 85 zīmju versija paliek; kompasa skala ir dzinēja zīmējums.
    const real = await open('learning/?topic=azimuth&part=demo'), shared = await real.page.evaluate(() => { const S = routeSymbols, old = { system: 'lgia-topo50', version: '3' }, bad = S.systems().flatMap(at => S.list({ system: at.id, version: at.version }).filter(x => !S.markup(x.id, { system: at.id, version: at.version }).includes('<svg')).map(x => x.id));
        return { now: { ...S.DEFAULT }, count: S.systems().map(at => [at.id, at.version, S.list({ system: at.id, version: at.version }).length]), old: S.list(old).length, bad, dial: document.querySelectorAll('.learn-compass > [data-part]').length === 3 && document.querySelectorAll('.learn-lens > [data-part=dial]').length === 1 }; });
    assert.deepEqual([shared.now.system, shared.now.version, shared.old, shared.dial, shared.bad], ['lgia-topo50', '2007', 85, true, []]); if (process.env.MATRIX_LOG) console.log(JSON.stringify(shared.count)); await real.context.close();

    // Visas daļas angliski, tumšā tēmā un 360 px platumā: nav latviešu teksta un nekas neiet pāri malai.
    const phone = await open('learning/', { viewport: { width: 360, height: 740 }, colorScheme: 'dark', hasTouch: true }); await english(phone.page);
    for (const topic of ['topo-maps', 'topo-symbols', 'scale', 'azimuth', 'grid-bearing', 'coordinates']) for (const part of ['theory', 'demo', 'examples', 'practice', 'test']) {
        await phone.page.goto(phone.page.url().replace(/\?.*|$/, '?topic=' + topic + '&part=' + part)); await phone.page.waitForSelector('.learn-body>div>*');
        const got = await phone.page.evaluate(() => { const area = document.querySelector('.learn-body'); return { over: area.scrollWidth - area.clientWidth, page: document.documentElement.scrollWidth - innerWidth, text: area.innerText + document.querySelector('.learn-head').innerText + [...area.querySelectorAll('[aria-label],[title]')].map(e => (e.getAttribute('aria-label') || '') + (e.title || '')).join() }; });
        assert.ok(got.over <= 1 && got.page <= 0, `${topic}/${part}: ${got.over} px pāri malai`); assert.doesNotMatch(got.text.replace(/Liepāja|Rīga|Rēzekne/g, ''), LATVIAN, topic + '/' + part);
    }
    await phone.context.close();
}

// Mazākais PDF ar divām tukšām lapām.
function twoPages() {
    const objects = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R 4 0 R]/Count 2>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 300]>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 400]>>'];
    let text = '%PDF-1.4\n'; const at = objects.map((body, i) => { const from = text.length; text += `${i + 1} 0 obj${body}endobj\n`; return from; }), start = text.length;
    return Buffer.from(text + `xref\n0 5\n0000000000 65535 f \n${at.map(from => String(from).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 5/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
}

async function demo({ open, outside }) {
    const board = page => page.evaluate(() => document.getElementById('rdemo-board').contentWindow.routeBoard.state()), ready = page => page.waitForSelector('main[data-ready]');
    const { page, context } = await open('routedemo/'); await ready(page);
    let now = await board(page); assert.equal(now.mode, 'local'); assert.equal(now.grid, 'lks'); assert.equal(now.file.calibrated, true);
    assert.deepEqual(outside, [], 'demonstrācijas lapai internets nav vajadzīgs');

    // Studio karte ar simulēto režģi un diviem punktiem; pats Studio ieraksts paliek baits baitā tāds pats.
    const kept = await page.evaluate(async () => {
        const { project, assets } = await routeSurfaces.demoSheet(mapEngine, true), blob = Object.values(assets)[0], store = routeMapStore.create({ storage: localStorage });
        await routeMapAssets.put(project.source.assetId, blob); const pair = mapEngine.simulations()[0], base = { role: 'control', legend: '', code: '', notes: '' };
        const made = { ...project, name: 'Mācību karte', v: 4, points: [{ ...base, id: 'pt-1', name: 'A', symbol: 'circle', pos: { space: 'image', x: 600, y: 600 } }, { ...base, id: 'pt-2', name: 'B', symbol: 'square', pos: { space: 'image', x: 1200, y: 600 } }], grid: mapEngine.simulatedGridFor(pair, { e: 503000, n: 304000 }) };
        store.importProject(made); const key = Object.keys(localStorage).find(k => k.includes(':map:')); return [key, localStorage.getItem(key)];
    });
    await page.click('#rdemo-maps'); await page.locator('.rdemo-maps li', { hasText: 'Mācību karte' }).locator('button.primary').click();
    await page.waitForFunction(() => document.getElementById('rdemo-board').contentWindow.routeBoard.state().points === 2);
    now = await board(page); assert.equal(now.grid, 'simulated');
    const inside = page.frameLocator('#rdemo-board'); await inside.locator('.route-simulated').waitFor();
    // Pārlāde: tā pati karte, punkti, simulētais režģis, rīks un pogu izmērs.
    await page.evaluate(() => { const b = document.getElementById('rdemo-board').contentWindow; b.selectDockTool('ruler'); b.routeBoard.setUiScale(1); });
    await page.reload(); await ready(page); now = await board(page);
    assert.deepEqual([now.points, now.grid, now.tool, now.file.name], [2, 'simulated', 'ruler', 'demonstracija.png']); assert.equal(await page.locator('#rdemo-size').innerText(), '100%');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), kept[0]), kept[1], 'Studio karte nav mainīta');

    // Savs fails paliek pēc pārlādes; noņemot aiziet arī no ierīces.
    const png = await page.evaluate(async () => { const c = Object.assign(document.createElement('canvas'), { width: 400, height: 300 }); c.getContext('2d').fillRect(9, 9, 50, 50); return [...new Uint8Array(await (await new Promise(r => c.toBlob(r))).arrayBuffer())]; });
    await page.setInputFiles('#rdemo-file', { name: 'mana.png', mimeType: 'image/png', buffer: Buffer.from(png) }); await page.waitForFunction(() => document.getElementById('rdemo-board').contentWindow.routeBoard.state().file?.name === 'mana.png');
    await page.waitForFunction(async () => (await routeDemoFile.get())?.name === 'mana.png'); await page.reload(); await ready(page); now = await board(page); assert.equal(now.file.name, 'mana.png'); assert.equal(now.measurable, false);
    // Izdzēsti iestatījumi: aiziet arī fails.
    await page.evaluate(() => localStorage.clear()); await page.reload(); await ready(page); assert.equal(await page.evaluate(() => routeDemoFile.get()), undefined);

    // Kompass: bultas griež pamatni un skalu, divi klikšķi uz «Bloķēt» nofiksē visu, metodēm ir abi skaidrojumi.
    await page.locator('#rdemo-maps').click(); await page.locator('.rdemo-quick button').first().click(); await page.waitForFunction(() => document.getElementById('rdemo-board').contentWindow.routeBoard.state().grid === 'lks');
    await page.evaluate(() => document.getElementById('rdemo-board').contentWindow.selectDockTool('compass')); await inside.locator('#lockRotationMode').waitFor();
    const azimuth = async () => +(await inside.locator('#stat-azim').innerText()).replace(',', '.').replace('°', ''), turned = (a, b) => ((b - a) % 360 + 360) % 360;
    await inside.locator('#stat-azim').click(); const from = await azimuth(); await page.keyboard.press('ArrowUp'); await page.waitForTimeout(150); const five = turned(from, await azimuth()); assert.ok([5, 355].includes(five), 'bulta: ' + five);
    const before = await azimuth(); await page.keyboard.press('Shift+ArrowUp'); await page.waitForTimeout(150); assert.ok([.5, 359.5].includes(+turned(before, await azimuth()).toFixed(1)), 'Shift + bulta');
    await inside.locator('#lockRotationMode').dblclick(); await page.waitForTimeout(500); const fixed = await azimuth(); await inside.locator('#stat-azim').click(); await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150); assert.equal(await azimuth(), fixed, 'nofiksēts');
    assert.doesNotMatch(await inside.locator('#stat-compass-lock').innerText(), /Nav/); await inside.locator('#lockRotationMode').dblclick();
    assert.equal(await inside.locator('#method-compass').count(), 0, 'kompasam koordinātu metožu nav');
    await page.evaluate(() => document.getElementById('rdemo-board').contentWindow.selectDockTool('protractor')); await inside.locator('#method-coordinateScale').click(); assert.ok(await inside.locator('#coordinate-method-menu .method-choice img').count() >= 2, 'metodes attēli'); await page.keyboard.press('Escape');
    // Tumšums, doka vieta un pilnekrāns.
    await inside.locator('#btn-dim-toggle').click(); await inside.locator('#mapDimmerRange').waitFor(); await inside.locator('#btn-dim-toggle').dblclick(); await inside.locator('#mapDimmerRange').waitFor({ state: 'hidden' });
    await inside.locator('#toggleFullscreen').click(); await page.waitForFunction(() => document.fullscreenElement || document.getElementById('rdemo-board').contentDocument.fullscreenElement); await page.evaluate(() => (document.fullscreenElement ? document : document.getElementById('rdemo-board').contentDocument).exitFullscreen());

    // PDF ar divām lapām: kontrolpunkti ar posmu, izdruka un lapas maiņa pēc pārlādes.
    await page.locator('#rdemo-maps').click(); await page.locator('.rdemo-quick button').first().click(); await page.waitForFunction(() => document.getElementById('rdemo-board').contentWindow.routeBoard.state().grid === 'lks');
    await inside.locator('#btn-points-toggle').click(); await inside.locator('#pts-place-toggle').click();
    const area = await page.locator('#rdemo-board').boundingBox(); for (const [x, y] of [[330, 200], [430, 260]]) { await page.mouse.click(area.x + x, area.y + y); await page.waitForTimeout(400); }
    await page.waitForFunction(() => document.getElementById('rdemo-board').contentWindow.routeBoard.state().points === 2); assert.match(await inside.locator('#points-panel').innerText(), /A → B\s+12\d,\d°\s+6\d\d m/, 'posma leņķis un attālums');
    await inside.locator('#btn-print').click(); const [pdf] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), inside.getByRole('button', { name: 'Lejupielādēt PDF' }).click()]);
    const bytes = await readFile(await pdf.path()); assert.equal(bytes.subarray(0, 5).toString(), '%PDF-'); assert.ok(bytes.length > 20000); await page.keyboard.press('Escape');
    await page.setInputFiles('#rdemo-file', { name: 'divas.pdf', mimeType: 'application/pdf', buffer: twoPages() }); await page.waitForFunction(() => document.getElementById('rdemo-board').contentWindow.routeBoard.state().file?.name === 'divas.pdf');
    if (!await inside.locator('#lfp-page-next').isVisible()) await inside.locator('#lfp-collapse').click();
    await inside.locator('#lfp-page-next').click(); await page.waitForFunction(() => JSON.parse(localStorage.getItem('route-suite:v1:demo:ui')).map?.page === 2);
    await page.reload(); await ready(page); now = await board(page); assert.deepEqual([now.file.name, now.file.page], ['divas.pdf', 2]);

    // Mācību tēma tāfelē bez savas galvenes un atpakaļ pie kartes.
    await page.evaluate(() => document.getElementById('rdemo-board').contentWindow.routeBoard.openTopic('grid-bearing'));
    await page.waitForFunction(() => { const top = document.getElementById('rdemo-board').contentDocument; return [...top.querySelectorAll('iframe')].some(f => f.contentDocument?.querySelector('.learn-embed .learn-body>div')); });
    await page.evaluate(() => document.getElementById('rdemo-board').contentWindow.routeBoard.closeTopic());
    // Koplietošanas saite ved uz RouteDemo, nevis uz rāmi, un atver tiešsaistes karti.
    await context.close();
    const shared = await open('routedemo/#karte=56.95,24.1,12&slanis=online&rezgis=mgrs'); await ready(shared.page); now = await board(shared.page); assert.equal(now.mode, 'online'); assert.equal(now.grid, 'mgrs'); assert.ok(Math.abs(now.center.lat - 56.95) < .01);
    await shared.page.frameLocator('#rdemo-board').locator('#link-qr').click();
    const link = await shared.page.frameLocator('#rdemo-board').locator('input[value*="karte="], input[readonly]').first().inputValue(); assert.match(link, /\/routedemo\/#karte=56\.95/); await shared.context.close();

    // Telefons, angliski, tumšs.
    const phone = await open('routedemo/', { viewport: { width: 360, height: 740 }, colorScheme: 'dark', hasTouch: true, isMobile: true }); await phone.page.evaluate(() => localStorage.setItem('route-suite:v1:ui-language', 'en')); await phone.page.reload(); await ready(phone.page);
    assert.ok(await phone.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await headerFits(phone.page); await phone.page.click('#rdemo-maps'); assert.doesNotMatch(await phone.page.locator('dialog[open]').innerText(), /[āčēģīķļņšūž]/i); await phone.context.close();
    await installable(open, 'routedemo/', 'RouteDemo');
    // Bez interneta: tāfele, karte un pakas faili nāk no krātuves.
    const away = await open('routedemo/'); await ready(away.page); await away.page.evaluate(() => navigator.serviceWorker.ready); await away.page.waitForFunction(() => navigator.serviceWorker.controller); await away.page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration('../learning/'))?.active); await away.page.waitForTimeout(500); await away.context.setOffline(true); await away.page.reload(); await ready(away.page); assert.equal((await board(away.page)).mode, 'local');
    // Tēma, kas ar internetu nav atvērta ne reizi.
    await away.page.evaluate(() => document.getElementById('rdemo-board').contentWindow.routeBoard.openTopic('coordinates')); await away.page.frameLocator('#rdemo-board').frameLocator('iframe[src*="topic=coordinates"]').locator('.learn-methods section').first().waitFor(); await away.context.close();
}

// test-env/run-test.cjs: tās pašas pārbaudes izvietotai lapai.
module.exports = async remote => { await withSite(learning, {}, remote); await withSite(demo, {}, remote); };

if (require.main === module) (async () => {
    generators(); symbols(); studio();
    const pack = process.env.ROUTE_DEMO_PACK && existsSync(process.env.ROUTE_DEMO_PACK);
    // Divas neatkarīgas daļas vienlaikus; katrai ir sava būve un pārlūks.
    const [page] = await Promise.all([withSite(learning), pack && withSite(demo)]);
    if (!pack) console.log('Tāfele nav pārbaudīta: vajag ROUTE_DEMO_PACK=<mape>.');
    console.log('RouteDemo: ģeneratori' + (page ? ', mācību bibliotēka' : '') + (page && pack ? ' un tāfele' : '') + ' kārtībā');
})().catch(error => { console.error(error); process.exit(1); });
