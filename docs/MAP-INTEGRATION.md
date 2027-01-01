# Karšu integrācija RouteMaster moduļos

Statuss (2026-12-25): darbojas un ir aprobēts (27, 27A–27C). Ieslēdz ar būves slēdžiem; bez tiem kartes daļas nav. Kartes datu modelis: [ROUTEMAP-MODEL.md](ROUTEMAP-MODEL.md). Karšu nodošana jaunajiem moduļiem: [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md).

```mermaid
flowchart LR
    M[RouteMap<br/>karte un maršruts] -->|map.route aploksne| C[RouteCards<br/>jauna kartīte]
    M -->|publicēta versija map-pub| C
    C -->|uzdevums; digitālai kartei arī mp| W[RouteWrite]
    W -->|šifrēts darbs, bez izmaiņām| K[RouteCheck]
    C -->|pārbaudes kopija ar mapLink| K
    K -->|rezultāti, bez izmaiņām| R[RouteMaster]
```

## Slēdzis un būve

| Būve | Rezultāts |
|---|---|
| `node scripts/build-test-site.mjs dist` | Kā līdz šim. Nav RouteMap lapas, dzinēja un saņemšanas |
| `ROUTE_MAP=1` | RouteCards pieņem maršrutu no RouteMap |
| `ROUTE_MAP=1 ROUTE_MAP_ENGINE=<engine.js>` | Papildus `routemap/` lapa un karte RouteWrite |

Dzinējs ir viens skripts ar globālo `mapEngine`. Tā kods nav šajā repozitorijā. `engine.lock.json` fiksē versiju un SHA-256 ([ENGINE](ENGINE.md)); ja fails atšķiras vai trūkst, būve apstājas. Testa būvei ar citu dzinēju vai aizstājēju `tests/routemap-engine-stub.js` pievieno `ROUTE_MAP_ENGINE_UNPINNED=1`; publicējamā būvē to nelieto. Publicētā lapā dzinēja kods ir redzams ikvienam, tāpat kā jebkurai tīmekļa lietotnei.

## Datu līgums

| Lauks | Kur | Nozīme |
|---|---|---|
| `mapLink {projectId, projectRevision, routeId, publishedMapId, calc}` | kartītes ieraksts | No kuras kartes versijas radās atbildes. `calc.exact` ir nenoapaļotās vērtības, tātad atbildes: paliek vadītāja ierīcē un kopijās, ne uzdevumā, ne serverī |
| `mapUse {mode, tools, controls, show}` | kartītes ieraksts | Vadītāja izvēle: `paper` vai `digital`. Nav lauka: RouteMap kartītei (`mapLink`) kartes veids vēl nav izvēlēts un publicēt nevar; pārējām kartītēm un jau publicētiem uzdevumiem tā ir fiziska karte. Lasi ar `toolMapKind(record)`: `digital`, `paper` vai tukšs |
| `mapUse.reader {mode, allowed, change, help}` | kartītes ieraksts | Kas izvēlas koordinātu noteicēja mērogu. Nav lauka: automātiski, atbilstoši uzdevumam. `fixed`: vadītājs; `list`: dalībnieks no `allowed`; `manual`: dalībnieks ieraksta pats |
| `map` | `assignment:` ieraksts | Publicētās kartes versija Master pusē |
| `mp.r {m, a, x, w}` | publiskais uzdevums | `mapUse.reader` kopija publicēšanas brīdī: veids, atļautie, `x: 0` mērogu pēc noteicēja atvēršanas nemaina, `w: 1` brīdina, ja neatbilst režģim (pareizo nenosauc). Nav lauka: automātiski. Atbildes no tā nevar uzzināt |
| `mp.n` | publiskais uzdevums | `mapUse.north` kopija publicēšanas brīdī: `grid` vai `geographic` ir kartes augšpusē, un dalībnieks to nemaina. Nav lauka: izvēlas dalībnieks. Vecāka lapa lauku ignorē |
| `mp {id, h, t, c, s, m}` | publiskais uzdevums | Tikai digitālai kartei: versija, SHA-256, instrumenti, vadība, kartītes mērogs publicēšanas brīdī (bez `s` ir 25 000), tiešsaistes kartes dalībnieka daļa |

