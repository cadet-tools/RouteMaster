# Tiešsaistes testa vide

Statuss (2026-12-23): **darbojas**, <https://routemaster-tests.cadet-latvia.workers.dev>. Publisko versiju šī vide nemaina: to publicē tikai `main`.

```mermaid
flowchart LR
    U[Dators vai telefons] -->|piekļuves frāze| W[routemaster-tests]
    W --> R[RouteMaster, RouteMap, RouteCards, RouteWrite, RouteCheck]
    W --> S[Testa serveris: Code.gs]
    W -->|iekšēji| V[virtual-compass-v2-tests]
    P[Privātais repozitorijs] -->|dzinēja būve| K[(Privāta krātuve)]
    K -->|versija no engine.lock.json| R
    P --> V
```

## Kā tā darbojas

- **Viena saite:** <https://routemaster-tests.cadet-latvia.workers.dev>. Sākumlapa ved uz visiem moduļiem un rāda versiju un atjaunināšanas laiku.
- **Ieeja:** viss, izņemot ikonas un `manifest.webmanifest`, ir aiz piekļuves frāzes. Ierīce to atceras 180 dienas. Uzdevuma saite vai QR pēc frāzes turpinās tajā pašā adresē. Dalībniekiem testā frāze jāievada vienreiz. Mainot `TEST_PHRASE`, visas ierīces tiek izrakstītas. To pašu bez jaunas frāzes panāk, palielinot `TICKETS` failā `test-env/worker.mjs`. Pēc 10 nepareiziem mēģinājumiem no vienas adreses ieeja apstājas uz 10 minūtēm.
- **Serveris:** `server/apps-script/Code.gs` bez izmaiņām, bet uz Cloudflare krātuves (`test-env/server.mjs`), adresē `/server/exec`. Tāpēc īsie kodi un attālinātās aktivitātes strādā, un servera izmaiņas nonāk testā kopā ar pārējo kodu.
- **Īstais Apps Script:** ja `test-env/server.json` ir norādīta atsevišķa V11 izvietojuma `/exec` adrese, lietotne strādā ar to, un e-pasts tiešām tiek sūtīts. Būve atsakās no publiskā servera adreses. Automātiskie testi arī tad lieto iebūvēto serveri, lai netērētu kvotas un nesūtītu vēstules; tikai darbs `apps-script` iziet klātienes un attālināto ceļu ar īsto. Izvietošana: [APPS-SCRIPT.md](APPS-SCRIPT.md), sadaļa «Testa serveris».
- **Atjaunināšana:** `.github/workflows/test-env.yml` pēc katras izmaiņas integrācijas zarā palaiž ātros testus, uzbūvē, izvieto un pārbauda vietni. V2 un dzinēju tāpat izvieto privātais repozitorijs. Ja mainīts dzinējs, pirms izvietošanas iziet visu moduļu testi, citādi paliek iepriekšējā versija ([ENGINE](ENGINE.md)). Pēc tam ar īstu pārlūku vidē iziet `map-to-grade`, `activity-modes` un `notices-devices`. Ja kāds solis neizdodas pirms izvietošanas, paliek iepriekšējā versija.
- **Zars:** pašlaik `claude/project-thread-yow1nj`. Ja integrācijas zars mainās, nomaini `branches` darbplūsmā.
- **Versija:** `5.14.0` vietā ir `5.14.0NNNNN`, kur pēdējie cipari ir izmaiņu skaits. Bez tā atvērtās lapas nepiedāvātu jauno versiju.

## RouteGo adrese

<https://routego-tests.cadet-latvia.workers.dev>, īpašnieka atļauja 2026-12-28. Atsevišķs Worker `routego-tests` tajā pašā Cloudflare kontā.

