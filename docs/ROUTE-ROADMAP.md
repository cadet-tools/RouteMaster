# Route saimes attīstības plāns

**Šis ir vienīgais spēkā esošais nākotnes plāns.** Atjaunots 2026-12-28 pēc īpašnieka precizētā koncepta. Ja cits dokuments, vecāks plāns vai saruna runā pretī, spēkā ir šis. Faktisko koda un laidienu stāvokli vienmēr nosaka Git.

| Vajag | Dokuments |
|---|---|
| Ko tieši pārņemt, no kura faila un kas vēl jāizdara | [ROUTE-TAKEOVER.md](ROUTE-TAKEOVER.md) |
| V1 un V2 mācību materiālu inventārs | [LEARNING-MATERIALS.md](LEARNING-MATERIALS.md) |
| Datu objekti un to versijas | [ROUTE-DATA-CONTRACTS.md](ROUTE-DATA-CONTRACTS.md) |
| RouteDemo (tāfele) un RouteTools (instrumenti) | [ROUTEDEMO-ROUTETOOLS.md](ROUTEDEMO-ROUTETOOLS.md) |
| RouteGo, RouteLab un RouteAction | [ROUTEGO-ROUTELAB.md](ROUTEGO-ROUTELAB.md) |
| RoutePlay: dalībnieka praktiskā izpilde un mācību cikls | [ROUTEPLAY.md](ROUTEPLAY.md) |
| **Nākamais izstrādes uzdevums** | [ROUTEMAP-CALIBRATION.md](ROUTEMAP-CALIBRATION.md) |
| RouteMap Studio datu modelis | [ROUTEMAP-MODEL.md](ROUTEMAP-MODEL.md) |
| Kā sistēma uzbūvēta tagad | [ARCHITECTURE.md](ARCHITECTURE.md) |

Statusa vārdi visos šajos dokumentos:

| Statuss | Nozīme |
|---|---|
| **Publicēts** | Ir laidienā 5.18.0, ko lieto cilvēki |
| **Aprobēts** | Īpašnieks to pārbaudījis ar īstām ierīcēm ([APROBACIJA.md](APROBACIJA.md)) |
| **Automātiski pārbaudīts** | Ir testi, bet nav praktiskas aprobācijas |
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

7. **RoutePlay** (īpašnieka precizējums 2026-12-28) ir dalībnieka praktiskās/fiziskās izpildes vide: orientēšanās un praktiskie RouteAction uzdevumi. RouteGo sagatavo distanci un nosaka tās loģiku; RouteAction sagatavo uzdevumus; RouteWrite paliek rakstiskā darba vide, RouteLab — mācīšanās un treniņi. RoutePlay ievieš vēlāk, pārņemot aprobēto RouteGo dalībnieka izpildi.
8. Paredz izvēles mācību ciklu RouteLab → RouteWrite → RoutePlay; nevienu posmu nepadara obligātu visiem uzdevumiem. RouteLab dalībnieka piešķirtā piekļuve ar kodu ir laikā ierobežota (piemēram, 5 dienas; konfigurācija un licences noteikumi precizējami). Izsniegšanas tiesības nav tas pats, kas dalībnieka bezmaksas izpilde.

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
    G -->|izdota distance| RP["RoutePlay (vēlāk)"]
    A -->|praktiskais uzdevums| RP
    T --> RP
    RP -->|esošais distances rezultāta līgums| M["RouteMaster"]
    G -->|rezultāts līdz RoutePlay migrācijai| M
    L -->|rezultāts| M
    W -->|rezultāts| M
