# Lietotāja ceļvedis

Stāvoklis 2026-12-26: **plānots, koda nav.** Īpašnieka uzdevums: viens ceļvedis visam rīkam un nākamajiem moduļiem, lai lietotājs varētu izveidot visu, ko rīks piedāvā. Ceļvedis ir gan rīkā, gan kā dokuments, to atver no navigācijas paneļa, pirmajā pieslēgšanās reizē par to paziņo, un to papildina ar katru jaunu funkciju.

Statusi ir skaidroti [plānā](ROUTE-ROADMAP.md). Šeit papildus: **Testa vidē** nozīmē, ka funkcija ir testa versijā un gaida īpašnieka aprobāciju, bet publiskajā 5.18.0 tās nav.

## 1. Kas ir tagad

| Esošais | Vieta | Saturs | Ko darīt |
|---|---|---|---|
| RouteMaster «Instrukcija» (`#help`) | `guide()` un `help()` failā `apps/master/entry.js` | 7 soļi un īss kopsavilkums; RouteMap Studio un attālinātā ceļa nav | Aizstāt; `#help` paliek kā pāreja uz ceļvedi |
| RouteCheck un RouteCards «Instrukcija» | `helpPage()` failā `baseline/routecheck/js/ui/instructor.js` | Plaša, bet rakstīta agrākajam atsevišķajam RouteCheck | Derīgo pārņemt; `baseline` nemaina, skatu aizstāj `apps/tools` |
| RouteWrite pamācība | `baseline/routecheck/js/ui/tutorial.js`, papildināta `apps/family/family.js` | Dalībnieka soļi un noteikumi pirms darba | Atstāt, kā ir |
| V2 ceļvedis | `virtual-compass-v2`, `v2/js/modules/ui/tour.js` | Ap 22 soļiem; izceļ pogu, izlaiž neredzamo | Pārņemt izcelšanas darbību |
| RouteMap Studio | – | Pamācības nav | Uzrakstīt no jauna |

## 2. Kā tas strādā lietotājam

1. **Izvēlne.** «Ceļvedis» sadaļā «Vispārīgi» visos vadītāja rīkos; telefonā zem «Vairāk». RouteMap Studio nav kopīgās sānu izvēlnes un zvaniņa, tāpēc tur vajag savu pogu joslā un sākumā.
2. **Pirmā pieslēgšanās.** Pēc izvēles «Pieslēgties ar Google» vai «Turpināt lokāli» parādās paziņojums «Sāc ar ceļvedi»: «Atvērt ceļvedi» un «Vēlāk». Tas neaizsedz darbu un paliek zvaniņā, līdz to atver vai aizver. To rāda vienu reizi arī esošajiem lietotājiem.
3. **Jaunums.** Pēc atjaunināšanas zvaniņā ir viens kopīgs paziņojums par jaunajām nodaļām, nevis pa vienam par katru.
4. **«?» darba vietā** atver šīs lapas nodaļu.
5. **Nodaļa:** ko iegūsi, kas vajadzīgs, soļi, kā jāizskatās rezultātam, biežākās kļūdas, poga «Atvērt» uz īsto vietu. Izlasīto var atzīmēt.
6. **«Parādi man»** izceļ īsto pogu un ved pa soļiem. Pats neko neieslēdz un neaizpilda.
7. **Dokuments.** «Saglabāt kā dokumentu»: viss ceļvedis vai izvēlētas nodaļas drukas izkārtojumā (PDF), ar versiju un datumu.

Dalībnieks ceļvedi, izvēlni un paziņojumu neredz. Ceļvedis nerāda pareizās atbildes un īstus datus; paraugi ir izdomāti.

## 3. Uzbūve

Viens saturs, trīs skati: lapa rīkā, «Parādi man» un dokuments. Otru tekstu nekur neraksta.

