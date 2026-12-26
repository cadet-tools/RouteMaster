# Izstrādes uzdevums: savas kartes ģeogrāfiskā piesaiste

Sagatavots 2026-12-26 pēc īpašnieka prasībām. Statuss: **izstrādāts un automātiski pārbaudīts** (2026-12-26, dzinējs 0.21.0), gaida praktisko aprobāciju; stāvoklis ir [STUDIO-STATUS.md](STUDIO-STATUS.md). Atšķirība no uzdevuma: karte tikai ar mērogu ir shēma v5, jo v4 jau bija simulētais režģis. Vieta plānā: [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md), 1. posms.

## 1. Mērķis

Vadītājs atver savu karti (attēlu vai PDF lapu), atzīmē vienas un tās pašas vietas tajā un tiešsaistes kartē un redz, cik precīza ir piesaiste. Precizitāti apliecina **neatkarīgi pārbaudes punkti**, kas piesaistei nav izmantoti.

| Īpašnieka lēmums (2026-12-26) | Ko tas nozīmē |
|---|---|
| Kalibrēšana pirms simulētā režģa | Simulētā režģa zarus šajā darbā neaiztiek |
| Mērķis ir līdz 10 m **katrā** neatkarīgajā pārbaudes punktā | Noklusējums 10 m; mērķis nav sasniegts, ja kaut viens pārbaudes punkts ir ārpus robežas, arī ja RMSE ir laba |
| Papildus rāda kopējo RMSE un lielāko konstatēto kļūdu | Abas redzamas vienmēr, kad tās var aprēķināt; spriedumu tās neaizstāj |
| Robežas ir konfigurējamas, nevis stingras | Pārsniegšana rada brīdinājumu, nevis bloķē saglabāšanu |
| Manuālā mēroga kalibrēšana paliek atsevišķa | Karte bez ģeogrāfiskas piesaistes saņem tikai mērogu |
| Viss kopīgajā dzinējā | Aprēķins un logs ir `mapEngine`; moduļi tos tikai izsauc |

**Papildinājums pēc aprobācijas (2026-12-26, dzinējs 0.22.0).** Kalibrēšanai ir trīs veidi, un tos var mainīt jebkurā brīdī, nezaudējot punktus: «Abas kartes blakus» (Misija), «Pa vienai kartei» (VK2) un «Ar koordinātām» (manuāli). Izvēle atveras pati pēc savas kartes ielikšanas.

## 2. Kas jau ir un kas trūkst

