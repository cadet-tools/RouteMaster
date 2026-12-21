// Pamācība pirms darba. Soļi: sākums, leņķis/attālums, iesniegšana, koordinātu atkārtojums (ja nodarbību vadītājs to rāda), noteikumi.
const TUTORIAL_TITLES = { start: uiText('Darba sākšana'), angle: uiText('Direkcijas leņķis un attālums'), submit: uiText('Pārbaude un iesniegšana'), game: uiText('Koordinātu spēle'), point: 'Objekta punkts', rules: uiText('Godīga izpilde') };
function tutorialSteps(t = task()) { return ['start', 'angle', 'submit', ...(t.rev === 0 ? [] : ['game', 'point']), 'rules']; }
const tutorialKey = () => tutorialSteps()[tutorialStep];
const tutorialNeedsCalc = () => page === 'student' && subview === 'tutorial' &&
    tutorialKey() === 'rules' && !tutorialHelp && !tutorialCalcOpened && studentCalculatorAllowed();
function tutorialRules(t, reminder = false) {
    const timeStart = reminder ? '' : windowOf(t)
        ? uiText(' Darba laiks sākas visai grupai nodarbību vadītāja norādītajā brīdī.')
        : uiText(' Darba laiks sākas pēc pamācības pabeigšanas.');
    return uiText`<div class="tutorial-example"><strong>Darba izpildes noteikumi</strong><p class="mt">Darbu izpildi patstāvīgi. Pārkāpumu gadījumā rīks reģistrē darbību un bloķē iespēju turpināt darba aizpildīšanu. Vērsies pie nodarbību vadītāja.</p>${t.leaves ? uiText`<p class="mt-s"><b>Neizej no darba lapas</b>: nepārslēdzies uz citu logu, lietotni, cilni vai sākuma ekrānu. Pēc ${t.leaves}. iziešanas darbs tiks apturēts.</p>` : ''}${t.strict ? uiText`<p class="mt-s"><b>Tastatūru aizver, pieskaroties RouteWrite logo augšā.</b> Lapa netiek pārlādēta. Ja darba logs zaudē fokusu vai lapa tiek paslēpta, darbojas uzdevuma iziešanas noteikumi.</p>` : ''}${t.limit ? uiText`<p class="mt-s"><b>Darba laiks: ${t.limit} min.</b>${timeStart} Kad laiks beidzas, atbildes vairs nevar mainīt.</p>` : ''}
        ${hasFieldLimits(t) ? uiText`<p class="mt-s">Ievadītās rakstzīmes nodziest pēc ${fieldVisibilityMs('fieldTypingSeconds', t) / 1000} s. Vērtību saglabā, pārejot uz nākamo lauku vai nospiežot Enter. Pirmā ievade neskaitās labojums.</p>${t.rw === 1 ? uiText`<p class="mt-s"><b>Lauku atvēršana tiek uzskaitīta:</b> ja darba laikā vairākus laukus atver pēc kārtas, neko tajos nelabojot, nodarbību vadītājs to redz darba žurnālā. Gala kartītes pārskatā pirms iesniegšanas laukus pārbaudīt drīkst.</p>` : ''}
        <p class="mt-s">Ar acs pogu visu vērtību vari atklāt uz ${fieldVisibilityMs('fieldRevealSeconds', t) / 1000} s.</p>
        ${t.blockSameField !== false ? uiText`<p class="mt-s">Labojot ievadi citu vērtību. Ja atkārtosi iepriekšējo, atbilde tiks dzēsta, lauku skaitīs par neaizpildītu un reģistrēs pārkāpumu. Ar atslēgas pogu vari lūgt nodarbību vadītājam vienu papildu labojumu.</p>` : ''}
        ${fieldLimit(t.revealLimit) !== null ? uiText`<p class="mt-s">Atklāšanas reizes katrā laukā: ${t.revealLimit}. Sasniedzot limitu, vērtību vairs nevar atklāt.</p>` : ''}
        ${fieldLimit(t.editLimit) !== null ? uiText`<p class="mt-s">Labojumi katrā laukā: ${t.editLimit}. Kad labojumi izlietoti, lauks tiek bloķēts.</p>` : ''}
        <p class="mt-s">Viena punkta koordinātēm ir kopīgi skaitītāji visā kartītē.</p>` : ''}
        <p class="mt-s">Pārskatam ir 3 minūtes. Iesniedzot kartīti, rīks dzēš atbildes no rediģējamā melnraksta.</p>
        <p class="mt-s">Pēc iesniegšanas kartīti var atvērt tikai ar nodarbību vadītāja atļauju, kamēr ir derīgs iesnieguma QR.</p>
        ${t.rm === 1 ? '<p class="mt-s">' + (uiLanguage === 'en' ?
            (t.am === 'codes' ? 'Your points, percentage and level appear after submission.' : 'Your points, percentage and level are available after the group ends. Until then you see the remaining time.') + ' ' + (t.am === 'codes' && t.af === 'now' ? 'The detailed summary is available immediately.' : t.af === 'approve' ? 'The instructor unlocks the detailed summary.' : 'The detailed summary is available after the group ends.') :
            (t.am === 'codes' ? 'Punkti, procenti un līmenis būs redzami pēc iesniegšanas.' : 'Punkti, procenti un līmenis būs pieejami pēc grupas beigām. Līdz tam būs redzams atlikušais laiks.') + ' ' + (t.am === 'codes' && t.af === 'now' ? 'Detalizētais kopsavilkums būs pieejams uzreiz.' : t.af === 'approve' ? 'Detalizēto kopsavilkumu atvērs vadītājs.' : 'Detalizētais kopsavilkums būs pieejams pēc grupas beigām.')) + '</p>' : uiText`<p class="mt-s">Parādi iesnieguma QR 10 minūšu laikā. Kopsavilkumu vari skatīt 10 minūtes pēc tā saņemšanas.</p>`}</div>`;
}
function showStudentReminder() {
    const dialog = $('studentReminder');
    dialog.innerHTML = uiText`<div class="section-title"><h2 id="studentReminderTitle">Pamācība</h2><form method="dialog"><button class="iconbtn ghost" aria-label="Aizvērt" autofocus>${icon('x')}</button></form></div>
        ${tutorialRules(task(), true)}${studentCalculatorAllowed() ? uiText('<h3>Kalkulators</h3><p>Aprēķiniem izmanto kalkulatora ikonu augšējā joslā.</p>') : ''}`;
    dialog.showModal();
}
function tutorial() {
    const t = task(), keys = tutorialSteps(t), k = keys[tutorialStep], last = tutorialStep === keys.length - 1;
    let content = '';
    const installTip = standalone && !tutorialHelp && !installedApp() ? uiText`<details class="tutorial-example">
        <summary>Ērtākam darbam pievieno RouteWrite sākuma ekrānam</summary>
        <p class="mt-s">iPhone Safari izvēlnē „Kopīgot” izvēlies „Pievienot sākuma ekrānam”. Android Chrome izvēlnē izvēlies „Instalēt lietotni” vai „Pievienot sākuma ekrānam”. Atver uzdevumu tajā vidē, kurā pildīsi darbu un vēlāk skatīsi rezultātu.</p>
        <p class="mt-s">Dari to pirms darba sākuma. Iziešana no lapas pamācības laikā netiek skaitīta. Ja atver uzdevumu citā vidē, pamācība var sākties no jauna.</p>
    </details>` : '';
    if (k === 'start') content = uiText`<h2>Kā aizpildīt maršruta kartīti?</h2><p class="lead">Īsa praktiska pamācība pirms darba. Piemēri nav pārbaudes darba atbildes.</p><div class="notice warn mt"><strong>Privātais režīms nav atļauts.</strong><p>Pildi darbu parastā pārlūka logā. Aizverot inkognito jeb privāto sesiju, saglabātie darba dati tiek dzēsti. Darba izpildes noteikumi ir spēkā arī privātajā režīmā.</p></div><div class="tutorial-example"><strong>1. Sākumā norādi savu vārdu, uzvārdu un grupu.</strong><p class="mt">2. Aizpildi katru maršruta posmu secīgi: ${E(ptNames(t.n).slice(0, 2).join(' → '))} → … → ${E(ptNames(t.n)[t.n])}.</p><p class="mt">3. Laukus, kurus nodarbību vadītājs ir devis, nemaini.</p></div><p class="muted">Uzdevumā ir ${t.n} posmi. Vērtējamie lauki: ${E(fields.filter(([k]) => t.graded[k] && !t.given[k]).map(([, l]) => l).join(', ') || uiText('Nodarbību vadītāja norādītie lauki'))}.</p>${installTip}`;
    if (k === 'angle') content = uiText`<h2>Ievadi leņķi un attālumu</h2>
        <p class="lead">Pārraksti abus parauga skaitļus bez mērvienībām un spied <b>Turpināt</b>.</p>
        <div class="grid2 tutorial-measurements">
            <div>
                <div class="row between"><label for="tAngle">Direkcijas leņķis</label><span class="chip" id="tutorialAngleSample">Paraugs <b>126°</b></span></div>
                <input id="tAngle" ${LEARNER_ENTRY_ATTR} inputmode="decimal" value="${E(tutorialAngle)}" placeholder="Ieraksti 126" aria-describedby="tutorialAngleSample">
            </div>
            <div>
                <div class="row between"><label for="tDistance">Attālums</label><span class="chip" id="tutorialDistanceSample">Paraugs <b>350 m</b></span></div>
                <input id="tDistance" ${LEARNER_ENTRY_ATTR} inputmode="decimal" value="${E(tutorialDistance)}" placeholder="Ieraksti 350" aria-describedby="tutorialDistanceSample">
            </div>
        </div>`;
    if (k === 'submit') content = uiText`<h2>Pārskati un iesniedz</h2><p class="lead">Atver kartītes pārskatu. Tev ir 3 minūtes, lai pārbaudītu atbildes un iesniegtu darbu. Pēc tam rīks sagatavos iesnieguma QR, ja esi aizpildījis savus datus.</p><h3 class="mt">Ko dari pēc darba iesniegšanas?</h3>${[['save', uiText('Saglabāju ekrānuzņēmumu un aizveru lapu')], ['qr', uiText('Parādu iesnieguma QR kodu nodarbību vadītājam')], ['leave', uiText('Aizveru lapu bez iesniegšanas')]].map(([v, l]) => btn(l, 'tutorialChoice', v, 'choice ' + (tutorialChoice === v ? 'picked' : ''))).join('')}<p class="muted mt">Sagaidi nodarbību vadītāja apstiprinājumu, ka darbs ir saņemts.</p>`;
    if (['game', 'point'].includes(k)) content = (k === 'game' ? uiText('<p class="chip ok">Atkārtojums pirms darba</p>') : '') + coordStep(k);
    if (k === 'rules') content = uiText`<h2>Godīga darba izpilde</h2><p class="lead">Pirms darba uzsākšanas iepazīsties ar noteikumiem.</p>${tutorialRules(t)}${!tutorialHelp && studentCalculatorAllowed(t) ? uiText`<div class="tutorial-example mt"><strong>Izmēģini iebūvēto kalkulatoru</strong>
        <p class="mt-s">Pieskaries kalkulatora ikonai augšā un aizver kalkulatoru. Darba laikā izmanto to pašu ikonu.</p>
    </div>` : ''}${!tutorialHelp ? uiText`<label class="agree mt"><input type="checkbox" id="tAgree" ${tutorialAgree ? 'checked' : ''}><span>Esmu iepazinies ar pamācību un saprotu darba izpildes noteikumus.</span></label>` : ''}`;
    return uiText`<div class="tutorial"><div class="card"><div class="row between"><span class="tutorial-num">${E(t.title)}</span><span class="chip">${uiLanguage === 'en' ? `Step ${tutorialStep + 1} of ${keys.length}` : `${tutorialStep + 1}. solis no ${keys.length}`}</span></div><div class="tutorial-dots">${keys.map((_, i) => `<span class="${i <= tutorialStep ? 'on' : ''}"></span>`).join('')}</div>${content}${tutorialError ? `<div class="tutorial-error" role="alert">${E(tutorialError)}</div>` : ''}<div class="tutorial-nav ${last && !tutorialHelp ? 'is-last' : ''}">${tutorialStep ? btn(uiText('Atpakaļ'), 'tutorialPrev') : tutorialHelp ? btn(uiText('Aizvērt'), 'tutorialClose') : ''}${btn(last ? (tutorialHelp ? uiText('Atgriezties darbā') : uiText('Sākt darbu')) : uiText('Turpināt'), 'tutorialNext', '', 'primary')}</div>${canSkipPractice && !tutorialHelp ? `<div class="sim-skip">${btn(uiText('Izlaist soli'), 'tutorialSkip', '', 'sm ghost') + btn(uiText('Izlaist visu pamācību'), 'tutorialSkipAll', '', 'sm ghost')}</div>` : ''}${tutorialHelp && tutorialStep > 0 ? `<div class="mt">${btn(uiText('Atgriezties darbā'), 'tutorialClose')}</div>` : ''}</div><p class="muted center small mt">Pamācība pirms darba: ${E(TUTORIAL_TITLES[k])}</p></div>`;
}
function startTutorial(help = false) { tutorialHelp = help; tutorialReturn = subview === 'tutorial' ? 'form' : subview; tutorialStep = 0; tutorialCoord = ''; tutorialAngle = ''; tutorialDistance = ''; tutorialChoice = ''; tutorialAgree = false; tutorialCalcOpened = false; tutorialError = ''; subview = 'tutorial'; coordEx = newCoordEx(); coordTries = 0; coordShow = false; resetGame(); }
// Pareizā atbilde pašreizējam solim (pārbaudei un testiem).
function tutorialSolve() { const k = tutorialKey(); if (k === 'angle') { tutorialAngle = '126'; tutorialDistance = '350'; } if (k === 'submit') tutorialChoice = 'qr'; if (['game', 'point'].includes(k)) gameSolve(k); if (k === 'rules') { tutorialAgree = true; tutorialCalcOpened = true; } }
function tutorialNext() {
    tutorialError = ''; const keys = tutorialSteps(), k = keys[tutorialStep];
    if (!tutorialHelp && !canSkipPractice) {
        if (k === 'angle') {
            const wrongAngle = Number(tutorialAngle.replace(',', '.')) !== 126;
            const wrongDistance = Number(tutorialDistance.replace(',', '.')) !== 350;
            tutorialError = [
                wrongAngle ? uiText('Leņķa laukā ieraksti 126.') : '',
                wrongDistance ? uiText('Attāluma laukā ieraksti 350.') : ''
            ].filter(Boolean).join(' ');
            if (tutorialError) return;
        }
        if (k === 'submit' && tutorialChoice !== 'qr') { tutorialError = uiText('Izvēlies, kā nodarbību vadītājs saņem darbu. Mēģini vēlreiz.'); return; }
        if (['game', 'point'].includes(k)) { const err = coordCheck(k); if (err) { tutorialError = err; return; } }
        if (k === 'rules' && studentCalculatorAllowed() && !tutorialCalcOpened) { tutorialError = uiText('Atver kalkulatoru ar ikonu augšā un tad aizver to.'); return; }
        if (k === 'rules' && !tutorialAgree) { tutorialError = uiText('Pirms darba uzsākšanas apstiprini, ka esi iepazinies ar noteikumiem.'); return; }
    }
    if (tutorialStep < keys.length - 1) { tutorialStep++; tutorialCoord = ''; tutorialChoice = ['point'].includes(keys[tutorialStep]) ? '' : tutorialChoice; coordTries = 0; coordShow = false; return; }
    if (tutorialHelp) { subview = tutorialReturn; tutorialHelp = false; return; }
    tutorialDone = true; subview = 'form'; events.push({ time: dt(), type: 'Pamācība izpildīta; noteikumi apstiprināti' });
    logWorkDiagnostic('tutorial_completed');
    if (!startedAt) startedAt = Math.max(now(), windowOf(task())?.start || 0);
    // Godīgas izpildes režīmā Android/datorā atver pilnekrānu (iPhone to neatbalsta — tad turpina parasti).
    if (standalone && task().strict) { try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => { }); } catch { } }
}

