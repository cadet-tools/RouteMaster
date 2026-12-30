# Darba pārņemšana

**Princips (īpašnieka lēmums 2026-12-30):** izstrāde nav piesaistīta nevienam AI pakalpojumam, kontam, aģentam vai sarunai. Jebkurš īpašnieka pilnvarots izstrādātājs vai AI turpina jebkuru moduli tikai no GitHub. Ja kaut kas ir zināms tikai sarunā, darbs nav pabeigts.

Šī lapa ir kārtība. **Kur katrs modulis ir tagad**, stāv tā kartītē `handover/<modulis>.json`; stāstījums ir moduļa STATUS lapā; plāns ir [ROUTE-ROADMAP](ROUTE-ROADMAP.md). Tos pašus datus citur neraksta.

```bash
node scripts/handover.mjs table
```

Komanda parāda visus moduļus: zaru, commit, dzinēju, vai kāds tur strādā, un nākamo uzdevumu. Tā lasa katra moduļa paša zaru, tāpēc rāda tagadējo, nevis pārrakstīto. Zaru nosaukumos vārds `claude` ir tikai vēsturisks; tos nemaina, jo uz tiem norāda testa vides.

## 1. Pārņemu darbu

1. Izlasi [AGENTS.md](../AGENTS.md), šo lapu un [Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100) jaunākos komentārus.
2. `node scripts/handover.mjs check --all`. `FAIL` nozīmē, ka ieraksts ir vecāks par kodu vai nepilnīgs: tici Git, ne tekstam, un vispirms izlabo ierakstu.
3. Atver moduļa kartīti un tajā minēto STATUS lapu. Pārbaudi zaru: `git log -5 origin/<zars>`, atvērtos PR un pēdējās GitHub Actions palaišanas.
4. Trūkst piekļuves? Prasi īpašniekam konkrēto rindu no 3. sadaļas. Iepriekšējā aģenta kontu nelieto, privātu kodu publicēt neprasi. Pārējo darbu tikmēr turpini.
5. Ja kartītē ir `"work": "active"` vai zarā ir šīs dienas commit, tur var strādāt cits. Ieraksti Issue 100, ka gribi pārņemt, un pagaidi atbildi vai īpašnieka ziņu. **Vienu zaru vienlaikus maina tikai viens.** Kad vienošanās ir, ar pirmo commit ieraksti sevi: `"work": "active"` un jaunais `next`.
6. Pirms pirmās izmaiņas palaid kartītē minētos testus. Ja kāds neiziet jau pirms tevis, pieraksti to.

### Tukša mašīna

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
| Publicēšana (`main`) | – | Tikai ar īpašnieka atļauju ([RELEASE](RELEASE.md)) |

Bez privātā repozitorija arī var strādāt: būve ar `tests/routemap-engine-stub.js` (un `ROUTE_MAP_ENGINE_UNPINNED=1`) iziet testus, kuriem īstais dzinējs nav vajadzīgs. Dzinēja pārņemšanu un karšu testus ar īsto dzinēju tad izpilda GitHub.

Noslēpumi vai kods, kas zināms tikai vienam aģentam, nedrīkst rasties. Ja kāda atslēga ir nonākusi repozitorijā, to uzreiz paziņo īpašniekam, lai viņš to nomaina.

## 4. Automātiskā pārbaude

`.github/workflows/handover.yml` pēc katra push zarā, kurā ir kartīte, palaiž `handover.mjs check`. Tas **neaptur izvietošanu**, bet kļūst sarkans, ja:

- kartītē kāds lauks trūkst vai ir tukšs;
- pēc kartītes commit mainīts kods (dokumentu izmaiņas neskaita) vai datums ir vecāks par commit;
- dzinēja versija nesakrīt ar `engine.lock.json` vai STATUS lapu;
- commit nav zarā, STATUS lapas nav;
- kartītē vai STATUS lapā ir kas līdzīgs parolei vai atslēgai.

Uz sava datora tas arī pasaka, ja GitHub tajā pašā zarā ir jaunāki commit, tas ir, strādā kāds cits. Privātā repozitorija kartītes salīdzina tikai tur, kur tam ir piekļuve; GitHub to izlaiž un pasaka. Vai teksts ir saprotams, pārbaude nezina: to pirms nodošanas izlasa cilvēka acīm. Tests: `tests/handover.cjs`.

## 5. Kā tas nonāk pārējos moduļos

Katrs moduļa aģents to pārņem **savā** zarā; Studio citu zarus nemaina:

1. No Studio zara paņem `scripts/handover.mjs`, `tests/handover.cjs`, `.github/workflows/handover.yml`, `docs/HANDOVER.md` un savu kartīti `handover/<modulis>.json`.
2. Savā kartītē izdzēš `"draft": true`, izlabo to un izpilda 2. sadaļu. Studio zarā ir tikai melnraksts pēc moduļa STATUS lapas; līdzko moduļa zarā ir sava kartīte, `table` un `check --all` lasa to.
3. No [AGENTS.md](../AGENTS.md) 4. sadaļas pārņem rindkopu «Pārņemšana».

Kopīgajā integrācijā visas kartītes jau ir atsevišķos failos, tāpēc konfliktu nav.
