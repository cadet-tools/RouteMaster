// Iestatījumi (nodarbību vadītāja profils, izskats, skaņa) un kartītes koplietošana (6.5).
function avatar(cls = '') {
    const n = profileName(), pic = typeof cloudLinked === 'function' && cloudLinked() ? cloudPic(cloud.pic) : '';
    return `<span class="av ${cls} ${n || pic ? '' : 'empty'}" aria-hidden="true">${n ? E(initials(n)) : icon('user')}${pic ? `<img class="av-img" src="${E(pic)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : ''}</span>`;
}
function profileButtonContents() {
    return avatar() + `<span class="profile-workspace" aria-hidden="true">${workspaceAccount ? 'Google' : E(uiText('Lokāli'))}</span>`;
}
function profileButtonLabel() {
    return [profileName() || uiText('Iestatījumi'), workspaceAccount ? 'Google · ' + (cloud.email || workspaceAccount.email) : uiText('Vietējā darba vide')].join(' · ');
}
// Ja Google bildi neizdodas ielādēt, paliek iniciāļi.
if (typeof document !== 'undefined') document.addEventListener('error', e => { if (e.target?.classList?.contains('av-img')) e.target.remove(); }, true);
let shareOut = null, shareIn = '';
function workspaceEntryPage() {
    const recent = recentGoogleWorkspace();
    return uiText`<section class="card workspace-entry" aria-labelledby="workspaceLoginTitle">
        <h1 id="workspaceLoginTitle">Pieteikšanās RouteCheck</h1>
        <p class="muted mt-s">Pieslēdzies ar Google vai turpini vietējā darba vidē.</p>
        ${notice ? `<p class="notice ${noticeTone}" role="${noticeTone === 'bad' ? 'alert' : 'status'}">${E(uiMessage(notice))}</p>` : ''}
        <div class="workspace-entry-actions">
            ${CLOUD_ON ? btn(icon('cloud') + uiText('Pieslēgties ar Google'), 'accountGoogle', '', 'primary') : ''}
            ${btn(uiText('Turpināt lokāli'), 'accountLocal')}
            ${recent ? btn(uiText('Atvērt pēdējo Google darba vidi') + `<small>${E(recent.email)}</small>`, 'accountCached', '', 'ghost') : ''}
        </div>
        <label class="check workspace-entry-remember"><input id="rememberWorkspace" type="checkbox" ${workspaceSelection.remember ? 'checked' : ''}>Atcerēties manu izvēli</label>
        ${workspaceSelection.chosen ? btn(uiText('Atpakaļ'), 'accountBack', '', 'ghost') : ''}
    </section>`;
}

