# Route saimes vizuālā identitāte

Īpašnieka apstiprinātā paka: 7 galvenās ikonas un divas 2026-12-28 pieliktās (RouteTools, RouteDemo). Grafīta fons #14222B, balti simboli, savi akcenti.

| Modulis | Simbols | Akcents |
|---|---|---|
| RouteMaster | Maršruta R | #63E6BE |
| RouteCards | Kartītes | #79C8FF |
| RouteWrite | Zīmulis | #D7A7FF |
| RouteCheck | Skenēšanas ietvars un atzīme | #B9ED76 |
| RouteGo | Virziens un kustība | #FFBD69 |
| RouteMap | Karte ar maršrutu | #73E2DC |
| RouteLab | Reljefa profils un mēroga lineāls | #FFA8B5 |
| RouteTools | Kompass uz lineāla | #FFD84D |
| RouteDemo | Tāfele ar maršrutu | #8FA8FF |

RouteAction apstiprinātas ikonas un krāsas **vēl nav**. Līdz īpašnieka lēmumam to saskarnē nerāda un cita rīka zīmi neaizņemas.

RouteTools un RouteDemo zīme ir A variants (īpašnieka lēmums 2026-12-28); B un C paliek `apps/family/design-archive/`. Saskarnē tās ir tikai būvē ar `ROUTE_TOOLS_DEMO=1`. Mācību lapai (`learning/`) savas zīmes nav, tā ir RouteDemo un RouteLab daļa.

## Pirmkods un būve
- `apps/family/brand-assets/<rīks>/` (mazie burti) ir vienīgais aktīvo zīmju avots. Zīmei ir SVG, vienkrāsas glyph, maskable SVG, ICO un PNG 16/32/48/180/192/512, maskable 512.
- `scripts/build-test-site.mjs` ģenerē `ROUTE_BRAND_ICONS` no septiņiem SVG (ar `ROUTE_TOOLS_DEMO=1` no deviņiem) un kopē katram izplatītajam rīkam pareizos aktīvus; `test-instructor` ir Master zīme. `routeFamily.brandIcon(name)` atlasa pēc pilna nosaukuma, `routeFamily.brand()` veido galveni ar vārdu. Darbību ikonas `routeFamily.icon()` ir atsevišķas. Dev panelī Master logo.
- Moduļu pārskats, rīku katalogs, saimes pārslēdzējs, galvenes, ielāde, prezentācija, skenera zīmols, privātuma lapas un pārlūka ikonas izmanto jauno identitāti.
- PWA manifestā 192/512 any un 512 maskable ir atsevišķi ieraksti, versēti ar saimes versiju. SW priekšielādē manifestu ikonas. Vēsturiskā home-icon.svg adrese saglabāta ar jauno zīmi. Jau instalētas PWA ikonas OS var atjaunot ar aizturi.
- `apps/family/design-archive/routelab/` satur desmit alternatīvas A–J SVG/PNG nākotnes treniņiem; pašreizējo RouteLab logo tās neaizstāj. Etalons `apps/family/design-archive/approved-route-family.png`. Arhīvs neietilpst ģenerētajā lietotņu būvē.
- RouteGo un RouteLab paliek reģistrā «Izstrādē»; RouteMap ir aktīvs būvē ar karti. Ikonas neaktivizē funkcijas. Iesaldētais baseline paliek nemainīgs.

## Claude un nākamie darbi
Nelietot veco kopīgo zaļo grafikam līdzīgo zīmi aktīvajā saimē; jauns rīks saņem savu ikonu. Ikonas mainīt pirmkodā, nevis ģenerētajā saknē. Saglabāt sagatavotos rezerves variantus nākotnei. Nemainīt QR, datus, navigācijas loģiku un serveri šīs identitātes dēļ.

## Testēšanas apjoms
Īpašnieka lēmums: mazām izmaiņām tikai nepieciešamās mērķētās pārbaudes. `node scripts/build-test-site.mjs dist` (tukša mape), `node tests/branding.cjs dist` un pēc vajadzības `tests/branding-browser.cjs` pret lokālu vietni. Pilnie baseline, module-flow (t.sk. remote-flow/remote-submit) un citi apjomīgi testi tikai pēc īpašnieka pieprasījuma; CI tos palaiž tikai manuāli ar izvēli full. Automātiskā CI saglabā vieglo būvi, ikonu pārbaudi un konkrētās zīmolu izmaiņas pārbauda ar īso Chromium smoke. Testu kopa paliek pieejama, neizpildītas pārbaudes netiek atzītas par sekmīgām.
