# Arhitektūra

## Kartītes un grupu nodarbības

Darba vides formāts paliek `v: 4`. `tasks` ieraksts ar `cardTemplate: true` glabā kartītes pamatdatus un noklusējumus. Nodarbības `cardId` norāda uz šo ierakstu. Nodarbības izveidē pārņem maršrutu un iestatījumu kopiju. Publicējot nodarbībai piešķir savu uzdevuma ID un atslēgas. Iepriekš publicētu iterāciju rezultātu un incidentu apstrāde izmanto tās esošo uzdevuma ID. Tās iestatījumus fiksē publicēšanā. Sagatavoto grupu sarakstu glabā pie kartītes.

Vecos ierakstus var atvērt ar sākotnējiem identifikatoriem. Ja darbību žurnāls sasaista kopiju ar avotu un sakrīt kartītes nosaukums, agrāko grupas kopiju piesaista tai pašai pamatkartītei. Ierakstus bez pārbaudāmas saites saglabā kā atsevišķas kartītes. Pilna rezerves kopija saglabā saites. Nodarbības pārnešana uz savu ierīci pievieno arī tās pamatkartīti, ja tā pieejama.


## Failu atbildība

| Fails | Atbildība |
|---|---|
| `js/core/state.js` | Kopīgs stāvoklis, noklusējumi, parauga maršruts |
| `js/core/diagnostics.js` | Ierīces diagnostikas žurnāls un izstrādātāja režīms |
| `js/core/clock.js` | Pasaules pulkstenis (servera Date galvene), grupas laika logs |
| `js/core/store.js` | Nodarbību vadītāja darba vide localStorage (`routecheck:v4:workspace`), uzdevumu bibliotēka, rezerves kopija |
| `js/core/grading.js` | Koordinātu, leņķu, attālumu un teksta vērtēšana |
| `js/core/tasks.js` | Uzdevuma modelis, tukšas kartītes, testa atbildes |
| `js/core/crypto.js` | ECDH P-256 + HKDF + AES-GCM, ECDSA, deflate-raw saspiešana, kodējums |
| `js/core/qr.js` | QR zīmēšana, skeneris (BarcodeDetector/jsQR), sērijveida skenēšana |
| `js/core/theme.js` | Stili (ielādējas `<head>`): `routecheck:theme`, `routecheck:bg`, palete no fona krāsas |
| `js/ui/move.js` | Pārsūtīšanas lapa: sava ierīce, rezultāti kolēģim, saņemšana |
| `js/core/profile.js` | Nodarbību vadītāja profils, izglītojamā izvēlētā nodarbību vadītāja pārbaude, kartītes koplietošana ar paroli |
| `js/ui/prefs.js` | Iestatījumi, koplietošanas un „cits nodarbību vadītājs” kartes |
| `js/core/feedback.js` | Rezultāta kods izglītojamajam (`#result=`): šifrēts kopsavilkums ar novirzes intervāliem, nodarbību vadītāja rādīšanas skats |
| `js/core/submissions.js` | Uzdevuma publicēšana, iesniegšana un imports |
| `js/core/security.js` | Incidenti, bloķējums, izglītojamā melnraksts (`routecheck:draft:<id>`) |
| `js/ui/common.js` | UI palīgfunkcijas |
| `js/ui/render.js` | Skatu izvēle, navigācija un QR renderēšana |
| `js/ui/instructor.js` | Pārskats, kartīte, iestatījumi |
| `js/ui/student.js` | Izglītojamā ievade, papīra skats, iesniegšana |
| `js/ui/tutorial.js` | Piecu soļu pamācība |
| `js/ui/review.js` | Rezultātu salīdzināšana |
| `js/ui/transfer.js` | Uzdevuma QR, incidentu un pārsūtīšanas skati |
| `js/app.js` | Notikumu apstrāde un URL inicializācija |

## Datu plūsma

Līdzšinējā lokālā vide paliek atslēgā `routecheck:v4:workspace`. Google konta darba vide, šifrēšanas iestatījumi un vadītāja žurnāls izmanto atslēgas ar Google identifikatoru `sub`. Katra cilne saglabā savu aktīvo vidi. Jaunā sesijā automātiski atver iepriekšējo izvēli tikai ar atzīmi „Atcerēties manu izvēli”. Pēdējā Google konta identifikators un e-pasts norāda uz lokālo bezsaistes kopiju. Kartīšu Drive statusam konta sinhronizācijas metadatos glabā SHA-256 kontrolsummas no pēdējās augšupielādes, ko apstiprināja Drive. Konta izvēles maiņa pārlādē cilni, lai iztīrītu aktīvās darba vides stāvokli atmiņā. Līdzšinējā Drive kopija saglabā savu formātu. Līdzšinējos vietējos datus kontā var pārkopēt ar apstiprinātu importu.

