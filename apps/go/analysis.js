// Distances rezultātu analīze vadītājam: starplaiki, posmu salīdzināšana, vietas un CSV. Bez DOM; aprēķina no tā paša `go.result`, ko vērtē `model.js`.
const routeGoAnalysis = (model => {
    const limitOf = course => id => course.stops.find(s => s.stopId === id)?.neutralMin || 0;
    /** Atzīmes faktiskajā secībā. `leg` ir laiks no iepriekšējās atzīmes, `net` no starta bez neitrālā laika. `ok`: atzīme ir pierādīta. */
    function splits(course, result, s = model.score(course, result)) {
        return model.legs(result.visits, limitOf(course)).map(x => { const row = s.rows.find(r => r.visit?.stopId === x.stopId); return { ...x, ok: !!row && row.state !== 'unproven' && row.state !== 'missing', state: row?.state, tardy: !!row?.tardy, method: x.visit.method }; });
    }
    /**
     * Posmu salīdzināšana. Salīdzina tikai vienu un to pašu posmu (no tās pašas pieturas uz to pašu): brīvā secībā citāds ceļš ir cits posms.
     * `entries`: [{ id, result, s }]. Posms ar nepierādītu atzīmi galā nav salīdzināms.
     * Posmā ar neitrālo laiku (`calm`) labākā nav: tajā laiku apzināti neskaita.
     */
    function legs(course, entries) {
        const all = new Map(), at = id => course.stops.findIndex(s => s.stopId === id);
        for (const { id, result, s } of entries) {
            const list = splits(course, result, s);
            list.forEach((x, i) => {
                const from = list[i - 1]; if (!from || !x.ok || !from.ok || x.leg - x.neutral < 0) return;
                const key = from.stopId + '>' + x.stopId; if (!all.has(key)) all.set(key, { from: from.stopId, to: x.stopId, times: {} });
                all.get(key).times[id] = x.leg - x.neutral; if (x.neutral) all.get(key).calm = true;
            });
        }
        return [...all.values()].map(x => ({ ...x, calm: !!x.calm, best: x.calm ? null : Math.min(...Object.values(x.times)), count: Object.keys(x.times).length })).sort((a, b) => at(a.from) - at(b.from) || at(a.to) - at(b.to));
    }
    const last = s => ['dq', 'retired', 'unfinished'].includes(s.status) ? 1 : 0;
    // Vietas tikai pabeigtiem; vienādam rezultātam vienāda vieta.
    function rank(course, entries) {
        // `entry.course`: rezultāts no citas izdotās versijas; vērtē pēc tās, bet vietu kārto pēc `course` noteikuma.
        const by = (a, b) => last(a.s) - last(b.s) || (course.rules.rank === 'points' ? b.s.total - a.s.total : b.s.visited - a.s.visited) || a.s.elapsedSec - b.s.elapsedSec;
        const rows = [...entries].sort(by);
        rows.forEach((x, i) => { x.place = last(x.s) ? null : i && !by(rows[i - 1], x) ? rows[i - 1].place : i + 1; });
        return rows;
    }
    // Tabulas programma nedrīkst dalībnieka vārdu izpildīt kā formulu.
    const cell = v => { let x = v === null || v === undefined ? '' : String(v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(x)) x = "'" + x; return /[";\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
    const csv = rows => '\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n') + '\r\n';
    const clockTime = s => { const p = n => String(n).padStart(2, '0'); return Math.floor(s / 3600) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60); };
    /** `actions(entry)` → { points, max, open } vai null; `name(stopId)` ir pieturas nosaukums; `moment(ms)` datums un laiks. */
    function table(course, ranked, { t, name, moment, names = true, same = () => true, group = () => '', approved = () => null, actions = () => null }) {
        const head = [t('Vieta', 'Place'), t('Dalībnieks', 'Participant'), 'ID', t('Grupa', 'Group'), t('Komanda', 'Team'), t('Starts', 'Start'), t('Finišs', 'Finish'), t('Kopējais laiks', 'Gross time'), t('Neitrālais laiks', 'Neutral time'), t('Neto laiks', 'Net time'), 'KP', t('KP kopā', 'Controls in total'), t('Punkti par KP', 'Control points'), t('Sodi', 'Penalties'), t('Rezultāts', 'Result'),
            t('Praktiskie uzdevumi', 'Practical tasks'), t('Praktiskie uzdevumi, maksimums', 'Practical tasks, maximum'), t('Iznākums', 'Outcome'), t('Jāpārbauda', 'To be checked'), t('Laiks pārbaudīts ar serveri', 'Time checked with the server'), t('Apstiprināts', 'Approved'), t('Secība', 'Order')];
        const stops = course.stops.slice(1);
        return [[...head, ...stops.flatMap(s => [name(s.stopId) + ' · ' + t('no starta', 'from the start'), name(s.stopId) + ' · ' + t('posms', 'leg')])], ...ranked.map(x => {
            const { r, s } = x, list = splits(x.course || course, r.result, s), fits = same(x), a = actions(x), ok = approved(x), yes = v => v ? t('jā', 'yes') : t('nē', 'no');
            return [x.place ?? '–', names ? r.result.name || r.result.pid : r.result.pid, r.result.pid, group(x), names ? r.result.members.join(', ') : '', moment(r.result.started), moment(r.result.started + r.result.finishSec * 1000), clockTime(s.grossSec), clockTime(s.neutralSec), clockTime(s.elapsedSec), s.visited, s.controls, s.raw, s.penalty, s.total,
                a ? a.points : '', a ? a.max : '', t(...model.STATUS[s.status]), yes(s.suspicious > 0 || r.other.length > 0), yes(s.time.checked && !s.time.shifted && !s.time.back), ok === null ? '' : yes(ok), fits ? list.map(v => name(v.stopId)).join(' > ') : '', ...stops.flatMap(stop => { const v = fits && list.find(y => y.stopId === stop.stopId); return v ? [clockTime(v.net), clockTime(v.leg - v.neutral)] : ['', '']; })];
        })];
    }
    return { splits, legs, rank, csv, table, clockTime };
})(typeof routeGoModel !== 'undefined' ? routeGoModel : require('./model.js'));
if (typeof module !== 'undefined') module.exports = routeGoAnalysis;
