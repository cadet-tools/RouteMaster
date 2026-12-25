> **Arhivēts 2026-12-25.** Vēsturisks dokuments, nevis pašreizējais norādījums. Aktuālie dokumenti: [saraksts](README.md).

# Pilnais lietotāja audits V5.7.5 (2026-12-19)

Lomas: galvenais dizainers, funkcionālais testeris, beta lietotājs, pārvaldnieks. Pārbaudīts kā parasts vadītājs ar reālu kopiju (tikai lokāli, nav repozitorijā) un automātiski: 34 lapas × 3 ekrāni (390 px telefons, 1280 px dators gaišajā tēmā, 2560 px platekrāns) = 102 skati. Pārbaudīts: horizontāla pārplūde, ikonas bez izmēra, pogas ar nesaderīgu augstumu vienā rindā, teksts, kas neietilpst pogā, JS kļūdas. Ar to papildināti visi lietotāja 19.12. ekrānuzņēmumi.

## 1. Trūkumu žurnāls

Statuss: ✅ salabots V5.7.5 · ⏳ nākamajā posmā · ❓ vajag lēmumu.

| # | Prioritāte | Kur | Trūkums | Statuss |
|---|---|---|---|---|
| T1 | P0 | RouteCards pārskats, «Uzdevuma QR», konteksta josla | Route saitēm ar klasi `button` nebija pogas stila; ikona izauga līdz 200 px | ✅ kopīgs `a.button` stils un ikonu izmērs |
| T2 | P0 | Master «Nodarbības gaita» | Pogas dažāda platuma | ✅ vienāds platums; telefonā vienas rindas pogas vienādā augstumā |
| T3 | P0 | Master pārskats, Aktivitātes, RouteCards dati | «1 kartīte ar 11 darbiem nav sasaistīta», bet «Sasaistīt» saka «visas jau sasaistītas» un neko nedara. Iemesls: RouteCheck pusē kartītei ir aktivitāte, RouteCards pusē nav saites | ✅ saite tiek atjaunota no RouteCheck puses |
| T4 | P0 | Master navigācija | Incidentiem nav skaitītāja (vecajā RouteCheck bija) | ✅ skaitītāji: aktivitātes, uzdevumi, rezultāti, incidenti (sarkanā krāsā, ja ir) |
| T5 | P1 | Visi moduļi | Pārejot no Master uz moduli un atpakaļ, katru reizi 3 s ielādes logo | ✅ tajā pašā cilnē logo nerāda; to rāda, kad rīku atver no jauna vai pārlādē |
| T6 | P1 | Kājene datorā | Aizņem ~80 px, liels logo | ✅ 37 px, mazāks CADET.LV logo |
| T7 | P1 | Master moduļu pārskats | Zili pasvītroti teksti darbojas kā pogas | ✅ vienotas mazās pogas; izstrādes ceļi pārtraukti |
| T8 | P0 | Master «Rezultāti» | Garš saraksts pa uzdevumiem bez kolonnām; nevar salīdzināt, atlasīt vai redzēt dalībnieka datus (laiks, posmi, kļūdas) | ✅ V5.8.0: rīku bloki, kopīgi filtri, «Tabula» / «Pa uzdevumiem», posmi rindā |
| T9 | P0 | Visas lielās sadaļas | Nav meklēšanas un filtru; meklēšanai jāatrod vārda daļa jebkurā vietā («kalns» → «Grīziņkalns», «ceklec» → «Čekļecovs», bez garumzīmēm) | ✅ V5.8.0: Rezultāti, Dalībnieki, Aktivitātes, Grupas, Uzdevumi, Iesniegumi, Incidenti, Simulācijas, RouteCards «Visi uzdevumi» |
| T10 | P0 | RouteCards «Visi uzdevumi» | Kartīte → grupas → pārkārtojumi vairs nav ievilkti viens zem otra kā vecajā RouteCheck; visi izskatās vienā līmenī | ✅ V5.8.0: koks ar līnijām un virsrakstiem |
| T11 | P1 | RouteCards «Saņemt pieprasījumus» | «Gaida apstrādi: 2» — nav skaidrs, kas tas ir un ko darīt. Tie ir šifrēti QR, kas noskenēti ierīcē bez šī uzdevuma atslēgām; 5 vienlīdz svarīgas pogas | ✅ V5.8.0: «Darbi, ko šī ierīce nevar atvērt» ar 3 izvēlēm un paskaidrojumu |
| T12 | P1 | Vairākas lapas (telefons) | Garas pogu etiķetes pārplūst («Izmēģināt dalībnieka skatā», «Pārcelt RouteCheck kopiju (fails)», «Darba vide un Google Drive») | ✅ V5.8.0: etiķetes telefonā lūzt rindās |
| T13 | P1 | RouteCards QR/dati telefonā | Darbību rindā viena poga 44 px, citas 92 px (teksts lūzt) | ✅ V5.8.0: neietilpstošas pogu rindas → pilna platuma pogas viena zem otras, vienāds augstums |
| T14 | P1 | Visas sadaļas | Nav atzīmēšanas vairākiem uzreiz (dzēst, pārkārtot, eksportēt), kas bija vecajā RouteCheck | ⏳ posms B |
| T15 | P1 | Master | Vecā RouteCheck prezentācijas režīms, CSV, drukāšana un pārsūtīšana ir tikai moduļos, ne Master rindās | ⏳ posms B (paritātes saraksts) |
| T16 | P1 | Vadītājs ar telefonu | Lai skenētu ar telefonu, vadītājam pašam jāpārnes uzdevums uz telefonu | ⏳ posms C |
| T17 | P2 | Attālināti uzdevumi | Nav uzdevuma koda un saites plūsmas darbam no mājām, nav ceļa darbam atpakaļ bez klātienes | ❓ posms D |
| T18 | P2 | Uzdevuma QR | Nav redzams, cik dalībnieku noskenēja uzdevuma QR | ❓ posms D (vajag serveri) |
| T19 | P2 | Visi rīki | Nav izstrādātāja paneļa kļūdu lasīšanai | ✅ V5.7.5 |
| T21 | P0 | RouteCards grupas nodarbība | «Sākt» prasa pareizās atbildes, bet nodarbības redaktorā posmi bloķēti un nav ceļa uz kartīti — strupceļš | ✅ norāde un poga «Atvērt kartīti un ievadīt atbildes» redaktorā un kļūdas paziņojumā |
| T22 | P1 | RouteCards grupas, kartītes | Nav paziņojuma, ka uzdevums vai grupa izveidota vai dzēsta; dzēšanas apstiprinājums nerāda, ko tieši dzēš (nosaukums, grupa, darbu skaits) | ✅ Master V5.8.0 (paziņojumi; aktivitātes dzēšana rāda datus); RouteCards ⏳ posms B |
| T23 | P1 | RouteCards «Uzdevuma QR» grupas, «Visi uzdevumi» | Nevar atzīmēt vairākas grupas vai kartītes dzēšanai | ⏳ posms B (T14) |
| T24 | P1 | Dzēšanas apstiprinājums | Jaunā dzēšanas logā koda laukā paliek iepriekšējais kods | ✅ lauks sākas tukšs |
| T25 | P1 | RouteCards, RouteCheck galvene | Google sinhronizācijas mākonītis tikai Master | ✅ visos vadītāja rīkos (arī lokāli; klikšķis ved uz iestatījumiem) |
| T26 | P1 | Visa saime, platekrāns | Saturs saspiests 1176 px vidū | ✅ līdz 1560 px (RouteCheck pārskats līdz 2400 px); moduļi platekrānā 4 kolonnās |
| T27 | P1 | Master moduļu pogas | Pogas nelīdzenās rindās | ✅ vienāda platuma režģis pa divām |
| T28 | P0 | Master aktivitātes | Aktivitāti nevar dzēst; «Aktivitātes iestatījumi» (tikai nosaukums + «Saglabāts» lapas apakšā) nav saprotams; nav atkārtotas sākšanas (jauna nodarbība tai pašai grupai) | ✅ V5.8.0: arhivēt / atjaunot / dzēst no arhīva ar datu kopsavilkumu; skaidri iestatījumi; «Pārkārtot» no Master |
| T29 | P1 | Visi paneļi | Daudz paneļu bez skaidrojuma, ko tie dara un kāds būs rezultāts; daļa lieki — jāsamazina un katram jādod viens teikums «ko tas dara» | 🔶 V5.8.0 daļēji (aktivitātes, grupas, nesaprotamie kodi); pilna revīzija kopā ar apvienošanu |
| T30 | P1 | Master aktivitāte «Pievienot grupu» | Izvēlnē redzams vārds (piem., «Jānis Eglis») kā grupa — grupas un dalībnieki jaucas | ✅ V5.8.0: «Esoša grupa» vai «Jauna grupa» ar skaidrojumu |
| T31 | P0 | RouteCheck tiešā saite uz darbu | Lietotāja vietnē dažai kartītei «Pārbaudes dati nav pieejami. Vispirms publicē uzdevumu RouteCards», lai gan rezultāti ir. Lokāli ar kopiju neatkārtojas; jāpārbauda ar izstrādātāja paneli tieši tajā pārlūkā | ✅ V5.8.0: saņemtie darbi atveras vienmēr (kopija citai grupai / trūkst RouteCheck kopijas / nav momentuzņēmuma); paziņojums ar iemeslu |
| T32 | P1 | Nodarbības sākšana | Vadītājam jāatrod, kur sākt atkārtotu nodarbību / pārkārtojumu; nav viena ceļa no Master | ✅ V5.8.0: «Pārkārtot» Master rindās publicētiem uzdevumiem |
| T20 | P1 | RouteCards uzdevuma QR prezentācija | Prezentācijā zīmols «RouteCheck», bet QR atver RouteWrite | ✅ rāda RouteWrite |

