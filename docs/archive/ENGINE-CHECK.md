# Kopīgā dzinēja jaunas versijas pārņemšana (arhīvs)

> Aizstāts 2026-12-30 ar Studio vienoto kārtību [ENGINE.md](../ENGINE.md). `engine-check.mjs` un `tests/engine/` vairs nav.

Īpašnieka prasība 2026-12-30: instrumentu izskatam, matemātikai, mērogiem, vadībai un apzīmējumiem ir viens avots — kopīgais dzinējs, ko uztur Studio. Moduļi to tikai pieslēdz. Jaunu versiju pieņem tikai tad, ja iziet visu moduļu testi; citādi paliek iepriekšējā.

> **Tagad:** šī zara dzinējs ir 0.32.0. Pāreju neveic patstāvīgi: gaida Studio koordinēto integrācijas posmu un īpašnieka piekrišanu. Publisko vidi šis process neatjaunina.

## 1. Kārtība

| Solis | Komanda | Ko dara |
|---|---|---|
| 1. Būve (privātajā repozitorijā) | `node v2/scripts/engine-trial.mjs <Studio commit> <mape>` | Uzbūvē dzinēju no norādītā commit un ar to RouteDemo tāfeli; palaiž dzinēja un tāfeles testus. Zaru nemaina |
| 2. Pārbaude (šeit) | `node scripts/engine-check.mjs <mape> --lock <Studio engine.lock.json>` | Salīdzina nospiedumu ar Studio nostiprināto, pārbauda saskarni un palaiž visu moduļu testus repozitorija kopijā. Darba kokā neko nemaina |
| 3. Pieņemšana | tā pati ar `--accept` | Tikai ja viss iziet, nomaina `engine.lock.json` un `demo.lock.json` kopā. **Tikai koordinētā posmā** |
| 4. Testa vide | push | V2 darbplūsma privātajā krātuvē ieliek tāfeli; `routedemo-env.yml` testus atkārto pirms izvietošanas. Ja tie neiziet, vidē paliek iepriekšējā versija |

- `--lock` pieņem failu vai `https` adresi, piemēram, `https://raw.githubusercontent.com/cadet-tools/RouteMaster/<Studio commit>/engine.lock.json`.
- `--stable <engine.js> --stable-board <mape>` neizdevušos testu atkārto ar pašreizējo versiju un pasaka, vai kļūda ir jauna. `--module` ātrai pārbaudei; ar to pieņemt nevar. `--report <fails>` saglabā kopsavilkumu.
- Vajag Playwright (`NODE_PATH=$(npm root -g)`). Izmēģinājuma mape ir privāta: to neliek repozitorijā, žurnālā vai artefaktos.
- **Pirms 4. soļa** V2 darba zarā jābūt tam pašam dzinējam, citādi tur uzbūvēsies cita tāfele un RouteMaster būve apstāsies.
- **Atgriešanās:** atjauno abus `*.lock.json` ar `git revert`; vecās būves paliek krātuvē pēc nospieduma.
- Ja versija neder, problēmu ar kopsavilkumu ieraksta [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100). Testu versijas dēļ neatvieglo.

## 1a. Saskaņa ar RouteGo un RoutePlay procesu

RoutePlay zarā (PR 98, `9ba9e4e`) tajā pašā laikā tapa `scripts/engine-update.mjs` ar savu `docs/ENGINE-UPDATE.md` RouteGo un RoutePlay testiem. Abi strādā pēc viena noteikuma: `engine.lock.json` mainās tikai pēc visiem testiem. Faili nesaduras. Līdz apvienošanai katrs pārbauda savus moduļus.

Priekšlikums integrācijas posmam (lemj Studio): paliek viena pieņemšanas komanda. Pamats ir `engine-check.mjs`, jo tāfeles nospiedums jāmaina reizē ar dzinēju; no RoutePlay pārņem `tests/engine-contract.cjs` (salīdzina abu versiju koordinātas, leņķus un attālumus) un «Dzinēja kandidāts» darbplūsmu, bet `engine-suites.json` saraksti kļūst par `tests/engine/go.json` un `play.json`.

