# Route saimes produkta koncepcija (dzīvs dokuments)

Atjaunots 2026-12-26. Šis ir gala produkta mērķis, nevis apgalvojums, ka visas funkcijas jau darbojas. Dokumentu papildina pēc ar lietotāju saskaņotām izmaiņām. Konkrēto stāvokli un nākamos uzdevumus skata [darbu žurnālā](WORK-LOG.md), tehniskos līgumus — [arhitektūrā](ARCHITECTURE.md). Moduļu izstrādes secība un lēmumi ir tikai [attīstības plānā](ROUTE-ROADMAP.md).

## 1. Vīzija un auditorija
Route ir neatkarīga platforma. Virtual Compass V1 un V2 ir tās iestrāžu avoti; Misija un VK2 ir atsevišķi projekti, no kuriem pārņem tikai atlasītas funkcijas.

**RouteMaster ir vienota topogrāfijas un orientēšanās apmācību pārvaldības platforma**, nevis tikai maršruta kartīšu pārbaudes rīks vai atsevišķu rīku katalogs. Nākotnē tā nodrošinās pilnu apmācību ciklu:

1. teorijas apguvi un demonstrēšanu uz tāfeles (RouteDemo, kopīga mācību bibliotēka);
2. patstāvīgus interaktīvus treniņus (RouteLab, RouteTools);
3. instruktora un pedagoga vadītus uzdevumus (RouteCards + RouteWrite + RouteCheck);
4. zināšanu un prasmju pārbaudes;
5. praktisko orientēšanos apvidū (RouteMap, RouteGo, RouteAction, plānotā dalībnieka vide RoutePlay);
6. automatizētu vērtēšanu;
7. individuālo prasmju attīstības uzskaiti;
8. kompleksas apmācību programmas ar vairākiem saistītiem moduļiem. Piemēram, dalībnieks sagatavo maršruta kartīti RouteWrite, izmanto RouteTools kompasu un koordinātu noteicēju, pēc tam izpilda RouteGo trasi pēc atsevišķiem punktiem vai savas kartītes.

**Master** ir centrālā vadības vide, kurā apvieno RouteCards, RouteWrite, RouteCheck, RouteMap, RouteTools, RouteDemo, RouteLab, RouteGo, RouteAction, RoutePlay un nākotnes moduļus. Katru moduli joprojām var lietot arī patstāvīgi. Darbs notiek klātienē un attālināti.

**Mērķauditorija** nav tikai Jaunsardze un VAM. Tās ir arī skolas un pedagogi, skauti, orientēšanās klubi, rekreācijas organizācijas un vispārējā topogrāfijas apmācība NBS, kā arī individuāli dalībnieki. Organizācija izvēlas tikai vajadzīgos rīkus. RouteMaster nav obligāts, lai patstāvīgi lietotu kāda moduļa funkciju.

Gala produkts ir vienota platforma ar reālu darbplūsmu un kopīgām lomām, nevis saites uz nesaistītām lapām. Pārlūka rīki strādā lokāli vai bez interneta savas funkcijas ietvaros. Vairāku ierīču un organizāciju režīmam vajag atsevišķi projektētu datu un piekļuves slāni.

**Princips:** jaunos moduļus nesteidz vienlaikus. Vispirms jābūt stabilam esošās sistēmas pamatam: kartīte → publicēšana → izpilde → saņemšana → vērtēšana → rezultāti → apstiprināšana, viss vienā vadītāja darba vidē.

## 2. Moduļi un atbildība

