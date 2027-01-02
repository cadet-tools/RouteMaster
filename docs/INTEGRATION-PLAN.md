# RouteMaster saimes kopīgās integrācijas plāns

**Stāvoklis (2026-12-30):** īpašnieks atļāva sākt («Sākt integrāciju»). **Visi moduļi ir apvienoti zarā `integration/2027-01`**, pašreizējais solis un nākamais uzdevums ir kartītē `handover/integration.json`. Aģentu zari, viņu testa vides, Studio testa vide un `main` nav mainīti. Tehniskais koordinators: kas uztur Studio zaru (pārņem pēc [HANDOVER](HANDOVER.md)). Norises žurnāls: [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100).

| Solis | Avots | Commit integrācijas zarā |
|---|---|---|
| Pamats: Studio 5.19.536 | `42c4607` | – |
| RouteGo | `52f85a9`; labojumi `6115128`, krātuve `9b947d8`, noturība `13df598` | `f604419`; `41e78dd`; `7304d20` |
| RoutePlay | `0e3d9af`; tests `2546ee9`, dokumenti `31e7887`, krātuve `7240cfa` | `072fdad`; `7178f06`, `b98a570`; `2c4ea8c` |
| RouteTools, RouteDemo, mācības | `a91ac03`, tad `444db61`; labojumi `5020154` | `e2f5466` un nākamais; `f5ae40c`, `1a29eb1` |
| RouteLab | `26cdffb`; labojumi `02aa2d1` | `124b51b`; `6d016de`, `d3895de` |
| Dzinējs 0.42.0 un tāfele visiem reizē | `7767c94`; tāfele `cf2dff40…` (V2 `436746e`) | skat. `engine.lock.json` un `demo.lock.json` vēsturi |
| Dzinējs 0.43.0 (kartes ziemeļi, noteicējs pret režģi) un tāfele visiem reizē | `8b222a7`; tāfele `016621cb…` (līdz 1. janvāra labojumam `1c9eb64f…`) | `engine.lock.json` vēsture |
| Master labojumi (AI-INT-01, 03, 04) un pārņemšanas pārbaude | šis zars | `f420aea`, `5558116` |

Privātajā repozitorijā tāds pats zars `integration/2027-01` satur dzinēju 0.43.0, V2 un RouteDemo tāfeli kopā. 1.–4. sadaļa zemāk ir plāns, pēc kura tas darīts.

**Labojumi integrācijas laikā.** Moduļa kļūdu labo moduļa zarā, ne šeit; koordinators to pārņem ar `git fetch origin +refs/heads/<zars>:refs/remotes/origin/<zars>` un `git merge origin/<zars>`. Ko kopīgajā būvē vēl trūkst, parāda `node scripts/handover.mjs table`. Šeit labo tikai to, kas rodas no savienošanas.

**Atgriešanās punkts:** 5.19.730 (`bf3870a`); pirms tam 5.19.726 (`8863d39`) un 5.19.703 (`97e5c07`). Pie 5.19.726 un vecākas vajag arī agrāko licenču serveri, jo pārejas perioda vairs nav. Drive kopijas kopīgajā adresē nodala kopš 5.19.702. Moduļu kods, ko apstiprināja datoraprobācijā, ir 5.19.682 (`de162fb`), bet **tās būvi šajā adresē vairs neizvieto**: tā lietotu publisko Drive kopiju. Kļūdas gadījumā atceļ konkrēto commit ar `git revert` un atstāj `ROUTE_DRIVE_SPACE` daļu ([GOOGLE-SYNC](GOOGLE-SYNC.md), 1a).

**Atgriešana.** Pirms aprobācijas pietiek neizvietot: Studio un moduļu vides ir neskartas. Vienu moduli izņem ar `git revert -m 1 <commit>`. Dzinēju kopā ar tāfeli uz iepriekšējo stabilo 0.42.0 atgriež `node scripts/engine.mjs back` (`engine.lock.json` laukā `previous` ir abas kontrolsummas, abas būves ir privātajā krātuvē); pēc tam palaiž moduļu testus: testi, kas pārbauda jaunos režīmus, ar 0.42.0 neiziet, tāpēc atgriež arī pieņemšanas commit. 0.41.1 šeit neder: mācību materiāliem vajag vismaz 0.42.0.

