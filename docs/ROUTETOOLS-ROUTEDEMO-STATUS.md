# RouteTools un RouteDemo: kur apstājāmies

Šo lapu atjauno kopā ar katru saglabāto soli. Ar to un [AGENTS.md](../AGENTS.md) pietiek, lai turpinātu bez vecajām sarunām.

**Atjaunots:** 2026-12-29 ([funkcionālais audits](ROUTETOOLS-ROUTEDEMO-AUDIT.md): V1 un V2 salīdzinājums, atrastās kļūdas, pārejas saraksts, gatavība jaunajam dzinējam). **Posms:** T1–T2 un D1–D7 izstrādāti; **gaida vienu kopīgu praktisko aprobāciju** (11. sadaļa). Nekas nav publicēts.

## 1. Kur ir darbs

| Repozitorijs | Zars | Bāze | Kas tur ir |
|---|---|---|---|
| `RouteMaster` (publisks) | `claude/project-thread-8yfqub` | `a939561` (Studio testa zars `claude/project-thread-yow1nj`, 5.19.503) | Jaunrakstīts kods, integrācija, dokumentācija |
| `virtual-compass-v2` (privāts) | `claude/project-thread-8yfqub` | `b1b03a6` (dzinēja zars `claude/project-thread-j83w82`) | RouteDemo tāfeles paka no V2 koda |

**Fiksētā versija:** dzinējs **0.32.0** (`engine.lock.json`, nav mainīts) un tāfeles paka `demo.lock.json` (tilts 1). Pēdējais commit ir zara galā; testa vidē to rāda `versija.json`.

Testa adrese: <https://routedemo-tests.cadet-latvia.workers.dev> ([TEST-ENV.md](TEST-ENV.md#routetools-un-routedemo-adrese)), tā pati piekļuves frāze.

## 2. Robežas

- Raksta tikai abos zaros augstāk. `main`, Studio un RouteGo zarus neaiztiek, neapvieno un neizmanto force push.
- Izvieto tikai atļauto izolēto testa vidi (viens Worker, viena privāta krātuve). Publiskā vide, Studio, RouteGo un V2 testa vide, `route-map-engine` krātuve netiek mainīta.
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

## Vienotā pāreja uz dzinēju 0.42.0: sagatavota, gaida Studio apstiprinājumu

**Īpašnieka lēmums 2026-12-30:** sagaidīt Studio apstiprināto 0.42.0 un kopīgo kļūdu labojumus; nesekmīgus testus neapiet; RouteTools, RouteDemo un RouteLab pāriet kopā. Zara galotne un testa vide paliek ar 0.32.0.

**Gatavais kods** ir commit `444db61` šī zara vēsturē (aizstāj `904b9dd`); nākamais commit to atceļ. Tajā ir: instrumentu saraksts, mērogi, soļi un noteicēji no dzinēja; mācību shēmās kompass, noteicējs un transportieris no `mapEngine.instrumentPicture`; Studio `engine.mjs` ar `--board`; mūsu testi `engine.modules/route-tools-demo.json`.

**Secība** (saskaņota ar RouteLab):

1. Studio apstiprina 0.42.0 (kandidāts: V2 `7767c94`, SHA-256 `f2a714bd…`) un nosauc bāzes commit.
2. V2 zarā 0.42.0 un tāfeles paka, tad Studio bāzes kods un `git cherry-pick 444db61` RouteMaster zarā (Studio koda apvienošanai vajag **īpašnieka atļauju**; bez tā četri Studio testi šeit neiziet) un `node scripts/engine.mjs adopt <engine.js> --current <pašreizējais> --board <paka>`.
3. RouteLab apvieno šo commit, izņem `stretch()` un palaiž to pašu `adopt`.
4. Abas testa vides. Ja kāds tests neiziet, abas paliek uz 0.32.0.

**Konflikti ar Studio `bd09189`** (vietējs izmēģinājums, nekur nav nosūtīts): `apps/guide/guide.js` (vietu saraksts: abu ieraksti), `tests/guide.cjs`, `docs/WORK-LOG.md` (abas puses), `scripts/build-test-site.mjs`, `test-env/build.mjs` (mūsu rindas, tajās Studio daļa jau ir).

**Pārbaudīts** (vietējā kopijā: Studio `bd09189`, šis commit un dzinējs 0.42.0 no `7767c94`): `engine.mjs check` **57 no 57** (Studio 29, RouteCards 11, RouteWrite 7, RouteCheck 7, RouteTools 2, RouteDemo 1). Arī četri testi, kas agrāk šī zara vecākajā Studio kodā neizgāja, tur iziet. Tāpat iziet `branding`, `engine-adopt`, astoņi RouteTools, RouteDemo un mācību ceļveža scenāriji un tāfeles `test:route` 5/5. RouteLab šajā kopijā nebija. Papīrs, īsts telefons, tāfele un kamera nav pārbaudīti.

