# Maršrutu plānošana: kas ir citiem rīkiem un kā vēl nav RouteMap Studio

Pārskats sagatavots 2026-12-27 pēc īpašnieka lūguma. Tas ir **saraksts lēmumam, nevis plāns**: darbu secība ir tikai [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md). Nekas no 2. nodaļas nav sākts.

Citu rīku funkcijas ņemtas no to publiskajiem aprakstiem un meklēšanas izvilkumiem; paši rīki nav izmēģināti. Kur avots funkciju neapstiprināja, tas ir pateikts.

## 1. Kas Studio jau ir

| Funkcija | Kur |
|---|---|
| Punktu secība ar vilkšanu, vairāki maršruti vienā kartē (varianti A/B/C) | «Maršruts» |
| Ceļš pa ceļiem un takām kājām, ar velosipēdu, ar auto vai taisnē; pagriezieni | «Maršruts» → «Ceļš un augstums» |
| Augstuma grafiks ar kursoru kartē, zemākā un augstākā vieta, kāpums un kritums, arī pa posmiem | turpat |
| Laika plāns: ātrums, pauzes, ierašanās, termiņš, vēlākais starts, soļi | «Laika plāns» |
| Aizliegtā, riska un uzdevuma zona; brīdina, ja maršruta taisne to šķērso | «Zonas» |
| GPX imports un eksports, laika tabula Excel | «Maršruts» |
| Kartīte ar leņķiem un attālumiem, simulētais režģis, druka precīzā mērogā | pārējās sadaļas |

## 2. Kā vēl nav

**Īpašnieka lēmums (2026-12-27): «Gribu» visām 18 funkcijām īsajā aprobācijā.** Secība pēc labojumu aprobācijas: ceļš velkot; ar roku zīmēts ceļš; mērīšana kartē; apgriezt, sadalīt, savienot; saules laiki; tad pārējās. Ceļam ap aizliegto zonu un ceļa segumam vajag citu ceļu serveri. KP leģendām paraugs ir V1 un V2. Īpašnieks pievienoja vēl trīs:

- **Sagatavošana navigatoriem**: telefona lietotnēm, militārajiem GPS, Garmin un citiem pulksteņiem.
- **Sporta orientēšanās 3D atkārtojums**: dalībnieka virzība un laiki uz savas kalibrētās vai tiešsaistes kartes no GPS faila (Strava, Garmin un citi).
- **3D karte**, ja tai ir pieejami dati.

Vērtība ir ieteikums tieši šim rīkam: vadītājs gatavo mācību uzdevumu, nevis brīvdienu braucienu. Apjoms: **M** mazs, **V** vidējs, **L** liels.

### A. Ieteicams vispirms

| Nr. | Funkcija | Kam to dara | Ko dotu vadītājam | Apjoms |
|---|---|---|---|---|
| 1 | **Ceļa pielāgošana velkot**: pievilkt līniju citai takai, nepieliekot kontrolpunktu | Ride with GPS, Garmin, BRouter (starppunkti) | Rīka atrastais ceļš bieži nav tas, pa kuru grupa ies | V |
| 2 | **Ar roku zīmēts ceļš** vietās, kur kartē takas nav | OS Maps, CalTopo | Mežs, poligons, sava karte bez interneta | V |
| 3 | **Ceļa varianti ar salīdzinājumu**: 2–3 ceļi, garums, laiks un kāpums blakus | BRouter (alternatīvas), ATAK papildinājums | Maršruta izvēles mācīšana, drošākā varianta atlase | V |
| 4 | **Ceļš apiet aizliegto zonu**; šobrīd zona tikai brīdina, un pārbauda taisni, nevis atrasto ceļu | BRouter (aizliegtās zonas) | Drošība bez pārbaudes ar aci | V; vajag citu ceļu serveri |
| 5 | **Drošības lapa**: atkāpšanās ceļi, tikšanās vieta, tuvākais ceļš glābējiem, vadītāja kontakts, laiks pa posmiem | Kalnu maršruta kartīšu veidlapas (Girlguiding, RGS) | Viena izdrukājama lapa vadītājam katrai nodarbībai | V |
| 6 | **Saules laiki un laikapstākļi** nodarbības dienā | Komoot (laiks, vējš, saullēkts un saulriets) | Brīdina, ja finišs ir pēc saulrieta. Saules laikiem serveri nevajag | M saulei, V laikapstākļiem |
| 7 | **Attāluma gredzeni, leņķa līnijas un sektori** kartē | CalTopo, ATAK | Meklēšanas, azimuta un «kur tu vari būt» uzdevumi | V |
| 8 | **Mērīšana kartē** vadītājam: garums, leņķis un laukums bez punktu likšanas | CalTopo, ATAK | Ātra pārbaude, plānojot | M |
| 9 | **Maršruta pārbaude**: pārāk īss posms, punkti par tuvu, šķērsots liels ceļš, par garu grupai | Daļēji Purple Pen pārbaudes saraksti | Kļūdu pamana pirms drukas | M |
| 10 | **Apgriezt, sadalīt un savienot maršrutu** ar vienu pogu | Ride with GPS (sadalīt, apvienot) | Otra grupa iet pretējā virzienā | M |

