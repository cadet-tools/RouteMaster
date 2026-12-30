# Route datu objekti un to versijas

Atjaunots 2026-12-26. 1. sadaļa apraksta formātus, kas jau ir kodā. 2. sadaļa ir **priekšlikumi**: tos neviens rīks vēl nelasa, un nosaukumi jāapstiprina pirms ieviešanas ([L8](ROUTE-ROADMAP.md#7-lēmumi-kas-vēl-jāpieņem-īpašniekam)).

## Kopīgie noteikumi

1. Izdotu karti vai uzdevumu nekad nepārraksta. Izmaiņa ir jauna versija, un jau sākts darbs paliek pie savējās.
2. Katram objektam ir pastāvīgs ID un formāta versija. Vecāku versiju atver; jaunāku parāda, bet nepārraksta.
3. Dalībnieks saņem atsevišķu kopiju, ko veido no **atļauto** lauku saraksta. Pareizo atbilžu tajā nav.
4. Atkārtots tas pats rezultāts atdod to pašu kvīti. Tas pats mēģinājums ar citu saturu nonāk vadītāja izskatīšanā.
5. Jaunam glabājamam ierakstam vajag pārbaudi `backup.js`, noteikumu `merge.js`, dzēšanu un testu ([AGENTS.md](../AGENTS.md)).
6. Attēli un PDF neietilpst sinhronizācijā; tos nodod kā failu un pazīst pēc kontrolsummas.
7. Vietnēm dažādās adresēs nav kopīgas pārlūka krātuves. Starp tām datus pārnes ar failu, saiti vai serveri.

## 1. Objekti, kas ir kodā

| Objekts | Formāts | Versija | Kur aprakstīts | Kas lasa |
|---|---|---|---|---|
| Karte (projekts) | `map.project` | 1–3; v4 ar `grid.simulation` tikai zarā | [ROUTEMAP-MODEL.md](ROUTEMAP-MODEL.md) | Studio, dzinējs |
| Publicēta karte | `map.published` | seko projektam | turpat, 5. sadaļa | Studio, RouteCards |
| Dalībnieka karte | `map.participant` | seko projektam | turpat | RouteWrite; nākotnē RouteGo, RouteLab |
| Kartes fails | `map.file` (`.routemap`), `map.participant-file` | 1 | turpat, 5. un 7. sadaļa | Studio; RouteWrite |
| Maršruts | `routes[]` kartes projektā: `{id, name, pointIds[]}` | – | turpat, 3.3. | Studio |
| Maršruta nodošana | `route-exchange`, veids `map.route` | 1 | turpat, 4. sadaļa | RouteCards. **Satur atbildes**, dalībniekam nedod |
| Kartītes saite uz karti | `mapLink`, `mapUse`, uzdevumā `mp` | – | [MAP-INTEGRATION.md](MAP-INTEGRATION.md) | RouteCards, RouteWrite |
| Uzdevums (kartīte) | `#task=`, `assignment:` | – | [ARCHITECTURE.md](ARCHITECTURE.md), 3.–5. sadaļa | RouteWrite, RouteMaster |
| Mēģinājums | `attempt` ID, darbs `#submit=` | – | turpat | RouteMaster, RouteCheck |
| Rezultāts | `results:`, `#result=` | – | turpat, 6. sadaļa | RouteMaster, RouteWrite |

### Papildinājumi no 2026-12-29 (dzinējs 0.37.0, Studio zars)

Visi lauki ir neobligāti; bez tiem viss strādā kā līdz šim.

| Lauks | Kur | Vērtība |
|---|---|---|
| `grid.reader` | drukas iestatījums | `25000`, `50000`, `100000` (kā līdz šim) vai apraksts `{id, name?, scale, rangeM, divisionM}`. Lasa ar `mapEngine.scales.readerFrom`, raksta ar `storedReader` |
| `grid.manual` | drukas iestatījums | `true`: soli un noteicēju nosaka vadītājs, mēroga maiņa tos nemaina |
| `page.printPercent` | drukas iestatījums | 90–110; tikai norāde, ko iestatīt drukas logā. PDF ģeometriju nemaina |
| `grid.simulation` | projekts, versija, dalībnieka karte | Forma nav mainīta, bet pāris var būt jebkurš matemātiski pareizs. Ja īstais solis nav vesels skaitlis metros, enkura dalāmību ar soli nepārbauda |
| `mapUse.reader` | kartītes ieraksts | `{mode: 'fixed'\|'list'\|'manual', allowed: [skala vai apraksts], change, help}`; bez lauka automātiski |
| `mp.r` | uzdevums | `{m, a?, x?, w?}`: veids, atļautie noteicēji, `x: 0` pēc atvēršanas nemaina, `w: 1` brīdina |
| `route-suite:v1:map-setups` | ierīce | `{v: 1, readers: [], presets: []}`: savi noteicēji un profili. Rezerves kopijā un Drive vēl nav |
| `routemaster:routewrite:v1:instrument-look` | dalībnieka ierīce | Noteicēja un lineāla izskats |

Saderība: zari ar dzinēju līdz 0.36.0 neparastu mērogu pāri un `grid.reader` aprakstu neatpazīst, tāpēc tos pārņem kopā ar dzinēju 0.37.0. RouteWrite bez jaunā dzinēja `mp.r` ignorē un strādā automātiski.

### Faili no citiem avotiem

| Formāts | Izcelsme | Kas to prot lasīt |
|---|---|---|
| `virtual-compass-points` v1 | V2 punktu JSON | V2 `points-format.js`; Studio vēl nē |
| `virtual-compass-plan` v1, v2 | V2 plāns ar laiku, zonām, variantiem | V2 `plan-format.js`; Studio vēl nē |
| `mp4pro@1` | V1 misijas plānotājs | V2; Studio vēl nē |
| GPX 1.1 | Citas programmas | V2; Studio vēl nē |
| Piesaistes pāri `{v:1, width, height, projection, pairs:[{px, py, lat, lng}]}` | Misija, VK2, V2 PR 44 | Kalibrēšanas zars; Studio pēc 1. posma |

Dzinējā jau ir `projectsFromV2`, kas V2 punktus pārvērš kartes projektos un atdod arī to, kas gaida failu (`waiting`) vai neietilpst shēmā (`unmapped`). Studio to vēl neizsauc.

Piesaistes papildinājums (`checks`, `targetM`) un karte tikai ar mērogu: [ROUTEMAP-CALIBRATION.md](ROUTEMAP-CALIBRATION.md#4-dati), priekšlikums.

### Skaita robežas

| Kas | Robeža | Kur |
|---|---|---|
| Punkti projektā | 500 | dzinējs, `apps/map/model.js` |
| Maršruti projektā | 50 | turpat |
| Posmi maršrutā | 60 | dzinējs, Studio, serveris |
| Posmi vienā kartītē | 30 | `apps/map/handoff.js`, jo tik pieņem RouteWrite |

Garāku maršrutu kartītei nenogriež klusi: piedāvā sadalīt vairākās kartītēs. RouteGo lietos pilno maršrutu.

## 2. Priekšlikumi jaunajiem moduļiem

Piemēri nāk no īpašnieka attīstības plāna. Tie nav importa faili.

**Saskaņojams:** glabātie karšu objekti lieto `schema` un `v`, maršruta nodošana `route-exchange` lieto `version` un `kind`, un plāna piemēri tāpat. Pirms pirmā jaunā formāta jāizvēlas viens pieraksts; ieteikums ir `schema` un `v` visam, ko glabā.

| Objekts | Pagaidu nosaukums | Saista | Lasa |
|---|---|---|---|
| Distance | `go.course` | Publicētu karti, maršrutu, pieturas, secību, atzīmes veidu, sodus | RouteGo (vadītāja un dalībnieka kopija) |
| Distances pietura | `stops[]` | `stopId` ↔ `pointId`; viens KP var būt vairākas pieturas | RouteGo |
| Darbība pie KP | `action.task` | Uzdevuma ID, versiju, veidu, mēģinājumus, vērtēšanu | RouteAction caur RouteGo vai RouteLab |
| Treniņa uzdevums | `lab.exercise` | Tēmu, ģeneratora versiju, faktiski ģenerētos datus, rīkus | RouteLab, RouteDemo |
| Distances rezultāts | `go.result` | Aktivitāti, grupu, mēģinājumu, apmeklējumus, atbildes | RouteMaster |
| Treniņa rezultāts | `lab.result` | Aktivitāti, grupu, mēģinājumu, visas atbildes | RouteMaster, ja darbs piešķirts |
| Mācību tēma | `topicId` | Materiālus un ģeneratorus | RouteDemo, RouteLab |
| Mācību materiāls | `learning.material` | Tēmu, daļas, ģeneratoru, skatus | RouteDemo, RouteLab |

### Distance un rezultāts

```json
{
  "kind": "go.course", "version": 1, "courseId": "C7", "revision": 2,
  "map": {"projectId": "M1", "publishedMapId": "P3", "routeId": "R1"},
  "mode": "order",
  "stops": [
    {"stopId": "s", "pointId": "start", "role": "start"},
    {"stopId": "v1", "pointId": "kp1", "method": "qr"},
    {"stopId": "v2", "pointId": "kp2", "method": "qr", "action": {"id": "a1", "revision": 1}},
    {"stopId": "f", "pointId": "finish", "role": "finish"}
  ]
}
```

```json
{
  "kind": "go.result", "version": 1,
  "activity": "A1", "group": "G1", "task": "T1", "pid": "P0001", "attempt": "try001",
  "courseId": "C7", "revision": 2, "publishedMapId": "P3",
  "visits": [
    {"stopId": "v1", "elapsedSec": 245, "method": "qr"},
    {"stopId": "v2", "elapsedSec": 502, "method": "qr"}
  ],
  "actions": [{"stopId": "v2", "id": "a1", "revision": 1, "try": 1, "answer": "4"}],
  "finishSec": 690
}
```

- Apmeklējumu nosaka mēģinājums un pietura; atbildi vēl arī darbības ID un kārtas numurs. Pārlāde nerada jaunu apmeklējumu.
- Ierašanās un uzdevuma vērtējums ir atsevišķi. Rezerves kods rezultātā redzams kā cita metode.
- Punktu nosaukumi un pareizās atbildes paliek vadītāja kopijā.

### Darbība

```json
{
  "kind": "action.task", "version": 1, "id": "a1", "revision": 1,
  "type": "number", "prompt": "Cik balstu ir tiltam?",
  "required": true, "maxAttempts": 1, "gradeAt": "instructor"
}
```

### Treniņš

```json
{
  "kind": "lab.exercise", "version": 1, "id": "L1", "revision": 1,
  "topic": "scale", "generatorVersion": 1,
  "given": {"scaleDenominator": 25000, "lengthMm": 36},
  "expectedUnit": "m", "tools": ["ruler"], "mode": "practice"
}
```

```json
{
  "kind": "lab.result", "version": 1,
  "activity": "A1", "group": "G1", "task": "T2", "pid": "P0001", "attempt": "try002",
  "exerciseId": "L1", "revision": 1,
  "answers": [{"try": 1, "value": 850, "unit": "m"}, {"try": 2, "value": 900, "unit": "m"}]
}
```

Pārbaude: 36 × 25 000 / 1 000 = 900 m; pirmā atbilde kļūdās par 50 m, otrā par 0 m. Glabā abas, lai redzētu progresu.

Leņķiem: starpību mēra pa īsāko loku (359° un 1° atšķiras par 2°), un direkcijas leņķi pret režģa ziemeļiem nejauc ar azimutu.

### Materiāls

```json
{
  "kind": "learning.material", "version": 1,
  "id": "scale-distance", "revision": 1, "topicId": "scale",
  "title": "Mērogs un attālumi",
  "parts": ["theory", "visual-example", "calculator", "exercise"],
  "generator": {"id": "scale-length", "version": 1},
  "views": ["demo", "lab"]
}
```

Papildus ieteikts lauks par izcelsmi un tiesībām (avota fails, commit, attēlu tiesību stāvoklis), lai to nezaudētu pārnešanā.

## 3. Saņemšana RouteMaster

- Go un Lab rezultātam pievieno jaunu apstrādi `apps/master/intake.js` (`parse`, `match`, `accept`). Tagad tur ir viena: kartītes `#submit=`.
- `ack` serverim sūta tikai pēc saglabāšanas.
- **Skaitītājs.** Izvēlnē un pārskatā «saņemti darbi» ir tieši tik, cik rāda lapa «Rezultāti»: kartīšu darbi aktīvajās aktivitātēs un citu moduļu rezultāti. Moduļa rindu pievieno `RESULT_MODULES` failā `apps/master/entry.js`: funkcija dod vienu ierakstu `{activity}` katram saņemtajam rezultātam (`null`, ja aktivitātes nav). RouteGo lasa `routeGoMaster.store`, RouteLab `routeLabMaster.tasks()` un `results(id)`; modulis, kura būvē nav vai kura datus nevar nolasīt, skaitās nulle. Arhivētas aktivitātes neskaita. Tests: `tests/master-counts.cjs`.
- Serveris V12 vērtē tikai kartītes laukus. Jaunam veidam sākumā vērtē vadītāja ierīcē; servera vērtēšanai vajag jaunu `Code.gs` versiju.
- Rezultātu lapā katram veidam ir savs bloks; esošās kartītes nemainās.
