# Kopīgā aprobācija: visi moduļi vienā vidē

Adrese: <https://routemaster-integration-tests.cadet-latvia.workers.dev>, piekļuves frāze tā pati. Sākumlapas apakšā jābūt dzinējam **0.43.0**. Izmanto izdomātus vārdus. Piezīmes ar soļa numuru raksti [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100); ķeksīšus tur liek tikai īpašnieks.

## Noslēdzošā aprobācija: viena secība visai saimei

Ej no augšas uz leju; katrs solis balstās uz iepriekšējo. Ja kas neizdodas, pieraksti soli un ziņu ekrānā un turpini.

| Solis | Kur | Kas | Laiks |
|---|---|---|---|
| 1 | Dators, CADET konts | Google autentifikācija un administratora panelis: [LICENCE-APPROBATION](LICENCE-APPROBATION.md) A un B daļa | 10 min |
| 2 | Dators, privātais konts jaunā pārlūka profilā | Beta, licence, kods, beigas, konta maiņa, demonstrācija un izmēģinājums: turpat C un D daļa | 25 min |
| 3 | Dators un telefons, viens un tas pats konts | Google Drive: [GOOGLE-SYNC](GOOGLE-SYNC.md) 2. sadaļa | 20 min |
| 4 | Dators (vadītājs) un telefons (dalībnieks) | Moduļi kopā: 1.–6. punkts zemāk | 40 min |
| 5 | Telefons | Kartes ziemeļi, instrumenti, simulācija: nākamās divas sadaļas. Bezsaiste: atver darbu, ieslēdz lidmašīnas režīmu, pārlādē un pabeidz | 20 min |
| 6 | Papīrs, projektors, daba | Izdruka 100 % ar lineālu (B03); RouteDemo uz liela ekrāna (B09); īsa RouteGo distance ar GPS un zīmēm (B07) | pēc iespējas |
| 7 | Dators, CADET konts | Tikai pēc 1. soļa: Cloudflare Access ar divpakāpju pārbaudi: [LICENCE-APPROBATION](LICENCE-APPROBATION.md) F daļa | 15 min |

**Attālināta darba saņemšana (4. solī):** pēc paziņojuma «Jauns darbs» uzreiz aizver pārlūku un atver no jauna. Darbam jābūt vienreiz.

Šeit pārbauda, vai moduļi strādā **kopā**. Katra moduļa sīkākā pārbaude paliek savā instrukcijā ([Studio](APROBACIJA.md), [RouteTools, RouteDemo, RouteLab](APROBACIJA-MACIBAS.md)).

1. **Karte → kartīte → rezultāts.** Studio izveido karti ar maršrutu, nodod RouteCards, izsniedz grupai, izpildi telefonā, saņem RouteMaster.
2. **Tā pati karte → distance.** No tās pašas kartes «Izmantot RouteGo», izsniedz, veic telefonā ar kodiem vai «RoutePlay paraugi» ar simulētu GPS, saņem RouteMaster.
3. **RouteLab.** Uzdod īsu darbu, izpildi telefonā, saņem RouteMaster.
4. **Rezultāti.** Visi trīs ir RouteMaster lapā «Rezultāti», un skaitlis izvēlnē sakrīt.
5. **Kopija.** «Dati un kopija»: saglabā kopiju, atver to citā pārlūkā. Jābūt visam, izņemot karšu attēliem (tos kopija nesatur).
6. **Instrumenti.** RouteTools, RouteDemo, RouteWrite kartē un V2 atver kompasu un noteicēju: tiem jāizskatās un jāgriežas vienādi.

## Kartes ziemeļi un instrumenti (dzinējs 0.43.0)

Īsi, kādas 10 minūtes, telefonā un datorā:

1. Jebkurā moduļa kartē kreisajā malā ir poga «Režģa Z». Nospied to un izvēlies «Ģeogrāfiskie ziemeļi»: režģis kļūst slīps (pie Rēzeknes labi redzams, pie Rīgas gandrīz nemaz), vieta un mērogs paliek. Atver citu moduli: izvēle ir tā pati.
2. V2 un RouteWrite atver koordinātu noteicēju abos režīmos: tas uzreiz ir paralēls režģim. Nospied +90° un −90°: tas paliek pret režģi, un izvēlētā metode nepazūd. Pēc tam pagriez brīvi ar pirkstiem.
3. V2 kompasam vairs nav pogas «Metode»; noteicējam ir abas.
4. RouteCards kartītei ar interaktīvo karti sadaļā «Karte dalībniekam» izvēlies «Kartes augšpusē». Dalībnieks RouteWrite to redz, bet nemaina. RouteGo tas pats ir distances noteikumos, RouteLab – darba iestatījumos.
5. Izdrukā karti 100 % un noliec blakus ekrānam ar režģa ziemeļiem: režģis un kartes virziens sakrīt.

## Karte simulācijā un noteicēja nosaukums

1. RouteCards kartītei ar interaktīvo karti atver «Izglītojamā skats» → «Pilda kartīti». Datora skatā karte ir blakus kartītei, telefona skatā to atver poga «Karte». Atver kompasu un noteicēju.
2. Nospied «Simulācija fiziskā ierīcē» un atver saiti telefonā: pēc pamācības un «Sākt darbu» karte ir arī tur.
3. V2 rīku joslā, izvēlnē un padomos ir «Koordinātu noteicējs»; vārda «Protraktors» vairs nav.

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
| B10.3 Google Drive | **NAV PĀRBAUDĪTS** ar īstu kontu | Ar imitētu Google viss STRĀDĀ, adrese Google klientā pievienota. Solis 3 |

Citi šķēršļi: oficiālo apzīmējumu paku (LĢIA, IOF) nepublicē, kamēr nav skaidri lietošanas noteikumi; darba pārņemšana ar **citu AI kontu** vēl nav izmēģināta.
