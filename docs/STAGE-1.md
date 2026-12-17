# RouteWrite testa versija 0.1.0

| Adrese | Saturs |
|---|---|
| `/` | RouteMaster pārskats un saites uz testa paneļiem |
| `/routewrite/` | Dalībnieka ieeja, uzdevumu saites un QR, pamācība, iesniegums, incidenti, atļaujas un rezultāts |
| `/test-instructor/` | Esošā vadītāja paneļa testa kopija kartīšu publicēšanai, darbu pieņemšanai, incidentu atbloķēšanai un rezultātu izsniegšanai |

Jaunā dalībnieka lapa lasa esošo uzdevuma formātu arī no pilnas RouteCheck saites. Ielīmē to RouteWrite sākuma laukā, lai darbs tiktu sākts jaunās vides glabātuvē. Turpini iesāktu darbu tā sākotnējā pārlūkā un vidē. Iesnieguma pārbaudei vajadzīgas tā uzdevuma atslēgas, kas izmantotas publicējot kartīti.

Abi paneļi glabā testa datus atsevišķās vārdtelpās un katram ir savs bezsaistes tvērums. Testa vadītāja panelis darbojas lokālajā režīmā. RouteCards un RouteCheck patstāvīgo moduļu pārnešana ir nākamie posmi.

## Lokāla palaišana

No repozitorija saknes izveido vietni tukšā mapē un atver pārlūkā.

```sh
node scripts/build-test-site.mjs dist
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Pārlūkā atver `http://127.0.0.1:3000/`. Bezsaistes pārbaudei vispirms atver testa lapu tiešsaistē un pēc tam pārlādē to bez interneta.

## GitHub Pages

Izvēlies **Deploy from a branch → pages → / (root)**. Zarā `pages` ir tikai uzbūvētā vietne. Tur tiek publicētas abas testa ieejas un RouteMaster sākumlapa. Fiksēto salīdzināšanas kopiju `baseline/routecheck` darbina atsevišķā lokālā vidē.
