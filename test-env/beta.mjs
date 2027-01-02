// Beta testers in the joint test address (docs/ACCOUNTS-LICENSING.md, section 9). Who they are is known only to the licence server;
// here are the ticket, the pages of each module and what a tester sees. The shared phrase works as before and has no limits.
const COOKIE = 'route_beta', DAYS = 30, encoder = new TextEncoder();
const hmac = secret => crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const hex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join(''), unhex = text => new Uint8Array(text.match(/../g).map(pair => parseInt(pair, 16)));
// The same names as in licences/beta.mjs of the private repository.
export const MODULES = { map: ['routemap'], cards: ['routecards', 'routecheck'], go: ['routego'], play: ['routeplay'], lab: ['routelab', 'routelab-lead'], tools: ['routetools', 'learning'], demo: ['routedemo'] };
// What a participant opens is never closed by the leader's modules.
const PARTICIPANT = /^\/RouteMaster\/(routewrite|routego\/run)(\/|$)/;
export const isPage = path => /(\/|\.html)$/.test(path) || !/\.[\w]+$/.test(path);
export const moduleOf = path => {
    path = path.replace(/^\/RouteMaster\/demo\//, '/RouteMaster/');
    if (PARTICIPANT.test(path)) return null;
    if (/^\/v2(\/|$)/.test(path)) return 'v2';
    const folder = path.match(/^\/RouteMaster\/([\w-]+)(\/|$)/)?.[1];
    return Object.keys(MODULES).find(m => MODULES[m].includes(folder)) || null;
};

export async function betaCookie(tester, phrase) {
    const until = Math.min(Date.now() + DAYS * 864e5, tester.export_until || tester.ends_at), text = tester.id + '.' + until;
    return `${COOKIE}=${text}.${hex(await crypto.subtle.sign('HMAC', await hmac(phrase), encoder.encode('beta:' + text)))}; Path=/; Max-Age=${Math.max(1, Math.floor((until - Date.now()) / 1000))}; HttpOnly; Secure; SameSite=Lax`;
}
export const leave = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
export async function betaId(request, phrase) {
    const [, id, until, signature] = (request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=(\\d+)\\.(\\d+)\\.([a-f0-9]{64})(?:;|$)')) || [];
    return id && Number(until) > Date.now() && await crypto.subtle.verify('HMAC', await hmac(phrase), unhex(signature), encoder.encode('beta:' + id + '.' + until)) ? id : null;
}
// The only way to the licence server. x-beta-tester is set here and never taken from the visitor.
export const licences = (env, request, id) => { const headers = new Headers(request.headers); headers.delete('x-beta-tester'); if (id) headers.set('x-beta-tester', id); return env.LICENCES.fetch(new Request(request, { headers })); };
// Asked anew for every page, so a revoked tester gets no further page; files of an open page go by an answer at most 30 seconds old.
const known = new Map();
export async function betaAccess(env, id, page) {
    const last = known.get(id);
    if (!page && last && last.at > Date.now() - 3e4) return last.tester;
    const tester = await ask(env, id);
    if (known.size > 500) known.clear();
    if (tester.error === 'server') known.delete(id); else known.set(id, { at: Date.now(), tester });
    return tester;
}
async function ask(env, id) {
    try { const answer = await env.LICENCES.fetch('https://licences/licences/v1/beta/access', { headers: { 'x-beta-tester': id } }), body = await answer.json(); return answer.ok ? body : { error: answer.status === 403 ? body.error : 'server' }; }
    catch { return { error: 'server' }; }
}
// The mark «TESTA VIDE» becomes the way to the feedback form. Not in RouteLab pages and courses that a participant has open: there the module is null.
const feedback = module => `<style>html::after{content:none!important}.route-beta-mark{position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:2147483647;padding:2px 12px 4px;border-radius:0 0 8px 8px;background:#9a3412;color:#fff!important;font:700 10px/14px system-ui,sans-serif;letter-spacing:.05em;text-decoration:none;white-space:nowrap;visibility:visible!important}@media print{.route-beta-mark{display:none}}</style><script>addEventListener('DOMContentLoaded',()=>{if(window!==top)return;const a=document.createElement('a');a.className='route-beta-mark';a.href='/licences/beta?module=${module || 'master'}';a.target='_blank';a.rel='noopener';const draw=()=>{a.textContent=(()=>{try{return localStorage.getItem('route-suite:v1:ui-language')==='en'}catch{}})()?'TEST · FEEDBACK':'TESTI · ATSAUKSME'};draw();setInterval(draw,2000);document.body.append(a)})</script>`;
// Links to modules that are not allowed disappear from every menu; the modules themselves are not changed.
export async function forTester(response, tester, module) {
    if (!(response.headers.get('content-type') || '').includes('text/html')) return response;
    const closed = Object.keys(MODULES).filter(m => !tester.modules.includes(m)).flatMap(m => MODULES[m]).map(f => `a[href*="${f}/"]`).concat(tester.modules.includes('v2') ? [] : ['a[href^="v2/"]', 'a[href*="/v2/"]'], ['a[href="pasts"]', 'a[href*="routemaster-admin"]', 'a[href="/pasts"]']);
    const html = (await response.text()).replace('</head>', () => `<style>${closed.join(',')}{display:none!important}</style><script>window.ROUTE_BETA=${JSON.stringify({ modules: tester.modules, features: tester.features, ends: tester.ends_at, ticket: tester.ticket, ...(tester.state === 'ended' && { ended: true, export_until: tester.export_until }) })}</script>${feedback(module)}</head>`)
        .replace('<ul>\n<li><a href="RouteMaster/">', () => '<ul>\n<li><a href="licences/beta"><b>Atsauksme</b><span>Kļūda, ierosinājums vai jautājums; tava beta piekļuve</span></a></li>\n<li><a href="RouteMaster/">');
    const headers = new Headers(response.headers); headers.delete('content-length'); headers.delete('etag');
    return new Response(html, { status: response.status, headers });
}
export const closedPage = `<!doctype html><html lang="lv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Testa vide</title><style>:root{color-scheme:light dark}body{font:16px/1.5 system-ui,sans-serif;max-width:34rem;margin:15vh auto;padding:0 1rem}</style></head><body><h1>Šis modulis tavā beta piekļuvē nav iekļauts</h1><p>Ja tas vajadzīgs, raksti administratoram.</p><p lang="en">This module is not in your beta access.</p><p><a href="/">Uz testa vidi</a> · <a href="/licences/beta">Atsauksme</a></p></body></html>`;
