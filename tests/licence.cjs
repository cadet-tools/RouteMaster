'use strict';
// The licence card of the joint test address (docs/ACCOUNTS-LICENSING.md). The licence server is made up here; the real one has its own tests in
// the private repository. The card shows the state, starts the trial and limits nothing; the public build has no card at all.
//   node tests/licence.cjs <site built with ROUTE_LICENCES> <public site>
const assert = require('node:assert/strict'), { webcrypto: { subtle } } = require('node:crypto');
const { runAlone } = require('./remote-server.cjs');
const b64 = x => Buffer.from(x).toString('base64url'), key = 'route-suite:license:v1', rsa = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) };

module.exports = async ({ browser, site, publicSite = process.argv[3] }) => {
    const own = await subtle.generateKey(rsa, true, ['sign', 'verify']), stranger = await subtle.generateKey(rsa, true, ['sign', 'verify']), jwk = { ...await subtle.exportKey('jwk', own.publicKey), kid: 'k' };
    const sec = () => Math.floor(Date.now() / 1000), day = 86400, asked = [], errors = [], contexts = [];
    let state = { state: 'demo', ends: null, can_try: true }, up = true, signer = own.privateKey;
    const certificate = async () => { const text = b64(JSON.stringify({ alg: 'RS256', kid: 'k' })) + '.' + b64(JSON.stringify({ aud: 'routemaster', sub: '1', state: state.state, plan: 'full', ends: state.ends, grace_until: state.ends && state.ends + 14 * day, exp: sec() + 30 * day })); return text + '.' + b64(await subtle.sign(rsa.name, signer, Buffer.from(text))); };
    const open = async (at, options = {}) => {
        const ctx = await browser.newContext({ locale: 'lv-LV', serviceWorkers: 'block', ...options }); contexts.push(ctx); ctx.setDefaultTimeout(15000);
        await ctx.route('https://accounts.google.com/gsi/client', r => r.fulfill({ contentType: 'text/javascript', body: "window.google={accounts:{id:{initialize(o){this.o=o},renderButton(e){const b=document.createElement('button');b.type='button';b.textContent='Google tests';b.onclick=()=>this.o.callback({credential:'id'});e.replaceChildren(b)}}}}" }));
        await ctx.route(/\/licences\/v1\//, async r => {
            const path = new URL(r.request().url()).pathname.split('/v1/')[1]; asked.push(path); if (!up) return r.fulfill({ status: 503, json: { error: 'not-ready' } });
            if (path === 'keys') return r.fulfill({ json: { keys: [jwk] } });
            if (path === 'session') return r.fulfill({ json: { token: 't', email: 'vaditajs@example.invalid', admin: false, ...state } });
            if (path === 'trial') { if (!state.can_try) return r.fulfill({ status: 409, json: { error: 'trial-used' } }); state = { state: 'trial', ends: sec() + 30 * day, can_try: false }; return r.fulfill({ json: state }); }
            return r.fulfill({ json: { certificate: await certificate() } });
        });
        const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message)); await page.goto(at + '#settings'); await page.locator('#drive').waitFor(); return page;
    };
    const text = page => page.locator('#licence').innerText(), says = (page, what) => page.locator('#licence').filter({ hasText: what }).waitFor();
    try {
        // The public build: no card, no request.
        const old = await open(publicSite); await old.waitForTimeout(500); assert.equal(await old.locator('#licence').count(), 0); assert.deepEqual(asked, []); await old.goto(publicSite + '#privacy'); assert.doesNotMatch(await old.locator('main').innerText(), /Licenču serveris/); console.log('The public build has no licence card: ok');

        // A server that is not there yet changes nothing else.
        up = false; const page = await open(site); await page.waitForTimeout(500); assert.deepEqual(asked, [], 'nothing is asked before the press'); assert.equal(await page.locator('script[src*="gsi/client"]').count(), 0); await page.locator('#licence-open').click(); await says(page, 'vēl nav pieslēgts'); assert.equal(await page.evaluate(k => localStorage.getItem(k), key), null);
        up = true; await page.reload(); await page.locator('#licence-open').click(); await page.getByRole('button', { name: 'Google tests' }).click(); await says(page, 'Demonstrācija'); await page.getByRole('button', { name: 'Sākt izmēģinājumu' }).click(); await says(page, 'Izmēģinājums sākts.'); assert.match(await text(page), /Visas funkcijas līdz \d\d\.\d\d\.\d{4}\./); assert.equal(await page.locator('#licence-try').count(), 0);
        console.log('Sign in, demo, trial: ok');
        // Kept on this device only.
        assert.equal(await page.evaluate(k => instructorBackup.keys().includes(k) || instructorBackup.permitted(k), key), false); await page.reload(); await says(page, 'Visas funkcijas līdz'); console.log('The state stays on the device, not in backups or Drive: ok');
        // Nothing is limited in any state: work is made in the demo state and after the end too.
        const put = async (claims, age = 0) => { await page.evaluate(([k, claims, age]) => { const v = JSON.parse(localStorage.getItem(k)); v.claims = { ...v.claims, ...claims }; v.checked = Date.now() - age; localStorage.setItem(k, JSON.stringify(v)); }, [key, claims, age]); await page.reload(); await page.locator('#licence').waitFor(); };
        await put({ state: 'ended', ends: sec() - day }); await says(page, 'Tavi dati paliek.'); await page.goto(site + '#groups'); await page.locator('#group [name=name]').fill('Pēc beigām'); await page.locator('#group button').click(); await page.getByText('Pēc beigām').first().waitFor(); await page.goto(site + '#settings'); console.log('An ended licence limits nothing: ok');
        await put({ state: 'licence', ends: null }); await says(page, 'Beztermiņa.'); await put({ state: 'licence', ends: sec() - day, grace_until: sec() + 13 * day }); await says(page, 'pēctermiņš');
        // Renewed by itself once a day; a server fault or a foreign signature keeps the last good one.
        const kept = () => page.evaluate(k => localStorage.getItem(k), key); state = { state: 'licence', ends: null }; await put({ state: 'trial', ends: sec() + day }, 2 * 864e5); await says(page, 'Beztermiņa.'); assert.ok(asked.includes('renew'));
        for (const [name, set] of [['fault', () => { up = false; }], ['foreign', () => { up = true; signer = stranger.privateKey; }]]) { await put({ state: 'licence', ends: null }, 2 * 864e5); set(); const before = await kept(); await page.reload(); const n = asked.length; while (!asked.slice(n).includes('renew')) await page.waitForTimeout(100); await page.waitForTimeout(400); assert.equal(await kept(), before, name); await says(page, 'Beztermiņa.'); }
        signer = own.privateKey; console.log('Renewed daily, a fault never takes the licence away: ok');
        // Phone, English.
        state = { state: 'ended', ends: sec() - day, can_try: false }; const phone = await open(site, { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }); await phone.evaluate(() => routeSuite.write('ui-language', 'en')); await phone.reload(); await phone.locator('#licence-open').click(); await phone.getByRole('button', { name: 'Google tests' }).click(); await says(phone, 'Licence ended'); assert.doesNotMatch(await text(phone), /[āčēģīķļņšūž]/i); assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.deepEqual(errors, []); console.log('licence: OK');
    } finally { for (const c of contexts) await c.close().catch(() => { }); }
};
if (require.main === module) runAlone(module.exports);
