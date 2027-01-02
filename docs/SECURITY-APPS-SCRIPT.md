# Apps Script servera drošības pārskats (2026-12-19)

Serveris: `server/apps-script/Code.gs` (V2), izvietots kā publiska tīmekļa lietotne («Izpildīt kā: Es», «Piekļuve: Ikvienam»). Izvietošana: [APPS-SCRIPT.md](APPS-SCRIPT.md).

## Ko serveris redz un glabā (datu minimizācija)

| Dati | Glabā | Kāpēc droši |
|---|---|---|
| Kods, veids, izveides un beigu laiks, nolasījumu skaits | jā, līdz termiņam (≤ 12 h kodiem, ≤ 14 d iesūtnei) | nepieciešams kodu darbībai |
| QR teksts (uzdevuma saite vai iesniegums) | jā, līdz nolasīšanai vai termiņam | iesniegumi, incidenti un atbloķēšana ir šifrēti vadītāja atslēgai, serveris tos nevar izlasīt. Uzdevuma saite satur kartītes jautājumus, nevis atbildes. |
| Iesūtnes atslēga | tikai SHA-256 jaucējvērtība | ar zagtu tabulu iesūtni nevar atvērt |
| Vārdi, e-pasti, konti, IP adreses, pārlūka dati | **nē** | Apps Script tos nedod, un kods tos nepieprasa |

Tabula «Route īsie kodi (automātiski)» atrodas izvietotāja Google Drive un ir pieejama tikai viņam. Ikdienas `cleanup()` dzēš beigušos ierakstus.

## Pārbaudītie riski un aizsardzība

| Risks | Aizsardzība | Atlikušais risks |
|---|---|---|
| Koda uzminēšana (32⁵ ≈ 33,5 milj.) | ne vairāk kā 60 neveiksmīgu nolasījumu minūtē visiem kopā. Vienreizējs kods derīgs 30 min, uzdevuma kods 12 h. | Pie 60/min uzminēšanas iespēja ir ~0,05 % stundā uz katriem 1000 aktīviem kodiem. Iegūtais teksts ir šifrēts vai ir tikai uzdevuma saite. |
| Iesūtnes atslēgas minēšana | 128 bitu atslēga; pēc 20 kļūdām minūtē visi mēģinājumi tiek atteikti | nav praktiska |
| Servera piepildīšana | līdz 120 ierakstiem minūtē, 5000 dienā, 2000 aktīviem kodiem, 60 000 rakstzīmēm tekstā, 500 darbiem iesūtnē | uzbrukuma laikā kodi var atbildēt «aizņemts» vai «pilns» |
| Patvaļīga satura glabāšana | pieņem tikai drukājamas ASCII rakstzīmes un tekstu ar Route saites formu (`task=`, `submit=` …); nezināmi veidi tiek noraidīti | var noglabāt base64 datus līdz 60 KB uz ≤ 12 h. Tas nav izmantojams kā publiska failu glabātuve. |
| Formulu vai skaitļu ievadīšana tabulā | tabulām ir teksta formāts, un katra teksta daļa sākas ar `~` | nav |
| Pikšķerēšana caur uzdevuma kodu | RouteWrite no teksta ņem tikai `#task=…` daļu un nepāriet uz svešu adresi. Kods ir nejaušs, uzbrucējs to izvēlēties nevar. | tāds pats kā viltota QR iedošana klātienē |
| Atteikums (DoS) | serveris tikai papildina QR. QR, saite un darbs strādā bez tā; klientam ir 12 s taimauts un skaidrs paziņojums. | īsie kodi uz laiku nepieejami |
| Darba pazaudēšana attālināti (iesūtne V2) | kvīts ar satura kontrolsummu. Atkārtota sūtīšana ar to pašu ID nerada dublikātu, cits saturs ar to pašu ID dod `conflict`. Vadītājs darbu nolasa un apstiprina tikai pēc saglabāšanas, līdz tam darbs paliek serverī. Dalībnieks var pārbaudīt stāvokli. | nav (klienta puse vēl jāpieslēdz) |
| Attālinātā uzdevuma saite (V3 `rtask`) | daudzreizējs kods ar vadītāja izvēlētu termiņu (≤ 30 dienas); satur tikai uzdevuma saiti (bez pareizajām atbildēm); tas pats teksts dod to pašu kodu; uzminēšanas ierobežojumi kā īsajiem kodiem | kods derīgs līdz termiņam visiem, kam tas ir — tāpat kā saite |
| Atbildes kanāls (V3 `reply`, `result=`, `unlock=`) | dalībnieks izveido savu iesūtni (atslēga tikai viņa ierīcē) un nodod tikai tās id; vadītāja atbilde ir šifrēta; nolasīt var tikai ar atslēgu | — |
| E-pasta paziņojumi (V3 `inbox.mail`) | adresi iestata/dzēš tikai ar iesūtnes atslēgu; vēstulē nav satura, vārdu vai saites uz darbu; ne biežāk kā reizi 10 min vienai iesūtnei; dienas kvotas pārbaude; kļūda e-pastā nekad netraucē saglabāšanu | serveris zina vadītāja e-pastu (tabulā `inboxes`) |
| E-pasta apstiprināšana (V4 `mail.start`, `mail.verify`) | adresi pieslēdz tikai ar 6 ciparu kodu no e-pasta (15 min, 5 mēģinājumi, jauns kods pēc 1 min, 10 pieprasījumi minūtē); serverī glabājas tikai jaucējvērtības (pāris e-pasts + vadītāja noslēpums, kods) — ne adrese kodu tabulā, ne pats kods; `inbox.mail` pieņem tikai apstiprinātu pāri |
| Attālinātā darba vērtēšana (V7 `session.open`, `work.submit`, `work.result`, `session.allow/revoke`, `grade.release`) | Serveris vērtē tikai darbu, kas iesniegts autorizētā sesijā: nejauša 256 bitu sesijas atslēga (serverī jaucējvērtība), piesaistīta iesūtnei, uzdevumam, mēģinājumam un dalībnieka ID; viena sesija mēģinājumam; vietu skaits uzdevumam (kopīgā saite) vai vienreizējs individuālais kods; termiņš un darba laiks pēc servera pulksteņa. `work.submit` atomāri (LockService) saglabā šifrēto darbu, atbilžu SHA-256 un vērtējumu; atkārtojums ar to pašu darbu → tas pats rezultāts, citas atbildes → noraidīts. Detalizēts kopsavilkums pēc noklusējuma tikai pēc grupas beigām. Master salīdzina servera atbilžu kontrolsummu, mēģinājumu, ID un uzdevumu ar atšifrēto darbu un brīdina par neatbilstību. Servera incidenti glabājas serverī (30 d) un tiek parādīti Master. Vecā `grade.check` slēgta. **Atlikušie riski:** kopīgās saites režīmā serveris nepārbauda, kas ir dalībnieks — neizmantotās vietas var izmantot cits (lai to novērstu: individuālās saites); serveris nevar atšifrēt darbu, tāpēc atbilžu un darba sakritību pārbauda Master pēc saņemšanas (nevis serveris pirms kopsavilkuma); detalizētā režīmā «uzreiz» lauku kodi ir redzami uzreiz. | viltoti / atkārtoti vērtēšanas pieprasījumi, atbilžu minēšana |
| Izvietotāja konta kompromitācija | serverim ir tikai savas tabulas piekļuve (`SpreadsheetApp`, `CacheService`, `LockService`) | sargā Google konta 2FA |
| Google kvotas | Apps Script dienas kvotas ar lielu rezervi vienai organizācijai | daudzu organizāciju gadījumā vajadzēs savu serveri vai vairākus izvietojumus |

