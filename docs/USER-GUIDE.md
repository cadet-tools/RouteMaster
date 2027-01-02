# Lietotāja ceļvedis

Stāvoklis 2026-12-27: **testa vidē no 5.19.483, pēc aprobācijas papildināts, gaida atkārtotu pārbaudi.** Publiskajā 5.18.0 vēl ir vecās instrukcijas. Testa versijā tās ir izņemtas: ceļvedis ir vienīgā vadītāja pamācība.

Statusi ir skaidroti [plānā](ROUTE-ROADMAP.md). Šeit papildus: **Testa vidē** nozīmē, ka funkcija ir testa versijā un gaida īpašnieka aprobāciju, bet publiskajā 5.18.0 tās nav.

## 1. Kas notika ar vecajām instrukcijām

| Vecā | Tagad |
|---|---|
| RouteMaster «Instrukcija» (`#help`) un «Kā tas darbojas» lapā «Par rīku» | Izņemtas. `#help` ved uz `#guide`; «Par rīku» ir poga «Atvērt ceļvedi» |
| RouteCards un RouteCheck «Instrukcija» (`helpPage()`) | Būvē aizstāta ar pāreju uz ceļvedi; izvēlnē «Ceļvedis». `baseline` nav mainīts |
| Derīgais no vecajām | Pārņemts scenārijos: kvītes 10 minūtes, labošanas 3 minūtes, incidenta QR, īsais kods, darbs bez interneta, Drive parole, kopijas parole, ekrānuzņēmumi |
| Novecojušais | Izmests: atsevišķā RouteCheck uzdevumu veidošana un sinhronizācija |
| RouteWrite pamācība dalībniekam | Paliek, kā ir; dalībnieks ceļvedi neredz |

## 2. Kā tas strādā lietotājam

1. **Kur atver.** Izvēlnē «Vispārīgi» → «Ceļvedis» (telefonā zem «Vairāk»), poga «Ceļvedis» galvenē visos rīkos (telefonā «?», RouteMap Studio kartes skatā «?» kartes joslā), globālais meklētājs, «Par rīku».
2. **Pārskatā vienmēr.** Lauks «Ko gribi izdarīt?» ir Pārskata augšā pastāvīgi. Pirmajā reizē tā vietā ir «Sāc ar ceļvedi» un viens ieraksts zvaniņā; pēc «Vēlāk» vai atvēršanas paliek lauks.
3. **«Ko gribi izdarīt?»** Lietotājs apraksta saviem vārdiem, un rīks saliek ieteikto ceļu no viena vai vairākiem scenārijiem darba secībā. Pie katra raksta, kāpēc tas ieteikts. Ja vispirms vajag karti, kartīti vai saņemtu darbu un tā nav, to pieliek priekšā. Ja lūdz to, kā rīkā vēl nav (piemēram, distance ar GPS), to pasaka un piedāvā tuvāko, ko var izdarīt tagad. Ja nekas neder, to pasaka.
4. **Bloki.** Sākums, Sagatavošana, Karte, Pārbaude pirms nodarbības, Nodarbība, Rezultāti, Ierīces un dati, Ja kaut kas nestrādā. Katram scenārijam ir rezultāts, soļi un piezīmes; izietais ir atzīmēts.
5. **«Vadi mani».** Uz īstās lapas izceļ īsto pogu vai lauku, pasaka, ko darīt un ko tas dod. Pogu nospiež pats lietotājs, un ceļvedis pāriet tālāk arī uz citu rīku. «Atpakaļ» ir katrā solī un katrā ceļveža lapā. «Paslēpt» kartīti saritina mazā pogā visos rīkos, «Atvērt» turpina no tā paša soļa. Ceļvedis pats neko nenospiež un neaizpilda. Var iet atpakaļ, izlaist, aizvērt; soli, kas jau izdarīts, var pāriet.
6. **Mazais logs** (poga «?») jebkurā rīkā: tas pats lauks un scenāriji šai lapai.
7. **Dokuments.** «Atvērt kā dokumentu» → «Drukāt vai saglabāt PDF»: viss saturs ar versiju un datumu.

## 3. Uzbūve

| Daļa | Vieta |
|---|---|
| Saturs: bloki, scenāriji, soļi, plānotie moduļi; LV un EN blakus | `apps/guide/content.js` |
| Lapa, lauks un izvērtēšana, vadīšana, paziņojums, poga galvenē | `apps/guide/guide.js` |
| Izskats, druka | `apps/guide/guide.css` |
| Pievienošana rīkiem | `addGuide()` failā `scripts/build-test-site.mjs`; RouteWrite to nesaņem |

