# RouteGo: kur apstājāmies

Šo lapu atjauno kopā ar katru saglabāto soli. Ar to un kartīti [handover/routego.json](../handover/routego.json) pietiek, lai jebkurš īpašnieka pilnvarots izstrādātājs vai AI turpinātu bez vecajām sarunām. Pārņemšanas kārtība un piekļuves: [HANDOVER.md](HANDOVER.md). Noteikumi: [AGENTS.md](../AGENTS.md). Moduļa apraksts: [ROUTEGO-ROUTELAB.md](ROUTEGO-ROUTELAB.md). Formāti: [ROUTE-DATA-CONTRACTS.md](ROUTE-DATA-CONTRACTS.md), 2. sadaļa.

**Aprobācijas piezīmes un labojumu statuss:** [kopīgais žurnāls, Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100), punkti G01–G05.

**Atjaunots:** 2027-01-02. **Posms:** noturības pārbaude pirms beta pabeigta ([6.1. sadaļa](#61-noturība-pirms-beta-2027-01-02)); kopīgais dzinējs 0.43.0. Pārbaudīts pārlūkā ar imitētu serveri un simulētu GPS. **Dabā ar īstu telefonu nav pārbaudīts**, tāpēc automātisko GPS nedrīkst nodot publiski. Testa adresē ir gatavi paraugi ([11. sadaļa](#11-praktiskā-aprobācija)). Publiski nekas nav izlikts.

## 1. Kur ir darbs

| | |
|---|---|
| Izstrādes zars | RouteMaster `claude/project-thread-ul0i95` (tikai RouteGo; izvieto tikai uz `routego-tests`) |
| Bāze | Studio zars `claude/project-thread-yow1nj`, commit `a939561` (5.19.503). 2026-12-30 pārņemti faili no Studio `48006a9` (karšu daļa, dzinēja process, tā testi, kartes rīki RouteCards un RouteWrite) un kopīgā distances loģika no RoutePlay `6d99867`; zari nav apvienoti |
| Pēdējais saglabātais | Koda commit, darba stāvoklis un nākamais solis ir [kartītē](../handover/routego.json). [PR 94](https://github.com/cadet-tools/RouteMaster/pull/94) ir melnraksts; neapvienot Studio zarā, jo tas izvietotu RouteGo Studio testa vidē |
| Dzinējs | **0.43.0**, SHA-256 `3bf7b7bd0c4db75257007253a40bfcee1581532fd6ebb3b32c9ff06137ba15ce`, `virtual-compass-v2` commit `8b222a7`; tas pats, kas `integration/2027-01`. Iepriekšējais 0.41.1 ir `engine.lock.json` laukā `previous`. RouteGo dzinēju nemaina |
| Saderība | Kartes projekts `map.project` līdz v4, dalībnieka karte `map.participant`. Apps Script V12 bez izmaiņām |
| `main` | `8eb55cf`, 5.18.0; RouteGo to nav mainījis |
| Kopīgā kārtība | Īpašnieka norādījums 2026-12-28 ([PR 95](https://github.com/cadet-tools/RouteMaster/pull/95)), kas ir `main`, bet vēl nav šajā zarā: jaunākie `AGENTS.md`, `RELEASE.md`, `ROUTE-ROADMAP.md` un `TEST-ENV.md` jālasa tur. Cloudflare ir Workers Paid, repozitorijs pagaidām publisks, dzinēja pārcelšana atlikta, zaru tagad neapvieno un nepārbāzē |
| Datu līgumi | [ROUTE-DATA-CONTRACTS.md](ROUTE-DATA-CONTRACTS.md): `go.*` `v` 1 un `v` 2 (tikai tad, ja lieto jaunās iespējas) |
| Testa adrese | <https://routego-tests.cadet-latvia.workers.dev>, tā pati piekļuves frāze ([TEST-ENV.md](TEST-ENV.md#routego-adrese)) |

RouteGo ir tikai būvē ar karti (`ROUTE_MAP=1` un `ROUTE_MAP_ENGINE`). Būvē bez kartes viss paliek kā 5.18.0: RouteGo redzams kā «Izstrādē».

## 2. Kas gatavs

| Funkcija | Posms | Stāvoklis |
|---|---|---|
| Distance no Studio maršruta; pāreja abos virzienos ar atgriešanos pie tās pašas distances | G1 | Pārbaudīts pārlūkā |
| Nosaukums, apraksts, pieturas, secība, laiks, papīra vai digitāla karte, atļautie instrumenti | G1 | Pārbaudīts pārlūkā |
| Viens KP vairākās pieturās (`stopId` un `pointId`) | G1 | Pārbaudīts pārlūkā un modelī |
| Izdošana grupai vai bez grupas; izdota versija nemainās; tā pati distance citai grupai; kopija | G1, G3 | Pārbaudīts pārlūkā |
| KP zīmju druka: QR, rakstīts kods, nosaukums | G1 | Lapa apskatīta ekrānā; uz papīra nav drukāts |
| Izvietotājs: saraksts, apraksts, kartes fragments, statuss, zīmes pārbaude, nodošana vadītājam | G1 | Pārbaudīts pārlūkā |
| Dalībnieks: ieeja ar QR, saiti vai īso kodu bez konta, gatavība, starts, atzīmes, finišs | G1 | Pārbaudīts pārlūkā |
| Nepareiza secība, tā pati zīme divreiz, cita zīme, finišs par agru | G1 | Pārbaudīts pārlūkā |
| Darbs bez interneta, lapas pārlāde, rezultāta QR bez interneta, sūtīšana vēlreiz | G1 | Pārbaudīts pārlūkā |
| RouteMaster: saņemšana, atsevišķs rezultātu bloks, filtri, gala apstiprinājums, grupas lapa, kopija, Drive apvienošana, dzēšana | G1 | Pārbaudīts pārlūkā un modelī; ar īstu Google nav |
| GPS atzīme ar rādiusu un precizitātes slieksni, apzināts apstiprinājums, vieta kartē, jauktais režīms | G2 | Pārbaudīts ar simulētu GPS |
| Automātiska GPS atzīme pēc vadītāja izvēles: tas pats rādiuss, precizitāte, secība un vairāki mērījumi pēc kārtas; starts un finišs vienmēr ar pogu | G2 | Pārbaudīts ar simulētu GPS; **ārā obligāti jāpārbauda** |
| Digitāla karte: tiešsaistes, vadītāja kartes fails vai šifrēts fails saitē, kas jau ir starta kodā; paliek telefonā | G2 | Pārbaudīts pārlūkā; saites krātuve ir imitēta |
| Uzdevuma mērogs no RouteMap Studio, koordinātu noteicēja mēroga izvēle, instrumentu izskats no kopīgā dzinēja | G2 | Pārbaudīts pārlūkā |
| Brīva secība, rogainings, KP vērtības, kavējuma sods, diskvalifikācija, komanda ar dalībnieku sarakstu | G3 | Pārbaudīts pārlūkā un modelī |
| Neitrālais laiks, KP termiņi, posmu laiki, rezultātu salīdzināšana, filtri, CSV un druka | G3 | Pārbaudīts pārlūkā un modelī; uz papīra nav drukāts |
| Pulksteņa pārbaude: ja telefona laiku pārbīda distances laikā, vadītājs redz brīdinājumu | G3 | Pārbaudīts modelī |
| Zīmju savākšana: izvietotājs atzīmē arī savāktās | G1 | Pārbaudīts pārlūkā |
| Visi distances iestatījumi maināmi, sk. [2.1.](#21-iestatījumi); nederīgu skaitli izlabo ar paziņojumu | G1–G3 | Pārbaudīts pārlūkā un modelī |
| Iestatījumu sagataves; visu noteikumu paņemšana no citas distances vai sākuma vērtībām | G3 | Pārbaudīts pārlūkā |
| Instrumenti dalībnieka kartē: poga katram atļautajam, koordinātu noteicēja precīzie novietojumi, vieta paliek pēc atzīmes un pārzīmēšanas | G2 | Pārbaudīts pārlūkā |
| Testa adresē: astoņas gatavas distances (sešas pamata, 2A un 5A), simulēts GPS un laiks, aprobācijas soļi ar atzinumu | – | Pārbaudīts pārlūkā |
| Ceļvedis: scenārijs «Distance dabā» ar vadīšanu pa pogām, LV un EN | G1 | Pārbaudīts pārlūkā |

### 2.1. Iestatījumi

Vadītājs maina katrai distancei; dalībnieks noteikumus redz pirms starta. Izdotā versija patur savus. Sākuma vērtības: `DEFAULTS` failā `apps/go/model.js`.

| Grupa | Ko var iestatīt (sākuma vērtība) |
|---|---|
| Izpilde | Veids: noteikta secība, brīva, rogainings; viens vai komanda; nepareiza secība: neļaut vai ieskaitīt ar sodu (neļaut); starts un finišs ar pogu vai zīmi; mēģinājumu skaits (bez ierobežojuma); vai drīkst finišēt, ja trūkst KP (drīkst) |
| KP un GPS | QR, GPS vai abi; rādiuss (**30 m**); sliktākā precizitāte (**15 m**); GPS atzīme ar roku vai automātiski (**ar roku**); vai der rakstītais kods (der) |
| Katra pietura | Punkti, piezīme, savs atzīmēšanās veids un rādiuss, obligāts KP rogainingā, neitrālais laiks, termiņš |
| Laiks | Paredzētais (60 min) un atļautais laiks; starta sākums un beigas; vai dalībnieks redz laiku |
| Punkti un sodi | Kavējuma sods (**1 punkts minūtē**), par cik minūtēm, minūtes bez soda, sods par neapmeklētu KP, par nepareizu secību un par KP pēc termiņa (1) |
| Diskvalifikācija | Pēc kavējuma; pēc neapmeklēto KP skaita (izslēgta) |
| Karte un instrumenti | Izdrukāta, telefonā vai bez kartes; instrumenti no dzinēja saraksta (**visi izslēgti**), uzdevuma mērogs (kā Studio kartei), koordinātu noteicēja mērogs: uzdevuma, noteikts, no saraksta vai dalībnieka ziņā; ko rāda: nosaukumus, aprakstus, KP kartē, maršruta līniju, paša vietu, nākamo un apmeklētos KP; skaņa un vibrācija |
| Rezultāts | Ko dalībnieks redz pēc finiša: visu, tikai laiku un KP skaitu, neko; vietas pēc punktiem vai KP skaita |

Nemaināmi ar nolūku: startu un finišu ar GPS vienmēr apstiprina dalībnieks; ceļu neglabā; pamešanu («Beigt agrāk») neliedz; gala vērtējumu apstiprina vadītājs.

## 3. Kas nav pabeigts

- Īsti telefoni (iOS Safari, Android Chrome), kamera saulē un lietū, GPS mežā, drukāta zīme.
- RouteAction uzdevumi: ir tikai sagatavota vieta ([apraksts](ROUTEGO-ROUTELAB.md#4-routeaction)).
- Vadītāja tiešraide, kurš kur atrodas. Dalībnieka ceļu neglabā un nesūta.
- Komandā ir viena ierīce. Atzīmes no vairākiem komandas telefoniem nesaliek.
- Servera puses vērtēšana un automātisks kopsavilkums dalībniekam. Vērtē vadītāja ierīce; dalībnieks savā telefonā redz laiku, atzīmes un nodošanas stāvokli.
- Laiku ņem no telefona pulksteņa. Kad ir internets, lapa pieraksta starpību ar servera laiku. Ja starpība distances laikā mainījusies vairāk par 5 sekundēm, vadītājs redz brīdinājumu; laiku lapa pati nelabo. Ja sākumā un beigās interneta nav, pulksteni pārbaudīt nevar, un vadītājs redz arī to.
- Sensora kompass, kartes griešana pēc virziena, kalkulatori un praktiskie uzdevumi ir RoutePlay. Šajā būvē vadītājam tos nerāda.

## 4. Pārņemtais

Tabula ar avotiem ir [ROUTE-TAKEOVER.md](ROUTE-TAKEOVER.md#5-routego). MISIJA (`d0d0b34`) un VK2 (`c0a975e`) repozitoriji nav mainīti, un izpildes laikā tos nelieto. Pārņemta darbības loģika, pārrakstīta uz pieturām. Kartes, attēli, konti, datubāze un atslēgas nav ņemti. QR lasīšanas un veidošanas bibliotēkas ir tās pašas, ko jau lieto RouteCheck, ar savām licencēm; jaunu trešo pušu kodu RouteGo nepievieno.

## 5. Faili

| Jauni | Saturs |
|---|---|
| `apps/go/model.js` | Formāti, pārbaude, atzīmes, GPS nosacījumi, vērtējums. Bez pārlūka |
| `apps/go/store.js` | Vadītāja glabātuve, izdošana, rezultātu saņemšana bez dublēšanas |
| `apps/go/leader.js`, `index.html` | Vadītāja lapa `/routego/` |
| `apps/go/analysis.js` | Posmi, neto laiks, termiņi, vietas, salīdzināšana, CSV. Bez pārlūka |
| `apps/go/map-link.js` | Kartes šifrēšana un lejupielāde no saites |
| `apps/go/run/session.js` | Kopīgā izpilde RouteGo un RoutePlay: glabāšana, karte, GPS, instrumenti, nodošana |
| `apps/go/run/` | Dalībnieka un izvietotāja lapa `/routego/run/`, darbs bez interneta (`sw.js`) |
| `apps/go/master.js` | Rezultāti un grupas bloks RouteMaster |
| `apps/go/ui.js`, `go.css` | Kopīgie elementi |
| `tests/go-model.cjs`, `go-analysis.cjs`, `go-flow.cjs`, `go-modes.cjs`, `go-settings.cjs`, `go-rules.cjs`, `go-tools.cjs`, `go-check.cjs`, `go-storage.cjs`, `go-demo.cjs`, `tests/fixtures/go-v1.json` | Testi |
| `test-env/routego/paraugi/`, `sim.js` | Paraugi un simulēts GPS. Tikai būvē ar `ROUTE_GO_DEMO=1` (to ieslēdz `TEST_ENV=routego`); RouteGo pašā to nav |

| Mainīti kopīgie | Kas |
|---|---|
| `scripts/build-test-site.mjs` | RouteGo lapu būve |
| `apps/master/backup.js`, `merge.js`, `sync.js` | Četri jauni ieraksti kopijā un Drive |
| `apps/master/intake.js`, `entry.js` | RouteGo rezultāta saņemšana, rezultātu un grupas bloks |
| `apps/map/main.js`, `ui.js` | **Studio**: poga «Izmantot RouteGo» un atgriešanās uz distanci, ap 15 rindām |
| `apps/guide/*`, `tests/guide.cjs` | Scenārijs |

## 6. Testi

Visi ar īsto dzinēju 0.41.1, izdomātiem datiem un servera kopiju atmiņā. Palaisti 2026-12-30 ar `engine.mjs adopt`.

| Modulis | Iznākums |
|---|---|
| RouteMap Studio | 29 no 29 |
| RouteCards | 11 no 11 |
| RouteWrite | 7 no 7; `start-stopped` pirmajā reizē slodzē neizgāja, atsevišķi atkārtots izgāja |
| RouteGo | 8 no 8 (ar `51bcbf0` 10 no 10); `go-demo` pirmajā reizē slodzē neizgāja, atsevišķi atkārtots izgāja, un pēc tam trīs reizes vienlaikus |
| RouteCheck (vērtēšana, serveris, saņemšana, sinhronizācijas apvienošana) | 6 no 6 |

| RouteGo tests | Ko pierāda |
|---|---|
| `go-model`, `go-analysis` (bez pārlūka) | Formāti, atzīmes, GPS nosacījumi, sodi; neitrālais laiks, posmi, vietas, CSV, pulksteņa pārbaude, kartes šifrēšana; ar agrāko versiju `ab74537` izdota distance, iesākts gājiens un rezultāts (`fixtures/go-v1.json`) paliek lasāmi ar to pašu vērtējumu |
| `go-flow` | Studio → distance → zīmes → izvietotājs → dalībnieks bez interneta → rezultāts → apstiprinājums; GPS ar roku un automātiski |
| `go-settings`, `go-rules` | Visi 44 noteikumi pa vienam nonāk izdotajā versijā un telefonā; izdotā versija nemainās |
| `go-modes` | Rogainings komandai ar kartes failu, brīva secība otrai grupai, kartes maiņa, starts bez kartes nav iespējams |
| `go-tools` | Mērogs no Studio, instrumenti tikai ar atļauju, noteicēja mērogs, izskats, karte no saites, neitrālais laiks un termiņš telefonā, rezultātu tabula un CSV |
| `go-check` | «Saņemt rezultātu» ved uz iesniegumiem un atpakaļ; katrai instrumentu un kalkulatoru rūtiņai savs nosaukums, tastatūra; liegts un vājš GPS, svešs un nepareizs kods; bojāts un atkārtots rezultāta kods |
| `go-storage` | Pilna krātuve: distance, labojumi un izdošana nesaglabājas pa daļai un ir atkārtojami; atzīmes paliek telefonā; rezultāts nepazūd un bez saglabāšanas nav apstiprināts |
| `go-fuzz` (bez pārlūka) | Nejaušas distances, noteikumi un gājieni: vērtējums sakrīt ar testa paša aprēķinu. Pārbīdīts pulkstenis, nederīgi GPS mērījumi, sabojāti rezultāti |
| `go-resilience` | Divas cilnes, nogalināts pārlūks, distance bez interneta ar pārlādi un aizvērtu lapu, zudusi servera atbilde, nenosūtīts iepriekšējais mēģinājums, kļūdaini un dubulti iesniegumi, kopija un atjaunošana, datu dzēšana, atjaunināts dzinējs |
| `go-licence` | Dalībnieks un izvietotājs bez konta un licences, vadītājs pēc licences beigām (tikai kopīgajā būvē ar licencēm); paziņojumi, ja serveris atsaka (jebkurā būvē) |
| `go-demo` | Aprobācijas lapa un tās distances ar simulētu GPS un laiku |

### 6.1. Noturība pirms beta, 2027-01-02

Dzinējs 0.43.0. `engine.mjs adopt`: visi moduļu testi iziet; divi (`map-grid-truth`, `write-map-panel`) vispirms neizgāja, jo gaidīja 0.41.1 režģa leņķus, un iziet ar Studio atjauninātajiem testiem no integrācijas zara.

| Vide | Kas pārbaudīts | Veids |
|---|---|---|
| Chromium (Android Chrome un datora dzinējs) | Visi `go-*` | Simulēts: dators, telefona izmērs |
| Firefox 155 | Visi `go-*` pārlūka testi | Simulēts |
| WebKit 26.6 (Safari dzinējs) | Visi `go-*` pārlūka testi ar servisa darbinieku; `go-flow`, `go-modes`, `go-storage` arī privātajā logā | Simulēts, **nav īsts iPhone** |
| Lokāla kopīgā būve: `f6a7ebe` + šīs izmaiņas | `go-*`, `play-flow`, `play-cycle`, `play-storage`, `play-checks` | Simulēts |
| Android un iPhone telefons | — | **Nav pārbaudīts** |

Simulēts ir arī GPS, savienojuma zudums, pilna krātuve, pulksteņa maiņa un telefona izslēgšanās (pārlūka procesi nogalināti). Firefox un WebKit palaiž pēc [tests/other-browsers](../tests/other-browsers/README.md).

**Ar īstu ierīci jāpārbauda**, Android un iPhone: GPS atzīme ārā, arī mežā; ekrāns izslēgts 10 minūtes un atpakaļ; lidojuma režīms visu distanci; lietotne aizvērta pa vidu; kamera; zvans distances laikā; saite atvērta WhatsApp vai Messenger pārlūkā. Karti ar dzinēju Safari, kas vecāks par 16.4, neatver (dzinējā ir jaunāka regulārā izteiksme); pārējais tur nav pārbaudīts.

### Pilnais kopīgais komplekts, 2026-12-29, commit `ab74537`

Palaists GitHub darbplūsmā «RouteCheck baseline» ar `full`; daļa pēc tās apstāšanās palaista atsevišķi. «Bāze» ir Studio `a939561` bez RouteGo.

| Pārbaude | Iznākums |
|---|---|
| RouteCheck `run.cjs`, sintakse, Apps Script un vērtēšana, būve, zīmols | sekmīgi (GitHub) |
| `module-flow` līdz izskata pārbaudei, arī `remote-submit`, `remote-flow` | sekmīgi (GitHub). `remote-submit` gaidīja novecojušu paziņojumu skaitu; tagad tam precīzi jāsakrīt ar nelasītajiem |
| `visual-quality` | **neveiksmīgs**, un tāpēc visa darbplūsma ir sarkana. Bāzē tieši tas pats saraksts; piemēram, 320 px platumā galvenes pogas ir 28 px platas. RouteGo tur neko nav pievienojis |
| `module-flow` pēc tās: `full-backup`, vecie dati, audits, telefons | sekmīgi (lokāli, izlaižot `visual-quality` un GitHub jau izieto `remote-submit`) |
| Pārējie darbplūsmas testi (`activity-plan`, `v51…`, kolonnas, izkārtojums, kartes ar aizstājēju, `write-*`) | sekmīgi lokāli, izņemot nākamās rindas |
| `map-to-grade`, `map-mgrs` | ar īsto dzinēju sekmīgi; ar dzinēja aizstājēju **neveiksmīgi** arī bāzē (nav pogas «Ar koordinātām») |
| `card-columns-remote` | **nav pabeigts**: šīs mašīnas pārlūkā apstājas pie darbvirsmas paziņojumiem, tāpat kā `remote-submit`, kas GitHub iziet |
| `guide` | sekmīgi visi scenāriji, izņemot divus, kas **neiziet arī bāzē**: `colleague` 1. solis (pēc attālinātas grupas poga ir izslēgta; atsevišķi palaists, iziet) un `map-look` 2. solis (nav režģa krāsas izvēles) |

Bāzes neveiksmes šajā zarā nav labotas, jo tās ir kopīgajā vai Studio daļā. Studio ziņo (Issue 100, 2026-12-30), ka savā zarā izlabojis `visual-quality`, `map-to-grade` un `map-mgrs` ar aizstājēju, `guide` scenāriju `colleague` un `start-stopped`, un ka pilnais komplekts tur iziet (`9e82a50`). Šeit labojumi nonāks integrācijā; līdz tam šajā zarā pilnais komplekts paliek sarkans, un pēc 2026-12-29 tas te nav atkārtots. Testi nav izlaisti vai atviegloti.

**Testa adresē** ar `6115128` septiņi pārlūka testi iziet. Agrāk ar `f581f55` seši pārlūka testi (`go-flow`, `go-modes`, `go-settings`, `go-rules`, `go-tools`, `go-demo`) iziet. Ar `50a3a6c` `go-flow` vienreiz apstājās, atverot jaunu karti Studio; atkārtots izgāja. Cēlonis nav zināms; tests tagad izdrukā arī lapas kļūdas.

## 7. Zināmās robežas

- **Uzticamība.** Dalībnieka telefonā esošos datus prasmīgs lietotājs var mainīt. QR un rakstīts kods pierāda, ka dalībnieks zina zīmes kodu; vadītāja ierīce to pārbauda pret īsto kodu. GPS atzīme un laiks ir paša telefona apgalvojums. Uzdevumā ir tikai kodu nospiedumi; īsā koda nospiedumu ar lielu skaitļošanu var uzminēt, tāpēc svarīgām sacensībām derīga ir QR metode un redzams metodes veids.
- **Ko redz dalībnieks.** GPS distances uzdevumā jābūt KP koordinātām, citādi telefons nevar pārbaudīt attālumu. Ja KP vietas jāslēpj, izvēlas QR.
- **GPS precizitāte un kartes precizitāte ir divas dažādas kļūdas.** Telefona kļūda (`accuracy`) atklātā vietā parasti ir daži metri, mežā un pie ēkām lielāka; tā ir pie katras atzīmes. Kalibrētas kartes kļūda ir Studio aprēķinātais pārbaudes punktu novirzes lielums, un tā pārbīda KP vietu visiem dalībniekiem vienādi. Rādiusam jābūt lielākam par abu summu. Ar 15 m slieksni telefons mežā var ilgi nedot atzīmi; tad der rakstītais kods vai lielāks skaitlis. Karti bez ģeogrāfiskas piesaistes (tikai mērogs) GPS neļauj izvēlēties. Mācību režģa skaitļus GPS nelieto: attālumu rēķina no īstās vietas.
- **Tiešsaistes karte bez interneta.** Kartes flīzes telefonā nesaglabā, jo to neļauj karšu serveru noteikumi. Dalībnieks to redz pirms starta. Bez interneta strādā papīra karte vai vadītāja kartes fails.
- **Agrāk izdotās distances** paliek ar mērogu 1:25 000, ar kuru tās izdotas. Lai lietotu kartes īsto mērogu, jāizdod jauna versija.
- **Koordinātu noteicēja mērogs.** Ja vadītājs ļauj izvēlēties un dalībnieks izvēlas nepareizu, arī nolasījums ir nepareizs; rīks to nelabo.
- **Automātiskais GPS** strādā tikai, kamēr lapa ir atvērta un ekrāns ieslēgts. Bloķētā telefonā pārlūks vietu nedod.
- iPhone var izdzēst vietnes datus, ja to ilgi neatver. Rezultātu jānodod tajā pašā dienā.

### Krātuve

Mērīts 2027-01-01 Chromium. Pārlūks visai adresei, tātad visiem RouteMaster moduļiem kopā, dod ap 5,24 miljoniem zīmju `localStorage`.

| Kas | Kur | Cik aizņem |
|---|---|---|
| Distance, izdotā versija, rezultāts | `localStorage` | ap 1 800, 4 500 un 850 zīmju |
| Visi RouteGo paraugi; RoutePlay paraugi | `localStorage` | 66 000; 31 000 |
| Kartes attēls vai PDF, dalībnieka kartes fails | IndexedDB (`route-suite-map`, `route-write-map`) | pēc faila |

**Ierakstus uz IndexedDB nepārceļ.** Tie ir mazi, un no `localStorage` tos lasa RouteMaster, rezerves kopija un Drive. Lielie faili tur jau ir.

- Vairākus ierakstus kopā raksta ar `routeGoStore.atomic`: viss vai nekas, arī ja lapu aizver. Atsevišķs ieraksts tāds ir pats par sevi.
- No 80 % distanču saraksts brīdina un rāda, kas aizņem vietu.
- Dalībnieka atzīmes bez vietas paliek atvērtajā lapā ar pogu «Saglabāt vēlreiz». Ja lapu tomēr aizver, tās zūd; lapa par to brīdina.
- Ja RouteMaster rezultātu nevar saglabāt, tas gaida iesniegumos vai serverī.

## 8. Lēmumi īpašniekam

Līdz atbildei strādā ieteikums; katru var nomainīt vienā vietā (`DEFAULTS` failā `apps/go/model.js`), un vadītājs to maina katrai distancei.

| Nr. | Jautājums | Tagad |
|---|---|---|
| L3 | Pirmās distances veids | Noteikta secība ar QR |
| L4 | Ja QR nav nolasāms | 6 zīmju kods zem QR; rezultātā redzams «Rakstīts kods» |
| L5 | GPS rādiuss un sliktākā pieļaujamā precizitāte | **Pieņemts 2026-12-28:** 30 m un 15 m kā sākuma vērtības, vadītājs maina; ceļu neglabā |
| L8 | Formātu nosaukumi | `go.course`, `go.issue`, `go.task`, `go.result` ar `schema` un `v` |
| L20 | Sods par kavējumu, ja norādīts laiks | **Pieņemts 2026-12-28:** 1 punkts minūtē kā sākuma vērtība, vadītājs maina |
| L21 | **Atsevišķa testa adrese** | **Pieņemts 2026-12-28:** izveidota `routego-tests` |

Cloudflare kontam pēc īpašnieka informācijas ir Workers Paid, tāpēc agrākais 100 000 pieprasījumu dienas ierobežojums vairs neattiecas. Mēneša kvota ir kopīga ar Studio testa vidi (`docs/TEST-ENV.md` zarā `main`, PR 95).

## 9. Nākamais solis

1. Studio pārņem [10. sadaļā](#10-integrācija-un-atgriešanās) nosaukto.
2. Īpašnieks iziet [11.1. sadaļu](#111-kontrolsaraksts-kopīgajai-aprobācijai). Automātisko GPS obligāti ārā, ja iespējams, ar diviem dažādiem telefoniem.
3. Salabot piezīmes no [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100) šajā zarā un pateikt Studio commit. Līdz tam jaunu funkciju neveido.

### Palaišana lokāli

```bash
# virtual-compass-v2 blakus mapē, commit no docs/ENGINE.md tabulas «Fiksētās versijas»; tur engine/ mapē: npm ci && npm run build
ROUTE_MAP=1 ROUTE_GO_DEMO=1 ROUTE_MAP_ENGINE=../virtual-compass-v2/engine/dist/engine.js node scripts/build-test-site.mjs /tmp/site
npx http-server /tmp/site -p 3036        # jebkurš statisks serveris
node tests/go-model.cjs
node tests/go-flow.cjs http://127.0.0.1:3036/
node tests/go-modes.cjs http://127.0.0.1:3036/        # tāpat go-settings, go-rules, go-tools, go-check, go-storage, go-demo
node scripts/engine.mjs check ../virtual-compass-v2/engine/dist/engine.js RouteGo   # visi RouteGo testi uzreiz
```

Datorā atver `http://127.0.0.1:3036/routego/`. Dalībnieka lapu var izmēģināt tajā pašā datorā ar «Izmēģināt šajā ierīcē».

## 10. Integrācija un atgriešanās

**Stāvoklis 2027-01-02, pēc 5.19.736 (`8426bfc`).** Viss līdz `13df598` ir pārņemts `integration/2027-01`. Salīdzināts ar `git diff 8b18694 origin/integration/2027-01 -- apps/go 'tests/go-*' test-env/routego .github/workflows/routego-env.yml`: atšķiras tikai `apps/go/leader.js`, kur Studio pielicis licences jautājumu pirms jaunas distances un izdošanas un testa vides atļauju dalībnieka saitēs. Ir arī `route-go-run` dzēšana un abi jaunie testi dzinēja pārbaudē. Dzinējs abos zaros ir tas pats 0.43.0.

**Vēl jāpārņem:** `apps/go/leader.js` un `tests/go-licence.cjs` no kartītē nosauktā commit ([14. sadaļa](#14-licencēšanas-standarts-v12)). `git diff 13df598 <commit> -- apps/go tests | git apply -3` uz `9623f0e` uzliekas bez konflikta. Failā `engine.modules/routego.json` tam vajag būvi ar licencēm: `"go-licence": ["space:url"]`.

**Atkarība no Studio aģenta:** `apps/map/ui.js`, `apps/map/main.js`, `apps/guide/content.js` un `docs/` maina abi. Citu Studio failu RouteGo nemaina.

Studio faili no `48006a9` šeit ir pārņemti bez izmaiņām, izņemot RouteGo pogas (`apps/map/main.js`, `ui.js`) un ceļveža scenāriju, tāpēc konflikti gaidāmi tur, būves un testa vides skriptos un dokumentos.

1. Secība, konflikti un kopīgā testa vide ir Studio plānā: [INTEGRATION-PLAN](https://github.com/cadet-tools/RouteMaster/blob/claude/project-thread-ahz3y2/docs/INTEGRATION-PLAN.md). Integrāciju sāk tikai ar īpašnieka atļauju. RouteGo iet pirmais uz Studio, tad RoutePlay.
2. `apps/go` patiesais avots ir šis zars, sākot no `f581f55`.
3. Dzinējs šeit ir tas pats, kas integrācijas zarā (0.43.0). Nākamo versiju pārņem pēc Studio.
4. Pēc apvienošanas atkārto 6. sadaļas testus. Uz `main` iet tikai pēc aprobācijas un ar īpašnieka atļauju. Serveri nemaina.

**Atgriešanās.** RouteGo PR var atsaukt vienā commit (`git revert -m 1`). Esošos datus tas neskar: RouteGo lieto tikai savas atslēgas. Uzmanību: vecāka versija RouteGo ierakstus rezerves kopijā nepazīst, tāpēc pirms atgriešanās jāuztaisa kopija ar jauno versiju. Kopija ar RouteGo datiem vecākā versijā netiks atjaunota.

**Google Drive un vecākas versijas.** Publiskā 5.18.0 un pašreizējā testa vide RouteGo ierakstus nepazīst: ja tos sinhronizē tajā pašā Google kontā, vecākajā versijā sinhronizācija apstāsies ar kļūdu (dati nepazūd), līdz ierīce ir atjaunināta. Tāpēc līdz publicēšanai RouteGo pārbauda bez Drive vai ar atsevišķu Google kontu.

**Vēlākais serveris** (tikai, ja īpašnieks to vēlas; tagad nav vajadzīgs): rezultāta pieņemšana ar servera laiku, izvietošanas stāvokļa apmaiņa tiešraidē, automātisks kopsavilkums dalībniekam. Katram vajag jaunu Apps Script versiju.

## 11. Praktiskā aprobācija

Atver <https://routego-tests.cadet-latvia.workers.dev> un izvēlies **«Paraugi un aprobācija»** (`/RouteMaster/routego/paraugi/`). Studio nav vajadzīgs. Poga «Sagatavot paraugus» izveido kartes, maršrutus, astoņas distances, divas grupas un izdotās versijas; «Sagatavot ap manu vietu» to pašu izdara ap vietu, kur stāvi.

| Distance | Ko ar to pārbauda |
|---|---|
| 1. Noteikta secība ar QR | Secība, atkārtota zīme, rakstīts kods, bez interneta, nodošana |
| 2. GPS dabā | 30 m attālums, 15 m precizitāte, vieta kartē |
| 2A. GPS automātiski | Atzīme pati pēc dažām sekundēm pie punkta; garāmejot neatzīmē |
| 3. Brīva secība, QR vai GPS | Jauktās atzīmes |
| 4. Rogainings komandai | Vērtības, obligāts KP, vietas; jau ir seši izdomāti rezultāti |
| 5. Laiks, sodi un diskvalifikācija | Ļoti īss laiks, visi sodu veidi |
| 5A. Neitrālais laiks un KP termiņš | Pulkstenis stāv, neto un kopējais laiks, sods pēc termiņa |
| 6. Karte no attēla, bez interneta | Kartes fails, četri instrumenti mērogā 1:5 000, noteicēja mēroga izvēle |

Soļu saraksts ar «Jānotiek» ir tajā pašā lapā (avots: `test-env/routego/paraugi/steps.js`), sadalīts trīs daļās: pie datora (12 soļi, ap 20 min), dators un telefons (5 soļi, ap 15 min), ārā (6 soļi, ap 30 min). Pie katra atzīmē «Strādā» vai «Nestrādā», pieraksti piezīmi; «Kopēt atzinumu» visu saliek vienā tekstā.

Pie galda GPS un laiku var simulēt: ķeksis paraugu lapā. Tas darbojas tikai šajā ierīcē un tikai testa adresē; telefonā ārā tam jābūt izslēgtam. **Simulācija nepierāda, ka īsts GPS mežā strādā**: to pierāda tikai daļa «Ārā».

### 11.1. Kontrolsaraksts kopīgajai aprobācijai

Kopīgā secība ir [APROBACIJA-KOPIGA](https://github.com/cadet-tools/RouteMaster/blob/integration/2027-01/docs/APROBACIJA-KOPIGA.md); šeit ir tikai tas, kas tajā jāskatās RouteGo. Sleja «Solis» ir kopīgās secības solis, «ID» ir [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100) punkts vai bloks. «Kopīgā» ir <https://routemaster-integration-tests.cadet-latvia.workers.dev>, «RouteGo» ir <https://routego-tests.cadet-latvia.workers.dev/RouteMaster/routego/paraugi/>: gatavās RouteGo distances un «Sagatavot ap manu vietu» ir tikai tur, un GPS kods abās ir viens.

| Nr. | Solis | ID | Kur | Dari | Jābūt |
|---|---|---|---|---|---|
| R1 | 4 | G05 | Kopīgā, dators | Studio kartē ar maršrutu «Izmantot RouteGo», izveido distanci, izdod grupai | Starta QR ir redzams; nav dzeltenā brīdinājuma, ka rezultātu nenosūtīs internetā |
| R2 | 4 | G01 | Kopīgā, telefons, kurā testa vide **nekad** nav atvērta | Ar kameru noskenē starta QR | Distance atveras uzreiz: neprasa frāzi, Google kontu vai licenci |
| R3 | 4, 5 | G01, B08 | Tas pats telefons | Lidmašīnas režīms, starts, KP zīmes no datora ekrāna, viens rakstīts kods, aizver un atver lapu, finišē | Laiks un atzīmes paliek |
| R4 | 4 | G01 | Dators un telefons | RouteMaster «Iesniegumi» nolasi rezultāta QR; tad telefonā ieslēdz internetu; pēc «Jauns darbs» aizver un atver datora pārlūku | Rezultāts ir vienreiz |
| R5 | 4 | G04 | Kopīgā, otrs telefons | Atver izvietotāja QR, atzīmē KP kā izvietotu, nodod vadītājam | Neprasa kontu; statuss ir pie vadītāja |
| R6 | 2 (C8) | – | Kopīgā | Dalībnieks sāk distanci. Panelī aptur licenci, RouteMaster to pārbauda. Dalībnieks finišē. Vadītājs saņem un apstiprina, tad mēģina izdot jaunu versiju | Dalībnieks neko nemana, rezultāts pienāk; jaunu distanci un versiju nelaiž ar paskaidrojumu |
| R7 | 5 | G03 | RouteGo, 6. distance | Kartes fails telefonā, tad lidmašīnas režīms | Karte, instrumenti un vieta strādā |
| R8 | 5 | G01, B08 | RouteGo, 1. distance, Android un iPhone | Ekrāns izslēgts 10 minūtes, zvans, lapa aizvērta, saite atvērta no WhatsApp vai Messenger | Distance turpinās; pieraksti telefonu un pārlūku |
| R9 | 6 | G04 | Papīrs | Izdrukā 1. distances zīmes, skenē saulē un ēnā | QR nolasās, kods salasāms |
| R10 | 6 | G02, B07 | RouteGo, 2. distance ārā, simulācija izslēgta | Izej ar rokas atzīmi, arī starp kokiem | Poga tikai pie KP; slikta precizitāte ir pateikta |
| R11 | 6 | G02, B07 | RouteGo, 2A ārā | Nepieskaries pogām; vienam KP paej garām tālāk par 30 m | Atzīmē pats pēc dažām sekundēm, garāmejot ne. **Bez šī soļa automātisko GPS publiski nenodod** |

Zīmi skenē tikai pēc starta koda: testa vidē zīme bez atvērtas distances prasa frāzi; publiskajā lapā tā pateiktu, ka vispirms vajag starta kodu. Karte, kompass un praktiskie uzdevumi ir RoutePlay sarakstā; GPS un zīmes pietiek iziet vienreiz, šeit.

Atbildi raksta Issue 100: `G02 | STRĀDĀ vai NESTRĀDĀ | versija | telefons un pārlūks | R10 | gaidītais | faktiskais`, bez vārdiem un īstām vietām.

## 12. Kopīgais ar RoutePlay

RoutePlay izstrādā zarā `claude/project-thread-kjxsnr` (PR 98). RouteGo pieder sagatavošana, noteikumi un kopīgā izpildes loģika; RoutePlay pieder dalībnieka ekrāns un praktiskie uzdevumi.

| Fails | Kas to maina |
|---|---|
| `apps/go/model.js`, `store.js`, `analysis.js`, `map-link.js`, `run/session.js`, `leader.js` | Tikai RouteGo; RoutePlay pārņem no nosaukta commit |
| `apps/play/*`, `tests/play-*` | Tikai RoutePlay |

- Formāti un glabāšanas atslēga telefonā ir vieni. Distance, kas lieto tikai agrākās iespējas, paliek `v` 1, un vecās saites un QR strādā.
- Vadītājam RoutePlay iespējas (sensora kompass, kartes griešana, kalkulatori, praktiskie uzdevumi) rāda tikai būvē, kurā ir RoutePlay (`routeGoKit.play`).
- `/routego/run/` paliek kā dalībnieka lapa. Būvē ar RoutePlay tā pāradresē, saglabājot daļu aiz `#`.

## 13. Kopīgais dzinējs

Dzinējs ir vienīgais instrumentu, aprēķinu, mērogu un apzīmējumu avots. Jaunu versiju pārņem tikai ar [kopīgo procesu](ENGINE.md) un tikai tad, ja iziet visu moduļu testi; citādi paliek iepriekšējā.

```bash
node scripts/engine.mjs adopt <jaunais engine.js> --current <pašreizējais engine.js>
```

| Ko lieto RouteGo | No kurienes |
|---|---|
| Karte, instrumenti, to izskats, vadība, precīzie novietojumi, izskata panelis | `mapEngine.createMap`, `createInstruments`, `coordinateMethods`, `createLookPanel`; savas grafikas vai matemātikas RouteGo nav |
| Instrumentu saraksts un nosaukumi | `mapEngine.instrumentRegistry`. Jaunu instrumentu vadītājs redz uzreiz, bet **izslēgtu**; dalībniekam tas parādās tikai pēc vadītāja izvēles un jaunas izdošanas |
| Vietas koordinātas | `mapEngine.placeToLatLng` vadītāja pusē |
| Uzdevuma mērogs | RouteMap Studio `view.taskScale` vai vadītāja skaitlis; ierakstīts izdotajā versijā |
| Attālums starp GPS vietu un KP | `model.distance`, paša RouteGo noteikums. Strādā arī bez kartes un dzinēja |

RouteGo testi ir reģistrēti `engine.modules.json`: `go-model`, `go-analysis`, `go-flow`, `go-modes`, `go-settings`, `go-rules`, `go-tools`, `go-check`, `go-storage`, `go-demo`. Pārējo moduļu testus tas pats process palaiž kopā ar tiem.

**Pārņemts 2026-12-30:** 0.32.0 → 0.41.1, visi 61 testi. Atgriešanās: `node scripts/engine.mjs back`. Pašreizējais RouteGo kods ar 0.32.0 pēc šīm izmaiņām nav pārbaudīts, tāpēc pēc atgriešanās jāatkārto `go-*` testi.

## 14. Licencēšanas standarts V1.2

Standarts un RouteMaster tabula S01–S18 ir integrācijas zarā: [ACCOUNTS-LICENSING 13a](https://github.com/cadet-tools/RouteMaster/blob/integration/2027-01/docs/ACCOUNTS-LICENSING.md#13a-atbilstība-standartam-v12-s01s18). Tā kopā ar WORK-LOG, kopīgo aprobāciju un `handover/integration.json` ir arī CONTROL; to maina Studio. Šeit ir tikai RouteGo daļa. Pārbaudīts 2027-01-02 būvē no `9623f0e` ar `ROUTE_LICENCES=enforce`, dzinēju 0.43.0 un **imitētu** licenču serveri (`tests/go-licence.cjs`).

| S | RouteGo | Stāvoklis |
|---|---|---|
| S13 | Dalībnieks (starta saite un īsais kods), KP zīme un izvietotājs strādā bez konta un licences; viņu lapas licences kodu neielādē un ne Google, ne licenču serverim neko neprasa. Saitēs nav licences vai konta datu | Automātiski pārbaudīts; īsts telefons: R2, R5 |
| S14 | Pēc vadītāja licences beigām sākta distance pabeidzama, jauns dalībnieks var sākt jau izdotu distanci, rezultātus saņem un atver, zīmes drukā. Jaunu distanci, kopiju un jaunu versiju nelaiž, un nekas netiek ierakstīts | Automātiski pārbaudīts; R6 |
| S04 | Distances, izdotās versijas un rezultāti ir vadītāja darba dati un seko kontam kā pārējie | Studio tests `licence` (daļa `owners`); RouteGo atsevišķi nav pārbaudīts |
| S11 | Demonstrācijā ir RouteGo distances; nekas neatstāj ierīci | Studio tests `demo` |
| S15 | Bez interneta vadītājs izdod, kamēr der apliecība (5 dienas); QR un saitei serveri nevajag | Studio tests `licence`; RouteGo paziņojumi: `go-licence` |

**Atrasts un izlabots šeit, gaida pārņemšanu:**

1. Pēc licences beigām poga «Izveidot īso starta kodu» rādīja servera vārdu `no-licence`. Tagad vadītājs redz, kas noticis un ka QR un saite strādā.
2. Ja serveris, izdodot distanci, nedeva iesūtni (nav interneta, nav atļaujas), distanci izdeva, bet vadītājs neuzzināja, ka rezultātu internetā nenosūtīs. Tagad tas ir rakstīts pie izdotās versijas.

**Atlikušās robežas:** jau izdotai distancei jaunu īso kodu bez derīgas licences serveris nedod (S14 to neprasa, QR un saite strādā; garai distancei ir vairāki QR). Tas ir īpašnieka apstiprinātais modelis, tāpēc nemainīts. Īsts Google, licenču serveris un telefoni nav pārbaudīti.

Koplietotā telefonā dalībnieks pēc finiša savu distanci (vārdu, atzīmes) nevar izdzēst ar pogu; to dara pārlūka iestatījumos (atrada RoutePlay, kods kopīgs: `run/session.js`). Neviens to tagad nemaina; labot pēc aprobācijas, ja īpašnieks to vēlas.
