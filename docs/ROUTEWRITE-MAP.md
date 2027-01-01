# RouteWrite ar interaktīvo karti

Karte ir papildu panelis blakus nemainītajai RouteWrite darba lapai. Uzdevums bez lauka `mp` strādā tieši kā līdz šim: panelis lapā neko nepievieno un karšu dzinēju nelejupielādē. Datu līgums ar RouteMap un RouteCards: [MAP-INTEGRATION.md](MAP-INTEGRATION.md).

| Fails | Uzdevums |
|---|---|
| `apps/write-map/panel.js`, `panel.css` | Panelis RouteWrite. Visi nosaukumi sākas ar `rwm-` |
| `apps/tools/map-choice.js` | Vadītāja izvēle RouteCards sadaļā «Vērtēšana un laiks» un pie grupas lapā «Uzdevumu sākšana». Raksta tikai `record.mapUse` |
| `tests/write-map-none.cjs` | Bez kartes: parastā un karšu būve salīdzināta pa soļiem (izkārtojums, attēls, saglabātie dati, pieprasījumi) |
| `tests/write-map-panel.cjs` | Panelis datorā un telefonā, instrumenti, ierobežojumi, kartes fails, kļūdas |
| `tests/write-answer-edit.cjs` | Atbildes labošana, arī ar lauku limitiem un «Vispirms kvadrāts» |
| `tests/write-map-choice.cjs` | Izvēle RouteCards, publicēšana, atvēršana RouteWrite |
| `tests/write-map-simulation.cjs` | RouteCards «Izglītojamā skats»: tā pati karte simulētajam dalībniekam, arī saitē uz citu ierīci |

## Noteikumi

