const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const site = process.argv[2] || 'http://127.0.0.1:3000/';
const executablePath = process.env.ROUTE_TEST_CHROMIUM;
const version = require('node:fs').readFileSync(require('node:path').join(__dirname, '../scripts/build-test-site.mjs'), 'utf8').match(/const release = '([^']+)'/)[1];
let stage = 'starting Chromium';

(async () => {
    const browser = await chromium.launch({ executablePath, args: require('./browser-args.cjs') });
    // Scenarios about other features enter the local workspace up front. Contexts created with
    // {entryGate:true} keep the real sign-in step (tests/workspace-entry.cjs and the teacher here).
    const newContext = browser.newContext.bind(browser);
    browser.newContext = async (options = {}) => {
        const { entryGate, ...rest } = options;
        const context = await newContext(rest);
        // Tests never reach the real Apps Script server (CI has internet): scenarios that need it register
        // their own simulated route afterwards, which takes precedence over this one.
        await context.route(/^https:\/\/script\.google(usercontent)?\.com\//, route => route.abort());
        if (!entryGate) await context.addInitScript(() => {
            try { if (!sessionStorage.getItem('route-suite:entry')) sessionStorage.setItem('route-suite:entry','{"mode":"local","remember":false}'); } catch {}
        });
        return context;
    };
    try {
        const teacherContext = await browser.newContext({entryGate:true});
        const learnerContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
        for (const context of [teacherContext, learnerContext]) context.setDefaultTimeout(20000);
        const errors = [];
        const teacher = await teacherContext.newPage();
        const learner = await learnerContext.newPage();
        for (const page of [teacher, learner]) page.on('pageerror', error => errors.push(error.message));
        stage = 'creating a group and an activity';
        await teacher.goto(site);
        await teacher.locator('#entry-local').click();
        assert.equal(await teacher.title(), 'RouteMaster');
        await teacher.locator('#foot').getByText('RouteMaster V' + version, {exact:true}).waitFor();
        await teacher.locator('#navControls .nav-toggle').click();
        assert.equal(await teacher.locator('#navControls .nav-toggle').getAttribute('aria-expanded'), 'false');
        assert.equal(await teacher.locator('#layout.nav-collapsed').count(), 1);
        await teacher.locator('#navControls .nav-toggle').click();
        assert.equal(await teacher.locator('#navControls .nav-toggle').getAttribute('aria-expanded'), 'true');
        await teacher.locator('#foot .privacy-trigger').click();
        await teacher.getByRole('heading', {name:'Privātuma politika',exact:true}).waitFor();
        await teacher.getByRole('link',{name:'Pārskats',exact:true}).click();
        // Wide-screen scrollport must reach the right edge, even with centered content.
        const assertFullWidthScrollport = async page => {
            const viewport = page.viewportSize();
            await page.setViewportSize({width:1920,height:900});
            await page.waitForFunction(() => Math.abs(document.querySelector('#main').getBoundingClientRect().right - document.querySelector('#layout').getBoundingClientRect().right) <= 1);
            assert.equal(await page.locator('#main').evaluate(el => getComputedStyle(el).overflowY), 'auto');
            await page.setViewportSize(viewport);
        };
        await assertFullWidthScrollport(teacher);
        // A build with maps (ROUTE_MAP=1 and an engine) has RouteMap as a working tool.
        const maps = (await teacher.request.get(site + 'routemap/')).ok(), pending = maps ? ['RouteGo','RouteLab'] : ['RouteGo','RouteMap','RouteLab'];
        await teacher.locator('.family-switch summary').click();
        assert.equal(await teacher.locator('.family-switch nav a').count(),maps ? 5 : 4);
        assert.equal(await teacher.locator('.family-switch nav .family-tool-pending[aria-disabled=true]').count(),pending.length);
        assert.deepEqual(await teacher.locator('.family-switch nav .family-tool-pending > span').allTextContents(),pending);
        await teacher.locator('.family-switch summary').click();
        await teacher.getByRole('link',{name:'Rīki',exact:true}).click();
        await teacher.getByRole('heading',{name:'Rīki',exact:true}).waitFor();
        assert.equal(await teacher.locator('.master-tools .master-tool').count(),7);
        assert.equal(await teacher.locator('.master-tools .master-tool.is-pending[aria-disabled=true]').count(),pending.length);
        await teacher.getByRole('link',{name:'Pārskats',exact:true}).click();
        await teacher.getByRole('heading',{name:'Darba pārskats',exact:true}).waitFor();
        const masterNavWidth = await teacher.locator('#nav-panel').evaluate(el => el.getBoundingClientRect().width);
        const masterHeaderHeight = await teacher.locator('.top').evaluate(el => el.getBoundingClientRect().height);
        assert.equal(await teacher.locator('#foot .foot-meta').count(),1);
        assert.equal(await teacher.locator('#profile .av.empty').count(),1);
        assert.equal(await teacher.locator('#profile .profile-workspace').textContent(),'Lokāli');
        await teacher.getByText('Route pārvaldības centrs', {exact:true}).first().waitFor();
        await teacher.locator('#foot .dev-logo').waitFor();
        await teacher.locator('#nav').getByRole('link', {name:'Par rīku', exact:true}).click();
        await teacher.getByRole('heading', {name:'Par rīku',exact:true}).waitFor();
        await teacher.getByRole('link', {name:'Pārskats',exact:true}).click();
        await teacher.getByRole('link', { name: /RouteCards.*Darbina/ }).waitFor();
        await teacher.getByRole('heading',{name:'Darba pārskats',exact:true}).waitFor();
        await teacher.locator('#main .mod-grid .mod-card').nth(6).waitFor();
        assert.equal(await teacher.locator('#main .mod-card').count(),7);
        assert.equal(await teacher.locator('#main .mod-card.is-pending[aria-disabled=true]').count(),pending.length);
        assert.equal(await teacher.locator('#main .mod-card.is-pending a').count(),0);
        await teacher.locator('#main .mod-card.is-pending .mod-empty').first().getByText(/modulis izstrādē/).waitFor();
        await teacher.locator('#nav').getByRole('link', { name: 'Grupas', exact: true }).click();
        await teacher.locator('#group input').fill('Testa grupa');
        await teacher.locator('#group button').click();
        await teacher.locator('#group input').fill('Cita grupa');
        await teacher.locator('#group button').click();
        await teacher.locator('#nav').getByRole('link', { name: 'Dalībnieki', exact: true }).click();
        await teacher.locator('#person input').fill('Testa Dalībnieks');
        await teacher.locator('#person select').selectOption({ label: 'Testa grupa' });
        await teacher.locator('#person button').click();
        await teacher.getByRole('link', { name: 'Aktivitātes', exact: true }).click();
        await teacher.locator('#activity input[name=name]').fill('Darbs ar karti');
        await teacher.locator('#activity button').click();
        // V5.9.5: a new activity opens straight away, ready for its first group.
        await teacher.locator('#assign select').waitFor();
        await teacher.locator('#assign select').selectOption({ label: 'Testa grupa' });
        await teacher.locator('#assign button').click();
        await teacher.waitForURL(/#activities\/[^/]+\/[^/]+$/);
        const firstGroup = new URL(teacher.url()).hash.split('/')[2];
        await teacher.locator('#main a.button.selected').filter({ hasText: 'Testa grupa' }).waitFor();
        await teacher.locator('#assign select').selectOption({ label: 'Cita grupa' });
        await teacher.locator('#assign button').click();
        await teacher.waitForFunction(first => location.hash.split('/')[2] && location.hash.split('/')[2] !== first, firstGroup);
        const otherGroup = new URL(teacher.url()).hash.split('/')[2];
        await teacher.getByRole('link', { name: 'Testa grupa', exact: true }).click();
        const returnPath = new URL(teacher.url()).hash;
        // V5.9.5: a group without a card offers “Give the group a card” (library card or a new one).
        await teacher.locator('#give-card a.button', { hasText: 'Jauna kartīte' }).click();
        await teacher.waitForURL(/routecards\//);
        assert.equal(await teacher.title(), 'RouteCards');
        await teacher.locator('#foot').getByText('RouteCards V' + version, {exact:true}).waitFor();
        assert.equal(await teacher.locator('#nav-panel').evaluate(el => el.getBoundingClientRect().width), masterNavWidth);
        assert.ok(Math.abs((await teacher.locator('.top').evaluate(el=>el.getBoundingClientRect().height))-masterHeaderHeight)<=2);
        assert.equal(await teacher.locator('#foot .foot-meta').count(),1);
        assert.equal(await teacher.locator('#foot .privacy-trigger').count(),1);
        assert.equal(await teacher.locator('.family-back').count(), 1);
        assert.equal(await teacher.locator('.family-back').textContent(), '');
        assert.equal(await teacher.locator('.family-back.instructor-back.iconbtn.ghost svg').count(), 1);
        assert.equal(await teacher.locator('.family-back').evaluate(el => Boolean(el.compareDocumentPosition(document.querySelector('.brand-reload')) & Node.DOCUMENT_POSITION_FOLLOWING)), true);
        await assertFullWidthScrollport(teacher);
        const activityReturn = teacher.getByRole('link', { name: 'Atpakaļ uz aktivitāti RouteMaster' });
        await activityReturn.waitFor();
        assert.equal(await activityReturn.getAttribute('href'), new URL(site).pathname + returnPath);
        const cardsAddress = new URL(teacher.url());
        const managed = new URLSearchParams({ activity: cardsAddress.searchParams.get('activity'), group: cardsAddress.searchParams.get('group') });
        const watchingCheck = await teacherContext.newPage();
        // A second tab asks for the workspace again (per-tab choice, as in RouteCheck).
        await watchingCheck.addInitScript(() => sessionStorage.setItem('route-suite:entry','{"mode":"local","remember":false}'));
        await watchingCheck.goto(site + 'routecheck/?' + managed);
        await watchingCheck.locator('#nav [data-v=transfer]').waitFor();
        stage = 'publishing the card and completing a learner attempt';
        await teacher.locator('#title').fill('Testa kartīte');
        await teacher.locator('#title').press('Tab');
        // UI editor, not injected application state. Read the old test fixture only.
        const examples = await teacher.evaluate(() => sampleRefs().slice(0, 3));
        if (!await teacher.evaluate(() => showAnswers)) await teacher.locator('[data-a=ansToggle]').first().click();
        for (const [i, row] of examples.entries()) {
            for (const key of ['from','to','angle','distance','legend','notes','mark']) {
                await teacher.locator(`input[data-ref="${i}"][data-k="${key}"]`).fill(String(row[key] ?? ''));
            }
        }
        await require('./start-group.cjs').fromCard(teacher);
        await teacher.waitForFunction(() => !!assignmentLink && !!publicTask);
        const lesson = await teacher.evaluate(() => {
            if (group !== 'Testa grupa') throw Error('RouteMaster group not assigned');
            return { url: assignmentLink, task: workspace.activeId, answers: refs.map(record => Object.fromEntries(fields.map(([key]) => [key, String(record[key] || '')]))) };
        });
        await watchingCheck.waitForFunction(() => !!encPrivate && !!publicTask);
        await watchingCheck.close();
        const wrongGroup = new URLSearchParams(managed);
        wrongGroup.set('group', otherGroup);
        wrongGroup.set('task', lesson.task);
        const wrongCheck = await teacherContext.newPage();
        // A second tab asks for the workspace again (per-tab choice, as in RouteCheck).
        await wrongCheck.addInitScript(() => sessionStorage.setItem('route-suite:entry','{"mode":"local","remember":false}'));
        await wrongCheck.goto(site + 'routecheck/?' + wrongGroup);
        // V5.12.11: the assignment opens with the group it belongs to (no refusal for another group's link).
        await wrongCheck.waitForFunction(g => new URLSearchParams(location.search).get('group') !== g, otherGroup);
        assert.equal(await wrongCheck.evaluate(() => routeSuite.assignments(toolContext).length), 1);
        await wrongCheck.close();
        assert.ok(lesson.url.startsWith(site + 'routewrite/#task='));
        await learner.goto(lesson.url);
        assert.equal(await learner.locator('.family-switch').count(), 0);
        assert.equal(await learner.locator('.family-back').count(), 0);
        await learner.locator('#foot').getByText('RouteWrite V' + version, {exact:true}).waitFor();
        await learner.evaluate(async () => {
            await appReady;
            for (let step = 0; step < 20 && !tutorialDone; step++) { tutorialSolve(); tutorialNext(); }
            if (!tutorialDone) throw Error('Tutorial did not complete');
            name = 'Testa Dalībnieks';
            studentGroup = 'Testa grupa';
            studentSchool = 'Testa skola';
            studentIns = 'Testa Vadītājs';
            saveDraft(true);
        });
        const incident = await learner.evaluate(async () => {
            await violation('Testa incidents', { forced: true });
            return incidentLink;
        });
        const unlock = await teacher.evaluate(async code => {
            const result = await importSubmission(code, { quiet: true });
            return { kind: result.kind, link: link('unlock', await signWorkPermission(incidents[0])) };
        }, incident);
        assert.equal(unlock.kind, 'incident');
        await learner.goto('about:blank');
        await learner.goto(unlock.link);
        await learner.waitForFunction(() => location.hash.startsWith('#task=') && typeof lockedUntil !== 'undefined' && lockedUntil <= Date.now());
        stage = 'reviewing and submitting the RouteWrite card on mobile';
        await learner.evaluate(values => { answers = values; render(); }, lesson.answers);
        await learner.locator('[data-a=preview]:visible').first().click();
        await learner.locator('[data-a=submit]:visible').first().click();
        await learner.waitForFunction(() => submitAsk || !!packetLink);
        if (await learner.evaluate(() => submitAsk)) await learner.locator('.slide-knob').press('End');
        await learner.waitForFunction(() => !!packetLink);
        const submission = await learner.evaluate(() => packetLink);
        assert.ok(submission.includes('#submit='));
        stage = 'Google Drive cross-device flow';
        await require('./drive-sync.cjs')({browser,site,storageState:await teacherContext.storageState(),submission});
        stage = 'workspace entry and header cloud';
        await require('./workspace-entry.cjs')({browser,site,submission});
        stage = 'clear all data';
        await require('./wipe-all.cjs')({browser,site});
        stage = 'activity flow with a reusable library card';
        await require('./activity-flow.cjs')({browser,site});
        stage = 'remote submission and short codes';
        await require('./remote-submit.cjs')({browser,site});
        await require('./remote-flow.cjs')({browser,site});
        stage = 'visual quality with long names';
        await require('./visual-quality.cjs')({browser,site});
        await require('./dev-panel.cjs')({browser,site});
        await require('./apps-script.cjs')();
        stage = 'importing a review file in an independent workspace';
        const [file] = await Promise.all([
            teacher.waitForEvent('download'),
            teacher.getByRole('button', { name: 'Lejupielādēt pārbaudes failu' }).click()
        ]);
        const standaloneCheck = await (await browser.newContext()).newPage();
        await standaloneCheck.goto(site + 'routecheck/');
        await standaloneCheck.locator('#nav [data-v=data]').click();
        await standaloneCheck.locator('#backupFile').setInputFiles(await file.path());
        await standaloneCheck.getByText(/Rezerves kopija ielādēta/).waitFor();
        const portable = await standaloneCheck.evaluate(code => importSubmission(code, { quiet: true }), submission);
        assert.deepEqual([portable.kind, portable.pct], ['submission', 100]);
        assert.equal(await standaloneCheck.evaluate(() => !!signPrivate), false);
        const originalCard = await teacher.evaluate(() => activeRecord());
        stage = 'handing the card to RouteCheck and presenting a result QR';
        await teacher.getByRole('link',{name:'Saņemt un pārbaudīt darbus'}).click();
        await teacher.waitForURL(/routecheck\//);
        await teacher.waitForFunction(async () => {
            if (typeof appReady === 'undefined') return false;
            await appReady;
            return page === 'transfer' && !!encPrivate;
        });
        assert.equal(await teacher.title(), 'RouteCheck');
        await teacher.locator('#foot').getByText('RouteCheck V' + version, {exact:true}).waitFor();
        assert.equal(await teacher.evaluate(() => !!signPrivate), false);
        assert.equal(await teacher.locator('#nav [data-v=editor]').count(), 0);
        await teacher.locator('#importText').fill(submission);
        await teacher.locator('[data-a=import]').click();
        await teacher.getByText('Iesniegums atšifrēts, saņemts un pārbaudīts.',{exact:true}).waitFor();
        assert.equal(await teacher.evaluate(() => subs.length === 1 && assess(subs[0]).pct === 100),true);
        const duplicate = await teacher.evaluate(code => importSubmission(code, { quiet: true }), submission);
        assert.equal(duplicate.kind, 'dup');
        await teacher.locator('#nav [data-v=review]').click();
        const popupReady = teacher.waitForEvent('popup');
        await teacher.getByRole('button', { name: 'Rādīt rezultātu izglītojamajam' }).first().click();
        const popup = await popupReady;
        await popup.waitForFunction(() => typeof fbShow !== 'undefined' && !!fbShow?.code && !!document.querySelector('#qrcanvas'));
        const result = await popup.evaluate(async () => {
            await loadJsQR();
            const canvas = document.querySelector('#qrcanvas');
            const image = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
            return jsQR(image.data, canvas.width, canvas.height)?.data;
        });
        await popup.close();
        await learner.goto(result);
        await learner.waitForFunction(() => typeof page !== 'undefined' && page === 'result' && typeof fbView !== 'undefined' && fbView?.pct === 100);
        stage = 'migrating a full synthetic RouteCheck v4 backup';
        await require('./legacy-import.cjs')({browser,site,record:originalCard,incident,work:await teacher.evaluate(() => subs[0]),submission});
        stage = 'returning the result and approving it in the activity';
        assert.equal(await teacher.getByRole('button', { name: 'Nosūtīt rezultātus aktivitātei' }).count(), 0);
        await teacher.getByRole('link', { name: 'Atpakaļ uz aktivitāti RouteMaster' }).click();
        assert.equal(new URL(teacher.url()).hash, returnPath + '/' + lesson.task);
        // V5.12.5+: «Iesniegumi» lists the received work itself; it opens in RouteCheck and «back» returns to the list.
        await teacher.getByRole('link', { name: 'Iesniegumi', exact: true }).click();
        await teacher.getByText('Saņemtie darbi · 1').waitFor();
        await teacher.locator('#inbox-works a.button', { hasText: 'Atvērt darbu' }).first().click();
        await teacher.locator('.family-back').waitFor();
        await teacher.locator('.family-back').click();
        await teacher.waitForURL(/#inbox$/);
        await teacher.getByText('Saņemtie darbi · 1').waitFor();
        await teacher.getByRole('link', { name: 'Simulācijas', exact: true }).click();
        assert.match(await teacher.getByRole('link', { name: 'Atvērt simulāciju', exact: true }).first().getAttribute('href'), /view=student/);
        await teacher.getByRole('link', { name: 'Rezultāti', exact: true }).click();
        await teacher.getByRole('button', { name: 'Apstiprināt', exact: true }).click();
        await teacher.getByText('Apstiprināts · 100%').waitFor();
        await teacher.reload();
        await teacher.getByText('Apstiprināts · 100%').waitFor();
        const state = await teacher.evaluate(() => ({
            cards: Object.keys(localStorage).some(key => key.startsWith('routemaster:routecards:v1:')),
            check: Object.keys(localStorage).some(key => key.startsWith('routemaster:routecheck:v1:')),
            handoff: Object.keys(localStorage).some(key => key.startsWith('route-suite:v1:handoff:')),
            number: Object.keys(routeSuite.read('master').final).length
        }));
        assert.deepEqual(state, { cards: true, check: true, handoff: false, number: 1 });
        stage = 'refreshing grading and invalidating stale approval';
        await teacher.goto(site + returnPath);
        await teacher.locator('#main .dash-row').getByRole('link',{name:'Kartīte',exact:true}).first().click();
        await teacher.locator('#nav [data-v=settings]').click();
        const points = teacher.locator('input[data-points="angle"]');
        const prior = Number(await points.inputValue());
        await points.fill(String(prior + 2));
        await points.press('Tab');
        await teacher.getByRole('link',{name:'Atpakaļ uz aktivitāti RouteMaster'}).click();
        await teacher.getByRole('link',{name:'Rezultāti',exact:true}).click();
        await teacher.getByText(/Vērtēšanas nosacījumi mainīti/).waitFor();
        await teacher.getByRole('link',{name:'Pārbaudīt',exact:true}).click();
        await teacher.waitForURL(/routecheck\//);
        await teacher.waitForFunction(async () => {
            if (typeof appReady === 'undefined') return false;
            await appReady;
            return typeof page !== 'undefined' && page === 'review' && subs.length === 1 && cfg.points.angle > 1;
        });
        assert.equal(await teacher.evaluate(() => assess(subs[0]).pct),100);
        await teacher.locator('.family-back').click();
        await teacher.waitForURL(/#results$/);
        await teacher.getByRole('button',{name:'Apstiprināt',exact:true}).waitFor();
        assert.equal(await teacher.getByText('Apstiprināts · 100%').count(),0);
        stage = 'creating and transferring a retake';
        await teacher.goto(site + returnPath);
        await teacher.locator('#main .dash-row').getByRole('link', { name: 'Saņemt darbus', exact: true }).first().click();
        await teacher.locator('#nav [data-v=review]').click();
        await teacher.getByRole('button', { name: 'Pārkārtot darbu', exact: true }).click();
        await teacher.waitForURL(/routecards\//);
        await teacher.locator('[data-retake-id]').check();
        await teacher.getByRole('button', { name: 'Izveidot pārkārtojumu' }).click();
        await teacher.locator('.family-switch summary').click();
        await teacher.locator('.family-switch').getByRole('link', { name: 'RouteCheck', exact: true }).click();
        await teacher.waitForURL(/routecheck\//);
        await teacher.waitForFunction(async () => {
            if (typeof appReady === 'undefined') return false;
            await appReady;
            return page === 'transfer' && !!activeRecord()?.retake;
        });
        await teacher.getByRole('link', { name: 'Atpakaļ uz aktivitāti RouteMaster' }).click();
        await teacher.getByText('Testa kartīte (pārkārtošana)', { exact: true }).waitFor();
        assert.equal(await teacher.locator('#main .dash-row').getByRole('link', { name: 'Saņemt darbus', exact: true }).count(), 2);
        stage = 'opening the specialist tools directly';
        const separate = await (await browser.newContext()).newPage();
        await separate.setViewportSize({width:1440,height:1100});
        await separate.goto(site + 'routecards/');
        await separate.locator('#foot').getByText('RouteCards V' + version,{exact:true}).waitFor();
        const layout = await separate.evaluate(() => {
            const main = document.querySelector('#main'), foot = document.querySelector('#foot');
            const before = foot.getBoundingClientRect().top;
            const extra = document.createElement('div'); extra.style.height='2000px';
            main.append(extra); main.scrollTop=500;
            const measured = {bodyOverflow:document.documentElement.scrollHeight > innerHeight + 1, mainScroll: main.scrollTop, footerMoved: Math.abs(foot.getBoundingClientRect().top-before)>1};
            extra.remove(); main.scrollTop=0; return measured;
        });
        assert.equal(layout.bodyOverflow,false);
        assert.ok(layout.mainScroll>0);
        assert.equal(layout.footerMoved,false);
        await separate.locator('#nav [data-v=editor]').click();
        await separate.locator('#title').waitFor();
        assert.equal(await separate.locator('#nav [data-v=review]').count(), 0);
        await separate.goto(site + 'routecheck/');
        await separate.locator('#nav [data-v=transfer]').click();
        await separate.locator('#importText').waitFor();
        assert.equal(await separate.locator('#nav [data-v=editor]').count(), 0);
        await separate.locator('.family-back').click();
        await separate.waitForURL(/#overview$/);
        stage = 'auditing migration, shared settings and UI import';
        await require('./audit-workflow.cjs')({browser,site,submission,file});
        stage = 'mobile suite';
        await require('./mobile-suite.cjs')(browser, site);
        assert.deepEqual(errors, []);
        console.log('Passed: separate direct entry points, master group and participant registry, activity context, cards publishing, incident signing, scoped review transfer, duplicate detection, result QR, activity result and final approval.');
    } finally { await browser.close(); }
})().catch(err => {
    if (process.env.GITHUB_ACTIONS) console.error('::error::' + stage + ' failed: ' + err.message.split('\n')[0]);
    console.error(err);
    process.exitCode = 1;
});

