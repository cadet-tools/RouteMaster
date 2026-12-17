# Izmaiņu vēsture

## 6.26.5 — Pārkārtojumi grupas ietvarā
- Jaunie un agrāk izveidotie pārkārtojumi atverami zem sākotnējās grupas. Pārkārtojums saglabā savu QR un rezultātus.
- Esošos pārkārtojumus piesaista pēc saglabātā sākotnējā uzdevuma identifikatora.

## 6.26.4 — Darbu līdzību pārbaude rezultātos
- Pārkārtojumu un analīzes darbības attēlotas kā pogas. Tabulas augšā oranžā kategorija „Neprecīzi” atdalīta no pārējām kļūdām.
- Atverot norādi, var apskatīt abos darbos ievadītās sakritušās nepareizās atbildes, kopīgās neparastās pārejas un pogu nospiešanas laikus. Pārējām norādēm redzami attiecīgie viena darba žurnāla ieraksti.

## 6.26.3 — Pārkārtojumu salīdzinājums un precīzāka atgriezeniskā saite
- Rezultātos pie izglītojamā redzams iesniegtais pārkārtojums. Virs tabulas var pārslēgt mēģinājumus un salīdzināt mainītās atbildes.
- Abos kopsavilkumos precizēti kompasa lietošanas skaidrojumi un pievienoti koordinātu ciparu grupēšanas gadījumi.
- Lauka fokusa zudumu vairs neuzskata par tastatūras pogas nospiešanu. Datorā un telefonā loga fokusa zudums vai lapas paslēpšana iedarbina vadītāja noteikto iziešanas limitu. RouteWrite logo aizver tastatūru bez pārlādes.

## 6.26.2 — Atsevišķa pieteikšanās lapa
- RouteCheck pieteikšanās un darba vides izvēle atveras atsevišķā lapā pirms vadītāja paneļa.

## 6.26.1 — Darba vides izvēle un Drive statuss
- Atsevišķā sadaļā „Darba vide” redzams konts, Drive sinhronizācija un paroles ievade. Pie profila redzama aktīvā vide.
- Izejot no darba vides, atveras izvēle. Jaunā pārlūka sesijā to piemēro automātiski tikai ar atzīmi „Atcerēties manu izvēli”. Pēdējo Google darba vidi var atvērt no šajā pārlūkā saglabātās kopijas.
- Kartītes punktā redzams, vai jaunākā versija ir saglabāta Google Drive. Google vidē vietējo rezerves kopiju var lejupielādēt pēc vajadzības.

## 6.26.0 — Atsevišķas Google kontu darba vides
- Atverot vadītāja paneli, var pieslēgties ar Google vai turpināt vietējā darba vidē. Katram kontam ir sava pārlūkā saglabāta kopija darbam bezsaistē.
- Līdzšinējie ierīces dati paliek vietējā darba vidē. Tos var pārkopēt uz izvēlēto kontu ar apstiprinātu importu. Esošā Drive kopija atveras ar līdzšinējo sinhronizācijas paroli.

## 6.25.5 — Automātiska Drive pārbaude pēc pārlādes
- Redzamā nodarbību vadītāja darba vidē Drive pārbaude sākas uzreiz pēc ielādes. Pārlādējot lapu tajā pašā cilnē, var izmantot vēl derīgo Google atļauju.
- Atkārtoti autorizējot jau pieslēgtu ierīci, pirms sinhronizācijas pārbauda, ka Google konts sakrīt.

## 6.25.4 — Biežāka Google Drive pārbaude
- Kamēr rīka skats ir redzams, Google Drive pārbauda ik pēc 15 sekundēm.

## 6.25.3 — Sinhronizācija no galvenes
- Pieskaroties mākoņa pogai, Google Drive sinhronizāciju var sākt pašreizējā skatā. Ja jāievada sinhronizācijas parole, poga atver tās iestatījumus.

## 6.25.2 — Google Drive statuss interneta joslā
- Esošā josla zem nodarbību vadītāja galvenes ar krāsu rāda arī Google Drive sinhronizācijas stāvokli.

## 6.25.0 — Profils no Google konta
- Pēc pieslēgšanās sinhronizācijai Google konta vārds aizpilda tukšu profilu; ja vārds atšķiras, iestatījumos ir poga „Izmantot vārdu no Google”. Iestatījumos redzams pieslēgtais Google konts.
- Google profila bilde tiek rādīta avatarā (galvenē un iestatījumos) tikai šajā ierīcē — darba vidē un mākoņa kopijā tā netiek saglabāta; ja bildi neizdodas ielādēt, paliek iniciāļi. Pieņem tikai `*.googleusercontent.com` adreses.
- Profila vārds un iestatījumi sinhronizējas starp ierīcēm — uzvar jaunākā maiņa (`profile.mt`).
- Atļaujām pievienots `userinfo.profile` (nesensitīva). Privātuma politika (LV/EN) un docs/GOOGLE_SYNC.md papildinātas.

## 6.24.2 — Google sinhronizācija ieslēgta
- `js/core/cloud-config.js`: ierakstīts Google OAuth klienta ID no CADET konta projekta „RouteMaster” — sadaļā „Dati un kopija” kļūst pieejama sinhronizācija starp ierīcēm.
- docs/GOOGLE_SYNC.md: projekts un piekrišanas ekrāns nosaukti „RouteMaster” (kopīgs visai Route saimei), pierakstīts pašreizējais iestatījums.

## 6.24.1 — Saziņas e-pasts
- Privātuma politikā (LV/EN) un sadaļā „Par rīku” norādīts CADET.LV saziņas e-pasts cadet.latvia@gmail.com; privātuma politikā precizēts, ka CADET.LV izglītojamo datus neglabā un neredz.
- docs/GOOGLE_SYNC.md: Google Cloud projektu veido un pārvalda ar CADET kontu, ar rezerves īpašnieku un divpakāpju verifikāciju.

## 6.24.0 — Sinhronizācija starp ierīcēm (Google konts)
- **Dati un kopija → Sinhronizācija starp ierīcēm**: nodarbību vadītājs pieslēdzas ar savu Google kontu un izveido sinhronizācijas paroli. RouteCheck automātiski uztur vienādus datus visās viņa ierīcēs (dators, telefons) — bez QR pārsūtīšanas.
- Kopija glabājas paša lietotāja Google Drive slēptajā lietotnes mapē (`drive.appdata` — piekļuve tikai šai mapei), šifrēta pārlūkā (PBKDF2-SHA256 310 000 → AES-GCM 256). Ne Google, ne rīka autors saturu izlasīt nevar; serveris nav vajadzīgs.
- Izmaiņas tiek nosūtītas ~4 s pēc pēdējās izmaiņas, jaunākais tiek ielādēts, atverot rīku, atgriežoties tajā un ik pēc 2 min. Kartītes un grupas — jaunākā izmaiņa uzvar; darbi, incidenti un atļaujas — apvienoti no visām ierīcēm; dzēstās kartītes netiek atjaunotas.
- Galvenē mākoņa ikona ar stāvokli (sinhronizēts, sinhronizē, bezsaistē, jāpieslēdzas no jauna). „Atvienot šo ierīci” un „Dzēst visus datus” sinhronizāciju atvieno, dati mākonī paliek. Aizmirsta parole — „Sākt no jauna ar jaunu paroli”.
- Iestatīšana: rīka īpašnieks ieraksta Google OAuth klienta ID failā `js/core/cloud-config.js` (sk. docs/GOOGLE_SYNC.md). Kamēr tā nav, poga paskaidro, ka pieslēgšanās nav iestatīta, un nekas netiek sūtīts.
- Privātuma politikā un sadaļā „Par rīku” aprakstīta sinhronizācija.

## 6.23.1 — iPhone apakšējā josla
- Nodarbību vadītāja telefona apakšējā josla (kartīte + izvēlne) vairs nepaliek „pacelta” ekrāna vidū pēc klaviatūras vai izvēles riteņa aizvēršanas (iOS kļūda): rakstot josla tiek paslēpta, pēc aizvēršanas pārlūks to novieto no jauna.
- Telefonā iestatījumu lapa („Vērtēšana un laiks”) bija platāka par ekrānu (~426 px 390 px ekrānā), tāpēc lapa „attālinājās” un fiksētā josla varēja pārbīdīties. Tagad visas vadītāja lapas ir ekrāna platumā.

## 6.23.0 — Žurnāla analīze
- Rezultātos sadaļa **Kam pievērst uzmanību** (aizstāj „Līdzības”): darbi, kuros žurnāla analīze atrada ko pārbaudīt, ar īsām atzīmēm (piem., „Līdzība ar …”, „Neviena labojuma”, „Ļoti ātri”, „Garas pauzes”, „Neparasta aizpildīšanas secība”). Sarakstā pie darba atzīme „uzmanību N”.
- Darba skatā **Žurnāla analīze**: saprotami secinājumi ar skaidrojumu — „Uzmanību” (līdzība ar citu darbu, pārrakstīšanas paraugs, neviena labojuma visā darbā, vairāk nekā 2× ātrāk nekā grupa, garas pauzes — kopā ar iziešanām kā brīdinājums, neparasta secība) un „Info” (gala kartīte atvērta agri, visvairāk labotie lauki, kalkulatora lietošana, daudz pārslēgšanās, darba gaita). Zem tās izvēršams pilnais darbību žurnāls. Darbam bez žurnāla tas ir pateikts.
- Žurnālā saprotami nosaukumi arī pogām „Nodarbību vadītāja izvēle”, „Tēma”, „Valoda”.

## 6.22.1 — Kājene telefonā
- Telefonā kājenē CADET.LV logo ir pirmais un centrā, zem tā „© cadet.lv”, tad versija, datu piezīme un privātuma politika. Datorā kājene nemainās.

## 6.22.0 — Īsais kods (sagatave)
- Blakus QR kodiem (uzdevums, iesniegums, incidents, labošanas pieprasījums, atbloķēšanas un labošanas atļauja) poga **Rādīt īso kodu**. Izglītojamā sākumlapas saites laukā un „Saņemt darbus” → „Ielīmēt saiti vai kodu” var ievadīt arī 5 simbolu kodu.
- Īsā koda serveris vēl nav pieslēgts: poga un lauki darbojas, bet kods netiek izveidots, nekas netiek nosūtīts un saņemts — rīks to skaidri pasaka un piedāvā QR vai saiti.
- Kodā sagatavota pieslēgšanas vieta (`js/core/shortcode.js`, `SHORT_CODE.provider` ar `put`/`get`): kad serveris (piem., Google Apps Script) būs pieslēgts, poga rādīs kodu un lauki to atvērs bez citām izmaiņām.

## 6.21.0 — Dalītais iesnieguma QR
- Ja izglītojamā kods (iesniegums, incidents vai labošanas pieprasījums) ir garāks par 600 zīmēm, to rāda pa daļām (~400 zīmes katra), kas mainās pašas ik pēc 0,8 s; zem QR „Daļa 2 no 3”. Katra daļa ir daudz retāks QR (piem., 3 × versija 11 viena versija 20+ vietā), ko telefona kamera uztver vieglāk. Īsi kodi paliek viens QR kā līdz šim.
- Nodarbību vadītāja skeneris savāc daļas jebkurā secībā, rāda „Iesniegums: 2 no 3 daļām”, saliek kopā un pieņem darbu kā parasti. Kontrolsumma neļauj sajaukt dažādu izglītojamo daļas; bojātas daļas tiek noraidītas, pēc pieņemšanas atkārtotas daļas izlaistas.
- Saites kopēšana un sūtīšana darbojas ar pilno kodu kā līdz šim.

