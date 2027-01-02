// What a leader gives to a participant in the test address (docs/ACCOUNTS-LICENSING.md, section 9): the links carry a signed pass, so a participant
// needs neither the phrase nor an account. It opens only the participant pages and is valid for 30 to 37 days.
const NAME = 'route_work', DAY = 864e5, encoder = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sign = async (secret, text) => hex(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), encoder.encode(text)));
// The day changes once a week, so the same task keeps the same link and QR.
export async function pass(phrase, now = Date.now()) { const day = Math.ceil((now / DAY + 30) / 7) * 7; return day + '-' + (await sign(phrase, 'work:' + day)).slice(0, 24); }
async function until(text, phrase, now) {
    const [, day, sum] = /^(\d{5})-([a-f0-9]{24})$/.exec(text || '') || []; if (!day || day * DAY <= now) return 0;
    const right = (await sign(phrase, 'work:' + day)).slice(0, 24); let wrong = 0; for (let i = 0; i < 24; i++) wrong |= right.charCodeAt(i) ^ sum.charCodeAt(i); return wrong ? 0 : day * DAY;
}
const PAGE = /^\/RouteMaster\/(routewrite|routego\/run|routeplay|routelab)\/([\w-]+\.html)?$/, CLOSED = /^\/RouteMaster\/(routedemo|routecards|routecheck|routelab-lead|dev|demo|test-instructor|routeplay\/demo)\//;
export const forWork = path => PAGE.test(path) || path === '/server/exec' || /^\/RouteMaster\/.*\.\w+$/.test(path) && !/\.html$/.test(path) && !CLOSED.test(path);
// A link with a pass: the device remembers it and goes on to the clean address; the browser keeps everything after #.
export async function enter(url, phrase, now = Date.now()) {
    const text = url.searchParams.get('ieeja'); if (text === null || !PAGE.test(url.pathname)) return null;
    const end = await until(text, phrase, now), clean = new URL(url); clean.searchParams.delete('ieeja');
    return { location: clean.pathname + clean.search, ...(end && { 'set-cookie': `${NAME}=${text}; Path=/; Max-Age=${Math.floor((end - now) / 1000)}; HttpOnly; Secure; SameSite=Lax` }) };
}
export const working = async (request, phrase, now = Date.now()) => !!await until((request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + NAME + '=([\\w-]+)'))?.[1], phrase, now);
// The leader's pages get the pass for the links that they make (window.routeShare in apps/family/family.js and apps/go, apps/lab-lead).
export async function withPass(response, phrase) {
    if (!(response.headers.get('content-type') || '').includes('text/html')) return response;
    const script = `<head><script>window.routeShare=u=>{const x=new URL(u,location.href);if(x.origin===location.origin)x.searchParams.set('ieeja','${await pass(phrase)}');return x.href}</script>`;
    const headers = new Headers(response.headers); headers.delete('content-length'); headers.delete('etag');
    return new Response((await response.text()).replace('<head>', () => script), { status: response.status, headers });
}
