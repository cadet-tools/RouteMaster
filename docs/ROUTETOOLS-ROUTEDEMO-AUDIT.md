# RouteTools un RouteDemo: funkcionālais audits

**Datums:** 2026-12-29. **Zars:** `claude/project-thread-8yfqub`. **Dzinējs:** 0.32.0 (nav mainīts). Darba stāvoklis: [ROUTETOOLS-ROUTEDEMO-STATUS.md](ROUTETOOLS-ROUTEDEMO-STATUS.md).

**Secinājums.** No V2 tāfeles nekas būtisks nav pazudis, un viena V1 iespēja, kuras V2 nebija, ir atgriezta (karte ar diviem pirkstiem). Atrastas un izlabotas astoņas kļūdas (1. sadaļa). Pāreju no V1 un V2 tehniski nekas nebloķē, bet to nedrīkst sākt pirms praktiskās aprobācijas (7. sadaļa).

Kā pārbaudīts: V1 un V2 pirmkods izlasīts; pārlūkā (Chromium) mērīts un izmēģināts ar imitētiem pirkstiem. **Īsta tāfele, projektors, papīrs, kamera, Safari un Firefox nav pārbaudīti.**

## 1. Atrastās un izlabotās kļūdas

| Nr. | Kas nestrādāja | Labojums | Tests |
|---|---|---|---|
| 1 | RouteTools «Lineāla mērogs» izvēle atvērtam lineālam neko nemainīja; jaunais mērogs parādījās tikai pēc pārlādes | `kit.js` izveido instrumentus no jauna tajā pašā vietā, pagriezienā un ar tiem pašiem bloķējumiem | `route-tools`, `tools-matrix` |
| 2 | Simulētā režģī RouteTools rindā «1 cm =» rādīja izvēlēto, nevis simulēto mērogu | Ņem simulēto | – |
| 3 | RouteDemo attēla vai PDF karti ar diviem pirkstiem nevarēja tuvināt, tikai pabīdīt (V1 varēja, V2 nevar) | Privātais `v2/route/pinch.js`; V2 kods nav mainīts | V2 `route.browser` |
| 4 | Mācību tēma tāfelē bez interneta neatvērās, ja tā nekad nebija atvērta ar internetu | RouteDemo mācību bibliotēku sagatavo jau pirmajā atvēršanā | `route-demo` |
| 5 | RouteTools tiešsaistes karte bez interneta bija pelēka bez paskaidrojuma | Paziņojums, kas noticis un ko darīt | `route-tools` |
| 6 | Horizontāļu uzdevumā un attēlā resnā (galvenā) horizontāle bija parakstīta ar augstumu, kas nedalās ar pieciem soļiem; pretrunā ar tēmas pašas skaidrojumu | Augstums vienmēr dalās; `contour-height` versija 2 | `route-demo` |
| 7 | Apzīmējumu uzdevumā kopā piedāvāja upi un strautu vai meža ceļu un taku, ko bez salīdzinājuma neatšķirt | Kopā vairs neliek; `symbol-name` versija 2 | `route-demo` |
| 8 | Telefonā mācību lapā izvēlētā tēma un daļa varēja būt aiz ekrāna malas; horizontāļu teorijā bija kļūdains teikums; konverģences slīdnis beidzās pie 3°, bet Latvijas austrumos LKS-92 tā ir ap 3,4° | Rinda pati pabīdās; teikums izlabots; slīdnis līdz 4° | – |

## 2. Funkciju salīdzinājums

✔ ir pilnībā · ◐ daļēji · ✘ trūkst · – nav paredzēts šim modulim. Pēdējā sleja ir lēmums par pāreju.

### Karte