## 6.20.0 — Darbību žurnāls un līdzību pārbaude
- Izglītojamā telefonā **darbību žurnāls**: kad un kādā secībā aizpildīts katrs lauks, cik reižu labots un dzēsts, kuras rīka pogas spiestas (kalkulators, lauka atvēršana, gala kartīte u. c.; pārvietošanās pogas nepieraksta). Ievadītās vērtības žurnālā netiek pierakstītas. Žurnāls ir saspiests (≈ 4 zīmes uz lauku), lai iesnieguma QR paliek skenējams.
- Nodarbību vadītāja rezultātos jauna sadaļa **Līdzības**: rīks salīdzina grupas darbus pa pāriem — vienādas nepareizās atbildes (no 2), līdzīga neparasta lauku aizpildīšanas secība, līdzīga rīka pogu secība (rāda tikai kopā ar citu sakritību) — un katrā darbā meklē pārrakstīšanas paraugu (pēc vismaz minūtes pauzes 6+ lauki pēc kārtas ātri un bez dzēšanas). Darbu sarakstā atzīme „līdzība”; darba skatā tā darba līdzības un izvēršams **Darbību žurnāls** ar laika secību.
- Privātuma politikā aprakstīts darbību žurnāls.

## 6.19.1 — Kļūdu skaidrojumos norādīti posmi
- Rezultāti sadalīti četrās kategorijās ar savu krāsu: **precīzi** (zaļš), **pielaidē** (dzeltens), **neprecīzi** (oranžs) un **kļūda** (sarkans). „Neprecīzi” — saprasts pareizi, bet nomērīts ārpus pielaides; vērtējumā tas joprojām ir kļūda (punktu loģika nemainās). Izglītojamā kopsavilkumā atsevišķa „neprecīzi” plāksnīte, josla un atzīme posmos, nodarbību vadītāja rezultātu tabulā oranža šūna.
- Koordinātu analīzē runā ciparos (kvadrāts, punkts kvadrātā), nevis metros.
- Sadaļā **Kas notika un kā labot** katram iemeslam norādīti konkrētie posmi (kontrolpunkti), kuros tas konstatēts, piem., „Posmi: S → KP1, KP3 → KP4”. Viens un tas pats iemesls vienā lauka veidā tiek skaidrots vienreiz.
- Skaidrojums ar iespējamiem iemesliem ir katrai leņķa un attāluma novirzei (līdz 10°/10 %, 10–30°/10–25 %, 30–90°/25–50 %, vairāk par 90°/50 %) un X, Y vai abu koordinātu daļu kļūdai. Piemēram, pie novirzes vairāk par 90° — ziemeļu bulta pagriezta, mērīts no mērķa uz sākumu, nolasīta otra skala, cita posma leņķis — un kā pārbaudīt ar aci.
- Jauni atpazīstami gadījumi: nolasīta otra transportiera skala (ievadītais un pareizais leņķis kopā ap 180°); kilometru kvadrāta numura cipari ierakstīti otrādi (piem., 25 → 52), arī ja punkts kvadrātā mazliet nobīdīts; divi blakus cipari ierakstīti otrādi (pārrakstīšanās); punkta cipari kvadrātā vienā asī ierakstīti otrādi (piem., 37 → 73), kvadrāts pareizs. Katru asi (X, Y) vērtē atsevišķi — iemeslu atpazīst arī tad, ja otrā ass ir pielaidē vai mazliet neprecīza.
- Nodarbību vadītājam rezultātu salīdzinājumā jauns bloks **Ko rīks konstatēja**: koordinātēm pa X un Y — vai kvadrāts pareizs, ierakstīts otrādi vai cits, un punkts kvadrātā (ciparos); leņķim — par cik grādiem un uz kuru pusi pagriezts; attālumam — starpība metros un cik reizes. Izglītojamais to neredz, jo tur ir pareizā atbilde.
- Nodarbību vadītāja salīdzinājumā iemesls rakstīts trešajā personā — par izglītojamo („Izglītojamais, visticamāk, mērījis no mērķa uz sākuma punktu…”), nevis uzrunā „tu”. Izglītojamajam rādītais teksts pieejams zem „Ko redz izglītojamais”.

## 6.19.0 — Kļūdu iemesli un izglītojamā kopsavilkuma priekšskatījums
- Izglītojamā kopsavilkumā jauna sadaļa **Kas notika un kā labot**: rīks nosauc iespējamo iemeslu un nošķir neprecizitāti no kļūdas, ar skaidrojumu un piemēru ar izdomātiem skaitļiem. Atpazīst sajauktus X un Y, sajauktus kvadrāta vai punkta ciparus, citu kilometru kvadrātu, neprecīzi nomērītu punktu, ierakstītu otra punkta koordināti, leņķi ~180° (mērīts no mērķa uz sākumu vai ziemeļu bulta uz kartes apakšu), ~90° (bulta uz sāniem), mērītu pretēji pulksteņa rādītājam, neprecīzu leņķi, attālumu ×10 (cm/mm), kilometros, ar citu mērogu vai neprecīzu.
- Rezultātu tabulā, pieskaroties laukam, zem salīdzinājuma redzams tas pats iemesls, ko izglītojamais redz par šo lauku.
- Darba skatā poga **Skatīt izglītojamā kopsavilkumu**: tieši tas, ko izglītojamais saņems, ar vārdu, grupu, skolu un nodarbību vadītāju, pārslēdzams uz iepriekšējo un nākamo darbu; lapas beigās **Nodot izglītojamajam** atver rezultāta QR.

## 6.18.3 — Pārskatā bez grupu saraksta
- Kartītes ar grupām pārskatā grupu saraksts vairs netiek atkārtots — tas ir lapā „Uzdevuma QR” (poga galvenē). Pārskatā paliek skaitļi, „Nodarbības gaita” un „Pēdējie darbi”; galvenē redzams grupu un aktīvo grupu skaits.

## 6.18.2 — Kartītes pārskats ar grupām
- Kartītēm ar grupām (kartītes noklusējumi) pārskatā atkal ir tāds pats pārskats kā vecā tipa kartītēm: saņemtie darbi, vidējais rezultāts, pārkāpumi un apguves līmeņi, saskaitīti pa visām šīs kartītes grupām. Zem tiem ir grupu saraksts, tad „Nodarbības gaita” (sagatavo kartīti → pievieno grupu → sāc nodarbību → saņem darbus → saglabā) un „Pēdējie darbi” no visām grupām. Pieskaroties darbam, atveras tās grupas rezultāti.
- Katras grupas darbi tiek vērtēti ar šīs grupas atbildēm un vērtēšanas iestatījumiem.

## 6.18.1 — Tastatūru aizver ar rīka logo
- Godīgas izpildes režīmā telefonā tastatūru aizver, pieskaroties RouteWrite logo augšā. Pamācības noteikumos tas paskaidrots: neaizvērt tastatūru ar tastatūras pogu un nespiest tastatūras joslas ikonas.
- Ja tastatūra tiek aizvērta ar tastatūras pogu (lauks zaudē fokusu bez pieskāriena lapā un bez Enter), darba žurnālā tiek pierakstīts ieraksts. Tīmekļa lapa telefona tastatūras pogu atslēgt nevar.

## 6.18.0 — Lauku atvēršanas pēc kārtas fiksēšana
- Jauns iestatījums **Atbilžu lauku limiti → Fiksēt lauku atvēršanu pēc kārtas bez labošanas**. Ja izglītojamais darba laikā vienas minūtes laikā atver 3 vai vairāk dažādu lauku, neko tajos nelabojot (piemēram, lai uzņemtu ekrānuzņēmumus), darba žurnālā tiek pierakstīts pārkāpums ar atvērtajiem punktiem; rezultātos darbs atzīmēts kā ar pārkāpumu. Darbs netiek apturēts.
- Gala kartītes pārskatā pirms iesniegšanas atvēršanu neuzskaita. Izglītojamais par uzskaiti tiek brīdināts pamācībā. Noklusējumā izslēgts.

## 6.17.5 — Aizsegtie lauki iPhone
- Aizsegtajos laukos lauka teksts ir neredzams arī iPhone (Safari zīmē tekstu ar `-webkit-text-fill-color`, kas iepriekš netika paslēpts) — redzami tikai īslaicīgi ievadītie cipari, pēc tam •.
- Aizsegtā lauka cipari ir tādā pašā izmērā un vietā kā lauka teksts, tāpēc kursors sakrīt ar cipariem.

## 6.17.4 — Atvērtās grupas norāde un drošāka koordinātu ievade
- Lapās bez grupas izvēles (Maršruta kartīte, Saņemt darbus, Izglītojamā skats, Pārkārtot darbu) redzams, kura grupa atvērta, piem., „Atvērta grupa: 9.a · Notiek”, ar pogu uz sarakstu „Grupas”. Kartītē norādīts, ka izmaiņas attiecas tikai uz šo grupu.
- Sarakstā „Grupas” paskaidrots, ka „Beigt nodarbību” paslēpj grupas QR un atzīmē grupu kā beigtu tavā ierīcē, bet izglītojamo telefonos laiks netiek apturēts.
- „Vispirms kvadrāts” darbojas arī tastatūrās, kas neļauj pārtvert ievadi (dažas Android tastatūras): cipari tiek pārvietoti savās vietās pēc ievades.

## 6.17.3 — Grupas izvēle lapā, nevis galvenē
- Galvenē paliek tikai kartītes izvēle. Grupas izvēle **Grupa** ir lapas virsrakstā tur, kur dati katrai grupai ir savi: Pārskats, Rezultāti, Pārkāpumi, Atļaujas, Vērtēšana un laiks. Grupas sakārtotas: aktīvās, vēl nav sāktas, beigušās; „Bez grupas — kartītes iestatījumi” ir noklusējumi jaunām grupām.

## 6.17.2 — Grupas QR tieši grupas rindā
- Uzdevuma QR lapā kartītei un tās grupām vairs nav atsevišķa QR loga virs saraksta. **Rādīt QR** atver QR tieši grupas rindā (ar „Pilnekrāns šeit”, „Kopēt saiti”, „Drukāt”, „Izmēģināt kā izglītojamais”), **Paslēpt QR** to sakļauj. Vienlaikus atvērts vienas grupas QR.

## 6.17.1 — Aizsegtās koordinātes ar „vispirms kvadrāts”
- Aizsegtā laukā ar ievadi „vispirms kvadrāts” uz brīdi redzami tikai tikko ievadītie cipari savās vietās; tukšās vietas paliek redzamas kā „_” (piem., ••__••__), un cipari vairs neaizsedzas nepareizā secībā.
- Aizsegtā laukā atlasot tekstu, cipari vairs netiek atklāti — atlase tiek sakļauta, un atlasītais teksts nav redzams.

## 6.17.0 — Grupas vienā sarakstā, droša dzēšana, koordinātu ievades secība
- **Uzdevuma QR → Grupas**: „Nākamā grupa” un „Sagatavotās grupas” aizstāj viens saraksts. Grupu pievieno iepriekš (nosaukums, skola, sagatavošanās, darba laiks); nodarbībā spied **Sākt** — QR parādās uzreiz. Katrai grupai redzams statuss un taimeris, pogas **Rādīt QR**, **Prezentācija** (jaunā logā tieši šai grupai), **Rezultāti**, **Beigt nodarbību**. Iepriekš sagatavotās grupas tiek pārceltas sarakstā automātiski.
- **Beigt nodarbību**: grupu var beigt arī bez laika limita vai pirms laika. Izglītojamo telefonos laiks netiek apturēts — tie, kam QR jau ir, vēl var iesniegt.
- **Aktīvu grupu nevar dzēst.** Grupas, kartītes un visu datu dzēšanai logā ekrāna vidū redzams, kas tiks dzēsts; jāpavelk slīdnis un jāieraksta nejauši ģenerēts 5 simbolu kods.
- **Koordinātu ievades secība**: izglītojamais darba laikā izvēlas **Secīgi** (12345678) vai **Vispirms kvadrāts** (12__56__, tad __34__78; 6 cipariem 12_45_). Nodarbību vadītājs iestatījumos var atstāt izvēli izglītojamajam vai noteikt vienu veidu visiem.

