function focusSyncPassword() {
    const field = $('cloudPass1');
    field?.scrollIntoView?.({ block: 'center' });
    field?.focus?.({ preventScroll: true });
}
function cardTitleError(input) {
    const key = cardTitleKey(input.value);
    const message = !key ? uiText('Ievadi kartītes nosaukumu.')
        : cardFamilies().some(({ id, card }) => id !== workspace.activeId && cardTitleKey(card.title) === key)
            ? uiText('Kartīte ar šādu nosaukumu jau pastāv. Izvēlies citu nosaukumu.') : '';
    input.setAttribute?.('aria-invalid', String(Boolean(message)));
    $('cardTitleError').textContent = message;
    return message;
}
function groupSettingInput(t) {
    const d = t.dataset;
    return d.ref !== undefined || d.cfg || d.ins?.startsWith('card:') || d.level || d.gradeidx !== undefined ||
        d.points || d.over || d.given || d.fieldLimit || d.plan ||
        ['title', 'qrGroup', 'qrSchool', 'ptCustom', 'scaleSel', 'coordDigits', 'ptMode', 'legCount'].includes(t.id);
}
document.addEventListener('input', e => {
    let t = e.target, d = t.dataset;
    if ((publishedGroup() && groupSettingInput(t)) || (activeRecord()?.cardId && !standalone && !previewMode && (t.id === 'title' || d.ref !== undefined))) return;
    if (t.id === 'czX' || t.id === 'czY') { t.value = t.value.replace(/\D/g, '').slice(0, +t.maxLength || 2); game[t.id === 'czX' ? 'inX' : 'inY'] = t.value; if (t.id === 'czX' && t.value.length >= (+t.maxLength || 2)) $('czY')?.focus(); }
    if (t.id === 'tCoord') { t.value = t.value.replace(/\D/g, '').slice(0, 8); tutorialCoord = t.value; }
    if (t.id === 'tAngle') tutorialAngle = t.value;
    if (t.id === 'tDistance') tutorialDistance = t.value;
    if (t.id === 'tAgree') tutorialAgree = t.checked;
    if (['czX', 'czY', 'tCoord', 'tAngle', 'tDistance', 'tAgree'].includes(t.id)) saveDraft();
    if (t.id === 'title') { cardTitleError(t); return; }
    if (['qrGroup', 'qrSchool'].includes(t.id) && !settingsLocked()) {
        if (t.id === 'qrGroup') group = t.value.trim().slice(0, 60);
        else school = t.value.trim().slice(0, 100);
        if (publicTask) Object.assign(publicTask, { group, school: school || undefined });
    }
    if (d.ins) { const [sc, i] = d.ins.split(':'); if (sc === 'card' && settingsLocked()) return; const L = insArr(sc); L[+i] = t.value.slice(0, 60); insChanged(sc); const av = t.previousElementSibling; if (av) av.textContent = initials(t.value) || '?'; return; }
    if (t.id === 'name') { name = t.value; renderWatermark(); saveDraft(); }
    if (t.id === 'studentGroup') { studentGroup = t.value; renderWatermark(); saveDraft(); }
    if (t.id === 'studentSchool') { studentSchool = t.value; saveDraft(); }
    if (t.id === 'studentIns') { studentIns = t.value; saveDraft(); if (touched.has('studentIns')) { const m = insError(), el = $('err-studentIns'); if (el) el.textContent = m; t.setAttribute?.('aria-invalid', m ? 'true' : 'false'); } }
    if (t.id === 'tfQ') { tf.q = t.value; const pos = t.selectionStart; render(); const q = $('tfQ'); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch { } } return; }
    if (t.id === 'rfQ') { rf.q = t.value; const pos = t.selectionStart; render(); const q = $('rfQ'); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch { } } return; }
    if (t.id === 'base') base = t.value.trim().split('#')[0];
    if (t.id === 'importText') importText = t.value;
    if (t.id === 'shareText') shareIn = t.value;
    if (t.id === 'bgPick') { setStyle('custom', t.value); return; }
    if (t.id === 'profName') { setProfileName(t.value); profileSuggest = ''; saveWorkspace(); const b = document.querySelector('.profbtn'); if (b) { b.innerHTML = profileButtonContents(); b.setAttribute('aria-label', profileButtonLabel()); b.dataset.tooltip = profileButtonLabel(); } const a = document.querySelector('.prof .av'); if (a) a.outerHTML = avatar('lg'); return; }
    if (d.ref !== undefined) {
        if (isCoordinateField(d.k)) t.value = sanitizeField(d.k, t.value, coordinateDigits(cfg.coordDigits));
        refs[+d.ref][d.k] = t.value;
        { const g = document.querySelector?.(`[data-gcol="${d.k}"]`); if (g && 'outerHTML' in g) g.outerHTML = gtag(d.k); }
        if (autoGraded()) { syncPublic(); const mp = $('maxPts'); if (mp) mp.textContent = maxPoints();  }
        // Nākamā posma sākums = šī posma beigas (ja nākamais vēl nav aizpildīts vai sakrita ar iepriekšējo vērtību).
        if (d.k === 'to' && refs[+d.ref + 1]) { const nx = refs[+d.ref + 1]; if (!nx.from || nx.from === nx._autoFrom) { nx.from = t.value; nx._autoFrom = t.value; const el = document.querySelector(`[data-ref="${+d.ref + 1}"][data-k="from"]`); if (el) el.value = t.value; } }
    }
    if (d.cell) {
        if (timeUp() || studentReviewDue() || t.readOnly) return;
        const [k, j] = d.cell.split(':'), f = k === 'pt' ? 'from' : k, clean = sanitizeField(f, t.value);
        if (clean !== t.value) t.value = clean;
        if (['angle', 'distance'].includes(k) && clean.trim()) nudgeCalculator();
        cellSet(k, +j, clean); refreshResume(); cellError(k, +j); updateCardProgress(); updateCourseProgress(); return;
    }
    if (d.answer) {
        if (timeUp() || studentReviewDue() || t.readOnly) return;
        const li = Number(d.leg);
        const clean = sanitizeField(d.answer, t.value); if (clean !== t.value) t.value = clean;
        if (['angle', 'distance'].includes(d.answer) && clean.trim()) nudgeCalculator();
        cellSet(d.answer, li, clean); refreshResume();
        if (li === step && (touched.has(li + ':' + d.answer) || visited.has(li))) showFieldError(d.answer);
        updateCourseProgress();
        return;
    }
    if (t.id === 'ptCustom') { if (!structChange()) { t.value = cfg.ptCustom || ''; render(); return; } cfg.ptCustom = t.value.slice(0, 400); saveWorkspace(); document.querySelectorAll('[data-seg]').forEach(el => { el.textContent = seg(+el.dataset.seg); }); return; }
    if (d.plan) { const [i, k] = d.plan.split(':'), p = cfg.plan?.[+i]; if (p) { p[k] = k === 'g' ? t.value.slice(0, 60) : k === 'school' ? t.value.slice(0, 100) : t.value; saveWorkspace(); } return; }
    if (d.cfg && t.type === 'number') {
        let v = Math.max(0, +t.value || 0);
        if (['leaveLimit', 'limit', 'prep'].includes(d.cfg) && settingsLocked()) return;
        cfg[d.cfg] = ['x', 'y', 'limit', 'leaveLimit'].includes(d.cfg) ? Math.floor(v) : d.cfg === 'nearCredit' ? Math.min(100, v) : v;
        if ($('dTol')) $('dTol').textContent = uiText`±${fmtNum(cfg.mm)} mm kartē = ±${fmtNum(distTol(cfg))} m dabā`;
        if ($('scaleTxt')) $('scaleTxt').textContent = scaleText(cfg.scale);
        if (['leaveLimit', 'limit'].includes(d.cfg)) syncPublic();
    }
    if (d.level) { cfg.levels = { ...(cfg.levels || { ap: 80, da: 50 }), [d.level]: Math.min(100, Math.max(0, +t.value || 0)) }; }
    if (d.gradeidx !== undefined) { const g = [...(cfg.grades || defaultGrades())]; g[+d.gradeidx] = Math.min(100, Math.max(0, +t.value || 0)); cfg.grades = g; }
    if (d.points) { cfg.points = { ...(cfg.points || defaultPoints()), [d.points]: Math.max(0, +t.value || 0) }; if ($('maxPts')) $('maxPts').textContent = maxPoints(); }
    if (d.over) { if (t.value === '') delete refs[rowIndex].over[d.over]; else refs[rowIndex].over[d.over] = Math.max(0, +t.value || 0); }
    saveWorkspace();
});
const hasDraggedFiles = e => !standalone && !previewMode && e.dataTransfer?.types.includes('Files');
document.addEventListener('dragover', e => {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    const zone = e.target.closest?.('[data-file-drop]');
    const previous = document.querySelector('.file-drop.dragging');
    if (previous !== zone) { previous?.classList.remove('dragging'); zone?.classList.add('dragging'); }
    e.dataTransfer.dropEffect = zone ? 'copy' : 'none';
});
document.addEventListener('dragleave', e => {
    const zone = e.target.closest?.('[data-file-drop]');
    if (zone && !zone.contains(e.relatedTarget)) zone.classList.remove('dragging');
});
document.addEventListener('drop', e => {
    if (!hasDraggedFiles(e)) return;
    e.preventDefault();
    document.querySelector('.file-drop.dragging')?.classList.remove('dragging');
    const zone = e.target.closest?.('[data-file-drop]');
    const input = zone && $(zone.dataset.fileDrop);
    if (!input) return;
    if (e.dataTransfer.files.length !== 1) {
        notice = uiText('Ievelc vienu failu.'); noticeTone = 'bad'; render(); return;
    }
    input.files = e.dataTransfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
});
document.addEventListener('change', trackUpdateAction(async (e) => {
    let t = e.target, d = t.dataset;
    if ((publishedGroup() && groupSettingInput(t)) || (activeRecord()?.cardId && !standalone && !previewMode && (t.id === 'title' || d.ref !== undefined))) return;
    if (t.id === 'title') {
        if (cardTitleError(t)) return;
        t.value = t.value.trim();
        if (t.value === title) return;
        title = t.value;
        if (publicTask) publicTask.title = title;
        saveWorkspace();
        logCardDiagnostic('task', 'edited');
        const switcher = $('cardSwitch');
        if (switcher?.selectedOptions?.[0]) {
            switcher.selectedOptions[0].textContent = cardOptionLabel(activeRecord());
            syncSelectMenu(switcher);
        }
        return;
    }
    if (!standalone && !previewMode && (d.ref !== undefined || d.over || d.level || d.gradeidx !== undefined ||
        d.points || (d.cfg && !settingsLocked()) || ['qrGroup', 'qrSchool', 'ptCustom'].includes(t.id))) {
        logCardDiagnostic('task', 'edited');
    }
    if (d.cell) { const [k, j] = d.cell.split(':'); touched.add('c:' + k + ':' + j); cellError(k, +j); return; }
    if (d.answer) { touched.add(d.leg + ':' + d.answer); if (+d.leg === step) showFieldError(d.answer); return; }
    if (d.fieldLimit) {
        if (settingsLocked()) return;
        const timeSetting = ['fieldTypingSeconds', 'fieldRevealSeconds'].includes(d.fieldLimit);
        const value = (timeSetting ? fieldSeconds : fieldLimit)(t.valueAsNumber);
        if (value === null && (t.value || t.validity.badInput)) {
            notice = timeSetting ? uiText('Ievadi pilnas sekundes no 0 līdz 60.')
                : uiText('Lauka limitam ievadi veselu skaitli no 0 vai atstāj iestatījumu tukšu.');
            noticeTone = 'bad';
            render();
            return;
        }
        cfg[d.fieldLimit] = value;
        t.value = value ?? (timeSetting ? 2 : '');
        syncPublic();
        saveWorkspace();
        logCardDiagnostic('task', 'edited');
        return;
    }
    if (d.rf) { rf[d.rf] = t.value; active = -1; render(); return; }
    if (d.rs) { rs = t.value; render(); return; }
    if (d.tf) { tf[d.tf] = t.value; render(); return; }
    if (['qrGroup', 'qrSchool'].includes(t.id)) {
        if (settingsLocked()) return;
        t.value = t.id === 'qrGroup' ? group : school;
        if (page === 'qr' && publicTask) {
            await publish(true);
            notice = group ? 'QR atjaunots grupai ' + group + '.' : 'QR atjaunots.';
            noticeTone = '';
            render();
        } else {
            const switcher = $('taskSwitch') || $('cardSwitch');
            const option = switcher?.selectedOptions?.[0];
            if (option) {
                const record = activeRecord();
                option.textContent = switcher.id === 'taskSwitch' ? sessionLabel(record) : cardOptionLabel(record);
                syncSelectMenu(switcher);
            }
        }
        return;
    }
    if (t.id === 'scaleSel') { cfg.scale = t.value ? +t.value : 20000; cfg.dmode = 'scale'; syncPublic(); render(); return; }
    if (t.id === 'studentInsSel') { touched.add('studentIns'); insOther = t.value === '__other'; studentIns = insOther ? '' : t.value; saveDraft(); render(); if (insOther) setTimeout(() => $('studentIns')?.focus(), 30); return; }
    if (['name', 'studentGroup', 'studentSchool', 'studentIns'].includes(t.id)) { touched.add(t.id); const m = { name: nameError, studentGroup: groupError, studentSchool: schoolError, studentIns: insError }[t.id](), el = $('err-' + t.id); if (el && 'textContent' in el) el.textContent = m; t.setAttribute?.('aria-invalid', m ? 'true' : 'false'); return; }
    if (d.retakeId !== undefined) { if (t.checked) retakeSelected.add(d.retakeId); else retakeSelected.delete(d.retakeId); return; }
    if (['cardSwitch', 'taskSwitch'].includes(t.id)) {
        await activate(t.value); recordTaskOpened(); notice = uiText('Atvērts: ') + title;
        if (t.id === 'cardSwitch' || activeRecord()?.cardTemplate || ['student', 'qr', 'retake'].includes(page)) page = 'home';
    }
    else if (d.level || d.gradeidx !== undefined) { refreshGradeRanges(); return; }
    else if (t.id === 'legCount') { if (!structChange()) { render(); return; } const n = Math.max(1, Math.min(30, Math.round(+t.value || 1))); while (refs.length < n) refs.push(blankLeg(refs.at(-1)?.to || '')); if (refs.length > n) refs = refs.slice(0, n); rowIndex = Math.min(rowIndex, refs.length - 1); answers = empty(); }
    else if (t.id === 'rowIndex') rowIndex = +t.value;
    else if (t.id === 'active') active = +t.value;
    else if (d.cfg && t.type === 'checkbox') { if (['strict', 'coordReview', 'alarm', 'allowCalculator', 'showPaperCard', 'blockSameField', 'revealWatch'].includes(d.cfg) && settingsLocked()) return; cfg[d.cfg] = t.checked; syncPublic(); }
    else if (d.cfg && t.tagName === 'SELECT') { if (d.cfg === 'coordEntry' && settingsLocked()) { render(); return; } cfg[d.cfg] = t.value; if (d.cfg === 'coordEntry') syncPublic(); }
    else if (d.given) { if (!structChange()) { render(); return; } given[d.given] = t.checked; autoGraded(); }
    else if (t.id === 'handFileIn') { const f = t.files?.[0]; t.value = ''; if (!f) return; try { const x = JSON.parse(await f.text()); if (x?.format !== 'routecheck-handover-file' || !x.sealed) throw Error('Tas nav RouteCheck pārneses fails.'); handIn = { sid: 'file', n: 1, parts: [x.sealed], pin: '', sealed: x.sealed }; } catch (err) { notice = err.message.includes('JSON') ? uiText('Tas nav RouteCheck pārneses fails.') : err.message; noticeTone = 'bad'; } render(); return; }
    else if (d.mv !== undefined) { if (t.checked) mvSel.add(d.mv); else mvSel.delete(d.mv); const c = $('mvCount'); if (c) c.textContent = uiText('Atzīmēti: ') + mvSel.size; return; }
    else if (t.id === 'coordDigits') {
        const digits = Number(t.value);
        if (digits === coordinateDigits(cfg.coordDigits)) return;
        if (!COORD_DIGITS.includes(digits) || !structChange()) { render(); return; }
        cfg.coordDigits = digits;
    }
    else if (t.id === 'ptMode') { if (!structChange()) { render(); return; } cfg.ptMode = t.value; saveWorkspace(); render(); return; }
    else if (t.id === 'bgPick') { setStyle('custom', t.value); render(); return; }
    else if (t.id === 'profCheck' || t.id === 'profSound') { const key = t.id === 'profCheck' ? 'check' : 'sound'; routeSuite.write('instructor-' + key, t.checked); profile()[key] = t.checked; saveWorkspace(); return; }
    else if (t.id === 'shareFileIn') {
        const f = t.files?.[0]; t.value = ''; if (!f) return;
        try {
            shareIn = await f.text(); notice = uiText('Fails izvēlēts — ievadi paroli un spied „Atvērt”.'); noticeTone = '';
            setTimeout(() => $('shareOpenPw')?.focus(), 30);
        } catch { notice = uiText('Failu nevar nolasīt. Izvēlies kolēģa nosūtīto kartītes failu.'); noticeTone = 'bad'; }
    }
    else if (t.id === 'packFile') { const f = t.files?.[0]; t.value = ''; if (!f) return; try { await importMany(await f.text()); } catch (err) { notice = err.message; noticeTone = 'bad'; render(); } return; }
    else if (t.id === 'qrImage') {
        const f = t.files?.[0]; t.value = ''; if (!f) return;
        let value;
        try { value = await decodeImageFile(f); await importSubmission(value); return; }
        catch (err) { if (!value) logDiagnostic('scanner', 'image_error'); notice = err.message; }
    }
    else if (t.id === 'backupFile') {
        const f = t.files?.[0]; t.value = ''; if (!f) return;
        try {
            notice = await importBackup(await f.text());
            page = pendingList().length ? 'transfer' : 'tasks';
            if (page === 'transfer') await retryPendingOnReceive();
            noticeTone = '';
        }
        catch (err) { logDiagnostic('copy', 'backup_error'); notice = err.message; noticeTone = 'bad'; }
    }
    else return;
    render();
}));
document.addEventListener('click', trackUpdateAction(async (e) => {
    let el = e.target.closest('[data-a]'); if (!el) return;
    if (pendingFieldCommit) await pendingFieldCommit;
    if (refreshStudentCompletion()) { render(); return; }
    if (el.dataset.a === 'toggleDesktopNav') { toggleDesktopNav(el); return; }
    if (el.dataset.a === 'deviceInternet') { togglePreviewConnection(el); return; }
    if (el.dataset.a === 'language') { changeLanguage(el.dataset.v); return; }
    if (el.dataset.a === 'languageDialog') { showLanguageDialog(); return; }
    if (el.dataset.a === 'studentAbout') { showStudentAbout(); return; }
    if (el.dataset.a === 'privacy') {
        if (standalone || previewMode || showingWorkspaceEntry()) showStudentPrivacy(standalone || previewMode);
        else {
            page = 'privacy';
            render();
            routeFamily.scrollTo(0, 0);
            $('privacyPageBody').focus({ preventScroll: true });
        }
        return;
    }
    if (el.dataset.a === 'privacyRetry') {
        const asStudent = standalone || previewMode;
        await loadPrivacyBody($(asStudent || showingWorkspaceEntry() ? 'studentPrivacyBody' : 'privacyPageBody'), asStudent);
        return;
    }
    let a = el.dataset.a, v = el.dataset.v;
    if (!toolAllowsAction(a, v)) return;
    notice = ''; noticeTone = '';
    if (page === 'student') actButton(a);
    if (page === 'student' && lockedUntil > Date.now() && !['page', 'scanUnlock', 'demoUnlock', 'receiveIncident', 'testUnlock', 'retryIncident', 'theme'].includes(a)) return;
    if (!['ask', 'delTask', 'delSub', 'delScanned', 'delIncident', 'delPermission', 'wipe', 'clearCard', 'sample', 'wipeCard', 'importLocalWorkspace'].includes(a)) confirmAction = '';
    if (a !== 'cloudDisconnect' && a !== 'cloudForgot') cloudConfirm = '';
    try {
        switch (a) {
            case 'toolReview': toolOfferReview(); return;
            case 'toolReviewFile': toolExportReview(); return;
            case 'tutorialNext': tutorialNext(); break;
            case 'tutorialSkip': if (canSkipPractice) { tutorialSolve(); tutorialNext(); } break;
            case 'tutorialSkipAll':
                if (canSkipPractice && page === 'student' && subview === 'tutorial') { tutorialStep = tutorialSteps().length - 1; tutorialNext(); }
                break;
            case 'tutorialPrev': tutorialStep = Math.max(0, tutorialStep - 1); tutorialError = ''; break;
            case 'tutorialChoice': tutorialChoice = v; tutorialError = ''; break;
            case 'coordShow': coordShow = !coordShow; break;
            case 'courseScroll': { const c = document.querySelector('.course'); if (c) c.scrollBy({ left: +v * c.clientWidth * 0.7, behavior: 'smooth' }); return; }
            case 'tutorialHelp': if (page === 'student' && tutorialDone) showStudentReminder(); return;
            case 'tutorialClose': if (tutorialHelp) { subview = tutorialReturn; tutorialHelp = false; tutorialError = ''; } break;
            case 'noop': return;
            case 'theme': cycleTheme(); break;
            case 'reloadInstructor':
                if (!standalone && !previewMode && !presentWin) { saveWorkspace(); location.reload(); }
                return;
            case 'developerTap':
                if (page === 'about' && tapAbout()) { render(); $('developerModeTitle').focus(); }
                return;
            case 'developerOff':
                if (page === 'about' && developerMode) { setDeveloperMode(false); render(); $('aboutTrigger').focus(); }
                return;
            case 'diagnosticsExport': {
                if (page !== 'about' || !developerMode || el.disabled) return;
                el.disabled = true;
                try {
                    const snapshot = await collectDiagnosticReport();
                    downloadFile('routecheck-diagnostika-' + today() + '.json', diagnosticsJSON(snapshot), 'application/json');
                } finally { el.disabled = false; }
                return;
            }
            case 'presentWin': {
                const rid = activeRecord()?.cardId ? workspace.activeId : '';
                const w = window.open(location.pathname + '?present=1' + (rid ? '&rec=' + encodeURIComponent(rid) : ''), rid ? workspaceStorageKey('routecheck-present-' + rid) : workspaceStorageKey('routecheck-present'), 'popup=yes,width=1280,height=760'); if (!w) { notice = uiText('Pārlūks bloķēja jaunu logu. Atļauj uznirstošos logus šai lapai vai izmanto „Pilnekrāns šeit”.'); noticeTone = 'warn'; break; } try { w.focus(); } catch { } return; }
            case 'presentFull': try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen?.(); } catch { } return;
            case 'present':
                if (presentWin) { try { window.close(); } catch { } return; }
                presentMode = !presentMode;
                try { if (presentMode) await document.documentElement.requestFullscreen?.(); else if (document.fullscreenElement) await document.exitFullscreen(); } catch { }
                break;
            case 'pickGo': active = +v; page = 'review'; fbPreviewOn = false; break;
            case 'ansToggle': toggleAnswers(); break;
            case 'calcOpen': openCalc(); return;
            case 'device': previewDevice = v === 'desktop' ? 'desktop' : 'phone'; break;
            case 'previewRules': if (!standalone && !previewMode && page === 'student') previewRules = v === 'real' ? 'real' : 'simulation'; break;
            case 'scene': if (previewRules === 'simulation' && SCENES[v]) previewScene = v; break;
            case 'foreignOk': foreignWarn = false; break;
            case 'pickIns': { const l = task().ins || []; touched.add('studentIns'); insOther = v === 'other'; studentIns = insOther ? '' : String(l[+v] || ''); saveDraft(); render(); if (insOther) setTimeout(() => $('studentIns')?.focus(), 30); return; }
            case 'deviceReload': break;
            case 'showPhoneSimulation': if (!standalone && !previewMode && page === 'student') await showPhoneSimulationQR(); return;
            case 'alarmTest': alarmTest(); return;
            case 'copyHere': await copyText(location.href); return;
            case 'tfClear': tf = { g: '', s: '', i: '', q: '' }; break;
            case 'editorLayout':
                editorTable = v === 'table';
                try { localStorage.setItem('routemaster:routecheck:v1:editor-layout', editorTable ? 'table' : 'legs'); } catch { }
                break;
            case 'gradeToggle': if (settingsLocked()) throw Error('Darbs jau sākts — vērtējamās kolonnas mainīt nevar.'); cfg.gradeOff = { ...(cfg.gradeOff || {}), [v]: !cfg.gradeOff?.[v] }; autoGraded(); syncPublic(); break;
            case 'rfClear': rf = { g: '', s: '', i: '', l: '', q: '' }; break;
            case 'czCheck': if (czCheck()) czAdvance(); else render(); break;
            case 'testUnlock': if (standalone) break; if (incident?.fieldKey) grantFieldEdit(incident.fieldKey, incident.incidentId); stopAlarm(); lockedUntil = 0; incident = null; incidentLink = ''; lockStart = 0; if (!previewMode) { try { localStorage.removeItem(lockKey()); } catch { } } notice = uiText('Tests atbloķēts.'); break;
            case 'retryIncident': if (incident && !incidentLink) { incidentLink = await encryptPacket(incident); persistLock(); saveDraft(); } break;
            case 'startSession': await startSession(); page = 'qr'; notice = uiText('Laiks sākts. Darbs sāksies ') + clockTime(publicTask.start) + '.'; break;
            case 'unpublish': unpublish(); confirmAction = ''; notice = uiText('QR noņemts. Kartīti var labot un publicēt no jauna') + (subs.length ? uiText('; saņemtie darbi paliek rezultātos.') : '.'); break;
            case 'grpAdd': {
                const lim = Math.max(0, Math.min(600, Math.round(+($('grpLimit')?.value || 0)))), prep = Math.max(0, Math.min(60, Math.round(+($('grpPrep')?.value || 0))));
                const r = addGroupSession(v || cardRootId(activeRecord()), $('grpName')?.value, $('grpSchool')?.value, { prep, limit: lim });
                notice = uiText`Grupa „${r.group}” pievienota. Nodarbībā spied „Sākt”.`; render(); setTimeout(() => $('grpName')?.focus(), 30); return;
            }
            case 'grpStart': {
                if (v !== workspace.activeId) await activate(v);
                if (+cfg.limit > 0) await startSession(); else await publish(true);
                saveWorkspace(); page = 'qr'; presentMode = false; qrCollapsed = false;
                notice = publicTask.start ? uiText('Laiks sākts. Darbs sāksies ') + clockTime(publicTask.start) + '.' : uiText('Grupas QR ir gatavs. Laika limita nav — beidz ar „Beigt nodarbību”.');
                render(); routeFamily.scrollTo(0, 0); return;
            }
            case 'grpQr':
                if (v !== workspace.activeId) await activate(v);
                if (publicTask) await publish(true);
                page = 'qr'; presentMode = false; qrCollapsed = false; render();
                document.querySelector(`[data-grp-row="${v}"]`)?.scrollIntoView?.({ block: 'start', behavior: 'smooth' }); return;
            case 'grpQrClose': qrCollapsed = true; break;
            case 'grpResults': if (v !== workspace.activeId) await activate(v); page = 'review'; render(); routeFamily.scrollTo(0, 0); return;
            case 'grpPresent': {
                // Logu atver uzreiz (pārlūks atļauj tikai tieši pēc klikšķa), adresi iestata pēc grupas ielādes.
                const w = window.open('', workspaceStorageKey('routecheck-present-' + v), 'popup=yes,width=1280,height=760');
                if (!w) { notice = uiText('Pārlūks bloķēja jaunu logu. Atļauj uznirstošos logus šai lapai vai izmanto „Pilnekrāns šeit”.'); noticeTone = 'warn'; break; }
                if (v !== workspace.activeId) await activate(v);
                if (!publicTask) { try { w.close(); } catch { } throw Error(uiText('Vispirms spied „Sākt”.')); }
                saveWorkspace();
                try { w.location.href = location.pathname + '?present=1&rec=' + encodeURIComponent(v); w.focus(); } catch { }
                break;
            }
            case 'grpEnd': {
                const r = workspace.tasks[v]; if (!r) break;
                r.closed = Date.now(); confirmAction = ''; saveWorkspace();
                notice = uiText`Nodarbība „${r.group || r.title}” beigta. Tie, kam QR jau ir, vēl var iesniegt — saņem darbus kā parasti.`;
                break;
            }
            case 'askDelete': openDanger(v); return;
            case 'coordEntry': if (!coordEntryFixed()) setCoordEntry(v); break;
            case 'dangerSlid': if (dangerReq) { dangerReq.slid = true; dangerPaint(true); } return;
            case 'dangerCancel': closeDanger(); return;
            case 'dangerGo': {
                if (!dangerReady()) return;
                const d = dangerReq; closeDanger();
                if (d.action === 'delTask') { await deleteTask(d.v); notice = uiText('Dzēsts.'); }
                else if (d.action === 'wipe') { await wipeAll(); page = 'home'; notice = uiText('Pašreizējās darba vides dati šajā pārlūkā dzēsti.'); }
                break;
            }
            case 'newGroup':
                if (standalone || previewMode || presentWin) return;
                stopUnlockCamera(); page = 'qr'; presentMode = false;
                if (publicTask) await publish(true);
                break;
            case 'nextGroup': await nextGroup($('nextGroupName')?.value, $('nextGroupSchool')?.value); break;
            case 'instructorBack': await goBackInstructor(); return;
            case 'page':
                if (standalone || previewMode) return;
                $('cardSyncDialog')?.close?.();
                if (v === 'account' && !presentWin) {
                    saveWorkspace();
                    if (storageError) throw Error(storageError);
                    location.assign(workspaceEntryUrl(true));
                    return;
                }
                aboutTaps = 0; stopUnlockCamera(); page = v; presentMode = false; fbPreviewOn = false;
                if (v === 'qr' && publicTask) { await publish(true); qrCollapsed = false; }
                if (v === 'transfer' && pendingList().length) await retryPendingOnReceive();
                if (page === 'student' && !attempt) resetStudent();
                break;
            case 'ask': confirmAction = v; break;
            case 'cancelConfirm': break;
            case 'add':
                if (!structChange()) break;
                if (refs.length < 30) { refs.push(blankLeg(refs.at(-1).to)); answers = empty(); logCardDiagnostic('task', 'leg_added'); }
                break;
            case 'remove':
                if (!structChange()) break;
                if (refs.length > 1) { refs.pop(); rowIndex = Math.min(rowIndex, refs.length - 1); answers = empty(); logCardDiagnostic('task', 'leg_deleted'); }
                break;
            case 'wipeCard':
                if (!structChange()) break;
                logCardDiagnostic('task', 'card_cleared');
                refs = [blankLeg()]; rowIndex = 0; answers = empty(); confirmAction = ''; notice = uiText('Kartīte notīrīta: visi posmi un atbildes dzēsti.'); break;
            case 'clearCard':
                if (!structChange()) break;
                logCardDiagnostic('task', 'answers_cleared');
                refs = refs.map(() => blankLeg()); answers = empty(); confirmAction = ''; notice = uiText('Atbildes notīrītas.'); break;
            case 'insLeg':
                if (refs.length >= 30 || !structChange()) break;
                refs.splice(+v + 1, 0, blankLeg(refs[+v].to)); answers = empty(); logCardDiagnostic('task', 'leg_added'); break;
            case 'delLeg':
                if (refs.length <= 1 || !structChange()) break;
                refs.splice(+v, 1); rowIndex = Math.min(rowIndex, refs.length - 1); answers = empty(); logCardDiagnostic('task', 'leg_deleted'); break;
            case 'sample':
                if (!structChange()) break; confirmAction = '';
                refs = sampleRefs(coordinateDigits(cfg.coordDigits)); if (title === uiText('Jauna maršruta kartīte')) title = availableCardTitle(uiText('Parauga maršruts')); answers = empty(); notice = uiText('Ielādēts parauga maršruts (izdomāti dati).');
                break;
            case 'publish':
                if (page === 'student' && lockedUntil > Date.now()) throw Error('Vispirms atrisini aktīvo incidentu.');
                await publish(); return;
            case 'copyTask': await copyText(assignmentLink); return;
            case 'print': render(); setTimeout(() => window.print(), 50); return;
            case 'openStudent': page = 'student'; attempt = ''; resetStudent(); break;
            case 'demo':
                if (realPreview || lockedUntil > Date.now() || !tutorialDone) break;
                name = uiText('Testa izglītojamais'); studentGroup = group || 'TESTS'; studentSchool = school || uiText('Testa skola'); studentIns = task().ins?.[0] || uiText('Nodarbību vadītājs'); answers = demo(); if (!attempt) attempt = id(); subview = 'form'; step = 0;
                break;
            case 'reset':
                if (lockedUntil > Date.now()) throw Error('Darbs ir bloķēts.');
                if (resumedAttempt === attempt) { try { localStorage.removeItem(lockKey()); } catch { } }
                resetStudent(); break;
            case 'studentTransitionAsk': showStudentTransition(v); return;
            case 'studentTransitionConfirm': confirmStudentTransition(); return;
            case 'scanStudentTask': if (page === 'studentStart') await scanStudentTask(); return;
            case 'step': visited.add(step); step = +v; break;
            case 'prev': visited.add(step); step = Math.max(0, step - 1); break;
            case 'next': visited.add(step); step = Math.min(task().n - 1, step + 1); break;
            case 'preview': {
                touched.add('name'); touched.add('studentGroup'); touched.add('studentSchool'); touched.add('studentIns');
                const who = whoError();
                if (timeUp()) { subview = 'preview'; if (who) throw Error(who); logWorkDiagnostic('preview_opened'); break; }
                const errs = cardErrors();
                answers.forEach((_, i) => visited.add(i));
                // Nepilnīgu kartīti var pārskatīt un iesniegt — pārskatā redzams, kas trūkst, iesniedzot jāapstiprina ar slīdni.
                if (who) { whoOpen = true; throw Error(who); }
                subview = 'preview'; logWorkDiagnostic('preview_opened'); void errs; break;
            }
            case 'backForm': if (timeUp() || studentReviewDue() || completionView) throw Error('Laiks ir beidzies — atbildes vairs nevar mainīt.'); subview = 'form'; break;
            case 'whoGo': touched.add('name'); touched.add('studentGroup'); touched.add('studentSchool'); touched.add('studentIns'); if (whoError()) throw Error(whoError()); saveDraft(); notice = ''; break;
            case 'submit': {
                touched.add('name'); touched.add('studentGroup'); touched.add('studentSchool'); touched.add('studentIns');
                const desktopCard = subview === 'form' && fillMode === 'card' && learnerDesktopLayout();
                if (page !== 'student' || (!tutorialDone && !canSubmitExpiredWork()) || phaseOf(task()) === 'before' || lockedUntil > Date.now() ||
                    (subview !== 'preview' && !desktopCard)) throw Error('Vispirms pabeidz pamācību un pārskati kartīti.');
                if (await askSubmit(studentReviewDue())) return;
                subview = 'preview';
                break;
            }
            case 'submitForce': if (subview !== 'preview' || !submitAsk) return; await askSubmit(true); return;
            case 'submitCancel': submitAsk = false; break;
            case 'submitBack': { submitAsk = false; if (timeUp() || studentReviewDue()) break; const e = cardErrors()[0]; subview = 'form'; if (e) step = e[0]; answers.forEach((_, i) => visited.add(i)); break; }
            case 'paperView': paperView = task().paper !== 0 && v === '1'; break;
            case 'editLeg': if (timeUp() || studentReviewDue() || completionView) throw Error('Laiks ir beidzies — atbildes vairs nevar mainīt.'); subview = 'form'; step = +v; break;
            case 'fillMode': {
                const was = fillMode; fillMode = v === 'legs' ? 'legs' : 'card';
                // No kartītes uz posmiem: atver pirmo nepabeigto posmu (sākumā — 1. posmu), nevis pēdējo skatīto.
                if (was === 'card' && fillMode === 'legs') { const t = task(), i = answers.findIndex(x => !legDone(x, t)); step = i < 0 ? 0 : i; }
                saveDraft(); try { routeFamily.scrollTo(0, 0); } catch { } break;
            }
            case 'col': colIdx = Math.max(0, +v); saveDraft(); render(); scrollCardCol(true); return;
            case 'colStep': { const n = cardCols().length, to = colIdx + (+v); colIdx = Math.max(0, Math.min(n - 1, to)); saveDraft(); render(); scrollCardCol(true); return; }
            case 'insAdd': { if (v === 'card' && settingsLocked()) break; const L = insArr(v); if (L.length >= 30) throw Error('Ne vairāk kā 30 nodarbību vadītāji.'); if (L.length && !String(L.at(-1)).trim()) { setTimeout(() => $(`ins-${v}-${L.length - 1}`)?.focus(), 30); break; } L.push(''); insChanged(v); render(); setTimeout(() => $(`ins-${v}-${L.length - 1}`)?.focus(), 30); return; }
            case 'insDel': { const [sc, i] = v.split(':'); if (sc === 'card' && settingsLocked()) break; insArr(sc).splice(+i, 1); insChanged(sc); break; }
            case 'insClear': { if (v === 'card' && settingsLocked()) break; insArr(v).length = 0; insChanged(v); confirmAction = ''; notice = uiText('Nodarbību vadītāju saraksts notīrīts.'); break; }
            case 'whoToggle': whoOpen = !whoOpen; break;
            case 'receiveDemo':
                if (sampleSubmission()) {
                    fbView = feedbackData({ name: name || uiText('Testa Izglītojamais'), answers }); page = 'result'; break;
                }
                await importSubmission(packetLink); return;
            case 'import': { importText = await shortCodeResolve(importText.trim()) || importText; const many = (importText.match(/submit=/g) || []).length > 1; if (many) await importMany(importText); else await importSubmission(importText); importText = ''; return; }
            case 'scan': await startBatchScan(); return;
            case 'image': $('qrImage').click(); return;
            case 'packFile': $('packFile').click(); return;
            case 'relayStart': logDiagnostic('submission', 'pending_exported'); stopScan(); relay.kind = 'pend'; relay.on = true; relay.paused = false; relay.i = 0; render(); relayTick(); return;
            case 'relayStop': relay.on = false; relayTick(); break;
            case 'relayPause': relay.paused = !relay.paused; render(); relayTick(); return;
            case 'relayStep': relay.paused = true; relay.i = (relay.i + (+v) + relayItems().length) % relayItems().length; render(); relayTick(); return;
            case 'relaySpeed': relay.ms = Math.max(700, Math.min(4000, relay.ms + (+v) * 400)); relayTick(); notice = 'Katrs kods: ' + (relay.ms / 1000).toLocaleString('lv-LV') + ' s'; render(); return;
            case 'pendShare': await pendShare(); return;
            case 'handStart': stopScan(); await makeHandover(); page = 'move'; relay.kind = 'hand'; relay.on = true; relay.paused = false; relay.i = 0; relay.ms = Math.max(relay.ms, 1200); render(); relayTick(); return;
            case 'handFile': { const h = await makeHandover(); downloadFile(`RouteCheck parnese ${fileSafe(h.title)}.json`, JSON.stringify({ format: 'routecheck-handover-file', v: 1, sealed: h.sealed }), 'application/json'); notice = uiText`Fails lejupielādēts. Nosūti to uz telefonu (AirDrop, e-pasts) un tur ievadi kodu ${h.pin.slice(0, 3)} ${h.pin.slice(3)}.`; relay.kind = 'hand'; relay.on = true; relay.paused = true; render(); return; }
            case 'handScan': await startHandScan(); return;
            case 'handLoad': $('handFileIn').click(); return;
            case 'handOpen': notice = await openHandover(handIn.sealed || handIn.parts.join(''), $('handPin')?.value || ''); page = profileSuggest ? 'prefs' : 'home'; break;
            case 'handReset': handIn = { sid: '', n: 0, parts: [], pin: '' }; break;
            case 'pendRetry': logDiagnostic('submission', 'pending_retry'); await importMany(pendingFile()); return;
            case 'pendCopy': await copyText(pendingList().map(x => link('submit', x.t)).join('\n')); logDiagnostic('submission', 'pending_exported'); return;
            case 'pendClear': if (pendingList().length) logDiagnostic('storage', 'pending_cleared'); workspace.pending = []; relay.on = false; saveWorkspace(); notice = uiText('Saraksts notīrīts.'); break;
            case 'testViolation': violation('Simulēts pārkāpums (tests)'); return;
            case 'receiveIncident': await importSubmission(incidentLink); return;
            case 'selectIncident': selectedIncident = incidents.find(x => x.incidentId === v); unlockToken = ''; break;
            case 'delIncident': {
                if (standalone || previewMode || page !== 'incidents' || confirmAction !== 'delIncident:' + v) break;
                confirmAction = '';
                const index = incidents.findIndex(record => record.incidentId === v);
                if (index < 0) break;
                const [deleted] = incidents.splice(index, 1);
                logCardDiagnostic('submission', 'incident_deleted', activeRecord(), { taskId: deleted.task || publicTask?.id });
                if (selectedIncident?.incidentId === v) { selectedIncident = null; unlockToken = unlockCode = ''; }
                notice = uiText('Pārkāpuma ieraksts dzēsts.');
                break;
            }
            case 'selectPermission':
                selectedPermission = findPermission(workspace.activeId, v); permissionToken = ''; break;
            case 'delPermission': {
                if (standalone || previewMode || page !== 'permissions' || confirmAction !== 'delPermission:' + v) break;
                confirmAction = '';
                const record = findPermission(workspace.activeId, v);
                if (!record) break;
                permissions = permissions.filter(item => item !== record);
                if (selectedPermission === record) { selectedPermission = null; permissionToken = ''; }
                logCardDiagnostic('permission', 'deleted', activeRecord(), { taskId: record.task });
                notice = uiText('Atļaujas ieraksts dzēsts.');
                break;
            }
            case 'issueReturnPermission':
                if (!standalone && !previewMode && page === 'permissions') await issueReturnPermission();
                break;
            case 'closePermissionQr': permissionToken = ''; break;
            case 'issueCode': await makeUnlock(); break;
            case 'closeUnlock': unlockToken = ''; break;
            case 'receiptReturn': if (standalone && subview === 'sent' && completionView?.returnInfo) receiptReturnOpen = true; break;
            case 'receiptReturnCancel': receiptReturnOpen = false; break;
            case 'scanUnlock': await scanUnlockCamera(); return;
            case 'scanFeedback':
                if ((standalone || previewMode) && page === 'student' && subview === 'sent') await scanOwnFeedback();
                return;
            case 'demoUnlock': if (!standalone && unlockToken) await verifyUnlock(unlockToken); break;
            case 'copySubmission': await copyText(packetLink); return;
            case 'accountExit':
                if (standalone || previewMode || presentWin || page !== 'workspace' || cloudAuthorizing) return;
                saveWorkspace();
                if (storageError) throw Error(storageError);
                exitWorkspace();
                return;
            case 'accountCached': {
                if (standalone || previewMode || presentWin || page !== 'account' || cloudAuthorizing) return;
                const account = recentGoogleWorkspace();
                if (!account) return;
                saveWorkspace();
                if (storageError) throw Error(storageError);
                chooseWorkspace(account, !!$('rememberWorkspace')?.checked);
                location.replace(workspaceEntryUrl(false));
                return;
            }
            case 'accountLocal':
                if (standalone || previewMode || presentWin || page !== 'account' || cloudAuthorizing) return;
                saveWorkspace();
                if (workspaceAccount && storageError) throw Error(storageError);
                chooseWorkspace(null, !!$('rememberWorkspace')?.checked);
                location.replace(workspaceEntryUrl(false));
                return;
            case 'accountBack':
                if (showingWorkspaceEntry() && workspaceSelection.chosen && !cloudAuthorizing) location.replace(workspaceEntryUrl(false));
                return;
            case 'accountGoogle':
                if (standalone || previewMode || presentWin || page !== 'account' || cloudAuthorizing) return;
                el.disabled = true;
                try { await openGoogleWorkspace(!!$('rememberWorkspace')?.checked); } finally { el.disabled = false; }
                return;
            case 'importLocalWorkspace':
                if (standalone || previewMode || page !== 'workspace' || confirmAction !== 'importLocalWorkspace:') return;
                if (cloudBusy) throw Error(uiText('Sagaidi sinhronizācijas beigas un mēģini vēlreiz.'));
                confirmAction = '';
                cloudBusy = true;
                try {
                    notice = await importLocalWorkspace();
                    if (storageError) throw Error(storageError);
                } finally {
                    cloudBusy = false;
                    cloudAgain = false;
                    cloudSoon();
                }
                break;
            case 'cloudConnect': cloudMsg = ''; await cloudConnect(); break;
            case 'cloudCancel': cloudPass = null; cloudSet(cloud.key ? cloudState : 'off'); break;
            case 'cardSyncInfo':
                if (!standalone && !previewMode && !presentWin) showCardSyncInfo(workspace.tasks[v], el.hasAttribute('data-sync-family'));
                return;
            case 'cloudSyncNow':
                $('cardSyncDialog')?.close?.();
                if (!cloudLinked() || standalone || previewMode || presentWin || el.disabled || cloudBusy) return;
                el.disabled = true;
                try {
                    if (connectionUnavailable()) cloudSet('offline');
                    else await cloudSync(true);
                    if (cloudState === 'ok') notice = uiText('Sinhronizēts.');
                    else {
                        notice = cloudMsg || uiText(CLOUD_STATE[cloudState] || '');
                        noticeTone = cloudState === 'error' ? 'bad' : 'warn';
                    }
                } finally { el.disabled = false; }
                break;
            case 'cloudDisconnect': if (cloudConfirm !== 'disconnect') { cloudConfirm = 'disconnect'; notice = uiText('Spied „Atvienot šo ierīci” vēlreiz, lai apstiprinātu. Dati šajā ierīcē un mākonī paliek.'); noticeTone = 'warn'; break; } cloudConfirm = ''; cloudDisconnect(); notice = uiText('Šī ierīce atvienota no sinhronizācijas. Dati šajā pārlūkā un tavā Google Drive paliek.'); break;
            case 'cloudForgot': if (cloudConfirm !== 'forgot') { cloudConfirm = 'forgot'; notice = uiText('Spied „Sākt no jauna ar jaunu paroli” vēlreiz, lai apstiprinātu. Pēc tam ievadi jauno paroli divreiz.'); noticeTone = 'warn'; break; } cloudConfirm = ''; cloudPass = { mode: 'new', reset: true }; break;
            case 'shortGive': { const text = currentQrText(); if (!text) return; shortShown = { kind: v, text, code: shortCodeReady() ? await shortCodePut(text, v) : '' }; break; }
            case 'copyRelay': await copyText(transfer); return;
            case 'whatsapp': window.open('https://wa.me/?text=' + encodeURIComponent(transfer), '_blank', 'noopener,noreferrer'); return;
            case 'pick':
                if ($('reviewEvidence')?.open) $('reviewEvidence').close();
                active = Math.max(0, Math.min(subs.length - 1, +v));
                break;
            case 'reviewEvidence':
                if (!standalone && !previewMode && !presentWin && page === 'review') openReviewEvidence(...v.split(':').map(Number));
                return;
            case 'retakeSetup':
                if (!standalone && !previewMode) { toolOfferRetake(); return; }
                if (standalone || previewMode || page !== 'review') break;
                retakeSelected = new Set(); retakeExtra = []; page = 'retake';
                break;
            case 'retakeAdd':
                if (page === 'retake') retakeExtra.push(retakePerson($('retakeName').value, $('retakeGroup').value, $('retakeSchool').value));
                break;
            case 'retakeRemove':
                if (page === 'retake') retakeExtra.splice(+v, 1);
                break;
            case 'retakeCreate': {
                if (page !== 'retake' || el.disabled) return;
                const extra = $('retakeName').value.trim() ? [...retakeExtra, retakePerson($('retakeName').value, $('retakeGroup').value, $('retakeSchool').value)] : retakeExtra;
                el.disabled = true;
                try { await createRetake(retakeSelected, extra); }
                finally { el.disabled = false; }
                page = 'qr'; notice = uiText('Pārkārtošanas uzdevums izveidots.');
                break;
            }
            case 'retakeLinked': {
                e.preventDefault();
                if (standalone || previewMode || presentWin || page !== 'review') return;
                const [recordId, workId] = JSON.parse(v);
                if (!workspace.tasks[recordId]?.subs?.some(s => s.id === workId)) return;
                if (workspace.activeId !== recordId) await activate(recordId);
                rf = { g: '', s: '', i: '', l: '', q: '' };
                active = subs.findIndex(s => s.id === workId);
                render();
                $('subDetail')?.focus?.({ preventScroll: true });
                $('subDetail')?.scrollIntoView?.({ block: 'start' });
                return;
            }
            case 'retakeOpen': await activate(v); rf = { g: '', s: '', i: '', l: '', q: '' }; page = 'review'; break;
            case 'retakePrevious': {
                const source = workspace.tasks[activeRecord()?.retake?.source];
                if (!source?.subs?.some(s => s.id === v)) break;
                await activate(source.id);
                rf = { g: '', s: '', i: '', l: '', q: '' }; active = subs.findIndex(s => s.id === v); page = 'review';
                break;
            }
            case 'retakeWork': rf = { g: '', s: '', i: '', l: '', q: '' }; active = subs.findIndex(s => s.id === v); break;
            case 'csv': downloadCSV(v); logCardDiagnostic('result', 'csv_exported'); return;
            case 'fbShow': openFeedbackShow(shownIdx(), v === 'all' ? undefined : active); return;
            case 'fbPreview': fbPreviewOn = true; break;
            case 'fbPreviewClose': fbPreviewOn = false; break;
            case 'feedbackAuto': if (page === 'feedbackPresent') toggleFeedbackAuto(); return;
            case 'feedbackPrev': if (page === 'feedbackPresent' && fbShow) fbGo(fbShow.i - 1); return;
            case 'feedbackNext': if (page === 'feedbackPresent' && fbShow) fbGo(fbShow.i + 1); return;
            case 'feedbackClose': if (page === 'feedbackPresent') window.close(); return;
            case 'profGoogle': if (cloud.name) { setProfileName(cloud.name); profileSuggest = ''; saveWorkspace(); notice = uiText('Profils saglabāts.'); } break;
            case 'profMe': setProfileName(profileSuggest); profileSuggest = ''; saveWorkspace(); notice = uiText('Profils saglabāts.'); break;
            case 'setTheme': if (v === 'custom' && !customBg()) setStyle('custom', '#0F1A2B'); else setStyle(v); break;
            case 'pickBg': setStyle('custom', v); break;
            case 'shareCard':
                if (relay.on && relay.kind === 'hand') { relay.on = false; relayTick(); }
                shareOut = null;
                page = 'move';
                render();
                $('mvCard').scrollIntoView({ block: 'start', behavior: 'instant' });
                $('sharePw').focus({ preventScroll: true });
                return;
            case 'shareMake': {
                const mode = document.querySelector('input[name=shareMode]:checked')?.value || 'card';
                const taskId = workspace.activeId, share = await makeShare(mode, $('sharePw')?.value);
                if (workspace.activeId === taskId) shareOut = { ...share, mode, taskId };
                break;
            }
            case 'shareCopy': if (shareOut) await copyText(shareOut.link); return;
            case 'shareFile': if (shareOut) downloadFile(fileSafe(shareOut.title) + ' kartite.routecheck.json', shareFile(shareOut), 'application/json'); return;
            case 'shareClear': shareOut = null; break;
            case 'shareLoad': $('shareFileIn').click(); return;
            case 'shareCancel': shareIn = ''; break;
            case 'shareOpen': {
                const directLink = standalone && page === 'shareOpen';
                const tok = shareToken(shareIn || $('shareText')?.value);
                notice = await openShare(tok, $('shareOpenPw')?.value, { directLink });
                if (directLink) {
                    standalone = false;
                    try { history.replaceState(null, '', location.pathname + location.search); } catch { }
                }
                shareIn = ''; page = profileName() ? 'editor' : 'prefs';
                if (!profileName()) notice += uiText(' Ieraksti savu vārdu — pēc tā pārbauda, kuru nodarbību vadītāju izvēlējies izglītojamais.');
                break;
            }
            case 'otherYes': await decideOther(v, true); break;
            case 'otherNo': await decideOther(v, false); break;
            case 'mvGo': $(v)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); return;
            case 'mvSelIns': subs.filter(s => subIns(s) === v).forEach(s => mvSel.add(s.id)); break;
            case 'mvSelNone': mvSel.clear(); break;
            case 'mvStart': stopScan(); await makeHandover({ ids: [...mvSel] }); relay.kind = 'hand'; relay.on = true; relay.paused = false; relay.i = 0; relay.ms = Math.max(relay.ms, 1200); render(); relayTick(); try { routeFamily.scrollTo(0, 0); } catch { } return;
            case 'mvFile': { const h = await makeHandover({ ids: [...mvSel] }); downloadFile(`RouteCheck rezultati ${fileSafe(h.title)}.json`, JSON.stringify({ format: 'routecheck-handover-file', v: 1, sealed: h.sealed }), 'application/json'); notice = uiText`Fails ar ${h.count} darbiem lejupielādēts. Nosūti to kolēģim un pasaki kodu ${h.pin.slice(0, 3)} ${h.pin.slice(3)} (derīgs 30 min).`; break; }
            case 'mvDelGiven': { const ids = handOut?.ids || []; const n0 = subs.length; for (const id of ids) removeSubmission(workspace.activeId, id); mvSel.clear(); notice = uiText`Dzēsti ${n0 - subs.length} nodotie darbi.`; handOut = null; active = Math.max(0, subs.length - 1); confirmAction = ''; break; }
            case 'mvOne': mvSel = new Set([v]); page = 'move'; setTimeout(() => $('mvRes')?.scrollIntoView({ block: 'start' }), 50); break;
            case 'mvKeep': handOut = null; break;
            case 'delScanned': {
                const entry = scanLog.find(x => x.id === Number(v));
                if (entry && removeSubmission(entry.taskId, entry.submissionId)) notice = uiText('Darbs dzēsts. To var noskenēt vēlreiz.');
                break;
            }
            case 'clearScanLog': scanLog = []; break;
            case 'openScannedResult': {
                if (standalone || previewMode) break;
                const entry = scanLog.find(x => x.id === Number(v));
                if (!entry || !hasSubmission(entry.taskId, entry.submissionId)) break;
                if (workspace.activeId !== entry.taskId) await activate(entry.taskId);
                rf = { g: '', s: '', i: '', l: '', q: '' };
                active = subs.findIndex(s => s.id === entry.submissionId);
                page = 'review'; break;
            }
            case 'openScannedIncident': {
                const entry = scanLog.find(x => x.id === Number(v));
                if (!entry || !hasIncident(entry.taskId, entry.incidentId)) break;
                if (workspace.activeId !== entry.taskId) await activate(entry.taskId);
                selectedIncident = incidents.find(x => x.incidentId === entry.incidentId);
                unlockToken = ''; page = 'incidents'; break;
            }
            case 'openScannedPermission': {
                const entry = scanLog.find(x => x.id === Number(v));
                if (!entry || !findPermission(entry.taskId, entry.permissionId)) break;
                if (workspace.activeId !== entry.taskId) await activate(entry.taskId);
                selectedPermission = findPermission(entry.taskId, entry.permissionId);
                permissionToken = ''; page = 'permissions'; break;
            }
            case 'delSub': removeSubmission(workspace.activeId, v); notice = uiText('Darbs dzēsts.'); break;
            case 'newTask': await createTask(false, true); page = 'editor'; notice = uiText('Jauna kartīte izveidota. Ievadi nosaukumu un pareizās atbildes.'); noticeTone = ''; break;
            case 'showQr': page = 'qr'; if (!activeRecord()?.cardTemplate) await publish(true); break;
            case 'openTask': await activate(v); recordTaskOpened(); page = 'home'; break;
            case 'dupTask': await duplicateTask(v); page = 'editor'; notice = uiText('Kopija izveidota. Grupas lauku vari aizpildīt vai atstāt tukšu.'); break;
            case 'delTask': await deleteTask(v); confirmAction = ''; notice = uiText('Uzdevums dzēsts.'); break;
            case 'backup': notice = await exportBackup(); break;
            case 'restore': $('backupFile').click(); return;
            case 'wipe': openDanger('__all__'); return;
            case 'detail': showResultDetail(v, el); return;
        }
    } catch (err) { notice = err.message || uiText('Darbība neizdevās.'); noticeTone = 'bad'; }
    refreshResume(); render();
    if (a === 'editorLayout') document.querySelector('[data-a="editorLayout"][aria-pressed="true"]')?.focus({ preventScroll: true });
    if (a === 'gradeToggle') document.querySelector(`[data-gcol="${v}"]`)?.focus({ preventScroll: true });
    if (a === 'pick' || a === 'openScannedResult') scrollResultDetail();
    else if (a === 'newGroup') {
        const input = $('nextGroupName');
        input?.scrollIntoView?.({ block: 'center' });
        input?.focus?.({ preventScroll: true });
    }
    else if (page === 'workspace' && cloudPass && ['page', 'cloudConnect', 'cloudForgot'].includes(a)) focusSyncPassword();
    else if (['next', 'prev', 'step', 'preview', 'backForm', 'page', 'pickGo'].includes(a) || /^tutorial(Next|Back|Prev|Skip|Start|Help)/.test(a) || (notice && a !== 'cloudSyncNow')) try { routeFamily.scrollTo({ top: 0, behavior: 'instant' }); } catch { }
}));
document.addEventListener('keydown', e => {
    if (!e.defaultPrevented && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        const tableScroll = e.target.closest?.('.rs-scroll');
        if (tableScroll && tableScroll.scrollWidth > tableScroll.clientWidth) {
            e.preventDefault();
            tableScroll.scrollLeft += e.key === 'ArrowRight' ? 100 : -100;
            return;
        }
    }
    if (e.key === 'Enter' && ['pick', 'pickGo'].includes(e.target.dataset?.a)) e.target.click();
    if (e.key === 'Enter' && ['czX', 'czY'].includes(e.target.id)) { e.preventDefault(); if (czCheck()) czAdvance(); else { render(); setTimeout(() => $(e.target.id)?.focus(), 30); } return; }
    if (e.key === 'Escape' && submitAsk) { submitAsk = false; render(); return; }
    if (page === 'feedbackPresent' && fbShow) {
        if (e.key === 'ArrowLeft') fbGo(fbShow.i - 1);
        if (e.key === 'ArrowRight') fbGo(fbShow.i + 1);
    }
    if (e.key === 'Escape' && scanOv) { closeScanOverlay(); return; }
    if (e.key === 'Escape' && presentMode && !presentWin) { presentMode = false; render(); }
    // Telefona tastatūras „Tālāk” pārvieto uz nākamo lauku.
    if (e.key === 'Enter' && e.target.matches?.('.student input') && !e.target.dataset?.cell && !e.target.dataset?.fieldEntry) { e.preventDefault(); const all = [...document.querySelectorAll('.student input:not([readonly])')], i = all.indexOf(e.target); if (all[i + 1]) all[i + 1].focus(); else e.target.blur(); }
});
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && presentMode && !presentWin) { presentMode = false; render(); } });
// Prezentācijas logs seko nodarbību vadītāja logam (uzdevums, grupa, laiks).
async function wipeAll() {
    if (typeof cloudDisconnect === 'function') cloudDisconnect();
    captureActive();
    for (const record of Object.values(workspace.tasks)) logCardDiagnostic('task', 'deleted', record);
    logDiagnostic('storage', 'workspace_cleared');
    try { localStorage.removeItem(WS_KEY); } catch { }
    workspace = { v: 4, activeId: '', tasks: {}, base: '' }; lastSaved = ''; keyCache.clear(); await createTask(); confirmAction = '';
}
// Prezentācijas logs rāda konkrētu grupu (?rec=…), lai cita grupa galvenajā logā to nemaina.
const presentRecId = () => (location.search.match(/[?&]rec=([\w-]+)/) || [])[1] || '';
async function presentActivate() { const rid = presentRecId(); if (rid && workspace.tasks[rid] && rid !== workspace.activeId) await activate(rid); }
if (presentWin) window.addEventListener('storage', async e => { if (e.key === WS_KEY) { await loadWorkspace(); await presentActivate(); page = 'qr'; presentMode = true; if (publicTask) await publish(true); render(); } });
window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (themePref() === 'auto') { applyTheme(); } });
setInterval(() => {
    if (standalone && !previewMode) {
        for (const id of completionIds()) readCompletion(id);
        if (refreshStudentCompletion()) render();
    }
    tickTimer();
    const time = Date.now(), deviceClock = document.querySelector('#devClock');
    if (deviceClock) {
        const label = clockHM(time);
        if (deviceClock.textContent !== label) deviceClock.textContent = label;
    }
    if (page === 'student' && time % 60000 < 1000) renderWatermark();
}, 1000);

