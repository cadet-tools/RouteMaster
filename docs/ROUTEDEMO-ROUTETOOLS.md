# RouteDemo un RouteTools

Stāvoklis 2026-12-28: abi moduļi un mācību bibliotēka ir **izstrādāti un automātiski pārbaudīti**, gaida vienu kopīgu praktisko aprobāciju; nav publicēti. Kur apstājāmies, kā būvēt un aprobācijas instrukcija: [ROUTETOOLS-ROUTEDEMO-STATUS.md](ROUTETOOLS-ROUTEDEMO-STATUS.md). Secība: [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md), 2B posms.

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

Karšu apzīmējumus abi moduļi un RouteLab ņem tikai no [kopīgās bibliotēkas](LEARNING-SYMBOLS.md).

RouteDemo parādīts atrisinājums nekad nav dalībnieka iesniegums.

## 2. V2 tāfeles funkcijas: pilnais pārbaudes saraksts

Īpašnieka prasība: pārņemt **pilnu** V2 tāfeles pieredzi. RouteDemo tāfele ir pati V2 programma no privātā repozitorija, uzbūvēta ar Route krāsām, valodām un datu vārdtelpu, tāpēc funkcijas nav rakstītas no jauna.

«RouteDemo tests» ir `tests/route-demo.cjs` ar gatavo lapu; vārds šūnā nosauc, kura daļa pārbaudīta. «V2 komplekts» ir tā paša pirmkoda testi privātajā repozitorijā; tie neaptver katru funkciju atsevišķi. **Praktiski uz īstas tāfeles nav pārbaudīta neviena rinda.**

| Joma | Funkcijas | Pārņemts | RouteDemo tests | Cits tests |
|---|---|---|---|---|
| Tāfeles režīms | Palielinātas pogas un nosaukumi, pilnekrāns, pogu izmērs 80–250 % (poga galvenē) | jā | jā | V2 |
| Rīkjosla (doks) | Pārvelkama, vietas izvēle ar bultiņām un priekšskatījumu, rindā, kolonnā vai laukumā, pati paslēpjas; vieta paliek pēc pārlādes | jā | vieta | V2 |
| Instrumentu izvēle | Kompass, koordinātu noteicējs, lineāls, transportieris; ātra pārslēgšana | jā | jā | V2 |
| Kompass | Pele, Shift un Ctrl + ritenītis, divi pirksti, bultas pa 5°, ar Shift 0,5°; azimuta nolasījums | jā | bultas, nolasījums | skāriens |
| Bloķēšana | Viss, izmērs, pamatne vai skala; dubultklikšķis; paliek pēc pārlādes | jā | jā | – |
| Mērogs | «Pēc kartes», sekošana tālummaiņai; nekalibrētā kartē vispirms 1 km | jā | atpazīšana | V2 |
| Koordinātu noteikšana | Divas precīzas metodes ar attēliem un soļiem | jā | jā | – |
| Mērīšana | Posma leņķis un attālums; grādi vai mil 6400; lineāls | jā | posms | V2 |
| Tiešsaistes karte | Slāņi, pārklājumi, meklēšana (adrese, LKS-92, MGRS, WGS-84), mēroga izvēle un josla | jā | atvēršana | V2 |
| Režģis | LKS-92, MGRS; **jauns:** simulētais režģis ar pastāvīgu zīmi | jā | jā | V2 |
| Vietējā karte | Attēls vai PDF, lapas izvēle, pagriešana, kalibrēšana, asa liela lapa; **jauns:** fails un lapa atjaunojas pēc pārlādes | jā | fails, lapa | V2 |
| Kontrolpunkti | Simboli, krāsas, savs zīmējums, posmu tabula, JSON un GPX | jā | likšana, posmi | V2 |
| Plāns un zonas | Tempi, pauzes, ierašanās, zonas, varianti A/B/C, saglabātie plāni | jā | – | V2 |
| Tumšums | Karti aptumšo; dubultklikšķis atceļ; drukā neietekmē | jā | jā | V2 |
| Druka | PDF precīzā mērogā ar režģi, punktiem un kompasu | jā | PDF | V2 |
| Mācību vide | Tēmu izvēlne; materiāls atveras tāfelē un aizverot apstājas; **tagad ir visas sešas tēmas** | jā | jā | V2 |
| Palīdzība | V2 ceļveža saturs pārnests kopīgajā ceļvedī (9 scenāriji); taustiņš H atver to | jā | jā | – |
| Koplietošana | Saite un QR uz to pašu skatu; ved uz RouteDemo | jā | jā | V2 |
| Atcerēšanās | Karte, vieta, slānis, tumšums, doks, instrumentu vieta, pagrieziens un bloķējumi, pogu izmērs | jā | jā | V2 |
| Ierīces | Tāfele, dators, planšete, telefons | jā | dators, 360 px | V2 |
| Bez interneta | Tāfele, demonstrācijas lapa, savi faili, instrumenti, tēmas, druka pēc pirmās atvēršanas | jā | jā | V2 |
| Instalēšana kā lietotnei | RouteDemo un RouteTools, katrs ar savu ikonu | jā | pārlūks atzīst par instalējamu | – |

