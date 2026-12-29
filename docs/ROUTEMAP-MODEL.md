# RouteMap datu modelis un funkcionālā arhitektūra

Datums: 2026-12-22. Statuss 2026-12-25: **izstrādāts un aprobēts**; datu līgums ir spēkā. Pamats ir Masterplan 1.0 4., 5.1. un 10. sadaļa, kā arī īpašnieka 22.12.2026. precizējumi. Kopš 26.12.2026. Virtual Compass V2 vairs nav plānots kā atsevišķs produkts; Studio nākamie darbi ir [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md).

Ar **[P]** atzīmēto daļu saturu nosaka kopīgais dzinējs; te pārbauda tikai to ietvaru.

Piemēri: [docs/routemap/examples](routemap/examples). Pārbaudes gadījumi jebkurai realizācijai: [conformance.json](routemap/conformance.json). Testi: `node tests/routemap-contract.cjs`, `node tests/routemap-store.cjs`, `node tests/routemap-ui.cjs`.

## 1. Galvenie lēmumi

1. **Kartes projekts, publicētā karte un atbilžu atslēga ir trīs atsevišķi objekti.** Atbilžu atslēga paliek tur, kur tā ir šodien: RouteCards ierakstā un vērtēšanas kopijā.
2. **RouteMap neveido savu vērtēšanu.** Tas sagatavo maršruta posmus, un RouteCards no tiem izveido parastu kartīti. Kartītes, QR, iesnieguma un rezultāta formāts nemainās.
3. **Kartes projekts nav atkarīgs no RouteMaster.** Tajā nav aktivitātes, grupas, konta vai servera lauku, tāpēc to pašu projektu var atvērt jebkurš Route modulis, arī RouteDemo bez aktivitātes. Piesaiste aktivitātei rodas tikai kartītē.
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

Viena `v` nozīmē vienu lauku kopu. Nezināms lauks ir kļūda, un jaunam laukam vajag jaunu `v`. Izņēmums ir [P] daļu saturs (`layers`, `view`, `calibration`, `printProfiles`), kur pārbauda tikai identifikatoru, nosaukumu un mērķauditoriju.

`schema: "map.project"`, `v: 1`. Pilns piemērs: [project.json](routemap/examples/project.json).

| Lauks | Nozīme |
|---|---|
| `id` | Pastāvīgs identifikators. Dublējot projekts saņem jaunu, avotu norāda `copiedFrom` |
| `name`, `status` | `active` vai `archived`. Arhivēšana neko nedzēš |
| `revision` | Pieaug ar katru saglabātu satura izmaiņu. Skata maiņa un arhivēšana to nemaina |
| `source` | Kartes avots, sk. 3.1. |
| `grid` | `none`, `lks92` vai `mgrs`; solis metros **[P]**. MGRS ir tikai kartes režģis: mērījumus un atbildes vienmēr rēķina LKS-92 (`answerGrid`) |
| `layers[]` | Ekrānā redzamie slāņi, secība un caurspīdība **[P]** |
| `points[]`, `groups[]` | Kontrolpunkti un to grupas `{id, name, pointIds[]}` |
| `routes[]` | Viens vai vairāki maršruti |
| `view` | Pēdējais skats. Neietekmē ne druku, ne aprēķinus **[P]** |
| `participantView` | Ko drīkst redzēt dalībnieks: punkti, nosaukumi, maršruta līnija, režģis, instrumenti |
| `printProfiles[]` | Atkārtoti lietojami drukas profili, sk. 6. sadaļu |

### 3.1. Avots un ticamības statuss

| `georef` | Ko var darīt | Ko nedrīkst piedāvāt |
|---|---|---|
| `none`, nekalibrēta | Likt punktus, drukāt kā attēlu | Režģi, koordinātas, attālumus, leņķus, mērogu, nodošanu RouteCards |
| `scaled`, tikai mērogs (v5) | Attālumus, instrumentus un druku mērogā | Režģi, koordinātas, leņķus, nodošanu RouteCards |
| `calibrated` | Visu, norādot kalibrācijas atlikumu metros un precizitātes stāvokli | Slēpt atlikumu vai pārsniegtu robežu |
| `georeferenced` | Visu | |

Lokālam failam glabā `assetId`, kontrolsummu, izmēru pikseļos un PDF lapu. Faila nosaukums vien neidentificē karti, jo diviem dažādiem failiem tas var sakrist. Kalibrācija satur koordinātu sistēmu, punktu pārus un atlikumu **[P]**.

`rights` katram avotam glabā atbildi (`unknown`, `allowed` vai `denied`), vai to drīkst rādīt, drukāt un eksportēt, un autortiesību tekstu. Noklusējums ir `unknown`, un tad druka prasa brīdinājumu. Konkrētie avoti vēl jāpārbauda.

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

`{id, name, pointIds[]}`. Punktu var iekļaut vairākos maršrutos un vienā maršrutā atkārtot, piemēram, ja starts un finišs sakrīt. Posmu skaits ir 1 līdz 60, jo tik pieņem esošais vērtēšanas serveris. Vienā kartītē var nodot ne vairāk kā 30, jo tik atver RouteWrite; garāku maršrutu sadala vairākās kartītēs un klusi nenogriež.

