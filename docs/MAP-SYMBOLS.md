# Kartogrāfiskie apzīmējumi: kopīgā bibliotēka un karšu slāņi

Tēmas dokuments un darba nodošanas lapa. Ar to, [STUDIO-STATUS.md](STUDIO-STATUS.md) un [plānu](ROUTE-ROADMAP.md) (1F. posms) jāpietiek, lai darbu turpinātu cits izstrādātājs vai AI.

## 0. Kur apstājāmies

| Solis | Stāvoklis |
|---|---|
| Inventūra, vecā koda pārskats, avoti | gatavs (1., 2. un 3. sadaļa) |
| Komplekti: LĢIA 1:50 000 (173), IOF apraksti 2024 (181), APP-6(D) mācību komplekts (39 veidi × 4 piederības) | gatavs |
| Dzinējs 0.38.0: katalogs, slāņi, leģenda, apraksti, karte un druka | gatavs; 177 testi un 90 pārlūkā |
| Studio sadaļa «Apzīmējumi», druka, ceļvedis | gatavs, **5.19.513**, testa vidē; gaida īpašnieka aprobāciju A01 un A02 |
| Zīmes RouteWrite interaktīvajā kartē, dalībnieka zīmēšana | **nav**, plāna 1F.2 |
| ISOM, ISSprOM, IOF XML, citi LĢIA mērogi, mācību situāciju varianti, taktiskās līnijas | **nav**, plāna 1F.3 līdz 1F.6 |
| Pāreja RouteTools, RouteDemo un RouteLab uz šo katalogu | **nav**; tikai koordinētā integrācijā ([Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100)) |

**Fiksētais commit citiem moduļiem:** `virtual-compass-v2` `07c6184c319499942a617e1ccdb46c7ec93eaefc`, mape `engine/cartography/`, dzinējs 0.38.0 (SHA-256 `8cc5e006ab73c47896b25e823d3befb7fa2bf14e840ce0f68e3825020def139a`); 0.39.0 (`a98ce2a`) katalogu nemaina. Zari: `claude/project-thread-ahz3y2` un testa zars `claude/project-thread-j83w82`.

**Word dokuments un vektori:** tajā pašā privātajā repozitorijā, `engine/cartography/export/`: `RouteMaster-apzimejumi.docx` (25 lapas ar visām zīmēm), `symbols.json`, `svg/<komplekts>/<kods>.svg` (522), `README.md`, `LICENSES.md`. Publiskajā repozitorijā tos neliek.

## 1. Kas jau bija (nedublēt)

| Vajadzība | Kur ir | Ko dara jaunā sistēma |
|---|---|---|
| Punkti: 5 formas, izmērs, krāsa, uzraksti | dzinējs `map/symbol-shapes.js`, projekta `look` | paliek maršruta punktiem |
| Savs zīmēts simbols | `look.symbols`, Studio «Noformējums» | paliek |
| Zonas (aizliegta, bīstama, ieteicama) ar brīdinājumu par šķērsošanu | projekta `plan`, `map/zone-layer.js` | paliek; laukums apzīmējumu slānī maršrutu nevērtē |
| Maršruts, ceļš pa takām, GPX | projekts, `plan` | paliek |
| Druka, režģis, avota zīmes | `print/` | papildina ar slāņiem, leģendu un aprakstu lapu |
| Dalībnieka karte | `participant.js` | slāni dalībniekam ieslēdz vadītājs |

## 2. Vecā koda pārskats

Pārskatīts: V1 (`src/app/07-mission-planner-v43.js`, `08-mp4-pro-pack.js`, `src/style/10-tactical-router.css`), V1 privātais repozitorijs, V2 zari, arī `wip/local-uncommitted-2026-12-22`, `v2/docs/V2-MIGRATION-ROADMAP.md`. Vecie repozitoriji nav mainīti.

| Iestrāde | Stāvoklis vecajā kodā | Lēmums |
|---|---|---|
| NATO taktiskie apzīmējumi | **nav nevienā zarā** | jauns, 3. sadaļa |
| Bultas, līknes, piezīmes, brīvi laukumi | **nav nevienā zarā** | jauns |
| `10-tactical-router.css` | tikai tumšs krāsu salikums maršruta panelim | neņem; Studio ir sava tēma |
| Zonas ar klikšķiem un dubultklikšķi | ir V1 | jau Studio; zīmēšanas gaitu lieto arī līnijām un laukumiem, papildināta ar stūru vilkšanu un jaunu stūri malas vidū |
| Zīmēšanas lauciņš savam simbolam | ir V2 | jau Studio |
| Projekta varianti A un B (`mp4pro@1`) | ir V1 | mācību situācijas glabā kā atsevišķas kartes kopijas; variantu saraksts ir vēlāks posms |
| Pārklājuma slāņi | ir V1, tikai redzams vai nē | uzlabots: katram slānim atsevišķi «Redzams», «Drukā», «Dalībniekam» |

