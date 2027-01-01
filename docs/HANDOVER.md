# Darba pārņemšana

**Princips (īpašnieka lēmums 2026-12-30):** izstrāde nav piesaistīta nevienam AI pakalpojumam, kontam, aģentam vai sarunai. Jebkurš īpašnieka pilnvarots izstrādātājs vai AI turpina jebkuru moduli tikai no GitHub. Ja kaut kas ir zināms tikai sarunā, darbs nav pabeigts.

Šī lapa ir kārtība. **Kur katrs modulis ir tagad**, stāv tā kartītē `handover/<modulis>.json`; stāstījums ir moduļa STATUS lapā; plāns ir [ROUTE-ROADMAP](ROUTE-ROADMAP.md). Tos pašus datus citur neraksta.

```bash
node scripts/handover.mjs table
```

Komandu palaiž zarā `integration/2027-01`. Tā parāda visus moduļus: zaru, commit, PR, dzinēju, kas kopīgajā būvē vēl jāpārņem, vai kāds tur strādā, testa adresi, kas atlicis un nākamo uzdevumu. Tā lasa katra moduļa paša zaru, tāpēc rāda tagadējo, nevis pārrakstīto. **Aģentu zaros dzinējs ir sens** (0.41.1 vai 0.32.0); kopīgajā būvē visiem ir 0.42.0. Tā nav kļūda, un kartītes to nepārraksta. Zaru nosaukumos vārds `claude` ir tikai vēsturisks; tos nemaina, jo uz tiem norāda testa vides.

## 1. Pārņemu darbu

1. Izlasi [AGENTS.md](../AGENTS.md), šo lapu un [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100) jaunākos komentārus.
2. `node scripts/handover.mjs check --all`. `FAIL` nozīmē, ka ieraksts ir vecāks par kodu vai nepilnīgs: tici Git, ne tekstam, un vispirms izlabo ierakstu. `??` nozīmē, ka zaru tagad nevarēja nolasīt, piemēram, nav piekļuves privātajam repozitorijam; tad pārņemšanas gatavība **nav apstiprināta**.
3. Atver moduļa kartīti un tajā minēto STATUS lapu. Pārbaudi zaru: `git fetch origin +refs/heads/<zars>:refs/remotes/origin/<zars>` un `git log -5 origin/<zars>` (viena zara klonā `git fetch origin` pārējos zarus neatjauno, un `origin/<zars>` var būt vecs), atvērtos PR un pēdējās GitHub Actions palaišanas.
4. Trūkst piekļuves? Prasi īpašniekam konkrēto rindu no 3. sadaļas. Iepriekšējā aģenta kontu nelieto, privātu kodu publicēt neprasi. Pārējo darbu tikmēr turpini.
5. Ja kartītē ir `"work": "active"` vai zarā ir šīs dienas commit, tur var strādāt cits. Ieraksti Issue 100, ka gribi pārņemt, un pagaidi atbildi vai īpašnieka ziņu. **Vienu zaru vienlaikus maina tikai viens.** Kad vienošanās ir, ar pirmo commit ieraksti sevi: `"work": "active"` un jaunais `next`.
6. Pirms pirmās izmaiņas palaid kartītē minētos testus. Ja kāds neiziet jau pirms tevis, pieraksti to.

### Tukša mašīna: kopīgā būve

Izmēģināts 2026-12-30 tukšā mapē, tikai no GitHub, tajā pašā mašīnā un kontā. **Ar citu AI kontu vēl nav izmēģināts.** Vajag Node 22, Git, piekļuvi abiem repozitorijiem un Playwright (zemāk).

```bash
git clone -b integration/2027-01 https://github.com/cadet-tools/RouteMaster.git
```

```bash
git clone -b integration/2027-01 https://github.com/cadet-tools/virtual-compass-v2.git
```

```bash
(cd virtual-compass-v2 && npm ci --prefix engine && npm run build --prefix engine && node v2/scripts/build-route-demo.mjs ../pack && sha256sum engine/dist/engine.js && cat ../RouteMaster/engine.lock.json ../RouteMaster/demo.lock.json)
```

Pēdējā izdod dzinēja un tāfeles kontrolsummas; tām jāsakrīt ar abiem `lock` failiem, citādi vietnes būve apstājas.

```bash
cd RouteMaster && ROUTE_MAP=1 ROUTE_PLAY_DEMO=1 ROUTE_TOOLS_DEMO=1 ROUTE_LAB=1 ROUTE_MAP_ENGINE=$PWD/../virtual-compass-v2/engine/dist/engine.js ROUTE_DEMO_PACK=$PWD/../pack ROUTE_SHORTCODE_URL='' node scripts/build-test-site.mjs ../site/RouteMaster
```

