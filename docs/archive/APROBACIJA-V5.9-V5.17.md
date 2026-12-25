> **Arhivēts 2026-12-25.** Vēsturisks dokuments, nevis pašreizējais norādījums. Aktuālie dokumenti: [saraksts](README.md).

# Aprobācijas saraksts

Lietotāja aprobācijās minētais un tā stāvoklis. ✅ — izstrādāts, testēts un publicēts; ⏳ — plānots (versija); ❓ — vajag informāciju vai lēmumu. «Nav pārbaudīts» — automātiski nevar pārbaudīt (iPhone/Safari, reāls Google konts).

## 2026-12-20

| # | Novērojums | Stāvoklis |
|---|---|---|
| 1 | Sinhronizācija un parole tiek prasītas visu laiku | ✅ V5.9.7 «Atcerēties mani šajā ierīcē» |
| 2 | Prezentācija neietilpst ekrānā, jāritina | ✅ V5.9.7 |
| 3 | RouteWrite: jauna kolonna nesākas no augšas | ✅ V5.9.8 (iPhone — nav pārbaudīts) |
| 4 | RouteWrite: atverot lauku, atveras tastatūra un lapa nobīdās | ✅ V5.9.8 (iPhone — nav pārbaudīts) |
| 5 | RouteCheck blokā vērtēšanas sistēma zem pogām, nesakārtots | ✅ V5.9.8 |
| 6 | «Tikai RouteMaster kopsavilkums (JSON)» nesakārtots | ✅ V5.9.8 |
| 7 | Attālināti: skaidra izvēle klātiene/attālināti | ✅ V5.10.0 (aktivitātes līmenī) |
| 8 | Klātienē viss kā līdz šim | ✅ V5.10.0 |
| 9 | Attālināti bez QR, īsā koda un skenēšanas | ✅ V5.10.0 |
| 10 | Attālināti: «lūgt labot iesniegumu» → ziņa Master, dalībnieks gaida atļauju | ✅ V5.11.3 pieprasījums aiziet Master automātiski; atļauja — vadītāja īsais kods, ko dalībnieks ieraksta |
| 11 | Attālināti: incidenti un atļaujas, vadītājs ieslēdz/izslēdz pirms izdošanas | ✅ V5.11.3 daļēji: incidenti un atļaujas strādā attālināti ar īso kodu; ieslēgšana/izslēgšana pirms izdošanas — ⏳ |
| 12 | Vadītāja ziņas šablons (sveiciens, saite, nosacījumi) | ✅ V5.10.0 |
| 13 | Laiks sākas no «Esmu gatavs»; var izvēlēties «vēlāk» | ✅ V5.11.3 «Esmu gatavs / Sākšu vēlāk», personīgais laiks |
| 14 | Kopsavilkums dalībniekam uzreiz pēc iesniegšanas, bez apstiprinājuma | ✅ V5.11.2 (Master vērtē un atsūta saiti) |
| 15 | Dalībnieka ziņas šablons vadītājam | ✅ V5.10.0 |
| 16 | Kanāls ziņām (tālrunis, e-pasts, e-klase, Mykoob, cits) | ✅ V5.10.0 |
| 17 | Attālināti saņemtie darbi atzīmēti pie dalībnieka | ✅ V5.10.0 |
| 18 | Rezultātu lapas saite attālinātajam darbam + ziņas šablons | ✅ V5.11.2 |
| 19 | Paziņojums Master par darba uzsākšanu (laiks, atlikušais laiks) | ✅ V5.11.3 paziņojums «Sāka darbu» (laiks, laiks līdz), saraksts aktivitātē |
| 20 | Master paziņojumi uz vadītāja e-pastu | ✅ V5.11.0 (strādās pēc Apps Script V3 izvietošanas) |
| 21 | Paziņojumi datorā (Windows/Chrome/lietotne) | ✅ V5.10.0 (reāli Windows — nav pārbaudīts) |
| 22 | Jaunas aktivitātes blokā smalks, grūti lasāms teksts un tukšums | ✅ V5.10.1 |
| 23 | Uzruna dalībniekam «Jūs» | ✅ V5.10.1 (RouteWrite; vadītāja rīki — vadītājam) |
| 24 | Izejot no lapas, saturs netiek aizsegts | ✅ V5.10.1 |
| 25 | Nederīga vērtība iekrāso lauku, bet nepasaka kāpēc | ✅ V5.10.1; paziņojums galvenes centrā V5.10.2 |
| 26 | Īsais kods neveidojas 2× pēc kārtas | ✅ V5.10.1 (apturētā darbā RouteCheck ignorēja pogu) |
| 27 | «Par rīku» un privātuma logs datorā mākslīgi šauri | ✅ V5.10.1 |
| 28 | Incidents, darbu nevar turpināt → obligāti ziņa Master; darbs jāiesniedz jebkurā gadījumā | ✅ V5.11.3 «Iesniegt darbu tādu, kāds tas ir» (incidents paliek darbā) |
| 29 | Drošība: sāktu darbu otrreiz sākt nevar | ✅ V5.11.3 vienā ierīcē sākt otrreiz nevar; cita pārlūka/ierīces sākums ar to pašu vārdu — atzīme «Atkārtots darba sākums» |
| 30 | Saite jāsaīsina līdz īsajam kodam pēc domēna un ceļa | ✅ V5.11.0 `…/routewrite/#c=KODS` (pēc V3 izvietošanas) |
| 31 | Datoru uztver par telefonu («atjaunots šajā telefonā») | ✅ V5.10.1 («šajā ierīcē») |
| 32 | RouteWrite nav īsā koda ievades, lai gan vadītājs to izsniedz | ✅ V5.10.1 |
| 33 | «Info» logs neaizveras ar klikšķi ārpus tā | ✅ V5.10.1 |
| 34 | Attālinātā pamācībā nepareizs «Pārskati un iesniedz» | ✅ V5.10.1 |
| 35 | Master nesaņem ziņojumu par darba iesniegšanu | ✅ V5.10.1 (darbs ar citu vadītāju tika pazaudēts — tagad gaida lēmumu) |
| 36 | Meklētāja dizains; neatrod «Dati un kopija» | ✅ V5.10.1 |
| 37 | Kļūdas paziņojums aizsedz logo | ✅ V5.10.2 (galvenes centrā) |
| 38 | Vadītājs nevar nosūtīt kopsavilkumu, saite gara | ✅ V5.11.2 |
| 39 | Attālinātā RouteWrite privātuma politika runā par QR | ✅ V5.10.2 (+ servera sadaļa visiem) |
| 40 | Apstiprinājuma logs nav vienots ar dizainu un nav centrā | ✅ V5.10.2 |
| 41 | Vai ir dzinējs, kas pārbauda kvīts numuru no dalībnieka ziņas? | ✅ V5.11.0 (Master «Iesniegumi» un meklētājs) |
| 42 | Saites derīguma termiņu norāda vadītājs, tas ir ziņā | ✅ V5.11.0 |
| 43 | Atverot īso saiti — boot logo, nevis tukša lapa, kamēr serveris atbild | ✅ V5.11.1 |
| 44 | Master rezultātiem poga «Atvērt» (nevis klikšķis uz vārda) | ✅ V5.11.1 |
| 45 | Aktivitātes iestatījumi zem «Dot grupai kartīti» tiek palaisti garām | ✅ V5.11.1 (iestatījumi pirms grupām) |
| 46 | RouteWrite sākuma lauks nepieņem īso saiti `…#c=KODS` | ✅ V5.11.1 |
| 47 | «Izpildes veids» skaidrojumi lietotājam nesaprotami (QR, serveris) | ✅ V5.11.1 «Izpildes veids»; V5.11.2 grupu teksti, QR saturs, servera pulkstenis, servera versijas → tikai izstrādātāja režīmā |
| 48 | Vadītāja e-pasts noklusējumā no Google, maināms iestatījumos | ✅ V5.11.2 |
| 49 | Pieslēdzot e-pastu — RouteMaster ziņa ar verifikācijas kodu, kods jāieraksta Master | ✅ V5.11.2 (strādās pēc Apps Script V4 izvietošanas; līdz tam adrese saglabājas bez koda) |
| 50 | Attālinātai grupai RouteCards joprojām rāda QR; jābūt tikai ziņas šablonam | ✅ V5.11.2 «Rādīt ziņu / Paslēpt ziņu», bez prezentācijas, «Attālināti» atzīme |
| 51 | RouteCards grupās «0 darbi», lai gan darbi saņemti | ✅ V5.11.2 |
| 52 | Kopsavilkums dalībniekam attālināti — īsā saite ar kvīts kodu | ✅ V5.11.2 RouteCheck «Rezultāts dalībniekam attālināti» (ziņa ar īso saiti un kvīti; darbs ierīcē 30 dienas) |
| 53 | Rezultātos nav redzams «attālināti» un nav filtra | ✅ V5.11.2 atzīme arī pēc aktivitātes veida + filtrs «Izpilde» |
| 54 | Incidentu sadaļa: skaidri skaits pie katra, rādīt tikai tos ar incidentiem | ✅ V5.11.2 |
| 55 | Meklētājs nemeklē darba (kvīts) kodus | ✅ V5.11.2 (globālais meklētājs un rezultātu meklēšana) |
| 56 | Laiks nav kartītes īpašība — katrai grupai atsevišķi kā vecajā RouteCheck | ✅ V5.11.2 kartītei laika nav; laiku norāda, pievienojot grupu |
| 57 | Simulācija: «Simulācijas QR telefonam» un «Atvērt simulāciju» neskaidri | ✅ V5.11.2 «Izmēģināt telefonā» un «Atvērt šajā ierīcē» |
| 58 | Simulatorā jāatšķir klātienes un attālinātā grupa | ✅ V5.11.2 simulators rāda, kuru veidu simulē; attālinātai grupai simulācija bez QR |
| 59 | Pārskatā «2 kartītes», «Visos uzdevumos» viena | ✅ V5.11.2 (pārkārtojums vairs netiek skaitīts kā kartīte) |
| 60 | E-pasta verifikācija pārbaudīta ar īsto serveri | ✅ (lietotājs) |
| 61 | «Izmantot šo kartīti» ved uz RouteCards, uzdevums neaktivizējas, nav «Sākt» un laika iestatīšanas | ✅ V5.11.3 izvēle tikai saglabā; «Atvērt uzdevuma lapu»; grupai «Mainīt laiku» pirms «Sākt»; beigtai grupai «Sākt vēlreiz» |
| 62 | Lapa «Uzdevuma QR» neatbilst abām vidēm | ✅ V5.11.3 «Uzdevumu sākšana» |
| 63 | RouteWrite: «Šis QR neatver izglītojamā uzdevumu vai rezultātu» — uzdevumu nevar sākt | ✅ V5.11.3 cēlonis: ziņu sistēmas sabojāta/kodēta saite; jaunā forma `…/routewrite/?c=KODS`, vecā `#c=` un kodētā forma arī der; saprotams paziņojums |
| 64 | Attālinātajā vidē vairākās vietās QR / klātienes teksti | ✅ V5.11.3 (sākšanas paziņojumi, «Atvērt uzdevuma lapu», solis «Sākts», pieprasījuma un incidenta skati, noteikumi, simulācija) |
| 65 | «Simulācijas QR telefonam» → «Simulācija fiziskā ierīcē» ar izvēli QR telefonā / šajā ierīcē; brīdinājums telefonā | ✅ V5.11.3 |
| 66 | Simulācijas scenāriju teksti atsevišķi attālināti un klātienē | ✅ V5.11.3 |
| 67 | E-pasta koda formas dizains nesakārtots | ✅ V5.11.3 |
| 68 | Horizontāla ritjosla RouteCards grupu lapā (~1040 px, klasiskas ritjoslas) | ✅ V5.11.4 «Pievienot grupu» rinda |
| 69 | Pārskatā «Pēdējie darbi» nevar uzspiest un atvērt | ✅ V5.11.6 visa rinda atver darbu (arī rezultātu tabulā, dalībniekos un sarakstos) |
| 70 | «Nodarbības gaita» 3. solis tikai par QR | ✅ V5.11.6 «Sāc uzdevumu» un «Saņem darbus» atbilstoši klātienei / attālinātai izpildei |
| 71 | Izglītojamā kopsavilkumā nav redzams, vai darbs pildīts attālināti vai klātienē | ✅ V5.11.6 «Izpildīts attālināti / klātienē» kopsavilkumā un vadītāja priekšskatījumā |
| 72 | Nodarbības nevar dzēst, atzīmēt vai filtrēt | ✅ V5.11.6 atzīmēšana, «Atzīmēt visas», filtrs (publicētās/beigtās/melnraksti/apturētās), dzēšana ar slīdni un kodu (pārskats, aktivitātes grupa, «Uzdevumi»); kartīte bibliotēkā paliek |
| 73 | Incidentos nevar atzīmēt vairākus; dzēšana bez slīdņa un koda | ✅ V5.11.6 RouteCards pārkāpumos un atļaujās atzīmēšana un dzēšana tikai ar slīdni un kodu |
| 74 | Rindas rāda klikšķināmu kursoru, bet neatver | ✅ V5.11.6 (sk. #69) |
| 75 | Attālinātais dalībnieks kopsavilkumu saņem tikai no vadītāja | ✅ V5.11.6 serveris V5 pārbauda pēc iesniegšanas un uzreiz atdod kopsavilkumu (bez pareizajām atbildēm); dalībnieka ID pie vārda; vadītāja ziņa paliek rezerve. **Jāizvieto Apps Script V5** |
| 76 | Uzdevuma laiks paslēpts zem pogas; «Sākt» kā galvenā poga | ✅ V5.11.6 laiks redzams grupas rindā; «Sākt» tikai pēc «Apstiprināt laiku» |
| 77 | Serveris V5 izvietots un darbojas | ✅ (lietotājs) |
| 78 | Kopsavilkumā nesakārtots līmeņa (NA) žetons | ✅ V5.11.7 mazs, līdzināts žetons ar nosaukumu (apgūts / daļēji apgūts / neapgūts) |
| 79 | Dalībnieku sarakstos žetons «Klātienē» / «Attālināti» visiem | ✅ V5.11.7 RouteCheck rezultātu sarakstā (ar ID), Master dalībniekos un rezultātos |
| 80 | Atbilžu minēšanas risks ar viltotiem darbiem | ✅ V5.11.7 serveris V6: ierobežojums iesūtnei un ID; Master paziņojums par aizdomīgiem ierakstiem. **Jāizvieto V6** |
| 81 | Attālinātai aktivitātei incidentu un labošanas pieprasījumu ieslēgšana/izslēgšana | ✅ V5.11.7 aktivitātes iestatījumos (attiecas uz kartītēm, ko sāk pēc saglabāšanas) |
| 82 | Vadītāja rīku privātuma politikā nav servera apraksta | ✅ V5.11.7 Master, RouteCards un RouteCheck privātuma politikā sadaļa «Serveris» |
| 83 | Simulācijā dalībnieka teksti «tu» formā | ✅ V5.11.7 simulācijā tie paši «Jūs» teksti kā RouteWrite |
| 84 | Planšetē kājene liela un aizņem daudz vietas | ✅ V5.11.8 planšetē (platums ≥ 901 px) tāda pati vienas rindas kājene kā datorā (37 px) |
| 85 | Neatkarīga drošības pārbaude: vērtēšana nav sasaistīta ar iesniegumu, atbildes minamas | ✅ V5.12.0 serveris V7 (sesijas, atomāra iesniegšana un vērtēšana, vietas/individuālās saites, detalizētais pēc grupas beigām, Master salīdzināšana, servera incidenti). **Jāizvieto V7** |
| 86 | Godīgas izpildes un labošanas atļauju izkārtojums nesakārtots | ✅ V5.12.0 atsevišķa sadaļa «Drošība un kopsavilkums dalībniekam» |
| 87 | Attālinātās grupas laika blokā pogas nav līdzinātas; «Laiks vēl nav sākts» attālinātai grupai | ✅ V5.12.0 «Sākt/Dzēst» rindas pogu kolonnā; banera attālinātai grupai nav |
| 88 | Ziņā vispirms garā saite, tad īsā | ✅ V5.12.0 ielādes josla, līdz īsā saite gatava |
| 89 | Pildot laukus un parādoties jaunam blokam, lapa aizlec uz augšu | ❓ Neizdevās atkārtot (RouteWrite kartīte un posmi telefonā, RouteCards redaktors) — vajag precizēt, kurā lapā |

## 2026-12-21 — V5.12.7 (īpašnieka audits: iesniegumi un paziņojumi)

| Novērojums | Stāvoklis |
|---|---|
| Paziņojums atver visu «Iesniegumi», nevis konkrēto ierakstu; nav izcēluma | ✅ V5.12.7 — atver konkrēto objektu visos paziņojumu veidos un to izceļ (jāpārbauda aprobācijā) |
| Garš, nepārskatāms iesniegumu saraksts; tikai 20 darbi | ✅ V5.12.7 — 4 sadaļas, visi darbi pa aktivitātēm, meklēšana un filtri |
| «Pārbaudīt vēlreiz» nedod saprotamu rezultātu | ✅ V5.12.7 — progress, iemesls un vēsture ierakstā |
| Paziņojumi aizved uz tukšu rezultātu lapu | ✅ V5.12.7 — paskaidrojums un «Atpakaļ uz paziņojumiem» |
| Kļūdainiem iesniegumiem trūkst informācijas | ✅ V5.12.7 — detalizēts ieraksts; trūkstošais atzīmēts «nav pieejams» |
| Dublējoši paziņojumi | ✅ V5.12.7 — viens paziņojums un viens ieraksts katram iesniegumam |
| Paziņojumu vēsture nav rezerves kopijā | ✅ V5.12.7 — iekļauta |
| Ieraksts ar servera vērtējumu nosaukts par aizdomīgu, lai gan uzdevums nav ierīcē | ✅ V5.12.7 — «Saņemšanas kļūda» ar iemeslu; nav pierādīts viltojums |
| Īpašnieka rezerves kopijas atjaunošana izolētā vidē | ✅ Atjaunojas V5.12.7: 12 darbi, «Iesniegumi» bez kļūdām |
| AUDITS 21–23: īsais kopsavilkums «12 kļūdas», detalizētais «11 kļūdas + 1 neprecīzi» | ✅ V5.12.10 — visur 5 grupas (attēlojums; vērtēšana nemainīta) |
| «Privātais režīms nav atļauts» parastā Chrome | ✅ V5.12.10 — tas nebija noteikšana; tagad vispārīgs nosacījums |
| Atlase paliek pēc filtra maiņas | ✅ V5.12.10 — notīrās |
| Rezultāta nodošana bez kameras | ✅ V5.12.10 — rezultāta īsais kods (prezentācija, pārbaude, Master; RouteWrite «Ievadīt rezultāta kodu») |
| Dalībnieku sarakstā žetoni katrs savā rindā | ✅ V5.12.10 — vienā aplaužamā rindā |
| Atverot uzdevumu, prasa «Atver šai kartītei piesaistīto aktivitātes grupu» | ✅ V5.12.11 — atveras ar savu grupu |
| Mākoņa poga uzreiz met uz iestatījumiem | ✅ V5.12.11 — panelis pie pogas |
| Moduļu pārskatā līmeņi salūzt | ✅ V5.12.11 — vienā rindā |
| «audita tests13» pazudis | ❓ Īpašnieks neatceras dzēšanu; pēdu nav |

## Agrāk / atvērts

| # | Novērojums | Stāvoklis |
|---|---|---|
| A | RouteCards nobīde pa labi datorā | ✅? V5.11.4 iespējamais cēlonis atrasts (rinda «Pievienot grupu» ar klasiskām ritjoslām) — lūdzu pārbaudīt |
| B | Safari/iOS automātiska pārbaude, reāls Google konts + Drive starp ierīcēm | Nav pārbaudīts (tikai aprobācijā) |

## Nākamo darbu saraksts

1. **Izvietot Apps Script V7** (docs/APPS-SCRIPT.md, sadaļa V7; jāpalaiž install).
2. Precizēt #89 (kurā lapā lapa aizlec uz augšu).
3. **Jūsu aprobācija V5.12.0**: kopīgā saite ar vietām un individuālās saites, kopsavilkums uzreiz, detalizētais pēc «Beigt nodarbību», «Anulēt sesiju», labošanas atļauja, incidenti Master.
4. V6.0 «moduļa līgums» — pēc lietotāja lēmuma.


## Audita noslēgums (V5.13.3, 2026-12-22)
V5.13.0 audita konstatējumi novērsti (V5.13.1–V5.13.3). Pilnā automātiskā regresija GitHub sekmīga; Apps Script V10 izvietots. Atvērti tikai praktiskie novērojumi: reāli tālruņi, reāls Google konts, pilna V10 grupa īstā serverī.

## 2026-12-23 — pilna ceļa izmēģinājums (kartītes)

| # | Novērojums | Stāvoklis |
|---|---|---|
| 4 | «dots» kolonna bez vērtībām pazūd vai nav aizpildāma | ⏳ izlabots zarā, gaida apvienošanu un publicēšanu |
| 5 | RouteCards kā universāls kartīšu redaktors | ⏳ izstrādāts zarā; attālināti ar pievienotām kolonnām vajag Apps Script V11 |
| 10 | Statusu maiņa un «nevērtē» pārklāšanās | ⏳ izlabots zarā |

## 2026-12-23 — tiešsaistes testa vides izmēģinājums, 32 punkti (kartītes)

| # | Novērojums | Stāvoklis |
|---|---|---|
| 5 | Uzdevumu var sākt, nepārskatot vērtēšanu | ⏳ izstrādāts zarā: soļi un apstiprināšana |
| 6 | Pogas kartītes lapas augšā un apakšā | ⏳ izstrādāts zarā |
| 7 | Pogas lapā «Vērtēšana un laiks» | ⏳ izstrādāts zarā |
| 8 | Kartes veids un izpildes veids ir neatkarīgi | ⏳ izstrādāts zarā (RouteCards puse) |

## 2026-12-25 · Aprobācija 27A un 27B (V5.17.0, testa vidē)

A1–A8 bija pārbaudes posmi, nevis labojumi. ⏳ — izlabots un automātiski pārbaudīts, gaida īpašnieka pārbaudi.

| Punkts | Novērojums | Stāvoklis |
|---|---|---|
| A9 | Publicēta attālināta nodarbība atvērās klātienes skatā | ⏳ V5.16.1 |
| A10 | Zils fokusa rāmis ap kartes instrumentiem | ⏳ V5.17.0 |
| A11 | Pāreja pēc «Esmu gatavs — sākt» | ⏳ V5.17.0 |
| A12 | Kompasa griešanas bloķēšana | ⏳ V5.17.0 |
| A13 | Kompasa mēroga paziņojums uz 7 sekundēm | ⏳ V5.17.0 |
| A14, A15, B01 | Neaizpildītie lauki atsevišķi no kļūdām, pelēki | ⏳ V5.17.0 |
| A16 | Gala vērtējuma stāvoklis dalībniekam | ⏳ V5.17.0; pilnībā pēc Apps Script V12 izvietošanas |
| B02, B03 | Skaitītāji, metodiskie teksti | Svītrots, nav mainīts |
