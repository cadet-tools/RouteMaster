// RouteGo daļa RouteMaster lapās: rezultātu bloks, grupas distances, skaitļi moduļu pārskatā un saņemtā koda saglabāšana.
// Ielādē pēc model.js un store.js. Pašas lapas zīmē apps/master/entry.js, kodus lasa apps/master/intake.js.
const routeGoMaster = (() => {
    const model = routeGoModel, store = routeGoStore.create(localStorage);
    const href = (issue, result = '') => 'routego/?' + new URLSearchParams(issue.context || {}) + '#issue/' + issue.id + (result && '/' + result);
    const key = (issue, r) => [issue.context.activity, issue.context.group, issue.id, r.id, r.revision].join(':');
    // Pierādāmas problēmas neapstiprina ar vienu pogu: vispirms jāatver darbs.
    const rows = issue => store.results(issue.id).results.map(r => ({ r, s: model.score(issue.course, r.result) }));
    const safe = work => { try { return work(); } catch (e) { console.error(e); return null; } };
    const issuesOf = (activity, group) => store.issues().filter(x => x.context?.activity === activity && x.context.group === group);

    function table(issue, { t, escape, final }) {
        const list = rows(issue), activity = !!issue.context;
        return `<div class="res-table-wrap"><table class="results"><thead><tr><th>${t('Dalībnieks', 'Participant')}</th><th>KP</th><th>${t('Punkti', 'Points')}</th><th>${t('Laiks', 'Time')}</th><th>${t('Iznākums', 'Outcome')}</th><th>${t('Statuss', 'Status')}</th><th></th></tr></thead><tbody>${list.map(({ r, s }) => {
            const doubt = s.suspicious > 0 || r.other.length > 0, done = activity && final?.[key(issue, r)];
            return `<tr data-go-result="${escape(r.id)}"><td data-label="${t('Dalībnieks', 'Participant')}"><a class="row-link" href="${escape(href(issue, r.id))}">${escape(r.result.name || r.result.pid)}</a> <span class="muted small">${escape(r.result.pid)}</span></td><td data-label="KP">${s.visited} / ${s.controls}</td><td data-label="${t('Punkti', 'Points')}">${s.total} / ${s.max}</td>
                <td data-label="${t('Laiks', 'Time')}">${model.time(s.elapsedSec)}</td><td data-label="${t('Iznākums', 'Outcome')}"><span class="chip ${s.status === 'ok' ? 'ok' : 'warn'}">${t(...model.STATUS[s.status])}</span></td>
                <td data-label="${t('Statuss', 'Status')}">${doubt ? `<span class="chip bad">${t('Jāpārbauda', 'Check')}</span> ` : ''}${!activity ? `<span class="chip">${t('Saņemts', 'Received')}</span>` : done ? `<span class="chip ok">${t('Apstiprināts', 'Approved')}</span>` : `<button type="button" class="sm" data-go-approve="${escape(r.id)}" data-issue="${escape(issue.id)}">${t('Apstiprināt', 'Approve')}</button>`}</td>
                <td><a class="button sm" href="${escape(href(issue, r.id))}">${t('Atvērt', 'Open')}</a></td></tr>`;
        }).join('')}</tbody></table></div>`;
    }
    const block = (issue, ctx, place) => `<section class="res-task" data-go-issue="${ctx.escape(issue.id)}"><div class="section-title"><div><h3>${ctx.escape(issue.course.name)}</h3><p class="muted small">${ctx.escape([place, issue.number + '. ' + ctx.t('versija', 'version')].filter(Boolean).join(' · '))}</p></div>
        <div class="tools"><a class="button sm" href="${ctx.escape(href(issue))}">${ctx.t('Starta kods un rezultāti', 'Start code and results')}</a></div></div>${rows(issue).length ? table(issue, ctx) : `<p class="muted">${ctx.t('Rezultātu vēl nav.', 'No results yet.')}</p>`}</section>`;
    // `ctx`: { t, escape, final, place(context), activity, group } no entry.js.
    const results = ctx => safe(() => {
        const list = store.issues().filter(x => rows(x).length && (!ctx.activity || x.context?.activity === ctx.activity) && (!ctx.group || x.context?.group === ctx.group) && (!x.context || ctx.place(x.context) !== null));
        return list.length ? list.map(x => block(x, ctx, x.context ? ctx.place(x.context) : ctx.t('Bez grupas', 'No group'))).join('') : `<p class="muted">${ctx.t('Rezultātu vēl nav. Tie parādās, kad saņem dalībnieka RouteGo kodu.', 'No results yet. They appear when a participant’s RouteGo code is received.')}</p>`;
    }) ?? `<p class="muted">${ctx.t('RouteGo datus neizdevās nolasīt.', 'RouteGo data could not be read.')}</p>`;
    const group = (activity, id, ctx) => safe(() => issuesOf(activity, id).map(x => block(x, ctx, '')).join('')) || '';
    const figures = () => safe(() => { const issues = store.issues(), all = issues.flatMap(rows); return [store.courses().filter(e => e.value?.status === 'active').length, issues.filter(x => !x.closed).length, all.length]; }) || [0, 0, 0];
    // Apstiprinājuma ieraksts tajā pašā `master.final`, ko lieto kartītes.
    const approval = (issueId, resultId) => safe(() => { const issue = store.issue(issueId), r = store.results(issueId).results.find(x => x.id === resultId); return issue.context && r ? [key(issue, r), { percent: r.percent, time: Date.now() }] : null; });

    // ---- Saņemšana. Atslēga pieder izdotajai versijai; cita versija šo kodu neatver.
    async function match(token, decrypt) {
        for (const issue of store.issues()) {
            let packet;
            try { packet = await decrypt(token, await crypto.subtle.importKey('jwk', issue.keys.encPriv, { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits'])); } catch { continue; }
            if (packet?.schema === 'go.placed') model.validatePlaced(packet); else model.validateResult(packet);
            model.need(packet.task === issue.id && packet.courseId === issue.course.id, 'task');
            return { issue, packet };
        }
        return null;
    }
    // Kartītes saglabā iegulta lapa, un pārlūks par to paziņo citām; šo saglabā pati lapa, tāpēc atvērtam rezultātu skatam to pasaka tāpat.
    const tell = id => setTimeout(() => dispatchEvent(new StorageEvent('storage', { key: 'route-suite:v1:go-results:' + id })));
    async function accept({ issue, packet }) {
        if (packet.schema === 'go.placed') { store.place(issue.id, packet.placed); tell(issue.id); return { kind: 'placed', name: issue.course.name, duplicate: false, href: href(issue) }; }
        const out = await store.accept(issue.id, packet); tell(issue.id);
        return { kind: out.conflict ? 'update' : 'submission', name: packet.name || packet.pid, pid: packet.pid, submissionId: packet.attempt, duplicate: out.duplicate, pct: out.percent, href: href(issue, packet.attempt) };
    }
    return { store, href, results, group, figures, approval, match, accept, removeActivity: store.removeActivity };
})();
