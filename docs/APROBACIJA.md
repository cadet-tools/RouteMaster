# Aprobācijas, lēmumi un atvērtie jautājumi

Stāvoklis: V5.18.0, publicēts 2026-12-26. Novērojumu tabulas pa punktiem līdz V5.17: [arhīvā](archive/APROBACIJA-V5.9-V5.17.md). Labojumu cēloņi: [darbu žurnālā](WORK-LOG.md).

«Praktiski» nozīmē, ka pārbaudījis īpašnieks ar īstām ierīcēm. «Ar imitāciju» nozīmē automātisku pārbaudi, kurā Google, serveris vai karte ir aizstāti.

## 1. Pabeigtās aprobācijas

| Aprobācija | Saturs | Rezultāts |
|---|---|---|
| V5.9–V5.13, punkti 1–89 un audits | Klātienes un attālinātais ceļš, paziņojumi, drošība | Izlabots; Apps Script V10 darbojas |
| 16 punkti, 2026-12-23 | Pirmais pilnais ceļš ar karti | Izlabots |
| 32 punkti, 2026-12-23 | Testa vide, izpildes un kartes veidi | Izlabots |
| 23 punkti, 2026-12-24 | Atkārtota pārbaude ar īstu Apps Script V11, datoru un iPhone | Izlabots |
| 27, 7 punkti | Aktivitātes grupa ↔ karte, druka, režģis | Izlabots V5.16.0 |
| 27A un 27B | Pilns attālinātais un klātienes ceļš praktiski | Ceļš darbojas; A9–A16 un B01 izlabots V5.16.1–V5.17.0. A1–A8 bija pārbaudes soļi, nevis defekti |
| 27C | Kopsavilkuma saņemšana RouteWrite | Kopumā sekmīga; maldinošais paziņojums «Neizdevās nosūtīt» izlabots V5.18.0 |
| 28 | Google sinhronizācija starp datoru un telefonu | **13 no 13 sekmīgi**, jaunu defektu nav |

**Notiek:** RouteMap Studio un [lietotāja ceļveža](USER-GUIDE.md) aprobācija. Pirmā kārta ar 5.19.483 aizpildīta 2026-12-27, lēmums «Vispirms jāizlabo»; deviņas piezīmes izlabotas versijā 5.19.489, maršruta grafiki un rokturis 5.19.490, īsā aprobācija aizpildīta, lēmums «Vispirms jāizlabo»; izlabots 5.19.492 , 5.19.496 un 5.19.503 (sava karte uz papīra, kartes apgriešana), jāpārbauda atkārtoti. Ceļveža bloks vēl nav aizpildīts. Piezīmes un stāvoklis: [STUDIO-STATUS.md](STUDIO-STATUS.md). Atkārtotā pārbaude ar 5.19.503 pabeigta 2026-12-28: seši soļi «Labi», divi «Jālabo» (grafika platums, izvēles logs) un vajadzība pēc noteicēja skalām 1:50 000 un 1:100 000. Visi trīs izlaboti versijā 5.19.505, gaida īpašnieka pārbaudi.

Aprobācija 28 praktiski apstiprināja divvirzienu sinhronizāciju vienā Google kontā: agrākās un jaunas aktivitātes, grupas abos virzienos, kartītes un to saturs, RouteMap karte ar versiju, datorā sākta nodarbība telefonā ar laiku un kartes veidu, darba saņemšana ar telefona kameru un pieejamība datorā, atkārtota koda atpazīšana («Jau saņemts»), rezultāta apstiprināšana, nodarbības beigšana un arhīvs. Sinhronizāciju nepārbūvē un šo aprobāciju neatkārto.

Praktiski apstiprināta arī druka mērogā 1:25 000: 1 km ir 4 cm, koordinātas un leņķi sakrīt.

## 2. Apstiprinātie lēmumi

