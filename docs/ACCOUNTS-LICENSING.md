# Konti, organizācijas un licences — arhitektūras plāns

Datums: 2026-12-18 (V5.6.0). Statuss: **plāns**, nav izstrādāts. Šobrīd V5.5.0+ ir tikai darba vides izvēle (Google vai lokāli) un šifrēta Google Drive sinhronizācija. Licences pašlaik netiek pārbaudītas, un nav norēķinu. Šis dokuments nosaka, kā pieteikšanos turpinās, lai vēlāk varētu ieviest licences, nepārtaisot rīkus.

## 1. Principi
1. **Dalībniekam licence nav vajadzīga.** RouteWrite, uzdevuma QR, īsais kods un rezultāta saite vienmēr strādā bez konta.
2. **Licence nosaka vadītāja funkcijas, nevis piekļuvi saviem datiem.** Ja licence beidzas, vadītājs joprojām var atvērt, eksportēt un dublēt savus datus (lasīšanas režīms). Datus nekad nebloķē.
3. **Dati paliek lietotājam.** Darba dati glabājas pārlūkā un lietotāja Google Drive (šifrēti). Licenču serveris glabā tikai kontu, organizāciju, lomas, vietas un licences, nekad dalībnieku darbus vai rezultātus.
4. **Darbs laukā bez interneta.** Licence ir parakstīts žetons ar derīguma termiņu un atlikšanas periodu; pārbaude notiek ierīcē bez tīkla.
5. **Pārlūka pārbaude nav drošība.** Klienta puses pārbaudi var apiet; tā ir godīga lietotāja ērtībai. Īstā kontrole ir tikai servera izsniegtajās funkcijās (piem., organizācijas sinhronizācija, koplietošana, pārskati serverī).

## 2. Identitāte
- Viena pieteikšanās visai Route saimei: Google (OpenID Connect) caur projektu „RouteMaster” (CADET konts). Vēlāk iespējams Microsoft (skolu konti) un e-pasta saite.
- Pastāvīgais identifikators: Google `sub` (jau izmanto Drive sinhronizācijā kā `owner` jaucējvērtību).
- Lokālais režīms paliek: bez konta, bez licences funkcijām, tikai šajā pārlūkā.

## 3. Datu modelis (licenču serverī)
| Objekts | Lauki | Piezīmes |
|---|---|---|
| Lietotājs | id, google_sub, e-pasts, vārds, izveidots | bez dalībnieku datiem |
| Organizācija | id, nosaukums, reģ. nr./PVN (pēc izvēles), kontaktpersona | skola, klubs, vienība |
| Dalība | lietotājs, organizācija, loma | īpašnieks, administrators, vadītājs |
| Licence | id, plāns, īpašnieks (lietotājs vai organizācija), vietas, moduļi, no–līdz, statuss | aktīva, izmēģinājums, beigusies, apturēta |
| Piešķīrums | licence, lietotājs | aizņem vienu vietu |
| Ierīce (pēc izvēles) | lietotājs, ierīces id, pēdējā redzēšana | ierīču limitam, ja vajag |

## 4. Licences žetons
- Serveris pēc pieteikšanās izsniedz parakstītu žetonu (Ed25519, JWS kompakts formāts):
  `{iss:"routemaster", sub, org, plan, modules:["cards","check","go","lab"], seats, exp, grace_until, iat, kid}`.
- Publiskā atslēga ir iebūvēta rīkos (`kid` ļauj atslēgas nomainīt). Pārbaude: `crypto.subtle.verify` ar Ed25519.
- Glabāšana: `route-suite:license:v1` (localStorage), atjauno pie katras tiešsaistes pieteikšanās; derīgs līdz `exp`, pēc tam līdz `grace_until` brīdinājuma režīmā.
- Žetons nav sinhronizētajā Drive kopijā un nav rezerves kopijā.

## 5. Pārbaudes vietas rīkos
- Kopīgs modulis `apps/family/license.js` ar `routeLicense.state()` → `local | free | trial | active | grace | expired` un `routeLicense.allows(module, action)`.
- Pārbauda darbības ieejas punktā (atbilst AGENTS.md prasībai): publicēt jaunu uzdevumu, organizācijas koplietošana, RouteGo/RouteLab vadītāja funkcijas. Nepārbauda: atvērt, skatīt, eksportēt, dublēt, dalībnieka plūsmas.
- Pieteikšanās panelis (Master `#account`) ir vienīgā vieta, kur izvēlas kontu; rīki (Cards/Check) to izmanto caur `?return=`. Šo plūsmu licences gadījumā papildina ar organizācijas izvēli, ja lietotājs ir vairākās.
- Saskarne: profila nozīmītē plāns (piem., «Skola · Pro»), kājenē licences stāvoklis; iestatījumos «Licence» sadaļa ar termiņu un vietām.

