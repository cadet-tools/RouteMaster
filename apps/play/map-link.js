// Kartes faila nodošana ar saiti. Principi no MISIJA `linked-map.js` un `hosted.js` (`d0d0b34`): vadītājs failu ieliek pats savā krātuvē (Google Drive,
// Dropbox vai cita tieša HTTPS vieta), dalībnieks to lejupielādē pirms starta. Fails ir šifrēts, un atslēga ir tikai starta saitē, tāpēc krātuve karti neredz.
// Kartes formāts nav jauns: šifrēts ir tas pats `map.participant-file`, un pareizību pārbauda `routeTaskMap.accept` ar kontrolsummu.
const routePlayMapLink = (() => {
    const LIMIT = 42e6;
    const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), raw = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const fail = code => { throw Object.assign(Error(code), { code: 'link-' + code }); };
    function safe(value) {
        let u; try { u = new URL(String(value).trim()); } catch { fail('address'); }
        // Tikai publiska HTTPS adrese: lapa nedrīkst kļūt par veidu, kā aptaustīt dalībnieka vietējo tīklu.
        if (u.protocol !== 'https:' || u.username || u.password || u.port || u.href.length > 1500 || /(^localhost$|\.localhost$|\.local$|\.internal$|^\[|^\d+(\.\d+){3}$)/i.test(u.hostname) || !u.hostname.includes('.')) fail('address');
        u.hash = ''; return u;
    }
    // Kopīgošanas saiti pārvērš faila adresē.
    function direct(value) {
        const u = safe(value);
        if (u.hostname === 'drive.google.com') {
            const id = /\/file\/d\/([\w-]+)/.exec(u.pathname)?.[1] || u.searchParams.get('id'), key = u.searchParams.get('resourcekey');
            if (!/^[\w-]{8,160}$/.test(id || '')) fail('address');
            return 'https://drive.usercontent.google.com/download?export=download&confirm=t&id=' + id + (key ? '&resourcekey=' + encodeURIComponent(key) : '');
        }
        if (/^(www\.)?dropbox\.com$/.test(u.hostname)) { u.hostname = 'dl.dropboxusercontent.com'; u.searchParams.delete('dl'); u.searchParams.delete('raw'); }
        return u.href;
    }
    const importKey = (key, use) => crypto.subtle.importKey('raw', raw(key), 'AES-GCM', false, [use]);
    const newKey = () => b64(crypto.getRandomValues(new Uint8Array(32)));
    async function seal(blob, key) {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        return new Blob([iv, await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await importKey(key, 'encrypt'), await blob.arrayBuffer())], { type: 'application/octet-stream' });
    }
    /** Lejupielādē un atšifrē. Kļūdas: link-address, link-offline, link-blocked (servera atļaujas), link-missing, link-size, link-damaged. */
    async function download({ url, key }, progress = () => {}) {
        if (navigator.onLine === false) fail('offline');
        let res;
        try { res = await fetch(direct(url), { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(120000) }); } catch (e) { if (e.code) throw e; fail(e.name === 'TimeoutError' ? 'offline' : 'blocked'); }
        if (!res.ok || !res.body) fail('missing');
        const total = Number(res.headers.get('content-length')) || 0, reader = res.body.getReader(), parts = [];
        if (total > LIMIT) fail('size');
        let size = 0;
        try {
            for (;;) {
                const { done, value } = await reader.read(); if (done) break;
                size += value.length; if (size > LIMIT) { await reader.cancel(); fail('size'); }
                parts.push(value); progress(size, total);
            }
        } catch (e) { if (e.code?.startsWith?.('link-')) throw e; fail('offline'); }
        const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
        try { return new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, await importKey(key, 'decrypt'), bytes.slice(12))], { type: 'application/json' }); } catch { return fail('damaged'); }
    }
    const pack = ({ url, key }) => b64(new TextEncoder().encode(JSON.stringify([url, key])));
    function unpack(text) {
        try { const [url, key] = JSON.parse(new TextDecoder().decode(raw(text))); safe(url); if (!/^[\w-]{43}$/.test(key)) throw 0; return { url, key }; } catch { return null; }
    }
    const TEXT = {
        'link-address': ['Vajag tiešu https saiti uz failu.', 'A direct https link to the file is needed.'],
        'link-offline': ['Savienojums pārtrūka. Mēģiniet vēlreiz vietā ar labāku internetu.', 'The connection was lost. Try again where the internet is better.'],
        'link-blocked': ['Šī krātuve neļauj lapai nolasīt failu. Vajadzīgs cits veids, kā nodot kartes failu.', 'This storage does not let the page read the file. The map file must be handed over another way.'],
        'link-missing': ['Fails šajā saitē nav pieejams. Pārbaudiet, vai tas ir kopīgots ar ikvienu, kam ir saite.', 'The file is not available at this link. Check that it is shared with anyone who has the link.'],
        'link-size': ['Kartes fails ir par lielu.', 'The map file is too large.'],
        'link-damaged': ['Saitē ir cits vai bojāts fails.', 'The link has a different or damaged file.']
    };
    const explain = (e, en) => TEXT[e?.code]?.[en ? 1 : 0] || null;
    return { safe, direct, newKey, seal, download, pack, unpack, explain, host: url => safe(url).hostname };
})();
if (typeof module !== 'undefined') module.exports = routePlayMapLink;
