# Testēšana

## Automatizēti testi

`node tests/run.cjs` izpilda automatizētas pārbaudes ar imitētu DOM, Node Web Crypto un CompressionStream. Pārbauda vērtēšanu, publicēšanas validāciju, QR izmēru, darba vides saglabāšanu pēc pārlādes, izglītojamā melnrakstu, incidentu, bloķēšanu un atbloķēšanu, importu, dublikātus, iesnieguma piesaisti pareizajam uzdevumam, CSV, rezerves kopiju, uzdevuma dzēšanu un 3.4 saišu apstrādi.

## Pārlūka pārbaude (4.0)

Chrome (headless) ar viltotu kameru (`--use-file-for-fake-video-capture`): nodarbību vadītājs publicē uzdevumu un pārlādē lapu; izglītojamais (Pixel 7 izmērs) iziet pamācību, pārlādē lapu darba vidū un iesniedz darbu; otrs izglītojamais (iPhone 13 izmērs) izraisa incidentu. Nodarbību vadītājs ar kameru noskenē abus QR (jsQR ceļš, jo Linux Chrome nav BarcodeDetector), lejupielādē CSV, izsniedz atbloķēšanas QR, un izglītojamais turpina darbu. Konsolē kļūdu nebija.

## Nodarbības plūsma (6.16.7)

Chromium ar virtuālu kameru un atsevišķām pārlūka darba vidēm pārbauda uzdevuma atvēršanu no QR, melnrakstu un incidentu pēc pārlādes, atbloķēšanas QR pirmo skenēšanu bezsaistē, nodarbības pārnešanu uz vadītāja telefonu, darba savākšanu, rezultātu nodošanu datoram un rezultāta QR atvēršanu izglītojamā pusē. Atsevišķi pārbauda šifrētu kodu atjaunošanu no rezerves kopijas. Fiziskās kameras un konkrēto nodarbības ierīču iestatījumi šajās pārbaudēs netiek izmantoti.

## Manuālie pieņemšanas testi (tikai sintētiski dati)

- [ ] Atvērt datorā un telefonā; nav nepareizas ritināšanas vai pārklājošos pogu.
- [ ] Mainīt kopējās un individuālās pielaides; pārbaudīt rezultāta krāsas.
- [ ] Izveidot uzdevumu uz nodarbību vadītāja ierīces; skenēt QR ar Android un iPhone.
- [ ] Pabeigt pamācību, pārbaudīt kļūdainas ievades noraidīšanu, ievadīt nulli sākumā.
- [ ] Pārskatīt pilno papīra kartīti un iesniegt; importēt skolotāja ierīcē.
- [ ] Bloķēt testa mēģinājumu ar ielīmēšanas darbību; pārbaudīt lapas pārlādēšanu.
- [ ] Importēt incidenta QR, ģenerēt atbloķēšanas QR; skenēt ar izglītojamā ierīci.
- [ ] Pārbaudīt, ka nepareizs vai beidzies QR neatbloķē darbu; pareizais atjauno atbildes.
- [ ] Pārbaudīt telefona sistēmas kameras alternatīvu pārlūkiem bez BarcodeDetector.
- [ ] Pārbaudīt iziešanu uzskaiti ar nodarbībai iestatīto limitu. Operētājsistēmas pārtraukums var radīt pārlūka fokusa zudumu vai lapas paslēpšanu.
- [ ] Pārbaudīt lielu iesniegumu QR skenējamību; vienā QR ietilpība ir ierobežota.
- [ ] Pārbaudīt, ka atslēgu zuduma gadījumā tiek parādīta saprotama kļūda.

Pirms lietošanas iestādē izlasi SECURITY.md un veic manuālos testus ar fiziskām ierīcēm.
