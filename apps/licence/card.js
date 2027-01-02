// «Licence» on the settings page of RouteMaster: the account, the state, the term, the check, the trial, signing out (docs/ACCOUNTS-LICENSING.md).
// The state itself and the question before new work are in licence.js.
const routeLicenceCard = (() => {
    const L = () => routeLicence, tr = (...x) => L().tr(...x), esc = s => L().esc(s), noticed = 'route-suite:license:noticed';
    // The sign-in lives only in the memory of this page; on the device stays only the signed certificate.
    let token = '', account = null, server = '', home = '/licences/', note = '', typed = '', days = 0, busy = false, asked = false, wantTrial = false, door = false, back = '', codeOpen = false, codeError = '';
    const errors = () => ({ offline: tr('Nav savienojuma ar licenču serveri. Viss strādā kā līdz šim, līdz derīga pēdējā pārbaude.', 'No connection to the licence server. Everything works as before while the last check is valid.'), 'trial-used': tr('Šim Google kontam izmēģinājums jau ir izmantots. Vēl vienu var atļaut administrators.', 'This Google account has already used its trial. An administrator can allow another.'), 'has-licence': tr('Šim kontam jau ir licence.', 'This account already has a licence.'), 'sign-in': tr('Pieslēdzies vēlreiz.', 'Sign in again.'), 'too-many': tr('Pārāk daudz mēģinājumu. Pamēģini pēc minūtes.', 'Too many tries. Try again in a minute.'), google: tr('Google neatbild. Mēģini vēlreiz.', 'Google does not answer. Try again.'),
        'bad-code': tr('Šāda koda nav, vai tas ir domāts citam kontam. Pārbaudi rakstību.', 'There is no such code, or it is meant for another account. Check the spelling.'), 'code-used': tr('Šis kods jau ir izmantots citā kontā.', 'This code has already been used in another account.'), 'code-revoked': tr('Šis kods ir atsaukts. Sazinies ar tā devēju.', 'This code is revoked. Contact the one who gave it.'), 'code-ended': tr('Šī koda termiņš ir beidzies.', 'This code has ended.'), 'is-suspended': tr('Licence ir apturēta. Sazinies ar tās devēju.', 'The licence is paused. Contact the one who gave it.'),
        storage: tr('Šajā ierīcē nepietiek vietas vai pārlūks neļauj glabāt datus. Nekas nav mainīts.', 'There is not enough space on this device, or the browser does not allow storing. Nothing has changed.'),
        'other-account': tr('Šīs ierīces Google Drive ir savienots ar citu kontu. Licencei izmanto to pašu Google kontu vai atsevišķu pārlūka profilu.', 'Google Drive on this device is connected to another account. Use the same Google account for the licence, or a separate browser profile.') });
    const time = ms => new Date(ms).toLocaleString(tr('lv-LV', 'en-GB'), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const row = (name, value, id) => `<div><dt>${name}</dt><dd${id ? ` id="${id}"` : ''}>${value}</dd></div>`, googleBox = () => asked ? '<div id="licence-google"></div>' : '', noteLine = () => `<p role="status" id="licence-note">${esc(note)}</p>`;
    // Three parts with their own headings: who is signed in, what this account has, and how to activate more.
    function inner() {
        const s = L().state(), [title, line] = L().words(s), signedIn = !!s.email, can = (account ? account.can_try : s.can_try) && s.kind !== 'trial', length = days || s.trial_days || 30, other = differs(), off = server === 'off', dis = busy ? ' disabled' : '', beta = s.kind === 'beta';
        const term = s.ends == null ? (s.owner ? '–' : s.kind === 'licence' ? tr('Beztermiņa', 'No end') : '–') : L().day(s.ends);
        const who = `<dl class="licence-list">${row(tr('Google konts', 'Google account'), signedIn ? esc(s.email) : tr('Nav pieslēgts', 'Not signed in'), 'licence-account')}</dl>${other ? `<p class="notice warn" id="licence-other">${errors()['other-account']}</p>` : ''}
            ${off ? `<p class="muted">${tr('Licenču serveris šobrīd nav pieejams. Tavs darbs no tā nav atkarīgs.', 'The licence server is not available now. Your work does not depend on it.')}</p><div class="tools"><button type="button" id="licence-retry"${dis}>${tr('Mēģināt vēlreiz', 'Try again')}</button></div>` : `<div class="tools">${signedIn ? `<button type="button" id="licence-switch"${dis}>${tr('Mainīt kontu', 'Change account')}</button><button type="button" id="licence-out"${dis}>${tr('Izrakstīties', 'Sign out')}</button>` : asked ? '' : `<button type="button" class="primary" id="licence-open">${tr('Pieslēgties ar Google', 'Sign in with Google')}</button>`}${account?.admin ? `<a class="button" href="${esc(home)}" target="_blank" rel="noopener">RouteMaster Admin</a>` : ''}</div>${googleBox()}`}`;
        const has = `<dl class="licence-list">${row(tr('Statuss', 'Status'), `<b>${esc(title)}</b>`, 'licence-state')}${row(tr('Termiņš', 'Until'), esc(term), 'licence-term')}${s.offline && s.full ? row(tr('Bez interneta', 'Without internet'), tr('līdz ', 'until ') + time(s.offline * 1000), 'licence-offline') : ''}${signedIn && !s.owner ? row(tr('Izmēģinājums', 'Trial'), can ? tr(`Pieejams, ${dayCount(length)}`, `Available, ${dayCount(length)}`) : s.kind === 'trial' ? tr('Notiek', 'Running') : tr('Nav pieejams', 'Not available'), 'licence-trial') : ''}${s.checked ? row(tr('Pēdējā pārbaude', 'Last check'), esc(time(s.checked)), 'licence-checked') : ''}</dl><p id="licence-text">${esc(line)}</p>
            ${beta || window.ROUTE_BETA ? `<div class="tools"><a class="button" href="/licences/beta" target="_blank" rel="noopener">${tr('Atsauksme un beta piekļuve', 'Feedback and beta access')}</a></div>` : ''}${signedIn && !off && !beta ? `<div class="tools"><button type="button" id="licence-check"${dis}>${tr('Pārbaudīt licenci', 'Check the licence')}</button></div>` : ''}`;
        const more = `${signedIn && can ? `<div class="tools"><button type="button" class="primary" id="licence-try"${dis}>${tr(`Sākt izmēģinājumu (${dayCount(length)})`, `Start the trial (${dayCount(length)})`)}</button></div>` : ''}${codeForm(dis)}${s.kind === 'demo' ? `<div class="tools"><a class="button" href="demo/start.html">${tr('Skatīt demonstrāciju', 'See the demo')}</a></div>` : ''}`;
        const part = (name, body) => `<section class="licence-part"><h3>${name}</h3>${body}</section>`;
        return `${beta ? '' : part(tr('Konts', 'Account'), who)}${part(tr('Licence', 'Licence'), has)}${beta || off || s.owner ? '' : part(tr('Licences aktivizēšana', 'Licence activation'), more)}${noteLine()}
            <p class="hint">${L().enforced ? tr('Dalībniekiem licence un Google konts nav vajadzīgi.', 'Participants need no licence and no Google account.') : tr('Testa vidē licence pagaidām neko neierobežo.', 'In the test environment the licence does not limit anything yet.')}</p>`;
    }
    const codeForm = (dis, open) => `<details id="licence-code"${open || codeOpen || typed ? ' open' : ''}><summary>${tr('Man ir aktivizācijas kods', 'I have an activation code')}</summary><form novalidate><label for="licence-code-field">${tr('Aktivizācijas kods', 'Activation code')}</label><input id="licence-code-field" name="code" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="RM-XXXX-XXXX-XXXX-XXXX" aria-describedby="licence-code-error"${codeError ? ' aria-invalid="true"' : ''} value="${esc(typed)}"><p class="field-err" id="licence-code-error" role="alert">${esc(codeError)}</p><button class="button"${dis}>${tr('Aktivizēt', 'Activate')}</button></form></details>`;
    // The same signs as the server reads (O is 0, I and L are 1): 16 of them behind RM.
    const signsOf = text => text.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^RM/, '').replace(/O/g, '0').replace(/[IL]/g, '1'), codeLook = text => /^\s*(R|RM|RM-)?\s*$/i.test(text) ? text.trim().toUpperCase() : 'RM-' + (signsOf(text).match(/.{1,4}/g) || []).join('-');
    // The first page of RouteMaster is one of two: «Sign in» with Google's button alone, or «Account and licence» of the account that has signed in.
    function doorInner() {
        const s = L().state(), signedIn = !!L().account(), demo = `<a class="button" href="demo/start.html" id="entry-demo">${tr('Skatīt demonstrāciju', 'See the demo')}</a>`, then = back ? `<p class="muted">${tr('Pēc tam atvērsies ', 'Then opens ') + esc(back)}.</p>` : '';
        if (!signedIn) return `<h1 id="entry-title">${tr('Pieteikties RouteMaster', 'Sign in to RouteMaster')}</h1>
            <p class="muted" id="entry-text">${tr('Izmanto Google kontu, kuram ir licence vai ar kuru sāksi izmēģinājumu.', 'Use the Google account that has the licence or will start the trial.')}</p>${then}
            ${server === 'off' ? `<p class="notice warn">${tr('Pieslēgties tagad nevar. Mēģini pēc brīža.', 'Signing in is not possible now. Try again in a moment.')}</p>` : ''}
            <div class="licence-actions">${server === 'off' ? `<button type="button" class="primary" id="licence-retry">${tr('Mēģināt vēlreiz', 'Try again')}</button>` : '<div id="licence-google"></div>'}${noteLine()}${demo}</div>
            <ul class="licence-facts"><li>${tr('<b>Dalībniekiem</b> konts nav vajadzīgs: atver uzdevuma saiti vai QR.', '<b>Participants</b> need no account: open the task link or QR.')}</li><li>${tr('<b>Dati</b> glabājas šajā pārlūkā, un tos redz tikai tavs konts.', '<b>Data</b> is kept in this browser and only your account sees it.')}</li></ul>`;
        const [title, line] = L().words(s), can = (account ? account.can_try : s.can_try) && s.kind !== 'trial', dis = busy ? ' disabled' : '', length = days || s.trial_days || 30, trial = can && !s.full, open = L().entitled();
        return `<h1 id="entry-title">${tr('Konts un licence', 'Account and licence')}</h1>${then}
            <section class="licence-part"><h2>${tr('Google konts', 'Google account')}</h2><p class="licence-who"><b>${esc(s.email)}</b><button type="button" class="ghost" id="licence-switch"${dis}>${tr('Mainīt kontu', 'Change account')}</button></p>${stranger() ? `<p class="notice">${tr('Šajā pārlūkā pēdējais strādāja cits konts. Tā dati paliks noglabāti un atkal būs redzami, kad tas pieslēgsies.', 'Another account worked last in this browser. Its data stays put aside and is shown again when that account signs in.')}</p>` : ''}</section>
            <section class="licence-part"><h2>${tr('Licence', 'Licence')}</h2><p>${s.kind === 'demo' ? '' : `<b id="licence-state">${esc(title)}</b><br>`}${esc(line)}</p></section>
            <div class="licence-actions">${trial ? `<button type="button" class="primary" id="licence-try"${dis}>${tr(`Sākt izmēģinājumu (${dayCount(length)})`, `Start the trial (${dayCount(length)})`)}</button>` : ''}${open ? `<button type="button"${trial ? '' : ' class="primary"'} id="entry-account"${dis}>${s.full ? tr('Turpināt', 'Continue') : tr('Atvērt savus datus', 'Open your data')}</button>` : ''}${noteLine()}${token ? '' : googleBox()}${s.full ? '' : codeForm(dis, !can && !open)}${open ? '' : demo}</div>`;
    }
    const dayCount = n => n + (n % 10 === 1 && n % 100 !== 11 ? tr(' diena', n === 1 ? ' day' : ' days') : tr(' dienas', ' days'));
    // One leader, one Google account for the licence and for Drive (S04); the permission for Drive is still asked only by Drive.
    const driveOwner = () => typeof routeDrive === 'undefined' ? '' : routeDrive.account().owner || '';
    const differs = (who = L().account()?.who) => !!who && !!driveOwner() && driveOwner() !== who;
    const stranger = () => { const has = L().owner() || L().unnamed(); return !!has && !!L().me() && !L().same(has, L().me()); };
    function paint() { const box = document.querySelector('#licence'); if (!box) return; const active = document.activeElement, at = box.contains(active) && active.id, caret = at && active.selectionStart; box.innerHTML = door ? doorInner() : inner(); button(); const again = at && document.getElementById(at); if (again) { again.focus({ preventScroll: true }); if (caret != null) again.setSelectionRange?.(caret, caret); } }
    // Nothing is loaded or asked until the leader presses the button: the page with Drive sign-in works exactly as without this card.
    async function button() {
        if (!document.querySelector('#licence-google')) return;
        if (server !== 'on') { try { const c = await L().request('config'); home = c.home || home; days = c.trial_days || 0; server = 'on'; } catch { server = 'off'; return paint(); } }
        if (!window.google?.accounts?.id) await new Promise(done => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client?hl=' + tr('lv', 'en'); s.onload = s.onerror = done; document.head.append(s); });
        const box = document.querySelector('#licence-google'); if (!box) return; if (!window.google?.accounts?.id) { const n = document.querySelector('#licence-note'); if (n) n.textContent = errors().google; return; }
        google.accounts.id.initialize({ client_id: ROUTE_GOOGLE_ID, callback: signIn, ux_mode: 'popup', auto_select: false }); google.accounts.id.renderButton(box, { theme: document.documentElement.dataset.theme === 'dark' ? 'filled_black' : 'outline', size: 'large', shape: 'rectangular', text: 'signin_with', logo_alignment: 'center', width: Math.max(200, Math.min(400, box.clientWidth || 300)), locale: tr('lv', 'en') });
    }
    // Google draws its button in its own colours, so a change of light and dark draws it again.
    new MutationObserver(() => button()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    async function act(run) {
        busy = true; note = codeError = ''; paint();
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
    const trial = async () => { account = { ...account, ...await L().request('trial', {}, token) }; typed = ''; codeOpen = false; await certificate(); note = tr('Izmēģinājums sākts.', 'The trial has started.'); };
    const signIn = ({ credential }) => act(async () => { const who = await L().whoIs(L().part(credential.split('.')[1]).sub); const r = await L().request('session', { credential }); token = r.token; account = { ...r, who }; asked = false; await certificate(); if (wantTrial && r.can_try) await trial(); wantTrial = false; if (typed) await activate(); }).then(enter);
    const activate = async () => {
        // What is wrong with the code is said at its field, and the code stays there to be corrected.
        try { await L().request('code', { code: typed }, token); } catch (error) { if (error.message === 'sign-in' || !errors()[error.message]) throw error; codeError = errors()[error.message]; setTimeout(() => document.querySelector('#licence-code-field')?.focus()); return; }
        typed = ''; codeOpen = false; account = { ...account, can_try: false }; await certificate(); note = tr('Kods aktivizēts.', 'The code is activated.');
    };
    document.addEventListener('input', event => { const field = event.target; if (field.id !== 'licence-code-field') return; if (!/^delete/.test(event.inputType || '') && field.selectionStart === field.value.length) field.value = codeLook(field.value); typed = field.value; if (codeError) { codeError = ''; field.removeAttribute('aria-invalid'); document.querySelector('#licence-code-error').textContent = ''; } });
    document.addEventListener('toggle', event => { if (event.target.id === 'licence-code') codeOpen = event.target.open; }, true);
    document.addEventListener('submit', event => { const form = event.target.closest?.('#licence-code form'); if (!form) return; event.preventDefault(); event.stopPropagation(); typed = codeLook(form.code.value); codeOpen = true; const n = signsOf(typed).length;
        if (n !== 16) { codeError = !n ? tr('Ievadi kodu.', 'Enter the code.') : tr(`Aiz RM jābūt 16 zīmēm, ievadītas ${n}.`, `16 characters are needed after RM, entered: ${n}.`); note = ''; paint(); return document.querySelector('#licence-code-field').focus(); }
        codeError = ''; if (token) act(activate).then(enter); else { asked = true; note = tr('Pieslēdzies ar Google kontu, kuram kods jāpiesaista.', 'Sign in with the Google account that the code is for.'); paint(); } }, true); // First and alone: RouteMaster itself answers every other form of this page with «Saved».
    async function out() { typed = codeError = ''; codeOpen = false; if (token) await L().request('out', {}, token).catch(() => { }); token = ''; account = null; L().forget(); window.google?.accounts?.id?.disableAutoSelect?.(); }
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
    const style = document.createElement('style');
    style.textContent = `.workspace-entry #licence{display:grid;gap:16px}.workspace-entry #licence>*,.licence-actions>*{margin:0}.workspace-entry h1{font-size:1.5rem;line-height:1.25}.licence-actions{display:grid;gap:12px}.licence-actions>:is(button,.button){width:100%;min-height:44px;justify-content:center;text-align:center;box-sizing:border-box}.licence-actions>#licence-note:empty,.licence-part+#licence-note:empty{display:none}
.licence-facts{list-style:none;padding:16px 0 0;border-top:1px solid var(--line);display:grid;gap:6px;color:var(--muted);font-size:.875rem;line-height:1.45}.licence-facts b{color:var(--ink)}
.licence-part>:is(h2,h3){margin:0 0 6px;font-size:.8125rem;font-weight:600;line-height:1.4;color:var(--muted)}.licence-part>p{margin:0}.licence-part>.notice{margin:10px 0 0}.licence-who{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 12px;margin-block:-8px!important;overflow-wrap:anywhere}.licence-who button{min-height:44px;padding-inline:0;text-decoration:underline;text-underline-offset:3px}.licence-who button:hover{background:none}.card>#licence #licence-text{margin-top:8px}
.card>#licence{display:grid;gap:18px}.card>#licence>.licence-part+.licence-part{border-top:1px solid var(--line);padding-top:18px}.card>#licence>.licence-part>h3{font-size:1rem;color:var(--ink)}.card>#licence .licence-part :is(.tools,#licence-google){margin:12px 0 0}.card>#licence>p{margin:0}
#licence-code{margin:0}.licence-part #licence-code{margin-top:12px}#licence-code summary{min-height:44px;display:flex;align-items:center;cursor:pointer}#licence-code form{display:grid;gap:8px;max-width:400px;margin:0}#licence-code form>*{margin:0}#licence-code input{width:100%;min-height:44px;box-sizing:border-box;font-variant-numeric:tabular-nums}#licence-code form button{width:100%;min-height:44px;justify-content:center}
.workspace-entry.licence-look{outline:3px solid var(--accent);outline-offset:3px}`;
    document.head.append(style);
    let hooked = false; const hook = () => { if (!hooked && window.routeLicence) { hooked = true; L().onchange(() => { if (!busy) paint(); }); } };
    return { settle, wipeMaps, problem: text => { note = errors()[text] || errors().storage; paint(); }, card: () => { door = false; hook(); setTimeout(button); return `<div id="licence">${inner()}</div>`; }, entry: (then = '') => { door = true; back = then; hook(); setTimeout(button); refresh(); return `<div id="licence">${doorInner()}</div>`; }, notice };
})();