**Solis** ir `[vieta, mērķis, darbība, ko darīt, ko tas dod]`. Vieta: `m:` RouteMaster, `c:` RouteCards, `k:` RouteCheck, `r:` RouteMap Studio, `g:` RouteGo. Mērķis ir CSS vai pogas uzraksts. `done` nozīmē, ka pogas var nebūt, jo solis jau izdarīts. RouteMap Studio un RouteGo scenārijus rāda tikai būvē, kurā tie ir.

**Izvērtēšana** notiek pārlūkā; tekstu nekur nesūta un nesaglabā. Vārdus salīdzina bez garumzīmēm un galotnēm un pieļauj vienu pārrakstīšanās kļūdu. Retāks vārds sver vairāk. Izvēlas scenāriju, kas izskaidro visvairāk, tad pārējiem vārdiem meklē nākamo, līdz pieciem. Tas nav mākslīgais intelekts: neparastu teikumu var nesaprast, un tad palīdz bloki. Labo, papildinot scenārija `words` un `wordsEn`.

**Stāvoklis.** Aktīvais ceļš ir tikai šajā cilnē (`sessionStorage`). `route-suite:v1:guide` glabā, vai paziņojums redzēts un kuri scenāriji izieti; tas paliek šajā ierīcē, rezerves kopijā un sinhronizācijā neiet. «Notīrīt visus datus» to izdzēš.

**Pārbaude** `tests/guide.cjs` iziet scenārijus kā lietotājs: ar peli nospiež vietu, kur ir izcēlums. Ja poga pārdēvēta, pazudusi vai aizsegta, tests krīt. Tas pārbauda arī ieteikumus vairākiem teikumiem, abas valodas, dokumentu, paziņojumu, telefonu un to, ka RouteWrite ceļveža nav. Pa daļām: `GUIDE_ONLY=map-own,phone`.

## 4. Nodaļas un funkciju stāvoklis

Šis ir arī kopējais saraksts, kas rīkā ir un kas vēl nav. Funkcijām 1–21 ceļvedī ir scenārijs vai solis; interaktīvās kartes izvēlei dalībniekam (16) ir tikai solis «No kartes uz kartīti», bet savas kartes zemkarte un kartes nomaiņa (6) ir scenārija «Sava karte» piezīmēs.

### Realizēts

