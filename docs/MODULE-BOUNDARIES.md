# Route rīku funkcionālās robežas

## Audits pirms nodalīšanas

Pārbaudīta RouteMaster 0.2.0 pirmkoda versija `615141a`.

| Rīks | Stāvoklis 0.2.0 |
|---|---|
| RouteWrite | Atsevišķa adrese, dalībnieka starta un QR plūsma, datu vārdtelpa un bezsaistes tvērums |
| RouteMaster | Sākumlapa pāradresē uz `/test-instructor/`. Aktivitāšu, grupu, lietotāju un gala vērtējumu pārvaldības modeļa nav |
| RouteCards un RouteCheck | Pogas izvēlas skatus vienā vadītāja lietotnē. Abiem ir vieni rekvizīti, kopīga glabātuve un pieeja vienām darbībām |
| RouteGo un RouteLab | Agrākā prototipa skati. Nav migrētu patstāvīgu rīku |

Kopija `baseline/routecheck` satur esošos uzdevumu, QR, atšifrēšanas, vērtēšanas, incidentu, atļauju, pārsūtīšanas un rezerves kopiju algoritmus. Šos failus saglabā fiksētus. Jaunie rīki tos iekļauj būvē un pievieno savas ieejas un darbību robežas.

## Vietējā darba vide 0.3.0

| Rīks | Adrese | Darbības |
|---|---|---|
| RouteMaster | `/` | Aktivitātes, grupas, dalībnieku saraksts, saņemtie rezultāti, gala apstiprinājumi un šo datu kopija |
| RouteCards | `/routecards/` | Kartīšu sagatavošana, grupu uzdevumi, QR, izpildes iestatījumi, incidenti, atļaujas un pārkārtojumu sagatavošana |
| RouteCheck | `/routecheck/` | Iesniegumu saņemšana, atšifrēšana, vērtēšana, rezultāta QR, rezultātu salīdzināšana un eksports |
| RouteWrite | `/routewrite/` | Dalībnieka pamācība, kartītes izpilde, iesniegums un rezultāta saņemšana |
| Iepriekšējā darba vide | `/test-instructor/` | 0.2.0 vadītāja glabātuve un kopīgā saskarne iepriekš saglabātajiem datiem |

Katru specializēto rīku var atvērt ar tiešo adresi. RouteCards un RouteCheck izmanto atsevišķu pārlūka krātuves vārdtelpu un servisa darbinieka tvērumu. RouteCards saņem incidentu un atļauju pieprasījumu kodus, RouteCheck saņem darbu iesniegumus. Dalībnieka QR pakotņu formāti saglabājas.

Atverot RouteCards no RouteMaster aktivitātes grupas, saite nodod aktivitātes un grupas identifikatoru. Pēc publicēšanas **Nodot RouteCheck** tajā pašā pārlūkā nodod konkrētās kartītes pārbaudes datus un atšifrēšanas atslēgu. Vienreizējais ieraksts tiek dzēsts pēc saglabāšanas RouteCheck, un tā derīguma laiks ir 30 minūtes. Pārbaudes pakotnē nav atbloķēšanas parakstīšanas atslēgas. Pārbaudei citā ierīcē vadītājs var izmantot esošo šifrēto pārsūtīšanu vai rīkā iegūto pārbaudes failu. Ar failu var lasīt attiecīgā uzdevuma iesniegumus, tāpēc tas paredzēts vadītājam.

Ja RouteCheck atvērts aktivitātes kontekstā, **Nosūtīt rezultātus aktivitātei** saglabā konkrētā uzdevuma pārbaudes kopsavilkumu. RouteMaster gala apstiprinājums ir piesaistīts aktivitātei, grupai, uzdevumam, iesniegumam un iesnieguma redakcijai. Atgriešanās saite saglabā atvērto aktivitāti un grupu. Vairākas grupas var izmantot vienu aktivitāti, un katrai var būt vairāki piesaistīti uzdevumi.

Iepriekšējo RouteCheck vai 0.2.0 rezerves kopiju var ielādēt RouteCards un RouteCheck esošajā formātā. RouteMaster kopija izmanto savu formātu aktivitātēm un rezultātu kopsavilkumiem. Lokālais dalībnieku saraksts neizveido autentificētus kontus. Kopīgs darbs pārlūkā izmanto vienu tīmekļa izcelsmi, tāpēc vietējā glabātuve nav starplietotāju autorizācijas robeža. Konti, servera lomas, sinhronizācija un RouteGo/RouteLab tiek attīstīti atsevišķi.

GitHub pārbaudē `tests/module-flow.cjs` palaiž uzģenerēto vietni Chromium ar atsevišķiem vadītāja un izglītojamā pārlūka profiliem. Tā pārbauda tiešās ieejas, kartītes publicēšanu, incidenta atjaunošanu, atšifrēšanu, dublikātu, rezultāta QR, gala apstiprinājumu, aktivitātes kontekstu un pārkārtojuma nodošanu.