Konflikti zemāk ir no izmēģinājuma apvienošanas pirms sākuma.

## 1. Kas ir ko apvienot

| Zars | Pārbaudītais commit | Dzinējs | Atkarīgs no |
|---|---|---|---|
| Studio `ahz3y2` = testa zars `yow1nj` | šis zars | 0.41.1 | – |
| RouteGo `ul0i95` | `907c687`; tagad `f581f55` | **0.41.1** | Studio |
| RoutePlay `kjxsnr` | `e2cb586`; tagad `cd79bff` | **0.41.1** | RouteGo |
| RouteTools un RouteDemo `8yfqub` | `9a83d8e`; pāreja uz 0.42.0 gatava kā `444db61` (integrējot `cherry-pick`) | 0.32.0 | Studio |
| RouteLab `vvah3j` | `46f8fdf`; tagad `e843c82` | 0.32.0, ar 0.41.1 pārbaudīts | RouteTools (viss viņu zars jau ir iekšā) |

## 2. Secība

```mermaid
flowchart LR
    S[Studio 0.41.1] --> G[RouteGo] --> P[RoutePlay] --> K[Kopīgais zars]
    S --> T[RouteTools un RouteDemo] --> L[RouteLab] --> K
    K --> E[engine.mjs check visiem moduļiem] --> V[Integrācijas testa vide] --> A[Īpašnieka aprobācija]
```

1. **Priekšdarbi savos zaros** (3. sadaļa). Apvienošanu nesāk, kamēr tie nav izdarīti.
2. No Studio testa zara izveido jaunu zaru `integration/2027-01`. Aģentu zarus nemaina un nedzēš.
3. RouteGo → pilnais testu komplekts → RoutePlay → testi.
4. RouteTools/RouteDemo un RouteLab kopā (RouteLab zars) → testi.
5. `node scripts/engine.mjs adopt <0.42.0> --board <paka>` visiem moduļiem vienlaikus.
6. Integrācijas testa vide, īpašnieka aprobācija. Studio testa vide paliek kā līdz šim.
7. `main` un publiskā vide: atsevišķs īpašnieka lēmums ([RELEASE](RELEASE.md)).

Katrs solis ir viens apvienošanas commit. Ja testi neiziet, atgriež tikai to soli; iepriekšējais paliek darba kārtībā.

## 3. Kas jāizdara pirms apvienošanas

**Stāvoklis pēc aģentu ziņām 2026-12-30 16:44:** RouteGo savu daļu izdarījis; RouteLab enkuri un moduļa fails izdarīti; RouteTools pāreja sagatavota. **Atlicis RoutePlay:** pārņemt jaunāko RouteGo un saskaņot `go.result`; pēc tam tas ziņojis, ka ir uz RouteGo `f581f55` un dzinēja 0.41.1 (`cd79bff`), un tas jāpārbauda izmēģinājuma apvienošanā.

**Dzinējs integrācijā:** Studio, RouteGo un RoutePlay ir uz 0.41.1. RouteTools, RouteDemo un RouteLab sagatavotajai pārejai (`444db61`) vajag 0.42.0 (`instrumentPicture`). 0.42.0 tikai papildina 0.41.1, tāpēc secība ir: apvieno ar 0.41.1, un 4. solī visi vienlaikus pārņem 0.42.0 ar `engine.mjs adopt`. Līdz tam versiju neviens nemaina.

Izmēģinājuma apvienošana pirms sākuma jāatkārto, jo zari ir mainījušies.