- To izvieto tikai `.github/workflows/routego-env.yml` no zara `claude/project-thread-ul0i95`. `routemaster-tests` un publisko vidi tas neaiztiek.
- Lieto to pašu `test-env/` kodu ar `TEST_ENV=routego`: savs `test-env/routego/wrangler.json` un sākumlapa, sava datu glabātuve, vienmēr iebūvētais serveris (īsto testa Apps Script nelieto), bez V2.
- Piekļuves frāze ir tā pati, bet jāievada atsevišķi. Dalībnieki un izvietotāji to ievada vienreiz, **pirms** iet ārā: bez interneta ieejas lapa nestrādā.
- Lapa `/RouteMaster/routego/paraugi/` sagatavo gatavas distances un rāda aprobācijas soļus; `sim.js` dalībnieka lapā simulē GPS, ja to ieslēdz paraugu lapā. Abus ieliek tikai būve ar `ROUTE_GO_DEMO=1`, ko ieslēdz `TEST_ENV=routego`.
- Google sinhronizācija tur nestrādā, jo adrese nav Google klientā.
- Pieprasījumu kvota ir kopīga visam kontam. Izmaiņas tikai dokumentos neko neizvieto.
- Atslēgšana: izdzēst darbplūsmu un Cloudflare panelī Worker `routego-tests`.

## RoutePlay adrese

<https://routeplay-tests.cadet-latvia.workers.dev>, īpašnieka atļauja 2026-12-29. Atsevišķs Worker `routeplay-tests` tajā pašā Cloudflare kontā.

- To izvieto tikai `.github/workflows/routeplay-env.yml` no zara `claude/project-thread-kjxsnr`. Studio, RouteGo un publisko vidi tas neaiztiek.
- Darbojas kā RouteGo adrese (iepriekšējā sadaļa), tikai ar `TEST_ENV=routeplay`, savu `test-env/routeplay/wrangler.json` un RoutePlay paraugiem `/RouteMaster/routeplay/demo/`.
- Piekļuves frāze ir tā pati, bet jāievada atsevišķi, **pirms** iet ārā.
- Atslēgšana: izdzēst darbplūsmu un Cloudflare panelī Worker `routeplay-tests`.

## RouteTools un RouteDemo adrese

<https://routedemo-tests.cadet-latvia.workers.dev>, īpašnieka atļauja 2026-12-28. Atsevišķs Worker `routedemo-tests`; ieeja ar to pašu piekļuves frāzi.

- Izvieto tikai `.github/workflows/routedemo-env.yml` no zara `claude/project-thread-8yfqub`. `routemaster-tests`, `routego-tests`, V2 un publisko vidi tas neaiztiek.
- Tas pats `test-env/` kods ar `TEST_ENV=demo`: savs `test-env/demo/wrangler.json` un sākumlapa, sava datu glabātuve, vienmēr iebūvētais serveris, bez V2.
- Tāfeli ņem no privātas Cloudflare krātuves `route-demo-pack` (`test-env/demo/pack.mjs`) pēc `demo.lock.json`. To tur ieliek privātā repozitorija darbplūsma `route-demo-pack.yml`. Dzinēja krātuvi `route-map-engine` tikai lasa.
- Pārbaude: `smoke.mjs` (bez frāzes viss, arī tāfele, ir slēgts), tad `tests/route-tools.cjs` un `tests/route-demo.cjs` pret izvietoto adresi.
- Atslēgšana: izdzēst abas darbplūsmas, Worker `routedemo-tests` un krātuvi `route-demo-pack`.

## RouteLab adrese

<https://routelab-tests.cadet-latvia.workers.dev>, īpašnieka atļauja 2026-12-30. Atsevišķs Worker `routelab-tests`; ieeja ar to pašu piekļuves frāzi.

- Izvieto tikai `.github/workflows/routelab-env.yml` no zara `claude/project-thread-vvah3j`. Citas vides un publisko versiju tas neaiztiek.
- `TEST_ENV=lab`: savs `test-env/lab/wrangler.json` un sākumlapa, sava datu glabātuve, iebūvētais serveris, bez V2 un bez RouteDemo tāfeles. Dzinēja krātuvi tikai lasa.
- Pārbaude: `route-lab.cjs` pirms izvietošanas, tad `smoke.mjs` un tas pats tests pret izvietoto adresi.
- Atslēgšana: izdzēst darbplūsmu un Worker `routelab-tests`.

## Kopīgā integrācijas adrese

<https://routemaster-integration-tests.cadet-latvia.workers.dev>, īpašnieka atļauja 2026-12-30. Atsevišķs Worker `routemaster-integration-tests`; ieeja ar to pašu piekļuves frāzi. Te visi moduļi ir vienā būvē: kopīgā aprobācija notiek šeit.