### 3.4. Punktu noformējums (`look`)

Projekts bez noformējuma ir 1. shēma. Ar noformējumu tas ir 2. shēma (`v: 2`) ar vienu papildu lauku `look`; tāpat publicētā versija un dalībnieka karte. Vecākie dati paliek derīgi un nemainās.

| Lauks | Nozīme |
|---|---|
| `look.base` | Visu punktu noformējums vai `null` |
| `look.points[punkta id]` | Viena punkta atšķirības |
| `look.symbols` | Līdz 20 pašu zīmētiem simboliem: `{id: 'own-1', name, strokes: [{color, width, points: [{x, y}]}]}` laukumā 36 × 36 |

Noformējums ir `{color, labelColor, labelOutline, sizeMm, lineMm}`. `null` nozīmē nākamo līmeni: punkts, `base`, parastais izskats. `sizeMm` (3–20) un `lineMm` (0,1–2) ir milimetri uz papīra. Tukšu noformējumu saglabājot izņem. Dalībnieka datos nonāk tikai redzamo punktu noformējums, bez punktu id un simbolu nosaukumiem.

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

Nodošana notiek tajā pašā cilnē: aploksne ir `sessionStorage` atslēgā `route-suite:v1:map-handoff:<nejaušs kods>` ar 60 sekunžu termiņu, un RouteCards to nolasa vienreiz pēc adreses `routecards/?map=<nejaušs kods>`. Saņemšanu veido RouteCards pusē, izmantojot `routeMapHandoff.check()` un `toCard()`.

Dzinējs vienam maršrutam iedod nenoapaļotas vērtības: `{engine, grid, planar:[{id,e,n}], legs:[{angle,distance}]}`. Noapaļo tikai RouteMap. Pirms koordinātu nogriešanas vērtību noapaļo līdz milimetram, lai aprēķina troksnis nepārceltu punktu blakus kvadrātā.

Savu attēlu vai PDF kalibrē pēc punktiem ar zināmu LKS-92 koordinātu (`mapEngine.calibrate`, vismaz divi, ieteicami četri). `source.calibration` ir `{grid, pairs, residualM}`, un punkti paliek attēla pikseļos.

RouteMaster RouteMap atver konkrētai grupai ar `?activity=<id>&group=<id>` (`&new=1` uzreiz atver «Jauna karte»). Vaicājums paliek visu laiku: katrā lapā redzama grupa, atpakaļceļš ved uz to, un nodošana to pievieno RouteCards adresei. Aploksne nemainās, un RouteMap neko par grupu neglabā. Bez vaicājuma viss ir kā iepriekš. Pārbaude: `node tests/map-group.cjs <vietnes adrese>`.

Ieslēdzot režģi no «Bez režģa», tas ieslēdzas arī dalībnieka interaktīvajā kartē, jo izslēdzot tas tur tika izslēgts. Dalībniekam atsevišķi to var izslēgt sadaļā «Versijas»; tad «Nodot RouteCards» brīdina, ka koordinātu noteicēju nevarēs lietot, un piedāvā režģi ieslēgt.

Ja koordinātas nezina, «Saskaņot ar tiešsaistes karti» atver dzinēja logu (`mapEngine.matchCalibration`): to pašu vietu klikšķina savā un tiešsaistes kartē, redz katras vietas kļūdu un attēlu caurspīdīgi virs kartes. Logs atdod tos pašus `pairs`, tāpēc projekta forma nemainās. Pogas nav, ja dzinējs šo logu vēl neprot. Ierakstot pašam, der arī režģa krustpunkts kilometros (`506` un `312`), MGRS un WGS-84. Pārbaude ar īsto dzinēju: `node tests/map-calibrate.cjs <vietnes adrese>`; to būvē tāpat kā `tests/map-to-grade.cjs`.

Nenoapaļotās vērtības nepazūd: aploksnē tās ir `payload.planar` un `payload.exact`, uz kartītes `mapLink.calc.exact` (`points`, `legs`). Dalībnieka uzdevumā tās nenonāk. Kurus laukus vērtēt un kurus dot, vadītājs izvēlas tikai RouteCards; RouteMap sūta `DEFAULTS.fields`; `mark` ir `grade`, ja marķējums ievadīts vismaz vienam maršruta punktam pēc starta, citādi `off`. Piezīmes (`notes`) paliek `off`, jo tās ir vadītāja teksts.

**Kas nenonāk pie dalībnieka.** Tiešsaistes kartes robežas noapaļo uz āru līdz tīklam 0,02° × 0,03°, lai no tām nevarētu izrēķināt slēpto malējo punktu koordinātas. Importētam JPEG, PNG un WebP attēlam `routeMapFile.clean` izņem uzņemšanas vietu, ierīci, laiku un komentārus, nepārkodējot pikseļus. No EXIF paliek tikai pagrieziens; failu, kura uzbūvi nesaprot, neatver. `from(published, {show, routeId})` ar kartītes `mapLink.routeId` dod tikai šīs kartītes maršrutu; bez `routeId` dod visus, lai agrāk izsniegto uzdevumu kontrolsummas nemainītos. Izslēdzot punktus, izslēdzas arī maršruta līnija, jo tā iet caur visiem punktiem. Attēlus, kas importēti pirms šīs izmaiņas, tas neattīra; tie jāimportē no jauna.

