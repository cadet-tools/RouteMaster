// Līdzību pārbaude (6.20). Nodarbību vadītāja rezultātos salīdzina darbus pa pāriem:
// vienādas nepareizās atbildes, līdzīga neparasta aizpildīšanas secība, līdzīga rīka pogu secība,
// un katrā darbā meklē „pārrakstīšanas” paraugu. Līdzība nav pierādījums — lēmumu pieņem nodarbību vadītājs.
const SIM_MIN_SHARED_WRONG = 2, SIM_MIN_ORDER = 4, SIM_BUTTONS = 0.9, SIM_MIN_BUTTONS = 8;
// Pēc kārtas vienādas pogas saskaita kā vienu (pārvietošanās pogas nepieraksta vispār).
const simButtons = s => actButtons(s).filter(x => !ACT_SKIP.has(x.name)).filter((x, i, a) => x.name !== a[i - 1]?.name);
const simNorm = v => String(v ?? '').trim().toLocaleLowerCase('lv').replace(',', '.').replace(/\s+/g, ' ');
// Neparastas pārejas: nākamais lauks nav ne nākamais tajā pašā posmā, ne tas pats lauks nākamajā posmā.
function simOrder(s) {
    const n = s.answers?.length || 1;
    const fi = k => fields.findIndex(([f]) => f === k);
    const seq = actFields(s).sort((a, b) => a.first - b.first || a.leg - b.leg || fi(a.k) - fi(b.k));
    const odd = new Map();
    for (let i = 1; i < seq.length; i++) {
        const from = seq[i - 1], to = seq[i];
        const l0 = from.leg, f0 = fi(from.k), l1 = to.leg, f1 = fi(to.k);
        // Dabiska ir virzība uz priekšu pa rindām (posms pēc posma) vai pa kolonnām (lauks pēc lauka), arī izlaižot tukšus laukus.
        const F = fields.length, dRow = (l1 * F + f1) - (l0 * F + f0);
        const natural = (dRow > 0 && dRow <= F) || (f1 === f0 && l1 === l0 + 1) || (f1 > f0 && l1 <= 1 && l0 >= n - 2);
        if (!natural) odd.set(`${l0}.${f0}>${l1}.${f1}`, { from, to });
    }
    return { n: seq.length, odd };
}
// Garākā kopīgā apakšvirkne attiecībā pret garāko secību (0–1).
function simLcs(a, b, trace = false) {
    if (!a.length || !b.length) return trace ? [] : 0;
    let prev = new Array(b.length + 1).fill(0);
    const history = trace ? [prev] : null;
    for (let i = 1; i <= a.length; i++) {
        const cur = [0];
        for (let j = 1; j <= b.length; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
        prev = cur;
        history?.push(cur);
    }
    if (!trace) return prev[b.length] / Math.max(a.length, b.length);
    const matches = [];
    let i = a.length, j = b.length;
    while (i > 0 && j > 0) {
        if (a[i - 1] === b[j - 1]) matches.push([--i, --j]);
        else if (history[i - 1][j] >= history[i][j - 1]) i--;
        else j--;
    }
    return matches.reverse();
}
// „Pārrakstīšana”: pēc ilgas pauzes daudz lauku pēc kārtas ātri (≤ 15 s katrs) un bez neviena dzēšanas labojuma.
function simCopyRun(s) {
    const list = actFields(s).sort((a, b) => a.first - b.first);
    let best = null;
    for (let i = 0; i < list.length;) {
        let j = i;
        while (j + 1 < list.length && list[j + 1].first - list[j].first <= 15 && list[j + 1].dels === 0) j++;
        const len = j - i + 1, pause = i ? list[i].first - list[i - 1].first : list[i].first;
        if (len >= 6 && pause >= 60 && list[i].dels === 0 && (!best || len > best.len)) best = { len, secs: list[j].first - list[i].first, pause, at: list[i].first, fields: list.slice(i, j + 1) };
        i = j + 1;
    }
    return best;
}
function similarityReport(list = subs) {
    const rows = list.map(s => assess(s).rows), orders = list.map(simOrder), buttons = list.map(s => simButtons(s).map(x => x.name));
    const pairs = [];
    for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
        const wrong = [];
        rows[a].forEach((row, i) => fields.forEach(([k]) => {
            const x = row[k], y = rows[b][i]?.[k];
            if (x?.s === 'bad' && y?.s === 'bad' && simNorm(x.v) && simNorm(x.v) === simNorm(y.v)) wrong.push({ leg: i, k, a: x.v, b: y.v, correct: x.p });
        }));
        const transitions = [...orders[a].odd.keys()].filter(x => orders[b].odd.has(x));
        const shared = transitions.length;
        const orderHit = shared >= SIM_MIN_ORDER && shared / Math.max(1, Math.min(orders[a].odd.size, orders[b].odd.size)) >= 0.5;
        const btn = Math.min(buttons[a].length, buttons[b].length) >= SIM_MIN_BUTTONS ? simLcs(buttons[a], buttons[b]) : 0;
        // Pogu secība viena pati ir vājš signāls (daudzi spiež tās pašas pogas), tāpēc to rāda tikai līdz ar citu sakritību.
        const strong = (wrong.length >= SIM_MIN_SHARED_WRONG ? 1 : 0) + (orderHit ? 1 : 0);
        if (strong) pairs.push({ a, b, wrong, shared, transitions, orderHit, btn, signals: strong + (btn >= SIM_BUTTONS ? 1 : 0) });
    }
    pairs.sort((x, y) => y.signals - x.signals || y.wrong.length - x.wrong.length);
    const copy = list.map((s, i) => ({ i, run: simCopyRun(s) })).filter(x => x.run);
    const flagged = new Set([...pairs.flatMap(p => [p.a, p.b]), ...copy.map(x => x.i)]);
    return { pairs, copy, flagged, withLog: list.filter(s => s.act).length };
}
