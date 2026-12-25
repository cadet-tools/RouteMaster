'use strict';
// Two devices of one leader change the workspace at the same moment: independent changes are joined, the same record is
// asked about, replaced workspaces can be brought back, and e-mail notices are offered once. Only Google is imitated.
const assert = require('node:assert/strict');
const { createServer, runAlone } = require('./remote-server.cjs');
const { createDrive } = require('./notices-devices.cjs');

module.exports = async ({ browser, site }) => {
    const server = createServer(), drive = createDrive(), errors = [], contexts = [];
    const open = async options => {
        const ctx = await browser.newContext({ serviceWorkers: 'block', ...options }); contexts.push(ctx);
        ctx.setDefaultTimeout(15000); await drive.mock(ctx); await server.mock(ctx);
        const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); return page;
    };
    const connect = async (page, first) => {
        await page.goto(site + '#settings');
        const out = text => page.locator('#drive output').filter({ hasText: text }).waitFor();
        await page.locator('#drive-connect').click(); await out('Turpini');
        await page.locator('#drive-connect').click(); await page.locator('#drive-secret').waitFor();
        if (first) await page.locator('#drive-confirm').fill('synthetic-only-password');
        await page.locator('#drive-secret').fill('synthetic-only-password');
        await page.locator('#drive-unlock').click(); await out('Sinhronizēts');
    };
    const cloud = page => page.evaluate(() => document.querySelector('header.top .route-cloud')?.getAttribute('aria-label') || '');
    // A round that is already running (each device also synchronises by itself) is waited for first.
    const sync = page => page.evaluate(async () => {
        const busy = () => /Sinhronizē…/.test(document.querySelector('header.top .route-cloud')?.getAttribute('aria-label') || '');
        for (let i = 0; i < 2; i++) { while (busy()) await new Promise(r => setTimeout(r, 50)); await routeDrive.run('now'); }
    });
    const all = page => page.evaluate(() => JSON.stringify(instructorBackup.keys().sort().map(k => [k, localStorage.getItem(k)])));
    const settle = async (...pages) => {
        for (let i = 0; i < 15; i++) {
            for (const p of pages) { await sync(p); assert.doesNotMatch(await cloud(p), /izvēle|neizdevās/, 'nothing to choose'); }
            const [a, b] = await Promise.all(pages.map(all)); if (a === b) return;
            await pages[0].waitForTimeout(400);
        }
        assert.fail('the devices do not reach the same state');
    };
    const groups = page => page.evaluate(() => routeSuite.read('master').groups.map(g => g.name).sort());
    const addGroup = async (page, name) => { await page.goto(site + '#groups'); await page.locator('#group [name=name]').fill(name); await page.locator('#group button[type=submit]').click(); await page.locator('#main').getByText(name, { exact: true }).first().waitFor().catch(async () => assert.ok((await groups(page)).includes(name))); };
    const edit = (page, code) => page.evaluate(code => { const m = routeSuite.read('master'); new Function('m', code)(m); routeSuite.write('master', m); dispatchEvent(new Event('route-drive-change')); }, code);
    const offline = (off, ...pages) => Promise.all(pages.map(p => p.context().setOffline(off)));
    const conflict = async page => { await page.goto(site + '#settings'); await sync(page); await page.locator('#drive-conflicts').waitFor(); assert.match(await cloud(page), /izvēle/); };
    const press = async (page, name) => { await page.locator('dialog.route-confirm[open]').getByRole('button', { name, exact: true }).click(); };

    try {
        const pc = await open({ viewport: { width: 1366, height: 900 } }), phone = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

        // E-mail notices are offered after the first sign-in, and nothing is connected without the leader.
        await connect(pc, true);
        await pc.locator('dialog.route-confirm[open]', { hasText: 'e-pasta paziņojumus' }).waitFor();
        await press(pc, 'Vēlāk'); await pc.locator('#status', { hasText: 'Iestatījumi → E-pasta paziņojumi' }).waitFor();
        await pc.reload(); await pc.waitForTimeout(2500); await sync(pc); await pc.waitForTimeout(300);
        assert.equal(await pc.locator('dialog[open]').count(), 0, 'not offered again');
        await connect(phone, false); await press(phone, 'Pieslēgt e-pasta paziņojumus');
        await phone.locator('#mail-form [name=email]').waitFor(); assert.equal(await phone.locator('#mail-form [name=email]').inputValue(), 'test@example.invalid');
        assert.equal(await phone.evaluate(() => routeInbox.mail()), ''); assert.equal(server.mails.length, 0);
        console.log('E-mail notices offered once, nothing connected by itself: ok');

        // The reported case: a group on each device at the same moment.
        await settle(pc, phone); await offline(true, pc, phone);
        await addGroup(pc, '12'); await addGroup(phone, '32');
        await offline(false, pc, phone); await Promise.all([sync(pc), sync(phone)]); await settle(pc, phone);
        for (const p of [pc, phone]) assert.deepEqual(await groups(p), ['12', '32']);
        console.log('Groups 12 and 32 made at the same time are on both devices: ok');

        for (let i = 0; i < 4; i++) { await Promise.all([edit(pc, `m.groups.push({id:'pc${i}',name:'PC${i}'})`), edit(phone, `m.groups.push({id:'ph${i}',name:'PH${i}'})`)]); await Promise.all([sync(pc), sync(phone)]); }
        await settle(pc, phone); assert.equal((await groups(pc)).length, 10);
        console.log('Four more changes on both devices in a row, none lost or doubled: ok');

        // Deleted on one device while the other adds something.
        await offline(true, pc, phone); await edit(pc, "m.groups = m.groups.filter(g => !/^P/.test(g.name))"); await edit(phone, "m.groups.push({id:'jauna',name:'Jauna'})");
        await offline(false, pc, phone); await settle(phone, pc);
        for (const p of [pc, phone]) assert.deepEqual(await groups(p), ['12', '32', 'Jauna']);
        console.log('Deleted records do not come back: ok');

        // The computer is in RouteCards while the phone changes the workspace.
        await pc.goto(site + 'routecards/?view=editor'); await pc.waitForFunction(() => typeof page === 'string' && !document.body.classList.contains('starting'));
        await pc.evaluate(async () => { await createTask(false, true); title = 'Rediģē datorā'; refs = sampleRefs(coordinateDigits(cfg.coordDigits)).slice(0, 2); saveWorkspace(); });
        await edit(phone, "m.groups.push({id:'tel',name:'No telefona'})"); await sync(phone);
        await pc.evaluate(() => { title = 'Rediģē datorā vēl'; saveWorkspace(); }); await sync(pc);
        await pc.goto(site + '#overview'); await settle(pc, phone);
        for (const p of [pc, phone]) { assert.ok((await groups(p)).includes('No telefona')); assert.ok((await all(p)).includes('Rediģē datorā vēl')); }
        console.log('A card edited in RouteCards and a change on the phone, both kept: ok');

        // The same record on both devices: only this one is asked about.
        const clash = async (a, b, extra) => {
            await settle(pc, phone); await offline(true, pc, phone);
            await edit(pc, `m.groups.find(g => g.name === '12' || g.renamed).name = '${a}'; m.groups.find(g => g.name === '${a}').renamed = true`);
            await edit(phone, `const g = m.groups.find(g => g.name === '12' || g.renamed); g.name = '${b}'; g.renamed = true; m.groups.push({id:'${extra.replace(' ', '-')}',name:'${extra}'})`);
            await offline(false, pc); await sync(pc); await offline(false, phone);
        };
        await clash('Dators', 'Telefons', 'Papildus'); await conflict(phone);
        assert.match(await phone.locator('#drive-conflicts').innerText(), /Grupa «Telefons» \/ «Dators»/);
        assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
        if (process.env.SHOTS) await phone.locator('#drive').first().screenshot({ path: process.env.SHOTS + '/conflict.png' });
        assert.deepEqual([(await groups(pc)).includes('Dators'), (await groups(phone)).includes('Telefons')], [true, true], 'nothing overwritten before the choice');
        await phone.locator('#drive-keeptheirs').click(); await phone.locator('#drive output').filter({ hasText: 'Sinhronizēts' }).waitFor(); await settle(phone, pc);
        for (const p of [pc, phone]) assert.deepEqual(await groups(p), ['32', 'Dators', 'Jauna', 'No telefona', 'Papildus']);
        console.log('The same group renamed on both devices: asked, the rest is kept: ok');

        // Replacing everything: a warning, a copy first, and the way back.
        await clash('Dators 2', 'Telefons 2', 'Pazudis'); await conflict(phone);
        await phone.locator('#drive-choose summary').click(); await phone.locator('#drive-remote').click(); await press(phone, 'Atcelt');
        assert.ok((await groups(phone)).includes('Pazudis')); await phone.locator('#drive-remote').click();
        await phone.locator('dialog.route-confirm[open]', { hasText: 'pazudīs' }).waitFor(); await press(phone, 'Aizstāt');
        await phone.locator('#drive output').filter({ hasText: 'Sinhronizēts' }).waitFor(); assert.ok(!(await groups(phone)).includes('Pazudis'));
        await phone.locator('#drive-versions summary').click(); await phone.locator('#drive-versions p', { hasText: 'šī ierīce' }).first().getByRole('button', { name: 'Atjaunot' }).click();
        await press(phone, 'Atjaunot'); await phone.waitForFunction(() => routeSuite.read('master').groups.some(g => g.name === 'Pazudis')); await settle(phone, pc);
        assert.ok((await groups(pc)).includes('Pazudis'));
        await edit(pc, "m.groups.find(g => g.renamed).name = '12'"); await clash('Dators 3', 'Telefons 3', 'Pazudis 3'); await phone.goto(site + '#overview'); await sync(phone);
        await offline(true, phone); await edit(pc, "m.groups.push({id:'pc-only',name:'Tikai datorā'})"); await offline(false, phone);
        await conflict(phone); await phone.locator('#drive-choose summary').click(); await phone.locator('#drive-local').click(); await press(phone, 'Aizstāt');
        await phone.locator('#drive output').filter({ hasText: 'Sinhronizēts' }).waitFor();
        await phone.locator('#drive-versions summary').click(); await phone.locator('#drive-versions p', { hasText: 'otra ierīce' }).first().waitFor();
        await settle(pc, phone); assert.ok((await groups(pc)).includes('Tikai datorā'), 'not yet synchronised work of the other device is joined'); assert.ok((await groups(pc)).includes('Telefons 3'));
        if (process.env.SHOTS) await phone.locator('#drive').first().screenshot({ path: process.env.SHOTS + '/versions.png' });
        console.log('Replacing a workspace: warning, a copy before, brought back: ok');

        // No common state on this device (an older version of the page, or cleared by the browser): never joined silently.
        await settle(pc, phone); await offline(true, phone); await edit(phone, "m.groups.push({id:'bez',name:'Bez pamata'})"); await edit(pc, "m.groups.push({id:'ar',name:'Cits'})"); await sync(pc);
        await phone.evaluate(() => new Promise(done => { const r = indexedDB.deleteDatabase('route-suite-sync'); r.onsuccess = done; })); await offline(false, phone);
        await conflict(phone); assert.equal(await phone.locator('#drive-keeptheirs').isVisible(), false);
        await phone.getByRole('button', { name: 'Apvienot abas ierīces' }).click(); await phone.locator('#drive output').filter({ hasText: 'Sinhronizēts' }).waitFor(); await settle(phone, pc);
        for (const p of [pc, phone]) for (const name of ['Bez pamata', 'Cits']) assert.equal((await groups(p)).filter(x => x === name).length, 1);
        console.log('Without a known common state the leader is asked, then both are joined: ok');
        assert.equal(drive.files.size, 2); assert.deepEqual(errors, []);
    } catch (error) {
        for (const p of contexts.map(c => c.pages()[0])) console.log(await p.evaluate(() => [location.href, document.querySelector('header.top .route-cloud')?.getAttribute('aria-label'), document.querySelector('#drive-conflicts')?.innerText, routeSuite.read('master')?.groups.map(g => g.name).join(', '), document.querySelector('dialog[open]')?.innerText]).catch(e => e.message));
        console.log(errors); throw error;
    } finally { for (const c of contexts) await c.close(); }
};
if (require.main === module) runAlone(module.exports);
