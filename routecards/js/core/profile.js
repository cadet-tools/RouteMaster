// Nodarbību vadītāja profils (6.5): vārds šajā ierīcē, iestatījumi un kartītes koplietošana ar citu nodarbību vadītāju.
// Profils glabājas darba vidē (routecheck:v4:workspace → profile) un pāriet uz citu ierīci ar „Pārsūtīšana” vai Google sinhronizāciju.
// profile.mt — vārda maiņas laiks; sinhronizācijā uzvar jaunākā maiņa.
let profileSuggest = '';
const profile = () => {
    const p = workspace.profile ||= { name: '', check: true, sound: true };
    const shared = routeSuite.read('master-profile');
    if (typeof shared === 'string') p.name = shared;
    for (const key of ['check','sound']) {
        const value = routeSuite.read('instructor-' + key);
        if (typeof value === 'boolean') p[key] = value;
    }
    return p;
};
const profileName = () => String(profile().name || '').trim();
function setProfileName(n) { const p = profile(); p.name = String(n || '').slice(0, 60); p.mt = Date.now(); routeSuite.write('master-profile', p.name); }
function initials(n) { return (String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(w => [...w.replace(/[^\p{L}]/gu, '')][0] || '').join('') || '').toLocaleUpperCase('lv'); }
// Vārdu salīdzināšana bez garumzīmēm, punktiem un reģistra. „A. Kalns” atbilst „Andris Kalns” (sakrīt uzvārds un vārda sākumburts).
const foldName = t => [...String(t || '')].map(c => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase() || c).join('').replace(/[.,]/g, ' ').split(/\s+/).filter(Boolean);
function sameInstructor(a, b) {
    const x = foldName(a), y = foldName(b); if (!x.length || !y.length) return false;
    if (x.join(' ') === y.join(' ')) return true;
    const [xs, ys] = [x.at(-1), y.at(-1)], [xf, yf] = [x[0], y[0]];
    if (x.length > 1 && y.length > 1 && xs === ys && (xf.length === 1 || yf.length === 1) && xf[0] === yf[0]) return true;
    // Tikai viens vārds (piem., „Kalns”): sakrīt ar uzvārdu vai vārdu.
    if ((x.length === 1 && y.includes(x[0])) || (y.length === 1 && x.includes(y[0]))) return true;
    // Uzvārds pirmais: „Kalns A.” / „Kalns Andris”.
    if (x.length > 1 && y.length > 1 && x[0] === y.at(-1) && y[0] === x.at(-1)) return true;
    return false;
}
// Vai darbs jāpārbauda: profila vārds ir, pārbaude ieslēgta, izglītojamais izvēlējies kādu citu.
const wrongInstructor = ins => !!(profile().check !== false && profileName() && String(ins || '').trim() && !sameInstructor(ins, profileName()));

// Darbi, kas izvēlējušies citu nodarbību vadītāju un gaida lēmumu (ielīmēti vai no faila).
let otherQueue = [];
function queueOther(value, s) { const t = String(value).match(/submit=([A-Za-z0-9_-]+)/)?.[1] || String(value); if (!otherQueue.some(x => x.t === t)) otherQueue.push({ t, name: String(s.name || '—'), ins: String(s.ins || ''), task: workspace.activeId }); }
async function decideOther(t, accept) {
    const i = otherQueue.findIndex(x => x.t === t); if (i < 0) return; const x = otherQueue[i]; otherQueue.splice(i, 1);
    if (!accept) { logDiagnostic('submission', 'other_declined'); notice = uiText`${x.name} darbs nav pieņemts — lai izglītojamais to parāda nodarbību vadītājam „${x.ins}”.`; return; }
    await importSubmission('submit=' + t, { quiet: true, acceptOther: true }); notice = uiText`${x.name} darbs pieņemts ar atzīmi „cits nodarbību vadītājs”.`;
}

