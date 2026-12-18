# Route saimes produkta koncepcija (dzīvs dokuments)

Datums: 2026-12-18. Šis ir gala produkta mērķis, nevis apgalvojums, ka visas funkcijas jau darbojas. Dokumentu papildina pēc ar lietotāju saskaņotām izmaiņām. Konkrēto stāvokli un nākamos uzdevumus skata [darbu žurnālā](WORK-LOG.md), tehniskos līgumus — [arhitektūrā](ARCHITECTURE.md).

## 1. Vīzija un auditorija
Route ir savstarpēji saistītu topogrāfijas, orientēšanās, mācību, treniņu un rekreācijas rīku saime. Tā nav paredzēta tikai VAM vai Jaunsardzei. To var lietot skolotāji, treneri, pasākumu un pārgājienu vadītāji, sporta klubi, organizācijas, individuāli dalībnieki un sabiedrība. Organizācijai jāspēj izvēlēties tikai vajadzīgos rīkus. RouteMaster nav obligāts, lai patstāvīgi lietotu konkrētu moduļa funkciju.

Gala produkts ir vienota platforma ar reālu darbplūsmu un kopīgām lomām, nevis saites uz nesaistītām lapām. Pārlūkā pieejami rīki var strādāt lokāli/offline savas funkcijas ietvaros, bet nākotnes vairāku ierīču un organizāciju režīmam nepieciešams atsevišķi projektēts datu un piekļuves slānis.

## 2. Moduļi un atbildība

| Rīks | Atbildība | Vadītāja darbība | Dalībnieka darbība |
|---|---|---|---|
| RouteMaster | Vadības centrs: aktivitātes, grupas, lietotāji, piešķīrumi, darba plūsma, nosūtīšana/saņemšana, statusi, incidenti, rezultāti, atkārtoti mēģinājumi, simulācijas un kopsavilkumi | Izveido aktivitāti, atlasa moduli un grupu, piešķir, publicē, seko līdzi un apstiprina gala rezultātus | Dalībniekam nav vajadzīgs Master; saņem konkrētu tiešo uzdevuma saiti/kodu |
| RouteCards | Maršruta kartīšu sagatavošana: pareizās atbildes, pielaides, vērtēšanas kritēriji, laiks, uzdevuma QR, kartīšu incidentu un atļauju apstrāde | Izveido/rediģē kartīti, pārbauda konfigurāciju, sagatavo publicēšanai, piešķir atļaujas | Izpilda kartīti RouteWrite, nevis Cards |
| RouteWrite | Dalībnieku atbilžu ievade, saglabāšana, iesniegšana un sava rezultāta apskate; sākumā kartītes, vēlāk kartes lasīšanas un aprēķinu uzdevumi | Testē izolētā simulācijā; nepilda vadības funkcijas | Atver piešķīrumu, ievada atbildes, iesniedz un saņem savu rezultātu |
| RouteCheck | Specializēta iesniegumu saņemšana/skenēšana, pārbaude, pielaides, rezultāti, pārkārtojumu salīdzināšana | Pārbauda iesniegumus un nodod novērtējumu Master; incidentu kompleksi pieprasījumi nododami Cards | Saņem savu atgriezenisko saiti tiešajā saitē, ne vadības panelī |
| RouteGo | Fiziskā orientēšanās: maršruti, kontrolpunkti, secība, noteikumi un ierašanās fiksēšana | Rediģē maršrutu, izvēlas fiksēšanas metodi, izmēģina pirms pasākuma | Atver maršrutu telefonā, atrod punktus un fiksē paveikto |
| RouteLab | Interaktīvi treniņi: virtuālais kompass, virzieni, kartes orientēšana un mērījumi | Izvēlas/konfigurē scenāriju, piešķir vingrinājumu | Patstāvīgi trenējas vai izpilda piešķirto vingrinājumu |

**RouteWrite** ir viena dalībnieka rakstisko uzdevumu vide ar vairākiem specializētiem paneļiem (maršruta kartīte, kartes lasīšana, aprēķini u.c.). Atvērtā piešķīruma tips izvēlas paneli automātiski: dalībniekam nav jāpārlēkā starp rīkiem. Esošā kartītes paneļa izpildi un uzvedību saglabā.