**Mērogs, režģa solis un instrumenti.** Likumus nosaka dzinēja `checkInstruments`: uz papīra kvadrātam jābūt tikpat lielam, cik ir 1 km izvēlētajā noteicēja skalā: 1:25 000 ir 40 mm, 1:50 000 ir 20 mm, 1:100 000 ir 10 mm. Skala ir neobligātais lauks `printProfile.grid.reader` (25000, 50000 vai 100000); ja tā nav, der 1:25 000 kā līdz šim. To izmanto tikai druka, dalībnieka atbildes tas nemaina, ekrānā soli līdz 1000 m. Redaktors, drukas studija un nodošanas cilne nesaderību parāda un piedāvā derīgu vērtību, bet paši neko nemaina. Noklusējums ir 1:25 000 ar 1000 m soli.

### Trīs riski, kas jāievēro

- **Režģa izvēle maina pareizo leņķi.** Latvijā LKS-92 un UTM (MGRS) režģa ziemeļi atšķiras par aptuveni 2,5°, bet kartītes noklusējuma pielaide ir 2°. Ja vadītājs rēķina vienā režģī un dalībnieks mēra otrā, visi leņķi ir kļūdaini. Tāpēc režģis ir obligāta nodošanas daļa, un izdrukātajai kartei jābūt ar to pašu režģi. MGRS režģi var izvēlēties ekrānā un drukā, bet dalībnieka kartei ar vērtējamām koordinātām vai leņķiem RouteMap par to brīdina (`mismatches`, kods `mgrs`).
- **Saite uz karti (`mapLink`) ir pie kartītes ieraksta, nevis pie posmiem.** Posmi ietilpst vērtēšanas redakcijas salīdzinājumā un tiek sūtīti serverim. Papildu lauks tajos izraisītu lieku redakcijas maiņu un aiznestu kartes datus uz serveri.
- **Grupas nodarbība kopē tikai zināmos kartītes laukus.** `mapLink` jāpārnes ar papildinājumu `apps/tools`, nevis mainot fiksēto `baseline`.

Kartīte ir kopija. Ja karti vēlāk maina, RouteCards var parādīt «karte ir mainīta», bet pats neko nepārrēķina.

## 5. Publicētā karte

Publicējot rodas nemaināma versija ar kārtas numuru. Labojums ir jauna versija, un izdotais uzdevums paliek pie savējās. Atgriešanās pie versijas izveido jaunu projektu. Karti ar publicētām versijām nevar dzēst, tikai arhivēt. Uz versiju norāda kartītes `mapLink`, tāpēc pati versija uzdevumus neuzskaita.

Vadītājs katram uzdevumam izvēlas fizisku vai interaktīvu karti. Tāpēc viena publicētā versija der abām.

| Dati | Vadītāja daļa `map.published` | Dalībnieka daļa `map.participant` |
|---|---|---|
| Karte | avota norāde un iestatījumi | `online` (slānis, papildslāņi, robežas, režģis) **vai** `image` (attēls, tā kalibrēšana un režģis) |
| Punktu vieta | koordinātas | tikai vieta kartē, 0–1 no kreisās un augšējās malas |
| Punkti, nosaukumi, maršruta līnija, režģis | ir | tikai tas, ko vadītājs atļāvis |
| Leģenda | ir | nav; dotie lauki nāk ar uzdevumu |
| Marķējums dabā, piezīmes, leņķi, attālumi | ir vai aprēķināmi | **nekad** |
| Projekta nosaukums, identifikatori, maršruta secība | ir | nav; punkti sakārtoti pēc vietas |
| Pareizās atbildes un pielaides | nav šeit, ir RouteCards | **nekad** |
| Atļautie instrumenti | nav | nav; tos nosaka uzdevums RouteCards |

Dalībnieka daļu veido `apps/map/participant.js` no **atļauto lauku saraksta**. Datne darbojas viena pati, tāpēc RouteWrite to var ielādēt bez pārējā RouteMap:

- `routeMapParticipant.from(published, {show})` → `{data, text}`. `show` ļauj vadītājam RouteCards pusē mainīt redzamību. Kontrolsummu rēķina tieši no `text`.
- `validate(data)` pārbauda saņemto, `toProject(data)` izveido projektu atmiņā kopīgajam dzinējam.
- `packFile` un `openFile`: kartes fails dalībniekam (`map.participant-file`), kad karte ir attēls. Tas nav `.routemap` projekta fails, kurā ir atbildes.

Vieta noapaļota līdz piecām zīmēm aiz komata (10 km kartē 10 cm). Tiešsaistes karte ceļo uzdevuma saitē, tāpēc `text` nav garāks par 1500 zīmēm. PDF karti interaktīvi pagaidām nenodod, jo failā var būt arī citas lapas. RouteWrite atver ne vairāk kā 30 posmu, tāpēc garāku maršrutu nodot nevar.