| Funkcija | V1 | V2 | RouteTools | RouteDemo | Statuss |
|---|---|---|---|---|---|
| Savs attēls vai PDF, lapas izvēle | ✔ | ✔ | ✔ | ✔ | **Pilnībā** |
| Karte no interneta adreses, ievilkšana ar peli | ✔ | ✔ | ✘ | ✔ | **Pilnībā** (RouteDemo) |
| Fails atjaunojas pēc pārlādes | ✘ | ✘ | ✘ | ✔ | **Pilnībā**, jauns; RouteTools failu neglabā |
| Tuvināt un bīdīt ar diviem pirkstiem: attēls | ✔ | ✘ | ✔ | ✔ | **Pilnībā** (kļūda 3) |
| Attēla izmēra maiņa ar rokturi | ✔ | ✘ | – | ✘ | **Nav jāpārņem**: aizstāj tālummaiņa un kalibrēšana |
| Attēla pagriešana | ✘ | ✔ | ✘ | ✔ | **Pilnībā** (RouteDemo) |
| Tiešsaistes slāņi: OSM, LVM Topo10 un Topo50, ortofoto, Esri, CyclOSM u. c. | ✔ | ✔ | ◐ | ✔ | **Pilnībā** (RouteDemo); RouteTools ir pamatkartes bez pārklājumiem |
| CartoDB Positron slānis | ✔ | ✘ | ✘ | ✘ | **Nav jāpārņem**: bāla fona karte, mērīšanai nav vajadzīga |
| Pārklājumi: takas, velo, dzelzceļš, jūras zīmes | ✔ | ✔ | – | ✔ | **Pilnībā** |
| Adreses un koordinātu meklēšana | ✔ | ✔ | ✘ | ✔ | **Pilnībā** (RouteDemo) |
| Koordinātas jebkurā vietā ar labo klikšķi un kopēšanu | ✔ | ✘ | ✘ | ✘ | **Trūkst**: tagad vispirms jāieliek punkts; tā logā kopēšana ir. Zema prioritāte |
| Koordinātu kopēšana, uzklikšķinot statusa joslai | ✔ | ✘ | – | ✘ | **Trūkst**; to pašu dod punkta logs. Zema prioritāte |
| Mēroga izvēle un mēroga josla | ✔ | ✔ | ◐ | ✔ | **Pilnībā**; RouteTools rāda tikai pašreizējo mērogu un joslu |
| Kartes tumšums | ✔ | ✔ | ✘ | ✔ | **Pilnībā** (RouteDemo) |
| LKS-92 un MGRS režģis ar skaitļiem malās | ✔ | ✔ | ✔ | ✔ | **Pilnībā** |
| Simulētais režģis | ✘ | ✘ | ✔ | ✔ | **Pilnībā**, jauns |
| RouteMap Studio kartes un versijas | ✘ | ✘ | ✔ | ✔ | **Pilnībā**, jauns |

### Instrumenti

| Funkcija | V1 | V2 | RouteTools | RouteDemo | Statuss |
|---|---|---|---|---|---|
| Kompass: vilkt, griezt pamatni un skalu, pele, pirksti, tastatūra | ✔ | ✔ | ✔ | ✔ | **Pilnībā** |
| Ko griež divi pirksti: visu, pamatni vai skalu | ✔ | ✔ | ✔ | ✔ | **Pilnībā** |
| Bloķēšana, atiestatīšana | ✔ | ✔ | ✔ | ✔ | **Pilnībā**; RouteTools bloķē arī katru daļu atsevišķi |
| Kompass kartes mērogā | ◐ | ✔ | ✔ | ✔ | **Pilnībā**: V1 to panāca ar četru soļu X/Y kalibrēšanu, tagad dara kartes mērogs |
| Nekalibrēta karte: iestatīt 1 km pašam | ✔ | ✔ | ✔ | ✔ | **Pilnībā** |
| Divas koordinātu noteikšanas metodes ar attēliem | ◐ | ✔ | ✔ | ✔ | **Pilnībā** |
| Koordinātu noteicējs, lineāls, transportieris | ◐ | ✔ | ✔ | ✔ | **Pilnībā** |
| Noteicējs citos mērogos (1:5 000–1:100 000) | ✘ | ✘ | ✘ | ✘ | **Trūkst**, izstrādā kopīgajā dzinējā (8. sadaļa) |
| Lineāla mērogi | – | ✔ | ✔ | ✔ | **Pilnībā**: 1:5 000, 10 000, 25 000, 50 000, 100 000. RouteTools nav 1:75 000, jo to nav dzinēja izvēlē |
| Mērīšanas līnija: attālums, direkcijas leņķis, īstais azimuts | ◐ | ✔ | ✔ | ✔ | **Pilnībā** |
| Grādi vai mil 6400 | ✔ | ✔ | ✔ | ✔ | **Pilnībā** |
| Kalkulatori (10) | ◐ | ◐ | ✔ | ✔ | **Pilnībā**, plašāk nekā V1 un V2 |

