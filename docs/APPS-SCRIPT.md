# Īso kodu serveris (Google Apps Script)

Serveris ļauj dalībniekam atvērt uzdevumu ar 5 simbolu kodu, nevis QR. Tas ļauj arī nodot iesniegumu, incidentu vai atbloķēšanu ar kodu, ja kamera nedarbojas. Klienta puse jau ir RouteCheck: poga «Rādīt īso kodu» pie QR un lauks «Uzdevuma saite vai kods» RouteWrite sākumā. Kamēr serveris nav pieslēgts, rīki skaidri saka, ka kods netiek izveidots un nekas netiek sūtīts.

Kods: [`server/apps-script/Code.gs`](../server/apps-script/Code.gs). Tests ar Google servisu imitācijām: `node tests/apps-script.cjs` (palaiž arī `tests/module-flow.cjs`).

## Ko serveris glabā

- Tikai to tekstu, kas jau ir QR kodā: uzdevuma saiti vai šifrētu iesniegumu. Dalībnieku darbi ir šifrēti vadītāja atslēgai, tāpēc serveris tos nevar izlasīt.
- Koda tabulā ir kods, veids, izveides un beigu laiks, nolasījumu skaits un teksts. Nav vārdu, kontu, IP adrešu vai paroļu.
- Uzdevuma kods (`task`) ir daudzreizējs, jo visa grupa to ievada vienā nodarbībā. Tas derīgs līdz 12 h. Ja to pašu uzdevumu sūta vēlreiz, atgriežas tas pats kods.
- Pārējie kodi (`submission`, `incident`, `unlock`, `permission`, `result`) ir vienreizēji un derīgi līdz 30 min.
- Pieņem tikai Route saišu tekstu (`task=`, `submit=`, `incident=`, `unlock=`, `permission=`, `result=`, `receipt=`), līdz 60 000 rakstzīmēm.
- Neveiksmīgi meklējumi ir ierobežoti līdz 60 minūtē, ieraksti līdz 300 minūtē. Tā 5 simbolu kodu (32⁵ ≈ 33 milj.) nevar uzminēt.
- Katru dienu plkst. 3:00 darbojas `cleanup()`, kas dzēš beigušos kodus. Šī regulārā darbība arī uztur projektu aktīvu.

**Iesūtne attālinātiem darbiem (V2):**
- `inbox.create` → `{inbox, key}`.
- `inbox.put {inbox, id, text}` → kvīts `{id, at, sha}`. Atkārtota sūtīšana ar to pašu `id` dod to pašu kvīti, cits saturs ar to pašu `id` dod `conflict`.
- `inbox.status {inbox, id}` → `{stored, delivered}`.
- `inbox.take {inbox, key}` darbus nolasa, bet nedzēš.
- `inbox.ack {inbox, key, ids}` dzēš tikai tos darbus, ko vadītājs jau saglabājis.

**Izvietotās versijas (2026-12-26):** publiskais serveris «Route īsie kodi» ir **V12**, un to lieto gan produkcija, gan vecā adrese ar V5.13.3. Adrese kopš pirmās izvietošanas nav mainījusies. Bez servera viss strādā ar QR un saiti. Drošība: [SECURITY-APPS-SCRIPT.md](SECURITY-APPS-SCRIPT.md).

Zemāk versiju sadaļas ir vēsture: ko katra pievienoja un kā to izvietoja. Jaunai versijai seko pēdējās sadaļas soļiem.

## Izvietošana (vienreiz, ~10 min)

1. Atver <https://script.google.com> ar kontu, kam piederēs serveris (ieteicams CADET konts) → **Jauns projekts**. Nosaukums: «Route īsie kodi».
2. Izdzēs sākotnējo kodu, ielīmē visu `server/apps-script/Code.gs` saturu un saglabā.
3. Augšā izvēlies funkciju **install** → **Palaist**. Atļauj piekļuvi, kad Google prasa. Tā izveido tabulu «Route īsie kodi (automātiski)» tavā Google Drive un ikdienas tīrīšanu. Žurnālā jābūt «Gatavs».
4. **Izvietot → Jauna izvietošana** → veids **Tīmekļa lietotne**:
   - Izpildīt kā: **Es**
   - Kam ir piekļuve: **Ikvienam** (dalībniekiem nav jāpiesakās)
