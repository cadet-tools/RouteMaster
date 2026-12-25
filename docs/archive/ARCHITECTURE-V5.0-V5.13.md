> **Arhivēts 2026-12-25.** Vēsturisks dokuments, nevis pašreizējais norādījums. Aktuālie dokumenti: [saraksts](README.md).

# Route ekosistēmas arhitektūra

Route saime paredzēta topogrāfijai, orientēšanās apmācībai, navigācijas vingrinājumiem un aktivitātēm dabā. To var lietot skolas, klubi, pasākumu rīkotāji un individuāli lietotāji. Šajā posmā shēma un datu līgums nosaka ieviešanas virzienu.

```mermaid
flowchart LR
    M[RouteMaster<br/>Grupas, aktivitātes un gala vērtējumi]
    C[RouteCards<br/>Kartīte, norise un atļaujas]
    W[RouteWrite<br/>Dalībnieka izpilde]
    K[RouteCheck<br/>Pārbaude un rezultāti]
    G[RouteGo<br/>Maršruti dabā]
    L[RouteLab<br/>Virtuālie vingrinājumi]
    M -->|Aktivitātes piesaiste| C
    C -->|Uzdevuma saite vai QR| W
    W -->|Šifrēts iesniegums| K
    W -->|Incidenta vai atļaujas pieprasījums| C
    C -->|Parakstīta atļauja| W
    C -->|Privāts pārbaudes komplekts| K
    K -->|Rezultāta QR| W
    K -->|Pārbaudes rezultāts| M
    M <-->|Aktivitāte un rezultāts| G
    M <-->|Aktivitāte un rezultāts| L
```

## Moduļu robežas

| Rīks | Par ko atbild | Patstāvīgs darbs |
|---|---|---|
| RouteMaster | Organizācijas aktivitātes, grupas, dalībnieki, lomas, gala vērtējums un pārkārtojuma nozīmēšana | Vadītājs sagatavo aktivitātes kontekstu un atver vajadzīgo rīku |
| RouteCards | Kartītes redakcija un atbildes, vērtēšanas kritēriji, publicēšana, laiks, incidenti, atļaujas un pārkārtojuma uzdevums | Vadītājs veido un publicē no lokālās kartīšu bibliotēkas |
| RouteWrite | Uzdevuma izpilde, mēģinājums, iesniegums un atgriezeniskās saites saņemšana | Dalībnieks atver uzdevumu ar saiti vai QR. Kontu prasa tikai aktivitātes režīmā, kur tas ir paredzēts |
| RouteCheck | Dekodēšana, uzdevuma piemeklēšana, šifrēta iesnieguma pārbaude, aprēķins, mēģinājumu salīdzinājums un eksports | Vadītājs importē pārbaudei vajadzīgo komplektu un saņem darbus |
| RouteGo | Maršruta plānošana, apskate dabā, kontrolpunkti, izpilde un rezultāts | Vadītājs publicē maršrutu un dalībnieks to izpilda |
| RouteLab | Vingrinājuma scenārijs, virtuālais kompass un izpildes novērtējums | Patstāvīgi vingrinājumi un vadītāja piešķirti uzdevumi |

Pēc šo moduļu atdalīšanas ieejas faili būs `apps/master/`, `apps/cards/`, `apps/write/`, `apps/check/`, `apps/go/` un `apps/lab/`. Kopīgais kods būs `shared/`, bet līguma un plūsmu testi būs `tests/`. Pašreizējais prototips ir repozitorija saknē. Fiksētā kopija ir `baseline/routecheck/`. Modulis izmanto savus konfigurējamus saišu sākumpunktus, lai to vēlāk varētu publicēt neatkarīgi.

## Datu autoritāte un pārejas

| Dati | Autoritatīvais avots | Nodošana |
|---|---|---|
| Organizācija, dalība un aktivitāte | RouteMaster pārvaldītā režīmā | Aktivitātes un grupas identifikatori atveramajam rīkam. Patstāvīgā režīmā tam ir savs lokālais konteksts |
| Kartītes redakcija un konkrētais publicējums | RouteCards | Publiskais uzdevums RouteWrite un aizsargāts pārbaudes komplekts RouteCheck |
| Iesniegums | RouteWrite rada, RouteCheck pieņem | Šifrēts iesnieguma QR vai saderīga pārsūtīšanas pakotne |
| Esošā mēģinājuma atļauja | RouteCards | Derīga parakstīta pakotne konkrētam uzdevumam, mēģinājumam un darbībai |
| Aprēķinātais rezultāts | RouteCheck | Rezultāta QR dalībniekam un versēts ieraksts RouteMaster |
| Gala vērtējums | RouteMaster, vai lokālā vadītāja uzskaite patstāvīgā režīmā | Apstiprinājums ar atsauci uz pārbaudītā rezultāta redakciju |

### Esošā QR saderība