### Kontrolpunkti, maršruts, druka

| Funkcija | V1 | V2 | RouteTools | RouteDemo | Statuss |
|---|---|---|---|---|---|
| Punkti kartē, simboli, krāsas, posmu tabula | ✔ | ✔ | – | ✔ | **Pilnībā** |
| Punktu secības maiņa ar pārvilkšanu | ✔ | ✘ | – | ✘ | **Trūkst** tāfelē; RouteMap Studio secību izvēlas, savienojot punktus |
| Piezīme «Uzdevums» pie punkta | ✔ | ✘ | – | ✘ | **Nav jāpārņem** tāfelē: uzdevumi pieder RouteCards un aktivitātei |
| Laika plāns, pauzes, vēlamais ierašanās laiks, zonas, varianti A/B/C, mapes un birkas | ✔ | ✔ | – | ✔ | **Pilnībā** |
| Plānotāja noklusējuma veidnes | ✔ | ✘ | – | ✘ | **Nav jāpārņem**: saglabātais plāns dara to pašu |
| JSON un GPX, V1 plānu faila atvēršana | ✔ | ✔ | – | ✔ | **Pilnībā** |
| Ceļu maršrutēšana, alternatīvas, norādes, augstuma profils | ✔ | ✘ | – | ✘ | **Nav jāpārņem** tāfelē: pieder RouteMap Studio |
| Druka mērogā: A4 un A3, nosaukums, režģis, punkti, kompass | ✔ | ✔ | – | ✔ | **Pilnībā** |

### Demonstrēšana un mācības

| Funkcija | V1 | V2 | RouteTools | RouteDemo | Statuss |
|---|---|---|---|---|---|
| Pilnekrāns | ✔ | ✔ | ✘ | ✔ | **Pilnībā** tāfelē. RouteTools pogas nav: der instalētā lietotne vai pārlūka F11 |
| Pogu un teksta izmērs | ✘ | ◐ | ✘ | ✔ | **Pilnībā** (80–250 %, darbojas arī tēmām) |
| Pārvietojama rīkjosla | ✔ | ✔ | – | ✔ | **Pilnībā** |
| Tēmas «Mērogs» un «Azimuts» | ✔ | ✔ | – | ✔ | **Pilnībā**, pārstrādātas |
| Pārējās četras tēmas, piemēri, treniņš, pašpārbaude | ✘ | ✘ | – | ✔ | **Pilnībā**, jaunas |
| Koplietošana ar saiti un QR | ✔ | ✔ | ✘ | ✔ | **Pilnībā** (RouteDemo) |
| Atsauksmes poga | ✔ | ✔ | – | – | **Nav jāpārņem**: tāfelē apzināti paslēpta |
| Palīdzība un ceļvedis | ✔ | ✔ | ✔ | ✔ | **Pilnībā**: kopīgais ceļvedis |
| Angļu valoda, gaišā un tumšā tēma | ◐ | ◐ | ✔ | ✔ | **Pilnībā** |
| Darbs bez interneta, instalēšana | ✘ | ◐ | ✔ | ✔ | **Pilnībā** |
| Ielādes ekrāns, vecu pārlūku rezerves variants | ✔ | ✘ | – | – | **Nav jāpārņem** |

**Kopā trūkst četru lietu:** koordinātas jebkurā vietā, kopēšana no statusa joslas, punktu pārkārtošana tāfelē un noteicēji citos mērogos. Pirmās trīs ir ērtības, tās nav labotas, jo ir jaunas funkcijas, nevis kļūdas.

## 3. Instrumenti dažādos mērogos un ekrānos

`tests/tools-matrix.cjs` salīdzina instrumenta garumu ekrānā ar kartes garumu, ko aprēķina neatkarīgi no dzinēja. 221 mērījums, visi kārtībā.

| Kas mainīts | Vērtības |
|---|---|
| Ekrāni | 360×740, 844×390, 820×1180, 1366×768, 1920×1080, 3840×2160 |
| RouteTools | trīs tālummaiņas, pieci lineāla mērogi, trīs simulētie režģi, tiešsaistes karte z12–z16 |
| RouteDemo | pogu izmērs 100 un 200 %; kompass, noteicējs un lineāls ar «Pielāgot mērogu» |

