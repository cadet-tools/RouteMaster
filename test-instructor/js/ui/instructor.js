const refsValid = () => { try { validateRefs(); return true; } catch { return false; } };
function home() {
    if (activeRecord()?.cardTemplate) return templateHome(activeRecord());
    const list = subs.map(assess), avg = list.length ? Math.round(list.reduce((n, r) => n + r.pct, 0) / list.length) : null;
    const lastSub = subs.length, backedUp = workspace.lastBackup && (!lastSub || workspace.lastBackup > Date.now() - 864e5);
    const backupNote = homeBackupNote();
    const st = publicTask ? uiText`<span class="chip ok">Publicēts</span>` : uiText`<span class="chip">Melnraksts</span>`;
    const cta = publicTask ? btn(icon('qr') + uiText('Uzdevuma QR'), 'page', 'qr', 'primary lg') + btn(icon('scan') + uiText('Saņemt darbus'), 'page', 'transfer', 'lg') : btn(uiText('Publicēt uzdevumu'), 'publish', '', 'primary lg') + btn(uiText('Rediģēt kartīti'), 'page', 'editor', 'lg');
    const levels = list.length && gradingUsesLevels() ? ['AP', 'DA', 'NA'].map(l => `<span class="lvl lvl-${l}">${l} ${list.filter(r => levelOf(r.pct) === l).length}</span>`).join(' ') : '';
    const grades = list.length && gradingUsesGrades() ? gradeDistribution(list) : '';
    const steps = [
        [refsValid(), uiText('Sagatavo kartīti'), uiText('Pareizās atbildes un pielaides'), btn(uiText('Kartīte'), 'page', 'editor', 'sm')],
        [!!publicTask, uiText('Publicē uzdevumu'), uiText('Parādi QR uz ekrāna vai izdrukā'), publicTask ? btn(uiText('Rādīt QR'), 'page', 'qr', 'sm') : btn(uiText('Publicēt'), 'publish', '', 'sm primary')],
        [subs.length > 0, uiText('Saņem darbus'), uiText('Skenē izglītojamo iesnieguma QR pēc kārtas'), btn(uiText('Saņemt'), 'page', 'transfer', 'sm')],
        ...(workspaceAccount ? [] : [[!!backedUp && subs.length > 0, uiText('Saglabā rezultātus'), uiText('CSV failā vai rezerves kopijā'), btn(uiText('Rezultāti'), 'page', 'review', 'sm')]]),
    ];
    const now = steps.findIndex(s => !s[0]);
    return backupNote +
        uiText`<section class="hero"><div class="row">${st}${cfg.limit ? `<span class="chip">${cfg.limit} min</span>` : ''}${[group, school].filter(Boolean).map(value => `<span class="chip">${E(value)}</span>`).join('')}</div><div class="card-sync-title"><h1 class="mt-s">${E(title)}</h1>${cardSyncButton(activeRecord())}</div><p class="meta">${refs.length} posmi, ${cfg.gradeMode === 'procenti' ? uiText('vērtējums procentos') : gradeModeLabel().replace(/^./, c => c.toLowerCase())}</p><div class="actions">${cta}</div></section>` +
        uiText`<div class="stats"><div class="stat"><div class="v">${subs.length}</div><div class="l">saņemti darbi</div></div><div class="stat"><div class="v">${avg === null ? '–' : avg + '%'}</div><div class="l">vidējais rezultāts</div></div><div class="stat"><div class="v">${incidents.length}</div><div class="l">pārkāpumi</div></div>${levels ? uiText`<div class="stat stat-wide"><div class="mark mt-s">${levels}</div><div class="l mt-s">apguves līmeņi</div></div>` : ''}${grades ? uiText`<div class="stat stat-wide">${grades}<div class="l mt-s">10 ballu sadalījums</div></div>` : ''}</div>` +
        uiText`<div class="grid2"><section class="card"><h2>Nodarbības gaita</h2><ol class="checklist mt">${steps.map(([d, t, s, b], i) => `<li class="${d ? 'done' : i === now ? 'now' : ''}"><div><b>${t}</b><span>${s}</span></div>${b}</li>`).join('')}</ol></section>` +
        uiText`<section class="card"><div class="section-title"><h2>Pēdējie darbi</h2>${subs.length ? btn(uiText('Visi rezultāti'), 'page', 'review', 'sm ghost') : ''}</div>${subs.length ? `<table class="results"><tbody>${subs.slice(-6).reverse().map(s => { const i = subs.indexOf(s), r = list[i]; return `<tr data-a="pickGo" data-v="${i}" tabindex="0"><td>${E(s.name)}<div class="muted small">${E(s.group)}</div></td><td class="pct">${r.pct}%</td><td>${markHtml(r.pct)}</td></tr>`; }).join('')}</tbody></table>` : uiText('<p class="muted">Kad noskenēsi pirmo iesniegumu, tas parādīsies šeit.</p>')}</section></div>`;
}
function homeBackupNote() {
    if (workspaceAccount) return '';
    const backupAge = workspace.lastBackup ? Math.floor((Date.now() - workspace.lastBackup) / 864e5) : null;
    const anySubs = Object.values(workspace.tasks).some(r => r.subs?.length);
    return !anySubs ? '' : backupAge === null ? uiText`<div class="notice warn"><span>Rezerves kopija vēl nav lejupielādēta. Ja pārlūka dati tiks izdzēsti, rezultāti pazudīs.</span>${btn(uiText('Lejupielādēt kopiju'), 'backup', '', 'primary sm')}</div>` : backupAge >= 7 ? uiText`<div class="notice warn"><span>Pēdējā rezerves kopija ir ${backupAge} dienas veca.</span>${btn(uiText('Lejupielādēt jaunu'), 'backup', '', 'primary sm')}</div>` : '';
}
// Kartītes (veidnes) pārskats (6.18.2): skaitļi un pēdējie darbi no visām šīs kartītes grupām; pašas grupas ir lapā „Uzdevuma QR”.
// Katru grupas darbu vērtē ar tās grupas atbildēm un iestatījumiem, tāpēc uz brīdi nomaina globālos refs/cfg/given/graded.
function familyResults(cardId) {
    const saved = { refs, cfg, given, graded }, out = [];
    try {
        for (const rec of groupSessions(cardId)) {
            if (!rec.subs?.length) continue;
            refs = rec.refs || []; cfg = migrateDist({ ...defaultCfg(), ...rec.cfg }); given = { ...defaultGiven(), ...rec.given }; graded = { ...defaultGraded(), ...rec.graded };
            rec.subs.forEach((s, i) => { const r = assess(s); out.push({ rec, s, i, pct: r.pct, level: gradingUsesLevels() ? levelOf(r.pct) : '', grade: gradingUsesGrades() ? gradeOf(r.pct) : null, mark: markHtml(r.pct) }); });
        }
    } finally { ({ refs, cfg, given, graded } = saved); }
    return out;
}
function templateHome(card) {
    const groups = groupSessions(card.id), list = familyResults(card.id);
    const avg = list.length ? Math.round(list.reduce((n, r) => n + r.pct, 0) / list.length) : null;
    const incCount = groups.reduce((n, r) => n + (r.incidents?.length || 0), 0);
    const activeCount = groups.filter(groupActive).length, started = groups.some(r => groupPhase(r) !== 'draft');
    const backedUp = workspace.lastBackup && (!list.length || workspace.lastBackup > Date.now() - 864e5);
    const levelRows = list.filter(r => r.level), gradeRows = list.filter(r => r.grade !== null);
    const levels = levelRows.length ? ['AP', 'DA', 'NA'].map(l => `<span class="lvl lvl-${l}">${l} ${levelRows.filter(r => r.level === l).length}</span>`).join(' ') : '';
    let grades = '';
    if (gradeRows.length) { const counts = Array(11).fill(0); gradeRows.forEach(r => counts[r.grade]++); grades = uiText`<ul class="grade-distribution" aria-label="Balles un darbu skaits">${counts.map((c, g) => c ? `<li><b>${g}</b> <span>× ${c}</span></li>` : '').join('')}</ul>`; }
    const chips = uiText`<span class="chip">Kartīte</span>` + uiText`<span class="chip">Grupas: ${groups.length}</span>` + (activeCount ? uiText`<span class="chip ok">Aktīvas: ${activeCount}</span>` : '') + (cfg.limit ? `<span class="chip">${cfg.limit} min</span>` : '');
    const cta = btn(icon('qr') + uiText('Uzdevuma QR'), 'page', 'qr', 'primary lg') + btn(icon('scan') + uiText('Saņemt darbus'), 'page', 'transfer', 'lg');
    const steps = [
        [refsValid(), uiText('Sagatavo kartīti'), uiText('Pareizās atbildes un pielaides'), btn(uiText('Kartīte'), 'page', 'editor', 'sm')],
        [groups.length > 0, uiText('Pievieno grupu'), uiText('Lapā „Uzdevuma QR”: kurss un darba laiks'), btn(uiText('Grupas'), 'page', 'qr', 'sm')],
        [started, uiText('Sāc nodarbību'), uiText('Grupas rindā spied „Sākt” un parādi QR'), btn(uiText('Rādīt QR'), 'page', 'qr', 'sm')],
        [list.length > 0, uiText('Saņem darbus'), uiText('Skenē izglītojamo iesnieguma QR pēc kārtas'), btn(uiText('Saņemt'), 'page', 'transfer', 'sm')],
        ...(workspaceAccount ? [] : [[!!backedUp && list.length > 0, uiText('Saglabā rezultātus'), uiText('CSV failā vai rezerves kopijā'), btn(uiText('Kopija'), 'backup', '', 'sm')]]),
    ];
    const now = steps.findIndex(s => !s[0]);
    const recent = list.slice(-6).reverse();
    const pick = typeof pageGroupPicker === 'string' ? pageGroupPicker : ''; if (pick) pageGroupPicker = '';
    return homeBackupNote() +
        uiText`<section class="hero"><div class="row">${chips}</div><div class="card-sync-title"><h1 class="mt-s">${E(title)}</h1>${cardSyncButton(card, true)}</div><p class="meta">${refs.length} posmi, ${cfg.gradeMode === 'procenti' ? uiText('vērtējums procentos') : gradeModeLabel().replace(/^./, c => c.toLowerCase())}</p>${pick}<div class="actions">${cta}${btn(uiText('Rediģēt kartīti'), 'page', 'editor', 'lg')}</div></section>` +
        uiText`<div class="stats"><div class="stat"><div class="v">${list.length}</div><div class="l">saņemti darbi</div></div><div class="stat"><div class="v">${avg === null ? '–' : avg + '%'}</div><div class="l">vidējais rezultāts</div></div><div class="stat"><div class="v">${incCount}</div><div class="l">pārkāpumi</div></div>${levels ? uiText`<div class="stat stat-wide"><div class="mark mt-s">${levels}</div><div class="l mt-s">apguves līmeņi</div></div>` : ''}${grades ? uiText`<div class="stat stat-wide">${grades}<div class="l mt-s">10 ballu sadalījums</div></div>` : ''}</div>` +
        uiText`<div class="grid2"><section class="card"><h2>Nodarbības gaita</h2><ol class="checklist mt">${steps.map(([d, t, s, b], i) => `<li class="${d ? 'done' : i === now ? 'now' : ''}"><div><b>${t}</b><span>${s}</span></div>${b}</li>`).join('')}</ol></section>` +
        uiText`<section class="card"><div class="section-title"><h2>Pēdējie darbi</h2></div>${recent.length ? `<table class="results"><tbody>${recent.map(x => `<tr data-a="grpResults" data-v="${E(x.rec.id)}" tabindex="0"><td>${E(x.s.name)}<div class="muted small">${E(x.rec.group || x.s.group || '')}</div></td><td class="pct">${x.pct}%</td><td>${x.mark}</td></tr>`).join('')}</tbody></table>` : uiText('<p class="muted">Kad noskenēsi pirmo iesniegumu, tas parādīsies šeit.</p>')}</section></div>`;
}
function gradeDistribution(list) {
    const counts = Array(11).fill(0);
    for (const result of list) counts[gradeOf(result.pct)]++;
    const rows = counts.map((count, grade) => count ? `<li><b>${grade}</b> <span>× ${count}</span></li>` : '').join('');
    return uiText`<ul class="grade-distribution" aria-label="Balles un darbu skaits">${rows}</ul>`;
}
// Kartītes struktūra (posmi, dotie lauki) ir slēgta tikai tad, kad ar šo kodu jau strādā izglītojamie.
// Ja uzdevums publicēts, bet neviens vēl nav iesniedzis un laiks nav sākts, struktūru var mainīt — QR tiek izveidots no jauna.
const isLocked = () => !!activeRecord()?.cardId || !!publicTask && (subs.length > 0 || incidents.length > 0 || !!publicTask.start);
function structChange() {
    if (activeRecord()?.cardId) { notice = uiText('Maršrutu vari rediģēt kartītes noklusējumos.'); noticeTone = 'warn'; return false; }
    if (isLocked()) { notice = uiText('Ar šo kodu jau strādā izglītojamie, tāpēc posmus mainīt nevar. Spied „Izveidot kopiju” un maini kopiju.'); noticeTone = 'warn'; return false; }
    if (publicTask) { publicTask = null; assignmentLink = ''; notice = uiText('Kartīte mainīta — uzdevuma QR tiks izveidots no jauna, kad to parādīsi.'); noticeTone = ''; }
    return true;
}
function groupSettingsNotice() {
    const card = activeRecord();
    if (card?.cardTemplate) return uiText`<div class="notice"><span>Šie ir kartītes noklusējumi jaunām grupām.</span>${btn(uiText('Grupas'), 'page', 'qr', '', 'sm')}</div>`;
    if (!card?.cardId) return '';
    return publishedGroup() ? uiText`<div class="notice"><span>Publicētās nodarbības iestatījumi ir fiksēti.</span>${btn(uiText('Grupas'), 'page', 'qr', '', 'sm')}</div>`
        : uiText`<div class="notice"><span>Šīs izmaiņas attiecas tikai uz nodarbību „${E(sessionLabel(card))}”.</span>${btn(uiText('Publicēt nodarbību'), 'publish', '', 'sm primary')}</div>` + (page === 'settings' ? `<section class="card">${taskGroupField(true)}</section>` : '');
}
const lockedNote = () => activeRecord()?.cardId ? groupSettingsNotice() : isLocked() ? uiText`<div class="notice warn"><span>Ar šo kodu jau strādā izglītojamie${publicTask?.start ? uiText(' (laiks sākts)') : ''}. Pareizās atbildes, pielaides un vērtēšanu vari labot — rezultāti pārrēķināsies. Lai mainītu posmu skaitu, izveido kopiju.</span>${btn(uiText('Izveidot kopiju'), 'dupTask', workspace.activeId, 'sm')}</div>` : '';
const SHORT_LABEL = { angle: uiText('Dir. ∢<small>grādi</small>'), distance: uiText('Attālums<small>metri</small>'), legend: uiText('Leģenda<small>objekts</small>'), notes: uiText('Piezīmes<small>orientieris</small>'), mark: uiText('Marķējums<small>kods</small>') };
let editorTable = false;
try { editorTable = localStorage.getItem('routemaster:test-instructor:v1:editor-layout') === 'table'; } catch { }
function editor() {
    const L = isLocked(), filled = refs.some(r => fields.some(([k]) => String(r[k] || '').trim()));
    const digits = coordinateDigits(cfg.coordDigits);
    const coordSelect = uiText`<div style="max-width:230px"><label for="coordDigits">Koordinātu ciparu skaits</label><select id="coordDigits" ${L ? 'disabled' : ''}>${COORD_DIGITS.map(n => `<option value="${n}" ${digits === n ? 'selected' : ''}>${digitLabel(n)}</option>`).join('')}</select></div>`;
    const layout = uiText`<div class="editor-layout" role="group" aria-label="Posmu izkārtojums">
        <button type="button" class="${editorTable ? '' : 'primary'}" data-a="editorLayout" data-v="legs" aria-pressed="${!editorTable}">Pa posmiem</button>
        <button type="button" class="${editorTable ? 'primary' : ''}" data-a="editorLayout" data-v="table" aria-pressed="${editorTable}">Tabula</button>
    </div>`;
    const tools = L ? '' : `<div class="row mt">${`<div style="max-width:170px"><label for="legCount">Posmu skaits</label><input id="legCount" type="number" inputmode="numeric" min="1" max="30" value="${refs.length}"></div>`}<div style="max-width:230px"><label for="ptMode">Punktu nosaukumi</label><select id="ptMode">${PT_MODES.map(([k, l]) => `<option value="${k}" ${(cfg.ptMode || 'kp') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>${cfg.ptMode === 'custom' ? uiText`<div style="flex:1;min-width:220px"><label for="ptCustom">Nosaukumi pēc kārtas (${refs.length + 1}), atdala ar komatu</label><input id="ptCustom" value="${E(cfg.ptCustom || '')}" maxlength="400" placeholder="${E(ptGen('kp', refs.length).join(', '))}" autocomplete="off"></div>` : ''}<span class="spacer"></span>${filled ? confirmBtn(uiText('Notīrīt atbildes'), 'clearCard', 'x', uiText('Jā, notīrīt visas atbildes')) : ''}${filled ? confirmBtn(uiText('Ielādēt paraugu'), 'sample', 'x', uiText('Jā, aizstāt ar paraugu')) : btn(uiText('Ielādēt paraugu'), 'sample', 'x', 'sm ghost')}</div>`;
    return header(uiText('Maršruta kartīte'), uiText('Ievadi pareizās atbildes. Koordināšu garumu nosaka kartītes iestatījums.'), btn(icon('plus') + uiText('Jauna kartīte'), 'newTask', '', '') + btn(icon(showAnswers ? 'eyeoff' : 'eye') + (showAnswers ? uiText('Slēpt atbildes') : uiText('Rādīt atbildes')), 'ansToggle', '', 'ans-toggle') + btn(icon('qr') + uiText('Rādīt uzdevuma QR'), 'showQr', '', 'primary')) + (activeRecord()?.cardTemplate ? groupSettingsNotice() : lockedNote()) + (showAnswers ? '' : uiText`<p class="ans-note no-print">${icon('eyeoff')}Atbildes aizmiglotas, lai tās neredz uz projektora un ekrānuzņēmumā. Pieskaries laukam (ar aci), lai redzētu un labotu tā saturu.</p>`) +
        uiText`<section class="card"><div><label for="title">Kartītes nosaukums</label><input id="title" ${publishedGroup() || activeRecord()?.cardId ? 'readonly' : ''} value="${E(title)}" maxlength="120" aria-describedby="cardTitleError" placeholder="piem., Maršruts ap skolu"><div class="field-error" id="cardTitleError" aria-live="polite"></div></div>${activeRecord()?.cardTemplate ? '' : taskGroupField(true)}<div class="mt">${coordSelect}</div><div class="mt">${insEditor('card')}</div>${tools}</section>` +
        uiText`<section class="card"><div class="section-title"><h2>Posmi <span class="muted">(${refs.length})</span></h2>${L ? uiText`<span class="muted small">Posmus šajā skatā nevar mainīt.</span>` : `<div class="row">${refs.length < 30 ? btn(icon('plus') + uiText('Pievienot posmu'), 'add', '', 'sm add-btn') : ''}</div>`}</div>${layout}<div class="scroll editor-scroll"${editorTable ? uiText(' tabindex="0" role="region" aria-label="Posmu tabula"') : ''}><table class="editor${editorTable ? ' editor-table' : ''}"><colgroup><col style="width:10%"><col style="width:14%"><col style="width:14%"><col style="width:9%"><col style="width:9%"><col style="width:16%"><col style="width:11%"><col style="width:10%">${L ? '' : '<col style="width:112px">'}</colgroup><thead><tr><th><span class="eh-l">Posms</span></th>${fields.map(([k]) => `<th><span class="eh-l">${k === 'from' ? uiText`No<small>${digitLabel(digits)}</small>` : k === 'to' ? uiText`Uz<small>${digitLabel(digits)}</small>` : SHORT_LABEL[k]}</span>${gtag(k)}</th>`).join('')}${L ? '' : uiText('<th class="eh-tools"><span class="eh-l">Rinda<small>ievietot / dzēst</small></span></th>')}</tr></thead><tbody>${refs.map((r, i) => `<tr><td class="leg" data-seg="${i}">${seg(i)}</td>${fields.map(([k, l]) => `<td data-label="${E(l.replace(' (metri)', ', m'))}">${input(k, r[k], `data-ref="${i}" data-k="${k}" ${activeRecord()?.cardId ? 'readonly' : ''} aria-label="${E(seg(i) + ', ' + l)}"`, isCoordinateField(k) ? digitLabel(digits) : '', digits)}</td>`).join('')}${L ? '' : uiText`<td class="rowtools"><button class="rt add" data-a="insLeg" data-v="${i}" data-tooltip="Ievietot posmu aiz šī" aria-label="Ievietot posmu aiz ${E(seg(i))}" ${refs.length >= 30 ? 'disabled' : ''}>${icon('plus')}</button><button class="rt del" data-a="delLeg" data-v="${i}" data-tooltip="Dzēst šo posmu" aria-label="Dzēst ${E(seg(i))}" ${refs.length <= 1 ? 'disabled' : ''}>${icon('x')}</button></td>`}</tr>`).join('')}</tbody></table></div>` +
        uiText`<p class="hint">${editorTable ? uiText('<span class="editor-swipe">Velc tabulu uz sāniem, lai redzētu visas kolonnas. </span>') : ''}Ar „vērtē” / „nevērtē” vari ieslēgt vai izslēgt attiecīgā lauka vērtēšanu. Tukšas šūnas netiek vērtētas. Izmaiņas saglabājas automātiski. Nākamā posma sākuma koordinātes aizpildās no iepriekšējā posma beigām.</p>${L ? '' : `<div class="editor-end-actions mt">${refs.length < 30 ? btn(icon('plus') + uiText('Pievienot posmu beigās'), 'add', '', 'sm add-btn') : '<span></span>'}${confirmBtn(icon('x') + uiText('Dzēst visu'), 'wipeCard', 'x', uiText('Jā, dzēst visus posmus un atbildes'), 'sm del-btn')}</div>`}</section>`;
}
function number(k, l, v, attr = '', hint = '') { return `<div><label>${l}</label><input type="number" inputmode="decimal" min="0" step="any" ${attr || 'data-cfg="' + k + '"'} value="${E(v)}">${hint ? `<p class="hint">${hint}</p>` : ''}</div>`; }
function gradeRange(key) {
    const { ap, da } = cfg.levels ?? { ap: 80, da: 50 };
    if (key === 'ap') return `${ap}–100 %`;
    if (key === 'da') return `${da}–${Math.max(0, ap - 1)} %`;
    if (key === 'na') return `0–${Math.max(0, da - 1)} %`;
    const grades = cfg.grades || defaultGrades(), i = Number(key);
    return `${grades[i]}–${i < 9 ? Math.max(+grades[i], +grades[i + 1] - 1) : 100} %`;
}
function refreshGradeRanges() {
    document.querySelectorAll('[data-grade-range]').forEach(el => { el.textContent = gradeRange(el.dataset.gradeRange); });
    const warning = $('levelWarning');
    if (warning) warning.hidden = !(cfg.levels?.da > cfg.levels?.ap);
}
function gradingCard() {
    const m = cfg.gradeMode || 'apguve', L = cfg.levels || { ap: 80, da: 50 }, G = cfg.grades || defaultGrades(), P = cfg.points || defaultPoints();
    const lv = uiText`<div class="mt"><h3>Apguves līmenis</h3><p class="hint">Ievadi, no cik procentiem sākas katrs līmenis. NA ir viss, kas zem DA.</p><div class="scale mt-s"><div class="band"><div class="band-head"><span class="lvl lvl-AP">AP</span><span>apgūts</span></div><label>no %</label><input type="number" inputmode="numeric" min="0" max="100" data-level="ap" value="${E(L.ap)}"><div class="range" data-grade-range="ap">${E(gradeRange('ap'))}</div></div><div class="band"><div class="band-head"><span class="lvl lvl-DA">DA</span><span>daļēji apgūts</span></div><label>no %</label><input type="number" inputmode="numeric" min="0" max="100" data-level="da" value="${E(L.da)}"><div class="range" data-grade-range="da">${E(gradeRange('da'))}</div></div><div class="band"><div class="band-head"><span class="lvl lvl-NA">NA</span><span>neapgūts</span></div><label>no %</label><input type="number" value="0" readonly aria-label="NA no 0 %"><div class="range" data-grade-range="na">${E(gradeRange('na'))}</div></div></div><p class="hint" id="levelWarning" role="status" ${L.da > L.ap ? '' : 'hidden'}>DA sākuma procentam jābūt mazākam par AP.</p></div>`;
    const bl = uiText`<div class="mt-l"><h3>10 ballu skala</h3><p class="hint">Minimālais procents katrai ballei.</p><div class="scale mt-s">${G.map((g, i) => uiText`<div class="band"><div class="band-head"><span class="grade">${i + 1}</span><span>balle</span></div><label>no %</label><input type="number" inputmode="numeric" min="0" max="100" data-gradeidx="${i}" value="${E(g)}" ${i === 0 ? 'readonly' : ''}><div class="range" data-grade-range="${i}">${E(gradeRange(i))}</div></div>`).join('')}</div></div>`;
    return uiText`<section class="card" id="grading"><div class="section-title"><h2>Vērtējums</h2>${btn(icon('share') + uiText('Koplietot kartīti ar vērtējumu'), 'shareCard', '', 'sm')}</div><p class="muted">Šie iestatījumi tiek saglabāti katrai kartītei atsevišķi. Mainot vērtēšanu, saņemto darbu rezultāti pārrēķināsies.</p><div class="mt" style="max-width:420px"><label for="gradeMode">Vērtēšanas veids</label><select id="gradeMode" data-cfg="gradeMode">${GRADE_MODES.map(([v, l]) => `<option value="${v}" ${m === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>${m === 'apguve' || m === 'abi' ? lv : ''}${m === 'balles' || m === 'abi' ? bl : ''}</section>` +
        uiText`<section class="card"><h2>Punkti</h2><p class="muted">Cik punktu dod katrs vērtējamais lauks katrā posmā. Procentus un vērtējumu rēķina no punktiem.</p><div class="scale mt">${fields.map(([k, l]) => uiText`<div class="band ${graded[k] && !given[k] ? '' : 'off'}"><div class="band-head"><b>${l.replace(/ \((?:metri|metres)\)$/, '')}</b></div><label>punkti</label>${graded[k] && !given[k] ? `<input type="number" inputmode="decimal" min="0" step="0.5" data-points="${k}" value="${E(P[k] ?? 1)}">` : uiText`<input value="–" readonly aria-label="netiek vērtēts">`}<div class="range">${graded[k] && !given[k] ? uiText('par katru aizpildīto šūnu') : uiText('netiek vērtēts')}</div></div>`).join('')}</div><div class="grid2 mt"><div><label for="nearCredit">Atbilde pielaidē saņem (% no punktiem)</label><input id="nearCredit" type="number" inputmode="numeric" min="0" max="100" data-cfg="nearCredit" value="${E(cfg.nearCredit ?? 100)}"><p class="hint">100 % — pielaide skaitās kā pareiza atbilde; 50 % — puse punktu.</p></div><div><label>Maksimālie punkti</label><div class="stat" style="padding:8px 0"><div class="v" id="maxPts">${maxPoints()}</div></div></div></div></section>`;
}
function maxPoints() { const P = cfg.points || defaultPoints(); autoGraded(); return round2(refs.reduce((t, r) => t + fields.filter(([k]) => graded[k] && String(r[k] ?? '').trim()).reduce((n, [k]) => n + Math.max(0, +(P[k] ?? 1) || 0), 0), 0)); }
function settings() {
    const r = refs[rowIndex] || refs[0];
    return header(uiText('Vērtēšana un laiks'), uiText('Pielaides, punkti, vērtējums un darba laiks')) +
        (activeRecord()?.cardId || activeRecord()?.cardTemplate ? groupSettingsNotice() : lockedNote()) +
        `<fieldset class="session-settings" ${publishedGroup() ? 'disabled' : ''}>` +
        uiText`<section class="card"><h2>Laiks</h2><div class="grid2 mt"><div><label for="limit">Darba laiks (minūtes)</label><input id="limit" type="number" inputmode="numeric" min="0" max="600" data-cfg="limit" value="${E(cfg.limit || 0)}" ${settingsLocked() ? 'readonly' : ''}><p class="hint">0 — bez laika ierobežojuma.</p></div><div><label for="prep">Sagatavošanās pirms sākuma (minūtes)</label><input id="prep" type="number" inputmode="numeric" min="0" max="60" data-cfg="prep" value="${E(cfg.prep ?? 3)}" ${settingsLocked() ? 'readonly' : ''}><p class="hint">Laiks QR skenēšanai un pamācībai.</p></div></div><p class="hint">Kad sadaļā „Uzdevuma QR” nospied „Sākt laiku”, darbs visiem sākas apaļā minūtē pēc sagatavošanās laika un beidzas vienlaikus pēc pasaules pulksteņa. Kas noskenē vēlāk, tam paliek mazāk laika. Kad laiks beidzas, atbildes vairs nevar mainīt. Bloķējuma laiks izglītojamajam tiek pieskaitīts. Katrai grupai laiku sāc atsevišķi sarakstā „Grupas”.</p></section>` +
        gradingCard() +
        uiText`<section class="card"><h2>Pielaides</h2>` +
        uiText`<h3 class="mt">Koordinātes</h3><div class="grid3 mt-s">${number('x', uiText('X (± vienības)'), cfg.x)}${number('y', uiText('Y (± vienības)'), cfg.y)}</div><p class="hint">Pielaidi piemēro atsevišķi X un Y daļai. Katru daļu veido puse no izvēlētā ciparu skaita.</p>` +
        uiText`<h3 class="mt-l">Direkcijas leņķis</h3><div class="grid3 mt-s">${number('angle', uiText('Pielaide (± grādi)'), cfg.angle, '', uiText('Ņem vērā 0°/360° robežu'))}</div>` +
        uiText`<h3 class="mt-l">Attālums</h3><p class="hint" style="margin-top:2px">Izglītojamais mēra ar lineālu kartē un pārrēķina metros dabā. Norādi kartes mērogu un cik milimetrus kartē drīkst kļūdīties.</p>` +
        uiText`<div class="grid3 mt-s"><div><label for="scaleSel">Kartes mērogs</label><select id="scaleSel">${[...BASE_SCALES, ...savedScales()].map(v => `<option value="${v}" ${+cfg.scale === v ? 'selected' : ''}>${scaleLabel(v)}</option>`).join('')}<option value="" ${[...BASE_SCALES, ...savedScales()].includes(+cfg.scale) ? '' : 'selected'}>Cits…</option></select></div>${[...BASE_SCALES, ...savedScales()].includes(+cfg.scale) ? '' : number('scale', uiText('Mērogs 1 : …'), cfg.scale)}${number('mm', uiText('Pielaide kartē (± mm)'), cfg.mm)}</div>` +
        uiText`<div class="scale-box mt"><b id="scaleTxt">${scaleText(cfg.scale)}</b><span>Pielaide: <b id="dTol">±${fmtNum(cfg.mm)} mm kartē = ±${fmtNum(distTol(cfg))} m dabā</b></span></div></section>` +
        uiText`<section class="card"><h2>Pielaide atsevišķam posmam</h2><div class="mt" style="max-width:420px"><select id="rowIndex">${refs.map((r, i) => `<option value="${i}" ${i === rowIndex ? 'selected' : ''}>${i + 1}. ${seg(i)}</option>`).join('')}</select></div><div class="grid3 mt">${[['x', uiText('X (± vienības)')], ['y', uiText('Y (± vienības)')], ['angle', uiText('Direkcijas leņķis (± °)')], ['mm', uiText('Attālums kartē (± mm)')]].map(([k, l]) => `<div><label>${l}</label><input type="number" inputmode="decimal" min="0" step="any" data-over="${k}" placeholder="${E(cfg[k])}" value="${E(r.over[k] ?? '')}"></div>`).join('')}</div><p class="hint">Tukšs lauks izmanto kopējo pielaidi.</p></section>` +
        uiText`<section class="card"><h2>Lauki</h2><div class="scroll mt"><table><thead><tr><th>Lauks</th><th>Vērtē</th><th>Dot izglītojamajam aizpildītu</th></tr></thead><tbody>${fields.map(([k, l]) => uiText`<tr><td>${l}</td><td>${gtag(k, true)}</td><td><input type="checkbox" data-given="${k}" ${given[k] ? 'checked' : ''} ${isLocked() ? 'disabled' : ''} aria-label="Dot: ${E(l)}"></td></tr>`).join('')}</tbody></table></div><p class="hint">Vērtē tos laukus, kuriem kartītē ievadīta pareizā atbilde. Dotais lauks tiek ievietots uzdevuma QR, un izglītojamais to redz jau aizpildītu.</p></section>` +
        (publishedGroup() ? '' : settingsLocked() ? uiText`<div class="notice warn"><span>Laiks ir sākts vai saņemti darbi, tāpēc godīgas izpildes, signāla, pamācības, izglītojamā rīku un laika iestatījumus mainīt vairs nevar — izglītojamajiem jau ir šī QR versija. Lai mainītu, izveido kopiju (vai „Nākamā grupa”).</span>${btn(uiText('Izveidot kopiju'), 'dupTask', workspace.activeId, 'sm')}</div>` : publicTask ? uiText`<p class="hint">Uzdevums ir publicēts, bet vēl neviens nav sācis: izmaiņas zemāk tiks ievietotas QR automātiski.</p>` : '') +
        uiText`<section class="card"><h2>Rīki izglītojamajam</h2><label class="check mt"><input type="checkbox" data-cfg="allowCalculator" ${cfg.allowCalculator !== false ? 'checked' : ''} ${settingsLocked() ? 'disabled' : ''}><span>Atļaut iebūvēto kalkulatoru</span></label><p class="hint">Ja kalkulators ir liegts, tas nebūs pieejams izglītojamā pamācībā un darba skatā.</p><label class="check mt"><input type="checkbox" data-cfg="showPaperCard" ${cfg.showPaperCard !== false ? 'checked' : ''} ${settingsLocked() ? 'disabled' : ''}><span>Rādīt papīra kartītes skatu</span></label><p class="hint">Ja izslēdz, izglītojamais pirms iesniegšanas redz tikai atbilžu sarakstu.</p>${uiText`<div class="mt" style="max-width:420px"><label for="coordEntry">Koordinātu ievades secība</label><select id="coordEntry" data-cfg="coordEntry" ${settingsLocked() ? 'disabled' : ''}><option value="" ${['seq', 'square'].includes(cfg.coordEntry) ? '' : 'selected'}>Izglītojamais izvēlas pats (sākumā secīgi)</option><option value="seq" ${cfg.coordEntry === 'seq' ? 'selected' : ''}>Tikai secīgi — 12345678</option><option value="square" ${cfg.coordEntry === 'square' ? 'selected' : ''}>Tikai vispirms kvadrāts — 12__56__, tad __34__78</option></select></div><p class="hint">„Vispirms kvadrāts”: izglītojamais ieraksta katras puses pirmos 2 ciparus (kilometru kvadrāts), tad pārējos — tie nostājas savās vietās. 6 ciparu koordinātēm: 12_45_. 4 ciparu koordinātēm vienmēr secīgi.</p>`}</section>` +
        uiText`<section class="card"><h2>Atbilžu lauku limiti</h2><div class="grid2 mt-s">${[['revealLimit', uiText('Atklāšanas reizes katrā laukā')], ['editLimit', uiText('Labojumi katrā laukā')]].map(([key, label]) => `<div><label for="${key}">${label}</label><input id="${key}" type="number" inputmode="numeric" min="0" step="1" value="${E(fieldLimit(cfg[key]) ?? '')}" data-field-limit="${key}" aria-describedby="fieldLimitHelp" ${settingsLocked() ? 'disabled' : ''}></div>`).join('')}</div><p class="hint" id="fieldLimitHelp">Tukšs lauks nozīmē bez limita. 0 liedz attiecīgo darbību. Pirmā atbildes ievade neskaitās labojums. Viena punkta koordinātēm ir kopīgi skaitītāji visā kartītē.</p><div class="grid2 mt-s">${[['fieldTypingSeconds', uiText('Rakstzīmes redzamība (sekundes)')], ['fieldRevealSeconds', uiText('Atklātas vērtības redzamība (sekundes)')]].map(([key, label]) => `<div><label for="${key}">${label}</label><input id="${key}" type="number" inputmode="numeric" min="0" max="60" step="1" value="${fieldSeconds(cfg[key]) ?? 2}" data-field-limit="${key}" ${settingsLocked() ? 'disabled' : ''}></div>`).join('')}</div><p class="hint">Ar 0 vērtība attiecīgajā darbībā netiek rādīta. Ja laiks nav norādīts, izmanto 2 sekundes.</p><label class="check mt-s"><input type="checkbox" data-cfg="blockSameField" ${cfg.blockSameField !== false ? 'checked' : ''} ${settingsLocked() ? 'disabled' : ''}><span>Bloķēt lauku, ja labojot ievada to pašu vērtību</span></label>${uiText`<label class="check mt"><input type="checkbox" data-cfg="revealWatch" ${cfg.revealWatch ? 'checked' : ''} ${settingsLocked() ? 'disabled' : ''}><span>Fiksēt lauku atvēršanu pēc kārtas bez labošanas</span></label><p class="hint">Ja izglītojamais vienas minūtes laikā atver ${REVEAL_RUN} vai vairāk dažādu lauku, neko tajos nelabojot (piemēram, lai uzņemtu ekrānuzņēmumus), darba žurnālā tiek pierakstīts pārkāpums ar atvērtajiem punktiem. Darbs netiek apturēts. Gala kartītes pārskatā pirms iesniegšanas atvēršanu neuzskaita. Darbojas, ja ir iestatīts kāds lauku limits; izglītojamais par to tiek brīdināts pamācībā.</p>`}</section>` +
        uiText`<section class="card"><h2>Pamācība izglītojamajam</h2><label class="check mt"><input type="checkbox" data-cfg="coordReview" ${cfg.coordReview !== false ? 'checked' : ''} ${settingsLocked() ? 'disabled' : ''}><span>Rādīt koordinātu atkārtojumu pirms darba: 4, 6 un 8 ciparu koordinātes un objekta noteikšanas punkts. Katram izglītojamajam savi nejauši vingrinājumi, kas jāatrisina pareizi.</span></label></section>` +
        uiText`<section class="card"><h2>Godīga izpilde</h2><label class="check mt"><input type="checkbox" data-cfg="strict" ${cfg.strict ? 'checked' : ''} ${settingsLocked() ? 'disabled' : ''}><span>Ieslēgt aizsardzību: ūdenszīme ar izglītojamā vārdu, satura paslēpšana, kad lapa nav aktīva, kopēšanas, ielīmēšanas un drukāšanas bloķēšana.</span></label><label class="check mt"><input type="checkbox" data-cfg="alarm" ${cfg.alarm !== false ? 'checked' : ''} ${settingsLocked() || !cfg.strict ? 'disabled' : ''}><span>Skaņas signāls apturētam darbam: izglītojamā telefons atskaņo trauksmi un pēc tam maigus pīkstienus, līdz tu darbu atbloķē (Android arī vibrē). Izglītojamais par to iepriekš netiek brīdināts. Ja telefons pilnībā noklusināts, skaņa var neskanēt.</span></label><div class="grid2 mt"><div><label for="leaveLimit">Atļautās iziešanas no darba lapas</label><input id="leaveLimit" type="number" inputmode="numeric" min="0" max="20" data-cfg="leaveLimit" value="${E(cfg.leaveLimit ?? 3)}" ${settingsLocked() || !cfg.strict ? 'readonly' : ''}><p class="hint">Pēc šīs reizes darbs tiek apturēts; 0 — iziešanu neskaita. Izglītojamais pēc katras iziešanas redz brīdinājumu. Datorā un telefonā iziešanu ieskaita, kad pārlūks ziņo, ka darba lapa zaudējusi fokusu vai kļuvusi neredzama.</p></div></div><p class="hint">Pirmais konstatētais kopēšanas, ielīmēšanas, drukāšanas vai ekrānuzņēmuma taustiņa mēģinājums uzreiz aptur darbu, un izglītojamajam jāvēršas pie tevis. Telefona ekrānuzņēmumu tīmekļa lapa bloķēt nevar — ūdenszīme ļauj noskaidrot, kura izglītojamā darbs redzams attēlā.</p></section>` + '</fieldset>';
}
function confirmBtn(label, action, v, confirmLabel, cls = 'sm') { const key = action + ':' + v; return confirmAction === key ? btn(confirmLabel, action, v, 'danger ' + cls) + btn(uiText('Atcelt'), 'cancelConfirm', '', cls + ' ghost') : btn(label, 'ask', key, cls + ' ghost'); }
// Uzdevumu filtrs: grupa, nodarbību vadītājs (no saraksta vai saņemtajiem darbiem), nosaukums.
let tf = { g: '', s: '', i: '', q: '' };
const taskSchools = r => new Set([r.school || r.published?.school, ...(r.subs || []).map(s => s.school)].map(x => String(x || '').trim()).filter(Boolean));
const taskIns = r => new Set([...(r.cfg?.instructors || []), ...(r.subs || []).map(x => (x.ins || '').trim()).filter(Boolean)]);
function taskMatch(r) {
    if (tf.g && (r.group || '').trim() !== tf.g) return false;
    if (tf.s && !taskSchools(r).has(tf.s)) return false;
    if (tf.i && !taskIns(r).has(tf.i)) return false;
    if (tf.q && !(workspace.tasks[cardRootId(r)]?.title || r.title || '').toLocaleLowerCase('lv').includes(tf.q.toLocaleLowerCase('lv'))) return false;
    return true;
}
function groupTaskMatch(record) {
    return taskMatch(record) || groupRetakes(record).some(taskMatch);
}
function taskFilterBar() {
    const all = sortedTasks(); if (all.length < 2) return '';
    const uniq = a => [...new Set(a)].sort((x, y) => x.localeCompare(y, 'lv'));
    const groups = uniq(all.map(r => (r.group || '').trim()).filter(Boolean)), ins = uniq(all.flatMap(r => [...taskIns(r)]));
    const sel = (id, k, label, first, opts) => `<div><label for="${id}">${label}</label><select id="${id}" data-tf="${k}"><option value="">${first}</option>${opts.map(o => `<option ${o === tf[k] ? 'selected' : ''}>${E(o)}</option>`).join('')}</select></div>`;
    const families = cardFamilies(), n = families.filter(({ card, sessions }) => (sessions.length ? sessions : [card]).some(groupTaskMatch)).length, on = tf.g || tf.s || tf.i || tf.q;
    return uiText`<div class="filter-row mb">${sel('tfG', 'g', uiText('Grupa'), uiText('Visas grupas'), groups)}${sel('tfS', 's', uiText('Skola'), uiText('Visas skolas'), uniq(all.flatMap(r => [...taskSchools(r)])))}${ins.length ? sel('tfI', 'i', uiText('Nodarbību vadītājs'), uiText('Visi nodarbību vadītāji'), ins) : ''}<div><label for="tfQ">Meklēt uzdevumu</label><input id="tfQ" type="search" value="${E(tf.q)}" placeholder="Nosaukums" autocomplete="off"></div></div>${on ? uiText`<div class="row mb"><span class="muted">Rāda ${n} no ${families.length}</span><span class="spacer"></span>${btn(uiText('Notīrīt filtrus'), 'tfClear', '', 'sm ghost')}</div>` : ''}`;
}
function cardSyncStatus(record, family) {
    return cardSyncedToDrive(record) && groupRetakes(record).every(cardSyncedToDrive) &&
        (!family || groupSessions(record.id).every(r => cardSyncStatus(r, false) === 'synced')) ? 'synced' : 'local';
}
const cardSyncLabel = status => uiText(status === 'synced' ? 'Sinhronizēts ar Google' : 'Lokāli');
function cardSyncButton(record, family = false) {
    if (!record) return '';
    const status = cardSyncStatus(record, family), label = E(cardSyncLabel(status));
    return `<button type="button" class="iconbtn ghost card-sync-ind" data-a="cardSyncInfo" data-v="${E(record.id)}"${family ? ' data-sync-family' : ''}
        data-card-sync="${status}" aria-haspopup="dialog" aria-label="${label}" data-tooltip="${label}"><span aria-hidden="true"></span></button>`;
}
let cardSyncPaintPending = false;
function scheduleCardSyncStatus() {
    if (cardSyncPaintPending) return;
    cardSyncPaintPending = true;
    requestAnimationFrame(() => { cardSyncPaintPending = false; paintCardSyncStatus(); });
}
function paintCardSyncStatus() {
    for (const button of document.querySelectorAll('[data-card-sync]')) {
        const record = workspace.tasks[button.dataset.v];
        if (!record) continue;
        const status = cardSyncStatus(record, button.hasAttribute('data-sync-family'));
        if (button.dataset.cardSync === status) continue;
        const label = cardSyncLabel(status);
        button.dataset.cardSync = status;
        button.dataset.tooltip = label;
        button.setAttribute('aria-label', label);
    }
}
function showCardSyncInfo(record, family) {
    if (!record) return;
    const dialog = $('cardSyncDialog'), status = cardSyncStatus(record, family);
    const message = status === 'synced' ? uiText('Šī kartītes versija un tās dati ir saglabāti Google Drive šifrētajā kopijā.')
        : workspaceAccount ? uiText('Kartītes jaunākā versija ir saglabāta šajā pārlūkā. Google Drive vēl nav apstiprinājis šo versiju.')
        : uiText('Kartīte glabājas vietējā darba vidē. Lai to sinhronizētu, izvēlies Google darba vidi un pēc tam apstiprini vietējo datu pievienošanu.');
    const sync = cloudLinked() && !cloudPass;
    dialog.innerHTML = uiText`<div class="section-title"><h2 id="cardSyncTitle">${cardSyncLabel(status)}</h2>
        <form method="dialog"><button class="iconbtn ghost" aria-label="Aizvērt">${icon('x')}</button></form></div>
        <p><strong>${E(record.cardId ? sessionLabel(record) : record.title)}</strong></p><p class="muted mt-s">${message}</p>
        <div class="row mt">${sync ? btn(uiText('Sinhronizēt tagad'), 'cloudSyncNow', '', 'primary')
            : btn(uiText('Darba vide'), 'page', 'workspace', 'primary')}</div>`;
    dialog.showModal();
}
function taskRecordActions(record, allowCopy = false, allowDelete = true) {
    const selected = record.id === workspace.activeId;
    return `<div class="row">${selected ? uiText('<span class="chip ok">Atvērts</span>') : btn(uiText('Atvērt'), 'openTask', record.id, 'sm primary')}
        ${allowCopy ? btn(uiText('Kopēt'), 'dupTask', record.id, 'sm') : ''}
        ${allowDelete && !hasRetakes(record) ? (groupActive(record) ? `<span class="chip ok" data-tooltip="${E(uiText('Aktīvu nodarbību nevar dzēst. Vispirms spied „Beigt nodarbību”.'))}">${uiText('Aktīva')}</span>` : btn(uiText('Dzēst'), 'askDelete', record.id, 'sm ghost')) : ''}</div>`;
}
function retakeRows(record, match = () => true) {
    const rows = groupRetakes(record).map((r, i) => {
        if (!match(r)) return '';
        const on = r.id === workspace.activeId, label = uiText`Pārkārtojums ${i + 1}`;
        return uiText`<div class="taskrow retake-row ${on ? 'on' : ''}" data-retake-row="${E(r.id)}">
            <div><div class="card-sync-title"><h4>${label}</h4>${cardSyncButton(r)}</div>
                <div class="meta">${E(sessionStatus(r))} · ${r.subs?.length || 0} darbi · ${r.incidents?.length || 0} pārkāpumi</div></div>
            <div class="row">${btn(uiText('Uzdevuma QR'), 'grpQr', r.id, 'sm')}${btn(uiText('Rezultāti'), 'grpResults', r.id, 'sm primary')}
                ${groupActive(r) ? confirmBtn(uiText('Beigt nodarbību'), 'grpEnd', r.id, uiText('Jā, beigt'), 'sm') :
                    !hasRetakes(r) ? btn(uiText('Dzēst'), 'askDelete', r.id, 'sm ghost') : ''}</div>
        </div>`;
    }).join('');
    return rows ? uiText`<div class="tasklist session-list retake-list" role="group" aria-label="Grupas pārkārtojumi">${rows}</div>` : '';
}
function sessionRows(records, filtering = false) {
    return records.map(record => {
        const on = record.id === workspace.activeId;
        return uiText`<section class="task-session"><div class="taskrow session-row ${on ? 'on' : ''}"><div><div class="card-sync-title"><h3>${E(sessionLabel(record))}</h3>${cardSyncButton(record)}</div>
            <div class="meta">${E(sessionStatus(record))} · ${record.subs?.length || 0} darbi · ${record.incidents?.length || 0} pārkāpumi</div></div>
            ${taskRecordActions(record)}</div>
            ${retakeRows(record, filtering && !taskMatch(record) ? taskMatch : undefined)}</section>`;
    }).join('');
}
function cardSessionsPanel(cardId) {
    const sessions = groupSessions(cardId);
    return uiText`<section class="card"><h2>Grupu nodarbības</h2><div class="tasklist mt-s">
        ${sessions.length ? sessionRows(sessions) : uiText('<p class="muted">Šai kartītei vēl nav grupu nodarbību.</p>')}</div></section>`;
}
function tasksPage() {
    const filtering = tf.g || tf.s || tf.i || tf.q;
    const entries = cardFamilies().map(family => {
        const { card, sessions } = family;
        const matching = sessions.filter(groupTaskMatch);
        if (!matching.length && (sessions.length && filtering || !groupTaskMatch(card))) return '';
        const on = card.id === workspace.activeId && !card.cardId;
        const schools = card.cardTemplate || card.cardId ? '' : E([card.group, card.school || card.published?.school].filter(Boolean).join(' · '));
        const count = sessions.length ? uiText` · Nodarbības: ${sessions.length}` : '';
        const actions = card.cardId ? '' : taskRecordActions(card, true, !sessions.length);
        return uiText`<section class="task-family"><div class="taskrow ${on ? 'on' : ''}"><div><div class="card-sync-title"><h3>${E(card.title)}</h3>${cardSyncButton(card, !card.cardId)}</div>
            <div class="meta">${schools ? schools + ' · ' : ''}${card.refs.length} posmi${count}</div></div>${actions}</div>
            ${matching.length ? `<div class="tasklist session-list">${sessionRows(matching, filtering)}</div>` : ''}${retakeRows(card, filtering && !taskMatch(card) ? taskMatch : undefined)}</section>`;
    }).join('');
    return header(uiText('Visi uzdevumi'), uiText('Maršruta kartītes un to grupu nodarbības'), btn(icon('plus') + uiText('Jauna kartīte'), 'newTask', '', 'primary')) +
        taskFilterBar() + `<div class="tasklist">${entries || uiText('<p class="muted">Neviens uzdevums neatbilst filtram.</p>')}</div>` +
        uiText`<p class="note">Dzēšot nodarbību, tiek dzēsti tās rezultāti, incidenti un atslēga. Pirms dzēšanas lejupielādē rezultātus vai rezerves kopiju.</p>`;
}
function workspacePage() {
    const passwordPending = !!cloudPass;
    return header(uiText('Darba vide')) + (passwordPending ? cloudCard() + workspaceAccountCard() : workspaceAccountCard() + cloudCard()) + localWorkspaceImportCard();
}
function dataPage() {
    const n = Object.values(workspace.tasks).reduce((a, r) => a + (r.subs?.length || 0), 0);
    return routeMasterBackupIntro() + header(uiText('Dati un rezerves kopija'), cloudLinked() ? uiText('Šajā pārlūkā un šifrēti tavā Google Drive') : uiText('Viss glabājas tikai šajā pārlūkā'), btn(uiText('Darba vide'), 'page', 'workspace', 'ghost')) + uiText`<section class="card"><h2>Pārsūtīšana</h2><p class="muted">Uz citu savu ierīci, rezultātus kolēģim, kartīti kolēģim un saņemšana — vienuviet.</p><div class="row mt">${btn(icon('share') + uiText('Atvērt pārsūtīšanu'), 'page', 'move', 'primary')}</div></section>` +
        uiText`${workspaceAccount ? uiText('<details class="card"><summary>Vietējā rezerves kopija</summary>') : uiText('<section class="card"><h2>Rezerves kopija</h2>')}<p class="muted">Fails satur visus uzdevumus, atslēgas un rezultātus: ${Object.keys(workspace.tasks).length} uzdevumi, ${n} darbi, ~${storageSize()} KB. Ar to var atjaunot datus vai pārnest darba vidi uz citu datoru vai telefonu.</p>${usesAppleMobileBackup() ? uiText('<p class="hint">iPhone un iPad sistēmas izvēlnē izvēlies „Saglabāt mapē Faili”.</p>') : ''}<div class="row mt">${btn(uiText('Lejupielādēt kopiju'), 'backup', '', 'primary')}${fileDrop('backupFile', '.json,application/json', uiText('Ielādēt kopiju'), 'restore')}</div><p class="hint">${workspace.lastBackup ? uiText('Pēdējā kopija: ') + E(new Date(workspace.lastBackup).toLocaleString('lv-LV')) : uiText('Kopija vēl nav lejupielādēta.')} Glabā failu drošā vietā — ar to var atšifrēt izglītojamo iesniegumus.</p>${workspaceAccount ? '</details>' : '</section>'}` +
        uiText`<section class="card"><h2>Publiskā adrese</h2><p class="muted">Adrese, kas tiek ievietota uzdevuma QR. Parasti tā tiek noteikta automātiski.</p><div class="mt"><input id="base" value="${E(base)}" placeholder="https://cadet-tools.github.io/RouteCheck/"></div></section>` +
        uiText`<section class="card"><h2>Notīrīt pašreizējo darba vidi</h2><p class="muted">Dzēš pašreizējās darba vides vietējo kopiju šajā pārlūkā. Google Drive kopiju pārvaldi atsevišķi.</p><div class="row mt">${btn(uiText('Notīrīt darba vidi'), 'askDelete', '__all__', 'danger')}</div></section>`;
}
// Sinhronizācija starp ierīcēm (6.24): Google konts + šifrēta kopija lietotāja paša Drive.
const CLOUD_STATE = { ok: 'Sinhronizēts', busy: 'Sinhronizē…', auth: 'Jāpieslēdzas no jauna', offline: 'Bezsaistē — sinhronizēs, kad būs internets', error: 'Neizdevās sinhronizēt', pass: 'Jāievada sinhronizācijas parole', off: 'Izslēgta' };
function localWorkspaceImportCard() {
    if (!workspaceAccount || !localWorkspaceCopy()) return '';
    return uiText`<section class="card"><h2>Vietējie dati</h2>
        <p class="muted mt-s">Pievieno šajā pārlūkā lokāli saglabātās kartītes, rezultātus un atslēgas pašreizējam Google kontam. Vietējā kopija paliks pieejama.</p>
        <div class="row mt">${confirmBtn(uiText('Pievienot vietējos datus'), 'importLocalWorkspace', '', uiText('Jā, pievienot šim kontam'), 'primary')}</div>
    </section>`;
}
function cloudCard() {
    const intro = uiText('<p class="muted">Pieslēdzies ar savu Google kontu, un RouteCheck automātiski uzturēs vienādus datus visās tavās ierīcēs — datorā un telefonā. Kopija glabājas tavā Google Drive slēptajā lietotnes mapē un ir šifrēta ar tavu sinhronizācijas paroli: ne Google, ne rīka autors to izlasīt nevar.</p>');
    const msg = cloudMsg ? `<p class="cloud-msg ${cloudState === 'error' || cloudState === 'auth' || cloudState === 'pass' ? 'bad' : ''}" role="status">${E(cloudMsg)}</p>` : '';
    if (cloudPass) {
        const isNew = cloudPass.mode === 'new';
        const form = isNew
            ? (cloudPass.reset ? uiText('<p class="mt-s">Izveido <b>jaunu sinhronizācijas paroli</b>. Mākoņa kopija tiks aizstāta ar šīs ierīces datiem; pārējās ierīcēs pēc tam būs jāievada jaunā parole.</p>') : '') + uiText`<p class="mt-s"${cloudPass.reset ? ' hidden' : ''}>Mākonī vēl nav RouteCheck kopijas. Izveido <b>sinhronizācijas paroli</b> — to ievadīsi vienreiz katrā jaunā ierīcē. <b>Ja paroli aizmirsīsi, mākoņa kopiju atvērt nevarēs</b> (dati paliks ierīcēs un rezerves kopijās).</p><form id="cloudPassForm" class="cloud-form"><label for="cloudPass1">Sinhronizācijas parole (vismaz 8 simboli)</label><input id="cloudPass1" type="password" autocomplete="new-password" minlength="8" required><label for="cloudPass2">Atkārto paroli</label><input id="cloudPass2" type="password" autocomplete="new-password" minlength="8" required><div class="row mt">${'<button type="submit" class="primary">' + uiText('Izveidot un sinhronizēt') + '</button>'}${btn(uiText('Atcelt'), 'cloudCancel')}</div></form>`
            : uiText`<p class="mt-s">Mākonī jau ir tava RouteCheck kopija. Ievadi <b>sinhronizācijas paroli</b>, ko izveidoji pirmajā ierīcē.</p><form id="cloudPassForm" class="cloud-form"><label for="cloudPass1">Sinhronizācijas parole</label><input id="cloudPass1" type="password" autocomplete="current-password" required><div class="row mt">${'<button type="submit" class="primary">' + uiText('Atvērt un sinhronizēt') + '</button>'}${btn(uiText('Atcelt'), 'cloudCancel')}</div></form><details class="mt"><summary>Aizmirsi paroli?</summary><p class="hint">Var sākt no jauna: mākoņa kopija tiks aizstāta ar šīs ierīces datiem un jaunu paroli. Citu ierīču dati, kas vēl nav šeit, mākonī pazudīs (tie paliks pašās ierīcēs).</p>${btn(uiText('Sākt no jauna ar jaunu paroli'), 'cloudForgot', '', 'danger sm')}</details>`;
        return uiText`<section class="card cloud"><h2>Sinhronizācijas parole</h2><p class="muted">Google konts: <b>${E(cloud.email || '')}</b></p>${form}${msg}</section>`;
    }
    if (!workspaceAccount) return '';
    if (!cloudLinked()) return uiText`<section class="card cloud"><h2>Sinhronizācija starp ierīcēm</h2>${intro}<div class="row mt">${btn(icon('cloud') + uiText('Iestatīt Google Drive'), 'cloudConnect', '', 'primary')}</div>${CLOUD_ON ? '' : uiText('<p class="hint">Šajā RouteCheck versijā Google pieslēgšanās vēl nav iestatīta.</p>')}${msg}</section>`;
    const last = cloud.lastSync ? new Date(cloud.lastSync).toLocaleString(uiLanguage === 'en' ? 'en-GB' : 'lv-LV', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–';
    return uiText`<section class="card cloud"><h2>Sinhronizācija starp ierīcēm</h2><div class="cloud-status ${cloudState}"><span class="cloud-dot" aria-hidden="true"></span><b>${uiText(CLOUD_STATE[cloudState] || '')}</b></div><p class="muted mt-s">Google konts: <b>${E(cloud.email)}</b> · pēdējā sinhronizācija: ${E(last)}</p><p class="hint">Izmaiņas tiek nosūtītas dažas sekundes pēc tam, kad tās veiktas, un jaunākais tiek ielādēts, atverot rīku. Darbi, incidenti un atļaujas no visām ierīcēm tiek apvienoti.</p>${msg}<div class="row mt">${cloudState === 'auth' ? btn(uiText('Pieslēgties no jauna'), 'cloudSyncNow', '', 'primary') : btn(icon('refresh') + uiText('Sinhronizēt tagad'), 'cloudSyncNow', '', 'primary')}${btn(uiText('Atvienot šo ierīci'), 'cloudDisconnect', '', 'ghost')}</div></section>`;
}
// Interneta josla lasa esošo Drive stāvokli un pati nesāk sinhronizāciju.
function connectionDriveState(offline) {
    if (standalone || previewMode || presentWin || showingWorkspaceEntry() || (!cloudLinked() && !cloudPass)) return '';
    if (offline) return 'offline';
    if (cloudPass) return 'pass';
    return cloudState;
}
function cloudIndicatorLabel() {
    const action = cloudPass ? 'Darba vide' : cloudState === 'auth' ? 'Pieslēgties no jauna' : 'Sinhronizēt tagad';
    return uiText(action) + ' · ' + uiText(CLOUD_STATE[cloudState] || '');
}
function renderCloudIndicator() {
    updateConnectionStatus();
    scheduleCardSyncStatus();
    const el = typeof document !== 'undefined' && document.getElementById?.('cloudInd'); if (!el?.setAttribute) return;
    el.className = 'iconbtn ghost cloud-ind ' + cloudState;
    el.dataset.a = cloudPass ? 'page' : 'cloudSyncNow';
    if (cloudPass) el.dataset.v = 'workspace';
    else delete el.dataset.v;
    const label = cloudIndicatorLabel();
    el.setAttribute('aria-label', label);
    el.dataset.tooltip = label;
}
function aboutPage() {
    const tools = developerMode ? uiText`<section class="card">
        <h2 tabindex="-1" id="developerModeTitle">Esat izstrādātāja režīmā</h2>
        <p class="muted mt-s">Žurnālā ir līdz ${DIAGNOSTIC_LIMIT} pēdējām darbībām šajā pārlūkā, tostarp par uzdevumu sākšanu, pārsūtīšanu, saņemšanu un dzēšanu.</p>
        <p class="muted mt-s">Failā iekļauj arī kartīšu, atslēgu un gaidošo QR pašreizējo stāvokli. Pārbaudes laikā QR rinda paliek ierīcē.</p>
        <div class="row mt">${btn(uiText('Lejupielādēt darbību žurnālu'), 'diagnosticsExport', '', 'primary')}${btn(uiText('Izslēgt izstrādātāja režīmu'), 'developerOff')}</div>
    </section>` : '';
    return header(uiText('<button type="button" class="about-trigger" id="aboutTrigger" data-a="developerTap">Par rīku</button>'), uiText('RouteCheck — digitālā maršruta kartīte')) + tools +
        uiText`<section class="card about"><a href="${APP.url}" target="_blank" rel="noopener" class="about-logo" aria-label="${APP.developer}"><i class="cadet-mark lg" role="img" aria-label="${APP.developer}"></i></a><p class="lead">Nodarbību vadītājs izveido maršruta kartīti ar pareizajām atbildēm, izglītojamie to aizpilda savā telefonā, un darbi tiek saņemti un novērtēti ar QR kodiem — bez konta, servera un instalēšanas.</p><dl class="mt"><dt>Versija</dt><dd>${VERSION}</dd><dt>Izstrādātājs</dt><dd><a href="${APP.url}" target="_blank" rel="noopener">${APP.developer}</a></dd></dl><div class="row mt">${btn(uiText('Atvērt instrukciju'), 'page', 'help', 'primary sm')}</div></section>` +
        uiText`<section class="card"><h2>Kartītes un vērtēšana</h2><p class="mt-s">Sadaļā „Atļaujas” glabājas iesniegtu darbu labošanas pieprasījumi un izsniegšanas laiks.</p><p class="mt-s">Katrai kartītei ir savi vērtēšanas iestatījumi. Pārskats un Rezultāti rāda izvēlēto skalu. Sadaļā „Vērtēšana un laiks” vari koplietot kartīti ar tās vērtējumu un izvēlēties, vai izglītojamajam būs pieejams kalkulators un papīra kartītes skats.</p><p class="mt-s">Katrai kartītei ir savs nosaukums. Viena kartīte var būt pamats vairākām grupu nodarbībām ar saviem iestatījumiem un rezultātiem.</p><p class="mt-s">Katrai kartītei vari iestatīt atbilžu atklāšanas un labošanas limitus, rakstzīmju un visas atbildes redzamības laiku, kā arī bloķēšanu par vienādas atbildes atkārtošanu.</p></section>` +
        uiText`<section class="card"><h2>Saziņa</h2><p class="mt-s">Jautājumi, kļūdas vai ieteikumi par rīku: <a href="mailto:${APP.email}">${APP.email}</a></p></section>` +
        uiText`<section class="card"><h2>Interneta savienojums</h2><p class="mt-s">${connectionHelp}</p></section>` +
        uiText`<section class="card"><h2>Sinhronizācija ar Google Drive</h2>
            <p class="mt-s">Sinhronizācijas parole ir sadaļā „Darba vide”. Tur var arī pārslēgt darba vidi. Punktiņš pie kartītes rāda, vai jaunākā versija ir saglabāta šifrētajā Google Drive kopijā.</p>
            <p class="mt-s">Ja sinhronizācija ir ieslēgta un Google atļauja vēl ir derīga, RouteCheck pārbauda šifrēto kopiju, atverot darba vidi, un ik pēc 15 sekundēm, kamēr skats ir redzams.</p>
            <p class="mt-s">Bezsaistē darbs saglabājas šajā pārlūkā. Kad internets atgriežas, sinhronizācija atsākas. Ja Google atļauja ir beigusies, pieslēdzies vēlreiz ar mākoņa pogu.</p>
            <div class="row mt">${btn(uiText('Darba vide'), 'page', 'workspace', 'sm')}</div></section>` +
        uiText`<section class="card"><h2>Dati un drošība</h2><ul class="mt-s"><li>Uzdevumi, atslēgas un rezultāti glabājas šajā pārlūkā. Ja ieslēdz sinhronizāciju, šifrēta kopija glabājas tavā Google Drive; citos serveros nekas netiek sūtīts.</li><li>Izglītojamā iesniegums ir šifrēts. To atver ierīcē, kurā ir šā uzdevuma atslēga.</li><li>Uzdevuma QR no pareizajām atbildēm iekļauj tikai tos laukus, kurus nodarbību vadītājs atzīmējis kā dotus.</li><li>Laiks grupai tiek ņemts no servera pulksteņa, nevis no telefoniem.</li><li>Godīgas izpildes aizsardzība attur no krāpšanās, bet tīmekļa lapa nevar pilnībā bloķēt telefona ekrānuzņēmumus vai otru ierīci. Reģistrētos notikumus izvērtē nodarbību vadītājs.</li></ul><p class="mt-s">${privacyControl()}</p></section>`;
}
// Instrukcija nodarbību vadītājam pašā rīkā. Soļi ir patiesa secība, tāpēc numurēti.
function helpPage() {
    const sec = (t, items, ordered = true) => `<section class="card"><h2>${t}</h2><${ordered ? 'ol' : 'ul'} class="guide mt-s">${items.map(x => `<li>${x}</li>`).join('')}</${ordered ? 'ol' : 'ul'}></section>`;
    const go = (p, l) => btn(l, 'page', p, 'sm ghost');
    return header('Instrukcija', uiText('Kā novadīt nodarbību ar RouteCheck')) +
        sec(uiText('Pirms nodarbības'), [
            uiText`<b>Izveido kartīti.</b> Izvēlies „Izveidot” → „Jauna kartīte” un ievadi unikālu nosaukumu. Telefonā kartītes izvēle un poga „Izveidot” ir virs apakšējās izvēlnes. ${go('tasks', uiText('Visi uzdevumi'))}`,
            uiText('Sinhronizācijas parole ir sadaļā „Darba vide”. Tur var arī pārslēgt darba vidi. Punktiņš pie kartītes rāda, vai jaunākā versija ir saglabāta šifrētajā Google Drive kopijā.'),
            uiText('Ja Google Drive ir pieslēgts, dzeltena interneta josla rāda sinhronizāciju vai gaidīšanu. Sarkana josla rāda savienojuma vai sinhronizācijas kļūdu. Lai sinhronizētu uzreiz, spied mākoņa pogu galvenē.'),
            uiText('Telefonā pārslēdz izvēlnes sadaļas ar bultiņām vai velc sarakstu uz sāniem. Ar pogu „Atpakaļ” vai pavelkot no satura kreisās malas pa labi vari atgriezties iepriekšējā skatā.'),
            uiText('Kartītes un grupu nodarbības izvēlnēs ir sadalītas pēc statusa. Pieskaries ārpus izvēlnes vai vēlreiz tās laukam, lai to aizvērtu.'),
            uiText`<b>Ievadi pareizās atbildes.</b> Izvēlies, cik ciparu jāievada katrā koordinātu laukā. Direkcijas leņķus ievadi grādos un attālumu metros. Posmus pievieno ar „+ Pievienot posmu”, katrā rindā ir zaļais „+” (ievietot aiz) un sarkanais „×” (dzēst). Atbildes aizmiglotas projektora dēļ — „Rādīt atbildes” tās parāda. ${go('editor', uiText('Maršruta kartīte'))}`,
            uiText`<b>Maršruts ar atkārtotiem punktiem.</b> Ja maršruts atgriežas tajā pašā punktā, lieto vienādu nosaukumu, piemēram, A → B → C → A. Izglītojamā ievadītās A koordinātes aizpildīsies arī finišā.`,
            uiText`<b>Iestati vērtēšanu un laiku.</b> Katrai kartītei izvēlies AP/DA/NA, 10 ballu skalu, abus vai tikai procentus. Norādi sliekšņus, punktus, pielaides un darba laiku. Sadaļā „Rīki izglītojamajam” vari izslēgt kalkulatoru vai papīra kartītes skatu. ${go('settings', uiText('Vērtēšana un laiks'))}`,
            uiText`<b>Iestati atbilžu lauku limitus.</b> Sadaļā „Vērtēšana un laiks” nosaki atklāšanas un labošanas reizes un redzamības ilgumu. Ja izglītojamais lūdz atļauju labot bloķētu lauku, noskenē incidenta QR un izsniedz atbloķēšanas QR vienam papildu labojumam.`,
            uiText`<b>Pārbaudi kā izglītojamais.</b> Ar „Simulācijas QR telefonam” atver aktīvo kartīti telefonā. Simulācijā vari izlaist pamācību, pāršķirt posmus ar tukšiem laukiem un izmēģināt iesnieguma QR. ${go('student', uiText('Izglītojamā skats'))}`,
            uiText`Izvēlies „Reāla izpilde”, lai pārbaudītu visu darba gaitu ar izglītojamā uzdevuma prasībām. Izvēlēto režīmu izmanto arī QR telefonam.`,
            uiText`<b>Rādi uzdevuma QR.</b> Ieraksti, kas pildīs (kurss vai grupa). Posmus var mainīt, kamēr neviens nav iesniedzis darbu un laiks nav sākts; pēc tam — atbildes, pielaides un vērtēšanu var, posmu skaitu ne (izveido kopiju).`]) +
        sec(uiText('Nodarbībā'), [
            uiText('Ja dalies ar uzdevuma saiti, izglītojamais to var ielīmēt RouteWrite sākuma ekrānā.'),
            uiText`<b>Uzdevuma QR → Sākt laiku.</b> Darbs visiem sāksies apaļā minūtē pēc sagatavošanās laika un beigsies vienlaikus. Rādi QR pilnā ekrānā uz projektora. ${go('qr', uiText('Uzdevuma QR'))}`,
            uiText`<b>Izglītojamie noskenē QR</b>, iziet pamācību un ieraksta vārdu. Sākuma brīdī kartīte atveras visiem. Kas noskenē vēlāk, tam paliek mazāk laika.`,
            uiText`<b>Saņem darbus.</b> Ieslēdz kameru, un izglītojamie pēc kārtas parāda iesnieguma QR. Katrs darbs uzreiz parādās sarakstā ar rezultātu. ${go('transfer', uiText('Saņemt darbus'))}`,
            uiText('Ja pārlūks liedz piekļuvi kamerai, atļauj to pārlūka vai ierīces iestatījumos un spied „Atsākt”. Saņemšanas skatā var arī izvēlēties „Nolasīt no attēla”.'),
            uiText`<b>Grupas:</b> Sadaļā „Uzdevuma QR” → „Grupas” pievieno katru grupu (nosaukums, skola, sagatavošanās un darba laiks). Nodarbībā spied „Sākt” — QR parādās uzreiz, laiks iet. Pie grupas ir „Rādīt QR”, „Prezentācija” (jaunā logā), „Rezultāti” un „Beigt nodarbību”. Aktīvu grupu nevar dzēst; dzēšanai jāapstiprina ar slīdni un kodu.`]) +
        sec(uiText('Pārņem aktīvu nodarbību'), [
            uiText`Kolēģim sūti „Kartīti kolēģim” → „Kopīgu nodarbību”. Savai ierīcei izmanto „Uz savu citu ierīci”. Izglītojamie turpina ar to pašu uzdevuma QR. ${go('move', uiText('Pārsūtīšana'))}`,
            uiText`Ja kodi gaida atslēgas, atver „Saņemt darbus” → „Gaida apstrādi” un ielādē sākotnējo rezerves kopiju. Rīks mēģinās apstrādāt saglabātos kodus.`,
            uiText`Rezultāti katrā ierīcē tiek saglabāti atsevišķi. Pēc nodarbības savāc abas rezultātu kopas galvenajā ierīcē. Skenēšanas žurnālā „Dzēst rezultātu” pēc apstiprināšanas ļauj noņemt konkrēto darbu un to noskenēt vēlreiz.`]) +
        sec(uiText('Koplieto kartīti ar vērtējumu'), [
            uiText`Sadaļā „Vērtēšana un laiks” spied „Koplietot kartīti ar vērtējumu”. Izvēlies „Tikai kartīti” un izveido saiti vai failu ar paroli. Kolēģis saņems kartītes atbildes, vērtēšanas skalu, sliekšņus, punktus un pielaides.`,
            uiText`Kolēģis atver saiti vai ievieto failu sadaļā „Pārsūtīšana”, ievada paroli un publicē kopiju ar savu QR.`]) +
        sec(uiText('Ja darbs tiek apturēts'), [
            uiText`Kopēšana, ielīmēšana, drukāšana, ekrānuzņēmuma taustiņš datorā vai pārāk daudz iziešanu no lapas aptur izglītojamā darbu. Izglītojamā telefons atskaņo trauksmes signālu un pēc tam maigus pīkstienus, līdz tu darbu atbloķē — tā apturētu darbu var sadzirdēt klasē.`,
            uiText`Apturētā skatā redzams iemesls. Noskenē izglītojamā incidenta QR sadaļā „Saņemt darbus”. Skenēšanas žurnālā spied „Atvērt incidentu” vai atver ${go('incidents', uiText('Pārkāpumi'))}.`,
            uiText`Ja atļauj turpināt, spied „Atļaut turpināt” un parādi QR tieši šim izglītojamajam. Katram incidentam vajag savu atbloķēšanas QR. Atbildes saglabājas, bloķējuma laiks tiek pieskaitīts.`]) +
        sec(uiText('Pēc nodarbības'), [
            uiText`<b>Rezultāti.</b> Pārskatā un Rezultātos redzams izvēlētais vērtēšanas veids. Atlasot tabulas šūnu, vari salīdzināt ievadīto vērtību ar pareizo atbildi. Koordinātes ir sadalītas X un Y grupās. Lejupielādē CSV (atveras Excel) vai drukā. ${go('review', uiText('Rezultāti'))}`,
            uiText('Izvēlies norādi sadaļā „Kam pievērst uzmanību”, lai līdzās apskatītu sakritušās atbildes vai žurnāla ierakstus.'),
            uiText('Rezultātos pie izglītojamā vārda redzama saite uz iesniegtu pārkārtojumu. Virs tabulas vari pārslēgt mēģinājumus vai salīdzināt mainītās atbildes.'),
            uiText`<b>Parādi izglītojamajam vērtējumu.</b> Spied „Rādīt rezultātu izglītojamajam” konkrētajā darbā vai „Rādīt rezultātus prezentācijā” kopskatā. Izglītojamais noskenē savu rezultāta QR tajā pašā pārlūkā, kurā pildīja kartīti.`,
            uiText('Ja izglītojamais lūdz labot iesniegumu, noskenē atļaujas pieprasījuma QR sadaļā „Saņemt darbus”. Sadaļā „Atļaujas” izvēlies „Atļaut labot iesniegumu” un parādi atļaujas QR. Labošanai ir 3 minūtes no atļaujas nolasīšanas.'),
            uiText('Iesnieguma QR ir pieejams desmit minūtes. Kopsavilkums ir pieejams desmit minūtes no pirmās saņemšanas tajā pašā pārlūkā.'),
            uiText`<b>Rezerves kopija:</b> ja vajadzīgs fails, lejupielādē to sadaļā „Dati un kopija”. iPhone un iPad izvēlies „Saglabāt mapē Faili”. Ar kopiju var atjaunot datus vai pārnest tos uz citu datoru. ${go('data', uiText('Dati un kopija'))}`]) +
        sec(uiText('Svarīgi zināt'), [
            uiText('Maini saskarnes valodu sadaļā „Iestatījumi”. Izglītojamais valodu var izvēlēties sadaļā „Par rīku” pirms darba sākšanas.'),
            uiText`Bez Google Drive sinhronizācijas dari darbu šajā pārlūkā un saglabā rezerves kopijas failu. Ar Drive sinhronizāciju šifrētā kopija ir pieejama citās ierīcēs ar to pašu Google kontu un sinhronizācijas paroli.`,
            uiText`Rezerves kopijas fails satur atslēgas un izglītojamo rezultātus — glabā to drošā vietā.`,
            uiText`Telefona ekrānuzņēmumu neviena tīmekļa lapa nobloķēt nevar. Ūdenszīme ar izglītojamā vārdu un darba kodu ļauj noskaidrot, kura darbs redzams attēlā.`,
            uiText`Kopīgā datorā vietējo kopiju vari noņemt sadaļā „Dati un kopija” ar pogu „Notīrīt darba vidi”.`], false);
}
function menuPage() { return header(uiText('Izvēlne')) + NAV().map(([g, items]) => `<section class="card"><h2>${g}</h2><div class="stack mt-s">${items.map(navButton).join('')}</div></section>`).join('') + uiText`<section class="card"><h2>Tēma</h2><div class="row mt-s">${btn(icon(themePref() === 'auto' ? 'auto' : document.documentElement.dataset.theme === 'light' ? 'sun' : 'moon') + (STYLES.find(x => x[0] === themePref())?.[1] || ''), 'theme')}${btn('Visi stili', 'page', 'prefs', 'ghost')}</div></section>`; }

async function startHandScan() {
    await openScanOverlay({ title: uiText('Saņemt pārnesi'), hint: uiText('Turi kameru pret otras ierīces ekrāna QR'), onCode: async v => {
        const r = takeHandPart(v); if (!r) { beep(false); scanFlash('bad', uiText('Nav pārneses QR'), uiText('Otrā ierīcē atver „Pārsūtīšana” → „Rādīt QR un kodu”.')); return; }
        scanProgress(r.got, r.n); scanState('live', uiText`Saņemtas ${r.got} no ${r.n} daļām`);
        if (r.done) { beep(true); notice = uiText('Visas daļas saņemtas. Ieraksti kodu no datora ekrāna.'); closeScanOverlay(); setTimeout(() => $('handPin')?.focus(), 50); }
    } });
}

// Kolonnas vērtēšanas slēdzis: vērtē, ja ieslēgts un ir ievadītas pareizās atbildes.
function gtag(k, wide = false) {
    if (given[k]) return `<span class="gtag given" data-gcol="${k}">dots</span>`;
    const off = !!cfg.gradeOff?.[k], has = refs.some(r => String(r?.[k] ?? '').trim()), lock = settingsLocked();
    const label = off ? uiText('nevērtē') : uiText('vērtē');
    const tip = lock ? uiText('Darbs jau sākts — mainīt nevar') : off ? uiText('Pieskaries, lai vērtētu šo kolonnu') : has ? uiText('Pieskaries, lai šo kolonnu nevērtētu') : uiText('Vērtēs, kad ievadīsi pareizās atbildes. Pieskaries, lai nevērtētu');
    return `<button type="button" class="gtag ${off ? 'off' : has ? 'on' : 'wait'}${wide ? ' wide' : ''}" data-a="gradeToggle" data-v="${k}" data-gcol="${k}" data-tooltip="${tip}" aria-pressed="${off ? 'false' : 'true'}" ${lock ? 'disabled' : ''}><span class="gdot"></span>${label}</button>`;
}

// Pareizo atbilžu aizmiglošana redaktorā (ekrāns var būt dublēts uz projektora).
// Pēc noklusējuma aizmiglots; „Rādīt atbildes” atklāj uz 2 minūtēm.
let showAnswers = false, showAnsTimer = null;
function toggleAnswers() {
    showAnswers = !showAnswers; clearTimeout(showAnsTimer);
    if (showAnswers) showAnsTimer = setTimeout(() => { showAnswers = false; if (page === 'editor') render(); }, 120000);
}

// ---------- Izglītojamā skats: simulēta ierīce ----------
// Iekšā īsta izglītojamā lapa (iframe ar ?preview=1) dabiskajā izmērā, samazināta, lai ietilpst ekrānā.
let previewDevice = 'phone';
let previewOffline = false;
function syncPreviewConnection() {
    $('devFrame')?.contentWindow?.postMessage({ routeCheckOffline: previewOffline }, location.origin);
}
function togglePreviewConnection(button) {
    previewOffline = !previewOffline;
    button.setAttribute('aria-checked', String(!previewOffline));
    syncPreviewConnection();
}
const DEVICES = { phone: { w: 390, h: 844, label: uiText('Telefons'), note: 'iPhone, 390 × 844' }, desktop: { w: 1280, h: 800, label: uiText('Dators'), note: 'Dators, 1280 × 800' } };
// Izglītojamā skata simulācija: situācija nosaka arī simulēto laiku (sim=…), iframe to izspēlē (sc=…). Nekas netiek saglabāts.
let previewScene = 'start';
let previewRules = 'simulation';
const SCENE_GROUPS = [['before', uiText('Pirms darba')], ['during', uiText('Darba laikā')], ['after', uiText('Pēc darba')]];
// [grupa, nosaukums, laiks, vajag darba laiku, izglītojamais redz, tu dari, kad tas notiek]
const SCENES = {
    wait: ['before', uiText('Gaida sākumu'), 'wait', true, uiText('Atpakaļskaitīšanu līdz kopējam sākumam; pa to laiku ieraksta vārdu, grupu un izvēlas nodarbību vadītāju. Kartīti vēl aizpildīt nevar.'), uiText('Pārliecinies, ka visi ir šajā ekrānā un izvēlējušies tevi. Darbs sāksies visiem vienlaikus.'), uiText('Kad QR parādīts ar sagatavošanās laiku — līdz sākuma brīdim.')],
    start: ['during', uiText('Pamācība un vārds'), 'run', false, uiText('Īsu pamācību, tad vārdu, grupu, nodarbību vadītāju un „Sākt darbu”.'), uiText('Seko, lai visi atver pareizo QR un izvēlas pareizo nodarbību vadītāju.'), uiText('Uzreiz pēc uzdevuma QR noskenēšanas.')],
    work: ['during', uiText('Pilda kartīti'), 'run', false, uiText('Kartīti ar punktiem (Starts, KP…, Finišs), augšā laiku un progresu.'), uiText('Nekas nav jādara. Atbildes tavā ekrānā ir aizmiglotas.'), 'Visu darba laiku.'],
    incident: ['during', uiText('Iziet no lapas → bloķē'), 'run', false, uiText('Sarkanu „!” un „Darbs apturēts”, incidenta QR un skaņas signālu.'), uiText('Atver „Saņemt darbus”, noskenē incidenta QR un izlem — atbloķēt (parādi atbloķēšanas QR) vai nē.'), uiText('Ja stingrajā režīmā izglītojamais aiziet no lapas, kopē vai ielīmē.')],
    foreign: ['during', uiText('Cita izglītojamā QR → bloķē'), 'run', false, uiText('„Darbs apturēts”: cita izglītojamā iesnieguma QR atvēršana nav atļauta, ierīce bloķēta. Skan signāls.'), uiText('Noskenē incidenta QR un noskaidro, kāpēc izglītojamais atvēra cita darbu. Atbloķē tikai ar savu atbloķēšanas QR.'), uiText('Tikai darba laikā: darbs sākts, vēl nav iesniegts un laiks nav beidzies (kartītei bez laika — 3 h no sākuma).')],
    ended: ['after', uiText('Laiks beidzies'), 'end', true, uiText('Ziņu, ka laiks beidzies; aizpildīto var iesniegt.'), uiText('Savāc iesniegumus („Saņemt darbus”). Ja vajag — pagarini laiku.'), uiText('Kad pienāk darba beigu laiks.')],
    sent: ['after', uiText('Iesniegts'), 'run', false, uiText('Iesnieguma QR un aicinājumu to parādīt nodarbību vadītājam.'), uiText('Atver „Saņemt darbus” un noskenē QR — darbs nonāk rezultātos.'), uiText('Pēc „Iesniegt”.')],
    feedback: ['after', uiText('Rezultāta kods'), 'run', false, uiText('Savu rezultātu: procents ar atzīmi, cik lauku precīzi / pielaidē / kļūdas / tukši, sadalījumu pa lauku veidiem un posmus, kuros jāpārbauda (koordinātēm — vai nepareizs X, Y vai abi; leņķim un attālumam — aptuvena novirze), kā arī skaidrojumu, ko nozīmē „pielaidē”. Pareizās atbildes netiek rādītas. Kopsavilkums ir pieejams desmit minūtes no pirmās saņemšanas tajā pašā pārlūkā.'), uiText('Rezultātos atver izglītojamā darbu → „Rādīt rezultātu izglītojamajam” (vai „Rezultāti izglītojamajiem” visiem pēc kārtas). Izglītojamais to noskenē savā telefonā, tajā pašā pārlūkā, kurā pildīja darbu.'), uiText('Kad tu parādi izglītojamā rezultāta kodu (pēc darba, piem., konsultācijā).')],
    foreignAfter: ['after', uiText('Cita izglītojamā QR → brīdina'), 'run', false, uiText('Dzeltenu brīdinājumu „Šis ir cita izglītojamā iesniegums — to var atvērt tikai nodarbību vadītājs”. Ierīce netiek bloķēta.'), uiText('Nekas nav jādara — izglītojamais vienkārši apskatījās kodu.'), uiText('Pēc iesniegšanas, pēc darba laika beigām vai citā dienā.')]
};
async function phoneSimulationLink() {
    const url = new URL(location.pathname, location.href);
    url.search = 'preview=1&demo=1';
    if (previewRules === 'real') url.searchParams.set('real', '1');
    url.hash = 'sim=' + await packObj(draftTask());
    return url.href;
}
async function showPhoneSimulationQR() {
    const url = await phoneSimulationLink(), dialog = $('phoneSimulationQR');
    const instructions = previewRules === 'real'
        ? uiText('Noskenē kodu ar telefonu un izmēģini aktīvo kartīti ar īstā uzdevuma pārbaudēm. Iesniegums būs testa darbs.')
        : uiText('Noskenē kodu ar telefona kameru. Simulācijā vari izlaist pamācību. Ja kartīte nav pabeigta, iesniegšanu apstiprini ar slīdni.');
    dialog.innerHTML = uiText`<div class="section-title"><h2 id="phoneSimulationTitle">Simulācija telefonā</h2><form method="dialog"><button class="iconbtn ghost" aria-label="Aizvērt" autofocus>${icon('x')}</button></form></div>
        <p>${instructions}</p>
        <div class="qr"><canvas aria-label="Simulācijas QR kods"></canvas></div><div class="row"><a class="btn" href="${E(url)}" target="_blank" rel="noopener">Atvērt simulāciju</a></div>`;
    const canvas = dialog.querySelector('canvas');
    try { drawQR(url, canvas, 360); }
    catch { canvas.replaceWith(document.createTextNode(uiText('Kartīte ir par lielu vienam QR. Izmanto simulācijas saiti.'))); }
    dialog.showModal();
}
function devicePage() {
    const d = DEVICES[previewDevice], lim = +(publicTask?.limit || cfg.limit) || 0;
    const real = previewRules === 'real';
    if (!SCENES[previewScene] || (SCENES[previewScene][3] && !lim)) previewScene = 'start';
    const sc = SCENES[previewScene];
    const exercise = real ? 'real=1' : `sim=${sc[2]}&sc=${previewScene}`;
    const src = `${location.pathname}?preview=1&d=${previewDevice}&${exercise}&offline=${+previewOffline}&t=${Date.now()}`;
    const tog = Object.entries(DEVICES).map(([k, v]) => `<button type="button" class="${previewDevice === k ? 'on' : ''}" data-a="device" data-v="${k}" aria-pressed="${previewDevice === k}">${icon(k === 'phone' ? 'phone' : 'monitor')}${v.label}</button>`).join('');
    const rules = uiText`<div class="dev-toggle" role="group" aria-label="Izpildes režīms">${[['simulation', uiText('Simulācijas vide')], ['real', uiText('Reāla izpilde')]].map(([mode, label]) => `<button type="button" class="${previewRules === mode ? 'on' : ''}" data-a="previewRules" data-v="${mode}" aria-pressed="${previewRules === mode}">${label}</button>`).join('')}</div>`;
    const network = uiText`<button type="button" class="dev-network" role="switch" aria-label="Internets simulācijā" aria-checked="${!previewOffline}" data-a="deviceInternet"><span class="dev-network-track" aria-hidden="true"><span>5G</span><span>${icon('airplane')}</span></span></button>`;
    const chrome = previewDevice === 'phone'
        ? `<div class="dev-status"><b id="devClock">${clockHM(Date.now())}</b><span class="dev-island"></span>${network}</div><div class="dev-url">🔒 ${E(location.host || 'cadet-tools.github.io')}</div>`
        : `<div class="dev-bar"><span class="dots"><i></i><i></i><i></i></span><div class="dev-url">🔒 ${E((location.host || 'cadet-tools.github.io') + location.pathname)}#task=…</div>${network}<b id="devClock">${clockHM(Date.now())}</b></div>`;
    const groups = SCENE_GROUPS.map(([g, title]) => `<div class="sim-group"><h3>${title}</h3>${Object.entries(SCENES).filter(([, v]) => v[0] === g).map(([k, v]) => {
        const off = v[3] && !lim; return `<button type="button" class="sim-opt ${previewScene === k ? 'on' : ''}" data-a="scene" data-v="${k}" aria-pressed="${previewScene === k}" ${off ? uiText('disabled data-tooltip="Kartītei nav darba laika"') : ''}>${E(v[1])}${off ? '<small>nav darba laika</small>' : ''}</button>`; }).join('')}</div>`).join('');
    const sound = ['incident', 'foreign'].includes(previewScene);
    const title = real ? uiText('Reāla izpilde') : sc[1];
    const realHint = uiText('Izpildi pamācību, norādi dalībnieka datus un iesniedz kartīti ar tām pašām pārbaudēm kā izglītojamais.');
    const sceneInfo = real ? `<p>${realHint}</p>` : uiText`<dl><dt>Kad notiek</dt><dd>${sc[6]}</dd><dt>Izglītojamais redz</dt><dd>${sc[4]}</dd><dt>Tu dari</dt><dd>${sc[5]}</dd></dl>
        ${sound ? uiText('<p class="muted small">Ja pārlūks bloķē incidenta skaņu, pieskaries simulētās ierīces ekrānam.</p>') : ''}
        ${btn(icon('bell') + uiText('Pārbaudīt skaņas signālu'), 'alarmTest', '', 'sm')}`;
    return header(uiText('Izglītojamā skats'), real ? '' : uiText('Izvēlies situāciju — ierīcē redzēsi tieši to, kas pēkšņi parādās izglītojamā ekrānā.'),
        rules + uiText`<div class="dev-toggle" role="group" aria-label="Ierīce">${tog}</div>` + btn(icon('refresh') + uiText('Sākt no jauna'), 'deviceReload', '', '') + btn(icon('qr') + uiText('Simulācijas QR telefonam'), 'showPhoneSimulation', '', '')) +
        uiText`<div class="sim ${previewDevice === 'desktop' ? 'desk' : ''} ${real ? 'real-preview' : ''}">${real ? '' : uiText`<aside class="sim-panel" aria-label="Situācija">${groups}</aside>`}
        <div class="sim-side"><div class="sim-info"><h3>${E(title)}</h3>${sceneInfo}
        <p class="muted small sim-note">${d.note}. ${lim ? uiText`Darba laiks ${lim} min; simulācija nemaina īsto QR un laiku.` : uiText('Kartītei nav darba laika.')} Testa darbs netiek saglabāts. ${publicTask ? '' : uiText('Uzdevums vēl nav publicēts — izglītojamie to redzēs pēc QR parādīšanas.')}</p></div></div>` +
        uiText`<div class="dev-stage" id="devStage"><div class="device ${previewDevice}" id="devBox" style="--dw:${d.w}px;--dh:${d.h}px"><div class="dev-screen">${chrome}<div class="dev-view"><iframe id="devFrame" allow="autoplay; camera" src="${src}" aria-label="Izglītojamā skats: ${d.label}" style="width:${d.w}px;height:${d.h - (previewDevice === 'phone' ? 98 : 44)}px"></iframe></div></div></div></div></div>`;
}
// Mērogo ierīci, lai tā ietilpst pieejamajā platumā un ekrāna augstumā.
function fitDevice() {
    const st = document.getElementById?.('devStage'), box = document.getElementById?.('devBox'); if (!st?.getBoundingClientRect || !box?.style || typeof innerHeight === 'undefined') return;
    const d = DEVICES[previewDevice], pad = previewDevice === 'phone' ? 28 : 16, W = d.w + pad, H = d.h + pad + (previewDevice === 'desktop' ? 0 : 0);
    const top = st.getBoundingClientRect().top, availH = Math.max(420, innerHeight - Math.max(top, 80) - 24), availW = st.clientWidth;
    const k = Math.min(1, availW / W, previewDevice === 'phone' ? availH / H : 1);
    box.style.transform = `scale(${k})`; st.style.height = Math.ceil(H * k) + 'px';
}
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', () => fitDevice());

// Nodarbību vadītāju saraksts (6.8): katrs savā lauciņā, pievienot / dzēst pa vienam / dzēst visus.
// scope 'card' — šīs kartītes saraksts izglītojamā izvēlnei; 'def' — noklusējums jaunām kartītēm (Iestatījumi).
function insArr(scope) { return scope === 'card' ? (cfg.instructors ||= []) : (workspace.insDefault ||= []); }
function insEditor(scope) {
    const list = insArr(scope), lock = scope === 'card' && settingsLocked();
    const rows = list.map((v, i) => uiText`<div class="ins-row"><span class="ins-av" aria-hidden="true">${E(initials(v) || '?')}</span><input id="ins-${scope}-${i}" data-ins="${scope}:${i}" value="${E(v)}" maxlength="60" placeholder="Vārds Uzvārds vai V. Uzvārds" autocomplete="off" aria-label="${i + 1}. nodarbību vadītājs" ${lock ? 'readonly' : ''}>${lock ? '' : uiText`<button type="button" class="ins-del" data-a="insDel" data-v="${scope}:${i}" aria-label="Dzēst nodarbību vadītāju ${E(v || i + 1)}" data-tooltip="Dzēst">${icon('x')}</button>`}</div>`).join('');
    const title = scope === 'card' ? uiText('Nodarbību vadītāji izglītojamā izvēlnei') : uiText('Nodarbību vadītāju saraksts jaunām kartītēm');
    const hint = scope === 'card' ? (lock ? uiText('Darbs jau sākts — sarakstu var mainīt nākamajai grupai.') : uiText('Izglītojamais izvēlas nodarbību vadītāju no šī saraksta (vai ieraksta citu). Ja saraksts tukšs — ieraksta pats. Saraksts tiek atcerēts jaunām kartītēm.')) : uiText('Jaunai kartītei šis saraksts tiek ielikts automātiski; atsevišķai kartītei to var mainīt kartītes redaktorā.');
    return `<div class="ins-ed"><div class="ins-top"><b>${title}</b><span class="chip">${list.filter(x => x.trim()).length}</span></div>${rows ? `<div class="ins-list">${rows}</div>` : uiText`<p class="muted small mt-s">Saraksts ir tukšs.</p>`}${lock ? '' : `<div class="row mt-s">${btn(icon('plus') + uiText('Pievienot nodarbību vadītāju'), 'insAdd', scope, 'sm primary')}${list.length > 1 ? confirmBtn(uiText('Dzēst visus'), 'insClear', scope, uiText`Jā, dzēst visus (${list.length})`) : ''}</div>`}<p class="hint">${hint}</p></div>`;
}
function insChanged(scope) {
    if (scope === 'card') { cfg.instructors = cfg.instructors.map(x => String(x).slice(0, 60)); workspace.insDefault = cfg.instructors.filter(x => x.trim()); syncPublic(); }
    saveWorkspace();
}
