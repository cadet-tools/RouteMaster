# RouteDemo un RouteTools

Stāvoklis 2026-12-26: **plānoti moduļi**. Instrumenti jau darbojas RouteWrite kartē, tāfele darbojas Virtual Compass V2; Route saimē atsevišķu lapu vēl nav. Secība: [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md), 2B posms.

| Modulis | Kam | Ko dod |
|---|---|---|
| **RouteDemo** | Instruktors pie interaktīvās tāfeles vai projektora | Visa V2 tāfeles pieredze, karte no Studio, teorija, demonstrācijas |
| **RouteTools** | Ikviens; arī iegults RouteWrite, RouteLab, RouteGo | Kompass, koordinātu noteicējs, lineāls, transportieris, kalkulatori |

Abiem nav vajadzīgs konts, aktivitāte vai grupa.

## 1. RouteDemo sadaļas

| Sadaļa | Saturs | Kas nodrošina |
|---|---|---|
| Tāfele | V2 darba galds: doks, instrumenti, bloķēšana, karte | V2 `v2/`, RouteTools, dzinējs |
| Materiāli | Teorija, attēli, animācijas, kalkulatori | [Mācību bibliotēka](LEARNING-MATERIALS.md) |
| Kartes | Studio publicētā karte, vieta vai fragments; vietējs attēls vai PDF | RouteMap Studio, dzinējs |
| Demonstrācijas | Risinājums pa soļiem, atklājama atbilde, nākamais piemērs | Tie paši ģeneratori kā RouteLab |
| Prezentēšana | Pilnekrāns, liels teksts un lieli skārienmērķi, sakļaujami paneļi | RouteDemo |

RouteDemo parādīts atrisinājums nekad nav dalībnieka iesniegums.

## 2. V2 tāfeles funkcijas, kas jāsaglabā