5. Nokopē **Tīmekļa lietotnes URL** (`https://script.google.com/macros/s/…/exec`). Tas ir iebūvēts kā `ROUTE_SHORTCODE_URL` (V5.9.0).

**Pārbaude:** izstrādātāja panelis (5× «Par rīku») → «Lietotne» → «Pilna servera pārbaude» (12 pārbaudes pret īsto serveri: izveide, atkārtota izmantošana, vienreizējība, termiņi, kļūdas). Jaunas izvietošanas pārbaudei ievadi tās URL laukā «Testa adrese». Tas darbojas tikai tavā pārlūkā un izstrādātāja režīmā.

**Atjaunināšana uz V2:** ielīmē visu jauno `Code.gs` saturu un saglabā. Palaid **install** vēlreiz: tas izveidos tabulu `inbox_receipts`, un esošie kodi paliek. Tad **Izvietot → Pārvaldīt izvietošanas** → rediģē esošo izvietošanu → versija «Jauna versija» → «Izvietot». URL paliek tas pats. Pārbaudi: atverot URL, jābūt `"version":2`.

## V3 (V5.11.0) — atjaunināšana

Jaunais: attālinātā uzdevuma īsā saite (`rtask`, `…/routewrite/#c=KODS`, derīga līdz vadītāja norādītajam datumam, ≤ 30 dienas), atbildes kanāla atzīmes (`reply`, `hint`; iesūtnē pieņem arī `result=`, `unlock=`), e-pasta paziņojumi iesūtnes īpašniekam (`inbox.mail`). V2 rindas iesūtnē paliek lasāmas.

1. Atver projektu «Route īsie kodi» → ielīmē visu jauno `server/apps-script/Code.gs` saturu → saglabā.
2. Palaid **install** → atļauj arī **e-pasta sūtīšanu jūsu vārdā** (MailApp) — Google to prasīs vienreiz. Žurnālā «Gatavs».
3. **Izvietot → Pārvaldīt izvietošanas** → rediģē esošo → versija «Jauna versija» → «Izvietot». URL paliek tas pats.
4. Pārbaude: atverot URL, jābūt `"version":3`. RouteCards attālinātajā grupā ziņā parādās `…/routewrite/#c=…`; Master → Iestatījumi → «E-pasta paziņojumi» saglabājas bez paziņojuma par V2.

Līdz atjaunināšanai klients strādā ar V2: ziņā ir pilnā saite (ar paskaidrojumu), e-pasta iestatījums saka, ka serveris jāatjauno; incidenti attālināti nonāk Master jau ar V2.

## V4 (V5.11.2) — atjaunināšana

Jaunais: e-pasta pieslēgšana ar apstiprināšanas kodu. Master → Iestatījumi → «E-pasta paziņojumi» → «Pieslēgt»: serveris nosūta 6 ciparu kodu (derīgs 15 min, 5 mēģinājumi, jaunu kodu var prasīt pēc 1 min). Pēc pareiza koda serveris nosūta ziņu «RouteMaster: e-pasts savienots», un tikai tad uz adresi nāk paziņojumi. Apstiprināts ir pāris «e-pasts + vadītāja darba vides noslēpums» (serverī tikai jaucējvērtība), tāpēc svešu adresi bez koda pieslēgt nevar.

1. Atver projektu «Route īsie kodi» → ielīmē visu jauno `server/apps-script/Code.gs` saturu → saglabā.
2. Palaid **install** (izveido tabulas `mail_codes` un `mail_verified`). Žurnālā «Gatavs».
3. **Izvietot → Pārvaldīt izvietošanas** → rediģē esošo → versija «Jauna versija» → «Izvietot». URL paliek tas pats.
4. Pārbaude: atverot URL, jābūt `"version":4`. Master iestatījumos «Pieslēgt» → e-pastā kods → ievadi → «E-pasts savienots» un e-pastā ziņa par savienojumu.

Līdz atjaunināšanai (V3) e-pasts tiek saglabāts bez koda, kā līdz šim. Pēc atjaunināšanas uz V4 iepriekš saglabātā adrese paliek spēkā; mainot adresi, prasīs kodu.

## V5 (V5.11.6) — atjaunināšana

