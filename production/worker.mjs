// The public RouteMaster (docs/TEST-ENV.md describes the test environment, docs/RELEASE.md this one). Files are served by
// Cloudflare directly; only an address without a file of its own comes here. Folders work as on GitHub Pages: /x/ is
// /x/index.html, /x goes to /x/. No redirect from index.html: service workers may not answer a page with a redirect.
const go = (location, status) => new Response(null, { status, headers: { location } });

export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        if (url.protocol === 'http:' && url.hostname !== 'localhost') return go('https://' + url.host + url.pathname + url.search, 308);
        if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
        const page = path => env.ASSETS.fetch(new Request(new URL(path, url), request));
        // The old address ends in /RouteMaster/. A link with only the host changed still opens; the part after # stays.
        const old = url.pathname.match(/^\/RouteMaster(?:\/(.*))?$/);
        if (old) return go(new URL('/' + (old[1] || '').replace(/^\/+/, '') + url.search, url).href, 302);
        if (url.pathname.endsWith('/')) return page(url.pathname + 'index.html');
        const file = await page(url.pathname);
        if (file.status === 404 && !/\.\w+$/.test(url.pathname) && !url.pathname.startsWith('//') && (await page(url.pathname + '/index.html')).ok) return go(url.pathname + '/' + url.search, 302);
        return file;
    }
};