## 6.16.26 — Kājene telefonā vairs neslēpjas aiz apakšējās joslas
- Telefonā nodarbību vadītāja apakšējā josla (kartīšu izvēle un pogas) ir piestiprināta ekrāna apakšā, un lapai apakšā tiek atstāta vieta tieši joslas augstumā. Kājene ir redzama līdz galam arī instalētā tīmekļa lietotnē (iPhone ar apakšējo joslu).

## 6.16.25 — Rezerves kopiju saglabāšana iPhone un iPad
- iPhone un iPad rezerves kopiju piedāvā saglabāt sistēmas izvēlnē, neveidojot pagaidu faila lapu Safari vēsturē. Aizverot izvēlni, kopiju neatzīmē kā saglabātu.

## 6.16.24 — Atgriešanās un izvēļņu sadaļas telefonā
- Ar pogu „Atpakaļ” vai vilcienu pa labi no satura kreisās malas var atgriezties iepriekšējā vadītāja skatā un tā ritinājuma vietā.
- Telefonā kartīšu un nodarbību izvēlnē redzama viena statusa sadaļa reizē. Sadaļas pārslēdz ar bultiņām vai velkot uz sāniem. Garas sadaļas ritina pašā izvēlnē.
- Posma pievienošanas un dzēšanas pogas zem maršruta tabulas ir vienā rindā.

## 6.16.23 — Kartīšu un nodarbību izvēlnes
- Pieskāriens ārpus izvēlnes vai atkārtots pieskāriens tās laukam aizver sarakstu arī telefonā.
- Kartītes un grupu nodarbības izvēlnēs atkal grupē pēc statusa. Katrai kartītei ir viens ieraksts, un tās grupas ir pieejamas blakus izvēlnē.

## 6.16.22 — Atbilžu lauki un nodarbību vadītāja navigācija
- Izglītojamo koordinātu un pārējo kolonnu lauki aizņem pilnu kolonnas platumu. Acs un zīmuļa ikona ir vienā rindā lauka iekšpusē un atklāšana vai labošana nemaina tā izmēru.
- Telefonā kartītes un grupas izvēle un izveides poga atrodas virs apakšējās navigācijas. Izveides izvēlnē var sākt jaunu kartīti vai grupas nodarbību.
- Kartītēm ir unikāli nosaukumi. Ja jaunai, kopētai vai importētai kartītei nosaukums jau ir aizņemts, rīks tam pievieno numuru.

## 6.16.21 — Iesniegumu labošanas atļauju žurnāls
- Labošanas pieprasījumi un atļaujas izsniegšanas laiks glabājas sadaļā „Atļaujas”. Līdzšinējos pieprasījumus pārvieto no incidentu saraksta, saglabājot jau izsniegto QR derīgumu.

## 6.16.20 — Iesniegta darba labošana ar atļauju
- Kamēr iesnieguma QR vēl ir pieejams, izglītojamais var ar incidenta QR lūgt nodarbību vadītājam atļauju atjaunot kartīti uz trim minūtēm. Atkārtots iesniegums aizstāj iepriekšējo.

## 6.16.19 — Grupu nodarbības zem kartītes
- „Nākamā grupa” sagatavo atsevišķu nodarbību, kuras iestatījumus var pielāgot pirms QR publicēšanas. Rezultātus un incidentus glabā pie nodarbības.
- Izglītojamā laukiem noņemtas paroles ievades pazīmes un automātiskās aizpildes pieprasījums. Atklājot vērtību, acs ikonu un skaitītāju aizstāj tikai lasāma vērtība tajā pašā izmērā.

## 6.16.18 — Īslaicīga atbilžu redzamība
- Atbilžu ievade glabājas automātiski. Nodarbību vadītājs atsevišķi nosaka rakstzīmes un visas vērtības redzamības ilgumu.
- Vienāds labojums var iztukšot un bloķēt lauku. Incidenta QR ļauj piešķirt vienu papildu labojumu.

## 6.16.17 — Atbilžu lauku limiti
- Katrai kartītei var atsevišķi iestatīt atbilžu atklāšanas un labošanas limitus. Atkārtota punkta koordinātēm ir kopīgi skaitītāji aizpildīšanas un pārskata skatos.

## 6.16.16 — RouteWrite iesniegšanas drošība
- Pārskats aizveras pēc trīs minūtēm. Iesniedzot atbildes tiek dzēstas no izglītojamā darba vides. Iesnieguma QR un rezultāta kopsavilkums pieejami desmit minūtes katrs.

## 6.16.15 — izvērsts diagnostikas pārskats
- Darbību žurnāla eksportā pievienots pārlūka un glabātuves stāvoklis, kartīšu un atslēgu pārbaude un gaidošo QR pārbaude. Pārbaude nemaina QR rindu vai rezultātus.

## 6.16.14 — darbību žurnāls
- Žurnāls aptver kartītes dzīves ciklu, darbu sākšanu, incidentus, skenēšanu, datu pārnesi, iesniegumu saņemšanu un dzēšanu. Tehniskās atsauces ļauj salīdzināt darbības dažādās ierīcēs.

## 6.16.13 — uzdevuma atslēgu atjaunošana
- Rezerves kopija var papildināt nepilnīgu atslēgu ierakstu. Saņemšanas skatā var ielādēt oriģinālo kopiju un automātiski apstrādāt jau saglabātos QR.

## 6.16.12 — kameras palaišana QR skenerī
- Kameras atļauju pieprasa, nospiežot skenēšanas pogu. Ja pārlūks liedz piekļuvi vai video neizdodas palaist, skeneris parāda norādi un pogu **Atsākt**.

## 6.16.11 — iepriekšējo labojumu izlaidums
- Atjaunināts versijas numurs rezultātu saišu, saglabāto darbu iesniegšanas un QR labojumu izlaidumam.

## 6.16.10 — saglabātie darbi un rezultātu QR
- Rezultāta saite atveras pēc pārlādes un vēlāk tajā pašā pārlūkā, arī iepriekš nosūtītam QR.
- Pēc darba laika beigām saglabātās atbildes var pārskatīt un iesniegt.
- Saņemot darbu, rīks izmanto atbilstošās kartītes atslēgas arī pēc atkārtotas publicēšanas. Šifrētie kodi ar trūkstošām atslēgām ir sakļaujamā sadaļā.
- Rezultāta QR prezentācijas ielāde ir īsāka. Pēc aizvēršanas telefonā ir redzams atlasītā izglītojamā vārds.

## 6.16.9 — pogas zem RouteWrite kartītes
- Pārskata un pamācības pogām ir vienāds izmērs. Īsāks pārskata pogas nosaukums ietilpst vienā rindā arī telefonā.

## 6.16.8 — valodas izvēle un privātais režīms
- Izglītojamā un nodarbību vadītāja galvenē var izvēlēties latviešu vai angļu valodu. Mainot valodu darba laikā, izglītojamā atbildes tiek saglabātas.
- Pamācības pirmajā solī norādīts, ka darbs jāpilda parastā pārlūka logā. Noteikumi ir spēkā arī privātajā režīmā.

## 6.16.7 — bezsaistes atbloķēšana un darbu atjaunošana
- Skenēšanai pieejams bezsaistē saglabāts QR lasītājs arī pirms pirmās skenēšanas pārlūkā.
- Ielādējot rezerves kopiju, atjaunojas arī šifrētie iesniegumu un incidentu kodi, kas vēl gaida uzdevuma atslēgas.

## 6.16.6 — RouteWrite sākuma ekrāna kājene
- RouteWrite sākuma ekrānā kājene paliek pie ekrāna apakšmalas. Īsos, platos ekrānos logotips un ievade izkārtojas līdzās, lai saturs ietilptu bez vertikālas ritināšanas.
- Ielādes ekrāns ir redzams vismaz trīs sekundes. Logotips un norāde „Darbina RouteCheck” centrā izaug no mazāka izmēra.
- Reālās izpildes izmēģinājumā pogas, kas pieejamas tikai testēšanai, ir marķētas ar „Tikai simulācijā”.

## 6.16.5 — logotipa parādīšanās
- Ielādes un sākuma ekrānā ikona, nosaukums un norāde „Darbina RouteCheck” parādās kopā no centra. Pēc parādīšanās ikona turpina kustību.

## 6.16.4 — iziešanas uzskaite datorā
- Godīgas izpildes režīmā darba lapas fokusa zudums datorā tiek ieskaitīts kā viena iziešana. Sasniedzot kartītei iestatīto limitu, darbs tiek apturēts un tiek reģistrēts incidents.

## 6.16.3 — RouteWrite sākuma ekrāns
- RouteWrite sākuma ekrānā var ielīmēt uzdevuma saiti vai skenēt QR. Ievades lauks ir sagatavots arī īsajiem uzdevuma kodiem.
- Ielādes un sākuma ekrānā ir kopīgs animēts logotips ar norādi „Darbina RouteCheck”. Animāciju pielāgo ierīces samazinātu kustību iestatījumam.
- Arī simulācijā nepabeigtas kartītes iesniegšana jāapstiprina ar slīdni. QR attēlojuma izvēlne ir noņemta visos skatos.

## 6.16.2 — iesniegšana datorā un atkārtoti punkti
- Zem aizpildāmās tabulas datorā ir pilna platuma iesniegšanas poga. Nepabeigts darbs joprojām jāapstiprina.
- Vienāda nosaukuma punktu koordinātes aizpildās arī citos maršruta posmos, piemēram, ja starts un finišs ir viens punkts.
- Norāde lietot kalkulatoru pie attāluma lauka parādās tikai telefona skatā.
- Katrā kartītē var izvēlēties 4, 6, 8, 10 vai 12 koordinātu ciparus. Ievades laukos un rezultātos tiek izmantots izvēlētais garums.
- Palielināts RouteWrite taimeris un aizpildīto posmu skaitītājs.
- Kartītes gaitas josla un skaitītājs atjaunojas pēc ievades vērtējamajos laukos. Datorā punkti ir statusa atzīmes.
- Izglītojamā skatā var pārslēgties starp simulāciju ar izlaižamiem soļiem un reālās izpildes izmēģinājumu. Režīms tiek iekļauts arī telefona testa QR.

## 6.16.1 — RouteWrite datora un telefona skati
- Simulācijas saite izmanto tās ierīces izkārtojumu, kurā to atver. Datorā kājene ir izkārtota kā nodarbību vadītāja panelī.
- Datora kartītē ir vieni tabulas kolonnu virsraksti. Telefonā pogas „Pārskatīt kartīti” un „Pamācība” ir kompaktākas.

## 6.16.0 — darba vides valoda, privātums un kājene
- RouteWrite atver privātuma politiku virs aktīvā darba. RouteCheck to rāda ar ierasto navigāciju, galveni un kājeni.
- Pievienota angļu saskarne un angļu privātuma politika. Latviskajā vidē lietoti apzīmējumi „nodarbību vadītājs” un „izglītojamais”.
- Datora RouteWrite īsajos skatos kājene sniedzas līdz ekrāna apakšai, un kalkulators atveras sānā.
- Simulācijā pēc jauna uzdevuma apstiprināšanas atveras RouteWrite sākumlapa ar QR skenēšanas pogu.