**Robeža, ko nevar novērst:** ja interaktīvajā kartē punkts ir redzams, zinošs dalībnieks tā koordinātu var izrēķināt arī ar palīgprogrammu. Vadītājs šo brīdinājumu redz pie redzamības izvēles. Drošākais variants pārbaudes darbam ir izdrukāta karte.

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
- Mēroga izvēlē ir izplatītākie mērogi no 1:1 000 līdz 1:1 000 000 (`mapEngine.scales.MAP_SCALES`), savs veselais 1:N tajās pašās robežās un «Ietilpināt lapā». Režģa solis seko mērogam pēc tām pašām robežām kā dzinējā. Ietilpinātā lapā soli izvēlas dzinējs, laukumu nepārvieto, un ar vienu pogu aprēķināto mērogu var nofiksēt. Ja visas dalībnieka lapas ir ietilpinātas, pie nodošanas RouteCards par to brīdina, jo kartītes mērogs var nesakrist.
- Koordinātu noteicējs (`grid.reader`): trīs ātrās izvēles, citi izplatītie un pašu pievienotie (skala, garums, mazākā iedaļa). Noteicēja maiņa režģa soli nemaina; ja kvadrāts nesakrīt, lapa piedāvā risinājumus kā pogas.
- Virs priekšskatījuma vienā rindā: kartes mērogs, mērogs uzdevumā (ar simulāciju), režģa solis, kvadrāts uz papīra milimetros un noteicēja skala (`scales.sheetNumbers`).
- «Paplašināti iestatījumi»: automātiski vai ar roku (`grid.manual`), profili, savs solis, malas, printera procents. Profili un noteicēji ir ierīcē (`apps/map/setups.js`).
- `layers: null` nozīmē «tie paši, kas redaktorā» (noklusējums). Citādi tas ir savs saraksts: viena pamatkarte un papildslāņi. Redaktora slāņus tas nemaina: slāni, kura projektā nav, pieliek tikai drukai nodotajai kopijai.
- Punkti: visi, tikai starts un finišs, izvēlētie (`show: 'selected'` ar `ids`) vai neviens. Izvēlētos var paņemt arī no punktu grupas. Vēlāk grupai pievienots punkts jau sagatavotā lapā neparādās pats.
- Režģa krāsa un līnijas biezums (0,1 līdz 0,5 mm) ir izvēlami; noklusējums paliek `#1E5F96` un 0,2 mm.
- Drukas laukumu pārvieto, velkot ar peli vai ar bultiņām, kas der arī telefonā un ar tastatūru. Viens spiediens ir 20 mm lapā. Skārienekrānā ir arī poga «Vilkt ar pirkstu»: izslēgta (noklusējums) pirksts ritina lapu, ieslēgta tas pārvieto laukumu. Mērogs nemainās.
- Punkta simbolu izvēlas redaktorā vai punktu tabulā. Veida maiņa nomaina simbolu tikai tad, ja vadītājs to nav izvēlējies pats.
- Nekalibrētai kartei `scale`, režģis un koordinātu rāmis nav pieejams.
- `audience: "participant"` brīdina, ja profilā ir maršruta līnija.

## 7. Glabāšana

| Kas | Kur | Kas jāpapildina |
|---|---|---|
| Projekti un publicēto karšu vadītāja daļa | RouteMaster vidē `route-suite:v1:map:<id>` un `route-suite:v1:map-pub:<id>` | Atļauto atslēgu saraksts un pārbaude `apps/master/backup.js`. No tā automātiski izriet arī rezerves kopija un Drive |
| Kartes attēli un PDF | IndexedDB `route-suite-map`, krātuve `assets`, jo `localStorage` tiem ir par mazu. Ieraksts ir `{type, bytes}`: WebKit privātajā logā Blob nepieņem. Vecie Blob ieraksti paliek lasāmi | Pilnā datu dzēšana un rezerves kopija šobrīd IndexedDB neaptver |
| Pārnešana uz citu programmu vai ierīci | `.routemap` fails: `map.file` v1 ar projektu un kartes failu | Atvēršana citos moduļos (RouteDemo, RouteGo) vēl nav |

Pirmajā versijā lokālais kartes fails paliek ierīcē, kurā to pievienoja. Citā ierīcē projekts atveras ar paziņojumu, ka fails jāpievieno vēlreiz, un kontrolsumma pārbauda, vai tas ir tas pats.

Versijas: programma atver savu un vecāku `v`. Jaunākas `v` ierakstu bibliotēka parāda ar paziņojumu, bet neatver un nepārraksta, lai nepazaudētu nezināmus laukus. Rezerves kopija šādu ierakstu pielaiž.

Saglabājot pārbauda redakciju: ja karti pa to laiku mainīja cita cilne, saglabāšana apstājas ar paziņojumu. Bojātu ierakstu parāda, bet neizdzēš.

## 8. Saskarne: RouteMap Studio

Karte ir darba laukums, un lapa neritinās. Karte, Maršruts un Noformējums ir vienas atvērtas kartes režīmi: mainās tikai panelis, karte paliek savā vietā. Druka, Versijas un Nodošana ir atsevišķas sadaļas.