- **Saņemšana:** RouteMap ieraksta `sessionStorage` `route-suite:v1:map-handoff:<nonce>` = `{expires, envelope}` un atver `routecards/?map=<nonce>`. Ierakstu nolasa vienreiz. RouteCards vienmēr veido jaunu nepublicētu kartīti; kļūdas gadījumā nepaliek nekas.
- **Aktivitātes un grupas konteksts** ceļo tikai adresē: `?activity=<id>&group=<id>`, tāpat kā citos rīkos, un to pārbauda `routeSuite.context()`. Jaunu datu nav. RouteMaster grupā ir četras izvēles: esoša vai jauna kartīte, esoša (`routemap/?…#<projekts>/cards`) vai jauna (`routemap/?…&new=1`) karte. RouteMap nodod `routecards/?map=<nonce>&activity=&group=`, un RouteCards izveido kartīti uzreiz šai grupai, tāpat kā ar «Jauna kartīte» (`new=1`). Bez konteksta kartīte nonāk tikai bibliotēkā, kā līdz šim.
- **Kartes veids RouteMaster:** kartītei no RouteMap pie uzdevuma redzams «Kartes veids: fiziska / interaktīva / nav izvēlēts». To izvēlas tikai RouteCards.
- **Versijas piesaiste:** grupas nodarbība un pārkārtojums saglabā to kartes versiju, ar kuru tie izveidoti. Jaunāka karte vai izmainīta kartīte izdoto darbu nemaina. Pēc izdošanas vadītājs var pārvietot punktus, publicēt nākamo versiju un arhivēt karti; izdotā versija, uzdevuma saite un vērtējums paliek. Karti ar publicētām versijām izdzēst nevar. To klātienē un attālināti pārbauda `map-to-grade` un `map-remote`.
- **Simulēts mācību režģis:** kartītē `mapLink.calc.grid: 'simulated'` un `calc.simulation`, publicētajā uzdevumā tikai `sim: { scale, realScale }` (arī papīra kartei), rezultātā `detail.sim` un dalībnieka rezultātā `sim`. Reizinātājs vienmēr ir `scale / realScale`; to un tekstus dod `routeSuite.sim`, `simText`, `simChip`. Nodotam uzdevumam režīms vairs nemainās, jauna nodarbība to ņem no kartītes. Vērtēšana un `Code.gs` nemainās, jo atbildes un mērogs kartītē jau ir simulētie. Bez simulācijas uzdevumā, rezultātā un CSV nekā jauna nav.
- **Vērtēšana:** `mapLink` un `mapUse` nav vērtēšanas lauki. Tie atjauno pārbaudes kopiju, bet nepaceļ `reviewRevision` un neaiziet serverim. Tāpēc tos nekad neliek `refs` vai `cfg`.
- **Vadītāja izvēle:** `apps/tools/map-choice.js` RouteCards iestatījumos; pēc publicēšanas to mainīt nevar. **Kartes panelis:** `apps/write-map/`.
- **Noapaļošana:** atbilde kartītē ir 0,1° un 1 m (darba noklusējums, `DEFAULTS` failā `apps/map/model.js`; vadītājs to var mainīt RouteMap). Pielaidi mēra no tās, tāpēc robeža nobīdās ne vairāk kā par 0,05° un 0,5 m. Blakne: rupjāk nolasīta atbilde ir «pielaidē», ne «precīzi»; ar noklusējuma `nearCredit` 100 % punkti nemainās.
- **Nākamais solis, kad serveri tik un tā maina:** pielaidi mērīt no `calc.exact` un noapaļotu atbildi atzīt par precīzu. Tas jāmaina vienlaikus RouteCheck un `Code.gs`, citādi abi vērtējumi atšķirtos.
- **Posmi:** ne vairāk kā 30 vienā kartītē, jo tik pieņem RouteWrite. Studio, dzinējs un serveris pieļauj 60 posmus maršrutā.