| Rīks | Atbildība | Vadītāja darbība | Dalībnieka darbība |
|---|---|---|---|
| RouteMaster | Vadības centrs: aktivitātes, grupas, lietotāji, piešķīrumi, darba plūsma, nosūtīšana/saņemšana, statusi, incidenti, rezultāti, atkārtoti mēģinājumi, simulācijas un kopsavilkumi | Izveido aktivitāti, atlasa moduli un grupu, piešķir, publicē, seko līdzi un apstiprina gala rezultātus | Dalībniekam nav vajadzīgs Master; saņem konkrētu tiešo uzdevuma saiti/kodu |
| RouteCards | Maršruta kartīšu sagatavošana: pareizās atbildes, pielaides, vērtēšanas kritēriji, laiks, uzdevuma QR, kartīšu incidentu un atļauju apstrāde | Izveido/rediģē kartīti, pārbauda konfigurāciju, sagatavo publicēšanai, piešķir atļaujas | Izpilda kartīti RouteWrite, nevis Cards |
| RouteWrite | Dalībnieku atbilžu ievade, saglabāšana, iesniegšana un sava rezultāta apskate; sākumā kartītes, vēlāk kartes lasīšanas un aprēķinu uzdevumi | Testē izolētā simulācijā; nepilda vadības funkcijas | Atver piešķīrumu, ievada atbildes, iesniedz un saņem savu rezultātu |
| RouteCheck | Specializēta iesniegumu saņemšana/skenēšana, pārbaude, pielaides, rezultāti, pārkārtojumu salīdzināšana | Pārbauda iesniegumus un nodod novērtējumu Master; incidentu kompleksi pieprasījumi nododami Cards | Saņem savu atgriezenisko saiti tiešajā saitē, ne vadības panelī |
| RouteGo | Fiziskā orientēšanās: maršruti, kontrolpunkti, secība, noteikumi un ierašanās fiksēšana | Rediģē maršrutu, izvēlas fiksēšanas metodi, izmēģina pirms pasākuma | Atver maršrutu telefonā, atrod punktus un fiksē paveikto |
| RoutePlay (plānots) | Dalībnieka praktiskā izpilde: orientēšanās un Action darbības | Izdod praktisko aktivitāti no RouteMaster/Go/Action | Izpilda telefonā, iesniedz rezultātu |
| RouteLab | Interaktīvi treniņi: virtuālais kompass, virzieni, kartes orientēšana un mērījumi | Izvēlas/konfigurē scenāriju, piešķir vingrinājumu | Patstāvīgi trenējas vai izpilda piešķirto vingrinājumu |
| RouteTools | Kompass, koordinātu noteicējs, lineāls, transportieris, kalkulatori; viena loģika visos moduļos | Lieto brīvi vai atļauj uzdevumā | Lieto atļautos rīkus |
| RouteDemo | Interaktīvā tāfele un projektors: V2 tāfele, teorija, demonstrācijas | Vada stundu bez obligātas aktivitātes vai konta | Vēro; pats trenējas RouteLab |
| RouteAction | Jautājums, darbība vai stāsta solis pēc ierašanās vai cita notikuma | Sagatavo uzdevumu un vērtēšanu | Atbild RouteGo vai RouteLab laikā |

**RouteWrite** ir viena dalībnieka rakstisko uzdevumu vide ar vairākiem specializētiem paneļiem (maršruta kartīte, kartes lasīšana, aprēķini u.c.). Atvērtā piešķīruma tips izvēlas paneli automātiski: dalībniekam nav jāpārlēkā starp rīkiem. Esošā kartītes paneļa izpildi un uzvedību saglabā.

**RouteMap Studio** ir kopīgs kartes, punktu un maršrutu redaktors ar druku. No kartē atzīmētiem punktiem tas aprēķina koordinātas, attālumus un leņķus un nodod tos RouteCards kartītei. Tas nav obligāts: kartīti var veidot arī bez kartes. RouteGo izmantos to pašu karti un punktus. Līgums: [MAP-INTEGRATION.md](MAP-INTEGRATION.md).

Vadītājs sagatavo, konfigurē un publicē vienā RouteCards darba vidē; no atvērtās kartītes tieši pāriet uz tās saņemšanu/pārbaudi, nevis atgriežas katalogā. RouteCheck parāda tās pašas kartītes aktuālo vērtēšanas redakciju un tiešu atgriešanos pie uzdevuma/atļaujām. Master rāda dzīves ciklu un gala statusu.

RouteTools, RouteDemo, RouteGo, RouteLab un RouteAction ir plāns, nevis aktīvi rīki: [ROUTEDEMO-ROUTETOOLS.md](ROUTEDEMO-ROUTETOOLS.md), [ROUTEGO-ROUTELAB.md](ROUTEGO-ROUTELAB.md). Citus uzdevumu veidus var pievienot, neaizstājot esošos moduļus.