| Rezultāts | Lielākā novirze |
|---|---|
| Lapa ar zināmu mērogu, liels ekrāns | 0,01 % |
| Tālrunis (kartes 1 km ir tikai 63 px) | 0,11 % |
| Tiešsaistes karte | 0,20 %: 2 m uz 1 km; Zemes formas starpība starp kartes projekciju un režģi |

Leņķus, iedaļas un griešanu sedz esošie dzinēja testi (13 un 111, visi zaļi). Zināma robeža: ļoti mazā kartē tālrunī noteicēja iedaļas nevar nolasīt; vispirms karte jātuvina.

## 4. Mācību tēmu metodiskā pašpārbaude

Visi astoņi ģeneratori pārrēķināti ar atsevišķi rakstītām formulām: 160 000 uzdevumu, atbilžu un skaidrojumu kļūdu nav. Teorijas formulas, tabulas un shēmas pārlasītas. Deklinācija pēc pasaules magnētiskā modeļa 2025 (2027. gada sākumam): Liepāja 8,1°, Rīga 9,1°, Rēzekne 9,9°; piemērs +9° un uzdevumu robežas 6–11° atbilst.

Kļūdas 6–8 izlabotas. **Metodikas lēmumi, kas pieder īpašniekam:**

1. LKS-92 un MGRS režģa ziemeļi Latvijā nesakrīt: Rīgā konverģence ir ap +0,1° LKS-92 un ap −2,4° MGRS. Tēma to nesaka. Ieteikums: viens teikums tēmā «Direkcijas leņķis».
2. MGRS ciparus nogriež, nevis noapaļo. Tēmā «Koordinātas» to vērts pateikt tieši.
3. Oficiāli LKS-92 x ir uz ziemeļiem un y uz austrumiem; tēma lieto E un N. Ieteikums: palikt pie E un N un oficiālo pierakstu pieminēt.
4. Zīmētajam noteicējam tēmā iedaļa ir 50 m, instrumentam 20 m. Saskaņot vienreiz, kad ir jaunais dzinējs.
5. Pielaides (azimuts 3°, direkcijas leņķis 2°, koordinātas 25 m) ir izstrādātāja izvēle, jāapstiprina.
6. Apzīmējumi ir izdomātai kartei. Vai vajag oficiālos LĢIA vai NATO apzīmējumus, ir atsevišķs lēmums un tiesību jautājums.

## 5. Demonstrēšana un interaktīvā tāfele

| Pārbaude | Rezultāts |
|---|---|
| Pilnekrāns: ieiet, iziet, atvērt tēmu, mainīt izmēru | Strādā. Ārējā galvene (Kartes, Kalkulatori, izmērs) pilnekrānā nav redzama: karti un izmēru iestata pirms tam |
| Tēma uz tāfeles | Teksts aug līdzi pogu izmēram; pie 200 % 1920×1080 un 820×1180 nekas neiziet no malām |
| Viens pirksts bīda, divi tuvina karti | Strādā abos moduļos (kļūda 3 izlabota) |
| Divi pirksti uz kompasa | Griež par to pašu leņķi abos moduļos |
| Skārienmērķi uz skārienekrāna | Tāfelē pogas ir 34 px un augstākas, 1920×1080 pie 150 % lielākas. Šaurākie ir doka vietas bultas (28 px plati). RouteTools slēdzene izskatās 20 px, bet pieskārienam ir 44 px |
| 3840×2160 bez Windows mērogošanas | Tāfeles pogas pie 150 % ir sīkas: jāiestata 250 %. RouteTools un atsevišķā mācību lapa savas izmēra pogas nav; lieto pārlūka Ctrl un + |
| Visas tēmas un daļas uz sešiem ekrāniem | Lapa nekur nav platāka par ekrānu |

**Piemērotība tāfelei:** RouteDemo der. RouteTools ir individuālam darbam; uz tāfeles tos pašus instrumentus rāda RouteDemo.

## 6. Instalēšana un darbs bez interneta

| Pārbaude | Rezultāts |
|---|---|
| Pārlūks atzīst abus moduļus par instalējamiem; ikonas un manifests | Jā |
| RouteDemo bez interneta: tāfele, savs attēls un PDF, pārlāde, instrumenti, visas tēmas | Jā (kļūda 4 izlabota) |
| RouteTools bez interneta: instrumenti, metožu attēli, savs PDF | Jā |
| Tiešsaistes karte, adreses meklēšana | Vajag internetu; par to pasaka |
| Jauna versija | Lapu vispirms ņem no servera, tāpēc atjauninājums ir uzreiz; vecā krātuve tiek izdzēsta |

