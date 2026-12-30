# Karšu apzīmējumi mācībās

Vienota bibliotēka visai Route saimei. Īpašnieka lēmums 2026-12-29: mācībās lieto tikai **oficiālus, dokumentētus** apzīmējumus; izdomātas zīmes vai nozīmes nedrīkst būt. RouteMaster aptver topogrāfiju, sporta orientēšanos, navigāciju un rekreāciju, ne tikai militāro topogrāfiju. Ievieš pakāpeniski, nevienu virzienu neatmetot.

**Galvenā ir Studio bibliotēka** (īpašnieka lēmums 2026-12-29). Zīmju datus, nosaukumus un zīmējumus uztur Studio kopīgajā dzinējā (`mapEngine.cartography`, V2 mape `engine/cartography/`); atsevišķus oficiālo apzīmējumu zīmējumus te vairs neveido. Šeit paliek uzdevumi, teorija, kategorijas un vērtēšana. Studio tēmas dokuments ir `docs/MAP-SYMBOLS.md` Studio zarā.

| Fails | Loma |
|---|---|
| `apps/learning-content/symbols.js` (`routeSymbols`) | Vienīgā saskarne mācību uzdevumiem. Satur iesaldētu `lgia-topo50@3`, lai atjaunotu jau izdotus uzdevumus |
| `apps/learning-content/symbols-studio.js` (`routeSymbolsStudio`) | Adapteris un ID kartējums. Zīmējumu tajā nav |

**Kā ieslēdzas.** Lapa ielādē abus failus pēc dzinēja. Ja dzinējā ir `cartography`, adapteris pievieno Studio komplektus un noklusējums kļūst `lgia-topo50@2007`. Šī zara dzinējs vēl ir 0.32.0, kur bibliotēkas nav, tāpēc pagaidām redzama 3. versija. Pāreja ir viena koordinēta `engine.lock.json` maiņa kopā ar Studio karšu kodu; mācību kodā nekas nav jāmaina.

**Pārbaudītā Studio versija:** V2 `07c6184`, dzinējs 0.38.0, SHA-256 `8cc5e006…` (no pirmkoda uzbūvēts tas pats, kas Studio `engine.lock.json`). Ar to iziet `route-demo` un `route-tools`; publiskajā repozitorijā nav ne dzinēja, ne LĢIA zīmējumu.

## 1. Sistēmas un stāvoklis

| Sistēma | ID | Stāvoklis | Kas trūkst |
|---|---|---|---|
| LĢIA 1:50 000, 4. izdevums (2007, civilā versija) | `lgia-topo50@2007` | Studio, 173 zīmes; adapteris gatavs | **LĢIA saskaņojums pirms publiskas izdošanas**; ieslēgšana |
| LĢIA 1:50 000, 3. izdevuma leģenda | `lgia-topo50@3` | 85 zīmes, iesaldētas; jaunas neliek | Paliek tikai saderībai |
| NATO taktiskie simboli APP-6(D) | `app6d@D` | Studio, 39 veidi × 4 piederības (MIT); **atsevišķa** izvēle | Latvisko nosaukumu pārskats |
| IOF kontrolpunktu apraksti 2024 | `iscd-2024@2024` | Studio, 181 zīme (BSD-3); atsevišķa izvēle | Latvisko nosaukumu pārskats |
| LĢIA 1:10 000 un citi mērogi | – | Plānots Studio | Apzīmējumu katalogi |
| ISOM (mežs) | `iof-isom` | Plānots | IOF atļauja pārzīmēt vai lietot zīmes |
| ISSprOM (sprints), ISMTBOM (velo), ISSkiOM (slēpes), ISInOM (telpas) | `iof-…` | Plānots | Tas pats |
| LOF materiāli latviski | – | Plānots; latviskie nosaukumi IOF zīmēm | LOF materiāls un atļauja |
| Militāro topogrāfisko karšu apzīmējumi | `mil-topo` | Plānots | Īpašnieka norādīts oficiāls avots |
| Civilā navigācija, tūrisms, rekreācija | – | Plānots | Izvēlēties dokumentētas sistēmas |

## 2. Līgums

- `systems()`: `[{ id, version, title: [lv, en], kind, scales, categories: [{ id, title }], source: { title, url }, terms, confirmed, note }]`
- `list({ system, version, scale, categories })`: `[{ id, title, explain, category, kind, colour, alike, photo, fragment }]`; bez `version` dod jaunāko, uzdevumā vienmēr ieraksta konkrēto.
- `get(id, { system, version })`, `latest(system)`, `draw(id, …)` (SVG elements), `markup(id, …)` (tas pats teksts, strādā arī Node).
- `kind` ir `area`, `line` vai `point`; `alike` ir zīmes, ko bez salīdzinājuma neatšķir (līnijas platums), tāpēc vienā jautājumā tās neliek.
- `photo` (objekts dabā) un `fragment` (kartes izgriezums) ir paredzēti, bet tukši: katram attēlam vajag avotu un tiesības.
- `confirmed: false` nozīmē, ka izdevumu vēl jāapstiprina īpašniekam; tēmā tas ir uzrakstīts.
- Zīmējumā nav nosaukuma vai ID, lai kontrolētā darbā atbilde neaizietu līdzi.
- Kļūdas: `symbol`, `symbol-system`, `symbol-category`.

