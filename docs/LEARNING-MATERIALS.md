# V1 un V2 mācību materiālu inventārs

Atjaunots 2026-12-26. Mērķis: nekas no Virtual Compass mācību satura nepazūd, arī ja to vēl nevar pārnest. Avots, ja nav teikts citādi, ir privātais [virtual-compass-v2 `8762121`](https://github.com/cadet-tools/virtual-compass-v2/tree/8762121e11e7baca5d1154a1f688bebd6bbad29b).

Galamērķis ir viena Route mācību bibliotēka: RouteDemo no tās rāda teoriju un demonstrācijas, RouteLab lieto tos pašus ID un ģeneratorus. Materiālu dublikātus katram modulim neveido.

## 1. Tēmas

| Tēma | Ieteiktais ID | Saturs Git | Avots | Statuss |
|---|---|---|---|---|
| Mērogs un attālumi | `scale` | Ir, pilns | `v2/materials/merogs-un-attalumi.html` | Automātiski pārbaudīts V2 |
| Azimuts un direkcijas leņķis | `azimuth` | Ir azimuts; direkcijas leņķim atsevišķa satura nav | `v2/materials/azimuts.html` | Automātiski pārbaudīts V2 |
| Direkcijas leņķis | `grid-bearing` | Izvēlnē «drīzumā» | [Ārpus Git](#3-materiāli-ārpus-git) | Jāatgūst |
| Koordinātes | `coordinates` | Izvēlnē «drīzumā» | Ārpus Git | Jāatgūst |
| Topogrāfiskās kartes | `topo-maps` | Izvēlnē «drīzumā» | Ārpus Git | Jāatgūst |
| Topogrāfiskie apzīmējumi | `topo-symbols` | Izvēlnē «drīzumā»; ir trīs apzīmējumu attēli | `img/topo103…`, `topo502…`, `topo503…`; ārpus Git | Jāatgūst; tiesības |
| Citi | – | Nav | Ārpus Git | Jāatgūst |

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
| V1 `app.js` un `src/app/` palīdzības teksti; V2 `modules/ui/tour.js` | Rīka lietošanas ceļvedis, V2 ap 22 soļi | RouteDemo palīdzība |
| `wip/local-uncommitted-2026-12-22`: `DEMO-BOARD.md`, `PRODUCT-BLUEPRINT.md`, `student-learn-detailed.html` | Koncepts: klases tāfele pret individuālu mācīšanos | RouteDemo un RouteLab ideju avots |

Īpašnieka datorā (Kompasa projekta mape, tikai lasot) četrās V1 kopijās ir tie paši materiālu faili. Citu mācību materiālu tur nav; sk. arī 3. sadaļu.

## 3. Materiāli ārpus Git

Agrākā V1 izvēlne (publiskais `virtual-compass-private`, `oldtest/index.html`, 1349.–1362. rinda) ved uz lapām CADET.LV vietnē. Šo lapu saturs nav nevienā repozitorijā. 2026-12-26 vietne atbild, ka tā **nav publicēta**, tāpēc saturs nav pārbaudīts; zināmi tikai nosaukumi.

| Nr. | Lapa | Adrese | Galamērķis |
|---|---|---|---|
| 1 | Topogrāfiskās kartes | <https://cadet.mozello.lv/virtualais-kompass-macibu-materiali-un-instrukcija/macibu-materiali/topografiskas-kartes/> | `topo-maps` |
| 2 | Mērogs un attālumi | <https://cadet.mozello.lv/virtualais-kompass-macibu-materiali-un-instrukcija/macibu-materiali/merogs-un-attalumi/> | `scale`, salīdzināt ar esošo |
| 3 | Apzīmējumi kartēs | <https://cadet.mozello.lv/virtualais-kompass-macibu-materiali-un-instrukcija/macibu-materiali/apzimejumi-kartes/> | `topo-symbols` |
| 4 | Direkcijas leņķis un azimuts | <https://cadet.mozello.lv/virtualais-kompass-macibu-materiali-un-instrukcija/macibu-materiali/direkcijas-lenkis-un-azimuts/> | `grid-bearing`, `azimuth` |
| 5 | Koordinātes | <https://cadet.mozello.lv/virtualais-kompass-macibu-materiali-un-instrukcija/macibu-materiali/koordinates/> | `coordinates` |
| 6 | Citi materiāli | <https://cadet.mozello.lv/virtualais-kompass-macibu-materiali-un-instrukcija/macibu-materiali/citi/> | izvērtēt |
| 7 | Ceļvedis: dators | <https://cadet.mozello.lv/virtualais-kompass-macibu-materiali-un-instrukcija/lietotaja-celvedis/page/> | RouteDemo palīdzība |
| 8 | Ceļvedis: skārienierīces | <https://cadet.mozello.lv/virtualais-kompass-macibu-materiali-un-instrukcija/lietotaja-celvedis/page-1/> | RouteDemo palīdzība |
| 9 | Lietošanas noteikumi | <https://cadet.mozello.lv/virtualais-kompass-macibu-materiali-un-instrukcija/lietotaja-celvedis/page-2/> | izvērtēt |

**Meklēts īpašnieka datorā 2026-12-26** pēc failu nosaukumiem un teksta, arī četros ZIP arhīvos:

| Kopija Kompasa mapē | Deviņas lapas | Kas tur ir |
|---|---|---|
| `virtual-compass-cadet-0f690c9…` (mape un ZIP) | nav, tikai saites uz tām failā `index.html` | – |
| `GITHUB_ 19.06…` (mape un ZIP), `virtual-compass-pro`, `… - vecais stabilais`, `… -clean` (mape un divi ZIP) | nav | `azimuts*.html`, `direkcijas-lenkis-un-azimuts.html`, `merogs-un-attalumi.html`, `topo…` attēli; tas pats, kas Git |

Neviena no deviņām lapām datorā nav atrasta. `.git` un `node_modules` mapes nav pārmeklētas.

**Atlikušais darbs:** īpašnieks no sava vietnes konta saglabā šo lapu tekstu un attēlus (`L11`). Vietnes iestatījumus izstrādātājs neaiztiek. Līdz tam šīs četras tēmas nav uzskatāmas par pārnestām.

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
