# RouteMaster V5.12.2 / Apps Script V9 — nodošana Claude
Datums: 2026-12-20. Iepriekšējais audita labojums: V5.12.1/V8, commit 765063a397f0a790355d07f63ea1821208d65577.

## Reālais novērojums
V8 reālā attālinātā testa individuālā saite tika pieņemta, darbs iesniegts, bet dalībnieks redzēja kopīgās saites taimeri. Vadītāja Google Sheets `sessions` rindā F (koda SHA-256) bija tukša, I = received. Tas pierāda, ka sesija tika reģistrēta kā kopīgā. V8 `sessionOpen` noteica piekļuves veidu tikai no netukša `meta.codes`; ja saraksta nebija, ignorēja iesniegto kodu. Precīzs iemesls, kāpēc konkrētajā produkcijas reģistrācijā trūka saraksta, nav pierādīts. RouteCards atsevišķi asinhroni publicēja saiti un nosūtīja vērtēšanas datus, bez saites kopēšanas sasaistes ar servera apstiprinājumu.

## V9 izmaiņas
- `grade.key` pieprasa nepārprotamu `meta.access` (shared/codes), veselu vietu skaitu 1–300 un individuālajai piekļuvei tieši tik unikālu derīgu SHA-256 jaucējvērtību, cik vietu. Shared režīmā kodu nav. Nederīga konfigurācija netiek saglabāta.
- Vienas publikācijas piekļuves režīms, vietu skaits un kodu saraksts ir nemaināmi. Vecās publikācijas nav klusi konvertējamas. Ja jāmaina piekļuve, jāsāk jauns uzdevums. Servera apstiprinājums satur version/access/codeCount/seats.
- `session.open` noraida nereģistrētu/legacy politiku, trūkstošu/nepareizu/izmantotu individuālo kodu, kā arī jebkuru personīgo kodu kopīgā režīmā. Incidenti: access-not-ready, access-mode, code-required u.c.; Master rāda saprotamus nosaukumus. Individuālās sesijas F kolonnā ir koda jaucējvērtība; kopīgās sesijas F ir tukša.
- RouteCards fiksē publikācijas piekļuvi/vietas/feedback (am/as/af), pirms asinhronā pieprasījuma fiksē uzdevumu un vērtēšanas datu momentuzņēmumu. Saites un kopēšanas pogas paslēptas līdz precīzam V9 apstiprinājumam. Lokālais vecais grade-key marķieris vairs nav pierādījums; pēc lapas atvēršanas pārreģistrē / saņem svaigu apstiprinājumu. Ja neizdodas, parāda kļūdu un atkārtošanu.
- RouteWrite personīgo kodu saglabā konkrētās uzdevuma saites hash un cilnes kontekstā, nevis globālā lokālā atslēgā. Īso saišu pārveidošanā pārnes kodu; ielīmētā īsā saitē saglabā k. Jauna darba sākšana bez servera sesijas vai ar vecu servera atbildi vairs neturpinās. Klātienes QR plūsma netiek mainīta.
- Saglabā V8 sesijas iesniegumam, idempotenci, termiņu, īpašnieka pārbaudi, kopsavilkuma embargo kopīgajām saitēm un atlikušo laiku. Individuālās saites: īsais kopsavilkums uzreiz; detalizētais atbilstoši vadītāja iestatījumam. Dalībniekiem nav kontu.
- Nekādi dzīvie uzdevuma kodi, dalībnieku atbildes, servera atslēgas vai attēli nav iekļauti repo.