- `connect(sistēmas, noklusējums)` pievieno sistēmas; esošu `sistēma@versija` nepārraksta.
- `colour` ir viens no: `black`, `red`, `blue`, `green`, `yellow`, `brown`, `orange`, `purple`, `grey`.

**Versijas.** Izdotu ID un tā nozīmi nemaina. Jauns izdevums ir jauna `version` blakus vecajai. ID ir unikāls sistēmā; pilnais nosaukums ir `sistēma@versija/id`.

## 3. Vecie ID un Studio numuri

`routeSymbolsStudio.match(id)` dod `{ system, version, id, relation }` vai `null`. **Izdotu uzdevumu ar to nepārraksta:** tas vienmēr rāda savu versiju. `lgia-topo50@3` ID, secību, kategorijas, krāsas un zīmējumus sargā kontrolsumma `tests/route-demo.cjs`.

**Tā pati zīme (51):** `road-dual`→5.1a · `road-1`→5.1c · `gravel-1`→5.2b · `earth-road`→5.4a · `rail-1`→4.1a · `rail-2`→4.1b · `rail-narrow`→4.9 · `built-dense`→2.4a · `built-sparse`→2.4b · `building`→2.1a · `building-notable`→2.2a · `hospital`→3.18a · `church`→2.3a · `mast`→3.14b · `chimney`→3.1 · `geodetic`→1.1 · `monument`→3.27 · `tank`→3.8a · `wind-turbine`→3.20 · `quarry`→8.16a · `chapel`→3.34 · `ruins`→2.6a2 · `windmill`→3.21 · `watermill`→3.19 · `power`→3.13a · `water-3`→6.5b · `water-0`→6.5a · `height`→8.6a · `contour-index`→8.1 · `contour`→8.2 · `contour-half`→8.3 · `cave`→8.13 · `knoll`→8.10a · `cliff`→8.14 · `embankment`→6.19b · `forest`→9.1 · `forest-open`→9.3 · `shrubs`→9.13 · `park`→9.16 · `orchard`→9.17 · `berries`→9.18b · `forest-wet`→9.7a · `tree-lone`→9.11 · `tree-group`→9.10 · `tree-row`→9.9 · `shelterbelt`→9.8 · `border-state`→10.1 · `border-region`→10.2 · `border-reserve`→10.5 · `border-park`→10.4 · `border-range`→10.6

**Tuvākā zīme, bet cits platums, dalījums vai nosaukums (17):** `road-3`→5.1b · `road-2`→5.1b · `gravel-3`→5.2a · `gravel-2`→5.2a · `track`→5.4b · `homestead`→2.4c · `tower`→3.7b · `water-tower`→3.7a · `cemetery`→3.31a · `water-25`→6.1a · `water-5`→6.5c · `clearing`→9.6 · `forest-young`→9.6 · `allotments`→2.5 · `grass`→9.20 · `bog`→9.24a · `fen`→9.24c

**Studio komplektā nav (17), pieprasīts Issue 100:** `street` (Iela) · `built-industrial` (Industriālā apbūve) · `tower-control` (Kontroles vai vadības tornis) · `radar` (Radars) · `dish` (Paraboliskā antena) · `helipad` (Helikopteru nosēšanās laukums) · `shore` (Krasta līnija) · `bridge-road` (Autoceļa tilts) · `bridge-rail` (Dzelzceļa tilts) · `bridge-foot` (Gājēju tilts) · `hollow-index` (Iedobuma uzsvērtā horizontāle) · `hollow` (Iedobuma pamathorizontāle) · `hollow-half` (Iedobuma pushorizontāle) · `cutting` (Ierakums) · `grass-trees` (Zālājs ar kokiem) · `heath` (Virsājs) · `heath-trees` (Virsājs ar kokiem). Kamēr nav, mācību kartē šiem objektiem paliek 3. versijas zīme.

**Studio atbilde 2026-12-30** (viņu `MAP-SYMBOLS.md`, 7. sadaļa): kartējums pieņemts. Nākamajā bibliotēkas versijā pievienos `street`, `bridge-road`, `bridge-rail`, `bridge-foot`, `cutting`, `shore` un krituma rādītāju iedobumiem (`hollow…`). `built-industrial`, `tower-control`, `radar`, `dish`, `helipad`, `grass-trees`, `heath`, `heath-trees` 4. izdevumā nav; tās paliek 3. versijā, līdz ir oficiāls avots. Bibliotēkas maiņa būs jauna komplekta versija, izdotie uzdevumi nemainās.

