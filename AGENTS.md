# RouteMaster izstrādes noteikumi

## V5.11.5 — testēšanas apjoms (īpašnieka lēmums)

Šī sadaļa ir prioritāra pār agrākajiem norādījumiem par obligātu pilno regresiju katram labojumam. Mazām vizuālām, teksta, ikonu, CSS un dokumentācijas izmaiņām veic tikai mērķētu, skartās funkcijas pārbaudi un nepieciešamo būves/sintakses pārbaudi. Pilnā regresija (`baseline/routecheck/tests/run.cjs`), `tests/module-flow.cjs` (tajā skaitā `tests/remote-flow.cjs`, `remote-submit.cjs` un citi lielie scenāriji) **tikai pēc īpašnieka nepārprotama pieprasījuma**. Nelaiž tos atkārtoti katra sīka labojuma dēļ. Ja funkcionāla izmaiņa rada risku, norādi nepieciešamos papildu testus un vienojies ar īpašnieku. Neizdzēs un neatvieglo esošos testus; CI pilno komplektu saglabā manuālai palaišanai. Neapgalvo, ka neizpildītie testi ir sekmīgi.

Vizuālā identitāte: [BRANDING.md](docs/BRANDING.md). Katra rīka zīmi ņem no vienotajiem aktīvajiem resursiem; darbību pikto­grammas nemaina.


- Jauno Route ekosistēmu izstrādā `cadet-tools/RouteMaster`. Publisko `cadet-tools/RouteCheck` izmanto lasīšanai un avota versiju pārbaudei.
- `baseline/routecheck` ir fiksēta RouteCheck kopija salīdzināšanas testiem. Moduļus veido ārpus šīs mapes. Avota izcelsmi un pārbaudes skaties [Stage 0 pārskatā](docs/STAGE-0.md).
- Lieto jēdzienus «vadītājs», «dalībnieks», «aktivitāte», «grupa» un «rezultāts». Pārnesto saskarni uztur latviski un angliski, gaišajā un tumšajā tēmā, datorā un telefonā.
- Saglabā veco saišu, QR kodu un datu formātu saderību. Pārbaudi saglabāšanu, dublikātus, incidentus, atļaujas un pārkārtojumus pēc moduļa robežas maiņas.
- Testos lieto izdomātus datus. Reāli iesniegumi, rezultāti, piekļuves dati, privātās atslēgas un darba vides faili nedrīkst nonākt repozitorijā.
- Jaunajiem moduļiem paredzi Route saimes glabātuves vārdtelpu un ierobežo servisa darbinieka tvērumu. Avota kopiju darbini atsevišķā tīmekļa izcelsmē. Testos izmanto lokālo režīmu un izolētus pārlūka profilus.
- Dalībnieka saite piešķir piekļuvi konkrētai aktivitātei. Vadītāja darbību autorizāciju pārbauda darbības ieejas punktā. Privātus ierakstus aizsargā to glabāšana un piekļuves robežas.
- Pirms katra pārnešanas posma izpildi `node baseline/routecheck/tests/run.cjs`. Jaunajam modulim pārbaudi arī tam atbilstošo plūsmu no [testu matricas](docs/STAGE-0.md). Lomu vai datu formāta izmaiņas dokumentē [arhitektūrā](docs/ARCHITECTURE.md).
- Pirms sākt RouteWrite nodalīšanu, sagaidi 0. posma apstiprinājumu.


## Obligāta darba nepārtrauktība

Pirms jebkuras izmaiņas izlasi [gala produkta koncepciju](docs/PRODUCT-CONCEPT.md), [vadības centra koncepciju](docs/MASTER-CONTROL-CENTER.md), [arhitektūru](docs/ARCHITECTURE.md) un [darbu žurnālu](docs/WORK-LOG.md). Pārbaudi aktuālo Git zaru, jaunākos commit, atvērtos PR un testus. Neturpini no vecas sarunas pieņēmumiem, ja repozitorijs rāda citu stāvokli.

