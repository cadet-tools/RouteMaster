# Vadītāja moduļu apvienošana vienā RouteMaster darba vidē

Lēmums (2026-12-19): dalījums moduļos nav vērtīgs, ja tas nedarbojas pareizi un vienoti. Vadītāja moduļi tiek sasaistīti vienā vidē. Dalībnieka lietotnes paliek atsevišķas.

Šis dokuments attiecas tikai uz RouteCards un RouteCheck. 6. un 7. solis nav attīstības plāna daļa, un jaunie moduļi uz to negaida ([ROUTE-ROADMAP.md](ROUTE-ROADMAP.md)).

## Kāpēc pakāpeniski

RouteCards un RouteCheck ir pilnas vecā RouteCheck kopijas ar savām glabātuvēm (`routemaster:routecards:…`, `routemaster:routecheck:…`). Uz tām balstās visi vecie QR, saites un rezerves kopijas. Pārrakstīšana vienā reizē apdraudētu datu savietojamību un jau testētās funkcijas. Tāpēc katrs solis saglabā:

- visas esošās adreses (`routecards/`, `routecheck/`, `routewrite/`) un dalībnieku saites;
- datu formātus, glabātuves atslēgas un šifrēšanas robežas;
- patstāvīgo lietošanu bez Master;
- testus (`node baseline/routecheck/tests/run.cjs`, `tests/module-flow.cjs`).

## Soļi

| Solis | Saturs | Stāvoklis |
|---|---|---|
| 1. Vienots izskats | kopīga galvene, kājene, izvēlnes sakļaušana, valoda, tēma, mākonītis, versija | ✅ V5.2–V5.7 |
| 2. Pārejas bez ielādes ekrāna | tajā pašā cilnē starp moduļiem logo netiek rādīts | ✅ V5.7.5 |
| 3. Vienota izvēlne | RouteCards un RouteCheck izvēlnē ir RouteMaster sadaļas un otrs modulis ar kontekstu; Master izvēlnē ir moduļu sadaļas | ✅ V5.9.0 |
| 4. Rezultāti un darbības no Master | rezultātu tabula, posmu detaļas, apstiprināšana, pārkārtojums, CSV, atzīmēšana vairākiem | ✅ V5.8–V5.9 |
| 5. Kopīgs datu slānis | viena `routeData` API Master un rīkiem (aktivitātes, uzdevumi, darbi, rezultāti) virs esošajām atslēgām; tieša lasīšana no `localStorage` tiek aizstāta ar API | ✅ V5.9.5 (Master tabulas un iesūtne, rīku darbu skaits, meklētājs; vecie rīku iekšējie lasījumi paliek) |
| 6. Moduļu skati Master iekšā | Master maršruts `#cards/…` un `#check/…` rāda RouteCards/RouteCheck skatus bez lapas maiņas, tos pašus, kas patstāvīgajās adresēs | nākamais — nav sākts |
| 7. Viens vadītāja ieejas punkts | `routecards/` un `routecheck/` atveras kā Master skati; patstāvīgais režīms paliek kā iestatījums | pēc 6. soļa un reālas lietošanas pārbaudes |

Katram solim ir savs PR ar pilnu regresiju un pārbaudi lietotāja skatā. Dalībnieka saites un QR kodi netiek mainīti.
