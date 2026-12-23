# Testi Firefox un WebKit

`swap.cjs` palaiž esošos Chromium testus Firefox vai WebKit (Safari dzinējā). Testu failus tas nemaina.

```
TEST_BROWSER=webkit NODE_OPTIONS="--require $PWD/tests/other-browsers/swap.cjs" node tests/v5120-flow.cjs <vietne>
TEST_BROWSER=firefox NODE_OPTIONS="--require $PWD/tests/other-browsers/swap.cjs" node tests/map-to-grade.cjs <vietne ar ROUTE_MAP>
```

- `TEST_PRIVATE=1`: WebKit privātais logs. Tur IndexedDB nepieņem Blob, tāpēc šis režīms ir jāpārbauda atsevišķi.
- `TEST_SERVICE_WORKERS=1`: WebKit atstāj servisa darbinieku ieslēgtu; testam pašam jāaptur serveris, `setOffline` neko nedara.
- `TEST_NO_FULLSCREEN=1`: bez pilnekrāna arī datorā. Vajag `module-flow`.

Pārlūkiem jābūt tieši no uzstādītās Playwright versijas: `npx playwright install firefox webkit`. Ja to serveris nav sasniedzams, tie paši faili ir oficiālajā attēlā `mcr.microsoft.com/playwright:v<versija>-noble`, mapē `/ms-playwright`; ceļu norāda ar `PLAYWRIGHT_BROWSERS_PATH`.

`routemap-real.cjs` pārbauda RouteMap ar īsto dzinēju: attēla, PDF un tiešsaistes karti, kalibrēšanu, pārlādi, drukas PDF un kartes failu, datora un telefona izmērā. Vietnei jābūt būvētai ar `ROUTE_MAP=1` un īsto dzinēju.

```
node tests/other-browsers/routemap-real.cjs <vietne ar ROUTE_MAP> [mape PDF failiem un ekrānattēliem]
```

`routemap-print.cjs` pārbauda drukas studiju ar īsto dzinēju: iestatījumus izvēlas lapā un gatavo PDF izmēra. Mērogu, režģa līnijas un skaitļus, punktus un kartes attēlu salīdzina ar koordinātām, ko tests aprēķina pats. Kartes ir trīs: tiešsaistes, šķībi ieskenēts attēls un PDF lapa (`online`, `image`, `pdf`). Vajag `pdftoppm` un `pdftotext` (Poppler). Bez `swap.cjs` tas strādā Chromium.

```
node tests/other-browsers/routemap-print.cjs <vietne ar ROUTE_MAP> [mape PDF failiem] [online|image|pdf ...]
```

## Ko tas nepierāda

- WebKit serverī nav īsts iPhone. Tastatūra, kamera, faila izvēle, „Dalīties” un atmiņas ierobežojumi jāpārbauda telefonā.
- Vairāku pirkstu žesti ir lapā izveidoti notikumi. Tie pārbauda lietotnes kodu, ne pārlūka paša ritināšanu un tuvināšanu. Vienkāršs pieskāriens ir īsts.

## Zināmās testu atšķirības, ne lietotnes kļūdas

- `module-flow` WebKit: īsā koda solis ar `setOffline` neiziet, jo Playwright bezsaistes režīms aptur arī servisa darbinieku. Ar apturētu serveri RouteWrite bez interneta atveras.
- `module-flow` Firefox: `mobile-suite` 320 px platumā mēra `.top.scrollWidth` 325. Firefox tajā ieskaita labās malas atstarpi; pogas ir ekrānā, un lapa uz sāniem neritinās.
- WebKit reizēm neatver dalībnieka saiti `?c=`, ja tests pārtver pieprasījumus. Bez pārtveršanas tā atvērās 370 no 370 reizēm. Palaid testu vēlreiz.
- Smagākos testus palaid pa vienam: paralēli tie reizēm neiekļaujas laikā.
- `write-map-panel` Firefox: palaid daļas pa vienai (`node tests/write-map-panel.cjs <būves mape> computer`). Tests tās visas atver vienlaikus, un Firefox vilkšanas laikā nodod citā logā veiktu klikšķi logam, kurā velk.
- `routemap-ui`: pirksta ritināšanu veic pats pārlūks, un šeit to imitēt nevar, tāpēc solis „pirksts ritina lapu” ārpus Chromium neiziet. Pārējais tests iziet; Firefox konsolē kļūdas objektu raksta kā `JSHandle@object`, nevis tā tekstu.
- `v5120-flow` Firefox apstāšanās paralēlā slodzē (6 no 44) ir izskaidrotas. Divas reizes tests klikšķināja, kamēr lapa vēl plūstoši ritinājās pie izvēlētās kartītes, un trīs reizes lietotne pareizi noņēma testa mākslīgo paziņojumu; abi soļi testā ir izlaboti. Vienreiz pazīmes atbilda lietotnes kļūdai: ja „Pārbaudīt vēlreiz” sakrīt ar fona saņemšanu, darbs saglabājas, bet vadītājs redz „Serverī šī ieraksta vairs nav”. To labo RouteMaster kodā, ne testā.
- `routemap-real`, `routemap-print` un `routemap-studio` ir RouteMap Studio saskarnei (no 6288877) un dzinējam 0.17.0 vai jaunākam. `routemap-studio` pārbauda pieskārienu vietas, ar pirkstu zīmētu simbolu līdz PDF un drukas lapas ietilpināšanu dažādos logos.
- Chromium emulācijā pirmais pieskāriens tūlīt pēc zīmēšanas ar izveidotiem pieskārieniem nepārtop klikšķī. Tāpēc `routemap-studio` tur lieto `click`.
- Pilnekrāns: Firefox un WebKit pirmais Esc iziet no pilnekrāna, tāpēc `write-answer-edit`, `card-columns-remote`, `remote-submit` un `write-map-panel methods` palaid ar `TEST_NO_FULLSCREEN=1`.
- `card-columns-look` WebKit ziņo „cut coordinates”: `scrollWidth` ir 96 pret 94, bet ekrānuzņēmumā visi cipari redzami. Mērījuma atšķirība, ne kļūda.
- Playwright `waitForFunction` negaida asinhronu nosacījumu: solījums uzreiz skaitās patiess. Gaidi ar ciklu `evaluate` iekšienē.
- `routemap-studio` liek punktus 80 ms attālumā. Ar dzinēju, kas vecāks par 0.17.2, tas neiziet, jo ātri pieskārieni tuvina karti.
- `map-precision`: viena publicēta karte trijos veidos (Studio aprēķins, drukas PDF un RouteWrite karte ar četriem instrumentiem) mērogos 1:10 000, 1:25 000 un 1:50 000, sešos posmos pa visiem kvadrantiem un tūlīt blakus 0°/360°. Izdrukā lielākās kļūdas. `SCALES=25000` pārbauda vienu mērogu, `FLOW=<cita zara tests mape>` ņem `map-flow.cjs` no citas kopijas. Vajag `pdftoppm`. Pele Firefox iet pa veseliem pikseļiem, tāpēc mazā kompasā leņķi var iestatīt tikai ar aptuveni 0,3° precizitāti.