## Karte pie dalībnieka

`routeTaskMap` (`apps/tools/task-map.js`) RouteWrite pusē atdod `{data, image}` tikai tad, ja sakrīt kontrolsumma un versija.

- **Tiešsaistes karte** ir pašā uzdevumā (`mp.m`). Septiņiem punktiem tas ir līdz aptuveni 800 zīmēm pirms saspiešanas; robeža ir 1500.
- **Lokāls attēls** uzdevumā neietilpst. Pēc publicēšanas RouteCards rāda pogu «Kartes fails dalībniekiem»; failā ir tikai dalībnieka daļa un attēls. Dalībnieks to atver vienreiz, vēlams pirms sākuma, un ierīce to patur 30 dienas. Ja attēla nav vadītāja ierīcē, uzdevumu ar šo karti nepublicē. Attēla karte vispirms jākalibrē RouteMap, citādi atbildes nevar aprēķināt.
- **PDF karti** digitāli nenodod, jo failā var būt citas lapas.
- Servera izmaiņas nav vajadzīgas.

**Atbildes.** Dalībnieka daļu veido no atļauto lauku saraksta: tajā nav marķējumu, koordinātu kā gatavu skaitļu, leņķu, attālumu, piezīmju un projekta datu. Punkti nav maršruta secībā. Ja vadītājs rāda maršruta līniju, dalībnieks saņem tikai savas kartītes maršrutu; citu maršrutu punkti paliek redzami, ja punkti ir ieslēgti. Robeža paliek: redzamu punktu digitālā kartē var precīzi nomērīt arī ar citu programmu, un no kartes robežām koordinātas var aprēķināt. Digitāla karte nav droša pret apzinātu krāpšanos.

## Glabāšana

| Dati | Rezerves kopija un Drive | «Notīrīt visus datus» |
|---|---|---|
| `route-suite:v1:map:<id>`, `map-pub:<id>` | jā, ar RouteMap pārbaudi; jaunāku `v` pielaiž | jā |
| IndexedDB `route-suite-map` (attēli, PDF) | nē, failu pievieno vēlreiz | jā |
| IndexedDB `route-write-map` (dalībnieka ierīcē) | nē | nē, dzēš pēc 30 dienām, kad atver nākamo karti |

## Testi

| Tests | Ko pārbauda |
|---|---|
| `node tests/map-integration.cjs` | Rezerves kopijas saraksts, dzinēja fiksēšana, parastā būve bez kartēm |
| `node tests/map-flow.cjs <parastā vietne>` | Parasta kartīte un kartīte no kartes līdz vērtējumam; atteiktas nodošanas; versijas piesaiste |
| `node tests/map-remote.cjs <vietne ar ROUTE_MAP>` | Viss attālinātās izpildes ceļš ar digitālu karti (servera kods atmiņā) un uzdevuma QR nolasīšana |
| `node tests/map-context.cjs <vietne ar ROUTE_MAP>` | Četras izvēles RouteMaster grupā, konteksts cauri RouteMap un RouteCards un atpakaļ, ceļš no RouteMap bez grupas; dators un telefons |
| `node tests/map-to-grade.cjs <vietne ar ROUTE_MAP>` | Īstais RouteMap redaktors → RouteCards → RouteWrite → RouteCheck → RouteMaster, trīs veidos: fiziska, tiešsaistes un lokāla karte ar īsto izvēli un paneli |

Kartes paneļa testi `write-map-*`: [ROUTEWRITE-MAP.md](ROUTEWRITE-MAP.md). Vietnei ar `ROUTE_MAP` bez dzinēja der `ROUTE_MAP_ENGINE_UNPINNED=1 ROUTE_MAP_ENGINE=tests/routemap-engine-stub.js`. Kartes flīzes testos ir aizstātas ar attēlu. Nav pārbaudīts: īsts telefons, īsti karšu serveri, uzdevuma QR ar karti nolasīšana ar īstu kameru (nolasīšana no attēla iziet; septiņu punktu kartei QR ir 117 moduļi malā).
