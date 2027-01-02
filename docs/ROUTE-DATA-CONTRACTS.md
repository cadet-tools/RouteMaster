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
| `mp.n` | uzdevums | `grid` vai `geographic`: vadītāja noteikta kartes augšpuse; nav lauka: izvēlas dalībnieks |
| `route-suite:v1:map-setups` | sinhronizējas | `{v: 1, readers: [], presets: []}`: savi noteicēji un profili, rezerves kopijā un Drive. Apvieno pa vienumiem; divus dažādus profilus ar vienu numuru patur abus |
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
| Distance (**ieviests**) | `go.course` | Publicētu karti, maršrutu, pieturas, secību, atzīmes veidu, sodus | RouteGo (vadītāja un dalībnieka kopija) |
| Distances pietura | `stops[]` | `stopId` ↔ `pointId`; viens KP var būt vairākas pieturas | RouteGo |
| Darbība pie KP | `action.task` | Uzdevuma ID, versiju, veidu, mēģinājumus, vērtēšanu | RouteAction caur RouteGo vai RouteLab |
| Treniņa uzdevums | `lab.exercise` | Tēmu, ģeneratora versiju, faktiski ģenerētos datus, rīkus | RouteLab, RouteDemo |
| Distances rezultāts (**ieviests**) | `go.result` | Aktivitāti, grupu, mēģinājumu, apmeklējumus, atbildes | RouteMaster |
| Treniņa rezultāts | `lab.result` | Aktivitāti, grupu, mēģinājumu, visas atbildes | RouteMaster, ja darbs piešķirts |
| Mācību tēma | `topicId` | Materiālus un ģeneratorus | RouteDemo, RouteLab |
| Mācību materiāls | `learning.material` | Tēmu, daļas, ģeneratoru, skatus | RouteDemo, RouteLab |

### RouteGo: ieviests zarā, gaida L8 apstiprinājumu

Kods un pārbaude: `apps/go/model.js`, `apps/go/store.js`; paraugi ar pārbaudi: `tests/go-model.cjs`. Glabāšanai un paketēm ir viens pieraksts `schema` un `v`. Nezināms lauks ir kļūda; jaunāku `v` neatver un nedzēš.

| `schema` | Atslēga vai ceļš | Saturs | Kas redz |
|---|---|---|---|
| `go.course` | `route-suite:v1:go-course:<id>` | Maināma distance: karte, noteikumi, pieturas, KP kodi | Vadītājs |
| `go.issue` | `route-suite:v1:go-issue:<id>` | Izdota versija: distances kopija, aktivitāte un grupa, atslēga, dalībnieka uzdevums. Mainās tikai `closed` | Vadītājs |
| `go.preset` | `route-suite:v1:go-preset:<id>` | Nosaukta noteikumu sagatave bez starta laika | Vadītājs |
| `go.results` | `route-suite:v1:go-results:<id>` | Šīs versijas rezultāti un izvietošanas stāvoklis | Vadītājs |
| `go.task` | saite `#go=1&task=` vai īsais kods | Tikai nosaukti lauki, sk. zemāk | Dalībnieks |
| `go.place` | saite `#go=1&place=` | KP apraksti, marķējums dabā, vadītāja piezīmes, kodu nospiedumi | Izvietotājs |
| `go.placed` | šifrēti `#go=1&submit=` | Kuri KP izlikti un vai zīme pārbaudīta | Izvietotājs → vadītājs |
| `go.result` | šifrēti `#go=1&submit=`, QR (`RCS1:` daļas) vai iesūtne | Atzīmes un laiks, bez punktiem | Dalībnieks → vadītājs |
| – | `routemaster:routego:v1:run:<uzdevums>`, `…:place:<uzdevums>` | Sākts darbs ierīcē | Šī ierīce |