- `#task=` nes publiskā uzdevuma identifikatoru, struktūru, atļautos dotos laukus un publiskās atslēgas. Veco QR dekodēšanas noteikumus saglabā. Publiskajā saitē neliek vērtēšanas atslēgu un slepenos pareizo atbilžu laukus.
- `#submit=` nes esošo šifrēto iesniegumu vai incidentu. Pirms pieņemšanas atšifrē un pārbauda uzdevuma, mēģinājuma un redakcijas sasaisti. Atkārtota tā paša iesnieguma saņemšana atgriež jau saglabāto iznākumu.
- `#unlock=` un iesnieguma labošanas pakotnes izmanto esošos parakstus un termiņus. Saņēmējs pārbauda uzdevuma un mēģinājuma sasaisti. Rezultāta saite `#result=` saglabā esošo piesaisti mēģinājumam un QR versiju saderību.
- Pirmajā integrācijā pārbaudes komplektu nodod ar esošo šifrēto ierīču pārsūtīšanu. Pirms pietiek ar šaurāku piekļuvi, jānodala atšifrēšanas un parakstīšanas atslēgu tiesības. Esošā pilnās nodarbības pakotne ir paredzēta tam pašam pilnvarotajam vadītājam.
- Detalizēta avota formātu un atslēgu uzskaite atrodas [RouteCheck arhitektūrā](../../baseline/routecheck/docs/ARCHITECTURE.md).

### Jaunais moduļu apmaiņas līgums projekta pirmajai integrācijai

Līgumu ievieš virs mantotajiem QR formātiem. Aploksne satur `schema: 'route-exchange'`, `version: 1`, `kind`, `activityId`, `taskId`, `revisionId` un tipam atbilstošu `payload`. Lokālai aktivitātei ārpus RouteMaster importā sagatavo RouteMaster aktivitātes sasaisti ar esošo publicētā uzdevuma ID. Tā saglabā uzdevuma un mēģinājuma identifikatorus. `groupId` ir jānorāda, ja aktivitāte piesaistīta RouteMaster grupai.

- `assignment.public` atsaucas uz esošo uzdevuma QR. `assignment.review` satur vērtējamo kartītes redakciju aizsargātā komplektā. `submission.sealed` atsaucas uz esošo šifrēto iesniegumu.
- `review.result` satur `attemptId`, `submissionRevision`, `reviewRevision`, punktus, iespējamo maksimumu, iznākumu un vērtēšanas redakcijas ID. Pārvērtējums rada jaunu redakciju ar atsauci uz iepriekšējo. RouteMaster saglabā savu gala vērtējuma lēmumu ar atsauci uz pārbaudes redakciju.
- Pirms saņemšanas pārbauda versiju, tipu, ID sasaisti un tiesības darbībai. Saņemšanas atslēga ir uzdevuma ID, mēģinājuma ID un iesnieguma redakcija. Atkārtotu rezultātu apvieno pēc pārbaudes redakcijas ID. Neatbalstītu versiju noraida ar skaidru paziņojumu.
- URL un glabātuve palīdz atrast pareizo skatu. Vadītāja tiesības balsta uz autentificētu dalību pārvaldītā režīmā vai lokāli pieejamām vadītāja pilnvarām un atslēgām patstāvīgā režīmā. Dalībnieka lapā ielādē tikai publisko uzdevumu un konkrētā mēģinājuma darbības. Lomu pārbaudes ir ieviešanas un pieņemšanas prasība pirms pārvaldītā režīma izlaišanas.

## Glabāšana un izvietošana

RouteCheck salīdzināšanas kopija saglabā mantotās glabātuves atslēgas un servisa darbinieku. To darbina atsevišķā tīmekļa izcelsmē. Viena domēna divi ceļi koplieto `localStorage`, tāpēc salīdzināšanas kopiju nepublicē zem produkcijas lietotņu izcelsmes. Jaunie moduļi izmanto `route-suite:v1:` vārdtelpu un katram izvietojumam konkrētu servisa darbinieka tvērumu. Pirmajā posmā ierīces apmainās ar šifrētiem QR un failiem. Kontu, organizācijas lomu un sinhronizācijas infrastruktūru ievieš atsevišķi saskaņotā posmā.


## V5.1.0 — kartītes darba plūsmas lokālais līgums
Cards reģistrē melnrakstu managed assignment ierakstā. Publicēšana saglabā jaunāko enc-only pārbaudes snapshot ar monotonu reviewRevision; tas paliek lokāli pieejams atkārtotai Check ielādei, neietver parakstīšanas atslēgu un iesniegumus. Check atjauno Cards īpašumā esošo definīciju, saglabājot iesniegumus; rezultāta revision ir monotonisks pēc iepriekšējās piegādes, salīdzinot iesnieguma returnRevision/updated un vērtēšanas revīziju/punktus. Master neatļauj apstiprināt novecojušu piegādi. Pārvaldītā saņemšanā verificē kontekstu pirms aktivizē darba ierakstu. Tā ir lokāla plūsma vienā izcelsmē, ne kontu autorizācija. RouteWrite izpildes modulis saglabā savu dalībnieka valodu un datus, vadītāja valoda un profila vārds ir kopīgi Master/Cards/Check. Vecās kopijas pilna migrācija un saimes atomāra rezerves kopija joprojām jāizstrādā.