Kur kartējums atšķiras no Studio priekšlikuma, tas ir pēc zīmējumu salīdzinājuma: `earth-road` ir 5.4a (tas pats nosaukums «Zemesceļš»); `tower` ir 3.7b (tukšs aplis) un `water-tower` 3.7a (pildīts); `embankment` ir 6.19b (viena līnija); `bog` ir 9.24a un `fen` 9.24c (tas pats raksts). Purviem nozīme atšķiras: 4. izdevumā dala pēc caurejamības, 3. izdevuma leģendā pēc purva veida.

Jaunu zīmi pieprasa Studio (Issue 100), norādot izdevēju, izdevumu un mērogu. Šeit to nezīmē. Vienādus vai bez salīdzinājuma neatšķiramus zīmējumus ieraksta `ALIKE`.

**Pēc ieslēgšanas** arī `ALIKE` un `colourOf` maiņa ir satura maiņa: RouteLab uzdevumus atjauno no sēklas, tāpēc izdotai versijai tos nemaina. Mainītam saturam, arī pieliktām zīmēm tajā pašā izdevumā, vajag jaunu `version`.

## 4. Metodika

| Darbība | Stāvoklis |
|---|---|
| Atpazīt pēc attēla (`symbol-name` 3) | Ir; vadītājs var dot sistēmu, kategorijas un grūtību |
| Izvēlēties zīmi pēc nosaukuma; treniņš pa kategorijām; karšu krāsas | RouteLab, no šīs bibliotēkas |
| Sasaistīt ar objektu dabā | Vajag fotogrāfijas ar tiesībām |
| Salīdzināt LĢIA un sporta kartes | Pēc IOF sistēmas ieviešanas |
| Uzdevumi ar kontrolpunktu leģendām | Zīmes ir (`iscd-2024`), uzdevumi vēl nav |

Vadītājs nosaka sistēmu, kategorijas, sarežģītību, jautājumu skaitu, palīglīdzekļus un vērtēšanu. Iestatījumu lapa pieder RouteLab.

## 5. Avoti, tiesības un trūkstošie dokumenti

Šis ir vienīgais RouteTools, RouteDemo un RouteLab saraksts ar trūkstošajiem materiāliem, metodikas jautājumiem un nenoskaidrotajām tiesībām.

| Avots | Kas zināms | Vajag |
|---|---|---|
| Trīs leģendu attēli no īpašnieka (2026-12-29) | Tie paši lielākā izšķirtspējā ir V2 repozitorijā: `topo503izd600px` (1:50 000, 3. izdevums), `topo502izd600px` (1:50 000, 2.), `topo103izd600px` (1:10 000, 3.). Izdevums nolasīts no faila nosaukuma, uz attēla tā nav | Īpašnieka apstiprinājums |
| [LĢIA](https://www.lgia.gov.lv/) | Atvērto datu lapa min CC BY 4.0, 1:50 000 2. izdevuma lapa CC0; par pašām leģendām skaidra teikuma nav | LĢIA atbilde, vai apzīmējumus drīkst pārzīmēt publiskā mācību rīkā |
| [TOPO50 2.](https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/citi/1_50000_v2/TOPO50%202%20izdevums%20specifikacija.zip) un 3. izdevuma specifikācija | Publiska, bet no izstrādes vides nav sasniedzama | Faili |
| [TOPO10 4. izdevuma dokumentācija](https://www.lgia.gov.lv/lv/topografiskas-kartes-m-110-000-4-izdevuma-dokumentacija) | Tas pats | `Katalogs_ar_apzimejumiem_1.6.7z` |
| [IOF kartēšana](https://orienteering.sport/iof/mapping/), [OMapWiki](https://omapwiki.orienteering.sport/) | ISOM 2017-2 ir CC BY-ND 4.0: pārveidotu versiju izplatīt nedrīkst | IOF atļauja pārzīmēt zīmes interaktīvam mācību rīkam |
| [LOF](https://lof.lv/karsu-apzimejumi) | Automātiska lasīšana liegta | Fails un atļauja |
| 17 vecās zīmes | Deviņas Studio pievienos nākamajā bibliotēkas versijā, astoņām 4. izdevumā avota nav | Oficiāls avots astoņām zīmēm ([saraksts](#3-vecie-id-un-studio-numuri)) |
| Tēmas `norths`, `relief`, `movement` | Teksts un uzdevumi ir, atbildes pārbaudītas automātiski | Īpašnieka metodikas pārbaude |
| NATO | Karšu apzīmējumi un APP-6 militārie simboli ir divi dažādi standarti | Kurš izdevums un vai to drīkst lietot publiski |

Leģendu attēlus, Studio SVG paku un dzinēja būvi publiskajā repozitorijā neliek.
