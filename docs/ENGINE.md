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

RouteGo un RoutePlay šajā zarā jau lieto šo palaidēju; to testi un būves (`go`, `play`) ir `engine.modules.json`. Telefona kompasa skalu RoutePlay ņem no `mapEngine.compassDial(look)`.

**Versijas commit privātajā repozitorijā:** 0.43.0 ir `8b222a7` (šajā zarā kopš 2027-01-02), 0.41.1 ir `0b9115e`. Kontrolsumma ir `engine.lock.json`. Nākamās versijas un to lomu nosaka Studio: jaunākais `docs/ENGINE.md` ir Studio zarā.

Katrs zars versiju pārņem pats, savā laikā; vecās būves krātuvē paliek, tāpēc citi neapstājas.

## Gatavība (2026-12-30, dzinējs 0.41.1)

| Modulis | Dzinējs | Ko lieto |
|---|---|---|
| Virtual Compass V2 | 0.41.1, vienmēr no tā paša commit | Viss reģistrs, visa vadība |
| RouteMap Studio | 0.41.1 | Karte, kalibrēšana, mērogi, druka, apzīmējumi; instrumentus kartē nerāda |
| RouteCards | 0.41.1 | Instrumentu saraksts vadītāja izvēlei, mērogi |
| RouteWrite | 0.41.1 | Karte, visi atļautie instrumenti, izskats, metodes |
| RouteCheck | 0.41.1 | Dzinēju tieši nelieto; testi sargā datu ķēdi līdz vērtējumam |
| RouteGo | 0.41.1 | Karte, atļautie instrumenti, mērogi, izskats |
| RoutePlay | 0.41.1 | Tas pats un telefona kompasa skala `compassDial` |
| RouteTools, RouteDemo, RouteLab | 0.32.0 savos zaros | Pārņem paši pēc kārtības augstāk |
