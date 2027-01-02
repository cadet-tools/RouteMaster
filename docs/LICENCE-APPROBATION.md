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

Lieto **jaunu pārlūka profilu**, kurā testa vide vēl nav lietota. Ierīcē ar agrākiem darbiem būs «Pārejas periods», nevis «Demonstrācija»: tā ir pareizi.

| Nr. | Dari | Jābūt |
|---|---|---|
| C1 | Panelī «Beta testētāji» pievieno privāto kontu: termiņš nedēļa, moduļi RouteMap, RouteCards un RoutePlay | Testētājs sarakstā |
| C2 | Jaunajā profilā atver testa vidi → «Ienākt ar Google kontu» | Atveras bez frāzes; redzami tikai atļautie moduļi |
| C3 | Izveido grupu, kartīti, aktivitāti un izdod uzdevumu. Saiti atver citā telefonā | Dalībniekam neprasa ne frāzi, ne kontu |
| C4 | Spied «TESTI · ATSAUKSME» lapas augšā un nosūti atsauksmi; panelī atbildi | Testētājs redz atbildi |
| C5 | Panelī anulē beta piekļuvi, testētāja logā atver nākamo lapu | «Beta piekļuve ir anulēta» |
| C6 | Tajā pašā profilā ienāc ar frāzi. Panelī «Licences» piešķir privātajam kontam beztermiņa licenci. RouteMaster → Iestatījumi → «Licence» → pieslēdzies | «Licence», «Beztermiņa»; C3 darbi ir vietā; jaunu uzdevumu var izdot |
| C7 | Izslēdz internetu, atver RouteMaster un izveido kartīti | Viss strādā; QR un saite izdodas, īsajam kodam vajag internetu |
| C8 | Ieslēdz internetu. Panelī anulē licenci, RouteMaster Iestatījumi → «Licence» → «Pārbaudīt tagad» | «Licence beigusies»; dati, eksports un darbu saņemšana strādā; jaunu darbu neizdod |
| C9 | Panelis → «Žurnāls» | Visas darbības ar laiku |

## D. Demonstrācija un izmēģinājums

| Nr. | Dari | Jābūt |
|---|---|---|
| D1 | Pieteikšanās lapā spied «Skatīt demonstrāciju bez konta» | Gatavs paraugs visos moduļos; augšā «DEMONSTRĀCIJA» |
| D2 | Izmaini kaut ko, tad «Beigt demonstrāciju» | Savi darbi nav mainīti, parauga vairs nav |
| D3 | Ar kontu bez licences: Iestatījumi → «Licence» → «Sākt izmēģinājumu» | Visas funkcijas 30 dienas; otrreiz sākt nevar, kamēr administrators neatļauj |

## E. Google Drive datorā un telefonā

[GOOGLE-SYNC](GOOGLE-SYNC.md), 2. sadaļa. Licence sinhronizāciju neietekmē, arī pēc beigām.

## F. Papildu aizsardzība administratoram: Cloudflare Access ar divpakāpju pārbaudi

Dari **pēc** B daļas. Attiecas tikai uz administratora adresi, tāpēc lietotājus, testētājus un dalībniekus neskar.

1. Cloudflare → **Zero Trust** → **Access controls → Access settings**: ieslēdz **Independent MFA** ar *Authenticator application*.
2. **Access controls → Applications → Add an application → Self-hosted**: nosaukums `RouteMaster Admin (tests)`, publiskais hosts `routemaster-admin-test.cadet-latvia.workers.dev`, ceļš tukšs, sesija 8 stundas. Citu hostu nepievieno.
3. Politika: **Allow**, Include → **Emails** → `cadet.latvia@gmail.com`. Lietotnes MFA iestatījumā prasi autentifikatoru.
4. Nosūti izstrādātājam divas vērtības: **Application Audience (AUD) Tag** un komandas domēnu (`….cloudflareaccess.com`). Tie nav noslēpumi. Pēc to ierakstīšanas arī serveris pieņem tikai Access parakstītus pieprasījumus, un vecā `/licences/` ieeja pāradresē uz jauno adresi.

## Kas jau pārbaudīts automātiski

Serveris (tiesības katrā pieprasījumā, kontu maiņa, sveši un viltoti marķieri, sesijas, ierobežojumi, kopija ar īstu atjaunošanu), viss ceļš no beta līdz anulētai licencei ar imitētu Google, demonstrācijas nodalīšana, darbs bez interneta un bez licenču servera, izdotas saites bez frāzes un izvietotā testa būve. Īstu Google pieslēgšanos ar Tavu kontu, īstu telefonu un Access var pārbaudīt tikai Tu.