```bash
npx http-server ../site -p 3036
```

```bash
export NODE_PATH=$(npm root -g); node tests/family.cjs http://127.0.0.1:3036/RouteMaster/ && node tests/master-modules.cjs http://127.0.0.1:3036/RouteMaster/
```

Visu moduļu testi, katrs ar savu būvi (ap 15 minūtēm):

```bash
node scripts/engine.mjs check ../virtual-compass-v2/engine/dist/engine.js --current ../virtual-compass-v2/engine/dist/engine.js --board ../pack
```

Pārējo regresiju palaiž GitHub:

```bash
gh workflow run routecheck-baseline.yml --ref integration/2027-01 -f suite=full
```

### Tukša mašīna: viena moduļa zars

Pārbaudīts 2026-12-30 jaunā mapē, tikai no GitHub. Vajag Node 22, Git un piekļuvi abiem repozitorijiem; pārlūka testiem `npm install -g playwright@1.63.0`, `playwright install chromium` un `export NODE_PATH=$(npm root -g)`.

```bash
git clone -b <moduļa zars> https://github.com/cadet-tools/RouteMaster.git
git clone https://github.com/cadet-tools/virtual-compass-v2.git
cd virtual-compass-v2 && git checkout <dzinēja commit no docs/ENGINE.md> && cd engine && npm ci && npm run build && sha256sum dist/engine.js
cd ../../RouteMaster && ROUTE_MAP=1 ROUTE_MAP_ENGINE=../virtual-compass-v2/engine/dist/engine.js node scripts/build-test-site.mjs /tmp/site/RouteMaster
npx http-server /tmp/site -p 3036
node tests/sim-grid-flow.cjs http://127.0.0.1:3036/RouteMaster/
```

Visus moduļu testus ar pareizo būvi katram palaiž `node scripts/engine.mjs check ../virtual-compass-v2/engine/dist/engine.js`; atsevišķs tests galvenē pasaka, kāda būve tam vajadzīga. Kontrolsummai jāsakrīt ar `engine.lock.json`; citādi būve apstājas. Tā var atjaunot arī jebkuru agrāku dzinēju: uzbūvē tā commit.

## 2. Saglabāju un nododu

**Katrā nozīmīgā posmā, bez atgādinājuma**, un vienmēr pirms sesijas beigām, apstāšanās vai lietošanas limita. Limits var pienākt bez brīdinājuma, tāpēc neatliec: saglabā pirms katras garas pārbaudes un pēc katra pabeigta soļa.

1. Commit un push moduļa zarā. Nepabeigtu kodu, kas salauž testa vidi, liek zarā `wip/<modulis>-<datums>` un to nosauc kartītes laukā `open`. `git stash` un vietēji faili pazūd kopā ar mašīnu.
2. Kartītē izlabo `done`, `open`, `knownIssues`, `tests` un `next`. `next` ir viens konkrēts solis, ko var sākt bez jautājumiem.
3. `node scripts/handover.mjs stamp <modulis>` ieraksta commit, dzinēju un datumu. Tad papildina STATUS lapu un [WORK-LOG](WORK-LOG.md).
4. `node scripts/handover.mjs check`, commit, push. Ja darbu beidz, `"work": "free"`.

Lauki: `repository`, `branch`, `commit` (pēdējais koda commit), `pr`, `engine`, `dependsOn`, `testEnvironment` (adrese un kā palaist), `access`, `status`, `done`, `open`, `knownIssues`, `tests` (komanda, rezultāts, datums), `next`, `work`. Tukšs saraksts nav atbilde: ja kļūdu nav, raksti, kā to pārbaudīji. Ja vienā zarā ir vairāki moduļi, `paths` pasaka, kuras mapes ir šī moduļa.

## 3. Piekļuves

Visas piekļuves pieder īpašniekam, un viņš tās dod vai atņem katram atsevišķi. Vērtības nekad neraksta dokumentos, kartītēs, kodā, žurnālos vai Issue 100: raksta tikai, **kas** vajadzīgs un **no kā** to saņem.

