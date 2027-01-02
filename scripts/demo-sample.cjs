'use strict';
// Makes the ready sample of the demonstration, apps/licence/demo/sample-lv.json and sample-en.json, with the real pages: an activity with two
// groups, an invented map, a route card, received and graded work, RouteGo courses with results and one RouteLab task. All names are invented, the
// keys belong only to this sample. Run again when a stored format changes (tests/demo.cjs opens the sample in every module):
//   node scripts/demo-sample.cjs <address of a local test build with ROUTE_PLAY_DEMO=1 and ROUTE_LAB=1> [lv|en]
const { writeFile } = require('node:fs/promises'), path = require('node:path');
const { run } = require('../tests/map-flow.cjs'), { seed } = require('../tests/licence-seed.cjs');
const WORDS = {
    lv: { activity: 'Orientēšanās nodarbība', groups: ['1. vads', '2. vads'], card: 'Maršruts ar karti', lab: 'Azimuts un koordinātas', school: 'Parauga skola', leader: 'Parauga Vadītājs', people: [['Alise Bērza', 'Jānis Kļava', 'Marta Liepa', 'Toms Ozols'], ['Elza Egle', 'Kārlis Priede', 'Zane Vītola']] },
    en: { activity: 'Navigation lesson', groups: ['Team 1', 'Team 2'], card: 'Route with a map', lab: 'Azimuth and coordinates', school: 'Sample school', leader: 'Sample Leader', people: [['Alice Birch', 'John Maple', 'Martha Lime', 'Tom Oak'], ['Ella Spruce', 'Charles Pine', 'Sarah Willow']] }
};
// The RoutePlay examples are written in Latvian; only the words of the English sample differ, before anything is made from them.
const ENGLISH = [["name: c.name[0], published", "name: c.name[1], published"], ["name: c.name[0], pointIds", "name: c.name[1], pointIds"], ['1. grupa (RoutePlay paraugs)', 'Team 3 (RoutePlay)'], ['2. grupa (RoutePlay paraugs)', 'Team 4 (RoutePlay)'], ['RoutePlay paraugi', 'RouteGo and RoutePlay'], ['RoutePlay paraugs: izdomāta karte', 'Invented map'], ['RoutePlay paraugs', 'RoutePlay sample'],
    ['PARAUGS · izdomāta karte', 'SAMPLE · invented map'], ['Paraugs izmēģinājumam.', 'A sample to try.'], ['Starta vieta', 'Start'], ['Celiņu krustojums', 'Path crossing'], ['Koku grupa', 'Group of trees'], ['Pauguriņš', 'Small hill'], ['Soliņš', 'Bench'], ['Krūmu stūris', 'Corner of bushes'], ['Finiša vieta', 'Finish'], ['Paraugs Lūsis', 'Sample Lynx'], ['Paraugs Bebrs', 'Sample Beaver'], ['Paraugs Stirna', 'Sample Deer'], ['Paraugs Zaķis', 'Sample Hare']];

