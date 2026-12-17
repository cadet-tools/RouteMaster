// Izglītojamā skats. Telefonam: viens posms ekrānā, distances josla augšā, pogas apakšā.
const legDone = (a, t = task()) => fields.every(([k]) => !t.graded[k] || t.given[k] || !fieldError(k, a?.[k], t));
function studentStartPage() {
    return uiText`<section class="student-start center">
        ${entryBrand(true)}
        ${btn(icon('scan') + uiText('Skenēt QR'), 'scanStudentTask', '', 'primary lg')}
        <form class="assignment-entry" id="assignmentEntry" autocomplete="off">
            <label for="assignmentEntryValue">Uzdevuma saite vai kods</label>
            <div>
                <input id="assignmentEntryValue" type="text" placeholder="Ielīmē saiti vai ievadi 5 simbolu kodu" ${LEARNER_ENTRY_ATTR} autocapitalize="off" spellcheck="false" aria-describedby="assignmentEntryError">
                <p id="assignmentEntryError" class="field-err" role="alert"></p>
            </div>
            <button type="submit" class="lg">Atvērt uzdevumu</button>
        </form>
    </section>`;
}
const distanceCalcHint = id => uiText`<small class="muted distance-calc-hint" id="${id}">Lieto rīka kalkulatoru</small>`;
function practiceButton(label, action, style = '') {
    const badge = realPreview ? uiText('<small class="chip practice-badge">Tikai simulācijā</small>') : '';
    return btn(uiText(label) + badge, action, '', realPreview ? `practice-button ${style}` : style);
}
const leavingStudentQR = () => (standalone || previewMode) && (page === 'result' || (page === 'student' && subview === 'sent' && lockedUntil <= Date.now()));
function showStudentTransition(destination) {
    if (!leavingStudentQR() || destination !== 'new') return;
    const dialog = $('studentTransition');
    dialog.innerHTML = uiText`<h2 id="studentTransitionTitle">Sākt jaunu uzdevumu?</h2><p>Pašreizējais QR vai kopsavilkums tiks aizvērts. Sākuma skatā vari atvērt nākamo uzdevumu.</p>${slideConfirm(uiText('Velc, lai apstiprinātu'), 'studentTransitionConfirm')}<form method="dialog"><button class="ghost full" autofocus>Atcelt</button></form>`;
    dialog.showModal();
}
function confirmStudentTransition() {
    const dialog = $('studentTransition');
    if (!dialog.open || !leavingStudentQR()) return;
    dialog.close();
    logWorkDiagnostic('new_task_requested');
    if (completionView) {
        writeCompletion({ id: completionView.id, closed: true });
        clearStudentWorkMemory();
    }
    openStudentStart();
    render();
    window.scrollTo(0, 0);
}
function courseLegStatus(a, t) {
    if (legDone(a, t)) return 'done';
    return fields.some(([k]) => t.graded[k] && !t.given[k] && String(a?.[k] ?? '').trim()) ? 'partial' : '';
}
function courseLegLabel(i, t, status) {
    const suffix = status === 'done' ? uiText(', aizpildīts') : status === 'partial' ? uiText(', daļēji aizpildīts') : '';
    return seg(i, t.n, t.pts) + suffix;
}
function course(t) {
    const points = ptNames(t.n, t.pts), interactive = !learnerDesktopLayout();
    const marker = (classes, i, label, content, status = null) => {
        const statusAttr = status === null ? '' : ` data-course-leg="${i}"`;
        const attrs = `class="kp ${classes}" aria-label="${E(label)}"${statusAttr}`;
        return interactive
            ? `<button type="button" ${attrs} data-a="step" data-v="${i}">${content}</button>`
            : `<span ${attrs} role="img">${content}</span>`;
    };
    const start = marker(interactive && step === 0 ? 'start active' : 'start', 0, uiText`Starts: ${points[0]}`, `<span>${E(points[0])}</span>`);
    const legs = answers.map((a, i) => {
        const status = courseLegStatus(a, t);
        const classes = [i === t.n - 1 ? 'finish' : '', interactive && step === i ? 'active' : '', status].filter(Boolean).join(' ');
        return marker(classes, i, courseLegLabel(i, t, status), E(ptShort(points[i + 1])), status);
    }).join('');
    return uiText`<div class="course-wrap"><button class="course-arrow left" data-a="courseScroll" data-v="-1" aria-label="Ritināt pa kreisi" tabindex="-1">‹</button><div class="course" role="group" aria-label="Maršruta posmi">${start}${legs}</div><button class="course-arrow right" data-a="courseScroll" data-v="1" aria-label="Ritināt pa labi" tabindex="-1">›</button></div>`;
}
function updateCourseProgress() {
    const progress = $('routeProgress');
    if (!progress) return;
    const t = task();
    const count = answers.filter(a => legDone(a, t)).length;
    const label = `${count}/${t.n}`;
    if (progress.textContent !== label) progress.textContent = label;
    document.querySelectorAll('[data-course-leg]').forEach(marker => {
        const i = Number(marker.dataset.courseLeg), status = courseLegStatus(answers[i], t);
        marker.classList.toggle('done', status === 'done');
        marker.classList.toggle('partial', status === 'partial');
        marker.setAttribute('aria-label', courseLegLabel(i, t, status));
    });
}
// Atlikušais laiks: kopīgais grupas beigu laiks (pasaules pulkstenis) vai, ja tāda nav, personīgais limits. Bloķējuma laiks tiek pieskaitīts.
function timeLeft() {
    const t = task(), live = lockedUntil > Date.now() && lockStart ? Date.now() - lockStart : 0, w = windowOf(t);
    if (returnEditWindow) return reviewUntil + live - Date.now();
    if (w) return w.end + timeExtra + live - now();
    if (!t.limit || !startedAt) return null;
    return startedAt + t.limit * 60000 + timeExtra + live - Date.now();
}
const timeUp = () => { const l = timeLeft(); return l !== null && l <= 0; };
function timerChip() { const l = timeLeft(); if (l === null) return ''; return `<span class="timer ${l <= 0 ? 'over' : l < 300000 ? 'warn' : ''}" id="timer" role="timer" aria-live="off">${l <= 0 ? uiText('Laiks beidzies') : fmtTime(l / 1000)}</span>`; }
function canSubmitExpiredWork() {
    return timeUp() && hasStudentWork({ tutorialDone, startedAt, answers }, task());
}
function finishExpiredStudentWork() {
    if (subview === 'sent' || lockedUntil > Date.now() || !canSubmitExpiredWork()) return false;
    const changed = subview !== 'preview' || !timeUpLogged;
    subview = 'preview';
    if (!timeUpLogged) {
        timeUpLogged = true;
        logWorkDiagnostic('time_ended');
        events.push({ time: dt(), type: 'Laiks beidzās' });
        noticeTone = 'warn'; notice = uiText('Laiks beidzies. Atbildes vairs nevar mainīt — pārbaudi vārdu un iesniedz darbu.');
    }
    return changed;
}
let lastStartedAttempt = '';
function logStartedWork() {
    if (!standalone || !attempt || attempt === lastStartedAttempt || !tutorialDone ||
        subview !== 'form' || lockedUntil > Date.now() || foreignWarn ||
        phaseOf(task()) === 'before' || timeUp() || whoError()) return;
    lastStartedAttempt = attempt;
    logWorkDiagnostic('started');
}
// Katru sekundi: atjauno taimeri; kad laiks beidzas — aizver labošanu un pāriet uz pārskatu.
function tickTimer() {
    tickSession(); tickGroups();
    if (standalone && !previewMode) updateRetentionTimers();
    if (page !== 'student') return;
    tickStudentReview();
    if (finishExpiredStudentWork()) { saveDraft(); render(); return; }
    const w = windowOf(task());
    if (w && tutorialDone && subview !== 'sent' && subview !== 'tutorial') {
        const wc = $('waitClock');
        if (now() < w.start) { if (wc && wc.textContent !== undefined) wc.textContent = fmtTime((w.start - now()) / 1000); return; }
        if (wc) { startedAt = Math.max(startedAt, w.start); events.push({ time: dt(), type: 'Darbs sākts' }); render(); return; }
    }
    if (!tutorialDone || subview === 'sent' || subview === 'tutorial') return;
    const el = $('timer'), l = timeLeft(); if (l === null) return;
    if (el && el.textContent !== undefined) { el.textContent = l <= 0 ? uiText('Laiks beidzies') : fmtTime(l / 1000); el.className = 'timer ' + (l <= 0 ? 'over' : l < 300000 ? 'warn' : ''); }
}
function student() {
    let t = task(), n = t.n, a = answers[step] || {}, count = answers.filter(x => legDone(x, t)).length;
    if (foreignWarn && lockedUntil <= Date.now())
        return uiText`<div class="student card center"><div class="done-mark warn-mark">!</div><h1>Šis ir cita izglītojamā iesniegums</h1><p class="lead" style="margin:8px auto 0">To var atvērt tikai nodarbību vadītājs. Darba laikā šāda darbība bloķē ierīci kā incidentu.</p><div class="unlock-actions">${btn(uiText('Saprotu'), 'foreignOk', '', 'primary lg')}</div></div>`;
    if (lockedUntil > Date.now())
        return uiText`<div class="student card center"><div class="done-mark locked-mark">!</div><h1>Darbs apturēts</h1><p class="lead" style="margin:8px auto 0">Parādi incidenta QR nodarbību vadītājam. Tavas atbildes ir saglabātas.</p>${incident?.type ? uiText`<p class="note mt-s"><strong>Apturēšanas iemesls</strong><br>${E(uiMessage(incident.type))}</p>` : ''}${incidentLink ? qrCanvas() + shortCodeGive('incident') : !task().ek && !standalone ? uiText`<div class="notice warn mt">Testa skats: uzdevums nav publicēts, tāpēc incidenta QR netiek veidots.</div><div class="unlock-actions">${practiceButton('Atbloķēt testu', 'testUnlock', 'primary')}</div>` : uiText`<p class="muted mt">Gatavo incidenta QR…</p><div class="unlock-actions">${btn(uiText('Izveidot QR vēlreiz'), 'retryIncident')}</div>`}<div class="unlock-separator"></div><h2>Nodarbību vadītāja atļauja turpināt</h2><p class="muted mt-s">Kad nodarbību vadītājs parāda atbloķēšanas QR, noskenē to. Tavas atbildes ir saglabātas.</p><div class="unlock-actions">${btn(icon('scan') + uiText('Skenēt nodarbību vadītāja QR'), 'scanUnlock', '', 'primary lg')}${!standalone && incidentLink ? practiceButton('Simulēt incidenta saņemšanu', 'receiveIncident') : ''}${!standalone && unlockToken ? practiceButton('Simulēt atbloķēšanu', 'demoUnlock') : ''}</div><p class="unlock-caption mt">Ja skenēšana nedarbojas, noskenē QR ar telefona kameru un atver saiti tajā pašā pārlūkā.</p></div>`;
    if (subview !== 'sent' && (studentReviewDue() || (standalone && !previewMode && submitting))) {
        return uiText`<section class="student card">${submitting
            ? uiText('<h1>Iesnieguma QR tiek sagatavots…</h1>')
            : `${uiText('<h1>Pārskata laiks ir beidzies</h1>')}${whoError() ? whoBlock(t) : ''}<div class="mt">${btn(uiText('Iesniegt darbu'), 'submit', '', 'primary lg')}</div>`}</section>`;
    }
    const w = windowOf(t), ph = phaseOf(t);
    if (subview !== 'sent' && timeUp() && !canSubmitExpiredWork())
        return uiText`<div class="student card center"><div class="done-mark locked-mark">⏱</div><h1>Darba laiks ir beidzies</h1><p class="lead" style="margin:8px auto 0">Šī uzdevuma laiks beidzās ${clockHM(w?.end ?? startedAt + t.limit * 60000 + timeExtra)}. Lūdz nodarbību vadītājam jaunu QR kodu.</p></div>`;
    if (subview !== 'sent' && (subview === 'tutorial' || (!tutorialDone && !canSubmitExpiredWork()))) return tutorial();
    if (ph === 'before' && subview !== 'sent')
        return uiText`<div class="student"><section class="card wait-card"><h2>${E(t.title)}</h2><p class="muted">Darbs sāksies visiem vienlaikus</p><div class="wait-box"><span class="wait-l">Līdz sākumam</span><div class="wait-clock" id="waitClock" role="timer">${fmtTime((w.start - now()) / 1000)}</div><div class="wait-times"><span>Sākums</span><b>${clockHM(w.start)}</b><span>Beigas</span><b>${clockHM(w.end)}</b></div></div>${clockSource === 'server' ? '' : uiText('<p class="muted small">Laiks pēc ierīces pulksteņa.</p>')}</section><section class="card"><h3>Kamēr gaidi, aizpildi savus datus</h3><p class="muted small">Bez vārda, grupas, skolas un nodarbību vadītāja darbs neatvērsies.</p><div class="mt-s">${whoBlock(t)}</div>${whoError() ? '' : uiText('<p class="chip ok mt-s">Dati aizpildīti — gaidi sākumu</p>')}</section><div class="center">${btn(uiText('Pamācība'), 'tutorialHelp', '', 'lg')}</div></div>`;
    // Bez vārda, grupas, skolas un nodarbību vadītāja kartīte neatveras (arī pēc kopīgā taimera sākuma).
    if (subview === 'form' && !timeUp() && whoError())
        return uiText`<div class="student"><section class="card"><h2>Vispirms tavi dati</h2><p class="muted mt-s">Ieraksti vārdu, uzvārdu, kursu vai grupu, skolas nosaukumu un izvēlies nodarbību vadītāju. Bez tiem darbu sākt nevar.${timeLeft() !== null ? uiText(' Laiks jau iet.') : ''}</p>${timeLeft() !== null ? `<div class="mt-s">${timerChip()}</div>` : ''}<div class="mt">${whoBlock(t)}</div></section><div class="actionbar full">${btn(uiText('Sākt darbu'), 'whoGo', '', 'primary lg')}</div></div>`;
    if (subview === 'preview') {
        const up = timeUp();
        const showPaperCard = t.paper !== 0;
        const showPaper = showPaperCard && paperView;
        const viewSwitch = showPaperCard ? uiText`<div class="rv-switch mt" role="group" aria-label="Skats">${btn(uiText('Saraksts'), 'paperView', '0', showPaper ? '' : 'on')}${btn(uiText('Papīra kartīte'), 'paperView', '1', showPaper ? 'on' : '')}</div>` : '';
        return uiText`<div class="student wide">${t.limit ? `<div class="row between">${timerChip()}</div>` : ''}<section class="card"><div class="leg-head" style="margin-top:0"><h2>Pārskati kartīti</h2><span class="chip">${count} no ${n} posmiem</span></div><p class="muted">Šeit ir tikai tavas atbildes. ${up ? uiText('Laiks ir beidzies, tāpēc labot vairs nevar.') : uiText('Ja pamani kļūdu, atgriezies un izlabo.')}</p> ${reviewUntil ? uiText`<p class="muted mt-s">Pārskats beidzas pēc ${retentionTimer('reviewTimer', reviewUntil)}. Tad rīks izveidos iesnieguma QR.</p>` : ''}<div class="mt prev-who">${whoCard(t)}</div>${issuesNote()}${viewSwitch}<div class="mt">${showPaper ? uiText`<p class="muted small">Tā kartīte izskatītos, aizpildot ar roku.</p>${sheet()}` : reviewList(t, up)}</div></section><div class="actionbar ${up ? 'full' : ''}">${up ? '' : btn(uiText('Labot'), 'backForm', '', 'lg')}${btn(uiText('Iesniegt darbu'), 'submit', '', 'primary lg')}</div>${submitAsk ? submitModal() : ''}</div>`;
    }
    if (subview === 'testResult') {
        const r = assess({ answers }), cols = fields.filter(([k]) => r.rows.some(row => row[k].score !== null)), empty = r.rows.flatMap(row => cols.map(([k]) => row[k])).filter(c => c.score !== null && !String(c.v || '').trim()).length;
        const cell = c => { const v = String(c.v || '').trim(), st = !v ? 'empty' : c.s; return `<td class="tr-${st}"><span class="tr-v">${v ? E(v) : uiText('tukšs')}</span>${st !== 'ok' ? uiText`<small>pareizi ${E(c.p || '–')}</small>` : ''}</td>`; };
        const rows = r.rows.map((row, i) => `<tr><th>${seg(i, n)}</th>${cols.map(([k]) => row[k].score === null ? '<td class="tr-skip">—</td>' : cell(row[k])).join('')}</tr>`).join('');
        const tile = (v, l, c) => `<div class="tr-tile ${c}"><b>${v}</b><span>${l}</span></div>`;
        return uiText`<div class="student wide"><section class="card tr-sum"><div><p class="muted">Testa rezultāts — izglītojamais to neredz</p><div class="tr-pct">${r.pct}%</div><div class="mark">${cfg.gradeMode !== 'procenti' ? markHtml(r.pct) : ''}</div><p class="muted">${pts(r.points)} no ${pts(r.total)} punktiem</p></div><div class="tr-tiles">${tile(r.ok, uiText('precīzi'), 'ok')}${tile(r.near, uiText('pielaidē'), 'near')}${tile(r.bad - empty, uiText('kļūdas'), 'bad')}${tile(empty, uiText('tukši'), 'empty')}</div></section>` +
            uiText`<section class="card"><h3>Pa posmiem</h3><div class="rt-wrap mt-s"><table class="rvt trt"><thead><tr><th>Posms</th>${cols.map(([k, l]) => `<th>${E(k === 'angle' ? uiText('Direkcijas leņķis') : l)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div><p class="muted small mt-s"><span class="tr-key ok"></span>precīzi <span class="tr-key near"></span>pielaidē <span class="tr-key bad"></span>kļūda <span class="tr-key empty"></span>tukšs — zem vērtības pareizā atbilde.</p></section>` +
            uiText`<div class="unlock-actions">${btn(uiText('Labot atbildes'), 'backForm', '', 'primary')}${btn(uiText('Sākt no jauna'), 'reset', '', 'ghost')}</div><p class="note">Uzdevums nav publicēts, tāpēc QR netiek veidots. Publicē to, lai izglītojamie varētu iesniegt darbus.</p></div>`;
    }
    if (subview === 'sent' && receiptReturnOpen && completionView?.returnInfo) {
        return uiText`<section class="student card center"><h1>Lūgt labot iesniegumu</h1>
            <p class="lead">Parādi šo labošanas atļaujas pieprasījuma QR nodarbību vadītājam. Pēc tam šajā ierīcē noskenē viņa izsniegto atļaujas QR.</p>
            <p class="mt"><strong>Laiks atļaujas saņemšanai</strong> ${retentionTimer('receiptTimer', completionView.expiresAt)}</p>
            ${qrCanvas()}${shortCodeGive('permission')}
            <div class="unlock-actions">${btn(icon('scan') + uiText('Skenēt nodarbību vadītāja QR'), 'scanUnlock', '', 'primary lg')}
                ${btn(uiText('Atpakaļ uz iesnieguma QR'), 'receiptReturnCancel', '', 'ghost')}</div></section>`;
    }
    if (subview === 'sent')
        return uiText`<div class="student center"><section class="card"><div class="done-mark">✓</div><h1>Darbs gatavs iesniegšanai</h1><p class="lead" style="margin:8px auto 0">Parādi šo QR nodarbību vadītājam. Darbs ir iesniegts tikai tad, kad nodarbību vadītājs to noskenējis.</p>${completionView ? uiText`<p class="mt"><strong>Laiks iesniegšanai</strong> ${retentionTimer('receiptTimer', completionView.expiresAt)}</p>` : ''}${qrCanvas()}${shortCodeGive('submission')}<p class="muted small">Ja QR neizdodas nolasīt, palielini ekrāna spilgtumu vai nokopē kodu un nosūti nodarbību vadītājam.</p><p class="muted small">Kad nodarbību vadītājs parāda tavu rezultāta QR, noskenē to šeit.</p><div class="unlock-actions">${btn(uiText('Skenēt rezultāta QR'), 'scanFeedback', '', 'primary')}${!standalone ? practiceButton('Simulēt saņemšanu', 'receiveDemo') : ''}${btn(uiText('Kopēt iesnieguma kodu'), 'copySubmission')}${completionView?.returnInfo ? btn(uiText('Lūgt labot iesniegumu'), 'receiptReturn') : ''}${btn(uiText('Sākt jaunu uzdevumu'), 'studentTransitionAsk', 'new')}</div></section></div>`;
    const ro = timeUp() ? 'readonly' : '', digits = coordinateDigits(t.digits);
    const fieldHtml = k => {
        const l = fields.find(f => f[0] === k)[1], err = touched.has(step + ':' + k) || visited.has(step) ? fieldError(k, a[k], t) : '';
        const need = t.given[k] ? ' <span class="chip">dots</span>' : '';
        const max = TEXT_MAX[k] ? `maxlength="${TEXT_MAX[k]}"` : k === 'angle' ? 'maxlength="6"' : k === 'distance' ? 'maxlength="8"' : '';
        const lab = k === 'distance' && t.sc ? uiText`Attālums dabā (m)<span class="lab-sub">kartes mērogs 1:${(t.sc * 1000).toLocaleString('lv-LV').replace(/\u00a0/g, ' ')}</span>` : l;
        const showCalcHint = k === 'distance' && !t.given[k] && !ro && !learnerDesktopLayout() && studentCalculatorAllowed(t);
        const attrs = `id="f-${k}" ${max} aria-invalid="${err ? 'true' : 'false'}" aria-describedby="err-${k}${showCalcHint ? ' distanceCalcHint' : ''}" ${LEARNER_ENTRY_ATTR}`;
        const placeholder = isCoordinateField(k) ? digitLabel(digits) : k === 'angle' ? uiText('grādi, piem. 126') : k === 'distance' ? uiText('metri, piem. 350') : '';
        const control = t.given[k]
            ? input(k, a[k], `${attrs} readonly`, placeholder, digits)
            : answerInput(k, step, k, attrs, placeholder, digits, l, `data-answer="${k}" data-leg="${step}"`);
        return `<div><div class="lab-row"><label for="f-${k}">${lab}${need}</label></div>${control}${showCalcHint ? distanceCalcHint('distanceCalcHint') : ''}<p class="field-err" id="err-${k}" role="alert">${E(err)}</p></div>`;
    };
    return uiText`<div class="student ${fillMode === 'card' ? 'wide' : ''}"><div class="stu-top"><div class="stu-head"><span class="t"><b>${E(t.title)}</b></span>${t.leaves && leaveCount ? uiText`<span class="chip warn" data-tooltip="Iziešanas no darba lapas">⚠ ${leaveCount}/${t.leaves}</span>` : ''}<span class="chip route-progress" id="routeProgress" role="status" data-tooltip="Aizpildītie posmi">${count}/${n}</span>${timerChip()}</div>${course(t)}</div>` +
        whoCard(t) + modeSwitch() + coordEntryMenu(t) + (fillMode === 'card' ? cardForm(t) :
        `<section class="card leg-card"><div class="leg-head"><h2>${seg(step, n)}</h2><span class="of">${step + 1}. posms no ${n}</span></div>` +
        `<div class="fields"><div class="pair">${fieldHtml('from')}${fieldHtml('to')}</div><div class="pair">${fieldHtml('angle')}${fieldHtml('distance')}</div>${fieldHtml('legend')}${fieldHtml('notes')}${fieldHtml('mark')}</div></section>` +
        uiText`<div class="actionbar"><button class="lg" data-a="prev" ${step === 0 ? 'disabled' : ''}>Iepriekšējais</button>${step < n - 1 ? btn(uiText('Nākamais posms'), 'next', '', 'primary lg') : btn(uiText('Pārskatīt kartīti'), 'preview', '', 'primary lg')}</div>`) +
        `<div class="stu-foot">${fillMode === 'card' || step < n - 1 ? btn(uiText('Pārskatīt kartīti'), 'preview', '', 'lg') : ''}${btn(uiText('Pamācība'), 'tutorialHelp', '', 'lg')}</div>` +
        (standalone ? uiText`<p class="saved-note">${icon('data')}<span>Atbildes saglabājas šajā telefonā pēc katra cipara. Ja lapa aizveras, atver to pašu QR vai saiti vēlreiz <b>tajā pašā pārlūkā</b> — darbs turpināsies.</span></p>` : '') +
        (!standalone && !realPreview ? uiText`<section class="card quiet mt-l"><h3>Nodarbību vadītāja testa rīki</h3><p class="muted small">Izglītojamie šo daļu neredz.</p><div class="row mt-s">${btn(uiText('Aizpildīt testa atbildes'), 'demo', '', 'sm')}${btn(uiText('Simulēt pārkāpumu'), 'testViolation', '', 'sm danger')}${btn(uiText('Sākt no jauna'), 'reset', '', 'sm ghost')}</div></section>` : '') + `</div>`;
}

// Distances josla: aktīvo posmu ritina redzamajā daļā; malu izbalēšana un bultiņas rāda, ka var ritināt.
function courseEdges() {
    const c = document.querySelector?.('.course'), w = c?.parentElement; if (!c || !w?.classList) return;
    w.classList.toggle('can-left', c.scrollLeft > 4);
    w.classList.toggle('can-right', c.scrollLeft + c.clientWidth < c.scrollWidth - 4);
}
function fitCourse() {
    const c = document.querySelector?.('.course'); if (!c) return;
    const a = c.querySelector('.kp.active'), r = c.getBoundingClientRect(), ar = a?.getBoundingClientRect();
    if (ar) c.scrollTo({ left: Math.max(0, c.scrollLeft + ar.left - r.left - r.width / 2 + ar.width / 2), behavior: 'instant' });
    courseEdges(); setTimeout(courseEdges, 60);
}
document.addEventListener('scroll', e => { if (e.target?.classList?.contains('course')) courseEdges(); }, true);
window.addEventListener('resize', () => courseEdges());

// Vārds, grupa, nodarbību vadītājs — vienādi visos skatos (gaidīšana, darbs, pārskats pirms iesniegšanas).
function whoBlock(t = task()) { return uiText`<div class="who"><div><label for="name">Vārds, uzvārds</label><input id="name" value="${E(name)}" maxlength="80" ${LEARNER_ENTRY_ATTR} autocapitalize="words" enterkeyhint="next" aria-invalid="${touched.has('name') && nameError() ? 'true' : 'false'}"><p class="field-err" id="err-name">${touched.has('name') ? E(nameError()) : ''}</p></div><div><label for="studentGroup">Kurss vai grupa</label><input id="studentGroup" value="${E(studentGroup)}" maxlength="60" ${LEARNER_ENTRY_ATTR} enterkeyhint="next" aria-invalid="${touched.has('studentGroup') && groupError() ? 'true' : 'false'}"><p class="field-err" id="err-studentGroup">${touched.has('studentGroup') ? E(groupError()) : ''}</p></div><div><label for="studentSchool">Skolas nosaukums</label><input id="studentSchool" required value="${E(studentSchool)}" maxlength="100" autocomplete="organization" enterkeyhint="next" aria-describedby="err-studentSchool" aria-invalid="${touched.has('studentSchool') && schoolError() ? 'true' : 'false'}"><p class="field-err" id="err-studentSchool">${touched.has('studentSchool') ? E(schoolError()) : ''}</p></div>${insField(t)}</div>`; }
// Nodarbību vadītāja lauks: izvēlne, ja nodarbību vadītājs ievadījis sarakstu (ar iespēju ierakstīt citu), citādi teksta lauks.
function insField(t = task()) {
    const list = t.ins || [], bad = touched.has('studentIns') && insError(), err = `<p class="field-err" id="err-studentIns">${bad ? E(insError()) : ''}</p>`;
    const text = (lbl = true) => `${lbl ? uiText('<label for="studentIns">Nodarbību vadītājs</label>') : ''}<input id="studentIns" value="${E(studentIns)}" maxlength="60" ${LEARNER_ENTRY_ATTR} autocapitalize="words" enterkeyhint="done" placeholder="${list.length ? uiText('Ieraksti nodarbību vadītāja vārdu') : ''}" aria-invalid="${bad ? 'true' : 'false'}">`;
    if (!list.length) return `<div class="who-ins">${text()}${err}</div>`;
    const sel = insOther ? '__other' : list.includes(studentIns) ? studentIns : '';
    // Rīka stila izvēle (nevis pārlūka noklusētais saraksts): katrs nodarbību vadītājs kā poga, izvēlētais iezīmēts.
    const opt = (v, label, on, extra = '') => `<button type="button" class="ins-opt ${on ? 'on' : ''} ${extra}" role="radio" aria-checked="${on}" data-a="pickIns" data-v="${v}"><span class="ins-dot" aria-hidden="true"></span><span class="ins-name">${label}</span></button>`;
    return uiText`<div class="who-ins"><span class="lbl" id="insLbl">Nodarbību vadītājs</span><div class="ins-pick ${bad && !insOther ? 'bad' : ''}" role="radiogroup" aria-labelledby="insLbl">${list.map((n, i) => opt(i, E(n), sel === n)).join('')}${opt('other', uiText('Cits — ierakstīt'), sel === '__other', 'other')}</div>${insOther ? `<div class="mt-s">${text(false)}</div>` : ''}${err}</div>`;
}

// Brīdinājums, ja šajā pārlūkā darbs var pazust (nav saglabāšanas vai iebūvēts lietotnes pārlūks).
function storageWarning() {
    if (!standalone) return '';
    if (!storageOk()) return uiText`<div class="notice bad">Šis pārlūks neļauj saglabāt darbu (privātais režīms?). Neaizver lapu, vai atver saiti parastā Safari vai Chrome logā.</div>`;
    if (inAppBrowser()) return uiText`<div class="notice warn">Saite atvērta lietotnes iebūvētajā pārlūkā — tur darbs var pazust. Atver to Safari vai Chrome: ${btn(uiText('Kopēt saiti'), 'copyHere', '', 'sm')}</div>`;
    return '';
}

// Vārda/grupas bloks darba laikā: sakļauts, kad aizpildīts (aizņem mazāk vietas); atveras, ja kaut kas trūkst.
let whoOpen = false, submitAsk = false;
function whoCard(t = task()) {
    const open = whoOpen || !!whoError();
    const sum = [name.trim(), studentGroup.trim(), studentSchool.trim(), studentIns.trim()].filter(Boolean).map(E).join(', ') || 'Tavi dati';
    return `<section class="card who-card ${open ? 'open' : ''}"><button type="button" class="who-sum" data-a="whoToggle" aria-expanded="${open}"><span class="who-ic">${icon('user')}</span><span class="who-txt">${sum}</span><span class="who-chev" aria-hidden="true"></span></button>${open ? `<div class="mt">${whoBlock(t)}</div>` : ''}</section>`;
}
// Nepilnīgas kartītes kopsavilkums pārskatā.
function issueCount() { const e = cardErrors(); return { empty: e.filter(x => /Aizpildi/.test(x[3])).length, bad: e.filter(x => !/Aizpildi/.test(x[3])).length, legs: new Set(e.map(x => x[0])).size }; }
function issuesNote() {
    const c = issueCount(); if (!c.empty && !c.bad) return '';
    return `<div class="issues mt"><b>${c.empty ? `${c.empty} ${c.empty === 1 ? uiText('lauks nav aizpildīts') : uiText('lauki nav aizpildīti')}` : ''}${c.empty && c.bad ? ', ' : ''}${c.bad ? uiText`${c.bad} ar nepareizu formātu` : ''}</b><span>${timeUp() ? uiText('Laiks beidzies — vari iesniegt kā ir.') : uiText('Vari atgriezties un aizpildīt vai iesniegt kā ir.')}</span></div>`;
}
// Apstiprinājums nepilnīgai kartītei: jāpavelk slīdnis līdz galam.
function submitModal() {
    const c = issueCount();
    return uiText`<div class="modal-back" role="dialog" aria-modal="true" aria-labelledby="smT"><div class="modal"><h2 id="smT">Iesniegt nepabeigtu kartīti?</h2><p>${c.empty ? `<b>${c.empty}</b> ${c.empty === 1 ? uiText('lauks nav aizpildīts') : uiText('lauki nav aizpildīti')}` : ''}${c.empty && c.bad ? ' un ' : ''}${c.bad ? uiText`<b>${c.bad}</b> ar nepareizu formātu` : ''} (${c.legs} ${c.legs === 1 ? uiText('posmā') : uiText('posmos')}). Pēc iesniegšanas atbildes no šīs ierīces tiks dzēstas.</p>${slideConfirm(uiText('Velc līdz galam, lai iesniegtu'), 'submitForce')}${timeUp() ? '' : btn(uiText('Atgriezties un aizpildīt'), 'submitBack', '', 'lg ghost full')}${btn(uiText('Atcelt'), 'submitCancel', '', 'lg ghost full')}</div></div>`;
}
function slideConfirm(label, action) {
    return uiText`<div class="slide" data-slide="${action}"><div class="slide-fill"></div><span class="slide-txt">${E(label)}</span><button type="button" class="slide-knob" aria-label="${E(label)} ${E(uiText('(vai spied bultiņu pa labi)'))}">${icon('arrow')}</button><button type="button" hidden data-a="${action}"></button></div>`;
}
// Slīdņa vilkšana (pele, pirksts, tastatūra).
if (typeof document !== 'undefined' && document.addEventListener) {
    let drag = null;
    const setX = (d, x) => { const max = d.el.clientWidth - d.knob.offsetWidth - 8; d.x = Math.max(0, Math.min(max, x)); d.knob.style.transform = `translateX(${d.x}px)`; d.el.querySelector('.slide-fill').style.width = (d.x + d.knob.offsetWidth / 2 + 4) + 'px'; d.el.classList.toggle('near', d.x > max * .6); return max; };
    const finish = d => { const max = d.el.clientWidth - d.knob.offsetWidth - 8; if (d.x >= max * .94) { setX(d, max); d.el.classList.add('done'); try { navigator.vibrate?.(30); } catch { } setTimeout(() => d.el.querySelector('[hidden][data-a]')?.click(), 120); } else { d.knob.style.transition = 'transform .2s'; setX(d, 0); setTimeout(() => { d.knob.style.transition = ''; }, 220); } };
    document.addEventListener('pointerdown', e => { const k = e.target.closest?.('.slide-knob'); if (!k) return; const el = k.closest('.slide'); drag = { el, knob: k, x0: e.clientX, x: 0 }; try { k.setPointerCapture(e.pointerId); } catch { } e.preventDefault(); });
    document.addEventListener('pointermove', e => { if (drag) setX(drag, e.clientX - drag.x0); });
    document.addEventListener('pointerup', () => { if (drag) { finish(drag); drag = null; } });
    document.addEventListener('pointercancel', () => { if (drag) { drag.x = 0; finish(drag); drag = null; } });
    document.addEventListener('keydown', e => { const k = e.target.closest?.('.slide-knob'); if (!k || !['ArrowRight', 'End'].includes(e.key)) return; const d = { el: k.closest('.slide'), knob: k, x: 0 }; const max = setX(d, 1e6); d.x = max; finish(d); e.preventDefault(); });
}
// Iesniegšana: nepilnīgai kartītei vispirms jautā (slīdnis). Atgriež true, ja iesniegts.
async function askSubmit(force = false) {
    if (whoError()) { whoOpen = true; throw Error(whoError()); }
    if (hasFieldLimits(task())) syncFieldUsage();
    if (!force && cardErrors().length) { submitAsk = true; return false; }
    submitAsk = false; await submit(); return true;
}

// Pārskats (6.9): īsta kartītes tabula kā vadītāja panelī — rindas = posmi, visas kolonnas; tukšie lauki iezīmēti; vērtības aizmiglotas.
let paperView = false;
function reviewList(t = task(), up = timeUp()) {
    const n = t.n, pn = ptNames(n);
    const head = fields.map(([k, l]) => `<th>${E(l.replace(/ \((?:metri|metres)\)$/, ''))}</th>`).join('');
    const rows = answers.map((a, i) => {
        const errs = Object.fromEntries(legErrors(a, t).map(([k, , e]) => [k, e]));
        const cells = fields.map(([k]) => {
            const v = String(a[k] ?? '').trim(), rejected = limitedAnswer(k, i, t) && answerAllowance(k, i, t).rejected, e = errs[k], tag = k === 'from' ? pn[i] : k === 'to' ? pn[i + 1] : '';
            return `<td class="${rejected ? 'bad' : e ? (v ? 'bad' : 'empty') : ''} ${k === 'from' || k === 'to' ? 'mono' : ''}">${tag ? `<span class="rt-pt">${E(ptShort(tag))}</span>` : ''}${rejected || v ? reviewValue(k, i, v, t) : `<span class="rt-empty">${e ? uiText('tukšs') : '—'}</span>`}${v && e ? `<small>${E(e)}</small>` : ''}</td>`;
        }).join('');
        return `<tr><th scope="row"><div class="rt-n"><span>${i + 1}.</span>${up ? '' : uiText`<button type="button" class="rt-edit" data-a="editLeg" data-v="${i}" aria-label="Labot ${E(seg(i, n))}">${icon('edit')}</button>`}</div></th>${cells}</tr>`;
    }).join('');
    return uiText`<p class="muted small rv-help">Ritini tabulu uz sāniem. Atbildes vari apskatīt ar pogu „Atklāt”.</p><div class="rt-wrap"><table class="rvt"><thead><tr><th>N. p. k.</th>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

// ---------- Pildīšana „Kartīte” (6.9): kā papīra kartītē ----------
// Telefonā koordinātes ievada katram punktam. Datorā tabulas rinda atbilst vienam posmam.
let fillMode = 'card', colIdx = 0;
const ptTitle = (j, n) => { const p = ptNames(n)[j]; return j === 0 ? (p === 'S' ? uiText('Starts (S)') : 'Starts — ' + p) : j === n ? (p === 'F' ? uiText('Finišs (F)') : uiText('Finišs — ') + p) : p; };
// Kolonnas papīra kartītes secībā. 'pt' — punkta koordinātes (aizpilda posma „No” un iepriekšējā posma „Uz”).
function cardCols(t = task()) {
    const out = [];
    const digits = coordinateDigits(t.digits);
    if (learnerDesktopLayout()) {
        if (!t.given.from) out.push({ k: 'from', label: uiText('Koordinātes no'), hint: digitLabel(digits) });
        if (!t.given.to) out.push({ k: 'to', label: uiText('Koordinātes uz'), hint: digitLabel(digits) });
    } else if (!(t.given.from && t.given.to)) out.push({ k: 'pt', label: uiText('Koordinātes'), hint: digitLabel(digits) });
    [['angle', uiText('Direkcijas leņķis'), uiText('grādi, 0–360')], ['distance', uiText('Attālums'), uiText('metri dabā')], ['legend', uiText('Leģenda'), uiText('par nākamo punktu')], ['notes', uiText('Piezīmes'), uiText('par nākamo punktu')], ['mark', uiText('Marķējums'), uiText('kods nākamajā punktā')]]
        .forEach(([k, label, hint]) => { if (!t.given[k]) out.push({ k, label, hint }); });
    return out;
}
const COL_SHORT = { pt: 'Koord.', from: 'Koord. no', to: 'Koord. uz', angle: 'Dir. ∢', distance: uiText('Attālums'), legend: uiText('Leģenda'), notes: uiText('Piezīmes'), mark: uiText('Marķ.') };
// Telefona punkta ievade izvēlas atbilstošo rediģējamo koordinātu kolonnu.
function pointField(j, t) {
    if (j === 0) return ['from', 0];
    if (j === t.n) return ['to', j - 1];
    if (t.given.from || (!t.given.to && !answers[j]?.from && answers[j - 1]?.to)) return ['to', j - 1];
    return ['from', j];
}
function cellGet(k, j, t = task()) {
    const [field, leg] = k === 'pt' ? pointField(j, t) : [k, j];
    return answers[leg]?.[field] ?? '';
}
function cellSet(k, j, v) {
    const t = task();
    const [field, leg] = k === 'pt' ? pointField(j, t) : [k, j];
    const row = answers[leg];
    if (!row || t.given[field]) return;
    const previous = row[field];
    row[field] = v;
    actField(leg, field, previous, v);
    if (field === 'from' || field === 'to') {
        delete row['_a' + field];
        linkPoints(leg, field, v, previous, t);
    }
}
function cellErr(k, j) { const t = task(); if (!touched.has('c:' + k + ':' + j)) return ''; return fieldError(k === 'pt' ? pointField(j, t)[0] : k, cellGet(k, j, t), t); }
const cellRows = (k, n) => k === 'pt' ? n + 1 : n;
const rowLabel = (k, j, n) => k === 'pt' ? ptTitle(j, n) : ['angle', 'distance'].includes(k) ? seg(j, n) : 'par ' + ptNames(n)[j + 1];
function cellInput(k, j) {
    const t = task(), digits = coordinateDigits(t.digits);
    const v = cellGet(k, j, t), f = k === 'pt' ? pointField(j, t)[0] : k, coord = f === 'from' || f === 'to', ro = timeUp() || t.given[f] ? 'readonly' : '', err = cellErr(k, j);
    const max = TEXT_MAX[f] ? `maxlength="${TEXT_MAX[f]}"` : f === 'angle' ? 'maxlength="6"' : f === 'distance' ? 'maxlength="8"' : '';
    const hint = k === 'distance' && !ro && !learnerDesktopLayout() && studentCalculatorAllowed(t) ? `distanceCalcHint-${j}` : '';
    const label = k === 'from' || k === 'to' ? `${k === 'from' ? uiText('Koordinātes no') : uiText('Koordinātes uz')}, ${seg(j, t.n, t.pts)}` : rowLabel(k, j, t.n);
    const attrs = `id="c-${k}-${j}" ${max} aria-invalid="${err ? 'true' : 'false'}" ${hint ? `aria-describedby="${hint}"` : ''} ${LEARNER_ENTRY_ATTR}`;
    const placeholder = coord ? digitLabel(digits) : f === 'angle' ? uiText('grādi') : f === 'distance' ? uiText('metri') : '';
    const control = t.given[f]
        ? input(f, v, `${attrs} data-cell="${k}:${j}" aria-label="${E(label)}" readonly`, placeholder, digits)
        : answerInput(k, j, f, attrs, placeholder, digits, label, `data-cell="${k}:${j}"`);
    return control + (hint ? distanceCalcHint(hint) : '');
}
function modeSwitch() {
    return uiText`<div class="fm-switch" role="group" aria-label="Pildīšanas veids">${btn(icon('table') + uiText('Kartīte'), 'fillMode', 'card', fillMode === 'card' ? 'on' : '')}${btn(icon('list') + 'Pa posmiem', 'fillMode', 'legs', fillMode === 'legs' ? 'on' : '')}</div>`;
}
function colDone(k) { const n = task().n, r = cellRows(k, n); let c = 0; for (let j = 0; j < r; j++) if (String(cellGet(k, j)).trim()) c++; return [c, r]; }
function cardForm(t = task()) {
    const n = t.n;
    if (learnerDesktopLayout()) {
        const head = fields.map(([k, label]) => `<th scope="col">${E(label)}${t.given[k] ? `<small>${E(uiText('Dots uzdevumā'))}</small>` : ''}</th>`).join('');
        const rows = answers.map((row, i) => `<tr><th scope="row">${E(seg(i, n))}</th>${fields.map(([k]) => `<td>${t.given[k] ? `<span class="muted">${E(row[k] ?? '')}</span>` : cellInput(k, i)}</td>`).join('')}</tr>`).join('');
        return uiText`<section class="card cf"><div class="cf-table-wrap"><table class="cf-table"><thead><tr><th scope="col">Posms</th>${head}</tr></thead><tbody>${rows}</tbody></table></div><p class="hint">Viena punkta koordinātes aizpildās visos posmos, kuros tam ir tas pats nosaukums. Ar Enter pārej uz nākamo rindu.</p>${btn(uiText('Iesniegt darbu'), 'submit', '', 'primary lg cf-submit mt')}</section>`;
    }
    const cols = cardCols(t);
    if (!cols.length) return '';
    colIdx = Math.max(0, Math.min(colIdx, cols.length - 1));
    const last = colIdx >= cols.length - 1;
    const nav = `<div class="cf-nav ${colIdx === 0 ? 'one' : ''}">${colIdx === 0 ? '' : btn(uiText('← Iepriekšējā'), 'colStep', '-1', 'ghost')}${last ? btn(uiText('Pārskatīt kartīti'), 'preview', '', 'primary') : btn(uiText('Nākamā kolonna →'), 'colStep', '1', 'primary')}</div>`;
    const pips = uiText`<div class="cf-pips" role="tablist" aria-label="Kolonnas">${cols.map((c, j) => { const [d, r] = colDone(c.k); return `<button type="button" role="tab" class="cf-pip ${j === colIdx ? 'on' : ''} ${d === r ? 'full' : ''}" data-a="col" data-v="${j}" aria-selected="${j === colIdx}" data-tooltip="${E(c.label)}"><span>${E(COL_SHORT[c.k])}</span><i data-colc="${c.k}">${d}/${r}</i></button>`; }).join('')}</div>`;
    const slides = cols.map((c, ci) => `<div class="cf-slide" data-col="${ci}"><div class="cf-head"><h2>${E(c.label)}</h2><span class="muted">${E(c.hint)}</span></div>${Array.from({ length: cellRows(c.k, n) }, (_, j) => `<div class="cf-row"><label for="c-${c.k}-${j}">${E(rowLabel(c.k, j, n))}</label>${cellInput(c.k, j)}</div>`).join('')}</div>`).join('');
    return `<section class="card cf cf-phone">${pips}<div class="cf-slides" id="cfSlides">${slides}</div></section>${nav}`;
}
function cellError(k, j) { const el = $(`c-${k}-${j}`); if (el?.setAttribute) el.setAttribute('aria-invalid', cellErr(k, j) ? 'true' : 'false'); }
function updateCardProgress() { document.querySelectorAll?.('[data-colc]').forEach(i => { const [d, r] = colDone(i.dataset.colc); i.textContent = `${d}/${r}`; i.closest('.cf-pip')?.classList.toggle('full', d === r); }); }
function scrollCardCol(focus = false) {
    const s = $('cfSlides');
    if (!s?.scrollTo) return;
    s.scrollTo({ left: colIdx * s.clientWidth, behavior: 'instant' });
    if (focus) { try { const c = document.querySelector('.cf'), top = document.querySelector('.stu-top'), off = (top?.getBoundingClientRect().bottom || 0) + 8; if (c) window.scrollBy({ top: c.getBoundingClientRect().top - off, behavior: 'instant' }); } catch { } setTimeout(() => { const c = cardCols()[colIdx]; if (!c) return; const r = cellRows(c.k, task().n); let j = 0; while (j < r - 1 && String(cellGet(c.k, j)).trim()) j++; $(`c-${c.k}-${j}`)?.focus?.({ preventScroll: true }); }, 60); }
}
if (typeof document !== 'undefined' && document.addEventListener) {
    let tm = 0;
    document.addEventListener('scroll', e => {
        const s = e.target; if (s?.id !== 'cfSlides') return;
        clearTimeout(tm); tm = setTimeout(() => { const j = Math.round(s.scrollLeft / Math.max(1, s.clientWidth)); if (j !== colIdx && j >= 0 && j < cardCols().length) { colIdx = j; saveDraft(); render(); } }, 160);
    }, true);
    document.addEventListener('keydown', e => {
        const t = e.target; if (e.key !== 'Enter' || !t?.matches?.('input[data-cell]')) return;
        e.preventDefault(); const [k, j] = t.dataset.cell.split(':'), n = task().n;
        if (+j < cellRows(k, n) - 1) {
            const next = $(`c-${k}-${+j + 1}`), editor = next?.closest?.('.field-editor');
            if (editor?.hidden) next.closest('.field-box').querySelector('[data-field-edit], button:not(:disabled)')?.focus();
            else next?.focus?.();
            return;
        }
        if (!learnerDesktopLayout() && colIdx < cardCols().length - 1) { colIdx++; saveDraft(); render(); scrollCardCol(true); }
    });
    let wide = learnerDesktopLayout(); window.addEventListener?.('resize', () => { const w = learnerDesktopLayout(); if (w !== wide && page === 'student' && fillMode === 'card' && subview === 'form' && !document.activeElement?.dataset?.cell) render(); wide = w; });
}

// Saista tikai viena punkta koordinātu laukus, arī tad, ja maršruts punktā atgriežas.
function linkPoints(i, k, v, previous = '', t = task()) {
    const source = k === 'from' ? i : i + 1;
    const points = ptNames(t.n, t.pts);
    points.forEach((point, j) => {
        if (point !== points[source]) return;
        for (const [field, leg] of [['from', j], ['to', j - 1]]) {
            const row = answers[leg];
            if (!row || t.given[field] || (leg === i && field === k)) continue;
            const cur = String(row[field] ?? '');
            const auto = '_a' + field;
            if (!limitedAnswer(k, i, t) && cur && cur !== row[auto] && cur !== previous) continue;
            row[field] = v;
            row[auto] = v;
            const input = $(`c-${field}-${leg}`);
            if (input && !input.dataset?.fieldEntry) { input.value = v; cellError(field, leg); }
        }
        const input = $(`c-pt-${j}`);
        if (input && !input.dataset?.fieldEntry && j !== source) {
            input.value = cellGet('pt', j, t);
            cellError('pt', j);
        }
    });
}

function limitLabel(action, remaining) {
    return Number.isFinite(remaining) ? `${action} (${remaining})` : action;
}
function fieldIconButton(action, glyph, remaining, label, attrs) {
    const count = Number.isFinite(remaining) ? remaining : '';
    return `<button type="button" class="field-icon" data-tooltip="${E(action)}"
        aria-label="${E(limitLabel(action, remaining) + (label ? ', ' + label : ''))}" ${attrs}>${icon(glyph)}<span>${count}</span></button>`;
}
function fieldRevealButton(k, j, t, label) {
    const { key, mayReveal } = answerAllowance(k, j, t);
    return fieldIconButton(uiText('Atklāt'), 'eye', mayReveal, label, `data-field-reveal="${k}:${j}" data-usage-key="${E(key)}"
        data-field-label="${E(label)}" ${mayReveal && answerRevealDuration(t) ? '' : 'disabled'}`);
}
function fieldReadOnly(field, label) {
    return `<input type="text" class="field-value ${isCoordinateField(field) ? 'mono' : ''}" readonly data-field-value tabindex="-1"
        ${LEARNER_ENTRY_ATTR} aria-label="${E(label || uiText('Atbildes vērtība'))}" hidden>`;
}
function reviewValue(k, j, value, t = task()) {
    if (t.given[k]) return E(value);
    if (limitedAnswer(k, j, t) && answerAllowance(k, j, t).rejected) {
        return `<span class="field-err">${E(uiText('Lauks bloķēts un nav aizpildīts.'))}</span>`;
    }
    const label = fields.find(([field]) => field === k)?.[1] || '';
    return `<div class="field-box"><div class="field-actions" data-field-actions>${fieldRevealButton(k, j, t, label)}</div>
        ${fieldReadOnly(k, label)}</div>`;
}
function answerFieldActions(k, j, label, t) {
    const { filled, mayEdit, rejected } = answerAllowance(k, j, t);
    if (!filled && !rejected) return '';
    const editable = !timeUp() && !studentReviewDue();
    return `${filled ? fieldRevealButton(k, j, t, label) : ''}${editable && mayEdit
        ? fieldIconButton(uiText('Labot'), 'edit', mayEdit, label, 'data-field-edit')
        : editable ? fieldIconButton(uiText('Lūgt atļauju lauka labošanai'), 'key', Infinity, label, 'data-field-unlock') : ''}`;
}
function answerInput(k, j, field, attrs, placeholder, digits, label, liveAttrs) {
    const t = task(), { key, filled, rejected } = answerAllowance(k, j, t);
    const masked = limitedAnswer(k, j, t), showEditor = !filled && !rejected;
    const mode = masked ? 'data-field-masked' : liveAttrs;
    const editor = input(field, '', `${attrs} type="text" data-field-entry="${k}:${j}" ${mode}
        ${timeUp() ? 'readonly' : ''} aria-label="${E(label)}"`, placeholder, digits);
    return `<div class="answer-field ${rejected ? 'rejected' : ''}" data-answer-field="${k}:${j}" data-usage-key="${E(key)}" data-field-label="${E(label)}">
        <div class="field-box">
            <div class="field-actions" data-field-actions ${showEditor ? 'hidden' : ''}>${answerFieldActions(k, j, label, t)}</div>
            <div class="field-editor" ${showEditor ? '' : 'hidden'}>${editor}${masked ? '<span class="field-echo" aria-hidden="true"></span>' : ''}</div>
            ${fieldReadOnly(field, label)}
        </div>
        <p class="field-err" data-field-error role="alert" ${rejected ? '' : 'hidden'}>${rejected ? E(uiText('Atkārtota tā pati vērtība. Lauks nav aizpildīts.')) : ''}</p>
    </div>`;
}
function answerFieldMode(box, mode) {
    box.querySelector('[data-field-actions]').hidden = mode !== 'actions';
    box.querySelector('[data-field-value]').hidden = mode !== 'reveal';
    const editor = box.querySelector('.field-editor');
    if (editor) editor.hidden = mode !== 'edit';
}
let visibleAnswer, visibleAnswerTimer, activeTyping, pendingFieldCommit;
function hideRevealedAnswer() {
    clearTimeout(visibleAnswerTimer);
    if (!visibleAnswer) return;
    const value = visibleAnswer;
    visibleAnswer = null;
    const box = value.closest('.field-box'), focus = document.activeElement === value;
    value.value = '';
    answerFieldMode(box, 'actions');
    if (focus) box.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
function paintTyping(edit) {
    clearTimeout(edit.timer);
    if (!edit.entry.isConnected) { if (activeTyping === edit) activeTyping = null; return; }
    const now = Date.now(), echo = edit.entry.nextElementSibling;
    echo.textContent = edit.symbols.map((symbol, i) => symbol === '_' || edit.until[i] > now ? symbol : '•').join('');
    // Atbalss burtiem jābūt tieši tajā vietā un izmērā, kur lauka (neredzamais) teksts — citādi kursors un cipari nesakrīt.
    try {
        const cs = getComputedStyle(edit.entry);
        echo.style.fontSize = cs.fontSize; echo.style.fontFamily = cs.fontFamily; echo.style.letterSpacing = cs.letterSpacing; echo.style.fontWeight = cs.fontWeight;
        echo.style.left = (parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth) + (edit.entry.offsetLeft || 0)) + 'px';
    } catch { }
    echo.style.transform = `translateX(-${edit.entry.scrollLeft}px)`;
    const next = edit.until.filter(end => end > now);
    if (next.length) edit.timer = setTimeout(() => paintTyping(edit), Math.min(...next) - now);
}
function maskTyping() {
    if (!activeTyping) return;
    activeTyping.until.fill(0);
    paintTyping(activeTyping);
}
function updateTyping(entry) {
    hideRevealedAnswer(); noteFieldEdit();
    if (activeTyping?.entry !== entry) {
        maskTyping();
        activeTyping = { entry, symbols: [], until: [] };
    }
    const edit = activeTyping, [k, j] = entry.dataset.fieldEntry.split(':');
    const t = task(), [field] = answerLocation(k, +j, t), duration = fieldVisibilityMs('fieldTypingSeconds', t);
    entry.value = sanitizeField(field, entry.value);
    const error = entry.closest('[data-answer-field]').querySelector('[data-field-error]');
    error.hidden = true;
    entry.removeAttribute('aria-invalid');
    clearTimeout(edit.commitTimer);
    if (isCoordinateField(field) && validCoordinate(entry.value, coordinateDigits(t.digits))) {
        edit.commitTimer = setTimeout(() => finishAnswerInput(entry), duration);
    }
    const symbols = Array.from(entry.value), previous = edit.symbols;
    // „Vispirms kvadrāts”: garums nemainās, mainās konkrētas vietas — rāda tikai tikko ievadītos ciparus.
    if (symbols.length === previous.length && symbols.length) {
        const until = Date.now() + duration;
        edit.until = symbols.map((symbol, i) => symbol !== previous[i] ? until : edit.until[i] || 0);
        edit.symbols = symbols;
        paintTyping(edit);
        return;
    }
    let prefix = 0, suffix = 0;
    while (prefix < Math.min(symbols.length, previous.length) && symbols[prefix] === previous[prefix]) prefix++;
    while (suffix < Math.min(symbols.length, previous.length) - prefix &&
        symbols[symbols.length - 1 - suffix] === previous[previous.length - 1 - suffix]) suffix++;
    const until = Date.now() + duration;
    edit.until = [...edit.until.slice(0, prefix), ...Array(symbols.length - prefix - suffix).fill(until), ...(suffix ? edit.until.slice(-suffix) : [])];
    edit.symbols = symbols;
    paintTyping(edit);
}
function updateAnswerControls(key, current) {
    const t = task();
    document.querySelectorAll('[data-answer-field]').forEach(field => {
        if (field.dataset.usageKey !== key) return;
        const [k, j] = field.dataset.answerField.split(':'), entry = field.querySelector('[data-field-entry]');
        const { filled, rejected } = answerAllowance(k, +j, t), box = field.querySelector('.field-box');
        const restoreFocus = entry === current && document.activeElement === entry;
        field.classList.toggle('rejected', !!rejected);
        const actions = field.querySelector('[data-field-actions]');
        actions.innerHTML = answerFieldActions(k, +j, field.dataset.fieldLabel, t);
        entry.value = '';
        if (entry.nextElementSibling) entry.nextElementSibling.textContent = '';
        const invalid = entry.dataset.cell ? cellErr(k, +j)
            : entry.dataset.answer && (touched.has(j + ':' + k) || visited.has(+j)) && fieldError(k, cellGet(k, +j, t), t);
        entry.setAttribute('aria-invalid', invalid ? 'true' : 'false');
        const error = field.querySelector('[data-field-error]');
        error.hidden = !rejected;
        error.textContent = rejected ? uiText('Atkārtota tā pati vērtība. Lauks nav aizpildīts.') : '';
        answerFieldMode(box, filled || rejected ? 'actions' : 'edit');
        if (restoreFocus && (filled || rejected)) actions.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
    });
    updateCardProgress();
    updateCourseProgress();
}
function finishAnswerInput(entry) {
    if (activeTyping?.entry === entry) {
        clearTimeout(activeTyping.commitTimer);
        maskTyping();
        activeTyping = null;
    }
    if (!entry.isConnected || entry.dataset.saving) return;
    const raw = entry.value, [k, j] = entry.dataset.fieldEntry.split(':'), key = answerUsageKey(k, +j, task());
    if (!entry.hasAttribute('data-field-masked') || !raw.trim()) {
        updateAnswerControls(key, entry);
        return;
    }
    entry.dataset.saving = '1';
    const operation = Promise.resolve(withFieldAction(() => {
        if (!entry.isConnected || entry.value !== raw) return;
        const result = commitLimitedAnswer(k, +j, raw);
        if (result?.error) {
            const field = entry.closest('[data-answer-field]');
            const { filled, rejected } = answerAllowance(k, +j);
            if (filled || rejected) updateAnswerControls(key, entry);
            const error = field.querySelector('[data-field-error]');
            error.textContent = result.error;
            error.hidden = false;
            entry.setAttribute('aria-invalid', 'true');
            return;
        }
        if (result) updateAnswerControls(key, entry);
    }));
    pendingFieldCommit = operation;
    operation.finally(() => {
        delete entry.dataset.saving;
        if (pendingFieldCommit === operation) pendingFieldCommit = null;
    });
}
document.addEventListener('click', async e => {
    const target = e.target.closest?.('[data-field-reveal], [data-field-edit], [data-field-unlock]');
    if (!target) return;
    const activeEntry = document.activeElement;
    if (activeEntry?.dataset?.fieldEntry) activeEntry.blur();
    if (pendingFieldCommit) await pendingFieldCommit;
    if (!target.isConnected) return;
    const field = target.closest('.answer-field');
    if (target.hasAttribute('data-field-unlock')) {
        const [k, j] = field.dataset.answerField.split(':');
        await withFieldAction(() => {
            if (subview !== 'form' || timeUp() || answerAllowance(k, +j).mayEdit) return;
            const key = answerUsageKey(k, +j, task());
            return violation('Lūgta atļauja bloķēta lauka labošanai', { forced: true, fieldKey: key });
        });
        return;
    }
    if (target.hasAttribute('data-field-reveal')) {
        const [k, j] = target.dataset.fieldReveal.split(':');
        await withFieldAction(() => {
            if (!target.isConnected) return;
            const reveal = consumeReveal(k, +j);
            if (!reveal) return;
            actButton('reveal');
            noteReveal(target.dataset.usageKey || k + ':' + j, target.dataset.fieldLabel || field?.dataset?.fieldLabel || seg(answerLocation(k, +j, task())[1], task().n, task().pts));
            hideRevealedAnswer();
            maskTyping();
            const box = target.closest('.field-box'), focus = document.activeElement === target;
            visibleAnswer = box.querySelector('[data-field-value]');
            visibleAnswer.value = reveal.value;
            answerFieldMode(box, 'reveal');
            if (focus) visibleAnswer.focus({ preventScroll: true });
            visibleAnswerTimer = setTimeout(hideRevealedAnswer, answerRevealDuration(task()));
            document.querySelectorAll('[data-field-reveal]').forEach(button => {
                if (button.dataset.usageKey !== target.dataset.usageKey) return;
                const text = limitLabel(uiText('Atklāt'), reveal.remaining);
                button.querySelector('span').textContent = Number.isFinite(reveal.remaining) ? reveal.remaining : '';
                button.setAttribute('aria-label', text + (button.dataset.fieldLabel ? ', ' + button.dataset.fieldLabel : ''));
                button.disabled = reveal.remaining === 0;
            });
        });
        return;
    }
    hideRevealedAnswer();
    const entry = field.querySelector('[data-field-entry]');
    if (!entry.hasAttribute('data-field-masked')) {
        const [k, j] = entry.dataset.fieldEntry.split(':');
        entry.value = cellGet(k, +j);
    }
    answerFieldMode(field.querySelector('.field-box'), 'edit');
    entry.focus();
});
document.addEventListener('input', e => {
    if (e.target.hasAttribute?.('data-field-masked')) updateTyping(e.target);
});
document.addEventListener('focusin', e => {
    if (e.target.dataset?.fieldEntry) hideRevealedAnswer();
});
document.addEventListener('focusout', e => {
    if (e.target.dataset?.fieldEntry) finishAnswerInput(e.target);
});
document.addEventListener('scroll', e => {
    if (activeTyping && e.target === activeTyping.entry) paintTyping(activeTyping);
}, true);
document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.key !== 'Enter' || !e.target.dataset?.fieldEntry) return;
    e.preventDefault();
    const entry = e.target;
    if (entry.dataset.answer) {
        const open = [...document.querySelectorAll('.leg-card [data-field-entry]:not([readonly])')];
        const next = open.slice(open.indexOf(entry) + 1).find(input => !input.closest('.field-editor').hidden);
        if (next) { next.focus(); return; }
    }
    entry.blur();
});
function hideFieldValues() { hideRevealedAnswer(); maskTyping(); }
document.addEventListener('visibilitychange', hideFieldValues);
window.addEventListener('pagehide', hideFieldValues);

for (const event of ['copy', 'cut', 'dragstart']) {
    document.addEventListener(event, e => {
        if (e.target.matches?.('[data-field-masked], [data-field-value]')) e.preventDefault();
    }, true);
}
