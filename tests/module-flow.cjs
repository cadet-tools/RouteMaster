const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const site = process.argv[2] || 'http://127.0.0.1:3000/';
const executablePath = process.env.ROUTE_TEST_CHROMIUM;
let stage = 'starting Chromium';

(async () => {
    const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
    try {
        const teacherContext = await browser.newContext();
        const learnerContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
        for (const context of [teacherContext, learnerContext]) context.setDefaultTimeout(20000);
        const errors = [];
        const teacher = await teacherContext.newPage();
        const learner = await learnerContext.newPage();
        for (const page of [teacher, learner]) page.on('pageerror', error => errors.push(error.message));
        stage = 'creating a group and an activity';
        await teacher.goto(site);
        assert.equal(await teacher.title(), 'RouteMaster');
        await teacher.locator('#foot').getByText('RouteMaster V5.0.0', {exact:true}).waitFor();
        await teacher.getByText('Route pārvaldības centrs', {exact:true}).first().waitFor();
        await teacher.locator('#foot .dev-logo').waitFor();
        await teacher.getByRole('link', {name:'Par rīku', exact:true}).click();
        await teacher.getByRole('heading', {name:'Par rīku',exact:true}).waitFor();
        await teacher.getByRole('link', {name:'Pārskats',exact:true}).click();
        await teacher.getByRole('link', { name: /RouteCards.*Darbina/ }).waitFor();
        await teacher.getByRole('link', { name: 'Grupas', exact: true }).click();
        await teacher.locator('#group input').fill('Testa grupa');
        await teacher.locator('#group button').click();
        await teacher.locator('#group input').fill('Cita grupa');
        await teacher.locator('#group button').click();
        await teacher.getByRole('link', { name: 'Lietotāji' }).click();
        await teacher.locator('#person input').fill('Testa Dalībnieks');
        await teacher.locator('#person select').selectOption({ label: 'Testa grupa' });
        await teacher.locator('#person button').click();
        await teacher.getByRole('link', { name: 'Aktivitātes', exact: true }).click();
        await teacher.locator('#activity input[name=name]').fill('Darbs ar karti');
        await teacher.locator('#activity button').click();
        await teacher.getByRole('link', { name: 'Atvērt', exact: true }).click();
        await teacher.locator('#assign select').selectOption({ label: 'Testa grupa' });
        await teacher.locator('#assign button').click();
        await teacher.locator('#assign select').selectOption({ label: 'Cita grupa' });
        await teacher.locator('#assign button').click();
        const otherGroup = new URL(teacher.url()).hash.split('/')[2];
        await teacher.getByRole('link', { name: 'Testa grupa', exact: true }).click();
        const returnPath = new URL(teacher.url()).hash;
        await teacher.getByRole('link', { name: 'Atvērt kartītes' }).click();
        await teacher.waitForURL(/routecards\//);
        assert.equal(await teacher.title(), 'RouteCards');
        await teacher.locator('#foot').getByText('RouteCards V5.0.0', {exact:true}).waitFor();
        assert.equal(await teacher.locator('.family-back').count(), 1);
        const activityReturn = teacher.getByRole('link', { name: 'Atpakaļ uz aktivitāti RouteMaster' });
        await activityReturn.waitFor();
        assert.equal(await activityReturn.getAttribute('href'), new URL(site).pathname + returnPath);
        const cardsAddress = new URL(teacher.url());
        const managed = new URLSearchParams({ activity: cardsAddress.searchParams.get('activity'), group: cardsAddress.searchParams.get('group') });
        const watchingCheck = await teacherContext.newPage();
        await watchingCheck.goto(site + 'routecheck/?' + managed);
        await watchingCheck.locator('#nav [data-v=transfer]').waitFor();
        stage = 'publishing the card and completing a learner attempt';
        const lesson = await teacher.evaluate(async () => {
            await appReady;
            if (group !== 'Testa grupa') throw Error('RouteMaster group not assigned');
            refs = sampleRefs().slice(0, 3);
            title = 'Testa kartīte';
            cfg.ins = ['Testa Vadītājs'];
            cfg.limit = 0;
            await publish();
            return { url: assignmentLink, task: workspace.activeId, answers: refs.map(record => Object.fromEntries(fields.map(([key]) => [key, String(record[key] || '')]))) };
        });
        await watchingCheck.waitForFunction(() => !!encPrivate && !!publicTask);
        await watchingCheck.close();
        const wrongGroup = new URLSearchParams(managed);
        wrongGroup.set('group', otherGroup);
        wrongGroup.set('task', lesson.task);
        const wrongCheck = await teacherContext.newPage();
        await wrongCheck.goto(site + 'routecheck/?' + wrongGroup);
        await wrongCheck.getByText('Uzdevums nav piesaistīts atvērtajai aktivitātes grupai.').waitFor();
        assert.equal(await wrongCheck.evaluate(() => routeSuite.assignments(toolContext).length), 0);
        await wrongCheck.close();
        assert.ok(lesson.url.startsWith(site + 'routewrite/#task='));
        await learner.goto(lesson.url);
        assert.equal(await learner.locator('.family-switch').count(), 0);
        assert.equal(await learner.locator('.family-back').count(), 0);
        await learner.locator('#foot').getByText('RouteWrite V5.0.0', {exact:true}).waitFor();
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
        const submission = await learner.evaluate(async answersFromTeacher => {
            answers = answersFromTeacher;
            subview = 'preview';
            await submit();
            return packetLink;
        }, lesson.answers);
        assert.ok(submission.includes('#submit='));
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
        stage = 'handing the card to RouteCheck and presenting a result QR';
        await teacher.locator('.family-switch summary').click();
        await teacher.locator('.family-switch').getByRole('link', { name: 'RouteCheck', exact: true }).click();
        await teacher.waitForURL(/routecheck\//);
        await teacher.waitForFunction(async () => {
            if (typeof appReady === 'undefined') return false;
            await appReady;
            return page === 'transfer' && !!encPrivate;
        });
        assert.equal(await teacher.title(), 'RouteCheck');
        await teacher.locator('#foot').getByText('RouteCheck V5.0.0', {exact:true}).waitFor();
        assert.equal(await teacher.evaluate(() => !!signPrivate), false);
        assert.equal(await teacher.locator('#nav [data-v=editor]').count(), 0);
        const first = await teacher.evaluate(code => importSubmission(code, { quiet: true }), submission);
        assert.deepEqual([first.kind, first.pct], ['submission', 100]);
        const duplicate = await teacher.evaluate(code => importSubmission(code, { quiet: true }), submission);
        assert.equal(duplicate.kind, 'dup');
        await teacher.locator('#nav [data-v=review]').click();
        const popupReady = teacher.waitForEvent('popup');
        await teacher.getByRole('button', { name: 'Rādīt rezultātu izglītojamajam' }).click();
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
        stage = 'returning the result and approving it in the activity';
        assert.equal(await teacher.getByRole('button', { name: 'Nosūtīt rezultātus aktivitātei' }).count(), 0);
        await teacher.getByRole('link', { name: 'Atpakaļ uz aktivitāti RouteMaster' }).click();
        assert.equal(new URL(teacher.url()).hash, returnPath + '/' + lesson.task);
        await teacher.getByRole('link', { name: 'Iesniegumi', exact: true }).click();
        await teacher.getByText('1 saņemti rezultāti · 1 gaida apstiprinājumu').waitFor();
        await teacher.getByRole('link',{name:'Saņemt darbus',exact:true}).click();
        await teacher.locator('.family-back').waitFor();
        await teacher.locator('.family-back').click();
        await teacher.waitForURL(/#inbox$/);
        await teacher.getByText('1 saņemti rezultāti · 1 gaida apstiprinājumu').waitFor();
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
        stage = 'creating and transferring a retake';
        await teacher.goto(site + returnPath);
        await teacher.getByRole('link', { name: 'RouteCheck', exact: true }).click();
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
        assert.equal(await teacher.getByRole('link', { name: 'RouteCheck', exact: true }).count(), 2);
        stage = 'opening the specialist tools directly';
        const separate = await (await browser.newContext()).newPage();
        await separate.goto(site + 'routecards/');
        await separate.locator('#nav [data-v=editor]').click();
        await separate.locator('#title').waitFor();
        assert.equal(await separate.locator('#nav [data-v=review]').count(), 0);
        await separate.goto(site + 'routecheck/');
        await separate.locator('#nav [data-v=transfer]').click();
        await separate.locator('#importText').waitFor();
        assert.equal(await separate.locator('#nav [data-v=editor]').count(), 0);
        await separate.locator('.family-back').click();
        await separate.waitForURL(/#overview$/);
        assert.deepEqual(errors, []);
        console.log('Passed: separate direct entry points, master group and participant registry, activity context, cards publishing, incident signing, scoped review transfer, duplicate detection, result QR, activity result and final approval.');
    } finally { await browser.close(); }
})().catch(err => {
    if (process.env.GITHUB_ACTIONS) console.error('::error::' + stage + ' failed: ' + err.message.split('\n')[0]);
    console.error(err);
    process.exitCode = 1;
});
