# RouteGo un RouteLab: sagatave nākamajam posmam

Stāvoklis 2026-12-25. Neviens no šiem moduļiem nav izstrādāts. Šis dokuments pasaka, no kā sākt; tas nav apstiprināts projekts.

## Kas ir tagad

| | RouteGo | RouteLab |
|---|---|---|
| Iecere | Orientēšanās dabā: trase, kontrolpunkti, ierašanās, rezultāts | Vingrinājumi: kompass, virzieni, koordinātas, mērījumi |
| Apstiprināts | Nosaukums, zīme, krāsa | Nosaukums, zīme (reljefa profils un lineāls), krāsa |
| Saskarnē | Neaktīvs rīks «Izstrādē», vieta pārskatā un rezultātos | Tas pats |
| Adrese, lapa, dati, testi | nav | nav |

Vietas saskarnē: `routeFamily.tools` (`apps/family/family.js`); moduļu pārskats, jaunas aktivitātes rīku izvēle un rezultātu bloki (`apps/master/entry.js`). Skaitļi tur ir «—», jo datu nav. Zīmes: `apps/family/brand-assets/routego` un `routelab`, rezerves varianti `apps/family/design-archive/routelab`.

**Strādā:** tikai šīs norādes. **Nestrādā:** viss pārējais; no saskarnes neko nevar atvērt. Saknes `app.js` un `style.css` ir agrākā prototipa skati, ko būve neizmanto; no tiem neko nepārņem.

## Ko var izmantot uzreiz

| Vajadzība | Esošais risinājums | Der |
|---|---|---|
| Karte, punkti, maršruts, versijas, druka | RouteMap Studio un `map.project` ([ROUTEMAP-MODEL.md](ROUTEMAP-MODEL.md)) | abiem |
| Karte dalībniekam bez vadītāja datiem | `apps/map/participant.js`, `apps/write-map/panel.js` | abiem |
| Kompass, koordinātu noteicējs, lineāls, transportieris | karšu dzinējs, `mapEngine` instrumenti | RouteLab |
| Koordinātu, leņķa un attāluma aprēķini | dzinēja `geo` daļa | abiem |
| Aktivitātes, grupas, konteksts, klātienes un attālināta izpilde | RouteMaster, `routeSuite`, `activity.remote` | abiem |
| Darba šifrēšana, QR, īsie kodi, iesūtne, kvītis | RouteCheck kodols, `routeShortcode`, `routeInbox`, Apps Script | abiem |
| Saņemšana, izskatīšana, paziņojumi | `masterIntake`, `routeNotices` | abiem |
| Rezultāti, filtri, gala apstiprinājums | RouteMaster lapa «Rezultāti» | abiem |
| Pielaides un vērtēšana | RouteCheck vērtēšana un servera kopija | RouteLab; RouteGo tikai daļēji |
| Sinhronizācija, kopijas, dzēšana | `sync.js`, `merge.js`, `backup.js` | abiem |

Servera sesija, vērtēšana un kopsavilkums pašlaik pazīst tikai maršruta kartītes laukus. Jaunam uzdevuma veidam vajadzēs jaunu servera versiju vai vērtēšanu tikai vadītāja ierīcē.

## Plānotā integrācija

```mermaid
flowchart LR
    MAP[RouteMap Studio] -->|publicēta karte un punkti| G[RouteGo]
    MAP -->|publicēta karte| L[RouteLab]
    M[RouteMaster] <-->|aktivitāte, grupa| G
    M <-->|aktivitāte, grupa| L
    G -->|šifrēts rezultāts| M
    L -->|šifrēts rezultāts| M
    E[Karšu dzinējs] --> L
    E --> G
```

- RouteMaster paliek vieta, kur izveido aktivitāti, saņem darbu un apstiprina rezultātu.
- Katrs modulis publicē versētu uzdevumu un atdod versētu rezultātu. RouteMaster katram pievieno savu saņemšanas apstrādi (`parse`, `match`, `accept` failā `apps/master/intake.js`) un rezultātu bloku.
- Vispārīgais apmaiņas līgums `route-exchange`, kas aprakstīts [vecajā arhitektūrā](archive/ARCHITECTURE-V5.0-V5.13.md), ir priekšlikums; kodā to nelieto.
- Dalībnieka skats strādā bez konta un bez vadītāja izvēlnes. RouteGo jāstrādā arī bez interneta trasē.
- Moduļi strādā arī patstāvīgi, bez RouteMaster aktivitātes.
- Kopīgie standarti: [STANDARDS.md](STANDARDS.md); jauna moduļa minimums: [AGENTS.md](../AGENTS.md), 6. sadaļa.

## Kas jāizlemj kopā ar īpašnieku

| Jautājums | Kāpēc vispirms |
|---|---|
| Ar kuru moduli sāk | Nosaka pirmo jauno datu formātu |
| RouteGo pirmais distances veids: noteikta secība, brīva izvēle vai punkti ar vērtību | No tā atkarīgs rezultāts un vērtēšana |
| Kā RouteGo fiksē ierašanos: QR pie punkta, kods, GPS vai vairāki veidi | Ietekmē privātumu, darbu bez tīkla un krāpšanās iespējas |
| Vai glabā dalībnieka atrašanās vietu un cik ilgi | Personas dati, bieži par bērniem |
| RouteLab pirmā tēma: kompass vai koordinātas, un kad vingrinājums ir izpildīts | Nosaka pirmo ekrānu un vērtējumu |
| Vai treniņa rezultāts vienmēr nonāk RouteMaster vai paliek dalībniekam | Nosaka, vai vajag kontu, grupu un sinhronizāciju |
| Vai RouteLab uzdevumu pilda RouteWrite vidē vai savā lapā | Produkta koncepcijā RouteWrite ir viena dalībnieka vide ar vairākiem paneļiem |
| RouteLab attiecības ar patstāvīgo Virtual Compass V2 | V2 paliek neatkarīgs produkts; jāizvairās no dubulta rīka |

## Ieteicamais sākums

1. Īss apraksts vienam modulim: pirmais lietojums, pieņemšanas kritērijs, atbildes uz jautājumiem augstāk.
2. Uzdevuma un rezultāta formāts ar paraugiem un pārbaudi, vēl bez saskarnes.
3. Viens pilns ceļš klātienē: aktivitāte, uzdevums, izpilde, saņemšana, rezultāts RouteMaster.
4. Tikai tad attālinātā izpilde un pārējie uzdevumu veidi.