function workspaceAccountCard() {
    return uiText`<section class="card"><h2>Pašreizējā darba vide</h2>
        <p class="muted mt-s">${workspaceAccount ? 'Google · ' + E(cloud.email || workspaceAccount.email) : uiText('Vietējā darba vide')}</p>
        <div class="row mt-s">${btn(uiText('Izvēlēties darba vidi'), 'page', 'account', 'sm')}${btn(uiText('Iziet no darba vides'), 'accountExit', '', 'sm ghost')}</div>
    </section>`;
}
function prefsPage() {
    const p = profile(), tp = themePref(), sug = profileSuggest && !profileName();
    const linked = typeof cloudLinked === 'function' && cloudLinked(), gName = linked ? String(cloud.name || '') : '';
    return header(uiText('Iestatījumi'), linked ? uiText('Profils sinhronizējas ar tavu Google kontu; stils ir tikai šai ierīcei') : uiText('Profils pāriet uz citu ierīci ar „Pārsūtīšana” → „Uz savu citu ierīci”; stils ir tikai šai ierīcei'), btn(uiText('Darba vide'), 'page', 'workspace', 'ghost')) +
        uiText`<section class="card"><h2>Profils</h2>${sug ? uiText`<div class="notice warn mt-s">Uzdevums saņemts no ${E(profileSuggest)}. Ja šis ir tavs telefons — spied „Tas esmu es”. Ja šo ierīci lietos cits nodarbību vadītājs, ieraksti viņa vārdu.</div>` : ''}` +
        uiText`<div class="prof mt">${avatar('lg')}<div class="prof-f"><label for="profName">Vārds, uzvārds</label><input id="profName" value="${E(p.name || '')}" maxlength="60" autocomplete="name" autocapitalize="words" placeholder="piem., Andris Kalns"></div></div>` +
        (linked ? uiText`<p class="hint mt-s">Google konts: <b>${E(cloud.email || '')}</b></p>` + (gName && gName !== (p.name || '').trim() ? `<div class="row mt-s">${btn(uiText`Izmantot vārdu no Google: ${E(gName)}`, 'profGoogle', '', 'ghost')}</div>` : '') : '') +
        `${sug ? `<div class="row mt-s">${btn('Tas esmu es: ' + E(profileSuggest), 'profMe', '', 'primary')}</div>` : ''}` +
        uiText`<label class="check mt"><input type="checkbox" id="profCheck" ${p.check !== false ? 'checked' : ''}><span><b>Pārbaudīt izglītojamā izvēlēto nodarbību vadītāju</b><br><span class="muted small">Ja izglītojamais izvēlējies citu nodarbību vadītāju, darbs netiek saglabāts, kamēr tu neizlem — pieņemt vai atcelt. Salīdzina bez garumzīmēm; „A. Kalns” atbilst „Andris Kalns”.</span></span></label></section>` +
        uiText`<section class="card"><h2>Saskarnes valoda</h2>${languageOptions()}</section>` +
        uiText`<section class="card"><h2>Izskats</h2>${styleChooser()}</section><section class="card"><h2>Skaņa</h2>` +
        uiText`<label class="check"><input type="checkbox" id="profSound" ${p.sound !== false ? 'checked' : ''}><span><b>Skaņas signāls, skenējot darbus</b><br><span class="muted small">Izslēdzot telefons tikai vibrē (ja var).</span></span></label></section>` +
        `<section class="card">${insEditor('def')}</section>`;
}
// Koplietošanas kartes sadaļā „Dati un kopija”.
function shareCards() {
    if (shareOut && shareOut.taskId !== workspace.activeId) shareOut = null;
    const pub = !!(activeKeys && publicTask);
    const out = shareOut ? uiText`<div class="share-out mt"><p><b>Gatavs: „${E(shareOut.title)}”</b> — ${shareOut.mode === 'session' ? uiText('kopīga nodarbība') : uiText('tikai kartīte')}.</p><div class="row mt-s">${btn(uiText('Kopēt saiti'), 'shareCopy', '', 'primary')}${btn(uiText('Lejupielādēt failu'), 'shareFile', '', '')}${btn(uiText('Gatavs'), 'shareClear', '', 'ghost')}</div><p class="hint">Saiti vai failu sūti, piemēram, e-pastā vai WhatsApp. <b>Paroli pasaki atsevišķi</b> (mutiski vai citā kanālā) — bez tās kartīti neatvērs neviens, arī izglītojamais ar RouteCheck.</p></div>` :
        uiText`<fieldset class="mt"><legend>Ko nosūtīt</legend><label class="check"><input type="radio" name="shareMode" value="card" checked><span><b>Tikai kartīti</b><br><span class="muted small">Kolēģis saņems atbildes, vērtēšanas skalu, sliekšņus un punktus. Kopiju viņš publicēs ar savu QR.</span></span></label><label class="check mt-s"><input type="radio" name="shareMode" value="session" ${pub ? '' : 'disabled'}><span><b>Kopīgu nodarbību</b><br><span class="muted small">${pub ? uiText('Tas pats izglītojamo QR; katrs nodarbību vadītājs saņem savus darbus. Saņemtie darbi netiek nosūtīti.') : uiText('Pieejams pēc publicēšanas (Uzdevuma QR).')}</span></span></label></fieldset>` +
        uiText`<div class="mt"><label for="sharePw">Parole (vismaz ${SHARE_MIN} rakstzīmes)</label><input id="sharePw" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="piem., kompass-24"></div><div class="row mt">${btn(icon('share') + uiText('Izveidot'), 'shareMake', '', 'primary')}</div>`;
    return uiText`<section class="card" id="mvCard"><h2>${icon('share')}Kartīti kolēģim (ar paroli)</h2><p class="muted">Kartīte „${E(title)}” un tās vērtēšanas iestatījumi tiek šifrēti ar paroli.</p><p class="hint">Vērtēšanas veids: ${E(gradeModeLabel())}.</p>${out}</section>`;
}
function shareOpenCard() {
    return uiText`<section class="card" id="shareInCard"><h2>${icon('share')}Atvērt kolēģa kartīti (ar paroli)</h2><p class="muted">Ielīmē saņemto saiti vai izvēlies failu un ievadi paroli.</p><textarea id="shareText" rows="2" class="mt" placeholder="https://…#share=…">${E(shareIn)}</textarea><div class="row mt-s">${fileDrop('shareFileIn', '.json,.routecheck,application/json', uiText('Izvēlēties failu'), 'shareLoad')}</div><div class="mt"><label for="shareOpenPw">Parole</label><input id="shareOpenPw" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"></div><div class="row mt">${btn(uiText('Atvērt'), 'shareOpen', '', 'primary')}</div></section>`;
}
// Atverot saiti #share= — tikai paroles ievade.
function shareOpenPage() {
    if (!shareIn) return uiText`<section class="student card center"><h1>Kartītes atvēršana atcelta</h1><p class="lead">Vari aizvērt šo cilni.</p></section>`;
    return header(uiText('Kolēģa kartīte'), uiText('Šifrēta RouteCheck kartīte')) + uiText`<section class="card"><p>Tev nosūtīta maršruta kartīte. Ievadi paroli, ko tev pateica nodarbību vadītājs.</p><div class="mt"><label for="shareOpenPw">Parole</label><input id="shareOpenPw" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></div><div class="row mt">${btn(uiText('Atvērt kartīti'), 'shareOpen', '', 'primary lg')}${btn(uiText('Atcelt'), 'shareCancel', '', 'ghost')}</div><p class="hint">Kartīte tiks pievienota tavai darba videi šajā ierīcē. Esošie uzdevumi netiek mainīti.</p></section>`;
}
// Darbi, kur izglītojamais izvēlējies citu nodarbību vadītāju (ielīmēti vai no faila).
function otherCard() {
    const q = otherQueue.filter(x => x.task === workspace.activeId); if (!q.length) return '';
    return uiText`<section class="card other-card"><h2>Izglītojamais izvēlējies citu nodarbību vadītāju</h2><p class="muted">Šie darbi nav saglabāti. Tu esi „${E(profileName())}”.</p>${q.map(x => uiText`<div class="other-row"><div><b>${E(x.name)}</b><span class="muted small">Izvēlējās: ${E(x.ins)}</span></div><div class="row">${btn(uiText('Atcelt'), 'otherNo', x.t, 'sm')}${btn(uiText('Pieņemt tomēr'), 'otherYes', x.t, 'sm primary')}</div></div>`).join('')}</section>`;
}