| Vieta | Saturs |
|---|---|
| Uz kartes augšā | Meklētājs (adrese, LKS-92, MGRS, WGS-84), «Slāņi» un «Režģis» |
| Rīkjosla (datorā pa kreisi, telefonā apakšā) | Izvēlēties, Likt punktus, Savienot, Kalibrēt, Atsaukt, Rādīt visu, Pilnekrāns, Panelis |
| Josla kartes apakšā | Punktu likšanas laikā: cik pievienots, kas būs nākamais, Starts/KP/Finišs, Pabeigt (arī Esc) |
| Panelis (telefonā lapa no apakšas) | Tikai tas, kas vajadzīgs šajā režīmā: punkts, maršruta secība ar posmiem vai noformējums |
| Rādīt maršrutu, Rādīt kartē | Pārvieto tikai skatu: maršruts (ja to ir vairāki, izvēlas no saraksta) vai viens punkts, ko īslaicīgi izceļ. Punkta vieta un uzdevuma mērogs nemainās |
| Meklēšanas marķieris | Pulsējoša kartes adata ar norādi; klikšķis to paslēpj. Projektā to neglabā, līdz nospiež «Likt punktu šeit» |
| Skata mērogs | Poga augšā blakus slāņiem un režģim. Maina tikai to, cik tuvu karti redz vadītājs. Pieļaujamo robežu katrai pamatkartei nosaka dzinējs (`map.getScaleLimits()`) |
| Uzdevuma mērogs | Mērogs, pēc kura mēra dalībnieks. Vadītājs to izvēlas skata mēroga logā vai lapā «Nodot RouteCards»; glabājas projekta `view.taskScale`, bez izvēles to ņem no dalībnieka drukas kartes, citādi 1:25 000. Nododot iesalst kartītes `cfg.scale`. Kartes tuvināšana to nemaina, un dzinējam šo lauku nenodod |
| Statusa josla | Izvēlētā punkta koordinātas un uzdevuma mērogs |
| Navigācija | «RouteMaster» lapas galvenē, telefonā kartes joslā; «Visas kartes» un sešas sadaļas vienmēr redzamas bez ritināšanas. Valoda ir kopīga ar pārējiem vadītāja rīkiem (`route-suite:v1:ui-language`). Pārbauda `tests/map-nav.cjs` |
| Iedrukāts režģis | Ja pamatkartes attēlā ir LKS-92 režģis un izvēlēts cits, slāņu un režģa logā ir paziņojums (`mapEngine.printedGridNote`) |
| Kartes ielāde | Par pamatkartes ielādi un kļūdām ziņo dzinējs pašā kartē; Studio ziņo tikai par papildslāņiem |

Adresi ārējam meklētājam sūta tikai pēc «Meklēt»; koordinātas nolasa uz vietas.

### Koordinātu sistēma: režģis un uzdevums

Kartītes dotie un vērtētie skaitļi vienmēr ir LKS-92. MGRS režģis ir vadītāja kartes slānis un vadītāja izdruka.

- Interaktīvajā kartē dalībnieks redz LKS-92 režģi ar to pašu soli: uzdevuma karti veido ar `routeMapParticipant.from(version, { answers: 'lks92', … })`. Bez `answers` režģis paliek kā versijā; tas vajadzīgs tikai agrāk izdotu uzdevumu kontrolsummai.
- Ja dalībnieka izdrukai ir MGRS režģis, «Nodot RouteCards» kartīti neveido, līdz izdrukai iestata LKS-92 (poga turpat) vai izvēlas koordinātas un leņķus nevērtēt. Tad kartītē šo lauku atbilžu nav, un vērtē attālumu un pārējos laukus.
- Ja MGRS režģis ir interaktīvajai kartei, vadītājs pirms nodošanas redz, ka dalībnieks saņems LKS-92 režģi.
- Uzdevumi ar atbildēm MGRS sistēmā vēl nav ieviesti.

### Simboli, kas mērogojas kopā ar karti

`look.scaleWithMap: true` (shēma `v` 3 projektā, versijā un dalībnieka kartē). Ekrānā simbola izmērs milimetros ir spēkā mērogā 1:25 000 un mainās līdzi kartei. Izslēgtu lauku neglabā. Drukā to neievēro.

### Simulētais mācību režģis

Īstajā 1:5 000 kartē 200 m kvadrāts (uz papīra 4 cm) uzdevumā skaitās 1000 m, tāpēc der 1:25 000 koordinātu noteicējs. Pēc noklusējuma izslēgts. Koncepts un lēmumi: 24.12.2026.

```json
"grid": { "type": "lks92", "stepM": 200,
  "simulation": { "realScale": 5000, "scale": 25000,
    "anchor": { "e": 506000, "n": 312000 }, "as": { "e": 10000, "n": 20000 } } }
```