## 3. Divi darba režīmi
- Pārvaldītais: Master nosūta moduļa kontekstu (aktivitāte, grupa, piešķīrums, atļautā darbība), modulis apstrādā un nodod rezultātu Master. Autoritatīvs gala statuss/pārskats Master; specifiskā rediģēšana un vērtēšana moduļos. Atgriešanās atjauno kontekstu.
- Patstāvīgais: vadītājs var izmantot konkrēto rīku bez aktivitātes vai grupas Master. Dati neiekļūst svešā aktivitātē automātiski. Ja vēlas importēt, jābūt skaidrai izvēlei un pārbaudei.
- Dalībnieks atver tiešo uzdevuma QR/saiti ar konkrētu atļauju; nerāda vadītāja izvēlnes un citus dalībniekus. Publicētā uzdevuma saite nedrīkst ietvert privātās pārbaudes atslēgas vai pareizās atbildes, izņemot apzināti publiskus treniņus.

## 4. Tipiska darbplūsma
1. Vadītājs Master izveido aktivitāti un grupu, pievieno dalībniekus (ar iespēju anonīmiem kodiem, ja nav vajadzīgi personas dati).
2. Atlasa uzdevuma veidu un kontekstā atver Cards, Go, Lab vai nākamo autorēšanas moduli.
3. Modulis saglabā uzdevuma konfigurāciju; Master to piešķir, publicē, ģenerē tiešo dalībnieka saiti/QR un rāda statusu.
4. Dalībnieks izpilda uzdevumu savā modulī. Rezultāts nonāk saņemšanas plūsmā (sākumā QR/datu nodošana, nākotnē droša sinhronizācija).
5. Master identificē uzdevuma tipu un autorizēto saņēmēju; nepieciešamajā modulī veic detalizētu pārbaudi. Dublikātus un neatbilstošu grupu noraida, nevis klusi pārsaista.
6. Vadītājs izskata incidentus/atļaujas, apstiprina rezultātu, vajadzības gadījumā piešķir atkārtotu mēģinājumu esošajā grupā. Saglabā pirmreizējo un atkārtoto rezultātu vēsturi.
7. Master rāda pārskatu un eksportu; specializētie moduļi saglabā detalizētu informāciju. Dalībnieks redz tikai savu atļauto rezultātu.

Piemēri: skolotājs lieto Cards+Write+Check; orientēšanās pasākumā vadītājs lieto Go, neizmantojot kartītes; indivīds lieto Lab patstāvīgi. Master var apvienot vairākus uzdevumus vienā aktivitātē.

## 5. Kopējais datu un tiesību modelis (projektēšanas mērķis)
Aktivitāte, grupa, dalībnieks, uzdevuma definīcija un versija, piešķīrums, iesniegums/mēģinājums, novērtējums, incidents, atļauja, atkārtots mēģinājums un rezultāta statuss. Datu identifikatori ir stabili; saites ar konkrētu aktivitāti/grupu/uzdevumu jāvalidē. Integrācijām nepieciešams versēts līgums, kontrolēta migrācija, dublikātu aizsardzība un kļūdu stāvokļi. Sākuma lokālās glabātuves nav autentifikācija, vairāku lietotāju autorizācija vai sinhronizācija. Vecie QR un datu formāti jāsaglabā savietojami, nepārveidojot kriptogrāfiskās robežas bez atsevišķa plāna.

Nākotnē: organizācijas/individuāli konti, lomas (īpašnieks, administrators, vadītājs/pedagogs, asistents, dalībnieks), **apmācību programmas** (programma → moduļu soļi → piešķīrumi grupām → rezultāti un prasmju progress katram dalībniekam), piekļuves pārbaude katrai darbībai, izolēti organizāciju dati un sinhronizācija; privātuma minimums un rezerves kopijas. Vēl nav izvēlēts backend, licenču vai maksājumu modelis; pieteikšanās un licenču plāns: [konti un licences](ACCOUNTS-LICENSING.md). Dalībniekam licence nekad nav vajadzīga, un beigusies licence nebloķē vadītāja piekļuvi saviem datiem. Pašlaik ir viena vadītāja sinhronizācija starp viņa ierīcēm.

