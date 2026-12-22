# RouteMap datu modelis un funkcionālā arhitektūra

Datums: 2026-12-22. Statuss: **priekšlikums saskaņošanai**. RouteMap kods nav sākts, un šis dokuments neko nemaina esošajos rīkos. Pamats ir Masterplan 1.0 4., 5.1. un 10. sadaļa, kā arī īpašnieka 22.12.2026. precizējums, ka Virtual Compass paliek patstāvīgs produkts.

Ar **[P]** atzīmētas pagaidu daļas. Tās precizē, kad ir saskaņota kopīgā kartes dzinēja vai drukas dzinēja arhitektūra.

Piemēri: [docs/routemap/examples](routemap/examples). Saderības tests: `node tests/routemap-contract.cjs`.

## 1. Galvenie lēmumi

1. **Kartes projekts, publicētā karte un atbilžu atslēga ir trīs atsevišķi objekti.** Atbilžu atslēga paliek tur, kur tā ir šodien: RouteCards ierakstā un vērtēšanas kopijā.
2. **RouteMap neveido savu vērtēšanu.** Tas sagatavo maršruta posmus, un RouteCards no tiem izveido parastu kartīti. Kartītes, QR, iesnieguma un rezultāta formāts nemainās.
3. **Kartes projekts nav atkarīgs no RouteMaster.** Tajā nav aktivitātes, grupas, konta vai servera lauku, tāpēc to pašu projektu var atvērt arī patstāvīgais Virtual Compass. Piesaiste aktivitātei rodas tikai kartītē.
4. **Atrašanās vietu glabā avota telpā, nevis ekrāna pikseļos.** Tiešsaistes kartei tās ir ģeogrāfiskas koordinātas, nekalibrētam attēlam vai PDF tie ir attēla pikseļi.
5. **Aprēķinātās vērtības projektā neglabā.** Leņķus un attālumus rēķina kopīgais dzinējs. Nodošanas brīdī tos fiksē kopā ar aprēķina noteikumiem.

## 2. Kā tas iekļaujas esošajā sistēmā

```mermaid
flowchart LR
    P[Kartes projekts<br/>rediģējams] -->|posmi un aprēķina noteikumi| R[RouteCards<br/>pārbauda un apstiprina]
    P -->|momentuzņēmums| V[Publicētā karte<br/>vadītāja daļa]
    V -->|atlasīti lauki| D[Publicētā karte<br/>dalībnieka daļa]
    P -->|drukas profils| Z[Drukas dzinējs, PDF]
    R -->|publiskais uzdevums| W[RouteWrite]
    D --> W
    R -->|atbilžu atslēga| K[RouteCheck un serveris]
    W -->|iesniegums| K
```

| Koncepts | Kur dzīvo | Stāvoklis |
|---|---|---|
| MapProject, ControlPoint, Route, PrintProfile | RouteMap bibliotēka | jauns |
| PublishedMap (vadītāja un dalībnieka daļa) | RouteMap; dalībnieka daļa arī pie dalībnieka | jauns |
| TaskConfiguration | esošais RouteCards ieraksts (`refs`, `given`, `graded`, `cfg`) | nemainās, pievieno vienu izvēles lauku `mapLink` |
| SubmitResult | esošais šifrētais iesniegums un `results:` ieraksts | nemainās |

## 3. Kartes projekts

`schema: "map.project"`, `v: 1`. Pilns piemērs: [project.json](routemap/examples/project.json).

| Lauks | Nozīme |
|---|---|
| `id` | Pastāvīgs identifikators. Dublējot projekts saņem jaunu, avotu norāda `copiedFrom` |
| `name`, `status` | `active` vai `archived`. Arhivēšana neko nedzēš |
| `revision` | Pieaug ar katru saglabātu satura izmaiņu |
| `source` | Kartes avots, sk. 3.1. |
| `grid` | `none`, `lks92`, vēlāk `mgrs`; solis metros **[P]** |
| `layers[]` | Ekrānā redzamie slāņi, secība un caurspīdība **[P]** |
| `points[]`, `groups[]` | Kontrolpunkti un to grupas |
| `routes[]` | Viens vai vairāki maršruti |
| `view` | Pēdējais skats. Neietekmē ne druku, ne aprēķinus **[P]** |
| `participantView` | Ko drīkst redzēt dalībnieks: punkti, nosaukumi, maršruta līnija, režģis, instrumenti |
| `printProfiles[]` | Atkārtoti lietojami drukas profili, sk. 6. sadaļu |