| Nr. | Ko lietotājs iemācās izveidot | Rīks | Funkcijas stāvoklis |
|---|---|---|---|
| 1 | Sākums: darba vide, profils, valoda, izskats, meklētājs, paziņojumi | RouteMaster | Publicēts |
| 2 | Pirmais uzdevums no sākuma līdz rezultātam | visi | Publicēts |
| 3 | Aktivitāte, grupas un dalībnieki; klātienē vai attālināti | RouteMaster | Publicēts |
| 4 | Karte no tiešsaistes: punkti, maršruti, noformējums, režģis | RouteMap Studio | Publicēts; darbs bez punktiem: testa vidē |
| 5 | Sava karte no attēla vai PDF: ielikšana, kalibrēšana, precizitāte, tikai mērogs | RouteMap Studio | Koordinātu ievade publicēta; pārējais testa vidē |
| 6 | Tiešsaistes karte zem savas, lieko režģi nogriezt, karti nomainīt | RouteMap Studio | Testa vidē |
| 7 | Mācību režģis: simulēts vai kartē iedrukāts | RouteMap Studio, RouteCards, RouteWrite | Testa vidē |
| 8 | Maršruta laika plāns, zonas, GPX un Excel; punkti no citas kartes vai faila | RouteMap Studio | Testa vidē |
| 9 | Drukāta karte precīzā mērogā | RouteMap Studio | Publicēts; kartes kustināšana lapā, druka bez punktiem, jebkurš mērogs un noteicējs: testa vidē |
| 9a | Apzīmējumi: LĢIA, IOF un NATO zīmes, bultas, laukumi, teksts, slāņi, leģenda, kontrolpunktu apraksti | RouteMap Studio | Testa vidē |
| 10 | Printera pārbaude ar testa lapām | RouteMap Studio | Testa vidē |
| 11 | Kartes versija un nodošana kartītei | RouteMap Studio, RouteCards | Publicēts |
| 12 | Maršruta kartīte: posmi, kolonnas, pareizās atbildes | RouteCards | Publicēts |
| 13 | Vērtēšana, pielaides, laiks, ierobežojumi, atļautie instrumenti | RouteCards | Publicēts |
| 14 | Uzdevuma izmēģināšana kā dalībniekam | Simulācijas | Publicēts |
| 15 | Uzdevuma izsniegšana: QR, saite, īsais kods, ziņa grupai | RouteCards | Publicēts |
| 16 | Interaktīvā karte un instrumenti dalībniekam: ko atļaut un ko dalībnieks redz | RouteCards, RouteWrite | Publicēts |
| 16a | Koordinātu noteicēja mērogs dalībniekam: nosaka vadītājs vai izvēlas dalībnieks; visu instrumentu izskats, kompasam arī skalas veids, grādi vai milēmas un ciparu solis | RouteCards, RouteWrite | Testa vidē |
| 17 | Darbu saņemšana ar kameru un attālināti | RouteMaster | Publicēts |
| 18 | Incidenti, atļaujas un pārkārtojumi | RouteCards, RouteMaster | Publicēts |
| 19 | Rezultāti, gala vērtējums, prezentācija, CSV, kopsavilkums dalībniekam | RouteMaster, RouteCheck | Publicēts |
| 20 | Divas ierīces, Google Drive, rezerves kopija, datu dzēšana | RouteMaster | Publicēts |
| 20a | Pieteikšanās ar Google kontu (bez konta tikai demonstrācija) un licence: konts, statuss, termiņš, pārbaude, izmēģinājums un aktivizācijas kods (Iestatījumi → «Konts un licence»); katram kontam savi dati arī tajā pašā pārlūkā; bez interneta 5 dienas; licencei un Google Drive ir viens Google konts; demonstrācija bez konta (pieteikšanās lapā) | RouteMaster | Tikai kopīgajā testa vidē; ceļvedī pievieno, kad licences ievieš publiski |
| 20b | Statusa simbols pie logo: beta testētājs (kolba), izmēģinājums (smilšu pulkstenis), īpašnieks (kronis), demonstrācija (acs), licence apturēta, beigusies vai vēl nav sākusies (slēdzene), jāpārbauda (brīdinājums). Uzejot ar peli vai pieskaroties, redzams nosaukums, skaidrojums un termiņš. Ar parastu licenci simbola nav | RouteMaster, RouteCards, RouteCheck, RouteMap, RouteGo, RouteLab vadītājam | Tikai kopīgajā testa vidē |
| 21 | Ja kaut kas nestrādā: kamera, internets, kods, karte | visi | Publicēts |
| 22 | Mērījumi ar kompasu, koordinātu noteicēju, lineālu un kalkulatoriem ārpus uzdevuma; kartes mēroga, noteicēja un instrumentu izskata izvēle | RouteTools | Izstrādāts, gaida aprobāciju |
| 23 | Stunda uz tāfeles vai projektora ar karti, teoriju un demonstrāciju | RouteDemo | Izstrādāts, gaida aprobāciju |
| 24 | Topogrāfijas treniņš: uzdot (arī ar Studio karti), saņemt, salīdzināt, pāriet uz formālo pārbaudi; piekļuves koda paraugs | RouteLab | Izstrādāts, gaida aprobāciju |
| 25 | Distance dabā: KP zīmes, starta kods, izvietošana, atzīmes ar QR vai GPS (ar roku vai automātiski) bez interneta, rezultāta sūtīšana, kas atkārtojas pati, karte ar failu vai saiti, atļautie instrumenti un mērogs, neitrālais laiks un termiņi, rogainings, rezultātu salīdzināšana, CSV; ko darīt, ja krātuve ir pilna | RouteMap Studio, RouteGo, RouteMaster | Tikai RouteGo zarā, gaida aprobāciju ([ROUTEGO-STATUS.md](ROUTEGO-STATUS.md)) |
| 26 | Distance RoutePlay: karte ar saiti, automātiskais kompass, kalkulatori un praktiskie uzdevumi | RouteGo, RoutePlay | Tikai RoutePlay zarā, gaida aprobāciju ([ROUTEPLAY-STATUS.md](ROUTEPLAY-STATUS.md)). Vadītājam soļi ir scenārijā «Orientēšanās distance no kartes»; dalībniekam norādes ir pašā lapā. Ja telefonā beidzas vieta, atbrīvo to un spied «Saglabāt vēlreiz». Ja GPS bija liegts, atļauj to pārlūkā un spied pogu GPS paziņojumā. Rezultātu, ko neizdevās nosūtīt, lapa sūta pati, kamēr tā ir vaļā; der arī rezultāta kods |