**RouteMap (nākotnes modulis)** ir kopīgs kartes un punktu redaktors, nevis vēl viena obligāta lietotāja lapa. RouteCards to izmantos kartītē, lai no kartē atzīmētiem punktiem aprēķinātu koordinātes, attālumus, virzienus un aizpildītu kartītes laukus pēc vadītāja apstiprinājuma. RouteGo izmantos to pašu kartes moduli maršrutiem/kontrolpunktiem. Precīzu koordinātu sistēmu, kartes avotus un aprēķinu līgumu projektē atsevišķi; šajā posmā RouteMap netiek būvēts.

Vadītājs sagatavo, konfigurē un publicē vienā RouteCards darba vidē; no atvērtās kartītes tieši pāriet uz tās saņemšanu/pārbaudi, nevis atgriežas katalogā. RouteCheck parāda tās pašas kartītes aktuālo vērtēšanas redakciju un tiešu atgriešanos pie uzdevuma/atļaujām. Master rāda dzīves ciklu un gala statusu.

RouteGo un RouteLab pašreiz ir izstrādes plāns; tie nav aktīvi rīki. Citus uzdevumu veidus var pievienot, neaizstājot esošos moduļus.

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

Nākotnē: organizācijas/individuāli konti, lomas (īpašnieks, administrators, vadītājs, dalībnieks), piekļuves pārbaude katrai darbībai, izolēti organizāciju dati un sinhronizācija; privātuma minimums un rezerves kopijas. Vēl nav izvēlēts backend, licenču vai maksājumu modelis; pieteikšanās un licenču plāns: [konti un licences](ACCOUNTS-LICENSING.md). Dalībniekam licence nekad nav vajadzīga, un beigusies licence nebloķē vadītāja piekļuvi saviem datiem. Nesolīt autentifikāciju/centralizētu sinhronizāciju, pirms tā izstrādāta un pārbaudīta.

## 6. Simulācijas
Master piedāvā vienu simulāciju sadaļu visiem uzdevumu veidiem; modulis nodrošina savu simulācijas izpildi. Vadītājs var izmēģināt dalībnieka skatu, norises noteikumus, saņemšanas un rezultāta procesu. Testa mēģinājumi ir marķēti un izolēti no reālajiem dalībnieku rezultātiem, incidentiem un statistikas.