Lapas «Par rīku» tukšs saturs (ekrānuzņēmums 01:47) netika atkārtots ne 864, ne 1000, ne 1280 px platumā. Ja tas atkārtojas, izstrādātāja paneļa žurnāls tagad parādīs kļūdu.

## 2. Novērtējums

| Aspekts | Vērtējums | Kāpēc |
|---|---|---|
| Moduļu savstarpēja sadarbība | 5/10 | Dati plūst (kartīte → Master → RouteCheck → rezultāti → saite uz darbu), bet katra pāreja ir jauna lapa ar savu atmiņu; sasaistīšanas kļūdas (T3) rodas tieši uz robežām |
| Viegla piekļuve | 6/10 | Pārskats ar moduļu sadaļām un tiešām saitēm uz darbu ir; trūkst meklēšanas (T9) un viena «nākamā darbība» katrā vietā |
| Pārvaldība | 5/10 | Nav vairāku atlases (T14), daļa darbību ir tikai moduļos (T15) |
| Datu lasīšana | 4/10 | Rezultāti nav tabula (T8); dalībnieka detaļas tikai RouteCheck pārskatā |
| Vienots dizains | 6/10 | Pamats ir RouteCheck, bet saites un pogas jaukti (T1, T7), ielikumi «vienā līmenī» (T10) |
| Ekrāni no telefona līdz platekrānam | 7/10 | Pārplūdes nav nevienā no 102 skatiem; vāji punkti ir garas etiķetes un nevienāds pogu augstums (T12, T13) |
| Vadītāja ātrums | 4/10 | Katrai darbībai jāpārslēdz rīks; ar telefonu jāstrādā paralēli datoram |