- RouteMaster ir aktivitāšu dzīves cikla, lietotāju funkciju, nosūtīšanas/saņemšanas, incidentu, simulāciju un gala rezultātu pārvaldības centrs. Specializētie rīki veic savu darbu un atgriež datus Master; patstāvīgais režīms saglabājas. Dalībnieks atver tiešo uzdevumu bez vadītāja navigācijas.
- Saglabā vienotu Route saimes galveni, izvēlni, sānu paneļa sakļaušanu, atgriešanos Master ar aktivitātes kontekstu, kājeni, ikonas, valodu, tēmu un versiju. Par vizuālo pamatu izmanto esošo RouteCheck, nevis pārzīmē to no jauna. Oriģinālo repozitoriju tikai lasa. Datora vadītāja režīmā galvene un kājene paliek vietā, ritinās tikai nepieciešamās darba sadaļas; neizjauc dalībnieka, mobilos un prezentācijas režīmus.
- Kopīgā versija atrodas būvēšanas skriptā. Lieto VMAJOR.MINOR.PATCH: lielas pārmaiņas, savietojamas jaunas funkcijas, nelieli labojumi. Neizmaini datu/QR shēmu vai glabātuves atslēgas tikai versijas dēļ. Pārbaudi versiju visos publicētajos rīkos.
- Izmaiņas veido izolētā zarā. Pirms apvienošanas jābūt sekmīgai būvēšanai un izmaiņām atbilstošām mērķētām pārbaudēm; pilnā regresija tikai saskaņā ar V5.11.5 testēšanas noteikumu. Pārbaudi publicēto vietni pēc izvietošanas, ja pieejama. Skaidri nošķir izstrādāts, testēts un publicēts.
- **Katrā darba posmā obligāti atjauno `docs/WORK-LOG.md` tajā pašā zarā/PR:** datums, versija, paveiktais, testu statuss un saites, neatrisinātie jautājumi, nākamais konkrētais posms. Labojot koncepciju vai datu līgumu, atjauno arī atbilstošo arhitektūras dokumentu. Neliec privātus datus vai piekļuves atslēgas žurnālā.
- Darba beigās lietotājam norādi, kuras izmaiņas jau publicētas, kas vēl nav, un pārbaudes rezultātus. Neapgalvo, ka nepārbaudīta vai nepublicēta funkcija darbojas produkcijā.

- Publicēšanas avots ir `main` sakne. Pirmkods ir `apps/`, `baseline/`, `scripts/`, `tests/`. Pirms PR apvienošanas ģenerē tukšā mapē ar `node scripts/build-test-site.mjs dist`, sinhronizē ģenerēto publisko failu kopu uz repozitorija sakni, pārbaudi tās atbilstību būvei; nekad neaizstāj pirmkoda mapes. `pages` nav aktīvs publicēšanas avots.

- `docs/PRODUCT-CONCEPT.md` ir dzīvais gala produkta mērķis. Atjauno to pēc saskaņotām koncepcijas izmaiņām; nenomaini mērķi pret īslaicīgu implementāciju.

- Pirms nākamā funkcionālā posma izlasi [V5.0.2 funkcionālo auditu](docs/FUNCTIONAL-AUDIT-V5.0.2.md). P0 datu migrācija, revīzijas un kontekstu pārneses kļūdas jānovērš pirms jaunas funkcionalitātes. Audita atzinums nav apgalvojums, ka migrācija pabeigta.


## Route saimes pārbaudes no V5.2.0

- Līdz kartītes cikla pārbaudei reālā tālrunī RouteGo, RouteMap un RouteLab paliek reģistrā ar statusu “Izstrādē”. To izvēlnes neveido atsevišķi.
- Kopīgo dizainu maini apps/family, vadības centru apps/master, lomu pārejas apps/tools. Sākotnējo RouteCheck un baseline neaiztiec. Pārliecinies, ka mobilajā izvēlnē ir līdz vienai bultai, visas cilnes aizpilda joslu un vadītāja izvēlne nekad neparādās dalībniekam.
- Palaid tests/module-flow.cjs ar būvi. Tas ielādē arī tests/mobile-suite.cjs, tests/legacy-import.cjs, tests/full-backup.cjs un tests/audit-workflow.cjs. Nepievieno īstas rezerves kopijas, QR vai paroles. Uzskaiti arī neizmēģinātos scenārijus.

