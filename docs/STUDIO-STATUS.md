# RouteMap Studio: kur apstājāmies

Šo lapu atjauno kopā ar katru saglabāto soli. Tā ir pietiekama, lai Codex vai cits AI turpinātu bez vecajām sarunām. Noteikumi: [AGENTS.md](../AGENTS.md).

**Atjaunots:** 2026-12-26 09:05 (Rīga). **Stāvoklis:** V5.19.0 ir testa vidē un gaida īpašnieka praktisko aprobāciju. Publiskā versija nav mainīta (5.18.0, dzinējs 0.20.4).

**Testa saite:** <https://routemaster-tests.cadet-latvia.workers.dev> (vajag piekļuves frāzi). Sākumlapā jābūt versijai **5.19.469** (`36432b1`), dzinējs 0.21.0.

## Kur ir darbs

| Repozitorijs | Zars | Kas tur ir |
|---|---|---|
| `virtual-compass-v2` (privāts, dzinējs `engine/`) | `claude/project-thread-j83w82` (testa zars), PR 47 apvienots ar `24d4000` | Kalibrēšana, precizitāte, tikai mērogs, simulētais režģis, plānotājs. Dzinējs `0.21.0` |
| `RouteMaster` | `claude/project-thread-yow1nj` (testa zars), [PR 93](https://github.com/cadet-tools/RouteMaster/pull/93) apvienots ar `36432b1`; `main` paliek `d1198dd` | Studio saskarne: kalibrēšana, tikai mērogs, simulētais režģis, imports, plānotājs. Versija 5.19.0 |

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

## Kas izdarīts dzinējā

- Kalibrēšanas logs (Misija un VK2 pieeja, V2 PR 44): `matchCalibration` atdod `{pairs, checks, excluded, targetM}` vai `null`. **Agrāk tas bija masīvs.**
- `calibrate(source, pairs, {checks, excluded, targetM})`: kļūda katram punktam, RMSE, lielākā kļūda, stāvoklis `unchecked`, `within` vai `outside` tikai pēc neatkarīgajiem pārbaudes punktiem. Robeža 10 m, maināma; saglabāšanu neaptur. `calibrationAccuracy(source)` un `accuracyVerdict(...)` ir jau saglabātai kartei.
- Tikai mērogs: `measureScale({source, blob, lines, lang, theme})` atver logu (V1 un V2 «1 km pa horizontāli un vertikāli»), `calibrateScale(source, lines)` dod `source.georef: 'scaled'`. Attālumi un druka mērogā ir; koordinātu, azimuta un režģa nav (`leg.angle` ir `null`).
- Simulētais režģis no zara `claude/simulated-grid` (0.21.0-rc3).
- Projekta shēma: v4 ir simulētais režģis (kā jau uzbūvēts zaros), **v5** ir karte tikai ar mērogu. Uzdevumā [ROUTEMAP-CALIBRATION.md](ROUTEMAP-CALIBRATION.md) bija otrādi; mainīts, lai nepārbūvētu gatavo simulāciju.

- Plānotājs: V2 kods pārcelts (`git mv`) uz `engine/plan/`, un V2 to tagad ņem no dzinēja. Studio lieto `travelModes`, `zoneTypes`, `planRoute(project, routeId)`, `planAreas(project)`, `toGpx(project, routeId)`, `readPlanFile(text)` (GPX, V2 plāns un punkti, V1 `mp4pro@1`), `takeFrom(project, from, …)`; kartei `zoneDraft` un `showZone(id)`.
- Shēma **v6** ir lauks `plan`: `timings` (temps, pauze, solis, starts, finiša laiks katram maršrutam) un `zones`. Noklusētos laikus neglabā; tukšu plānu izņem.

## Kas izdarīts Studio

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

Nav pārņemts: V1 maršruts pa ceļiem (OSRM) un augstuma profils. Tiem vajag ārējus serverus, kas saņemtu maršruta punktus; to izlemj īpašnieks (L12). V2 mapes un birkas plāniem nav pārņemtas, jo Studio karšu bibliotēkai to nav. V2 plāna faila eksporta nav, jo visu glabā `.routemap`.

## Pārbaudes

- Dzinējs 0.21.0-rc4: 108 no 108 vienības testiem, 93 no 93 pārlūka testiem (Chromium, izdomātas kartes). Pēc tam pievienoti tikai `placeToImage`, `renderAsset` eksports un kļūda `locked-file`.
- RouteMaster ar šo dzinēju (Chromium, serveris imitēts): `routemap-store`, `routemap-contract`, `map-calibrate` (dators un telefons, ar importu), `routemap-ui`, `routemap-print-ui`, `routemap-print-simulated`, `map-simulated-ui`, `map-same-version`, `map-to-grade`, `map-flow`, `map-remote`, `map-context`, `sim-grid-path`, `sim-grid-flow`, `sim-grid-remote`, `write-map-panel`.
- Plānotājs: dzinējs 125 no 125 vienības un 78 no 78 pārlūka testiem; V2 plāna un punktu pārlūka testi pēc koda pārcelšanas izdevās. RouteMaster: jauns `tests/map-plan.cjs` (dators un telefons, īstais dzinējs), atkārtoti `routemap-ui`, `routemap-store`, `routemap-contract`, `map-integration`, `map-simulated`, `map-simulated-ui`, `map-to-grade`, `map-context`, `sync-merge`.
- Beigās ar dzinēja 0.21.0 kodu: `map-mgrs`, `map-nav`, `map-group`, `map-same-version`, `routemap-print-ui`, `routemap-print-simulated`, `map-calibrate` (trīs reizes vienlaikus), `map-remote`, `map-flow`, `sim-grid-path`, `sim-grid-flow`, `sim-grid-remote`, `write-map-panel`, `write-map-choice`, `write-map-none`, `write-simulation`. V2: `app`, `calibration`, `touch`, `stability`, `pdf-detail`, `standalone`, `workspace`, `web`.
- Pirms izvietošanas vēlreiz ar gala kodu (`925c656`, dzinējs `d696c2b`): dzinējs 125 no 125 vienības un 94 no 94 pārlūka testi, dzinēja būve sakrīt ar `engine.lock.json`; RouteMaster 6 ātrie un 19 pārlūka testi.
- Izvietošana ([51912280179](https://github.com/cadet-tools/RouteMaster/actions/runs/51912280179)): sekmīga; vides failu un ieejas pārbaude, septiņi pārlūka ceļi izvietotajā vidē un ceļš ar testa Apps Script izgāja. Kalibrēšana, plānotājs un simulētais režģis izvietotajā vidē atsevišķi nav izieti, tikai lokāli ar to pašu kodu.
- Nav pārbaudīts: Firefox un WebKit, īsts telefons, īsti skenējumi, PDF ar paroli, īsti karšu serveri, papīrs.

## Zināmās problēmas

- `write-map-panel`, palaists vienlaikus ar citiem pārlūka testiem, reizēm nepaspēj; viens pats iziet.
- Dzinējs 0.21.0 un `engine.lock.json` sakrīt; būvei ROUTE_MAP_ENGINE_UNPINNED vairs nevajag.
- Karti no adreses var ielādēt tikai tad, ja vietne to atļauj (CORS); citādi Studio lūdz failu lejupielādēt. Starpniekserveri neliek.

## Nākamais solis

1. Testa versija: **izdarīts** 2026-12-26. Turpmākie labojumi: vispirms V2 zars `claude/project-thread-j83w82`, tad RouteMaster `claude/project-thread-yow1nj`. Katrs push šajos zaros izvieto testa vidi (dokumentācijai RouteMaster lieto `[skip ci]`), tāpēc labojumus krāj un izvieto kopā.
2. **Tagad:** īpašnieka praktiskā aprobācija pēc saraksta zemāk; atrasto labo šajā pašā posmā.
3. Tikai ar īpašnieka atļauju: apvienošana ar `main` jeb publicēšana ([RELEASE.md](RELEASE.md)). Citus Route moduļus pirms tam nesāk.

## Kas jāpārbauda praktiski

1. **Karte no attēla un tā paša apvidus PDF:** ielikt failu, saskaņot 4 līdz 6 vietas, pievienot vismaz 2 pārbaudes punktus. Katram kļūda līdz 10 m; ar apzināti nepareizu punktu jābūt brīdinājumam, un karti tik un tā var saglabāt.
2. **Tikai mērogs:** citam attēlam nomērīt 1 km nogriezni. Attālumi der, koordinātu nav.
3. **Simulētais režģis:** karte 1:5 000 ar 1:25 000 režģi un izdomātiem numuriem; uzdevums līdz vērtējumam.
4. **Plānotājs:** temps, pauze, starts, «finišā līdz», zona pāri maršrutam, GPX eksports.
5. **Atkārtota izmantošana:** jaunā kartē paņemt punktus un maršrutu no iepriekšējās; atvērt GPX vai vecu V1 vai V2 failu.
6. **Druka 1:25 000, 100 %:** 1 km kvadrāts ir 4 cm.
7. **Telefons:** 1. un 4. punkts īsā veidā.
8. **Vecās kartes un kartītes:** atveras un strādā kā līdz šim.
