# RouteMap Studio: kur apstājāmies

Šo lapu atjauno kopā ar katru saglabāto soli. Tā ir pietiekama, lai Codex vai cits AI turpinātu bez vecajām sarunām. Noteikumi: [AGENTS.md](../AGENTS.md).

**Atjaunots:** 2026-12-26 07:17 (Rīga). **Stāvoklis:** izstrādē. Testa un publiskā vide nav mainīta (publiski 5.18.0, dzinējs 0.20.4).

## Kur ir darbs

| Repozitorijs | Zars | Kas tur ir |
|---|---|---|
| `virtual-compass-v2` (privāts, dzinējs `engine/`) | `claude/project-thread-ahz3y2`, pamatā `claude/project-thread-j83w82` | Kalibrēšana, precizitāte, tikai mērogs, simulētais režģis. Dzinējs `0.21.0-rc4`. PR vēl nav |
| `RouteMaster` | `claude/project-thread-ahz3y2`, pamatā `main` (d1198dd) un `claude/project-thread-yow1nj-sim` | Studio saskarne: kalibrēšana, tikai mērogs, simulētais režģis, imports. PR vēl nav |

## Īpašnieka uzdevums (2026-12-26)

Visas Studio pamatfunkcijas vienā ciklā, secīgi, tad **viena** kopīga praktiskā aprobācija un viena testa versija. Pēc katra posma saglabāt GitHub. Neprasīt aprobāciju pa posmiem, ja nevajag būtisku lēmumu. Pārņemt esošo, nevis būvēt no jauna. Publisko vidi nemainīt; citus Route moduļus vēl nesākt.

| Nr. | Posms | Stāvoklis |
|---|---|---|
| 1 | PDF un attēlu imports no V1, V2 un Studio | gatavs, pārbaudīts automātiski |
| 2 | Mēroga kalibrēšana un ģeogrāfiskā piesaiste ar precizitātes kontroli | gatavs, pārbaudīts automātiski |
| 3 | Simulētais mācību režģis | gatavs, pārbaudīts automātiski |
| 4 | Maršrutu plānotājs no V1 un V2 (tempi, pauzes, punkti, imports, eksports) | nav sākts |
| 5 | Kontrolpunktu, karšu un maršrutu atkārtota izmantošana | nav sākts |
| 6 | Druka, RouteCards un RouteWrite saglabāti | galvenie ceļi pārbaudīti ar jauno dzinēju; beigās vēl `map-mgrs`, `map-group`, `map-nav` |
| 7 | Dzinēja saskarnes un to apraksts RouteTools, RouteDemo, RouteGo, RouteLab | nav sākts |

## Kas izdarīts dzinējā

- Kalibrēšanas logs (Misija un VK2 pieeja, V2 PR 44): `matchCalibration` atdod `{pairs, checks, excluded, targetM}` vai `null`. **Agrāk tas bija masīvs.**
- `calibrate(source, pairs, {checks, excluded, targetM})`: kļūda katram punktam, RMSE, lielākā kļūda, stāvoklis `unchecked`, `within` vai `outside` tikai pēc neatkarīgajiem pārbaudes punktiem. Robeža 10 m, maināma; saglabāšanu neaptur. `calibrationAccuracy(source)` un `accuracyVerdict(...)` ir jau saglabātai kartei.
- Tikai mērogs: `measureScale({source, blob, lines, lang, theme})` atver logu (V1 un V2 «1 km pa horizontāli un vertikāli»), `calibrateScale(source, lines)` dod `source.georef: 'scaled'`. Attālumi un druka mērogā ir; koordinātu, azimuta un režģa nav (`leg.angle` ir `null`).
- Simulētais režģis no zara `claude/simulated-grid` (0.21.0-rc3).
- Projekta shēma: v4 ir simulētais režģis (kā jau uzbūvēts zaros), **v5** ir karte tikai ar mērogu. Uzdevumā [ROUTEMAP-CALIBRATION.md](ROUTEMAP-CALIBRATION.md) bija otrādi; mainīts, lai nepārbūvētu gatavo simulāciju.

## Kas izdarīts Studio

- Kalibrēšana: pārbaudes punkti, izslēgšana, robeža, RMSE un lielākā kļūda, brīdinājums pirms nodošanas. Karte tikai ar mērogu: attālumi un druka ir, koordinātu nav.
- Dalībnieka kopijā no kalibrēšanas nonāk tikai `grid`, `pairs`, `residualM` (vai `lines`); pārbaudes punkti un robeža paliek pie vadītāja.
- Imports (`apps/map/ui.js`, `newMap()`): faila izvēle, nomešana ar peli, karte no https adreses, PDF lapas izvēle ar lapu skaitu, priekšskatījums, nosaukums no faila, atsevišķs teksts PDF ar paroli.

## Pārņemtais

| Avots | Kas |
|---|---|
| V2 PR 44 (`cef2fb4`, `9add603`), Misija un VK2 | Saskaņošanas logs, pārklājums, punktu fails |
| RouteMaster PR 71, tikai `5b2ce6f` | Kalibrēšana Studio redaktorā |
| V1 `12-precision-calibration.js`, V2 `instruments/local-km.js` | 1 km mērījums divos virzienos |
| V2 PR 43, PR 42 | Simulētais režģis ekrānā un drukā |

## Pārbaudes

- Dzinējs 0.21.0-rc4: 108 no 108 vienības testiem, 93 no 93 pārlūka testiem (Chromium, izdomātas kartes). Pēc tam pievienoti tikai `placeToImage`, `renderAsset` eksports un kļūda `locked-file`.
- RouteMaster ar šo dzinēju (Chromium, serveris imitēts): `routemap-store`, `routemap-contract`, `map-calibrate` (dators un telefons, ar importu), `routemap-ui`, `routemap-print-ui`, `routemap-print-simulated`, `map-simulated-ui`, `map-same-version`, `map-to-grade`, `map-flow`, `map-remote`, `map-context`, `sim-grid-path`, `sim-grid-flow`, `sim-grid-remote`, `write-map-panel`.
- Nav pārbaudīts: Firefox un WebKit, īsts telefons, īsti skenējumi, PDF ar paroli, īsti karšu serveri, papīrs.

## Zināmās problēmas

- Vienu reizi, kad vairāki testi gāja reizē, `map-calibrate` telefona daļa neizdevās; visās atkārtotajās reizēs izdevās. Iemesls nav atrasts.
- `engine.lock.json` paliek 0.20.4 līdz kopīgajai testa versijai; būvei ar jauno dzinēju vajag `ROUTE_MAP_ENGINE_UNPINNED=1`.
- Karti no adreses var ielādēt tikai tad, ja vietne to atļauj (CORS); citādi Studio lūdz failu lejupielādēt. Starpniekserveri neliek.

## Nākamais solis

1. Plānotājs (posms 4): V2 `v2/docs/V2-PLAN.md`, `v2/js/modules/plan/`, `v2/docs/V2-POINTS-ROUTE.md`. Aprēķini un failu formāti jāpārceļ uz dzinēju (`engine/plan/`), jo V2 kodu publiskajā repozitorijā nekopē.
2. Noslēgumā: dzinējs 0.21.0 vispirms V2 zarā `claude/project-thread-j83w82`, tad `engine.lock.json` un versija RouteMaster zarā `claude/project-thread-yow1nj`. Katrs push šajos divos zaros izvieto testa vidi, tāpēc to dara **vienreiz**.

## Kas jāpārbauda praktiski

Pagaidām nekas. Viena kopīga aprobācijas instrukcija būs kopā ar testa versiju.