- Izvieto tikai `.github/workflows/integration-env.yml` no zara `integration/2027-01`. Citas vides un publisko versiju tas neaiztiek.
- `TEST_ENV=integration`: savs `test-env/integration/wrangler.json` un sākumlapa ar saitēm uz visiem moduļiem, sava datu glabātuve, iebūvētais serveris. V2 zem `/v2/` ir atsevišķa būve no privātā repozitorija zara `integration/2027-01` (iekšējs Worker `virtual-compass-v2-integration-tests`, darbplūsma «V2 kopīgajai videi»); Studio V2 testa versiju tas neskar.
- Vispirms sešos paralēlos darbos iziet visu moduļu testi (`engine.mjs check`) un `tests/family.cjs`; izvieto tikai, ja izdevās visi. Pēc tam `smoke.mjs` un pieci moduļu ceļi izvietotajā vidē.
- Dzinēju un tāfeli ņem no privātajām krātuvēm pēc `engine.lock.json` un `demo.lock.json`. Tāfeli tur ieliek privātā repozitorija darbplūsma `route-demo-pack.yml` no zara `integration/2027-01`.
- Licenču serveris (`/licences/`, administratora panelis) ir atsevišķs Worker `routemaster-licences-test` ar savu D1; to izvieto privātā repozitorija darbplūsma `licences-test.yml` ([ACCOUNTS-LICENSING](ACCOUNTS-LICENSING.md), 2. un 13. sadaļa). Administratora panelim ir sava adrese `routemaster-admin-test.cadet-latvia.workers.dev`. Ja licenču serveris neatbild, lapas atveras kā līdz šim un der pēdējā licences pārbaude.
- Šajā adresē **jaunu** darbu izveido un izdod ar licenci (`ROUTE_LICENCES=enforce`). Automātiskie testi izvietotajā vidē strādā ar izdomātu licenci un servera atļauju, ko pēc galvenes `x-route-test` paraksta tikai tas, kas zina frāzi (`test-env/run-test.cjs`).
- Izdotās dalībnieka saites atveras bez frāzes (`test-env/pass.mjs`); demonstrācija ir `/RouteMaster/demo/start.html`.
- Beta testētājs ienāk ar Google kontu, nevis frāzi, un redz tikai panelī atļautos moduļus (`test-env/beta.mjs`, tests `tests/beta-entry.cjs`; izvietotajā vidē ar īstu Google `test-env/licence-pages.cjs`; [ACCOUNTS-LICENSING](ACCOUNTS-LICENSING.md), 9. sadaļa).
- Google šajā adresē lieto publisko klientu, bet savu Drive mapi un failu nosaukumus (`ROUTE_DRIVE_SPACE`); dati ar publisko vidi nesajaucas. Instrukcija un stāvoklis: [GOOGLE-SYNC](GOOGLE-SYNC.md). Divu ierīču apvienošanu pārbauda testi.
- Atslēgšana: izdzēst darbplūsmu un Worker `routemaster-integration-tests`.

## Cloudflare dienas limits

Bezmaksas plānā ir 100 000 pieprasījumu dienā, un to skaita arī par katru lapas failu, jo viss iet caur piekļuves pārbaudi. Kad limits iztērēts, visa vide līdz 00:00 UTC atbild 429, arī īpašniekam. Tāpēc:

- `run-test.cjs` katru failu no vides paņem vienu reizi testa darbā un pēc tam atbild no atmiņas; ieeja arī ir viena. Tiešsaistē vienmēr iet serveris, `/versija.json` un `/pasts`. Šādi testi nepārbauda pārlūka kešošanu un service worker tiešsaistē.
- `smoke.mjs` joprojām pārbauda katru failu (ap 470 pieprasījumu) un pie 429 uzreiz pasaka iemeslu.
- Seši pārlūka testi lokāli patērē ap 1700 pieprasījumu (agrāk vismaz 13 500). Testa beigās žurnālā ir paņemto failu skaits.
- Vairākas izmaiņas labāk apvienot vienā izvietošanā.

## Datu nodalīšana