| Tēma | Lēmums |
|---|---|
| Route koncepts (2026-12-26) | Route ir neatkarīga platforma. V2 vairs nav plānots kā atsevišķs produkts: tāfele pāriet uz RouteDemo, instrumenti uz RouteTools, materiāli uz kopīgu bibliotēku. Aizstāj 22.12.2026. lēmumu par patstāvīgu V2. V1 nemaina |
| RouteTools un RouteDemo ikonas (2026-12-28) | A variants abiem: kompass uz lineāla (#FFD84D) un tāfele ar maršrutu (#8FA8FF) |
| Misija un VK2 | Neatkarīgi projekti; funkcijas pārņem vienā virzienā, pašus nemaina |
| Savas kartes piesaiste (2026-12-26) | Pirms simulētā režģa. Mērķis līdz 10 m katrā neatkarīgajā pārbaudes punktā; papildus rāda kopējo RMSE un lielāko kļūdu. Robeža ir konfigurējama, pārsniegšana brīdina, bet saglabāt ļauj. Tikai mēroga kalibrēšana ir atsevišķa funkcija. Viss kopīgajā dzinējā |
| Mācību materiāli (2026-12-26) | Pārņem tikai V1 un V2 repozitorijā esošos. Vecās Mozello lapas ir nelietojami prototipi: nepārņem, neatjauno, nemeklē. Trūkstošo izstrādā RouteDemo un RouteLab posmā |
| Kartes veids | Fizisku vai interaktīvu karti vadītājs izvēlas katram uzdevumam. Tas nav atkarīgs no klātienes vai attālinātas izpildes, un neko neizvēlas klusi |
| Koordinātu noteicējs | Divas precīzas metodes ir standarts; brīva griešana tās neaizstāj |
| Kompass | Īpašnieks 2026-12-29 izvēlējās pārbūvi ar trim skalas veidiem un lietotāja iestatījumiem; malas skalu un paziņojuma par tām vairs nav |
| Atbildes labošana | Tādas pašas vērtības saglabāšana vai atcelšana nav labojums un nav pārkāpums |
| Neaizpildīts lauks | Atsevišķa pelēka grupa, nevis kļūda; punktu aprēķins nemainās |
| Kopsavilkums dalībniekam | Tikai ierīcē, no kuras iesniegts darbs, un tikai noteikto laiku. No detalizētā nav pogas atpakaļ uz īso |
| Dalībnieka piekļuve | Bez konta un paroles |
| Izdots uzdevums | Patur savu kartes un kartītes versiju |
| Sinhronizācija | Paplašina esošo; otru sistēmu neveido. Testa videi lieto to pašu Google klientu un atsevišķu Google kontu |
| Serveris | Apps Script izvieto tikai īpašnieks; klients strādā arī ar iepriekšējo versiju |
| Incidents pirms vārda ievades | Pareiza uzvedība |
| Testi | Mērķēti; pilnais komplekts pēc pieprasījuma |
| Izplatīšana | Pastāvīga testa vide tiešsaistē; ZIP un HTML komplektus neveido |

Izstrādes noklusējumi, ko īpašnieks nav atsevišķi apstiprinājis: atbildes no kartes noapaļo līdz 0,1° un 1 m; atbildes vienmēr ir LKS-92; 12 cipari nozīmē pilnu LKS-92 koordinātu.

## 3. Atvērtie defekti un ierobežojumi

Zināmu kritisku defektu nav.

| Kas | Ietekme |
|---|---|
| Punkts ļoti tuvu kilometru līnijai: neliela novirze to pārceļ blakus kvadrātā | Atbildi rāda kā kļūdu X vai Y daļā, nevis kā neprecizitāti. Punktus tas nemaina |
| ~~Kompass ir attēls: skalas iedaļas vietām nobīdītas līdz 0,47°~~ | Atrisināts ar dzinēju 0.39.0: skalu zīmē dzinējs |
| ~~Kompasa malas centimetri der tikai mērogam 1:25 000~~ | Malas skalas noņemtas dzinējā 0.39.0 |
| Kartes attēli un PDF nav kopijā un sinhronizācijā | Otrā ierīcē failu pievieno vēlreiz |
| Saņemts, bet vēl nesaglabāts darbs ir tikai tajā ierīcē, kas to nolasīja | Jāpabeidz tajā pašā ierīcē |
| Vienreizējs kods zūd, ja servera atbilde pazūd ceļā | Darbs paliek dalībnieka ierīcē; veido jaunu kodu |
| Iedrukātais LKS-92 režģis Topo kartēs nav izslēdzams | Paziņojums un cita pamatkarte |
| Rezultātu tabula 1366 px platumā ritinās sānis | Tikai ērtība |

Praktiski nav pārbaudīts: Google pieteikšanās un telefons jaunajā publiskajā adresē, papīrs mērogos 1:10 000 un 1:50 000, liela grupa ar īsto serveri.

## 4. Idejas nākotnei

Tie nav defekti. Neko no tā neuzsāk bez īpašnieka lēmuma. Moduļu secība un atvērtie lēmumi: [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md).

| Ideja | Stāvoklis |
|---|---|
| RouteDemo, RouteTools, RouteGo, RouteLab, RouteAction | Pēc Studio pabeigšanas, [plāns](ROUTE-ROADMAP.md) |
| Simulētais mācību režģis | Testa vidē (5.19), gaida aprobāciju; publiskajā 5.18.0 nav |
| Karšu kalibrēšana pret tiešsaistes karti | Testa vidē (5.19), gaida aprobāciju; publiskajā 5.18.0 nav |
| Lietotāja ceļvedis rīkā un kā dokuments | Īpašnieka uzdevums 2026-12-26, [plāns](USER-GUIDE.md) |
| Virtual Compass V2 publicēšana atsevišķi | Vairs nav plānota; tāfele pāriet uz [RouteDemo](ROUTEDEMO-ROUTETOOLS.md) |
| Pielaides mērīšana no nenoapaļotas atbildes | Jāmaina reizē RouteCheck un serverī |
| Atbildes MGRS sistēmā | Vajag lēmumu |
| PDF karte dalībniekam digitāli | Failā var būt citas lapas |
| RouteCards un RouteCheck kā RouteMaster skati | [Plāns](MODULE-MERGE.md), 6. solis nav sākts |
| Organizācijas, lomas, licences | [Plāns](ACCOUNTS-LICENSING.md) |
