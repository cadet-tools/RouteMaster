// RouteLab vadītāja puse bez lapas: izdotie uzdevumi, atslēgas, saņemtie rezultāti. To pašu kodu lieto routelab-lead/ un RouteMaster «Iesniegumi».
// Ieraksti: lab-lead:task:<id> (uzdevums, privātā atslēga, kontrolēta darba atbildes), lab-lead:results:<id>, lab-lead:profiles, lab-lead:desk.
const routeLabMaster = (() => {
    const L = routeLab, PRE = 'route-suite:v1:lab-lead:';
    const read = key => { try { return JSON.parse(localStorage.getItem(PRE + key)); } catch { return null; } }, write = (key, value) => { try { localStorage.setItem(PRE + key, JSON.stringify(value)); return true; } catch { return false; } };
    const tasks = () => { const out = []; for (let i = 0; i < localStorage.length; i++) { const key = localStorage.key(i); if (key.startsWith(PRE + 'task:')) { const v = read(key.slice(PRE.length)); if (v?.task?.kind === 'lab.task') out.push(v); } } return out.sort((a, b) => b.task.issuedAt - a.task.issuedAt); };
    const results = id => { const v = read('results:' + id); return Array.isArray(v?.entries) ? v.entries : []; };
    const fail = code => Object.assign(Error(code), { code });
    // Atrod uzdevumu pēc atslēgas, kas kodu atver. Neko neatver un neizpilda no paša koda.
    async function match(token) {
        for (const record of tasks()) { let sent; try { sent = await labPackets.open(token, record.keys.encPriv); } catch { continue; } if (sent?.task !== record.task.id) throw fail('bad-packet'); return { target: 'RouteLab', record, sent }; }
        throw fail('no-task');
    }
    // Vispirms saglabā, tad apstiprina saņemšanu. Atkārtots kods neko nepievieno.
    function accept({ record, sent, serverAt = 0 }) {
        const graded = L.grade(record, sent, { serverAt }), got = L.receive(results(record.task.id), sent, Date.now(), serverAt);
        if (got.kind !== 'duplicate' && !write('results:' + record.task.id, { v: 1, task: record.task.id, entries: got.list })) throw fail('save-failed');
        return { kind: got.kind, graded, entry: got.entry };
    }
    // Vadītājs izlemj, kurš no diviem atšķirīgiem tā paša mēģinājuma rezultātiem paliek.
    const keep = (id, digest) => { const all = results(id), own = all.find(x => x.digest === digest); return write('results:' + id, { v: 1, task: id, entries: all.filter(x => x === own || x.result.person.id !== own.result.person.id || x.result.attempt !== own.result.attempt).map(x => { if (x !== own) return x; const { conflict, ...rest } = x; return rest; }) }); };
    const save = record => write('task:' + record.task.id, record), pct = graded => graded.max ? Math.round(100 * graded.points / graded.max) : 0;
    const list = key => { const v = read(key); return Array.isArray(v) ? v : []; };
    return { tasks, results, match, accept, keep, save, read, write, list, pct, remove(id) { localStorage.removeItem(PRE + 'task:' + id); localStorage.removeItem(PRE + 'results:' + id); } };
})();
