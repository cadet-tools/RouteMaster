# RouteLab stāvoklis un nodošana

Atjaunots 2026-12-30. Zars `claude/project-thread-vvah3j`. Uzdevums: RouteLab pamatfunkcionalitāte (posmi L1–L7). **Stāvoklis:** izstrādāts un automātiski pārbaudīts; praktiski nav pārbaudīts; nav publicēts. Bez īpašnieka apstiprinājuma neapvieno ar `main` un nepublicē.

**Pārņem darbu?** Kārtība visiem moduļiem: [HANDOVER.md](HANDOVER.md). Īsais stāvoklis un nākamais solis: kartīte `handover/route-lab.json`. Būve no nulles šim zaram: 10. sadaļa.

**Integrēts 2026-12-30:** Studio aģents šo zaru (`26cdffb`; vēlāk šeit mainīti dokumenti, kartīte un darbplūsmas filtrs) pārņēma zarā `integration/2027-01`, 5.19.636, dzinējs 0.42.0, adrese https://routemaster-integration-tests.cadet-latvia.workers.dev. Aprobācija notiek tur. Šis zars un `routelab-tests` paliek ar 0.32.0 vēsturei un RouteLab labojumiem; labojumus pēc ziņas Issue 100 pārņem Studio.

## 1. Fiksētā bāze

| Kas | Vērtība |
|---|---|
| RouteMaster | `f0aa9684ab0d35deabcc22a2384ee2920ae025b0` (zars `claude/project-thread-8yfqub`, PR 97); 2026-12-29 saskaņoti pārņemts `00f26b2` (apzīmējumi, teorija, pielaides) |
| virtual-compass-v2 | `bfd2672f4a63523c47553495f25a0c0d4459ef94` (PR 48) |
| Dzinējs | 0.32.0, SHA-256 kā `engine.lock.json`; no avota pārbūvēts un sakrīt |
| Tāfeles pakotne | kā `demo.lock.json`; no tā paša V2 commit pārbūvēta un sakrīt |

PR 97 paliek atsevišķi apstiprināms: RouteLab ir atsevišķs zars virs tā. Atgriešanās punkts ir bāzes commit; ja RouteLab nevajag, šo zaru vienkārši neapvieno.

## 2. Inventarizācija

| Esošais | Kā to lieto RouteLab |
|---|---|
| `apps/learning-content/exercises.js` (8 ģeneratori, `lab.exercise`) | bez kopijas; pievienoti tikai neobligāti parametri, noklusējuma uzdevumi nemainās |
| `topics.js`, `pictures.js`, `terrain.js` (teorija, demonstrācijas, izdomātā karte) | bez izmaiņām saturā |
| `trainer.js` | attēli uzdevumiem; pati norise RouteLab ir sava, jo šis glabā tikai labāko un pēdējo punktu skaitu |
| `apps/learning-content/main.js` | tikai RouteDemo un kopīgajai mācību lapai |
| `apps/route-tools/kit.js`, `calculators.js`, `calc.js` | instrumenti kartē ar `demo: false` un kalkulatori |
| `apps/route-tools/surfaces.js` | izdomātā lapa un Studio kartes tikai lasīšanai |
| `apps/family/module-shell.*`, `module-sw.js`, zīmes `brand-assets/routelab` | apvalks, bezsaiste, instalēšana |
| Iesnieguma šifrēšana `baseline/routecheck/js/core/crypto.js` | būve paņem fragmentus, tāpat kā `intake.js` |
| V2 prototips `student-learn-detailed`, PRODUCT-BLUEPRINT | tikai izkārtojuma ideja: karte un viens uzdevuma panelis |
| V1, `virtual-compass-private`, Mozello | nekas nav pārņemts |

Tikai demonstrācijai paliek: tāfele, kamera un projektora režīms, nolasījumi (`demo: true`), «Piemēri» ar atklājamu atbildi.

## 3. Paveiktais

