'use strict';

const fragment = location.hash;
if (/^#(?:task=|result=|unlock=|scan-task$)/.test(fragment)) {
    location.replace('routewrite/' + fragment);
} else if (/^#(?:share|submit)=/.test(fragment)) {
    location.replace('test-instructor/' + fragment);
} else {
    startMaster();
}

function startMaster() {
    const main = document.querySelector('#main');
    const status = document.querySelector('#status');
    const language = document.querySelector('#language');
    let en = routeSuite.read('language') === 'en';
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
    const selections = (items, selected = '') => items.map(item =>
        `<option value="${item.id}" ${item.id === selected ? 'selected' : ''}>${escape(item.name)}</option>`
    ).join('');

    function editData(change) {
        const next = structuredClone(data);
        change(next);
        routeSuite.write('master', next);
        data = next;
    }

    function toolPath(path, activity, group, task) {
        if (!group || !activity.groups.includes(group)) return path + '/';
        const params = new URLSearchParams({ activity: activity.id, group });
        if (task) params.set('task', task);
        return path + '/?' + params;
    }

    function activities() {
        return heading(t('Aktivitātes', 'Activities'), t('Piešķir aktivitāti vienai vai vairākām grupām un atver tās darba rīkus.', 'Assign an activity to one or more groups and open its tools.')) +
            section(t('Jauna aktivitāte', 'New activity'), `<form id="activity">${field('name', t('Nosaukums', 'Name'))}${saveButton()}</form>`) +
            section(t('Aktivitāšu saraksts', 'Activity list'), list(data.activities.map(activity =>
                `<div><strong>${escape(activity.name)}</strong><small>${activity.groups.length} ${t('grupas', 'groups')}</small></div>${actions(activityPath(activity.id), t('Atvērt', 'Open'))}`
            ), t('Aktivitāšu vēl nav.', 'No activities yet.')));
    }

    function activityPage(activity, group) {
        const validGroup = activity.groups.includes(group) ? group : activity.groups[0];
        const assigned = new Set(activity.groups);
        const candidates = data.groups.filter(item => !assigned.has(item.id));
        const links = activity.groups.map(id => `<a class="button ${id === validGroup ? 'selected' : ''}" href="${activityPath(activity.id, id)}">${escape(groupName(id))}</a>`).join('');
        const assignments = routeSuite.assignments({ activity: activity.id, group: validGroup });
        return actions('#activities', t('Visas aktivitātes', 'All activities')) + heading(activity.name) +
            section(t('Aktivitātes nosaukums', 'Activity name'), `<form data-activity="${activity.id}"><label>${t('Nosaukums', 'Name')}<input required maxlength="120" name="name" value="${escape(activity.name)}"></label>${saveButton()}</form>`) +
            section(t('Grupas', 'Groups'), `<div class="tools">${links}</div>` + (candidates.length
                ? `<form id="assign"><label>${t('Pievienot grupu', 'Add group')}<select name="group">${selections(candidates)}</select></label>${saveButton()}</form>`
                : !data.groups.length ? actions('#groups', t('Izveidot grupu', 'Create a group')) : '')) +
            (validGroup ? section(groupName(validGroup),
                `<div class="tools">${actions(toolPath('routecards', activity, validGroup), t('Atvērt kartītes', 'Open cards'))}</div>` +
                list(assignments.map(assignment => `<strong>${escape(assignment.title)}</strong><div class="tools">${actions(toolPath('routecards', activity, validGroup, assignment.task), 'RouteCards')}${actions(toolPath('routecheck', activity, validGroup, assignment.task), 'RouteCheck')}</div>`),
                    t('Kartīte vēl nav piesaistīta.', 'No card assigned yet.'))
            ) : '');
    }

    function groups() {
        return heading(t('Grupas', 'Groups')) +
            section(t('Jauna grupa', 'New group'), `<form id="group">${field('name', t('Grupas nosaukums', 'Group name'))}${saveButton()}</form>`) +
            section(t('Grupu saraksts', 'Group list'), list(data.groups.map(group => {
                const members = data.people.filter(person => person.group === group.id);
                return `<form data-group="${group.id}"><label>${t('Grupas nosaukums', 'Group name')}<input required maxlength="120" name="name" value="${escape(group.name)}"></label>${saveButton()}<small>${members.length} ${t('dalībnieki', 'participants')}</small></form>`;
            }), t('Grupu vēl nav.', 'No groups yet.')));
    }

    function people() {
        return heading(t('Lietotāji', 'Users'), t('Dalībnieku saraksts šajā pārlūkā.', 'Participant roster in this browser.')) +
            section(t('Pievienot dalībnieku', 'Add participant'), `<form id="person">${field('name', t('Vārds un uzvārds', 'Full name'))}
            <label>${t('Grupa', 'Group')}<select name="group"><option value="">${t('Bez grupas', 'No group')}</option>${selections(data.groups)}</select></label>${saveButton()}</form>`) +
            section(t('Dalībnieki', 'Participants'), list(data.people.map(person =>
                `<form class="member" data-person="${person.id}"><label>${t('Vārds un uzvārds', 'Full name')}<input name="name" maxlength="120" required value="${escape(person.name)}"></label><label>${t('Grupa', 'Group')}<select name="group"><option value="">${t('Bez grupas', 'No group')}</option>${selections(data.groups, person.group)}</select></label>${saveButton()}</form>`
            ), t('Dalībnieku vēl nav.', 'No participants yet.')));
    }

    function resultRows(activity, group, task) {
        const suffix = keyOf(activity.id, group, task);
        const delivery = routeSuite.read('results:' + suffix);
        const assignment = routeSuite.read('assignment:' + suffix);
        if (!delivery || delivery.task !== assignment?.task || !Array.isArray(delivery.results)) return `<p class="muted">${t('Rezultāti vēl nav saņemti.', 'No results received yet.')}</p>`;
        return list(delivery.results.map(work => {
            const key = [suffix, work.id, work.revision].join(':');
            const final = data.final[key];
            return `<div><strong>${escape(work.name)}</strong><small>${escape(work.points)} / ${escape(work.maximum)} · ${escape(work.percent)}%</small></div>
                ${final ? `<span>${t('Apstiprināts', 'Approved')} · ${escape(final.percent)}%</span>`
                    : `<button type="button" data-approve="${escape(key)}" data-activity="${activity.id}" data-group="${group}" data-task="${task}">${t('Apstiprināt', 'Approve')}</button>`}`;
        }), t('Rezultāti vēl nav saņemti.', 'No results received yet.'));
    }

    function results() {
        const sections = data.activities.flatMap(activity => activity.groups.flatMap(group =>
            routeSuite.assignments({ activity: activity.id, group }).map(assignment =>
                section(activity.name + ' · ' + groupName(group) + ' · ' + assignment.title, resultRows(activity, group, assignment.task)))
        ));
        return heading(t('Rezultāti', 'Results')) + (sections.length ? sections.join('') : `<p class="muted">${t('Piešķir aktivitāti grupai, lai saņemtu rezultātus.', 'Assign an activity to a group to receive results.')}</p>`);
    }

    function settings() {
        return heading(t('Dati', 'Data')) +
            section(t('RouteMaster rezerves kopija', 'RouteMaster backup'),
                `<p>${t('Kopijā ir aktivitātes, grupas, dalībnieki un RouteMaster saņemtie rezultāti.', 'The backup contains activities, groups, participants and results sent to RouteMaster.')}</p>
                <div class="tools"><button id="export" type="button">${t('Lejupielādēt kopiju', 'Download backup')}</button><label>${t('Apvienot RouteMaster kopiju', 'Merge RouteMaster backup')}<input type="file" id="import" accept=".json,application/json"></label></div>`) +
            section(t('Specializētie rīki', 'Specialist tools'),
                `<p>${t('Kartīšu, atslēgu un iesniegumu kopiju atver attiecīgajā rīkā.', 'Open backups with cards, keys and submissions in the corresponding tool.')}</p>
                <div class="tools">${actions('routecards/', 'RouteCards')}${actions('routewrite/', 'RouteWrite')}${actions('routecheck/', 'RouteCheck')}${actions('test-instructor/', t('Iepriekšējā darba vide', 'Previous workspace'))}</div>`);
    }

    function render() {
        document.documentElement.lang = en ? 'en' : 'lv';
        language.textContent = en ? 'EN' : 'LV';
        const [view, id, group] = location.hash.slice(1).split('/');
        const routes = [
            ['activities', t('Aktivitātes', 'Activities'), activities],
            ['groups', t('Grupas', 'Groups'), groups],
            ['people', t('Lietotāji', 'Users'), people],
            ['results', t('Rezultāti', 'Results'), results],
            ['data', t('Dati', 'Data'), settings]
        ];
        const current = routes.find(route => route[0] === view) || routes[0];
        const activity = current[0] === 'activities' && data.activities.find(item => item.id === id);
        document.querySelector('#nav').innerHTML = routes.map(([url, label]) =>
            `<a href="#${url}" ${url === current[0] ? 'aria-current="page"' : ''}>${label}</a>`
        ).join('');
        main.innerHTML = activity ? activityPage(activity, group) : current[2]();
    }

    main.addEventListener('submit', event => {
        event.preventDefault();
        const form = event.target;
        const values = new FormData(form);
        const name = values.get('name')?.trim().slice(0, 120);
        const group = values.get('group') || '';
        const groupExists = data.groups.some(item => item.id === group);
        try {
            if (form.id === 'assign' && groupExists) {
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
                    if (form.id === 'activity') next.activities.push({ ...entry, groups: [] });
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
        const approval = event.target.closest('[data-approve]');
        if (approval) {
            const { activity, group, task, approve } = approval.dataset;
            const suffix = keyOf(activity, group, task);
            const delivery = routeSuite.read('results:' + suffix);
            const assignment = routeSuite.read('assignment:' + suffix);
            if (!delivery || delivery.task !== assignment?.task) return;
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
                        if (kind === 'activities') item.groups = Array.isArray(raw.groups) ? [...new Set(raw.groups.filter(id => next.groups.some(group => group.id === id)))] : [];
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
                if (!current) routeSuite.write('assignment:' + record.suffix, { task: record.assignment.task, title: record.assignment.title.slice(0, 120) });
                if (!routeSuite.read('results:' + record.suffix) && record.delivery?.task === record.assignment.task && Array.isArray(record.delivery.results)) {
                    const results = record.delivery.results.filter(work => routeSuite.id(work?.id) && typeof work.name === 'string' &&
                        [work.revision, work.points, work.maximum, work.percent].every(Number.isFinite)
                    ).map(({ id, name, revision, points, maximum, percent }) => ({ id, name: name.slice(0, 120), revision, points, maximum, percent }));
                    routeSuite.write('results:' + record.suffix, { task: record.delivery.task, results });
                }
            }
            status.textContent = t('Kopija apvienota.', 'Backup merged.');
            render();
        } catch { status.textContent = t('Kopiju neizdevās ielādēt pilnībā.', 'The backup could not be fully imported.'); }
    });

    language.addEventListener('click', () => { en = !en; routeSuite.write('language', en ? 'en' : 'lv'); render(); });
    const theme = document.querySelector('#theme');
    document.documentElement.dataset.theme = routeSuite.read('theme') || '';
    theme.addEventListener('click', () => {
        const dark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
        document.documentElement.dataset.theme = dark ? 'light' : 'dark';
        routeSuite.write('theme', document.documentElement.dataset.theme);
    });
    addEventListener('hashchange', () => { status.textContent = ''; render(); });
    addEventListener('pageshow', render);
    addEventListener('storage', event => {
        if (event.key === 'route-suite:v1:master') data = routeSuite.read('master') || data;
        if (event.key?.startsWith('route-suite:v1:')) render();
    });
    render();
}
