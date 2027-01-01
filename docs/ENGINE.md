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

Ja zarā ir RouteDemo tāfele (`demo.lock.json`), `check` un `adopt` prasa arī `--board <mape>`: pakā ir sava dzinēja kopija, tāpēc abas versijas maina un atgriež kopā.

Vajag `playwright` (`NODE_PATH` vai `npm install --no-save playwright@1.58.2`). Līgums:

- visas `mapEngine` funkcijas, ko moduļu kods sauc, dzinējā ir;
- `tests/engine-contract.cjs` (sagatavots RoutePlay zarā): koordinātas, leņķi un attālumi sakrīt ar iepriekšējo versiju, neatļautu instrumentu nevar atvērt arī no saglabāta stāvokļa, un iesākta darba instrumentu stāvoklis paliek lasāms.

Tests, kas neko neizvada, skaitās neizgājis. Pašu mehānismu (pieņem, noraida, atgriež, tāfele) pārbauda `tests/engine-adopt.cjs`.

`engine.modules.json` nosauc katra moduļa mapes un testus. Cits zars savu moduli apraksta atsevišķā failā `engine.modules/<modulis>.json` ar tādu pašu saturu; divi vienādi nosaukumi ir kļūda. `map` ir būve ar dzinēju, `plain` bez tā; `url` vai `dir` ir tas, ko tests saņem.

## Automātika

- **Testa vide** (`test-env.yml`): ja `engine.lock.json` ir cits dzinējs nekā izvietotajā vidē, vispirms atsevišķos darbos iziet visu moduļu testi ar īsto dzinēju. Ja kāds neiziet, neizvieto un paliek iepriekšējā versija.
- **Jaunākais dzinējs** (`engine-next.yml`): katrā push izmēģina pēdējo uzbūvēto dzinēju, ja tas vēl nav pārņemts. Neko nemaina, tikai pasaka, vai to var pārņemt.
- **Publiskā vide** pati neatjaunojas. To publicē tikai ar īpašnieka apstiprinājumu ([RELEASE](RELEASE.md)).

## Fiksētās versijas

| Versija | Commit privātajā repozitorijā | SHA-256 | Loma |
|---|---|---|---|
| 0.41.1 | `0b9115e` | `7976dc8b202d9102ee453fd4808db2a0600932765bfba87e9af9395641645556` | Studio testa vide un atsevišķie moduļu zari |
| 0.42.0 | `7767c94` | `f2a714bd3ce52d6bc00c59a4f35db7857e497fb67c2b6396424a15c97d91289a` | **Iepriekšējā stabilā** kopīgajā zarā (līdz 5.19.672). 0.41.1 un instrumentu attēli ārpus kartes. Tāfele `b92c50a2…` no tā paša dzinēja |
| **0.43.0** | `8b222a7` | `3bf7b7bd0c4db75257007253a40bfcee1581532fd6ebb3b32c9ff06137ba15ce` | **Kopīgais integrācijas zars: visi moduļi reizē.** Divi kartes orientācijas režīmi, noteicējs pret režģi, kompasam bez koordinātu metodēm. Tāfele `016621cb…` no tā paša dzinēja (pirmā bija `1c9eb64f…`) |

Privātajā krātuvē ir katra būve pēc SHA-256, tāpēc jebkuru versiju var paņemt vēlreiz: `node test-env/engine.mjs <fails>` dod to, kas ir `engine.lock.json`, ar `newest` jaunāko.

## Kartes ziemeļi (0.43.0)

Kartes augšpusē ir vai nu **režģa ziemeļi** (noklusējums), vai **ģeogrāfiskie ziemeļi**. Matemātika ir tikai dzinējā (`engine/map/north-view.js`, `reproject-tiles.js`, `north-control.js`; sīkāk `engine/README.md`, «Kartes ziemeļi»). Modulis neko nerēķina: poga parādās pati katrā `createMap` kartē.

| | Režģa ziemeļi | Ģeogrāfiskie ziemeļi |
|---|---|---|
| Plakne | LKS-92 (EPSG:3059) vai MGRS gadījumā UTM 34/35 pēc skata vidus | Web Merkators |
| Režģa līnijas | Taisnas, vertikālas un horizontālas | Slīpas par meridiānu konverģenci: Liepāja −2,50°, Rīga +0,08°, Rēzekne +2,78° (LKS-92) |
| Mērogs skatā | Viens visā ekrānā | Mainās ar platumu: Latvijā ap 0,02 % uz katru km ziemeļu virzienā |
| Tiešsaistes flīzes | Katru pārliek ar līdzību pēc tās stūru vietas plaknē; kļūda zem 0,3 px | Bez izmaiņām |
| Kalibrēta karte | Pagriezta pret režģi, neizkropļota | Pagriezta pret meridiānu, neizkropļota |
| Instrumenti | Paralēli režģim = paralēli ekrānam | Seko režģim savā vietā |

