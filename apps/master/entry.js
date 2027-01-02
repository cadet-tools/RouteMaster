'use strict';

const fragment = location.hash;
if (/^#(?:task=|result=|unlock=|receipt=|scan-task$|student$)/.test(fragment)) {
    location.replace('routewrite/' + fragment);
} else if (/^#submit=/.test(fragment)) {
    location.replace('routecheck/' + fragment);
} else if (/^#share=/.test(fragment)) {
    location.replace('routecards/' + fragment);
} else {
    startMaster();
}

function startMaster() {
    const main = document.querySelector('#main');
    const status = document.querySelector('#status');
    const language = document.querySelector('#language');
    let activeContext = null;
    let activeTask = null;
    let en = (localStorage.getItem('route-suite:v1:ui-language') || routeSuite.read('language')) === 'en';
    let data = routeSuite.read('master') || { activities: [], groups: [], people: [], final: {} };
    const t = (lv, english) => en ? english : lv;
    const escape = value => String(value ?? '').replace(/[&<>"']/g, symbol => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[symbol]));
    const actions = (path, label) => `<a class="button" href="${escape(path)}">${escape(label)}</a>`;
    const field = (name, label) => `<label>${label}<input required maxlength="120" name="${name}"></label>`;
    const saveButton = () => `<button class="primary" type="submit">${t('Saglabāt', 'Save')}</button>`;
    const heading = (title, body = '') => `<h1>${escape(title)}</h1>${body ? `<p class="muted">${escape(body)}</p>` : ''}`;
    const section = (title, content, focus = '') => `<section class="card"${focus ? ` data-focus="${escape(focus)}"` : ''}><h2>${escape(title)}</h2>${content}</section>`;
    // V5.12.9: after an action, bring the next step into view (its top under the fixed header), without a pulse.
    const goFocus = (hash, target) => {
        try { sessionStorage.setItem('route-suite:focus', JSON.stringify({id:'nav', target, href:new URL(hash || location.hash, location.href).href, at:Date.now(), quiet:true})); } catch { }
        if (hash && hash !== location.hash) location.hash = hash; else window.routeFocus?.apply();
    };
    // Items may be HTML strings or {html, search, f:{key:value}} for the shared list filter (V5.8.0).
    const list = (items, empty, id = '') => items.length ? `<ul class="rows"${id ? ` id="${id}"` : ''}>${items.map(value => typeof value === 'string' ? '<li>' + value + '</li>'
        : `<li data-search="${escape(value.search)}"${Object.entries(value.f || {}).map(([k, x]) => ` data-f-${k}="${escape(x)}"`).join('')}>${value.html}</li>`).join('')}${id ? `<li class="filter-empty muted" hidden>${t('Nekas neatbilst meklēšanai vai filtram.','Nothing matches the search or filter.')}</li>` : ''}</ul>` : `<p class="muted">${escape(empty)}</p>`;
    // Shared search bar: words may be parts of words and are found anywhere, without diacritics.
    const filterBar = (target, count, placeholder, selects = []) => count < 4 ? '' : `<div class="list-filter"><label class="lf-q">${t('Meklēt','Search')}<input type="search" data-filter="#${target}" placeholder="${escape(placeholder)}" autocomplete="off"></label>${selects.filter(x => x.options).map(x =>
        `<label>${x.label}<select data-filter="#${target}" data-filter-key="${x.key}"><option value="">${x.first}</option>${x.options}</select></label>`).join('')}<span class="lf-count muted"><b data-filter-count="#${target}">${count}</b> ${t('rādīti','shown')}</span></div>`;
    const optionsOf = items => items.map(item => `<option value="${escape(item.id)}">${escape(item.name)}</option>`).join('');
    const groupName = id => data.groups.find(group => group.id === id)?.name || '';
    const activityPath = (id, group) => '#activities/' + id + (group ? '/' + group : '');
    const keyOf = (activity, group, task) => routeSuite.suffix({ activity, group }) + ':' + task;
    // V5.9.5: results of the assignment are always shown; a newer review revision only marks them for refresh.
    const ownDelivery = (assignment, delivery) => !!delivery && delivery.task === assignment?.task;
    const currentDelivery = (assignment, delivery) => !!delivery && delivery.task === assignment?.task &&
        (!assignment.reviewRevision || delivery.reviewRevision === assignment.reviewRevision);
    const selections = (items, selected = '') => items.map(item =>
        `<option value="${item.id}" ${item.id === selected ? 'selected' : ''}>${escape(item.name)}</option>`
    ).join('');

    function toolCards(includeMaster = false, counts = {}) {
        return '<div class="master-tools">' + routeFamily.tools.slice(includeMaster ? 0 : 1).map(([name, path, icon, lv, english]) => {
            const contents = routeFamily.brandIcon(name) + `<div><strong>${name}</strong><small class="entry-attribution">${name === 'RouteMaster' ? t('Route pārvaldības centrs', 'Route suite management') : t('Darbina RouteMaster', 'Powered by RouteMaster')}</small><p>${name === 'RouteMaster' ? t('Pārvalda aktivitātes, grupas un rezultātus', 'Manage activities, groups and results') : t(lv, english)}</p>` +
                (counts[name] ? `<span class="chip">${escape(counts[name])}</span>` : '') +
                (path === null ? `<span class="tool-status">${t('Izstrādē', 'In development')}</span>` : '') + '</div>';
            const origin = location.hash === '#tools' ? 'tools' : 'overview';
            const url = name === 'RouteMaster' ? '#overview' : ['RouteCards','RouteCheck'].includes(name) ? path + '?return=' + origin : path;
            return path === null ? `<div class="master-tool is-pending" aria-disabled="true">${contents}</div>` : `<a class="master-tool" href="${url}">${contents}</a>`;
        }).join('') + '</div>';
    }

    // One read model for the dashboard, activities, groups and participants: Master assignments joined with
    // delivered results and the RouteCards records (grading scale, incidents, permissions).
    // Archived activities (V5.8.0) are hidden from every working list and from results until restored.
    const liveActivities = () => data.activities.filter(activity => !activity.archived);
    function workUntrusted(work, activity) {
        return (activity?.remote === true || !!work.detail?.remote) && work.detail?.trust?.state !== 'verified';
    }
    function model() {
        let ws = null;
        try { ws = JSON.parse(localStorage.getItem('routemaster:routecards:v1:v4:workspace') || 'null'); } catch { }
        const records = ws?.tasks && typeof ws.tasks === 'object' ? ws.tasks : {};
        const level = (pct, card) => { const l = card?.cfg?.levels || {ap:80,da:50}; return pct >= +l.ap ? 'AP' : pct >= +l.da ? 'DA' : 'NA'; };
        const rows = liveActivities().flatMap(activity => activity.groups.flatMap(group => routeSuite.assignments({activity:activity.id,group}).map(assignment => {
            // Shared data layer: the same results every other view counts.
            const suffix = keyOf(activity.id, group, assignment.task), shared = routeData.delivery(activity.id, group, assignment.task);
            const card = records[assignment.task] || null;
            const results = shared.results, delivery = shared.raw;
            const pending = results.filter(r => workUntrusted(r, activity) || (activity.finalApproval !== false && !data.final[[suffix, r.id, r.revision].join(':')])).length;
            const incidents = routeSuite.read('incidents:' + suffix)?.count || 0;
            const avg = results.length ? Math.round(results.reduce((n, r) => n + (+r.percent || 0), 0) / results.length) : null;
            const live = !assignment.inactive && /^#task=[\w-]+$/.test(assignment.learner || '');
            return {activity, group, assignment, suffix, card, results, pending, incidents, avg, live, stale: shared.exists && !shared.current,
                levels: results.map(r => level(+r.percent || 0, card))};
        })));
        const works = rows.flatMap(row => row.results.map((work, index) => ({...work, row, level: row.levels[index]})));
        // V5.11.2: a retake (pārkārtojums) is a session of its card, not another card — same count as RouteCards «Visi uzdevumi».
        const cards = Object.values(records).filter(r => r && !r.cardId && !r.retake);
        const loose = Object.values(records).filter(r => r && !r.routeContext && !r.routeDetached && !(r.cardTemplate && !r.published) && ((Array.isArray(r.subs) && r.subs.length) || r.published));
        // Correction requests that still wait for the instructor: no permission given and the request has not expired.
        const requests = Object.values(records).filter(r => !data.activities.find(a => a.id === r?.routeContext?.activity)?.archived).flatMap(r => (Array.isArray(r?.permissions) ? r.permissions : []).filter(p => p?.incidentId && !p.issuedAt && p.until > Date.now()).map(p => ({...p, record:r})));
        return {rows, works, cards, loose, requests, records};
    }
    // Opens one participant's work in the RouteCheck detailed review (same table as RouteCheck “Rezultāti”).
    const workHref = (activity, group, task, id, origin = 'results') => toolPath('routecheck', activity, group, task, origin) + '&view=review&work=' + encodeURIComponent(id);
    // V5.11.6: the participant ID (made in RouteWrite) is shown next to the name; the summary the server gave a remote participant too.
    // V5.11.7: every work and participant shows how it was done — in person or remotely.
    const modeChip = remote => ` <span class="chip mode-chip${remote ? ' remote-chip' : ''}">${remote ? t('Attālināti','Remote') : t('Klātienē','In person')}</span>`;
    // Work done on a simulated training grid is marked wherever its name is shown.
    const pidChip = w => (/^[A-Z2-9]{5}$/.test(w?.detail?.pid || '') ? ` <span class="chip pid-chip" title="${t('Dalībnieka ID','Participant ID')}">ID ${w.detail.pid}</span>` : '') + routeSuite.simChip(w?.detail?.sim, en);
    // A given task keeps what it was published with; a draft follows its card.
    const cardSim = card => card?.published ? card.published.sim : card?.mapLink?.calc?.grid === 'simulated' ? card.mapLink.calc.simulation : null;
    // V5.13.1 «Dalībniekam izsniegts» only when the participant actually has the short summary: individual links at
    // submission; a shared link after the group ended or the server released it (RouteCards records that moment).
    const summaryOpen = w => {
        const act = (routeSuite.read('master')?.activities || []).find(a => a.id === w?.row?.activity), pub = w?.row?.assignment?.publication;
        if (act?.access === 'codes') return true;
        try { return !!pub && !!(localStorage.getItem('route-suite:v1:summary-open:' + pub) || localStorage.getItem('route-suite:v1:released:' + pub)); } catch { return false; }
    };
    const issuedChip = w => w?.detail?.issued && Number.isFinite(+w.detail.issued.pct) && !summaryOpen(w) ? ` <span class="chip issued-wait" title="${t('Serveris kopsavilkumu sagatavoja, bet dalībnieks to saņems pēc grupas beigām','The server prepared the summary; the participant gets it after the group ends')}">${t('Dalībniekam vēl nav izsniegts','Not yet given to participant')}</span>`
        : w?.detail?.issued && Number.isFinite(+w.detail.issued.pct) ? ` <span class="chip issued-chip" title="${t('Kopsavilkums, ko serveris izsniedza dalībniekam uzreiz pēc iesniegšanas','Summary the server gave the participant right after submitting')}">${t('Dalībniekam izsniegts','Given to participant')}: ${+w.detail.issued.pct}%${w.detail.issued.lv ? ' ' + escape(w.detail.issued.lv) : ''}</span>` : '';
    const avgOf = list => list.length ? Math.round(list.reduce((n, r) => n + (+r.percent || 0), 0) / list.length) : null;

    // V5.10.0: how the work is done — in person (QR, short code, scanning; unchanged) or remotely (message with the link,
    // work through the server, message templates). Kept as activity.remote (true/false) for compatibility.
    function modeFields(activity) {
        const remote = activity?.remote === true, c = activity?.contact || {};
        const kinds = typeof routeRemote !== 'undefined' ? Object.entries(routeRemote.kinds) : [];
        return `<fieldset class="mode-pick"><legend>${t('Izpildes veids','How the work is done')}</legend>
            <label class="master-check"><input type="radio" name="remote" value="" ${remote ? '' : 'checked'}><span><b>${t('Klātienē','In person')}</b> <small class="muted">${t('dalībnieki ir uz vietas kopā ar vadītāju','participants are on site with the instructor')}</small></span></label>
            <label class="master-check"><input type="radio" name="remote" value="1" ${remote ? 'checked' : ''}><span><b>${t('Attālināti','Remotely')}</b> <small class="muted">${t('dalībnieki saņem uzdevumu ziņā un pilda paši','participants get the task in a message and do it on their own')}</small></span></label>
            <div class="mode-remote">
                <label>${t('Kur dalībnieks sūta ziņu vadītājam','Where participants send messages')}<select name="contactKind"><option value="">${t('Nenorādīts','Not set')}</option>${kinds.map(([k,[lv,en2]]) => `<option value="${k}" ${c.kind === k ? 'selected' : ''}>${t(lv,en2)}</option>`).join('')}</select></label>
                <label>${t('Kontakts (tālrunis, e-pasts vai vārds sistēmā)','Contact (phone, email or name in the system)')}<input name="contactTo" maxlength="80" value="${escape(c.to || '')}"></label>
                <label>${t('Saite derīga līdz (ieskaitot)','Link valid until (inclusive)')}<input type="date" name="until" min="${new Date().toISOString().slice(0,10)}" max="${new Date(Date.now() + 30 * 864e5).toISOString().slice(0,10)}" value="${escape(activity?.until || '')}"></label>
                <label>${t('Papildu nosacījumi ziņā (nav obligāti)','Extra conditions in the message (optional)')}<input name="terms" maxlength="300" value="${escape(activity?.terms || '')}"></label>
                <div class="mode-secure">
                    <h4>${t('Drošība un kopsavilkums dalībniekam','Security and the participant summary')}</h4>
                    <label class="master-check"><input type="checkbox" name="incidents" value="1" ${activity?.noIncidents ? '' : 'checked'}><span><b>${t('Godīgas izpildes uzraudzība (incidenti)','Fair-play monitoring (incidents)')}</b><small>${t('darbs apstājas, ja dalībnieks iziet no lapas; incidents aiziet vadītājam','work stops if the participant leaves the page; the incident goes to the instructor')}</small></span></label>
                    <label class="master-check"><input type="checkbox" name="returns" value="1" ${activity?.noReturn ? '' : 'checked'}><span><b>${t('Atļaut lūgt labot iesniegto darbu','Allow requests to correct a submitted work')}</b><small>${t('pieprasījums aiziet vadītājam; atļauju dod ar kodu, labot var vienreiz','the request goes to the instructor; permission is given with a code, one correction')}</small></span></label>
                    <div class="mode-secure-grid">
                        <label>${t('Piekļuve','Access')}<select name="access"><option value="shared" ${activity?.access === 'codes' ? '' : 'selected'}>${t('Kopīga saite visai grupai','One shared link for the group')}</option><option value="codes" ${activity?.access === 'codes' ? 'selected' : ''}>${t('Individuālas vienreizējas saites','Individual one-time links')}</option></select></label>
                        <label>${t('Dalībnieku skaits (vietas)','Participants (seats)')}<input type="number" name="seats" min="1" max="300" value="${escape(activity?.seats || 30)}"></label>
                    </div>

                </div>
                <section class="mode-avail" data-availability aria-live="polite">
                    <h3>${t('Rezultātu pieejamība dalībniekiem','Results availability for participants')}</h3>
                    <label class="mode-avail-pick">${t('Kad dalībnieks saņem detalizēto kopsavilkumu','When the participant gets the detailed summary')}<select name="feedback"><option value="end" ${['now','approve','all'].includes(activity?.feedback) ? '' : 'selected'}>${t('Automātiski pēc grupas beigām vai saites termiņa beigām (ieteicams)','Automatically after the group ends or the link expires (recommended)')}</option><option value="all" ${activity?.feedback === 'all' ? 'selected' : ''}>${t('Automātiski, kad visi dalībnieki iesnieguši darbus, vai pēc saites termiņa beigām','Automatically when all participants have submitted, or after the link expires')}</option><option value="now" ${activity?.feedback === 'now' ? 'selected' : ''}>${t('Automātiski pēc darba iesniegšanas','Automatically after submitting')}</option><option value="approve" ${activity?.feedback === 'approve' ? 'selected' : ''}>${t('Manuāli pēc vadītāja atļaujas','Manually after the instructor allows it')}</option></select></label>
                    <p class="notice bad small" data-avail-server hidden></p>
                    <div data-avail-text></div>
                </section>
                <section class="mode-plan" data-activity-plan aria-labelledby="activity-plan-title">
                    <h4 id="activity-plan-title">${t('Kā noritēs nodarbība ar šiem iestatījumiem','How the session will work with these settings')}</h4>
                    <div data-plan-summary aria-live="polite"></div>
                    <label class="master-check plan-confirm"><input type="checkbox" name="confirmPlan" value="1" ${remote ? 'required' : 'disabled'}><span>${t('Esmu iepazinies ar izvēlētajiem iestatījumiem un saprotu, kā noritēs nodarbība.','I have reviewed the selected settings and understand how the session will work.')}</span></label>
                </section>
            </div>
            <section class="mode-avail mode-avail-person" data-availability-person>${typeof routeAvailability !== 'undefined' ? routeAvailability.block(routeAvailability.rules({ remote: false })) : ''}</section><small class="muted master-check-hint">${t('Attiecas uz kartītēm, ko grupai dod pēc saglabāšanas.','Applies to cards given to a group after saving.')}</small></fieldset>`;
    }
    const modeValues = values => {
        const kind = String(values.get('contactKind') || ''), to = String(values.get('contactTo') || '').trim().slice(0, 80), terms = String(values.get('terms') || '').trim().slice(0, 300);
        const remote = values.get('remote') === '1', until = String(values.get('until') || '');
        return { remote, ...(remote && typeof routeRemote !== 'undefined' && Object.hasOwn(routeRemote.kinds, kind) ? { contact: { kind, to } } : { contact: undefined }), terms: remote && terms ? terms : undefined,
            until: remote && /^\d{4}-\d{2}-\d{2}$/.test(until) ? until : undefined,
            // V5.11.7 remote only: incidents and correction requests can be switched off before the card is given.
            noIncidents: remote && values.get('incidents') !== '1' ? true : undefined, noReturn: remote && values.get('returns') !== '1' ? true : undefined,
            // V5.12.0: access (shared link with seats / individual one-time links) and when the detailed summary opens.
            access: remote && values.get('access') === 'codes' ? 'codes' : undefined,
            seats: remote ? Math.max(1, Math.min(300, Math.round(+values.get('seats') || 30))) : undefined,
            feedback: remote && (['approve', 'all'].includes(values.get('feedback')) || (values.get('access') === 'codes' && values.get('feedback') === 'now')) ? String(values.get('feedback')) : undefined };
    };
    const applyMode = (target, values) => { const m = modeValues(values); target.remote = m.remote; for (const k of ['contact','terms','until','noIncidents','noReturn','access','seats','feedback']) { if (m[k]) target[k] = m[k]; else delete target[k]; } return target; };

    // V5.12.2 Master UI revision 1: the effective remote policy, not a generic help paragraph.
    function activityPlanMarkup(values) {
        const m = modeValues(values), individual = m.access === 'codes', n = m.seats || 30;
        const end = m.until ? t('kad vadītājs beidz nodarbību, vai pēc saites termiņa (ar 3 min tīkla rezervi)', 'when the instructor ends the group, or after the link deadline (with a 3-minute network grace period)')
            : t('kad vadītājs nospiež «Beigt nodarbību»; konkrēts automātiskais beigu laiks nav iestatīts', 'when the instructor selects “End session”; no automatic end time is configured');
        const brief = individual ? t('Punkti, procenti un līmenis parādās uzreiz pēc derīga darba iesniegšanas.', 'Points, percentage and level appear as soon as a valid submission is accepted.')
            : t('Punkti, procenti un līmenis būs pieejami tikai pēc grupas beigām: ', 'Points, percentage and level are available only after the group ends: ') + end + '. ' + (m.until ? t('Līdz tam dalībnieks redz atlikušo laiku.', 'Until then the participant sees a countdown.') : t('Līdz tam dalībnieks redz gaidīšanas statusu.', 'Until then the participant sees a waiting status.'));
        const detail = m.feedback === 'all' ? t('Automātiski, kad visi ' + n + ' dalībnieki iesnieguši derīgus darbus, vai pēc saites termiņa. Lēmumu pieņem serveris; vadītājam nav jābūt pie datora.', 'Automatically when all ' + n + ' participants have submitted valid work, or after the link deadline. The server decides; the instructor does not need to be at the computer.')
            : m.feedback === 'approve' ? (individual ? t('Pēc vadītāja atļaujas.', 'After the instructor allows it.') : t('Pēc grupas beigām un vadītāja atļaujas.', 'After the group ends and the instructor allows it.'))
            : m.feedback === 'now' && individual ? t('Uzreiz pēc derīga iesnieguma; dalībnieks var redzēt katra lauka vērtējumu.', 'Immediately after a valid submission; the participant can see each field’s assessment.')
            : t('Pēc grupas beigām vai saites termiņa.', 'After the group ends or the link deadline.');
        const rows = [
            [t('Piekļuve', 'Access'), individual ? t(n + ' individuālas vienreizējas saites. Katram nosūti atšķirīgu saiti. Serveris tās apstiprinās pirms kopēšanas.', n + ' individual one-time links. Send a different link to each participant. The server confirms them before copying.') : t('Viena kopīga saite, līdz ' + n + ' darba sākšanas vietām. Nosūti vienu saiti visai grupai.', 'One shared link, up to ' + n + ' starts. Send the same link to the group.')],
            [t('Sākšana un iesniegšana','Start and submission'), t('Bez konta un paroles. Katram darba laiks sākas ar «Esmu gatavs»; darba ilgumu nosaka kartītē. Iesniegums nonāk Master automātiski.', 'No account or password. Each work starts with “I am ready”; duration is set in the card. Submissions reach Master automatically.')],
            [t('Saites termiņš','Link deadline'), m.until ? t('Līdz ' + m.until.split('-').reverse().join('.') + ' (ieskaitot).', 'Until ' + m.until + ' (inclusive).') : t('Nav norādīts. Grupas beigām izmanto «Beigt nodarbību».', 'Not set. End the group manually.')],
            [t('Īsais kopsavilkums','Brief summary'), brief],
            [t('Detalizētais kopsavilkums','Detailed summary'), detail],
            [t('Godīgas izpildes uzraudzība','Fair-play monitoring'), m.noIncidents ? t('Izslēgta. Servera drošības pārbaudes un aizdomīgo pieprasījumu reģistrācija joprojām darbojas.', 'Off. Server security checks and suspicious request logging still operate.') : t('Ieslēgta. Konstatēts pārkāpums var apturēt darbu un ziņot vadītājam; servera incidenti tiek reģistrēti atsevišķi.', 'On. Detected violations may stop the work and notify the instructor; server incidents are logged separately.')],
            [t('Darba labošana','Correction'), m.noReturn ? t('Dalībnieks nevar lūgt labot iesniegumu.', 'Participants cannot request a correction.') : t('Dalībnieks var lūgt atļauju labot vienreiz; vadītājs lemj par atļauju.', 'Participants can request one correction; the instructor decides whether to allow it.')],
            [t('Gala vērtējums','Final grade'), values.has('finalApproval') ? t('Vadītājs apstiprina gala vērtējumu. Dalībnieka automātiskais kopsavilkums nav gala vērtējums.', 'The instructor approves the final grade. The automatic summary is not the final grade.') : t('Vadītāja obligāta gala apstiprināšana nav ieslēgta.', 'Mandatory instructor approval is off.')]
        ];
        if (m.contact) {
            const channel = routeRemote.kinds[m.contact.kind];
            rows.push([t('Saziņa','Contact'), (channel ? t(...channel) : m.contact.kind) + (m.contact.to ? ' · ' + m.contact.to : '')]);
        }
        if (m.terms) rows.push([t('Papildu nosacījumi','Extra conditions'), m.terms]);
        const warnings = [individual ? t('Vienreizējā saite aizsargā mēģinājumu, nevis pierāda dalībnieka identitāti. Neizmantotu saiti var pārsūtīt citam.', 'A one-time link protects the attempt, not the identity. An unused link can be forwarded.')
            : t('Kopīgā saite nepārbauda identitāti: viens cilvēks var aizņemt vairākas vietas.', 'A shared link does not verify identity: one person may occupy multiple seats.')];
        if (individual && m.feedback === 'now') warnings.push(t('Pārbaudes darbam drošāk ir detalizēto kopsavilkumu rādīt pēc grupas beigām.', 'For assessments, it is safer to show detailed feedback after the group ends.'));
        return '<dl class="plan-rows">' + rows.map(([a,b]) => '<div><dt>' + escape(a) + '</dt><dd>' + escape(b) + '</dd></div>').join('') + '</dl><div class="plan-warning">' + warnings.map(w => '<p>' + escape(w) + '</p>').join('') + '</div>';
    }
    function syncActivityPlan(form, initial = false) {
        const box = form?.querySelector('[data-activity-plan]');
        if (!box) return true;
        const confirm = form.elements.confirmPlan, remote = form.elements.remote.value === '1', shared = form.elements.access.value !== 'codes';
        const now = form.elements.feedback.querySelector('option[value="now"]');
        // V5.12.15 a shared link never offers immediate release (V9 gives no scores before the group ends).
        now.disabled = shared; now.hidden = shared;
        if (shared && form.elements.feedback.value === 'now') form.elements.feedback.value = 'end';
        const availBox = form.querySelector('[data-avail-text]');
        if (availBox && typeof routeAvailability !== 'undefined') {
            const html = routeAvailability.block(routeAvailability.rules({ remote: true, access: form.elements.access.value, feedback: form.elements.feedback.value }), {}, '', false);
            if (availBox.innerHTML !== html) availBox.innerHTML = html;
        }
        // V5.13.0: «when everybody submitted» needs Apps Script V10; on V9 the server treats it as «after the group ends».
        const serverNote = form.querySelector('[data-avail-server]');
        if (serverNote) {
            const want = remote && form.elements.feedback.value === 'all';
            if (!want) serverNote.hidden = true;
            else if (typeof routeShortcode !== 'undefined') routeShortcode.version().then(v => {
                const old = v > 0 && v < 10;
                serverNote.hidden = !old;
                if (old) serverNote.textContent = t('Izvietotais serveris ir V' + v + '. Režīms «kad visi iesnieguši» darbojas tikai ar Apps Script V10 — līdz atjaunināšanai serveris izsniegs kopsavilkumu pēc grupas beigām vai saites termiņa.', 'The deployed server is V' + v + '. «When everybody submitted» works only with Apps Script V10 — until the update the server gives the summary after the group ends or the link expires.');
            });
        }
        const values = new FormData(form);
        const signature = JSON.stringify([modeValues(values), values.has('finalApproval'), values.get('name')]);
        if (initial) form.dataset.savedPlan = signature;
        if (form.dataset.planSignature !== signature) { confirm.checked = false; form.dataset.planSignature = signature; }
        confirm.required = remote; confirm.disabled = !remote;
        const html = remote ? activityPlanMarkup(values) : '';
        const summary = box.querySelector('[data-plan-summary]');
        if (summary.innerHTML !== html) summary.innerHTML = html;
        const save = form.querySelector('button[type="submit"]');
        if (save) save.disabled = remote && !confirm.checked;
        return !remote || confirm.checked;
    }
    function pendingActivitySettings() {
        const form = main.querySelector('form[data-activity]');
        if (!form) return null;
        syncActivityPlan(form);
        return form.dataset.savedPlan !== form.dataset.planSignature ? form : null;
    }
    function showPendingActivity(form) {
        status.textContent = t('Vispirms saglabā izmainītos aktivitātes iestatījumus.', 'Save the changed activity settings first.');
        form.scrollIntoView({block:'center', behavior:'smooth'});
    }
    const levelChips = levels => ['AP','DA','NA'].map(l => `<span class="lvl lvl-${l}">${l} ${levels.filter(x => x === l).length}</span>`).join(' ');
    // V5.11.6: sessions (activity × group × card) can be selected and deleted together; ended ones are marked.
    const sessKey = row => [row.activity.id, row.group, row.assignment.task].join('|');
    const sessState = row => row.card?.closed ? 'ended' : row.assignment.draft ? 'draft' : row.live ? 'live' : 'off';
    const sessPick = row => `<label class="sess-pick"><input type="checkbox" data-sess-pick="${escape(sessKey(row))}" aria-label="${t('Atzīmēt','Select')} ${escape(row.assignment.title)} · ${escape(groupName(row.group))}"></label>`;
    const sessBar = (n, id) => n ? `<div class="sess-bar" data-sess-scope="${id}"><label class="sess-all"><input type="checkbox" data-sess-all="${id}"> ${t('Atzīmēt visas','Select all')}</label>
        <label class="sess-filter">${t('Rādīt','Show')} <select data-sess-filter="${id}"><option value="">${t('Visas','All')}</option><option value="live">${t('Publicētās','Published')}</option><option value="ended">${t('Beigtās','Ended')}</option><option value="draft">${t('Melnraksti','Drafts')}</option><option value="off">${t('Apturētās','Unpublished')}</option></select></label>
        <span class="muted" data-sess-count="${id}"></span><button type="button" class="danger sm" data-sess-delete="${id}" disabled>${t('Dzēst atzīmētās…','Delete selected…')}</button></div>` : '';
    const statusChip = row => (row.card?.closed ? `<span class="chip">${t('Beigta','Ended')}</span>` : row.assignment.draft ? `<span class="chip">${t('Melnraksts','Draft')}</span>` : row.live ? `<span class="chip ok">${t('Publicēts','Published')}</span>` : `<span class="chip">${t('Publicēšana apturēta','Unpublished')}</span>`) + routeSuite.simChip(cardSim(row.card), en);
    // The kind of map of a card that came from RouteMap. It is chosen in RouteCards (mapUse) and only shown here; a card
    // without a choice says so. Tasks given out before the choice existed were always for a paper map.
    const mapKind = card => !card?.mapLink ? '' : card.mapUse?.mode === 'digital' ? t('interaktīva','interactive') : card.mapUse?.mode === 'paper' || card.published || card.retake ? t('fiziska','paper') : t('nav izvēlēts','not chosen');
    const mapKindChip = card => { const kind = mapKind(card); return kind ? `<span class="chip" data-map-kind>${t('Kartes veids','Kind of map')}: ${kind}</span>` : ''; };
    // Every assignment row leads to the real RouteCheck/RouteCards screens: QR (with presentation), receiving, review, editor.
    function rowActions(row, origin) {
        const cards = toolPath('routecards', row.activity, row.group, row.assignment.task, origin);
        const check = toolPath('routecheck', row.activity, row.group, row.assignment.task, origin);
        // V5.11.3: one clear way to the RouteCards page where the group is started (time, deadline, message/QR).
        return `<div class="tools">` + `<a class="button${row.results.length ? '' : ' primary'} open-task" href="${escape(cards + '&view=qr')}">${routeFamily.icon('play')}${t('Atvērt uzdevuma lapu','Open the assignment page')}</a>` +
            (row.live && row.activity.remote !== true ? actions(check, t('Saņemt darbus','Receive work')) : '') +
            (row.assignment.publication || row.results.length ? `<a class="button${row.results.length ? ' primary' : ''}" href="${escape(check + '&view=review')}">${t('Rezultāti','Results')} (${row.results.length})</a>` : '') +
            (row.results.length && row.assignment.publication ? actions(check + '&view=review&do=retake', t('Pārkārtot','Retake')) : '') +
            actions(cards + '&view=editor', t('Kartīte','Card')) + `</div>` + routeSuite.mapLinks(row.card?.mapLink, {base:'', en});
    }
    // V5.11.3 remote: who started the work (start notices from RouteWrite), when, until when; repeated starts flagged.
    function startsBlock(row) {
        const list = routeSuite.read('starts:' + routeSuite.suffix({ activity: row.activity.id, group: row.group }) + ':' + row.assignment.task);
        if (!Array.isArray(list) || !list.length) return '';
        const hm = ms => new Date(ms).toLocaleString(en ? 'en-GB' : 'lv-LV', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        const done = new Set(row.results.map(r => String(r.name || '').trim().toLowerCase()));
        // V5.12.0: the instructor can revoke a participant's server session (it can no longer submit; a seat is freed).
        const ib = /^[a-f0-9]{20}$/.test(row.card?.published?.ib || '') ? row.card.published.ib : '', pub = row.assignment.publication || row.card?.published?.id || '';
        const items = list.slice().sort((a, b) => b.at - a.at).map(x => `<li${x.id ? ` data-focus="start:${escape(x.id)}"` : ''}><b>${escape(x.name || t('Bez vārda','No name'))}</b> · ${t('sāka','started')} ${hm(x.at)}${x.limit ? ' · ' + t('laiks līdz','until') + ' ' + hm(x.at + x.limit * 60000) : ''}${done.has(String(x.name || '').trim().toLowerCase()) ? ` <span class="chip ok">${t('iesniegts','submitted')}</span>` : ` <span class="chip">${t('pilda','working')}</span>`}${x.repeat ? ` <span class="chip bad">${t('atkārtots sākums','repeated start')}</span>` : ''}${x.revoked ? ` <span class="chip bad">${t('sesija anulēta','session revoked')}</span>` : ib && pub && x.id ? ` <button type="button" class="sm ghost" data-revoke="${escape(x.id)}">${t('Anulēt sesiju','Revoke session')}</button>` : ''}</li>`).join('');
        return `<details class="starts-block" data-ib="${escape(ib)}" data-pub="${escape(pub)}" data-starts="${escape(routeSuite.suffix({ activity: row.activity.id, group: row.group }) + ':' + row.assignment.task)}"><summary>${t('Sāka darbu','Started')} · ${list.length}${list.some(x => x.repeat) ? ` <span class="chip bad">${t('ir atkārtoti sākumi','repeated starts')}</span>` : ''}</summary><ul>${items}</ul></details>`;
    }
    function rowLine(row, origin, showActivity = true) {
        const where = showActivity ? escape(row.activity.name) + ' · ' + escape(groupName(row.group)) : escape(groupName(row.group));
        const facts = [row.results.length + ' ' + t('darbi','works'), row.avg === null ? '' : t('vidēji','avg') + ' ' + row.avg + '%',
            row.incidents ? row.incidents + ' ' + t('pārkāpumi','incidents') : '', row.pending ? row.pending + ' ' + t('gaida apstiprinājumu','awaiting approval') : ''].filter(Boolean).join(' · ');
        return `<div class="dash-row has-pick" data-sess-state="${sessState(row)}">${sessPick(row)}<div class="dash-row-main"><div class="row">${statusChip(row)}${mapKindChip(row.card)}${row.stale ? `<span class="chip">${t('Jāatjauno pārbaude','Review needs refresh')}</span>` : ''}</div>
            <strong>${escape(row.assignment.title)}</strong><small>${where}</small><small>${facts}</small>${row.levels.length ? `<div class="mark mt-s">${levelChips(row.levels)}</div>` : ''}</div>${rowActions(row, origin)}</div>`;
    }
    // «Uzdevumu sākšana» from the overview: straight to the RouteCards start page, or first a choice of the group's
    // assignment or of a prepared card when there is more than one. The start itself stays in RouteCards.
    function startTasks() {
        const m = model(), open = m.rows.filter(row => ['draft','live'].includes(sessState(row)));
        const shown = new Set(open.map(row => row.assignment.task));
        // RouteCards always keeps an empty card open; it is not a prepared one.
        const filled = card => !!card.published || (card.refs || []).some(leg => Object.values(leg || {}).some(value => typeof value === 'string' && value.trim()));
        const cards = m.cards.filter(card => routeSuite.id(card.id) && !shown.has(card.id) && filled(card)).sort((a, b) => (b.created || 0) - (a.created || 0));
        const sessionHref = row => toolPath('routecards', row.activity, row.group, row.assignment.task, 'overview') + '&view=qr';
        const cardHref = card => 'routecards/?' + new URLSearchParams({task:card.id, view:'qr', return:'overview'});
        if (open.length + cards.length === 1) return location.assign(open[0] ? sessionHref(open[0]) : cardHref(cards[0]));
        const go = (href, label) => `<div class="tools"><a class="button primary" href="${escape(href)}">${label}</a></div>`;
        const items = [...open.sort((a, b) => a.live - b.live).map(row => ({search:[row.assignment.title, row.activity.name, groupName(row.group)].join(' '), f:{activity:row.activity.id, group:row.group},
                html:`<div><strong>${escape(row.assignment.title)}</strong> ${statusChip(row)}${modeChip(row.activity.remote === true)}${mapKindChip(row.card)}<small>${escape(row.activity.name)} · ${escape(groupName(row.group))}</small></div>${go(sessionHref(row), t('Atvērt','Open'))}`})),
            ...cards.map(card => ({search:String(card.title || ''), f:{activity:'', group:''},
                html:`<div><strong>${escape(card.title || t('Bez nosaukuma','Untitled'))}</strong> ${mapKindChip(card)}${routeSuite.simChip(cardSim(card), en)}<small>${t('Kartīte — grupu izvēlēsities nākamajā lapā','Card — the group is chosen on the next page')}</small></div>${go(cardHref(card), t('Izvēlēties grupu','Choose a group'))}`}))];
        const dialog = document.createElement('dialog');
        dialog.className = 'start-dialog'; dialog.setAttribute('aria-labelledby', 'start-title');
        dialog.innerHTML = `<div class="start-box"><h2 id="start-title">${t('Uzdevumu sākšana','Starting assignments')}</h2>
            <p class="muted">${items.length ? t('Izvēlieties grupas uzdevumu vai sagatavotu kartīti.','Choose a group’s assignment or a prepared card.') : t('Vēl nav nevienas sagatavotas kartītes. Vispirms izveidojiet kartīti.','There are no prepared cards yet. Create a card first.')}</p>
            ${filterBar('start-list', items.length, t('Uzdevums, aktivitāte vai grupa','Assignment, activity or group'), [
                {key:'activity', label:t('Aktivitāte','Activity'), first:t('Visas','All'), options:optionsOf(data.activities.filter(a => open.some(row => row.activity.id === a.id)))},
                {key:'group', label:t('Grupa','Group'), first:t('Visas','All'), options:optionsOf(data.groups.filter(g => open.some(row => row.group === g.id)))}])}
            <div class="start-scroll">${items.length ? list(items, '', 'start-list') : ''}</div>
            <div class="tools">${items.length ? '' : `<a class="button primary" href="routecards/?view=editor&return=overview">${t('Jauna kartīte','New card')}</a>`}<button type="button" data-start-close>${t('Aizvērt','Close')}</button></div></div>`;
        document.body.append(dialog);
        dialog.addEventListener('click', event => { if (event.target === dialog || event.target.closest('[data-start-close]')) dialog.close(); });
        dialog.addEventListener('close', () => dialog.remove(), {once:true});
        dialog.showModal();
    }
    function looseNote(m) {
        if (!m.loose.length) return '';
        const n = m.loose.reduce((k, r) => k + (Array.isArray(r.subs) ? r.subs.length : 0), 0);
        return `<div class="notice warn" data-loose-note><span>${t(`RouteCards ir ${m.loose.length} kartītes ar ${n} darbiem, kas nav sasaistītas ar RouteMaster, tāpēc tās šeit neredz.`,`RouteCards has ${m.loose.length} cards with ${n} works not linked to RouteMaster, so they are not shown here.`)}</span>${actions('routecards/?view=data&return=overview',t('Sasaistīt','Link'))}</div>`;
    }

    function overview() {
        const m = model(), profile = routeSuite.read('master-profile') || '';
        const avg = avgOf(m.works), levels = m.rows.flatMap(r => r.levels);
        const incidents = m.rows.reduce((n, r) => n + r.incidents, 0), pending = m.rows.reduce((n, r) => n + r.pending, 0);
        const live = m.rows.filter(r => r.live);
        const acc = routeDrive.account();
        const steps = [
            [m.cards.length > 0, t('Sagatavo kartīti','Prepare a card'), t('RouteCards: pareizās atbildes, pielaides, vērtēšana','RouteCards: answers, tolerances, grading'), actions('routecards/?view=editor&return=overview',t('Kartīte','Card'))],
            [m.rows.length > 0, t('Piesaisti grupai','Assign to a group'), t('Aktivitāte un grupa, kurai dod uzdevumu','Activity and group that get the task'), actions('#activities',t('Aktivitātes','Activities'))],
            // V5.11.6: both ways of working — in person (QR) and remotely (message with the link; work arrives by itself).
            (() => { const rem = m.rows.some(r => r.activity.remote === true), pres = m.rows.some(r => r.activity.remote !== true) || !m.rows.length;
                const sub = rem && pres ? t('Klātienē QR uz ekrāna vai izdrukā; attālināti — ziņa grupai ar saiti','In person a QR on screen or printed; remotely a message with the link')
                    : rem ? t('Attālināti: apstiprini laiku, spied «Sākt» un nosūti grupai ziņu ar saiti','Remotely: confirm the time, press Start and send the group the message with the link')
                    : t('Apstiprini laiku, spied «Sākt» un parādi QR uz ekrāna, prezentācijā vai izdrukā','Confirm the time, press Start and show the QR on screen, in a presentation or printed');
                return [live.length > 0, t('Sāc uzdevumu','Start the assignment'), sub, live[0] ? actions(toolPath('routecards',live[0].activity,live[0].group,live[0].assignment.task,'overview')+'&view=qr',t('Uzdevumu sākšana','Starting assignments')) : actions('#assignments',t('Uzdevumi','Assignments'))]; })(),
            (() => { const rem = m.rows.some(r => r.activity.remote === true), pres = m.rows.some(r => r.activity.remote !== true) || !m.rows.length;
                const sub = rem && pres ? t('Klātienē skenē iesnieguma QR; attālinātie darbi pienāk paši','In person scan the submission QR; remote work arrives by itself')
                    : rem ? t('Attālinātie darbi pienāk paši, kad RouteMaster ir atvērts','Remote work arrives by itself while RouteMaster is open')
                    : t('Skenē dalībnieku iesnieguma QR pēc kārtas','Scan participants’ submission QR one by one');
                return [m.works.length > 0, t('Saņem darbus','Receive work'), sub, actions(rem && !pres ? '#results' : '#inbox', rem && !pres ? t('Darbi','Works') : t('Saņemt','Receive'))]; })(),
            [m.works.length > 0 && !pending, t('Pārskati rezultātus','Review results'), t('Apstiprini, eksportē CSV vai rādi prezentācijā','Approve, export CSV or present'), actions('#results',t('Rezultāti','Results'))]
        ];
        const now = steps.findIndex(step => !step[0]);
        const recent = m.works.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 8);
        const reviewOf = row => toolPath('routecheck', row.activity, row.group, row.assignment.task, 'overview') + '&view=review';
        const counts = {RouteCards: m.cards.length + ' ' + t('kartītes','cards'), RouteCheck: m.works.length + ' ' + t('darbi','works'), RouteWrite: live.length + ' ' + t('aktīvi uzdevumi','live tasks')};
        return (typeof routeLicenceCard === 'undefined' ? '' : routeLicenceCard.notice()) + (routeGuide.hello() || '') + routeGuide.card() + looseNote(m) +
            `<section class="hero"><div class="row"><span class="chip ${acc.live ? 'ok' : ''}">${acc.live ? 'Google · ' + escape(acc.email) : withAccounts() ? t('Dati šajā ierīcē','Data on this device') : t('Lokāli šajā pārlūkā','Local in this browser')}</span><span class="chip">RouteMaster V${ROUTE_FAMILY_VERSION}</span></div>
                <h1 class="mt-s">${t('Darba pārskats','Workspace overview')}</h1>
                <p class="meta">${profile ? escape(profile) + ' · ' : ''}${data.activities.length} ${t('aktivitātes','activities')} · ${data.groups.length} ${t('grupas','groups')} · ${m.cards.length} ${t('kartītes','cards')}</p>
                <div class="actions"><a class="button primary lg" href="#inbox">${routeFamily.icon('scan')}${t('Saņemt darbus','Receive work')}</a>
                <button type="button" class="lg" id="start-tasks">${routeFamily.icon('play')}${t('Uzdevumu sākšana','Starting assignments')}</button>
                <a class="button lg" href="routecards/?view=editor&return=overview">${routeFamily.icon('route')}${t('Jauna kartīte','New card')}</a>
                <a class="button lg" href="#results">${routeFamily.icon('results')}${t('Rezultāti','Results')}</a>
                <a class="button lg master-primary" href="#activities">+ ${t('Jauna aktivitāte','New activity')}</a></div></section>` +
            `<div class="stats dash-stats">
                <a class="stat" href="routecards/?view=tasks&return=overview"><div class="v">${m.cards.length}</div><div class="l">${t('kartītes','cards')}</div></a>
                <a class="stat" href="#assignments"><div class="v">${live.length}</div><div class="l">${t('aktīvas nodarbības','live sessions')}</div></a>
                <a class="stat" href="#results"><div class="v">${m.works.length + moduleWorks()}</div><div class="l">${t('saņemti darbi','works received')}</div></a>
                <a class="stat" href="#results"><div class="v">${avg === null ? '–' : avg + '%'}</div><div class="l">${t('vidējais rezultāts','average result')}</div></a>
                <a class="stat" href="#incidents"><div class="v">${incidents}</div><div class="l">${t('pārkāpumi','incidents')}</div></a>
                <a class="stat" href="#results"><div class="v">${pending}</div><div class="l">${t('gaida apstiprinājumu','awaiting approval')}</div></a>
                ${levels.length ? `<div class="stat stat-wide"><div class="mark mt-s">${levelChips(levels)}</div><div class="l mt-s">${t('apguves līmeņi','mastery levels')}</div></div>` : ''}</div>` +
            moduleOverview(m) +
            `<div class="grid2"><section class="card"><h2>${t('Nodarbības gaita','Session flow')}</h2><ol class="checklist mt">${steps.map(([done, title, sub, button], index) =>
                `<li class="${done ? 'done' : index === now ? 'now' : ''}"><div><b>${title}</b><span>${sub}</span></div>${button}</li>`).join('')}</ol></section>` +
            `<section class="card"><div class="section-title"><h2>${t('Pēdējie darbi','Latest works')}</h2>${m.works.length ? actions('#results',t('Visi rezultāti','All results')) : ''}</div>` +
            (recent.length ? `<table class="results"><tbody>${recent.map(work => `<tr><td data-label="${t('Vārds','Name')}"><a class="row-link" href="${escape(workHref(work.row.activity, work.row.group, work.row.assignment.task, work.id, 'overview'))}">${escape(work.name)}</a>${pidChip(work)}<div class="muted small">${escape(groupName(work.row.group))} · ${escape(work.row.assignment.title)}</div></td><td class="pct" data-label="%">${escape(work.percent)}%</td><td data-label="${t('Līmenis','Level')}"><span class="lvl lvl-${work.level}">${work.level}</span></td></tr>`).join('')}</tbody></table>`
                : `<p class="muted">${t('Kad saņemsi pirmo darbu, tas parādīsies šeit.','The first received work will appear here.')}</p>`) + `</section></div>` +
            section(t('Nodarbības','Sessions'), m.rows.length ? sessBar(m.rows.length, 'ov') + '<div class="dash-list" data-sess-list="ov">' + m.rows.slice().sort((a, b) => b.results.length - a.results.length || (b.live - a.live)).map(row => rowLine(row, 'overview')).join('') + '</div>'
                : `<p class="muted">${t('Vēl nav nevienas nodarbības. Izveido kartīti un piesaisti to grupai ar «Ātrais sākums».','No sessions yet. Create a card and assign it to a group with “Quick start”.')}</p>`) +
            `<details class="card" ${m.rows.length ? '' : 'open'}><summary><strong>${t('Ātrais sākums ar maršruta kartīti','Quick start with a route card')}</strong></summary>
                <p class="muted mt-s">${t('Izveido aktivitāti un grupu vienā solī un atver RouteCards, lai sagatavotu kartīti šai grupai. Ātrais sākums veido klātienes aktivitāti; attālinātu izveido sadaļā «Aktivitātes».','Create an activity and group in one step and open RouteCards to prepare the card for that group. Quick start makes an in-person activity; create a remote one in “Activities”.')} <a href="?mode=remote#activities">${t('Izveidot attālinātu aktivitāti','Create a remote activity')}</a></p>
                <form id="quick-card" class="mt">${field('name',t('Aktivitāte','Activity'))}
                ${data.groups.length ? `<label>${t('Grupa','Group')}<select name="group"><option value="">${t('Jauna grupa','New group')}</option>${selections(data.groups)}</select></label>` : ''}
                <label>${t('Jaunās grupas nosaukums','New group name')}<input required maxlength="60" name="newGroup"></label>
                <button class="primary">${t('Izveidot un atvērt RouteCards','Create and open RouteCards')}</button></form></details>` +
            '';
    }

    // Every Route module has its own overview card here: key figures and the paths into it.
    // Modules still in development are listed too, so the whole picture stays visible.
    function moduleOverview(m) {
        let checkPending = 0;
        try { checkPending = (JSON.parse(localStorage.getItem('routemaster:routecheck:v1:v4:workspace') || 'null')?.pending || []).length; } catch { }
        const live = m.rows.filter(r => r.live), levels = m.rows.flatMap(r => r.levels), avg = avgOf(m.works);
        const mapPath = routeFamily.tools.find(([name]) => name === 'RouteMap')?.[1];
        const maps = mapPath ? Object.keys(localStorage).filter(key => key.startsWith('route-suite:v1:map:')).map(key => routeSuite.read(key.slice('route-suite:v1:'.length)) || {}) : [];
        const names = new Set(m.works.map(w => w.name.trim().toLowerCase() + '|' + w.row.group));
        const incidents = m.rows.reduce((n, r) => n + r.incidents, 0), pending = m.rows.reduce((n, r) => n + r.pending, 0);
        const published = m.cards.filter(c => c.published).length + m.rows.filter(r => r.live && !m.records[r.assignment.task]?.cardId).length;
        const figure = (value, label, href) => `<a class="mod-figure" href="${escape(href)}"><b>${value}</b><span>${label}</span></a>`;
        const links = (list, extra = '') => '<div class="mod-links">' + list.map(([label, href]) => `<a href="${escape(href)}">${label}</a>`).join('') + extra + '</div>';
        const card = (name, path, icon, role, body, status = 'ok') => {
            const pendingModule = status === 'dev';
            const head = routeFamily.brandIcon(name) + `<div><strong>${name}</strong><small class="entry-attribution">${name === 'RouteMaster' ? t('Route pārvaldības centrs','Route suite management') : t('Darbina RouteMaster','Powered by RouteMaster')}</small></div>`;
            return `<section class="mod-card${pendingModule ? ' is-pending' : ''}" ${pendingModule ? 'aria-disabled="true"' : ''}>
                <div class="mod-head">${pendingModule || !path ? `<div class="mod-title">${head}</div>` : `<a class="mod-title" href="${escape(path)}">${head}</a>`}
                <span class="chip ${pendingModule ? '' : 'ok'}">${pendingModule ? t('Izstrādē','In development') : t('Darbojas','Available')}</span></div>
                <p class="muted">${role}</p>${body}</section>`;
        };
        // Planned figures and paths are shown greyed so the instructor sees where each module will fit.
        const dev = (name, icon, lv, en2, planned, paths) => card(name, null, icon, t(lv, en2),
            `<div class="mod-figures">${planned.map(([plv, pen]) => `<div class="mod-figure"><b>—</b><span>${t(plv, pen)}</span></div>`).join('')}</div>
            <div class="mod-empty">${t('Dati nav pieejami — modulis izstrādē.','No data — module in development.')}</div>
            <div class="mod-links">${paths.map(([plv, pen]) => `<span>${t(plv, pen)}</span>`).join('')}</div>`, 'dev');
        return section(t('Moduļu pārskats','Module overview'), `<p class="muted">${t('Katram Route saimes modulim savs pārskats un ceļi uz tā lapām. Specializētie rīki dara savu darbu un atgriež datus RouteMaster.','Each Route module has its own overview and paths into its pages. Specialised tools do their work and return data to RouteMaster.')}</p>
            <div class="mod-grid">` +
            card('RouteMaster', '#overview', 'home', t('Aktivitātes, grupas, dalībnieki, saņemšana, apstiprināšana un kopijas.','Activities, groups, participants, receiving, approval and backups.'),
                `<div class="mod-figures">${figure(data.activities.length, t('aktivitātes','activities'), '#activities')}${figure(data.groups.length, t('grupas','groups'), '#groups')}${figure(names.size, t('dalībnieki','participants'), '#people')}${figure(pending, t('gaida apstiprinājumu','awaiting approval'), '#results')}</div>` +
                links([[t('Aktivitātes','Activities'),'#activities'],[t('Grupas','Groups'),'#groups'],[t('Dalībnieki','Participants'),'#people'],[t('Dati un kopija','Data and backup'),'#data']])) +
            card('RouteCards', 'routecards/?return=overview', 'table', t('Maršruta kartīšu sagatavošana, publicēšana grupām, pārkāpumi un atļaujas.','Route card preparation, publishing to groups, incidents and permissions.'),
                `<div class="mod-figures">${figure(m.cards.length, t('kartītes','cards'), 'routecards/?view=tasks&return=overview')}${figure(live.length, t('publicētas nodarbības','published sessions'), '#assignments')}${figure(incidents, t('pārkāpumi','incidents'), '#incidents')}${figure(m.requests.length, t('gaida atļauju','awaiting permission'), '#inbox')}</div>` +
                links([[t('Visi uzdevumi','All tasks'),'routecards/?view=tasks&return=overview'],[t('Jauna kartīte','New card'),'routecards/?view=editor&return=overview'],[t('Pārkāpumi','Incidents'),'#incidents'],[t('Simulācijas','Simulations'),'#simulations']])) +
            card('RouteCheck', 'routecheck/?return=overview', 'scan', t('Darbu saņemšana, vērtēšana, rezultātu QR, CSV, drukāšana un prezentācija.','Receiving, grading, result QR, CSV, printing and presentation.'),
                `<div class="mod-figures">${figure(m.works.length, t('saņemti darbi','works received'), '#results')}${figure(avg === null ? '–' : avg + '%', t('vidējais','average'), '#results')}${figure(checkPending, t('gaida atšifrēšanu','awaiting decryption'), '#inbox')}${figure(m.loose.length, t('nesaistītas kartītes','unlinked cards'), 'routecards/?view=data&return=overview')}</div>` +
                // V5.9.8: the grading levels fill the fourth slot of the button grid, so the card lines up with the others.
                links([[t('Saņemt darbus','Receive work'),'#inbox'],[t('Rezultāti','Results'),'#results'],[t('Dalībnieki','Participants'),'#people']],
                    `<a class="mod-levels mark" href="#results" aria-label="${t('Apguves līmeņi','Achievement levels')}">${levelChips(levels)}</a>`)) +
            card('RouteWrite', 'routewrite/', 'edit', t('Dalībnieka vide: atver uzdevumu ar QR vai īso kodu, aizpilda un parāda iesnieguma QR. Pieteikšanās nav vajadzīga.','Participant view: opens the task by QR or short code, fills it in and shows the submission QR. No sign-in.'),
                `<div class="mod-figures">${figure(live.length, t('aktīvi uzdevumi dalībniekiem','live tasks for participants'), '#assignments')}${figure(m.works.length, t('iesniegti darbi','submitted works'), '#results')}</div>
                <p class="muted small">${t('Dalībnieku melnraksti paliek viņu telefonos; RouteMaster tos neredz līdz iesniegšanai.','Participant drafts stay on their phones; RouteMaster sees them only after submission.')}</p>` +
                links([[t('Atvērt RouteWrite','Open RouteWrite'),'routewrite/'],[t('Izmēģināt dalībnieka skatā','Try participant view'),'#simulations']])) +
            (goPath ? card('RouteGo', goPath, 'route', t('Orientēšanās distances laukā: KP zīmes, starts, atzīmes telefonā un rezultāti.','Outdoor orienteering courses: control signs, start, marks on the phone and results.'),
                `<div class="mod-figures">${routeGoMaster.figures().map((n, i) => figure(n, [t('distances','courses'), t('izdotas versijas','issued versions'), t('rezultāti','results')][i], i === 2 ? '#results' : goPath)).join('')}</div>` +
                links([[t('Atvērt RouteGo','Open RouteGo'), goPath],[t('Rezultāti','Results'),'#results']]))
            : dev('RouteGo', 'route', 'Orientēšanās aktivitātes laukā: trases, kontrolpunkti, ierašanās fiksēšana.', 'Outdoor orienteering: courses, controls, arrival logging.',
                [['trases','courses'],['kontrolpunkti','controls'],['grupas trasē','groups on course'],['finišējuši','finished']], [['Trases','Courses'],['Grupas','Groups'],['Rezultāti','Results']])) +
            // A build with maps has RouteMap as a working tool (scripts/build-test-site.mjs gives it a path).
            (mapPath ? card('RouteMap', mapPath, 'map', t('Kartes, kontrolpunkti, maršruti un karšu izdruka; maršrutu nodod RouteCards.','Maps, control points, routes and map printing; the route is passed to RouteCards.'),
                `<div class="mod-figures">${figure(maps.length, t('kartes','maps'), mapPath)}${figure(maps.reduce((n, map) => n + (map.routes?.length || 0), 0), t('maršruti','routes'), mapPath)}${figure(m.cards.filter(c => c.mapLink).length, t('kartītes ar karti','cards with a map'), 'routecards/?view=tasks&return=overview')}</div>` +
                links([[t('Atvērt RouteMap Studio','Open RouteMap Studio'), mapPath]])) : '') +
            (mapPath ? '' : dev('RouteMap', 'map', 'Kartes un maršrutu plānošana nodarbībām un trasēm.', 'Maps and route planning for lessons and courses.',
                [['kartes','maps'],['maršruti','routes'],['izmantoti kartītēs','used in cards']], [['Kartes','Maps'],['Maršruti','Routes']])) +
            dev('RouteLab', 'sliders', 'Digitāli vingrinājumi un treniņi (virtuālais kompass).', 'Digital exercises and training (virtual compass).',
                [['vingrinājumi','exercises'],['dalībnieki','participants'],['vidējais','average']], [['Vingrinājumi','Exercises'],['Rezultāti','Results']]) +
            '</div>');
    }

    // V5.12.7 «Iesniegumi»: four sections — awaiting review (incl. entries still waiting on the server), quarantine and
    // security events, received work (all of it, grouped, searchable and filterable) and archived records.
    // Each record carries data-focus so a notification can open, reveal and highlight exactly that object.
    function inboxCases(requests = []) {
        const records = routeNotices.cases();
        const when = at => at ? new Date(at).toLocaleString(en ? 'en-GB' : 'lv-LV', {day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'}) : '';
        const missing = `<span class="muted">${t('nav pieejams','not available')}</span>`;
        const typeLabel = {held:t('Gaida lēmumu','Awaiting decision'), failed:t('Saņemšanas kļūda','Reception error'), quarantine:t('Karantīna','Quarantine'), security:t('Drošības notikums','Security event')};
        const fact = (label, value) => `<dt>${label}</dt><dd>${value ? escape(value) : missing}</dd>`;
        const detail = x => {
            const m = x.meta || {}, last = x.lastCheck, who = m.name || '';
            return `<details class="case-more"${x.id === selectedCase() ? ' open' : ''}><summary>${t('Detalizēta informācija','Details')}</summary><dl class="case-facts">` +
                fact(t('Dalībnieks','Participant'), who || (m.graded ? t('Nav zināms — ierakstu šajā ierīcē nevar atšifrēt','Unknown — the entry cannot be decrypted on this device') : '')) +
                fact(t('Dalībnieka ID','Participant ID'), m.pid ? m.pid + (who ? '' : ' (' + t('no servera, nav pārbaudīts ar darbu','from the server, not checked against the work') + ')') : '') +
                fact(t('Aktivitāte','Activity'), m.activity) + fact(t('Grupa','Group'), m.group || x.group) + fact(t('Kartīte','Card'), m.card) +
                fact(t('Kvīts','Receipt'), m.receipt) + fact(t('Iesniegts','Submitted'), when(m.sentAt)) +
                fact(t('Statuss','Status'), x.archived ? t('arhivēts','archived') + (x.closed ? ' · ' + x.closed : '') : m.status || typeLabel[x.type]) +
                fact(t('Konstatētā problēma','Problem found'), m.problem || x.detail) +
                fact(t('Pēdējā pārbaude','Last check'), last ? when(last.at) : '') + fact(t('Pārbaudes rezultāts','Check result'), last?.text) +
                fact(t('Nepieciešamā darbība','Action needed'), m.action) + `</dl>` +
                (x.history?.length > 1 || last ? `<h4>${t('Notikumu vēsture','Event history')}</h4><ol class="case-history">${x.history.slice().reverse().map(h => `<li><time>${escape(when(h.at))}</time> ${h.type === 'check' ? `<b>${t('Pārbaude','Check')}:</b> ` : ''}${escape(h.title || '')}${h.detail && h.type !== 'check' ? `<small>${escape(h.detail)}</small>` : ''}</li>`).join('')}</ol>` : '') + `</details>`;
        };
        const row = x => {
            const m = x.meta || {}, retry = !x.archived && ['held','failed','quarantine'].includes(x.type) && (x.ref || x.id.split(':').length >= 3);
            return {search:[x.title, x.detail, m.name, m.pid, m.activity, m.group, m.card, m.receipt].filter(Boolean).join(' '), f:{type:x.type},
                html:`<div class="inbox-case" data-case-id="${escape(x.id)}" data-focus="case:${escape(x.id)}"><div><a class="row-link" href="#inbox/${encodeURIComponent(x.id)}">${escape(x.title)}</a>${String(x.title).startsWith(typeLabel[x.type] || '\u0000') ? '' : ` <span class="chip${x.type === 'held' ? '' : ' bad'}">${typeLabel[x.type] || x.type}</span>`}` +
                    `<small>${escape([m.card, m.group || x.group, m.pid ? 'ID ' + m.pid : ''].filter(Boolean).join(' · ') || x.detail)}</small><small>${escape(when(x.at))}</small>` +
                    `<p class="hint case-status" data-case-status role="status">${x.lastCheck ? escape(t('Pēdējā pārbaude','Last check') + ' ' + when(x.lastCheck.at) + ': ' + x.lastCheck.text) : ''}</p>${detail(x)}</div>` +
                    `<div class="tools">${retry ? `<button data-case-retry="${escape(x.id)}">${x.type === 'held' ? t('Izskatīt','Review') : t('Pārbaudīt vēlreiz','Retry')}</button>` : ''}<button class="ghost" data-case-archive="${escape(x.id)}" data-case-restore="${x.archived ? '1' : '0'}">${x.archived ? t('Atjaunot','Restore') : t('Arhivēt','Archive')}</button></div></div>`};
        };
        const waiting = records.filter(x => !x.archived && ['held','failed'].includes(x.type));
        const quarantine = records.filter(x => !x.archived && !['held','failed'].includes(x.type));
        const archived = records.filter(x => x.archived);
        // Entries the last server check saw that have no record yet (not processed so far: busy, offline, just arrived).
        const snap = masterIntake.snapshot?.(), known = new Set(records.map(x => x.ref).filter(Boolean));
        const onServer = (snap?.items || []).filter(i => !known.has(i.key));
        const kind = {work:t('darbs','work'), start:t('darba sākums','work start'), incident:t('incidents','incident'), request:t('pieprasījums','request')};
        const serverList = `<div data-focus="section:pending" class="inbox-pending"><h3>${t('Serverī gaida saņemšanu','Waiting on the server')} · ${onServer.length}</h3>` +
            (onServer.length ? `<ul class="rows">${onServer.map(i => `<li><div>${escape(kind[i.hint] || t('ieraksts','entry'))}${i.pid ? ' · ID ' + escape(i.pid) : ''}<small>${t('nosūtīts','sent')} ${escape(when(i.at))}${i.graded ? ' · ' + t('serverī novērtēts','graded by the server') : ''}</small></div></li>`).join('')}</ul>` : '') +
            `<p class="muted">${snap ? t('Pēdējā pārbaude','Last check') + ' ' + escape(when(snap.at)) + (snap.errors.length ? ' · ' + t('serveris neatbildēja','server did not answer') : '') + '. ' : ''}${t('Jaunie ieraksti tiek saglabāti automātiski ik pēc 30 s.','New entries are saved automatically every 30 s.')}</p></div>`;
        const empty = `<p class="muted">${t('Nav ierakstu.','No entries.')}</p>`;
        const block = (id, rows) => rows.length ? filterBar(id, rows.length, t('Vārds, ID, kvīts, kartīte vai grupa','Name, ID, receipt, card or group')) + list(rows.map(row), '', id) : empty;
        // Correction requests, in person and remote, stay here until the instructor decides in RouteCards or they expire.
        const requestList = requests.length ? `<div data-focus="section:requests"><h3>${t('Labošanas pieprasījumi','Correction requests')} · ${requests.length}</h3>` +
            list(requests.map(p => `<div data-focus="request:${escape(p.incidentId)}"><strong>${escape(p.name || t('Bez vārda','No name'))}</strong><small>${escape([p.record.title, p.group || p.record.group].filter(Boolean).join(' · '))}</small><small>${t('atļauju var dot līdz','permission can be given until')} ${escape(when(p.until))}</small></div>` +
                `<div class="tools"><a class="button primary" data-request="${escape(p.incidentId)}" href="${escape(routeFamily.url('RouteCards', p.record.routeContext, p.record.id) + '&view=permissions')}">${t('Izskatīt pieprasījumu','Review request')}</a></div>`), '') + '</div>' : '';
        return section(t('Gaida izskatīšanu','Awaiting review') + ' · ' + (waiting.length + onServer.length + requests.length), requestList + serverList + (waiting.length || !requests.length ? block('inbox-waiting', waiting) : '')) +
            section(t('Karantīna un drošības notikumi','Quarantine and security events') + ' · ' + quarantine.length,
                `<p class="muted">${t('Šie ieraksti nav iekļauti rezultātos un nav apstiprināti gala vērtējumā. Arhivēšana tikai paslēpj ierakstu šajā ierīcē; tā neapstiprina darbu un nedzēš servera pierādījumus.','These entries are not in results and are not approved for final grading. Archiving hides the local entry only; it does not approve work or delete server evidence.')}</p>` + block('inbox-security', quarantine)) +
            inboxResults() +
            `<details class="card" data-focus="section:archived"${archived.some(x => x.id === selectedCase()) ? ' open' : ''}><summary>${t('Arhivētie ieraksti','Archived entries')} (${archived.length})</summary>${archived.length ? block('inbox-archived', archived) : empty}</details>`;
    }
    function selectedCase() { try { return location.hash.startsWith('#inbox/') ? decodeURIComponent(location.hash.slice(7)) : ''; } catch { return ''; } }
    function inboxResults() {
        const works = model().works.slice().sort((a,b) => (b.updated || 0) - (a.updated || 0));
        // Verified by the server (V5.12.4+), received earlier without that confirmation, or in person.
        const trust = w => w.detail?.trust?.state === 'verified' ? 'verified' : workUntrusted(w, w.row.activity) ? 'unverified' : 'person';
        const trustChip = {verified:`<span class="chip ok">${t('Serverī pārbaudīts','Server verified')}</span>`, unverified:`<span class="chip bad">${t('Bez servera apliecinājuma','No server confirmation')}</span>`, person:''};
        const byActivity = new Map();
        for (const w of works) (byActivity.get(w.row.activity.id) || byActivity.set(w.row.activity.id, []).get(w.row.activity.id)).push(w);
        const href = w => workHref(w.row.activity,w.row.group,w.row.assignment.task,w.id,'inbox');
        const rows = w => `<li data-search="${escape([w.name, w.detail?.pid, w.detail?.receipt, w.row.assignment.title, groupName(w.row.group), w.row.activity.name].filter(Boolean).join(' '))}" data-f-activity="${escape(w.row.activity.id)}" data-f-group="${escape(w.row.group)}" data-f-trust="${trust(w)}" data-focus="work:${escape(w.id)}">` +
            `<div><a class="row-link" href="${escape(href(w))}">${escape(w.name)}</a>${pidChip(w)} ${trustChip[trust(w)]}<small>${escape([w.row.assignment.title,groupName(w.row.group),Number.isFinite(+w.percent) ? w.percent + '%' : ''].filter(Boolean).join(' · '))}</small></div>` +
            `<div class="tools">${actions(href(w),t('Atvērt darbu','Open work'))}</div></li>`;
        const groups = [...new Set(works.map(w => w.row.group))].map(id => ({id, name:groupName(id)})).sort((a,b) => a.name.localeCompare(b.name));
        const acts = [...byActivity.values()].map(items => items[0].row.activity);
        const bar = works.length < 4 ? '' : filterBar('inbox-works', works.length, t('Vārds, ID, kvīts, kartīte vai grupa','Name, ID, receipt, card or group'), [
            {key:'activity', label:t('Aktivitāte','Activity'), first:t('Visas','All'), options:optionsOf(acts)},
            {key:'group', label:t('Grupa','Group'), first:t('Visas','All'), options:optionsOf(groups)},
            {key:'trust', label:t('Uzticamība','Trust'), first:t('Visi','All'), options:`<option value="verified">${t('Serverī pārbaudīti','Server verified')}</option><option value="unverified">${t('Bez servera apliecinājuma','No server confirmation')}</option><option value="person">${t('Klātienē','In person')}</option>`}]);
        return section(t('Saņemtie darbi','Received work') + ' · ' + works.length,
            (works.length ? `<p class="muted">${t('Visi šajā ierīcē saglabātie darbi pa aktivitātēm. «Bez servera apliecinājuma» — attālināti darbi, kas saņemti pirms servera pārbaudes; pirms gala vērtējuma tos pārbaudiet.','All work saved on this device, by activity. «No server confirmation» — remote work received before server checks; review it before final grading.')}</p>` + bar +
                `<div id="inbox-works">${[...byActivity.values()].map((items, i) => `<details class="works-activity" data-filter-group${i === 0 ? ' open' : ''}><summary>${escape(items[0].row.activity.name)} · ${items.length}</summary><ul class="rows">${items.map(rows).join('')}</ul></details>`).join('')}<p class="filter-empty muted" hidden>${t('Nekas neatbilst meklēšanai vai filtram.','Nothing matches the search or filter.')}</p></div>` +
                `<div class="tools">${actions('#results',t('Visi rezultāti','All results'))}</div>` : `<p class="muted">${t('Nav pieņemtu darbu.','No received work.')}</p>`));
    }
    function workPage(kind) {
        const config = {
            assignments: [t('Uzdevumi', 'Assignments'), t('Publicētie uzdevumi un dalībnieku saites.', 'Published assignments and participant links.')],
            inbox: [t('Iesniegumi', 'Submissions'), t('Skenē darbus pēc kārtas. RouteMaster atrod aktivitāti un grupu.', 'Scan submissions in sequence. RouteMaster identifies the activity and group.')],
            incidents: [t('Incidenti', 'Incidents'), t('Atver attiecīgo uzdevumu RouteCards, lai saņemtu un izskatītu pieprasījumus.', 'Open the relevant RouteCards assignment to receive and inspect requests.')],
            simulations: [t('Simulācijas', 'Simulations'), t('Izmēģini uzdevumu tā, kā to redzēs dalībnieks, pirms dod to grupai.', 'Try a task exactly as participants will see it before giving it to a group.')]
        };
        const items = liveActivities().flatMap(activity => activity.groups.flatMap(group => routeSuite.assignments({activity:activity.id,group}).map(assignment => {
            const suffix = keyOf(activity.id,group,assignment.task);
            const cards = toolPath('routecards',activity,group,assignment.task,kind);
            const check = toolPath('routecheck',activity,group,assignment.task,kind);
            const shared = routeData.delivery(activity.id, group, assignment.task), delivery = shared.raw;
            const results = shared.results;
            const pending = results.filter(result => workUntrusted(result, activity) || (activity.finalApproval !== false && !data.final[[suffix,result.id,result.revision].join(':')])).length;
            const learner = !assignment.inactive && /^#task=[\w-]+$/.test(assignment.learner || '') ? 'routewrite/' + assignment.learner : '';
            let detail = assignment.draft ? t('Melnraksts','Draft') : assignment.inactive ? t('Publicēšana apturēta','Unpublished') : t('Publicēts','Published');
            let buttons = '', incidentCount = 0;
            if (kind === 'assignments') buttons = actions(cards+'&view=editor',t('Rediģēt','Edit')) + (learner ? actions(cards+'&view=qr',t('Uzdevumu sākšana','Starting assignments')) + actions(learner,t('Dalībnieka saite','Participant link')) + actions(check,t('Saņemt darbus','Receive submissions')) : '');
            if (kind === 'incidents') {
                const summary = routeSuite.read('incidents:'+suffix);
                // V5.11.2: the count is shown clearly; tasks with incidents come first, the rest are folded away.
                incidentCount = Number.isSafeInteger(summary?.count) ? summary.count : 0;
                detail = incidentCount ? incidentCount + ' ' + (incidentCount === 1 ? t('incidents','incident') : t('incidenti','incidents')) : t('Nav incidentu','No incidents');
                buttons = actions(cards+'&view=transfer',t('Saņemt pieprasījumus','Receive requests')) + actions(cards+'&view=incidents',t('Izskatīt','Inspect'));
            }
            if (kind === 'simulations') buttons = actions(cards+'&view=student',t('Atvērt simulāciju','Open simulation'));
            const info = kind === 'incidents' ? `<small><span class="chip ${incidentCount ? 'bad' : ''} inc-count">${escape(detail)}</span></small>` : `<small>${escape(detail)}</small>`;
            const pick = kind === 'assignments' ? `<label class="sess-pick"><input type="checkbox" data-sess-pick="${escape([activity.id, group, assignment.task].join('|'))}" aria-label="${t('Atzīmēt','Select')} ${escape(assignment.title)}"></label>` : '';
            return {html:`${pick}<div><strong>${escape(assignment.title)}</strong><small>${escape(activity.name)} · ${escape(groupName(group))}</small>${info}</div><div class="tools">${buttons}</div>`,
                search:[assignment.title, activity.name, groupName(group), detail].join(' '), f:{activity:activity.id, group}, incidents:incidentCount};
        })));
        const itemFilter = target => filterBar(target, items.length, t('Uzdevums, aktivitāte vai grupa','Assignment, activity or group'), [
            {key:'activity', label:t('Aktivitāte','Activity'), first:t('Visas','All'), options:optionsOf(data.activities.filter(a => a.groups.length))},
            {key:'group', label:t('Grupa','Group'), first:t('Visas','All'), options:optionsOf(data.groups)}]);
        const receive = kind !== 'inbox' ? '' : section(t('QR skeneris','QR scanner'), `
            <button type="button" class="primary lg" id="scan-start">${routeFamily.icon('scan')}${t('Sākt skenēšanu','Start scanning')}</button>
            <form id="intake" class="intake-code mt-s">
                <label>${t('Īsais kods, kvīts vai saite','Short code, receipt or link')}<input name="code" autocomplete="off" spellcheck="false" autocapitalize="characters" enterkeyhint="go" placeholder="${t('piem., LSTT9','e.g. LSTT9')}"></label>
                <button class="primary">${t('Saņemt','Receive')}</button>
                <label class="intake-photo">${t('vai QR attēls','or QR image')}<input name="photo" type="file" accept="image/*"></label>
            </form>
            <div id="scan-live" class="sc-ov" role="dialog" aria-modal="true" aria-label="${t('Saņemt dalībnieka QR','Receive participant QR')}" hidden>
                <header class="sc-top"><div class="sc-ttl">${routeFamily.logo}<div class="sc-heading"><b>Route<span>Master</span></b>
                    <div class="sc-context"><small>${t('Saņemt dalībnieka QR','Receive participant QR')}</small><span class="sc-count" id="sc-count" hidden></span></div></div></div>
                    <button type="button" class="sc-close" id="scan-stop">${t('Beigt','Finish')}</button></header>
                <div class="sc-stage"><div class="sc-video" id="scan-video"></div><div class="sc-aim" aria-hidden="true"><i></i><i></i><i></i><i></i><b class="sc-beam"></b></div><div class="sc-flash" id="sc-flash" hidden role="status" aria-live="assertive"></div></div>
                <footer class="sc-foot"><div class="sc-prog" id="sc-prog" hidden><i></i></div>
                    <div class="sc-bar"><div class="sc-state" id="sc-state"><span class="sc-dot"></span><span id="sc-text"></span></div><button type="button" class="sc-tool" id="sc-torch" hidden aria-pressed="false">${t('Lukturis','Torch')}</button></div>
                    <div class="sc-list" id="sc-list"></div></footer>
            </div>
            <p class="muted" data-drive-status hidden></p>
            <p id="camera-status" role="status"></p>
            <p id="intake-status" role="status"></p>
            <p class="muted">${t('Parādi iesnieguma, incidenta vai labošanas pieprasījuma QR. Ja kods mainās, turi telefonu kameras priekšā līdz visu daļu saņemšanai.',
                'Show a submission, incident or correction request QR. Keep animated codes in view until all parts are received.')}</p>
            <ol id="scan-log" class="rows" aria-label="${t('Pēdējie skenējumi','Recent scans')}"></ol>`);
        if (kind === 'inbox') { const m = model(); return heading(...config[kind]) + looseNote(m) + receive + '<div id="assignment-list">' + inboxCases(m.requests.sort((a, b) => a.until - b.until)) + '</div>'; }
        if (kind === 'simulations') return heading(...config[kind]) + simulations(items, itemFilter('sim-items'));
        if (kind === 'incidents') {
            const hit = items.filter(i => i.incidents > 0).sort((a, b) => b.incidents - a.incidents), calm = items.filter(i => !i.incidents);
            const total = hit.reduce((n, i) => n + i.incidents, 0);
            return heading(t('Incidenti','Incidents'), t('Darbi, kas apturēti godīgas izpildes dēļ. Atveriet uzdevumu, lai izskatītu.','Work stopped for fair-play reasons. Open the assignment to inspect.')) + '<div id="assignment-list">' +
                section(t('Uzdevumi ar incidentiem','Assignments with incidents'),
                    hit.length ? list(hit, '', 'inc-list') : `<p class="muted">${t('Incidentu nav.','No incidents.')}</p>`).replace('</h2>', ` <span class="chip ${total ? 'bad' : ''}">${total}</span></h2>`) +
                (calm.length ? `<details class="card inc-calm"><summary>${t('Uzdevumi bez incidentiem','Assignments without incidents')} (${calm.length})</summary>${list(calm, '', 'inc-calm-list')}</details>` : '') + '</div>';
        }
        return heading(...config[kind]) + receive + '<div id="assignment-list">' +
            section(t('Aktivitāšu uzdevumi','Activity assignments'),itemFilter('work-list') + (kind === 'assignments' ? sessBar(items.length, 'work').replace(/<label class="sess-filter">[\s\S]*?<\/label>/, '') : '') + '<div data-sess-list="work">' + list(items,t('Vēl nav piesaistītu uzdevumu.','No assignments yet.'),'work-list') + '</div>') + (!items.length ? actions('#activities',t('Atvērt aktivitātes','Open activities')) : '') + '</div>';
    }

    // Simulation works for every RouteCards card, with or without an activity.
    function simulations(items, itemFilter = '') {
        let cards = [];
        try {
            const ws = JSON.parse(localStorage.getItem('routemaster:routecards:v1:v4:workspace') || 'null');
            cards = Object.values(ws?.tasks || {}).filter(card => routeSuite.id(card?.id) && !card.cardId && typeof card.title === 'string')
                .sort((a,b) => (b.created || 0) - (a.created || 0)).slice(0,30);
        } catch { }
        const steps = '<ol class="sim-steps">' + [
            t('Atveriet kartīti dalībnieka skatā — tā ir tā pati lapa, ko dalībnieks atver ar QR (klātienē) vai saiti no ziņas (attālināti).','Open the card in the participant view — the same screen participants open from the QR (in person) or the link in the message (remote).'),
            t('Izej pamācību, aizpildi laukus un iesniedz. Simulācijā vari izlaist pamācību un atstāt tukšus laukus.','Go through the tutorial, fill in fields and submit. In simulation you may skip the tutorial and leave fields empty.'),
            t('Savā telefonā vai jaunā datora logā izmēģiniet ar «Simulācija fiziskā ierīcē» RouteCards dalībnieka skatā.','To try on your phone or in a new computer window, use “Simulation on a real device” in the RouteCards participant view.'),
            t('Simulācija nepublicē uzdevumu un nesūta to dalībniekiem.','A simulation does not publish the task or send it to participants.')
        ].map(x => '<li>' + escape(x) + '</li>').join('') + '</ol>';
        const cardRows = cards.map(card => ({search:card.title + ' ' + (card.group || ''), html:`<div><strong>${escape(card.title)}</strong><small>${card.published ? t('Publicēta','Published') : t('Melnraksts','Draft')}${card.routeContext ? ' · ' + t('piesaistīta aktivitātei','linked to an activity') : ''}</small></div>
            <div class="tools">${actions('routecards/?task=' + encodeURIComponent(card.id) + '&view=student', t('Izmēģināt dalībnieka skatā','Try participant view'))}${actions('routecards/?task=' + encodeURIComponent(card.id) + '&view=editor', t('Rediģēt','Edit'))}</div>`}));
        return section(t('Kā notiek simulācija','How simulation works'), steps) +
            '<div id="assignment-list">' +
            section(t('Aktivitāšu uzdevumi','Activity assignments'), itemFilter + list(items, t('Aktivitātēs vēl nav uzdevumu. Izmēģini kartīti zemāk vai sagatavo uzdevumu aktivitātē.','No activity assignments yet. Try a card below or prepare one in an activity.'), 'sim-items')) +
            section(t('RouteCards kartītes','RouteCards cards'), filterBar('sim-cards', cardRows.length, t('Kartītes nosaukums','Card title')) + list(cardRows, t('Vēl nav nevienas kartītes. Izveido kartīti un ielādē parauga maršrutu (izdomāti dati), lai izmēģinātu.','No cards yet. Create a card and load the sample route (made-up data) to try it.'), 'sim-cards') +
                `<div class="tools">${actions('routecards/?view=editor', t('Izveidot kartīti','Create card'))}${actions('#activities', t('Atvērt aktivitātes','Open activities'))}</div>`) +
            '</div>';
    }
    function refreshInbox() {
        const list = main.querySelector('#assignment-list');
        if (!list || !main.querySelector('#intake')) return;
        // V5.12.7: a background round must not reset what the instructor is looking at — search and filters, opened
        // sections, the highlighted record and the scroll position are kept.
        const values = [...list.querySelectorAll('[data-filter]')].map(c => [c.dataset.filter + '|' + (c.dataset.filterKey || ''), c.value]);
        const label = d => (d.dataset.focus || d.closest('[data-focus]')?.dataset.focus || '') + '|' + (d.querySelector('summary')?.textContent || '').replace(/[\d\s·()]+$/, '');
        const opened = new Set([...list.querySelectorAll('details')].filter(d => d.open).map(label));
        const focused = list.querySelector('.route-focus')?.dataset.focus, y = scrollY;
        const template = document.createElement('template');
        template.innerHTML = workPage('inbox');
        const fresh = template.content.querySelector('#assignment-list');
        for (const d of fresh.querySelectorAll('details')) if (opened.has(label(d))) d.open = true;
        list.replaceWith(fresh);
        // What has just been linked or received is also counted at once in the note above and in the menu.
        const note = main.querySelector('[data-loose-note]'), newNote = template.content.querySelector('[data-loose-note]');
        if (note && newNote) note.replaceWith(newNote); else if (note) note.remove(); else if (newNote) main.querySelector('section').before(newNote);
        for (const [url, n] of Object.entries(navCounts())) {
            const count = document.querySelector(`#nav a[href="#${url}"] .count`);
            if (count) { count.textContent = n; count.classList.toggle('alert', url === 'incidents' && n > 0); }
        }
        for (const [k, v] of values) { const [target, key] = k.split('|'); const c = fresh.querySelector(`[data-filter="${CSS.escape(target)}"]${key ? `[data-filter-key="${CSS.escape(key)}"]` : ':not([data-filter-key])'}`); if (c) c.value = v; }
        for (const target of new Set(values.map(([k]) => k.split('|')[0]))) window.routeFilterApply?.(target);
        if (focused) fresh.querySelector(`[data-focus="${CSS.escape(focused)}"]`)?.classList.add('route-focus');
        scrollTo(0, y);
    }

    function about() {
        const tool = (name, lv, en2) => `<li><strong>${name}</strong> — ${t(lv,en2)}</li>`;
        const dev = routeDev.on() ? `<section class="card dev-card"><h2 id="dev-title" tabindex="-1">${t('Izstrādātāja režīms ieslēgts','Developer mode is on')}</h2>
                <p class="muted">${t('Darbību žurnāls, kļūdas, ierīce, krātuve un rādīšanas palīgi visai Route saimei. Panelis atveras jaunā logā.','Activity log, errors, device, storage and display aids for the whole Route family. The panel opens in a new window.')}</p>
                <div class="tools mt"><button type="button" class="primary" id="dev-open">${t('Atvērt izstrādātāja paneli','Open developer panel')}</button><button type="button" id="dev-off">${t('Izslēgt izstrādātāja režīmu','Turn off developer mode')}</button></div></section>` : '';
        return heading(t('Par rīku','About'),t('Route pārvaldības centrs','Route management center')) + dev +
            '<section class="card about"><a class="about-logo" href="https://cadet.lv/" target="_blank" rel="noopener" aria-label="cadet.lv"><i class="cadet-mark lg" aria-hidden="true"></i></a><p class="lead">'+
            t('RouteMaster ir vadītāja darba vieta topogrāfijas un orientēšanās nodarbībām. Tajā sagatavo aktivitāti un grupu, izveido uzdevumu, saņem dalībnieku darbus un apstiprina rezultātus. Dalībniekiem RouteMaster nav jāatver — viņi saņem uzdevuma QR vai īso kodu un strādā savā telefonā.',
              'RouteMaster is the instructor workspace for topography and orienteering sessions. Prepare an activity and group, create a task, receive participant work and approve results. Participants never open RouteMaster; they receive a task QR or short code and work on their own phone.')+
            `</p><dl class="mt"><dt>${t('Versija','Version')}</dt><dd>RouteMaster V${ROUTE_FAMILY_VERSION}</dd>
                <dt>${t('Izstrādātājs','Developer')}</dt><dd><a href="https://cadet.lv/" target="_blank" rel="noopener">CADET.LV</a></dd>
                <dt>${t('Darba vide','Workspace')}</dt><dd>${routeDrive.account().live ? 'Google · ' + escape(routeDrive.account().email) : t('Lokāli šajā pārlūkā','Local in this browser')}</dd></dl>
                <div class="row mt">${actions('#guide',t('Atvērt ceļvedi','Open the guide'))}${actions('#privacy',t('Privātuma politika','Privacy policy'))}</div></section>` +
            section(t('Route saimes rīki','Route family tools'), '<ul class="sim-steps">' +
                tool('RouteMaster','vadības centrs: aktivitātes, grupas, saņemšana, rezultāti, simulācijas, kopijas.','control center: activities, groups, receiving, results, simulations, backups.') +
                tool('RouteCards','maršruta kartīšu sagatavošana, publicēšana, incidenti un labošanas atļaujas.','route card preparation, publishing, incidents and correction permissions.') +
                tool('RouteCheck','iesniegumu saņemšana, vērtēšana un rezultāta QR dalībniekam.','receiving submissions, grading and result QR for participants.') +
                tool('RouteWrite','dalībnieka vide kartītes aizpildīšanai telefonā; pieteikšanās nav vajadzīga.','participant view for filling in the card on a phone; no sign-in needed.') +
                (routeFamily.tools.find(x => x[0] === 'RouteGo')[1]
                    ? tool('RouteMap Studio','kartes, kontrolpunkti, maršruti un druka.','maps, controls, routes and printing.') + tool('RouteGo','orientēšanās distances dabā: KP zīmes, starta kods, atzīmes bez interneta un rezultāti.','orienteering courses in the field: control signs, start code, marks without internet and results.') + (labPath ? tool('RouteLab','topogrāfijas treniņi, pašpārbaude un vadītāja uzdoti darbi.','topography training, self-check and work assigned by the instructor.') : tool('RouteLab','izstrādē: treniņi.','in development: training.'))
                    : tool('RouteGo · RouteLab · RouteMap','izstrādē: orientēšanās distance, treniņi un karšu modulis.','in development: orienteering course, training and map module.')) + '</ul>' + toolCards(true)) +
            section(t('Kur glabājas dati','Where data is stored'),
                '<p>'+t('Lokāli: visi vadītāja dati glabājas tikai šī pārlūka atmiņā. Google: tie paši dati tiek šifrēti ar tavu sinhronizācijas paroli un saglabāti tavā Google Drive slēptajā lietotnes mapē, lai tos redzētu citās tavās ierīcēs. CADET.LV šos datus neredz un nesaņem. Kājenē vienmēr redzams pašreizējais stāvoklis.',
                  'Local: all instructor data stays in this browser only. Google: the same data is encrypted with your sync password and stored in your Google Drive hidden app folder so your other devices can use it. CADET.LV cannot see or receive this data. The footer always shows the current state.')+'</p><div class="tools">'+
                actions(withAccounts() ? '#account' : '#settings',t('Darba vide un Google Drive','Workspace and Google Drive'))+actions('#data',t('Dati un kopija','Data and backup'))+'</div>') +
            section(t('Saziņa','Contact'),'<p>'+t('Jautājumi un kļūdu ziņojumi','Questions and bug reports')+' · <a href="mailto:cadet.latvia@gmail.com">cadet.latvia@gmail.com</a></p>');
    }

    function privacy() {
        const p = (lv, en2) => '<p>' + t(lv, en2) + '</p>';
        const ul = items => '<ul class="sim-steps">' + items.map(([lv,en2]) => '<li>' + t(lv,en2) + '</li>').join('') + '</ul>';
        return heading(t('Privātuma politika','Privacy policy'), 'RouteMaster · RouteCards · RouteCheck · RouteWrite · V' + ROUTE_FAMILY_VERSION) +
            section(t('Kas apstrādā datus','Who processes data'),
                p('Route rīkus izstrādā CADET.LV (cadet.latvia@gmail.com). Rīki darbojas tavā pārlūkā. Vadītāja dati un rezultāti glabājas tavā ierīcē (un, ja izvēlies, tavā Google Drive). CADET.LV serveri izmanto tikai īsajiem kodiem un attālinātajai izpildei — sk. sadaļu «Serveris».',
                  'Route tools are developed by CADET.LV (cadet.latvia@gmail.com). The tools run in your browser. Instructor data and results stay on your device (and, if you choose, in your Google Drive). The CADET.LV server is used only for short codes and remote work — see “Server”.') +
                p('Vadītājs, kurš izmanto rīku nodarbībā, nosaka, kādus dalībnieku datus ievāc, un atbild par to glabāšanu savā ierīcē un kontā.',
                  'The instructor using the tool in a session decides which participant data is collected and is responsible for storing it on their device and account.')) +
            section(t('Kādus datus izmanto','What data is used'), ul([
                ['Vadītāja vārds, aktivitātes, grupas, dalībnieku saraksts (var lietot anonīmus kodus), kartītes, iestatījumi un šifrēšanas atslēgas.','Instructor name, activities, groups, participant roster (anonymous codes allowed), cards, settings and encryption keys.'],
                ['Dalībnieka norādītais vārds, grupa un vadītājs, atbildes, punkti, vērtējums un darba laiki.','Participant name, group and instructor as entered, answers, points, grade and work times.'],
                ['Godīgas izpildes notikumi un lauku aizpildes secība, ja vadītājs tos ieslēdz kartītē. Ievadītās vērtības žurnālā netiek rakstītas.','Fair-play events and field order if the instructor enables them on the card. Entered values are not written to that log.'],
                ['Ar Google pieslēgšanos: Google konta ID, e-pasts, vārds un profila bilde. Vārds un bilde tiek rādīti tikai pašreizējā cilnē un netiek sinhronizēti.','With Google sign-in: Google account ID, email, name and profile picture. Name and picture are shown in the current tab only and are not synced.']
            ])) +
            section(t('Kur dati glabājas','Where data is stored'), ul([
                ['Pārlūka lokālajā glabātuvē šajā ierīcē. Tā ir kopīga visiem Route rīkiem šajā pārlūka profilā un nav drošības robeža starp vairākiem cilvēkiem vienā profilā.','In browser local storage on this device. It is shared by all Route tools in this browser profile and is not a security boundary between several people using the same profile.'],
                ['Ja izvēlies Google: šifrētā veidā (AES-GCM, atslēga no tavas sinhronizācijas paroles) tava Google Drive slēptajā lietotnes mapē, pa vienam failam katrai ierīcei. Paroli nekur nesūta; bez tās kopiju atvērt nevar.','If you choose Google: encrypted (AES-GCM, key derived from your sync password) in your Google Drive hidden app folder, one file per device. The password is never sent; without it the copy cannot be opened.'],
                ['Dalībnieka melnraksts paliek dalībnieka telefonā. Darbs vadītājam tiek nodots šifrētā QR kodā vai saitē.','A participant draft stays on the participant phone. Work reaches the instructor in an encrypted QR code or link.'],
                ['Rezerves kopijas (.routebackup) tiek saglabātas tur, kur tu tās lejupielādē.','Backups (.routebackup) are stored wherever you download them.']
            ])) +
            (typeof routeLicenceCard === 'undefined' ? '' : section(t('Licenču serveris (testa vide)','Licence server (test environment)'), ul([
                ['Ja pieslēdzies RouteMaster, serveris glabā RouteMaster konta numuru, Google konta ID, e-pastu, izmēģinājuma un licences termiņus, izmantotos aktivizācijas kodus, pēdējās pieslēgšanās laiku un izmaiņu žurnālu. Dalībnieku, karšu, uzdevumu un rezultātu tur nav.','If you sign in to RouteMaster, the server keeps the RouteMaster account number, the Google account ID, e-mail, trial and licence dates, used activation codes, the time of the last sign-in and a log of changes. It has no participants, maps, tasks or results.'],
                ['Pieslēgšanās sesija beidzas pēc stundas vai izrakstoties. Pieprasījumu skaita ierobežošanai serveris īsu laiku glabā adreses jaucējvērtību, nevis pašu adresi. Datubāzei ir nakts rezerves kopijas, ko glabā līdz 35 dienām, mēneša pirmo gadu.','The sign-in session ends after an hour or when you sign out. To limit the number of requests the server keeps a hash of the address for a short time, not the address itself. The database has nightly backup copies kept for up to 35 days, the first of each month for a year.'],
                ['Ierīcē glabājas tavs vārds un e-pasts no Google konta, parakstīta licences apliecība un atļauja izdot jaunus uzdevumus. Tās nav rezerves kopijā, Google Drive, uzdevumos un saitēs. Dalībnieku lapas licenču serveri neizmanto.','The device keeps your name and e-mail from the Google account, a signed licence certificate and a permission to issue new tasks. They are not in backups, Google Drive, tasks or links. Participant pages do not use the licence server.']
            ]))) +
            // V5.11.7: what the CADET.LV server (Google Apps Script) receives and keeps.
            section(t('Serveris: īsie kodi un attālinātā izpilde','Server: short codes and remote work'), ul([
                ['CADET.LV serveris (Google Apps Script) glabā tikai to, kas jau būtu QR kodā: uzdevuma saiti un šifrētus darbus, incidentus un pieprasījumus. Darbus var atšifrēt tikai vadītājs; serveris redz tikai veidu (darbs, incidents, pieprasījums, darba sākums), laikus un kontrolsummu. Kontu, atklātu vārdu un IP adrešu tur nav.','The CADET.LV server (Google Apps Script) keeps only what a QR code would hold: the task link and encrypted work, incidents and requests. Only the instructor can decrypt the work; the server sees only the kind (work, incident, request, start), times and a checksum. No accounts, readable names or IP addresses.'],
                ['Īsie kodi derīgi līdz 30 minūtēm (uzdevuma kods ~12 stundas, attālinātā uzdevuma saite līdz 30 dienām). Attālinātās iesūtnes derīgas 14 dienas; darbs tiek dzēsts, tiklīdz RouteMaster to saņēmis un saglabājis.','Short codes are valid up to 30 minutes (task code ~12 hours, remote task link up to 30 days). Remote inboxes last 14 days; work is deleted as soon as RouteMaster has received and saved it.'],
                ['Attālinātai grupai RouteCards nodod serverim kartītes vērtēšanas datus (pareizās atbildes un pielaides). Pēc iesniegšanas dalībnieka ierīce nosūta atbildes ar dalībnieka ID (bez vārda, grupas un skolas), un serveris atdod kopsavilkumu (procenti, līmenis, lauku kodi, bez pareizajām atbildēm). Vērtēšanas dati un kopsavilkumi tiek dzēsti pēc 30 dienām.','For a remote group RouteCards gives the server the card’s grading data (correct answers and tolerances). After submitting, the participant’s device sends the answers with a participant ID (no name, group or school) and the server returns the summary (percent, level, field codes, no correct answers). Grading data and summaries are deleted after 30 days.'],
                ['E-pasta paziņojumiem serveris glabā tavu apstiprināto e-pastu (pie iesūtnes) un tikai jaucējvērtības apstiprināšanai. Vēstulēs nav darba satura, vārdu vai saišu uz darbu.','For e-mail notices the server keeps your confirmed address (with the inbox) and only hashes for confirmation. The e-mails contain no work content, names or links to work.']
            ])) +
            section(t('Trešās puses','Third parties'), ul([
                ['GitHub Pages piegādā rīka lapas (tīmekļa servera žurnāli pēc GitHub noteikumiem).','GitHub Pages delivers the tool pages (web server logs under GitHub terms).'],
                ['Google Identity un Google Drive API — tikai, ja pieslēdzies ar Google.','Google Identity and Google Drive API — only if you sign in with Google.'],
                ['Google Apps Script (CADET.LV servera mitināšana) — tikai īsajiem kodiem un attālinātajai izpildei.','Google Apps Script (hosting of the CADET.LV server) — only for short codes and remote work.'],
                ['Kamera tiek izmantota tikai QR skenēšanai ierīcē; attēli netiek saglabāti vai sūtīti. Sīkdatnes izsekošanai un reklāmai netiek izmantotas.','The camera is used only to scan QR codes on the device; images are not stored or sent. No tracking or advertising cookies are used.']
            ])) +
            section(t('Glabāšanas laiks un dzēšana','Retention and deletion'),
                p('Dati glabājas, līdz tos izdzēš vadītājs: rīka sadaļā “Dati un kopija”, notīrot pārlūka vietnes datus vai izdzēšot RouteMaster lietotnes datus Google Drive iestatījumos (Pārvaldīt lietotnes). Google piekļuvi var atsaukt Google konta drošības iestatījumos. Atvienojot Google Drive, vietējie dati paliek.',
                  'Data stays until the instructor deletes it: under “Data and backup”, by clearing site data in the browser, or by deleting RouteMaster app data in Google Drive settings (Manage apps). Google access can be revoked in Google account security settings. Disconnecting Google Drive keeps local data.') +
                p('Dalībnieks var lūgt vadītāju izdzēst savu darbu. Jautājumi par rīku: cadet.latvia@gmail.com.',
                  'Participants may ask their instructor to delete their work. Questions about the tool: cadet.latvia@gmail.com.') +
                '<div class="tools">' + actions('#data',t('Dati un kopija','Data and backup')) + actions('#settings',t('Darba vide','Workspace')) + '</div>');
    }

    function editData(change) {
        const next = structuredClone(data);
        change(next);
        routeSuite.write('master', next);
        data = next;
    }

    function toolPath(path, activity, group, task, returnView) {
        if (!group || !activity.groups.includes(group)) return path + '/';
        const params = new URLSearchParams({ activity: activity.id, group });
        if (task) params.set('task', task);
        if (returnView) params.set('return', returnView);
        return path + '/?' + params;
    }

    // «Jauna aktivitāte» or «Jauna grupa» in RouteCards brings its card here (?card=<id>): it stays chosen until a group gets it.
    const broughtCard = m => { const id = routeSuite.id(new URLSearchParams(location.search).get('card')); return m.cards.find(r => r.id === id && String(r.title || '').trim()) || null; };
    const broughtNote = (m, text) => { const card = broughtCard(m); return card ? `<div class="notice" data-brought-card="${escape(card.id)}"><span><b>${t('Kartīte','Card')}: ${escape(card.title)}.</b> ${text}</span></div>` : ''; };
    // RouteCards also brings the mode the leader has already chosen there (?mode=person|remote). It only sets the first choice
    // of a new activity; the activity itself stays the one place where the mode is kept.
    const broughtMode = () => { const mode = new URLSearchParams(location.search).get('mode'); return ['person', 'remote'].includes(mode) ? mode : ''; };
    const modeClash = (m, activity) => broughtMode() && broughtCard(m) && (broughtMode() === 'remote') !== (activity.remote === true)
        ? `<div class="notice warn" data-mode-clash><span>${t('Jūs izvēlējāties','You chose')} <b>${broughtMode() === 'remote' ? t('attālinātu izpildi','remote work') : t('izpildi klātienē','work in person')}</b>, ${t('bet šī aktivitāte notiek','but this activity runs')} <b>${activity.remote === true ? t('attālināti','remotely') : t('klātienē','in person')}</b>. ${t('Izveidojiet jaunu aktivitāti vai mainiet izpildes veidu zemāk iestatījumos.','Create a new activity or change the mode in the settings below.')}</span>${actions('#activities', t('Jauna aktivitāte','New activity'))}</div>` : '';
    function activities() {
        const m = model();
        return heading(t('Aktivitātes', 'Activities'), t('Aktivitāte ir apmācību pasākums: tajā apvieno grupas, uzdevumus un rezultātus. Kartīte ir atkārtoti izmantojams uzdevums RouteCards bibliotēkā. Kad kartīti dod grupai un publicē, grupa saņem savu QR, saiti un īso kodu, un tās darbi kļūst par rezultātiem.', 'An activity is a training event that brings together groups, assignments and results. A card is a reusable assignment in the RouteCards library. When you give a card to a group and publish it, the group gets its own QR, link and short code, and its work becomes results.')) +
            looseNote(m) + broughtNote(m, t('Izveido jaunu aktivitāti un izvēlies, vai tā notiek klātienē vai attālināti, vai atver esošu. Kad pievienosi grupu, kartīte jau būs izvēlēta.','Create a new activity and choose whether it is in person or remote, or open an existing one. When you add a group, the card is already chosen.')) +
            section(t('Aktivitāšu saraksts', 'Activity list'), filterBar('activity-list', liveActivities().length, t('Aktivitāte vai grupa','Activity or group')) + (() => {
                // V5.12.9: newest first (creation time; older records by their stored order). Active and prepared are shown;
                // completed ones (every group's sessions ended or unpublished, nothing chosen and waiting) are folded below.
                // Archived activities stay in «Arhīvs», never here. Search covers both parts.
                const order = liveActivities().map((a, i) => [a, i]).sort((x, y) => ((+y[0].created || 0) - (+x[0].created || 0)) || (y[1] - x[1])).map(([a]) => a);
                const done = activity => activity.groups.length > 0 && activity.groups.every(g => {
                    const rows = m.rows.filter(r => r.activity.id === activity.id && r.group === g);
                    // A group without sessions (also one with a chosen card not started yet) is prepared, not completed.
                    return rows.length && rows.every(r => ['ended','off'].includes(sessState(r)));
                });
                const item = activity => {
                    const rows = m.rows.filter(r => r.activity.id === activity.id), works = rows.flatMap(r => r.results), avg = avgOf(works);
                    return {search:activity.name + ' ' + activity.groups.map(groupName).join(' '), html:`<label class="act-pick"><input type="checkbox" data-act-pick="${activity.id}" aria-label="${t('Atzīmēt','Select')} ${escape(activity.name)}"></label><div class="act-main"><strong>${escape(activity.name)}</strong><small>${activity.groups.length} ${t('grupas', 'groups')} · ${rows.length} ${t('uzdevumi','assignments')} · ${works.length} ${t('darbi','works')}${avg === null ? '' : ' · ' + t('vidēji','avg') + ' ' + avg + '%'}</small>
                    <small>${activity.groups.map(g => escape(groupName(g))).join(', ')}</small></div>${actions(activityPath(activity.id), t('Atvērt', 'Open'))}`};
                };
                const current = order.filter(a => !done(a)), finished = order.filter(done);
                return `<div id="activity-list">` + list(current.map(item), finished.length ? t('Visas aktivitātes ir pabeigtas — skatiet zemāk.','All activities are completed — see below.') : t('Aktivitāšu vēl nav. Izveido pirmo zemāk.', 'No activities yet. Create the first one below.')) +
                    (finished.length ? `<details class="act-finished" data-filter-group><summary>${t('Pabeigtās aktivitātes','Completed activities')} · ${finished.length}</summary>${list(finished.map(item), '')}</details>` : '') +
                    `<p class="filter-empty muted" hidden>${t('Nekas neatbilst meklēšanai.','Nothing matches the search.')}</p></div>`;
            })() +
                (liveActivities().length ? `<div class="tools mt"><button type="button" id="act-archive-picked" disabled>${t('Arhivēt atzīmētās','Archive selected')}</button></div>` : '')) +
            section(t('Jauna aktivitāte', 'New activity'), `<p class="muted">${goPath || labPath ? t('Pēc saglabāšanas pievieno grupu un dod tai darbu.','After saving, add a group and give it work.') : t('Pēc saglabāšanas atver aktivitāti, pievieno grupas un sagatavo kartīti.','After saving, open the activity, add groups and prepare a card.')}</p><form id="activity">${field('name', t('Nosaukums', 'Name'))}
                ${goPath || labPath ? `<p class="muted" id="activity-tools">${t('Vienā aktivitātē grupai var dot dažādus darbus:','In one activity a group can get different work:')} ${['RouteCards', goPath && 'RouteGo', labPath && 'RouteLab'].filter(Boolean).map(name => `<b>${name}</b> – ${({RouteCards:t('kartīte','a card'), RouteGo:t('distance','a course'), RouteLab:t('treniņa darbs','training work')})[name]}`).join(', ')}. ${t('Izvēlies pie grupas, kad aktivitāte ir saglabāta.','Choose it at the group once the activity is saved.')}</p>` : `<label>${t('Rīks', 'Tool')}<select name="tool"><option value="RouteCards">RouteCards</option><option disabled>RouteGo · ${t('izstrādē', 'in development')}</option>${mapPath ? '' : `<option disabled>RouteMap · ${t('izstrādē', 'in development')}</option>`}<option disabled>RouteLab · ${t('izstrādē', 'in development')}</option></select></label>`}
                <label class="master-check"><input name="finalApproval" type="checkbox" checked>${t('Apstiprināt gala vērtējumu', 'Require final approval')}</label>
                ${modeFields(broughtMode() ? { remote: broughtMode() === 'remote' } : null)}${saveButton()}</form>`) +
            archiveSection();
    }
    function archiveSection() {
        const archived = data.activities.filter(a => a.archived);
        if (!archived.length) return '';
        return `<details class="card"><summary><strong>${t('Arhīvs','Archive')} · ${archived.length}</strong></summary>
            <p class="muted mt-s">${t('Arhivētās aktivitātes nav redzamas sarakstos, pārskatā un rezultātos. Atjauno, lai ar tām strādātu, vai dzēs neatgriezeniski.','Archived activities are hidden from lists, overview and results. Restore to work with them or delete permanently.')}</p>
            ${list(archived.map(a => `<div><strong>${escape(a.name)}</strong><small>${t('Arhivēta','Archived')} ${escape(new Date(a.archived).toLocaleDateString(en ? 'en-GB' : 'lv-LV'))} · ${a.groups.length} ${t('grupas','groups')}</small></div>
                <div class="tools"><button type="button" data-restore-activity="${a.id}">${t('Atjaunot','Restore')}</button><button type="button" class="danger" data-delete-activity="${a.id}">${t('Dzēst neatgriezeniski…','Delete permanently…')}</button></div>`), '')}</details>`;
    }

    function activityPage(activity, group) {
        const m = model();
        if (activity.archived) return actions('#activities', t('Visas aktivitātes', 'All activities')) + section(activity.name, `<p class="muted">${t('Šī aktivitāte ir arhivēta. Atjauno to sadaļā «Aktivitātes» → «Arhīvs».','This activity is archived. Restore it in Activities → Archive.')}</p>`) + archiveSection();
        const validGroup = activity.groups.includes(group) ? group : activity.groups[0];
        const assigned = new Set(activity.groups);
        const candidates = data.groups.filter(item => !assigned.has(item.id));
        const rows = m.rows.filter(r => r.activity.id === activity.id), works = rows.flatMap(r => r.results), avg = avgOf(works);
        const links = activity.groups.map(id => `<a class="button ${id === validGroup ? 'selected' : ''}" href="${activityPath(activity.id, id)}">${escape(groupName(id))}</a>`).join('');
        const groupRows = rows.filter(r => r.group === validGroup);
        // No return view: the tools then offer “Back to activity in RouteMaster”.
        const origin = '';
        return actions('#activities', t('Visas aktivitātes', 'All activities')) +
            `<section class="hero"><div class="row"><span class="chip">${activity.groups.length} ${t('grupas','groups')}</span><span class="chip">${rows.length} ${t('uzdevumi','assignments')}</span>${activity.finalApproval === false ? '' : `<span class="chip">${t('Gala vērtējumu apstiprina vadītājs','Instructor approves final grade')}</span>`}</div>
                <h1 class="mt-s">${escape(activity.name)}</h1><p class="meta">${works.length} ${t('saņemti darbi','works received')}${avg === null ? '' : ' · ' + t('vidējais rezultāts','average') + ' ' + avg + '%'}</p>
                <div class="actions">${validGroup && groupRows.length ? `<a class="button primary lg" href="${escape(toolPath('routecards', activity, validGroup, groupRows.at(-1).assignment.task) + '&view=qr')}">${routeFamily.icon('play')}${t('Atvērt uzdevuma lapu','Open the assignment page')}</a>` : ''}<a class="button lg" href="#inbox">${routeFamily.icon('scan')}${t('Saņemt darbus','Receive work')}</a><a class="button lg" href="#results">${routeFamily.icon('results')}${t('Visi rezultāti','All results')}</a></div></section>` +
            modeClash(m, activity) + broughtNote(m, validGroup ? t('Pievieno jaunu grupu vai izvēlies esošu un zemāk spied «Atvērt uzdevuma lapu».','Add a new group or choose an existing one, then press “Open the assignment page” below.') : t('Tagad pievieno grupu.','Now add a group.')) +
            section(t('Aktivitātes iestatījumi','Activity settings'),
                `<p class="muted">${t('Iestati izpildes veidu (klātienē vai attālināti), kanālu un saites termiņu pirms kartītes došanas grupai — tie attiecas uz uzdevumiem, ko publicē pēc saglabāšanas.','Change the name or approval. When the activity is over, archive it — it disappears from lists and results but can be restored.')}</p>
                <form data-activity="${activity.id}" class="mt"><label>${t('Nosaukums', 'Name')}<input required maxlength="120" name="name" value="${escape(activity.name)}"></label>
                <label class="master-check"><input name="finalApproval" type="checkbox" ${activity.finalApproval === false ? '' : 'checked'}>${t('Gala vērtējumu apstiprina vadītājs','Instructor approves final grade')}</label>
                ${modeFields(activity)}${saveButton()}</form>`) +
            section(t('Grupas', 'Groups'), (links ? `<div class="tools">${links}</div>` : `<p class="muted">${t('Aktivitātei vēl nav grupu. Pievieno grupu, lai tai dotu kartīti.','No groups yet. Add a group to give it a card.')}</p>`) + (candidates.length
                ? `<form id="assign" class="mt"><label>${t('Esoša grupa', 'Existing group')}<select name="group"><option value="">${t('— izvēlies —','— choose —')}</option>${selections(candidates)}</select></label><span class="or muted">${t('vai','or')}</span><label>${t('Jauna grupa', 'New group')}<input name="newGroup" maxlength="120" placeholder="${t('piem., 9.c vai E24-3/4','e.g. 9c or E24-3/4')}"></label><button class="primary" type="submit">${t('Pievienot grupu','Add group')}</button></form>`
                : `<form id="assign" class="mt"><label>${t('Jauna grupa', 'New group')}<input name="newGroup" maxlength="120" required placeholder="${t('piem., 9.c vai E24-3/4','e.g. 9c or E24-3/4')}"></label><button class="primary" type="submit">${t('Pievienot grupu','Add group')}</button></form>`) +
                `<p class="hint">${t('Grupa ir klase vai vienība, kas pilda uzdevumu. Pēc pievienošanas zemāk izvēlies «Dot grupai kartīti».','A group is the class or unit doing the task. After adding it, choose “Give the group a card” below.')}</p>`, 'activity-groups') +
            (validGroup ? section(groupName(validGroup) + ' · ' + t('kartītes un rezultāti','cards and results'),
                `<p class="muted mode-summary">${t('Izpildes veids','Mode')}: <b>${activity.remote === true ? t('Attālināti','Remote') : t('Klātienē','In person')}</b>${activity.remote === true && activity.until ? ' · ' + t('saite derīga līdz','link valid until') + ' ' + escape(activity.until.split('-').reverse().join('.')) : ''} · ${t('maina sadaļā «Aktivitātes iestatījumi» augstāk','change in «Activity settings» above')}</p>` +
                groupFlow(activity, validGroup, groupRows, m) +
                (groupRows.length ? sessBar(groupRows.length, 'grp') + '<div class="dash-list" data-sess-list="grp">' + groupRows.map(row => rowLine(row, origin, false) + startsBlock(row)).join('') + '</div>'
                    : chosenCard(activity, validGroup, groupRows, m) ? '' : `<p class="muted">${t('Šai grupai vēl nav kartītes. Izvēlieties kartīti un spiediet «Izmantot šo kartīti» (vai izveidojiet jaunu), tad «Atvērt uzdevuma lapu» — tur iestata laiku un spiež «Sākt».','This group has no card yet. Choose a card and press “Use this card” (or create a new one), then “Open the assignment page” — set the time there and press “Start”.')}</p>`) +
                (() => { const ws = resultWorks(m).filter(w => w.row.activity.id === activity.id && w.row.group === validGroup); return ws.length ? `<h3 class="mt">${t('Grupas rezultāti','Group results')} · ${ws.length}</h3>` + workTable(ws, true) : ''; })() + goBlock(activity, validGroup) + labBlock(activity, validGroup), 'group:' + validGroup) : '') +
            section(t('Arhivēšana','Archive'), `<p class="muted">${t('Kad aktivitāte beigusies, arhivē to — tā pazūd no sarakstiem un rezultātiem, bet to var atjaunot.','When the activity is over, archive it — it disappears from lists and results but can be restored.')}</p>
                <div class="tools mt"><button type="button" data-archive-activity="${activity.id}">${t('Arhivēt aktivitāti','Archive activity')}</button></div>`);
    }

    // V5.9.2: the path of one group in an activity, step by step, and giving the group a card
    // from the RouteCards library (reusable) or a new one. Terms: activity → group → card → published assignment → results.
    // V5.11.3: «Izmantot šo kartīti» only saves the choice; the RouteCards page is opened with a separate, clear button.
    // The card becomes the group's own (a draft) when that page opens, so until then it is «chosen», not «given».
    const cardLibrary = m => m.cards.filter(r => !r.retake && String(r.title || '').trim())
        .sort((a, b) => String(a.title).localeCompare(String(b.title), 'lv'));
    const usedCards = groupRows => new Set(groupRows.map(r => r.card?.cardId || r.card?.id));
    function chosenId(activity, group, groupRows, m) {
        const brought = broughtCard(m);
        return brought && !usedCards(groupRows).has(brought.id) ? brought.id : routeSuite.read('chosen-card:' + routeSuite.suffix({ activity: activity.id, group })) || '';
    }
    function chosenCard(activity, group, groupRows, m) {
        const id = chosenId(activity, group, groupRows, m);
        return !usedCards(groupRows).has(id) && cardLibrary(m).find(r => r.id === id) || null;
    }
    // The other way to a card: a map from RouteMap. The activity and the group travel in the address, so the card made
    // there comes back to this group. Only in a build that has RouteMap.
    const mapPath = routeFamily.tools.find(([name]) => name === 'RouteMap')?.[1];
    // RouteGo (apps/go): courses of the group with their results. Archived or deleted activities are left out like in the card results.
    const goPath = routeFamily.tools.find(([name]) => name === 'RouteGo')?.[1];
    const goContext = () => ({ t, escape, final: data.final, place: ({ activity, group }) => { const found = data.activities.find(a => a.id === activity && !a.archived); return found ? found.name + ' · ' + groupName(group) : null; } });
    function goBlock(activity, group) {
        if (!goPath) return '';
        return `<div class="go-group mt" data-focus="go:${escape(group)}"><h3>${t('Orientēšanās distances','Orienteering courses')}</h3>
            <p class="muted">${t('Distanci sagatavo rīkā RouteGo no RouteMap Studio kartes un tur izdod šai grupai.','A course is prepared in RouteGo from a RouteMap Studio map and issued to this group there.')}</p>
            <div class="tools"><a class="button" href="${escape(toolPath('routego', activity, group))}">${routeFamily.icon('route')}${t('Izvēlēties distanci','Choose a course')}</a></div>${routeGoMaster.group(activity.id, group, goContext())}</div>`;
    }
    // RouteLab (apps/lab-lead): the same way to give work from the group. Only in a build that has it.
    const labPath = typeof routeLabMaster === 'undefined' ? null : routeFamily.tools.find(([name]) => name === 'RouteLab')?.[1];
    function labBlock(activity, group) {
        if (!labPath) return '';
        const given = routeLabMaster.tasks().filter(x => x.task.activity === activity.id && x.task.group === group).map(record => ({ record, works: routeLabMaster.results(record.task.id) }));
        const average = ({ record, works }) => Math.round(works.reduce((sum, w) => sum + routeLabMaster.pct(routeLab.grade(record, w.result)), 0) / works.length);
        return `<div class="lab-group mt" data-focus="lab:${escape(group)}"><h3>${t('RouteLab treniņi','RouteLab training')}</h3>
            <p class="muted">${t('Darbu sagatavo rīkā RouteLab; aktivitāte un grupa tur jau ir izvēlēta.','The work is prepared in RouteLab; the activity and the group are already chosen there.')}</p>
            <div class="tools"><a class="button" href="${escape(toolPath('routelab-lead', activity, group))}#new">${routeFamily.icon('plus')}${t('Uzdot RouteLab darbu','Assign RouteLab work')}</a></div>
            ${given.length ? list(given.map(x => `<div><a class="row-link" href="routelab-lead/#task=${escape(x.record.task.id)}">${escape(x.record.task.title)}</a><small>${x.works.length} ${t('rezultāti','results')}${x.works.length ? ' · ' + t('vidēji','avg') + ' ' + average(x) + '%' : ''}</small></div>`), '') : ''}</div>`;
    }
    function mapChoice(activity, group) {
        if (!mapPath || typeof routeMapStore === 'undefined') return '';
        const maps = routeMapStore.create({ storage: localStorage }).list().filter(e => e.state === 'ok' && e.value.status === 'active').map(e => e.value);
        return `<form id="give-map" class="give-card give-map" data-activity="${escape(activity.id)}" data-group="${escape(group)}">
                <p class="give-card-title"><b>${t('Sagatavot kartīti no kartes','Prepare a card from a map')}</b> <span class="muted">${t('Maršrutu atliek kartē rīkā RouteMap. Kad to nodod RouteCards, kartīte uzreiz ir šai grupai.','The route is placed on a map in RouteMap. When you send it to RouteCards, the card is already for this group.')}</span></p>
                ${maps.length ? `<label>${t('Esoša RouteMap karte','Existing RouteMap map')}<select name="map">${maps.map(p => `<option value="${escape(p.id)}">${escape(p.name)}</option>`).join('')}</select></label><button type="submit">${t('Izmantot šo karti','Use this map')}</button>` : `<p class="muted">${t('RouteMap vēl nav nevienas kartes.','No maps in RouteMap yet.')}</p>`}
                <a class="button" href="${escape(toolPath('routemap', activity, group) + '&new=1')}">${routeFamily.icon('plus')}${t('Jauna karte','New map')}</a>
            </form>`;
    }

    function groupFlow(activity, group, groupRows, m) {
        const chosen = chosenCard(activity, group, groupRows, m), selected = chosenId(activity, group, groupRows, m);
        const live = groupRows.filter(r => r.live), received = groupRows.reduce((n, r) => n + r.results.length, 0);
        const pending = groupRows.reduce((n, r) => n + r.pending, 0);
        const steps = [
            [true, t('Grupa','Group'), escape(groupName(group))],
            [groupRows.length > 0, t('Kartīte','Card'), groupRows.length ? escape(groupRows.map(r => r.assignment.title || r.card?.title || '').filter(Boolean).join(', ')) : chosen ? escape(chosen.title) + ' · ' + t('izvēlēta, uzdevums vēl jāsagatavo','chosen, the task is still to be prepared') : t('vēl nav','not yet')],
            [live.length > 0, t('Sākts','Started'), live.length ? (activity.remote === true ? t('ziņa ar saiti gatava','message with the link ready') : t('QR, saite un īsais kods gatavi','QR, link and short code ready')) : groupRows.some(r => r.assignment.draft) ? t('uzdevums sagatavots, vēl nav sākts','the task is prepared, not started yet') : t('vēl nav','not yet')],
            [received > 0, t('Darbi saņemti','Work received'), String(received)],
            [received > 0 && pending === 0, t('Rezultāti','Results'), received ? (pending ? pending + ' ' + t('gaida apstiprinājumu','awaiting approval') : t('apstiprināti','approved')) : '—']
        ];
        const current = steps.findIndex(([done]) => !done);
        const used = usedCards(groupRows), library = cardLibrary(m);
        const options = library.map(r => `<option value="${escape(r.id)}" ${r.id === selected ? 'selected' : ''}>${escape(r.title)} · ${(r.refs || []).length} ${t('posmi','stages')}${used.has(r.id) ? ' · ' + t('jau šai grupai','already for this group') : ''}</option>`).join('');
        return `<ol class="flow-steps" aria-label="${t('Grupas darba gaita','Group progress')}">${steps.map(([done, label, value], i) =>
                `<li class="${done ? 'done' : i === current ? 'now' : ''}"><span class="flow-n">${done ? '✓' : i + 1}</span><span><b>${label}</b><small>${value}</small></span></li>`).join('')}</ol>
            <form id="give-card" class="give-card" data-activity="${escape(activity.id)}" data-group="${escape(group)}">
                <p class="give-card-title"><b>${t('Dot grupai kartīti','Give the group a card')}</b> <span class="muted">${t('Kartīte paliek bibliotēkā un to var izmantot citām grupām un aktivitātēm; katrai grupai ir sava publicēšana un rezultāti.','The card stays in the library for other groups and activities; each group has its own publication and results.')}</span></p>
                ${library.length ? `<label>${t('Esoša kartīte no bibliotēkas','Existing card from the library')}<select name="card">${options}</select></label><button class="primary" type="submit">${t('Izmantot šo kartīti','Use this card')}</button>` : `<p class="muted">${t('Bibliotēkā vēl nav kartīšu.','No cards in the library yet.')}</p>`}
                <a class="button" href="${escape(toolPath('routecards', activity, group) + '&new=1')}">${routeFamily.icon('plus')}${t('Jauna kartīte','New card')}</a>
            </form>` + mapChoice(activity, group) + (chosen ? `<div class="chosen-card notice ok mt-s" role="status" data-focus="chosen:${escape(group)}"><p><b>${t('Izvēlēta kartīte','Chosen card')}:</b> ${escape(chosen.title)}. ${mapKindChip(chosen)} ${t('Uzdevums grupai vēl nav sagatavots. Atveriet uzdevuma lapu: tur kartīti piesaista grupai, iestata laiku un sāk.','The task for the group is not prepared yet. Open the assignment page: there the card is attached to the group, the time is set and the task is started.')}</p>
                <a class="button primary" href="${escape(toolPath('routecards', activity, group) + '&card=' + encodeURIComponent(chosen.id) + '&view=qr')}">${routeFamily.icon('play')}${t('Atvērt uzdevuma lapu','Open the assignment page')}</a></div>` : '');
    }

    function groups() {
        const m = model();
        return heading(t('Grupas', 'Groups'), t('Grupa ir klase, vienība vai komanda. Tai dod kartītes dažādās aktivitātēs; šeit redzams, kur grupa piedalās un kā tai veicas.', 'A group is a class, unit or team. It receives cards in activities; here you see where each group takes part and how it is doing.')) +
            looseNote(m) +
            section(t('Grupu saraksts', 'Group list'), filterBar('group-list', data.groups.length, t('Grupas nosaukums','Group name')) + list(data.groups.map(group => {
                const rows = m.rows.filter(r => r.group === group.id), works = rows.flatMap(r => r.results), avg = avgOf(works);
                const names = new Set(works.map(w => w.name)), members = data.people.filter(person => person.group === group.id).length;
                const acts = data.activities.filter(a => a.groups.includes(group.id));
                return {search:group.name + ' ' + acts.map(a => a.name).join(' '), html:`<div class="dash-row"><div class="dash-row-main"><strong>${escape(group.name)}</strong>
                    <small>${acts.length} ${t('aktivitātes','activities')} · ${rows.length} ${t('kartītes','cards')} · ${works.length} ${t('darbi','works')}${avg === null ? '' : ' · ' + t('vidēji','avg') + ' ' + avg + '%'} · ${Math.max(names.size, members)} ${t('dalībnieki','participants')}</small>
                    ${rows.length ? `<div class="mark mt-s">${levelChips(rows.flatMap(r => r.levels))}</div>` : ''}</div>
                    <div class="tools">${acts.map(a => actions(activityPath(a.id, group.id), a.name)).join('')}</div>
                    <details class="group-edit"><summary>${t('Pārdēvēt','Rename')}</summary><form data-group="${group.id}"><label>${t('Grupas nosaukums', 'Group name')}<input required maxlength="120" name="name" value="${escape(group.name)}"></label>${saveButton()}</form></details></div>`};
            }), t('Grupu vēl nav.', 'No groups yet.'), 'group-list')) +
            section(t('Jauna grupa', 'New group'), `<form id="group">${field('name', t('Grupas nosaukums', 'Group name'))}<button class="primary" type="submit">${t('Pievienot','Add')}</button></form>`);
    }

    function people() {
        const m = model();
        // Participants appear from received work; the roster below is optional (e.g. anonymous codes).
        const byName = new Map();
        for (const work of m.works) {
            const key = work.name.trim().toLowerCase() + '|' + work.row.group;
            const entry = byName.get(key) || {name:work.name, group:work.row.group, works:[]};
            entry.works.push(work); byName.set(key, entry);
        }
        const entries = [...byName.values()].sort((a, b) => groupName(a.group).localeCompare(groupName(b.group)) || a.name.localeCompare(b.name));
        return heading(t('Dalībnieki', 'Participants'), t('Dalībnieki parādās automātiski no saņemtajiem darbiem. Sarakstu var papildināt arī ar roku, piemēram, ar anonīmiem kodiem.', 'Participants appear automatically from received work. You can also add a roster by hand, for example with anonymous codes.')) +
            looseNote(m) +
            section(t('Dalībnieki no darbiem','Participants from work') + ' · ' + entries.length, entries.length ? filterBar('people-list', entries.length, t('Vārds vai uzvārds — var rakstīt daļu','Name — part of a word works'), [
                {key:'group', label:t('Grupa','Group'), first:t('Visas','All'), options:optionsOf(data.groups.filter(g => entries.some(e => e.group === g.id)))}]) + `<table class="results"><thead><tr><th>${t('Vārds','Name')}</th><th>${t('Grupa','Group')}</th><th>${t('Darbi','Works')}</th><th>${t('Vidēji','Average')}</th><th>${t('Pēdējais','Latest')}</th></tr></thead><tbody id="people-list">${entries.map(entry => {
                const last = entry.works.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0))[0];
                const href = workHref(last.row.activity, last.row.group, last.row.assignment.task, last.id, 'people');
                return `<tr data-search="${escape(entry.name + ' ' + groupName(entry.group))}" data-f-group="${escape(entry.group)}"><td data-label="${t('Vārds','Name')}"><a class="row-link" href="${escape(href)}">${escape(entry.name)}</a>${[...new Set(entry.works.map(w => !!(w.detail?.remote || w.row.activity.remote === true)))].map(modeChip).join('')}${pidChip(entry.works.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0)).find(w => w.detail?.pid))}</td><td data-label="${t('Grupa','Group')}">${escape(groupName(entry.group))}</td><td data-label="${t('Darbi','Works')}">${entry.works.length}</td><td class="pct" data-label="${t('Vidēji','Average')}">${avgOf(entry.works)}%</td>
                    <td data-label="${t('Pēdējais','Latest')}">${entry.works.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0)).map(work => `<a class="row-link" href="${escape(workHref(work.row.activity, work.row.group, work.row.assignment.task, work.id, 'people'))}">${escape(work.row.assignment.title)} · ${escape(work.percent)}%</a>${modeChip(work.detail?.remote || work.row.activity.remote === true)}`).join('<br>')}</td></tr>`;
            }).join('')}<tr class="filter-empty" hidden><td colspan="5" class="muted">${t('Neviens dalībnieks neatbilst meklēšanai.','No participant matches.')}</td></tr></tbody></table>` : `<p class="muted">${t('Kad saņemsi darbus, dalībnieki parādīsies šeit.','Participants will appear here after you receive work.')}</p>`) +
            section(t('Saraksts ar roku', 'Manual roster'), `<form id="person">${field('name', t('Vārds vai kods', 'Name or code'))}
            <label>${t('Grupa', 'Group')}<select name="group"><option value="">${t('Bez grupas', 'No group')}</option>${selections(data.groups)}</select></label><button class="primary" type="submit">${t('Pievienot','Add')}</button></form>` +
            list(data.people.map(person =>
                `<form class="member" data-person="${person.id}"><label>${t('Vārds vai kods', 'Name or code')}<input name="name" maxlength="120" required value="${escape(person.name)}"></label><label>${t('Grupa', 'Group')}<select name="group"><option value="">${t('Bez grupas', 'No group')}</option>${selections(data.groups, person.group)}</select></label>${saveButton()}</form>`
            ), t('Saraksts ir tukšs.', 'The roster is empty.')));
    }

    function resultRows(activity, group, task) {
        const suffix = keyOf(activity.id, group, task);
        const delivery = routeSuite.read('results:' + suffix);
        const assignment = routeSuite.read('assignment:' + suffix);
        const staleRows = delivery && !currentDelivery(assignment, delivery) ? `<p class="muted">${t('Vērtēšanas nosacījumi mainīti. Atver RouteCheck, lai atjaunotu rezultātus.','Review settings changed. Open RouteCheck to update results.')}</p>` + actions(toolPath('routecheck',activity,group,task,'results')+'&view=review',t('Pārbaudīt','Review')) : '';
        if (!delivery || delivery.task !== assignment?.task || !Array.isArray(delivery.results)) return `<p class="muted">${t('Rezultāti vēl nav saņemti.', 'No results received yet.')}</p>`;
        return staleRows + list(delivery.results.map(work => {
            const key = [suffix, work.id, work.revision].join(':');
            const final = data.final[key];
            return `<div><a class="row-link" href="${escape(workHref(activity, group, task, work.id))}">${escape(work.name)}</a>${pidChip(work)}<small>${escape(work.points)} / ${escape(work.maximum)} · ${escape(work.percent)}%</small></div>
                ${workUntrusted(work, activity) ? `<span class="chip">${t('Nav servera apstiprinājuma','Not server verified')}</span>` : activity.finalApproval === false ? `<span>${t('Saņemts', 'Received')}</span>` : final ? `<span>${t('Apstiprināts', 'Approved')} · ${escape(final.percent)}%</span>`
                    : `<button type="button" title="${escape(t('Fiksēt šo automātisko rezultātu kā gala vērtējumu. Ja nav vajadzīgs, izslēdz aktivitātes iestatījumā «Gala vērtējumu apstiprina vadītājs».','Lock this automatic result as the final grade. Turn off «Instructor approves final grade» in the activity if not needed.'))}" data-approve="${escape(key)}" data-activity="${activity.id}" data-group="${group}" data-task="${task}">${t('Apstiprināt', 'Approve')}</button>`}`;
        }), t('Rezultāti vēl nav saņemti.', 'No results received yet.'));
    }

    // ---------- Results (V5.8.0): tool blocks, shared filters, table or per-assignment view, per-leg details ----------
    let resFilter = (() => { try { return {q:'',activity:'',group:'',task:'',level:'',status:'',mode:'',sort:'new',view:'table',...JSON.parse(sessionStorage.getItem('route-suite:results-filter') || '{}')}; } catch { return {q:'',activity:'',group:'',task:'',level:'',status:'',mode:'',sort:'new',view:'table'}; } })();
    const resPicked = new Set();
    const workKey = w => w.row.suffix + '|' + w.id;
    const saveResFilter = () => { try { sessionStorage.setItem('route-suite:results-filter', JSON.stringify(resFilter)); } catch { } };
    const durFmt = sec => { if (sec === null || sec === undefined || !Number.isFinite(+sec)) return '–'; sec = Math.max(0, Math.round(+sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), x = String(sec % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2,'0')}:${x}` : `${m}:${x}`; };
    function workStatus(work) {
        const row = work.row;
        if (workUntrusted(work, row.activity)) return {id:'security', label:t('Jāpārbauda drošība','Security review required')};
        if (row.activity.finalApproval === false) return {id:'received', label:t('Saņemts','Received')};
        const key = [row.suffix, work.id, work.revision].join(':');
        return data.final[key] ? {id:'approved', label:t('Apstiprināts','Approved') + ' · ' + data.final[key].percent + '%', key} : {id:'pending', label:t('Gaida apstiprinājumu','Awaiting approval'), key};
    }
    function resultWorks(m) {
        return m.works.map(work => ({...work, status: workStatus(work), groupLabel: work.detail?.group || groupName(work.row.group)}));
    }
    // V5.11.2: a work is remote when it came through the server inbox or its activity is done remotely.
    const workRemote = w => !!w.detail?.remote || w.row.activity.remote === true;
    function filterWorks(list) {
        const f = resFilter;
        const out = list.filter(w => (!f.activity || w.row.activity.id === f.activity) && (!f.group || w.row.group === f.group) &&
            (!f.task || w.row.suffix === f.task) && (!f.level || w.level === f.level) &&
            (!f.status || (f.status === 'viol' ? (w.detail?.viol || 0) > 0 : f.status === 'stopped' ? !!w.detail?.stopped : w.status.id === f.status)) &&
            (!f.mode || (f.mode === 'remote') === workRemote(w)) &&
            routeSearch.match([w.name, w.groupLabel, w.detail?.school, w.detail?.ins, w.row.assignment.title, w.row.activity.name, w.detail?.receipt || '', w.detail?.pid || '', String(w.id || ''), String(w.id || '').slice(0, 6)].join(' '), f.q));
        const by = {new:(a, b) => (b.updated || 0) - (a.updated || 0), name:(a, b) => a.name.localeCompare(b.name, 'lv'),
            high:(a, b) => (+b.percent || 0) - (+a.percent || 0), low:(a, b) => (+a.percent || 0) - (+b.percent || 0)}[f.sort] || (() => 0);
        return out.sort(by);
    }
    function legTable(work) {
        const legs = work.detail?.legs;
        if (!legs?.length) return `<p class="muted">${t('Posmu detaļas vēl nav ielādētas.','Leg details are not loaded yet.')}</p>`;
        const cols = [...new Set(legs.flatMap(leg => leg.c.map(c => c[0])))];
        // An empty field is not a wrong answer: grey, not red. c[5] marks an imprecise answer (toolResultDetail).
        const tone = c => c[2] !== 'bad' ? {ok:'good', near:'warn'}[c[2]] || '' : !String(c[1] || '').trim() ? 'empty' : c[5] === 'imp' ? 'imp' : 'bad';
        return `<div class="res-legs-scroll"><table class="res-legs"><thead><tr><th>${t('Posms','Leg')}</th>${cols.map(c => `<th>${escape(c)}</th>`).join('')}</tr></thead><tbody>${legs.map(leg => `<tr><th scope="row">${escape(leg.l)}</th>${cols.map(col => {
            const c = leg.c.find(x => x[0] === col);
            const v = /koordin|coordin/i.test(col) && /^\d{4,12}$/.test(c?.[1] || '') && !(c[1].length % 2) ? c[1].slice(0, c[1].length / 2) + ' ' + c[1].slice(c[1].length / 2) : c?.[1];
            return c ? `<td class="res-cell ${tone(c)}"><b>${escape(v || '–')}</b><small>${c[3] ?? 0}/${c[4] ?? 0}</small></td>` : '<td class="res-cell">–</td>';
        }).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    // V5.12.13 «Kods» in the results row: the result short code is issued right here, in a block under the row (no page
    // change). «Skatīt visu rezultātu» opens the full review only when the instructor wants it.
    const resCodes = new Map();   // workKey → {pending} | {code, expires} | {error}
    function codeRow(w, href, span) {
        const st = resCodes.get(workKey(w)) || {}, live = st.code && st.expires > Date.now();
        const until = live ? new Date(st.expires).toLocaleTimeString(en ? 'en-GB' : 'lv-LV', {hour:'2-digit', minute:'2-digit'}) : '';
        const body = st.pending ? `<p class="muted"><span class="sc-spin" aria-hidden="true"></span> ${t('Izsniedz kodu…','Issuing the code…')}</p>`
            : live ? `<div class="res-code-box"><span class="muted small">${t('Rezultāta kods','Result code')} · ${escape(w.name)}</span><b class="mono">${escape(st.code)}</b>
                <span class="muted small">${t(`Dalībnieks savā ierīcē spiež «Ievadīt rezultāta kodu». Derīgs līdz ${until}, vienu reizi.`, `On their device the participant taps “Enter result code”. Valid until ${until}, once.`)}</span></div>`
            : `<p class="${st.error ? 'bad' : 'muted'}">${escape(st.error || t('Kods beidzies.','The code has expired.'))}</p>`;
        const tools = st.pending ? '' : `<div class="tools mt-s">${live || st.needCheck ? '' : `<button type="button" class="sm" data-res-code-new="${escape(workKey(w))}">${t('Izsniegt jaunu kodu','Issue a new code')}</button>`}
            ${st.needCheck ? `<a class="button sm primary" href="${escape(href + '&do=resultcode')}">${t('Izsniegt kodu RouteCheck','Issue the code in RouteCheck')}</a>` : ''}<a class="button sm ghost" href="${escape(href)}">${t('Skatīt visu rezultātu','View the full result')}</a>
            <button type="button" class="sm ghost" data-res-code-close="${escape(workKey(w))}">${t('Aizvērt','Close')}</button></div>`;
        return `<tr class="res-code-row" data-focus="code:${escape(workKey(w))}"><td colspan="${span}">${body}${tools}</td></tr>`;
    }
    // V5.12.14: the code block is drawn in place under its row (no redraw of the table, no scrolling away from the row).
    function paintCode(key) {
        const button = [...main.querySelectorAll('[data-res-code]')].find(b => b.dataset.resCode === key), row = button?.closest('tr');
        if (!row) return;
        const old = row.nextElementSibling?.classList.contains('res-code-row') ? row.nextElementSibling : null;
        button.setAttribute('aria-expanded', String(resCodes.has(key)));
        if (!resCodes.has(key)) { old?.remove(); return; }
        const w = resultWorks(model()).find(x => workKey(x) === key);
        if (!w) return;
        const href = workHref(w.row.activity, w.row.group, w.row.assignment.task, w.id, 'results');
        const tpl = document.createElement('tbody'); tpl.innerHTML = codeRow(w, href, row.children.length);
        const next = tpl.firstElementChild;
        old ? old.replaceWith(next) : row.after(next);
        const r = next.getBoundingClientRect(), top = document.querySelector('header.top')?.getBoundingClientRect().bottom || 0;
        if (r.bottom > innerHeight || r.top < top) next.scrollIntoView({block: 'nearest'});
    }
    // The result code says what the final grade's state is at this moment (the same fields as toolFinalState in RouteCheck).
    const finalState = w => w.row.activity.finalApproval === false ? {fin:0} : w.status.id === 'approved' ? {fin:2, fp:data.final[w.status.key].percent} : {fin:1};
    async function issueCode(w) {
        const key = workKey(w);
        resCodes.set(key, {pending: true}); paintCode(key);
        try {
            if (!w.detail?.fb) { const e = Error(t('Šim darbam rezultāta kopsavilkums kodam vēl nav sagatavots (darbs saņemts pirms V5.12.13). Izsniedziet kodu RouteCheck — pēc tam to varēs izsniegt arī šeit.','The result summary for a code is not prepared for this work yet (received before V5.12.13). Issue the code in RouteCheck — after that it can be issued here too.')); e.needCheck = true; throw e; }
            if (!routeShortcode.url) throw Error(t('Īso kodu serveris nav pieejams. Izmantojiet rezultāta QR.','The short code server is unavailable. Use the result QR.'));
            const code = await routeShortcode.provider.put(await routeResultText({...w.detail.fb, d:{...w.detail.fb.d, ...finalState(w)}}), {kind: 'result'});
            if (!/^[A-Z2-9]{5}$/.test(code || '')) throw Error(t('Serveris neatgrieza kodu. Izmantojiet rezultāta QR.','The server returned no code. Use the result QR.'));
            resCodes.set(key, {code, expires: Date.now() + 20 * 60000});
        } catch (e) { resCodes.set(key, {error: String(e?.message || e), needCheck: !!e?.needCheck}); }
        paintCode(key);
    }
    function workTable(list, showTask) {
        if (!list.length) return `<p class="muted filter-empty">${t('Neviens darbs neatbilst filtriem.','No work matches the filters.')}</p>`;
        const head = [t('Vārds','Name'), showTask ? t('Uzdevums','Assignment') : '', t('Punkti','Points'), '%', t('Līmenis','Level'), t('Laiks','Time'), t('Iesniegts','Submitted'), t('Pārkāpumi','Incidents'), t('Statuss','Status'), ''].filter((h, i) => h !== '' || i === 9);
        const allPicked = list.length && list.every(w => resPicked.has(workKey(w)));
        return `<div class="res-table-wrap"><table class="results res-table"><thead><tr><th class="res-pick"><input type="checkbox" data-res-pick-all="${escape(list.map(workKey).join(','))}" ${allPicked ? 'checked' : ''} aria-label="${t('Atzīmēt visus redzamos','Select all shown')}"></th>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${list.map(w => {
            const href = workHref(w.row.activity, w.row.group, w.row.assignment.task, w.id, 'results');
            const st = w.status, d = w.detail || {};
            // The button stands in the last column, which stays at the right edge of a narrow table; in the status column that edge covered it (AI-INT-04).
            const approve = st.id === 'pending' ? `<button type="button" class="sm res-approve" title="${escape(t('Fiksēt šo automātisko rezultātu kā gala vērtējumu. Ja nav vajadzīgs, izslēdz aktivitātes iestatījumā «Gala vērtējumu apstiprina vadītājs».','Lock this automatic result as the final grade. Turn off «Instructor approves final grade» in the activity if not needed.'))}" data-approve="${escape(st.key)}" data-activity="${w.row.activity.id}" data-group="${w.row.group}" data-task="${w.row.assignment.task}">${t('Apstiprināt','Approve')}</button>` : '';
            const rid = 'r' + routeSearch.fold(w.row.suffix + w.id).replace(/[^a-z0-9]/g, '').slice(-40);
            return `<tr class="res-row"><td class="res-pick" data-label="${t('Atzīmēt','Select')}"><input type="checkbox" data-res-pick="${escape(workKey(w))}" ${resPicked.has(workKey(w)) ? 'checked' : ''} aria-label="${t('Atzīmēt','Select')} ${escape(w.name)}"></td><td data-label="${t('Vārds','Name')}"><a class="row-link" href="${escape(href)}">${escape(w.name)}</a>${pidChip(w)}${modeChip(workRemote(w))}${issuedChip(w)}${d.stopped ? ` <span class="chip warn" title="${escape(t('Darbs bija apturēts pārkāpuma dēļ, un dalībnieks to iesniedza bez turpināšanas. Vērtēta jau aizpildītā daļa.','The work was stopped for an incident and the participant submitted it without continuing. What was filled in is graded.'))}">${t('Iesniegts apturēts','Submitted while stopped')}</span>` : ''}<div class="muted small">${escape([w.groupLabel, d.school].filter(Boolean).join(' · '))}</div></td>` +
                (showTask ? `<td data-label="${t('Uzdevums','Assignment')}">${escape(w.row.assignment.title)}<div class="muted small">${escape(w.row.activity.name)}</div></td>` : '') +
                `<td data-label="${t('Punkti','Points')}">${escape(w.points)} / ${escape(w.maximum)}</td><td class="pct" data-label="%">${escape(w.percent)}%</td>
                <td data-label="${t('Līmenis','Level')}"><span class="lvl lvl-${w.level}">${w.level}</span></td><td data-label="${t('Laiks','Time')}">${durFmt(d.dur)}</td>
                <td data-label="${t('Iesniegts','Submitted')}">${escape(d.sent || (w.updated ? new Date(w.updated).toLocaleString(en ? 'en-GB' : 'lv-LV') : '–'))}</td>
                <td data-label="${t('Pārkāpumi','Incidents')}">${d.viol ? `<span class="chip bad">${d.viol}</span>` : '0'}</td><td data-label="${t('Statuss','Status')}"><span class="chip ${st.id === 'approved' ? 'ok' : ''}">${st.label}</span></td>
                <td class="res-open-cell"><span class="res-actions">${approve}<a class="button sm res-open-work" href="${escape(href)}">${t('Atvērt','Open')}</a><button type="button" class="sm ghost res-open" data-res-open="${rid}" aria-expanded="false" aria-controls="${rid}">${t('Posmi','Legs')} ▾</button>${!workRemote(w) && /[?&]work=/.test(href) ? `<button type="button" class="sm ghost res-code" data-res-code="${escape(workKey(w))}" aria-expanded="${resCodes.has(workKey(w))}" title="${escape(t('Izsniegt 5 zīmju rezultāta kodu, ko dalībnieks ievada savā ierīcē (tāpat kā skenē rezultāta QR).','Issue a 5-character result code the participant enters on their device (same as scanning the result QR).'))}">${t('Kods','Code')}</button>` : '<span class="res-code res-code-none" aria-hidden="true"></span>'}</span></td></tr>${resCodes.has(workKey(w)) ? codeRow(w, href, head.length + 1) : ''}
                <tr class="res-detail" id="${rid}" hidden><td colspan="${head.length + 1}">${d.legs ? `<div class="res-detail-meta muted small">${[d.ins ? t('Vadītājs','Instructor') + ': ' + escape(d.ins) : '', d.ok !== undefined ? escape(routeTallyText(routeTallyDetail(d), t)) : ''].filter(Boolean).join(' · ')}</div>` : ''}${legTable(w)}
                <div class="tools mt-s"><a class="button sm primary" href="${escape(href)}">${t('Atvērt RouteCheck pārskatā','Open in RouteCheck review')}</a></div></td></tr>`;
        }).join('')}</tbody></table></div>`;
    }
    function resultsBody() {
        const m = model(), all = resultWorks(m), list = filterWorks(all);
        const missing = all.filter(w => !w.detail).length;
        const avg = avgOf(list);
        const head = `<div class="res-summary"><span><b>${list.length}</b> ${t('darbi','works')}${list.length !== all.length ? ` ${t('no','of')} ${all.length}` : ''}</span>${avg === null ? '' : `<span>${t('vidēji','avg')} <b>${avg}%</b></span>`}${list.length ? `<span class="mark">${levelChips(list.map(w => w.level))}</span>` : ''}</div>`;
        // Grading changed after delivery: results stay visible and are marked until RouteCheck recalculates them.
        const stale = m.rows.filter(r => r.stale && (!resFilter.activity || r.activity.id === resFilter.activity) && (!resFilter.group || r.group === resFilter.group));
        const staleNote = stale.map(r => `<div class="notice warn"><span>${t('Vērtēšanas nosacījumi mainīti','Review settings changed')}: ${escape(r.assignment.title)} · ${escape(groupName(r.group))}. ${t('Rezultāti ir redzami; atver RouteCheck, lai tos pārrēķinātu pēc jaunajiem nosacījumiem.','Results are shown; open RouteCheck to recalculate them with the new settings.')}</span>${actions(toolPath('routecheck', r.activity, r.group, r.assignment.task, 'results') + '&view=review', t('Pārbaudīt','Review'))}</div>`).join('');
        const missingNote = missing ? `<div class="notice"><span>${t(`${missing} darbiem vēl nav ielādētas detaļas (laiks, pārkāpumi, posmi).`,`${missing} works have no details yet (time, incidents, legs).`)}</span><a class="button sm" href="routecheck/?refresh=results">${t('Ielādēt detaļas no RouteCheck','Load details from RouteCheck')}</a></div>` : '';
        let body;
        if (!all.length) body = `<p class="muted">${t('Rezultātu vēl nav. Tie parādās, kad RouteCheck saņem darbus.','No results yet. They appear when RouteCheck receives work.')}</p>`;
        else if (resFilter.view === 'tasks') {
            const byTask = new Map();
            for (const w of list) { if (!byTask.has(w.row.suffix)) byTask.set(w.row.suffix, []); byTask.get(w.row.suffix).push(w); }
            body = byTask.size ? [...byTask.values()].map(ws => {
                const row = ws[0].row, check = toolPath('routecheck', row.activity, row.group, row.assignment.task, 'results');
                return `<section class="res-task"><div class="section-title"><div><h3>${escape(row.assignment.title)}</h3><p class="muted small">${escape(row.activity.name)} · ${escape(groupName(row.group))} · ${ws.length} ${t('darbi','works')} · ${t('vidēji','avg')} ${avgOf(ws)}%</p></div>
                    <div class="tools">${actions(check + '&view=review', t('RouteCheck rezultāti','RouteCheck results'))}${row.live ? actions(toolPath('routecards', row.activity, row.group, row.assignment.task, 'results') + '&view=qr', t('QR un prezentācija','QR and presentation')) : ''}</div></div>${workTable(ws, false)}</section>`;
            }).join('') : `<p class="muted filter-empty">${t('Neviens darbs neatbilst filtriem.','No work matches the filters.')}</p>`;
        } else body = workTable(list, true);
        const picked = list.filter(w => resPicked.has(workKey(w))), pendingPicked = picked.filter(w => w.status.id === 'pending');
        const bar = picked.length ? `<div class="res-pickbar"><b>${t('Atzīmēti','Selected')}: ${picked.length}</b>${pendingPicked.length ? `<button type="button" class="primary sm" id="res-approve-picked">${t('Apstiprināt atzīmētos','Approve selected')} (${pendingPicked.length})</button>` : ''}<button type="button" class="sm" id="res-csv-picked">${t('Lejupielādēt CSV','Download CSV')}</button><button type="button" class="ghost sm" id="res-pick-clear">${t('Notīrīt atlasi','Clear selection')}</button></div>`
            : list.length ? `<div class="res-pickbar quiet"><span class="muted">${t('Atzīmē darbus, lai tos apstiprinātu vai lejupielādētu kopā.','Select works to approve or download them together.')}</span><button type="button" class="sm" id="res-csv-all">${t('CSV visiem rādītajiem','CSV of all shown')} (${list.length})</button></div>` : '';
        return staleNote + missingNote + head + bar + body;
    }
    function resultFilters(m) {
        const all = resultWorks(m), f = resFilter;
        const opt = (value, label, current) => `<option value="${escape(value)}" ${value === current ? 'selected' : ''}>${escape(label)}</option>`;
        const acts = data.activities.filter(a => all.some(w => w.row.activity.id === a.id));
        const groupsUsed = data.groups.filter(g => all.some(w => w.row.group === g.id));
        const tasks = [...new Map(all.map(w => [w.row.suffix, w.row])).values()];
        const sel = (key, label, first, options) => `<label>${label}<select data-res="${key}"><option value="">${first}</option>${options}</select></label>`;
        return `<section class="card res-filters" id="res-filters"><label class="res-q">${t('Meklēt','Search')}<input type="search" data-res="q" value="${escape(f.q)}" placeholder="${t('Vārds, grupa, uzdevums, kvīts vai darba kods','Name, group, assignment, receipt or work code')}" autocomplete="off"></label>
            <div class="res-selects">${sel('activity', t('Aktivitāte','Activity'), t('Visas','All'), acts.map(a => opt(a.id, a.name, f.activity)).join(''))}
            ${sel('group', t('Grupa','Group'), t('Visas','All'), groupsUsed.map(g => opt(g.id, g.name, f.group)).join(''))}
            ${sel('task', t('Uzdevums','Assignment'), t('Visi','All'), tasks.map(r => opt(r.suffix, r.assignment.title + ' · ' + groupName(r.group), f.task)).join(''))}
            ${sel('level', t('Līmenis','Level'), t('Visi','All'), ['AP','DA','NA'].map(l => opt(l, l, f.level)).join(''))}
            ${sel('status', t('Statuss','Status'), t('Visi','All'), [['security',t('Jāpārbauda drošība','Security review required')],['pending',t('Gaida apstiprinājumu','Awaiting approval')],['approved',t('Apstiprināts','Approved')],['received',t('Saņemts','Received')],['viol',t('Ar pārkāpumiem','With incidents')],['stopped',t('Iesniegts apturēts','Submitted while stopped')]].map(([v, l]) => opt(v, l, f.status)).join(''))}
            ${sel('mode', t('Izpilde','Mode'), t('Visi','All'), [['person',t('Klātienē','In person')],['remote',t('Attālināti','Remote')]].map(([v, l]) => opt(v, l, f.mode)).join(''))}
            <label>${t('Kārtot','Sort')}<select data-res="sort">${[['new',t('Jaunākie vispirms','Newest first')],['name',t('Vārds A–Ž','Name A–Z')],['high',t('Augstākais %','Highest %')],['low',t('Zemākais %','Lowest %')]].map(([v, l]) => opt(v, l, f.sort)).join('')}</select></label></div>
            <div class="res-toolbar"><div class="segmented" role="group" aria-label="${t('Skats','View')}"><button type="button" data-res-view="table" aria-pressed="${f.view !== 'tasks'}">${t('Tabula','Table')}</button><button type="button" data-res-view="tasks" aria-pressed="${f.view === 'tasks'}">${t('Pa uzdevumiem','By assignment')}</button></div>
            <button type="button" class="ghost sm" id="res-clear">${t('Notīrīt filtrus','Clear filters')}</button></div></section>`;
    }
    function results() {
        const m = model();
        const block = (name, icon, sub, content, pending) => `<section class="card res-block${pending ? ' is-pending' : ''}"><div class="res-block-head">${pending ? routeFamily.brandIcon(name) : routeFamily.icon(icon)}<div><h2>${name}</h2><p class="muted small">${sub}</p></div>${pending ? `<span class="tool-status">${t('Izstrādē','In development')}</span>` : ''}</div>${content}</section>`;
        return heading(t('Rezultāti', 'Results'), t('Visu Route moduļu rezultāti vienuviet. Filtri darbojas abos skatos; vārds atver darbu RouteCheck pārskatā, «Posmi» parāda katra posma rezultātu turpat.','Results from all Route modules in one place. Filters work in both views; a name opens the work in RouteCheck review, “Legs” shows each leg right here.')) +
            looseNote(m) + resultFilters(m) +
            block(t('Maršruta kartītes','Route cards'), 'route', 'RouteCards · RouteCheck', `<div id="res-body">${resultsBody()}</div>`) +
            // Course results are a separate block: marks and time are not the points of a card.
            (goPath ? block('RouteGo', 'route', t('Orientēšanās distances: kontrolpunkti, laiks, iznākums','Orienteering courses: controls, time, outcome'), `<div id="go-results">${routeGoMaster.results({...goContext(), activity:resFilter.activity, group:resFilter.group})}</div>`) : '') +
            `<div class="res-pending-grid">${goPath ? '' : block('RouteGo', 'route', t('Orientēšanās trasē: kontrolpunkti, laiki, finišs','Orienteering course: controls, times, finish'), `<p class="muted">${t('Dati nav pieejami — modulis izstrādē. Rezultāti parādīsies šeit ar tiem pašiem filtriem.','No data — module in development. Results will appear here with the same filters.')}</p>`, true)}
            ${block('RouteLab', 'settings', t('Vingrinājumi: kompass, koordinātes','Exercises: compass, coordinates'), `<p class="muted">${t('Dati nav pieejami — modulis izstrādē.','No data — module in development.')}</p>`, true)}</div>`;
    }

    // What the backup really holds in this build (apps/master/backup.js): each module adds its own records.
    const backupScope = () => [t('aktivitātes, grupas, dalībnieki, apstiprinājumi un iestatījumi','activities, groups, participants, approvals and settings'),
        t('kartītes ar atslēgām, saņemtie darbi un rezultāti (RouteCards, RouteCheck)','cards with keys, received work and results (RouteCards, RouteCheck)'),
        mapPath && t('kartes ar punktiem, maršrutiem un zīmēm un publicētās versijas (RouteMap Studio)','maps with points, routes and symbols, and published versions (RouteMap Studio)'),
        goPath && t('distances ar KP kodiem, izdotās versijas un rezultāti (RouteGo, RoutePlay)','courses with control codes, issued versions and results (RouteGo, RoutePlay)'),
        labPath && t('uzdotie darbi ar atslēgām, rezultāti, profili un piekļuves kodi (RouteLab)','assigned work with keys, results, profiles and access codes (RouteLab)')].filter(Boolean);
    const backupLeft = () => [mapPath && t('paša ielādētie karšu attēli un PDF: glabā failu un pēc atjaunošanas pievieno to kartei no jauna','map images and PDFs you loaded: keep the file and add it to the map again after restoring'),
        labPath && t('RouteLab uzdevumu attēli un RouteDemo atvērtās datnes','RouteLab task pictures and files opened in RouteDemo'),
        t('nenosūtītie dalībnieku melnraksti viņu ierīcēs','unsent participant drafts on their devices')].filter(Boolean);
    function dataPage() {
        return heading(t('Dati un kopija', 'Data and backup')) +
            (window.ROUTE_DEMO ? '' : section('Google Drive',routeDrive.panel(t))) +
            section(t('Pilna vadītāja kopija', 'Full instructor backup'),`
                <p>${t('Vienā šifrētā failā ir šīs ierīces vadītāja dati:','One encrypted file holds the instructor’s data of this device:')}</p>
                <ul class="backup-list">${backupScope().map(x => '<li>' + x + '</li>').join('')}</ul>
                <p><b>${t('Kopijā nav:','Not in the backup:')}</b> ${backupLeft().join('; ')}.</p>
                <p>${t('Google Drive sinhronizē tos pašus datus un arī bez karšu failiem.','Google Drive synchronises the same data, also without the map files.')}</p>
                <p>${t('Glabā paroli atsevišķi. To nevar atjaunot. Lai pārceltu datus, atver RouteMaster jaunā pārlūka profilā pirms citu rīku atvēršanas.',
                'Keep the password separately. It cannot be recovered. Restore in a new browser profile before opening other tools.')}</p>
                <form id="archive" class="mt">
                    <label>${t('Kopijas parole (vismaz 12 rakstzīmes)','Backup password (12 characters minimum)')}<input name="password" type="password" autocomplete="new-password" minlength="12" required></label>
                    <button class="primary" type="submit" value="save">${t('Lejupielādēt pilno kopiju','Download full backup')}</button>
                    <label>${t('Šifrēta kopija atjaunošanai','Encrypted backup to restore')}<input type="file" name="archiveFile" accept=".routebackup"></label>
                    <button type="submit" value="restore">${t('Atjaunot tukšā vidē','Restore in empty workspace')}</button>
                </form><p id="archive-status" role="status"></p>`) +
            section(t('Pārcelšana no RouteCheck','Move from RouteCheck'),
                '<p>'+t('Vecajā RouteCheck lejupielādē pilnu darba vides JSON kopiju. Tālāk RouteCards pārbaudīs atslēgas un parādīs pārvietojamo ierakstu skaitu. Pēc apstiprināšanas atver pārcelto aktivitāti un pārbaudi rezultātus. Saglabā sākotnējo kopiju.',
                'Download a full JSON workspace backup from the original RouteCheck. RouteCards will verify keys and show the import counts. Confirm, check the imported activity and its results and keep the original file.')+'</p>'+
                actions('routecards/?view=data&return=data',t('Pārcelt RouteCheck kopiju (failu vai Google Drive)','Import RouteCheck backup (file or Google Drive)'))) +
            section(t('Tikai RouteMaster kopsavilkums (JSON)', 'RouteMaster summary only (JSON)'),
                `<p>${t('Kopijā ir aktivitātes, grupas, dalībnieki un RouteMaster saņemtie rezultāti.', 'The backup contains activities, groups, participants and results sent to RouteMaster.')}</p>
                <div class="tools json-tools"><button id="export" type="button">${t('Lejupielādēt kopiju', 'Download backup')}</button><label class="button file-pick">${t('Apvienot RouteMaster kopiju…', 'Merge RouteMaster backup…')}<input type="file" id="import" accept=".json,application/json"></label></div>`) +
            section(t('Specializētie rīki', 'Specialist tools'),
                `<p>${t('Kartīšu, atslēgu un iesniegumu kopiju atver attiecīgajā rīkā.', 'Open backups with cards, keys and submissions in the corresponding tool.')}</p>
                <div class="tools">${actions('routecards/?view=data&return=data', 'RouteCards')}${actions('routewrite/', 'RouteWrite')}${actions('routecheck/?view=data&return=data', 'RouteCheck')}${actions('test-instructor/', t('Iepriekšējā darba vide', 'Previous workspace'))}</div>`) +
            `<section class="card danger-card"><h2>${t('Notīrīt visus datus','Clear all data')}</h2>
                <p>${goPath || labPath ? t('Izdzēš visu moduļu vadītāja datus šajā pārlūkā: aktivitātes, grupas, kartītes, kartes, distances, treniņu darbus, atslēgas un rezultātus. Vispirms lejupielādē pilno kopiju un saglabā savu karšu failus.','Deletes the instructor’s data of all modules in this browser: activities, groups, cards, maps, courses, training work, keys and results. Download the full backup first and keep your map files.') : t('Izdzēš visus RouteMaster, RouteCards un RouteCheck datus šajā pārlūkā: aktivitātes, grupas, kartītes, atslēgas, saņemtos darbus un rezultātus. Vispirms lejupielādē pilno kopiju.','Deletes all RouteMaster, RouteCards and RouteCheck data in this browser: activities, groups, cards, keys, received work and results. Download the full backup first.')}</p>
                <p class="muted">${t('Google Drive kopija netiek dzēsta; Google šajā pārlūkā tiek atvienots. Dalībnieku telefonu dati netiek skarti.','The Google Drive copy is not deleted; Google is disconnected in this browser. Participants’ phones are not affected.')}</p>
                <div class="tools"><button type="button" class="danger" id="wipe-all">${t('Notīrīt visus datus…','Clear all data…')}</button></div></section>`;
    }

    // Permanent deletion of an archived activity (V5.8.0): shows exactly what goes, then the RouteCheck-style confirmation.
    // RouteMaster data and RouteCheck review copies of this activity are deleted; RouteCards cards stay (detached).
    function deleteActivityDialog(activity) {
        const prefix = 'route-suite:v1:', ids = activity.groups.map(group => routeSuite.suffix({activity:activity.id, group}));
        const keys = Object.keys(localStorage).filter(k => k.startsWith(prefix) && ids.some(suffix => /^(assignment|results|managed-review|incidents|handoff|retake):/.test(k.slice(prefix.length)) && k.includes(':' + suffix + ':')));
        const assignments = keys.filter(k => k.startsWith(prefix + 'assignment:')).length;
        let works = 0;
        for (const k of keys.filter(k => k.startsWith(prefix + 'results:'))) { try { works += JSON.parse(localStorage.getItem(k))?.results?.length || 0; } catch { } }
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = Array.from(crypto.getRandomValues(new Uint32Array(5)), n => chars[n % chars.length]).join('');
        const dialog = document.createElement('dialog');
        dialog.className = 'danger-dialog';
        dialog.innerHTML = `<form method="dialog" class="danger-box"><div class="danger-ico" aria-hidden="true">!</div><h2>${t('Dzēst aktivitāti','Delete activity')} «${escape(activity.name)}»?</h2>
            <p class="muted">${t('Tiks neatgriezeniski dzēsts:','Permanently deleted:')}</p><ul class="danger-list">
            <li>${t('Grupu piesaistes','Group links')}: ${activity.groups.length} (${activity.groups.map(g => escape(groupName(g))).join(', ') || '–'})</li>
            <li>${t('Uzdevumi','Assignments')}: ${assignments} · ${t('rezultāti RouteMaster','results in RouteMaster')}: ${works}</li>
            ${goPath && routeGoMaster.store.forActivity(activity.id).length ? `<li>${t('RouteGo izdotās distances un to rezultāti; pašas distances paliek RouteGo','Issued RouteGo courses and their results; the courses themselves stay in RouteGo')}: ${routeGoMaster.store.forActivity(activity.id).length}</li>` : ''}
            <li>${t('RouteCheck pārbaudes kopijas un apstiprinājumi šai aktivitātei','RouteCheck review copies and approvals of this activity')}</li></ul>
            <p class="hint">${t('Paliek: grupas, kartītes un to iesniegumi RouteCards (tos var dzēst RouteCards). Atjaunot varēs tikai no pilnās kopijas.','Kept: groups, cards and their submissions in RouteCards (delete them in RouteCards). Restore only from the full backup.')} <a href="#data">${t('Lejupielādēt kopiju','Download backup')}</a></p>
            <label class="danger-step"><input type="checkbox" id="del-ok"> <span>${t('1. Saprotu, kas tiks dzēsts','1. I understand what will be deleted')}</span></label>
            <div class="danger-step off" id="del-step2"><b>2.</b> <span>${t('Ieraksti kodu','Type the code')}</span> <code class="danger-code">${code}</code></div>
            <input id="del-code" class="danger-input" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" disabled aria-label="${t('Apstiprinājuma kods','Confirmation code')}">
            <div class="danger-actions"><button type="button" class="ghost" value="cancel">${t('Atcelt','Cancel')}</button><button type="button" class="danger" id="del-go" disabled>${t('Dzēst neatgriezeniski','Delete permanently')}</button></div></form>`;
        document.body.append(dialog);
        const ok = dialog.querySelector('#del-ok'), input = dialog.querySelector('#del-code'), go = dialog.querySelector('#del-go');
        const update = () => { input.disabled = !ok.checked; dialog.querySelector('#del-step2').classList.toggle('off', !ok.checked); go.disabled = !(ok.checked && input.value.trim().toUpperCase() === code); };
        ok.addEventListener('change', update); input.addEventListener('input', update);
        dialog.querySelector('button[value=cancel]').addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => dialog.remove());
        go.addEventListener('click', () => {
            if (go.disabled) return;
            try {
                for (const key of keys) localStorage.removeItem(key);
                if (goPath) routeGoMaster.removeActivity(activity.id);
                for (const [store, detach] of [['routemaster:routecheck:v1:v4:workspace', false], ['routemaster:routecards:v1:v4:workspace', true]]) {
                    const ws = JSON.parse(localStorage.getItem(store) || 'null');
                    if (!ws?.tasks) continue;
                    for (const [id, record] of Object.entries(ws.tasks)) {
                        if (record?.routeContext?.activity !== activity.id) continue;
                        if (detach) { delete record.routeContext; record.routeDetached = true; } else delete ws.tasks[id];
                    }
                    if (!detach && !ws.tasks[ws.activeId]) ws.activeId = Object.keys(ws.tasks)[0] || '';
                    localStorage.setItem(store, JSON.stringify(ws));
                }
                editData(next => {
                    next.activities = next.activities.filter(a => a.id !== activity.id);
                    for (const key of Object.keys(next.final)) if (ids.some(suffix => key.startsWith(suffix + ':'))) delete next.final[key];
                });
                status.textContent = t(`Aktivitāte «${activity.name}» dzēsta.`, `Activity “${activity.name}” deleted.`);
            } catch { status.textContent = t('Neizdevās dzēst.', 'Could not delete.'); }
            dialog.close();
            render();
        });
        dialog.showModal();
        ok.focus();
    }

    // Danger dialog as in RouteCheck: what is deleted, a confirmation step and a random 5-character code.
    // Local data and the Google Drive copy are separate: the local wipe also disconnects Drive in this
    // browser, the cloud copy is erased only with its own explicit choice (it would otherwise come back
    // the next time the same account is connected).
    const wipePrefixes = ['route-suite:','routemaster:','rc32-lock-'];
    const keepOnWipe = new Set(['route-suite:v1:ui-language']);
    const wipeKeys = store => Object.keys(store).filter(k => wipePrefixes.some(p => k.startsWith(p)) && !keepOnWipe.has(k));
    function wipeLocal() {
        for (const key of wipeKeys(localStorage)) localStorage.removeItem(key);
        for (const key of wipeKeys(sessionStorage)) sessionStorage.removeItem(key);
        // Whoever clears a browser is not new here: the guide must not write its first notice into the empty browser.
        try { sessionStorage.setItem('route-guide-told', '1'); } catch { }
        // Other open Route tabs reload so they cannot write their old in-memory state back.
        try { localStorage.setItem('route-suite:wiped', String(Date.now())); localStorage.removeItem('route-suite:wiped'); } catch { }
        return wipeKeys(localStorage).length === 0;
    }
    // Local map files of RouteMap (images, PDF) and earlier states of Drive sync are in IndexedDB. A blocked database must not stop the rest of the wipe.
    const wipeFiles = name => new Promise(done => {
        const timer = setTimeout(() => done(false), 3000), finish = ok => { clearTimeout(timer); done(ok); };
        try { const request = indexedDB.deleteDatabase(name); request.onsuccess = () => finish(true); request.onerror = () => finish(false); } catch { finish(false); }
    });
    function wipeDialog() {
        const m = model(), cloud = routeDrive.cloudState();
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = Array.from(crypto.getRandomValues(new Uint32Array(5)), n => chars[n % chars.length]).join('');
        const works = m.works.length + m.loose.reduce((n, r) => n + (r.subs?.length || 0), 0);
        const cloudBlock = !cloud.connected ? '' : `<div class="danger-cloud">
                <p><b>${t('Google Drive','Google Drive')}${cloud.email ? ' · ' + escape(cloud.email) : ''}</b></p>
                <p class="hint">${t('Šajā pārlūkā sinhronizācija tiks atvienota. Šifrētā kopija Google Drive paliek: ja atkal pieslēgsies ar šo kontu, dati atgriezīsies.','Sync is disconnected in this browser. The encrypted Google Drive copy stays: connecting this account again brings the data back.')}</p>
                ${cloud.live ? `<label class="danger-check"><input type="checkbox" id="wipe-cloud"><span>${t('Dzēst arī Google Drive kopiju (visām ierīcēm)','Also delete the Google Drive copy (all devices)')}</span></label>
                <p class="danger-cloud-warn" id="wipe-cloud-warn" hidden>${t('Arī citas ierīces ar šo kontu vairs nevarēs atjaunot datus no Drive. Lokālie dati citās ierīcēs paliek.','Other devices with this account can no longer restore from Drive. Local data on other devices stays.')}</p>`
                : `<p class="hint">${t('Lai dzēstu arī Drive kopiju, vispirms pieslēdzies Google (mākonītis galvenē).','To delete the Drive copy too, sign in to Google first (cloud in the header).')}</p>`}
            </div>`;
        const dialog = document.createElement('dialog');
        dialog.className = 'danger-dialog';
        dialog.setAttribute('aria-labelledby', 'wipe-title');
        dialog.innerHTML = `<form method="dialog" class="danger-box"><div class="danger-ico" aria-hidden="true">!</div><h2 id="wipe-title">${t('Notīrīt visus datus šajā pārlūkā?','Clear all data in this browser?')}</h2>
            <p class="muted">${t('Tiks neatgriezeniski dzēsts:','Permanently deleted:')}</p><ul class="danger-list">
            <li>${t('Aktivitātes','Activities')}: ${data.activities.length} · ${t('grupas','groups')}: ${data.groups.length}</li>
            <li>${t('Kartītes','Cards')}: ${m.cards.length} · ${t('saņemtie darbi','received works')}: ${works}</li>
            <li>${t('Visas atslēgas — saņemtos iesniegumus vairs nevarēs atšifrēt','All keys — received submissions can no longer be decrypted')}</li></ul>
            <p class="hint">${t('Atjaunot varēs tikai no pilnās kopijas.','Restore is possible only from the full backup.')} <a href="#data" class="danger-backup">${t('Lejupielādēt kopiju','Download backup')}</a></p>
            ${window.routeLicence ? `<p class="hint">${t('Citu kontu dati, kas noglabāti šajā pārlūkā, netiek dzēsti.','Data of other accounts kept in this browser is not deleted.')}</p>` : ''}
            ${cloudBlock}
            <label class="danger-step danger-check"><input type="checkbox" id="wipe-ok"><span><b>1.</b> ${t('Saprotu, ka dati tiks dzēsti','I understand the data will be deleted')}</span></label>
            <div class="danger-step off" id="wipe-step2"><span><b>2.</b> ${t('Ieraksti kodu','Type the code')}</span><code class="danger-code" aria-label="${code.split('').join(' ')}">${code}</code></div>
            <input id="wipe-code" class="danger-input" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" disabled aria-label="${t('Apstiprinājuma kods','Confirmation code')}">
            <p class="danger-err" id="wipe-err" role="alert" hidden></p>
            <div class="danger-actions"><button type="button" class="ghost" value="cancel">${t('Atcelt','Cancel')}</button><button type="button" class="danger" id="wipe-go" disabled>${t('Dzēst neatgriezeniski','Delete permanently')}</button></div></form>`;
        document.body.append(dialog);
        const ok = dialog.querySelector('#wipe-ok'), input = dialog.querySelector('#wipe-code'), go = dialog.querySelector('#wipe-go'), alsoCloud = dialog.querySelector('#wipe-cloud'), err = dialog.querySelector('#wipe-err');
        const update = () => {
            input.disabled = !ok.checked; dialog.querySelector('#wipe-step2').classList.toggle('off', !ok.checked);
            go.disabled = !(ok.checked && input.value.trim().toUpperCase() === code);
            go.textContent = alsoCloud?.checked ? t('Dzēst šeit un Google Drive','Delete here and on Google Drive') : t('Dzēst neatgriezeniski','Delete permanently');
            const warn = dialog.querySelector('#wipe-cloud-warn'); if (warn) warn.hidden = !alsoCloud?.checked;
        };
        ok.addEventListener('change', update); input.addEventListener('input', update); alsoCloud?.addEventListener('change', update);
        dialog.querySelector('button[value=cancel]').addEventListener('click', () => dialog.close());
        dialog.querySelector('.danger-backup').addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => dialog.remove());
        go.addEventListener('click', async () => {
            if (go.disabled) return;
            go.disabled = true; err.hidden = true;
            if (alsoCloud?.checked) {
                try { await routeDrive.eraseCloud(); }
                catch (e) {
                    // Nothing is deleted locally when the cloud step fails: the user decides again.
                    err.textContent = t('Google Drive kopiju neizdevās dzēst. Lokālie dati nav dzēsti. Pārbaudi savienojumu vai pieslēdzies vēlreiz.','The Google Drive copy could not be deleted. Local data was not deleted. Check the connection or sign in again.');
                    err.hidden = false; routeDev.log('W', 'wipe: drive erase failed ' + e.message); update(); return;
                }
            }
            wipeLocal();
            const keepMaps = window.routeLicence && await routeLicenceCard.wipeMaps().catch(() => true);
            for (const name of [...(keepMaps ? [] : ['route-suite-map']), 'route-suite-sync', 'route-received', 'route-go-run']) if (!await wipeFiles(name)) routeDev.log('W', 'wipe: files were not deleted: ' + name);
            routeDev.log('I', 'wipe: local data cleared' + (alsoCloud?.checked ? ' + drive copy' : ''));
            dialog.close();
            location.replace(location.pathname + '#overview');
            location.reload();
        });
        dialog.showModal();
        ok.focus();
    }

    // Workspace entry (RouteCheck pattern): Google or local before the instructor panel.
    // Participants never see it: their links open RouteWrite before Master starts.
    const entryChoice = () => routeDrive.entryChoice();
    const chooseEntry = mode => routeDrive.chooseEntry(mode,!!main.querySelector('#entry-remember')?.checked);
    // After the choice, return to the tool that asked for it, otherwise to the overview.
    function leaveEntry() {
        const target = routeDrive.returnTarget();
        if (target) return location.replace(target);
        const asked = location.hash.slice(1);
        const next = asked && asked !== 'account' ? '#' + asked : '#overview';
        if (location.search) history.replaceState(null,'',location.pathname + next);
        location.hash = next;
        if (location.hash === next) render();
    }
    // The work on this device belongs to one account at a time (apps/licence/card.js): when it changes hands, the page is read anew.
    async function enterAccount() {
        let moved; try { moved = await routeLicenceCard.settle(); } catch (error) { routeDev.log('E','Konta maiņa: ' + (error?.name || '') + ' ' + (error?.message || '')); return routeLicenceCard.problem('storage'); }
        routeDrive.chooseEntry('local',true); // Only where to go; who may enter is asked every time (routeLicence.inside).
        if (!moved) return leaveEntry();
        const target = routeDrive.returnTarget(), asked = location.hash.slice(1); if (target) return location.replace(target);
        history.replaceState(null,'',location.pathname + (asked && asked !== 'account' ? '#' + asked : '#overview')); location.reload();
    }
    function exitWorkspace() {
        routeDrive.clearEntry();
        routeDrive.forget();
        if (routeDrive.account().live) routeDrive.run('off');
        // Signed out on «Mans konts» itself: the address stays, so the first page has to be drawn here.
        if (location.hash.startsWith('#account')) { history.replaceState(null,'','#account'); render(); } else location.hash = '#account';
    }
    // V5.9.2: a bookmarked instructor page (e.g. #activities) also asks for the workspace first, as the tools do;
    // after the choice the page that was asked for opens. Public pages (privacy, guide, about) never ask.
    const publicViews = new Set(['privacy', 'guide', 'about']);
    const showingEntry = view => (view === 'account' && !withAccounts()) || (!routeDrive.entered() && !publicViews.has((view || '').split('/')[0]));
    // With licences (docs/ACCOUNTS-LICENSING.md) the first page asks who you are, not where the data is: it always stays on the device, and Drive is
    // turned on afterwards. Without an account there is only the demonstration;
    // if the licence server does not answer, the work that is already on this device still opens.
    const ROUTE_TOOLS = [['routecards','RouteCards'],['routecheck','RouteCheck'],['routemap','RouteMap Studio'],['routego','RouteGo'],['routelab-lead','RouteLab']];
    const withAccounts = () => typeof routeLicenceCard !== 'undefined' && !window.ROUTE_DEMO;
    function accountPage() {
        const returning = routeDrive.returnTarget();
        return `<section class="card workspace-entry" aria-labelledby="entry-title">${window.ROUTE_BETA ? `<h1 id="entry-title">RouteMaster</h1><p class="muted mt-s">${t('Tu esi beta testētājs un jau esi pieslēdzies.','You are a beta tester and already signed in.')}</p>
            <div class="workspace-entry-actions"><button type="button" class="primary" id="entry-account">${t('Turpināt','Continue')}</button></div>` : routeLicenceCard.entry(returning ? ROUTE_TOOLS.find(([path]) => returning.includes('/' + path + '/'))?.[1] : '')}
        </section>`;
    }
    function entryPage() {
        const acc = routeDrive.account(), chosen = entryChoice();
        routeDrive.preload();
        if (withAccounts()) return accountPage();
        return `<section class="card workspace-entry" aria-labelledby="entry-title">
            <h1 id="entry-title">${t('Pieteikšanās RouteMaster','Sign in to RouteMaster')}</h1>
            <p class="muted mt-s">${t('Pieslēdzies ar Google vai turpini vietējā darba vidē.','Sign in with Google or continue in the local workspace.')}${routeDrive.returnTarget() ? ' ' + t('Pēc tam atvērsies','Then you will return to') + ' ' + (routeDrive.returnTarget().includes('/routecards/') ? 'RouteCards' : 'RouteCheck') + '.' : ''}</p>
            <div class="workspace-entry-actions" id="entry-actions">
                ${window.ROUTE_DEMO ? '' : `<button type="button" class="primary" id="entry-google">${routeFamily.icon('cloud')}${t('Pieslēgties ar Google','Sign in with Google')}</button>`}
                <button type="button" id="entry-local">${t('Turpināt lokāli','Continue locally')}</button>
                ${acc.linked && acc.email ? `<button type="button" class="ghost" id="entry-recent">${t('Atvērt pēdējo Google darba vidi','Open last Google workspace')}<small>${escape(acc.email)}</small></button>` : ''}
            </div>
            <div id="entry-drive" hidden>${routeDrive.panel(t)}</div>
            <label class="check workspace-entry-remember"><input id="entry-remember" type="checkbox" ${chosen?.remember ? 'checked' : ''}>${t('Atcerēties manu izvēli','Remember my choice')}</label>
            ${(chosen || acc.live) && !routeDrive.returnTarget() ? `<a class="button ghost" href="#overview">${t('Atpakaļ','Back')}</a>` : ''}
            <p class="hint">${t('Google: vadītāja dati šifrēti tavā Google Drive un pieejami citās tavās ierīcēs. Lokāli: dati paliek tikai šajā pārlūkā. Dalībniekiem nav jāpiesakās — viņi atver uzdevuma saiti vai QR.','Google: instructor data is encrypted in your Google Drive and available on your other devices. Local: data stays in this browser only. Participants do not sign in; they open the task link or QR.')}</p>
        </section>`;
    }
    const whereText = () => {
        const acc = routeDrive.account(), lic = typeof routeLicence === 'undefined' || window.ROUTE_DEMO ? null : routeLicence.account();
        return acc.live ? 'Google · ' + escape(acc.email) : acc.linked ? t('Google Drive piesaistīts, bet šajā cilnē nav pieslēgts','Google Drive linked but not signed in in this tab') + (acc.email ? ' · ' + escape(acc.email) : '') : lic ? t('Google konts ','Google account ') + escape(lic.email) + t(', dati šajā ierīcē (Drive nav savienots)',', data on this device (Drive not connected)') : t('Vietējā darba vide','Local workspace');
    };
    function workspaceCard() {
        return section(t('Pašreizējā darba vide','Current workspace'),
            `<p class="muted" id="workspace-where">${whereText()}</p>
            <div class="tools"><a class="button" href="#account">${t('Izvēlēties darba vidi','Choose workspace')}</a><button type="button" class="ghost" id="exit-workspace">${t('Iziet no darba vides','Leave workspace')}</button></div>
            <p class="hint">${t('Iziešana atvieno Google šajā cilnē. Dati paliek šajā pārlūkā; koplietotā datorā lieto atsevišķu pārlūka profilu.','Leaving disconnects Google in this tab. Data stays in this browser; use a separate browser profile on a shared computer.')}</p>`);
    }
    // V5.10.0: system notifications on this computer (Windows / Chrome / installed app) for the bell's notices.
    function desktopNoticeSection() {
        const st = routeNotices?.desktopState?.() || 'unsupported';
        const text = {on:t('Ieslēgts. Jauni darbi, incidenti un pieprasījumi parādīsies kā sistēmas paziņojumi, kamēr RouteMaster ir atvērts (arī fonā vai kā lietotne).','On. New work, incidents and requests appear as system notifications while RouteMaster is open (also in the background or as an app).'),
            off:t('Izslēgts. Ieslēdzot pārlūks prasīs atļauju.','Off. Turning it on asks the browser for permission.'),
            denied:t('Pārlūkā paziņojumi šai vietnei ir bloķēti. Atļauj tos adreses joslas vietnes iestatījumos un mēģini vēlreiz.','Notifications are blocked for this site. Allow them in the address bar site settings and try again.'),
            unsupported:t('Šis pārlūks sistēmas paziņojumus neatbalsta.','This browser does not support system notifications.')}[st];
        return section(t('Paziņojumi datorā','Notifications on this computer'), `<p class="muted" id="desktop-state" data-state="${st}">${text}</p>
            <div class="tools">${st === 'on' ? `<button type="button" id="desktop-off">${t('Izslēgt','Turn off')}</button><button type="button" id="desktop-test">${t('Izmēģināt','Test')}</button>`
                : st === 'off' ? `<button type="button" class="primary" id="desktop-on">${t('Ieslēgt paziņojumus datorā','Turn on notifications')}</button>` : ''}</div>
`) + mailSection();
    }
    // V5.11.0 e-mail notices (server V3): a short e-mail when remote work, an incident or a request arrives — without content.
    // V5.11.2: default address = the Google account; connecting sends a code (server V4) that is typed in here.
    function mailSection() {
        const ok = typeof routeInbox !== 'undefined';
        const email = ok ? routeInbox.mail() : '', wait = ok ? routeInbox.pending() : null;
        const google = routeDrive.account()?.email || '';
        const value = wait?.email || email || google;
        const fromGoogle = !email && !wait && !!google;
        const code = wait ? `<form id="mail-code-form" class="mt mail-code"><p>${t('Uz','A code was sent to')} <b>${escape(wait.email)}</b> ${t('nosūtīts 6 ciparu kods. Ierakstiet to šeit.','— type the 6 digits here.')}</p>
                <label>${t('Kods no e-pasta','Code from the e-mail')}<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9 ]{6,7}" required></label>
                <button class="primary" type="submit">${t('Apstiprināt','Confirm')}</button><button type="button" id="mail-resend">${t('Sūtīt jaunu kodu','Send a new code')}</button></form>` : '';
        return section(t('E-pasta paziņojumi','E-mail notifications'), `<p class="muted">${t('Kad attālināti pienāk darbs, incidents, pieprasījums vai darba sākums, RouteMaster nosūta īsu e-pastu (bez darba satura), ne biežāk kā reizi 10 minūtēs.','When remote work, an incident, a request or a start notice arrives, RouteMaster sends a short e-mail (no work content), at most once per 10 minutes.')}</p>
            <form id="mail-form" class="mt"><label>${t('E-pasts','E-mail')}<input type="email" name="email" maxlength="254" autocomplete="email" value="${escape(value)}"></label><button class="primary" type="submit">${email ? t('Saglabāt','Save') : t('Pieslēgt','Connect')}</button>${email ? `<button type="button" id="mail-off">${t('Izslēgt','Turn off')}</button>` : ''}</form>
            ${fromGoogle ? `<p class="muted small">${t('Noklusējumā — Jūsu Google konta e-pasts. To var mainīt.','By default — your Google account e-mail. You can change it.')}</p>` : ''}
            ${code}
            <p class="muted small" id="mail-status" role="status">${email ? t('Savienots','Connected') + ': ' + escape(email) + '.' : wait ? '' : t('Nav pieslēgts.','Not connected.')}</p>`, 'mail');
    }
    // «Mans konts un licence»: apart from the settings of the tool. Opened from the account menu (apps/licence/licence.js).
    const myAccount = () => heading(t('Mans konts un licence','My account and licence')) + `<div class="account-page">${routeLicenceCard.card()}<div class="account-cards">${
        section('Google Drive',routeDrive.panel(t,true),'drive')}${
        section(t('Tavi dati','Your data'),`<p>${t('Glabājas šajā pārlūkā un pieder šim kontam.','Kept in this browser and belongs to this account.')}</p><a class="button" href="#data">${t('Apskatīt un eksportēt','View and export')}</a>`)}</div></div>`;
    function settings() {
        const profile = routeSuite.read('master-profile') || '';
        const acc = routeDrive.account();
        return heading(t('Iestatījumi', 'Settings')) +
            // With accounts the licence and Google Drive are in «Mans konts», not here.
            (withAccounts() ? '' : workspaceCard()) +
            (window.ROUTE_DEMO || withAccounts() ? '' : section('Google Drive',routeDrive.panel(t))) +
            section(t('Vadītāja profils', 'Instructor profile'),
                `<form id="master-profile"><label>${t('Vārds un uzvārds', 'Full name')}<input name="name" maxlength="60" value="${escape(profile)}"></label>${saveButton()}</form>` +
                (acc.live ? `<p class="hint">${t('Google konts','Google account')}: <b>${escape(acc.email)}</b></p>` : '') +
                (acc.name && acc.name !== profile.trim() ? `<div class="tools"><button type="button" class="ghost" id="profile-google" data-name="${escape(acc.name)}">${t('Izmantot vārdu no Google','Use name from Google')}: ${escape(acc.name)}</button></div>` : '')) +
            desktopNoticeSection() +
            section(t('Izskats un valoda', 'Appearance and language'), `<div class="tools">
                <label>${t('Valoda', 'Language')}<select id="language-pref"><option value="lv" ${!en ? 'selected' : ''}>Latviešu</option><option value="en" ${en ? 'selected' : ''}>English</option></select></label></div>
                ${routeFamily.stylePicker(en)}
                <p class="muted">${t('Valoda un izskats attiecas uz visiem Route rīkiem šajā pārlūkā.','Language and appearance apply to all Route tools in this browser.')}</p>`) +
            section(t('RouteCards un RouteCheck','RouteCards and RouteCheck'), ['check','sound'].map((key,i) =>
                `<label class="check mt"><input type="checkbox" data-pref="${key}" ${routeSuite.read('instructor-' + key) !== false ? 'checked' : ''}>
                ${i ? t('Skaņas signāls, skenējot darbus','Sound when scanning submissions') : t('Pārbaudīt dalībnieka izvēlēto vadītāju','Check the instructor selected by the participant')}</label>`).join('') +
                '<p class="muted">'+t('Pielaides, vērtēšanas kritērijus un uzraudzību iestati katrai kartītei atsevišķi RouteCards.','Set tolerances, grading and monitoring per card in RouteCards.')+'</p>'+actions('#assignments',t('Atvērt uzdevumus','Open assignments')));
    }

    // Results that other modules keep themselves (docs/ROUTE-DATA-CONTRACTS.md): one entry { activity } per received result, null
    // when it belongs to no activity. The menu and the overview count exactly what the «Rezultāti» page lists, so a module that adds
    // its block there adds its line here. A module that is not in this build or cannot be read counts as nothing.
    const RESULT_MODULES = {
        RouteGo: () => typeof routeGoMaster === 'undefined' ? [] : routeGoMaster.store.issues().flatMap(x => routeGoMaster.store.results(x.id).results.map(() => ({activity:x.context?.activity || null}))),
        RouteLab: () => typeof routeLabMaster === 'undefined' ? [] : routeLabMaster.tasks().flatMap(({task}) => routeLabMaster.results(task.id).map(() => ({activity:task.activity || null})))
    };
    function moduleWorks(active = liveActivities()) {
        const shown = new Set(active.map(a => a.id));
        return Object.values(RESULT_MODULES).reduce((n, read) => { try { return n + read().filter(x => !x.activity || shown.has(x.activity)).length; } catch (error) { console.error(error); return n; } }, 0);
    }
    // Counters as in RouteCheck navigation (V5.7.5): incidents are highlighted. Each says how much its page lists: archived activities do not count.
    function navCounts() {
        const active = (routeSuite.read('master')?.activities || []).filter(a => !a.archived);
        const out = {activities:active.length, assignments:0, results:moduleWorks(active), incidents:0};
        for (const {id:activity, groups} of active) for (const group of groups) for (const {task} of routeSuite.assignments({activity, group})) {
            out.assignments++;
            out.results += routeData.workCount({activity, group}, task);
            out.incidents += +routeSuite.read('incidents:' + keyOf(activity, group, task))?.count || 0;
        }
        return out;
    }
    function render() {
        masterIntake.close();
        document.documentElement.lang = en ? 'en' : 'lv';
        language.textContent = en ? 'EN' : 'LV';
        // The address of the old instructions keeps working.
        if (location.hash === '#help') history.replaceState(null, '', '#guide');
        const [view, id, group, task] = location.hash.slice(1).split('/');
        const routes = [
            ['overview', t('Pārskats', 'Overview'), overview, 'home'],
            ['activities', t('Aktivitātes', 'Activities'), activities, 'list'],
            ['assignments', t('Uzdevumi', 'Assignments'), () => workPage('assignments'), 'table'],
            ['inbox', t('Iesniegumi', 'Submissions'), () => workPage('inbox'), 'scan'],
            ['results', t('Rezultāti', 'Results'), results, 'results'],
            ['incidents', t('Incidenti', 'Incidents'), () => workPage('incidents'), 'flag'],
            ['simulations', t('Simulācijas', 'Simulations'), () => workPage('simulations'), 'phone'],
            ['groups', t('Grupas', 'Groups'), groups, 'table'],
            ['people', t('Dalībnieki', 'Participants'), people, 'user'],
            ['tools', t('Rīki', 'Tools'), () => heading(t('Rīki', 'Tools')) + toolCards(true), 'route'],
            ['data', t('Dati un kopija', 'Data and backup'), dataPage, 'data'],
            ['settings', t('Iestatījumi', 'Settings'), settings, 'sliders'],
            // The only instructor guide (docs/USER-GUIDE.md); #guide/<scenario> and #guide/document are its pages.
            ['guide', t('Ceļvedis', 'Guide'), () => { routeGuide.greeted(); return routeGuide.page(id); }, 'book'],
            ['about', t('Par rīku', 'About'), about, 'info'],
            ['privacy', t('Privātuma politika', 'Privacy policy'), privacy, 'info']
        ];
        const menu = ['menu', t('Vairāk','More'), () => {
            const sections = [];
            for (const [url, label, , icon] of routes) {
                if (groupLabels[url]) sections.push([groupLabels[url], '']);
                sections.at(-1)[1] += `<a class="nav-item" href="#${url}">${routeFamily.icon(icon)}${label}</a>`;
            }
            return heading(t('Izvēlne','Menu')) + '<div class="master-menu">' +
                sections.map(([title, links]) => section(title, links)).join('') + '</div>';
        }, 'menu'];
        const entry = showingEntry(view);
        document.body.classList.toggle('choosing-workspace', entry);
        if (entry) {
            document.title = t('Pieteikšanās RouteMaster','Sign in to RouteMaster');
            document.querySelector('#master-brand').innerHTML = routeFamily.brand('RouteMaster', en);
            document.querySelector('#master-back').hidden = true;
            const themeButton = document.querySelector('#theme');
            themeButton.innerHTML = routeFamily.icon(themePref() === 'auto' ? 'auto' : document.documentElement.dataset.theme === 'dark' ? 'moon' : 'sun');
            themeButton.setAttribute('aria-label', t('Mainīt stilu','Change style'));
            language.textContent = en ? 'EN' : 'LV';
            main.innerHTML = entryPage();
            routeDrive.paint();
            footer();
            return;
        }
        document.title = 'RouteMaster';
        const current = view === 'menu' ? menu : view === 'account' ? ['account', t('Mans konts un licence','My account and licence'), myAccount, 'user'] : routes.find(route => route[0] === view) || routes[0];
        const activity = current[0] === 'activities' && data.activities.find(item => item.id === id);
        const selectedGroup = activity && (activity.groups.includes(group) ? group : activity.groups[0]);
        activeContext = null;
        activeTask = null;
        if (selectedGroup) {
            activeContext = { activity: activity.id, group: selectedGroup };
            const assignments = routeSuite.assignments(activeContext);
            activeTask = assignments.find(entry => entry.task === task)?.task || assignments.at(-1)?.task;
        }
        const brandLink = document.querySelector('#master-brand');
        brandLink.innerHTML = routeFamily.brand('RouteMaster', en);
        brandLink.classList.add('brand-reload');
        brandLink.setAttribute('aria-label', t('Pārlādēt RouteMaster','Reload RouteMaster'));
        brandLink.setAttribute('data-tooltip', t('Pārlādēt RouteMaster','Reload RouteMaster'));
        document.querySelector('#family-menu').innerHTML = routeFamily.menu('RouteMaster', en, activeContext, activeTask);
        const themeButton = document.querySelector('#theme');
        themeButton.innerHTML = routeFamily.icon(themePref() === 'auto' ? 'auto' : document.documentElement.dataset.theme === 'dark' ? 'moon' : 'sun');
        themeButton.setAttribute('aria-label', t('Mainīt stilu','Change style'));
        themeButton.setAttribute('data-tooltip', t('Mainīt stilu','Change style'));
        const profile = routeSuite.read('master-profile') || '';
        const profileLink = document.querySelector('#profile'); profileLink.href = withAccounts() ? '#account' : '#settings';
        const initials = profile.trim().split(/\s+/).filter(Boolean).slice(0,2).map(word => [...word.replace(/[^\p{L}]/gu,'')][0] || '').join('').toLocaleUpperCase('lv');
        profileLink.innerHTML = '<span class="av ' + (initials ? '' : 'empty') + '" aria-hidden="true">' + (initials ? escape(initials) : routeFamily.icon('user')) + '</span><span class="profile-workspace" aria-hidden="true">' + t('Lokāli','Local') + '</span>';
        const profileLabel = (profile || t('Iestatījumi','Settings')) + ' · ' + t('Vietējā darba vide','Local workspace');
        profileLink.setAttribute('aria-label', profileLabel);
        profileLink.setAttribute('data-tooltip', profileLabel);
        language.setAttribute('aria-label', t('Mainīt valodu', 'Change language'));
        const groupLabels = {overview:'RouteMaster',groups:t('Lietotāju pārvaldība','User management'),tools:t('Vispārīgi','General')};
        const counts = navCounts();
        // V5.9.0: one menu for the whole instructor workspace — module pages sit next to Master sections.
        const moduleLinks = `<div class="nav-title">${t('Moduļi','Modules')}</div>` + [
            ['routecards/?view=tasks&return=overview', 'route', 'RouteCards · ' + t('Visi uzdevumi','All tasks')],
            ['routecards/?view=editor&return=overview', 'route', 'RouteCards · ' + t('Jauna kartīte','New card')],
            ['routecheck/?view=review&return=overview', 'results', 'RouteCheck · ' + t('Rezultātu pārskats','Results review')]
        ].map(([href, icon, label]) => `<a class="btn nav-item nav-module" href="${href}" title="${label}" data-tooltip="${label}">${routeFamily.brandIcon(label.split(" · ")[0])}<span>${label}</span></a>`).join('');
        document.querySelector('#nav').innerHTML = routes.filter(([url]) => url !== 'privacy').map(([url, label, , icon]) =>
            (url === 'groups' ? moduleLinks : '') + (groupLabels[url] ? `<div class="nav-title">${groupLabels[url]}</div>` : '') +
            `<a class="btn nav-item ${url === current[0] ? 'active' : ''}" href="#${url}" ${url === current[0] ? 'aria-current="page"' : ''} title="${label}" data-tooltip="${label}">${routeFamily.icon(icon)}<span>${label}</span>${counts[url] !== undefined ? `<span class="count${url === 'incidents' && counts[url] ? ' alert' : ''}" aria-hidden="true">${counts[url]}</span>` : ''}</a>`
        ).join('');
        document.querySelector('#navControls .nav-heading').textContent = t('Izvēlne','Menu');
        const tabs = [routes[0], routes[1], routes[3], routes[4], menu];
        const active = tabs.includes(current) ? current : menu;
        const bar = document.querySelector('#master-tabs');
        bar.setAttribute('aria-label', t('Galvenā izvēlne','Main navigation'));
        bar.innerHTML = tabs.map(([url,label,,icon]) =>
            `<a href="#${url}" ${url === active[0] ? 'aria-current="page"' : ''}>${routeFamily.icon(icon)}${url === 'inbox' ? t('Saņemt','Receive') : label}</a>`).join('');
        const back = document.querySelector('#master-back');
        back.hidden = current === routes[0];
        back.href = activity ? '#activities' : active === menu && current !== menu && matchMedia('(max-width:900px)').matches ? '#menu' : '#overview';
        back.setAttribute('aria-label', t('Atpakaļ','Back'));
        back.innerHTML = routeFamily.icon('arrow');
        updateNavToggle();
        main.innerHTML = activity ? activityPage(activity, group) : current[2]();
        main.querySelectorAll('form:has([data-activity-plan])').forEach(form => syncActivityPlan(form, true));
        routeDrive.paint();
        if (current[0] === 'inbox') masterIntake.mount(t,refreshInbox);
        if (routeDrive.entered() && current[0] !== 'guide') routeGuide.greet();
        footer();
        if (view === 'account' && id === 'licence') setTimeout(() => main.querySelector('#my-licence')?.scrollIntoView({ block: 'start' }));
    }
    function footer() {
        const ua = navigator.userAgent;
        const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : t('Pārlūks nav noteikts', 'Unknown browser');
        document.querySelector('#foot').innerHTML = routeFamily.footer('RouteMaster V' + ROUTE_FAMILY_VERSION, en, browser,
            '<a href="#about">' + t('Par rīku','About') + '</a><a class="privacy-trigger" href="#privacy">' + t('Privātuma politika', 'Privacy policy') + '</a>');
        routeDrive.paint();
    }

    async function archive(form, restore) {
        const output = main.querySelector('#archive-status');
        const password = form.elements.password.value;
        const file = form.elements.archiveFile.files[0];
        if (restore && !file) { output.textContent = t('Izvēlies .routebackup failu.','Choose a .routebackup file.'); return; }
        if (!restore && !instructorBackup.hasWork()) { output.textContent = t('Vēl nav vadītāja datu.','There is no instructor data yet.'); return; }
        for (const button of form.querySelectorAll('button')) button.disabled = true;
        output.textContent = t('Apstrādā kopiju…','Processing backup…');
        try {
            if (restore) {
                await instructorBackup.restore(file,password);
                location.replace('#overview');
                location.reload();
            } else {
                await instructorBackup.download(password);
                output.textContent = t('Šifrētā kopija sagatavota.','Encrypted backup created.');
            }
            form.reset();
        } catch (error) {
            output.textContent = error.message === 'other' ? t('Šī kopija ir no cita konta. Atjauno to kontā, kurā tā izveidota.','This copy is from another account. Restore it in the account that made it.') : error.message === 'occupied' ?
                t('Šeit jau ir vadītāja dati. Atjauno kopiju jaunā pārlūka profilā.','Existing instructor data found. Restore in a new browser profile.') :
                t('Neizdevās apstrādāt kopiju. Pārbaudi paroli, failu un brīvo vietu.','Could not process backup. Check password, file and available storage.');
        } finally {
            for (const button of form.querySelectorAll('button')) button.disabled = false;
        }
    }

    // The activity and group filters also apply to the RouteGo block.
    for (const type of ['change','click']) main.addEventListener(type, event => {
        if (goPath && event.target.closest?.('[data-res], #res-clear')) requestAnimationFrame(() => { const box = main.querySelector('#go-results'); if (box) box.innerHTML = routeGoMaster.results({...goContext(), activity:resFilter.activity, group:resFilter.group}); });
    });
    for (const type of ['input','change']) main.addEventListener(type, event => {
        const form = event.target.form;
        if (form?.querySelector('[data-activity-plan]')) syncActivityPlan(form);
    });
    main.addEventListener('click', async event => {
        const archive = event.target.closest('[data-case-archive]');
        if (archive) {
            routeNotices.archiveCase(archive.dataset.caseArchive, archive.dataset.caseRestore !== '1');
            refreshInbox();
            return;
        }
        const retry = event.target.closest('[data-case-retry]');
        if (retry) {
            // V5.12.7: visible progress on this record, then the outcome with its reason (kept in the record's history).
            const id = retry.dataset.caseRetry, status = retry.closest('.inbox-case')?.querySelector('[data-case-status]');
            retry.disabled = true; retry.setAttribute('aria-busy', 'true');
            const label = retry.textContent;
            retry.innerHTML = '<span class="sc-spin" aria-hidden="true"></span>' + escape(t('Pārbauda…','Checking…'));
            if (status) { status.dataset.state = 'busy'; status.textContent = t('Pārbauda serverī un šajā ierīcē…','Checking the server and this device…'); }
            let out;
            try { out = await masterIntake.retry(id); } catch { out = {status:'error', text:t('Pārbaudi neizdevās pabeigt.','The check could not be completed.')}; }
            refreshInbox();
            const fresh = main.querySelector(`[data-case-id="${CSS.escape(id)}"]`);
            const line = fresh?.querySelector('[data-case-status]');
            if (line) { line.dataset.state = out.ok ? 'ok' : 'bad'; line.textContent = (out.ok ? '✓ ' : '') + out.text; }
            // Received work leaves the waiting list: say so where the button was.
            if (!fresh || fresh.closest('details[data-focus="section:archived"]')) {
                const note = document.createElement('p'); note.className = 'notice ' + (out.ok ? 'ok' : 'bad'); note.setAttribute('role', 'status');
                note.textContent = (out.ok ? '✓ ' : '') + out.text + (out.ok ? ' ' + t('Ieraksts pārvietots uz arhīvu; darbs ir sadaļā «Saņemtie darbi».','The record moved to the archive; the work is in «Received work».') : '');
                main.querySelector('#assignment-list')?.prepend(note);
            }
            if (retry.isConnected) { retry.disabled = false; retry.removeAttribute('aria-busy'); retry.textContent = label; }
        }
    });
    main.addEventListener('click', event => {
        const link = event.target.closest('a[href*="routecards/"]');
        if (!link) return;
        const form = pendingActivitySettings();
        if (form) { event.preventDefault(); event.stopImmediatePropagation(); showPendingActivity(form); }
    }, true);
    main.addEventListener('submit', event => {
        event.preventDefault();
        const form = event.target;
        if (form.querySelector('[data-activity-plan]') && !syncActivityPlan(form)) { form.reportValidity(); return; }
        if (['assign','give-card'].includes(form.id)) {
            const pending = pendingActivitySettings();
            if (pending) { showPendingActivity(pending); return; }
        }
        if (form.id === 'intake') return masterIntake.receive(form);
        if (form.id === 'archive') return archive(form, event.submitter?.value === 'restore');
        if (form.id === 'mail-form' || form.id === 'mail-code-form') {
            const status = main.querySelector('#mail-status'), say = text => { status.textContent = text; };
            const done = async email => {
                const results = await routeInbox.setMail(email), ok = results.filter(r => r === 'ok').length;
                if (results.length && !ok && results.includes('not-verified')) return t('Adresi neizdevās apstiprināt. Mēģiniet vēlreiz.','The address could not be confirmed. Try again.');
                if (results.length && !ok && !results.includes('unknown-action')) return t('Neizdevās saglabāt. Pārbaudiet savienojumu.','Could not save. Check the connection.');
                return '';
            };
            const errorText = code => ({ 'bad-email': t('Nederīga e-pasta adrese.','Invalid e-mail address.'), wait: t('Kods tikko nosūtīts — pagaidiet minūti un pārbaudiet pastkasti.','A code was just sent — wait a minute and check your inbox.'),
                'bad-code': t('Nepareizs kods.','Wrong code.'), expired: t('Kods beidzies — pieprasiet jaunu.','The code expired — request a new one.'), 'no-code': t('Kods beidzies — pieprasiet jaunu.','The code expired — request a new one.'),
                locked: t('Pārāk daudz mēģinājumu — pieprasiet jaunu kodu.','Too many attempts — request a new code.'), 'mail-quota': t('Šodien e-pastu limits sasniegts. Mēģiniet rīt.','Today’s e-mail limit is reached. Try tomorrow.') }[code]
                || t('Neizdevās sazināties ar serveri. Pārbaudiet savienojumu.','Could not reach the server. Check the connection.') + (routeDev.on() ? ' (' + code + ')' : ''));
            for (const b of form.querySelectorAll('button')) b.disabled = true;
            (async () => {
                if (form.id === 'mail-code-form') {
                    say(t('Pārbauda…','Checking…'));
                    const r = await routeInbox.mailVerify(new FormData(form).get('code'));
                    if (r !== 'verified') { say(errorText(r)); for (const b of form.querySelectorAll('button')) b.disabled = false; return; }
                    render(); main.querySelector('#mail-status').textContent = t('E-pasts savienots. Uz to nosūtīta RouteMaster ziņa par savienojumu.','E-mail connected. RouteMaster sent a confirmation message to it.');
                    return;
                }
                const email = String(new FormData(form).get('email') || '').trim();
                if (!email) { await routeInbox.setMail(''); render(); return; }
                say(t('Sūta kodu…','Sending a code…'));
                const r = await routeInbox.mailStart(email);
                if (r === 'pending') { render(); return; }
                if (r === 'verified' || r === 'v3') {
                    const fail = await done(email);
                    render(); main.querySelector('#mail-status').textContent = fail || t('Savienots','Connected') + ': ' + email + '.' + (r === 'v3' && routeDev.on() ? ' (server V3: bez koda)' : '');
                    return;
                }
                say(errorText(r)); for (const b of form.querySelectorAll('button')) b.disabled = false;
            })();
            return;
        }
        // Only a new activity asks the licence; groups, people and changes never do.
        if (['quick-card', 'activity'].includes(form.id) && window.routeLicence && !routeLicence.may('activity.new')) return;
        const values = new FormData(form);
        const name = values.get('name')?.trim().slice(0, 120);
        const group = values.get('group') || '';
        const groupExists = data.groups.some(item => item.id === group);
        try {
            if (form.id === 'quick-card') {
                const groupName = values.get('newGroup')?.trim();
                if (!name || (!groupExists && !groupName)) throw Error();
                const id = groupExists ? group : crypto.randomUUID();
                const activity = { id: crypto.randomUUID(), name, groups:[id], tool:'RouteCards', finalApproval:true };
                editData(next => {
                    if (!groupExists) next.groups.push({ id, name:groupName });
                    next.activities.push(activity);
                });
                location.assign(toolPath('routecards', activity, id));
                return;
            }
            if (form.id === 'give-card') {
                const activity = data.activities.find(a => a.id === form.dataset.activity), card = values.get('card');
                if (!activity || !card) throw Error();
                routeSuite.write('chosen-card:' + routeSuite.suffix({ activity: activity.id, group: form.dataset.group }), card);
                render(); status.textContent = t('Kartīte izvēlēta. Atveriet uzdevuma lapu, lai iestatītu laiku un sāktu.','Card chosen. Open the assignment page to set the time and start.');
                goFocus('', 'chosen:' + form.dataset.group);
                return;
            }
            if (form.id === 'give-map') {
                const activity = data.activities.find(a => a.id === form.dataset.activity), map = routeSuite.id(values.get('map'));
                if (!activity || !map) throw Error();
                location.assign(toolPath('routemap', activity, form.dataset.group) + '#' + map + '/cards');
                return;
            }
            if (form.id === 'master-profile') {
                routeSuite.write('master-profile', (name || '').slice(0, 60));
            } else if (form.id === 'assign' && (groupExists || values.get('newGroup')?.trim())) {
                const activity = data.activities.find(item => item.id === location.hash.split('/')[1]);
                if (!activity) return;
                const fresh = values.get('newGroup')?.trim().slice(0, 120);
                const existing = fresh && data.groups.find(item => item.name.trim().toLowerCase() === fresh.toLowerCase());
                const id = fresh ? existing?.id || crypto.randomUUID() : group;
                editData(next => {
                    if (fresh && !existing) next.groups.push({ id, name: fresh });
                    const target = next.activities.find(item => item.id === activity.id);
                    if (!target.groups.includes(id)) target.groups.push(id);
                });
                status.textContent = t('Grupa pievienota aktivitātei.', 'Group added to the activity.');
                goFocus(activityPath(activity.id, id), 'group:' + id);
                return;
            } else if (form.id === 'assign') {
                status.textContent = t('Izvēlies esošu grupu vai ieraksti jaunas grupas nosaukumu.', 'Choose an existing group or type a new group name.');
                return;
            } else if (form.id === 'activity' && name) {
                const id = crypto.randomUUID();
                editData(next => { next.activities.push(applyMode({ id, name, groups: [], tool: 'RouteCards', finalApproval: values.has('finalApproval'), created: Date.now() }, values)); });
                status.textContent = t('Aktivitāte izveidota. Pievieno grupu.', 'Activity created. Add a group.');
                goFocus(activityPath(id), 'activity-groups');
                return;
            } else if (name && ['activity', 'group', 'person'].includes(form.id)) {
                const entry = { id: crypto.randomUUID(), name };
                editData(next => {
                    if (form.id === 'activity') next.activities.push(applyMode({ ...entry, groups: [], tool: 'RouteCards', finalApproval: values.has('finalApproval') }, values));
                    if (form.id === 'group') next.groups.push(entry);
                    if (form.id === 'person') next.people.push({ ...entry, group: groupExists ? group : '' });
                });
            } else if (name && form.dataset.person) {
                editData(next => Object.assign(next.people.find(person => person.id === form.dataset.person), { name, group: groupExists ? group : '' }));
            } else if (name && form.dataset.group) {
                editData(next => { next.groups.find(item => item.id === form.dataset.group).name = name; });
            } else if (name && form.dataset.activity) {
                editData(next => { const target = next.activities.find(item => item.id === form.dataset.activity); target.name = name; target.finalApproval = values.has('finalApproval'); applyMode(target, values); });
            }
            status.textContent = t('Saglabāts.', 'Saved.');
            render();
        } catch { status.textContent = t('Neizdevās saglabāt.', 'Could not save.'); }
    });

    main.addEventListener('click', event => {
        const entryButton = event.target.closest('#entry-google,#entry-recent,#entry-local,#entry-account');
        if (entryButton) {
            if (entryButton.id === 'entry-account') return enterAccount();
            if (entryButton.id === 'entry-local') {
                chooseEntry('local');
                if (routeDrive.account().live) routeDrive.run('off');
                return leaveEntry();
            }
            chooseEntry('google');
            main.querySelector('#entry-actions').hidden = true;
            main.querySelector('#entry-drive').hidden = false;
            routeDrive.run('connect');
            return;
        }
        if (event.target.closest('#start-tasks')) return startTasks();
        if (event.target.closest('#exit-workspace')) return exitWorkspace();
        if (event.target.closest('#mail-off')) { routeInbox.setMail('').then(() => render()); return; }
        if (event.target.closest('#mail-resend')) { const p = routeInbox.pending(); if (p) { try { localStorage.removeItem('route-suite:v1:mail-pending'); } catch { } const f = main.querySelector('#mail-form'); f.querySelector('[name=email]').value = p.email; f.requestSubmit(); } return; }
        if (event.target.closest('#desktop-on,#desktop-off')) { routeNotices.desktopSet(!!event.target.closest('#desktop-on')).then(() => render()); return; }
        if (event.target.closest('#desktop-test')) { routeNotices.add({kind:'info', id:'desktop-test', title:t('RouteMaster paziņojumu pārbaude','RouteMaster notification test'), detail:t('Šādi izskatīsies paziņojumi par jauniem darbiem.','This is how notices about new work will look.'), href:'#settings'}); return; }
        if (event.target.closest('#wipe-all')) return wipeDialog();
        const googleName = event.target.closest('#profile-google');
        if (googleName) {
            routeSuite.write('master-profile', googleName.dataset.name.slice(0,60));
            return render();
        }
        const style = event.target.closest('[data-a=setTheme],[data-a=pickBg]');
        if (style) {
            const pick = style.dataset.a === 'pickBg';
            const id = pick ? 'custom' : style.dataset.v;
            setStyle(id, pick ? style.dataset.v : id === 'custom' ? main.querySelector('#bgPick').value : undefined);
            render();
            main.querySelector(`[data-a="${style.dataset.a}"][data-v="${style.dataset.v}"]`)?.focus({preventScroll:true});
            return;
        }
        const archiveBtn = event.target.closest('[data-archive-activity],[data-restore-activity],[data-delete-activity]');
        if (archiveBtn) {
            const id = archiveBtn.dataset.archiveActivity || archiveBtn.dataset.restoreActivity || archiveBtn.dataset.deleteActivity;
            const activity = data.activities.find(a => a.id === id);
            if (!activity) return;
            if (archiveBtn.dataset.deleteActivity) return deleteActivityDialog(activity);
            const archiving = !!archiveBtn.dataset.archiveActivity;
            editData(next => { const target = next.activities.find(a => a.id === id); if (archiving) target.archived = Date.now(); else delete target.archived; });
            status.textContent = archiving ? t(`«${activity.name}» arhivēta. To var atjaunot sadaļā «Aktivitātes» → «Arhīvs».`, `“${activity.name}” archived. Restore it in Activities → Archive.`) : t(`«${activity.name}» atjaunota.`, `“${activity.name}” restored.`);
            if (archiving) location.hash = '#activities'; else render();
            return;
        }
        const course = event.target.closest('[data-go-approve]');
        if (course) {
            const entry = routeGoMaster.approval(course.dataset.issue, course.dataset.goApprove);
            if (entry) try { editData(next => { next.final[entry[0]] = entry[1]; }); render(); } catch { status.textContent = t('Neizdevās saglabāt.', 'Could not save.'); }
            return;
        }
        const approval = event.target.closest('[data-approve]');
        if (approval) {
            const { activity, group, task, approve } = approval.dataset;
            const suffix = keyOf(activity, group, task);
            const delivery = routeSuite.read('results:' + suffix);
            const assignment = routeSuite.read('assignment:' + suffix);
            if (!ownDelivery(assignment, delivery)) return;
            const work = delivery.results.find(item => [suffix, item.id, item.revision].join(':') === approve);
            if (!work || workUntrusted(work, data.activities.find(a => a.id === activity))) return;
            try { editData(next => { next.final[approve] = { percent: work.percent, time: Date.now() }; }); render(); routeFinalSync.run(); }
            catch { status.textContent = t('Neizdevās saglabāt.', 'Could not save.'); }
        } else if (event.target.id === 'export') {
            const records = data.activities.flatMap(activity => activity.groups.flatMap(group =>
                routeSuite.assignments({ activity: activity.id, group }).map(assignment => {
                    const suffix = keyOf(activity.id, group, assignment.task);
                    return { suffix, assignment, delivery: routeSuite.read('results:' + suffix) };
                })
            ));
            const blob = new Blob([JSON.stringify({ format: 'routemaster', version: 1, data, records }, null, 2)], { type: 'application/json' });
            const anchor = document.createElement('a');
            anchor.href = URL.createObjectURL(blob);
            anchor.download = 'routemaster.json';
            anchor.click();
            setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
        }
    });

    main.addEventListener('change', async event => {
        if (event.target.id !== 'import' || !event.target.files?.length) return;
        try {
            const backup = JSON.parse(await event.target.files[0].text());
            if (backup.format !== 'routemaster' || backup.version !== 1 || !backup.data || !Array.isArray(backup.records)) throw Error();
            editData(next => {
                for (const kind of ['groups', 'people', 'activities']) {
                    for (const raw of backup.data[kind]) {
                        if (!routeSuite.id(raw?.id) || typeof raw.name !== 'string' || next[kind].some(item => item.id === raw.id)) continue;
                        const item = { id: raw.id, name: raw.name.slice(0, 120) };
                        if (kind === 'activities') {
                            item.groups = Array.isArray(raw.groups) ? [...new Set(raw.groups.filter(id => next.groups.some(group => group.id === id)))] : [];
                            item.tool = 'RouteCards';
                            item.finalApproval = raw.finalApproval !== false;
                            item.remote = raw.remote === true;
                            if (item.remote && raw.contact && typeof routeRemote !== 'undefined' && Object.hasOwn(routeRemote.kinds, raw.contact.kind)) item.contact = {kind: raw.contact.kind, to: String(raw.contact.to || '').slice(0, 80)};
                            if (item.remote && typeof raw.terms === 'string' && raw.terms.trim()) item.terms = raw.terms.trim().slice(0, 300);
                            if (item.remote && /^\d{4}-\d{2}-\d{2}$/.test(raw.until || '')) item.until = raw.until;
                        }
                        if (kind === 'people') item.group = next.groups.some(group => group.id === raw.group) ? raw.group : '';
                        next[kind].push(item);
                    }
                }
                for (const [id, value] of Object.entries(backup.data.final || {})) {
                    if (/^[\w:-]{1,505}$/.test(id) && Number.isFinite(value?.percent) && Number.isFinite(value.time) && !Object.hasOwn(next.final, id)) {
                        next.final[id] = { percent: value.percent, time: value.time };
                    }
                }
            });
            for (const record of backup.records) {
                const [activity, group] = String(record?.suffix).split(':');
                if (!data.activities.find(item => item.id === activity)?.groups.includes(group)) continue;
                if (!routeSuite.id(record.assignment?.task) || record.suffix !== keyOf(activity, group, record.assignment.task) || typeof record.assignment.title !== 'string') continue;
                const current = routeSuite.read('assignment:' + record.suffix);
                if (current && current.task !== record.assignment.task) continue;
                if (!current) routeSuite.write('assignment:' + record.suffix, { task: record.assignment.task, title: record.assignment.title.slice(0, 120),
                    ...(routeSuite.id(record.assignment.publication) ? {publication: record.assignment.publication} : {}),
                    ...(/^#task=[\w-]+$/.test(record.assignment.learner || '') ? {learner: record.assignment.learner} : {}),
                    ...(record.assignment.draft === true ? {draft:true} : {}), ...(record.assignment.inactive === true ? {inactive:true} : {}),
                    ...(Number.isSafeInteger(record.assignment.reviewRevision) ? {reviewRevision:record.assignment.reviewRevision} : {}) });
                if (!routeSuite.read('results:' + record.suffix) && record.delivery?.task === record.assignment.task && Array.isArray(record.delivery.results)) {
                    const results = record.delivery.results.filter(work => routeSuite.id(work?.id) && typeof work.name === 'string' &&
                        [work.revision, work.points, work.maximum, work.percent].every(Number.isFinite)
                    ).map(({ id, name, revision, points, maximum, percent }) => ({ id, name: name.slice(0, 120), revision, points, maximum, percent }));
                    routeSuite.write('results:' + record.suffix, { task: record.delivery.task, reviewRevision: Number.isSafeInteger(record.delivery.reviewRevision) ? record.delivery.reviewRevision : 0, results });
                }
            }
            status.textContent = t('Kopija apvienota.', 'Backup merged.');
            render();
        } catch { status.textContent = t('Kopiju neizdevās ielādēt pilnībā.', 'The backup could not be fully imported.'); }
    });

    const changeLanguage = value => { en = value === 'en'; routeSuite.write('language', value); localStorage.setItem('route-suite:v1:ui-language', value); render(); };
    language.addEventListener('click', () => changeLanguage(en ? 'lv' : 'en'));
    const theme = document.querySelector('#theme');
    theme.addEventListener('click', () => {
        setStyle(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
        render();
    });
    main.addEventListener('change', event => {
        if (event.target.id === 'bgPick') { setStyle('custom',event.target.value); render(); }
        if (['check','sound'].includes(event.target.dataset.pref)) {
            routeSuite.write('instructor-' + event.target.dataset.pref, event.target.checked);
        }
        if (event.target.matches('#quick-card select')) {
            const input = event.target.form.elements.newGroup;
            input.disabled = !!event.target.value;
            input.closest('label').hidden = input.disabled;
        }
        if (event.target.id === 'language-pref') changeLanguage(event.target.value);
    });
    const toggle = document.querySelector('#nav-toggle');
    toggle.innerHTML = routeFamily.icon('sidebar');
    function updateNavToggle() {
        const collapsed = document.querySelector('#layout').classList.contains('nav-collapsed');
        const label = collapsed ? t('Atvērt sānu navigāciju','Expand navigation') : t('Sakļaut sānu navigāciju','Collapse navigation');
        toggle.setAttribute('aria-expanded', String(!collapsed));
        toggle.setAttribute('aria-label', label);
        toggle.setAttribute('data-tooltip', label);
    }
    toggle.addEventListener('click', () => {
        document.querySelector('#layout').classList.toggle('nav-collapsed');
        updateNavToggle();
    });
    // RouteCheck pattern: the logo reloads the instructor page (data is already saved on every change).
    document.querySelector('#master-brand').addEventListener('click', event => {
        if (document.body.classList.contains('choosing-workspace')) return event.preventDefault();
        event.preventDefault();
        if (main.querySelector('form[data-editing]') && !confirm(t('Nesaglabātās izmaiņas formā tiks zaudētas. Pārlādēt?','Unsaved form changes will be lost. Reload?'))) return;
        location.reload();
    });
    // Toast: a status message disappears by itself after a few seconds; navigation keeps the latest message briefly.
    let toastTimer = 0;
    new MutationObserver(() => { clearTimeout(toastTimer); if (status.textContent) toastTimer = setTimeout(() => { status.textContent = ''; }, 4500); }).observe(status, {childList:true, characterData:true, subtree:true});
    addEventListener('hashchange', () => { render(); routeFamily.scrollTo(0,0); });
    // V5.13.2 summary status from the server (V10 grade.status), on every Master page; redraw results when it changes.
    if (typeof routeSummarySync !== 'undefined') routeSummarySync.start(() => { if (/^#(results|overview|activities)/.test(location.hash || '#overview')) render(); });
    const refreshResults = () => { saveResFilter(); const box = main.querySelector('#res-body'); if (box) box.innerHTML = resultsBody(); };
    // V5.12.10: a filter change clears the selection — approving or exporting must never touch works that are no longer shown.
    const filterChanged = () => { if (resPicked.size) { resPicked.clear(); status.textContent = t('Filtri mainīti — atzīmējums notīrīts.','Filters changed — selection cleared.'); } refreshResults(); };
    main.addEventListener('input', event => { const key = event.target.dataset?.res; if (key === 'q') { resFilter.q = event.target.value; filterChanged(); } });
    main.addEventListener('change', event => {
        if (event.target.matches?.('[data-act-pick]')) {
            const n = main.querySelectorAll('[data-act-pick]:checked').length, button = main.querySelector('#act-archive-picked');
            if (button) { button.disabled = !n; button.textContent = t('Arhivēt atzīmētās','Archive selected') + (n ? ` (${n})` : ''); }
            return;
        }
        const box = event.target.closest?.('[data-res-pick],[data-res-pick-all]');
        if (box) {
            const keys = box.dataset.resPickAll !== undefined ? box.dataset.resPickAll.split(',').filter(Boolean) : [box.dataset.resPick];
            for (const key of keys) box.checked ? resPicked.add(key) : resPicked.delete(key);
            refreshResults(); return;
        }
        const key = event.target.dataset?.res; if (key && key !== 'q') { resFilter[key] = event.target.value; key === 'sort' ? refreshResults() : filterChanged(); }
    });
    // CSV for Excel (semicolon, UTF-8 with BOM): one row per work with the same columns as the table.
    function downloadCsv(works) {
        const cell = v => { const x = String(v ?? ''); return /[;"\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
        const rows = [[t('Vārds','Name'), t('Grupa','Group'), t('Skola','School'), t('Aktivitāte','Activity'), t('Uzdevums','Assignment'), t('Punkti','Points'), t('Maksimums','Maximum'), '%', t('Līmenis','Level'), t('Laiks','Time'), t('Iesniegts','Submitted'), t('Pārkāpumi','Incidents'), t('Statuss','Status')]]
            .concat(works.map(w => [w.name, w.groupLabel, w.detail?.school, w.row.activity.name, w.row.assignment.title, w.points, w.maximum, w.percent, w.level, durFmt(w.detail?.dur), w.detail?.sent || (w.updated ? new Date(w.updated).toLocaleString('lv-LV') : ''), w.detail?.viol ?? '', w.status.label]));
        // Only a selection with simulated work gets the extra column, so ordinary files keep their form.
        const grids = works.map(w => routeSuite.simText(w.detail?.sim, en));
        if (grids.some(Boolean)) rows.forEach((row, i) => row.push(!i ? t('Režģis','Grid') : grids[i - 1] ? `${grids[i - 1].mark}; ${grids[i - 1].unit}` : t('Īsts','Real')));
        const blob = new Blob(['\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
        const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'RouteMaster-rezultati-' + new Date().toISOString().slice(0, 10) + '.csv' });
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        status.textContent = t(`CSV: ${works.length} darbi.`, `CSV: ${works.length} works.`);
    }
    main.addEventListener('click', event => {
        const view = event.target.closest('[data-res-view]');
        if (view) { resFilter.view = view.dataset.resView; main.querySelectorAll('[data-res-view]').forEach(b => b.setAttribute('aria-pressed', String(b === view))); refreshResults(); return; }
        if (event.target.closest('#res-clear')) { resPicked.clear(); resFilter = {q:'',activity:'',group:'',task:'',level:'',status:'',mode:'',sort:'new',view:resFilter.view}; saveResFilter(); render(); return; }
        if (event.target.closest('#act-archive-picked')) {
            const ids = [...main.querySelectorAll('[data-act-pick]:checked')].map(b => b.dataset.actPick);
            if (!ids.length) return;
            editData(next => { for (const a of next.activities) if (ids.includes(a.id)) a.archived = Date.now(); });
            status.textContent = t(`Arhivētas: ${ids.length}. Tās var atjaunot sadaļā «Arhīvs».`, `Archived: ${ids.length}. Restore them in Archive.`);
            render(); return;
        }
        if (event.target.closest('#res-pick-clear')) { resPicked.clear(); refreshResults(); return; }
        const codeBtn = event.target.closest('[data-res-code], [data-res-code-new], [data-res-code-close]');
        if (codeBtn) {
            const key = codeBtn.dataset.resCode ?? codeBtn.dataset.resCodeNew ?? codeBtn.dataset.resCodeClose;
            if (codeBtn.dataset.resCodeClose !== undefined || (codeBtn.dataset.resCode !== undefined && resCodes.has(key) && !resCodes.get(key).pending)) { resCodes.delete(key); paintCode(key); return; }
            const w = resultWorks(model()).find(x => workKey(x) === key);
            if (w && !resCodes.get(key)?.pending) issueCode(w);
            return;
        }
        if (event.target.closest('#res-approve-picked')) {
            const works = filterWorks(resultWorks(model())).filter(w => resPicked.has(workKey(w)) && w.status.id === 'pending');
            editData(next => { for (const w of works) next.final[w.status.key] = { percent: w.percent, time: Date.now() }; });
            status.textContent = t(`Apstiprināti: ${works.length}.`, `Approved: ${works.length}.`);
            refreshResults(); routeFinalSync.run(); return;
        }
        if (event.target.closest('#res-csv-picked, #res-csv-all')) {
            const m = model(), works = event.target.closest('#res-csv-all') ? filterWorks(resultWorks(m)) : filterWorks(resultWorks(m)).filter(w => resPicked.has(workKey(w)));
            downloadCsv(works); return;
        }
        const open = event.target.closest('[data-res-open]');
        if (open) { const row = main.querySelector('#' + CSS.escape(open.dataset.resOpen)); if (row) { row.hidden = !row.hidden; open.setAttribute('aria-expanded', String(!row.hidden)); open.textContent = t('Posmi','Legs') + (row.hidden ? ' ▾' : ' ▴'); } }
    });
    main.addEventListener('click', async event => {
        const b = event.target.closest('[data-revoke]'); if (!b) return;
        const box = b.closest('[data-starts]'), name = b.closest('li')?.querySelector('b')?.textContent || '';
        if (!await routeConfirm({ title: t('Anulēt dalībnieka sesiju?', 'Revoke the participant session?'), text: t(`${name}: šajā sesijā vairs nevarēs iesniegt darbu, un vieta atbrīvosies.`, `${name}: no work can be submitted in this session any more, and the seat is freed.`), ok: t('Anulēt', 'Revoke'), cancel: t('Atcelt', 'Cancel') })) return;
        b.disabled = true;
        const out = await routeInbox.session('session.revoke', box.dataset.ib, box.dataset.pub, b.dataset.revoke);
        if (out?.ok) { const key = 'starts:' + box.dataset.starts, list = routeSuite.read(key) || []; routeSuite.write(key, list.map(x => x.id === b.dataset.revoke ? { ...x, revoked: Date.now() } : x)); status.textContent = t('Sesija anulēta.', 'Session revoked.'); render(); }
        else { b.disabled = false; status.textContent = t('Sesiju neizdevās anulēt: ', 'Could not revoke the session: ') + (out?.error || ''); }
    });
    // V5.11.6: a whole table row / list row opens its work, person or session (the first row link in it),
    // unless a button, link, field or checkbox in that row was clicked.
    main.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || getSelection()?.toString()) return;
        if (event.target.closest('a, button, input, select, textarea, label, summary, details, .tools, .sess-bar, [data-res-open]')) return;
        const row = event.target.closest('tr, ul.rows > li, .dash-row');
        const link = row && main.contains(row) ? row.querySelector('a.row-link[href], a.open-task[href]') : null;
        if (!link) return;
        if (event.ctrlKey || event.metaKey) window.open(link.href, '_blank'); else link.click();
    });

    // V5.11.6: selected sessions — select all, filter, delete with the slider + code dialog.
    const sessScope = id => main.querySelector(`[data-sess-list="${id}"]`);
    function sessPaint(id) {
        const list = sessScope(id); if (!list) return;
        const boxes = [...list.querySelectorAll('[data-sess-pick]')].filter(b => !b.closest('[hidden]'));
        const n = boxes.filter(b => b.checked).length, all = main.querySelector(`[data-sess-all="${id}"]`), del = main.querySelector(`[data-sess-delete="${id}"]`), count = main.querySelector(`[data-sess-count="${id}"]`);
        if (all) { all.checked = !!boxes.length && n === boxes.length; all.indeterminate = n > 0 && n < boxes.length; }
        if (del) del.disabled = !n;
        if (count) count.textContent = n ? t(`Atzīmētas: ${n}`, `Selected: ${n}`) : '';
    }
    main.addEventListener('change', event => {
        const pick = event.target.closest('[data-sess-pick]');
        if (pick) { const list = pick.closest('[data-sess-list]'); if (list) sessPaint(list.dataset.sessList); return; }
        const all = event.target.closest('[data-sess-all]');
        if (all) { const list = sessScope(all.dataset.sessAll); list?.querySelectorAll('[data-sess-pick]').forEach(b => { if (!b.closest('[hidden]')) b.checked = all.checked; }); sessPaint(all.dataset.sessAll); return; }
        const filter = event.target.closest('[data-sess-filter]');
        if (filter) {
            const list = sessScope(filter.dataset.sessFilter);
            list?.querySelectorAll('[data-sess-state]').forEach(row => { row.hidden = !!filter.value && row.dataset.sessState !== filter.value; if (row.hidden) { const b = row.querySelector('[data-sess-pick]'); if (b) b.checked = false; } });
            sessPaint(filter.dataset.sessFilter);
        }
    });
    main.addEventListener('click', event => {
        const del = event.target.closest('[data-sess-delete]'); if (!del) return;
        const keys = [...(sessScope(del.dataset.sessDelete)?.querySelectorAll('[data-sess-pick]:checked') || [])].map(b => b.dataset.sessPick);
        if (keys.length) deleteSessionsDialog(keys);
    });
    // One shared danger dialog for Master: what is deleted, a slider to slide to the end, then a random 5-character code.
    function dangerSlide({ title, items, kept, go }) {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = Array.from(crypto.getRandomValues(new Uint32Array(5)), n => chars[n % chars.length]).join('');
        const dialog = document.createElement('dialog');
        dialog.className = 'danger-dialog';
        dialog.innerHTML = `<form method="dialog" class="danger-box"><div class="danger-ico" aria-hidden="true">!</div><h2>${escape(title)}</h2>
            <p class="muted">${t('Tiks neatgriezeniski dzēsts:','Permanently deleted:')}</p><ul class="danger-list">${items.map(x => `<li>${escape(x)}</li>`).join('')}</ul>
            ${kept ? `<p class="hint">${escape(kept)} <a href="#data" class="danger-backup">${t('Lejupielādēt kopiju','Download backup')}</a></p>` : ''}
            <div class="danger-step"><span><b>1.</b> ${t('Pavelciet slīdni līdz galam, lai apstiprinātu','Slide to the end to confirm')}</span></div>
            <input type="range" class="danger-slide" min="0" max="100" value="0" aria-label="${t('Apstiprināšanas slīdnis','Confirmation slider')}">
            <div class="danger-step off" data-step2><span><b>2.</b> ${t('Ieraksti kodu','Type the code')}</span><code class="danger-code" aria-label="${code.split('').join(' ')}">${code}</code></div>
            <input class="danger-input" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" disabled aria-label="${t('Apstiprinājuma kods','Confirmation code')}">
            <div class="danger-actions"><button type="button" class="ghost" value="cancel">${t('Atcelt','Cancel')}</button><button type="button" class="danger" data-go disabled>${t('Dzēst neatgriezeniski','Delete permanently')}</button></div></form>`;
        document.body.append(dialog);
        const slide = dialog.querySelector('.danger-slide'), input = dialog.querySelector('.danger-input'), goBtn = dialog.querySelector('[data-go]');
        const update = () => {
            const slid = +slide.value >= 100;
            if (slid && !slide.disabled) { slide.disabled = true; input.disabled = false; dialog.querySelector('[data-step2]').classList.remove('off'); input.focus(); }
            goBtn.disabled = !(slid && input.value.trim().toUpperCase() === code);
        };
        slide.addEventListener('input', update); slide.addEventListener('change', () => { if (+slide.value < 100 && !slide.disabled) slide.value = 0; update(); });
        input.addEventListener('input', update);
        input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!goBtn.disabled) goBtn.click(); } });
        dialog.querySelector('button[value=cancel]').addEventListener('click', () => dialog.close());
        dialog.querySelector('.danger-backup')?.addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => dialog.remove());
        goBtn.addEventListener('click', () => { if (goBtn.disabled) return; dialog.close(); go(); });
        dialog.showModal();
        slide.focus();
    }
    // A session = Master assignment of a card for an activity group + its RouteCards group session (+ its retakes).
    function deleteSessionsDialog(keys) {
        const m = model(), prefix = 'route-suite:v1:';
        const cardsWs = (() => { try { return JSON.parse(localStorage.getItem('routemaster:routecards:v1:v4:workspace') || 'null'); } catch { return null; } })();
        const chosen = keys.map(k => k.split('|')).filter(x => x.length === 3);
        const taskIds = new Set(chosen.map(x => x[2]));
        // Retakes of a chosen group session go with it.
        for (const r of Object.values(cardsWs?.tasks || {})) if (r?.retake?.source && taskIds.has(r.retake.source) && r.routeContext) chosen.push([r.routeContext.activity, r.routeContext.group, r.id]), taskIds.add(r.id);
        const rows = chosen.map(([a, g, task]) => m.rows.find(r => r.activity.id === a && r.group === g && r.assignment.task === task) || { activity: data.activities.find(x => x.id === a) || { id: a, name: a }, group: g, assignment: { task, title: cardsWs?.tasks?.[task]?.title || task }, results: [] });
        const works = rows.reduce((n, r) => n + r.results.length, 0), active = rows.filter(r => cardsWs?.tasks?.[r.assignment.task] && !cardsWs.tasks[r.assignment.task].closed && r.live).length;
        dangerSlide({
            title: rows.length === 1 ? t(`Dzēst nodarbību «${rows[0].assignment.title}»?`, `Delete session “${rows[0].assignment.title}”?`) : t(`Dzēst ${rows.length} atzīmētās nodarbības?`, `Delete ${rows.length} selected sessions?`),
            items: [...rows.slice(0, 8).map(r => `${r.assignment.title} · ${groupName(r.group) || '–'} · ${r.activity.name} · ${r.results.length} ${t('darbi','works')}`), ...(rows.length > 8 ? [t(`un vēl ${rows.length - 8}`, `and ${rows.length - 8} more`)] : []),
                t(`Saņemtie darbi un rezultāti kopā: ${works}`, `Received works and results in total: ${works}`),
                t('Grupas sesija RouteCards ar tās atslēgu — šo nodarbību iesniegumus vairs nevarēs saņemt', 'The RouteCards group session with its key — submissions for these sessions can no longer be received'),
                ...(active ? [t(`Vēl nav beigtas: ${active} — dalībnieki tajās vairs nevarēs iesniegt`, `Not ended yet: ${active} — participants can no longer submit`)] : [])],
            kept: t('Paliek: kartītes (bibliotēkā), aktivitātes un grupas. Atjaunot varēs tikai no pilnās kopijas.', 'Kept: cards (library), activities and groups. Restore only from the full backup.'),
            go: () => {
                try {
                    const kinds = /^(assignment|results|managed-review|incidents|handoff|retake|starts):(.+)$/;
                    const targets = new Set(chosen.map(x => x.join(':')));
                    for (const k of Object.keys(localStorage)) {
                        if (!k.startsWith(prefix)) continue;
                        const hit = kinds.exec(k.slice(prefix.length));
                        if (hit && [...targets].some(t0 => hit[2] === t0 || hit[2].startsWith(t0 + ':'))) localStorage.removeItem(k);
                    }
                    for (const id of taskIds) localStorage.removeItem(prefix + 'grade-key:' + id);
                    for (const store of ['routemaster:routecards:v1:v4:workspace', 'routemaster:routecheck:v1:v4:workspace']) {
                        const ws = JSON.parse(localStorage.getItem(store) || 'null');
                        if (!ws?.tasks) continue;
                        let changed = false;
                        for (const id of taskIds) if (ws.tasks[id] && !ws.tasks[id].cardTemplate) { delete ws.tasks[id]; (ws.tomb ||= {})[id] = Date.now(); changed = true; }
                        if (!changed) continue;
                        if (!ws.tasks[ws.activeId]) ws.activeId = Object.keys(ws.tasks)[0] || '';
                        localStorage.setItem(store, JSON.stringify(ws));
                    }
                    editData(next => { for (const key of Object.keys(next.final)) if ([...targets].some(t0 => key.startsWith(t0 + ':'))) delete next.final[key]; });
                    status.textContent = t(`Dzēstas nodarbības: ${rows.length}.`, `Sessions deleted: ${rows.length}.`);
                } catch { status.textContent = t('Neizdevās dzēst.', 'Could not delete.'); }
                render();
            }
        });
    }
    document.addEventListener('click', event => {
        if (event.target.closest('#dev-open')) routeDev.open();
        else if (event.target.closest('#dev-off')) { routeDev.setOn(false); routeDev.log('I', 'Izstrādātāja režīms izslēgts'); render(); }
    });
    addEventListener('storage', event => { if (event.key === routeDev.onKey && location.hash === '#about') render(); });
    addEventListener('route-dev', () => { if (location.hash === '#about') render(); });
    function refreshPreferences() {
        en = (localStorage.getItem('route-suite:v1:ui-language') || routeSuite.read('language')) === 'en';
        data = routeSuite.read('master') || data;
        render();
    }
    addEventListener('pageshow', refreshPreferences);
    addEventListener('storage', event => {
        if (event.key === 'route-suite:v1:master') data = routeSuite.read('master') || data;
        if (main.querySelector('#intake') && /^route-suite:v1:(master$|assignment:|results:|incidents:|go-results:)/.test(event.key)) return refreshInbox();
        if (main.querySelector('form') && main.contains(document.activeElement)) return;
        if (/^route-suite:v1:(ui-language|master-profile|appearance|instructor-)/.test(event.key)) return refreshPreferences();
        if (main.contains(document.activeElement) && document.activeElement.closest('form')) return;
        if (event.key === 'route-suite:v1:master' || event.key?.startsWith('route-suite:v1:assignment:') || event.key?.startsWith('route-suite:v1:results:') || event.key?.startsWith('route-suite:v1:incidents:') || event.key?.startsWith('route-suite:v1:go-results:')) render();
    });
    render();
    document.addEventListener('route-licence-out', exitWorkspace);
    document.addEventListener('route-licence-enter', enterAccount);
    // «Mainīt kontu» and «Izrakstīties» of the account menu, also pressed in another tool of this tab.
    const accountDo = () => { const how = sessionStorage.getItem('route-suite:account-do'); sessionStorage.removeItem('route-suite:account-do'); if (['switch','out'].includes(how) && withAccounts() && routeLicence.account()) routeLicenceCard.leave(how); };
    document.addEventListener('route-account-do', accountDo); accountDo();
    addEventListener('route-drive-change', () => {
        data = routeSuite.read('master') || {activities:[],groups:[],people:[],final:{}};
        applyTheme();
        refreshPreferences();
    });
    addEventListener('route-drive-state', event => {
        // Finish sign-in on the entry page once the workspace is unlocked and synced.
        if (event.detail.google && event.detail.state === 'ok' && document.body.classList.contains('choosing-workspace')) {
            chooseEntry('google');
            leaveEntry();
        }
        if (event.detail.google && event.detail.state === 'ok') offerMail();
    });
    // Offered once on a device after Google sign-in, and never when the address is already connected. Nothing is
    // connected here: the leader confirms the address in Settings.
    async function offerMail() {
        const key = 'route-suite:v1:mail-offer';
        const quiet = document.body.classList.contains('choosing-workspace') || document.querySelector('#startup, dialog[open], .route-cloud-pop, #scan-live') || document.hidden || main.querySelector('form:focus-within, form[data-editing]');
        if (quiet || !routeInbox.ready() || routeInbox.mail() || routeInbox.pending() || localStorage.getItem(key)) return;
        localStorage.setItem(key, '1');
        const yes = await routeConfirm({
            title: t('Saņemt e-pasta paziņojumus?', 'Get e-mail notifications?'),
            text: t('Kad attālināti pienāk darbs, incidents vai pieprasījums, RouteMaster var nosūtīt īsu e-pastu. Darba satura un vārdu tajā nav. Adresi izvēlies un apstiprini pats nākamajā solī.', 'When remote work, an incident or a request arrives, RouteMaster can send a short e-mail. It has no work content or names. You choose and confirm the address in the next step.'),
            ok: t('Pieslēgt e-pasta paziņojumus', 'Connect e-mail notifications'), cancel: t('Vēlāk', 'Later')
        });
        if (yes) return goFocus('#settings', 'mail');
        status.textContent = t('E-pasta paziņojumus vēlāk vari pieslēgt šeit: Iestatījumi → E-pasta paziņojumi.', 'You can connect e-mail notifications later in Settings → E-mail notifications.');
    }
    window.routeLicence?.onchange(() => { const p = main.querySelector('#workspace-where'); if (p) p.innerHTML = whereText(); });
    routeDrive.start();
    routeFinalSync.start();
    const startup = document.querySelector('#startup');
    document.querySelector('#startup-brand').innerHTML = routeFamily.brand('RouteMaster', en, true);
    setTimeout(() => { startup.remove(); document.body.classList.remove('starting'); }, 1050);
}