## Ieteikumi lietotājam

1. Izvietotāja Google kontam ieslēdz divpakāpju verifikāciju.
2. Tabulu «Route īsie kodi (automātiski)» nekopīgo ar citiem.
3. Pēc koda atjaunināšanas izvietošanu tikai rediģē, «Jauna versija», lai URL nemainās.
5. V3 prasa e-pasta sūtīšanas atļauju (MailApp): to apstiprina, palaižot `install` pēc atjaunināšanas. Ja e-pastus nevēlies, adresi Master neievadi — serveris tad neko nesūta.
4. Ja redzi neparastu slodzi, Apps Script «Izpildes» sadaļā vari izvietošanu uz laiku apturēt. QR turpinās darboties.

## Pārbaudes

- `tests/apps-script.cjs` (palaiž `tests/module-flow.cjs`): visi iepriekš minētie gadījumi ar Google servisu imitācijām.
- Reālais serveris: izstrādātāja panelis → «Lietotne» → «Pilna servera pārbaude». Rezultāts tiek ierakstīts žurnālā.

## V10

Režīms `all` — «kad visi iesnieguši vai pēc saites termiņa» (RouteMaster V5.13.0).

- **Kas skaitās:** viena sesija, kurai ir iesniegts darbs laikā un statuss `submitted`, `received` vai `edit` (atļauta labošana — tas pats dalībnieks netiek skaitīts divreiz). Unikāli pēc dalībnieka ID (kopīgā saite) vai personīgā koda jaucējvērtības (individuālās saites). Neskaitās: nokavēti darbi (`late`), anulētas sesijas, sākti bet neiesniegti darbi, noraidīti pieprasījumi (nederīgs formāts, mainītas atbildes, dublikāti, konflikti).
- **Paredzētais skaits** — publikācijas apstiprinātais vietu skaits (`meta.seats`); politika publikācijai nav maināma (`access-locked`), tāpēc vietu samazināšana nevar izraisīt priekšlaicīgu izsniegšanu.
- **Lēmums** — tikai serverī, `work.submit` bloķētajā darbībā pēc darba saglabāšanas; pārlūks to nevar izraisīt. Pierakstīts vienreiz (`releases` 6.–7. kolonna) un netiek atsaukts (arī ja vēlāk anulē sesiju).
- **Kopīgā saite:** automātiskā izsniegšana atver arī īso kopsavilkumu un nozīmē grupas beigas (jaunas sesijas netiek atvērtas). Atļautā labošana pēc tam joprojām iespējama; detalizētais kopsavilkums atbilst jaunākajam pieņemtajam darbam.
- **Gala vērtējums** netiek apstiprināts — to joprojām apstiprina vadītājs Master.
- **`grade.status`** — tikai ar iesūtnes atslēgu; atdod skaitus, laiku un pamatojumu, bez vārdiem un atbildēm; ierobežots (600/min kopā).
- **Ierobežojumi:** ja vietu skaits lielāks par dalībniekiem, automātiskā izsniegšana nenotiek — paliek saites termiņš vai «Beigt nodarbību». Viens cilvēks kopīgajā saitē ar vairākiem ID var aizpildīt vietas (kā V9 — kopīgā saite identitāti nepārbauda). Bez saites termiņa un ar nepilnu iesniegumu skaitu izsniegšana gaida vadītāja «Beigt nodarbību».
- **Testi:** `tests/apps-script.cjs` (V10 bloks): neizsniedz pirms visiem, izsniedz pēc pēdējā derīgā, dublikāti/nederīgi/nokavēti/anulēti neskaitās, labošana netiek skaitīta divreiz un tās detalizētais kopsavilkums atbilst jaunākajam darbam, izolācija, termiņš, V9 režīmi nemainīti, politikas maiņa noraidīta.

