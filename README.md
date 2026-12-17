# RouteMaster

Route saimes lokālā testa vide. Atver `index.html` savā pārlūkā vai palaid `python3 -m http.server 3000` šajā mapē. Visas piecas vides pārslēdzas no augšējās izvēlnes un izmanto vienu uzdevumu un rezultātu krātuvi.

Lai izmēģinātu darba ciklu, izveido un publicē uzdevumu RouteMaster, atver izglītojamā skatu un iesniedz atbildi. RouteCheck pārbauda iesniegumu un RouteMaster grupas žurnālā var apstiprināt gala vērtējumu. Dati paliek vienas ierīces pārlūkā. RouteGo šajā versijā pārbauda ievadītu kontrolpunkta kodu, un RouteLab izmanto interaktīvu kompasa vingrinājumu.

Barlow fontu licences teksts ir mapē `assets/fonts`.

## Route ekosistēmas pārnešana

- [0. posma audits un testēšana](docs/STAGE-0.md)
- [Funkciju inventarizācija](docs/MIGRATION-INVENTORY.md)
- [Arhitektūras shēma un datu apmaiņa](docs/ARCHITECTURE.md)
- [Pārnešanas plāns](docs/MIGRATION-PLAN.md)

Salīdzināšanas kopiju palaid lokāli no repozitorija saknes ar `python3 -m http.server 3036 --bind 127.0.0.1 --directory baseline/routecheck`. Testiem atver `http://127.0.0.1:3036/` izolētā pārlūka profilā un izvēlies vietējo darba vidi. RouteMaster prototips atrodas repozitorija saknē.
