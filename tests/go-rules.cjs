'use strict';
// Katrs RouteGo distances noteikums atsevišķi: vadītājs to maina ekrānā, mainās tikai tas, un tas nonāk izdotajā versijā.
// Saraksts nāk no modeļa, tāpēc jauns noteikums bez lauka ekrānā šo testu aptur. Būve ar ROUTE_MAP=1 un īsto dzinēju. Izdomāti dati.
const assert = require('node:assert/strict');
const { run } = require('./map-flow.cjs'), { createServer } = require('./remote-server.cjs');
const later = '2031-05-01T10:00', NEXT = {
    mode: 'free', check: 'gps', radiusM: 45, accuracyM: 25, durationMin: 42, limitMin: 55, penalty: 7, dqMin: 33, who: 'team', startBy: 'code', finishBy: 'button', tools: 'compass', showNames: false, showLegend: false, showRoute: false, showPosition: true,
    codeOk: false, wrongOrder: 'block', orderPenalty: 6, earlyFinish: false, attempts: 4, openFrom: '2030-05-01T10:00', openTo: later, graceMin: 8, penaltyEach: 9, missPenalty: 3, dqMissing: 2, showPoints: false, showClock: false, showResult: 'time', rank: 'controls', map: 'none',
    sensorCompass: true, showNext: true, showVisited: true, mapTurn: true, autoGps: true, sound: true, vibrate: false, latePenalty: 6, declination: 9.5, mapScale: 40000, reader: 'manual', north: 'geographic', calc: ['ground', 'time'] };
