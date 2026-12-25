> **Arhivēts 2026-12-25.** Vēsturisks dokuments, nevis pašreizējais norādījums. Aktuālie dokumenti: [saraksts](README.md).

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

## Vietējā darba vide 0.4.0

| Rīks | Adrese | Darbības |
|---|---|---|
| RouteMaster | `/` | Aktivitātes, grupas, dalībnieku saraksts, saņemtie rezultāti, gala apstiprinājumi un šo datu kopija |
| RouteCards | `/routecards/` | Kartīšu sagatavošana, grupu uzdevumi, QR, izpildes iestatījumi, incidenti, atļaujas un pārkārtojumu sagatavošana |
| RouteCheck | `/routecheck/` | Iesniegumu saņemšana, atšifrēšana, vērtēšana, rezultāta QR, rezultātu salīdzināšana un eksports |
| RouteWrite | `/routewrite/` | Dalībnieka pamācība, kartītes izpilde, iesniegums un rezultāta saņemšana |
| Iepriekšējā darba vide | `/test-instructor/` | 0.2.0 vadītāja glabātuve un kopīgā saskarne iepriekš saglabātajiem datiem |

Katru specializēto rīku var atvērt ar tiešo adresi. RouteCards un RouteCheck izmanto atsevišķu pārlūka krātuves vārdtelpu un servisa darbinieka tvērumu. RouteCards saņem incidentu un atļauju pieprasījumu kodus, RouteCheck saņem darbu iesniegumus. Dalībnieka QR pakotņu formāti saglabājas.

Atverot RouteCards no RouteMaster aktivitātes grupas, saite nodod aktivitātes un grupas identifikatoru. RouteCards izmanto grupas nosaukumu no aktivitātes konteksta. Publicēšana sasaista konkrēto uzdevumu ar grupu un tajā pašā pārlūkā sagatavo pārbaudes komplektu RouteCheck. RouteCheck pārbauda grupas un uzdevuma sasaisti un pēc saglabāšanas dzēš pārsūtīšanai paredzēto kopiju. Komplektā iekļauj iesnieguma atšifrēšanas atslēgu. Incidenta atslēga paliek RouteCards.

Patstāvīgā režīmā var izmantot pāreju **Nodot RouteCheck** ar 30 minūšu pārsūtīšanas ierakstu. Pārbaudei citā ierīcē pieejama esošā šifrētā pārsūtīšana vai pārbaudes fails. Ar failu var atšifrēt attiecīgā uzdevuma iesniegumus, tāpēc tas paredzēts vadītājam.

Ja RouteCheck atvērts aktivitātes kontekstā, pārbaudīto iesniegumu kopsavilkums automātiski atjaunojas RouteMaster. Ja aktivitātē ieslēgts gala apstiprinājums, to piesaista aktivitātei, grupai, uzdevumam, iesniegumam un iesnieguma redakcijai. Rīku izvēlne un atgriešanās saite saglabā aktivitāti, grupu un piesaistīto uzdevumu. Vairākas grupas var izmantot vienu aktivitāti, un katrai var būt vairāki piesaistīti uzdevumi.

Iepriekšējo RouteCheck vai 0.2.0 rezerves kopiju var ielādēt RouteCards un RouteCheck esošajā formātā. RouteMaster kopija izmanto savu formātu aktivitātēm un rezultātu kopsavilkumiem. Lokālais dalībnieku saraksts neizveido autentificētus kontus. Kopīgs darbs pārlūkā izmanto vienu tīmekļa izcelsmi, tāpēc vietējā glabātuve nav starplietotāju autorizācijas robeža. Konti, servera lomas, sinhronizācija un RouteGo/RouteLab tiek attīstīti atsevišķi.

GitHub pārbaudē `tests/module-flow.cjs` palaiž uzģenerēto vietni Chromium ar atsevišķiem vadītāja un izglītojamā pārlūka profiliem. Tā pārbauda tiešās ieejas, kartītes publicēšanu, incidenta atjaunošanu, atšifrēšanu, dublikātu, rezultāta QR, gala apstiprinājumu, aktivitātes kontekstu un pārkārtojuma nodošanu.