Jaunais: kopsavilkums attālinātajam dalībniekam uzreiz pēc iesniegšanas. Kad vadītājs RouteCards sāk attālinātu grupu, RouteCards nodod serverim kartītes vērtēšanas datus (`grade.key`, tikai ar iesūtnes atslēgu). Kad dalībnieka darbs jau ir iesūtnē, RouteWrite nosūta atbildes ar dalībnieka ID (5 zīmes, bez vārda) (`grade.check`); serveris tās novērtē tieši kā RouteCheck (vērtēšanas kods ģenerēts no RouteCheck ar `node scripts/server-grading.mjs`) un atdod kopsavilkumu bez pareizajām atbildēm — vienreiz katram darbam. Vadītājs to redz `inbox.take` atbildē («Dalībniekam izsniegts»). Ieraksti glabājas 30 dienas.

1. Atver projektu «Route īsie kodi» → ielīmē visu jauno `server/apps-script/Code.gs` saturu → saglabā.
2. Palaid **install** (izveido tabulas `grade_keys` un `grade_results`). Žurnālā «Gatavs».
3. **Izvietot → Pārvaldīt izvietošanas** → rediģē esošo → versija «Jauna versija» → «Izvietot». URL paliek tas pats.
4. Pārbaude: atverot URL, jābūt `"version":5`. Atver RouteCards attālinātās grupas lapu (vērtēšanas dati aiziet paši), iesniedz izmēģinājuma darbu RouteWrite — zem «Darbs nosūtīts» parādās «Kopsavilkums».

Līdz atjaunināšanai (V4) viss strādā kā līdz šim: kopsavilkumu dalībniekam nosūta vadītājs ar rezultāta ziņu. Jau sāktām grupām vērtēšanas dati aiziet, kad RouteCards atver to lapu.

## V6 (V5.11.7) — atjaunināšana

Jaunais: kopsavilkumu skaita ierobežojums katrai iesūtnei (60 / 10 min) un katram dalībnieka ID (20 dienā), lai ar viltotiem darbiem nevarētu ātri minēt atbildes. Jaunu tabulu nav.

1. Ielīmē jauno `server/apps-script/Code.gs` → saglabā.
2. **Izvietot → Pārvaldīt izvietošanas** → jauna versija → «Izvietot» (install nav jāpalaiž).
3. Pārbaude: URL rāda `"version":6`.

Ar V5 viss turpina strādāt; V6 tikai stingrāk ierobežo.

## V7 (V5.12.0) — drošības nostiprināšana (obligāti)

Jaunais: attālinātā darba vērtēšana tikai autorizētā servera sesijā un tikai vienam konkrētam iesniegumam. Vecā `grade.check` vairs nevērtē.

- «Esmu gatavs» atver sesiju (`session.open`): nejauša 256 bitu atslēga (serverī tikai jaucējvērtība), piesaistīta iesūtnei, uzdevumam, mēģinājumam un dalībnieka ID; laiks un termiņš pēc servera pulksteņa; kopīgajai saitei — vietu skaits, individuālajām saitēm — vienreizējs kods.
- `work.submit` vienā bloķētā darbībā saglabā šifrēto darbu iesūtnē, atbilžu kontrolsummu, novērtē un aizver sesiju. Tas pats pieprasījums vēlreiz → tas pats rezultāts; citas atbildes vai otrs darbs → noraidīts + incidents. Labot tikai pēc vadītāja atļaujas (`session.allow`, 15 min). Pēc darba laika (+3 min) darbs saglabājas, bet bez kopsavilkuma.
- Kopsavilkums uzreiz: punkti, procenti, līmenis. Detalizētais pa posmiem — kā iestatīts aktivitātē: uzreiz / pēc grupas beigām (noklusējums; «Beigt nodarbību» vai saites termiņš) / pēc vadītāja atļaujas (`grade.release`).
- Servera incidenti (tabula `srv_incidents`) nonāk Master ar `inbox.take`; vienādi 10 min laikā apvienoti ar skaitu.

