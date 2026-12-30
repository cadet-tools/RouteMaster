'use strict';
// The guide (apps/guide, docs/USER-GUIDE.md) followed the way a leader does it: the highlighted element is pressed with the
// mouse where the ring is, fields are typed into, «Tālāk» is pressed on the card. A step whose element is missing or covered
// fails the test, so a renamed button cannot leave the guide behind. Then what the description field suggests, and who sees it.
const assert = require('node:assert/strict');
const path = require('node:path');
const { createServer, runAlone } = require('./remote-server.cjs');

const shots = process.env.ROUTE_SHOTS;
// What people write and what must be suggested, in the order of work. ^ = needed first, because nothing is there yet.
const PHRASES = [
    ['nosūtīt mājasdarbu klasei', ['run-remote']],
    ['gribu savu pdf karti ar mācību režģi', ['map-own', 'map-simgrid']],
    ['pirmo reizi sākt uzdevumu klasē', ['first-task']],
    ['strādāt telefonā un datorā', ['drive']],
    ['izdrukāt karti bez punktiem', ['^map-online', 'map-print']],
    ['printeris drukā nepareizi', ['printer']],
    ['kamera nestrādā', ['no-camera']],
    ['skolēna darbs ir bloķēts', ['^card', 'incident']],
    ['excel ar atzīmēm', ['^receive', 'export']],
    ['ka izveidot kartiti', ['card']],
    ['kā mainīt valodu uz angļu', ['settings']],
    ['Send homework to a class', ['activity', 'run-remote']],
    ['use my pdf map and print it', ['map-own', 'map-print']],
    ['augstuma grafiks pa takām', ['^map-online', 'map-path']],
    ['mainīt režģa krāsu', ['^map-online', 'map-look']],
    ['noņemt maršrutu no kartes', ['^map-online', 'map-lines']],
    ['hide the route lines on the map', ['^map-online', 'map-lines']],
    ['sagatavot maršruta kartīti', ['card']],
    ['koordinātu noteicēja mērogs', ['^card', 'reader']],
    ['aprēķināt pārsoļus', ['tools-calc']],
    ['atvērt studio karti tāfelē', ['demo-map']],
    ['lielas pogas projektoram', ['demo-board']],
    ['izstāstīt teoriju par azimutu', ['demo-topic']],
    ['uzdot topogrāfijas treniņu', ['lab-assign']],
    ['asdf qwer', []]
];