## 6.15.12 — vērtēšana katrai kartītei
- Pārskatā un Rezultātos redzams 10 ballu sadalījums, ja kartītei izvēlētas balles. Izvēloties abus vērtēšanas veidus, redzams arī AP, DA un NA sadalījums.
- No vērtēšanas iestatījumiem var koplietot kartīti ar tās skalu, sliekšņiem un punktiem.
- Atjaunota instruktora instrukcija un sadaļa „Par rīku” RouteCheck un RouteWrite. Pievienota publiska privātuma politika.

## 6.15.11 — skolēna rīki un simulācija
- Rezultātos koordinātes redzamas divās četrciparu grupās. Atlasītajā šūnā ievadītā atbilde, pareizā atbilde un vērtējums ir atsevišķos laukos.
- Pogu un citu saskarnes elementu paskaidrojumi izmanto RouteCheck tēmu. Pogu paskaidrojumus var atvērt arī ar tastatūru.
- Instruktora sānjoslai ir virsraksts „Izvēlne” un sakļaušanas poga augšējā labajā stūrī. Sakļautajā sānjoslā paliek pieejamas navigācijas ikonas.
- Kartītes iestatījumos instruktors var izslēgt skolēna kalkulatoru. Šajā uzdevumā vairs nerāda kalkulatora pogu, izmēģinājumu pamācībā un norādi pie attāluma laukiem.
- Kartītes iestatījumos var izslēgt papīra kartītes skatu. Tad pirms iesniegšanas skolēns redz tikai atbilžu sarakstu.
- Situācijā „Iesniegts” redzams iesnieguma QR arī nepublicētai testa kartītei. Aktīvo kartīti var atvērt telefonā ar simulācijas QR. Simulācijā ievades lauki ir neobligāti un pamācību var izlaist.

## 6.15.10 — skolēna skats un pārejas
- Telefonā un telefona simulācijā ritjoslas ir paslēptas. Ritināšana ar pieskārienu paliek pieejama.
- Skolēna skatā blakus kalkulatoram ir informācijas poga, kas atver sadaļu „Par rīku”.

- No iesnieguma QR vai rezultāta var sākt citu uzdevumu pēc apstiprināšanas ar slīdni. Sākuma skatā ir RouteWrite logotips un poga „Skenēt QR”.
- Atkārtoti atverot RouteWrite tajā pašā pārlūkā, redzams pēdējais iesnieguma QR, ja skolēns vēl nav noskenējis citu uzdevumu.
- Pārlūks saglabā pēdējo atvērto uzdevumu, pamācības ievadi un atbildes darba laikā. Bezsaistes ielādes paziņojums ir sarkanā kastītē ar otro teikumu jaunā rindā.
- Labota kartītes ievades lauku fokusēšana, arī telefona un datora simulācijā.
- Darba laikā „Pamācība” atgādina noteikumus un kalkulatora lietošanu.
- Kalkulatora ikona īsi pulsē dzeltena, kad skolēns atver attāluma lauku vai ievada direkcijas leņķi un attālumu. Zem attāluma lauka ir kalkulatora atgādne.

- Datora kartītē ir atsevišķas kolonnas „Koordinātes no” un „Koordinātes uz”. Ievadot beigu koordinātes, tās aizpilda arī nākamā posma sākumu.

## 6.15.9 — simulācijas interneta slēdzis
- Interneta slēdzis tagad atrodas simulētās ierīces statusa joslā. 5G nozīmē tiešsaisti, lidmašīnas ikona — bezsaisti.
- Kalkulatora augšmalā redzama pulsējošā savienojuma līnija. Bezsaistes indikators ir izteiktāk sarkans.

## 6.15.8 — savienojuma indikators
- Zem augšējās joslas pulsē savienojuma līnija. Zaļa nozīmē tiešsaisti, sarkana — bezsaisti. Skaidrojums ir sadaļā „Par rīku”.
- Ielādes ekrāns ir redzams vismaz divas sekundes. Tā apakšā centrēts mazāks CADET.LV logotips neitrālā tonī.

## 6.15.7 — rezultātu skats datorā
- Pēc pirmās ielādes ar internetu RouteCheck un RouteWrite var atvērt bezsaistē. Augšā redzams savienojuma statuss, un, atverot bezsaistē, ielādes skatā redzams logotips un paziņojums par savienojumu. Ar internetu rīks vispirms ielādē aktuālo versiju.
- Rīks lejupielādē jaunāku versiju fonā. Instruktora pārskatā pēc datu saglabāšanas jauno versiju var ielādēt automātiski, kad rīks netiek lietots.
- Skolēna skata simulācijā var ieslēgt un izslēgt internetu, un simulētās ierīces joslā redzams pašreizējais laiks.
- Datorā ritjoslas izmanto rīka tēmas krāsas. Telefonā un telefona simulācijā ritjoslas ir plānākas.
- Plašā logā rezultātu skats ir centrēts ar atstarpēm gar malām.
- Datorā sānu navigāciju var sakļaut un atvērt ar pogu blakus logotipam.
- Datorā dalībnieku saraksts paliek blakus rezultātu tabulai arī šaurākā logā. Fokusētā tabulā ar kreiso un labo bultiņu var piekļūt pārējām kolonnām.
- Atjaunots kājenes izkārtojums datorā un saglabāts centrējums telefonā.
- Ielādes ekrānā norāde „Darbina RouteCheck” atrodas zem RouteWrite nosaukuma blakus ikonai.

## 6.15.6 — rezultātu tabula, atskaite un kājene
- Rezultātu tabula izmanto pieejamo platumu. Ja darbu saraksts un visas tabulas kolonnas blakus neietilpst, saraksts pāriet virs tabulas.
- Atskaites bloks pielāgojas uzraksta „Līdz nākamajam QR” platumam, lai teksts paliktu vienā rindā, kad tam ir pietiekami daudz vietas.
- Kopīgā kājene ir centrēta visos skatos telefonā un datorā, tostarp saites kļūdas skatā.

## 6.15.5 — arhīva rezultātu prezentācija
- Rezultāta QR var parādīt arī arhīva darbiem ar saglabātu mēģinājuma ID. Skolēna pārlūks pārbauda, vai tajā ir šis iesniegtais darbs.
- Poga „Rādīt rezultātu skolēnam” atver prezentāciju pie izvēlētā skolēna. Logā var pārslēgties starp sarakstā redzamajiem skolēniem.
- RouteWrite ielādes ekrānā zem logotipa ir norāde „Darbina RouteCheck”.

## 6.15.4 — izvēlnes, skolas un rezultātu skats
- Izvēršamās izvēlnes izmanto RouteCheck tēmu. Kartīšu izvēlnē statusu sadaļas ir vizuāli nodalītas.
- Rezultātos ir poga „Rādīt rezultātus prezentācijā”. Iesniegums saglabā sākotnējā uzdevuma ID, lai rezultāta QR var atvērt arī pēc uzdevuma QR noņemšanas.
- Izlīdzinātas rezultātu un attēlu skenēšanas pogas. Ielādējoties redzams RouteCheck vai RouteWrite ar CADET.LV logotipu.
- Skolēnam skolas nosaukums ir obligāts. Instruktors skolu norāda pēc izvēles un var pēc tās filtrēt kartītes un rezultātus.

## 6.15.3 — prezentācija un instruktora panelis
- Zemā, platā prezentācijas logā soļi izvietojas vienā rindā. QR izmērs pielāgojas loga augstumam, saglabājot apakšējo atstarpi.
- Prezentācijas taimeris, sākuma un beigu laiks saglabā izvietojumu arī tad, kad taimerī parādās stundas.
- Prezentācijas skatā QR ir melns uz balta fona. No šī skata noņemta QR attēlojuma izvēlne.
- Prezentācijas skatā pie CADET.LV logotipa redzams arī RouteCheck logotips.
- Kartīšu izvēlnē atsevišķi redzami publicētie uzdevumi, melnraksti un kopijas, kā arī noslēgtās nodarbības. Jaunam dublējumam grupas lauks ir tukšs un rediģējams kartītē.
- Kalkulatorā sakārtota pielāgotā mēroga ievade un saglabāto mērogu pogas.
- Pārkāpumu sarakstā var dzēst atsevišķu ierakstu pēc apstiprinājuma.
- Datorā instruktors var ievilkt failu katrā ielādes laukā.
- Rezultātos var izveidot pārkārtošanas uzdevumu vienam vai vairākiem skolēniem un salīdzināt iepriekšējo un jauno darbu.
- Skolēnu rezultātu QR atveras atsevišķā prezentācijas logā ar pilnekrāna režīmu un atskaiti automātiskai pārslēgšanai.
- Instruktora logotipam un virsrakstam „Par rīku” noņemts fona efekts, uzbraucot ar peli.

## 6.15.2 — kartes tuvinājumi un skolēna skats
- Koordinātu pamācībā tuvinājumos parādās mežmalas, takas, ūdenstilpes, ēkas un citi vietējie orientieri. Lēnākā pāreja ved uz to pašu sākumā ģenerēto objektu, saglabājot orientieru atrašanās vietas.
- Noteikumu solī kalkulatora ikona sākumā pulsē dzeltena. Ja mēģina sākt darbu, pirms kalkulators izmēģināts, tā pati ikona pulsē sarkana.
- Skolēna augšējā joslā rīku sauc „RouteWrite”.
- Darbu, pārneses, atbloķēšanas un rezultātu QR skeneriem ir vienāds pilnekrāna izkārtojums un animācija. Instruktora skenerī redzams „RouteCheck”, skolēna skenerī — „RouteWrite”.
- Poga „Skenēt rezultāta QR” pieejama arī pēc darba iesniegšanas instruktora testa skatā. Kods atver konkrētā darba mēģinājuma rezultātu.
- Skaņas trauksmi pieprasa automātiski aktīva incidenta brīdī un aptur pēc atbloķēšanas vai kameras atvēršanas.

## 6.15.1 — pamācība un skolēna skats
- Noteikumu solī kalkulatora ikona pulsē dzeltenā krāsā. Kalkulatora paziņojumi pulsē sarkanā krāsā, un kalkulatoru atver no augšējās joslas.
- Godīgas izpildes režīmā pārlūka paziņoto iziešanu ieskaita uzreiz. Viena pārslēgšanās tiek ieskaitīta vienreiz arī tad, ja pārlūks nosūta vairākus notikumus.
- Uzdevuma QR pārslēdz jau atvērtu RouteCheck cilni uz skolēna skatu. Kolēģa kartītes saite instruktora paneli rāda pēc derīgas paroles ievades, un iesākts skolēna darbs paliek skolēna skatā.
- Leņķa un attāluma paraugi redzami tieši pie ievades laukiem. Ja nepieciešams labojums, pamācība norāda konkrēto lauku un skaitli.

