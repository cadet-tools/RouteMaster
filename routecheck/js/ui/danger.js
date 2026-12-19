// Bīstama dzēšana (6.17): logs ekrāna vidū ar paskaidrojumu, slīdni un nejauši ģenerētu 5 simbolu kodu.
// Lieto lielajām dzēšanām — grupai, kartītei un visiem ierīces datiem. Aktīvu grupu dzēst nevar.
let dangerReq = null;
const DANGER_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function dangerCode() {
    const a = new Uint32Array(5);
    try { crypto.getRandomValues(a); } catch { for (let i = 0; i < 5; i++) a[i] = Math.floor(Math.random() * 1e9); }
    return Array.from(a, n => DANGER_CHARS[n % DANGER_CHARS.length]).join('');
}
// Ko tieši dzēš: virsraksts, saraksts ar sekām un darbība, ko izpildīt pēc apstiprināšanas.
function dangerFor(v) {
    if (v === '__all__') {
        const tasks = Object.values(workspace.tasks), n = tasks.reduce((a, r) => a + (r.id === workspace.activeId ? subs.length : r.subs?.length || 0), 0);
        if (tasks.some(groupActive)) throw Error(uiText('Šajā darba vidē ir aktīvas grupas. Vispirms tās beidz ar „Beigt nodarbību”.'));
        return { action: 'wipe', v: 'all', title: uiText('Notīrīt pašreizējo darba vidi šajā pārlūkā?'),
            items: [uiText`Visas kartītes un grupas: ${tasks.length}`, uiText`Visi saņemtie darbi: ${n}`, uiText('Visas atslēgas — saņemtos iesniegumus vairs nevarēs atšifrēt')] };
    }
    const r = workspace.tasks[v]; if (!r) throw Error(uiText('Uzdevums nav atrasts.'));
    const on = r.id === workspace.activeId, nSubs = on ? subs.length : r.subs?.length || 0, nInc = on ? incidents.length : r.incidents?.length || 0;
    if (hasRetakes(r)) throw Error(uiText('Vispirms dzēs grupas pārkārtojumus.'));
    if (groupActive(r)) throw Error(uiText`Grupa „${r.group || r.title}” ir aktīva — to nevar dzēst. Vispirms spied „Beigt nodarbību”.`);
    if (r.cardTemplate) {
        const list = groupSessions(r.id);
        if (list.some(groupActive)) throw Error(uiText('Kartītei ir aktīvas grupas. Vispirms tās beidz ar „Beigt nodarbību”.'));
        if (list.length) throw Error(uiText('Vispirms dzēs kartītes nodarbības.'));
        return { action: 'delTask', v, title: uiText`Dzēst kartīti „${r.title}”?`, items: [uiText('Kartīte ar pareizajām atbildēm, pielaidēm un iestatījumiem')] };
    }
    return { action: 'delTask', v, title: r.cardId ? uiText`Dzēst grupu „${r.group || uiText('bez nosaukuma')}”?` : uiText`Dzēst uzdevumu „${r.title}”?`,
        items: [uiText`Saņemtie darbi: ${nSubs}`, uiText`Pārkāpumi: ${nInc}`, uiText('Atslēga — šīs grupas iesniegumus vairs nevarēs saņemt vai atšifrēt')] };
}
function dangerHtml() {
    const d = dangerReq, typed = ($('dangerCode')?.dataset.code === d.code && $('dangerCode')?.value) || '', ok = d.slid && typed.trim().toUpperCase() === d.code;
    return uiText`<form method="dialog" class="danger-box" data-danger-form><div class="danger-ico" aria-hidden="true">!</div><h2 id="dangerTitle">${E(d.title)}</h2>
        <p class="muted">Tiks neatgriezeniski dzēsts:</p><ul class="danger-list">${d.items.map(x => `<li>${E(x)}</li>`).join('')}</ul>
        <p class="hint">Atjaunot varēs tikai no rezerves kopijas. ${btn(uiText('Lejupielādēt kopiju'), 'backup', '', 'sm')}</p>
        <div class="danger-step ${d.slid ? 'done' : ''}"><b>1.</b> <span>Pavelc slīdni, lai apstiprinātu.</span></div>
        ${d.slid ? uiText('<p class="danger-ok">✓ Apstiprināts</p>') : slideConfirm(uiText('Velc līdz galam'), 'dangerSlid')}
        <div class="danger-step ${d.slid ? '' : 'off'}"><b>2.</b> <span>Ieraksti kodu</span> <code class="danger-code" aria-label="${E(d.code.split('').join(' '))}">${d.code}</code></div>
        <input id="dangerCode" data-code="${d.code}" class="danger-input" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text" value="${E(typed)}" aria-label="${E(uiText('Apstiprinājuma kods'))}" ${d.slid ? '' : 'disabled'}>
        <div class="danger-actions">${btn(uiText('Atcelt'), 'dangerCancel', '', 'ghost')}<button type="button" class="danger" data-a="dangerGo" ${ok ? '' : 'disabled'}>${uiText('Dzēst neatgriezeniski')}</button></div></form>`;
}
function dangerPaint(focusCode = false) {
    let dlg = $('dangerDialog');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'dangerDialog'; dlg.className = 'danger-dialog no-print'; dlg.setAttribute('aria-labelledby', 'dangerTitle'); document.body.appendChild(dlg); dlg.addEventListener('close', () => { dangerReq = null; }); }
    dlg.innerHTML = dangerHtml();
    if (!dlg.open) { try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); } }
    if (focusCode) setTimeout(() => $('dangerCode')?.focus(), 40);
}
function openDanger(v) { dangerReq = { ...dangerFor(v), code: dangerCode(), slid: false }; dangerPaint(); }
function closeDanger() { const dlg = $('dangerDialog'); dangerReq = null; try { dlg?.close(); } catch { dlg?.removeAttribute('open'); } }
function dangerReady() { return !!dangerReq && dangerReq.slid && String($('dangerCode')?.value || '').trim().toUpperCase() === dangerReq.code; }
if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('input', e => {
        if (e.target?.id !== 'dangerCode' || !dangerReq) return;
        const go = document.querySelector('#dangerDialog [data-a="dangerGo"]'); if (go) go.disabled = !dangerReady();
    });
    document.addEventListener('keydown', e => {
        if (e.target?.id === 'dangerCode' && e.key === 'Enter') { e.preventDefault(); if (dangerReady()) document.querySelector('#dangerDialog [data-a="dangerGo"]')?.click(); }
    });
}
