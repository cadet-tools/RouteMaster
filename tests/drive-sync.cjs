const assert = require('node:assert/strict');

// Only Google Identity / Drive transport is substituted. Real UI, crypto,
// independent storage and the RouteWrite submission from module-flow.cjs.
module.exports = async ({browser,site,storageState,submission}) => {
    let account = 'test-id';
    const files = new Map(), errors = [];
    const desktop = await browser.newContext({storageState});
    const mobile = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const pwd = 'synthetic-only-password';
    const headers = {'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,OPTIONS','access-control-allow-headers':'*'};
    async function device(ctx) {
        ctx.setDefaultTimeout(11000);
        await ctx.addInitScript(() => localStorage.setItem('route-suite:v1:mail-offer','1'));
        await ctx.route('https://accounts.google.com/gsi/client',route=>route.fulfill({
            contentType:'application/javascript',body:`window.google={accounts:{oauth2:{initTokenClient:opts=>({requestAccessToken:()=>opts.callback({access_token:'test',expires_in:3600})})}}}`
        }));
        await ctx.route('https://www.googleapis.com/**',route=>{
            const req = route.request(), url = new URL(req.url()), method = req.method();
            const json = data => route.fulfill({headers,json:data});
            if (method === 'OPTIONS') return route.fulfill({headers,status:204});
            assert.equal(req.headers().authorization,'Bearer test');
            if (url.pathname.endsWith('/userinfo')) return json({sub:account,email:'test@example.invalid'});
            const id = url.pathname.split('/').pop();
            if (method === 'POST') {
                const b = req.headers()['content-type'].split('boundary=')[1];
                const str = req.postDataBuffer().toString('latin1');
                const parts = str.split('--'+b);
                const metadata = JSON.parse(parts[1].split('\r\n\r\n')[1]);
                assert.deepEqual(metadata.parents,['appDataFolder']);
                assert.match(metadata.name,/^RouteMaster-v1-/);
                const key = String(files.size+1);
                const body = Buffer.from(parts[2].slice(parts[2].indexOf('\r\n\r\n')+4,-2),'latin1');
                files.set(key,{name:metadata.name,id:key,version:1,body});
                return json({id:key});
            }
            if (method === 'DELETE') { files.delete(id); return route.fulfill({headers,status:204}); }
            if (method === 'PATCH') {
                const f = files.get(id);
                f.body = req.postDataBuffer();
                f.version++;
                return json({id});
            }
            if (id === 'files') {
                assert.equal(url.searchParams.get('spaces'),'appDataFolder');
                return json({files:Array.from(files.values(),({name,id,version})=>({name,id,version}))});
            }
            return route.fulfill({headers,body:files.get(id).body,contentType:'application/octet-stream'});
        });
        const p = await ctx.newPage();
        p.on('pageerror',e=>errors.push(e.message));
        await p.goto(site+'#settings');
        return p;
    }
    const wait = (p,pattern) => p.locator('#drive output').filter({hasText:pattern}).waitFor();
    async function login(p,create,remember) {
        await p.locator('#drive-connect').click();
        await wait(p,/Turpini/);
        await p.locator('#drive-connect').click();
        await p.locator('#drive-secret').waitFor();
        if (create) await p.locator('#drive-confirm').fill(pwd);
        else {
            await p.locator('#drive-secret').fill('wrong-test-password');
            await p.locator('#drive-unlock').click();
            await wait(p,/Nepareiza/);
            assert.equal(await p.evaluate(()=>routeSuite.read('master')),null);
        }
        await p.locator('#drive-secret').fill(pwd);
        assert.equal(await p.locator('#drive-remember').isChecked(),false,'remembering is opt-in');
        if (remember) await p.locator('#drive-remember').check();
        await p.locator('#drive-unlock').click();
        await wait(p,/Sinhronizēts/);
    }
    const rememberedKey = p => p.evaluate(()=>localStorage.getItem('route-suite:drive:v1:remember'));
    let pc,phone;
    try {
        pc = await device(desktop);
        await login(pc,true);
        // Not remembered: a new tab of the same browser asks for the sync password again.
        assert.equal(await rememberedKey(pc),null);
        const pcTab = await desktop.newPage();
        pcTab.on('pageerror',e=>errors.push(e.message));
        await pcTab.goto(site+'#settings');
        await pcTab.locator('#drive-connect').click();
        await wait(pcTab,/Turpini/);
        await pcTab.locator('#drive-connect').click();
        await pcTab.locator('#drive-secret').waitFor();
        assert.equal(await pcTab.locator('#drive-remember').isChecked(),false);
        await pcTab.close();
        phone = await device(mobile);
        await login(phone,false,true);
        // V5.9.7 remembered device: a new tab reconnects with one click on the cloud, the password is never asked.
        const remembered = JSON.parse(await rememberedKey(phone));
        assert.equal(remembered.email,'test@example.invalid');
        assert(!JSON.stringify(remembered).includes(pwd),'the password itself is never stored');
        const phoneTab = await mobile.newPage();
        phoneTab.on('pageerror',e=>errors.push(e.message));
        await phoneTab.goto(site+'#overview');
        await phoneTab.waitForFunction(()=>!!window.google?.accounts?.oauth2);
        assert.match(await phoneTab.locator('header.top .route-cloud').getAttribute('aria-label'),/vienu klikšķi/);
        await phoneTab.locator('header.top .route-cloud').click();
        await phoneTab.waitForFunction(()=>routeDrive.account().live && /Sinhronizēts/.test(document.querySelector('header.top .route-cloud')?.getAttribute('aria-label') || ''));
        await phoneTab.goto(site+'#settings');
        assert.equal(await phoneTab.locator('#drive-password').isVisible(),false);
        await phoneTab.close();
        assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1),true);
        await phone.locator('#master-tabs a[href="#inbox"]').click();
        await phone.locator('#intake [name=code]').fill(submission);
        await phone.locator('#intake button').click();
        await phone.locator('#scan-log').getByText(/100%/).waitFor();
        await phone.locator('[data-drive-status]').filter({hasText:/Sinhronizēts/}).waitFor();
        assert.equal(files.size,2);
        await phone.goto(site+'#settings');
        await pc.locator('#drive-now').click();
        await wait(pc,/Sinhronizēts/);
        await pc.goto(site+'#results');
        await pc.locator('#main').getByText(/100/).first().waitFor();
        assert.equal(files.size,2);
        for (const {body} of files.values()) assert(!body.includes('Testa grupa') && !body.includes('signPriv'));
        await pc.goto(site+'#settings');
        await mobile.setOffline(true);
        await wait(phone,/Bezsaistē/);
        await phone.locator('#master-profile input').fill('Offline phone');
        const before = files.get('2').version;
        await phone.locator('#master-profile button').click();
        assert.equal(files.get('2').version,before);
        await mobile.setOffline(false);
        await wait(phone,/Sinhronizēts/);
        assert.equal(files.get('2').version,before+1);
        await pc.locator('#drive-now').click();
        await wait(pc,/Sinhronizēts/);
        assert.equal(await pc.locator('#master-profile input').inputValue(),'Offline phone');
        // Both devices write notices by themselves (here: one new and one deleted on each side), only the phone changes
        // the work. That is no conflict: the notices are joined on both devices and the work is kept.
        const notice = (p,id) => p.evaluate(id => routeNotices.add({id,title:'Notice ' + id}),id);
        const notices = p => p.evaluate(() => routeNotices.read().items.map(x => x.id).filter(x => /^t-/.test(x)).sort());
        for (const id of ['t-1','t-2','t-3']) await notice(pc,id);
        await pc.locator('#drive-now').click();
        await wait(pc,/Sinhronizēts/);
        await phone.locator('#drive-now').click();
        await phone.waitForFunction(() => routeNotices.read().items.filter(x => /^t-/.test(x.id)).length === 3);
        await wait(phone,/Sinhronizēts/);
        await mobile.setOffline(true);
        await wait(phone,/Bezsaistē/);
        await notice(phone,'t-phone');
        await phone.evaluate(() => routeNotices.dismiss(x => x.id === 't-1'));
        await phone.locator('#master-profile input').fill('Phone work');
        await phone.locator('#master-profile button').click();
        await notice(pc,'t-pc');
        await pc.evaluate(() => routeNotices.dismiss(x => x.id === 't-2'));
        await pc.locator('#drive-now').click();
        await wait(pc,/Sinhronizēts/);
        await mobile.setOffline(false);
        await wait(phone,/Sinhronizēts/);
        assert.deepEqual(await notices(phone),['t-3','t-pc','t-phone']);
        assert.equal(await phone.evaluate(()=>routeSuite.read('master-profile')),'Phone work');
        await pc.locator('#drive-now').click();
        await pc.waitForFunction(() => routeSuite.read('master-profile') === 'Phone work');
        await wait(pc,/Sinhronizēts/);
        assert.deepEqual(await notices(pc),['t-3','t-pc','t-phone']);
        await pc.locator('#master-profile input').fill('Test PC');
        await pc.locator('#master-profile button').click();
        await pc.locator('#drive-now').click();
        await wait(pc,/Sinhronizēts/);
        assert(files.get('1').version>1);
        await phone.locator('#master-profile input').fill('Test phone');
        await phone.locator('#master-profile button').click();
        await phone.locator('#drive-now').click();
        await wait(phone,/Vajadzīga tava izvēle/);
        assert.equal(await phone.evaluate(()=>routeSuite.read('master-profile')),'Test phone');
        await phone.locator('#drive-off').click();
        assert.equal(await phone.evaluate(()=>sessionStorage.getItem('route-suite:drive:v1:session')),null);
        assert.equal(await rememberedKey(phone),null,'disconnecting forgets the remembered key');
        account = 'different-id';
        await phone.locator('#drive-connect').click();
        await wait(phone,/citam kontam/);
        assert.equal(await phone.evaluate(()=>routeSuite.read('master-profile')),'Test phone');
        // Clearing data (V5.9.5): the local wipe disconnects Drive but leaves the cloud copy, and the dialog says so;
        // the cloud copy is deleted only with its own checkbox, then nothing comes back.
        account = 'test-id';
        const wipe = async (p, cloud) => {
            await p.goto(site+'#data');
            await p.locator('#wipe-all').click();
            await p.locator('.danger-cloud').getByText(/kopija Google Drive paliek/).waitFor();
            if (cloud) { await p.locator('#wipe-cloud').check(); await p.locator('#wipe-cloud-warn').waitFor(); }
            await p.locator('#wipe-ok').check();
            await p.locator('#wipe-code').fill(await p.locator('.danger-code').textContent());
            await Promise.all([p.waitForEvent('load'), p.locator('#wipe-go').click()]);
            await p.waitForTimeout(800);
        };
        const localKeys = p => p.evaluate(() => Object.keys(localStorage).filter(k => /^(route-suite:|routemaster:)/.test(k) && !/devlog|ui-language|mail-offer|drive:v1$/.test(k)));
        await wipe(pc, false);
        assert.deepEqual(await localKeys(pc), [], 'one wipe clears everything locally');
        assert.equal(await pc.evaluate(()=>localStorage.getItem('route-suite:drive:v1')), null, 'Drive is disconnected in this browser');
        assert.equal(files.size, 2, 'local wipe keeps the Drive copy');
        await pc.goto(site+'#settings');
        await login(pc, false);
        assert.notEqual(await pc.evaluate(()=>routeSuite.read('master')), null, 'connecting again restores from Drive (as the dialog warns)');
        await wipe(pc, true);
        assert.equal(files.size, 0, 'cloud copies deleted for all devices');
        assert.deepEqual(await localKeys(pc), []);
        await pc.goto(site+'#settings');
        await pc.locator('#drive-connect').click(); await wait(pc,/Turpini/); await pc.locator('#drive-connect').click();
        await pc.locator('#drive-confirm').waitFor();
        assert.equal(await pc.evaluate(()=>routeSuite.read('master')), null, 'nothing comes back after deleting the Drive copy');
        assert.deepEqual(errors,[]);
        console.log('Passed: Drive data wipe — one local wipe clears all, Drive copy kept and restorable, explicit Drive deletion removes all copies.');
        console.log('Passed: Drive transport fixture, two devices, encrypted sync, password, remember me (one-click new tab, opt-in, forgotten on disconnect), mobile receipt, desktop result, PATCH, offline recovery, conflict, disconnect, account mismatch.');
    } catch (e) {
        for (const p of [pc,phone]) if (p) console.log('Sync UI', new URL(p.url()).hash, await p.locator('#drive output,#intake-status').allTextContents());
        console.log(errors);
        throw e;
    } finally { await desktop.close(); await mobile.close(); }
};
