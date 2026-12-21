// Saglabā tikai rīka publiskos failus. Uzdevumu un rezultātu dati paliek esošajā ierīces glabātuvē.
const root = new URL('./', self.location.href);
const shell = new URL('index.html', root).href;
const cacheName = 'routemaster:test-instructor:v1:shell:' + root.pathname;
let shellUpdate = Promise.resolve();
const isAsset = url => url.origin === root.origin && url.pathname.startsWith(root.pathname) &&
    /^(?:js\/|css\/|assets\/|manifest\.webmanifest$|(?:privatums|privacy-en)\.html$)/.test(url.pathname.slice(root.pathname.length));

async function saveShell(response) {
    const cache = await caches.open(cacheName);
    const html = await response.clone().text();
    const previous = await cache.match(shell);
    if (previous && await previous.text() === html) return;
    const assets = [...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g)]
        .map(match => new URL(match[1], root)).filter(isAsset);
    for (const style of assets.filter(url => url.pathname.endsWith('.css'))) {
        const response = await fetch(style, { cache: 'no-store' });
        if (!response.ok) throw Error('RouteCheck stylesheet unavailable');
        for (const match of (await response.text()).matchAll(/url\(\s*['"]?([^'"\s)]+)/g)) {
            const url = new URL(match[1], style);
            if (isAsset(url)) assets.push(url);
        }
    }
    // QR lasītājs tiek izpildīts tikai skenēšanas brīdī, bet tam jābūt pieejamam jau pirmajai skenēšanai bezsaistē.
    const files = new Set([...assets.map(url => url.href), ...["assets/icon-192.png?v=5.12.12","assets/icon-512.png?v=5.12.12","assets/icon-maskable-512.png?v=5.12.12"].map(path => new URL(path, root).href), new URL('js/vendor/jsQR.js', root).href]);
    await cache.addAll([...files].map(url => new Request(url, { cache: 'no-store' })));
    await cache.put(shell, response);
}

function queueShell(response) {
    const saved = shellUpdate.then(() => saveShell(response));
    shellUpdate = saved.catch(() => {});
    return saved;
}

self.addEventListener('message', event => {
    const { type, version } = event.data || {};
    if (type !== 'routemaster:test-instructor:v1:check-update' || !/^\d+\.\d+\.\d+$/.test(version) || !event.source) return;
    event.waitUntil((async () => {
        const response = await fetch(shell, { cache: 'no-store' });
        if (!response.ok) return;
        const next = (await response.clone().text()).match(/<meta name="routecheck-version" content="(\d+\.\d+\.\d+)">/)?.[1];
        if (!next || next.localeCompare(version, 'en', { numeric: true }) <= 0) return;
        await queueShell(response);
        event.source.postMessage({ type: 'routemaster:test-instructor:v1:update-ready', version: next });
    })().catch(() => {}));
});

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        const response = await fetch(shell, { cache: 'no-store' });
        if (!response.ok) throw Error('RouteCheck unavailable');
        await saveShell(response);
        await self.skipWaiting();
    })());
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

async function openPage(event) {
    let response;
    try {
        response = await fetch(event.request, { cache: 'no-store' });
        if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
            event.waitUntil(queueShell(response.clone()).catch(() => {}));
        }
        if (response.status < 500) return response;
    } catch { }
    const cached = await (await caches.open(cacheName)).match(shell);
    if (!cached) return response || Response.error();
    const html = (await cached.text()).replace('<html ', '<html data-offline="true" ');
    return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

async function openAsset(request) {
    try {
        const response = await fetch(request, { cache: 'no-store' });
        if (response.status < 500) return response;
    } catch { }
    return await (await caches.open(cacheName)).match(request) || Response.error();
}

self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (request.mode === 'navigate' && url.origin === root.origin &&
        (url.pathname === root.pathname || url.pathname === new URL(shell).pathname)) {
        event.respondWith(openPage(event));
    } else if (isAsset(url)) {
        event.respondWith(openAsset(request));
    }
});
