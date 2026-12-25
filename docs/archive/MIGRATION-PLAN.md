> **Arhivēts 2026-12-25.** Vēsturisks dokuments, nevis pašreizējais norādījums. Aktuālie dokumenti: [saraksts](README.md).

# Pārnešanas plāns

Katra posma izmaiņas salīdzina ar fiksētās RouteCheck kopijas testiem. Posmu pabeidz tad, kad jaunais ieejas punkts iztur savu pieņemšanas pārbaudi. Kļūmes izlabo tajā pašā posmā.

| Posms | Darbs | Pieņemšanas pārbaude |
|---|---|---|
| **0. Audits un kopija** | Fiksē avota Git identifikatoru, saglabā prototipu, pārbauda avota kopiju un apraksta robežas | Avota failu salīdzinājums, pilnais automātisko testu komplekts un pārlūka pamatplūsma |
| **1. RouteWrite** | Izveido dalībnieka ieejas punktu ar esošo URL apstrādi, skatiem, stāvokli un QR kodekiem. Atdala vadītāja skatus un glabātuves. | Citas ierīces uzdevuma QR, pilna pamācība, atsākšana, iesniegums, incidents, atļauja un rezultāts. Atver arī agrāku testam izveidotu QR |
| **2. RouteCards** | Pārnes kartītes redaktoru, grupu nodarbības, laiku, publicēšanu, incidentus, atļaujas un pārkārtojumu sagatavošanu. Publicēšanas komplektā fiksē vērtēšanas redakciju. | Lokāli izveido kartīti, publicē uzdevumu un nodod to RouteWrite. Pārbauda labošanas tiesības un rezerves kopiju |
| **3. RouteCheck** | Pārnes skeneri, atšifrēšanu, rezultātus, aprēķinus, analīzi un eksportu. Ievieš aizsargāta pārbaudes komplekta saņemšanu. | Sērijveida skenēšana atsevišķā ierīcē, dublikāts, nederīgs uzdevuma ID, vienādi punkti un rezultāta QR |
| **4. RouteMaster** | Savieno grupas, aktivitātes, pārkārtojumu nozīmēšanu un gala vērtējumus. Ievieš versēto rezultāta saņemšanu un piekļuves pārbaudes. | Viens uzdevums no izveides līdz žurnālam. Lomas pārbaudītas arī pie tiešām saitēm un importa. Pārskatīts rezultāts saglabā iepriekšējo redakciju |
| **5. RouteGo** | Pievieno patstāvīgu maršruta redaktoru, kontrolpunktu izpildi un rezultātu publicēšanu. | Izmēģinājuma maršruts dabā patstāvīgā un RouteMaster piešķirtā režīmā |
| **6. RouteLab** | Fiksē jaunākā kompasa avotu. Pievieno patstāvīgu vingrinājumu un vadītāja piešķirto režīmu. | Kompasa vingrinājums un rezultāta saņemšana RouteMaster, ja vingrinājums piešķirts |
| **7. Integrācija** | Vienā aktivitātē savieno moduļus, stabilizē kopīgo saskarni, importu, eksportu un neatkarīgus publicēšanas ieejas punktus. | Pilna daudzmoduļu aktivitāte, lomu pārbaude, bezsaistes plūsmas un atjaunošana |

Pēc 0. posma tiek gaidīts apstiprinājums sākt 1. posmu. Pārneses laikā salīdzināšanas kopija ļauj atkārtot sākotnējo plūsmu un noteikt, kurā posmā radusies atšķirība.