- Shēma `v` 4 projektā, versijā un dalībnieka kartē tieši tad, kad lauks ir; `look` tajā nav obligāts. Vecākas programmas v4 atsaka kā jaunāku.
- Simulētā vērtība = (īstā − `anchor`) × `scale / realScale` + `as`. Reizinātāju kodā neraksta. Leņķi nemainās. Punktu vietas un `stepM` paliek īstie.
- `anchor` dalās ar `stepM`, `as` ar reizināto soli, citādi numuri nesakristu ar līnijām. Ar MGRS un nekalibrētu karti simulācija nav atļauta.
- Bez zīmēta režģa paliek `{ "type": "none", "simulation": … }`: pēc simulācijas mēra instrumenti, tāpēc tā nav atkarīga no režģa redzamības. `anchor` tad ir arī dalībnieka kartes datos.
- Savā kartē, kurā mācību režģis jau ir iedrukāts, Studio saglabā to pašu `{ "type": "none", "simulation": … }`. `anchor` ir vadītāja norādītā krustpunkta īstā vieta veselos metros, `as` ir kartē iedrukātie numuri; režģi nezīmē nekur.
- Mērogu kombinācija var būt jebkura, kurā simulētais mērogs ir mazāks par īsto (`mapEngine.scales.trainingGrid`); «Savs mērogs…» ļauj to ierakstīt. Gatavo sarakstu dod `mapEngine.simulations()`. Jaunai kombinācijai shēma un moduļi nav jāmaina.
- Dzinēja `measureRoute` un `placeToGrid` vienmēr ir īstie. Simulētos dod `simulateRoute` (`grid: 'simulated'`) un `placeToSimulated`. `buildHandoff` atsaka, ja tie sajaukti, un ja punkts ir ārpus numuriem 0–999 999 (`simulation-range`).
- Nodošanā `calc.grid` ir `simulated`, `calc.simulation` ir tas pats lauks, un `printScale` ir simulētais mērogs. `planar`, `exact` un posmi ir tikai simulētie. Kartītē tas nonāk `mapLink.calc.simulation`.
- Pamatkartes ar iedrukātu īsto režģi (`mapEngine.hasPrintedGrid`) Studio simulācijai neļauj.
- Zīme «Simulēts mācību režģis 1:25 000 · 1 km kartē = 200 m dabā» ir zem kartes un sadaļās Versijas un Nodot.

Paraugi: `examples/project-simulated.json`, `published-participant-simulated.json`, `handoff-simulated.json`. Pārbauda `tests/map-simulated.cjs` un `tests/map-simulated-ui.cjs`.

### Sava karte: piesaiste, precizitāte un tikai mērogs

- `source.calibration` ir `{grid, pairs, residualM}` un pēc izvēles `checks` (neatkarīgie pārbaudes punkti), `excluded` (izslēgtie; `check` atceras veidu) un `targetM` (robeža, noklusējums 10 m). Tie nemaina shēmas numuru. Bez tiem ieraksts ir tāds pats kā agrāk.
- `source.calibration.fit` ir `straight` (bez šķiebuma) vai lauka nav (afīna, arī visas agrākās). `source.calibration.gridArea` ir `{x, y, w, h}` attēla pikseļos: ārpus tā režģi kartē nerāda; drukā režģis iet līdz lapas rāmim, ja vien izdrukai nav `grid.within` `area` (šis laukums) vai `map` (redzamā karte). `source.calibration.mapCrop` ir tāds pats, bet atsevišķs taisnstūris: ārpus tā nerāda pašu karti (arī ar `georef` `scaled`); fails nemainās. Abi pēc izvēles, abi nonāk arī dalībnieka kartē.
- Precizitāti neglabā, to rēķina `mapEngine.calibrationAccuracy(source)`. Stāvokli «robežā» vai «ārpus robežas» nosaka tikai pārbaudes punkti, katrs atsevišķi. Pārsniegta robeža brīdina arī pirms nodošanas, bet neko neaptur.
- Dalībnieka kopijā nonāk tikai `grid`, `pairs` un `residualM`.
- Karte tikai ar mērogu: `georef: 'scaled'`, `calibration: {lines: [{a, b, lengthM}]}`, viens vai divi nogriežņi, shēma `v` 5. `grid.type` ir `none`, posma `angle` ir `null`.

### Laika plāns un zonas (`plan`)

Shēma `v` 6 projektā un publicētajā versijā tieši tad, kad lauks ir. Dalībnieka kartē tā nekad nav, tāpēc tās lielākā versija paliek 5.

```json
"plan": { "timings": [{ "routeId": "rt-1", "mode": "walk", "speedKmh": 4, "pauseMin": 5, "stepM": 0.75, "start": "2026-12-27T09:00", "deadline": "12:00" }],
  "zones": [{ "id": "zn-1", "name": "Zona 1", "type": "risk", "points": [{ "space": "wgs84", "lat": 56.953, "lng": 24.117 }] }] }
```

- `type` ir `restricted`, `risk` vai `task`; zonai ir 3 līdz 500 stūri, kartei līdz 200 zonām un 50 laika ierakstiem. Stūri drīkst būt ārpus kartes attēla.
- Maršrutam ar noklusētajiem iestatījumiem ieraksta nav; tukšu plānu izņem. Laikus neglabā, tos rēķina `mapEngine.planRoute`, vienmēr pēc īstā attāluma.
- Drukā zonas nosaka profila lauks `zones`; bez tā tās ir visās lapās (līdz 5.19.507 tikai vadītāja kartē). `false` tās paslēpj, un virs lapas ir poga «Rādīt zonas».
- `takePoints()` (`ui.js`) punktus, maršrutus un zonas ņem no GPX, V1 vai V2 faila vai citas saglabātas kartes. Tas maina tikai atvērto projektu, un to var atsaukt.

