# RouteGo, RouteLab un RouteAction

Stāvoklis 2026-12-28: **RouteGo ir izstrādāts savā zarā un gaida praktisko aprobāciju ([ROUTEGO-STATUS.md](ROUTEGO-STATUS.md)); RouteLab un RouteAction koda nav.** Šis dokuments apraksta katru moduli un to, uz kā to būvēt. Secība un gatavības kritēriji ir [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md), pārņemamais kods [ROUTE-TAKEOVER.md](ROUTE-TAKEOVER.md), formāti [ROUTE-DATA-CONTRACTS.md](ROUTE-DATA-CONTRACTS.md). RouteDemo un RouteTools: [ROUTEDEMO-ROUTETOOLS.md](ROUTEDEMO-ROUTETOOLS.md).

Līdz 2026-12-26 šis bija nākamā posma sagatave ar atvērtiem jautājumiem. Tos tagad risina plāna 7. sadaļa.

## 1. Kas ir tagad

| | RouteGo | RouteLab | RouteAction |
|---|---|---|---|
| Nosaukums, zīme, krāsa | apstiprināti | apstiprināti | nosaukums ir; zīmes un krāsas nav |
| Saskarnē | Būvē ar karti aktīvs rīks, citādi «Izstrādē» | Neaktīvs rīks «Izstrādē» | nav |
| Adrese, lapa, dati, testi | `/routego/`, `/routego/run/`, `apps/go`, `tests/go-*.cjs` | nav | nav |

Vietas saskarnē: `routeFamily.tools` (`apps/family/family.js`); moduļu pārskats, jaunas aktivitātes rīku izvēle un rezultātu bloki (`apps/master/entry.js`). Skaitļi tur ir «—», jo datu nav. Zīmes: `apps/family/brand-assets/routego` un `routelab`, rezerves varianti `apps/family/design-archive/routelab`.

Saknes `app.js` un `style.css` ir agrākais prototips; no tiem neko nepārņem.

> **RoutePlay (zarā `claude/project-thread-kjxsnr`):** dalībnieka izpilde ir atdalīta lapā `/routeplay/`; distances, laika, GPS un rezultātu loģika paliek RouteGo failos. RouteAction vietā ir testa adapteris ar demonstrācijas uzdevumiem (`apps/action-demo`), nevis RouteAction. Sk. [ROUTEPLAY-STATUS.md](ROUTEPLAY-STATUS.md).

## 2. RouteGo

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
- Karti, KP vietas un secību maina tikai Studio. RouteGo glabā atsauci uz kartes versiju, pieturas, punktus un noteikumus. Pieturu secību RouteGo drīkst mainīt savai distancei; Studio maršrutu tas neskar.
- Pāreja: Studio «Izmantot RouteGo» (`/routego/#new/<karte>/<maršruts>`); RouteGo «Rediģēt karti RouteMap Studio» (`/routemap/?go=<distance>#…`), no kuras var atgriezties tajā pašā distancē.
- «Izdot jaunu versiju» iesaldē distanci, karti un kodus. Sāktu darbu vēlākas izmaiņas neskar. KP zīmes der visām vienas distances versijām; kopijai ir savas zīmes.
- Starts ir ar pogu vai starta zīmi, finišs ar finiša zīmi vai pogu. Nepareizu secību neieskaita un pasaka, kurš ir nākamais. Finišs ar neapmeklētiem KP prasa apstiprinājumu.
- Pirms starta ierīce pārbauda, vai programma un karte ir saglabātas, un pasaka, ja nav. Tiešsaistes karti par pieejamu bez interneta nesauc.
- GPS tikai piedāvā atzīmi, ja mērījums ir pietiekami precīzs un KP ir rādiusā; apstiprina dalībnieks. Glabā metodi, attālumu un precizitāti, nevis ceļu.
- Simulētā režģa skaitļus GPS pārbaudei nelieto.
- Rezultātā ir atzīmes, nevis punkti. Punktus, sodu un iznākumu rēķina vadītāja ierīce.

## 3. RouteLab

Stāvoklis 2026-12-29: izstrādāts atsevišķā zarā, gaida aprobāciju: [ROUTELAB-STATUS.md](ROUTELAB-STATUS.md).

**Uzdevums:** individuāls treniņš. Uzdevumu ģenerē, dalībnieks mēra ar RouteTools, saņem skaidrojumu un atkārto.

