# Route saimes attīstības plāns

**Šis ir vienīgais spēkā esošais nākotnes plāns.** Atjaunots 2026-12-26 pēc īpašnieka precizētā koncepta. Ja cits dokuments, vecāks plāns vai saruna runā pretī, spēkā ir šis. Faktisko koda un laidienu stāvokli vienmēr nosaka Git.

| Vajag | Dokuments |
|---|---|
| Ko tieši pārņemt, no kura faila un kas vēl jāizdara | [ROUTE-TAKEOVER.md](ROUTE-TAKEOVER.md) |
| V1 un V2 mācību materiālu inventārs | [LEARNING-MATERIALS.md](LEARNING-MATERIALS.md) |
| Datu objekti un to versijas | [ROUTE-DATA-CONTRACTS.md](ROUTE-DATA-CONTRACTS.md) |
| **Kopīgā dzinēja maiņa**: pārbaude, pieņemšana, atgriešanās | [ENGINE.md](ENGINE.md) |
| **Karšu apzīmējumu bibliotēka**: sistēmas, avoti, tiesības | [LEARNING-SYMBOLS.md](LEARNING-SYMBOLS.md) |
| RouteDemo (tāfele) un RouteTools (instrumenti) | [ROUTEDEMO-ROUTETOOLS.md](ROUTEDEMO-ROUTETOOLS.md) |
| RouteGo, RouteLab un RouteAction | [ROUTEGO-ROUTELAB.md](ROUTEGO-ROUTELAB.md) |
| **Kur darbs apstājies un nākamais solis** | [STUDIO-STATUS.md](STUDIO-STATUS.md) |
| Lietotāja ceļvedis; kas realizēts un kas vēl plānots pa funkcijām | [USER-GUIDE.md](USER-GUIDE.md) |
| Savas kartes piesaistes uzdevums (izstrādāts) | [ROUTEMAP-CALIBRATION.md](ROUTEMAP-CALIBRATION.md) |
| RouteMap Studio datu modelis | [ROUTEMAP-MODEL.md](ROUTEMAP-MODEL.md) |
| Kā sistēma uzbūvēta tagad | [ARCHITECTURE.md](ARCHITECTURE.md) |

Statusa vārdi visos šajos dokumentos:

| Statuss | Nozīme |
|---|---|
| **Publicēts** | Ir laidienā 5.18.0, ko lieto cilvēki |
| **Aprobēts** | Īpašnieks to pārbaudījis ar īstām ierīcēm ([APROBACIJA.md](APROBACIJA.md)) |
| **Automātiski pārbaudīts** | Ir testi, bet nav praktiskas aprobācijas |
| **Testa vidē** | Ir testa versijā 5.19, gaida īpašnieka aprobāciju; publiskajā versijā nav |
| **Citā zarā** | Izstrādāts, bet nav `main` un nav laidienā |
| **Plānots** | Koda Route saimē nav |

## 1. Koncepts

Īpašnieka lēmumi (2026-12-26):

1. **Route ir neatkarīga** topogrāfijas, orientēšanās un apmācību platforma. **RouteMaster** ir tās pārvaldības centrs: aktivitātes, grupas, iesniegumi, rezultāti.
2. **Misija un VK2 ir citas ieceres neatkarīgi projekti.** No tiem vienā virzienā pārņem tikai atlasītas, pārbaudītas funkcijas. Route darbībai nav vajadzīga to vietne, API, konts, serveris vai datubāze. Pašus projektus nemaina.
3. **Virtual Compass V1 un V2 ir iestrāžu avoti.** V2 vairs nav plānots kā atsevišķs produkts. Tā tāfele pāriet uz **RouteDemo**, instrumenti uz **RouteTools**, mācību saturs uz kopīgu bibliotēku. Visas iestrādes un vēsturiskās atsauces saglabā.
4. **Karšu dzinējs `mapEngine` ir kopīgais Route dzinējs.** Pirmkods pagaidām paliek, kur ir.
5. Nevienu repozitoriju vai adresi nepārdēvē, neslēdz un nedzēš bez atsevišķa īpašnieka uzdevuma.
6. Katru moduli var lietot patstāvīgi, bez obligātas RouteMaster aktivitātes. Dalībniekam konts nekad nav vajadzīgs.

Tas aizstāj 22.12.2026. principu «Virtual Compass V2 un RouteMaster ir divi neatkarīgi produkti» (Masterplan 1.0 un 1.1).

## 2. Arhitektūra

```mermaid
flowchart TD
    V1["Compass V1"] -.-> P["Atlasīta pārņemšana"]
    V2["Compass V2"] -.-> P
    VK["VK2"] -.-> P
    MI["Misija"] -.-> P
    P -.-> E["mapEngine"]
    P -.-> B["Mācību bibliotēka"]
    P -.-> G["RouteGo"]
    P -.-> A["RouteAction"]
    E --> S["RouteMap Studio"]
    E --> T["RouteTools"]
    S -->|publicēta karte| D["RouteDemo"]
    S -->|publicēta karte| L["RouteLab"]
    S -->|publicēta karte un maršruts| G
    S -->|maršruts| W["RouteCards / RouteWrite / RouteCheck"]
    T --> D
    T --> L
    T --> W
    T --> G
    B --> D
    B --> L
    G <-->|uzdevums un atbilde| A
    L <-->|uzdevums un atbilde| A
    G -->|rezultāts| M["RouteMaster"]
    L -->|rezultāts| M
    W -->|rezultāts| M
```

