# RouteMap Studio: kur apstājāmies

Šo lapu atjauno kopā ar katru saglabāto soli. Tā ir pietiekama, lai Codex vai cits AI turpinātu bez vecajām sarunām. Noteikumi: [AGENTS.md](../AGENTS.md); pārņemšana un piekļuves: [HANDOVER.md](HANDOVER.md), kartītes `handover/routemap-studio.json` un `routemaster.json`.

**Atjaunots:** 2026-12-30. **Stāvoklis:** īpašnieks aizpildīja īso aprobāciju (5.19.490) ar lēmumu «Vispirms jāizlabo»; atkārtotajā pārbaudē (5.19.503) seši soļi ir «Labi», divi labojumi un noteicēja skalas ir 5.19.505, logo un avota uzraksti kartē ir 5.19.507. Pēdējā īsā pārbaude (5.19.507) ir izpildīta, visi četri soļi «Labi»; tās piezīmes (zonas drukā, laukumu redzamība) ir 5.19.508, noteicēja skala pēc kartes mēroga ir 5.19.509. **5.19.510** (dzinējs 0.37.0): jebkurš mērogs un noteicējs, noteicēja izvēle RouteCards un RouteWrite, noteicēja un lineāla jaunais izskats; gaida īpašnieka pārbaudi. Publiskā versija nav mainīta (5.18.0, dzinējs 0.20.4).

**Pašreiz (2026-12-30): kopīgā integrācija notiek zarā `integration/2027-01`** (īpašnieka atļauja 2026-12-30), sava testa vide <https://routemaster-integration-tests.cadet-latvia.workers.dev>. Stāvoklis un nākamais solis: `handover/integration.json` un `docs/INTEGRATION-PLAN.md` **tajā zarā**. Šis zars un Studio testa vide paliek uz 5.19.536 ar dzinēju 0.41.1; Studio labojumus dara šeit un ar `git merge` pārņem integrācijas zarā.

**Iepriekš (2026-12-30):** apstiprinātā RouteMaster zīme «R» (starts, finišs, bumbiņa) visur, versija 5.19.524 ([BRANDING](BRANDING.md)). Pēc tam apstiprinātais instrumentu makets ieviests dzinējā (0.40.0, tagad 0.41.1), V2 pilnībā pieslēgta dzinējam un izveidota kopīga pārņemšanas kārtība: [ENGINE](ENGINE.md), versija 5.19.527.

**2026-12-29:** jaunais kompass ar trim skalas veidiem un lietotāja iestatījumiem, izskata panelis arī transportierim, RouteMaster zīme pielāgojas fonam (plāna 1E.), versija 5.19.520, dzinējs 0.39.0 (`a98ce2a`). Pirms tam: kartogrāfiskie apzīmējumi, 1F.1, 5.19.513: [MAP-SYMBOLS.md](MAP-SYMBOLS.md).

**Aprobācija un kļūdu statuss:** kopīgais žurnāls [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100). Studio atbild par S01 līdz S05, M01, A01 un A02. Labojumu tur ieraksta komentārā ar ID, commit, versiju un testiem; ķeksīšus liek tikai īpašnieks. **Nākamais solis:** izlasīt jaunos komentārus un labot; pēc īpašnieka atļaujas integrācija pēc plāna. Jaunus posmus (1F.1b, 1F.2) līdz tam nesāk.

**Kopīgā integrācija (2027-01-01):** visi moduļi un V2 ar dzinēju **0.43.0** ir zarā `integration/2027-01` un kopīgajā testa vidē; kas mainīts: [ENGINE](ENGINE.md), «Kartes ziemeļi», un [WORK-LOG](WORK-LOG.md). Zemāk ir atsevišķā Studio testa vide, kas paliek ar 0.41.1.

**Testa saite:** <https://routemaster-tests.cadet-latvia.workers.dev> (vajag piekļuves frāzi). Sākumlapā jābūt versijai **5.19.536**, dzinējs 0.41.1. V2: `/v2/`.

## Kur ir darbs