| Posms | Kas ir |
|---|---|
| L2 | Dalībnieka lapa `routelab/`: sākums, deviņas tēmas, teorija, demonstrācija, ceļvedis, gaišs un tumšs, LV un EN, telefons, instalēšana un darbs bez interneta |
| L3 | 19 ģeneratori (8 esošie, 8 jauni `practical.js`, 3 jauni `symbols-train.js`), četri režīmi, padomi, risinājumi, progress no īstām atbildēm, turpināšana pēc pārlādes |
| L4 | Četri uzdevumu veidi darba kartē ar dzinēja kompasu, noteicēju, lineālu un transportieri; mērogi 1:10 000–1:50 000; simulētais režģis; noteicēja mērogu un kompasu var pielāgot pats |
| L5 | Vadītāja lapa `routelab-lead/`: noteikumi, profili, izdošana ar saiti, QR vai datni, rezultāti, tēmu salīdzinājums, CSV, atkārtots treniņš, piekļuves koda paraugs |
| Pēc L7 (2026-12-30) | Studio karte uzdevumos, pāreja uz RouteWrite pārbaudi, rezultāta nosūtīšana caur RouteMaster iesūtni, testa adrese |
| L6 | `lab.result`, vērtēšana vadītāja ierīcē, kontrolēts darbs bez atbildēm, saņemšana RouteMaster, kopija un Drive apvienošana (būves ielāps) |

Vadītāja iestatījumi: tēmas, apzīmējumu sistēma, izdevums un grupas, skaits, grūtība, kartes mērogi, režģis, atļautie un obligātie instrumenti, noteicēja mērogs un kompass (automātiski vai pats), vai drīkst mainīt instrumentu iestatījumus, kalkulators, padomi, kļūdas, risinājums, mēģinājumi uzdevumā un darbā, laiks, termiņš, punkti, gaitas un kopsavilkuma rādīšana.

**Pielaides** ir noklusējumi, ko vadītājs maina (īpašnieka lēmums 2026-12-29). Secība: uzdevumu veids, tad visi leņķi vai visa karte, tad bibliotēkas noklusējums. Kartes pielaidi raksta mm kartē un pārrēķina pēc uzdevuma mēroga. Grūtības pakāpei saglabā savu profilu. Dalībnieka atsūtītu pielaidi nelieto.

## 4. Kods

| Fails | Uzdevums |
|---|---|
| `apps/learning-content/practical.js`, `topics-more.js` | jaunie ģeneratori un tēmas `norths`, `relief`, `movement` kopīgajā bibliotēkā; RouteDemo tos vēl neielādē |
| `apps/learning-content/symbols-train.js` | apzīmējumu ģeneratori no `routeSymbols`; sistēma, versija un grupas ir parametri |
| `apps/lab/model.js` | visi noteikumi bez lapas: norise, vērtēšana, progress, izdošana, rezultāts |
| `apps/lab/task.js`, `run.js`, `form.js`, `store.js`, `main.js` | dalībnieka saskarne un krātuve |
| `apps/lab/packets.js`, `access.js` | saites un šifrēšana; piekļuves noteikumi |
| `apps/lab/pictures-db.js` | uzdevumu attēli IndexedDB |
| `apps/lab-lead/area.js` | Studio kartes izvēle un apgabala attēls no dzinēja drukas plāna; Studio ierakstus tikai lasa |
| `apps/lab-lead/` | vadītāja lapa; `sheets.js` zīmē kontrolēta darba attēlus; `records.js` pārbauda kopijas ierakstus |
| `scripts/lab-build.mjs` | būves daļa un RouteMaster ielāps |

## 5. Dati

