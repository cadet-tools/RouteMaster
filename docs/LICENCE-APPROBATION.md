# Administratora paneļa un licenču aprobācija

Tikai kopīgajā testa vidē, ar izdomātiem datiem. Ap 40 minūtēm. Ja kas neizdodas, pieraksti soļa numuru un ziņu ekrānā un turpini.

| Adrese | Kam |
|---|---|
| <https://routemaster-admin-test.cadet-latvia.workers.dev/> | RouteMaster Admin: tikai CADET konts |
| <https://routemaster-integration-tests.cadet-latvia.workers.dev/RouteMaster/> | RouteMaster testa vide |

## A. Vispirms: viena izmaiņa Google projektā (2 minūtes)

1. Atver [Google Auth Platform → Clients](https://console.cloud.google.com/auth/clients) ar CADET kontu un izvēlies RouteMaster tīmekļa klientu.
2. Sadaļā **Authorized JavaScript origins** pievieno `https://routemaster-admin-test.cadet-latvia.workers.dev` (bez slīpsvītras beigās) un saglabā. Neko citu nemaini.
3. Pagaidi dažas minūtes. Līdz tam tas pats panelis strādā adresē `https://routemaster-integration-tests.cadet-latvia.workers.dev/licences/`.

## B. Administrators (CADET konts, dators)

| Nr. | Dari | Jābūt |
|---|---|---|
| B1 | Atver administratora adresi, pieslēdzies ar CADET kontu | Atveras «Pārskats»; konts redzams augšā pa labi |
| B2 | Inkognito logā pieslēdzies tur ar citu Google kontu | «Šim kontam nav administratora tiesību», nekādi dati nav redzami |
| B3 | Iestatījumi → izveido rezerves kopiju ar pogu | Kopija ar atzīmi, ka atjaunošana pārbaudīta |
| B4 | Konta izvēlnē izrakstīties, tad pārlūkā «Atpakaļ» | Panelis prasa pieslēgties no jauna |
| B5 | Pieslēdzies vēlreiz, pārslēdz EN un tumšo režīmu, atver telefonā | Viss lasāms, izvēlne strādā |

## C. Beta testētājs un pēc tam licence (privātais konts)

Lieto **jaunu pārlūka profilu**, kurā testa vide vēl nav lietota. RouteMaster sākumā ir «Pieslēgties ar Google» un «Skatīt demonstrāciju»; lokālas ieejas bez konta nav.

| Nr. | Dari | Jābūt |
|---|---|---|
| C1 | Panelī «Beta testētāji» pievieno privāto kontu: termiņš nedēļa, moduļi RouteMap, RouteCards un RoutePlay | Testētājs sarakstā |
| C2 | Jaunajā profilā atver testa vidi → «Ienākt ar Google kontu» | Bez frāzes uzreiz atveras RouteMaster; redzami tikai atļautie moduļi |
| C3 | Izveido grupu, kartīti, aktivitāti un izdod uzdevumu. Saiti atver citā telefonā | Dalībniekam neprasa ne frāzi, ne kontu |
| C4 | Spied «TESTI · ATSAUKSME» lapas augšā un nosūti atsauksmi; panelī atbildi | Testētājs redz atbildi |
| C5 | Panelī testētājam pie «Testa vide» spied «Apturēt», atver nākamo lapu; tad «Atsākt»; tad «Atsaukt» | «Beta piekļuve ir apturēta», pēc tam atkal atveras, pēc tam «atsaukta». Publiskās vides rinda nemainās |
| C6 | Tajā pašā profilā ienāc ar frāzi. Panelī «Licences» → «Izsniegt kodu» uz 30 dienām. RouteMaster sākumā pieslēdzies ar privāto kontu → «Man ir aktivizācijas kods» | «Licence» ar termiņu 30 dienas; panelī kods «Izmantots»; C3 darbi ir vietā; jaunu uzdevumu var izdot |
| C7 | Izslēdz internetu, atver RouteMaster un izveido kartīti | Viss strādā; QR un saite izdodas, īsajam kodam vajag internetu. Iestatījumos pie «Bez interneta» datums pēc 5 dienām |
| C8 | Ieslēdz internetu. Panelī licenci «Apturēt», RouteMaster Iestatījumi → «Konts un licence» → «Pārbaudīt licenci». Tad «Atsākt» un vēlreiz pārbaudi; tad «Atsaukt» | «Licence apturēta», tad atkal «Licence» ar to pašu termiņu, tad «Licence atsaukta»; dati, eksports un darbu saņemšana strādā; jaunu darbu neizdod |
| C8a | Tajā pašā profilā savieno Google Drive, vispirms izvēloties citu kontu, tad privāto | Cits konts tiek atteikts ar paskaidrojumu; ar privāto prasa sinhronizācijas paroli |
| C8b | Citā pārlūka profilā: RouteMaster sākumā pieslēdzies ar **CADET** kontu | Uzreiz atveras RouteMaster, pie logo kronis «Īpašnieks» |
| C9 | Panelis → «Žurnāls» | Visas darbības ar laiku |

## D. Demonstrācija un izmēģinājums

| Nr. | Dari | Jābūt |
|---|---|---|
| D1 | Pieteikšanās lapā spied «Skatīt demonstrāciju» | Gatavs paraugs visos moduļos; augšā «DEMONSTRĀCIJA» |
| D2 | Izmaini kaut ko, tad «Beigt demonstrāciju» | Savi darbi nav mainīti, parauga vairs nav |
| D3 | RouteMaster sākumā pieslēdzies ar kontu bez licences → «Sākt izmēģinājumu» | Visas funkcijas tik dienu, cik noteikts panelī (Iestatījumi → «Mainīt ilgumu», sākumā 30); otrreiz sākt nevar, kamēr administrators neatļauj |
| D3a | Ar kontu, kam nekad nav bijis licences vai izmēģinājuma, atver arī tiešas adreses: `…/RouteMaster/routecards/?view=editor`, `…/routemap/` | Visur atgriežas pieteikšanās lapa; iekšā netiek, kartīti izveidot nevar |
| D3b | Ar pirmo kontu izveido grupu. «Mainīt kontu» → otrs konts. Pēc tam atpakaļ uz pirmo | Otrs konts pirmā darbus neredz; pirmajam viss ir vietā |
| D3c | Google poga pieteikšanās lapā gaišā un tumšā izskatā, datorā un telefonā | Visā kartes platumā, bez balta taisnstūra |

## E. Google Drive datorā un telefonā

[GOOGLE-SYNC](GOOGLE-SYNC.md), 2. sadaļa. Licence sinhronizāciju neietekmē, arī pēc beigām.

## F. Papildu aizsardzība administratoram: Cloudflare Access ar divpakāpju pārbaudi

Dari **pēc** B daļas. Attiecas tikai uz administratora adresi, tāpēc lietotājus, testētājus un dalībniekus neskar.

1. Cloudflare → **Zero Trust** → **Access controls → Access settings**: atļauj **Multi-factor authentication (MFA)** ar *Authenticator application*. Ja Cloudflare prasa maksas plānu, apstājies un pasaki.
2. **Access controls → Applications → Add an application → Self-hosted**: nosaukums `RouteMaster Admin (tests)`, publiskais hosts `routemaster-admin-test.cadet-latvia.workers.dev`, ceļš tukšs, sesija 8 stundas. Citu hostu nepievieno.
3. Politika: **Allow**, Include → **Emails** → `cadet.latvia@gmail.com`. Lietotnē **Authentication → MFA** izvēlies **Custom MFA settings** un prasi autentifikatoru.
4. Nosūti izstrādātājam divas vērtības: **Application Audience (AUD) Tag** un komandas domēnu (`….cloudflareaccess.com`). Tie nav noslēpumi. Pēc to ierakstīšanas arī serveris pieņem tikai Access parakstītus pieprasījumus, un vecā `/licences/` ieeja pāradresē uz jauno adresi.

5. Pārbaude: inkognito logā atver administratora adresi. Jāprasa Cloudflare pieslēgšanās, tad autentifikatora kods, tad parastā Google pieslēgšanās. Ja kodu neprasa, pasaki: tad 3. solis nav nostrādājis.

**Ja netiec iekšā.** Zaudēts autentifikators: Cloudflare → Zero Trust → **Team & Resources → Users** → tavs lietotājs → **MFA devices → Delete**; nākamajā reizē to pievieno no jauna. Ja Access pats nelaiž: Cloudflare → lietotne `RouteMaster Admin (tests)` → izslēdz vai izdzēs; kamēr serverī ir AUD, panelis būs slēgts, tāpēc izstrādātājs to izņem no `wrangler.json` un izvieto. Lietotājus, licences un dalībniekus tas neskar.

## Kas jau pārbaudīts automātiski

Serveris (tiesības katrā pieprasījumā, kontu maiņa, sveši un viltoti marķieri, sesijas, ierobežojumi, kopija ar īstu atjaunošanu), viss ceļš no beta līdz atsauktai licencei ar imitētu Google, demonstrācijas nodalīšana, darbs bez interneta un bez licenču servera, izdotas saites bez frāzes un izvietotā testa būve. Īstu Google pieslēgšanos ar Tavu kontu, īstu telefonu un Access var pārbaudīt tikai Tu.