| Repozitorijs | Zars | Kas tur ir |
|---|---|---|
| `virtual-compass-v2` (privāts, dzinējs `engine/`) | `claude/project-thread-j83w82` (testa zars), PR 47 apvienots ar `24d4000` | Viss, kas uzskaitīts zemāk. Vidē `0.41.1` (`0b9115e`), kandidāts `0.42.0` (`7767c94`) |
| `RouteMaster` | `claude/project-thread-yow1nj` (testa zars), [PR 93](https://github.com/cadet-tools/RouteMaster/pull/93) apvienots ar `36432b1`; `main` ir `067201a`: pēc `d1198dd` tur ir tikai dokumentācija ([PR 95](https://github.com/cadet-tools/RouteMaster/pull/95)) | Studio saskarne un lietotāja ceļvedis. Testa versija 5.19.536 |

## Kopīgā kārtība no 2026-12-28

Avots: [PR 95](https://github.com/cadet-tools/RouteMaster/pull/95), `main` zara `AGENTS.md`, `docs/RELEASE.md`, `docs/TEST-ENV.md`, `docs/ROUTE-ROADMAP.md`. Šajā zarā tas vēl nav apvienots: `main` neapvieno un zaru nepārbāzē, līdz īpašnieks sāk integrāciju. Līdz tam šajos četros failos spēkā ir `main` teksts.

- Cloudflare ir Workers Paid: 100 000 pieprasījumu dienā vairs nav robeža. GitHub Actions kvota ir atsevišķa.
- RouteMaster paliek publisks. Dzinēja pirmkods un būve paliek privātajā repozitorijā; pārcelšana atlikta.
- Studio dod datus RouteGo: karti, maršrutu un punktus. Kopīgos laukus tikai pievieno, vecos lasa tālāk. Nesavietojamu izmaiņu vispirms apraksta [ROUTE-DATA-CONTRACTS.md](ROUTE-DATA-CONTRACTS.md) un saskaņo.
- Citu aģentu zarus un testa vides neaiztiek. RouteGo ir zarā `claude/project-thread-ul0i95` ar savu testa vidi. Tā [PR 94](https://github.com/cadet-tools/RouteMaster/pull/94) mērķis ir Studio testa zars `claude/project-thread-yow1nj`, tāpēc to apvieno tikai integrācijas posmā.

Studio dati kopš 5.19.505: `grid.reader` drukas iestatījumā (25000, 50000 vai 100000) ir noteicēja skala, ar kuru lapu mēra; nav obligāts, bez tā ir 25000.

Kopš 5.19.507 visas kartes rāda avota zīmes (logo un mazus uzrakstus), ko nosaka `routeMapParticipant.marks()`. Projekta un publicētās kartes dati nav mainīti. Licencēšanas modelis: [ACCOUNTS-LICENSING](ACCOUNTS-LICENSING.md), 5. sadaļa.

Studio dati kopš 5.19.471: `grid.within` drukas iestatījumā (`map` vai `area`) nav obligāts; ja tā nav, režģis iet līdz lapas rāmim.

Dzinēju tagad pārņem pēc [ENGINE](ENGINE.md); jaunākais ir 0.41.1.

## Dzinējs 0.37.0: gatavs pārņemšanai citos moduļos

Paziņojums RouteTools, RouteDemo un RouteGo: dzinējs ir zaros `claude/project-thread-j83w82` un `claude/project-thread-ahz3y2`. Pārņem integrācijas posmā, kad to sāk īpašnieks; citu zari nav aiztikti.

- **Jauns:** `mapEngine.scales` (mērogi, noteicēji, saderība, simulētais režģis, drukas skaitļi), `createInstruments(map, { reader })`, `tools.setReader`, `tools.setLook`, `tools.look`, `mapEngine.createLookPanel`, `mapEngine.lookIds`. Piemēri: `engine/README.md`.
- **Vecais strādā tālāk:** `checkInstruments`, `simulations`, `createInstruments` bez `reader`, saglabātās kartes un drukas iestatījumi.
- **Jāzina:** noteicējam un lineālam visos moduļos mainās izskats. Karte ar neparastu mērogu pāri vecākā dzinējā neatveras.
- Datu lauki: [ROUTE-DATA-CONTRACTS](ROUTE-DATA-CONTRACTS.md). Principi: [ARCHITECTURE](ARCHITECTURE.md), 2. sadaļa.

Ārpus Studio 5.19.510 mainīja: `apps/tools/map-choice.js` un `workspace.js` (vadītāja izvēle un tās kopija uzdevumā), `apps/write-map/panel.js` (noteicējs ievēro izvēli, poga «Izskats»), `apps/guide` (pamācība). Vecie uzdevumi bez jaunā lauka strādā kā līdz šim. RouteCheck un serveris nav mainīti: attāluma pielaide tur ir `mērogs × mm / 1000` un der jebkuram mērogam.

**Nākamais:** īpašnieka apstiprinājums interaktīvajam maketam D (plāna 1E.) un pārbaude, tad pirmās piecas funkcijas no īpašnieka saraksta.

## Īpašnieka uzdevums (2026-12-26)

Visas Studio pamatfunkcijas vienā ciklā, secīgi, tad **viena** kopīga praktiskā aprobācija un viena testa versija. Pēc katra posma saglabāt GitHub. Neprasīt aprobāciju pa posmiem, ja nevajag būtisku lēmumu. Pārņemt esošo, nevis būvēt no jauna. Publisko vidi nemainīt; citus Route moduļus vēl nesākt.

| Nr. | Posms | Stāvoklis |
|---|---|---|
| 1 | PDF un attēlu imports no V1, V2 un Studio | gatavs, pārbaudīts automātiski |
| 2 | Mēroga kalibrēšana un ģeogrāfiskā piesaiste ar precizitātes kontroli | gatavs, pārbaudīts automātiski |
| 3 | Simulētais mācību režģis | gatavs, pārbaudīts automātiski |
| 4 | Maršrutu plānotājs no V1 un V2 (tempi, pauzes, punkti, imports, eksports) | gatavs, pārbaudīts automātiski |
| 5 | Kontrolpunktu, karšu un maršrutu atkārtota izmantošana | gatavs, pārbaudīts automātiski |
| 6 | Druka, RouteCards un RouteWrite saglabāti | gatavs, pārbaudīts automātiski ar jauno dzinēju |
| 7 | Dzinēja saskarnes un to apraksts RouteTools, RouteDemo, RouteGo, RouteLab | gatavs: `engine/README.md`, sadaļa «Kas kuram modulim vajadzīgs» |

## Īpašnieka aprobācija 2026-12-27 (5.19.483): «Vispirms jāizlabo»

| Punkts | Piezīme | Izdarīts |
|---|---|---|
| A3 | Studio galvenē nav tēmas pogas | saules un mēness poga; telefonā arī kartes meklētājā |
| E4 | Simulācijas zīme aizsedz koordinātu skaitļus | zīme ir savā joslā, karte sākas aiz tās |
| E4 | Režģa apgriešanu grūti atrast | kartes meklētājs atrod arī funkcijas |
| E4, F1 | Vajag visus mērogus, ne tikai 1:5 000 | «Īstais mērogs» un «Uzdevumā kā»; drukā jebkurš lapas mērogs |
| E5 | Kartē nevar mainīt režģa krāsu | «Noformējums» → «Režģa krāsa», arī drukai |
| H1 | Maršrutam maz iespēju, ņemt no V1 un uzlabot | ceļš pa ceļiem un takām, pagriezieni, augstuma grafiks, laiks ar kāpumu, GPX, secība velkot |
| H4, J1 | Karte drukā uzreiz jācentrē; šaura karte guļus lapā | karte lapas vidū; lapas virziens pēc kartes formas |
| H4 | Animētas bultiņas, kas pazūd pēc pakustināšanas | izdarīts |
| Citas | Ceļvedis vienmēr Pārskatā un moduļos | lauks Pārskatā, poga «Ceļvedis» visos rīkos |

Labošanas laikā prasīts papildus un izdarīts: grafiks kā V1 kopējās tēmas krāsās; kartes pogas, mēroga josla un paziņojumi tēmas krāsās; paziņojums neaizsedz kartes nosaukumu; drukas pogas grupās «Izdruka», «Kustināt», «Mērogs», «Pārvietot»; saraksts ar to, kā [citiem plānotājiem ir, bet Studio vēl nav](ROUTE-PLANNING-GAPS.md).

Pēc 5.19.489 īpašnieks piezīmēja vēl četras lietas; izdarītas versijā 5.19.490:

| Piezīme | Izdarīts |
|---|---|
| Maršrutā nav augstuma un citu grafiku | paneļa augšā «Augstums», «Stāvums», «Posmi» |
| Mainot veidu, kartē tikai taisne | ceļš parādās uzreiz pēc veida izvēles un atjaunojas pēc punktu maiņas |
| Rokturis starp karti un paneli kā RouteWrite | ir Studio un drukā, ar pulsāciju; telefonā maina augstumu |
| Kas kontrolē sarkano raustīto līniju | ķeksītis «Rādīt arī taisnes starp punktiem»; ar atrastu ceļu tās ir paslēptas |

Īsā aprobācija (5.19.490), izlabots versijā 5.19.492:

| Solis | Piezīme | Izdarīts |
|---|---|---|
| 1 | Kalibrējot meklētajai vietai nav marķiera | tā pati adata, kas Studio kartē |
| 3 | Vajag izslēgt taisnes un maršruta līnijas | «Noformējums» → «Līnijas kartē» |
| 4 | Nav skaidrs, ko maina rokturis | uzraksts pie roktura |
| 5 | Savu A4 karti nevar izdrukāt, «neietilpst» | lapa redzama vienmēr; «Visa karte lapā» |
| 6 | Simboli, kas mērogojas, ir milzīgi un nav regulējami | «Izmērs kartē» un «Līnijas biezums» blakus ķeksītim |
| 6 | Vai atbildes ir pareizas | sakrīt ar publisko versiju |
| 7 | Telefonā gluko tālummaiņa | divi pirksti vairs nepalielina visu lapu |
| 8 | Ceļvedis nepiedāvā kartīti no kartes un maršruta noņemšanu | abi ir |

Piezīmes par 5.19.492, izlabots versijā 5.19.496:

| Piezīme | Izdarīts |
|---|---|
| «Visa karte lapā» samazina režģi, noteicējs neder | paziņojums ar variantiem; režģi pielāgo lapai, kvadrāts 4 cm |
| Rīkam situācija jāparāda un jāpaskaidro | katram variantam shēma un paša karte, ko pārslēdz ar bultām |
| Vai koordinātas var atbilst dabai | variants «Visa karte, īstās koordinātas», līnijas ar 3 cipariem |
| Kartei ir bezjēdzīgas tukšas malas | «Apgriezt karti» kreisajā joslā, «Noformējumā», «Slāņos» un drukā; atsevišķi no režģa laukuma |

Aprobācijā par 5.19.496 konstatēts, izlabots versijā 5.19.503:

| Kas notika | Kā ir tagad |
|---|---|
| Jauna izdruka nelielai savai kartei sākas 1:25 000, karte lapā ir ap 5,6 × 3,2 cm, un paziņojuma nav | sākt ar mērogu, kurā karte aizpilda lapu un kvadrāts ir 4 cm; paziņojumu rādīt arī tad, ja karte aizņem mazu daļu lapas |
| «Visa karte lapā» izvēlas 1:6900, kvadrāts ir 29 mm; blakus poga «Iestatīt mērogu 1:25 000» atgriež mazo karti | «Visa karte lapā» uzreiz piedāvā variantus, kuros noteicējs der; pogu 1:25 000 nerādīt, ja karte tad kļūst sīka |
| «Visa karte lapā» ietilpina arī faila baltās malas | pirms tam piedāvāt apgriezt atrastās tukšās malas |
| Nav saprotams, kāpēc režģis ir tikai uz kartes | režģis un skaitļi ir pie lapas rāmja; citādi izvēlas pie «Režģis ir» |
| Variantu logu aizver ar krustiņu un vairs nevar atrast | atveras katru reizi, kad ieej drukā un karte neder; poga «Pielāgot karti lapai» virs lapas |
| Variantu logā «Tava karte» ir tikai režģis | logs sagaida kartes failu |
| Paskaidrojumi izmētāti pa lapu | visi aiz pogas «Padomi»; uzspiežot parāda darbībā |
| Dzeltens brīdinājums par drukas tiesībām traucē | noņemts |
| Līniju numuri jaukti: 10, 102, 104, 11 | vienā izdrukā visiem numuriem vienāds ciparu skaits: 100, 102, 104, 110 |

Neaizpildīts vai izlaists: C8–C10, D1, D2, E1, F3–F6, G1–G5, H5, I1–I3, L1–L4, M2–M4 un viss ceļveža bloks N1–N15.

## Īpašnieka piezīmes aprobācijā (2026-12-26)

| Piezīme | Stāvoklis |
|---|---|
| Koordinātu ievade kā vienīgais redzamais veids ir neērta; to paturēt kā manuālo | izdarīts: «Ar koordinātām» |
| Vajag VK2 veidu: visi punkti vienā, tad otrā kartē | izdarīts: «Pa vienai kartei» |
| Vajag Misija veidu: dalīts ekrāns, tad savienot | izdarīts: «Abas kartes blakus», «Savienot kartes» |
| Veidu jāvar mainīt jebkurā brīdī, ne tikai sākumā | izdarīts: pārslēgs ir gan logā, gan koordinātu panelī |
| Dalīto ekrānu jāpamana uzreiz, plūsma jāsakārto | izdarīts: izvēle atveras pati pēc kartes ielikšanas |
| Drukas daļā nav testa lapu mērīšanai, printeri nevar iestatīt | izdarīts: «Printera testa lapas» drukas daļā un RouteMap sākumā |
| Uz kartēm visur vajag sarkanu kursoru, arī kalibrējot | izdarīts dzinējā: visām kartēm, arī RouteWrite |
| Pēc kalibrēšanas redzama tikai sava karte; nevar ieslēgt tiešsaistes karti un mainīt caurspīdību | izdarīts: «Slāņi» arī savai kartei; pēc kalibrēšanas ieslēgts uzreiz |
| Drukā, velkot karti, kustas visa lapa un pārlec atpakaļ; vajag arī tālummaiņu | izdarīts: lapa stāv, karte ar režģi un numuriem kustas rāmī; mērogu maina rullītis, pogas − un + vai divi pirksti |
| Pārvietojums drukā jāietekmē arī «Karte», bet jāprasa, vai saglabāt; varbūt to vajag vienu reizi | izdarīts: jautājums virs lapas, «Saglabāt kartē» vai «Nē, tikai šai izdrukai» |
| Slēdzis: kustināt un tuvināt visu lapu vai tikai karti tajā | izdarīts: «Kustināt: Karti / Lapu» |
| Karti bez punktiem joprojām nevar izdrukāt, ja tā tikko izveidota un nav pakustināta | izdarīts: lapas vidus vienmēr ir kartes vidus; punktus likt nevajag |
| Lokālai kartei jāvar nogriezt lieko režģi (simulēto un īsto) | izdarīts: «Režģis» → «Nogriezt lieko režģi», kaste ar velkamām malām; darbojas arī drukā un dalībnieka kartē |
| Kāpēc lokālajā kartē režģis ir citāds nekā tiešsaistes kartē | cēlonis atrasts un novērsts: no 4 punktiem kalibrēšana drīkstēja karti sašķiebt. Agrāk kalibrētai kartei: «Kalibrēt» → «Saglabāt kalibrēšanu» |
| Karti nevar izdrukāt bez kontrolpunktiem | kļūda, salabota: lapas vidu noteica tikai pēc maršruta punktiem |
| Darba laikā jāvar nomainīt lokālo karti | izdarīts: «Mainīt karti» rīkjoslā, telefonā «Slāņi» → «Nomainīt karti» |
| Jāvar izslēgt īstās koordinātas, ja kartē jau ir simulētās | izdarīts: «Izslēgt īstās koordinātas» logos «Režģis» un «Slāņi» |
| Uz savas kartes režģi neuzliek | kļūda, salabota: līnijas bija zem kartes attēla, redzami bija tikai numuri |
| Noformējumā bez punktiem nav pieejas režģim un pārējam | izdarīts: režģis, slāņi, punktu krāsas un izmērs jau bez punktiem |
| Uzraksts «false» joslā «Kartē vēl nav punktu» | kļūda, salabota |
| RouteMap Studio nav kājenes | izdarīts: sākumā un datorā arī darba skatā |

## Kas izdarīts dzinējā

- 0.28.0: shēma v7 (`look.gridColor`, `plan.paths`); visi simulētā režģa mērogu pāri (`simulations()`); simulētā lapa jebkurā mērogā; ceļa slānis ekrānā un drukā; simulācijas zīme savā joslā; savas kartes vidus drukā; `placeToLatLng`.
- 0.27.0: `renderPreview(…, { moving: true })` vilkšanai un tālummaiņai lapā; `viewAt` – redaktora skats drukas lapas vietai un mērogam.
- 0.26.0: režģa laukums (`gridFrame`, `setGridArea`); kalibrēšana no 4 punktiem pēc noklusējuma bez šķiebuma (`calibration.fit`).
- 0.25.1: drukas teritorija bez punktiem ir savas kartes vidus vai pēdējais skats; bez maršruta – visi punkti.
- 0.25.0: `replaceSource` un `sameShape`: savas kartes maiņa, punktiem paliekot savās vietās.
- 0.24.0: `createMap`/`update` ar `under` rāda tiešsaistes karti zem kalibrēta attēla (`map/online-under.js`); attēls ir savā līmenī zem režģa; `matchCalibration` atdod `layerId`.
- 0.23.1: sarkanie kursori visām kartēm (`map/map.css`, `--vce-cur-…`); agrāk tie bija tikai Studio stilā.
- 0.23.0: `planPrinterTest`, `printerTestSizes`, `checkPrinter`; `renderPdf` pieņem vairākus plānus un liek tos vienā PDF.
- 0.22.0: `matchCalibration` saņem `method` (`split` vai `steps`), `waiting` (punkti, kas ir tikai savā kartē) un `manual` (rāda «Ar koordinātām»). Ja izvēlas koordinātas, atbildē ir `next: 'coordinates'` un `waiting`. Bez jaunajiem laukiem viss strādā kā agrāk, tāpēc V2 lapa nav mainīta.

- Kalibrēšanas logs (Misija un VK2 pieeja, V2 PR 44): `matchCalibration` atdod `{pairs, checks, excluded, targetM}` vai `null`. **Agrāk tas bija masīvs.**
- `calibrate(source, pairs, {checks, excluded, targetM})`: kļūda katram punktam, RMSE, lielākā kļūda, stāvoklis `unchecked`, `within` vai `outside` tikai pēc neatkarīgajiem pārbaudes punktiem. Robeža 10 m, maināma; saglabāšanu neaptur. `calibrationAccuracy(source)` un `accuracyVerdict(...)` ir jau saglabātai kartei.
- Tikai mērogs: `measureScale({source, blob, lines, lang, theme})` atver logu (V1 un V2 «1 km pa horizontāli un vertikāli»), `calibrateScale(source, lines)` dod `source.georef: 'scaled'`. Attālumi un druka mērogā ir; koordinātu, azimuta un režģa nav (`leg.angle` ir `null`).
- Simulētais režģis no zara `claude/simulated-grid` (0.21.0-rc3).
- Projekta shēma: v4 ir simulētais režģis (kā jau uzbūvēts zaros), **v5** ir karte tikai ar mērogu. Uzdevumā [ROUTEMAP-CALIBRATION.md](ROUTEMAP-CALIBRATION.md) bija otrādi; mainīts, lai nepārbūvētu gatavo simulāciju.

- Plānotājs: V2 kods pārcelts (`git mv`) uz `engine/plan/`, un V2 to tagad ņem no dzinēja. Studio lieto `travelModes`, `zoneTypes`, `planRoute(project, routeId)`, `planAreas(project)`, `toGpx(project, routeId)`, `readPlanFile(text)` (GPX, V2 plāns un punkti, V1 `mp4pro@1`), `takeFrom(project, from, …)`; kartei `zoneDraft` un `showZone(id)`.
- Shēma **v6** ir lauks `plan`: `timings` (temps, pauze, solis, starts, finiša laiks katram maršrutam) un `zones`. Noklusētos laikus neglabā; tukšu plānu izņem.

## Kas izdarīts Studio

- Kalibrēšanas veida izvēle (`apps/map/editor.js`: `choosing()`, `chooser()`, `calibrationWays()`, `setByHand()`, `matchOnline(method)`). Kājeni būves skripts ņem no `apps/family/family.js` uz `routemap/footer.js`.

- Kalibrēšana: pārbaudes punkti, izslēgšana, robeža, RMSE un lielākā kļūda, brīdinājums pirms nodošanas. Karte tikai ar mērogu: attālumi un druka ir, koordinātu nav.
- Dalībnieka kopijā no kalibrēšanas nonāk tikai `grid`, `pairs`, `residualM` (vai `lines`); pārbaudes punkti un robeža paliek pie vadītāja.
- Imports (`apps/map/ui.js`, `newMap()`): faila izvēle, nomešana ar peli, karte no https adreses, PDF lapas izvēle ar lapu skaitu, priekšskatījums, nosaukums no faila, atsevišķs teksts PDF ar paroli.
- Plānotājs (`apps/map/plan.js`, sadaļa «Maršruts»): pārvietošanās veids, ātrums, pauzes, soļi, starts, «finišā līdz» ar rezervi un vēlāko startu, laiku tabula, zonas ar šķērsojuma brīdinājumu, GPX un Excel tabula. Plāns ir tikai vadītājam; dalībnieka kartē tā nav. Drukā zonas ir vadītāja kartē, dalībnieka kartē tikai, ja ieslēdz.
- Atkārtota izmantošana (`takePoints()` failā `ui.js`): punktus, maršrutus un zonas ņem no faila vai citas saglabātas kartes, pieliek klāt vai aizstāj. Jaunu glabātuves ierakstu nav, tāpēc Drive sinhronizācija nav mainīta.

## Pārņemtais

| Avots | Kas |
|---|---|
| V2 PR 44 (`cef2fb4`, `9add603`), Misija un VK2 | Saskaņošanas logs, pārklājums, punktu fails |
| RouteMaster PR 71, tikai `5b2ce6f` | Kalibrēšana Studio redaktorā |
| V1 `12-precision-calibration.js`, V2 `instruments/local-km.js` | 1 km mērījums divos virzienos |
| V2 PR 43, PR 42 | Simulētais režģis ekrānā un drukā |
| V2 `modules/plan`, V1 maršrutu faili | Laiku aprēķins, zonas, GPX un plāna failu lasīšana |

V1 ceļš un augstuma profils pārņemts 0.28.0 / `apps/map/path.js`; serveri ir `routing.openstreetmap.de` un `api.open-meteo.com`. V2 mapes un birkas plāniem nav pārņemtas, jo Studio karšu bibliotēkai to nav. V2 plāna faila eksporta nav, jo visu glabā `.routemap`.

## Pārbaudes

- Dzinējs 0.21.0-rc4: 108 no 108 vienības testiem, 93 no 93 pārlūka testiem (Chromium, izdomātas kartes). Pēc tam pievienoti tikai `placeToImage`, `renderAsset` eksports un kļūda `locked-file`.
- RouteMaster ar šo dzinēju (Chromium, serveris imitēts): `routemap-store`, `routemap-contract`, `map-calibrate` (dators un telefons, ar importu), `routemap-ui`, `routemap-print-ui`, `routemap-print-simulated`, `map-simulated-ui`, `map-same-version`, `map-to-grade`, `map-flow`, `map-remote`, `map-context`, `sim-grid-path`, `sim-grid-flow`, `sim-grid-remote`, `write-map-panel`.
- Plānotājs: dzinējs 125 no 125 vienības un 78 no 78 pārlūka testiem; V2 plāna un punktu pārlūka testi pēc koda pārcelšanas izdevās. RouteMaster: jauns `tests/map-plan.cjs` (dators un telefons, īstais dzinējs), atkārtoti `routemap-ui`, `routemap-store`, `routemap-contract`, `map-integration`, `map-simulated`, `map-simulated-ui`, `map-to-grade`, `map-context`, `sync-merge`.
- Beigās ar dzinēja 0.21.0 kodu: `map-mgrs`, `map-nav`, `map-group`, `map-same-version`, `routemap-print-ui`, `routemap-print-simulated`, `map-calibrate` (trīs reizes vienlaikus), `map-remote`, `map-flow`, `sim-grid-path`, `sim-grid-flow`, `sim-grid-remote`, `write-map-panel`, `write-map-choice`, `write-map-none`, `write-simulation`. V2: `app`, `calibration`, `touch`, `stability`, `pdf-detail`, `standalone`, `workspace`, `web`.
- Pirms izvietošanas vēlreiz ar gala kodu (`925c656`, dzinējs `d696c2b`): dzinējs 125 no 125 vienības un 94 no 94 pārlūka testi, dzinēja būve sakrīt ar `engine.lock.json`; RouteMaster 6 ātrie un 19 pārlūka testi.
- Izvietošana ([51912280179](https://github.com/cadet-tools/RouteMaster/actions/runs/51912280179)): sekmīga; vides failu un ieejas pārbaude, septiņi pārlūka ceļi izvietotajā vidē un ceļš ar testa Apps Script izgāja. Kalibrēšana, plānotājs un simulētais režģis izvietotajā vidē atsevišķi nav izieti, tikai lokāli ar to pašu kodu.
- Pēc kalibrēšanas pārkārtošanas (dzinējs 0.22.0): dzinējs 125 no 125 vienības, 97 no 97 pārlūka testi un V2 `calibration` 17 no 17. RouteMaster: `map-calibrate` (dators un telefons), `map-mgrs`, `map-to-grade`, `routemap-ui`, `map-plan`, `map-simulated-ui`, `map-context`, `map-nav`, `map-group`, `map-same-version`, `routemap-print-ui`, `routemap-contract`, `routemap-store`, `map-integration`. Skati apskatīti latviski un angliski, gaiši un tumši, datorā un telefona izmērā.
- Vilkšana un tālummaiņa drukas lapā: `map-print-hand` (dators ar peli un rullīti, telefons ar vienu un diviem pirkstiem). **Nav pārbaudīts īstā telefonā.**
- Režģis savā kartē (dzinējs 0.26.0): `map-grid-truth` kalibrē karti ar iedrukātām patiesām līnijām, klikšķiem kļūdoties par 1–2 pikseļiem: lielākā nobīde 6,9 m, slīpums 0,24° pret 0,16° tiešsaistes kartē, līnijas taisnā leņķī, drukā 200 m = 40 mm. `map-grid-area` (dators, telefons). **Nav pārbaudīts ar īpašnieka karti.**
- Kartes maiņa (dzinējs 0.25.0): četri vienības testi un `map-replace` (dators, telefons) ar zīmētām kartēm. **Nav pārbaudīta ar īpašnieka kartēm.**
- Tiešsaistes karte zem savas un iedrukātais režģis (dzinējs 0.24.0): dzinējs 129 vienības, 79 `engine.browser`, 20 kalibrēšanas testi. Jaunais dzinēja tests salīdzina vietas ar flīžu adresēm 9° pagrieztai kartei: novirze zem 2 flīzes pikseļiem, arī pēc bīdīšanas un tuvinot. Jauns `map-under` (dators, telefons). **Nav pārbaudīts ar īstiem kartes serveriem un īpašnieka karti.**
- Sarkanais kursors (dzinējs 0.23.1): `matcher` 14 no 14; `tests/map-cursor.cjs` pārbauda visu kartes laukumu Studio, abos kalibrēšanas veidos, pārklājumā (`map-calibrate`) un RouteWrite (`write-map-panel`).
- Printera testa lapas (dzinējs 0.23.0): dzinējs 129 no 129 vienības un 78 no 78 `engine.browser`; jauns `map-printer-test` (dators un telefons, īsts PDF), `routemap-ui`, `routemap-print-ui`, `routemap-print-simulated`, `routemap-store`, `map-same-version`, `map-plan`, `map-integration`. PDF izmērīts 600 punktos collā: H, V, K40 un K20 sakrīt ar īpašnieka lapu līdz 0,05 mm. **Uz papīra nav pārbaudīts.**
- Otrā izvietošana ([51992098588](https://github.com/cadet-tools/RouteMaster/actions/runs/51992098588)): sekmīga, 5.19.471 (`fa13a96`), dzinējs 0.22.0; visi 9 darbi izgāja. Jaunā kalibrēšanas izvēle pārbaudīta tikai lokāli ar to pašu kodu.
- Pēc aprobācijas labojumiem (dzinējs 0.28.0): dzinējs 144 no 144 vienības testiem un 100 pārlūka testi (`matcher` 11. tests vienlaicīgā palaišanā reizēm krīt, atsevišķi 14 no 14). Jauns `tests/map-path.cjs` (dators un telefons, imitēti serveri; vajag īsto dzinēju, tāpēc CI ar aizstājēju to nelaiž). `map-mgrs` un `map-to-grade` arī iziet tikai ar īsto dzinēju. Pārējais: skat. [darbu žurnālu](WORK-LOG.md).
- Nav pārbaudīts: Firefox un WebKit, īsts telefons, īsti skenējumi, PDF ar paroli, īsti karšu serveri, papīrs.

## Zināmās problēmas

- Pārlūka testi, palaisti vairāki vienlaikus ar dzinēja pārbaudi, noslogotā datorā reizēm apstājas pārlūka kļūdas dēļ; tādu testu palaiž vēlreiz atsevišķi.
- Karti no adreses var ielādēt tikai tad, ja vietne to atļauj (CORS); citādi Studio lūdz failu lejupielādēt. Starpniekserveri neliek.
- LĢIA apzīmējumu izmantošana vēl nav saskaņota: bez tā publiski neizdod. 4. izdevuma tilti, iela un ceļš ievalkā bibliotēkā vēl nav ([MAP-SYMBOLS](MAP-SYMBOLS.md), 7.).
- Nav pārbaudīts īstā telefonā un uz papīra: to dara īpašnieks.

## Nākamais solis

1. Īpašnieka atļauja sākt kopīgo integrāciju. Kārtība un priekšdarbi: [INTEGRATION-PLAN](INTEGRATION-PLAN.md).
2. Līdz tam šajā zarā tikai kļūdu labojumi no [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100). Dokumentāciju sūta ar `[skip ci]`; katrs cits push testa zarā izvieto vidi.
3. `main` un publicēšana: tikai ar īpašnieka atļauju ([RELEASE.md](RELEASE.md)).

## Kas jāpārbauda praktiski

**Īsā pārbaude pirms integrācijas (5.19.536):**

1. V2 (`/v2/`) telefonā: kompass, noteicējs, transportieris un lineāls; viens pirksts pārvieto, divi griež; slēdzene notur; bultiņas paliek stūros.
2. Pilns cikls ar karti: Studio → RouteCards (atļautie instrumenti un noteicējs) → RouteWrite telefonā → RouteCheck → RouteMaster. Skaitlis pie «Rezultāti» sakrīt ar lapā redzamo; arhivējot aktivitāti, tas samazinās.
3. RouteCards ceļvedis «Koplietot ar kolēģi», kad kartītei jau ir atvērta nodarbība.
4. Karte ar apzīmējumiem (punkts, līnija, bulta, laukums) un leģendu: druka 1:25 000 100 % mērogā, 1 km kvadrāts ir 4 cm.
5. Viena veca kartīte un viena veca karte atveras kā līdz šim.

**Pilnais saraksts:**

1. **Karte no attēla un tā paša apvidus PDF:** ielikt failu; izvēlei «Kā kalibrēt karti?» jāatveras pašai. Vienu karti kalibrēt «Abas kartes blakus», otru «Pa vienai kartei», pa vidu pārslēgt veidu. Saskaņot 4 līdz 6 vietas, savienot, pievienot vismaz 2 pārbaudes punktus. Katram kļūda līdz 10 m; ar apzināti nepareizu punktu jābūt brīdinājumam, un karti tik un tā var saglabāt.
2. **Tikai mērogs:** citam attēlam nomērīt 1 km nogriezni. Attālumi der, koordinātu nav.
3. **Simulētais režģis:** karte 1:5 000 ar 1:25 000 režģi un izdomātiem numuriem; uzdevums līdz vērtējumam.
4. **Plānotājs:** temps, pauze, starts, «finišā līdz», zona pāri maršrutam, GPX eksports.
5. **Atkārtota izmantošana:** jaunā kartē paņemt punktus un maršrutu no iepriekšējās; atvērt GPX vai vecu V1 vai V2 failu.
6. **Druka 1:25 000, 100 %:** 1 km kvadrāts ir 4 cm.
7. **Telefons:** 1. un 4. punkts īsā veidā.
8. **Vecās kartes un kartītes:** atveras un strādā kā līdz šim.
