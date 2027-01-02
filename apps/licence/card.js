// «Licence» on the settings page of RouteMaster: the account, the state, the term, the check, the trial, signing out (docs/ACCOUNTS-LICENSING.md).
// The state itself and the question before new work are in licence.js.
const routeLicenceCard = (() => {
    const L = () => routeLicence, tr = (...x) => L().tr(...x), esc = s => L().esc(s), noticed = 'route-suite:license:noticed';
    // The sign-in lives only in the memory of this page; on the device stays only the signed certificate.
    let token = '', account = null, server = '', home = '/licences/', note = '', typed = '', days = 0, busy = false, asked = false, wantTrial = false, door = false;
    const errors = () => ({ offline: tr('Nav savienojuma ar licenču serveri. Viss strādā kā līdz šim, līdz derīga pēdējā pārbaude.', 'No connection to the licence server. Everything works as before while the last check is valid.'), 'trial-used': tr('Šim Google kontam izmēģinājums jau ir izmantots. Vēl vienu var atļaut administrators.', 'This Google account has already used its trial. An administrator can allow another.'), 'has-licence': tr('Šim kontam jau ir licence.', 'This account already has a licence.'), 'sign-in': tr('Pieslēdzies vēlreiz.', 'Sign in again.'), 'too-many': tr('Pārāk daudz mēģinājumu. Pamēģini pēc minūtes.', 'Too many tries. Try again in a minute.'), google: tr('Google neatbild. Mēģini vēlreiz.', 'Google does not answer. Try again.'),
        'bad-code': tr('Šāda koda nav, vai tas ir domāts citam kontam. Pārbaudi rakstību.', 'There is no such code, or it is meant for another account. Check the spelling.'), 'code-used': tr('Šis kods jau ir izmantots citā kontā.', 'This code has already been used in another account.'), 'code-revoked': tr('Šis kods ir atsaukts. Sazinies ar tā devēju.', 'This code is revoked. Contact the one who gave it.'), 'code-ended': tr('Šī koda termiņš ir beidzies.', 'This code has ended.'), 'is-suspended': tr('Licence ir apturēta. Sazinies ar tās devēju.', 'The licence is paused. Contact the one who gave it.'),
        storage: tr('Šajā ierīcē nepietiek vietas vai pārlūks neļauj glabāt datus. Nekas nav mainīts.', 'There is not enough space on this device, or the browser does not allow storing. Nothing has changed.'),
        'other-account': tr('Šīs ierīces Google Drive ir savienots ar citu kontu. Licencei izmanto to pašu Google kontu vai atsevišķu pārlūka profilu.', 'Google Drive on this device is connected to another account. Use the same Google account for the licence, or a separate browser profile.') });
    const time = ms => new Date(ms).toLocaleString(tr('lv-LV', 'en-GB'), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    function inner() {
        const s = L().state(), [title, line] = L().words(s), signedIn = !!s.email, can = account ? account.can_try : s.can_try, length = days || s.trial_days || 30, other = differs(), off = server === 'off', dis = busy ? ' disabled' : '';
        const row = (name, value, id) => `<div><dt>${name}</dt><dd${id ? ` id="${id}"` : ''}>${value}</dd></div>`;
        const term = s.ends == null ? (s.owner ? '–' : s.kind === 'licence' ? tr('Beztermiņa', 'No end') : '–') : L().day(s.ends);
        return `<dl class="licence-list">${row(tr('Google konts', 'Google account'), signedIn ? esc(s.email) : tr('Nav pieslēgts', 'Not signed in'), 'licence-account')}${row(tr('Statuss', 'Status'), `<b>${esc(title)}</b>`, 'licence-state')}${row(tr('Termiņš', 'Until'), esc(term), 'licence-term')}${s.offline && s.full ? row(tr('Bez interneta', 'Without internet'), tr('līdz ', 'until ') + time(s.offline * 1000), 'licence-offline') : ''}${signedIn && !s.owner ? row(tr('Izmēģinājums', 'Trial'), can ? tr(`Pieejams, ${dayCount(length)}`, `Available, ${dayCount(length)}`) : s.kind === 'trial' ? tr('Notiek', 'Running') : tr('Nav pieejams', 'Not available'), 'licence-trial') : ''}${s.checked ? row(tr('Pēdējā pārbaude', 'Last check'), esc(time(s.checked)), 'licence-checked') : ''}</dl>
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
        if (!signedIn) return `${server === 'off' ? `<p>${tr('Pieslēgties tagad nevar. Mēģini pēc brīža.', 'Signing in is not possible now. Try again in a moment.')}</p><div class="tools"><button type="button" id="licence-retry">${tr('Mēģināt vēlreiz', 'Try again')}</button></div>` : '<div id="licence-google"></div>'}<p role="status" id="licence-note">${esc(note)}</p>`;
        const [title, line] = L().words(s), can = account ? account.can_try : s.can_try, dis = busy ? ' disabled' : '', length = days || s.trial_days || 30;
        return `<p><b>${esc(s.email)}</b><br>${s.kind === 'demo' ? '' : `<span id="licence-state">${esc(title)}</span>. `}${esc(line)}</p>${stranger() ? `<p class="notice">${tr('Šajā pārlūkā pēdējais strādāja cits konts. Tā dati paliks noglabāti un atkal būs redzami, kad tas pieslēgsies.', 'Another account worked last in this browser. Its data stays put aside and is shown again when that account signs in.')}</p>` : ''}
            <div class="workspace-entry-actions">${can && !s.full ? `<button type="button" class="primary" id="licence-try"${dis}>${tr(`Sākt izmēģinājumu (${dayCount(length)})`, `Start the trial (${dayCount(length)})`)}</button>` : ''}
            ${L().entitled() ? `<button type="button" class="primary" id="entry-account"${dis}>${s.full ? tr('Turpināt', 'Continue') : tr('Atvērt savus datus', 'Open your data')}</button>` : ''}<button type="button" class="ghost" id="licence-switch"${dis}>${tr('Mainīt kontu', 'Change account')}</button></div>${asked && !token ? '<div id="licence-google"></div>' : ''}${s.full ? '' : codeForm(dis)}<p role="status" id="licence-note">${esc(note)}</p>`;
    }
    const dayCount = n => n + (n % 10 === 1 && n % 100 !== 11 ? tr(' diena', n === 1 ? ' day' : ' days') : tr(' dienas', ' days'));
    // One leader, one Google account for the licence and for Drive (S04); the permission for Drive is still asked only by Drive.
    const driveOwner = () => typeof routeDrive === 'undefined' ? '' : routeDrive.account().owner || '';
    const differs = (who = L().account()?.who) => !!who && !!driveOwner() && driveOwner() !== who;
    const stranger = () => { const has = L().owner() || L().unnamed(); return !!has && !!L().me() && !L().same(has, L().me()); };
    function paint() { const box = document.querySelector('#licence'); if (box) { box.innerHTML = door ? doorInner() : inner(); button(); } }
    // Nothing is loaded or asked until the leader presses the button: the page with Drive sign-in works exactly as without this card.
    async function button() {
        if (!document.querySelector('#licence-google')) return;
        if (server !== 'on') { try { const c = await L().request('config'); home = c.home || home; days = c.trial_days || 0; server = 'on'; } catch { server = 'off'; return paint(); } }
        if (!window.google?.accounts?.id) await new Promise(done => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client?hl=' + tr('lv', 'en'); s.onload = s.onerror = done; document.head.append(s); });
        const box = document.querySelector('#licence-google'); if (!box) return; if (!window.google?.accounts?.id) { const n = document.querySelector('#licence-note'); if (n) n.textContent = errors().google; return; }
        google.accounts.id.initialize({ client_id: ROUTE_GOOGLE_ID, callback: signIn, ux_mode: 'popup', auto_select: false }); google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', logo_alignment: 'center', width: Math.max(200, Math.min(400, box.clientWidth || 300)), locale: tr('lv', 'en') });
    }
    async function act(run) {
        busy = true; note = ''; paint();
        try { await run(); } catch (error) { if (error.message === 'sign-in') { account = null; token = ''; asked = true; } note = errors()[error.message] || tr('Neizdevās. Mēģini vēlreiz.', 'Failed. Try again.'); }
        busy = false; paint();
    }
    // ---- One account's work at a time. When another account enters, the work of the earlier one is put aside on this device, whole, and comes back when
    // that account signs in again. First the copy is written, only then the place is cleared, so a closed tab or a full disk loses nothing.
    const KEEP = /^route-suite:v1:(language|ui-language|appearance|appearance-bg)$/, MORE = /^(route-suite:drive:v1(:.*)?|route-suite:license:noticed|route-suite:v1:(lab-lead:.*|go-.*|mail|mail-secret|mail-pending|mail-offer|desktop-notices|group-end-queue|grade-key:.*|final-sent:.*|chosen-card:.*|intake-kept.*|summary-open:.*|receive.*|retake:.*|handoff:.*))$/;
    const mine = () => Object.keys(localStorage).filter(k => !KEEP.test(k) && (instructorBackup.permitted(k) || MORE.test(k)));
    const aside = async (name, store, job) => {
        const db = await new Promise((done, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore(store, { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => done(r.result); r.onerror = r.onblocked = () => no(r.error || Error('blocked')); });
        try { return await new Promise((done, no) => { const tx = db.transaction(store, 'readwrite'); let out; const all = tx.objectStore(store).getAll(); all.onsuccess = () => { out = job(tx.objectStore(store), all.result); }; tx.oncomplete = () => done(out); tx.onerror = tx.onabort = () => no(tx.error); }); } finally { db.close(); }
    };
    const shelf = job => aside('route-suite-accounts', 'work', job), vault = job => aside('route-suite-sync', 'states', job);
    const fill = async record => { for (const k of mine()) localStorage.removeItem(k); for (const [k, v] of record?.entries || []) localStorage.setItem(k, v); await vault((store) => { store.clear(); for (const x of record?.states || []) store.put(x); }); };
    async function move({ from, to, at }) {
        const named = (list, who) => list.filter(r => L().same(r.owner, who)).at(-1); let all = await shelf((_, list) => list), kept = all.find(r => r.at === at);
        if (!kept) {
            const states = await vault((_, list) => list); kept = { owner: from, at, entries: mine().map(k => [k, localStorage.getItem(k)]), states };
            await shelf((store, list) => { for (const r of list) if (L().same(r.owner, from)) store.delete(r.id); store.add(kept); });
            all = await shelf((_, list) => list); if (JSON.stringify(all.find(r => r.at === at)?.entries) !== JSON.stringify(kept.entries)) throw Error('storage');
        }
        try { await fill(named(all, to)); localStorage.setItem(L().ownerKey, JSON.stringify(to)); }
        catch { await fill(kept); localStorage.setItem(L().ownerKey, JSON.stringify(from)); localStorage.removeItem(L().moveKey); throw Error('storage'); }
        localStorage.removeItem(L().moveKey); await shelf((store, list) => { for (const r of list) if (L().same(r.owner, to)) store.delete(r.id); }).catch(() => { });
    }
    // True when the work on this device has changed hands: the page then has to be read anew.
    async function settle() {
        const run = async () => {
            const left = (() => { try { return JSON.parse(localStorage.getItem(L().moveKey)); } catch { return null; } })(); 
            // Stopped before the copy was written: nothing has been cleared, so there is nothing to finish.
            if (left) { if (await shelf((_, list) => list.some(r => r.at === left.at))) await move(left); else localStorage.removeItem(L().moveKey); }
            const to = L().me(), from = L().owner() || L().unnamed(); if (!to || !L().entitled()) return !!left;
            if (!from) { const back = await shelf((_, list) => list.some(r => L().same(r.owner, to))).catch(() => false); if (!back) return !!left; }
            if (from && L().same(from, to)) return !!left;
            const step = { from: from || { id: '', who: '' }, to, at: Date.now() }; localStorage.setItem(L().moveKey, JSON.stringify(step));
            // Other open pages leave and write their last changes before the work is put aside.
            await new Promise(done => setTimeout(done, 900));
            try { await move(step); } catch (error) { if (!await shelf((_, list) => list.some(r => r.at === step.at)).catch(() => false)) localStorage.removeItem(L().moveKey); throw error; }
            for (const k of Object.keys(sessionStorage)) if (k.startsWith('route-suite:') && !['route-suite:entry', 'route-suite:v1:receive'].includes(k)) sessionStorage.removeItem(k); return true;
        };
        return navigator.locks ? navigator.locks.request('route-accounts', run) : run();
    }
    // Clearing the browser removes the work of this account only: what other accounts have put aside stays, with the map files it uses.
    async function wipeMaps() {
        const others = (await shelf((_, list) => list)).filter(r => r.entries.length), text = JSON.stringify(others.map(r => r.entries)); if (!others.length) return false;
        const db = await new Promise((done, no) => { const r = indexedDB.open('route-suite-map', 1); r.onupgradeneeded = () => r.result.createObjectStore('assets'); r.onsuccess = () => done(r.result); r.onerror = r.onblocked = () => no(r.error); });
        try { await new Promise((done, no) => { const tx = db.transaction('assets', 'readwrite'), store = tx.objectStore('assets'); store.getAllKeys().onsuccess = e => { for (const k of e.target.result) if (!text.includes(String(k))) store.delete(k); }; tx.oncomplete = done; tx.onerror = tx.onabort = () => no(tx.error); }); } finally { db.close(); } return true;
    }
    // On the first page a working licence or trial opens RouteMaster at once; otherwise the card shows what can be done.
    const left = () => { if (!door && !L().account()) document.dispatchEvent(new Event('route-licence-out')); };
    const enter = () => { if (door && L().account() && L().state().full) document.dispatchEvent(new Event('route-licence-enter')); };
    const certificate = async () => L().keep((await L().request('certificate', {}, token)).certificate, account.email, account.who);
    const trial = async () => { account = { ...account, ...await L().request('trial', {}, token) }; await certificate(); note = tr('Izmēģinājums sākts.', 'The trial has started.'); };
    const signIn = ({ credential }) => act(async () => { const who = await L().whoIs(L().part(credential.split('.')[1]).sub); const r = await L().request('session', { credential }); token = r.token; account = { ...r, who }; asked = false; await certificate(); if (wantTrial && r.can_try) await trial(); wantTrial = false; if (typed) await activate(); }).then(enter);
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
    // At the door an account without a full licence asks once more: the administrator may have given one since.
    let fresh = false; const refresh = () => { if (fresh || !L().account() || L().state().full || window.ROUTE_BETA) return; fresh = true; L().renew(true).catch(() => { }); };
    let hooked = false; const hook = () => { if (!hooked && window.routeLicence) { hooked = true; L().onchange(() => { if (!busy) paint(); }); } };
    return { settle, wipeMaps, problem: text => { note = errors()[text] || errors().storage; paint(); }, card: () => { door = false; hook(); setTimeout(button); return `<div id="licence">${inner()}</div>`; }, entry: () => { door = true; hook(); setTimeout(button); refresh(); return `<div id="licence">${doorInner()}</div>`; }, notice };
})();
