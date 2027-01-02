'use strict';
// Esošie RoutePlay testi Firefox un WebKit (Safari dzinējā) ar īstu servisa darbinieku un īstu bezsaisti:
//   node tests/play-browsers.cjs webkit|firefox <vietne> [tests ...]
// Playwright bezsaiste šajos pārlūkos aptur arī servisa darbinieku, un tā pieprasījumus tests nevar pārtvert. Tāpēc vietni un servera kopiju apkalpo šis fails, un
// «bez interneta» nozīmē, ka tieši šim telefonam serveris neatbild. Telefonus atšķir pēc sīkdatnes (servisa darbiniekam Firefox nenodod testa User-Agent). Pārlūkiem jābūt no tās pašas Playwright
// versijas; play-flow WebKit neiet, jo tur nevar atdarināt kartes lejupielādi no citas vietnes (tests/other-browsers/README.md zarā integration/2027-01). Tas ir pārlūka dzinējs serverī, nevis īsts telefons.
const http = require('node:http'), path = require('node:path');
const [name, site, ...only] = process.argv.slice(2), tests = only.length ? only : ['play-checks', 'play-storage', 'play-cycle', 'play-types'];
(async () => {
    if (!['webkit', 'firefox', 'chromium'].includes(name) || !site) throw Error('node tests/play-browsers.cjs webkit|firefox <vietne> [tests ...]');
    const files = new Map(), phones = new Map(), file = address => { if (!files.has(address)) files.set(address, fetch(address).then(async r => ({ status: r.status, type: r.headers.get('content-type') || 'application/octet-stream', body: Buffer.from(await r.arrayBuffer()) }))); return files.get(address); };
    const app = http.createServer(async (q, r) => {
        const url = new URL(q.url, 'http://x'), phone = phones.get(/play-phone=(\d+)/.exec(q.headers.cookie || '')?.[1]);
        if (!phone || phone.offline) return q.socket.destroy();
        if (url.pathname === '/server/exec') {
            let text = ''; for await (const part of q) text += part;
            if (!phone.server) return q.socket.destroy();
            const out = await new Promise(done => phone.server({ request: () => ({ method: () => q.method, postData: () => text }), fulfill: done, abort: () => done({ status: 503 }) }));
            r.writeHead(out.status || 200, { 'content-type': out.contentType || 'text/plain' }); return r.end(out.body || '');
        }
        const got = await file(new URL(site).origin + q.url); let { body } = got;
        if (/javascript/.test(got.type)) body = String(body).replace(/^const ROUTE_TEST_SITE = true;$/m, '').replace(/^const ROUTE_SHORTCODE_URL = .*$/m, `const ROUTE_TEST_SITE = true, ROUTE_SHORTCODE_URL = '${at}/server/exec';`);
        r.writeHead(got.status, { 'content-type': got.type, 'cache-control': 'no-store' }); r.end(q.method === 'HEAD' ? undefined : body);
    });
    await new Promise(done => app.listen(0, '127.0.0.1', done)); const at = 'http://127.0.0.1:' + app.address().port;
    const browser = await require('playwright')[name].launch(name === 'chromium' ? { executablePath: process.env.ROUTE_TEST_CHROMIUM || undefined, args: require('./browser-args.cjs') } : {}), plain = browser.newContext.bind(browser); let n = 0;
    browser.newContext = async ({ permissions, isMobile, ...options } = {}) => {
        const id = String(++n), phone = { offline: false, server: null }; phones.set(id, phone);
        const context = await plain({ ...options, ...(permissions && { permissions: permissions.filter(x => name === 'chromium' || x === 'geolocation') }), ...(isMobile && name !== 'firefox' && { isMobile }) }); await context.addCookies([{ name: 'play-phone', value: id, url: at }]);
        const route = context.route.bind(context); context.route = (address, handler) => /script\.google/.test(String(address)) ? void (phone.server = handler) : route(address, handler);
        const online = off => { Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => !off }); };
        context.setOffline = async off => { phone.offline = off; if (off) app.closeIdleConnections(); await context.addInitScript(online, off); await Promise.all(context.pages().map(p => p.evaluate(online, off).then(() => p.evaluate(off => { dispatchEvent(new Event(off ? 'offline' : 'online')); }, off)).catch(() => {}))); };
        await context.addInitScript(() => { try { if (!sessionStorage.getItem('route-suite:entry')) sessionStorage.setItem('route-suite:entry', '{"mode":"local","remember":false}'); } catch { } });
        // WebKit pieprasījumu, ko pārtrauc aizejoša lapa, ziņo kā lapas kļūdu.
        const openPage = context.newPage.bind(context); context.newPage = async () => { const page = await openPage(), on = page.on.bind(page); page.on = (event, handler) => on(event, event !== 'pageerror' ? handler : e => { if (!/access control checks/.test(e.message)) handler(e); }); return page; };
        return context;
    };
    let failed = 0;
    await Promise.all(tests.map(async test => { const from = Date.now(); try { await require(path.join(__dirname, test + '.cjs'))({ browser, site: at + new URL(site).pathname }); console.log(name + ' ' + browser.version() + ' · ' + test + ': iziet (' + Math.round((Date.now() - from) / 1000) + ' s)'); } catch (e) { failed++; console.error(name + ' · ' + test + ': ' + e.stack.split('\n').filter(x => x.trim()).slice(0, 12).join('\n')); } }));
    await browser.close(); app.closeAllConnections(); app.close(); process.exitCode = failed ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
