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

Īstenots `apps/learning-content/exercises.js` (`routeExercises`, bez saskarnes, strādā arī Node). Papildu lauki, kas esošos nemaina: `generator` (kurš no tēmas ģeneratoriem) un `seed` (ar to pašu ģeneratoru, versiju un sēklu sanāk tas pats uzdevums). `create(id, seed, { mode })` izveido ierakstu, `answer`, `check`, `prompt`, `hint`, `explain` un `options` strādā ar saglabātu ierakstu. Mainot ģeneratoru, palielina `generatorVersion`; nepazīstamu versiju atsakās rēķināt ar kļūdu `version`.

| Ģenerators | Tēma | `given` | Atbilde un pielaide |
|---|---|---|---|
| `scale-length` | `scale` | `scaleDenominator`, `lengthMm` | metri, 0,1 m |
| `azimuth-object` | `azimuth` | `azimuth`, `object` | grādi, 3° |
| `azimuth-find` | `azimuth` | `azimuth`, mērķi | mērķa numurs |
| `grid-bearing-measure` | `grid-bearing` | `from`, `to` | grādi, 2° |
| `north-convert` | `grid-bearing` | `value`, `from`, `to`, `convergence`, `declination` | grādi, 0,05° |
| `coordinates-read` | `coordinates` | `point` | `{ e, n }`, 25 m |
| `symbol-name` (versija 3) | `topo-symbols` | `system`, `systemVersion`, `symbol`, `choices` no [apzīmējumu bibliotēkas](LEARNING-SYMBOLS.md) | varianta numurs |
| `contour-height` | `topo-maps` | `label`, `step`, `lines`, `kind` | metri, precīzi |

Pielaides tabulā ir tikai **sākotnējais noklusējums** (īpašnieka lēmums 2026-12-29). Vadītājs drīkst noteikt savu: `create(…, { tolerance })` to ieraksta uzdevumā kā neobligātu lauku `tolerance`, un `check`, `key` un `explain` pieņem `{ tolerance }`. Secība: padotā vērtība, uzdevumā ierakstītā, ģeneratora noklusējums (`generators[id].tolerance`; skaitlis, `null` vai funkcija no `given`). Nederīga vērtība ir kļūda `tolerance`. Neobligātais `params` (`level`, `scales`, `system`, `version`, `categories`) maina uzdevumu un tāpēc ir ierakstā.

**Drošība:** no `given` atbildi var izrēķināt. Brīvam treniņam un demonstrācijai tas der, bet piešķirtam un vērtētam darbam `given` dalībniekam nesūta: RouteLab tādam uzdevumam vajag attēlu vai kartes versiju bez atbildes, un vērtē vadītājs vai serveris. RouteDemo piemēri nekad netiek saglabāti kā `lab.result`.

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
- Serveris V12 vērtē tikai kartītes laukus. Jaunam veidam sākumā vērtē vadītāja ierīcē; servera vērtēšanai vajag jaunu `Code.gs` versiju.
- Rezultātu lapā katram veidam ir savs bloks; esošās kartītes nemainās.

## 4. RouteTools, RouteDemo un mācību bibliotēkas ieraksti ierīcē

Visi ir ar `v: 1`, tikai šajā ierīcē, bez dalībnieku datiem un bez Drive sinhronizācijas.

| Ieraksts | Kas tajā ir |
|---|---|
| `route-suite:v1:tools:ui` | Virsma, režģis, mērogs, instrumentu stāvoklis un skats katrai virsmai |
| `route-suite:v1:tools:look` | Instrumentu izskats (caurspīdīgums, krāsas, skalas veids), tikai ar dzinēju, kam ir izskata panelis |
| `route-suite:v1:demo:ui` | Kura karte atvērta (`sheet`, `studio` ar id un versiju, `file` ar lapu), kalkulators |
| `route-suite:v1:demo:*` | Tāfeles stāvoklis: rīks, bloķējumi, doks, pogu izmērs, skats, punkti, plāns |
| IndexedDB `route-demo-files` | Viens pēdējais atvērtais attēls vai PDF |
| `route-suite:v1:learning:progress` | Labākais pašpārbaudes rezultāts katrai tēmai |