1. Nodarbību vadītājs publicē uzdevumu: rīks ģenerē ECDH un ECDSA atslēgu pārus, kas tiek saglabāti uzdevuma ierakstā.
2. `#task=` = `z` + base64url(deflate-raw(JSON)): `{v,id,title,group,n,values,graded,given,strict,rev,alarm,leaves,limit,ins,sc,start,end,ek,vk}` (`sc` — kartes mērogs tūkstošos, piem. 25 = 1:25 000; `ins` — nodarbību vadītāju saraksts izglītojamā izvēlnei, var nebūt; iesniegumā lauks `ins` — izglītojamā norādītais nodarbību vadītājs, vecos iesniegumos nav) (`start`/`end` — grupas kopīgā laika logs ms, pēc servera pulksteņa; nav, ja laiks nav ierobežots). `ek`/`vk` ir 65 baitu publiskās atslēgas. Slepenās atbildes tajā netiek ievietotas.
3. `#submit=` = base64url(`[2][flags][izglītojamā vienreizējā ECDH atslēga 65 B][iv 12 B][AES-GCM šifrteksts]`). Atslēga = HKDF-SHA-256(ECDH, salt=vienreizējā atslēga, info=`routecheck-v4-submit`). `flags&1` = saspiests saturs. Saturs ir darbs vai incidents.
4. Importējot rīks mēģina atšifrēt ar katra šīs ierīces uzdevuma atslēgu (vispirms ar aktīvā uzdevuma) un pārslēdzas uz uzdevumu, kuram kods pieder.
5. `#unlock=` = base64url(JSON) + `.` + ECDSA P-256 paraksts. Saturs: uzdevums, mēģinājums, incidents, derīguma termiņš (15 min).

## Iespējamie nākamie soļi

- Darba vides šifrēšana ar nodarbību vadītāja paroli.
- Rezultātu atzīme 10 ballu skalā pēc konfigurējamas tabulas.
- PWA/offline kešošana.
- ES moduļu arhitektūra.

## Darbu pārsūtīšana (5.5)
`workspace.pending` — iesniegumu tokeni, ko šī ierīce nevar atšifrēt (uzdevums citā ierīcē): `[{t, at}]`. Tie paliek šifrēti. Pārsūtīšanas fails: `{format:'routecheck-packets', v:1, exported, packets:[saites]}`; dators importē visas `submit=` saites no faila vai teksta (`importMany`).
Pārnešana uz citu ierīci: `{format:'routecheck-handover', v:1, exp, tasks, insDefault}` → PBKDF2-SHA-256 (250 000, sāls 16 B) + AES-GCM ar vienreizēju 6 ciparu kodu; QR daļas `RCH1:<sesija>:<nr>:<kopā>:<dati>` (≤650 rakstzīmes). Fails: `{format:'routecheck-handover-file', v:1, sealed}`. Saņemot uzdevumi tiek apvienoti (`mergeTasks`).

## Rezultāta kods izglītojamajam (6.3)

- Saite `#result=<uzdevuma ID>.<b64(iv ‖ AES-GCM)>`. Atslēga = SHA-256(`routecheck-fb1|` + uzdevuma ID + `|` + mēģinājuma ID). Mēģinājuma ID ir nejaušs un zināms tikai izglītojamā pārlūkam (`routecheck:draft:<id>`) un nodarbību vadītājam (iesniegumā), tāpēc atvērt var tikai izglītojamā paša ierīce.
- Saturs (JSON, saspiests): vārds, %, līmenis/balles, punkti, skaiti, laiku lauki un katram posmam ciparu virkne: 0 nevērtē, 1 precīzi, 2 pielaidē, 3 nav atbildes, 4 formāts, 5–8 novirzes intervāls (koordinātes 100 m / 300 m / 1 km; leņķis 10° / 30° / 90°; attālums 10 % / 25 % / 50 %), 9 atšķirīgs teksts. Pareizās atbildes, izglītojamā atbildes un novirzes zīme netiek iekļautas.
- Šifrētā rezultāta saite un mēģinājuma atslēgas sastāvdaļa paliek pārlūkā līdz desmit minūtēm no pirmās atvēršanas. Pārlāde termiņu nepagarina. Lauks `exp` paliek QR saderībai ar agrākām versijām.

## Profils un koplietošana (6.5)