### 3.1. Avots un ticamības statuss

| `georef` | Ko var darīt | Ko nedrīkst piedāvāt |
|---|---|---|
| `none`, nekalibrēta | Likt punktus, drukāt kā attēlu | Režģi, koordinātas, attālumus, leņķus, mērogu, nodošanu RouteCards |
| `calibrated` | Visu, norādot kalibrācijas atlikumu metros | Slēpt atlikumu |
| `georeferenced` | Visu | |

Lokālam failam glabā `assetId`, kontrolsummu, izmēru pikseļos un PDF lapu. Faila nosaukums vien neidentificē karti, jo diviem dažādiem failiem tas var sakrist. Kalibrācija satur koordinātu sistēmu, punktu pārus un atlikumu **[P]**.

`rights` katram avotam glabā atbildi, vai to drīkst rādīt, drukāt un eksportēt, un autortiesību tekstu. Noklusējums ir `unknown`, un tad druka prasa brīdinājumu. Konkrētie avoti vēl jāpārbauda.

### 3.2. Kontrolpunkts

| Lauks | Piezīme |
|---|---|
| `id` | Pastāvīgs, nemainās pārdēvējot vai mainot secību |
| `name` | Līdz 10 zīmēm, bez komata un semikola: šādi nosaukumi der esošajai kartītei |
| `role`, `symbol` | Starts, finišs, kontrolpunkts; simbols |
| `pos` | `{space:"wgs84", lat, lng}` vai `{space:"image", x, y}` **[P]** |
| `legend` | Līdz 120 zīmēm |
| `code` | Marķējums dabā, līdz 20 zīmēm. **Tā ir atbilde** |
| `notes` | Vadītāja piezīmes, līdz 200 zīmēm |

### 3.3. Maršruts

`{id, name, pointIds[]}`. Punktu var iekļaut vairākos maršrutos un vienā maršrutā atkārtot, piemēram, ja starts un finišs sakrīt. Posmu skaits ir 1 līdz 60, jo tik pieņem esošais vērtēšanas serveris.

## 4. Nodošana RouteCards

Izmanto [arhitektūrā](ARCHITECTURE.md) jau paredzēto aploksni `route-exchange`, veids `map.route`. `activityId` un `groupId` šim veidam nav obligāti, jo kartīti var veidot arī bez aktivitātes. Piemērs: [handoff.json](routemap/examples/handoff.json).

1. RouteMap parāda aprēķinātos posmus, noapaļošanu un laukus.
2. Vadītājs apstiprina, un RouteCards atver tos kā **jaunas kartītes melnrakstu**. Esoša vai publicēta kartīte netiek pārrakstīta.
3. RouteCards vadītājs nosaka pielaides, punktus, laiku un grupu, un publicē kā līdz šim.

| Kartītes lauks | No kurienes |
|---|---|
| `from`, `to` | Punkta plaknes koordinātas, nogrieztas līdz izvēlētajam ciparu skaitam |
| `angle` | Direkcijas leņķis no izvēlētā režģa ziemeļiem, 0–360° |
| `distance` | Attālums kartes plaknē, metros |
| `legend`, `mark`, `notes` | Posma beigu punkta `legend`, `code`, `notes` |
| `given` | Lauki ar izvēli «Dots» |
| tukša vērtība | Lauki ar izvēli «Neiekļaut»; tos esošais kods nevērtē |
| `cfg.coordDigits`, `cfg.scale` | Ciparu skaits un drukātās kartes mērogs. No mēroga RouteCards jau rēķina attāluma pielaidi |
| `cfg.ptMode`, `cfg.ptCustom` | Punktu nosaukumi |

### Trīs riski, kas jāievēro

