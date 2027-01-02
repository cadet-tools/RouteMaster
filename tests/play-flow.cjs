'use strict';
// RoutePlay no starta koda līdz vadītāja vērtējumam (docs/ROUTEPLAY-STATUS.md): karte no saites otrā telefonā, darbs bez interneta, pārlāde distances vidū,
// kompass ar simulētu sensoru, praktiskie uzdevumi, neitrālais laiks, vecā RouteGo adrese un nodošana. Būve: ROUTE_MAP=1 ROUTE_PLAY_DEMO=1 un īstais dzinējs. Izdomāti dati.
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const { createServer, runAlone } = require('./remote-server.cjs');
const shots = process.env.PLAY_SHOTS;
module.exports = async ({ browser, site }) => {
    const errors = [], pages = [], server = createServer(), CLOUD = 'https://files.example.org/karte.enc'; let cloud = null, hits = 0;
    const open = async options => {
        const context = await browser.newContext({ acceptDownloads: true, ...options }); context.setDefaultTimeout(+process.env.GO_WAIT || 15000); await server.mock(context);
        // Sveša krātuve: fails ir tikai tad, kad vadītājs to tur ielicis.
        await context.route(CLOUD, r => { hits++; return cloud ? r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/octet-stream', body: cloud }) : r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' } }); });
        const page = await context.newPage(); pages.push(page); page.on('pageerror', e => errors.push(page.url().slice(0, 90) + ' ' + e.message)); return page;
    };
    const look = async (page, name) => { assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ': horizontāla pārplūde'); if (shots) await page.screenshot({ path: path.join(shots, 'play-' + name + '.png'), fullPage: !/karte|kompass/.test(name) }); };
    const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ['geolocation'], geolocation: { latitude: 56.9365, longitude: 24.0835, accuracy: 5 }, deviceScaleFactor: shots ? 2 : 1 };
    try { await flow(); } catch (e) { for (const p of pages) console.error(p.url().slice(0, 120), (await p.locator('#main').innerText().catch(() => '')).slice(0, 700)); console.error(errors); throw e; }
    async function flow() {
        // ---- Vadītājs: paraugi un kartes saite
        const leader = await open({ viewport: { width: 1366, height: 900 } });
        await leader.goto(site + 'routeplay/demo/'); await leader.locator('[data-demo=prepare]').click(); await leader.locator('[data-demo-start=full]').waitFor({ timeout: 60000 }); await look(leader, 'paraugi');
        const data = kind => leader.evaluate(kind => { const x = Object.keys(localStorage).filter(k => k.startsWith('route-suite:v1:go-issue:')).map(k => JSON.parse(localStorage.getItem(k))).find(x => x.course.id.startsWith('go-demo-play-' + kind)); return { id: x.id, course: x.course, task: x.task }; }, kind);
        const full = await data('full'), old = await data('old'), score = await data('score'), oldGo = await leader.locator('[data-demo=old] a', { hasText: 'RouteGo lapa' }).getAttribute('href');
        assert.deepEqual([full.task.v, old.task.v], [2, 1]);
        await leader.locator('[data-demo-leader=full]').click(); await leader.locator('[data-go=maplink-file]').waitFor({ state: 'attached' }); assert.equal(await leader.locator('[data-go=place]').count(), 0, 'jaunajai distancei ir tikai RoutePlay');
        const bare = await leader.locator('[data-go=copy]').getAttribute('data-link'); assert.match(bare, /\/routeplay\/(\?ieeja=[\w-]+)?#go=1&task=/);
        await leader.getByText('Nodot karti ar saiti').click();
        await leader.locator('[data-go=maplink]').fill(CLOUD); await leader.locator('[data-go=maplink-check]').click(); await leader.getByText('Vispirms lejupielādē šifrēto failu').waitFor();
        const [sealed] = await Promise.all([leader.waitForEvent('download'), leader.locator('[data-go=maplink-file]').click()]), bytes = fs.readFileSync(await sealed.path()); assert.ok(!bytes.includes('map.participant'), 'krātuvē liek tikai šifrētu failu');
        await leader.locator('[data-go=maplink-check]').click(); await leader.getByText('Fails šajā saitē nav pieejams').waitFor();
        cloud = Buffer.from(bytes); cloud[40] ^= 1; await leader.locator('[data-go=maplink-check]').click(); await leader.locator('[data-go=maplink-note]').getByText('cits vai bojāts fails').waitFor();
        cloud = bytes; await leader.locator('[data-go=maplink-check]').click(); await leader.getByText('Saite strādā un ir starta kodā').waitFor();
        const start = await leader.locator('[data-go=copy]').getAttribute('data-link'); assert.match(start, /&map=[\w-]+$/); await look(leader, 'vaditajs-izdota');
        const sign = (course, name) => '#kp=' + course.id + '.' + course.secrets['p' + name].token, play = site + 'routeplay/';

        // ---- Dalībnieks otrā telefonā
        const runner = await open(phone);
        await runner.goto(play); await look(runner, 'sakums'); await runner.goto(start); await runner.locator('[data-run=name]').fill('Testa Dalībnieks'); await look(runner, 'vards'); await runner.getByRole('button', { name: 'Tālāk' }).click();
        await runner.getByText('Karte vēl nav telefonā').waitFor(); assert.ok(await runner.locator('[data-run=start]').isDisabled(), 'bez kartes startēt nevar'); await look(runner, 'gatavs-bez-kartes');
        assert.ok(await runner.getByText('files.example.org').isVisible(), 'dalībnieks redz, no kurienes ņems karti');
        cloud = null; await runner.locator('[data-run=mapload]').click(); await runner.getByText('Fails šajā saitē nav pieejams').waitFor(); assert.ok(await runner.locator('[data-run=start]').isDisabled());
        cloud = bytes; await runner.locator('[data-run=mapload]').click(); await runner.locator('.go-ready').getByText('Karte ir telefonā.').waitFor(); await runner.getByText('Atzīmēties varēs arī bez interneta').waitFor({ timeout: 60000 }); await look(runner, 'gatavs');
        await runner.locator('[data-run=start]:enabled').click(); await runner.getByText('Starts atzīmēts').waitFor(); await look(runner, 'distance');
        const stored = () => runner.evaluate(id => JSON.parse(localStorage.getItem('routemaster:routego:v1:run:' + id)), full.id), before = hits;
        await runner.waitForTimeout(500); await runner.context().setOffline(true);

        // Bez interneta: nepareiza un sveša zīme, atkārtota zīme, pārlāde distances vidū.
        const mark = async (course, name) => { await runner.goto(play + sign(course, name)); };
        await mark(full.course, '32'); await runner.getByText('Šis nav nākamais punkts').waitFor(); await mark(old.course, '31'); await runner.getByText('Šī zīme ir no distances, kas šajā telefonā nav atvērta').waitFor();
        await runner.goto(play + '#run/' + full.id); await mark(full.course, '31'); await runner.getByText('31 ir atzīmēts').waitFor(); await mark(full.course, '31'); await runner.getByText('Otrreiz to nepieskaita').waitFor();
        await runner.goto('about:blank'); await runner.goto(play + '#run/' + full.id); await runner.locator('.play-next b', { hasText: '32' }).waitFor(); assert.ok(await runner.locator('.go-clock').isVisible(), 'pēc pārlādes bez interneta distance turpinās'); assert.equal(await runner.locator('#net').innerText(), 'Bez interneta');
        // Ar telefona kameru nolasīta zīme atver RouteGo adresi; arī bez interneta tā nonāk RoutePlay.
        await runner.goto(site + 'routego/run/' + sign(full.course, '32')); await runner.waitForURL(/routeplay/); await runner.getByText('32 ir atzīmēts').waitFor();
        await runner.locator('.play-neutral').waitFor(); assert.match(await runner.locator('.play-neutral').innerText(), /pulkstenis stāv vēl 0[45]:/); await look(runner, 'neitralais');

        // Karte bez interneta, instrumenti, nākamais punkts un visa ekrāna skats.
        await runner.locator('[data-tab=map]').click(); await runner.locator('.play-map .leaflet-container, .play-map.leaflet-container, .go-map svg').first().waitFor(); await runner.locator('[data-tool=compass]').click(); await runner.locator('[data-tool=compass][aria-pressed=true]').waitFor(); await look(runner, 'karte');
        // Dzinēja izskata panelis: izvēle paliek šajā telefonā, bet distances atļaujas nemaina.
        await runner.locator('[data-look=compass]').click(); await runner.locator('.go-look input[type=range]').first().fill('40'); await runner.waitForFunction(() => JSON.parse(localStorage.getItem('routemaster:routego:v1:instrument-look'))?.compass?.transparency === 40); await look(runner, 'izskats'); await runner.locator('[data-look=compass]').click(); assert.equal(await runner.locator('.go-look').count(), 0);
        await runner.locator('[data-tool=coordinateScale]').click(); await look(runner, 'noteicejs'); await runner.locator('[data-tool=coordinateScale]').click();
        // Kalkulatori: tikai atļautie, rēķina bez interneta, un iesāktais paliek pēc citas cilnes.
        await runner.locator('[data-tab=calc]').click(); assert.deepEqual(await runner.locator('#rcalc-choice option').evaluateAll(all => all.map(x => x.value)), full.task.r.calc); await runner.locator('.play-calc [name=map]').fill('8'); assert.match(await runner.locator('.rcalc-result').innerText(), /2\s000 m/); await look(runner, 'kalkulators'); for (const width of [390, 320]) { await runner.setViewportSize({ width, height: 844 }); assert.ok(await runner.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'lapa nav platāka par telefonu: ' + width); } await runner.setViewportSize({ width: 390, height: 844 });
        await runner.locator('#rcalc-choice').selectOption('place'); await runner.locator('.rcalc-result').getByText('MGRS').waitFor(); await runner.locator('#rcalc-choice').selectOption('ground'); await runner.locator('.play-calc [name=map]').fill('5'); await runner.locator('[data-tab=map]').click(); await runner.locator('[data-tab=calc]').click(); assert.equal(await runner.locator('.play-calc [name=map]').inputValue(), '5'); await runner.locator('[data-tab=map]').click(); await runner.locator('[data-tool=compass][aria-pressed=true]').waitFor();
        await runner.locator('[data-tool=compass]').click(); await runner.locator('[data-map=next]').click(); await runner.locator('[data-map=full]').click(); await runner.locator('.play-map.full').waitFor(); await runner.waitForTimeout(400); await look(runner, 'karte-pilna'); assert.ok((await runner.locator('.go-map').boundingBox()).height > 500);
        await runner.setViewportSize({ width: 844, height: 390 }); await runner.waitForTimeout(400); await look(runner, 'karte-guless'); await runner.setViewportSize({ width: 390, height: 844 }); await runner.locator('[data-map=full]').click();

        // Kompass: bez sensora virzienu nerāda; ar sensoru rāda; ja dati beidzas, to pasaka.
        const turn = (alpha, absolute = true) => runner.evaluate(([alpha, absolute]) => { const e = new Event(absolute ? 'deviceorientationabsolute' : 'deviceorientation'); Object.assign(e, { alpha, beta: 5, gamma: 2, absolute }); for (let i = 0; i < 12; i++) dispatchEvent(e); }, [alpha, absolute]);
        await runner.locator('[data-tab=compass]').click(); assert.equal(await runner.locator('#heading').innerText(), '–'); const allow = answer => runner.evaluate(answer => { window.DeviceOrientationEvent.requestPermission = async () => answer; }, answer);
        await allow('denied'); await runner.locator('#compass-start').click(); await runner.getByText('Telefons neatļauj lietot kustības sensorus').waitFor(); await allow('granted'); await runner.locator('#compass-start').click(); await turn(200, false); await runner.waitForTimeout(100); assert.equal(await runner.locator('#heading').innerText(), '–', 'nejaušu leņķi par virzienu nerāda');
        await turn(270); await runner.getByText('Sensors strādā').waitFor(); assert.equal(await runner.locator('#heading').innerText(), '90°'); assert.match(await runner.locator('#compass-north').innerText(), /ģeogrāfiskajiem ziemeļiem: 99°/); assert.match(await runner.locator('#compass-north').innerText(), /režģa ziemeļiem: (98|99|100)°/); await runner.locator('[data-rose] svg.vci-compass-image').waitFor(); assert.equal(await runner.locator('[data-rose]').evaluate(x => x.style.transform), 'rotate(-90deg)'); await look(runner, 'kompass');
        await runner.getByText('Sensors vairs nesūta datus').waitFor(); assert.equal(await runner.locator('#heading').innerText(), '–');
        await runner.locator('[data-tab=map]').click(); await runner.locator('[data-map=turn]').click(); await turn(270); 
        // Kartes augšā ir režģa ziemeļi: pret īsto azimutu 99° karti pagriež par konverģenci mazāk. To šeit aprēķina neatkarīgi, (L − 24°) · sin B.
        {
            const [lat, lng] = full.task.p[0].g, want = 99 - (lng - 24) * Math.sin(lat * Math.PI / 180);
            // Telefons datus sūta nepārtraukti; viens sūtījums noslogotā datorā noveco, pirms to paspēj nolasīt.
            let shown; for (let i = 0; i < 40 && !(Math.abs(shown - want) < .02); i++) { await turn(270); await runner.waitForTimeout(100); shown = await runner.evaluate(() => +(document.querySelector('.play-map.turned .go-map')?.style.transform.match(/rotate\(-([\d.]+)deg\)/)?.[1] ?? NaN)); }
            assert.ok(Math.abs(shown - want) < .02, `${shown} / ${want}`);
        }
         await look(runner, 'karte-pagriezta'); await runner.locator('[data-map=turn]').click(); await runner.locator('[data-tab=course]').click();

        // 33 ar GPS: neskaita vāju un tālu mērījumu. Tad obligātais uzdevums.
        const spot = async (name, accuracy, north = 0) => { const g = full.task.p[full.course.stops.findIndex(s => s.pointId === 'p' + name)].g; await runner.context().setGeolocation({ latitude: g[0] + north / 111320, longitude: g[1], accuracy }); };
        await spot('33', 60); await runner.getByText('GPS signāls ir vājš').waitFor(); await spot('33', 5, 60); await runner.getByText('Līdz punktam 33: 60 m').waitFor(); assert.equal(await runner.locator('[data-run=gps]').count(), 0);
        await spot('33', 5); await runner.locator('[data-run=gps]').click(); await runner.locator('.play-action').waitFor(); await look(runner, 'uzdevums'); assert.equal((await stored()).run.visits.length, 4, 'ierašanās saglabāta pirms atbildes');
        await runner.locator('[data-action=done]').click(); await runner.getByText('Ierakstiet skaitli').waitFor(); await runner.locator('[data-action=answer]').fill('90'); await runner.goto('about:blank'); await runner.goto(play + '#run/' + full.id);
        await runner.locator('[data-action=open]').click(); assert.equal(await runner.locator('[data-action=answer]').inputValue(), '90', 'nepabeigta atbilde paliek pēc pārlādes'); await runner.locator('[data-action=done]').click(); await runner.getByText('Uzdevums iesniegts').waitFor();
        await runner.locator('[data-action=again]').click(); await runner.locator('[data-action=answer]').fill('900'); await runner.locator('[data-action=done]').click(); assert.equal(await runner.locator('[data-action=again]').count(), 0, 'atļauti divi mēģinājumi');
        // Rakstīts kods 34, tad 35 ar atliktu uzdevumu.
        await runner.locator('[data-run=code]').click(); await runner.locator('.go-code-input').fill(full.course.secrets.p34.code); await runner.getByRole('button', { name: 'Atzīmēt', exact: true }).click(); await runner.getByText('34 ir atzīmēts').waitFor();
        await mark(full.course, '35'); await runner.locator('.play-action').waitFor(); await runner.locator('[data-action=later]').click(); await runner.locator('[data-action=open]').click(); await runner.locator('[data-action=done]').click();
        await runner.context().setOffline(false); await mark(full.course, 'F'); await runner.getByRole('heading', { name: 'Distance pabeigta' }).waitFor(); await runner.getByText('Rezultāts nosūtīts').waitFor(); await look(runner, 'finiss');
        const mine = await stored(); assert.deepEqual(mine.run.visits.map(v => v.method), ['button', 'qr', 'qr', 'gps', 'code', 'qr', 'qr']); assert.equal(mine.run.actions.length, 3); assert.ok(mine.run.events.some(e => e.k === 'time'), 'laiks salīdzināts ar serveri'); assert.equal(hits, before, 'distances laikā krātuvi vairs neprasa');
        assert.ok(!/"(lat|lng|track)"/.test(JSON.stringify(mine.run)), 'vietu un ceļu neglabā');
        assert.ok(!(await runner.evaluate(() => JSON.stringify(localStorage))).includes(full.course.secrets.p33.code), 'telefonā nav neapmeklēta punkta koda');

        // Vecā RouteGo distance: RouteGo saite paliek RouteGo; tā pati saite RoutePlay; iesākto turpina tur, kur tā sākta.
        await runner.goto(oldGo); await runner.locator('[data-run=name]').waitFor(); assert.match(runner.url(), /routego\/run/); assert.equal(await runner.locator('.play-page').count(), 0);
        await runner.goto(play + new URL(oldGo).hash); await runner.locator('[data-run=name]').fill('Testa Otrais'); await runner.getByRole('button', { name: 'Tālāk' }).click(); await runner.locator('[data-run=start]:enabled').click(); await runner.getByText('Starts atzīmēts').waitFor();
        await runner.goto(oldGo); await runner.waitForURL(/routeplay/); await runner.locator('.play-next b', { hasText: '31' }).waitFor(); // Divas zīmes tūlīt pēc kārtas: neviena nepazūd.
        await runner.evaluate(([a, b]) => { location.hash = a; location.hash = b; }, [sign(old.course, '31'), sign(old.course, '32')]); await runner.getByText('32 ir atzīmēts').waitFor(); await mark(old.course, 'F'); await runner.getByRole('heading', { name: 'Distance pabeigta' }).waitFor();
        assert.equal((await runner.evaluate(id => JSON.parse(localStorage.getItem('routemaster:routego:v1:run:' + id)), old.id)).run.visits.length, 4);
        // Lapa pārzīmējas tieši tad, kad apstrādā nolasīto starta zīmi (piemēram, beidzas gatavības pārbaude): atzīme nepazūd.
        for (const page of ['routego/run/', 'routeplay/']) {
            const p = await open(phone), key = 'routemaster:routego:v1:run:' + old.id; await p.goto(site + page + new URL(oldGo).hash); await p.locator('[data-run=name]').fill('Testa Trešais'); await p.getByRole('button', { name: 'Tālāk' }).click(); await p.locator('[data-run=start]:enabled').waitFor();
            await p.evaluate(([key, sign]) => {
                const real = routeGoModel.pointOf;
                routeGoModel.pointOf = async (...all) => { routeGoModel.pointOf = real; dispatchEvent(new StorageEvent('storage', { key, newValue: '1' })); await new Promise(done => setTimeout(done, 200)); return real(...all); };
                location.hash = sign; dispatchEvent(new StorageEvent('storage', { key, newValue: '1' })); // Adresē jau ir zīme, bet tā vēl nav apstrādāta.
            }, [key, sign(old.course, 'S')]);
            await p.getByText('Starts atzīmēts').waitFor(); assert.equal(await p.evaluate(key => JSON.parse(localStorage.getItem(key)).run.status, key), 'running', page); await p.context().close(); pages.splice(pages.indexOf(p), 1);
        }
        // Jauna distance no RouteGo adreses atveras RoutePlay.
        await runner.goto(site + 'routego/run/' + new URL(start).hash); await runner.waitForURL(/routeplay/); await runner.getByRole('heading', { name: 'Distance pabeigta' }).waitFor();

        // Rogainings komandai ar automātisku GPS atzīmi un kartes failu bez saites.
        await leader.goto(play + 'demo/'); const [file] = await Promise.all([leader.waitForEvent('download'), leader.locator('[data-demo-map=score]').click()]), link = await leader.locator('[data-demo-start=score]').getAttribute('href');
        await runner.goto(link); await runner.locator('[data-run=name]').fill('Testa Komanda'); await runner.locator('[data-run=members]').fill('Viens\nOtrs'); await runner.getByRole('button', { name: 'Tālāk' }).click(); await runner.locator('[data-run=mapfile]').waitFor(); await runner.locator('input[type=file][accept*=json]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') }); await runner.getByText('Kartes fails neatbilst').waitFor();
        // Bez kartes nevar startēt arī ar zīmi (tas pats ceļš ir kodam un GPS); ja karte pazūd pēc starta, to ielādē kartes skatā.
        const state = () => runner.evaluate(id => JSON.parse(localStorage.getItem('routemaster:routego:v1:run:' + id)).run.status, score.id);
        await runner.goto(play + sign(score.course, 'S')); await runner.getByText('Vispirms izvēlieties kartes failu').waitFor(); assert.equal(await state(), 'ready');
        await runner.locator('input[type=file][accept*=json]').setInputFiles(await file.path()); await runner.locator('[data-run=start]:enabled').click({ timeout: 60000 }); await runner.getByText('Starts atzīmēts').waitFor();
        await runner.evaluate(async () => { for (const { name } of await indexedDB.databases()) await new Promise((done, bad) => { const r = indexedDB.open(name); r.onerror = bad; r.onsuccess = () => { const db = r.result, all = [...db.objectStoreNames]; if (!all.length) { db.close(); return done(); } const tx = db.transaction(all, 'readwrite'); all.forEach(x => tx.objectStore(x).clear()); tx.oncomplete = () => { db.close(); done(); }; }; }); });
        await runner.locator('[data-tab=map]').click(); await runner.locator('[data-run=maplost]').waitFor(); assert.equal(await state(), 'running'); assert.equal(await runner.getByText('Distance šajā ierīcē nav atrasta').count(), 0); await look(runner, 'karte-pazudusi');
        await runner.locator('.go-lost input[type=file]').setInputFiles(await file.path()); await runner.locator('.play-map .leaflet-container, .play-map .go-map svg').first().waitFor(); await runner.locator('[data-tab]').first().click();
        const g = score.task.p[score.course.stops.findIndex(s => s.pointId === 'p31')].g; for (let i = 0; i < 9 && !await runner.locator('.play-action').count(); i++) { await runner.context().setGeolocation({ latitude: g[0] + i * 1e-7, longitude: g[1], accuracy: 5 }); await runner.waitForTimeout(1200); }
        await runner.locator('.play-action').getByText('Ziemeļu puse').waitFor(); await runner.getByText('240°').click(); await look(runner, 'izvele'); await runner.locator('[data-action=done]').click();
        await runner.goto(play + sign(score.course, '33')); await runner.locator('.play-order').waitFor(); await runner.getByRole('button', { name: /^Pārvietot zemāk: Izsaukt/ }).click(); await runner.getByRole('button', { name: /^Pārvietot zemāk: Izsaukt/ }).click(); await look(runner, 'seciba'); await runner.locator('[data-action=done]').click();
        await runner.goto(play + sign(score.course, 'F')); await runner.getByRole('dialog').getByRole('button', { name: 'Beigt' }).click(); await runner.getByRole('heading', { name: 'Distance pabeigta' }).waitFor(); await runner.getByText('Rezultāts nosūtīts').waitFor();

        // ---- Vadītājs: rezultāti atnāk paši, posmi, vērtēšana, CSV un vārdu slēpšana
        await leader.goto(site + '#results'); await leader.locator('#go-results').getByText('Testa Komanda').waitFor({ timeout: 60000 }); await leader.locator('#go-results').getByText('Testa Dalībnieks').waitFor();
        await leader.goto(site + 'routego/#' + full.course.id + '/results'); await leader.locator('[data-go=legs]').waitFor(); assert.equal(await leader.locator('.go-board tbody tr').count(), 5); await look(leader, 'vaditajs-rezultati');
        const [csv] = await Promise.all([leader.waitForEvent('download'), leader.locator('[data-go=csv]').click()]), text = fs.readFileSync(await csv.path(), 'utf8'); assert.equal(text.trim().split('\r\n').length, 6); assert.ok(text.includes('Testa Dalībnieks') && text.includes('S > 31 > 32 > 33 > 34 > 35 > F'));
        await leader.locator('[data-go=named]').uncheck(); assert.equal(await leader.locator('#results').getByText('Testa Dalībnieks').count(), 0); await leader.locator('[data-go=named]').check();
        await leader.locator('[data-go=filter-group]').selectOption({ label: 'RoutePlay paraugi · 1. grupa (RoutePlay paraugs)' }); assert.equal(await leader.locator('.go-board tbody tr').count(), 5);
        await leader.locator('.go-board tr', { hasText: 'Testa Dalībnieks' }).getByRole('link', { name: 'Skatīt' }).click(); await leader.locator('[data-go=tasks]').getByText('5 / 10').waitFor(); assert.match(await leader.locator('[data-go=times]').innerText(), /neitrālais: \d\d:\d\d/);
        await leader.locator('[data-review=s6]').fill('4'); await leader.locator('[data-review-save=s6]').click(); await leader.locator('[data-go=tasks]').getByText('9 / 10').waitFor(); await look(leader, 'vaditajs-detalas');
        await leader.goto(site + 'routego/#' + full.course.id + '/results'); await leader.locator('.go-board tr', { hasText: 'Paraugs Zaķis' }).getByText('Pārbaudi').waitFor(); await leader.locator('.go-board tr', { hasText: 'Paraugs Zaķis' }).getByRole('link', { name: 'Skatīt' }).click(); await leader.getByText('telefona pulkstenis pārbīdījies par 04:00').waitFor();

        if (shots) for (const [name, options, lang] of [['en-tumss', { ...phone, colorScheme: 'dark' }, 'EN'], ['plansete', { ...phone, viewport: { width: 820, height: 1180 } }], ['dators', { viewport: { width: 1366, height: 768 } }]]) {
            const p = await open(options); await p.goto(link); if (lang) await p.locator('#language').click(); await p.locator('[data-run=name]').fill('Test'); await p.locator('form button[type=submit]').click(); await p.locator('input[type=file][accept*=json]').setInputFiles(await file.path()); await p.locator('[data-run=start]:enabled').click({ timeout: 60000 }); await p.locator('.play-now').waitFor(); await look(p, name); await p.locator('[data-tab=map]').click(); await p.waitForTimeout(800); await look(p, name + '-karte');
        }
        assert.deepEqual(errors, []);
        console.log('play-flow: OK');
    }
};
if (require.main === module) runAlone(module.exports);
