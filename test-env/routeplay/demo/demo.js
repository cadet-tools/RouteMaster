// RoutePlay paraugu lapa: vadītāja un dalībnieka saites, KP kodi un simulēts GPS. Tikai testa būvē (sk. data.js).
document.addEventListener('DOMContentLoaded', () => {
    const { h, t, en, button, link, chip, ask } = routeGoUI, demo = routePlayDemo, SIM = 'routego-tests:sim', root = document.getElementById('main');
    routeGoUI.header('routemaster:routego:v1:language');
    const simulated = () => !!localStorage.getItem(SIM);
    async function card(x) {
        const { issue } = x, start = await demo.start(issue), signs = h('details', {}, h('summary', {}, t('KP kodi bez drukāšanas', 'Control codes without printing')));
        signs.addEventListener('toggle', () => { if (signs.open && signs.children.length === 1) signs.append(h('div', { class: 'go-signs per-4' }, [...new Set(issue.course.stops.map(s => s.pointId))].map(id => h('article', { class: 'go-sign' }, h('strong', {}, issue.points[id].name), routeGoUI.qr(demo.sign(issue, id), issue.points[id].name), h('p', { class: 'go-code' }, issue.course.secrets[id].code), h('a', { href: demo.sign(issue, id), 'data-sign': id }, t('Atzīmēt šajā ierīcē', 'Mark on this device')))))); });
        return h('section', { class: 'card', 'data-demo': x.kind }, h('div', { class: 'row' }, h('h2', {}, t(...x.name)), h('div', { class: 'spacer' }), issue.task.v > 1 && chip(t('Tikai RoutePlay', 'RoutePlay only'))), h('p', {}, t(...x.shows)),
            h('div', { class: 'row go-actions' }, h('a', { class: 'btn primary', href: start, target: '_blank', 'data-demo-start': x.kind }, t('Dalībnieks: atvērt RoutePlay', 'Participant: open RoutePlay')), issue.task.v === 1 && h('a', { class: 'btn', href: await demo.start(issue, '../../routego/run/'), target: '_blank' }, t('Dalībnieks: RouteGo lapa', 'Participant: RouteGo page')), h('a', { class: 'btn', href: demo.leader(issue), 'data-demo-leader': x.kind }, t('Vadītājs: starta kods un rezultāti', 'Instructor: start code and results')),
                issue.task.mp && button(t('Kartes fails', 'Map file'), async () => routeGoUI.download(await demo.mapFile(issue), 'paraugs-karte.routemap.json'), '', { 'data-demo-map': x.kind })), signs);
    }
    // Poga vienmēr atkal kļūst aktīva. Kļūda pasaka, kas noticis, ka nekas nav pazudis un kas aizņem vietu.
    let problem = null, busy = false;
    async function run(work) {
        if (busy) return; busy = true; problem = null; await draw();
        try { await work(); } catch (e) { console.error(e); problem = e; } finally { busy = false; await draw(); }
    }
    const full = e => e?.code === 'storage-full' || e?.name === 'QuotaExceededError', size = n => n < 1e5 ? Math.ceil(n / 1000) + ' KB' : (n / 1e6).toFixed(1).replace('.', en() ? '.' : ',') + ' MB';
    function trouble() {
        const list = full(problem) ? demo.usage().slice(0, 4) : [];
        return h('div', { class: 'notice bad', role: 'alert', 'data-demo': 'problem' }, h('p', {}, h('b', {}, full(problem) ? t('Šīs adreses krātuvē pārlūkā nepietiek vietas.', 'This address has run out of browser storage.') : t('Neizdevās: ', 'That did not work: ') + routeGoModel.explain(problem, en()))),
            h('p', {}, t('Nekas nav mainīts: iepriekšējie paraugi un citi dati ir neskarti.', 'Nothing was changed: the earlier examples and all other data are intact.') + (full(problem) ? ' ' + t('Lejupielādējiet kopiju RouteMaster sadaļā «Dati un kopija», izdzēsiet nevajadzīgos darbus un mēģiniet vēlreiz.', 'Download a backup under “Data and backup” in RouteMaster, delete work you no longer need and try again.') : ' ' + t('Mēģiniet vēlreiz.', 'Please try again.'))),
            list.length > 0 && h('p', { class: 'muted' }, t('Vietu aizņem: ', 'Space is used by: ') + list.map(([name, n]) => (name || t('citi dati', 'other data')) + ' ' + size(n)).join(', ') + '.'));
    }
    async function draw() {
        const items = demo.items(), cards = await Promise.all(items.map(card));
        root.replaceChildren(...[h('h1', {}, t('RoutePlay paraugi', 'RoutePlay examples')), h('p', { class: 'muted' }, t('Tikai testa būvē. Karte, vietas un vārdi ir izdomāti; Jūsu pašu distances paliek neskartas.', 'Only in the test build. The map, places and names are invented; your own courses are not touched.')),
            h('section', { class: 'card' }, h('div', { class: 'row go-actions' }, button(busy ? t('Sagatavo…', 'Preparing…') : problem ? t('Mēģināt vēlreiz', 'Try again') : items.length ? t('Sagatavot no jauna', 'Prepare again') : t('Sagatavot paraugus', 'Prepare the examples'), () => run(demo.prepare), 'primary', { 'data-demo': 'prepare', disabled: busy }), items.length > 0 && button(t('Noņemt paraugus', 'Remove the examples'), () => ask({ title: t('Noņemt paraugus?', 'Remove the examples?'), text: t('Pazudīs arī šo paraugu rezultāti šajā ierīcē.', 'Their results on this device will also be gone.'), ok: t('Noņemt', 'Remove'), run: () => { run(demo.remove); } }), 'ghost', { disabled: busy })), problem && trouble(),
                h('label', { class: 'go-check' }, h('input', { type: 'checkbox', checked: simulated(), 'data-demo': 'sim', onchange: e => { if (e.target.checked) localStorage.setItem(SIM, JSON.stringify({ on: true })); else localStorage.removeItem(SIM); } }), t('Simulēt GPS un laiku dalībnieka lapā. Tur to redz pārtrauktā rāmī.', 'Simulate GPS and time on the participant page. It is shown there in a dashed frame.'))), ...cards].filter(Boolean));
    }
    draw();
});
