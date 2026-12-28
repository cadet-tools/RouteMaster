# RouteGo, RouteLab un RouteAction

Stāvoklis: apraksts sākotnēji sagatavots 2026-12-26; RouteGo G1–G3 tagad ir atsevišķā izstrādes zarā (PR 94), nevis publicētajā laidienā. RoutePlay ir plānots vēlāks modulis. Šis dokuments apraksta katru moduli un to, uz kā to būvēt. Secība un gatavības kritēriji ir [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md), pārņemamais kods [ROUTE-TAKEOVER.md](ROUTE-TAKEOVER.md), formāti [ROUTE-DATA-CONTRACTS.md](ROUTE-DATA-CONTRACTS.md). RouteDemo un RouteTools: [ROUTEDEMO-ROUTETOOLS.md](ROUTEDEMO-ROUTETOOLS.md).

Līdz 2026-12-26 šis bija nākamā posma sagatave ar atvērtiem jautājumiem. Tos tagad risina plāna 7. sadaļa.

## 1. Kas ir tagad

| | RouteGo | RouteLab | RouteAction |
|---|---|---|---|
| Nosaukums, zīme, krāsa | apstiprināti | apstiprināti | nosaukums ir; zīmes un krāsas nav |
| Saskarnē | Neaktīvs rīks «Izstrādē» | Tas pats | nav |
| Adrese, lapa, dati, testi | nav | nav | nav |

Vietas saskarnē: `routeFamily.tools` (`apps/family/family.js`); moduļu pārskats, jaunas aktivitātes rīku izvēle un rezultātu bloki (`apps/master/entry.js`). Skaitļi tur ir «—», jo datu nav. Zīmes: `apps/family/brand-assets/routego` un `routelab`, rezerves varianti `apps/family/design-archive/routelab`.

Saknes `app.js` un `style.css` ir agrākais prototips; no tiem neko nepārņem.

## 2. RouteGo

Pašreizējo Go dalībnieka skatu izstrādā un aprobē bez izmaiņām. Vēlāk praktisko izpildes skatu paredzēts pārņemt [RoutePlay](ROUTEPLAY.md), kur Go paliek distances un noteikumu avots; izvietotājs paliek Go.

**Uzdevums:** praktiska orientēšanās. Studio dod karti, KP un maršrutu; RouteGo tos pārvērš distancē, pavada dalībnieku un atdod rezultātu.

| Loma | Skats |
|---|---|
| Vadītājs | Distances veids, secība, laiks, atzīmes veids, sodi; gatavība pirms starta |
| Izvietotājs | KP saraksts, kartes fragments, statuss «Izvietots», arī bez tīkla |
| Dalībnieks vai komanda | Starts, KP atzīmes, karte, ja atļauta, finišs, kvīts; bez konta |

| Kārta | Saturs |
|---|---|
| G1 | Pavēles distance ar QR: S → KP1 → KP2 → F, darbs bez tīkla |
| G2 | GPS atzīmes ar rādiusu un precizitātes slieksni; tuvums pats par sevi KP neieskaita |
| G3 | Brīva secība, rogainings, punktu vērtības, kavējuma sods, komandas |

- Pietura nav tas pats, kas KP: vienu KP distancē var apmeklēt vairākas reizes.
- Pirms starta ierīce pārbauda, vai karte un uzdevumi ir saglabāti, un pasaka, ja nav.
- Pēc noklusējuma glabā atzīmi, laiku un metodi, nevis nepārtrauktu dalībnieka ceļu.
- Simulētā režģa skaitļus GPS pārbaudei nelieto.

## 3. RouteLab

**Uzdevums:** individuāls treniņš. Uzdevumu ģenerē, dalībnieks mēra ar RouteTools, saņem skaidrojumu un atkārto.

- Tēmas, materiālu ID un ģeneratori ir tie paši, ko rāda RouteDemo ([inventārs](LEARNING-MATERIALS.md)).
- Pirmais treniņš (priekšlikums): 1:25 000 un 36 mm → 900 m. Atbilde 850 m saņem skaidrojumu un kļūdu 50 m, pēc tam cits piemērs.
- Saglabā konkrēto ģenerēto piemēru, visus mēģinājumus un ģeneratora versiju.
- Brīvs treniņš, ja tāds atļauts, paliek ierīcē; piešķirtu darbu saņem RouteMaster. Īpašnieka 2026-12-28 virziens: dalībniekam izsniedz RouteLab piekļuves kodu uz noteiktu laiku (piemēram, 5 dienas), kura laikā trenējas. Bezmaksas brīvā režīma apjoms un precīzā termiņa politika vēl jāapstiprina.
- RouteWrite pārbaudes darbā mācību norādes un paraugatbildes nerāda.

## 4. RouteAction

**Uzdevums:** viena uzdevumu loģika visiem, kas to izsauc. RouteGo pārbauda ierašanos, RouteAction uzdod jautājumu un atdod atbildi izsaucējam.

```mermaid
flowchart LR
    G[RouteGo: KP apstiprināts] --> A[RouteAction: uzdevums]
    L[RouteLab: treniņa solis] --> A
    A -->|atbilde, laiks, statuss| G
    A -->|atbilde, laiks, statuss| L
```

- Ierašanās un atbilde ir divi atsevišķi vērtējumi. Atkārtots QR atver nepabeigto uzdevumu, nevis dod punktus vēlreiz.
- Vadītājs nosaka, vai uzdevumu drīkst izlaist.
- Ja vērtē vadītājs, pareizā atbilde ierīcē nav.
- Atsevišķas iesniegšanas nav: atbilde ietilpst RouteGo vai RouteLab rezultātā.
- Sāk ar vienu skaitlisku jautājumu; redaktors, izvēles tests un stāsta zari ir vēlāk.

RoutePlay posmā fizisko Action uzdevumu dalībnieka saskarni pārņem RoutePlay, bet Go/Action loģika un rezultātu līgums saglabājas. Go un Lab esošie izsaukumi nav jāpārbūvē tagad.

## 5. Ko lietot uzreiz

| Vajadzība | Esošais risinājums | Der |
|---|---|---|
| Karte, punkti, maršruts, versijas, druka | RouteMap Studio un `map.project` ([ROUTEMAP-MODEL.md](ROUTEMAP-MODEL.md)) | visiem |
| Karte dalībniekam bez vadītāja datiem | `apps/map/participant.js`, `apps/write-map/panel.js` | Go, Lab |
| Instrumenti un aprēķini | karšu dzinējs | Lab, Go |
| Aktivitātes, grupas, klātienes un attālināta izpilde | RouteMaster, `routeSuite`, `activity.remote` | visiem |
| Darba šifrēšana, QR, īsie kodi, iesūtne, kvītis | RouteCheck kodols, `routeShortcode`, `routeInbox`, Apps Script | Go, Lab |
| Saņemšana, izskatīšana, paziņojumi | `masterIntake`, `routeNotices` | Go, Lab |
| Rezultāti, filtri, gala apstiprinājums | RouteMaster lapa «Rezultāti» | Go, Lab |
| Sinhronizācija, kopijas, dzēšana | `sync.js`, `merge.js`, `backup.js` | Go, Lab |

Servera sesija, vērtēšana un kopsavilkums pazīst tikai maršruta kartītes laukus. Jaunam veidam sākumā vērtē vadītāja ierīcē; citādi vajag jaunu servera versiju.

Kopīgie standarti: [STANDARDS.md](STANDARDS.md); jauna moduļa minimums: [AGENTS.md](../AGENTS.md), 6. sadaļa.
