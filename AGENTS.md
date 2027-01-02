# RouteMaster izstrādes noteikumi

Šis ir ieejas punkts izstrādātājam un AI aģentam. Ar šo failu un `docs/` jāpietiek, lai turpinātu bez vecajām sarunām. Noteikumi ir sakārtoti pa tēmām; iepriekšējais izkārtojums pa versijām ir Git vēsturē.

## 1. Pirms sāc

1. Izlasi [attīstības plānu](docs/ROUTE-ROADMAP.md) (vienīgais spēkā esošais nākotnes plāns: koncepts, moduļi, secība, nākamais uzdevums), [arhitektūru](docs/ARCHITECTURE.md), [standartus](docs/STANDARDS.md) un [darbu žurnāla](docs/WORK-LOG.md) augšējo ierakstu. Tēmas dokumentu atrodi [README](README.md) tabulā.
2. Pārbaudi Git stāvokli: zaru, jaunākos commit, atvērtos PR. Ja repozitorijs un vecs teksts vai saruna atšķiras, pareizs ir repozitorijs.
3. Atvērtie defekti, pieņemtie lēmumi un idejas ir [APROBACIJA.md](docs/APROBACIJA.md). Jau pieņemtu lēmumu nejautā otrreiz.
4. Pārņem cita aģenta darbu? Kārtība un piekļuves: [HANDOVER.md](docs/HANDOVER.md). Visu moduļu stāvoklis: `node scripts/handover.mjs table`.
5. Konti, licences, administrators un beta: [CADET.LV standarts V1.1](docs/CADET-ACCOUNTS-LICENSING-STANDARD.md) (S01–S18). To nemaina; pretrunas pieraksta [ACCOUNTS-LICENSING](docs/ACCOUNTS-LICENSING.md) 15. sadaļā, atbilstība ir 13a. RouteMaster un DRYRAY paliek tehniski neatkarīgi.
6. Strādā atsevišķā zarā. Apvienošana ar `main` ar jaunu versijas numuru ir publicēšana ([RELEASE.md](docs/RELEASE.md)); to dara tikai ar īpašnieka atļauju.

| Mape | Kas tur ir | Drīkst mainīt |
|---|---|---|
| `apps/` | Pirmkods: `family` (kopīgais), `master`, `tools` (RouteCards un RouteCheck; tas **nav** RouteTools), `columns`, `map` (RouteMap Studio), `write-map` (karte RouteWrite), `go` (RouteGo), `dev` | jā |
| `scripts/` | Būve un tās soļi | jā |
| `server/apps-script/` | `Code.gs` ir jaunākā versija; `Code-V9…V12.gs`; publiskajā serverī ir V12, V13 pagaidām tikai testa vidē ir atgriešanās kopijas | tikai `Code.gs` |
| `baseline/routecheck/` | Iesaldēts RouteCheck, no kura būve veido rīkus | **nē** |
| `tests/`, `test-env/`, `production/` | Testi, testa vide, publicēšana | jā |
| Sakne (`index.html`, `routecards/`, `family.js` u. c.) | V5.13.3 būve vecajai adresei, atgriešanās ceļš | **nē** ([RELEASE.md](docs/RELEASE.md)) |

## 2. Ko nedrīkst sabojāt

- **Lietotāju dati.** Glabātuves atslēgas, datu formāti, vecās kopijas, saites un QR paliek lasāmi. Datus nedzēš un neatiestata.
- **Dalībnieka ceļš.** RouteWrite strādā bez konta un nekad nerāda vadītāja izvēlni, meklētāju, paziņojumus vai citu dalībnieku datus.
- **Pareizās atbildes** nekad nav uzdevumā, saitē, QR vai kopsavilkumā dalībniekam.
- **Darbs nepazūd.** Serverim darbu apstiprina (`ack`) tikai pēc saglabāšanas. Saņemtos rezultātus nekad neslēpj.
- **Rezerves ceļš bez servera.** QR un saite strādā arī tad, ja Apps Script nav pieejams.
- **Vērtēšana** RouteCheck un serverī ir viens algoritms. Servera bloku ģenerē `scripts/server-grading.mjs`; to nelabo ar roku.
- **Karšu un instrumentu matemātika.** Ģeometriju, mērogus un aprēķinus nemaina bez pierādītas kļūdas. Dzinējs ir viens; otru neveido.
- **`baseline/routecheck`, publiskais `cadet-tools/RouteCheck`, Virtual Compass V1, Misija un VK2** paliek nemainīti. No Misija un VK2 kodu tikai pārņem; izpildes laikā Route tos nelieto.
- Funkciju neizņem, neierobežo un nevienkāršo, lai izlabotu kļūdu vai izietu testu.