## 3. Tava doma strukturēti

1. **Mērķis.** Vecais RouteCheck bija viens rīks ar vienu uzdevumu, kur viss bija vienā vietā un viegli kontrolējams. RouteMaster jāsasniedz tas pats efekts, lai gan moduļu būs daudz.
2. **Lietotāji.** Vadītājs (vada, sagatavo, saņem, vērtē) un dalībnieki, gan klātienē, gan attālināti.
3. **Uzdevumu veidi.** (a) Viena moduļa uzdevums, piemēram, maršruta kartīte RouteWrite. (b) Simulācija vai mēģinājums. (c) Individuāls salikts uzdevums: dalībnieks sagatavo kartīti RouteWrite, izmanto RouteLab rīkus (kompass, koordinātes), pēc tam vadītājs dod RouteGo uzdevumu ar atsevišķiem punktiem vai pēc tās pašas kartītes.
4. **Vadītāja prasības.** Ātri un ērti, bez staigāšanas pa rīkiem; dati ātri lasāmi un fiksējami; uzdevumi ātri sagatavojami; telefons kā skeneris bez paralēla darba ar datoru, kamēr dalībnieks gaida.

## 4. Vai smalkais dalījums ir rentabls?

**Dalībniekam — jā.** RouteWrite (un nākotnē RouteGo un RouteLab dalībnieka skati) jāpaliek atsevišķiem: tie ir mazāki, darbojas bez pieteikšanās, un to robeža aizsargā vadītāja datus.

