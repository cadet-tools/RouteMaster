# RouteMaster

RouteMaster ir Route saime: vienota platforma topogrāfijas un orientēšanās uzdevumiem. Vadītājs sagatavo karti un maršruta kartīti, dalībnieks to izpilda klātienē vai attālināti, un vadītājs saņem, pārbauda un apstiprina rezultātu.

| Rīks | Adrese vietnē | Uzdevums |
|---|---|---|
| RouteMaster | `/` | Aktivitātes, grupas, dalībnieki, iesniegumi, incidenti, rezultāti, sinhronizācija |
| RouteMap Studio | `/routemap/` | Kartes, kontrolpunkti, maršruti, karšu druka, nodošana RouteCards |
| RouteCards | `/routecards/` | Maršruta kartītes, vērtēšana, uzdevumu sākšana |
| RouteWrite | `/routewrite/` | Dalībnieka darba vide; konts nav vajadzīgs |
| RouteCheck | `/routecheck/` | Darbu atšifrēšana, vērtēšana, rezultātu izsniegšana |
| RoutePlay | `/routeplay/` | Dalībnieka vide distancēm dabā. Izstrādāta zarā, gaida aprobāciju ([stāvoklis](docs/ROUTEPLAY-STATUS.md)) |
| RouteGo | `/routego/` | Distances dabā: KP zīmes, atzīmes ar QR vai GPS, rezultāti. Izstrādāts zarā, gaida aprobāciju ([stāvoklis](docs/ROUTEGO-STATUS.md)) |
| RouteLab | `/routelab/`, vadītājam `/routelab-lead/` | Topogrāfijas treniņi. Izstrādāts, gaida aprobāciju ([stāvoklis](docs/ROUTELAB-STATUS.md)) |
| RouteTools, RouteDemo | – | Izstrādāti, gaida aprobāciju: instrumenti un kalkulatori, instruktora tāfele ([stāvoklis](docs/ROUTETOOLS-ROUTEDEMO-STATUS.md), [audits](docs/ROUTETOOLS-ROUTEDEMO-AUDIT.md)) |
| RouteAction | – | Plānots: uzdevumi pie kontrolpunktiem |

## Sākt lietot

1. RouteMaster izveido aktivitāti un grupu, izvēlies klātienes vai attālinātu izpildi.
2. RouteMap Studio sagatavo karti un maršrutu vai RouteCards izveido kartīti bez kartes.
3. RouteCards apstiprina vērtēšanu un sāc uzdevumu. Dalībnieks saņem QR, saiti vai īso kodu.
4. Dalībnieks RouteWrite izpilda un iesniedz darbu. Tas nonāk RouteMaster sadaļā «Iesniegumi».
5. RouteMaster sadaļā «Rezultāti» pārbaudi un apstiprini gala vērtējumu.

## Izstrādātājam

Sāc ar [AGENTS.md](AGENTS.md): kas ir apstiprināts, ko nedrīkst sabojāt, kā strādāt tālāk.

