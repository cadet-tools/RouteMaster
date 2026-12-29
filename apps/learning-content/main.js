// Mācību bibliotēka: viena lapa RouteDemo tāfelei un vēlāk RouteLab. `?topic=scale` atver tēmu, `&embed=1` noņem galveni un kājeni (tāfelē),
// `&part=demo` atver daļu.
document.addEventListener('DOMContentLoaded', () => {
    const { t, h, icon, english } = routeModule, root = document.getElementById('main'), asked = new URLSearchParams(location.search), embed = asked.get('embed') === '1';
    routeModule.start('Route');
    document.getElementById('learn-brand').textContent = t('mācības', 'learning');
    document.body.classList.toggle('learn-embed', embed);
    const PARTS = [['theory', t('Teorija', 'Theory'), 'book'], ['demo', t('Demonstrācija', 'Demonstration'), 'play'], ['examples', t('Piemēri', 'Examples'), 'eye'], ['practice', t('Treniņš', 'Practice'), 'measure'], ['test', t('Pašpārbaude', 'Self-test'), 'calculator']];
    let topic = routeTopics[asked.get('topic')] || Object.values(routeTopics)[0], part = PARTS.some(([id]) => id === asked.get('part')) ? asked.get('part') : 'theory', stop = null;
    const name = item => item.title[english ? 1 : 0], topics = h('nav', { class: 'learn-topics', 'aria-label': t('Tēmas', 'Topics') }), parts = h('div', { class: 'learn-parts', role: 'group', 'aria-label': t('Tēmas daļas', 'Parts of the topic') }), title = h('h2', {}), body = h('div', { class: 'learn-body', tabindex: -1 });
    root.append(h('div', { class: 'learn' }, !embed && topics, h('div', { class: 'learn-main' }, h('div', { class: 'learn-head' }, title, parts), body)));
    function show(next = topic, to = part) {
        stop?.(); stop = null; topic = next; part = to;
        const url = new URL(location.href); url.searchParams.set('topic', topic.id); url.searchParams.set('part', part); history.replaceState(null, '', url);
        document.title = name(topic) + ' · Route'; title.textContent = name(topic);
        const done = routeTrainer.progress().topics;
        topics.replaceChildren(...Object.values(routeTopics).map(item => h('button', { type: 'button', class: item === topic ? 'on' : '', 'aria-current': item === topic ? 'page' : null, 'data-topic': item.id, onclick: () => show(item, part) }, icon(item.icon), h('span', {}, name(item), done[item.id] && h('small', {}, t('pašpārbaude ', 'self-test ') + done[item.id].best + '/' + done[item.id].count)))));
        parts.replaceChildren(...PARTS.map(([id, label, sign]) => h('button', { type: 'button', class: 'sm' + (id === part ? ' on' : ''), 'aria-pressed': String(id === part), 'data-part': id, onclick: () => show(topic, id) }, icon(sign), h('span', {}, label))));
        for (const row of [topics, parts]) { const on = row.querySelector('.on'); if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; } // telefonā rinda ir garāka par ekrānu
        const box = h('div', { class: 'learn-' + part }); body.replaceChildren(box); body.scrollTop = 0;
        stop = part === 'theory' ? (box.append(...topic.theory().filter(Boolean)), null) : part === 'demo' ? topic.demo(box) : routeTrainer.mount(box, { topic: topic.id, generators: topic.generators, mode: { examples: 'demo', practice: 'practice', test: 'test' }[part] });
    }
    addEventListener('pagehide', () => stop?.());
    show();
});