## 3. Avoti, versijas un tiesības

| Komplekts | Standarts | No kurienes zīmējums | Tiesības |
|---|---|---|---|
| `iscd-2024` | IOF International Specification for Control Descriptions 2024 | Purple Pen simbolu fails, pārnumurēts pēc IOF 2024 un salīdzināts ar oficiālā PDF 6.–17. lapu | BSD 3 punktu licence |
| `lgia-topo50` | LĢIA «Apzīmējumi topogrāfiskajai kartei mērogā 1:50 000», kartes civilajai versijai, 4. izdevums, 2007 | oficiālā kataloga PDF vektori 1:1 | © LĢIA. Licences paziņojuma katalogam nav. Īpašnieks nolēma zīmējumus iekļaut; **pirms publiskas izdošanas jāsaskaņo ar LĢIA** |
| `app6d` | NATO APP-6(D), kodi pēc 20 ciparu SIDC | `milsymbol` 3.0.7; nosaukumi no `stanag-app6` 0.2.0 | abi MIT |

Neko neizdomā: kods, angliskais nosaukums, izmērs un krāsa ir no avota. Latviskie nosaukumi: LĢIA oficiāli; IOF un APP-6 ir **darba tulkojums**, ko īpašniekam jāpārskata.

Vēl nav komplektā: ISOM 2017-2 un ISSprOM 2019-2 kartes simboli (vajag oficiālo tekstu ar izmēriem; IOF lapa automātiski neatveras), LOF papildinājumi (atsevišķs LOF standarts nav atrasts, LOF lieto IOF), LĢIA 1:2000, 1:10 000, 1:25 000 un 1:100 000. OpenOrienteering Mapper datus neņem GPL licences dēļ.

## 4. Kopīgais katalogs: ko lieto citi moduļi

Studio un kopīgais dzinējs ir vienīgais zīmju datu un zīmēšanas uzturētājs (Issue 100). Pilnais zīmes nosaukums ir `komplekts@versija/kods`, piemēram, `lgia-topo50@2007/6.24`. Izdotu kodu un tā nozīmi nemaina; jauns izdevums ir jauna versija blakus vecajai.

| Vajadzība | `mapEngine.cartography` |
|---|---|
| Komplekti: ID, `version`, standarts, izdevējs, gads, avots, licence, tulkojuma statuss | `symbolSets()` |
| Meklēt un filtrēt | `searchSymbols({ text, sets, kinds, group, limit })`, `symbolGroups(set, kinds)` |
| Viena zīme | `findSymbol(set, code)`: `kind` (`point`, `line`, `area`, `description`), `name.lv`, `name.en`, `group`, `parts` |
| Izmērs pēc standarta | `standardSizeMm(symbol)` |
| SVG attēls bez kartes | `symbolPicture(sampleMarks(symbol, w, h), w, h)`, milimetros; attēlā nav nosaukuma vai koda |
| Leģenda | `legendEntries(overlay, items)`, `legendBox(entries, { lang, title })` |
| IOF apraksti | `columnSymbols(column, text)`, `descriptionRows`, `descriptionText`, `routeSheet` |
| NATO kods | `sidc(identity, echelon, entity)`, `readSidc(code)` |

Datu paka bez dzinēja: `export/symbols.json` (`routemaster.symbols`, v1).

## 5. Kartes lauks `overlay`

Neobligāts projekta un publicētās versijas lauks; tikai ar to karte ir `v` 9. Kartes bez apzīmējumiem paliek savā versijā un atveras kā agrāk. Tukšu slāni izņem. Pārbaude: `apps/map/model.js` un dzinēja `cartography/overlay.js`; robežām jāsakrīt.

```
overlay: { factor,                                  // visu zīmju lielums, 0,5 līdz 4; 1 ir standarts
  layers: [{ id, name, visible, print, participant }],  // līdz 20
  items: [                                          // līdz 500
    { id, layerId, type: 'symbol', set, code, at, sizeMm, turnDeg, color, label },
    { id, layerId, type: 'line', set, code, points, color, widthMm, dash, arrow, head, curved, label },
    { id, layerId, type: 'area', set, code, points, color, widthMm, dash, opacity, curved, label },
    { id, layerId, type: 'text', at, text, sizeMm, color, bold } ],
  legend: { title, names, hidden },                 // leģenda rodas pati; te tikai labojumi
  descriptions: { title, course, lengthM, climbM, rows: { [punkta id]: { C, D, E, F, G, H, size, after } } } }
```

- `null` izmērā, platumā vai krāsā nozīmē «kā standartā». Brīvai līnijai, bultai un laukumam `set` un `code` ir `null`. Tie ir lietotāja zīmējumi, nevis standarta zīmes.
- Vietas ir tādas pašas kā punktiem (`wgs84` vai `image`); mainot vai kalibrējot karti, tās pārvietojas līdzi.
- Nezināmu kodu nedzēš, bet zīmē kā «?».
- Drukas profilā neobligāti: `symbols` (`false` izslēdz), `legendAt`, `sheetAt` (`none`, `top-left`, `top-right`, `bottom-left`, `bottom-right`), `sheetRoute`.