## 3. Jau apstiprināts, nepārbūvēt

| Funkcija | Pamats |
|---|---|
| Google Drive sinhronizācija starp datoru un telefonu | Aprobācija 28: 13 no 13 |
| Pilnais attālinātais un klātienes ceļš, aktivitāte ↔ RouteMap ↔ RouteCards | Aprobācijas 27, 27A–27C |
| RouteMap Studio, druka 1:25 000 (1 km = 4 cm uz papīra) | Īpašnieka mērījums |
| Koordinātu noteicējs ar divām precīzām metodēm; esošais kompass | Īpašnieka lēmums; kompasa pārbūvi sāk tikai ar maketu |
| Dalībnieks kopsavilkumu redz tikai ierīcē, no kuras iesniedza, un tikai noteikto laiku | Koncepcija, nav nepilnība |
| Detalizētajā kopsavilkumā nav pogas atpakaļ uz īso | Īpašnieka lēmums |

Pilns saraksts: [APROBACIJA.md](docs/APROBACIJA.md).

## 4. Darba kārtība

- Lieto jēdzienus «vadītājs», «dalībnieks», «aktivitāte», «grupa», «rezultāts». Saskarne ir latviski un angliski, gaiša un tumša, datoram un telefonam.
- Ikdienas tehniskos lēmumus pieņem pats. Īpašniekam jautā par koncepciju, maksas pakalpojumiem, publisko serveri un neatgriezeniskiem soļiem.
- Skaidri nošķir: izstrādāts, pārbaudīts ar imitāciju, pārbaudīts praktiski, publicēts. Neizpildītu testu nesauc par sekmīgu.
- Katrā posmā tajā pašā zarā papildini [WORK-LOG.md](docs/WORK-LOG.md): datums, versija, paveiktais, testi, atvērtais. Ja mainās datu līgums vai standarts, izlabo arī tēmas dokumentu. Novecojušu dokumentu pārceļ uz `docs/archive/`.
- **Pārņemšana.** Izstrāde nav piesaistīta nevienam AI kontam, aģentam vai sarunai. Katrā nozīmīgā posmā un pirms sesijas beigām, apstāšanās vai limita bez atgādinājuma saglabā GitHub kodu, nepabeigto un nākamo soli moduļa kartītē (`handover/<modulis>.json`) un STATUS lapā; `node scripts/handover.mjs check` jāiziet. Vienu zaru vienlaikus maina tikai viens. Trūkstošu piekļuvi prasa īpašniekam; vērtības nekur neraksta. Kārtība: [HANDOVER.md](docs/HANDOVER.md).
- Repozitorijs ir publisks. Tajā neliek paroles, atslēgas, piekļuves frāzi, īstus darbus, vārdus, rezerves kopijas un karšu dzinēja būvi (`engine.js`). Testos ir tikai izdomāti dati.
- Katru izmaiņu, ko lietotājs redz, tajā pašā zarā ieraksta [lietotāja ceļvedī](docs/USER-GUIDE.md#6-kā-uzturēt).
- Licenču vai maksas ierobežojumus neievieš bez īpašnieka lēmuma.

### Testu apjoms (īpašnieka lēmums)

- Mazām izmaiņām pietiek ar būvi un mērķētu pārbaudi. Pilnu komplektu (`baseline/routecheck/tests/run.cjs`, `tests/module-flow.cjs`, darbplūsma ar `full`) palaiž tikai pēc īpašnieka pieprasījuma. Ja redzi lielāku risku, pasaki, kādus testus vajag.
- Testus neizdzēs un neatvieglo. Kļūdai pievieno testu tikai tad, ja esošie to nenosedz.
- Zaļš tests vien nenozīmē, ka gatavs: izej ceļu kā lietotājs un paskaties uz ekrānu. Publicētu uzdevumu vienmēr atver vēlreiz gan no RouteMaster, gan no RouteCards bibliotēkas.
- Testi nekad nesazinās ar īsto Apps Script vai Google. Attālinātajiem testiem ņem `tests/remote-server.cjs` (īstais `Code.gs` atmiņā), nevis jaunu imitāciju.

| Tēma | Tests |
|---|---|
| Serveris un drošība | `apps-script.cjs`, `server-grading.cjs`, `v5124-security.cjs`, `v5120-flow.cjs`, `v5131-auto.cjs` |
| Licences kartīte | `licence.cjs`, `demo.cjs` (demonstrācija), `beta-entry.cjs` (testa vides durvis) (kopīgā būve; serveris ir imitēts, īstais ar saviem testiem ir privātajā repozitorijā, `licences/`) |
| Sinhronizācija | `sync-merge.cjs` (bez pārlūka), `sync-devices.cjs`, `drive-sync.cjs`, `notices-devices.cjs`, `sync-modules.cjs` (būve ar visiem moduļiem), `drive-space.cjs` (testa un publiskās vides nodalīšana; [GOOGLE-SYNC](docs/GOOGLE-SYNC.md)) |
| Rezultāti un kopsavilkums | `result-status.cjs`, `v51210-flow.cjs`, `v5116-flow.cjs`, `v5117-flow.cjs` |
| Paziņojumi un iesniegumi | `v5127-notices.cjs`, `intake-recovery.cjs`, `v5129-flow.cjs` |
| Kartes | `map-integration.cjs`, `map-flow.cjs`, `map-to-grade.cjs`, `map-remote.cjs`, `map-group.cjs`, `map-calibrate.cjs`, `map-plan.cjs`, `map-under.cjs`, `map-replace.cjs`, `map-grid-area.cjs`, `map-grid-truth.cjs`, `map-print-plain.cjs`, `map-remarks.cjs`, `map-symbols.cjs`, `map-crop.cjs`, `map-small.cjs`, `map-print-hand.cjs`, `map-scales.cjs` un `map-printer-test.cjs` (tikai ar īsto dzinēju), `write-map-*.cjs`, `routemap-*.cjs` |
| RouteGo | `go-model.cjs`, `go-analysis.cjs`, `go-fuzz.cjs` (bez pārlūka), `go-flow.cjs`, `go-modes.cjs`, `go-settings.cjs`, `go-rules.cjs`, `go-tools.cjs`, `go-check.cjs`, `go-storage.cjs`, `go-resilience.cjs` (ar īsto dzinēju), `go-demo.cjs` (testa vides būve ar `TEST_ENV=routego`) |
| Darba pārņemšana | `scripts/handover.mjs`, `handover.cjs` (bez pārlūka) |
| Dzinēja maiņa | `scripts/engine.mjs`, `engine-contract.cjs`, `engine.modules.json` ([ENGINE.md](docs/ENGINE.md)) |
| RoutePlay | `play-model.cjs` (bez pārlūka), `play-flow.cjs`, `play-checks.cjs`, `play-storage.cjs` (pilna krātuve), `play-cycle.cjs` (no Studio kartes līdz rezultātam), `play-types.cjs` (distances veidi), `play-resilience.cjs` (bezsaiste, avārija, GPS; arī `TEST_BROWSER=webkit` vai `firefox`), `play-browsers.cjs` (esošie testi Safari dzinējā un Firefox) (būve ar `ROUTE_PLAY_DEMO=1` un īsto dzinēju) |
| Visi moduļi kopā | `family.cjs`, `master-modules.cjs` (būve ar visiem moduļiem un īsto dzinēju) |
| Kartītes | `card-columns*.cjs`, `card-prepare.cjs`, `own-session.cjs`, `activity-modes.cjs` |
| Izskats | `layout-zoom.cjs`, `visual-quality.cjs`, `branding.cjs` |

## 5. Noteikumi pa tēmām

### Kopīgais kods un saskarne

- Kopīgo dizainu maina `apps/family`, vadības centru `apps/master`, lomu pārejas `apps/tools`. Jauns modulis lieto esošās kopīgās sistēmas ([STANDARDS.md](docs/STANDARDS.md)), nevis savas.
- Būve labo `baseline` kopiju ar precīziem teksta aizvietojumiem. Ja aizvietojamais teksts mainās, būve apstājas; tas ir apzināti.
- Dažas `baseline` lapu funkcijas (piemēram, RouteCards `settings`) maršrutētājs izsauc caur karti, tāpēc tās labo pēc uzzīmēšanas ar `MutationObserver`. Novērotājs neraksta DOM, ja vērtība nav mainījusies, citādi rodas bezgalīgs cikls. `groupRow`, `devicePage`, `phoneSimulationLink`, `writeCompletion` aizvieto kā globālus.
- `apps/family/family.css` ielādējas visos rīkos: īss klases nosaukums tur var sabojāt citu formu.
- RouteWrite karšu skripti jāielādē pirms `app.js`.
- Datus lasa caur `routeData`, meklē ar `routeSearch.match()` (bez garumzīmēm, jebkurā vietā, ar latviešu galotnēm). Jaunas lapas pievieno `routeFind`.
- Vadītāja tekstos nav tehnisku terminu (`routePlain`); tie pieder izstrādātāja režīmam. Kļūda pasaka, kas noticis un ko darīt.
- Dalībnieku uzrunā ar «Jūs» (`routeFormal`).
- Vadītāja lapās ritinās tikai darba sadaļas; galvene un kājene paliek. Izmaiņas apskata ekrānuzņēmumos, ne tikai mērot pārplūšanu.

### Aktivitātes, kartītes un nodarbības

- Kartīte (`cardTemplate`) ir bibliotēkā un atkārtoti lietojama; grupa saņem nodarbību. Nodarbības arhivēšana vai dzēšana kartīti neskar. Darba laiks pieder nodarbībai.
- Izpildes veids ir aktivitātes iestatījums `activity.remote`, kartes veids ir kartītes `mapUse.mode`. Tie ir neatkarīgi, un neko neizvēlas klusi vadītāja vietā.
- Sesijas veidu nosaka vispirms pašas nodarbības aktivitāte, tad adrese (`toolActivity`).
- Darbs, kas pieder citai grupai, atveras ar savu grupu (`toolAdoptContext`).
- `reviewRevision` pieaug tikai, ja mainās vērtēšanas lauki (`toolGradingContent`).
- «Sākt» darbojas pēc «Apstiprināt laiku» un apstiprinātas vērtēšanas.
- Kartītes kolonnas: [CARD-COLUMNS.md](docs/CARD-COLUMNS.md); soļi: [CARD-PREPARE.md](docs/CARD-PREPARE.md).
- Aktivitāti dzēš tikai no arhīva. Dzēšana vienmēr ar slīdni un kodu (`dangerSlide()`, `dangerFor`). Citam apstiprinājumam lieto `routeConfirm()`, nevis `confirm()`.

### Saņemšana, iesniegumi un paziņojumi

- Attālinātos darbus RouteMaster saņem jebkurā savā lapā (`masterIntake`). Nesaglabātam darbam (cits vadītājs, noraidīts, karantīna) nav `ack`; to izlemj «Iesniegumi».
- Neatver no QR nolasītu patvaļīgu adresi. Jaunam moduļa kodam vajag dokumentētu formātu, konteksta pārbaudi, saglabāšanas apstiprinājumu un testu (`apps/master/intake.js`).
- Paziņojumu veido ar `routeNotices.add({kind,id,title,detail,href,target,ref})`. Lapas objektam ir `data-focus="<target>"`. Pāreja tikai caur `routeNotices.go()`. Paziņojumā nav atbilžu vai darba satura.
- Viena ieraksta kļūdas un drošības notikumus raksta ar `recordCase({ref, meta})`. Servera vērtējums vien nav viltojuma pierādījums.
- Darbības rezultātu rāda tur, kur darbība veikta. Klusu aizritināšanu veic `goFocus`.

### Rezultāti

- Visur piecas grupas: precīzi, pielaidē, neprecīzi, kļūdas, neaizpildīti. Lieto `routeTally*`, `cellTone`, `fbTone`, `resultSplit` (`scripts/result-groups.mjs`), nevis `s === 'bad'` vai `assess().bad`. Neaizpildīts lauks nav kļūda; tā krāsa ir pelēka.
- Automātiskais kopsavilkums nav gala vērtējums. Stāvokli dalībniekam rāda tikai `routeFinalState`, apstiprinājumu serverim nodod `routeFinalSync`. Ja stāvoklis nav zināms, tekstā to neapgalvo.
- `detail` nedrīkst ietekmēt `revision`, citādi pazūd apstiprinājumi.
- Rezultāta īsais kods ir tas pats rezultāta QR teksts; citu formātu neveido.
- Kopsavilkuma pieprasīšana nav darba iesniegšana: tā nedrīkst sūtīt darbu vēlreiz vai rādīt sūtīšanas kļūdu.

### Serveris

- Maini `Code.gs`, palielini `VERSION`, papildini `tests/apps-script.cjs`, [SECURITY-APPS-SCRIPT.md](docs/SECURITY-APPS-SCRIPT.md) un [APPS-SCRIPT.md](docs/APPS-SCRIPT.md). Iepriekšējo versiju saglabā kā `Code-V<n>.gs`.
- Klientam jāstrādā ar iepriekš izvietoto serveri (`version >= 9`), ar saprotamu paskaidrojumu. Vispirms publicē klientu, tad serveri. Serveri izvieto tikai īpašnieks.
- Attālināto darbu vērtē tikai caur sesiju: `session.open`, `work.submit`, `work.result`. Atsevišķu vērtēšanas API neveido. Dalībnieka ID nav autorizācija.
- «Kad visi iesnieguši» lemj tikai serveris; izsniegšanu neatsauc.
- Iesūtnes atslēgu nežurnalē un neliek uzdevumā; tur ir tikai `ib`. E-pastā nav vārdu, satura vai saišu uz darbu.

### Google Drive

- Kods: `apps/master/sync.js` un `merge.js`; atļauto ierakstu saraksts `backup.js`. RouteWrite nekad nesāk Google pieteikšanos.
- Jaunam sinhronizējamam ierakstam vajag pārbaudi `backup.js`, noteikumu `merge.js` un gadījumu `tests/sync-merge.cjs`. Jaunu vārdtelpu pievieno `wipePrefixes`.
- Katra ierīce raksta tikai savu datni. Datus validē pirms aizstāšanas; par vienu un to pašu ierakstu jautā vadītājam.
- Lokālā dzēšana un Drive kopijas dzēšana ir atsevišķas darbības. Paroli neglabā; «Atcerēties mani» glabā atvasinātu atslēgu un ir izslēgts pēc noklusējuma.
- Veco RouteCheck Drive datni tikai lasa. Nežurnalē saturu, konta ID vai marķierus.

### Kartes

- RouteMap un interaktīvā karte ir tikai būvē ar `ROUTE_MAP=1` un `ROUTE_MAP_ENGINE=<engine.js>`. Dzinēja versiju un SHA-256 fiksē `engine.lock.json`. Dzinēju maina tikai ar `node scripts/engine.mjs adopt <engine.js>`: tas izpilda visu moduļu testus ar īsto dzinēju un ar roku lock failu nelabo ([ENGINE.md](docs/ENGINE.md)). Instrumentu sarakstu, nosaukumus un ikonas modulī neraksta: tie nāk no dzinēja.
- Citu moduļu zarus apvieno tikai pēc īpašnieka atļaujas un pēc [INTEGRATION-PLAN.md](docs/INTEGRATION-PLAN.md): tur ir secība, konflikti, priekšdarbi un kopīgā testa vide.
- `mapLink` un `mapUse` nav vērtēšanas lauki; tos neliek `refs` vai `cfg`. Izdots uzdevums patur savu kartes versiju.
- Atbildes vienmēr ir LKS-92. Precīzās vērtības paliek pie vadītāja.
- Kartogrāfiskās zīmes ir tikai dzinējā (`mapEngine.cartography`, [MAP-SYMBOLS.md](docs/MAP-SYMBOLS.md)); citu bibliotēku neveido un zīmes neizdomā.
- Kartes augšpusē var būt režģa vai ģeogrāfiskie ziemeļi ([ENGINE](docs/ENGINE.md), «Kartes ziemeļi»). Modulī nepieņem, ka ekrāna augša ir ziemeļi: īsto azimutu dod `map.getNorth().up`, vadītāja izvēli padod kā `createMap({ north })`, un režģi grafiski neiztaisno.
- Darbs ar kartēm: [MAP-INTEGRATION.md](docs/MAP-INTEGRATION.md), [ROUTEMAP-MODEL.md](docs/ROUTEMAP-MODEL.md), [ROUTEWRITE-MAP.md](docs/ROUTEWRITE-MAP.md).

### RouteGo

- Karti, KP vietas un maršrutu maina tikai Studio; RouteGo glabā atsauci uz kartes versiju. Stāvoklis: [ROUTEGO-STATUS.md](docs/ROUTEGO-STATUS.md).
- Atzīmes pieder pieturai (`stopId`), nevis KP. Dalībnieka uzdevumu veido tikai `buildTask` ar nosauktiem laukiem; kodi un piezīmes tajā nenonāk.
- GPS tuvums atzīmi tikai piedāvā; pati KP atzīme pievienojas tikai tad, ja vadītājs ieslēdzis `autoGps` (noklusējums: izslēgts). Startu un finišu vienmēr apstiprina dalībnieks. Punktus rēķina tikai `score` vadītāja ierīcē.
- Noteikumi ir vadītāja iestatījumi, nevis kodā ierakstīti skaitļi. Jaunam laukam vajag vērtību `BASE`, kas nozīmē iepriekšējo uzvedību; `BASE` vērtības nemaina.

## 6. Kā turpināt

Kārtība, gatavības kritēriji un atvērtie lēmumi ir [ROUTE-ROADMAP.md](docs/ROUTE-ROADMAP.md). Citā dokumentā plānu neraksti; ja plāns mainās, labo to tur.

1. **Pašreizējais darbs:** RouteMap Studio pamatfunkcijas (izstrādātas, gaida aprobāciju). Kur apstājāmies un nākamais solis: [STUDIO-STATUS.md](docs/STUDIO-STATUS.md). Kalibrēšanas uzdevums: [ROUTEMAP-CALIBRATION.md](docs/ROUTEMAP-CALIBRATION.md).
2. Pirms jaunas funkcijas rakstīšanas skaties [pārņemšanas tabulā](docs/ROUTE-TAKEOVER.md): daudz kas jau ir uzrakstīts. Pēc pārņemšanas tur nomaini statusu.
3. Moduļa apraksts: [RouteDemo un RouteTools](docs/ROUTEDEMO-ROUTETOOLS.md) vai [RouteGo, RouteLab un RouteAction](docs/ROUTEGO-ROUTELAB.md). Formāti: [ROUTE-DATA-CONTRACTS.md](docs/ROUTE-DATA-CONTRACTS.md). Mācību saturs: [LEARNING-MATERIALS.md](docs/LEARNING-MATERIALS.md).
4. Ar «priekšlikums» atzīmēto pirms ieviešanas apstiprina īpašnieks (plāna 7. sadaļa).
5. Vecus zarus un PR neapvieno veselus; pārņem atsevišķus commit uz aktuālā `main`.

Jauna moduļa minimums:

1. Ieraksts `routeFamily.tools` un esošā zīme no `apps/family/brand-assets`.
2. Kopīgā galvene, kājene, izvēlne, valoda, tēma un versija.
3. Dati `route-suite:v1:` vārdtelpā ar pārbaudi, sinhronizācijas noteikumu un dzēšanu.
4. Uzdevuma un rezultāta formāts ar versiju, aktivitātes un grupas pārbaude, rezultāta bloks RouteMaster lapā «Rezultāti».
5. Dalībnieka skats bez vadītāja daļas un bez pareizajām atbildēm.
6. Mērķēts tests un tēmas dokuments.
7. Scenārijs [lietotāja ceļvedī](docs/USER-GUIDE.md) latviski un angliski.