- **Lietotāja izvēle** paliek ierīcē un ir viena visos moduļos, arī V2. Projektā, uzdevumā un drukā to neglabā. Druka vienmēr ir režģa plaknē un nav mainīta.
- **Vadītājs** orientāciju var noteikt: RouteCards (`mapUse.north` → `mp.n`), RouteGo un RoutePlay (`rules.north`), RouteLab (`rules.north`). Modulis to padod kā `createMap({ north })`, un dalībnieks pogu redz, bet izvēli nemaina. Bez lauka izvēlas dalībnieks, tāpēc agrāk izdoti darbi strādā kā iepriekš.
- **Instrumenti.** Stāvoklī `rotation` un `dial` skaita no ģeogrāfiskajiem ziemeļiem; ekrāna leņķi no tiem nenolasa (kartes augša var būt cita). `tools.turn(id, 90)` griež pret režģi un metodi neatceļ. Kartes augšas īstais azimuts ir `map.getNorth().up`.
- **Kompasa adata** apturēta rāda redzamā režģa ziemeļus; magnētiskās deklinācijas tajā nav. Kompasam koordinātu metožu vairs nav.
- **Koordinātas veselos metros** visi moduļi nogriež ar `wholeMetres`; vērtēšana un saglabātie dati lieto nenoapaļotās vērtības un nemainās.
- **Robežas:** tālāk par 5. tuvinājumu karte ir ar ģeogrāfiskajiem ziemeļiem; pie 24° meridiāna MGRS otras zonas līnijas ir slīpas ap 5° (tā tam jābūt); nekalibrētai un tikai mērogotai kartei izvēles nav.

## Instrumentu attēls ārpus kartes (0.42.0)

`mapEngine.instrumentPicture(id, { look, width, rotation, dial, needle, reader, rulerScale, guards, ground, title })` dod gatavu SVG jebkuram reģistra instrumentam: to pašu zīmējumu, ko karte, ar visiem stiliem iekšā. Atgriež arī nulles punktu, iedaļu robežas un milimetrus, lai materiālā var likt norādes. Kompasa daļas ir grupas `data-part="body|dial|needle"`, ko var griezt. Tikai skalai paliek `mapEngine.compassDial(look)`; to RoutePlay jau lieto.

Attēlā leņķis ir redzams lapas kodā. Uzdevumā, kur leņķis jānosaka dalībniekam, lieto `createInstruments`.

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
2. Izveido `engine.modules/<modulis>.json`: mapes `code` un savi testi, arī tie, kas sargā moduļa loģiku.
3. Dzinēju paņem ar `node test-env/engine.mjs <fails> newest` (vajag Cloudflare noslēpumus) vai uzbūvē no privātā repozitorija.
4. `node scripts/engine.mjs adopt <fails> --current <pašreizējais>` savā zarā un commit tikai tad, ja iziet.

Viena komanda ir `scripts/engine.mjs`. RoutePlay (`engine-update.mjs`, `engine-suites.json`) un RouteTools (`engine-check.mjs`, `tests/engine/*.json`) līdzīgie palaidēji līdz integrācijai savos zaros paliek; integrējot to saraksti pāriet uz `engine.modules/<modulis>.json` ([INTEGRATION-PLAN](INTEGRATION-PLAN.md)).

Katrs zars versiju pārņem pats, savā laikā; vecās būves krātuvē paliek, tāpēc citi neapstājas.

## Gatavība (2026-12-30, integrācijas zars)

| Modulis | Dzinējs | Ko lieto |
|---|---|---|
| Virtual Compass V2 | 0.43.0, vienmēr no tā paša commit | Viss reģistrs, visa vadība |
| RouteMap Studio | 0.43.0 | Karte, kalibrēšana, mērogi, druka, apzīmējumi; instrumentus kartē nerāda |
| RouteCards | 0.43.0 | Instrumentu saraksts vadītāja izvēlei, mērogi |
| RouteWrite | 0.43.0 | Karte, visi atļautie instrumenti, izskats, metodes |
| RouteCheck | 0.43.0 | Dzinēju tieši nelieto; testi sargā datu ķēdi līdz vērtējumam |
| RouteGo, RoutePlay | 0.43.0 | Karte, kompasa skala, mērogi, uzdevumu instrumenti |
| RouteTools, RouteDemo, mācības | 0.43.0 | Visi instrumenti, tāfele ar to pašu dzinēju, instrumentu attēli |
| RouteLab | 0.43.0 | Karte, instrumenti, noteicēja mērogs ar `setReader` |