**Shēma `v` 7** ir projektā un publicētajā versijā tieši tad, kad ir kāds no diviem laukiem:

- `look.gridColor`: režģa krāsa `#rrggbb`. Drukas lapa bez savas krāsas to lieto; lauku izņem ar «Parastā».
- `plan.paths`: atrastais ceļš katram maršrutam: `routeId`, `kind` (`walk`, `bike`, `car`, `air`), `places` (punktu vietas, kurām ceļš rēķināts), `line`, `legs` (garums un laiks posmam), `steps` (pagriezieni) un `heights` (līdz 100 augstumiem vai `null`). Ja `places` vairs nesakrīt ar maršrutu, ceļu nerāda, bet lūdz aprēķināt vēlreiz.

Dalībnieka kartē nav ne `plan.paths`, ne režģa krāsas.

**Shēma `v` 8** ir tad, kad ir `look.scaleAt` (tikai kopā ar `scaleWithMap`): mērogs no 10 līdz 10 000 000, kurā simboli ekrānā ir savā izmērā. Bez tā 1:25 000. Dalībnieka kartē lauks paliek; druku tas nemaina.

**Shēma `v` 9** ir tad, kad ir `overlay`: apzīmējumu slāņi, leģenda un IOF kontrolpunktu apraksti. Līgums: [MAP-SYMBOLS.md](MAP-SYMBOLS.md), 5. sadaļa. Dalībnieka kartes datos lauka nav.

**Savietojamība.** Publiskā 5.18.0 karti ar v4 līdz v9 rāda kā jaunāku un neatver. Karti ar pārbaudes punktiem tā atver, bet interaktīvu dalībnieka karti no tās neizveido, jo tur lieki kalibrēšanas lauki ir kļūda. Tas skar tikai kartes, kas ar Drive sinhronizāciju vai failu nonāk no jaunākas versijas vecākā.

### Saites no citiem moduļiem

| Saite | Atver |
|---|---|
| `#version/<publishedMapId>` | Tieši šo publicēto versiju, bez labošanas |
| `#version/<id>/participant`, `/instructor` | Šīs versijas druku. Ja drukas iestatījuma nav, lieto noklusējumu; izmaiņas attiecas tikai uz izdruku |
| `#version/<id>/edit` | Saistīto projektu; ja tā ierīcē nav, no versijas izveido jaunu |
| `#<projekta id>`, `#<projekta id>/print` | Projektu vai tā druku |

Izdotā versija nemainās: pēc labojumiem publicē jaunu. Veidojot kartīti no nepublicēta stāvokļa, to publicē automātiski, tāpēc `publishedMapId` vienmēr ir norādīts.

Prototipā ir pieci skati: Bibliotēka, Redaktors, Drukas studija, Nodot RouteCards, Publicētā karte. Karte tajā ir zīmējums ar izdomātiem datiem. Prototips nav šajā repozitorijā, jo no `main` tiek publicēta dzīvā vietne.

RouteMaster vidē RouteMap paliek ar statusu «Izstrādē», līdz tas ir pārbaudīts.

## 9. Kas ir pārbaudīts

`tests/routemap-contract.cjs` ar **esošo** kartīšu kodu apstiprina, ka:
- no maršruta sagatavotu kartīti pieņem pareizo atbilžu pārbaude, un pareizas atbildes dod 100 %;
- 2,5° režģa nobīde pārsniedz noklusējuma leņķa pielaidi;
- dalībnieka uzdevumā nav vērtējamo koordinātu, leņķu, attālumu, marķējumu un saites uz karti;
- dalībnieka kartes piemērā ir tikai atļautie lauki;
- kartes projektā nav RouteMaster aktivitātes, grupas, konta vai servera lauku.

`tests/routemap-store.cjs` pārbauda glabāšanu, versijas, cilņu konfliktu, pilnu krātuvi, noapaļošanu un dalībnieka datu atlasi. `tests/routemap-ui.cjs` iziet saskarni pārlūkā datora un telefona izmērā.

Īpašnieks 22.12.2026. savā Chrome pārbaudīja izmēģinājuma failu ar īsto LVM Topo 1:50 000 karti: redaktors, režģis, punkti, maršruts, drukas priekšskatījums, dalībnieka skats un versijas darbojas. PDF failu un papīra izdruku īpašnieks vēl nav apstiprinājis.