RouteMap nākotnē ir atkārtoti izmantojams kartes redaktors un aprēķinu komponents Cards/Go, bez obligātas jaunas lapas; RouteWrite paneļus maršrutēs piešķīruma tips. Skat. produkta koncepciju.

## V5.2.0 — lomu saikne un datu pārnešana

- Kopīgajā route-suite:v1: vārdtelpā ui-language un appearance / appearance-bg ir teksta vērtības arī Write. Vadītāja master-profile, instructor-check un instructor-sound ir JSON. RouteWrite neizmanto vadītāja profilu. Valodas maiņa citā cilnē tiek piemērota rīka atkārtotā atvēršanā.
- Vienu neatbilstošā rīkā nolasītu paketi piedāvā nodot tikai pārvaldītās aktivitātes ietvaros. Pēc apstiprinājuma tās šifrētais saturs ir tās pašas cilnes sessionStorage, URL satur nejaušu saņemšanas ID. Derīgums 60 sekundes. Pārbauda uzdevumu, grupu, saņēmēju un atšifrē no jauna. Masveida un fona imports nepārslēdz rīku.
- Pilna routecheck-backup v4 faila pārcelšana ir atsevišķa Cards darbība, ko atver no Master datu sadaļas. Pārbauda publicēto kartīšu atslēgas, apstiprina skaitu, esošos un dzēstos ID izlaiž. Jauniem ierakstiem izveido atsevišķu aktivitāti ar grupām pēc skolas un grupas, veidnes saglabā Cards. Master saņem pārrēķinātu kopsavilkumu, Check saņem iesniegumus un atšifrēšanas atslēgas. Saglabā pilno avota failu. Neapvieno konfliktējošus ierakstus vai vārdabrāļus. V4 ar nepilnīgām atslēgām vai nepublicēta uzdevuma iesniegumiem pārcelšana apstājas.
- .routebackup arhīvā ir atļauto vadītāja datu pāri, neiekļaujot Write melnrakstus un īslaicīgas nodošanas. Formāts ir RouteMaster-instructors-v1 ar LF, 16 baitu sāls, 12 baitu IV un AES-GCM šifrēts JSON ar marķieri kā papildu autentificētajiem datiem. Atslēgu no paroles iegūst PBKDF2 SHA-256 ar 600000 iterācijām. Atjauno tikai tukšā vadītāja vidē. Atjaunošanas un pārcelšanas rakstīšanas kļūdas gadījumā atgriež iepriekšējās vērtības. localStorage nenodrošina transakcijas pārlūka avārijā vai citu cilņu vienlaicīgos rakstos. Vecais Master JSON ir tikai kopsavilkums.

Master iesniegumu sadaļā viena attēla vai koda atpazīšanai izmanto tos pašus RouteCheck dekoderus, ko būve paņem no nemainītā avota. Meklē vienu precīzu aktīvu publikāciju ar atbilstošu grupu un revīziju. Neskaidru, nezināmu vai atsauktu ierakstu nepieņem. Vienas cilnes nodošana turpinās saņēmēja lomā. Pirms pievienošanas Check ievestajiem ierakstiem atstāj tikai atšifrēšanas atslēgu pāri. Kameras sērijveida skenēšana un vairāku daļu QR paliek specializētajā rīkā.

## V5.3.0 — saņemšana Master skatā

Master var nolasīt kameru, attēlu vai ielīmētu kodu. Būve izmanto iesaldētā RouteCheck kameras, jsQR, RCS1 daļu salikšanas un atšifrēšanas funkcijas. Kamera prasa atļauju tikai pēc skenēšanas pogas nospiešanas. Izslēgšana, cilnes paslēpšana un iziešana no skata atbrīvo kameru. Atmiņā glabā līdz desmit pēdējiem saņemšanas ierakstiem. Ilglaicīgie dati paliek attiecīgajā rīkā.

Saņēmēju reģistrā katram protokolam ir trīs funkcijas. parse izdala atbalstītu kodu, match pārbauda aktīvo publikāciju un atrod vienu grupu, accept gaida saņēmēja atbildi. Pašreizējais RouteWrite apstrādātājs atpazīst šifrētos submit kodus. Darbu apstrādā RouteCheck, incidentu un labošanas pieprasījumu apstrādā RouteCards. Master uz īsu brīdi ielādē tās pašas izcelsmes rīku slēptā ietvarā. QR saturu nodod funkcijai receiveFromMaster, neiekļaujot to adresē. Saņēmējs pārbauda grupu, aktīvo uzdevumu, publikāciju, revīziju un lokālās saglabāšanas stāvokli. Lieto esošo importSubmission ar konkrētā uzdevuma identifikatoru. Atsevišķa piekrišana vajadzīga, ja izvēlēts cits vadītājs. Apstiprinājums par sekmīgu darbu seko rezultāta pārbaudei. Dublikātiem izmanto mantoto ierakstu identitātes un revīzijas pārbaudi. Rīku tiešās pārejas ārpus Master joprojām izmanto V5.2.0 mehānismu.

