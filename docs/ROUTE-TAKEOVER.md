# Pārņemšanas tabula

Atjaunots 2026-12-26. Kas jau ir uzrakstīts, kur tas atrodas un kas jāizdara, lai tas strādātu Route saimē. Secība un pieņemšanas kritēriji: [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md). Mācību materiāli: [LEARNING-MATERIALS.md](LEARNING-MATERIALS.md). Tāfeles funkcijas pa vienai: [ROUTEDEMO-ROUTETOOLS.md](ROUTEDEMO-ROUTETOOLS.md).

Statusi ir skaidroti [plānā](ROUTE-ROADMAP.md). «Darbojas avotā» nozīmē, ka funkcija ir avota projekta strādājošā kodā; rakstiska praktiskas pārbaudes ieraksta par to nav, tāpēc Route vidē tā jāpārbauda no jauna.

| Avots | Fiksētā versija | Piekļuve |
|---|---|---|
| RouteMaster | [`f885b3b`](https://github.com/cadet-tools/RouteMaster/tree/f885b3be86b8ee3d22df90281a2687759e920ff8), 5.18.0 | publisks |
| Virtual Compass V1 un V2, dzinējs | [`8762121`](https://github.com/cadet-tools/virtual-compass-v2/tree/8762121e11e7baca5d1154a1f688bebd6bbad29b), 0.20.4 | privāts |
| Misija, v47 | [`d0d0b34`](https://github.com/cadet-tools/misija/tree/d0d0b3436b211e9ccc5e2a56226a54b587fb77c0) | publisks, tikai lasa |
| VK2, V17 | [`c0a975e`](https://github.com/cadet-tools/VK2/tree/c0a975ed5c215b1e0409f5035a16ab06e1893c3a) | publisks, tikai lasa |

V1 pirmkods ir V2 repozitorijā (`src/app/`). Publiskajā `virtual-compass` ir tikai paziņojums par nepieejamību. Privātā koda saturu šajā publiskajā repozitorijā nekopē.

## 1. RouteMap Studio

| Funkcija | Avots | Statuss | Atlikušais darbs |
|---|---|---|---|
| Karšu bibliotēka, KP, maršruti, versijas, druka, nodošana RouteCards | `apps/map` | Publicēts, aprobēts | – |
| Kalibrēšana ar zināmām koordinātām | dzinējs `calibrate`, `apps/map/editor.js` | Publicēts, automātiski pārbaudīts | Īsts skenējums un PDF |
| Kalibrēšana, saskaņojot ar tiešsaistes karti: pāri, pārklājums, kļūda metros, atsaukšana | [V2 PR 44](https://github.com/cadet-tools/virtual-compass-v2/pull/44) `engine/calibration/`; Studio commit `5b2ce6f` ([PR 71](https://github.com/cadet-tools/RouteMaster/pull/71)) | Testa vidē (5.19), automātiski pārbaudīts | Praktiskā aprobācija |
| Tikai mēroga kalibrēšana (1 km nogrieznis) | V1 `src/app/12-precision-calibration.js`, V2 `v2/js/modules/instruments/local-km.js` | Testa vidē (5.19), automātiski pārbaudīts (dzinējs `scaler.js`) | Praktiskā aprobācija |
| Pāru faila imports | Misija [`align.js`](https://github.com/cadet-tools/misija/blob/d0d0b3436b211e9ccc5e2a56226a54b587fb77c0/align.js), VK2 [`admin.html`](https://github.com/cadet-tools/VK2/blob/c0a975ed5c215b1e0409f5035a16ab06e1893c3a/admin.html); lasītājs PR 44 `pair-file.js` | Testa vidē (5.19), automātiski pārbaudīts | Pārbaudīt ar īstu Misija un VK2 failu |
| Simulētais mācību režģis | [V2 PR 43](https://github.com/cadet-tools/virtual-compass-v2/pull/43); RouteMaster zars `claude/project-thread-yow1nj-sim` | Testa vidē (5.19), automātiski pārbaudīts | Praktiskā aprobācija |
| V2 punktu pārvēršana kartes projektos | dzinējs `projectsFromV2` (`engine/project/from-v2.js`) | Testa vidē (5.19), automātiski pārbaudīts: «Ņemt no faila vai citas kartes» | – |
| GPX 1.1, V2 punkti, `mp4pro@1` lasīšana | V2 `v2/js/modules/map/points-format.js` | Testa vidē (5.19), automātiski pārbaudīts (`engine/plan/points-format.js`) | – |
| Temps, pauzes, soļi, ierašanās laiki, termiņš | V1 `src/app/08-mp4-pro-pack.js`; labotā versija V2 `v2/js/modules/plan/plan-math.js` | Testa vidē (5.19), automātiski pārbaudīts (`engine/plan/schedule.js`) | – |
| Maršruta varianti A/B/C, mapes, birkas, zonas | V2 `v2/js/modules/plan/` | Testa vidē (5.19), automātiski pārbaudīts; varianti ir atsevišķi maršruti, zonas shēmā v6 | Mapes un birkas nav pārņemtas: Studio karšu bibliotēkai to nav |
| Punktu secības maiņa velkot | V1 `src/app/07-mission-planner-v43.js` | Pārņemts Studio (`apps/map/ui.js`), automātiski pārbaudīts | Praktiskā aprobācija |
| Ceļu maršrutēšana, pagriezieni | V1 `07-mission-planner-v43.js` (OSRM) | Pārņemts un paplašināts Studio (`apps/map/path.js`): kājām, velosipēds, auto, taisne | Praktiskā aprobācija ar īstu serveri |
| Augstuma profils | V1 `08-mp4-pro-pack.js` (Open-Meteo) | Pārņemts Studio, kopējās tēmas krāsās, ar kursoru kartē un kāpumu laikā | Praktiskā aprobācija ar īstu serveri |
| KP leģenda un izvietošanas lapa | VK2 kartes fragments un KP apraksts | Darbojas avotā; statuss pārņemts RouteGo zarā | Drukas profils Studio; KP zīmes un statuss ir RouteGo |

V1 leņķis ir īstais azimuts, Studio leņķis ir režģa direkcijas leņķis. Pārnesot skaitļus nesajaukt.

## 2. RouteTools

| Funkcija | Avots | Statuss | Atlikušais darbs |
|---|---|---|---|
| Kompass, koordinātu noteicējs ar divām metodēm, lineāls, transportieris | dzinējs `engine/instruments/`, `createInstruments` | Publicēts (RouteWrite karte), aprobēts; atsevišķa lapa `apps/route-tools` izstrādāta | Praktiskā aprobācija; iegulšana RouteLab un RouteGo |
| Vadība ar peli, ritenīti, tastatūru, pirkstiem; bloķēšana; 7 s paziņojums | `engine/instruments/control.js`, `apps/write-map/panel.js` | Publicēts, aprobēts | Saglabāt bez izmaiņām |
| Pielāgošana mērogam un režģim | dzinējs `checkInstruments` | Publicēts | – |
| Azimuta nolasījums, mērīšana ar lineālu, mil vienība | V2 `azimuth-readout.js`, `ruler.js`, `angle-unit.js` | Izstrādāts `apps/route-tools`, automātiski pārbaudīts | Praktiskā aprobācija |
| Mēroga kalkulators | V2 `v2/materials/merogs-un-attalumi.html` | Izstrādāts `apps/route-tools/calc.js`, automātiski pārbaudīts | Praktiskā aprobācija |
| Pārsoļu kalkulators | soļu aprēķins V2 `plan-math.js` | Izstrādāts `apps/route-tools`, automātiski pārbaudīts | Praktiskā aprobācija |

## 3. RouteDemo un mācību bibliotēka

| Funkcija | Avots | Statuss | Atlikušais darbs |
|---|---|---|---|
| Pilnā tāfele: doks, instrumenti, karte, druka, plāns, ceļvedis | V2 `v2/` | Izstrādāts `apps/demo`, automātiski pārbaudīts | Praktiskā aprobācija uz tāfeles; [saraksts](ROUTEDEMO-ROUTETOOLS.md) |
| Ceļvedis, kas izceļ pogu | V2 `v2/js/modules/ui/tour.js` | Pārņemts kopīgajā [ceļvedī](USER-GUIDE.md), automātiski pārbaudīts | – |
| Darbs bez interneta un instalēšana | V2 `v2/scripts/build-web.mjs` | Izstrādāts un automātiski pārbaudīts | Praktiskā aprobācija: instalēšana īstā ierīcē |
| Tāfeles lietošanas koncepts un prototipi | V2 zars `wip/local-uncommitted-2026-12-22`, `design-prototypes/product-system/` | Dizaina materiāls | Lasīt pirms RouteDemo izkārtojuma |
| Tēmas, demonstrācijas, ģeneratori | V1 un V2 materiāli | Izstrādāts `apps/learning-content`, automātiski pārbaudīts | Metodikas apstiprinājums; [inventārs](LEARNING-MATERIALS.md) |

## 4. RouteLab

| Funkcija | Avots | Statuss | Atlikušais darbs |
|---|---|---|---|
| Mēroga uzdevumu ģenerators ar skaidrojumu, 10 jautājumi | V2 `merogs-un-attalumi.html` | Ģenerators ir kopīgajā bibliotēkā (`exercises.js`) | RouteLab lapa un rezultāts |
| Azimuta apmācība (5 soļi) un paštests, divi varianti | V2 `azimuts.html` | Ģeneratori ir kopīgajā bibliotēkā, pielaide ±3° | RouteLab lapa un rezultāts |
| Individuāla uzdevuma skats | prototips `student-learn-detailed.html` (tas pats `wip` zars) | Dizaina materiāls | Izmantot kā ideju |
| Piešķirta darba saņemšana un vērtējums | `apps/master/intake.js`, rezultātu lapa | Publicēts kartītēm | Jauns datu veids |

## 5. RouteGo

| Funkcija | Avots | Statuss | Atlikušais darbs |
|---|---|---|---|
| KP reģistrēšana, secības un dublikātu kontrole, laiks | Misija [`index.html`](https://github.com/cadet-tools/misija/blob/d0d0b3436b211e9ccc5e2a56226a54b587fb77c0/index.html): `handleKp`, `registerKp`, `nextKP` | Pārņemts RouteGo zarā | `apps/go/model.js` `mark`, `nextIndex`, uz pieturām |
| KP kods, rezultāta pakošana, sods par kavējumu, punkti | Misija [`common.js`](https://github.com/cadet-tools/misija/blob/d0d0b3436b211e9ccc5e2a56226a54b587fb77c0/common.js): `kpCode`, `encodeResult`, `score` | Pārņemts RouteGo zarā | Sods un punkti: `score`. Kods: jauns, garāks; pakošanai lieto Route šifrēšanu |
| GPS ierašanās ar precizitātes nosacījumu | Misija `index.html`: rādiuss 30 m pēc noklusējuma, 30 s gaidīšana, labākais mērījums | Pārņemts RouteGo zarā | `near`, `distance`; 30 s gaidīšanas vietā dalībnieks pats apstiprina. Rādiuss un slieksnis ir distances iestatījumi |
| Gatavības pārbaude pirms darba bez tīkla | Misija `offlineCheck`, `sw.js` | Pārņemts RouteGo zarā | `apps/go/run/session.js` un savs `sw.js` |
| Garu datu nodošana ar vairākiem QR | Misija [`transfer.js`](https://github.com/cadet-tools/misija/blob/d0d0b3436b211e9ccc5e2a56226a54b587fb77c0/transfer.js) | Nav ņemts | Lietotas esošās `RCS1:` daļas |
| Izvietotāja skats: KP, kartes fragments, statuss «Izvietots» | VK2 [`index.html`](https://github.com/cadet-tools/VK2/blob/c0a975ed5c215b1e0409f5035a16ab06e1893c3a/index.html): `drawCrop`, `togglePlaced` | Pārņemts RouteGo zarā | `apps/go/run/run.js`, izvietotāja daļa |
| Rinda bez tīkla, kas nepazaudē jaunāku izmaiņu | VK2 `queueControlStatus`, `syncPendingOps` | Pārņemts RouteGo zarā | Princips: katram KP jaunākais laiks uzvar (`place`), rezultātu sūta, līdz tas apstiprināts |
| Kompasa nolasījuma izlīdzināšana | VK2 `index.html` (`c0a975e`): `smoothAngle`, `circularMean`, `stableCompassHeading`, `orientationHandler` | Pārņemts RoutePlay zarā | `apps/play/compass.js`; neabsolūtu leņķi atšķirībā no VK2 nepieņem. GPS izlīdzināšana nav ņemta |
| Karte ar saiti: Google Drive un Dropbox adreses, lejupielāde ar progresu, izmēra robeža | Misija `linked-map.js`, `hosted.js` (`d0d0b34`) | Pārņemts RoutePlay zarā | `apps/go/map-link.js`; fails ir šifrēts, formāts paliek `map.participant-file` |
| Distanču bibliotēka, kopija ar citu KP kopu | Misija [`library.js`](https://github.com/cadet-tools/misija/blob/d0d0b3436b211e9ccc5e2a56226a54b587fb77c0/library.js) | Pārņemts RouteGo zarā | `apps/go/store.js` `duplicate`; karte un KP paliek Studio |

## 6. RouteAction

| Funkcija | Avots | Statuss | Atlikušais darbs |
|---|---|---|---|
| Skaitlis, intervāls, teksts, norādes, mēģinājumi | Misija `openTask` un `common.js` `taskCheck` | Izskatīts | Kas ņemams: [ROUTEGO-ROUTELAB.md](ROUTEGO-ROUTELAB.md#ko-routeaction-pārņems-no-misija) |
| Uzdevumu paraugi, arī mērogs un kompass | Misija [`tasks.js`](https://github.com/cadet-tools/misija/blob/d0d0b3436b211e9ccc5e2a56226a54b587fb77c0/tasks.js) | Darbojas avotā | Atlasīt |
| KP ziņas, stāsts, faktu atklāšana, redaktors | Misija [`editor.js`](https://github.com/cadet-tools/misija/blob/d0d0b3436b211e9ccc5e2a56226a54b587fb77c0/editor.js) | Darbojas avotā | Vēlākā kārta |

**Atbilžu drošība:** Misija atbildi pārbauda dalībnieka ierīcē pēc jaucējvērtības. Īsai atbildei to var uzminēt. Ja atbildei jāpaliek pie vadītāja, ierīce glabā tikai ievadīto, un vērtē RouteMaster.

## 7. Ko nepārņem

- Misija un VK2 vietnes, kontus, dalībnieku datus, piekļuves kodus un datubāzi.
- Karšu attēlus, kuru tiesības nav Route īpašumā, arī `lof-map.jpg` abos projektos.
- Saknes `app.js` un `style.css` RouteMaster repozitorijā: tie ir agrākais prototips.
- V1 `app.js` kā veselumu: tas ir saliktais fails, avots ir `src/app/`.

Misija un VK2 nav licences faila; abi pieder īpašniekam, tāpēc koda pārņemšanu nosaka īpašnieka lēmums. Trešo pušu bibliotēkas tajos paliek ar savām licencēm.

## 8. Atvērtie zari un PR

Stāvoklis 2026-12-26. Neviens nav jāapvieno vesels. Kalibrēšana, simulētais režģis un pārējais 5.19 saturs testa zaros nonāca ar dzinēja PR 47 un RouteMaster PR 93.

| PR vai zars | Saturs | Ko ar to darīt |
|---|---|---|
| [V2 PR 3](https://github.com/cadet-tools/virtual-compass-v2/pull/3) | Viss dzinējs un V2 līdz 0.20.4 | Dzinēja bāze. V2 PR 1, 2 un 4 saturs tajā jau ir |
| [V2 PR 43](https://github.com/cadet-tools/virtual-compass-v2/pull/43) | Simulētais režģis, shēma v4 | Saturs ir testa zarā ar PR 47 |
| [V2 PR 44](https://github.com/cadet-tools/virtual-compass-v2/pull/44) | Kalibrēšana pret tiešsaistes karti | Pārcelts, saturs ir testa zarā ar PR 47 |
| [RouteMaster PR 71](https://github.com/cadet-tools/RouteMaster/pull/71) | Studio simulētais režģis **un** kalibrēšana | Pārcelts, saturs ir testa zarā ar PR 93 |
| RouteMaster `claude/project-thread-yow1nj-sim` | Simulētais režģis RouteCards, RouteWrite un rezultātos | Saturs ir testa zarā ar PR 93 |
| [RouteMaster PR 74](https://github.com/cadet-tools/RouteMaster/pull/74) | Testi | Pārskatīt atsevišķi |
