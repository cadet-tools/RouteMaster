# RouteMaster darbu žurnāls

## 2027-01-02 · Terrain & Planning priekšizpēte (atsevišķs zars, tikai dokumenti un prototips)

- **Paveikts:** Latvijas reljefa, ēku, kadastra, ūdeņu un meliorācijas avotu salīdzinājums ([TERRAIN-PLANNING](TERRAIN-PLANNING.md)); prototips ar Gaiziņkalna un Siguldas datiem uz dzinēja 0.43.0 koordinātām; mācību tēmas un 8 uzdevumu ģeneratoru melnraksts ([TERRAIN-LEARNING](TERRAIN-LEARNING.md)).
- **Atrasts:** Studio augstuma grafiks lieto 90 m virsmas modeli ar mežu, bez maksas tikai nekomerciāli; LĢIA 20 m modelis un LVM horizontāles ir nobīdītas pret lāzerskenēšanu; VZD kadastrs jau ir LKS-2020.
- **Testi:** `prototypes/terrain/test.mjs`, `exercises.test.cjs`. Moduļu testi nav palaisti: to kods nav mainīts.
- **Atvērts:** LVM un meliorācijas serveri nav pārbaudīti; trīs īpašnieka lēmumi TERRAIN-PLANNING 8. sadaļā. Īpašnieks 2027-01-02: priekšdarbi paliek PR 102, funkcionalitāti vēl neievieš.
## 2027-01-02 · Labots: «Izrakstīties» administratora panelī (tikai testa vide)

- **Atrada īpašnieks:** «Izrakstīties» rādīja `google is not defined`, un sesija palika spēkā gan serverī, gan Cloudflare.
- **Iemesls:** izrakstīšanās prasīja Google skriptu, kuru aiz Access panelis vairs neielādē. Tests izrakstījās tikai lapā, kur skripts bija ielādēts.
- **Labots:** izrakstīšanās no Google skripta vairs nav atkarīga. Lapa, ko pārlūks atjauno no atmiņas ar «Atpakaļ», pirms rādīšanas no jauna jautā serverim.
- **Tests:** izrakstīšanās bez Google skripta, «Atpakaļ», vecais sīkfails un jauna pieslēgšanās; ar veco kodu tests krīt. Access testā ir imitēts; īsto pārbauda īpašnieks (LICENCE-APPROBATION B4 un B5).

## 2027-01-02 · Administratora panelis aiz Cloudflare Access ar autentifikatoru (tikai testa vide)

- **Īpašnieks** izveidoja Access lietotni, politiku `CADET ADMIN MFA` un reģistrēja autentifikatoru. Jauna lietotne vai politika nav veidota; AUD no īpašnieka sakrīt ar to, ko Cloudflare pats paraksta pieteikšanās adresē.
- **Serveris** pats pārbauda Access parakstu, izdevēju, AUD, tipu un termiņu katrā pieprasījumā, arī failiem. `ctx.access` nelieto: Cloudflare to caur Service Binding nenodod.
- **Dubultā pieslēgšanās novērsta:** pēc Access Google vairs neprasa (tikai pirmajā reizē, lai piesaistītu kontu). Access un produkta kontam jābūt vienam administratoram.
- **Izrakstīšanās** beidz sesiju serverī un Cloudflare. Beigta sesija no tā paša Access marķiera vairs nesākas.
- **Vecā ieeja slēgta:** kopīgajā adresē paneļa API atsaka arī ar frāzi; `/licences/` pāradresē.
- **Testi:** serveris 38 no 38, panelis pārlūkā ar imitētu Access, īstajā adresē no ārpuses 62 no 62 pieprasījumiem apstājas pie Access. Pārbaužu saraksts un tas, kas gaida īpašnieku: [ACCOUNTS-LICENSING](ACCOUNTS-LICENSING.md) 8a.

## 2027-01-02 · Licences robi aizvērti, dati pieder kontam, bezsaiste 5 dienas (tikai testa vide)

- **Īpašnieka atrasts robs, apstiprināts:** konts bez licences ar «Turpināt bez licences» tika darba vidē, un «Jauna kartīte» redaktoru atvēra bez jautājuma, jo tā ir adrese, nevis poga. Izdot arī tad nevarēja.
- **Tagad:** bez licences vai izmēģinājuma iekšā netiek no nevienas adreses; pēc beigām savi dati atveras («Atvērt savus datus»), bet jaunu kartīti, arī tukšo sagatavi, aizpildīt nevar. Ieeja «Atvērt šīs ierīces datus» bez konta izņemta.
- **Dati pieder kontam:** cits konts tajā pašā pārlūkā iepriekšējā darbu neredz un neturpina; tas ir noglabāts un atgriežas (ACCOUNTS-LICENSING 5. sadaļa). Pārbaudīta aprauta maiņa, vietas trūkums, citas atvērtas cilnes, notīrīšana.
- **Bezsaiste:** apliecība un izdošanas atļauja 5 dienas (bija 30 un 7); licenču serveris `ff844a6`.
- **Google poga:** kartes platumā, bez balta taisnstūra tumšajā izskatā, lietotnes valodā.
- **Atrasts un izlabots pārbaudot:** atgriežoties ar kontu bez licences, «Sākt izmēģinājumu» prasīja pieslēgties, bet pogu nerādīja; RouteCards galvenē konts saucās «Lokāli».
- **DRYRAY L50 izvērtēts** (15. sadaļa); izmēģinājumu skaitīšanu pa ierīcēm neievieš.
- **Standarts V1.2** saglabāts nemainīts (SHA-256 `82634c1e…`); tabula 13a atjaunota, atvērtu jautājumu īpašniekam nav.
- **Saņemtais darbs pēc pārlūka avārijas nepazūd** (`intake.js`): pirms serverim apstiprina saņemšanu, darbu ar tūlītēju ierakstu diskā noliek IndexedDB `route-received`, un `route-suite:v1:receive-marks` atzīmē, ka tas saglabāts. Ja pēc avārijas atzīmes nav, darbu saņem vēlreiz; dublikāta nav, un apzināti izdzēsts neatgriežas. Attiecas uz visu, kas pienāk caur kopīgo iesūtni: RouteCards darbi, sākšanas un incidentu ziņas, RouteGo un RouteLab (RouteLab iet pa to pašu ceļu, atsevišķi avārija nav imitēta). Īstā pārlūkā ar `kill -9` pārbaudīts: `localStorage` ieraksts pazūd, IndexedDB paliek. Testi: `remote-submit` (RouteCards) un `play-resilience`, gadījums `crash` (RouteGo ar RoutePlay); bez labojuma tests krīt. Pirmajā iesūtījumā (`ceada9c`) RouteGo daļa bija `go-storage` beigās, ko būvē ar RoutePlay neizpilda, tāpēc tā pārcelta.
- **Divi testi pagaida apstiprinājumu** (`remote-flow`, `remote-submit`): tas tagad nāk mirkli vēlāk, prasība nav mainīta.

## 2027-01-02 · CADET.LV standarts V1.1 ieviests; RouteGo un RoutePlay noturība (tikai testa vide)

- **Standarts:** īpašnieka teksts nemainīts `docs/CADET-ACCOUNTS-LICENSING-STANDARD.md` (SHA-256 `7ba8a9d9…`, tas pats DRYRAY zarā). Atbilstība S01–S18: [ACCOUNTS-LICENSING](ACCOUNTS-LICENSING.md) 13a; seši jautājumi īpašniekam: 15. sadaļa.
- **Licenču serveris** (privātais repozitorijs, `51c196a`, izvietots): pastāvīgs lietotāja ID; pēctermiņa nav; apturēt, atsākt, atsaukt; apmaksas atzīme; licence no datuma līdz datumam; aktivizācijas kodi; izmēģinājuma ilgums panelī; īpašnieka piekļuve; beta atļauja katrai videi; vide apliecībā; atslēgu maiņa; brīdinājums par neizdevušos kopiju.
- **Datu maiņa:** pirms migrācijas 0005 īstajā testa D1 izveidota, atjaunota un salīdzināta kopija; veco rindu skaits un termiņi nemainās (tests).
- **RouteMaster** (`903a250`): visi statusi, kods un pieejamais izmēģinājums kartītē «Licence»; viens Google konts licencei un Drive; brīdinājumi 30, 7 un 1 dienu iepriekš.
- **Atrasts un izlabots, pārbaudot kā lietotājam:** pēc nederīga koda RouteMaster rādīja «Saglabāts.».
- **Īpašnieka lēmums:** pārejas perioda nav un lokālas ieejas bez konta nav (serverī, RouteMaster, panelī, testos). Sākumā: Google konts vai demonstrācija; izmēģinājumu var sākt uzreiz. Agrāk izvēlēts «lokāli» ieejai vairs neder; dati paliek. Kolonna `transition_until` datubāzē paliek neizmantota. Publiskā būve nav mainīta.
- **Izvietots testa vidē:** 5.19.730 (`bf3870a`), licenču serveris `7d93797`. Visu moduļu testi, testi izvietotajā vidē un pilnā regresija zaļi (53295023491, 53295022958). Divas iepriekšējās reizes aizturēja novecojuši testi (`drive-space` un `smoke` lietoja izņemto ieeju un pāreju); pārbaužu prasības nav mazinātas. Tas, ka izsniegtu atļauju pieņem darba serveris, tagad tiek pārbaudīts pirms izvietošanas (`walk.mjs`), jo tiešsaistē tam vajag īstu kontu.
- **Iestatījumi:** «Vietējā darba vide» un «Licence» aizstātas ar vienu karti «Konts un licence» (tikai būvē ar licencēm). «Izrakstīties» un «Mainīt kontu» aizver darba vidi un atver pieteikšanos; dati paliek ierīcē. «Skatīt licenci» pie logo aizved līdz kartei. Tiešsaistes pārbaude `smoke.mjs`: bez konta atļauju nedod, arī bijušajam pārejas pieprasījumam.
- **Pēc īpašnieka piezīmēm:** sākumlapā ir saite «RouteMaster Admin»; beta testētājam viss sākas RouteMaster, moduļu saraksts ir tikai frāzei; pie logo ir statusa simbols ar skaidrojumu (`licence.cjs`, daļa `sign`). Panelī aizvērts aktivizācijas kods tagad pazūd no lapas uzreiz (agrāk pēc mirkļa; to atrada tests).
- **Pārņemts:** RouteGo `13df598`, RoutePlay `66cf7f0` ar testiem. RouteTools `5020154` un RouteLab `02aa2d1` jau bija. Terrain & Planning izpēte (`32fa24d`, `4b026a9`) nav pārņemta: vajag īpašnieka atļauju.
- **Zināms, izlabots nākamajā būvē:** ja vadītāja pārlūks avarē dažu sekunžu laikā pēc attālināta darba saņemšanas, darbs var pazust, jo serverim saņemšana jau apstiprināta.

## 2027-01-02 · 5.19.718 izvietots; licencēšanas audits (tikai testa vide)

- **Stabilais stāvoklis:** 5.19.718 (`353fbab`), dzinējs 0.43.0. Visu moduļu testi, pilnā regresija un testi izvietotajā vidē izdevās.
- **Testi pielāgoti, prasības nemainot:** dalībnieka saitē tagad ir atļauja; demonstrāciju un RouteTools izvietotajā vidē pārbauda bez izdomātas licences; paneļa API pārbauda gan svešu lapu (403), gan lapu bez pieslēgšanās (401).
- **Jauni īpašnieka lēmumi** pierakstīti [ACCOUNTS-LICENSING](ACCOUNTS-LICENSING.md) 14. sadaļā, audits pret tiem 13a sadaļā. Nav: aktivizācijas kodu, īpašnieka konta pilnās piekļuves; jāizņem 14 dienu pēctermiņš.
- **Vienotais CADET.LV standarts:** pilno S01–S18 tekstu dod īpašnieks. Aģents to nesastāda un trūkstošo sāk būvēt pēc tā saņemšanas.
- **Gaida pārņemšanu:** RouteGo `13df598`, tad RoutePlay `66cf7f0` (norādes Issue 100 komentāros).

## 2027-01-02 · RoutePlay: noturības un lietojamības pārbaude pirms beta, dzinējs 0.43.0 (RoutePlay zars un testa adrese)

- **Dzinējs** 0.41.1 → 0.43.0, tas pats commit kā RouteGo un kopīgajā zarā. Karte griežas pret režģa ziemeļiem pareizi; aprēķini ir tikai dzinējā.
- **Izlabots** (kopīgā daļa no RouteGo `13df598`): atzīmes nepazūd pēc avārijas, otrā cilnē un pilnā krātuvē; GPS pēc atļaujas; aprauts tīkls; karte pēc atjaunināšanas; rezultātu sūta atkārtoti. RoutePlay: pēc starta un atzīmes ekrāns rāda paziņojumu un nākamo KP arī mazā telefonā.
- **Jauni testi**: `play-resilience` (11 gadījumi), `play-types` (9 distances veidi), `play-browsers` (esošie testi Safari dzinējā un Firefox).
- **Nav pārbaudīts**: īsts Android un iPhone, GPS, kompass un automātiskā atzīme dabā. Viss iepriekšējais ir simulēts; tabula [ROUTEPLAY-STATUS.md](ROUTEPLAY-STATUS.md) 6. sadaļā.

## 2027-01-02 · RouteGo: noturība pirms beta (RouteGo zars un testa adrese)

- **Dzinējs 0.43.0** arī šajā zarā, kopā ar Studio izvēli «Kartes augšpusē». Dzinēja matemātika nav mainīta.
- **Izlabots, atzīme pazuda**: ja telefons izslēdzās dažas sekundes pēc atzīmes (to atrada RoutePlay), un ja distance bija atvērta divās cilnēs. Atzīmes tagad uzreiz raksta arī IndexedDB `route-go-run`.
- **Izlabots, rezultāts nenonāca pie vadītāja**: ja telefona pulkstenis pagriezās atpakaļ un pēc tam nolasīja svešu kodu; ja tīkls bija, bet serveris neatbildēja; ja pirms nosūtīšanas sāka jaunu mēģinājumu. Sūtīšana tagad atkārtojas pati. Pagrieztu pulksteni vadītājs redz pie rezultāta.
- **Izlabots, GPS**: pēc liegtas atļaujas ir poga «Mēģināt vēlreiz»; stāvot uz vietas, poga pie KP nepazūd; nederīgus mērījumus un pārtraukumu ekrāna izslēgšanas laikā automātiskā atzīme neskaita.
- **Izlabots, karte bez interneta**: pēc programmas atjaunināšanas distances vidū paliek iepriekšējais dzinējs; ja pārlūks programmu neglabā, karti ielādē pirms starta.
- **Testi**: jauni `go-resilience` un `go-fuzz`; visi `go-*` pārlūka testi pirmoreiz arī Firefox 155 un Safari dzinējā (WebKit 26.6).
- **Nav pārbaudīts ar īstu ierīci**: Android, iPhone, GPS ārā, kamera, telefona izslēgšanās.

## 2027-01-02 · RouteMaster Admin un licencēšanas pabeigšana (tikai testa vide)

- **RouteMaster Admin** savā adresē ar RouteMaster dizainu un septiņām sadaļām; administratora tiesības piesaistītas Google `sub`; sesijas, ko serveris tiešām anulē; nakts kopijas ar īstu atjaunošanu. Cloudflare Access ir sagatavots, ieslēdz īpašnieks.
- **Atrasts izvietotajā vidē:** Cloudflare `ratelimits` piesaiste neko neierobežoja (400 pieprasījumi pēc kārtas izgāja). Tagad skaita pati datubāze, un to pārbauda pēc katras izvietošanas.
- **Licences termiņš:** skaidri nodalīts beigu datums un dienu skaits no pirmās aktivizācijas.
- **Visi moduļi** pirms **jauna** darba izveides vai izdošanas jautā licenci; dati, eksports, sinhronizācija un izdoto darbu apstrāde paliek arī pēc beigām. Agrākiem lietotājiem pāreja līdz 2027-04-03.
- **L3b:** demonstrācija savā adresē ar nodalītu krātuvi un gatavu paraugu LV un EN. **B2:** dalībnieka saites bez frāzes, 14 dienas saviem datiem pēc beta termiņa, atsauksme no moduļa. **L5:** `Code.gs` V13 ar atļauju jaunai izdošanai; publiskajā serverī paliek V12.
- **Pārbaudes secība īpašniekam:** [LICENCE-APPROBATION](LICENCE-APPROBATION.md). Publiskā 5.18.0 un `main` nav mainīti.
- **Atvērts:** īsts Google ar īpašnieka kontiem, Access ieslēgšana, administratora adrese Google klientā.

## 2027-01-02 · Tukšais licenču panelis izlabots (tikai testa vide)

- **Īpašnieks ziņoja:** 5.19.707 panelī `/licences/` bija tikai galvene, bez Google pieslēgšanās.
- **1. cēlonis:** lapas skriptu serveris veidoja no savas funkcijas teksta; izvietošanas pakotājs tajā ielika palīgfunkciju un pārdēvēja mainīgos, tāpēc pārlūkā tas apstājās uzreiz. Tāda pati kļūda bija testētāja lapā. Tagad skripti ir atsevišķi faili, ko nosūta nemainītus.
- **2. cēlonis:** testa adreses galvene `referrer-policy: same-origin` slēpa adresi no Google, un Google savu pogu noraidīja (beta ieeja un kartīte «Licence»). Tagad citām vietnēm nosūta tikai adresi, bez ceļa.
- **Kāpēc testi to nepamanīja:** tie pārbaudīja avota kodu un imitētu Google. Tagad servera testi iet arī uz izvietojamās būves, un pēc katras izvietošanas `test-env/licence-pages.cjs` īstā pārlūkā pārbauda lapas ar īsto Google pogu datorā un telefonā.
- **Administrators:** īpašnieks apstiprināja CADET kontu.

## 2027-01-02 · Beta testētāju pārvaldība (tikai testa vide)

- **D1 ir gatava:** īpašnieks Cloudflare atslēgai pievienoja D1 tiesības, datubāze izveidota, licenču serveris strādā.
- **Uzbūvēts (posms B1):** testētājs ienāk ar Google kontu bez kopīgās frāzes; administratora panelī «Beta» termiņš, moduļi, piezīme, anulēšana ar iemeslu; «Atsauksmes» ar filtru, stāvokli un atbildi; testētāja lapa `/licences/beta`. Beta un licence viena otru neietekmē. Ar frāzi viss ir kā līdz šim.
- **Labots:** kartīte «Licence» ielādēja Google skriptu uzreiz, un izvietošanas tests `sync-modules` pēc tam nepabeidza Drive pieslēgšanu (5.19.706 izvietots, bet pārbaude sarkana). Tagad kartīte neko neielādē, kamēr nenospiež «Pieslēgties licencei».
- **Testi:** serverim 16; `beta-entry.cjs` ieejas noteikumiem (arī viltotas biļetes); pilns ceļš pārlūkā datorā un telefonā.
- **Atvērts:** B2 (dalībnieks bez frāzes, 14 dienas eksportam, brīdinājums, poga moduļos) un L3b (demonstrācija).

## 2027-01-02 · Licenču serveris un administratora panelis (tikai testa vide)

- **Īpašnieka lēmumi:** visi pieci ieteikumi un demonstrācijas režīms apstiprināti; termiņš brīvi nosakāms, arī beztermiņa; izmēģinājums vienreiz Google kontam; cenas, organizācijas un maksājumus pagaidām neievieš ([14. sadaļa](ACCOUNTS-LICENSING.md)).
- **Uzbūvēts:** atsevišķs Worker ar D1 (privātajā repozitorijā, `licences/`), administratora panelis `/licences/`, kartīte «Licence» iestatījumos. **Neviena funkcija nav ierobežota**; publiskajā būvē kartītes nav.
- **Atrasts testos:** nederīgs datums varēja kļūt par licenci bez termiņa. Tagad beztermiņa jāprasa skaidri.
- **Google pārbaude:** adrese klientā pievienota, Google to pieņem; precīza secība datoram un telefonam ir [GOOGLE-SYNC](GOOGLE-SYNC.md) 2. sadaļā, izieta ar imitētu Google.
- **Testi:** serverim 13 testi un panelis pārlūkā; arī Cloudflare izpildvidē ar lokālu D1; `licence.cjs` kartītei.
- **Atvērts:** nākamie posmi L3b un B1.

## 2027-01-02 · Drive kopiju nodalīšana vienā Google kontā (kopīgā integrācija)

- **Īpašnieka lēmumi:** atsevišķu Google projektu neveido, kopīgā adrese lieto esošo klientu un CADET kontu; RouteMaster un DRAYRAY ir neatkarīgi produkti, katram savs Worker, D1, licencēšana un panelis.
- **Nodalīts kodā:** testa kopijām sava slēptā mape un failu nosaukumi, ko 5.18.0 neatlasa; nosaukums ir šifrēšanas daļa; būve bez `ROUTE_DRIVE_SPACE` apstājas; vecās RouteCheck Drive kopijas ielāde testā izslēgta ([GOOGLE-SYNC](GOOGLE-SYNC.md), 1a). Publiskās būves uzvedība nav mainīta. Iepriekšējā dienā sagatavotais atsevišķais klients (`google-client.json`) izņemts.
- **Atrasts risks:** 5.19.682 kopīgajā adresē lietotu publisko Drive kopiju, tāpēc atgriešanās punkts ir mainīts ([INTEGRATION-PLAN](INTEGRATION-PLAN.md)).
- **RouteGo un RoutePlay:** pēdējie zaru commit `9b947d8` un `8e3c161` ir iekļauti; atšķiras tikai integrācijas papildinājumi (kartes ziemeļi, `updated` pārbaude).
- **Testi:** jauns `drive-space`, palaists arī pret 5.18.0 būvi; `sync-modules` tagad iet arī izvietotajā adresē.
- **Licencēšana:** [projekts](ACCOUNTS-LICENSING.md) pārrakstīts tikai RouteMaster, četru plānu vietā demonstrācija, pilns izmēģinājums un viena licence visai saimei, atsevišķi beta testētāji (5. un 9. sadaļa); nekas nav ieviests. Īpašnieks apstiprināja demonstrācijas režīmu; pārējie jautājumi ir 14. sadaļā.
- **Izvietots** tikai kopīgajā testa vidē kā 5.19.703 (`97e5c07`); pilnā regresija un testi tiešsaistē zaļi. `main`, publiskā 5.18.0 un citas testa vides nav mainītas.
- **Atvērts:** īsts Google starp datoru un telefonu (BLOĶĒTS, līdz klientam pievienota adrese).

## 2027-01-01 · Google sinhronizācija visiem moduļiem un licencēšanas projekts (kopīgā integrācija)

- **Pamats paliek:** esošais OAuth, šifrētā Drive kopija un apvienošana der visiem moduļiem; otrs mehānisms nav veidots, Apps Script nav mainīts.
- **Izlabots:** (1) savi noteicēji un drukas profili tagad ir kopijā un Drive; (2) otrā ierīcē bez kartes faila telefonā kalibrēšanas logs aizsedza «Pievienot failu vēlreiz», un der arī `.routemap`; (3) pēc sinhronizācijas atvērta Studio vai RouteGo cilne varēja pārrakstīt citas ierīces izmaiņu ar to pašu redakcijas numuru; (4) ja kopiju rakstījusi jaunāka versija vai Google neatļauj piekļuvi, rāda īsto iemeslu.
- **Izolēta testa vide:** kopīgajai adresei ir savs Google klients `test-env/integration/google-client.json` (pagaidām tukšs); būve noraida publiskās versijas klientu. Īpašnieka instrukcija: [GOOGLE-SYNC](GOOGLE-SYNC.md).
- **Pārņemts no RouteGo un RoutePlay** (`9b947d8`, `7240cfa`): ja pārlūka krātuve ir pilna, distance, paraugi vai rezultāts nesaglabājas pa pusei, dalībnieka atzīmes paliek lapā un tās var saglabāt vēlreiz; vadītājs redz brīdinājumu par vietu. RouteLab un RouteTools zaros nekā jauna nebija.
- **Testi:** jauns `sync-modules` (visi moduļi, dators un telefons, bezsaiste, konflikts, kartes fails, jaunāka versija; pāreja no īstas 5.18.0 būves palaista lokāli). Papildināti `sync-merge`, `map-integration`.
- **Rezultāts:** 80 no 80 moduļu testiem ar 0.43.0, pilnā regresija un kopīgā testa vide zaļas; izvietots kā 5.19.694 (`2c4ea8c`). `family` slodzē reizēm krita, jo tests nepagaidīja lapas pārlādi pēc kopijas atjaunošanas; izlabots tests, 20 no 20. `main`, publiskā 5.18.0 un citas testa vides nav mainītas.
- **Robeža:** 5.18.0 pārtrauc sinhronizēt, tiklīdz tajā pašā Google projektā ir jauno moduļu dati; nekas nepazūd, pēc atjaunināšanas apvienojas.
- **Licencēšana:** [projekts apstiprināšanai](ACCOUNTS-LICENSING.md), Cloudflare Workers + D1. Nekas nav ieviests.
- **Atvērts:** īsts Google starp datoru un telefonu (BLOĶĒTS līdz Client ID).

## 2027-01-01 · Karte RouteCards simulācijā un viens noteicēja nosaukums V2 (kopīgā integrācija)

- **Simulācijā nebija interaktīvās kartes.** Cēlonis: «Izglītojamā skats» ir pati RouteCards lapa (`?preview=1`), bet kartes panelis bija iebūvēts tikai RouteWrite, un simulētais uzdevums karti nesaņēma. Tagad RouteCards būvē ir tas pats `apps/write-map/panel.js`; dzinēju tas ņem no RouteWrite, otras kopijas nav.
- Karte ir datora un telefona skatā, «Simulācijas vidē» un «Reālajā izpildē», klātienes un attālinātā grupā, ar simulēto mācību režģi un saitē «Simulācija fiziskā ierīcē». Vietēja karte blakus kartītei atveras pati; citā ierīcē izvēlas tās failu kā īstā darbā, un to var saglabāt simulācijas logā.
- Virs simulētās ierīces rakstīts kartes veids: interaktīva, fiziska vai neizvēlēta; ja karti nevar parādīt, arī iemesls. Simulācija neko nepublicē un nesaglabā.
- **V2:** nosaukumu «Protraktors» līdz šim nomainīja tikai RouteDemo būvē. Tagad V2 visur ir «Koordinātu noteicējs», un tas ietilpst arī 360 px platā telefonā. Iekšējais id `protractor` paliek; dzinējs nav mainīts.
- **V2 un RouteDemo telefonā guļus:** divrindu nosaukums pacēla doku, un tas par 9 px aizsedza pogu «Meklēt vietu» (RouteDemo tā bija jau iepriekš). Zemā ekrānā nosaukums tagad ir vienā rindā. Jauna tāfeles paka `016621cb…` ar to pašu dzinēju 0.43.0; iepriekšējā `1c9eb64f…` paliek krātuvē.
- **Testi:** jauns `write-map-simulation`; V2 `app.browser.js` pārbauda nosaukumu visās redzamajās vietās. V2 divu pirkstu tests bija nestabils jau agrāk (nepagaidīja doka pāreju); prasība nav mainīta, 20 no 20.
- **Izvietots** tikai kopīgajā testa vidē kā 5.19.682; pilnā regresija un visi V2 testi izdevās. `main`, publiskā 5.18.0 un Studio testa vide nav mainīti.
- **Aprobācija:** īpašnieks apstiprināja, ka slīpā režģa kļūda ir novērsta.

## 2027-01-01 · Kartes ziemeļi un instrumenti pret režģi: dzinējs 0.43.0 (kopīgā integrācija)

- **Cēlonis:** karti zīmēja Web Merkatorā (augšā ģeogrāfiskie ziemeļi), bet V2 instrumentu atvēra un par 90° grieza pret ekrānu, nevis režģi. Pie Rēzeknes tā ir 2,76° nobīde; V2 turklāt, pagriežot, atcēla metodi.
- **Divi režīmi** kopīgajā dzinējā: režģa ziemeļi (noklusējums, karti pārliek LKS-92 vai UTM plaknē) un ģeogrāfiskie ziemeļi. Viena poga un viena izvēle visos moduļos; vadītājs to var noteikt RouteCards, RouteGo, RoutePlay un RouteLab. Princips: [ENGINE](ENGINE.md), «Kartes ziemeļi».
- **Noteicējs** atveras paralēli režģim; ±90° griež pret režģi un metodi patur; brīva griešana palikusi.
- **Kompasam** izņemtas vecās metodes («nulle uz punkta», «nulle kvadrāta stūrī»); abas ir noteicējam. Veci saglabāti stāvokļi atveras.
- **Koordinātas** veselos metros visur nogriež; V2 agrāk noapaļoja, un tā pati vieta varēja atšķirties par 1 m. Vērtēšana nav mainīta.
- **Līdzi izlabots:** RoutePlay karte, kas griežas pēc kompasa, un RouteTools kompasa nolasījums un brīdinājums ņem vērā kartes augšu; moduļu stils apgrieza jauno izvēlni; V2 režģa izvēlnē orientācijas izvēle neparādījās.
- **Salīdzinājums** vienā vietā pie Rēzeknes (A–B neatkarīgi 1002,28 m un 357,22°): V2, Studio un RouteWrite režģa režīmā 1002,3 m, 357,22°, režģis 0,00°, noteicējs pret režģi 0,00°. Pirms tam V2 noteicējs bija −2,76°.
- **Testi:** jauns `engine/north.browser.js` mēra ekrānā pret neatkarīgu Krīgera formulu septiņās vietās, LKS-92 un MGRS, abos režīmos; `map-grid-truth` tagad pārbauda abus režīmus. Mērogi 1:5 000–1:50 000 trīs Latvijas vietās: drukas ģeometrija un noteicēja garums. Visi moduļi 73 no 73, pilnā regresija un V2 komplekts zaļi; rezultāti: `handover/integration.json`.
- **Izvietots** tikai kopīgajā testa vidē kā 5.19.677; V2 tur tagad ir sava būve ar to pašu dzinēju. Studio testa vide, `main` un publiskā 5.18.0 nav mainīti.
- **Atvērts:** tas pats, kas iepriekš: īsts telefons, papīrs, projektors, Google Drive ([saraksts](APROBACIJA-KOPIGA.md)).

## 2026-12-31 · Labojumi pēc datoraprobācijas un pārņemšanas pārbaude (kopīgā integrācija)

- **AI-INT-04 bija īsta kļūda:** kad rezultātu tabula neietilpst platumā, pielipusī pēdējā aile ar «Posmi» aizsedza «Apstiprināt», un klikšķis trāpīja «Posmi». Tagad «Apstiprināt» ir tajā pašā vienmēr redzamajā ailē. Kļūda radās V5.13.1, tātad ir arī publiskajā versijā; publisko vidi nemaina bez īpašnieka atļaujas.
- **AI-INT-01:** jaunas aktivitātes formā vairs nav nestrādājošās rīka izvēles; aprakstīts, ko grupai var dot. Grupas lapā blakus RouteGo ir arī RouteLab ar jau izvēlētu aktivitāti un grupu.
- **AI-INT-03:** «Dati un kopija» parāda, kas kopijā ir un kā tajā nav, pēc tā, kādi moduļi ir būvē. Kopijas loģika nav mainīta.
- **Pārņemšanas pārbaude (H03):** `handover.mjs` vairs netic vecai zara kopijai. Ja zaru vai privāto repozitoriju nevar nolasīt, raksta `??` un beidz ar kodu 2, nevis `ok`. `table` parāda, kas kopīgajā būvē vēl jāpārņem. Iemesls: šajā klonā `git fetch origin` atjaunoja tikai `main`.
- **Pārņemti** visu četru aģentu labojumi un tāfeles paka `cf2dff40…`; saraksts: [INTEGRATION-PLAN](INTEGRATION-PLAN.md).
- **Pārbaudīts:** 73 no 73 moduļu testiem ar 0.42.0; tukša mape tikai no GitHub; kopija no publiskās 5.18.0; PDF mērogs izmērīts failā. Jauns tests `master-modules`. Pilnā regresija un izvietošana: kartītē `handover/integration.json`.
- **Atvērts:** telefons, daba, papīrs, projektors, Google Drive šajā adresē, pārņemšana ar citu AI kontu ([saraksts](APROBACIJA-KOPIGA.md)).

## 2026-12-31 · RouteTools un RouteDemo noslēdzošās pārbaudes (zars `claude/project-thread-8yfqub`)

- **Izlabots** (`5020154`): tūkstošu atdalītājs mērogā un angliskajos skaitļos, mīnusa zīme, koordinātu secības paskaidrojums kalkulatorā. Testi: `tests/route-tools.cjs`.
- **Pārbaudīts** ar 0.32.0 un kopīgajā 0.42.0 būvē: matemātika pret neatkarīgu aprēķinu, 120 pašpārbaudes uzdevumi, RoutePlay instrumenti, būve no nulles tikai no GitHub ([stāvoklis](ROUTETOOLS-ROUTEDEMO-STATUS.md#kopīgā-būve-ar-dzinēju-0420)). Fiziskās ierīces paliek īpašniekam.
- **Integrēts:** labojumi un tāfele ir kopīgajā būvē 5.19.672. **Atvērts:** īpašnieka V2-AP-02 un V2-AP-03 atkārtojas RouteTools un tāfelē; dzinēju un V2 labo Studio, tad jauna tāfeles paka.

## 2027-01-02 · RoutePlay: pilna krātuve un pilnais cikls (RoutePlay zars un testa adrese)

- **Kļūda**: ja pārlūka krātuve ir pilna, «Sagatavot paraugus» apstājās ar `QuotaExceededError`, poga palika neaktīva, un iepriekšējie paraugi jau bija izdzēsti. Tagad saglabājas viss vai nekas, kļūda ir saprotama, un darbību var atkārtot.
- **Dalībnieks**: nesaglabāta karte vairs neskaitās gatava; nesaglabāta atzīme paliek lapā ar pogu «Saglabāt vēlreiz». Kopīgā daļa ir no RouteGo `51bcbf0`.
- **IndexedDB** ierakstiem nav vajadzīga; pamatojums [ROUTEPLAY-STATUS.md](ROUTEPLAY-STATUS.md) 4. sadaļā.
- **Jauni testi**: `play-storage`, `play-cycle` (no Studio kartes līdz rezultātam RouteMaster). Ar dzinēju 0.43.0 kopīgās būves kopijā 17 no 17.
- **Nav pārbaudīts**: īsts telefons ar pilnu atmiņu, GPS un kompass dabā.


## 2026-12-31 · RoutePlay: labojumi pēc datoraprobācijas (RoutePlay zars un testa adrese)

- **AI-INT-02, AI-INT-05**: labots RouteGo zarā (`6115128`) un pārņemts kā faili. «Saņemt rezultātu» ved uz «Iesniegumi»; katrai instrumenta un kalkulatora rūtiņai ir savs nosaukums.
- **Jauns tests** `play-checks`: GPS, sodi, bezsaiste, bojāts un atkārtots rezultāts, pieejamība. Citu kļūdu RoutePlay lapā neatrada.
- **Testi**: RoutePlay un RouteGo 12 no 12 ar 0.41.1, tukšā mapē tikai no GitHub un kopīgajā būvē ar 0.42.0.
- **Nav pārbaudīts**: īsts telefons, kamera, GPS un kompass dabā.

## 2026-12-30 · RouteLab: pārbaude kopīgajā būvē (zars `claude/project-thread-vvah3j`)

- Integrācijas būvē (`60addb0`, dzinējs 0.42.0) izieta kontrolētā darba un formālās pārbaudes plūsma kā lietotājam un RouteLab testi.
- **Izlabots**: angļu saskarnē atbilde ar tūkstošu komatu («1,600») skaitījās nepareiza. Pārņemts RouteTools/RouteDemo `5020154` (`calc.js`).
- Rezultāti: [ROUTELAB-STATUS.md](ROUTELAB-STATUS.md), 10. sadaļa.
- Darbi, kas izdoti un sākti ar 0.32.0, pabeidzas un vērtējas ar 0.42.0. Izlabots tests `small`: tas angļu valodu patiesībā neieslēdza.
- **Atvērts**: praktiskā aprobācija kopīgajā adresē.

## 2026-12-30 · RouteTools un RouteDemo pārbaudīti kopīgajā būvē (zars `claude/project-thread-8yfqub`)

- Kopīgā būve ar dzinēju 0.42.0 uzbūvēta tukšā mapē tikai no GitHub; moduļu testi iziet, četri instrumenti salīdzināti ar RouteWrite un V2, tāfele no 360 px līdz 4K. Labojamu kļūdu nav; kods nav mainīts ([stāvoklis](ROUTETOOLS-ROUTEDEMO-STATUS.md#kopīgā-būve-ar-dzinēju-0420)).
- **Tāfelē** «Protraktors» tagad ir «Koordinātu noteicējs», kā pārējā saimē (V2 436746e, paka `cf2dff40…`); kopīgajā būvē to ieslēdz Studio.
- **Atvērts:** fiziskās ierīces.

## 2026-12-30 · Gatavs Studio kopīgajai integrācijai (zars `claude/project-thread-8yfqub`)

- **Īpašnieka lēmums:** integrāciju veic Studio aģents atsevišķā zarā; Studio kodu šeit neapvieno.
- Integrācijas soļi izmēģināti vietēji ar Studio `42c4607` un dzinēju 0.42.0 un aprakstīti [stāvokļa lapā](ROUTETOOLS-ROUTEDEMO-STATUS.md). Tāfeles paku ar 0.42.0 uzbūvē V2 darbplūsma. Kods un testa vide nav mainīti.

## 2027-01-01 · RouteGo: pilna pārlūka krātuve (RouteGo zars un testa adrese)

- **Izlabots**: ja krātuve pilna, jauna distance varēja atstāt kartes versiju bez distances, bet paraugi palikt pa pusei. Tagad saglabājas viss vai nekas, un to pašu pogu var spiest vēlreiz (`routeGoStore.atomic`, kopīgs ar RoutePlay).
- **Izlabots**: dalībnieka atzīme, kurai telefonā nav vietas, pazuda, atverot sākumlapu. Tagad tā paliek lapā ar pogu «Saglabāt vēlreiz». Pirms starta lapa brīdina par trūkstošu vietu.
- **Izlabots**: karti, kuru telefonā neizdevās saglabāt, nosauca par gatavu (pamanīja RoutePlay).
- **Jauns**: distanču sarakstā brīdinājums no 80 %, ar sadalījumu pa veidiem.
- **Testi**: jauns `go-storage`; papildināti `go-model`, `go-modes`, `go-demo`. RouteGo 10 no 10 ar 0.41.1; kopīgajā būvē ar 0.43.0 pārbaudīts lokāli.
- **Nav pārbaudīts**: īsts telefons ar pilnu atmiņu, Safari robeža.


## 2026-12-30 · RouteGo: datoraprobācijas labojumi (RouteGo zars un testa adrese)

- **AI-INT-02**: izdotās distances poga «Saņemt rezultātu» atvēra RouteMaster pārskatu; tagad atver «Iesniegumi».
- **AI-INT-05**: pirmā instrumentu un kalkulatoru rūtiņa ekrāna lasītājam nosauca visu grupu, un klikšķis uz virsraksta to pārslēdza. Tagad katrai rūtiņai un grupai ir savs nosaukums. Pēc izvēles, kas pārzīmē lapu, tastatūras fokuss paliek vietā.
- **Testi**: jauns `go-check`; `go-model` pārbauda arī ar agrāko versiju izdotus datus. RouteGo 9 no 9 ar 0.41.1; kopīgajā būvē ar 0.42.0 pārbaudīts lokāli.
- **Nav pārbaudīts**: īsts telefons, kamera, GPS ārā, papīrs; pārņemšana ar citu kontu.

## 2026-12-30 · Kopīgā integrācija sākta (zars `integration/2027-01`)

- **Īpašnieka atļauja** 2026-12-30. Jauns zars no Studio 5.19.536; aģentu zari, viņu vides un `main` nav mainīti. Kas un no kura commit apvienots: [INTEGRATION-PLAN](INTEGRATION-PLAN.md).
- **Viena būve ar visiem moduļiem** un viens dzinējs 0.42.0 kopā ar RouteDemo tāfeli. RoutePlay un RouteGo `go.result` atšķirība vairs nav: abos zaros `apps/go` bija vienāds.
- **Izņemts**: RouteLab pagaidu mērogošana dzinējam 0.32.0 (`stretch`), vecais `engine-check.mjs` un `tests/engine/*.json`.
- **Jauns tests** `family.cjs`: trīs moduļu rezultāti vienam vadītājam no izdošanas līdz skaitītājam, viena kopija tukšā ierīcē, divu ierīču apvienošana bez zudumiem un jautājumiem, pilnā dzēšana.
- **Jauna testa vide** `routemaster-integration-tests` ([TEST-ENV](TEST-ENV.md)); izvieto tikai pēc visu moduļu testiem sešos paralēlos darbos.
- **Pārbaudes**: `engine.mjs adopt` 70 no 70 testiem deviņos moduļos; kopija no 5.18.0 kopīgajā būvē vērtējas tāpat, vecā dalībnieka saite atveras.
- **Izvietots** 5.19.636: pilnā regresija un visu moduļu testi GitHub zaļi, pieci moduļu ceļi izdevās arī izvietotajā vidē. Aprobācija: [APROBACIJA-KOPIGA](APROBACIJA-KOPIGA.md).
- **Pārbaudīts ar roku**: 19 lapas datorā un telefonā, latviski un angliski, bez kļūdām un horizontālas pārplūdes.

## 2026-12-30 · RouteLab: darba pārņemšanas sistēma (zars `claude/project-thread-vvah3j`)

- No Studio `92ce0fd` bez izmaiņām pārņemts `scripts/handover.mjs`, tests, darbplūsma un [HANDOVER.md](HANDOVER.md); `AGENTS.md` rindkopa «Pārņemšana». RouteLab kartīte: `handover/route-lab.json`.
- STATUS lapa salīdzināta ar kodu; tajā ir būve no nulles. Pārbaudīta tukšā mapē tikai no GitHub.
- **Atvērts**: vienotā pāreja uz 0.42.0 un praktiskā aprobācija.

## 2026-12-30 · RouteLab: Studio karte, RouteWrite pārbaude, nosūtīšana (zars `claude/project-thread-vvah3j`)

- **Studio karte uzdevumos**: vadītājs izvēlas karti un vietu; uzdevums nes savu attēlu ar kontrolsummu, tāpēc vēlākas izmaiņas Studio izdotu darbu neskar.
- **Pāreja uz formālo pārbaudi**: kurš treniņu apguvis, kartīte RouteCards, RouteWrite saite dalībniekam. Treniņa punktus pārbaudē neieskaita.
- **Nosūtīšana caur internetu** ar esošo iesūtni, serveri nemainot; servera laiks atklāj nokavētu darbu. Kas vajadzīgs īstai termiņu kontrolei: [ROUTELAB-SERVER.md](ROUTELAB-SERVER.md).
- **Kontrolēta darba datne**: izņemtas arī pielaides, punkti, grūtība, tēmu izvēle un kartes vieta. Agrāk izdotās datnes paliek derīgas.
- **Testa adrese** `routelab-tests`, automātiska izvietošana pēc pārbaudēm.
- **Tests**: `route-lab.cjs` (jaunas daļas `maps`, `remote`), RouteLab ceļvedī Studio karte un pāreja uz formālo pārbaudi. Pārbaudīts ar dzinēju 0.32.0 un vietējā būvē ar 0.41.1.
- **Integrācijai sagatavots**: būves ielāps der arī ar RouteGo un RoutePlay kodu; `engine.modules/route-lab.json`; «Dzēst datus» RouteLab būvē dzēš arī RouteDemo atvērtās datnes.
- **Atvērts**: vienotā pāreja uz dzinēju 0.42.0 pēc Studio apstiprinājuma (kārtība: [ROUTELAB-STATUS.md](ROUTELAB-STATUS.md), 13. sadaļa), praktiskā aprobācija.

## 2026-12-30 · Darba pārņemšanas sistēma (zars `claude/project-thread-8yfqub`)

- No Studio `92ce0fd` bez izmaiņām: `scripts/handover.mjs`, `tests/handover.cjs`, `handover.yml`, [HANDOVER.md](HANDOVER.md) un AGENTS.md rindkopa «Pārņemšana». Kartīte: `handover/route-tools-demo.json`.
- **STATUS lapa salīdzināta ar kodu.** Izlabots: no kura V2 commit būvēt dzinēju un tāfeli (V2 zara galotne jau ir ar 0.41.1), novecojušās dzinēja, PR un RouteLab norādes, divas aprobācijas instrukcijas vienas vietā.
- **Pārbaudīts tukšā mapē tikai no GitHub**: dzinēja un tāfeles pakas nospiedumi sakrīt ar abiem lock failiem.

## 2026-12-30 · Vienotā pāreja uz dzinēju 0.42.0 sagatavota (zars `claude/project-thread-8yfqub`)

- **Īpašnieka lēmums:** gaidīt Studio apstiprināto 0.42.0; RouteTools, RouteDemo un RouteLab pāriet kopā. Dzinējs nav mainīts, testa vide paliek ar 0.32.0.
- **Sagatavots** commit `444db61`: mācību shēmās instrumenti no `instrumentPicture`; direkcijas leņķa treniņā karte ir izgriezums, lai transportieri var nolasīt telefonā; viena komanda dzinējam un tāfelei. Secība un konflikti: [stāvoklis](ROUTETOOLS-ROUTEDEMO-STATUS.md#vienotā-pāreja-uz-dzinēju-0420-sagatavota-gaida-studio-apstiprinājumu).
- **Neatkarīgi no dzinēja:** tests, ka mācību kamera izslēdzas ar pogu, pārejot citur un paslēpjot lapu; 17 zīmju lēmumi no Studio.

## 2026-12-30 · Dzinējs 0.41.1 sagatavots, pāreja gaida Studio integrāciju (zars `claude/project-thread-8yfqub`)

- **Sagatavots** commit `904b9dd`: RouteTools, RouteDemo un mācību tēmas ar 0.41.1 pēc Studio `engine.mjs` kārtības. Moduļu testi iziet; visas saimes sarakstā četri neiziet vecākajā Studio kodā ([stāvoklis](ROUTETOOLS-ROUTEDEMO-STATUS.md#vienotā-pāreja-uz-dzinēju-0420-sagatavota-gaida-studio-apstiprinājumu)).
- **Īpašnieka lēmums:** gaidīt Studio integrāciju. Kods zara galotnē atcelts, testa vide paliek ar 0.32.0.
- **Viena aprobācijas instrukcija** trim moduļiem: [APROBACIJA-MACIBAS.md](APROBACIJA-MACIBAS.md).

## 2026-12-30 · Vienots dzinējs: versijas pārbaude un pieņemšana (zars `claude/project-thread-8yfqub`)

- **Jauns process** ([ENGINE-CHECK.md](archive/ENGINE-CHECK.md)): V2 `engine-trial.mjs` uzbūvē, `scripts/engine-check.mjs` pārbauda un tikai pēc visu moduļu testiem pieņem. Moduļi pieslēdzas ar `tests/engine/<modulis>.json`. `routedemo-env.yml` mainītu dzinēju pārbauda pirms izvietošanas.
- **RouteTools** strādā ar 0.32.0 un 0.39.1: izskata panelis, kompass bez malas mēroga; jauns instruments pats neparādās. Meridiānu konverģenci rēķina no dzinēja koordinātām.
- **Pārbaudīts** automātiski ar abām versijām; sabojāta versija noraidīta. **Dzinējs nav mainīts.** **Atvērts**: mērogu saraksts un noteicēja izvēle no `mapEngine.scales`, mācību shēmu instrumentu attēli no dzinēja.

## 2026-12-30 · RoutePlay: darba pārņemšanas kārtība (RoutePlay zars)

- Pārņemta Studio kārtība (`92ce0fd`): `scripts/handover.mjs`, tests, darbplūsma, [HANDOVER.md](HANDOVER.md) un `AGENTS.md` rindkopa. Kartīte `handover/routeplay.json` vairs nav melnraksts.
- STATUS lapā ierakstīti īpašnieka lēmumi, kas līdz šim bija tikai sarunā, un integrācijas secība. `ENGINE.md` izlabots novecojušais par RoutePlay un RouteGo.
- Pārbaudīts tukšā mapē tikai no GitHub: dzinējs, vietne un RoutePlay testi.
- Lietotnes kods nav mainīts; testa adresē paliek `cd79bff`.

## 2026-12-30 · RoutePlay: dzinējs 0.41.1, kopīgā distances loģika, kalkulatori (RoutePlay zars un testa adrese)

Stāvoklis, testi un robežas: [ROUTEPLAY-STATUS.md](ROUTEPLAY-STATUS.md).

- **Dzinējs** 0.32.0 → 0.41.1. Kopīgā daļa pārņemta kā faili no RouteGo `50a3a6c`; zari nav apvienoti. Savs palaidējs `engine-update.mjs` izņemts, paliek Studio `engine.mjs`.
- **Kompass**: ripu zīmē dzinējs; klāt virziens no kartes režģa ziemeļiem. Kompasa distancei bez kartes dzinējs arī ir sagatavots darbam bez interneta.
- **Kalkulatori** no RouteTools, tikai vadītāja atļautie.
- **Izlabots**: četras cilnes telefonā padarīja lapu platāku par ekrānu, un apakšējās pogas aizsedza saturs.
- **Nav pārbaudīts**: īsts telefons, automātiskā GPS atzīme un kompass dabā, īsta kartes krātuve.

## 2026-12-30 · Dzinēja jaunas versijas pārņemšana, RoutePlay starts tikai ar karti (atsevišķs zars)

- **Process**: viena komanda un darbplūsma pārbauda jaunu dzinēju ar saderības testu un visiem RouteGo, RoutePlay un kopīgajiem karšu testiem; pieņem tikai, ja viss iziet ([ENGINE.md](ENGINE.md)). Dzinējs 0.39.1 ir saderīgs; zarā paliek 0.32.0.
- **Labots (Issue 100, AI-P-01)**: bez kartes distanci varēja sākt ar GPS vai zīmi, lai gan poga bija izslēgta. Tagad nosacījums ir viens visiem starta veidiem, un pazudušu karti var ielādēt arī distances laikā.
- **Nav pārbaudīts**: īsts telefons; citu moduļu testi ar jauno dzinēju.

## 2026-12-30 · RouteGo: darba pārņemšanas kārtība (RouteGo zars)

- No Studio `92ce0fd` pārņemts `scripts/handover.mjs`, tā tests, darbplūsma, [HANDOVER.md](HANDOVER.md) un `AGENTS.md` rindkopa. RouteGo kartīte `handover/routego.json` vairs nav melnraksts.
- **Izlabots dokumentos**: dzinēja commit bija jāmeklē `engine.lock.json`, kur tā nav; tagad tas ir [ENGINE.md](ENGINE.md) tabulā. Atjaunota integrācijas kārtība un testu stāvoklis [ROUTEGO-STATUS.md](ROUTEGO-STATUS.md).

## 2026-12-30 · RouteGo: noslēdzošā izstrāde un dzinējs 0.41.1 (RouteGo zars un testa adrese)

Stāvoklis, testi un robežas: [ROUTEGO-STATUS.md](ROUTEGO-STATUS.md).

- **Dzinējs** 0.32.0 → 0.41.1 ar `scripts/engine.mjs adopt`; visu moduļu testi 61 no 61 (`start-stopped` un `go-demo` no otrās reizes, slodzes dēļ). Karšu daļa un process pārņemti no Studio `48006a9` kā faili; zari nav apvienoti.
- **Mērogs** instrumentiem nāk no RouteMap Studio vai vadītāja, nevis vienmēr 1:25 000. Izdotā versija patur savu. Koordinātu noteicēja mērogu var noteikt, dot sarakstu vai atstāt dalībniekam.
- **Instrumenti** no dzinēja saraksta; visi izslēgti, kamēr vadītājs neieslēdz. Izskatu dalībnieks maina ar dzinēja paneli.
- **GPS**: ar roku (kā līdz šim) vai automātiski. Automātiskais pārbaudīts tikai simulācijā.
- **Laiks un rezultāti**: neitrālais laiks, KP termiņi, posmu laiki, salīdzināšana, filtri, CSV, druka, pulksteņa pārbaude; zīmju savākšana.
- **Karte ar saiti**: šifrēts fails vadītāja krātuvē, atslēga starta kodā.
- **Kopīgā izpilde** ir vienā failā (`apps/go/run/session.js`), ko lieto arī RoutePlay; pamats ir RoutePlay `6d99867`.
- **Izlabots**: izvēlētais krāsas paraugs instrumentu izskata panelī rādījās zils (pamanīja RoutePlay). Tests: `go-tools`.
- **Izlabots**: simulētā GPS sarakstā izvēlētais punkts pārzīmējoties pārlēca uz startu (tikai testa vidē).
- **Testi**: jauni `go-analysis`, `go-tools`; `go-rules` tagad 44 noteikumi.
- **Nav pārbaudīts**: īsts telefons, GPS dabā, papīrs, īsts Google Drive, īsta kartes krātuve.

## 2026-12-30 · RouteGo: kartes teksti, starts bez kartes, dzinēja gatavība (RouteGo zars un testa adrese)

- **AI-G-01**: noteikumos teikts «Karte ir šajā telefonā» arī tad, ja tā nāk no interneta. Tagad teksts atbilst tam, kā karti nodod. Testi: `go-rules`, `go-modes`.
- **Starts bez kartes faila**: starta poga bija izslēgta, bet zīme, rakstīts kods vai GPS distanci tomēr sāka. Tagad visi starta veidi vispirms prasa karti. Tests: `go-modes`.
- **Kopīgais dzinējs**: saskarne, izmēģinājums ar 0.39.1 un regresijas saraksts ir ROUTEGO-STATUS 13. sadaļā. Dzinējs nav mainīts.

## 2026-12-30: darba pārņemšana neatkarīgi no AI konta

Īpašnieka uzdevums: jebkurš pilnvarots aģents turpina jebkuru moduli tikai no GitHub.

- Kārtība vienā vietā: [HANDOVER.md](HANDOVER.md); noteikums ir `AGENTS.md`. Katram modulim kartīte `handover/<modulis>.json`; esošās STATUS lapas paliek stāstījumam un netiek dublētas.
- `scripts/handover.mjs` (`check`, `check --all`, `stamp`, `table`) un darbplūsma «Pārņemšana»: pilnīgums, commit, dzinējs, noslēpumi, cita aģenta jaunāki commit. Tests `tests/handover.cjs`.
- RouteGo, RoutePlay, RouteTools/RouteDemo un RouteLab kartītes šeit ir melnraksti pēc viņu STATUS lapām; savos zaros tās pārņem paši aģenti. Citu zari nav mainīti.
- Pilnais komplekts GitHub vienā virknē vairs neietilpa 35 minūtēs; tagad tie paši 47 pārlūka testi iet četros paralēlos darbos, un viena kļūda neaptur pārējos. Rezultāts: visi pieci darbi sekmīgi (`9e82a50`), 11 minūtēs.
- Privātajā repozitorijā pievienota ieejas lapa `AGENTS.md`, kuras tur nebija.

## 2026-12-30 · Sagatavošana kopīgajai integrācijai · 5.19.531

Dzinējs paliek 0.41.1: to pārņem visi moduļi. Nekas nav apvienots, publiskā versija nav mainīta. Plāns: [INTEGRATION-PLAN.md](INTEGRATION-PLAN.md).

- **AI-M-01**: RouteMaster skaitītājs skaitīja tikai kartīšu darbus un arī arhivētās aktivitātes. Tagad «saņemti darbi», uzdevumi un incidenti ir tieši tie, ko rāda attiecīgā lapa, ieskaitot RouteGo un RouteLab rezultātus. Jauns tests `master-counts`.
- **`guide` scenārijs `colleague`**: tā bija īsta kļūda (kartīti nevarēja koplietot, ja tai bija atvērta nodarbība). Studio zarā labota jau ar `8a414a7`; pārējie zari to saņems integrējot.
- **`visual-quality`**: 320 px telefonā ceļveža galvenes pogas bija 28 px; tagad 31 px, kā tests prasa.
- **`sim-grid-flow` (5 rindas 6 vietā)**: atrasta īsta programmas kļūda. Publicējot uzdevumu, dalībnieka saiti veido asinhroni; ja tajā mirklī notiek cita saglabāšana, uzdevums palika bez saites, un RouteMaster to rādīja kā «Publicēšana apturēta». Tāpat ar kopīgo sākuma laiku varēja palikt vecā saite. Tagad saiti pēc publicēšanas vienmēr ieraksta vēlreiz (`apps/tools/workspace.js`); jauns tests `publish-link` kļūdu izraisa apzināti. Agrāk cietis uzdevums salabojas, atverot to RouteCards.
- **Viena dzinēja komanda**: `engine.modules/<modulis>.json` katram zaram, `--board` RouteDemo tāfelei, abas versijas atgriež kopā. Jauns tests `engine-adopt` pārbauda pieņemšanu, noraidīšanu un atgriešanu ar izdomātiem dzinējiem.
- **Dzinējs 0.42.0** (`7767c94`): `instrumentPicture`, jebkura instrumenta attēls ārpus kartes mācību materiāliem. Fiksēts kandidāts, vidē nav ielikts.
- **Apzīmējumi**: pieņemts RouteTools kartējums; no 17 trūkstošajām zīmēm tilti, iela, ceļš ievalkā un krasta līnija oficiālajā 4. izdevumā ir, septiņām avota nav ([MAP-SYMBOLS](MAP-SYMBOLS.md), 7.). Agrāk šeit bija rakstīts, ka katalogā nav nevienas; tā bija kļūda.
- **`remote-submit`** (daļa no `module-flow` un `card-columns-remote`) neizgāja novecojuša testa dēļ: kopš ceļveža ieviešanas zvaniņā ir arī paziņojums «Sāc ar ceļvedi». Tagad tests prasa, lai skaitlis precīzi sakristu ar nelasītajiem. Jaunākais Chromium arī neļauj mainīt pilnekrāna loga izmēru; tests to ievēro.
- Vēl trīs novecojuši vai sasteigti testi: `map-to-grade` un `map-mgrs` ar dzinēja aizstājēju gaidīja izvēli, ko tas nedod; `start-stopped` jautāja lapai, kas vēl ielādējas (slodzē to redzēja arī RouteGo). Prasības nav mazinātas.
- Pārbaudes: `engine.mjs check` ar 0.42.0 53 no 53 (Studio 29, RouteCards 11, RouteWrite 7, RouteCheck 6); dzinējs 194 un 113 pārlūkā; V2 matemātika 277, instrumenti pārlūkā 123 četros ekrānos, vadība 87. Pilnā bāzes komplekta rezultāts GitHub ir Issue 100. Īstā telefonā un uz papīra nav pārbaudīts.

## 2026-12-30 · Instrumentu stūri un rokturi maketa izmērā · 5.19.527

Dzinējs 0.41.1 (`0b9115e` privātajā repozitorijā). Īpašnieks V2 ieraudzīja milzīgus stūrus un bultiņas ārpus tiem.

- **Iemesls**: aizsargi un rokturi bija fiksēti pikseļos. V2 kompass ir uz pusi mazāks par maketu, un lapu vēl palielina ekrāna mērogs. Tagad tie ir vienā attiecībā pret instrumentu uz jebkura ekrāna; pirksta laukums nemainās.
- Bultiņas arī kustībā paliek aizsargā. Lineāla augšmalā vairs nav otras, ar tuvinājumu augošas līnijas.
- Panelis «Izskats»: ar peli blīvāks (krāsas 28 px, vienā rindā), telefonā paliek 44 px.
- Pārbaudes: jauns vienības tests attiecībai un bultiņām, dzinējs 194, pārlūkā 92, skāriens 18; `engine.mjs adopt` 53 no 53.

## 2026-12-30 · Jaunie instrumenti un viena dzinēja pārņemšanas kārtība · 5.19.526

Dzinējs 0.41.0 (`a431eb1` privātajā repozitorijā). Kārtība: [ENGINE.md](ENGINE.md).

- **Instrumenti**: apstiprinātais makets ir dzinējā: rokturi stūru aizsargos, jauns kompass un adata, noteicēja rūtiņas, izmērs panelī «Izskats». Adata parasti lēni griežas; ar slēdzi vai ierīces kustību ierobežojumu tā rāda režģa ziemeļus.
- **Virtual Compass V2** visus instrumentus un vadību ņem no dzinēja reģistra. Agrāk kompass bija trīs V1 attēli lapā un rīku saraksts ierakstīts ar roku, tāpēc dzinēja uzlabojumi līdz tam nenonāca. Divu pirkstu vadība palika.
- **`scripts/engine.mjs`** un `engine.modules.json`: viena komanda pārbauda un pārņem dzinēju; ja kāds modulis neiziet, paliek iepriekšējā versija. CI to pašu dara pirms izvietošanas.
- RoutePlay zarā paralēli bija sākts līdzīgs palaidējs; no tā pārņemts matemātikas salīdzinājums ar iepriekšējo versiju (`tests/engine-contract.cjs`), un dzinējā pielikta skala telefona kompasam (`mapEngine.compassDial`), kā RoutePlay vajadzēja.
- **Jauns instruments** vadītājam parādās pats, bet izslēgts; dalībniekam tikai pēc vadītāja izvēles (`tests/instrument-registry.cjs`).
- **Atrasts ar īsto dzinēju**: telefonā septītā Studio cilne «Nodot» izgāja ārpus ekrāna. Aizstājējam nav cilnes «Apzīmējumi», tāpēc CI to neredzēja; salabots, `map-nav` tagad pārbauda abus.
- `map-symbols` pašu palaižot apstājās ar kļūdu, bet `map-remarks` un `map-small` tieši palaisti neko nepārbaudīja; jaunais palaidējs to nepieļauj.
- Pirmajā izvietošanā (5.19.525) CI vienu testu neizlaida un neko neizvietoja: `write-map-panel` lēnākā datorā klikšķināja jau izslēgtu tuvināšanas pogu. Tests salabots.
- Pārbaudes: dzinējs 193, pārlūkā 92, V2 regresijas tests visiem instrumentiem un visa vadība datorā un telefona izmērā; `scripts/engine.mjs adopt` ar īsto dzinēju: Studio 29, RouteCards 11, RouteWrite 7, RouteCheck 6, visi iziet; aprēķini 0.39.1 un 0.41.0 sakrīt; tīši sabojātu dzinēju noraida. `sim-grid-flow` vienā skrējienā divreiz neizgāja (sākšanas logā 5 rindas 6 vietā), pēc tam 16 reizes izgāja; iemesls nav atrasts, tests tagad nosauc rindas. Īstā telefonā nav pārbaudīts.

## 2026-12-30 · RouteMaster zīme «R»: starts, finišs un bumbiņa · 5.19.524

Īpašnieks zīmi apstiprināja maketā un lika ieviest visur; pilnie nosaukumi nemainās. Noteikumi: [BRANDING.md](BRANDING.md).

- Galvene, sānu izvēlne, moduļu kartītes, ielādes logs, pārlūka un telefona ikonas; dzinējs 0.39.1: kompass un koordinātu noteicējs.
- Mazajās ikonās trīsstūris un aplis ir aizpildīti. Jau instalētai lietotnei telefona ikona var mainīties ar aizturi.
- Pārbaudes: dzinējs 183 un pārlūkā 91, `branding`, `branding-browser` (četri platumi, gaišs un tumšs), viss `write-map-panel` ar īsto dzinēju. Īstā telefonā nav pārbaudīts.

## 2026-12-30 · Instrumentu makets: rokturi, aizsargi, adata un logo (tikai makets)

Kods un testa vide nav mainīti. Makets un visas īpašnieka prasības: dzinēja repozitorijā `engine/mockups/grips/README.md`.

- Rokturi ir iestrādāti slīpi nogrieztos stūru aizsargos, griež aiz katra stūra (lineālam aiz abiem galiem), maigi mirgo un pēc 15 s bez pieskāriena pavibrē; bultiņas ir roktura rievu turpinājums.
- Kompasa skalu griež arī aiz paša gredzena. Kompass un transportieris tuvinās atsevišķi, lineāls un noteicējs kopā ar karti.
- Noteicējam rūtiņas; iekšējie cipari ir tām priekšā.
- Jauna adata. **Gaida lēmumu:** vai tā rāda režģa ziemeļus (kā tagad dzinējā) vai dekoratīvi griežas (kā V1).
- Logo «R» apstiprināts un ieviests atsevišķi, sk. augstāk.
- Pārbaudīts pārlūkā datora un telefona izmērā; īstā telefonā nav.

## 2026-12-29 · RouteLab: pamatfunkcionalitāte (zars `claude/project-thread-vvah3j`)

Virs RouteTools un RouteDemo zara (`f0aa968`); publiskajā būvē nav, ieslēdz tikai `ROUTE_LAB=1`. Stāvoklis, riski un aprobācijas instrukcija: [ROUTELAB-STATUS.md](ROUTELAB-STATUS.md).

- **Dalībniekam**: deviņas tēmas, 19 ģeneratori, mācīšanās, treniņš, pašpārbaude, darbs kartē ar instrumentiem, progress, ceļvedis, bezsaiste.
- **Vadītājam**: noteikumi un profili, pielaides katram uzdevumu veidam (īpašnieka lēmums: tās ir noklusējumi), izdošana, saņemšana RouteMaster, salīdzinājums, CSV, piekļuves koda paraugs.
- **Kontrolēts darbs**: dalībnieka datnē nav atbilžu; vērtē vadītāja ierīce.
- **Tests** `tests/route-lab.cjs`; ceļvedī trīs scenāriji.
- **Apzīmējumi**: pārņemta kopīgā LĢIA bibliotēka (`00f26b2`), trīs jauni uzdevumu veidi, vadītājs izvēlas sistēmu un grupas.
- **Kopīgais dzinējs** (2026-12-30): noteicēja mērogu maina dzinējs, ja tajā ir `setReader`; jauns instruments dalībniekam neparādās bez vadītāja atzīmes. `route-lab` iziet ar 0.32.0 un vietēji ar 0.39.1; `engine.lock.json` nav mainīts.
- **Studio apzīmējumi**: pārņemts adapteris (`d484889`). Izdotā uzdevumā ir komplekta kontrolzīme, un vadītāja ierakstā paliek zīmju saraksts bez zīmējumiem, tāpēc RouteMaster vērtē arī bez kartes dzinēja. Pārbaudīts ar dzinēju 0.32.0 un vietējā būvē ar 0.38.0; dzinējs nav mainīts.
- **Atvērts**: citas apzīmējumu sistēmas, Studio karte uzdevumā, praktiskā aprobācija.

## 2026-12-29 · Mācību apzīmējumi pāriet uz Studio bibliotēku (zars `claude/project-thread-8yfqub`)

- **Īpašnieka lēmums**: Studio bibliotēka (522 zīmes) ir galvenā visai saimei; atsevišķus oficiālo zīmju zīmējumus vairs neveido.
- **Adapteris** `apps/learning-content/symbols-studio.js`: Studio komplekti kļūst par `routeSymbols` sistēmām, līgums nemainās. Vecās 85 zīmes: 51 tā pati, 17 tuvākā, 17 Studio nav ([kartējums](LEARNING-SYMBOLS.md#3-vecie-id-un-studio-numuri)).
- **Saderība**: `lgia-topo50@3` ir iesaldēta ar kontrolsummu; 9000 uzdevumi ir identiski `00f26b2`.
- **Tēma**: sistēmas izvēle, ja to ir vairākas; avots, izdevums un tulkojuma statuss katrai. Dokuments pārsaukts par `LEARNING-SYMBOLS.md`, jo Studio zarā ir savs `MAP-SYMBOLS.md`.
- **Pārbaudīts** automātiski: `route-demo` ar dzinēju 0.32.0; `route-demo` un `route-tools` ar Studio dzinēju 0.38.0 (`07c6184`). **Atvērts**: dzinēja maiņa (koordinēti), LĢIA saskaņojums pirms publiskas izdošanas, 17 trūkstošās zīmes.

## 2026-12-29 · Metodikas lēmumi un oficiālie karšu apzīmējumi (zars `claude/project-thread-8yfqub`)

- **Jauna kopīga bibliotēka** `apps/learning-content/symbols.js`: 85 LĢIA 1:50 000 zīmes pārzīmētas no leģendas. Izdomātās mācību zīmes izņemtas no tēmas, uzdevumiem (`symbol-name` 3) un mācību kartes. Sistēmas, avoti, tiesības un trūkstošie dokumenti: [LEARNING-SYMBOLS.md](LEARNING-SYMBOLS.md).
- **Teorija**: LKS-92 un MGRS režģa ziemeļi ar shēmu un demonstrāciju; MGRS ciparu nogriešana; oficiālie x un y; LKS-2020. Noteicēja zīmējuma iedaļas nāk no dzinēja.
- **Pielaides** ir maināms noklusējums. No RouteLab zara (`633d291`) pārņemtas `exercises.js`, `trainer.js` un `terrain.js` formas, lai būtu viens variants.
- **Pārbaudīts** automātiski: `route-demo`, `route-tools`, `tools-matrix`, 160 000 uzdevumu pārrēķins, ekrāni datoram un telefonam. **Atvērts**: leģendas izdevuma apstiprinājums, izmantošanas tiesības, praktiskā aprobācija.

## 2026-12-29 · RouteTools un RouteDemo: funkcionālais audits (zars `claude/project-thread-8yfqub`)

Pilns ziņojums: [ROUTETOOLS-ROUTEDEMO-AUDIT.md](ROUTETOOLS-ROUTEDEMO-AUDIT.md) (V1 un V2 salīdzinājums, instrumentu matrica, metodika, tāfele, bezsaiste, pārejas saraksts, gatavība jaunajam dzinējam).

- **Izlabots**: RouteTools lineāla mēroga maiņa un «1 cm =» simulētā režģī; RouteDemo attēla kartes tuvināšana ar diviem pirkstiem; mācību tēmas tāfelē bez interneta; paziņojums, ja tiešsaistes karte neielādējas; horizontāļu un apzīmējumu uzdevumi (`contour-height` un `symbol-name` versija 2); izvēlētā tēma telefonā ir redzama.
- **Jauns tests** `tests/tools-matrix.cjs` un gadījumi `route-tools`, `route-demo`, V2 `route.browser`.
- **Nav mainīts**: dizains, dzinējs, V2 kods, citas testa vides. **Atvērts**: praktiskā aprobācija un seši metodikas jautājumi.

## 2026-12-29 · RoutePlay: dalībnieka praktiskās izpildes vide, P1 līdz P6 (atsevišķs zars)

Bāze ir RouteGo `ab74537`, dzinējs 0.32.0 bez izmaiņām. Pilns stāvoklis: [ROUTEPLAY-STATUS.md](ROUTEPLAY-STATUS.md).

- **Dalībniekam**: atsevišķa lapa `/routeplay/` ar savu bezsaistes darbu; distance, karte, automātiskais un manuālais kompass, instrumenti, praktiskie uzdevumi, neto laiks, finišs un nodošana. Izpildes loģika ir viena ar RouteGo (`apps/go/run/session.js`).
- **Vadītājam**: neitrālais laiks, KP termiņi, praktiskie uzdevumi, kartes nodošana ar šifrētu failu un saiti, posmu salīdzinājums, filtri, druka, CSV, darbību vērtēšana, savāktās zīmes.
- **Dati**: `go.*` `v` 2 tikai jaunajām iespējām; agrākās distances, saites un QR strādā kā iepriekš.
- **Pārbaudīts** pārlūkā ar imitētu serveri: `play-model`, `play-flow`, visi `go-*` testi. **Nav pārbaudīts**: īsts telefons, iPhone, GPS un kompass dabā, īsta Google Drive saite.
- **Testa adrese**: atsevišķs `routeplay-tests` ar īpašnieka atļauju; citas vides nav aiztiktas. Tur atrasta un izlabota kļūda: lapas pārzīmēšana zīmes nolasīšanas brīdī varēja pazaudēt atzīmi.
- **Atvērts**: praktiskā aprobācija, zīme, RouteAction.

## 2026-12-29 · RouteGo: paraugi un patstāvīga aprobācija (RouteGo zars un testa adrese)

Dzinējs 0.32.0 bez izmaiņām. Stāvoklis, testi un soļi: [ROUTEGO-STATUS.md](ROUTEGO-STATUS.md).

- **Paraugi** testa adresē: sešas gatavas distances ar kartēm, KP zīmēm un rezultātiem, arī ap savu vietu; simulēts GPS un laiks; 19 aprobācijas soļi ar atzinumu. Tikai testa vides būvē.
- **Izlabots**: RouteMaster atvērtā rezultātu lapa neatjaunojās, kad RouteGo rezultāts pienāca automātiski; dalībnieka kartē nebija pogu atļautajiem instrumentiem.
- **Izlabots**: ja dalībnieka lapa pārzīmējās tieši zīmes nolasīšanas brīdī, atzīme varēja pazust vai nonākt citā tās pašas distances versijā. Tests: `go-rules`.
- **Testi**: jauni `go-rules` (32 noteikumi) un `go-demo`; pilnais komplekts izpildīts. Četras neveiksmes ir arī Studio bāzē bez RouteGo (`visual-quality`, `map-to-grade` un `map-mgrs` ar aizstājēju, divi `guide` scenāriji); `card-columns-remote` šajā mašīnā nav pabeigts.
- **RoutePlay**: gatavības pārskats ROUTEGO-STATUS 12. sadaļā; izstrāde ir citā zarā.
- **Nav pārbaudīts**: īsts telefons, GPS dabā, papīrs, īsts Google Drive.

## 2026-12-29 · Jaunais kompass, transportiera izskats un zīme, kas pielāgojas fonam (5.19.520)

Plāna 1E., dzinējs 0.39.0. Viss ir dzinējā, tāpēc der visai Route saimei.

- **Kompass**: trīs skalas veidi (tumšs gredzens, gaišs gredzens, cipari malā), grādi vai milēmas (6400), cipari ik pa 10, 20, 30° vai 200, 400, 800; caurspīdīgums, ciparu, kontūras un gredzena, līniju un burtu, bultu krāsa. Parasti: tumšs gredzens, 20°, melnas līnijas, sarkanas bultas.
- **Malas skalas noņemtas**: tās derēja tikai vienā izmērā un maldināja. Līdz ar tām pazuda paziņojums par malas mērogu; pogas «Kompass kartes mērogā» vietā ir «Kompasa parastais izmērs».
- **Adata** nav mainīta: rāda režģa ziemeļus, lai kā kompass pagriezts.
- **Transportieris** saņēma to pašu paneli «Izskats» un krusta krāsu.
- **RouteMaster zīme** uz kompasa un noteicēja ir tumša uz gaišas kartes un balta uz tumšas; satelītattēlu un lokālās kartes gaišumu nosaka dzinējs.
- Pa ceļam: leņķis lapas kodā vairs nav nolasāms arī no zīmes pagrieziena. Izlabots AI-S-01 (Issue 100): zīmējot apzīmējumu, joslā bija «falsefalse». Dzinēja repozitorijā atkal iziet precizitātes testi, kas nederēja kopš noteicēja jaunā izskata.
- Pārbaudes: dzinējs 182 un pārlūkā 91, instrumentu precizitāte pēc ekrāna pikseļiem, RouteWrite kartes testi, `map-symbols`, `guide`. Īstā telefonā nav pārbaudīts.

## 2026-12-29 · Kompasa izskata makets

Četri varianti (K1–K4) uz īstas kartes: taisns, pagriezts, telefonā. Kods un testa vide nav mainīti. Īpašnieks nolēma malas skalas noņemt un adatu atstāt; makets ir pārtaisīts. K1–K4 noraidīti (baltas līnijas, trūka fona, zaļa bulta); sagatavoti K5–K7 pēc tagadējā kompasa uzbūves ar izvēlamu ciparu soli. Nākamais solis ir izvēle starp tiem; sīkāk plāna 1E. sadaļā.

## 2026-12-29 · Kartogrāfiskie apzīmējumi Studio kartē un drukā (5.19.513)

Plāna posms 1F.1. Dzinējs 0.38.0. Apraksts un datu līgums: [MAP-SYMBOLS.md](MAP-SYMBOLS.md).

- **Jauna Studio sadaļa «Apzīmējumi»**: bibliotēka ar meklēšanu un filtriem (LĢIA 1:50 000, NATO APP-6(D) mācībām), brīvas līnijas, taisnas un liektas bultas, laukumi un teksts. Objektu kartē var pavilkt, mainīt stūrus, krāsu, izmēru, biezumu un formu, dublēt un dzēst.
- **Slāņi**: katram atsevišķi «Redzams Studio», «Vadītāja drukā», «Dalībniekam» (sākumā izslēgts).
- **Leģenda** veidojas pati; nosaukumus var mainīt un ierakstus paslēpt. **IOF kontrolpunktu apraksti** pēc ISCD 2024 seko maršrutam.
- **Druka**: jauna daļa «Apzīmējumi un leģenda» ar vietu lapas stūrī. Bez izvēles lapa ir kā agrāk.
- **Vecās kartes** nemainās: v 9 ir tikai kartei ar apzīmējumiem.
- **Ceļvedis**: jauna pamācība; funkciju meklētājs atrod bibliotēku, bultas, slāņus, leģendu un aprakstus.
- Pa ceļam atrasts un izlabots: no v 9 kartes nevarēja izveidot dalībnieka karti.
- Nav izdarīts: zīmes RouteWrite kartē (1F.2), ISOM un citi komplekti (1F.3 līdz 1F.6). LĢIA zīmējumu nosacījumi pirms publiskas izdošanas jāsaskaņo ar LĢIA.
- Pārbaudes: dzinējs 177 un pārlūkā 90; `map-symbols` (jauns), `routemap-store`, `guide` (kartes daļa), `map-integration`, `map-print-plain`, `map-remarks`, `map-crop`, `map-plan`, `map-replace`, `map-under`, `map-print-hand`, `map-calibrate`, `map-scales`, `map-grid-area`, `map-group`. Uz papīra un īstā telefonā nav pārbaudīts.

## 2026-12-29 · Koplietot var arī publicētu nodarbību (5.19.511)

- Publicētas nodarbības lapā «Vērtēšana un laiks» poga «Koplietot kartīti ar vērtējumu» bija pelēka, tāpēc nodarbību kolēģim no turienes nevarēja nodot un ceļvedis tur apstājās. Tagad poga ir paziņojuma rindā un darbojas; iestatījumi paliek fiksēti. Kļūda bija arī 5.19.509.
- Ceļveža pamācība «Režģa krāsa un kartes izskats» atver karti, kurā režģis var būt; ja tā nav, pasaka, ko darīt. Līdz šim tā varēja apstāties pie kartes, kurai ir tikai mērogs.
- Pārbaude: `guide` pa daļām (vadītāja soļi, kartes, telefons, logs), `own-session`.

## 2026-12-29 · Jebkurš mērogs un koordinātu noteicējs; noteicēja un lineāla jaunais izskats (5.19.510)

Īpašnieka prasība: rīku nedrīkst ierobežot trīs noteicēji, matemātikai jābūt dzinējā, visam jābūt konfigurējamam, un līdzšinējā lietošana nemainās. Dzinējs 0.37.0.

- **Dzinējs** (`mapEngine.scales`): mērogi, režģa soļi, noteicēji, saderība ar risinājumiem, simulētais režģis un drukas skaitļi vienuviet. Studio savu aprēķinu izņēma. Apraksts un piemēri: `engine/README.md`.
- **Studio druka**: mērogi no 1:1 000 līdz 1:1 000 000 un savs; citi un savi noteicēji (skala, garums, iedaļa); savs režģa solis; profili; printera procents. Tas ir sadaļā «Paplašināti iestatījumi», pārējais ir savās vietās. Virs lapas rāda kartes mērogu, mērogu uzdevumā, režģa soli, kvadrātu milimetros un noteicēja skalu. Ja kaut kas nesader, lapa brīdina un dod risinājumus kā pogas; pati neko nemaina.
- **Simulētais režģis**: jebkurš pāris, kurā mērogs uzdevumā ir mazāks par īsto. Īstās koordinātas, attālumi un azimuti nemainās.
- **RouteCards**: «Koordinātu noteicēja mērogs» ar četriem veidiem: automātiski, nosaka vadītājs, dalībnieks izvēlas no saraksta, dalībnieks ieraksta pats. Atsevišķi: vai drīkst mainīt darba laikā, vai brīdināt.
- **RouteWrite**: noteicējs ievēro šo izvēli un nepareizu mērogu nelabo.
- **Noteicējs un lineāls**: tumšs, caurspīdīgs, balti cipari ar plānu tumšu kontūru, sarkanas tikai mērīšanas asis; noteicēja vidū RouteMaster zīme un mērogs, kas negriežas. Poga «Izskats»: caurspīdīgums, ciparu un kontūras krāsa; paliek ierīcē.
- **Ceļvedis**: jauna pamācība «Koordinātu noteicēja mērogs dalībniekam».
- **Nav izdarīts** (integrācijas posms, plāna 1D.): noteicēja izvēles vērtēšana un ieraksts iesniegumā, obligātie instrumenti, kopējie instrumentu profili. Kompasa jaunais izskats sākas ar maketu (1E.).
- Pārbaudes: dzinējs 165 un pārlūkā 88; ar īsto dzinēju `map-scales` (jauns), `map-reader`, pārējie kartes un drukas testi, `write-map-panel` visas daļas (jaunas `reader`, `look`), `write-map-choice`, `sim-grid-*`, `map-remote`, `own-session`, `activity-modes`, `card-prepare`, `guide`. `map-calibrate` slodzē reizēm krita, jo tests klikšķināja kustīgā attēlā; tests izlabots, kalibrēšana nav mainīta.
- Zināms no agrāk: `map-mgrs` neiziet ne ar īsto dzinēju, ne ar CI aizstājēju, `map-to-grade` ar aizstājēju; ar 5.19.509 ir tas pats. Uz papīra nav mērīts.

## 2026-12-29 · Druka pati izvēlas noteicēja skalu (5.19.509)

Īpašnieka jautājums: vai kartē izvēlēts režģis (1:50 000, 1:100 000) aiziet uz druku, vai to konfigurē druka. Mērogs aizgāja, bet noteicēja skala palika 1:25 000. Dzinējs 0.36.0.

- **Noteicēja skala seko mērogam** (`readerFor`, `matchReader` failā `apps/map/print.js`): 1:25 000 ir 4 cm, 1:50 000 ir 2 cm, 1:100 000 ir 1 cm. Citiem mērogiem ņem to skalu, kurai kvadrāts iznāk precīzi: 1:1000 un 1:10 000 skala 1:50 000; 1:2000 un 1:20 000 skala 1:100 000; 1:2500 un 1:5000 skala 1:25 000. Mērogiem 1:15 000 un 1:75 000 neviena skala ar apaļu režģa soli neder; lapa to pasaka.
- **Simulētais režģis** 1:50 000 un 1:100 000 tagad ir ar 1 km kvadrātu, 1:10 000 ar 200 m (`SIMULATED_SCALES`). Līdz šim 1:10 000 un 1:100 000 kvadrāts bija 5 cm un nederēja nevienai skalai. Saglabātās kartes nemainās; lapa piedāvā pogu «Lietot noteicēja skalu».
- **Esoša drukas lapa**: ja kartē vēlāk nomaina uzdevuma mērogu, virs lapas ir jautājums ar trim pogām: lapai kartes mērogs, uzdevumam lapas mērogs vai atstāt abus. «Atstāt abus» atceras ierīcē (`routemap-task-scale-left`).
- Skalu drukā joprojām var izvēlēties ar roku; ja tā neder, lapa piedāvā derīgo.
- Citos moduļos nekas nav mainīts; projekta datu forma ir tā pati (`grid.reader` jau bija).
- Pārbaudes: jauns `map-reader` (dators un telefons), `map-path`, `map-small`, `map-print-hand`, `map-simulated-ui`, `routemap-ui`, `routemap-print-simulated`, `write-simulation`, dzinēja testi. Uz papīra nav mērīts.

## 2026-12-29 · Zonas drukā un labāk redzami laukumi (5.19.508)

Pēdējā īsā aprobācija (5.19.507) ir izpildīta: visi četri soļi «Labi». Īpašnieks atrada, ka zonas nenonāk drukā un ka laukumi knapi redzami. Dzinējs 0.35.0.

- **Zonas drukā**: līdz šim dalībnieka lapā tās bija izslēgtas, un ieslēgt varēja tikai ar ķeksi «Zonas» iestatījumos «Kas redzams kartē». Tagad zonas ir visās lapās, kamēr vadītājs tās neizslēdz. Lapām, kur ķeksis jau bija mainīts ar roku, izvēle paliek.
- **Paziņojums virs lapas**: ja kartē ir zonas vai ceļš, bet lapā tie paslēpti, to pasaka virs lapas, un blakus ir poga «Rādīt zonas» vai «Rādīt ceļu». Ceļš dalībnieka lapā joprojām ir izslēgts, jo tas parāda atbildi.
- **Laukumi**: krāsa ir apmēram divreiz spēcīgāka (18, 16, 14 % → 32, 34, 28 %), mala biezāka (ekrānā 3 px, drukā 0,7 mm), nosaukums drukā melns ar baltu apmali.
- Projekta datu forma nav mainīta; mainīta tikai trūkstoša lauka `zones` nozīme drukas iestatījumā.
- Pārbaudes: `map-plan` (dalībnieka lapa, paslēpšana, poga), dzinēja druka un pārlūka testi, `map-path`, `map-print-hand`, `routemap-print-ui`.

## 2026-12-29 · Logo un avota uzraksti kartē, četri abonēšanas plāni (5.19.507)

Īpašnieka lēmums pēc maketiem un paša izdrukas: lapas apakšu var nogriezt, tāpēc avots jāredz pašā kartē, arī ekrānuzņēmumā. Dzinējs 0.34.0.

- **Logo** (bāls, vienā krāsā: RouteMap un cadet.lv) ir vienā brīvā vietā pie kartes stūra; punktus, nosaukumus, maršrutu, pogas un režģa skaitļus tas neaizsedz. Bīdot karti, tas stāv uz vietas.
- **Mazie uzraksti** «RouteMaster · RouteMap Studio · cadet.lv» ir pa visu karti: drukā 3,2 mm, trekni, 30 % tumši; ekrānā 11 px. Maketa 1,6 mm burtus melnbaltā drukā nevarēja izlasīt.
- **Koordinātu tīkls nepārtrūkst**: logo un uzraksti ir zem režģa. Maketā tie bija virs tā, un uz papīra līnija pie logo pazuda.
- Ir visās kartēs: Studio, versijas skatā, dalībnieka kartē (RouteWrite) un drukā.
- **Abonēšanas plāni** Free, Basic, Premium, Premium Plus pierakstīti [ACCOUNTS-LICENSING](ACCOUNTS-LICENSING.md). Premium Plus varēs izslēgt uzrakstus un atstāt logo; tehniski sagatavots (`routeMapParticipant.marks`), bet lietotājam nav redzams un neko neierobežo.
- Pārbaudes: dzinēja `print.test.js` un `engine.browser.js`, `write-map-panel`, kartes un drukas testi. Melnbaltā druka pārbaudīta tikai simulācijā.

## 2026-12-29 · Noteicēja skalas 1:50 000 un 1:100 000, grafiks visā platumā (5.19.505)

Atkārtotās aprobācijas (5.19.503) piezīmes. Dzinējs 0.33.0.

- Koordinātu noteicējam ir trīs skalas: 1:25 000 (1 km ir 4 cm), 1:50 000 (2 cm) un 1:100 000 (1 cm). Skalu izvēlas logā «Kā izdrukāt tavu karti?» vai sadaļā «Lapa un mērogs»; režģis, visi varianti un krāsainais kvadrāts pielāgojas. Izdrukas apakšā ir rakstīts, ar kuru skalu mērīt un ar ko dalīt vai reizināt. Lauks `printProfile.grid.reader` nav obligāts; vecās izdrukas nemainās.
- Mācību režģis ar 1:50 000 vai 1:100 000 noteicēju iegūst šo pašu mērogu, tāpēc nolasījums nav jārēķina. Uzdevuma mērogam pievienots 1:100 000.
- Režģim ik pēc 50 m numuri ir tikai pie pilniem simtiem, jo trīs cipari 50 m nepasaka.
- Variantu logs, ieejot sadaļā «Druka», neatvērās, ja ceļvedis bija paslēpts stūrī. Tagad paslēpts ceļvedis netraucē; ja ceļvedis ir atvērts, logs atveras, kad to paslēpj vai aizver.
- Augstuma un stāvuma grafiks aizņem visu paneļa platumu; burti nepieaug.
- Pārbaudes: `map-small`, `map-path`, dzinēja `compatibility.test.js` un `print.test.js`. Uz īsta papīra nav mērīts.

## 2026-12-28 · RouteTools un RouteDemo: ikonas A un instalēšana (zars `claude/project-thread-8yfqub`)

- **Īpašnieka lēmums**: A variants abiem. Pilnas zīmju kopas `apps/family/brand-assets/routetools` un `routedemo`; tās ir galvenē, pārlūka cilnē, RouteMaster lapā «Rīki» un rīku izvēlnē. Tikai būvē ar `ROUTE_TOOLS_DEMO=1`; parastā būve ir tieši tāda pati kā pirms šīs izmaiņas.
- **Instalēšana kā lietotnei** abiem moduļiem, ikonas un manifests ir arī bez interneta.
- **Telefonā** RouteDemo galvenē paliek tikai zīme, citādi nosaukums aizsedza pogas.
- **Pārbaudīts** automātiski: `branding` abām būvēm, `route-tools`, `route-demo`. **Nav pārbaudīts praktiski**: instalēšana īstā ierīcē.

## 2026-12-28 · RouteTools un RouteDemo: aprobācijai gatava izstrāde (zars `claude/project-thread-8yfqub`)

Jauni moduļi, publiskajā būvē nav; ieslēdz tikai `ROUTE_TOOLS_DEMO=1`. Pilns stāvoklis, testi, riski un aprobācijas instrukcija: [ROUTETOOLS-ROUTEDEMO-STATUS.md](ROUTETOOLS-ROUTEDEMO-STATUS.md).

- **RouteTools** (`apps/route-tools`): kompass, koordinātu noteicējs, lineāls un transportieris no dzinēja, bloķēšana, mērīšana, desmit kalkulatori. Viena saskarne `routeTools.mount` arī citiem moduļiem.
- **RouteDemo** (`apps/demo`): V2 tāfele kā privāta fiksēta būve (`demo.lock.json`), Studio kartes un versijas, savs attēls vai PDF, simulētais režģis, atjaunošana pēc pārlādes, darbs bez interneta.
- **Mācību bibliotēka** (`apps/learning-content`): sešas tēmas, astoņi ģeneratori, demonstrācija, treniņš un pašpārbaude; visi attēli zīmēti ar kodu.
- **Ceļvedis**: nodaļa «Teorija un tāfele», deviņi scenāriji; izcelšana strādā arī tāfeles rāmī.
- **Testa vide** `routedemo-tests` ar īpašnieka atļauju; citas vides nav mainītas.
- **Pārbaudīts** automātiski: `route-tools`, `route-demo`, `guide`. **Nav pārbaudīts praktiski**: tāfele, projektors, kamera, papīrs.

## 2026-12-28 · RouteGo: distances dabā, G1 līdz G3 (atsevišķs zars un testa adrese)

Bāze ir Studio `a939561` (5.19.503), dzinējs 0.32.0 bez izmaiņām. Pilns stāvoklis: [ROUTEGO-STATUS.md](ROUTEGO-STATUS.md).

- **Vadītājam**: distance no Studio maršruta, noteikumi, KP zīmju druka, izdošana grupai ar QR, saiti vai īso kodu, izvietotāja saite, rezultāti RouteMaster ar apstiprināšanu. Studio un RouteGo ir savienoti abos virzienos.
- **Dalībniekam**: bez konta, darbs bez interneta, atzīmes ar QR, rakstītu kodu vai GPS, turpināšana pēc pārlādes, nodošana ar QR vai automātiski.
- **Veidi**: noteikta secība, brīva secība, rogainings ar punktiem un sodu, individuāli vai komandā.
- **Iestatījumi** (īpašnieka lēmums): visus izpildes, KP, GPS, laika, punktu, sodu, diskvalifikācijas, kartes un rezultāta noteikumus maina vadītājs; ir sagataves. Sākuma vērtības 30 m, 15 m, 1 punkts minūtē.
- **RouteAction**: tikai sagatavota vieta datos.
- **Pārbaudīts** pārlūkā ar imitētu serveri: `go-model`, `go-flow`, `go-modes`, `go-settings`, ceļveža scenārijs un kopīgo daļu testi. **Nav pārbaudīts**: īsts telefons, GPS dabā, papīrs, īsts Google Drive.
- **Testa adrese**: atsevišķs `routego-tests` ar īpašnieka atļauju; Studio testa vide nav aiztikta.
- **Atvērts**: praktiskā aprobācija.

## 2026-12-28 · Režģis pie lapas rāmja, visi varianti, spiežami padomi (5.19.502)

Īpašnieka piezīmes par 5.19.501. Dzinējs 0.32.0.

- **Režģis drukā** un tā skaitļi vienmēr ir pie lapas rāmja, arī tad, ja kartei ir sarkanā režģa kaste; karte paliek, kur bija. «Režģis ir» tagad attiecas tikai uz konkrēto izdruku (`printProfile.grid.within`: `map` vai `area`), un kaste kartē no tā nemainās.
- **Visi varianti** ir sarakstā vienmēr, arī pēc izvēles un arī tad, ja karte tajā ir sīka (tad ir brīdinājums un to neiesaka). Kurš ir lapā tagad, ir atzīmēts. Izlaiž tikai mācību režģa «kā tagad», ja tā ir tieši tā pati lapa. «Tuvāk» ir nākamais lielākais mērogs pēc visas kartes.
- **Teksts** logā pasaka, ja lapa jau ir laba. Viens variants vairs neizplešas pa visu logu.
- **Padomi** ir kastītēs un spiežami: palaiž kartes vilkšanas animāciju, izceļ vajadzīgo pogu vai lauku, atver variantus. Izkārtojumu «Kolonnas» vai «Saraksts» izvēlas pats, un to atceras šajā ierīcē; telefonā vienmēr ir saraksts.
- **Rokturis** starp karti un iestatījumiem: noņemts pārlūka uzraksts, paša rīka uzraksts paliek. Drukā caur roktura vidu iet tieva līnija (5.19.503).
- **Pārbaudīts**: `map-small`, `map-remarks`, `map-grid-area`, dators un telefons. Nav pārbaudīts: īsts papīrs.

## 2026-12-28 · Variantu logā trūka kartes (5.19.499–5.19.501)

- **Kļūda**: «Tava karte» rādīja tikai režģi. Logs atvērās, pirms kartes fails bija nolasīts no ierīces; tāpēc neatrada arī tukšās malas, un pēc aizvēršanas poga rādīja citus variantus. Tagad logs failu sagaida, atverot lielu karti redzams «Ielādē tavu karti…», un, ja kartes nav, to pasaka.
- **Pustukša lapa** (5.19.501): variantu, kurā karte ir sīka, vairs nerāda; ja citu nav, pie tā ir brīdinājums un to neiesaka.
- **Logs ir mazāks** (5.19.500): datorā varianti ar visām pogām ietilpst ekrānā bez ritināšanas; platums atbilst variantu skaitam.
- **Pārbaudīts**: `map-small` ar lēnu faila nolasīšanu; ar iepriekšējo kodu tests kļūdu parāda.

## 2026-12-28 · Neliela sava karte uz papīra (5.19.498)

Īpašnieka aprobācija par 5.19.496: karte 1,4 × 0,8 km mērogā 1:25 000 uz papīra bija 5,6 cm plata, «Visa karte lapā» deva 1:6900 bez derīga noteicēja, un poga «Iestatīt mērogu 1:25 000» veda atpakaļ. Lēmums: labot uzreiz. Dzinējs 0.31.0. Publiskā 5.18.0 nav mainīta.

- **Sākums**: pirmā izdruka nelielai savai kartei sākas ar mērogu, kurā karte ir lielāka un noteicējs der; ja uzdevuma mērogs jau izvēlēts, to nemaina. Ja karte aizņem mazāk par 60 % lapas, variantu logs atveras pats.
- **Varianti ar visu karti** uzreiz paslēpj atrastās tukšās malas (arī virsrakstu, datumu un mēroga joslu ap karti). Notiek tikai pēc izvēles; malas var pavilkt pats. Punktu aiz malas neatstāj.
- **1:5000 arī tad, ja pietrūkst daži milimetri**: šaurāka augša un apakša, gar kartes malām nogriežas līdz 7 mm, un to uzraksta. Sānu malas paliek 10 mm, citādi printeris nogrieztu režģa numurus.
- **«Visa karte lapā»** atver variantus. Poga 1:25 000 nav, ja karte tad kļūst sīka. Vienādus variantus nerāda.
- **Labots**: «Visa karte, režģis pielāgots lapai» nogrieza apakšmalu (lapai ar mācību režģi rāmis ir zemāks); mērogs vairs nav, piemēram, 1:26 102,9.
- **«Režģis ir»** drukā: visā lapā, tikai uz kartes vai sarkanās kastes laukumā.
- **Līniju numuri** vienā lapā ir ar vienādu ciparu skaitu: 100, 102, 104, 110 (bija 10, 102, 104, 11).
- **Variantu logu var atvērt vienmēr**: poga «Pielāgot karti lapai» virs lapas (bija labajā panelī ar nosaukumu «Salīdzināt variantus»). Pats tas atveras katru reizi, kad ieej drukā un karte lapai neder (bija tikai vienreiz). Aizverot logu ar krustiņu, poga izceļas; ja variantu nav, to pasaka.
- **Poga «Padomi»** virs lapas: visi paskaidrojumi vienuviet, saprotami jaunam lietotājam. Ja ir piezīme par šo karti, pie pogas ir punkts. Svarīgie brīdinājumi (piemēram, noteicējs neder) paliek virs lapas.
- **Jautājums «Saglabāt arī kartē?»** peld lapas apakšā; tukšās joslas virs lapas vairs nav.
- **Noņemts** brīdinājums par neapstiprinātām drukas tiesībām (īpašnieka lēmums); avota norāde lapā paliek.
- **Pārbaudīts**: jauns `map-small` ar tādu pašu karti, dators un telefons. Nav pārbaudīts: īsts papīrs.

## 2026-12-28 · Sava karte uz papīra: izvēle ar attēliem un kartes apgriešana (5.19.496)

Īpašnieka piezīme par 5.19.492: «Visa karte lapā» samazina arī režģi, un koordinātu noteicējs vairs neder; rīkam tas jāatrisina un jāpaskaidro lietotājam, nevis tikai jāuzraksta. Dzinējs 0.30.0. Publiskā 5.18.0 nav mainīta.

- **«Kā izdrukāt tavu karti?»** (`apps/map/fit.js`): paziņojums atveras pats vienu reizi katram drukas iestatījumam, ja sava karte neietilpst vai režģis neder noteicējam; vēlāk ar «Salīdzināt variantus». Katram variantam ir slaidrāde: shēma un lietotāja paša karte īstajā lapā, ar 4 × 4 cm noteicēju virsū (zaļš sakrīt, sarkans ne), un teksts, kas der un kas mainīsies.
- **Varianti**: režģis pielāgots lapai (mācību režģis, īstais solis = mērogs / 25); īstās koordinātas mērogā, kurā LKS-92 kvadrāts ir 4 cm (1:5000, 1:12 500, 1:25 000 …, līniju numuri ar 3 cipariem); tuvāk; visa karte ar režģi kā tagad. Bez izvēles nekas nemainās, punkti nepārvietojas.
- **Kartes apgriešana** (`apps/map/crop.js`, dzinējā `setMapCrop`): kreisajā rīku joslā, «Noformējumā», «Slāņos», drukā un paziņojumā. Tukšās malas atrod pats, oranžo kasti var pavilkt. Fails paliek vesels. Neatkarīga no režģa laukuma (sarkanā kaste). Der kartei ar kalibrāciju vai mērogu. Punktu ārpus kastes atstāt neļauj.
- **Paskaidrojums drukā** pārrakstīts vienkāršāk; ceļvedī jauns scenārijs «Apgriez savas kartes tukšās malas».
- **Pārbaudīts**: PDF failā kvadrāts ir 40,0 mm abos pielāgotajos variantos; apgrieztā paraugkarte lapā ir 1:9600, iepriekš 1:10 500. Testi: jauns `map-crop`, papildināts `map-remarks`; dzinējā 146 + 82 + 14. Nav pārbaudīts: īsts papīrs, īsts telefons, Firefox un Safari.

## 2026-12-28 · Labojumi pēc īsās aprobācijas (5.19.492)

Īpašnieks aizpildīja īso aprobāciju (5.19.490): «Vispirms jāizlabo», astoņi soļi ar septiņām piezīmēm. Publiskā 5.18.0 nav mainīta. Dzinējs 0.29.0.

- **Adata kalibrēšanā**: atrasto vietu tiešsaistes kartē rāda tā pati adata, kas Studio kartē. Klikšķis iet tai cauri, jo punktu liek tieši smailē.
- **Līnijas**: «Noformējums» → «Līnijas kartē» atsevišķi ieslēdz un izslēdz taisnes un atrasto ceļu. Maršruts paliek. Izvēle glabājas ierīcē.
- **Rokturis**: pie tā uz brīdi ir uzraksts, ko tas maina; vēlāk uzraksts parādās, uzvedot peli.
- **Druka**: lapa ir redzama vienmēr. Ja vajag, sarūk brīvā mala; ja neietilpst pats maršruts, lapa ir tā vidū ar paskaidrojumu. Savai kartei ir poga «Visa karte lapā». Mērogu rīks pats nemaina. Labots arī uzraksts, kas pēc mēroga maiņas rādīja iepriekšējo mērogu.
- **Simbolu izmērs**: ieslēdzot «mērogojas kopā ar karti», simboli paliek tādi, kādi ir; blakus ir «Izmērs kartē» un «Līnijas biezums». Jauns lauks `look.scaleAt`, shēma v8.
- **Telefons**: divi pirksti uz pogām vai paneļa palielināja visu lapu, un pogas aizbīdījās aiz ekrāna. Tagad lapa paliek savā izmērā.
- **Ceļvedis**: jauns scenārijs «Paslēp vai noņem maršrutu no kartes»; kartītei redzami abi ceļi, ar roku un no kartes.
- **Atrasts testējot un izlabots**: karti ar režģa krāsu vai atrastu ceļu nevarēja nodot dalībniekam.
- **Atbildes**: 300 nejaušos maršrutos koordinātas, leņķi un attālumi bez atšķirības sakrīt ar publisko dzinēju 0.20.4.
- Testi: jauns `map-remarks`; `map-calibrate` tagad sagaida, līdz karte apstājas. Nav pārbaudīts: īsts telefons (arī iPhone), Firefox un Safari, papīrs.

## 2026-12-27 · Maršruta grafiki, ceļš uzreiz un rokturis (5.19.490)

Īpašnieka piezīmes par 5.19.489: nav redzami grafiki; mainot veidu, kartē paliek taisne; vajag RouteWrite rokturi; kas kontrolē sarkano raustīto līniju. Iemesls pirmajām divām: ceļš un grafiks parādījās tikai pēc atsevišķas pogas «Atrast ceļu» garā paneļa lejā.

- **Ceļš uzreiz**: pietiek nospiest veidu. Pēc punktu vai secības maiņas ceļu atjauno pats, katrai secībai vienu reizi, tāpēc «Atsaukt» darbojas. Jau atrastu ceļu tajā pašā apmeklējumā no servera neprasa vēlreiz. Pirms veida izvēles nekas netiek nosūtīts.
- **Grafiki** ir paneļa augšā, uzreiz zem maršruta izvēles: «Augstums», «Stāvums», «Posmi». Ja augstuma serveris neatbild, «Posmi» un laiki paliek.
- **Sarkanā raustītā līnija** ir taisnes starp punktiem. Kad ceļš ir atrasts, tās ir paslēptas; ieslēdz ar «Rādīt arī taisnes starp punktiem». Drukā līnijas izvēlas kā līdz šim. Atrastais ceļš redzams visās Studio sadaļās.
- **Laika plāns** ar atrastu ceļu rēķina pa ceļu, nevis taisnē (tabula, termiņš, izklājlapa). Kartītes atbildes paliek taisnē.
- **Rokturis** starp karti un paneli Studio un drukas skatā, ar pulsāciju; telefonā tas ir guļus un maina paneļa augstumu. Izvēle paliek ierīcē, dubultklikšķis atjauno.
- Atrasts testējot un izlabots pirms izvietošanas: rokturis drukas skatā izjauca lapas un iestatījumu novietojumu; telefonā paneļa galva bija par augstu.
- Aprobācija saīsināta pēc īpašnieka lūguma: astoņi soļi vienā gājienā, apmēram 20 minūtes, un turpat saraksts ar trūkstošajām funkcijām, kurā atzīmē «Gribu», «Vēlāk» vai «Nevajag». Garais dokuments vairs nav jāaizpilda.
- Pārbaudīts ar īsto ceļu serveri: kājām, ar velosipēdu un ar auto dod dažādus ceļus. Nav pārbaudīts: augstuma un stāvuma grafiks ar īstiem datiem (serveris testa mašīnai atteica), īsts telefons, Firefox un Safari.

## 2026-12-27 · Labojumi pēc aprobācijas (5.19.489)

Īpašnieka lēmums aprobācijā bija «Vispirms jāizlabo». Visas deviņas piezīmes izlabotas kopā; tabula: [STUDIO-STATUS.md](STUDIO-STATUS.md). Publiskā 5.18.0 nav mainīta.

- **Ceļš un augstums** (`apps/map/path.js`): kājām, ar velosipēdu, ar auto vai taisnē; pagriezieni, laiks ar kāpumu, GPX. Punktu vietas bez nosaukumiem nosūta tikai pēc pogas. Kartītes atbildes paliek taisnē.
- **Grafiks** gludā līnijā ar kursoru un kopsavilkumu; krāsas tikai no kopējās tēmas mainīgajiem, arī pielāgotai tēmai.
- **Izskats**: Leaflet pogas un mēroga josla tēmas krāsās, paziņojums vairs neaizsedz kartes nosaukumu, drukas pogas četrās grupās, karšu saraksta pogas telefonā.
- **Atrasts testējot un izlabots**: telefonā režģa logs un apakšējais panelis bija atvērti reizē; kartes josla telefonā lūza divās rindās; neietilpstošai lapai piedāvāja neparastus mērogus.
- **Ceļvedis**: divi jauni scenāriji (ceļš un augstums, režģa krāsa), pastāvīgs lauks Pārskatā.
- **Ceļvedī var paiet atpakaļ** (īpašnieka lūgums): poga «Atpakaļ» katrā ceļveža lapā ved uz iepriekšējo vietu ar to pašu ritinājumu un ierakstīto tekstu; soļu kartītē tā ir arī pirmajā solī un ved uz scenārija lapu, bet pēc «Tālāk» uz citu scenāriju — uz iepriekšējā pēdējo soli. Tests `guide-back` (dators latviski, telefons angliski).
- **Ceļvedi var paslēpt un atvērt** (īpašnieka lūgums): soļu kartītē «Paslēpt» to pārvērš mazā pogā «Ceļvedis 2/6 Atvērt», kas paliek visās lapās un rīkos; atver arī galvenes poga. Pārskata lauku un ceļveža lapas sadaļas paslēpj atsevišķi vai visas reizē, izvēle paliek pēc pārlādes.
- Ceļveža lauka paskaidrojums un piemēri ir katrs savā rindā, pogas un teksts vienā līnijā (īpašnieka piezīme).
- **Salīdzinājums** ar citiem maršrutu plānotājiem: [ROUTE-PLANNING-GAPS.md](ROUTE-PLANNING-GAPS.md). Tikai saraksts, nekas no tā nav sākts.
- Četri testi pārrakstīti uz jauno uzvedību (mērogu izvēle simulētajam režģim, shēma v7, meklētāja nosaukums), jo vecā bija tieši tas, ko īpašnieks lūdza mainīt.
- Pārbaudes: palaisti visi repozitorija testi, izņemot beigās nosauktos. Pilnajā komplektā kritušie izlaboti un atkārtoti izgāja (`routemap-ui`, `routemap-print-ui`, `map-nav`, `map-under`, `map-grid-area`, `map-print-hand`). `map-mgrs` un `map-to-grade` iziet ar īsto dzinēju, ar aizstājēju ne. `remote-submit` atsevišķi iziet, bet `module-flow` un `card-columns-remote` iekšienē šajā vidē krīt uz pilnekrāna loga izmēra maiņas; `module-flow` pārējie posmi iziet. `branding`, `audit-workflow` un `notification-export` lokāli nav palaisti. Pārbaudot ceļveža pogu 320 px platumā, RouteCards un RouteCheck galvene izgāja par malu; izlabots.
- Ārpus RouteMap mainīts tikai ceļvedis: poga galvenē RouteMaster, RouteCards un RouteCheck, lauks Pārskatā. RouteWrite kartē ir jaunais dzinējs: simulācijas zīme savā joslā.
- Ceļu serveris pārbaudīts pa īstam: kājām un ar velosipēdu atrod ceļu, laiku un pagriezienus. Augstuma serveris no testa mašīnas atbildēja, ka tās tīklam beigusies dienas norma, tāpēc grafiks ar īstiem augstumiem nav redzēts; rīks šādā gadījumā parāda ceļu un paziņo, ka augstuma datu nav.
- Nav pārbaudīts: augstuma grafiks ar īstiem datiem, īsts telefons, Firefox un Safari, papīrs.

## 2026-12-27 · Lietotāja ceļvedis testa vidē (5.19.483)

Īpašnieks atļāva ceļvedi izvietot pirms aprobācijas. RouteMap Studio kods ir tas pats, kas 5.19.479; aprobācijas dokuments papildināts ar ceļveža pārbaudi. Publiskā versija nav mainīta.

Pirmajā reizē tiešsaistē krita `own-session`: tests paņēma saiti mirklī, kad kopīgais sākums jau bija ierakstīts, bet saite vēl nebija pārpakota. Rīks strādā pareizi. Ar apzināti palēninātu pakošanu vecais tests krīt, labotais iziet; visi seši varianti iziet ar jauno būvi. Atkārtotais darbs tajā pašā izvietotajā versijā: skat. [palaišanu](https://github.com/cadet-tools/RouteMaster/actions/runs/52076448553).

## 2026-12-26 · Lietotāja ceļvedis (izstrāde)

Īpašnieka uzdevums: viena jauna pamācība vecās vietā, pa blokiem un interaktīva, ar vadīšanu pa rīka pogām un lauku, kurā lietotājs apraksta, ko grib. Testa vide 5.19.479 un publiskā 5.18.0 nav mainīta.

- **Ceļvedis** `apps/guide`: 32 scenāriji 8 blokos latviski un angliski RouteMaster, RouteCards, RouteCheck un RouteMap Studio. Lapa `#guide`, mazais logs (poga «?»), dokuments drukai vai PDF, ieraksts pirmajā reizē.
- **«Ko gribi izdarīt?»** izvērtē aprakstu pārlūkā, saliek ceļu no vairākiem scenārijiem, pieliek priekšā trūkstošo un pasaka, ja kā rīkā vēl nav.
- **«Vadi mani»** izceļ īsto pogu un iet līdzi starp rīkiem. Pogas nospiež lietotājs.
- **Vecās instrukcijas izņemtas**: RouteMaster `guide()` un `help()`, RouteCards un RouteCheck `helpPage()` (būvē). `#help` ved uz `#guide`.
- RouteCards tagad atver arī `?view=qr`, `student`, `permissions` un `move` bez aktivitātes adresē; agrāk šādas saites aizveda uz sākumu.
- Atrasts un izlabots, izejot scenārijus: poga ārpus ekrāna pēc lapas pašritināšanās, poga aiz tabulas malas, karte bez maršruta vai kalibrēšanas, paziņojums tukšā pārlūkā pēc «Notīrīt visus datus», kartīte virs kalibrējamās kartes (tagad to var sakļaut).
- Testi sekmīgi: `guide` (visi scenāriji ar soļiem, pa daļām; būvē bez kartēm telefons un mazais logs), `module-flow` posmi pa daļām, `own-session`, `notices-devices`, `card-prepare`, `map-nav`, `v5127-notices`. `mobile-suite` un `workspace-entry` pielāgoti jaunajai lapai.
- `remote-submit` šajā vidē krīt 133. rindā (pārlūks neļauj mainīt pilnekrāna loga izmēru); tieši tāpat arī bez šīm izmaiņām. `own-session` vienā reizē krita uz saites salīdzinājuma, kad vienlaikus gāja vairāki testi; atkārtoti izgāja pilnībā.
- Nav pārbaudīts: īsts telefons, Firefox un Safari, īpašnieka karte.

## 2026-12-26 · Lietotāja ceļveža plāns un dokumentācijas pārbaude (tikai dokumentācija)

- Īpašnieka uzdevums: viens lietotāja ceļvedis visam rīkam un nākamajiem moduļiem, rīkā un kā dokuments, ar vietu navigācijā un paziņojumu pirmajā pieslēgšanās reizē. Plāns, 27 nodaļas un funkciju saraksts «realizēts / plānots»: [USER-GUIDE.md](USER-GUIDE.md). Kods nav sākts.
- Konstatēts: RouteMaster un RouteCheck instrukcijas ir atsevišķas un daļēji novecojušas, RouteMap Studio pamācības nav, un šis dokumentos nebija aprakstīts.
- Salabots: plāns, pārņemšanas tabula, aprobāciju lapa un README kalibrēšanu un simulēto režģi vēl sauca par nākamo darbu vai atsevišķu zaru, lai gan tie ir testa vidē; stāvokļa lapā bija veca dzinēja un rīka versija; arhitektūrā nebija laika plāna un printera testa lapu.
- Kods, versija un testa vide nav mainīta; testi nav palaisti. Pārbaudītas dokumentu saites.

## 2026-12-26 · V5.19.0, devītā testa versija — karte kustas lapā

Dzinējs 0.27.0. Pēc īpašnieka piezīmes pirms aprobācijas. Publiski paliek 5.18.0.

- Velkot vairs nekustas visa drukas lapa. Lapa, virsraksts un tabula stāv; karte, režģis, tā numuri un punkti rāmī iet līdzi pelei vai pirkstam, un atlaižot nekas nepārlec.
- Mērogu maina peles rullītis virs kartes (vieta zem peles paliek), pogas − un + blakus mērogam vai divi pirksti, kad ieslēgts «Vilkt ar pirkstu». Mērogi ir tikai apaļi (1:10 000, 1:12 500 …); režģa solis mainās līdzi kā izvēlnē.
- Virs lapas malām rullītis karti nemaina. Telefona platumā, kur ritinās visa lapa, vajag Ctrl + rullīti.
- Ar simulēto režģi lapai der viens mērogs, tāpēc tālummaiņa to pasaka un neko nemaina.
- **Saglabāt vai tikai šai izdrukai.** Ar roku mainīta vieta un mērogs projektu nemaina: PDF ir tāds, kā redz lapā, un virs lapas ir jautājums. «Saglabāt kartē» to ieraksta drukas iestatījumā un sadaļā «Karte» parāda to pašu vietu un mērogu (ar roku izvēlēts uzdevuma mērogs mainās tikai no dalībnieka lapas). «Nē, tikai šai izdrukai» jautājumu noņem. Nesaglabātais paliek, pārejot uz citu sadaļu, bet ne pēc lapas pārlādes. Citu drukas iestatījumu maiņa to nesaglabā netīšām.
- **Slēdzis «Kustināt: Karti / Lapu».** «Lapu»: rullītis, vilkšana, − / + un bultiņas kustina un palielina visu lapu tikai ekrānā, izdruka nemainās; «Ietilpināt lapu logā» atjauno skatu. Aizstāj pogu «Palielināt lapu». Palielinātā lapā karti var kustināt tālāk.
- «Atiestatīt novietojumu» atjauno arī sākuma mērogu (`extent.fromScale`).
- Velkot jaunus kartes gabalus nelādē: mala, kas iebrauc rāmī, aizpildās pēc atlaišanas. Līdz tam redzama iepriekšējā karte.
- Tests: `map-print-hand`; sava karte ar simulētu režģi – `map-grid-area`.

## 2026-12-26 · V5.19.0, astotā testa versija — režģis savā kartē

Dzinējs 0.26.0. Pēc īpašnieka piezīmēm aprobācijā. Publiski paliek 5.18.0.

- **Režģa laukums.** «Režģis» → «Nogriezt lieko režģi» (arī «Noformējums»): sarkanu kasti ar 8 rokturiem pavelk līdz kartes malām. Ārpus tās nav ne īstā, ne simulētā režģa: ne Studio, ne drukā, ne dalībnieka kartē. Numuri ir kastes ārpusē. Glabājas `source.calibration.gridArea`, shēmas numurs nemainās; kalibrējot vēlreiz, laukums paliek.
- **Kāpēc režģis atšķīrās no tiešsaistes kartes.** Projekcija un līniju aprēķins ir tie paši, kas publiskajā 5.18.0. Atšķirību radīja kalibrēšana: no četriem punktiem tā bija afīna un drīkstēja karti sašķiebt, tāpēc neprecīzi klikšķi salieca režģi. Īpašnieka attēlā horizontālās līnijas pa labi cēlās, kaut tur tām jākrīt par 0,14°.
- Tagad jauna kalibrēšana ir pagrieziens ar savu mērogu platumā un augstumā (`calibration.fit: 'straight'`). Afīno izvēlas tikai tad, ja punkti šķiebumu pierāda (F tests, 1 %).
- Agrāk saglabātas kalibrēšanas nemainās, lai izdotās kartes un kartītes paliktu tādas pašas. Lai režģi iztaisnotu, karti vēlreiz saglabā kalibrēšanas panelī.
- **Druka bez punktiem.** 5.19.477 to labi darīja tikai tad, ja tiešsaistes karte bija pabīdīta: skatu saglabā pēc kustības. Tagad nepakustinātai kartei drukā to pašu vidu, ko tā rāda atverot, un bez punktiem teritorijas izvēlē ir «Kartes vidus». Tests `map-print-plain`.
- Publiskajā 5.18.0 ir tā pati afīnā kalibrēšana; labojums tur nonāks tikai ar nākamo publisko versiju.
- Testi: `map-grid-area`, `map-grid-truth`; dzinējā `geo/calibration.test.js`, druka un kaste pārlūkā.

## 2026-12-26 · V5.19.0, septītā testa versija — druka bez punktiem

Dzinējs 0.25.1. Pēc īpašnieka piezīmes aprobācijā. Publiski paliek 5.18.0.

- **Kļūda:** drukas teritorija pēc noklusējuma ir «Maršruts», tāpēc karti bez punktiem vai bez maršruta nevarēja izdrukāt («Nav ko drukāt»).
- Tagad bez maršruta lapas vidū ir visi punkti; bez punktiem savas kartes vidus, bet tiešsaistes kartei pēdējais skats. «Ietilpināt lapā» savai kartei bez punktiem parāda to visu.
- Paziņojums «Nav ko drukāt» paliek tikai tiešsaistes kartei, kas redaktorā vēl nav atvērta.
- Izslēdzot īstās koordinātas, esošie drukas iestatījumi pāriet uz kartes īsto mērogu.
- Testi: `print.test.js`, `map-under` (druka un PDF bez punktiem).

## 2026-12-26 · V5.19.0, sestā testa versija — savas kartes maiņa darba laikā

Dzinējs 0.25.0. Pēc īpašnieka piezīmes aprobācijā. Publiski paliek 5.18.0.

- **«Mainīt karti»** rīkjoslā; telefonā logā «Slāņi». Punkti, maršruti, noformējums un zonas paliek, `id` nemainās, un visu atsauc ar vienu soli.
- **Tā pati lapa, cits fails:** kalibrēšana un vietas pārrēķinātas uz jauno izšķirtspēju. Failu ar citām malu attiecībām nepieņem.
- **Cita karte:** jauno karti vispirms saskaņo ar tiešsaistes karti, un punkti paliek savās vietās dabā. Ja kāds punkts būtu ārpus jaunās kartes, nekas nemainās un punkti ir nosaukti.
- **Cita saglabāta karte:** ja tā jau ir kalibrēta, saskaņot nevajag. Tā nomaina karti arī tad, kad jauno kalibrē ar koordinātām.
- No nekalibrētas kartes punktus uz citu karti pārnest nevar; to pasaka uzreiz. Projektā bez punktiem der jebkura karte, un kalibrēšanu piedāvā uzreiz.
- Vecajā kartē iedrukātais mācību režģis uz citu karti neiet līdzi: tur atkal ir parastais LKS-92 režģis.
- Neizdarīts: tiešsaistes kartes projektu par savas kartes projektu ar šo pogu nepārveido. To var ar «Ņemt no faila vai citas kartes».
- Testi: `map-replace`, dzinējā `replace-source.test.js`; `map-under` papildināts.

## 2026-12-26 · V5.19.0, piektā testa versija — tiešsaistes karte zem savas, iedrukātais režģis

Dzinējs 0.24.0. Viss pēc īpašnieka piezīmēm aprobācijā. Publiski paliek 5.18.0.

- **Tiešsaistes karte zem savas kalibrētās kartes.** Poga «Slāņi»: ieslēgt, izvēlēties karti, mainīt savas kartes redzamību 0–100 %. Pēc kalibrēšanas tā ieslēdzas pati ar to karti, pēc kuras saskaņoja. Tas ir tikai Studio skats (`view.under`): redakciju neveido un dalībniekam vai drukā nenonāk. Punkti, režģis un mērogs paliek savas kartes telpā.
- **Īstās koordinātas var izslēgt**, ja kartē jau ir iedrukāts mācību režģis: norāda vienu krustpunktu un tā numurus, piemēram, 25 un 41. Dzinējs numurus un līnijas virsū neliek; koordinātas un posmus rēķina pēc kartes numuriem. Datos tas ir jau esošais `grid: { type: 'none', simulation }`, tāpēc shēma nemainās. Krustpunktam nav jābūt uz īstās LKS-92 kilometra līnijas. Pieņem, ka iedrukātais režģis nav pagriezts pret LKS-92.
- **Kļūda:** savai kartei režģa līnijas bija zem attēla, tāpēc redzami bija tikai numuri. Attēls tagad ir savā līmenī zem režģa.
- **Noformējums bez punktiem:** pogas «Režģis» un «Slāņi», punktu krāsas un izmērs; formu izvēlas, kad ir punkti.
- **Kļūda:** joslā «Kartē vēl nav punktu» bija lieks uzraksts «false».
- Testi: jauns `map-under`, papildināts `map-calibrate`; dzinējā vietu sakritība un režģa līmenis.

## 2026-12-26 · V5.19.0, ceturtā testa versija — sarkans kursors uz visām kartēm

Dzinējs 0.23.1. Īpašnieka prasība: uz kartēm visur sarkans kursors, arī kalibrējot. Agrāk tas bija tikai Studio kartes stilā, tāpēc kalibrēšanas un mēroga logā, RouteWrite kartē un instrumentiem to nebija. Tagad to dod dzinējs visām kartēm: roka, satverta roka, rādītājs un krustiņš, kur klikšķis liek punktu. Jauns `tests/map-cursor.cjs`. Publiski paliek 5.18.0.

## 2026-12-26 · V5.19.0, trešā testa versija — printera testa lapas

Dzinējs 0.23.0. Iemesls: īpašnieks konstatēja, ka drukas daļā nav lapu mērīšanai, tāpēc printeri nevar iestatīt. Repozitoriju vēsturē tādu lapu nebija; īpašnieks atsūtīja savu «Drukas mēroga pārbaude, A4 ainava», un 1. lapa ir pēc tās. Publiski paliek 5.18.0.

- Poga «Printera testa lapas» ir drukas daļā (arī pirms ir drukas iestatījumi un nekalibrētai kartei) un RouteMap sākumā. Karti nevajag, kartes dati nemainās.
- 1. lapa: H 200 mm, V 100 mm, K40, K20, diagonāle 113,1 mm, mērījumu tabula un printera lauki. A4 stāvus H ir 170 mm, jo 200 mm neietilpst. 2. lapa: 40 mm režģis koordinātu noteicējam, mērogu joslas, līniju biezumi, toņi un lapas stūri.
- A4 un A3, guļus un stāvus, latviešu un angļu valodā; drukas daļā lapa jau ir tā pati, kas kartei.
- Logā ieraksta izmērīto. Atbilde: printeris drukā pareizi, kādus procentus iestatīt, platums un augstums atšķiras dažādi, vai kurš mērs jāizmēra vēlreiz. Pieļaujamā novirze ir 0,5 %, bet ne mazāk par 0,5 mm.
- Lapas iet pa to pašu PDF ceļu kā kartes, tāpēc mērījums attiecas arī uz tām. Mērījumus nesaglabā, un procentus kartei nepieliek: tos iestata printera logā.
- Testi: dzinējam `printer-test`, šeit jauns `map-printer-test`. Nav pārbaudīts: īsts printeris un papīrs, Firefox, Safari, īsts telefons.

## 2026-12-26 · V5.19.0, otrā testa versija — kalibrēšanas veida izvēle un kājene

Dzinējs 0.22.0. Iemesls: īpašnieks aprobācijā konstatēja, ka pēc savas kartes ielikšanas Studio prasa koordinātas, bet saskaņošana ar tiešsaistes karti nav pamanāma. Publiski paliek 5.18.0.

- Pēc savas kartes ielikšanas kartes vidū uzreiz ir izvēle «Kā kalibrēt karti?»: **Abas kartes blakus** (Misija, dalīts ekrāns), **Pa vienai kartei** (VK2: vispirms visi punkti savā, tad tie paši tiešsaistes kartē) un **Ar koordinātām** (manuāli, kā līdz šim). Turpat «Noteikt tikai mērogu» un «Vēlāk».
- Veidu var mainīt jebkurā brīdī, arī darba vidū; punkti nepazūd, arī tie, kam otras kartes vietas vēl nav.
- «Pa vienai kartei» ir trīs soļi ar numuriem; otrajā solī mazā savas kartes daļa rāda meklējamo punktu, un pēc pēdējā punkta pārklājums atveras pats.
- Norāde par nākamo darbību un karte, kurā jāklikšķina, ir izceltas. Kad punktu pietiek, galvenā poga ir «Savienot kartes».
- RouteMap sākumā, sarakstos un datorā arī darba skatā ir tā pati kājene, kas citiem Route rīkiem. Telefonā un zemā logā darba skatā tās nav, lai paliek vieta kartei.
- Pārbaudot atrasts un salabots: mazā karte bija zem tiešsaistes kartes; ātrs otrs pieskāriens pietuvināja pārklājumu; pēc izvēles kartītes panelis palika aizvērts; pārklājums telefonā neietilpa skatā.
- Testi: dzinējam trīs jauni, `map-calibrate` papildināts; esošie `map-mgrs` un `map-to-grade` tagad vispirms izvēlas «Ar koordinātām».

## 2026-12-26 · V5.19.0 — RouteMap Studio pamatfunkcijas (testa vidē, gaida aprobāciju)

Dzinējs 0.21.0. Testa vidē kopš 2026-12-26 kā 5.19.469 (`36432b1`, PR 93; dzinējs PR 47); publiski paliek 5.18.0. Pilns stāvoklis un nākamais solis: [STUDIO-STATUS.md](STUDIO-STATUS.md); datu formāts: [ROUTEMAP-MODEL.md](ROUTEMAP-MODEL.md).

- Savas kartes piesaiste: saskaņošana ar tiešsaistes karti, neatkarīgi pārbaudes punkti, RMSE, lielākā kļūda un maināma robeža (10 m), kas tikai brīdina. Atsevišķi karte tikai ar mērogu, bez koordinātām.
- Imports: fails, nomešana ar peli, https adrese, PDF lapa ar priekšskatījumu.
- Simulētais mācību režģis no jau gatavajiem zariem.
- Maršruta plānotājs: tempi, pauzes, soļi, starts, «finišā līdz», zonas, GPX, laika tabula. Punktus un maršrutus var ņemt no V1, V2 un GPX failiem vai citas saglabātas kartes.
- Atrasts un salabots: mēroga logā pēc pirmā nogriežņa parādījās garuma lauks, un attēls starp klikšķiem nobīdījās. Tāpēc arī `map-calibrate` reizēm neizdevās.
- Shēmas: v4 simulētais režģis, v5 tikai mērogs, v6 plāns un zonas. Agrākas kartes nemainās.
- Testi: jauni `map-calibrate`, `map-plan`; pārējie ir uzskaitīti stāvokļa lapā. Nav pārbaudīts: Firefox, WebKit, īsts telefons, īsti skenējumi, īsti karšu serveri, papīrs.

## 2026-12-26 · Route saimes attīstības plāns (tikai dokumentācija)

- Īpašnieka jaunais koncepts: Route ir neatkarīga platforma; Virtual Compass V2 vairs nav atsevišķs nākotnes produkts, tā tāfele pāriet uz RouteDemo, instrumenti uz RouteTools; jauns modulis ir arī RouteAction. Misija un VK2 paliek neatkarīgi avoti.
- Jauni dokumenti: [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md) (vienīgais spēkā esošais plāns), [ROUTE-TAKEOVER.md](ROUTE-TAKEOVER.md), [LEARNING-MATERIALS.md](LEARNING-MATERIALS.md), [ROUTE-DATA-CONTRACTS.md](ROUTE-DATA-CONTRACTS.md), [ROUTEDEMO-ROUTETOOLS.md](ROUTEDEMO-ROUTETOOLS.md). [ROUTEGO-ROUTELAB.md](ROUTEGO-ROUTELAB.md) pārrakstīts; pārējās atsauces saskaņotas.
- Konstatēts: kalibrēšanas commit uzliekas uz 5.18.0 un dzinēja 0.20.4 bez simulētā režģa (tikai teksta savietojamība, bez būves un testiem). Četrām mācību tēmām saturs Git nav: agrākās lapas ir nepublicētajā CADET.LV vietnē.
- Kods, versija, `engine.lock.json`, testa un publiskā vide nav mainīta. Testi nav palaisti; pārbaudītas dokumentu saites.
- Īpašnieka lēmumi pēc apskates: kalibrēšana pirms simulētā režģa, mērķis līdz 10 m neatkarīgajos pārbaudes punktos, robeža konfigurējama, mēroga kalibrēšana atsevišķi, viss kopīgajā dzinējā. Uzdevums: [ROUTEMAP-CALIBRATION.md](ROUTEMAP-CALIBRATION.md). Programmēšana nav sākta.
- Konstatēts: esošais `residualM` ir lielākā kļūda, nevis RMSE; neatkarīgu pārbaudes punktu nav nevienā avotā; VK2 kļūda ir Web Mercator vienībās, nevis metros dabā.
- Īpašnieka precizējums: 10 m attiecas uz katru pārbaudes punktu, papildus rāda kopējo RMSE un lielāko kļūdu. Vecās Mozello lapas ir nelietojami prototipi, tās nepārņem un nemeklē; trūkstošās četras tēmas izstrādā RouteDemo un RouteLab posmā.

## 2026-12-26 · V5.18.0 — publicēts, aprobācijas posms noslēgts

- **Publicēts** <https://routemaster.cadet-latvia.workers.dev>: commit `2fb8df7`, tags `v5.18.0`, dzinējs 0.20.4, publiskais Apps Script V12. Vecā adrese paliek ar V5.13.3 kā atgriešanās ceļš.
- Pilnais komplekts vienā palaišanā sekmīgs uz `15d6286` ([51856516949](https://github.com/cadet-tools/RouteMaster/actions/runs/51856516949)); pēc tā mainīta tikai publicēšanas konfigurācija un dokumentācija. Publiskajā adresē faili sakrīt ar būvi, iziet `map-to-grade`, `activity-modes` un `sync-devices` ar imitētu serveri un Google ([51859928977](https://github.com/cadet-tools/RouteMaster/actions/runs/51859928977)).
- Dokumentācija sakārtota pēc faktiskā stāvokļa: [AGENTS.md](../AGENTS.md) ir ieejas punkts, vecie dokumenti ir [arhīvā](archive/README.md).
- Nav pārbaudīts: īsta Google pieteikšanās jaunajā adresē, īsts telefons tajā, atgriešanās ar darbplūsmu uz agrāku tagu.
- Nākamais posms tolaik: [RouteGo un RouteLab](ROUTEGO-ROUTELAB.md); aizstāts ar [attīstības plānu](ROUTE-ROADMAP.md).

Labojumi:

- 27C, RouteWrite «Pārbaudīt kopsavilkumu»: kopsavilkuma pieprasījums lietoja darba sūtīšanas kļūdas tekstu, tāpēc rādīja «Neizdevās nosūtīt», un pēc veiksmīgas saņemšanas to nenoņēma. Tagad pārbaudei ir savs paziņojums (darbs ir iesniegts; kas notika ar pārbaudi), un veiksmīga atbilde noņem iepriekšējos. Pārbaude darbu nesūta; vienlaikus notiek tikai viena sūtīšana un viena pārbaude.
- Detalizētais kopsavilkums, posmi: kļūdu un neaizpildīto skaits bija pareizs, bet atbildes pielaidē pazuda, ja posmā bija arī kļūda. Tagad birkas rāda visu, un to summa atbilst rindām (`scripts/result-groups.mjs`).
- A16: kopsavilkums, kas saņemts no servera pirms V12, pēc V12 izvietošanas pats uzzina gala vērtējuma stāvokli.
- Metodiskie skaidrojumi: teksti un piemēri salīdzināti ar vērtēšanas kodu (`fbCode`); faktu kļūdu nav, teksti nav mainīti. Zināms ierobežojums: ja punkts ir ļoti tuvu kilometru līnijai un neliela novirze to pārceļ blakus kvadrātā, atbildi rāda kā kļūdu X vai Y daļā, nevis kā neprecizitāti. Punktus tas nemaina.
- Nodarbību statusi: atšķirīgie stāvokļi piederēja divām dažādām kartītēm, defekta nav (īpašnieka apstiprinājums).
- Serveris nav mainīts: `Code.gs` paliek V12, klients strādā ar V9–V12. Testi: `result-status` (27C, posmu birkas, pāreja uz V12).

## 2026-12-25 · V5.17.0 — Aprobācija 27A un 27B: A10–A16 un B01 (tikai testa vidē)

- A14, A15, B01 (viens risinājums): dati neaizpildītos laukus jau šķīra, bet skati visu bez punktiem rādīja kā kļūdu. Tagad `scripts/result-groups.mjs` un RouteMaster rezultātu tabula tos rāda atsevišķi un pelēkus: RouteWrite īsajā un detalizētajā kopsavilkumā, joslās, sadaļā «Kur jāpārbauda», RouteCheck pārskatā, drukā, CSV un RouteCards simulācijā. Neprecīzās atbildes vairs nav pieskaitītas kļūdām arī drukā un CSV. Punkti un servera vērtēšana nav mainīta; agrākie rezultāti rādās pareizi bez pārrēķina.
- A16: dalībnieks redz, vai ir tikai automātiskais kopsavilkums, gala vērtējums gaida vadītāju vai ir apstiprināts. Apstiprinājums līdz šim palika tikai vadītāja ierīcē, tāpēc attālinātam darbam vajag Apps Script V12 (`grade.final`; sagatavots, nav izvietots, [APPS-SCRIPT.md](APPS-SCRIPT.md)). Ar V11 viss strādā, un teksts neapgalvo to, ko serveris nezina. Kopsavilkumu izsniegšanas laiks nav mainīts. Klātienē stāvokli nes rezultāta QR vai kods (stāvoklis izsniegšanas brīdī).
- A10, A12: dzinējs 0.20.4: fokusa rāmis tikai tastatūrai, kompasa bāzes un skalas bloķēšana. A11: sākuma ekrāns starp «Esmu gatavs — sākt» un darbu. A13: kompasa mēroga paziņojums augšā pa vidu 7 s katrā atvēršanas reizē.
- B02 un B03 īpašnieks svītroja: godīgas izpildes skaitītāji un metodiskie teksti nav mainīti.
- Pilnā regresija atrada divas kļūmes, abas izlabotas. Garš grupas nosaukums RouteCards lapā paplašināja 320 px telefona skatu. Kopš V5.16.1 (A9) grupā izveidotai nodarbībai pēc publicēšanas vairs nevarēja labot pareizās atbildes, pielaides un punktus; tagad atkal var (`scripts/own-session.mjs`).
- Divi testi (`write-map-choice`, `write-start-boot`) GitHub vidē prasīja instrumentus, kuru aizvietotājdzinējam nav. Tur tagad izlaiž tikai instrumentu un flīžu pārbaudes un to pasaka; ar īsto dzinēju tās palaiž lokāli.
- Testi: `result-status`, `write-start-boot`, `write-map-panel`, `apps-script` (V12). Nav pārbaudīts: īsts telefons, īsta LVM karte, īstais Apps Script ar V12.

## 2026-12-25 · V5.16.1 — Aprobācija 27A, A9: publicēta attālinātā nodarbība atvērās klātienes skatā (tikai testa vidē)

- Cēlonis: kartīte, kas izveidota uzreiz aktivitātes grupai («Jauna kartīte» vai karte no RouteMap), ir viens ieraksts bez `cardId`. Grupu saraksts, bibliotēka un ziņas panelis nodarbības atrod tikai pēc `cardId`. Tāpēc pēc publicēšanas rādījās vecais klātienes skats «Sākt laiku un rādīt QR», bet dati bija pareizi. Tas skāra arī klātieni, un pirms V5.16.0 to varēja sasniegt ar «Jauna kartīte».
- Labojums: publicējot tāda nodarbība iegūst savu bibliotēkas kartīti (`toolOwnToCard`). Nodarbības ID, publikācija, atslēgas, saite, kodi un darbi nemainās. Kartītes ID izriet no nodarbības ID, tāpēc divas sinhronizētas ierīces izveido vienu un to pašu.
- Jau publicētas nodarbības salabo, atverot RouteCards (`toolRepairOwnSessions`). Ja kļūdainajā skatā attālinātam uzdevumam iestatīts kopīgs sākuma laiks, to noņem.
- Attālinātai grupai kopīgu laiku vairs nevar sākt. Tās pašas kartītes došana tai pašai grupai atver esošo nodarbību.
- Tests `own-session`: sešas kombinācijas (klātiene, kopīga saite, individuālas saites; fiziska un interaktīva karte), pārlāde, abi ceļi, agrāk publicēta nodarbība, otra grupa. Bez labojuma tas atkārto A9.

## 2026-12-25 · V5.16.0 — Aprobācija 27: no aktivitātes grupas uz karti un atpakaļ, 1.–6. punkta apvienošana (tikai testa vidē)

- Aktivitātes grupā var izmantot esošu vai jaunu kartīti un esošu vai jaunu RouteMap karti. Aktivitāte un grupa ceļo adresē, tāpēc no kartes izveidotā kartīte uzreiz pieder šai grupai. Ceļš, kas sākas RouteMap, nav mainīts.
- 6. punkts: zaļais paziņojums un teksts «Šai grupai vēl nav kartītes» bija pretruna, nevis paredzēts stāvoklis. Teksts neņēma vērā izvēlēto kartīti. Tagad redzami trīs stāvokļi: kartīte izvēlēta (uzdevums vēl jāsagatavo), uzdevums sagatavots un vēl nav sākts, sākts.
- Pie uzdevumiem ar karti RouteMaster rāda kartes veidu.
- RouteMap puse: grupas nosaukums visās lapās, «Izmantot šai grupai» karšu sarakstā, atpakaļsaites uz grupu.
- 5. punkts, RouteMap daļa: režģi izslēdzot un atkal ieslēdzot, dalībniekam tas palika izslēgts. Tagad ieslēdzas līdzi; vecākām kartēm ir poga «Rādīt režģi dalībniekam».
- 3. punkts: dzinējs 0.20.3. Ielādes laikā tuvinot, atceltās flīzes palika uzskaitē kā gaidāmas, tāpēc «Ielādē karti…» nepazuda. Daļējai ielādei ir savs paziņojums.
- 4. punkts: jauns drukas iestatījums seko redaktora slāņiem; ja karte drukai lieto savus, tas ir pateikts virs lapas.
- Tests: `map-context`, `map-group`, `routemap-print-ui`.

## 2026-12-24 — Aprobācija 27, 2. un 5. punkts: kartes veids un koordinātu noteicēja režģis (tikai testa vidē)

- 2. punkta cēlonis: kartītei no RouteMap nav `mapUse`, un RouteCards to visur nolasīja kā fizisku karti. Tagad `toolMapKind` šādai kartītei atdod tukšu vērtību, ekrānā ir «nav izvēlēta», un pirms publicēšanas jāizvēlas fiziska vai interaktīva karte (vērtēšanas lapā vai pie grupas lapā «Uzdevumu sākšana»). Izvēle klātienē un attālināti ir viena un tā pati; jau izvēlēto rāda un ļauj mainīt līdz publicēšanai. Jauna datu lauka nav. Jau publicētie uzdevumi, pārkārtojumi un kartītes bez RouteMap kartes nemainās; vecam nepublicētam melnrakstam no RouteMap izvēli prasīs.
- 5. punkta ķēde: RouteMap redaktorā režģi izslēdzot (`Bez režģa`), izslēdzas arī `participantView.grid`, bet, ieslēdzot atpakaļ, tas palika izslēgts. Šo vērtību iesaldē publicētā versija, un RouteCards to pārņem sākuma izvēlē `mapUse.show.grid`; RouteWrite tad saņem `grid: none`. Redaktoru labo RouteMap pavediens. RouteCards brīdinājums tagad nosauc cēloni un ar pogu «Rādīt režģi dalībniekam» to novērš arī jau publicētai kartes versijai. Validācija nav atslēgta.
- Testi: `write-map-choice` (arī paslēpta režģa ceļš līdz noteicējam RouteWrite), `activity-modes` (sešas kombinācijas: klātienē, kopīga saite, kodi × fiziska, interaktīva), `map-flow`, `map-to-grade`, `map-remote`, `card-prepare`, `intake-recovery`, `layout-zoom`, `map-nav`. Dzinējs 0.20.2, Chromium. Nav pārbaudīts: īsts telefons, īsta LVM karte.

## 2026-12-24 — testa vide atbildēja 429: mazāks pārbaužu patēriņš

- Ap 15:15 UTC vide sāka atbildēt 429 uz visu. Ticamākais cēlonis: Cloudflare bezmaksas dienas limitu iztērēja pašu tiešsaistes pārbaudes (14 izvietošanas dienā). Cloudflare panelī tas nav apskatīts.
- Lokāli mērīts: seši pārlūka testi kopā 1672 pieprasījumi, agrāk vismaz 13 551 (divi testi tajā mērījumā nepaspēja beigties). `smoke.mjs`: 466, nav mainīts. Pārbaudes nav izņemtas; sk. [TEST-ENV.md](TEST-ENV.md).
- Lietotne nav mainīta. Tiešsaistē labojums vēl nav palaists: jāgaida limita atjaunošanās 00:00 UTC.

## 2026-12-24 — simulētais mācību režģis: RouteCards, RouteCheck un RouteMaster (atsevišķā zarā, nav testa vidē)

- Kartīte no RouteMap ar simulētu režģi nodod uzdevumam tikai abus mērogus (`sim`), arī papīra kartei; rezultātā paliek tas pats. Apzīmējums «Simulēts mācību režģis 1:25 000» un «1 km kartē = 200 m dabā» ir kartītē, vērtēšanas un sākšanas lapā, prezentācijā, RouteCheck (arī drukā), RouteMaster sarakstos un CSV. CSV kolonna «Režģis» ir tikai tad, ja izlasē ir simulēts darbs.
- Ja kartītei uzliek citu mērogu nekā simulētajam režģim, lapa par to brīdina. Koordinātu noteicēja brīdinājums rēķina ar simulēto režģa soli.
- `Code.gs` un vērtēšanas formulas nav mainītas. Reizinātāja kodā nav: `sim-grid-flow` pārbauda divus mērogu pārus.
- Testi: `sim-grid-flow` (klātienē, parasta un simulēta kartīte), `sim-grid-remote` (attālināti, digitāla karte, īstais Code.gs atmiņā). `sim-grid-path` iziet visu ceļu no Studio līdz rezultātam un pārrēķina koordinātas, leņķus un attālumus; tam vajag dzinēju ar simulāciju, ar imitāciju tas tiek izlaists. Ar priekšlaidienu 0.21.0-rc1 iziet arī pārējie karšu testi. `engine.lock.json` paliek 0.20.2. Druka uz papīra un īsts tālrunis nav pārbaudīti.
- Produkcijā un testa vidē nekas nav publicēts.

## 2026-12-24 — simulētais mācību režģis: RouteWrite daļa (atsevišķā zarā, testa vidē nav)

- Dalībnieks visās darba lapās un rezultātā redz simulācijas zīmi, arī ar papīra karti (attālināti izsniegtam rezultātam mērogu pieliek ierīce, jo serveris to nezina); kartē arī ekrāna mērogs ir simulētajā sistēmā. Uzdevums bez `sim` izskatās kā līdz šim.
- Karti ar citu simulāciju nekā uzdevumā RouteWrite atsaka. Pārbaudes: `write-simulation` un `write-map-panel` daļa `simulated`.
- Ar dzinēja 0.21.0 priekšlaidienu pārbaudīts: izdomātie numuri stāv pareizajās līnijās, un lineāls, kompasa mala un koordinātu noteicējs ir tieši 5 reizes mazāki nekā īstajā 1:25 000 kartē tajā pašā skatā. Dzinēju bez simulācijas atbalsta (0.20.2) RouteWrite simulētai kartei atsaka. Ar gala laidienu, īstu karti un telefonā nav pārbaudīts.

## 2026-12-24 · V5.15.0 — atkārtotās aprobācijas 23 punktu apvienošana (tikai testa vidē)

- Apvienots: sinhronizācija un e-pasts (1., 18.), dzinējs 0.20.2 (2., 3., 5.), RouteMap Studio (4., 6.–8.), druka (9.–17.), RouteMaster (19., 21.), RouteWrite (20., 21.). Versija 5.15.0: savietojamas jaunas funkcijas; QR un servera formāts nemainās, `Code.gs` nav mainīts.
- RouteMap Studio: vietas meklēšanas adata, «Rādīt maršrutu», «Rādīt kartē», slēdzis simbolu mērogošanai kopā ar karti (`map.project` v3), koordinātu sistēmas noteikumi nodošanā. Navigācija: saite «RouteMaster» galvenē un telefona joslā, visas sadaļas redzamas 360 px platumā, valodas poga darbojas. Testi `map-nav`, `map-mgrs`.
- Simulētais mācību režģis nav ieviests: īpašnieks vispirms saskaņo konceptu.
- Pilnā regresija pēc apvienošanas atrada un ir izlabots: izdotas kartes skatā zemā logā (telefons guļus, 200 % tālummaiņa) cilnes izgāja ārpus lapas, tagad tās ritina savā joslā; poga «Saņemt» vairs nepazūd bez atbildes, ja tajā brīdī fonā pieņem citu darbu, bet sagaida to. Testa `start-stopped` kļūda (RouteMaster pats atver saņemto incidentu, un tests tajā brīdī gāja uz citu lapu) izlabota testā. `write-map-panel` daļa `loading` ar dzinēja imitāciju tiek izlaista, jo imitācija flīzes neielādē; ar īsto dzinēju tā iziet.
- Produkcijā nekas nav publicēts.

## 2026-12-24 — aprobācijas V5.14.365 1. un 18. punkts: sinhronizācija un e-pasta piedāvājums

- Cēlonis 1. punktam: ierīce glabāja tikai pēdējās sinhronizācijas kontrolsummas, tāpēc divas neatkarīgas vadītāja izmaiņas nevarēja atšķirt no strīda, un vienīgā izeja bija aizstāt visu darba vidi.
- Tagad ir trīspusēja apvienošana ar pēdējo kopīgo stāvokli (`apps/master/merge.js`), jautājums tikai par vienu un to pašu ierakstu un atjaunojamas versijas pirms aizstāšanas. Drive datnes formāts un Google pieslēgšanās nav mainīta. Sk. [ARCHITECTURE.md](ARCHITECTURE.md).
- Pēc Google pieslēgšanās vienu reizi piedāvā e-pasta paziņojumus («Pieslēgt» / «Vēlāk»); ja adrese jau savienota, nerāda.
- Testi: `sync-merge` (noteikumi un 400 nejauši gadījumi), `sync-devices` (divas ierīces, arī «12» un «32»), `notices-devices`, `wipe-all`. Google visur imitēts. Īsts Google konts ar divām ierīcēm vēl jāpārbauda ar roku.
- Ierobežojums: kamēr RouteCards vai RouteCheck ir atvērts, tas otras ierīces izmaiņas neielādē; apvienošana notiek, atgriežoties RouteMaster.

## 2026-12-24 — atkārtotās praktiskās aprobācijas 23 punkti: RouteWrite daļa (tikai testa vidē)

- 20. punkts: rezultāta īsā koda lauks telefonā pēc katras zīmes zaudēja fokusu. Cēlonis: lapa mainās katru sekundi (laika skaitītājs pie QR), un lauku tad zīmēja no jauna, jo salīdzināja arī ierakstīto tekstu. Tagad lauks paliek tas pats; ja lapu tiešām zīmē no jauna, kods, fokuss un kursora vieta atgriežas. Kodu un piekļuves darbība nav mainīta.
- 20. punkts, vadītāja atļaujas koda lauks (apturēts darbs un labošanas pieprasījums): katra lapas pārzīmēšana to iztukšoja, un «Ievadīt» saņēma tukšu kodu. Tagad pēc pārzīmēšanas atgriežas tas pats lauks ar kodu, fokusu, kursoru un kļūdas paziņojumu. Kļūda atkārtota ar veco būvi; `write-stopped-code` un `intake-recovery` tagad pārzīmē lapu koda ievades vidū.
- 21. punkts, dalībnieka puse: apturētā darbā arī klātienē ir poga «Iesniegt darbu» ar apstiprinājumu. Iesniedz saglabātās atbildes; labot un mērīt vairs nevar arī pēc pārlādes; incidents un pārkāpumi paliek. Jauna datu lauka nav, ir tikai ieraksts žurnālā.
- 4. punkts, RouteWrite daļa: kartes stūrī vienmēr rakstīts «Koordinātas: LKS-92»; agrāk publicētam uzdevumam ar MGRS režģi nosauktas abas sistēmas.
- 2., 3. un 5. punkts, RouteWrite daļa: noņemts otrs paziņojums par flīžu kļūdu, jo ielādi, kļūdu un atkārtošanu rāda dzinējs; pievienots paziņojums par kartē iedrukāto režģi. Pārbaudīts ar dzinēju 0.20.0: visas `write-map-panel` daļas Chromium; `loading`, `frame`, `computer`, `phone`, `fingers`, `orient` un `instruments` arī WebKit un Firefox (`tests/other-browsers/swap.cjs`). Flīzes ir atdarinātas; ar īsto LVM serveri un īstā telefonā nav pārbaudīts.
- Jauns tests `tests/write-stopped-code.cjs` (arī `ROUTE_TEST_BROWSER=webkit|firefox`). Īsts iPhone un Android nav pārbaudīts.
- `baseline/routecheck` nav mainīts. Produkcijā nekas nav publicēts.

## 2026-12-24 — atkārtotās praktiskās aprobācijas 23 punkti: RouteMaster daļa (tikai testa vidē)

- 19. punkts: pārskatā ir poga «Uzdevumu sākšana». Ja ir viens uzdevums vai kartīte, tā uzreiz atver esošo RouteCards lapu; ja vairāk, vispirms ļauj izvēlēties grupas uzdevumu vai sagatavotu kartīti (ar meklēšanu). Jauna sākšanas ceļa nav.
- 21. punkts, vadītāja puse: ja dalībnieks apturētu darbu iesniedz bez turpināšanas, rezultātos ir zīme «Iesniegts apturēts» un filtrs. Pārkāpums paliek uzskaitē, bet pats iesniegšanas ieraksts vairs netiek skaitīts kā otrs pārkāpums. RouteCards pārkāpuma lapa paskaidro, kas notiek bez atļaujas, un pasaka, ja darbs jau ir iesniegts. Datu un servera formāts nemainās.
- 4. punkts, RouteCards daļa: dalībnieka kartē ir LKS-92 režģis arī tad, ja karte publicēta ar MGRS, jo kartītes skaitļi vienmēr ir LKS-92. Agrāk izdotu uzdevumu kartes fails joprojām sakrīt ar to kontrolsummu.
- Būvē ar kartēm pārskats rāda RouteMap kā strādājošu moduli ar skaitļiem un saiti uz Studio; līdz šim tur bija «Izstrādē».
- Jauns tests `tests/start-stopped.cjs`. Produkcijā nekas nav publicēts.

## 2026-12-24 — testa videi var pieslēgt īsto Apps Script V11

- Īpašnieka lēmums: atkārtotā aprobācija notiek ar īstu, atsevišķu V11 izvietojumu, publisko V10 neaiztiek. `Code.gs` nav mainīts.
- Adresi ieraksta `test-env/server.json`; būve atsakās no publiskā servera. Jauns darbs `apps-script` pēc izvietošanas iziet ceļu ar īsto serveri. Soļi: [APPS-SCRIPT.md](APPS-SCRIPT.md).
- Pārbaudīts lokāli ar aizstājēju adresi: vietne, `activity-modes`, `notices-devices`. Ar īsto serveri vēl nav pārbaudīts.
- Drošība: testa kļūdas ziņojums publiskā Actions žurnālā izdrukāja vienu testa vides ieejas biļeti (palaidiens 51482192469). Visas vecās biļetes ir atsauktas (`TICKETS`), un testu žurnālā biļetes un frāzi tagad aizklāj.
- Īpašnieks izvietoja V11; adrese ierakstīta `test-env/server.json`. Nākamais: atkārtotā aprobācija.

## 2026-12-23 · V5.14.0 — praktiskās aprobācijas 32 punktu apvienošana (tikai testa vidē)

- Apvienoti pavedienu darbi: RouteMap Studio (2., 3., 4.), RouteCards sagatavošanas soļi, vērtēšanas apstiprināšana un izpildes veids (5.–9.), saņemšana, incidenti un žurnāls (9.–12., 15.), divu ierīču paziņojumi (13., 14.), RouteWrite karte un instrumenti (16., 17., 19., 21., 24.–28.). Piesprausts dzinējs 0.19.0 (instrumenti 17.–23., 24., 25.).
- Versija 5.14.0: savietojamas jaunas funkcijas; datu, QR un servera formāts nemainās. Code.gs nav mainīts.
- `write-map-panel` daļu `glide` tagad laiž pēc pārējām: tā skatās kustības vidū un blakus vienpadsmit pārlūkiem reizēm nokavēja.
- Gala pārbaudē atrasts: RouteCards izpildes veida stils saspieda arī RouteMaster aktivitātes formu šaurās kolonnās. Stils tagad attiecas tikai uz RouteCards bloku; `activity-modes` mēra, ka formas daļas ir pilnā platumā.
- Tajā pašā formā telefonā teksti pārklājās (rindām bija nemainīgs 46 px augstums). Rindas tagad aug līdzi tekstam; to pārbauda tas pats tests.
- Labošanas pieprasījums klātienē vairs nepazūd: par to ir paziņojums, tas gaida «Iesniegumi» → «Gaida izskatīšanu» līdz atļaujai vai termiņam, un pārskata «gaida atļauju» ved turp. Pēc «Sasaistīt un saņemt» izvēlnes skaitītāji un piezīme par nesasaistītām kartītēm mainās uzreiz. RouteCards atzīmēšanas josla vairs neaizsedz atļaujas QR. Pēc QR attēla izvēles redzams, kas jāspiež. Pārbauda `intake-recovery`.
- `write-map-panel` un dzinēja imitācija: imitācijai nav instrumentu, tāpēc tos tur nesagaida; ar īsto dzinēju pārbaudes nav mainītas.
- Testa vides pārbaude pēc izvietošanas tagad pagaida, līdz jaunā versija ir sasniegusi visus serverus.
- Produkcijā nekas nav publicēts; publicēšanu izlemj īpašnieks pēc atkārtotās praktiskās aprobācijas.

## 2026-12-23 — sinhronizācija un paziņojumi (aprobācijas 13. un 14. punkts)

- Testa vides iemesli, nevis kļūdas: e-pasta kvota tur bija 0 un Google konts izslēgts. Tagad vēstules ir vides pastkastē `/pasts`, un Google pieslēgšanās ir ieslēgta tāpat kā publiskajā versijā. Sīkāk: [TEST-ENV.md](TEST-ENV.md).
- Kā paredzēts: klātienes darbs, kas nav attālinātā aktivitātē, neveido servera notikumu, paziņojumu vai e-pastu.
- Labots `apps/master/sync.js`: ja divas atvērtas ierīces katra saņēma jaunus darbus, sinhronizācija prasīja izvēlēties versiju. Tagad saņemtos darbus, sākumus, incidentus un pieprasījumus apvieno pēc ID (`joinArrivals`). Izvēli prasa tikai tad, ja abās ierīcēs mainīts vadītāja darbs, viens ieraksts atšķiras vai ieraksts vienā ierīcē dzēsts.
- Labots `apps/family/family.js`: par darbu, kam jau ir paziņojums, pēc sinhronizācijas vairs nerodas otrs «Jauni darbi no citas ierīces». Apstiprinātā e-pasta adrese tagad ir kopā ar iesūtnēm (`inbox.mail`), tāpēc tā ir arī otrā ierīcē; vecākas versijas šo lauku ignorē.
- Jauns tests `tests/notices-devices.cjs`: dators un telefons, īstais Code.gs, imitēts Google.
- Nav pārbaudīts: īsta Google pieteikšanās, īsts telefons, vēstules piegāde īstā pastkastē.
- Nākamais: īpašnieks pieslēdzas testa vidē ar atsevišķu Google kontu.

## 2026-12-23 — praktiskās aprobācijas 9.–12. un 15. punkts: darbs nepazūd starp kodu un rezultātiem

**Atkārtotā kļūda.** Kartīte no RouteMap, nodarbība sākta RouteCards bez aktivitātes, dalībnieka darbs ievadīts ar īso kodu divas reizes. Pirmā reize izlietoja vienreizējo kodu un ielika laukā garu saiti, otrā atbildēja «Kods nav atrasts», un nākamais mēģinājums izdzēsa vienīgo darba kopiju (tā bija tikai cilnes atmiņā).

**Labots**
- `apps/master/intake.js`: koda nolasīšana un darba saglabāšana ir divi atsevišķi soļi. Nolasītais (joprojām šifrētais) saturs paliek ierīcē (`route-suite:v1:intake-kept`) līdz darbs ir saglabāts; ievadot to pašu kodu, lieto paturēto saturu. Saglabāta darba kods 48 stundas rāda «Jau saņemts». Dublikātu nav, jo saglabā tas pats RouteCheck saņēmējs.
- «Iesniegumi» rāda bloku «Saņemti, bet vēl nav pabeigti» ar iemeslu un nākamo soli. «Sasaistīt un saņemt» ar vienu pogu piesaista nodarbību jaunai vai izvēlētai klātienes aktivitātei (`linkCardFromMaster`, tas pats sasaistes kods `apps/tools/migration.js`) un saņem visus darbus, kas uz to gaidīja. Vecā sasaiste sadaļā «Dati un kopija» paliek. Garo saiti lauka vietā vairs neieliek.
- Pārlūka kļūdas numurs vairs neparādās kā «Nezināma kļūda», ja RouteCheck neatbild.
- Vienreizēju atbloķēšanas, labošanas un rezultāta kodu tajā pašā lapā var mēģināt vēlreiz, ja tā izmantošana neizdevās (`routeShortcode.provider.get`).
- RouteMaster nolasa RouteCards izvēlēto izpildes veidu (`?card=…&mode=person|remote#activities`) kā jaunās aktivitātes sākuma izvēli un brīdina, ja atvērtā aktivitāte notiek citādi.
- Izstrādātāja žurnāls: saņemšanas sākums, īsā koda rezultāts, aktivitātes un grupas atrašana, saglabāšana, paziņojums, sinhronizācija un posms, kurā saņemšana apstājās. Kodu, saišu, vārdu, atbilžu un atslēgu tur nav.

**Testi**: `tests/intake-recovery.cjs` (jauns) iet pa cilvēka ceļu: kods divreiz, cits darbs pa vidu, pārlāde, sasaiste, dublikāti, saglabāšanas kļūme un atkārtojums, incidents, atļauja un labošanas pieprasījums ar īsajiem kodiem, QR attēls, žurnāls. `tests/activity-modes.cjs` atjaunināts.

**Robežas**: ja serveris kodu izsniedz, bet atbilde pa ceļam pazūd, kods ir izlietots; dalībnieka darbs paliek viņa ierīcē, un viņš var izveidot jaunu kodu. Paturētie darbi nav rezerves kopijā un sinhronizācijā: tie pieder ierīcei, kas tos nolasīja. Nav pārbaudīts ar īstu kameru un īstu Apps Script.

## 2026-12-23 — tiešsaistes testa vide (darbojas)

- Īpašnieka lūgums: testēt, atverot pastāvīgu saiti, nevis lejupielādējot ZIP un HTML failus. Risinājums, datu nodalīšana un pieslēgšana: [TEST-ENV.md](TEST-ENV.md).
- Jauna mape `test-env/` un darbplūsma `test-env.yml`. Būves skriptam pievienots `ROUTE_TEST_SITE=1`; bez tā būve paliek kā līdz šim. Versija būves skriptā tagad ir mainīgajā `release`.
- Pārbaudīts lokāli ar īsto dzinēju 0.17.2 un testa serveri: ieeja ar frāzi, `activity-modes` (klātiene, kopīgā saite, individuālās saites, papīra un digitālā karte, īsais kods), `map-to-grade`, V2, telefona izmērs.
- Īpašnieks pieslēdza Cloudflare kontu; pirmā izvietošana ir izdevusies. Pēc katras izvietošanas darbplūsma pārbauda, ka bez frāzes neviens būves fails nav pieejams, un iziet lietotāja ceļu tiešsaistē.
- Nav pārbaudīts: īsts telefons, QR nolasīšana ar kameru, īstas karšu flīzes šajā adresē.
- Nākamais: īpašnieka pārbaude tiešsaistē.

## 2026-12-19 · V5.8.0 — posms A: rezultāti, meklēšana, kartīšu koks, arhīvs, Apps Script

**Lēmumi (lietotājs):** serveris ir Google Apps Script; vadītāja moduļi tiks sasaistīti vienā sistēmā; aktivitātes arhivē; rezultāti pa rīku blokiem ar tabulu vai pa uzdevumiem, filtri abiem; Apps Script kodu sagatavoju es, lietotājs izvieto.

**Paveikts**
- Master «Rezultāti»: rīku bloki, kopīgi filtri (meklēšana pēc vārda daļas, aktivitāte, grupa, uzdevums, līmenis, statuss, kārtošana), «Tabula» un «Pa uzdevumiem», rindā «Posmi» ar katra posma vērtību un punktiem, laiks, pārkāpumi, apstiprināšana; detaļu ielāde no RouteCheck vienā klikšķī; brīdinājums par mainītiem kritērijiem saglabāts. Aktivitātes lapā grupas rezultāti tajā pašā tabulā.
- Meklēšana un filtri: Dalībnieki, Aktivitātes, Grupas, Uzdevumi, Iesniegumi, Incidenti, Simulācijas, RouteCards «Visi uzdevumi».
- RouteCards «Visi uzdevumi» kā koks: kartīte → grupu nodarbības → pārkārtojumi.
- Aktivitātes: izveide uzreiz atver aktivitāti; esoša vai jauna grupa turpat; arhivēt / atjaunot / dzēst no arhīva ar datu kopsavilkumu un koda apstiprinājumu; nosaukums un apstiprināšana vienā skaidrā sadaļā; «Pārkārtot» no Master; paziņojumi kā īslaicīgs ziņojums ekrānā.
- Saņemtie darbi vienmēr atveras RouteCheck (arī tavā vietnē redzētā `ikU6ymeEqKQa` situācija): kopija citai grupai, trūkst RouteCheck kopijas, nav momentuzņēmuma — pārbaudīts ar kopiju lokāli; paziņojums ar iemeslu, nevis «publicē».
- «Gaida apstrādi» → «Darbi, ko šī ierīce nevar atvērt» ar trim izvēlēm un paskaidrojumu.
- Pogu rindas, kas neietilpst, kļūst par pilna platuma pogām viena zem otras visos rīkos; telefonā etiķetes lūzt.
- Apps Script serveris (`server/apps-script/Code.gs`) ar īsajiem kodiem un sagatavotu iesūtni; klienta pieslēgums `routeShortcode`; izstrādātāja panelī testa adrese un savienojuma pārbaude; instrukcija [APPS-SCRIPT.md](APPS-SCRIPT.md).

**Testi**
- `node baseline/routecheck/tests/run.cjs`: 162 sekmīgi. Būve un `node --check`: bez kļūdām. `tests/module-flow.cjs` ar Chromium: sekmīgs (jauni: `tests/apps-script.cjs`, `tests/shortcode.cjs`; atjaunināti `link-cards`, `legacy-import`, `module-flow`).
- 102 skatu audits (telefons, dators gaišā tēmā, platekrāns): nav pārplūdes, JS kļūdu, lielu ikonu; vienīgais apzināti liels — RouteWrite sākuma logo.
- Ar lietotāja kopiju lokāli (nav repozitorijā): 63 darbi tabulā, detaļas ielādētas visiem, meklēšana «ceklec» → Čekļecovs, pārkārtojums atver RouteCards «Pārkārtot darbu», aktivitātes dzēšana (9 uzdevumi, 63 rezultāti) atstāj kartītes RouteCards bez brīdinājumiem, trīs pārbaudes atvēršanas stāvokļi.

**Neatrisināts / nākamais**
- Apps Script jāizvieto lietotājam; pēc URL saņemšanas — iebūvēt un publicēt.
- Posms B: atzīmēšana vairākiem, RouteCards paziņojumi un dzēšanas logs ar datiem, paritātes saraksts; vadītāja moduļu apvienošanas pirmais solis.

## 2026-12-19 · V5.7.5 — pilns audits, izstrādātāja panelis, labojumi

**Paveikts**
- Pilns lietotāja audits (102 skati: telefons, dators, platekrāns) un trūkumu žurnāls, novērtējums, dalījuma rentabilitāte un plāns: [AUDIT-V5.7.5.md](archive/AUDIT-V5.7.5.md).
- Izstrādātāja panelis visai saimei (`apps/dev/`, publicēts kā `dev/`). Atvēršana: 5 ātri pieskārieni navigācijas pogai «Par rīku» vai lapas «Par rīku» virsrakstam jebkurā vadītāja rīkā; atveras jaunā logā. Sadaļas: žurnāls (kļūdas, brīdinājumi, informācija, navigācija; filtri, meklēšana, tiešraide, lejupielāde, kopēšana; apvienots ar RouteCheck darbību diagnostiku), ierīce, krātuve (struktūra, izmēri, datu pārbaude, pastāvīga krātuve), rādīšana (izkārtojuma robežas, pieskārieni, ekrāna izmērs, bez animācijām; logi telefona–platekrāna izmērā), lietotne (versija, Drive stāvoklis bez e-pasta, kešatmiņa, servisa darbinieki). Žurnāls `route-suite:devlog:v1` (līdz 600 ierakstiem) aizstāj e-pastus un garas atslēgas, neglabā failu saturu un paroles. Ieslēdzot režīmu, ieslēdzas arī vecā RouteCheck izstrādātāja kartīte.
- Labojumi: `a.button` stils un ikonu izmērs (milzīgās ikonas RouteCards); vienāda platuma «Nodarbības gaitas» pogas; nesaistītas kartītes saite tiek atjaunota no RouteCheck puses; Master navigācijā skaitītāji (incidenti sarkanā krāsā); tajā pašā cilnē starp moduļiem nav ielādes logo; kājene datorā 37 px; moduļu pārskata saites kā pogas; uzdevuma QR prezentācijā zīmols RouteWrite; grupas nodarbības redaktorā ceļš uz kartīti pareizo atbilžu ievadei (bija strupceļš pie «Sākt»); dzēšanas loga kods sākas tukšs; mākonītis visos vadītāja rīkos; platekrānā saturs līdz 1560 px (RouteCheck pārskats līdz 2400 px); moduļu pogas režģī.

**Testi**
- `node baseline/routecheck/tests/run.cjs`: 162 sekmīgi. Būve un `node --check`: bez kļūdām. `tests/module-flow.cjs` ar Chromium: sekmīgs.
- Papildu lokālas pārbaudes: paneļa atvēršana no Master un RouteCards, visas cilnes bez kļūdām, palīgi darbojas citās cilnēs un pazūd pēc izslēgšanas; ielādes logo (svaiga atvēršana — ir, pāreja — nav, pārlāde — ir); saites atjaunošana ar lietotāja kopiju (lokāli, nav repozitorijā).

**Neatrisināts / nākamais**
- Nākamais posms A no audita: rezultātu tabula, meklēšana un filtri visur, RouteCards kartīšu struktūra, «Gaida apstrādi» skaidrojums.
- Lēmumi: vadītāja moduļu apvienošana Master, serveris QR skaitītājam un attālinātai atgriešanai, licences.

## 2026-12-18 · V5.0.0 · vadības centra sākotnējais posms
Izstrādes zars: `feature/master-control-center`. [PR #6](https://github.com/cadet-tools/RouteMaster/pull/6).

### Paveikts kodā
- Master pārskatā aktivitātes un darba plūsma pirms rīku kataloga; uzdevumu, iesniegumu, incidentu un simulāciju sadaļas, konteksta pārejas uz specializētajiem rīkiem.
- Master uzraksts “Route pārvaldības centrs”, vienota kājene, Par rīku un lokālās datu glabāšanas informācija, V5.0.0 no kopīgā būvēšanas avota.
- RouteCards un RouteCheck vadītāja atgriešanās poga ar aktivitātes vai sākotnējās Master sadaļas kontekstu; RouteWrite dalībnieka vidē vadības navigācijas nav.
- Master sānu panelis izmanto mantotā RouteCheck navigācijas klases, platumu, sakļaušanas ikonu un vietu; saskaņotas pogas un galvene.
- Datora Master, Cards un Check darbvirsmas izkārtojums: galvene/kājene rezervē augstumu, neatkarīga sānu un darba sadaļu ritināšana. Mobilie, dalībnieka un prezentācijas režīmi nav pārveidoti ar šiem darbvirsmas noteikumiem.
- Oriģinālais RouteCheck un fiksētā baseline kopija nav mainīti.

### Pārbaudes darba žurnāla atjaunošanas brīdī
- [Vadības centra tests](https://github.com/cadet-tools/RouteMaster/actions/runs/50182360743) sekmīgs.
- [Versijas un atgriešanās tests](https://github.com/cadet-tools/RouteMaster/actions/runs/50183892048) sekmīgs.
- [Navigācijas un kājenes tests](https://github.com/cadet-tools/RouteMaster/actions/runs/50184399989) sekmīgs.
- [Ritināšanas izkārtojuma tests](https://github.com/cadet-tools/RouteMaster/actions/runs/50184726336) sekmīgs. [Main CI](https://github.com/cadet-tools/RouteMaster/actions/runs/50185020315) sekmīgs. [Pages izvietošana](https://github.com/cadet-tools/RouteMaster/actions/runs/50185391533) sekmīga; publicēti visi 332 būves faili. Dzīvajā vietnē pārbaudīts Master, Cards un Check darbvirsmas skats, identiskas kājenes, V5.0.0, atgriešanās un Cards/Check sākumskats bez liekas ritināšanas. Pilna manuāla mobilā/tumšā režīma pārbaude vēl nav veikta.

### Nākamie darbi
1. Pārbaudīt mobilo un tumšo režīmu un automatizēt būves publicēšanu no main uz esošo Pages izvietojumu; līdz tam apstiprināto būvi publicē atsevišķā pages zarā.
2. Centralizēta Master QR saņemšana/nosūtīšana ar uzdevuma tipa un autorizētā rīka noteikšanu, bez mantoto parakstu vai atslēgu robežu vājināšanas.
3. Saņemšanas, rezultātu, incidentu un atkārtotu mēģinājumu pilna pārvaldība Master, detalizēta apstrāde rīkos. Lokālās rezerves kopiju plūsmas un kļūdu stāvokļi.
4. Izolētas simulācijas un vienots moduļu līgums; pēc tam RouteGo, RouteLab, organizācijas/konti un sinhronizācija saskaņotā arhitektūras posmā.

Pašreizējās robežas: viena pārlūka lokāla vide nav vairāku lietotāju autentifikācija; QR saņemšana vēl notiek specializētajos rīkos; Master simulācijas atver esošo kartīšu simulatoru; RouteGo/RouteLab nav pabeigti.

## 2026-12-18 · V5.0.1 · neliels navigācijas labojums
- Pēc lietotāja pieprasījuma vadītāja atgriešanās poga atrodas pirms RouteCards/RouteCheck logo, saglabājot iekšējās navigācijas pogu un darba kontekstu.
- Vienotā būves versija palielināta uz V5.0.1, datu glabātuves nemainītas.
- Pievienota pārlūka testa pārbaude par pogas secību. Izstrādes zars `fix/back-button-position`; CI un publicēšanas statuss jāpārbauda pirms izlaišanas.
- Nākamais: iepriekšējā posma plāns paliek spēkā.

- Master profila elements atjaunots pēc RouteCheck parauga: apaļš avatars ar iniciāļiem vai lietotāja ikonu, lokālas vides nozīmīte, nosaukums un pieejams tooltip. Samazināta tukša sānu izvēlnes apakšmala, privātuma saite paliek vienotajā kājenē un informācijas skatā; rīku kartītes kompaktākas, saglabājot neatkarīgos ritināšanas paneļus. Apakšējās malas un profila pārbaude papildināta testos.

- [V5.0.1 CI](https://github.com/cadet-tools/RouteMaster/actions/runs/50186203912) un [main CI](https://github.com/cadet-tools/RouteMaster/actions/runs/50186800439) sekmīgi. PR #7 apvienots main. GitHub Pages publicēja veco saknes prototipu, jo avots ir main, nevis pages. Pēc lietotāja norādījuma turpmāk būves faili tiek publicēti main saknē kopā ar pirmkodu (apps, baseline, scripts, tests saglabāti). Pārbaudīta būves saturs, dzīva vietne jāpārbauda pēc šī PR izvietošanas. Vecais prototips saglabāts Git vēsturē. Nākamajā posmā automatizēt ģenerēto failu sinhronizācijas pārbaudi un turpināt Master funkcijas.

## 2026-12-18 · V5.0.2 · atpakaļ ikona
- V5.0.1 publicēšana no main [sekmīga](https://github.com/cadet-tools/RouteMaster/actions/runs/50187343912), [CI sekmīgs](https://github.com/cadet-tools/RouteMaster/actions/runs/50187345925). Master un Cards vizuāli pārbaudīti: V5.0.1, profils, kājenes un ritināšana. Oriģinālais RouteCheck, Master, Cards un Check pamata CSS pilnīgi identisks.
- Atgriešanās vadītāja galvenē izmanto oriģinālā RouteCheck ikonu un ghost iconbtn izskatu bez redzama teksta; saite, aria-label un tooltip saglabāti. Papildināti Chromium testi. Būve atjaunota main publicēšanas modelim; CI jāizpilda pirms apvienošanas.
- Nākamais: QR vienotais saņemšanas/nosūtīšanas centrs, mobilā un tumšās tēmas pārbaude; sakārtot apvienotos zarus, ja pieejama dzēšanas atļauja.

- Novērsts lietotāja konstatētais ritjoslas novietojums platajā ekrānā: ritināšanas zona aizņem visu darba kolonnas platumu un ritjosla ir tās labajā malā; oriģinālā satura maksimālais platums saglabāts ar simetriskām iekšmalām. Pievienota 1920px platuma pārlūka pārbaude Master un Cards.

- Pēc lietotāja precizējuma ātrā izvēlne un Rīki saraksts rāda visus sešus, arī pašu Master. RouteGo/RouteLab abu sarakstu izstrādes statusi, aptumšots stils un neaktīvi elementi (nav kļūdainu saišu); pievienoti testi.

- Pievienota [dzīvā produkta koncepcija](PRODUCT-CONCEPT.md): gala mērķis, neatkarīgi un pārvaldīti režīmi, seši moduļi, dzīves cikls, atļaujas, simulācijas, dizaina standarts, izstrādes secība un pieņemšanas kritēriji. AGENTS.md nosaka obligātu lasīšanu; papildināt pēc saskaņotām idejām.

## 2026-12-18 · V5.0.2 · funkcionālais audits
- Salīdzināti visi 88 oriģinālā RouteCheck faili ar baseline; tie identiski. Oriģinālais repo nav mainīts. [Audits, funkciju matrica un prioritātes](archive/FUNCTIONAL-AUDIT-V5.0.2.md).
- Esošais main CI [sekmīgs](https://github.com/cadet-tools/RouteMaster/actions/runs/50188918631), Pages [sekmīgs](https://github.com/cadet-tools/RouteMaster/actions/runs/50188920965). Konstatēts, ka testi vēl neaptver pilnu UI plūsmu. Pievienoti izolēti audita scenāriji migrācijas formātam, iestatījumiem un reālai saņemšanas iesnieguma ievadei; [Audita CI](https://github.com/cadet-tools/RouteMaster/actions/runs/50244801546) baseline 162 un Chromium plūsma sekmīgi. Master noraidīja sintētisku mantotā backup formāta pārbaudes failu; Cards valoda/profils neseko Master, dark tēma seko; Check saņemšana ar redzamajām UI pogām un failu/teksta ievadi sekmīga (100%). Atkārtota lokāla būve: 332/332 failu kontrolsummas sakrīt ar main.
- Kritiskie trūkumi: vecā backup imports, pilnas kopijas atjaunošana, vērtēšanas un apstiprinājuma revīzijas, kontekstu maršrutēšana. Nākamais: migrācijas līgums, sintētiska v4 fixture, dry-run un atjaunošana tīrā profilā; tad komunikācijas revīzijas un Master darbplūsma. Produkcijas funkcijas šajā auditā netiek mainītas; reālie dati nav migrēti.

## 2026-12-18 · V5.1.0 · kartīšu darba plūsmas atjaunošana
- Cards melnraksts redzams Master; tiešas kartītes, QR, saņemšanas un incidentu/atļauju darbības aktuālajam uzdevumam. Cards→Check bez pāriešanas caur Master. Master veco formātu saišu maršrutēšana uz attiecīgo rīku.
- Pārbaudes revīzija un rezultāta revīzija, atkārtota pārbaudes snapshot ielāde bez esošo darbu dzēšanas, novecojuša gala apstiprinājuma bloķēšana; neatbilstošu grupu noraidīšana pirms ieraksta aktivizēšanas. Kopīgs vadītāja profils un valoda.
- RouteWrite rakstisko uzdevumu paneļi un RouteMap kā Cards/Go kopīgs kartes modulis fiksēti dzīvajā koncepcijā; nav izstrādāti šajā posmā. Oriģināls/baseline nemainīti. 
- Testi: papildināta Chromium UI kartītes publicēšana, saņemšana, kritēriju izmaiņas un apstiprinājums; lokālā būve/JS sintakse jāpārbauda, CI pirms apvienošanas.
- Nākamais: pilna v4 migrācija ar priekšskatījumu, visas saimes kopija/restore, vienota QR maršrutēšana incidentiem un iesniegumiem, pilna RouteWrite mobilā UI un reāla kamera. Neapgalvot pilnu paritāti pirms šo testu pabeigšanas.

- Pirmais [V5.1.0 CI](https://github.com/cadet-tools/RouteMaster/actions/runs/50247742298): 162 baseline un būve sekmīgi. Chromium aizgāja līdz punktu izmaiņu un aktualizētās pārbaudes testam, bet atgriešanās no Check uz rezultātiem nebija atļautā sarakstā. Pievienots results maršruts un pārbaude, ka atgriežas #results; atkārtots CI.

- Otrais [CI](https://github.com/cadet-tools/RouteMaster/actions/runs/50248160088) baseline un būve sekmīgi. Chromium testā pārlādes sacensība: page globālais vēl nebija inicializēts. Testā sagaida Check URL un appReady, nevis uzreiz lasa globālo mainīgo. Funkcijas pieņemšanas kritēriji nemainīti.
- Trešais [V5.1.0 CI](https://github.com/cadet-tools/RouteMaster/actions/runs/50248479623) **sekmīgs**: 162 baseline pārbaudes, būve un Chromium plūsma ar īsto kartītes ievadi/publicēšanu, tiešo saņemšanas pogu, iesnieguma dublikātu, rezultāta QR, kritēriju labojumu un jauna apstiprinājuma pieprasījumu, pārkārtojuma izveidi. Kopīgais vadītāja profils, EN valoda un tumšā tēma sekmīgi pārgāja uz Cards. Atsevišķā Check profilā pārbaudes fails un iesniegums caur UI 100%. Mantotā backup formātu Master joprojām noraida; nākamais posms ir pilns migrators, ne jauni rīki. Reāla mobilā ierīce/kamera un pilna dalībnieka UI vēl nav pārbaudītas.

## 2026-12-18 · V5.2.0 · [PR #11](https://github.com/cadet-tools/RouteMaster/pull/11)

Atskaites versijas ir RouteMaster main 574e458 un lasītais RouteCheck 4969ffe. Nav izmaiņu oriģinālā vai baseline. Atkārtoti izpildītas 162 oriģināla pārbaudes. Izmantoti tikai izdomāti dati.

- [Pirmais CI](https://github.com/cadet-tools/RouteMaster/actions/runs/50267750509) sekmīgs. Master tālruņa navigācija, viena bulta, Check četras cilnes, ātrā aktivitātes un grupas izveide, kopīgs izskats, valoda un vadītāja iestatījumi. Paplašināta instrukcija un “Par rīku”. RouteMap kopā ar RouteGo un RouteLab ir neaktīvi. Chromium platumi 320, 390, 768, datora panelis 1920.
- [Pārcelšana](https://github.com/cadet-tools/RouteMaster/actions/runs/50268287779) sekmīga. Atsevišķais ceļš Master → Dati un kopija → Pārcelt RouteCheck kopiju → RouteCards. Pilna sintētiska v4 kopija ar iesniegumu un incidentu, bojātas atslēgas noraidīšana un atkārtošana bez jaunas aktivitātes. Atsevišķa pārbaudes datne bez parakstīšanas atslēgas nav migrācijas avots. Auditā Master JSON ievades laukā šādas datnes noraidījums ir paredzēts.
- [Lomu pārejas](https://github.com/cadet-tools/RouteMaster/actions/runs/50269008244) sekmīgas. Vienota stilu izvēle un palīdzības saites, pārejas Cards ↔ Check ar šifrētu kodu pēc apstiprinājuma. RouteWrite pārskatīšana un iesniegšana ar pogām, daļa pamācības un atbilžu ievades joprojām automatizēta ar tiešu testa datu ielikšanu.
- [Pilnā vadītāja kopija](https://github.com/cadet-tools/RouteMaster/actions/runs/50269499934) sekmīga. Pārbaudīta nepareiza parole, aizņemta vide, atjaunošana jaunā profilā, 100 % vērtējums, incidents un kartītes QR. Izmantot .routebackup visa vadītāja darba pārnešanai. JSON kopsavilkums ir atsevišķa funkcija.
- [V5.2.0 gala koda CI](https://github.com/cadet-tools/RouteMaster/actions/runs/50270030137) sekmīgs, commit 7dd9d34. Master noraidīja nederīgu kodu, atrada aktīvu publikāciju pēc QR PNG un atvēra incidentu Cards, ielīmētu iesniegumu atvēra Check. Pārbaudītas abas pārejas arī no nepareizā vadītāja rīka. 162 oriģināla pārbaudes, būve un visas Chromium plūsmas sekmīgas. Atkārtota tīra būve sakrīt, lokālie aktīvi atrodami, JS sintakse derīga, mainīto lietotnes failu Git SHA sakrīt ar zaru. Pēdējā izmaiņa pēc šīs pārbaudes ir tikai šis žurnāls.

Atlikušais pirms pilnas aizstāšanas. Nākamajā posmā veikt izmēģinājumu ar diviem reāliem tālruņiem un atsevišķu vadītāja datoru, iOS Safari un Android Chrome, kameras atļaujām, vairāku daļu QR, bezsaisti, atļaujas izsniegšanu un atkārtotu iesniegšanu. Pārbaudīt reprezentatīvu anonimizētu vairāku grupu vecās kopijas failu ar pārkārtojumiem, pārpildītu glabātuvi un konfliktējošiem ID. Pagaidām vienādi ID netiek apvienoti. Dalībnieku reģistrs netiek ģenerēts no iesniegumu vārdiem. Reāla Google Drive sinhronizācija nav iespējota. Publisko versiju pēc izvietošanas pārbaudīt atsevišķi.

### Izvietošanas pārbaude 2026-12-18

PR #11 apvienots main ar [964f5e8](https://github.com/cadet-tools/RouteMaster/commit/964f5e82f2c98a72fcbe9ae360399ae48cac8ccb). GitHub Pages pārlūkā no pārskata atvērtas visas trīs saistītās vides. Publiskajās kājenēs redzams RouteMaster, RouteCards, RouteWrite un RouteCheck V5.2.0. Pārskatā redzams ātrais sākums un RouteMap, iestatījumos tēmu izvēle. Publiskajā vietnē netika izmantoti dalībnieku dati. Iepriekš minētie reālo ierīču izmēģinājumi paliek spēkā. Šis papildinājums precizē arī dekoderu aprakstu arhitektūrā un nemaina lietotnes būvi.

## 2026-12-18 · V5.3.0 · [PR #13](https://github.com/cadet-tools/RouteMaster/pull/13)

Sākumpunkts main 365ede6, pirms darba nebija atvērtu PR. Sākotnējais RouteCheck un baseline nav mainīti. Master skatā kamera, RCS1 mainīgo daļu savākšana, attēls un kods, secīga saglabāšana caur lomu importētājiem, žurnāls ar saitēm, norādes par dublikātiem un pārtraukta kameras sesija, kad skats vairs nav aktīvs. Atjaunināta saņemšanas arhitektūra un aģentu norādes. RouteGo paliek izstrādē.

[Pirmais CI](https://github.com/cadet-tools/RouteMaster/actions/runs/50274077034) izpildīja 162 sākotnējās pārbaudes un Chromium kameras scenāriju ar sintētisku video. Attēla un teksta testā meklēšana atrada vārdu “RouteCheck” aktivitātes nosaukumā pirms otrās saņemšanas. Labots uz precīzu saites pārbaudi, pievienots labošanas atļaujas tests, skaņas iestatījums un atkārtotu kadru filtrēšana.

[Atkārtots CI](https://github.com/cadet-tools/RouteMaster/actions/runs/50274874624) sekmīgs, lietotnes commit 0c6873a. 162 regresijas pārbaudes, tīra būve un Chromium. Pārbaudīta kameras atteikuma apstrāde, sintētiska video straume 390 px skatā, divas QR daļas apgrieztā secībā, 100 % rezultāta saglabāšana, incidents tajā pašā sesijā un kameras apturēšana. Attēls un ielīmēts kods atpazīti kā dublikāti. Labošanas pieprasījums no žurnāla atverams RouteCards, atļauja ģenerēta. Atkārtota būve un mainīto lietotnes failu Git SHA sakrīt. Pēc koda testa papildināta tikai dokumentācija.

Nākamais solis ir divi reāli telefoni ar iOS Safari un Android Chrome, kameru atļaujām, mainīgu apgaismojumu un vairāku grupu QR vienā sesijā. Nav pārbaudīta fiziska kamera, bezsaistes pieejamība vai paralēla vairāku vadītāju rakstīšana vienā pārlūkā. RouteGo datu formāts nav definēts.

## 2026-12-18 · V5.4.0 · [PR #14](https://github.com/cadet-tools/RouteMaster/pull/14)

Sākumpunkts main 0c93e05 ar sekmīgu CI un bez atvērtiem PR. RouteCheck oriģināls un baseline nav mainīti. Pievienota izvēles Google Drive sinhronizācija vienam vadītājam ar atsevišķu šifrētu failu katrai ierīcei, aizsardzību pret citu kontu un konfliktu apturēšanu. Pieslēgums ir Master iestatījumos un datu sadaļā. Cards un Check lieto tās pašas cilnes sesiju. Dalībnieku melnrakstus nesūta. Skenerī rāda sinhronizācijas statusu.

[Pirmā pārbaude](https://github.com/cadet-tools/RouteMaster/actions/runs/50277845883) sekmīga. 162 regresijas pārbaudes, būve un Chromium ar izolētiem profiliem. Datorā publicētā kartīte atvērta mobilajā profilā, saņemts īstais testa RouteWrite kods, datorā apskatīts 100 % rezultāts. Autorizācijas un Drive HTTP atbildes imitētas. Atsevišķā kameras testā izmantots virtuāls video. Pārbaudīta arī nepareiza parole, konflikts un atvienošana.

[Paplašinātā pārbaude](https://github.com/cadet-tools/RouteMaster/actions/runs/50281861983) sekmīga 9bef0fa. Pārbaudīta automātiska nosūtīšana no saņemšanas skata, tīkla zudums un izmaiņu nosūtīšana pēc atgriešanās tiešsaistē, kā arī cita konta atteikums. Tīra būve atkārtojama un saknes faili sakrīt ar būvi. Lokāli 162 sākotnējās pārbaudes sekmīgas, Chromium lietotnes fails nebija pieejams, tādēļ pārlūka testi izpildīti GitHub Actions.

Nākamais praktiskais tests ir reāls Google piekrišanas logs ar esošā projekta iestatījumiem un sintētisku kartīti, iPhone Safari un Android Chrome kameras, pāreja starp ierīcēm un atjaunošanās pēc Google sesijas beigām. Reāls konts un fiziski telefoni automatizētajos testos nav izmantoti.

## 2026-12-18 · V5.5.0 · RouteCheck pieteikšanās un mākoņa indikators

Sākumpunkts main ca1089e (V5.4.0), atvērtu PR nebija. Sākotnējais RouteCheck un baseline nav mainīti. Pēc lietotāja pieprasījuma pārnests RouteCheck pieteikšanās komplekts, izmantojot V5.4.0 Drive sinhronizāciju:

- Master sākuma panelis «Pieteikšanās RouteMaster» pirms vadītāja paneļa: Pieslēgties ar Google, Turpināt lokāli, Atvērt pēdējo Google darba vidi, Atcerēties manu izvēli. Izvēle glabājas cilnē (`route-suite:entry` sessionStorage), ar «Atcerēties» arī localStorage. Rāda tikai Master pamatsaitei bez izvēles vai `#account`; dalībnieku saites (#task=, #student u.c.) uz RouteWrite pāradresē pirms Master starta.
- Google ceļš atver to pašu šifrētās sinhronizācijas paroles soli un pēc «Sinhronizēts» ieved pārskatā.
- Mākoņa poga galvenē Master (vienmēr) un RouteCards/RouteCheck vadītāja skatā (kad Drive piesaistīts): punkts zaļš/dzeltens/sarkans/pelēks, klikšķis sinhronizē vai atver Drive iestatījumus. Krāsainā līnija zem galvenes pēc RouteCheck `data-drive-status`, Master arī bezsaistes sarkanā līnija.
- Profila nozīmīte «Google»/«Lokāli», nosaukumā e-pasts; Google bilde tikai cilnes sesijā. Google vārds aizpilda tukšu profilu, iestatījumos «Izmantot vārdu no Google». Kartīte «Pašreizējā darba vide» ar «Iziet no darba vides». OAuth tvērumā pievienots `profile` (piekrišanas ekrānā jau atļauts). Vārds un bilde netiek rakstīti sinhronizētajā vidē; `route-suite:drive:v1` papildināts ar e-pastu pēdējās darba vides pogai.
- Labots: statusa rindiņas atjaunošana vairs neraksta tekstu galvenē ar `data-drive-status`.

Pārbaudes lokāli: 162 sākotnējās pārbaudes, tīra būve un JS sintakse, pilns `tests/module-flow.cjs` Chromium (Google Chrome) ar jauno `tests/workspace-entry.cjs`: dalībnieka apiešana, lokālā izvēle, atcerēšanās jaunā cilnē, bezsaistes līnija, iziešana, Google pieslēgšana ar sintētisku GSI/Drive, nozīmīte, vārds, mākoņa sinhronizācija, mākonis RouteCards, jauna cilne bez sesijas. CI jāapstiprina PR. Reāls Google piekrišanas logs un fiziski telefoni nav pārbaudīti.

Atšķirība no RouteCheck: Google un lokālā vide nav atsevišķas glabātuves vārdtelpas; tie paši vadītāja dati šajā pārlūkā, Google pievieno šifrētu sinhronizāciju. Koplietotā datorā jālieto atsevišķs pārlūka profils. Atsevišķas vārdtelpas katram kontam prasītu glabātuves atslēgu migrāciju — atsevišķs saskaņots posms.

Nākamais: reāls Google pieslēgums ar CADET projektu (sākumlapu un privātuma saiti nomainīt uz RouteMaster), iPhone/Android pārbaude, tad bezsaiste Master saknei un rezultātu eksports.

### V5.5.0 papildinājums: pieteikšanās arī RouteCards un RouteCheck
- Pēc lietotāja precizējuma vadītāja rīki, atverot tos tieši, prasa to pašu pieteikšanos: RouteCards un RouteCheck bez izvēles šajā cilnē (vai atcerētas izvēles) pāradresē uz Master `#account` ar `?return=`, pēc izvēles atgriež tajā pašā rīka adresē (arī `#submit=` saņemšanai). Atgriešanās pieļauj tikai `routecards/` vai `routecheck/` tajā pašā instalācijā.
- Dalībnieki (RouteWrite, uzdevuma QR, īsais kods, rezultāta saite) pieteikšanos neredz; RouteWrite un iepriekšējā darba vide nesatur sinhronizācijas kodu.
- Izvēle ir cilnei kā RouteCheck: jauna cilne bez «Atcerēties manu izvēli» jautā vēlreiz.
- Tests workspace-entry.cjs papildināts: tiešs RouteCheck → pieteikšanās → atgriešanās, RouteCards bez atkārtota jautājuma, RouteWrite bez pieteikšanās, svešs `return` ignorēts. Citi scenāriji testā sāk ar lokālo izvēli cilnē. Lokāli viss module-flow Chromium sekmīgs.

## 2026-12-18 · V5.6.0 · Master apraksti, skeneris, simulācijas, telefona dizains

Sākumpunkts main a7782c7 (V5.5.0, PR #15 apvienots un publicēts; dzīvajā vietnē pārbaudīta RouteCheck → pieteikšanās → atgriešanās un RouteWrite bez pieteikšanās). Pēc lietotāja telefona pārbaudes:

- Simulācijas: sadaļa paskaidro soļus un rāda visas RouteCards kartītes arī bez aktivitātes ar «Izmēģināt dalībnieka skatā» (atver esošo RouteCards simulatoru) un «Rediģēt»; ja kartīšu nav — «Izveidot kartīti».
- Skeneris: Master «Saņemt» izmanto RouteCheck pilnekrāna skeneri (rāmis, stars, «Beigt», «Lukturis», stāvokļa josla, zibsnis, daļu progress, saņemto skaits, ekrāna nomoda bloķēšana, Escape).
- Logo Master pārlādē lapu kā RouteCheck (rīkos jau bija).
- «Par rīku» skaidro, kas ir RouteMaster, soļus, rīkus un datu glabāšanu; privātuma politika sadalīta: pārzinis, dati, glabāšana, trešās puses, dzēšana. Kājenē saites «Par rīku» un «Privātuma politika» un faktiskais stāvoklis: Google Drive sinhronizācija / bezsaiste / jāpieslēdzas / ierīcē.
- Telefons: vārdi vairs netiek lauzti burta vidū, statistika divās kolonnās, darbību pogas pilnā platumā.
- Licences: plāns [ACCOUNTS-LICENSING.md](ACCOUNTS-LICENSING.md) (Ed25519 žetons, organizācijas, lomas, posmi L0–L4, atvērtie jautājumi). Licences netiek pārbaudītas.

Pārbaudes lokāli: 162 sākotnējās pārbaudes, tīra būve, pilns module-flow Chromium (Google Chrome) ar papildinātiem testiem: kājenes stāvoklis lokāli un ar Google, simulāciju sadaļa, Par rīku/privātums no kājenes, logo pārlāde, pilnekrāna skeneris redzams saņemšanas laikā un skaita 2 ierakstus. Ekrānuzņēmumi 390 px tumšajā un 1280 px gaišajā tēmā; simulators atvērts no Master ar izveidotu kartīti. CI jāapstiprina PR. Reāla kamera iPhone/Android ar jauno skeneri, īsts Google logs un lukturis nav pārbaudīti.

Nākamais: lietotāja atbildes uz licenču jautājumiem (L1 posms), Master bezsaiste un rezultātu eksports.

## 2026-12-18 · V5.6.1 · vecās RouteCheck Google Drive kopijas pārcelšana

Sākumpunkts main ee79fa2 (V5.6.0, PR #16 apvienots). Lietotājs nevarēja dabūt vecās RouteCheck Google darba vides datus: RouteMaster sinhronizācija meklē tikai savus `RouteMaster-v1-*` failus un piedāvā jaunu paroli, bet vecais RouteCheck Google darba vidē neļāva lejupielādēt kopiju.

- RouteCards «Pārcelšana no RouteCheck» papildināta ar «Ielādēt no Google Drive»: Google pieteikšanās (vai esošā Master Drive sesija cilnē), vecās sinhronizācijas parole, `routecheck-workspace.rcsync` nolasīšana no tā paša projekta `appDataFolder`, atšifrēšana pārlūkā ar RouteCheck `cloudDerive`/`cloudOpen` (PBKDF2 310 000 → AES-GCM, arī saspiesta) un tā pati v4 pārcelšana ar priekšskatījuma apstiprinājumu un dublikātu izlaišanu. Drive tiek veikti tikai GET pieprasījumi; vecā kopija netiek mainīta vai dzēsta.
- Master paroles izveides paziņojums un «Dati un kopija» norāda uz šo pārcelšanu.
- Tests tests/legacy-drive.cjs (caur legacy-import.cjs): sintētiska kopija šifrēta kā RouteCheck, nepareiza parole, pārcelšana ar atslēgām, 100 % rezultāts, profils, tikai GET.

Pārbaudes lokāli: 162 sākotnējās, tīra būve, pilns module-flow Chromium. Reāla vecā kopija ar īstu kontu nav pārbaudīta.

## 2026-12-18 · V5.6.2 · iecietīgāka vecās RouteCheck kopijas pārcelšana

Sākumpunkts main 78a4cde (V5.6.1). Lietotāja īstā Google kopija atšifrējās, bet pārcelšana atteica «Nederīga vai nepilnīga v4 kopija», jo viens neatbilstošs ieraksts apturēja visu. Drive kopijā ir arī dzēsti uzdevumi (`tomb`), vecāki ieraksti bez incidentu/atļauju laukiem un neapstrādātās rindas.

- Pārcelšana ieraksta līmenī: dzēstie (tomb) izlaisti, trūkstošie masīvi papildināti, bojāti iesniegumi izmesti, publicēti ieraksti bez derīgām atslēgām un bojāti ieraksti izlaisti. Apstiprinājumā un statusā redzams skaits pa iemesliem. Formāta un vides kļūdas (cita atvērta cilne) ziņo atsevišķi. Neapstrādātās rindas bez derīga paketes formāta izlaistas.
- Atslēgu robeža nemainīta: publicētu ierakstu bez derīgas parakstīšanas un atšifrēšanas atslēgas neimportē.
- Testi: legacy-drive.cjs ar reālistisku Drive struktūru (bez v/activeId, tomb, vecs melnraksts, bojāts ieraksts, nederīga rinda); legacy-import.cjs gaida «bez derīgām atslēgām».

Pārbaudes lokāli: 162 sākotnējās, tīra būve, pilns module-flow Chromium. Īstā lietotāja kopija pēc labojuma vēl jāizmēģina.

## 2026-12-18 · V5.6.3 · esošo RouteCards kartīšu sasaiste ar Master rezultātiem

Sākumpunkts main 77c580e (V5.6.2). Lietotāja kopijā: 12 RouteCards kartītes ar 63 darbiem, atjaunotas ar RouteCards failu atjaunošanu, bez `routeContext`; Master «Rezultāti» tukši; Drive pārcelšana tās izlaida kā esošas; daļai kartīšu publikācija atsaukta, bet darbi ir.

- Kopīgs `linkToMaster` failam, Google Drive un esošajām kartītēm. Nesaistītas RouteCards kartītes tiek pieņemtas (darbi un incidenti apvienoti pēc ID); atsauktām kartītēm ar darbiem veido uzdevumu «Publicēšana apturēta» ar pārbaudi un rezultātiem; publicēta kartīte ar bojātām atslēgām joprojām netiek pārcelta. Grupas ar to pašu nosaukumu izmanto atkārtoti. Pēc pārcelšanas atver «Rezultāti».
- RouteCards datu lapā «Sasaistīt kartītes ar RouteMaster»; Master «Rezultāti» rāda brīdinājumu ar šo saiti un darbu/uzdevumu skaitu.
- Pieteikšanās lapa datorā ritināma (galvenā konteinera augstums ierobežots, karte centrēta tikai, ja ietilpst).
- Failu izvēles lauki vienotā RouteCheck pogu stilā Master un rīkos.
- Testi: link-cards.cjs (publicēta un atsaukta kartīte, 100 %, nav dubultas sasaistes), legacy-drive/legacy-import/master-camera pāradresācija uz #results.

Pārbaudes: 162 sākotnējās, tīra būve, pilns module-flow Chromium. Lokāli izolētā profilā atjaunota lietotāja šifrētā kopija (netiek glabāta repozitorijā): 9 kartītes, 63 darbi sasaistīti, «Rezultāti» rāda 63 darbus 9 uzdevumos.

Nākamais: RouteCheck funkciju paritātes audits un Master lapu pārveide (aktivitātes, grupas, dalībnieki, dati) ar pārejām uz visām RouteCheck funkcijām, prezentācijas režīmu un vienotu dizainu.

## 2026-12-18 · V5.7.0 · Master darba panelis un RouteCheck izkārtojums saimes rāmī

Sākumpunkts main a2ebe75 (V5.6.3). Lietotājs: Master lapas tukšas formas, nav reāla pārskata, nav ceļa uz rezultātiem, RouteCheck rezultātu lapa saspiesta un saraksts «peld».

- Master kopīgs datu modelis (`model()`): Master uzdevumi + rezultāti + RouteCards ieraksti (skala, incidenti, atļaujas).
- Pārskats: hero ar darba vidi un galvenajām darbībām, statistika (kartītes, aktīvās nodarbības, darbi, vidējais, pārkāpumi, gaida apstiprinājumu, AP/DA/NA), «Nodarbības gaita», «Pēdējie darbi» (saite uz RouteCheck pārbaudi), «Nodarbības» ar darbībām (QR un prezentācija, Saņemt darbus, Rezultāti (n), Kartīte), «Route saime» ar skaitiem, brīdinājums par nesaistītām kartītēm.
- Aktivitātes saraksts ar grupām, uzdevumiem, darbiem un vidējo; aktivitātes lapa ar hero, grupu cilnēm, kartītēm, rezultātiem un iestatījumiem apakšā. Grupas ar aktivitātēm, darbiem un līmeņiem. «Dalībnieki» (bij. Lietotāji) automātiski no darbiem + roka saraksts.
- RouteCards pārskatā katrai grupas nodarbībai darbu skaits un «Rezultāti (n)» uz RouteCheck pārbaudi vai sasaistes solis; «Rezultāti RouteMaster».
- RouteCheck pārbaude saimes rāmī: platums līdz ~1640 px kā RouteCheck, darbu saraksts 280–400 px un pielīp ritināmās daļas augšā (RouteCheck 76 px atkāpe rēķināta logam), «Kam pievērst uzmanību» sakļauts līdz atvēršanai, «Rādīt rezultātu izglītojamajam» un «Skatīt kopsavilkumu» arī pie rezultāta.
- Atsauktas kartītes ar darbiem atveras RouteCheck pārbaudē tikai skatīšanai (`archived`).
- Formas: lauki un pogas vienā augstumā un līnijā; pogas bez zilbju dalīšanas; telefonā darbības zem teksta.

Pārbaudes: 162 sākotnējās, tīra būve, pilns module-flow Chromium (testi pielāgoti darbību nosaukumiem). Ar lietotāja kopiju tikai lokāli: 63 darbi pārskatā, aktivitātē, grupās, dalībniekos; RouteCheck pārbaude atsauktai kartītei ar 18 darbiem; formas mērītas bez nobīdes; telefons 390 px bez horizontālas pārplūdes.

Nākamais: paritātes saraksts visām RouteCheck funkcijām (prezentācija, CSV, drukāšana, pārsūtīšana, kopīgošana, pārkārtojumi) un to pieejamība no Master; telefonā RouteCheck kartītes izvēle virs cilnēm.
- V5.7.0 papildinājums: Master «Dati un kopija» → «Notīrīt visus datus» ar RouteCheck bīstamās dzēšanas logu (saraksts, apstiprinājums, nejaušs 5 simbolu kods); izdzēš visas `route-suite:`/`routemaster:` atslēgas šajā pārlūkā, atvieno Google sesiju, Drive kopiju neskar. Tests wipe-all.cjs.

## 2026-12-18 · V5.7.1 · rezultātu saites uz konkrēto darbu un telefona tabulas

Sākumpunkts main 2b16a2d (V5.7.0, PR #20 apvienots). Lietotājs: telefonā tabulas iziet ārpus ekrāna; no katras rezultātu tabulas jāvar atvērt konkrētā dalībnieka darbu detalizētajā rezultātu tabulā.

- RouteCheck pārbaudes saite pieņem `&work=<iesnieguma ID>`: notīra filtrus, izvēlas šo darbu un ritina līdz detaļām (tikai RouteMaster rīku slānī, baseline neskarts).
- Master: dalībnieku tabula (vārds un katrs darbs), pārskata «Pēdējie darbi», aktivitātes un «Rezultātu» saraksti ved uz konkrēto darbu.
- Telefonā (≤680 px) `table.results` rindas kā kartītes ar laukiem; lapa bez horizontālas pārplūdes.
- Tests link-cards.cjs: saite atver RouteCheck ar izvēlēto dalībnieku; 390 px bez pārplūdes.

Pārbaudes: 162 sākotnējās, tīra būve, pilns module-flow Chromium. Ar lietotāja kopiju lokāli: Dalībnieki, Pārskats, Rezultāti 390 px bez pārplūdes; dalībnieka saite atver viņa darbu.

## 2026-12-18 · V5.7.2 · RouteCheck darbs vienmēr no augšas

Sākumpunkts main (V5.7.1, PR #21 apvienots). Lietotājs: rezultātu tabula parādās no lejas. Cēlonis: saimes rāmī pēc «Iepriekšējais/Nākamais» vai saraksta izvēles ritinājums paliek iepriekšējā vietā (bieži pie pogām apakšā).
- Rīku slānī pēc `data-a="pick"` darba detaļas (`#subDetail`) ritina līdz augšai (vārds, rezultāts, darbības), ja tās nav redzamas augšā; `scroll-margin` galvenei telefonā un ritināmajai daļai datorā.
- Pārbaude ar lietotāja kopiju lokāli: 1600 px un 390 px — atvēršana no Master, 3× «Nākamais» no apakšas, saraksta izvēle — detaļu augša 73–83 px zem galvenes. Testi: 162 sākotnējās, pilns module-flow Chromium.

## 2026-12-18 · V5.7.3 · RouteCheck pārskata rezultāti ved uz darbu

Sākumpunkts main (V5.7.2, PR #22 apvienots). RouteCheck «Pārskats» → «Uzdevuma jaunākie rezultāti» bija tikai teksts. Tagad līdz 8 jaunākajiem darbiem kā saites (vārds, grupa, iesniegts, %, līmenis) uz `view=review&work=` — darbs atveras no augšas. Tests link-cards.cjs papildināts. Pārbaudes: 162 sākotnējās, pilns module-flow Chromium; lietotāja kopija lokāli 390 px.

## 2026-12-19 · V5.7.4 · moduļu pārskats Master kopskatā

Sākumpunkts main (V5.7.3, PR #23 apvienots). Lietotājs: Master pārskatam jāapvieno visi saimes moduļi sadaļās, arī izstrādē esošie, lai redz kopainu un ceļus.
- Pārskatā uzreiz pēc kopējās statistikas «Moduļu pārskats»: RouteMaster (aktivitātes, grupas, dalībnieki, gaida apstiprinājumu), RouteCards (kartītes, publicētas nodarbības, pārkāpumi, gaida atļauju), RouteCheck (darbi, vidējais, gaida atšifrēšanu, nesaistītas kartītes, AP/DA/NA), RouteWrite (aktīvi uzdevumi, iesniegti darbi) — katram skaitļi kā saites un ceļi uz lapām.
- RouteGo (trases, kontrolpunkti, grupas trasē, finišējuši), RouteMap (kartes, maršruti, izmantoti kartītēs), RouteLab (vingrinājumi, dalībnieki, vidējais) ar «—», norādi «Dati nav pieejami — modulis izstrādē» un plānotajiem ceļiem bez saitēm; `aria-disabled`.
- module-flow pārbauda 7 moduļu kartītes, 3 izstrādē bez saitēm. Pārbaudes: 162 sākotnējās, pilns module-flow Chromium; lietotāja kopija lokāli 1600 px un 390 px bez pārplūdes.

## V5.9.0 — 2026-12-19

- Īso kodu serveris (Apps Script) iebūvēts kā `ROUTE_SHORTCODE_URL`; klientam 12 s taimauts, bezsaistes atpazīšana un skaidrs paziņojums, ka QR un saite darbojas bez interneta.
- Izstrādātāja panelī «Pilna servera pārbaude» (12 pārbaudes pret īsto serveri).
- Serveris V2 (`server/apps-script/Code.gs`): iesūtne ar kvīti, idempotentu atkārtošanu, `status`, `take` bez dzēšanas, `ack`; ierobežojumi minēšanai un ietilpībai. Izvietots joprojām V1 — jāpārizvieto (APPS-SCRIPT.md).
- Posms B: dzēšanas logs vispirms rāda datus; atzīmēšana vairākiem RouteCards sarakstos/QR lapā; Master rezultātos (apstiprināt, CSV) un aktivitātēs (arhivēt).
- Vienota izvēlne: rīkos sadaļa «RouteMaster» un otrs modulis ar kontekstu; Master izvēlnē moduļu saites.
- Rīku paziņojumi atkārtojas kā īslaicīgs uznirstošs paziņojums.
- Dokumenti: SECURITY-APPS-SCRIPT.md, MODULE-MERGE.md, PARITY-ROUTECHECK.md, PRODUCT-CONCEPT.md (platformas vīzija).
- Pārbaudes: baseline 162, module-flow 14/14 (t.sk. servera nepieejamība un bezsaiste), 102 skati.

## V5.9.1 — 2026-12-19

- Telefonā Master sarakstu filtru josla (Uzdevumi, Dalībnieki, Grupas, Incidenti, Simulācijas u.c.) izgāja ārpus kartītes, un lapu varēja ritināt uz sāniem. Režģis aizstāts ar pārnesošu joslu; līdz 560 px katrs lauks aizņem pilnu platumu.
- Tests `tests/mobile-suite.cjs`: filtru josla ietilpst kartītē pie 320/360/390 px (ar veco CSS tests krīt).
- `tests/shortcode.cjs` bezsaistes daļa tagad darbojas tīrā profilā (novērsta nestabilitāte CI).
- Pārbaudīts ar lietotāja kopiju: 19 Master lapas + 5 rīku skati pie 360/375/390 px bez pārplūšanas; module-flow 14/14 divreiz; baseline 162; 102 skati.

## V5.9.2 — 2026-12-19 (stabilizācija)

Pilns pārskats: [STABILIZATION-V5.9.2.md](archive/STABILIZATION-V5.9.2.md).

- **Visu datu dzēšana.** Cēlonis: lokālā dzēšana atvienoja Google Drive, bet šifrētā kopija palika Drive, un, atkal pieslēdzoties, jaunā (tukšā) ierīce to klusi lejupielādēja. Labots: dzēšanas logs skaidri pasaka, ka Drive kopija paliek; atsevišķa izvēle «Dzēst arī Google Drive kopiju (visām ierīcēm)» (`routeDrive.eraseCloud`, neveiksmes gadījumā lokāli nekas netiek dzēsts); notīra arī sessionStorage; atvērtās Master/RouteCards/RouteCheck cilnes pārlādējas un līdz pārlādei nevar ierakstīt vecos datus.
- **Dzēšanas logs Master** bija izjaukts (Master formu/etiķešu noteikumi pārrakstīja RouteCheck režģi) — sakārtots.
- **RouteCards saraksts telefonā**: nosaukums saspiests pa burtam — cēlonis V5.9.0 atzīmēšanas rūtiņa mainīja rindas režģi; tagad rūtiņa ir rindas kreisajā atkāpē.
- **Telefona galvenes pogas** rīkos (redaktorā) sadalījās pa burtiem 320 px — tagad saglabā dabisko platumu un pārnesas.
- **Rezultātu tabulas** planšetē un šaurās kartītēs pārplūda (RouteCheck `nowrap`) — gari nosaukumi pārnesas.
- **Pieskāriena laukumi** telefonā: posmu pogas, vērtēšanas birkas, vārdu saites tabulās, Master logo.
- **Darba plūsma**: aktivitātes grupai redzami soļi (Grupa → Kartīte → Publicēts → Darbi → Rezultāti) un «Dot grupai kartīti» — esoša kartīte no RouteCards bibliotēkas (`card=`) vai jauna (`new=1`). Bibliotēkas kartīte paliek atkārtoti izmantojama; grupai tiek izveidota sava nodarbība (RouteCheck `createGroupSession`), atkārtota izvēle dublikātu neveido.
- Testi: `tests/wipe-all.cjs` (viena darbība, atvērtās cilnes, pārlāde, loga izkārtojums), `tests/drive-sync.cjs` (dzēšana ar Drive), `tests/activity-flow.cjs`, `tests/visual-quality.cjs` (saspiests teksts, pārklāšanās, mazi vadības elementi, sānu ritināšana ar gariem nosaukumiem 320/390/1440). Katrs pārbaudīts arī pret iepriekšējo versiju — tur krīt.

## V5.9.3 — 2026-12-19 (atrasts, pārbaudot publisko vietni kā lietotājam)

- Atsevišķas kartītes QR skatā (kartīte, kas dota Master grupai) nebija pogas «Rādīt īso kodu» — RouteCheck to rādīja tikai grupu QR rindās. Pievienota rīku slānī (`shortCodeGive('task')`).
- Saglabāta Master saite (piem., `#activities`) bez darba vides izvēles atvēra Master, bet RouteCards tad prasīja izvēli — tagad Master prasa uzreiz un pēc izvēles atver pieprasīto lapu (publiskās lapas neprasa).
- Master sānu izvēlnē moduļu nosaukumi bija nogriezti ar horizontālu ritjoslu — tagad pārnesas.
- Rīku paziņojums vairs netiek dublēts uznirstošajā logā, ja pats paziņojums ir redzams.
- Testi: `tests/workspace-entry.cjs` (saglabātā saite), `tests/activity-flow.cjs` (īsā koda poga). Regresija: baseline 162, module-flow 17/17, vizuālais audits 0.

## V5.9.4 — 2026-12-19

- Pārbaudīts publiskajā vietnē (mākoņa pārlūks, tīrs profils): aktivitāte → grupa → «Dot grupai kartīti» → jauna kartīte → parauga maršruts → «Rādīt uzdevuma QR» → «Rādīt īso kodu» (īstais Apps Script izsniedza kodu) → RouteWrite telefona izmērā ar kodu «5gx 94» atvēra pareizo uzdevumu (11 posmi).
- Uzdevuma īsā koda paskaidrojums: bija RouteCheck vispārīgais «Derīgs 30 min, vienu reizi», bet uzdevuma kods serverī ir ~12 h visai grupai — teksts izlabots (tests `activity-flow.cjs`).

## V5.9.5 — 2026-12-19

Lietotāja ziņotās kļūdas un to cēloņi:
- **«0 darbi» RouteCards grupas rindā, lai gan darbs iesniegts.** RouteCards skaitīja tikai savu kopiju (`subs`), bet darbu saņem RouteCheck vai Master. Tagad tiek ņemts lielākais skaitlis no savas kopijas un Master rezultātiem (`routeWorkCount` → `routeData.workCount`). Kartīšu sarakstā redzams arī «· N darbi».
- **Pēc «Beigt nodarbību» rezultāti un dalībnieki pazuda, bet citur bija redzami.** Nodarbības beigšana (`closed`) palielināja pārbaudes versiju, un Master novecojušas versijas rezultātus slēpa. Tagad versija mainās tikai līdz ar vērtēšanas laukiem (`toolGradingContent`). Master rezultātus vienmēr rāda, ja tie pieder uzdevumam (`ownDelivery`), un brīdinājums paliek virs tiem.
- **Master nepazina īso kodu (GZXH7).** «Iesniegumi» ievadē tagad var ievadīt 5 simbolu kodu. Saturs tiek ielādēts no Apps Script, un vienreizējs kods ir saprotami paskaidrots, ja tas jau izlietots.
- **Incidents no Master skenera nevirzīja uz izskatīšanu.** Tagad redzama galvenā poga «Izskatīt incidentu» / «Izskatīt pieprasījumu», un pēc manuālas ievades lapa atveras automātiski.
- RouteWrite: milzīgās «Nākamais posms» pogas un lauztais «Iepriekšēja is» izlaboti (52 px, bez automātiskas pārneses). Pēc iesniegšanas īsais kods parādās pats, ja ir internets. Pamācībā tagad rakstīts «pievieno RouteWrite sākuma ekrānam».
- Rezultātu pogai «Apstiprināt» pievienots paskaidrojums. Gala vērtējuma apstiprināšana ir aktivitātes izvēle, un to var izslēgt.

Jaunas iespējas:
- **Attālinātā iesniegšana ar kvīti (Apps Script V2).** RouteCards fonā sagatavo iesūtni, un publicētais uzdevums nes `ib`. Dalībnieks pēc iesniegšanas spiež «Nosūtīt attālināti», saņem kvīti un vēlāk statusu «Vadītājs saņēma un saglabāja». Master, kamēr atvērta lapa «Iesniegumi», ik pēc 30 s paņem darbus, saglabā tos un apstiprina saņemšanu.
- **Kopīgs datu slānis `routeData`.** To lieto Master tabulas un iesūtne, RouteCards/RouteCheck darbu skaits un meklētājs (MODULE-MERGE 5. solis).
- **Globālais meklētājs** (poga ar lupu, Ctrl+K, «/») visās vadītāja vidēs. Tas atrod dalībnieku darbus, uzdevumus, kartītes, grupas nodarbības, aktivitātes, grupas, iestatījumus un lapas. RouteWrite tā nav.

Testi: jauns `tests/remote-submit.cjs`, kas imitē V2 serveri: publicēšanu ar `ib`, dalībnieka iesniegšanu telefonā, pogu izmēru, automātisku īso kodu, attālinātu nosūtīšanu (idempotentu), Master saņemšanu un apstiprināšanu, «saņēma», pārdēvēšanu, beigšanu un līmeņu maiņu bez rezultātu pazušanas, Master īsā koda ievadi un meklētāju. Atjauninātas gaidas `master-camera.cjs` un `legacy-import.cjs` (jaunais saites teksts un pāreja), kā arī `shortcode.cjs` (fona iesūtnes izsaukumi). Regresija: baseline 162, module-flow 18/18.

Nepārbaudīts: Safari/iOS (WebKit nav pieejams) un reāls Google konts ar Drive sinhronizāciju. Attālināto iesniegšanu ar īsto V2 serveri pārbauda publiskajā vietnē.

Nākamais: MODULE-MERGE 6. solis (RouteCards/RouteCheck skati Master iekšienē) — tikai pēc lietotāja lēmuma.

## V5.9.6 — 2026-12-20

Aprobācija starp ierīcēm (lietotājs, dators + iPhone) un labojumi:
- **Attālinātais darbs «nepienāca».** Darbs serverī bija saglabāts (kvīts), bet Master darbus ņēma tikai tad, kad bija atvērta lapa «Iesniegumi». Tagad tos ņem ik pēc 30 s jebkurā RouteMaster lapā (arī fonā, viena cilne vienlaikus — Web Locks), kā arī atgriežoties cilnē vai pēc interneta atjaunošanās. Lapā «Iesniegumi» redzams pēdējās pārbaudes laiks. Nolasīšanas kļūdas tagad tiek parādītas un ierakstītas izstrādātāja žurnālā (bez ID un atslēgām).
- **Paziņojumu zvaniņš** galvenē Master, RouteCards un RouteCheck (nekad RouteWrite). Tas rāda attālināti saņemtos darbus, darbus, kas gaida serverī (rīku lapās), jaunus incidentus un darbus no citas ierīces (pēc Drive sinhronizācijas). Paziņojumam ir arī uznirstošs logs. Dati glabājas tikai ierīcē (`route-suite:v1:notices`, nav kopijās un Drive). Šaurā telefonā tēmas poga paslēpta galvenē (tā ir Iestatījumos).
- **Attālinātā iesniegšana ir vadītāja izvēle** aktivitātē («Atļaut attālināto iesniegšanu (caur serveri)», pēc noklusējuma izslēgta). Bez tās RouteCards neveido iesūtni un uzdevumā nav `ib`.
- **Īsais kods:** poga uzreiz rāda «Veido īso kodu…» un neļauj spiest atkārtoti; ja serveris neatbild 20 s, piedāvā «Mēģināt vēlreiz». Prezentācijas ekrānā redzams īsais kods un RouteWrite adrese («Nedarbojas kamera? Atver … un ievadi kodu»).
- **Master «Iesniegumi»:** īsā koda lauks vienmēr redzams zem skenēšanas pogas (lieli burti, Enter = saņemt).
- **RouteWrite:** paziņojums «Šis uzdevums ir pabeigts» no iepriekšējā uzdevuma vairs nepāriet uz jaunu uzdevumu (tests pārbaudīts arī bez labojuma — krīt).
- Izstrādātāja panelī «Pilna servera pārbaude» tagad pārbauda arī iesūtni ar atsevišķu testa iesūtni: izveide, kvīts, atkārtojums, nolasīšana, nepareiza atslēga, apstiprināšana, statuss «saņemts».

Testi: `remote-submit.cjs` (aktivitātes izvēle, pogas ielāde, prezentācijas kods, saņemšana pārskata lapā + zvaniņš, RouteWrite paziņojums), `activity-flow.cjs` (bez izvēles nav `ib`), īsā koda lauks bez `details`. Regresija: baseline 162, module-flow 18/18.
- Papildus: rīku izvēlnē garie nosaukumi (piem., «Skenēt pieprasījumus») vairs nav centrēti. Izvēlne Master un rīkos ir platāka (264 px, abos vienāda), un sakļaušana darbojas kā iepriekš. Izstrādātāja paneļa iesūtnes pārbaude pārnesta uz avotu `apps/dev/dev.js` (iepriekšējā PR tā bija tikai ģenerētajā kopijā un pazuda).
- Paziņojumi par attālinātiem darbiem tagad ir katram dalībniekam atsevišķi: «Jauns darbs: Vārds · 85%» (vai «Incidents: Vārds», «Labošanas pieprasījums: Vārds»). Paziņojumā redzama kartīte, grupa, aktivitāte un nosūtīšanas laiks, un tas atver tieši šī dalībnieka darbu RouteCheck pārskatā (`work=`). Saņemšanas saite Master lapā «Iesniegumi» arī atver konkrēto darbu.

## V5.9.7 — 2026-12-20

Lietotāja ziņotais:
- **Sinhronizācija un parole tika prasītas visu laiku.** Cēlonis: Google marķieris un atvasinātā atslēga glabājās tikai cilnes `sessionStorage`, tāpēc jaunā cilnē, pēc pārlūka aizvēršanas un pēc marķiera beigām (~1 h) bija jāpieslēdzas un jāievada parole no jauna. Pievienota izvēle **«Atcerēties mani šajā ierīcē»** (pēc noklusējuma izslēgta, tikai personīgai ierīcei): atvasinātā atslēga (ne parole) paliek šajā pārlūka profilā, piesaistīta kontam un Drive sālim. Tad jaunā cilnē pietiek ar vienu klikšķi uz mākonīša (vai «Turpināt ar Google»), paroli neprasa, un ieejas solis (Google/lokāli) arī tiek atcerēts. «Atvienot», cits konts, nepareiza atslēga un datu dzēšana to aizmirst. Pilnīgi bez klikšķa nevar: Google ļauj atjaunot piekļuvi tikai ar lietotāja darbību (uznirstošais logs).
- **Prezentācija neietilpa ekrānā** (ar ieplānotu laiku un V5.9.6 īsā koda bloku bija jāritina). Īsā koda bloks tagad ir vienā rindā (teksts pa kreisi, kods pa labi), izmēri pielāgoti ekrāna augstumam, un, ja ir koda bloks, soļu atstarpes ir mazākas. Telefonā bloks paliek vertikāls.

Testi: `drive-sync.cjs` — bez izvēles jaunā cilnē parole tiek prasīta; ar izvēli jaunā cilnē viens klikšķis uz mākonīša sinhronizē bez paroles; parole netiek glabāta; «Atvienot» aizmirst. `remote-submit.cjs` — prezentācija ar ieplānotu laiku un īso kodu ietilpst 1920×1075, 1920×940, 1536×864, 1536×750, 1366×657, 1280×720, 1024×700 (ar veco CSS tests krīt pie 1920×940). Regresija: baseline 162, module-flow 18/18 (t.sk. vizuālais audits).

Nepārbaudīts: reāls Google konts (uznirstošā loga uzvedība, kad piekļuve jau dota) un Safari/iOS. RouteCards nobīde pa labi datorā — vēl nav atkārtota (gaida lapu un palielinājumu).

Nākamais: lietotāja aprobācija (V5.9.6/V5.9.7 starp ierīcēm), tad V6.0 «moduļa līgums» pēc lēmuma.

## V5.9.8 — 2026-12-20

Aprobācija (lietotājs, iPhone + dators):
- **RouteWrite: jaunā kolonna nesākās no augšas, un atvērās tastatūra.** Cēlonis: RouteCheck pēc «Nākamā kolonna» automātiski fokusēja pirmo tukšo lauku; iOS atvēra tastatūru un pabīdīja lapu, tāpēc kolonnas virsraksts palika zem uzdevuma joslas. Telefonā (skārienekrānā) lauks vairs netiek fokusēts pats, un kolonna tiek rādīta no virsraksta zem fiksētās joslas. Ar peli/tastatūru uzvedība nemainās. (RouteWrite slānis `apps/family/family.js`, baseline netiek aiztikts.)
- **Master moduļu pārskats:** RouteCheck blokā apguves līmeņi (AP/DA/NA) tagad ir ceturtajā pogu vietā, nevis atsevišķā rindā virs pogām — bloks izlīdzināts ar pārējiem. Moduļu pogu stils vairs neskar līmeņu birkas.
- **Dati un kopija → «Tikai RouteMaster kopsavilkums (JSON)»:** divas vienādas pogas vienā rindā («Lejupielādēt kopiju», «Apvienot RouteMaster kopiju…»); faila izvēle ir poga, nevis lauks ar virsrakstu.

Testi: `remote-submit.cjs` — telefonā kartītes režīmā «Nākamā kolonna» neko nefokusē un kolonnas virsraksts ir zem joslas (bez labojuma krīt: fokusēts INPUT). Ekrānuzņēmumi 1440 (tumšā) un 390 (gaišā). Regresija: baseline 162, module-flow 18/18.

Nepārbaudīts: īstā iOS tastatūras uzvedība (WebKit nav pieejams) — jāpārbauda aprobācijā.

Nākamais: V5.10 attālinātās izpildes režīms pēc lietotāja aprobācijas saraksta (sk. zemāk — plāns).

## V5.10.0 — 2026-12-20 (attālinātā izpilde, 1. posms)

Lietotāja aprobācija un lēmumi: attālināta izpilde kā atsevišķs režīms; kopsavilkumu aprēķina Master; Apps Script nemaina; bez servera darbs kā saite ziņā. Plāns: [REMOTE-MODE.md](archive/REMOTE-MODE.md).
- **Aktivitātē «Izpildes veids»: Klātienē / Attālināti** (aizstāj izvēles rūtiņu, dati saderīgi — `remote`). Attālināti: kur dalībnieks sūta ziņu (tālrunis, e-pasts, e-klase, Mykoob, cits) + kontakts, papildu nosacījumi.
- **RouteCards attālinātas grupas lapā** — «Ziņa dalībniekiem» (sveiciens, uzdevums, grupa, saite, nosacījumi, kur sūtīt ziņu, vadītāja vārds) ar «Kopēt ziņu» / «Kopēt tikai saiti». QR, īsais kods, prezentācija un drukāšana netiek rādīti.
- **RouteWrite attālinātā uzdevumā** pēc iesniegšanas darbs tiek nosūtīts automātiski (bez pogas, bez QR un īsā koda), redzama kvīts un «Ziņa vadītājam» (vārds, grupa, skola, uzdevums, kvīts) kopēšanai. Bez servera ziņā ir darba saite, ko vadītājs atver Master → Iesniegumi.
- **Master:** caur serveri saņemtie darbi atzīmēti «Attālināti» rezultātos un pie dalībnieka.
- **Paziņojumi datorā** (Iestatījumi → «Paziņojumi datorā»): pēc atļaujas zvaniņa paziņojumi parādās arī kā Windows/Chrome sistēmas paziņojumi, kamēr RouteMaster ir atvērts (arī fonā vai kā lietotne).

Testi: `remote-submit.cjs` — izpildes veida izvēle un kanāls, vadītāja ziņa (saite, kanāls, nosacījumi), nav QR/īsā koda/prezentācijas, automātiska nosūtīšana, dalībnieka ziņa (ar kvīti; bez servera ar saiti), atzīme «Attālināti» (RouteCheck, rezultāti, dalībnieki), sistēmas paziņojumi (izslēgti pēc noklusējuma, ieslēgti, pārbaude, izslēgti); klātienes īsā koda un prezentācijas pārbaudes paliek. `wipe-all.cjs` — jaunās atslēgas tiek dzēstas. Ekrānuzņēmumi: Master izvēle, RouteCards ziņa, RouteWrite pēc iesniegšanas, rezultātu rinda. Regresija: baseline 162, module-flow 18/18.

Nepārbaudīts: reāla Windows paziņojumu uzvedība un iPhone (WebKit nav pieejams). Saite ziņā ir gara (uzdevums ir saitē) — īsāku saiti var dot tikai serveris.

Nākamais: V5.10.1 — «Esmu gatavs sākt», personīgais laiks, paziņojums Master par sākumu.

## V5.10.1 — 2026-12-20 (aprobācijas labojumi)

Lietotāja aprobācija (dators + iPhone) un cēloņi:
- **Master nesaņēma attālināto darbu, bet dalībnieks redzēja «saņēma».** Cēlonis: ja dalībnieks ierakstījis citu vadītāja vārdu, fona saņemšana (neviens nevar apstiprināt) darbu noraidīja, bet tomēr apstiprināja serverim — darbs pazuda. Tagad tas paliek serverī (nav apstiprināts), zvaniņš rāda «Darbs gaida tavu lēmumu: Vārds … dalībnieks izvēlējies vadītāju «X»», un «Iesniegumi» lapā Master jautā un saglabā. Arī noraidīts darbs netiek apstiprināts.
- **Īsais kods neveidojās (2× «Mēģināt vēlreiz»).** Cēlonis: apturēta darba (incidents) laikā RouteCheck ignorē gandrīz visas darbības, arī «Rādīt īso kodu». RouteWrite tagad kodu izveido pats.
- **RouteWrite nevarēja ievadīt vadītāja īso kodu** (atbloķēšana / labošanas atļauja) — pievienots lauks «Vai ievadiet vadītāja īso kodu» zem «Skenēt nodarbību vadītāja QR».
- **Lapas aizsegs** izejot no darba lapas bija tikai teksta rinda lapas apakšā (RouteCheck tam nebija stila) — tagad pilnekrāna aizsegs.
- **Nederīga vērtība** iekrāsoja lauku bez skaidrojuma — zem lauka parādās iemesls.
- **Uzruna «Jūs»** visā RouteWrite (latviski): pamācība, darba lapa, apturēts darbs, «Par rīku», paziņojumi; vadītāja un dalībnieka ziņu šabloni. Tikai autora teksts — dalībnieku ievadītie vārdi netiek mainīti.
- «Tavs darbs atjaunots šajā **telefonā**» datorā — tagad «šajā ierīcē» (arī «Atbildes saglabājas šajā ierīcē»).
- **Attālinātā pamācībā** solis «Pārskati un iesniedz» runāja par QR rādīšanu — tagad par automātisku nosūtīšanu.
- «Par rīku» un «Privātuma politika» datorā izmanto platāku ekrānu un aizveras ar klikšķi ārpus loga.
- **Jaunas aktivitātes bloks:** «Izpildes veids» visā platumā, lasāmāki paskaidrojumi, bez tukšuma.
- **Meklētājs:** logu izjauca Master formu stils (lauks apakšā, rezultāti sānis) — salabots un pārzīmēts; galotnes un saikļi netraucē («dati un kopijas» atrod «Dati un kopija»); pievienotas iestatījumu un datu sadaļas un rīku lapas (pārkāpumi, atļaujas, dati, saņemšana).

Testi (`remote-submit.cjs`): citu vadītāju izvēlējies attālināts darbs netiek apstiprināts, paziņojums, pieņemšana «Iesniegumi»; uzruna «Jūs» pamācībā, darba lapā, «Par rīku» un apturētā darbā; attālinātās pamācības solis; pilnekrāna aizsegs; kļūdas skaidrojums; «Par rīku» aizvēršana ārpus loga; apturētā darbā īsais kods izveidojas un ir koda ievade; meklētāja izkārtojums un galotnes. Regresija: baseline 162, module-flow 18/18.

Nepārbaudīts: iPhone (WebKit nav pieejams). Lietotāja lēmums: nākamajā posmā Apps Script tiks papildināts (V3) — sk. REMOTE-MODE.md.

Nākamais: V5.11 — Apps Script V3 un attālinātās izpildes turpinājums (REMOTE-MODE.md).

## V5.10.2 — 2026-12-20

Aprobācija: kļūdas paziņojums aizsedza logo — tagad galvenes centrā; attālinātā RouteWrite privātuma politikā vairs nav QR/kameras teksta, ir sadaļas «Attālinātā izpilde» un «Serveris: īsie kodi un attālinātā iesniegšana» (servera sadaļa visiem RouteWrite uzdevumiem); «Izvēlēts cits vadītājs — pieņemt darbu?» ir vienots, centrēts logs (`routeConfirm`), nevis pārlūka confirm. Aprobācijas saraksts un nākamie darbi: [APROBACIJA.md](APROBACIJA.md).

Testi (`remote-submit.cjs`): kļūdas paziņojums centrā augšā; attālinātā privātuma politika; lēmuma logs centrā ar «Pieņemt darbu». Regresija: baseline 162, module-flow 18/18.

Nākamais: V5.11 (Apps Script V3 un attālinātā izpilde līdz galam) — APROBACIJA.md «Nākamo darbu saraksts».

## V5.11.4 — 2026-12-20 (publiskās vietnes pārbaudes labojums)

**Paveikts**
- RouteCards «Pievienot grupu» rinda vairs nav platāka par karti: ar klasiskām ritjoslām (Windows Chrome, mākoņa pārlūks) ~1040 px platumā radās horizontāla ritjosla visai lapai (iespējams, tas pats, kas agrāk novērotā «RouteCards nobīde pa labi»).
- `tests/remote-flow.cjs` pārbauda pārplūšanu 1040/1280 px atvērtai attālinātai grupai; reproducēts ar klasiskām ritjoslām (Chromium bez `--hide-scrollbars`).

**Publiskās vietnes pārbaude (V5.11.3, īstais V4 serveris):** «Uzdevumu sākšana», «Atvērt uzdevuma lapu», ziņā `…/routewrite/?c=…`, «darbu var sākt tikai vienreiz».

**Testi** — baseline 162; module-flow 19. PR #46 CI krita testa sacīkšu dēļ (poga nospiesta, pirms lapa pārgāja uz jauno grupu) — produkts nebija bojāts; tests salabots (gaida grupas virsrakstu) PR #47.

## V5.11.3 — 2026-12-20 (attālinātā izpilde līdz galam, aprobācija #60–#67)

**Paveikts**
- Master: «Izmantot šo kartīti» tikai saglabā izvēli (`route-suite:v1:chosen-card:<aktivitāte/grupa>`); skaidra poga «Atvērt uzdevuma lapu» (arī uzdevuma rindā un galvenē); solis «Sākts» («ziņa ar saiti gatava» attālināti); simulāciju teksti.
- RouteCards: lapa «Uzdevumu sākšana»; nesāktai grupai «Mainīt laiku» (sagatavošanās, darba laiks); beigtai grupai «Sākt vēlreiz» (jauna tās pašas kartītes sesija tai pašai grupai; Master atver jaunāko nebeigto); attālinātas grupas «Sākt» publicē bez kopīga sākuma (personīgais laiks); paziņojumi bez QR; «Pārkāpumi/Atļaujas» norāde par īso kodu.
- RouteWrite: īsā saite `…/routewrite/?c=KODS` (vecā `#c=` un ziņu sistēmu kodētā `#c%3D…` arī der); saprotams paziņojums bojātai saitei; «Esmu gatavs / Sākšu vēlāk»; paziņojums «Sāka darbu» (šifrēts kā iesniegums, `kind:'start'`) → Master saraksts aktivitātē un zvaniņš, atkārtots sākums ar to pašu vārdu citā pārlūkā tiek atzīmēts; apturētu darbu var iesniegt; «Lūgt labot» pieprasījums aiziet automātiski, atļauja ar īso kodu (pieprasījuma un ieraksta termiņš attālināti 30 dienas, saskaņots); attālinātie teksti (`ROUTE_REMOTE_TEXT`).
- Simulācija: «Simulācija fiziskā ierīcē» (QR telefonam / šī ierīce jaunā logā, telefonā brīdinājums), attālinātas grupas scenāriju teksti, attālinātā formulējuma simulēts dalībnieka ekrāns.
- Master saņemšana: paziņojumi pirms apstiprināšanas serverim (aizejot no lapas paziņojums vairs nepazūd).
- E-pasta koda formas izkārtojums. Pogu un lapu nosaukumi vienādi arī izstrādātāja režīmā.

**Pārbaudīts ar publisko vietni un īsto V4 serveri (pirms labojumiem):** attālinātā saite atveras; ziņu sistēmas kodēta saite deva tieši lietotāja redzēto paziņojumu.

**Testi**
- baseline 162; `tests/module-flow.cjs` 19 sekmīgi (jauns secīgs `tests/remote-flow.cjs`); `tests/apps-script.cjs` V4; ekrānuzņēmumi pārskatīti.

**Nākamais** — lietotāja aprobācija V5.11.3; servera izmaiņas nav vajadzīgas.

## V5.11.2 — 2026-12-20 (aprobācija #47–#59, Apps Script V4)

**Paveikts**
- RouteCards attālinātā grupa: «Rādīt ziņu / Paslēpt ziņu», bez prezentācijas un dublētās «Kopēt saiti», «Attālināti» atzīme; ziņas blokā vairs nav QR teksta.
- RouteCards grupu rindās darbu skaits ņem arī RouteMaster saņemtos darbus («0 darbi» → pareizs skaits, arī «Rezultāti (N)»).
- RouteCheck «Rezultāts dalībniekam attālināti»: ziņa ar īso saiti `…/routewrite/#c=KODS` (30 dienas, tā pati šifrētā rezultāta saite, ko atver tikai dalībnieka ierīcē) un kvīti; RouteWrite attālinātajā režīmā darbs ierīcē paliek 30 dienas; īsā saite atver arī `#result=`, arī ja RouteWrite cilnē jau atvērts.
- Master «Rezultāti»: «Attālināti» arī pēc aktivitātes veida, filtrs «Izpilde» (klātienē/attālināti); meklēšana pēc kvīts un darba koda (arī globālajā meklētājā).
- Master «Incidenti»: uzdevumi ar incidentiem augšā ar skaitu (sarkanā atzīmē), pārējie sakļauti «Uzdevumi bez incidentiem».
- Pārskats: kartīšu skaitā nav pārkārtojumu.
- RouteCards: kartītei nav darba laika («Vērtēšana un laiks» kartītei bez «Laiks» bloka); jaunai grupai laiks tukšs (bez limita), to norāda katrai grupai.
- Simulācija: «Izmēģināt telefonā» / «Atvērt šajā ierīcē», paskaidrojums; simulators rāda, vai simulē klātienes vai attālinātu grupu, attālinātai — iframe un telefona saite ar `rm=1`.
- Lietotāja teksti: tehniskie skaidrojumi (QR saturs un atslēga, servera pulkstenis, servera versijas) redzami tikai izstrādātāja režīmā (`routePlain`).
- E-pasts: noklusējumā Google konta e-pasts; «Pieslēgt» → serveris nosūta 6 ciparu kodu → ievada Master → «E-pasts savienots» un ziņa par savienojumu. Apps Script **V4** (`mail.start`, `mail.verify`, tabulas `mail_codes`, `mail_verified`; `inbox.mail` tikai apstiprinātam pārim). Ar V3 adrese saglabājas bez koda.

**Testi**
- baseline 162; `tests/module-flow.cjs` 18 sekmīgi; `tests/apps-script.cjs` V4 (kods, termiņš, mēģinājumi, pāris, glabāšana tikai jaucējvērtībās); jauni gadījumi `remote-submit.cjs` un `activity-flow.cjs`; ekrānuzņēmumi pārskatīti.

**Neatrisināts / nākamais**
- Apps Script V4 jāizvieto lietotājam. V5.11.3 — «Esmu gatavs / vēlāk», vienreizējs sākums, apturēta darba iesniegšana, «lūgt labot» attālināti.

## V5.11.1 — 2026-12-20 (aprobācijas labojumi)

**Paveikts**
- Īsā saite `…/routewrite/#c=KODS`: kamēr serveris atbild, redzams RouteWrite boot logo «Atver uzdevumu…» (nekad tukša lapa).
- RouteWrite sākuma lauks pieņem arī ielīmētu īso saiti (ved caur to pašu atvēršanu ar boot logo).
- Master «Rezultāti»: rindā poga «Atvērt» pirms «Posmi».
- Aktivitātes lapa: «Aktivitātes iestatījumi» (nosaukums, apstiprināšana, izpildes veids, kanāls, termiņš) pirms grupām un «Dot grupai kartīti»; grupas blokā izpildes veida kopsavilkums; «Arhivēšana» atsevišķi beigās.
- «Izpildes veids» skaidrojumi lietotāja valodā (bez QR/servera terminiem). Atlikušie neformālie vārdi RouteWrite → «Jūs».

**Testi**
- baseline 162; `tests/module-flow.cjs` 18 sekmīgi (jauns: iestatījumu secība, īsā saite sākuma laukā, boot logo, «Atvērt»).

**Nākamais** — V5.11.2 (aprobācija #47–#58).

## V5.11.0 — 2026-12-20 (Apps Script V3 un attālinātā izpilde, 1. daļa)

- **Apps Script V3** (`server/apps-script/Code.gs`, jāizvieto lietotājam — docs/APPS-SCRIPT.md): attālinātā uzdevuma īsā saite `rtask` (≤ 30 d), atbildes kanāla atzīmes (`reply`, `hint`; iesūtne pieņem arī `result=`/`unlock=`), e-pasta paziņojums iesūtnes īpašniekam bez satura, ne biežāk kā reizi 10 min. V2 rindas saderīgas.
- **Saites derīguma termiņš** (lietotāja prasība): aktivitātē «Saite derīga līdz»; ierakstīts ziņā («saite derīga līdz …»), uzdevumā (`dl`) un īsās saites derīgumā; RouteWrite pēc termiņa brīdina.
- **Īsā saite** ziņā `…/routewrite/#c=KODS` (ar V3); ar V2 — pilnā saite un paskaidrojums.
- **Kvīts pārbaude** (lietotāja jautājums): Master saglabā kvīti pie attālināti saņemtā darba; «Iesniegumi» laukā «Īsais kods, kvīts vai saite» 8 zīmju kvīts atver darbu vai pasaka, ka tāds nav saņemts; meklētājs atrod pēc kvīts.
- **Incidents attālināti** automātiski aiziet uz Master (strādā jau ar V2); dalībnieks redz «Incidents automātiski nosūtīts vadītājam (kvīts …)», QR tad netiek rādīts.
- **E-pasta paziņojumi**: Master → Iestatījumi → «E-pasta paziņojumi» (ar V3).

Testi: `apps-script.cjs` (rtask 30 d, atbildes kanāls, V2 rindas, e-pasts ar atslēgu, bez satura, 10 min intervāls); `remote-submit.cjs` (termiņš ziņā un uzdevumā, īsā saite un tās derīgums, `#c=` atvēršana, V2 rezerve ar pilno saiti, darba un incidenta norāde serverim, automātisks incidents bez QR, kvīts pārbaude, e-pasta iestatījums). Regresija: baseline 162, module-flow 18/18.

Nepārbaudīts: reāls V3 serveris (gaida izvietošanu), reāls e-pasts, iPhone.

Nākamais: V5.11.1 — «Esmu gatavs / vēlāk», personīgais laiks, sākuma paziņojums Master, vienreizējs sākums, apturēta darba iesniegšana; V5.11.2 — kopsavilkums un rezultāta saite atpakaļ, atļaujas attālināti.

## V5.11.5 — 2026-12-20 (Route saimes apstiprinātās ikonas; mērķēta testēšana)

Sākumpunkts `main` d81bdec (V5.11.4, Claude PR #47); netika konstatēti atvērti PR. Īpašnieka apstiprinātais dizains: [BRANDING.md](BRANDING.md).

- Septiņas unikālas aktīvās ikonas no `apps/family/brand-assets/`; RouteLab reljefa profils + mēroga lineāls. Vecais zaļais logo vairs netiek ģenerēts lietotnēs. Moduļu pārskats, rīku katalogs, pārslēdzējs, galvenes, ielāde, prezentācija, skenera zīmols, privātuma lapas un PWA/favicons atjaunināti.
- Desmit rezerves zīmju varianti saglabāti `apps/family/design-archive/routelab/` (SVG/PNG, priekšskatījumi); netiek automātiski publicēti būvē. RouteGo/Map/Lab funkcionalitāte neaktivizēta. Baseline, serveris, uzdevumu/QR formāti un funkciju loģika netiek mainīti.
- Īpašnieka lēmums: pilnie baseline, module-flow, remote-flow un citi lieli testi tikai pēc pieprasījuma. CI pēc noklusējuma veic būvi, skarto JS sintakses un aktīvo ikonu statisko pārbaudi; zīmola izmaiņu PR — īss Chromium smoke. Pilnā testu kopa saglabāta manuālai Actions palaišanai ar `suite=full`. AGENTS.md un BRANDING.md precizē nākamo aģentu pienākumu.
- Lokāli: tīra būve un `tests/branding.cjs` sekmīgi (7 atšķirīgas zīmes, 5 būves ieejas, SVG/PNG/ICO, manifesti, versijas, SW priekšielāde, arhīva izolācija); skarto JS sintakse derīga. Īsais Chromium tests pievienots; lokālā Chromium izpilddatne nav pieejama, tāpēc pārbaude jāveic PR CI. Pilnie scenāriji apzināti nav palaisti.
- Nākamais: Claude turpina V5.11.4 WORK-LOG un APROBACIJA atlikušos funkcionālos uzdevumus, ievērojot jaunās zīmolu un testēšanas prasības. Īstās iOS/PWA ikonu atjaunošanās pārbaude paliek aprobācijai.

## V5.11.6 — 2026-12-20 (aprobācijas labojumi; kopsavilkums dalībniekam no servera V5)

Sākumpunkts `main` ce91e50 (V5.11.5). Īpašnieka lēmums: serveris pārbauda darbu pēc iesniegšanas un atdod kopsavilkumu ar dalībnieka ID ierīcei un Master; vārds serverī nenonāk.

- Serveris V5 (`server/apps-script/Code.gs`): `grade.key` (vērtēšanas dati ar iesūtnes atslēgu), `grade.check` (tikai iesūtītam darbam, viens kopsavilkums darbam), `inbox.take` atdod `grade`. Vērtēšana ģenerēta no RouteCheck (`scripts/server-grading.mjs`). **Jāizvieto lietotājam** (docs/APPS-SCRIPT.md).
- RouteCards: vērtēšanas datus nosūta pēc attālinātās grupas sākšanas un pēc izmaiņām; grupas laiks redzams rindā, «Sākt» tikai pēc «Apstiprināt laiku»; pārkāpumos/atļaujās vairākatzīme un dzēšana ar slīdni un kodu.
- RouteWrite: dalībnieka ID pie vārda; pēc iesniegšanas kopsavilkums uzreiz (procenti, līmenis, punkti) un «Skatīt kopsavilkumu pa posmiem»; rezultāta lapā «Izpildīts attālināti/klātienē»; privātuma teksts papildināts.
- Master: visa rinda atver darbu/personu; «Nodarbības gaita» abām vidēm; nodarbību atzīmēšana, filtrs un dzēšana ar slīdni un kodu; ID un «Dalībniekam izsniegts» rezultātos; ID meklējams.
- Testi (mērķēti, pēc V5.11.5 noteikuma): `tests/apps-script.cjs` (V5), jauns `tests/server-grading.cjs` (400 nejauši gadījumi = RouteCheck), jauns `tests/v5116-flow.cjs` (pārlūkā, imitēts serveris ar īsto Code.gs vērtēšanu) — sekmīgi; būve, `tests/branding.cjs`, sintakse. `tests/remote-flow.cjs` pielāgots jaunajam laika blokam, bet **nav palaists** (pilnie scenāriji tikai pēc pieprasījuma). Baseline 162 un module-flow nav palaisti.
- Nav pārbaudīts: īstais Apps Script V5 (gaida izvietošanu), iPhone.
- Nākamais: V5 izvietošana un aprobācija; incidentu/atļauju ieslēgšana attālinātai aktivitātei; servera apraksts vadītāja privātuma politikā.

## V5.11.7 — 2026-12-20 (atlikušie punkti; serveris V6)

Sākumpunkts `main` 63a511f (V5.11.6). Lietotājs: serveris V5 izvietots un darbojas.

- RouteWrite kopsavilkumā līmeņa žetons sakārtots (mazs, līdzināts, ar nosaukumu).
- Žetons «Klātienē» / «Attālināti» visiem: RouteCheck rezultātu sarakstā (ar dalībnieka ID), Master dalībniekos un rezultātos.
- Attālinātai aktivitātei: «Godīgas izpildes uzraudzība (incidenti)» un «Atļaut lūgt labot iesniegto darbu» var izslēgt pirms kartītes došanas.
- Serveris V6: kopsavilkumu ierobežojums iesūtnei (60/10 min) un ID (20/dienā); Master paziņojums «Aizdomīgi attālināti ieraksti». **Jāizvieto lietotājam.**
- Privātuma politika: Master, RouteCards, RouteCheck — sadaļa par serveri; Master vairs neapgalvo, ka servera nav.
- Simulācijā dalībnieka teksti ar «Jūs» (`routeFormal` arī `?preview=1`).
- Testi (mērķēti): `tests/apps-script.cjs` (V6), `tests/server-grading.cjs`, jauns `tests/v5117-flow.cjs` — sekmīgi; būve, branding. Pilnā regresija nav palaista.
- Nākamais: V6 izvietošana un aprobācija; V6.0 līgums pēc lēmuma.

## V5.11.8 — 2026-12-20 (planšetes kājene)

- Planšetē (skārienekrāns, platums ≥ 901 px) vadītāja rīkos tāda pati kompakta vienas rindas kājene kā datorā; agrāk RouteCheck tālruņa stils (`pointer:coarse`) to izstiepa trīs rindās (~157 px). Pārbaudīts Chromium ar skārienemulāciju 1280×800: Master un RouteCards 37 px, viena rinda. Šaurākā portreta skatā (< 901 px) paliek tālruņa izkārtojums lapas beigās.

## V5.12.0 — 2026-12-20 (attālinātās izpildes drošības nostiprināšana; serveris V7)

Pamats: īpašnieka iesniegtā neatkarīgās drošības pārbaudes specifikācija. Sākumpunkts `main` ad9854b (V5.11.8).

- Serveris V7: servera sesijas («Esmu gatavs»), atomāra iesniegšana un vērtēšana, viena sesija mēģinājumam, vietu skaits / individuālās vienreizējās saites, servera laiks un termiņš, labošana tikai pēc vadītāja atļaujas, anulēšana, detalizētais kopsavilkums uzreiz / pēc grupas beigām (noklusējums) / pēc atļaujas, servera incidenti ar apvienošanu, vecā `grade.check` slēgta. **Jāizvieto lietotājam.**
- RouteWrite: sesija pirms darba sākšanas (bez interneta attālināto darbu nesāk), personīgais kods `&k=`, iesniegšana sesijā, kopsavilkums uzreiz (punkti, %, līmenis), detalizētais — kad atvērts; darbs nekad nepazūd (nederīgas sesijas gadījumā iesūtnē bez kopsavilkuma).
- RouteCards: noteikumi un kodu jaucējvērtības serverim, personīgo saišu saraksts, «Atvērt detalizēto kopsavilkumu», «Beigt nodarbību» atver detalizēto, labošanas atļauja → `session.allow`; ziņa ar ielādes joslu, līdz īsā saite gatava; laika bloka izkārtojums; attālinātai grupai nav «Laiks vēl nav sākts».
- Master: aktivitātes sadaļa «Drošība un kopsavilkums dalībniekam» (incidenti, labošana, piekļuve, vietas, detalizētā kopsavilkuma brīdis); servera incidenti un atbilžu neatbilstība kā «Aizdomīgi attālināti ieraksti»; «Anulēt sesiju».
- Testi (mērķēti): `tests/apps-script.cjs` (V7 drošības tabula: 2–13, 17, 19, 20, atkārtots 5 pieprasījumu minēšanas scenārijs — noraidīts), `tests/server-grading.cjs`, jauns `tests/v5120-flow.cjs` (pārlūkā ar īsto Code.gs) — sekmīgi. Pilnā regresija nav palaista. `v5116/v5117-flow` izmanto veco V5 imitāciju — nav palaisti.
- Nav atrisināts: #89 (lapa aizlec uz augšu) — neizdevās atkārtot.

## V5.12.5 — 2026-12-21 (iesniegumu un paziņojumu stabilizācija)
- Sākumpunkts V5.12.4, commit 628440a. Paziņojumi vienotā hronoloģijā ar veidu/grupu filtriem, individuālu un filtrētas sadaļas dzēšanu; saņemšanas paziņojums pēc katras apstrādātas rindas un pirms servera apstiprinājuma.
- Master «Iesniegumi» vairs nedublē visu uzdevumu katalogu. Atsevišķi pieņemtie darbi (tiešā saite uz darbu), neizskatītie ieraksti, karantīna/drošības notikumi un lokāls arhīvs. No paziņojuma atver konkrētu ierakstu. Arhivēšana nav rezultāta apstiprināšana un neizdzēš servera iesniegumus; arhīvu var atjaunot. Vecie saglabātie drošības paziņojumi migrē uz lokālajiem izskatāmības ierakstiem.
- V5.12.4 remotePacketTrust un gala apstiprināšanas drošības vārti nemainīti. Serveris Apps Script V9 un dalībnieka saites/kopsavilkums nemainīti. Atkārtota pārbaude pēc kļūdas ir mērķēta uz konkrētu iesūtnes ierakstu. Karantīnā nenotiek servera ack.
- Lokāli: būve, JS sintakse, V5.12.4 drošības testi ar V5.12.5 paziņojumu/karantīnas/precīzās saites pārbaudēm, Apps Script V9 un branding pārbaude. Chromium izpilddatne /usr/lib/chromium/chromium šajā vidē nav pieejama; pārlūka testi un reālie auditi 14/14.1 vēl jāapstiprina. Nav izmantoti īsti dalībnieku dati.

## V5.12.6 — 2026-12-21 (paziņojumu diagnostikas eksports)
- Izstrādātāja panelis → Žurnāls → «Paziņojumu diagnostika» rāda tekstu, ID, statusu un navigācijas ceļu; «Lejupielādēt paziņojumus»: JSON momentuzņēmums no šīs ierīces paziņojumu krātuves, ieskaitot saņemtos/nelasītos paziņojumus, aktīvos/arhivētos izskatīšanas ierakstus un saglabātās dzēsto paziņojumu signatūras. Katrs klikšķis nolasa aktuālos datus; eksports nemaina krātuvi un nesazinās ar serveri. Iepriekš izdzēstus vai rotācijas dēļ vairs nesaglabātus ierakstus pilnībā atjaunot nevar.
- Eksportā tikai atļautie metadatu lauki, vadītāja navigācijas saites bez piekļuves parametriem. Var saturēt dalībnieku vārdus; kopīgot tikai ar uzticamu personu. Apps Script V9 un saņemšanas/drošības plūsma nemainīta.
- Mērķētais tests: tests/notification-export.cjs — sekmīgs lokāli, iekļauts CI būvē. Pilnā pārlūka regresija nav palaista; paredzēts īpašnieka eksports faktiskajā darba vidē un pilnīgāks uzdevums nākamajam labojumam.

## V5.12.7 — 2026-12-21 (iesniegumu, paziņojumu un drošības sistēmas stabilizācija)
Sākumpunkts `main` c73391c (V5.12.6). Zars `fix/v5.12.7-inbox-notices`. Pamats: īpašnieka uzdevums V5.12.7 un audita eksporti (izstrādes žurnāls, krātuves struktūra, paziņojumi). Rezerves kopija ir šifrēta; parole nebija pieejama, tāpēc tā netika atjaunota — pārbaudes ar sintētiskiem datiem.
- **Paziņojumu navigācija**: katram paziņojuma veidam mērķis (`target`): darba sākums → dalībnieka sākums grupas lapā; jauns/labots darbs → RouteCheck konkrētais darbs; incidents/labošanas pieprasījums → RouteCards konkrētais ieraksts; drošības/karantīnas/saņemšanas kļūda → konkrētais izskatīšanas ieraksts; gaidoši darbi → saraksts «Serverī gaida saņemšanu». Objekts tiek atrasts pēc ielādes, sadaļas atvērtas, filtrs notīrīts, aizritināts un iekrāsots (3 pulsi, tad statiski). Ja objekts vairs neeksistē — paskaidrojums (aktivitāte/grupa/uzdevums/darbs nav šajā ierīcē) un «Atpakaļ uz paziņojumiem»; nekas netiek atjaunots.
- **Paziņojumu centrs**: viena attālinātā ieraksta saistītie drošības un kļūdu notikumi — viens izskatīšanas ieraksts ar vēsturi; dublējoši paziņojumi apvienoti (arī vecie `suspicious:` + `failed:`). Rīku «gaidoši darbi» paziņojums vairs neskaita ierakstus, kam jau ir izskatīšanas ieraksts, un nosauc veidus (darbi, sākumi, incidenti, pieprasījumi). Hronoloģija, filtri, dzēšana un dzēsto neatgriešanās saglabāti.
- **Iesniegumi**: četras sadaļas; visi saņemtie darbi (nevis 20) pa aktivitātēm ar meklēšanu un filtriem; serverī pārbaudītie nošķirti no agrāk saņemtajiem bez servera apliecinājuma. Fona kārta neatiestata filtrus un atvērtās sadaļas.
- **Detalizēts ieraksts**: dalībnieks (tikai no atšifrēta darba), ID (atzīmēts, ka no servera), aktivitāte, grupa, kartīte, kvīts, iesniegšanas laiks, statuss, problēma, pēdējā pārbaude un rezultāts, nepieciešamā darbība; trūkstošais — «nav pieejams».
- **«Pārbaudīt vēlreiz»**: progress ierakstā, strukturēts rezultāts ar iemeslu (tīkls, serveris, ieraksts serverī vairs nav, iesūtnes termiņš, nav uzdevuma, uzdevums mainīts, bojāts formāts, datu neatbilstība, karantīna, gaida lēmumu, saņemts) un vēsture. Vairs neizlaiž pārbaudi, ja fonā notiek cita (gaida un ņem slēdzeni). Saņemts darbs → ieraksts arhīvā, darbs «Saņemtie darbi». Nepārbaudāms darbs netiek pieņemts.
- **Labojums**: identiska jau saglabāta darba kopija (piem., darba īsais kods pēc servera piegādes) vairs netiek nosaukta par aizdomīgu — tā ir «Jau saņemts». Citas atbildes vai nesaglabāts darbs bez servera vērtējuma — karantīna kā līdz šim.
- **Rezerves kopija**: iekļauti paziņojumi, izskatīšanas ieraksti ar vēsturi un darba sākumu saraksti; validācija; atjaunošana neko nesūta serverim. **Izstrādātāja panelis**: eksportā mērķis, `ref`, ieraksta fakti, pēdējā pārbaude un vēsture; žurnālā paziņojuma atvēršana, mērķis, atrasts/nav, izcēlums, pārbaudes rezultāts.
- **Galvene 320 px**: rīka nosaukums vairs netiek saspiests līdz 1 px (paliek rīka ikona). Konstatēts pilnajā regresijā; bija arī V5.12.6.
- **Izmeklēšana (uzdevuma 9. punkta ieraksts)**: V5.12.4–5.12.6 virsrakstu «Aizdomīgs novērtēts ieraksts nav nolasāms» piešķīra jebkuram neizdevušamies ierakstam ar servera vērtējumu — t. i., katram V9 darbam. Servera vērtējums nozīmē, ka serveris darbu pieņēma derīgā sesijā. Krātuves eksportā aktivitātēm «AUDITS V5124 KOPIGA» (grupa 14) un «AUDITS INDIVIDUALA V5123» (audita tests 13.1) šajā ierīcē nav uzdevuma piesaistes (`assignment:`), ir tikai darba sākumi — visticamāk, grupas nodarbība pēc darba sākšanas tika aizstāta vai noņemta, un Master nevarēja atrast uzdevumu, ar ko darbu atšifrēt. Tā ir tehniska saņemšanas kļūda, nevis pierādīts viltojums. Bez rezerves kopijas paroles un servera datiem precīzo ierakstu apstiprināt nevar. Ieraksti paliek serverī (nav `ack`); V5.12.7 tos rāda kā «Saņemšanas kļūda» ar iemeslu.
- **Novecojušās saites (3 darbu paziņojumi bez rezultāta)**: 2 no tiem attiecas uz tām pašām grupām bez uzdevuma piesaistes. Trešajam («AUDITS KOPIGA V5123») piesaiste ir, bet rezultātu ieraksts ir tukšs (328 B) — darbs pēc saņemšanas noņemts no šīs ierīces rezultātiem (dzēšana vai nodarbības atiestatīšana). Sinhronizācijas kļūda eksportos nav redzama. Tagad šādi paziņojumi paskaidro iemeslu, nevis atver tukšu lapu.
- **Apstiprināts ar īpašnieka rezerves kopiju** (atvērta izolēti, bez savienojuma ar serveri; atšifrētā kopija pēc analīzes izdzēsta, repozitorijā nav): aktivitātes «AUDITS V5124 KOPIGA» kopijā vairs nav vispār (aktivitāte dzēsta kopā ar darbu); «audita tests 13.1» grupa ir, bet tai nav ne uzdevuma piesaistes, ne rezultātu, ne uzdevuma RouteCards/RouteCheck darbvietā (grupas nodarbība dzēsta). Abi servera vērtētie neizdevušies ieraksti visticamāk pieder dzēstajai aktivitātei — tehniska saņemšanas kļūda, nevis viltojums (servera datus nepārbaudīju). «audita tests13»: uzdevums, publikācija un vērtēšanas atslēgas ir vietā, bet RouteCheck darbvietā 0 darbu un Master rezultātos 0, dzēšanas pēdu (`tomb`) nav — saņemtais darbs ir pazudis bez pēdām; jānoskaidro, vai tas dzēsts ar roku. Ja nē, iespējama pārrakstīšana no citas cilnes/kopijas — atsevišķs izmeklēšanas posms. Kopija atjaunojas V5.12.7: 12 darbi (9 attālināti bez servera apliecinājuma, atzīmēti), «Iesniegumi» bez kļūdām.
- **Testi** (pēc īpašnieka pieprasījuma — pilnā regresija): `baseline/routecheck/tests/run.cjs` (162 pārbaudes) un `tests/module-flow.cjs` ar visiem iekļautajiem scenārijiem — sekmīgi. `tests/v5120-flow.cjs` papildināts (konkrētā karantīnas ieraksta atvēršana no paziņojuma, izcēlums, «Pārbaudīt vēlreiz»; sākuma un darba paziņojumu mērķi; novecojusi saite; gaidošo saraksts) — sekmīgs. Jauns `tests/v5127-notices.cjs` — sekmīgs. `notification-export`, `server-grading`, `activity-plan-unit`, `student-scope`, `apps-script`, branding — sekmīgi. `remote-submit.cjs` un `remote-flow.cjs` pārrakstīti uz īsto Code.gs V9 atmiņā un «Esmu gatavs» sesiju (vecā V2/V4 imitācija nevarēja reģistrēt piekļuvi), plus apstiprināšanas solis aktivitātes iestatījumos. `master-camera`, `full-backup`, `legacy-import` un `module-flow` pielāgoti V5.12.5+ lapai «Iesniegumi». `v5116-flow.cjs`/`v5117-flow.cjs` — vecā V5 plūsma, nav palaisti. Pārlūka testi lokāli Chromium ar sintētiskiem datiem; reāls telefons, Safari/iOS un īstais Apps Script nav pārbaudīti.
- Apps Script V9 nav mainīts.
- **Nav atrisināts**: «audita tests13» darba pazušana bez pēdām (jāapstiprina, vai dzēsts ar roku); #89 joprojām nav atkārtots.
- **Nākamais**: īpašnieka praktiskā pārbaude publicētajā V5.12.7 pēc PR secības; lēmums par `v5116/v5117-flow` pārrakstīšanu vai izņemšanu.

## V5.12.8 — 2026-12-21 (sākšanas rezultāts pie grupas, paziņojumu precizējumi, RouteCheck grupas izvēle)
Sākumpunkts `main` e428746 (V5.12.7). Zars `fix/v5.12.8-start-notices`. Apps Script V9 nav mainīts; drošības mehānismi un V5.12.7 auditā apstiprinātās funkcijas nav pārbūvētas.
- **Rezultāts pie darbības** (RouteCards): pēc «Sākt», «Publicēt bez grupas», «Sākt laiku», «Rādīt QR», atbloķēšanas un labošanas atļaujas izsniegšanas QR / ziņa / saites (ar to ielādes stāvokli) ir konkrētās grupas blokā; lapa aizritina līdz tam un to izceļ; statusa teksts ir blokā, nevis atsevišķi lapas augšā. Kopīgajā un individuālajā saitē, datorā un telefonā.
- **Paziņojumi**: izcēlums notiek, tiklīdz ieraksts parādās (DOM izmaiņas, nevis 200 ms taimeris un 50 ms aizture); pulsēšana un paliekošs izcēlums saglabāti. Darba sākumi vairs netiek skaitīti/rakstīti kā «saņemti darbi» (statusa rinda, izstrādātāja žurnāls, pārbaudes rezultāts). «Attālināti ieraksti gaida saņemšanu» tiek atjaunināts vietā (ar pārbaudes laiku, nekļūst atkal «jauns») un dzēsts, kad Master visu saņēmis vai ierakstu serverī vairs nav; ja gaida tikai darba sākumi — kategorija «Darba sākšana». Navigācijas mērķi žurnālā un eksportā — kā V5.12.7.
- **RouteCheck «Grupa»**: izvēle vienmēr rāda atvērtā darba grupu. Kļūda: ja RouteCheck darbvietā bija citas grupas tās pašas kartītes sesija, bet atvērtais ieraksts nebija sesiju sarakstā (pirmās grupas ieraksts ir pati kartīte), pārlūks rādīja pirmo sarakstā (AUDITS 15.1 grupai AUDITS 15). Atkārtots V5.12.7 būvē, labots.
- **`v5120-flow.cjs` CI kļūda (PR #58)**: cēlonis — testa atsevišķā palaišana. Bez `module-flow` konteksta netika izvēlēta lokālā darbvieta, tāpēc Master rādīja pieteikšanās soli un aktivitātes formas nebija. Lietotnes kļūda nav; testa palaidējs tagad iestata lokālo darbvietu un bloķē īsto Apps Script kā `module-flow`.
- **Testi**: jauns `tests/v5128-flow.cjs` (telefonā: klātienes un attālinātā kopīgā saite, bloks izcelts un redzams, nav dublikāta augšā; grupas izvēle ar citas grupas sesiju) — sekmīgs; `v5120-flow` (papildināts: attālinātās individuālās saites ziņa un ielāde grupas blokā) — sekmīgs; `v5127-notices` (papildināts: atjaunināšana vietā, gaidošo paziņojuma dzēšana) — sekmīgs; `remote-submit`, `remote-flow`, `activity-flow`, `v5124-security`, `notification-export`, branding — sekmīgi. Pilnā regresija nav palaista (V5.11.5); CI pilnajā komplektā pievienoti `v5120-flow` un `v5128-flow`.
- **Nav atrisināts**: «audita tests13» darba pazušana (gaida īpašnieka atbildi); #89.
- **Nākamais**: īpašnieka pārbaude publicētajā V5.12.8 — «Sākt» kopīgai un individuālai saitei datorā un telefonā; paziņojumu izcēlums; RouteCheck grupas izvēle, atverot darbu no paziņojuma.

## V5.12.9 — 2026-12-21 (navigācija pēc darbībām, sarakstu kārtošana, iPhone izkārtojums)
Sākumpunkts `main` ee683a2 (V5.12.8). Zars `fix/v5.12.9-navigation-lists`. Apps Script V9, drošība un strādājošās funkcijas nav mainītas.
- **Navigācija**: pēc aktivitātes izveides — uz bloku «Grupas»; pēc grupas pievienošanas — uz tās grupas kartīšu bloku; pēc kartītes izvēles — uz «Izvēlēta kartīte». Uzdevuma lapa, atvērta no Master, rāda šīs grupas nodarbību (beigušos bloku izvērš). Objekta augša vienmēr tiek novietota tieši zem fiksētās galvenes (logā vai iekšējā ritināmajā laukā), un pozīcija tiek pielāgota, ja virs tā vēlāk parādās saturs (QR, citi bloki), kamēr lietotājs pats neritina.
- **RouteCards «Uzdevumu sākšana»**: bloki «Klātienes nodarbības» un «Attālinātās nodarbības». Aktīvās un sagatavotās redzamas (jaunākās augšā pēc izveides laika); beigušās sakļautas ar skaitu (jaunākās beigas augšā). Vecie ieraksti bez laika saglabā stabilu secību. Atvērtā vai tikko beigtā nodarbība savu sakļauto daļu izvērš. Sakļaušana neko nearhivē, nedzēš un nemaina statusus vai servera sesijas.
- **Master aktivitātes**: jaunākās augšā (jaunām aktivitātēm saglabā izveides laiku; vecās — pēc saglabātās secības). Pabeigtās — kur visām grupām visas nodarbības beigušās vai apturētas — atsevišķā sakļautā blokā; aktivitāte bez grupām vai ar grupu bez nodarbības ir sagatavota. Meklēšana darbojas abās daļās un atver sakļauto daļu, ja tajā ir atbilstības. Arhīvs paliek atsevišķs.
- **Izcelšanas aizkave**: cēlonis — `routeFocus` gaidīja Master klasi `starting`, ko noņem fiksēti pēc 1,05 s arī tad, ja ielādes ekrāns netiek rādīts (pāreja Route saimē). Tagad gaida tikai redzamu ielādes ekrānu. Izstrādātāja žurnālā: laiks no klikšķa līdz lapai, objektam un izcēlumam. Tajā pašā lapā mērīts < 0,9 s (testā).
- **iPhone izkārtojums**: atzīmēšanas rūtiņa vienmēr pie nosaukuma pirmās rindas; «Atvērt» vienā vietā visās rindās; nodarbību pogas telefonā vienā kolonnā, vienāda augstuma, vienā rindā. Galvenē, kur nosaukums neietilpst (ar atpakaļ bultu līdz 400 px, vienmēr līdz 365 px), nosaukuma vietā rīka ikona. Statusa paziņojums virs iPhone apakšējās joslas (drošā zona). Grupu pievienošanā «vai» ir vienā līmenī ar laukiem (īpašnieka ekrānuzņēmums).
- **Testi**: jauns `tests/v5129-flow.cjs` (telefonā 390 px: navigācija pēc izveides/pievienošanas/izvēles, uzdevuma lapa ar grupu, bloki un kārtošana, sakļautās beigušās, pabeigtās aktivitātes un meklēšana, izcēlums tajā pašā lapā, saraksti 320/375/390) — sekmīgs. `v5128-flow`, `v5120-flow`, `v5127-notices`, `activity-flow`, `remote-flow`, `remote-submit`, `visual-quality` — sekmīgi. Pilnā regresija nav palaista; CI pilnajā komplektā pievienots `v5129-flow`.
- **Nav pārbaudīts**: reāls iPhone/Safari; pāreja starp rīkiem ar aktivitātes kontekstu mainīta tikai uzdevuma lapas atvēršanai.
- **Nav atrisināts**: «audita tests13» darba pazušana (gaida atbildi); #89.

## V5.12.10 — 2026-12-21 (audita labojumi: vienots vērtējuma kopsavilkums, rezultāta īsais kods)
Sākumpunkts `main` 3690760 (V5.12.9). Zars `fix/v5.12.10-results-code`. Apps Script V9 nav mainīts (servera veids `result` — 30 min, vienreizējs — jau bija). Vērtēšanas algoritms nav mainīts.
- **Vērtējuma kopsavilkums (AUDITS 21–23)**: cēlonis — attēlojums, nevis vērtēšana. RouteCheck `assess().bad` un rezultāta koda `c[2]` ietver arī neprecīzos (un `bad` — arī neaizpildītos), tāpēc īsajā kopsavilkumā «12 kļūdas», detalizētajā «11 kļūdas + 1 neprecīzi». Tagad visur pieci vienādi grupas: precīzi · pielaidē · neprecīzi · kļūdas · neaizpildīti — RouteWrite servera kopsavilkums (`routeTally` no rezultāta koda), RouteWrite/RouteCheck rezultāta skats (flīze «tukši» → «neaizpildīti»), RouteCheck pārbaudes skats (5 žetoni) un Master rezultātu rinda (`detail.imp`, `detail.empty` papildus `ok/near/bad`; `detail` neietekmē `revision`). Vecās piegādes bez `imp/empty` rāda kā agrāk, līdz RouteCheck tās pārraksta.
- **Privātā režīma paziņojums**: pārlūks privāto logu droši atpazīt nevar — tas bija statisks pamācības teksts, nevis noteikšana. Tagad formulēts kā vispārīgs nosacījums («Darbu pilda parastā pārlūka logā, nevis privātajā (inkognito) režīmā.»), informatīvs, nevis brīdinājums.
- **Master rezultātu atlase**: mainot filtru vai meklēšanu, atzīmējums tiek notīrīts (paziņojums statusa joslā); «Apstiprināt atzīmētos» un CSV ņem tikai redzamos atzīmētos (papildu aizsardzība).
- **Rezultāta īsais kods** (papildus QR; esošais saglabāts): RouteCheck prezentācijā zem vārda/norādes «Rādīt īso kodu»; RouteCheck individuālajā pārbaudē bloks «Rezultāta kods» (klātienes darbiem); Master rezultātu tabulā katram klātienes dalībniekam «Rezultāta kods» (atver RouteCheck pārbaudi un izveido kodu). RouteWrite iesnieguma skatā blakus «Skenēt rezultāta QR» — «Ievadīt rezultāta kodu». Kods satur tieši rezultāta QR tekstu (šifrēts dalībnieka ierīcei), tāpēc kopsavilkums ir identisks; derīgs 30 min, nolasāms vienreiz; cita ierīce bez šī darba to atvērt nevar.
- **Dalībnieku saraksts (RouteCheck rezultāti)**: statusa žetoni («labots», «uzmanību», «cits vadītājs», «Pārkārtots») vienā aplaužamā rindā ar darba veida un ID žetonu, nevis katrs savā rindā.
- **Testi**: jauns `tests/v51210-flow.cjs` (īstais Code.gs V9 atmiņā: klātienes darbs ar neprecīzu, tukšu un kļūdainu lauku — vienādi skaitļi RouteCheck, dalībnieka rezultātā un Master; kods no pārbaudes, prezentācijas un Master; vienreizējs; cita ierīce neatver; tas pats kopsavilkums kā QR; privātā režīma teksts; filtrs notīra atlasi; žetoni vienā rindā; prezentācija ietilpst ekrānā). Sekmīgi lokāli: v51210-flow, v5129-flow, v5128-flow, v5120-flow, v5127-notices, remote-flow, remote-submit, activity-flow, visual-quality. Pilnā regresija nav palaista (V5.11.5).
- **Nav pārbaudīts**: reāls tālrunis; publicētā Apps Script reālā atbilde veidam `result` (izmantots tas pats Code.gs V9 kods).
- **Nav atrisināts**: «audita tests13» darba pazušana (gaida atbildi); #89.

## V5.12.11 — 2026-12-21 (darbs atveras ar savu grupu, Google Drive panelis, līmeņu žetoni)
Sākumpunkts `main` (V5.12.10). Zars `fix/v5.12.11-group-open`. Apps Script V9 nav mainīts.
- **Grupas pieprasījums**: RouteCards un RouteCheck vairs neatsaka ar «Atver šai kartītei piesaistīto aktivitātes grupu» / «… nav piesaistīts atvērtajai aktivitātes grupai», ja darbs (nodarbība, uzdevums) pieder citai tās pašas RouteMaster grupai — lapa pārslēdzas uz darba grupu (URL `activity/group` un konteksts, `toolAdoptContext`; RouteCheck atrod grupu pēc `assignment:` ieraksta, `toolContextOfTask`). Atteikums paliek tikai tad, ja grupas RouteMaster vairs nav; teksts paskaidro, kas noticis un ko darīt. Pārslēgšanās notiek, atverot darbu un darbībā ar to (ne fona saglabāšanā).
- **Google Drive mākonis galvenē**: atver paneli pie pogas ar to pašu vadību kā iestatījumos (stāvoklis, konts, «Pieslēgt»/«Turpināt ar Google», parole, «Sinhronizēt tagad», versijas izvēle konfliktā, «Atvienot») un saiti «Visi sinhronizācijas iestatījumi». Iestatījumi nemainīti; ja iestatījumu panelis jau redzams, poga aizritina līdz tam. Aizver ar ✕, Escape vai klikšķi ārpusē.
- **Moduļu pārskats**: līmeņu žetoni AP/DA/NA vienā rindā (arī 320 px).
- **Testi**: `tests/v51210-flow.cjs` papildināts (citas grupas saite RouteCards un RouteCheck), jauns `tests/v51211-cloud.cjs`; `module-flow.cjs` un `workspace-entry.cjs` pielāgoti jaunajai uzvedībai. Sekmīgi lokāli: v51210-flow, v51211-cloud, v5129-flow, v5128-flow, v5120-flow, workspace-entry, visual-quality. `module-flow` (pilnais) nav palaists (V5.11.5).
- **Nav pārbaudīts**: reāls Google konts panelī; reāls tālrunis.
- «audita tests13»: īpašnieks neatceras dzēšanu — pēdu nav; atstāts kā neizskaidrots.

## V5.12.12 — 2026-12-21 (Master rezultātu rindas darbības)
- «Atvērt» un «Posmi» katrā rindā vienā vietā; rezultāta koda poga («Kods», klātienes darbiem) beigās savā fiksētā vietā, vienā rindā (agrāk «Rezultāta kods» lūza divās rindās un pabīdīja «Atvērt»). Telefonā pogas pa kreisi bez tukšās vietas.
- Testi: v51210-flow sekmīgs; ekrānuzņēmumu pārbaude 1500 un 390 px (pozīcija vienāda, pogas vienā rindā).

## V5.12.13 — 2026-12-21 (kods tieši rezultātos, sakļauto sarakstu poga, meklēšanas automātiskā aizpilde)
- **Master «Kods»**: kodu izsniedz turpat — bloks zem rindas ar kodu, derīgumu un pogām «Skatīt visu rezultātu» / «Aizvērt» (vai «Izsniegt jaunu kodu»); lapa nemainās. RouteCheck darba `detail` saglabā klātienes darba kopsavilkumu `fb` (tie paši dati kā rezultāta QR, bez pareizajām atbildēm); Master to šifrē dalībnieka darbam (`routeResultText`, tāpat kā RouteCheck `encodeFeedback`) un izsniedz servera kodu `result`. Ja `fb` vēl nav (vecs darbs) — paskaidrojums un poga izsniegt kodu RouteCheck.
- **Sakļautie saraksti** («Beigušās nodarbības», «Pabeigtās aktivitātes»): pilna platuma poga ar bultu.
- **E-pasts meklēšanā**: pārlūks saglabāto pieteikšanās e-pastu ielika laukā «Meklēt», kad mākoņa panelī bija (paslēpts) paroles lauks. Paroles laukiem `autocomplete=new-password`, meklēšanas laukiem `off`; ja pārlūks tomēr aizpilda — vērtība tiek atmesta, pirms filtrs reaģē (ierakstīts teksts saglabājas).
- **Testi**: v51210-flow (Master kods zem rindas, tas pats kopsavilkums kā QR), v51211-cloud (automātiskā aizpilde), v5128, v5129, remote-flow — sekmīgi.

## V5.12.14 — 2026-12-21 (nodarbību arhīvs, «Darbi», kods bez lēciena)
- **RouteCards «Uzdevumu sākšana»**: augšā aktīvās/sagatavotās nodarbības pa veidiem (virsrakstā to skaits); visas beigušās — vienā pogā «Beigušās nodarbības (arhīvs) · N» → «Klātienes nodarbības · n» / «Attālinātās nodarbības · n» → saraksts. Atvērtā (aktīvā) nodarbība izvērš abus līmeņus.
- **RouteCards pārskats «Šīs kartītes grupas»**: «Rezultāti · 0» → «Darbi · N» ar faktisko saņemto darbu skaitu (RouteCheck/Master kopija, `routeWorkCount`); dublētais «N darbi» tekstā noņemts.
- **Master «Kods»**: bloks tiek ielikts zem rindas bez tabulas pārzīmēšanas — lapa vairs neaizritina uz augšu un neslēpj dalībnieku. Darbiem, kas saņemti pirms V5.12.13, — skaidrs paskaidrojums un viena galvenā poga «Izsniegt kodu RouteCheck».
- **Testi**: v5129-flow (pielāgots arhīva struktūrai; zem-galvenes pielaide 4 px), v51210-flow, v5128-flow, remote-flow — sekmīgi.
- **Atvērts jautājums īpašniekam**: «Iespējots detalizēts kopsavilkums» kā izslēdzams slēdzis — serveris V9 neprot detalizēto kopsavilkumu paslēpt pēc atvēršanas; vajadzīgs lēmums par Apps Script izmaiņu.

## V5.12.15 — 2026-12-21 (rezultātu pieejamība dalībniekiem; Saņemtie darbi pogās)
Apps Script V9, vērtēšana, kopsavilkumu saturs un drošības nosacījumi nav mainīti (`tests/apps-script.cjs` sekmīgs).
- **Terminoloģija** (`routeAvailability`, apps/family/family.js): Īsais kopsavilkums — punkti, procenti, līmenis; Detalizētais kopsavilkums — pilns atbilžu izvērtējums pa posmiem un kritērijiem (kā veidojas vērtējums, kur zaudēti punkti, kas jāpilnveido), izsniedz visos režīmos — iestatījums nosaka tikai brīdi; Gala vērtējums — vadītāja apstiprinātais, atsevišķi no pieejamības.
- **Master aktivitātes iestatījumi**: bloks «Rezultātu pieejamība dalībniekiem». Klātienē — QR vai īsais kods, nodarbības laika beigas rezultātu neizsniedz. Kopīgā saite — tikai «Pēc grupas beigām» / «Pēc vadītāja atļaujas» (tūlītējā izsniegšana paslēpta). Individuālās saites — trīs režīmi, noklusējums «Pēc grupas beigām (ieteicams)».
- **RouteCards grupas bloks**: tas pats bloks virs ziņas dalībniekiem (attālināti) vai zem QR (klātienē): nosacījumi, faktiskie statusi (Gaida darba iesniegšanu / Gaida grupas beigas / Gaida vadītāja atļauju / Īsais un Detalizētais kopsavilkums pieejams / Gala vērtējums gaida apstiprināšanu), viena V9 darbība: «Izsniegt detalizēto kopsavilkumu tagad» (individuālās) vai «Atļaut detalizētā kopsavilkuma izsniegšanu» (kopīgā ar atļauju, «tikai pēc grupas beigām»). Pirms tās — apstiprinājums, ka V9 atvērtu kopsavilkumu atkal paslēpt neļauj. Rezultāts parādās tajā pašā blokā, ekrāna pozīcija saglabājas. Poga «Atvērt detalizēto kopsavilkumu» noņemta.
- **Master «Saņemtie darbi»**: katra aktivitāte — pilna platuma poga ar skaitu, darbi zem tās.
- **Fokuss**: pēc izcelšanas pārlīdzina, ja novirze > 6 px (agrāk 24).
- **Testi**: jauns `tests/v51215-avail.cjs` (trīs režīmi: nosaukumi, paskaidrojumi, pogas, statusi, apstiprinājums, atcelšana nesūta, pozīcija, telefona platums). Sekmīgi: apps-script, v5120-flow, v51210-flow, v5129-flow, v5128-flow, remote-flow, remote-submit, activity-flow.

## V5.13.0 — 2026-12-21 (Apps Script V10: kopsavilkums, kad visi iesnieguši; audita labojums)
Īpašnieka uzdevums «RouteMaster — Apps Script V10». Zars `feat/v5.13.0-server-v10`.
- **Serveris V10** (`server/apps-script/Code.gs`, `VERSION = 10`): režīms `all` — detalizēto (kopīgajā saitē arī īso) kopsavilkumu serveris izsniedz pats, kad unikālu derīgu iesniegumu skaits sasniedz vietu skaitu (`validSubmitters`, `autoRelease` work.submit laikā), citādi pēc saites termiņa; pierakstīts vienreiz, neatsaucams; `grade.status` vadītājam. V9 kods saglabāts `server/apps-script/Code-V9.gs` atgriešanās gadījumam. Pārējā V9 loģika nemainīta.
- **Klients**: pieņem servera versiju ≥ 9 (V9 un V10); Master «Rezultātu pieejamība dalībniekiem» — četri režīmi ar skaidriem nosaukumiem (jaunais pieejams kopīgajai un individuālajām saitēm; «Automātiski pēc darba iesniegšanas» tikai individuālajām); brīdinājums, ja izvietots V9. RouteCards grupas blokā: «Iesnieguši X no N · atlikuši M», statuss, izsniegšanas datums/laiks/pamatojums; paziņojums un izstrādātāja žurnāla ieraksts pēc automātiskās izsniegšanas; «vadītājam nav jāatrodas pie datora». Esošajām aktivitātēm režīms nemainās.
- **Audita nepilnība — detalizētais kopsavilkums pēc darba labošanas**: RouteWrite servera kopsavilkumu iekodēja bez darba labojuma numura (`rev`), tāpēc pēc atļautas labošanas rezultāta skats to noraidīja («attiecas uz citu darba versiju»). Tagad kopsavilkums piesaistīts pieņemtajam darbam (kvīts id) un tiek iekodēts ar šī darba `rev`; vecāka darba kopsavilkums jaunākam netiek rādīts. Serveris jau atdeva jaunākā darba vērtējumu (pārbaudīts testā).
- **Testi**: `tests/apps-script.cjs` (V10 bloks + visa V9 regresija), `tests/server-grading.cjs`, `tests/v5120-flow.cjs` (+ labošanas gadījums), `tests/v51215-avail.cjs` (+ režīms «kad visi»), v51210-flow, remote-flow, remote-submit — sekmīgi.
- **Publicēšanas secība**: RouteMaster V5.13.0 (der V9 un V10) → tad Apps Script V10 izvietošana ([APPS-SCRIPT.md](APPS-SCRIPT.md)). Līdz V10 izvietošanai jaunais režīms darbojas kā «pēc grupas beigām» ar brīdinājumu.
- **Nav pārbaudīts**: reāls Apps Script V10 izvietojums; pilna grupa reālos tālruņos; paziņojums par automātisko izsniegšanu parādās, kad atvērta RouteCards grupas lapa (Master fonā to neprasa).

## V5.13.1 — 2026-12-22 (noslēdzošie V5.13.0 audita labojumi)
Apps Script V10 nav mainīts.
1. **«Dalībniekam izsniegts»** Master rāda tikai, ja dalībniekam kopsavilkums tiešām ir: individuālajām saitēm — pēc iesniegšanas; kopīgajai — kad grupa beigusies vai serveris izsniedzis (RouteCards pieraksta `route-suite:v1:summary-open:<publikācija>`; der arī esošais `released:`). Līdz tam — «Dalībniekam vēl nav izsniegts».
2. **Automātiska parādīšanās**: RouteWrite pārbauda kopsavilkumu ik 15 s, kamēr tas vai detalizētais gaidāms, un atgriežoties lapā; nekas nav jāspiež (tests: detalizētais parādījās ~11 s pēc pēdējā iesnieguma).
3. **Paziņojumi pēc režīma**: RouteWrite teksti atbilst «pēc grupas beigām / kad visi iesnieguši / pēc vadītāja atļaujas»; noņemts «Spiediet «Pārbaudīt saņemšanu»» (režīms glabājas kopā ar attālināto režīmu: `af`, `am`).
4. **RouteCards iestatījumi**: tabula «Lauki» telefonā vairs neiziet ārpus kartītes (virsraksti aplaužas).
5. **Master rezultātu pogas** šaurākos logos: darbību kolonna paliek redzama tabulas labajā malā (sticky), 761–1366 px pogas vienā kolonnā, katra vienā rindā; tests 1280/1100/960/820/390 px.
6. **RouteWrite tabula**: fiksēti kolonnu platumi (`table-layout: fixed`) — rakstot kolonnas nelec.
7. **Pamācības 5. solis**: noņemts otrs (viena apļa) progresa indikators zem soļu joslas.
- **Testi**: jauns `tests/v5131-auto.cjs`; papildināts v51210-flow (pogas dažādos platumos), v5120-flow (jaunais teksts); `remote-submit.cjs` — datuma salīdzinājums pret ievadīto datumu (ap pusnakti testā bija UTC/vietējā datuma nobīde, produkts nav mainīts). Sekmīgi: v5131-auto, v5120, v51210, v51215, v5129, remote-flow, remote-submit, apps-script.

## V5.13.2 — 2026-12-22 (Master kopsavilkuma statuss no servera)
- `routeSummarySync` (apps/family/family.js), palaists visās Master lapās: kopīgās saites darbiem, kuru kopsavilkums vēl nav zināms kā atvērts, Master pats jautā serverim V10 `grade.status` (ar iesūtnes atslēgu šajā ierīcē; ne biežāk kā reizi minūtē katrai publikācijai, arī atgriežoties cilnē). Ja grupa beigusies, saites termiņš beidzies vai visi iesnieguši — pieraksta `summary-open` (un `released`, ja detalizētais izsniegts) un pārzīmē lapu; «Dalībniekam izsniegts» parādās bez RouteCards grupas lapas. Ar V9 serveri (nav `grade.status`) nekas nemainās. Apps Script nav mainīts.
- Tests: `tests/v5131-auto.cjs` (servera statuss Master bez RouteCards; status pieprasīts; līdz atbildei — «vēl nav izsniegts»). Sekmīgi: v5131-auto, v51210-flow.

## V5.13.3 — 2026-12-22 (audita noslēguma pārbaudes)
- **Publicētā vide**: Apps Script exec URL atbild `{"ok":true,"service":"route-shortcode","version":10}` — V10 izvietots. Master, RouteCards, RouteCheck, RouteWrite publicēti ar 5.13.2 (pirms šī labojuma).
- **Pilnā regresija GitHub** (`workflow_dispatch`, `suite=full`, īpašnieka pieprasījums noslēgt auditu): pirmajā palaišanā atklāta regresija — V5.12.11 mākoņa panelis aizstāja V5.9.7 «atcerētā ierīce pieslēdzas ar vienu klikšķi». Labots: mākoņa klikšķis atcerētā ierīcē uzreiz atjauno savienojumu (bez paroles), panelis rāda gaitu. `tests/v5129-flow.cjs` gaida, līdz grupas starts nonāk RouteMaster (lēnā vidē pārbaude notika pirms sinhronizācijas); pilnajam komplektam laika limits 15 min. Atkārtota pilnā regresija: **sekmīga** (baseline 162 pārbaudes, Apps Script V10, servera vērtēšana, module-flow ar visiem iekļautajiem scenārijiem, v5120, v5128, v5129, v51210, v51211, v51215, v5131).
- **Novecojušie testi sakārtoti** (2026-12-22, zars `claude/project-thread-rzinal`; lietotne nav mainīta). `tests/activity-plan.cjs`, `v5116-flow.cjs` un `v5117-flow.cjs` neizgāja testu, nevis lietotnes dēļ: pirmajā Playwright `isDisabled()` slēptai izvēlnes rindai atbild «nē», abi pārējie neizvēlējās lokālo darbvietu un imitēja V5 `grade.check`, kura vairs nav. Tagad tie strādā ar īsto `Code.gs` atmiņā (jauns palīgs `tests/remote-server.cjs`). Vecās pārbaudes paliek; klāt: kopīgajā saitē nav rezultāta pirms grupas beigām, viltots iesniegums nenonāk rezultātos, otrs minējums tiek noraidīts, vecā vērtēšana ir slēgta. Visi trīs sekmīgi V5.13.3 būvē; ar trim tīšām servera kļūdām v5116/v5117 neiziet, kā vajag. Pilnā regresija nav palaista, jo lietotnes kods nav mainīts.
- **Testi Firefox un WebKit** (2026-12-22, zars `claude/project-thread-rzinal`; lietotne nav mainīta). `tests/other-browsers/swap.cjs` palaiž esošos testus Firefox 155 un WebKit 26.6; `routemap-real.cjs` pārbauda RouteMap ar īsto dzinēju. Pārbaudīts PR 72 zars `1e6c04c` ar dzinēju 0.14.0: klātienes un attālinātais ceļš, RouteWrite ar karti un `module-flow` iziet abos. Atrasts un PR 72 izlabots: dubults kopsavilkums pēc attālinātas iesniegšanas, attēla karte WebKit privātajā logā, kalibrēšana telefonā, kļūdu cikls Firefox, ja flīze neielādējas. Īstā iPhone nekas nav pārbaudīts.
- **Nav automatizēts / paliek praktiski**: īsts tālrunis; reāls Google konts mākoņa panelī; pilna V10 grupa īstā serverī (izvietojums apstiprināts, darbība pārbaudīta ar to pašu Code.gs atmiņā).

## 2026-12-22 — karšu integrācija (zars `claude/project-thread-yow1nj`, nav publicēts)
Sākumpunkts `main` 407b8bc (V5.13.3). Versija nav mainīta; Apps Script un vērtēšana nav mainīti. Apraksts: [MAP-INTEGRATION.md](MAP-INTEGRATION.md).
- **Izslēgts pēc noklusējuma** (`ROUTE_MAP=1`): RouteCards pieņem maršrutu no RouteMap kā jaunu kartīti; RouteMap lapa un dzinējs testa būvē; digitālās kartes dati uzdevumā (`mp`) un to atvēršana RouteWrite.
- **Parastā būvē mainās** tikai: rezerves kopija un Drive pazīst kartes ierakstus, `mapLink`/`mapUse` tiek pārnesti uz grupas nodarbību, pārkārtojumu un pārbaudes kopiju, un «Notīrīt visus datus» dzēš arī karšu failu datubāzi. Bez kartēm datos nekas nemainās.
- **Kartes izvēle un panelis** (RouteWrite kartes zars) iekļauti; lokālai kartei RouteCards ir poga «Kartes fails dalībniekiem».
- **Testi**: jauni `map-integration`, `map-flow`, `map-to-grade` (fiziska, tiešsaistes un lokāla karte; ar dzinēja imitāciju un ar dzinēju 0.9.1), `wipe-all` papildināts ar karšu failiem. Sekmīgi atkārtoti: v5127-notices, v5124-security, apps-script, server-grading, activity-plan-unit, branding, notification-export, v5128, v5129, v51210, wipe-all, remote-flow. **Pilnā regresija sekmīga** revīzijā ba94ba1 ar dzinēju 0.13.1, bez kartēm un ar kartēm: `module-flow`, visi `v51*`, attālinātā un klātienes plūsma, visi karšu testi; GitHub pilnais komplekts (51137238204), arī RouteCheck pamatkopija. Pēc tam pievienots tikai RouteMap d056156 (kalibrēšana ar pieskārienu), karšu testi atkārtoti sekmīgi. Firefox 155 un WebKit 26.6: pilnais ceļš un RouteWrite karte iziet (karšu testu pavediena pārbaude).
- **Nav pārbaudīts**: īsts telefons, īsti karšu serveri, garāka uzdevuma QR skenēšana ar kameru. Attālinātā izpilde ar digitālo karti iziet ar servera kodu atmiņā (`map-remote`), ne ar īsto serveri.
- **Pirms publicēšanas**: sinhronizēt būvi ar sakni, pacelt versiju; īpašniekam jāizlemj par dzinēja koda publisku redzamību.
- **Noslēguma posms** (īpašnieka lūgums 22.12.2026, arī pilnā regresija): `engine.lock.json` fiksē dzinēju 0.16.0 (0.14.0 labo bezgalīgu kļūdu ciklu Firefox, ja flīze neielādējas; 0.15.0 — kartes aizslīdēšanu, ja laukums mainās kustības laikā; 0.16.0 pievieno MGRS režģim 100 km kvadrātu burtus ekrānā un drukā); testa būve ar citu failu to pasaka ar `ROUTE_MAP_ENGINE_UNPINNED=1`. Dalībnieka kartes attēls IndexedDB glabājas kā baiti, jo WebKit privātais logs Blob noraida; vecie ieraksti paliek lasāmi. Pārņemta RouteMap pagrieztā druka un MGRS režģis pēc izvēles. PR 74 testu labojumi iekļauti.
- **Google Drive sinhronizācija** (`apps/master/sync.js`, mainās arī parastā būvē): programma pati ieraksta paziņojumus un to, cik darbu ierīce redzējusi, tāpēc divas ierīces reizēm lika izvēlēties versiju, lai gan neviens neko nebija mainījis. Tagad paziņojumus apvieno, ja kopš pēdējās sinhronizācijas īstos darba datus mainījusi augstākais viena ierīce; dzēstie paziņojumi paliek dzēsti. Ja darbu mainījušas abas vai atšķiras viens izskatīšanas ieraksts, izvēle paliek vadītājam kā līdz šim. Tests: `tests/drive-sync.cjs` (ar iepriekšējo kodu neiziet).
- **Kopsavilkums dalībniekam** (`apps/family/family.js`, mainās arī parastā būvē): Firefox un WebKit pārlūkā pēc attālinātas iesniegšanas bloks parādījās divreiz, un darbu varēja nosūtīt vairākkārt, jo lapas izmaiņas pienāca, kamēr vēl rēķināja darba ID. Kļūda ir arī publicētajā V5.13.3. Tests: `tests/v5116-flow.cjs` (ar iepriekšējo kodu neiziet).
- **«Pārbaudīt vēlreiz»** (`apps/master/intake.js`, mainās arī parastā būvē): ja to nospieda, kamēr fona saņemšana gaidīja serveri, darbs tika saglabāts, bet vadītājs redzēja «Serverī šī ieraksta vairs nav». Ieraksts bija atbrīvots, pirms pārbaude sagaidīja savu kārtu, tāpēc to paņēma fona kārta. Tagad to atbrīvo tikai pēc fona kārtas beigām. Kļūda ir arī publicētajā V5.13.3. Tests: `tests/v5120-flow.cjs`.
- **Skriptu secība būvē ar kartēm**: kartes skripti RouteWrite lapā bija aiz `app.js`, tāpēc lēnā savienojumā lapa varēja parādīties, pirms `family.js` to pielāgo (rezultātā trūka «Izpildīts attālināti»). Tagad tie ir pirms `app.js`. Tests: `tests/v5120-flow.cjs` ar aizkavētu kartes skriptu (ar iepriekšējo secību neiziet). Parastā būve nav mainīta.
- **Pārlūks testiem**: agrākais `remote-submit` 132. rindas apstājums bija saīsinātā Chromium (`headless_shell`) īpatnība: tas nemaina pilnekrāna loga izmēru un paziņojumus uzreiz liedz. Ar pilno Chromium (`ROUTE_TEST_CHROMIUM=/opt/pw-browsers/chromium`) `module-flow` iziet bez testa izmaiņām. `tests/browser-args.cjs` visiem pārlūka testiem papildus liedz atrast Apps Script adresi.

## 2026-12-22 — RouteWrite interaktīvā karte (zars `claude/project-thread-anlxb2`, nav publicēts)
Apraksts: [ROUTEWRITE-MAP.md](ROUTEWRITE-MAP.md). Izslēgts pēc noklusējuma (`ROUTE_MAP=1`); `baseline/` un vērtēšana nav mainīti.
- **RouteWrite**: kartes panelis pa kreisi no kartītes, maināms platums, paplašināšana; telefonā pārslēgšana ar abu pušu stāvokļa saglabāšanu; kompass, koordinātu noteicējs, lineāls, transportieris bez gataviem mērījumiem.
- **RouteCards**: «Karte dalībniekam» — fiziska vai digitāla, atļautie instrumenti, kartes vadība, redzamie elementi. Pēc publicēšanas nemaināms.
- **Testi**: `write-map-none`, `write-map-panel`, `write-map-choice` sekmīgi ar dzinēju 0.5.0. Pilnā regresija nav palaista (V5.11.5).
- **Nav pārbaudīts**: īsts telefons, īsti karšu serveri, darbs bez interneta.
- **Saderība** (pēc īpašnieka lūguma): RouteCards brīdina, ja kartītes mērogs, režģa solis vai kalibrēšana nesader ar digitālās kartes instrumentiem; tests pārbauda, ka koordinātu noteicējs saglabā kartes mērogu vairākos tālinājumos. Dzinējs 0.6.1.
- **Lineāls kartītes mērogā**: 1 cm uz lineāla ir tikpat, cik uz drukātas kartes šajā mērogā; pielaide milimetros atbilst. Kompasa malai paliek 1 : 25 000, par to RouteCards brīdina. Dzinējs 0.9.0.
- **Kompass telefonā**: poga izmēra atjaunošanai un izvēle, ko griež divi pirksti. Slēpjot punktus, izslēdzas arī maršruta līnija. OpenStreetMap licences saite pēc iesniegšanas. Dzinējs 0.13.0.

## 2026-12-23 — izkārtojums visās pārlūka tālummaiņās (zars `claude/project-thread-og5ktd`, nav publicēts)
Praktiskās aprobācijas 11. punkts (un 10. punkta tālummaiņas daļa). Sākumpunkts PR 72 zars e6d3009. Versija, dati un `baseline/` nav mainīti. Kļūdas ir arī publicētajā V5.13.3.
- **Kopīgais cēlonis**: pārlūka tālummaiņa padara logu šaurāku un zemāku CSS pikseļos (1366×650 ekrāns pie 200 % ir 683×325). Izkārtojuma robežas bija pārbaudītas telefonam un pilnam datora platumam, bet ne platumam starp tiem.
- **RouteCheck «Rezultāti»**: divas pogas virs darba kļuva 220 px augstas (platuma pamats kolonnā kļuva par augstumu); saraksts un darbs spiedās blakus, lai gan vietas nebija, un koordinātas lūza pa cipariem. Tagad šaurā logā saraksts ir virs darba.
- **Master**: «Uzdevumi» nosaukums lūza pa zilbēm, jo četras pogas atņēma platumu; «Rezultāti» poga «Atvērt» 1367–1520 px logā zaudēja rāmi un uzdevuma nosaukums bija pa vārdam rindā; «Nodarbības gaita» pogas izgāja no kartītes; «Incidenti» virsrakstā bija redzams HTML; dzēšanas pogas teksts tumšajā režīmā bija grūti salasāms.
- **RouteCards** grupas lapa 360 px ekrānā bija platāka par telefonu. **RouteWrite** kontrolpunktu apļi telefonā bija saplacināti ovālos.
- **Zemi logi** (telefons guļus, 175–200 %): galvene, uzdevuma izvēle un cilnes kopā aizņēma vairāk nekā pusi ekrāna; tagad uzdevuma izvēle un cilnes ir vienā rindā.
- **Pogu rindas**, kas neietilpst, platākā logā veido vienādas kolonnas, nevis četras joslas visā platumā; tās pārrēķina arī pēc sānu izvēlnes sakļaušanas.
- **Tests**: jauns `tests/layout-zoom.cjs` — 31 skats × 33 loga izmēri (67–200 % uz 1366, 1536 un 1920 px ekrāna; 360, 375, 390 un 430 px telefons un planšetes abās orientācijās). Ar e6d3009 būvi neiziet, ar labojumu iziet. Sekmīgi arī `visual-quality` un `mobile-suite`. Pilnā regresija šajā zarā nav palaista (V5.11.5).
- **Nav šajā zarā**: RouteCards kartītes tabula («nevērtē»), RouteMap Studio un RouteWrite kartes panelis — tos labo savos zaros; pēc apvienošanas pārbaudi atkārto. Īsts telefons nav pārbaudīts.

## 2026-12-23 · Praktiskās pārbaudes labojumi: aktivitātes veids, saņemšana, karte pie kartītes (nav publicēts)

**Cēloņi (vadītāja pārbaude ar Windows komplektu, 12., 13., 14., 16. punkts).** Programmas kļūdas, nevis komplekta ierobežojumi.
- RouteCards logs «Pievienot grupu» vienmēr veidoja klātienes grupu ārpus RouteMaster un to neteica, tāpēc attālinātam darbam bija QR.
- Aktivitātes grupa, kas atvērta no RouteCards izvēlnes (bez `activity`/`group` adresē), pazaudēja aktivitāti: izpildes veidu lasīja no adreses, nevis no nodarbības.
- RouteMaster nepazina ārpus aktivitātes izsniegta uzdevuma darbu un rādīja tikai «nav vadītāja datu»; vienreizējais īsais kods pirmajā mēģinājumā bija iztērēts.

**Paveikts**
- `toolActivityContext()` / `toolActivity()`: izpildes veidu, iesūtni un nosacījumus nosaka nodarbības pašas aktivitāte, tad adrese. Iesūtni RouteCards sagatavo fonā arī tad, ja kāda sagatavota nodarbība pieder attālinātai aktivitātei (viens pieprasījums vienlaikus).
- Aktivitātē izveidota jauna kartīte «Uzdevumu sākšanā» uzreiz ir savas grupas rinda ar laiku, veidu un «Sākt».
- «Dot kartīti aktivitātes grupai»: esoša grupa vai jauna aktivitāte; kartīte uz RouteMaster aiziet līdzi (`?card=<id>`). Ātrā grupa paliek un ir nosaukta par klātienes grupu bez aktivitātes.
- Saņemšana: nesasaistīta uzdevuma darbs tiek atpazīts, izskaidrots un pēc «Sasaistīt un saņemt» saņemts bez jauna koda (`route-suite:v1:intake-waiting` cilnes glabātuvē, saturs šifrēts).
- 7. punkts: `routeSuite.mapLinks()` — atvērt, drukāt dalībnieka un vadītāja karti, rediģēt (jauna versija), atvērt projektu; RouteCards kartītē, iestatījumos un «Uzdevumu sākšanā», RouteMaster pie uzdevuma. Izsniegtā versija nemainās.
- Kartes bloks un kartes izvēle kartītē ir redzami uzreiz pēc nodošanas no RouteMap, nevis tikai pēc nākamās pārzīmēšanas (`map-choice.js`; pārbauda `map-to-grade`).
- Pēdējie atradumi: Safari dzinējā (WebKit) nevarēja izlabot vienu koordinātes ciparu, jo pilns lauks ciparu nepieņēma (`answer-edit.mjs`); «Iesniegumi» pilnu saiti vairs nerāda ar lielajiem burtiem; atstarpe zem «Visas aktivitātes».
- Dzinējs 0.17.2 (punktu likšanas režīmā dubultskāriens karti netuvina), kopš 0.17.1: otrā koordinātu metode «Nulle kvadrāta stūrī vai pie malas» ar diviem paņēmieniem tekstā un attēlos; punktu nosaukumi PDF nepārklājas.

**Testi**: `tests/activity-modes.cjs` (jauns): klātiene un attālināti (kopīgā, individuālā saite) × fiziska un interaktīva karte, vadītāja ceļš ar pogām, īsais kods un pilnā saite, grupa bez aktivitātes. `v5129-flow` un `v51210-flow` jauno kartīti sāk no grupas rindas, jo «Publicēt bez grupas» aktivitātes grupai vairs nerāda.

**Pilnā regresija** uz gala versijas ced2e67 (dzinējs 0.17.2): Chromium visi 54 testi bez kartēm un ar kartēm; GitHub pilnais komplekts [51339294126](https://github.com/cadet-tools/RouteMaster/actions/runs/51339294126) sekmīgs; Firefox un WebKit šodien mainītās daļas bez lietotnes kļūdām (daļa pārbaužu uz 1f8f215). Pēc tam mainīta tikai divu testu gaidīšana. Izmēģinājuma ZIP ir no ced2e67.

**Nav pārbaudīts**: īstais Apps Script serveris, īsts tālrunis.

## 2026-12-23 — Pielāgojamas RouteCards kartītes (izmēģinājuma 4., 5. un 10. punkts; nav publicēts)
Zars `claude/project-thread-7stusl`, no PR 72. Apraksts, cēloņi un robežas: [CARD-COLUMNS.md](CARD-COLUMNS.md). `baseline/` nav mainīts.
- **«dots»**: pieder rindai, nevis visai kolonnai; bez vērtībām to nevar izvēlēties; kolonna nepazūd arī jau izdotos uzdevumos. Statusi vienā izvēlnē.
- **Kartītes redaktors**: kolonnu nosaukumi, pievienošana, noņemšana, secība, veids, pielaide; savas veidnes; publicētam uzdevumam jauna versija.
- **Posmu tabula**: kolonna nav šaurāka par statusu, pogas vairs nepārklāj laukus; šaurākā logā tabula ritinās savā rāmī.
- **Serveris**: sagatavots V11, nav izvietots; V10 kods saglabāts `Code-V10.gs`.
- **Testi**: jauni `card-columns`, `card-columns-look`, `card-columns-remote`; sekmīgi arī RouteCheck bāzes 162, module-flow un pārējās plūsmas, ar kartēm (dzinējs 0.16.0) un bez tām. `write-map-panel` vienreiz neizdevās paralēlā slodzē (kartes slīdēšanas laiks), atsevišķi sekmīgs.
- **Nav pārbaudīts**: īsts telefons, īsts Apps Script V11, Firefox un Safari.

## 2026-12-23 — Izkārtojuma audits apvienotajā versijā (izmēģinājuma 10. un 11. punkts; nav publicēts)
Zars `claude/project-thread-og5ktd`, virs apvienotā `claude/project-thread-yow1nj` ar dzinēju 0.17.0. `baseline/` nav mainīts.
- **RouteMap, kartes versijas skats**: šaurā vai zemā logā (150–200 %, telefons guļus) nosaukums pārklājās ar cilnēm. Tagad nosaukums saīsinās, versijas žetons paliek tajā pašā rindā, cilnes ritinās.
- **RouteWrite tabula blakus kartei**: koordinātes laukā nebija redzams pēdējais cipars, jo visas kolonnas bija vienādi platas. Koordinātu kolonnas platumu tagad nosaka ciparu skaits.
- **RouteCards «Dot kartīti aktivitātes grupai»**: poga stāvēja 6 px zemāk par izvēlni.
- **Tests**: `layout-zoom` ar kartēm pārbauda 35 skatus (bez kartēm 33) × 33 loga izmērus, arī kartes saites, kartītes došanu grupai un versijas lapas. `write-map-panel` pārbauda, ka blakus kartei redzama visa koordināte.
- **Nav pārbaudīts**: īsts telefons, šīs izmaiņas Firefox un Safari, pilnā regresija pēc šī commit.

## 2026-12-23 — RouteWrite karte pēc 32 punktu aprobācijas (16., 26., 27., 28. punkts; nav publicēts)
Zars `claude/project-thread-anlxb2`. `baseline/` nav mainīts. Apraksts: [ROUTEWRITE-MAP.md](ROUTEWRITE-MAP.md).
- **16**: uzdevuma kartes mērogs pastāvīgi augšējā joslā; ekrāna mērogs atsevišķi un sīkāk.
- **26**: lielāks, pulsējošs robežas rokturis ar 30 px (skārienekrānā 40 px) satveršanas laukumu.
- **27**: kājene centrēta pēc kartītes paneļa platuma. Cēlonis: centrēšana bija piesaistīta loga, nevis paneļa platumam.
- **28**: visas 12 izvēles jau darbojās. Atrasta un novērsta viena nepilnība: «Visa karte» mainīja tuvinājumu arī bez tālummaiņas atļaujas.
- **21**: metodes izvēle ir mazs logs; otrajai metodei trīs skati mainās pa vienam (dzinēja slīdnis).
- **17, 19**: kompass atveras mazāks un ar nejauši pagrieztu skalu; atkārtota atvēršana to neorientē.
- **3, 24, 25**: dara dzinējs; RouteWrite pārbaudīts, ka, mainot kartes veidu, karte nepazūd un robeža ir katram slānim sava.
- **Vajag** dzinēju pēc 0.18.0 (V2 PR 40). Ar 0.17.2 metodes logs rāda skatus zem cita un kompass atveras kā iepriekš.
- **Testi**: `write-map-panel` (jaunas daļas `frame`, `orient`, `permissions`) ar 0.18.0 un PR 40, `write-map-choice`, `write-map-none` ar 0.17.2, Chromium, zīmētas kartes flīzes.
- **Nav pārbaudīts**: īsts telefons, īstās LVM kartes, Firefox un Safari pēc šīm izmaiņām.

## 2026-12-23 — RouteCards sagatavošanas soļi un izpildes veids (32 punktu 5., 6., 7. un 8. punkts; nav publicēts)
Zars `claude/project-thread-7stusl`, no c2d52b1. Apraksts: [CARD-PREPARE.md](CARD-PREPARE.md). `baseline/` nav mainīts, serveris nav mainīts.
- **Soļu josla** kartītei, vērtēšanai un uzdevumu sākšanai; vērtēšanu apstiprina pirms pirmās publicēšanas, atkārtoti tikai pēc tās maiņas.
- **Pogas** kartītes un vērtēšanas lapas augšā un apakšā; atbilžu poga abās vietās rāda vienu stāvokli.
- **Izpildes veids** jāizvēlas ar vārdiem pirms grupas; kartes veids ir atsevišķi. Pirms «Sākt» rindā redzams abi un RouteMaster aktivitāte.
- **Cēlonis nemanāmai klātienes nodarbībai**: «Uz uzdevumu sākšanu» publicēja uzreiz, un ātrā grupa bija redzamākā forma lapā. Tagad poga tikai atver lapu, ātrā grupa ir aizvērtā blokā.
- **Testi** (automātiski, imitēts serveris ar īsto Code.gs): jauns `card-prepare`; `activity-modes` sešas kombinācijas; module-flow, map-flow, map-to-grade, map-remote, v5116–v5131, card-columns (3), write-map-choice, layout-zoom, activity-plan.
- **Nav pārbaudīts**: īsts telefons, īsts serveris, Firefox un Safari šīm izmaiņām.
- **Nākamais**: RouteMaster nolasa `mode` (integrācijas zars), apvienošana, tiešsaistes pārbaude.