RouteGo, RouteMap un RouteLab nav aktīvu rezultātu protokolu. Jaunu formātu pievieno tikai ar atbilstības pārbaudi attiecīgajai aktivitātei. Koda atpazīšana viena pati nepiešķir tiesības un neapliecina rezultāta izcelsmi.

## V5.4.0 — viena vadītāja Google Drive sinhronizācija

Master iestatījumos vadītājs ieslēdz Google Identity Services ar esošo publisko klienta ID. Piekļuve ietver openid, email un drive.appdata. Vietējā darba vide piesaistās viena konta sub kontrolsummai. Citas personas lieto atsevišķus pārlūku profilus. Šī piesaiste neaizsargā lokālos datus no citiem tās pašas tīmekļa izcelsmes skriptiem. Sesijas marķieris un atvasinātā atslēga ir cilnes sessionStorage. Atvienošana anulē lietotnes sinhronizācijas sesiju ar lokālu paaudzes identifikatoru. Ierīces un Drive kopijas paliek. Google piekļuves atsaukšanu pārvalda Google kontā.

Drive appDataFolder katrai ierīcei ir sava RouteMaster-v1- datne ar nejaušu identifikatoru. Vecā routecheck-workspace.rcsync paliek neskarta. Datne satur 16 baitu kopīgu nejaušu sāli, 12 baitu nejaušu IV un AES-GCM-256 šifrtekstu ar autentifikācijas birku. Papildu autentificētie dati piesaista failu kontam un nosaukumam. PBKDF2-SHA256 izmanto 600000 iterāciju. Saturs ir versiju vektors un sakārtoti pilnās vadītāja kopijas ieraksti. Parole nav Google parole. Pazaudētu paroli atgūt nevar.

Katra ierīce raksta tikai savu failu. Drive sarakstu pārbauda aktīvā cilnē ik pēc 20 sekundēm un pēc atgriešanās tiešsaistē. Vietējās izmaiņas pārbauda ik pēc 4 sekundēm. Pēc saņemšanas ir papildu mēģinājums. Master ielādē jaunāku kopiju, kad darba vide nav mainīta, nav atvērtu citu redaktoru un nenotiek ievade vai skenēšana. Web Locks koordinē atvērtās cilnes. Cards un Check publicē saglabātās izmaiņas. Ja vajadzīga ielāde, jāatgriežas Master. Datus pirms aizstāšanas validē un rakstīšanas kļūdas gadījumā atjauno iepriekšējo saturu.

**Vienlaicīgas izmaiņas** apvieno `apps/master/merge.js` (tikai noteikumi, bez glabātuves un tīkla): trīspusēja salīdzināšana ar pēdējo kopīgo stāvokli. Ko mainījusi viena ierīce, to pārņem; jaunie ieraksti paliek no abām, dzēstie neatgriežas, vienādi ieraksti nedublējas. Kartītes definīcija ir viens veselums, bet darbi, incidenti un atļaujas tajā ir atsevišķi saraksti. Ja abās ierīcēs mainīts viens un tas pats ieraksts vai dzēsts tas, kas otrā mainīts, sinhronizācija jautā: vadītājs izvēlas variantu tikai šiem ierakstiem, pārējais apvienojas. Ierīces iestatījumi (izskats, valoda) un paziņojumi netiek jautāti.

Kopīgie stāvokļi (`base`, pēdējie 8) un pirms vadītāja izvēles saglabātās versijas (`copy`, pēdējās 6) ir tikai ierīcē, IndexedDB `route-suite-sync`; tās dzēš «Notīrīt visus datus». Ja kopīgā stāvokļa nav (pirmā pieslēgšana ar vietējiem datiem, pārlūks to iztīrījis), nekas netiek apvienots bez jautājuma. Visas darba vides aizstāšana («Izmantot šo ierīci visur», «Ielādēt Drive versiju») paliek ar brīdinājumu; bez saglabātas kopijas tā nenotiek, un versiju var atjaunot panelī «Iepriekšējās versijas». Drive datnes formāts nav mainīts, tāpēc ierīce ar vecāku lapu turpina strādāt, bet tā pati vēl neapvieno un piedāvā izvēlēties ierīci.

## Pieteikšanās un darba vide (V5.5.0)

