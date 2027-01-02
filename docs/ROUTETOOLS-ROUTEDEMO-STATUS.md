# RouteTools un RouteDemo: kur apstājāmies

Šo lapu atjauno kopā ar katru saglabāto soli. Ar to un [AGENTS.md](../AGENTS.md) pietiek, lai turpinātu bez vecajām sarunām.

**Atjaunots:** 2026-12-30. **Posms:** T1–T2 un D1–D7 izstrādāti un ir testa vidē ar dzinēju 0.32.0; ar 0.42.0 abi moduļi ir kopīgajā integrācijas būvē (sadaļa «Kopīgā būve»); praktiskā aprobācija vēl nav bijusi. Nekas nav publicēts. Pēdējais koda commit, testi un nākamais solis: `handover/route-tools-demo.json`; pārņemšanas kārtība: [HANDOVER.md](HANDOVER.md). Funkciju salīdzinājums ar V1 un V2: [audits](ROUTETOOLS-ROUTEDEMO-AUDIT.md).

## 1. Kur ir darbs

| Repozitorijs | Zars | Bāze | Kas tur ir |
|---|---|---|---|
| `RouteMaster` (publisks) | `claude/project-thread-8yfqub` | `a939561` (Studio testa zars `claude/project-thread-yow1nj`, 5.19.503) | Jaunrakstīts kods, integrācija, dokumentācija |
| `virtual-compass-v2` (privāts) | `claude/project-thread-8yfqub` | `b1b03a6` (dzinēja zars `claude/project-thread-j83w82`) | RouteDemo tāfeles paka no V2 koda |

**Fiksētā versija:** dzinējs **0.32.0** (`engine.lock.json`, nav mainīts) un tāfeles paka `demo.lock.json` (tilts 1). Testa vidē izvietoto commit rāda `versija.json`.

**Uzmanību: V2 zara galotne jau ir ar 0.41.1**, bet RouteMaster lieto iepriekšējo pāri. No kura V2 commit ko būvē:

| Kam | V2 commit | Nospiedums |
|---|---|---|
| Tagadējais `engine.js` 0.32.0 | `b1b03a6` | `9654a270…` (`engine.lock.json`) |
| Tagadējā tāfeles paka | `a46f9ce` | `b580bd8c…` (`demo.lock.json`) |
| Pārejas `engine.js` 0.42.0 un paka | `node v2/scripts/engine-trial.mjs 7767c94 <jauna mape>` no zara galotnes | `f2a714bd…` un `cf2dff40…` (no `f02f8d8`: `b92c50a2…`) |

Pirmās divas rindas pārbaudītas 2026-12-30 tukšā mapē tikai no GitHub: nospiedumi sakrīt.

Testa adrese: <https://routedemo-tests.cadet-latvia.workers.dev> ([TEST-ENV.md](TEST-ENV.md#routetools-un-routedemo-adrese)), tā pati piekļuves frāze.

## 2. Robežas

- Raksta tikai abos zaros augstāk. `main`, Studio un RouteGo zarus neaiztiek, neapvieno un neizmanto force push.
- Izvieto tikai atļauto izolēto testa vidi (viens Worker, viena privāta krātuve). Publiskā vide, Studio, RouteGo un V2 testa vide, `route-map-engine` krātuve netiek mainīta.
- **Īpašnieka atļaujas 2026-12-28:** viens Worker `routedemo-tests` ar `routedemo-env.yml`; V2 darba zarā `route-demo-pack.yml` ar privāto krātuvi `route-demo-pack`. Citai videi, krātuvei vai darbplūsmai vajag jaunu atļauju.
- Privātais V2 un dzinēja kods, to būves un avota kartes publiskajā repozitorijā nenonāk.
- PR 95 (`main`) vadlīnijas ir izlasītas un ievērotas, bet zarā nav iepludinātas.

## 3. Paveiktais