- `workspace.profile = { name, check, sound }` (atpakaļsaderīgi: ja nav — tukšs). Pārneses (`routecheck-handover`) datos `from` = sūtītāja vārds.
- Iesniegumam, kas pieņemts no cita nodarbību vadītāja izglītojamā, `sub.otherIns = <profila vārds>`.
- Koplietošana: `#share=<sealWithPin(obj, parole)>` vai fails `{format:'routecheck-share-file', v:1, share}`. `obj = {format:'routecheck-share', v:1, mode:'card'|'session', from, made, record}`. `card` — tikai `title, refs, cfg, given, graded` (saņēmējs veido jaunu uzdevumu); `session` — viss uzdevums ar atslēgām, bez `subs` un `incidents` (apvieno ar `mergeTasks`).

## Pārsūtīšana un stili (6.6)

- `routecheck-handover` papildināts ar `kind: 'device'|'results'` un `from`. `results` — tikai atzīmētie darbi, `keys: null`, bez incidentiem; saņēmējs pievieno `sub.via = from` un apvieno ar `mergeTasks`.
- Stils: `routecheck:theme` = auto|light|dark|true|oled|custom, `routecheck:bg` = #rrggbb. `custom` uzstāda CSS mainīgos `<html>` elementam (bg, surface, line, ink, muted, accent…); semantiskās krāsas (ok/near/bad) nāk no gaišās/tumšās tēmas.

## 6.7
- `?present=1` — prezentācijas logs: ielādē darba vidi, pats neko nesaglabā (`presentWin`), pārzīmē pēc `storage` notikuma.
- `?preview=1&sim=real|wait|run|end` — izglītojamā skata laika simulācija (tikai iframe kopijā).
- Uzdevuma QR laukā `pts` (neobligāts): punktu nosaukumi, `n + 1` virknes ≤ 10 zīmes; nav — S, KP1 … F. Rezultāta kodā `pp`.
- `cfg.ptMode` (kp|abc|num|custom), `cfg.ptCustom`, `cfg.plan = [{ g, prep, limit, used }]` (netiek ielikti QR).
- `manifest.webmanifest`, `assets/icon-*.png`.