- `route-suite:entry` (sessionStorage; ar «Atcerēties» arī localStorage): `{mode:'google'|'local',remember}`. Nosaka tikai, vai Master pamatsaitē rāda pieteikšanās paneli; nav autorizācija.
- `route-suite:drive:v1` papildus `email` pēdējās Google darba vides pogai. Nav iekļauts sinhronizētajā kopijā.
- **Atcerēta ierīce (V5.9.7)** `route-suite:drive:v1:remember` (localStorage) = `{owner,salt,key,email}`: atvasinātā sinhronizācijas atslēga (nevis parole), tikai pēc atzīmētas izvēles «Atcerēties mani šajā ierīcē». Derīga tikai tam pašam kontam (`owner` = sub kontrolsumma) un Drive sālim. Jaunā cilnē vai pēc marķiera beigām `connect` ar to atver kopiju bez paroles (viens Google klikšķis, arī uz mākonīša galvenē; GIS tiek ielādēts iepriekš). Nepareiza atslēga, citāds konts, «Atvienot», «Iziet no darba vides» un datu dzēšana (`route-suite:` prefikss) to aizmirst. Atceroties ierīci, ieejas izvēle `route-suite:entry` tiek saglabāta kā `google` + `remember`. Nav ne kopijā, ne Drive. Drošības robeža tāda pati kā lokālajiem vadītāja datiem tajā pašā pārlūka profilā — tāpēc tikai personīgai ierīcei.
- Cilnes sesija (`route-suite:drive:v1:session`) satur Google vārdu un bildes URL tikai rādīšanai; vārds tiek ierakstīts `master-profile` tikai, ja tas tukšs vai lietotājs izvēlas «Izmantot vārdu no Google».
- **Paziņojumu apvienošana**: `joinNotices()` failā `apps/master/merge.js`; tā nekad neprasa izvēli. Izskatīšanas ierakstam paliek tās ierīces variants, kurā ar to pēdējo reizi kaut kas darīts.
- `route-suite:v1:mail-offer` = '1' (tikai ierīcē): e-pasta paziņojumi pēc Google pieslēgšanās jau piedāvāti. Ja adrese jau savienota, piedāvājumu nerāda.
- Galvenes `data-drive-status` vērtības: busy, auth, pass, offline, error (kā RouteCheck); bez atribūta — sinhronizēts vai lokāli.

## Konti un licences (plāns, V5.6.0)

Pieteikšanās panelis ir vienīgā konta izvēles vieta visiem vadītāja rīkiem; nākotnes licences žetons (`route-suite:license:v1`, Ed25519) un pārbaudes vietas aprakstītas [ACCOUNTS-LICENSING.md](../ACCOUNTS-LICENSING.md). Pašlaik licences netiek pārbaudītas.

## Kājene un skeneris (V5.6.0)

- Kājenes `.foot-storage` atjauno `routeDrive.paint()`: «Sinhronizē ar Google Drive», «Bezsaistē · izmaiņas šajā ierīcē», «Google Drive · jāpieslēdzas» vai «Dati paliek tavā ierīcē». RouteWrite vienmēr rāda ierīces glabāšanu.
- Master skeneris izmanto RouteCheck `.sc-ov` pilnekrāna skatu; elements `#scan-live` tiek pārvietots uz `body` un izņemts, aizverot skatu.

## Vecās RouteCheck Drive kopijas imports (V5.6.1)

RouteCards datu lapa var nolasīt `routecheck-workspace.rcsync` (formāts `routecheck-cloud` v1) no tā paša Google projekta lietotnes mapes, atšifrēt to ar lietotāja ievadīto veco paroli un nodot `migrateLegacyBackup` kā `routecheck-backup` v4. Tikai lasīšana; parole netiek saglabāta.

## Rezultāti, arhīvs un īsie kodi (V5.8.0)

- **Rezultātu detaļas:** RouteCheck `results:<aktivitāte>:<grupa>:<uzdevums>` katram darbam pievieno `detail` (grupa, skola, vadītājs, iesniegts, `dur`, pārkāpumu skaits `viol`, `ok/near/bad`, posmi `legs[{l, c:[[lauks, vērtība, statuss, punkti, max]]}]`). `detail` neietekmē `revision`, tāpēc apstiprinājumi paliek derīgi. Esošiem darbiem Master piedāvā `routecheck/?refresh=results`: RouteCheck vienreiz pārrēķina visus piesaistītos uzdevumus un atgriežas `#results`.
- **Master «Rezultāti»:** rīku bloki (RouteCards · RouteCheck; RouteGo/RouteLab — izstrādē). Kopīgi filtri ir sesijā (`route-suite:results-filter`), skati «Tabula» un «Pa uzdevumiem». Vārds atver darbu RouteCheck pārskatā, «Posmi» parāda detaļas rindā. Ja pēc kritēriju maiņas piegāde ir novecojusi, redzams brīdinājums ar «Pārbaudīt».
- **Meklēšana:** `routeSearch.match()` (family.js) meklē katru vārdu jebkurā teksta vietā, bez reģistra un garumzīmēm. Saraksti izmanto `data-search` / `data-f-<atslēga>` un vienu filtru joslu. RouteCards uzdevumu meklēšana izmanto to pašu funkciju.
- **Arhīvs:** `activity.archived = <laiks>` paslēpj aktivitāti visos skatos (`liveActivities()`). Dzēšana iespējama tikai no arhīva. Tā dzēš Master atslēgas (`assignment/results/managed-review/incidents/handoff/retake`), apstiprinājumus un RouteCheck kopijas. RouteCards ierakstiem noņem `routeContext` un uzliek `routeDetached`, lai tie neparādās kā nesaistīti un netiek sasaistīti no jauna.
- **Pārbaudes atvēršana:** ja Master uzdevums pieder grupai, bet RouteCheck kopija ir citai grupai, trūkst vai nav momentuzņēmuma, `toolRecoverReview()` atver saglabāto kopiju vai paņem to no RouteCards. Iemesls tiek ierakstīts izstrādātāja žurnālā.
- **Pārkārtojums no Master:** `routecheck/?…&view=review&do=retake` izmanto esošo RouteCheck → RouteCards nodošanu (`retake:`). Pieejams tikai publicētiem uzdevumiem.
- **Īsie kodi:** serveris `server/apps-script/Code.gs` ([APPS-SCRIPT.md](../APPS-SCRIPT.md)). Klients `routeShortcode` aizpilda RouteCheck līgumu `SHORT_CODE.provider` (`put(text,{kind})`, `get(code)`). Adrese tiek iebūvēta kā `ROUTE_SHORTCODE_URL`. Izstrādātāja režīmā var lietot testa adresi `route-suite:dev:shortcode-url` (tikai `script.google.com/macros/s/…/exec`).