## 6.15 — nodarbības pārņemšana, skenēšana un skolēna skats
- Skenējot vēlreiz pēc atslēgu ielādes, QR tiek pārbaudīts no jauna. Gaidošos kodus var apstrādāt ierīcē. Atkārtots imports pārņem tās pašas nodarbības pirmo laika logu, ja saņēmējam tā vēl nav.
- Skenēšanas žurnālā var atvērt incidentu un pēc apstiprinājuma dzēst konkrētu rezultātu. Apturēta darba ekrānā redzams reģistrētais iemesls.
- Telefonā uzdevumu var atpazīt un pārslēgt augšējā joslā. Instruktora RouteCheck logotips pārlādē lapu.
- Pamācībā parādīti uzstādīšanas soļi un obligāti jāizmēģina kalkulators. Skolēna skatā kalkulators ir ikona, kājenē redzams pārlūks vai tīmekļa lietotnes režīms. Neiesniegtam darbam pārlādējot izmanto pārlūka apstiprinājumu.
- QR attēlojumam ir kontrasta režīmi, un skeneris rāda palīdzību, ja kods nenolasās. Skolēns var noskenēt savu rezultāta QR iesnieguma skatā un redz precīzākus kļūdu skaidrojumus un pielaides.

## 6.14 — ierīces diagnostika un mobilais skats
- Sadaļā „Par rīku” pēc pieciem pieskārieniem virsraksta pogai var ieslēgt izstrādātāja režīmu un lejupielādēt vietējo diagnostikas žurnālu bez skolēnu datiem vai atslēgām.
- Rezultātos paziņojums par citu instruktoru un darba dati ietilpst kartītē arī telefonā. Poga „Nodot kolēģim” ir atsevišķi no paziņojuma teksta.
- Instruktora maršruta kartītē telefonā var pārslēgties starp skatu pa posmiem un sāniski ritināmu tabulu. Vērtēšanas pogas ir sakārtotas pie atbilstošajiem laukiem, un ierīce atceras izvēlēto skatu.
- Instruktora skatā telefonā izstrādātāja logotips un informācija kājenē ir centrēti.
- Sākuma ekrāna ikonai ir zils fons un balta maršruta zīme.
- Instruktora skatā telefonā visu kājeni var aizritināt virs apakšējās navigācijas joslas. Josla ritinot paliek ekrāna apakšā un ņem vērā iPhone drošo zonu.

## 6.13 — slīdnis, instruktora izvēle, pāreja uz posmiem
- Iesniegšanas slīdnī vairs nav pelēkā kvadrāta vidū (bija redzama slēptā darbības poga). Visā rīkā elementi ar `hidden` vairs netiek parādīti.
- **Instruktora izvēle** skolēnam rīka stilā: katrs instruktors kā rinda ar apli, izvēlētais iezīmēts; „Cits — ierakstīt” atver lauku. Vairs nav telefona/datora noklusētā saraksta.
- Pārslēdzot no „Kartīte” uz „Pa posmiem”, atveras pirmais nepabeigtais posms (sākumā — 1. posms), nevis pēdējais.

## 6.12 — skolēna rezultāts, taimeris, redaktora tabula, simulācija
- **Skolēna rezultāts** (pēc rezultāta koda) pārveidots: centrēts aplis ar procentu un punktiem, atzīme, četri vienādi lodziņi (precīzi / pielaidē / kļūdas / tukši), sadalījums **pa lauku veidiem**, „Kur jāpārbauda” pa posmiem, „Bez kļūdām” un skaidrojums **„Ko nozīmē”** (arī, kas ir „pielaidē” un cik punktu par to). Ja zināms — darba ilgums.
- **Koordinātes** rezultātā vairs nerāda „nobīdi metros”: rīks salīdzina ciparus, tāpēc norādīts, kura daļa nepareiza — X (pirmie 4 cipari), Y (pēdējie 4), abi vai sajaukti vietām; vai „jābūt 8 cipariem”. Leņķim un attālumam — aptuvena novirze (lai neatklātu atbildi).
- **Gaidīšanas taimeris** vienā dizainā ar pārējo: „Līdz sākumam”, liels laiks, zem tā līdzināti „Sākums / Beigas”.
- Kartītē pirmajā kolonnā poga „Nākamā kolonna” — visā platumā; pēc laika beigām „Iesniegt darbu” — visā platumā.
- „Laiks beidzies” paziņojums un josla — centrēti, visā platumā.
- Apturēta darba „!” pulsē (izslēgts, ja ierīcē samazināta kustība); brīdinājuma „!” — maigāk.
- Skolēna lapā kājene uzreiz aiz satura.
- **Redaktora tabula** datorā: virsraksti vienā līmenī (nosaukums, mērvienība, „vērtē”), lauki visā kolonnas platumā, kolonnas proporcionālas, rindas pogas vienāda izmēra ar kolonnu „Rinda”.
- **Simulācija:** telefona režīmā sānu paneļi telefona augstumā. **Datora režīmā** platā ekrānā (no ~1700 px) paneļi paliek sānos un ekrāns vidū aizņem visu atlikušo; mazākā — situācijas augšā, ekrāns pa visu platumu, paskaidrojums apakšā.

## 6.11 — cita skolēna QR bloķē tikai darba laikā, sakārtota simulācija
- **Cita skolēna iesnieguma QR** bloķē ierīci tikai **darba laikā**: skolēna darbs sākts, vēl nav iesniegts un laiks nav beidzies (kartītei bez laika — 3 h no sākuma). Pēc iesniegšanas, pēc laika beigām vai citā dienā — tikai dzeltens brīdinājums „Šis ir cita skolēna iesniegums — to var atvērt tikai instruktors”, ierīce netiek bloķēta.
- **Skolēna skats** pārkārtots: pa kreisi situācijas grupās „Pirms darba / Darba laikā / Pēc darba” (laiks iestatās pats), vidū ierīce, pa labi „Kad notiek / Skolēns redz / Tu dari” un skaņas pārbaude. Atsevišķā laika izvēlne noņemta. Telefonā situācijas — pogas rindās.
- Jaunas situācijas: „Cita skolēna QR → bloķē” / „… → brīdina” un **„Rezultāta kods”** — skolēna rezultāta skats, ko viņš redz pēc tava rezultāta QR (bez pareizajām atbildēm).
- **Testa rezultāts** (instruktora skatā): kopsavilkums ar precīzi / pielaidē / kļūdas / tukši un tabula pa posmiem — kļūdas sarkanas un pārsvītrotas, zem tām pareizā atbilde; vairs ne garš saraksts.
- Kalkulatora vēsturē vairs nenonāk tikai skaitlis (piem., atkārtots „=” pēc rezultāta) — tikai īstas darbības ar rezultātu.
- **Kalkulators** tagad tiešām atveras sānā arī tiem, kam iepriekš bija saglabāts „logs” (vecais noklusējums); logu var atdalīt ar pogu.
- **Datorā** kartīte, pārskats un testa rezultāts izmanto ekrāna platumu (līdz ~1160 px), nevis šauru joslu vidū.

