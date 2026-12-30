# Kopīgā aprobācija: visi moduļi vienā vidē

Adrese: <https://routemaster-integration-tests.cadet-latvia.workers.dev>, piekļuves frāze tā pati. Sākumlapas apakšā jābūt dzinējam **0.42.0**. Izmanto izdomātus vārdus. Piezīmes ar soļa numuru raksti [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100); ķeksīšus tur liek tikai īpašnieks.

Šeit pārbauda, vai moduļi strādā **kopā**. Katra moduļa sīkākā pārbaude paliek savā instrukcijā ([Studio](APROBACIJA.md), [RouteTools, RouteDemo, RouteLab](APROBACIJA-MACIBAS.md)).

1. **Karte → kartīte → rezultāts.** Studio izveido karti ar maršrutu, nodod RouteCards, izsniedz grupai, izpildi telefonā, saņem RouteMaster.
2. **Tā pati karte → distance.** No tās pašas kartes «Izmantot RouteGo», izsniedz, veic telefonā ar kodiem vai «RoutePlay paraugi» ar simulētu GPS, saņem RouteMaster.
3. **RouteLab.** Uzdod īsu darbu, izpildi telefonā, saņem RouteMaster.
4. **Rezultāti.** Visi trīs ir RouteMaster lapā «Rezultāti», un skaitlis izvēlnē sakrīt.
5. **Kopija.** «Dati un kopija»: saglabā kopiju, atver to citā pārlūkā. Jābūt visam, izņemot karšu attēliem (tos kopija nesatur).
6. **Instrumenti.** RouteTools, RouteDemo, RouteWrite kartē un V2 atver kompasu un noteicēju: tiem jāizskatās un jāgriežas vienādi.

## Datora pārbaude ir pabeigta: B01 līdz B10

Šo pārbaudīja AI datorā; tas neaizstāj īpašnieka apstiprinājumu. Pēdējā sleja ir viss, kas vēl jādara dzīvē. Scenāriji ar soļiem: [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100).

| Bloks | Datorā | Īpašniekam |
|---|---|---|
| B01 Sākums, ceļvedis | STRĀDĀ | Pirmais iespaids telefonā |
| B02 RouteMaster | STRĀDĀ; izlabots AI-INT-01, AI-INT-04 | Vai darba gaita ir skaidra |
| B03 Karte, PDF | STRĀDĀ; PDF failā izmērīts 1:25 000 = 40,0 mm uz km, 1:50 000 = 20,0 mm | Izdrukāt 100 % un izmērīt ar lineālu |
| B04 Kartīte līdz rezultātam | STRĀDĀ: klātienē, attālināti, termiņi, nepareizs un atkārtots iesniegums, atbildes dalībniekam neatklāj | Telefons, kamera un QR |
| B05 Instrumenti | STRĀDĀ: visi četri vienādi RouteTools, RouteWrite, RoutePlay, RouteDemo un V2 | Viens un divi pirksti telefonā; uz papīra kartes |
| B06 RouteLab | STRĀDĀ; izlabota angļu skaitļu nolasīšana | Īss darbs telefonā |
| B07 RouteGo, RoutePlay | STRĀDĀ ar simulētu GPS; izlabots AI-INT-02, AI-INT-05 | Dabā: GPS, zīmes, kompass, slikts signāls |
| B08 Bez interneta, bojāti kodi | STRĀDĀ | Android un iPhone, pārlāde bez interneta |
| B09 RouteDemo | STRĀDĀ no 360 px līdz 4K | Projektors vai skārientāfele |
| B10 Rezultāti, kopija, vecie dati | STRĀDĀ: trīs rezultātu veidi, tukša ierīce, divu ierīču apvienošana bez dublikātiem, kartīte un saite no 5.18.0 | – |
| B10.3 Google Drive | **BLOĶĒTS** | Atļaut šo adresi Google klientā un izveidot izolētu testa kontu |

Citi šķēršļi: oficiālo apzīmējumu paku (LĢIA, IOF) nepublicē, kamēr nav skaidri lietošanas noteikumi; darba pārņemšana ar **citu AI kontu** vēl nav izmēģināta.
