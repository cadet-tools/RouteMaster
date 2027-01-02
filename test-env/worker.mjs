// The test environment (docs/TEST-ENV.md): one address with an access phrase in front of everything. Behind it are the
// RouteMaster build, Virtual Compass V2 (its own Worker, not reachable from outside) and the test server.
import { TestServer } from './server.mjs';
import { loginPage } from './login.mjs';
import { mailboxPage } from './mailbox.mjs';
import { betaAccess, betaCookie, betaId, closedPage, forTester, isPage, leave, licences, moduleOf } from './beta.mjs';
import { enter, forWork, withPass, working } from './pass.mjs';
export { TestServer };

// A new TICKETS value signs every device out without changing the phrase.
const COOKIE = 'route_test', TICKETS = '2', DAYS = 180, encoder = new TextEncoder();
// Browsers ask for these without cookies. They hold only names and icons.
const OPEN = /\/(?:manifest\.webmanifest|(?:assets|icons)\/(?:icon|apple-touch-icon)[\w-]*\.png)$/;

// Google's sign-in button refuses a page that does not name its address, so other sites get the address alone, never the path.
const headers = (extra = {}) => ({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'strict-origin-when-cross-origin', ...extra });
const hmac = secret => crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const hex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join('');
const unhex = text => new Uint8Array(text.match(/../g).map(pair => parseInt(pair, 16)));

async function ticket(phrase) {
    const until = String(Date.now() + DAYS * 864e5);
    return until + '.' + hex(await crypto.subtle.sign('HMAC', await hmac(phrase), encoder.encode(TICKETS + ':' + until)));
}
// Signed with the phrase itself: a new phrase signs every device out.
async function allowed(request, phrase) {
    const [, until, signature] = (request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=(\\d+)\\.([a-f0-9]{64})(?:;|$)')) || [];
    return !!until && Number(until) > Date.now() && crypto.subtle.verify('HMAC', await hmac(phrase), unhex(signature), encoder.encode(TICKETS + ':' + until));
}
// Compares without revealing by timing how much of the phrase was right.
async function same(a, b) {
    const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
    return crypto.subtle.verify('HMAC', key, await crypto.subtle.sign('HMAC', key, encoder.encode(a)), encoder.encode(b));
}

async function login(request, env, server) {
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: headers() });
    const who = request.headers.get('cf-connecting-ip') || 'local';
    if (await server.loginBlocked(who)) return Response.json({ error: 'wait' }, { status: 429, headers: headers() });
    const { phrase = '', credential } = await request.json().catch(() => ({}));
    // A beta tester comes in with a Google account instead of the phrase.
    if (credential && env.LICENCES) {
        const answer = await env.LICENCES.fetch('https://licences/licences/v1/beta/enter', { method: 'POST', body: JSON.stringify({ credential: String(credential) }) }).catch(() => null), body = await answer?.json().catch(() => null);
        if (answer?.ok) return new Response(null, { status: 204, headers: headers({ 'set-cookie': await betaCookie(body, env.TEST_PHRASE) }) });
        if ([401, 403].includes(answer?.status)) { await server.loginFailed(who); return Response.json({ error: body?.error || 'wrong' }, { status: 403, headers: headers() }); }
        return Response.json({ error: 'server' }, { status: 503, headers: headers() });
    }
    if (!await same(String(phrase).trim(), env.TEST_PHRASE)) {
        await server.loginFailed(who);
        return Response.json({ error: 'wrong' }, { status: 403, headers: headers() });
    }
    return new Response(null, { status: 204, headers: headers({
        'set-cookie': `${COOKIE}=${await ticket(env.TEST_PHRASE)}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax` }) });
}

// The key of the permissions to issue new work comes only through the service binding, and is asked again every ten minutes.
let issue = { at: 0, key: null };
async function issueKey(env) {
    if (!env.TICKETS || issue.at > Date.now() - 6e5) return issue.key;
    try { const r = await env.TICKETS.fetch('https://licences/key'); if (r.ok) issue = { at: Date.now(), key: (await r.json()).key }; } catch { }
    return issue.key;
}
// The automatic tests of the deployed address have no licence account; who knows the phrase may sign for them (test-env/run-test.cjs).
async function signedFor(body, key) {
    const text = Math.floor(Date.now() / 1000 + 600) + '.' + hex(crypto.getRandomValues(new Uint8Array(8)));
    return JSON.stringify({ ...JSON.parse(body), ticket: text + '.' + hex(await crypto.subtle.sign('HMAC', await hmac(key), encoder.encode(text))) });
}