| Jautājums | Dokuments |
|---|---|
| **Kurp ejam: koncepts, moduļi, secība, nākamais uzdevums** | [docs/ROUTE-ROADMAP.md](docs/ROUTE-ROADMAP.md) |
| Kur darbs apstājies un nākamais solis | [docs/STUDIO-STATUS.md](docs/STUDIO-STATUS.md) |
| Lietotāja ceļvedis: uzbūve, uzturēšana, kas realizēts un kas vēl plānots | [docs/USER-GUIDE.md](docs/USER-GUIDE.md) |
| Savas kartes piesaiste | [docs/ROUTEMAP-CALIBRATION.md](docs/ROUTEMAP-CALIBRATION.md) |
| Ko pārņemt no Virtual Compass, Misija un VK2 | [docs/ROUTE-TAKEOVER.md](docs/ROUTE-TAKEOVER.md), mācību saturs: [docs/LEARNING-MATERIALS.md](docs/LEARNING-MATERIALS.md) |
| Darba pārņemšana citam izstrādātājam vai AI | [docs/HANDOVER.md](docs/HANDOVER.md) |
| Aprobācijas instrukcija RouteTools, RouteDemo un RouteLab | [docs/APROBACIJA-MACIBAS.md](docs/APROBACIJA-MACIBAS.md) |
| Kopīgā dzinēja jaunas versijas pārņemšana un pārbaude | [docs/ENGINE.md](docs/ENGINE.md) |
| Karšu apzīmējumi: sistēmas, avoti, tiesības | [docs/LEARNING-SYMBOLS.md](docs/LEARNING-SYMBOLS.md) |
| Kā sistēma uzbūvēta, dati, identifikatori, sinhronizācija, drošība | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Kopīgie standarti: dizains, navigācija, paziņojumi, versijas | [docs/STANDARDS.md](docs/STANDARDS.md), ikonas: [docs/BRANDING.md](docs/BRANDING.md) |
| Publicēšana un atgriešanās pie iepriekšējās versijas | [docs/RELEASE.md](docs/RELEASE.md) |
| Testa vide | [docs/TEST-ENV.md](docs/TEST-ENV.md) |
| Dzinēja jauna versija | [docs/ENGINE.md](docs/ENGINE.md) |
| Apps Script serveris, izvietošana un drošība | [docs/APPS-SCRIPT.md](docs/APPS-SCRIPT.md), [docs/SECURITY-APPS-SCRIPT.md](docs/SECURITY-APPS-SCRIPT.md) |
| Kartes | [docs/MAP-INTEGRATION.md](docs/MAP-INTEGRATION.md), [docs/ROUTEMAP-MODEL.md](docs/ROUTEMAP-MODEL.md), [docs/ROUTEWRITE-MAP.md](docs/ROUTEWRITE-MAP.md), [docs/MAP-SYMBOLS.md](docs/MAP-SYMBOLS.md) |
| Reljefs un teritoriju plānošana (priekšizpēte): datu avoti, tiesības, piemēri | [docs/TERRAIN-PLANNING.md](docs/TERRAIN-PLANNING.md), mācību tēmas: [docs/TERRAIN-LEARNING.md](docs/TERRAIN-LEARNING.md) |
| Kartītes | [docs/CARD-COLUMNS.md](docs/CARD-COLUMNS.md), [docs/CARD-PREPARE.md](docs/CARD-PREPARE.md) |
| Aprobācijas, lēmumi, atvērtie defekti, idejas | [docs/APROBACIJA.md](docs/APROBACIJA.md) |
| Darba pārņemšana jebkuram pilnvarotam izstrādātājam | [docs/HANDOVER.md](docs/HANDOVER.md), RouteLab: [docs/ROUTELAB-STATUS.md](docs/ROUTELAB-STATUS.md) |
| Plānotie moduļi | [docs/ROUTEDEMO-ROUTETOOLS.md](docs/ROUTEDEMO-ROUTETOOLS.md), [docs/ROUTEGO-ROUTELAB.md](docs/ROUTEGO-ROUTELAB.md) |
| Datu objekti un formātu versijas | [docs/ROUTE-DATA-CONTRACTS.md](docs/ROUTE-DATA-CONTRACTS.md) |
| Google sinhronizācija: pieslēgšana, pārbaude, robežas | [docs/GOOGLE-SYNC.md](docs/GOOGLE-SYNC.md) |
| Produkta mērķis | [docs/PRODUCT-CONCEPT.md](docs/PRODUCT-CONCEPT.md), [docs/ACCOUNTS-LICENSING.md](docs/ACCOUNTS-LICENSING.md) (uzbūvēts tikai testa vidē; [aprobācijas secība](docs/LICENCE-APPROBATION.md)) |
| Kas un kad darīts | [docs/WORK-LOG.md](docs/WORK-LOG.md) |
| Vēsturiski dokumenti | [docs/archive/](docs/archive/README.md) |

Būve bez kartēm: `node scripts/build-test-site.mjs dist` (mapei jābūt tukšai). Lokāli to atver ar `python3 -m http.server 3036 --bind 127.0.0.1 --directory dist`.

Barlow fontu licences teksts ir mapē `assets/fonts`.