1. Atver projektu «Route īsie kodi» → ielīmē visu jauno `server/apps-script/Code.gs` saturu → saglabā.
2. Palaid **install** (izveido tabulas `sessions`, `results`, `releases`, `srv_incidents`). Žurnālā «Gatavs».
3. **Izvietot → Pārvaldīt izvietošanas** → rediģē esošo → «Jauna versija» → «Izvietot». URL paliek tas pats.
4. Pārbaude: URL rāda `"version":7`.
5. Jau sāktām attālinātām grupām: atver RouteCards šīs grupas lapu (vērtēšanas dati ar jaunajiem noteikumiem aiziet paši). Ja aktivitātē izvēlas «Individuālas vienreizējas saites», grupa jāsāk no jauna («Sākt vēlreiz»), lai dalībnieki saņemtu personīgās saites.

Saderība: klients V5.12.0 ar V6 serveri strādā bez kopsavilkuma (darbs tiek iesniegts kā līdz šim); V5.11.x klients ar V7 serveri iesniedz darbus, bet kopsavilkumu nesaņem. Pēc V7 izvietošanas viss darbojas pilnībā.

## V8 (V5.12.1) — obligātais drošības labojums

1. Pirms izvietošanas pabeidz aktīvās grupas un saglabā darbus Master. V7 jau izsniegtos rezultātus V8 nevar atsaukt; sāc jaunu pārbaudes grupu.
2. Ielīmē visu jauno `server/apps-script/Code.gs` saturu Apps Script → saglabā. Jaunu tabulu nav; `releases` piektā kolonna tiek aizpildīta automātiski. Ja V7 install jau palaists, nav jāpalaiž vēlreiz.
3. **Izvietot → Pārvaldīt izvietošanas → esošais izvietojums → Jauna versija → Izvietot**. URL nemaini.
4. Atver to pašu exec URL: jābūt `"version":8`. Atjaunini arī RouteMaster/RouteCards/RouteWrite uz V5.12.1 (pārlādē lapu tiešsaistē).
5. Izmēģini jaunu kopīgo grupu un jaunu individuālo grupu. Kopīgajā saitē kvīts uzreiz, rezultāts tikai pēc grupas beigām; ja zināms termiņš, RouteWrite rāda atlikušo laiku (grupas saites termiņš + 3 min tīkla rezerve). Ja termiņš nav noteikts, gaida vadītāja darbību; pārbaude automātiski ik 30 sekundes atvērtā lapā. Individuālajā saitē punkti uzreiz.
6. Vadītājs spiež «Beigt nodarbību»; V8 atšķir `group.end` no detalizētā kopsavilkuma `grade.release`. Ja savienojums neizdevās, RouteCards mēģina vēlreiz, kad lapa atvērta un savienojums pieejams. Vecais V7 klients nepadod `group.end`, tāpēc paveic abus atjauninājumus.

V8 neievieš dalībnieku kontus. Skat. [V8 audita nodošanu](archive/SECURITY-V8-HANDOFF.md).

## Ierobežojumi

- Apps Script dienas kvotas (bezmaksas kontam) ir ap 20 000 izsaukumu dienā, ar lielu rezervi vienai skolai. Ja ar vienu serveri strādās daudzi vadītāji, kvotas jāpārskata.
- Pirmais izsaukums pēc pauzes var aizņemt 1–3 s.
- Serveris nedod klienta IP, tāpēc ierobežojumi ir kopīgi visiem. Uzbrukuma laikā kodi uz minūti var atbildēt «aizņemts», un tad var izmantot QR.

## V9 (RouteMaster V5.12.2) — obligāta piekļuves reģistrācija

1. Aizstāj visu esošo Apps Script `Code.gs` ar [V9 kodu](../server/apps-script/Code.gs); saglabā.
2. Palaid `install` (droša atkārtota palaišana, jaunas tabulas nav vajadzīgas; esošās nedzēs).
3. Izvietot → Pārvaldīt izvietošanas → esošais izvietojums → Jauna versija → Izvietot. Saglabā esošo exec URL.
4. GET jāatgriež `"version":9`. Pārlādē Master, RouteCards un RouteWrite tiešsaistē (V5.12.2).
5. Veco V7/V8 uzdevumu saites nav derīgas jauna darba sākšanai V9. Izveido jaunu publikāciju; iepriekš saņemtos darbus un kvītis nedzēs.
6. RouteCards saites kopēšanas pogas parādās tikai pēc V9 apstiprinājuma. Ja tas nav saņemts, redzams kļūdas paziņojums un atkārtošanas poga.