## V5.9.0

- `routeShortcode` (`apps/family/family.js`): URL no būves (`ROUTE_SHORTCODE_URL`); dev testa adrese tikai izstrādātāja režīmā; `call()` ar 12 s `AbortController` un bezsaistes pārbaudi. Kļūda nekad nebloķē QR/saites ceļu.
- Serveris V2: tabulas `codes`, `inboxes`, `inbox_items`, `inbox_receipts`; ikdienas `cleanup`. Iesūtnes līgums — APPS-SCRIPT.md.
- Atlase: `routeSelected` + `routeMultiPlan` (rīki, dzēšana no dziļākā), `resPicked` (Master rezultāti), `[data-act-pick]` (aktivitātes).
- Vienotā izvēlne: `toolNavigation` grupa ar `href:` vienumiem, `navButton` pārraksta tos par `a.nav-item`.
- Moduļu apvienošanas secība — MODULE-MERGE.md.

## V5.9.2

- **Datu dzēšana** (`apps/master/entry.js` `wipeLocal`): dzēš `route-suite:`, `routemaster:`, `rc32-lock-` atslēgas localStorage un sessionStorage (saglabā tikai saskarnes valodu), tad ieraksta signālu `route-suite:wiped`. `apps/family/family.js` šo signālu uztver citās vadītāja cilnēs: bloķē Route atslēgu rakstīšanu un pārlādē (RouteWrite izņemts). Oriģinālā RouteCheck atslēgas (`routecheck:*`) netiek aiztiktas.
- **Drive** (`apps/master/sync.js`): `cloudState()` → `{connected, live, email}`; `eraseCloud()` dzēš visas `RouteMaster-v1-*` datnes lietotnes mapē (visas ierīces), pārbauda, ka saraksts tukšs; izsauc tikai pēc atsevišķas izvēles dzēšanas logā. Lokālā dzēšana noņem `route-suite:drive:v1`, tāpēc sinhronizācija šajā pārlūkā tiek atvienota; atkārtota pieslēgšanās atjauno datus no Drive (tas logā pateikts).
- **Kartīte grupai** (`apps/tools/workspace.js` `toolStart`): `card=<id>` → esoša grupas nodarbība šai kartītei šajā kontekstā vai jauna ar `createGroupSession` (kartītes definīcija `cardTemplate` paliek); `new=1` → jauna kartīte grupai. Pēc tam adrese tiek aizstāta ar `task=` un `view=`.

## V5.9.5

- `routeData` (apps/family/family.js) ir kopīgs lasīšanas slānis virs `route-suite:v1:*`: `master()`, `assignment(act,grp,task)`, `delivery(act,grp,task)` → `{results, current, exists, raw}`, `deliveries()`, `works()`, `workCount(context,task)`, `cards()`. Rezultāti tiek atgriezti, ja tie pieder uzdevumam. `current` tikai norāda, vai tie atbilst pašreizējai pārbaudes versijai.
- `routeInbox` glabā `route-suite:v1:inbox` = `{boxes:[{id,key,expires}]}` (līdz 6, tiek iekļauts pilnajā kopijā un Drive sinhronizācijā). Uzdevuma QR un saitē nonāk tikai `ib`. Darba vienuma ID ir SHA-256 no iesnieguma teksta (32 simboli), tāpēc atkārtota sūtīšana ir idempotenta. RouteWrite glabā `routemaster:routewrite:v1:inbox:<taskId>` un `remote:<itemId>` (kvīts).
- Master «Iesniegumi»: īsais kods → `routeShortcode.provider.get`. Attālinātā kārta ik 30 s: `take` → `process` → `ack`. Neveiksmīgie vienumi sesijā netiek atkārtoti.
- `reviewRevision` aprēķina no `toolGradingContent`; pārbaudes kopija tiek atjaunota pie jebkuras izmaiņas.

## Attālinātā izpilde (V5.10.0)

