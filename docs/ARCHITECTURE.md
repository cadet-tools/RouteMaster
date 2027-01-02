# Route saimes arhitektūra

Šis dokuments apraksta esošo stāvokli. Plānotā arhitektūra un secība ir [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md). Sīkākas piezīmes pa versijām līdz V5.13 ir [arhīvā](archive/ARCHITECTURE-V5.0-V5.13.md); ja tās atšķiras no šī dokumenta, spēkā ir šis.

## 1. Kopskats

Lietotne ir statiskas lapas pārlūkā. Dati atrodas lietotāja ierīcē. Serveris ir tikai starpnieks īsajiem kodiem un attālinātajiem darbiem, Google Drive ir tikai šifrēta kopija.

```mermaid
flowchart LR
    MAP[RouteMap Studio] -->|maršruts un kartes versija| C[RouteCards]
    M[RouteMaster] <-->|aktivitāte un grupa| C
    M <-->|aktivitāte un grupa| MAP
    C -->|uzdevums: QR, saite vai kods| W[RouteWrite]
    C -->|pārbaudes kopija| K[RouteCheck]
    W -->|šifrēts darbs| M
    M -->|darbs| K
    K -->|vērtēts rezultāts| M
    K -->|rezultāta QR vai kods| W
    S[Apps Script] <-->|attālināti darbi, kodi, kopsavilkums| W
    S <-->|iesūtne| M
    M <-->|šifrēta kopija| G[Google Drive]
    E[Karšu dzinējs] --> MAP
    E --> W
```

| Rīks | Atbild par | Pirmkods | Stāvoklis |
|---|---|---|---|
| RouteMaster | Aktivitātes, grupas, dalībnieki, iesniegumi, incidenti, rezultāti, gala apstiprinājums, paziņojumi, sinhronizācija, kopijas | `apps/master` | Darbojas |
| RouteCards | Kartītes, pareizās atbildes, vērtēšanas iestatījumi, nodarbības sākšana, atļaujas, pārkārtojumi | `baseline/routecheck` + `apps/tools`, `apps/columns` | Darbojas |
| RouteWrite | Uzdevuma izpilde, iesniegšana, kopsavilkuma saņemšana, kartes panelis | `baseline/routecheck` + `apps/write-map`, `scripts/*.mjs` | Darbojas |
| RouteCheck | Atšifrēšana, vērtēšana, salīdzināšana, rezultātu izsniegšana, eksports | `baseline/routecheck` + `apps/tools` | Darbojas |
| RouteMap Studio | Kartes projekts, punkti, maršruti, noformējums, versijas, druka, nodošana RouteCards. Testa vidē arī kalibrēšana pret tiešsaistes karti, simulētais režģis, laika plāns un zonas, ceļš un augstuma grafiks, kartes maiņa, printera testa lapas | `apps/map` (`plan.js`, `path.js`, `printer.js`) | Darbojas būvē ar karšu dzinēju |
| RouteGo | Orientēšanās dabā: distances, KP zīmes, atzīmes, rezultāti | `apps/go`; tikai būvē ar karti | Zarā, gaida aprobāciju, sk. [ROUTEGO-STATUS.md](ROUTEGO-STATUS.md) |
| RoutePlay | Dalībnieka praktiskā izpilde: karte, kompass, atzīmes, uzdevumi, finišs | `apps/play`, kopīgā izpilde `apps/go/run/session.js` un `apps/go/model.js`; tikai būvē ar karti | Zarā, gaida aprobāciju, sk. [ROUTEPLAY-STATUS.md](ROUTEPLAY-STATUS.md) |
| RouteLab | Vingrinājumi | tikai zīmes un vietas saskarnē | Plānots, sk. [ROUTEGO-ROUTELAB.md](ROUTEGO-ROUTELAB.md) |
| RouteTools, RouteDemo, RouteAction | Instrumenti; instruktora tāfele; uzdevumi pie KP | nav; instrumenti ir dzinējā | Plānoti, sk. [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md) |