## Master saņemšana no V5.3.0

- Pārbaudi tests/master-camera.cjs caur tests/module-flow.cjs. Testā imitē tikai kameru, saglabā šifrētos koda paraugus izpildlaikā. Pārliecinies, ka skenera skats paliek atvērts saņemšanas laikā, bet video celiņš tiek apturēts pēc aizvēršanas.
- Jaunam modulim vajadzīgs dokumentēts QR formāts, konteksta pārbaude, saglabāšanas apstiprinājums un tests. Saņemšanas apstrādātāji ir apps/master/intake.js. Neatver no QR nolasītu patvaļīgu URL. RouteGo vēl nav izstrādāts.

## Vadītāja ierīču sinhronizācija no V5.4.0

- Maini apps/master/sync.js un atļauto datu sarakstu apps/master/backup.js. Būve iekļauj tos Master un vadītāja moduļos. RouteWrite izpildē nedrīkst sākt Google autorizāciju vai sūtīt dalībnieka melnrakstus.
- Testu tests/drive-sync.cjs palaiž tests/module-flow.cjs. Google atbildes jāimitē. Nedrīkst žurnalēt pilnus pieprasījumus, failu saturu, kontu ID, paroles vai marķierus. Atsevišķi uzskaiti reāla OAuth un telefonu pārbaudes.
- Nelabo veco RouteCheck Drive datni. Saglabā vienas ierīces rakstīšanas robežu, visu ierakstu validāciju, tā paša ieraksta konflikta apturēšanu līdz vadītāja izvēlei un aktīva redaktora aizsardzību.
- Neatkarīgas izmaiņas apvieno `apps/master/merge.js`. Jaunam sinhronizējamam ierakstam (`backup.js`) tur pievieno noteikumu un gadījumu `tests/sync-merge.cjs` (bez pārlūka); divu ierīču ceļš ir `tests/sync-devices.cjs`.

## Pieteikšanās no V5.5.0

- Master pamatsaite bez izvēles rāda RouteCheck pieteikšanās paneli (Google/lokāli); RouteCards un RouteCheck bez izvēles pāradresē uz to ar `?return=`. Dalībnieka saites un RouteWrite to nekad nerāda. module-flow kontekstiem pēc noklusējuma ieliek lokālo izvēli cilnē; `{entryGate:true}` saglabā īsto soli. Pārbaudi tests/workspace-entry.cjs caur tests/module-flow.cjs.
- `data-drive-status` uz galvenes ir krāsainās līnijas stāvoklis; statusa teksta rindiņas atlasa ar `:not(.top)`.

## Master saskarne no V5.6.0

- Skenera skats ir `#scan-live.sc-ov` uz `body` (RouteCheck stils); saglabā ID `#scan-start`, `#scan-stop`, `#scan-video`, `#camera-status`, `#intake-status`, `#scan-log`.
- Kājenes `.foot-storage` tekstu nosaka tikai `routeDrive.paint()`. Licenču plāns: docs/ACCOUNTS-LICENSING.md; neievies licenču ierobežojumus bez lietotāja lēmuma.

## Rezultāti, meklēšana un īsie kodi no V5.8.0

