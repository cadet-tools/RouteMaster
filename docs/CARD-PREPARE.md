# RouteCards: sagatavošanas soļi, vērtēšanas apstiprināšana un izpildes veids

Izmēģinājuma 32 punktu 5., 6., 7. un 8. punkts. Kods: `apps/tools/prepare-flow.js` (soļi, apstiprināšana, pogas), `toolGivePanel` un `qrPage` ietvars `apps/tools/workspace.js` (izpildes veida izvēle). `baseline/` nav mainīts.

## Soļi
Maršruta kartīte → Vērtēšana un laiks → Uzdevumu sākšana → Aktivitāte un grupa → Publicēšana. Josla rāda pašreizējo soli, izdarītos soļus un to, kas vēl jādara. Publicētai vai beigtai nodarbībai joslas nav.

## Vērtēšanas apstiprināšana
- `record.gradingChecked` ir īsa atslēga no vērtēšanas iestatījumiem (`toolGradingKey`): punkti, pielaides (arī atsevišķa posma), vērtējuma skala, lauku statuss, savas kolonnas, limiti, godīgas izpildes uzraudzība, dalībnieka rīki. Atslēgā nav atbilžu, laika, vadītāju, kartītes, punktu un kolonnu nosaukumu.
- Pirmoreiz ievadot atbildi iepriekš tukšā kolonnā, kolonnu sāk vērtēt, tāpēc vērtēšana jāapstiprina no jauna.
- `toolCardReady(record)`: gatava, ja atslēga sakrīt ar šīs kartītes vai kādas tās nodarbības apstiprināto, vai ja kartīte ar tiem pašiem iestatījumiem jau reiz publicēta (vecās kartītes). Publicētu nodarbību un pārkārtojumu neaptur. Kopija apstiprinājumu manto.
- `toolRequireGrading(record)`: ja nav gatava, atver vērtēšanas lapu ar paskaidrojumu.
- Aiztur pogas «Sākt», «Publicēt», «Sākt laiku», «Dot šai grupai» un «Jauna aktivitāte». Funkcija `publish()` pati nav bloķēta: tā ir saskarnes kārtība, nevis drošības robeža.
- Datu shēma, uzdevuma formāts, QR un serveris nemainās; vecāka versija lauku ignorē.

## «Uz uzdevumu sākšanu»
Agrāk poga nepublicētu nodarbību publicēja uzreiz. Tagad tā tikai atver lapu, un publicē «Sākt» grupas rindā, kur redzams izpildes veids, kartes veids un RouteMaster aktivitāte.

## Izpildes veids un kartes veids
- Kartes veids: `record.mapUse.mode`, izvēlas «Vērtēšana un laiks» vai «Uzdevumu sākšana» pie katras vēl nepublicētas grupas (`map-choice.js`). RouteMap kartītei iepriekš nekas nav atzīmēts; kamēr nav izvēlēts, «Sākt» neko nepublicē un parāda izvēli, un arī `publish()` atsaka. Kartītes izvēle aizpilda gaidošās grupas bez izvēles, grupas izvēle aizpilda tukšu kartīti; citu grupu izvēli nemaina. Izpildes veids: tikai aktivitātes `activity.remote`; kartītē to nedublē.
- Jaunai grupai vispirms jāizvēlas «Klātienē» vai «Attālināti»; iepriekš nekas nav atzīmēts, ja vien lapa nav atvērta no aktivitātes. Pēc izvēles redzamas tikai šāda veida aktivitātes.
- Jauna aktivitāte: `../?card=<id>&mode=person|remote#activities`; jauna grupa esošajā: `#activities/<id>`.
- Ātrā klātienes grupa bez aktivitātes un «Publicēt klātienei bez grupas» ir saglabātas zem «Klātienē» aizvērtā blokā ar paskaidrojumu.

## Testi
`tests/card-prepare.cjs` (soļi, apstiprināšana, pogas, seši izmēri gaiši un tumši, angļu valoda), `tests/activity-modes.cjs` (sešas kombinācijas). `tests/start-group.cjs` ir kopīgs palīgs pārējām plūsmām.