## V11 (iekļauts V12)

- **Kas mainās:** `gradeKey` pieņem arī `cfg.columns`. Pārbauda: ne vairāk kā 14 kolonnu, secība sakrīt ar `fields`, nav atkārtojumu, iekšējais nosaukums ir standarta vai `c` + 3–10 mazie burti un cipari, veids no slēgta saraksta, nosaukums līdz 40 rakstzīmēm. Viss cits → `bad-spec`.
- **Dati:** tāpat kā V10. Kolonnu nosaukumi glabājas kopā ar vērtēšanas datiem un beidzas tajā pašā termiņā. Kopsavilkumā dalībnieks saņem kolonnu nosaukumus un pielaides (tāpat kā līdz šim standarta laukiem), nevis pareizās atbildes.
- **Testi:** `tests/apps-script.cjs`, `tests/server-grading.cjs` (atteikumi), `tests/card-columns.cjs` (serveris vērtē tāpat kā RouteCheck), `tests/card-columns-remote.cjs`.

## V12 (izvietots)

- **Kas mainās:** `grade.final` pieraksta vadītāja apstiprinātu gala vērtējumu (laiks un procenti) vai atsauc to (`percent: null`). `work.result` un `work.submit` atbildei pievieno `final`, bet tikai tad, kad dalībniekam jau ir pieejams kopsavilkums.
- **Kas drīkst:** tikai iesūtnes atslēgas turētājs. Dalībnieks ar savu sesiju redz tikai sava jaunākā pieņemtā darba stāvokli.
- **Darba versija:** apstiprinājums pieder konkrētam pieņemtajam darbam. Kvīts pārbaude atsaka apstiprinājumu citai versijai (`stale`), un pēc labošanas stāvoklis atkal ir «gaida».
- **Dati:** tabula `finals` — iesūtne, ieraksts, laiks, termiņš, procenti. Bez vārdiem un atbildēm; beidzas kopā ar rezultātu. Ierobežojums 300/min kopā.
- **Testi:** `tests/apps-script.cjs` (V12 bloks), `tests/result-status.cjs` (pārlūkā, arī ar serveri pirms V12).

## V13 (tikai testa vidē)

- **Kas mainās:** ja skripta rekvizītā `LICENCE_KEY` ir atslēga, `inbox.create` un `put` ar **jaunu** uzdevuma tekstu (`task=`) prasa lauku `ticket`: beigu laiks, nejaušs skaitlis un HMAC-SHA256 paraksts. Citādi atbilde ir `no-licence`. Bez atslēgas viss strādā kā V12.
- **Ko neprasa nekad:** dalībnieka pieprasījumi, darbu saņemšana un apstiprināšana, vērtēšana, rezultātu un atbloķēšanas saites, jau izdots kods tam pašam uzdevumam.
- **Dati:** atļaujā nav ziņu par personu, un to neglabā.
- **Testi:** `tests/apps-script.cjs` (V13 bloks); ar īstu licenču serveri `licences/tests/walk.mjs` privātajā repozitorijā; izvietotajā vidē `test-env/smoke.mjs`.
