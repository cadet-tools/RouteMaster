const legacyKeyboardEvent = e => e.type === 'Tastatūra aizvērta ar tastatūras pogu, nevis ar rīka logo';
const reviewEventText = e => legacyKeyboardEvent(e) ? uiText('Lauks zaudēja fokusu. Iemesls nav zināms (informatīvi).') : uiMessage(e.type);
const isInfo = e => legacyKeyboardEvent(e) || /^Pamācība|Darbs atvērts no jauna|informatīvi|Laiks beidzās|Darbs sākts|Nodarbību vadītājs atbloķēja|Nodarbību vadītājs atļāva iesniegtā darba labošanu|Instruktors atbloķēja|Izgāja no darba lapas \(/.test(e.type);
const flagged = s => (s.events || []).filter(e => !isInfo(e));
const durText = s => s.dur == null ? '–' : fmtTime(s.dur);
const pts = n => String(n).replace('.', ',');
function resultValue(k, value) {
    const text = String(value ?? '');
    if (isCoordinateField(k) && COORD_DIGITS.includes(text.length) && validCoordinate(text, text.length)) {
        const half = text.length / 2;
        return text.slice(0, half) + '\u00a0' + text.slice(half);
    }
    return E(text.trim() ? text : '–');
}
function showResultDetail(value, cell) {
    const [row, key] = value.split(':'), i = Number(row);
    const c = evaluate(refs[i], subs[active].answers[i] || {}, key);
    const label = fields.find(([k]) => k === key)[1];
    const numberClass = isCoordinateField(key) ? ' class="rs-coordinate mono"' : '';
    document.querySelector('.rs-table [aria-current="true"]')?.removeAttribute('aria-current');
    cell.setAttribute('aria-current', 'true');
    $('detail').innerHTML = uiText`<div class="rs-compare-heading"><span class="chip">${E(seg(i))}</span><h3>${E(label)}</h3></div>
        <dl class="rs-compare-values">
            <div><dt>Ievadīts</dt><dd${numberClass}>${resultValue(key, c.v)}</dd></div>
            <div><dt>Pareizi</dt><dd${numberClass}>${resultValue(key, c.p)}</dd></div>
            <div><dt>Vērtējums</dt><dd class="rs-compare-status ${cellTone(i, key, c)}">${E(c.why)}</dd></div>
        </dl>${resultReason(i, key, c)}`;
}
// 6.19: tas pats iemesls, ko izglītojamais redz savā kopsavilkumā par šo lauku.
// Lauka kods tāds pats kā izglītojamā kopsavilkumā (vajadzīgs krāsai „neprecīzi” un iemeslam).
function cellCode(i, key, c) { return fbCode(c, key, coordinateDigits(cfg.coordDigits), { from: { p: refs[i]?.from }, to: { p: refs[i]?.to } }, refs[i] ? toler(refs[i]) : null); }
const cellTone = (i, key, c) => c.s === 'bad' && fbImprecise(cellCode(i, key, c)) ? 'imp' : c.s;
function resultReason(i, key, c) {
    if (c.s !== 'bad' && c.s !== 'near') return '';
    const digits = coordinateDigits(cfg.coordDigits), t = toler(refs[i]);
    const code = cellCode(i, key, c);
    const short = fbText(code, key, [+t.x, +t.y, +t.angle, distTol(t)], digits);
    const box = fbExplainHtml(code, key, digits, short);
    const facts = resultFacts(key, c, digits, t), ins = fbInstructor(code, key);
    const insBox = ins ? `<div class="fbx-why ${ins.type}"><div class="fbx-whyh"><span class="fbx-tag ${ins.type}">${E(ins.label)}</span><b>${E(ins.title)}</b></div>${ins.body ? `<p>${E(ins.body)}</p>` : ''}</div>` : '';
    const learner = box || `<p class="rs-reason-short ${fbTone(code)}">${E(short)}</p>`;
    return uiText`<div class="rs-reason">${facts ? uiText`<p class="rs-reason-k">Ko rīks konstatēja</p><ul class="rs-facts">${facts}</ul>` : ''}${insBox ? uiText`<p class="rs-reason-k">Iespējamais iemesls</p>${insBox}` : ''}<details class="rs-learner"${insBox ? '' : ' open'}><summary>Ko redz izglītojamais</summary>${learner}</details></div>`;
}
// Tikai nodarbību vadītājam: konkrēta ievadītā un pareizā salīdzināšana pa daļām (izglītojamais to neredz, jo tur ir pareizā atbilde).
function resultFacts(key, c, digits, t = null) {
    const v = String(c.v ?? '').trim(), p = String(c.p ?? '').trim(), m = n => fmtNum(Math.round(n)) + ' m';
    if (isCoordinateField(key)) {
        if (!validCoordinate(v, digits) || !validCoordinate(p, digits)) return '';
        const half = digits / 2, sq = half >= 3 ? 2 : half;
        // Koordinātes salīdzina ciparos (kvadrāts un punkts kvadrātā), nevis metros.
        const part = (name, a, b) => {
            if (a === b) return uiText`<li><b>${name}</b>: sakrīt (${b})</li>`;
            const sa = a.slice(0, sq), sb = b.slice(0, sq), pa = a.slice(sq), pb = b.slice(sq);
            const sqTxt = sa === sb ? uiText`kvadrāts ${sb} pareizs` : sa === sb[1] + sb[0] ? uiText`kvadrāts ${sb} ierakstīts otrādi kā ${sa}` : uiText`kvadrāts ${sb} → ievadīts ${sa}`;
            const ptTxt = !pa ? '' : pa === pb ? uiText`, punkts kvadrātā ${pb} pareizs` : pb.length === 2 && pa === pb[1] + pb[0] ? uiText`, punkts kvadrātā ${pb} ierakstīts otrādi kā ${pa}` : uiText`, punkts kvadrātā ${pb} → ievadīts ${pa}`;
            const diff = Math.abs(+a - +b), lim = +(name === 'X' ? t?.x : t?.y);
            const note = Number.isFinite(lim) && diff <= lim ? uiText(' — pielaidē') : '';
            return uiText`<li><b>${name}</b>: ${sqTxt}${ptTxt}${note}</li>`;
        };
        return part('X', v.slice(0, half), p.slice(0, half)) + part('Y', v.slice(half), p.slice(half));
    }
    const vN = Number(v.replace(',', '.')), pN = Number(p.replace(',', '.'));
    if (!v || !Number.isFinite(vN) || !Number.isFinite(pN)) return '';
    if (key === 'angle') {
        const d = ((vN - pN + 540) % 360) - 180;
        return uiText`<li>Ievadītais virziens pagriezts par ${Math.abs(Math.round(d))}° ${d > 0 ? uiText('pulksteņa rādītāja virzienā') : uiText('pretēji pulksteņa rādītājam')}</li>` +
            (Math.abs(Math.abs(d) - 180) <= 10 ? uiText('<li>Tas atbilst pretējam virzienam (mērīts no mērķa uz sākumu vai 0° uz kartes apakšu)</li>') : '');
    }
    if (key === 'distance' && pN > 0) {
        const r = vN / pN;
        return uiText`<li>Atšķirība ${vN - pN > 0 ? '+' : '−'}${m(Math.abs(vN - pN))} (ievadīts ${fmtNum(Math.round(r * 100) / 100)}× no pareizā)</li>`;
    }
    return '';
}
// Rezultātu filtrs: grupa, nodarbību vadītājs, apguves līmenis, vārds.
let rf = { g: '', s: '', i: '', l: '', q: '' };
const NOINS = uiText('(nav norādīts)'), OTHER_LBL = uiText('⚠ Izvēlējušies citu nodarbību vadītāju');
const subIns = s => (s.ins || '').trim() || NOINS;
function subMatch(s) {
    if (rf.g && (s.group || '').trim() !== rf.g) return false;
    if (rf.s && (s.school || '').trim() !== rf.s) return false;
    if (rf.i && (rf.i === OTHER_LBL ? !isOtherIns(s) : subIns(s) !== rf.i)) return false;
    if (rf.l && gradingUsesLevels() && levelOf(assess(s).pct) !== rf.l) return false;
    if (rf.q && !fold(s.name).includes(fold(rf.q).trim())) return false;
    return true;
}
// Meklēšana bez garumzīmēm un reģistra: „berzins” atrod „Bērziņš”. Katrs burts paliek viens burts.
const fold = t => [...String(t || '')].map(c => c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() || c).join('');
function hiName(n) {
    const q = fold(rf.q).trim(); if (!q) return E(n);
    const at = fold(n).indexOf(q); if (at < 0) return E(n);
    const ch = [...n]; return E(ch.slice(0, at).join('')) + '<mark>' + E(ch.slice(at, at + q.length).join('')) + '</mark>' + E(ch.slice(at + q.length).join(''));
}
let rs = 'name';
const SORTS = [['name', uiText('Vārds A–Ž')], ['new', uiText('Jaunākie augšā')], ['hi', uiText('Augstākais rezultāts')], ['lo', uiText('Zemākais rezultāts')], ['flag', uiText('Pārkāpumi augšā')]];
// 6.19: izglītojamā kopsavilkuma priekšskatījums — tieši tas pats saturs, ko izglītojamais saņems pēc rezultāta QR.
let fbPreviewOn = false;
function feedbackPreviewPage(idx) {
    const s = subs[active], pos = idx.indexOf(active), ready = !!feedbackTaskId(s);
    const who = [[uiText('Vārds, uzvārds'), s.name], [uiText('Kurss vai grupa'), s.group], [uiText('Skola'), s.school], [uiText('Nodarbību vadītājs'), s.ins]].filter(([, v]) => String(v || '').trim());
    const nav = uiText`<div class="rs-detail-nav"><button type="button" data-a="pick" data-v="${idx[pos - 1] ?? active}" ${pos === 0 ? 'disabled' : ''}>← Iepriekšējais</button><span class="muted">${pos + 1} no ${idx.length}</span><button type="button" data-a="pick" data-v="${idx[pos + 1] ?? active}" ${pos === idx.length - 1 ? 'disabled' : ''}>Nākamais →</button></div>`;
    const give = uiText`<button type="button" class="primary" data-a="fbShow" data-v="" ${ready ? '' : 'disabled'}>${icon('qr')}Nodot izglītojamajam</button>`;
    return header(uiText('Izglītojamā kopsavilkums'), uiText('Tieši tas, ko izglītojamais redzēs, noskenējot rezultāta QR'), btn(uiText('Atpakaļ uz rezultātiem'), 'fbPreviewClose')) +
        `<section class="card fbp-who no-print"><dl>${who.map(([l, v]) => `<div><dt>${E(l)}</dt><dd>${E(v)}</dd></div>`).join('')}</dl>${nav}</section>` +
        `<div class="fbp-frame"><div class="student fbx">${feedbackBody(feedbackData(s))}</div></div>` +
        `<section class="card fbp-foot no-print">${nav}<div class="row">${give}${btn(uiText('Atpakaļ uz rezultātiem'), 'fbPreviewClose')}</div>${ready ? '' : uiText('<p class="hint">Šim darbam trūkst datu, kas to sasaista ar izglītojamā mēģinājumu, tāpēc rezultāta QR nav pieejams.</p>')}</section>`;
}
function shownIdx() {
    const idx = subs.map((_, i) => i).filter(i => subMatch(subs[i])), pc = i => assess(subs[i]).pct, nm = i => subs[i].name || '';
    const by = { name: (a, b) => nm(a).localeCompare(nm(b), 'lv'), new: (a, b) => b - a, hi: (a, b) => pc(b) - pc(a) || nm(a).localeCompare(nm(b), 'lv'), lo: (a, b) => pc(a) - pc(b) || nm(a).localeCompare(nm(b), 'lv'), flag: (a, b) => flagged(subs[b]).length - flagged(subs[a]).length || nm(a).localeCompare(nm(b), 'lv') }[rs];
    return by ? idx.sort(by) : idx;
}
const filtersOn = () => !!(rf.g || rf.s || rf.i || (gradingUsesLevels() && rf.l) || rf.q);
function filterBar() {
    const uniq = a => [...new Set(a)].sort((x, y) => x.localeCompare(y, 'lv'));
    const groups = uniq(subs.map(s => (s.group || '').trim()).filter(Boolean)), ins = [...uniq(subs.map(subIns)), ...(subs.some(isOtherIns) ? [OTHER_LBL] : [])];
    const sel = (id, label, all, opts, v) => `<div><label for="${id}">${label}</label><select id="${id}" data-rf="${id.slice(2).toLowerCase()}"><option value="">${all}</option>${opts.map(o => `<option ${o === v ? 'selected' : ''}>${E(o)}</option>`).join('')}</select></div>`;
    const lv = gradingUsesLevels(), n = shownIdx().length;
    return uiText`<section class="card no-print filters rs-find"><label for="rfQ" class="rs-qlabel">Atrast personu</label><div class="rs-q">${icon('search')}<input id="rfQ" type="search" value="${E(rf.q)}" placeholder="Vārds vai uzvārds" autocomplete="off" enterkeyhint="search"><span class="rs-n" aria-live="polite">${n === subs.length ? n + (n % 10 === 1 && n % 100 !== 11 ? uiText(' darbs') : uiText(' darbi')) : n + uiText(' no ') + subs.length}</span></div>` +
        uiText`<details class="rs-more" ${filtersOn() || rs !== 'name' || typeof matchMedia !== 'function' || matchMedia('(min-width: 621px)').matches ? 'open' : ''}><summary>Filtri un kārtošana${filtersOn() ? uiText(' (ieslēgti)') : ''}</summary><div class="filter-row mt-s">${sel('rfG', uiText('Grupa'), uiText('Visas grupas'), groups, rf.g)}${sel('rfS', uiText('Skola'), uiText('Visas skolas'), uniq(subs.map(s => (s.school || '').trim()).filter(Boolean)), rf.s)}${sel('rfI', uiText('Nodarbību vadītājs'), uiText('Visi nodarbību vadītāji'), ins, rf.i)}${lv ? sel('rfL', uiText('Apguves līmenis'), uiText('Visi līmeņi'), ['AP', 'DA', 'NA'], rf.l) : ''}<div><label for="rsSort">Kārtot</label><select id="rsSort" data-rs="1">${SORTS.map(([k, l]) => `<option value="${k}" ${k === rs ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div></details>${!profileName() && new Set(subs.map(subIns)).size > 1 ? uiText`<p class="hint">Ieraksti savu vārdu ${btn(uiText('Iestatījumos'), 'page', 'prefs', 'sm ghost')} — tad darbi, kur izglītojamais izvēlējies citu nodarbību vadītāju, tiks atzīmēti.</p>` : ''}${filtersOn() ? uiText`<div class="row mt-s"><span class="muted">Rāda ${n} no ${subs.length} darbiem</span><span class="spacer"></span>${btn(uiText('Notīrīt filtrus'), 'rfClear', '', 'sm ghost')}</div>` : ''}</section>`;
}
function levelDistribution(list) {
    const counts = { AP: 0, DA: 0, NA: 0 };
    for (const result of list) counts[levelOf(result.pct)]++;
    const segments = [['AP', 'ok'], ['DA', 'near'], ['NA', 'bad']];
    return `<div class="rs-dist" aria-hidden="true">${segments.map(([level, tone]) => counts[level] ? `<i class="${tone}" style="flex:${counts[level]}"></i>` : '').join('')}</div>
        <div class="rs-leg">${segments.map(([level, tone]) => `<span><i class="${tone}"></i>${level} ${counts[level]}</span>`).join('')}</div>`;
}
const retakeWorkButton = (item, label, cls = '') => btn(E(label), 'retakeLinked', JSON.stringify([item.record.id, item.work.id]), cls);
function retakeDetails(attempts, selected) {
    if (attempts.length < 2) return '';
    const original = attempts[0], newest = attempts.at(-1), target = attempts.find(x => x.work === selected && x !== original) || newest;
    const label = item => item === original && !item.record.retake ? uiText('Pirmreizējais darbs')
        : attempts.length === 2 && !original.record.retake ? uiText('Pārkārtotais darbs') : uiText`Pārkārtotais darbs ${attempts.indexOf(item) + (original.record.retake ? 1 : 0)}`;
    const nav = attempts.map(item => item.work === selected
        ? `<button type="button" class="primary" aria-current="true" aria-disabled="true">${E(label(item))}</button>`
        : retakeWorkButton(item, label(item))).join('');
    const values = (item, i, k) => String(item.work.answers?.[i]?.[k] ?? '');
    const length = Math.max(original.record.refs.length, target.record.refs.length);
    const rows = Array.from({ length }, (_, i) => fields.map(([k, field]) => {
        const before = values(original, i, k), after = values(target, i, k);
        if (before === after) return '';
        const record = i < target.record.refs.length ? target.record : original.record;
        const leg = seg(i, record.refs.length, record.published?.pts || ptGen(record.cfg?.ptMode, record.refs.length, record.cfg?.ptCustom));
        return `<tr><th scope="row">${E(leg)} · ${E(field)}</th><td>${E(before || '–')}</td><td>${E(after || '–')}</td></tr>`;
    }).join('')).join('');
    return uiText`<div class="retake-switch mt no-print"><nav class="row" aria-label="Izglītojamā mēģinājumi">${nav}</nav>
        <details><summary class="btn">${icon('chevDown')}Salīdzināt darbus</summary>
            ${rows ? uiText`<div class="scroll mt-s" tabindex="0" role="region" aria-label="Mainītās atbildes"><table class="rs-table"><thead><tr><th>Posms un lauks</th><th>${E(label(original))}</th><th>${E(label(target))}</th></tr></thead><tbody>${rows}</tbody></table></div>`
            : uiText('<p class="muted mt-s">Atbildes abos darbos sakrīt.</p>')}
        </details></div>`;
}
function review() {
    const instructor = !standalone && !previewMode;
    const head = header(uiText('Rezultāti'), E(title) + (group ? ', ' + E(group) : ''), instructor ? btn(uiText('Pārkārtot darbu'), 'retakeSetup') : '');
    const comparison = instructor ? retakeComparison() : '';
    if (!subs.length) return head + comparison + uiText`<section class="card center"><h2>Vēl nav saņemtu darbu</h2><p class="muted mt-s">Kad izglītojamie pabeidz, noskenē viņu iesnieguma QR.</p><div class="row mt" style="justify-content:center">${btn(icon('scan') + uiText('Saņemt darbus'), 'page', 'transfer', 'primary lg')}</div></section>`;
    const idx = shownIdx();
    if (!idx.length) return head + comparison + filterBar() + `<section class="card center"><h2>Neviens darbs neatbilst filtram</h2><div class="row mt" style="justify-content:center">${btn(uiText('Notīrīt filtrus'), 'rfClear', '', 'primary')}</div></section>`;
    if (!idx.includes(active)) active = idx[0];
    if (fbPreviewOn && instructor) return feedbackPreviewPage(idx);
    const links = instructor ? new Map(idx.map(i => [i, relatedRetakeWorks(activeRecord(), subs[i])])) : new Map();
    const s = subs[active], r = assess(s), all = subs.map(assess), sh = idx.map(i => all[i]), pos = idx.indexOf(active), hasIns = subs.some(x => (x.ins || '').trim());
    const tones = r.rows.map((row, i) => fields.map(([k]) => cellTone(i, k, row[k])));
    const imp = tones.flat().filter(x => x === 'imp').length;
    const avg = Math.round(sh.reduce((n, x) => n + x.pct, 0) / sh.length), showMark = cfg.gradeMode !== 'procenti', hasTime = subs.some(x => x.dur != null), hasLeaves = subs.some(x => x.leaves);
    const useLevels = gradingUsesLevels(), useGrades = gradingUsesGrades();
    const tone = pct => {
        if (useLevels) return { AP: 'ok', DA: 'near', NA: 'bad' }[levelOf(pct)];
        if (!useGrades) return '';
        const grade = gradeOf(pct);
        return grade >= 8 ? 'ok' : grade <= 3 ? 'bad' : 'near';
    };
    const initials = n => (String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => [...w][0] || '').join('') || '?').toLocaleUpperCase('lv');
    const flagN = idx.filter(i => flagged(subs[i]).length).length;
    const distributions = [
        useLevels ? levelDistribution(sh) : '',
        useGrades ? uiText`<div class="l">10 ballu sadalījums</div>${gradeDistribution(sh)}` : '',
    ].join('');
    const available = idx.filter(i => feedbackTaskId(subs[i])).length;
    const showAll = uiText`<button type="button" class="sm" data-a="fbShow" data-v="all" ${available ? '' : 'disabled'}>${icon('present')}Rādīt rezultātus prezentācijā</button>`;
    const missingTask = !available ? uiText('<p class="hint">Šiem darbiem trūkst datu, kas tos sasaista ar izglītojamā iesniegto mēģinājumu.</p>')
        : available < idx.length ? uiText`<p class="hint">Prezentācijai pieejami ${available} no ${idx.length} darbiem.</p>` : '';
    const summary = uiText`<section class="card rs-sum"><div class="rs-stats"><div><span class="v">${idx.length}</span><span class="l">${idx.length % 10 === 1 && idx.length % 100 !== 11 ? uiText('darbs') : uiText('darbi')}${filtersOn() ? uiText(' (filtrēti)') : ''}</span></div><div><span class="v">${avg}%</span><span class="l">vidēji</span></div><div><span class="v">${flagN}</span><span class="l">ar pārkāpumu</span></div>${distributions ? `<div class="rs-distw">${distributions}</div>` : ''}</div>` +
        `<div class="row mt no-print">${btn(uiText('Lejupielādēt CSV'), 'csv', 'summary', 'primary sm')}${btn(uiText('CSV pa laukiem'), 'csv', 'detail', 'sm')}${btn(uiText('Drukāt'), 'print', '', 'sm')}${showAll}</div>${missingTask}` +
        uiText`<div class="print-only"><table class="results"><thead><tr><th>Nr.</th><th>Vārds, uzvārds</th><th>Grupa</th><th>Skola</th>${hasIns ? uiText('<th>Nodarbību vadītājs</th>') : ''}<th>Punkti</th><th>%</th>${showMark ? uiText('<th>Vērtējums</th>') : ''}<th>Kļūdas</th>${hasTime ? uiText('<th>Laiks</th>') : ''}<th>Pārk.</th></tr></thead><tbody>${idx.map((i, n) => { const x = subs[i], a = all[i]; return `<tr><td>${n + 1}</td><td>${E(x.name)}</td><td>${E(x.group)}</td><td>${E(x.school)}</td>${hasIns ? `<td>${E(x.ins || '–')}</td>` : ''}<td>${pts(a.points)} / ${pts(a.total)}</td><td>${a.pct}%</td>${showMark ? `<td>${E(markText(a.pct))}</td>` : ''}<td>${a.bad}</td>${hasTime ? `<td>${durText(x)}</td>` : ''}<td>${flagged(x).length || '–'}</td></tr>`; }).join('')}</tbody></table></div></section>`;
    const sim = similarityReport(subs), insGroup = insightsGroup(subs), ins = subs.map((x, i) => actInsights(x, i, sim, insGroup));
    const list = uiText`<section class="card rs-list no-print" aria-label="Darbu saraksts">${idx.map(i => { const x = subs[i], a = all[i], newest = links.get(i)?.at(-1), ev = flagged(x).length, t = tone(a.pct), mk = showMark ? markText(a.pct) : ''; return `<div class="pp-entry"><div class="pp ${i === active ? 'sel' : ''}" data-a="pick" data-v="${i}" tabindex="0" role="button" aria-current="${i === active}"><span class="pp-av ${t}">${E(initials(x.name))}</span><div class="pp-main"><b>${hiName(x.name || '–')}</b>${x.updated ? uiText(' <span class="chip">labots</span>') : ''}${newest?.record.retake ? uiText(' <span class="chip ok">Pārkārtots</span>') : ''}${insWarnCount(ins[i]) ? uiText` <span class="chip warn" data-tooltip="Žurnāla analīze — sk. „Kam pievērst uzmanību”">uzmanību ${insWarnCount(ins[i])}</span>` : ''}${isOtherIns(x) ? uiText(' <span class="chip warn" data-tooltip="Izglītojamais izvēlējās citu nodarbību vadītāju">cits vadītājs</span>') : ''}<small>${[x.group, x.school].filter(Boolean).map(E).join(' · ') || '–'}${x.ins ? ', ' + E(x.ins) : ''}${x.dur != null ? ', ' + durText(x) : ''}</small><span class="pp-bar ${t}"><i style="width:${a.pct}%"></i></span></div><div class="pp-score"><b>${a.pct}%</b>${mk ? `<small class="${t}">${E(mk)}</small>` : ''}${ev ? uiText`<span class="chip bad" data-tooltip="Pārkāpumi">${ev} pārk.</span>` : ''}${x.leaves ? uiText`<span class="chip warn" data-tooltip="Iziešanas no lapas">${x.leaves} iz.</span>` : ''}</div></div>${newest?.record.retake && newest.work !== x ? retakeWorkButton(newest, uiText('Atvērt pārkārtoto darbu'), 'retake-list-link') : ''}</div>`; }).join('')}</section>`;
    const handoff = isOtherIns(s) ? uiText`<div class="rs-handoff">
        <p class="chip warn">Izglītojamais izvēlējās citu nodarbību vadītāju: „${E(s.ins)}”${s.otherIns ? uiText('; darbu pieņēma ') + E(s.otherIns) : ''}</p>
        ${btn(uiText('Nodot kolēģim'), 'mvOne', s.id, 'sm')}
    </div>` : '';
    return head + comparison + filterBar() + summary + attentionPanel(sim, ins) + `<div class="rs-grid">` + list + `<div class="rs-det" id="subDetail" tabindex="-1">` +
        uiText`<section class="card"><div class="section-title rs-head"><div class="rs-who"><span class="pp-av lg ${tone(r.pct)}">${E(initials(s.name))}</span><div><h2>${E(s.name)}</h2><p class="muted">${[s.group, s.school].filter(Boolean).map(E).join(' · ')}${s.ins ? uiText(', nodarbību vadītājs ') + E(s.ins) : ''}, ${pts(r.points)} no ${pts(r.total)} punktiem${s.sent ? uiText(', iesniegts ') + E(s.sent) : ''}${s.dur != null ? uiText(', darba laiks ') + durText(s) : ''}</p>${s.via ? uiText`<p class="muted small mt-s">Saņemts no ${E(s.via)}</p>` : ''}</div></div><div class="mark"><span class="stat" style="border:none;padding:0 8px"><span class="v">${r.pct}%</span></span>${showMark ? markHtml(r.pct) : ''}</div></div>` +
        handoff + uiText`<div class="tally"><span class="chip ok">${r.ok} precīzi</span><span class="chip warn">${r.near} pielaidē</span><span class="chip imp" data-tooltip="Ārpus pielaides">${imp} neprecīzi</span><span class="chip bad">${r.bad - imp} kļūdas</span></div>` +
        (instructor ? retakeDetails(links.get(active), s) : '') +
        uiText`<div class="scroll rs-scroll mt" tabindex="0" role="region" aria-label="Rezultātu tabula"><table class="rs-table"><thead><tr><th>Posms</th>${fields.map(([k, l]) => `<th>${l}</th>`).join('')}</tr></thead><tbody>${r.rows.map((row, i) => `<tr><td><b>${seg(i)}</b></td>${fields.map(([k], j) => { const c = row[k], status = tones[i][j]; return `<td><button type="button" class="cell ${status}" data-a="detail" data-v="${i}:${k}"><span class="${isCoordinateField(k) ? 'rs-coordinate mono' : ''}">${resultValue(k, c.v)}</span><small>${status === 'imp' ? uiText('Neprecīzi') + ' · ' : ''}${E(c.why)}${c.pts != null && c.max !== 1 ? ', ' + pts(c.pts) + '/' + pts(c.max) + ' p.' : ''}</small></button></td>`; }).join('')}</tr>`).join('')}</tbody></table></div><div class="rs-compare mt" id="detail" aria-live="polite"><p class="muted">Izvēlies šūnu, lai salīdzinātu ievadīto ar pareizo atbildi.</p></div>` +
        uiText`<div class="rs-detail-actions mt no-print"><div class="rs-detail-nav"><button type="button" data-a="pick" data-v="${idx[pos - 1] ?? active}" ${pos === 0 ? 'disabled' : ''}>← Iepriekšējais</button><span class="muted">${pos + 1} no ${idx.length}</span><button type="button" data-a="pick" data-v="${idx[pos + 1] ?? active}" ${pos === idx.length - 1 ? 'disabled' : ''}>Nākamais →</button></div><button type="button" class="primary rs-result-show" data-a="fbShow" data-v="" ${feedbackTaskId(s) ? '' : 'disabled'}>${icon('qr')}Rādīt rezultātu izglītojamajam</button><button type="button" class="rs-result-preview" data-a="fbPreview" data-v="">${icon('eye')}Skatīt izglītojamā kopsavilkumu</button><div class="row rs-detail-delete">${confirmBtn(uiText('Dzēst šo darbu'), 'delSub', s.id, uiText('Dzēst neatgriezeniski'))}</div></div></section>` +
        uiText`<section class="card"><h2>Godīgas izpildes žurnāls</h2>${(s.events || []).map(e => `<p class="mt-s ${isInfo(e) ? 'muted' : ''}">${isInfo(e) ? '' : uiText('<span class="chip bad">pārkāpums</span> ')}${E(e.time)}: ${E(reviewEventText(e))}</p>`).join('') || uiText('<p class="muted mt-s">Nav reģistrētu notikumu.</p>')}<p class="hint">Notikumus reģistrē izglītojamā pārlūks; tie nav pierādījums krāpšanai. Informatīvos ierakstus pārkāpumu skaitā neiekļauj.</p></section>` +
        activityPanel(s, ins[active]) + `</div></div>`;
}
// 6.20: līdzību pārbaude un darbību žurnāls.
const simName = i => E(subs[i]?.name || '–');
const simPick = i => btn(simName(i), 'pick', i);
const findingButton = (finding, index, i) => btn(E(finding.title), 'reviewEvidence', `${index}:${i}`, 'att-tag');
const simLeg = (leg, k) => E(seg(leg)) + ' · ' + E(fields.find(f => f[0] === k)?.[1] || k);
function evidenceTable(title, columns, rows) {
    return `<section class="review-evidence-section"><h3>${E(title)}</h3><div class="scroll" tabindex="0" role="region" aria-label="${E(title)}">
        <table class="rs-table"><thead><tr>${columns.map(c => `<th scope="col">${E(c)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(([label, ...cells]) => `<tr><th scope="row">${E(label)}</th>${cells.map(c => `<td>${E(c || '–')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
}
const evidenceTransition = ({ from, to }) => insLeg(from.leg, from.k) + ' → ' + insLeg(to.leg, to.k);
const evidenceTimes = ({ from, to }) => fmtTime(from.first) + ' → ' + fmtTime(to.first);
function similarityEvidence(pair, index) {
    const other = pair.a === index ? pair.b : pair.a, a = subs[index], b = subs[other];
    const headings = [a.name || '–', b.name || '–'], out = [];
    if (pair.wrong.length) {
        const first = index === pair.a ? 'a' : 'b', second = first === 'a' ? 'b' : 'a';
        out.push(evidenceTable(uiText('Kopīgās nepareizās atbildes'), [uiText('Posms un lauks'), ...headings, uiText('Pareizi')],
            pair.wrong.map(x => [insLeg(x.leg, x.k), x[first], x[second], x.correct])));
    }
    if (pair.orderHit) {
        const x = simOrder(a).odd, y = simOrder(b).odd;
        out.push(evidenceTable(uiText('Kopīgās neparastās pārejas'), [uiText('Pāreja starp laukiem'), ...headings],
            pair.transitions.map(k => [evidenceTransition(x.get(k)), evidenceTimes(x.get(k)), evidenceTimes(y.get(k))])));
    }
    if (pair.btn >= SIM_BUTTONS) {
        const x = simButtons(a), y = simButtons(b);
        const matches = simLcs(x.map(o => o.name), y.map(o => o.name), true);
        out.push(evidenceTable(uiText('Kopīgā pogu secība'), [uiText('Darbība'), ...headings],
            matches.map(([i, j]) => [actLabel(x[i].name), fmtTime(x[i].t), fmtTime(y[j].t)])));
    }
    return out.join('');
}
function reviewEvidence(index, finding) {
    const evidence = finding.evidence || {};
    if (evidence.pair) return similarityEvidence(evidence.pair, index);
    if (evidence.pauses) return evidenceTable(uiText('Intervāli starp žurnāla ierakstiem'),
        [uiText('Pauzes ilgums'), uiText('Intervāls'), uiText('Iepriekšējais ieraksts'), uiText('Nākamais ieraksts')],
        evidence.pauses.map(p => [fmtTime(p.len), fmtTime(p.at) + ' → ' + fmtTime(p.at + p.len), p.before, p.next]));
    if (evidence.transitions) return evidenceTable(uiText('Neparastās pārejas'), [uiText('Pāreja starp laukiem'), uiText('Laiks no darba sākuma')],
        evidence.transitions.map(t => [evidenceTransition(t), evidenceTimes(t)]));
    if (evidence.fields) return evidenceTable(uiText('Lauku ievades žurnāls'), [uiText('Posms un lauks'), uiText('Pirmā ievade'), uiText('Izmaiņas'), uiText('Dzēšanas')],
        evidence.fields.map(f => [insLeg(f.leg, f.k), fmtTime(f.first), String(f.edits), String(f.dels)]));
    return '';
}
function openReviewEvidence(index, findingIndex) {
    const s = subs[index];
    if (!s || !Number.isInteger(findingIndex) || findingIndex < 0) return;
    const finding = actInsights(s, index, similarityReport(), insightsGroup())[findingIndex];
    if (!finding?.evidence) return;
    const dialog = $('reviewEvidence');
    const pair = finding.evidence.pair;
    const participants = pair ? [index, index === pair.a ? pair.b : pair.a] : [index];
    dialog.innerHTML = uiText`<div class="section-title"><h2 id="reviewEvidenceTitle">${E(finding.title)}</h2>
        <form method="dialog"><button class="iconbtn ghost" aria-label="Aizvērt" autofocus>${icon('x')}</button></form></div>
        <p class="muted mt-s">${E(finding.text)}</p>
        <div class="row mt-s">${participants.map(i => btn(simName(i), 'pick', i)).join('')}</div>
        ${reviewEvidence(index, finding)}
        <p class="hint">Žurnāla laiki skaitīti no katra darba sākuma ar 5 sekunžu precizitāti.</p>`;
    dialog.showModal();
}
// Grupas pārskats: kuriem darbiem žurnāla analīze atrada ko pārbaudīt.
function attentionPanel(sim, ins) {
    if (!subs.length) return '';
    const rows = subs.map((x, i) => ({ i, w: ins[i].map((finding, j) => ({ finding, j })).filter(x => x.finding.level === 'warn') })).filter(r => r.w.length).sort((a, b) => b.w.length - a.w.length);
    const none = !rows.length, noLog = subs.length - sim.withLog;
    const list = rows.map(r => `<div class="simil-item"><div class="simil-who">${simPick(r.i)}<span class="chip warn">${r.w.length}</span></div><div class="att-tags">${r.w.map(({ finding, j }) => findingButton(finding, r.i, j)).join('')}</div></div>`).join('');
    return uiText`<section class="card simil no-print"><details${none ? '' : ' open'}><summary><h2>Kam pievērst uzmanību</h2><span class="chip ${none ? 'ok' : 'warn'}">${none ? uiText('nekas nav atrasts') : rows.length}</span></summary>` +
        uiText`<p class="hint">Rīks analizē katra darba darbību žurnālu (secība, laiki, labojumi, pauzes, pogas) un salīdzina darbus savā starpā. Izvēlies norādi, lai apskatītu konkrētās atbildes vai žurnāla ierakstus. Tās ir norādes, nevis pierādījumi.</p>` +
        (noLog ? uiText`<p class="hint">${noLog} no ${subs.length} darbiem nav žurnāla (iesniegti ar versiju pirms 6.20) — tiem salīdzina tikai atbildes.</p>` : '') +
        (none ? uiText('<p class="muted mt-s">Nekas aizdomīgs nav atrasts.</p>') : `<div class="simil-list">${list}</div>`) + `</details></section>`;
}
// Darba skatā: analīze (secinājumi) un zem tās izvēršams pilnais žurnāls.
function activityPanel(s, list, index = active) {
    const f = actFields(s), b = actButtons(s);
    if (!list.length && !f.length && !b.length) return s.act ? '' : uiText`<section class="card"><h2>Žurnāla analīze</h2><p class="muted">Šim darbam nav darbību žurnāla (iesniegts ar versiju pirms 6.20).</p></section>`;
    const warns = list.filter(x => x.level === 'warn'), infos = list.filter(x => x.level === 'info');
    const item = x => `<li class="ins-item ${x.level}"><span class="fbx-tag ${x.level === 'warn' ? 'imp' : 'near'}">${x.level === 'warn' ? uiText('Uzmanību') : uiText('Info')}</span><div>${x.evidence ? findingButton(x, index, list.indexOf(x)) : `<b>${E(x.title)}</b>`}<p>${E(x.text)}</p></div></li>`;
    const rows = [...f.map(x => ({ t: x.first, html: uiText`${simLeg(x.leg, x.k)} — ${x.edits} izmaiņas${x.dels ? uiText`, ${x.dels} dzēšanas` : ''}` })),
        ...b.map(x => ({ t: x.t, html: uiText`<span class="muted">poga</span> ${E(actLabel(x.name))}` }))].sort((x, y) => x.t - y.t);
    return uiText`<section class="card"><h2>Žurnāla analīze</h2>${warns.length ? '' : uiText('<p class="ins-ok">Nekas aizdomīgs nav atrasts.</p>')}<ul class="ins-list">${[...warns, ...infos].map(item).join('')}</ul>` +
        (f.length || b.length ? uiText`<details class="act-log"><summary><h2>Darbību žurnāls</h2><span class="muted">${f.length} lauki, ${b.length} pogas</span></summary><ol class="act-list">${rows.map(r => `<li><span class="mono">${fmtTime(r.t)}</span> ${r.html}</li>`).join('')}</ol><p class="hint">Laiks no darba sākuma (ar 5 sekunžu precizitāti) — kad lauks aizpildīts pirmo reizi. Žurnālā ir tikai secība, laiki un pogas — ievadītās vērtības tajā netiek pierakstītas.</p></details>` : '') + `</section>`;
}
const actLabel = name => ACT_LABELS[name] ? uiText(ACT_LABELS[name]) : name.replace(/^calc:/, uiText('Kalkulators') + ' ');
const ACT_LABELS = { pickIns: 'Nodarbību vadītāja izvēle', theme: 'Tēma', lang: 'Valoda', dismiss: 'Aizvērt paziņojumu', next: 'Nākamais', prev: 'Iepriekšējais', step: 'Pāreja uz posmu', col: 'Kolonna', colStep: 'Kolonna', fillMode: 'Aizpildīšanas veids', preview: 'Gala kartīte', backForm: 'Atpakaļ uz kartīti', editLeg: 'Labot posmu', submit: 'Iesniegt', submitBack: 'Atpakaļ no iesniegšanas', submitCancel: 'Atcelt iesniegšanu', reveal: 'Atvērt lauku', coordEntry: 'Koordinātu ievades secība', paperView: 'Papīra skats', whoToggle: 'Vārds un grupa', whoGo: 'Vārds un grupa', tutorialHelp: 'Pamācība', 'calc:open': 'Kalkulators', 'calc:=': 'Kalkulators =', 'calc:tab': 'Kalkulatora cilne', 'calc:scale': 'Mērogs', 'calc:hist': 'Kalkulatora vēsture', 'calc:unit': 'Mērvienība', 'calc:close': 'Aizvērt kalkulatoru', 'calc:mode': 'Kalkulatora skats', 'calc:saveScale': 'Saglabāt mērogu', 'calc:addScale': 'Pievienot mērogu', 'calc:clearHist': 'Notīrīt vēsturi', 'calc:delScale': 'Dzēst mērogu' };
// CSV Excel latviešu lokālei: UTF-8 ar BOM, atdalītājs ";", decimālais komats.
function csvCell(v) { v = typeof v === 'number' ? String(v).replace('.', ',') : String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
function toCSV(rows) { return '﻿' + rows.map(r => r.map(csvCell).join(';')).join('\r\n'); }
function resultsCSV(kind) {
    if (kind === 'detail') {
        const list = subs.filter(subMatch), rows = [[uiText('Vārds, uzvārds'), uiText('Grupa'), uiText('Skola'), uiText('Nodarbību vadītājs'), uiText('Posms'), uiText('Lauks'), uiText('Ievadīts'), uiText('Pareizi'), uiText('Statuss'), uiText('Punkti'), 'Maks. punkti', uiText('Paskaidrojums')]];
        const st = { ok: uiText('precīzi'), near: uiText('pielaidē'), bad: uiText('kļūda'), off: uiText('nevērtē') };
        list.forEach(s => assess(s).rows.forEach((row, i) => fields.forEach(([k, l]) => { const c = row[k]; rows.push([s.name, s.group, s.school || '', s.ins || '', seg(i), l, c.v, c.p, st[c.s], c.pts ?? '', c.score === null ? '' : c.max, c.why]); })));
        return toCSV(rows);
    }
    const m = cfg.gradeMode || 'apguve';
    const head = ['Nr.', uiText('Vārds, uzvārds'), uiText('Grupa'), uiText('Skola'), uiText('Nodarbību vadītājs'), uiText('Punkti'), 'Maks. punkti', uiText('Procenti')];
    if (m === 'apguve' || m === 'abi') head.push(uiText('Apguves līmenis'));
    if (m === 'balles' || m === 'abi') head.push(uiText('Balles'));
    head.push(uiText('Precīzi'), uiText('Pielaidē'), uiText('Kļūdas'), uiText('Darba laiks'), uiText('Iziešanas no lapas'), uiText('Pārkāpumi'), uiText('Iesniegts'), uiText('Saņemts'), uiText('Izvēlējies citu nodarbību vadītāju'));
    const rows = [head];
    subs.filter(subMatch).forEach((s, i) => {
        const a = assess(s), r = [i + 1, s.name, s.group, s.school || '', s.ins || '', a.points, a.total, a.pct];
        if (m === 'apguve' || m === 'abi') r.push(levelOf(a.pct));
        if (m === 'balles' || m === 'abi') r.push(gradeOf(a.pct));
        r.push(a.ok, a.near, a.bad, s.dur == null ? '' : fmtTime(s.dur), s.leaves || 0, flagged(s).map(e => uiMessage(e.type)).join(' | '), s.sent || '', s.received || '', isOtherIns(s) ? uiText('jā') + (s.otherIns ? ' (' + s.otherIns + ')' : '') : '');
        rows.push(r);
    });
    return toCSV(rows);
}
// Faila nosaukums bez garumzīmēm: daļa pārlūku citādi aizstāj nosaukumu ar "download".
function fileSafe(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ._-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'routecheck'; }
function downloadCSV(kind) { downloadFile(fileSafe(title) + (kind === 'detail' ? ' pa laukiem ' : ' rezultati ') + today() + '.csv', resultsCSV(kind), 'text/csv;charset=utf-8'); }

let retakeSelected = new Set(), retakeExtra = [];
function retakeSetupPage() {
    const choices = subs.map(s => `<label class="check"><input type="checkbox" data-retake-id="${E(s.id)}" ${retakeSelected.has(s.id) ? 'checked' : ''}><span><b>${E(s.name)}</b> <span class="muted">${[s.group, s.school].filter(Boolean).map(E).join(' · ')}</span> · ${assess(s).pct}%</span></label>`).join('');
    const added = retakeExtra.map((p, i) => `<div class="row between"><span>${[p.name, p.group, p.school].filter(Boolean).map(E).join(' · ')}</span>${btn(uiText('Noņemt'), 'retakeRemove', i, 'sm ghost')}</div>`).join('');
    return header(uiText('Pārkārtot darbu'), E(title), btn(uiText('Atpakaļ uz rezultātiem'), 'page', 'review')) +
        uiText`<section class="card"><h2>Izvēlies izglītojamos</h2><p class="muted mt-s">Pārkārtojums būs pieejams zem šīs grupas ar savu QR. Atzīmētie izglītojamie varēs izmantot vienu QR.</p><div class="stack mt">${choices || uiText('<p class="muted">Iepriekšējo darbu šajā kartītē vēl nav.</p>')}</div></section>` +
        uiText`<section class="card"><h2>Pievienot izglītojamo bez iepriekšēja darba</h2><div class="grid2 mt-s"><div><label for="retakeName">Vārds un uzvārds</label><input id="retakeName" maxlength="120"></div><div><label for="retakeGroup">Kurss vai grupa</label><input id="retakeGroup" maxlength="60" value="${E(group)}"></div><div><label for="retakeSchool">Skolas nosaukums (pēc izvēles)</label><input id="retakeSchool" maxlength="100" value="${E(school)}"></div></div><div class="row mt-s">${btn(uiText('Pievienot izglītojamo'), 'retakeAdd')}</div>${added ? `<div class="stack mt">${added}</div>` : ''}</section>` +
        `<div class="row mt">${btn(uiText('Izveidot pārkārtojumu'), 'retakeCreate', '', 'primary')}</div>`;
}
function retakeMark(pct, { level, grade }) {
    return `${pct}%${level ? ' · ' + level : ''}${grade !== '' ? ' · ' + grade : ''}`;
}
function retakeComparison() {
    const retake = activeRecord()?.retake;
    if (!retake) {
        const linked = groupRetakes(activeRecord());
        return linked.length ? uiText`<section class="card"><h2>Pārkārtošanas rezultāti</h2><div class="row mt-s">${linked.map((r, i) => btn(uiText('Atvērt pārkārtošanu') + (linked.length > 1 ? ' (' + (i + 1) + ')' : ''), 'retakeOpen', r.id, 'sm')).join('')}</div></section>` : '';
    }
    const source = workspace.tasks[retake.source], group = retakeGroup(activeRecord());
    const submitted = new Map(subs.map(s => [retakeParticipant(retake, s), s]));
    return uiText`<section class="card"><div class="section-title"><h2>Pārkārtošanas rezultāti</h2>${group !== activeRecord() ? btn(uiText('Atpakaļ uz grupas rezultātiem'), 'retakeOpen', group.id, 'sm') : ''}</div>${retake.participants.map(p => {
        const work = submitted.get(p);
        const previous = p.previous;
        const pct = work ? assess(work).pct : null;
        return uiText`<div class="retake-result"><div><b>${E(p.name)}</b><div class="muted">${[p.group, p.school].filter(Boolean).map(E).join(' · ')}</div></div><dl><div><dt>Iepriekšējais darbs</dt><dd>${previous ? E(retakeMark(previous.pct, previous.mark)) : uiText('Nav iepriekšēja darba')}</dd></div><div><dt>Jaunais darbs</dt><dd>${work ? E(retakeMark(pct, markOf(pct))) : uiText('Vēl nav iesniegts')}</dd></div></dl>${work || source?.subs?.some(s => s.id === previous?.id) ? `<div class="row no-print">${source?.subs?.some(s => s.id === previous?.id) ? btn(uiText('Atvērt iepriekšējo darbu'), 'retakePrevious', previous.id, 'sm') : ''}${work ? btn(uiText('Atvērt jauno darbu'), 'retakeWork', work.id, 'sm') : ''}</div>` : ''}</div>`;
    }).join('')}</section>`;
}