## 6. Simulācijas
Master piedāvā vienu simulāciju sadaļu visiem uzdevumu veidiem; modulis nodrošina savu simulācijas izpildi. Vadītājs var izmēģināt dalībnieka skatu, norises noteikumus, saņemšanas un rezultāta procesu. Testa mēģinājumi ir marķēti un izolēti no reālajiem dalībnieku rezultātiem, incidentiem un statistikas.

## 7. Dizaina un navigācijas standarts
Vizuālais avots ir lietotāja esošais [RouteCheck](https://github.com/cadet-tools/RouteCheck): pirmām kārtām kopēt fontus, CSS, ikonas, komponentu uzvedību un izkārtojumu, nevis pārveidot par citu dizainu. No V5.11.5 katram modulim ir apstiprināta atšķirīga saimes ikona ([BRANDING.md](BRANDING.md)); darbību ikonas paliek oriģinālā stila. Kopīgā galvene un apakšvirsraksts “Darbina RouteMaster”; pašam Master — “Route pārvaldības centrs”. Vienota kājene, valoda, tēma, profila elements, izvēlnes sakļaušana. Vadītāja rīkos atpakaļ ir oriģinālā ikona bez redzama teksta pirms logo, ar pieejamu nosaukumu un konteksta atgriešanos. Ātrā rīku izvēlne un Rīki saraksts izmanto vienu reģistru, rāda visus rīkus; nepabeigtie ir aptumšoti, neaktīvi un ar “Izstrādē”. Datora galvene un kājene fiksētas izkārtojumā; katra nepieciešamā sadaļa ritinās atsevišķi, bez liekas ritjoslas. Ritināšanas josla darba zonā ir tās ārējā labajā malā; satura platumu var centrēt neatkarīgi. Dalībnieka un mobilais režīms saglabā atbilstošu saskarni.

## 8. Izstrādes secība (atjaunota 2026-12-26)

**A. Stabils pamats: izpildīts.** Kartīte → publicēšana → izpilde → saņemšana → vērtēšana → rezultāti → apstiprināšana klātienē un attālināti, īsie kodi, Google Drive sinhronizācija, RouteMap Studio un interaktīvā karte.

**B. Apmācību cikls: nākamais.** RouteMap Studio pabeigšana, tad RouteGo un paralēli RouteTools, RouteDemo, RouteLab, pēc tam RouteAction un vēlāk RoutePlay, saglabājot esošo Go dalībnieka plūsmu līdz migrācijai. Izvēles cikls RouteLab → RouteWrite → RoutePlay; sasaistes automatizācija vēlāk. Detalizēta secība: [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md). Vēlāk apmācību programmas un prasmju uzskaite.

**C. Organizācijas: pēc vajadzības.** Konti, lomas, koplietošana, licences ([plāns](ACCOUNTS-LICENSING.md)). Maksas ierobežojumus neievieš bez īpašnieka lēmuma; dalībniekam licence nav vajadzīga.

## 9. Kvalitātes kritēriji
- Oriģinālais RouteCheck netiek mainīts; pārnešana tikai jaunajā repo. Funkcijas nezaudē, izmaiņas nosedz testos.
- Tiek pārbaudīts viss ceļš no aktivitātes līdz rezultātam, QR un lokālie dati, jauna/veca uzdevuma saderība, incidenti, atļaujas, dublikāti, atkārtots darbs un viesu režīms.
- Dators (arī 1920px un sakļauta izvēlne), telefons, gaišā/tumšā tēma, LV/EN, bez liekas ritināšanas; svarīgā navigācija sasniedzama ar tastatūru.
- Jaunas funkcijas tikai pēc to testēšanas ieskaita kā pabeigtas. Publiskā versija kopīga visiem rīkiem VMAJOR.MINOR.PATCH.
- Pirms apvienošanas izolēta zara tests, pēc publicēšanas pārbauda dzīvo vietni ([RELEASE.md](RELEASE.md)).


## 10. Darba vide un secība no V5.2.0

Vadītājs sāk pārskatā vai izvēlas esošu aktivitāti. Ātrais sākums vienā solī nosaka aktivitāti un grupu un atver RouteCards. Viena redzama bulta, vienota rīku izvēle un lokāli kopīga valoda un palete saglabā saikni starp darba vietām. Vispārīgie iestatījumi pieder saimei. Pielaides, laiks un vērtēšanas kritēriji pieder kartītei. Darba QR un pieprasījuma QR saņem RouteMaster un nodod attiecīgajai lomai. Dalībnieks atver tiešo RouteWrite paneli un neredz vadības centru.

Moduļi sadarbojas ar tipizētiem uzdevumiem un konkrētam saņēmējam paredzētu datu kopu. Dalībnieka saite nedrīkst saturēt vadītāja kontekstu vai privātās atslēgas.

## 11. Viena saņemšanas vieta

Vadītājs var ieslēgt kameru RouteMaster sadaļā “Iesniegumi” un skenēt dalībnieku kodus pēc kārtas, iepriekš neizvēloties kartīti. Saņēmējs atrod pareizo publicēto uzdevumu, apstrādā iesniegumu savā rīkā un Master parāda saņemšanas ierakstu. Saite no ieraksta atver detalizētu pārbaudi vai pieprasījumu. Dalībnieks paliek sava uzdevuma vidē. Nākotnē tā pati ieeja uzņems arī RouteGo distances rezultātus, kad būs definēta distances, dalībnieka, mēģinājuma un rezultāta pārbaude.

## 12. Vadītāja dators un telefons

Vienu personīgo darba vidi var lietot abos virzienos. Gan datorā, gan telefonā iespējams sagatavot kartīti, publicēt, skenēt un pārbaudīt. Master pārvalda Google Drive pieslēgumu. Pirms nodarbības sinhronizē sagatavoto uzdevumu un atver to saņēmēja ierīcē. Pēc iesniegumu saņemšanas sagaida nosūtīšanas apstiprinājumu un atver rezultātus otrā ierīcē. Neatkarīgas izmaiņas abās ierīcēs apvienojas pašas; par vienu un to pašu ierakstu jautā vadītājam. Dalībnieks atver tiešo RouteWrite uzdevumu bez konta. Kopīgs darbs starp dažādu vadītāju kontiem ir atsevišķs nākotnes posms.

## 13. Serveris un attālinātais darbs
Pirmais serveris ir Google Apps Script ([APPS-SCRIPT.md](APPS-SCRIPT.md), [drošība](SECURITY-APPS-SCRIPT.md)). Tas glabā tikai QR tekstu (darbi ir šifrēti vadītājam) un uztur sevi ar ikdienas tīrīšanu. Īsie kodi tikai papildina QR, kas darbojas arī bez interneta. Attālinātam darbam dalībnieks iesniedz darbu iesūtnē un saņem kvīti ar kontrolsummu. Darbs paliek serverī, līdz vadītājs to saglabā un apstiprina, tāpēc savienojuma kļūda to nepazaudē. Ja organizāciju būs daudz, serveri var pārcelt uz savu infrastruktūru, nemainot klienta līgumu.

## 14. Vienota vadītāja darba vide
Dalījums moduļos ir vērtīgs tikai tad, ja viss strādā pareizi un vienoti. Tāpēc vadītāja moduļi tiek sasaistīti vienā vidē: viena izvēlne, viens datu stāvoklis, pārejas bez ielādes ekrāna, rezultāti un darbības no jebkuras vietas. Dalībnieka lietotnes paliek atsevišķas un vieglas: RouteWrite rakstiskajiem darbiem, RouteLab treniņiem un nākotnē RoutePlay praktiskajai izpildei (pārņem Go dalībnieka vidi). Skat. [ROUTEPLAY.md](ROUTEPLAY.md). Pakāpeniskais plāns ir [MODULE-MERGE.md](MODULE-MERGE.md).
