# Aprobācija: RouteTools, RouteDemo un RouteLab

Šo trīs moduļu praktiskais kontrolsaraksts. Tas papildina [kopīgo aprobāciju](https://github.com/cadet-tools/RouteMaster/blob/integration/2027-01/docs/APROBACIJA-KOPIGA.md): tur ir visas saimes secība (solis 1 līdz 6), šeit sīkākās pārbaudes. Kas kopīgajā jau izdarīts, šeit nav jāatkārto.

**Adrese:** <https://routemaster-integration-tests.cadet-latvia.workers.dev>, piekļuves frāze tā pati. Sākumlapas apakšā jābūt dzinējam 0.43.0. Moduļu atsevišķās adreses (`routedemo-tests`, `routelab-tests`) aprobācijai neder: tur ir vecais dzinējs 0.32.0.

**Kā pierakstīt:** [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100) komentārā soļa numurs, ierīce un ko redzēji, piemēram «M7, Android Chrome: noteicējs pēc pagriešanas pazūd». Ķeksīšus tur liek tikai īpašnieks. Kas nav izmēģināts, paliek neatzīmēts. Lieto izdomātus vārdus.

| Kopīgās secības solis | Šeit | Issue 100 | Laiks |
|---|---|---|---|
| 2. Konti un licence | M1–M3 | S04, S13 (standarts V1.2) | 5 min |
| 4. Moduļi kopā, dators | M4–M9 | B05, B06, D02, L01–L03 | 25 min |
| 5. Telefons un bezsaiste | M10–M15 | B05, B06, B08, T01, T02, D03 | 20 min |
| 6. Projektors, papīrs, kamera | M16–M20 | B03, B09, D01, D03 | 20 min |
| Mācību metodika, jebkurā laikā | M21–M23 | D02, L01–L03 | pēc iespējas |

## Konti un licence

- **M1. Dalībnieks bez konta.** Telefonā vai privātā logā atver vadītāja izdotu RouteLab saiti. Gaidāms: nekas neprasa Google kontu, licenci vai frāzi; darbu var izpildīt un nosūtīt. Ja izmēģini licences beigas ([LICENCE-APPROBATION](https://github.com/cadet-tools/RouteMaster/blob/integration/2027-01/docs/LICENCE-APPROBATION.md) C8), jau izdotais darbs telefonā jāpabeidz un rezultāts jāsaņem.
- **M2. RouteTools un RouteDemo bez konta.** Pēc frāzes atver abus, nepieslēdzoties ar Google. Gaidāms: instrumenti, kalkulatori, tāfele un mācību tēmas strādā.
- **M3. Izrakstīšanās.** Ar savu kontu RouteDemo atver savu attēlu, tad RouteMaster iestatījumos izraksties un atver RouteDemo «Kartes» vēlreiz. **Zināms:** Studio kartes un pēdējais attēls tur joprojām redzami (ACC-RT-01, ACC-RT-02). Nav jāziņo; vajag tikai lēmumu, kā tam jābūt.

## Dators

- **M4. RouteTools instrumenti.** Atver kompasu, noteicēju, lineālu un transportieri. Velc, griez aiz sarkanajiem stūru rokturiem, kompasa skalu aiz dzeltenā. «Izskats»: caurspīdīgums, izmērs, krāsas; «Bloķēt».
- **M5. Ziemeļi.** Tiešsaistes kartē atver noteicēju un pārslēdz «Režģa Z» uz «Ģeogrāfiskie ziemeļi». Gaidāms: noteicējs paliek paralēls režģim; kompasam pogas «Metode» nav; RouteDemo un RouteTools izvēle ir viena.
- **M6. Mērogs un kalkulatori.** Maini «Kartes mērogs» (1:10 000, 1:50 000, savs): noteicējam, lineālam un režģa solim jāmainās līdzi. Pie «Noteicējs» izvēlies citu mērogu: jāparādās brīdinājumam. Izmēģini divus kalkulatorus ar skaitļiem, kuru atbildi zini.
- **M7. RouteDemo «Kartes».** Atver RouteMap Studio karti ar punktiem un savu PDF ar vairākām lapām. Gaidāms: Studio karte pēc tam nav mainījusies.
- **M8. RouteLab vadītājs** (vajag kontu). Jauns darbs ar savu Studio karti, nomaini vienu pielaidi, izsniedz. Pēc izpildes apskati rezultātu tabulu un CSV. Pēc izdošanas pamaini karti Studio: izdotais darbs paliek tāds pats. Iestatījumos «Kartes augšpusē» izmēģini ģeogrāfiskos ziemeļus.
- **M9. Demonstrācija.** Sākumlapā «Demonstrācija» → RouteTools un RouteDemo. Gaidāms: redzama tikai izdomātā karte, nevis savas.

## Telefons un bezsaiste

- **M10. RouteTools.** Ar vienu pirkstu pārvieto, ar diviem pagriez, nobloķē. Gaidāms: pogas ērti trāpāmas, panelis neaizsedz instrumentu.
- **M11. RouteLab dalībnieks.** Teorija un treniņš, trīs punkti ar koordinātu noteicēju, tad vadītāja uzdots darbs; «Nosūtīt vadītājam».
- **M12. Kontrolēts RouteLab darbs.** Dalībnieks neredz, kas ir pareizi. Izsniedzot piekļuves kodu, pārbaudi termiņu, pagarināšanu un atsaukšanu. Kods ir demonstrācija, nevis servera aizsardzība.
- **M13. Instalēšana.** RouteTools un RouteDemo: «Instalēt lietotni», telefonā «Pievienot sākuma ekrānam».
- **M14. Bez interneta.** Lidmašīnas režīmā atver abus no ikonas. Gaidāms: demonstrācijas karte, instrumenti, tēmas un RouteDemo jau ielādētais PDF strādā.
- **M15. RouteLab bez interneta.** Treniņa vidū aizver lapu, izslēdz internetu, atver un pabeidz.

## Projektors, papīrs, kamera

- **M16. Lielais ekrāns.** RouteDemo ar «+» un «−» iestati pogas, lai redz no telpas beigām; ieslēdz pilnekrānu, pārvelc rīkjoslu uz citu malu.
- **M17. Skārientāfele.** Ar pirkstiem pagriez kompasu un noteicēju, atver «Pielāgot» un noteicējam «Metode». Gaidāms: panelis neaizsedz instrumentu. Atver «Mācību vide» tēmu un atgriezies: karte ir tur, kur bija.
- **M18. Druka.** RouteDemo «Drukāt» 1:25 000, faktiskais izmērs 100 %. Gaidāms: 1 km ir 4 cm ar lineālu.
- **M19. Kamera.** Tēma «Azimuts», demonstrācija, «Kamera fonā». Gaidāms: pēc «Izslēgt kameru», pāriešanas citur un lapas aizvēršanas kameras lampiņa nodziest.
- **M20. QR.** RouteLab rezultāta QR nolasi ar kameru RouteMaster lapā «Iesniegumi».

## Mācību metodika

- **M21. Tēmas.** Vai skaidrojumi, piemēri un secība ir tādi, kā māci? Īpaši LKS-92 un MGRS režģa ziemeļi, MGRS ciparu nogriešana. Oficiālo apzīmējumu galīgo vērtējumu atliec, līdz skaidri lietošanas noteikumi.
- **M22. RouteLab, patstāvīga instrumentu izvēle.** Izvēlies nepareizu noteicēja mērogu: tas nedrīkst izlaboties pats. Pāreja uz formālo RouteWrite pārbaudi: treniņa punkti tur neparādās.
- **M23. Pielaides.** Vai noklusētās pielaides un grūtības pakāpes ir piemērotas? Vadītājs katram darbam tās var mainīt.

Automātiski pārbaudīto un zināmās neatbilstības skat. [ROUTETOOLS-ROUTEDEMO-STATUS.md](ROUTETOOLS-ROUTEDEMO-STATUS.md) un RouteLab zara `docs/ROUTELAB-STATUS.md`; trūkstošos materiālus un tiesības [LEARNING-SYMBOLS.md](LEARNING-SYMBOLS.md#5-avoti-tiesības-un-trūkstošie-dokumenti).