```json
{
  "schema": "go.course", "v": 1, "id": "go-1a2b", "name": "Meža aplis", "note": "", "status": "active", "revision": 3,
  "created": "2026-12-28T08:00:00.000Z", "updated": "2026-12-28T09:00:00.000Z", "copiedFrom": null,
  "map": {"projectId": "map-1", "publishedMapId": "pub-3", "routeId": "rt-1"},
  "rules": {"mode": "order", "check": "qr", "radiusM": 30, "accuracyM": 15, "durationMin": 60, "limitMin": 0, "penalty": 1, "dqMin": 0,
    "who": "person", "startBy": "button", "finishBy": "code", "map": "paper", "tools": [],
    "showNames": true, "showLegend": true, "showRoute": true, "showPosition": false, "showPoints": true, "showClock": true, "showResult": "full", "rank": "points",
    "codeOk": true, "wrongOrder": "block", "orderPenalty": 0, "earlyFinish": true, "attempts": 0, "openFrom": 0, "openTo": 0,
    "graceMin": 0, "penaltyEach": 1, "missPenalty": 0, "dqMissing": 0},
  "stops": [
    {"stopId": "s1", "pointId": "p-start", "role": "start", "points": 0, "note": "", "action": null},
    {"stopId": "s2", "pointId": "p-1", "role": "control", "points": 1, "note": "Aiz akmens", "action": null, "check": "", "radiusM": 0, "must": false},
    {"stopId": "s3", "pointId": "p-fin", "role": "finish", "points": 0, "note": "", "action": null}
  ],
  "secrets": {"p-1": {"token": "14 zīmes QR kodam", "code": "6 zīmes"}}
}
```

```json
{
  "schema": "go.result", "v": 1, "task": "gi-9f8e", "courseId": "go-1a2b", "attempt": "try-77aa", "pid": "K7M2P",
  "name": "Testa Dalībnieks", "members": [], "started": 1798444800000, "finishSec": 690,
  "visits": [
    {"stopId": "s1", "elapsedSec": 0, "method": "button"},
    {"stopId": "s2", "elapsedSec": 245, "method": "gps", "distanceM": 12, "accuracyM": 8}
  ],
  "actions": [], "events": [{"t": 260, "k": "duplicate", "p": 1}], "closed": 1798445490000
}
```

- `mode`: `order`, `free`, `score`. `check`: `qr`, `gps`, `any`. `method`: `qr`, `code`, `gps`, `button`. QR un koda atzīmei ir `proof`, ko pārbauda vadītāja ierīce.
- Ja noteikuma vai pieturas lauka nav, tas nozīmē `BASE` vērtību failā `apps/go/model.js`; tās nedrīkst mainīt. Uzdevuma saitē ir tikai lauki, kas no tām atšķiras. Pieturas `check` `""` un `radiusM` 0 nozīmē distances kopējo.
- `limitMin` 0 nozīmē to pašu, kas `durationMin`; `dqMin` 0 nozīmē bez diskvalifikācijas.
- `actions` ieraksts: `{stopId, id, revision, try, elapsedSec, status: "open" | "answered" | "skipped", answer}`. RouteGo lapā tukšs; aizpilda RoutePlay.
- Rezultātu atpazīst pēc `attempt`. Tas pats saturs vēlreiz neko nemaina; cits saturs ar to pašu `attempt` paliek `other`, un to izskata vadītājs.
- Gala apstiprinājums ir RouteMaster kopīgajā `final` ar atslēgu `aktivitāte:grupa:versija:rezultāts:redakcija`.

**Dalībnieka uzdevumā (`go.task`) ir:** distances nosaukums un apraksts, noteikumi, pieturu secība un vērtības, publiskā atslēga, kodu nospiedumi, kartes atsauce; nosaukumi un apraksti tikai tad, ja vadītājs tos atļauj; koordinātas tikai GPS distancei. **Nav:** kodu, marķējuma dabā, piezīmju, privātās atslēgas, aktivitātes, grupas vai citu dalībnieku datu.

**Drive un kopija:** četras `route-suite:v1:go-*` atslēgas. `go-issue` ir nemainīga; `go-results` apvieno pa rezultātiem un KP; ja vienu distanci mainīja abās ierīcēs, jautā vadītājam.

### RouteGo un RoutePlay: `v` 2 (zarā, gaida īpašnieka apstiprinājumu)

Tie paši `go.*` ieraksti ar papildu laukiem. `v` 2 raksta tikai tad, ja kāda jaunā iespēja lietota; citādi ieraksts ir baits baitā agrākais `v` 1 (`seal` failā `apps/go/model.js`). Agrākā programma `v` 2 neatver un pasaka, ka vajag jaunāku versiju; `v` 1 lasa abas.