## 6.8
- 6.12: rezultāta kods `v: 2` — kodi rindā base36 (`r`), koordinātēm 10 X, 11 Y, 12 X un Y, 13 sajaukti vietām (v1 kodi 5–8 = nobīdes intervāls, joprojām nolasāmi); `c` = [precīzi, pielaidē, kļūdas, tukši], `nc` = pielaides punktu % , `dur` = darba ilgums s (ja zināms).
- 6.11: `#submit=` izglītojamā ierīcē bloķē tikai, ja `draftActive(d, t)` — nav `packetLink`/`sent` un `now < end + timeExtra` (bez laika — 3 h no `startedAt`/`at`); citādi `foreignWarn` (brīdinājums). Simulācija: `?preview=1&sim=<wait|run|end>&sc=<situācija>`.
- 6.10: melnrakstā arī `th` (uzdevuma saites #task=… daļa) un `at` (laiks). Pēc tiem `#submit=` saite izglītojamā ierīcē (ir melnraksts, nav darba vides ar atslēgām) atjauno pēdējo uzdevumu un izveido incidentu (`violation` ar `forced: true`); vecie melnraksti bez `th` tiek ignorēti. Nodarbību vadītāja simulācija (`?preview=1`) bloķējumu nesaglabā.
- Melnrakstā `routecheck:draft:<id>` papildus `fillMode` ('card'|'legs') un `colIdx`; atbildēs var būt palīglauki `_afrom`/`_ato` (automātiski aizpildītās vērtības), tie netiek iesniegti.
- `routecheck:student-task` norāda pēdējo atvērto uzdevumu, lai vecākas cilnes autosaglabāšana to neaizstātu. Bez šīs norādes izmanto jaunāko melnrakstu. Melnraksta `tut` papildus var saturēt daļēji ievadītos pamācības laukus un izvēlēto kartes punktu.
- Kartītes `cfg.revealLimit` un `cfg.editLimit` ir neobligāti veseli skaitļi no nulles. Uzdevuma un simulācijas QR iestatījumus glabā ar tādiem pašiem nosaukumiem. Ja iestatījums nav norādīts, darbība ir pieejama bez limita. Melnrakstā un incidenta atjaunošanas datos `fieldUsage` glabā skaitītājus pēc punkta nosaukuma vai posma un lauka. Vecākiem melnrakstiem skaitītāji sākas no nulles. Tos neiekļauj iesniegumā. Neobligātie uzdevuma lauki `fieldTypingSeconds` un `fieldRevealSeconds` nosaka redzamību (noklusējums 2 s). Atkārtotu vērtību bloķēšanu atspējo `blockSameField: false`. Atkārtota vērtība tiek aizstāta ar tukšu atbildi, bet lokālajā `fieldUsage` līdz labošanai saglabā salīdzināšanas vērtību. Papildu labojumam esošā incidenta un parakstītā atbloķēšanas QR neobligātais `fieldKey` piesaista atļauju vienam laukam. Atļauju reģistrē pēc incidenta ID un izlieto ar vienu iesniegtu labojumu.
- Kartītes `cfg.allowCalculator` pēc noklusējuma ir ieslēgts. Uzdevuma QR neobligātais `calc: 0` izslēdz kalkulatoru izglītojamā skatā. Vecākiem kodiem bez šī lauka kalkulators ir pieejams. Tāpat kartītes `cfg.showPaperCard` pēc noklusējuma ir ieslēgts. Neobligātais `paper: 0` uzdevuma un simulācijas QR paslēpj papīra kartīti un skatu pārslēgu atbilžu pārskatā.
- Telefona simulācijas saite izmanto `?preview=1&demo=1#sim=…` ar saspiestiem publiskajiem kartītes datiem. Parauga iesnieguma QR izmanto `#simwork=` un neietilpst reālā iesnieguma protokolā.
- Kartītes `cfg.coordDigits` nosaka koordinātas garumu. Uzdevuma, simulācijas un rezultāta QR laukā `digits` glabā 4, 6, 10 vai 12. Ja lauka nav, izmanto 8. Iesnieguma struktūra un atbilžu virknes paliek tādas pašas.
- Izmēģinājuma saite ar `preview=1&real=1` ieslēdz parastās pamācības, identitātes, iesniegšanas un godīgas izpildes pārbaudes. Izmēģinājumam paredzēti kartītes dati bez nodarbības atslēgām un parauga iesniegums `#simwork=`.


## Ierīces diagnostika

- `routecheck:diagnostics:v1` glabā līdz 1000 lokāliem notikumiem. JSON izlaidumā `v: 2` ir darbības laiks, darbības un iznākuma kodi, ieraksta versija un, ja zināms, kartītes un publicētā uzdevuma tehniskais ID, skenera režīms un pieejamo atslēgu statuss. `ref` ir saīsināta SHA-256 kontrolsumma no jau šifrēta QR vai pārsūtīšanas satura, vai no augstas entropijas rezerves kopijas faila. Tā ļauj salīdzināt precīzi to pašu pakotni abās ierīcēs. Agrāki ieraksti paliek lasāmi ar sākotnējiem laukiem. Žurnālā neglabā mēģinājumu ID, vārdus, iesniegumus, QR saturu, paroles, atslēgas vai brīvas formas kļūdu tekstu.
- Diagnostikas eksports `v: 3` pievieno eksportēšanas brīža `snapshot`: pārlūka un pulksteņa stāvokli, glabātuves lasāmību, kartīšu publicēšanas laikus un tehniskos iestatījumus, atslēgu derīguma pārbaudi un publisko daļu kontrolsummas. Rindā esošajiem QR izmanto to pašu kartītes piemeklēšanu kā saņemšanā, saglabājot tikai tehnisko iznākumu un atsauci. Pārbaude neraksta pārlūka darba vidē un nenovērtē iesniegumus.
- Pieci pieskārieni pogai „Par rīku” pašā sadaļā ieslēdz izstrādātāja režīmu (`routecheck:developer-mode`). Režīms ļauj lejupielādēt JSON un to pēc vajadzības kopīgot. Izslēgšana paslēpj šīs vadīklas. Žurnāls veidojas arī tad, kad izstrādātāja režīms ir izslēgts. Dati paliek vietējā glabātuvē ārpus darba vides un rezerves kopijām.


## Nodarbības pārņemšana

Meklējot iesniegumu, jāatšifrē pakete ar uzdevuma atslēgu un jāpārbauda tajā esošais publicētā uzdevuma ID. Dublikāta atslēga ir mēģinājuma ID šā uzdevuma ierakstā. Skenera kadru atkārtojumu ierobežojums nav lietotnes rezultātu reģistrs. Gaidošos kodus drīkst atkārtoti apstrādāt pēc atslēgu ielādes. Pieņemto kodu izņem no gaidošo saraksta.

Ja importē tas pats publicētais ID ar vienādām publiskajām atslēgām, kura saņēmēja kopijai trūkst starta laika, mēģina pārņemt saņemto derīgo laika logu. Jau pieņemtu laika logu un saņemtos darbus imports nepārraksta. Vienā nodarbībā laiku vada viena ierīce.

Papildinājumi saglabā atpakaļsaderību. Izglītojamā melnrakstā neobligātais `tut.calcOpened` atceras kalkulatora izmēģināšanu. Rezultāta QR v2 neobligātais `tl` satur pielaides katram posmam secībā X, Y, grādi un metri. Jaunie koordinātu kodi 14–17 atšķir sajauktu kilometra kvadrātu, sajauktu punkta daļu, kļūdu kvadrātā un kļūdu punkta daļā. Esošie kodi joprojām atveras.

## Pārkārtošanas uzdevumi

Pārkārtojuma ierakstam ir neobligāts `retake` lauks ar iepriekšējā uzdevuma ID, dalībniekiem un iepriekšējiem vērtējumiem izveides brīdī. Pārkārtojumam ir savs publicētais ID un atslēgas. Dalībnieku saraksts ir nodarbību vadītāja darba vidē. Saņemot iesniegumu, vārdu un grupu salīdzina ar sarakstu. Tā ir iesnieguma pārbaude bez izglītojamā autentifikācijas.

No 6.26.5 pārkārtojumu hierarhiju veido no esošās `retake.source` saites līdz sākotnējai grupai. QR, atslēgas un iesniegumi saglabājas tajā pašā ierakstā. Ja grupas ieraksts vēl nav importēts, pārkārtojums ir pieejams atsevišķi līdz grupas saņemšanai.

## Skolas nosaukums un arhivētie rezultāti

Neobligātais `school` lauks kartītēs un uzdevuma QR paredz skolas ieteikumu. Izglītojamā ievade `studentSchool` glabājas melnrakstā un apturētā darba datos. Iesniegumā un incidentā skola ietilpst šifrētajos datos. Agrākie uzdevumi un līdzšinējie iesniegumi var būt bez skolas.

Saglabātais iesnieguma `task` lauks satur sākotnējo publicētā uzdevuma ID. Parastā rezultāta QR atslēgu atvasina no tā un iesnieguma mēģinājuma ID. Agrākiem iesniegumiem bez `task` atjaunošanai izmanto `~archive` rezultāta prefiksu un jau esošo 72 bitu nejaušo mēģinājuma ID. Lietotnes skeneris pārbauda ekrānā atvērto iesniegto mēģinājumu. Atverot saiti no kameras, pārlūks mēģina atšifrēt rezultātu ar saviem saglabātajiem iesniegtajiem mēģinājumiem. Parastie rezultātu QR paliek saderīgi.

## Konts un glabāšana ārpus ierīces

Šobrīd RouteCheck ir statiska lietotne. Google pierakstīšanās nodrošinātu nodarbību vadītāja identitāti. Uzdevumu glabāšanai un nodošanai atsevišķi jāizveido aizmugursistēma ar datubāzi.

1. **Identitāte un piekļuve.** Pieslēgt Google ar OpenID Connect. Serveris pārbauda identitāti un pārvalda organizācijas dalību un tiesības konkrētai nodarbībai. Kolēģi uzaicina nodarbībai ar konkrētu lomu, piemēram, saņemt iesniegumus vai arī atbloķēt.
2. **Kartīte, nodarbība un iesniegums.** Glabāt kartītes redakciju atsevišķi no nodarbības un tās starta laika. Sākta nodarbība piesaistīta vienai redakcijai un vienam QR. Iesniegumu unikālā atslēga datubāzē ir nodarbības ID kopā ar mēģinājuma ID. Atkārtotam pieprasījumam serveris atgriež jau saglabāto iznākumu. Labotam darbam saglabā redakciju, lai vecs QR to nevar pārrakstīt.
3. **Atslēgas un izglītojamo dati.** Pirms ieviešanas jāizvēlas, vai nodarbību privātās atslēgas glabā organizācijas pārvaldītā, šifrētā atslēgu krātuvē vai izsniedz tikai atļautām nodarbību vadītāja ierīcēm. Katram lēmumam ir atšķirīgas atkopšanas un piekļuves prasības. Dokumentē glabāšanas termiņus, piekļuves auditu, rezerves kopijas un atjaunošanu. Izglītojamajam Google konts nav nepieciešams šī piekļuves modeļa dēļ.
4. **Droša pāreja.** Vispirms sinhronizē nodarbību vadītāju kartītes un arhīvus un izmēģina ar izdomātiem datiem. Pēc tam ievieš aktīvas nodarbības koplietošanu, bezsaistes rindas un saņemšanas apstiprinājumus. Atzīmes ierakstam jābūt izsekojamam līdz konkrētai saglabātai iesnieguma redakcijai.


## Izglītojamā darba iziešana un QR maršruti

Godīgas izpildes režīmā `visibilitychange` un `pagehide` reģistrē iziešanu uzreiz, kad pārlūks tos piegādā. Datorā un telefonā loga fokusa zudumu reģistrē arī tad, ja lapa ir redzama. Vienu pārslēgšanos atzīmē vienreiz, līdz lapa ir redzama un darba logs atgūst fokusu. `hiddenAt` vēl tiek nolasīts, lai atjaunotu agrāk saglabātu, neieskaitītu iziešanu.

Uzdevuma QR, atbloķēšanas QR un rezultāta QR apstrādā arī jau atvērtā cilnē. Koplietošanas saite atver paroles skatu bez nodarbību vadītāja navigācijas. Nodarbību vadītāja darba vidi ielādē pēc koplietošanas datu atšifrēšanas un pārbaudes. Ja ierīcē ir iesākts izglītojamā darbs un nav nodarbību vadītāja atslēgu, arī lietotnes pamatsaite atjauno šo darbu. Šie skatu noteikumi neveido lietotāju autentifikāciju.

Pēc kartītes atkārtotas publicēšanas iesniegumam saglabā sākotnējo uzdevuma ID. Saņemot kodu, priekšroka ir publicētajam ID vai pierādāmai saistībai ar agrāk saņemtu darbu. Ja publicētais ID vairs nav atrodams, der viena kartīte, kuras atslēga atšifrē iesniegumu. Vērtēšanai vajadzīga atbilstošā kartītes struktūra.

Pēc iesnieguma QR izveides RouteWrite dzēš aizpildīto `routecheck:draft:<id>` un aizstāj to ar `routecheck:completion:<id>`. Tur līdz desmit minūtēm glabā šifrēto iesnieguma saiti un informāciju rezultāta atvēršanai. Jaunam iesniegumam saglabā arī ar nejaušu AES-GCM atslēgu šifrētu labošanas kopiju. Tās atslēga ir labošanas atļaujas pieprasījuma QR šifrējumā, kas adresēts uzdevuma atslēgai. Vadītāja ierīcē pieprasījumi glabājas nodarbības `permissions` sarakstā ar saņemšanas un izsniegšanas laiku. Atverot vai importējot 6.16.20 darba vidi, vecos labošanas pieprasījumus no `incidents` pārvieto uz `permissions`, saglabājot QR sasaisti. Vadītāja parakstītā atļauja atgriež atslēgu, šifrētu konkrētās ierīces vienreizējai ECDH atslēgai, un ir derīga līdz iesnieguma termiņa beigām. Veiksmīga atļaujas izmantošana aizstāj iesniegumu ar trīs minūšu melnrakstu. Melnraksts, iesniegums un rezultāta QR pēc labošanas izmanto pieaugošu versijas numuru, lai pēc atkārtotas iesniegšanas nederētu vecāks QR. Pēc rezultāta saņemšanas saglabā tikai šifrēto rezultāta saiti ar atsevišķu desmit minūšu termiņu. Pēc termiņa paliek pabeigšanas atzīme, bez QR un mēģinājuma ID. Vecus iesniegtus melnrakstus pārceļ, skaitot termiņu no to saglabāšanas laika. Aktīvu incidentu glabā atsevišķi un pārskata laiku bloķēšanas laikā aptur.

## 6.17 — grupas, beigšana, dzēšana, koordinātu ievade
- `cfg.plan` (6.7 „Sagatavotās grupas”) vairs netiek lietots. Ielādējot darba vidi un importējot kopiju, `migratePlans()` katru neizmantotu rindu ar nosaukumu pārvērš par grupas nodarbību (`cardId`, `cfg.prep`, `cfg.limit`, bez QR), izmantotās rindas izmet un `cfg.plan` dzēš.
- Grupas ierakstam var būt `closed` (ms laiks) — „Beigt nodarbību”. `groupPhase()`: `draft` | `before` | `running` | `open` | `ended`; `sessionCategory()` `closed` uzskata par noslēgtu. Izglītojamo telefonos laiks no tā nemainās.
- Prezentācijas logs `?present=1&rec=<ieraksta id>` rāda konkrēto grupu un nemainās, ja galvenajā logā atver citu.
- Uzdevuma QR var saturēt `ce: 'seq' | 'square'` — nodarbību vadītāja noteikta koordinātu ievades secība (`cfg.coordEntry`). Bez lauka izglītojamais izvēlas pats (`routecheck:coordEntry` šajā ierīcē, noklusējums secīgi). Nezināmu vērtību noraida.
- Koordinātu lauks ievades laikā var saturēt `_` tukšajām vietām („vispirms kvadrāts”, piem. `12__56__`). Šāda vērtība nav derīga koordināte (vērtēšanā — nepareizs formāts), līdz visi cipari ievadīti.

## 6.18 — lauku atvēršana pēc kārtas
- Uzdevuma QR var saturēt `rw: 1` (`cfg.revealWatch`). Izglītojamā pārlūks skaita atvērtos laukus: 3 dažādi lauki 60 s laikā bez labošanas starpā → notikums `Lauki atvērti pēc kārtas bez labošanas (iespējams ekrānuzņēmums) — <punkti>` iesnieguma `events`. Gala kartītes pārskatā (`subview === 'preview'`) neuzskaita. Citu vērtību noraida.
- 6.18.2: kartītes (`cardTemplate`) pārskats `templateHome()` skaitļus un pēdējos darbus ņem no visām `groupSessions(cardId)`. `familyResults()` katras grupas darbus vērtē ar tās `refs`/`cfg`/`given`/`graded`, uz brīdi nomainot globālos mainīgos un tos atjaunojot (`finally`). Datu formāts nemainās.

## 6.19 — kļūdu iemesli un kopsavilkuma priekšskatījums
- Rezultāta koda (`v: 2`) lauku kodi papildināti: 18 leņķis ~180°, 19 ~90°, 20 pretēji pulksteņa rādītājam, 21 leņķis neprecīzs (≤ max(3× pielaide, 10°)), 22 attālums ×10, 23 ×1000, 24 ×2, 25 attālums neprecīzs (≤ max(3× pielaide, 10 %)), 26 koordinātes neprecīzas (katrā daļā ≤ max(3× pielaide, 10 vienības 8 ciparu koordinātēm / 1 — 6 ciparu)), 27 ievadīts otra punkta („no”/„uz”) koordināte. Formāts nemainās; vecākas versijas nezināmu kodu rāda kā kļūdu bez teksta.
- `fbExplain()` dod veidu (neprecizitāte/kļūda), skaidrojumu un piemēru ar izdomātiem skaitļiem — pareizās atbildes kodā joprojām netiek iekļautas. Iemesls dažos gadījumos (180°, X/Y sajaukti) ļauj izglītojamajam atvasināt pareizo atbildi.
- `feedbackBody()` ir kopīgs izglītojamā kopsavilkumam un nodarbību vadītāja priekšskatījumam (`fbPreviewOn` rezultātu lapā).
- 6.26.3: kodi 32–35 apzīmē koordinātu kvadrāta numuru un attālumu grupēšanas secību iesniegtajā atbildē. Tie ir esošā base36 formāta kodi, bez jauniem datiem par darbībām vai pareizajām atbildēm.
- 6.19.1: kods 28 — abu leņķu summa ap 180° (v + p ≈ 180°). `fbExplain()` skaidro arī novirzes intervālus 5–8 (pēc lauka veida) un X/Y kļūdas 10–12.
- 6.19.1: kods 29 — vienas daļas kvadrāta numura cipari otrādi (punkts kvadrātā un otra daļa — kā kodam 26), 30 — divi blakus cipari otrādi. `resultFacts()` (tikai nodarbību vadītājam) salīdzina ievadīto un pareizo pa daļām ciparos (kvadrāts, punkts kvadrātā), bez metriem.
- 6.19.1: kods 31 — punkta cipari kvadrātā otrādi. Kodi 29–31 tiek piešķirti, ja otra ass ir pareiza vai neprecīza (≤ max(3× pielaide, …)).

## 6.20 — darbību žurnāls un līdzības
- Iesniegumā jauns neobligāts lauks `act: { v: 1, f, n?, b? }`. `f` — 4 zīmes base36 katram laukam rindā posms × lauks (`fields` secībā): pirmā ievade 5 s vienībās (2 zīmes), izmaiņu skaits, dzēšanu skaits (pa 1 zīmei, līdz 35); neaizpildīts — `----`, beigu `-` nogriezti. `n` — pogu nosaukumi (≤ 60, `[A-Za-z0-9:=._-]{1,24}`), `b` — `indekss[.laiks5s]` ar komatiem, laiks no iepriekšējās pogas (≤ 80 pogas). Vērtības netiek iekļautas. `cleanAct()` nederīgu žurnālu izmet; vecie iesniegumi bez `act` darbojas kā līdz šim.
- Melnrakstā (`routecheck:draft:<id>`) un bloķēšanas ierakstā (`rc32-lock-<id>`) jauns lauks `activity: { f: { 'posms.lauks': [pirmā s, pēdējā s, izmaiņas, dzēšanas, aktīvais ms, pēdējās ms] }, b: [[s, nosaukums]] }`; trūkstošs — tukšs.
- `similarityReport()` (js/core/similarity.js) — pāri ar vienādām nepareizām atbildēm (≥ 2) vai kopīgām neparastām pārejām (≥ 4 un ≥ 50 % mazākās kopas); pogu līdzība (LCS ≥ 90 %, ≥ 8 pogas) tikai kā papildu signāls; pārrakstīšanas paraugs — ≥ 6 lauki ar ≤ 15 s starpu bez dzēšanas pēc ≥ 60 s pauzes.

## 6.21 — dalītais QR
- Izglītojamā ekrāna kods, kas garāks par 600 zīmēm, tiek rādīts kā `RCS1:<FNV-1a kontrolsumma base36>:<nr>:<kopā>:<teksta daļa>` (2–20 daļas pa ~400 zīmēm), daļas mainās ik pēc 800 ms. Saturs nemainās — salikts teksts ir tā pati saite (`…#submit=…`); šifrēšana tāda pati. `takeSplitPart()` savāc daļas, pārbauda kontrolsummu un atkārtotas daļas pēc salikšanas izlaiž. Vecāks skeneris `RCS1:` neatpazīst — vadītāja ierīcei jābūt ≥ 6.21.

## 6.22 — īsais kods (sagatave)
- `js/core/shortcode.js`: `SHORT_CODE.provider = { put(text, { kind, ttlMs }) → kods, get(kods) → teksts }`. Kamēr `provider` nav iestatīts, poga „Rādīt īso kodu” parāda, ka serveris nav pieslēgts, un `shortCodeResolve()` 5 simbolu ievadi noraida ar skaidru paziņojumu — nekas netiek sūtīts. Alfabēts bez 0/O/1/I, garums 5; `shortCodeParse()` normalizē ievadi.
- Kad pieslēgts: „Rādīt īso kodu” (`shortGive`) nosūta `currentQrText()` — to pašu tekstu, ko rāda QR (iesniegumi/incidenti šifrēti vadītājam); izglītojamā sākumlapas lauks un „Saņemt darbus” → „Ielīmēt saiti vai kodu” 5 simbolu kodu vispirms pārvērš saitē ar `shortCodeGet()`.
- Prasības serverim: derīgums ≤ 30 min, kods vienreizējs, mēģinājumu ierobežojums, glabā tikai saņemto tekstu.

## 6.23 — žurnāla analīze
- `js/core/insights.js`: `actInsights(sub, i, sim, group)` → `[{ level: 'warn'|'info', title, text }]`; `insightsGroup()` — grupas mediāna sekundēs uz aizpildītu lauku. Robežas: pauze ≥ 180 s (warn, ja darbā ir iziešanas), „ļoti ātri” < 0,5 × grupas mediāna, neparasta secība ≥ max(5, posmi/2) pārejas, „neviena labojuma” ≥ 8 lauki bez dzēšanas. Datu formāts nemainās.

## 6.24 — sinhronizācija starp ierīcēm
- `js/core/cloud.js`, konfigurācija `js/core/cloud-config.js` (`window.ROUTECHECK_CONFIG.googleClientId`). Google Identity Services (token client) ar `openid email drive.appdata`; Drive REST v3 no pārlūka.
- Fails `routecheck-workspace.rcsync` lietotnes mapē: `{ format: 'routecheck-cloud', v: 1, kdf: 'PBKDF2-SHA256', iter, salt, iv, z, data, at }`; `data` = AES-GCM(deflate-raw(JSON `{ workspace: { tasks, tomb, pending, insDefault, profile }, from, device }`)). Atslēga = PBKDF2(parole, salt, 310 000) — glabājas ierīcē `routecheck:cloud` (`{ email, key, salt, fileId, remoteMod, lastSync }`), parole netiek glabāta.
- Darba vidē (`routecheck:v4:workspace`) jauni lauki: ieraksta `mt` (pēdējās izmaiņas laiks, neskaitot `subs`/`incidents`/`permissions`) un `workspace.tomb` (`{ ierakstaId: dzēšanas laiks }`). Trūkstoši — 0/tukši; vecās kopijas darbojas.
- Apvienošana (`cloudMerge`): ieraksts ar lielāku `mt` uzvar; darbi apvienoti pēc `id` (augstāka `returnRevision` uzvar), incidenti pēc `incidentId`, atļaujas ar `mergePermission`; `tomb` ≥ `mt` → ieraksts dzēsts. Pēc apvienošanas aktīvā ieraksta dati tiek ielādēti bez lapas un izvēles maiņas.


### Profila sinhronizācija (6.25.0)
`workspace.profile.mt` — profila vārda pēdējās maiņas laiks (ms). Sinhronizācijā uzvar profils ar lielāko `mt`; vecie dati bez `mt` tiek ielādēti ar `mt: 0`. Google vārds un bilde glabājas tikai `routecheck:cloud` (`name`, `pic`, `who`), nevis darba vidē.