- Master rezultātu lapa lasa `results:` piegādes un to `detail`; `detail` nedrīkst ietekmēt `revision` (apstiprinājumi). Jauniem moduļiem pievieno savu bloku rezultātu lapā ar tiem pašiem filtriem.
- Meklēšanai lieto `routeSearch.match()`; sarakstiem `data-search` un `filterBar()`. Nekad nemeklē tikai vārda sākumā vai ar garumzīmēm.
- Saņemtie darbi vienmēr jāatver: neprasi publicēt, ja Master uzdevums pieder grupai (`toolRecoverReview`). Aktivitāti dzēš tikai no arhīva.
- Apps Script: `server/apps-script/Code.gs`, tests `tests/apps-script.cjs`, klienta tests `tests/shortcode.cjs` ar imitētu serveri. Repozitorijā neliec izvietošanas atslēgas; tīmekļa lietotnes URL ir publisks un nonāk būvē kā `ROUTE_SHORTCODE_URL`.

## V5.9.0 noteikumi

- Īso kodu URL ir publisks un tiek iebūvēts; izvietošanas atslēgas repozitorijā neliek.
- Jebkurai servera funkcijai jāstrādā arī bez servera (QR/saite) — testā `tests/shortcode.cjs` ir nepieejamības un bezsaistes gadījumi.
- Servera izmaiņas: atjaunot `tests/apps-script.cjs` un `docs/SECURITY-APPS-SCRIPT.md`, palielināt `VERSION`.
- Licenču vai maksas ierobežojumus neievieš bez lietotāja lēmuma.

## V5.9.2 noteikumi

- Lokālā dzēšana un Google Drive kopijas dzēšana ir atsevišķas darbības; mākoņa kopiju dzēš tikai ar skaidru atsevišķu izvēli. Neveiksmīga mākoņa dzēšana neko nedzēš lokāli.
- Jaunām glabātuves vārdtelpām pievieno tās `wipePrefixes` (apps/master/entry.js) un `tests/wipe-all.cjs`.
- Vizuālās izmaiņas pārbauda ar `tests/visual-quality.cjs` un ekrānuzņēmumiem; horizontālās pārplūšanas neesamība nav pietiekama. Testos gaida, līdz ielādes ekrāns pazudis un lapa vairs nemainās.
- Kartīte ir atkārtoti izmantojama bibliotēkā; grupai to dod ar `routecards/?activity=&group=&card=<id>` (vai `new=1`). Arhivēšana vai grupas nodarbības dzēšana nedrīkst dzēst kartītes definīciju.

## V5.9.5 noteikumi

- Saņemtos rezultātus nekad neslēpj. Ja uzdevums pēc iesniegšanas mainīts, Master rāda brīdinājumu virs rezultātiem («Rezultāti ir redzami; atver RouteCheck…»), nevis paslēpj rindas.
- Pārbaudes versija (`reviewRevision`) pieaug tikai tad, ja mainās vērtēšanas lauki (`refs`, `given`, `graded`, `cfg` bez `limit/prep/plan`). Nodarbības beigšana, pārdēvēšana un laiks versiju nemaina (`toolGradingContent`).
- Master un rīki darbus un rezultātus lasa caur `routeData` (apps/family/family.js): `delivery`, `deliveries`, `workCount`, `cards`, `assignment`. Jaunas skaitīšanas vietas raksta caur to, nevis lasa `localStorage` tieši.
- Attālinātās iesniegšanas iesūtni (`route-suite:v1:inbox`, līdz 6 iesūtnēm) veido tikai RouteCards fonā, kad tas atvērts RouteMaster aktivitātes grupai. Testi nekad nesazinās ar īsto Apps Script (module-flow to bloķē; vajadzīgos gadījumos tests imitē serveri). Publicēšana nekad negaida tīklu. Bez servera viss strādā kā iepriekš (QR, saite, īsais kods). Iesūtnes atslēgu nekad nežurnalē un neliek QR vai uzdevumā; uzdevumā ir tikai `ib` (iesūtnes ID).
- Master «Iesniegumi» ievadē pieņem 5 simbolu īso kodu, saiti vai attēlu. Incidents un atļaujas pieprasījums ved uzreiz uz izskatīšanu.
- Globālais meklētājs (`routeFind`, Ctrl+K vai «/») ir visās vadītāja vidēs, bet nekad nav RouteWrite (dalībnieka vidē).

## V5.9.6 noteikumi

