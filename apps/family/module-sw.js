// RouteTools, RouteDemo un mācību tēmas bez interneta. Būve priekšā ieliek `NAME`, `VERSION` un `FILES`.
// Glabā tikai lapas failus: tiešsaistes kartes gabalus, Studio kartes un lietotāja failus šis skripts neaiztiek.
const CACHE = 'route-module:' + NAME + ':' + VERSION;
addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', event => event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('route-module:' + NAME + ':') && key !== CACHE).map(key => caches.delete(key)))).then(() => clients.claim())));
addEventListener('fetch', event => {
    const { request } = event, url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== location.origin) return;
    // Lapu vispirms prasa serverim, lai atjauninājums nonāktu uzreiz; bez interneta to dod no krātuves.
    if (request.mode === 'navigate') event.respondWith(fetch(request).catch(async () => await (await caches.open(CACHE)).match(url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname) || Response.error()));
    else event.respondWith(caches.open(CACHE).then(cache => cache.match(request)).then(hit => hit || fetch(request)));
});