Katrs modulis vienreiz jāatver ar internetu. Viens modulis otru nesagatavo. Instalēšana īstā ierīcē nav pārbaudīta.

## 7. Gatavība pārejai no V1 un V2

| Nosacījums | Stāvoklis |
|---|---|
| Funkcijas pārņemtas vai apzināti atstātas | ✔ 2. sadaļa |
| Instrumenti precīzi | ✔ automātiski · ☐ uz tāfeles un papīra |
| Praktiskā aprobācija ([12 soļi](ROUTETOOLS-ROUTEDEMO-STATUS.md#11-aprobācijas-instrukcija-viena-abiem-moduļiem)) | ☐ īpašnieks |
| Četru jauno tēmu metodika un 4. sadaļas lēmumi | ☐ īpašnieks |
| Safari un Firefox, kamera, ilgs darbs | ☐ praktiski |
| Jaunais dzinējs un noteicēji citos mērogos | ☐ pēc dzinēja pabeigšanas; pāreju neaiztur |
| Tāfeles pirmkoda pastāvīga vieta (L14) | ☐ īpašnieks |
| `route-demo-files` pievienots RouteMaster «Dzēst datus» | ☐ apvienojot |
| Publicēšana: `ROUTE_TOOLS_DEMO=1` un tāfeles paka publiskajā būvē | ☐ atsevišķs uzdevums |
| Lietotāji brīdināti; punkti un plāni pārnesti ar JSON | ☐ pēc publicēšanas |
| V1 un V2 paliek ieslēgti pārejas laikā; saites un QR uz tiem strādā | ☐ slēgšanas brīdis ir īpašnieka lēmums (L13) |

Secība: aprobācija → labojumi → dzinēja pārņemšana → publicēšana → pārejas laiks abām → V2 slēgšana. V1 slēdz pēdējo.

## 8. Gatavība jaunajam kopīgajam dzinējam

Dzinēja zarā top universālie mēroga un koordinātu noteicēji (skatīta versija 0.37.0; tā vēl mainās). Šeit nekas no tā nav rakstīts pašiem; pārņem gatavu.

| Vieta | Kas jādara pēc dzinēja pabeigšanas | Ko nedarīt |
|---|---|---|
| `apps/route-tools/main.js` | `SCALES` un režģa soļa nosacījumu (500 m līdz 1:10 000, citur 1 km) aizstāt ar dzinēja mērogu sarakstu un ieteikto soli; pievienot noteicēja izvēli | Nerakstīt savu mērogu vai soļu tabulu |
| `apps/route-tools/kit.js` | Noteicēju nodot `createInstruments`; brīdinājumu tekstus (`wording`) saskaņot ar jaunajiem dzinēja kodiem. Lineāla maiņa paliek: arī jaunais dzinējs `setScale` neatklāj | Nezīmēt noteicēju |
| `apps/demo`, privātais `v2/route/` | Dzinēja zaru iepludināt privātajā zarā, pārbaudīt tiešos importus (`v2/route/engine.js`), pārbūvēt paku, atjaunot `demo.lock.json` | Nemainīt V2 failus, ja pietiek ar tiltu |
| Simulētie režģi | Dažiem pāriem mainās solis; saglabāta izvēle `sim-…` paliek derīga, ja pāris ir sarakstā | – |
| `apps/learning-content` | Tēmā «Koordinātas» noteicēja iedaļas saskaņot ar instrumentu | – |

Secība: (1) dzinējs pabeigts un tā versija fiksēta; (2) jauns `engine.lock.json` un `demo.lock.json` kopā, citādi būve apstājas; (3) `tools-matrix`, `route-tools`, `route-demo`, V2 `route.browser`; (4) jaunie mērogi klāt matricā; (5) testa vide; (6) praktiska pārbaude uz papīra.

```
ROUTE_MAP_ENGINE=/ceļš/engine.js ROUTE_DEMO_PACK=/ceļš/paka MATRIX_LOG=1 node tests/tools-matrix.cjs
```
