// Žurnāla analīze (6.23). No darbību žurnāla izveido saprotamus secinājumus nodarbību vadītājam:
// kam pievērst uzmanību (warn) un kas vienkārši raksturo darbu (info). Secinājumi nav pierādījums.
const INS_PAUSE = 180, INS_FAST = 0.5;
const insLeg = (leg, k) => seg(leg) + ' · ' + (fields.find(f => f[0] === k)?.[1] || k);
const insMed = a => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : NaN; };
// Grupas mērogs salīdzināšanai: vidējais laiks uz aizpildītu lauku (tikai darbiem ar žurnālu).
function insightsGroup(list = subs) {
    const perField = list.map(s => { const f = actFields(s); const end = Math.max(0, ...f.map(x => x.first)); return f.length >= 4 && end > 0 ? end / f.length : NaN; });
    return { perField: insMed(perField) };
}
function actInsights(s, i, sim, group) {
    const out = [], f = actFields(s).sort((a, b) => a.first - b.first), b = actButtons(s);
    const warn = (title, text, evidence) => out.push({ level: 'warn', title, text, evidence }), info = (title, text) => out.push({ level: 'info', title, text });
    // Līdzības ar citiem darbiem
    for (const p of sim.pairs.filter(p => p.a === i || p.b === i)) {
        const other = subs[p.a === i ? p.b : p.a]?.name || '–', why = [];
        if (p.wrong.length) why.push(uiText`${p.wrong.length} vienādas nepareizās atbildes`);
        if (p.orderHit) why.push(uiText('līdzīga neparasta aizpildīšanas secība'));
        if (p.btn >= SIM_BUTTONS) why.push(uiText`pogu secība ${Math.round(p.btn * 100)} % vienāda`);
        warn(uiText`Līdzība ar ${other}`, why.join(' · '), { pair: p });
    }
    if (!f.length && !b.length) return out;
    // Pārrakstīšanas paraugs
    const run = sim.copy.find(x => x.i === i)?.run;
    if (run) warn(uiText('Pārrakstīšanas paraugs'), uiText`Pēc ${fmtTime(run.pause)} pauzes ${run.len} lauki aizpildīti ${fmtTime(run.secs)} laikā pēc kārtas bez neviena dzēšanas labojuma (no ${fmtTime(run.at)}). Tā parasti izskatās rakstīšana no gatava avota; godīgi tā var būt, ja viss vispirms izmērīts uz papīra.`, { fields: run.fields });
    // Neviena labojuma visā darbā
    const dels = f.reduce((n, x) => n + x.dels, 0);
    if (f.length >= 8 && dels === 0 && !run) warn(uiText('Neviena labojuma'), uiText`${f.length} lauki aizpildīti bez neviena dzēšanas labojuma. Mērot un rēķinot parasti kaut ko izlabo — pārbaudi, vai atbildes nav pārrakstītas.`, { fields: f });
    // Ātrums salīdzinājumā ar grupu
    const end = Math.max(0, ...f.map(x => x.first)), mine = f.length >= 4 && end > 0 ? end / f.length : NaN;
    if (Number.isFinite(mine) && Number.isFinite(group.perField) && group.perField > 0 && mine < group.perField * INS_FAST)
        warn(uiText('Ļoti ātri'), uiText`Vidēji ${Math.round(mine)} s uz lauku — vairāk nekā 2 reizes ātrāk nekā grupā (${Math.round(group.perField)} s).`, { fields: f });
    // Garas pauzes
    const times = [...f.map(x => ({ t: x.first, what: insLeg(x.leg, x.k) })), ...b.map(x => ({ t: x.t, what: actLabel(x.name) }))].sort((x, y) => x.t - y.t);
    const pauses = [];
    for (let k = 1; k < times.length; k++) if (times[k].t - times[k - 1].t >= INS_PAUSE) pauses.push({ at: times[k - 1].t, len: times[k].t - times[k - 1].t, next: times[k].what, before: times[k - 1].what });
    if (pauses.length) {
        const list = pauses.slice(0, 3).map(p => uiText`${fmtTime(p.len)} no ${fmtTime(p.at)}${p.next ? uiText` (pēc tam ${p.next})` : ''}`).join('; ');
        (s.leaves ? warn : info)(uiText`Garas pauzes: ${pauses.length}`, list + (s.leaves ? uiText`. Darba laikā ${s.leaves} reizes iziets no lapas — iziešanu skaits attiecas uz visu darbu.` : '.'), { pauses });
    }
    // Neparasta secība
    const transitions = simOrder(s).odd, odd = transitions.size;
    // Dažas izlaistas un vēlāk aizpildītas vietas ir normāli; daudzas pārejas — nē.
    if (f.length >= 6 && odd >= Math.max(5, Math.ceil((s.answers?.length || 0) / 2))) warn(uiText('Neparasta aizpildīšanas secība'), uiText`${odd} pārejas starp laukiem, kas nav pēc kārtas (ne pa posmiem, ne pa kolonnām). Tā var aizpildīt, ja atbildes jau ir zināmas no cita avota.`, { transitions: [...transitions.values()] });
    // Gala kartīte pirms darba
    const prev = b.find(x => x.name === 'preview');
    if (prev && f.length && prev.t < f[Math.floor(f.length / 2)].first) info(uiText('Gala kartīte atvērta agri'), uiText`Gala kartīte atvērta ${fmtTime(prev.t)}, kad bija aizpildīta mazāk nekā puse lauku.`);
    // Grūtākie lauki
    const hard = f.filter(x => x.dels >= 3 || x.edits >= 20).sort((x, y) => y.dels - x.dels || y.edits - x.edits).slice(0, 3);
    if (hard.length) info(uiText('Visvairāk labotie lauki'), hard.map(x => uiText`${insLeg(x.leg, x.k)} (${x.edits} izmaiņas, ${x.dels} dzēšanas)`).join('; ') + '. ' + uiText('Šeit izglītojamajam bija grūti — vērts pārrunāt.'));
    // Kalkulators
    const calc = b.filter(x => x.name === 'calc:=').length, dist = f.filter(x => x.k === 'distance').length;
    if (dist >= 3 && !b.some(x => x.name.startsWith('calc'))) info(uiText('Kalkulators nav izmantots'), uiText`${dist} attālumi ierakstīti bez rīka kalkulatora (iespējams, rēķināts galvā vai uz papīra).`);
    else if (calc) info(uiText('Kalkulators'), calc === 1 ? uiText('Aprēķini ar „=” — 1 reizi.') : uiText`Aprēķini ar „=” — ${calc} reizes.`);
    // Pārslēgšanās
    const modes = b.filter(x => x.name === 'fillMode').length, ce = b.filter(x => x.name === 'coordEntry').length;
    if (modes + ce >= 3) info(uiText('Daudz pārslēgšanās'), uiText`Aizpildīšanas veids mainīts ${modes} reizes, koordinātu ievades secība — ${ce}. Iespējams, izglītojamais vēl apgūst rīku.`);
    // Kopsavilkums
    info(uiText('Darba gaita'), uiText`Pirmais lauks ${f.length ? fmtTime(f[0].first) : '–'}, pēdējais ${f.length ? fmtTime(end) : '–'}; aizpildīti ${f.length} lauki, ${b.length} pogu spiedieni.`);
    return out;
}
const insWarnCount = list => list.filter(x => x.level === 'warn').length;