Plāns un posmi: [REMOTE-MODE.md](REMOTE-MODE.md).
- Aktivitāte: `remote` (true = attālināti), `contact = {kind,to}` (`kind` ∈ phone, email, eklase, mykoob, other; `to` ≤ 80), `terms` ≤ 300. Imports pieņem tikai šīs vērtības.
- Uzdevums (RouteCards `draftTask` publicējot attālinātai aktivitātei): `rm: 1`, `ch: {k,to}`, `ib` tikai ja iesūtne gatava. Klātienes uzdevumi nemainās.
- RouteWrite: `routemaster:routewrite:v1:mode:<taskId>` = `{rm, ch, who:{name,group,school,title}}` tikai dalībnieka ierīcē (ziņas šablonam pēc iesniegšanas). Attālinātā uzdevumā darbs tiek nosūtīts automātiski; QR, īsais kods un rezultāta QR skenēšana ir paslēpti (`body.route-remote`).
- RouteCheck iesniegums no iesūtnes: `remote: 1` (`receiveFromMaster(..., remote)`), rezultāta `detail.remote = 1` — Master rāda «Attālināti» rezultātos un pie dalībnieka. `detail` neietekmē `revision`.
- `route-suite:v1:desktop-notices` = '1' (ierīces izvēle, nav kopijā un Drive): `routeNotices.add` rāda arī sistēmas paziņojumu (`Notification`) ar virsrakstu un īso aprakstu, nekad ar darba saturu.

## V5.10.1 papildinājumi

- `masterIntake.remoteRound`: `acceptCard` fonā citam vadītājam atgriež `{held}`; `process` atgriež `{held}` vai `{declined}`; tādi darbi netiek `ack` un paliek serverī (`remoteHeld`), paziņojums `held:<itemId>` tiek noņemts pēc saglabāšanas.
- RouteWrite: `routeFormal` aizstāj `uiText` (tikai `lv`, tikai veidnes autora daļas), formalizē uzrunu «Jūs», «šajā telefonā»→«šajā ierīcē» un attālinātās pamācības tekstus, ja `publicTask.rm === 1`.
- RouteWrite apturētā darbā: `[data-a=shortGive]` apstrādā papildinājums (RouteCheck to bloķē); vadītāja īsā koda forma `[data-unlock-code]` → `shortCodeGet` → `extract(…,'unlock')` → `verifyUnlock` vai `reopenReceipt`.

## V5.11.0 attālinātā izpilde (servera V3 klients)

- Aktivitāte: `until` (YYYY-MM-DD, attālināti) → uzdevumā `dl` (dienas beigas, ms). RouteWrite pēc `dl` rāda brīdinājumu.
- RouteCards: `routeShortcode.remoteLink(text, until)` → `put {kind:'rtask', ttlMs}`; ziņā `…/routewrite/#c=KODS` un «Saite derīga līdz». Ja serveris atbild `bad-kind` (V2) — pilnā saite ar paskaidrojumu.
- RouteWrite: `#c=KODS` → `provider.get` → tā paša ceļa `#task=` saite → pārlāde; nederīgs/beidzies — paziņojums.
- `routeInbox.put(inbox, text, {hint, reply})`; darbs `hint:'work'`, incidents `hint:'incident'`. Apturēts attālinātais darbs incidentu (`incidentLink`, `submit=`) nosūta automātiski; stāvoklis `routemaster:routewrite:v1:incident-sent:<taskId>`.
- Kvīts: `receiveFromMaster(..., {sha})` → `sub.receipt` (8 zīmes) → `detail.receipt`; Master «Iesniegumi» 8 zīmju ievade pārbauda kvīti (reģistrs nav svarīgs), meklētājs to atrod.
- E-pasts: apstiprinātais pāris `route-suite:v1:inbox` laukā `mail` (`{email,secret}`, sinhronizējas starp vadītāja ierīcēm; agrākā vieta — `route-suite:v1:mail` ierīcē) un `routeInbox.setMail` → `inbox.mail` katrai iesūtnei; jaunām iesūtnēm adrese tiek pievienota automātiski.


### V5.12.5 — lokālā drošības notikumu izskatīšana
Esošajā ierīces krātuvē route-suite:v1:notices papildus paziņojumu masīvam ir cases ar minimālu izskatīšanas metainformāciju (identifikators, veids, virsraksts, apraksts, grupa, laiks, arhīva statuss). Jaunie attālināto iesniegumu ieraksti tiek sasaistīti ar iesūtnes un ieraksta ID; parādīšana #inbox/<id> nemaina autorizāciju. Paziņojumu dzēšana neizdzēš cases, arhivēšana neapstiprina, nepārvērtē un nedzēš iesniegumus serverī. Ieraksti ir lokāli, ārpus Drive rezerves kopijas; servera pierādījumu derīguma termiņi nemainās. Karantīnas iesniegums netiek ack. Servera incidenta metadati tiek lokāli saglabāti pirms ack.

### V5.12.6 — paziņojumu diagnostikas momentuzņēmums
Izstrādātāja panelis nolasa route-suite:v1:notices tikai pēc eksporta pieprasījuma. Formāts route-notification-diagnostics v1 satur items, cases, dismissed un skaitītājus; atļauti tikai metadatu lauki. Eksports nav rezerves kopijas imports un nepalielina paziņojumu glabāšanas termiņu. Nav servera pieprasījumu, krātuves izmaiņu vai iesūtnes atslēgu eksporta.