- Attālināto darbu Master saņem jebkurā lapā (`masterIntake` fona ekrāns, viena cilne ar Web Locks). Jaunas saņemšanas vietas nedrīkst būt piesaistītas tikai lapai «Iesniegumi».
- Attālinātā iesniegšana ir aktivitātes izvēle (`activity.remote === true`). Bez tās iesūtni neveido un `ib` nepievieno.
- Paziņojumi tiek veidoti caur `routeNotices.add({kind,id,title,detail,href})`; `href` ir Master relatīvs (`#…`) vai pilns rīka URL. Paziņojumi nekad nav RouteWrite un neietver dalībnieku darba saturu.

## V5.9.7 noteikumi

- «Atcerēties mani šajā ierīcē» glabā tikai atvasināto atslēgu (`route-suite:drive:v1:remember`), nekad paroli; izvēle pēc noklusējuma izslēgta. To aizmirst «Atvienot», cits konts, nepareiza atslēga un datu dzēšana. Google piekļuvi atjauno tikai ar lietotāja klikšķi.
- Prezentācijai jāietilpst vienā ekrānā arī ar ieplānotu laiku un īsā koda bloku; `tests/remote-submit.cjs` pārbauda vairākus izmērus. Jaunus elementus prezentācijā izmēro pēc ekrāna augstuma (vh).

## V5.10.0 noteikumi (attālinātā izpilde)

- Plāns un posmi: docs/REMOTE-MODE.md. Klātienes plūsma nemainās; attālināto nosaka `activity.remote` un uzdevuma `rm`.
- Attālinātā režīmā dalībniekam un vadītāja grupas lapā nerāda QR, īso kodu un prezentāciju; vienmēr jābūt rezerves ceļam bez servera (darba saite ziņā).
- Pareizās atbildes nekad neliek uzdevumā; kopsavilkumu dalībniekam izsniedz serveris V5 (lietotāja lēmums V5.11.6). Apps Script netiek mainīts bez lietotāja lēmuma.
- Sistēmas paziņojumos un ziņu šablonos nav dalībnieku atbilžu.

## V5.10.1 noteikumi

- Fona saņemšana nekad neapstiprina serverim darbu, kas nav saglabāts (cits vadītājs, noraidīts): tas paliek serverī, un vadītājs to izlemj «Iesniegumi» (`remoteHeld`, paziņojums `held:`).
- RouteWrite latviski uzrunā dalībnieku ar «Jūs» (`routeFormal` formalizē `uiText` autora tekstu; dalībnieku vērtības netiek mainītas). Jaunus RouteWrite tekstus raksti ar «Jūs»; testā `remote-submit.cjs` pārbauda neformālas formas.
- Apturētā darbā RouteCheck ignorē lielāko daļu darbību — RouteWrite papildinājumiem, kas jāizmanto apturētā darbā, pārbaudi `lockedUntil`.
- Meklēšana (`routeSearch.match`) pieļauj latviešu galotnes un izlaiž saikļus; jaunas lapas/sadaļas pievieno `routeFind` sarakstam.

## V5.10.2 noteikumi

- Aprobācijas novērojumus un to stāvokli uztur `docs/APROBACIJA.md` (katru posmu atjauno līdz ar WORK-LOG).
- Apstiprinājumiem izmanto `routeConfirm()` (vienots, centrēts logs), nevis `confirm()`.
- RouteWrite privātuma politika ir jāsaskaņo ar faktisko datu plūsmu (serveris, attālinātā izpilde); papildina `loadPrivacyBody` papildinājumā.