// QR saites izvēlas skatu arī tad, ja pārlūks atver saiti esošajā cilnē.
function validateStudentTask(t) {
    if (!t || typeof t.id !== 'string' ||
        !Number.isInteger(t.n) || t.n < 1 || t.n > 30 || !t.graded || !t.given || !Array.isArray(t.values)) {
        throw Error('Nederīgs uzdevuma kods.');
    }
    if (t.pts !== undefined) t.pts = Array.isArray(t.pts) && t.pts.length === t.n + 1
        ? t.pts.map(x => String(x ?? '').slice(0, 10)) : undefined;
    if (t.school !== undefined) t.school = typeof t.school === 'string' ? t.school.trim().slice(0, 100) : undefined;
    if (t.calc !== 0) delete t.calc;
    if (t.paper !== 0) delete t.paper;
    if (!['seq', 'square'].includes(t.ce)) delete t.ce;
    if (t.rw !== 1) delete t.rw;
    for (const key of ['revealLimit', 'editLimit']) if (fieldLimit(t[key]) === null) delete t[key];
    for (const key of ['fieldTypingSeconds', 'fieldRevealSeconds']) if (fieldSeconds(t[key]) === null) delete t[key];
    if (t.blockSameField !== false) delete t.blockSameField;
    return t;
}
async function readTaskLink(hash) {
    const t = await unpackObj(extract(hash, 'task'));
    if (t?.key?.kty === 'RSA') throw Error('Šis ir vecs ROUTECHECK 3.4 uzdevuma QR. Lūdz nodarbību vadītājam jaunu QR.');
    if (typeof t?.ek !== 'string' || typeof t.vk !== 'string') throw Error('Nederīgs uzdevuma kods.');
    return validateStudentTask(t);
}
function replaceRoute(hash) {
    try { history.replaceState(null, '', location.pathname + location.search + hash); } catch { }
}
function openStudentStart() {
    page = 'studentStart';
    completionView = null;
    fbView = null;
    fbRouteHash = '';
    if (previewMode) return;
    standalone = true;
    replaceRoute('#scan-task');
}
function assignmentEntryHash(value) {
    const text = value.trim();
    if (!text) throw Error(uiText('Ielīmē uzdevuma saiti vai ievadi kodu.'));
    let fragment = text;
    if (/^https?:\/\//i.test(text)) {
        try { fragment = new URL(text).hash; }
        catch { fragment = ''; }
    }
    const match = /^#?task=([A-Za-z0-9_-]+)(?:&[^\s]*)?$/.exec(fragment);
    if (match) return '#task=' + match[1];
    if (/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(text)) {
        throw Error(uiText('Īsie uzdevuma kodi vēl nav pieejami. Izmanto uzdevuma saiti vai QR kodu.'));
    }
    throw Error(uiText('Nederīga uzdevuma saite. Ielīmē pilnu nodarbību vadītāja saiti.'));
}
async function openTaskFromStart(hash, assignment) {
    if (previewMode) setSimulationTask({ ...assignment, id: 'DRAFT' });
    else {
        await openStudentTask(hash, assignment);
        if (page === 'student' && !completionView) replaceRoute(taskHash);
    }
    render();
    routeFamily.scrollTo(0, 0);
}
document.addEventListener('submit', trackUpdateAction(async e => {
    const form = e.target;
    if (form.id === 'cloudPassForm') {
        e.preventDefault();
        const b = form.querySelector('button[type=submit]'); if (b.disabled) return; b.disabled = true;
        try { await cloudPassword($('cloudPass1').value, $('cloudPass2')?.value, !!cloudPass?.reset); cloudMsg = ''; notice = uiText('Sinhronizācija ieslēgta.'); noticeTone = ''; }
        catch (err) { cloudMsg = err.message || String(err); }
        render(); return;
    }
    if (form.id !== 'assignmentEntry') return;
    e.preventDefault();
    if (page !== 'studentStart') return;
    const field = $('assignmentEntryValue'), error = $('assignmentEntryError'), button = form.querySelector('button');
    if (button.disabled) return;
    error.textContent = '';
    field.removeAttribute('aria-invalid');
    button.disabled = true;
    try {
        // 6.22: īsais kods (kad serveris pieslēgts) — vispirms iegūst pilno saiti.
        const raw = await shortCodeResolve(field.value);
        const hash = assignmentEntryHash(raw);
        const assignment = await readTaskLink(hash).catch(() => {
            throw Error(uiText('Nederīga uzdevuma saite. Ielīmē pilnu nodarbību vadītāja saiti.'));
        });
        if (form.isConnected && page === 'studentStart') await openTaskFromStart(hash, assignment);
    } catch (err) {
        error.textContent = err.message;
        field.setAttribute('aria-invalid', 'true');
        field.focus();
    } finally { button.disabled = false; }
}));
async function scanStudentTask() {
    if (previewMode) {
        page = 'student';
        resetStudent();
        render();
        routeFamily.scrollTo(0, 0);
        return;
    }
    await openScanOverlay({
        mode: 'task',
        title: uiText('Skenēt uzdevuma QR'),
        hint: uiText('Ietver nodarbību vadītāja uzdevuma QR rāmī'),
        cameraHelp: uiText('Vari noskenēt uzdevuma QR arī ar telefona kameru.'),
        onCode: async value => {
            const overlay = scanOv;
            let hash, assignment;
            try {
                hash = '#task=' + extract(value, 'task');
                assignment = await readTaskLink(hash);
            } catch {
                if (scanOv === overlay) scanFlash('bad', uiText('Uzdevumu nevar atvērt'), uiText('Noskenē nodarbību vadītāja uzdevuma QR kodu.'));
                return;
            }
            if (scanOv !== overlay || page !== 'studentStart') return;
            closeScanOverlay(false);
            await openTaskFromStart(hash, assignment);
        }
    });
}
async function openStudentTask(hash, t) {
    t ??= await readTaskLink(hash);
    if (lockedUntil > Date.now() && standalone && page === 'student' && publicTask?.id !== t.id) {
        replaceRoute(taskHash);
        notice = uiText('Vispirms lūdz nodarbību vadītājam atbloķēt iesākto darbu.');
        return;
    }
    const finished = !previewMode && !activeStudentLock(t.id) && readCompletion(t.id);
    if (finished) { await openStudentCompletion(finished); return; }
    if (standalone && page === 'student' && attempt && publicTask?.id === t.id) {
        if (publicTask.ek !== t.ek || publicTask.vk !== t.vk || publicTask.n !== t.n) {
            throw Error('QR neatbilst iesāktajam uzdevumam.');
        }
        logWorkDiagnostic('opened', t);
        if (tutorialDone && phaseOf(publicTask) !== 'before' && startedAt && startedAt <= now()) {
            replaceRoute(taskHash);
            return;
        }
        publicTask = t; taskHash = hash; saveDraft(); return;
    }
    publicTask = t; standalone = true; page = 'student'; taskHash = hash;
    logWorkDiagnostic('opened', t);
    showStartup(true);
    await syncClock(); resetStudent();
    saveDraft();
    rememberStudentTask();
}
async function restoreStudentRoute({ includeFinished = false, includeSavedWork = false } = {}) {
    if (instructorDevice()) return false;
    const finished = lastStudentCompletion();
    if (finished) { await openStudentCompletion(finished); return true; }
    const draft = latestStudentDraft();
    if (!draft) return false;
    let t;
    try { t = await readTaskLink(draft.th); } catch { return false; }
    const savedWork = includeSavedWork && (draft.packetLink || hasStudentWork(draft, t));
    if (!includeFinished && !savedWork && !draftActive(draft, t)) {
        let lock;
        try { lock = JSON.parse(localStorage.getItem('routemaster:routecheck:v1:lock:' + t.id) || 'null'); } catch { }
        if (!lock?.incident || lock.lockedUntil <= Date.now()) return false;
    }
    await openStudentTask(draft.th, t);
    if (page === 'student' && !completionView) replaceRoute(taskHash);
    return true;
}
async function openQRRoute(hash) {
    $('studentTransition')?.close?.();
    $('studentReminder')?.close?.();
    notice = ''; noticeTone = '';
    if (hash.startsWith('#task=')) await openStudentTask(hash);
    else if (hash.startsWith('#receipt=')) {
        if (lockedUntil > Date.now() && standalone && page === 'student') { replaceRoute(taskHash); return; }
        const record = readCompletion(hash.slice(9));
        if (record) await openStudentCompletion(record);
        else showEndedStudentTask();
    }
    else if (hash === '#scan-task') {
        if (standalone && page === 'student' && subview !== 'sent') replaceRoute(taskHash);
        else if (page !== 'home' || !await restoreStudentRoute({ includeSavedWork: true })) openStudentStart();
    }
    else if (hash.startsWith('#unlock=')) await openUnlockLink();
    else if (hash.startsWith('#submit=')) {
        if (!(await foreignSubmission(location.href))) { standalone = true; page = 'transfer'; transfer = location.href; }
    } else if (hash.startsWith('#result=')) {
        if (lockedUntil > Date.now() && standalone && page === 'student') { replaceRoute(taskHash); return; }
        await openFeedback(hash);
        standalone = true; page = 'result';
    } else if (hash.startsWith('#share=')) {
        if ((standalone && page === 'student') || await restoreStudentRoute()) {
            replaceRoute(taskHash);
            notice = uiText('Šī koplietošanas saite paredzēta nodarbību vadītājam. Turpini savu darbu.');
        } else {
            standalone = true; shareIn = location.href; page = 'shareOpen';
        }
    } else if ((standalone && page === 'student') || await restoreStudentRoute({ includeFinished: hash === '#student' })) {
        replaceRoute(taskHash);
        if (hash !== '#student') notice = uiText('Šis QR neatver izglītojamā uzdevumu vai rezultātu.');
    } else {
        standalone = true; page = 'invalidLink';
    }
}
function qrRouteError(err) {
    if (location.hash.startsWith('#result=')) logDiagnostic('result', 'open_error');
    if (location.hash.startsWith('#task=')) logDiagnostic('work', 'open_error');
    if (err.name === 'ExpiredStudentResult') { showEndedStudentTask(); return; }
    notice = uiText('Saiti nevar atvērt: ') + err.message; noticeTone = 'bad';
    if (standalone && page === 'student' && taskHash) {
        replaceRoute(taskHash);
        return;
    }
    publicTask = null; standalone = true; page = 'unlockError';
}
const appReady = (async () => {
    if (!previewMode && toolForwardLearnerLink(location.hash)) return;
    try {
        if (!previewMode && !presentWin && !feedbackPresent) {
            migrateStudentCompletions();
            for (const id of completionIds()) readCompletion(id);
        }
        if (phoneSimulation) await loadPhoneSimulation();
        else if (feedbackPresent && !location.hash) { standalone = true; page = 'feedbackPresent'; initFeedbackPresentation(); }
        else if (location.hash) await openQRRoute(location.hash);
        else if (presentWin && !instructorDevice()) { standalone = true; page = 'invalidLink'; }
        else if (!previewMode && !presentWin && new URL(location.href).searchParams.get('login') === '1') page = 'account';
        else if (previewMode || !await restoreStudentRoute({ includeSavedWork: true })) {
            if (!previewMode && !presentWin && !workspaceSelection.chosen && CLOUD_ON) {
                history.replaceState(null, '', workspaceEntryUrl(true));
                page = 'account';
            } else {
                showStartup(previewMode);
                await loadWorkspace();
                try { await toolStart(); await toolReceivePacket(); } catch (error) { notice = error.message; noticeTone = 'bad'; }
            }
            if (!previewMode && !presentWin && cloudSetupOnLoad && workspaceAccount) {
                cloudSetupOnLoad = false; cloudRememberSession();
                if (!profileName() && cloud.name) { setProfileName(cloud.name); saveWorkspace(); }
                if (!cloudLinked()) {
                    page = 'workspace';
                    cloudConnect().catch(err => cloudSet('error', err.message)).finally(() => {
                        if (page === 'workspace') { render(); focusSyncPassword(); }
                    });
                }
            }
            if (previewMode) {
                page = 'student';
                if (realPreview) {
                    publicTask = draftTask();
                } else simulateTime();
                resetStudent();
                if (canSkipPractice) await simulateScene();
            }
            if (presentWin) { await presentActivate(); page = 'qr'; presentMode = true; if (publicTask) await publish(true); }
            syncClock().then(() => { if (page === 'qr' || page === 'home') render(); });
        }
    } catch (err) { qrRouteError(err); }
    render();
    finishStartup(page === 'student' && (standalone || previewMode) || ['studentStart', 'result', 'unlockError'].includes(page), page === 'feedbackPresent' || showingWorkspaceEntry());
    if (showingWorkspaceEntry()) return;
    startBackgroundUpdates();
    if (document.visibilityState === 'visible' && workspace.activeId) cloudSoon(0);
})();