| Kas | Kam | Kāpēc |
|---|---|---|
| Pārņemt RouteGo `907c687` un **vienoties par vienu `go.result` 2. versiju** | RoutePlay ar RouteGo | Abi to mainīja atšķirīgi: Go lauks `auto`, Play lauki `startedSec`, `d`, cits darbību skaita ierobežojums. Konflikti: `apps/go/leader.js`, `model.js`, `run/run.js`, `store.js`. Vienam formātam jāsatur abu lauki, un vecie rezultāti jālasa tālāk |
| Pārbaudīt savu moduli ar dzinēju 0.41.1 | visi četri | `engine.mjs check`; pārņemšana pēc [ENGINE](ENGINE.md) |
| Testu sarakstu ielikt `engine.modules/<modulis>.json` | visi četri | Lai `engine.modules.json` nebūtu konfliktu un paliktu viena komanda. `engine-update.mjs`, `engine-suites.json`, `engine.candidate.json`, `engine-check.mjs` un `tests/engine/*.json` integrējot izņem |
| RouteLab būves ielāpam mainīt divus enkurus | RouteLab | Ar RouteGo failos `backup.js` (`maps.test(id) \|\| /^managed-draft`) un `intake.js` (`acceptStart(match) : acceptCard(match, token, screen)` ar masīva beigām) enkura teksts vairs nav tāds, un būve apstājas. Pārējie ielāpi (`family`, `merge`, `entry`) der |
| Tāfeles paku uzbūvēt ar 0.42.0 | RouteDemo | Pakā ir sava dzinēja kopija; `demo.lock.json` maina kopā ar `engine.lock.json` (`engine.mjs --board`) |
| `scripts/demo-pack.mjs` versiju salīdzināt ar būvē lietoto dzinēju, nevis `engine.lock.json` | RouteDemo | Citādi `check` ar jaunu dzinēju vienmēr apstājas |

## 4. Konfliktu saraksts

**Studio + RouteGo** (vienkārši: paliek abas puses): `AGENTS.md`, `apps/guide/guide.js` (abu vietas un `g:` ieraksti, Go sākuma lapas izvēle), `docs/WORK-LOG.md`, `test-env/build.mjs` (abu testi virknē; `versija.json` patur `engineSha256`), `tests/guide.cjs`.

**+ RoutePlay:** tie paši; ja 3. sadaļas pirmā rinda nav izdarīta, vēl četri `apps/go` faili un `tests/go-rules.cjs`.

**+ RouteLab ar RouteTools un RouteDemo:**

| Fails | Kā atrisina |
|---|---|
| `scripts/build-test-site.mjs` | Paliek visu moduļu būves. Kods `backup.js`, `merge.js`, `intake.js`: vispirms RouteGo, tad RouteLab ielāps. Studio `instrumentsScript` paliek |
| `apps/guide/guide.js` (5 vietas), `content.js` | Moduļu cilnes, adreses un vietas no abām pusēm; viena lietotnes noteikšana pēc adreses |
| `test-env/build.mjs`, `run-test.cjs`, `smoke.mjs` | Viena vides konfigurācija (5. sadaļa); testu saraksti no abām pusēm |
| `tests/guide.cjs`, `README.md`, `USER-GUIDE`, `ROUTE-ROADMAP`, `TEST-ENV`, `WORK-LOG` | Paliek abas puses |

**Kopīgie faili, ko maina vairāki, kaut Git konfliktu nerāda.** Tos pārbauda ar roku un testu:

| Kas | Jāsatur |
|---|---|
| Rezultātu saņemšana, `apps/master/intake.js` | `#submit=`, RouteGo `go=1`, RouteLab `lab=1&submit=`; katram savs `parse`, `match`, `accept` |
| Rezultātu skaitītājs, `RESULT_MODULES` failā `apps/master/entry.js` | RouteGo un RouteLab jau ir; jauns modulis pievieno vienu rindu ([līgums](ROUTE-DATA-CONTRACTS.md)) |
| Rezerves kopija, `backup.js` | `go-(course\|issue\|results\|preset):`, `lab-lead:`; bez tā kopija klusi zaudē moduļa datus |
| Sinhronizācija, `merge.js`, `sync.js` | Abu ierīču rezultāti paliek; izdots uzdevums ir nemaināms; veids `course` ar nosaukumu |
| Pārzīmēšana pēc izmaiņām citā cilnē | `storage` klausītājam jāatpazīst arī `go-results:` un `lab-lead:results:` |
| Pilnā dzēšana | RouteLab datubāze `route-lab` un visu moduļu atslēgas |
| Ceļvedis | Katram modulim vietas, soļi un «Kas jauns» abās valodās |