## 2. Moduļa pieslēgšana

Katrs modulis savā zarā pievieno vienu failu `tests/engine/<modulis>.json`; kopīga saraksta nav, tāpēc zari nesaduras.

| Lauks | Nozīme |
|---|---|
| `module` | Nosaukums kopsavilkumā |
| `needs` | `mapEngine` lauki, bez kuriem modulis nestrādā; ja kāda nav, versiju noraida |
| `wants` | Lauki, bez kuriem strādā iepriekšējais ceļš; tikai piezīme |
| `instruments` | Instrumenti, ko modulis pazīst. Jaunu instrumentu kopsavilkums nosauc, bet modulī tas neparādās |
| `tests` | Moduļa **pilnais** regresijas komplekts (`tests/*.cjs`), palaižams ar `ROUTE_MAP_ENGINE` un `ROUTE_DEMO_PACK` |
| `env` | Papildu būves karodziņi, piemēram, `{ "ROUTE_LAB": "1" }` |

RouteGo un RoutePlay komplektā jābūt GPS un precizitātes pārbaudēm, automātiskai un manuālai KP atzīmēšanai, QR, laikam, sodiem, distances noteikumiem, bezsaistei un rezultātu nodošanai. To sarakstu raksta šo moduļu aģenti.

## 3. Kas nemainās līdz ar dzinēju

- **Dalībnieka atļaujas.** Instrumentu rāda tikai tad, ja to pazīst modulis un ir atļāvis vadītājs (`allowed`). To sargā `kit.js` un `tests/route-tools.cjs`.
- **Izdoti uzdevumi.** Tajos ir savs saturs un apzīmējumu versija ([LEARNING-SYMBOLS.md](../LEARNING-SYMBOLS.md)).
- **Moduļa noteikumi**, bloķējumi, vērtēšana un glabātie dati paliek modulī. Izskata izvēle ir ierīces iestatījums, to uzdevumā neliek.
- Jaunas dzinēja iespējas pieslēdz pēc pazīmes (`typeof mapEngine.createLookPanel`), nevis pēc versijas numura, lai viens kods strādātu ar abām versijām.

## 4. Gatavība: RouteTools, RouteDemo, mācības

| Joma | Avots | Stāvoklis |
|---|---|---|
| Kompass, noteicējs, lineāls, transportieris; vadība | Dzinējs | Jā; modulī ir tikai pogas, bloķēšana un paziņojumi |
| Koordinātas, režģi, mērīšana, simulācija | Dzinējs | Jā; arī meridiānu konverģence tagad ir no dzinēja koordinātām |
| Instrumentu izskats | Dzinēja panelis | Gatavs, parādās ar 0.39 |
| Kompass bez malas mēroga | Dzinējs | Gatavs: ar 0.39 pazūd paziņojums par malu, «Metode» un «Pēc kartes» |
| Apzīmējumi | Dzinēja `cartography` | Adapteris gatavs, ieslēdzas no 0.38 |
| Mērogu saraksts, režģa solis, noteicēja izvēle | Vēl `apps/route-tools/main.js` | **Jāpārslēdz** uz `mapEngine.scales` koordinētajā posmā, kopā ar jauniem mērogiem `tools-matrix`. Moduļa izvēlēts noteicējs (`kit.tools.setReader`) ir stiprāks: RouteLab apzināti rāda arī nepareizu mērogu |
| Mācību shēmas: noteicējs, transportieris, kompass (`pictures.js`) | **Savs vienkāršots zīmējums** | Vajag dzinēja attēlu bez kartes; pieprasīts Studio |
| Kalkulatori (`calc.js`) | Modulis | Vienības un skolas formulas; karšu ģeometrijas tur nav |

**Izmēģināts 2026-12-30:** Studio 0.39.1 (V2 `73303f6`, nospiedums sakrīt ar Studio `engine.lock.json`): dzinēja 183 testi, tāfeles 5, `route-tools`, `route-demo` un `tools-matrix` (221 mērījums) sekmīgi. Tīši sabojātu versiju process noraidīja un neko nemainīja. Uz papīra, telefonā un īstā tāfelē nav pārbaudīts.
