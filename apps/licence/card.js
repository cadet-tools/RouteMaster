// The leader's licence on the settings page (docs/ACCOUNTS-LICENSING.md). Only in the joint test build (ROUTE_LICENCES=1).
// It shows the state and starts the trial. NOTHING in RouteMaster asks it for permission yet, so every function works as before.
const routeLicence = (() => {
    // Only this device: not in Drive, backups, tasks or links.
    const key = 'route-suite:license:v1', api = '/licences/v1/', DAY = 864e5;
    let token = '', account = null, server = '', note = '', busy = false, asked = false;
    const en = () => routeSuite.read('ui-language') === 'en', tr = (lv, english) => en() ? english : lv;
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
    const day = s => { const d = new Date(s * 1000), two = n => String(n).padStart(2, '0'); return [two(d.getDate()), two(d.getMonth() + 1), d.getFullYear()].join(en() ? '/' : '.'); };
    const bytes = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const saved = () => { try { const v = JSON.parse(localStorage.getItem(key)); return v && v.claims && typeof v.certificate === 'string' ? v : null; } catch { return null; } };
    async function ask(path, body, auth = token) {
        let r, out; try { r = await fetch(api + path, { method: body ? 'POST' : 'GET', cache: 'no-store', headers: { ...(auth && { authorization: 'Bearer ' + auth }) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15000) }); out = await r.json(); } catch { throw Error('offline'); }
        if (!r.ok) throw Error(out.error || 'server');
        return out;
    }
    // Only a certificate that the licence server signed for RouteMaster is kept.
    async function keep(certificate, email) {
        const [head, body, signature] = certificate.split('.'), json = text => JSON.parse(new TextDecoder().decode(bytes(text))), { kid } = json(head), jwk = (await ask('keys')).keys.find(k => k.kid === kid), rsa = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
        if (!jwk || !await crypto.subtle.verify(rsa, await crypto.subtle.importKey('jwk', jwk, rsa, false, ['verify']), bytes(signature), new TextEncoder().encode(head + '.' + body))) throw Error('server');
        const claims = json(body); if (claims.aud !== 'routemaster') throw Error('server');
        localStorage.setItem(key, JSON.stringify({ certificate, claims, email, checked: Date.now() }));
    }
    // Once a day the kept certificate is exchanged for a new one without a question; a server fault never means «no licence».
    async function renew() {
        const v = saved(); if (!v || !navigator.onLine || Date.now() - v.checked < DAY || v.claims.exp * 1000 < Date.now()) return;
        try { await keep((await ask('renew', { certificate: v.certificate })).certificate, v.email); paint(); } catch { }
    }
    function text() {
        const v = saved(); if (!v) return ['', tr('Pieslēdzies ar Google, lai redzētu savu licenci vai sāktu izmēģinājumu.', 'Sign in with Google to see your licence or start the trial.')];
        const c = v.claims, now = Date.now() / 1000;
        if (c.exp < now && c.state !== 'demo' && c.state !== 'ended') return [tr('Jāpārbauda', 'Check needed'), tr('Pieslēdzies, lai pārbaudītu licenci.', 'Sign in to check the licence.')];
        if (c.state === 'licence') return c.ends !== null && c.ends < now ? [tr('Licence · pēctermiņš', 'Licence · extra days'), tr('Beidzās ', 'Ended ') + day(c.ends) + tr('. Viss vēl strādā līdz ', '. Everything still works until ') + day(c.grace_until) + '.'] : [tr('Licence', 'Licence'), c.ends === null ? tr('Beztermiņa.', 'No end.') : tr('Derīga līdz ', 'Valid until ') + day(c.ends) + '.'];
        if (c.state === 'trial') return [tr('Izmēģinājums', 'Trial'), tr('Visas funkcijas līdz ', 'All functions until ') + day(c.ends) + '.'];
        return c.state === 'ended' ? [tr('Licence beigusies', 'Licence ended'), tr('Tavi dati paliek.', 'Your data stays.')] : [tr('Demonstrācija', 'Demo'), tr('Šim kontam vēl nav izmēģinājuma vai licences.', 'This account has no trial or licence yet.')];
    }
    const errors = () => ({ offline: tr('Nav savienojuma ar licenču serveri. Pārējais strādā.', 'No connection to the licence server. Everything else works.'), 'trial-used': tr('Šim Google kontam izmēģinājums jau ir izmantots. Vēl vienu var atļaut administrators.', 'This Google account has already used its trial. An administrator can allow another.'), 'sign-in': tr('Pieslēdzies vēlreiz.', 'Sign in again.'), google: tr('Google neatbild. Mēģini vēlreiz.', 'Google does not answer. Try again.') });
    function inner() {
        const v = saved(), [state, line] = text();
        return `${state ? `<p><b id="licence-state">${esc(state)}</b>${v ? ` · ${esc(v.email)}` : ''}</p>` : ''}<p id="licence-text">${esc(line)}</p>
            <p class="hint">${tr('Testa vidē licence pagaidām neko neierobežo: visas funkcijas strādā kā līdz šim.', 'In the test environment the licence does not limit anything yet: every function works as before.')}</p>
            ${server === 'off' ? `<p class="muted">${tr('Licenču serveris vēl nav pieslēgts.', 'The licence server is not connected yet.')}</p>` : account ? `<div class="tools">${account.can_try ? `<button type="button" class="primary" id="licence-try" ${busy ? 'disabled' : ''}>${tr('Sākt izmēģinājumu (30 dienas)', 'Start the trial (30 days)')}</button>` : ''}${account.admin ? `<a class="button" href="/licences/" target="_blank" rel="noopener">${tr('Administratora panelis', 'Administrator panel')}</a>` : ''}</div>` : asked ? '<div id="licence-google"></div>' : `<button type="button" id="licence-open">${v ? tr('Pārbaudīt licenci', 'Check the licence') : tr('Pieslēgties licencei', 'Sign in for the licence')}</button>`}
            <p role="status" id="licence-note">${esc(note)}</p>`;
    }
    function paint() { const box = document.querySelector('#licence'); if (box) { box.innerHTML = inner(); button(); } }
    // Nothing is loaded or asked until the leader presses the button: the page with Drive sign-in works exactly as without this card.
    async function button() {
        if (!document.querySelector('#licence-google') || account) return;
        if (!server) { try { await ask('keys'); server = 'on'; } catch (error) { if (error.message === 'offline' && !navigator.onLine) return; server = 'off'; return paint(); } }
        if (!window.google?.accounts?.id) await new Promise(done => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = s.onerror = done; document.head.append(s); });
        const box = document.querySelector('#licence-google'); if (!box || !window.google?.accounts?.id) return;
        google.accounts.id.initialize({ client_id: ROUTE_GOOGLE_ID, callback: signIn, ux_mode: 'popup' }); google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', locale: en() ? 'en' : 'lv' });
    }
    async function act(run) {
        busy = true; note = ''; paint();
        try { await run(); } catch (error) { if (error.message === 'sign-in') { account = null; token = ''; } note = errors()[error.message] || tr('Neizdevās. Mēģini vēlreiz.', 'Failed. Try again.'); }
        busy = false; paint();
    }
    const certificate = async () => keep((await ask('certificate', {})).certificate, account.email);
    const signIn = ({ credential }) => act(async () => { const r = await ask('session', { credential }, ''); token = r.token; account = r; await certificate(); });
    document.addEventListener('click', event => { if (event.target.closest?.('#licence-open')) { asked = true; paint(); } if (event.target.closest?.('#licence-try')) act(async () => { const r = await ask('trial', {}); account = { ...account, ...r }; await certificate(); note = tr('Izmēģinājums sākts.', 'The trial has started.'); }); });
    setTimeout(renew, 3000); setInterval(renew, 36e5);
    return { card: () => { setTimeout(button); return `<div id="licence">${inner()}</div>`; } };
})();