RouteCards, RouteCheck un RouteWrite būve veido no viena iesaldēta RouteCheck pirmkoda, katram pievienojot savu lomu. Tāpēc vecie QR, saites un kopijas paliek lasāmi. `test-instructor/` ir agrākā kopīgā vadītāja vide veciem datiem.

### Atkarības

- Moduļi cits citu tieši neimportē. Tie sazinās ar adresi, kopīgu glabātuvi vai šifrētu paketi.
- `apps/family` nezina par konkrētu moduli, izņemot rīku sarakstu.
- Karšu dzinējs `mapEngine` ir kopīgais Route dzinējs. Tā kods ir privātajā `virtual-compass-v2` repozitorijā; dzinējs par moduļiem neko nezina. Virtual Compass V1 un V2 ir iestrāžu avoti, nevis šīs lietotnes daļa ([plāns](ROUTE-ROADMAP.md)).
- Misija un VK2 ir neatkarīgi projekti. Izpildes laikā Route tos nelieto.
- Visi vadītāja rīki strādā vienā tīmekļa izcelsmē. Katram ir savs servisa darbinieka tvērums.

## 2. Kopīgie komponenti

| Komponents | Vieta | Ko dod |
|---|---|---|
| `routeFamily` | `apps/family/family.js` | Rīku saraksts, zīmes, ikonas, galvene, kājene, izskata izvēle |
| `routeData` | turpat | Aktivitāšu, uzdevumu, darbu un rezultātu lasīšana |
| `routeShortcode`, `routeInbox` | turpat | Īsie kodi un attālināto darbu iesūtne |
| `routeNotices`, `routeFocus` | turpat | Paziņojumi, izskatīšanas ieraksti, pāreja uz konkrēto objektu |
| `routeSearch`, `routeFind` | turpat | Meklēšana sarakstos un globālais meklētājs |
| `routeConfirm` | turpat | Apstiprinājuma logs |
| `routeFinalState`, `routeFinalSync`, `routeSummarySync` | turpat | Gala vērtējuma stāvoklis un kopsavilkuma izsniegšana |
| `routeSuite` | `apps/tools/context.js` | Aktivitātes un grupas konteksts adresē un glabātuvē |
| `routeDrive`, `routeMerge`, `instructorBackup` | `apps/master` | Sinhronizācija, apvienošana, šifrētā kopija |
| `masterIntake` | `apps/master/intake.js` | Vienīgā saņemšanas vieta: kamera, attēls, kods, serveris |
| `mapEngine` | `engine.js` (tikai būvē) | Karte, režģis, instrumenti, druka |

Palīdzība vadītājam ir viens [ceļvedis](USER-GUIDE.md) `apps/guide` (saturs, izvērtēšana, vadīšana pa pogām), ko būve pievieno RouteMaster, RouteCards, RouteCheck un RouteMap Studio. RouteWrite ir tikai pamācība dalībniekam pirms darba. (Testa vidē no 5.19.483; publiskajā 5.18.0 vēl ir vecās instrukcijas.)

### Mērogi, režģi, noteicēji un instrumenti: kopīgie principi

Īpašnieka prasība (2026-12-29), attiecas uz visiem moduļiem.

**Viena matemātika.** Mērogus, režģa soļus, koordinātu noteicējus, saderību, simulēto režģi un drukas ģeometriju rēķina tikai karšu dzinējs (`mapEngine.scales`, apraksts `engine/README.md`, nodaļa «Mērogi, režģi un koordinātu noteicēji»). Kartes mērogs, drukas mērogs, režģa solis, noteicēja skala un simulētais mērogs ir pieci atsevišķi lielumi.

**Viss ir konfigurējams matemātiski pieļaujamās robežās.** Gatavās vērtības ir ērtībai, ne ierobežojumam. Katrai šādai funkcijai ir trīs veidi: automātiski, gatavs profils, pilnībā ar roku; savus instrumentus un profilus var saglabāt. Ja izvēle nesader, rāda skaidru brīdinājumu un derīgos risinājumus kā pogas. Iestatījumu bez lietotāja piekrišanas nemaina, un īstais režģis pats nekad nekļūst par simulētu.

**Vadītājs nosaka, ko dalībnieks drīkst.** Katram uzdevumam, distancei vai mācību aktivitātei:

| Nr. | Vadītājs nosaka | Kur tas ir tagad |
|---|---|---|
| 1 | Kuri instrumenti ir pieejami | `mapUse.tools`, uzdevumā `mp.t` |
| 2 | Kuri ir obligāti | vēl nav |
| 3, 4 | Kurus parametrus nosaka vadītājs, kurus dalībnieks | noteicēja mērogs: `mapUse.reader`, uzdevumā `mp.r`; pārējiem vēl nav |
| 5 | Vai parametru drīkst mainīt darba laikā | noteicēja mērogam `mp.r.x` |
| 6 | Brīdinājumi, padomi, palīdzība | noteicēja mērogam `mp.r.w` |
| 7, 8 | Vai izvēli un lietošanu vērtē, kritēriji, punkti, pielaides | vēl nav |
| 9 | Vai instrumentu darbības reģistrē | vēl nav |
| 10 | Kad rāda skaidrojumus un atbildes | rezultāta izsniegšana (6. sadaļa); instrumentiem atsevišķi vēl nav |

Noteikumi, kas jau ir spēkā:

- Atļauja darbojas kodā, ne tikai paslēpj pogu: neatļautu vērtību neņem arī no ierīces atmiņas.
- Uzdevums saņem iestatījumu kopiju izsniegšanas brīdī. Vēlākas noklusējumu vai profilu izmaiņas to neskar.
- Dalībnieka kļūdu instruments nelabo un pareizo atbildi neatklāj. Vērtēšanas nosacījumi uzdevumā nenonāk.
- Izskats (caurspīdīgums, krāsas) ir dalībnieka ērtība: glabājas ierīcē, atļauju tam nevajag.

Trūkstošās daļas ievieš koordinētā integrācijas posmā: [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md), 1D. posms.

## 3. Dati un identifikatori

| Objekts | Identifikators | Kur dzīvo |
|---|---|---|
| Aktivitāte, grupa, dalībnieks | `id` (`[\w-]`, līdz 100 zīmēm) | `route-suite:v1:master` |
| Kartīte | `cardId`, 12 zīmes | RouteCards darba vide, `cardTemplate: true` |
| Nodarbība (sesija) | savs `id`, norāda uz `cardId` un `routeContext {activity, group}` | RouteCards darba vide |
| Publicēts uzdevums | `task` ID; atslēgu pāri šifrēšanai un parakstam | uzdevuma saite, `assignment:<aktivitāte>:<grupa>:<uzdevums>` |
| Mēģinājums | `attempt` ID, ko izveido RouteWrite | dalībnieka ierīce, iesniegums |
| Dalībnieka ID | `pid`, 5 zīmes, veidojas, ievadot vārdu | iesniegums, rezultāta `detail.pid` |
| Rezultāts | aktivitāte + grupa + uzdevums + iesniegums | `results:<aktivitāte>:<grupa>:<uzdevums>` |
| Kartes projekts, izdotā versija, maršruts | `projectId`, `publishedMapId`, `routeId` | `map:<id>`, `map-pub:<id>` |
| Kvīts | 8 zīmes no satura kontrolsummas | `detail.receipt`, meklējama RouteMaster |

Saites starp objektiem:

- Aktivitāte satur grupu ID. Nodarbība norāda uz aktivitāti, grupu un kartīti.
- Kartīte no kartes satur `mapLink {projectId, projectRevision, routeId, publishedMapId, calc}` un `mapUse {mode, tools, controls, show}`. Sīkāk: [MAP-INTEGRATION.md](MAP-INTEGRATION.md).
- Rezultāts norāda uz iesniegumu un vērtēšanas redakciju; gala apstiprinājums norāda uz rezultāta redakciju.
- Konteksts starp rīkiem ceļo adresē `?activity=<id>&group=<id>`, un `routeSuite.context()` pārbauda, vai tāda grupa ir reģistrēta.

### Glabāšana