## V5.12.0 noteikumi (drošība)
- Attālinātā darba kopsavilkums tikai caur servera V7 sesiju: `session.open` («Esmu gatavs»), `work.submit` (atomāri darbs + atbildes + vērtējums), `work.result`. Atsevišķas vērtēšanas API nav (`grade.check` → `gone`); jaunu tādu neveido.
- Dalībnieka ID ir tikai identifikators; autorizācija ir servera sesijas atslēga (ierīcē `routemaster:routewrite:v1:sess:<attempt>`). Dalībniekiem nav kontu, paroļu vai pieteikšanās.
- Aktivitātes `access` (`codes` — individuālās vienreizējās saites `&k=`), `seats`, `feedback` (`now|end|approve`, noklusējums `end`) aiziet serverim `grade.key` meta.
- Master pēc atšifrēšanas salīdzina `grade.ah/att/pid/task` ar darbu (`mismatch`) un rāda servera incidentus (`inbox.take` → `incidents`, `inbox.ack` → `incidents`).
- Mērķētais tests: `tests/v5120-flow.cjs` (imitācija = īstais Code.gs atmiņā); servera drošības tabula — `tests/apps-script.cjs`. `tests/v5116-flow.cjs` (individuālās saites, kopsavilkums uzreiz) un `tests/v5117-flow.cjs` (kopīgā saite, kopsavilkums pēc grupas beigām) lieto to pašu īsto Code.gs caur `tests/remote-server.cjs`; jauniem attālinātās plūsmas testiem ņem šo palīgu, nevis raksti jaunu servera imitāciju.

## V5.12.7 noteikumi (paziņojumi un iesniegumi)
- Katram jaunam paziņojumam dod `target` (fokusa atslēgu) un, ja tas attiecas uz attālinātu ierakstu, `ref` (`<iesūtne>:<ieraksts>`). Objektam lapā jābūt `data-focus="<target>"`, lai `routeFocus` to atrastu, atvērtu, aizritinātu un izceltu. Navigācija tikai caur `routeNotices.go()`.
- Viena ieraksta drošības un kļūdu notikumus raksta caur `recordCase({ref, meta})` — tie apvienojas vienā izskatīšanas ierakstā ar vēsturi. Vārdu ierakstā liek tikai no atšifrēta darba; servera vērtējums vien nav viltojuma pierādījums.
- Saņemšanas kļūdām lieto `fail(code)` un `reasonText`; «Pārbaudīt vēlreiz» vienmēr atgriež strukturētu rezultātu un to saglabā (`checkCase`). Nepārbaudāms darbs nekad netiek pieņemts; karantīnai nav `ack`.
- Paziņojumi un izskatīšanas ieraksti ir rezerves kopijā; atjaunošana nedrīkst sazināties ar serveri. Paziņojumu dzēšana nedzēš darbus vai servera pierādījumus.
- Mērķētais tests: `tests/v5127-notices.cjs` (bez pārlūka) un `tests/v5120-flow.cjs` (pārlūkā). `remote-submit.cjs`/`remote-flow.cjs` izmanto īsto Code.gs V9 atmiņā.

## V5.12.8 noteikumi
- Darbības rezultātu (QR, saites, ziņa, atbloķēšanas/atļaujas QR) rāda tur, kur darbība veikta, un aizritina līdz tam (`workspace.js` «result where the action was»). Jaunas šādas darbības pievieno tā sarakstam; nedublē statusu lapas augšā.
- Atsevišķi palaižami pārlūka testi (`node tests/<x>.cjs <site>`) iestata lokālo darbvietu un bloķē īsto Apps Script tāpat kā `module-flow`.

## V5.12.9 noteikumi
- Pēc Master darbības nākamo soli rāda ar `goFocus(hash, target)` (klusa aizritināšana zem galvenes). Objektiem — `data-focus`; `section(title, content, focus)`.
- Sakļaušana sarakstos (beigušās nodarbības, pabeigtās aktivitātes) nekad nemaina statusus; atvērtais/meklētais objekts savu sakļauto daļu izvērš.
- Mērķētais tests: `tests/v5129-flow.cjs`.

