# RoutePlay stāvoklis

Datums: 2027-01-02. **Izstrādāts zarā, pārbaudīts pārlūkā un izvietots atsevišķā testa adresē; praktiski nav pārbaudīts, publiski nekas nav publicēts.** Koncepts ir `docs/ROUTEPLAY.md` zarā `main`.

## 1. Bāze

| | |
|---|---|
| Zars | `claude/project-thread-kjxsnr`, melnraksta [PR 98](https://github.com/cadet-tools/RouteMaster/pull/98) uz RouteGo zaru |
| Fiksētā bāze | RouteGo `claude/project-thread-ul0i95`, commit `ab74537`; kopīgā daļa pārņemta kā faili no `51bcbf0` (PR 94 šis darbs nemaina) |
| Dzinējs | 0.41.1, SHA-256 `7976dc8b…645556`, virtual-compass-v2 `0b9115e`; iepriekšējais 0.32.0 ir `engine.lock.json` laukā `previous` |
| Kopīgā būve | `integration/2027-01` `1110967` (5.19.682), dzinējs 0.43.0. Šī zara `240776c` tur vēl jāpārņem Studio. Šajā zarā dzinējs paliek 0.41.1; saderība ar 0.43.0 ir pārbaudīta (6. sadaļa) |
| Testa adrese | <https://routeplay-tests.cadet-latvia.workers.dev>, īpašnieka atļauja 2026-12-29, piekļuves frāze kā citām testa vidēm ([TEST-ENV.md](TEST-ENV.md)) |
| Pārņemšana | Kārtība un piekļuves: [HANDOVER.md](HANDOVER.md); kartīte: [`handover/routeplay.json`](../handover/routeplay.json) |
| Aprobācijas punkti | [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100), P01 līdz P04 |

Šī lapa ir par RoutePlay. Citu moduļu STATUS lapas šajā zarā (Studio, RouteGo) ir kopijas no pārņemšanas brīža; jaunākās ir to pašu zaros. `node scripts/handover.mjs table` šajā zarā rāda tikai RoutePlay; visus moduļus tas rāda Studio zarā, kur ir visas kartītes.

## 2. Kas darbojas

**Dalībnieks (`/routeplay/`)**

- Atver starta QR, saiti, vairākus QR vai īso kodu; vārds vai komanda; gatavības pārbaude pasaka tikai pārbaudīto.
- Kartes fails: lejupielāde no vadītāja saites ar progresu vai faila izvēle; kontrolsumma; bez kartes nevar startēt ne ar pogu, ne zīmi, kodu vai GPS; ja karte pazūd distances laikā, to ielādē kartes skatā.
- Atzīmes ar QR, rakstītu kodu vai GPS; vājš, vecs vai tāls GPS mērījums netiek piedāvāts. Automātiska GPS atzīme tikai, ja vadītājs to ieslēdzis (noklusējums ir ar roku): trīs derīgi mērījumi pēc kārtas, vismaz 6 sekundes, noteiktā secībā tikai nākamais KP; startu un finišu vienmēr apstiprina pats. **Dabā tā nav pārbaudīta.**
- Karte: nākamais un apmeklētie punkti, sava vieta, viss ekrāns, griešana pēc telefona virziena, ja atļauta. Instrumenti ir no kopīgā dzinēja uzdevuma mērogā: tikai vadītāja atļautie, noteicēja mērogs pēc vadītāja noteikuma, izskatu maina dalībnieks.
- Kompass: izslēgts, manuālais (dzinēja instruments), automātiskais (telefona sensors) vai abi. Ripu zīmē dzinējs (`mapEngine.compassDial`). Magnētiskie, ģeogrāfiskie un kartes režģa ziemeļi ir atsevišķi; pēdējos divus rāda, ja vadītājs norādījis deklināciju (režģim vajag arī zināmu vietu). Bez sensora datiem virzienu nerāda; GPS kursu par virzienu nelieto.
- Kalkulatori no RouteTools (`calc`): tikai tie, ko vadītājs atļāvis; rēķina no ierakstītā un par distanci neko nezina.
- Neto laiks, atlikušais laiks, neitrālais laiks; praktiskie uzdevumi ar atlikšanu, mēģinājumiem un laika robežu; finišs, posmu laiki (ja atļauts), nodošana ar QR, kodu vai internetu.
- Viss turpinās pēc pārlādes un bez interneta. Pievienojama sākuma ekrānam. Latviski un angliski, gaiša un tumša.

**Vadītājs (RouteGo)**

- Jaunie noteikumi un pieturu iestatījumi ir pie pārējiem; ja tos nelieto, viss ir kā agrāk. Distancei bez jaunajām iespējām var izvēlēties RouteGo lapu vai RoutePlay.
- «Nodot karti ar saiti»: šifrēts fails vadītāja paša krātuvē; saiti saglabā tikai tad, ja fails no tās tiešām nolasās un ir pareizs.
- Rezultāti pa distancēm, grupām un versijām: kopējais, neitrālais un neto laiks, posmu salīdzinājums, CSV, druka ar vārdiem vai tikai kodiem. Vietas nevienam nenosūta automātiski.
- Posmus salīdzina tikai tad, ja abi gājuši no tā paša punkta uz to pašu. Posmam ar neitrālo laiku labāko nenosaka.
- Praktisko uzdevumu atbildes un vērtēšana; to punkti stāv atsevišķi no KP punktiem.
- Izvietotājs atzīmē arī savāktās zīmes.

## 3. Laika uzticamība

Laiku skaita telefons, un tas **nav drošs avots**. Kad ir internets, lapa pie starta, finiša un savienojuma atjaunošanās salīdzina telefona pulksteni ar servera laiku. Ja starpība distances laikā mainās vairāk par 5 sekundēm, rezultātam ir «Pārbaudi». Ja salīdzināt nevarēja, vadītājs redz, ka laiks nav pārbaudīts.

## 4. Faili

| Vieta | Kas tur ir |
|---|---|
| `apps/play/` | Lapa, skati, `compass.js` (tikai sensors), `calculators.js`, `action.js`, zīmes priekšlikums `brand/` |
| `apps/route-tools/` | `calc.js` un `calculators.js` bez izmaiņām no RouteTools `9a83d8e`; labo tikai RouteTools |
| `apps/go/run/session.js` | Kopīgā izpilde RouteGo un RoutePlay: glabāšana, atzīmes, GPS, karte, nodošana. Tāpat `map-link.js`. **`apps/go` īpašnieks ir RouteGo**; šeit to nelabo, bet pārņem |
| `apps/go/model.js`, `store.js` | `v` 2 lauki, neto laiks, posmi, darbības, pulksteņa pārbaude |
| `apps/go/analysis.js`, `leader.js` | Posmi, vietas, CSV; vadītāja ekrāni |
| `apps/action-demo/` | Demonstrācijas uzdevumi (`tasks.js`) un atbildes tikai vadītājam (`answers.js`) |
| `test-env/routeplay/demo/` | Paraugu lapa; tikai būvē ar `ROUTE_PLAY_DEMO=1` |
| `scripts/build-test-site.mjs` | RoutePlay būve ar savu `sw.js` un krātuvi `route-play-*` |

Pārņemtais ar avotiem: [ROUTE-TAKEOVER.md](ROUTE-TAKEOVER.md), 5. sadaļa. Dati un saderība: [ROUTE-DATA-CONTRACTS.md](ROUTE-DATA-CONTRACTS.md), «RoutePlay: `v` 2».

**Krātuve.** Vadītāja distances, izdošanas, rezultāti un karšu apraksti ir `localStorage`, jo tur tos lasa RouteMaster, datu kopija un sinhronizācija; karšu attēli jau ir IndexedDB. Pārlūks `localStorage` dod ap 5,2 miljoniem zīmju **visiem moduļiem vienā adresē kopā**. Distance aizņem ap 2 300, izdošana 4 700, rezultāts 1 200, karte 2 500 zīmju, visi RoutePlay paraugi ap 31 000. Tāpēc pāreja uz IndexedDB ierakstiem nav vajadzīga; vajadzīga bija aizsardzība pret pilnu krātuvi:

- Saistītus ierakstus raksta tikai caur `routeGoStore.atomic(localStorage, view => …)`: saglabājas visi vai neviens.
- Paraugu lapā kļūda pasaka, kas noticis, ka nekas nav mainīts, un kas aizņem vietu; poga kļūst par «Mēģināt vēlreiz».
- Dalībniekam pirms starta pārbauda, vai ir vieta 40 000 zīmēm un vai karte tiešām saglabāta. Ja vieta beidzas distancē, atzīme paliek atvērtajā lapā, un pulksteņa joslā ir «Saglabāt vēlreiz». Ja lapu tad aizver, atzīme pazūd; par to brīdina.

**Darbības saskarne.** RoutePlay no avota prasa tikai `find(id, revision)`, kas dod uzdevumu bez atbildes, un atdod `{stopId, id, revision, try, startedSec, elapsedSec, status, answer}`. Kad būs RouteAction, nomaina avotu `apps/play/action.js` beigās un vērtētāju vadītāja pusē.

**Dzinējs.** Jaunu versiju pārņem tikai ar `scripts/engine.mjs adopt` ([ENGINE.md](ENGINE.md)). Moduļa testi ir `engine.modules.json`; RoutePlay vietne tajā ir `play`. Testa adresi izvieto tikai pēc līguma un RouteGo, RoutePlay, saņemšanas un sinhronizācijas testiem.

**Vecās adreses.** `/routego/run/`, izdotie QR un KP zīmes strādā. Ja distance pieder RoutePlay, RouteGo lapa uz to pāriet, saglabājot kodu.

## 5. Palaišana

Dzinēju uzbūvē no privātā repozitorija commit `0b9115e` ([HANDOVER.md](HANDOVER.md), «Tukša mašīna»). RoutePlay vajag savu būves mainīgo:

```bash
ROUTE_MAP=1 ROUTE_PLAY_DEMO=1 ROUTE_MAP_ENGINE=<engine.js> node scripts/build-test-site.mjs /tmp/s/RouteMaster
python3 -m http.server 3036 --directory /tmp/s
node tests/play-flow.cjs http://127.0.0.1:3036/RouteMaster/
```

Atver `http://127.0.0.1:3036/RouteMaster/routeplay/demo/` un nospied «Sagatavot paraugus». Ir trīs distances: pilnā ar visām iespējām un četriem izdomātiem rezultātiem, rogainings komandai un agrākā RouteGo distance. Simulētais GPS ir tikai šajā būvē, tikai pēc ķekša, un dalībnieka lapā to redz pārtrauktā rāmī. Telefonā pārlūks kameru, GPS un darbu bez interneta dod tikai `https` adresē, tāpēc telefonam ir testa adrese; to pēc katras koda izmaiņas atjauno `routeplay-env.yml`.

## 6. Izpildītie testi

2026-12-30, Chromium, īstais dzinējs 0.41.1, servera kopija atmiņā, izdomāti dati: `node scripts/engine.mjs check <0.41.1> --current <0.32.0>`.

| Modulis | Izgājuši |
|---|---|
| Dzinēja līgums 0.32.0 → 0.41.1 | jā |
| RoutePlay: `play-model`, `play-flow`, `play-checks` (`play-storage` un `play-cycle` pievienoti 2027-01-02) | 3 no 3 |
| RouteGo: `go-model`, `go-analysis`, `go-flow`, `go-modes`, `go-settings`, `go-rules`, `go-tools`, `go-demo`, `go-check` | 9 no 9 |
| Saņemšana, sinhronizācija, serveris, vērtēšana (`RouteCheck`) | 6 no 6 |
| RouteMap Studio, RouteCards, RouteWrite | 47 no 47 |

Pirmajā reizē neizgāja divi. `go-demo`: RouteGo testa vides būvē bija arī RoutePlay, kas pārņem `v` 2 distances; tagad `ROUTE_GO_DEMO=1` būvē RouteGo ir viens, kā tā adresē. `write-map-panel` (RouteWrite) zem slodzes ir nestabils: viens pats iziet; kods un tests ir Studio faili bez izmaiņām.

`play-flow` pārbauda: šifrētu karti ar saiti otrā ierīcē (arī trūkstošu un bojātu failu); startu tikai ar karti; darbu bez interneta un pārlādi vidū; nepareizu, svešu un atkārtotu zīmi; QR, kodu, GPS (vāju, tālu) un automātisko GPS atzīmi; simulētu kompasu (atļauja liegta, neabsolūts, pazudis); instrumentu izskatu; kalkulatorus; uzdevumus; veco RouteGo distanci un adresi; rogainingu komandai; vadītāja rezultātus. Lapas platumu pārbauda 390 un 320 px.

`play-checks` (Issue 100, B07 un B08 datora daļa) pārbauda: bez vadītāja atļaujas GPS pie punkta pati neatzīmē; ar atļauju neatzīmē pie vāja signāla un garāmejot, bet stāvot atzīmē tieši vienreiz; liegts GPS un kamera, tad rakstīts kods; nepareizs un atkārtots KP kods bez interneta; sods par katru iesākto minūti vadītāja rezultātos; bojātu rezultāta kodu nepieņem, un tas pats rezultāts ar kodu divreiz un vēl internetā dod vienu ierakstu; «Saņemt rezultātu» un atpakaļceļš; katrai izvēles rūtiņai un dalībnieka vadīklai savs nosaukums, rūtiņas ar tastatūru; starta kodā un uzdevumā nav KP kodu.

`play-storage` (Issue 100, `QuotaExceededError`) pārbauda: paraugu sagatavošanu ar 0, 3 000, 12 000, 20 000 un 28 000 brīvu zīmju, kļūdu rakstīšanas vidū, citu kļūdu, aizvērtu lapu un dubultu klikšķi; iepriekšējie dati vienmēr paliek, un atkārtojums izdodas. Dalībniekam: karte, ko nevar saglabāt, un atzīme pilnā telefonā.

`play-cycle` ar klikšķiem iziet visu ceļu: karte no attēla un punkti Studio, maršruts, RouteGo distance un izdošana, RoutePlay bez interneta un pēc pārlādes, rezultāts RouteMaster un apstiprināšana. Tikai kalibrēšanas skaitļus ieliek tests. Karte pēc izdošanas mainās, izdotā distance ne.

**2027-01-02, dzinējs 0.43.0** (SHA-256 `3bf7b7bd…ba15ce`): vietējā kopijā no `integration/2027-01` `1110967` ar šī zara `240776c` izmaiņām iziet `play-model`, `play-flow`, `play-checks`, `play-storage`, `play-cycle`, `go-model`, `go-analysis`, `go-flow`, `go-modes`, `go-settings`, `go-rules`, `go-tools`, `go-check`, `go-storage`, `family`, `intake-recovery` un `sync-merge` (17 no 17). Būve bija bez RouteDemo tāfeles; `go-demo` ar RoutePlay būvi neder, to pārbauda RouteGo. Šajā zarā ar 0.41.1 iziet visi pieci RoutePlay testi, un RouteGo testi bez `go-demo`.

2026-12-31 pēc RouteGo `6115128` pārņemšanas atkārtoti RoutePlay un RouteGo testi (12 no 12); pārējās rindas ir no 2026-12-30, jo to kods nav mainīts. Kopīgajā būvē (`integration/2027-01` `60addb0` ar šī zara failiem, dzinējs 0.42.0, vietējā kopija bez RouteDemo tāfeles) iziet tie paši 12, `family`, `intake-recovery` un `sync-merge`.

Testa adresē izvietots `240776c`; 2027-01-02 pirms izvietošanas izgāja RoutePlay 5 no 5, RouteGo 10 no 10 un `RouteCheck` 6 no 6, tiešsaistē `play-storage`, `play-cycle`, `go-storage` un `play-flow`, `play-checks`, `go-flow`, `go-modes`, `go-settings`, `go-rules`, `go-tools`, `go-check`.

Tiešsaistes pārbaude tūlīt pēc izvietošanas vienreiz saņēma veco failu (`routeGoMapLink is not defined`) un, atkārtota bez izmaiņām, izgāja. Pirms kļūdas meklēšanas darbu palaid vēlreiz.

Tukša mašīna, 2026-12-30: no GitHub klonēti abi repozitoriji, uzbūvēts dzinējs 0.41.1 ar to pašu SHA-256, uzbūvēta vietne, un `engine.mjs check <engine.js> RoutePlay` izgāja. 2026-12-31 atkārtots ar `2546ee9` un arī RouteGo: 12 no 12. Mape bija tukša, bet GitHub konts tas pats; ar citu kontu nav mēģināts.

RouteMaster pilnais komplekts (`run.cjs`, `module-flow`) šajā zarā nav palaists; Studio to palaida kopīgajā būvē pirms šiem labojumiem, un tas izgāja.

## 7. Praktiski nav pārbaudīts

- Android Chrome un iPhone Safari: kamera, GPS, kompass, darbs bez interneta, sākuma ekrāns, vibrācija, skaņa.
- GPS precizitāte un automātiskā atzīme dabā; akumulators garā distancē.
- Īsta Google Drive un Dropbox saite. Ja krātuve lapai neļauj nolasīt failu, vadītājs to redz jau saites pārbaudē un dod failu citādi.
- Divu telefonu un vairāku komandu vienlaicīgs darbs; druka uz papīra.

## 8. Zināmās robežas

- Lapas aizvērtā stāvoklī GPS nedarbojas; ceļu neieraksta. Attēli, video un tiešraides izsekošana nav veidoti: vajag īpašnieka lēmumu.
- Dzinējs (arī 0.43.0) karti ekrānā negriež, tāpēc RoutePlay griež attēlu, un tajā laikā karti nebīda un instrumentus nelieto. Vajadzīga dzinēja funkcija.
- Attālumu mēra ar lineālu un kalkulatoriem. RouteTools mērīšanas līnija rāda gatavu atbildi, tāpēc distancē tās nav. Slāņus dalībnieks nepārslēdz.
- Kas testētāja pārlūkā bija aizpildījis krātuvi, nav zināms: paraugi un RouteMaster dati to nevar. Nākamreiz to parāda kļūdas paziņojuma pēdējā rinda.
- PDF karti dalībniekam nevar nodot; tas ir arī RouteGo un RouteWrite ierobežojums.
- Demonstrācijas uzdevumi nav RouteAction: vadītājs tos nevar rediģēt.
- RouteMaster rezultātu tabulā ir KP punkti; praktisko uzdevumu punkti ir RouteGo.
- Vietu publicēšana dalībniekiem ir druka vai CSV; tiešsaistes tabulas nav.

## 9. Īpašnieka lēmumi

1. Datu formāts `v` 2 un RoutePlay zīme (`apps/play/brand`, tikai priekšlikums).
2. Attēli kā pierādījums, izsekošana un RouteAction saturs.

**Jau izlemts, vēlreiz nejautā (2026-12-29 un 30):**

- PR 94 un 98 paliek melnraksti; apvieno un publicē tikai ar īpašnieka atļauju. PR 94 paliek patstāvīgi aprobējama RouteGo versija.
- Distances izpildes loģika ir viena. `apps/go` labo RouteGo zarā; RoutePlay kļūdu apraksta Issue 100 un pārņem nosauktu commit. Kopīgās RouteMaster kļūdas nodod Studio.
- Atzīme ar roku ir noklusējums. Automātisko režīmu pirms publiskas nodošanas pārbauda dabā ar īstu telefonu.
- Dzinējs ir vienīgais instrumentu, mērogu un apzīmējumu avots; savas oficiālās zīmes neveido. Jaunu instrumentu dalībnieks redz tikai tad, ja vadītājs to atļāvis.
- Vecās RouteGo adreses un izdotie QR paliek derīgi.
- Attēlus, video un kustības vēsturi nevāc. RouteAction un tiešraides izsekošanu nesāk bez atsevišķa uzdevuma, un demonstrāciju nesauc par gatavu funkciju.

## 10. Aprobācija

Pirms iziešanas ārā telefonā vienreiz atver testa adresi un ievadi piekļuves frāzi.

1. Datorā atver `https://routeplay-tests.cadet-latvia.workers.dev/RouteMaster/routeplay/demo/`, nospied «Sagatavot paraugus».
2. Telefonā noskenē pirmās distances starta kodu no vadītāja lapas un izvēlies kartes failu.
3. Pārbaudi kameru, ieslēdz lidmašīnas režīmu un sāc.
4. Noskenē 31 un 32, pārlādē lapu, apskati neitrālo laiku, karti, instrumentus ar «Izskats», kalkulatoru un abus kompasus.
5. Pie 33 izpildi uzdevumu, pie 34 raksti kodu, pie 35 atliec un tad pabeidz uzdevumu, finišē.
6. Izslēdz lidmašīnas režīmu un datorā skaties rezultātu, posmus un CSV; novērtē mezglu.
7. Ārā uztaisi savu distanci ar GPS: vispirms ar roku apstiprināmu, tad to pašu ar automātisku atzīmi. Pieraksti, vai kāds KP atzīmējas par agru, par vēlu vai garāmejot. Salīdzini automātisko kompasu ar īstu.
8. Atkārto 2. līdz 6. soli ar iPhone.

## 11. Integrācija un atgriešanās

Secību visiem moduļiem nosaka Studio: [INTEGRATION-PLAN](https://github.com/cadet-tools/RouteMaster/blob/claude/project-thread-ahz3y2/docs/INTEGRATION-PLAN.md). Kopīgais zars `integration/2027-01` ar dzinēju 0.43.0 jau ir izveidots; to maina tikai Studio.

1. Labo šajā zarā un Issue 100 nosauc commit; Studio to pārņem. `apps/go` abos zaros ir vienāds (`51bcbf0`). Kopīgajā zarā pieliek izmaiņas, nevis veselus failus: Studio tur ir pievienojis noteikumu `north`. Kods apvienojas bez konfliktiem; konflikti ir tikai `AGENTS.md` un `engine.modules.json`.
2. Kopīgajā zarā testu saraksti ir `engine.modules/routeplay.json` un `routego.json`: tur jāpieliek `play-storage` un `play-cycle` (`play:url`) un `go-storage` (`map:url`).
3. Atgriešanās: apvienošanas commit atsauc. `v` 1 dati paliek lasāmi. `v` 2 distances agrākā versija neatvērs, bet neizdzēsīs; tāpēc pirms atsaukšanas pabeidz iesāktās.

**Nākamais solis:** īpašnieka aprobācija telefonos (P01 līdz P04).