| Daļa | Priekšlikums |
|---|---|
| Saturs | `apps/guide/chapters/*.js`: `id`, `module`, `status` (`ready`, `test`, `planned`), `since` (versija), `lv` un `en` teksti, soļi ar `href` un `target` |
| Skats | `apps/guide/guide.js`; adrese `#guide` un `#guide/<nodaļa>` |
| Meklēšana | Nodaļas `routeFind`, lai tās atrod arī globālais meklētājs |
| Paziņojums | Esošais `routeNotices.add()`; otru paziņojumu sistēmu neveido |
| Lietotāja stāvoklis | `route-suite:v1:guide`: `{v:1, greeted, seen, done[]}`. Sinhronizācijai vajag pārbaudi `backup.js`, noteikumu `merge.js` (izlasītais apvienojas) un gadījumu `tests/sync-merge.cjs` |
| Būve | Nodaļu ar `planned` lietotājam nerāda. `test` rāda tikai testa būvē; publicējot funkciju, statusu maina uz `ready` |

**Pārbaude, kas neļauj ceļvedim novecot** (`tests/guide.cjs`):

- katrai vadītāja izvēlnes lapai un katrai RouteMap Studio sadaļai ir nodaļa;
- katra saite atveras un katrs «Parādi man» mērķis ir atrodams;
- katrai nodaļai ir latviešu un angļu teksts;
- pirmais paziņojums parādās vienu reizi, un RouteWrite to nerāda nekad.

## 4. Nodaļas un funkciju stāvoklis

Šis ir arī kopējais saraksts, kas rīkā ir un kas vēl nav. Nodaļas teksts nevienai nav uzrakstīts.

### Realizēts

| Nr. | Ko lietotājs iemācās izveidot | Rīks | Funkcijas stāvoklis |
|---|---|---|---|
| 1 | Sākums: darba vide, profils, valoda, izskats, meklētājs, paziņojumi | RouteMaster | Publicēts |
| 2 | Pirmais uzdevums no sākuma līdz rezultātam | visi | Publicēts |
| 3 | Aktivitāte, grupas un dalībnieki; klātienē vai attālināti | RouteMaster | Publicēts |
| 4 | Karte no tiešsaistes: punkti, maršruti, noformējums, režģis | RouteMap Studio | Publicēts; darbs bez punktiem: testa vidē |
| 5 | Sava karte no attēla vai PDF: ielikšana, kalibrēšana, precizitāte, tikai mērogs | RouteMap Studio | Koordinātu ievade publicēta; pārējais testa vidē |
| 6 | Tiešsaistes karte zem savas, lieko režģi nogriezt, karti nomainīt | RouteMap Studio | Testa vidē |
| 7 | Mācību režģis: simulēts vai kartē iedrukāts | RouteMap Studio, RouteCards, RouteWrite | Testa vidē |
| 8 | Maršruta laika plāns, zonas, GPX un Excel; punkti no citas kartes vai faila | RouteMap Studio | Testa vidē |
| 9 | Drukāta karte precīzā mērogā | RouteMap Studio | Publicēts; kartes kustināšana lapā un druka bez punktiem: testa vidē |
| 10 | Printera pārbaude ar testa lapām | RouteMap Studio | Testa vidē |
| 11 | Kartes versija un nodošana kartītei | RouteMap Studio, RouteCards | Publicēts |
| 12 | Maršruta kartīte: posmi, kolonnas, pareizās atbildes | RouteCards | Publicēts |
| 13 | Vērtēšana, pielaides, laiks, ierobežojumi, atļautie instrumenti | RouteCards | Publicēts |
| 14 | Uzdevuma izmēģināšana kā dalībniekam | Simulācijas | Publicēts |
| 15 | Uzdevuma izsniegšana: QR, saite, īsais kods, ziņa grupai | RouteCards | Publicēts |
| 16 | Interaktīvā karte un instrumenti dalībniekam: ko atļaut un ko dalībnieks redz | RouteCards, RouteWrite | Publicēts |
| 17 | Darbu saņemšana ar kameru un attālināti | RouteMaster | Publicēts |
| 18 | Incidenti, atļaujas un pārkārtojumi | RouteCards, RouteMaster | Publicēts |
| 19 | Rezultāti, gala vērtējums, prezentācija, CSV, kopsavilkums dalībniekam | RouteMaster, RouteCheck | Publicēts |
| 20 | Divas ierīces, Google Drive, rezerves kopija, datu dzēšana | RouteMaster | Publicēts |
| 21 | Ja kaut kas nestrādā: kamera, internets, kods, karte | visi | Publicēts |

