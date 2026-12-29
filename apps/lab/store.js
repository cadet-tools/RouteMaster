// RouteLab ieraksti šajā ierīcē: katra norise ir savs ieraksts, tāpēc pārlāde vai cita cilne neko nepazaudē.
const labStore = (() => {
    const { store } = routeModule, PRE = 'route-suite:v1:lab:';
    const list = prefix => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i); if (key.startsWith(PRE + prefix)) { const value = store.read(key.slice('route-suite:v1:'.length)); if (value) out.push(value); } } } catch { } return out; };
    const people = () => { const v = store.read('lab:people'); return Array.isArray(v?.list) && v.list.length ? v : { v: 1, current: 'me', list: [{ id: 'me', name: '' }] }; };
    // Kontrolēta darba attēli ir lieli, tāpēc norisē tos neatkārto: tos ņem no paša uzdevuma.
    const light = s => s.items[0]?.sheet ? { ...s, items: s.items.map(({ sheet: { picture, ...sheet }, ...item }) => ({ ...item, sheet })) } : s;
    const full = s => { if (!s?.items?.[0]?.sheet) return s; const sheets = store.read('lab:task:' + s.task.id)?.task.sheets || []; return { ...s, items: s.items.map((item, n) => ({ ...item, sheet: { ...item.sheet, ...(sheets[n]?.picture && { picture: sheets[n].picture }) } })) }; };
    return {
        sessions: () => list('session:').filter(s => s.kind === 'lab.session' && s.version === 1 && Array.isArray(s.items)), session: id => full(store.read('lab:session:' + id)), saveSession: s => store.write('lab:session:' + s.id, light(s)), dropSession: id => localStorage.removeItem(PRE + 'session:' + id),
        tasks: () => list('task:').filter(x => x.task?.kind === 'lab.task'), task: id => store.read('lab:task:' + id), saveTask: x => store.write('lab:task:' + x.task.id, x),
        people, savePeople: v => store.write('lab:people', v), person: () => { const p = people(); return p.list.find(x => x.id === p.current) || p.list[0]; },
        access: () => store.read('lab:access'), saveAccess: v => store.write('lab:access', v), ui: () => store.read('lab:ui') || { v: 1 }, saveUi: v => store.write('lab:ui', v)
    };
})();
