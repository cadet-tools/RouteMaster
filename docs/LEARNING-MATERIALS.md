# V1 un V2 mācību materiālu inventārs

Atjaunots 2026-12-26. Mērķis: viss Virtual Compass V1 un V2 repozitorijos esošais mācību saturs tiek pārņemts, un ir skaidrs, kas jāizstrādā no jauna. Avots, ja nav teikts citādi, ir privātais [virtual-compass-v2 `8762121`](https://github.com/cadet-tools/virtual-compass-v2/tree/8762121e11e7baca5d1154a1f688bebd6bbad29b).

Galamērķis ir viena Route mācību bibliotēka: RouteDemo no tās rāda teoriju un demonstrācijas, RouteLab lieto tos pašus ID un ģeneratorus. Materiālu dublikātus katram modulim neveido.

## 1. Tēmas

| Tēma | Ieteiktais ID | Saturs Git | Avots | Statuss |
|---|---|---|---|---|
| Mērogs un attālumi | `scale` | Ir, pilns | `v2/materials/merogs-un-attalumi.html` | Automātiski pārbaudīts V2 |
| Azimuts un direkcijas leņķis | `azimuth` | Ir azimuts; direkcijas leņķim atsevišķa satura nav | `v2/materials/azimuts.html` | Automātiski pārbaudīts V2 |
| Direkcijas leņķis | `grid-bearing` | Nav; jāizstrādā | – | Izstrādāt RouteDemo un RouteLab posmā |
| Koordinātes | `coordinates` | Nav; jāizstrādā | Koordinātu noteicēja skaidrojumi (zem tabulas) | Izstrādāt RouteDemo un RouteLab posmā |
| Topogrāfiskās kartes | `topo-maps` | Nav; jāizstrādā | – | Izstrādāt RouteDemo un RouteLab posmā |
| Topogrāfiskie apzīmējumi | `topo-symbols` | Nav; jāizstrādā; ir tikai trīs apzīmējumu attēli | `img/topo103…`, `topo502…`, `topo503…` | Izstrādāt RouteDemo un RouteLab posmā; attēliem vispirms [tiesības](#5-attēlu-un-karšu-tiesības) |

Papildu mācību saturs, kas jau ir Route pusē: koordinātu noteicēja divu metožu attēli un soļi dzinējā (`engine/instruments/methods.js`, `method-slides.js`) un RouteWrite metodiskie skaidrojumi pēc vērtējuma. Tie pieder tēmai `coordinates`.

## 2. Materiāli Git

### Mērogs un attālumi

| Daļa | Ko dara | Galamērķis |
|---|---|---|
| Interaktīvs lineāls uz kartes | Velk marķierus vai ievada cm un mm; blakus dzīvs skaidrojums, cik tas ir dabā | RouteDemo demonstrācija |
| Mēroga kalkulators | Mērogs + cm vai mm → attālums ar aprēķina gaitu | RouteTools kalkulators, redzams RouteDemo |
| Tests, 10 jautājumi | Mērogs 1:10 000, 25 000, 50 000 vai 75 000; 1–20 cm vai 10–200 mm; atbilde metros, precizitāte 0,1 m; skaidrojums pēc atbildes; progresa josla | RouteLab ģenerators; RouteDemo ar atklājamu atbildi |

V2 versija labo V1 kļūdu (kalkulatora mērvienības laukiem bija viens ID) un strādā arī stāvus ekrānā. V1 oriģināls: `merogs-un-attalumi.html` repozitorija saknē.

### Direkcijas leņķis un azimuts

| Daļa | Ko dara | Galamērķis |
|---|---|---|
| 360° panorāma ar kompasu | Skatītājs griežas; kompasa pamatne, skala un adata seko; radars rāda mērķus; var ievadīt grādus | RouteDemo demonstrācija |
| Kameras fons | Panorāmas vietā ierīces kamera | RouteDemo, pēc izvēles |
| Apmācība, 2 varianti pa 5 soļiem | Azimuts uz objektu; objekts pēc dotā azimuta | RouteDemo un RouteLab |
| Paštests, 1. variants | Nejaušs mērķis, atbilde grādos, pielaide ±3° pa īsāko loku, padoms pēc kļūdas, uzskaite | RouteLab |
| Paštests, 2. variants | Trīs numurēti mērķi, jāatrod dotais azimuts | RouteLab |

V2 versijā panorāmas bibliotēka ir lokāla, un ir labots skārienekrāna izkārtojums. V1 oriģināls: `azimuts2.html`.

### Vecākas versijas un palīgfaili

| Fails | Kas tas ir | Ko darīt |
|---|---|---|
| `Arhive/azimuts.html` | Agrāks azimuta materiāls: panorāma un kompass, bez apmācības un testa | Saglabāt vēsturei; saturu pilnībā sedz V2 |
| `Arhive/direkcijas-lenkis-un-azimuts.html` | Tāds pats agrāks variants | Tas pats |
| `coming-soon.html`, `Arhive/coming-soon-arhived.html` | Tukšas «drīzumā» lapas | Nepārnest |
| `Arhive/chrome60-test.html`, `Arhive/compat.html` | Tehniskas pārbaudes | Nepārnest |
| V1 `app.js` un `src/app/` palīdzības teksti; V2 `modules/ui/tour.js` | Rīka lietošanas ceļvedis, V2 ap 22 soļi | Tāfeles soļi RouteDemo palīdzībai; pogu izcelšana visu rīku [ceļvedim](USER-GUIDE.md) |
| `wip/local-uncommitted-2026-12-22`: `DEMO-BOARD.md`, `PRODUCT-BLUEPRINT.md`, `student-learn-detailed.html` | Koncepts: klases tāfele pret individuālu mācīšanos | RouteDemo un RouteLab ideju avots |

Īpašnieka datorā (Kompasa projekta mape, tikai lasot) četrās V1 kopijās ir tie paši materiālu faili. Citu mācību materiālu tur nav.

## 3. Vecās Mozello lapas: nepārņem

Īpašnieka lēmums (2026-12-26): deviņas Virtual Compass mācību materiālu un instrukciju lapas vietnē `cadet.mozello.lv`, uz kurām ved vecā V1 izvēlne (`oldtest/index.html`), ir nelietojami prototipi. Tās **nepārņem, neatjauno un vairs nemeklē**. Īpašniekam nekas nav jāeksportē. Lapu adreses ir šī faila Git vēsturē.

Pārņem tikai materiālus, kas faktiski ir repozitorijā (2. sadaļa). Trūkstošās tēmas — direkcijas leņķi, koordinātes, topogrāfiskās kartes un topogrāfiskos apzīmējumus — **izstrādā no jauna** RouteDemo un RouteLab posmā ([plāna 2B posms](ROUTE-ROADMAP.md#2b-routetools-routedemo-routelab)). Līdz tam bibliotēkā tās ir atzīmētas kā vēl neizstrādātas.

## 4. Pārnešanas kārtība

1. Vispirms pārnest darbību un saturu bez izmaiņām, tad pielāgot Route izskatam.
2. Aprēķinu un ģeneratoru nodalīt no lapas: ID, versija, ieejas dati, atbilde, skaidrojums. Tad RouteDemo un RouteLab lieto vienu kodu.
3. Kompasa un lineāla attēlus materiālos pakāpeniski aizstāt ar RouteTools; līdz tam strādā esošie.
4. Pārbaudīt latviešu un angļu tekstu, telefonu, skārienu un tastatūru ([STANDARDS.md](STANDARDS.md)). Pašlaik materiāli ir tikai latviski.
5. Katram materiālam saglabāt avota failu, commit un tiesību stāvokli.
6. Vecās lapas V1 un V2 paliek savā vietā.

## 5. Attēlu un karšu tiesības

Izcelsme nav dokumentēta nevienam no šiem attēliem. Pirms publicēšanas RouteDemo tā jānoskaidro (`L10`) vai attēls jāaizstāj.

| Attēls | Kur lieto | Kas zināms | Rīcība |
|---|---|---|---|
| `azimuts-panorama.jpg` | Azimuts | Izskatās zīmēta vai ģenerēta ainava; agrāk ielādēta no imgur | Īpašniekam apstiprināt izcelsmi |
| `karte-virtual-kompass-dark.jpg` | Mērogs | Aptumšots topogrāfiskās kartes izgriezums, avots nav norādīts | Noskaidrot tiesības vai aizstāt ar Studio karti, ko drīkst rādīt |
| `topografija.jpg` | Mēroga lapas fons | Kartes un kompasa foto | Īpašniekam apstiprināt izcelsmi |
| `topo103izd600px…`, `topo502izd600px…`, `topo503izd600px…` | Tagad nekur; der apzīmējumu tēmai | Pēc satura topogrāfisko karšu 1:10 000 un 1:50 000 apzīmējumu tabulas | Prasīt izdevējam vai pārzīmēt |
| `rotacija.jpg` | Norāde pagriezt ierīci | Izcelsme nav zināma | Aizstāt ar vienkāršu zīmi |
| Kompass, skala, adata, koordinātu noteicējs | Visur | V1 instrumentu attēli; lietoti jau publicētajā RouteWrite | Kopā ar RouteTools |
| `pannellum.js`, `pannellum.css` | Azimuts | Trešās puses bibliotēka, MIT; licences fails blakus | Pārnest kopā ar licenci |

Tiešsaistes karšu rādīšana publiski ir atsevišķs jautājums: LVM un LĢIA nosacījumi tam nav viennozīmīgi, Esri vajag licenci.

**Zīmes un vektori mācību materiāliem.** Kopīgais katalogs, Word dokuments un 522 SVG faili ir privātajā dzinēja repozitorijā, `engine/cartography/export/`. Apraksts, fiksētais commit un ID kartējums: [MAP-SYMBOLS.md](MAP-SYMBOLS.md). LĢIA zīmējumu izmantošanas nosacījumi nav noskaidroti, tāpēc publiskajā repozitorijā tos neliek.