## Testi
- Lokāli `node tests/apps-script.cjs` — zaļš. V8 pārbaudes saglabātas; V9 pārbauda nepilnu, dublētu, nederīgu kodu sarakstu, piekļuves pretrunu, nepareizu režīmu, legacy bez režīma, nemaināmu politiku, apstiprinājumu un sesijas F kolonnu.
- `tests/v5120-flow.cjs` papildināts: simulētajā Apps Script aiztur grade.key, pārbauda, ka nav kopēšanas pogu līdz apstiprinājumam; pēc tam pārbauda F, individuālo kopsavilkumu, atkārtotu kodu, Master incidentu. Pilnais pārlūka E2E šajā izmaiņā jāpalaiž pēc būvējuma. Servera izvietojumu autors veic manuāli; dzīvais V9 vēl nav verificēts.
- Ieteikums Claude: pēc V9 izvietošanas veikt dzīvo testu jaunā individuālā grupā ar 30 vietām un jaunā kopīgā grupā ar termiņu. Pārbaudīt klātieni, bezsaisti pēc darba sākuma, labošanas atļauju, citu cilni/ierīci, ielīmētu saiti, pārlādi, group.end un taimeri. Neizmantot iepriekšējās testu saites.

## Izvietošana un robežas
Sk. APPS-SCRIPT.md V9. Atkārtoti palaist install, izvietot jaunu versiju ar to pašu URL. Nedzēst esošās tabulas, nelabot F manuāli. Vecās sesijas netiek pārrakstītas; veco saiti jauniem mēģinājumiem aizstāj ar jaunu publikāciju. E2E šifrētais darbs joprojām pārbaudāms tikai Master pusē. Anonīmā kopīgā saite nevar pārbaudīt cilvēka identitāti; individuālās saites var tikt pārsūtītas citai personai, ja tās nav izmantotas. Tūlītēji detalizēti rezultāti jāieslēdz tikai apzināti.

## Master iestatījumu pārskatīšana (V5.12.2 UI revīzija 1)
2026-12-20: pēc vadītāja ierosinājuma Master aktivitātes attālinātajiem iestatījumiem pievienots dinamiskais bloks, kas apraksta saites, vietas, darba sākšanu, termiņu, īso/detalizēto kopsavilkumu, uzraudzību, labošanas atļauju, gala apstiprinājumu un izvēlētās saziņas nosacījumus. Brīdina par identitātes neapstiprināšanu; tūlītējam detalizētam rezultātam individuālajā režīmā iesaka gaidīt grupas beigas pārbaudes darbā.
- Kopīgajā režīmā «uzreiz» detalizētajam kopsavilkumam vairs nav izvēlams; tiek lietots «pēc grupas beigām», kas atbilst jau esošajam V9 embargo. «Pēc vadītāja atļaujas» saglabāts.
- Attālinātās konfigurācijas saglabāšanai jāatzīmē iepazīšanās; izmaiņas atiestata ķeksīti. Nesaglabātas izmaiņas aiztur kartītes atvēršanu / grupas un kartītes piešķiršanu tajā pašā aktivitātes lapā. Iepriekš saglabātu konfigurāciju var lietot bez liekas atkārtotas apstiprināšanas, ja to nemaina. Klātiene nav bloķēta.
- Apps Script V9 nav mainīts. Master entry.js/master.css cache-bust: 5.12.2-ui1. Avoti apps/master/ un publicētās saknes kopijas atjaunoti kopā.
- Testi: node tests/activity-plan-unit.cjs — sekmīgs; tests/activity-plan.cjs paredzēts Chromium DOM/390px pārbaudei, šajā vidē Chromium binārais fails nebija pieejams. Attālināto browser-flow testos pievienots confirmPlan ķeksītis. Pilnais E2E jāpalaiž vidē ar Chromium.

## RouteCards statusa precizējumi (UI revīzija 2)
Pēc test11 vadītāja jautājuma noņemts novecojis toast. Piekļuves reģistrēšanas, kļūdas un apstiprināto saišu skaita paziņojumi redzami tieši remote-give blokā; tikai apstiprinātām saitēm ir kopēšanas pogas. Attālinātas grupas statusā norādīts termiņš (ja iestatīts) un katra dalībnieka darba ilgums, nevis klātienes kopējais pulkstenis. Servera V9 kods nav mainīts. Browser-flow testā pievienotas statusa pārbaudes; pilnais E2E jāpalaiž vidē ar Chromium.
