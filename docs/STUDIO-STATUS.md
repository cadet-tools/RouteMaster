# RouteMap Studio: kur apstājāmies

Šo lapu atjauno kopā ar katru saglabāto soli. Tā ir pietiekama, lai Codex vai cits AI turpinātu bez vecajām sarunām. Noteikumi: [AGENTS.md](../AGENTS.md).

**Atjaunots:** 2026-12-26 07:03 (Rīga). **Stāvoklis:** izstrādē. Testa un publiskā vide nav mainīta (publiski 5.18.0, dzinējs 0.20.4).

## Kur ir darbs

| Repozitorijs | Zars | Kas tur ir |
|---|---|---|
| `virtual-compass-v2` (privāts, dzinējs `engine/`) | `claude/project-thread-ahz3y2`, pamatā `claude/project-thread-j83w82` | Kalibrēšana, precizitāte, tikai mērogs, simulētais režģis. Dzinējs `0.21.0-rc4`. PR vēl nav |
| `RouteMaster` | `claude/project-thread-ahz3y2`, pamatā `main` (d1198dd) | Tikai pārnestais kalibrēšanas logs Studio pusē un šī lapa. PR vēl nav |

## Īpašnieka uzdevums (2026-12-26)

Visas Studio pamatfunkcijas vienā ciklā, secīgi, tad **viena** kopīga praktiskā aprobācija un viena testa versija. Pēc katra posma saglabāt GitHub. Neprasīt aprobāciju pa posmiem, ja nevajag būtisku lēmumu. Pārņemt esošo, nevis būvēt no jauna. Publisko vidi nemainīt; citus Route moduļus vēl nesākt.

| Nr. | Posms | Stāvoklis |
|---|---|---|
| 1 | PDF un attēlu imports no V1, V2 un Studio | nav sākts |
| 2 | Mēroga kalibrēšana un ģeogrāfiskā piesaiste ar precizitātes kontroli | dzinējs gatavs, Studio saskarne nav pielāgota |
| 3 | Simulētais mācību režģis | dzinējā sapludināts, RouteMaster vēl nav |
| 4 | Maršrutu plānotājs no V1 un V2 (tempi, pauzes, punkti, imports, eksports) | nav sākts |
| 5 | Kontrolpunktu, karšu un maršrutu atkārtota izmantošana | nav sākts |
| 6 | Druka, RouteCards un RouteWrite saglabāti | nav pārbaudīts ar jauno dzinēju |
| 7 | Dzinēja saskarnes un to apraksts RouteTools, RouteDemo, RouteGo, RouteLab | nav sākts |

## Kas izdarīts dzinējā

- Kalibrēšanas logs (Misija un VK2 pieeja, V2 PR 44): `matchCalibration` atdod `{pairs, checks, excluded, targetM}` vai `null`. **Agrāk tas bija masīvs.**
- `calibrate(source, pairs, {checks, excluded, targetM})`: kļūda katram punktam, RMSE, lielākā kļūda, stāvoklis `unchecked`, `within` vai `outside` tikai pēc neatkarīgajiem pārbaudes punktiem. Robeža 10 m, maināma; saglabāšanu neaptur. `calibrationAccuracy(source)` un `accuracyVerdict(...)` ir jau saglabātai kartei.
- Tikai mērogs: `measureScale({source, blob, lines, lang, theme})` atver logu (V1 un V2 «1 km pa horizontāli un vertikāli»), `calibrateScale(source, lines)` dod `source.georef: 'scaled'`. Attālumi un druka mērogā ir; koordinātu, azimuta un režģa nav (`leg.angle` ir `null`).
- Simulētais režģis no zara `claude/simulated-grid` (0.21.0-rc3).
- Projekta shēma: v4 ir simulētais režģis (kā jau uzbūvēts zaros), **v5** ir karte tikai ar mērogu. Uzdevumā [ROUTEMAP-CALIBRATION.md](ROUTEMAP-CALIBRATION.md) bija otrādi; mainīts, lai nepārbūvētu gatavo simulāciju.

## Pārņemtais

| Avots | Kas |
|---|---|
| V2 PR 44 (`cef2fb4`, `9add603`), Misija un VK2 | Saskaņošanas logs, pārklājums, punktu fails |
| RouteMaster PR 71, tikai `5b2ce6f` | Kalibrēšana Studio redaktorā |
| V1 `12-precision-calibration.js`, V2 `instruments/local-km.js` | 1 km mērījums divos virzienos |
| V2 PR 43, PR 42 | Simulētais režģis ekrānā un drukā |

## Pārbaudes

- Dzinējs 0.21.0-rc4: 108 no 108 vienības testiem, 93 no 93 pārlūka testiem (Chromium, izdomātas kartes).
- Nav pārbaudīts: RouteMaster testi ar jauno dzinēju, Firefox un WebKit, īsts telefons, īsti skenējumi, īsti karšu serveri, papīrs.

## Zināmās problēmas

- `apps/map/editor.js` `matchOnline()` vēl gaida masīvu, tāpēc Studio ar 0.21.0 kalibrēšanas logu vēl nestrādā pareizi. `engine.lock.json` tāpēc paliek 0.20.4.
- `apps/map/participant.js` kopē visu `calibration`. Dalībniekam drīkst nodot tikai `grid`, `pairs`, `residualM`, citādi līdzi aiziet pārbaudes punkti un robeža.

## Nākamais solis

1. `git merge origin/claude/project-thread-yow1nj-sim` RouteMaster darba zarā. Konflikti ir 7 failos: `apps/family/family.css`, `apps/family/family.js`, `apps/map/editor.js`, `apps/master/entry.js`, `apps/tools/prepare-flow.js`, `apps/tools/workspace.js`, `docs/WORK-LOG.md`. Katrā vajag **abas** puses.
2. Studio pielāgot jaunajai kalibrēšanas atbildei un pievienot «Tikai mērogs»: `editor.js`, `model.js` (v5, `scaled`), `participant.js`, `ui.js`, `print.js`, `look.js`, `apps/tools/map-choice.js`, `apps/write-map/panel.js`, `tests/map-calibrate.cjs`.
3. Imports (posms 1): V1 `src/app/09-lgia-scale-bar.js` un V2 `v2/js/modules/map/local-map-chooser.js` ir ievilkšana ar peli, karte no adreses un PDF lapas izvēle; Studio (`apps/map/ui.js`, `newMap()`) ir tikai faila izvēle un lapas numurs.
4. Plānotājs (posms 4): V2 `v2/docs/V2-PLAN.md`, `v2/js/modules/plan/`, `v2/docs/V2-POINTS-ROUTE.md`.
5. Noslēgumā: dzinējs 0.21.0 vispirms V2 zarā `claude/project-thread-j83w82`, tad `engine.lock.json` un versija RouteMaster zarā `claude/project-thread-yow1nj`. Katrs push šajos divos zaros izvieto testa vidi, tāpēc to dara **vienreiz**.

## Kas jāpārbauda praktiski

Pagaidām nekas. Viena kopīga aprobācijas instrukcija būs kopā ar testa versiju.