- Tēmas, materiālu ID un ģeneratori ir tie paši, ko rāda RouteDemo ([inventārs](LEARNING-MATERIALS.md)).
- Karšu apzīmējumu treniņi (atpazīt, izvēlēties pēc nosaukuma, sasaistīt ar objektu dabā, salīdzināt LĢIA un sporta karti, kontrolpunktu leģendas, krāsas) lieto [apzīmējumu bibliotēku](LEARNING-SYMBOLS.md); vadītājs nosaka sistēmu, kategorijas, sarežģītību, jautājumu skaitu, palīglīdzekļus un vērtēšanu.
- Pielaides ir noklusējums, ko vadītājs maina.
- Pirmais treniņš (priekšlikums): 1:25 000 un 36 mm → 900 m. Atbilde 850 m saņem skaidrojumu un kļūdu 50 m, pēc tam cits piemērs.
- Saglabā konkrēto ģenerēto piemēru, visus mēģinājumus un ģeneratora versiju.
- Brīvs treniņš paliek ierīcē; piešķirtu darbu saņem RouteMaster.
- **Koordinātu noteicēja izvēle ir atsevišķa prasme** (īpašnieka prasība 2026-12-29). Vingrinājums: dota karte un režģis, dalībnieks izvēlas noteicēja mērogu, nolasa un pēc tam redz, kāda kļūda rodas ar nepareizu. Mērogu veidi un noteikumi ir tie paši, kas RouteWrite (`mp.r`); saderību un kļūdas lielumu dod `mapEngine.scales.checkReader` (`factor`), nevis savs aprēķins. Treniņā skaidrojums ir uzreiz, pārbaudē pēc iesniegšanas.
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
- RouteGo pusē jau sagatavots: pieturai ir `action` (`null` vai `{id, revision}`), rezultātā ir saraksts `actions` ar pārbaudi, un KP vērtējums to neieskaita. Atzīme vispirms tiek saglabāta, un tikai tad drīkst atvērt uzdevumu, tāpēc pārlāde ierašanos nezaudē.
- Vēl jāizdara, kad būs RouteAction: `action` nodošana dalībnieka uzdevumā (`go.task`, jauna `v`), izsaukums pēc `mark()` ar kodu `visit` failā `apps/go/run/run.js` un atbildes ierakstīšana `run.actions`.
- Sāk ar vienu skaitlisku jautājumu; redaktors, izvēles tests un stāsta zari ir vēlāk.

### Ko RouteAction pārņems no MISIJA

Izskatīts `d0d0b34`; RouteGo no tā neko nav pārņēmis.

| Avots | Ko tas dara | Ko darīt ar to |
|---|---|---|
| `index.html` `openTask`, `taskOk` | Viens logs: jautājums, norāde, atlikušie mēģinājumi, «Atlikt uz vēlāku»; mēģinājumus un pareizu atbildi glabā ierīcē | Ņemt secību un atlikšanu. Nomainīt: uzdevums pieder pieturai, nevis visai spēlei; atbildi glabā arī tad, ja tā nepareiza |
| `common.js` `taskCheck`, `taskNorm`, `taskNum`, `taskHash` | Skaitlis, intervāls, teksts ar vairākām formām; bez garumzīmēm un ar decimālo komatu | Ņemt ievades normalizēšanu un veidus. Vērtēšanu pārcelt pie vadītāja: intervāla robežas tur ir tikai kodētas, un īsas atbildes nospiedumu var uzminēt |
| `tasks.js` | 7 paraugi: `num`, `range`, `text`, mēģinājumu skaits | Ņemt mēroga un kompasa jautājumus kā paraugus, bez spēles balvām |
| `editor.js` `taskStep`, `questions`, `custom` | KP ziņa, jautājumu saraksts un tā pārbaude pirms saglabāšanas | Ņemt pārbaudes noteikumus; redaktoru veidot Route izskatā |

Spēles daļas (īpašības, skaņas, stāsts) nepārņem.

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

RouteGo šo jau lieto: karti, šifrēšanu, QR daļas, īsos kodus, iesūtni, saņemšanu, rezultātu lapu, kopijas un sinhronizāciju.

Servera sesija, vērtēšana un kopsavilkums pazīst tikai maršruta kartītes laukus. Jaunam veidam sākumā vērtē vadītāja ierīcē; citādi vajag jaunu servera versiju.

Kopīgie standarti: [STANDARDS.md](STANDARDS.md); jauna moduļa minimums: [AGENTS.md](../AGENTS.md), 6. sadaļa.