Ar īsto dzinēju 0.16.0 un aizstātām kartes flīzēm apskatīts: karte, LKS-92 režģis, punkta likšana, maršruta aprēķini un dalībnieka skats datora un telefona izmērā; attēla un PDF karte, kalibrēšana un drukas PDF datorā. PDF mērogā 1:25 000 režģa kvadrāts ir 40,0 mm un kontrolnogrieznis 100,0 mm. Tāds pats kvadrāts ir MGRS lapai un lapām, kas pagrieztas par 30° un −47,5°; velkot pagrieztu lapu, vidus kļūda ir zem 1 m. Ar MGRS režģi 100 km kvadrātu burti (piemēram, 35V LD) redzami ekrānā un drukā, arī kad karte šķērso 24. meridiānu un ir divas zonas. Tie ir mērījumi failā, nevis uz papīra. Integrācijas zarā (PR 72) `tests/map-to-grade.cjs` ar dzinēju 0.4.1 iziet ceļu no kartes līdz 100 % vērtējumam papīra, tiešsaistes un kalibrēta attēla kartei. Studija ar dzinēju 0.17.0 apskatīta 16 ekrāna izmēros (pārlūka tālummaiņa 67–200 %, planšete, telefons 360–430 px stāvus un guļus) gaišā un tumšā izskatā: lapa nepārplūst, un vadīklas nepārklājas. Punktu krāsa, izmērs, līnija un pašu zīmēts simbols PDF failā ir tādi paši kā ekrānā. Pastāvīgie testi lieto dzinēja imitāciju `tests/routemap-engine-stub.js`, jo dzinējs ir privātā repozitorijā.

Nav pārbaudīts: īsts tālrunis, uz papīra izdrukāta karte. Vēlākās pārbaudes: [WORK-LOG.md](WORK-LOG.md) un [APROBACIJA.md](APROBACIJA.md).

## 10. Darba noklusējumi, ko īpašnieks nav atsevišķi apstiprinājis

Īpašnieks 22.12.2026. noteica, ka vadītājs katram uzdevumam izvēlas fizisku vai interaktīvu karti. Pārējos jautājumus īpašnieks vēl nav apstiprinājis. Ieteikumi ir darba noklusējumi, un kodā tie ir vienā vietā: `DEFAULTS` datnē `apps/map/model.js`.

| Jautājums | Ieteikums |
|---|---|
| Noapaļošana | Koordinātas nogriezt, leņķi līdz 0,1°, attālumu līdz 1 m, lai noapaļošana nenobīda vērtēšanas pielaidi |
| Režģis pirmajā versijā | LKS-92 noklusējums, MGRS pēc izvēles; atbildes MGRS režģī īpašnieks vēl nav izlēmis |
| 12 ciparu koordināta | Pilna LKS-92 koordināta, 6 un 6 cipari |

## 11. Sākotnējā darbu secība (izpildīta)

| Solis | Atkarīgs no | Pabeigts, kad |
|---|---|---|
| 1. Projekta modelis, pārbaude, bibliotēka | šī dokumenta | projekts saglabājas, dublējas, arhivējas un ir rezerves kopijā |
| 2. Karte, LKS-92 režģis, punkti, maršruts | kopīgā dzinēja API, matemātikas testiem | aprēķini sakrīt ar testu paraugiem |
| 3. Nodošana RouteCards | 1., 2. | kartīte iziet ceļu līdz rezultātam ar sintētiskiem datiem |
| 4. Drukas profili un PDF | drukas dzinēja | izmērīta fiziska izdruka |
| 5. Publicētā karte RouteWrite | RouteWrite kartes paneļa | dalībnieka datos nav atbilžu, pārbaudīts telefonā |

## 12. Pirmkods

| Datne | Saturs |
|---|---|
| `apps/map/handoff.js` | `routeMapHandoff`: aploksnes pārbaude un kartītes lauki. Bez DOM un glabātuves |
| `apps/map/participant.js` | `routeMapParticipant`: dalībnieka karte. Darbojas viena pati |
| `apps/map/model.js` | Projekta un publicētās versijas pārbaude, noapaļošana |
| `apps/map/store.js` | `routeMapStore`: bibliotēka, versijas un `validate(key, raw)` rezerves kopijai |
| `apps/map/assets.js` | Lokālo karšu faili ierīcē un `.routemap` fails |
| `apps/map/editor.js` | Karte ar punktu likšanu, vilkšanu, maršrutiem, slāņiem un dzīviem aprēķiniem |
| `apps/map/look.js` | Punktu noformējums un simbolu zīmēšana |
| `apps/map/plan.js` | Laika plāns, zonas, laika tabula un failu pogas sadaļā «Maršruts» |
| `apps/map/print.js` | Drukas studija. Cilne parādās, kad dzinējam ir `planPrint` |
| `apps/map/ui.js`, `map.css` | Bibliotēka, cilnes, versijas, nodošana; latviski un angliski |
| `apps/map/main.js` | Īstās lapas palaišana RouteMaster vietnē |
| `apps/map/preview.js`, `index.html` | Izstrādes priekšskatījums ar izdomātiem datiem un atsevišķu glabātuvi |

Skriptus ielādē secībā `handoff.js`, `participant.js`, `model.js`, `store.js`, `assets.js`, `editor.js`, `look.js`, `plan.js`, `print.js`, `engine.js`, `ui.js` un beigās `main.js` vai `preview.js`. `engine.js` ir privātā Virtual Compass dzinēja būve. To šajā publiskajā repozitorijā neglabā.

Vecajā GitHub Pages adresē ir redzama visa `main` sakne, tāpēc `apps/map/index.html` (izstrādes priekšskatījums bez dzinēja) tur ir atverams ar tiešu adresi, lai gan neviens rīks uz to neved.
