# RouteWrite ar interaktīvo karti

Karte ir papildu panelis blakus nemainītajai RouteWrite darba lapai. Uzdevums bez lauka `mp` strādā tieši kā līdz šim: panelis lapā neko nepievieno un karšu dzinēju nelejupielādē. Datu līgums ar RouteMap un RouteCards: [MAP-INTEGRATION.md](MAP-INTEGRATION.md).

| Fails | Uzdevums |
|---|---|
| `apps/write-map/panel.js`, `panel.css` | Panelis RouteWrite. Visi nosaukumi sākas ar `rwm-` |
| `apps/tools/map-choice.js` | Vadītāja izvēle RouteCards sadaļā «Vērtēšana un laiks». Raksta tikai `record.mapUse` |
| `tests/write-map-none.cjs` | Bez kartes: parastā un karšu būve salīdzināta pa soļiem (izkārtojums, attēls, saglabātie dati, pieprasījumi) |
| `tests/write-map-panel.cjs` | Panelis datorā un telefonā, instrumenti, ierobežojumi, kartes fails, kļūdas |
| `tests/write-map-choice.cjs` | Izvēle RouteCards, publicēšana, atvēršana RouteWrite |

## Noteikumi

- Dators (no 900 px): karte pa kreisi, kartīte pa labi, robežu velk vai bīda ar bultiņām; karti vai kartīti var paplašināt. Telefons: divas pogas apakšā.
- Darba lapa vienmēr paliek izkārtota, karte to tikai aizsedz. Tāpēc atbildes, ritinājums, kartes vieta un instrumenti pārslēdzoties nemainās.
- Skats, platums, kartes vieta un instrumenti glabājas cilnē (`sessionStorage`) vienam mēģinājumam. Tos nesūta un nevērtē.
- Karte ir redzama tikai tad, kad redzama kartīte: ne pirms sākuma, ne pamācībā, ne apturētā darbā, ne pēc laika beigām vai iesniegšanas.
- Karte pati neizraisa godīgas izpildes pārkāpumu. Kartes failu (attēla kartei) prasa pirms darba sākuma, jo faila izvēle darba laikā var skaitīties kā iziešana no lapas.
- Instrumenti nerāda izmērītu vērtību; dalībnieks nolasa zīmēto skalu. Lineāla centimetri atbilst kartītes mērogam (`mp.s`, bez tā 1 : 25 000), un mērogs ir rakstīts kartē.
- Kompasam ir poga «Kompass kartes mērogā» (atjauno izmēru pēc palielināšanas) un skārienekrānā izvēle, ko griež divi pirksti: visu, bāzi vai skalu.
- Mērogs, režģis un instrumenti: koordinātu noteicēja kilometrs sakrīt ar režģa kilometru katrā tālinājumā. RouteCards brīdina, ja kartītes mērogs nav 1 : 25 000 un atļauts kompass (tā malas centimetri vienmēr ir 1 : 25 000, jo tajā pašā zīmējumā ir arī 1 km noteicējs), ja režģa solis pārsniedz 1000 m vai karte nav kalibrēta. Vērtēšanu brīdinājums nemaina.

## Ko slēpt nevar

Digitālā kartē redzama punkta vieta ir zināma pārlūkam, un ar izstrādātāja rīkiem vai citu karti to var izmērīt precīzi. Gatavu koordinātu, leņķu, attālumu un kontrolzīmju uzdevumā nav. Vadītājs par to redz norādi pie izvēles.

## Pārbaude

```
node scripts/build-test-site.mjs /tmp/a
ROUTE_MAP=1 ROUTE_MAP_ENGINE=<engine.js> node scripts/build-test-site.mjs /tmp/b
node tests/write-map-none.cjs /tmp/a /tmp/b
node tests/write-map-panel.cjs /tmp/b
node tests/write-map-choice.cjs /tmp/b
```

`tests/routemap-engine-stub.js` der kā dzinējs visiem trim; tad kartes bīdīšanu un instrumentus nepārbauda.

Izmēģinājums vienā failā, bez servera: `node scripts/build-routewrite-trial.cjs /tmp/b <izvade.html>`. Tajā ir privātais dzinējs, tāpēc failu neliek repozitorijā.
