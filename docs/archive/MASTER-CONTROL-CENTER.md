> **Arhivēts 2026-12-25.** Vēsturisks dokuments, nevis pašreizējais norādījums. Aktuālie dokumenti: [saraksts](README.md).

# RouteMaster vadības centra plāns

Visas Route saimes gala produkta mērķis, lomas un dzīves cikls: [Produkta koncepcija](../PRODUCT-CONCEPT.md).

RouteMaster ir aktivitāšu, grupu, piešķīrumu, publicēšanas, saņemšanas, incidentu, simulāciju un gala rezultātu vadības centrs. Specializētie moduļi veic uzdevuma veidošanu, izpildi un pārbaudi. Dalībniekam nav jāatver Master.

## Posmi
1. Vadības pārskats un kontekstā atverami uzdevumi, iesniegumi, incidenti, simulācijas. Vienota identitāte un kājene.
2. Pilna QR saņemšana/nosūtīšana no Master, ar esošajiem parakstiem, pārbaudēm, atslēgu un atļauju robežām; rezultāti, pārkārtojumi, saņemšanas statuss, rezerves kopijas. Atšķirt reāli saņemtu informāciju no gaidāmas informācijas.
3. Simulāciju vadība visiem moduļiem ar izolētiem testa datiem; saglabāt esošo kartīšu simulatoru. Testa mēģinājumi nedrīkst papildināt reālos rezultātus.
4. Organizāciju, lietotāju un lomu autentifikācija, datu sinhronizācija tikai pēc saskaņotas arhitektūras. Lokālā glabātuve nav autorizācija.
5. RouteGo, RouteLab un citi moduļi izmanto vienotu aktivitāšu un rezultātu līgumu.

Patstāvīgais režīms saglabājas. Sākumlapā prioritāte ir vadītāja darba plūsma, nevis rīku katalogs. Publiskais RouteCheck un baseline/routecheck nav maināmi. Saglabāt QR, datu un saišu saderību; pirms integrācijas pārbaudīt regresiju un moduļu plūsmu.

Pirmajā posmā saņemšanas un simulācijas darbības kontekstā atver esošos moduļus; tas vēl nav centralizēts QR maršrutētājs. Incidentu kopsavilkums ir lokāls skaits, nevis jauna incidentu datubāze.

## Versijas un navigācija

Sākot ar V5.0.0, versijas numurs ir kopīgs visai Route saimei (būvēšanas skripta `version` ir vienīgais avots). Publiskajā kājenē rāda V5.0.0. Skaitliski `MAJOR.MINOR.PATCH`: MAJOR — lielas arhitektūras pārmaiņas, MINOR — jaunas savietojamas funkcijas, PATCH — kļūdu un nelieli labojumi. Datu glabātuves vārdtelpas un QR shēmas nedrīkst mainīt tikai versijas numura dēļ.

Vadītāja rīkos atgriešanās poga ved atpakaļ uz Master aktivitāti vai sākotnējo vadības sadaļu. Patstāvīgā režīmā tā ved uz pārskatu. Dalībnieka RouteWrite lapā vadības navigācijas nav. Atgriešanās sadaļu atļauj tikai no fiksēta saraksta; ārēja URL pāradresācija nav iespējama.

## Moduļu pārskats (V5.7.4)

Master pārskats ir kopskats: katram Route saimes modulim sava sadaļa ar galvenajiem rādītājiem un ceļiem uz tā lapām. Jauns modulis pievieno savu sadaļu ar saviem rādītājiem (piem., RouteGo: trases, kontrolpunkti, grupas trasē, finišējuši, rezultāti). Kamēr modulis ir izstrādē, sadaļa redzama ar plānotajiem rādītājiem «—» un norādi «Dati nav pieejami — modulis izstrādē».