- Cita adrese, tāpēc pārlūka dati (`localStorage`, IndexedDB) ir atsevišķi no publiskās versijas. GitHub Pages mapē tie būtu kopīgi, jo visām `cadet-tools.github.io` lapām ir viena izcelsme.
- Testa būvē nav publiskā servera adreses, un izstrādātāja panelī to nevar pievienot.
- Google pieslēgšanās un Drive sinhronizācija strādā tieši tāpat kā publiskajā versijā, ar to pašu Google klientu (īpašnieka lēmums 2026-12-24). Tāpēc vienā Google kontā abām versijām ir viena sinhronizācija ar vienu paroli: testa vide prasa jau esošo paroli, citu noraida un neko nepārraksta, bet ar pareizo paroli dati kļūst kopīgi. Atsevišķai sinhronizācijai vajag citu Google kontu; īpašnieks testam lieto atsevišķu.
- E-pasta vēstules, arī savienošanas kods, paliek vides pastkastē `/pasts` (pēdējās 100, adrese saīsināta). Īstu e-pastu testa serveris nesūta.

## Pirmkoda aizsardzība

Pārlūkam piegādātu kodu nevar noslēpt: kas var atvērt lapu, var to izlasīt. Tāpēc aizsargā ieeju, nevis kodu. Dzinējs ir saspiests un bez avota kartēm. Tas nav ne publiskajā repozitorijā, ne Actions artefaktos vai žurnālos. Kam iedod frāzi, tam dzinēja būve ir pieejama. Pirmkods ar komentāriem un vēsturi paliek privātajā repozitorijā. Publiskai produkcijas versijai šīs ieejas nebūs, tāpēc lēmums par dzinēja publicēšanu paliek atsevišķs.

## Pieslēgšana (jau izdarīta)

1. Cloudflare bezmaksas konts; panelī atver «Workers & Pages», lai kontam rodas `workers.dev` adrese.
2. API atslēga no veidnes «Edit Cloudflare Workers».
3. GitHub noslēpumi (Settings → Secrets and variables → Actions):

| Noslēpums | `RouteMaster` | `virtual-compass-v2` |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | jā | jā |
| `CLOUDFLARE_ACCOUNT_ID` | jā | jā |
| `TEST_PHRASE` (vismaz 12 zīmes) | jā | nē |

4. Vispirms jāpalaiž privātā repozitorija darbplūsma, jo tā izveido V2 un dzinēja krātuvi, pēc tam šī.

5. Google sinhronizācijai: esošā OAuth klienta «Authorized JavaScript origins» jāpievieno `https://routemaster-tests.cadet-latvia.workers.dev`.

Bez noslēpumiem darbplūsma neko nedara un beidzas bez kļūdas.

## Lokāli

```
node test-env/build.mjs <engine.js>
npx wrangler dev -c test-env/wrangler.json -c ../virtual-compass-v2/test-env/wrangler.json --env-file <fails ar TEST_PHRASE>
TEST_PHRASE=… node test-env/smoke.mjs http://localhost:8787
TEST_PHRASE=… node test-env/run-test.cjs http://localhost:8787 tests/activity-modes.cjs
```

`run-test.cjs` palaiž esošu pārlūka testu pret vides īsto serveri un apstājas, ja lapa mēģina sasniegt publisko. Lokāli iziet `activity-modes` un `map-to-grade`. `map-remote`, `v5120-flow` un līdzīgi testi skatās imitētā servera iekšienē, tāpēc tos laiž kā līdz šim.

## Robežas

- Cloudflare nav Apps Script: ātrums, kvotas un izvietošana atšķiras. Pirms publicēšanas V11 joprojām jāpārbauda īstajā Apps Script.
- Vispirms izvieto lapu, tad īpašnieks izvieto serveri. Tāpēc pārbaude pieņem arī vienu versiju vecāku Apps Script un par to brīdina.
- Divu ierīču sinhronizāciju `notices-devices` un `sync-devices` pārbauda ar vides īsto serveri, bet imitētu Google. Īsta Google pieteikšanās jāizmēģina ar roku.
- E-pastā pārbauda saturu, skaitu un adresātu, nevis piegādi īstā pastkastē: to dara Google Apps Script.
- Bezmaksas plānā ir 100 000 pieprasījumu dienā; katrs lapas fails ir viens pieprasījums.