## 7. Dizaina un navigācijas standarts
Vizuālais avots ir lietotāja esošais [RouteCheck](https://github.com/cadet-tools/RouteCheck): pirmām kārtām kopēt fontus, CSS, ikonas, komponentu uzvedību un izkārtojumu, nevis pārveidot par citu dizainu. Kopīgā galvene, logo un apakšvirsraksts “Darbina RouteMaster”; pašam Master — “Route pārvaldības centrs”. Vienota kājene, valoda, tēma, profila elements, izvēlnes sakļaušana. Vadītāja rīkos atpakaļ ir oriģinālā ikona bez redzama teksta pirms logo, ar pieejamu nosaukumu un konteksta atgriešanos. Ātrā rīku izvēlne un Rīki saraksts izmanto vienu reģistru, rāda visus rīkus; nepabeigtie ir aptumšoti, neaktīvi un ar “Izstrādē”. Datora galvene un kājene fiksētas izkārtojumā; katra nepieciešamā sadaļa ritinās atsevišķi, bez liekas ritjoslas. Ritināšanas josla darba zonā ir tās ārējā labajā malā; satura platumu var centrēt neatkarīgi. Dalībnieka un mobilais režīms saglabā atbilstošu saskarni.

## 8. Izstrādes secība
0. Saglabāt oriģinālo RouteCheck repo pilnīgi neaiztiktu; fiksēt kopiju RouteMaster baseline un testus.
1. Saglabājot esošās funkcijas, sadalīt Cards, Write, Check; kopīgā identitāte, maršrutēšana un datu nodošana; esošie regresijas un pārlūka testi.
2. Master kā vadības centrs: grupas, aktivitātes, piešķīrumu reģistrs, rezultātu kopsavilkums. Šis ir esošais darba posms; vietējā datu glabāšana un daļa nodošanas plūsmas jau pastāv.
3. Vienots QR saņemšanas/nosūtīšanas centrs, moduļu maršrutēšana, kļūdu/incidentu un pārkārtojumu plūsmas, eksporti un rezerves kopijas. Master nav tikai katalogs: reāli dati abos virzienos.
4. Vienots simulāciju līgums un izolācija; atkārtoti izmantot esošo kartītes simulatoru.
5. RouteGo un RouteLab MVP; moduļu līguma integrācijas pārbaude, arī patstāvīga lietošana.
6. Pēc vajadzību un infrastruktūras saskaņošanas — organizācijas, konti, lomas un droša sinhronizācija. Ieviešanas secību drīkst precizēt kopā ar lietotāju.

## 9. Kvalitātes kritēriji
- Oriģinālais RouteCheck netiek mainīts; pārnešana tikai jaunajā repo. Funkcijas nezaudē, izmaiņas nosedz testos.
- Tiek pārbaudīts viss ceļš no aktivitātes līdz rezultātam, QR un lokālie dati, jauna/veca uzdevuma saderība, incidenti, atļaujas, dublikāti, atkārtots darbs un viesu režīms.
- Dators (arī 1920px un sakļauta izvēlne), telefons, gaišā/tumšā tēma, LV/EN, bez liekas ritināšanas; svarīgā navigācija sasniedzama ar tastatūru.
- Jaunas funkcijas tikai pēc to testēšanas ieskaita kā pabeigtas. Publiskā versija kopīga visiem rīkiem VMAJOR.MINOR.PATCH.
- Pirmkods un publicētā būve atrodas main; ģenerēto saknes failu atbilstība pārbaudāma pret dist. Pirms apvienošanas izolēta zara tests, pēc publicēšanas pārbauda dzīvo vietni. Pārnešanas laikā vienmēr atjauno AGENTS.md norādes un WORK-LOG.md.


## 10. Darba vide un secība no V5.2.0

Vadītājs sāk pārskatā vai izvēlas esošu aktivitāti. Ātrais sākums vienā solī nosaka aktivitāti un grupu un atver RouteCards. Viena redzama bulta, vienota rīku izvēle un lokāli kopīga valoda un palete saglabā saikni starp darba vietām. Vispārīgie iestatījumi pieder saimei. Pielaides, laiks un vērtēšanas kritēriji pieder kartītei. Darba QR un pieprasījuma QR apstrādā attiecīgā loma. Dalībnieks atver tiešo RouteWrite paneli un neredz vadības centru.

Vispirms jāapstiprina praktiskā aizstājamība ar veco RouteCheck, tai skaitā vecas v4 kopijas, tālruņa kamera, atļaujas, pārkārtojums un atjaunošana citā ierīcē. Pēc tam var attīstīt pārējos paneļus. RouteMap būs karšu komponents, ko RouteCards izmantos kartītes sagatavošanai no punktiem un RouteGo maršrutam. RouteLab, RouteMap un RouteGo līdz tam ir neaktīvi. Sadarbība jāveido ar tipizētiem uzdevumiem un konkrētam saņēmējam paredzētu datu kopu. Dalībnieka saite nedrīkst saturēt vadītāja kontekstu vai privātās atslēgas.

## 11. Viena saņemšanas vieta

Vadītājs var ieslēgt kameru RouteMaster sadaļā “Iesniegumi” un skenēt dalībnieku kodus pēc kārtas, iepriekš neizvēloties kartīti. Saņēmējs atrod pareizo publicēto uzdevumu, apstrādā iesniegumu savā rīkā un Master parāda saņemšanas ierakstu. Saite no ieraksta atver detalizētu pārbaudi vai pieprasījumu. Dalībnieks paliek sava uzdevuma vidē. Nākotnē tā pati ieeja uzņems arī RouteGo distances rezultātus, kad būs definēta distances, dalībnieka, mēģinājuma un rezultāta pārbaude.

## 12. Vadītāja dators un telefons

Vienu personīgo darba vidi var lietot abos virzienos. Gan datorā, gan telefonā iespējams sagatavot kartīti, publicēt, skenēt un pārbaudīt. Master pārvalda Google Drive pieslēgumu. Pirms nodarbības sinhronizē sagatavoto uzdevumu un atver to saņēmēja ierīcē. Pēc iesniegumu saņemšanas sagaida nosūtīšanas apstiprinājumu un atver rezultātus otrā ierīcē. Vadītāja ierīces pārslēdz secīgi. Dalībnieks atver tiešo RouteWrite uzdevumu bez konta. Kopīgs darbs starp dažādu vadītāju kontiem ir atsevišķs nākotnes posms.
