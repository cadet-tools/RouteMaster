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
    const section = (title, content) => `<section class="card"><h2>${escape(title)}</h2>${content}</section>`;
    const list = (items, empty) => items.length ? `<ul class="rows">${items.map(value => '<li>' + value + '</li>').join('')}</ul>` : `<p class="muted">${escape(empty)}</p>`;
    const groupName = id => data.groups.find(group => group.id === id)?.name || '';
    const activityPath = (id, group) => '#activities/' + id + (group ? '/' + group : '');
    const keyOf = (activity, group, task) => routeSuite.suffix({ activity, group }) + ':' + task;
    const currentDelivery = (assignment, delivery) => !!delivery && delivery.task === assignment?.task &&
        (!assignment.reviewRevision || delivery.reviewRevision === assignment.reviewRevision);
    const selections = (items, selected = '') => items.map(item =>
        `<option value="${item.id}" ${item.id === selected ? 'selected' : ''}>${escape(item.name)}</option>`
    ).join('');

    function toolCards(includeMaster = false, counts = {}) {
        return '<div class="master-tools">' + routeFamily.tools.slice(includeMaster ? 0 : 1).map(([name, path, icon, lv, english]) => {
            const contents = routeFamily.icon(icon) + `<div><strong>${name}</strong><small class="entry-attribution">${name === 'RouteMaster' ? t('Route pārvaldības centrs', 'Route suite management') : t('Darbina RouteMaster', 'Powered by RouteMaster')}</small><p>${name === 'RouteMaster' ? t('Pārvalda aktivitātes, grupas un rezultātus', 'Manage activities, groups and results') : t(lv, english)}</p>` +
                (counts[name] ? `<span class="chip">${escape(counts[name])}</span>` : '') +
                (path === null ? `<span class="tool-status">${t('Izstrādē', 'In development')}</span>` : '') + '</div>';
            const origin = location.hash === '#tools' ? 'tools' : 'overview';
            const url = name === 'RouteMaster' ? '#overview' : ['RouteCards','RouteCheck'].includes(name) ? path + '?return=' + origin : path;
            return path === null ? `<div class="master-tool is-pending" aria-disabled="true">${contents}</div>` : `<a class="master-tool" href="${url}">${contents}</a>`;
        }).join('') + '</div>';
    }

    // One read model for the dashboard, activities, groups and participants: Master assignments joined with
    // delivered results and the RouteCards records (grading scale, incidents, permissions).
    function model() {
        let ws = null;
        try { ws = JSON.parse(localStorage.getItem('routemaster:routecards:v1:v4:workspace') || 'null'); } catch { }
        const records = ws?.tasks && typeof ws.tasks === 'object' ? ws.tasks : {};
        const level = (pct, card) => { const l = card?.cfg?.levels || {ap:80,da:50}; return pct >= +l.ap ? 'AP' : pct >= +l.da ? 'DA' : 'NA'; };
        const rows = data.activities.flatMap(activity => activity.groups.flatMap(group => routeSuite.assignments({activity:activity.id,group}).map(assignment => {
            const suffix = keyOf(activity.id, group, assignment.task), delivery = routeSuite.read('results:' + suffix);
            const card = records[assignment.task] || null;
            const results = currentDelivery(assignment, delivery) && Array.isArray(delivery.results) ? delivery.results : [];
            const pending = activity.finalApproval !== false ? results.filter(r => !data.final[[suffix, r.id, r.revision].join(':')]).length : 0;
            const incidents = routeSuite.read('incidents:' + suffix)?.count || 0;
            const avg = results.length ? Math.round(results.reduce((n, r) => n + (+r.percent || 0), 0) / results.length) : null;
            const live = !assignment.inactive && /^#task=[\w-]+$/.test(assignment.learner || '');
            return {activity, group, assignment, suffix, card, results, pending, incidents, avg, live, stale: !!delivery && !currentDelivery(assignment, delivery),
                levels: results.map(r => level(+r.percent || 0, card))};
        })));
        const works = rows.flatMap(row => row.results.map((work, index) => ({...work, row, level: row.levels[index]})));
        const cards = Object.values(records).filter(r => r && !r.cardId);
        const loose = Object.values(records).filter(r => r && !r.routeContext && !(r.cardTemplate && !r.published) && ((Array.isArray(r.subs) && r.subs.length) || r.published));
        const permissions = Object.values(records).reduce((n, r) => n + (Array.isArray(r.permissions) ? r.permissions.filter(p => !p?.granted && !p?.issued).length : 0), 0);
        return {rows, works, cards, loose, permissions, records};
    }
    // Opens one participant's work in the RouteCheck detailed review (same table as RouteCheck “Rezultāti”).
    const workHref = (activity, group, task, id, origin = 'results') => toolPath('routecheck', activity, group, task, origin) + '&view=review&work=' + encodeURIComponent(id);
    const avgOf = list => list.length ? Math.round(list.reduce((n, r) => n + (+r.percent || 0), 0) / list.length) : null;
    const levelChips = levels => ['AP','DA','NA'].map(l => `<span class="lvl lvl-${l}">${l} ${levels.filter(x => x === l).length}</span>`).join(' ');
    const statusChip = row => row.assignment.draft ? `<span class="chip">${t('Melnraksts','Draft')}</span>` : row.live ? `<span class="chip ok">${t('Publicēts','Published')}</span>` : `<span class="chip">${t('Publicēšana apturēta','Unpublished')}</span>`;
    // Every assignment row leads to the real RouteCheck/RouteCards screens: QR (with presentation), receiving, review, editor.
    function rowActions(row, origin) {
        const cards = toolPath('routecards', row.activity, row.group, row.assignment.task, origin);
        const check = toolPath('routecheck', row.activity, row.group, row.assignment.task, origin);
        return `<div class="tools">` +
            (row.live ? actions(cards + '&view=qr', t('QR un prezentācija','QR and presentation')) + actions(check, t('Saņemt darbus','Receive work')) : '') +
            (row.assignment.publication || row.results.length ? `<a class="button${row.results.length ? ' primary' : ''}" href="${escape(check + '&view=review')}">${t('Rezultāti','Results')} (${row.results.length})</a>` : '') +
            actions(cards + '&view=editor', t('Kartīte','Card')) + `</div>`;
    }
    function rowLine(row, origin, showActivity = true) {
        const where = showActivity ? escape(row.activity.name) + ' · ' + escape(groupName(row.group)) : escape(groupName(row.group));
        const facts = [row.results.length + ' ' + t('darbi','works'), row.avg === null ? '' : t('vidēji','avg') + ' ' + row.avg + '%',
            row.incidents ? row.incidents + ' ' + t('pārkāpumi','incidents') : '', row.pending ? row.pending + ' ' + t('gaida apstiprinājumu','awaiting approval') : ''].filter(Boolean).join(' · ');
        return `<div class="dash-row"><div class="dash-row-main"><div class="row">${statusChip(row)}${row.stale ? `<span class="chip">${t('Jāatjauno pārbaude','Review needs refresh')}</span>` : ''}</div>
            <strong>${escape(row.assignment.title)}</strong><small>${where}</small><small>${facts}</small>${row.levels.length ? `<div class="mark mt-s">${levelChips(row.levels)}</div>` : ''}</div>${rowActions(row, origin)}</div>`;
    }
    function looseNote(m) {
        if (!m.loose.length) return '';
        const n = m.loose.reduce((k, r) => k + (Array.isArray(r.subs) ? r.subs.length : 0), 0);
        return `<div class="notice warn"><span>${t(`RouteCards ir ${m.loose.length} kartītes ar ${n} darbiem, kas nav sasaistītas ar RouteMaster, tāpēc tās šeit neredz.`,`RouteCards has ${m.loose.length} cards with ${n} works not linked to RouteMaster, so they are not shown here.`)}</span>${actions('routecards/?view=data&return=overview',t('Sasaistīt','Link'))}</div>`;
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
            [live.length > 0, t('Publicē un parādi QR','Publish and show the QR'), t('Uz ekrāna, prezentācijā vai izdrukā','On screen, in presentation or printed'), live[0] ? actions(toolPath('routecards',live[0].activity,live[0].group,live[0].assignment.task,'overview')+'&view=qr',t('QR','QR')) : actions('#assignments',t('Uzdevumi','Assignments'))],
            [m.works.length > 0, t('Saņem darbus','Receive work'), t('Skenē dalībnieku iesnieguma QR pēc kārtas','Scan participants’ submission QR one by one'), actions('#inbox',t('Saņemt','Receive'))],
            [m.works.length > 0 && !pending, t('Pārskati rezultātus','Review results'), t('Apstiprini, eksportē CSV vai rādi prezentācijā','Approve, export CSV or present'), actions('#results',t('Rezultāti','Results'))]
        ];
        const now = steps.findIndex(step => !step[0]);
        const recent = m.works.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 8);
        const reviewOf = row => toolPath('routecheck', row.activity, row.group, row.assignment.task, 'overview') + '&view=review';
        const counts = {RouteCards: m.cards.length + ' ' + t('kartītes','cards'), RouteCheck: m.works.length + ' ' + t('darbi','works'), RouteWrite: live.length + ' ' + t('aktīvi uzdevumi','live tasks')};
        return looseNote(m) +
            `<section class="hero"><div class="row"><span class="chip ${acc.live ? 'ok' : ''}">${acc.live ? 'Google · ' + escape(acc.email) : t('Lokāli šajā pārlūkā','Local in this browser')}</span><span class="chip">RouteMaster V${ROUTE_FAMILY_VERSION}</span></div>
                <h1 class="mt-s">${t('Darba pārskats','Workspace overview')}</h1>
                <p class="meta">${profile ? escape(profile) + ' · ' : ''}${data.activities.length} ${t('aktivitātes','activities')} · ${data.groups.length} ${t('grupas','groups')} · ${m.cards.length} ${t('kartītes','cards')}</p>
                <div class="actions"><a class="button primary lg" href="#inbox">${routeFamily.icon('scan')}${t('Saņemt darbus','Receive work')}</a>
                <a class="button lg" href="routecards/?view=editor&return=overview">${routeFamily.icon('route')}${t('Jauna kartīte','New card')}</a>
                <a class="button lg" href="#results">${routeFamily.icon('results')}${t('Rezultāti','Results')}</a>
                <a class="button lg master-primary" href="#activities">+ ${t('Jauna aktivitāte','New activity')}</a></div></section>` +
            `<div class="stats dash-stats">
                <a class="stat" href="routecards/?view=tasks&return=overview"><div class="v">${m.cards.length}</div><div class="l">${t('kartītes','cards')}</div></a>
                <a class="stat" href="#assignments"><div class="v">${live.length}</div><div class="l">${t('aktīvas nodarbības','live sessions')}</div></a>
                <a class="stat" href="#results"><div class="v">${m.works.length}</div><div class="l">${t('saņemti darbi','works received')}</div></a>
                <a class="stat" href="#results"><div class="v">${avg === null ? '–' : avg + '%'}</div><div class="l">${t('vidējais rezultāts','average result')}</div></a>
                <a class="stat" href="#incidents"><div class="v">${incidents}</div><div class="l">${t('pārkāpumi','incidents')}</div></a>
                <a class="stat" href="#results"><div class="v">${pending}</div><div class="l">${t('gaida apstiprinājumu','awaiting approval')}</div></a>
                ${levels.length ? `<div class="stat stat-wide"><div class="mark mt-s">${levelChips(levels)}</div><div class="l mt-s">${t('apguves līmeņi','mastery levels')}</div></div>` : ''}</div>` +
            moduleOverview(m) +
            `<div class="grid2"><section class="card"><h2>${t('Nodarbības gaita','Session flow')}</h2><ol class="checklist mt">${steps.map(([done, title, sub, button], index) =>
                `<li class="${done ? 'done' : index === now ? 'now' : ''}"><div><b>${title}</b><span>${sub}</span></div>${button}</li>`).join('')}</ol></section>` +
            `<section class="card"><div class="section-title"><h2>${t('Pēdējie darbi','Latest works')}</h2>${m.works.length ? actions('#results',t('Visi rezultāti','All results')) : ''}</div>` +
            (recent.length ? `<table class="results"><tbody>${recent.map(work => `<tr><td data-label="${t('Vārds','Name')}"><a class="row-link" href="${escape(workHref(work.row.activity, work.row.group, work.row.assignment.task, work.id, 'overview'))}">${escape(work.name)}</a><div class="muted small">${escape(groupName(work.row.group))} · ${escape(work.row.assignment.title)}</div></td><td class="pct" data-label="%">${escape(work.percent)}%</td><td data-label="${t('Līmenis','Level')}"><span class="lvl lvl-${work.level}">${work.level}</span></td></tr>`).join('')}</tbody></table>`
                : `<p class="muted">${t('Kad saņemsi pirmo darbu, tas parādīsies šeit.','The first received work will appear here.')}</p>`) + `</section></div>` +
            section(t('Nodarbības','Sessions'), m.rows.length ? '<div class="dash-list">' + m.rows.slice().sort((a, b) => b.results.length - a.results.length || (b.live - a.live)).map(row => rowLine(row, 'overview')).join('') + '</div>'
                : `<p class="muted">${t('Vēl nav nevienas nodarbības. Izveido kartīti un piesaisti to grupai ar «Ātrais sākums».','No sessions yet. Create a card and assign it to a group with “Quick start”.')}</p>`) +
            `<details class="card" ${m.rows.length ? '' : 'open'}><summary><strong>${t('Ātrais sākums ar maršruta kartīti','Quick start with a route card')}</strong></summary>
                <p class="muted mt-s">${t('Izveido aktivitāti un grupu vienā solī un atver RouteCards, lai sagatavotu kartīti šai grupai.','Create an activity and group in one step and open RouteCards to prepare the card for that group.')}</p>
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
        const names = new Set(m.works.map(w => w.name.trim().toLowerCase() + '|' + w.row.group));
        const incidents = m.rows.reduce((n, r) => n + r.incidents, 0), pending = m.rows.reduce((n, r) => n + r.pending, 0);
        const published = m.cards.filter(c => c.published).length + m.rows.filter(r => r.live && !m.records[r.assignment.task]?.cardId).length;
        const figure = (value, label, href) => `<a class="mod-figure" href="${escape(href)}"><b>${value}</b><span>${label}</span></a>`;
        const links = list => '<div class="mod-links">' + list.map(([label, href]) => `<a href="${escape(href)}">${label}</a>`).join('') + '</div>';
        const card = (name, path, icon, role, body, status = 'ok') => {
            const pendingModule = status === 'dev';
            const head = routeFamily.icon(icon) + `<div><strong>${name}</strong><small class="entry-attribution">${name === 'RouteMaster' ? t('Route pārvaldības centrs','Route suite management') : t('Darbina RouteMaster','Powered by RouteMaster')}</small></div>`;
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
                `<div class="mod-figures">${figure(m.cards.length, t('kartītes','cards'), 'routecards/?view=tasks&return=overview')}${figure(live.length, t('publicētas nodarbības','published sessions'), '#assignments')}${figure(incidents, t('pārkāpumi','incidents'), '#incidents')}${figure(m.permissions, t('gaida atļauju','awaiting permission'), '#incidents')}</div>` +
                links([[t('Visi uzdevumi','All tasks'),'routecards/?view=tasks&return=overview'],[t('Jauna kartīte','New card'),'routecards/?view=editor&return=overview'],[t('Pārkāpumi','Incidents'),'#incidents'],[t('Simulācijas','Simulations'),'#simulations']])) +
            card('RouteCheck', 'routecheck/?return=overview', 'scan', t('Darbu saņemšana, vērtēšana, rezultātu QR, CSV, drukāšana un prezentācija.','Receiving, grading, result QR, CSV, printing and presentation.'),
                `<div class="mod-figures">${figure(m.works.length, t('saņemti darbi','works received'), '#results')}${figure(avg === null ? '–' : avg + '%', t('vidējais','average'), '#results')}${figure(checkPending, t('gaida atšifrēšanu','awaiting decryption'), '#inbox')}${figure(m.loose.length, t('nesaistītas kartītes','unlinked cards'), 'routecards/?view=data&return=overview')}</div>` +
                (levels.length ? `<div class="mark">${levelChips(levels)}</div>` : '') +
                links([[t('Saņemt darbus','Receive work'),'#inbox'],[t('Rezultāti','Results'),'#results'],[t('Dalībnieki','Participants'),'#people']])) +
            card('RouteWrite', 'routewrite/', 'edit', t('Dalībnieka vide: atver uzdevumu ar QR vai īso kodu, aizpilda un parāda iesnieguma QR. Pieteikšanās nav vajadzīga.','Participant view: opens the task by QR or short code, fills it in and shows the submission QR. No sign-in.'),
                `<div class="mod-figures">${figure(live.length, t('aktīvi uzdevumi dalībniekiem','live tasks for participants'), '#assignments')}${figure(m.works.length, t('iesniegti darbi','submitted works'), '#results')}</div>
                <p class="muted small">${t('Dalībnieku melnraksti paliek viņu telefonos; RouteMaster tos neredz līdz iesniegšanai.','Participant drafts stay on their phones; RouteMaster sees them only after submission.')}</p>` +
                links([[t('Atvērt RouteWrite','Open RouteWrite'),'routewrite/'],[t('Izmēģināt dalībnieka skatā','Try participant view'),'#simulations']])) +
            dev('RouteGo', 'route', 'Orientēšanās aktivitātes laukā: trases, kontrolpunkti, ierašanās fiksēšana.', 'Outdoor orienteering: courses, controls, arrival logging.',
                [['trases','courses'],['kontrolpunkti','controls'],['grupas trasē','groups on course'],['finišējuši','finished']], [['Trases','Courses'],['Grupas','Groups'],['Rezultāti','Results']]) +
            dev('RouteMap', 'map', 'Kartes un maršrutu plānošana nodarbībām un trasēm.', 'Maps and route planning for lessons and courses.',
                [['kartes','maps'],['maršruti','routes'],['izmantoti kartītēs','used in cards']], [['Kartes','Maps'],['Maršruti','Routes']]) +
            dev('RouteLab', 'sliders', 'Digitāli vingrinājumi un treniņi (virtuālais kompass).', 'Digital exercises and training (virtual compass).',
                [['vingrinājumi','exercises'],['dalībnieki','participants'],['vidējais','average']], [['Vingrinājumi','Exercises'],['Rezultāti','Results']]) +
            '</div>');
    }

    function workPage(kind) {
        const config = {
            assignments: [t('Uzdevumi', 'Assignments'), t('Publicētie uzdevumi un dalībnieku saites.', 'Published assignments and participant links.')],
            inbox: [t('Iesniegumi', 'Submissions'), t('Skenē darbus pēc kārtas. RouteMaster atrod aktivitāti un grupu.', 'Scan submissions in sequence. RouteMaster identifies the activity and group.')],
            incidents: [t('Incidenti', 'Incidents'), t('Atver attiecīgo uzdevumu RouteCards, lai saņemtu un izskatītu pieprasījumus.', 'Open the relevant RouteCards assignment to receive and inspect requests.')],
            simulations: [t('Simulācijas', 'Simulations'), t('Izmēģini uzdevumu tā, kā to redzēs dalībnieks, pirms dod to grupai.', 'Try a task exactly as participants will see it before giving it to a group.')]
        };
        const items = data.activities.flatMap(activity => activity.groups.flatMap(group => routeSuite.assignments({activity:activity.id,group}).map(assignment => {
            const suffix = keyOf(activity.id,group,assignment.task);
            const cards = toolPath('routecards',activity,group,assignment.task,kind);
            const check = toolPath('routecheck',activity,group,assignment.task,kind);
            const delivery = routeSuite.read('results:'+suffix);
            const results = currentDelivery(assignment, delivery) && Array.isArray(delivery.results) ? delivery.results : [];
            const pending = activity.finalApproval !== false ? results.filter(result => !data.final[[suffix,result.id,result.revision].join(':')]).length : 0;
            const learner = !assignment.inactive && /^#task=[\w-]+$/.test(assignment.learner || '') ? 'routewrite/' + assignment.learner : '';
            let detail = assignment.draft ? t('Melnraksts','Draft') : assignment.inactive ? t('Publicēšana apturēta','Unpublished') : t('Publicēts','Published');
            let buttons = '';
            if (kind === 'assignments') buttons = actions(cards+'&view=editor',t('Rediģēt','Edit')) + (learner ? actions(cards+'&view=qr',t('Uzdevuma QR','Assignment QR')) + actions(learner,t('Dalībnieka saite','Participant link')) + actions(check,t('Saņemt darbus','Receive submissions')) : '');
            if (kind === 'inbox') {
                detail = results.length + ' ' + t('saņemti rezultāti','results received') + ' · ' + pending + ' ' + t('gaida apstiprinājumu','awaiting approval');
                if (delivery && !currentDelivery(assignment,delivery)) detail = t('Mainīti kritēriji — atver pārbaudi, lai atjaunotu rezultātus.','Criteria changed — open review to refresh results.');
                buttons = assignment.publication && !assignment.inactive ? actions(check,t('Saņemt darbus','Receive submissions')) + actions(check+'&view=review',t('Pārbaudīt','Review')) : actions(cards+'&view=qr',t('Publicēt','Publish'));
            }
            if (kind === 'incidents') {
                const summary = routeSuite.read('incidents:'+suffix);
                detail = Number.isSafeInteger(summary?.count) ? summary.count + ' ' + t('reģistrēti incidenti','registered incidents') : t('Kopsavilkums vēl nav saņemts','Summary not received yet');
                buttons = actions(cards+'&view=transfer',t('Saņemt pieprasījumus','Receive requests')) + actions(cards+'&view=incidents',t('Izskatīt','Inspect'));
            }
            if (kind === 'simulations') buttons = actions(cards+'&view=student',t('Atvērt simulāciju','Open simulation'));
            return `<div><strong>${escape(assignment.title)}</strong><small>${escape(activity.name)} · ${escape(groupName(group))}</small><small>${escape(detail)}</small></div><div class="tools">${buttons}</div>`;
        })));
        const receive = kind !== 'inbox' ? '' : section(t('QR skeneris','QR scanner'), `
            <button type="button" class="primary lg" id="scan-start">${routeFamily.icon('scan')}${t('Sākt skenēšanu','Start scanning')}</button>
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
            <details class="mt"><summary>${t('Ielīmēt kodu vai izvēlēties attēlu','Paste code or choose image')}</summary>
                <form id="intake" class="mt">
                    <label>${t('Kods vai saite','Code or link')}<input name="code" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="submit=…"></label>
                    <label>${t('QR attēls','QR image')}<input name="photo" type="file" accept="image/*"></label>
                    <button class="primary">${t('Saņemt','Receive')}</button>
                </form>
            </details>
            <ol id="scan-log" class="rows" aria-label="${t('Pēdējie skenējumi','Recent scans')}"></ol>`);
        if (kind === 'simulations') return heading(...config[kind]) + simulations(items);
        return heading(...config[kind]) + receive + '<div id="assignment-list">' +
            section(t('Aktivitāšu uzdevumi','Activity assignments'),list(items,t('Vēl nav piesaistītu uzdevumu.','No assignments yet.'))) + (!items.length ? actions('#activities',t('Atvērt aktivitātes','Open activities')) : '') + '</div>';
    }

    // Simulation works for every RouteCards card, with or without an activity.
    function simulations(items) {
        let cards = [];
        try {
            const ws = JSON.parse(localStorage.getItem('routemaster:routecards:v1:v4:workspace') || 'null');
            cards = Object.values(ws?.tasks || {}).filter(card => routeSuite.id(card?.id) && !card.cardId && typeof card.title === 'string')
                .sort((a,b) => (b.created || 0) - (a.created || 0)).slice(0,30);
        } catch { }
        const steps = '<ol class="sim-steps">' + [
            t('Atver kartīti dalībnieka skatā. Tā ir tā pati lapa, ko dalībnieks atver ar QR.','Open the card in the participant view. It is the same screen participants open from the QR.'),
            t('Izej pamācību, aizpildi laukus un iesniedz. Simulācijā vari izlaist pamācību un atstāt tukšus laukus.','Go through the tutorial, fill in fields and submit. In simulation you may skip the tutorial and leave fields empty.'),
            t('Telefonā izmēģini ar “Simulācijas QR telefonam” RouteCards dalībnieka skatā.','To try on a phone, use “Simulation QR for phone” in the RouteCards participant view.'),
            t('Simulācija nepublicē uzdevumu un nesūta to dalībniekiem.','A simulation does not publish the task or send it to participants.')
        ].map(x => '<li>' + escape(x) + '</li>').join('') + '</ol>';
        const cardRows = cards.map(card => `<div><strong>${escape(card.title)}</strong><small>${card.published ? t('Publicēta','Published') : t('Melnraksts','Draft')}${card.routeContext ? ' · ' + t('piesaistīta aktivitātei','linked to an activity') : ''}</small></div>
            <div class="tools">${actions('routecards/?task=' + encodeURIComponent(card.id) + '&view=student', t('Izmēģināt dalībnieka skatā','Try participant view'))}${actions('routecards/?task=' + encodeURIComponent(card.id) + '&view=editor', t('Rediģēt','Edit'))}</div>`);
        return section(t('Kā notiek simulācija','How simulation works'), steps) +
            '<div id="assignment-list">' +
            section(t('Aktivitāšu uzdevumi','Activity assignments'), list(items, t('Aktivitātēs vēl nav uzdevumu. Izmēģini kartīti zemāk vai sagatavo uzdevumu aktivitātē.','No activity assignments yet. Try a card below or prepare one in an activity.'))) +
            section(t('RouteCards kartītes','RouteCards cards'), list(cardRows, t('Vēl nav nevienas kartītes. Izveido kartīti un ielādē parauga maršrutu (izdomāti dati), lai izmēģinātu.','No cards yet. Create a card and load the sample route (made-up data) to try it.')) +
                `<div class="tools">${actions('routecards/?view=editor', t('Izveidot kartīti','Create card'))}${actions('#activities', t('Atvērt aktivitātes','Open activities'))}</div>`) +
            '</div>';
    }
    function refreshInbox() {
        const list = main.querySelector('#assignment-list');
        if (!list || !main.querySelector('#intake')) return;
        const template = document.createElement('template');
        template.innerHTML = workPage('inbox');
        list.replaceWith(template.content.querySelector('#assignment-list'));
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
                <div class="row mt">${actions('#help',t('Atvērt instrukciju','Open instructions'))}${actions('#privacy',t('Privātuma politika','Privacy policy'))}</div></section>` +
            section(t('Kā tas darbojas','How it works'), guide()) +
            section(t('Route saimes rīki','Route family tools'), '<ul class="sim-steps">' +
                tool('RouteMaster','vadības centrs: aktivitātes, grupas, saņemšana, rezultāti, simulācijas, kopijas.','control center: activities, groups, receiving, results, simulations, backups.') +
                tool('RouteCards','maršruta kartīšu sagatavošana, publicēšana, incidenti un labošanas atļaujas.','route card preparation, publishing, incidents and correction permissions.') +
                tool('RouteCheck','iesniegumu saņemšana, vērtēšana un rezultāta QR dalībniekam.','receiving submissions, grading and result QR for participants.') +
                tool('RouteWrite','dalībnieka vide kartītes aizpildīšanai telefonā; pieteikšanās nav vajadzīga.','participant view for filling in the card on a phone; no sign-in needed.') +
                tool('RouteGo · RouteLab · RouteMap','izstrādē: orientēšanās distance, treniņi un karšu modulis.','in development: orienteering course, training and map module.') + '</ul>' + toolCards(true)) +
            section(t('Kur glabājas dati','Where data is stored'),
                '<p>'+t('Lokāli: visi vadītāja dati glabājas tikai šī pārlūka atmiņā. Google: tie paši dati tiek šifrēti ar tavu sinhronizācijas paroli un saglabāti tavā Google Drive slēptajā lietotnes mapē, lai tos redzētu citās tavās ierīcēs. CADET.LV šos datus neredz un nesaņem. Kājenē vienmēr redzams pašreizējais stāvoklis.',
                  'Local: all instructor data stays in this browser only. Google: the same data is encrypted with your sync password and stored in your Google Drive hidden app folder so your other devices can use it. CADET.LV cannot see or receive this data. The footer always shows the current state.')+'</p><div class="tools">'+
                actions('#settings',t('Darba vide un Google Drive','Workspace and Google Drive'))+actions('#data',t('Dati un kopija','Data and backup'))+'</div>') +
            section(t('Saziņa','Contact'),'<p>'+t('Jautājumi un kļūdu ziņojumi','Questions and bug reports')+' · <a href="mailto:cadet.latvia@gmail.com">cadet.latvia@gmail.com</a></p>');
    }

    function privacy() {
        const p = (lv, en2) => '<p>' + t(lv, en2) + '</p>';
        const ul = items => '<ul class="sim-steps">' + items.map(([lv,en2]) => '<li>' + t(lv,en2) + '</li>').join('') + '</ul>';
        return heading(t('Privātuma politika','Privacy policy'), 'RouteMaster · RouteCards · RouteCheck · RouteWrite · V' + ROUTE_FAMILY_VERSION) +
            section(t('Kas apstrādā datus','Who processes data'),
                p('Route rīkus izstrādā CADET.LV (cadet.latvia@gmail.com). Rīki darbojas tavā pārlūkā. CADET.LV nav servera, kurā nonāktu dalībnieku darbi, rezultāti vai vadītāja dati.',
                  'Route tools are developed by CADET.LV (cadet.latvia@gmail.com). The tools run in your browser. CADET.LV has no server that receives participant work, results or instructor data.') +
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
            section(t('Trešās puses','Third parties'), ul([
                ['GitHub Pages piegādā rīka lapas (tīmekļa servera žurnāli pēc GitHub noteikumiem).','GitHub Pages delivers the tool pages (web server logs under GitHub terms).'],
                ['Google Identity un Google Drive API — tikai, ja pieslēdzies ar Google.','Google Identity and Google Drive API — only if you sign in with Google.'],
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

    function activities() {
        const m = model();
        return heading(t('Aktivitātes', 'Activities'), t('Aktivitāte ir nodarbība vai pasākums. Tai piesaista grupas, katrai grupai dod kartīti, saņem darbus un apstiprina rezultātus.', 'An activity is a lesson or event. Assign groups, give each group a card, receive work and approve results.')) +
            looseNote(m) +
            section(t('Aktivitāšu saraksts', 'Activity list'), list(data.activities.slice().reverse().map(activity => {
                const rows = m.rows.filter(r => r.activity.id === activity.id), works = rows.flatMap(r => r.results), avg = avgOf(works);
                return `<div><strong>${escape(activity.name)}</strong><small>${activity.groups.length} ${t('grupas', 'groups')} · ${rows.length} ${t('uzdevumi','assignments')} · ${works.length} ${t('darbi','works')}${avg === null ? '' : ' · ' + t('vidēji','avg') + ' ' + avg + '%'}</small>
                    <small>${activity.groups.map(g => escape(groupName(g))).join(', ')}</small></div>${actions(activityPath(activity.id), t('Atvērt', 'Open'))}`;
            }), t('Aktivitāšu vēl nav. Izveido pirmo zemāk.', 'No activities yet. Create the first one below.'))) +
            section(t('Jauna aktivitāte', 'New activity'), `<p class="muted">${t('Pēc saglabāšanas atver aktivitāti, pievieno grupas un sagatavo kartīti.','After saving, open the activity, add groups and prepare a card.')}</p><form id="activity">${field('name', t('Nosaukums', 'Name'))}
                <label>${t('Rīks', 'Tool')}<select name="tool"><option value="RouteCards">RouteCards</option><option disabled>RouteGo · ${t('izstrādē', 'in development')}</option><option disabled>RouteMap · ${t('izstrādē', 'in development')}</option><option disabled>RouteLab · ${t('izstrādē', 'in development')}</option></select></label>
                <label class="master-check"><input name="finalApproval" type="checkbox" checked>${t('Apstiprināt gala vērtējumu', 'Require final approval')}</label>${saveButton()}</form>`);
    }

    function activityPage(activity, group) {
        const m = model();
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
                <div class="actions">${validGroup ? `<a class="button primary lg" href="${escape(toolPath('routecards', activity, validGroup))}">${routeFamily.icon('route')}${t('Atvērt kartītes','Open cards')}</a>` : ''}<a class="button lg" href="#inbox">${routeFamily.icon('scan')}${t('Saņemt darbus','Receive work')}</a><a class="button lg" href="#results">${routeFamily.icon('results')}${t('Visi rezultāti','All results')}</a></div></section>` +
            section(t('Grupas', 'Groups'), (links ? `<div class="tools">${links}</div>` : `<p class="muted">${t('Aktivitātei vēl nav grupu. Pievieno grupu, lai tai dotu kartīti.','No groups yet. Add a group to give it a card.')}</p>`) + (candidates.length
                ? `<form id="assign" class="mt"><label>${t('Pievienot grupu', 'Add group')}<select name="group">${selections(candidates)}</select></label><button class="primary" type="submit">${t('Pievienot','Add')}</button></form>`
                : !data.groups.length ? `<div class="tools mt">${actions('#groups', t('Izveidot grupu', 'Create a group'))}</div>` : '')) +
            (validGroup ? section(groupName(validGroup) + ' · ' + t('kartītes un rezultāti','cards and results'),
                (groupRows.length ? '<div class="dash-list">' + groupRows.map(row => rowLine(row, origin, false)).join('') + '</div>'
                    : `<p class="muted">${t('Šai grupai vēl nav kartītes. Atver kartītes, izveido vai izvēlies kartīti un publicē to grupai.','This group has no card yet. Open cards, create or choose one and publish it to the group.')}</p>`) +
                groupRows.filter(row => row.results.length).map(row => `<h3 class="mt">${escape(row.assignment.title)}</h3>` + resultRows(activity, validGroup, row.assignment.task)).join('')) : '') +
            `<details class="card"><summary><strong>${t('Aktivitātes iestatījumi','Activity settings')}</strong></summary>
                <form data-activity="${activity.id}" class="mt"><label>${t('Nosaukums', 'Name')}<input required maxlength="120" name="name" value="${escape(activity.name)}"></label>${saveButton()}</form></details>`;
    }

    function groups() {
        const m = model();
        return heading(t('Grupas', 'Groups'), t('Grupa ir klase, vienība vai komanda. Tai dod kartītes dažādās aktivitātēs; šeit redzams, kur grupa piedalās un kā tai veicas.', 'A group is a class, unit or team. It receives cards in activities; here you see where each group takes part and how it is doing.')) +
            looseNote(m) +
            section(t('Grupu saraksts', 'Group list'), list(data.groups.map(group => {
                const rows = m.rows.filter(r => r.group === group.id), works = rows.flatMap(r => r.results), avg = avgOf(works);
                const names = new Set(works.map(w => w.name)), members = data.people.filter(person => person.group === group.id).length;
                const acts = data.activities.filter(a => a.groups.includes(group.id));
                return `<div class="dash-row"><div class="dash-row-main"><strong>${escape(group.name)}</strong>
                    <small>${acts.length} ${t('aktivitātes','activities')} · ${rows.length} ${t('kartītes','cards')} · ${works.length} ${t('darbi','works')}${avg === null ? '' : ' · ' + t('vidēji','avg') + ' ' + avg + '%'} · ${Math.max(names.size, members)} ${t('dalībnieki','participants')}</small>
                    ${rows.length ? `<div class="mark mt-s">${levelChips(rows.flatMap(r => r.levels))}</div>` : ''}</div>
                    <div class="tools">${acts.map(a => actions(activityPath(a.id, group.id), a.name)).join('')}</div>
                    <details class="group-edit"><summary>${t('Pārdēvēt','Rename')}</summary><form data-group="${group.id}"><label>${t('Grupas nosaukums', 'Group name')}<input required maxlength="120" name="name" value="${escape(group.name)}"></label>${saveButton()}</form></details></div>`;
            }), t('Grupu vēl nav.', 'No groups yet.'))) +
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
            section(t('Dalībnieki no darbiem','Participants from work') + ' · ' + entries.length, entries.length ? `<table class="results"><thead><tr><th>${t('Vārds','Name')}</th><th>${t('Grupa','Group')}</th><th>${t('Darbi','Works')}</th><th>${t('Vidēji','Average')}</th><th>${t('Pēdējais','Latest')}</th></tr></thead><tbody>${entries.map(entry => {
                const last = entry.works.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0))[0];
                const href = workHref(last.row.activity, last.row.group, last.row.assignment.task, last.id, 'people');
                return `<tr><td data-label="${t('Vārds','Name')}"><a class="row-link" href="${escape(href)}">${escape(entry.name)}</a></td><td data-label="${t('Grupa','Group')}">${escape(groupName(entry.group))}</td><td data-label="${t('Darbi','Works')}">${entry.works.length}</td><td class="pct" data-label="${t('Vidēji','Average')}">${avgOf(entry.works)}%</td>
                    <td data-label="${t('Pēdējais','Latest')}">${entry.works.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0)).map(work => `<a class="row-link" href="${escape(workHref(work.row.activity, work.row.group, work.row.assignment.task, work.id, 'people'))}">${escape(work.row.assignment.title)} · ${escape(work.percent)}%</a>`).join('<br>')}</td></tr>`;
            }).join('')}</tbody></table>` : `<p class="muted">${t('Kad saņemsi darbus, dalībnieki parādīsies šeit.','Participants will appear here after you receive work.')}</p>`) +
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
        if (delivery && !currentDelivery(assignment, delivery)) return `<p class="muted">${t('Vērtēšanas nosacījumi mainīti. Atver RouteCheck, lai atjaunotu rezultātus.','Review settings changed. Open RouteCheck to update results.')}</p>` + actions(toolPath('routecheck',activity,group,task,'results')+'&view=review',t('Pārbaudīt','Review'));
        if (!delivery || delivery.task !== assignment?.task || !Array.isArray(delivery.results)) return `<p class="muted">${t('Rezultāti vēl nav saņemti.', 'No results received yet.')}</p>`;
        return list(delivery.results.map(work => {
            const key = [suffix, work.id, work.revision].join(':');
            const final = data.final[key];
            return `<div><a class="row-link" href="${escape(workHref(activity, group, task, work.id))}">${escape(work.name)}</a><small>${escape(work.points)} / ${escape(work.maximum)} · ${escape(work.percent)}%</small></div>
                ${activity.finalApproval === false ? `<span>${t('Saņemts', 'Received')}</span>` : final ? `<span>${t('Apstiprināts', 'Approved')} · ${escape(final.percent)}%</span>`
                    : `<button type="button" data-approve="${escape(key)}" data-activity="${activity.id}" data-group="${group}" data-task="${task}">${t('Apstiprināt', 'Approve')}</button>`}`;
        }), t('Rezultāti vēl nav saņemti.', 'No results received yet.'));
    }

    function results() {
        const sections = data.activities.flatMap(activity => activity.groups.flatMap(group =>
            routeSuite.assignments({ activity: activity.id, group }).map(assignment =>
                section(activity.name + ' · ' + groupName(group) + ' · ' + assignment.title, resultRows(activity, group, assignment.task)))
        ));
        // Cards restored straight into RouteCards are not linked to an activity yet; offer the link here.
        let loose = [], looseWorks = 0;
        try {
            const ws = JSON.parse(localStorage.getItem('routemaster:routecards:v1:v4:workspace') || 'null');
            loose = Object.values(ws?.tasks || {}).filter(r => r && !r.routeContext && !(r.cardTemplate && !r.published) && ((Array.isArray(r.subs) && r.subs.length) || r.published));
            looseWorks = loose.reduce((n, r) => n + (Array.isArray(r.subs) ? r.subs.length : 0), 0);
        } catch { }
        const linkNote = loose.length ? `<section class="card notice-card" id="results-link"><h2>${t('Kartītes nav sasaistītas ar RouteMaster','Cards are not linked to RouteMaster')}</h2>
            <p>${t(`RouteCards ir ${loose.length} kartītes ar ${looseWorks} darbiem, kuru rezultāti šeit vēl neparādās.`,`RouteCards has ${loose.length} cards with ${looseWorks} submissions whose results do not appear here yet.`)}</p>
            <div class="tools">${actions('routecards/?view=data&return=results',t('Sasaistīt un rādīt rezultātus','Link and show results'))}</div></section>` : '';
        const count = data.activities.reduce((n, activity) => n + activity.groups.reduce((m, group) => m + routeSuite.assignments({activity:activity.id,group})
            .reduce((k, a) => { const d = routeSuite.read('results:' + keyOf(activity.id, group, a.task)); return k + (currentDelivery(a, d) && Array.isArray(d.results) ? d.results.length : 0); }, 0), 0), 0);
        return heading(t('Rezultāti', 'Results'), sections.length ? t(`${count} darbi ${sections.length} uzdevumos`,`${count} submissions in ${sections.length} assignments`) : '') + linkNote +
            (sections.length ? sections.join('') : loose.length ? '' : `<p class="muted">${t('Piešķir aktivitāti grupai, lai saņemtu rezultātus.', 'Assign an activity to a group to receive results.')}</p>`);
    }

    function dataPage() {
        return heading(t('Dati un kopija', 'Data and backup')) +
            section('Google Drive',routeDrive.panel(t)) +
            section(t('Pilna vadītāja kopija', 'Full instructor backup'),`
                <p>${t('Viena šifrēta kopija ietver Master, Cards un Check vietējos datus, atslēgas, iesniegumus un iestatījumus. RouteWrite dalībnieka melnraksti paliek viņa ierīcē.',
                'One encrypted file contains local Master, Cards and Check data, keys, submissions and settings. RouteWrite drafts stay on the participant’s device.')}</p>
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
                <div class="tools"><button id="export" type="button">${t('Lejupielādēt kopiju', 'Download backup')}</button><label>${t('Apvienot RouteMaster kopiju', 'Merge RouteMaster backup')}<input type="file" id="import" accept=".json,application/json"></label></div>`) +
            section(t('Specializētie rīki', 'Specialist tools'),
                `<p>${t('Kartīšu, atslēgu un iesniegumu kopiju atver attiecīgajā rīkā.', 'Open backups with cards, keys and submissions in the corresponding tool.')}</p>
                <div class="tools">${actions('routecards/?view=data&return=data', 'RouteCards')}${actions('routewrite/', 'RouteWrite')}${actions('routecheck/?view=data&return=data', 'RouteCheck')}${actions('test-instructor/', t('Iepriekšējā darba vide', 'Previous workspace'))}</div>`) +
            `<section class="card danger-card"><h2>${t('Notīrīt visus datus','Clear all data')}</h2>
                <p>${t('Izdzēš visus RouteMaster, RouteCards un RouteCheck datus šajā pārlūkā: aktivitātes, grupas, kartītes, atslēgas, saņemtos darbus un rezultātus. Vispirms lejupielādē pilno kopiju.','Deletes all RouteMaster, RouteCards and RouteCheck data in this browser: activities, groups, cards, keys, received work and results. Download the full backup first.')}</p>
                <p class="muted">${t('Google Drive kopija netiek dzēsta; Google šajā pārlūkā tiek atvienots. Dalībnieku telefonu dati netiek skarti.','The Google Drive copy is not deleted; Google is disconnected in this browser. Participants’ phones are not affected.')}</p>
                <div class="tools"><button type="button" class="danger" id="wipe-all">${t('Notīrīt visus datus…','Clear all data…')}</button></div></section>`;
    }

    // Danger dialog as in RouteCheck: what is deleted, a confirmation step and a random 5-character code.
    function wipeDialog() {
        const prefix = ['route-suite:','routemaster:'], keys = Object.keys(localStorage).filter(k => prefix.some(p => k.startsWith(p)));
        const m = model();
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = Array.from(crypto.getRandomValues(new Uint32Array(5)), n => chars[n % chars.length]).join('');
        const dialog = document.createElement('dialog');
        dialog.className = 'danger-dialog';
        dialog.innerHTML = `<form method="dialog" class="danger-box"><div class="danger-ico" aria-hidden="true">!</div><h2>${t('Notīrīt visus datus šajā pārlūkā?','Clear all data in this browser?')}</h2>
            <p class="muted">${t('Tiks neatgriezeniski dzēsts:','Permanently deleted:')}</p><ul class="danger-list">
            <li>${t('Aktivitātes','Activities')}: ${data.activities.length} · ${t('grupas','groups')}: ${data.groups.length}</li>
            <li>${t('Kartītes','Cards')}: ${m.cards.length} · ${t('saņemtie darbi','received works')}: ${m.works.length + m.loose.reduce((n, r) => n + (r.subs?.length || 0), 0)}</li>
            <li>${t('Visas atslēgas — saņemtos iesniegumus vairs nevarēs atšifrēt','All keys — received submissions can no longer be decrypted')}</li></ul>
            <p class="hint">${t('Atjaunot varēs tikai no pilnās kopijas.','Restore is possible only from the full backup.')}</p>
            <label class="danger-step"><input type="checkbox" id="wipe-ok"> <span>${t('1. Saprotu, ka dati tiks dzēsti','1. I understand the data will be deleted')}</span></label>
            <div class="danger-step off" id="wipe-step2"><b>2.</b> <span>${t('Ieraksti kodu','Type the code')}</span> <code class="danger-code">${code}</code></div>
            <input id="wipe-code" class="danger-input" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" disabled aria-label="${t('Apstiprinājuma kods','Confirmation code')}">
            <div class="danger-actions"><button type="button" class="ghost" value="cancel">${t('Atcelt','Cancel')}</button><button type="button" class="danger" id="wipe-go" disabled>${t('Dzēst neatgriezeniski','Delete permanently')}</button></div></form>`;
        document.body.append(dialog);
        const ok = dialog.querySelector('#wipe-ok'), input = dialog.querySelector('#wipe-code'), go = dialog.querySelector('#wipe-go');
        const update = () => { input.disabled = !ok.checked; dialog.querySelector('#wipe-step2').classList.toggle('off', !ok.checked); go.disabled = !(ok.checked && input.value.trim().toUpperCase() === code); };
        ok.addEventListener('change', update); input.addEventListener('input', update);
        dialog.querySelector('button[value=cancel]').addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => dialog.remove());
        go.addEventListener('click', () => {
            if (go.disabled) return;
            try { sessionStorage.removeItem('route-suite:drive:v1:session'); } catch { }
            for (const key of keys) localStorage.removeItem(key);
            for (const key of Object.keys(localStorage).filter(k => prefix.some(p => k.startsWith(p)))) localStorage.removeItem(key);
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
        if (location.search) history.replaceState(null,'',location.pathname + '#overview');
        location.hash = '#overview';
    }
    function exitWorkspace() {
        routeDrive.clearEntry();
        if (routeDrive.account().live) routeDrive.run('off');
        location.hash = '#account';
    }
    const showingEntry = view => view === 'account' || (!view && !routeDrive.entered());
    function entryPage() {
        const acc = routeDrive.account(), chosen = entryChoice();
        routeDrive.preload();
        return `<section class="card workspace-entry" aria-labelledby="entry-title">
            <h1 id="entry-title">${t('Pieteikšanās RouteMaster','Sign in to RouteMaster')}</h1>
            <p class="muted mt-s">${t('Pieslēdzies ar Google vai turpini vietējā darba vidē.','Sign in with Google or continue in the local workspace.')}${routeDrive.returnTarget() ? ' ' + t('Pēc tam atvērsies','Then you will return to') + ' ' + (routeDrive.returnTarget().includes('/routecards/') ? 'RouteCards' : 'RouteCheck') + '.' : ''}</p>
            <div class="workspace-entry-actions" id="entry-actions">
                <button type="button" class="primary" id="entry-google">${routeFamily.icon('cloud')}${t('Pieslēgties ar Google','Sign in with Google')}</button>
                <button type="button" id="entry-local">${t('Turpināt lokāli','Continue locally')}</button>
                ${acc.linked && acc.email ? `<button type="button" class="ghost" id="entry-recent">${t('Atvērt pēdējo Google darba vidi','Open last Google workspace')}<small>${escape(acc.email)}</small></button>` : ''}
            </div>
            <div id="entry-drive" hidden>${routeDrive.panel(t)}</div>
            <label class="check workspace-entry-remember"><input id="entry-remember" type="checkbox" ${chosen?.remember ? 'checked' : ''}>${t('Atcerēties manu izvēli','Remember my choice')}</label>
            ${(chosen || acc.live) && !routeDrive.returnTarget() ? `<a class="button ghost" href="#overview">${t('Atpakaļ','Back')}</a>` : ''}
            <p class="hint">${t('Google: vadītāja dati šifrēti tavā Google Drive un pieejami citās tavās ierīcēs. Lokāli: dati paliek tikai šajā pārlūkā. Dalībniekiem nav jāpiesakās — viņi atver uzdevuma saiti vai QR.','Google: instructor data is encrypted in your Google Drive and available on your other devices. Local: data stays in this browser only. Participants do not sign in; they open the task link or QR.')}</p>
        </section>`;
    }
    function workspaceCard() {
        const acc = routeDrive.account();
        return section(t('Pašreizējā darba vide','Current workspace'),
            `<p class="muted">${acc.live ? 'Google · ' + escape(acc.email) : acc.linked ? t('Google Drive piesaistīts, bet šajā cilnē nav pieslēgts','Google Drive linked but not signed in in this tab') + (acc.email ? ' · ' + escape(acc.email) : '') : t('Vietējā darba vide','Local workspace')}</p>
            <div class="tools"><a class="button" href="#account">${t('Izvēlēties darba vidi','Choose workspace')}</a><button type="button" class="ghost" id="exit-workspace">${t('Iziet no darba vides','Leave workspace')}</button></div>
            <p class="hint">${t('Iziešana atvieno Google šajā cilnē. Dati paliek šajā pārlūkā; koplietotā datorā lieto atsevišķu pārlūka profilu.','Leaving disconnects Google in this tab. Data stays in this browser; use a separate browser profile on a shared computer.')}</p>`);
    }
    function settings() {
        const profile = routeSuite.read('master-profile') || '';
        const acc = routeDrive.account();
        return heading(t('Iestatījumi', 'Settings')) +
            workspaceCard() +
            section('Google Drive',routeDrive.panel(t)) +
            section(t('Vadītāja profils', 'Instructor profile'),
                `<form id="master-profile"><label>${t('Vārds un uzvārds', 'Full name')}<input name="name" maxlength="60" value="${escape(profile)}"></label>${saveButton()}</form>` +
                (acc.live ? `<p class="hint">${t('Google konts','Google account')}: <b>${escape(acc.email)}</b></p>` : '') +
                (acc.name && acc.name !== profile.trim() ? `<div class="tools"><button type="button" class="ghost" id="profile-google" data-name="${escape(acc.name)}">${t('Izmantot vārdu no Google','Use name from Google')}: ${escape(acc.name)}</button></div>` : '')) +
            section(t('Izskats un valoda', 'Appearance and language'), `<div class="tools">
                <label>${t('Valoda', 'Language')}<select id="language-pref"><option value="lv" ${!en ? 'selected' : ''}>Latviešu</option><option value="en" ${en ? 'selected' : ''}>English</option></select></label></div>
                ${routeFamily.stylePicker(en)}
                <p class="muted">${t('Valoda un izskats attiecas uz visiem Route rīkiem šajā pārlūkā.','Language and appearance apply to all Route tools in this browser.')}</p>`) +
            section(t('RouteCards un RouteCheck','RouteCards and RouteCheck'), ['check','sound'].map((key,i) =>
                `<label class="check mt"><input type="checkbox" data-pref="${key}" ${routeSuite.read('instructor-' + key) !== false ? 'checked' : ''}>
                ${i ? t('Skaņas signāls, skenējot darbus','Sound when scanning submissions') : t('Pārbaudīt dalībnieka izvēlēto vadītāju','Check the instructor selected by the participant')}</label>`).join('') +
                '<p class="muted">'+t('Pielaides, vērtēšanas kritērijus un uzraudzību iestati katrai kartītei atsevišķi RouteCards.','Set tolerances, grading and monitoring per card in RouteCards.')+'</p>'+actions('#assignments',t('Atvērt uzdevumus','Open assignments')));
    }

    function guide() {
        const steps = [
            ['overview','Sagatavošana','Preparation','Pārskatā atver ātro sākumu. Izvēlies grupu vai izveido jaunu. RouteCards ievadi etalonu, pielaides un vērtēšanas kritērijus.','Use Quick start in Overview. Select or create a group. Enter reference values, tolerances and grading rules in RouteCards.'],
            ['simulations','Izmēģinājums','Preview','Pirms nodarbības pārbaudi dalībnieka skatu un ievadāmos laukus.','Preview the participant screen and input fields before the session.'],
            ['assignments','Izsniegšana','Distribution','Publicē kartīti RouteCards. Dalībnieks atver QR vai saiti tieši RouteWrite, aizpilda kartīti un parāda iesnieguma QR.','Publish in RouteCards. The participant opens the link or QR directly in RouteWrite, fills the card and shows the submission QR.'],
            ['incidents','Incidenti un atļaujas','Incidents and permissions','Atver attiecīgo kartīti RouteCards. Noskenē pieprasījumu, izvērtē iemeslu un parādi dalībniekam atbildes QR.','Open the card in RouteCards, scan the request, review the reason and show the response QR.'],
            ['settings','Darbs vairākās ierīcēs','Multiple devices','Pieslēdz Google Drive datorā. Sagaidi “Sinhronizēts”. Telefonā pieslēdz to pašu kontu ar to pašu sinhronizācijas paroli. Pirms skenēšanas pārliecinies, ka uzdevums ir sarakstā.','Connect Drive on your computer. Wait for “Synced”. Use the same account and sync password on your phone. Check that the task is listed before scanning.'],
            ['inbox','Saņemšana','Collection','RouteMaster sadaļā “Iesniegumi” noskenē iesniegumu vai ielīmē tā kodu. Pārbaudi vārdu, grupu un vērtējumu.','In RouteMaster Submissions, scan or paste the submission and verify the name, group and grade.'],
            ['results','Rezultāti','Results','Pārskati saņemto vērtējumu un apstiprini to, ja aktivitāte to prasa. Pēc kritēriju maiņas atver RouteCheck atkārtoti.','Review the grade and approve it if required. Reopen RouteCheck after changing grading rules.']
        ];
        return '<ol class="master-guide">'+steps.map(([view,lv,title,body,english]) =>
            `<li><a href="#${view}"><strong>${t(lv,title)}</strong></a><p>${t(body,english)}</p></li>`).join('')+'</ol>';
    }

    function help() {
        return heading(t('Instrukcija', 'Instructions')) + section(t('Soli pa solim','Step by step'), guide()) + section(t('Darbs ar aktivitāti', 'Working with an activity'), '<ol><li>' +
            t('Izveido aktivitāti un pievieno grupu.', 'Create an activity and assign a group.') + '</li><li>' +
            t('No aktivitātes atver RouteCards un publicē kartīti. Izglītojamais atver uzdevumu ar saiti vai QR.', 'Open RouteCards from the activity and publish the card. The participant opens the link or QR.') + '</li><li>' +
            t('RouteCheck saņem iesniegumu. Rezultāts automātiski parādās aktivitātē šajā pārlūkā.', 'RouteCheck receives the submission. The result appears in the activity in this browser.') + '</li></ol><p>' +
            t('Atsevišķās ierīcēs izmanto rīku pārsūtīšanas skatus vai rezerves kopiju.', 'Use the tool’s transfer screens or a backup on a different device.') + '</p>');
    }

    function render() {
        masterIntake.close();
        document.documentElement.lang = en ? 'en' : 'lv';
        language.textContent = en ? 'EN' : 'LV';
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
            ['help', t('Instrukcija', 'Instructions'), help, 'book'],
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
        const current = view === 'menu' ? menu : routes.find(route => route[0] === view) || routes[0];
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
        const profileLink = document.querySelector('#profile');
        const initials = profile.trim().split(/\s+/).filter(Boolean).slice(0,2).map(word => [...word.replace(/[^\p{L}]/gu,'')][0] || '').join('').toLocaleUpperCase('lv');
        profileLink.innerHTML = '<span class="av ' + (initials ? '' : 'empty') + '" aria-hidden="true">' + (initials ? escape(initials) : routeFamily.icon('user')) + '</span><span class="profile-workspace" aria-hidden="true">' + t('Lokāli','Local') + '</span>';
        const profileLabel = (profile || t('Iestatījumi','Settings')) + ' · ' + t('Vietējā darba vide','Local workspace');
        profileLink.setAttribute('aria-label', profileLabel);
        profileLink.setAttribute('data-tooltip', profileLabel);
        language.setAttribute('aria-label', t('Mainīt valodu', 'Change language'));
        const groupLabels = {overview:'RouteMaster',groups:t('Lietotāju pārvaldība','User management'),tools:t('Vispārīgi','General')};
        // Counters as in RouteCheck navigation (V5.7.5): incidents are highlighted.
        const navCounts = (() => {
            const out = {activities:(routeSuite.read('master')?.activities || []).length, assignments:0, results:0, incidents:0};
            for (let k = 0; k < localStorage.length; k++) {
                const key = localStorage.key(k) || '';
                if (key.startsWith('route-suite:v1:assignment:')) out.assignments++;
                else if (key.startsWith('route-suite:v1:results:')) { try { out.results += (JSON.parse(localStorage.getItem(key))?.results || []).length; } catch { } }
                else if (key.startsWith('route-suite:v1:incidents:')) { try { out.incidents += +JSON.parse(localStorage.getItem(key))?.count || 0; } catch { } }
            }
            return out;
        })();
        document.querySelector('#nav').innerHTML = routes.filter(([url]) => url !== 'privacy').map(([url, label, , icon]) =>
            (groupLabels[url] ? `<div class="nav-title">${groupLabels[url]}</div>` : '') +
            `<a class="btn nav-item ${url === current[0] ? 'active' : ''}" href="#${url}" ${url === current[0] ? 'aria-current="page"' : ''} title="${label}" data-tooltip="${label}">${routeFamily.icon(icon)}<span>${label}</span>${navCounts[url] !== undefined ? `<span class="count${url === 'incidents' && navCounts[url] ? ' alert' : ''}" aria-hidden="true">${navCounts[url]}</span>` : ''}</a>`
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
        routeDrive.paint();
        if (current[0] === 'inbox') masterIntake.mount(t,refreshInbox);
        footer();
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
            output.textContent = error.message === 'occupied' ?
                t('Šeit jau ir vadītāja dati. Atjauno kopiju jaunā pārlūka profilā.','Existing instructor data found. Restore in a new browser profile.') :
                t('Neizdevās apstrādāt kopiju. Pārbaudi paroli, failu un brīvo vietu.','Could not process backup. Check password, file and available storage.');
        } finally {
            for (const button of form.querySelectorAll('button')) button.disabled = false;
        }
    }

    main.addEventListener('submit', event => {
        event.preventDefault();
        const form = event.target;
        if (form.id === 'intake') return masterIntake.receive(form);
        if (form.id === 'archive') return archive(form, event.submitter?.value === 'restore');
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
            if (form.id === 'master-profile') {
                routeSuite.write('master-profile', (name || '').slice(0, 60));
            } else if (form.id === 'assign' && groupExists) {
                const activity = data.activities.find(item => item.id === location.hash.split('/')[1]);
                if (!activity) return;
                editData(next => {
                    const target = next.activities.find(item => item.id === activity.id);
                    if (!target.groups.includes(group)) target.groups.push(group);
                });
                location.hash = activityPath(activity.id, group);
            } else if (name && ['activity', 'group', 'person'].includes(form.id)) {
                const entry = { id: crypto.randomUUID(), name };
                editData(next => {
                    if (form.id === 'activity') next.activities.push({ ...entry, groups: [], tool: 'RouteCards', finalApproval: values.has('finalApproval') });
                    if (form.id === 'group') next.groups.push(entry);
                    if (form.id === 'person') next.people.push({ ...entry, group: groupExists ? group : '' });
                });
            } else if (name && form.dataset.person) {
                editData(next => Object.assign(next.people.find(person => person.id === form.dataset.person), { name, group: groupExists ? group : '' }));
            } else if (name && form.dataset.group) {
                editData(next => { next.groups.find(item => item.id === form.dataset.group).name = name; });
            } else if (name && form.dataset.activity) {
                editData(next => { next.activities.find(item => item.id === form.dataset.activity).name = name; });
            }
            status.textContent = t('Saglabāts.', 'Saved.');
            render();
        } catch { status.textContent = t('Neizdevās saglabāt.', 'Could not save.'); }
    });

    main.addEventListener('click', event => {
        const entryButton = event.target.closest('#entry-google,#entry-recent,#entry-local');
        if (entryButton) {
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
        if (event.target.closest('#exit-workspace')) return exitWorkspace();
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
        const approval = event.target.closest('[data-approve]');
        if (approval) {
            const { activity, group, task, approve } = approval.dataset;
            const suffix = keyOf(activity, group, task);
            const delivery = routeSuite.read('results:' + suffix);
            const assignment = routeSuite.read('assignment:' + suffix);
            if (!currentDelivery(assignment, delivery)) return;
            const work = delivery.results.find(item => [suffix, item.id, item.revision].join(':') === approve);
            if (!work) return;
            try { editData(next => { next.final[approve] = { percent: work.percent, time: Date.now() }; }); render(); }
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
    addEventListener('hashchange', () => { status.textContent = ''; render(); routeFamily.scrollTo(0,0); });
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
        if (main.querySelector('#intake') && /^route-suite:v1:(master$|assignment:|results:|incidents:)/.test(event.key)) return refreshInbox();
        if (main.querySelector('form') && main.contains(document.activeElement)) return;
        if (/^route-suite:v1:(ui-language|master-profile|appearance|instructor-)/.test(event.key)) return refreshPreferences();
        if (main.contains(document.activeElement) && document.activeElement.closest('form')) return;
        if (event.key === 'route-suite:v1:master' || event.key?.startsWith('route-suite:v1:assignment:') || event.key?.startsWith('route-suite:v1:results:') || event.key?.startsWith('route-suite:v1:incidents:')) render();
    });
    render();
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
    });
    routeDrive.start();
    const startup = document.querySelector('#startup');
    document.querySelector('#startup-brand').innerHTML = routeFamily.brand('RouteMaster', en, true);
    setTimeout(() => { startup.remove(); document.body.classList.remove('starting'); }, 1050);
}
