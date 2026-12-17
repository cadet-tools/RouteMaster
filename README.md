# RouteMaster

RouteMaster pārvalda aktivitātes, grupas, dalībnieku sarakstu un gala rezultātus. RouteCards sagatavo un publicē maršruta kartītes, RouteCheck saņem un pārbauda iesniegumus, RouteWrite ir izglītojamā vide. Katrai lietotnei ir sava adrese un tieša ieeja.

Pārvaldītā darba režīmā atver RouteCards no aktivitātes grupas. Publicētais uzdevums un pārbaudes dati ir pieejami RouteCheck šajā pārlūkā automātiski. RouteCheck saņemtos rezultātus apkopo RouteMaster. Pārejām starp rīkiem izmanto augšējo rīku izvēlni.

1. RouteCards sagatavo kartīti un parādi uzdevuma QR.
2. Otrā ierīcē vai citā pārlūka profilā atver RouteWrite. Noskenē QR vai ielīmē uzdevuma saiti.
3. Izej pamācību, aizpildi kartīti un iesniedz. RouteCheck noskenē iesnieguma QR vai ielīmē nokopēto kodu.
4. RouteCheck rezultātos atver rezultāta QR. Izglītojamais to atver tajā pašā pārlūkā, kurā iesniedza darbu.

[Funkcionālo robežu audits un datu nodošana](docs/MODULE-BOUNDARIES.md) · [Testēšana, datu pārnešana un publicēšana](docs/STAGE-1.md)

Barlow fontu licences teksts ir mapē `assets/fonts`.

## Route ekosistēmas pārnešana

- [0. posma audits un testēšana](docs/STAGE-0.md)
- [Funkciju inventarizācija](docs/MIGRATION-INVENTORY.md)
- [Arhitektūras shēma un datu apmaiņa](docs/ARCHITECTURE.md)
- [Pārnešanas plāns](docs/MIGRATION-PLAN.md)

Salīdzināšanas kopiju palaid lokāli no repozitorija saknes ar `python3 -m http.server 3036 --bind 127.0.0.1 --directory baseline/routecheck`. Testiem atver `http://127.0.0.1:3036/` izolētā pārlūka profilā un izvēlies vietējo darba vidi. RouteMaster pirmkods atrodas `apps/`, bet publicētā būve — repozitorija saknē. GitHub Pages publicē `main` sakni. Pirms katra izlaiduma uzbūvē `dist` ar `node scripts/build-test-site.mjs dist` (izvades mapei jābūt tukšai), pārkopē būves saturu uz sakni, saglabājot pirmkodu un dokumentāciju.
