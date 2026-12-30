# Kopīgais dzinējs: kā modulis pārņem jaunu versiju

Dzinējs (`mapEngine`) ir vienīgais avots instrumentu grafikai, matemātikai, mērogiem, koordinātu sistēmām, instrumentu vadībai, izskata iestatījumiem un kartogrāfiskajiem apzīmējumiem. Modulis to lieto ar konfigurāciju un adapteri; instrumentu, mērogu vai zīmi modulī neuzzīmē un nepārrēķina.

Pirmkods ir privātajā `virtual-compass-v2` repozitorijā (`engine/`). Šeit ir tikai versija un SHA-256 (`engine.lock.json`). Dzinēja būvi neliek repozitorijā, žurnālos un artefaktos.

```mermaid
flowchart LR
    E[Dzinēja izmaiņa] --> T1[Dzinēja un V2 testi]
    T1 -->|iziet| V[V2 testa vidē]
    T1 -->|iziet| K[(Privāta krātuve: katra būve pēc SHA-256)]
    K --> A[engine.mjs adopt: līgums un moduļu testi]
    A -->|iziet| L[engine.lock.json, commit]
    A -->|neiziet| P[Paliek iepriekšējā versija]
    L --> C[CI atkārto testus un izvieto testa vidē]
    C -->|neiziet| P
```

## Komandas

| Komanda | Ko dara |
|---|---|
| `node scripts/engine.mjs about <engine.js>` | Versija, SHA-256, instrumentu saraksts un tas, ko katrs modulis no dzinēja lieto |
| `node scripts/engine.mjs check <engine.js> [modulis vai tests …]` | Līgums un testi; neko nemaina |
| `node scripts/engine.mjs adopt <engine.js> --current <pašreizējais engine.js>` | Visi testi; tikai tad, ja iziet, jauns `engine.lock.json` |
| `node scripts/engine.mjs back` | Iepriekšējā versija no `engine.lock.json` lauka `previous` |

Vajag `playwright` (`NODE_PATH` vai `npm install --no-save playwright@1.58.2`). Līgums:

- visas `mapEngine` funkcijas, ko moduļu kods sauc, dzinējā ir;
- `tests/engine-contract.cjs` (sagatavots RoutePlay zarā): koordinātas, leņķi un attālumi sakrīt ar iepriekšējo versiju, neatļautu instrumentu nevar atvērt arī no saglabāta stāvokļa, un iesākta darba instrumentu stāvoklis paliek lasāms.

 Tests, kas neko neizvada, skaitās neizgājis.

`engine.modules.json` nosauc katra moduļa mapes un testus. `map` ir būve ar dzinēju, `plain` bez tā; `url` vai `dir` ir tas, ko tests saņem.

## Automātika

- **Testa vide** (`test-env.yml`): ja `engine.lock.json` ir cits dzinējs nekā izvietotajā vidē, vispirms atsevišķos darbos iziet visu moduļu testi ar īsto dzinēju. Ja kāds neiziet, neizvieto un paliek iepriekšējā versija.
- **Jaunākais dzinējs** (`engine-next.yml`): katrā push izmēģina pēdējo uzbūvēto dzinēju, ja tas vēl nav pārņemts. Neko nemaina, tikai pasaka, vai to var pārņemt.
- **Publiskā vide** pati neatjaunojas. To publicē tikai ar īpašnieka apstiprinājumu ([RELEASE](RELEASE.md)).

## Jauns instruments

Dzinēja būve sevī nosauc savus instrumentus (nosaukums LV un EN, ikona, vadība). `scripts/build-test-site.mjs` šo sarakstu ieliek RouteCards un RouteWrite kā `ROUTE_INSTRUMENTS`, tāpēc modulī nekas nav jāraksta.

- RouteCards jauno instrumentu vadītājam piedāvā **izslēgtu**. Jaunai digitālajai kartei ieslēgti ir tikai parastie četri; agrākas kartītes nemainās.
- RouteWrite rāda tikai to, kas ir uzdevuma laukā `mp.t`. Noteicēja mērogu un tā izvēli joprojām nosaka `mp.r`.
- Dzinēja paneli ar `full: true` (bloķēšana un mērogs) uzdevumos nelieto: tas ir Virtual Compass V2, kur lietotājs visu nosaka pats.
- To pārbauda `tests/instrument-registry.cjs`.

## Ko dzinēja maiņa neskar

Dzinējs par moduļiem neko nezina. GPS un tā precizitāte, kompasa sensori, KP atzīmēšana (automātiska, ar roku, QR), distances noteikumi, laiki un sodi, bezsaistes darbs, vērtēšana un rezultātu nodošana ir modulī. Ja modulim vajag citu uzvedību, to dara adapteris, nevis dzinēja kopija. Datu formātus maina tikai pēc [ROUTE-DATA-CONTRACTS](ROUTE-DATA-CONTRACTS.md).

## Kā pārņem cits zars (RouteGo, RoutePlay, RouteTools, RouteDemo, RouteLab)

