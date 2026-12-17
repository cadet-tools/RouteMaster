# RouteMaster

RouteMaster pārskatā ir saites uz RouteWrite un testa vadītāja paneli. Izmanto izdomātus dalībnieku un nodarbību datus.

1. Testa vadītāja panelī sagatavo kartīti un parādi uzdevuma QR.
2. Otrā ierīcē vai citā pārlūka profilā atver RouteWrite. Noskenē QR vai ielīmē uzdevuma saiti.
3. Izej pamācību, aizpildi kartīti un iesniedz. Vadītāja panelī noskenē iesnieguma QR vai ielīmē nokopēto kodu.
4. Vadītāja panelī atver rezultāta QR. Izglītojamais to atver tajā pašā pārlūkā, kurā iesniedza darbu.

[Testēšana un publicēšana](docs/STAGE-1.md)

RouteMaster sākotnējo vienas ierīces demonstrāciju var izmēģināt pārskata sadaļā «Aktīvais uzdevums». Tajā var izspēlēt apstiprināšanu grupas žurnālā, orientēšanās kontrolpunkta pārbaudi un kompasa vingrinājumu.

Barlow fontu licences teksts ir mapē `assets/fonts`.

## Route ekosistēmas pārnešana

- [0. posma audits un testēšana](docs/STAGE-0.md)
- [Funkciju inventarizācija](docs/MIGRATION-INVENTORY.md)
- [Arhitektūras shēma un datu apmaiņa](docs/ARCHITECTURE.md)
- [Pārnešanas plāns](docs/MIGRATION-PLAN.md)

Salīdzināšanas kopiju palaid lokāli no repozitorija saknes ar `python3 -m http.server 3036 --bind 127.0.0.1 --directory baseline/routecheck`. Testiem atver `http://127.0.0.1:3036/` izolētā pārlūka profilā un izvēlies vietējo darba vidi. RouteMaster prototips atrodas repozitorija saknē.