async function make(browser, site, lang) {
    const w = WORDS[lang], ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: lang === 'en' ? 'en-GB' : 'lv-LV' }); ctx.setDefaultTimeout(15000); await seed(ctx);
    await ctx.addInitScript(l => { localStorage.setItem('route-suite:v1:ui-language', l); }, lang);
    if (lang === 'en') await ctx.route('**/routeplay/demo/data.js*', async r => { let text = await (await r.fetch()).text(); for (const [a, b] of ENGLISH) text = text.replaceAll(a, b); await r.fulfill({ contentType: 'text/javascript', body: text }); });
    const page = await ctx.newPage(); page.on('pageerror', e => { throw e; });
    const ready = () => page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return true; });
    await page.goto(site + 'routeplay/demo/'); await page.evaluate(() => routePlayDemo.prepare());
    await page.goto(site + '#activities'); await page.locator('#activity [name=name]').fill(w.activity); await page.locator('#activity button[type=submit]').click(); await page.waitForURL(/#activities\/./);
    for (const g of w.groups) { await page.locator('#assign [name=newGroup]').fill(g); await page.locator('#assign button[type=submit]').click(); await page.locator('#give-card').first().waitFor(); }
    const ids = await page.evaluate(names => { const m = JSON.parse(localStorage.getItem('route-suite:v1:master')), a = m.activities.at(-1); return { activity: a.id, groups: names.map(n => m.groups.find(g => g.name === n).id) }; }, w.groups);
    // The card comes from the invented map, as the leader makes it in RouteMap Studio.
    await page.goto(site + 'routemap/'); await page.evaluate(name => { const s = routeMapStore.create({ storage: localStorage }), p = s.list().find(x => x.state === 'ok').value; location.hash = p.id + '/cards'; }, w.card); await page.locator('input[type=checkbox]').last().check();
    await Promise.all([page.waitForURL(/\/routecards\//), page.locator('button.primary:enabled').last().click()]); await ready(); await page.waitForTimeout(500);
    const card = await page.evaluate(name => { title = name; activeRecord().title = name; activeRecord().mapUse = { mode: 'paper' }; cfg.limit = 0; saveWorkspace(); return { id: workspace.activeId, answers: refs.map(r => Object.fromEntries(fields.map(([k]) => [k, r[k]]))) }; }, w.card);
    for (const [g, group] of ids.groups.entries()) {
        await page.goto(site + '#activities/' + ids.activity + '/' + group); await page.locator('#give-card select').selectOption(card.id); await page.locator('#give-card button[type=submit]').click(); await page.locator('.chosen-card').waitFor();
        await Promise.all([page.waitForURL(/routecards\/.*view=qr/), page.locator('.chosen-card a.button').click()]); await ready();
        const task = await page.evaluate(async () => { await publish(true); return { id: activeRecord().id, link: assignmentLink }; });
        for (const [i, person] of w.people[g].entries()) {
            const learnerCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); learnerCtx.setDefaultTimeout(15000); const learner = await learnerCtx.newPage(); await learner.goto(task.link);
            await learner.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return true; });
            // Everybody is right somewhere and wrong somewhere else.
            const answers = card.answers.map((row, leg) => ({ ...row, ...(i && (leg + i) % (5 - i) === 0 ? { angle: String((+row.angle + 7 * i) % 360), distance: String(Math.round(+row.distance * 1.2)) } : {}) }));
            await learner.evaluate(([values, who, group, school, leader]) => { for (let s = 0; s < 20 && !tutorialDone; s++) { tutorialSolve(); tutorialNext(); } name = who; studentGroup = group; studentSchool = school; studentIns = leader; answers = values.map(row => Object.fromEntries(fields.map(([k]) => [k, String(row[k] || '')]))); saveDraft(true); render(); }, [answers, person, w.groups[g], w.school, w.leader]);
            await learner.locator('[data-a=preview]:visible').first().click(); await learner.locator('[data-a=submit]:visible').first().click(); await learner.waitForFunction(() => submitAsk || !!packetLink);
            if (await learner.evaluate(() => submitAsk)) await learner.locator('.slide-knob').press('End'); await learner.waitForFunction(() => !!packetLink); const packet = await learner.evaluate(() => packetLink); await learnerCtx.close();
            await page.goto(site + `routecheck/?activity=${ids.activity}&group=${group}&task=${task.id}`); await page.waitForFunction(async () => { if (typeof appReady === 'undefined') return false; await appReady; return !!encPrivate; }); await page.evaluate(() => { page = 'transfer'; render(); });
            await page.locator('#importText').fill(packet); await page.locator('[data-a=import]').click(); await page.waitForFunction(n => subs.length === n, i + 1);
        }
    }
    await page.goto(site + 'routelab-lead/#new'); await page.fill('[name=title]', w.lab); await page.click('[data-issue]'); await page.waitForURL(/#task=/); await page.goto(site); await page.locator('.hero').waitFor(); await page.waitForTimeout(800);
    const sample = await page.evaluate(async () => {
        const local = Object.fromEntries(Object.entries(localStorage).filter(([k]) => !/license|ui-language|server|inbox|drive|sync|notice|mail|:clock|guide|appearance|theme|draft:|entry|devlog|diagnostics/i.test(k))), bases = [];
        for (const { name, version } of await indexedDB.databases()) {
            const db = await new Promise((ok, no) => { const r = indexedDB.open(name); r.onsuccess = () => ok(r.result); r.onerror = no; }), store = db.objectStoreNames[0], x = db.transaction(store).objectStore(store), all = f => new Promise(ok => { const r = x[f](); r.onsuccess = () => ok(r.result); });
            const [keys, values] = await Promise.all([all('getAllKeys'), all('getAll')]), rows = []; for (const [i, v] of values.entries()) if (v?.bytes) { const b = new Uint8Array(v.bytes); let s = ''; for (const c of b) s += String.fromCharCode(c); rows.push({ key: keys[i], type: v.type, data: btoa(s) }); }
            if (rows.length) bases.push({ name, version, store, rows }); db.close();
        }
        return { local, bases };
    });
    await ctx.close(); return sample;
}
if (require.main === module) run(async ({ browser, site }) => {
    for (const lang of process.argv[3] ? [process.argv[3]] : ['lv', 'en']) { const sample = await make(browser, site, lang), file = path.join(__dirname, '../apps/licence/demo/sample-' + lang + '.json'), text = JSON.stringify(sample); await writeFile(file, text + '\n'); console.log(lang, Math.round(text.length / 1000) + ' KB', Object.entries(sample.local).map(([k, v]) => k.replace(/[0-9a-f-]{20,}|[\w-]{30,}/g, '…') + ' ' + v.length).join('\n   '), sample.bases.map(b => b.name + ' ' + b.rows.length)); }
});