**Kas nonāk pie dalībnieka.** Slāņa atzīme `participant` sākumā ir izslēgta. Dalībnieka drukas lapā un tās leģendā ir tikai atzīmētie slāņi. Interaktīvās kartes datos (`participant.js`) lauka `overlay` nav vispār.

## 6. Studio un testi

Kods: `apps/map/marks.js` (izmaiņas un panelis), `editor.js` (likšana un vilkšana), `print.js` (`marksSection`, `optionsFor`), `model.js` (`checkOverlay`).

| Tests | Ko sedz |
|---|---|
| `tests/map-symbols.cjs` | Viss ceļš datorā un telefonā: meklēšana, zīme, bulta, laukums, teksts, NATO, slāņi, atsaukšana, leģenda, IOF apraksti, druka |
| `tests/routemap-store.cjs` | Datu līgums, kļūdaini dati, versija, dalībnieka datos nekas nenonāk |
| `tests/guide.cjs` | Pamācība `map-symbols` |
| Dzinējs: `cartography.test.js`, `engine.browser.js` («apzīmējumi») | Zīmes, leģenda, apraksti, karte, PDF |

Nav pārbaudīts: izmēri uz papīra, īsts telefons.

## 7. RouteTools un RouteDemo 85 zīmju kartējums

**Spēkā ir RouteTools kartējums**: `docs/LEARNING-SYMBOLS.md`, 3. sadaļa, zarā `claude/project-thread-8yfqub` (51 tā pati zīme, 17 tuvākās, 17 trūkst). Tas ir pēc zīmējumu salīdzinājuma, tāpēc aizstāj agrāko Studio priekšlikumu pēc nosaukumiem. Pieņemtās atšķirības: `earth-road`→5.4a · `tower`→3.7b · `water-tower`→3.7a · `embankment`→6.19b · `bog`→9.24a · `fen`→9.24c · `water-25`→6.1a. Purviem sakrīt raksts, ne nozīme: 4. izdevums dala pēc caurejamības, 3. izdevums pēc purva veida, tāpēc uzdevumā tos neapmaina.

**Noteikumi.** Viņu `lgia-topo50@3` (3. izdevuma leģenda) un šeit `lgia-topo50@2007` (4. izdevuma katalogs) ir divi izdevumi. Vecos ID nemaina un neaizstāj; izdots uzdevums paliek savā versijā. Ja komplektā pieliek vai pārzīmē zīmi, komplekta `version` mainās arī tajā pašā izdevumā, jo RouteLab uzdevumus atjauno no sēklas.

### 17 trūkstošās zīmes

Pārbaudīts pēc oficiālā kataloga (LĢIA, 4. izdevums, 2007) teksta un lapu attēliem. Mūsu bibliotēkā ir 173 kataloga zīmes, ne visas.

| Zīme | 4. izdevuma katalogā | Lēmums |
|---|---|---|
| `street` | **2.8** Iela apbūvētā teritorijā | Pārņem bibliotēkas nākamajā versijā |
| `bridge-road` | **7.1**, **7.6** Autoceļa tilts (garāks un īsāks par 60 m) | Pārņem |
| `bridge-rail` | **7.2**, **7.6c** Dzelzceļa tilts | Pārņem |
| `bridge-foot` | **7.8** Gājēju tiltiņš | Pārņem |
| `cutting` | **5.10** Ceļš ievalkā | Pārņem; attiecas uz ceļu, tāpēc nozīmi pārbauda kopā ar RouteTools |
| `shore` | **6.1a** Krasta līnija | Jau ir: tā ir zīmes 6.1a mala. Atsevišķu līniju pievieno kopā ar pārējām |
| `hollow-index`, `hollow`, `hollow-half` | Atsevišķas zīmes nav: horizontāles 8.1–8.3 ar krituma rādītāju **8.5** | Pārņem 8.5; iedobums ir abu salikums |
| `built-industrial` | Laukuma zīmes nav; ir rūpnieciska ēka mērogā 3.2b, 3.3b | Neaizstāj; paliek 3. izdevumā |
| `tower-control`, `radar`, `dish`, `helipad`, `grass-trees`, `heath`, `heath-trees` | **Nav** | Neizdomā; paliek `lgia-topo50@3`, līdz ir oficiāls avots |

Tilti, ielas un ceļš ievalkā ir saliktas zīmes: tās zīmē kopā ar ceļu un upi, tāpēc punkta zīmju importētājs (`import-lgia.py`) tās izlaida. Tās vajag kā līnijas daļu, nevis attēlu. Šajā laidienā tās neliek: tā būtu jauna komplekta un dzinēja versija, bet visi moduļi tagad pāriet uz 0.41.1. Mācību uzdevumi darbojas tālāk ar savu `lgia-topo50@3`.