- Dators (no 900 px): karte pa kreisi, kartīte pa labi, robežu velk vai bīda ar bultiņām; karti vai kartīti var paplašināt. Telefons: divas pogas apakšā.
- Darba lapa vienmēr paliek izkārtota, karte to tikai aizsedz. Tāpēc atbildes, ritinājums, kartes vieta un instrumenti pārslēdzoties nemainās.
- RouteCards «Izglītojamā skatā» strādā tas pats panelis (`addTaskMap(dir, true)` būvē), bet tikai lapā ar `?preview=1`. Karti uzdevumam pieliek `toolPreviewMap` un `phoneSimulationLink` (`apps/tools/workspace.js`) ar to pašu `toolTaskMap`, ko lieto publicējot; dzinējs nāk no `../routewrite/`. Simulācija nesaglabā neko, arī ne kartes skatu.
- Skats, platums, kartes vieta un instrumenti glabājas cilnē (`sessionStorage`) vienam mēģinājumam. Tos nesūta un nevērtē.
- Karte ir redzama tikai tad, kad redzama kartīte: ne pirms sākuma, ne pamācībā, ne apturētā darbā, ne pēc laika beigām vai iesniegšanas.
- Karte pati neizraisa godīgas izpildes pārkāpumu. Kartes failu (attēla kartei) prasa pirms darba sākuma, jo faila izvēle darba laikā var skaitīties kā iziešana no lapas.
- Instrumenti nerāda izmērītu vērtību; dalībnieks nolasa zīmēto skalu. Lineāla centimetri atbilst kartītes mērogam (`mp.s`, bez tā 1 : 25 000).
- «Kartes mērogs: 1:25 000» vienmēr stāv kartes augšējā joslā. Tas ir izsniegtās kartītes mērogs (`mp.s`): vadītājs to izvēlas RouteMap, tas iesalst uzdevumā un nemainās no tālummaiņas vai kartes veida. Mērogs, kādā karte pašlaik redzama ekrānā, ir atsevišķi, sīkākiem burtiem kartes stūrī («Ekrānā ap 1:28 000»). RouteCards brīdina, ja kartītes mērogs atšķiras no RouteMap izvēlētā. Nekalibrētai kartei mērogs ir «nav noteikts».
- Kartes stūrī vienmēr rakstīts «Koordinātas: LKS-92», jo kartītes atbildes vienmēr ir LKS-92. Ja agrāk publicētam uzdevumam kartē ir MGRS režģis, tur ir «Režģis kartē: MGRS. Atbildes kartītē: LKS-92».
- Simulētais mācību režģis: uzdevumā ir `sim: { scale, realScale }` (arī papīra kartei), kartē `grid.simulation`. Dalībnieks visās darba lapās redz «Simulēts mācību režģis 1:25 000» un «1 km kartē = 200 m dabā»; skaitļi nāk no datiem. Karti atsaka, ja abi mērogi nesakrīt vai lauks ir tikai vienā pusē. Izslēdzot režģi, `simulation` paliek, jo pēc tās mēra instrumenti. Kartes ar iedrukātu īsto režģi izvēlē nav.
- «Ielādē karti…», servera kļūdu un «Mēģināt vēlreiz» kartē rāda dzinējs (no 0.20.0); panelis savu paziņojumu par flīžu kļūdu vairs nerāda. Panelis pats rāda «Ielādē karti…» tikai tad, kamēr ielādējas dzinējs un uzdevuma karte.
- Ja kartes attēlā ir iedrukāts LKS-92 režģis (Topo 1:10 000 un 1:50 000) un zīmētais režģis ir izslēgts, īss paziņojums pasaka, ka iedrukāto izslēgt nevar.
- Kājene blakus kartei un telefonā stāv rindās uz kartītes paneļa viduslīnijas. Robežas rokturis mierīgi pulsē, vilkšanas laikā un ar samazinātu kustību apstājas.
- Katru no 12 vadītāja izvēlēm pārbauda `write-map-panel.cjs … permissions`. Bez tālummaiņas atļaujas arī karti uz sākuma vietu atgriež, nemainot tuvinājumu.
- Koordinātu noteicēja poga atver izvēlni ar divām V1 metodēm un to piemēriem: nulle uz punkta (`point`) vai nulle kvadrāta stūrī vai pie malas (`corner`). Metode pagriež noteicēju un bloķē griešanu. Abas precīzās pozīcijas ir standarts; brīvu griešanu izvēlnē var atbloķēt tikai pēc metodes izvēles, un, izvēloties metodi vēlreiz, pozīcija atkal ir precīza. Metodi maina ar pogu «Noteikšanas metode». Otrajai metodei ir divi paņēmieni: abas skalas stūrī, vai katru koordinātu atsevišķi ar nulli uz režģa malas; tā nav trešā metode. Pagriešanu, nosaukumus, skaidrojumus un attēlus dod dzinējs (`tools.setMethod`, `mapEngine.coordinateMethods`, paņēmieni laukā `ways`, angļu teksts laukā `en`); ar vecāku dzinēju poga instrumentu atver uzreiz.
- **Noteicēja mērogs** (`mp.r`): automātiski (bez lauka), nosaka vadītājs, dalībnieks izvēlas no saraksta vai ieraksta pats. Kamēr mērogs nav izvēlēts, noteicēju atvērt nevar. Izvēlētais noteicējs kartē ir tieši tik liels, cik tā skala prasa: nepareizs arī nolasa nepareizi, un RouteWrite to nelabo. Brīdinājums ir tikai ar vadītāja atļauju un pareizo mērogu nenosauc. Vērtību ārpus atļautā saraksta neņem arī no cilnes atmiņas.
- Instrumentu saraksts, nosaukumi un ikonas nāk no dzinēja (`ROUTE_INSTRUMENTS`, [ENGINE](ENGINE.md)); dalībnieks redz tikai `mp.t`. Izmērs ir panelī «Izskats» (−, 100 %, +), atsevišķas pogas «Kompasa parastais izmērs» vairs nav.
- **Kartes ziemeļi** (`mp.n`, dzinējs 0.43.0): bez lauka dalībnieks pats izvēlas režģa (noklusējums) vai ģeogrāfiskos ziemeļus; `grid` vai `geographic` ir noteicis vadītājs, un poga kartē to rāda, bet mainīt neļauj. Princips: [ENGINE](ENGINE.md), «Kartes ziemeļi».
- Kompasam koordinātu metožu nav: tās ir tikai koordinātu noteicējam.
- Griešanas rokturi ir stūru aizsargos: sarkanie griež instrumentu, dzeltenais kompasa skalu; skalu griež arī aiz ciparu gredzena. Divi pirksti strādā kā līdz šim. Adata parasti lēni griežas; izskatā to var apturēt, un tad tā rāda režģa ziemeļus.
- **Izskats**: kad ir atvērts kāds instruments, poga «Izskats» atver dzinēja paneli: caurspīdīgums, ciparu un kontūras krāsa; transportierim arī krusta krāsa, kompasam skalas veids (tumšs gredzens, gaišs gredzens, cipari malā), grādi vai milēmas, ciparu solis, līniju un bultu krāsa. Izvēle glabājas ierīcē un attiecas uz visiem uzdevumiem; izmēru un nolasījumu tā nemaina. Noteicēja vidū ir RouteMaster zīme un mērogs, kas vienmēr stāv taisni.
- Metodes izvēle ir mazs logs. Otrās metodes trīs skatus (abi mērogi stūrī, E, N) pa vienam rāda dzinēja slīdnis `createMethodSlides`: tas mainās pats, līdz dalībnieks pats pārslēdz, un to var apturēt un palaist. Logu atkal atver poga «Noteikšanas metode».
- Kompass atveras mazāks, pēc kartes laukuma (`compassStart.size`), un ar pagrieztu skalu (`dialDeg`). Nobīdi RouteWrite izvēlas vienu reizi mēģinājumam, vismaz 20° no katra taisnā leņķa, un glabā cilnē. Aizvēršana, atvēršana, tālummaiņa, «Kompasa parastais izmērs» un pārlāde skalu neorientē, un RouteWrite par pareizo stāvokli neko nesaka. Kamēr kompass nav kartes mērogā, kartē rakstīts, ka tā malas mēri neder.
- Kompasam ir poga «Kompasa parastais izmērs» (atjauno izmēru pēc palielināšanas) un skārienekrānā izvēle, ko griež divi pirksti: visu, bāzi vai skalu.
- Izvēle «Kompasa griešana» (no dzinēja 0.20.4, `tools.setLock`): griešana brīva, bloķēta bāze, bloķēta skala vai abas. Bloķētajai daļai pazūd rokturis, un to negriež ne pele, ne pirksti, ne tastatūra; kompasu joprojām var pārvietot. Izvēle paliek pēc pārlādes. Divu pirkstu izvēli rāda tikai tad, kad nekas nav bloķēts.
- Kompasam malas skalu nav (dzinējs 0.39.0): tas rāda tikai virzienu, attālumu mēra lineāls, koordinātas nolasa noteicējs. Tāpēc nav arī paziņojuma par malas mērogu. Milēmas maina tikai skalu; atbildes un vērtēšana ir grādos.
- Starp «Esmu gatavs — sākt» un darbu ir saimes sākuma ekrāns (`#route-work-boot`, `family.js`): vismaz 0,9 s, līdz pirmais kartes skats ir uzzīmēts, bet ne ilgāk par 6 s. Sākuma laiku, notikumus un godīgas izpildes uzraudzību tas nemaina. Kartes laukums un rīki parādās kopā (`waitForMap`).
- Mērogs, režģis un instrumenti: koordinātu noteicēja kilometrs sakrīt ar režģa kilometru katrā tālinājumā. RouteCards vēl brīdina (kopš dzinēja 0.39.0 lieki, RouteTools zarā noņemams), ja kartītes mērogs nav 1 : 25 000 un atļauts kompass (tā malas centimetri vienmēr ir 1 : 25 000, jo tajā pašā zīmējumā ir arī 1 km noteicējs), ja režģa solis pārsniedz 1000 m vai karte nav kalibrēta. Vērtēšanu brīdinājums nemaina.

