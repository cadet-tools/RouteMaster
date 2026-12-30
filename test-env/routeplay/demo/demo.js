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
    async function draw() {
        const items = demo.items(), cards = await Promise.all(items.map(card));
        root.replaceChildren(...[h('h1', {}, t('RoutePlay paraugi', 'RoutePlay examples')), h('p', { class: 'muted' }, t('Tikai testa būvē. Karte, vietas un vārdi ir izdomāti; Jūsu pašu distances paliek neskartas.', 'Only in the test build. The map, places and names are invented; your own courses are not touched.')),
            h('section', { class: 'card' }, h('div', { class: 'row go-actions' }, button(items.length ? t('Sagatavot no jauna', 'Prepare again') : t('Sagatavot paraugus', 'Prepare the examples'), async e => { e.target.disabled = true; await demo.prepare(); draw(); }, 'primary', { 'data-demo': 'prepare' }), items.length > 0 && button(t('Noņemt paraugus', 'Remove the examples'), () => ask({ title: t('Noņemt paraugus?', 'Remove the examples?'), text: t('Pazudīs arī šo paraugu rezultāti šajā ierīcē.', 'Their results on this device will also be gone.'), ok: t('Noņemt', 'Remove'), run: () => { demo.clear(); draw(); } }), 'ghost')),
                h('label', { class: 'go-check' }, h('input', { type: 'checkbox', checked: simulated(), 'data-demo': 'sim', onchange: e => { if (e.target.checked) localStorage.setItem(SIM, JSON.stringify({ on: true })); else localStorage.removeItem(SIM); } }), t('Simulēt GPS un laiku dalībnieka lapā. Tur to redz pārtrauktā rāmī.', 'Simulate GPS and time on the participant page. It is shown there in a dashed frame.'))), ...cards].filter(Boolean));
    }
    draw();
});