24 ir nodaļā «Teorija un tāfele» (3 scenāriji latviski un angliski) un redzams tikai būvē ar `ROUTE_LAB=1`. Dalībniekam vadītāja ceļvedi nerāda: RouteLab galvenē ir sava poga «Ceļvedis» ar pieciem soļiem. / Scenario 24 (assign, receive and compare training, go to the formal check, access code prototype) is in “Theory and board”; participants have their own five-step guide in the RouteLab header.

22 un 23 ir nodaļā «Teorija un tāfele» (9 scenāriji latviski un angliski: kompass un bloķēšana, koordinātas, kalkulatori, tāfeles iekārtošana, karte tāfelē, instrumenti un maršruts, mācību tēma un atgriešanās, ģenerēts uzdevums). Tos rāda tikai būvē, kurā šie moduļi ir (`built` failā `content.js` ieraksta būve); citur «RouteDemo» paliek pie plānotā. Soļi iet arī uz pogām tāfeles rāmī (`board>`).

Abus moduļus var instalēt kā lietotni no pārlūka izvēlnes («Instalēt lietotni», telefonā «Pievienot sākuma ekrānam»); pēc pirmās atvēršanas tie strādā bez interneta, RouteDemo kopā ar visām mācību tēmām. Tāfelē karti bīda ar vienu pirkstu un tuvina ar diviem. / Both modules can be installed as an app from the browser menu (“Install app”, on a phone “Add to Home screen”); after the first visit they work offline, RouteDemo together with all learning topics. On the board, move the map with one finger and zoom with two.

### Vēl plānots

Nodaļu raksta kopā ar moduli. Modulis nav gatavs, kamēr nodaļas nav.

| Nr. | Ko lietotājs varēs izveidot | Modulis | Posms [plānā](ROUTE-ROADMAP.md#5-izstrādes-secība) |
|---|---|---|---|
| 24 | Individuāls treniņš ar ģenerētiem uzdevumiem un skaidrojumu | RouteLab | 2B |
| 26 | Jautājums vai uzdevums pie kontrolpunkta vai treniņā | RouteAction | 3 |
| 27 | Salikta nodarbība no vairākiem moduļiem | RouteMaster | 4 |
| – | Apmācību programmas, organizācijas, lomas | RouteMaster | Vēlāk, bez termiņa |

Mazākas idejas, kam vēl vajag lēmumu: ceļu maršrutēšana un augstuma profils (L12), atbildes MGRS sistēmā, PDF karte dalībniekam digitāli ([APROBACIJA.md](APROBACIJA.md)).

## 5. Kas vēl nav

| Darbs | Kad |
|---|---|
| Īpašnieka aprobācija | Notiek ar 5.19.483 |
| Paziņojums par jaunumiem pēc atjaunināšanas | Kad būs pirmā nākamā versija ar ceļvedi |
| Izieto scenāriju sinhronizācija starp ierīcēm | Ja vajadzēs |
| 24. un 27. funkcija | Kopā ar moduli; modulis bez scenārija netiek pieņemts |

## 6. Kā uzturēt

Ar katru funkciju, kas maina to, ko lietotājs redz, tajā pašā zarā:

1. `apps/guide/content.js` pievieno vai labo scenāriju abās valodās ar vārdiem, kā lietotājs to prasītu. Kad modulis gatavs, izņem to no `planned`.
2. Scenāriju pievieno `tests/guide.cjs` un palaiž testu; jaunam lūguma veidam pievieno teikumu `PHRASES`.
3. Atjauno 4. sadaļu.

Citu instrukcijas lapu neveido.

## 7. Lēmumi īpašniekam

| Nr. | Jautājums | Stāvoklis |
|---|---|---|
| L15 | Vai lietotājam ceļvedī rādīt plānotos moduļus | Īstenots ieteikums: nerāda, bet pasaka, ja lietotājs par to prasa. Gaida apstiprinājumu |
| L16 | Dokumenta veids | Īstenots ieteikums: PDF no rīka. Gaida apstiprinājumu |
| L17 | Vai kodu sākt aprobācijas laikā | Jā, atsevišķā zarā (īpašnieks, 2026-12-26) |
| L18 | Vai dalībniekam vajag savu īso ceļvedi | Pagaidām nē; ir pamācība pirms darba |