| Ieraksts | Jaunie lauki |
|---|---|
| `go.course.rules`, `go.preset.rules`, `go.task.r` | `sensorCompass`, `showNext`, `showVisited`, `mapTurn`, `autoGps`, `sound`, `vibrate` (noklusējums `true`), `latePenalty` (1), `declination` (0; grādi uz austrumiem), `mapScale` (0: kā Studio kartei), `reader` (`""`, `manual`, `fixed:25000`, `list:25000,50000`), `north` (`""`: izvēlas dalībnieks, `grid`, `geographic`), `calc` ([]). `tools` drīkst būt arī jauni dzinēja instrumenti; tad ieraksts ir `v` 2 |
| `go.course.stops[]` | `neutralMin` (0), `byMin` (0), `action.must` |
| `go.task` | `nt` {pietura: neitrālās minūtes}, `lt` {pietura: termiņš}, `ac` {pietura: [uzdevums, redakcija, obligāts 0/1]}, `mp.i` [distances punkts → kartes punkts, −1 nav], `mp.r` {`m`, `a`}: koordinātu noteicēja mēroga noteikums no `reader`, tāds pats kā RouteCards kartītei. Pietura ir kārtas numurs `s` |
| `go.issue` | `link` {`url`, `key`}: šifrētā kartes faila vieta; `url` drīkst būt tukšs |
| `go.result` | `visits[].auto`, `actions[].startedSec`, `events[]` ar `k: "time"` un `d` (servera un telefona laika starpība sekundēs). Notikums `k: "clock"` (telefona pulkstenis pagriezts atpakaļ) der arī `v` 1 |
| `go.results.results[]` | `review` {`stopId`: punkti}: vadītāja vērtējums darbībai |
| `go.placed.placed` | `got`: kad zīme savākta |

- **Neitrālais laiks** ir no pieturas atzīmes līdz nākamajai atzīmei, bet ne vairāk par `neutralMin`. To rēķina no atzīmēm; dalībnieks pulksteni apturēt nevar. Atļauto laiku, kavējumu un termiņus mēra pēc neto laika.
- **Uzdevuma mērogs** `mp.s` ir skaitlis, pēc kura mēra instrumenti: distances `mapScale`, citādi Studio kartes `view.taskScale`, dalībnieka drukas mērogs vai 25 000; simulētam režģim tikai tā mērogs. Izdotajā versijā tas ir ierakstīts un vairs nemainās. Agrāk izdotās distances paliek ar 25 000.
- **GPS atzīme** ar `auto: true` ir pievienota pati (`rules.autoGps`). Ja lauka nav, atzīmi apstiprināja dalībnieks. `autoGps` noklusējums ir `false`.
- **Starta saite ar karti:** `#go=1&task=…&map=<base64url JSON [url, atslēga]>`. Fails ir AES-GCM (12 baitu IV sākumā) no `map.participant-file`; pēc atšifrēšanas to pārbauda `routeTaskMap.accept` pret `mp.h`.
- **Iesākts darbs** ir tajā pašā `routemaster:routego:v1:run:<uzdevums>`; `ui: "play"` nozīmē, ka to turpina RoutePlay.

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
- **Skaitītājs.** Izvēlnē un pārskatā «saņemti darbi» ir tieši tik, cik rāda lapa «Rezultāti»: kartīšu darbi aktīvajās aktivitātēs un citu moduļu rezultāti. Moduļa rindu pievieno `RESULT_MODULES` failā `apps/master/entry.js`: funkcija dod vienu ierakstu `{activity}` katram saņemtajam rezultātam (`null`, ja aktivitātes nav). RouteGo lasa `routeGoMaster.store`, RouteLab `routeLabMaster.tasks()` un `results(id)`; modulis, kura būvē nav vai kura datus nevar nolasīt, skaitās nulle. Arhivētas aktivitātes neskaita. Tests: `tests/master-counts.cjs`.
- Serveris V12 vērtē tikai kartītes laukus. Jaunam veidam sākumā vērtē vadītāja ierīcē; servera vērtēšanai vajag jaunu `Code.gs` versiju.
- Rezultātu lapā katram veidam ir savs bloks; esošās kartītes nemainās.

## 4. RouteTools, RouteDemo un mācību bibliotēkas ieraksti ierīcē

Visi ir ar `v: 1`, tikai šajā ierīcē, bez dalībnieku datiem un bez Drive sinhronizācijas.

| Ieraksts | Kas tajā ir |
|---|---|
| `route-suite:v1:tools:ui` | Virsma, režģis, režģa solis, mērogs, instrumentu stāvoklis (`reader`, ja lietotājs izvēlējies noteicēju) un skats katrai virsmai |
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
| `rules.north` | `lab.task` | `grid` vai `geographic`; lauks ir tikai tad, ja vadītājs to noteicis, tāpēc agrāku darbu `rulesId` nemainās |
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