## Atbildes labošana (ar karti un bez tās)

Būves solis `scripts/answer-edit.mjs`, tests `tests/write-answer-edit.cjs`. Zīmulis atver iepriekšējo vērtību. Ja kartītei ir atbilžu lauku limiti, vērtība redzama tikpat ilgi kā ar acs pogu un izmanto vienu atklāšanas reizi; pēc tam, vai ja atklāšanas reižu vairs nav, cipari ir punkti, bet tos var labot pa vienam. Koordinātē dzēstā cipara vietā ir `_`, pārējie paliek savās vietās. Labojumu saglabā, izejot no lauka vai ar Enter. Ja saglabā to pašu vērtību vai labošanu atceļ («Atcelt», Esc), atbilde paliek, un netiek skaitīts ne labojums, ne pārkāpums (lietotāja lēmums 23.12.2026). Tāpēc RouteCards vairs nav izvēles «Bloķēt lauku, ja labojot ievada to pašu vērtību»; `blockSameField` vecākās kartītēs un saitēs pieņem, bet tam nav nozīmes. Zīmuļa atvēršanu neieskaita arī «lauku atvēršanā pēc kārtas».

## Ko slēpt nevar

Digitālā kartē redzama punkta vieta ir zināma pārlūkam, un ar izstrādātāja rīkiem vai citu karti to var izmērīt precīzi. Gatavu koordinātu, leņķu, attālumu un kontrolzīmju uzdevumā nav. Vadītājs par to redz norādi pie izvēles.

## Pārbaude

```
node scripts/build-test-site.mjs /tmp/a
ROUTE_MAP=1 ROUTE_MAP_ENGINE=<engine.js> node scripts/build-test-site.mjs /tmp/b
node tests/write-map-none.cjs /tmp/a /tmp/b
node tests/write-map-panel.cjs /tmp/b
node tests/write-map-choice.cjs /tmp/b
node tests/write-map-simulation.cjs /tmp/b
node tests/write-start-boot.cjs /tmp/b
```

`tests/routemap-engine-stub.js` der kā dzinējs visiem trim; tad kartes bīdīšanu un instrumentus nepārbauda.

Izmēģinājums vienā failā, bez servera: `node scripts/build-routewrite-trial.cjs /tmp/b <izvade.html>`. Tajā ir privātais dzinējs, tāpēc failu neliek repozitorijā.