- **Režģa izvēle maina pareizo leņķi.** Latvijā LKS-92 un UTM (MGRS) režģa ziemeļi atšķiras par aptuveni 2,5°, bet kartītes noklusējuma pielaide ir 2°. Ja vadītājs rēķina vienā režģī un dalībnieks mēra otrā, visi leņķi ir kļūdaini. Tāpēc režģis ir obligāta nodošanas daļa, un izdrukātajai kartei jābūt ar to pašu režģi.
- **Saite uz karti (`mapLink`) ir pie kartītes ieraksta, nevis pie posmiem.** Posmi ietilpst vērtēšanas redakcijas salīdzinājumā un tiek sūtīti serverim. Papildu lauks tajos izraisītu lieku redakcijas maiņu un aiznestu kartes datus uz serveri.
- **Grupas nodarbība kopē tikai zināmos kartītes laukus.** `mapLink` jāpārnes ar papildinājumu `apps/tools`, nevis mainot fiksēto `baseline`.

Kartīte ir kopija. Ja karti vēlāk maina, RouteCards var parādīt «karte ir mainīta», bet pats neko nepārrēķina.

## 5. Publicētā karte

Publicējot rodas nemaināma versija ar kārtas numuru. Labojums ir jauna versija, un izdotais uzdevums paliek pie savējās.

| Dati | Vadītāja daļa `map.published` | Dalībnieka daļa `map.participant` |
|---|---|---|
| Kartes attēls un režģis | avota norāde un iestatījumi | gatavs attēls ar iezīmētu režģi |
| Punktu vieta | koordinātas | tikai vieta attēlā, 0–1 |
| Punktu nosaukumi, maršruta līnija | ir | tikai tad, ja atļauts |
| Leģenda | ir | nav; dotie lauki nāk ar uzdevumu |
| Marķējums dabā, piezīmes | ir | **nekad** |
| Leņķi, attālumi | aprēķināmi | **nekad** |
| Projekta nosaukums un identifikators | ir | nav |
| Pareizās atbildes un pielaides | nav šeit, ir RouteCards | **nekad** |

Dalībnieka daļu veido no **atļauto lauku saraksta**, nevis izmetot aizliegtos. Tad jauns projekta lauks nevar nejauši nonākt pie dalībnieka. Vadītāja daļa glabā dalībnieka daļas kontrolsummu.

**Robeža, ko nevar novērst:** ja digitālajā kartē punkts ir redzams, dalībnieks to var precīzi nomērīt arī ar palīgprogrammu. Modelis noslēpj gatavās koordinātas un marķējumus, bet nepadara digitālu karti par drošu pārbaudījumu. Drošākais variants pārbaudes darbam ir izdrukāta karte.

### Kā karte nonāk pie dalībnieka

Uzdevuma QR un esošajam serverim karte ir par lielu: servera ieraksta robeža ir 60 000 zīmju.

| Variants | Derīgums |
|---|---|
| A. Izdrukāta karte vai PDF | Darbojas ar esošo RouteWrite bez izmaiņām. **Ieteikums pirmajai versijai** |
| B. Atsevišķa failu glabātuve, uzdevumā saite un kontrolsumma | Vajadzīga RouteWrite ar karti, 4. posms. Jāizvēlas glabātuve |
| C. Esošais serveris | Neder attēliem |

## 6. Drukas profils

Profils ir neatkarīgs no redaktorā ieslēgtajiem slāņiem. Vienam projektam parasti ir vismaz divi: vadītāja un dalībnieka. Lauki atbilst Masterplan 5.1. tabulai. Izmēri ir milimetros. **[P]**, līdz ir saskaņots drukas dzinējs.

| Grupa | Lauki |
|---|---|
| Lapa | `page.size` A4 vai A3, `orientation`, `marginsMm` |
| Pārklājums un mērogs | `extent.area`, `mode` = `fixed` (tieši 1:N) vai `fit` (ietilpināt), `scale`, `rotationDeg` |
| Slāņi, režģis | `layers`, `grid.type`, `stepM`, `color`, `widthMm`, `labels` |
| Punkti, maršruti | `points.show` = `all`, `selected` vai `none`, `ids`, `names`, `symbolMm`; `routes.ids`, `widthMm` |
| Noformējums | `frame`, `legend`, `text` |
| Pārbaude un izvade | `control.segmentMm` = 100, `output.format`, `minDpi` |