// ---------- Koplietošana ar citu nodarbību vadītāju ----------
// mode 'card' — tikai kartīte (atbildes un vērtēšana); saņēmējs to publicē pats ar savu QR un rezultātiem.
// mode 'session' — kopīga nodarbība: tas pats uzdevums ar atslēgām (tas pats izglītojamo QR), bez saņemtajiem darbiem.
// Šifrēts ar paroli (PBKDF2 + AES-GCM); bez paroles saturu nevar atvērt arī rīkā.
const SHARE_MIN = 6;
async function makeShare(mode, password) {
    password = String(password || ''); if (password.length < SHARE_MIN) throw Error(`Parolei jābūt vismaz ${SHARE_MIN} rakstzīmēm.`);
    captureActive(); const r = activeRecord(); if (!r) throw Error('Nav atvērta uzdevuma.');
    if (mode === 'session' && (!r.keys || !r.published)) throw Error('Kopīgai nodarbībai kartīte vispirms jāpublicē (Uzdevuma QR).');
    const rec = mode === 'session' ? { ...cp(r), subs: [], incidents: [], permissions: [] } : { title: r.title, refs: cp(r.refs), cfg: cp(r.cfg), given: cp(r.given), graded: cp(r.graded) };
    const sealed = await sealWithPin({ format: 'routecheck-share', v: 1, mode, from: profileName(), made: Date.now(), record: rec }, password);
    logCardDiagnostic('share', mode === 'session' ? 'session_created' : 'card_created', r, {
        ref: await diagnosticRef(sealed),
        keys: mode === 'session' ? diagnosticKeyState({ enc: encPrivate, sign: signPrivate }) : 'none'
    });
    return { sealed, link: link('share', sealed), title: r.title };
}
function shareFile(s) { return JSON.stringify({ format: 'routecheck-share-file', v: 1, share: s.sealed }); }
// Atrod koplietošanas datus tekstā: saitē (#share=), failā vai tīrā tekstā.
function shareToken(text) {
    const s = String(text || '').trim(); if (!s) throw Error('Ielīmē saiti vai izvēlies failu.');
    try { const x = JSON.parse(s); if (x?.format === 'routecheck-share-file' && x.share) return String(x.share); } catch { }
    if (s.includes('share=')) return extract(s, 'share');
    if (/^[A-Za-z0-9_-]{60,}$/.test(s)) return s;
    throw Error('Tā nav koplietota RouteCheck kartīte.');
}
async function openShare(token, password, { directLink = false } = {}) {
    let x;
    const ref = await diagnosticRef(token);
    try { x = await openWithPin(token, String(password || '')); }
    catch (e) {
        logDiagnostic('share', 'open_error', { ref });
        throw Error(/bojāti/.test(e.message) ? 'Koplietošanas dati ir bojāti.' : 'Nepareiza parole.');
    }
    if (x?.format !== 'routecheck-share' || !x.record || !Array.isArray(x.record.refs)) {
        logDiagnostic('share', 'open_error', { ref });
        throw Error('Tā nav koplietota RouteCheck kartīte.');
    }
    if (x.mode === 'session' && typeof x.record.id !== 'string') throw Error('Bojāti kopīgās nodarbības dati.');
    if (directLink) await loadWorkspace();
    if (x.mode === 'session') {
        const res = await mergeTasks({ [x.record.id]: x.record }); await activate(x.record.id);
        logCardDiagnostic('share', res.merged ? 'session_merged' : 'session_opened', activeRecord(), {
            ref, keys: diagnosticKeyState({ enc: encPrivate, sign: signPrivate })
        });
        if (res.merged && x.record.published?.start &&
            (publicTask?.start !== x.record.published.start || publicTask?.end !== x.record.published.end)) {
            logCardDiagnostic('share', 'session_timing_unchanged', activeRecord(), { ref });
        }
        return uiText`Kopīga nodarbība „${x.record.title}” atvērta${x.from ? ' (no ' + x.from + ')' : ''}${res.merged ? uiText(' un apvienota ar esošo') : ''}. Izglītojamie izmanto to pašu QR; darbus saņem katrs nodarbību vadītājs pats.`;
    }
    const r = newRecord();
    Object.assign(r, { title: availableCardTitle(x.record.title || uiText('Kartīte')), refs: cp(x.record.refs), cfg: { ...defaultCfg(), ...cp(x.record.cfg || {}) }, given: { ...defaultGiven(), ...(x.record.given || {}) }, graded: { ...defaultGraded(), ...(x.record.graded || {}) } });
    workspace.tasks[r.id] = r; await activate(r.id);
    logCardDiagnostic('share', 'card_opened', r, { ref, keys: 'none' });
    return uiText`Kartīte „${r.title}” pievienota${x.from ? ' (no ' + x.from + ')' : ''}. Pārbaudi to un publicē ar savu QR.`;
}
