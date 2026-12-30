# RoutePlay stāvoklis

Datums: 2026-12-29. **Izstrādāts zarā, pārbaudīts pārlūkā un izvietots atsevišķā testa adresē; praktiski nav pārbaudīts, publiski nekas nav publicēts.** Koncepts ir `docs/ROUTEPLAY.md` zarā `main`.

## 1. Bāze

| | |
|---|---|
| Zars | `claude/project-thread-kjxsnr`, melnraksta [PR 98](https://github.com/cadet-tools/RouteMaster/pull/98) uz RouteGo zaru |
| Fiksētā bāze | RouteGo `claude/project-thread-ul0i95`, commit `ab74537` (PR 94 šis darbs nemaina) |
| Dzinējs | virtual-compass-v2 `b1b03a6`, 0.32.0; `engine.lock.json` nav mainīts |
| Testa adrese | <https://routeplay-tests.cadet-latvia.workers.dev>, īpašnieka atļauja 2026-12-29, piekļuves frāze kā citām testa vidēm ([TEST-ENV.md](TEST-ENV.md)) |
| Aprobācijas punkti | [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100), P01 līdz P04 |

## 2. Kas darbojas

**Dalībnieks (`/routeplay/`)**

- Atver starta QR, saiti, vairākus QR vai īso kodu; vārds vai komanda; gatavības pārbaude pasaka tikai pārbaudīto.
- Kartes fails: lejupielāde no vadītāja saites ar progresu vai faila izvēle; kontrolsumma; bez kartes nevar startēt ne ar pogu, ne zīmi, kodu vai GPS; ja karte pazūd distances laikā, to ielādē kartes skatā.
- Atzīmes ar QR, rakstītu kodu vai GPS; vājš, vecs vai tāls GPS mērījums netiek piedāvāts. Automātiska GPS atzīme tikai, ja vadītājs to ieslēdzis: trīs derīgi mērījumi pēc kārtas, vismaz 6 sekundes; startu un finišu vienmēr apstiprina pats.
- Karte: nākamais un apmeklētie punkti, sava vieta, instrumenti, viss ekrāns, griešana pēc telefona virziena, ja atļauta.
- Kompass: izslēgts, manuālais (dzinēja instruments), automātiskais (telefona sensors) vai abi. Magnētiskie un ģeogrāfiskie ziemeļi ir atsevišķi. Bez sensora datiem virzienu nerāda; GPS kursu par virzienu nelieto.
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
| `apps/play/` | Lapa, skati, `compass.js`, `map-link.js`, `action.js`, zīmes priekšlikums `brand/` |
| `apps/go/run/session.js` | Kopīgā izpilde RouteGo un RoutePlay: glabāšana, atzīmes, GPS, karte, nodošana. Izdalīta no `run.js` |
| `apps/go/model.js`, `store.js` | `v` 2 lauki, neto laiks, posmi, darbības, pulksteņa pārbaude |
| `apps/go/analysis.js`, `leader.js` | Posmi, vietas, CSV; vadītāja ekrāni |
| `apps/action-demo/` | Demonstrācijas uzdevumi (`tasks.js`) un atbildes tikai vadītājam (`answers.js`) |
| `test-env/routeplay/demo/` | Paraugu lapa; tikai būvē ar `ROUTE_PLAY_DEMO=1` |
| `scripts/build-test-site.mjs` | RoutePlay būve ar savu `sw.js` un krātuvi `route-play-*` |

Pārņemtais ar avotiem: [ROUTE-TAKEOVER.md](ROUTE-TAKEOVER.md), 5. sadaļa. Dati un saderība: [ROUTE-DATA-CONTRACTS.md](ROUTE-DATA-CONTRACTS.md), «RoutePlay: `v` 2».

**Darbības saskarne.** RoutePlay no avota prasa tikai `find(id, revision)`, kas dod uzdevumu bez atbildes, un atdod `{stopId, id, revision, try, startedSec, elapsedSec, status, answer}`. Kad būs RouteAction, nomaina avotu `apps/play/action.js` beigās un vērtētāju vadītāja pusē.

**Dzinējs.** Jaunu versiju pārbauda un pieņem pēc [ENGINE-UPDATE.md](ENGINE-UPDATE.md); 0.39.1 ir saderīgs, bet vēl nav pārņemts.

**Vecās adreses.** `/routego/run/`, izdotie QR un KP zīmes strādā. Ja distance pieder RoutePlay, RouteGo lapa uz to pāriet, saglabājot kodu.

## 5. Palaišana

```bash
ROUTE_MAP=1 ROUTE_PLAY_DEMO=1 ROUTE_MAP_ENGINE=<engine.js> node scripts/build-test-site.mjs /tmp/s/RouteMaster
python3 -m http.server 3036 --directory /tmp/s
```

Atver `http://127.0.0.1:3036/RouteMaster/routeplay/demo/` un nospied «Sagatavot paraugus». Ir trīs distances: pilnā ar visām iespējām un četriem izdomātiem rezultātiem, rogainings komandai un agrākā RouteGo distance. Simulētais GPS ir tikai šajā būvē, tikai pēc ķekša, un dalībnieka lapā to redz pārtrauktā rāmī. Telefonā pārlūks kameru, GPS un darbu bez interneta dod tikai `https` adresē, tāpēc telefonam ir testa adrese; to pēc katras koda izmaiņas atjauno `routeplay-env.yml`.

## 6. Izpildītie testi

Pārlūks Chromium, īstais dzinējs, servera kopija atmiņā, izdomāti dati, 2026-12-29.

| Tests | Iznākums |
|---|---|
| `play-model`: datu versijas, neto laiks, posmi, vietas, CSV, darbības, pulkstenis, kompasa nolasīšana, kartes saite | sekmīgi |
| `play-flow`: šifrēta karte ar saiti otrā ierīcē (arī trūkstošs un bojāts fails), bez interneta, pārlāde vidū, nepareiza, sveša un atkārtota zīme, QR, kods, GPS (vājš, tāls), automātiska GPS atzīme, simulēts kompass (atļauja liegta, neabsolūts, pazudis), uzdevumi, vecā RouteGo distance un adrese, rogainings komandai, vadītāja rezultāti | sekmīgi |
| `go-rules` (papildināts: 41 noteikums), `go-model`, `go-flow`, `go-modes`, `go-settings` | sekmīgi |
| `go-demo` RouteGo testa vides būvē | sekmīgi |
| `sync-merge`, `sync-devices`, `intake-recovery`, `result-status`, `v5127-notices`, `v5131-auto`, `map-integration`, `card-prepare`, `own-session`, `write-map-choice`, `write-map-panel`, `write-map-none` | sekmīgi |
| `guide` daļas `map-online`, `go-course` (ceļvedī viens jauns solis) | sekmīgi |
| Būve bez kartes: RoutePlay tajā nav | sekmīgi |
| Testa adresē ar tās iebūvēto serveri (GitHub darbplūsma): piekļuve, `play-flow`, `go-flow`, `go-modes`, `go-settings`, `go-rules` | sekmīgi |

Testu adresē palaižot, `go-rules` atrada īstu kļūdu: ja lapa pārzīmējās tieši zīmes nolasīšanas brīdī, atzīme pazuda vai nonāca citā tās pašas distances versijā. Izlabots (`804176b`), tests ir `play-flow`. RouteGo zarā to pašu izlaboja tā aģents (`cc4afd3`, `apps/go/run/run.js`); savienojot šajā vietā paliek `session.js` versija.

`write-map-panel` vienreiz neizgāja, kad vienlaikus skrēja daudz testu; atsevišķi palaists, izgāja. Pilnais komplekts šim zaram **nav palaists**; pirms integrācijas to vajag, jo mainīti kopīgie `apps/go` faili un būve. Tā zināmās bāzes neveiksmes: [ROUTEGO-STATUS.md](ROUTEGO-STATUS.md).

## 7. Praktiski nav pārbaudīts

- Android Chrome un iPhone Safari: kamera, GPS, kompass, darbs bez interneta, sākuma ekrāns, vibrācija, skaņa.
- GPS precizitāte un automātiskā atzīme dabā; akumulators garā distancē.
- Īsta Google Drive un Dropbox saite. Ja krātuve lapai neļauj nolasīt failu, vadītājs to redz jau saites pārbaudē un dod failu citādi.
- Divu telefonu un vairāku komandu vienlaicīgs darbs; druka uz papīra.

## 8. Zināmās robežas

- Lapas aizvērtā stāvoklī GPS nedarbojas; ceļu neieraksta. Attēli, video un tiešraides izsekošana nav veidoti: vajag īpašnieka lēmumu.
- Instrumenti ir 1:25 000 ar 1 km noteicēju, līdz būs jaunais dzinējs. Vajadzīgs no dzinēja: kartes griešana (tagad griež attēlu, un tajā laikā karti nebīda), universāls mērogs un noteicējs, kartes režģa ziemeļu novirze.
- Attāluma mērītājs un kalkulatori gaida RouteTools; savu matemātiku šeit neraksta. Slāņus dalībnieks nepārslēdz.
- PDF karti dalībniekam nevar nodot; tas ir arī RouteGo un RouteWrite ierobežojums.
- Demonstrācijas uzdevumi nav RouteAction: vadītājs tos nevar rediģēt.
- RouteMaster rezultātu tabulā ir KP punkti; praktisko uzdevumu punkti ir RouteGo.
- Vietu publicēšana dalībniekiem ir druka vai CSV; tiešsaistes tabulas nav.

## 9. Īpašnieka lēmumi

1. Datu formāts `v` 2 un RoutePlay zīme (`apps/play/brand`, tikai priekšlikums).
2. Attēli kā pierādījums, izsekošana un RouteAction saturs.

## 10. Aprobācija

Pirms iziešanas ārā telefonā vienreiz atver testa adresi un ievadi piekļuves frāzi.

1. Datorā atver `https://routeplay-tests.cadet-latvia.workers.dev/RouteMaster/routeplay/demo/`, nospied «Sagatavot paraugus».
2. Telefonā noskenē pirmās distances starta kodu no vadītāja lapas un izvēlies kartes failu.
3. Pārbaudi kameru, ieslēdz lidmašīnas režīmu un sāc.
4. Noskenē 31 un 32, pārlādē lapu, apskati neitrālo laiku, karti un abus kompasus.
5. Pie 33 izpildi uzdevumu, pie 34 raksti kodu, pie 35 atliec un tad pabeidz uzdevumu, finišē.
6. Izslēdz lidmašīnas režīmu un datorā skaties rezultātu, posmus un CSV; novērtē mezglu.
7. Ārā uztaisi savu distanci ar GPS un salīdzini automātisko kompasu ar īstu.
8. Atkārto 2. līdz 6. soli ar iPhone.

## 11. Integrācija un atgriešanās

1. Pēc PR 94 aprobācijas šo zaru savieno ar RouteGo galu. Iespējamie konflikti: `run.js` (loģika pārcelta uz `session.js`), `leader.js`, `model.js`, `go.css`, `build-test-site.mjs`, `WORK-LOG.md`. Studio un RouteTools zari maina `build-test-site.mjs` un dokumentus.
2. Palaiž pilno komplektu un `play-*`, `go-*` ar tā brīža dzinēju.
3. Atgriešanās: apvienošanas commit atsauc. `v` 1 dati paliek lasāmi. `v` 2 distances agrākā versija neatvērs, bet neizdzēsīs; tāpēc pirms atsaukšanas pabeidz iesāktās.

**Nākamais solis:** īpašnieka aprobācija telefonos (P01 līdz P04).