Noteikumi:
- Ja teritorija izvēlētajā mērogā neietilpst, PDF neveido. Vadītājs izvēlas citu lapu, mērogu vai teritoriju. Mērogu klusām nemaina.
- Režīmā `fit` rāda aprēķināto mērogu un norāda, ka tas nav apaļš.
- Nekalibrētai kartei `scale`, režģis un koordinātu rāmis nav pieejams.
- `audience: "participant"` brīdina, ja profilā ir maršruta līnija.

## 7. Glabāšana

| Kas | Kur | Kas jāpapildina |
|---|---|---|
| Projekti un publicēto karšu vadītāja daļa | RouteMaster vidē `route-suite:v1:map:<id>` un `route-suite:v1:map-pub:<id>` | Atļauto atslēgu saraksts un pārbaude `apps/master/backup.js`. No tā automātiski izriet arī rezerves kopija un Drive |
| Kartes attēli un PDF | IndexedDB, jo `localStorage` tiem ir par mazu | Pilnā datu dzēšana un rezerves kopija šobrīd IndexedDB neaptver |
| Pārnešana uz citu programmu vai ierīci | Kartes projekta fails (JSON un attēli) **[P]** | Kopīgs formāts ar Virtual Compass |

Pirmajā versijā lokālais kartes fails paliek ierīcē, kurā to pievienoja. Citā ierīcē projekts atveras ar paziņojumu, ka fails jāpievieno vēlreiz, un kontrolsumma pārbauda, vai tas ir tas pats.

Versijas: programma atver savu un vecāku `v`. Jaunāku `v` atver tikai lasīšanai, lai nepazaudētu nezināmus laukus.

## 8. Saskarne

Prototipā ir pieci skati: Bibliotēka, Redaktors, Drukas studija, Nodot RouteCards, Publicētā karte. Karte tajā ir zīmējums ar izdomātiem datiem. Prototips nav šajā repozitorijā, jo no `main` tiek publicēta dzīvā vietne.

RouteMaster vidē RouteMap paliek ar statusu «Izstrādē», līdz tas ir pārbaudīts.

## 9. Kas ir pārbaudīts

`tests/routemap-contract.cjs` ar **esošo** kartīšu kodu apstiprina, ka:
- no maršruta sagatavotu kartīti pieņem pareizo atbilžu pārbaude, un pareizas atbildes dod 100 %;
- 2,5° režģa nobīde pārsniedz noklusējuma leņķa pielaidi;
- dalībnieka uzdevumā nav vērtējamo koordinātu, leņķu, attālumu, marķējumu un saites uz karti;
- dalībnieka kartes piemērā ir tikai atļautie lauki;
- kartes projektā nav RouteMaster aktivitātes, grupas, konta vai servera lauku.

Nav pārbaudīts: pārlūka plūsma, īsta karte, kopīgā dzinēja aprēķini, PDF, kartes failu glabāšana. Pilnā regresija nav palaista, jo esošais kods nav mainīts.

## 10. Lēmumi, kas jāpieņem īpašniekam

| Jautājums | Ieteikums |
|---|---|
| Noapaļošana | Koordinātas nogriezt, leņķi līdz 1°, attālumu līdz 10 m |
| Kā dalībnieks pirmajā versijā saņem karti | Izdrukāta (A) |
| Režģis pirmajā versijā | Tikai LKS-92; MGRS, kad ir pilns marķējums |
| 12 ciparu koordināta | Pilna LKS-92 koordināta, 6 un 6 cipari |

## 11. Darbu secība pēc arhitektūras saskaņošanas

| Solis | Atkarīgs no | Pabeigts, kad |
|---|---|---|
| 1. Projekta modelis, pārbaude, bibliotēka | šī dokumenta | projekts saglabājas, dublējas, arhivējas un ir rezerves kopijā |
| 2. Karte, LKS-92 režģis, punkti, maršruts | kopīgā dzinēja API, matemātikas testiem | aprēķini sakrīt ar testu paraugiem |
| 3. Nodošana RouteCards | 1., 2. | kartīte iziet ceļu līdz rezultātam ar sintētiskiem datiem |
| 4. Drukas profili un PDF | drukas dzinēja | izmērīta fiziska izdruka |
| 5. Publicētā karte RouteWrite | glabātuves izvēles | dalībnieka datos nav atbilžu, pārbaudīts telefonā |