RouteDemo saites: `routedemo/#topic=<topicId>` atver tēmu, `routedemo/#karte=…` tiešsaistes kartes vietu; `learning/?topic=<id>&part=theory|demo|examples|practice|test&embed=1` rāda tēmu bez galvenes (tā to iegulda RouteDemo un var iegult RouteLab); `routetools/#tool=<id>` un `#calc=<id>` atver instrumentu vai kalkulatoru.

## 5. RouteLab ieraksti

Izstrādāts zarā `claude/project-thread-vvah3j`; formāti ir **priekšlikums**, līdz pieņem `L8`. Loģika: `apps/lab/model.js`.

| Ieraksts | Kur | Saturs |
|---|---|---|
| `lab.exercise` | sesijā un rezultātā | kā 2. sadaļā; klāt neobligāts `params` (`level`, `scales`, `sim`, `area`): sēkla, versija un `params` kopā dod to pašu uzdevumu |
| `lab.task` | saite `#lab=` vai datne `.routelab` | `id`, `revision`, `title`, `rules` (arī `symbols {system, version, categories, mark}`; `mark` ir Studio komplekta satura kontrolzīme), `rulesId` (noteikumu kontrolsumma), `activity`, `group`, `from`, `until`, `ek` (publiskā atslēga), `access`, `ib` (RouteMaster iesūtnes numurs), `next` (RouteWrite saites daļa `#task=`, `#c=` vai `?c=`); kontrolētam darbam `sheets[]`; darbam Studio kartē `area.src` (attēls) |
| `rules.area` | `lab.task` | Studio kartes apgabals: `id` (attēla SHA-256), `e`, `n` (kreisais apakšējais stūris LKS-92, m), `w`, `h`, `mapScale`, `name`, `credit`. Attēls ir vērsts pret režģa ziemeļiem; ja tā kontrolsumma nesakrīt, darbu neatver |
| `sheets[]` | tikai kontrolētā darbā | `prompt` un `options` LV un EN, `unit`, `tools`, `spec` (tikai ievades veids), `picture`; atbilžu, sēklas, `given`, pielaižu, punktu, grūtības un kartes vietas nav. `rules` šādā datnē satur tikai norises noteikumus (`publicRules`) |
| `lab.result` | šifrēts `lab=1&submit=<kods>` | `id`, `task`, `revision`, `rulesId`, `activity`, `group`, `person {id, name}`, `attempt`, laiki, `answers[]` ar visiem mēģinājumiem, instrumentiem, noteicēja mērogu un padomiem; ierīces vērtējuma nav |
| `lab.summary` | saite `#summary=` | tikai vadītāja atļautais: punkti un, ja atļauts, katra uzdevuma stāvoklis; pareizo atbilžu nav |
| `lab.access` | saite `#access=` | piekļuves paraugs: tēmas, dienas, sākums, beigas, atsaukums |

Atšķirība no agrākā `lab.result` parauga: viens rezultāts ir viss darba mēģinājums, nevis viens uzdevums. Dubultu saņemšanu atpazīst pēc satura kontrolsummas; tas pats mēģinājums ar citu saturu paliek blakus, un izlemj vadītājs.

| Krātuve (`route-suite:v1:`) | Kas | Kopija un Drive |
|---|---|---|
| `lab:session:<id>`, `lab:task:<id>`, `lab:people`, `lab:access`, `lab:ui` | dalībnieka dati | nē, paliek ierīcē; ir lejupielāde |
| `lab-lead:task:<id>` | izdots darbs, privātā atslēga, kontrolēta darba atbildes | jā, nemainās |
| `lab-lead:results:<id>` | saņemtie rezultāti; `serverAt` ir laiks, kad darbu saņēma serveris | jā, abu ierīču rezultāti paliek |
| `lab-lead:profiles`, `lab-lead:desk` | profili, piekļuves kodi | jā, pēc ID |
| IndexedDB `route-lab` | uzdevumu attēli: `area:<id>`, `sheet:<darbs>:<n>` | nē; vadītājs datni sagatavo ierīcē, kurā darbu izveidoja |
