const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');

// Old RouteCheck Google Drive copy -> RouteMaster. Synthetic data, sealed exactly as RouteCheck 6.x did
// (PBKDF2-SHA256 310000 -> AES-GCM, format routecheck-cloud v1). Only Google transport is substituted.
async function seal(obj, password) {
    const salt = webcrypto.getRandomValues(new Uint8Array(16)), iv = webcrypto.getRandomValues(new Uint8Array(12));
    const base = await webcrypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await webcrypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:310000}, base, 256);
    const key = await webcrypto.subtle.importKey('raw', bits, 'AES-GCM', false, ['encrypt']);
    const data = await webcrypto.subtle.encrypt({name:'AES-GCM',iv}, key, new TextEncoder().encode(JSON.stringify(obj)));
    const b64 = a => Buffer.from(a).toString('base64');
    return JSON.stringify({format:'routecheck-cloud',v:1,kdf:'PBKDF2-SHA256',iter:310000,salt:b64(salt),iv:b64(iv),z:0,data:b64(data),at:Date.now()});
}

module.exports = async ({browser,site,record,work}) => {
    const password = 'synthetic-old-routecheck';
    const methods = [], errors = [];
    const context = await browser.newContext();
    context.setDefaultTimeout(20000);
    try {
        record = structuredClone(record);
        record.subs = [work];
        delete record.routeContext;
        delete record.routeReviewRevision;
        // Shaped like a real RouteCheck Drive snapshot: no v/activeId, tomb with a deleted task, an older draft
        // without incidents/permissions, and a damaged record that must be skipped, not abort the import.
        const deleted = {...structuredClone(record), id:'deleted-task-1', mt:1, subs:[]};
        const older = {id:'older-draft-1', title:'Vecs melnraksts', refs:[{}], cfg:{}, given:{}, graded:{}, published:null, subs:[]};
        const damaged = {id:'damaged-1', title:7, refs:'x'};
        const file = await seal({workspace:{tasks:{[record.id]:record,[deleted.id]:deleted,[older.id]:older,[damaged.id]:damaged},
            tomb:{[deleted.id]:Date.now()},pending:[{t:'not-a-packet'}],insDefault:[],profile:null},from:'Vecais Vadītājs',device:'test'}, password);
        const headers = {'access-control-allow-origin':'*','access-control-allow-headers':'*'};
        await context.route('https://accounts.google.com/gsi/client', route => route.fulfill({contentType:'application/javascript',
            body:`window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>o.callback({access_token:'legacy-test',expires_in:3600})})}}}`}));
        await context.route('https://www.googleapis.com/**', route => {
            const req = route.request(), url = new URL(req.url());
            if (req.method() === 'OPTIONS') return route.fulfill({headers,status:204});
            methods.push(req.method());
            assert.equal(req.headers().authorization,'Bearer legacy-test');
            if (url.pathname.endsWith('/files')) {
                assert.equal(url.searchParams.get('spaces'),'appDataFolder');
                assert.match(url.searchParams.get('q'),/routecheck-workspace\.rcsync/);
                return route.fulfill({headers,json:{files:[{id:'old-1',modifiedTime:'2026-12-01T10:00:00Z'}]}});
            }
            assert.equal(url.searchParams.get('alt'),'media');
            return route.fulfill({headers,contentType:'application/octet-stream',body:file});
        });
        const page = await context.newPage();
        page.on('pageerror', e => errors.push(e.message));
        await page.goto(site+'routecards/?view=data');
        await page.locator('#legacy-drive').waitFor();
        await page.waitForFunction(() => !!window.google?.accounts?.oauth2);
        await page.locator('#legacy-drive').click();
        await page.locator('#legacy-status').getByText(/Ievadi veco/).waitFor();
        await page.locator('#legacy-drive-password').fill('wrong-password');
        await page.locator('#legacy-drive').click();
        await page.locator('#legacy-status').getByText(/Nepareiza vecā/).waitFor();
        assert.equal(await page.evaluate(() => routeSuite.read('master')),null);
        await page.locator('#legacy-drive-password').fill(password);
        let question = '';
        page.once('dialog', d => { question = d.message(); d.accept(); });
        await page.locator('#legacy-drive').click();
        await page.waitForURL(/#results$/);
        const info = await page.evaluate(() => {
            const item = routeSuite.read('master').activities[0];
            const rows = item.groups.flatMap(group => routeSuite.assignments({activity:item.id,group}).map(entry => ({entry,suffix:item.id+':'+group+':'+entry.task})));
            const live = rows.find(r => r.entry.learner);
            return {qr:live.entry.learner.startsWith('#task='),percent:routeSuite.read('results:'+live.suffix).results[0]?.percent,
                drafts:rows.filter(r => r.entry.draft).length,profile:routeSuite.read('master-profile')};
        });
        assert.deepEqual(info,{qr:true,percent:100,drafts:1,profile:'Vecais Vadītājs'});
        assert.match(question,/pārcelt 2 jaunus ierakstus ar 1 iesniegumiem/);
        assert.match(question,/RouteCheck dzēsti: 1/);
        assert.match(question,/bojāti: 1/);
        assert(methods.length >= 4 && methods.every(m => m === 'GET'), 'Drive must only be read: ' + methods.join(','));
        assert.deepEqual(errors,[]);
        console.log('Passed: old RouteCheck Google Drive copy found, wrong password rejected, decrypted; deleted, damaged and old-format records handled; imported with keys and 100% result; Drive only read.');
    } finally { await context.close(); }
};
