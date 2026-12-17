# Drošība un ierobežojumi (5.0)

## Kas ir aizsargāts

- **Uzdevuma QR** nesatur pareizās atbildes, izņemot laukus, ko nodarbību vadītājs atzīmējis kā „dots izglītojamajam”.
- **Iesniegumi un incidenti** ir šifrēti ar ECDH P-256 (vienreizēja izglītojamā atslēga) + HKDF-SHA-256 + AES-GCM-256. Atšifrēt tos var tikai ar uzdevuma privāto atslēgu, kas glabājas nodarbību vadītāja pārlūkā vai rezerves kopijā. Telefons, kas pārsūta saiti, saturu nolasīt nevar.
- **Atbloķēšanas QR** ir parakstīts ar ECDSA P-256. Tas ir piesaistīts konkrētam uzdevumam, mēģinājumam un incidentam un ir derīgs 15 minūtes.
- Rīks ir statiska lapa. Dati netiek sūtīti nevienam serverim; GitHub Pages piegādā tikai programmas kodu.

## Zināmie ierobežojumi

- **Glabāšana:** nodarbību vadītāja dati (arī privātās atslēgas) glabājas pārlūka localStorage nešifrēti. Ikviens, kam ir piekļuve šim pārlūka profilam, var tos redzēt. Tāpēc ieteicams lietot personīgu ierīci vai pēc darba notīrīt datus.
- **Datu zudums:** ja pārlūka dati tiek izdzēsti, darba vide pazūd. Vienīgā rezerve ir lejupielādētais kopijas fails. Rīks atgādina par rezerves kopiju, ja tā nav veikta vai ir vecāka par 7 dienām.
- **Kopīgs origin:** visi `cadet-tools.github.io` projekti dala vienu origin. Atslēgas ir nodalītas ar prefiksu `routecheck:`, bet cits šī origin projekts tehniski varētu tās nolasīt. Pilnīgai izolācijai rīku var izvietot atsevišķā domēnā.
- **Iesniedzēja identitāte netiek pārbaudīta.** Vārdu ievada izglītojamais pats; publiskā atslēga neautentificē iesniedzēju.
- **Ekrānuzņēmumi.** Parastam tīmekļa saturam nav uzticamas ekrānuzņēmuma noteikšanas vai bloķēšanas saskarnes. Operētājsistēma var izlaist DRM aizsargātu video no ekrāna tveršanas. Šī aizsardzība attiecas uz video atskaņošanas slāni. Rīks dara to, kas tīmeklī iespējams: ūdenszīme ar izglītojamā vārdu, grupu, darba kodu un laiku pāri visam darbam (noplūdušu attēlu var izsekot), satura paslēpšana, kad lapa nav aktīva, teksta atlases un ilgās piespiešanas izvēlnes atslēgšana, datora ekrānuzņēmuma taustiņu reģistrēšana (darbojas tikai tad, ja pārlūks taustiņu saņem; macOS un Windows to bieži pārtver), pilnekrāns Android/datorā.
- **Iziešanas skaitīšana** balstās uz pārlūka `visibilitychange` notikumu. Tā skaita arī nejaušas iziešanas (zvans, ekrāna bloķēšana, ja ierīce neatbalsta Wake Lock — iPhone līdz iOS 16.4). Nodarbību vadītājs izvērtē un var atļaut turpināt.
- **Skaņas signāls** apturētam darbam darbojas tikai pēc tam, kad izglītojamais lapai ir pieskāries (pārlūku noteikums), un var neskanēt, ja telefons ir pilnībā noklusināts vai skaļums ir 0.
- **Godīgas izpildes režīms** ir atturēšanas līdzeklis. Pārlūks nevar uzticami konstatēt ekrānuzņēmumus vai otru ierīci. Bloķējumu var apiet, notīrot pārlūka datus vai atverot uzdevumu citā pārlūkā. Nodarbību vadītājs izvērtē notikumus, un automātisks notikums nav pierādījums.
- **Laiks.** Grupas sākums un beigas tiek rēķināti pēc servera pulksteņa (HTTP Date galvene), tāpēc nepareizs telefona pulkstenis tos neietekmē. Ja servera laiku nolasīt neizdodas (bez interneta), izmanto ierīces pulksteni. Notikumu laika zīmogi žurnālā nāk no izglītojamā ierīces. Tehniski prasmīgs izglītojamais var mainīt lapas kodu savā pārlūkā un apiet laika ierobežojumu; iesniegumā redzams darba laiks un nokavējums.
- **Rezerves kopijas fails** satur privātās atslēgas un personas datus (vārdus, rezultātus). Glabā to drošā vietā un nepublicē GitHub.

## Datu formātu migrācija 3.4 → 4.0

3.4 versijā atslēgas pastāvēja tikai atvērtās lapas atmiņā, tāpēc saglabātu 3.4 datu nav. 4.0 izmanto jaunu kodu formātu (ECDH, saspiešana). Vecie 3.4 uzdevuma un iesnieguma QR tiek atpazīti, un rīks parāda paziņojumu, ka vajag jaunu QR. Izglītojamā bloķējuma ieraksta atslēga `rc32-lock-<uzdevums>` ir saglabāta nemainīta.

## Pirms lietošanas iestādē

Rīks apstrādā izglītojamo vārdus un rezultātus. Iestādei jāizvērtē, vai tas atbilst tās datu aizsardzības prasībām (mērķis, glabāšanas termiņš, kur glabājas rezerves kopijas).