**Vadītājam — pašreizējā formā nē.** Šodien RouteCards un RouteCheck ir pilnas atsevišķas RouteCheck kopijas ar savu atmiņu. Tāpēc:
- katra pāreja pārlādē lapu (T5);
- dati jāsaskaņo starp trim atmiņām, un sasaistīšanas kļūdas rodas tieši tur (T3);
- tās pašas darbības (prezentācija, CSV, atlase) jāatkārto katrā modulī (T15);
- jaunam modulim (RouteGo, RouteLab) būtu jāiziet tas pats ceļš.

**Ieteikums.** Vadītājam ir viena darba vieta, Master. Moduļi tajā ir sadaļas ar vienu kopīgu datu krātuvi. Patstāvīgās moduļu adreses paliek kā ieeja tiem, kas lieto tikai vienu rīku. Dalībnieka lietotnes paliek atsevišķas. To dara pakāpeniski, nevis pārrakstot: vispirms kopīgās darbības (meklēšana, tabula, atlase, prezentācija) ieliek Master, un tikai pēc tam pārnes RouteCards/RouteCheck skatus.

## 5. Plāns

**Posms A — datu lasīšana un kārtība (V5.8.x)**
- Rezultāti kā tabula katram uzdevumam: dalībnieks, grupa, punkti, %, AP/DA/NA, laiks, iesniegts, statuss. Kārtošana pēc kolonnām, rindas klikšķis atver darbu RouteCheck pārskatā. Telefonā tabula pārvēršas kartītēs.
- Vienota meklēšana un filtri (aktivitāte, grupa, līmenis, statuss) Rezultātos, Dalībniekos, Aktivitātēs, Uzdevumos, RouteCards «Visi uzdevumi» un RouteCheck darbu sarakstā. Meklēšana atrod vārda daļu jebkurā vietā, bez reģistra un garumzīmēm.
- RouteCards «Visi uzdevumi»: atjaunot kartīte → grupas → pārkārtojumi kā vecajā RouteCheck.
- «Gaida apstrādi»: skaidrojums vienā teikumā un viena galvenā darbība.
- Telefonā īsākas etiķetes un vienāds pogu augstums.