## 6. Abonēšanas plāni
**Īpašnieka lēmums (2026-12-29): ir četri plāni – Free, Basic, Premium un Premium Plus.** Cena, termiņš un pilns funkciju sadalījums vēl nav izlemts. Rīkā plānu pagaidām nav: neko neierobežo, un lietotājs par tiem neko neredz.

| Plāns | `plan` žetonā | Izlemts | Priekšlikums, vēl jāapstiprina īpašniekam |
|---|---|---|---|
| **Free** | `free` | Kartē ir logo un mazie avota uzraksti | Bez maksas; esošie rīki šajā pārlūkā, arī bez konta |
| **Basic** | `basic` | Kartē ir logo un mazie avota uzraksti | Viens vadītājs; sinhronizācija starp savām ierīcēm |
| **Premium** | `premium` | Kartē ir logo un mazie avota uzraksti | Visi moduļi un paplašinātās kartes funkcijas |
| **Premium Plus** | `premium_plus` | **Mazos avota uzrakstus kartē var izslēgt; logo paliek** | Viss no Premium; organizācija ar vairākiem vadītājiem un kopīgām bibliotēkām |

- Augstākā plānā ir viss no zemākajiem. Izmēģinājums ir licences statuss (3. punkts), nevis atsevišķs plāns. Vai organizācija ir daļa no Premium Plus vai atsevišķa vienošanās, jāizlemj 9. punktā.
- Dalībniekam plāns nav vajadzīgs nevienā gadījumā (1. punkts).
- Esošās funkcijas, kas šodien pieejamas bez maksas, netiek ar nodomu atņemtas bez skaidra paziņojuma un pārejas perioda.

### Avota zīmes kartē
Attiecas uz karti ekrānā (vadītājam un dalībniekam) un drukā:

| Zīme | Free, Basic, Premium | Premium Plus |
|---|---|---|
| Logo kartes brīvā vietā | ir | ir |
| Mazie uzraksti pa visu karti | ir | lietotājs var izslēgt |
| Nosaukums lapas apakšā | ir | ir |

Tehniski sagatavots, bet nav ieslēgts: visas zīmes nosaka viena vieta, `routeMapParticipant.marks({ texts })` (`apps/map/participant.js`); `texts: false` atstāj logo un nosaukumu lapas apakšā. Ieviešot plānus, vēl jāpievieno: licences pārbaude, slēdzis kartes iestatījumos un pazīme publicētajā kartē, lai arī dalībnieka ierīcē uzraksti būtu izslēgti (saderīgs papildlauks, `ROUTE-DATA-CONTRACTS`).

## 7. Serveris (izvēle vēl nav izdarīta)
- Nepieciešams neliels serveris: OAuth `id_token` pārbaude, licenču datubāze, žetona parakstīšana, administrācijas API.
- Varianti: Supabase (Postgres + Edge Functions; jau lieto VK2), Cloudflare Workers + D1, Firebase. Parakstīšanas atslēga tikai serverī (secret), nekad repozitorijā.
- Norēķini: Stripe vai Lemon Squeezy (kartes, abonements); skolām rēķins ar PVN un manuāla licences aktivizēšana administrācijas panelī.
- Privātuma politikā jāpapildina: licenču serveris, glabātie lauki, pārzinis, glabāšanas termiņš.

## 8. Ieviešanas posmi
- **L0 (izdarīts V5.5.0):** darba vides izvēle Google/lokāli visos vadītāja rīkos, dalībnieki bez pieteikšanās, Drive sinhronizācija.
- **L1:** `license.js` ar žetona formātu un pārbaudi, testa atslēgas tikai testos, stāvoklis «free» visiem; UI vietas (nozīmīte, iestatījumi). Bez ierobežojumiem.
- **L2:** licenču serveris + Google `id_token` apmaiņa pret žetonu; izmēģinājums.
- **L3:** organizācijas, lomas, vietu piešķiršana, administrācijas panelis RouteMaster.
- **L4:** norēķini, rēķini, atjaunošana; ierobežojumu ieslēgšana ar pārejas periodu.

## 9. Atvērtie jautājumi (jāizlemj īpašniekam)
1. Maksas vienība: par vadītāju, par organizāciju vai par moduli?
2. Kas paliek bez maksas pastāvīgi, un kuras funkcijas ir katrā no četriem plāniem? Cenas un termiņi?
3. Vai vajadzīgs ierīču limits?
4. Kas administrē organizāciju (skolas IT, vadītājs)?
5. Norēķinu veids skolām (rēķins/PVN) un iespējamais backend.