## V5.13.0 noteikumi (Apps Script V10)
- Klients strādā ar servera V9 un V10 (`version >= 9`); jaunas servera funkcijas pārbauda pēc versijas un rāda saprotamu brīdinājumu vecākam serverim. Vispirms publicē klientu, tad izvieto serveri.
- Automātisko izsniegšanu «kad visi iesnieguši» lemj tikai serveris (`autoRelease` work.submit laikā); skaita unikālus derīgus laikā iesniegtus darbus, pierakstītā izsniegšana netiek atsaukta. `server/apps-script/Code-V9.gs` — atgriešanās kopija, to nelabo.
- Attālinātā darba kopsavilkums RouteWrite ir piesaistīts pieņemtajam darbam (`rid`) un tiek iekodēts ar darba `rev`.

## V5.12.11 noteikumi
- Darbs, kas pieder citai tās pašas RouteMaster aktivitātes grupai, atveras ar savu grupu (`toolAdoptContext`), nevis tiek atteikts. Kontekstu nemaina fona saglabāšanā (`toolAfterSave`), tikai atverot darbu vai darbībā ar to.
- Kļūdu teksti lietotājam saka, kas noticis un ko darīt (nevis tikai «Atver … grupu»).
- Galvenes mākonis atver Google Drive paneli (`panel()` no sync.js) pie pogas; lapā vienmēr ir tikai viens `#drive`.

## V5.12.10 noteikumi
- Vērtējuma kopsavilkumu visos skatos rāda piecās grupās: precīzi · pielaidē · neprecīzi · kļūdas · neaizpildīti (`routeTally` rezultāta kodam, `routeTallyDetail` Master `detail`, `routeTallyText` tekstam). `assess().bad` ietver neprecīzos un tukšos — nekad nerādi to kā «kļūdas».
- Rezultāta īsais kods ir tieši rezultāta QR teksts (servera veids `result`, 30 min, vienreizējs). Jaunas rezultāta nodošanas vietas veido ar to, nevis ar atsevišķu formātu.
- Master atlase: filtra maiņa notīra atzīmējumu; grupu darbības ņem tikai redzamos.
- Mērķētais tests: `tests/v51210-flow.cjs`.

## V5.17.0 noteikumi
- Neaizpildīts lauks nav kļūda: skatos lieto `cellTone`, `fbTone`, `fbWrong`, `fbEmpty`, `resultSplit` (`scripts/result-groups.mjs`), nevis `s === 'bad'`. Krāsa ir pelēka no `--muted`. Punkti nemainās.
- Automātiskais kopsavilkums nav gala vērtējums. Stāvokli dalībniekam rāda tikai `routeFinalState`; apstiprinājumu serverim nodod `routeFinalSync` (V12). Ja serveris stāvokli nezina, teksts to neapgalvo.
- Mērķētais tests: `tests/result-status.cjs`.

## V5.11.7 noteikumi
- Attālinātas aktivitātes `noIncidents` / `noReturn` piemēro publicēšanā (`strict:false, alarm:0, leaves:0`; `nr:1`); RouteWrite `nr` glabā režīmā un slēpj «Lūgt labot» (`body.route-noreturn`).
- `routeFormal` darbojas arī simulācijā (`?preview=1`).
- Darba veida žetons (`mode-chip`) visiem darbiem un dalībniekiem; RouteCheck sarakstā ar ID.
- Serveris V6: `allowSpan` ierobežojumi `grade.check`; Master paziņo par kopsavilkumu neatšifrējamam ierakstam.
- Mērķētais tests: `tests/v5117-flow.cjs`.