| Posms | Kur | Automātiski | Praktiski |
|---|---|---|---|
| T1, T2 RouteTools: instrumenti, bloķēšana, mērīšana, 10 kalkulatori | `apps/route-tools`, `apps/family/module-shell.*` | jā | nē |
| D1 V2 tāfele | privātais `v2/route/`, `apps/demo` | jā | nē |
| D2 Studio kartes un versijas, savs attēls un PDF, simulētais režģis, atjaunošana | `apps/demo` | jā | nē |
| D3 mērogs un azimuts; D4 četras jaunās tēmas | `apps/learning-content` | jā (kamera nē) | nē |
| D5 RouteLab saskarne: 8 ģeneratori, `lab.exercise` | `exercises.js`, [līgumi](ROUTE-DATA-CONTRACTS.md) | jā | – |
| D6 ceļvedis (9 scenāriji) | `apps/guide` | jā | nē |
| Apstiprinātās ikonas A, abi moduļi rīku izvēlnē, instalēšana kā lietotnei | `apps/family/brand-assets`, būve | jā | nē |
| D7 testa vide un instrukcija | `test-env/demo`, abas darbplūsmas | jā | nē |

V2 funkciju salīdzinājums pa rindām: [ROUTEDEMO-ROUTETOOLS.md, 2. sadaļa](ROUTEDEMO-ROUTETOOLS.md#2-v2-tāfeles-funkcijas-pilnais-pārbaudes-saraksts); V2 aizstāšana: tā paša dokumenta 6. sadaļa. Materiāli un to avoti: [LEARNING-MATERIALS.md](LEARNING-MATERIALS.md).

## 4. Nav izdarīts

- RouteLab lapa un rezultāts, RouteGo iegulšana: citu moduļu darbs, saskarnes ir gatavas.

## Gatavība noslēdzošajai aprobācijai (2027-01-02)

**Pārņemts viss.** `integration/2027-01` (`9623f0e`) satur visus mūsu koda commit, arī `444db61` un `5020154`; V2 zarā nepārņemtu commit nav. Atšķiras tikai dokumenti pēc `3cc0391`, kuros `git merge` dod konfliktu vienīgi `WORK-LOG.md`.

**Standarts V1.2** ([teksts un tabula 13a](https://github.com/cadet-tools/RouteMaster/blob/integration/2027-01/docs/ACCOUNTS-LICENSING.md)), pārbaudīts vietējā kopīgajā būvē `248dfcc` ar ieslēgtām licencēm un imitētu Google:

| Prasība | Stāvoklis |
|---|---|
| S13 dalībnieks bez konta un licences | STRĀDĀ: RouteLab dalībnieka lapa un mācību tēmas atveras, licenču serverim nejautā |
| RouteTools, RouteDemo bez konta | Atveras un strādā; tā ir pašreizējā būve, īpašnieka lēmuma par RouteDemo vēl nav (ACC-RT-04) |
| S11 demonstrācija | STRĀDĀ: redz tikai izdomāto karti, īstajā krātuvē neraksta |
| S04 konta maiņa | Studio kartes otram kontam nav redzamas. Atlikušais: ACC-RT-01, ACC-RT-02 |
| S12 beta moduļi | Atlikušais: ACC-RT-03 |

**Atlikušās neatbilstības.** Licencēšanu un `test-env` maina Studio, tāpēc šeit tikai fiksētas:

| ID | Kas | Ieteikums |
|---|---|---|
| ACC-RT-01 | Pēc izrakstīšanās RouteTools un RouteDemo bez konta rāda un atver iepriekšējā konta Studio kartes (kopiju; pašu karti nemaina) | Šīs divas lapas rāda Studio kartes tikai tad, ja darbs pieder pieslēgtajam kontam (`routeLicence.inside()`) |
| ACC-RT-02 | Pēc konta maiņas RouteDemo otram kontam atver pirmā konta pēdējo attēlu vai PDF un tāfeles stāvokli. Datubāze `route-demo-files` un ieraksti `route-suite:v1:demo:*`, `tools:*` nav konta datu sarakstā (`apps/licence/card.js`, `MORE`) | Pievienot ierakstus `MORE`; datni glabāt ar īpašnieka atzīmi. Datnes daļu pēc Studio piekrišanas izdara šis zars (`apps/demo/own-file.js`); tad jāpielāgo arī «Notīrīt visus datus» RouteLab ielāpā `scripts/lab-build.mjs`, kas dzēš visu `route-demo-files` |
| ACC-RT-03 | Beta testētājam tikai ar moduli RouteDemo neatvērtos mācību tēmas: `learning` pieder tikai modulim `tools` (`test-env/beta.mjs`). Secināts no koda un `moduleOf` | Mapi `learning` atļaut arī modulim `demo` |
| ACC-RT-04 | Nav lēmuma, vai RouteDemo ir brīvs bez konta vai prasa licenci kā pārējās vadītāja lapas | Īpašnieka lēmums |

Praktiskā pārbaude: [APROBACIJA-MACIBAS](APROBACIJA-MACIBAS.md), soļi M1–M23. Līdz tās rezultātiem kodu nemaina.

## Kopīgā būve ar dzinēju 0.43.0

**Aktuālais stāvoklis 2027-01-02.** Studio kopīgajā zarā ielika dzinēju 0.43.0 (V2 `8b222a7`, `3bf7b7bd…`) un tāfeli `016621cb…` (V2 `integration/2027-01`). Īpašnieka lēmums: viss turpmākais darbs balstās uz Studio aktuālo dzinēju; vecu projekciju loģiku neatjauno, savus aprēķinus neveido, dzinēju maina tikai Studio. Apraksts: `docs/ENGINE.md` integrācijas zarā.

Būve no nulles ir kā nākamajā sadaļā, bet abus repozitorijus ņem no `integration/2027-01` un dzinēju no `8b222a7`:

```bash
git clone -b integration/2027-01 https://github.com/cadet-tools/RouteMaster.git rm
git clone -b integration/2027-01 https://github.com/cadet-tools/virtual-compass-v2.git v2
export NODE_PATH=$(npm root -g)
(cd v2 && node v2/scripts/engine-trial.mjs 8b222a7 ../trial)
```

Lapa kopīgajā būvē prasa kontu; pārlūka pārbaudēs lieto `seed` no `tests/licence-seed.cjs`.

**Pārbaudīts** (Chromium, 1366 un 390 px; RouteMaster `248dfcc`, V2 `5aa2251`), vieta 56,51 N 27,33 E:

| | RouteTools | RouteDemo tāfele |
|---|---|---|
| Noteicējs atverot, režģa ziemeļi | 0,00° (režģis 0°) | 0,00° (režģis 0°) |
| Noteicējs atverot, ģeogrāfiskie ziemeļi | 2,77° (režģis ap 2,77°) | 2,78° (režģis ap 2,77°) |
| Kompasam poga «Metode» | nav | nav |
| Ziemeļu izvēle | poga ir; tāfelē izvēlētais spēkā arī šeit | poga ir |

`route-tools`, `route-demo` un `tools-matrix` (318 mērījumi) iziet; tāfeles testi 5 no 5; abi nospiedumi sakrīt. Mūsu moduļos savas projekciju loģikas nav, un mācību tekstos nav norādes noteikt koordinātas ar kompasu. Kods mainīts netika. Nav pārbaudīts: izvietotā adrese no šejienes, īsta tāfele, telefons, papīrs, Safari, Firefox.

## Kopīgā būve ar dzinēju 0.42.0

Vēsture un būves soļi; aktuālais ir iepriekšējā sadaļā.

Studio 2026-12-30 apvienoja visus moduļus zarā `integration/2027-01` (no mums `a91ac03` un `444db61`); vide: <https://routemaster-integration-tests.cadet-latvia.workers.dev>. **Labojumus raksta šajā zarā**, integrācijas zarā tos pārņem Studio. Kļūdu atkārto kopīgajā būvē, jo šis zars paliek ar 0.32.0.

Kopīgo būvi vietēji no nulles (izmēģināts 2026-12-30 tukšā mapē tikai no GitHub, commit `60addb0`):

```bash
git clone -b integration/2027-01 https://github.com/cadet-tools/RouteMaster.git rm
git clone -b claude/project-thread-8yfqub https://github.com/cadet-tools/virtual-compass-v2.git v2
export NODE_PATH=$(npm root -g)
(cd v2 && git fetch origin 7767c94bb7aeaa4a9f3ad6b90a4e515044ec9281 && node v2/scripts/engine-trial.mjs 7767c94 ../trial)   # engine.js f2a714bd…; pack jāsakrīt ar demo.lock.json: b92c50a2… no V2 f02f8d8, cf2dff40… no 436746e
cd rm && export ROUTE_MAP_ENGINE=$PWD/../trial/engine.js ROUTE_DEMO_PACK=$PWD/../trial/pack
ROUTE_MAP=1 ROUTE_PLAY_DEMO=1 ROUTE_TOOLS_DEMO=1 ROUTE_LAB=1 node scripts/build-test-site.mjs ../site/RouteMaster
node tests/route-tools.cjs && node tests/route-demo.cjs && node tests/tools-matrix.cjs
```

**Pārbaudīts tajā būvē 2026-12-30** (datorā, Chromium, ar peli; Issue 100 B05, B06, B09):

- `route-tools`, `route-demo`, `tools-matrix` (318 mērījumi) un `family` iziet.
- Kompass, noteicējs, lineāls un transportieris RouteTools: griešana aiz roktura, pārvietošana, bultas, pilna bloķēšana, izskata panelis, atiestatīšana.
- RouteTools un RouteWrite zīmē visus četrus instrumentus vienādi (salīdzināts zīmējuma saturs). RouteDemo un V2 ar to pašu dzinēju izskatās vienādi un rokturu skaits sakrīt.
- RouteDemo 3840×2160, 1920×1080, 820×1180 un 360×740: rīkjosla pārvietojas, pilnekrāns ieslēdzas, tēma atveras, un pēc tās karte un režģis ir tie paši.
- RoutePlay kompass un noteicējs zīmējas tāpat kā RouteTools.
- Matemātika pret neatkarīgu aprēķinu: 40 vietas Latvijā LKS-92, MGRS un konverģencei (pyproj, mgrs) sakrīt līdz noapaļošanai; desmit kalkulatori; 1 km un 0°, 90°, 180°, 270° mērījums ar peli (starpība līdz 4 m, klikšķa pikselis).
- Pašpārbaude: 6 tēmas × 10 uzdevumi latviski un angliski, pareizā atbilde vienmēr pieņemta.

**Atrasts un izlabots commit `5020154`:**

1. Kalkulatorā mērogs «25.000» vai «25,000» klusi kļuva par 1:25 un attālums par 1,6 m. Tagad tas ir 1:25 000.
2. Angliski «1,600» nolasīja kā 1,6 (kalkulatori un mācību atbildes). Latviski komats paliek decimālkomats.
3. Mīnusu «−», kādu raksta pats kalkulators, ievadē nepieņēma.
4. Koordinātu pārrēķina paskaidrojums teica «X uz austrumiem», bet oficiāli X ir uz ziemeļiem un mācību tēmā lietojam E un N.

Ģeneratori, uzdevumu versijas un saglabātie dati nav mainīti.

**Nosaukums tāfelē:** «Protraktors» tāfeles pakā ir aizstāts ar «Koordinātu noteicējs» (V2 436746e; paka ar 0.42.0 `cf2dff40…`, iepriekšējā `b92c50a2…`). To izvēlējās projekta koordinators, īpašnieks var mainīt. Pārējie teksti un darbība nav mainīti; V2 pašas nosaukums paliek. Kopīgajā būvē tas parādās, kad Studio nomaina `demo.lock.json`; mūsu testa vidē ar 0.32.0 paliek vecais nosaukums.

## Vienotā pāreja uz dzinēju 0.42.0: gatava Studio integrācijai

Izpildīta zarā `integration/2027-01`; soļi paliek uzziņai.

**Īpašnieka lēmums 2026-12-30 vakarā:** kopīgo integrāciju veic Studio aģents atsevišķā integrācijas zarā. Studio kodu šajā zarā neapvieno. Šī zara galotne un testa vide paliek ar 0.32.0; mēs palīdzam un labojam savus moduļus pēc Studio ziņas Issue 100. Nesekmīgus testus neapiet.

**Gatavais kods** ir commit `444db61` šī zara vēsturē (aizstāj `904b9dd`); nākamais commit to atceļ. Tajā ir: instrumentu saraksts, mērogi, soļi un noteicēji no dzinēja; mācību shēmās kompass, noteicējs un transportieris no `mapEngine.instrumentPicture`; Studio `engine.mjs` ar `--board`; mūsu testi `engine.modules/route-tools-demo.json`.

**Soļi integrācijas zarā** (izmēģināti vietējā kopijā ar Studio `42c4607`, nekur nav nosūtīti):

1. Apvieno šī zara galotni. Konflikti: `apps/guide/guide.js` (vietu saraksts: abu ieraksti, arī `r:symbols`), `tests/guide.cjs` un `docs/WORK-LOG.md` (abas puses), `scripts/build-test-site.mjs` un `test-env/build.mjs` (mūsu rindas, Studio daļa tajās jau ir), `handover/route-tools-demo.json` (mūsu).
2. `git cherry-pick 444db61`. Konflikti: `engine.modules.json` un `tests/engine-adopt.cjs` (Studio puse), `tests/route-demo.cjs` (paliek abas puses). **Bez šī soļa** moduļi strādā ar vecajiem mērogu un noteicēju sarakstiem un pašu zīmētām shēmām.
3. RouteLab zars un `stretch()` izņemšana: `docs/ROUTELAB-STATUS.md`, 13. sadaļa.
4. `node scripts/engine.mjs adopt <0.42.0> --current <0.41.1> --board <paka>` visiem moduļiem. Paka ar 0.42.0 ir `b92c50a21ddb1c7690851589d1afeefd220d00b8017bf505e1d0fdbe0dd9c5c7`: privātajā krātuvē `route-demo-pack` to ieliek V2 `route-demo-pack.yml`, vietēji uzbūvē `engine-trial.mjs`.

Ar 0.41.1 commit `444db61` nestrādā, jo `instrumentPicture` ir tikai no 0.42.0. Ja dzinējs paliek 0.41.1, tā vietā der `904b9dd` un paka `cbe41596…`.

**Pārbaudīts** ar Studio `42c4607` pēc šiem soļiem: `route-tools`, `route-demo`, `tools-matrix`, `publish-link` un `engine-adopt`. Pilnais saraksts (vietējā kopijā: Studio `bd09189`, šis commit un dzinējs 0.42.0 no `7767c94`): `engine.mjs check` **57 no 57** (Studio 29, RouteCards 11, RouteWrite 7, RouteCheck 7, RouteTools 2, RouteDemo 1). Arī četri testi, kas agrāk šī zara vecākajā Studio kodā neizgāja, tur iziet. Tāpat iziet `branding`, `engine-adopt`, astoņi RouteTools, RouteDemo un mācību ceļveža scenāriji un tāfeles `test:route` 5/5. RouteLab šajā kopijā nebija. Papīrs, īsts telefons, tāfele un kamera nav pārbaudīti.

**Atgriešanās:** `engine.mjs back` atgriež abus lock failus. Uz 0.32.0 ar to nepietiek, jo jaunajam kodam vajag dzinēja reģistru un mērogus: jāatceļ viss pārejas commit (izmēģināts ar 0.41.1).

## 5. Testu rezultāti ar 0.32.0 (2026-12-28 līdz 30)

| Pārbaude | Rezultāts |
|---|---|
| `tests/tools-matrix.cjs`: instrumentu izmēri pret karti, 221 mērījums (12-29) | zaļš |
| `tests/route-demo.cjs` ar kameras izslēgšanas gadījumiem (12-30) | zaļš |
| `tests/route-tools.cjs`, `tests/route-demo.cjs` ar īsto dzinēju un tāfeli | zaļi |
| Tie paši un `smoke.mjs` pret lokālu testa vidi (`wrangler dev`) | zaļi |
| `tests/guide.cjs`: visi esošie un 9 jaunie scenāriji, telefons, logs visos rīkos | zaļi; «colleague» vienreiz krita, kad paralēli gāja četri testi, atkārtoti divreiz zaļš |
| V2 `route.browser.js` 5/5; V2 pārlūka komplekts pēc kopīgo failu izmaiņām | zaļi |
| Testa vide tiešsaistē: `smoke.mjs`, `route-tools`, `route-demo` (12-29, `f0aa968`) | zaļi |
| RouteMaster [PR 97](https://github.com/cadet-tools/RouteMaster/pull/97) `baseline` | zaļš commit `10c77d9`; pēc tam nav palaists (13. sadaļa) |
| V2 [PR 48](https://github.com/cadet-tools/virtual-compass-v2/pull/48) ātrie testi | **viens krīt**: «kalibrēšanas kļūda sakrīt ar roku izrēķināto» (gaida 10, ir 4,45). Tas pats krīt arī bāzē `b1b03a6`; šis zars dzinēju un šo testu nav mainījis, tāpēc to izlemj dzinēja zars. Studio to izlaboja dzinējā 0.42.0 (`7767c94`). Otrs krītošais tests par līniju platumu ar 0.41.1 iziet |
| `tests/branding.cjs` parastajai būvei un būvei ar abiem moduļiem | zaļi |
| Būve bez `ROUTE_TOOLS_DEMO` pret bāzi | atšķiras tikai ceļveža faili `guide.js` un `guide-content.js` |

Nav palaists: pilnais RouteMaster komplekts (tikai pēc īpašnieka pieprasījuma, [AGENTS.md](../AGENTS.md)).

## 6. Praktiski nav pārbaudīts

Īsta interaktīvā tāfele un projektors, planšete ar diviem pirkstiem (imitēti pirksti strādā), kamera azimuta tēmā, izdruka uz papīra no tāfeles, Safari un Firefox, ilgs darbs bez interneta, instalēšana īstā ierīcē.

## 7. Zināmie ierobežojumi

- Drukātās lapas uzraksti ir latviski arī angļu saskarnē (tos raksta dzinējs).
- Pirmajā skatā pēc kompasa atvēršanas 7 sekunžu paziņojums var uz brīdi aizsegt izvēlni «Metode».
- RouteMaster «Dzēst datus» šajā zarā neaptver IndexedDB `route-demo-files`; RouteDemo to iztīra pats nākamajā atvēršanā. RouteLab būve (`e843c82`) to jau dzēš.
- Mācību shēmās kompass, noteicējs un transportieris šeit vēl ir pašu zīmējumi; dzinēja zīmējumi ir pārejas commit `444db61`.
- `given` ļauj izrēķināt atbildi; vērtētam RouteLab darbam to dalībniekam nesūta ([līgumi](ROUTE-DATA-CONTRACTS.md)).
- Tāfeles paka četras dzinēja funkcijas ņem tieši no dzinēja failiem (`v2/route/engine.js`); tas jāņem vērā, dzinēju pārceļot.

## 8. Mainītie kopīgie faili un konfliktu riski

| Fails | Kas mainīts | Kas vēl to maina |
|---|---|---|
| `apps/guide/content.js`, `guide.js`, `tests/guide.cjs` | Jauns bloks, lietotņu kodi `t`, `d`, `l`, meklēšana tāfeles rāmī, `built` | RouteGo (PR 94) |
| `scripts/build-test-site.mjs` | Karogs `ROUTE_TOOLS_DEMO`, trīs lapas, ceļveža moduļu saraksts, zīmes un ieraksti `routeFamily.tools` (būve tos pieliek aiz RouteLab) | RouteGo, Studio |
| `tests/branding.cjs` | Deviņas zīmes; moduļu lapas, ja tās būvē ir | Jauna moduļa zīme |
| `test-env/build.mjs`, `smoke.mjs`, `run-test.cjs`, `worker.mjs` | `TEST_ENV=demo` | RouteGo tajās pašās rindās liek `TEST_ENV=routego`: paturēt abus nosacījumus |
| `docs/*` (arī WORK-LOG, ROADMAP, TEST-ENV, USER-GUIDE, līgumi) | Stāvoklis un jaunas sadaļas | RouteGo, `main` (PR 95): paturēt abu pušu ierakstus |
| Privātais V2: `coordinate-method`, `map-km`, `ruler`, `grid-*`, `local-map-*`, `map-*`, `online-map`, `points-*` | Nelieli papildinājumi, bez tilta neaktīvi | Dzinēja un V2 zars |

`apps/map`, `apps/master`, `apps/tools`, `apps/write-map` un `server/` nav mainīti.

## 9. Integrācija ar Studio un RouteGo

1. Dzinēju un tāfeli maina pēc sadaļas «Vienotā pāreja» augstāk. Kopējā secība visiem moduļiem ir Studio zarā, `docs/INTEGRATION-PLAN.md`.
2. Vispirms Studio un RouteGo, tad šis zars; konflikti ir tikai 8. sadaļas failos. RouteTools RouteGo pieslēdz caur `routeTools.mount` ar `demo: false`.
3. Palaiž `route-tools`, `route-demo`, `guide`, `map-flow` un RouteGo testus, tad īpašnieka izvēlētu pilno komplektu.
4. Pirms publicēšanas: `route-demo-files` pievienošana datu dzēšanai, `production/` būvei `ROUTE_TOOLS_DEMO=1` un tāfeles paka.

## 10. Kā būvēt un pārbaudīt

```
# privātais repozitorijs: dzinējs un tāfeles paka (vienāda no jebkuras mapes); commit no 1. sadaļas
git checkout b1b03a6 && npm ci --prefix engine && npm run build --prefix engine && cp engine/dist/engine.js /tmp/engine.js
git checkout a46f9ce && npm ci --prefix engine && node v2/scripts/build-route-demo.mjs /tmp/pack
(cd tests/behaviour && npm ci && npm run test:route)
# publiskais repozitorijs; engine.js ir būve pēc engine.lock.json, paka pēc demo.lock.json
export NODE_PATH=$(npm root -g) ROUTE_MAP_ENGINE=/tmp/engine.js ROUTE_DEMO_PACK=/tmp/pack   # pārlūks: HANDOVER.md, «Tukša mašīna»
ROUTE_MAP=1 ROUTE_TOOLS_DEMO=1 node scripts/build-test-site.mjs /tukša/mape/RouteMaster
node tests/route-tools.cjs; node tests/route-demo.cjs; node tests/tools-matrix.cjs
GUIDE_ONLY=tools-compass,demo-board,demo-topic node tests/guide.cjs http://localhost:PORT/RouteMaster/
```

Ja mainās tāfele: privāto zaru iesūta pirmo, tad jauno `demo.lock.json`. Bez `ROUTE_TOOLS_DEMO=1` moduļu būvē nav.

## 11. Aprobācijas instrukcija

Viena visiem trim moduļiem: [APROBACIJA-MACIBAS.md](APROBACIJA-MACIBAS.md). Izpilda kopīgajā testa vidē ar 0.43.0.

## 12. Atvērtie īpašnieka lēmumi

- Seši metodikas jautājumi ir atbildēti un ieviesti ([lēmumi](LEARNING-MATERIALS.md#1-tēmas)).
- Studio apzīmējumi ieslēdzas līdz ar jauno dzinēju; adapteris gatavs ([kārtība](LEARNING-SYMBOLS.md)).
- Apzīmējumu avoti un tiesības: [trūkstošie dokumenti](LEARNING-SYMBOLS.md#5-avoti-tiesības-un-trūkstošie-dokumenti). Bez tiem nākamās sistēmas nesāk.
- Kad slēgt V2 vidi (L13) un kur pastāvīgi dzīvo tāfeles pirmkods (L14).

## 13. Nākamā darbība

Kopīgais aprobācijas žurnāls ir [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100), šiem moduļiem T01, T02 un D01–D03. Piezīmes lasa tur.

PR melnraksti: RouteMaster [97](https://github.com/cadet-tools/RouteMaster/pull/97) (bāze ir Studio zars) un V2 [48](https://github.com/cadet-tools/virtual-compass-v2/pull/48) (bāze ir dzinēja zars). Neapvienot pirms aprobācijas.

PR 97 ir konflikts ar jaunāko Studio zaru; risinājums ir «Vienotajā pārejā». Kamēr konflikts ir, GitHub šim PR nepalaiž `baseline`; pēdējais zaļais ir commit `10c77d9`. Bāzi zarā neiepludina bez īpašnieka ziņas.

RouteLab izstrādā savā zarā uz šī zara bāzes. Kopīgo mācību saturu (`apps/learning-content`) maina tikai šeit, un par izmaiņām jāpaziņo tam zaram vai Issue 100.

1. Gaidīt aprobācijas rezultātus (M1–M23, B05, B06, B09). Piezīmi atkārtot kopīgajā būvē, labot šajā zarā, nosaukt Issue 100.
2. Pēc Studio un īpašnieka atbildes par ACC-RT-01 līdz 04 izdarīt savu daļu (`apps/demo/own-file.js`, `apps/route-tools/surfaces.js`). Citu darbu bez jauna uzdevuma nesākt.
