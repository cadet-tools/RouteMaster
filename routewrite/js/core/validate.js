// Izglītojamā ievades pārbaude: ko un cik daudz drīkst ievadīt katrā laukā.
const TEXT_MAX = { legend: 120, notes: 200, mark: 20 };
function cleanNumber(v, max) { let s = String(v).replace(/[^\d.,]/g, ''); const i = s.search(/[.,]/); if (i >= 0) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/[.,]/g, ''); return s.slice(0, max); }
// Ievadot atļauj tikai derīgas zīmes un garumu.
function sanitizeField(k, v, digits) {
    if (isCoordinateField(k)) { const s = String(v).replace(/[^\d_]/g, '').slice(0, digits ?? coordinateDigits(task().digits)); return /^_*$/.test(s) ? '' : s; }
    if (k === 'angle') return cleanNumber(v, 6);
    if (k === 'distance') return cleanNumber(v, 8);
    return String(v).slice(0, TEXT_MAX[k] || 200);
}
// Kļūdas teksts laukam vai '' — ja viss kārtībā. Nevērtējamie lauki var palikt tukši.
function fieldError(k, v, t = task()) {
    if (t.given[k]) return '';
    v = String(v ?? '').trim();
    if (!v) return t.graded[k] ? uiText('Aizpildi šo lauku') : '';
    if (isCoordinateField(k)) {
        const digits = coordinateDigits(t.digits);
        return validCoordinate(v, digits) ? '' : uiText`Vajag tieši ${digits} ciparus (tagad ${v.replace(/\D/g, '').length})`;
    }
    if (k === 'angle') return isNum(v, 360) ? '' : uiText('Ievadi grādus no 0 līdz 360, bez °');
    if (k === 'distance') return isNum(v, 100000) && Number(v.replace(',', '.')) > 0 ? '' : uiText('Ievadi metrus (skaitlis lielāks par 0), bez m');
    if (TEXT_MAX[k] && v.length > TEXT_MAX[k]) return uiText`Ne vairāk kā ${TEXT_MAX[k]} zīmes`;
    return '';
}
function legErrors(a, t = task()) { return fields.map(([k, l]) => [k, l, fieldError(k, a?.[k], t)]).filter(x => x[2]); }
function nameError() { const n = name.trim(); if (!n) return uiText('Ieraksti vārdu un uzvārdu'); if (n.length < 3 || !/\p{L}{2}/u.test(n)) return uiText('Ieraksti pilnu vārdu un uzvārdu'); return ''; }
function groupError() { return studentGroup.trim() ? '' : uiText('Ieraksti kursu vai grupu'); }
function insError() { return studentIns.trim() ? '' : (task().ins?.length && !insOther ? uiText('Izvēlies nodarbību vadītāju') : uiText('Ieraksti nodarbību vadītāja vārdu')); }
function schoolError() { return studentSchool.trim() ? '' : uiText('Ieraksti skolas nosaukumu'); }
// Izglītojamā datu pārbaude kopā.
function whoError() { return canSkipPractice ? '' : nameError() || groupError() || schoolError() || insError(); }
// Visas kartītes pārbaude pirms pārskata: atgriež kļūdu sarakstu [posms, lauks, teksts].
function cardErrors(t = task()) { const out = []; answers.forEach((a, i) => legErrors(a, t).forEach(([k, l, e]) => out.push([i, k, l, e]))); return out; }
// Lauki, no kuriem izglītojamais jau izgājis (kļūdas rāda tikai tiem, lai netraucētu rakstīšanas laikā).
let touched = new Set(), visited = new Set();
function showFieldError(k) {
    const msg = touched.has(step + ':' + k) || visited.has(step) ? fieldError(k, answers[step]?.[k]) : '';
    const el = $('err-' + k), inp = $('f-' + k);
    if (el && 'textContent' in el) el.textContent = msg;
    if (inp?.setAttribute) inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
}