Dalībniekam nav konta/paroles. Individuālais kods vienreizējs, īsais kopsavilkums uzreiz; kopīgās saites kopsavilkums pēc grupas beigām vai saites termiņa (+3 min) ar taimeri. Klātienes plūsma nemainīta. Detalizēti: [SECURITY-V9-HANDOFF.md](archive/SECURITY-V9-HANDOFF.md).

## V10 (RouteMaster V5.13.0) — kopsavilkums, kad visi iesnieguši

Jaunais režīms «Automātiski, kad visi dalībnieki iesnieguši darbus, vai pēc saites termiņa beigām» (`meta.feedback = 'all'`) attālinātām nodarbībām ar kopīgo un individuālajām saitēm. Lēmumu pieņem serveris `work.submit` laikā (bloķētā darbībā): kad unikālu, derīgu, serverī apstiprinātu iesniegumu skaits sasniedz apstiprināto vietu skaitu, serveris pieraksta izsniegšanu (`releases`: 6. kolonna — laiks, 7. — pamatojums `all-submitted`) un to vairs neatsauc. Kopīgajā saitē tas atver arī īso kopsavilkumu (grupa uzskatāma par pabeigtu). Ja visi neiesniedz — izsniegšana pēc saites termiņa (kā līdz šim). Jauna vadītāja darbība `grade.status` (ar iesūtnes atslēgu) atdod uzskaiti un izsniegšanas laiku/pamatojumu. Visas V9 pārbaudes, šifrēšana, identifikācija un vērtēšana nav mainītas. Detalizēti: [SECURITY-APPS-SCRIPT.md](SECURITY-APPS-SCRIPT.md#v10).

**Secība (svarīgi saderībai):** vispirms jābūt publicētam RouteMaster **V5.13.0** (tas strādā ar V9 un V10), tikai tad izvieto V10. Vecāks klients (līdz V5.12.15) ar V10 serveri neapstiprina piekļuves reģistrāciju (gaida tieši `version 9`).

1. Pārliecinies, ka https://cadet-tools.github.io/RouteMaster/ kājenē ir **V5.13.0** (pārlādē Master, RouteCards un RouteWrite tiešsaistē).
2. Apps Script projektā «Route īsie kodi» aizstāj visu `Code.gs` ar [V10 kodu](../server/apps-script/Code.gs); saglabā.
3. `install` nav jāpalaiž (jaunu tabulu nav; `releases` 6.–7. kolonna aizpildās automātiski). Ja tomēr palaid — tas ir drošs.
4. **Izvietot → Pārvaldīt izvietošanas → esošais izvietojums → Jauna versija → Izvietot.** Exec URL nemaini.
5. Atver exec URL: jābūt `"version":10`.
6. Esošajām aktivitātēm režīms nemainās. Jaunu režīmu izvēlas Master aktivitātes iestatījumos («Rezultātu pieejamība dalībniekiem»); tas attiecas uz kartītēm, ko grupai dod pēc saglabāšanas.
7. Izmēģini ar 2 vietām: pēc pirmā iesnieguma RouteCards rāda «Iesnieguši 1 no 2…», pēc otrā — «Detalizētais kopsavilkums pieejams · datums · visi dalībnieki iesnieguši darbus». Vadītājam nav jābūt pie datora.

**Atgriešanās pie V9:** Apps Script → Pārvaldīt izvietošanas → rediģē izvietojumu → izvēlies iepriekšējo versiju (V9) → Izvietot (vai ielīmē [Code-V9.gs](../server/apps-script/Code-V9.gs)). RouteMaster V5.13.0 strādā ar V9: režīms «kad visi iesnieguši» tad darbojas kā «pēc grupas beigām vai saites termiņa», un Master/RouteCards rāda brīdinājumu. V10 jau pierakstītās izsniegšanas V9 joprojām uzskata par izsniegtām (detalizētais); kopīgās saites īsais kopsavilkums V9 gaida grupas beigas vai termiņu.

## V11 (iekļauts V12) — kartītes ar pievienotām kolonnām

Vajadzīgs tikai attālinātam darbam ar kartītēm, kurām vadītājs pievienojis savas kolonnas ([CARD-COLUMNS.md](CARD-COLUMNS.md)). Pārējais darbojas kā V10; tabulas un termiņi nemainās.

**Secība:** vispirms publicē RouteMaster versiju ar pielāgojamām kolonnām (tā strādā ar V10 un V11), tad izvieto V11: aizstāj visu `Code.gs` ar [V11 kodu](../server/apps-script/Code.gs), saglabā, Izvietot → Pārvaldīt izvietošanas → rediģēt → Jauna versija → Izvietot. Atverot servera adresi, atbildē jābūt `"version":11`.

**Atgriešanās pie V10:** tajā pašā logā izvēlies iepriekšējo versiju vai ielīmē [Code-V10.gs](../server/apps-script/Code-V10.gs). Kartītes ar pievienotām kolonnām attālināti tad vairs nevar izdot.

## V13 (tikai testa vidē) — atļauja jauna darba izdošanai

`Code.gs` tagad ir V13; publiskajā serverī paliek V12 ([kopija](../server/apps-script/Code-V12.gs)). **Publiskajā serverī nekas nav jādara.** Atšķirība ir tikai tad, ja iestata rekvizītu `LICENCE_KEY`: to drīkst darīt vienīgi pēc atsevišķa īpašnieka lēmuma par licenču ieslēgšanu publiski ([SECURITY-APPS-SCRIPT](SECURITY-APPS-SCRIPT.md), V13).

## V12 (izvietots) — gala vērtējuma stāvoklis dalībniekam

Vadītāja apstiprinājums līdz šim palika tikai RouteMaster, tāpēc attālināts dalībnieks nevarēja uzzināt, vai gala vērtējums jau ir apstiprināts. V12 pievieno vienu darbību `grade.final` un tabulu `finals`; pārējais darbojas kā V11, un kopsavilkumu izsniegšanas laiks nemainās.

**Secība:** vispirms RouteMaster V5.17.0 (tā strādā ar V9–V12), tad serveris:

1. Atver attiecīgo Apps Script projektu. Testa videi tas ir «Route testa serveris», nevis publiskais «Route īsie kodi».
2. Aizstāj visu `Code.gs` ar [V12 kodu](../server/apps-script/Code-V12.gs) un saglabā. `install` vēlreiz nav jāpalaiž.
3. Izvietot → Pārvaldīt izvietošanas → rediģēt (zīmulis) → Versija: **Jauna versija** → Izvietot. Adrese nemainās.
4. Atver exec URL: jābūt `"version":12`. Pārlādē RouteMaster: jau dotie apstiprinājumi aizies paši.

Ar V11 dalībnieks redz, ka automātiskais kopsavilkums nav vadītāja apstiprināts gala vērtējums, bet neredz, vai apstiprinājums jau ir.

**Atgriešanās pie V11:** izvēlies iepriekšējo versiju vai ielīmē [Code-V11.gs](../server/apps-script/Code-V11.gs).

## Testa serveris (atsevišķs izvietojums)

Testa videi ([TEST-ENV.md](TEST-ENV.md)) ir savs Apps Script projekts ar savu tabulu. Publiskās versijas projektu «Route īsie kodi» neatver un nemaina.

1. <https://script.google.com> → **Jauns projekts**, nosaukums «Route testa serveris». Ieteicams tas pats atsevišķais Google konts, ko lieto testa sinhronizācijai: e-pasta dienas kvota ir vienam kontam kopīga.
2. Izdzēš sākotnējo kodu, ielīmē visu [`Code.gs`](../server/apps-script/Code.gs) (ne `Code-V9.gs`, `Code-V10.gs` vai `Code-V11.gs`), saglabā.
3. Funkcija **install** → **Palaist** → atļauj visas prasītās piekļuves (tabulas, e-pasta sūtīšana, trigeri).
4. **Izvietot → Jauna izvietošana → Tīmekļa lietotne**: izpildīt kā **Es**, piekļuve **Ikvienam**.
5. `/exec` adresei jāatbild ar `"version":12`. Adrese nav noslēpums; to ieraksta `test-env/server.json` laukā `url`.

Skripta īpašības un cita konfigurācija nav vajadzīga: `install` pati izveido tabulu un ikdienas tīrīšanu.
