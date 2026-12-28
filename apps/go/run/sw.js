// RouteGo dalībnieka lapas darbs bez interneta. Glabā tikai programmas failus; uzdevumi un atzīmes ir lapas localStorage.
// Failu sarakstu un versiju ieraksta būve. Kartes dzinējs ir liels, tāpēc to ielādē tikai uzdevumam ar karti (lapa to palūdz sagatavošanā).
const VERSION = '/* ROUTE_VERSION */', FILES = [/* ROUTE_FILES */], ENGINE = '/* ROUTE_ENGINE */';
const PAGE = new URL('./', self.location.href).href, SHELL = 'route-go-run:' + VERSION, ENGINES = 'route-go-engine:' + ENGINE;
const engine = ENGINE && new URL(ENGINE, PAGE).href, files = new Set([PAGE, ...FILES.map(f => new URL(f, PAGE).href)]);

self.addEventListener('install', event => event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await cache.addAll([...files].map(url => new Request(url, { cache: 'no-store' })));
    await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
    for (const name of await caches.keys()) if (/^route-go-(run|engine):/.test(name) && name !== SHELL && name !== ENGINES) await caches.delete(name);
    await self.clients.claim();
})()));
self.addEventListener('message', event => {
    if (event.data !== 'route-go:check' && event.data !== 'route-go:engine') return;
    event.waitUntil((async () => {
        const has = async (name, url) => !!await (await caches.open(name)).match(url);
        let ok = (await Promise.all([...files].map(url => has(SHELL, url)))).every(Boolean);
        if (event.data === 'route-go:engine') {
            try { if (!await has(ENGINES, engine)) await (await caches.open(ENGINES)).add(new Request(engine, { cache: 'no-store' })); } catch { ok = false; }
        }
        event.ports[0]?.postMessage(ok);
    })());
});
self.addEventListener('fetch', event => {
    const url = event.request.url.split('#')[0];
    if (event.request.method !== 'GET' || new URL(url).origin !== self.location.origin) return;
    if (event.request.mode === 'navigate') {
        if (new URL(url).pathname !== new URL(PAGE).pathname && !url.startsWith(PAGE + 'index.html')) return;
        // Jaunākā lapa, ja tīkls atbild; citādi saglabātā. Vājš signāls trasē nedrīkst turēt lapu tukšu.
        event.respondWith((async () => {
            const cache = await caches.open(SHELL), saved = await cache.match(PAGE);
            if (!saved) return fetch(event.request);
            const abort = new AbortController(), timer = setTimeout(() => abort.abort(), 4000);
            try { const r = await fetch(PAGE, { cache: 'no-store', signal: abort.signal }); return r.ok ? r : saved; } catch { return saved; } finally { clearTimeout(timer); }
        })());
        return;
    }
    if (files.has(url) || url === engine) event.respondWith((async () => await (await caches.open(url === engine ? ENGINES : SHELL)).match(url) || fetch(event.request))());
});