| Dati | Vieta | Kopija un Drive |
|---|---|---|
| Aktivitātes, uzdevumi, rezultāti, incidenti, kartes projekti, veidnes, paziņojumi | `localStorage`, `route-suite:v1:*` | jā |
| Kartītes un nodarbības | `routemaster:routecards:v1:v4:workspace`, `routemaster:routecheck:v1:v4:workspace` | jā |
| Kartes attēli un PDF | IndexedDB `route-suite-map` | nē, failu pievieno vēlreiz |
| Saņemts, vēl nesaglabāts darbs | `route-suite:v1:intake-kept` | nē |
| Drive kopīgie stāvokļi un iepriekšējās versijas | IndexedDB `route-suite-sync` | nē |
| Tikko saņemtie darbi (drošībai pret pārlūka avāriju) | IndexedDB `route-received`, vismaz stundu, tad izdzēš; atzīmes `route-suite:v1:receive-marks` | nē |
| Dalībnieka darbs un kopsavilkums | `routemaster:routewrite:v1:*` dalībnieka ierīcē | nē |
| Kartes attēls dalībniekam | IndexedDB `route-write-map`, 30 dienas | nē |

Precīzs kopējamo ierakstu saraksts un pārbaude ir `apps/master/backup.js`. Kopija `.routebackup` ir AES-GCM ar atslēgu no paroles (PBKDF2-SHA-256, 600 000 iterāciju). To atjauno tikai tukšā darba vidē.

## 4. Uzdevuma ceļš

1. RouteCards publicē uzdevumu. Uzdevumā ir jautājumi un publiskās atslēgas; pareizās atbildes un privātās atslēgas paliek vadītājam.
2. RouteCheck saņem pārbaudes kopiju ar atšifrēšanas atslēgu. Parakstīšanas atslēga paliek RouteCards.
3. RouteWrite izpilda un šifrē darbu vadītāja atslēgai (ECDH P-256, HKDF, AES-GCM).
4. Klātienē vadītājs skenē QR vai ievada kodu. Attālināti darbs nonāk servera iesūtnē, no kuras to paņem RouteMaster.
5. RouteCheck vērtē, RouteMaster rāda rezultātu un, ja aktivitātē tā iestatīts, prasa gala apstiprinājumu.
6. Labošanas atļauja vai pārkārtojums rada jaunu iesnieguma redakciju vai jaunu nodarbību; iepriekšējais paliek vēsturē.

| | Klātienē | Attālināti, kopīgā saite | Attālināti, individuālās saites |
|---|---|---|---|
| Uzdevums | QR, saite vai īsais kods | viena saite, noteikts vietu skaits | vienreizēja saite katram |
| Iesniegšana | QR vai īsais kods | automātiski uz iesūtni | automātiski uz iesūtni |
| Kopsavilkums | vadītājs rāda QR vai kodu | pēc grupas beigām, termiņa vai kad iesnieguši visi | īsais uzreiz, detalizētais pēc iestatījuma |

Kartes veids (fiziska vai interaktīva) no izpildes veida nav atkarīgs.

## 5. QR un īsie kodi

| Adrese vai prefikss | Saturs |
|---|---|
| `routewrite/#task=` | Publiskais uzdevums: `z` + base64url no saspiesta JSON |
| `#submit=` | Šifrēts darbs, incidents, atļaujas pieprasījums vai darba sākums (`kind` šifrētajā daļā) |
| `#unlock=` | Vadītāja parakstīta atļauja konkrētam mēģinājumam |
| `#result=` | Šifrēts kopsavilkums dalībniekam |
| `routewrite/?c=KODS` | Attālinātā uzdevuma īsā saite; der arī vecā forma `#c=KODS` |
| `RCS1:<summa>:<nr>:<kopā>:<teksts>` | Viena daļa no gara QR; daļas var skenēt jebkurā secībā |

Īsais kods ir 5 zīmes no alfabēta bez līdzīgiem simboliem. Serveris pret kodu atdod to pašu tekstu, kas ir QR.

| Koda veids | Derīgums | Lietošana |
|---|---|---|
| `task` klātienē | līdz 12 h | vairākkārt |
| `rtask` attālināti | līdz vadītāja termiņam, ne vairāk kā 30 dienas | vairākkārt |
| `submission`, `incident`, `unlock`, `permission`, `result` | līdz 30 min | vienreiz |

