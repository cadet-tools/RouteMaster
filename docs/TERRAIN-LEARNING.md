# Reljefs, slīpums un teritoriju mērījumi: mācību tēmas

Sagatavots 2027-01-02 RouteDemo un RouteLab ([plāns 1G](https://github.com/cadet-tools/RouteMaster/pull/101), TP-D). **Priekšlikums, moduļos nav ielikts.** Metodiku apstiprina īpašnieks, tad saturu pārņem `apps/learning-content` uzturētājs (zars `claude/project-thread-8yfqub`), un RouteLab ņem viņa commit. Avoti un dati: [TERRAIN-PLANNING.md](TERRAIN-PLANNING.md).

## 1. Kas jau ir un ko pieliek

| Tēma (`topicId`) | Tagad | Pieliek |
|---|---|---|
| `topo-maps` | Horizontāles jēdziens, slāņi, profils A–B | nekas |
| `relief` | Augstums pēc horizontālēm, reljefa formas, slīpums %, demonstrācija; ģeneratori `contour-height`, `slope-percent` | Augstuma starpība, augstums starp horizontālēm, slīpums grādos, ceļš nogāzē, profils, redzamība |
| `elevation-data` | nav | No kurienes augstums; virsma pret zemi; augstuma sistēma; cik skaitlim ticēt |
| `area` | nav | Platība, perimetrs, hektāri, mēroga kvadrāts |
| `terrain-planning` | nav | Vietas izvēle pēc platības, slīpuma, ūdens un robežām |

Esošos ģeneratorus un to versijas nemaina: izdotie uzdevumi paliek derīgi.

## 2. Tēma `relief`: papildinājums

**Mērķis:** dalībnieks no kartes pasaka, cik augstu ir punkts, kur ir stāvāk un cik jākāpj.

1. **Augstuma starpība.** No galamērķa augstuma atņem sākuma augstumu. Plus ir kāpums, mīnus kritums. Starpība nav kāpums ceļā: starp A un B var būt ieleja.
2. **Augstums starp horizontālēm.** Ja punkts ir divas piektdaļas no attāluma starp 100 m un 105 m, tas ir ap 102 m. Tas ir tuvinājums. Virsotne starp pēdējo horizontāli un nākamo ir zemāka par nākamo horizontāli.
3. **Slīpums.** Procenti: starpība ÷ horizontālais attālums × 100. Grādi: arktangenss no tās pašas dalīšanas.

   | % | 5 | 10 | 20 | 35 | 50 | 100 |
   |---|---|---|---|---|---|---|
   | ° | 2,9 | 5,7 | 11,3 | 19,3 | 26,6 | 45,0 |

4. **Ceļš nogāzē ir garāks par karti**, bet mazāk, nekā šķiet: pie 20 % par 2 %, pie 50 % par 12 %. Laiku vairāk maina kāpums, nevis garums.
5. **Solis nosaka, ko karte rāda.** Ja solis ir 5 m, 4 m augsts valnis var nebūt redzams.
6. **Redzamība.** Izliekta nogāze aizsedz pakāji, ieliekta atklāj. Pārbauda ar profilu: ja starp A un B reljefs paceļas virs taisnes, B neredz. Mežs un ēkas profilā nav.

**Tipiskās kļūdas:** 45° = 50 %; slīpumu dala ar ceļa garumu, nevis horizontālo attālumu; ieleju notur par grēdu; skaita līnijas, nevis atstarpes.

**RouteDemo:** (a) velk A un B, blakus profils, starpība un slīpums; (b) viena nogāze ar soli 2, 5 un 10 m, redz, kas pazūd; (c) ēnojums ieslēdzams un izslēdzams pār tām pašām horizontālēm; vispirms grupa pasaka, kur ir stāvāk, tad ieslēdz ēnojumu.

## 3. Tēma `elevation-data`

**Mērķis:** dalībnieks zina, ko nozīmē augstuma skaitlis un kad tam neticēt.

- **Virsmas modelis (DSM)** rāda to, ko sensors redz no augšas: koku galotnes un jumtus. **Reljefa modelis (DTM)** rāda zemi. Kāpumam un slīpumam vajag zemi.
- **Piemērs ar īstiem datiem: Gaiziņkalns.** Augstums ir [311,6 m](https://www.lsm.lv/lv/raksts/vide-un-dzivnieki/dzive/meklejot-latvijas-augstako-punktu-parmera-gaizina-augstumu.a208923/), bet brīvais pasaules virsmas modelis GLO-30 virsotnē rāda 322,2 m: par 10,6 m vairāk. Turpat meža mala izskatās pēc stāvas kraujas, kuras dabā nav.
- **Šūna.** 30 m modelī viens skaitlis ir visai 30 m šūnai. Valni, grāvi vai uzbērumu tas nerāda.
- **Augstuma sistēma.** Latvijā ir LAS-2000,5. Augstumus no dažādām sistēmām nesalīdzina bez pārrēķina. Telefona GPS augstums ir vēl neprecīzāks.
- **Profilā augstums parasti ir palielināts.** Nogāze izskatās stāvāka, nekā ir.

**RouteDemo:** viena vieta, divi modeļi blakus, profils pār meža malu. Jautājums grupai: kur beidzas kalns un kur sākas mežs?

## 4. Tēma `area`

**Mērķis:** dalībnieks no kartes nosaka laukuma platību un perimetru un pasaka to hektāros.

1. 1 ha = 100 m × 100 m = 10 000 m². 1 km² = 100 ha. Salīdzinājumam: futbola laukums 105 × 68 m ir 0,71 ha.
2. **Vispirms malas metros, tad reizina.** 4 cm × 4 cm kartē 1:25 000 ir 1000 m × 1000 m = 100 ha.
3. **Mēroga kvadrāts.** Tas pats kvadrātcentimetrs 1:10 000 ir 1 ha, 1:25 000 ir 6,25 ha, 1:50 000 ir 25 ha.
4. **Neregulāru laukumu** sadala taisnstūros un trijstūros vai skaita režģa kvadrātus; pusaizpildītos skaita pa pusei.
5. **Perimetrs** ir malu summa. Vienai platībai tas var būt dažāds: 100 × 100 m ir 400 m, 200 × 50 m ir 500 m.
6. **Platība kartē ir horizontāla.** Nogāzē zemes virsma ir lielāka (pie 20 % par 2 %), bet zemes platību dokumentos skaita horizontāli.

**Tipiskās kļūdas:** kvadrātcentimetrus reizina ar mērogu vienreiz; m² un ha sajauc par 10 vai 100 reizēm; perimetru un platību sajauc.

**RouteDemo:** taisnstūris ar izmēru lauciņiem; maina platumu, un platība paliek nemainīga, bet perimetrs mainās. Daudzstūris ar velkamiem stūriem un malu garumiem.

## 5. Tēma `terrain-planning`

**Mērķis:** dalībnieks izvēlas vietu pēc vairākiem nosacījumiem un pamato izvēli.

Secība: (1) ko vajag: platība, slīpums, ūdens, ceļš; (2) ko nedrīkst: aizsargjosla, sveša zeme, slapja vieta; (3) atrod 2–3 vietas kartē; (4) izmēra platību, slīpumu, attālumu līdz ūdenim un ceļam; (5) salīdzina tabulā; (6) pārbauda dabā.

- **Zemākā vieta nav nometnes vieta:** ieplakā krājas ūdens un aukstums. Grāvji un purva zīmes rāda, kur ir slapjš.
- **Robeža kartē nav robeža dabā.** Kadastra līnija ir informatīva ([piezīme par precizitāti](TERRAIN-PLANNING.md#4-ēkas-kadastrs-ūdeņi-un-meliorācija)). Atļauju prasa zemes īpašniekam.

**Nodarbība (45 min):** 5 min uzdevums, 15 min darbs pāros ar karti un lineālu, 10 min mērījumi, 10 min aizstāvēšana, 5 min kopsavilkums. Vērtē pamatojumu, ne tikai izvēli.

Skaitliskās robežas (platība, slīpums) uzdevumā nosaka vadītājs. Šeit nav oficiāla normatīva.

## 6. Uzdevumu ģeneratori

Melnraksts ir `prototypes/terrain/exercises.cjs`, līgums tāds pats kā `apps/learning-content/practical.js`; latviski un angliski, ar padomu un risinājumu. Pārbaude `node prototypes/terrain/exercises.test.cjs`: 8 ģeneratori, 12 800 uzdevumi, atbildes arī ar roku pārrēķinātos paraugos.

| Ģenerators | Tēma | Atbilde, pielaide pēc noklusējuma |
|---|---|---|
| `height-difference` | `relief` | m, precīzi |
| `height-between` | `relief` | m, 1 m |
| `slope-degrees` | `relief` | °, 0,5° |
| `slope-length` | `relief` | m, 1 m |
| `area-rectangle` | `area` | ha, 0,01 ha |
| `area-map` | `area` | ha, 2 % |
| `perimeter` | `area` | m, precīzi |
| `site-choice` | `terrain-planning` | viena no 3–4 vietām; tieši viena der |

Pielaides maina vadītājs. Piešķirtā darbā `given` dalībniekam nesūta ([līgums](ROUTE-DATA-CONTRACTS.md)).

**Pārņemšana:** ģeneratorus pieliek ar `routeExercises.extend`; tēmas `topics-more.js`; RouteLab `model.js` sarakstā `TOPICS` papildina `relief` un pieliek `area` un `terrain-planning`. Uzdevumus uz īstas kartes (platība ar punktiem, augstums pie kursora) taisa tikai pēc tam, kad mērījums ir kopīgajā dzinējā; atbildi tad aprēķina dzinējs.

## 7. Kas jāapstiprina īpašniekam

1. Jaunās tēmas `elevation-data`, `area` un `terrain-planning`, un to secība pēc `relief`.
2. Slīpumu māca procentos un grādos; procenti ir pirmie.
3. Pielaides 6. sadaļā.
