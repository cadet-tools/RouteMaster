// Pārsūtīšana (6.6): viena vieta visiem veidiem, kā dati pārvietojas starp ierīcēm un nodarbību vadītājiem.
let mvSel = new Set();
const MV_OPTS = [
    ['mvDev', 'data', uiText('Uz savu citu ierīci'), uiText('Viss uzdevums ar atslēgām un visiem darbiem. Dators ⇄ telefons, abos virzienos.')],
    ['mvRes', 'results', uiText('Rezultātus citam nodarbību vadītājam'), uiText('Tikai izvēlēto personu darbi — piemēram, tie, kas izvēlējās kolēģi.')],
    ['mvCard', 'share', uiText('Kartīti kolēģim'), uiText('Šifrēta ar paroli: tikai kartīte vai kopīga nodarbība.')],
    ['mvGet', 'scan', uiText('Saņemt'), uiText('No savas ierīces vai kolēģa: QR + 6 ciparu kods, fails vai saite ar paroli.')]
];
function movePage() {
    if (relay.on && relay.kind === 'hand' && handOut) return relayView() + `<div class="row mt" style="justify-content:center">${btn(uiText('Lejupielādēt failu'), 'handFile', '', 'sm')}</div>`;
    const tiles = `<div class="mv-tiles">${MV_OPTS.map(([id, ic, t, d]) => `<button type="button" class="mv-tile" data-a="mvGo" data-v="${id}">${icon(ic)}<b>${t}</b><span>${d}</span></button>`).join('')}</div>`;
    return header(uiText('Pārsūtīšana'), uiText`Atvērtais uzdevums: „${E(title)}”`) + tiles + givenCard() + devCard() + resCard() + shareCards() + getCard() + shareOpenCard() +
        uiText`<p class="note">Telefonā saņemti darbi uzdevumam, kura telefonā nav, gaida sadaļā „Saņemt darbus” → „Pārsūtīt uz datoru” (šifrēti; tos atver tikai dators ar uzdevumu).</p>`;
}
function devCard() {
    const n = subs.length;
    return uiText`<section class="card" id="mvDev"><h2>${icon('data')}Uz savu citu ierīci</h2><p class="muted">Pārnes „${E(title)}” ar atslēgām, pareizajām atbildēm un <b>visiem ${n} saņemtajiem darbiem</b>. Der abos virzienos: no datora uz telefonu (lai saņemtu un atbloķētu ar telefonu) un no telefona uz datoru (lai telefonā noskenētie darbi nonāktu datorā). Esošie dati netiek dzēsti — darbi tiek apvienoti.</p>` +
        uiText`<div class="row mt">${btn(icon('qr') + uiText('Rādīt QR un kodu'), 'handStart', '', 'primary')}${btn(uiText('Lejupielādēt failu'), 'handFile', '', '')}</div><p class="hint">Otrā ierīcē: „Pārsūtīšana” → „Saņemt” → „Skenēt QR”, pēc tam ieraksti 6 ciparu kodu. Nerādi šo ekrānu izglītojamajiem — tajā ir pareizās atbildes.</p></section>`;
}
function resCard() {
    if (!subs.length) return uiText`<section class="card" id="mvRes"><h2>${icon('results')}Rezultātus citam nodarbību vadītājam</h2><p class="muted">Šim uzdevumam vēl nav saņemtu darbu.</p></section>`;
    const ids = new Set(subs.map(s => s.id)); mvSel = new Set([...mvSel].filter(x => ids.has(x)));
    const groups = [...new Set(subs.map(subIns))].sort((a, b) => a.localeCompare(b, 'lv'));
    const quick = groups.map(g => { const c = subs.filter(s => subIns(s) === g).length; return btn(`${E(g)} (${c})`, 'mvSelIns', g, 'sm'); }).join('');
    const list = [...subs].sort((a, b) => subIns(a).localeCompare(subIns(b), 'lv') || (a.name || '').localeCompare(b.name || '', 'lv')).map(s => {
        const a = assess(s), other = isOtherIns(s);
        return uiText`<label class="check mv-row"><input type="checkbox" data-mv="${E(s.id)}" ${mvSel.has(s.id) ? 'checked' : ''}><span><b>${E(s.name || '—')}</b> <span class="muted small">${[s.group, s.school].filter(Boolean).map(E).join(' · ')}</span><br><span class="small ${other ? 'warn-t' : 'muted'}">Izvēlējās: ${E(s.ins || '—')}${other ? uiText(' — cits nodarbību vadītājs') : ''}</span></span><span class="mv-pct">${a.pct}%</span></label>`;
    }).join('');
    return uiText`<section class="card" id="mvRes"><h2>${icon('results')}Rezultātus citam nodarbību vadītājam</h2><p class="muted">Atzīmē personas. Kolēģis saņem tikai to darbus ar rezultātiem — bez atslēgām, tāpēc viņš nevar saņemt citus darbus vai atbloķēt.</p>` +
        uiText`<p class="mt"><b>Atzīmēt pēc izvēlētā nodarbību vadītāja:</b></p><div class="row mt-s">${quick}${btn(uiText('Notīrīt'), 'mvSelNone', '', 'sm ghost')}</div>` +
        uiText`<div class="mv-list mt">${list}</div><div class="row mt"><span class="chip" id="mvCount">Atzīmēti: ${mvSel.size}</span><span class="spacer"></span>${btn(icon('qr') + uiText('Rādīt QR un kodu'), 'mvStart', '', 'primary')}${btn(uiText('Lejupielādēt failu'), 'mvFile', '', '')}</div>` +
        uiText`<p class="hint">Kolēģa ierīcē: „Pārsūtīšana” → „Saņemt” → „Skenēt QR” vai „Ielādēt failu”, tad 6 ciparu kods. Nodotie darbi pie tevis paliek, līdz tu tos izdzēs.</p></section>`;
}
// Pēc rezultātu nodošanas: piedāvā izdzēst nodotos darbus šajā ierīcē.
function givenCard() {
    if (!handOut || handOut.kind !== 'results' || relay.on) return '';
    const n = subs.filter(s => handOut.ids.includes(s.id)).length; if (!n) return '';
    return uiText`<section class="card other-card"><h2>Rezultāti nodoti?</h2><p class="muted">Kad kolēģis apstiprina, ka saņēma ${handOut.count} darbus, vari tos dzēst šeit, lai tie nejauktos ar taviem.</p><div class="row mt">${confirmBtn(uiText`Dzēst nodotos ${n} darbus šeit`, 'mvDelGiven', '', uiText('Jā, kolēģis tos saņēma'))}${btn(uiText('Paturēt'), 'mvKeep', '', 'ghost')}</div></section>`;
}
function getCard() {
    const got = handIn.parts.filter(Boolean).length, ready = handIn.n && got === handIn.n;
    const body = ready ? uiText`<div class="hand-open mt"><label for="handPin">6 ciparu kods no otras ierīces ekrāna</label><div class="row"><input id="handPin" class="mono" inputmode="numeric" maxlength="7" autocomplete="one-time-code" placeholder="000 000" style="max-width:180px;font-size:22px;letter-spacing:3px">${btn(uiText('Atvērt'), 'handOpen', '', 'primary')}${btn(uiText('Atcelt'), 'handReset', '', 'ghost')}</div></div>`
        : `<div class="row mt">${btn(icon('scan') + uiText('Skenēt QR'), 'handScan', '', 'primary')}${fileDrop('handFileIn', '.json,application/json', uiText('Ielādēt failu'), 'handLoad')}</div><p class="hint">${handIn.n ? uiText`Saņemtas ${got} no ${handIn.n} daļām — skenē vēlreiz.` : uiText('Der gan visa uzdevuma pārnesei, gan kolēģa nodotajiem rezultātiem. Esošie dati netiek dzēsti.')}</p>`;
    return uiText`<section class="card" id="mvGet"><h2>${icon('scan')}Saņemt no savas ierīces vai kolēģa</h2><p class="muted">QR + kods vai fails no „Uz savu citu ierīci” vai „Rezultātus citam nodarbību vadītājam”.</p>${body}</section>`;
}
const isOtherIns = s => !!(s.otherIns || wrongInstructor(s.ins));