| Kas | Kam vajag | Kā saņem |
|---|---|---|
| Rakstīšana `cadet-tools/RouteMaster` | visiem | Īpašnieks GitHub pievieno kontu vai aģenta lietotni. Lasīt var bez atļaujas |
| `cadet-tools/virtual-compass-v2` (privāts) | dzinējam, V2, tāfelei; pārējiem lasīšana, lai lokāli uzbūvētu `engine.js` | Tāpat; tikai šim repozitorijam |
| Testa vides piekļuves frāze | kas testa vidi atver pārlūkā | Īpašnieks pasaka privāti |
| Cloudflare un frāze izvietošanai | nevienam personīgi | Jau ir GitHub noslēpumos `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `TEST_PHRASE`; pietiek ar push ([TEST-ENV](TEST-ENV.md)). Jaunam repozitorijam tos ievada īpašnieks |
| Google Apps Script un OAuth klients | tikai servera izvietošanai | Dara īpašnieks ([APPS-SCRIPT](APPS-SCRIPT.md)) |
| Atsevišķs Google testa projekts kopīgajai adresei un testa konts ([GOOGLE-SYNC](GOOGLE-SYNC.md)) | kas pārbauda Google Drive starp ierīcēm | Izveido un atļauj īpašnieks; savu personīgo kontu nelieto. Kamēr tā nav, Google daļas statuss ir BLOĶĒTS |
| Publicēšana (`main`) | – | Tikai ar īpašnieka atļauju ([RELEASE](RELEASE.md)) |

**Iepriekšējā AI konta paroli, sarunu vai failus neprasa nekad:** tie nav vajadzīgi. Ko prasīt īpašniekam pirms sākuma: rakstīšanu `RouteMaster`; privāto repozitoriju (lasīt, bet dzinēja, V2 un tāfeles uzturētājam arī rakstīt); testa vides frāzi. Oficiālo apzīmējumu pakas nepublicē, kamēr nav skaidri lietošanas noteikumi ([MAP-SYMBOLS](MAP-SYMBOLS.md)).

Bez privātā repozitorija arī var strādāt: būve ar `tests/routemap-engine-stub.js` (un `ROUTE_MAP_ENGINE_UNPINNED=1`) iziet testus, kuriem īstais dzinējs nav vajadzīgs. Dzinēja pārņemšanu un karšu testus ar īsto dzinēju tad izpilda GitHub.

Noslēpumi vai kods, kas zināms tikai vienam aģentam, nedrīkst rasties. Ja kāda atslēga ir nonākusi repozitorijā, to uzreiz paziņo īpašniekam, lai viņš to nomaina.

## 4. Automātiskā pārbaude

`.github/workflows/handover.yml` pēc katra push zarā, kurā ir kartīte, palaiž `handover.mjs check`. Tas **neaptur izvietošanu**, bet kļūst sarkans, ja:

- kartītē kāds lauks trūkst vai ir tukšs;
- pēc kartītes commit mainīts kods (dokumentu izmaiņas neskaita) vai datums ir vecāks par commit;
- dzinēja versija nesakrīt ar `engine.lock.json` vai STATUS lapu;
- commit nav zarā, STATUS lapas nav;
- kartītē vai STATUS lapā ir kas līdzīgs parolei vai atslēgai.

Uz sava datora tas arī pasaka, ja GitHub tajā pašā zarā ir jaunāki commit, tas ir, strādā kāds cits. Privātā repozitorija kartītes salīdzina tikai tur, kur tam ir piekļuve.

**Pēc push pārbauda tikai šī zara kartīti.** Visus moduļus kopā pirms nodošanas pārbauda ar `check --all` vai GitHub ar roku: Actions → «Pārņemšana» → Run workflow zarā `integration/2027-01`; tabula ir palaišanas kopsavilkumā. Beigu kods: 0 – viss nolasīts un kārtībā, 1 – kaut kas neatbilst, 2 – kļūdu nav, bet kaut ko nevarēja salīdzināt. GitHub privāto repozitoriju neredz, tāpēc tur dzinējs un V2 vienmēr ir `??`, un gatavību apstiprina tikai vietēja `check --all` ar abiem repozitorijiem.

 Vai teksts ir saprotams, pārbaude nezina: to pirms nodošanas izlasa cilvēka acīm. Tests: `tests/handover.cjs`.

## 5. Kā tas nonāk pārējos moduļos

Katrs moduļa aģents to pārņem **savā** zarā; Studio citu zarus nemaina:

1. No Studio zara paņem `scripts/handover.mjs`, `tests/handover.cjs`, `.github/workflows/handover.yml`, `docs/HANDOVER.md` un savu kartīti `handover/<modulis>.json`.
2. Savā kartītē izdzēš `"draft": true`, izlabo to un izpilda 2. sadaļu. Studio zarā ir tikai melnraksts pēc moduļa STATUS lapas; līdzko moduļa zarā ir sava kartīte, `table` un `check --all` lasa to.
3. No [AGENTS.md](../AGENTS.md) 4. sadaļas pārņem rindkopu «Pārņemšana».

Kopīgajā integrācijā visas kartītes jau ir atsevišķos failos, tāpēc konfliktu nav.