module.exports = async ({ browser, site }) => {
    const errors = [], server = createServer(), open = async options => { const c = await browser.newContext(options); await server.mock(c); c.setDefaultTimeout(+process.env.GO_WAIT || 15000); const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message)); return p; };
    const leader = await open({ viewport: { width: 1280, height: 800 } });
    await leader.goto(site + 'routemap/');
    await leader.evaluate(() => {
        const p = routeMapModel.blankProject({ id: 'map-rules', name: 'Karte', source: { kind: 'online', layerId: 'osm', georef: 'georeferenced', rights: { display: 'unknown', print: 'unknown', export: 'unknown', attribution: 'Tests' } }, now: new Date().toISOString() });
        p.points = [['S', 56.95, 24.1], ['31', 56.951, 24.101], ['32', 56.952, 24.103], ['F', 56.9505, 24.104]].map(([name, lat, lng], i) => ({ id: 'p' + name, name, role: i ? 'control' : 'start', symbol: 'circle', legend: 'Vieta ' + name, code: '', notes: '', pos: { space: 'wgs84', lat, lng } }));
        p.routes = [{ id: 'rt', name: 'Aplis', pointIds: ['pS', 'p31', 'p32', 'pF'] }]; localStorage.setItem('route-suite:v1:map:map-rules', JSON.stringify(p));
    });
    await leader.goto(site + 'routego/#new'); await leader.reload(); await leader.locator('[data-route=rt]').click(); await leader.getByRole('dialog').getByRole('button', { name: 'Izveidot' }).click(); await leader.locator('.go-stop').nth(3).waitFor();
    const id = new URL(leader.url()).hash.slice(1), course = () => leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-course:' + id)), id);
    const save = async () => { await leader.locator('[data-go=save]').click(); await leader.locator('.go-save').waitFor({ state: 'hidden' }); };
    // Cilvēka darbība: izvēle, ķeksis vai ierakstīts skaitlis.
    const change = async (key, value) => {
        if (key === 'tools') return leader.locator('[data-tool-on=compass]').check();
        if (key === 'calc') { for (const box of await leader.locator('[data-calc]').all()) await box.setChecked(value.includes(await box.getAttribute('data-calc'))); return; }
        const field = leader.locator(`[data-rule=${key}]`); assert.equal(await field.count(), 1, key + ': ekrānā nav lauka');
        if (typeof value === 'boolean') return field.setChecked(value);
        if (await field.evaluate(e => e.tagName) === 'SELECT') return field.selectOption(value);
        await field.fill(String(value)); await field.press('Tab');
    };
    const issue = async () => {
        await leader.goto(site + 'routego/#' + id + '/issue'); await leader.locator('[data-go=issue]').click(); await leader.waitForURL(url => url.hash.startsWith('#issue/')); await leader.locator('[data-go=copy]').waitFor();
        const link = await leader.locator('[data-go=copy]').getAttribute('data-link'), at = new URL(leader.url()).hash.split('/')[1];
        const value = await leader.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:go-issue:' + id)), at); await leader.goto(site + 'routego/#' + id); await leader.locator('[data-rule=mode]').waitFor(); return { link, value };
    };
    // Lauki, kas parādās tikai kopā ar citu izvēli: tā vispirms jāizdara.
    for (const [key, value] of [['check', 'any'], ['map', 'digital'], ['wrongOrder', 'penalty']]) await change(key, value);
    await save();
    const plain = await issue(), keys = await leader.evaluate(() => Object.keys(routeGoModel.DEFAULTS));
    assert.deepEqual([...keys].sort(), Object.keys(NEXT).sort(), 'katram noteikumam ir pārbaude');
    // Lauki, kas pazūd līdz ar izvēli, ir pirms tās.
    // Vēlāk pieliktie noteikumi (`BASE2`) ir atsevišķi beigās: ar tiem ieraksts kļūst par 2. versiju.
    const last = ['wrongOrder', 'mode', 'map'], play = await leader.evaluate(() => !!routeGoKit.play), PLAY = ['sensorCompass', 'mapTurn', 'declination', 'calc'], added = await leader.evaluate(() => Object.keys(routeGoModel.BASE2)), fresh = added.filter(k => play || !PLAY.includes(k));
    if (!play) for (const key of PLAY) assert.equal(await leader.locator(`[data-rule=${key}]`).count(), 0, key + ': bez RoutePlay to nepiedāvā');
    const order = [...keys.filter(k => !last.includes(k) && !added.includes(k)), ...last], early = {};
    for (const key of order) {
        const before = (await course()).rules; if (key === 'mode') Object.assign(early, await issue());
        await change(key, NEXT[key]); await save(); await leader.reload(); await leader.locator('[data-rule=mode]').waitFor();
        const after = (await course()).rules, want = key === 'tools' ? ['compass'] : /^open/.test(key) ? new Date(NEXT[key]).getTime() : NEXT[key];
        assert.deepEqual(after, { ...before, [key]: want }, key + ': mainās tikai šis noteikums'); assert.notDeepEqual(before[key], want, key);
    }
    // Pietura: punkti, piezīme, atzīmēšanās, attālums, obligāts KP.
    await change('mode', 'score'); await leader.locator('[data-stop=s2] summary').click(); await leader.locator('[data-stop-check=p31]').selectOption('any'); await leader.locator('[data-stop-radius=p31]').fill('70'); await leader.locator('[data-stop-radius=p31]').press('Tab'); await leader.locator('[data-stop-must=p31]').check();
    await leader.getByLabel('Punkti par 31').fill('15'); await leader.getByLabel('Punkti par 31').press('Tab'); await leader.getByLabel('Piezīme izvietotājam: 31').fill('Pie celma'); await save();
    const stops = (await course()).stops; assert.deepEqual(stops[1], { stopId: 's2', pointId: 'p31', role: 'control', points: 15, note: 'Pie celma', action: null, check: 'any', radiusM: 70, must: true }); assert.equal(stops[2].must, false);

    // Izdotā versija patur savus noteikumus, un dalībnieka uzdevumā ir tieši tie.
    const [one, two] = [plain.value, early.value]; assert.deepEqual([one.course.rules.penalty, two.course.rules.penalty, (await course()).rules.penalty], [1, 7, 7]);
    for (const [key, value] of Object.entries(two.task.r)) assert.deepEqual(value, two.course.rules[key], 'uzdevumā: ' + key);
    assert.deepEqual([one.task.p[1].n, one.task.p[1].l, two.task.p[1].n, two.task.p[1].l], ['31', 'Vieta 31', '', '']); assert.deepEqual([one.task.mp.t, two.task.mp.t], [[], ['compass']]);
    const shown = task => { const o = JSON.stringify(task.mp.m); return [task.mp.m.points.length, (task.mp.m.route || task.mp.m.routes || []).length > 0, o.includes('"31"')]; };
    assert.deepEqual(shown(one.task), [4, true, true]); assert.equal(shown(two.task)[0], 0); assert.equal(shown(two.task)[1], false);

    // Telefons: starts tikai no norādītā laika. Tad tā pati distance ar starta kodu, komandu un paslēptu laiku.
    const phone = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ['geolocation'], geolocation: { latitude: 56.95, longitude: 24.1, accuracy: 5 } });
    const secrets = (await course()).secrets, sign = p => phone.goto(early.link.split('#')[0] + '#kp=' + id + '.' + secrets[p].token);
    const join = async link => { await phone.goto(link); await phone.locator('[data-run=name]').fill('Testa Komanda'); await phone.locator('[data-run=members]').fill('Pirmais\nOtrais'); await phone.getByRole('button', { name: 'Tālāk' }).click(); await phone.getByRole('heading', { name: 'Gatavība' }).waitFor(); };
    await join(early.link); assert.equal(await phone.locator('[data-run=start]').innerText(), 'Skenēt starta zīmi'); await sign('pS'); await phone.getByText('Startēt varēs no').first().waitFor();
    for (const [key, value] of [['openFrom', ''], ['map', 'digital'], ['mode', 'order']]) await change(key, value);
    await save(); const third = await issue(); await join(third.link); await phone.locator('[data-run=start]:enabled').waitFor(); await phone.getByText('tā nāk no interneta').waitFor(); assert.equal(await phone.getByText('Karte ir šajā telefonā').count(), 0);
    // Lapa pārzīmējas tieši tad, kad apstrādā starta zīmi (piemēram, beidzas gatavības pārbaude): atzīme nepazūd un nenonāk citā versijā.
    await phone.evaluate(([id, hash]) => {
        const key = 'routemaster:routego:v1:run:' + id, again = () => dispatchEvent(new StorageEvent('storage', { key, newValue: '1' })), real = routeGoModel.pointOf;
        routeGoModel.pointOf = async (...all) => { routeGoModel.pointOf = real; again(); await new Promise(done => setTimeout(done, 200)); return real(...all); };
        location.hash = hash; again();
    }, [third.value.task.id, '#kp=' + id + '.' + secrets.pS.token]);
    await phone.getByText('Starts atzīmēts').waitFor(); assert.equal(await phone.evaluate(id => JSON.parse(localStorage.getItem('routemaster:routego:v1:run:' + id)).run.status, third.value.task.id), 'running');
    assert.equal(await phone.locator('.go-clock').isVisible(), false);
    assert.equal(await phone.locator('[data-run=code]').count(), 0); await phone.getByRole('button', { name: 'Atvērt karti' }).click(); await phone.locator('[data-tool=compass]').waitFor(); assert.equal(await phone.locator('[data-tool]').count(), 1);
    await phone.getByRole('button', { name: 'Beigt agrāk' }).click(); await phone.getByRole('dialog').getByRole('button', { name: 'Beigt agrāk' }).click(); await phone.getByRole('heading', { name: 'Distance beigta agrāk' }).waitFor(); assert.equal(await phone.locator('.go-progress').count(), 0, 'pēc finiša tikai laiks un skaits');
    // Katrs vēlāk pieliktais noteikums pa vienam: mainās tikai tas, ieraksts kļūst par 2. versiju, un pēc atcelšanas ir tāds pats kā iepriekš.
    await change('check', 'any'); await change('showPoints', true); await leader.locator('[data-tool-on=coordinateScale]').check(); await save(); const base = await course(); assert.equal(base.v, 1); assert.ok(!added.some(k => k in base.rules), 'bez jaunajām iespējām ieraksts paliek agrākajā formātā');
    const full = rules => leader.evaluate(r => ({ ...routeGoModel.DEFAULTS, ...r }), rules);
    for (const key of fresh) {
        const before = await full(base.rules); await change(key, NEXT[key]); await save(); const next = await course();
        assert.equal(next.v, 2, key); assert.deepEqual(next.rules, { ...before, [key]: NEXT[key] }, key + ': mainās tikai šis noteikums'); assert.equal(await leader.locator('[data-go=play-only]').count(), +play);
        await change(key, before[key]); await save(); assert.deepEqual((await course()).rules, base.rules, key + ': atcelts');
    }
    for (const key of fresh) await change(key, NEXT[key]);
    for (const [name, value] of [['neutral', '3'], ['by', '20']]) { const box = leader.locator(`[data-stop-${name}=s2]`); await box.fill(value); await box.press('Tab'); }
    assert.equal(await leader.locator('[data-stop-action=s2]').count(), +play); await save(); const own = (await course()).stops[1]; assert.deepEqual([own.neutralMin, own.byMin], [3, 20]);
    const newest = await issue(), { task } = newest.value; assert.match(newest.link, play ? /\/routeplay\/#go=1&task=/ : /\/routego\/run\/#go=1&task=/);
    for (const key of fresh) if (!['mapScale', 'reader'].includes(key)) assert.deepEqual(task.r[key], NEXT[key], 'uzdevumā: ' + key);
    assert.deepEqual([task.v, task.nt, task.lt, task.mp.s, task.mp.r, task.mp.i?.toSorted().join()], [2, { 1: 3 }, { 1: 20 }, 40000, { m: 'manual' }, '0,1,2,3'], 'mērogs, noteicējs un punktu kārtība ir uzdevumā'); assert.ok(!('mapScale' in task.r) && !('reader' in task.r));
    assert.deepEqual(errors, []);
    console.log('go-rules: OK (' + keys.length + ' noteikumi)');
};
if (require.main === module) run(module.exports);