document.addEventListener('click', e => { if (e.target.closest?.('[data-calc-open]')) { actButton('calc:open'); openCalc(); } });
window.addEventListener('hashchange', async () => {
    const hash = location.hash;
    if (!hash || phoneSimulation || realPreview || (!previewMode && toolForwardLearnerLink(hash))) return;
    await appReady;
    try { closeScanOverlay(false); await openQRRoute(hash); }
    catch (err) { qrRouteError(err); }
    render(); try { routeFamily.scrollTo(0, 0); } catch { }
});
window.addEventListener('storage', e => {
    if (!standalone || previewMode || !e.key?.startsWith(COMPLETION_PREFIX)) return;
    if (refreshStudentCompletion()) render();
});
window.addEventListener('pageshow', () => { if (refreshStudentCompletion()) render(); else if (page === 'student') tickTimer(); });
document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    if (refreshStudentCompletion()) render();
    else if (page === 'student') tickTimer();
});

// Izglītojamā skata situāciju simulācija (iframe ?preview=1&sc=…). Nekas netiek saglabāts.
async function loadPhoneSimulation() {
    setSimulationTask(validateStudentTask(await unpackObj(extract(location.hash, 'sim'))));
}
function setSimulationTask(t) {
    // QR satur tikai izglītojamajam redzamo kartīti. Testa vērtēšanai izmanto parauga atbildes.
    delete t.ek;
    delete t.vk;
    publicTask = t;
    title = t.title;
    group = t.group;
    school = t.school || '';
    given = { ...defaultGiven(), ...t.given };
    cfg.coordDigits = coordinateDigits(t.digits);
    cfg.gradeOff = Object.fromEntries(fields.map(([k]) => [k, !t.graded[k]]));
    const examples = sampleRefs(cfg.coordDigits);
    refs = Array.from({ length: t.n }, (_, i) => ({ ...examples[i % examples.length], ...(t.values[i] || {}) }));
    page = 'student';
    resetStudent();
}
async function simulateScene() {
    const m = (location.search.match(/[?&]sc=(\w+)/) || [])[1] || 'start';
    if (m === 'start') return;
    name = uiText('Testa Izglītojamais'); studentGroup ||= uiText('Testa grupa'); studentSchool ||= uiText('Testa skola'); studentIns = (task().ins || [])[0] || uiText('Nodarbību vadītājs'); tutorialDone = true; tutorialHelp = false; subview = 'form'; startedAt ||= Date.now();
    if (m === 'incident') await violation('Iziets no uzdevuma lapas (simulācija)', { forced: true });
    else if (m === 'foreign') await violation('Atvērts cita izglītojamā iesnieguma QR kods', { forced: true });
    else if (m === 'sent') { try { await submit(); } catch { } }
    else if (m === 'feedback') {
        // Kā pēc „Rādīt rezultāta kodu”: daļa atbilžu ar kļūdām, lai redzams, kā izskatās novirzes.
        answers = demo(); if (answers[1]) { answers[1].angle = String((+answers[1].angle + 40) % 360); answers[1].distance = ''; } if (answers[2]) answers[2].to = String(answers[2].to || '').replace(/\d{2}$/, d => String((+d + 9) % 100).padStart(2, '0'));
        fbView = feedbackData({ id: attempt, name, answers }, task().pts); standalone = false; page = 'result';
    }
    else if (m === 'foreignAfter') { try { await submit(); } catch { } foreignWarn = true; }
}
// Izglītojamā skata (iframe ?preview=1&sim=…) laika simulācija. Maina tikai šī loga kopiju; nekas netiek saglabāts.
function simulateTime() {
    const m = (location.search.match(/[?&]sim=(\w+)/) || [])[1] || 'real', lim = +(publicTask?.limit || cfg.limit) || 0;
    if (m === 'real' || !lim) return;
    if (!publicTask) publicTask = draftTask();
    const n = now(), start = m === 'wait' ? Math.ceil((n + 60000) / 60000) * 60000 : m === 'run' ? n - 1000 : n - lim * 60000 - 60000;
    publicTask = { ...publicTask, limit: lim, start, end: start + lim * 60000 };
}
