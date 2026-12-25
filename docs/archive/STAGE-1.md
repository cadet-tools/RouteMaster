> **Arhivēts 2026-12-25.** Vēsturisks dokuments, nevis pašreizējais norādījums. Aktuālie dokumenti: [saraksts](README.md).

# RouteMaster darba vide 0.2.0

> **V5.0.2 brīdinājums:** šis ir vēsturisks posma dokuments, ne aktuālās migrācijas instrukcija. Master vēl nepieņem vecā RouteCheck v4 rezerves kopiju un tā kopija neatjauno visu saimi. Reālus datus nepārnest pirms [funkcionālā audita](FUNCTIONAL-AUDIT-V5.0.2.md) P0 kritēriju izpildes. Aktīvais publicēšanas avots ir main sakne.

Pašreizējās versijas atsevišķās ieejas un datu pārnešanu skaties [rīku funkcionālo robežu dokumentā](MODULE-BOUNDARIES.md).

| Adrese | Saturs |
|---|---|
| `/` | RouteMaster ieeja vadītāja darba vidē |
| `/routewrite/` | Dalībnieka ieeja, uzdevumu saites un QR, pamācība, iesniegums, incidenti, atļaujas un rezultāts |
| `/test-instructor/` | RouteMaster pārskats un dati, RouteCards redaktors, grupu QR un atļaujas, RouteCheck iesniegumi un rezultāti |

Jaunā dalībnieka lapa lasa esošo uzdevuma formātu arī no pilnas RouteCheck saites. Ielīmē to RouteWrite sākuma laukā, lai darbs tiktu sākts jaunās vides glabātuvē. Turpini iesāktu darbu tā sākotnējā pārlūkā un vidē. Iesnieguma pārbaudei vajadzīgas tā uzdevuma atslēgas, kas izmantotas publicējot kartīti.

RouteMaster vadītāja sadaļas izmanto vienu darba vidi, tāpēc pārslēdzot sadaļu saglabājas atvērtā kartīte un grupa. RouteWrite dati glabājas savā vārdtelpā, un abām lietotnēm ir savs bezsaistes tvērums. Šajā versijā vadītāja dati glabājas lokāli.

## Pārnest no RouteCheck

1. Esošajā RouteCheck atver **Dati un kopija** un lejupielādē pilnu rezerves kopiju no vajadzīgās darba vides.
2. RouteMaster atver **Dati un kopija → Ielādēt kopiju** un izvēlies saglabāto JSON failu.
3. Atver pārnesto kartīti un pārbaudi grupas, iesniegumus un rezultātus. Kopijā ir arī uzdevumu atslēgas, incidenti, atļaujas un gaidošie šifrētie kodi.

RouteMaster pievieno trūkstošos ierakstus un apvieno savstarpēji atbilstošos. No kopijas pievieno vadītāju sarakstu un aizpilda vadītāja profilu, ja tas vēl ir tukšs. Google Drive sinhronizācija paliek esošajā RouteCheck.

## Lokāla palaišana

No repozitorija saknes izveido vietni tukšā mapē un atver pārlūkā.

```sh
node scripts/build-test-site.mjs dist
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Pārlūkā atver `http://127.0.0.1:3000/`. Bezsaistes pārbaudei vispirms atver testa lapu tiešsaistē un pēc tam pārlādē to bez interneta.

## GitHub Pages

Izstrādes avots ir `main` un tā izmaiņu zari. GitHub Pages izvēlies **Deploy from a branch → pages → / (root)**. No apstiprinātā avota uzbūvēto vietni publicē zarā `pages`. Fiksēto salīdzināšanas kopiju `baseline/routecheck` darbina atsevišķā lokālā vidē.