### B. Orientēšanās sacensībām un spēlēm

| Nr. | Funkcija | Kam to dara | Ko dotu vadītājam | Apjoms |
|---|---|---|---|---|
| 11 | **KP leģendas** ar starptautiskajiem simboliem | Purple Pen (IOF 2004 un 2018) | Orientēšanās karte kā sacensībās; leģenda jau ir pārņemamā sarakstā | L |
| 12 | **Varianti katram dalībniekam** (dakšas, cilpas) un sadale komandām | Purple Pen | Dalībnieki neseko cits citam | L |
| 13 | **Brīvā secība ar punktiem** un laika limitu | UsynligO, MapRun | Rogainings; plānots kopā ar RouteGo | L |
| 14 | **Kartes maiņa** distances vidū | Purple Pen | Garākas distances uz A4 | V |
| 15 | **IOF XML, KML un GeoJSON** faili | Purple Pen (IOF XML), ATAK (KML), bikerouter.de (KML, GeoJSON) | Apmaiņa ar sacensību un kartogrāfijas programmām | V |

### C. Apvidus izpratne

| Nr. | Funkcija | Kam to dara | Ko dotu vadītājam | Apjoms |
|---|---|---|---|---|
| 16 | **Nogāžu stāvums** kartē ar krāsām (grafikā ir kopš 5.19.490) | CalTopo, Gaia GPS | Redz, kur grupai būs grūti | L |
| 17 | **Redzamība no punkta** (ko no turienes redz) | CalTopo, ATAK | Novērošanas uzdevumi, sakari | L; vajag augstumu režģi |
| 18 | **Ceļa segums un veids**: asfalts, grants, taka | Komoot | Apavi, velosipēds, laika precizitāte | V |
| 19 | **3D skats un pārlidojums** | OS Maps | Reljefa mācīšana; labāk RouteDemo | L |

### D. Dabā un kopā ar citiem

| Nr. | Funkcija | Kam to dara | Ko dotu vadītājam | Apjoms |
|---|---|---|---|---|
| 20 | **Karte telefonā bez interneta** un vieta kartē | Komoot, Gaia GPS, Garmin Explore | Plānots kā RouteGo | L |
| 21 | **GPS pēdas atskaņošana un salīdzināšana** pēc distances | Livelox, RouteGadget | Pārruna: kurš ceļš bija labāks; dabiski seko RouteGo | L |
| 22 | **Grupas vieta tiešraidē** | Komoot, UsynligO | Drošība; vajag serveri un piekrišanu | L |
| 23 | **Vairāki vadītāji plāno vienlaikus** | Ride with GPS | Lielākas nodarbības | L |
| 24 | **Loka maršruts pēc garuma**: «dod man 5 km apli» | bikerouter.de, Ride with GPS, Komoot | Ātrs sākums jaunā vietā | V; vajag citu ceļu serveri |
| 25 | **Vairāku dienu pārgājiens** pa dienām | Komoot | Tikai nometnēm | V |