Pārtrauktā līnija ir vienreizēja pirmkoda vai satura pārņemšana, nevis savienojums izpildes laikā. Pilnā līnija ir iekšēja funkcijas vai datu nodošana.

## 3. Moduļi

| Modulis | Atbildība | Stāvoklis | Vieta kodā |
|---|---|---|---|
| RouteMaster | Aktivitātes, grupas, saņemšana, rezultāti, sinhronizācija | Publicēts, aprobēts | `apps/master` |
| RouteCards, RouteWrite, RouteCheck | Maršruta kartīte: sagatavošana, izpilde, vērtēšana | Publicēts, aprobēts | `baseline/routecheck`, `apps/tools`, `apps/write-map` |
| RouteMap Studio | Karšu bibliotēka, piesaiste, KP, maršruti, noformējums, druka, izdotas versijas, nodošana citiem | Publicēts; testa vidē: kalibrēšana pret tiešsaistes karti, tikai mērogs, simulētais režģis, plānotājs, kartes maiņa, režģa laukums, karte lapā, printera testa lapas | `apps/map` |
| RouteTools | Kompass, koordinātu noteicējs, lineāls, transportieris, kalkulatori; brīvi un iegulti citos moduļos | Instrumenti publicēti RouteWrite kartē; atsevišķs modulis izstrādāts, gaida aprobāciju | dzinējs; `apps/route-tools` |
| RouteDemo | Instruktora tāfele un projektors: visa V2 tāfeles pieredze un V1/V2 materiāli | Izstrādāts, gaida aprobāciju ([stāvoklis](ROUTETOOLS-ROUTEDEMO-STATUS.md)) | `apps/demo`; tāfele ir privāta būve no V2 `v2/` |
| RouteLab | Individuāli un piešķirti treniņi ar ģenerētiem uzdevumiem un skaidrojumiem | Izstrādāts zarā, gaida aprobāciju ([stāvoklis](ROUTELAB-STATUS.md)) | `apps/lab`, `apps/lab-lead` |
| RouteGo | Orientēšanās dabā: distance, KP, atzīmes, laiks, darbs bez tīkla | Izstrādāts zarā, gaida praktisko aprobāciju ([ROUTEGO-STATUS.md](ROUTEGO-STATUS.md)) | `apps/go` |
| RouteAction | Uzdevums, jautājums, darbība vai stāsta solis pēc ierašanās vai cita notikuma | Plānots | priekšlikums `apps/action` |
| Lietotāja ceļvedis | Viena pamācība visiem rīkiem: lauks «Ko gribi izdarīt?», scenāriji pa blokiem, vadīšana pa īstajām pogām, dokuments | Testa vidē, gaida aprobāciju ([USER-GUIDE.md](USER-GUIDE.md)) | `apps/guide` |
| Mācību bibliotēka | Viens tēmu, materiālu un ģeneratoru avots RouteDemo un RouteLab | Sešas tēmas izstrādātas; metodikas lēmumi pieņemti 2026-12-29, gaida praktisko aprobāciju | `apps/learning-content` |
| Karšu apzīmējumu bibliotēka | Viens oficiālo apzīmējumu avots visai saimei; tikai dokumentētas zīmes | Galvenā ir Studio bibliotēka (522 zīmes); mācību adapteris gatavs, ieslēdzas ar dzinēju 0.38 ([sistēmas](LEARNING-SYMBOLS.md#1-sistēmas-un-stāvoklis)) | Dzinēja `cartography`; mācībās `apps/learning-content/symbols-studio.js` |

**Uzmanību:** esošā mape `apps/tools` ir RouteCards un RouteCheck integrācija, nevis RouteTools. To nepārdēvē.

### Robežas

| Vieta | Atbild par | Tur nav |
|---|---|---|
| `mapEngine` | Koordinātas, transformācijas, mērījumi, karšu faili, druka, instrumentu ģeometrija | Grupas, konti, sesijas, punkti |
| `apps/map` | Projekts, piesaiste, maršruti, versijas, druka, izdošana | GPS atzīmes, grupu rezultāti, pareizās atbildes dalībnieka kartē |
| RouteTools | Instrumentu komplekts, atļautās iespējas, dzinēja pieslēgšana | Otra instrumentu realizācija |
| RouteDemo | Tāfele un prezentēšana | Obligāta aktivitāte vai konts |
| RouteGo, RouteLab, RouteAction | Savs saturs, izpilde, versiju pārbaude, rezultāts | Tieša piekļuve cita moduļa iekšējiem datiem |
| `apps/master`, `apps/family` | Rīku saraksts, konteksts, saņemšana, rezultātu skati, kopijas | Karšu matemātika, distances secības pārbaude |

Moduļi sazinās ar versētām datu paketēm ([ROUTE-DATA-CONTRACTS.md](ROUTE-DATA-CONTRACTS.md)). Studio ir vienīgais ģeometrijas avots: ja RouteGo vajag pārvietot KP, atver Studio.

## 4. Kopīgais dzinējs

- Pirmkods: privātais [virtual-compass-v2](https://github.com/cadet-tools/virtual-compass-v2), mape `engine/`, testa zars `claude/project-thread-j83w82`. Publiskajā versijā ir **0.20.4** (`8762121`), testa vidē **0.37.0**. Noklusējuma zars `v2-stable-entry` ir vecāks un dzinēja nesatur.
- RouteMaster lieto fiksētu būvi: [engine.lock.json](../engine.lock.json) glabā versiju un SHA-256. API apraksts: `engine/README.md` tajā repozitorijā.
- Dzinējs par moduļiem neko nezina. Tas atvieglo gan RouteTools, gan vēlāku pārcelšanu.

**Pārcelšana uz Route repozitoriju vai pakotni ir atsevišķs nākotnes solis**, ko sāk tikai ar īpašnieka lēmumu. Minimums:

1. Pārcelt ar pilnu Git vēsturi; veco repozitoriju atstāt kā arhīvu ar norādi.
2. Pierādīt, ka būve no jaunās vietas ir baits baitā tāda pati (tas pats SHA-256) vai ka atšķirības ir izskaidrotas.
3. Vienu laidienu uzturēt abas vietas; atgriešanās ir iepriekšējā `engine.lock.json` vērtība.
4. Atsevišķi izlemt, vai privātais kods paliek privāts.

## 5. Izstrādes secība

Pēc 0. posma 2A un 2B var iet paralēli. Katru posmu slēdz ar vienu mērķētu pārbaudi testa vidē, izmaiņu aprakstu, dokumentētu datu paraugu un atgriešanās versiju. Publicēšanu saskaņo atsevišķi.

### 0. Pamats un līgumi

- Bāze: RouteMaster 5.18.0 (`f885b3b`), dzinējs 0.20.4, Apps Script V12.
- Izdarīts: šis plāns, pārņemšanas tabula, inventārs un datu līgumu priekšlikumi.
- Atlicis pirms 2A un 2B: apstiprināt `go.course`, `go.result`, `lab.exercise` un `lab.result` nosaukumus; paraugi ar pārbaudi.
- **Gatavs, kad** paraugu var piesaistīt pareizajai grupai un atkārtots iesniegums nedubultojas.

### 1. RouteMap Studio un dzinējs

1. Savas kartes piesaiste ar precizitātes kontroli un atsevišķa mēroga kalibrēšana ([pirmais uzdevums](#6-pirmais-izstrādes-uzdevums)).
2. Punktu un maršrutu imports: GPX, V1 `mp4pro@1`, V2 punktu un plānu faili. Pirms importa rāda, ko pievienos, ko neatpazina un kam trūkst faila.
3. Maršrutu plānotājs: varianti, temps, pauzes, ierašanās laiki, zonas. Taisnais mācību posms un reālā ceļa līnija ir divi atsevišķi lielumi.
4. Atsevišķa nodošana RouteGo, RouteLab un RouteDemo ar kartes versiju, atļautajiem rīkiem un trūkstošo failu sarakstu.
5. Simulētais mācību režģis (V2 PR 43, RouteMaster `claude/project-thread-yow1nj-sim`).

1., 2., 3. un 5. punkts ir izstrādāts un automātiski pārbaudīts 2026-12-26 ([STUDIO-STATUS.md](STUDIO-STATUS.md)); ceļš pa ceļiem un takām un augstuma grafiks pievienots pēc aprobācijas 2026-12-27. Kas ir citiem plānotājiem un kā vēl nav, ar ieteikto secību: [ROUTE-PLANNING-GAPS.md](ROUTE-PLANNING-GAPS.md). 4. punktu dara kopā ar attiecīgo moduli.

**Gatavs, kad** īstam attēlam un īstai PDF lapai katrs neatkarīgais pārbaudes punkts ir mērķī (sākumā līdz 10 m); pēc atkārtotas atvēršanas KP un izdotā versija ir tie paši; vienas kartes divi maršruti ar kopīgu KP viens otru nemaina.

### 1C. Lietotāja ceļvedis

Testa vidē no 5.19.483, vecās instrukcijas izņemtas; aprobē kopā ar RouteMap Studio. Katrs nākamais modulis nāk kopā ar savu scenāriju ([USER-GUIDE.md](USER-GUIDE.md)).

**Gatavs, kad** jauns lietotājs pēc ceļveža bez palīdzības izveido uzdevumu un saņem rezultātu, un katrai vadītāja lapai ir nodaļa.

### 1D. Mērogi, noteicēji un vadītāja kontrole pār instrumentiem

Izdarīts Studio zarā (dzinējs 0.37.0): kopīgā mērogu un noteicēju matemātika, Studio druka, RouteCards četri noteicēja izvēles veidi un RouteWrite instruments, kas tos ievēro. Principi: [ARCHITECTURE.md](ARCHITECTURE.md), 2. sadaļa.

Koordinētā integrācijas posmā, kad moduļu zari ir savesti kopā:

1. Pārējie moduļi (RouteTools, RouteDemo, RouteGo) pārņem dzinēju 0.37.0 un `mapEngine.scales`; savus mērogu aprēķinus izņem.
2. Viens instrumentu noteikumu lauks uzdevumā visiem instrumentiem (kompass, noteicējs, transportieris, lineāls, kalkulators, attāluma un laukuma mērīšana, koordinātu rādīšana, kartes slāņi un nākotnes instrumenti): pieejams, obligāts, kurus parametrus nosaka vadītājs vai dalībnieks, maiņa darba laikā, palīdzība. `mp.t`, `mp.c` un `mp.r` lasa tālāk.
3. Izvēles un lietošanas ieraksts iesniegumā (`validSubmissionShape`), bez pareizās atbildes; to redz tikai vadītājs.
4. Noteicēja izvēles vērtēšana: kritērijs, punkti un pielaide RouteCheck un `Code.gs` vienlaikus, jo algoritms ir viens.
5. Kļūdu skaidrojumu laiks: uzreiz, pēc iesniegšanas vai pēc rezultātu izsniegšanas.
6. Vadītāja profili un gatavie «Iesācējs», «Treniņš», «Pārbaudes darbs»; profilu un savu noteicēju kopija Drive.

**Gatavs, kad** vienu uzdevumu ar noteicēja izvēli izsniedz, izpilda ar nepareizu mērogu un novērtē klātienē un attālināti ar vienādu rezultātu, un vecās kartītes atveras un vērtējas kā līdz šim.

### 1E. Kompass jaunā izskatā

Īpašnieka vēlme 2026-12-29. Makets apstiprināts un ieviests; zemāk ir lēmumi, pēc kuriem to dara. 2026-12-30 ieviests arī otrais makets: rokturi stūru aizsargos, jauna adata, noteicēja rūtiņas (dzinējs 0.40.0), un Virtual Compass V2 lieto to pašu ([ENGINE](ENGINE.md)).

- Tas pats noformējums, kas noteicējam un lineālam: tumšs, caurspīdīgs materiāls, balti cipari ar plānu tumšu kontūru, sarkanas tikai galvenās asis, RouteMaster zīme bez svešiem uzrakstiem.
- Zīmējums SVG formā tagadējo attēlu vietā (`compass-base.png`, `compass-scale.png`, `compass-needle.png`), lai tuvinot tas ir ass un der tas pats izskata panelis.
- Nemainās: griešanās centrs, bāze un skala, kas griežas atsevišķi, adata uz režģa ziemeļiem, bloķēšana.
- **Īpašnieka lēmums 2026-12-29:** malas skalas (1 km noteicēja stūri, centimetrus un mēroga uzrakstu) noņem. Tās der tikai tad, kad kompass ir kartes mērogā, bet RouteWrite tas tā neatveras, tāpēc tās maldina; attālumu un koordinātas mēra lineāls un noteicējs. Rotējošā adata paliek; no 0.40.0 to var apturēt uz režģa ziemeļiem.
- Ieviešot jāpārskata, kas līdz ar skalām zaudē jēgu: poga «Kompass kartes mērogā» un paziņojums par malas mērogu (`apps/write-map/panel.js`), kompasa metodes dzinējā, brīdinājums par kompasa centimetriem (`apps/tools/map-choice.js`, RouteTools zars; saskaņo ar tā uzturētāju). **Izdarīts 0.43.0:** kompasa koordinātu metodes dzinējā un V2 ir izņemtas; abas ir noteicējam.
- Makets: 3–4 varianti uz īstas kartes, katrs taisns, pagriezts un telefona izmērā.
- Pirms ieviešanas pārbauda, ka iedaļas un nolasījums sakrīt ar tagadējo kompasu.
- **Īpašnieka norādījumi 2026-12-29 (K1–K4 noraidīti):** līnijas kompasa vidū ir tumšas, jo baltas neder salikšanai ar koordinātu tīklu; zem grādu skalas vajag fonu; skalas ziemeļu bulta nav zaļa; panelī «Izskats» lietotājs regulē to pašu, ko noteicējam un lineālam (caurspīdīgums, ciparu krāsa, kontūras krāsa), un vēl līniju (ar burtiem) un bultu krāsu, ciparu soli un mērvienību: grādi (10, 20, 30) vai milēmas (6400 aplī; 200, 400, 800); jāturas pie tagadējā kompasa uzbūves.
- **Zīme visiem instrumentiem pielāgojas fonam** (īpašnieka norādījums 2026-12-29): uz gaiša fona tumša ar baltu kontūru, uz tumša balta ar tumšu; ņem vērā karti un materiāla caurspīdīgumu. Attiecas arī uz esošo noteicēju; ievieš kopā ar kompasu.
- Noklusējums ir melnas līnijas un sarkanas bultas; uz satelītattēla melnās ir grūti saskatāmas, tur lietotājs izvēlas gaišas.
- **Īpašnieka lēmums 2026-12-29:** ievieš visus trīs variantus dzinējā, lietotājs izvēlas pats; to pašu izskata paneli saņem arī transportieris; adata kustas kā līdz šim.
- **Nākamais izskata solis (īpašnieks, 2026-12-29), tikai makets:** trīskārša virzienbulta, zīme pa vidu, garā līnija pazūd un tās vietā skalu neliek; rokturi iestrādāti visu instrumentu malā, nevis atsevišķas pogas, un paliek ekrānā, kad instruments ir daļēji ārpus tā. Īpašnieks izvēlējās D (rievota mala) ar rociņu, bultiņu animāciju, kas pazūd, kad attiecīgo daļu pakustina, un rūtiņām noteicējam pa lielajām iedaļām; interaktīvais makets gaida apstiprinājumu ieviešanai: privātais dzinēja repozitorijs, `engine/mockups/grips/`.
- **Maketa papildinājumi 2026-12-30:** stūru aizsargi ar rokturi katrā stūrī, jauna adata, tālummaiņa. Ievieš tikai pēc īpašnieka apstiprinājuma. Logo «R» ar startu, finišu un bumbiņu ir apstiprināts un ieviests ([BRANDING.md](BRANDING.md)).
- **Stāvoklis:** ieviests 5.19.520, dzinējs 0.39.0 (`a98ce2a`), testa vidē, gaida aprobāciju (S03). Pārējie moduļi to saņem, kad koordinēti pāriet uz šo dzinēju; paneli pieslēdz ar `mapEngine.createLookPanel` un `lookIds`. Atliek: RouteTools zarā noņemt brīdinājumu par kompasa centimetriem.

### 1F. Kartogrāfisko apzīmējumu sistēma

Īpašnieka uzdevums 2026-12-29. Dizains, avoti, vecā koda pārskats un stāvoklis: [MAP-SYMBOLS.md](MAP-SYMBOLS.md). RouteMaster ir topogrāfijas, sporta orientēšanās, navigācijas un rekreācijas platforma; militārais komplekts ir viens no vairākiem un neko neaizstāj.

Viena bibliotēka dzinējā (`mapEngine.cartography`). RouteTools, RouteDemo un RouteLab to lieto un savu neveido.

| Posms | Saturs |
|---|---|
| 1F.1 | Bibliotēka ar meklēšanu un filtriem; komplekti LĢIA 1:50 000, IOF aprakstu simboli, APP-6(D) mācību komplekts; Studio cilne «Apzīmējumi»: punkti, līnijas, taisnas un liektas bultas, laukumi, teksts, slāņi; automātiska leģenda; IOF aprakstu lapa; druka ar izvēlētiem slāņiem |
| 1F.1b | LĢIA 4. izdevuma saliktās zīmes: tilti (7.1–7.8), iela 2.8, ceļš ievalkā 5.10, krituma rādītājs 8.5; saraksts [MAP-SYMBOLS](MAP-SYMBOLS.md), 7. Pēc kopīgās integrācijas |
| 1F.2 | Slāņi un leģenda dalībnieka interaktīvajā kartē (RouteWrite); vadītājs nosaka redzamos slāņus un atļautos zīmēšanas instrumentus |
| 1F.3 | ISOM 2017-2 un ISSprOM 2019-2 (vajag oficiālo tekstu ar izmēriem), distances apzīmējumi pēc standarta, IOF XML imports un eksports |
| 1F.4 | Pārējie LĢIA mērogi: 1:2000, 1:10 000, 1:25 000, 1:100 000 |
| 1F.5 | Mācību situācijas: varianti vienai kartei, soļi pa kārtai, nodošana RouteDemo un RouteLab; uzdevumi «atpazīsti apzīmējumu» |
| 1F.6 | Taktiskie līnijveida un laukuma apzīmējumi pēc APP-6(D) kontroles pasākumu daļas |

**Stāvoklis:** 1F.1 ir izstrādāts un testa vidē (5.19.513, dzinējs 0.38.0), gaida aprobāciju A01 un A02 [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100). Pārējie posmi nav sākti.

**Gatavs (1F.1), kad** vadītājs kartē atrod un uzliek punktu, līniju, bultu un laukumu, izdrukā ar leģendu, izslēdz slāni dalībniekam, saglabā un atver vēlreiz; vecās kartes atveras bez izmaiņām.

### 1G. Terrain & Planning — reljefs un teritoriju plānošana (nākotnes posms)

**2027-01-02, īpašnieka prasība:** saglabāt nākamās attīstības idejas pēc zemes plānošanas rīka salīdzinājuma ar RouteMap Studio un Virtual Compass V2. **Plānots, nav sākts.** Pašreizējās prioritātes ir licencēšana, Google sinhronizācija un kopīgā aprobācija; integrāciju un jaunu funkciju ieviešanu sāk tikai pēc īpašnieka atsevišķa lēmuma. Kamēr Studio ir aizņemts, īpašnieks var atļaut datu avotu izpēti un izolētu prototipu citā zarā (bez kopīgā dzinēja, moduļu, aktīvo zaru vai testa vides maiņas). Neatver otru karšu dzinēju.

**Esošais pamats (pārbaudīts GitHub):** kopīgajā dzinējā `engine/map/layers.js` jau ir OSM, LVM OSM, LĢIA topo 1:10 000 un 1:50 000, ortofoto, Esri Topo, pārgājienu un velo taku, dzelzceļa, jūras zīmju un režģu slāņi. Topogrāfiskās pamatkartes var saturēt augstumlīnijas, bet dzinēja slāņu katalogā nav atsevišķi vadāma augstumlīniju, reljefa ēnojuma vai nogāžu slīpuma slāņa. Studio `apps/map/path.js` jau iegūst maršruta augstuma paraugus, rāda augstuma, stāvuma un posmu grafikus, kāpumu/kritumu un minimumu/maksimumu. Jau ir arī KP, maršruti, zonas, zīmēšana, simboli, versijas, Undo un precīza druka. Pirms jebkāda darba atkārtoti inventarizēt aktuālo Studio/V2 kodu; esošo pārņemt un papildināt, nevis dublēt. Saistīt ar 1F un [ROUTE-PLANNING-GAPS.md](ROUTE-PLANNING-GAPS.md), kur jau paredzētas mērīšanas, nogāžu un maršrutu variantu funkcijas.

| ID | Prioritāte posmā | Plānotā funkcionalitāte |
|---|---|---|
| TP-A | P1 — vispirms | **Reljefs:** augstums pie kursora (telefonā pieskaroties), izvēlēta punkta augstums, starpība starp A un B, slīpums un mērījuma profila papildinājumi arī ārpus maršruta. Ieslēdzams, izslēdzams reljefa ēnojums (hillshade) virs ortofoto/topo. Atsevišķs ieslēdzams **Augstuma līnijas** (horizontāles) slānis ar augstuma uzrakstiem un atbilstošu intervālu/mērogu, slāņa caurspīdību un leģendu. Augstuma punktu uzraksti atsevišķi. Nogāžu slīpuma krāsu slāni izvērtēt ar pieejamo DEM precizitāti. |
| TP-B | P1 — pēc A vai neatkarīgi | **Teritorijas un mērījumi:** platība (m²/ha), perimetrs, līniju garums un malu izmēri; mērogam atbilstoši taisnstūri ar platumu/garumu metros, apļi ar rādiusu un daudzstūri. Izmēru ievade, vilkšana, rotācija, dublēšana, fiksēšana/atbloķēšana, automātiski izmēru uzraksti; rediģēšana bez KP, pēc vajadzības mērīšana līdz robežai vai starp objektiem. Viena ģeometrija un Undo/Redo. |
| TP-C | P2 | **Slāņi un plāna varianti:** grupēt objektus, sakārtot slāņu secību, nosaukumus, caurspīdību, redzamību un leģendu. Salīdzināt darba zonas un alternatīvas A/B/C, saglabāt nosauktus variantus bez pamatkartes dublēšanas. Izvērtēt neatkarīgus pārslēdzamus papildslāņus: ūdeņi, grāvji/meliorācija, ēkas, zemes robežas/kadastrs, meži un aizsargājamās teritorijas; tikai tad, ja pieejams atbilstošs atļauts avots un skaidra aktualitāte. Esošās pamatkartes, taku slāņus un kartogrāfiskās zīmes nedublēt. |
| TP-D | P3 — pēc A/B | **Mācību integrācija:** RouteLab/RouteDemo reljefa nolasīšanas, horizontāļu, augstuma starpību, slīpuma, platību/perimetru un teritoriju plānošanas uzdevumi. Studio/V2 nodod kartes versiju un atļautos slāņus RouteCards/RouteWrite/RouteGo/RoutePlay pēc esošajiem līgumiem. Dalībnieks redz tikai vadītāja atļauto; mācību atbildes neizpauž. |

**Datu avotu priekšizpēte (pirms A/C ieviešanas).** Salīdzināt LĢIA/LVM GEO un citus publiski pieejamus DEM, WMS/WMTS vai vektordatu avotus, pārbaudīt atļauto izmantošanu, atribūciju, izšķirtspēju, augstuma atskaites sistēmu (piem., LAS-2000,5 tikai tad, ja avots to apstiprina), kartes mērogu, teritorijas tvērumu, kešošanu, drukāšanu, pieprasījumu limitus un izmaksas. Nedrīkst izmantot cita produkta privātos datus, kartes, kodu vai dizainu; iedvesma ir vispārīga funkcionalitāte. Ja precīzi dati nav pieejami, rāda to skaidri, neģenerē nepatiesas horizontāles vai viltus precizitāti. Maksas avots vai jauns serveris tikai pēc īpašnieka apstiprinājuma.

**Pieņemšana (vēlāk):** viena kopīga slāņu un mērījumu sistēma Studio un V2; pārbaudīts atbilstoši avotam un deklarētai precizitātei, ar LKS-92/UTM, abiem kartes ziemeļu režīmiem, kalibrētu karti, ortofoto, datoru/telefonu un drukas mērogu. Slāņu izslēgšana nemaina ģeometriju; saglabāšana, atvēršana, eksports un sinhronizācija saglabā iestatījumus un iepriekšējās kartes. Bez ģeogrāfiskas piesaistes nerāda reālo augstumu; bez datiem/tīkla paredz skaidru statusu. Jauni lauki tikai savietojami, nepārrakstot jau izdotus uzdevumus. Pirms ieviešanas vienoties par datu līgumu, apjomu un vienotu atbildīgo (Studio/kopīgais dzinējs); pārējie aģenti pēc saskaņotas nodošanas.

### 2A. RouteGo: pirmā pilnā distance

**2026-12-28:** izstrādāts savā zarā kopā ar 4. posma daļu (GPS, brīva secība, rogainings, komandas) un pārbaudīts pārlūkā. Atlicis: aprobācija ar īstu telefonu ([ROUTEGO-STATUS.md](ROUTEGO-STATUS.md)).

Pavēles distance ar QR: S → KP1 → KP2 → F. Atzīmes glabā ierīcē, darbs notiek bez tīkla, RouteMaster saņem vienu apstiprināmu rezultātu.

**Gatavs, kad** pēc starta atslēdz tīklu, atkārto KP1, pārlādē lapu un pabeidz; nekas nav zudis un nekas nav dubultojies.

### 2B. RouteTools, RouteDemo, RouteLab

Stāvoklis 2026-12-28: 1. un 3. punkts izstrādāts zarā `claude/project-thread-8yfqub`, gaida praktisko aprobāciju ([ROUTETOOLS-ROUTEDEMO-STATUS.md](ROUTETOOLS-ROUTEDEMO-STATUS.md)). RouteLab pamatfunkcijas izstrādātas zarā `claude/project-thread-vvah3j` ([ROUTELAB-STATUS.md](ROUTELAB-STATUS.md)).

1. V2 instrumenti un tāfele ar V1/V2 repozitorijā esošajiem materiāliem kā RouteDemo.
2. Viena kopīga tēma: demonstrācija RouteDemo un ģenerēts individuāls treniņš RouteLab. Priekšlikums ir «Mērogs un attālumi», jo tam jau ir ģenerators.
3. Trūkstošās tēmas izstrādāt no jauna: direkcijas leņķis, koordinātes, topogrāfiskās kartes, topogrāfiskie apzīmējumi ([inventārs](LEARNING-MATERIALS.md#1-tēmas)).

4. **Oficiālie karšu apzīmējumi** ([LEARNING-SYMBOLS.md](LEARNING-SYMBOLS.md), īpašnieka prasība 2026-12-29). Platforma aptver visu topogrāfiju, sporta orientēšanos, navigāciju un rekreāciju. Pakāpeniski, katru soli sāk tikai ar oficiālu avotu un skaidrām tiesībām:
   1. LĢIA 1:50 000 (izstrādāts), tad 1:10 000 un citi mērogi un izdevumi.
   2. Sporta orientēšanās: ISOM un ISSprOM, tad ISMTBOM, ISSkiOM, ISInOM; latviskie nosaukumi no LOF.
   3. IOF kontrolpunktu apraksti un uzdevumi ar leģendām.
   4. Salīdzinājums LĢIA karte pret sporta karti, krāsu nozīme, objektu fotogrāfijas un kartes fragmenti.
   5. Militāro topogrāfisko karšu apzīmējumi; atsevišķi NATO militāro simbolu bibliotēka.
   6. Civilās navigācijas, tūrisma un rekreācijas sistēmas.

**Gatavs, kad** instruktors uz tāfeles atver V1 tēmu, ieslēdz kompasu uz Studio kartes un parāda aprēķinu; dalībnieks pēc tam to pašu tēmu trenē RouteLab, un aprēķina loģika ir viena.

### 3. RouteAction

Viens skaitlisks uzdevums, ko izsauc gan pēc KP atzīmes, gan no RouteLab. Tikai pēc tam citi veidi: izvēles tests, darbību virkne, stāsta zari.

**Gatavs, kad** pārlāde saglabā atbildi; RouteGo šķir KP punktus no uzdevuma punktiem; RouteLab dod skaidrojumu.

### 4. Kopā

Secība, konflikti un testa vide: [INTEGRATION-PLAN.md](INTEGRATION-PLAN.md).

GPS atzīmes, brīva secība, rogainings, komandas, attālinātie darbi, saliktas nodarbības.

**Gatavs, kad** ir praktiska distance ar īstu telefonu, un vecās kartītes joprojām atveras.

Vēlāk, bez termiņa: apmācību programmas, organizācijas un licences ([PRODUCT-CONCEPT.md](PRODUCT-CONCEPT.md)).

## 6. Pirmais izstrādes uzdevums

**RouteMap Studio: savas kartes ģeogrāfiskā piesaiste ar precizitātes kontroli.** Pilns uzdevums ar datiem, soļiem un pieņemšanu: **[ROUTEMAP-CALIBRATION.md](ROUTEMAP-CALIBRATION.md)**. Izstrādāts 2026-12-26 kopā ar pārējām Studio pamatfunkcijām (imports, tikai mērogs, simulētais režģis, plānotājs, atkārtota izmantošana); gaida vienu kopīgu praktisko aprobāciju. Stāvoklis un nākamais solis: **[STUDIO-STATUS.md](STUDIO-STATUS.md)**.

Testa zaros tas nonāca ar dzinēja PR 47 un RouteMaster PR 93; `main` nav mainīts. **Pašlaik** īpašnieks aprobē testa versiju 5.19.483.

## 7. Lēmumi, kas vēl jāpieņem īpašniekam

Līdz lēmumam darbs balstās uz ieteikumu, un to viegli mainīt.

Pieņemts 2026-12-28: **L5, L20** sākuma vērtības ir rādiuss 30 m, precizitāte 15 m, sods 1 punkts minūtē; tie nav ierobežojumi, vadītājs maina visus distances iestatījumus; dalībnieka ceļu neglabā. **L21** RouteGo ir atsevišķa testa adrese `routego-tests` ([TEST-ENV.md](TEST-ENV.md#routego-adrese)).
Pieņemts 2026-12-29 (metodika): mācībās tikai oficiāli karšu apzīmējumi; E un N paliek, oficiālos X un Y izskaidro; MGRS ciparus nogriež; pielaides ir noklusējums, ko vadītājs maina katram uzdevumam; koordinātu noteicēja iedaļas un mērogus nefiksē, bet ņem no dzinēja, un pēc jaunā universālā noteicēja integrācijas lieto to.

Pieņemts 2026-12-28: **L9** daļa, RouteTools un RouteDemo zīme ir A variants ([BRANDING.md](BRANDING.md)).

Pieņemts 2026-12-27: **L12** ceļš pa ceļiem un takām un augstuma grafiks ir jāpārņem no V1 un jāuzlabo (aprobācijas piezīme H1); ārējiem serveriem nosūta tikai punktu vietas un tikai pēc pogas nospiešanas.

Pieņemti 2026-12-26: **L1** kalibrēšana iet pirms simulētā režģa; **L2** mērķis ir līdz 10 m **katrā** neatkarīgajā pārbaudes punktā, papildus rāda kopējo RMSE un lielāko kļūdu, robeža ir konfigurējama un tās pārsniegšana tikai brīdina; manuālā mēroga kalibrēšana paliek atsevišķa funkcija; visa kalibrēšana ir kopīgajā dzinējā; **L11** vecās Mozello lapas nepārņem un nemeklē, trūkstošos materiālus izstrādā RouteDemo un RouteLab posmā.

| Nr. | Jautājums | Vajadzīgs pirms | Ieteikums |
|---|---|---|---|
| L3 | Pirmās distances veids un vērtējums | 2A | Pavēles distance ar QR |
| L4 | Kas notiek, ja QR pie KP nav nolasāms | 2A | Rakstīts rezerves kods, rezultātā redzams kā cita metode |
| L6 | Pirmā kopīgā RouteDemo un RouteLab tēma | 2B | Mērogs un attālumi |
| L7 | Vai brīvā treniņa rezultāts paliek tikai ierīcē | 2B | Jā; RouteMaster saņem tikai piešķirtu darbu |
| L8 | Jauno formātu nosaukumi un lauki | 2A, 2B, 3 | [Priekšlikumi](ROUTE-DATA-CONTRACTS.md) |
| L9 | RouteAction ikona un krāsa | Moduļa parādīšanas saskarnē | Pa trim variantiem, kad sāk moduli ([BRANDING.md](BRANDING.md)) |
| L10 | Attēlu un karšu izmantošanas tiesības materiālos | RouteDemo publicēšanas | [Saraksts](LEARNING-MATERIALS.md#5-attēlu-un-karšu-tiesības) |
| L19 | Kuras funkcijas no [plānotāju salīdzinājuma](ROUTE-PLANNING-GAPS.md) ieviest nākamās | Maršrutu plānotāja otrās kārtas | Ceļa pievilkšana, ar roku zīmēts ceļš, mērīšana, apgriešana, saules laiki |
| L20 | Apzīmējumu izmantošanas tiesības: LĢIA leģendas, IOF (CC BY-ND), LOF, NATO | Katras sistēmas publicēšanas | [Trūkstošie dokumenti](LEARNING-SYMBOLS.md#5-avoti-tiesības-un-trūkstošie-dokumenti) |
| L13 | V2 testa adrese, kad RouteDemo būs gatavs | 2B noslēguma | Atstāt līdz RouteDemo pieņemšanai |
| L14 | Dzinēja pārcelšana uz Route repozitoriju | Nav steidzams | Pēc 1. posma, ja tas traucē |
| L15, L16, L18 | Ceļvedis: vai rādīt plānoto, dokumenta veids, dalībnieka ceļvedis | 1C | [Īstenoti ieteikumi, gaida apstiprinājumu](USER-GUIDE.md#7-lēmumi-īpašniekam) |

## 8. Ko šis plāns neatļauj

- Apvienot vecus izstrādes zarus veselus pāri 5.18.0.
- Klusi mainīt izdotu kartes vai uzdevuma versiju.
- Veidot otru sinhronizāciju, otru saņemšanas vietu, otru karšu dzinēju vai otru instrumentu aprēķinu.
- Izpildes laikā izsaukt Misija, VK2 vai vecā Virtual Compass vietni.
- Paziņot par publicētu to, kas ir tikai PR vai testa vidē.
