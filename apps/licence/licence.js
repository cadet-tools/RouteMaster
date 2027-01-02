// The leader's licence on this device (docs/ACCOUNTS-LICENSING.md, sections 5 and 6). Only in a test build that asks for it (ROUTE_LICENCES).
// Every leader tool asks here, in one place, before it MAKES new work or ISSUES it: `routeLicence.may('map.new')`. Everything else never asks:
// opening, receiving, grading, exporting, Drive, backups. The participant pages do not load this file at all.
// This is a fair door, not a lock: the page runs in the leader's own browser. What the server gives out is checked by the server.
window.routeLicence = (() => {
    // Only this device: not in Drive, backups, tasks or links.
    const key = 'route-suite:license:v1', ownerKey = 'route-suite:license:owner', moveKey = 'route-suite:license:move', api = '/licences/v1/', DAY = 864e5;
    // Without internet a certificate works this many days; then the device has to ask the server once (the owner's decision, 2027-01-02).
    const OFFLINE = 5 * 86400;
    const ENFORCE = false /* ROUTE_LICENCE_ENFORCE */;
    // A certificate belongs to one environment (standard S02, S03). Today only test builds have licences; a public build would say `public` here.
    const PLACE = 'test';
    const home = new URL(document.currentScript.dataset.home || './', document.currentScript.src).href;
    const module = location.href.startsWith(home) ? location.href.slice(home.length).match(/^(routemap|routego|routelab-lead)\//)?.[1] : '';
    const json = text => { try { return JSON.parse(text); } catch { return null; } }, read = k => { try { return json(localStorage.getItem(k)); } catch { return null; } };
    const en = () => localStorage.getItem('route-suite:v1:ui-language') === 'en', tr = (lv, english) => en() ? english : lv;
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
    const day = s => { const d = new Date(s * 1000), two = n => String(n).padStart(2, '0'); return [two(d.getDate()), two(d.getMonth() + 1), d.getFullYear()].join(en() ? '/' : '.'); };
    const bytes = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), part = text => JSON.parse(new TextDecoder().decode(bytes(text)));
    const rsa = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const signed = async (certificate, jwk) => { try { const [head, body, signature] = certificate.split('.'); return part(head).kid === jwk.kid && await crypto.subtle.verify(rsa, await crypto.subtle.importKey('jwk', jwk, rsa, false, ['verify']), bytes(signature), new TextEncoder().encode(head + '.' + body)); } catch { return false; } };

    let forged = false;
    const saved = () => { const v = read(key); return v && v.claims && typeof v.certificate === 'string' && v.jwk ? v : null; };
    // A clock that was turned back does not make a licence longer.
    const clock = v => Math.max(Date.now(), (v?.seen || 0) - DAY);
    const check = () => { const v = saved(); if (!v) return; if (Date.now() > (v.seen || 0) + 6e5) try { localStorage.setItem(key, JSON.stringify({ ...v, seen: Date.now() })); } catch { } signed(v.certificate, v.jwk).then(ok => { const now = saved(); if (now?.certificate === v.certificate) { let same = false; try { same = JSON.stringify(part(v.certificate.split('.')[1])) === JSON.stringify(v.claims); } catch { } forged = !(ok && same); if (forged) changed(); } }); };
    const listeners = [], changed = () => listeners.forEach(f => f());

    // kind: licence, trial (everything works); waiting, suspended, revoked, ended, demo (own data only); check (the certificate is too old or not real)
    function state() {
        if (window.ROUTE_DEMO) return { kind: 'sample', full: true, ends: null };
        if (window.ROUTE_BETA && !ROUTE_BETA.ended) return { kind: 'beta', full: true, ends: ROUTE_BETA.ends ? Math.floor(ROUTE_BETA.ends / 1000) : null };
        // The beta term is over: an own licence counts from now on.
        const own = licence(); return window.ROUTE_BETA && !own.full ? { ...own, kind: 'ended', beta: true, ends: null } : own;
    }
    function licence() {
        const v = saved();
        if (!v) return { kind: 'demo', full: false, ends: null };
        const c = v.claims, now = clock(v) / 1000, base = { email: v.email, ends: c.ends ?? null, starts: c.starts ?? null, owner: c.owner === true, trial_days: c.trial_days || 30, offline: Math.min(c.exp, c.iat + OFFLINE), checked: v.checked, can_try: c.can_try === true, beta_access: c.beta };
        if (forged || v.refused || c.env && c.env !== PLACE) return { ...base, kind: 'check', full: false };
        if (!['licence', 'trial'].includes(c.state)) return { ...base, kind: ['ended', 'waiting', 'suspended', 'revoked'].includes(c.state) ? c.state : 'demo', full: false };
        // No extra days: the work stops being new on the day the term says (S14).
        if (c.ends !== null && now >= c.ends) return { ...base, kind: 'ended', full: false };
        if (now >= base.offline) return { ...base, kind: 'check', full: false };
        return { ...base, kind: c.state, full: true };
    }
    // One licence opens the whole family today. A smaller plan would be another list in the same place of the certificate.
    const allows = feature => { const s = state(); return !ENFORCE || s.full && (() => { const list = window.ROUTE_BETA && !ROUTE_BETA.ended ? ['*'] : saved()?.claims.features || ['*']; return list.includes('*') || list.includes(feature); })(); };
    const may = feature => { if (allows(feature)) return true; ask(); return false; };

    // ---- Whose work is on this device. The work belongs to an account: another account in the same browser does not see it and cannot go on with it
    // (card.js puts it aside). Without a licence, a trial or a beta access there was never any own work, so such an account stays at the door.
    const me = () => { if (window.ROUTE_BETA) return { id: ROUTE_BETA.owner || 'beta', who: '' }; const v = saved(); return v && !forged ? { id: v.claims.sub, who: v.who || '' } : null; };
    const ROUTE_BETA_ID = () => window.ROUTE_BETA?.owner || '';
    const same = (a, b) => !!a && !!b && (!!a.id && a.id === b.id || !!a.who && a.who === b.who);
    const owner = () => read(ownerKey);
    // Work from before the accounts goes to the first one that enters, except when its Google Drive says whose it is.
    const unnamed = () => { const drive = read('route-suite:drive:v1')?.owner; return drive ? { id: '', who: drive } : null; };
    const entitled = () => !!window.ROUTE_DEMO || !!me() && state().kind !== 'demo';
    // `here`: the account whose work this page has read.
    let here = null;
    function inside() {
        if (window.ROUTE_DEMO) return true; if (!entitled() || read(moveKey)) return false;
        const now = me(), has = owner() || unnamed(); if (has && !same(has, now) && (owner() || now.who)) return false;
        // A certificate from before the standard names the Google account; it is exchanged first, so that the mark holds the lasting name.
        if (!owner() && (ROUTE_BETA_ID() || saved()?.claims.env)) try { localStorage.setItem(ownerKey, JSON.stringify(now)); } catch { } here ||= owner() || now; return true;
    }

    async function request(path, body, token = '') {
        let r, out; try { r = await fetch(api + path, { method: body ? 'POST' : 'GET', cache: 'no-store', headers: { ...(token && { authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15000) }); out = await r.json(); } catch { throw Error('offline'); }
        if (!r.ok) throw Error(out.error || 'server');
        return out;
    }
    // Only a certificate that the licence server signed for RouteMaster is kept.
    async function keep(certificate, email, who, name = saved()?.email === email ? saved().name : '') {
        const { kid } = part(certificate.split('.')[0]), jwk = (await request('keys')).keys.find(k => k.kid === kid);
        if (!jwk || !await signed(certificate, jwk)) throw Error('server');
        const claims = part(certificate.split('.')[1]); if (claims.aud !== 'routemaster' || claims.env !== PLACE) throw Error('server');
        forged = false; localStorage.setItem(key, JSON.stringify({ certificate, claims, jwk, email, who, name: String(name || '').slice(0, 80), checked: Date.now(), seen: Date.now() })); changed();
    }
    // Once a day the kept certificate is exchanged for a new one without a question; a server fault never means «no licence».
    // Asked at once when a licence has just begun, or when the certificate is from before the standard V1.1 (it names the Google account and no environment).
    async function renew(now = false) {
        const v = saved(); if (!v) return; const c = v.claims, due = Date.now() - v.checked >= DAY || !c.env || c.state === 'waiting' && c.starts && Date.now() >= c.starts * 1000; if (!now && (!navigator.onLine || !due)) return;
        try { await keep((await request('renew', { certificate: v.certificate })).certificate, v.email, v.who || (c.env ? undefined : await whoIs(c.sub))); }
        // The server says that this certificate is not its own or is too old: sign in once more. Nothing else is touched.
        catch (error) { if (error.message === 'sign-in' && saved()?.certificate === v.certificate) { localStorage.setItem(key, JSON.stringify({ ...v, refused: true })); changed(); } if (now) throw error; }
    }
    // The Google account of the licence, in the same form as Drive keeps its own (sync.js): one leader, one account (S04).
    const whoIs = async sub => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sub)))));
    const account = () => { const v = saved(); return v && !forged ? { email: v.email, who: v.who || '', name: v.name || '' } : null; };
    const forget = () => { localStorage.removeItem(key); localStorage.removeItem('route-suite:license:ticket'); forged = false; changed(); };

    // The permission that the short code server asks for before it gives out NEW work (an inbox or a task code). Kept for some days, so a fault of the
    // licence server does not stop a lesson; without one the QR code and the full link still work.
    const passKey = 'route-suite:license:ticket';
    let asking = null;
    async function permit() {
        const s = state(); if (!s.full) localStorage.removeItem(passKey); if (!ENFORCE || !s.full || window.ROUTE_DEMO) return null; if (s.kind === 'beta') return ROUTE_BETA.ticket || null;
        const v = saved(), holder = v?.claims.sub, have = read(passKey), good = have?.owner === holder && have.ends * 1000 > Date.now() + 6e4; if (good && Date.now() - have.at < DAY) return have.ticket;
        try { const made = await (asking ||= request('ticket', { certificate: v.certificate }).finally(() => { asking = null; })); localStorage.setItem(passKey, JSON.stringify({ ...made, owner: holder, at: Date.now() })); return made.ticket; }
        catch (error) { if (['no-licence', 'sign-in'].includes(error.message)) { localStorage.removeItem(passKey); return null; } return good ? have.ticket : null; }
    }

    // Short words for every state; the settings page and the question use the same ones.
    function words(s = state()) {
        if (s.kind === 'beta') return [tr('Beta testētājs', 'Beta tester'), tr('Visas funkcijas tavos moduļos', 'All functions in your modules') + (s.ends ? tr(' līdz ', ' until ') + day(s.ends) : '') + '.'];
        if (s.kind === 'check') return [tr('Licence jāpārbauda', 'Licence check needed'), tr('Bez interneta var strādāt 5 dienas. Pieslēdzies internetam un pārbaudi licenci; līdz tam jaunu darbu izveidot un izdot nevar.', 'You can work without internet for 5 days. Connect to the internet and check the licence; until then new work cannot be made or issued.')];
        if (s.kind === 'licence') return s.owner ? [tr('Īpašnieks', 'Owner'), tr('Pilna piekļuve bez licences.', 'Full access without a licence.')] : [tr('Licence', 'Licence'), s.ends === null ? tr('Beztermiņa.', 'No end.') : tr('Derīga līdz ', 'Valid until ') + day(s.ends) + '.'];
        if (s.kind === 'trial') return [tr('Izmēģinājums', 'Trial'), tr('Visas funkcijas līdz ', 'All functions until ') + day(s.ends) + '.'];
        const rest = tr('Tavi dati, eksports, sinhronizācija un jau izdotie uzdevumi paliek pieejami. Jaunu darbu izveidot un izdot nevar.', 'Your data, export, sync and work already issued stay available. New work cannot be made or issued.');
        if (s.kind === 'waiting') return [tr('Licence vēl nav sākusies', 'The licence has not started yet'), (s.starts ? tr('Tā sāksies ', 'It starts on ') + day(s.starts) + '. ' : '') + rest];
        if (s.kind === 'suspended') return [tr('Licence apturēta', 'Licence paused'), tr('Sazinies ar licences devēju. ', 'Contact the one who gave the licence. ') + rest];
        if (s.kind === 'revoked') return [tr('Licence atsaukta', 'Licence revoked'), rest];
        if (s.kind === 'ended') return [s.beta ? tr('Beta piekļuve beigusies', 'Beta access ended') : tr('Licence beigusies', 'Licence ended'), s.beta && window.ROUTE_BETA?.export_until ? tr('Savus datus vari eksportēt līdz ', 'You can export your data until ') + day(Math.floor(ROUTE_BETA.export_until / 1000)) + tr('. Jaunu darbu izveidot un izdot nevar.', '. New work cannot be made or issued.') : rest];
        return [s.email ? tr('Nav licences', 'No licence') : tr('Nav pieslēgts', 'Not signed in'), s.email ? tr('Šim kontam vēl nav izmēģinājuma vai licences.', 'This account has no trial or licence yet.') : tr('Pieslēdzies ar Google, lai sāktu izmēģinājumu vai redzētu savu licenci.', 'Sign in with Google to start the trial or see your licence.')];
    }
    const link = (path, text, primary) => `<a class="button btn${primary ? ' primary' : ''}" href="${esc(new URL(path, home))}">${text}</a>`;
    // The question before new work. Nothing that is already open is lost: the page stays as it is.
    function ask() {
        document.querySelector('dialog.route-licence')?.remove();
        const s = state(), [title, line] = words(s), box = document.createElement('dialog'); box.className = 'route-licence'; box.setAttribute('aria-labelledby', 'route-licence-title');
        const trial = s.kind === 'demo' || s.can_try;
        box.innerHTML = `<h2 id="route-licence-title">${s.kind === 'demo' ? tr('Savam darbam vajag izmēģinājumu vai licenci', 'Your own work needs a trial or a licence') : esc(title)}</h2><p>${esc(line)}</p>${s.kind === 'demo' ? `<p>${tr('Izmēģinājums ir bez maksas un ar visām funkcijām. Saņemt darbus, vērtēt un eksportēt var arī bez tā.', 'The trial is free and has every function. Receiving work, grading and exporting work without it too.')}</p>` : ''}<p role="status"></p>
            <div class="row tools">${s.kind === 'check' ? `<button type="button" class="btn primary" data-check>${tr('Pārbaudīt tagad', 'Check now')}</button>` : ''}${link('#account', trial ? tr('Sākt izmēģinājumu', 'Start the trial') : tr('Atvērt licenci', 'Open the licence'), s.kind !== 'check')}${s.kind === 'demo' ? link('demo/start.html', tr('Skatīt demonstrāciju', 'See the demo')) : ''}<button type="button" class="btn" data-close>${tr('Aizvērt', 'Close')}</button></div>`;
        box.querySelector('[data-close]').onclick = () => box.close(); box.onclose = () => box.remove();
        const now = box.querySelector('[data-check]'); if (now) now.onclick = async () => { now.disabled = true; try { await renew(true); box.close(); } catch (error) { box.querySelector('[role=status]').textContent = error.message === 'sign-in' ? tr('Pieslēdzies vēlreiz sadaļā «Mans konts».', 'Sign in again in “My account”.') : tr('Licenču serveris neatbild. Mēģini vēlāk.', 'The licence server does not answer. Try later.'); now.disabled = false; } };
        document.body.append(box); box.showModal();
    }
    // A small sign beside the logo: who works here. Pointing at it, the keyboard or a tap shows its name and what it means. An ordinary licence has no sign.
    const signs = {
        beta: '<path d="M9 3h6M10 3v6.5L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9.500V3M7.5 15h9"/>',
        trial: '<path d="M6 3h12M6 21h12M7 3v3.500c0 2.5 5 4 5 5.500s-5 3-5 5.500V21M17 3v3.500c0 2.5-5 4-5 5.500s5 3 5 5.500V21"/>',
        owner: '<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
        demo: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
        check: '<path d="M12 4 2.8 20h18.400zM12 10v4.500M12 17.300v.2"/>',
        off: '<path d="M5.5 11h13v9.500h-13zM8.5 11V7.500a3.5 3.5 0 0 1 7 0V11"/>'
    };
    const signOf = s => s.owner && s.full ? 'owner' : s.kind === 'licence' ? '' : s.kind === 'sample' ? 'demo' : ['ended', 'suspended', 'revoked', 'waiting'].includes(s.kind) ? 'off' : s.kind;
    function sign() {
        const brand = document.querySelector('.top .brand'), s = state(), name = signOf(s); let box = document.querySelector('.route-sign');
        if (!brand || !name || document.body.classList.contains('choosing-workspace')) { box?.remove(); return; } // The first page says it all itself.
        if (!box) {
            box = document.createElement('div'); box.innerHTML = '<button type="button" aria-expanded="false"></button><div role="status" hidden></div>';
            const [button, note] = box.children; let held = false;
            const show = on => {
                if (on) {
                    const now = state(), sample = now.kind === 'sample', [title, line] = sample ? [tr('Demonstrācija', 'Demo'), tr('Izdomāti dati. Tavs īstais darbs te netiek lasīts vai mainīts.', 'Made-up data. Your real work is neither read nor changed here.')] : words(now);
                    const left = now.kind === 'trial' && now.ends ? Math.max(1, Math.ceil((now.ends - Date.now() / 1000) / 86400)) : 0;
                    note.innerHTML = `<b>${esc(title)}</b><p>${esc(line)}</p>${left ? `<p>${left === 1 ? tr('Atlikusi 1 diena.', '1 day left.') : tr('Atlikušas dienas: ', 'Days left: ') + left + '.'}</p>` : ''}${sample ? '' : link(now.email || now.kind === 'beta' ? '#account/licence' : '#account', now.email || now.kind === 'beta' ? tr('Skatīt licenci', 'See the licence') : tr('Pieslēgties', 'Sign in'))}`;
                    const at = button.getBoundingClientRect(), width = Math.min(280, innerWidth - 16); note.style.cssText = `top:${at.bottom + 6}px;left:${Math.max(8, Math.min(at.left - 8, innerWidth - width - 8))}px;width:${width}px`;
                } else held = false;
                note.hidden = !on; button.setAttribute('aria-expanded', String(on));
            };
            let leaving = 0; // Between the sign and its note there is a small gap: the pointer may cross it.
            box.onpointerenter = event => { clearTimeout(leaving); if (event.pointerType === 'mouse' && note.hidden) show(true); }; box.onpointerleave = event => { if (event.pointerType === 'mouse' && !held) leaving = setTimeout(() => show(false), 300); };
            button.onclick = () => { const on = !held; show(on); held = on; };
            note.onclick = event => { if (event.target.closest('a')) show(false); };
            document.addEventListener('pointerdown', event => { if (!box.contains(event.target)) show(false); });
            addEventListener('scroll', event => { if (!note.hidden && !note.contains(event.target)) show(false); }, { capture: true, passive: true }); // The note is fixed to where the sign was.
            box.addEventListener('focusout', event => { if (event.relatedTarget && !box.contains(event.relatedTarget)) show(false); });
            document.addEventListener('keydown', event => { if (event.key === 'Escape' && !note.hidden) { show(false); button.focus(); } });
        }
        if (box.previousElementSibling !== brand) brand.after(box);
        // The modules have no free place in a phone header, so there the sign sits on the corner of the logo.
        const small = innerWidth <= 480 && (!document.body.classList.contains('route-master') || innerWidth <= 360 || !document.querySelector('#master-back')?.hidden), look = 'route-sign ' + name + (small ? ' small' : ''); if (box.className !== look) box.className = look;
        if (small) { const logo = (brand.querySelector('svg,img') || brand).getBoundingClientRect(), top = brand.closest('.top').getBoundingClientRect(), left = Math.round(logo.right - top.left - 11) + 'px', down = Math.round(logo.bottom - top.top - 12) + 'px'; if (box.style.left !== left) box.style.left = left; if (box.style.top !== down) box.style.top = down; }
        const button = box.firstChild, text = (s.kind === 'sample' ? tr('Demonstrācija', 'Demo') : words(s)[0]) + '. ' + tr('Ko tas nozīmē', 'What it means');
        if (button.dataset.sign !== name) { button.dataset.sign = name; button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${signs[name]}</svg>`; }
        if (button.getAttribute('aria-label') !== text) button.setAttribute('aria-label', text);
    }
    // ---- The account menu in the header of every leader tool: who works here, the licence, the way to «Mans konts», another account, signing out.
    // Participants never see it: without an account on this device nothing is added.
    const icon = { user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.500-6 8-6s8 2 8 6"/>', licence: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.500h6V4M9 11h6M9 15h6"/>', tools: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', change: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>', out: '<path d="M10 4H5v16h5M10 12h11l-4-4M21 12l-4 4"/>' };
    const draw = name => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round">${icon[name]}</svg>`;
    const initials = text => (/@/.test(text) ? [text] : text.trim().split(/\s+/).slice(0, 2)).map(word => [...word.replace(/[^\p{L}\p{N}]/gu, '')][0] || '').join('').toLocaleUpperCase('lv');
    const person = () => { const v = saved(); return { email: v?.email || '', name: v?.name || (window.ROUTE_BETA && !v ? tr('Beta testētājs', 'Beta tester') : '') }; };
    const avatar = () => { const p = person(); return initials(p.name || p.email || 'R'); };
    function status() {
        const s = state(), left = s.full && s.ends ? Math.max(1, Math.ceil((s.ends - Date.now() / 1000) / 86400)) : 0, [title] = words(s);
        return [s.kind === 'licence' && !s.owner ? tr('Aktīva licence', 'Active licence') : title, left ? (left % 10 === 1 && left % 100 !== 11 ? tr(`atlikusi ${left} diena`, left === 1 ? '1 day left' : left + ' days left') : tr(`atlikušas ${left} dienas`, left + ' days left')) : s.full ? tr('beztermiņa', 'no end') : ''].filter(Boolean);
    }
    const tone = (s = state()) => s.full ? 'ok' : ['waiting', 'check'].includes(s.kind) ? 'near' : s.kind === 'demo' ? '' : 'bad';
    const ownMenu = () => !window.ROUTE_DEMO && !!me() && !document.body.classList.contains('choosing-workspace');
    let opened = null; const closeMenu = back => { if (!opened) return; const { pop, button } = opened; opened = null; pop.remove(); button.setAttribute('aria-expanded', 'false'); if (back) button.focus(); };
    function openMenu(button) {
        const pop = document.createElement('div'), p = person(), beta = !!window.ROUTE_BETA && !saved(), cards = button.matches('[data-v="prefs"]'), item = (href, name, text) => `<a href="${esc(new URL(href, home))}">${draw(name)}${text}</a>`;
        pop.className = 'route-account'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', tr('Konta izvēlne', 'Account menu'));
        pop.innerHTML = `<div class="route-account-who"><span class="route-avatar" aria-hidden="true">${esc(avatar())}</span><div><b>${esc(p.name || p.email)}</b>${p.name && p.email ? `<small>${esc(p.email)}</small>` : ''}</div></div>
            <p class="route-state ${tone()}">${status().map(esc).join(' · ')}</p>
            ${item('#account', 'user', tr('Mans konts', 'My account'))}${item('#account/licence', 'licence', tr('Mana licence', 'My licence'))}${cards ? `<button type="button" data-account="prefs">${draw('tools')}${tr('Rīka iestatījumi', 'Tool settings')}</button>` : ''}
            ${beta ? '' : `<hr><button type="button" data-account="switch">${draw('change')}${tr('Mainīt kontu', 'Change account')}</button><button type="button" data-account="out">${draw('out')}${tr('Izrakstīties', 'Sign out')}</button>`}`;
        document.body.append(pop); button.setAttribute('aria-expanded', 'true'); opened = { pop, button };
        const at = button.getBoundingClientRect(); pop.style.top = at.bottom + 8 + 'px'; pop.style.right = Math.max(8, innerWidth - at.right) + 'px'; pop.style.maxHeight = innerHeight - at.bottom - 16 + 'px';
        pop.onclick = event => {
            const act = event.target.closest('[data-account]')?.dataset.account; if (event.target.closest('a')) return closeMenu(); if (!act) return; closeMenu();
            if (act === 'prefs') { plain = true; button.click(); plain = false; return; }
            // Only RouteMaster itself signs out: it also leaves Drive and ends the session at the server.
            sessionStorage.setItem('route-suite:account-do', act); if (document.body.classList.contains('route-master')) document.dispatchEvent(new Event('route-account-do')); else location.href = new URL('#account', home);
        };
        pop.querySelector('a').focus({ focusVisible: false });
    }
    let plain = false;
    document.addEventListener('click', event => {
        const button = event.target.closest?.('.profbtn, .route-me'); if (button && ownMenu() && !plain) { event.preventDefault(); event.stopImmediatePropagation(); return opened ? closeMenu() : openMenu(button); }
        if (opened && !opened.pop.contains(event.target)) closeMenu();
    }, true);
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && opened) { event.stopPropagation(); closeMenu(true); } }, true);
    addEventListener('hashchange', () => closeMenu()); addEventListener('resize', () => closeMenu());
    function face() {
        const top = document.querySelector('header.top, .top'), on = ownMenu(); let button = document.querySelector('.top .profbtn');
        if (!on) { document.querySelector('.route-me')?.remove(); document.documentElement.classList.remove('route-accounts'); return; }
        if (!document.documentElement.classList.contains('route-accounts')) document.documentElement.classList.add('route-accounts');
        // RouteMap, RouteGo and RouteLab have no place for the leader in their header, so the menu adds its own.
        if (!button && top && module) { button = document.querySelector('.route-me'); if (!button || button.parentElement !== top) { button?.remove(); button = document.createElement('button'); button.type = 'button'; button.className = 'route-me'; button.innerHTML = '<span class="av"></span>'; top.append(button); } else if (top.lastElementChild !== button) top.append(button); }
        if (!button) return; const av = button.querySelector('.av'), text = avatar(), p = person(), label = tr('Konta izvēlne', 'Account menu') + (p.email ? ' · ' + p.email : ''), set = (name, value) => { if (button.getAttribute(name) !== value) button.setAttribute(name, value); };
        if (av && !av.querySelector('img') && av.textContent !== text) { av.textContent = text; av.classList.remove('empty'); }
        set('aria-label', label); set('aria-haspopup', 'dialog'); if (button.hasAttribute('data-tooltip')) set('data-tooltip', label); if (!button.hasAttribute('aria-expanded')) set('aria-expanded', 'false');
    }
    const style = document.createElement('style');
    style.textContent = '.route-accounts .profile-workspace{display:none}.route-me{all:unset;box-sizing:border-box;flex:none;width:44px;height:44px;display:grid;place-items:center;border-radius:50%;cursor:pointer}.route-me .av,.route-avatar{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--accent,#2e6b45);color:var(--accent-ink,#fff);font-size:.875rem;font-weight:700;line-height:1}@media(max-width:374px){.top:has(>.route-me) .brand b{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}@media(max-width:480px){.route-me{width:34px}.route-me .av{width:32px;height:32px}}.route-me:focus-visible{outline:3px solid var(--accent,#2e6b45);outline-offset:2px}.route-account{position:fixed;z-index:10001;box-sizing:border-box;width:min(300px,calc(100vw - 16px));overflow:auto;padding:12px;border:1px solid var(--line,#8886);border-radius:14px;background:var(--card,var(--panel,var(--surface,Canvas)));color:var(--ink,var(--text,CanvasText));box-shadow:0 10px 32px #0005;font-size:1rem;line-height:1.4;text-align:left}.route-account-who{display:flex;align-items:center;gap:12px;padding:4px 8px}.route-account-who div{min-width:0;overflow-wrap:anywhere}.route-account-who .route-avatar{flex:none}.route-account small{display:block;color:var(--muted,inherit);font-size:.875rem}.route-account .route-state{margin:8px}.route-account>:is(a,button){all:unset;box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;min-height:44px;padding:0 8px;border-radius:8px;cursor:pointer;color:inherit;font-weight:600}.route-account>:is(a,button):hover{background:color-mix(in srgb,currentColor 9%,transparent)}.route-account>:is(a,button):focus-visible{outline:3px solid var(--accent,#2e6b45);outline-offset:-3px}.route-account hr{margin:6px 0;border:0;border-top:1px solid var(--line,#8886)}.route-state{display:inline-flex;align-items:center;width:fit-content;box-sizing:border-box;padding:4px 12px;border-radius:999px;border:1px solid var(--line,#8886);font-size:.875rem;font-weight:600}.route-state.ok::before{content:"";width:5px;height:10px;margin:-3px 9px 0 3px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg)}.route-state.ok{background:#e1eee4;color:#1f5635;border-color:#a9cdb5}.route-state.near{background:#faefd6;color:#7a4b00;border-color:#e4c57f}.route-state.bad{background:#fbe8e5;color:#9b1c1c;border-color:#eeb4ad}[data-theme=dark] .route-state.ok{background:#1c3327;color:#7bd69a;border-color:#2f6b48}[data-theme=dark] .route-state.near{background:#3a2f17;color:#f0c36e;border-color:#6d5623}[data-theme=dark] .route-state.bad{background:#3a201d;color:#ff8d82;border-color:#7a3a33}#licence-google{color-scheme:light;min-height:44px;max-width:400px}dialog.route-licence{max-width:min(30rem,calc(100vw - 2rem));box-sizing:border-box;margin:auto;padding:1.25rem;border:1px solid var(--line,#8886);border-radius:12px;background:var(--card,var(--panel,var(--surface,Canvas)));color:var(--ink,var(--text,CanvasText))}dialog.route-licence::backdrop{background:#0008}dialog.route-licence h2{margin:0 0 .5rem;font-size:1.15rem}dialog.route-licence p{margin:.5rem 0}dialog.route-licence .row{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:1rem}dialog.route-licence .primary{background:var(--accent,#2e6b45);border-color:transparent;color:var(--accent-ink,#fff)}dialog.route-licence [role=status]:empty{display:none}.route-sign{flex:none;display:flex;align-items:center}.route-sign>button{all:unset;box-sizing:border-box;position:relative;display:grid;place-items:center;width:26px;height:26px;border:1px solid transparent;border-radius:50%;cursor:pointer}.route-sign>button::after{content:"";position:absolute;inset:-9px -5px}.route-sign>button:focus-visible{outline:3px solid var(--accent,#2e6b45);outline-offset:2px}.route-sign.small{position:absolute;z-index:1}.route-sign.small>button{width:18px;height:18px;box-shadow:0 0 0 2px var(--card,var(--panel,var(--surface,Canvas)))}.route-sign.small>button::after{inset:-5px -7px -9px -3px}.route-sign.small svg{width:11px;height:11px;stroke-width:2.4}.route-sign.demo.small>button{background:var(--card,var(--panel,var(--surface,Canvas)))}.route-sign svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.route-sign.beta>button{background:#9a3412;color:#fff}.route-sign.owner>button{background:#1e3a8a;color:#fff}.route-sign.trial>button{background:#fbeccb;color:#7a4b00;border-color:#e4c57f}.route-sign.demo>button{color:var(--muted,inherit);border-color:currentColor}.route-sign:is(.off,.check)>button{background:#fbe3e0;color:#9b1c1c;border-color:#eeb4ad}.route-sign>div{position:fixed;z-index:10000;box-sizing:border-box;padding:.75rem .9rem;border:1px solid var(--line,#8886);border-radius:10px;background:var(--card,var(--panel,var(--surface,Canvas)));color:var(--ink,var(--text,CanvasText));box-shadow:0 6px 24px #0004;font-size:.9rem;line-height:1.4;text-align:left}.route-sign>div::before{content:"";position:absolute;inset:-8px 0 auto;height:8px}.route-sign>div[hidden]{display:none}.route-sign p{margin:.3rem 0 0}.route-sign .btn{margin-top:.6rem}@media print{.route-sign{display:none}}#licence-code{margin-top:.75rem}#licence-code summary{min-height:44px;display:flex;align-items:center;cursor:pointer;text-decoration:underline;text-underline-offset:3px}#licence-code form{align-items:end}#licence-code label{margin:0;flex:1 1 16rem;max-width:24rem}.licence-list{display:grid;gap:.25rem;margin:0}.licence-list>div{display:flex;flex-wrap:wrap;gap:0 .75rem}.licence-list dt{color:var(--muted,inherit);min-width:9rem}.licence-list dd{margin:0;overflow-wrap:anywhere}';
    document.head.append(style);
    // A module may draw its whole header again, so the sign looks after itself, at most a few times a second.
    const signLater = () => { let soon = 0; const later = () => { soon ||= setTimeout(() => { soon = 0; sign(); face(); }, 120); }; sign(); face(); new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['lang'] }); listeners.push(sign, face, () => closeMenu()); addEventListener('resize', later); setInterval(sign, 6e4); };
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', signLater); else signLater();
    if (!window.ROUTE_DEMO) { check(); setTimeout(() => renew().then(permit), 3000); setInterval(() => { check(); renew(); }, 36e5); }
    // The leader modules open only for somebody who may be inside; RouteCards and RouteCheck ask through sync.js, because participants use some of their pages.
    const guard = () => { if (!module || inside()) return; document.documentElement.style.visibility = 'hidden'; const to = new URL(home); to.searchParams.set('return', location.href.slice(home.length)); to.hash = '#account'; location.replace(to); };
    guard(); listeners.push(guard);
    // Another tab signed out or another account came in: what is open here must not write into the work of somebody else.
    addEventListener('storage', event => {
        if (![key, ownerKey, moveKey].includes(event.key)) return; const was = here; if (event.key === key) { forged = false; check(); changed(); }
        if (!was || inside() && same(owner(), was)) return; Storage.prototype.setItem = () => { }; location.reload();
    });
    addEventListener('online', () => { if (state().kind === 'check') renew(); });
    return { state, status, tone, avatar, person, allows, may, words, request, keep, renew, permit, forget, account, whoIs, part, day, esc, tr, enforced: ENFORCE, me, same, owner, unnamed, entitled, inside, ownerKey, moveKey, onchange: f => listeners.push(f) };
})();
