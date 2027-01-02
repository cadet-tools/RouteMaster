'use strict';
// Distances veidi RoutePlay lapā un to rezultāts vadītājam: brīva secība, secības sods, obligāti visi punkti, rogainings ar kavējumu, starts ar zīmi un finišs ar pogu, vairāki
// mēģinājumi, starta laika robežas, diskvalifikācija, slēpts pulkstenis un rezultāts, viens punkts divreiz. Sagaidāmos punktus aprēķina ar roku, nevis ar programmu.
// Visa distance ir bez interneta; stundas un minūtes pārlec ar simulētu pulksteni. Būve: ROUTE_MAP=1 ROUTE_PLAY_DEMO=1 un īstais dzinējs. Izdomāti dati.
const assert = require('node:assert/strict');
const { createServer, runAlone } = require('./remote-server.cjs');
module.exports = async ({ browser, site }) => {
    const errors = [], server = createServer(), play = site + 'routeplay/';
    const open = async options => { const c = await browser.newContext(options); c.setDefaultTimeout(+process.env.GO_WAIT || 15000); await server.mock(c); const page = await c.newPage(); page.on('pageerror', e => errors.push(e.message)); return page; };
    const lead = await open({ viewport: { width: 1280, height: 900 } }); await lead.goto(play + 'demo/'); await lead.locator('[data-demo=prepare]').click(); await lead.locator('[data-demo-start=old]').waitFor({ timeout: 60000 });
    const maker = await lead.context().newPage(); await maker.goto(play + 'demo/'); await maker.locator('[data-demo-start=old]').waitFor();
    // Distance no tās pašas paraugu kartes: `rules` un punkti (`points`), kas citādi nekā parastā distancē.
    const course = (kind, rules, points = {}, twice = '') => maker.evaluate(async ([kind, rules, points, twice, base]) => {
        const model = routeGoModel, store = routeGoStore.create(localStorage), demo = store.issues().find(x => x.course.id.startsWith('go-demo-play-' + kind)), version = routeMapStore.create({ storage: localStorage }).version(demo.course.map.publishedMapId);
        const c = model.newCourse({ name: 'Veids', published: version, routeId: demo.course.map.routeId, now: new Date().toISOString(), rules: { map: 'paper', durationMin: 30, ...rules } });
        for (const s of c.stops) if (points[s.pointId.slice(1)] !== undefined) s.points = points[s.pointId.slice(1)];
        if (twice) c.stops.splice(-1, 0, { ...c.stops.find(s => s.pointId === 'p' + twice), stopId: 's-again' });
        store.add(c); const x = await store.newIssue(c.id, { snapshot: version.snapshot, context: demo.context, inbox: null, places: null, map: null });
        return { id: x.id, course: x.course, hash: '#go=1&task=' + await routeGoKit.packObj(x.task) };
    }, [kind, rules, points, twice, play]);
    const later = () => { const real = Date.now; let add = +(sessionStorage.getItem('later') || 0); Date.now = () => real() + add * 1000; window.later = s => { add += s; sessionStorage.setItem('later', add); }; const ask = window.fetch; window.fetch = (url, o) => o?.method === 'HEAD' ? Promise.reject(TypeError('bez interneta')) : ask(url, o); };
    /** Dalībnieks: `steps` ir zīmes ("31"), kodi ("=31"), pārlēktas sekundes (skaitlis) vai funkcija. Atdod lapu un rezultāta kodu. */
    const go = async (x, name, steps, { members, start = true } = {}) => {
        const page = await open({ viewport: { width: 390, height: 844 }, hasTouch: true }); await page.addInitScript(later); await page.goto(play + x.hash); await page.locator('[data-run=name]').fill(name); if (members) await page.locator('[data-run=members]').fill(members);
        await page.getByRole('button', { name: 'Tālāk' }).click(); await page.locator('.go-ready li').first().waitFor(); await page.locator('[data-run=start]:enabled').waitFor({ timeout: 60000 }); await page.context().setOffline(true);
        const secret = n => x.course.secrets['p' + n], run = { page, sign: n => page.evaluate(h => { location.hash = h; }, '#kp=' + x.course.id + '.' + secret(n).token), marks: () => page.evaluate(id => JSON.parse(localStorage.getItem('routemaster:routego:v1:run:' + id)).run.visits.length, x.id) };
        if (start) { await page.locator('[data-run=start]').click(); await page.getByText('Starts atzīmēts').waitFor(); }
        for (const step of steps) {
            if (typeof step === 'number') { await page.evaluate(s => later(s), step); continue; }
            if (typeof step === 'function') { await step(run); continue; }
            const before = await run.marks(); if (step[0] === '=') { await page.locator('[data-run=code]').click(); await page.locator('.go-code-input').fill(secret(step.slice(1)).code); await page.getByRole('button', { name: 'Atzīmēt', exact: true }).click(); } else await run.sign(step);
            for (let i = 0; i < 60 && await run.marks() === before; i++) await page.waitForTimeout(50); assert.equal(await run.marks(), before + 1, name + ': ' + step);
        }
        return run;
    };
    const confirm = name => async ({ page }) => { await page.getByRole('dialog').getByRole('button', { name, exact: true }).click(); }, finished = ({ page }) => page.getByRole('heading', { name: /Distance (pabeigta|beigta agrāk)/ }).waitFor();
    const text = ({ page }) => page.locator('[data-run=copy]').getAttribute('data-link');
    let queue = Promise.resolve(); // Vadītājs saņem pa vienam.
    const receive = (x, run, name, percent) => queue = queue.then(async () => {
        const code = await text(run); if (!/#inbox$/.test(lead.url())) await lead.goto(site + '#inbox'); await lead.locator('#intake [name=code]').fill(code); await lead.locator('#intake button').first().click(); await lead.getByText(new RegExp(name + ' · ' + percent + '%')).first().waitFor(); await run.page.context().close();
    });
    const scores = async x => { await queue; const page = await lead.context().newPage(); await page.goto(site + 'routego/'); const out = await page.evaluate(id => { const course = routeGoStore.create(localStorage).issue(id).course; return JSON.parse(localStorage.getItem('route-suite:v1:go-results:' + id)).results.map(r => { const s = routeGoModel.score(course, r.result || r.data || r); return [s.status, s.total, s.max, s.suspicious]; }); }, x.id); await page.close(); return out; };

    const cases = [
        ['brīva secība pretēji', async () => { const x = await course('old', { mode: 'free' }), r = await go(x, 'Testa Brīvs', ['32', 200, '=31', 'F', finished]); await receive(x, r, 'Testa Brīvs', 100); return [x, [['ok', 2, 2, 0]]]; }],
        // 2 punkti, 31 pēc 32: viens sods 1 punkts.
        ['secības sods', async () => { const x = await course('old', { wrongOrder: 'penalty', orderPenalty: 1 }), r = await go(x, 'Testa Secība', ['32', async ({ page }) => { await page.getByText('Secība nav pareiza, tāpēc būs sods').waitFor(); }, '31', 'F', finished]); await receive(x, r, 'Testa Secība', 50); return [x, [['ok', 1, 2, 0]]]; }],
        ['finišs tikai ar visiem', async () => {
            const x = await course('old', { earlyFinish: false }), r = await go(x, 'Testa Visi', ['31', async run => { await run.sign('F'); await run.page.getByText('Trūkst 32').waitFor(); assert.equal(await run.marks(), 2); await run.sign('31'); await run.page.getByText('Otrreiz to nepieskaita').waitFor(); }, '32', 'F', finished]);
            await receive(x, r, 'Testa Visi', 100); return [x, [['ok', 2, 2, 0]]];
        }],
        // 10 + 30 = 40 no 90; laiks 30 min, finišs pēc 32 min 30 s: trīs iesāktas minūtes pa 5 punktiem, paliek 25 (28 %).
        ['rogainings ar kavējumu', async () => { const x = await course('score', { mode: 'score', penalty: 5, who: 'team' }, { 31: 10, 32: 20, 33: 30, 34: 20, 35: 10 }), r = await go(x, 'Testa Komanda', ['33', 900, '31', 1050, async run => { await run.sign('F'); await confirm('Beigt')(run); }, finished], { members: 'Pirmais\nOtrais' }); await receive(x, r, 'Testa Komanda', 28); return [x, [['late', 25, 90, 0]]]; }],
        ['starts ar zīmi, finišs ar pogu, bez kodiem', async () => {
            const x = await course('old', { startBy: 'code', finishBy: 'button', codeOk: false }), r = await go(x, 'Testa Zīme', [async run => { assert.match(await run.page.locator('[data-run=start]').innerText(), /Skenēt/); await run.sign('31'); await run.page.getByText('vēl nav sākta').waitFor(); assert.equal(await run.marks(), 0); }, 'S', async ({ page }) => { assert.equal(await page.locator('[data-run=code]').count(), 0); assert.equal(await page.locator('[data-run=finish]').count(), 0, 'finiša poga tikai beigās'); }, '31', '32', async run => { await run.page.locator('[data-run=finish]').click(); await confirm('Beigt')(run); }, finished], { start: false });
            await receive(x, r, 'Testa Zīme', 100); return [x, [['ok', 2, 2, 0]]];
        }],
        ['divi mēģinājumi', async () => {
            const x = await course('old', { attempts: 2 }), r = await go(x, 'Testa Atkārto', ['31', async ({ page }) => { await page.locator('[data-run=retire]').click(); }, confirm('Beigt agrāk'), finished]), first = await text(r), { page } = r;
            await page.locator('[data-run=again]').click(); await confirm('Jauns mēģinājums')(r); await page.locator('[data-run=name]').fill('Testa Atkārto'); await page.getByRole('button', { name: 'Tālāk' }).click(); await page.locator('[data-run=start]:enabled').click({ timeout: 60000 }); await page.getByText('Starts atzīmēts').waitFor();
            for (const n of ['31', '32', 'F']) { const was = await r.marks(); await r.sign(n); for (let i = 0; i < 60 && await r.marks() === was; i++) await page.waitForTimeout(50); } await finished(r); assert.equal(await page.locator('[data-run=again]').count(), 0, 'trešā mēģinājuma nav'); assert.notEqual(await text(r), first);
            await (queue = queue.then(async () => { if (!/#inbox$/.test(lead.url())) await lead.goto(site + '#inbox'); await lead.locator('#intake [name=code]').fill(first); await lead.locator('#intake button').first().click(); await lead.getByText(/Testa Atkārto · 50%/).first().waitFor(); })); await receive(x, r, 'Testa Atkārto', 100); return [x, [['ok', 2, 2, 0], ['retired', 1, 2, 0]]];
        }],
        ['starta laika robežas', async () => {
            const now = Date.now(), early = await course('old', { openFrom: now + 3600000 }), shut = await course('old', { openTo: now + 3600000 });
            const a = await go(early, 'Testa Agri', [async ({ page }) => { await page.locator('[data-run=start]').click(); await page.getByText(/^Startēt varēs no/).waitFor(); }, 3700, async ({ page }) => { await page.locator('[data-run=start]').click(); await page.getByText('Starts atzīmēts').waitFor(); }], { start: false }); await a.page.context().close();
            const b = await go(shut, 'Testa Vēlu', [3700, async ({ page }) => { await page.locator('[data-run=start]').click(); await page.getByText(/^Starta laiks beidzās/).waitFor(); }], { start: false }); assert.equal(await b.marks(), 0); await b.page.context().close();
        }],
        ['diskvalifikācija un slēpts rezultāts', async () => { const x = await course('old', { dqMissing: 1, showClock: false, showResult: 'none' }), r = await go(x, 'Testa Slēpts', ['31', async run => { assert.equal(await run.page.locator('.go-clock').isVisible(), false); await run.sign('F'); await confirm('Beigt')(run); }, finished, async ({ page }) => { assert.equal(await page.locator('.go-clock').count(), 0); assert.equal(await page.getByText('Apmeklēti kontrolpunkti').count(), 0); assert.equal(await page.getByText('Nav apmeklēti').count(), 0); }]); await receive(x, r, 'Testa Slēpts', 0); return [x, [['dq', 0, 2, 0]]]; }],
        ['viens punkts divreiz', async () => { const x = await course('old', {}, {}, '31'), r = await go(x, 'Testa Aplis', ['31', '32', '31', 'F', finished]); await receive(x, r, 'Testa Aplis', 100); return [x, [['ok', 3, 3, 0]]]; }]
    ];
    const failed = [], check = [], list = [...cases];
    await Promise.all([0, 1, 2].map(async () => { for (let next; (next = list.shift());) try { const out = await next[1](); if (out) check.push([next[0], ...out]); } catch (e) { failed.push(next[0]); queue = queue.catch(() => {}); console.error(next[0] + ': ' + e.stack.split('\n').filter(x => x.trim()).slice(0, 7).join('\n')); } }));
    for (const [name, x, want] of check) assert.deepEqual((await scores(x)).sort(), want.sort(), name);
    assert.deepEqual(failed, []); assert.deepEqual(errors, []);
    console.log('play-types: OK (' + cases.length + ' veidi)');
};
if (require.main === module) runAlone(module.exports);