async function file(request, env, url) {
    // Folders work as on GitHub Pages: /x/ is /x/index.html, /x goes to /x/. No redirect from index.html: service workers
    // may not answer a page with a redirected response.
    const v2 = !!env.V2 && url.pathname.startsWith('/v2/'), from = v2 ? env.V2 : env.ASSETS;
    const get = path => { const to = new URL(url); to.pathname = v2 ? path.slice(3) : path; return from.fetch(new Request(to, request)); };
    let response = await get(url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname);
    if (response.status === 404 && !/\.[\w]+$|\/$/.test(url.pathname) && (url.pathname === '/v2' || (await get(url.pathname + '/index.html')).ok))
        return new Response(null, { status: 302, headers: headers({ location: url.pathname + '/' + url.search }) });
    response = new Response(response.body, response);
    response.headers.set('cache-control', 'private, no-cache');
    response.headers.set('x-robots-tag', 'noindex, nofollow');
    // RoutePlay compares the phone's clock with this; Cloudflare adds it online, wrangler dev does not.
    response.headers.set('date', new Date().toUTCString());
    return response;
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        // The phrase and the ticket never travel unencrypted.
        if (url.protocol === 'http:' && url.hostname !== 'localhost') return Response.redirect('https://' + url.host + url.pathname + url.search, 308);
        // Without a phrase nothing is served: a wrong setup must not open the private code.
        if ((env.TEST_PHRASE || '').length < 12) return new Response('Testa videi nav iestatīta piekļuves frāze.', { status: 503, headers: headers() });
        const server = env.SERVER.get(env.SERVER.idFromName('test'));
        if (url.pathname === '/ieeja') return login(request, env, server);
        const given = request.method === 'GET' ? await enter(url, env.TEST_PHRASE) : null;
        if (given) return new Response(null, { status: 302, headers: headers(given) });
        // The phrase opens everything. Without it a beta ticket opens the allowed modules; the licence server is asked again for every page.
        const phrase = OPEN.test(url.pathname) || await allowed(request, env.TEST_PHRASE), id = !phrase && env.LICENCES ? await betaId(request, env.TEST_PHRASE) : null;
        let tester = null;
        // The licence server checks the tester itself.
        if (id && !url.pathname.startsWith('/licences/')) {
            const page = isPage(url.pathname) && ['GET', 'HEAD'].includes(request.method);
            tester = await betaAccess(env, id, page);
            if (tester.error === 'server') return new Response('Beta piekļuvi tagad nevar pārbaudīt. Mēģini pēc brīža.', { status: 503, headers: headers({ 'content-type': 'text/plain; charset=utf-8' }) });
            if (tester.error) return new Response(loginPage(tester.error), { status: 401, headers: headers({ 'content-type': 'text/html; charset=utf-8', 'set-cookie': leave }) });
            // For a tester everything begins in RouteMaster, as for any user; the list of all modules is only for the phrase.
            if (page && url.pathname === '/') return new Response(null, { status: 302, headers: headers({ location: '/RouteMaster/' }) });
            const module = moduleOf(url.pathname);
            if (page && module && !tester.modules.includes(module)) return new Response(closedPage, { status: 403, headers: headers({ 'content-type': 'text/html; charset=utf-8' }) });
        }
        // A participant with a link from a leader: only the participant pages.
        const work = !phrase && !id && forWork(url.pathname) && await working(request, env.TEST_PHRASE);
        if (!phrase && !id && !work) {
            // The page keeps the address, so a task link or QR (everything after #) continues after the phrase.
            return request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html')
                ? new Response(loginPage(), { status: 401, headers: headers({ 'content-type': 'text/html; charset=utf-8' }) })
                : new Response('Vajag piekļuves frāzi', { status: 401, headers: headers() });
        }
        // The licence server (private repository, licences/) is a Worker without an address of its own, so it is reached only from here.
        if (env.LICENCES && /^\/licences(\/|$)/.test(url.pathname)) return url.pathname === '/licences' ? new Response(null, { status: 302, headers: headers({ location: '/licences/' }) }) : licences(env, request, id);
        if (url.pathname === '/server/exec') {
            if (request.method === 'POST') {
                let body = await request.text(); const key = await issueKey(env);
                if (body.length > 1e6) return Response.json({ ok: false, error: 'bad-text' }, { headers: headers() });
                const test = request.headers.get('x-route-test'); if (key && test && await same(test, encodeURIComponent(env.TEST_PHRASE))) body = await signedFor(body, key);
                return new Response(await server.post(body, key), { headers: headers({ 'content-type': 'application/json' }) });
            }
            return new Response(await server.info(), { headers: headers({ 'content-type': 'application/json' }) });
        }
        if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: headers() });
        // The shared test mailbox holds everybody's messages.
        if (id && /^\/pasts/.test(url.pathname)) return new Response(closedPage, { status: 403, headers: headers({ 'content-type': 'text/html; charset=utf-8' }) });
        if (url.pathname === '/pasts') return new Response(mailboxPage(await server.mails()), { headers: headers({ 'content-type': 'text/html; charset=utf-8' }) });
        if (url.pathname === '/pasts.json') return Response.json(await server.mails(), { headers: headers() });
        const page = await file(request, env, url);
        const shown = work || !url.pathname.startsWith('/RouteMaster/') || url.pathname.startsWith('/RouteMaster/demo/') ? page : await withPass(page, env.TEST_PHRASE);
        return tester ? forTester(shown, tester, moduleOf(url.pathname)) : shown;
    }
};