module.exports = async ({ browser, site }) => {
    const server = createServer(), errors = [], began = Date.now();
    const open = async (options = {}) => {
        const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true, ...options });
        ctx.setDefaultTimeout(8000); await server.mock(ctx);
        await ctx.route(/^https:\/\/(?!script\.google)/, route => route.abort());
        const page = await ctx.newPage(); page.on('pageerror', e => errors.push(page.url() + ' ' + e.message)); page.on('dialog', d => d.accept());
        return { ctx, page };
    };
    const shot = (page, name) => shots ? page.screenshot({ path: path.join(shots, 'guide-' + name + '.png') }) : null;
    const card = page => page.locator('.rg-tour .rg-card');
    const settle = page => page.waitForFunction(() => { if (typeof routeGuide === 'undefined') return false; const c = document.querySelector('.rg-card'), t = routeGuide.at(); return c && t && c.dataset.step === t.i + '.' + t.s && c.dataset.mode !== 'wait'; });

    // Goes through one scenario. `type` fills the field of a step, `extra` does what the step leaves to the person.
    async function follow(page, id, { type = {}, extra = {}, start } = {}) {
        const steps = await page.evaluate(id => routeGuideContent.scenarios.find(x => x.id === id).steps.map(q => ({ act: q.act, done: !!q.done, lv: q.do[0] })), id);
        if (start) await start(); else { await page.goto(site + '#guide/' + id); await page.reload(); await page.locator(`.page-head [data-guide-start="${id}"]`).click(); }
        const log = [];
        for (let guard = 0; guard < steps.length * 3 + 6; guard++) {
            await settle(page);
            const at = await page.evaluate(() => ({ s: routeGuide.at()?.s, id: routeGuide.at()?.q[routeGuide.at().i], mode: document.querySelector('.rg-card')?.dataset.mode }));
            if (at.mode === 'end') { log.push('end'); break; }
            const q = steps[at.s], name = `${id} ${at.s + 1}. «${q.lv}»`;
            log.push(at.s + ':' + at.mode); if (process.env.GUIDE_LOG === '2') console.log(Math.round((Date.now() - began) / 1000), name, at.mode);
            if (at.mode === 'away') { await card(page).locator('[data-rg=open]').click(); await page.waitForTimeout(500); continue; }
            if (at.mode === 'lost') { if (!q.done) await shot(page, 'FAIL'); assert.ok(q.done, name + ' is not on the page: ' + page.url()); await card(page).locator('[data-rg=next]').click(); continue; }
            // The page may still move or be drawn again: the ring has to stand still on the screen.
            const r = await page.evaluate(async () => {
                let last = '', still = 0;
                for (let i = 0; i < 50; i++) {
                    const e = document.querySelector('.rg-ring'), b = e?.getBoundingClientRect(), now = b && !e.hidden && b.top >= 0 && b.top < innerHeight - 20 ? [b.x, b.y, b.width, b.height].map(Math.round).join() : '';
                    if (now && now === last) { if (++still > 5) return { x: b.x, y: b.y, w: b.width, h: b.height }; } else still = 0;
                    last = now; await new Promise(done => setTimeout(done, 50));
                }
                return null;
            });
            if (!r) await shot(page, 'FAIL');
            assert.ok(r, name + ': no ring');
            if (shots) await shot(page, id + '-' + (at.s + 1));
            if (extra[at.s]) { await extra[at.s](page); await page.waitForTimeout(300); if (await page.evaluate(() => routeGuide.at()?.s) !== at.s) continue; }
            if (q.act === 'click' || q.act === 'form') {
                assert.equal(at.mode, 'ok', name + ' is not active');
                await page.mouse.click(r.x + r.w / 2, r.y + r.h / 2);
                await page.waitForFunction(([s, id]) => { try { const t = routeGuide.at(); return t && (t.s !== s || t.q[t.i] !== id); } catch { return false; } }, [at.s, id]).catch(() => { throw Error(name + ': pressing the ring did not press the button'); });
                continue;
            }
            if (type[at.s] !== undefined) { await page.mouse.click(r.x + Math.min(40, r.w / 2), r.y + r.h / 2); await page.keyboard.press('Control+A'); await page.keyboard.type(type[at.s]); }
            await card(page).locator('[data-rg=next]').click();
        }
        assert.equal(log.at(-1), 'end', id + ' did not reach the end: ' + log.join(' '));
        await card(page).locator('.rg-btns [data-rg=close]').click();
        assert.equal(await page.locator('.rg-tour').count(), 0);
        assert.ok(await page.evaluate(id => JSON.parse(localStorage.getItem('route-suite:v1:guide')).done[id], id), id + ' is marked as completed');
        return log;
    }

    // 1. A new leader: the notice, the description field, the old address.
    const { ctx, page } = await open();
    await page.goto(site + '#overview');
    await page.locator('.rg-hello a.button').waitFor(); await shot(page, 'hello');
    assert.ok(await page.evaluate(() => routeNotices && JSON.parse(localStorage.getItem('route-suite:v1:notices')).items.some(x => x.id === 'guide-hello')), 'the bell has the notice');
    await page.locator('.rg-hello a.button').click();
    await page.locator('#rg-q').waitFor(); await shot(page, 'page');
    await page.goto(site + '#overview'); await page.locator('.hero').waitFor();
    assert.equal(await page.locator('.rg-hello').count(), 0, 'the notice is shown until the guide is opened');
    await page.goto(site + '#help'); await page.locator('#rg-q').waitFor(); assert.match(page.url(), /#guide$/);
    assert.equal(await page.getByText('Instrukcija', { exact: true }).count(), 0, 'there is one guide');
    const known = await page.evaluate(() => routeGuide.scenarios.map(x => x.id)), maps = known.includes('map-own'); // the published build can be without maps
    for (const [text, wanted] of PHRASES) if (wanted.every(x => known.includes(x.replace('^', '')))) assert.deepEqual(await page.evaluate(x => routeGuide.evaluate(x).plan.map(p => (p.before ? '^' : '') + p.id), text), wanted, text);
    assert.deepEqual(await page.evaluate(() => { const x = routeGuide.evaluate('skriešana mežā ar gps'); return [x.later.map(p => p.name), x.plan.map(p => p.id).filter(id => id === 'go-course')]; }), known.includes('go-course') ? [[], ['go-course']] : [['RouteGo'], []], 'what the tool cannot do yet is said');
    // Kartīti var izveidot ar roku vai no kartes: abi ceļi ir redzami un sākami.
    if (known.includes('map-card')) {
        await page.locator('#rg-q').fill('sagatavot maršruta kartīti'); await page.locator('.rg-ask button[type=submit]').click();
        await page.locator('.rg-or [data-guide-start="map-card"]').waitFor(); await shot(page, 'or');
    }
    await page.locator('#rg-q').fill('sava pdf karte <b>ar</b> mācību režģi un nosūtīt attālināti'); await page.locator('.rg-ask button[type=submit]').click();
    await page.locator('.rg-plan li').nth(maps ? 2 : 0).waitFor(); await shot(page, 'plan');
    assert.equal(await page.locator('.rg-answer b b').count(), 0, 'the text is never HTML');
    // Both languages of every text, and the document has everything.
    const holes = await page.evaluate(() => { const bad = [], pair = (v, where) => { if (!Array.isArray(v) || v.length !== 2 || v.some(x => typeof x !== 'string' || !x.trim())) bad.push(where); };
        for (const x of routeGuideContent.scenarios) { pair(x.title, x.id); pair(x.goal, x.id); (x.notes || []).forEach(n => pair(n, x.id)); (x.steps || []).forEach(q => { pair(q.do, x.id); pair(q.why, x.id); }); if (!x.steps && !x.notes) bad.push(x.id); if (!routeGuideContent.blocks.some(b => b.id === x.block)) bad.push(x.id); } return bad; });
    assert.deepEqual(holes, []);
    await page.goto(site + '#guide/document'); await page.locator('.rg-doc').first().waitFor();
    assert.equal(await page.locator('.rg-doc article').count(), await page.evaluate(() => routeGuide.scenarios.length));

    // 2. The whole first task by the guide, then the participant's work.
    await follow(page, 'tour');
    await follow(page, 'first-task', { type: { 0: 'Pēc ceļveža', 1: 'Ceļveža grupa', 3: 'Ceļveža kartīte', 7: '45' }, extra: {
        8: async p => { await p.locator('[data-route-time-form] [name=prep]').fill('0'); },
        10: async p => { await p.waitForFunction(() => /#task=/.test(assignmentLink)); first = await p.evaluate(() => assignmentLink); }
    } });
    assert.match(await page.evaluate(() => JSON.parse(localStorage.getItem('route-suite:v1:master')).activities[0].name), /Pēc ceļveža/);
    const learner = await ctx.newPage();
    await learner.goto(first);
    await learner.waitForFunction(() => typeof page !== 'undefined' && !!publicTask && !document.body.classList.contains('starting') && !!document.querySelector('#main .tutorial'));
    assert.equal(await learner.evaluate(() => typeof routeGuide), 'undefined', 'the participant has no guide');
    await learner.evaluate(() => { while (tutorialStep < tutorialSteps().length - 1) { tutorialSolve(); tutorialNext(); } tutorialAgree = true; tutorialCalcOpened = true; render(); });
    await learner.locator('[data-a=tutorialNext]').click(); await learner.waitForFunction(() => tutorialDone);
    await learner.evaluate(() => { name = 'Anna Paraugs'; studentGroup = 'Ceļveža grupa'; studentSchool = 'Testa skola'; studentIns = 'Ilze Ozola'; saveDraft(true); submit(); });
    await learner.waitForFunction(() => subview === 'sent' && !!packetLink);
    const work = await learner.evaluate(() => packetLink);
    await learner.close();

    // 3. Every other scenario that needs no map, no file and no received work.
    const only = process.env.GUIDE_ONLY?.split(',');
    const run = async (id, options) => { if (!only || only.includes(id)) { const log = await follow(page, id, options).catch(async e => { await shot(page, 'FAIL'); throw e; }); if (process.env.GUIDE_LOG) console.log(id, Math.round((Date.now() - began) / 1000) + ' s', log.join(' ')); } };
    await run('activity', { type: { 0: 'Otrā', 3: 'Otrā grupa' } });
    await run('card', { type: { 1: 'Kartīte pēc ceļveža' } });
    await run('grading'); await run('columns'); await run('simulate');
    await run('run-remote', { type: { 0: 'Attālināti' }, extra: { 5: async p => { await p.locator('#assign [name=newGroup]').fill('Tālā grupa'); } } });
    await run('incident'); await run('colleague');
    await run('receive', { extra: { 1: async p => { await p.locator('#intake [name=code]').fill(work); await p.locator('#intake button').first().click(); await p.waitForFunction(() => Object.keys(localStorage).some(k => k.startsWith('route-suite:v1:results:') && /Anna/.test(localStorage.getItem(k)))); } } });
    await run('review'); await run('feedback'); await run('export'); await run('retake');
    await run('try-real', { type: { 0: 'Mēģinājums', 2: 'Tests' } }); await run('run-person');
    await run('drive'); await run('backup', { type: { 0: 'ļoti-gara-parole-1' } }); await run('settings', { type: { 0: 'Ilze Ozola' } }); await run('no-camera');

    // 4. RouteMap Studio.
    if (maps) {
        await run('map-online', { type: { 1: 'Ceļveža karte' }, extra: { 5: async p => { const b = await p.locator('.leaflet-container').first().boundingBox(); for (let i = 0; i < 6; i++) { await p.locator('.leaflet-control-zoom-in').first().click().catch(() => {}); await p.waitForTimeout(350); } for (const [x, y] of [[.3, .4], [.45, .55], [.55, .35]]) await p.mouse.click(b.x + b.width * x, b.y + b.height * y); } } });
        await run('map-own', { extra: {
            1: async p => { const d = p.locator('dialog[open]'), png = await p.screenshot(); await d.locator('select').first().selectOption('file'); await d.locator('input[type=file]').setInputFiles({ name: 'skola.png', mimeType: 'image/png', buffer: png }); await d.getByLabel('Nosaukums').fill('Skolas karte'); },
            4: async p => { await shot(p, 'match'); await p.getByRole('button', { name: 'Atcelt', exact: true }).last().click(); await p.getByRole('button', { name: 'Noteikt tikai mērogu', exact: true }).waitFor(); await p.locator('.rg-card [data-rg=next]').click(); }
        } });
        if (!only || only.includes('map-crop')) { // the own map gets a scale first; an online map cannot be cropped
            await page.getByRole('button', { name: 'Noteikt tikai mērogu', exact: true }).click(); const b = await page.locator('.vcm-picture img.leaflet-image-layer').first().boundingBox();
            for (const [x, y] of [[.2, .3], [.7, .3], [.2, .4], [.2, .8]]) { await page.mouse.click(b.x + b.width * x, b.y + b.height * y); await page.waitForTimeout(400); }
            await page.locator('[data-part=done]').click(); await page.getByText('Kartes mērogs ir noteikts').first().waitFor();
            await run('map-crop');
        }
        await run('map-plan'); await run('map-symbols', { type: { 2: 'baznīca' } }); await run('map-path'); await run('map-look'); await run('map-lines'); await run('map-print'); await run('printer'); await run('map-card'); await run('go-course', { type: { 2: 'Ceļveža distance' } }); await run('map-simgrid');
    }
    // 4a. RouteTools, RouteDemo and the learning topics, when they are in the build. The board is a frame: the ring has to stand on its buttons too.
    if (known.includes('tools-compass')) { await run('tools-compass'); await run('tools-coordinates'); await run('tools-calc'); }
    if (known.includes('lab-assign')) { await run('lab-assign', { type: { 1: 'Mēroga treniņš', 2: '5' } }); await run('lab-receive'); await run('lab-access', { type: { 0: '7' } }); }
    if (known.includes('demo-board')) {
        await run('demo-board'); await run('demo-map', { extra: { 2: async p => { if (await p.locator('dialog.rm-dialog[open]').count()) { await p.locator('.rg-card [data-rg=next]').click(); await p.locator('dialog.rm-dialog[open] .iconbtn').first().click(); } } } });
        await run('demo-tools'); await run('demo-topic'); await run('learn-task');
        assert.ok(await page.evaluate(() => !Object.keys(localStorage).some(k => /learning/.test(k))), 'demonstration examples are not stored');
    }
    await ctx.close();

    // 5. Phone, dark, English: the card never covers what has to be pressed and nothing goes past the screen.
    if (!only || only.includes('phone')) {
        const { ctx, page } = await open({ viewport: { width: 390, height: 844 }, colorScheme: 'dark', hasTouch: true, isMobile: true });
        await page.addInitScript(() => { localStorage.setItem('ui-language', 'en'); localStorage.setItem('route-suite:v1:language', '"en"'); });
        await page.goto(site + '#overview'); await page.locator('.rg-hello a.button').waitFor(); await shot(page, 'phone-hello');
        await page.goto(site + '#guide'); await page.locator('#rg-q').waitFor();
        await page.evaluate(() => { if (document.documentElement.lang !== 'en') document.documentElement.lang = 'en'; }); await page.locator('#rg-q').fill('send homework to my class');
        await page.locator('.rg-plan li').nth(1).waitFor(); await shot(page, 'phone-plan');
        const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(await wide() <= 1, 'the page fits the phone');
        await page.goto(site + '#guide/activity'); await page.locator('.page-head [data-guide-start]').click();
        await settle(page); await page.waitForTimeout(500); await shot(page, 'phone-tour');
        const over = () => page.evaluate(() => { const a = document.querySelector('.rg-ring').getBoundingClientRect(), b = document.querySelector('.rg-card').getBoundingClientRect(); return a.top < b.bottom - 8 && b.top < a.bottom - 8 || b.top < 0 || b.bottom > innerHeight || b.right > innerWidth; });
        assert.equal(await over(), false, 'the card covers the field');
        const tall = await card(page).evaluate(e => e.offsetHeight); await card(page).locator('[data-rg=hide]').click();
        assert.ok(await card(page).evaluate(e => e.offsetHeight) < tall * .5, 'the card hides to show what is under it'); await card(page).locator('[data-rg=unhide]').click();
        assert.ok(await card(page).evaluate(e => e.offsetHeight) > tall * .9, 'the card opens again');
        await page.locator('#activity [name=name]').fill('Phone'); await card(page).locator('[data-rg=next]').click(); await settle(page); await card(page).locator('[data-rg=next]').click(); await settle(page); await page.waitForTimeout(500);
        assert.equal(await over(), false, 'the card covers the button'); await shot(page, 'phone-press');
        await page.locator('#activity button[type=submit]').click(); await page.waitForURL(/#activities\/./); await settle(page);
        await card(page).locator('[data-rg=close]').click(); await page.reload(); await page.locator('#assign').waitFor();
        assert.equal(await page.locator('.rg-tour').count(), 0, 'a closed guide stays closed');
        await ctx.close();
    }
    // 6. The small window in every tool: the same field and what this page can do; it asks nothing from the network.
    if (!only || only.includes('dialog')) {
        const { ctx, page } = await open(); await page.goto(site + '#overview'); await page.locator('.hero').waitFor();
        for (const [name, at] of [['master', '#results'], ['cards', 'routecards/?view=editor&return=overview'], ['check', 'routecheck/?view=transfer&return=overview'], ['map', 'routemap/'], ['tools', 'routetools/'], ['demo', 'routedemo/']]) {
            if (name === 'map' && !maps || !known.includes({ tools: 'tools-compass', demo: 'demo-board' }[name] || 'tour')) continue;
            await page.goto(site + at); await page.locator('.rg-btn').click(); await page.locator('.rg-dialog[open] #rg-q').waitFor(); await page.waitForTimeout(250);
            assert.ok(await page.locator('.rg-dialog .rg-list li').count(), name + ': scenarios of this page'); await shot(page, 'dialog-' + name);
            await page.locator('.rg-dialog #rg-q').fill('kamera nestrādā'); await page.keyboard.press('Enter'); await page.locator('.rg-dialog .rg-plan a[href$="#guide/no-camera"]').waitFor();
            await page.locator('.rg-dialog [data-guide-close]').click();
        }
        await ctx.close();
    }
    assert.deepEqual(errors, []);
    console.log('guide: OK');
};
let first = '';
if (require.main === module) runAlone(module.exports);