```

Pārtrauktā līnija ir vienreizēja pirmkoda vai satura pārņemšana, nevis savienojums izpildes laikā. Pilnā līnija ir iekšēja funkcijas vai datu nodošana.

## 3. Moduļi

| Modulis | Atbildība | Stāvoklis | Vieta kodā |
|---|---|---|---|
| RouteMaster | Aktivitātes, grupas, saņemšana, rezultāti, sinhronizācija | Publicēts, aprobēts | `apps/master` |
| RouteCards, RouteWrite, RouteCheck | Rakstiskais darbs / maršruta kartīte: sagatavošana, izpilde, vērtēšana | Publicēts, aprobēts | `baseline/routecheck`, `apps/tools`, `apps/write-map` |
| RouteMap Studio | Karšu bibliotēka, piesaiste, KP, maršruti, noformējums, druka, izdotas versijas, nodošana citiem | Publicēts; kalibrēšana pret tiešsaistes karti citā zarā; maršrutu plānotājs plānots | `apps/map` |
| RouteTools | Kompass, koordinātu noteicējs, lineāls, transportieris, kalkulatori; brīvi un iegulti citos moduļos | Instrumenti publicēti RouteWrite kartē; atsevišķs modulis plānots | dzinējs; priekšlikums `apps/route-tools` |
| RouteDemo | Instruktora tāfele un projektors: visa V2 tāfeles pieredze un V1/V2 materiāli | Plānots; avots ir V2 `v2/` | priekšlikums `apps/demo` |
| RouteLab | Individuāli un piešķirti treniņi ar ģenerētiem uzdevumiem un skaidrojumiem | Plānots; ir zīme un vieta saskarnē | priekšlikums `apps/lab` |
| RouteGo | Distances sagatavošana, noteikumi, KP, izvietošana, atzīmju un vērtēšanas loģika; pašreiz arī dalībnieka izpilde | G1–G3 citā zarā, skat. [PR 94](https://github.com/cadet-tools/RouteMaster/pull/94) | `apps/go` citā zarā |
| RoutePlay | Dalībnieka praktiskā izpilde telefonā: orientēšanās un praktiskie RouteAction uzdevumi; saņem izdotu uzdevumu, saglabā progresu, iesniedz rezultātu | Plānots pēc pamata moduļu aprobācijas; pārņem esošo Go dalībnieka vidi | vieta vēl saskaņojama; [ROUTEPLAY.md](ROUTEPLAY.md) |
| RouteAction | Uzdevums, jautājums, darbība vai stāsta solis pēc ierašanās vai cita notikuma | Plānots | priekšlikums `apps/action` |
| Mācību bibliotēka | Viens tēmu, materiālu un ģeneratoru avots RouteDemo un RouteLab | Plānots; divas tēmas gatavas V2 | priekšlikums `apps/learning-content` |

**Uzmanību:** esošā mape `apps/tools` ir RouteCards un RouteCheck integrācija, nevis RouteTools. To nepārdēvē.

### Robežas

| Vieta | Atbild par | Tur nav |
|---|---|---|
| `mapEngine` | Koordinātas, transformācijas, mērījumi, karšu faili, druka, instrumentu ģeometrija | Grupas, konti, sesijas, punkti |
| `apps/map` | Projekts, piesaiste, maršruti, versijas, druka, izdošana | GPS atzīmes, grupu rezultāti, pareizās atbildes dalībnieka kartē |
| RouteTools | Instrumentu komplekts, atļautās iespējas, dzinēja pieslēgšana | Otra instrumentu realizācija |
| RouteDemo | Tāfele un prezentēšana | Obligāta aktivitāte vai konts |
| RouteGo, RouteLab, RouteAction | Savs saturs, noteikumi, versiju pārbaude, rezultātu loģika | Tieša piekļuve cita moduļa iekšējiem datiem |
| RoutePlay | Dalībnieka praktiskā izpilde ar izsniegtu uzdevumu; lieto Go/Action noteikumus | Vadītāja redaktori, rakstiskās kartītes, mācību treniņu ģenerators, otra rezultātu saņemšanas vieta |
| `apps/master`, `apps/family` | Rīku saraksts, konteksts, saņemšana, rezultātu skati, kopijas | Karšu matemātika, distances secības pārbaude |

Moduļi sazinās ar versētām datu paketēm ([ROUTE-DATA-CONTRACTS.md](ROUTE-DATA-CONTRACTS.md)). Studio ir vienīgais ģeometrijas avots: ja RouteGo vajag pārvietot KP, atver Studio.

## 4. Kopīgais dzinējs

- Pirmkods: privātais [virtual-compass-v2](https://github.com/cadet-tools/virtual-compass-v2), mape `engine/`, darba zars `claude/project-thread-j83w82` (PR 3), versija **0.20.4** (`8762121`). Noklusējuma zars `v2-stable-entry` ir vecāks un dzinēja nesatur.
- RouteMaster lieto fiksētu būvi: [engine.lock.json](../engine.lock.json) glabā versiju un SHA-256. API apraksts: `engine/README.md` tajā repozitorijā.
- Dzinējs par moduļiem neko nezina. Tas atvieglo gan RouteTools, gan vēlāku pārcelšanu.

**Pārcelšana uz RouteMaster ir paredzētais nākotnes virziens** (īpašnieka precizējums 2026-12-28); īstenošana atlikta līdz atsevišķam migrācijas lēmumam un koordinētai integrācijai. Kamēr RouteMaster ir publisks, tur neievieto privāto dzinēja pirmkodu vai būvi. Skat. [RELEASE.md](RELEASE.md). Minimums:

1. Pārcelt ar pilnu Git vēsturi; veco repozitoriju atstāt kā arhīvu ar norādi.
2. Pierādīt, ka būve no jaunās vietas ir baits baitā tāda pati (tas pats SHA-256) vai ka atšķirības ir izskaidrotas.
3. Vienu laidienu uzturēt abas vietas; atgriešanās ir iepriekšējā `engine.lock.json` vērtība.
4. Pirms pārcelšanas apstiprināt privātuma, GitHub Actions kvotas un veco saišu saglabāšanas risinājumu; nepārtraukt esošo piegādes ceļu.

### Paralēlo moduļu savietojamība

- RouteMap Studio ir karšu un maršrutu sagatavošanas vide; RouteGo patērē tās versētos karšu, maršrutu un kontrolpunktu datus. RouteTools un RouteDemo izmanto kopīgo dzinēju un tā publisko API, nevis Studio iekšējo saskarni.
- Kamēr moduļus izstrādā paralēli, katrs zars balstās uz fiksētu bāzi un `engine.lock.json`. Jauna Studio funkcija pati par sevi neprasa mainīt pārējos moduļus. Kopīgo līgumu izmaiņas dokumentē [ROUTE-DATA-CONTRACTS.md](ROUTE-DATA-CONTRACTS.md), pēc iespējas pievienojot laukus savietojami un saglabājot vecos lasīšanas ceļus; nesavietojamai izmaiņai vajag versētu migrāciju un saskaņošanu ar pārējiem aģentiem. Neveido otru dzinēju.
- Neveic piespiedu rebase/merge, nepārraksta cita aģenta zaru, kopīgo lock failu vai izvietošanas vidi viņa darba laikā. Aģents saglabā savu statusa dokumentu, commit un norāda pārņemtās bāzes/dzinēja versiju, līgumu izmaiņas un turpmākos soļus.
- Pēc atsevišķās aprobācijas integrators salīdzina PR, saskaņo kopīgās izmaiņas, integrācijas zarā pārbauda Studio → RouteGo (karte, maršruts, KP, rezultāti), Studio un kopīgo instrumentu izmantošanu RouteTools/RouteDemo, kā arī esošos RouteWrite un RouteMaster ceļus un vecos saglabātos datus. Pārbauda arī pilno kombinēto būvi; produkcija tikai pēc īpašnieka apstiprinājuma.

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
5. Simulētais mācību režģis (V2 PR 43, RouteMaster `claude/project-thread-yow1nj-sim`), kad īpašnieks to atļauj izmēģināt.

**Gatavs, kad** īstam attēlam un īstai PDF lapai katrs neatkarīgais pārbaudes punkts ir mērķī (sākumā līdz 10 m); pēc atkārtotas atvēršanas KP un izdotā versija ir tie paši; vienas kartes divi maršruti ar kopīgu KP viens otru nemaina.

### 2A. RouteGo: pirmā pilnā distance

Pavēles distance ar QR: S → KP1 → KP2 → F. Atzīmes glabā ierīcē, darbs notiek bez tīkla, RouteMaster saņem vienu apstiprināmu rezultātu.

**Gatavs, kad** pēc starta atslēdz tīklu, atkārto KP1, pārlādē lapu un pabeidz; nekas nav zudis un nekas nav dubultojies.

### 2B. RouteTools, RouteDemo, RouteLab

1. V2 instrumenti un tāfele ar V1/V2 repozitorijā esošajiem materiāliem kā RouteDemo.
2. Viena kopīga tēma: demonstrācija RouteDemo un ģenerēts individuāls treniņš RouteLab. Priekšlikums ir «Mērogs un attālumi», jo tam jau ir ģenerators.
3. Trūkstošās tēmas izstrādāt no jauna: direkcijas leņķis, koordinātes, topogrāfiskās kartes, topogrāfiskie apzīmējumi ([inventārs](LEARNING-MATERIALS.md#1-tēmas)).

**Gatavs, kad** instruktors uz tāfeles atver V1 tēmu, ieslēdz kompasu uz Studio kartes un parāda aprēķinu; dalībnieks pēc tam to pašu tēmu trenē RouteLab, un aprēķina loģika ir viena.

### 3. RouteAction

Viens skaitlisks uzdevums, ko izsauc gan pēc KP atzīmes, gan no RouteLab. Tikai pēc tam citi veidi: izvēles tests, darbību virkne, stāsta zari.

**Gatavs, kad** pārlāde saglabā atbildi; RouteGo šķir KP punktus no uzdevuma punktiem; RouteLab dod skaidrojumu.

### 3B. RoutePlay — vēlāks praktiskās izpildes posms

Sāk tikai ar atsevišķu īpašnieka uzdevumu pēc esošās RouteGo un vajadzīgo RouteAction funkciju aprobācijas, kopīgo līgumu saskaņošanas un integrācijas bāzes fiksēšanas. RouteLab un RouteWrite turpina patstāvīgi, tos nepārbūvē RoutePlay dēļ. Pārņem Go dalībnieka skatu, saglabā vecās adreses/QR un rezultātu formātus; RouteAction praktiskos uzdevumus izsauc tajā pašā dalībnieka skatā. [ROUTEPLAY.md](ROUTEPLAY.md).

**Gatavs, kad** izdota Go distance ar Action uzdevumu tiek izpildīta telefonā, arī pēc tīkla pārtraukuma un pārlādes, rezultāts vienreiz nonāk Master, un vecie Go/Write ceļi turpina strādāt. Pilna mācību cikla automātiska sasaiste un pašvadīta uzdevumu sagatavošana ir vēlāks paplašinājums, nevis šīs kārtas priekšnoteikums.

### 4. Kopā

GPS atzīmes, brīva secība, rogainings, komandas, attālinātie darbi, saliktas nodarbības.

**Gatavs, kad** ir praktiska distance ar īstu telefonu, un vecās kartītes joprojām atveras.

Vēlāk, bez termiņa: apmācību programmas, organizācijas un licences ([PRODUCT-CONCEPT.md](PRODUCT-CONCEPT.md)).

## 6. Pirmais izstrādes uzdevums

**RouteMap Studio: savas kartes ģeogrāfiskā piesaiste ar precizitātes kontroli.** Pilns uzdevums ar datiem, soļiem un pieņemšanu: **[ROUTEMAP-CALIBRATION.md](ROUTEMAP-CALIBRATION.md)**. Programmēšanu sāk tikai pēc īpašnieka ziņas.

Pamats jau ir uzrakstīts divos zaros un uzliekas uz pašreizējās versijas (pārbaudīta tikai teksta savietojamība, būve un testi nav palaisti): V2 PR 44 commit `cef2fb4` un `9add603`, RouteMaster PR 71 **tikai** commit `5b2ce6f`. Klāt jāizstrādā RMSE, neatkarīgi pārbaudes punkti, konfigurējama robeža ar noklusējumu 10 m un atsevišķa mēroga kalibrēšana. Viss ir kopīgajā dzinējā.

## 7. Lēmumi, kas vēl jāpieņem īpašniekam

Līdz lēmumam darbs balstās uz ieteikumu, un to viegli mainīt.

Pieņemti 2026-12-26: **L1** kalibrēšana iet pirms simulētā režģa; **L2** mērķis ir līdz 10 m **katrā** neatkarīgajā pārbaudes punktā, papildus rāda kopējo RMSE un lielāko kļūdu, robeža ir konfigurējama un tās pārsniegšana tikai brīdina; manuālā mēroga kalibrēšana paliek atsevišķa funkcija; visa kalibrēšana ir kopīgajā dzinējā; **L11** vecās Mozello lapas nepārņem un nemeklē, trūkstošos materiālus izstrādā RouteDemo un RouteLab posmā.

| Nr. | Jautājums | Vajadzīgs pirms | Ieteikums |
|---|---|---|---|
| L3 | Pirmās distances veids un vērtējums | 2A | Pavēles distance ar QR |
| L4 | Kas notiek, ja QR pie KP nav nolasāms | 2A | Rakstīts rezerves kods, rezultātā redzams kā cita metode |
| L5 | GPS rādiuss un precizitātes slieksnis; vai glabā dalībnieka ceļu | 4 | Slieksni nosaka katrai distancei; ceļu neglabā |
| L6 | Pirmā kopīgā RouteDemo un RouteLab tēma | 2B | Mērogs un attālumi |
| L7 | Vai brīvā treniņa rezultāts paliek tikai ierīcē | 2B | Jā; RouteMaster saņem tikai piešķirtu darbu |
| L8 | Jauno formātu nosaukumi un lauki | 2A, 2B, 3 | [Priekšlikumi](ROUTE-DATA-CONTRACTS.md) |
| L9 | RouteTools, RouteDemo un RouteAction ikona un krāsa | Moduļa parādīšanas saskarnē | Vajag īpašnieka paraugu ([BRANDING.md](BRANDING.md)) |
| L10 | Attēlu un karšu izmantošanas tiesības materiālos | RouteDemo publicēšanas | [Saraksts](LEARNING-MATERIALS.md#5-attēlu-un-karšu-tiesības) |
| L12 | Ceļu maršrutēšana un augstuma profils (vajag ārējus serverus) | Maršrutu plānotāja otrās kārtas | Vispirms ar roku iezīmēts ceļš |
| L13 | V2 testa adrese, kad RouteDemo būs gatavs | 2B noslēguma | Atstāt līdz RouteDemo pieņemšanai |
| L22 | RouteLab koda derīguma sākums, termiņš (piemēram, 5 dienas), atkārtota piekļuve un brīvā režīma apjoms | Pirms licenču/piekļuves ieviešanas | Vadītāja izsniegts, ierobežota laika dalībnieka treniņš; bez vadītāja funkcijām |
| L23 | RoutePlay migrācija, dizains, adrese un patstāvīgās praktiskās izpildes robežas | Pirms 3B | Pārņemt aprobēto Go izpildi, saglabāt saites un līgumus |
| L14 | Dzinēja pārcelšanas tehniskais plāns uz RouteMaster (virziens pieņemts) | Pēc paralēlo moduļu integrācijas | Saskaņot privātumu, Actions izmaksas un migrāciju; līdz tam esošais piegādes ceļš |

## 8. Ko šis plāns neatļauj

- Apvienot vecus izstrādes zarus veselus pāri 5.18.0.
- Klusi mainīt izdotu kartes vai uzdevuma versiju.
- Veidot otru sinhronizāciju, otru saņemšanas vietu, otru karšu dzinēju vai otru instrumentu aprēķinu.
- Izpildes laikā izsaukt Misija, VK2 vai vecā Virtual Compass vietni.
- Paziņot par publicētu to, kas ir tikai PR vai testa vidē.
