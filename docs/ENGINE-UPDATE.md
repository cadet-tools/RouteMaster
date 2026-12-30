# Kopīgā dzinēja jaunas versijas pārņemšana

Statuss 2026-12-30: process darbojas RouteGo un RoutePlay. **Dzinējs nav nomainīts**: zarā paliek 0.32.0, pāreja notiek tikai Studio koordinētajā integrācijā (īpašnieka lēmums).

Dzinējs ir vienīgais avots instrumentu izskatam, matemātikai, mērogiem, koordinātām, vadībai un apzīmējumiem. Modulis to tikai konfigurē. GPS, QR, laiks, sodi, noteikumi, bezsaiste un nodošana ir moduļa kods, un dzinējs tos neaiztiek.

## Kārtība

1. Studio nosauc fiksētu versiju: numuru un SHA-256 (tā `engine.lock.json`).
2. To ieraksta `engine.candidate.json`. Darbplūsma «Dzinēja kandidāts» paņem abas versijas no privātās krātuves un palaiž pārbaudi. Neko neizvieto un nepieņem.
3. Pārbaude neiziet: paliek iepriekšējā versija, iznākumu ieraksta šeit un Issue 100.
4. Pārbaude iziet un ir integrācijas posms: palaiž to pašu ar `--accept`, un tikai tad mainās `engine.lock.json`. Publisko vidi tas neatjaunina.
5. Atgriešanās: iepriekšējā `engine.lock.json` vērtība. Vecās būves krātuvē paliek.

RoutePlay testa adresi izvieto tikai pēc saderības un RouteGo un RoutePlay testiem; ja kāds neiziet, adresē paliek iepriekšējā versija.

```bash
node scripts/engine-update.mjs <jaunais engine.js> --current <pašreizējais engine.js> [--pin engine.candidate.json] [--report <fails.md>] [--accept]
```

## Ko pārbauda

- **Saderība** (`tests/engine-contract.cjs`): vajadzīgās funkcijas; vienādas koordinātas, leņķi un attālumi abās versijās; neviens instruments neatveras pats; neatļautu nevar atvērt arī no saglabāta stāvokļa; iesāktas distances instrumentu stāvoklis paliek lasāms.
- **Moduļu pilnie testi** (`tests/engine-suites.json`). Ja kāds neiziet, to atkārto ar pašreizējo versiju, lai redzētu, vai vaina ir dzinējā. Arī tad jauno nepieņem.

Cits modulis pievieno savu sarakstu `tests/engine-suites.json`; kods nav jāmaina. Testiem jāstrādā ar `node tests/<nosaukums>.cjs <vietne>` un beigās jāizdrukā `OK`.

**Jauns instruments** dalībniekam pats neparādās: `TOOLS` (`apps/go/model.js`) ir slēgts saraksts, un vadītājs katrā distancē izvēlas no tā. Izdots uzdevums patur savu izvēli.

## Iznākums

| Kandidāts | Iznākums |
|---|---|
| 0.39.1 (`a7a20b8c…`, Studio `9606027`), 2026-12-30 | Saderīgs: `engine-contract`, visi 8 RouteGo un RoutePlay testi un 9 kopīgie (karte, saņemšana, RouteWrite panelis). Mainījies tikai paskaidrojums par instrumentu derīgumu 1:10 000 un 1:50 000 |
| Trīs tīši sabojāti dzinēji: matemātika par 1 m, neievēroti atļautie instrumenti, dalībnieka karte neatveras | Visi noraidīti, `engine.lock.json` nemainījās |

## Atkarības no Studio

- **Telefona kompasa ripa.** RoutePlay sensora ripu zīmē pats (`apps/play/compass.js`), jo dzinējam nav ripas ārpus kartes. Vajag dzinēja funkciju, kas dod kompasa skalu kā SVG. Sensora nolasīšana paliek RoutePlay. Tas ir vienīgais pašu zīmētais instruments.
- **Pēc pārejas uz 0.39:** noteicējs uzdevuma mērogā (`reader`) un instrumentu izskata panelis (`createLookPanel`). Abiem vajag vadītāja iestatījumu, tāpēc paši neieslēdzas.
- **Mērogs kartītē.** `apps/go/leader.js` distances kartei vienmēr raksta 1:25 000; integrācijā to ņem no Studio kartes.
- Kopīgie testi (`shared`) šajā zarā ir RouteGo bāzes versijā. Pārējos Studio, RouteTools un RouteLab testus pievieno to aģenti.
