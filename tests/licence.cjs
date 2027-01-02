'use strict';
// The leader's licence in every module of the joint test build (docs/ACCOUNTS-LICENSING.md, sections 5 and 6). The licence server is made up here
// (licence-seed.cjs); the real one has its own tests in the private repository. New work and issuing ask the licence, everything else never does,
// participants never do, and a public build has nothing of it.
//   node tests/licence.cjs <site built with ROUTE_LICENCES=enforce> <public site>
const assert = require('node:assert/strict');
const { runAlone } = require('./remote-server.cjs'), { maker, sec, DAY: day, KEY: key } = require('./licence-seed.cjs');

module.exports = async ({ browser, site, publicSite = process.argv[3] }) => {
    const own = await maker('k'), stranger = await maker('k'), asked = [], errors = [], contexts = [];
    let state = own.claims('demo', null, { can_try: true }), up = true, signer = own, refuse = '', sessionBody = null, email = 'vaditajs@example.invalid';
    const google = "window.google={accounts:{id:{initialize(o){this.o=o},renderButton(e){const b=document.createElement('button');b.type='button';b.textContent='Google tests';b.onclick=()=>this.o.callback({credential:'x.'+btoa(JSON.stringify({sub:window.googleSub||'g1'}))+'.x'});e.replaceChildren(b)},disableAutoSelect(){}}}}";
    const device = async (options = {}) => {
        const ctx = await browser.newContext({ locale: 'lv-LV', serviceWorkers: 'block', ...options }); contexts.push(ctx); ctx.setDefaultTimeout(15000);
        await ctx.route('https://accounts.google.com/gsi/client', r => r.fulfill({ contentType: 'text/javascript', body: google }));
        await ctx.route(/\/licences\/v1\//, async r => {
            const path = new URL(r.request().url()).pathname.split('/v1/')[1], answer = { can_try: state.can_try, state: state.state }; asked.push(path); if (!up) return r.fulfill({ status: 503, json: { error: 'not-ready' } });
            if (path === 'config') return r.fulfill({ json: { home: 'https://admin.example.invalid/', trial_days: 45 } });
            if (path === 'keys') return r.fulfill({ json: { keys: [own.jwk] } });
            if (path === 'out') return r.fulfill({ json: { ok: true } });
            if (refuse) return r.fulfill({ status: 401, json: { error: refuse } });
            if (path === 'session') { sessionBody = r.request().postDataJSON(); return r.fulfill({ json: { token: 't', email, admin: false, ...answer } }); }
            if (path === 'trial') { if (!state.can_try) return r.fulfill({ status: 409, json: { error: 'trial-used' } }); state = own.claims('trial', sec() + 30 * day); return r.fulfill({ json: { can_try: false } }); }
            if (path === 'code') { if (r.request().postDataJSON().code !== 'RM-AAAA-BBBB-CCCC-DDDD') return r.fulfill({ status: 404, json: { error: 'bad-code' } }); state = own.claims('licence', sec() + 365 * day); return r.fulfill({ json: { ok: true } }); }
            return r.fulfill({ json: { certificate: await signer.sign(state) } });
        });
        return ctx;
    };
    const open = async (ctx, path) => { const page = await ctx.newPage(); page.on('pageerror', e => errors.push(path + ': ' + e.message)); await page.goto(site + path); return page; };
    const settings = async ctx => { const page = await open(ctx, '#settings'); await page.locator('#licence').waitFor(); return page; };
    const says = (page, what, where = '#licence') => page.locator(where).filter({ hasText: what }).first().waitFor();
    const put = async (ctx, claims, more) => { const page = await settings(ctx); await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, await own.entry(claims, more)]); await page.reload(); await page.locator('#licence').waitFor(); return page; };
    // All work of this device: what a refused action must not change.
    const work = page => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(k => /^route-suite:v1:(master|map|map-pub|go-|lab-lead)/.test(k)).sort().map(k => [k, localStorage.getItem(k)])));
    const question = page => page.locator('dialog.route-licence');
    const close = async (page, text) => { await question(page).waitFor(); if (text) assert.match(await question(page).innerText(), text); await question(page).getByRole('button', { name: 'Aizvērt' }).click(); await question(page).waitFor({ state: 'detached' }); };

    // Every place where new work begins or is issued. `yes` proves that the same press works with a licence.
    const ways = {
        'activity': async (ctx, yes) => { const page = await open(ctx, '#activities'); const act = async () => { await page.locator('#activity [name=name]').fill('Nodarbība'); await page.locator('#activity button[type=submit]').click(); }; await act(); yes ? await page.waitForURL(/#activities\/./) : await close(page); return page; },
        'quick card': async (ctx, yes) => { const page = await open(ctx, '#overview'), form = page.locator('#quick-card'); await form.waitFor({ state: 'attached' }); await form.evaluate(f => { f.closest('details').open = true; }); await form.locator('[name=name]').fill('Ātrā'); await form.locator('[name=newGroup]').fill('2. vads'); await form.locator('button').last().click(); yes ? await page.waitForURL(/routecards/) : await close(page); return page; },
        'card': async (ctx, yes) => { const page = await open(ctx, 'routecards/?view=editor'); await page.locator('[data-a=newTask]:visible').first().waitFor(); const n = () => page.evaluate(() => Object.keys(workspace.tasks).length), before = await n(); await page.locator('[data-a=newTask]:visible').first().click(); if (yes) { await page.waitForFunction(x => Object.keys(workspace.tasks).length > x, before); } else { await close(page); assert.equal(await n(), before); } return page; },
        'card issue': async (ctx, yes) => { const page = await open(ctx, 'routecards/?view=editor'); await page.waitForFunction(() => typeof publish === 'function' && !!activeRecord()); await page.waitForTimeout(300); const text = await page.evaluate(async () => { activeRecord().mapUse = { mode: 'paper' }; try { await publish(true); return publicTask ? 'issued' : 'nothing'; } catch (e) { return e.message; } }); if (yes) assert.doesNotMatch(text, /izmēģinājum|Licence|Jaunu darbu/); else { assert.match(text, /izmēģinājum|Jaunu darbu/); assert.equal(await page.evaluate(() => !!publicTask), false); await close(page); } return page; },
        'map': async (ctx, yes) => { const page = await open(ctx, 'routemap/'); await page.getByRole('button', { name: 'Jauna karte' }).click(); if (!yes) { await close(page); return page; } await page.getByRole('dialog').getByLabel('Nosaukums').fill('Meža karte'); await page.getByRole('button', { name: 'Izveidot', exact: true }).click(); await page.locator('.map-canvas').waitFor();
            await page.evaluate(() => { const store = routeMapStore.create({ storage: localStorage }), p = store.get(location.hash.slice(1).split('/')[0]); p.points = [['S', 56.95, 24.1, 'start'], ['31', 56.951, 24.101, 'control'], ['F', 56.9505, 24.104, 'finish']].map(([name, lat, lng, role]) => ({ id: 'p' + name, name, role, symbol: role === 'start' ? 'triangle' : role === 'finish' ? 'double' : 'circle', legend: 'Vieta ' + name, code: 'MARK' + name, notes: 'Piezīme ' + name, pos: { space: 'wgs84', lat, lng } })); p.routes = [{ ...(p.routes[0] || { id: 'rt-1' }), name: 'Aplis', pointIds: ['pS', 'p31', 'pF'] }]; store.save(p); }); return page; },
        'course': async (ctx, yes) => { const page = await open(ctx, 'routego/#new'); await page.getByRole('button', { name: 'Izveidot distanci' }).first().click(); if (!yes) { await close(page); return page; } await page.getByRole('button', { name: 'Izveidot', exact: true }).click(); await page.locator('.go-stop').nth(1).waitFor(); return page; },
        'course issue': async (ctx, yes) => { const page = await open(ctx, 'routego/'); const href = await page.locator('a', { hasText: 'Atvērt' }).first().getAttribute('href'); await page.goto(site + 'routego/' + href + '/issue'); await page.locator('[data-go=issue]').click(); yes ? await page.waitForURL(/#issue\//) : await close(page); return page; },
        'lab': async (ctx, yes) => { const page = await open(ctx, 'routelab-lead/#new'); await page.fill('[name=title]', 'Darbs'); await page.click('[data-issue]'); yes ? await page.waitForURL(/#task=/) : await close(page); return page; },
        'lab access': async (ctx, yes) => { const page = await open(ctx, 'routelab-lead/#access'), n = () => page.locator('[data-grant]').count(), before = await n(); await page.click('[data-grant-new]'); if (yes) await page.locator('[data-grant]').nth(before).waitFor(); else { await close(page); assert.equal(await n(), before); } return page; }
    };
    const every = async (ctx, yes, names = Object.keys(ways)) => { for (const name of names) { const before = yes || name === 'card' || name === 'card issue' ? null : await settings(ctx).then(async p => { const w = await work(p); await p.close(); return w; }); let page; try { page = await ways[name](ctx, yes); } catch (e) { e.message = name + (yes ? ' (allowed)' : ' (refused)') + ': ' + e.message; throw e; } if (before) assert.equal(await work(page), before, name + ': nothing is written'); await page.close(); } };

    const parts = {
        async plain() {
            const ctx = await device(), page = await ctx.newPage(); await page.goto(publicSite + '#settings'); await page.locator('#drive').waitFor(); await page.waitForTimeout(400);
            assert.equal(await page.locator('#licence').count(), 0); assert.equal(await page.evaluate(() => typeof routeLicence), 'undefined'); for (const path of ['routecards/', 'routemap/', 'routego/']) { if (!(await ctx.request.get(publicSite + path)).ok()) continue; await page.goto(publicSite + path); assert.equal(await page.locator('script[src*="licence"]').count(), 0); } assert.deepEqual(asked, []); console.log('The public build has nothing of it: ok');
        },
        async demo() {
            const ctx = await device(); let page = await settings(ctx); await says(page, 'Demonstrācija'); await says(page, 'Nav pieslēgts'); await page.waitForTimeout(400); assert.deepEqual(asked, [], 'nothing is asked before the press'); assert.equal(await page.locator('script[src*="gsi/client"]').count(), 0);
            await every(ctx, false, ['activity', 'quick card', 'card', 'card issue', 'map', 'lab', 'lab access']);
            // Groups and people are not new work, and a tool without a licence opens like any other.
            await page.goto(site + '#groups'); await page.locator('#group [name=name]').fill('Grupa'); await page.locator('#group button').click(); await page.getByText('Grupa').first().waitFor();
            for (const path of ['routewrite/', 'routego/run/', 'routeplay/', 'routelab/', 'routetools/']) { const n = asked.length; await page.goto(site + path); await page.waitForTimeout(500); assert.equal(await page.evaluate(() => typeof routeLicence), 'undefined', path); assert.equal(asked.length, n, path); }
            console.log('Without a licence: nine doors closed, participants and tools untouched: ok');
            // A server that is not there says so and changes nothing else.
            up = false; await page.goto(site + '#settings'); await page.locator('#licence-open').click(); await says(page, 'serveris šobrīd nav pieejams'); up = true; await page.locator('#licence-retry').click(); await page.getByRole('button', { name: 'Google tests' }).click(); await says(page, 'Šim kontam vēl nav izmēģinājuma'); await says(page, email); assert.equal(sessionBody.existing, false);
            await says(page, 'Pieejams, 45 dienas'); await page.getByRole('button', { name: 'Sākt izmēģinājumu (45 dienas)' }).click(); await says(page, 'Izmēģinājums sākts.'); assert.match(await page.locator('#licence-term').innerText(), /^\d\d\.\d\d\.\d{4}$/); assert.equal(await page.locator('#licence-try').count(), 0);
            assert.equal(await page.evaluate(k => instructorBackup.keys().includes(k) || instructorBackup.permitted(k), key), false, 'not in backups or Drive'); await page.close();
            await every(ctx, true); console.log('Trial: every door opens: ok');

            // The end: own work opens, goes out and comes in; only new work is closed.
            page = await put(ctx, own.claims('ended', sec() - day)); await says(page, 'Tavi dati, eksports, sinhronizācija un jau izdotie uzdevumi paliek'); await page.goto(site + '#overview'); await says(page, 'Licence beigusies', '.licence-notice'); await page.close(); await every(ctx, false);
            page = await open(ctx, '#data'); const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]); assert.ok(file.suggestedFilename()); await page.goto(site + 'routego/'); await page.getByText('Aplis').first().waitFor(); await page.goto(site + 'routemap/'); await page.getByText('Meža karte').first().waitFor();
            await page.goto(site + 'routelab-lead/'); await page.getByText('Darbs').first().waitFor(); await page.goto(site + 'routecards/?view=editor'); await page.waitForFunction(() => typeof publish === 'function' && !!activeRecord()); await page.waitForTimeout(300);
            assert.equal(await page.evaluate(async () => { publicTask = { id: 'x' }; try { await publish(true); } catch { } return document.querySelectorAll('dialog.route-licence').length; }), 0, 'an issued task is not asked about'); await page.close(); console.log('After the end: own data and issued work stay: ok');
        },
        async states() {
            const ctx = await device(), may = page => page.evaluate(() => routeLicence.allows('map.new'));
            let page = await put(ctx, own.claims('licence')); await says(page, 'Beztermiņa.'); assert.equal(await may(page), true); await page.close(); page = await put(ctx, own.claims('licence', sec() - day)); await says(page, 'Licence beigusies'); assert.equal(await may(page), false, 'no extra days'); await page.close();
            for (const [c, text] of [[own.claims('licence', sec() + 60, { exp: sec() + 60 }), 'Derīga līdz'], [own.claims('waiting', sec() + 30 * day, { starts: sec() + 5 * day }), 'Licence vēl nav sākusies'], [own.claims('suspended', sec() + 30 * day), 'Licence apturēta'], [own.claims('revoked'), 'Licence atsaukta'], [own.claims('licence', null, { owner: true }), 'Pilna piekļuve bez licences'], [own.claims('licence', null, { env: 'public' }), 'Licence jāpārbauda']]) { page = await put(ctx, c); await says(page, text); assert.equal(await may(page), c.state === 'licence' && c.env === 'test', text); if (c.owner) assert.equal(await page.locator('#licence-code').count(), 0); await page.close(); }
            // Without internet to the end of the certificate, then a check is needed; a clock turned back does not help.
            page = await put(ctx, own.claims('licence', null, { exp: sec() + 5 * day }), { checked: Date.now() - 20 * 864e5 }); up = false; assert.equal(await may(page), true); await page.close(); page = await put(ctx, own.claims('licence', null, { exp: sec() - 60 })); await says(page, 'Licence jāpārbauda'); assert.equal(await may(page), false); await page.close();
            page = await put(ctx, own.claims('trial', sec() + 5 * day), { seen: Date.now() + 10 * 864e5 }); await says(page, 'Licence beigusies'); up = true; await page.close(); console.log('Terms, no internet, a clock turned back: ok');
            // Claims changed by hand, and a certificate of a stranger.
            const real = own.claims('ended', sec() - day); page = await put(ctx, real, { claims: own.claims('licence') }); await says(page, 'Licence jāpārbauda'); assert.equal(await may(page), false); await page.close();
            state = own.claims('licence'); page = await put(ctx, own.claims('licence'), { jwk: stranger.jwk }); await says(page, 'Licence jāpārbauda'); await page.locator('#licence-check').click(); await says(page, 'Pārbaudīts.'); await says(page, 'Beztermiņa.'); assert.equal(await may(page), true); console.log('Changed by hand: a check is asked: ok');
            // Renewed once a day; a fault, a foreign signature keep the last good one; a revoked licence and a refused certificate end it.
            const old = { checked: Date.now() - 2 * 864e5 }, kept = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)).certificate, key), renewed = async () => { const n = asked.length; page = await put(ctx, own.claims('licence'), old); while (!asked.slice(n).includes('renew')) await page.waitForTimeout(100); await page.waitForTimeout(400); };
            for (const [name, set] of [['fault', () => { up = false; }], ['foreign', () => { up = true; signer = stranger; }]]) { set(); await renewed(); assert.equal(await may(page), true, name); assert.equal(await page.evaluate(k => JSON.parse(localStorage.getItem(k)).checked, key), old.checked, name); await page.close(); }
            signer = own; state = own.claims('ended', sec() - 60); await renewed(); await says(page, 'Licence beigusies'); assert.equal(await may(page), false, 'revoked'); await page.close(); refuse = 'sign-in'; await renewed(); await says(page, 'Licence jāpārbauda'); refuse = ''; console.log('Renewed daily, a fault never takes the licence away, a revoked one ends: ok');
            // A certificate from before V1.1, and a licence whose first day has come, are exchanged at once and not the next day.
            for (const c of [own.claims('licence', null, { env: undefined, sub: 'g1' }), own.claims('waiting', null, { starts: sec() - 5 })]) { await page.close(); state = own.claims('licence'); const n = asked.length; page = await put(ctx, c); while (!asked.slice(n).includes('renew')) await page.waitForTimeout(100); await says(page, 'Beztermiņa.'); } console.log('Older certificates and a first day: exchanged at once: ok');
            // An activation code: a wrong one changes nothing, the right one is an ordinary licence. It is typed before or after the sign-in.
            await page.close(); state = own.claims('demo'); page = await put(ctx, state); const code = async x => { await page.locator('#licence-code').evaluate(d => { d.open = true; }); await page.locator('#licence-code input').fill(x); await page.locator('#licence-code button').click(); }; await code('RM-XXXX'); await says(page, 'Pieslēdzies ar Google kontu'); await page.getByRole('button', { name: 'Google tests' }).click(); await says(page, 'Šāda koda nav'); assert.equal(await may(page), false); if (process.env.LICENCE_SHOTS) await page.locator('#licence').screenshot({ path: process.env.LICENCE_SHOTS + '/code.png' }); await code('RM-AAAA-BBBB-CCCC-DDDD'); await says(page, 'Kods aktivizēts.'); assert.equal(await page.getByText('Saglabāts.').count(), 0, 'no other answer'); await says(page, 'Derīga līdz'); assert.equal(await may(page), true); console.log('Activation code: ok');
            // One Google account for the licence and for Drive.
            const linked = who => page.evaluate(async w => { const h = await routeLicence.whoIs(w); localStorage.setItem('route-suite:drive:v1', JSON.stringify({ owner: h, device: 'd', clock: {}, epoch: 'e', email: 'x@example.invalid' })); }, who); await linked('g2'); await page.reload(); await says(page, 'savienots ar citu kontu'); await page.locator('#licence-switch').click(); await page.getByRole('button', { name: 'Google tests' }).click(); await says(page, 'savienots ar citu kontu'); await says(page, 'Nav pieslēgts'); await linked('g1'); await page.getByRole('button', { name: 'Google tests' }).click(); await says(page, email); assert.equal(await page.locator('#licence-other').count(), 0); await page.evaluate(() => localStorage.removeItem('route-suite:drive:v1')); await page.reload(); await page.locator('#licence').waitFor(); await says(page, email); console.log('One Google account for Drive and the licence: ok');
            // Another account, signing out.
            state = own.claims('licence'); email = 'cits@example.invalid'; await page.locator('#licence-switch').click(); await page.getByRole('button', { name: 'Google tests' }).click(); await says(page, 'cits@example.invalid'); await says(page, 'Beztermiņa.'); await page.locator('#licence-out').click(); await says(page, 'Izrakstījies'); await says(page, 'Nav pieslēgts'); assert.ok(asked.includes('out')); assert.equal(await page.evaluate(k => localStorage.getItem(k), key), null); email = 'vaditajs@example.invalid'; console.log('Another account and signing out: ok');
            // Warnings before the end.
            for (const [claims, text] of [[own.claims('licence', sec() + 20 * day), 'beidzas pēc 20 dienām'], [own.claims('licence', sec() + 6 * day), 'beidzas pēc 6 dienām'], [own.claims('licence', sec() + day - 60), 'beidzas pēc 1 dienas'], [own.claims('trial', sec() + day - 60), 'beidzas pēc 1 dienas']]) { await page.close(); page = await put(ctx, claims); await page.goto(site + '#overview'); await says(page, text, '.licence-notice'); await page.locator('#licence-later').click(); await page.reload(); await page.locator('.hero').waitFor(); assert.equal(await page.locator('.licence-notice').count(), 0); }
            await page.close(); page = await put(ctx, own.claims('trial', sec() + 20 * day)); await page.goto(site + '#overview'); await page.locator('.hero').waitFor(); assert.equal(await page.locator('.licence-notice').count(), 0); console.log('Warnings before the end: ok');
        },
        // Signing in for the licence asks no Drive permission; connecting Drive afterwards offers the same account and refuses another one.
        async drive() {
            const ctx = await device(); let sub = 'g2'; state = own.claims('licence'); await ctx.addInitScript(() => { Object.defineProperty(window, 'google', { configurable: true, set(v) { v.accounts.oauth2 = { initTokenClient: o => ({ requestAccessToken: x => { window.asked = { scope: o.scope, ...x }; o.callback({ access_token: 'test', expires_in: 3600 }); } }) }; Object.defineProperty(window, 'google', { value: v, writable: true, configurable: true }); } }); });
            await ctx.route('https://www.googleapis.com/**', r => r.fulfill({ headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, json: r.request().url().includes('userinfo') ? { sub, email: sub + '@example.invalid' } : { files: [] } }));
            const page = await settings(ctx); await page.locator('#licence-open').click(); await page.getByRole('button', { name: 'Google tests' }).click(); await says(page, 'Beztermiņa.'); assert.equal(await page.evaluate(() => window.asked), undefined, 'no Drive permission for a licence'); assert.match(await page.locator('#main').innerText(), /Google konts vaditajs@example\.invalid, dati šajā ierīcē/);
            await page.locator('#drive-connect').click(); await says(page, 'cits Google konts', '#drive output'); assert.deepEqual(await page.evaluate(() => [asked.login_hint, /drive\.appdata/.test(asked.scope), localStorage.getItem('route-suite:drive:v1')]), [email, true, null]); sub = 'g1'; await page.locator('#drive-connect').click(); await page.locator('#drive-confirm').waitFor(); console.log('Drive: a separate permission, the same account: ok');
        },
        async others() {
            // Somebody who worked here before the licences.
            const ctx = await device(); await ctx.addInitScript(() => { if (!localStorage.getItem('route-suite:v1:master')) localStorage.setItem('route-suite:v1:master', JSON.stringify({ activities: [], groups: [{ id: '11111111-1111-4111-8111-111111111111', name: 'Sena grupa' }], people: [] })); });
            let page = await settings(ctx); await says(page, 'Pārejas periods'); await says(page, '03.04.2027'); await page.close(); await every(ctx, true, ['activity', 'map']); page = await settings(ctx); state = own.claims('transition', Date.UTC(2027, 3, 3) / 1000); await page.locator('#licence-open').click(); await page.getByRole('button', { name: 'Google tests' }).click(); await says(page, 'vaditajs@example.invalid'); await says(page, 'Pārejas periods'); assert.equal(sessionBody.existing, true); console.log('Earlier users keep everything until one date: ok');
            // A beta tester: everything, until the beta ends.
            for (const ended of [false, true]) { const beta = await device(); await beta.addInitScript(e => { window.ROUTE_BETA = { modules: ['map'], features: [], ends: Date.now() + 864e5, ended: e }; }, ended); page = await settings(beta); await says(page, ended ? 'Beta piekļuve beigusies' : 'Beta testētājs'); await page.close(); await every(beta, !ended, ['map']); } console.log('Beta testers: ok');
            // Phone, English, dark.
            const phone = await device({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, colorScheme: 'dark' }); page = await settings(phone); await page.evaluate(() => localStorage.setItem('route-suite:v1:ui-language', 'en'));
            for (const [path, press] of [['#activities', async p => { await p.locator('#activity [name=name]').fill('A'); await p.locator('#activity button[type=submit]').click(); }], ['routemap/', p => p.getByRole('button', { name: 'New map' }).click()], ['routelab-lead/#new', p => p.click('[data-issue]')]]) {
                await page.close(); page = await open(phone, path); await press(page); await question(page).waitFor(); const text = await question(page).innerText(); assert.doesNotMatch(text, /[āčēģīķļņšūž]/i); assert.match(text, /trial/); const box = await question(page).boundingBox(); assert.ok(box.x >= 0 && box.x + box.width <= 360 && box.y >= 0, path); if (process.env.LICENCE_SHOTS) await page.screenshot({ path: process.env.LICENCE_SHOTS + '/gate-' + path.replace(/\W/g, '') + '.png' });
                assert.match(await question(page).getByRole('link', { name: 'Start the trial' }).getAttribute('href'), /\/RouteMaster\/#settings$/);
            }
            await question(page).getByRole('link', { name: 'Start the trial' }).click(); await says(page, 'Sign in with Google'); assert.doesNotMatch(await page.locator('#licence').innerText(), /[āčēģīķļņšūž]/i); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); if (process.env.LICENCE_SHOTS) await page.locator('#licence').screenshot({ path: process.env.LICENCE_SHOTS + '/card.png' }); console.log('Phone, English: ok');
        },
        // The sign beside the logo says who works here, in every leader module, by pointing, by a tap and by the keyboard; an ordinary licence has none.
        async sign() {
            const DAY = 86400;
            const mark = p => p.locator('.route-sign'), note = p => p.locator('.route-sign > div'), shots = process.env.LICENCE_SHOTS, wide = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
            const end = sec() + 12 * DAY - 60, kinds = [['trial', own.claims('trial', end), /Izmēģinājums[\s\S]*Atlikušas dienas: 12\./], ['owner', own.claims('licence', null, { owner: true }), /Īpašnieks[\s\S]*bez licences/], ['off', own.claims('suspended'), /Licence apturēta/], ['off', own.claims('ended', sec() - DAY), /Licence beigusies/], ['demo', own.claims('demo'), /Demonstrācija/]];
            for (const [name, claims, text] of kinds) {
                const ctx = await device(), page = await put(ctx, claims); await page.locator('.route-sign.' + name).waitFor(); assert.ok(await note(page).isHidden());
                await mark(page).locator('button').hover(); assert.match(await note(page).innerText(), text); if (shots) await page.screenshot({ path: shots + '/sign-' + name + '.png', clip: { x: 0, y: 0, width: 700, height: 260 } });
                await page.mouse.move(600, 500); assert.ok(await note(page).isHidden(), 'the note closes when the pointer leaves');
                await mark(page).locator('button').focus(); await page.keyboard.press('Enter'); assert.ok(await note(page).isVisible()); await page.keyboard.press('Escape'); assert.ok(await note(page).isHidden()); await ctx.close();
            }
            const plain = await device(), usual = await put(plain, own.claims('licence')); await usual.waitForTimeout(300); assert.equal(await mark(usual).count(), 0, 'an ordinary licence has no sign'); await plain.close();
            await Promise.all([320, 375, 1280].map(async width => {
                const ctx = await device({ viewport: { width, height: 740 }, hasTouch: width < 400, isMobile: width < 400 }); await ctx.addInitScript(() => { window.ROUTE_BETA = { modules: [], features: [], ends: Date.now() + 9 * 864e5 }; });
                for (const path of ['', 'routecards/', 'routecheck/', 'routemap/', 'routego/', 'routelab-lead/']) {
                    const page = await open(ctx, path), b = page.locator('.route-sign.beta > button'), local = page.locator('#entry-local'); await b.waitFor({ state: 'attached' }); await page.locator('#startup').waitFor({ state: 'hidden' }).catch(() => { }); await page.waitForTimeout(500); if (await local.isVisible()) { await local.click(); await page.waitForTimeout(300); }
                    const over = await wide(page), without = await page.evaluate(() => { const e = document.querySelector('.route-sign'); e.style.display = 'none'; const w = document.documentElement.scrollWidth - innerWidth; e.style.display = ''; return w; }); assert.ok(over <= Math.max(0, without), `${path} ${width}: ${over} px too wide`);
                    const box = await b.boundingBox(), covered = await b.evaluate(e => { const r = e.getBoundingClientRect(), at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !e.contains(at); }); assert.ok(box && box.x >= 0 && box.x + box.width <= width && !covered, path + ' ' + width);
                    if (width < 400) await b.tap(); else await b.click(); assert.match(await note(page).innerText(), /Beta testētājs[\s\S]*Visas funkcijas/); const n = await note(page).boundingBox(); assert.ok(n.x >= 0 && n.x + n.width <= width, path);
                    if (shots) await page.screenshot({ path: `${shots}/sign-${width}-${path.replace('/', '') || 'master'}.png`, clip: { x: 0, y: 0, width: Math.min(width, 900), height: 230 } });
                    await page.mouse.click(width / 2, 600); assert.ok(await note(page).isHidden(), path + ': a tap elsewhere closes it'); await page.close();
                }
                await ctx.close();
            }));
        }
    };
    try {
        const only = process.env.LICENCE_PART; for (const [name, run] of Object.entries(parts)) if ((!only || only.split(',').includes(name)) && (name !== 'plain' || publicSite)) { up = true; signer = own; refuse = ''; state = own.claims('demo', null, { can_try: true }); asked.length = 0; await run(); }
        assert.deepEqual(errors, []); console.log('licence: OK');
    } finally { for (const c of contexts) await c.close().catch(() => { }); }
};
if (require.main === module) runAlone(module.exports);
