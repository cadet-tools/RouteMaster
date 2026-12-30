// RouteTools kalkulatori distances laikā. Aprēķini un lauki ir RouteTools (`apps/route-tools/calc.js`, `calculators.js`, bez izmaiņām no `9a83d8e`);
// `tools-base.js` dod tiem lapas valodu un elementus, te ir izvēle no tā, ko vadītājs atļāvis (`task.r.calc`). Kalkulators rēķina no ierakstītā un par distanci neko nezina.
const routePlayCalc = {
    // `engine`: ielādē dzinēju, ko vajag tikai koordinātu pārrēķinam. `start`: uzdevuma zināmie skaitļi laukiem (kartes mērogs, deklinācija).
    mount({ allowed, chosen, changed, start = {}, engine }) {
        const { h, t } = routeModule, list = routeCalculators.list.filter(x => allowed.includes(x.id)), body = h('div', {});
        async function show(id) {
            const item = list.find(x => x.id === id) || list[0]; pick.value = item.id; changed(item.id);
            let ready = null; if (item.id === 'place') { body.replaceChildren(); try { ready = await engine(); } catch (e) { if (pick.value === item.id) body.replaceChildren(h('p', { class: 'notice bad' }, e.message)); return; } }
            if (pick.value !== item.id) return;
            const form = routeCalculators.form(item, ready);
            for (const [name, value] of Object.entries(start)) { const input = form.querySelector('[name="' + name + '"]'); if (input && value) { input.value = value; input.dispatchEvent(new Event('input')); } }
            body.replaceChildren(form);
        }
        const pick = h('select', { id: 'rcalc-choice', onchange: () => show(pick.value) }, list.map(x => h('option', { value: x.id }, t(...x.title))));
        show(chosen);
        return h('section', { class: 'card play-calc' }, h('label', { for: 'rcalc-choice' }, t('Ko aprēķināt', 'What to calculate')), pick, body);
    }
};