## V5.11.6 noteikumi
- Kopsavilkumu attālinātajam dalībniekam izsniedz serveris V5 (`grade.key` no RouteCards ar iesūtnes atslēgu, `grade.check` no RouteWrite tikai pēc iesniegšanas, ar dalībnieka ID, bez vārda). Tas aizstāj V5.10.0 noteikumu «kopsavilkumu aprēķina Master»; pareizās atbildes joprojām nekad nav uzdevumā vai kopsavilkumā.
- Servera vērtēšanas bloks Code.gs ir ģenerēts no baseline (`node scripts/server-grading.mjs`); to nelabo ar roku. `tests/server-grading.cjs` pārbauda aktualitāti un sakritību ar RouteCheck `feedbackData`.
- Dalībnieka ID (`pid`, 5 zīmes) veidojas RouteWrite, ievadot vārdu; tas ir darbā un `detail.pid`, rāda pie vārda. Rezultātam dalībniekam ir `rm` (attālināti/klātienē).
- Dzēšana (nodarbības, incidenti, atļaujas) vienmēr ar slīdni un kodu; Master — `dangerSlide()`, rīkos — baseline `openDanger` ar `dangerFor` papildinājumu.
- RouteCards grupas «Sākt» darbojas tikai pēc «Apstiprināt laiku» (`timeChecked`).
- Mērķētais tests šim posmam: `tests/v5116-flow.cjs` (palaid atsevišķi ar būvi; nav module-flow sastāvā).

## V5.11.3 noteikumi
- Attālinātā īsā saite ir `…/routewrite/?c=KODS`; RouteWrite pieņem arī `#c=` un kodētas formas. Nekad nepaļauties tikai uz `#` daļu ziņās.
- Dalībnieka → vadītāja ziņas (darbs, incidents, pieprasījums, darba sākums) vienmēr šifrē kā `submit=` paketi ar `kind`; serveris redz tikai `hint`. Master `routeWrite()` atpazīst `kind:'start'` pirms rīka.
- Master fona saņemšanā paziņojumus pievieno pirms `ack`.
- «Izmantot šo kartīti» nemaina lapu; RouteCards atver tikai «Atvērt uzdevuma lapu». Grupai var būt vairākas kartītes sesijas; atver jaunāko nebeigto.
- MutationObserver papildinājumos nekad nerakstīt DOM, ja vērtība nav mainījusies (citādi bezgalīgs cikls).

## V5.11.2 noteikumi
- Baseline lapu funkcijas, ko maršrutētājs izsauc caur karti (piem., RouteCards `settings`), aizvietot nevar — tādas lapas labo pēc zīmēšanas (MutationObserver). `groupRow`, `devicePage`, `phoneSimulationLink`, `writeCompletion` aizvieto kā globālus (RouteWrite — DOMContentLoaded, jo family.js ielādējas pirms baseline).
- Lietotāja teksti instruktora rīkos iet caur `routePlain` (family.js): tehniskais teksts → tikai izstrādātāja režīmā. Master `uiText` ir konstante — `routePlain` darbojas tikai lapās ar `data-tool`.
- RouteWrite localStorage atslēgas ir ar prefiksu `routemaster:routewrite:v1:` (testos meklēt ar to).
- E-pasts: apstiprināts pāris e-pasts + `route-suite:v1:mail-secret`; bez V4 servera — saglabā bez koda. Imitācijā kods 482913.
- Kartītei (cardTemplate) nav darba laika; laiks ir grupas sesijai.

## V5.11.1 noteikumi
- Aktivitātes iestatījumi (izpildes veids u.c.) Master aktivitātes lapā vienmēr pirms grupām un «Dot grupai kartīti».
- `…#c=KODS` RouteWrite sākuma laukā pārlādē uz `#c=KODS` (viens atvēršanas ceļš ar boot logo). Imitācijā rtask kodi nav vienreizēji.
- Lietotāja skatā nav izstrādātāja terminu (QR iekšējās detaļas, serveris, V3); tie pieder izstrādātāja režīmam.

## V5.11.0 noteikumi

- Serveris V3: jauni veidi/lauki jāpievieno `tests/apps-script.cjs` un `docs/SECURITY-APPS-SCRIPT.md`; klientam vienmēr jāstrādā arī ar iepriekšējo izvietoto versiju (V2: `bad-kind`, `unknown-action` → rezerve ar paskaidrojumu).
- E-pasta paziņojumos nekad nav darba satura, vārdu vai saišu uz darbu.
- Kvīts (8 zīmes no servera kontrolsummas) tiek glabāta pie darba (`detail.receipt`) un ir meklējama; nekad nežurnalē iesūtņu atslēgas.

