// Vienīgā Route vadītāja pamācība (docs/USER-GUIDE.md). Šo saturu izmanto lapa «Ceļvedis», soļi uz īstajām pogām un dokuments.
// Solis: [vieta, mērķis, darbība, ko darīt LV, EN, ko tas dod LV, EN, papildu].
//   vieta    m: RouteMaster, c: RouteCards, k: RouteCheck, r: RouteMap Studio, g: RouteGo, t: RouteTools, d: RouteDemo, l: mācību tēmas; aiz kola lapa vai sadaļa
//   mērķis   CSS; «a~Teksts|Text» meklē pēc pogas uzraksta; « || » atdala rezerves mērķus; «board>» meklē RouteDemo tāfelē
//   darbība  click = nospiest izcelto, form = nosūtīt aizpildīto, fill = aizpildīt, see = apskatīt
//   papildu  done: pogas nav, ja solis jau ir izdarīts
const routeGuideContent = (() => {
    const s = (at, target, act, lv, en, whyLv, whyEn, more) => ({ at, target, act, do: [lv, en], why: [whyLv, whyEn], ...more });
    const DONE = { done: true };
    const blocks = [
        ['start', 'Sākums', 'Getting started', 'Iepazīsti rīku un izej visu ceļu vienu reizi.', 'Get to know the tool and go all the way once.'],
        ['prepare', 'Sagatavošana', 'Preparation', 'Aktivitāte, grupa, kartīte un vērtēšana.', 'Activity, group, card and grading.'],
        ['map', 'Karte', 'Map', 'Karte no interneta vai sava, punkti, režģis un druka.', 'An online map or your own, points, grid and printing.'],
        ['course', 'Orientēšanās distance', 'Orienteering course', 'Distance dabā: KP zīmes, atzīmes telefonā un rezultāts.', 'An outdoor course: control signs, marks on the phone and results.'],
        ['test', 'Pārbaude pirms nodarbības', 'Testing before the session', 'Pārliecinies, ka viss strādā, pirms to redz dalībnieki.', 'Make sure everything works before participants see it.'],
        ['run', 'Nodarbība', 'Session', 'Sāc uzdevumu klātienē vai attālināti un tiec galā ar apturētu darbu.', 'Start the task in person or remotely and handle a stopped work.'],
        ['results', 'Rezultāti', 'Results', 'Saņem darbus, pārskati, apstiprini un parādi dalībniekiem.', 'Receive, review, approve and show the results.'],
        ['data', 'Ierīces un dati', 'Devices and data', 'Vairākas ierīces, rezerves kopija un iestatījumi.', 'Several devices, backup and settings.'],
        ['lesson', 'Teorija un tāfele', 'Theory and board', 'Instrumenti, kalkulatori, tāfele, mācību tēmas un treniņi.', 'Instruments, calculators, the board, learning topics and training.'],
        ['trouble', 'Ja kaut kas nestrādā', 'If something does not work', 'Biežākās situācijas un ko darīt.', 'Common situations and what to do.']
    ].map(([id, lv, en, aboutLv, aboutEn]) => ({ id, name: [lv, en], about: [aboutLv, aboutEn] }));

    const scenarios = [
        { id: 'tour', block: 'start', title: ['Iepazīsti RouteMaster', 'Get to know RouteMaster'],
            goal: ['Zināsi, kur ko atrast.', 'You will know where to find things.'],
            words: 'iepazīt apskatīt parādi rīku kas ir kur atrast izvēlne pārskats ekskursija meklēt', wordsEn: 'overview tour look around menu find search what is',
            steps: [
                s('m:overview', '.hero', 'see', 'Šī ir sākumlapa.', 'This is the start page.', 'Te redzi, cik kartīšu, aktīvu nodarbību un saņemtu darbu tev ir. Pogas ved uz biežākajiem darbiem.', 'It shows your cards, live sessions and received works. The buttons lead to the most common tasks.'),
                s('m:overview', '.checklist', 'see', '«Nodarbības gaita» rāda, kas jau izdarīts.', '“Session flow” shows what is done.', 'Pieci soļi no kartītes līdz rezultātam. Izceltais ir nākamais.', 'Five steps from the card to the result. The highlighted one is next.'),
                s('m:overview', '#nav || #master-tabs', 'see', 'Izvēlne ved uz visām lapām.', 'The menu leads to every page.', 'Augšā ir RouteMaster lapas, zemāk pārējie rīki. Telefonā izvēlne ir apakšā, un viss pārējais ir zem «Vairāk».', 'RouteMaster pages first, the other tools below. On a phone the menu is at the bottom, with the rest under “More”.'),
                s('m:overview', '.route-find-btn', 'see', 'Lupa meklē visā rīkā.', 'The magnifier searches the whole tool.', 'Atrod dalībnieku, darbu, kartīti vai iestatījumu pēc vārda daļas. Datorā to atver arī Ctrl+K.', 'Finds a participant, work, card or setting by part of a word. Ctrl+K opens it on a computer.'),
                s('m:overview', '.route-bell-btn', 'see', 'Zvaniņš rāda paziņojumus.', 'The bell shows notifications.', 'Te parādās saņemti darbi, incidenti un lūgumi, kas gaida tavu lēmumu.', 'Received works, incidents and requests waiting for your decision appear here.'),
                s('m:overview', '#family-menu', 'see', 'Šeit pārslēdzies starp Route rīkiem.', 'Switch between Route tools here.', 'Dati starp rīkiem ir kopīgi, tāpēc nekas nav jāpārnes ar roku.', 'The tools share their data, so nothing has to be carried over by hand.')
            ] },
        { id: 'first-task', block: 'start', title: ['Pirmais uzdevums no sākuma līdz beigām', 'Your first task from start to finish'],
            goal: ['Grupai būs sākts uzdevums ar QR, un zināsi, kur nonāk darbi.', 'A group will have a started task with a QR, and you will know where the works arrive.'],
            words: 'pirmais uzdevums pirmo reizi sākt iesācējs nezinu ātrais sākums nodarbība no nulles viss ceļš paraugs', wordsEn: 'first task beginner start quick from scratch whole example new here',
            steps: [
                s('m:overview', '#quick-card [name=name]', 'fill', 'Ieraksti aktivitātes nosaukumu, piemēram, «Orientēšanās 1».', 'Enter an activity name, such as “Orienteering 1”.', 'Aktivitāte ir nodarbība, kurā vēlāk atradīsi grupas, kartīti un rezultātus.', 'An activity is the session where you later find the groups, card and results.'),
                s('m:overview', '#quick-card [name=newGroup]', 'fill', 'Ieraksti grupas nosaukumu.', 'Enter a group name.', 'Rezultāti būs sakārtoti pa grupām.', 'Results are sorted by group.', DONE),
                s('m:overview', '#quick-card button', 'form', 'Nospied «Izveidot un atvērt RouteCards».', 'Press “Create and open RouteCards”.', 'Vienā solī izveido aktivitāti, grupu un tukšu kartīti.', 'Creates the activity, the group and an empty card in one step.'),
                s('c:editor', '#title', 'fill', 'Dod kartītei nosaukumu.', 'Name the card.', 'Šo nosaukumu redzēs arī dalībnieki.', 'Participants see this name too.'),
                s('c:editor', '[data-a=sample] || [data-ref="0"][data-k=from]', 'click', 'Izmēģinājumam nospied «Ielādēt paraugu».', 'To try it out, press “Load sample”.', 'Aizpilda posmus un pareizās atbildes. Īstam uzdevumam tās ieraksti pats vai saņem no kartes.', 'Fills in the legs and correct answers. For a real task you enter them yourself or take them from a map.'),
                s('c:editor', '.page-head [data-prep-go=settings]', 'click', 'Nospied «Vērtēšanas iestatījumi».', 'Press “Grading settings”.', 'Atver lapu, kur nosaka, ko un cik stingri vērtē.', 'Opens the page that sets what is graded and how strictly.'),
                s('c:settings', '[data-prep-approve]', 'click', 'Pārskati kopsavilkumu un apstiprini vērtēšanu.', 'Read the summary and approve the grading.', 'Bez apstiprinājuma uzdevumu nevar sākt. Nākamajām grupām to vairs neprasa, ja iestatījumi nemainās.', 'A task cannot start without it. Later groups do not need it again unless the settings change.', DONE),
                s('c:qr', '[data-route-time-form] [name=limit]', 'fill', 'Norādi darba laiku minūtēs.', 'Set the working time in minutes.', 'Blakus ir sagatavošanās laiks: tik ilgi dalībnieki gaida kopīgo sākumu.', 'Next to it is the preparation time: how long participants wait for the common start.', DONE),
                s('c:qr', '[data-route-time-form] button[type=submit]', 'form', 'Nospied «Apstiprināt laiku».', 'Press “Confirm time”.', 'Tikai pēc tam var spiest «Sākt».', 'Only then can you press “Start”.', DONE),
                s('c:qr', '[data-a=grpStart]', 'click', 'Nospied «Sākt».', 'Press “Start”.', 'Uzdevums ir publicēts, laiks sākas, un parādās QR.', 'The task is published, the time starts and the QR appears.', DONE),
                s('c:qr', '[data-a=grpPresent] || [data-a=present]', 'see', 'Ar «Prezentācija» QR rādi uz projektora.', 'Use “Presentation” to show the QR on a projector.', 'Dalībnieks to noskenē, iziet īsu pamācību un pilda kartīti savā telefonā. Izmēģini ar savu telefonu.', 'The participant scans it, takes a short tutorial and fills in the card on their phone. Try it with your own phone.'),
                s('m:inbox', '#scan-start', 'see', 'Pēc darba šeit noskenē dalībnieka iesnieguma QR.', 'After the work, scan the participant’s submission QR here.', 'Darbs tiek novērtēts uzreiz.', 'The work is graded at once.'),
                s('m:results', '#main h1', 'see', 'Šeit parādās visi rezultāti.', 'All results appear here.', 'Tos vari pārskatīt, apstiprināt un lejupielādēt.', 'You can review, approve and download them.')
            ] },

        { id: 'activity', block: 'prepare', title: ['Izveido aktivitāti un grupu', 'Create an activity and a group'],
            goal: ['Būs aktivitāte ar grupu, kurai dot kartīti vai karti.', 'You will have an activity with a group to give a card or map to.'],
            words: 'aktivitāte grupa klase kurss izveidot jauna pievienot dalībnieki organizēt vairākas grupas', wordsEn: 'activity group class course create add participants organise several groups',
            steps: [
                s('m:activities', '#activity [name=name]', 'fill', 'Ieraksti aktivitātes nosaukumu.', 'Enter the activity name.', 'Viena aktivitāte var būt vairākām grupām.', 'One activity can serve several groups.'),
                s('m:activities', '#activity [name=remote]', 'see', 'Izvēlies «Klātienē» vai «Attālināti».', 'Choose “In person” or “Remotely”.', 'Klātienē dalībnieki skenē QR, attālināti saņem ziņu ar saiti. Attālināti jāaizpilda arī saites termiņš un jāapstiprina iestatījumi.', 'In person participants scan a QR; remotely they get a message with a link. Remote also needs a link expiry and a confirmation of the settings.'),
                s('m:activities', '#activity button[type=submit]', 'form', 'Nospied «Saglabāt».', 'Press “Save”.', 'Atveras jaunās aktivitātes lapa.', 'The page of the new activity opens.'),
                s('m:activity', '#assign [name=newGroup]', 'fill', 'Ieraksti grupas nosaukumu.', 'Enter the group name.', 'Ja grupa jau ir, izvēlies to sarakstā.', 'If the group exists already, choose it in the list.'),
                s('m:activity', '#assign button[type=submit]', 'form', 'Nospied «Pievienot grupu».', 'Press “Add group”.', 'Grupai tagad var dot kartīti vai karti.', 'The group can now get a card or a map.'),
                s('m:activity', '#give-card', 'see', 'Šeit grupai dod kartīti.', 'Give the group a card here.', 'Izvēlies gatavu kartīti vai spied «Jauna kartīte». Vienu kartīti var dot vairākām grupām.', 'Choose a ready card or press “New card”. One card can be given to several groups.')
            ] },
        { id: 'card', or: 'map-card', block: 'prepare', title: ['Izveido maršruta kartīti', 'Create a route card'],
            goal: ['Būs kartīte ar posmiem un pareizajām atbildēm.', 'You will have a card with legs and correct answers.'],
            words: 'kartīte maršruta posmi pareizās atbildes koordinātes direkcijas leņķis attālums ievadīt izveidot uzdevumu kontrolpunkti azimuts', wordsEn: 'card route legs correct answers coordinates bearing distance enter create task control points azimuth',
            steps: [
                s('c:editor', '[data-a=newTask]', 'click', 'Nospied «Jauna kartīte».', 'Press “New card”.', 'Iepriekšējās kartītes paliek sarakstā «Visi uzdevumi».', 'Earlier cards stay in the “All tasks” list.'),
                s('c:editor', '#title', 'fill', 'Ieraksti unikālu nosaukumu.', 'Enter a unique name.', 'Pēc tā kartīti atradīsi un to redzēs dalībnieki.', 'You find the card by it, and participants see it.'),
                s('c:editor', '#coordDigits-menu', 'see', 'Izvēlies, cik ciparu ir koordinātē.', 'Choose how many digits a coordinate has.', '4 cipari ir 1 km, 6 ir 100 m, 8 ir 10 m, 10 ir 1 m precizitāte.', '4 digits mean 1 km, 6 mean 100 m, 8 mean 10 m and 10 mean 1 m precision.'),
                s('c:editor', '#legCount', 'fill', 'Norādi posmu skaitu.', 'Set the number of legs.', 'Posmus var arī pievienot, ievietot vidū un dzēst pa vienam.', 'You can also add, insert or delete legs one by one.', DONE),
                s('c:editor', '[data-ref="0"][data-k=from]', 'fill', 'Ieraksti koordinātes, leņķi grādos un attālumu metros katram posmam.', 'Enter the coordinates, the bearing in degrees and the distance in metres for each leg.', 'Pēc šīm vērtībām rīks vērtēs darbus. Ja maršruts atgriežas tajā pašā punktā, lieto to pašu nosaukumu.', 'Works are graded against these values. If the route returns to a point, use the same name for it.'),
                s('c:editor', '[data-a=ansToggle]', 'see', 'Ar «Rādīt atbildes» tās uz brīdi atklāj.', '“Show answers” reveals them for a moment.', 'Atbildes ir aizmiglotas, lai tās neredz uz projektora.', 'Answers are blurred so that nobody sees them on a projector.')
            ],
            notes: [['Kartīti var aizpildīt arī no kartes: skati «No kartes uz kartīti».', 'A card can also be filled from a map: see “From the map to a card”.']] },
        { id: 'columns', block: 'prepare', title: ['Pielāgo kolonnas un saglabā veidni', 'Adjust the columns and save a template'],
            goal: ['Kartītē būs tikai tās kolonnas, kas vajadzīgas tavam uzdevumam.', 'The card will have only the columns your task needs.'],
            words: 'kolonnas veidne lauki pievienot noņemt paslēpt savs jautājums dots nevērtēt', wordsEn: 'columns template fields add remove hide own given not graded',
            need: 'card', steps: [
                s('c:editor', '[data-col-mode]', 'see', 'Virs katras kolonnas redzi, vai to vērtē.', 'Above each column you see whether it is graded.', 'Pieskaroties maini: kolonnu vērtē, nevērtē vai dod dalībniekam jau aizpildītu.', 'Tap to change it: graded, not graded, or given to the participant already filled in.'),
                s('c:settings', '[data-a=columnsOpen]', 'click', 'Nospied «Kolonnas un veidnes».', 'Press “Columns and templates”.', 'Te kolonnas pārdēvē, pievieno un pārkārto. Gatavu komplektu saglabā kā veidni nākamajām kartītēm.', 'Rename, add and reorder columns here. Save a finished set as a template for later cards.')
            ] },
        { id: 'grading', block: 'prepare', title: ['Iestati vērtēšanu un noteikumus', 'Set the grading and rules'],
            goal: ['Vērtēšana būs apstiprināta, un kartīti varēs dot grupai.', 'The grading will be approved and the card can be given to a group.'],
            words: 'vērtēšana pielaides punkti atzīme procenti ap da na balles laiks limits kalkulators godīga izpilde špikošana noteikumi', wordsEn: 'grading tolerance points mark percent score time limit calculator fair play cheating rules',
            need: 'card', steps: [
                s('c:settings', '#gradeMode-menu', 'see', 'Izvēlies vērtējuma veidu.', 'Choose the type of grade.', 'Apguves līmenis (AP / DA / NA), 10 ballu skala, abi vai tikai procenti. Zemāk iestati sliekšņus.', 'Mastery level, 10-point scale, both, or percent only. Set the thresholds below.'),
                s('c:settings', '[data-cfg=x]', 'fill', 'Iestati pielaides.', 'Set the tolerances.', 'Cik drīkst kļūdīties, lai atbildi vēl ieskaitītu. Var noteikt arī vienam posmam atsevišķi.', 'How far off an answer may be and still count. A single leg can have its own.'),
                s('c:settings', '[data-cfg=allowCalculator]', 'see', 'Izlem, ko dalībnieks drīkst lietot.', 'Decide what participants may use.', 'Te ieslēdz kalkulatoru un papīra kartītes skatu.', 'Turn the calculator and the paper card view on or off.'),
                s('c:settings', '[data-cfg=strict]', 'see', 'Izvēlies godīgas izpildes uzraudzību.', 'Choose fair-play supervision.', 'Ja tā ieslēgta, iziešana no lapas vai kopēšana aptur darbu, līdz tu to atļauj turpināt.', 'When on, leaving the page or copying stops the work until you allow it to continue.'),
                s('c:settings', '[data-prep-approve]', 'click', 'Pārskati kopsavilkumu un apstiprini.', 'Read the summary and approve.', 'Atveras «Uzdevumu sākšana».', '“Starting assignments” opens.', DONE)
            ] },
        { id: 'reader', block: 'prepare', need: 'card', title: ['Koordinātu noteicēja mērogs dalībniekam', 'The coordinate reader’s scale for participants'],
            goal: ['Dalībnieks strādās ar noteicēju tieši tajā mērogā, ko tu atļausi, vai pats mācīsies izvēlēties pareizo.', 'Participants will use the reader in the scale you allow, or learn to choose the right one themselves.'],
            words: 'noteicējs noteicēja koordinātu mērogs mērogi skala 25000 50000 100000 izvēle izvēlēties pats dalībnieks', wordsEn: 'coordinate reader romer scale scales choose choice 25000 50000 100000 participant',
            steps: [
                s('c:settings', '#mapReader || #mapChoice || #main', 'see', 'Sadaļā «Karte dalībniekam» atver «Koordinātu noteicēja mērogs».', 'In “Map for the participant” open “Coordinate reader scale”.', 'To redz, ja kartītei ir interaktīvā karte un atļauts koordinātu noteicējs.', 'You see it when the card has an interactive map and the coordinate reader is allowed.'),
                s('c:settings', '#mapReader select || #mapChoice || #main', 'see', 'Izvēlies, kas nosaka mērogu.', 'Choose who sets the scale.', 'Automātiski, tu pats, dalībnieks no saraksta vai dalībnieks ieraksta pats. Ja dalībnieks izvēlas nepareizi, arī nolasījums iznāks nepareizs, tāpat kā ar īstu noteicēju.', 'Automatic, set by you, chosen from a list, or typed by the participant. A wrong choice gives a wrong reading, just as with a real reader.'),
                s('c:settings', '#mapReader || #main', 'see', 'Izlem, vai mērogu drīkst mainīt un vai brīdināt.', 'Decide whether the scale may be changed and whether to warn.', 'Brīdinājums pareizo mērogu nenosauc. Jau izsniegtus uzdevumus vēlākas izmaiņas neskar.', 'The warning does not name the right scale. Tasks already given stay as they were.'),
                s('c:settings', '[data-map-use="north:rule"] || #mapChoice || #main', 'see', 'Izvēlies, kas ir kartes augšpusē.', 'Choose what is at the top of the map.', 'Režģa ziemeļi: režģa līnijas stāv taisni, kā drukātā kartē. Ģeogrāfiskie ziemeļi: režģis ir nedaudz slīps, kā tas dabā arī ir. Ja izvēlies pats, dalībnieks to nemaina.', 'Grid north: the grid lines are straight, as on a printed map. Geographic north: the grid is slightly slanted, as it really is. If you choose, the participant cannot change it.')
            ],
            notes: [['Dalībnieks visu instrumentu caurspīdīgumu un krāsas maina pats ar pogu «Izskats». Kompasam tur ir arī trīs skalas veidi, grādi vai milēmas un ciparu solis, un adatu var apturēt, lai tā rāda režģa ziemeļus.', 'Participants change the transparency and colours of every instrument themselves with “Look”. For the compass there are also three dials, degrees or mils, and how often there is a number, and the needle can be stopped so that it shows grid north.'],
                ['Kompasa adata uz ekrāna rāda režģa ziemeļus, nevis magnētiskos: magnētiskā deklinācija tajā nav ieskaitīta.', 'The compass needle on the screen shows grid north, not magnetic north: magnetic declination is not included.'],
                ['Instrumentu griež aiz sarkanajiem rokturiem stūros vai ar diviem pirkstiem. Kompasa skalu griež aiz dzeltenā roktura vai pašas skalas.', 'Turn an instrument by the red grips in its corners or with two fingers. Turn the compass dial by the amber grip or by the dial itself.'],
                ['Kompass rāda tikai virzienu. Attālumu mēra lineāls, koordinātas nolasa koordinātu noteicējs. Atbildes vienmēr raksta grādos.', 'The compass shows direction only. The ruler measures distance and the coordinate reader gives coordinates. Answers are always written in degrees.']] },

        { id: 'map-online', block: 'map', tool: 'map', title: ['Karte no interneta ar punktiem un maršrutu', 'An online map with points and a route'],
            goal: ['Būs karte ar punktiem, maršrutu un aprēķinātiem posmiem.', 'You will have a map with points, a route and calculated legs.'],
            words: 'karte jauna tiešsaistes internets punkti kontrolpunkti kp maršruts starts finišs uzlikt izveidot leņķi attālumi', wordsEn: 'map new online internet points controls route start finish place create bearings distances',
            steps: [
                s('r:', 'button~Jauna karte|New map', 'click', 'Nospied «Jauna karte».', 'Press “New map”.', 'Kartes glabājas šajā ierīcē.', 'Maps are stored on this device.'),
                s('r:', 'dialog[open] input[type=text]', 'fill', 'Ieraksti nosaukumu un atstāj «Tiešsaistes karte».', 'Enter a name and keep “Online map”.', 'Tiešsaistes kartei koordinātas ir uzreiz.', 'An online map has coordinates at once.', DONE),
                s('r:', 'dialog[open] button[type=submit]', 'form', 'Nospied «Izveidot».', 'Press “Create”.', 'Atveras karte darbam.', 'The map opens for work.', DONE),
                s('r:points', '[name=q]', 'fill', 'Atrodi vajadzīgo vietu.', 'Find the place you need.', 'Raksti vietas nosaukumu vai koordinātas.', 'Type a place name or coordinates.'),
                s('r:points', '.tool-add || button~Sākt likt punktus|Start placing points', 'click', 'Nospied «Likt punktus» un klikšķini kartē.', 'Press “Place points” and click the map.', 'Pirmais ir starts, pārējie kontrolpunkti. Finišu izvēlies joslā. Punktu vari pārvilkt vai atsaukt.', 'The first is the start, the others are controls. Choose the finish in the bar. A point can be dragged or undone.'),
                s('r:points', '.map-tabs a~Maršruts|Route', 'click', 'Atver «Maršruts».', 'Open “Route”.', 'Te maina secību un redzi katra posma leņķi un attālumu.', 'Change the order and see the bearing and distance of each leg.'),
                s('r:route', '.map-tabs a~Noformējums|Style', 'click', 'Atver «Noformējums».', 'Open “Style”.', 'Te maina simbolus, krāsas un izmēru.', 'Change symbols, colours and size here.')
            ] },
        { id: 'map-own', block: 'map', tool: 'map', title: ['Sava karte no attēla vai PDF', 'Your own map from an image or PDF'],
            goal: ['Tava karte būs piesaistīta, un tajā darbosies koordinātas, leņķi un attālumi.', 'Your map will be tied, with working coordinates, bearings and distances.'],
            words: 'sava karte mana attēls bilde pdf skenēta skolas teritorija ielādēt imports kalibrēt kalibrācija piesaistīt mērogs jpg png fails', wordsEn: 'own map my image picture pdf scanned school upload import calibrate calibration tie scale file photo',
            steps: [
                s('r:', 'button~Jauna karte|New map', 'click', 'Nospied «Jauna karte».', 'Press “New map”.', 'Der PNG, JPG, WebP vai PDF.', 'PNG, JPG, WebP or PDF will do.'),
                s('r:', 'dialog[open] select', 'fill', 'Izvēlies «Attēls vai PDF» un pievieno failu.', 'Choose “Image or PDF” and add the file.', 'Failu var arī nomest logā. Ja PDF ir vairākas lapas, izvēlies vajadzīgo. Ieraksti arī nosaukumu.', 'You can also drop the file. If the PDF has several pages, choose one. Enter a name too.', DONE),
                s('r:', 'dialog[open] button[type=submit]', 'form', 'Nospied «Izveidot».', 'Press “Create”.', 'Karte paliek šajā ierīcē un nekur netiek nosūtīta.', 'The map stays on this device and is not sent anywhere.', DONE),
                s('r:points', '.map-way || button~Kalibrēt|Calibrate', 'click', 'Izvēlies kalibrēšanas veidu.', 'Choose how to calibrate.', '«Abas kartes blakus» ir vienkāršākais. «Pa vienai kartei» der mazam ekrānam. «Ar koordinātām» der, ja zini punktu koordinātas. Veidu var mainīt jebkurā brīdī.', '“Maps side by side” is the easiest. “One map at a time” suits a small screen. “By coordinates” is for known coordinates. You can switch at any time.', DONE),
                s('r:points', 'dialog[open] button~Gatavs|Done || button~Saglabāt kalibrēšanu|Save calibration', 'see', 'Atzīmē vienas un tās pašas vietas abās kartēs, tad spied «Gatavs».', 'Mark the same places on both maps, then press “Done”.', 'Pietiek ar 4 punktiem pie stūriem un 2 pārbaudes punktiem. Pārbaudes punkts parāda, cik metru karte kļūdās. Beigās kalibrēšanu saglabā.', 'Four points near the corners and two check points are enough. A check point shows how many metres the map is off. Save the calibration at the end.', DONE),
                s('r:points', '.tool-add', 'see', 'Tagad liec punktus kā jebkurā kartē.', 'Now place points as on any map.', 'Sadaļā «Slāņi» zem savas kartes vari ieslēgt tiešsaistes karti un mainīt caurspīdīgumu.', 'Under “Layers” you can turn on an online map beneath yours and change the opacity.')
            ],
            notes: [['Ja vietu nezini vai karte ir izdomāta, izvēlies «Noteikt tikai mērogu»: būs attālumi un druka mērogā, bet ne koordinātas.', 'If you do not know the place or the map is invented, choose “Set the scale only”: distances and printing to scale work, but not coordinates.'],
                ['Karti var nomainīt arī vēlāk: «Slāņi» → «Nomainīt karti». Ko var, to saglabā.', 'You can change the map later: “Layers” → “Change the map”. What can be kept is kept.']] },
        { id: 'map-simgrid', tied: true, block: 'map', tool: 'map', need: 'map', title: ['Mācību režģis nelielā teritorijā', 'A training grid for a small area'],
            goal: ['Pagalmā vai parkā varēs trenēt koordinātas tā, it kā karte būtu, piemēram, 1:25 000.', 'You can train coordinates in a yard or park as if the map were, for example, 1:25 000.'],
            words: 'simulēts režģis mācību izdomātas koordinātes maza teritorija pagalms parks skola iedrukāts nogriezt laukums', wordsEn: 'simulated grid training made up coordinates small area yard park school printed trim',
            steps: [
                s('r:points', 'button~Režģis|Grid', 'click', 'Atver «Režģis».', 'Open “Grid”.', 'Te izvēlas LKS-92, MGRS vai karti bez režģa.', 'Choose LKS-92, MGRS or no grid.', { lost: ['Režģa vēl nav, jo karte nav kalibrēta. Spied «Kalibrēt» vai atver citu karti.', 'There is no grid yet because the map is not calibrated. Press “Calibrate” or open another map.'] }),
                s('r:points', '[name=map-simulation]', 'click', 'Ieslēdz «Simulēts mācību režģis».', 'Turn on “Simulated training grid”.', 'Režģis, koordinātas un attālumi uzdevumā ir kā lielākā kartē. Zem slēdža izvēlies īsto mērogu un to, kādā mērogā būs uzdevums. Numuri ir izdomāti un dabā neder.', 'The grid, coordinates and distances in the task work as on a larger map. Below the switch choose the real scale and the scale of the task. The numbers are made up and do not work on the ground.', DONE),
                s('r:points', 'button~Nogriezt lieko režģi|Trim the grid || button~Mainīt režģa laukumu|Change the grid area || button~Režģis|Grid', 'see', 'Savai kartei vari nogriezt lieko režģi.', 'On your own map you can trim the grid.', 'Ar kasti nosaki, cik tālu režģis iet, lai tas neiziet pāri kartes malām.', 'A box sets how far the grid goes, so it does not run past the map edges.')
            ],
            notes: [['Ja režģis jau ir iedrukāts tavā kartē, tajā pašā logā izslēdz īstās koordinātas un norādi vienu krustpunktu.', 'If your map already has a printed grid, turn off the real coordinates in the same window and mark one crossing.']] },
        { id: 'map-crop', own: true, block: 'map', tool: 'map', need: 'map', title: ['Apgriez savas kartes tukšās malas', 'Crop the empty edges of your map'],
            goal: ['Karte lapā būs lielāka, un tukšās malas vairs nebūs redzamas.', 'The map will be larger on the page, and the empty edges will no longer show.'],
            words: 'apgriezt karti kartes malas tukšas tukšumi baltas nogriezt pdf neietilpst lapā lielāka', wordsEn: 'crop map edges margins empty blank white pdf does not fit page larger',
            steps: [
                s('r:points', '.tool-crop', 'click', 'Nospied «Apgriezt karti».', 'Press “Crop map”.', 'Rīks pats atrod tukšās malas un noliek ap karti oranžu kasti. Tā pati poga ir arī sadaļās «Noformējums» un «Druka».', 'The tool finds the empty edges and puts an orange box around the map. The same button is also in “Style” and “Print”.', { lost: ['Šo pogu redz tikai pie savas kartes, kas ir kalibrēta vai kurai ir mērogs. Vispirms nospied «Kalibrēt»; ja vietu nezini, izvēlies «Noteikt tikai mērogu».', 'This button appears only for your own map that is calibrated or has a scale. Press “Calibrate” first; if you do not know the place, choose “Set the scale only”.'] }),
                s('r:points', '[name=crop-save]', 'click', 'Ja vajag, pavelc malas, un nospied «Apgriezt».', 'Drag the sides if needed and press “Crop”.', 'Fails paliek vesels, un punkti nekustas. Visu karti atjauno tajā pašā vietā ar «Rādīt visu karti».', 'The file stays whole and the points do not move. Bring the whole map back in the same place with “Show the whole map”.', { lost: ['Kaste ir aizvērta. Nospied «Apgriezt karti» vēlreiz.', 'The box is closed. Press “Crop map” again.'] })
            ],
            notes: [['Režģa laukums ir atsevišķs iestatījums: sarkanā kaste sadaļā «Režģis».', 'The grid area is a separate setting: the red box under “Grid”.']] },
        { id: 'map-plan', route: true, block: 'map', tool: 'map', need: 'map', title: ['Laika plāns, zonas, GPX un Excel', 'Time plan, zones, GPX and Excel'],
            goal: ['Zināsi, cikos grupa būs katrā punktā, un varēsi plānu saglabāt failā.', 'You will know when the group reaches each point and can save the plan to a file.'],
            words: 'laiks plāns ātrums pauze ierašanās zona aizliegta bīstama gpx excel tabula navigācija pārgājiens importēt punktus', wordsEn: 'time plan speed pause arrival zone forbidden danger gpx excel table navigation hike import points',
            steps: [
                s('r:route', '[name=plan-mode]', 'fill', 'Izvēlies pārvietošanās veidu.', 'Choose how the group moves.', 'Tas iestata ātrumu, ko vari labot.', 'It sets a speed that you can change.', { lost: ['Laika plāns parādās, kad maršrutā ir vismaz divi punkti. Vispirms tos ieliec kartē.', 'The time plan appears when the route has at least two points. Place them on the map first.'] }),
                s('r:route', '[name=plan-start]', 'fill', 'Ieraksti sākuma laiku un pauzi punktā.', 'Enter the start time and the pause at a point.', 'Tabulā parādās ierašanās laiks katrā punktā. «Finišā līdz» parāda, vai pietiks laika.', 'The table shows the arrival time at each point. “Finish by” shows whether there is enough time.'),
                s('r:route', '[name=zone-type]', 'see', 'Kartē vari zīmēt zonas.', 'You can draw zones on the map.', 'Aizliegta, riska vai uzdevuma zona palīdz pamanīt, ja maršruts iet tai cauri.', 'A forbidden, risk or task zone helps you notice when the route crosses it.'),
                s('r:route', 'button~Saglabāt GPX|Save GPX', 'see', 'Saglabā GPX vai Excel failu.', 'Save a GPX or Excel file.', 'GPX atver navigācijas ierīce, Excel tabulu var izdrukāt vadītājiem.', 'A navigation device opens GPX; the Excel table can be printed for instructors.')
            ],
            notes: [['Vajag karti ar maršrutu, kurā ir vismaz divi punkti. Ja karšu ir vairākas, vispirms atver vajadzīgo un sāc ceļvedi tur ar pogu «Ceļvedis» (telefonā «?»).', 'You need a map with a route of at least two points. If you have several maps, open the right one first and start the guide there with the “Guide” button (“?” on a phone).']] },
        { id: 'map-symbols', block: 'map', tool: 'map', need: 'map', title: ['Apzīmējumi, bultas, leģenda un kontrolpunktu apraksti', 'Symbols, arrows, legend and control descriptions'],
            goal: ['Kartē būs zīmes, bultas un teksts mācībai, un leģenda izveidosies pati.', 'The map will have signs, arrows and text for the lesson, and the legend will build itself.'],
            words: 'apzīmējumi apzīmējums simboli zīmes lģia topogrāfiskās nato taktiskie militārie bulta bultas līnija laukums teksts piezīme leģenda slānis slāņi orientēšanās iof kontrolpunktu apraksti distance', wordsEn: 'symbols signs topographic military tactical nato arrow arrows line area text note legend layer layers orienteering iof control descriptions course',
            steps: [
                s('r:points', '.map-tabs a~Apzīmējumi|Symbols', 'click', 'Atver «Apzīmējumi».', 'Open “Symbols”.', 'Te ir LĢIA topogrāfisko karšu, starptautiskie orientēšanās un NATO mācību apzīmējumi.', 'Here are the symbols of LĢIA topographic maps, international orienteering and NATO training symbols.'),
                s('r:symbols', '[name=mark-search]', 'fill', 'Ieraksti, ko meklē, piemēram, «baznīca».', 'Type what you need, for example “church”.', 'Nospied zīmi un tad vietu kartē. Tās pašas zīmes var likt vairākas, pēc tam nospied «Pabeigt».', 'Press a symbol, then a place on the map. You can place several, then press “Done”.', { lost: ['Nospied paneļa daļu «Pievienot». Telefonā paneli atver poga «Panelis».', 'Press “Add” in the panel. On a phone the “Panel” button opens it.'] }),
                s('r:symbols', '[name=mark-arrow]', 'see', 'Bultu, līniju un laukumu zīmē ar klikšķiem.', 'Draw an arrow, line or area by clicking.', 'Pēc «Pabeigt» maini krāsu, biezumu un formu vai pavelc stūrus kartē.', 'After “Done” change the colour, width and shape, or drag the corners on the map.'),
                s('r:symbols', '.mark-parts button~Slāņi|Layers', 'click', 'Atver «Slāņi».', 'Open “Layers”.', 'Katram slānim atzīmē, vai to redzi tu, vai tas ir vadītāja drukā un vai to dod dalībniekam. Sākumā dalībniekam nekas nav atzīmēts.', 'For each layer tick whether you see it, whether it is in the instructor print and whether participants get it. At first nothing is ticked for participants.'),
                s('r:symbols', '.mark-parts button~Leģenda|Legend', 'click', 'Atver «Leģenda».', 'Open “Legend”.', 'Tā veidojas pati no zīmēm kartē. Nosaukumu vari mainīt, lieko paslēpt. Vietu lapā izvēlas sadaļā «Druka» → «Apzīmējumi un leģenda».', 'It builds itself from the symbols on the map. Rename entries or hide the ones you do not need. Choose its place under “Print” → “Symbols and legend”.'),
                s('r:symbols', '.mark-parts button~Apraksti|Descriptions', 'see', 'Orientēšanās distancei ir «Apraksti».', 'For an orienteering course use “Descriptions”.', 'Nospied tabulas rūtiņu un izvēlies starptautisko simbolu. Vajag maršrutu ar kontrolpunktiem.', 'Press a box in the table and choose the international symbol. You need a route with controls.')
            ],
            notes: [['RouteWrite kartē dalībnieks apzīmējumus pagaidām neredz; tie ir Studio un drukā.', 'Participants do not see symbols on the RouteWrite map yet; they are in Studio and in print.']] },
        { id: 'map-path', route: true, block: 'map', tool: 'map', need: 'map', title: ['Ceļš pa takām un augstuma grafiks', 'The way along trails and an elevation chart'],
            goal: ['Redzēsi, cik garš ir īstais ceļš starp punktiem, kur jāpagriežas un cik jākāpj.', 'You will see how long the real way between the points is, where to turn and how much to climb.'],
            words: 'ceļš taka takas ceļi augstums augstumlīkne reljefs grafiks kāpums kritums kalns pagriezieni navigācija velosipēds auto', wordsEn: 'path trail trails road roads elevation height chart profile climb descent hill turns bicycle car',
            steps: [
                s('r:route', '.path-kinds', 'click', 'Nospied, kā grupa pārvietosies.', 'Press how the group will travel.', 'Ceļš uzreiz parādās kartē. Vajag internetu: punktu vietas bez nosaukumiem nosūta kartes serveriem. «Taisnē» parāda augstumu pa taisnu līniju.', 'The path appears on the map at once. This needs the internet: the places of the points, without names, are sent to the map services. “Straight” shows the elevation along a straight line.', { lost: ['Ceļš parādās, kad maršrutā ir vismaz divi punkti un karte ir kalibrēta.', 'The path appears when the route has at least two points and the map is calibrated.'] }),
                s('r:route', '.path-chart || .path-panel', 'see', 'Apskati grafikus un pagriezienus.', 'Look at the charts and the turns.', 'Virs grafika izvēlies augstumu, stāvumu vai posmus. Pārvelc pāri grafikam, un kartē redzēsi to pašu vietu. Ceļu var saglabāt GPX failā un vadītāja lapā arī izdrukāt.', 'Above the chart choose elevation, steepness or legs. Move over the chart and the map shows the same place. The path can be saved as GPX and printed on the instructor page.')
            ],
            notes: [['Kartītes atbildes paliek taisnē starp punktiem. Pirms nodarbības ceļu pārbaudi dabā.', 'The card answers stay straight lines between the points. Check the path on the ground before the session.']] },
        { id: 'map-look', tied: true, block: 'map', tool: 'map', need: 'map', title: ['Režģa krāsa un kartes izskats', 'Grid colour and the look of the map'],
            goal: ['Režģis būs labi redzams tieši tavā kartē, arī izdrukā.', 'The grid will be easy to see on your own map, in print too.'],
            words: 'krāsa krāsas noformējums izskats simboli režģa līnijas sarkans melns tumšā gaišā tēma', wordsEn: 'colour color look style symbols grid lines red black dark light theme',
            steps: [
                s('r:points', '.map-tabs a~Noformējums|Style', 'click', 'Atver «Noformējums».', 'Open “Style”.', 'Te maina punktu, līniju un režģa izskatu.', 'Here you change how the points, lines and grid look.'),
                s('r:style', '.grid-color', 'see', 'Izvēlies režģa krāsu.', 'Choose the grid colour.', 'Tā mainās uzreiz kartē un arī izdrukā. «Parastā» atgriež sākuma krāsu.', 'It changes on the map at once and in print too. “Default” brings back the first colour.', { lost: ['Šai kartei režģa nav. Ieslēdz to ar pogu «Režģis» vai atver citu karti; kartei jābūt kalibrētai.', 'This map has no grid. Turn it on with the “Grid” button or open another map; the map has to be calibrated.'] }),
                s('r:points', '#theme || .map-guide || #main', 'see', 'Tumšo vai gaišo tēmu maina poga augšā.', 'The button at the top changes the dark or light theme.', 'Telefonā to atrod kartes meklētājā: ieraksti «tēma». Meklētājs atrod arī citas funkcijas, piemēram, «apgriezt režģi».', 'On a phone use the map search: type “theme”. The search finds other functions too, for example “trim grid”.')
            ] },
        { id: 'map-lines', route: true, block: 'map', tool: 'map', need: 'map', title: ['Paslēp vai noņem maršrutu no kartes', 'Hide or remove the route from the map'],
            goal: ['Kartē būs redzams tikai tas, ko vajag: punkti, taisnes vai ceļš.', 'The map will show only what you need: the points, the straight lines or the path.'],
            words: 'noņemt paslēpt izslēgt ieslēgt dzēst maršrutu maršruta līnijas līniju taisnes taisni raustītā svītras no kartes', wordsEn: 'remove hide turn off show delete route lines line straight dashed from map',
            steps: [
                s('r:points', '.map-tabs a~Noformējums|Style', 'click', 'Atver «Noformējums».', 'Open “Style”.', 'Te izvēlas, ko karte rāda.', 'Here you choose what the map shows.'),
                s('r:style', '.map-line-choice', 'see', 'Ieslēdz vai izslēdz līnijas.', 'Turn the lines on or off.', 'Maršruts un punktu secība paliek, tāpēc līnijas var ieslēgt atpakaļ. Pašu maršrutu izdzēš sadaļā «Maršruts».', 'The route and the point order stay, so you can turn the lines back on. Delete the route itself in “Route”.')
            ],
            notes: [['Kādas līnijas būs uz papīra, izvēlies sadaļā «Druka».', 'Choose which lines go on paper in “Print”.']] },
        { id: 'map-print', block: 'map', tool: 'map', need: 'map', title: ['Izdrukā karti precīzā mērogā', 'Print the map at an exact scale'],
            goal: ['Būs PDF karte dalībniekiem vai vadītājam pareizā mērogā.', 'You will have a PDF map for participants or the instructor at the right scale.'],
            words: 'drukāt druka izdrukāt papīrs mērogs lapa a4 a3 karte dalībniekiem bez punktiem tīra tukša', wordsEn: 'print printing paper scale page a4 a3 map participants without points blank',
            steps: [
                s('r:points', '.map-tabs a~Druka|Print', 'click', 'Atver «Druka».', 'Open “Print”.', 'Karti var drukāt arī bez punktiem.', 'A map can be printed without points too.'),
                s('r:print', 'button~Jauna dalībnieka karte|New participant map', 'click', 'Nospied «Jauna dalībnieka karte».', 'Press “New participant map”.', 'Vadītāja kartē ir arī atbildes, dalībnieka kartē to nav.', 'The instructor map also has the answers; the participant map does not.', DONE),
                s('r:print', '.map-hand || [aria-label="Ko kustināt"] || [aria-label="What to move"] || #main', 'see', 'Novieto karti lapā.', 'Place the map on the page.', 'Izvēlies «Karti», lai kustinātu karti lapā, vai «Lapu», lai tikai palielinātu skatu. Rīks pajautās, vai izmaiņas saglabāt vai lietot vienu reizi.', 'Choose “Map” to move the map on the page or “Page” just to enlarge the view. The tool asks whether to save the change or use it once.'),
                s('r:print', 'label~Mērogs|Scale || label~Lapa|Page', 'see', 'Izvēlies lapu un mērogu.', 'Choose the page and the scale.', 'Ja sava karte neietilpst vai režģis neder koordinātu noteicējam, atveras salīdzinājums: katrā attēlā ir tava karte un paskaidrots, kas mainīsies. To vari atvērt arī pats: poga «Pielāgot karti lapai» virs lapas. Mēroga nav, ja karte nav kalibrēta. Citu koordinātu noteicēju, savu režģa soli un savus profilus atradīsi sadaļā «Paplašināti iestatījumi».', 'If your own map does not fit or the grid does not match the coordinate reader, a comparison opens: every picture shows your map and explains what will change. You can also open it yourself with “Fit the map to the page” above the page. An uncalibrated map has no scale. Another coordinate reader, your own grid step and your own presets are in “Advanced settings”.'),
                s('r:print', 'button~Izveidot PDF|Create PDF', 'click', 'Nospied «Izveidot PDF».', 'Press “Create PDF”.', 'Drukas logā izvēlies «Faktiskais izmērs» jeb 100 %, citādi mērogs mainīsies.', 'In the print window choose “Actual size” or 100 %, otherwise the scale changes.')
            ] },
        { id: 'printer', block: 'map', tool: 'map', title: ['Pārbaudi printeri ar testa lapām', 'Check the printer with test pages'],
            goal: ['Zināsi, ka 1 km kvadrāts kartē 1:25 000 uz papīra tiešām ir 4 cm.', 'You will know that a 1 km square on a 1:25 000 map really is 4 cm on paper.'],
            words: 'printeris testa lapa lineāls pārbaudīt izmērs neprecīzs nesakrīt drukā', wordsEn: 'printer test page ruler check size wrong inaccurate',
            steps: [
                s('r:', 'button~Printera testa lapas|Printer test pages', 'click', 'Nospied «Printera testa lapas».', 'Press “Printer test pages”.', 'Dari to vienu reizi katram printerim.', 'Do this once for every printer.'),
                s('r:', 'dialog[open] button.primary', 'click', 'Izvēlies lapu un lejupielādē PDF.', 'Choose the page and download the PDF.', 'Izdrukā to ar «Faktiskais izmērs» jeb 100 %.', 'Print it at “Actual size” or 100 %.'),
                s('r:', 'dialog[open] input[type=text]', 'fill', 'Izmēri ar lineālu un ieraksti milimetros.', 'Measure with a ruler and enter the millimetres.', 'Rīks pasaka, vai printeris drukā pareizi un kādus procentus iestatīt, ja nē.', 'The tool tells whether the printer is right and what percentage to set if not.')
            ] },
        { id: 'map-card', route: true, block: 'map', tool: 'map', need: 'map', title: ['No kartes uz kartīti', 'From the map to a card'],
            goal: ['Kartīte būs aizpildīta ar atbildēm, kas aprēķinātas no kartes.', 'The card will be filled with answers calculated from the map.'],
            words: 'karte kartīte nodot aprēķināt atbildes automātiski publicēt versija interaktīva digitāla karte dalībniekam', wordsEn: 'map card send calculate answers automatic publish version interactive digital participant',
            steps: [
                s('r:points', '.map-tabs a~Nodot RouteCards|Send to RouteCards', 'click', 'Atver «Nodot RouteCards».', 'Open “Send to RouteCards”.', 'Kartē jābūt maršrutam ar vismaz diviem punktiem.', 'The map needs a route with at least two points.'),
                s('r:cards', 'button~Publicēt karti|Publish map', 'click', 'Nospied «Publicēt karti».', 'Press “Publish map”.', 'Publicētā versija vairs nemainās, tāpēc dalībnieki vienmēr redz to pašu karti.', 'A published version no longer changes, so participants always see the same map.', DONE),
                s('r:cards', '#main input[type=checkbox]', 'click', 'Pārbaudi atbildes un atzīmē, ka tās pārbaudītas.', 'Check the answers and tick that you did.', 'Augstāk izvēlies noapaļošanu un kartes mērogu.', 'Choose the rounding and map scale above.'),
                s('r:cards', 'button~Izveidot kartīti|Create card', 'click', 'Nospied «Izveidot kartīti RouteCards».', 'Press “Create card in RouteCards”.', 'Atveras gatava kartīte. Tajā izvēlies, vai dalībniekam būs papīra vai interaktīvā karte.', 'A ready card opens. There you choose a paper or an interactive map for the participant.')
            ] },

        { id: 'simulate', block: 'test', need: 'card', title: ['Izmēģini uzdevumu kā dalībnieks', 'Try the task as a participant'],
            goal: ['Pirms nodarbības redzēsi tieši to, ko redzēs dalībnieks.', 'Before the session you will see exactly what a participant sees.'],
            words: 'izmēģināt tests simulācija pārbaudīt priekšskatījums dalībnieka skats kā izskatās telefonā kļūda mēģinājums', wordsEn: 'try test simulation check preview participant view looks phone rehearsal',
            steps: [
                s('c:student', '[data-a=previewRules]', 'see', 'Izvēlies «Simulācijas vide» vai «Reāla izpilde».', 'Choose “Simulation” or “Real run”.', 'Simulācijā var izlaist pamācību. Reālā izpildē viss notiek kā dalībniekam. Nekas netiek saglabāts.', 'A simulation can skip the tutorial. A real run works as for a participant. Nothing is saved.'),
                s('c:student', '[data-a=scene][data-v=work]', 'click', 'Nospied «Pilda kartīti».', 'Press “Fills in the card”.', 'Pārbaudi, vai visi lauki ir saprotami.', 'Check that all fields are clear.'),
                s('c:student', '[data-a=scene][data-v=incident]', 'click', 'Nospied «Iziet no lapas → bloķē».', 'Press “Leaves the page → blocked”.', 'Redzēsi, kā izskatās apturēts darbs un ko tad darīt tev.', 'See what a stopped work looks like and what you do then.'),
                s('c:student', '[data-a=showPhoneSimulation]', 'see', 'Ar šo pogu to pašu atver savā telefonā.', 'This button opens the same on your phone.', 'Noskenē QR un izej uzdevumu uz īsta ekrāna.', 'Scan the QR and go through the task on a real screen.')
            ] },
        { id: 'try-real', block: 'test', title: ['Ģenerālmēģinājums ar izdomātu grupu', 'A rehearsal with a made-up group'],
            goal: ['Pārbaudīsi visu ķēdi ar īstu telefonu: QR, darbu, saņemšanu un rezultātu.', 'You will test the whole chain with a real phone: QR, work, receiving and result.'],
            words: 'mēģinājums ģenerālmēģinājums tests viss strādā pārbaudīt pirms nodarbības izdomāta grupa', wordsEn: 'rehearsal test everything works check before session made up group',
            need: 'card', steps: [
                s('m:activities', '#activity [name=name]', 'fill', 'Ieraksti nosaukumu, piemēram, «Mēģinājums».', 'Enter a name, such as “Rehearsal”.', 'Atsevišķā aktivitātē mēģinājuma darbi nejaucas ar īstajiem.', 'In a separate activity the rehearsal works do not mix with the real ones.'),
                s('m:activities', '#activity button[type=submit]', 'form', 'Nospied «Saglabāt».', 'Press “Save”.', 'Atveras aktivitātes lapa.', 'The activity page opens.'),
                s('m:activity', '#assign [name=newGroup]', 'fill', 'Ieraksti izdomātu grupu.', 'Enter a made-up group.', 'Piemēram, «Tests».', 'For example, “Test”.', DONE),
                s('m:activity', '#assign button[type=submit]', 'form', 'Nospied «Pievienot grupu».', 'Press “Add group”.', 'Zemāk var dot kartīti.', 'You can give it a card below.', DONE),
                s('m:activity', '#give-card button', 'click', 'Izvēlies kartīti un nospied «Izmantot šo kartīti».', 'Choose the card and press “Use this card”.', 'Oriģinālā kartīte nemainās.', 'The original card does not change.', DONE),
                s('m:activity', '.chosen-card a.button', 'click', 'Atver uzdevuma lapu.', 'Open the task page.', 'Tur iestata laiku un sāk uzdevumu.', 'There you set the time and start the task.', DONE),
                s('c:qr', '[data-route-time-form] button[type=submit]', 'form', 'Nospied «Apstiprināt laiku».', 'Press “Confirm time”.', 'Mēģinājumam sagatavošanās laiku vari likt 0.', 'For a rehearsal the preparation time can be 0.', DONE),
                s('c:qr', '[data-a=grpStart]', 'click', 'Nospied «Sākt».', 'Press “Start”.', 'Noskenē QR ar savu telefonu un aizpildi kartīti ar izdomātu vārdu.', 'Scan the QR with your phone and fill in the card under a made-up name.', DONE),
                s('m:inbox', '#scan-start', 'see', 'Noskenē iesnieguma QR no telefona.', 'Scan the submission QR from the phone.', 'Ja darbs parādās ar vērtējumu, viss strādā.', 'If the work appears with a grade, everything works.'),
                s('m:activity', '[data-archive-activity]', 'see', 'Pēc tam mēģinājumu vari arhivēt.', 'You can archive the rehearsal afterwards.', 'Tad tas netraucē sarakstā.', 'Then it does not clutter the list.')
            ] },

        { id: 'run-person', block: 'run', need: 'card', title: ['Novadi nodarbību klātienē', 'Run a session in person'],
            goal: ['Visi sāks vienlaikus, noskenējot QR no ekrāna vai izdrukas.', 'Everyone starts together by scanning the QR from a screen or a printout.'],
            words: 'klātiene klātienē nodarbība sākt vadīt qr rādīt projektors ekrāns laiks klasē izsniegt uzdevumu īsais kods prezentācija', wordsEn: 'in person session start run qr show projector screen time classroom hand out task short code presentation',
            steps: [
                s('c:qr', '[name=grpMode][value=person]', 'click', 'Izvēlies «Klātienē».', 'Choose “In person”.', 'Ja kartīte grupai jau ir iedota, šī izvēle vairs nav vajadzīga.', 'If the group already has the card, this choice is not needed.', DONE),
                s('c:qr', '[data-grp-give-run] || [data-grp-give-new]', 'click', 'Izvēlies grupu un nospied «Dot šai grupai».', 'Choose the group and press “Give to this group”.', 'Ja aktivitātes vēl nav, poga aizved to izveidot.', 'If there is no activity yet, the button takes you to create one.', DONE),
                s('c:qr', '[data-route-time-form] button[type=submit]', 'form', 'Ieraksti laiku un nospied «Apstiprināt laiku».', 'Enter the time and press “Confirm time”.', 'Sagatavošanās laikā dalībnieki noskenē QR un ieraksta vārdu. Tad visi sāk reizē.', 'During the preparation time participants scan the QR and enter their name. Then all start together.', DONE),
                s('c:qr', '[data-a=grpStart]', 'click', 'Nospied «Sākt».', 'Press “Start”.', 'Laiks sākas, un QR parādās uzreiz.', 'The time starts and the QR appears at once.', DONE),
                s('c:qr', '[data-a=grpPresent]', 'see', '«Prezentācija» atver lielu QR jaunā logā.', '“Presentation” opens a large QR in a new window.', 'Pārvelc to uz projektoru. Pareizās atbildes tur neredz.', 'Move it to the projector. It never shows the correct answers.'),
                s('c:qr', '[data-a=shortGive]', 'see', 'Kas nevar noskenēt, tam dod īso kodu.', 'Give a short code to anyone who cannot scan.', 'To ieraksta RouteWrite sākumlapā. Vajadzīgs internets.', 'It is typed on the RouteWrite start page. Internet is needed.'),
                s('c:qr', '[data-a=ask][data-v^=grpEnd]', 'see', 'Nodarbības beigās spied «Beigt nodarbību».', 'At the end press “End session”.', 'Darbus var saņemt arī pēc tam.', 'Works can still be received afterwards.')
            ] },
        { id: 'run-remote', block: 'run', title: ['Dod uzdevumu attālināti', 'Give a task remotely'],
            goal: ['Dalībnieki saņems saiti ziņā, un darbi atnāks paši.', 'Participants get a link in a message and the works arrive by themselves.'],
            words: 'attālināti attālināta mājas mājasdarbs saite ziņa e-klase mykoob whatsapp e-pasts nosūtīt no mājām tiešsaistē individuāla', wordsEn: 'remote remotely home homework link message email whatsapp send online individual distance',
            steps: [
                s('m:activities', '#activity [name=name]', 'fill', 'Ieraksti aktivitātes nosaukumu.', 'Enter the activity name.', 'Attālinātam darbam vajag savu aktivitāti.', 'Remote work needs its own activity.'),
                s('m:activities', '#activity [name=remote][value="1"]', 'click', 'Izvēlies «Attālināti».', 'Choose “Remotely”.', 'Parādās saites termiņš, saites veids un rezultātu rādīšana.', 'The link expiry, link type and result options appear.'),
                s('m:activities', '#activity [name=access]', 'fill', 'Izvēlies kopīgu vai individuālas saites.', 'Choose one shared link or individual links.', 'Individuālu saiti var izmantot vienu reizi, tāpēc zini, kurš strādāja.', 'An individual link works once, so you know who did the work.'),
                s('m:activities', '#activity [name=confirmPlan]', 'click', 'Pārskati un apstiprini iestatījumus.', 'Review and confirm the settings.', 'Bez šī poga «Saglabāt» nav aktīva.', 'The “Save” button stays inactive without it.'),
                s('m:activities', '#activity button[type=submit]', 'form', 'Nospied «Saglabāt».', 'Press “Save”.', 'Atveras aktivitātes lapa.', 'The activity page opens.'),
                s('m:activity', '#assign button[type=submit]', 'form', 'Pievieno grupu.', 'Add a group.', 'Ieraksti nosaukumu un spied pogu.', 'Enter a name and press the button.', DONE),
                s('m:activity', '#give-card button || #give-card a.button', 'click', 'Dod grupai kartīti.', 'Give the group a card.', 'Izvēlies gatavu vai izveido jaunu.', 'Choose a ready one or create a new one.', DONE),
                s('m:activity', '.chosen-card a.button', 'click', 'Atver uzdevuma lapu.', 'Open the task page.', 'Tur iestata laiku un sāk uzdevumu.', 'There you set the time and start the task.', DONE),
                s('c:qr', '[data-route-time-form] button[type=submit]', 'form', 'Ieraksti laiku un nospied «Apstiprināt laiku».', 'Enter the time and press “Confirm time”.', 'Tikai pēc tam var spiest «Sākt».', 'Only then can you press “Start”.', DONE),
                s('c:qr', '[data-a=grpStart]', 'click', 'Nospied «Sākt».', 'Press “Start”.', 'Laiks katram sākas, kad viņš atver darbu.', 'The time starts for each participant when they open the work.', DONE),
                s('c:qr', '[data-remote-copy] || #remote-give', 'see', 'Nospied «Kopēt ziņu» un nosūti to grupai.', 'Press “Copy message” and send it to the group.', 'Ziņā ir saite, termiņš un noteikumi. Darbi atnāk paši, kad RouteMaster ir atvērts.', 'The message has the link, expiry and rules. Works arrive by themselves while RouteMaster is open.')
            ] },
        { id: 'incident', block: 'run', need: 'card', title: ['Dalībnieka darbs ir apturēts', 'A participant’s work has stopped'],
            goal: ['Izvērtēsi iemeslu un ļausi turpināt vai nē.', 'You will judge the reason and allow the work to continue or not.'],
            words: 'apturēts bloķēts incidents pārkāpums atbloķēt atļaut turpināt izgāja no lapas signāls pīkst labot iesniegumu atļauja', wordsEn: 'stopped blocked incident violation unlock allow continue left page alarm beep correct permission',
            steps: [
                s('c:transfer', '[data-a=scan]', 'click', 'Noskenē incidenta QR no dalībnieka ekrāna.', 'Scan the incident QR from the participant’s screen.', 'Tajā ir redzams iemesls un žurnāls. Attālināti incidents atnāk pats.', 'It holds the reason and the log. For remote work the incident arrives by itself.'),
                s('c:incidents', '#main h1', 'see', 'Šeit izlasi, kas noticis.', 'Read here what happened.', 'Piemēram, iziešana no lapas, kopēšana vai cita dalībnieka QR.', 'For example leaving the page, copying or someone else’s QR.'),
                s('c:incidents', '[data-a=issueCode] || #main', 'see', 'Ja atļauj, spied «Atļaut turpināt» un parādi QR.', 'To allow it, press “Allow to continue” and show the QR.', 'Atbildes saglabājas, un bloķējuma laiks tiek pieskaitīts. Katram incidentam vajag savu QR.', 'The answers are kept and the blocked time is added. Every incident needs its own QR.'),
                s('c:permissions', '#main h1', 'see', 'Lūgumus labot darbu atradīsi sadaļā «Atļaujas».', 'Requests to correct a work are under “Permissions”.', 'Pēc atļaujas dalībniekam ir 3 minūtes labošanai.', 'After permission the participant has 3 minutes to correct it.')
            ] },
        { id: 'colleague', block: 'run', need: 'card', title: ['Nodod kartīti vai nodarbību kolēģim', 'Give a card or session to a colleague'],
            goal: ['Kolēģis varēs lietot tavu kartīti vai pārņemt nodarbību.', 'A colleague can use your card or take over the session.'],
            words: 'kolēģis dalīties koplietot nodot pārņemt cits vadītājs nosūtīt kartīti parole', wordsEn: 'colleague share give take over other instructor send card password',
            steps: [
                s('c:settings', '[data-a=shareCard]', 'click', 'Nospied «Koplietot kartīti ar vērtējumu».', 'Press “Share card with grading”.', 'Atveras pārsūtīšana.', 'The transfer page opens.'),
                s('c:move', '[name=shareMode]', 'see', 'Izvēlies «Tikai kartīti» vai «Kopīgu nodarbību».', 'Choose “Card only” or “Shared session”.', 'Kopīgā nodarbībā abi var saņemt tās pašas grupas darbus. Katrā ierīcē rezultāti glabājas atsevišķi.', 'In a shared session both can receive the same group’s works. Results are kept separately on each device.'),
                s('c:move', '[data-a=shareMake]', 'see', 'Ieraksti paroli un spied «Izveidot».', 'Enter a password and press “Create”.', 'Saiti vai failu sūti atsevišķi no paroles: failā ir pareizās atbildes.', 'Send the link or file separately from the password: it holds the correct answers.')
            ] },

        { id: 'receive', block: 'results', title: ['Saņem darbus', 'Receive the works'],
            goal: ['Dalībnieku darbi būs saņemti un novērtēti.', 'Participants’ works will be received and graded.'],
            words: 'saņemt darbus skenēt iesniegums kamera savākt nolasīt kods kvīts attēls', wordsEn: 'receive works scan submission camera collect read code receipt picture',
            steps: [
                s('m:inbox', '#scan-start', 'click', 'Nospied «Sākt skenēšanu» un atļauj kameru.', 'Press “Start scanning” and allow the camera.', 'Dalībnieki pēc kārtas parāda iesnieguma QR. Katrs darbs uzreiz parādās sarakstā.', 'Participants show their submission QR one by one. Each work appears in the list at once.'),
                s('m:inbox', '#intake [name=code]', 'see', 'Bez kameras ieraksti īso kodu vai ielīmē saiti.', 'Without a camera type the short code or paste the link.', 'Var arī izvēlēties attēlu ar QR.', 'You can also choose a picture of the QR.'),
                s('m:results', '#main h1', 'see', 'Saņemtie darbi ir sadaļā «Rezultāti».', 'Received works are under “Results”.', 'Attālinātie darbi tur nonāk paši.', 'Remote works get there by themselves.')
            ],
            notes: [['Iesnieguma QR dalībniekam ir pieejams 10 minūtes, tāpēc klātienē saņem darbus uzreiz.', 'The participant’s submission QR is available for 10 minutes, so receive the works right away in person.']] },
        { id: 'review', block: 'results', need: 'works', title: ['Pārskati un apstiprini rezultātus', 'Review and approve the results'],
            goal: ['Zināsi, kur dalībnieki kļūdījās, un vērtējumi būs apstiprināti.', 'You will know where participants made mistakes, and the grades will be approved.'],
            words: 'rezultāti pārskatīt vērtējums apstiprināt kļūdas salīdzināt atbildes atzīmes gala', wordsEn: 'results review grade approve mistakes compare answers marks final',
            steps: [
                s('m:results', '[data-res=group]', 'see', 'Ar filtriem atrodi grupu vai uzdevumu.', 'Use the filters to find a group or task.', 'Var meklēt arī pēc vārda un kārtot pēc rezultāta.', 'You can also search by name and sort by result.'),
                s('m:results', '[data-res-open]', 'click', 'Nospied «Posmi».', 'Press “Legs”.', 'Redzi, kurā posmā kļūda un cik liela.', 'See which leg has a mistake and how big it is.'),
                s('m:results', '.res-open-work', 'see', '«Atvērt» parāda visu darbu RouteCheck.', '“Open” shows the whole work in RouteCheck.', 'Pieskaroties šūnai, salīdzini atbildi ar pareizo.', 'Tap a cell to compare the answer with the correct one.'),
                s('m:results', '[data-approve]', 'click', 'Nospied «Apstiprināt».', 'Press “Approve”.', 'Vērtējums kļūst par gala vērtējumu. Vairākus var atzīmēt un apstiprināt kopā.', 'It becomes the final grade. You can select several and approve them together.', DONE)
            ],
            notes: [['Ja apstiprināšana nav vajadzīga, aktivitātes iestatījumos izslēdz «Gala vērtējumu apstiprina vadītājs».', 'If you do not need approval, turn off “Instructor approves final grade” in the activity settings.']] },
        { id: 'feedback', block: 'results', need: 'works', title: ['Parādi dalībniekam viņa rezultātu', 'Show a participant their result'],
            goal: ['Dalībnieks redzēs savu vērtējumu un kļūdas, bet ne pareizās atbildes.', 'The participant sees their grade and mistakes, but not the correct answers.'],
            words: 'rezultātu dalībniekam atgriezeniskā saite kopsavilkums atdot vērtējumu projektors prezentācija visiem kļūdas', wordsEn: 'show result participant feedback summary return grade students projector presentation',
            steps: [
                s('k:review', '[data-a=fbPreview]', 'see', 'Vispirms apskati, ko dalībnieks redzēs.', 'First see what the participant will see.', 'Procents, līmenis un posmi, kuros kļūdījās. Pareizo atbilžu tur nav.', 'Percent, level and the legs with mistakes. No correct answers.'),
                s('k:review', '[data-a=fbShow]:not([data-v=all])', 'click', 'Nospied «Rādīt rezultātu izglītojamajam».', 'Press “Show result to the participant”.', 'Dalībnieks noskenē QR tajā pašā pārlūkā, kurā pildīja darbu.', 'The participant scans the QR in the same browser they worked in.')
            ],
            notes: [['Visiem pēc kārtas: «Rādīt rezultātus prezentācijā». Attālinātā aktivitātē kopsavilkumu var izsniegt automātiski.', 'For everyone in turn: “Show results in a presentation”. A remote activity can give the summary automatically.'],
                ['Kopsavilkums ir pieejams 10 minūtes no pirmās atvēršanas.', 'The summary is available for 10 minutes after it is first opened.']] },
        { id: 'export', block: 'results', need: 'works', title: ['Lejupielādē rezultātus Excel tabulai', 'Download the results for Excel'],
            goal: ['Būs CSV fails, ko atver Excel, vai izdruka.', 'You will have a CSV file for Excel or a printout.'],
            words: 'excel csv tabula lejupielādēt eksportēt atskaite izdrukāt rezultātus saraksts atzīmes vērtējumi', wordsEn: 'excel csv table download export report print results list',
            steps: [
                s('m:results', '[data-res=activity]', 'see', 'Atlasi vajadzīgos darbus.', 'Filter the works you need.', 'Failā nonāk tikai tas, kas redzams sarakstā.', 'Only what the list shows goes into the file.'),
                s('m:results', '#res-csv-all', 'click', 'Nospied «CSV visiem rādītajiem».', 'Press “CSV for all shown”.', 'Failu atver Excel. Tajā ir vārdi un vērtējumi, tāpēc glabā to droši.', 'Excel opens the file. It holds names and grades, so keep it safe.'),
                s('k:review', '[data-a=csv][data-v=detail]', 'see', 'Sīkākai analīzei RouteCheck ir «CSV pa laukiem».', 'For detail RouteCheck has “CSV by field”.', 'Katra atbilde ir atsevišķā rindā.', 'Each answer is on its own row.')
            ] },
        { id: 'retake', block: 'results', need: 'works', title: ['Dod darbu pārkārtot', 'Give a retake'],
            goal: ['Dalībnieks varēs labot darbu, un redzēsi abus mēģinājumus.', 'The participant can do it again and you will see both attempts.'],
            words: 'pārkārtot vēlreiz atkārtoti otrs mēģinājums uzlabot labot vērtējumu', wordsEn: 'retake again repeat second attempt improve grade',
            steps: [
                s('k:review', '[data-a=retakeSetup]', 'click', 'Nospied «Pārkārtot darbu».', 'Press “Retake”.', 'Atveras iestatījumi: kuri posmi jāpārkārto un cik laika dot.', 'The settings open: which legs to repeat and how much time to give.'),
                s('c:retake', '#main', 'see', 'Izvēlies posmus un izveido pārkārtojumu.', 'Choose the legs and create the retake.', 'Rezultātos pie vārda parādās saite uz pārkārtojumu un salīdzinājums.', 'In the results the name gets a link to the retake and a comparison.')
            ] },

        { id: 'drive', block: 'data', title: ['Strādā datorā un telefonā', 'Work on a computer and a phone'],
            goal: ['Abās ierīcēs būs tās pašas kartītes un rezultāti.', 'Both devices will have the same cards and results.'],
            words: 'google drive sinhronizācija sinhronizēt vairākas ierīces divas telefons dators cits konts mākonis pārnest', wordsEn: 'google drive sync several devices two phone computer account cloud move',
            steps: [
                s('m:settings', '#drive-connect || [data-drive-status]', 'see', 'Nospied «Pieslēgt Google Drive».', 'Press “Connect Google Drive”.', 'Izveido sinhronizācijas paroli. Ar to dati tiek šifrēti, un bez tās tos nevar atvērt.', 'Create a sync password. It encrypts your data, and nothing opens without it.'),
                s('m:settings', '[data-drive-status] || #drive-connect || #main h1', 'see', 'Sagaidi «Sinhronizēts».', 'Wait for “Synced”.', 'Otrā ierīcē pieslēdz to pašu kontu ar to pašu paroli. Pirms skenēšanas pārbaudi, vai uzdevums ir sarakstā.', 'On the other device use the same account and password. Before scanning check that the task is listed.')
            ],
            notes: [['Karšu attēli netiek sinhronizēti, jo tie ir lieli. Karti ar attēlu pārnes failā no RouteMap Studio.', 'Map images are not synced because they are large. Carry a map with an image as a file from RouteMap Studio.']] },
        { id: 'backup', block: 'data', title: ['Saglabā rezerves kopiju', 'Save a backup'],
            goal: ['Būs šifrēts fails, no kura visu var atjaunot.', 'You will have an encrypted file to restore everything from.'],
            words: 'rezerves kopija saglabāt atjaunot fails jauns dators pazaudēt dati parole dzēst izdzēst visus notīrīt kopīgs dators', wordsEn: 'backup save restore file new computer lost data password delete clear',
            steps: [
                s('m:data', '#archive [name=password]', 'fill', 'Ieraksti kopijas paroli, vismaz 12 rakstzīmes.', 'Enter a backup password of at least 12 characters.', 'Paroli atjaunot nevar, tāpēc glabā to atsevišķi no faila.', 'The password cannot be recovered, so keep it apart from the file.'),
                s('m:data', '#archive button[type=submit]', 'click', 'Nospied «Lejupielādēt pilno kopiju».', 'Press “Download full backup”.', 'Failā ir visu moduļu dati: kartītes, kartes, distances, treniņu darbi, atslēgas un rezultāti.', 'The file holds the data of all modules: cards, maps, courses, training work, keys and results.'),
                s('m:data', '[name=archiveFile]', 'see', 'Atjauno šeit, tukšā darba vidē.', 'Restore here, in an empty workspace.', 'Tā datus pārnes uz jaunu datoru.', 'This is how you move to a new computer.')
            ],
            notes: [['Kopīgā datorā pēc darba šajā lapā spied «Notīrīt visus datus».', 'On a shared computer press “Clear all data” on this page when you finish.'], ['Paša ielādēto karšu attēlu un PDF kopijā nav. Glabā failu un pēc atjaunošanas pievieno to kartei no jauna. Lapa «Dati un kopija» parāda visu sarakstu.', 'Map images and PDFs you loaded are not in the backup. Keep the file and add it to the map again after restoring. The page “Data and backup” shows the whole list.']] },
        { id: 'settings', block: 'data', title: ['Iestati profilu, valodu un paziņojumus', 'Set your profile, language and notifications'],
            goal: ['Rīks būs pielāgots tev.', 'The tool will suit you.'],
            words: 'iestatījumi valoda angļu latviešu izskats tumšs gaišs stils krāsa profils vārds paziņojumi e-pasts skaņa', wordsEn: 'settings language english latvian appearance dark light style colour profile name notifications email sound',
            steps: [
                s('m:settings', '#master-profile [name=name]', 'fill', 'Ieraksti savu vārdu un uzvārdu.', 'Enter your name.', 'Pēc tā rīks pārbauda, vai dalībnieks izvēlējies pareizo vadītāju.', 'The tool uses it to check that the participant chose the right instructor.'),
                s('m:settings', '#desktop-on || #desktop-state', 'see', 'Ieslēdz paziņojumus datorā.', 'Turn on computer notifications.', 'Tad par jaunu darbu vai incidentu uzzini arī tad, kad strādā citā logā.', 'You then hear about a new work or incident even while using another window.'),
                s('m:settings', '#language-pref', 'see', 'Šeit maini valodu un izskatu.', 'Change the language and appearance here.', 'Izvēle attiecas uz visiem Route rīkiem šajā pārlūkā.', 'It applies to all Route tools in this browser.')
            ] },

        { id: 'lab-assign', block: 'lesson', tool: 'RouteLab', title: ['Uzdod topogrāfijas treniņu', 'Assign a topography training'],
            goal: ['Dalībniekiem būs saite ar treniņu, un tu redzēsi viņu rezultātus.', 'The participants will have a link to the training and you will see their results.'],
            words: 'treniņš treniņu trenēties vingrinājums vingrinājumi ģenerēt topogrāfija topogrāfijas pašpārbaude pielaide pielaides', wordsEn: 'training practice practise exercise exercises generate topography tolerance',
            steps: [
                s('b:new', '#lead-profile', 'fill', 'Izvēlies profilu.', 'Choose a profile.', 'Profils aizpilda visus noteikumus. Pēc tam katru vari mainīt un saglabāt kā savu profilu.', 'A profile fills in all the rules. You can change each one and save it as your own profile.', DONE),
                s('b:new', '[name=title]', 'fill', 'Ieraksti nosaukumu.', 'Write a title.', 'To redz dalībnieks. Blakus vari izvēlēties aktivitāti, grupu un termiņu.', 'The participant sees it. Next to it you can choose the activity, group and deadline.'),
                s('b:new', '[name=count]', 'fill', 'Ieraksti uzdevumu skaitu.', 'Write the number of tasks.', 'Zem tā ir grūtība, režģis un kartes mērogi. Blakus izvēlies tēmas.', 'Below are the difficulty, grid and map scales. Choose the topics next to it.'),
                s('b:new', '[name=areaMap]', 'see', 'Vari izvēlēties savu karti no RouteMap Studio.', 'You can choose your own map from RouteMap Studio.', 'Uzdevumi ar instrumentiem tad būs ietvarā, ko kartē novieto ar klikšķi. Studio karte nemainās, un darbu nodod kā datni.', 'The tasks with instruments are then inside a frame that you place with a click. The Studio map does not change and the work is handed over as a file.'),
                s('b:new', '.lab-exact summary', 'see', 'Pielaidi vari noteikt katram uzdevumu veidam.', 'You can set the tolerance for each kind of task.', 'Tukšs lauks atstāj noklusējumu. Milimetrus kartē pārrēķina pēc mēroga.', 'An empty field keeps the default. Millimetres on the map are converted by the scale.'),
                s('b:new', '[data-issue]', 'click', 'Nospied «Sagatavot darbu».', 'Press “Prepare the work”.', 'Noteikumi tiek saglabāti kopā ar darbu un vairs nemainās.', 'The rules are saved with the work and do not change any more.'),
                s('b:task', '[data-copy]', 'see', 'Nodod dalībniekiem saiti vai QR kodu.', 'Give the participants the link or the QR code.', 'Konta dalībniekam nevajag. Pēc darba viņš tev nodod QR kodu, tekstu vai datni.', 'The participant needs no account. After the work they hand you a QR code, a text or a file.', DONE)
            ] },
        { id: 'lab-receive', block: 'lesson', tool: 'RouteLab', title: ['Saņem un salīdzini treniņu rezultātus', 'Receive and compare training results'],
            goal: ['Redzēsi katra dalībnieka kļūdas un to, kuras tēmas grupai jāatkārto.', 'You will see each participant’s mistakes and which topics the group has to repeat.'],
            words: 'saņemt treniņa rezultāts rezultāti salīdzināt tēmas kļūdas atkārtot formālā pārbaude routelab', wordsEn: 'receive training results compare topics mistakes repeat formal check routelab',
            steps: [
                s('b:receive', '#lead-result', 'fill', 'Ielīmē dalībnieka tekstu.', 'Paste the participant’s text.', 'Vairākus liec katru savā rindā. QR kodu ar kameru nolasa RouteMaster sadaļā «Iesniegumi».', 'Put each one on its own line. A QR code is read with the camera in RouteMaster under “Submissions”.'),
                s('b:receive', '[data-take]', 'see', 'Nospied «Saņemt».', 'Press “Receive”.', 'Tas pats rezultāts otrreiz neko nepievieno. Darbam jābūt izdotam šajā ierīcē.', 'The same result a second time adds nothing. The work must have been issued on this device.'),
                s('b:tasks', '[data-task]', 'click', 'Atver darbu sarakstā.', 'Open the work in the list.', 'Tur ir rezultātu tabula, tēmu salīdzinājums, CSV un atkārtots treniņš vājākajām tēmām.', 'There is a table of results, a comparison of topics, CSV and a repeat training for the weakest topics.'),
                s('b:task', '#lead-formal', 'see', 'Pāreju uz formālo pārbaudi atradīsi apakšā.', 'The step to the formal check is at the bottom.', 'Redzi, kurš treniņu apguvis, izveido kartīti RouteCards un ielīmē tās RouteWrite saiti. Treniņa punktus pārbaudē neieskaita.', 'See who has mastered the training, make a card in RouteCards and paste its RouteWrite link. Training points do not count in the check.', DONE)
            ] },
        { id: 'lab-access', block: 'lesson', tool: 'RouteLab', title: ['Izmēģini piekļuves kodu ar termiņu', 'Try an access code with a term'],
            goal: ['Būs kods, ko vari pagarināt vai atsaukt. Tas ir paraugs, nevis aizsardzība.', 'You will have a code that you can extend or revoke. It is a prototype, not protection.'],
            words: 'piekļuve piekļuves kods termiņš pagarināt atsaukt dienas routelab', wordsEn: 'access code term extend revoke days routelab',
            steps: [
                s('b:access', '[name=days]', 'fill', 'Ieraksti dienu skaitu.', 'Write the number of days.', 'Termiņš sākas no pirmās atvēršanas vai uzreiz, kā izvēlies blakus.', 'The term starts from the first opening or right away, as you choose next to it.'),
                s('b:access', '[data-grant-new]', 'click', 'Nospied «Izveidot kodu».', 'Press “Make a code”.', 'Termiņu pašlaik pārbauda tikai ierīce. Īstai lietošanai vajag serveri.', 'Only the device checks the term now. Real use needs a server.', DONE)
            ] },

        { id: 'tools-compass', block: 'lesson', tool: 'RouteTools', title: ['Atver kompasu, pagriez un nofiksē', 'Open the compass, turn it and lock it'],
            goal: ['Kompass būs uz kartes, pagriezts vajadzīgajā virzienā un nofiksēts.', 'The compass will be on the map, turned as needed and locked.'],
            words: 'kompass kompasu instruments instrumenti lineāls transportieris bloķēt nofiksēt griezt azimuts izmērīt leņķi', wordsEn: 'compass instrument instruments ruler protractor lock turn rotate azimuth measure angle',
            steps: [
                s('t:', '#rtool-rail [data-tool=compass]', 'click', 'Nospied «Kompass».', 'Press “Compass”.', 'Tāpat atver koordinātu noteicēju, lineālu un transportieri. Vienlaikus var būt atvērti vairāki.', 'The coordinate reader, ruler and protractor open the same way. Several can be open at once.'),
                s('t:', '#rtool-canvas', 'see', 'Pārvelc kompasu un pagriez pamatni un skalu.', 'Drag the compass and turn the baseplate and the scale.', 'Sarkanie rokturi stūros griež visu kompasu, dzeltenais tikai skalu. Uz tastatūras tos griež bultiņas, ar Shift smalkāk. Telefonā griež arī ar diviem pirkstiem.', 'The red corner handles turn the whole compass, the yellow one only the dial. Arrow keys turn them too, finer with Shift. On a phone you can also use two fingers.'),
                s('t:', '[data-rtool-lock=compass]', 'click', 'Nospied «Bloķēt».', 'Press “Lock”.', 'Vari nofiksēt pamatni, skalu, vietu vai izmēru, lai tos nejauši neizkustinātu.', 'You can lock the baseplate, scale, place or size so that nothing moves by accident.'),
                s('t:', '[data-reading]', 'see', '«Nolasījums» parāda azimutu ciparos.', '“Reading” shows the azimuth in numbers.', 'Rādot kompasu grupai, to vari paslēpt, lai dalībnieki nolasa paši. RouteWrite uzdevumā šādas pogas nav.', 'Hide it when you show the compass to a group, so that they read it themselves. A RouteWrite task has no such button.'),
                s('t:', '[data-look=compass]', 'click', 'Nospied «Izskats».', 'Press “Look”.', 'Tur ir izmērs, caurspīdīgums, krāsas, skalas veids, grādi vai milēmas un adatas griešanās. Izvēle paliek šajā ierīcē. Tāds pats logs ir katram instrumentam.', 'It has the size, transparency, colours, dial, degrees or mils and the turning needle. The choice stays on this device. Every instrument has the same window.', DONE)
            ] },
        { id: 'tools-coordinates', block: 'lesson', tool: 'RouteTools', title: ['Nosaki koordinātas ar koordinātu noteicēju', 'Find coordinates with the coordinate reader'],
            goal: ['Varēsi parādīt abas precīzās metodes uz jebkuras kartes ar režģi.', 'You can show both precise methods on any map with a grid.'],
            words: 'koordinātas koordinātu noteicējs nolasīt noteikt metode režģis kvadrāts lks mgrs parādīt kā', wordsEn: 'coordinates coordinate scale reader read find method grid square lks mgrs show how',
            steps: [
                s('t:', '#rtool-rail [data-tool=coordinateScale]', 'click', 'Nospied «Koordinātu noteicējs».', 'Press “Coordinate reader”.', 'Tas atveras uz demonstrācijas lapas 1:25 000.', 'It opens on the 1:25 000 demonstration sheet.'),
                s('t:', '#rtool-grid', 'fill', 'Izvēlies režģi.', 'Choose the grid.', 'LKS-92, MGRS vai simulēts mācību režģis nelielai teritorijai.', 'LKS-92, MGRS or a simulated training grid for a small area.', DONE),
                s('t:', '.vce-north-button || #rtool-canvas', 'see', 'Kartes malā izvēlies, kuri ziemeļi ir augšā.', 'At the edge of the map, choose which north is at the top.', 'Režģa ziemeļi: režģis stāv taisni, kā drukātā kartē. Ģeogrāfiskie ziemeļi: režģis ir slīps par meridiānu konverģenci, un noteicējs pagriežas tam līdzi. Izvēle der visos moduļos.', 'Grid north: the grid is straight, as on a printed map. Geographic north: the grid is slanted by the grid convergence, and the reader turns with it. The choice holds in every module.', DONE),
                s('t:', '#rtool-scale', 'see', 'Izvēlies kartes mērogu.', 'Choose the map scale.', 'Noteicējs, lineāls un režģa solis tam pielāgojas paši. Lai parādītu citu noteicēju, izvēlies to pie «Noteicējs»; ja tas kartei neder, par to brīdina.', 'The reader, ruler and grid step follow it. To show another reader, choose it at “Reader”; you are warned if it does not suit the map.', DONE),
                s('t:', '[data-methods=coordinateScale]', 'click', 'Nospied «Metode».', 'Press “Method”.', 'Redzi abas metodes soli pa solim. Izvēlētā pati nofiksē instrumentu pareizā leņķī.', 'You see both methods step by step. The chosen one locks the instrument at the right angle.'),
                s('t:', 'dialog[open]', 'see', 'Izvēlies metodi vai aizver logu.', 'Choose a method or close the window.', 'Tad pievelc instrumentu punktam un nolasi vispirms uz austrumiem, tad uz ziemeļiem.', 'Then drag the instrument to the point and read easting first, then northing.', DONE)
            ] },
        { id: 'tools-calc', block: 'lesson', tool: 'RouteTools', title: ['Aprēķini mērogu, pārsoļus, laiku un leņķus', 'Calculate scale, paces, time and angles'],
            goal: ['Būs aprēķins ar formulu, ko vari parādīt grupai.', 'You will have a calculation with its formula to show the group.'],
            words: 'kalkulators kalkulatori aprēķināt rēķināt pārsoļi soļi mērogs attālums dabā laiks ātrums mil grādi deklinācija konverģence pārrēķināt', wordsEn: 'calculator calculate paces steps scale ground distance time speed mils degrees declination convergence convert',
            steps: [
                s('t:', 'body:has(#rtool-side[hidden]) #rtool-rail [data-tool=calculators]', 'click', 'Nospied «Kalkulatori».', 'Press “Calculators”.', 'Panelis atveras blakus kartei. Vēlreiz nospiežot, tas aizveras. Tie paši kalkulatori ir arī RouteDemo.', 'The panel opens next to the map and closes when pressed again. RouteDemo has the same calculators.', DONE),
                s('t:', '#rcalc-choice', 'fill', 'Izvēlies, kas jāaprēķina.', 'Choose what to calculate.', 'Attālumi un mērogs, pārsoļi, laiks, leņķa vienības, pretējais virziens, direkcijas leņķis, azimuts un koordinātas.', 'Distances and scale, paces, time, angle units, back bearing, grid bearing, azimuth and coordinates.'),
                s('t:', '#rtool-side .rcalc-result || #rtool-side output || #rtool-side', 'see', 'Ieraksti skaitļus. Rezultāts parādās uzreiz.', 'Enter the numbers. The result appears at once.', 'Zem tā ir formula ar taviem skaitļiem.', 'Below it is the formula with your numbers.')
            ] },
        { id: 'demo-board', block: 'lesson', tool: 'RouteDemo', title: ['Iekārto tāfeli vai projektoru', 'Set up a board or projector'],
            goal: ['Pogas būs labi redzamas no attāluma, un rīkjosla netraucēs kartei.', 'The buttons can be seen from a distance and the toolbar is out of the way.'],
            words: 'tāfele tāfeli projektors interaktīvā ekrāns lielas pogas pilnekrāns rīkjosla teorija stāstīt demonstrēt klasē', wordsEn: 'board whiteboard projector interactive screen large buttons full screen toolbar theory demonstrate classroom',
            steps: [
                s('d:', '.rdemo-size', 'see', 'Ar «+» un «−» iestati pogu izmēru.', 'Set the button size with “+” and “−”.', 'Tāfelei parasti der 150 %. Izvēle paliek šajā ierīcē.', '150 % usually suits a board. The choice stays on this device.'),
                s('d:', 'board>#dock-drag-handle', 'see', 'Pārvelc rīkjoslu, kur ērti.', 'Drag the toolbar where it suits you.', 'Velkot redzi, kur tā nolaidīsies. Vietu izvēlas arī ar bultiņām ekrāna malās. Tur var ieslēgt arī automātisku paslēpšanu.', 'While dragging you see where it will land. The arrows at the screen edges choose the place too, and can turn on auto-hide.'),
                s('d:', 'board>#btn-dim-toggle', 'see', '«Tumšot» padara karti tumšāku.', '“Dim” makes the map darker.', 'Tad instrumenti ir labāk redzami. Drukā tas neparādās.', 'The instruments are then easier to see. It does not show in print.'),
                s('d:', 'board>#toggleFullscreen', 'see', 'Ar «Pilnekr.» tāfele aizņem visu ekrānu.', '“Full scr.” gives the board the whole screen.', 'Ar Esc atgriezies. Pēc lapas pārlādes karte, skats un instrumenti ir tādi, kā atstāji.', 'Esc brings you back. After a reload the map, view and instruments are as you left them.')
            ] },
        { id: 'demo-map', block: 'lesson', tool: 'RouteDemo', title: ['Atver karti tāfelē', 'Open a map on the board'],
            goal: ['Tāfelē būs tava karte ar koordinātām, režģi un, ja vajag, punktiem.', 'Your map will be on the board with coordinates, a grid and points if needed.'],
            words: 'karte karti tāfelē atvērt studio saglabāta pdf attēls tiešsaistes slāņi parādīt projektorā', wordsEn: 'map board open studio saved pdf image online layers show projector',
            steps: [
                s('d:', '#rdemo-maps', 'click', 'Nospied «Kartes».', 'Press “Maps”.', 'Te ir tavas RouteMap Studio kartes un to publicētās versijas.', 'Your RouteMap Studio maps and their published versions are here.'),
                s('d:', 'dialog[open] .rdemo-maps', 'see', 'Izvēlies «Ar punktiem» vai «Tikai karti».', 'Choose “With points” or “Map only”.', 'Tāfele atver kartes kopiju, tāpēc karte RouteMap Studio nemainās.', 'The board opens a copy, so the map in RouteMap Studio does not change.', DONE),
                s('d:', 'dialog[open] .rdemo-quick', 'see', 'Var atvērt arī demonstrācijas lapu vai savu failu.', 'You can also open the demonstration sheet or your own file.', 'Attēls vai PDF paliek šajā ierīcē. Lai tam būtu koordinātas, kalibrē to RouteMap Studio vai tāfeles panelī «Lokālā karte». Tad aizver logu.', 'The image or PDF stays on this device. To give it coordinates, calibrate it in RouteMap Studio or in the board’s “Local map” panel. Then close the window.', DONE),
                s('d:', 'board>#toggleOnlineMap', 'see', '«Tiešsaiste» ieslēdz karti no interneta.', '“Online” turns on an internet map.', 'Kartes veidu un takas izvēlas «Slāņos», vietu atrod ar lupu. Bez interneta strādā demonstrācijas lapa, tavi faili un visi instrumenti.', 'Choose the map type and trails in “Layers”, find a place with the magnifier. Without internet the demonstration sheet, your files and all instruments still work.')
            ] },
        { id: 'demo-tools', block: 'lesson', tool: 'RouteDemo', title: ['Rādi instrumentus un maršrutu tāfelē', 'Show instruments and a route on the board'],
            goal: ['Grupa redzēs, kā mēra leņķi un attālumu un kā veidojas maršruts.', 'The group will see how to measure an angle and distance and how a route is built.'],
            words: 'tāfele kompass protraktors lineāls rādīt kontrolpunkti posmi režģis drukāt koplietot qr zīmēt', wordsEn: 'board compass protractor ruler show control points legs grid print share qr draw',
            steps: [
                s('d:', 'board>#tools-picker [data-tool=compass]', 'click', 'Nospied «Kompass».', 'Press “Compass”.', 'Joslā parādās kompasa pogas. Ja instruments jau ir atvērts, citu izvēlas pie tā nosaukuma.', 'The bar shows the compass buttons. If an instrument is open already, choose another by its name.', DONE),
                s('d:', 'board>#lockRotationMode', 'see', 'Pagriez kompasu un nospied «Bloķēt».', 'Turn the compass and press “Lock”.', 'Peles rullītis maina izmēru, Shift + rullītis griež pamatni, Ctrl + rullītis skalu. Uz skārienekrāna lieto divus pirkstus. Divi klikšķi uz «Bloķēt» nofiksē visu.', 'The wheel changes the size, Shift + wheel turns the baseplate, Ctrl + wheel the scale. Use two fingers on a touch screen. Double-click “Lock” to lock everything.', DONE),
                s('d:', 'board>#fitCompass', 'see', '«Pēc kartes» pielāgo instrumentu kartes mērogam.', '“Fit to map” matches the instrument to the map scale.', 'Attālumu mēri ar lineālu. Pogā «Pielāgot» ir izskats, izmērs, kartes mērogs un bloķēšana.', 'Measure distance with the ruler. “Adjust” has the look, size, map scale and locking.', DONE),
                s('d:', 'board>#btn-points-toggle', 'click', 'Nospied «Kontrolp.».', 'Press “Points”.', 'Panelī liec punktus, izvēlies simbolus un krāsas. Zemāk ir posmu leņķi, attālumi, laika plāns un zonas.', 'Place points and choose symbols and colours in the panel. Below are the leg angles, distances, time plan and zones.'),
                s('d:', 'board>#btn-grid-toggle', 'see', '«Režģis» ieslēdz LKS-92, MGRS vai simulētu režģi.', '“Grid” turns on LKS-92, MGRS or a simulated grid.', 'Pie simulētā režģa tāfelē vienmēr ir zīme, ka koordinātas ir izdomātas.', 'With a simulated grid the board always shows a sign that the coordinates are made up.'),
                s('d:', 'board>#btn-print', 'see', '«Drukāt» izveido PDF precīzā mērogā.', '“Print” makes a PDF at an exact scale.', 'Var pievienot punktus un kompasu. Blakus «Koplietot» ir saite un QR uz to pašu tiešsaistes kartes vietu.', 'Points and the compass can be included. “Share” next to it gives a link and QR to the same place on the online map.')
            ] },
        { id: 'demo-topic', block: 'lesson', tool: 'RouteDemo', title: ['Parādi mācību tēmu un atgriezies pie kartes', 'Show a learning topic and return to the map'],
            goal: ['Teoriju un interaktīvo attēlu parādīsi tajā pašā tāfelē.', 'You will show the theory and the interactive picture on the same board.'],
            words: 'teorija mācību tēma materiāls materiāli azimuts mērogs apzīmējumi direkcijas leņķis koordinātas stundā izskaidrot slaidi', wordsEn: 'theory learning topic material materials azimuth scale symbols grid bearing coordinates lesson explain slides',
            steps: [
                s('d:', 'board>#btn-macibu-vide', 'click', 'Nospied «Mācību vide».', 'Press “Learning”.', 'Te ir sešas tēmas: topogrāfiskās kartes, apzīmējumi, mērogs, azimuts, direkcijas leņķis un koordinātas.', 'There are six topics: topographic maps, symbols, scale, azimuth, grid bearing and coordinates.'),
                s('d:', 'board>#macibu-vide-menu [data-topic=merogs-attalumi]', 'click', 'Izvēlies tēmu.', 'Choose a topic.', 'Katrā ir teorija, demonstrācija, piemēri, treniņš un pašpārbaude.', 'Each has theory, a demonstration, examples, practice and a self-test.', DONE),
                s('d:', 'board>#btn-macibu-vide', 'click', 'Vēlreiz nospied pogu ar tēmas nosaukumu.', 'Press the button with the topic name again.', 'Izvēlnē var pāriet uz citu tēmu.', 'The menu can also switch to another topic.'),
                s('d:', 'board>#macibu-menu-back', 'click', 'Nospied «Atgriezties pie kartes».', 'Press “Back to the map”.', 'Karte, punkti un instrumenti ir tādi, kā atstāji.', 'The map, points and instruments are as you left them.', DONE)
            ] },
        { id: 'learn-task', block: 'lesson', tool: 'RouteDemo', title: ['Ģenerē uzdevumu un parādi risinājumu', 'Generate a task and show the solution'],
            goal: ['Grupai būs jauns piemērs, un risinājumu parādīsi tad, kad vajag.', 'The group gets a new example, and you reveal the solution when you want.'],
            words: 'ģenerēt uzdevums piemērs piemēri demonstrēt risinājums atbilde pašpārbaude treniņš vingrinājums nejauši', wordsEn: 'generate task example examples demonstrate solution answer self-test practice exercise random',
            steps: [
                s('l:scale/examples', '.learn-prompt', 'see', 'Šeit ir jauns piemērs.', 'Here is a new example.', 'Skaitļi katru reizi ir citi. Tēmu maina kreisajā pusē, telefonā augšā.', 'The numbers differ every time. Change the topic on the left, or at the top on a phone.'),
                s('l:scale/examples', '[data-reveal]', 'click', 'Kad grupa ir atbildējusi, nospied «Parādīt atbildi».', 'When the group has answered, press “Show the answer”.', 'Risinājums parādās pa soļiem.', 'The solution appears step by step.'),
                s('l:scale/examples', '[data-next]', 'click', 'Nospied «Nākamais piemērs».', 'Press “Next example”.', 'Piemērus nekur nesaglabā, un tie nav dalībnieku rezultāti.', 'Examples are not saved anywhere and are not participant results.'),
                s('l:scale/examples', '[data-part=test]', 'see', '«Pašpārbaudē» ir 10 jautājumi.', '“Self-test” has 10 questions.', 'Labākais rezultāts paliek tikai šajā ierīcē. Vadītājam to nesūta.', 'The best result stays on this device only. It is not sent to the instructor.')
            ] },

        { id: 'no-camera', block: 'trouble', title: ['Kamera neieslēdzas', 'The camera does not start'], goal: ['Darbu varēsi saņemt arī bez kameras.', 'You can receive a work without a camera.'],
            words: 'kamera neieslēdzas nestrādā nevar noskenēt melns ekrāns atļauja qr nelasa', wordsEn: 'camera does not start not working cannot scan black permission',
            notes: [['Pārlūka adreses joslā atļauj kameru un spied «Sākt skenēšanu» vēlreiz. Ja kameru lieto cita programma, aizver to.', 'Allow the camera in the browser’s address bar and press “Start scanning” again. If another program uses the camera, close it.'],
                ['Bez kameras: sadaļā «Iesniegumi» ieraksti īso kodu, ielīmē saiti vai izvēlies attēlu ar QR.', 'Without a camera: under “Submissions” type the short code, paste the link or choose a picture of the QR.']],
            steps: [s('m:inbox', '#intake [name=code]', 'see', 'Ieraksti kodu vai ielīmē saiti šeit.', 'Type the code or paste the link here.', 'Der īsais kods, kvīts numurs vai saite.', 'A short code, receipt number or link will do.')] },
        { id: 'no-task', block: 'trouble', title: ['Darbu nevar atvērt: nav atslēgas vai uzdevuma', 'A work cannot be opened: no key or task'], goal: ['Darbs tiks atvērts pareizajā ierīcē.', 'The work will open on the right device.'],
            words: 'nav atslēgas nevar atšifrēt uzdevums nav sarakstā cita ierīce gaida apstrādi neatver', wordsEn: 'no key cannot decrypt task not listed other device waiting',
            notes: [['Darbu atver tikai ierīce, kurā uzdevums sākts, vai ierīce, kas ar to sinhronizēta.', 'Only the device that started the task, or one synced with it, can open the work.'],
                ['Pieslēdz to pašu Google Drive kontu vai ielādē rezerves kopiju. Noskenētais darbs gaida un tiks apstrādāts pēc tam.', 'Connect the same Google Drive account or load the backup. A scanned work waits and is processed afterwards.']] },
        { id: 'no-internet', block: 'trouble', title: ['Nodarbības vietā nav interneta', 'No internet at the session'], goal: ['Zināsi, kas darbojas bez interneta.', 'You will know what works without internet.'],
            words: 'nav interneta bez interneta bezsaistē tīkls pazuda slikts savienojums mežs', wordsEn: 'no internet offline without connection network lost forest',
            notes: [['Klātienē pēc uzdevuma atvēršanas kartīti var pildīt un iesniegt ar QR bez interneta. Darbu skenēšana un vērtēšana arī to neprasa.', 'In person, once the task is open, the card can be filled in and submitted by QR without internet. Scanning and grading do not need it either.'],
                ['Internetu vajag uzdevuma atvēršanai pirmo reizi, īsajiem kodiem, attālinātam darbam, tiešsaistes kartei un sinhronizācijai.', 'Internet is needed to open the task the first time, for short codes, remote work, the online map and sync.'],
                ['Karti sagatavo drukātu.', 'Bring the map on paper.']] },
        { id: 'go-course', block: 'course', tool: 'map', route: true, need: 'map', title: ['Orientēšanās distance no kartes', 'An orienteering course from a map'],
            goal: ['Būs izdrukātas KP zīmes un starta kods dalībniekiem.', 'You will have printed control signs and a start code for participants.'],
            words: 'orientēšanās distance skriet skriešana mežā dabā rogainings gps qr punktos kontrolpunkti zīmes izvietot starts finišs komandas trase', wordsEn: 'orienteering course run running forest outdoors rogaining gps qr controls signs place start finish teams',
            steps: [
                s('g:', '[data-go=new]', 'click', 'Nospied «Izvēlēties karti un maršrutu».', 'Press “Choose a map and route”.', 'Karti un maršrutu veido RouteMap Studio; te izvēlas gatavu.', 'Maps and routes are made in RouteMap Studio; here you choose a ready one.'),
                s('g:new', '[data-route]', 'click', 'Pie maršruta nospied «Izveidot distanci».', 'Press “Create a course” at the route.', 'Vienu maršrutu vari lietot vairākās distancēs.', 'One route can be used in several courses.'),
                s('g:new', 'dialog[open] input[type=text]', 'fill', 'Ieraksti distances nosaukumu.', 'Enter the course name.', 'To redz arī dalībnieks.', 'The participant sees it too.', DONE),
                s('g:new', 'dialog[open] button[type=submit]', 'form', 'Nospied «Izveidot».', 'Press “Create”.', 'Pieturas paņem no maršruta.', 'The stops are taken from the route.', DONE),
                s('g:course', '[data-rule=mode]', 'see', 'Izvēlies distances veidu.', 'Choose the course type.', 'Noteikta secība, brīva secība vai rogainings ar punktiem. Zemāk ir atzīmēšanās ar QR vai GPS, laiks, sodi un diskvalifikācija. Sākuma vērtības der, bet visas var mainīt.', 'Set order, free order or rogaining with points. Below are marking by QR or GPS, time, penalties and disqualification. The default values work, but you can change them all.'),
                s('g:course', '[data-rule=map]', 'see', 'Izvēlies karti un instrumentus.', 'Choose the map and the instruments.', 'Kartei telefonā ieslēdz tikai tos instrumentus, ko dalībnieks drīkst lietot; mērogu paņem no RouteMap Studio. Pie katras pieturas var norādīt neitrālo laiku un termiņu.', 'For a map on the phone turn on only the instruments the participant may use; the scale comes from RouteMap Studio. Each stop can have neutral time and a deadline.'),
                s('g:course', '[data-go=preset-save]', 'see', 'Ja iestatījumus gribi lietot vēl, saglabā tos kā sagatavi.', 'To use the settings again, save them as a preset.', 'Citā distancē tos paņem ar pogu «Paņemt». Tāpat var paņemt visus noteikumus no jau esošas distances.', 'In another course use “Take”. You can also take all rules from an existing course.'),
                s('g:course', '[data-stop] .go-own summary', 'see', 'Pie pieturas vari norādīt neitrālo laiku, termiņu un praktisko uzdevumu.', 'At a stop you can set neutral time, a deadline and a practical task.', 'Distance ar šīm iespējām dalībniekam atveras RoutePlay. Praktiskie uzdevumi pagaidām ir tikai demonstrācijai.', 'A course with these options opens in RoutePlay for the participant. Practical tasks are only a demonstration for now.'),
                s('g:course', '.go-tabs a~KP zīmes|Control signs', 'click', 'Atver «KP zīmes».', 'Open “Control signs”.', 'Ja ko mainīji, vispirms saglabā.', 'If you changed something, save first.'),
                s('g:signs', '[data-go=print]', 'see', 'Izdrukā zīmes ar pogu «Drukāt».', 'Print the signs with “Print”.', 'Katru zīmi noliek pie sava punkta. Kods zem QR der, ja kamera nestrādā.', 'Each sign goes to its point. The code under the QR is for when the camera does not work.'),
                s('g:signs', '.go-tabs a~Izdošana|Issue', 'click', 'Atver «Izdošana».', 'Open “Issue”.', 'Te izvēlas grupu.', 'Choose the group here.'),
                s('g:issue', '[data-go=issue]', 'click', 'Nospied «Izdot jaunu versiju».', 'Press “Issue a new version”.', 'Izdotā versija nemainās, arī ja distanci vēlāk labo.', 'The issued version stays the same even if you edit the course later.'),
                s('g:issued', '[data-go=copy]', 'see', 'Parādi starta QR vai kopē saiti.', 'Show the start QR or copy the link.', 'Dalībnieks to atver, kamēr ir internets. Pēc tam telefons strādā arī bez tā.', 'The participant opens it while there is internet. After that the phone also works without it.'),
                s('g:issued', '[data-go=placer]', 'see', 'Palīgam, kas izliek zīmes, dod izvietotāja saiti.', 'Give the placer link to the person who puts out the signs.', 'Tajā ir visi punkti un tavas piezīmes, tāpēc dalībniekiem to nedod.', 'It has every point and your notes, so do not give it to participants.'),
                s('m:inbox', '#intake', 'see', 'Pēc finiša noskenē dalībnieka kodu.', 'After the finish scan the participant’s code.', 'Internetā nosūtītie rezultāti atnāk paši.', 'Results sent online arrive by themselves.'),
                s('m:results', '#go-results', 'see', 'Pārskati un apstiprini rezultātus.', 'Review and approve the results.', 'Distances ir atsevišķā blokā zem kartītēm. Posmu laiki, salīdzināšana, druka un CSV ir RouteGo distances sadaļā «Rezultāti».', 'Courses are in their own block under the cards. Leg times, comparison, printing and CSV are in RouteGo, under “Results” of the course.')
            ] },
        { id: 'late', block: 'trouble', title: ['Dalībnieks nokavēja vai vajag vairāk laika', 'A participant is late or needs more time'], goal: ['Zināsi, kā rīkoties ar laiku.', 'You will know how to handle the time.'],
            words: 'nokavēja vēlāk vairāk laika pagarināt laiks beidzās nepaspēja', wordsEn: 'late more time extend time ran out',
            notes: [['Klātienē visi beidz vienlaikus, tāpēc tam, kas noskenē vēlāk, paliek mazāk laika.', 'In person everyone ends together, so whoever scans later has less time.'],
                ['Aizpildīto var iesniegt arī pēc laika beigām.', 'What is filled in can be submitted after the time runs out.'],
                ['Ja vajag pilnu laiku no jauna, izveido atsevišķu grupu ar to pašu kartīti.', 'For the full time again, make a separate group with the same card.']] },
        { id: 'privacy', block: 'trouble', title: ['Kas jāzina par datiem un špikošanu', 'What to know about data and cheating'], goal: ['Zināsi, ko rīks var un ko nevar.', 'You will know what the tool can and cannot do.'],
            words: 'dati drošība privātums ekrānuzņēmums špikot kopēt ūdenszīme kur glabājas', wordsEn: 'data safety privacy screenshot cheat copy watermark stored',
            notes: [['Bez Google Drive visi dati ir tikai šajā pārlūkā.', 'Without Google Drive all data stays in this browser.'],
                ['Telefona ekrānuzņēmumu neviena tīmekļa lapa nevar liegt. Ūdenszīme ar vārdu un darba kodu parāda, kura darbs ir attēlā.', 'No web page can block a phone screenshot. The watermark with the name and work code shows whose work is in the picture.'],
                ['Rezerves kopijā ir atslēgas un rezultāti, tāpēc glabā to drošā vietā.', 'The backup holds keys and results, so keep it in a safe place.']] }
    ];

    // Kas vēl nav gatavs. Lietotājam to pasaka tikai tad, ja viņš par to jautā.
    const planned = [
        { name: 'RouteGo', words: 'gps skriet skriešana rogainings distance dabā mežā qr punktos sekot atrašanās vieta komandas', wordsEn: 'gps run running rogaining course outdoors tracking location teams',
            text: ['Distance dabā ar QR punktiem vai GPS vēl ir izstrādē (RouteGo). Tagad vari sagatavot karti un maršrutu un to izdrukāt.', 'An outdoor course with QR points or GPS is still in development (RouteGo). For now you can prepare and print the map and route.'], instead: ['map-online', 'map-print'] },
        { name: 'RouteLab', words: 'treniņš trenēties vingrinājums vingrinājumi ģenerēt nejauši patstāvīgi', wordsEn: 'practice practise exercise exercises generate random self training',
            text: ['Automātiski ģenerēti treniņi vēl ir izstrādē (RouteLab). Tagad treniņam vari izveidot kartīti.', 'Generated practice is still in development (RouteLab). For now make a card for practice.'], instead: ['card', 'map-simgrid'] },
        { name: 'RouteDemo', words: 'tāfele teorija demonstrēt stāstīt slaidi zīmēt uz', wordsEn: 'whiteboard theory demonstrate slides draw explain',
            text: ['Tāfele teorijas stundai vēl ir izstrādē (RouteDemo).', 'A whiteboard for theory lessons is still in development (RouteDemo).'], instead: [] }
    ];
    // Kas jau jābūt, pirms scenāriju var izpildīt, un kurš scenārijs to izveido.
    const needs = { card: 'card', map: 'map-online', works: 'receive' };
    // Moduļi, kas šajā būvē ir, bet kopīgajā izvēlnē vēl nav (docs/ROUTETOOLS-ROUTEDEMO-STATUS.md). Vērtību ieraksta būve.
    const built = [];
    return { blocks, scenarios, planned: planned.filter(x => !built.includes(x.name)), needs, built };
})();