Atkārtoti saņemts tas pats darbs tiek atpazīts («Jau saņemts») un netiek dublēts. No QR nekad neatver svešu adresi.

## 6. Vērtēšana un rezultātu izsniegšana

- Vērtē `baseline/routecheck/js/core/grading.js`. Tas pats kods ir ģenerēts serverim (`scripts/server-grading.mjs`), tāpēc rezultāts abās vietās sakrīt; to pārbauda `tests/server-grading.cjs`.
- Lauks ir precīzs, pielaidē, neprecīzs, kļūdains vai neaizpildīts. Pielaidē esošs lauks saņem vadītāja noteiktu daļu punktu (noklusējums 100 %). Neaizpildīts lauks punktus nedod, bet nav kļūda; tukšu pareizo atbildi nevērtē.
- Noklusējuma pielaides: koordinātām ar 8 cipariem ±2 vienības, leņķim ±2°, attālumam ±1 mm kartē. Leņķis ir režģa direkcijas leņķis, nevis īstais azimuts.
- Procentu pārvērš līmenī (AP, DA, NA), ballēs vai abos.

Attālināta kopsavilkuma izsniegšanu lemj serveris pēc aktivitātes iestatījuma `feedback`: `now` (uzreiz; tikai individuālajām saitēm), `end` (pēc grupas beigām vai termiņa), `approve` (pēc vadītāja atļaujas), `all` (kad iesnieguši visi vai beidzies termiņš). Vienreiz izsniegtu neatsauc. Kopīgajā saitē arī īsais kopsavilkums gaida grupas beigas.

Automātiskais kopsavilkums nav gala vērtējums. Ar servera V12 dalībnieks redz arī vadītāja apstiprinājumu; ar vecāku serveri stāvoklis ir «nav zināms». Kopsavilkums ir redzams tikai ierīcē, no kuras darbs iesniegts, un tikai noteikto laiku.

## 7. Apps Script serveris

Kods `server/apps-script/Code.gs`, jaunākā versija **V12**. Klients strādā ar V9–V12. Izvietotās versijas un soļi: [APPS-SCRIPT.md](APPS-SCRIPT.md).

| Darbības | Nozīme |
|---|---|
| `put`, `get` | Īsie kodi |
| `inbox.create`, `put`, `take`, `ack`, `status`, `mail` | Iesūtne attālinātiem darbiem un e-pasta adrese |
| `mail.start`, `mail.verify` | Adreses apstiprināšana ar kodu |
| `session.open`, `allow`, `revoke` | Dalībnieka darba sesija |
| `work.submit`, `work.result` | Iesniegšana ar vērtēšanu; kopsavilkuma pieprasīšana |
| `grade.key`, `release`, `status`, `final`, `group.end` | Vērtēšanas dati un izsniegšana (ar iesūtnes atslēgu) |

`work.submit` vienā bloķētā darbībā saglabā darbu, novērtē un aizver sesiju. Atkārtots tas pats pieprasījums dod to pašu atbildi; citas atbildes noraida. `work.result` tikai nolasa kopsavilkumu. Ja serveris nav pieejams, paliek QR un saite.

## 8. Google Drive sinhronizācija

Pieslēgšana, moduļu saraksts un robežas: [GOOGLE-SYNC](GOOGLE-SYNC.md).

- Vadītājs pieslēdzas ar Google (`openid`, `email`, `drive.appdata`) un izvēlas sinhronizācijas paroli. Dati ir šifrēti ierīcē; pazaudētu paroli atgūt nevar.
- Katra ierīce raksta tikai savu datni `RouteMaster-v1-<id>` lietotnes slēptajā mapē. Datnē ir versiju vektors un pilnās kopijas ieraksti.
- Atvērta lapa pārbauda Drive ik pēc 20 sekundēm un vietējās izmaiņas ik pēc 4 sekundēm. Kamēr atvērts RouteCards vai RouteCheck, citas ierīces izmaiņas ielādē pēc atgriešanās RouteMaster.
- **Konflikti.** `merge.js` salīdzina abas ierīces ar pēdējo kopīgo stāvokli. Vienas ierīces izmaiņu pārņem, jaunie ieraksti paliek no abām, dzēstie neatgriežas. Ja abās mainīts viens un tas pats ieraksts, izvēlas vadītājs tikai par to. Paziņojumi un izskats netiek jautāti.
- Pirms pilnas aizstāšanas saglabā iepriekšējo versiju (pēdējās 6), ko var atjaunot.
- Vienam Google kontam ir viena sinhronizācija ar vienu paroli, arī ja lietotnei ir vairākas adreses. Vairāku vadītāju kopīga darba vide nav paredzēta.