## 5. Vienotā testa vide

- Viens jauns Worker `routemaster-integration-tests` no `test-env/worker.mjs`: tā pati piekļuves frāze, tas pats servera atdarinājums, atsevišķa datu glabātuve, V2 zem `/v2/` (kopš 2027-01-01 sava būve no privātā zara `integration/2027-01`). Esošās četras aģentu vides paliek neskartas. Izveidota: [TEST-ENV](TEST-ENV.md), «Kopīgā integrācijas adrese».
- Viena būve ar visiem slēdžiem: `ROUTE_MAP=1`, `ROUTE_TOOLS_DEMO=1`, `ROUTE_LAB=1`, `ROUTE_PLAY_DEMO=1`. RouteGo slēdža nevajag.
- Viens dzinējs visai vietnei no `engine.lock.json`; RouteDemo tāfele no `demo.lock.json` ar to pašu versiju.
- Parauga dati tikai izdomāti; `test-env/routego`, `routeplay`, `demo` un `lab` sākuma lapas kļūst par saitēm vienā sākuma lapā.
- Izvieto tikai pēc visu testu izpildes. Pilnais komplekts vienā darbā ir par garu, tāpēc CI katram modulim ir savs paralēls darbs (tā jau strādā dzinēja maiņa, `test-env/engine-modules.mjs`).

## 6. Datu līgumi

Formātus apraksta [ROUTE-DATA-CONTRACTS](ROUTE-DATA-CONTRACTS.md). Integrācijā nemaina nevienu esošu lauku; jauni lauki ir neobligāti.

- **Studio → RouteGo:** karte, maršruts, punkti. Drukas mērogs Go vadītāja lapā (`apps/go/leader.js`) tagad ir vienmēr 1:25 000; to ņem no Studio kartes. Dara RouteGo.
- **Apzīmējumi:** uzdevums glabā `{sistēma, versija, id}`. Izdotu uzdevumu uz citu versiju nepārraksta ([MAP-SYMBOLS](MAP-SYMBOLS.md), 7.).
- **Serveris:** `Code.gs` paliek V12. RouteLab priekšlikums (darba atvēršana un laiks serverī bez servera vērtējuma, `docs/ROUTELAB-SERVER.md`) ir derīgs, bet **ne šajā laidienā**: jaunu `Code.gs` īpašniekam jāizvieto ar roku. Nākamo versiju sagatavo Studio vienu visiem, ar vispārīgiem nosaukumiem, lai to var lietot arī RoutePlay; RouteLab dod papildinājumu bez esošo izsaukumu maiņas.

## 7. Kad integrācija ir pabeigta

Pirmos trīs punktus vienā būvē pārbauda `tests/family.cjs`: kartīte, RoutePlay distance un RouteLab darbs līdz rezultātam, kopīgais skaitītājs, viena kopija tukšā ierīcē, divu ierīču apvienošana un pilnā dzēšana.

- `engine.mjs check` iziet visiem moduļiem vienā būvē.
- Pilnais cikls strādā katram rezultātu veidam: izsniedz, izpilda, saņem, novērtē, redz RouteMaster skaitītājā un aktivitātē.
- Rezerves kopija ar Go un Lab datiem atjaunojas tukšā ierīcē; divu ierīču sinhronizācija nezaudē nevienu rezultātu.
- Kartītes, kartes un rezultāti no 5.18.0 atveras un vērtējas tāpat.
- Ceļvedis un saskarne ir abās valodās, telefonā un datorā.