**Posms B — pārvaldība kā vecajā RouteCheck**
- Atzīmēšana vairākiem (kartītes, grupas, darbi, dalībnieki) ar darbībām «Dzēst», «Pārkārtot», «Eksportēt CSV» un «Pārvietot uz grupu».
- Katrai izveidei un dzēšanai paziņojums; dzēšanas logs vispirms parāda, ko dzēš (nosaukums, grupa, darbu un rezultātu skaits), un tikai tad prasa apstiprinājumu.
- Paritātes saraksts ar katru vecā RouteCheck funkciju (prezentācijas režīms, CSV, drukāšana, pārsūtīšana, kopīgošana, pārkārtojumi, grupu nodarbības) un ceļu uz to no Master.

**Posms C — telefons kā vadītāja skeneris**
- Uzdevuma rindā Master/RouteCards poga «Skenēt ar telefonu» rāda QR. Telefons to noskenē, un atveras RouteCheck ar jau pārnestu šī uzdevuma atšifrēšanas atslēgu (esošais šifrētais ierīču pārsūtīšanas formāts, derīgs ierobežotu laiku) un uzreiz palaistu skeneri.
- Telefonā: skenē, pārbauda un uzreiz rāda dalībniekam rezultāta QR, lai viņš negaida pie datora.
- Atpakaļ uz datoru: ar Google — automātiski; lokāli — viens rezultātu pārsūtīšanas QR nodarbības beigās (esošais formāts).

**Posms D — attālināti un skaitītāji (vajag lēmumu)**
- Attālinātam uzdevumam ir saite un īss kods ar darba laika logu. Darbs atpakaļ bez servera: dalībnieks sūta iesnieguma kodu vai failu (e-pastā vai mākonī), vadītājs to ielīmē vai ievelk Master.
- «Cik noskenēja QR» un tiešsaistes darbu atgriešana bez failiem nav iespējama bez servera. Variants: mazs Supabase projekts (to jau lieto VK2), kas glabā tikai uzdevuma ID un skaitu, bez personas datiem. Jāizlemj par datu aizsardzību un izmaksām.

**Posms E — salikti uzdevumi (RouteGo, RouteLab)**
- Master «Uzdevums» kļūst par soļu virkni no dažādiem moduļiem: RouteWrite kartīte → RouteLab rīki → RouteGo punkti vai kartītes maršruts. Katrs solis atgriež rezultātu vienā dalībnieka ierakstā. Pirms tam jābūt posmiem A–C, lai jaunie moduļi uzreiz saņemtu kopīgo tabulu, meklēšanu un atlasi.

## 6. Lēmumi, kas vajadzīgi no tevis

1. Vai vadītāja moduļus pakāpeniski apvienot Master (4. sadaļas ieteikums)?
2. Vai drīkst lietot mazu serveri (piemēram, Supabase) QR skenējumu skaitam un attālinātai darbu atgriešanai, vai paliekam pilnībā bez servera?
3. Licenču jautājumi no docs/ACCOUNTS-LICENSING.md (joprojām atvērti).

## 7. Lēmumi (2026-12-19) un nākamie posmi

- **Serveris:** Google Apps Script (neaizmieg, ikdienas tīrīšana). Kods un instrukcija: [APPS-SCRIPT.md](../APPS-SCRIPT.md). Lieto īsajiem kodiem, nākotnē arī darbu nodošanai bez QR attālināti (iesūtne).
- **Apvienošana:** vadītāja moduļi tiks sasaistīti vienā sistēmā (Master), jo dalījums nav vērtīgs, ja tas nedarbojas pareizi un vienoti. Dalībnieka lietotnes paliek atsevišķas.
- **Aktivitātes** arhivē; dzēšana tikai no arhīva.
- **Rezultāti** pa rīku blokiem; tabula vai pa uzdevumiem; filtri abiem.

Nākamais: posms B (atzīmēšana vairākiem, RouteCards paziņojumi un dzēšanas logs ar datiem, paritātes saraksts) kopā ar vadītāja moduļu apvienošanas pirmo soli; pēc Apps Script URL — īsie kodi publicēti; posms C (telefons kā skeneris).