### Vēl plānots

Nodaļu raksta kopā ar moduli. Modulis nav gatavs, kamēr nodaļas nav.

| Nr. | Ko lietotājs varēs izveidot | Modulis | Posms [plānā](ROUTE-ROADMAP.md#5-izstrādes-secība) |
|---|---|---|---|
| 22 | Mērījumi ar kompasu, koordinātu noteicēju, lineālu un kalkulatoriem ārpus uzdevuma | RouteTools | 2B; instrumenti jau strādā RouteWrite kartē |
| 23 | Stunda uz tāfeles vai projektora ar karti, teoriju un demonstrāciju | RouteDemo | 2B |
| 24 | Individuāls treniņš ar ģenerētiem uzdevumiem un skaidrojumu | RouteLab | 2B |
| 25 | Distance dabā: QR atzīmes, darbs bez tīkla, rezultāts | RouteGo | 2A; GPS, brīva secība, rogainings un komandas 4 |
| 26 | Jautājums vai uzdevums pie kontrolpunkta vai treniņā | RouteAction | 3 |
| 27 | Salikta nodarbība no vairākiem moduļiem | RouteMaster | 4 |
| – | Apmācību programmas, organizācijas, lomas | RouteMaster | Vēlāk, bez termiņa |

Mazākas idejas, kam vēl vajag lēmumu: ceļu maršrutēšana un augstuma profils (L12), atbildes MGRS sistēmā, PDF karte dalībniekam digitāli ([APROBACIJA.md](APROBACIJA.md)).

## 5. Izstrādes kārtas

| Kārta | Saturs | Gatavs, kad |
|---|---|---|
| C1 Pamats | Lapa «Ceļvedis», izvēlne visos rīkos, pirmais paziņojums, «?», 1.–3. un 11.–21. nodaļa | Jauns lietotājs pēc 2. nodaļas bez palīdzības nonāk līdz rezultātam |
| C2 RouteMap Studio | 4.–10. nodaļa pēc 5.19 aprobācijas, lai apraksta apstiprināto | Lietotājs pēc ceļveža kalibrē savu karti un izdrukā to pareizā mērogā |
| C3 «Parādi man» un dokuments | Pogu izcelšana, drukas izkārtojums, jaunumu paziņojums | Dokumenta un rīka teksts sakrīt; katrs solis izceļ redzamu pogu |
| C4 Katrs jaunais modulis | 22.–27. nodaļa kopā ar moduli | Modulis bez nodaļas netiek pieņemts |

C1 var sākt atsevišķā zarā, bet testa vidē to liek tikai pēc 5.19.479 aprobācijas, lai aprobējamā versija nemainās.

## 6. Kā uzturēt

Ar katru funkciju, kas maina to, ko lietotājs redz: tajā pašā zarā papildina nodaļu abās valodās, uzliek `since` un `status`, atjauno 4. sadaļu un palaiž `tests/guide.cjs`. Ja pogas nosaukums mainās, maina arī nodaļu. Līdz C1 kodam papildina tikai 4. sadaļu.

## 7. Lēmumi īpašniekam

| Nr. | Jautājums | Ieteikums |
|---|---|---|
| L15 | Vai lietotājam ceļvedī rādīt plānotos moduļus | Nē; tikai «Izstrādē» rīku sarakstā kā tagad. Plānoto redz šajā dokumentā |
| L16 | Dokumenta veids | PDF no rīka: vienmēr atbilst versijai, un to var izdrukāt |
| L17 | Vai C1 sākt aprobācijas laikā | Jā, atsevišķā zarā, bez izvietošanas |
| L18 | Vai dalībniekam vajag savu īso ceļvedi | Pagaidām nē; ir pamācība pirms darba |