// Stilu izvēle: priekšskatījuma kartītes katram stilam + pielāgota fona krāsa.
const BG_SWATCHES = [['#0F1A2B', 'Nakts zils'], ['#0E1A14', uiText('Mežs')], ['#1D1217', 'Bordo'], ['#1A1D23', uiText('Šīferis')], ['#F3EEE2', 'Smilts'], ['#EEF3F9', 'Debesis'], ['#F4F0F7', 'Lavanda']];
function styleChooser() {
    const tp = themePref(), bg = customBg() || '#0F1A2B';
    const prev = k => { if (k === 'custom') { const v = paletteFrom(bg).vars; return [v.bg, v.surface, v.accent, v.ink]; } return { auto: ['#F5F7F3', '#0F1513', '#2E6B45', '#7BD69A'], light: ['#F5F7F3', '#FFFFFF', '#2E6B45', '#18211C'], dark: ['#0F1513', '#161E1B', '#7BD69A', '#E5ECE7'], true: ['#121212', '#1C1C1E', '#6FCF97', '#ECECEC'], oled: ['#000000', '#0B0B0B', '#6FCF97', '#F2F2F2'] }[k]; };
    const card = ([k, l, d]) => { const [a, b2, c, t] = prev(k); return `<button type="button" class="sty ${tp === k ? 'on' : ''}" data-a="setTheme" data-v="${k}" aria-pressed="${tp === k}"><span class="sty-prev" style="background:${a}"><i style="background:${b2}"><em style="background:${c}"></em><u style="background:${t}"></u></i></span><b>${l}</b><span>${d}</span></button>`; };
    return `<div class="sty-grid mt-s" role="group" aria-label="Stils">${STYLES.map(card).join('')}</div>` +
        uiText`<div class="sty-custom mt"><label for="bgPick">Pielāgotā fona krāsa</label><div class="row mt-s"><input type="color" id="bgPick" value="${bg}" aria-label="Izvēlēties fona krāsu">${BG_SWATCHES.map(([c, n]) => `<button type="button" class="sw" data-a="pickBg" data-v="${c}" data-tooltip="${n}" aria-label="${n}" style="background:${c}"></button>`).join('')}</div><p class="hint">Akcenti, virsmas un teksts pielāgojas automātiski — ar pietiekamu kontrastu. Stils ir šai ierīcei.</p></div>`;
}