1. Paņem no `claude/project-thread-yow1nj`: `scripts/engine.mjs`, `scripts/map-engine.mjs`, `test-env/engine.mjs`, `engine.modules.json`, un `scripts/build-test-site.mjs` rindas ar `instrumentsScript`.
2. `engine.modules.json` pieliek savu moduli: mapes `code` un savus testus, arī tos, kas sargā moduļa loģiku.
3. Dzinēju paņem ar `node test-env/engine.mjs <fails> newest` (vajag Cloudflare noslēpumus) vai uzbūvē no privātā repozitorija.
4. `node scripts/engine.mjs adopt <fails> --current <pašreizējais>` savā zarā un commit tikai tad, ja iziet.

RoutePlay zarā jau ir līdzīgs palaidējs (`scripts/engine-update.mjs`). Līdz integrācijai tas tur paliek. Integrējot paliek viens, šis: `tests/engine-suites.json` saraksti pāriet uz `engine.modules.json` (savas būves apraksta `sites`), salīdzināšanas tests jau ir kopīgs.

Telefona kompasa skalai, ko RoutePlay pagaidām zīmē pats, dzinējā ir `mapEngine.compassDial(look)`.

Katrs zars versiju pārņem pats, savā laikā; vecās būves krātuvē paliek, tāpēc citi neapstājas.

## RouteDemo tāfele un šis zars

RouteDemo tāfelei ir sava dzinēja kopija privāti būvētā pakā, tāpēc `engine.lock.json` un `demo.lock.json` maina kopā. Būve apstājas, ja pakas dzinējs nav tas pats, kas lapai.

1. Privātajā zarā `engine/` ir tā pati versija; `node v2/scripts/build-route-demo.mjs <mape>` un tāfeles testi (`npm run test:route`).
2. `ROUTE_DEMO_PACK=<mape> node scripts/engine.mjs adopt <engine.js> --current <pašreizējais>`
3. `node scripts/demo-pack.mjs adopt <mape>`; pieņem tikai paku ar nupat pārņemto dzinēju. Abus `*.lock.json` commit kopā.
4. **Atpakaļ:** `node scripts/engine.mjs back`, tad `node scripts/demo-pack.mjs back`. Pirms 0.40 (piemēram, 0.32.0) ar to nepietiek: moduļu kods jau lieto `instrumentRegistry` un `scales`, tāpēc uz 0.32.0 atgriežas ar visa pārejas commit `git revert`.

`routedemo-env.yml` mainītu dzinēju vai tāfeli izvieto tikai pēc līguma un mūsu moduļu testiem. RouteLab savā zarā `engine.modules.json` pieliek savu ierakstu.

Šī zara bāze ir Studio 5.19.503, tāpēc `engine.modules.json` te nav Studio jaunāko testu (`map-reader`, `map-scales`, `map-symbols`, `instrument-registry`). Integrējot ņem Studio sarakstu un pieliek `RouteTools` un `RouteDemo un mācības`.

**Pilnā pārbaude 2026-12-30** (0.32.0 → 0.41.1, 52 testi): 48 iziet, arī visi RouteTools, RouteDemo, RouteCheck un 10 RouteCards testi. Četri neiziet, visi Studio un RouteWrite kodā, kas šajā zarā ir vecāks:

| Tests | Ar 0.32.0 šajā zarā | Ar 0.41.1 šajā zarā | Ar 0.41.1 Studio `48006a9` |
|---|---|---|---|
| `guide` (`colleague`) | neiziet | neiziet | iziet |
| `routemap-print-simulated` | neiziet | neiziet | iziet |
| `map-path` (noklusētais režģa solis 200, gaida 400) | iziet | neiziet | iziet |
| `write-map-panel` (kompasa izmērs ar diviem pirkstiem, noteicēja rokturi) | iziet | neiziet | iziet |

Studio kodu šeit nepārņem; tas nāk ar integrāciju. Līdz tam `adopt` šajā zarā ar pilno sarakstu 0.41.1 nepieņem.

## Gatavība (2026-12-30, dzinējs 0.41.1)

| Modulis | Dzinējs | Ko lieto |
|---|---|---|
| Virtual Compass V2 | 0.41.1, vienmēr no tā paša commit | Viss reģistrs, visa vadība |
| RouteMap Studio | 0.41.1 | Karte, kalibrēšana, mērogi, druka, apzīmējumi; instrumentus kartē nerāda |
| RouteCards | 0.41.1 | Instrumentu saraksts vadītāja izvēlei, mērogi |
| RouteWrite | 0.41.1 | Karte, visi atļautie instrumenti, izskats, metodes |
| RouteCheck | 0.41.1 | Dzinēju tieši nelieto; testi sargā datu ķēdi līdz vērtējumam |
| RouteTools | 0.41.1 savā zarā | Reģistrs, visi instrumenti, izskats, mērogi, noteicēji, mērīšana |
| RouteDemo, mācības | 0.41.1 savā zarā, arī tāfelē | V2 tāfele, kompasa skala tēmās, apzīmējumi |
| RouteGo, RouteLab | 0.32.0 savos zaros | Pārņem paši pēc kārtības augstāk |
| RoutePlay | nav fiksēts | Pārņem pats, kad tam būs karte |