## 9. Versijas un migrācija

| Kas | Versija | Noteikums |
|---|---|---|
| Lietotne | `release` failā `scripts/build-test-site.mjs` | Viena visai saimei |
| Glabātuve | `route-suite:v1:`, darba vide `v: 4` | Nemaina lietotnes versijas dēļ |
| Kartes projekts un publicētā karte | lauks `v` | Atver savu un vecāku. Jaunāku parāda, bet nepārraksta |
| Drive datne, kopija | `RouteMaster-v1-`, `RouteMaster-instructors-v1` | Formāts nemainīts |
| Serveris | `VERSION` failā `Code.gs` | Klients atbalsta arī iepriekšējās |
| Dzinējs | `engine.lock.json` | Versija un SHA-256, arī iepriekšējā; cits fails aptur būvi. Pārņemšana: [ENGINE](ENGINE.md) |

Vērtības, kas mainās ar saturu:

- `reviewRevision` pieaug, mainoties vērtēšanas laukiem. Apstiprinājumu novecojušam rezultātam nepieņem.
- Kartes `revision` pieaug ar satura izmaiņu. Izdotā versija `map-pub` nemainās nekad, un izdots uzdevums patur savu versiju.
- Mainīt publicētu kartīti nozīmē izveidot jaunu versiju «… · v2».

Migrācijas principi:

1. Jauns lauks ir neobligāts; vecs ieraksts bez tā strādā kā iepriekš.
2. Lasot pārbauda formu un versiju. Nezināmu jaunāku ierakstu nedzēš un nepārraksta.
3. Datus raksta tikai pēc pārbaudes; kļūdas gadījumā atjauno iepriekšējo saturu.
4. Vecā RouteCheck kopiju (v4 fails vai Drive datne) pārceļ RouteCards ar atsevišķu darbību. Avotu tikai lasa, esošos un dzēstos ierakstus izlaiž.
5. Glabātuve pieder vienai tīmekļa adresei. Citā adresē dati nonāk ar Drive sinhronizāciju vai kopijas failu.

## 10. Drošība un piekļuve

| Robeža | Kā aizsargāta |
|---|---|
| Dalībnieka darbs | Šifrēts vadītāja atslēgai; serveris to nevar izlasīt |
| Pareizās atbildes | Tikai vadītāja ierīcē; attālinātai vērtēšanai arī serverī, no kura tās neatdod |
| Attālinātais darbs | Servera sesijas atslēga, piesaistīta uzdevumam, mēģinājumam un dalībnieka ID; laiks pēc servera pulksteņa |
| Iesūtne | Atslēga tikai vadītājam; serverī jaucējvērtība |
| Atļaujas dalībniekam | Vadītāja paraksts, konkrēts mēģinājums un termiņš |
| Drive kopija | Šifrēta ar vadītāja paroli |
| Lapā rādīts teksts | Ievadīto tekstu pirms rādīšanas ekranē |

Kas nav drošības robeža:

- Pārlūka glabātuve: kas tiek pie vadītāja pārlūka profila, tiek pie datiem.
- Dalībnieka vārds un ID: kopīgā saite identitāti nepārbauda.
- Interaktīva karte: redzamu punktu var izmērīt ar citu programmu.
- Pārlūkam nodots kods, arī dzinēja būve, ir lasāms.

Lomu sistēmas un organizāciju kontu nav; plāns: [ACCOUNTS-LICENSING.md](ACCOUNTS-LICENSING.md). Servera riski un ierobežojumi: [SECURITY-APPS-SCRIPT.md](SECURITY-APPS-SCRIPT.md).
