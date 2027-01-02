// «Licence» on the settings page of RouteMaster: the account, the state, the term, the check, the trial, signing out (docs/ACCOUNTS-LICENSING.md).
// The state itself and the question before new work are in licence.js.
const routeLicenceCard = (() => {
    const L = () => routeLicence, tr = (...x) => L().tr(...x), esc = s => L().esc(s), noticed = 'route-suite:license:noticed';
    // The sign-in lives only in the memory of this page; on the device stays only the signed certificate.
    let token = '', account = null, server = '', home = '/licences/', note = '', typed = '', days = 0, busy = false, asked = false, wantTrial = false, door = false;
    const errors = () => ({ offline: tr('Nav savienojuma ar licenču serveri. Viss strādā kā līdz šim, līdz derīga pēdējā pārbaude.', 'No connection to the licence server. Everything works as before while the last check is valid.'), 'trial-used': tr('Šim Google kontam izmēģinājums jau ir izmantots. Vēl vienu var atļaut administrators.', 'This Google account has already used its trial. An administrator can allow another.'), 'has-licence': tr('Šim kontam jau ir licence.', 'This account already has a licence.'), 'sign-in': tr('Pieslēdzies vēlreiz.', 'Sign in again.'), 'too-many': tr('Pārāk daudz mēģinājumu. Pamēģini pēc minūtes.', 'Too many tries. Try again in a minute.'), google: tr('Google neatbild. Mēģini vēlreiz.', 'Google does not answer. Try again.'),
        'bad-code': tr('Šāda koda nav, vai tas ir domāts citam kontam. Pārbaudi rakstību.', 'There is no such code, or it is meant for another account. Check the spelling.'), 'code-used': tr('Šis kods jau ir izmantots citā kontā.', 'This code has already been used in another account.'), 'code-revoked': tr('Šis kods ir atsaukts. Sazinies ar tā devēju.', 'This code is revoked. Contact the one who gave it.'), 'code-ended': tr('Šī koda termiņš ir beidzies.', 'This code has ended.'), 'is-suspended': tr('Licence ir apturēta. Sazinies ar tās devēju.', 'The licence is paused. Contact the one who gave it.'),
        'other-account': tr('Šīs ierīces Google Drive ir savienots ar citu kontu. Licencei izmanto to pašu Google kontu vai atsevišķu pārlūka profilu.', 'Google Drive on this device is connected to another account. Use the same Google account for the licence, or a separate browser profile.') });
    const time = ms => new Date(ms).toLocaleString(tr('lv-LV', 'en-GB'), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    function inner() {
        const s = L().state(), [title, line] = L().words(s), signedIn = !!s.email, can = account ? account.can_try : s.can_try, length = days || s.trial_days || 30, other = differs(), off = server === 'off', dis = busy ? ' disabled' : '';
        const row = (name, value, id) => `<div><dt>${name}</dt><dd${id ? ` id="${id}"` : ''}>${value}</dd></div>`;
        const term = s.ends == null ? (s.owner ? '–' : s.kind === 'licence' ? tr('Beztermiņa', 'No end') : '–') : L().day(s.ends);
        return `<dl class="licence-list">${row(tr('Google konts', 'Google account'), signedIn ? esc(s.email) : tr('Nav pieslēgts', 'Not signed in'), 'licence-account')}${row(tr('Statuss', 'Status'), `<b>${esc(title)}</b>`, 'licence-state')}${row(tr('Termiņš', 'Until'), esc(term), 'licence-term')}${signedIn && !s.owner ? row(tr('Izmēģinājums', 'Trial'), can ? tr(`Pieejams, ${dayCount(length)}`, `Available, ${dayCount(length)}`) : s.kind === 'trial' ? tr('Notiek', 'Running') : tr('Nav pieejams', 'Not available'), 'licence-trial') : ''}${s.checked ? row(tr('Pēdējā pārbaude', 'Last check'), esc(time(s.checked)), 'licence-checked') : ''}</dl>
            <p id="licence-text">${esc(line)}</p>
            ${other ? `<p class="notice warn" id="licence-other">${errors()['other-account']}</p>` : ''}
            ${window.ROUTE_BETA ? `<div class="tools"><a class="button" href="/licences/beta" target="_blank" rel="noopener">${tr('Atsauksme un beta piekļuve', 'Feedback and beta access')}</a></div>` : ''}
            ${s.kind === 'beta' ? '' : off ? `<p class="muted">${tr('Licenču serveris šobrīd nav pieejams. Tavs darbs no tā nav atkarīgs.', 'The licence server is not available now. Your work does not depend on it.')}</p><div class="tools"><button type="button" id="licence-retry"${dis}>${tr('Mēģināt vēlreiz', 'Try again')}</button></div>` : `<div class="tools">
                ${signedIn && can ? `<button type="button" class="primary" id="licence-try"${dis}>${tr(`Sākt izmēģinājumu (${dayCount(length)})`, `Start the trial (${dayCount(length)})`)}</button>` : ''}
                ${signedIn ? `<button type="button" id="licence-check"${dis}>${tr('Pārbaudīt licenci', 'Check the licence')}</button><button type="button" id="licence-switch"${dis}>${tr('Mainīt kontu', 'Change account')}</button><button type="button" class="ghost" id="licence-out"${dis}>${tr('Izrakstīties', 'Sign out')}</button>` : asked ? '' : `<button type="button" class="primary" id="licence-open">${tr('Pieslēgties ar Google', 'Sign in with Google')}</button>`}
                ${s.kind === 'demo' ? `<a class="button ghost" href="demo/start.html">${tr('Skatīt demonstrāciju', 'See the demo')}</a>` : ''}
                ${account?.admin ? `<a class="button" href="${esc(home)}" target="_blank" rel="noopener">RouteMaster Admin</a>` : ''}</div>${s.owner ? '' : codeForm(dis)}`}
            ${asked && !off ? '<div id="licence-google"></div>' : ''}<p role="status" id="licence-note">${esc(note)}</p>
            <p class="hint">${L().enforced ? tr('Dalībniekiem licence un Google konts nav vajadzīgi.', 'Participants need no licence and no Google account.') : tr('Testa vidē licence pagaidām neko neierobežo.', 'In the test environment the licence does not limit anything yet.')}</p>`;
    }
    const codeForm = dis => `<details id="licence-code"${typed ? ' open' : ''}><summary>${tr('Man ir aktivizācijas kods', 'I have an activation code')}</summary><form class="tools"><label>${tr('Kods', 'Code')}<input name="code" required maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="RM-XXXX-XXXX-XXXX-XXXX" value="${esc(typed)}"></label><button class="button"${dis}>${tr('Aktivizēt', 'Activate')}</button></form></details>`;
    // The same card on the first page of RouteMaster: before the sign-in only Google's button, then what this account can do and the way in.
    function doorInner() {
        const s = L().state(), signedIn = !!L().account();
        if (!signedIn) return `${server === 'off' ? `<p>${tr('Pieslēgties tagad nevar. Mēģini pēc brīža.', 'Signing in is not possible now. Try again in a moment.')}</p><div class="tools"><button type="button" id="licence-retry">${tr('Mēģināt vēlreiz', 'Try again')}</button>${L().hasWork() ? `<button type="button" id="entry-data">${tr('Atvērt šīs ierīces datus', 'Open the data on this device')}</button>` : ''}</div>` : '<div id="licence-google"></div>'}<p role="status" id="licence-note">${esc(note)}</p>`;
        const [title, line] = L().words(s), can = account ? account.can_try : s.can_try, dis = busy ? ' disabled' : '', length = days || s.trial_days || 30;
        return `<p><b>${esc(s.email)}</b><br><span id="licence-state">${esc(title)}</span>. ${esc(line)}</p>${differs() ? `<p class="notice warn">${errors()['other-account']}</p>` : ''}
            <div class="workspace-entry-actions">${can && !s.full ? `<button type="button" class="primary" id="licence-try"${dis}>${tr(`Sākt izmēģinājumu (${dayCount(length)})`, `Start the trial (${dayCount(length)})`)}</button>` : ''}
            <button type="button" class="${s.full ? 'primary' : ''}" id="entry-account"${dis}>${s.full ? tr('Turpināt', 'Continue') : tr('Turpināt bez licences', 'Continue without a licence')}</button><button type="button" class="ghost" id="licence-switch"${dis}>${tr('Mainīt kontu', 'Change account')}</button></div>${s.full ? '' : codeForm(dis)}<p role="status" id="licence-note">${esc(note)}</p>`;
    }
    const dayCount = n => n + (n % 10 === 1 && n % 100 !== 11 ? tr(' diena', n === 1 ? ' day' : ' days') : tr(' dienas', ' days'));
    // One leader, one Google account for the licence and for Drive (S04); the permission for Drive is still asked only by Drive.
    const driveOwner = () => typeof routeDrive === 'undefined' ? '' : routeDrive.account().owner || '';
    const differs = (who = L().account()?.who) => !!who && !!driveOwner() && driveOwner() !== who;
    function paint() { const box = document.querySelector('#licence'); if (box) { box.innerHTML = door ? doorInner() : inner(); button(); } }
    // Nothing is loaded or asked until the leader presses the button: the page with Drive sign-in works exactly as without this card.
    async function button() {
        if (!document.querySelector('#licence-google')) return;
        if (server !== 'on') { try { const c = await L().request('config'); home = c.home || home; days = c.trial_days || 0; server = 'on'; } catch { server = 'off'; return paint(); } }
        if (!window.google?.accounts?.id) await new Promise(done => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = s.onerror = done; document.head.append(s); });
        const box = document.querySelector('#licence-google'); if (!box) return; if (!window.google?.accounts?.id) { const n = document.querySelector('#licence-note'); if (n) n.textContent = errors().google; return; }
        google.accounts.id.initialize({ client_id: ROUTE_GOOGLE_ID, callback: signIn, ux_mode: 'popup', auto_select: false }); google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', locale: tr('lv', 'en') });
    }
    async function act(run) {
        busy = true; note = ''; paint();
        try { await run(); } catch (error) { if (error.message === 'sign-in') { account = null; token = ''; asked = true; } note = errors()[error.message] || tr('Neizdevās. Mēģini vēlreiz.', 'Failed. Try again.'); }
        busy = false; paint();
    }
    // On the first page a working licence or trial opens RouteMaster at once; otherwise the card shows what can be done.
    const left = () => { if (!door && !L().account()) document.dispatchEvent(new Event('route-licence-out')); };
    const enter = () => { if (door && L().account() && L().state().full) document.dispatchEvent(new Event('route-licence-enter')); };
    const certificate = async () => L().keep((await L().request('certificate', {}, token)).certificate, account.email, account.who);
    const trial = async () => { account = { ...account, ...await L().request('trial', {}, token) }; await certificate(); note = tr('Izmēģinājums sākts.', 'The trial has started.'); };
    const signIn = ({ credential }) => act(async () => { const who = await L().whoIs(L().part(credential.split('.')[1]).sub); if (differs(who)) throw Error('other-account'); const r = await L().request('session', { credential }); token = r.token; account = { ...r, who }; asked = false; await certificate(); if (wantTrial && r.can_try) await trial(); wantTrial = false; if (typed) await activate(); }).then(enter);
    const activate = async () => { await L().request('code', { code: typed }, token); typed = ''; account = { ...account, can_try: false }; await certificate(); note = tr('Kods aktivizēts.', 'The code is activated.'); };
    document.addEventListener('submit', event => { const form = event.target.closest?.('#licence-code form'); if (!form) return; event.preventDefault(); event.stopPropagation(); typed = form.code.value.trim(); if (token) act(activate).then(enter); else { asked = true; note = tr('Pieslēdzies ar Google kontu, kuram kods jāpiesaista.', 'Sign in with the Google account that the code is for.'); paint(); } }, true); // First and alone: RouteMaster itself answers every other form of this page with «Saved».
    async function out() { typed = ''; if (token) await L().request('out', {}, token).catch(() => { }); token = ''; account = null; L().forget(); window.google?.accounts?.id?.disableAutoSelect?.(); }
    document.addEventListener('click', event => {
        const id = event.target.closest?.('#licence button, .licence-notice button')?.id; if (!id) return;
        if (id === 'licence-open') { asked = true; paint(); }
        if (id === 'licence-retry') { server = ''; asked = true; paint(); }
        if (id === 'licence-try') { if (token) act(trial).then(enter); else { wantTrial = asked = true; note = tr('Apliecini, ka tas esi tu: pieslēdzies ar to pašu kontu.', 'Confirm that it is you: sign in with the same account.'); paint(); } }
        if (id === 'licence-check') act(async () => { await L().renew(true); note = tr('Pārbaudīts.', 'Checked.'); });
        if (id === 'licence-switch') act(async () => { await out(); asked = true; }).then(left);
        if (id === 'licence-out') act(async () => { await out(); asked = false; note = tr('Izrakstījies. Tavi dati šajā ierīcē paliek.', 'Signed out. Your data stays on this device.'); }).then(left);
        if (id === 'licence-later') { localStorage.setItem(noticed, JSON.stringify(level()?.name)); document.querySelector('.licence-notice')?.remove(); }
    });
    // Before the end of a licence: 30, 7 and 1 day (S14; a trial: 7 and 1); then once more when it has ended or is paused. Each of them can be put away.
    function level() {
        const s = L().state(); if (!L().enforced) return null;
        if (['ended', 'check', 'suspended', 'revoked', 'waiting'].includes(s.kind)) return { s, name: [s.kind, s.ends].join() };
        if (!s.full || s.ends == null) return null;
        const left = Math.ceil((s.ends * 1000 - Date.now()) / 864e5), step = [1, 7, ...(s.kind === 'trial' ? [] : [30])].find(n => left <= n); return step ? { s, left, name: [s.kind, step, s.ends].join() } : null;
    }
    function notice() {
        const l = level(); let last = null; try { last = JSON.parse(localStorage.getItem(noticed)); } catch { } if (!l || last === l.name) return '';
        const [title, line] = L().words(l.s);
        return `<div class="notice ${l.left === undefined ? 'warn' : ''} licence-notice"><span><b>${esc(title)}</b>${l.left ? ' · ' + (l.left === 1 ? tr('beidzas pēc 1 dienas', 'ends in 1 day') : tr(`beidzas pēc ${l.left} dienām`, `ends in ${l.left} days`)) : ''}. ${esc(line)}</span><span class="tools"><a class="button" href="#settings">${tr('Atvērt licenci', 'Open the licence')}</a><button type="button" class="ghost" id="licence-later">${tr('Vēlāk', 'Later')}</button></span></div>`;
    }
    let hooked = false; const hook = () => { if (!hooked && window.routeLicence) { hooked = true; L().onchange(() => { if (!busy) paint(); }); } };
    return { card: () => { door = false; hook(); setTimeout(button); return `<div id="licence">${inner()}</div>`; }, entry: () => { door = true; hook(); setTimeout(button); return `<div id="licence">${doorInner()}</div>`; }, notice };
})();