Avoti: dzinējs 0.20.4; [V2 PR 44](https://github.com/cadet-tools/virtual-compass-v2/pull/44) (`cef2fb4`, `9add603`); Studio commit `5b2ce6f`; Misija [`align.js`](https://github.com/cadet-tools/misija/blob/d0d0b3436b211e9ccc5e2a56226a54b587fb77c0/align.js); VK2 [`admin.html`](https://github.com/cadet-tools/VK2/blob/c0a975ed5c215b1e0409f5035a16ab06e1893c3a/admin.html).

| Prasība | Stāvoklis | Darbs |
|---|---|---|
| Vairāki kalibrēšanas punkti | Ir: 2–20; no 4 punktiem afīna piesaiste (`calibrate`) | – |
| Divas kartes blakus, meklēšana, slāņa izvēle | Ir PR 44 | Pārnest |
| Regulējams pārklājuma caurspīdīgums | Ir PR 44, slīdnis 0–100 % | Pārnest |
| Katra punkta kļūda metros | Ir PR 44 un `5b2ce6f` | Pārnest |
| Punktu labošana | PR 44: vilkšana abās kartēs, dzēšana, atsaukšana | Pievienot «Labot» vienam punktam (kā Misija) un punkta pagaidu izslēgšanu |
| Pāru faila imports un eksports Misija/VK2 formātā | Ir PR 44 | Pārnest; pārbaudīt ar īstu failu |
| Kopējā RMSE | **Nav.** `residualM` ir *lielākā* kļūda, nevis RMSE | Jauns |
| Neatkarīgi pārbaudes punkti | **Nav** ne PR 44, ne Misija, ne VK2 | Jauns |
| Konfigurējama robeža, noklusējums 10 m | **Nav.** Dzinējā ir fiksēts brīdinājums 0,3 % no diagonāles; Misija ir fiksēti 10 un 25 m | Jauns |
| Manuālā mēroga kalibrēšana | V1 `12-precision-calibration.js` un V2 `local-km.js` (1 km pa horizontāli un vertikāli). Dzinējā un Studio **nav** | Jauns dzinējā pēc V2 parauga |

No VK2 **neņem kļūdas formulu**: `residualMeters` rēķina Web Mercator vienībās, kas Latvijas platumā ir ap 1,8 reizes lielākas par metriem dabā. Dzinējs rēķina LKS-92 plaknē. VK2 pāru fails ir derīgs.

## 3. Aprēķins

- Kļūda punktam: attālums LKS-92 plaknē starp piesaistes aprēķināto un tiešsaistes kartē norādīto vietu, metros.
- `RMSE = √(Σ d² / n)`. RMSE un lielāko kļūdu ar punkta numuru rāda **atsevišķi** kalibrēšanas punktiem un pārbaudes punktiem. Tās nesajauc.
- Pārbaudes punkts nekad nepiedalās piesaistes aprēķinā. Ja to pārvērš par kalibrēšanas punktu, precizitāti rēķina no jauna.
- Ar 2 kalibrēšanas punktiem to kļūda nav zināma, ar 3–4 tā izskatās labāka, nekā ir. Tāpēc spriedumu dod tikai pārbaudes punkti.

| Stāvoklis | Kad | Ko rāda |
|---|---|---|
| Nav pārbaudīta | Nav pārbaudes punktu | «Precizitāte nav pārbaudīta. Pievieno pārbaudes punktu.» |
| Mērķī | Visi pārbaudes punkti robežā | Lielākā kļūda, RMSE, punktu skaits |
| Ārpus mērķa | Kāds pārbaudes punkts pārsniedz robežu | Brīdinājums: kuri punkti un par cik; lielākā kļūda, RMSE; karti drīkst saglabāt |

Ieteikums lietotājam: 4–6 kalibrēšanas punkti pie dažādām malām un vismaz 2 pārbaudes punkti citur. Tas ir padoms, nevis nosacījums. Arī tiešsaistes kartei ir sava kļūda; to pasaka.

## 4. Dati

`source.calibration` papildina, neko nepārdēvējot:

```json
{
  "grid": "lks92",
  "pairs": [{"x": 120.5, "y": 88, "e": 506000, "n": 312000}],
  "residualM": 6.1,
  "checks": [{"x": 900, "y": 640, "e": 509000, "n": 309500}],
  "targetM": 10
}
```

- `pairs` un `residualM` saglabā nozīmi, tāpēc vecās kartes strādā nemainītas. RMSE un stāvokli rēķina, nevis glabā. `checks` un `targetM` nav obligāti. Nosaukumi ir priekšlikums.
- Projekta shēmai jauna versija šiem laukiem nav vajadzīga: `calibration` saturs jau pieder dzinējam. Jāpārbauda, ka 5.18.0 šādu karti atver.
- **Slazds:** `apps/map/participant.js` dalībnieka kartē iekopē visu `calibration`, bet pārbaude pieļauj tikai `grid`, `pairs`, `residualM`. Jākopē tikai šie trīs lauki; citādi uzdevumu nevarēs atvērt, un pārbaudes punkti nonāks pie dalībnieka.
- Agrāk izdotu uzdevumu kontrolsummas nedrīkst mainīties.
- Pāru fails paliek Misija/VK2 formātā. Pārbaudes punktus tajā raksta atsevišķā laukā, lai vecie rīki failu joprojām lasa.
- Pārkalibrēšana maina kartes `revision`. Izdotās versijas un uzdevumi paliek pie savas piesaistes.

**Manuālais mērogs** ir atsevišķs avota stāvoklis, nevis ģeogrāfiska kalibrēšana. Priekšlikums: `georef: "scaled"` ar metriem uz pikseli pa abām asīm. Tam vajag jaunu shēmas `v`. Nākamais brīvais publicētajā kodā ir 4, bet to jau lieto nepublicētais simulētā režģa zars. Ieteikums: mērogs ņem v4, simulētais režģis pēc pārcelšanas v5.

| | Bez kalibrēšanas | Tikai mērogs | Ģeogrāfiskā piesaiste |
|---|---|---|---|
| Punkti, druka kā attēls | jā | jā | jā |
| Attālumi, instrumentu izmērs, druka mērogā | nē | jā | jā |
| Koordinātas, LKS-92 un MGRS režģis, direkcijas leņķis | nē | nē | jā |
| Nodošana RouteCards ar koordinātām | nē | nē | jā |
| GPS atzīmes RouteGo | nē | nē | jā, ar redzamu precizitātes stāvokli |

## 5. Kur kas dzīvo

| Vieta | Darbs |
|---|---|
| Dzinējs `engine/geo`, `engine/project/place.js` | Aprēķins: kļūdas, RMSE, pārbaudes punkti, stāvoklis; mērogs |
| Dzinējs `engine/calibration/` | Logs, pārklājums, pāru fails; mēroga nomērīšana |
| `apps/map/editor.js` | Pogas «Piesaistīt tiešsaistes kartei» un «Tikai mērogs», koordinātu ievade ar roku, saglabāšana |
| `apps/map/participant.js`, `model.js` | Dalībnieka kopijas lauki, pārbaude |

Dzinēja saskarne (priekšlikums): `calibrate(source, pairs, { checks, targetM })` atdod arī `rmsM`, `checkResiduals`, `checkRmsM` un `accuracy` (`unchecked`, `within`, `outside`). Esošie atbildes lauki nemainās. `matchCalibration` atdod pārus un pārbaudes punktus; pašreizējais PR 44 atdod tikai pāru sarakstu, tāpēc to maina pirms pirmā laidiena, nevis vēlāk.

| Modulis | Ko lieto |
|---|---|
| RouteMap Studio | Visu; vienīgā vieta, kur piesaisti saglabā kartes projektā |
| RouteDemo | Visu savai kartei uz tāfeles, arī tikai mērogu |
| RouteLab | Piesaistītu karti; vēlāk piesaistes treniņu ar to pašu aprēķinu |
| RouteGo | Piesaistītu karti un precizitātes stāvokli pirms GPS |
| RouteWrite | Tikai gatavu piesaisti; kalibrēšanas loga dalībniekam nav |

## 6. Darba soļi

Katrs solis ir atsevišķi pārbaudāms. A–C var nodot testa vidē bez D.

**A. Pārnešana.** Jauni zari no aktuālā `main` un dzinēja 0.20.4. Pārcelt `cef2fb4`, `9add603` un `5b2ce6f`; konflikts gaidāms tikai `ROUTEMAP-MODEL.md`. No PR 71 neko citu neņem. Palaist esošos dzinēja testus, `tests/behaviour` un `tests/map-calibrate.cjs`.

**B. Precizitātes kontrole dzinējā.** RMSE, pārbaudes punkti, robeža, stāvoklis; vienību testi ar zināmu patiesību. Vecais izsaukums bez jaunajiem parametriem dod to pašu rezultātu.

**C. Saskarne.**
1. Punktu sarakstā katram punktam veids «kalibrēšana» vai «pārbaude», kļūda metros, «Labot», «Izslēgt», «Dzēst». Pārbaudes punkts kartē ir ar citu zīmi, ne tikai citu krāsu.
2. Kopsavilkums: abas RMSE, abas lielākās kļūdas, stāvoklis, robežas lauks (10 m).
3. Precizitātes stāvoklis redzams arī kartes projektā un pirms nodošanas citiem moduļiem.
4. Latviski un angliski, gaišs un tumšs, dators un telefons; tekstos «pārbaudes punkts» un «vidējā kvadrātiskā kļūda (RMSE)».

**D. Tikai mērogs.** Divi nogriežņi ar zināmu garumu (noklusējums 1 km, garumu var mainīt) pa horizontāli un vertikāli, kā V1 un V2. Mērogu var vēlāk aizstāt ar ģeogrāfisku piesaisti; punkti paliek. Shēmas versija pēc 4. sadaļas.

**E. Laidiens testa vidē.** Dzinēja versija, būve, `engine.lock.json`, dokumenti, `WORK-LOG.md`. Dzinēja numurs: PR 44 paredzēja 0.22.0 pēc simulācijas; tagad kalibrēšana ir 0.21.0, simulētais režģis nākamais. Kandidāti `0.21.0-rc1…rc3` pieder simulācijai, tāpēc to būves no jauna neizmanto.

## 7. Pieņemšana

Automātiski:

1. Zīmēta karte ar zināmu mērogu un pagriezienu: kļūdas un RMSE sakrīt ar patiesību, nevis ar paša dzinēja atbildi.
2. Pārbaudes punkta pārvietošana nemaina piesaisti; kalibrēšanas punkta pārvietošana maina.
3. Viens pārbaudes punkts 12 m nobīdē, pārējie precīzi (RMSE zem 10 m), dod «ārpus mērķa» pie 10 m un «mērķī» pie 15 m; saglabāt var abos gadījumos.
4. Publicētas 5.18.0 kartes un izdoti uzdevumi atveras nemainīti; dalībnieka kopijā nav pārbaudes punktu.
5. Karte tikai ar mērogu: attālums ir pareizs, koordinātu un režģa nav, nodošana ar koordinātām ir atteikta ar paskaidrojumu.
6. `map-to-grade` un `write-map-panel` ar īsto dzinēju.

Praktiski, kopā ar īpašnieku:

1. Viena teritorija kā attēls un kā PDF lapa; 4–6 kalibrēšanas un vismaz 2 pārbaudes punkti katrai. Mērķis: katrs pārbaudes punkts līdz 10 m. Pierakstīt kartes avotu, mērogu, izmēru, lapu un visas kļūdas.
2. Īsts Misija vai VK2 pāru fails.
3. Aizvērt un atvērt vēlreiz: piesaiste, KP, attālums un režģis ir tie paši. Izdruka mērogā 1:25 000: 1 km ir 4 cm.
4. Telefonā: pārklājums un punkta labošana ar pirkstu.
5. Mazā paraugkarte ar startu, diviem KP un finišu, ko vēlāk lieto RouteGo un RouteLab.

Ja īsta karte mērķi nesasniedz, vispirms noskaidro cēloni (skenējuma deformācija, ģeneralizācija kartē, tiešsaistes kartes kļūda). Robežu nepielāgo, lai pārbaude izdotos. Salocītu vai slīpi fotografētu karti afīnā piesaiste pilnībā neiztaisno; sarežģītāku modeli pievieno tikai tad, ja mērījumi to prasa.

## 8. Šajā darbā nav

Simulētais režģis, maršrutu plānotājs un GPX, jauni moduļi, mērījumu matemātikas maiņa, publicēšana. Misija un VK2 nemaina.
