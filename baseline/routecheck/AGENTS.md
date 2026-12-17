# RouteCheck — noteikumi izstrādei (cilvēkiem un AI)

RouteCheck ir CADET.LV rīks topogrāfijas maršruta kartītēm: nodarbību vadītājs izveido uzdevumu, izglītojamie aizpilda telefonā, darbi tiek saņemti, novērtēti un saglabāti ar QR kodiem. Rīks ir paredzēts reālai lietošanai izglītībā — izmaiņām jāpadara tas ātrāks, ērtāks un uzticamāks nodarbību vadītājam un izglītojamajam.

## Produkts
- Saskarne ir latviešu (LV) un angļu (EN) valodā. Katru jaunu vai mainītu saskarnes tekstu vienā un tajā pašā izmaiņā pievieno abās valodās, tostarp pogām, paskaidrojumiem, kļūdām un pieejamības nosaukumiem. Tulkojumi ir vienkārši un saprotami no lietotāja skatpunkta. Kļūdas paziņojums pasaka, kas tieši jāizlabo. Latviski lieto „nodarbību vadītājs” un „izglītojamais”, angliski — “session leader” un “learner”. Saskarnes tulkojumu atslēgas ir failā `js/locales/en.js`. Izmanto `uiText` statiskiem tekstiem un saglabā lietotāja ievadītās vērtības netulkotas.
- Pievienojot vai mainot funkciju, pārbaudi iebūvēto instrukciju, sadaļu „Par rīku”, dokumentāciju un privātuma politiku. Atjauno skartās sadaļas nodarbību vadītāja un izglītojamā vidē un abās valodās. Privātuma politikā apraksti aktuālo datu apstrādi, un aizsardzības darbības nianses dokumentē tikai paredzētajā auditorijā.
- Telefons ir galvenā izglītojamā ierīce: pogas vismaz 44 px, ievades lauki vismaz 16 px (citādi iPhone palielina lapu), nekas nedrīkst būt atkarīgs no peles.
- Dizains: gaišā (kartes papīrs) un tumšā (grafīts ar zaļu) tēma. Krāsas tikai caur CSS mainīgajiem `css/main.css` sākumā; jaunas krāsas nelikt tieši kodā.
- Nodarbību vadītājs pats nosaka vērtēšanu: AP/DA/NA robežas, balles, punkti, pielaides, laiks, atļautās iziešanas. Noklusējumi: koordinātes ±2 katrā asī, leņķis ±2°, attālums ±1 mm kartē (1:25 000), AP no 80 %, DA no 50 %, sagatavošanās 3 min, 3 iziešanas.
- Koordinātes ir viena 4, 6, 8, 10 vai 12 ciparu virkne, kas saglabā nulles sākumā. Kartīte nosaka garumu (noklusējums 8). Pielaidi piemēro katrai pusei atsevišķi.
- Papīra kartītes kolonnu secība priekšskatījumā paliek kā drukātajā formā.

## Drošība un godīgums
- Pareizās atbildes nekad nenonāk uzdevuma QR (izņemot laukus, ko nodarbību vadītājs atzīmējis kā dotus).
- Iesniegumi ir šifrēti uzdevuma nodarbību vadītājam; privātās atslēgas un izglītojamo dati paliek nodarbību vadītāja ierīcē un rezerves kopijā.
- Par aizsardzību runāt godīgi: tīmekļa lapa nevar bloķēt telefona ekrānuzņēmumu vai otru ierīci. Nodarbību vadītājam un dokumentācijā skaidri pateikt, ko rīks dara (ūdenszīme, iziešanu skaitīšana, bloķēšana) un ko nevar.
- Atbloķēšana — tikai ar nodarbību vadītāja parakstītu QR, bez garu kodu pārrakstīšanas un privātas sarakstes.
- Laiks grupai — pēc servera pulksteņa, nevis izglītojamā ierīces.

## Kods
- Bez būvēšanas soļa: parasti skripti, secība `index.html`. Neapvienot visu vienā failā.
- Pirms commit: `node tests/run.cjs` (visiem testiem jāiziet), `node --check` mainītajiem failiem, CHANGELOG ieraksts. Jaunai funkcijai — tests.
- Vizuālas izmaiņas pārbaudīt pārlūkā telefona un datora izmērā abās tēmās; ja nav iespējams, to pateikt.
- Datu formātu maiņa (`routecheck:v4:workspace`, `routecheck:draft:<id>`, `rc32-lock-<id>`, QR saturs) — ar atpakaļsaderību vai migrāciju, aprakstīt docs/ARCHITECTURE.md.
- Vendor failus (`js/vendor`, `assets/fonts`) nemainīt; jaunām atkarībām pārbaudīt licenci un pierakstīt docs/THIRD_PARTY.md.
- GitHub nedrīkst nonākt reāli izglītojamo dati, rezultāti, rezerves kopijas vai atslēgas. Testos tikai izdomāti dati.
