// Darbību žurnāls (6.20). Izglītojamā ierīcē pieraksta, kādā secībā un cik ilgi aizpildīti lauki
// un kuras rīka pogas spiestas. Ievadītās vērtības netiek pierakstītas — tikai laiki, skaiti un pogu nosaukumi.
// Iesniegumā: act = { v: 1, f: 'lauku bloki', n: ['pogu nosaukumi'], b: 'pogu secība' } (sk. docs/ARCHITECTURE.md).
const ACT_MAX_BUTTONS = 160, ACT_GAP_MS = 10000;
let activity = { f: {}, b: [] };
const actNow = () => startedAt ? Math.max(0, Math.round((Date.now() - startedAt) / 1000)) : 0;
// Žurnāls tikai īstā darbā (nevis pamācībā, priekšskatījumā vai pēc iesniegšanas).
const actOn = () => standalone && !previewMode && page === 'student' && tutorialDone && subview !== 'sent';
function actReset() { activity = { f: {}, b: [] }; }
function actAdopt(x) {
    actReset();
    if (!x || typeof x !== 'object') return;
    if (x.f && typeof x.f === 'object') for (const [k, r] of Object.entries(x.f)) if (/^\d+\.\d+$/.test(k) && Array.isArray(r) && r.length === 6 && r.every(Number.isFinite)) activity.f[k] = r.slice();
    if (Array.isArray(x.b)) activity.b = x.b.filter(e => Array.isArray(e) && Number.isFinite(e[0]) && typeof e[1] === 'string').slice(-ACT_MAX_BUTTONS);
}
// Lauka izmaiņa: [pirmā ievade s, pēdējā ievade s, izmaiņas, dzēšanas, aktīvais laiks ms, pēdējās izmaiņas ms].
function actField(leg, field, previous, next) {
    if (!actOn() || String(previous ?? '') === String(next ?? '')) return;
    const j = fields.findIndex(([k]) => k === field);
    if (j < 0) return;
    const key = leg + '.' + j, t = actNow(), ms = Date.now();
    const r = activity.f[key] || (activity.f[key] = [t, t, 0, 0, 0, 0]);
    if (r[5] && ms - r[5] < ACT_GAP_MS) r[4] += ms - r[5];
    r[1] = t; r[2]++; r[5] = ms;
    if (String(next ?? '').length < String(previous ?? '').length) r[3]++;
}
const ACT_SKIP = new Set(['next', 'prev', 'step', 'col', 'colStep', 'courseScroll']);
function actButton(name) {
    if (!actOn() || typeof name !== 'string' || !name || ACT_SKIP.has(name)) return;
    activity.b.push([actNow(), name.slice(0, 24)]);
    if (activity.b.length > ACT_MAX_BUTTONS) activity.b.splice(0, activity.b.length - ACT_MAX_BUTTONS);
}
// Kompakts iesnieguma formāts (lai iesnieguma QR paliek viegli skenējams): katram laukam 4 zīmes base36 —
// pirmā ievade (2 zīmes, 5 s vienībās), izmaiņas un dzēšanas (pa 1 zīmei, līdz 35). Neaizpildīts lauks — „----”.
// Pārvietošanās pogas (nākamais/iepriekšējais posms) nepieraksta — tās spiež visi. Pogas: nosaukumu saraksts n un secība b („indekss.laiks5s”, laiks no iepriekšējās).
const ACT_UNIT = 5, ACT_SLOT = 4;
const actDigits = (v, w) => Math.max(0, Math.min(36 ** w - 1, Math.round(v))).toString(36).padStart(w, '0');
function actPack(n = answers.length) {
    let f = '';
    for (let i = 0; i < n; i++) for (let j = 0; j < fields.length; j++) {
        const r = activity.f[i + '.' + j];
        f += r ? actDigits(r[0] / ACT_UNIT, 2) + actDigits(r[2], 1) + actDigits(r[3], 1) : '-'.repeat(ACT_SLOT);
    }
    const list = activity.b.slice(-80), names = [...new Set(list.map(e => e[1]))];
    let prev = 0;
    const b = list.map(([t, name]) => { const d = Math.max(0, Math.round((t - prev) / ACT_UNIT)); prev += d * ACT_UNIT; return names.indexOf(name).toString(36) + (d ? '.' + d.toString(36) : ''); }).join(',');
    return { v: 1, f: f.replace(/-+$/, ''), ...(names.length ? { n: names, b } : {}) };
}
// Nodarbību vadītāja pusē: pārbauda un atšifrē.
function cleanAct(a) {
    if (!a || a.v !== 1 || typeof a.f !== 'string' || a.f.length > 6000 || !/^[0-9a-z-]*$/.test(a.f)) return null;
    const out = { v: 1, f: a.f };
    if (Array.isArray(a.n) && a.n.length <= 60 && a.n.every(x => typeof x === 'string' && /^[A-Za-z0-9:=._-]{1,24}$/.test(x)) &&
        typeof a.b === 'string' && a.b.length <= 4000 && /^[0-9a-z.,]*$/.test(a.b)) { out.n = a.n.slice(); out.b = a.b; }
    return out;
}
function actFields(s) {
    const a = s?.act; if (!a?.f) return [];
    const out = [];
    for (let p = 0, idx = 0; p < a.f.length; p += ACT_SLOT, idx++) {
        const x = a.f.slice(p, p + ACT_SLOT);
        if (x.length < ACT_SLOT || x[0] === '-') continue;
        const first = parseInt(x.slice(0, 2), 36) * ACT_UNIT;
        out.push({ leg: Math.floor(idx / fields.length), k: fields[idx % fields.length][0], first, edits: parseInt(x[2], 36), dels: parseInt(x[3], 36) });
    }
    return out;
}
function actButtons(s) {
    const a = s?.act; if (!a?.b || !a.n) return [];
    let t = 0;
    return a.b.split(',').filter(Boolean).map(x => { const [i, d] = x.split('.'); t += (parseInt(d || '0', 36) || 0) * ACT_UNIT; return { t, name: a.n[parseInt(i, 36)] || '?' }; });
}