Neviena būtiska V2 tāfeles funkcija nav izlaista. Salīdzinājums arī ar V1, pa rindām: [audits](ROUTETOOLS-ROUTEDEMO-AUDIT.md#2-funkciju-salīdzinājums).

Ceļu maršrutēšana un augstuma profils, kā V2 nebija, ir RouteMap Studio; RouteDemo atver gatavu Studio karti. Atšķirības no V2: simulētais režģis tāfelē rāda izdomātās koordinātas un attālumus; drukātās lapas uzraksti ir latviski arī angļu saskarnē, jo tos drukā dzinējs.

## 3. RouteTools

- Viena realizācija: dzinēja `createInstruments`. Nosaukumi, ikonas un vadība nāk no `mapEngine.instrumentRegistry`, mērogi, režģa soļi un noteicēji no `mapEngine.scales`, izskata panelis no `createLookPanel`; ģeometriju nepārraksta.
- Jau apstiprināts un nemainās: divas koordinātu metodes, kompasa izskats, vadība ar tastatūru un ritenīti, bloķēšana. Kompasam no dzinēja 0.41 malas mēroga vairs nav, tāpēc nav arī paziņojuma par to.
- Desmit kalkulatori (`calculators.js`): attālums dabā un kartē, mērogs, pārsoļa garums, pārsoļi, noietais attālums, laiks, leņķa vienības, pretējais virziens, direkcijas leņķis un azimuti, koordinātas. Aprēķini ir `calc.js`, bez saskarnes un pārbaudāmi Node; tos lieto arī RouteDemo un mācību uzdevumi.

### Saskarne citiem moduļiem

```js
const kit = routeTools.mount({
  rail, options, canvas, map, engine: mapEngine, // elementi un dzinēja karte
  scale: 25000, demo: false, allowed: ['compass', 'ruler'], // demo: false slēpj nolasījumu un mērīšanu
  saved, changed: () => save(kit.state()),
  project, refresh, // kartes projekts un pārzīmēšana
  compassStart, // neobligāti: skalas sākuma nobīde un izmērs, kā dzinējam
  reader: 'auto', scaleChanged: value => {} // neobligāti, tikai brīvajam rīkam; skat. zemāk
});
kit.show('compass'); kit.setScale(50000); kit.decorate(project); kit.notice('…'); kit.destroy();
```

`demo` pēc noklusējuma ir izslēgts, tāpēc uzdevumā nolasījumi un mērījumi neparādās, ja modulis tos apzināti neieslēdz. RouteWrite savu instrumentu paneli patur (`apps/write-map`); tas nav mainīts. RouteGo, RoutePlay un RouteLab šo saskarni pieslēdz savā zarā.

- **Atļaujas.** Bez `allowed` ir četri ierastie instrumenti. Jauns dzinēja instruments parādās tikai tad, ja modulis to ieraksta `allowed`; dalībniekam tur drīkst būt tikai vadītāja atļautie.
- **Noteicējs.** Bez `reader` komplekts noteicēju nemaina: modulis pats sauc `kit.tools.setReader(id)`, un nepareizu izvēli tas neizlabo. `reader: 'auto'` ir brīvajam rīkam: noteicējs seko kartes mērogam, līdz lietotājs izvēlas citu, un nesaderību parāda brīdinājums.
- **Stāvoklis** `kit.state()` ir `v: 1`; `reader` tajā ir tikai pēc lietotāja izvēles. Vecāki saglabātie stāvokļi atveras.
- **Kas jāpaņem** (RouteGo, RoutePlay): dzinējs 0.41.1 vai jaunāks pēc [ENGINE.md](ENGINE.md), `apps/route-tools/kit.js`, `tools.css`; kalkulatoriem `calc.js` (tikai aprēķini, `routeCalc`) un vajadzības gadījumā `calculators.js` (saskarne, `routeCalculators`). GPS, KP un laiks paliek modulī.
- **Shēmai ārpus kartes** jebkuru instrumentu dod `mapEngine.instrumentPicture()` (no 0.42.0), tikai kompasa skalu `compassDial()`. Savu instrumentu zīmējumu neveido.

| Kur iegults | Kas pieejams | Kur paliek rezultāts |
|---|---|---|
| Atsevišķi vai RouteDemo | Viss komplekts | Nekur; tā ir demonstrācija |
| RouteLab | Uzdevumam vajadzīgie rīki, skaidrojums pēc atbildes | Ierīcē vai RouteMaster, ja piešķirts |
| RouteWrite | Tikai vadītāja atļautie, bez norādēm | Esošais iesniegums |
| RouteGo | Pēc distances iestatījuma | Distances rezultāts |

## 4. Kā salikts

| Daļa | Kur | Publisks |
|---|---|---|
| Lapa ap tāfeli: kartes, savi faili, kalkulatori, pogu izmērs, valoda, ceļvedis | `apps/demo` | jā |
| Tāfele: V2 kods ar tiltu `window.routeBoard` | privātais `v2/route/`, būve `v2/scripts/build-route-demo.mjs` | nē, tikai fiksēta būve pēc `demo.lock.json` |
| Mācību tēmas un ģeneratori | `apps/learning-content` | jā |
| Instrumenti un kalkulatori | `apps/route-tools` | jā |

RouteMap Studio karti RouteDemo tikai nolasa un tāfelē atver kopiju; atpakaļ neraksta neko. Savs fails ir IndexedDB krātuvē `route-demo-files`, iestatījumi `route-suite:v1:demo:` vārdtelpā; ar Drive tos nesinhronizē. V2 lietotāja dati pārlūkā pieder V2 adresei; punktus pārnes ar JSON vai GPX failu.

## 5. Kad gatavs

Instruktors atver RouteDemo uz tāfeles bez konta, izvēlas V1 tēmu par azimutu, ieslēdz kompasu uz Studio kartes un parāda aprēķinu. Dalībnieks pēc tam to pašu tēmu trenē RouteLab. Visas 2. sadaļas rindas ir pārbaudītas.

## 6. Kā RouteDemo un RouteTools aizstāj V2

| V2 daļa | Kur paliek | Kāpēc |
|---|---|---|
| Tāfeles saskarne, doks, demonstrēšana | RouteDemo | Tas ir modulis tāfelei |
| Instrumenti un kalkulatori atsevišķi | RouteTools | Vajag arī bez tāfeles un citos moduļos |
| Kalibrēšana, maršruta plānošana, ceļi, augstums, precīzā druka dalībniekiem | RouteMap Studio | Karti sagatavo vienreiz un lieto visur; tāfelē ātrā kalibrēšana un druka paliek |
| Mēroga un azimuta materiāli, treniņi | Mācību bibliotēka; individuāls treniņš RouteLab | Viens avots abiem |
| Kartes, režģi, instrumentu matemātika, PDF | Dzinējs | Viena realizācija; pārcelšana ir atsevišķs posms |

Apzināti nepārņem: V1 un V2 zīmolu tāfeles fonā, vecās «drīzumā» un pārbaudes lapas, V2 atsevišķo ceļvedi (tā vietā kopīgais), V2 materiālu lapu dizainu un attēlus ar nenoskaidrotām tiesībām (tā vietā pašu zīmētas shēmas), kā arī vecās Mozello lapas (īpašnieka lēmums).

**V2 vidi drīkst slēgt tikai tad, kad:** (1) praktiskā aprobācija uz tāfeles ir pabeigta un būtiskās piezīmes izlabotas; (2) RouteDemo un RouteTools ir publicēti; (3) tāfeles pirmkodam ir pastāvīga vieta (tagad tas dzīvo V2 repozitorijā); (4) lietotāji ir brīdināti un zina, kā pārnest punktus ar failu; (5) V2 un dzinēja testa vide vairs nav vajadzīga dzinēja būvei; (6) īpašnieks to nolemj ([L13](ROUTE-ROADMAP.md#7-lēmumi-kas-vēl-jāpieņem-īpašniekam)). Līdz tam V2 strādā kā līdz šim.
