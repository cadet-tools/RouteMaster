const assert = require('node:assert/strict');

// RouteCheck sign-in pattern in RouteMaster: entry page, header cloud, connection line, profile badge.
// Google Identity and Drive transport are substituted with synthetic responses only.
module.exports = async ({browser,site,submission}) => {
    const errors = [], files = new Map();
    const headers = {'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,PATCH,OPTIONS','access-control-allow-headers':'*'};
    const ctx = await browser.newContext({entryGate:true});
    // The one-time offer of e-mail notices after sign-in has its own test (sync-devices.cjs).
    await ctx.addInitScript(() => localStorage.setItem('route-suite:v1:mail-offer','1'));
    ctx.setDefaultTimeout(11000);
    await ctx.route('https://accounts.google.com/gsi/client',route=>route.fulfill({contentType:'application/javascript',
        body:`window.google={accounts:{oauth2:{initTokenClient:opts=>({requestAccessToken:()=>opts.callback({access_token:'test',expires_in:3600})})}}}`}));
    await ctx.route('https://www.googleapis.com/**',route=>{
        const req = route.request(), url = new URL(req.url()), method = req.method(), id = url.pathname.split('/').pop();
        const json = data => route.fulfill({headers,json:data});
        if (method === 'OPTIONS') return route.fulfill({headers,status:204});
        if (url.pathname.endsWith('/userinfo')) return json({sub:'entry-test',email:'entry@example.invalid',name:'Testa Vadītājs',picture:'https://lh3.googleusercontent.com/a/test'});
        if (method === 'POST') {
            const b = req.headers()['content-type'].split('boundary=')[1], parts = req.postDataBuffer().toString('latin1').split('--'+b);
            const name = JSON.parse(parts[1].split('\r\n\r\n')[1]).name, key = String(files.size+1);
            files.set(key,{name,id:key,version:1,body:Buffer.from(parts[2].slice(parts[2].indexOf('\r\n\r\n')+4,-2),'latin1')});
            return json({id:key});
        }
        if (method === 'PATCH') { const f = files.get(id); f.body = req.postDataBuffer(); f.version++; return json({id}); }
        if (id === 'files') return json({files:Array.from(files.values(),({name,id,version})=>({name,id,version}))});
        return route.fulfill({headers,body:files.get(id).body,contentType:'application/octet-stream'});
    });
    await ctx.route('https://lh3.googleusercontent.com/**',route=>route.fulfill({status:404}));
    const page = await ctx.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    const cloud = page.locator('header.top .route-cloud');
    try {
        // Participant links are never gated by the instructor sign-in.
        await page.goto(site+'#student');
        await page.waitForURL(/routewrite\//);
        assert.equal(await page.locator('.workspace-entry').count(),0);

        await page.goto(site);
        await page.locator('.workspace-entry h1').getByText('Pieteikšanās RouteMaster').waitFor();
        assert.equal(await page.locator('#nav-panel').isVisible(),false);
        assert.equal(await page.locator('#master-tabs').isVisible(),false);
        await page.locator('#entry-remember').check();
        await page.locator('#entry-local').click();
        await page.waitForURL(/#overview$/);
        await page.locator('#nav-panel').waitFor();
        assert.equal(await page.locator('#profile .profile-workspace').textContent(),'Lokāli');
        assert.match(await cloud.getAttribute('aria-label'),/Lokāli/);
        assert.equal(await page.locator('header.top').getAttribute('data-drive-status'),null);
        assert.equal(await page.locator('#foot .foot-storage').textContent(),'Dati paliek tavā ierīcē');
        // Simulation is available without an activity and explains itself.
        await page.goto(site+'#simulations');
        await page.locator('#main').getByText('Kā notiek simulācija').waitFor();
        await page.locator('#main a[href="routecards/?view=editor"]').waitFor();
        // About and privacy explain the tool and are linked from the footer.
        await page.locator('#foot a[href="#about"]').click();
        await page.locator('#main').getByRole('link',{name:'Atvērt ceļvedi'}).waitFor();
        await page.locator('#foot a[href="#privacy"]').click();
        await page.locator('#main').getByText('Kur dati glabājas').waitFor();
        // The logo reloads the instructor page like RouteCheck.
        await page.evaluate(()=>{ window.beforeReload = true; });
        await Promise.all([page.waitForEvent('load'),page.locator('#master-brand').click()]);
        assert.equal(await page.evaluate(()=>window.beforeReload),undefined);
        await page.goto(site+'#overview');
        await ctx.setOffline(true);
        await page.locator('header.top.connection-offline').waitFor();
        await ctx.setOffline(false);
        await page.locator('header.top:not(.connection-offline)').waitFor();

        // Instructor tools opened directly in a new tab without a choice ask first and then return.
        await page.evaluate(()=>{ localStorage.removeItem('route-suite:entry'); });
        const direct = await ctx.newPage();
        direct.on('pageerror',e=>errors.push(e.message));
        await direct.goto(site+'routecheck/?view=data');
        await direct.waitForURL(/#account$/);
        await direct.locator('.workspace-entry').getByText(/RouteCheck/).waitFor();
        assert.equal(await direct.locator('.workspace-entry a[href="#overview"]').count(),0);
        await direct.locator('#entry-remember').check();
        await direct.locator('#entry-local').click();
        await direct.waitForURL(/routecheck\/\?view=data$/);
        await direct.locator('#top .profbtn').waitFor();
        await direct.goto(site+'routecards/');
        await direct.locator('#top .profbtn').waitFor();
        assert.doesNotMatch(direct.url(),/#account/);
        // Participant entry points stay open without sign-in.
        const learner = await ctx.newPage();
        await learner.evaluate(()=>0);
        await learner.goto(site+'routewrite/');
        await learner.waitForTimeout(800);
        assert.match(learner.url(),/routewrite\/(#scan-task)?$/);
        await learner.close();
        // A foreign return target is ignored.
        await direct.goto(site+'?return=https%3A%2F%2Fexample.invalid%2F#account');
        await direct.locator('#entry-local').click();
        await direct.waitForURL(/#overview$/);
        assert.match(direct.url(),/^http:\/\/127\.0\.0\.1/);
        await direct.close();

        // Remembered choice skips the entry page in a new tab.
        const second = await ctx.newPage();
        await second.goto(site);
        await second.locator('#nav-panel').waitFor();
        assert.equal(await second.locator('.workspace-entry').count(),0);
        await second.close();

        // Cloud button without Drive opens the Google Drive panel (V5.12.11); its link leads to the settings.
        await cloud.click();
        await page.locator('.route-cloud-pop #drive-connect').waitFor();
        await page.locator('.route-cloud-pop [data-cloud-settings]').click();
        await page.waitForURL(/#settings$/);
        await page.locator('#main').getByText('Pašreizējā darba vide').waitFor();
        await page.locator('#exit-workspace').click();
        await page.waitForURL(/#account$/);
        assert.equal(await page.evaluate(()=>localStorage.getItem('route-suite:entry')),null);

        // Google sign-in from the entry page, password, then straight to the overview.
        await page.locator('#entry-google').click();
        await page.locator('#entry-drive #drive-secret').waitFor();
        await page.locator('#drive-secret').fill('synthetic-entry-password');
        await page.locator('#drive-confirm').fill('synthetic-entry-password');
        await page.locator('#drive-unlock').click();
        await page.waitForURL(/#overview$/);
        await page.locator('header.top .route-cloud.ok').waitFor();
        assert.equal(await page.locator('#profile .profile-workspace').textContent(),'Google');
        assert.equal(await page.locator('#foot .foot-storage').textContent(),'Sinhronizē ar Google Drive');
        assert.match(await page.locator('#profile').getAttribute('aria-label'),/entry@example\.invalid/);
        assert.equal(await page.evaluate(()=>routeSuite.read('master-profile')),'Testa Vadītājs');
        assert.equal(files.size,1);
        for (const {body} of files.values()) assert(!body.includes('Testa Vadītājs') && !body.includes('googleusercontent'));
        assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('route-suite:drive:v1')).email),'entry@example.invalid');

        // Header cloud syncs; yellow line while sending, no line when synced.
        await page.locator('#profile').click();
        await page.locator('#master-profile input').fill('Cits vārds');
        await page.locator('#master-profile button').click();
        await page.locator('#profile-google').getByText(/Testa Vadītājs/).waitFor();
        await cloud.click();
        await page.locator('header.top .route-cloud.ok').waitFor();
        assert(files.get('1').version > 1);
        assert.equal(await page.locator('header.top').getAttribute('data-drive-status'),null);

        // Same cloud in the instructor tools while Drive is linked.
        await page.goto(site+'routecards/');
        await page.locator('#top .route-cloud').waitFor();
        assert.match(await page.locator('#top .route-cloud').getAttribute('aria-label'),/Google Drive/);
        assert.equal(await page.locator('#top .profile-workspace').textContent(),'Google');

        // A new tab without a Google session asks to sign in again instead of pretending to sync.
        const fresh = await ctx.newPage();
        fresh.on('pageerror',e=>errors.push(e.message));
        await fresh.goto(site);
        await fresh.locator('.workspace-entry #entry-recent').getByText('entry@example.invalid').waitFor();
        await fresh.locator('#entry-local').click();
        await fresh.locator('header.top .route-cloud.auth').waitFor();
        assert.equal(await fresh.locator('header.top').getAttribute('data-drive-status'),'auth');
        await fresh.close();
        assert.deepEqual(errors,[]);
        // V5.9.5: a bookmarked instructor page also asks first (like the tools), then opens that page.
        const bookmarkCtx = await browser.newContext({entryGate:true});
        try {
            const bm = await bookmarkCtx.newPage();
            await bm.goto(site + '#activities');
            await bm.locator('#entry-local').waitFor();
            await bm.locator('#entry-local').click();
            await bm.locator('#main h1', {hasText: 'Aktivitātes'}).waitFor();
            assert.equal(new URL(bm.url()).hash, '#activities');
            await bm.goto(site + '#privacy');
            await bm.locator('#main h1').first().waitFor();
            assert.equal(await bm.locator('#entry-local').count(), 0, 'public pages never ask');
        } finally { await bookmarkCtx.close(); }
        console.log('Passed: workspace entry (Google / local / last Google / remember / exit), participant bypass, header cloud states, connection line, offline line, Google badge and name, cloud in RouteCards.');
    } catch (e) {
        console.log('Entry UI', page.url(), await page.locator('#drive output').allTextContents().catch(()=>[]), errors);
        throw e;
    } finally { await ctx.close(); }
};