### V5.12.7 — paziņojumu mērķi, izskatīšanas ieraksti pa iesniegumiem, atkārtotā pārbaude
- **Paziņojums** (`route-suite:v1:notices` → `items[]`) var saturēt `target` (fokusa atslēga: `case:<id>`, `work:<id>`, `start:<mēģinājums>`, `incident:<id>`, `permission:<id>`, `section:pending`, `view:<skats>`) un `ref` (attālinātā ieraksta atslēga `<iesūtne>:<ieraksts>`). Vecie paziņojumi bez `target` to iegūst no `href` (`routeNotices.targetOf`). Viena ieraksta viena veida problēmu paziņojums ir viens (jaunākais); vēsture ir izskatīšanas ierakstā.
- **Izskatīšanas ieraksts** (`cases[id]`): `ref`, `type` (`held` < `failed` < `quarantine` < `security` — nopietnākais nosaka veidu), `meta` (vārds tikai no atšifrēta darba; dalībnieka ID, kvīts, aktivitāte/grupa/kartīte, iesniegšanas laiks, statuss, problēma, nepieciešamā darbība, `code`, `graded`), `history[]` (līdz 40 notikumiem un pārbaudēm), `lastCheck {at,status,text}`, `archived`, `closed`. `recordCase` apvieno viena `ref` notikumus vienā ierakstā; `checkCase` saglabā pārbaudes rezultātu, sekmīgi saņemts darbs ierakstu arhivē (nedzēš).
- **Navigācija**: `routeNotices.go(item)` pārbauda, vai objekts vēl eksistē (`staleReason`: aktivitāte, grupa, uzdevuma piesaiste, saglabāts darbs, izskatīšanas ieraksts); ja nē — paskaidrojums un atpakaļceļš uz paziņojumiem, nekas netiek atjaunots. Citādi `sessionStorage['route-suite:focus']` = `{id,target,href,at}` (90 s) un pāreja. `routeFocus` (visos vadītāja rīkos) gaida lapas ielādi (līdz 12 s), atver aizvērtās sadaļas, notīra filtru, kas objektu slēpj, aizritina un iekrāso (`.route-focus`: 3 viegli pulsi, pēc tam statisks izcēlums; `prefers-reduced-motion` — bez animācijas). Neatrasts objekts → paziņojums lapas augšā. Izstrādātāja žurnālā: paziņojuma ID (saīsināts), ceļš, mērķis, atrasts/nav.
- **Saņemšanas kļūdas** (`masterIntake`): `no-task`, `task-changed`, `bad-format`, `bad-packet`, `conflict`, `save-failed`, `no-data`. Servera vērtējums ierakstam, ko nevar atšifrēt, nav viltojuma pierādījums: tā ir saņemšanas kļūda (`error`), nevis drošības notikums. `conflict`/`bad-packet` — datu neatbilstība (karantīna).
- **Atkārtotā pārbaude** `masterIntake.retry(caseId)` → `{status, text, ok}`: `saved`, `duplicate`, `held`, `declined`, `quarantine`, `mismatch`, kļūdu kodi, `not-found`, `expired`, `server`, `offline`, `busy`. Gaida fona kārtu (nevis to izlaiž), ņem starpcilņu slēdzeni `route-remote-round`. Nepārbaudāms darbs netiek pieņemts; karantīnas ierakstam nav `ack`.
- **Identiska saglabāta darba kopija** (piem., darba īsais kods pēc servera piegādes) bez servera vērtējuma ir dublikāts, nevis karantīna; citas atbildes, cita versija vai nesaglabāts darbs — karantīna kā līdz šim.
- **Iesniegumi** (`#inbox`, `#inbox/<ieraksts>`): «Gaida izskatīšanu» (ieskaitot «Serverī gaida saņemšanu» no pēdējās servera pārbaudes), «Karantīna un drošības notikumi», «Saņemtie darbi» (visi, pa aktivitātēm, meklēšana un filtri: aktivitāte, grupa, uzticamība), «Arhivētie ieraksti». Fona atjaunošana saglabā filtrus, atvērtās sadaļas un izcēlumu.
- **Rezerves kopija**: iekļauj `route-suite:v1:notices` (paziņojumi, izskatīšanas ieraksti ar vēsturi, dzēsto paziņojumu signatūras) un `starts:` sarakstus; validācija pēc formas. Atjaunošana nesazinās ar serveri un neko nesūta atkārtoti; jau apstrādāti iesūtnes ieraksti serverī ir `ack` un vairs netiek piegādāti.

## Kartes (izstrādē, nav publicēts)

Kartes ceļš no RouteMap līdz vērtējumam, jaunie ieraksta un uzdevuma lauki un glabāšana: [MAP-INTEGRATION.md](../MAP-INTEGRATION.md).

## Kartītes kolonnas (izstrādē, nav publicēts)

`cfg.columns`, uzdevuma `cols`, iesnieguma `cf`, rezultāta `cl` un veidnes `route-suite:v1:card-templates`: [CARD-COLUMNS.md](../CARD-COLUMNS.md).