Īpašnieka prasība: pārņemt **pilnu** V2 tāfeles pieredzi. Šis ir pārbaudes saraksts; RouteDemo nav gatavs, kamēr kāda rinda trūkst. Avots ir privātais [virtual-compass-v2 `8762121`](https://github.com/cadet-tools/virtual-compass-v2/tree/8762121e11e7baca5d1154a1f688bebd6bbad29b/v2). V2 ir automātiski testi, taču ne katrai rindai atsevišķi, un praktiskas tāfeles aprobācijas ieraksta nav.

| Joma | Funkcijas | Kods V2 |
|---|---|---|
| Tāfeles režīms | Palielinātas pogas un nosaukumi; pilnekrāns; saskarnes mērogs, ko ņem vērā visi izvietojuma aprēķini | `boardToggle` un `getUiScale` failā `js/demo-board-ui.js`, `css/demo-board.css`, `modules/ui/fullscreen.js` |
| Rīkjosla (doks) | Pārvelkama; vietas izvēle ar bultiņām abās malās un priekšskatījumu; rindā, kolonnā vai laukumā; pati paslēpjas un atgriežas ar rokturi | `initDemoDockHandlers`, `modules/dock/` |
| Instrumentu izvēle | Kompass, koordinātu noteicējs (kodā `protractor`), lineāls, transportieris; ātra pārslēgšana dokā | `modules/instruments/board-instruments.js` |
| Kompass | Pamatne, skala, adata; griešana ar peli, Shift + ritenīti, Ctrl + ritenīti, diviem pirkstiem; bultas pa 5°, ar Shift pa 0,5°; azimuta nolasījums | dzinējs `instruments/control.js`, `modules/compass/`, `azimuth-readout.js` |
| Bloķēšana | Viss, izmērs, pamatne vai skala; marķieri; dubultklikšķis bloķē visu | `initDemoCompassHandlers` |
| Mērogs | «Pēc kartes»; sekošana tālummaiņai; nekalibrētā kartē vispirms atzīmē 1 km | `map-fit.js`, `local-km.js`, `map-km.js` |
| Koordinātu noteikšana | Divas precīzas metodes ar attēliem un soļiem | `coordinate-method.js`, dzinējs `methods.js` |
| Mērīšana | Attālums un direkcijas leņķis starp punktiem; grādi vai mil 6400 | `ruler.js`, `angle-unit.js` |
| Tiešsaistes karte | Slāņi, pārklājumi; meklēšana pēc adreses, LKS-92, MGRS, WGS-84; mēroga izvēle un josla; paziņojums par ielādi | `modules/map/online-map.js`, `map-tools.js` |
| Režģis | LKS-92 vai MGRS, skaitļi kartes malās | `map-grid.js`, `grid-store.js` |
| Vietējā karte | Attēls vai PDF, lapas izvēle, pagriešana, kalibrēšana, asa liela lapa | `local-map*.js` |
| Kontrolpunkti | Simboli, krāsas, savs zīmējums, posmu tabula, JSON un GPX | `map-points.js`, `points-*.js` |
| Plāns un zonas | Tempi, pauzes, ierašanās, zonas, varianti A/B/C, saglabātie plāni | `modules/plan/` |
| Tumšums | Karti aptumšo, lai instrumenti ir redzamāki; drukā neietekmē | `initDemoDimmerHandlers`, `map-dimmer.js` |
| Druka | PDF precīzā mērogā ar režģi, punktiem un, ja vajag, kompasu | `modules/print/`, dzinējs `print/` |
| Mācību vide | Tēmu izvēlne; materiāls atveras tāfelē un aizverot apstājas | `modules/ui/materials.js` |
| Palīdzība | Ceļvedis pa soļiem (I), palīdzība (H), Esc | `tour.js`, `help-keys.js` |
| Koplietošana | Saite un QR uz to pašu kartes skatu; atsauksme | `share.js` |
| Atcerēšanās | Kartes vieta, slānis, tumšums, doka un instrumentu vieta pēc pārlādes | `session.js`, `saved-places.js` |
| Ierīces | Tāfele, dators, planšete, telefons stāvus un guļus | `phone-layout.js`, `css/touch.css` |
| Bez interneta | Instalējama lietotne; strādā vietējā karte, instrumenti, materiāli, druka | `scripts/build-web.mjs`; nav publicēts |

Kas V2 trūkst pret V1: ceļu maršrutēšana un augstuma profils. Četru tēmu satura nav arī V1; to izstrādā no jauna šajā posmā. Sīkāk: `v2/docs/V2-GAPS.md` un [inventārs](LEARNING-MATERIALS.md).

Projektora prasību izcelsme (klases tāfele pret individuālu darbu, ap 150 % saskarnes izmērs) ir V2 zarā `wip/local-uncommitted-2026-12-22`, `design-prototypes/product-system/DEMO-BOARD.md`.

## 3. RouteTools

- Viena realizācija: dzinēja `createInstruments`. RouteTools izvēlas instrumentu komplektu un pieslēdz dzinēju; ģeometriju nepārraksta.
- Jau apstiprināts un nemainās: divas koordinātu metodes, kompasa izskats, vadība ar tastatūru un ritenīti, bloķēšana, 7 sekunžu paziņojums par malas mērogu. Kompasa malas centimetri atbilst tikai 1:25 000.
- Kalkulatori: mērogs un attālums (no materiāla), pārsoļi (no plāna aprēķina), leņķa vienības. Funkcija ir viena, saskarnes var būt vairākas.

| Kur iegults | Kas pieejams | Kur paliek rezultāts |
|---|---|---|
| Atsevišķi vai RouteDemo | Viss komplekts | Nekur; tā ir demonstrācija |
| RouteLab | Uzdevumam vajadzīgie rīki, skaidrojums pēc atbildes | Ierīcē vai RouteMaster, ja piešķirts |
| RouteWrite | Tikai vadītāja atļautie, bez norādēm | Esošais iesniegums |
| RouteGo | Pēc distances iestatījuma | Distances rezultāts |

## 4. Pārnešanas kārtība

1. RouteDemo kā Route būves lapa ar V2 kodu un to pašu dzinēju. Darbība nemainās; pievieno Route galveni, valodu un izskatu ([STANDARDS.md](STANDARDS.md)).
2. Atvērt Studio publicētu karti.
3. Materiālus pievienot no kopīgās bibliotēkas.
4. Atsevišķā RouteTools lapa.
5. Pārbaude ar īstu tāfeli vai projektoru pēc 2. sadaļas saraksta.

Jāizlemj pirms koda: V2 kods ir privāts, RouteMaster repozitorijs publisks. Līdz lēmumam par pārcelšanu ([L14](ROUTE-ROADMAP.md#7-lēmumi-kas-vēl-jāpieņem-īpašniekam)) RouteDemo daļu var piegādāt tāpat kā dzinēju: kā fiksētu būvi ar kontrolsummu. V2 lietotāja dati pārlūkā pieder V2 adresei; uz RouteDemo tos pārnes ar failu.

## 5. Kad gatavs

Instruktors atver RouteDemo uz tāfeles bez konta, izvēlas V1 tēmu par azimutu, ieslēdz kompasu uz Studio kartes un parāda aprēķinu. Dalībnieks pēc tam to pašu tēmu trenē RouteLab. Visas 2. sadaļas rindas ir pārbaudītas.