## 6.10 — situāciju simulācija, cita darba QR incidents, kalkulators sānā
- **Cita skolēna iesnieguma QR** skolēna ierīcē (kur ir šī rīka darbs un nav instruktora darba vides): izsaukuma zīme, paskaidrojums, ka tas nav atļauts, ierīce bloķēta kā incidents — atbloķē tikai instruktora atbloķēšanas QR. Sava iesnieguma QR atvēršana nebloķē (parāda iesniegumu).
- **Skaņas signāls incidentā:** atjaunojas ar pirmo pieskārienu, ja pārlūks to apklusināja (piem., pēc lapas paslēpšanas); skan arī instruktora simulācijā.
- **Skolēna skats → Situācija:** sākums, darbs, incidents, cita darba QR, iesniegts — katrai „Skolēns redz / Tu dari”; poga „Pārbaudīt skaņas signālu”.
- **Kartīte:** pogas „Iepriekšējā / Nākamā kolonna” paliek ekrāna apakšā, lapas augša vairs neaizslīd.
- **Skolēna stili:** tikai „Pēc ierīces” (noklusējums), gaišs un OLED; noklusējums — neitrāls tumši zils (#12151C) ar zilu akcentu.
- **Kalkulators** pēc noklusējuma atveras sānā kā panelis (logu var atdalīt ar pogu); nesašaurinās, kad parādās vēsture; panelis pielāgojas mazākiem ekrāniem.
- **Prezentācija:** teksts nesaplūst ar augstumlīknēm; laika blokā sākums/beigas lieli un līdzināti; pogas augšā vairs nepārklāj QR.
- Redaktorā: tabulas pogas vairs neizstiepjas; kolonnu virsraksti līdzināti (leģenda/piezīmes/marķējums ar paskaidrojumu).

## 6.9 — kartīte pa punktiem, pārskata tabula
- **Kartīte** tagad kā papīra maršruta kartītē: rindas = punkti (Starts, KP1 … Finišs). Katra punkta koordinātes ieraksta vienreiz — tās kļūst par posma „No” un iepriekšējā posma „Uz”. Leņķis un attālums — posmam uz nākamo punktu (S → KP1), leģenda, piezīmes, marķējums — „par KP1” utt. Datorā tabula ar rindām pa punktiem, telefonā viena kolonna.
- Kolonnu pogas vairs nepaslēpjas (pārnesas jaunā rindā); navigācijas pogas mazākas.
- Visur „Direkcijas leņķis”; kur vieta šaura — „Dir. ∢”.
- Aizmiglotajos laukos acs ikona ir centrā, lai skaidrs, ka saturs paslēpts.
- **Pārskats** — īsta kartītes tabula (N. p. k., koordinātes no/uz ar punktu numuriem, leņķis, attālums, leģenda, piezīmes, marķējums), ritinās uz sāniem; tukšie lauki redzami kā „tukšs”; vērtības aizmiglotas, pieskaroties atveras viena; pie rindas — „Labot”.

## 6.8 — pildīšana „Kartīte” pa kolonnām
- Jauns pildīšanas veids **Kartīte**: kā papīra kartītē pa kolonnām — visu posmu koordinātes no, tad uz, tad direkcijas leņķi, attālumi, leģenda, piezīmes, marķējums (dotās kolonnas izlaiž). Telefonā viena kolonna ekrānā (velk uz sāniem vai „Nākamā kolonna”), datorā visa tabula ar iezīmētu kolonnu. Augšā — kolonnu pogas ar aizpildījumu (piem. „2/4”). Enter pārlec uz nākamo posmu.
- Skolēns jebkurā brīdī pārslēdz **Kartīte / Pa posmiem**; izvēle saglabājas melnrakstā.
- Viens punkts — divi lauki: posma „Koordinātes uz” automātiski aizpilda nākamā posma „Koordinātes no” (un otrādi), ja tas ir tukšs vai iepriekš aizpildīts automātiski. Pašrocīgi ierakstītu vērtību nemaina.
- Skolēna aizpildītie lauki aizmiglojas (acs ikona) — redzams tikai rakstāmais lauks; pieskaroties lauks atveras.
- Instruktoru saraksts (kartītē un Iestatījumos): katrs instruktors savā lauciņā ar iniciāļiem, „Pievienot instruktoru”, dzēst pa vienam (×) vai „Dzēst visus” (ar apstiprinājumu).
- Pārskats: posmi kā kartītes, ko velk uz sāniem; vērtības aizmiglotas, pieskaroties atveras tikai viena uz 3 s (nav pogas „rādīt visu”); arī papīra kartītē. Vārda bloks pārskatā sakļauts.

## 6.7 — prezentācija, sagatavotās grupas, skolēna iesniegšana
- **Prezentācija:** „Atvērt jaunā logā” — atsevišķs logs projektoram (pārvelc uz otru ekrānu, tur „Pilnekrāns”); tas seko instruktora logam (uzdevums, grupa, laiks). Ekrāns ietilpst bez ritināšanas, krāsas seko izvēlētajam stilam, fonā — augstumlīknes, upe un ceļš kā kartē. CADET.LV logo — balts (gaišajā stilā — tumšs).
- **Noņemt šo QR:** publicēšanu un laiku var atcelt; kartīti var labot un publicēt no jauna, saņemtie darbi paliek.
- **Sagatavotās grupas:** kartītei iepriekš ieraksti grupas ar sagatavošanās un darba laiku; nodarbībā spied „Sākt”. Neizmantots kods tiek izmantots, citādi — jauns kods nākamajai grupai.
- **Skolēna skats:** laika simulācija (kā īstenībā / gaidīšana / darbs notiek / laiks beidzies), lai var pārbaudīt arī pēc īstā laika beigām; „Izlaist soli” pamācībā (tikai instruktora skatā).
- **Punktu nosaukumi:** S, KP1 … F; A, B, C …; 1, 2, 3 … vai savi (komatiem atdalīti). Redzami skolēnam, kartītē, rezultātos.
- **Pamācība:** norāde „Pieskaries kvadrātam” ar animētu roku kartes stūrī (ne uz mērķa); objekta punkta precizitāte stingrāka (pieņem tikai tieši centrā, „Tuvu, bet ne precīzi”), pareizais punkts iezīmējas ar krustiņu.
- **Skolēna forma:** „Sākt darbu” pa visu platumu; vārda/grupas bloks darba laikā sakļauts; noņemti „(nav obligāts)”. Kartīti var iesniegt arī nepilnu — pārskatā redzams, kas trūkst, iesniedzot jāapstiprina, pavelkot slīdni līdz galam.
- **Pārskats:** jauns saraksta skats dizainā (tukšie un kļūdainie lauki iezīmēti, „Labot” pie posma); „Papīra kartīte” — paraugs, kā tā izskatītos, rakstot ar roku.
- **Atbilžu aizsardzība:** aizmiglotajos laukos acs ikona; pieskaroties lauks atveras.
- **Lietotne telefonā:** ikona un nosaukums „RouteCheck”, pievienojot sākuma ekrānam (manifest, apple-touch-icon).

## 6.6.1
- Piemēros un paskaidrojumos vairs nav reāla instruktora vārda — tikai izdomāti piemēri („A. Kalns” = „Andris Kalns”).

## 6.6 — skaidra pārsūtīšana, rezultāti kolēģim, stili
- Jauna sadaļa **Pārsūtīšana** ar četrām skaidri atdalītām iespējām: „Uz savu citu ierīci” (viss uzdevums, abos virzienos dators ⇄ telefons), „Rezultātus citam instruktoram”, „Kartīti kolēģim (ar paroli)”, „Saņemt”. „Dati un kopija” paliek rezerves kopijai.
- **Rezultātus citam instruktoram:** atzīmē personas (ātri — „Atzīmēt pēc izvēlētā instruktora”), nodod ar QR + kodu vai failu. Kolēģis saņem tikai šos darbus, bez atslēgām; pēc nodošanas tos var dzēst pie sevis. Rezultātu darbā — poga „Nodot kolēģim”.
- Rezultātos „cits instr.” tagad redzams visiem darbiem, kur skolēna izvēlētais instruktors nesakrīt ar tavu profilu — arī agrāk saņemtajiem. Ja profila vārda nav, rezultātos ir norāde.
- Labots: koplietošanas izvēles pogas (radio) izskatījās salauztas.
- **Stili** (Iestatījumi → Izskats): pēc ierīces, kartes papīrs, grafīts, neitrāli tumšs, OLED melns un pielāgots — izvēlies fona krāsu, un virsmas, teksts un akcenti pielāgojas paši ar kontrastu ≥ 4,5. Augšējā poga pārslēdz stilus pēc kārtas; stils tiek ielādēts pirms lapas, bez mirgošanas.

## 6.5 — instruktora profils, pārbaude un kartītes koplietošana
- Jauna sadaļa **Iestatījumi** (arī ikona ar iniciāļiem augšā): instruktora vārds, uzvārds; pārbaude, kuru instruktoru izvēlējies skolēns; tēma; skaņas signāls skenējot; noklusējuma instruktoru saraksts jaunām kartītēm. Profils pāriet uz telefonu ar „Pārnest uz telefonu” — saņemot piedāvā „Tas esmu es” vai ļauj ierakstīt cita instruktora vārdu.
- Ja skolēns izvēlējies citu instruktoru, darbs netiek saglabāts, līdz instruktors izlemj: skenerī — jautājums „Pieņemt tomēr / Atcelt”, ielīmējot vai no faila — saraksts sadaļā „Saņemt darbus”. Salīdzina bez garumzīmēm un punktiem („A. Kalns” = „Andris Kalns” = „Kalns”).
- Pieņemtie darbi rezultātos ar atzīmi „cits instr.”, filtrā „Pieņemti no cita instruktora skolēniem” un CSV kolonnā.
- **Koplietot kartīti ar instruktoru** („Dati un kopija”): šifrēts ar paroli (PBKDF2 + AES-GCM), saite vai fails. Divi veidi: „Tikai kartīte” (kolēģis publicē ar savu QR un rezultātiem) vai „Kopīga nodarbība” (tas pats skolēnu QR, bez saņemtajiem darbiem). Atvērt var tikai RouteCheck ar paroli; nepareiza parole — skaidrs paziņojums.

## 6.4 — skolēna dati obligāti pirms darba, labojami pirms iesniegšanas
- Labots: ja skolēns nebija izvēlējies instruktoru un laiks beidzās, darbu nevarēja iesniegt (pārskatā nebija instruktora lauka). Tagad pārskatā pirms iesniegšanas vienmēr ir „Tavi dati” — vārds, grupa un instruktors —, ko var labot arī pēc laika beigām. Atbildes pēc laika beigām joprojām mainīt nevar.
- Gaidot kopīgo sākumu, skolēns aizpilda vārdu, grupu un instruktoru (grupa jau ierakstīta, ja to norādīja instruktors).
- Bez vārda, grupas un instruktora kartīte neatveras — arī pēc taimera sākuma redzams „Vispirms tavi dati” un poga „Sākt darbu”. Laiks tikmēr iet.
- Iesniedzot, nepareizi vai tukši dati tiek iezīmēti ar paskaidrojumu.

## 6.3 — rezultāts skolēna telefonā
- Rezultātos: **Rādīt rezultātu skolēnam** (darba skatā) un **Rezultāti skolēniem** (kopsavilkumā) atver pilnekrāna QR ar skolēna vārdu, pārslēgšanu pa darbiem un automātisku rādīšanu (ik pēc 6 s) projektoram.
- Skolēns noskenē QR ar to pašu telefonu un pārlūku, kurā pildīja kartīti, un redz: %, vērtējumu, punktus un — tikai posmiem ar kļūdām — kurš lauks ir nepareizs un aptuveni par cik (intervālā, bez virziena). Posmi bez kļūdām parādīti īsā sarakstā.
- Pareizās atbildes un skolēna paša ievadītās vērtības netiek rādītas, tāpēc skatu nevar izmantot kā atbilžu lapu nākamajai reizei.
- Kods ir šifrēts ar skolēna mēģinājuma atslēgu — cita skolēna telefons to neatver. Derīgs 20 minūtes, skolēna ierīcē netiek saglabāts, saite tiek noņemta no adreses joslas.

## 6.2 — jauns skeneris un pārskatāmāki rezultāti
- Skenēšana („Saņemt darbus” un „Saņemt no datora”) atveras pa visu ekrānu: liels kameras skats ar mērķa rāmi, skaidrs statuss („Notēmē skolēna QR rāmī”), saņemto darbu skaitītājs un pēdējo ierakstu saraksts. Poga „Beigt” vai Esc aizver kameru.
- Skaidrs signāls: pēc katra darba ekrāna vidū uz brīdi parādās liela zaļa atzīme ar vārdu, procentiem un vērtējumu; nederīgs kods — sarkans krusts ar paskaidrojumu; jau saņemts darbs — zila zīme. Rāmis iekrāsojas tajā pašā krāsā, skan signāls.
- Skeneris vairs neiesalst: kadru apstrādā pārmaiņus centra izgriezumā (≤640 px) un pazeminātā izšķirtspējā (≤960 px), nākamais kadrs tikai pēc iepriekšējā, un pauze pielāgojas ierīces ātrumam. Skenēšanas laikā ekrāns neaptumšojas. Ja ierīce atbalsta, ir poga „Lukturis”; ja sistēma kameru aptur, poga „Atsākt”.
- Pārzīmējot lapu, skeneris vairs netiek aizvērts (tas atrodas ārpus lapas satura).
- Rezultāti: liels lauks „Atrast personu” — meklē bez garumzīmēm („berzins” atrod „Bērziņš”) un iezīmē atrasto; kārtošana (vārds, jaunākie, augstākais/zemākais rezultāts, pārkāpumi).
- Rezultāti: kopsavilkums ar sadalījuma joslu (AP/DA/NA) un darbu sarakstu ar iniciāļiem, rezultāta joslu, vērtējumu un pārkāpumu atzīmēm. Datorā saraksts un darbs ir blakus, telefonā izvēlētais darbs atveras zem saraksta. Filtri telefonā ir sakļaujami. Drukājot paliek tabula.

## 6.1.2
- Labots: „Dati un kopija” → „Skenēt no datora” kamera aizvērās uzreiz pēc ieslēgšanas (lapa tika pārzīmēta, kas kameru aptur). Tagad kamera paliek ieslēgta, poga rāda „Apturēt kameru”, un kļūdas gadījumā parādās paziņojums.

## 6.1.1 — kamera iPhone
- Instruktora skenēšana telefonā: kamera vairs netiek pārtraukta. Cēlonis — trauksmes skaņas sagatavošana pie pieskāriena (iPhone skaņas sesija pārtrauca kameru). Tagad skaņa tiek sagatavota tikai skolēna darbā, un pirms kameras atvēršanas jebkura skaņa tiek apklusināta.
- Ja sistēma kameru tomēr aptur (zvans, cita lietotne), redzams paziņojums „Spied „Ieslēgt kameru” vēlreiz”, nevis klusa aizvēršanās.
- Skolēnam: atbloķēšanas QR skenēšanas laikā trauksme apklust (lai kamera strādā); ja kameru aizver, neatbloķējot, signāls atsākas.

## 6.1 — instruktora kalkulators blakus darbam
- Instruktoram datorā kalkulators atveras kā pārvietojams logs (velk aiz virsraksta joslas; vieta tiek atcerēta) vai, ar pogu virsrakstā, piestiprināts lapas labajā sānā. Kartīti var aizpildīt, kalkulatoru neaizverot; režīms tiek atcerēts.
- Cipari no tastatūras iet kalkulatorā tikai tad, ja fokuss ir kalkulatorā — kartītes lauki darbojas kā parasti; Esc aizver logu tikai no kalkulatora.
- Skolēnam un telefonā kalkulators paliek pa visu ekrānu.

## 6.0.1
- Pēc pamācības (un katrā pamācības solī) lapa sākas no augšas — darba forma vairs nav daļēji paslēpta zem augšējās joslas.
- Kad skolēns pirmo reizi aizpilda direkcijas leņķi, kalkulatora poga augšā mirgo un parādās paziņojums „Attālumam vari lietot kalkulatoru” ar pogu „Atvērt” (vienu reizi uzdevumā, pazūd pēc 9 s).

## 6.0 — skolēna skats kā īsta ierīce
- „Skolēna skats” tagad ir simulēta ierīce: pogas „Telefons” (390 × 844, iPhone rāmis ar statusa joslu un adreses joslu) un „Dators” (1280 × 800, pārlūka logs). Iekšā ir īstā skolēna lapa tieši tā, kā to redz skolēns — ar skolēna augšējo joslu, kalkulatoru, pamācību, formu un kājeni —, nevis sajaukta ar instruktora darba vidi. Ierīce mērogojas, lai ietilptu ekrānā. „Sākt no jauna” atiestata testu.
- Simulācijā testa darbs netiek saglabāts instruktora datos, iziešanas no lapas netiek skaitītas un signāls neskan.
- Labots: skolēna lapā datorā vairs nav tukšas kreisās kolonnas (instruktora sānjoslas vieta) — saturs ir centrā.

## 5.9.2 — dizaina pārbaude
- Skolēna formā blakus esošie lauki vienā līmenī arī tad, ja vienam ir papildu rinda (attālums ar mērogu).
- Instrukcija atjaunota: jauna kartīte, posmu pievienošana, aizmiglotas atbildes, grupa pie QR, posmu maiņa līdz pirmajam darbam.
- Vienots nosaukums „Jauna kartīte” arī sadaļā „Visi uzdevumi”; pārskatā „apguves līmenis (AP / DA / NA)” ar lielajiem burtiem.
- Pārbaudītas visas lapas datorā un telefonā abās tēmās.

## 5.9.1
- Skolēnam poga „Kalkulators” ar ikonu skaidri redzama augšējā joslā (apakšējā poga noņemta).
- Instruktora „Skolēna skatā” tukšo lauku paraugi (piem. 02318901) vairs netiek aizmigloti; attāluma laukam mērogs mazā rindā zem nosaukuma.
- Skolēniem tikai parastais kalkulators (bez mēroga pārrēķina un bez pogas „Mērogs” pie attāluma) — attālumus jāprot izrēķināt pašiem. Mērogs pie attāluma lauka joprojām redzams kā informācija.
- Instruktora mēroga pārrēķinā var ievadīt un saglabāt savus mērogus (piem., 1:20 000), tos izvēlēties un dzēst; saglabātie mērogi pieejami arī „Vērtēšana un laiks” → „Kartes mērogs”.

## 5.9 — kalkulators
- Iebūvēts kalkulators visā ekrānā skolēnam un instruktoram (poga augšējā joslā; skolēnam arī „Kalkulators” formas apakšā un „Mērogs” pie attāluma lauka). Lapa netiek pamesta, tāpēc tas nav incidents.
- Cilne „Kalkulators”: + − × ÷ %, iekavas, decimālkomats, ⌫, C; datorā strādā tastatūra (Enter, Esc). Aprēķins bez eval.
- Cilne „Mērogs”: izvēlas 1:10 000 / 1:25 000 / 1:50 000 / 1:100 000 (skolēnam automātiski uzdevuma mērogs) un pārrēķina mm vai cm kartē → m dabā un m dabā → mm kartē.
- Vēsture saglabājas šajā ierīcē (līdz 50 rindām); pieskaroties rindai, rezultātu var izmantot vēlreiz. Poga „Iziet” aizver kalkulatoru.

## 5.8 — attālums pēc kartes mēroga
- Attāluma pielaide vienmēr ir milimetros kartē (mēra ar lineālu) un kartes mērogā: izvēle 1:10 000, 1:25 000, 1:50 000, 1:100 000 vai cits. Rīks parāda pārrēķinu, piem., „1 cm kartē = 250 m dabā · 1 mm kartē = 25 m dabā” un „Pielaide: ±1 mm kartē = ±25 m dabā”.
- Režīms „metri dabā” noņemts; vecie iestatījumi automātiski pārrēķināti uz mm kartē.
- Pielaides sadalītas pa sadaļām (koordinātes, leņķis, attālums); koordinātu piemērs vairs nav pie attāluma.
- Skolēns redz kartes mērogu pie attāluma lauka: „Attālums dabā (m) · karte 1:25 000”.
- Atsevišķa posma pielaidē attālums — mm kartē.

## 5.7.1
- Poga „Jauna kartīte” vairs nepazūd, uzbraucot ar kursoru (gaišajā un tumšajā tēmā).

## 5.7 — skaidrāka kartīte un grupas
- Posmus var pievienot un dzēst arī pēc publicēšanas, kamēr neviens skolēns nav iesniedzis darbu un laiks nav sākts; QR tiek izveidots no jauna. Kad ar kodu jau strādā, redaktorā skaidrs paskaidrojums un „Izveidot kopiju”.
- Rindu pogas (+ ×) vienmēr redzamas arī šaurā ekrānā (piestiprinātas tabulas labajā malā); „Pievienot posmu” arī posmu kartes augšā.
- Poga „Jauna kartīte” augšējā joslā un redaktora galvenē.
- Grupa vairs nav kartītes daļa: to norāda, dodot uzdevuma QR („Kas pildīs — kurss vai grupa”), un skolēniem tā ir jau ierakstīta. Citai grupai — „Nākamā grupa” (jauns kods, rezultāti atsevišķi).
- „Rādīt uzdevuma QR” vienmēr pieejams — vajadzības gadījumā publicē automātiski.

## 5.6.1 — skolēna darbs nepazūd
- Atbildes saglabājas skolēna telefonā pēc katra cipara (kā līdz šim); atverot to pašu QR vai saiti vēlreiz tajā pašā pārlūkā, darbs turpinās ar paziņojumu „Tavs darbs atjaunots”.
- Jauns: saglabājas arī pamācības vieta un koordinātu uzdevums — pēc izmešanas nav jāsāk pamācība no sākuma.
- Ja QR noskenēts vēlreiz un darbs atvērts divās cilnēs, cilnes sinhronizējas, un vecā cilne vairs nevar pārrakstīt jaunākās atbildes.
- Pārlūkam tiek lūgta pastāvīga krātuve; brīdinājums, ja pārlūks neļauj saglabāt (privātais režīms) vai saite atvērta lietotnes iebūvētajā pārlūkā (ar pogu „Kopēt saiti”).
- Skolēna formā skaidrojums, kā atgriezties pie darba.

## 5.6 — projektoram drošāk un skaistāk
- Pilnekrāna QR pārveidots projektoram: kreisajā pusē uzdevuma nosaukums, grupa, laiks līdz sākumam / beigām un trīs soļi skolēniem, labajā — liels QR baltā kartē; fonā kartes tīkls; cadet.lv logo; poga „Aizvērt” stūrī. Vertikālā ekrānā QR augšā.
- Pareizās atbildes redaktorā pēc noklusējuma aizmiglotas (ekrāns var būt dublēts uz projektora): redzams tikai lauks, kuru rediģē. Poga „Rādīt atbildes” tās atklāj uz 2 minūtēm vai līdz aiziešanai no lapas. Aizmiglots arī instruktora „Skolēna skats” (tajā ir testa atbildes).

## 5.5.2
- Kājenē (arī skolēna skatā) izstrādātāja logo un uzraksts „Izstrādātājs: cadet.lv” ar saiti; logo krāsa pielāgojas gaišajai un tumšajai tēmai. Logo arī sadaļā „Par rīku”.

## 5.5.1
- Kartītes redaktorā katras kolonnas virsrakstā slēdzis „vērtē” / „nevērtē”: kolonnu var izslēgt arī tad, ja tajā ievadītas atbildes (piem., leģenda kā palīgs). Ieslēgta kolonna vērtē tikai aizpildītās šūnas. Tas pats slēdzis „Vērtēšana un laiks” → „Lauki”. Pēc darba sākuma mainīt nevar.

## 5.5 — darbu vākšana ar telefonu, rezultāti datorā
- Telefons var vākt darbus uzdevumam, kas izveidots datorā: ja uzdevuma šajā ierīcē nav, darbs netiek noraidīts, bet saglabāts šifrēts sadaļā „Pārsūtīt uz datoru”. Telefons darbu saturu neredz — atslēgas paliek datorā.
- Pārsūtīšana uz datoru trīs veidos: „Rādīt QR datoram” (telefons pēc kārtas rāda visu darbu QR; datorā „Ieslēgt kameru” tos uzņem, atkārtojumus izlaiž), „Sūtīt failu” (AirDrop, e-pasts, mākonis → datorā „Ielādēt failu”) un „Kopēt visus” (ielīmē datorā).
- Pārnešana no datora uz telefonu („Dati un kopija” → „Rādīt QR telefonam”): atvērtais uzdevums ar atslēgām, atbildēm un darbiem tiek šifrēts ar vienreizēju 6 ciparu kodu (derīgs 30 min) un parādīts kā QR daļu virkne; telefons „Saņemt no datora” → „Skenēt no datora” savāc daļas jebkurā secībā un pēc koda ievades turpina darbu (saņemt, vērtēt, atbloķēt). Rezerves variants — šifrēts fails. Esošais uzdevums telefonā tiek apvienots, nevis pārrakstīts.
- Datorā ielīmēšana un fails pieņem vairākus darbus uzreiz; sērijveida skenēšana vairs neatkārto „jau saņemts” vienam un tam pašam kodam.

## 5.4 — instruktors un filtri
- Jauns lauks „Instruktors”. Instruktors kartītes redaktorā var ievadīt instruktoru sarakstu (katrs savā rindā); tad skolēns izvēlas no izvēlnes vai izvēlas „Cits — ierakstīt”. Ja saraksta nav, skolēns ieraksta vārdu pats. Lauks ir obligāts. Saraksts tiek atcerēts jauniem uzdevumiem.
- Instruktors redzams rezultātu tabulā, darba detaļās, papīra kartītē un abos CSV.
- Rezultātos filtrs: grupa, instruktors, apguves līmenis un vārda meklēšana; kopsavilkums, tabula, pārslēgšana starp darbiem un CSV ņem vērā filtru.
- Uzdevumu sarakstā filtrs: grupa, instruktors un nosaukums.
- Saderība: vecāki uzdevumi un iesniegumi bez instruktora darbojas kā līdz šim.

## 5.3.5
- Koordinātu spēles animācijas atjaunotas drošā veidā (SVG <animate>, darbojas iPhone): sarkanā līnija izaug no apakšas, zilā no kreisās puses, ap atrasto šūnu izplešas aplis, kartei iedegas zaļa mala; cipari ielec pa vienam, ievades rinda un paziņojumi ieslīd. Animācija atskaņojas vienu reizi, ne katrā pārzīmēšanā.

## 5.3.4
- Koordinātu spēle: iPhone pārtrauktās līnijas salabotas (Safari kļūda ar līniju zīmēšanas animāciju — animācija noņemta); līnijas tuvinājumā paliek kvadrāta robežās.
- Objekts novietots precīzāk: tas vienmēr ir šūnas iekšpusē, apzīmējuma izmērs tuvinājumā ir šūnas daļa, un koordināšu punkts ir trīsstūra centrā.
- Pulsējošais aplis un mājiens bez CSS transformācijām un pārtrauktām līnijām (drošāk iPhone).

## 5.3.3
- Koordinātu spēlē cipari vairs neparādās paši: pēc pareizā pieskāriena skolēns nolasa izcelto līniju numurus un ieraksta X un Y (sajauktu secību un nepareizo daļu paskaidro).

## 5.3.2
- Koordinātu atkārtojums pārtaisīts par modernu tuvināšanas spēli: skolēns pieskaras šūnai ar objektu kilometra kvadrātā, tad 100 m daļā, tad 10 m daļā; pēc katra pareiza pieskāriena izceļas līnijas (X sarkana, Y zila), skolēns pats nolasa un ieraksta to numurus (X un Y; sajauktu secību atpazīst), tad cipari aizpildās un karte plūstoši tuvinās. Mūsdienīga vektorkartes izskata karte (mežs, ezers, upe, ceļš, augstumlīknes) gaišā un tumšā krāsā; kļūdas gadījumā norāde, kurā virzienā meklēt, pēc 2 kļūdām iezīmē pareizo šūnu; vibrācija telefonā.
- Objekta noteikšanas punkts: 9 apzīmējumi pārzīmēti pēc nodarbības slaidiem (ģeodēziskais punkts, bāka, bedre, dūmenis, vējdzirnavas, atsevišķs koks, vēja dzinējs, tornis, transformators).
- Skaņas signāls apturētam darbam: trauksme tagad sākas, kad skolēns atgriežas lapā (paslēptā lapā pārlūks skaņu neatskaņo), un rezerves skaņa caur <audio> elementu, ja iPhone apturējis WebAudio.

## 5.3 — koordinātu spēle, vienkāršāka vērtēšana
- Koordinātu spēles karte pārzīmēta kā topogrāfiskās kartes lapa: gaiša papīra mala ar skaitļiem (salasāma arī tumšajā režīmā), dubults rāmis, mežs, upe, augstumlīknes un ceļš neaizsedz objektu. Atrastajam kvadrātam izceļ līniju pa kreisi (sarkana) un zem (zila) un to numurus malā.
- Tuvinājumā lineāli kā koordināšu noteicējam: iedaļas cipars stāv uz līnijas; sarkano marķieri velk pa apakšējo lineālu, zilo pa kreiso. Kvadrāta līniju numuri stūros.
- Atsevišķa koka apzīmējumam skujas uz leju.
- Koordinātu atkārtojums pārveidots par interaktīvu spēli: skolēns pieskaras kvadrātam ar objektu un ieraksta 4 ciparus, tad tuvinātā kvadrātā velk sarkano un zilo līniju līdz iedaļām (6 cipari), tad koordināšu noteicējā (8 cipari), un beigās pieskaras pareizajam apzīmējuma noteikšanas punktam. Darbojas ar pirkstu, peli un tastatūras bultiņām; karte gaišā un tumšā režīmā.
- Vērtē tikai ievadīto: lauks tiek vērtēts, ja instruktors tajā ievadījis pareizo atbildi; tukša šūna netiek vērtēta un nedod punktus. Kolonnas galvenē redzams „vērtē” / „nevērtē”. Atzīmju rūtiņas noņemtas.
- Redaktorā zaļa „+” un sarkana „×” poga katrā rindā, apakšā „Dzēst visu” ar apstiprinājumu.
- Versija 5.3, lai telefoni ielādētu jaunos failus.
- 59 automatizēti testi.

## 5.2.1
- Publicēta uzdevuma iestatījumus (godīga izpilde, skaņas signāls, koordinātu atkārtojums, iziešanas, laiks) var mainīt, kamēr nav sākts laiks un nav saņemts neviens darbs; QR atjaunojas automātiski. Pēc tam — paskaidrojums un „Izveidot kopiju”.
- Skaņas signāls vairs netiek pieminēts skolēna noteikumos.
- 56 automatizēti testi.

## 5.2 — koordinātu atkārtojums, dizaina labojumi
- Pamācības beigās interaktīvs koordinātu atkārtojums pēc nodarbības „Topogrāfija: koordinātes”: 4 ciparu (kvadrāts), 6 ciparu (10 daļas), 8 ciparu (palielinājums ar 10 iedaļām) koordinātes un objekta noteikšanas punkts. Katram skolēnam savi nejauši vingrinājumi, kļūdas paziņojums nosauc nepareizo daļu, pēc 2 kļūdām var atvērt risinājumu ar zīmējumu. Instruktors to var izslēgt.
- Pamācības soļu secība: sākums, leņķis un attālums, iesniegšana, atkārtojums, noteikumi.
- Skolēna skatā lauki kartītēs. Distance vienā rindā ar ritināšanu uz sāniem: aktīvais posms automātiski vidū, malās izbalēšana un bultiņas rāda, ka ir vēl punkti.
- Datora nobīdes: sānjoslas līnija visā augstumā, vienāda vērtēšanas bloku struktūra, apguves līmeņi vienā rindā, piezīmes bez īsas līnijas.
- Skaņas signāls apturētam darbam: trauksme (3 divu toņu signāli, vibrācija Android) un maigi pīkstieni ik pēc 2,5 s līdz atbloķēšanai, lai instruktors to pamana klasē. Instruktors var izslēgt.
- Versijas zīme failu adresēs (`?v=5.2`), lai pārlūks pēc atjauninājuma ielādē jauno kodu.
- 55 automatizēti testi.

## 5.0 — jauns dizains, kopīgs laiks, vērtēšana
- Pilnīgi jauns dizains: gaišā un tumšā tēma (automātiski pēc ierīces vai pārslēdzama), Barlow un IBM Plex Mono fonti (lokāli), lieli skārienlauki, sānu izvēlne datorā un apakšējā josla telefonā, uzdevumu pārslēgšana augšējā joslā.
- Skolēna skats telefonam: viens posms ekrānā, distances josla (S trīsstūris, KP apļi, F dubultais aplis), fiksētas pogas apakšā, „Tālāk” tastatūrā pārvieto uz nākamo lauku.
- iPhone vairs nepalielina lapu, ieejot ievades laukos (visi lauki ≥16 px).
- Kopīgs grupas laiks pēc pasaules pulksteņa (servera Date galvene): sagatavošanās laiks, sākums apaļā minūtē, kopīgas beigas; gaidīšanas ekrāns; pēc beigām kodu nevar sākt. „Nākamā grupa” — jauns kods un laiks ar vienu klikšķi.
- Vērtēšana: apguves līmenis AP/DA/NA ar instruktora procentu robežām, 10 ballu skala ar maināmiem sliekšņiem, abi vai tikai procenti. Punkti katram laukam un daļēji punkti atbildei pielaidē.
- Rezultātos un CSV: punkti, procenti, vērtējums, darba laiks, nokavējums, pārkāpumi.
- Godīga izpilde: ūdenszīme ar skolēna vārdu, darba kodu un laiku; satura paslēpšana, kad lapa nav aktīva; ekrānuzņēmuma taustiņu (PrintScreen, Win/Cmd+Shift+S/3/4/5) reģistrēšana datorā; pilnekrāns Android/datorā; informatīvie notikumi atdalīti no pārkāpumiem.
- QR pilnekrāna režīms projektoram ar lielu laika atskaiti.
- Sadaļa „Par rīku” un izstrādātāja informācija (CADET.LV).
- Ievades validācija: laukos var ierakstīt tikai atļautās zīmes un garumu; pēc lauka atstāšanas redzams precīzs kļūdas teksts; posmi ar kļūdām iezīmēti distances joslā; pirms pārskata pārbauda visu kartīti, vārdu un grupu.
- Iziešana no darba lapas: instruktors nosaka atļauto skaitu (noklusējums 3, 0 — neskaita); skolēns redz brīdinājumu, pēc pēdējās reizes darbs tiek apturēts. Iziešana īsāka par 1 s netiek skaitīta, lapas aizvēršana vai pārlāde darba vidū tiek skaitīta; ekrāns darba laikā netiek izslēgts.
- Žesti: „atpakaļ” žests darba laikā neizved no lapas, atslēgta nejauša atsvaidzināšana, elastīgā ritināšana un dubultskāriena tālummaiņa.
- Kartītes redaktors: posmu skaitu var ierakstīt, katram posmam pogas „ievietot” un „dzēst”, „Notīrīt atbildes”, parauga ielāde ar apstiprinājumu, platākas teksta kolonnas.
- Pamācības koordinātu vingrinājums: katram skolēnam savs nejaušs X un Y, bez gatavas atbildes, ko pārrakstīt; kļūdas paziņojums par sajauktu secību. Noņemta mulsinošā priekšskatījuma tabula.
- Instruktora testa skats nepublicētam uzdevumam: uzreiz testa rezultāts, pārkāpumu var atbloķēt ar pogu, uzdevums netiek publicēts automātiski. Skolēnam poga „Izveidot QR vēlreiz”.
- Labots darbs pēc iesniegšanas aizstāj iepriekšējo versiju (agrāk tika klusi atmests kā dublikāts); rezultātos atzīme „labots”.
- Instrukcija pašā rīkā (sadaļa „Instrukcija”); no „Par rīku” noņemts autors un GitHub saites.
- AGENTS.md pārrakstīts atbilstoši produktam.
- Telefona dizains: pārskata pogas blakus, AP/DA/NA josla pilnā platumā, rezultātu tabula telefonā rāda tikai svarīgāko, īsāki lauku nosaukumi redaktorā.
- 50 automatizēti testi.

## 4.0 — lietošanai gatavs rīks
- Instruktora darba vide saglabājas pārlūkā: vairāki uzdevumi, katram savas atslēgas, atbildes, pielaides, rezultāti un incidenti. Lapas pārlāde neko nezaudē.
- Rezerves kopijas fails (eksports/imports), datu pārnešana uz citu ierīci, visu datu dzēšana.
- Demo dati noņemti; jauns uzdevums sākas tukšs, parauga maršrutu var ielādēt ar pogu.
- Publicēšana pārbauda pareizās atbildes; atkārtota QR rādīšana saglabā to pašu uzdevuma ID (izdalītie QR paliek derīgi). Pēc publicēšanas struktūra ir fiksēta; var izveidot kopiju.
- Jauns šifrēšanas formāts: ECDH P-256 + HKDF + AES-GCM, saspiešana ar deflate-raw, īsāki ID. Uzdevuma QR: versija 26 → 16, iesnieguma QR: 27 → 19 (11 posmi).
- QR skeneris visos pārlūkos (jsQR rezerve), instruktora sērijveida skenēšana ar skaņas signālu, automātiska iesnieguma piesaiste pareizajam uzdevumam.
- Rezultāti: kopsavilkuma tabula, CSV eksports (kopsavilkums un detalizēts, Excel LV formāts), druka, darba dzēšana.
- Skolēna atbildes saglabājas telefonā; iesnieguma QR redzams arī pēc pārlādes.
- Instrukcija instruktoram (docs/INSTRUKCIJA.md), atjaunināta drošības dokumentācija.
- 33 automatizēti testi; pilna plūsma pārbaudīta Chrome ar viltotu kameru (jsQR ceļš).

## 3.4 — projekta strukturēšana
- 3.3 HTML sadalīts atsevišķos dizaina, stāvokļa, vērtēšanas, šifrēšanas, QR, drošības un UI failos.
- Saglabāta klasisko skriptu ielāde bez būvēšanas procesa.
- Pievienota vietnes ikona, README, AGENTS, drošības un testēšanas dokumentācija.
- Pievienota automātiska testu palaišana GitHub Actions.
- Skaitlisko lauku pārbaude noraida nederīgu formātu, negatīvas atskaites vērtības un leņķus ārpus diapazona.
- Nederīga publiska uzdevuma saite vairs neatver instruktora skatu kļūdas gadījumā.
- 21 automatizēta pārbaude sekmīga imitētā DOM vidē. Pārlūkprogrammas navigāciju bloķēja testēšanas vides politika; fiziska QR skenēšana nav pārbaudīta.

## 3.3
- Atbloķēšanas atļauja ar QR, saglabātas atbildes, pārkārtota mobilā navigācija.

## 3.2
- Tūlītējs bloķējums, šifrēts incidenta QR, instruktora incidentu žurnāls.

## 3.1
- Interaktīva obligāta pamācība.

## 3.0
- Koordinātu pielaides katrai asij, kartes mēroga aprēķins, papīra kartītes priekšskatījums, QR un šifrēšanas prototips.