## 3. Ieteikums

1. **Pirmā kārta: 1, 2, 8, 10 un saules laiki no 6.** Tie uzlabo tieši to, ko vadītājs dara katru reizi, un jaunu serveri nevajag.
2. **Otrā kārta: 3, 5, 7 un 9.** Tie šo rīku atšķir no brīvdienu plānotājiem: mācīšana un drošība.
3. **Kopā ar RouteGo: 13, 20, 21.** Bez darba dabā tiem nav jēgas.
4. **Pirms 4., 18. un 24. jāizvēlas ceļu serveris.** Pašreizējais bezmaksas OSRM serveris neļauj norādīt aizliegtās zonas; BRouter to prot, bet publisko serveri intensīvi lietot nav godīgi, tāpēc būtu vajadzīgs savs.
5. **Neieteicu tagad: 19, 22, 23, 25** un citu lietotāju iecienīto ceļu karti: daudz darba vai personas datu, maz ieguvuma mācību uzdevumam.

## 4. Avoti

- Ride with GPS: [Premium funkcijas](https://ridewithgps.com/premium), [plānošanas palīdzība](https://ridewithgps.com/help/category/route-planning), [2025. gada jaunumi](https://bikepacking.com/news/2025-ride-with-gps-feature-roundup/)
- Komoot: [laikapstākļi maršrutā](https://support.komoot.com/hc/articles/10194270667034), [Premium](https://www.komoot.com/premium), [plānotājs](https://www.komoot.com/help/routeplanner)
- BRouter: [starppunkti un aizliegtās zonas](https://brouter.de/brouter/vianogo.html), [alternatīvas](https://brouter.de/brouter/alternatives.html); [bikerouter.de loka maršruts](https://docs.bikerouter.de/en/roundtrip-planner/)
- CalTopo: [gredzeni, leņķi, sektori](https://training.caltopo.com/all_users/objects/other-objects), [redzamība](https://wildsnow.com/32675/four-hidden-features-to-make-the-most-of-caltopo/), [nogāžu stāvums CalTopo un Gaia GPS](https://sectionhiker.com/slope-angle-shading-in-gaiagps-and-caltopo/)
- OS Maps: [plānošana pa takām un 3D](https://www.ordnancesurvey.co.uk/shop/os-maps-app.html)
- ATAK: [lietotāja rokasgrāmata](https://toyon.github.io/LearnATAK/atak_resource/v4.5/ATAK_User_Guide.pdf), [ceļu papildinājums](https://www.civtak.org/2016/02/22/primordial-ground-guidance-integrates-w-atak/)
- Purple Pen: [apraksts](https://pkgs-win.pages.dev/packages/p/GoldePurplePen), [rokasgrāmata](https://www.sa.orienteering.asn.au/images/gfolder/about/guidelines_policy/EventManagement/14_Using_Purple_Pen_For_Course_Planning.pdf)
- [Livelox](https://www.livelox.com/Documentation/Viewer), [RouteGadget](https://mourne2day.com/mmm2/index-page_id=1061.html), [UsynligO](https://cascadeoc.org/short-guide-usynligo/), [Garmin plānotājs](https://www8.garmin.com/manuals/webhelp/GUID-FF19F323-D4BF-4950-9205-F12649BD0BBE/EN-US/GUID-BA76112B-92B1-4BF4-8328-E3D6332644A4.html), [Garmin Explore](https://apps.apple.com/gb/app/garmin-explore/id1276675721)
- Maršruta kartītes: [Girlguiding](https://backoffice.girlguiding.org.uk/globalassets/docs-and-resources/learning-and-development/walking-scheme-route-card-pdf.pdf), [RGS](https://www.rgs.org/media/l00daygn/adventurelandscapeslesson7adventureroutecard.pdf)

Avotos neapstiprinājās: OS Maps drošības lapa un MapRun pilnais funkciju saraksts.