Visi formāti ir **priekšlikums** (L8 vēl atvērts); lauki aprakstīti [ROUTE-DATA-CONTRACTS.md](ROUTE-DATA-CONTRACTS.md#5-routelab-ieraksti).

## 6. Drošība

- **Brīvs treniņš un mācību darbs:** ierīcē ir uzdevums ar datiem, no kuriem atbildi var izrēķināt. Vadītāja ierīce uzdevumu rada no jauna pēc izdotajiem noteikumiem, tāpēc pārveidotu uzdevumu pamana un neieskaita, bet atbildes noskatīšanos novērst nevar.
- **Kontrolēts darbs:** dalībnieks saņem tekstu, variantus un parastu attēlu. Sēklas, `given`, ģeneratora, atbildes, pielaižu, punktu, grūtības un kartes vietas tur nav; tās paliek vadītāja ierīcē (pārbauda `secret` un `maps` testā `route-lab.cjs`). Uzdevumi ar panorāmu nav iekļauti, jo tai vajag pašu azimutu. Ierīce nezina, vai atbilde pareiza, un to arī nerāda.
- **Ko tas nenovērš:** palīdzību no malas, svešu ierīci, laika maiņu ierīcē un pāragru datnes nodošanu tālāk. Visiem ir vieni un tie paši uzdevumi.
- **Rezultāts** ir šifrēts ar izdotā darba atslēgu; to atver tikai ierīce, kurā darbs izdots (vai tās Drive kopija).
- **Piekļuves kods ir demonstrācija:** termiņu pārbauda tikai ierīce. Īstai lietošanai vajag serveri; noteikumi `access.js` ir tīras funkcijas ar dotu laiku, lai tos varētu pārcelt. Maksas ierobežojumu nav.

## 7. Nav izdarīts

- **Apzīmējumi:** ir treniņi no kopīgās bibliotēkas ([LEARNING-SYMBOLS.md](LEARNING-SYMBOLS.md)): nosaukums pēc zīmes, zīme pēc nosaukuma, grupa, krāsa; vadītājs izvēlas sistēmu, izdevumu un grupas. Pagaidām ir tikai LĢIA 1:50 000, un tās izdevums vēl jāapstiprina īpašniekam. Nav: zīme un objekts dabā (vajag fotogrāfijas ar tiesībām), LĢIA un sporta kartes salīdzinājums un kontrolpunktu leģendas (vajag IOF un LOF sistēmas). Jauna sistēma bibliotēkā izvēlē parādās pati. Zīmju grafiku RouteLab nezīmē. **Īpašnieka lēmums 2026-12-29:** galvenā visai saimei ir Studio bibliotēka (522 SVG zīmes). Adapteris no RouteTools un RouteDemo zara (`d484889`) ir pārņemts; tas ieslēdzas tikai ar dzinēju 0.38, ko maina koordinēti. Izdotie uzdevumi: `lgia-topo50@3` ir iesaldēta (kontrolsumma `route-lab.cjs`); Studio komplektiem uzdevumā ir satura kontrolzīme `symbols.mark`. Ja dalībnieka lietotnē ir cits komplekta saturs, uzdevums neatveras un prasa atjaunot lietotni. Vadītāja ierakstā ir zīmju saraksts bez zīmējumiem (`signs`), ar ko vērtē RouteMaster bez kartes dzinēja; ja saturs tomēr nesakrīt, uzdevums ir «Nevar novērtēt», nevis nepareizs. Trūkstošās zīmes piesaka RouteTools un RouteDemo pavedienam.
- **Studio karte uzdevumā:** ir četriem uzdevumu veidiem ar instrumentiem. Kartei vajag koordinātas (kalibrēta vai tiešsaistes); kartes tikai ar mērogu sarakstā nav. Tiešsaistes karte pārbaudīta ar aizstātu serveri, jo LVM serveris no izstrādes vides neatbild. Aizliegtu karti (`rights` ir `denied`) nepiedāvā; ja tiesības nav zināmas, vadītāju brīdina.
- **Īsta termiņu kontrole:** vajag jaunu servera versiju, priekšlikums ir [ROUTELAB-SERVER.md](ROUTELAB-SERVER.md). Nosūtīšana caur internetu jau strādā ar esošo serveri.
- **RouteAction:** paplašinājuma vieta ir `extend()` ģeneratoriem un `lab.result.answers[]`; pats modulis nav sākts.

## 8. Kopīgais dzinējs

**Noteikums** (īpašnieka lēmums 2026-12-30): kopīgais dzinējs ir vienīgais avots instrumentu grafikai, aprēķiniem, mērogiem un apzīmējumiem. RouteLab ir tikai konfigurācija un adapteri. `engine.lock.json` RouteLab zarā nemaina; pāreja notiek Studio koordinētajā posmā, un to pārbauda ar kopīgo procesu.

**Gatavība.** `tests/route-lab.cjs` un `route-lab-guide.cjs` pilnībā iziet ar 0.32.0 (pašreizējais) un vietējā izmēģinājumā ar 0.41.1 (SHA-256 `7976dc8b…`) kopā ar RouteTools/RouteDemo sagatavoto kodu `904b9dd` un tāfeles paku `cbe41596…`, palaižot `engine.mjs check … RouteLab`. Ar **0.42.0 kandidātu** (V2 `7767c94`, SHA-256 `f2a714bd…`, paka `b92c50a2…`) vietējā izmēģinājumā iziet RouteLab, RouteTools un `sync-merge` gan uz RouteTools/RouteDemo commit `444db61`, gan kopā ar Studio `bd09189`; `route-demo` pārbaudīts tikai pirmajā, `intake-recovery` tikai otrajā.

| Ko lieto | Kur | Piezīme |
|---|---|---|
| `openFile`, `calibrate`, `calibrateScale`, `createProject`, `createMap`, `simulations`, `simulatedGridFor` | `apps/lab/`, `apps/lab-lead/` | karte, kontrolētas lapas attēls, mācību režģis |
| Instrumenti (`createInstruments` u. c.) | tikai caur `routeTools.mount()` (`apps/route-tools/kit.js`) | RouteLab savu instrumentu nezīmē |
| Noteicēja izvēle: `tools.setReader`, `scales.readerForScale` | `resize()` failā `apps/lab/task.js` | ja dzinējā `setReader` nav (0.32.0), zīmējumu mērogo rezerves funkcija `stretch()`; pēc pārejas to izdzēš |
| `cartography` | `symbols-studio.js` | [LEARNING-SYMBOLS.md](LEARNING-SYMBOLS.md) |

**Jauns instruments dalībniekam pats neparādās.** Kartē ir tikai tie no `TOOLS` (`model.js`), ko vadītājs atzīmējis. `TOOLS` nāk no dzinēja reģistra, ja tāds ir (ar 0.32.0 ir parastie četri); noklusējumā un jau izdotos darbos tā nav.

**Izdotie darbi.** Noteikumi, instrumentu saraksts, ģeneratora versija un apzīmējumu izdevums ir pašā uzdevumā, tāpēc dzinēja maiņa tos nemaina.

**Jaunas versijas pārbaude** ir kopīgais process [ENGINE-CHECK.md](ENGINE-CHECK.md); RouteLab prasības un pilnais komplekts ir `tests/engine/route-lab.json`. Ātri tikai RouteLab: `node scripts/engine-check.mjs <mape> --module route-lab`. Ja kaut kas neiziet, paliek iepriekšējais dzinējs. `--accept` drīkst tikai koordinētajā posmā.

## 9. Kopīgie faili un konfliktu riski

| Fails | Izmaiņa | Risks |
|---|---|---|
| `apps/learning-content/exercises.js` | `params`, `key`, `judge`, `extend`, pielaide kā arguments; noklusējumā uzdevumi tie paši | tas pats pavediens to papildina; saskaņots 2026-12-29 |
| `trainer.js`, `terrain.js`, `apps/route-tools/kit.js` | neobligāti parametri | mazs |
| `apps/guide/content.js`, `guide.js`, `tests/guide.cjs` | trīs scenāriji, lapa `routelab-lead` | vidējs: papildina visi zari |
| `scripts/build-test-site.mjs` | `ROUTE_LAB=1` | vidējs |
| `intake.js`, `entry.js`, `backup.js`, `merge.js`, `family.js` | **avots nav mainīts**: ielāps ir `patch` failā `scripts/lab-build.mjs` | ielāps der arī RouteGo, RoutePlay un Studio zaru failiem (pārbaudīta uzlikšana un sintakse 2026-12-30); ja teksts vairs nesakrīt, būve apstājas. Apvienojot ielāpu ieraksta avotā |

Bez `ROUTE_LAB=1` RouteLab lapu būvē nav. Publiskā būve (bez `ROUTE_TOOLS_DEMO`) pirms ceļveža papildināšanas bija tieši tāda pati kā bāzē (salīdzināti visi faili); tagad atšķiras ceļveža faili, kuros RouteLab scenāriji ir paslēpti. Būvē ar `ROUTE_TOOLS_DEMO=1` atšķiras arī 9. sadaļā minētie kopīgie faili.

## 10. Būve un testi

Šajā zarā `scripts/engine.mjs` un `docs/ENGINE.md`, ko min HANDOVER.md, vēl nav (tie nāk ar Studio kodu). Līdz tam dzinēju un tāfeles paku būvē no V2 commit, kas ir 1. sadaļā. Pārbaudīts 2026-12-30 tukšā mapē, tikai no GitHub; abas kontrolsummas sakrīt ar lock failiem.

```bash
git clone -b claude/project-thread-vvah3j https://github.com/cadet-tools/RouteMaster.git
git clone https://github.com/cadet-tools/virtual-compass-v2.git   # privāts, vajag lasīšanas piekļuvi
cd virtual-compass-v2 && git checkout bfd2672
(cd engine && npm ci && npm run build && sha256sum dist/engine.js)  # = engine.lock.json
node v2/scripts/build-route-demo.mjs ../pack                        # = demo.lock.json
cd ../RouteMaster
export NODE_PATH=$(npm root -g) ROUTE_DEMO_PACK=$PWD/../pack         # vajag globālu playwright, skat. HANDOVER.md
export ROUTE_MAP_ENGINE=$PWD/../virtual-compass-v2/engine/dist/engine.js
```

Tad būve un testi:

```bash
export ROUTE_MAP=1 ROUTE_TOOLS_DEMO=1 ROUTE_LAB=1 ROUTE_SHORTCODE_URL=''
node scripts/build-test-site.mjs <tukša mape>/RouteMaster
node tests/route-lab.cjs                       # viss
ROUTE_LAB_ONLY=strict node tests/route-lab.cjs # viena daļa: training reader cycle strict maps small offline remote
node tests/route-lab-guide.cjs                 # ceļvedis; vajag ROUTE_DEMO_PACK
```

| Pārbaude | Rezultāts 2026-12-29 |
|---|---|
| `route-lab.cjs`: ģeneratori, noteikumi, norise, izdošana, drošība, piekļuve, ielāps; pārlūkā treniņš, noteicējs, pilns cikls, kontrolēts darbs, 360 px, bez interneta | zaļš |
| `route-tools`, `route-demo` (bez tāfeles), `tools-matrix` (221 mērījums), `sync-merge`, `branding` | zaļi |
| `guide`: RouteLab, RouteTools un daļa RouteDemo scenāriju, ieteikumu frāzes | zaļi; pārējie scenāriji nav atkārtoti |
| 2026-12-30: `route-lab.cjs` ar jaunajām daļām `maps` (Studio karte, pagriezta kalibrēta un tiešsaistes) un `remote` (iesūtne ar īsto `Code.gs` atmiņā); `route-lab-guide.cjs` | zaļi; ceļvedim vajag arī tāfeles pakotni (`ROUTE_DEMO_PACK`), jo ieteikumu slieksnis atkarīgs no scenāriju skaita |
| Pilnais komplekts (`module-flow`, `baseline` testi) | **nav palaists** |
| 2026-12-30: `route-tools`, `route-demo` ar tāfeli, `tools-matrix` (221 mērījums), `sync-merge` ar 0.32.0 | zaļi. `route-lab` daļa `strict` vienreiz neiekļāvās laikā, kad visi testi gāja vienlaikus; atsevišķi zaļa |
| Testa adrese, 2026-12-30, commit `e843c82` | daļa `offline` pirmajā reizē neizgāja (`Failed to fetch`, `tests/route-tools.cjs:172`), atkārtojot zaļa, vietēji 16 no 16; cēlonis nav atrasts |
| Kopīgā būve `60addb0`, 0.42.0, 2026-12-30, tukšā mapē tikai no GitHub: `engine.mjs check` RouteLab un `family` | zaļi (3 no 3) |
| Turpat kā lietotājs: kontrolēts darbs (8 uzdevumi, tikai noteicējs un lineāls, viens nepareizs un viens tukšs) no datnes līdz RouteMaster, CSV, atkārtots un bojāts kods; pāreja uz RouteWrite un formālā darba atsevišķs rezultāts | strādā: 6 / 8, atkārtots kods ierakstu nedubultoja, bojāts noraidīts, datnē un ierīcē atbilžu, sēklas un ģeneratora nav |
| Savietojamība, 2026-12-30: trīs darbi (vadīts, ar simulēto režģi, kontrolēts; visas tēmas) izdoti un līdz pusei izpildīti būvē ar 0.32.0, pabeigti un saņemti kopīgajā būvē ar 0.42.0 | 19 / 19, 19 / 19 un 17 / 17; neviena atbilde nav zudusi |
| Kopīgā būve 360 px ekrānā latviski un angliski: 19 uzdevumu veidi un visu tēmu lapas; bezsaiste, turpināšana, piekļuves koda beigas | strādā, nekas netiek nogriezts, neiztulkotu tekstu nav |
| Skaitļi angļu saskarnē (atrada RouteTools/RouteDemo pavediens) | **izlabots**: «1,600» un «503,825» tagad ir tūkstoši; agrāk tos lasīja kā 1,6 un 503,825, un pareiza atbilde skaitījās kļūda. Latviski komats paliek decimāldaļa. Kopīgais `calc.js` ir no `5020154` |
| `route-lab.cjs` daļa `small` | izlabota: agrāk angļu valodu neieslēdza (nepareiza atslēga), tāpēc pārbaudīja tikai latviešu; tagad pārbauda arī neiztulkotus tekstus |
| Īsts telefons, papīrs, kamera ar QR, instalēta lietotne, Google Drive starp divām ierīcēm | **nav pārbaudīts** |

## 11. Aprobācijas instrukcija

Kopīgais aprobācijas žurnāls visiem moduļiem ir [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100): L01 ir 1.–3. solis, L02 4.–6. un 8., L03 7. solis. Ķeksīšus liek tikai īpašnieks. Pirms labojuma izlasi žurnālu un tā komentārus.

Vajag vadītāja ierīci un dalībnieka ierīci (telefonu).

1. **Mācīšanās.** Telefonā atver RouteLab, tēmu «Mērogs un attālumi», izlasi teoriju un izpildi uzdevumus ar skaidrojumu.
2. **Instrumenti.** «Koordinātas», «Ar instrumentiem»: nolasi trīs punktus ar noteicēju. Vai karte telefonā ir pietiekami liela?
3. **Turpināšana.** Treniņa vidū aizver lapu, izslēdz internetu, atver vēlreiz un pabeidz.
4. **Uzdots darbs.** RouteMaster, RouteLab, «Jauns darbs»: izvēlies profilu, nomaini vienu pielaidi, nodod QR kodu. Telefonā izpildi un rādi rezultāta kodu; nolasi to sadaļā «Iesniegumi».
5. **Patstāvīga izvēle.** Profils «Patstāvīga instrumentu izvēle»: izvēlies nepareizu noteicēja mērogu. Tas nedrīkst izlaboties pats.
6. **Kontrolēts darbs.** Profils «Kontrolēts vērtējams darbs»: nodod datni, izpildi; dalībnieks nedrīkst redzēt, kas ir pareizi.
7. **Rezultāti.** Salīdzini tēmas, eksportē CSV, uzdod atkārtošanu, aizsūti kopsavilkumu.
8. **Piekļuves kods.** Izsniedz uz 5 dienām, atver telefonā, pagarini un atsauc. Termiņa beigas var redzēt, izsniedzot kodu uz 0,001 dienu (ap pusotru minūti).

9. **Sava karte.** RouteMap Studio pievieno kalibrētu karti; RouteLab, «Jauns darbs», izvēlies to, novieto ietvaru, sagatavo datni un izpildi telefonā. Studio karte nedrīkst mainīties; pēc tam pamaini to Studio un pārbaudi, ka izdotais darbs ir tāds pats.
10. **Caur internetu.** «Jauns darbs», atzīmē nosūtīšanu; telefonā pabeidz un nospied «Nosūtīt vadītājam». RouteMaster rezultāts parādās bez QR.
11. **Formālā pārbaude.** Darba skatā izveido kartīti RouteCards, sāc to, ielīmē RouteWrite saiti. Dalībnieks to redz pēc treniņa; treniņa punkti RouteMaster gala rezultātā nedrīkst parādīties.

## 12. Īpašnieka lēmumi

| Jautājums | Pašlaik izstrādē |
|---|---|
| Atsevišķa RouteLab testa adrese | atļauta 2026-12-30: https://routelab-tests.cadet-latvia.workers.dev, tā pati frāze |
| No cik procentiem dalībnieks ir gatavs formālajai pārbaudei | 80 %, tikai ieteikums vadītājam |
| Kad sākas piekļuves termiņš | no pirmās atvēršanas, vadītājs var izvēlēties uzreiz |
| Vai iesākto drīkst pabeigt pēc termiņa | jā, ja vadītājs to atstāj ieslēgtu; atsaukts kods aptur |
| Brīvā režīma robežas | robežu nav, viss brīvais treniņš atvērts |
| Kad tēma ir «Apgūta» | 8 no pēdējiem 10 uzdevumiem pareizi uzreiz un bez padoma |
| Tēmu `norths`, `relief`, `movement` metodika | atzīmēta kā vēl pārbaudāma |
| Formātu pieraksts (L8) | `lab.*` ar `kind` un `version` |

## 13. Nākamie soļi

1. Jaunas apzīmējumu sistēmas (IOF, LOF, LĢIA 1:10 000), kad tās ir bibliotēkā: salīdzinājuma un kontrolpunktu leģendu ģeneratori.
2. Praktiskā aprobācija testa adresē (11. sadaļa).
3. **Vienotā pāreja uz dzinēju 0.42.0.** Īpašnieka lēmums 2026-12-30: gaidīt Studio apstiprinātu 0.42.0 un kopīgo kļūdu labojumus, nesekmīgus testus neapiet; līdz tam testa adrese paliek ar 0.32.0. **Jaunākais lēmums (2026-12-30 vakarā):** kopīgo integrāciju veic Studio aģents atsevišķā integrācijas zarā; Studio kodu šajā zarā patstāvīgi neapvieno. Tāpēc zemāk ir norādes integrācijas zaram, un RouteLab aģents tur palīdz un labo savu moduli pēc Studio ziņas Issue 100:
   1. Studio apstiprina 0.42.0; RouteTools/RouteDemo nodod savu commit un tāfeles paku.
   2. Integrācijas zarā apvieno RouteTools/RouteDemo un šo zaru. **Uzmanību:** `444db61` ir viņu zara vēsturē, bet nākamais commit to atceļ, tāpēc ar zaru apvienošanu vien dzinēja 0.42.0 kods nenāk; pēc tam vajag `git cherry-pick 444db61`. Pārbaudīts 2026-12-30: abu zaru galotnes (`e321926` un `4f7668c`) konfliktē tikai `docs/WORK-LOG.md`, cherry-pick pēc tam tikai `test-env/build.mjs` un `tests/route-demo.cjs`; testi šai secībai nav palaisti. Agrākā izmēģinājumā ar pašu `444db61` konflikti bija tikai `docs/WORK-LOG.md` (paliek abas puses) un `test-env/build.mjs` (`versija.json` ar `engineSha256`, sākuma lapa pēc `TEST_ENV`). Pēc tam ar Studio `bd09189` ir septiņi vienas vietas konflikti: `guide.js` un `tests/guide.cjs` (abas puses, arī vieta `r:symbols`), `WORK-LOG.md`, `engine.modules.json` (Studio puse), `scripts/build-test-site.mjs`, `test-env/build.mjs` un `tests/engine-adopt.cjs` (šī zara puse).
   3. No `apps/lab/task.js` izdzēš `stretch()` un rindu, kas to izsauc; izdzēš `tests/engine/route-lab.json`. `engine.modules/route-lab.json` jau ir.
   4. `node scripts/engine.mjs adopt <engine.js> --current <pašreizējais> --board <paka>` ar visiem moduļiem, tad izmēģina `back`. Ja kāds tests neiziet, visi trīs moduļi paliek ar 0.32.0.
   5. Izvieto kopīgajā integrācijas testa vidē un papildina Issue 100. `routelab-tests` paliek ar 0.32.0, kamēr par to nav lēmuma.
