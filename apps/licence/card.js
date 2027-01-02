// «Licence» on the settings page of RouteMaster: the account, the state, the term, the check, the trial, signing out (docs/ACCOUNTS-LICENSING.md).
// The state itself and the question before new work are in licence.js.
const routeLicenceCard = (() => {
    const L = () => routeLicence, tr = (...x) => L().tr(...x), esc = s => L().esc(s), noticed = 'route-suite:license:noticed';
    // The sign-in lives only in the memory of this page; on the device stays only the signed certificate.
    let token = '', account = null, server = '', home = '/licences/', note = '', busy = false, asked = false, wantTrial = false;
    const errors = () => ({ offline: tr('Nav savienojuma ar licenču serveri. Viss strādā kā līdz šim, līdz derīga pēdējā pārbaude.', 'No connection to the licence server. Everything works as before while the last check is valid.'), 'trial-used': tr('Šim Google kontam izmēģinājums jau ir izmantots. Vēl vienu var atļaut administrators.', 'This Google account has already used its trial. An administrator can allow another.'), 'has-licence': tr('Šim kontam jau ir licence.', 'This account already has a licence.'), 'has-transition': tr('Pārejas periodā izmēģinājums nav vajadzīgs; to varēsi sākt pēc tam.', 'No trial is needed in the transition period; you can start it afterwards.'), 'sign-in': tr('Pieslēdzies vēlreiz.', 'Sign in again.'), 'too-many': tr('Pārāk daudz mēģinājumu. Pamēģini pēc minūtes.', 'Too many tries. Try again in a minute.'), google: tr('Google neatbild. Mēģini vēlreiz.', 'Google does not answer. Try again.') });
    const time = ms => new Date(ms).toLocaleString(tr('lv-LV', 'en-GB'), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    function inner() {
        const s = L().state(), [title, line] = L().words(s), signedIn = !!s.email, can = account ? account.can_try : s.can_try, off = server === 'off', dis = busy ? ' disabled' : '';
        const row = (name, value, id) => `<div><dt>${name}</dt><dd${id ? ` id="${id}"` : ''}>${value}</dd></div>`;
        const term = s.ends == null ? (s.kind === 'licence' ? tr('Beztermiņa', 'No end') : '–') : L().day(s.ends);
        return `<dl class="licence-list">${row(tr('Google konts', 'Google account'), signedIn ? esc(s.email) : tr('Nav pieslēgts', 'Not signed in'), 'licence-account')}${row(tr('Statuss', 'Status'), `<b>${esc(title)}</b>`, 'licence-state')}${row(tr('Termiņš', 'Until'), esc(term), 'licence-term')}${s.checked ? row(tr('Pēdējā pārbaude', 'Last check'), esc(time(s.checked)), 'licence-checked') : ''}</dl>
            <p id="licence-text">${esc(line)}</p>
            ${window.ROUTE_BETA ? `<div class="tools"><a class="button" href="/licences/beta" target="_blank" rel="noopener">${tr('Atsauksme un beta piekļuve', 'Feedback and beta access')}</a></div>` : ''}
            ${s.kind === 'beta' ? '' : off ? `<p class="muted">${tr('Licenču serveris šobrīd nav pieejams. Tavs darbs no tā nav atkarīgs.', 'The licence server is not available now. Your work does not depend on it.')}</p><div class="tools"><button type="button" id="licence-retry"${dis}>${tr('Mēģināt vēlreiz', 'Try again')}</button></div>` : `<div class="tools">
                ${signedIn && can ? `<button type="button" class="primary" id="licence-try"${dis}>${tr('Sākt izmēģinājumu (30 dienas)', 'Start the trial (30 days)')}</button>` : ''}
                ${signedIn ? `<button type="button" id="licence-check"${dis}>${tr('Pārbaudīt licenci', 'Check the licence')}</button><button type="button" id="licence-switch"${dis}>${tr('Mainīt kontu', 'Change account')}</button><button type="button" class="ghost" id="licence-out"${dis}>${tr('Izrakstīties', 'Sign out')}</button>` : asked ? '' : `<button type="button" class="primary" id="licence-open">${tr('Pieslēgties ar Google', 'Sign in with Google')}</button>`}
                ${s.kind === 'demo' ? `<a class="button ghost" href="demo/start.html">${tr('Skatīt demonstrāciju', 'See the demo')}</a>` : ''}
                ${account?.admin ? `<a class="button" href="${esc(home)}" target="_blank" rel="noopener">RouteMaster Admin</a>` : ''}</div>`}
            ${asked && !off ? '<div id="licence-google"></div>' : ''}<p role="status" id="licence-note">${esc(note)}</p>
            <p class="hint">${L().enforced ? tr('Dalībniekiem licence un Google konts nav vajadzīgi.', 'Participants need no licence and no Google account.') : tr('Testa vidē licence pagaidām neko neierobežo.', 'In the test environment the licence does not limit anything yet.')}</p>`;
    }
    function paint() { const box = document.querySelector('#licence'); if (box) { box.innerHTML = inner(); button(); } }
    // Nothing is loaded or asked until the leader presses the button: the page with Drive sign-in works exactly as without this card.
    async function button() {
        if (!document.querySelector('#licence-google')) return;
        if (server !== 'on') { try { home = (await L().request('config')).home || home; server = 'on'; } catch { server = 'off'; return paint(); } }
        if (!window.google?.accounts?.id) await new Promise(done => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = s.onerror = done; document.head.append(s); });
        const box = document.querySelector('#licence-google'); if (!box) return; if (!window.google?.accounts?.id) { const n = document.querySelector('#licence-note'); if (n) n.textContent = errors().google; return; }
        google.accounts.id.initialize({ client_id: ROUTE_GOOGLE_ID, callback: signIn, ux_mode: 'popup', auto_select: false }); google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', locale: tr('lv', 'en') });
    }
    async function act(run) {
        busy = true; note = ''; paint();
        try { await run(); } catch (error) { if (error.message === 'sign-in') { account = null; token = ''; asked = true; } note = errors()[error.message] || tr('Neizdevās. Mēģini vēlreiz.', 'Failed. Try again.'); }
        busy = false; paint();
    }
    const certificate = async () => L().keep((await L().request('certificate', {}, token)).certificate, account.email);
    const trial = async () => { account = { ...account, ...await L().request('trial', {}, token) }; await certificate(); note = tr('Izmēģinājums sākts.', 'The trial has started.'); };
    const signIn = ({ credential }) => act(async () => { const r = await L().request('session', { credential, existing: L().existing() }); token = r.token; account = r; asked = false; await certificate(); if (wantTrial && r.can_try) await trial(); wantTrial = false; });
    async function out() { if (token) await L().request('out', {}, token).catch(() => { }); token = ''; account = null; L().forget(); window.google?.accounts?.id?.disableAutoSelect?.(); }
    document.addEventListener('click', event => {
        const id = event.target.closest?.('#licence button, .licence-notice button')?.id; if (!id) return;
        if (id === 'licence-open') { asked = true; paint(); }
        if (id === 'licence-retry') { server = ''; asked = true; paint(); }
        if (id === 'licence-try') { if (token) act(trial); else { wantTrial = asked = true; note = tr('Apliecini, ka tas esi tu: pieslēdzies ar to pašu kontu.', 'Confirm that it is you: sign in with the same account.'); paint(); } }
        if (id === 'licence-check') act(async () => { await L().renew(true); note = tr('Pārbaudīts.', 'Checked.'); });
        if (id === 'licence-switch') act(async () => { await out(); asked = true; });
        if (id === 'licence-out') act(async () => { await out(); asked = false; note = tr('Izrakstījies. Tavi dati šajā ierīcē paliek.', 'Signed out. Your data stays on this device.'); });
        if (id === 'licence-later') { localStorage.setItem(noticed, JSON.stringify(level()?.name)); document.querySelector('.licence-notice')?.remove(); }
    });
    // Before the end: 30, 7 and 1 day (a trial: 7 and 1); then once more when it has ended. Each of them can be put away.
    function level() {
        const s = L().state(); if (!L().enforced) return null;
        if (['ended', 'check'].includes(s.kind) || s.grace) return { s, name: [s.kind, s.grace, s.ends].join() };
        if (!s.full || s.ends == null || s.kind === 'transition' && !s.email && s.ends * 1000 - Date.now() > 30 * 864e5) return null;
        const left = Math.ceil((s.ends * 1000 - Date.now()) / 864e5), step = [1, 7, ...(s.kind === 'trial' ? [] : [30])].find(n => left <= n); return step ? { s, left, name: [s.kind, step, s.ends].join() } : null;
    }
    function notice() {
        const l = level(); let last = null; try { last = JSON.parse(localStorage.getItem(noticed)); } catch { } if (!l || last === l.name) return '';
        const [title, line] = L().words(l.s);
        return `<div class="notice ${l.left === undefined && !l.s.grace ? 'warn' : ''} licence-notice"><span><b>${esc(title)}</b>${l.left ? ' · ' + (l.left === 1 ? tr('beidzas pēc 1 dienas', 'ends in 1 day') : tr(`beidzas pēc ${l.left} dienām`, `ends in ${l.left} days`)) : ''}. ${esc(line)}</span><span class="tools"><a class="button" href="#settings">${tr('Atvērt licenci', 'Open the licence')}</a><button type="button" class="ghost" id="licence-later">${tr('Vēlāk', 'Later')}</button></span></div>`;
    }
    let hooked = false; const hook = () => { if (!hooked && window.routeLicence) { hooked = true; L().onchange(() => { if (!busy) paint(); }); } };
    return { card: () => { hook(); setTimeout(button); return `<div id="licence">${inner()}</div>`; }, notice };
})();