**Atgriešanās:** `engine.mjs back` atgriež abus lock failus. Uz 0.32.0 ar to nepietiek, jo jaunajam kodam vajag dzinēja reģistru un mērogus: jāatceļ viss pārejas commit (izmēģināts ar 0.41.1).

## 5. Testu rezultāti (2026-12-28 un 29)

| Pārbaude | Rezultāts |
|---|---|
| `tests/tools-matrix.cjs`: instrumentu izmēri pret karti, 221 mērījums (12-29) | zaļš |
| `tests/route-tools.cjs`, `tests/route-demo.cjs` ar īsto dzinēju un tāfeli | zaļi |
| Tie paši un `smoke.mjs` pret lokālu testa vidi (`wrangler dev`) | zaļi |
| `tests/guide.cjs`: visi esošie un 9 jaunie scenāriji, telefons, logs visos rīkos | zaļi; «colleague» vienreiz krita, kad paralēli gāja četri testi, atkārtoti divreiz zaļš |
| V2 `route.browser.js` 5/5; V2 pārlūka komplekts pēc kopīgo failu izmaiņām | zaļi |
| Testa vide tiešsaistē: `smoke.mjs`, `route-tools`, `route-demo` (12-29, `f0aa968`) | zaļi |
| RouteMaster [PR 97](https://github.com/cadet-tools/RouteMaster/pull/97) `baseline` | zaļš commit `10c77d9`; pēc tam nav palaists (13. sadaļa) |
| V2 [PR 48](https://github.com/cadet-tools/virtual-compass-v2/pull/48) ātrie testi | **viens krīt**: «kalibrēšanas kļūda sakrīt ar roku izrēķināto» (gaida 10, ir 4,45). Tas pats krīt arī bāzē `b1b03a6`; šis zars dzinēju un šo testu nav mainījis, tāpēc to izlemj dzinēja zars. No 12-29 krīt arī «līnijas: vidējā izmērā kā zīmējumā»: dzinēja zars pa to laiku ir 0.37.0, un tests krīt arī tajā pašā (`bd988b6`) |
| `tests/branding.cjs` parastajai būvei un būvei ar abiem moduļiem | zaļi |
| Būve bez `ROUTE_TOOLS_DEMO` pret bāzi | atšķiras tikai ceļveža faili `guide.js` un `guide-content.js` |

Nav palaists: pilnais RouteMaster komplekts (tikai pēc īpašnieka pieprasījuma, [AGENTS.md](../AGENTS.md)).

## 6. Praktiski nav pārbaudīts

Īsta interaktīvā tāfele un projektors, planšete ar diviem pirkstiem (imitēti pirksti strādā), kamera azimuta tēmā, izdruka uz papīra no tāfeles, Safari un Firefox, ilgs darbs bez interneta, instalēšana īstā ierīcē.

## 7. Zināmie ierobežojumi

- Drukātās lapas uzraksti ir latviski arī angļu saskarnē (tos raksta dzinējs).
- Pirmajā skatā pēc kompasa atvēršanas 7 sekunžu paziņojums var uz brīdi aizsegt izvēlni «Metode».
- RouteMaster «Dzēst datus» neaptver IndexedDB `route-demo-files`; RouteDemo to iztīra pats nākamajā atvēršanā. Apvienojot nosaukums jāpievieno dzēšanai.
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

1. Pēc aprobācijas izvēlas jaunāko Studio versiju un dzinēju; ja dzinējs mainījies, privātajā zarā iepludina dzinēja zaru, pārbūvē paku un atjauno `demo.lock.json` (būve apstājas, ja versijas nesakrīt).
2. Vispirms Studio un RouteGo, tad šis zars; konflikti ir tikai 8. sadaļas failos. RouteTools RouteGo pieslēdz caur `routeTools.mount` ar `demo: false`.
3. Palaiž `route-tools`, `route-demo`, `guide`, `map-flow` un RouteGo testus, tad īpašnieka izvēlētu pilno komplektu.
4. Pirms publicēšanas: `route-demo-files` pievienošana datu dzēšanai, `production/` būvei `ROUTE_TOOLS_DEMO=1` un tāfeles paka.

## 10. Kā būvēt un pārbaudīt

```
# privātais repozitorijs: dzinējs un tāfeles paka (vienāda no jebkuras mapes)
npm ci --prefix engine && npm run build --prefix engine
node v2/scripts/build-route-demo.mjs /tmp/pack
(cd tests/behaviour && npm run test:route)
# publiskais repozitorijs; engine.js ir būve pēc engine.lock.json, paka pēc demo.lock.json
export ROUTE_MAP_ENGINE=/ceļš/engine.js ROUTE_DEMO_PACK=/tmp/pack
ROUTE_MAP=1 ROUTE_TOOLS_DEMO=1 node scripts/build-test-site.mjs /tukša/mape/RouteMaster
node tests/route-tools.cjs; node tests/route-demo.cjs; node tests/tools-matrix.cjs
GUIDE_ONLY=tools-compass,demo-board,demo-topic node tests/guide.cjs http://localhost:PORT/RouteMaster/
```

Ja mainās tāfele: privāto zaru iesūta pirmo, tad jauno `demo.lock.json`. Bez `ROUTE_TOOLS_DEMO=1` moduļu būvē nav.

## 11. Aprobācijas instrukcija (viena abiem moduļiem)

Atver testa adresi datorā pie tāfeles vai projektora, pēc tam 9. punktu atkārto telefonā. Pieraksti punkta numuru un ko redzēji.

1. **RouteDemo** atveras ar demonstrācijas lapu. Ar «+» un «−» iestati pogu izmēru tā, lai tās redz no telpas beigām; ieslēdz pilnekrānu.
2. Pārvelc rīkjoslu uz citu malu, ieslēdz automātisku paslēpšanu un atgriez joslu.
3. Atver kompasu, pagriez pamatni un skalu ar pirkstiem un ar peli, nofiksē, izmēģini «Metode» un «Pēc kartes». To pašu ar koordinātu noteicēju, lineālu un transportieri.
4. RouteMap Studio šajā adresē izveido karti ar trim punktiem. RouteDemo «Kartes» atver to ar punktiem. Pārbaudi leņķus un attālumus un to, ka Studio karte nav mainījusies.
5. Atver savu PDF ar vairākām lapām, nomaini lapu, pārlādē lapu: jābūt tai pašai lapai.
6. Ieslēdz «Tiešsaiste», atrodi adresi, noskenē «Koplietot» QR ar telefonu.
7. Izdrukā 1:25 000 ar kompasu un izmēri ar lineālu: 1 km ir 4 cm.
8. «Mācību vide»: pārskati visas sešas tēmas, īpaši četras jaunās. Vai skaidrojumi ir metodiski pareizi? Azimuta tēmā izmēģini kameru un pārbaudi, ka pēc aizvēršanas tā izslēdzas.
9. **RouteTools**: instrumenti, mērīšana un kalkulatori, latviski un angliski, gaišā un tumšā tēmā.
10. Izslēdz internetu un pārlādē abas lapas: tām jāstrādā ar demonstrācijas lapu un savu failu.
11. Instalē abus moduļus no pārlūka izvēlnes («Instalēt lietotni», telefonā «Pievienot sākuma ekrānam»): ikonai un nosaukumam jābūt pareizam, un lietotnei jāatveras arī bez interneta.
12. Ceļvedī izej divus scenārijus no nodaļas «Teorija un tāfele».

## 12. Atvērtie īpašnieka lēmumi

- Seši metodikas jautājumi ir atbildēti un ieviesti ([lēmumi](LEARNING-MATERIALS.md#1-tēmas)).
- **Kopīgā dzinēja maiņa** (tagad 0.32.0, Studio 0.39.1 izmēģināta sekmīgi): tikai koordinētā posmā, pēc [ENGINE-CHECK.md](ENGINE-CHECK.md).
- **Pāreja uz Studio apzīmējumiem**: adapteris un ID kartējums gatavs, bet neaktīvs, līdz koordinēti nomaina dzinēju uz 0.38 ([kārtība](LEARNING-SYMBOLS.md)). Pēc maiņas atkārto `route-demo`, `route-tools`, `tools-matrix` un RouteLab testus.
- Apzīmējumu avoti un tiesības: [trūkstošie dokumenti](LEARNING-SYMBOLS.md#5-avoti-tiesības-un-trūkstošie-dokumenti). Bez tiem nākamās sistēmas nesāk.
- Kad slēgt V2 vidi (L13) un kur pastāvīgi dzīvo tāfeles pirmkods (L14).

## 13. Nākamā darbība

Kopīgais aprobācijas žurnāls ir [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100), šiem moduļiem T01, T02 un D01–D03. Piezīmes lasa tur.

PR melnraksti: RouteMaster [97](https://github.com/cadet-tools/RouteMaster/pull/97) (bāze ir Studio zars) un V2 [48](https://github.com/cadet-tools/virtual-compass-v2/pull/48) (bāze ir dzinēja zars). Neapvienot pirms aprobācijas.

PR 97 no 12-29 ir konflikts ar jaunāko Studio zaru (`7c627d6`) tikai failā `docs/WORK-LOG.md`: patur abu pušu ierakstus. Kamēr konflikts ir, GitHub šim PR nepalaiž `baseline`; pēdējais zaļais ir commit `10c77d9`. Bāzi zarā neiepludina bez īpašnieka ziņas.

RouteLab izstrādā atsevišķā zarā no commit `f0aa968` (V2 `bfd2672`); tā formas `exercises.js`, `trainer.js` un `terrain.js` (`633d291`) ir pārņemtas šeit. Par izmaiņām `apps/learning-content` jāpaziņo tam zaram.

Sagaidīt aprobācijas piezīmes un labot tās šajā pašā zarā. Citu darbu bez jauna uzdevuma nesākt.
