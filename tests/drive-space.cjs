'use strict';
// The public version and the joint test address in one Google account, through one Google client and with the same sync password
// (docs/GOOGLE-SYNC.md). Nothing may pass from one to the other: not when connecting, syncing, restoring or deleting, nor through a renamed file.
//   node tests/drive-space.cjs <site built with ROUTE_DRIVE_SPACE> <public site>
const assert = require('node:assert/strict');
const { runAlone } = require('./remote-server.cjs'), { createDrive } = require('./notices-devices.cjs'), { seed } = require('./licence-seed.cjs');

const password = 'synthetic-only-password';
module.exports = async ({ browser, site, publicSite = process.argv[3] }) => {
    const errors = [], contexts = [], drive = createDrive();
    const device = async (at, phone) => {
        const ctx = await browser.newContext({ locale: 'lv-LV', serviceWorkers: 'block', ...(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : {}) }); contexts.push(ctx); ctx.setDefaultTimeout(15000);
        await drive.mock(ctx); await ctx.addInitScript(() => { try { localStorage.setItem('route-suite:v1:mail-offer', '1'); } catch { } });
        if (at === site) await seed(ctx); // The joint build lets in only an account (licence.cjs, part entry).
        const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
        // In a build with accounts Google Drive is on «Mans konts», not in the settings.
        const goto = page.goto.bind(page); page.goto = async address => { const answer = await goto(address); if (/#settings$/.test(address) && await page.evaluate(() => !!window.routeLicence && !window.ROUTE_DEMO)) await goto(address.replace(/#settings$/, '#account')); return answer; };
        await page.goto(at + '#settings'); return page;
    };
    const out = (page, text) => page.locator('#drive output').filter({ hasText: text }).waitFor();
    const connect = async (page, first, secret = password) => {
        await page.locator('#drive-connect').click(); await out(page, 'Turpini'); await page.locator('#drive-connect').click(); await page.locator('#drive-secret').waitFor();
        // A first device is asked to make a password, a later one only to enter it: this shows whether it has found a copy.
        assert.equal(await page.locator('#drive-confirm').isVisible(), first, first ? 'finds no copy' : 'finds its own copy');
        if (first) await page.locator('#drive-confirm').fill(secret); await page.locator('#drive-secret').fill(secret); await page.locator('#drive-unlock').click(); await out(page, 'Sinhronizēts');
    };
    const group = (page, name) => page.evaluate(name => { const m = routeSuite.read('master') || { groups: [], activities: [], people: [], final: {} }; m.groups.push({ id: name.toLowerCase().replaceAll(' ', '-'), name }); routeSuite.write('master', m); }, name);
    const groups = page => page.evaluate(() => (routeSuite.read('master')?.groups || []).map(g => g.name).sort());
    const sync = async page => { for (let i = 0; i < 2; i++) await page.evaluate(async () => { while (/Sinhronizē…/.test(document.querySelector('#drive output')?.textContent)) await new Promise(r => setTimeout(r, 50)); await routeDrive.run('now'); }); };
    const held = () => [...drive.files.values()].map(f => f.name.replace(/[a-f0-9]{32}$/, '#')).sort(), bytes = test => JSON.stringify([...drive.files.values()].filter(f => test === f.name.startsWith('RouteMasterTest-')).map(f => [f.name, f.version, f.body.toString('base64')]));
    try {
        // Real work is there first; the test address does not find it, although account, client and password are the same.
        const real = await device(publicSite); await group(real, 'Publiska'); await connect(real, true); const before = bytes(false);
        const pc = await device(site); await pc.locator('#drive-space').waitFor(); await group(pc, 'Tests'); await connect(pc, true);
        const phone = await device(site, true); await connect(phone, false); await sync(phone); assert.deepEqual(await groups(phone), ['Tests']);
        assert.deepEqual(held(), ['RouteMaster-v1-#', 'RouteMasterTest-integration-folder', 'RouteMasterTest-integration-v1-#']);
        const files = [...drive.files.values()], folder = files.find(f => f.name.endsWith('-folder')); assert.deepEqual(folder.parents, ['appDataFolder']); assert.deepEqual(files.find(f => f.name.startsWith('RouteMasterTest-integration-v1-')).parents, [folder.id]);
        assert.equal(bytes(false), before, 'the public copy is untouched'); console.log('One account and one password: the test address starts empty: ok');

        // A new public device finds only the public copy; work on both sides at the same time.
        const second = await device(publicSite, true); await connect(second, false); await group(second, 'Publiskais telefons'); await group(phone, 'Testa telefons');
        const want = [[real, 'Publiska,Publiskais telefons'], [second, 'Publiska,Publiskais telefons'], [pc, 'Testa telefons,Tests'], [phone, 'Testa telefons,Tests']];
        for (let i = 0; i < 20; i++) { let same = true; for (const [p, names] of want) { await sync(p); same = same && String(await groups(p)) === names; } if (same) break; await pc.waitForTimeout(300); }
        for (const [p, names] of want) assert.equal(String(await groups(p)), names);
        console.log('Two devices on each side, each side joins only its own: ok');

        // Even a copy put under the other side's name cannot be opened: the name is part of the encryption. Nothing changes on the device.
        const swap = async (page, from, to, parents, mine) => {
            const source = [...drive.files.values()].find(f => f.name.startsWith(from)); drive.files.set('x', { ...source, id: 'x', name: to + source.name.slice(-32), parents });
            await sync(page); await out(page, /Nepareiza|neizdevās/); assert.deepEqual(await groups(page), mine); drive.files.delete('x'); await sync(page); await out(page, 'Sinhronizēts');
        };
        await swap(real, 'RouteMasterTest-integration-v1-', 'RouteMaster-v1-', ['appDataFolder'], ['Publiska', 'Publiskais telefons']); await swap(pc, 'RouteMaster-v1-', 'RouteMasterTest-integration-v1-', [folder.id], ['Testa telefons', 'Tests']);
        // A test file outside the test folder is not read at all.
        const stray = [...drive.files.values()].find(f => f.name.startsWith('RouteMaster-v1-')); drive.files.set('y', { ...stray, id: 'y', name: 'RouteMasterTest-integration-v1-' + 'a'.repeat(32), parents: ['appDataFolder'] }); await sync(pc); await out(pc, 'Sinhronizēts'); drive.files.delete('y');
        console.log('A renamed or misplaced copy is never taken over: ok');

        // Deleting the Drive copies on one side leaves the other side whole.
        const kept = bytes(false); assert.ok(await pc.evaluate(() => routeDrive.eraseCloud()) > 0); assert.equal(bytes(false), kept); assert.ok(!held().some(n => n.startsWith('RouteMasterTest-integration-v1-')));
        await phone.context().close(); const again = await device(site); await group(again, 'Atkal'); await connect(again, true, 'another-synthetic-password'); const test = bytes(true);
        assert.ok(await real.evaluate(() => routeDrive.eraseCloud()) > 0); assert.equal(bytes(true), test); assert.ok(!held().includes('RouteMaster-v1-#')); assert.deepEqual(await groups(again), ['Atkal']);
        console.log('Deleting one side does not touch the other: ok');

        // The old RouteCheck copy in this account is real data, so the test address does not offer it.
        await again.goto(site + 'routecards/?view=data'); await again.waitForFunction(() => typeof page === 'string' && !document.body.classList.contains('starting')); await again.locator('#legacy-file').waitFor({ state: 'attached' }); assert.equal(await again.locator('#legacy-drive').count(), 0);
        assert.deepEqual(errors, []); console.log('drive-space: OK');
    } finally { for (const c of contexts) await c.close().catch(() => { }); }
};
if (require.main === module) runAlone(module.exports);
